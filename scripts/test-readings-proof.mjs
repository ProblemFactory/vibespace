#!/usr/bin/env node
// test-readings-proof — WHAT A KILL OF THE HUB CAN HAVE LOST OF THE ACCOUNTS' READINGS, AND WHO IS HELD FOR IT (row B-574d U2b, 主开发 r16135 / r18249 / r18262, lane lg-store-writes).
// In-process over throwaway folders. ①–④: the PURE rule (src/readings-proof.js) and the word in the hub's run record (src/server/readings-mark.js) over the REAL record
// (src/server/hub-memory.js), the REAL folder reader, the REAL readings' writer and the REAL store writer with the stand-in of its thread; a «kill» is the hub's folder as it
// lies at that moment, taken over by the next hub. ⑤–⑥: the REAL spend guard and engine over the world of the looks' suites; its clock and timers are in the leg's hand.
//   ① the rule: what each record a start can meet leaves to prove; what a stop says
//   ② a kill holds the accounts that can bill, a stop in order holds none, a stop whose reading did not land holds that one; an account not proven at a stop stays held
//      (RED: a record that says nothing of the readings: nobody is held after a kill)
//   ③ no record: a first start holds nobody, a later one everybody · another process keeps the ledger: the word is left as it stands, and is taken up at the takeover
//   ④ the notice: only of an account a turn has waited for, worded by name, closed by its proof; the record that does not land is said at once; and a disk that takes no
//      reading for a minute, by its code, until it takes them
//   ⑤ the line on such an account: one turn at a time; limits alone lift nothing, a turn's end lets one more go, ten minutes do, the word that states overage lets all of them
//      go on (RED: a limit report that says nothing of overage lifts; the minute of the common line)
//   ⑥ the engine: a report of a turn that states overage proves the account it was booked to, one that is silent on it does not
//   ⑦ a person resumes all that a limit stopped: one goes, the others stand in line on arms of their own, one at each end, over a restart; said before the press and after it;
//      switched off, they go no more (RED: a line that a press passes: all of them go at once)
// Run: node scripts/test-readings-proof.mjs
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { until } from './lib/held-grants.mjs';
import { read, sleep, GUARD, AR, PRESS, quietly, diskBack, timedRig } from './lib/payer-world.mjs';
import { talks, guardWith, later, now, sec } from './lib/looks-world.mjs';

const require = createRequire(import.meta.url), REPO = path.resolve(new URL('..', import.meta.url).pathname), ROOT = scratch('readings-proof');
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true });
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
const RP = require(path.join(REPO, 'src/readings-proof.js')), RM = require(path.join(REPO, 'src/server/readings-mark.js')), HM = require(path.join(REPO, 'src/server/hub-memory.js')), HARNESS = require(path.join(REPO, 'src/harnesses'));
const W = require(path.join(REPO, 'src/usage-cache-write.js')), F = require(path.join(REPO, 'src/usage-cache-folder.js')), SW = require(path.join(REPO, 'src/store-writer.js')), STAND = require(path.join(REPO, 'scripts/fixtures/store-stand-writer.cjs'));
const { ok, report } = checker(), OPEN = setInterval(() => { }, 1 << 30), M = mutantCopies('readings-proof', REPO), J = JSON.stringify, silent = { log() { }, warn() { }, error() { } };

console.log('① the rule');
{
  const of = (prev, row = false) => J(RP.toProve(prev, { row }));
  ok(of({ readings: 'running' }) === '"all"' && of({ readings: 'clean' }) === '[]' && of({ readings: ['a', 'b', 'a', '', 7] }) === '["a","b"]' && of({ readings: 'a word of a later version' }) === '"all"', '① at work: all of them · clean: none · a list: exactly those · a word this version does not know: all of them');
  ok(of({ pid: 1 }) === '[]' && of({ pid: 1 }, true) === '[]' && of(null) === '[]' && of(null, true) === '"all"' && of('text', true) === '"all"', '① a record without the field is an older version\'s: none · no record: none before a hub of this kind has run here, all of them after');
  ok(RP.wordOf({ pending: ['a'] }) === 'running' && RP.wordOf({ stopping: true }) === 'clean' && J(RP.wordOf({ stopping: true, pending: ['b', 'a'], unproven: ['b', 'c'] })) === '["a","b","c"]', '① at work it says so · at a stop: what is not on the disk and what was not proven, or clean');
  const kept = [['a', { m: 'allowed' }], ['b', { m: 'disabled' }], ['c', { m: 'unknown' }], ['d', null], ['x', { m: 'allowed' }], ['e', { throws: true }]];
  const who = (want) => RP.unprovenOf(want, kept, { states: (id) => id !== 'x', modeOf: (r) => { if (r.throws) throw new Error('made up'); return r.m; } }).join();
  ok(who('all') === 'a,c,d,e', '① of all: whose program states overage, and whose reading does not say that it cannot be billed; what cannot be told counts', who('all'));
  ok(who(['b', 'x', 'z']) === 'b,z', '① of a list: whatever the older reading says, but nobody whose program never says that word', who(['b', 'x', 'z']));
  ok(['claude', 'codex'].map((h) => HARNESS.get(h).quota.statesOverage).join() === 'true,false' && HARNESS.list().every((h) => !h.quota || typeof h.quota.statesOverage === 'boolean'), '① every harness says whether its program states overage at all', HARNESS.list().map((h) => [h.id, h.quota && h.quota.statesOverage]));
}

// ── ONE HUB AFTER ANOTHER over one data folder: `after`: the hub whose folder it finds (as it lies), `ledger`: the migrations' row stands ──
const OPUS = 'sub-aaaa1111', BARRED = 'sub-bbbb2222', CODEX = 'cdx-cccc3333', FIVE = () => sec() + 7200;
const plan = (o = {}) => ({ fetchedAt: Date.now() - 60e3, fiveHour: { utilization: 0.2, resetsAt: FIVE() }, sevenDay: { utilization: 0.3, resetsAt: sec() + 4 * 86400 }, scopedWeekly: [], ...o });
let hubs = 0; const made = [];
let ahead = 0;   // the clock of the notices, in the leg's hand
function hub({ after = null, ledger = true, keeps = true, begin = true, refuse = false, by = RM } = {}) {
  const home = path.join(ROOT, `h${++hubs}`), dir = path.join(home, 'usage-cache'), rec = path.join(home, 'hub-run.json'); fs.mkdirSync(home, { recursive: true });
  if (after) { fs.cpSync(after.dir, dir, { recursive: true }); if (fs.existsSync(after.rec)) fs.copyFileSync(after.rec, rec); } else {
    fs.mkdirSync(dir); const put = (key, obj, backend) => quietly(() => W.writeCacheObject({ cacheDir: dir, key, obj, source: 'on-demand', backend }));
    put(OPUS, plan({ overage: { status: 'allowed', inUse: false, asOf: Date.now() } }), 'claude'); put(BARRED, plan({ overage: { status: 'rejected', disabledReason: 'org_level_disabled', inUse: false, asOf: Date.now() } }), 'claude'); put(CODEX, { ...plan(), backend: 'codex' }, 'codex');
  }
  if (ledger) fs.writeFileSync(path.join(home, 'migrations.json'), J({ applied: { [RP.ROW]: { at: '2026-12-28T00:00:00.000Z' } } }));
  const S = STAND.make(path.join(home, 'stand')), sw = SW.create({ log: silent, workerPath: S.path }), folder = F.forDir(dir, { writer: sw, log() { } }), items = [], lines = [];
  if (refuse) S.failOn('hub-run.json', true);
  const todos = { items, idsWhere: (p) => items.filter(p).map((i) => i.id), get: (id) => items.find((i) => i.id === id), setStatus: (id, s) => { items.find((i) => i.id === id).status = s; }, add: (key, i) => { const was = items.find((x) => x.itemKey === i.itemKey), it = Object.assign(was || { id: `i${items.length + 1}` }, i, { sessionKey: key, status: 'open' }); if (!was) items.push(it); return it; } };
  const memory = HM.create({ dataDir: home, writer: () => sw, log: silent, procFacts: async () => ({ pid: 1, starttime: 1, bootId: 'made-up' }), getUserTodos: () => todos, throwaway: true });
  const g = { held: new Set(), waited: new Set(), on: [], taken: [], keeps }, tell = () => { for (const f of g.on) f(); };   // the guard's own door, as src/server/spend-guard.js keeps it (its line: ⑤)
  const guard = { prove: (ids) => { for (const id of ids) g.held.add(id); }, unproven: ({ waited = false } = {}) => [...(waited ? g.waited : g.held)], onProven: (f) => g.on.push(f), keepsLedger: () => g.keeps, onTaken: (f) => { g.taken.push(f); return () => { g.taken = g.taken.filter((x) => x !== f); }; } };
  const mark = by.create({ dataDir: home, hubMemory: memory, folder, guard, getUserTodos: () => todos, nameOf: (id) => `the account ${id.slice(0, 4)}`, log: (l) => lines.push(l), now: () => Date.now() + ahead, every: 0,
    statesOverage: (id, r) => HARNESS.get(W.backendOfCacheObject(r))?.quota?.statesOverage === true });
  const h = { home, dir, rec, S, sw, folder, memory, mark, g, items, lines, begun: begin ? mark.begin() : null };
  h.held = () => [...g.held].sort().join(); h.word = () => { try { return JSON.parse(fs.readFileSync(rec, 'utf8')).readings; } catch { return 'no record'; } };
  h.waits = (id) => { g.waited.add(id); tell(); }; h.proves = (id) => { g.held.delete(id); g.waited.delete(id); tell(); }; h.takes = () => { g.keeps = true; for (const f of [...g.taken]) f(); };
  h.reads = (p, x = {}) => quietly(() => { const obj = { ...(W.baseOf(dir, OPUS) || {}), fetchedAt: Date.now(), fiveHour: { utilization: p, resetsAt: FIVE() }, ...x }; delete obj.limits; return W.writeCacheObject({ cacheDir: dir, key: OPUS, obj, source: 'on-demand', backend: 'claude' }); });
  h.stop = () => { memory.stop(); sw.beginExit(); sw.exitFlush({ only: 'rank0' }); h.first = h.word(); sw.exitFlush({}); return h; };
  h.open = (key = RM.ITEM) => items.filter((i) => i.itemKey === key && i.status === 'open'); h.landed = (f = rec) => until(() => !sw.pending(f), 'the record to be on the disk');
  made.push(h); return h;
}

console.log('② a kill, and a stop');
{
  const a = hub({ ledger: false }); ok(a.held() === '' && a.word() === 'running' && a.begun.landed === true && a.lines.length === 0, '② a first start holds nobody, and its record says «at work» before a reading is heard', { held: a.held(), word: a.word() });
  await a.memory.boot(); await a.landed(); const rec = JSON.parse(fs.readFileSync(a.rec, 'utf8')); ok(rec.readings === 'running' && rec.pid === 1 && !!rec.runId, '② …and so does the record of its run, written behind it', rec);
  const killed = hub({ after: a }); ok(killed.held() === OPUS && killed.lines.length === 1 && !killed.lines[0].includes(OPUS), '② killed at work: the account that can bill overage is held, not the one that cannot, nor the one whose program never says; the journal says how many', { held: killed.held(), lines: killed.lines });
  await killed.memory.boot(); killed.proves(OPUS); killed.stop(); ok(killed.word() === 'clean' && hub({ after: killed }).held() === '', '② proven, and stopped in order: the record says clean, and the next start holds nobody', killed.word());
  const early = hub({ after: a }); early.stop(); ok(J(early.word()) === J([OPUS]) && hub({ after: early }).held() === OPUS, '② stopped before it was proven: the account stays held at the next start', early.word());
  const owed = hub({ after: killed }); await owed.memory.boot(); owed.S.failOn(`${OPUS}.json`, true); owed.reads(0.9); await until(() => owed.S.applied(`${OPUS}.json`).includes('fail'), 'the reading to be refused'); owed.stop();
  ok(J(owed.word()) === J([OPUS]) && hub({ after: owed }).held() === OPUS, '② stopped while the disk refused a reading: that account alone is held', owed.word());
  const last = hub({ after: killed }); await last.memory.boot(); last.S.holdUntil(`${OPUS}.json`); last.reads(0.8); setTimeout(() => { }, 0); last.S.unhold(`${OPUS}.json`); last.stop();
  ok(last.word() === 'clean' && JSON.parse(fs.readFileSync(path.join(last.dir, `${OPUS}.json`), 'utf8')).fiveHour.utilization === 0.8, '② a reading still on its way at the stop lands with it, and the record says clean', { first: last.first, word: last.word() });
  const mute = M.load('src/server/hub-memory.js', anchored(read('src/server/hub-memory.js'), 'readings: word ? word(ended) : carried', '', 'a record that says nothing'), 'mute');
  { const x = hub({ ledger: false }); const m = mute.create({ dataDir: x.home, writer: () => x.sw, log: silent, procFacts: async () => ({ pid: 1, starttime: 1, bootId: 'made-up' }), throwaway: true }); m.begin({ word: () => 'running' }); await m.boot(); await x.landed(); ok(hub({ after: x }).held() === '', 'RED (the record of the run says nothing of the readings): after a kill nobody is held', x.word()); }
}

console.log('③ no record, and another process');
{
  const a = hub({ ledger: false }); fs.unlinkSync(a.rec); ok(hub({ after: a, ledger: false }).held() === '' && hub({ after: a }).held() === OPUS, '③ no record: nobody on a data folder where no hub of this kind has run, everybody where one has');
  fs.writeFileSync(a.rec, '{"readings": "cl'); ok(hub({ after: a }).held() === OPUS, '③ …and torn bytes are no record'); fs.writeFileSync(a.rec, J({ runId: 'x', pid: 9 })); ok(hub({ after: a }).held() === '', '③ a record of the version before: nobody');
  const run = hub(), second = hub({ after: run, keeps: false }); ok(second.begun === null && second.held() === '' && second.word() === 'running', '③ another process keeps the ledger: this one says nothing of the readings, and holds nobody');
  await second.memory.boot(); await second.landed(); ok(second.word() === 'running', '③ …its own record leaves the word as it found it', second.word());
  second.takes(); await second.landed(); ok(second.held() === OPUS && second.word() === 'running', '③ it takes the ledger over: it begins then', { held: second.held(), word: second.word() });
  second.takes(); second.proves(OPUS); second.stop(); ok(second.word() === 'clean', '③ …once, and its stop says how the readings stand', second.word());
}

console.log('④ the notice');
{
  const a = hub(), k = hub({ after: a }); k.mark.say(); ok(k.held() === OPUS && k.open().length === 0, '④ an account is held and no turn waits for it: nobody is told');
  k.waits(OPUS); const it = k.open()[0]; ok(k.open().length === 1 && !!it && it.kind === 'notice' && it.text === RM.WORDS.text && it.detail.includes('the account sub-') && it.i18n.detail[0].params.names === 'the account sub-', '④ a turn nobody typed waits for it: one item, which names the account', it);
  k.waits(OPUS); ok(k.items.length === 1, '④ …one, however many wait'); k.proves(OPUS); ok(k.open().length === 0, '④ …closed by its proof');
  const l = hub({ after: a }); l.items.push({ id: 'old', itemKey: RM.ITEM, sessionKey: RM.ITEM, status: 'open' }); l.mark.say(); ok(l.open().length === 0, '④ an item an earlier run left is closed by a start for which no turn waits');
  const r = hub({ after: a, refuse: true }); r.mark.say(); const t = r.open()[0]; ok(r.begun.landed === false && r.held() === OPUS && !!t && t.text === RM.WORDS.textDisk && t.i18n.detail.some((x) => x.key === RM.WORDS.disk), '④ the disk does not take the record of this start: every account that can bill is held, and it is said at once', t);
  r.S.failOn('hub-run.json', false); await r.landed(); ok(r.word() === 'running' && r.open().length === 0 && r.held() === OPUS, '④ …until the record lands: the notice goes, the accounts wait for their word', { word: r.word(), held: r.held() });
  const u = hub(), U = RM.UNSAVED_ITEM; u.items.push({ id: 'old', itemKey: U, sessionKey: U, status: 'open' }); u.mark.watch(); const swept = u.open(U).length;
  u.S.failOn(`${OPUS}.json`, true); u.reads(0.5); await until(() => u.folder.unsaved().size === 1, 'the refusal'); u.mark.watch(); const early = u.open(U).length; ahead = 61e3; u.mark.watch(); u.mark.watch(); const n = u.open(U)[0];
  ok(swept === 0 && early === 0 && u.open(U).length === 1 && !!n && n.text.includes('(EIO)') && n.i18n.text.params.code === 'EIO' && !n.detail.includes(OPUS), '④ a reading the disk has refused for a minute: one item with its code, not before', { swept, early, n });
  u.S.failOn(`${OPUS}.json`, false); await until(() => !u.folder.notLanded().length, 'the reading to be saved'); u.mark.watch(); ahead = 0; ok(u.open(U).length === 0, '④ …closed when it is saved');
  const words = Object.values(RM.WORDS), told = ['zh', 'ja'].map((x) => fs.readFileSync(path.join(REPO, `src/lib/i18n-${x}.js`), 'utf8')); ok(words.every((w) => told.every((x) => x.includes(`  ${J(w)}: `))), '④ each of its words is there in Chinese and in Japanese', words.filter((w) => !told.every((x) => x.includes(`  ${J(w)}: `))));
}
for (const h of made) { try { h.S.unhold(`${OPUS}.json`); h.sw.stop(); } catch { } }

console.log('⑤ the line on an account that is not proven');
const HOW = { limits: (t, c) => t.g.turnSpoke(c.s, { ended: false }), ends: (t, c) => t.g.turnSpoke(c.s), states: (t) => t.g.overageStated([t.a.id.B]) };
{
  const line = async (G, tell, { wait = 0 } = {}) => {
    const t = await talks(3, { G }), [a, b, c] = t.all; t.g.prove([t.a.id.B]); const o = { held: t.g.unproven().length, first: `${t.yes(a)} ${t.yes(b)} ${t.yes(c)}`, waited: t.g.unproven({ waited: true }).length };
    if (wait) { later(wait); await t.a.links.beat(); await t.H.next(); }   // (the hub's own readers of the links go on)
    if (tell) { tell(t, a); await sleep(3); } await t.again(); o.lifted = t.next(); o.b = t.yes(b); o.c = t.yes(c); o.left = t.g.unproven().length; o.paid = t.paid(); now(); t.h.off(); return o;
  };
  const lim = await line(GUARD, HOW.limits), end = await line(GUARD, HOW.ends), say = await line(GUARD, (t, a) => { HOW.states(t); HOW.limits(t, a); });
  ok(lim.held === 1 && lim.first === 'goes overage-unproven overage-unproven' && lim.waited === 1, '⑤ one goes, the others wait under their own name', lim);
  ok(lim.lifted === '' && lim.b === 'overage-unproven' && lim.left === 1, '⑤ its limits alone, silent on overage, lift nothing', lim);
  ok(end.lifted === 'b' && end.b === 'goes' && end.c === 'overage-unproven' && end.left === 1 && end.paid === 'B 2', '⑤ its end lets one more go, alone again', end);
  ok(say.lifted === 'b' && say.b === 'goes' && say.c === 'picture-next' && say.left === 0, '⑤ the word that states overage: the account is proven, and the rest go at the pace of the common line', say);
  const nine = await line(GUARD, null, { wait: 9 * 60e3 }), ten = await line(GUARD, null, { wait: 10 * 60e3 + 1e3 });
  ok(nine.b !== 'goes' && ten.b === 'goes' && ten.c === 'overage-unproven' && ten.left === 1, '⑤ a turn that says nothing: the next waits ten minutes, and goes alone', { nine, ten });
  const x = await line(guardWith('if (!y.spoke && (ended || !unproven.has(k)) &&', 'if (!y.spoke &&', 'limits alone lift'), HOW.limits), y = await line(guardWith('(unproven.has(key) ? PROVE_MS : FIRST_WORD_MS)', 'FIRST_WORD_MS', 'the common minute'), null, { wait: 61e3 });
  ok(x.b === 'goes', 'RED (limits alone lift): a turn goes on an account nobody has proven while the first still runs', x); ok(y.b === 'goes', 'RED (the common minute): the next goes after one', y);
  const t = await talks(2), [a, b] = t.all; t.g.prove([t.a.id.B]); const press = quietly(() => t.g.authorize({ reason: 'outbox-wake-now', session: b.s, sessionId: b.sid, hold: true })); t.yes(a);
  const typed = quietly(() => t.g.authorize({ reason: 'outbox-wake-now', session: b.s, sessionId: b.sid, hold: true })); t.h.off(); ok(press.ok === true && typed.ok === true, '⑤ a person\'s press is never held by it', { press: press.why, typed: typed.why });
}

console.log('⑥ the engine tells the guard which word was said');
{
  const info = (o) => ({ type: 'rate_limit_event', rate_limit_info: { status: 'allowed', rateLimitType: 'five_hour', utilization: 0.2, resetsAt: FIVE(), ...o } });
  const says = async (o) => { const t = await talks(2, { own: true }), [a, b] = t.all; t.g.prove([t.a.id.A, t.a.id.B]); const r = { first: `${t.yes(a)} ${t.yes(b)}` }; await sleep(10); quietly(() => t.a.eng.recordRateLimitEvent(a.s, info(o))); await sleep(10); r.left = t.g.unproven().map(t.a.name).sort().join(); t.h.off(); return r; };
  const silentOne = await says({}), stated = await says({ overageStatus: 'allowed', isUsingOverage: false });
  ok(silentOne.first === 'goes overage-unproven' && silentOne.left === 'A,B', '⑥ a report that is silent on overage proves nothing', silentOne);
  ok(stated.left === 'A', '⑥ one that states it proves the account its reading was booked to, and no other', stated);
}

console.log('⑦ a person resumes all that a limit stopped');
{
  const three = async (G = GUARD, { proven = false } = {}) => {
    const t = await talks(3, { G }), T = timedRig(t.a, t.H), at = Date.now(); if (!proven) t.g.prove([t.a.id.B]);
    t.all.forEach((x, i) => Object.assign(x.s, { claudeSessionId: `c-${x.sid}`, _autoResume: i === 1 ? false : undefined, _stoppedBy: { kind: i === 2 ? 'overload' : 'quota', at: at - 3600e3 + i, resetsAt: i === 2 ? null : at - 60e3, said: 'made up' } }));
    const who = (xs) => xs.map((x) => 'abc'[t.all.findIndex((c) => c.sid === x.id)]).join(''), plan = quietly(() => T.ar.stoppedPlan()), r = quietly(() => T.ar.resumeBatch({ pressed: PRESS }));
    await until(() => T.ar.batchStatus(r.batchId).done, 'the press to be over'); return { t, T, who, plan, rec: T.ar.batchStatus(r.batchId), sent: () => who(T.sent), clock: (X = T) => { quietly(() => X.ar.tick(Date.now() + AR.GRACE_MS + 1000)); return sleep(20); } };
  };
  const kept = (dir) => { try { return Object.entries(JSON.parse(fs.readFileSync(path.join(dir, 'auto-resume.json'), 'utf8')).armed || {}).filter(([, a]) => a.ofPress).length; } catch { return -1; } };
  const g = await three(), [a, b] = g.t.all;
  ok(J(g.plan.inLine) === J([{ name: g.plan.inLine[0]?.name, n: 2 }]) && !!g.plan.inLine[0].name && g.plan.eligible.length === 3, '⑦ before the press: one now, two of them later, on which account', g.plan.inLine);
  ok(g.sent() === 'a' && g.who(g.rec.waiting) === 'bc' && g.rec.failed.length + g.rec.stopped.length + g.rec.skipped.length === 0, '⑦ the first goes, the others wait, one of them with auto-continue switched off', { sent: g.sent(), rec: g.rec });
  await until(() => kept(g.T.dir) === 2, 'both waits to be on the disk'); await g.clock(); await until(() => g.t.H.says.length > 1, 'both to be asked for'); ok(g.sent() === 'a' && g.t.H.says.slice(-2).join() === 'overage-unproven,overage-unproven', '⑦ the clock asks for them: the turn before them is still out', g.t.H.says.slice(-3));
  await g.t.spoke(a); await g.t.again(); await until(() => g.sent().length > 1, 'the second to go'); await sleep(10); ok(g.sent() === 'ab', '⑦ its end lets the next one go, alone', g.sent());
  g.T.ar.stop(); const T2 = timedRig(g.t.a, g.t.H, { from: g.T }); await until(() => (T2.ar.statusFor(g.t.all[2].sid) || {}).armed === true, 'the last wait to be read back'); await g.clock(T2); ok(T2.sent.length === 0, '⑦ the hub starts again in the middle: the last one waits on');
  await g.t.spoke(b); await g.t.again(); await until(() => T2.sent.length > 0, 'the last one to go'); ok(g.who(T2.sent) === 'c' && /model was overloaded/.test(T2.sent[0].text), '⑦ …and goes when the turn before it has ended, in the words of its own stop', T2.sent); T2.ar.stop(); g.t.h.off();
  const p = await three(GUARD, { proven: true }); ok(p.sent() === 'abc' && p.rec.waiting.length === 0 && p.plan.inLine.length === 0, '⑦ on a proven account the press lets all of them go, as ever', { sent: p.sent(), rec: p.rec }); p.T.ar.stop(); p.t.h.off();
  const s = await three(); quietly(() => s.T.ar.setEnabledAll(false)); await s.clock(); await s.t.spoke(s.t.all[0]); await s.t.again(); await s.clock(); ok(s.sent() === 'a' && !s.t.all.some((x) => (s.T.ar.statusFor(x.sid) || {}).armed === true), '⑦ «turn it off for all»: no one of them goes any more', s.sent()); s.T.ar.stop(); s.t.h.off();
  const x = await three(guardWith('if (out(k) || first.has(k)) return true;', '', 'a press passes the line')); ok(x.sent() === 'abc', 'RED (a press passes the line): all of them go at once on an account nobody has proven', x.sent()); x.T.ar.stop(); x.t.h.off();
}
clearInterval(OPEN); diskBack();
report();
