#!/usr/bin/env node
// test-readings-proof — WHAT A KILL OF THE HUB CAN HAVE LOST OF THE ACCOUNTS' READINGS, AND WHO IS HELD FOR IT (row B-574d U2b, 主开发 r16135 / r18249 / r18262, lane lg-store-writes).
// In-process over throwaway folders. ①–④: the PURE rule (src/readings-proof.js) and the word in the hub's run record (src/server/readings-mark.js) over the REAL record
// (src/server/hub-memory.js), the REAL folder reader, the REAL readings' writer and the REAL store writer with the stand-in of its thread; a «kill» is the hub's folder as it
// lies at that moment, taken over by the next hub. ⑤–⑥: the REAL spend guard and engine over the world of the looks' suites; its clock and timers are in the leg's hand.
//   ① the rule: what each record a start can meet leaves to prove; what a stop says
//   ② a kill holds the accounts that can bill, a stop in order holds none, a stop whose reading did not land holds that one; an account not proven at a stop stays held
//      (RED: a record that says nothing of the readings: nobody is held after a kill)
//   ③ no record: a first start holds nobody, a later one everybody · another process keeps the ledger: the word is left as it stands, and is taken up at the takeover
//   ④ the notices: one an account that a turn has waited for, by its name, with one press that lets its line go, closed by its proof; the record that does not land is said at
//      once; and a disk that takes no reading for a minute, by its code, until it takes them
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
import { talks, anew, joins, handed, guardWith, later, now, sec, NEVER, OLD } from './lib/looks-world.mjs';

const require = createRequire(import.meta.url), REPO = path.resolve(new URL('..', import.meta.url).pathname), ROOT = scratch('readings-proof'), SB = require(path.join(REPO, 'src/stopped-by.js'));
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
function hub({ after = null, ledger = true, keeps = true, begin = true, refuse = false, fresh = false, listHeld = false, by = RM } = {}) {   // `fresh`: one more account, no reading of which was ever saved · `listHeld`: the accounts could not be read
  const home = path.join(ROOT, `h${++hubs}`), dir = path.join(home, 'usage-cache'), rec = path.join(home, 'hub-run.json'); fs.mkdirSync(home, { recursive: true });
  if (after) { fs.cpSync(after.dir, dir, { recursive: true }); if (fs.existsSync(after.rec)) fs.copyFileSync(after.rec, rec); } else {
    fs.mkdirSync(dir); const put = (key, obj, backend) => quietly(() => W.writeCacheObject({ cacheDir: dir, key, obj, source: 'on-demand', backend }));
    put(OPUS, plan({ overage: { status: 'allowed', inUse: false, asOf: Date.now() } }), 'claude'); put(BARRED, plan({ overage: { status: 'rejected', disabledReason: 'org_level_disabled', inUse: false, asOf: Date.now() } }), 'claude'); put(CODEX, { ...plan(), backend: 'codex' }, 'codex');
    put(GONE, plan({ overage: { status: 'allowed', inUse: false, asOf: Date.now() } }), 'claude'); fs.writeFileSync(path.join(dir, '__models__.json'), J([{ id: 'a-model' }]));   // an account that was removed, and the list of models beside the readings
  }
  if (ledger) fs.writeFileSync(path.join(home, 'migrations.json'), J({ applied: { [RP.ROW]: { at: '2026-12-28T00:00:00.000Z' } } }));
  const S = STAND.make(path.join(home, 'stand')), sw = SW.create({ log: silent, workerPath: S.path }), folder = F.forDir(dir, { writer: sw, log() { } }), items = [], lines = [], routes = {};
  if (refuse) S.failOn('hub-run.json', true);
  const todos = { items, idsWhere: (p) => items.filter(p).map((i) => i.id), get: (id) => items.find((i) => i.id === id), setStatus: (id, s) => { items.find((i) => i.id === id).status = s; }, add: (key, i) => { const was = items.find((x) => x.itemKey === i.itemKey), it = Object.assign(was || { id: `i${items.length + 1}` }, i, { sessionKey: key, status: 'open' }); if (!was) items.push(it); return it; } };
  const memory = HM.create({ dataDir: home, writer: () => sw, log: silent, procFacts: async () => ({ pid: 1, starttime: 1, bootId: 'made-up' }), getUserTodos: () => todos, throwaway: true });
  const g = { held: new Set(), waited: new Set(), on: [], taken: [], keeps }, tell = () => { for (const f of g.on) f(); };   // the guard's own door, as src/server/spend-guard.js keeps it (its line: ⑤)
  const guard = { prove: (ids) => { for (const id of ids) g.held.add(id); }, unproven: ({ waited = false } = {}) => [...(waited ? g.waited : g.held)], overageStated: (ids) => { for (const id of ids) { g.held.delete(id); g.waited.delete(id); } tell(); }, letGoOn: (id) => { const had = g.held.has(id); g.held.delete(id); g.waited.delete(id); if (had) tell(); return had; }, onProven: (f) => g.on.push(f), keepsLedger: () => g.keeps, onTaken: (f) => g.taken.push(f) };
  const rows = [[OPUS, 'claude'], [BARRED, 'claude'], [CODEX, 'codex'], ...(fresh ? [[NEW, 'claude']] : [])].map(([id, backend]) => ({ id, backend, type: 'subscription', name: `the account ${id.slice(0, 8)}` }));
  const accounts = { rows, get: (id) => (listHeld ? null : accounts.rows.find((a) => a.id === id) || null), list: () => ({ accounts: listHeld ? [] : accounts.rows }), held: () => listHeld };
  const mark = by.create({ dataDir: home, hubMemory: memory, folder, guard, accounts, knownOf: (id) => accounts.rows.some((x) => x.id === id), labelOf: (id) => `the account ${id.slice(0, 8)}`, app: { post: (at, fn) => { routes[at] = fn; } }, getUserTodos: () => todos, log: (l) => lines.push(l), now: () => Date.now() + ahead, every: 0, });
  const h = { home, dir, rec, S, sw, folder, memory, mark, g, accounts, routes, items, lines, begun: begin ? mark.begin() : null };
  h.held = () => [...g.held].sort().join(); h.word = () => { try { return JSON.parse(fs.readFileSync(rec, 'utf8')).readings; } catch { return 'no record'; } };
  h.waits = (id) => { g.waited.add(id); tell(); }; h.proves = (id) => { g.held.delete(id); g.waited.delete(id); tell(); }; h.takes = () => { g.keeps = true; for (const f of [...g.taken]) f(); };
  h.reads = (p, x = {}) => quietly(() => { const obj = { ...(W.baseOf(dir, OPUS) || {}), fetchedAt: Date.now(), fiveHour: { utilization: p, resetsAt: FIVE() }, ...x }; delete obj.limits; return W.writeCacheObject({ cacheDir: dir, key: OPUS, obj, source: 'on-demand', backend: 'claude' }); });
  h.stop = () => { memory.stop(); sw.beginExit(); sw.exitFlush({ only: 'rank0' }); h.first = h.word(); sw.exitFlush({}); return h; };
  h.open = (key = RM.ITEM) => items.filter((i) => i.sessionKey === key && i.status === 'open'); h.landed = (f = rec) => until(() => !sw.pending(f), 'the record to be on the disk');
  made.push(h); return h;
}

console.log('② a kill, and a stop');
{
  const a = hub({ ledger: false }); ok(a.held() === '' && a.word() === 'running' && a.begun.landed === true && a.lines.length === 0, '② a first start holds nobody, and its record says «at work» before a reading is heard', { held: a.held(), word: a.word() });
  await a.memory.boot(); await a.landed(); const rec = JSON.parse(fs.readFileSync(a.rec, 'utf8')); ok(rec.readings === 'running' && rec.pid === 1 && !!rec.runId, '② …and so does the record of its run, written behind it', rec);
  const killed = hub({ after: a }); ok(killed.held() === OPUS && killed.lines.length === 1 && !killed.lines[0].includes(OPUS), '② killed at work: the account that can bill overage is held, not the one that cannot, nor the one whose program never says, nor one that was removed; the journal says how many', { held: killed.held(), lines: killed.lines });
  ok(hub({ after: a, fresh: true }).held() === [OPUS, NEW].join() && hub({ after: a, listHeld: true }).held() === [OPUS, GONE].join(), '② …and an account whose first reading may have been lost with the hub; where the accounts could not be read, whoever has a reading that can bill');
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
  second.items.push({ id: 'its', itemKey: RM.ITEM, sessionKey: RM.ITEM, status: 'open' }); second.mark.say(); await second.memory.boot(); await second.landed(); ok(second.word() === 'running' && second.open().length === 1, '③ …its own record leaves the word as it found it, and the notice of the other one stands', second.word());
  const bare = hub({ after: hub({ begin: false }), keeps: false }); await bare.memory.boot(); await bare.landed(); ok(bare.word() === 'running', '③ …and where it found none, that somebody is at work', bare.word());
  second.takes(); await second.landed(); ok(second.held() === OPUS && second.word() === 'running', '③ it takes the ledger over: it begins then', { held: second.held(), word: second.word() });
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
  r.waits(OPUS); ok(r.open().length === 1 && r.open()[0].i18n.detail.some((x) => x.key === RM.WORDS.record), '④ …and a turn that waits then says why it does', r.open()[0]);
  r.S.failOn('hub-run.json', false); await r.landed(); ok(r.word() === 'running' && r.open(REC).length === 0 && r.held() === OPUS, '④ …until the record lands: its notice goes, the accounts wait for their word', { word: r.word(), held: r.held() });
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
  /** so much time goes by, and the hub's own keepers go on: every link, sign-in and reading is read again, and the ledger's record has landed since (its booked slots are not good for ever) */
  const passes = async (t, ms) => { later(ms); t.G.noteGateWait('ledger-unwritten'); t.g.flush(); await t.a.links.beat(); for (const k of [t.a.id.A, t.a.id.B, t.a.P]) t.a.am.displayRefresh(k); await t.a.am.displaySettled(); await t.a.eng.usageFolder.refresh(); for (const c of t.all.slice(1)) await joins(t.a, c); await t.H.next(); };
  const line = async (G, tell, { wait = 0 } = {}) => {
    const t = await talks(3, { G }), [a, b, c] = t.all; t.g.prove([t.a.id.B]); const o = { held: t.g.unproven().length, first: `${t.yes(a)} ${t.yes(b)} ${t.yes(c)}`, waited: t.g.unproven({ waited: true }).length };
    if (wait) await passes(t, wait);
    if (tell) { tell(t, a); await sleep(3); } await t.again(); o.lifted = t.next(); o.b = t.yes(b); o.c = t.yes(c); o.left = t.g.unproven().length; o.paid = t.paid(); now(); t.h.off(); return o;
  };
  const lim = await line(GUARD, HOW.limits), end = await line(GUARD, HOW.ends), say = await line(GUARD, (t, a) => { HOW.states(t); HOW.limits(t, a); });
  ok(lim.held === 1 && lim.first === 'goes overage-unproven overage-unproven' && lim.waited === 1, '⑤ one goes, the others wait under their own name', lim);
  ok(lim.lifted === '' && lim.b === 'overage-unproven' && lim.left === 1, '⑤ its limits alone, silent on overage, lift nothing', lim);
  ok(end.lifted === 'b' && end.b === 'goes' && end.c === 'overage-unproven' && end.left === 1 && end.paid === 'B 2', '⑤ its end lets one more go, alone again', end);
  ok(say.lifted === 'b' && say.b === 'goes' && say.c === 'picture-next' && say.left === 0, '⑤ the word that states overage: the account is proven, and the rest go at the pace of the common line', say);
  const nine = await line(GUARD, null, { wait: 9 * 60e3 }), ten = await line(GUARD, null, { wait: 10 * 60e3 + 1e3 });
  ok(nine.b !== 'goes' && ten.b === 'goes' && ten.c === 'overage-unproven' && ten.left === 1, '⑤ a turn that says nothing: the next waits ten minutes, and goes alone', { nine, ten });
  const x = await line(guardWith('!y.spoke && (ended || !unproven.has(k)) && ofOne(y, names)', '!y.spoke && ofOne(y, names)', 'limits alone lift'), HOW.limits), y = await line(guardWith('(unproven.has(key) ? PROVE_MS : FIRST_WORD_MS)', 'FIRST_WORD_MS', 'the common minute'), null, { wait: 61e3 });
  ok(x.b === 'goes', 'RED (limits alone lift): a turn goes on an account nobody has proven while the first still runs', x); ok(y.b === 'goes', 'RED (the common minute): the next goes after one', y);
  const met = async (G, { proven = false, wait = 0 } = {}) => {   // c's turn runs, and no yes of this hub's let it go
    const t = await talks(3, { G }), [a, b, c] = t.all; if (!proven) t.g.prove([t.a.id.B]); c.s._isStreaming = true; const o = { a: t.yes(a) }; if (wait) { await passes(t, wait); await t.again(); o.late = t.yes(a); }
    c.s._isStreaming = false; await t.spoke(c); await t.again(); await t.H.next(); o.lifted = t.next(); o.after = t.yes(a); o.b = t.yes(b); now(); t.h.off(); return o;
  };
  const m = await met(GUARD), mp = await met(GUARD, { proven: true }), ml = await met(GUARD, { wait: 10 * 60e3 + 1e3 }), mx = await met(guardWith('? runsThere(key, mine) : null; if (there)', '? null : null; if (there)', 'who runs there'));
  ok(m.a === 'overage-unproven' && m.lifted.startsWith('a') && m.after === 'goes' && m.b === 'overage-unproven', '⑤ a turn runs there that this hub let nobody go for (it ran on over the restart, a person typed it, a pool moved it there): it is waited for as one before it', m);
  ok(mp.a === 'goes', '⑤ …not on a proven account', mp); ok(ml.a === 'overage-unproven' && ml.late === 'goes', '⑤ …and ten minutes at the most', ml); ok(mx.a === 'goes', 'RED (nobody looks who runs there): a second turn goes beside it', mx);
  /** turns that people typed overlap there without an end: b's begins before c's is over */
  const overlap = async (G) => { const t = await talks(3, { G }), [a, b, c] = t.all; t.g.prove([t.a.id.B]); c.s._isStreaming = true; const o = { a: t.yes(a) }; await passes(t, 6 * 60e3); b.s._isStreaming = true; c.s._isStreaming = false; await t.spoke(c); await t.again(); o.six = t.yes(a); await passes(t, 4 * 60e3 + 2e3); await t.again(); o.ten = t.next(); o.late = t.yes(a); o.b = t.yes(b); b.s._isStreaming = false; now(); t.h.off(); return o; };
  const ov = await overlap(GUARD), xv = await overlap(guardWith('waitedIn(place) < PROVE_MS ? runsThere', 'true ? runsThere', 'no end to it'));
  ok(ov.a === 'overage-unproven' && ov.six === 'overage-unproven' && ov.ten === 'a' && ov.late === 'goes', '⑤ …by the wait of the one who waits, however many of them overlap: its lift stands until it has asked', ov); ok(xv.late === 'overage-unproven', 'RED (no end to it): it waits as long as somebody types there', xv);
  /** a wait that nobody keeps, or whose lift nobody asks at, and the next turn from there later on, while somebody runs there again */
  const over = async (G, kept) => { const t = await talks(2, { G }), [a, c] = t.all; t.g.prove([t.a.id.B]); c.s._isStreaming = true; const o = { first: t.yes(a, { kept }) }; for (let i = 0; i < 2; i++) await t.H.next(); await passes(t, 10 * 60e3 + 1e3); await t.H.next(); o.lifted = t.next(); await passes(t, 20 * 60e3); o.next = t.yes(a); c.s._isStreaming = false; now(); t.h.off(); return o; };
  const d1 = await over(GUARD, false), d2 = await over(GUARD, true), xd = await over(guardWith('f && Date.now() - f.at <= FIRST_WORD_MS ? f.from : null', 'f ? f.from : null', 'an old wait counts'), true);
  ok(d1.first === 'overage-unproven' && d1.lifted === '' && d1.next === 'overage-unproven' && d2.lifted === 'a' && d2.next === 'overage-unproven', '⑤ a wait that nobody kept, or whose lift nobody asked at, leaves nothing behind: the next turn from there waits its own ten minutes', { d1, d2 }); ok(xd.next === 'goes', 'RED (an old wait counts): it goes beside the turn that runs, at once', xd);
  /** whom c bills cannot be told: its link was never read */
  const untold = async (G) => { const t = await talks(2, { G }), [a, c] = t.all; t.g.prove([t.a.id.B]); c.s._isStreaming = true; t.a.quiet.set('link', (r) => (String(r && r.key).endsWith(c.sid) ? NEVER(r) : r)); const o = { a: t.yes(a) }; await sleep(3); o.read = t.H.read.join(' '); await t.H.land('link'); await t.H.next(); o.still = t.next(); c.s._isStreaming = false; t.h.off(); return o; };
  const un = await untold(GUARD), xu = await untold(guardWith('onPicture(() => identityFor(s, null), { apart: true })', 'onPicture(() => identityFor(s, null))', 'one look for both'));
  ok(un.a === 'overage-unproven' && /link/.test(un.read) && un.still === '', '⑤ one whose account cannot be told counts as there, and its link is read; this turn is not short of a fact of its own', un); ok(xu.a === 'picture-old', 'RED (one look for both): a turn is refused for what is not known of another conversation', xu);
  /** a first refusal for a fact that is not known, a wait by the line after it */
  const turned = async (G) => { const t = await talks(2, { G }), [a, c] = t.all; t.g.prove([t.a.id.B]); c.s._isStreaming = true; t.a.quiet.set('reading', OLD); const o = { a: t.yes(a), before: t.g.unproven({ waited: true }).length }; await sleep(3); await t.H.land('reading'); o.after = t.g.unproven({ waited: true }).length; c.s._isStreaming = false; t.h.off(); return o; };
  const tu = await turned(GUARD), xt = await turned(guardWith('unprovenWaits.add(w.unproven); named = true;', '', 'not named'));
  ok(tu.a === 'picture-old' && tu.before === 0 && tu.after === 1, '⑤ who waited for a fact first and waits by the line now is named by it too, so its item is there to press', tu); ok(xt.after === 0, 'RED (not named): the line holds it and nothing says so', xt);
  const q = await talks(2), [qa, qb] = q.all; q.g.prove([q.a.id.B]); const two = `${q.yes(qa)} ${q.yes(qa, { reason: 'peer-message' })} ${q.yes(qb)}`; await q.spoke(qa); await q.again(); const once = q.next(); await q.spoke(qa); await q.again(); const twice = q.next(); q.h.off();
  ok(two === 'goes goes overage-unproven' && once === '' && twice === 'b', '⑤ two turns of one conversation, one behind the other: the next account\'s turn waits for the end of both', { two, once, twice });
  /** …and where the second went along with the first, no second turn ever begins */
  const along = async (G) => { const t = await talks(2, { G }), [a, b] = t.all; t.g.prove([t.a.id.B]); t.yes(a); t.yes(a, { reason: 'peer-message' }); const o = { b: t.yes(b) }; await t.spoke(a); await passes(t, 61e3); await t.again(); o.lifted = t.next(); now(); t.h.off(); return o; };
  const al = await along(GUARD), xa = await along(guardWith('for (const y of its.slice(1)) Object.assign(y, { brief: true, mark: AGE.stamp() });', '', 'ten minutes for no turn')); ok(al.b === 'overage-unproven' && al.lifted === 'b', '⑤ …a minute at the most behind the first one\'s end', al); ok(xa.lifted === '', 'RED (ten minutes for no turn): the next account\'s turn waits for a turn that never comes', xa);
  /** a press on one conversation is asked for twice before it is sent (the batch, then the press's own test), or is never sent */
  const pressed = async (G, sends = true) => { const t = await talks(2, { G }), [a, b] = t.all; t.g.prove([t.a.id.B]); const asks = () => quietly(() => t.g.authorizeBatch({ reason: 'bulk-resume', items: [{ sessionId: a.sid, session: a.s }] })), v1 = asks(), v2 = asks(), o = { later: v1.later.length + v2.later.length, one: v1.holds[0].hold === v2.holds[0].hold && !!v1.holds[0].hold, b: t.yes(b) };
    if (sends) { quietly(() => t.g.note({ reason: 'bulk-resume', session: a.s, identity: v2.holds[0].identity })); await passes(t, 61e3); await t.again(); o.runs = t.next(); await t.spoke(a); } else await passes(t, 61e3); await t.again(); o.lifted = t.next(); now(); t.h.off(); return o; };
  const p1 = await pressed(GUARD), p0 = await pressed(GUARD, false), xp = await pressed(guardWith('had = mintedOf(one.identity.key, names); if (had) {', 'had = null; if (had) {', 'a mark for each ask'));
  ok(p1.later === 0 && p1.one && p1.b === 'overage-unproven' && p1.runs === '' && p1.lifted === 'b' && p0.lifted === 'b', '⑤ a press asked for twice is one turn before the next, for as long as it runs; one that is never sent is gone in a minute', { p1, p0 }); ok(!xp.one, 'RED (a mark for each ask): two turns stand there for one press', xp);
  const e = await talks(3), [ea, eb, ec] = e.all; e.g.prove([e.a.id.B]); const line3 = `${e.yes(ea)} ${e.yes(eb)} ${e.yes(ec)}`, up = [ea, eb].map((x) => quietly(() => e.g.linesUp(x.s))).join(), did = quietly(() => e.g.letGoOn(e.a.id.B)); await e.spoke(ea); await e.again(); const nx = e.next(), goes2 = `${e.yes(eb)} ${e.yes(ec)}`; e.h.off();
  ok(line3 === 'goes overage-unproven overage-unproven' && did === true && e.g.unproven().length === 0 && nx === 'b' && goes2 === 'goes picture-next', '⑤ a person lets that line go on: the account goes at the common pace from there', { line3, nx, goes2 }); ok(up === 'false,true', '⑤ one of a press that wakes many is asked for whether it would have to wait: not for its own turn', up);
  const w = await talks(2), H2 = handed(w.a, { more: { twinsOf: () => [w.a.id.A, w.a.id.B] } }), asks = (x, o = {}) => { const v = quietly(() => H2.g.authorize({ reason: 'job-notification', session: x ? x.s : null, sessionId: x ? x.sid : null, hold: true, ...o })); return v.ok ? 'goes' : v.why; };
  H2.g.prove([w.a.id.B]); const pair = `${asks(null, { identity: { key: w.a.id.A, name: 'A' } })} ${asks(w.all[0])}`; w.h.off(); ok(pair === 'goes overage-unproven', '⑤ two rows of one sign-in stand in one line', pair);
  const t = await talks(2), [a, b] = t.all; t.g.prove([t.a.id.B]); const press = quietly(() => t.g.authorize({ reason: 'outbox-wake-now', session: b.s, sessionId: b.sid, hold: true })); t.yes(a);
  const typed = quietly(() => t.g.authorize({ reason: 'outbox-wake-now', session: b.s, sessionId: b.sid, hold: true })); t.h.off(); ok(press.ok === true && typed.ok === true, '⑤ a person\'s press is never held by it', { press: press.why, typed: typed.why });
}

console.log('⑥ the engine tells the guard which word was said');
{
  const info = (o) => ({ type: 'rate_limit_event', rate_limit_info: { status: 'allowed', rateLimitType: 'five_hour', utilization: 0.2, resetsAt: FIVE(), ...o } });
  const says = async (o) => { const t = await talks(2, { own: true }), [a, b] = t.all; t.g.prove([t.a.id.A, t.a.id.B]); const r = { first: `${t.yes(a)} ${t.yes(b)}` }; await sleep(10); quietly(() => t.a.eng.recordRateLimitEvent(a.s, info(o))); await sleep(10); r.left = t.g.unproven().map(t.a.name).sort().join(); t.h.off(); return r; };
  const silentOne = await says({}), half = await says({ overageStatus: 'allowed' }), never = await says({ overageStatus: 'rejected' }), stated = await says({ overageStatus: 'allowed', isUsingOverage: false });
  ok(silentOne.first === 'goes overage-unproven' && silentOne.left === 'A,B', '⑥ a report that is silent on overage proves nothing', silentOne);
  ok(half.left === 'A,B' && never.left === 'A', '⑥ nor does one that says that overage is allowed, and not whether it is in use; that it is refused is an answer', { half, never });
  ok(stated.left === 'A', '⑥ one that states it proves the account its reading was booked to, and no other', stated);
}

console.log('⑦ a person resumes all that a limit stopped');
{
  const three = async (G = GUARD, { proven = false, stops = false, waits = false } = {}) => {
    const t = await talks(3, { G }), T = timedRig(t.a, t.H, stops ? { more: { bulkPaceMs: 300 } } : {}), at = Date.now(); if (!proven) t.g.prove([t.a.id.B]);
    t.all.forEach((x, i) => Object.assign(x.s, { claudeSessionId: `c-${x.sid}`, _autoResume: i === 1 ? false : undefined, _stoppedBy: { kind: i === 2 ? (waits ? 'pool-waits' : 'overload') : 'quota', at: at - 3600e3 + i, resetsAt: i === 2 ? null : at - 60e3, said: 'made up' } }));
    const who = (xs) => xs.map((x) => 'abc'[t.all.findIndex((c) => c.sid === x.id)]).join(''), plan = quietly(() => T.ar.stoppedPlan()), r = quietly(() => T.ar.resumeBatch({ pressed: PRESS }));
    if (stops) { await until(() => T.ar.batchStatus(r.batchId).waiting.length === 1, 'the second to stand in line'); quietly(() => T.ar.stopBatch(r.batchId)); }
    await until(() => T.ar.batchStatus(r.batchId).done, 'the press to be over'); return { t, T, who, plan, rec: T.ar.batchStatus(r.batchId), sent: () => who(T.sent), clock: (X = T) => { quietly(() => X.ar.tick(Date.now() + AR.GRACE_MS + 1000)); return sleep(20); } };
  };
  const kept = (dir) => { try { return Object.entries(JSON.parse(fs.readFileSync(path.join(dir, 'auto-resume.json'), 'utf8')).armed || {}).filter(([, a]) => a.ofPress).length; } catch { return -1; } };
  const g = await three(), [a, b] = g.t.all;
  ok(J(g.plan.inLine) === J([{ name: g.plan.inLine[0]?.name, n: 2 }]) && !!g.plan.inLine[0].name && g.plan.eligible.length === 3, '⑦ before the press: one now, two of them later, on which account', g.plan.inLine);
  ok(g.sent() === 'a' && g.who(g.rec.waiting) === 'bc' && g.rec.failed.length + g.rec.stopped.length + g.rec.skipped.length === 0, '⑦ the first goes, the others wait, one of them with auto-continue switched off', { sent: g.sent(), rec: g.rec });
  await until(() => kept(g.T.dir) === 2, 'both waits to be on the disk'); await g.clock(); await until(() => g.t.H.says.length > 1, 'both to be asked for'); ok(g.sent() === 'a' && g.t.H.says.slice(-2).join() === 'overage-unproven,overage-unproven', '⑦ the clock asks for them: the turn before them is still out', g.t.H.says.slice(-3));
  await g.t.spoke(a); await g.t.again(); await until(() => g.sent().length > 1, 'the second to go'); await sleep(10); ok(g.sent() === 'ab', '⑦ its end lets the next one go, alone', g.sent());
  g.T.ar.stop(); b.s._isStreaming = true; const H2 = handed(g.t.a); H2.g.prove([g.t.a.id.B]); const T2 = timedRig(g.t.a, H2, { from: g.T }); await until(() => (T2.ar.statusFor(g.t.all[2].sid) || {}).armed === true, 'the last wait to be read back'); await g.clock(T2); await until(() => H2.says.length > 0, 'the last one to be asked for'); ok(T2.sent.length === 0 && H2.says.at(-1) === 'overage-unproven', '⑦ the hub starts again in the middle, with a guard that knows of no yes: the last one waits for the turn that runs on', H2.says);
  b.s._isStreaming = false; H2.g.turnSpoke(b.s); await sleep(3); await anew(g.t.a, H2); await H2.next(); await until(() => T2.sent.length > 0, 'the last one to go'); ok(g.who(T2.sent) === 'c' && /model was overloaded/.test(T2.sent[0].text), '⑦ …and goes when the turn before it has ended, in the words of its own stop', T2.sent); T2.ar.stop(); g.t.h.off();
  const w = await three(GUARD, { waits: true }); ok(w.sent() === 'a' && w.who(w.rec.waiting) === 'b' && w.who(w.rec.skipped) === 'c' && w.rec.skipped[0].reason === 'overage-unproven' && /paid overage is in use on its account is not known/.test(SB.skipWords(w.rec.skipped[0])), '⑦ one whose pool lets no turn go by itself that bills is not put in line, where nothing would ever let it go: left stopped, by name', w.rec);
  const wb = w.t.all[1], re = quietly(() => w.T.ar.armIfEnabled(wb.sid, wb.s, Date.now() + 3600e3, 'usage limit')), again = quietly(() => w.T.ar.armIfEnabled(w.t.all[2].sid, Object.assign(w.t.all[2].s, { _autoResume: false }), Date.now() + 3600e3, 'usage limit')); ok(!!re && re.ofPress === w.rec.batchId && re.stop === 'quota' && again === null, '⑦ a wall met while it waits: the wait stays the press\'s, with auto-continue off too; who was in no press is not armed there', { re, again }); w.T.ar.stop(); w.t.h.off();
  const v = await three(), vb = v.t.all[1], soon = () => Date.now() + 3600e3, arms = () => quietly(() => v.T.ar.armIfEnabled(vb.sid, vb.s, soon(), 'usage limit')); vb.s._stoppedBy = { ...vb.s._stoppedBy, at: Date.now() }; const offNow = arms(); vb.s._autoResume = true; const onNow = arms();
  ok(offNow === null && !!onNow && !onNow.ofPress && onNow.resetsAt > Date.now(), '⑦ a turn ran there since and met a limit of its own: the press\'s wait is over; with auto-continue on, a wait of its own stands in its place, and none with it off', { offNow, onNow }); v.T.ar.stop(); v.t.h.off();
  const l = await three(), lr = quietly(() => l.T.ar.stopBatch(l.rec.batchId)); await l.clock(); await l.t.spoke(l.t.all[0]); await l.t.again(); await l.clock(); ok(l.rec.done === true && l.who(lr.stopped) === 'bc' && lr.waiting.length === 0 && l.sent() === 'a' && kept(l.T.dir) < 1, '⑦ «Stop the rest» once the press\'s round is over: those that stand in line go no more', { rec: lr, sent: l.sent() }); l.T.ar.stop(); l.t.h.off();
  const p = await three(GUARD, { proven: true }); ok(p.sent() === 'abc' && p.rec.waiting.length === 0 && p.plan.inLine.length === 0, '⑦ on a proven account the press lets all of them go, as ever', { sent: p.sent(), rec: p.rec }); p.T.ar.stop(); p.t.h.off();
  const o = await three(), was = o.sent(), r1 = quietly(() => o.T.ar.resumeBatch({ ids: [o.t.all[1].sid], pressed: PRESS })); await until(() => o.T.ar.batchStatus(r1.batchId).done, 'the press on one to be over'); ok(was === 'a' && o.sent() === 'ab', '⑦ a press on one of them alone goes as a typed turn does', o.sent()); o.T.ar.stop(); o.t.h.off();
  const c = await three(GUARD, { stops: true }); ok(c.sent() === 'a' && c.rec.waiting.length === 0 && c.who(c.rec.stopped) === 'bc' && !c.t.all.some((x) => (c.T.ar.statusFor(x.sid) || {}).armed === true), '⑦ «Stop the rest»: nor do those go that stand in line already', c.rec); c.T.ar.stop(); c.t.h.off();
  const s = await three(); quietly(() => s.T.ar.setEnabledAll(false)); await s.clock(); await s.t.spoke(s.t.all[0]); await s.t.again(); await s.clock(); ok(s.sent() === 'a' && !s.t.all.some((x) => (s.T.ar.statusFor(x.sid) || {}).armed === true), '⑦ «turn it off for all»: no one of them goes any more', s.sent()); s.T.ar.stop(); s.t.h.off();
  const x = await three(guardWith('if (out(k, it) || first.has(k)) return true; first.add(k);', '', 'a press passes the line')); ok(x.sent() === 'abc', 'RED (a press passes the line): all of them go at once on an account nobody has proven', x.sent()); x.T.ar.stop(); x.t.h.off();
}
clearInterval(OPEN); diskBack();
report();
