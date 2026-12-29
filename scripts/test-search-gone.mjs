#!/usr/bin/env node
// test-search-gone — WHAT IS GONE FROM A CONVERSATION'S FILE IS FOUND NO MORE (主开发 r19396 / r19401, row B-a417, lane bl-storage; src/search-index-worker.js dropGone, src/harnesses/claude.js rowsOfRecords).
// Claude's program takes rows out of its own file: an answer that broke off, a message taken back in place. The search over every conversation only ever added a changed file's rows, so such words stayed findable for good
// and the hit led nowhere. The real index worker over files laid by hand; what a person saw live is told to it as the hub tells it.
//   ① GONE: rows cut out of the middle and of the end, by the next read of the file; the very first message, taken back; one of a record's two cards stays with it. RED: the index only adds
//   ② STILL IN THE FILE, so still found: a rewound part, a line that draws no card, a helper's own line. RED: the list of cards asked instead of the file; the list's records alone
//   ③ NOT KNOWN AS GONE, so still found: a word told live behind the file's last write (until the file is written again), a notice and a typed message of no record, a conversation that runs, what stood before the first
//      card of a file never read before, what another file of the conversation holds, a paired machine's copy behind its last card and ten minutes before it. RED of each
//      …and where the file cannot be read again nothing goes, and the answer says so
//   ④ A LONG FILE, whose end alone is read: what stands above that end is found as ever, what was cut since the last read is not. RED: a row above it taken for gone
//   ⑤ THE COST of a file that only grows: no row's name walked, not one byte read again
// Run: node scripts/test-search-gone.mjs
import { scratchDir, anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const HOME = fs.realpathSync(scratchDir('search-gone')); process.env.HOME = HOME;   // before the store is loaded: it looks for the files under the home
const require = createRequire(import.meta.url), REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), { ok, report } = checker(), J = JSON.stringify;
const SI = require(path.join(REPO, 'src/server/search-index.js')), MUT = mutantCopies('search-gone', REPO), WORKER = 'src/search-index-worker.js', SRC = fs.readFileSync(path.join(REPO, WORKER), 'utf8'), quiet = { log() { }, warn() { }, error() { } };
const copy = (tag, ...edits) => MUT.write(WORKER, edits.reduce((s, [a, b]) => anchored(s, a, b, tag), SRC), tag);

// ── a conversation's file, line by line, and the index over it ──
const T = Math.floor(Date.now() / 1000) * 1000 - 3600e3, iso = (at) => new Date(T + at * 1000).toISOString(), PROJ = path.join(HOME, '.claude/projects/-w-proj'); fs.mkdirSync(PROJ, { recursive: true });
let made = 0;   // (an id that ends in …000000000001 is the output stream's placeholder and names no record: none here does)
const world = async (workerFile) => {
  const sid = `0a417000-0000-4000-8000-${String(++made).padStart(12, '0')}`, file = path.join(PROJ, `${sid}.jsonl`), dataDir = path.join(HOME, `data-${made}`); fs.mkdirSync(dataDir);
  const ix = SI.create({ dataDir, homeDir: HOME, log: quiet, exitHook: false, bootDelayMs: 1e9, activeSessions: () => new Map(), listConversations: async () => [], ...(workerFile ? { workerFile } : {}) }); ix.start(); await ix.call('status', {});
  let last = null; const row = (o) => ({ parentUuid: last, isSidechain: false, sessionId: sid, version: '2.0.0', cwd: '/w/proj', ...o });
  return { sid, file, ix,
    user: (id, at, words, more = {}) => { const r = row({ type: 'user', uuid: id, timestamp: iso(at), message: { role: 'user', content: words }, ...more }); if (!more.isSidechain) last = id; return r; },
    /** an answer; of several words each is a card of its own, a tool's call between them */
    says: (id, at, words, more = {}) => { const r = row({ type: 'assistant', uuid: `${id}-row`, timestamp: iso(at), message: { id, role: 'assistant', model: 'made-up', content: [].concat(words).flatMap((text, i) => [...(i ? [{ type: 'tool_use', id: `${id}-t${i}`, name: 'Bash', input: { command: 'true' } }] : []), { type: 'text', text }]) }, ...more }); if (!more.isSidechain) last = r.uuid; return r; },
    /** the file as it stands now, written last at `at` */
    lay: (rows, at) => { fs.writeFileSync(file, rows.map((r) => J(r)).join('\n') + '\n'); fs.utimesSync(file, new Date(T + at * 1000), new Date(T + at * 1000)); },
    /** what the hub tells while the conversation runs: cards by their ids */
    tell: (...cards) => ix.call('appendMessages', { sid, host: '', backend: 'claude', msgs: cards.map(([id, at, words, role = 'assistant']) => ({ id: `${sid}:${id}`, ts: T + at * 1000, role, content: [{ type: 'text', text: words }] })) }),
    read: (o = {}) => ix.call('indexConversation', { sid, backend: 'claude', cwd: '/w/proj', ...o }),
    found: async (...words) => { const r = []; for (const w of words) r.push((await ix.search({ q: w })).total > 0 ? 1 : 0); return r.join(''); },
    end: () => ix.close({ final: true }) };
};
const OLD = ['if (named) gone = dropGone(', 'if (false) gone = dropGone('];

console.log('① GONE FROM THE FILE');
{
  const cut = async (workerFile) => {
    const w = await world(workerFile), a = w.user('a0000000-0000-4000-8000-000000000101', 1, 'quokkaone'), b = w.says('msg_b', 2, 'quokkatwo'), c = w.user('a0000000-0000-4000-8000-000000000103', 3, 'quokkathree'), d = w.says('msg_d', 4, ['quokkafour', 'quokkasecond']);
    w.lay([a, b, c, d], 5); await w.read(); const first = await w.found('quokkaone', 'quokkatwo', 'quokkathree', 'quokkafour', 'quokkasecond');
    await w.tell(['m:msg_broken', 7, 'quokkabroken']);                                                     // an answer that broke off: seen live, and cut out of the file as it was asked again
    const more = w.user('a0000000-0000-4000-8000-000000000108', 8, 'quokkamore'), e = w.says('msg_e', 9, 'quokkafive'); w.lay([a, c, d, more, e], 10); const r = await w.read();         // …and so was one from the middle
    const then = await w.found('quokkaone', 'quokkatwo', 'quokkathree', 'quokkafour', 'quokkasecond', 'quokkabroken', 'quokkafive');
    w.lay([a, c], 12); await w.read(); const back = await w.found('quokkaone', 'quokkathree', 'quokkafour', 'quokkafive');   // the last ones taken back, and nothing said since
    const f = w.user('a0000000-0000-4000-8000-000000000109', 14, 'quokkanew'); w.lay([f], 15); await w.read(); const anew = await w.found('quokkaone', 'quokkathree', 'quokkanew'); await w.end();
    return { first, then, gone: r.gone || 0, back, anew }; };
  const now = await cut(), old = await cut(copy('only-adds', OLD));
  ok(J(now) === J({ first: '11111', then: '1011101', gone: 2, back: '1100', anew: '001' }), 'rows that the program cut out are found no more after the next read of the file: from the middle, an answer that broke off, the last ones, the very first; what stands is found, both cards of one record too', now);
  ok(old.then === '1111111' && old.back === '1111' && old.anew === '111', 'RED (the index only adds, as released): every one of them is found for good', old);
}

console.log('② STILL IN THE FILE');
{
  const stands = async (workerFile) => {
    const w = await world(workerFile), a = w.user('b0000000-0000-4000-8000-000000000101', 1, 'wombatone'), b = w.says('msg_b2', 2, 'wombattwo'), c = w.user('b0000000-0000-4000-8000-000000000103', 3, 'wombatback'), d = w.says('msg_d2', 4, 'wombatbackb'); w.lay([a, b, c, d], 5); await w.read();
    await w.tell(['u:b0000000-0000-4000-8000-0000000000aa', 6, 'wombathidden', 'user'], ['m:msg_side', 6, 'wombatside'], ['m:msg_b2.7', 2, 'wombatseventh']);   // (the last: one more card of a record that stands)
    const hidden = { type: 'attachment', uuid: 'b0000000-0000-4000-8000-0000000000aa', parentUuid: d.uuid, isSidechain: false, sessionId: w.sid, timestamp: iso(6), attachment: { type: 'made_up_note', text: 'wombathidden' } }, side = w.says('msg_side', 6, 'wombatside', { isSidechain: true });
    const rewound = { type: 'last-prompt', rewound: true, explicit: true, cutUuid: c.uuid, leafUuid: b.uuid, sessionId: w.sid, timestamp: iso(7) }, e = { ...w.user('b0000000-0000-4000-8000-000000000109', 9, 'wombatnew'), parentUuid: b.uuid };
    w.lay([a, b, c, d, hidden, side, rewound, e], 10); const r = await w.read(), got = await w.found('wombatone', 'wombattwo', 'wombatback', 'wombatbackb', 'wombathidden', 'wombatside', 'wombatseventh', 'wombatnew'); await w.end(); return `${got} ${r.gone || 0}`; };
  const now = await stands(), cards = await stands(copy('cards-asked', ['for (const ids of [held, everyLine])', 'for (const ids of [])'])), list = await stands(copy('list-asked', ['for (const ids of [held, everyLine])', 'for (const ids of [held])']));
  ok(now === '11111111 0', 'what stands in the file is found, shown or not: a part that was rewound, a line that draws no card, a helper\'s own line, a card of a record that stands', now);
  ok(cards === '11110001 3' && list === '11111011 1', 'RED (the list of cards asked, not the file): the line with no card, the helper\'s and that card are lost; a rewound part is not, for its cards stay in the list, struck. RED (the list\'s records alone): the helper\'s line is lost', { cards, list });
}

console.log('③ NOT KNOWN AS GONE');
{
  const live = async (workerFile) => {
    const w = await world(workerFile), a = w.user('c0000000-0000-4000-8000-000000000101', 1, 'numbatone'), b = w.says('msg_b3', 2, 'numbattwo'); w.lay([a, b], 5); await w.read();
    await w.tell(['m:msg_unwritten', 8, 'numbatlate'], ['s7', 3, 'numbatnotice', 'user'], ['h:abc:9', 3, 'numbattyped', 'user']);
    const c = w.user('c0000000-0000-4000-8000-000000000103', 4, 'numbatthree'); w.lay([a, b, c], 6); await w.read(); const killed = await w.found('numbatlate', 'numbatnotice', 'numbattyped');   // its program ended before it wrote the last words
    const d = w.says('msg_d3', 9, 'numbatfour'); w.lay([a, b, c, d], 10); await w.read({ keepTyped: [] }); const runs = await w.found('numbatlate');
    const e = w.user('c0000000-0000-4000-8000-000000000105', 11, 'numbatfive'); w.lay([a, b, c, d, e], 12); await w.read(); const on = await w.found('numbatlate', 'numbatnotice', 'numbattyped', 'numbatfour'); await w.end(); return `${killed} ${runs} ${on}`; };
  const now = await live(), late = await live(copy('no-last-write', ['last = host ? last - CLOCKS : mtime;', 'last = Infinity;'])), busy = await live(copy('while-it-runs', ['from !== null && !keepTyped ? new Set()', 'from !== null ? new Set()'])), any = await live(copy('any-name', ["!named.has(x.mid)) missing.push(x);", "!named.has(x.mid)) missing.push(x);\n  for (const x of S.namedBetween.iterate(String(sid), host || '', 'a', 'z', first, last)) if (!named.has(x.mid)) missing.push(x);"]));
  ok(now === '111 1 0111', 'a word told live behind the file\'s last write stays, and goes once the conversation went on without it; not while it runs; a notice and a typed message of no record stay for good', now);
  ok(late.startsWith('0') && busy.split(' ')[1] === '0' && any.split(' ')[2] === '0001', 'RED (the last write not asked): gone at once. RED (a running conversation judged): what its file does not hold yet is lost. RED (any name): the notice and the typed message go', { late, busy, any });

  const other = async (workerFile) => { const w = await world(workerFile); await w.tell(['m:msg_other', 1, 'bilbyelsewhere']); w.lay([w.user('d0000000-0000-4000-8000-000000000101', 5, 'bilbyhere')], 6); await w.read(); const r = await w.found('bilbyelsewhere', 'bilbyhere'); await w.end(); return r; };
  const paired = async (workerFile) => { const w = await world(workerFile), a = w.user('d0000000-0000-4000-8000-000000000102', 1, 'bilbyone'), b = w.says('msg_b4', 1200, 'bilbytwo'), tell = (id, at, words) => w.ix.call('appendMessages', { sid: w.sid, host: 'h1', backend: 'claude', msgs: [{ id: `x:${id}`, ts: T + at * 1000, role: 'assistant', content: [{ type: 'text', text: words }] }] });
    await tell('m:msg_mid', 2, 'bilbymid'); await tell('m:msg_clock', 900, 'bilbyclock'); await tell('m:msg_after', 1500, 'bilbyafter'); w.lay([a, b], 1800); await w.read({ host: 'h1' }); const r = await w.found('bilbymid', 'bilbyclock', 'bilbyafter', 'bilbytwo'); await w.end(); return r; };
  const two = async (workerFile) => { const w = await world(workerFile), near = (n, at) => w.user(`d0000000-0000-4000-8000-00000000020${n}`, at, `bilbynear${n}`), B = path.join(HOME, '.claude/projects/-w-other', `${w.sid}.jsonl`), put = (rows, at) => { fs.mkdirSync(path.dirname(B), { recursive: true }); fs.writeFileSync(B, rows.map((x) => J(x)).join('\n') + '\n'); fs.utimesSync(B, new Date(T + at * 1000), new Date(T + at * 1000)); };
    w.lay([w.user('d0000000-0000-4000-8000-000000000200', 1, 'bilbyfar')], 2); await w.read(); const one = near(1, 5); put([one], 6); await w.read({ cwd: '/w/other' }); put([one, near(2, 8)], 9); const r2 = await w.read({ cwd: '/w/other' }), r = await w.found('bilbyfar', 'bilbynear1', 'bilbynear2'); await w.end(); return `${r} ${r2.file === B}`; };
  const t2 = [await two(), await two(copy('one-file-alone', ["  if (S.otherFile.get(String(sid), host || '', file)) return null;\n", '']))];
  ok(J(t2) === J(['111 true', '011 true']), 'a conversation that lies in two files: the later one, read a second time, takes nothing of the first, which does not change and would never bring its words back. RED (the other file not asked for): lost', t2);
  const o = [await other(), await other(copy('first-look-speaks', ['else if (was) first = 0;', 'else first = 0;']))], p = [await paired(), await paired(copy('copy-as-file', ['last = host ? last - CLOCKS : mtime;', 'last = mtime;'])), await paired(copy('no-margin', ['CLOCKS = 10 * 60000', 'CLOCKS = 0']))];
  ok(J(o) === J(['11', '01']), 'a file never read before speaks from its first card on: another file of the conversation may hold what stood earlier. RED (of everything): lost', o);
  ok(J(p) === J(['0111', '0001', '0011']), 'a paired machine\'s copy speaks up to ten minutes before its last card: it was made after words that it does not hold yet, and two clocks may differ. RED (up to when the copy was written): lost. RED (no margin): what this clock says before that card is lost', p);

  const w = await world(copy('second-read-fails', ['ids.everyLine(file, from)', "(() => { throw Object.assign(new Error('made up'), { code: 'EIO' }); })()"])), a = w.user('d0000000-0000-4000-8000-000000000301', 1, 'bilbyfirst'), b = w.says('msg_u', 2, 'bilbyunread'); w.lay([a, b], 3); await w.read(); w.lay([a], 5); const r = await w.read(), left = await w.found('bilbyunread'); await w.end();
  ok(r.goneUnread === 'EIO' && !r.gone && left === '1', 'the file cannot be read again: nothing goes, and the answer says why', { r, left });
}

console.log('④ A LONG FILE');
{
  const MB = 'x'.repeat(1 << 20), long = async (workerFile) => {
    const w = await world(workerFile), pad = (n) => ({ type: 'file-history-snapshot', messageId: `p${n}`, snapshot: MB, isSnapshotUpdate: false }), a = w.user('e0000000-0000-4000-8000-000000000101', 1, 'possumold'), b = w.says('msg_b5', 2, 'possumanswer'); w.lay([a, b], 3); await w.read();
    await w.tell(['m:msg_c5', 5, 'possumabove']); const c = w.says('msg_c5', 5, 'possumabove'), d = w.user('e0000000-0000-4000-8000-000000000102', 6, 'possumlow'), top = [a, b, c, ...Array.from({ length: 36 }, (_, i) => pad(i)), d]; w.lay(top, 7); const r1 = await w.read(), one = await w.found('possumold', 'possumanswer', 'possumabove', 'possumlow');
    await w.tell(['m:msg_cut5', 9, 'possumcut']); const e = w.says('msg_e5', 10, 'possumnew'); w.lay([...top, e], 11); await w.read(); const two = await w.found('possumold', 'possumanswer', 'possumabove', 'possumlow', 'possumcut', 'possumnew'); await w.end(); return { cards: r1.cards, one, two }; };
  const now = await long(), above = await long(copy('above-too', ['if (!was || !(was.size - from >= ROOM)) return null; first = was.mtime;', 'first = 0;']));
  ok(now.cards < 3 && now.one === '1111' && now.two === '111101', 'of a file past 34 MiB the end alone is read, and what stands above it is found as ever, also what was told and written since the last read; what was cut out since then is not', now);
  ok(above.one === '0001', 'RED (a row that the read does not show taken for gone): everything above that end is lost', above);
}

console.log('⑤ THE COST');
{
  const count = path.join(HOME, 'count'), w = await world(copy('counted', ['  const missing = []; if (first <= last)', `  fs.appendFileSync(${J(count)}, 'w'); const missing = []; if (first <= last)`], ['everyLine: () => keysOf(', `everyLine: () => fs.appendFileSync(${J(count)}, 'f') || keysOf(`])), said = () => { const s = fs.existsSync(count) ? fs.readFileSync(count, 'utf8') : ''; fs.rmSync(count, { force: true }); return s; };
  const rows = [w.user('f0000000-0000-4000-8000-000000000101', 1, 'koalaone'), w.says('msg_1', 2, 'koalatwo')]; w.lay(rows, 3); await w.read(); await w.tell(['h:zz:1', 3, 'koalatyped', 'user']);
  for (let i = 0; i < 3; i++) { rows.push(w.user(`f0000000-0000-4000-8000-00000000020${i}`, 4.5 + i * 2, `koalaasks${i}`), w.says(`msg_g${i}`, 5 + i * 2, `koalagrow${i}`)); await w.tell([`m:msg_g${i}`, 5 + i * 2, `koalagrow${i}`]); w.lay(rows, 6 + i * 2); await w.read(); }
  const grows = said(), all = await w.found('koalaone', 'koalatwo', 'koalagrow0', 'koalagrow2'); w.lay(rows.slice(0, -1), 20); await w.read(); const cut = said(), gone = await w.found('koalagrow2'); await w.end();
  ok(grows === '' && all === '1111' && cut === 'wf' && gone === '0', 'a file that only grows costs one count: no name is walked and nothing is read again; where a row is about to go, both, once', { grows, all, cut, gone });
}
report();
