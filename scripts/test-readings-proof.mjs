#!/usr/bin/env node
// test-readings-proof — WHAT A KILL OF THE HUB CAN HAVE LOST OF THE ACCOUNTS' READINGS, AND WHO IS HELD FOR IT (row B-574d U2b, 主开发 r16135 / r18249 / r18262, lane lg-store-writes).
// In-process over throwaway folders. ①–④: the PURE rule (src/readings-proof.js) and the word in the hub's run record (src/server/readings-mark.js) over the REAL record
// (src/server/hub-memory.js), the REAL folder reader, the REAL readings' writer and the REAL store writer with the stand-in of its thread; a «kill» is the hub's folder as it
// lies at that moment, taken over by the next hub. ⑤: the REAL spend guard over the same folders.
//   ① the rule: what each record a start can meet leaves to prove; what a stop says
//   ② a kill holds the accounts that can bill, a stop in order holds none, a stop whose reading did not land holds that one; an account not proven at a stop stays held
//      (RED: a record that says nothing of the readings: nobody is held after a kill)
//   ③ no record: a first start holds nobody, a later one everybody · another process keeps the ledger: the word is left as it stands, and is taken up at the takeover
//   ④ the notices: one an account that a turn has waited for, by its name, with one press that lets its line go, closed by its proof; the record that does not land is said at
//      once; and a disk that takes no reading for a minute, by its code, until it takes them
//   ⑤ the hub's own wiring: the takeover of the spend ledger, and the lines of server.js that nothing else would miss
// The line on such an account, and a person's press of many there: scripts/test-unproven-line.mjs
// Run: node scripts/test-readings-proof.mjs
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { until } from './lib/held-grants.mjs';
import { read, sleep, GUARD, quietly, diskBack } from './lib/payer-world.mjs';
import { guardWith, now, sec } from './lib/looks-world.mjs';

const require = createRequire(import.meta.url), REPO = path.resolve(new URL('..', import.meta.url).pathname), ROOT = scratch('readings-proof');
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true });
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
const RP = require(path.join(REPO, 'src/readings-proof.js')), RM = require(path.join(REPO, 'src/server/readings-mark.js')), HM = require(path.join(REPO, 'src/server/hub-memory.js')), HARNESS = require(path.join(REPO, 'src/harnesses')), FA = require(path.join(REPO, 'src/foryou-actions.js'));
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
const OPUS = 'sub-aaaa1111', BARRED = 'sub-bbbb2222', CODEX = 'cdx-cccc3333', NEW = 'sub-dddd4444', GONE = 'sub-eeee5555', FIVE = () => sec() + 7200;
const plan = (o = {}) => ({ fetchedAt: Date.now() - 60e3, fiveHour: { utilization: 0.2, resetsAt: FIVE() }, sevenDay: { utilization: 0.3, resetsAt: sec() + 4 * 86400 }, scopedWeekly: [], ...o });
let hubs = 0; const made = [];
let ahead = 0;   // the clock of the notices, in the leg's hand
function hub({ after = null, ledger = true, keeps = true, begin = true, refuse = false, fresh = false, listHeld = false, by = RM, mem = HM } = {}) {   // `fresh`: one more account, no reading of which was ever saved · `listHeld`: the accounts could not be read
  const home = path.join(ROOT, `h${++hubs}`), dir = path.join(home, 'usage-cache'), rec = path.join(home, 'hub-run.json'); fs.mkdirSync(home, { recursive: true });
  if (after) { fs.cpSync(after.dir, dir, { recursive: true }); if (fs.existsSync(after.rec)) fs.copyFileSync(after.rec, rec); } else {
    fs.mkdirSync(dir); const put = (key, obj, backend) => quietly(() => W.writeCacheObject({ cacheDir: dir, key, obj, source: 'on-demand', backend }));
    put(OPUS, plan({ overage: { status: 'allowed', inUse: false, asOf: Date.now() } }), 'claude'); put(BARRED, plan({ overage: { status: 'rejected', disabledReason: 'org_level_disabled', inUse: false, asOf: Date.now() } }), 'claude'); put(CODEX, { ...plan(), backend: 'codex' }, 'codex');
    put(GONE, plan({ overage: { status: 'allowed', inUse: false, asOf: Date.now() } }), 'claude'); fs.writeFileSync(path.join(dir, '__models__.json'), J([{ id: 'a-model' }]));   // an account that was removed, and the list of models beside the readings
  }
  if (ledger) fs.writeFileSync(path.join(home, 'migrations.json'), J({ applied: { [RP.ROW]: { at: '2026-12-28T00:00:00.000Z' } } }));
  let fwd = 0;   // the writer's clock is the suite's: the pause behind a refused write is over at `mends`, and nobody waits for the gap between two writes of one file
  const S = STAND.make(path.join(home, 'stand')), sw = SW.create({ log: silent, workerPath: S.path, pace: { floorMs: 1 }, now: () => Number(process.hrtime.bigint()) / 1e6 + fwd }), folder = F.forDir(dir, { writer: sw, log() { } }), items = [], lines = [], routes = {};
  if (refuse) S.failOn('hub-run.json', true);
  const todos = { items, idsWhere: (p) => items.filter(p).map((i) => i.id), get: (id) => items.find((i) => i.id === id), setStatus: (id, s) => { items.find((i) => i.id === id).status = s; }, add: (key, i) => { const was = items.find((x) => x.itemKey === i.itemKey), it = Object.assign(was || { id: `i${items.length + 1}` }, i, { sessionKey: key, status: 'open' }); if (!was) items.push(it); return it; } };
  const memory = mem.create({ dataDir: home, writer: () => sw, log: silent, procFacts: async () => ({ pid: hubs, starttime: hubs, bootId: 'made-up' }), getUserTodos: () => todos, throwaway: true });
  const g = { held: new Map(), waited: new Set(), on: [], taken: [], keeps }, tell = () => { for (const f of g.on) f(); };   // the guard's own door, as src/server/spend-guard.js keeps it (its line: ⑤)
  const guard = { prove: (ids, why = 'ended') => { for (const id of ids) if (why === 'ended' || !g.held.has(id)) g.held.set(id, why); }, unproven: ({ waited = false } = {}) => [...(waited ? g.waited : g.held.keys())], unprovenWhy: (id) => g.held.get(id) || null, overageStated: (ids) => { for (const id of ids) { g.held.delete(id); g.waited.delete(id); } tell(); }, letGoOn: (id) => { const had = g.held.has(id); g.held.delete(id); g.waited.delete(id); if (had) tell(); return had; }, onProven: (f) => g.on.push(f), keepsLedger: () => g.keeps, onTaken: (f) => g.taken.push(f) };
  const rows = [[OPUS, 'claude'], [BARRED, 'claude'], [CODEX, 'codex'], ...(fresh ? [[NEW, 'claude']] : [])].map(([id, backend]) => ({ id, backend, type: 'subscription', name: `the account ${id.slice(0, 8)}` }));
  const accounts = { rows, get: (id) => (listHeld ? null : accounts.rows.find((a) => a.id === id) || null), list: () => ({ accounts: listHeld ? [] : accounts.rows }), held: () => listHeld };
  const h = {}, mark = by.create({ dataDir: home, hubMemory: memory, folder, guard, accounts, knownOf: (id) => accounts.rows.some((x) => x.id === id), labelOf: (id) => `the account ${id.slice(0, 8)}`, app: { post: (at, fn) => { routes[at] = fn; } }, getUserTodos: () => todos, log: (l) => lines.push(l), now: () => Date.now() + ahead, every: 0, waiting: () => (h.unreadable ? W.readingsWaiting() : []) });
  Object.assign(h, { home, dir, rec, S, sw, folder, memory, mark, g, accounts, routes, items, lines, begun: begin ? mark.begin() : null });
  h.held = () => [...g.held.keys()].sort().join(); h.word = () => { try { return JSON.parse(fs.readFileSync(rec, 'utf8')).readings; } catch { return 'no record'; } };
  h.waits = (id) => { g.waited.add(id); tell(); }; h.proves = (id) => { g.held.delete(id); g.waited.delete(id); tell(); }; h.takes = () => { g.keeps = true; for (const f of [...g.taken]) f(); };
  h.reads = (p, x = {}) => quietly(() => { const obj = { ...(W.baseOf(dir, OPUS) || {}), fetchedAt: Date.now(), fiveHour: { utilization: p, resetsAt: FIVE() }, ...x }; delete obj.limits; return W.writeCacheObject({ cacheDir: dir, key: OPUS, obj, source: 'on-demand', backend: 'claude' }); });
  h.stop = () => { memory.stop(); sw.beginExit(); sw.exitFlush({ only: 'rank0' }); h.first = h.word(); sw.exitFlush({}); return h; };
  h.open = (key = RM.ITEM) => items.filter((i) => i.sessionKey === key && i.status === 'open'); h.landed = (f = rec) => { sw.durable(f).catch(() => { }); return until(() => !sw.pending(f), 'the record to be on the disk'); };
  h.mends = (n) => { S.failOn(n, false); fwd += 5000; sw.durable(n === 'hub-run.json' ? rec : path.join(dir, n)).catch(() => { }); };
  made.push(h); return h;
}

console.log('② a kill, and a stop');
{
  const a = hub({ ledger: false }); ok(a.held() === '' && a.word() === 'running' && a.begun.landed === true && a.lines.length === 0, '② a first start holds nobody, and its record says «at work» before a reading is heard', { held: a.held(), word: a.word() });
  await a.memory.boot(); await a.landed(); const rec = JSON.parse(fs.readFileSync(a.rec, 'utf8')); ok(rec.readings === 'running' && rec.pid > 0 && !!rec.runId, '② …and so does the record of its run, written behind it', rec);
  const killed = hub({ after: a }); ok(killed.held() === OPUS && killed.lines.length === 1 && !killed.lines[0].includes(OPUS), '② killed at work: the account that can bill overage is held, not the one that cannot, nor the one whose program never says, nor one that was removed; the journal says how many', { held: killed.held(), lines: killed.lines });
  ok(hub({ after: a, fresh: true }).held() === [OPUS, NEW].join() && hub({ after: a, listHeld: true }).held() === [OPUS, GONE].join(), '② …and an account whose first reading may have been lost with the hub; where the accounts could not be read, whoever has a reading that can bill');
  await killed.memory.boot(); killed.proves(OPUS); killed.stop(); ok(killed.word() === 'clean' && hub({ after: killed }).held() === '', '② proven, and stopped in order: the record says clean, and the next start holds nobody', killed.word());
  const early = hub({ after: a }); early.stop(); ok(J(early.word()) === J([OPUS]) && hub({ after: early }).held() === OPUS, '② stopped before it was proven: the account stays held at the next start', early.word());
  // a stop before the boot's own step: what lies there is the record of the run that was killed, and its end is still to be told
  const VERDICT = require(path.join(REPO, 'src/hub-memory.js')).endVerdict, end = (h) => VERDICT(JSON.parse(fs.readFileSync(h.rec, 'utf8')), { pid: 999, starttime: 999, bootId: 'made-up' }), stamps = M.load('src/server/hub-memory.js', anchored(read('src/server/hub-memory.js'), 'if (!before) doc.stoppedAt = now();', 'doc.stoppedAt = now();', 'an early stop is a stop of the run before'), 'stamps'), es = hub({ after: a, mem: stamps }); es.stop();
  ok(!!end(a) && J(end(early)) === J(end(a)) && end(killed) === null, '② …and that the run before it was ended suddenly is still said by the start after it: of an early stop the readings\' word alone is written', { was: end(a), early: end(early) }); ok(end(es) === null && J(es.word()) === J([OPUS]), 'RED (an early stop is a stop of the run before): its sudden end is never told', JSON.parse(fs.readFileSync(es.rec, 'utf8')));
  const owed = hub({ after: killed }); await owed.memory.boot(); owed.S.failOn(`${OPUS}.json`, true); owed.reads(0.9); await until(() => owed.S.applied(`${OPUS}.json`).includes('fail'), 'the reading to be refused'); owed.stop();
  ok(J(owed.word()) === J([OPUS]) && hub({ after: owed }).held() === OPUS, '② stopped while the disk refused a reading: that account alone is held', owed.word());
  const last = hub({ after: killed }); await last.memory.boot(); last.S.holdUntil(`${OPUS}.json`); last.reads(0.8); last.S.unhold(`${OPUS}.json`); last.stop();
  ok(J(last.first) === J([OPUS]) && last.word() === 'clean' && JSON.parse(fs.readFileSync(path.join(last.dir, `${OPUS}.json`), 'utf8')).fiveHour.utilization === 0.8, '② a reading still on its way at the stop is on the list first, for a stop that is cut short; it lands with the stop, and the record says clean', { first: last.first, word: last.word() });
  // a file that nobody can read: what is heard of that account waits in memory, and a stop loses it
  const un = hub({ after: killed }); await un.memory.boot(); const bad = path.join(un.dir, `${OPUS}.json`), good = fs.readFileSync(bad); fs.unlinkSync(bad); fs.mkdirSync(bad); await un.folder.refresh(); un.unreadable = true; const refused = un.reads(0.95), waits = W.readingsWaiting().join(); un.stop(); const said = un.word();
  fs.rmdirSync(bad); fs.writeFileSync(bad, good); await un.folder.refresh(); quietly(() => W.setAsideReading({ cacheDir: un.dir, key: OPUS })); await until(() => W.readingsWaiting().length === 0, 'the reading that waited to be off the list'); un.unreadable = false;
  ok(refused.ok === false && waits === OPUS && J(said) === J([OPUS]), '② a reading that waits for a file nobody can read is lost with a stop: that account is on the list, never «clean»', { refused, waits, said });
  const mute = M.load('src/server/hub-memory.js', anchored(read('src/server/hub-memory.js'), 'readings: word ? word(ended) : carried', '', 'a record that says nothing'), 'mute');
  { const x = hub({ ledger: false }); const m = mute.create({ dataDir: x.home, writer: () => x.sw, log: silent, procFacts: async () => ({ pid: 1, starttime: 1, bootId: 'made-up' }), throwaway: true }); m.begin({ word: () => 'running' }); await m.boot(); await x.landed(); ok(hub({ after: x }).held() === '', 'RED (the record of the run says nothing of the readings): after a kill nobody is held', x.word()); }
}

console.log('③ no record, and another process');
{
  const a = hub({ ledger: false }); fs.unlinkSync(a.rec); ok(hub({ after: a, ledger: false }).held() === '' && hub({ after: a }).held() === OPUS, '③ no record: nobody on a data folder where no hub of this kind has run, everybody where one has');
  fs.writeFileSync(a.rec, '{"readings": "cl'); ok(hub({ after: a }).held() === OPUS, '③ …and torn bytes are no record'); fs.writeFileSync(a.rec, J({ runId: 'x', pid: 9 })); ok(hub({ after: a }).held() === '', '③ a record of the version before: nobody');
  const run = hub(), second = hub({ after: run, keeps: false }); ok(second.begun === null && second.held() === '' && second.word() === 'running', '③ another process keeps the ledger: this one says nothing of the readings, and holds nobody');
  second.items.push({ id: 'its', itemKey: RM.ITEM, sessionKey: RM.ITEM, status: 'open' }); second.mark.say(); await second.memory.boot(); await second.landed(); ok(second.word() === 'running' && second.open().length === 1, '③ …its own record leaves the word as it found it, and the notice of the other one stands', second.word());
  const bare = hub({ after: hub({ begin: false }), keeps: false }); await bare.memory.boot(); await bare.landed(); ok(bare.word() === 'running', '③ …and where it found none, that somebody is at work', bare.word());
  second.takes(); await second.landed(); ok(second.held() === OPUS && second.word() === 'running', '③ it takes the ledger over: it begins then', { held: second.held(), word: second.word() });
  // what the takeover writes is this hub's own record, not the other one's with a word more
  const theirs = async (mem) => { const x = hub({ after: run, keeps: false, mem }); await x.memory.boot(); await x.landed(); const own = JSON.parse(fs.readFileSync(x.rec, 'utf8')); fs.writeFileSync(x.rec, J({ ...own, runId: 'of-the-other-one', pid: 4242, readings: 'running' })); x.takes(); await x.landed(); const now2 = JSON.parse(fs.readFileSync(x.rec, 'utf8')); return { own: now2.runId === own.runId && now2.pid === own.pid, word: now2.readings, held: x.held() }; };
  const tk = await theirs(HM), tx = await theirs(M.load('src/server/hub-memory.js', anchored(read('src/server/hub-memory.js'), 'if (doc) { write({ rank0: true }); return { prev, landed: !W.pending(file) }; }', '', 'the record of the other one'), 'of-the-other-one'));
  ok(tk.own === true && tk.word === 'running' && tk.held === OPUS, '③ …and its record is its own from there: who runs, and since when', tk); ok(tx.own === false, 'RED (the record of the other one): the file names a process that is not this hub', tx);
  second.proves(OPUS); second.g.keeps = false; ok(second.mark.word(true) === 'running', '③ it loses the ledger again: its word is that somebody is at work, whatever it holds'); second.takes(); ok(second.held() === OPUS, '③ …and taken over once more, everybody is held anew: the other one may have learned more');
  second.proves(OPUS); second.stop(); ok(second.word() === 'clean', '③ its stop says how the readings stand', second.word());
}

console.log('④ the notices');
{
  const a = hub(), k = hub({ after: a }); k.mark.say(); ok(k.held() === OPUS && k.items.length === 0, '④ an account is held and no turn waits for it: nobody is told');
  k.waits(OPUS); const it = k.open()[0]; ok(k.open().length === 1 && !!it && it.kind === 'action' && J(it.action) === J({ type: RM.TYPE, account: OPUS }) && it.text.includes('the account sub-aaaa') && it.i18n.text.params.account === 'the account sub-aaaa' && it.i18n.detail.some((x) => x.key === RM.WORDS.ended) && it.i18n.detail.some((x) => x.key === RM.WORDS.press), '④ a turn nobody typed waits for it: one item, which names the account, says what is not known and has one press', it);
  k.waits(OPUS); ok(k.items.length === 1, '④ …one, however many wait'); k.proves(OPUS); ok(k.open().length === 0, '④ …closed by its proof');
  const p = hub({ after: a, fresh: true }); p.waits(OPUS); p.open()[0].status = 'done'; p.waits(OPUS); const again = p.open().length; p.waits(NEW); ok(again === 0 && p.open().length === 1 && p.open()[0].action.account === NEW, '④ one that a person has put away does not come back; another account has its own', p.items);
  p.accounts.rows = p.accounts.rows.filter((x) => x.id === OPUS); p.mark.watch(); ok(p.held() === OPUS && p.open().length === 0, '④ an account that is removed is held no longer, and its notice goes');
  // the press
  const row = FA.ROW_OF[RM.TYPE], g = hub({ after: a }), door = async (account, headers) => { const out = {}; await g.routes[row.checkRoute.replace('{account}', ':account')]({ params: { account }, headers, get: (n) => headers[n.toLowerCase()] }, { status(c) { out.code = c; return this; }, json(b) { out.body = b; } }); return { code: out.code || 200, state: out.body.state, ok: out.body.ok }; }, OWN = { 'sec-fetch-site': 'same-origin' };
  g.waits(OPUS); const bearer = await door(OPUS, { authorization: 'Bearer made-up' }), stays = g.held(), press = await door(OPUS, OWN), after = { held: g.held(), open: g.open().length }, twice = await door(OPUS, OWN);
  ok(bearer.code === 403 && bearer.ok === false && stays === OPUS, '④ «Let them go on now» is a person\'s press on the page of this hub: a bearer is refused', bearer);
  ok(press.ok === true && press.state === 'pass' && after.held === '' && after.open === 0 && twice.state === 'none' && row.checkLabel === 'Let them go on now' && !!row.checkSaid.none, '④ …it takes the account off the list and closes the item; a second one finds nothing to do', { press, after, twice });
  const l = hub({ after: a }); l.items.push({ id: 'old', itemKey: `${RM.TYPE}:${OPUS}`, sessionKey: RM.ITEM, action: { type: RM.TYPE, account: OPUS }, status: 'open' }); l.mark.say(); ok(l.open().length === 0, '④ an item an earlier run left is closed by a start for which no turn waits');
  const REC = RM.RECORD_ITEM, r = hub({ after: a, refuse: true }); r.mark.say(); const t = r.open(REC)[0]; ok(r.begun.landed === false && r.held() === OPUS && !!t && t.kind === 'notice' && t.text === RM.WORDS.textDisk && r.open().length === 0, '④ the disk does not take the record of this start: every account that can bill is held, and that is said at once', t);
  r.waits(OPUS); ok(r.open().length === 1 && r.open()[0].i18n.detail.some((x) => x.key === RM.WORDS.ended), '④ …and a turn that waits then says why it does: the run before was ended suddenly', r.open()[0]);
  r.mends('hub-run.json'); await r.landed(); ok(r.word() === 'running' && r.open(REC).length === 0 && r.held() === OPUS, '④ …until the record lands: its notice goes, the accounts of a run that was ended wait for their word', { word: r.word(), held: r.held() });
  // a stop in order, and a slow folder at the next start: the reason for the hold is that record alone
  const c0 = hub({ after: a }); await c0.memory.boot(); c0.proves(OPUS); c0.stop(); const keepsAll = M.load('src/server/readings-mark.js', anchored(read('src/server/readings-mark.js'), 'if (ids.length) guard.overageStated(ids); ', '', 'held on for a record that lies there'), 'held-on');
  // the ledger is lost and taken back before that record lands: the landing still lets go of whoever was held for it alone
  const takenBack = async (by = RM) => { const h = hub({ after: c0, refuse: true, by }), held = h.held(); h.takes(); const again = h.held(); h.mends('hub-run.json'); await h.landed(); return { held, again, then: h.held(), word: h.word() }; };
  const slow = async (by) => { const h = hub({ after: c0, refuse: true, by }); h.waits(OPUS); const o = { landed: h.begun.landed, held: h.held(), why: h.open()[0] && h.open()[0].i18n.detail[0].key }; const cut = h.mark.word(true); h.mends('hub-run.json'); await h.landed(); return { ...o, cut, then: h.held(), open: h.open().length + h.open(REC).length }; };
  const sl = await slow(RM), sx = await slow(keepsAll); ok(c0.word() === 'clean' && sl.landed === false && sl.held === OPUS && sl.why === RM.WORDS.record && sl.then === '' && sl.open === 0 && sl.cut === 'clean', '④ stopped in order, and the next start\'s record lands late: held until it lies there, by that reason, and nobody after it; the item closes', sl); ok(sx.then === OPUS, 'RED (held on for a record that lies there): every turn on it goes one at a time after an ordinary restart', sx);
  const tw = await takenBack(), tx = await takenBack(M.load('src/server/readings-mark.js', anchored(read('src/server/readings-mark.js'), 'if (!begun) return; const was', 'if (!begun || !begun.unlanded) return; const was', 'the first beginning alone'), 'first-beginning')); ok(tw.held === OPUS && tw.again === OPUS && tw.then === '' && tw.word === 'running', '④ …and where the ledger was lost and taken back before it landed: nobody is held for it after the landing', tw); ok(tx.then === OPUS, 'RED (the first beginning alone lets go): held until its program states overage', tx);
  const u = hub(), U = RM.UNSAVED_ITEM; u.items.push({ id: 'old', itemKey: U, sessionKey: U, status: 'open' }); u.mark.watch(); const swept = u.open(U).length;
  u.S.failOn(`${OPUS}.json`, true); u.reads(0.5); await until(() => u.folder.unsaved().size === 1, 'the refusal'); u.mark.watch(); const early = u.open(U).length; ahead = 61e3; u.mark.watch(); u.mark.watch(); const n = u.open(U)[0];
  ok(swept === 0 && early === 0 && u.open(U).length === 1 && !!n && n.text.includes('(EIO)') && n.i18n.text.params.code === 'EIO' && !n.detail.includes(OPUS), '④ a reading the disk has refused for a minute: one item with its code, not before', { swept, early, n });
  u.mends(`${OPUS}.json`); await until(() => !u.folder.notLanded().length, 'the reading to be saved'); u.mark.watch(); ahead = 0; ok(u.open(U).length === 0, '④ …closed when it is saved');
  const words = Object.values(RM.WORDS), told = ['zh', 'ja'].map((x) => fs.readFileSync(path.join(REPO, `src/lib/i18n-${x}.js`), 'utf8')); ok(words.every((w) => told.every((x) => x.includes(`  ${J(w)}: `))), '④ each of its words is there in Chinese and in Japanese', words.filter((w) => !told.every((x) => x.includes(`  ${J(w)}: `))));
}
for (const h of made) { try { h.S.unhold(`${OPUS}.json`); h.sw.stop(); } catch { } }

console.log('⑤ the hub\'s own wiring');
{
  // another process gives the spend ledger up: the guard says so, once, and the list begins then (③)
  const taken = async (G) => { const dir = path.join(ROOT, `lock${++hubs}`); fs.mkdirSync(dir); fs.writeFileSync(path.join(dir, 'spend-budget.lock'), J({ pid: 424242, host: 'another-machine.example.invalid', ident: null, at: Date.now() })); let rang = 0; const g = quietly(() => G.create({ dataDir: dir, log() { }, schedule: () => null, unschedule() { } })), first = g.keepsLedger(), rest = () => { const v = quietly(() => g.authorize({ reason: 'bulk-resume', session: null, identity: { key: 'sub-made-up', name: 'made up' }, inLine: true, hold: false })); return v.ok ? 'goes' : v.why; }, before = rest(); g.onTaken(() => { rang++; }); quietly(() => g.lockAgain(Date.now() + 10 * 60e3)); await sleep(20); const o = { first, keeps: g.keepsLedger(), rang, before, after: rest() }; g.stop(); return o; };
  const tk = await taken(GUARD), tx = await taken(guardWith('    for (const fn of takenHooks) { try { fn(); } catch { } }\n', '', 'nobody is told')); ok(tk.first === false && tk.keeps === true && tk.rang === 1, '⑤ this process takes the spend ledger over: who keeps the readings\' word is told, once', tk); ok(tx.keeps === true && tx.rang === 0, 'RED (nobody is told): a second hub never begins', tx);
  const ty = await taken(guardWith('ledger: ledgerFact(), inLine, now,', 'ledger: ledgerFact(), now,', 'a second hub sends them too')); ok(tk.before === 'ledger-held-elsewhere' && tk.after === 'goes', '⑤ the rest of a press waits while another process keeps the record: this one knows of no line, and the other may send them', tk); ok(ty.before === 'goes', 'RED (a second hub sends them too)', ty);
  // the lines of server.js that nothing else would miss
  const srv = read('server.js'), WIRES = [["the store writer lands the readings", "require('./src/usage-cache-folder.js').landBy(require('./src/store-writer.js').storeWriter());"], ['the start reads the run before', 'try { readingsMark.begin(); }'], ['its items are looked at', 'try { readingsMark.say(); }'], ['who has to wait, for the deliverer', 'linesUp: (s) => spendGuard.linesUp(s)'], ['a press\'s wait is asked as the press\'s', "reason: o && o.ofPress ? 'bulk-resume' : 'auto-resume'"], ['…behind its account\'s line', 'inLine: !!(o && o.ofPress)'], ['the handler of the stop', "process.on('SIGTERM', shutdown);"]];
  const missing = (x) => WIRES.filter(([, w]) => x.split(w).length !== 2).map(([n]) => n), early = (x) => x.indexOf("process.on('SIGTERM', shutdown);") > 0 && x.indexOf("process.on('SIGTERM', shutdown);") < x.indexOf('readingsMark.begin()');
  ok(missing(srv).length === 0 && early(srv), '⑤ server.js hands all of it over, and a stop is heard before the record says «at work»', missing(srv)); ok(WIRES.every(([n, w]) => missing(srv.replace(w, '')).join() === n) && !early(srv.replace("process.on('SIGTERM', shutdown);", '') + "process.on('SIGTERM', shutdown);"), 'RED: each of these lines taken away is named, and a handler behind the start\'s record is seen');
}
clearInterval(OPEN); diskBack();
report();
