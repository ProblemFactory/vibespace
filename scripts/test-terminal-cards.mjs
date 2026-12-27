#!/usr/bin/env node
// THE CARDS OF A LIVE TERMINAL (src/server/terminal-cards.js, row B-1c52, 主开发 r18332, r18337) — in-process: made files, the real follower and the real list, a clock, a watch and a socket of this suite's
// own. A page here holds what a window holds: the cards it was handed and the numbered edits, each as it came over the wire. THE LAW at every step: they are the cards a history of that file makes now, and
// no edit of another conversation's list ever came to it.
//   §1 WHO LOOKS: the first page begins the watch, the last ends it; one that comes back within a minute goes on where the file is, later it is read again
//   §2 THE FILE: a row half written, a rewind, a stretch written twice, a file cut or put in another's place, more at once than is read here: drawn anew where no edit can say it, once in five seconds
//   §3 WHICH CONVERSATION: while it is asked nothing is told; another one is another list; the same one again goes on; one that ended is read to its end; and what has no cards says why
//   §4 a conversation nobody has spoken in: its file comes later
//   §5 a file that cannot be read is tried again three times, then it is said; a press reads it again
//   §6 ANOTHER MACHINE: its copy every five seconds while it grows and every fifteen when it is quiet; held back or away is said; one reached by SSH alone is read at the opening and at a press
//   §7 a slow page is cut and told, and asks again; a page's later asks name the list by its mark
// REDS: each cure taken out of a copy by a string-exact edit.
import { anchored, scratchDir } from './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { page } from './lib/followed-page.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const mod = (rel) => require(path.join(REPO, rel)), J = (x) => JSON.stringify(x), copy = (x) => JSON.parse(J(x));
const REL = 'src/server/terminal-cards.js', SRC = fs.readFileSync(path.join(REPO, REL), 'utf8'), REAL = mod(REL), M = mutantCopies('terminal-cards', REPO);
const { MessageManager } = mod('src/message-manager.js'), { createSessionBroadcast } = mod('src/server/session-broadcast.js'), { tailOf } = mod('src/server/transcript-tail.js'), ONCE = mod('src/read-once.js');
const DIR = scratchDir('terminal-cards');

// ── made-up rows, each hanging on the one before it ──
const T0 = Date.parse('2026-12-27T08:00:00.000Z'), ZEROS = '00000000-0000-0000-0000-000000000000';
let nId = 0, nW = 0;
const uid = () => `7c120000-0000-4000-8000-${String(1000 + ++nId).padStart(12, '0')}`, conv = () => `7c120000-0000-4000-9000-${String(1000 + ++nId).padStart(12, '0')}`;
function talk() {
  let tip = null, n = 0;
  const row = (r) => { const u = uid(), out = { parentUuid: tip, isSidechain: false, sessionId: 'made-up', version: '2.1.358', ...r, uuid: u, timestamp: new Date(T0 + ++n * 1000).toISOString() }; tip = u; return out; };
  const said = (blocks) => row({ type: 'assistant', message: { id: `msg_${uid().slice(-6)}`, type: 'message', role: 'assistant', model: 'claude-made-up-1', content: blocks, stop_reason: null, usage: { input_tokens: 1, output_tokens: 1 } } });
  return {
    user: (text) => row({ type: 'user', message: { role: 'user', content: text } }), say: (text) => said([{ type: 'text', text }]),
    call: (id) => said([{ type: 'tool_use', id, name: 'Bash', input: { command: 'ls', description: 'List' } }]), result: (id, text) => row({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, content: text }] }, toolUseResult: text }),
    /** Esc twice: the next row hangs on `leaf`, and behind it stands the row that names nothing */
    backTo(leaf) { tip = leaf; }, zeros: () => ({ type: 'last-prompt', lastPrompt: '', explicit: true, leafUuid: ZEROS, sessionId: 'made-up' }), leaf: () => tip,
  };
}
const lines = (rows) => rows.map((r) => J(r) + '\n').join('');
/** the records a reader hands on of these rows: each in its one place, as the store's reader does */
function handed(rows) {
  const at = new Map();
  rows.forEach((r, i) => { if (r.uuid) { const v = at.get(r.uuid); if (v) v.push(i); else at.set(r.uuid, [i]); } });
  const other = ONCE.otherPlaces(rows, [...at.values()].filter((v) => v.length > 1), { begin: 0 });
  return other ? ONCE.listFacts(rows, other, { whole: true }) : rows;
}

// ── the clock, by hand: `go` runs what falls due, each at its moment ──
function clock() {
  let t = 1000000, n = 0, due = [];
  const c = { settle: async () => { }, now: () => t, later: (fn, ms) => { const x = { at: t + Math.max(0, ms), n: ++n, fn }; due.push(x); return x; }, drop: (x) => { due = due.filter((y) => y !== x); }, waits: () => due.length,
    async go(ms) { const till = t + ms; await c.settle(); for (;;) { const x = due.filter((y) => y.at <= till).sort((a, b) => a.at - b.at || a.n - b.n)[0]; if (!x) break; due = due.filter((y) => y !== x); t = Math.max(t, x.at); x.fn(); await c.settle(); } t = till; } };
  return c;
}

/** One hub: its terminals (`live`), its files, what was read (`opens`), watched, asked of a machine (`asked`) */
function world(T = REAL, { limitBytes = 1 << 20, hosts = null } = {}) {
  const dir = path.join(DIR, `w${++nW}`), c = clock(), live = new Map(), pend = [], w = { c, live, dir, opens: [], watches: [], stamps: [], logs: [], hold: null, breaks: false, hungNow: false, here: null };
  fs.mkdirSync(dir, { recursive: true });
  const track = (p) => { pend.push(Promise.resolve(p).catch(() => { })); return p; };
  c.settle = async () => { for (let calm = 0; calm < 6;) { if (pend.length) { calm = 0; await Promise.all(pend.splice(0)); } else { calm++; await new Promise((r) => setImmediate(r)); } } };
  w.file = (id) => path.join(dir, `${id}.jsonl`);
  const rowsOf = (fp) => { let text = ''; try { text = fs.readFileSync(fp, 'utf8'); } catch { return { rows: [], offset: 0, ino: null }; } const end = text.lastIndexOf('\n') + 1; return { rows: text.slice(0, end).split('\n').filter(Boolean).map((l) => JSON.parse(l)), offset: Buffer.byteLength(text.slice(0, end)), ino: fs.statSync(fp).ino }; };
  const listOf = (id, rows, follow = false) => { const mm = new MessageManager(id); if (follow) mm.followFile(); mm.convertHistory(handed(rows)); return mm; };
  const open = (a, { wanted }) => track((async () => {
    w.opens.push(a.conv);
    if (w.hold) await w.hold;
    if (!wanted()) return null;
    if (w.breaks) throw Object.assign(new Error('made up'), { code: 'EIO' });
    const fp = w.here ? w.here(a) : w.file(a.conv), { rows, offset, ino } = rowsOf(fp);
    return { mm: listOf(a.id, rows, true), file: fp, at: rows.length ? { ino, offset } : null, empty: !rows.length, stamp: { ino, byte: 0 }, facts: { chatStatus: null, historyNotLoaded: null } };
  })());
  const real = (file, o) => { const t = tailOf(file, o), p = Object.create(t); p.read = () => track(t.read()); return p; };
  const { broadcastToSession } = createSessionBroadcast({ limitBytes, event: () => { }, log: { warn: () => { } } });
  w.one = T.create({ activeSessions: live, broadcastToSession, hosts: hosts ? hosts(w, track) : null, open, find: (f) => track((async () => (fs.existsSync(w.file(f.conv)) ? w.file(f.conv) : null))()), noteStamp: (...a) => w.stamps.push(a), tailOf: real,
    watch: (file, _o, fn) => { const x = { file, fn, open: true, close() { x.open = false; } }; w.watches.push(x); return x; }, hung: () => w.hungNow, now: c.now, later: c.later, drop: c.drop, log: { warn: (l) => w.logs.push(l) } });
  w.watched = () => w.watches.filter((x) => x.open).map((x) => path.basename(x.file, '.jsonl'));
  /** the file changed: whoever watches it hears it */
  w.stir = async (id, event = 'change') => { for (const x of w.watches.filter((y) => y.open && y.file === w.file(id))) x.fn(event); await c.settle(); };
  w.write = async (id, rows) => { fs.appendFileSync(w.file(id), typeof rows === 'string' ? rows : lines(rows)); await w.stir(id); };
  w.look = async (p, id, more = {}, by = 'human:1') => { const l = w.one.look(p.ws, { type: 'terminal-cards', terminal: id, on: true, askId: 1, caps: ['op-seq'], ...more }, { by }); await c.settle(); await l; await c.settle(); };
  w.term = (id, over = {}) => { const s = { mode: 'terminal', backend: 'claude', claudeSessionId: over.conv || null, backendSessionId: over.conv || null, cwd: dir, host: null, ...over }; delete s.conv; live.set(id, s); return s; };
  /** THE LAW → null, or where the page is another list than a history of that file */
  w.odd = (p, id) => {
    if (p.odd.length) return p.odd.slice(0, 3);
    if (p.conv !== id || !p.cards) return `it holds ${p.conv ? 'another conversation' : 'nothing'}`;
    const want = listOf(p.sid, rowsOf(w.file(id)).rows).messages.map(J), have = p.cards.map(J), k = want.findIndex((x, i) => x !== have[i]);
    return have.length !== want.length || k >= 0 ? { have: have.length, want: want.length, first: k, is: (have[k] || '').slice(0, 300), should: (want[k] || '').slice(0, 300) } : null;
  };
  return w;
}
const red = (what, from, to) => M.load(REL, anchored(SRC, from, to, what), what.replace(/\W+/g, '-').slice(0, 40));
/** a conversation begun: two turns, one of them with a call and its result */
function begun(w, id) { const t = talk(); fs.writeFileSync(w.file(id), lines([t.user('First.'), t.say('Answer one.'), t.user('Second.'), t.call(`toolu_${id.slice(-4)}`), t.result(`toolu_${id.slice(-4)}`, 'list.txt'), t.say('Answer two.')])); return t; }

console.log('§1 WHO LOOKS');
const comes = async (T) => {
  const w = world(T), C = conv(), s = w.term('t1', { conv: C }), t = begun(w, C), a = page('a'), b = page('b'), before = J(s), r = {};
  r.none = [w.opens.length, w.watches.length, w.c.waits()];
  await w.look(a, 't1'); r.first = [w.odd(a, C), a.said(), w.watched().length, w.opens.length];
  await w.write(C, [t.user('Third.'), t.call('toolu_x')]); r.grew = [w.odd(a, C), a.given];
  await w.look(b, 't1'); r.second = [w.odd(b, C), w.opens.length, w.watched().length];
  await w.write(C, [t.result('toolu_x', 'three files'), t.say('Answer three.')]); r.both = [w.odd(a, C), w.odd(b, C)];
  await w.look(a, 't1', { on: false }); r.oneLeft = w.watched().length;
  w.one.gone(b.ws); await w.c.settle(); r.noneLeft = w.watched().length;
  const held = J(b.cards); await w.write(C, [t.user('Fourth.')]); r.quiet = J(b.cards) === held && J(a.cards).length > 0;
  await w.c.go(30000); r.kept = w.one.counts().lists;
  await w.look(a, 't1'); r.back = [w.odd(a, C), w.opens.length, w.watched().length, a.handed === a.cards.length];
  await w.look(a, 't1', { on: false }); await w.c.go(61000); r.later = [w.one.counts(), w.c.waits()];
  await w.look(a, 't1'); r.anew = [w.odd(a, C), w.opens.length];
  r.same = J(s) === before; w.one.gone(a.ws); r.logs = w.logs;
  return r;
};
{
  const r = await comes(REAL);
  ok(J(r.none) === '[0,0,0]', 'a terminal nobody looks at with the Cards face: no read, no watch, no clock', r.none);
  ok(J(r.first) === J([null, ['live'], 1, 1]), 'the first page is handed the cards of the file, and it is watched from then on', r.first);
  ok(J(r.grew) === '[null,1]' && J(r.both) === '[null,null]', 'the file grows: the page has every new card, and a result on its call\'s card, by edits alone', { grew: r.grew, both: r.both });
  ok(J(r.second) === '[null,1,1]', 'a second page is handed the same list: no second read, no second watch', r.second);
  ok(r.oneLeft === 1 && r.noneLeft === 0 && r.quiet, 'one page leaves: it goes on for the other; the last one\'s socket closes: the watch ends, and nothing is told', r);
  ok(r.kept === 1 && J(r.back) === '[null,1,1,true]', 'half a minute later a page comes back: the list it left, with what the file gained since, no read from its start', { kept: r.kept, back: r.back });
  ok(J(r.later) === J([{ terminals: 0, lists: 0, watches: 0 }, 0]) && J(r.anew) === '[null,2]', 'a minute after the last page nothing of it stands in the hub; whoever comes then is handed a fresh one', { later: r.later, anew: r.anew });
  ok(r.same && !r.logs.length, 'the session is what it was, a terminal, in every field', r.logs);
  const left = await comes(red('the watch left open', '    still(f); timer(f, \'keep\'', '    timer(f, \'keep\''));
  ok(left.noneLeft === 1, 'RED (the watch left open behind the last page): it stands', left.noneLeft);
  const old = await comes(red('handed as it was left', '    if (!f.waits) await read(f);\n', ''));
  ok(old.back[3] === false, 'RED (a list handed as it was left): what was said meanwhile is not in it yet', old.back);
}

console.log('§2 THE FILE');
{
  const w = world(), C = conv(), t = begun(w, C), a = page(); w.term('t1', { conv: C });
  await w.look(a, 't1'); a.said();
  const l = J(t.say('An answer with a sign ü in it.')) + '\n', bytes = Buffer.from(l), k = bytes.indexOf(0xc3) + 1, n = a.cards.length;
  fs.appendFileSync(w.file(C), bytes.subarray(0, k)); await w.stir(C); const half = a.cards.length;
  fs.appendFileSync(w.file(C), bytes.subarray(k)); await w.stir(C);
  ok(half === n && a.cards.length === n + 1 && w.odd(a, C) === null, 'a row half written, cut inside a sign, is no card; whole, it is one', { half, n, odd: w.odd(a, C) });
  const kept = t.leaf(); await w.write(C, [t.user('A wrong turn.'), t.say('On it.')]); t.backTo(kept);
  await w.write(C, [t.user('The right one.'), t.zeros(), t.say('Yes.')]);
  ok(w.odd(a, C) === null && a.cards.filter((m) => m.rewound).length === 2 && a.given === 1, 'a rewind made in the terminal: the two cards taken back are struck on the page, by an edit', { odd: w.odd(a, C), given: a.given });
  const noStrike = async (T) => { const v = world(T), D = conv(), u = begun(v, D), p = page(); v.term('t1', { conv: D }); await v.look(p, 't1'); const at = u.leaf(); await v.write(D, [u.user('Wrong.'), u.say('On it.')]); u.backTo(at); await v.write(D, [u.user('Right.'), u.zeros(), u.say('Yes.')]); return v.odd(p, D); };
  ok(await noStrike(REAL) === null && await noStrike(red('no word beside the cards', "(op.op !== 'meta' || op.subtype === 'rewound')", "op.op !== 'meta'")) !== null, 'RED (no word but a card\'s goes out): what was taken back stands on the page as before');

  // a compaction writes the last rows a second time
  const again = [t.say('Before it.'), t.user('One more.')]; await w.write(C, again); const g0 = a.given;
  await w.write(C, again); await w.c.go(100); const soon = a.given; await w.c.go(5000);
  ok(a.given === g0 + 1 && w.odd(a, C) === null, 'rows written a second time: the list is read anew, once, and the page is handed it', { soon: soon - g0, given: a.given - g0, odd: w.odd(a, C) });
  const g1 = a.given; await w.write(C, again.slice(0, 1)); await w.c.go(4000); const four = a.given; await w.write(C, again.slice(1)); await w.c.go(1100); await w.c.go(6000);
  ok(four === g1 && a.given <= g1 + 2 && w.odd(a, C) === null, 'twice inside five seconds: it waits for the five to be over', { four: four - g1, given: a.given - g1 });

  // the file cut, and another one under its name
  const t2 = talk(), g2 = a.given; fs.writeFileSync(w.file(C), lines([t2.user('Begun again.'), t2.say('A shorter file.')])); await w.stir(C); await w.c.go(6000);
  ok(a.given === g2 + 1 && w.odd(a, C) === null && a.cards.length === 2, 'the file cut and written again: read anew', { given: a.given - g2, cards: a.cards.length });
  const t3 = talk(), g3 = a.given; fs.writeFileSync(w.file(C) + '.new', lines([t3.user('Another file.'), t3.say('One.'), t3.user('Two.'), t3.say('Three.')])); fs.renameSync(w.file(C) + '.new', w.file(C)); await w.stir(C, 'rename'); await w.c.go(6000);
  await w.write(C, [t3.user('And on.')]);
  ok(a.given === g3 + 1 && w.odd(a, C) === null && w.watched().length === 1, 'another file put in its place: read anew, and it is that one which is watched', { given: a.given - g3, odd: w.odd(a, C), watched: w.watched().length });

  // more at once than is read here
  const g4 = a.given, o4 = w.opens.length; await w.write(C, [t3.say('x'.repeat(REAL.GAP_BYTES + 10)), t3.user('Behind it.')]); await w.c.go(6000);
  ok(a.given === g4 + 1 && w.opens.length === o4 + 1 && w.odd(a, C) === null, 'more at once than is read here: the history\'s own reader reads it, and the page is handed the list', { given: a.given - g4, opens: w.opens.length - o4, odd: w.odd(a, C) && w.odd(a, C).first });
  ok(!w.logs.length, 'none of it is a fault', w.logs);
}

console.log('§3 WHICH CONVERSATION');
const clears = async (T) => {
  const w = world(T), A = conv(), B = conv(), s = w.term('t1', { conv: A }), t = begun(w, A), u = begun(w, B), a = page(), r = {};
  await w.look(a, 't1'); a.said();
  s.claudeSessionId = s.backendSessionId = null; s._nobody = { was: A, named: null, left: false, why: null };
  w.one.recheck(); await w.c.settle(); r.asked = a.said();
  const n = a.cards.length; await w.write(A, [t.user('Is it still this one?')]); r.told = a.cards.length - n;
  s._nobody = { was: A, named: B, left: true, why: null }; w.one.recheck(); await w.c.settle(); r.next = [w.odd(a, B), a.said().pop(), w.watched().map((x) => x === B)];
  await w.write(A, [t.say('Words of the first one.')]); await w.write(B, [u.user('Words of the second.')]); r.apart = w.odd(a, B);
  s._nobody = null; s.claudeSessionId = s.backendSessionId = B; w.one.recheck(); await w.c.settle(); r.own = [a.given, w.odd(a, B)];
  return r;
};
{
  const r = await clears(REAL);
  ok(J(r.asked) === '["changing"]' && r.told === 0, 'the hub does not know yet which conversation the terminal runs: the page is told that it changes, and no card comes', r);
  ok(J(r.next) === J([null, 'live', [true]]) && r.apart === null, 'its program names another one: the page is handed that one\'s list, that file is watched, and no word of the first comes to it', { next: r.next, apart: r.apart });
  ok(J(r.own) === '[2,null]', 'that one is proven the window\'s own: the page goes on, handed nothing twice', r.own);
  const bad = await clears(red('told while it is asked', 'else { f.paused = true; if (!c.wait) still(f); }', 'else if (!c.wait) still(f);'));
  ok(bad.told > 0, 'RED (told on while it is asked): a card comes for a conversation the terminal may have left', bad.told);

  const w = world(), A = conv(), B = conv(), s = w.term('t1', { conv: A }), t = begun(w, A), a = page(); begun(w, B);
  let go = null; w.hold = new Promise((x) => { go = x; });
  const asked = w.one.look(a.ws, { terminal: 't1', on: true, askId: 7 }, { by: 'human:1' }); await new Promise((x) => setImmediate(x));
  s.claudeSessionId = s.backendSessionId = B; w.one.recheck(); w.hold = null; go(); await w.c.settle(); await asked; await w.c.settle();
  ok(w.odd(a, B) === null && a.given === 1 && a.last.askId === 7, 'cleared while the first list was still being read: the page is handed the second one alone', { odd: w.odd(a, B), given: a.given });
  s.claudeSessionId = s.backendSessionId = A; w.one.recheck(); await w.c.settle(); const o = w.opens.length; a.said();
  s.claudeSessionId = s.backendSessionId = null; s._nobody = { was: A, named: null, left: false, why: null }; w.one.recheck(); await w.c.settle(); await w.write(A, [t.user('Said meanwhile.')]);
  const b = page('b'); await w.look(b, 't1');
  s._nobody = null; s.claudeSessionId = s.backendSessionId = A; w.one.recheck(); await w.c.settle();
  ok(w.odd(a, A) === null && w.opens.length === o && J(a.said()) === '["changing","live"]', 'it was the same one: the page goes on where it was, with what was said meanwhile, and nothing is read again', { odd: w.odd(a, A), opens: w.opens.length - o });
  ok(J(b.states) === '["changing","live"]' && b.given === 1 && w.odd(b, A) === null, '…and a page that came while it was asked is handed the list then', { states: b.states, odd: w.odd(b, A) });
  {   // the list was still being read when the question came up: it is handed to nobody before the answer
    const v = world(), D = conv(), z = v.term('t1', { conv: D }), p = page(); begun(v, D); let on = null; v.hold = new Promise((x) => { on = x; });
    const l = v.one.look(p.ws, { terminal: 't1', on: true }, { by: 'human:1' }); await new Promise((x) => setImmediate(x));
    z.claudeSessionId = z.backendSessionId = null; z._nobody = { was: D, named: null, left: false, why: null }; v.one.recheck(); v.hold = null; on(); await v.c.settle(); await l; await v.c.settle();
    const early = [p.given, p.said()]; z._nobody = null; z.claudeSessionId = z.backendSessionId = D; v.one.recheck(); await v.c.settle();
    ok(J(early) === '[0,["changing"]]' && p.given === 1 && v.odd(p, D) === null && v.opens.length === 1 && v.watched().length === 1, 'a list whose reading ends while it is asked is handed to nobody until it is known to be the one', { early, given: p.given, odd: v.odd(p, D), opens: v.opens.length });
  }
  w.live.delete('t1'); fs.appendFileSync(w.file(A), lines([t.say('The last words.')])); w.one.recheck(); await w.c.settle(); await w.c.go(1500);
  ok(w.odd(a, A) === null && J(a.said()) === '["none: gone"]' && w.watched().length === 0, 'the terminal ended: that is said, and its last words are on the page', { odd: w.odd(a, A), watched: w.watched().length });

  const why = async (over) => { const v = world(), p = page(); v.term('t', over); await v.look(p, 't'); return [p.said().join(), v.opens.length]; }, C = conv();
  const said = { chat: await why({ conv: C, mode: 'chat' }), codex: await why({ conv: C, backend: 'codex' }), copy: await why({ conv: C, isTmuxView: true }), first: await why({}), branch: await why({ conv: C, _forkRequested: true, _forkSourceId: C }), unknown: await why({ _nobody: { was: C, named: null, left: true, why: 'no-answer' } }), ssh: await why({ host: 'h1' }) };
  ok(J(said) === J({ chat: ['none: not-here', 0], codex: ['none: not-here', 0], copy: ['none: not-here', 0], first: ['none: not-yet', 0], branch: ['none: not-yet', 0], unknown: ['none: unknown', 0], ssh: ['none: ssh', 0] }), 'a chat, another program\'s terminal, one whose conversation has no name yet or none that anybody can say: said by name, and nothing is read', said);
}

console.log('§4 A CONVERSATION NOBODY HAS SPOKEN IN');
{
  const w = world(), C = conv(), a = page(); w.term('t1', { conv: C });
  await w.look(a, 't1'); const first = [a.said(), a.cards.length, w.watched().length];
  await w.c.go(20000); const t = talk(); fs.writeFileSync(w.file(C), lines([t.user('Hello.'), t.say('Hello to you.')])); await w.c.go(15000);
  const come = w.odd(a, C); await w.write(C, [t.user('Go on.')]);
  ok(J(first) === '[["live"],0,0]' && come === null && w.odd(a, C) === null && a.given === 1 && w.watched().length === 1, 'an empty list; its file comes later and is looked for until then; from its first row on every card is there', { first, come, given: a.given });
}

console.log('§5 A FILE THAT CANNOT BE READ');
{
  const w = world(), C = conv(), t = begun(w, C), a = page(); w.term('t1', { conv: C });
  await w.look(a, 't1'); a.said(); w.hungNow = true; await w.write(C, [t.user('While the disk hangs.')]); await w.c.go(6500); const quiet = a.said().length; await w.c.go(16000);
  const said = a.said(), logs = w.logs.length; w.hungNow = false; await w.look(a, 't1', { again: true });
  ok(quiet === 0 && J(said) === '["fault"]' && logs === 1 && w.watched().length === 1 && w.odd(a, C) === null, 'three more tries, then the page is told and the journal has one line; a press reads it again and it goes on', { quiet, said, logs, odd: w.odd(a, C) });
  w.hungNow = true; await w.write(C, [t.say('Once more.')]); w.hungNow = false; a.said(); await w.c.go(1500);
  ok(w.odd(a, C) === null && !a.said().length, 'one that is read again at the second try says nothing', w.odd(a, C));
  const v = world(), b = page(); v.term('t1', { conv: C }); fs.writeFileSync(v.file(C), lines([t.user('One.')])); v.breaks = true; await v.look(b, 't1'); const bad = b.said(); v.breaks = false; await v.look(b, 't1', { again: true });
  ok(J(bad) === '["fault"]' && v.odd(b, C) === null && v.watched().length === 1, 'a history that cannot be drawn is said, never an empty window; a press reads it again', { bad, odd: v.odd(b, C) });
}

console.log('§6 ANOTHER MACHINE');
{
  /** its file there, its copy here; what each look was asked in whose name */
  const there = (x) => (w, track) => ({ linkState: () => (x.link || 'online'), fetchTranscript: (host, backend, id, { by, look }) => track((async () => {
    x.asked.push(by || 'hub'); if (x.held) look.held = 'not-allowed-now'; else if (x.away) throw Object.assign(new Error('no answer'), { code: 'ETIMEDOUT' }); else { const fp = path.join(w.dir, 'there.jsonl'); if (fs.existsSync(fp)) fs.copyFileSync(fp, w.file(id)); }
    return w.file(id); })()) });
  const x = { asked: [] }, w = world(REAL, { hosts: there(x) }), C = conv(), t = talk(), far = path.join(w.dir, 'there.jsonl'), a = page();
  const more = (rows) => fs.appendFileSync(far, lines(rows)); w.term('t1', { conv: C, host: 'h1', _agentdSession: true });
  more([t.user('Far away.'), t.say('Yes.')]); await w.look(a, 't1'); const first = [w.odd(a, C), a.last.kind, a.last.host, a.said()];
  more([t.user('And now?')]); await w.c.go(5000); const five = w.odd(a, C); await w.c.go(5000); const n = x.asked.length; await w.c.go(30000); const quiet = x.asked.length - n;
  ok(J(first) === J([null, 'paired', 'h1', ['live']]) && five === null && quiet === 2 && w.watched().length === 0 && !w.stamps.length, 'a paired machine: its copy is drawn, looked at after five seconds and every fifteen while it is quiet; no watch', { first, five, quiet });
  ok(x.asked[0] === 'human:1' && x.asked.slice(1).every((y) => y === 'hub'), 'the opening is asked in the person\'s name, every look behind it is the hub\'s own', x.asked);
  a.said(); x.held = true; await w.c.go(15000); const held = a.said(); x.held = false; x.away = true; await w.c.go(15000); const away = a.said(); x.away = false; more([t.say('Here again.')]); await w.c.go(15000);
  ok(J([held, away, a.said()]) === '[["held"],["away"],["live"]]' && w.odd(a, C) === null, 'a look that machine\'s list held back, and one it did not answer, are said once each; when it answers the cards go on', { held, away, odd: w.odd(a, C) });
  w.one.gone(a.ws); await w.c.settle(); const m = x.asked.length; await w.c.go(50000); ok(x.asked.length === m, 'nobody looks: that machine is asked nothing', x.asked.length - m);

  const y = { asked: [] }, v = world(REAL, { hosts: there(y) }), D = conv(), u = talk(), b = page(), put = (rows) => fs.appendFileSync(path.join(v.dir, 'there.jsonl'), lines(rows)); v.term('t1', { conv: D, host: 'h2' });
  put([u.user('By SSH.')]); await v.look(b, 't1'); const open = [v.odd(b, D), b.last.kind, b.said()]; put([u.say('Later.')]); await v.c.go(120000); const still = [y.asked.length, b.cards.length]; await v.look(b, 't1', { again: true });
  ok(J(open) === J([null, 'ssh', ['read']]) && J(still) === '[1,1]' && v.odd(b, D) === null && y.asked.length === 2, 'a machine reached by SSH alone: read at the opening and at a press, and never between', { open, still, asked: y.asked.length, odd: v.odd(b, D) });
}

console.log('§7 A SLOW PAGE, AND A PAGE\'S LATER ASKS');
{
  const w = world(REAL, { limitBytes: 1000 }), C = conv(), t = begun(w, C), a = page(), b = page('b'); w.term('t1', { conv: C });
  await w.look(a, 't1'); await w.look(b, 't1'); a.ws.bufferedAmount = 5000; await w.write(C, [t.user('One.'), t.say('Two.')]); const cut = [a.lagged, w.odd(b, C)];
  a.ws.bufferedAmount = 0; await w.look(a, 't1'); await w.write(C, [t.user('Three.')]);
  ok(J(cut) === '[1,null]' && w.odd(a, C) === null && w.opens.length === 1, 'a page that does not take its frames is told so once, the other goes on; asked again, it is handed the list as it stands', { cut, odd: w.odd(a, C) });
  const mm = w.one.listUnder(a.sid, a.mark), was = a.mark, whole = !!mm && mm.total === a.cards.length; await w.write(C, '{"cut":'); fs.writeFileSync(w.file(C), lines([talk().user('Anew.')])); await w.stir(C); await w.c.go(6000);
  ok(whole && a.mark !== was && w.one.listUnder(a.sid, was) === null && w.one.listUnder(a.sid, a.mark).total === 1 && w.one.listUnder('cards-other', a.mark) === null, 'the list is had by its id and its mark; drawn anew it has another mark, and the old one names none', { was, now: a.mark });
  ok(w.stamps.length === 2 && w.stamps.every(([id, c, st, l, k]) => id === a.sid && c === C && st.byte === 0 && l === null && k === null), 'where each list begins in the file is kept under its id, for the older pages', w.stamps.length);
  ok(REAL.listUnder(a.sid, a.mark) === null, 'premise: no hub is installed here'); REAL.install(w.one); ok(REAL.listUnder(a.sid, a.mark) === w.one.listUnder(a.sid, a.mark) && REAL.recheck() === undefined, 'the hub\'s one is asked through the module');
}
report();
