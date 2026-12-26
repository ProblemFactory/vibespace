#!/usr/bin/env node
// test-jobs-list-bound — row B-9a2a: LISTING THE BACKGROUND JOBS DOES NOT HOLD THE HUB'S LOOP. Every row of the list has its
// times put into the owner's zone, each time made its formatters anew, and the list told every job the store keeps, in one turn.
//   §1 THE TIMES (src/when-words.js, src/server/owner-facts.js): the words are the old functions' byte for byte — the release's,
//      kept below as OLD — over both sides of each change of the clock in many zones, names a runtime does not know, instants
//      that are none; a formatter is made once a zone and kind, a zone judged once, the system's zone asked once (anew where TZ
//      changed); the maps are bounded
//   §2 THE BOUND (PURE jobModel.plainList / restRow): what runs, is scheduled or is down, all of it; of the ended ones the
//      caller's own of 7 days and others' of one, 50 at the most, the newest first; one row counts the rest
//   §3 THE ROUTE over the real engine with a stand-in store of 3000 jobs: the default list, --all, --mine, --subscribed,
//      --archived, inside a job; a look for one job finds an ended one the list leaves out; MEASURED: the longest stretch of the
//      loop, before (a copy with the release's times and its one turn) and now, for both lists;
//      what changes while the list is built (a job removed, one no longer shown to this caller), a caller that left, a throw
//   §4 THE COMMAND (the real vibespace-job over a loopback hub): its last line counts the rest, by the template every row has
// NO CLOCK IS JUDGED (a quick suite's law): each stretch is printed beside the 50 ms mark, and held only against the release's
// work measured in the same run; what makes it short (no formatter made, slices with turns between them) is counted.
// Run: node scripts/test-jobs-list-bound.mjs
import { anchored, scratchDir } from './scratch.mjs';   // FIRST (§113)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execFile } from 'node:child_process';
import { checker } from './lib/check.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';

const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const require = createRequire(import.meta.url);
const M = require('../src/job-model.js'), WW = require('../src/when-words.js'), OF = require('../src/server/owner-facts.js');
const { JobManager } = require('../src/jobs.js'), AR = require('../src/agent-routes.js'), { TaskGroupManager } = require('../src/task-groups.js');
const { ok, report } = checker();
const JOBS = 3000, DAY = 86400e3, MARK_MS = 50;   // the mark of a turn at the stand-in's size: printed beside each reading, judged by nobody here (a quick suite judges no clock)
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const hush = (fn) => { const l = console.log, w = console.warn; console.log = () => { }; console.warn = () => { }; try { return fn(); } finally { console.log = l; console.warn = w; } };
const TMP = scratchDir('jobs-list-bound'), MJ = mutantCopies('jobs-list-bound', REPO);
process.on('exit', () => { try { fs.rmSync(TMP, { recursive: true, force: true }); } catch { } });

// ════════ §1 THE TIMES ════════
console.log('§1 the times: the same words, their formatters kept');
/** THE OLD FUNCTIONS, as they stood in 2.369.460 (each call makes its own formatters; the wall's alone was kept) */
const OLD = (() => {
  const FMT = new Map();
  function fmtOf(zone) {
    let f = FMT.get(zone);
    if (!f) { f = new Intl.DateTimeFormat('en-US', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }); if (FMT.size > 64) FMT.clear(); FMT.set(zone, f); }
    return f;
  }
  function validZone(z) {
    const s = typeof z === 'string' ? z.trim().replace(/^:/, '') : '';
    if (!s || s.length > 64 || !/^[A-Za-z][A-Za-z0-9_+\-/]*$/.test(s)) return null;
    try { return new Intl.DateTimeFormat('en-US', { timeZone: s }).resolvedOptions().timeZone || null; } catch { return null; }
  }
  function zoneOf(setting, { env = null, system = null } = {}) {
    const asked = typeof setting === 'string' ? setting.trim() : '';
    const out = (zone, from) => (asked && from !== 'setting' ? { zone, from, refused: asked.slice(0, 64) } : { zone, from });
    const s = validZone(asked); if (s) return out(s, 'setting');
    const e = validZone(env); if (e) return out(e, 'env');
    const y = validZone(system); if (y) return out(y, 'system');
    return out('UTC', 'fallback');
  }
  const ABBR = /^[A-Z]{2,5}$/;
  function shortName(zone, ms = Date.now()) {
    const pick = (kind) => { try { return (new Intl.DateTimeFormat('en-US', { timeZone: zone, timeZoneName: kind }).formatToParts(new Date(ms)).find((p) => p.type === 'timeZoneName') || {}).value || ''; } catch { return ''; } };
    const g = pick('shortGeneric'); if (ABBR.test(g) && g !== 'GMT') return g;
    const s = pick('short'); if (ABBR.test(s)) return s;
    return pick('shortOffset') || 'UTC';
  }
  function partsOf(ms, zone) {
    const n = Number(ms); if (!Number.isFinite(n)) return null;
    let p; try { p = Object.fromEntries(fmtOf(zone).formatToParts(new Date(n)).map((x) => [x.type, x.value])); } catch { return null; }
    if (!p.year || !p.month || !p.day) return null;
    return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour === '24' ? '00' : p.hour}:${p.minute}` };
  }
  function whenOf(ms, { zone = 'UTC', now = null } = {}) {
    const z = validZone(zone) || 'UTC', p = partsOf(ms, z); if (!p) return 'an unknown time';
    const today = now != null ? partsOf(now, z) : null;
    return `${today && today.date === p.date ? '' : p.date + ' '}${p.time} ${shortName(z, Number(ms))}`;
  }
  function timeOf(ms, zone) { const z = validZone(zone) || 'UTC', p = partsOf(ms, z); return p ? `${p.time} ${shortName(z, Number(ms))}` : 'an unknown time'; }
  function dayOf(ms, zone) { const p = partsOf(ms, validZone(zone) || 'UTC'); return p ? p.date : null; }
  function zoneLabel(zone, ms = Date.now()) { const z = validZone(zone) || 'UTC', s = shortName(z, ms); return s === z ? z : `${z} (${s})`; }
  function zoneSentence({ zone } = {}, now = Date.now()) {
    const z = validZone(zone) || 'UTC', utc = shortName(z, now) === 'UTC';
    return `Times are ${utc ? 'UTC' : `the owner's clock, ${zoneLabel(z, now)}`}; today there is ${dayOf(now, z)} (no date = today).`;
  }
  return { whenOf, timeOf, zoneOf, validZone, shortName, dayOf, zoneLabel, zoneSentence };
})();
const RealFormat = Intl.DateTimeFormat;
/** how many formatters `fn` makes */
function made(fn) {
  let n = 0; const counted = function (...a) { n++; return new RealFormat(...a); };
  Intl.DateTimeFormat = Object.assign(counted, { supportedLocalesOf: RealFormat.supportedLocalesOf });
  try { fn(); } finally { Intl.DateTimeFormat = RealFormat; }
  return n;
}
/** the instants at which a zone's clock changes, 2024 to 2027, to the millisecond */
function changesOf(zone) {
  const f = new RealFormat('en-US', { timeZone: zone, timeZoneName: 'longOffset' }), at = (ms) => f.formatToParts(new Date(ms)).find((p) => p.type === 'timeZoneName').value, out = [];
  for (let a = Date.UTC(2024, 0, 1), b = a + 7 * DAY; b < Date.UTC(2028, 0, 1); a = b, b += 7 * DAY) {
    if (at(a) === at(b)) continue;
    let lo = a, hi = b; const was = at(a); while (hi - lo > 1) { const mid = Math.floor((lo + hi) / 2); if (at(mid) === was) lo = mid; else hi = mid; }
    out.push(hi);
  }
  return out;
}
const ZONES = ['America/Los_Angeles', 'America/New_York', 'Europe/London', 'Asia/Shanghai', 'Asia/Kolkata', 'UTC', 'Australia/Lord_Howe', 'Pacific/Apia', 'America/Sao_Paulo', 'America/St_Johns', 'Pacific/Auckland', 'America/Santiago', 'Etc/GMT+8', ':America/New_York', ' us/pacific ', 'PST8PDT', 'GMT'];
const NO_ZONE = ['No/Such_Zone', '', null, undefined, 5, 'x'.repeat(65), 'a zone', '+08:00'];
const NOT_A_TIME = [NaN, Infinity, null, undefined, 'abc', '1766650000000', 0, -1, 8.64e15, 8.64e15 + 1];
{
  const words = (W, z, ms) => [W.whenOf(ms, { zone: z }), W.whenOf(ms, { zone: z, now: Number(ms) + 3600e3 }), W.timeOf(ms, z), W.dayOf(ms, z), W.shortName(z, ms ?? 0), W.zoneLabel(z, ms ?? 0), W.zoneSentence({ zone: z }, ms ?? 0)];
  const wrong = [], instants = new Set(); let changes = 0, n = 0;
  const beside = (z, ms) => { n++; instants.add(ms); const a = words(OLD, z, ms), b = words(WW, z, ms); if (!same(a, b)) wrong.push({ z, ms, old: a, now: b }); };
  const all = ZONES.flatMap((z) => { const c = changesOf(z.trim().replace(/^:/, '')); changes += c.length; return [...c.flatMap((t) => [t - 1800e3, t - 1, t, t + 1800e3]), ...[0, 1, 2, 3].map((k) => Date.UTC(2026, 3 * k, 25, 7, 16))].map((t) => [z, t]); });
  for (const [z, t] of all) beside(z, t);                                                    // a zone at a time…
  for (const t of [...instants].filter((_, k) => k % 30 === 0)) for (const z of ZONES) beside(z, t);   // …and the zones in turn, each answered from what is kept
  for (const z of [...ZONES, ...NO_ZONE]) for (const t of [...NOT_A_TIME, Date.UTC(2011, 11, 30, 9, 59), Date.UTC(2011, 11, 30, 10, 1)]) beside(z, t);
  ok(wrong.length === 0 && changes >= 40 && instants.size > 200, `${n} times of ${instants.size} instants in ${ZONES.length} zones and ${NO_ZONE.length} names of none, both sides of ${changes} changes of the clock: seven words each, byte for byte the old functions'`, wrong.slice(0, 3));
  const Z = [...ZONES, ...NO_ZONE], zw = [];
  for (let twice = 0; twice < 2; twice++) for (const a of Z) { if (!same(OLD.validZone(a), WW.validZone(a))) zw.push(a); for (const b of [null, 'Asia/Tokyo', 'No/Such_Zone']) for (const c of [null, 'Europe/Paris', 'nope']) { const o = OLD.zoneOf(a, { env: b, system: c }), w = WW.zoneOf(a, { env: b, system: c }); if (!same(o, w)) zw.push([a, b, c, o, w]); } }
  ok(zw.length === 0, `which zone is the instance's: the same answer and the same «refused» for ${Z.length} settings × 3 TZ × 3 system zones, asked twice (a verdict kept is the verdict given — a «no such zone» too)`, zw.slice(0, 3));

  const T = Date.UTC(2026, 11, 25, 7, 16), hundred = (W, z) => made(() => { for (let k = 0; k < 100; k++) W.whenOf(T + k * 60e3, { zone: z }); });
  for (const z of ['America/Los_Angeles', 'Asia/Shanghai', 'UTC']) WW.whenOf(T, { zone: z });
  const now = ['America/Los_Angeles', 'Asia/Shanghai', 'UTC'].map((z) => hundred(WW, z)), old = ['America/Los_Angeles', 'Asia/Shanghai', 'UTC'].map((z) => hundred(OLD, z));
  ok(same(now, [0, 0, 0]) && old.every((x) => x >= 200), `a hundred times in a zone asked before make no formatter (Los Angeles, Shanghai, UTC: ${now.join(', ')}); the old functions made ${old.join(', ')}`, { now, old });
  const many = Intl.supportedValuesOf('timeZone').slice(0, 200), off = many.filter((z) => WW.whenOf(T, { zone: z }) !== OLD.whenOf(T, { zone: z }));
  const again = made(() => { for (const z of many) WW.whenOf(T, { zone: z }); });
  ok(off.length === 0 && again >= many.length && same(words(WW, 'Europe/London', T), words(OLD, 'Europe/London', T)), `the maps are bounded: ${many.length} zones, each named as before, are not all kept (asked again they make ${again} formatters), and a zone put out is made anew with the same words`, { off, again });
}
{
  const was = process.env.TZ, setTz = (tz) => { if (tz === undefined) delete process.env.TZ; else process.env.TZ = tz; };
  const T = Date.UTC(2026, 6, 4, 18, 30), rows = [], sys = () => new RealFormat().resolvedOptions().timeZone;
  try {
    for (const tz of ['Asia/Tokyo', 'America/New_York', undefined, 'Not/AZone', 'Asia/Tokyo']) {
      setTz(tz); const first = OF.when(T), more = made(() => { for (let k = 0; k < 100; k++) OF.when(T); });
      rows.push({ tz: tz ?? null, more, zone: same(OF.zone(), OLD.zoneOf(undefined, { env: process.env.TZ, system: sys() })), words: first === OLD.whenOf(T, { zone: OLD.zoneOf(undefined, { env: process.env.TZ, system: sys() }).zone }) });
    }
  } finally { setTz(was); }
  ok(rows.every((r) => r.more === 0 && r.zone && r.words) && rows.length === 5, 'the owner\'s time: the system\'s zone is asked once and no formatter made by the next hundred; where this process\'s TZ changes the answer follows, as before', rows);
}

// ════════ §2 THE BOUND ════════
console.log('§2 what the plain list tells (PURE)');
{
  const now = Date.UTC(2026, 11, 25, 7, 16), ago = (d) => now - d * DAY;
  const task = (id, state, d, own) => ({ id, kind: 'task', state, own, runs: [{ startedAt: ago(d) - 60e3, endedAt: ['up', 'queued', 'waiting', 'awaiting-user'].includes(state) ? null : ago(d) }], createdAt: ago(d) - 60e3 });
  const goesOn = [
    { id: 'svc-up', kind: 'service', state: 'up' }, { id: 'svc-failed', kind: 'service', state: 'failed', runs: [{ endedAt: ago(30) }] }, { id: 'svc-stopped', kind: 'service', state: 'stopped', runs: [{ endedAt: ago(30) }] }, { id: 'svc-done', kind: 'service', state: 'done', runs: [{ endedAt: ago(30) }] },
    { id: 'cron', kind: 'cron', state: 'scheduled', schedule: { everyMs: 3600e3 }, nextFireAt: now + 1 }, { id: 'cron-failed', kind: 'cron', state: 'failed', schedule: { cron: '0 9 * * *' }, nextFireAt: null }, { id: 'cron-stopped', kind: 'cron', state: 'interrupted', schedule: { everyMs: 3600e3 }, nextFireAt: null },
    { id: 'once-to-come', kind: 'cron', state: 'scheduled', schedule: { at: now + DAY }, nextFireAt: now + DAY },
    task('runs', 'up', 40), task('queued', 'queued', 40), task('waits', 'waiting', 40), task('asks', 'awaiting-user', 40),
  ];
  const ended = [
    task('own-6d', 'done', 6.9, true), task('own-8d', 'done', 7.1, true), task('own-failed', 'failed', 2, true), task('other-1d', 'done', 0.9, false), task('other-2d', 'failed', 1.1, false), task('other-now', 'missed', 0.1, false),
    { id: 'once-over', kind: 'cron', state: 'done', schedule: { at: ago(0.5) }, nextFireAt: null, own: false }, { id: 'once-long-over', kind: 'cron', state: 'done', schedule: { at: ago(9) }, nextFireAt: null, own: true },
  ];
  const mixed = [...ended.slice(0, 4), ...goesOn, ...ended.slice(4)], own = (j) => j.own === true, r = M.plainList(mixed, { own, now });
  ok(same(r.jobs.map((j) => j.id), [...goesOn.map((j) => j.id), 'other-now', 'once-over', 'other-1d', 'own-failed', 'own-6d']) && same(r.rest, { ended: 3, mine: 2 }),
    `all ${goesOn.length} that run, are scheduled or are down, as they stand; behind them the ended ones, the newest first: the caller's own of 7 days, others' of one; three more counted, two of them the caller's`, { jobs: r.jobs.map((j) => j.id), rest: r.rest });
  const all = M.plainList(mixed, { own, now, all: true });
  ok(all.rest === null && same(all.jobs.map((j) => j.id).sort(), mixed.map((j) => j.id).sort()) && same(all.jobs.slice(0, goesOn.length).map((j) => j.id), goesOn.map((j) => j.id)), '--all: every one of them, in the same order, and no count', all.jobs.map((j) => j.id));
  const many = Array.from({ length: 70 }, (_, k) => task(`t${k}`, 'done', 0.01 * (70 - k), k % 2 === 0)), few = M.plainList([...many, ...goesOn], { own, now });
  ok(few.jobs.length === goesOn.length + M.LISTED.ended && M.LISTED.ended === 50 && same(few.jobs.slice(goesOn.length).map((j) => j.id), many.slice(20).reverse().map((j) => j.id)) && same(few.rest, { ended: 20, mine: 10 }), 'seventy of the last hours: the newest fifty and «20 more» — what goes on is never counted against the fifty', { n: few.jobs.length, rest: few.rest });
  ok(same(M.plainList(goesOn, { own, now }), { jobs: goesOn, rest: null }) && same(M.plainList([], {}), { jobs: [], rest: null }), 'nothing left out: no count');
  const rows = [M.restRow({ ended: 12, mine: 0 }), M.restRow({ ended: 1, mine: 1 }), M.restRow({ ended: 2140, mine: 131 }), M.restRow({ ended: 4, mine: 4 }, { inJob: true })];
  ok(same(rows.map((x) => `${x.id} [${x.kind}] ${x.state} — ${x.name}`), [
    '12 more [ended] not listed — vibespace-job list --all shows every one',
    '1 more [ended] not listed — vibespace-job list --all shows every one (1 of them is yours: --mine)',
    '2140 more [ended] not listed — vibespace-job list --all shows every one (131 of them are yours: --mine)',
    '4 more [ended] not listed — vibespace-job list --all shows every one']) && rows.every((x) => x.mine === null && !!x.rest), 'the count is one row in a job\'s own shape: how many, how to see them, how many are the caller\'s (inside a job there is no --mine of its conversation to name)', rows);
}

// ════════ §3 THE ROUTE ════════
console.log(`§3 the route over the real engine, a stand-in store of ${JOBS} jobs`);
const CWD = path.join(TMP, 'work'); fs.mkdirSync(CWD, { recursive: true });
const CID = { A: 'c0ffee00-0000-4000-8000-000000009a01', B: 'c0ffee00-0000-4000-8000-000000009b02' };
const caller = (k) => ({ conversationId: CID[k], sessionId: k, sessionCreatedAt: 1, groups: new Set() });
const ownerOf = (k) => ({ conversation: { id: CID[k] }, sessionId: k, sessionCreatedAt: 1, createdBy: 'agent', groupsSnapshot: [] });
const cmd = { argv: ['sh', '-c', 'true'], cwd: CWD }, OPEN = { view: 'all', control: 'all' };
const jm = new JobManager({ dataDir: path.join(TMP, 'jobs'), broadcast() { }, log() { }, notifyUser() { return { ok: true }; }, deliverToConversation: async () => ({ ok: true, lane: 'message', peerName: 'x' }), groupNotifyFor: () => null, notifyGlobal: () => true, peerReachable: () => true });
jm._spawn = (job, trigger) => { job.runs = job.runs || []; job.runs.push({ startedAt: Date.now(), trigger }); job.state = 'up'; };   // stubbed BEFORE init: nothing starts
fs.mkdirSync(path.join(TMP, 'jobs'), { recursive: true }); hush(() => jm.init()); for (const t of jm._timers || []) clearInterval(t);
const must = (r) => { if (!r || !r.job) throw new Error('setup create: ' + JSON.stringify(r)); return r.job; };
const make = (k, spec) => jm.jobs.get(must(hush(() => jm.create({ kind: 'task', cmd, owner: ownerOf(k), access: OPEN, ...spec }, caller(k)))).id);
const T0 = Date.now();
{
  // each kind made by the engine's own create, then copied with another id, time and end: what a store of a busy instance keeps
  const words = 'the nightly build of the made-up project, its log is under the work folder; when it ends read the last lines and say what was red — nothing else waits on it. ';
  const base = {
    task: make('A', { name: 'build', context: { payload: words.repeat(3) }, note: 'a build' }), service: make('A', { kind: 'service', name: 'preview' }),
    every: make('A', { kind: 'cron', name: 'hourly', schedule: { everyMs: 3600e3 }, action: { type: 'notify', text: words } }), once: make('A', { kind: 'cron', name: 'once', schedule: { at: T0 + 9 * DAY }, action: { type: 'notify', text: words } }),
  };
  const copyOf = (from, id, k, over) => { const j = { ...JSON.parse(JSON.stringify(from)), id, owner: ownerOf(k), ...over }; jm.jobs.set(id, j); return j; };
  const pad = (n) => String(n).padStart(8, '0'), rest = JOBS - jm.jobs.size;
  for (let n = 0; n < rest; n++) {
    const k = n % 3 === 0 ? 'A' : 'B', id = `jb-${pad(n)}`;
    if (n < 40) copyOf(base.service, id, k, { name: `preview-${n}`, state: n % 8 === 0 ? 'failed' : 'up' });
    else if (n < 60) copyOf(base.every, id, k, { name: `hourly-${n}`, state: 'scheduled', nextFireAt: T0 + n * 60e3 });
    else {
      const end = T0 - ((n - 60) / (rest - 60)) * 120 * DAY - 5e3;   // four months of them, evenly
      copyOf(base.task, id, k, { name: `build-${n}`, state: n % 11 === 0 ? 'failed' : 'done', progress: `step ${n} of the made-up work`, createdAt: end - 600e3, runs: [{ startedAt: end - 600e3, spawnedAt: end - 599e3, endedAt: end, exit: n % 11 === 0 ? 1 : 0, cause: 'exit', trigger: 'create', lastLine: words.slice(0, 120) }],
        subscribers: n % 40 === 0 ? [{ conversationId: CID.A, sessionId: 'A', ts: end }] : [], notifyLog: [1, 2, 3].map((x) => ({ ts: end + x, ok: true, lane: 'message', what: words.slice(0, 90) })) });
    }
  }
}
const tasks = new TaskGroupManager({ dataDir: path.join(TMP, 'tg'), onChange: () => { } }), activeSessions = new Map(), metaM = new Map();
for (const k of ['A', 'B']) activeSessions.set(k, { claudeSessionId: CID[k], backend: 'claude', name: k, mode: 'chat', cwd: CWD, agentToken: `vsst_${k}`, sockName: `sock-${k}`, clients: new Map(), createdAt: 1 });
const DEPS = {
  activeSessions, tasks, SessionStatusManager: { renderNotice: () => '', renderNotices: () => '' }, userTodos: { rekey: () => { }, forSession: () => [], resolveByAgent: () => null, add: () => ({}) },
  sessionStatus: { snapshot: () => ({}), get: () => null, consumeNotice: () => null, consumeNotices: () => [], pendingNotices: () => [], dropNotices: () => { }, rekey: () => { }, clear: () => null, setByUser: () => null, setByAgent: () => null, history: () => [] },
  sessionStatusKey: (s, id) => `claude:${id}`, serverSetting: () => undefined, integrationEnabled: () => true, scheduleCtxSync: () => { }, remoteCtxBaseFor: () => null, readUserState: () => ({}), getJobs: () => jm, getGroups: () => null,
  getSessionMetaStore: () => ({ readSessionMeta: (k) => metaM.get(k) || null, writeSessionMeta: (k, v) => metaM.set(k, v) }),
};
/** the routes of a module, answered in this process by an answer that keeps what is written: { code, text, writes, json: answered whole, sync: in the caller's own turn } */
function mount(mod) {
  const routes = {}, put = (v) => (p, h) => { routes[`${v} ${p}`] = h; };
  hush(() => mod.setupAgentRoutes({ app: { get: put('GET'), post: put('POST'), put() { }, patch() { }, delete() { }, use() { } }, ...DEPS }));
  return (query = {}, { token = 'vsst_A', key = 'GET /api/agent/jobs', params = {}, during = null } = {}) => new Promise((resolve) => {
    const out = { code: 200, text: '', writes: 0, json: 0, sync: true, ended: false, left: null }, done = () => { out.ended = true; resolve(out); };
    const res = { headersSent: false, setHeader() { }, on(ev, fn) { if (ev === 'close') out.left = () => { fn(); setTimeout(() => resolve(out), 30); }; }, destroy: done,
      status(c) { out.code = c; return res; }, json(o) { out.json++; out.text = JSON.stringify(o); res.headersSent = true; done(); return res; }, write(s) { out.writes++; res.headersSent = true; out.text += s; return true; }, end(s = '') { out.text += s; done(); } };
    routes[key]({ headers: { authorization: 'Bearer ' + token }, params, query, body: {} }, res);
    if (!out.ended) { out.sync = false; if (during) during(out); }
  });
}
const rowsOf = (r) => JSON.parse(r.text).jobs, idsOf = (r) => rowsOf(r).map((j) => j.id);
let sfd = -1; try { sfd = fs.openSync('/proc/thread-self/schedstat', 'r'); } catch { /* no such file: the wall stands */ }
const sbuf = Buffer.alloc(128), waited = () => { if (sfd < 0) return 0; const n = fs.readSync(sfd, sbuf, 0, 128, 0); return Number(sbuf.toString('latin1', 0, n).split(/\s+/)[1]) / 1e6; };
/** THE METER: the loop's longest stretch while `fn` runs — the gap between two beats of a setImmediate chain, less the time this thread stood ready and was not run (schedstat's second field: a machine full of other work adds that to every wall) */
async function holdOf(fn) {
  await new Promise((r) => setImmediate(r));
  let last = process.hrtime.bigint(), w = waited(), worst = 0, beats = 0, run = true;
  const look = () => { const n = process.hrtime.bigint(), w1 = waited(), g = Number(n - last) / 1e6 - (w1 - w); if (g > worst) worst = g; last = n; w = w1; }, beat = () => { look(); beats++; if (run) setImmediate(beat); };
  setImmediate(beat); const out = await fn(); look(); run = false;
  return { turn: Math.round(worst * 10) / 10, beats, out };
}
/** the least of three: a stretch the code makes is in every one of them */
const least = async (fn) => { let best = null; for (let k = 0; k < 3; k++) { const r = await holdOf(fn); if (!best || r.turn < best.turn) best = r; } return best; };
const ask = mount(AR);
{
  const own = (j) => j.owner.conversation.id === CID.A, live = [...jm.jobs.values()], over = live.filter(M.hasEnded), goes = live.filter((j) => !M.hasEnded(j));
  const r = await ask(), rows = rowsOf(r), last = rows.at(-1), ended = rows.slice(goes.length, -1);
  const shown = [...over].sort((a, b) => M.terminalAt(b) - M.terminalAt(a)).filter((j) => T0 - M.terminalAt(j) <= (own(j) ? 7 : 1) * DAY - 60e3).slice(0, 50);
  ok(r.code === 200 && live.length === JOBS && rows.length === goes.length + 51 && same(rows.slice(0, goes.length).map((j) => j.id), goes.map((j) => j.id)) && same(ended.map((j) => j.id), shown.map((j) => j.id)),
    `list: the ${goes.length} that run, are scheduled or are down, then the 50 newest ended ones of ${over.length}, each a job as ever`, { n: rows.length, goes: goes.length });
  const mineLeft = over.filter(own).length - ended.filter((j) => j.mine).length;
  ok(last.id === `${over.length - 50} more` && last.kind === 'ended' && last.name === `vibespace-job list --all shows every one (${mineLeft} of them are yours: --mine)` && same(last.rest, { ended: over.length - 50, mine: mineLeft }) && rows.filter((j) => j.rest).length === 1, `…and one last row that counts the rest: «${last.id} [${last.kind}] ${last.state} — ${last.name}»`, last);
  ok(rows.some((j) => j.kind === 'service' && j.state === 'failed') && goes.filter((j) => j.kind === 'cron').every((j) => rows.find((x) => x.id === j.id)?.when?.nextFireAt === OLD.whenOf(j.nextFireAt, { zone: OLD.zoneOf(undefined, { env: process.env.TZ, system: new RealFormat().resolvedOptions().timeZone }).zone })), 'a service that is down is there; each schedule\'s next time in the old functions\' words');
  const all = await ask({ all: '1' }), mine = await ask({ mine: '1' }), subs = await ask({ subscribed: '1' });
  ok(all.code === 200 && same([...idsOf(all)].sort(), live.map((j) => j.id).sort()) && !rowsOf(all).some((j) => j.rest), `--all: every one of the ${JOBS}, no count`, { n: idsOf(all).length });
  ok(same(idsOf(mine), live.filter(own).map((j) => j.id)) && rowsOf(mine).every((j) => j.mine === true) && same(idsOf(subs), live.filter((j) => (j.subscribers || []).some((s) => s.conversationId === CID.A)).map((j) => j.id)), `--mine (${idsOf(mine).length}) and --subscribed (${idsOf(subs).length}) keep their meaning: whole, in the store's order, no count`);
  const archived = Array.from({ length: 80 }, (_, k) => ({ ...JSON.parse(JSON.stringify(over[k])), id: `jb-0ld${String(k).padStart(5, '0')}`, name: `old-${k}`, archivedAt: T0 - 30 * DAY, archivedWhy: 'done' })), was = jm._loadArchive;
  jm._loadArchive = () => archived;
  const arch = await ask({ archived: '1' }); jm._loadArchive = was;
  ok(arch.code === 200 && JSON.parse(arch.text).archived === true && same(idsOf(arch), archived.map((j) => j.id)) && rowsOf(arch).every((j) => j.archived === true && typeof j.when.archivedAt === 'string'), '--archived keeps its meaning: every archived one, marked, no count');
  const hidden = over.filter((j) => !own(j)).at(-1), one = (ref) => ask({}, { key: 'GET /api/agent/jobs/:ref', params: { ref } }), byId = await one(hidden.id), byName = await one(hidden.name);
  ok(!idsOf(r).includes(hidden.id) && byId.code === 200 && JSON.parse(byId.text).job.id === hidden.id && JSON.parse(byName.text).job.id === hidden.id, 'a look for one job finds an ended one the list leaves out, by its id and by its name', { byId: byId.code, byName: byName.code });
  const B = await ask({}, { token: 'vsst_B' });
  ok(rowsOf(B).at(-1).rest.ended === over.length - 50 && rowsOf(B).filter((j) => j.mine).every((j) => jm.jobs.get(j.id).owner.conversation.id === CID.B), 'the other conversation\'s list has its own fifty and its own count');
  // inside a job: a grant over its conversation's jobs — the same bound, and no --mine to name
  const reader = make('A', { name: 'reader', mayRead: 'siblings' }), inJob = await ask({}, { token: jm._jobToken(reader) }), jr = rowsOf(inJob), loner = make('A', { name: 'loner' }), alone = await ask({}, { token: jm._jobToken(loner) });
  ok(jr[0].id === reader.id && jr.at(-1).id === `${over.filter(own).length - 50} more` && jr.at(-1).name === 'vibespace-job list --all shows every one' && jr.slice(1, -1).every((j) => j.readByGrant === true && jm.jobs.get(j.id).owner.conversation.id === CID.A), 'inside a job that may read its conversation\'s: itself first, the same bound over the granted ones, its count names no --mine', { first: jr[0].id, last: jr.at(-1) });
  ok(alone.sync && alone.json === 1 && same(idsOf(alone), [loner.id]), 'a short list goes out as ever: whole, in the turn it was asked in');
  for (const j of [reader, loner]) jm.jobs.delete(j.id);
}
{
  // MEASURED. «before»: a copy of the routes over copies of the two time files whose formatters are made at every time and whose list is every job in one turn: the release's work
  const wwOld = MJ.write('src/when-words.js', anchored(anchored(read('src/when-words.js'), 'return zone ? once(FMT, `${kind} ${zone}`, make) : make(); };', 'return make(); };', 'a name\'s formatter made at every time'), 'return once(ZONES, s, () => {', 'return ((map, key, make) => make())(ZONES, s, () => {', 'a zone judged at every time'), 'old-times');
  const ofOld = MJ.write('src/server/owner-facts.js', anchored(anchored(read('src/server/owner-facts.js'), "require('../when-words.js')", `require(${JSON.stringify(wwOld)})`, 'the old times'), 'if (!system || system.tz !== tz)', 'if (true)', 'the system\'s zone at every time'), 'old-times');
  const ARSRC = read('src/agent-routes.js'), oneTurn = anchored(ARSRC, 'LIST_SLICE_MS = 8', 'LIST_SLICE_MS = Infinity', 'the list in one turn');
  const askOld = mount(MJ.load('src/agent-routes.js', anchored(anchored(oneTurn, "require('./server/owner-facts.js')", `require(${JSON.stringify(ofOld)})`, 'the old times'), 'all: !!req.query.all', 'all: true', 'every job told'), 'before'));
  const askTurn = mount(MJ.load('src/agent-routes.js', oneTurn, 'one-turn'));
  await ask({ all: '1' });
  let made1 = 0, madeOld = 0; const counted = (fn, say) => () => { let r; say(made(() => { r = fn(); })); return r; };   // (a copy answers in its caller's own turn: one run is measured and counted)
  const now = await least(() => ask()), all = await least(() => ask({ all: '1' })), turn = await holdOf(counted(() => askTurn({ all: '1' }), (n) => { made1 = n; })), was = await holdOf(counted(() => askOld(), (n) => { madeOld = n; }));
  console.log(`  MEASURED over ${JOBS} made-up jobs, the loop's longest stretch: the plain list ${was.turn} ms before, ${now.turn} ms now; every job (--all) ${was.turn} ms before, ${all.turn} ms now (the new times in one turn: ${turn.turn} ms). The mark: ${MARK_MS} ms`);
  ok(made1 === 0 && madeOld >= 3 * JOBS, `the times of ${JOBS} rows make no formatter; RED, the old times in a copy: ${madeOld}`, { made1, madeOld });
  ok(now.turn * 4 < was.turn && all.turn * 4 < was.turn, `the longest stretch is under a quarter of the release's work in a copy, for the plain list (${now.turn} ms of ${was.turn}) and for every job (${all.turn} ms of ${was.turn})`, { now: now.turn, all: all.turn, was: was.turn });
  ok(all.out.writes > 3 && all.out.json === 0 && all.out.sync === false && all.beats > 3, `--all is built and sent in slices with turns between them (${all.out.writes} pieces, ${all.beats} turns)`, { writes: all.out.writes, beats: all.beats });
  ok(turn.out.json === 1 && turn.out.writes === 0 && turn.out.sync === true && was.out.json === 1 && was.out.sync === true, 'RED: without the slices (a copy) the whole list is one answer built in the caller\'s own turn');
  ok(all.out.text === turn.out.text && same(rowsOf(was.out), rowsOf(turn.out)), 'the pieces are the very bytes of the list sent whole, and every row\'s words are those the old times wrote', { all: all.out.text.length, turn: turn.out.text.length });
}
{
  // what changes while the list is built
  const list = [...jm.jobs.values()].filter((j) => j.owner.conversation.id === CID.B), gone = list.at(-1), closed = list.at(-2), access = closed.access;
  const r = await ask({ all: '1' }, { token: 'vsst_A', during() { jm.jobs.delete(gone.id); closed.access = { view: 'session', control: 'session' }; } });
  ok(!r.sync && !idsOf(r).includes(gone.id) && !idsOf(r).includes(closed.id) && idsOf(r).length === JOBS - 2, 'a job removed while the list is built, and one its owner closed to this caller meanwhile, are not told', { n: idsOf(r).length });
  closed.access = access; jm.jobs.set(gone.id, gone);
  const real = jm.snapshot.bind(jm); let told = 0;
  jm.snapshot = (...a) => { told++; return real(...a); };
  const left = await ask({ all: '1' }, { during(out) { out.left(); } });
  ok(!left.ended && left.writes === 0 && told > 0 && told < JOBS, `its caller went: nothing more is built for it (${told < JOBS ? 'the first slice alone' : told}), nothing sent`, { told, writes: left.writes });
  told = 0; jm.snapshot = (...a) => { if (++told === JOBS - 5) throw new Error('a made-up fault'); return real(...a); };
  const bad = await ask({ all: '1' }); told = JOBS - 6; const bad0 = await ask();
  jm.snapshot = real;
  ok(bad.code === 500 && bad0.code === 500 && [bad, bad0].every((x) => same(JSON.parse(x.text), { error: 'the jobs could not be read: a made-up fault' })) && bad.writes === 0, 'a row that throws, in a late slice or in the first: the list is refused by name, never half a list', { late: bad.text.slice(0, 200), first: bad0.text.slice(0, 200) });
}

// ════════ §4 THE COMMAND ════════
console.log('§4 the command prints it whole');
{
  const app = require('express')(); hush(() => AR.setupAgentRoutes({ app, ...DEPS }));
  const srv = await new Promise((r) => { const s = app.listen(0, '127.0.0.1', () => r(s)); });
  const env = { PATH: process.env.PATH || '/usr/bin:/bin', HOME: TMP, LANG: 'C.UTF-8', VIBESPACE_API: `http://127.0.0.1:${srv.address().port}`, VIBESPACE_SESSION_TOKEN: 'vsst_A', VIBESPACE_SKIP_AGENT_HOOKS: '1' };
  const cli = (...args) => new Promise((resolve) => execFile(process.execPath, [path.join(REPO, 'data/bin/vibespace-job'), ...args], { cwd: CWD, env, timeout: 60000, maxBuffer: 1 << 26 }, (e, out, err) => resolve({ code: e ? e.code : 0, lines: String(out).trimEnd().split('\n'), err: String(err) })));
  try {
    const over = [...jm.jobs.values()].filter(M.hasEnded), goes = JOBS - over.length;
    const [plain, all, mine, help, raw] = await Promise.all([cli('list'), cli('list', '--all'), cli('list', '--mine'), cli(), fetch(`${env.VIBESPACE_API}/api/agent/jobs?mine=1`, { headers: { authorization: 'Bearer vsst_A' } }).then(async (r) => ({ type: r.headers.get('content-type'), n: (await r.json()).jobs.length }))]);
    ok(plain.code === 0 && plain.lines.length === goes + 51 && new RegExp(`^${over.length - 50} more \\[ended\\] not listed — vibespace-job list --all shows every one \\(\\d+ of them are yours: --mine\\)$`).test(plain.lines.at(-1)), `vibespace-job list: ${plain.lines.length} lines, the last «${plain.lines.at(-1)}»`, { code: plain.code, err: plain.err.slice(0, 200), last: plain.lines.at(-1) });
    ok(all.code === 0 && all.lines.length === JOBS && !all.lines.some((l) => / not listed — /.test(l)) && same(raw, { type: 'application/json; charset=utf-8', n: mine.lines.length }), `list --all: ${JOBS} lines out of the pieces; the answer's type as ever`, { n: all.lines.length, raw });
    ok(mine.code === 0 && mine.lines.every((l) => l.includes(' ★mine')) && !mine.lines.some((l) => / not listed — /.test(l)), 'list --mine: the caller\'s own, whole');
    const CLI = read('data/bin/vibespace-job'), at = CLI.indexOf("case 'list': {"), branch = CLI.slice(at, CLI.indexOf("case 'show': {", at));
    ok(at > 0 && branch.length > 200 && !/\.rest\b|not listed|\bmore\b/.test(branch) && branch.includes("flags.all ? '?all=1'"), 'a command of any age prints the count: its list branch knows no such row (each is printed by one template), and --all asked for every one before this too');
    const usage = help.lines.join('\n') + help.err;
    ok(/list \[--mine\|--subscribed\|--archived\|--all\]/.test(usage) && /yours of the last 7 days and others' of\s+the last day, 50 at the most/.test(usage) && /--all shows every one/.test(usage), 'the command\'s help says what the list tells and how to see the rest');
    const manual = read('docs/agent/background-work-manual.md');
    ok(/`vibespace-job list \[--mine\|--subscribed\|--archived\|--all\]`/.test(manual) && /50 at the most/.test(manual), 'the manual (vibespace-docs jobs) says it too');
  } finally { srv.closeAllConnections?.(); srv.close(); }
}

for (const x of copiesCensus(MJ.files, MJ.dir, REPO, { minCopies: 4, label: 'B-9a2a ' })) ok(x.pass === true, x.name, x.pass ? undefined : x.detail);
report();
