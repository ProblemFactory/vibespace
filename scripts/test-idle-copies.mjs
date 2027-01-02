#!/usr/bin/env node
// test-idle-copies.mjs — FAST (in-process: the real threads of the records and of the index over scratch files; no hub, no real CLI): A RECORD OF EACH CONVERSATION, MADE WHILE NOTHING ELSE IS ASKED (src/server/idle-copies.js, src/record-store.js SHARE / idle, src/server/search-kept.js; row B-333c).
//   ① WHICH ONES, AND IN WHICH ORDER: those that their program clears away within a week first, the nearest first; then all with a file of their own, the one used last first. None that runs, none of another machine, none that is a copy already
//   ② made, each once; one that has a record is not asked for, one that cannot be made is not asked for again until it is another
//   ③ ITS PART OF THE ROOM: no more than six tenths, and nothing that somebody opened goes for it; what somebody opens then takes the place of those first. Little free disk: none. RED of each
//   ④ A CONVERSATION THAT ONLY A RECORD CAN BE SEARCHED BY is found though the room is full: made, read into the index and let go; not made again at the next walk, and again once more was said. One that was opened meanwhile stays
//   ⑤ it ends where the machine is busy, the loop lags, the person wants none, the walk had enough
import fs from 'node:fs';
import path from 'node:path';
import { anchored } from './scratch.mjs';
import { world, recordBytes } from './lib/record-gone-world.mjs';
import { claudeTalk } from './lib/claude-talk.mjs';
import { talk } from './lib/acp-talk.mjs';

const W = world('idle-copies'), { REPO, require, at, ok, report, J, DIR, REC, LINES, STORE, MC, ROOT, DATA, BUF, CWD, live, ID, write, mutant } = W, HOME = path.join(DIR, 'home'), IC = require(at('src/server/idle-copies.js')), SI = require(at('src/server/search-index.js')), K = require(at('src/server/search-kept.js')), F = require(at('src/record-form.js')), { DatabaseSync } = require('node:sqlite');
const DAY = 86400000, NOW = Date.UTC(2027, 0, 1), open = (f) => { const db = new DatabaseSync(f); db.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = OFF'); return db; }, its = (conv) => W.its(conv); let nth = 0;
/** an owner of the records with a ceiling of its own, in a folder of its own */
const owner = (most = null) => { const o = REC.create({ dataDir: DATA, buffersDir: BUF, place: () => ({ dir: path.join(DIR, `rec-${++nth}`) }), isGone: () => false, log: () => { }, settle: null, ours: { copies: (w) => LINES.copiesOf(DATA, w.program, w.conv), keep: (w) => LINES.keepCopy(DATA, w), stands: (w) => LINES.standsAs(DATA, w.program, w.conv) }, ...(most ? { most } : {}) }); REC.install(o); return o; };
const base = W.begin(); await base.stop();   // (the product's own beginning: whose the files are)
const row = (sid, more = {}) => ({ sid, backend: 'claude', cwd: CWD, host: '', name: '', at: NOW - DAY, ...more }), calm = { busy: () => false, lag: async () => 0, now: () => NOW }, copier = (o, more = {}) => IC.create({ records: () => o, asked: (c) => its(c.sid), isFile: (b) => REC.sourceOf(b) === 'file', clearsAfter: (b) => (b === 'claude' ? 30 : null), runs: (c) => c.runs === true || c.ours === true, ...calm, ...more });

console.log('① WHICH ONES, AND WHEN');
{
  const L = [row('new', { at: NOW - DAY }), row('old', { at: NOW - 26 * DAY }), row('older', { at: NOW - 29 * DAY }), row('runs', { runs: true, at: NOW }), row('far', { host: 'm1' }), row('copy', { ours: true }), row('codex-old', { backend: 'codex', at: NOW - 300 * DAY }), row('lines', { backend: 'opencode' }), row('nobody knows when', { at: 0 })], o = { now: NOW, clearsAfter: (b) => (b === 'claude' ? 30 : null), runs: (c) => !!c.runs || !!c.ours, isFile: (b) => b !== 'opencode' }, r = IC.ranksOf(L, o);
  ok(J(r.soon.map((c) => c.sid)) === J(['older', 'old']) && J(r.recent.map((c) => c.sid)) === J(['new', 'old', 'older', 'codex-old', 'nobody knows when']) && IC.ranksOf(L, { ...o, clearsAfter: () => null }).soon.length === 0, 'first those that go within a week, the nearest first; then all, the one used last first; none that runs, is a copy, or is on another machine', r);
  const store = require(at('src/harnesses')).get('claude').store; ok(store.clearsAfter(() => 36500) === 36500 && store.clearsAfter(() => 0) === 30 && store.clearsAfter(() => undefined) === 30 && typeof require(at('src/harnesses')).get('codex').store.clearsAfter !== 'function', 'after how many days Claude takes one away is asked of its setting, and is its own default where that is left alone', null);
}

console.log('② EACH ONCE');
const N = 8, IDS = Array.from({ length: N }, (_, i) => ID(200 + i)); IDS.forEach((id, i) => write(id, claudeTalk(300 + i, 12, { more: false })));
const LIST = IDS.map((id, i) => row(id, { at: NOW - (i + 1) * DAY }));
{
  const o = owner(), order = [], R = { ...o, idle: (w, q) => { order.push(w.conv); return o.idle(w, q); } }, c = copier(R); await o.make(its(IDS[3])); const n = await c.recent([...LIST].reverse()), room = await o.room();
  ok(n === N - 1 && J(order) === J(IDS.filter((x) => x !== IDS[3])) && IDS.every((x) => room.has(its(x))) && c.stats().ended === 'done', 'the one used last first; one that has a record is passed over', { n, order: order.map((x) => x.slice(-3)), ended: c.stats() });
  const again = await c.recent(LIST); ok(again === 0 && order.length === N - 1, 'the next walk asks for none of them', { again });
  const bad = ID(290); fs.writeFileSync(W.store.placesOf(bad, CWD)[0], ''); const a = await c.recent([row(bad)]), b = await c.recent([row(bad)]), k = order.filter((x) => x === bad).length; write(bad, claudeTalk(3, 3)); const d = await c.recent([row(bad, { at: NOW })]); ok(a === 0 && b === 0 && k === 1 && d === 1, 'one in which nothing stands is asked for once, and again when it is another', { a, b, k, d }); await o.stop();
}

console.log('③ ITS PART OF THE ROOM');
const ONE = await recordBytes({ STORE, open, dir: path.join(DIR, 'size'), file: W.store.placesOf(IDS[0], CWD)[0], conv: IDS[0] });
{
  const most = ONE * 10, o = owner(most), c = copier(o); await o.make(its(IDS[7])); await o.make(its(IDS[6])); const n = await c.recent(LIST), room = await o.room(), { bytes } = await o.sizes();
  ok(n >= 2 && n < N - 2 && bytes <= most * 0.6 && room.has(its(IDS[7])) && room.has(its(IDS[6])) && room.has(its(IDS[0])) && !room.has(its(IDS[5])) && c.stats().ended === 'full', `a room of ten: what was opened stands, and ${n} beside it, those used last, up to six tenths`, { n, share: bytes / most, ended: c.stats() });
  const more = Array.from({ length: 6 }, (_, i) => ID(240 + i)); more.forEach((id, i) => write(id, claudeTalk(340 + i, 12, { more: false }))); for (const id of more) await o.make(its(id)); const now = await o.room(), idle = LIST.slice(0, n).filter((x) => now.has(its(x.sid))).length;
  ok(more.every((x) => now.has(its(x))) && idle < n && now.has(its(IDS[7])) && now.has(its(IDS[6])), 'then somebody opens six more: those that nobody asked for go for them, and none that somebody had opened', { idle, n, has: [7, 6].map((i) => now.has(its(IDS[i]))) }); await o.stop();
  // the folder's own rules, without the thread
  const dir = (k) => path.join(DIR, `own-${k}`), put = (S, st, id, idle) => st.make({ program: 'claude', conv: id, who: id, whose: { conv: id }, mark: 'm', where: { files: [W.store.placesOf(id, CWD)[0]], conv: id }, ...(idle ? { idle } : {}) }), two = async (S, k, more2 = {}) => { const st = S.create({ open, dir: dir(k), most, down: Math.floor(most * 0.8), ...more2 }), said = []; await put(S, st, IDS[0]); for (const id of IDS.slice(1)) said.push((await put(S, st, id, 'keep')).no || 'made'); const r = { said, share: st.sizes().bytes / most, first: !!st.find({ program: 'claude', conv: IDS[0] }) }; st.close(); return r; };
  const now2 = await two(STORE, 'now'), poor = await two(STORE, 'poor', { free: () => 3 * 1024 ** 3 }), red = await two(mutant('src/record-store.js', "const quiet = !!idle && !was;", 'const quiet = false;', 'as anybody\'s'), 'red'); ok(now2.share <= 0.6 && now2.first && now2.said.includes('full') && poor.said.every((x) => x === 'full'), 'no more than its part; and none where less than four gigabytes of the disk are free', { now2, poor }); ok(red.share > 0.6, 'RED (made as for somebody who opens it): it takes all of the room', red);
  const last = async (S, k) => { const st = S.create({ open, dir: dir(k), most, down: Math.floor(most * 0.85) }), seen = []; await put(S, st, IDS[0]); await put(S, st, IDS[1], 'keep'); await put(S, st, IDS[2], 'keep'); for (const id of [...more, ...IDS.slice(3, 8)]) { await put(S, st, id); const l = st.room().stems; seen.push([IDS[0], IDS[1], IDS[2]].map((x) => (l.includes(F.stemOf({ program: 'claude', conv: x })) ? 1 : 0)).join('')); } st.close(); return [...new Set(seen)]; };
  const a = await last(STORE, 'last'); ok(a.includes('100') && !a.includes('011'), 'when room is needed they are the first to go, before one that was opened long ago', a);
  // its file is found in another place (filed away, a folder that has another name by now): its row is written anew for that, and it is still one that nobody asked for
  const far = async (S, k) => { const st = S.create({ open, dir: dir(k), most, down: Math.floor(most * 0.97) }), stem = (id) => F.stemOf({ program: 'claude', conv: id }), src = W.store.placesOf(IDS[1], CWD)[0], to = path.join(path.dirname(src), `elsewhere-${k}.jsonl`); await put(S, st, IDS[0]); await put(S, st, IDS[1], 'keep'); fs.copyFileSync(src, to); st.moved({ stem: stem(IDS[1]), src: to }); const seen = []; for (const id of [...more, ...IDS.slice(2, 8)]) { await put(S, st, id); const l = st.room().stems; seen.push([IDS[0], IDS[1]].map((x) => (l.includes(stem(x)) ? 1 : 0)).join('')); } st.close(); return [...new Set(seen)]; };
  const c1 = await far(STORE, 'moved'), c2 = await far(mutant('src/record-store.js', 'ORDER BY idle = 0, used', 'ORDER BY used', 'by use alone'), 'moved-red'); ok(c1.includes('10') && !c1.includes('01') && !c2.includes('10'), 'one whose file moved meanwhile is still the first to go. RED (by their use alone): what was opened goes first', { c1, c2 });
}

console.log('④ SEARCHED WITHOUT ONE');
{
  const ran = async (conv, recs) => { const id = `sess-9-${++nth}`; fs.writeFileSync(path.join(BUF, `${id}.buf`), recs.map((r) => J(r) + '\n').join('')); fs.writeFileSync(path.join(BUF, `${id}.json`), J({ pid: 1, mode: 'chat', backend: 'opencode', sessionId: conv, cwd: CWD, sessionName: '' })); await LINES.keepWindow(BUF, id); for (const f of fs.readdirSync(BUF)) if (f.startsWith(`${id}.`)) fs.unlinkSync(path.join(BUF, f)); };
  const lines = (k, run) => { const recs = talk(60 + k, 12, `w${run}`); recs.push({ ts: new Date(Date.parse(recs.at(-1).ts) + 1000).toISOString(), type: 'acp', kind: 'user', msgId: `q-${run}`, content: [{ type: 'text', text: `the word is quokka${run}` }] }); return recs.map((r, i) => ({ ...r, n: `${run}.${i + 1}` })); }, CONV = Array.from({ length: 8 }, (_, i) => `many-${i}`), run = (i) => `runnr00${i}`; for (const [i, c] of CONV.entries()) await ran(c, lines(i, run(i)));
  const size = owner(); await size.make({ program: 'opencode', conv: CONV[0] }); const one = (await size.sizes()).bytes; await size.stop();
  const o = owner(one * 6), asked = [], idle = o.idle, letGo = o.letGo; o.idle = (w, q = {}) => { asked.push([w.conv, q.once ? 'once' : 'keep']); return idle(w, q); }; let held = null; o.letGo = async (w, made) => { if (held === w.conv) await o.find(w); return letGo(w, made); };
  fs.mkdirSync(path.join(DIR, 'ix')); const list = CONV.map((sid) => ({ sid, backend: 'opencode', cwd: CWD, host: '', name: '' })), ix = SI.create({ dataDir: path.join(DIR, 'ix'), homeDir: HOME, log: { log() { }, warn() { }, error() { } }, exitHook: false, bootDelayMs: 1e9, activeSessions: () => live, listConversations: async () => list }); ix.start(); held = CONV[6]; await ix.backfill({ reason: 'test' });
  const found = []; for (let i = 0; i < 8; i++) found.push((await ix.search({ q: `quokkarunnr00${i}` })).total); const room = await o.room(), { bytes } = await o.sizes(), onces = asked.filter(([, h]) => h === 'once').map(([c]) => c), has = CONV.filter((c) => room.has({ program: 'opencode', conv: c }));
  ok(found.every((n) => n === 1) && onces.length >= 3 && has.length + onces.length === 9 && has.includes(CONV[6]), `a room for six records and eight conversations: each is found; ${has.length} have a record by then, those past their part were read and let go, and one that was opened meanwhile stays`, { found, onces, has, share: bytes / (one * 6) });
  asked.length = 0; await ix.backfill({ reason: 'again' }); const twice = asked.filter(([, h]) => h === 'once').map(([c]) => c); await new Promise((r) => setTimeout(r, 15)); await ran(CONV[7], lines(9, 'runnr009')); asked.length = 0; await ix.backfill({ reason: 'more' }); const now = asked.filter(([, h]) => h === 'once').map(([c]) => c); ok(twice.length === 0 && J(now) === J([CONV[7]]) && (await ix.search({ q: 'quokkarunnr009' })).total === 1 && (await ix.search({ q: 'quokkarunnr007' })).total === 1, 'the next walk makes none of those again; one in which more was said is read again', { twice, now });
  const s = ix.stats(); ok(!s.missed, 'and none of them is told as not searched', s.missed); await ix.close({ final: true }); await o.stop(); void K;
}

console.log('⑤ WHEN IT ENDS');
{
  const o = owner(), fresh = Array.from({ length: 5 }, (_, i) => ID(270 + i)); fresh.forEach((id, i) => write(id, claudeTalk(370 + i, 4, { more: false }))); const L = fresh.map((id) => row(id)); let k = 0;
  const busy = copier(o, { busy: () => ++k > 2 }), a = [await busy.recent(L), busy.stats().ended], slow = copier(o, { lag: async () => 80 }), b = [await slow.recent(L), slow.stats().ended], some = copier(o, { most: 1 }), c = [await some.recent(L), some.stats().ended], over = copier(o, { over: () => true }), d = [await over.recent(L), over.stats().ended]; await o.stop();
  const none = REC.create({ dataDir: DATA, buffersDir: BUF, place: () => ({ dir: path.join(DIR, 'rec-off') }), keeps: () => false, log: () => { } }); const off = copier(none), e = [await off.recent(L), off.stats().ended, off.stats().asked]; await none.stop(); const two = copier(null), f = await two.recent(L);
  ok(J([a, b, c, d]) === J([[2, 'busy'], [0, 'busy'], [1, 'enough'], [0, 'busy']]) && J(e) === J([0, 'off', 1]) && f === 0, 'the machine has other work, the loop lags, the walk had enough, the hub ends; the person wants none: it asks once and ends; no records are kept here', { a, b, c, d, e, f });
  const log = [], list = [row(IDS[1]), row(IDS[2])], dir = path.join(DIR, 'ix-order'); fs.mkdirSync(dir); let go = null; const gate = new Promise((r) => { go = r; }), ix = SI.create({ dataDir: dir, homeDir: HOME, log: { log() { }, warn() { }, error() { } }, exitHook: false, bootDelayMs: 1e9, activeSessions: () => live, listConversations: async () => list, copies: { soon: async (l) => { log.push(['soon', l.length, ix.stats().walked]); }, recent: async (l) => { log.push(['recent', l.length, ix.stats().walked]); await gate; } } }); ix.start(); await ix.backfill({ reason: 'test' }); ok(J(log) === J([['soon', 2, 0], ['recent', 2, 2]]), 'the walk of the search waits for those that go soon, and for none of the others', log); go(); await ix.close({ final: true });
}
report();
