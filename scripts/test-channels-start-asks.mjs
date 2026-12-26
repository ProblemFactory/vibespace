#!/usr/bin/env node
// test-channels-start-asks — row B-9a2a (主开发 r17908 (c)): THE CHANNELS' START LOOKS FOR OPEN ACCESS REQUESTS ONCE, IN SLICES. The boot reconcile gives each open
// request two things: a pointer the person hid comes back (resurfacePointers), one filed before its own row is drawn again as the row (upgradePointers). Each
// walked every conversation of the index, both in the one turn the start is. Now one walk finds the rows that hold a request (openRequestRows, the engine's
// budgeted walk), and both read those rows as they stand when it is done.
//   §1 THE SAME OUTCOME as the release's two walks (a copy), in slices and in one turn: every case of a request, on a real engine and a real For you
//   §2 WHAT ONE TURN READS, counted: a row a slice; RED: the release's two walks, every row twice in one turn
//   §3 WHAT HAPPENS MEANWHILE: a request decided between two slices is let be, one filed is left as it is; a stop ends the walk and nothing is acted on
//   §4 MEASURED, printed alone (no clock is judged here): the longest stretch over a big made-up index, by the engine's own slices
// Run: node scripts/test-channels-start-asks.mjs
import { anchored, scratchDir } from './scratch.mjs';   // FIRST (§113)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { engineSource } from './channels-engine-src.mjs';
import { checker } from './lib/check.mjs';
import { holdOf } from './jobs-store-kit.mjs';   // the meter: the loop's longest stretch, less the wait for a core

const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const require = createRequire(import.meta.url);
const ENG = require('../src/server/channels-engine.js'), { UserTodoManager } = require('../src/user-todos.js'), FA = require('../src/foryou-actions.js');
const { ok, report } = checker();
const TMP = scratchDir('channels-start-asks'), MU = mutantCopies('channels-start-asks', REPO);
process.on('exit', () => { try { fs.rmSync(TMP, { recursive: true, force: true }); } catch { } });
const A = 'mail', T = Date.UTC(2026, 11, 20, 12, 0, 0), H = 3600e3, N = 1500, quiet = { log() { }, info() { }, warn() { }, error() { } }, same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const SRC = engineSource(REPO), BOTH_WALK = MU.load('src/server/channels-engine.js', anchored(SRC, 'const rows = await openRequestRows();', 'const rows = Object.keys(store.index.live());', 'each pass walks every row'), 'each-pass-walks');

/** each case of a request at a start: the row it stands on, its request(s), and how its For-you item was left. `old` = filed before the row (a pointer to the dialog) */
const CASES = [
  ['an old pointer, hidden', 3, { old: true, hidden: true }], ['an old pointer, shown', 400, { old: true }], ['an old pointer, hidden, its request denied', 700, { old: true, hidden: true, status: 'denied' }],
  ['one old pointer for two requests', 900, { old: true, two: true }], ['two requests on one old pointer that is hidden', 901, { old: true, hidden: true, two: true }], ['a hidden pointer, decided meanwhile (behind the walk)', 100, { old: true, hidden: true }],
  ['a hidden pointer, decided meanwhile (ahead of it)', 1200, { old: true, hidden: true }], ['an item that is the row already', 1400, {}], ['a request with no item', 1401, { bare: true }], ['the last row of the index', N - 1, { old: true, hidden: true }],
];
const reqOf = (n, k = '', status = 'open') => ({ id: `rq-${n}${k}`, principal: { kind: 'agent', id: `agent-${n}${k}`, name: `Worker ${n}${k}` }, scope: { kind: 'conversation', id: `${A}/m-${n}` }, why: 'a made-up reason', at: T - H, status, todoId: null, decidedAt: null });
const OLD = 'Approve or deny from the conversation\'s Reach dialog.', itemOf = (n, old) => ({ origin: 'channels', by: 'agent', sessionName: 'Channels', text: `Worker ${n} requests access to Thread ${n}`, detail: `Agent session Worker ${n}.\nReason: a made-up reason\n\n${OLD}`, i18n: { text: { key: '{agent} requests access to {title}', params: { agent: `Worker ${n}`, title: `Thread ${n}` } }, detail: [{ key: 'Reason: {reason}', params: { reason: 'a made-up reason' } }, { key: OLD }] },
  action: old ? { type: 'open-channel', adapterId: A, convId: `m-${n}`, key: `${A}/m-${n}` } : { type: 'channel-access-request', id: `rq-${n}`, adapterId: A, convId: `m-${n}`, key: `${A}/m-${n}` } });
/** one hub's channels over a folder of its own: `rows` conversations and the cases above among them; `reads` = the rows read through the index's two readers, by turn of the loop */
let worlds = 0;
async function world(EM, { rows = N, walk = { syncRows: 500, sliceMs: 0 }, count = true } = {}) {
  const dir = path.join(TMP, `w${++worlds}`), meter = { turn: 0, reads: new Map(), slices: 0, onSlice: null };
  fs.mkdirSync(path.join(dir, 'channels'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'channels', 'adapters.json'), JSON.stringify({ v: 1, adapters: [{ id: A, kind: 'fake-poll', label: A, enabled: true, options: {}, state: {}, auth: { tokenEnc: null, expiresAt: null, scopes: [] }, lastPass: null, consecutiveFailures: 0 }] }));
  const todos = new UserTodoManager({ dataDir: dir }), onSlice = async (i, what) => { if (what !== 'open-requests') return; meter.slices++; if (meter.onSlice) await meter.onSlice(i); };
  const eng = EM.create({ dataDir: dir, env: { VIBESPACE_CHANNELS_FAKE: '1' }, broadcast() { }, now: () => T, log: quiet, userTodos: todos, liveSessions: () => [], censusTimer: () => ({ cancel() { } }), walk: { ...walk, onSlice } }), ix = eng.store.index;
  await ix.update(() => { for (let i = 0; i < rows; i++) Object.assign(ix.entry(A, `m-${i}`), { title: `Thread ${i}`, kind: 'dm', lastAt: T - (i % 200) * H, unread: 0, readAt: T - 24 * H, listedAt: T - 24 * H }); });
  const items = new Map();
  for (const [what, n, { old = false, hidden = false, two = false, bare = false, status = 'open' }] of CASES) {
    const reqs = two ? [reqOf(n, 'a', status), reqOf(n, 'b', status)] : [reqOf(n, '', status)], it = bare ? null : todos.add('channels', itemOf(n, old));
    if (it) { for (const r of reqs) r.todoId = it.id; items.set(what, it.id); }
    await ix.update(() => { ix.entry(A, `m-${n}`, { create: false }).reachRequests = reqs; });
    if (hidden) todos.setStatus(it.id, 'dismissed', 'user');
  }
  if (count) for (const name of ['live', 'rows']) { const real = ix[name]; ix[name] = () => new Proxy(real(), { get(m, k) { if (typeof k === 'string' && k in m) meter.reads.set(meter.turn, (meter.reads.get(meter.turn) || 0) + 1); return m[k]; } }); }
  /** the boot reconcile, a turn counted at each turn of the loop */
  const reconcile = async () => { let on = true; const beat = () => { meter.turn++; if (on) setImmediate(beat); }; setImmediate(beat); meter.reads.clear(); try { return await eng.reconcileAsks(); } finally { on = false; } };
  /** how each case stands: its item's state, what it is drawn as, its last words, and whether its request is open */
  const facts = () => CASES.map(([what, n]) => { const it = items.has(what) ? todos.get(items.get(what)) : null, en = ix.peek(`${A}/m-${n}`); return [what, it && [it.status, it.resolvedBy || null, it.action.type, it.action.id || null, it.detail.split('\n\n').pop().slice(0, 40), it.i18n.detail.at(-1).key.slice(0, 40)], en.reachRequests.map((r) => [r.id, r.status])]; });
  return { eng, todos, ix, items, meter, reconcile, facts, done: () => eng.stop() };
}
const most = (m) => Math.max(...m.reads.values()), sum = (m) => [...m.reads.values()].reduce((a, b) => a + b, 0);

console.log(`§1 the same outcome, over ${N} conversations with ${CASES.length} cases`);
const now = await world(ENG), was = await world(BOTH_WALK), small = await world(ENG, { walk: { syncRows: 1e9, sliceMs: 0 } });
ok(now.items.size === CASES.length - 1 && CASES.filter(([, , o]) => o.hidden).every(([what]) => FA.isHidden(now.todos.get(now.items.get(what)))), 'the stand-in: each case\'s item is there, the hidden ones hidden as a person hides them');
const r1 = await now.reconcile(), r0 = await was.reconcile(), r2 = await small.reconcile(), f = Object.fromEntries(now.facts().map(([what, it, rq]) => [what, { it, rq }]));
ok(same(r1, r0) && same(now.facts(), was.facts()) && r1.resurfaced === 5 && r1.upgraded === 5, `what the start says and how each case stands afterwards: as after the release's two walks (${r1.resurfaced} came back, ${r1.upgraded} are drawn again)`, { r1, r0, now: now.facts(), was: was.facts() });
ok(f['an old pointer, hidden'].it[0] === 'open' && f['an old pointer, hidden'].it[2] === 'channel-access-request' && f['an old pointer, hidden'].it[3] === 'rq-3' && f['an old pointer, hidden, its request denied'].it[0] === 'dismissed'
  && f['one old pointer for two requests'].it[2] === 'open-channel' && f['two requests on one old pointer that is hidden'].it[0] === 'open' && f['two requests on one old pointer that is hidden'].it[2] === 'open-channel' && f['the last row of the index'].it[2] === 'channel-access-request', '…a hidden one is back and is the row; a decided one stays hidden; one that two requests share stays a pointer; the last row is seen too', f);
ok(same(r2, r1) && same(small.facts(), now.facts()) && small.meter.slices === 0, 'an index under the engine\'s one-turn line: the same outcome, no turn given');
ok(same(await now.reconcile(), { ...r1, resurfaced: 0, upgraded: 0 }) && same(now.facts(), was.facts()), 'a second start finds nothing left to do');

console.log('§2 what one turn reads');
ok(now.meter.slices > 1400 && most(now.meter) <= 60 && sum(now.meter) < N * 1.2, `a row a slice, and in the turn that acts the rows found alone: ${most(now.meter)} at the most in one turn, ${sum(now.meter)} reads in all`, { slices: now.meter.slices, most: most(now.meter), sum: sum(now.meter) });
ok(was.meter.slices === 0 && most(was.meter) >= 2 * N, `RED: each pass walking for itself reads ${most(was.meter)} in one turn, every conversation twice`);

console.log('§3 what happens meanwhile');
{
  const place = async (w) => {   // two requests decided, one filed on a row the walk has passed
    for (const n of [100, 1200]) await w.eng.decideRequest(`rq-${n}`, false, 'user', { person: true });
    const it = w.todos.add('channels', itemOf(50, false)), rq = { ...reqOf(50), todoId: it.id };
    await w.ix.update(() => { w.ix.entry(A, 'm-50', { create: false }).reachRequests = [rq]; });
    return () => { const x = w.todos.get(it.id); return [x.status, x.action.type, x.action.id, x.detail]; };
  };
  const mid = await world(ENG), first = await world(BOTH_WALK); let filedMid = null;
  mid.meter.onSlice = async (i) => { if (i === 600) filedMid = await place(mid); };
  const filedFirst = await place(first), a = await mid.reconcile(), b = await first.reconcile();
  ok(filedMid && same(a, b) && same(mid.facts(), first.facts()) && a.resurfaced === 3 && mid.facts().find(([w]) => w.includes('behind the walk'))[1][0] !== 'open', 'two requests decided between two slices, one behind the walk and one ahead of it: neither comes back — as if both had been decided before the start', { a, b, mid: mid.facts(), first: first.facts() });
  ok(same(filedMid(), filedFirst()) && filedMid()[0] === 'open' && filedMid()[1] === 'channel-access-request', 'one filed meanwhile on a row the walk has passed: its item is shown and is the row from the start, nothing is owed to it');
  const cut = await world(ENG), before = cut.facts(); cut.meter.onSlice = async (i) => { if (i === 600) cut.eng.stop(); };
  const c = await cut.reconcile();
  ok(cut.meter.slices < 700 && c.resurfaced === 0 && c.upgraded === 0 && same(cut.facts(), before), 'the engine stopped meanwhile: the walk ends and nothing is acted on; the next start finds all of it', { slices: cut.meter.slices, c });
  for (const w of [mid, first]) w.done();
}
for (const w of [now, was, small]) w.done();

console.log('§4 measured');
{
  const BIG = 60000, own = {}, read = async (EM) => { const w = await world(EM, { rows: BIG, walk: own, count: false }), r = await holdOf(() => w.eng.reconcileAsks()); w.done(); return { ...r, slices: w.meter.slices }; };
  const x1 = await read(ENG), x0 = await read(BOTH_WALK);
  console.log(`  MEASURED over ${BIG} made-up conversations: the look's longest stretch ${x0.turn} ms before (each pass its own walk, in one turn), ${x1.turn} ms now`);
  ok(same(x1.out, x0.out) && x1.out.resurfaced === 5, 'the same outcome by the engine\'s own slices');
}
for (const x of copiesCensus(MU.files, MU.dir, REPO, { minCopies: 1, label: 'B-9a2a ' })) ok(x.pass === true, x.name, x.pass ? undefined : x.detail);
report();
