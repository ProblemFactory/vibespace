#!/usr/bin/env node
// test-jobs-start-reads — row B-1ec1 slice E (主开发 r15147, r15165), lane bl-jobs: THE JOBS ENGINE's START READS NOTHING OF THE DATA FOLDER ON THE
// LOOP. The hub calls start() (src/server/jobs-wiring.js): the lock, jobs.json, the live runs' records, job-notifications.json and the archive are
// gathered off the loop, one file at a time, then ONE act loads, adopts and replays over them. init() is the suites' form of the same act.
// In process: the real engine over scratch data folders, a store writer that lands a file when the scene says so, and the runtime's own file
// calls watched — every asynchronous one can be held by the scene, every synchronous one under the data folder is counted. No child, no server.
//   ① THE ORDER OF THE START's READS, one at a time; EACH ONE HELD IN TURN: the loop turns, a press gets its sentence, nothing is written over
//      the engine's files, and at its answer the engine stands as init() leaves it (the same jobs, notices and archive)
//   ② NO SYNCHRONOUS FILE CALL under the data folder in the whole start (CONTROL: init() makes them; REDs: each of three reads put back)
//   ③ THE RECORDS ARE READ ONLY AFTER THE LOCK LANDED (RED: read at once) · ④ past the bound the engine holds, and starts at the landing
//   ⑤ THE LOCK IS READ BACK: another live VibeSpace's words in it ⇒ read-only (RED: two engines) · gone ⇒ written once more, then held
//   ⑥ AN EXIT IN THE WINDOW: our lock goes (REDs: left behind, twice), another's stays (RED: removed), torn bytes stay where they were
//   ⑦ A RUN THAT ENDS WHILE THE START READS is judged by the record of its end, never by an earlier look (RED: its exit record read first)
//   ⑧ torn and failed files: the same engine as init() leaves, their bytes set aside off the loop
//   ⑨ a read that does not answer: said once by its name, waited for, never asked twice · ⑩ what arrives meanwhile joins the file's own, once
//   ⑪ over the hub's own store writer (its thread) · ⑫ the hub and both lifts go by start() (that nothing under src/ calls init(): test-store-write-census)
// Run: node scripts/test-jobs-start-reads.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const D = scratch('jobs-start-reads'); fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
process.on('exit', () => { try { fs.rmSync(D, { recursive: true, force: true }); } catch { } });
const keepAlive = setInterval(() => { }, 60000);   // the engine's own bounds are unref'd timers: this handle keeps the suite turning while one is awaited
process.on('exit', () => clearInterval(keepAlive));

// ── the runtime's file calls, watched ──
const REAL = {};   // the synchronous calls as they were: the scenes' own files go by these
const WATCH = { root: null, hold: null, ev: [], sync: [], n: 0, live: 0, most: 0, atAct: null };   // most: the reads out at once; atAct: that count when the act began
const under = (p) => typeof p === 'string' && !!WATCH.root && (p === WATCH.root || p.startsWith(WATCH.root + path.sep));
const ID = { gone: 'jb-e1a00001', runs: 'jb-e1a00002', lost: 'jb-e1a00003', done: 'jb-e1a00004', old: 'jb-e1a00005' };
const NAME = new Map(Object.entries(ID).map(([k, v]) => [v, k]));
/** a path as the legs name it: `gone/exit.json` for that job's run folder, else its name under the data folder */
const short = (p) => (path.relative(WATCH.root, p) || '.').split(path.sep).join('/').replace(/^job-logs\/(jb-[0-9a-f]+)\/\d+\//, (_, id) => `${NAME.get(id) || id}/`);
for (const k of Object.keys(fs)) {
  if (!/Sync$/.test(k) || typeof fs[k] !== 'function') continue;
  const real = REAL[k] = fs[k];
  fs[k] = Object.assign(function (p, ...r) { if (under(p)) WATCH.sync.push(`${k} ${short(p)}`); return real.call(this, p, ...r); }, real);
}
const READS = new Set(['readFile', 'open', 'readdir']);
for (const op of ['readFile', 'open', 'readdir', 'rename', 'copyFile', 'writeFile', 'unlink', 'rm']) {
  const real = fs.promises[op];
  fs.promises[op] = async function (p, ...r) {
    if (!under(p)) return real.call(this, p, ...r);
    const label = `${READS.has(op) ? 'read' : op} ${short(p)}`, W = WATCH, h = W.hold ? W.hold(label, READS.has(op) ? W.n : -1) : null;
    W.ev.push(label); if (READS.has(op)) { W.n++; W.live++; W.most = Math.max(W.most, W.live); }
    try { if (h) await h; return await real.call(this, p, ...r); } finally { if (READS.has(op)) W.live--; }
  };
}
const watch = (dir, hold = null) => Object.assign(WATCH, { root: dir, hold, ev: [], sync: [], n: 0, live: 0, most: 0, atAct: null });
/** one asynchronous call held until the scene lets it go: `pick(label, n)` names it (n: the how-manieth read, from nought) */
const holdOn = (pick) => { let r; const p = new Promise((x) => { r = x; }); const h = { hit: false, label: null, release: () => r(), hold: (label, n) => { if (h.hit || !pick(label, n)) return null; h.hit = true; h.label = label; return p; } }; return h; };

const { JobManager } = require(path.join(ROOT, 'src/jobs.js'));
const PI = require(path.join(ROOT, 'src/proc-identity.js'));
const F = 'src/jobs.js', JSRC = REAL.readFileSync(path.join(ROOT, F), 'utf-8'), MJ = mutantCopies('jobs-start-reads', ROOT);
const copy = (why, ...edits) => MJ.load(F, edits.reduce((t, [a, b]) => anchored(t, a, b, why), JSRC));
const waitFact = async (fn, ms = 5000) => { const t0 = Date.now(); for (;;) { if (fn()) return true; if (Date.now() - t0 > ms) return false; await new Promise((r) => setTimeout(r, 2)); } };
const turns = async (n) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); return n; };
const SEC = []; let tS = Date.now(); const T = (name) => { SEC.push([name, Date.now() - tS]); tS = Date.now(); };

// ── a data folder as a stopped hub leaves it ──
const T0 = Date.now(), H = 3600e3, RUN0 = T0 - H, ACC = { view: 'all', control: 'all' };
const PID = { gone: 4100001, runs: 4100002, lost: 4100003, dead: 4100009 };   // made-up numbers: whether one still runs is the scene's own word (ALIVE), never the machine's
const ALIVE = new Set();
const rec = (id, state, run = {}, extra = {}) => ({ id, kind: 'task', name: 'made-up ' + id.slice(-2), note: '', state, desiredUp: true, owner: {}, access: ACC, interaction: { pending: null, answers: [] }, runs: [{ startedAt: RUN0, spawnedAt: RUN0, trigger: 'manual', ...run }], createdAt: RUN0, ...extra });
const ended = { endedAt: T0 - H / 2, exit: 0, cause: 'ok', lastLine: 'done' };
let worlds = 0;
const put = (dir, name, v) => { const f = path.join(dir, name); REAL.mkdirSync(path.dirname(f), { recursive: true }); REAL.writeFileSync(f, typeof v === 'string' ? v : JSON.stringify(v)); return f; };
const runDir = (k) => path.join('job-logs', ID[k], String(RUN0));
const stampOf = (k) => ({ pid: PID[k], starttime: 1000 + PID[k], bootId: 'made-up-boot', startedAt: RUN0 });
/** `gone` ended while no hub ran (its exit record says 0), `runs` still runs, `lost` ended with its machine (no exit record), `done` ended long ago;
 *  the notices name `done` and `old`, which only the archive holds; the lock is a dead engine's */
const world = (over = {}) => {
  const dir = path.join(D, 'w' + (++worlds)); REAL.mkdirSync(dir, { recursive: true });
  ALIVE.clear(); ALIVE.add(PID.runs);
  const files = {
    'jobs.lock': { pid: PID.dead, starttime: 1, at: T0 - H },
    'jobs.json': [rec(ID.gone, 'up'), rec(ID.runs, 'up'), rec(ID.lost, 'up'), rec(ID.done, 'done', ended)],
    'job-notifications.json': { 'conv-e1': [{ jobId: ID.done, jobName: 'made-up 04', text: 'it finished', ts: T0 - H / 2, urgency: 'low' }, { jobId: ID.old, jobName: 'made-up 05', text: 'it finished long ago', ts: T0 - H / 2, urgency: 'low' }] },
    'jobs-archive.json': [rec(ID.old, 'done', ended, { archivedAt: T0 - H / 3 })],
    [`${runDir('gone')}/exit.json`]: { code: 0, endedAt: T0 - H / 4, scopeEmpty: true },
    [`${runDir('gone')}/current.log`]: 'first\nthe last words\n',
    [`${runDir('old')}/current.log`]: 'done\n',
  };
  for (const k of ['gone', 'runs', 'lost']) files[`${runDir(k)}/pid.json`] = stampOf(k);
  for (const [f, v] of Object.entries({ ...files, ...over })) { if (v === null) continue; if (v === 'FOLDER') REAL.mkdirSync(path.join(dir, f), { recursive: true }); else put(dir, f, v); }
  return dir;
};

/** THE STORE WRITER's STAND-IN: a file handed to it lands a turn later, unless the scene holds it (`held`, by name) — then at letGo(name). Its files
 *  go by the calls as they were (its thread's own, in the hub): none of them is counted as the engine's */
const standWriter = ({ held = [], onLand = null, graceMs = 60000 } = {}) => {
  const W = { graceMs, handed: [], owed: new Map(), steps: new Map(), waits: new Set(), removals: [], held: new Set(held) };
  const base = (f) => path.basename(f);
  const settle = () => { for (const w of [...W.waits]) w(); for (const x of W.removals) if (!x.done && !x.after.some((f) => W.owed.has(f))) { x.done = true; let v; try { REAL.unlinkSync(x.file); v = { removed: true, why: null }; } catch (e) { v = { removed: false, why: e.code === 'ENOENT' ? 'absent' : e.code }; } x.resolve(v); } };
  const land = (f) => {
    const o = W.owed.get(f); if (!o || W.held.has(base(f))) return false;
    REAL.mkdirSync(path.dirname(f), { recursive: true }); REAL.writeFileSync(f, o.produce()); W.owed.delete(f); if (under(f)) WATCH.ev.push('landed ' + base(f));
    if (onLand) onLand(base(f), f);
    if (o.onWritten) o.onWritten(true, null);
    const st = W.steps.get(f) || []; W.steps.delete(f); for (const s of st) s();
    settle(); return true;
  };
  W.dirty = (f, o) => { W.handed.push(base(f)); W.owed.set(f, o); setImmediate(() => land(f)); };
  W.letGo = (name) => { W.held.delete(name); for (const f of [...W.owed.keys()]) if (base(f) === name) land(f); };
  W.pending = (f) => W.owed.has(f);
  W.whyNotDurable = () => null;
  W.whenDurable = (files, { timeoutMs = 20000 } = {}, answer = null) => new Promise((resolve) => {
    const end = (v) => { if (!W.waits.delete(look)) return; clearTimeout(t); if (answer) answer(v); resolve(v); };
    const look = () => { if (!files.some((f) => W.owed.has(f))) end(true); }, t = setTimeout(() => end(false), timeoutMs);
    W.waits.add(look); look();
  });
  W.durable = (f, o) => W.whenDurable([f], o);
  W.afterLanding = (f, step) => { if (!W.owed.has(f)) return Promise.resolve({ landed: true, value: step() }); return new Promise((r) => { if (!W.steps.has(f)) W.steps.set(f, []); W.steps.get(f).push(() => r({ landed: true, value: step() })); }); };
  W.forget = (f) => { W.owed.delete(f); settle(); };
  W.removeAfter = (file, { after = [] } = {}) => new Promise((resolve) => { W.removals.push({ file, name: base(file), after, resolve, done: false }); settle(); });
  W.flushSync = (files) => ({ written: files.filter((f) => land(f)), left: files.filter((f) => W.owed.has(f)).map((file) => ({ file, name: base(file), why: 'held by the scene' })) });
  W.exitStartedAt = () => null;
  return W;
};
const engines = [];
/** the engine as the hub makes it (readsLater), not started. Whether a wrapper runs is the scene's word; what a gone wrapper left is no part of this
 *  suite (its reap walks the machine's processes); its act is marked in the calls' own list */
const engineOf = (Mod, dir, { W = standWriter(), deps = {} } = {}) => {
  const said = [], frames = [], J = new Mod.JobManager({ dataDir: dir, readsLater: true, broadcast: (t, m) => frames.push([t, m || {}]), notifyUser: () => ({ ok: true }), log: (...a) => said.push(a.join(' ')), archivePolicy: () => ({ doneAfterHours: 24 * 365, failedAfterDays: 365 }), memoryRungs: [], ...(W ? { writer: W } : {}), ...deps });
  J._verifyAlive = (s) => !!s && ALIVE.has(s.pid); J._noProcfs = false; J._reapScope = async () => { };
  const act = J._startAct.bind(J); J._startAct = (o) => { WATCH.ev.push('ACT'); if (WATCH.atAct === null) WATCH.atAct = WATCH.most; return act(o); };
  const S = { J, W, dir, said, frames }; engines.push(S); return S;
};
const quiet = (J) => { for (const t of J._timers || []) clearInterval(t); J._timers = []; };
const close = (S) => { WATCH.root = null; WATCH.hold = null; quiet(S.J); try { S.J.shutdown(); } catch (e) { S.said.push('shutdown threw: ' + e.message); } };
/** what a person and an agent can tell of an engine: its jobs with their last run's end, the waiting notices, the archive, its holds */
const picture = (J) => JSON.stringify({
  ready: J.ready, readOnly: J.readOnly, held: J.heldReason(), failed: J.initError || null, store: (J._unread.store || {}).code || null, archiveHeld: (J._unread.archive || {}).code || null, notices: (J._notifsUnread || {}).code || null,
  jobs: [...J.jobs.values()].map((j) => { const r = j.runs && j.runs[j.runs.length - 1]; return [j.id, j.state, j.note || '', r ? [r.exit === undefined ? null : r.exit, r.cause || null, !!r.endedAt, r.lastLine == null ? null : r.lastLine] : null]; }).sort((a, b) => (a[0] < b[0] ? -1 : 1)),
  waiting: [...J.pendingNotifs].map(([c, l]) => [c, l.map((n) => [n.jobId, n.text])]), archive: J.archive ? J.archive.map((r) => r.id) : null,
});
const settled = (J) => waitFact(() => { const g = J.jobs.get(ID.gone), r = g && g.runs[g.runs.length - 1]; return (!r || !r.endedAt || r.lastLine != null || !!r.lastLineNot) && (!J.ready || !!J.archive || !!J._unread.archive); });
/** init() over the same folder: the engine every start is compared with, and the calls it makes on the loop */
const byInit = async (over, deps) => { const S = engineOf({ JobManager }, world(over), { deps }); watch(S.dir); S.J.init(); const sync = WATCH.sync.slice(); quiet(S.J); await settled(S.J); const p = picture(S.J); close(S); return { p, sync, dir: S.dir }; };
/** start() over a folder, to its end → its picture, its calls */
const byStart = async (Mod, over, { W, deps, hold } = {}) => { const S = engineOf(Mod, world(over), { W, deps }); watch(S.dir, hold); await S.J.start(); quiet(S.J); await settled(S.J); S.p = picture(S.J); S.ev = WATCH.ev.slice(); S.sync = WATCH.sync.slice(); S.most = WATCH.atAct; return S; };
const asides = (dir) => REAL.readdirSync(dir).filter((f) => f.includes('.corrupt-')).map((f) => f.replace(/\.corrupt-\d+$/, '')).sort();
const press = (J) => J.create({ kind: 'task', name: 'made-up press', cmd: { argv: ['/bin/true'], cwd: D }, owner: {} }, { isUser: true });
const count = (list, x) => list.filter((e) => e === x).length;

const END = (k) => ['exit.json', 'pressure.json', 'bound.json', 'stopping.json', 'current.log'].map((f) => `read ${k}/${f}`);
const ORDER = ['read jobs.lock', 'landed jobs.lock', 'read jobs.lock', 'read jobs.json', 'read gone/pid.json', ...END('gone'), 'read runs/pid.json', 'read lost/pid.json', ...END('lost'), 'read job-notifications.json', 'read jobs-archive.json', 'ACT'];
const twin = await byInit();
let base;
{
  console.log('① the start\'s reads: their order, and each held in turn');
  const S = base = await byStart({ JobManager }); close(S);
  const upToAct = S.ev.slice(0, S.ev.indexOf('ACT') + 1);
  ok(JSON.stringify(upToAct) === JSON.stringify(ORDER) && S.most === 1, `① THE START READS IN THE ACT's ORDER, one file at a time: the lock, its landing, the lock again, jobs.json, each live run's process record and — only for one whose wrapper is gone — the records of its end, the notices, the archive, then ONE act (${ORDER.length} steps, the most at once ${S.most})`, { upToAct, most: S.most });
  const pic = JSON.parse(S.p), of = (k) => pic.jobs.find((j) => j[0] === ID[k]);
  ok(pic.ready === true && pic.readOnly === false && pic.held === null && of('gone')[1] === 'done' && of('gone')[3][3] === 'the last words' && of('runs')[1] === 'up' && of('lost')[1] === 'interrupted' && pic.waiting.length === 1 && pic.waiting[0][1].length === 2, '① FORMED: the run that ended meanwhile is done with its last line, the one that runs is adopted, the one with no exit record is interrupted, both notices wait', S.p);
  ok(S.p === twin.p, '① THE ENGINE IS AS init() LEAVES IT: the same jobs and ends, the same notices, the same archive, no hold', { start: S.p, init: twin.p });
  ok(S.frames.filter(([t, m]) => t === 'jobs-updated' && m.reread === 'store').length === 1, '① the pages are told once, at the end of the start: one that asked while it read was told «not read yet»');
  const bad = [], heldAt = [], reads = ORDER.filter((x) => x.startsWith('read '));
  for (let k = 0; k < reads.length; k++) {
    const h = holdOn((label, n) => n === k), R = engineOf({ JobManager }, world());
    watch(R.dir, h.hold);
    const up = R.J.start(); const hit = await waitFact(() => h.hit); await turns(20);
    const said = press(R.J), during = { hit, label: h.label, ready: R.J.ready, reason: R.J.heldReason(), press: said.error || null, wrote: R.W.handed.filter((f) => f !== 'jobs.lock'), grant: R.J.wakeGrantOf(ID.gone), jobs: R.J.jobs.size };
    heldAt.push(h.label); h.release(); await up; quiet(R.J); await settled(R.J);
    const p = picture(R.J), sync = WATCH.sync.slice(); close(R);
    if (!(hit && during.label === reads[k] && !during.ready && during.reason === 'its records are not read yet' && during.press === 'jobs engine not ready — retry shortly' && !during.wrote.length && during.grant.notRead === true && during.jobs === 0 && p === twin.p && !sync.length)) bad.push({ k, ...during, same: p === twin.p, sync });
  }
  ok(!bad.length && heldAt.length === 18, `① EACH OF THE ${reads.length} READS HELD IN TURN: the loop turns, a press is told the engine is not ready and a wake's grant is «not read», nothing is handed to the writer but the lock, and at the read's answer the engine is as init() leaves it`, bad);
  T('①');
}
{
  console.log('② no synchronous file call under the data folder');
  ok(base.sync.length === 0, '② THE WHOLE START MAKES NO SYNCHRONOUS FILE CALL under the data folder', base.sync);
  const must = ['readFileSync jobs.lock', 'readFileSync jobs.json', 'readFileSync gone/pid.json', 'readFileSync gone/exit.json', 'readFileSync job-notifications.json', 'readFileSync jobs-archive.json'];
  ok(must.every((x) => twin.sync.includes(x)), '② CONTROL: init() over the same folder makes them, and the watch sees each of the six', twin.sync);
  const reds = [
    ['the records\' read', 'readFileSync jobs.json', ["    if (got) { this._loadAnswer(got.store.a, got.store.pre); return; }\n", '\n']],
    ['the notices\' read', 'readFileSync job-notifications.json', ["    if (got) { this._notifsAnswer(got.notifs); return; }\n", '\n']],
    ['the runs\' records', 'readFileSync gone/exit.json', ['      this._ctlPre = m;\n', '\n']],
  ];
  for (const [what, call, edit] of reds) {
    const R = await byStart(copy(`② ${what}`, edit)); close(R);
    ok(R.sync.includes(call), `② RED (${what} put back on the loop, in a copy): the watch names it — ${call}`, R.sync);
  }
  T('②');
}
{
  console.log('③ the records only after the lock landed · ④ past the bound');
  const landing = async (Mod) => {
    const W = standWriter({ held: ['jobs.lock'] }), R = engineOf(Mod, world(), { W }); watch(R.dir);
    const up = R.J.start(); await waitFact(() => W.owed.size > 0); await waitFact(() => R.J.ready, 150);   // the red ends this wait by its fact; the engine waits it out
    const during = { reads: WATCH.ev.filter((x) => x.startsWith('read ')), ready: R.J.ready };
    W.letGo('jobs.lock'); await up; quiet(R.J); await settled(R.J);
    const out = { during, ev: WATCH.ev.slice(), p: picture(R.J), sync: WATCH.sync.slice() }; close(R); return out;
  };
  const a = await landing({ JobManager });
  ok(JSON.stringify(a.during.reads) === JSON.stringify(['read jobs.lock']) && !a.during.ready && a.ev.indexOf('landed jobs.lock') < a.ev.indexOf('read jobs.json') && a.p === twin.p && !a.sync.length, '③ WHILE THE LOCK\'s WRITE IS OUT NOTHING ELSE IS READ; at its landing the start goes on and ends as init() ends', a);
  const r = await landing(copy('③ the landing not awaited', ['      const on = await this._lockLanded();\n', '      const on = { ok: true }; return true;\n']));
  ok(r.during.reads.includes('read jobs.json') && r.during.ready === true, '③ RED (the landing not awaited, in a copy): the records are read and the engine runs with no lock on disk', r.during);
  const W = standWriter({ held: ['jobs.lock'], graceMs: 240 }), B = engineOf({ JobManager }, world(), { W }); watch(B.dir);
  await B.J.start();
  const held = { words: B.J.lockHeldWords() || '', reason: B.J.heldReason(), ready: B.J.ready, readOnly: B.J.readOnly, press: press(B.J).error || '', reads: WATCH.ev.filter((x) => x.startsWith('read ')).length };
  ok(/is not on disk yet \(its write was still held by the storage at the bound \(0\.1 s\)\)/.test(held.words) && held.reason === 'its lock is not on disk yet' && !held.ready && held.readOnly && held.press === held.words && held.reads === 1, '④ PAST ITS BOUND the engine holds by name — read-only, nothing loaded, the press told so — and nothing but the lock was read', held);
  W.letGo('jobs.lock'); await waitFact(() => B.J.ready); quiet(B.J); await settled(B.J);
  const after = { p: picture(B.J), sync: WATCH.sync.slice(), handed: count(W.handed, 'jobs.lock') }; close(B);
  ok(after.p === twin.p && !after.sync.length && after.handed === 1, '④ at the landing it starts by itself, off the loop, its lock written once: the engine init() leaves', after);
  T('③④');
}
const OTHER = { pid: process.ppid, starttime: PI.starttimeOf(process.ppid), at: T0 };   // a live process that is not this one: the suite's own parent
const lockPid = (dir) => { try { return JSON.parse(REAL.readFileSync(path.join(dir, 'jobs.lock'), 'utf-8')).pid; } catch { return null; } };
{
  console.log('⑤ the lock read back');
  ok(!!OTHER.starttime && OTHER.pid !== process.pid, '⑤ FORMED: the other VibeSpace is a live process with a start of its own');
  const together = async (Mod) => {
    const W = standWriter({ onLand: (name, f) => { if (name === 'jobs.lock') REAL.writeFileSync(f, JSON.stringify(OTHER)); } }), R = engineOf(Mod, world(), { W }); watch(R.dir);
    await R.J.start(); quiet(R.J);
    const g = R.J.jobs.get(ID.gone), out = { readOnly: R.J.readOnly, ready: R.J.ready, jobs: R.J.jobs.size, gone: g && g.state, press: press(R.J).error || null, said: R.said.filter((l) => /read back after its landing names another live VibeSpace/.test(l)).length, sync: WATCH.sync.slice() };
    close(R); await turns(5); out.lock = lockPid(R.dir); out.removals = W.removals.filter((x) => x.name === 'jobs.lock').length; out.handed = W.handed.filter((f) => f !== 'jobs.lock'); return out;
  };
  const a = await together({ JobManager });
  ok(a.readOnly === true && a.ready === true && a.jobs === 4 && a.gone === 'up' && a.press === 'jobs engine not ready — retry shortly' && a.said === 1 && !a.sync.length && !a.handed.length, '⑤ TWO THAT START TOGETHER: the lock read back names the other live one — this engine is read-only, says so once, adopts and judges nothing', a);
  ok(a.lock === OTHER.pid && a.removals === 0, '⑤ …and at its end the other one\'s lock stays', a);
  const r = await together(copy('⑤ no look back', ['      if (!on.ok) return { state: \'landing\', why: on.why, mine: lock.mine };\n', '      return on.ok ? true : { state: \'landing\', why: on.why, mine: lock.mine };\n']));
  ok(r.readOnly === false && r.gone !== 'up', '⑤ RED (no look back, in a copy): it runs and judges the runs beside the other engine — two on one jobs.json', r);
  let left = 1; const W1 = standWriter({ onLand: (name, f) => { if (name === 'jobs.lock' && left-- > 0) REAL.unlinkSync(f); } }), O = engineOf({ JobManager }, world(), { W: W1 }); watch(O.dir);
  await O.J.start(); quiet(O.J); await settled(O.J);
  const once = { p: picture(O.J), handed: count(W1.handed, 'jobs.lock') }; close(O);
  ok(once.p === twin.p && once.handed === 2, '⑤ GONE WHEN READ BACK: written once more, and the start goes on', once);
  const W2 = standWriter({ onLand: (name, f) => { if (name === 'jobs.lock') REAL.unlinkSync(f); } }), N = engineOf({ JobManager }, world(), { W: W2 }); watch(N.dir);
  await N.J.start();
  const kept = { words: N.J.lockHeldWords() || '', ready: N.J.ready, jobs: N.J.jobs.size, handed: count(W2.handed, 'jobs.lock') }; close(N);
  ok(/could not be read \(ENOTKEPT\)/.test(kept.words) && !kept.ready && kept.jobs === 0 && kept.handed === 2, '⑤ GONE TWICE: the engine holds as for a lock that did not read — two writes, never a third', kept);
  T('⑤');
}
{
  console.log('⑥ an exit in the window');
  const NOT_OURS = ["    if (!this._lockOurs) return;", '    if (false) return;'], OLD_FACT = ["    if (!this._lockOurs) return;", '    if (this._unread.store && this._unread.store.early) return;'];
  /** the engine stopped while `label` is held, then the read let go: what stands of the lock, what was written */
  const stopAt = async (Mod, pick, { over = {}, W = standWriter(), late = null } = {}) => {
    const h = holdOn(pick), R = engineOf(Mod, world(over), { W }); watch(R.dir, h.hold);
    const up = R.J.start(); const hit = await waitFact(() => (late ? W.owed.size > 0 : h.hit));
    R.J.shutdown(); if (late) late(W); await turns(5);
    const lock = lockPid(R.dir); h.release(); await up; await turns(5);
    const out = { hit, label: h.label, lock, after: lockPid(R.dir), jobs: R.J.jobs.size, ready: R.J.ready, act: WATCH.ev.includes('ACT'), wrote: W.handed.filter((f) => f !== 'jobs.lock'), torn: asides(R.dir), live: REAL.existsSync(path.join(R.dir, 'jobs.json')), said: R.said };
    WATCH.root = null; return out;
  };
  const theirs = { 'jobs.lock': OTHER }, isLock = (l, n) => n === 0, isStore = (l) => l === 'read jobs.json';
  const a = await stopAt({ JobManager }, isLock, { over: theirs });
  ok(a.hit && a.lock === OTHER.pid && a.after === OTHER.pid && !a.act && a.jobs === 0 && !a.wrote.length, '⑥ STOPPED BEFORE IT TOOK THE LOCK: another\'s lock stays, nothing is loaded or written', a);
  const ar = await stopAt(copy('⑥ the lock taken for ours', NOT_OURS), isLock, { over: theirs });
  ok(ar.lock === null, '⑥ RED (the lock\'s own fact not asked, in a copy): the other engine\'s lock is removed', ar);
  const b = await stopAt({ JobManager }, isStore);
  ok(b.hit && b.lock === null && b.after === null && !b.act && b.jobs === 0 && !b.wrote.length && b.live, '⑥ STOPPED WHILE THE RECORDS ARE READ: our lock is taken away with us, the late answer loads nothing, jobs.json stands', b);
  const br = await stopAt(copy('⑥ the older fact', OLD_FACT), isStore);
  ok(br.lock === process.pid, '⑥ RED (the lock\'s fact taken from the records\' hold, in a copy): our lock is left behind', br);
  const lateLand = () => ({ W: standWriter({ held: ['jobs.lock'] }), late: (W) => W.letGo('jobs.lock') });
  const c = await stopAt({ JobManager }, () => false, lateLand());
  ok(c.hit && c.after === null && !c.act, '⑥ STOPPED WHILE THE LOCK\'s OWN WRITE IS OUT: it is removed after that landing', c);
  const cr = await stopAt(copy('⑥ the removal does not wait', [' after.push(this.lockFile);', ' after.push();']), () => false, lateLand());
  ok(cr.after === process.pid, '⑥ RED (the removal does not wait for the lock\'s own write, in a copy): the write lands after it and the lock stays', cr);
  const d = await stopAt({ JobManager }, (l) => l === 'read job-logs', { over: { 'jobs.json': '{ torn' } });
  ok(d.hit && d.live && !d.torn.length && d.after === null, '⑥ STOPPED BEFORE TORN BYTES ARE SET ASIDE: they stay where they are for the next start', d);
  const e = await stopAt({ JobManager }, (l) => l === 'read job-notifications.json', { over: { 'jobs.json': '{ torn' } });
  ok(e.hit && !e.live && e.torn.join() === 'jobs.json' && e.said.some((l) => /its torn bytes were set aside as jobs\.json\.corrupt-\d+ and the engine stopped before loading them/.test(l)), '⑥ STOPPED AFTER THEY WERE: the file they are in is named', { ...e, said: e.said.slice(-3) });
  T('⑥');
}
{
  console.log('⑦ a run that ends while the start reads');
  /** the wrapper of `runs` ends while `label` is held: it writes its exit record, then it is gone */
  const endsAt = async (Mod, at) => {
    const h = holdOn((l) => l === at), R = engineOf(Mod, world()); watch(R.dir, h.hold);
    const up = R.J.start(); const hit = await waitFact(() => h.hit);
    put(R.dir, `${runDir('runs')}/exit.json`, { code: 0, endedAt: Date.now(), scopeEmpty: true }); ALIVE.delete(PID.runs);
    h.release(); await up; quiet(R.J);
    const j = R.J.jobs.get(ID.runs), first = j.state; await waitFact(() => j.state !== 'up');
    const out = { hit, first, state: j.state, exit: j.runs[0].exit, cause: j.runs[0].cause, asked: count(WATCH.ev, 'read runs/exit.json'), beforeAct: WATCH.ev.slice(0, WATCH.ev.indexOf('ACT')).includes('read runs/exit.json'), sync: WATCH.sync.slice() }; close(R); return out;
  };
  const a = await endsAt({ JobManager }, 'read lost/pid.json');
  ok(a.hit && a.first === 'done' && a.exit === 0 && a.cause === 'ok' && a.asked === 1 && a.beforeAct && !a.sync.length, '⑦ IT ENDS WHILE THE OTHERS ARE READ: looked at again, the record of its end read once after that look, and the act judges it', a);
  const b = await endsAt({ JobManager }, 'read job-notifications.json');
  ok(b.hit && b.state === 'done' && b.exit === 0 && b.cause === 'ok' && b.asked === 1 && !b.beforeAct && !b.sync.length, '⑦ IT ENDS AFTER THE LAST LOOK: the act reads nothing and judges nothing from what it has — its late door asks the record of its end and judges it', b);
  const r = await endsAt(copy('⑦ the end read before the proof', ['if (mayRun(j)) alive.push(j); else await end(j);', 'await end(j);']), 'read job-notifications.json');
  ok(r.state === 'interrupted' && r.exit !== 0, '⑦ RED (its end\'s records read beside its process record, in a copy): «no exit record» — a run that ended well is told as one its machine took', r);
  T('⑦');
}
{
  console.log('⑧ torn and failed files');
  const TORN = '{ torn';
  const rows = [
    ['jobs.json torn', { 'jobs.json': TORN }, ['jobs.json'], (p) => p.jobs.length === 3 && p.jobs.every((j) => j[1] === 'unverified') && !p.jobs.some((j) => j[0] === ID.old)],
    ['the archive torn', { 'jobs-archive.json': TORN }, ['jobs-archive.json'], (p) => p.ready && p.jobs.length === 4],
    ['both torn', { 'jobs.json': TORN, 'jobs-archive.json': TORN }, ['jobs-archive.json', 'jobs.json'], (p) => p.ready],
    ['the notices torn', { 'job-notifications.json': TORN }, null, (p) => p.ready && p.jobs.length === 4],
    ['the notices unreadable', { 'job-notifications.json': 'FOLDER' }, [], (p) => p.ready && p.notices === 'EISDIR'],
    ['jobs.json unreadable', { 'jobs.json': 'FOLDER' }, [], (p) => p.store === 'EISDIR' && p.jobs.length === 0],
    ['no file at all', { 'jobs.lock': null, 'jobs.json': null, 'job-notifications.json': null, 'jobs-archive.json': null }, [], (p) => p.ready && p.jobs.length === 0],
  ];
  for (const [what, over, torn, formed] of rows) {
    const I = await byInit(over), S = await byStart({ JobManager }, over), side = [asides(I.dir), asides(S.dir)]; close(S);
    ok(S.p === I.p && formed(JSON.parse(S.p)) && !S.sync.length && JSON.stringify(side[0]) === JSON.stringify(side[1]) && (torn === null || JSON.stringify(side[1]) === JSON.stringify(torn)), `⑧ ${what.toUpperCase()}: the engine init() leaves, the same bytes set aside, no synchronous file call`, { start: S.p, init: I.p, side, sync: S.sync });
    if (what === 'jobs.json torn') { const at = (x) => S.ev.indexOf(x); ok(at('read jobs-archive.json') >= 0 && at('read jobs-archive.json') < at('read job-logs') && at('read job-logs') < at('rename jobs.json') && at('rename jobs.json') < at('ACT'), '⑧ …its set-aside comes last, right before the load it serves: the archive and the log folders are read first', S.ev); }
  }
  T('⑧');
}
{
  console.log('⑨ a read that does not answer · ⑩ what arrives meanwhile');
  const h = holdOn((l) => l === 'read jobs.json'), R = engineOf({ JobManager }, world(), { deps: { unreadRetry: { readMs: 40 } } }); watch(R.dir, h.hold);
  const SLOW = /jobs\.json: its first read did not answer in 0 s — the storage may hang; Background Work waits for it \(one read, never doubled\)/;
  const up = R.J.start(); const said1 = await waitFact(() => R.said.some((l) => SLOW.test(l))); await new Promise((r) => setTimeout(r, 120));
  const during = { said1, said: R.said.filter((l) => SLOW.test(l)).length, asked: count(WATCH.ev, 'read jobs.json'), ready: R.J.ready };
  R.J._stashNotif('conv-e1', rec(ID.done, 'done', ended), { what: 'it came while the files were read', at: Date.now() }, 'unreachable');
  const wrote = R.W.handed.filter((f) => f !== 'jobs.lock');
  h.release(); await up; quiet(R.J); await settled(R.J);
  const texts = (R.J.pendingNotifs.get('conv-e1') || []).map((n) => n.text).sort(), handed = R.W.handed.includes('job-notifications.json'); close(R);
  ok(during.said1 && during.said === 1 && during.asked === 1 && !during.ready, '⑨ A FOLDER THAT DOES NOT ANSWER: said once by its name, one read waited for, never a second beside it', during);
  ok(!wrote.length && JSON.stringify(texts) === JSON.stringify(['it came while the files were read', 'it finished', 'it finished long ago']) && handed, '⑩ A NOTICE THAT ARRIVES MEANWHILE writes nothing over the file; at its read it joins the file\'s own, each once, and the whole is handed to the writer', { wrote, texts, handed });
  T('⑨⑩');
}
{
  console.log('⑪ over the hub\'s own store writer');
  const S = await byStart({ JobManager }, {}, { W: null }), mine = lockPid(S.dir); close(S);
  const gone = await waitFact(() => lockPid(S.dir) === null);
  ok(S.p === twin.p && !S.sync.length && mine === process.pid && gone, '⑪ THE WRITER\'s OWN THREAD LANDS THE LOCK: the same engine, no synchronous file call, and the lock goes with the engine', { p: S.p, sync: S.sync, mine, gone });
  T('⑪');
}
{
  console.log('⑫ the hub starts the engine by start()');   // that nothing under src/ calls init() is a leg of test-store-write-census (it reads the whole tree already)
  const code = (f) => REAL.readFileSync(path.join(ROOT, f), 'utf-8').split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)), n = (f, re) => code(f).filter((l) => re.test(l)).length, WIR = 'src/server/jobs-wiring.js';
  ok(n(WIR, /\bjm\.start\(\)/) === 1 && n(F, /\bthis\.start\(\{ lockRead \}\)/) === 1 && n(F, /\bthis\._liftStart\(/) === 2 && n(F, /\bthis\._startAct\(/) === 2, '⑫ THE HUB STARTS IT BY start(), and so do both lifts of its lock (one road); the act has two callers, start() and init()');
  T('⑫');
}
for (const S of engines) { try { S.J.shutdown(); } catch { } }
for (const r of copiesCensus(MJ.files, MJ.dir, ROOT, { minCopies: 9, label: 'the copies: ' })) ok(r.pass, r.name, r.detail);
console.log('§T where the seconds go (ms): ' + SEC.map(([n, ms]) => `${n} ${ms}`).join(' · '));
report();
