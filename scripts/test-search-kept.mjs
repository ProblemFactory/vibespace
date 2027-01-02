#!/usr/bin/env node
// test-search-kept.mjs — FAST (in-process: the real index worker and the two real threads of the records over scratch files; no hub, no real CLI): WHAT THE FULL SEARCH FINDS OF CONVERSATIONS THAT NO PROGRAM GIVES A FILE OF (src/server/search-kept.js, src/server/search-index.js walkKept, src/search-index-worker.js indexKept, src/record-reader.js said; row B-333c).
//   ① PROGRAM BY PROGRAM, in an index made anew: an agent whose lines are ours (Antigravity, OpenCode, one that a plugin brought), Claude and Codex with their files there and gone; every message of the list that a person sees is a row, with its role, and nothing else. RED: no record asked, as released
//   ② read from a file first and from our copy once that is gone: the same rows, not one twice
//   ③ A LONG ONE, a portion at a time; the hub ends in the middle: the next one goes on there, and no message has two rows. It went on meanwhile: read as it is then. RED of both
//   ④ a conversation that stands as it did costs one look; one that has more is read again
//   ⑥ ONE MESSAGE HAS ONE ROW, BY WHICHEVER NAME: said while a window ran it, read of its record, gone on with in a window: each time the row takes the name its card has now. Said twice and read once: the other one still stands. RED of each
//   ⑦ the same by chance: lists that missed some, readings of a part, the same words seconds apart
//   ⑧ what the conversation was rewound past is marked; ⑨ what was not searched is said, with its why, and while the first walk is at it how many are left
//   ⑤ nothing of it where there is nothing to read, or not now: another machine's, one that a window runs, a deleted one, a file nobody can say of whether it stands
import fs from 'node:fs';
import path from 'node:path';
import { anchored } from './scratch.mjs';
import { world } from './lib/record-gone-world.mjs';
import { codexWorlds } from './lib/codex-worlds.mjs';
import { talk as codexTalk, textOf, nameOf, idOf } from './lib/codex-talk.mjs';
import { claudeTalk } from './lib/claude-talk.mjs';
import { agyTalk, CONV as AGY } from './lib/agy-talk.mjs';
import { talk } from './lib/acp-talk.mjs';

const W = world('search-kept'), { REPO, require, at, ok, report, J, DIR, REC, LINES, N, MC, DATA, BUF, CWD, lines, live, begin, ID, write } = W, HOME = path.join(DIR, 'home'), C = codexWorlds({ REPO, HOME, require }), { F } = C, { DatabaseSync } = require('node:sqlite');
const SI = require(at('src/server/search-index.js')), M = require(at('src/search-model.js')), K = require(at('src/server/search-kept.js')), HS = require(at('src/harnesses')), T = require(at('src/transcript-service.js')), H = HS.get('opencode'), quiet = { log() { }, warn() { }, error() { } };
HS.register({ ...H, id: 'acme-agent', label: 'Acme', settings: null, store: { ...H.store } });
let own = begin(), nth = 0;

/** an index of its own in a folder of its own, over these conversations; `ask` and `mod` stand for the product's own */
const index = (list, { dir = path.join(DIR, `ix-${++nth}`), mod = SI, ask, workerFile, live: soon = 0 } = {}) => {
  fs.mkdirSync(dir, { recursive: true }); const ix = mod.create({ dataDir: dir, homeDir: HOME, log: quiet, exitHook: false, bootDelayMs: 1e9, activeSessions: () => live, listConversations: async () => list, ...(ask ? { keptOf: ask } : {}), ...(soon ? { liveDebounceMs: soon } : {}), ...(workerFile ? { workerFile } : {}) }); ix.start();
  const file = () => path.join(SI.indexDirFor(dir, HOME).dir, 'search.db');
  return { ix, dir, walk: () => ix.backfill({ reason: 'test' }), rows: async (sid) => { await ix.close(); const db = new DatabaseSync(file(), { readOnly: true }); try { return db.prepare('SELECT mid, role, body, struck FROM msg WHERE sid = ? ORDER BY id').all(sid); } finally { db.close(); } }, found: async (q) => (await ix.search({ q })).total, end: () => ix.close({ final: true }) };
};
/** what a person sees said in a conversation, as rows: its list's messages of the two sides, in their order, and which of them stand struck */
const saidIn = (cards) => cards.map((m) => [m.role, M.textOf(m), !!m.rewound]).filter(([, b]) => b).map((x) => J(x)), plain = (rows) => rows.map((r) => J([r.role, r.body, r.struck === 1])), struckIn = (l) => l.filter((x) => JSON.parse(x)[2]).length;
const listOf = (program, recs, conv) => { const mm = N.createMessageManager(program, 'v-1', { threadId: conv }); mm.convertHistory(recs); return mm.messages; };
const apart = (a, b) => { const x = [...a].sort(), y = [...b].sort(), i = y.findIndex((w, k) => w !== x[k]); return i < 0 && x.length === y.length ? null : { of: [a.length, b.length], got: (x[i < 0 ? y.length : i] || '').slice(0, 200), want: (y[i < 0 ? y.length : i] || '').slice(0, 200) }; };
/** Claude's own file, as today's list is read from it */
const claudeToday = (conv) => HS.get('claude').store.createReader({ backend: 'claude', backendSessionId: conv, cwd: CWD, host: null, buffer: '' }, conv, { buffersDir: BUF }).raw();
/** a window ran it, and has ended */
const ran = async (program, conv, recs, host = '') => { const id = `sess-7-${++nth}`; fs.writeFileSync(path.join(BUF, `${id}.buf`), recs.map((r) => J(r) + '\n').join('')); fs.writeFileSync(path.join(BUF, `${id}.json`), J({ pid: 1, mode: 'chat', backend: program, sessionId: conv, cwd: CWD, sessionName: 'a talk', ...(host ? { host } : {}) })); const r = await LINES.keepWindow(BUF, id); for (const f of fs.readdirSync(BUF)) if (f.startsWith(`${id}.`)) fs.unlinkSync(path.join(BUF, f)); return r; };
/** two sentences of its own among what was said, one of them in Chinese */
const words = (recs, k, run) => { const u = (n, t) => ({ ts: new Date(Date.parse(recs[recs.length - 1].ts) + n * 1000).toISOString(), type: 'acp', kind: 'user', msgId: `z-${k}-${n}`, content: [{ type: 'text', text: t }] }); recs.push(u(1, `where is quokka${k}`), u(2, '明天再去爬山吧')); recs.forEach((r, i) => { recs[i] = { ...r, n: `${run}.${i + 1}` }; }); return recs; };
const row = (backend, sid, more = {}) => ({ sid, backend, cwd: CWD, host: '', name: '', ...more });

console.log('① PROGRAM BY PROGRAM');
const OC = words(talk(5, 60), 1, 'abcdefgh'), AC = words(talk(8, 30), 2, 'bcdefghi'), AG = words(agyTalk(3, 40, { run: 'agyrun01', cwd: CWD }), 3, 'agyrun01'), C1 = ID(1), C2 = ID(2), X1 = idOf(41), X2 = idOf(42), X3 = F.codexThreadIdOf(C.A1), TAKEN = C.some(C.A1, C.A2, C.A3, C.A4), CT = claudeTalk(4, 30), CT2 = claudeTalk(6, 25);
const undone = (recs, n) => { const at = Date.parse(recs.at(-1).timestamp); return [...recs, { timestamp: new Date(at + 1000).toISOString(), ordinal: recs.length, type: 'event_msg', payload: { type: 'thread_rolled_back', num_turns: n } }]; }, X1T = undone(codexTalk({ id: X1, turns: 9 }), 2), X2T = undone(codexTalk({ id: X2, turns: 7 }), 1), ALL = [row('opencode', 'oc-1'), row('acme-agent', 'ac-1'), row('antigravity', AGY), row('claude', C1), row('claude', C2), row('codex', X1), row('codex', X2), row('codex', X3)];
await ran('opencode', 'oc-1', OC); await ran('acme-agent', 'ac-1', AC); await ran('antigravity', AGY, AG);
const f2 = write(C2, CT2); write(C1, CT); await C.store({ ...TAKEN, [nameOf(X1)]: textOf(X1T), [nameOf(X2)]: textOf(X2T) });
const wantX2 = C.today(X2), wantC = { [C1]: claudeToday(C1), [C2]: claudeToday(C2) }; await own.make(W.its(C2)); await own.make(REC.ofEnded({ backend: 'codex', conv: X2, cwd: CWD, name: '' }));
const both = index(ALL); await both.walk(); const fromFile = { [C2]: (await both.rows(C2)), [X2]: (await both.rows(X2)) };
fs.unlinkSync(f2); await C.store({ ...TAKEN, [nameOf(X1)]: textOf(X1T) });
const WANT = { 'oc-1': saidIn(listOf('opencode', OC, 'oc-1')), 'ac-1': saidIn(listOf('opencode', AC, 'ac-1')), [AGY]: saidIn(listOf('antigravity', AG, AGY)), [C1]: saidIn(listOf('claude', wantC[C1], C1)), [C2]: saidIn(listOf('claude', wantC[C2], C2)), [X1]: saidIn(listOf('codex', C.today(X1), X1)), [X2]: saidIn(listOf('codex', wantX2, X2)), [X3]: saidIn(listOf('codex', C.today(X3), X3)) };
const ofEach = async (x) => { const o = {}; for (const c of ALL) o[c.sid] = apart(plain(await x.rows(c.sid)), WANT[c.sid]); return o; }, anew = index(ALL);
{
  await anew.walk(); const off = await ofEach(anew), names = ['OpenCode', 'one that a plugin brought', 'Antigravity', 'Claude, its file there', 'Claude, its file gone', 'Codex, its file there', 'Codex, its file gone', 'Codex, taken back three times'];
  ALL.forEach((c, i) => ok(!off[c.sid] && WANT[c.sid].length > 5, `${names[i]}: each of its ${WANT[c.sid].length} messages is a row of an index made anew, and nothing else is`, off[c.sid]));
  const struck = Object.fromEntries(ALL.map((c, i) => [names[i], struckIn(WANT[c.sid])])); ok(struck['Claude, its file there'] > 0 && struck['Claude, its file gone'] > 0 && struck['Codex, its file there'] > 0 && struck['Codex, its file gone'] > 0, '…and a message that the conversation was rewound past is one that stands struck there: each row says which it is', struck);
  const q = [await anew.found('quokka1'), await anew.found('quokka2'), await anew.found('quokka3'), await anew.found('爬山'), await anew.found('明天')]; ok(J(q) === J([1, 1, 1, 3, 3]), 'found by a word, and by a Chinese word of two characters', q);
  const all = await anew.ix.search({ q: 'word', limit: 30 }), alone = []; for (let i = 0; i < all.groups.length; i++) alone.push(...(await anew.ix.search({ q: 'word', limit: 1, offset: i })).hits); ok(all.groups.length >= 2 && all.hits.length > 20 && J(alone) === J(all.hits) && all.groups.every((g) => all.hits.filter((h) => h.sid === g.sid).length === Math.min(20, g.count)), `the hits of ${all.groups.length} conversations, taken by one walk, are those of each asked for alone, in the same order`, { n: [all.hits.length, alone.length], groups: all.groups });
  const old = index(ALL, { ask: async () => null }); await old.walk(); const was = await ofEach(old); ok(was['oc-1'] && was['oc-1'].of[0] === 0 && was[AGY].of[0] === 0 && was[C2].of[0] === 0 && was[X2].of[0] === 0 && !was[C1] && !was[X1], 'RED (no record is asked, as released): of five of them it has not one word', Object.fromEntries(Object.entries(was).map(([k, v]) => [k, v && v.of]))); await old.end();
}

console.log('② FROM ITS FILE FIRST');
{
  await both.walk(); const now = { [C2]: (await both.rows(C2)), [X2]: (await both.rows(X2)) }; ok(fromFile[C2].length > 10 && fromFile[X2].length > 5 && J(now) === J(fromFile), 'once its file is gone what our copy has are the very rows that stand, each by its name: not one more', Object.fromEntries(Object.keys(now).map((k) => [k, [fromFile[k].length, now[k].length, now[k].filter((r) => !fromFile[k].some((x) => x.mid === r.mid)).slice(0, 4)]])));
  await both.end();
}

console.log('③ BROKEN OFF, AND GONE ON WITH');
const L1 = words(talk(21, 700), 4, 'cdefghij'); await ran('opencode', 'long', L1); const WL = saidIn(listOf('opencode', L1, 'long'));
/** the product's own asking, and what is asked of it: `cut` = the page at which the hub ends */
const counted = (cut = Infinity, at2 = null) => { const asked = []; return { asked, ask: async (c, why) => { const k = await K.keptOf(c, why); return k && !k.no ? { ...k, page: async (from) => { asked.push(from); if (asked.length > cut) throw new Error('the hub ends'); const p = await k.page(from); return at2 ? at2(p, asked.length) : p; } } : k; } }; };
{
  const a = counted(2), x = index([row('opencode', 'long')], { ask: a.ask }); await x.walk(); const first = (await x.rows('long')).length; await x.end();
  const b = counted(), y = index([row('opencode', 'long')], { dir: x.dir, ask: b.ask }); await y.walk(); const rows = (await y.rows('long'));
  ok(WL.length > 1100 && first >= 900 && first < WL.length && b.asked[0] > 0 && b.asked[0] === a.asked[2] && !apart(plain(rows), WL) && new Set(rows.map((r) => r.mid)).size === rows.length, `${WL.length} messages in portions; the hub ended behind ${first} of them, and the next one goes on from there: each has one row`, { first, asked: [a.asked, b.asked], off: apart(plain(rows), WL) });
  await y.end();
  const w = fs.readFileSync(at('src/search-index-worker.js'), 'utf8'), NOPLACE = MC.write('src/search-index-worker.js', anchored(w, "next === null ? 'done' : 'reading'); return { rows };", "'done'); return { rows };", 'a portion says it is all'), 'a portion says it is all');
  const a2 = counted(2), x2 = index([row('opencode', 'long')], { ask: a2.ask, workerFile: NOPLACE }); await x2.walk(); await x2.end(); const y2 = index([row('opencode', 'long')], { dir: x2.dir, workerFile: NOPLACE }); await y2.walk(); ok((await y2.rows('long')).length < WL.length, 'RED (a portion says that it is all of it): what came behind it is never read', { n: (await y2.rows('long')).length, of: WL.length }); await y2.end();
  let more = false; const c = counted(Infinity, (p, n) => (n === 2 && !more ? { ...p, mark: 'another' } : p)), z = index([row('opencode', 'long')], { ask: c.ask }); await z.walk(); const half = (await z.rows('long')).length; more = true; await z.walk(); ok(half > 0 && half < WL.length && !apart(plain((await z.rows('long'))), WL), 'its record went on while it was read: this walk leaves it, the next one reads what it is by then', { half, off: apart(plain((await z.rows('long'))), WL), asked: c.asked }); await z.end();
}

console.log('④ AS IT STOOD');
{
  const a = counted(), x = index([row('opencode', 'oc-1')], { ask: a.ask }); await x.walk(); const n1 = a.asked.length, rows = J((await x.rows('oc-1'))); await x.walk(); const n2 = a.asked.length;
  ok(n1 === 1 && n2 === 2 && J((await x.rows('oc-1'))) === rows, 'one that stands as it did costs one look', { n1, n2 });
  const more = words(talk(31, 5, 'later'), 5, 'defghijk'); await ran('opencode', 'oc-1', more); await x.walk(); const now = plain((await x.rows('oc-1'))), want = [...WANT['oc-1'], ...saidIn(listOf('opencode', more, 'oc-1'))]; ok(await x.found('quokka5') === 1 && await x.found('quokka1') === 1 && !apart(now, want), 'it was gone on with in another window: what was said there is found too, and each message has one row', apart(now, want));
  await x.end();
}

console.log('⑤ NOT THIS ONE, OR NOT NOW');
{
  ok(await K.keptOf(row('claude', C2, { host: 'm1' }), 'no-transcript') === null && J(await K.keptOf(row('opencode', 'nobody'), 'no-reader')) === J({ no: 'none' }) && await K.keptOf(row('claude', ID(77)), 'no-transcript') === null && await K.keptOf(row('shell', 's-1'), 'no-reader') === null, 'of another machine\'s conversation, one of which nothing is kept, and a terminal there is nothing', null);
  {
    // a copy of a paired machine's conversation is here: each program's lies where that program says, and the walk meets both
    {
      const host = `tb-search-${process.pid}`, far = path.join(REPO, 'data', 'remote-jsonl', host), XF = idOf(77), CF = ID(78), hub = path.join(DIR, 'hub-far'), T77 = codexTalk({ id: XF, turns: 6 }), T78 = claudeTalk(9, 12); fs.mkdirSync(hub, { recursive: true }); fs.mkdirSync(path.join(far, 'codex'), { recursive: true });
      fs.writeFileSync(path.join(hub, 'conversation-index.json'), J({ conv: { [XF]: { hosts: { [host]: { backend: 'codex', cwd: CWD } } }, [CF]: { hosts: { [host]: { backend: 'claude', cwd: CWD } } }, [idOf(79)]: { hosts: { [host]: { backend: 'codex', cwd: CWD } } } } }));
      try {
        fs.writeFileSync(path.join(far, 'codex', `${XF}.jsonl`), textOf(T77)); fs.writeFileSync(path.join(far, `${CF}.jsonl`), T78.map((r) => J(r) + '\n').join('')); fs.cpSync(far, path.join(hub, 'remote-jsonl', host), { recursive: true });   // (this hub's folder, and the one that the tree's readers have)
        const met = SI.copiesHere(hub), x2 = index(met); await x2.walk(); const rows = [(await x2.rows(XF)).length, (await x2.rows(CF)).length]; await x2.end();
        const old = MC.load('src/server/search-index.js', anchored(fs.readFileSync(at('src/server/search-index.js'), 'utf8'), "typeof find === 'function' ? find(sid).cacheRel : `${sid}.jsonl`", '`${sid}.jsonl`', 'all among Claude\'s'), 'all among Claude\'s').copiesHere(hub); ok(J(met.map((c) => [c.sid, c.backend, c.host])) === J([[XF, 'codex', host], [CF, 'claude', host]]) && rows[0] > 5 && rows[1] > 5 && old.length === 1 && old[0].sid === CF, `a Codex and a Claude conversation of a paired machine, a copy of each here, and a third of which there is none: the walk has the two (${rows.join(' and ')} rows); RED (each looked for among Claude's): ${old.length}`, { met, rows, old });
        // …and the one that nobody opened for long lies packed (src/copy-pack.js): what it says is in the index already; an index that is made anew has it laid out for it
        const PK = require(at('src/copy-pack.js')), file = path.join(far, `${CF}.jsonl`), t = new Date(Date.now() - 40 * 86400000), stands = () => [fs.existsSync(file), fs.existsSync(PK.packedName(file))].map(Number).join(''), told = async (x) => ((await x.ix.status()).missedList || []).map((u) => `${u.sid === CF ? 'the packed one' : 'the other'}: ${u.why}`);
        const scene = async (o = {}) => {
          const l = SI.copiesHere(hub).filter((c) => c.sid === CF), x = index(l, o); await x.walk(); const before = (await x.rows(CF)).length; for (const f of [file, path.join(hub, 'remote-jsonl', host, `${CF}.jsonl`)]) { await PK.ready(f); fs.utimesSync(f, t, t); await PK.pack(f); }
          const packed = SI.copiesHere(hub).filter((c) => c.sid === CF).map((c) => ({ ...c, packed: c.packed && { ...c.packed, file } })); l.splice(0, l.length, ...packed); await x.walk(); const r = { before, n: packed.length, after: (await x.rows(CF)).length, stands: stands(), told: await told(x) }; await x.end();
          const y = index(packed, o); await y.walk(); r.anew = (await y.rows(CF)).length; r.then = stands(); r.toldAnew = await told(y); await y.end(); return r;
        };
        for (const d of [far, path.join(hub, 'remote-jsonl', host)]) fs.utimesSync(path.join(d, `${CF}.jsonl`), t, t); const g = await scene(); ok(g.before > 5 && g.n === 1 && g.after === g.before && g.stands === '01' && !g.told.length, `one of them lies packed by now: its ${g.after} rows stand, it stays packed, and nobody is told that it was not searched`, g);
        ok(g.anew === g.before && g.then === '10' && !g.toldAnew.length, 'an index that is made anew has all of it: the copy is laid out to be read', g);
        const blind = await scene({ mod: MC.load('src/server/search-index.js', anchored(fs.readFileSync(at('src/server/search-index.js'), 'utf8'), 'if (c.packed) {', 'if (false) {', 'not known to be packed'), 'not known to be packed') }); ok(blind.anew === 0 && J(blind.toldAnew) === J(['the packed one: device']), 'RED (not known to be packed): an index made anew has not a word of it, and says that no copy is here', blind);
      } finally { fs.rmSync(far, { recursive: true, force: true }); }
    }
    // an agent over the protocol that ran on another machine: its lines are ours, and its rows bear that machine; a conversation of the same number here has its own
    await ran('opencode', 'far-1', words(talk(71, 20), 9, 'ghijklmn'), 'm1'); const x = index([row('opencode', 'far-1', { host: 'm1' }), row('opencode', 'far-1')]); await x.walk(); const db = async () => { await x.ix.close(); const d = new DatabaseSync(path.join(SI.indexDirFor(x.dir, HOME).dir, 'search.db'), { readOnly: true }); const r = d.prepare("SELECT host, COUNT(*) AS n FROM msg WHERE sid = 'far-1' GROUP BY host ORDER BY host").all().map((y) => [y.host, Number(y.n)]); d.close(); return r; };
    const n = saidIn(listOf('opencode', words(talk(71, 20), 9, 'ghijklmn'), 'far-1')).length, got = await db(), hit = (await x.ix.search({ q: 'quokka9' })).hits.map((h) => h.host).sort(); ok(J(got) === J([['', n], ['m1', n]]) && J(hit) === J(['', 'm1']), 'one that ran on another machine, of an agent whose lines are ours: each message is a row, and the row names that machine', { got, n, hit }); await x.end();
  }
  live.set('w-1', { backend: 'opencode', mode: 'chat', backendSessionId: 'oc-1' }); const a = counted(), x = index([row('opencode', 'oc-1')], { ask: a.ask }); await x.walk(); ok(a.asked.length === 0 && (await x.rows('oc-1')).length === 0, 'one that a window runs comes by its own list', a.asked); live.clear();
  const stands = REC.standsSomewhere, was = HS.get('claude').store.standsAt; HS.get('claude').store.standsAt = async () => undefined; await LINES.keepCopy; const k = await K.keptOf(row('claude', C2), 'no-transcript'); ok(!!k && (k.made > 0 || k.no === 'storage'), 'its drive is away: what stands of it is read, and nothing is made anew', k && { made: k.made, no: k.no }); HS.get('claude').store.standsAt = was; void stands; await x.end();
}

{
  const DL = require(at('src/server/deleted-list.js')), was = DL.isGone, gone = new Set(); DL.isGone = (id, p) => gone.has(id) || was(id, p); const play = async (mod) => { const x = index([row('opencode', 'long')], { mod, ask: async (c, why) => { const k = await K.keptOf(c, why); return { ...k, page: async (from) => { const p = await k.page(from); if (from > 0 && !gone.size) { gone.add('long'); await x.ix.forgetConversations(['long']); } return p; } }; } }); await x.walk(); const n = (await x.rows('long')).length; await x.end(); gone.clear(); return n; };
  const now = await play(SI), red = await play(MC.load('src/server/search-index.js', anchored(fs.readFileSync(at('src/server/search-index.js'), 'utf8'), ' || require(\'./deleted-list.js\').isGone(c.sid, c.backend)); if (k && k.read)', '); if (k && k.read)', 'not asked behind a portion'), 'not asked behind a portion')); DL.isGone = was;
  ok(now === 0 && red > 0, 'deleted while a portion of it was fetched: not one word of it is in the index behind that. RED (not asked once more): what was fetched is written back', { now, red });
}

console.log('⑥ ONE MESSAGE, TWO NAMES');
{
  const until = async (fn) => { for (let i = 0; i < 400; i++) { const x = await fn(); if (x) return x; await new Promise((r) => setTimeout(r, 10)); } return null; }, walked = async (s, x) => { await until(() => s._searchIx && s._searchIx.heal === false); await x.ix.call('status', {}); }, NUM = /^[0-9a-z]{8}\.\d+/, kinds = (rows) => [rows.filter((r) => NUM.test(r.mid)).length, rows.filter((r) => r.mid.startsWith('h:')).length, rows.length];
  for (const [program, conv, recs, what] of [['opencode', 'both-1', words(talk(41, 40), 6, 'efghijkl'), 'OpenCode'], ['antigravity', AGY.replace(/^1/, '2'), words(agyTalk(6, 40, { run: 'agyrun06', conv: AGY.replace(/^1/, '2'), cwd: CWD, more: true }), 7, 'agyrun06'), 'Antigravity, with other agents\' messages']]) {
    const runs = (w) => { const mm = N.createMessageManager(program, w, { threadId: conv }); mm.convertHistory(recs); return { backend: program, mode: 'chat', backendSessionId: conv, host: null, _normalizer: mm }; }, s = runs('w-1'), mm = s._normalizer, want = saidIn(mm.messages), x = index([row(program, conv)], { live: 5 });
    live.set('w-1', s); x.ix.noteLive(s); await walked(s, x); const a = await x.rows(conv); live.clear();
    await ran(program, conv, recs); await x.walk(); const b = await x.rows(conv), found = await x.found(program === 'opencode' ? 'quokka6' : 'quokka7');
    const s2 = runs('w-2'); live.set('w-2', s2); x.ix.noteLive(s2); await walked(s2, x); const c = await x.rows(conv); live.clear(); await x.walk(); const d = await x.rows(conv);
    ok(want.length > 40 && J([a, b, c, d].map(kinds)) === J([[0, want.length, want.length], [want.length, 0, want.length], [0, want.length, want.length], [want.length, 0, want.length]]) && [a, b, c, d].every((r) => !apart(plain(r), want)) && found === 1, `${what}: ${want.length} messages heard live, read of the record, gone on with in a window, and read again: one row each time, by the name that its card has then`, { want: want.length, kinds: [a, b, c, d].map(kinds), off: [a, b, c, d].map((r) => apart(plain(r), want)), found });
    await x.end();
  }
  // by hand: what a list tells, what a record tells, and what stands then
  const T0 = Date.UTC(2027, 0, 1), card = (mid, at, words, more = {}) => ({ id: `x:${mid}`, ts: T0 + at * 1000, role: 'user', content: [{ type: 'text', text: words }], ...more }), stand = async (workerFile, ...steps) => {
    const x = index([], { ...(workerFile ? { workerFile } : {}) }); for (const [op, ...msgs] of steps) await (op === 'live' ? x.ix.call('appendMessages', { sid: 'c-1', host: '', backend: 'opencode', msgs }) : x.ix.call('indexKept', { sid: 'c-1', backend: 'opencode', mark: `m${++nth}`, next: null, msgs })); const r = (await x.rows('c-1')).map((y) => `${y.mid} ${y.body}`); await x.end(); return r; };
  const A = card('h:aaa:9', 10, 'go on'), B = card('h:aaa:9.1', 40, 'go on'), kA = card('abcdefgh.3', 10.04, 'go on'), kB = card('abcdefgh.9', 40.04, 'go on');
  const two = { 'both live, the later one read back': await stand(null, ['live', A, B], ['kept', kB]), 'the earlier one': await stand(null, ['live', A, B], ['kept', kA]), 'both read back': await stand(null, ['live', A, B], ['kept', kA, kB]), 'both read, one of them in the list of a window': await stand(null, ['kept', kA, kB], ['live', B]), 'one live, both read back': await stand(null, ['live', B], ['kept', kA, kB]) };
  ok(J(two) === J({ 'both live, the later one read back': ['h:aaa:9 go on', 'abcdefgh.9 go on'], 'the earlier one': ['abcdefgh.3 go on', 'h:aaa:9.1 go on'], 'both read back': ['abcdefgh.3 go on', 'abcdefgh.9 go on'], 'both read, one of them in the list of a window': ['abcdefgh.3 go on', 'h:aaa:9.1 go on'], 'one live, both read back': ['abcdefgh.3 go on', 'abcdefgh.9 go on'] }), 'the same words said twice: where one of them alone is met again, the other one still stands under its own name; never three rows, never one', two);
  const apart2 = [await stand(null, ['live', A], ['kept', card('abcdefgh.3', 200, 'go on')]), await stand(null, ['live', A], ['kept', card('abcdefgh.3', 10, 'go on', { who: 'peer' })]), await stand(null, ['live', A], ['kept', card('abcdefgh.3', 10, 'go on', { role: 'assistant' })]), await stand(null, ['live', A], ['kept', card('abcdefgh.3', 10, 'go on then')]), await stand(null, ['live', card('m:msg_1', 10, 'go on')], ['kept', kA])];
  ok(apart2.every((r) => r.length === 2), 'three minutes apart, by another sender, of the other side, in other words, under a name of another kind: two messages', apart2);
  const key = ['sk-', 'ant-'].join('') + 'a1B2c3D4e5F6g7H8i9J0', secret = await stand(null, ['live', card('h:bbb:9', 10, `the key is ${key}, take it`), A], ['kept', card('abcdefgh.3', 10, 'the key is sk-«redacted», take it')]); ok(J(secret) === J(['h:aaa:9 go on', 'abcdefgh.3 the key is sk-«redacted», take it']), 'a secret that was taken out of the kept line: the row that had it goes for the one without it, and no other does', secret);
  const bare = await stand(null, ['live', card('h:ccc:9', 8, 'a word of its own'), card('h:bbb:9', 10, key)], ['kept', card('abcdefgh.3', 10, 'sk-«redacted»')]); ok(bare.length === 3 && bare[0] === 'h:ccc:9 a word of its own', 'a message that was nothing but a secret: nobody can say whose row it is, and none goes', bare.length);
  const w = fs.readFileSync(at('src/search-index-worker.js'), 'utf8'), red = (from, to, tag) => MC.write('src/search-index-worker.js', anchored(w, from, to, tag), tag), NONE = red('&& takesName(other[numbered]', '&& false && takesName(other[numbered]', 'each name has a row'), ONCE = red('if (r) { r.taken = true;', 'if (r) {', 'a row is taken twice'), FAR = red('SAME_MS = 60000', 'SAME_MS = Infinity', 'however far apart');
  const reds = { none: await stand(NONE, ['live', A, B], ['kept', kA, kB]), once: await stand(ONCE, ['live', B], ['kept', kA, kB]), far: await stand(FAR, ['live', A], ['kept', card('abcdefgh.3', 200, 'go on')]) }; ok(reds.none.length === 4 && reds.once.length === 1 && reds.far.length === 1, 'RED: where each name has a row of its own two messages are four; where a row is taken more than once, or however far apart, one of two is lost', reds);
}

console.log('⑦ BY CHANCE');
{
  // messages of a few words and two senders, some of them seconds apart; lists that missed some of them, readings of all or of a part, in any order. `met`: every message that one of them told; `last`: the name it was told by last
  const dice = (seed) => { let x = seed >>> 0; return (n) => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return Math.floor((x / 4294967296) * n); }; }, WORDS = ['go on', 'yes', 'go on', 'and the other one?', 'stop'], SEEDS = 150;
  const play = async (workerFile) => {
    const x = index([], { ...(workerFile ? { workerFile } : {}) }), worlds = [];
    for (let seed = 1; seed <= SEEDS; seed++) {
      const d = dice(seed), n = 3 + d(12), its = [], by = new Map(); let t = Date.UTC(2027, 0, 1); for (let i = 0; i < n; i++) { t += [300, 5000, 40_000, 70_000, 600_000][d(5)]; const w = WORDS[d(5)], who = d(5) ? null : 'peer', h = by.get(w + who) || 0; by.set(w + who, h + 1); its.push({ t, w, who, role: d(4) ? 'user' : 'assistant', list: `h:${w.length}${who ? 'p' : 'm'}:${w.length}${h ? `.${h}` : ''}`, num: `abcdefgh.${i * 3 + 1}` }); }
      const card = (m, name, ms) => ({ id: `x:${name}`, ts: m.t + ms, role: m.role, content: [{ type: 'text', text: m.w }], who: m.who }), met = new Map(), whole = d(3) === 0; let all = false, told = [];
      for (let k = 2 + d(4); k > 0; k--) { const num = k % 2 === 0, some = its.filter(() => (whole && !met.size) || d(6) > 0 || (num && d(2) > 0)); if (!met.size) all = some.length === n; for (const m of some) met.set(m, num ? m.num : m.list); told = some.map((m) => met.get(m)); await x.ix.call(num ? 'indexKept' : 'appendMessages', num ? { sid: `s-${seed}`, backend: 'opencode', mark: `k${k}`, next: null, msgs: some.map((m) => card(m, m.num, 0)) } : { sid: `s-${seed}`, host: '', backend: 'opencode', msgs: some.map((m) => card(m, m.list, -d(900))) }); }
      const near = its.some((a, i) => its.some((b, j) => j > i && a.w === b.w && a.who === b.who && a.role === b.role && b.t - a.t < 62_000)); worlds.push({ seed, met, near, all, told });
    }
    const out = { clear: 0, close: 0, whole: 0, wrong: [] };
    for (const w of worlds) {
      const rows = (await x.rows(`s-${w.seed}`)).map((r) => r.mid), want = [...w.met.values()], off = (why) => out.wrong.push({ seed: w.seed, why, rows, want }); if (new Set(rows).size !== rows.length || rows.length > want.length) off('more rows than messages'); if (w.told.some((m) => !rows.includes(m))) off('one that was told last has no row');
      if (!w.near) { out.clear++; if (J(rows.slice().sort()) !== J(want.slice().sort())) off('not each by its last name'); } else { out.close++; if (w.all) { out.whole++; if (rows.length !== want.length) off('one of them is lost'); } }
    }
    await x.end(); return out;
  };
  const now = await play(), w = fs.readFileSync(at('src/search-index-worker.js'), 'utf8'), ONCE = await play(MC.write('src/search-index-worker.js', anchored(w, 'if (r) { r.taken = true;', 'if (r) {', 'a row is taken twice'), 'a row is taken twice'));
  ok(!now.wrong.length && now.clear > 20 && now.whole > 10, `${SEEDS} conversations: in ${now.clear} nobody said the same twice within a minute: each message that was told has one row, by its last name; in ${now.close} somebody did: never more rows than messages, each that was told last has its own, and in the ${now.whole} that were heard whole none is lost`, { wrong: now.wrong.slice(0, 3), n: now.wrong.length, clear: now.clear, whole: now.whole });
  ok(ONCE.wrong.length > 0, 'RED (a row is taken more than once): a seed meets it', ONCE.wrong.length);
}

console.log('⑧ REWOUND');
{
  const conv = 'back-1', recs = words(talk(51, 12), 8, 'fghijklm'), mm = N.createMessageManager('opencode', 'w-5', { threadId: conv }); mm.convertHistory(recs); const s = { backend: 'opencode', mode: 'chat', backendSessionId: conv, host: null, _normalizer: mm }, x = index([row('opencode', conv)], { live: 5 });
  live.set('w-5', s); x.ix.noteLive(s); for (let i = 0; i < 400 && !(s._searchIx && s._searchIx.heal === false); i++) await new Promise((r) => setTimeout(r, 10));
  const card = mm.messages.find((m) => M.textOf(m).includes('quokka8')), other = mm.messages.find((m) => M.textOf(m).includes('爬山')), ask = async (q) => { const r = await x.ix.search({ q }); return [r.total, r.hits.map((h) => h.struck === true)]; };
  const before = await ask('quokka8'); card.rewound = 'rewind'; const then = await ask('quokka8'); delete card.rewound; const back = await ask('quokka8'); other.rewound = 'superseded'; const out = [await ask('爬山'), (await x.ix.search({ q: '爬山' })).groups.map((g) => g.count)]; live.clear(); await x.end();
  ok(J(before) === J([1, [false]]) && J(then) === J([1, [true]]) && J(back) === J([1, [false]]) && J(out) === J([[0, []], [0]]), 'while a window runs it its list says what stands rewound now; and a message that its program took out of it is found by nothing, for it has no card to go to', { before, then, back, out });
  // an index from before says nothing of it: it reads each file once more, and no row goes or comes twice
  const dir = path.join(DIR, 'ix-old'), a = index([row('claude', C1)], { dir }); await a.walk(); const had = await a.rows(C1); await a.ix.close(); const f = path.join(SI.indexDirFor(dir, HOME).dir, 'search.db'), db = new DatabaseSync(f); db.exec('ALTER TABLE msg DROP COLUMN struck'); db.close(); await a.walk(); const now = await a.rows(C1); await a.walk(); ok(had.some((r) => r.struck === 1) && J(now) === J(had), 'an index that an earlier version wrote: after its next walk each row says it too, the same rows', { had: had.length, now: now.length, struck: now.filter((r) => r.struck).length }); await a.end();
}

console.log('⑨ WHAT WAS NOT SEARCHED, AND WHY');
{
  const w = fs.readFileSync(at('src/search-index-worker.js'), 'utf8'), SMALL = MC.write('src/search-index-worker.js', anchored(w, 'maxBytes = 512 * 1024 * 1024', 'maxBytes = 40 * 1024', 'a file is too large sooner'), 'a file is too large sooner'), big = ID(31), small = ID(32), away = ID(33), none = ID(34), fb = write(big, claudeTalk(33, 120)); write(small, claudeTalk(34, 4));
  const st = HS.get('claude').store, was = st.standsAt; st.standsAt = async (conv, ...r) => (conv === away ? undefined : was.call(st, conv, ...r)); const fa = write(away, claudeTalk(35, 4)); await own.make(W.its(away)); fs.unlinkSync(fa); st.standsAt = was; await own.gone(W.its(away)); await own.drop([W.its(away)]); st.standsAt = async (conv, ...r) => (conv === away ? undefined : was.call(st, conv, ...r));
  const LIST = [row('claude', big, { name: 'The big one' }), row('claude', small), row('claude', away), row('claude', none), row('opencode', 'never-here', { name: 'Elsewhere' }), row('claude', ID(35), { host: 'm1' }), row('opencode', 'oc-1')]; let hold = null, asked = 0;
  const x = index(LIST, { workerFile: SMALL, ask: async (c, why) => { asked++; if (hold) await hold; return K.keptOf(c, why); } }); let go; hold = new Promise((r) => { go = r; }); const first = x.walk(); for (let i = 0; i < 400 && !asked; i++) await new Promise((r) => setTimeout(r, 10));
  const during = (({ left, missed }) => ({ left, missed }))(x.ix.stats()); go(); hold = null; await first; const s1 = await x.ix.status(), told = Object.fromEntries((s1.missedList || []).map((u) => [u.sid, u.why])), after = (({ left, missed }) => ({ left, missed }))(x.ix.stats());
  ok(during.left > 0 && during.left <= LIST.length && during.missed === undefined, 'while the first walk is at it, it says how many it has not come to, and of none that it was not searched', during);
  ok(J(told) === J({ [big]: 'too-large', [away]: 'storage', 'never-here': 'program', [ID(35)]: 'device' }) && J(after) === J({ left: undefined, missed: 4 }) && s1.missedList[0].name === 'The big one', 'then which ones were not searched, each with its why: too large, its drive away, its program alone has it, on another device. Nothing of one in which nobody said a word', { told, after });
  await x.walk(); const again = Object.fromEntries(((await x.ix.status()).missedList || []).map((u) => [u.sid, u.why])); fs.writeFileSync(fb, claudeTalk(33, 3, { more: false }).map((r) => J(r) + '\n').join('')); st.standsAt = was; await x.walk(); const later = Object.fromEntries(((await x.ix.status()).missedList || []).map((u) => [u.sid, u.why])); ok(J(again) === J(told) && !later[big] && !later[away] && x.ix.stats().missed === 2, 'the next walk says the same, and one that can be read by then is told of no more', { again, later });
  // one that was searched before, and grew past the bound: what the index has of it is still found, so it is never told as not searched
  write(small, claudeTalk(34, 120)); await x.walk(); const grown = ((await x.ix.status()).missedList || []).filter((u) => u.sid === small || u.why === 'device').map((u) => [u.why, u.part === true]); ok(J(grown.sort()) === J([['device', false], ['too-large', true]]), 'one that was searched before and is too large by now is told as searched in part', grown);
  const marks = async (sid) => { const [r] = (await x.rows(sid)).filter((y) => y.body.length > 20), { hits } = await x.ix.search({ q: r.body.slice(0, 18) }), h = hits.find((y) => y.sid === sid); return h ? h.part === true : 'not found'; }, of = [await marks(small), await marks(big)]; ok(J(of) === J([true, false]), '…and its hits say so, where those of a conversation that was searched whole do not', of);
  await x.end();
}

await anew.end(); await own.stop(); report();
