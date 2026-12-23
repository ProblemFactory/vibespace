#!/usr/bin/env node
// test-jobs-archive-writer — Background Work's ARCHIVE through the store writer (B-0248 step 3, lane bl-loop-b), over the REAL engine:
// its bytes at the hand-off, the records released at the landing, a person's ✕ answered there, a refusal and an owed write that keep every
// record, two sweeps in flight, a removal in the window, the loop's own measure, the cap, the hub's stop. Out of test-jobs-triage, word for
// word (lane bl-jobs, 2026-12-22, 主开发 r15728: the two in one suite read over the quick tier's ten seconds). A scratch dataDir a scene, the
// fixture shared with test-jobs-triage, every instant derived from one clock taken at start; no spawns, no fixed ports or paths.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { makeFixture } from './jobs-triage-fixture.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { armWatchdog } from './suite-watchdog.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { stopWaitsWords } from '../src/lib/value-words.js';   // the panel's own words of a Stop that waits: a free name of the jobAction (14) evaluates
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { JobManager } = require(path.join(ROOT, 'src/jobs.js'));
const wiring = require(path.join(ROOT, 'src/server/jobs-wiring.js'));
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e !== undefined ? ' — ' + (typeof e === 'string' ? e : JSON.stringify(e)) : '')); } };
const H = 3600e3;
const T0 = Date.now(); // the ONE clock; everything below is relative to it
const dirs = [];
const mkDir = (name) => { const d = scratch(name); fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(path.join(d, 'bin'), { recursive: true }); dirs.push(d); return d; };
const cleanup = () => { for (const d of dirs) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { } } };
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(1); });
// THE LOOP IS HELD, as a hub's sockets hold it: the bound of a ✕'s reply (rmReplyMs) is a timer that keeps no process alive, and in the scenes
// that wait for it nothing else stands — the process ended in the middle of its own await (exit 13, both zones) when these scenes left
// test-jobs-triage, whose sleeping child had held it. An idle beat holds it here; the suite's own clock names the scene a hang stands in
setInterval(() => { }, 30e3); armWatchdog({ capMs: 120e3 });
const strip = (o) => JSON.parse(JSON.stringify(o, (k, v) => (k.startsWith('_') ? undefined : v)));
// row B-1ec1 slice C (its gate's red, r14702): the archive's FIRST read goes off the loop at the boot's first turn, and an archive not
// read yet refuses every sweep (src/jobs.js: «an UNREAD archive refuses every sweep») — the pass awaits archiveRead() before its archive
// step; the suite's sweep awaits the same answer (the boot's first turn, then that read's own promise: facts, never a time). EVERY scene
// that sweeps awaits it (主开发 r15636): five waited for the records only, and at a load of 44 a scene's sweep was refused whole, which
// its red copy read as «the cut handed set handed nothing twice»
const firstRead = async (eng) => { if (typeof eng.archiveRead !== 'function') return; for (let i = 0; i < 1000 && !eng._turned && eng.ready; i++) await new Promise((r) => setImmediate(r)); const w = eng.archiveRead(); if (w) await w; };

/** a route registry standing in for express: handlers are called with fake req/res */
function fakeApp() {
  const routes = new Map();
  const reg = (m) => (p, h) => routes.set(m + ' ' + p, h);
  const app = { get: reg('GET'), post: reg('POST'), patch: reg('PATCH'), delete: reg('DELETE'), use() { } };
  const call = (m, p, { params = {}, query = {}, body = {} } = {}) => new Promise((resolve) => {
    const h = routes.get(m + ' ' + p);
    if (!h) return resolve({ status: 404, body: { error: 'no route ' + m + ' ' + p } });
    const res = { _status: 200, status(c) { this._status = c; return this; }, json(o) { resolve({ status: this._status, body: o }); } };
    Promise.resolve().then(() => h({ params, query, body, headers: {} }, res)).catch((e) => resolve({ status: 500, body: { error: e.message } }));
  });
  return { app, call };
}
const policy = { doneAfterHours: 24, failedAfterDays: 7 };
function boot(dir, { broadcasts = [], mod = wiring } = {}) {   // mod: a wiring module (a control's copy)
  const { app, call } = fakeApp();
  const W = mod.create({
    app, dataDir: dir, broadcastAll: (m) => broadcasts.push(m), userTodos: { add() { }, resolveByJob() { return 0; } }, log: () => { },
    serverSetting: (k) => (k === 'jobs.archiveDoneAfterHours' ? policy.doneAfterHours : k === 'jobs.archiveFailedAfterDays' ? policy.failedAfterDays : undefined),
    taskGroups: null, activeSessions: null, deliver: { peerReachable: () => false, deliverToConversation: async () => ({ ok: false, reason: 'no lane' }) },
  });
  W.jm.init();   // the suites' form of the start (row B-1ec1 slice E: the hub's own reads off the loop)
  W.jm.d.recLineMax = 8192; W.jm.d.recReadBoundMs = 60e3;   // row B-1ec1 slice A (主开发 r14284 A): the line and its bound sized for this scene's records in ONE pass (a pass asks one chunk of half the line; the chunk's own law: §6c)
  return { W, jm: W.jm, call, broadcasts };
}
const fx = makeFixture(T0);

// ── §B-0248 step 3 (lane bl-loop-b, 主开发 r1478/r1506): THE ARCHIVE THROUGH THE STORE WRITER — its bytes frozen at the hand-off, the
// records released at its LANDING; a reader sees the landed archive and the store as it was (a record listed ONCE, never twice, never
// in neither); a person's ✕ answered at the landing; a refusal keeps every record; an owed write never read past; the loop's measure ──
console.log('§B-0248 step 3: the archive through the store writer (bytes at the hand-off, records released at its landing)');
{
  // a stand-in writer the legs land by hand (one entry a file, the version a waiter wants, a refusal by EIO)
  const gatedJobsWriter = ({ fifo = false } = {}) => {   // fifo: the real writer's order — a write's bytes made when IT starts, a later hand-off queued behind it (never merged into it)
    const S = new Map(), armed = new Map();
    const st = (f) => { if (!S.has(f)) S.set(f, { v: 0, wv: 0, o: null, waiters: [], rides: [], dirty: false, flight: null }); return S.get(f); };
    const startF = (s) => { if (s.flight || !s.dirty) return; s.dirty = false; const b = s.o.produce(); s.flight = { v: s.v, bytes: Array.isArray(b) ? b.join('') : String(b) }; };
    function land(f, ok = true) {
      const s = S.get(f); if (!s) return;
      if (fifo) {
        if (!s.flight) startF(s); const fl = s.flight; if (!fl) return;
        if (!ok) { s.dirty = true; s.flight = null; const ws = s.waiters; s.waiters = []; for (const w of ws) w.cb(false); try { s.o.onWritten && s.o.onWritten(false, Object.assign(new Error('EIO: a stand-in'), { code: 'EIO' })); } catch { } return; }
        fs.writeFileSync(f, fl.bytes); s.flight = null; s.wv = fl.v;
        const keepR = []; for (const r of s.rides) { if (r.version <= s.wv) r.go(); else keepR.push(r); } s.rides = keepR;
        const keep = []; for (const w of s.waiters) { if (w.want <= s.wv) w.cb(true); else keep.push(w); } s.waiters = keep;
        try { s.o.onWritten && s.o.onWritten(true, null); } catch { }
        startF(s); return;
      }
      if (!s.dirty) return;
      if (ok) {
        const b = s.o.produce(); fs.writeFileSync(f, Array.isArray(b) ? b.join('') : String(b)); s.dirty = false; s.wv = s.v;
        const keep = []; for (const w of s.waiters) { if (w.want <= s.wv) w.cb(true); else keep.push(w); } s.waiters = keep;
        try { s.o.onWritten && s.o.onWritten(true, null); } catch { }
        const keepR = []; for (const r of s.rides) { if (r.version <= s.wv) { r.go(); } else keepR.push(r); } s.rides = keepR;
      } else { const ws = s.waiters; s.waiters = []; for (const w of ws) w.cb(false); try { s.o.onWritten && s.o.onWritten(false, Object.assign(new Error('EIO: a stand-in'), { code: 'EIO' })); } catch { } }
    }
    const W = {
      dirty(f, o) { const s = st(f); s.o = o; s.v++; s.dirty = true; if (fifo) startF(s); },
      pending: (f) => { const s = S.get(f); return !!s && (s.dirty || !!s.flight); },
      durable(f, { answer = null } = {}) { const s = S.get(f); const done = (ok) => { if (answer) answer(ok); return ok; }; if (!s || (!s.dirty && !s.flight)) return Promise.resolve(done(true)); const want = s.v; return new Promise((res) => s.waiters.push({ want, cb: (ok) => res(done(ok)) })); },
      whenDurable(files, o, answer) { let left = files.length, all = true; const one = (ok) => { all = all && ok; if (--left === 0 && answer) answer(all); }; for (const f of files) W.durable(f, { answer: one }); return Promise.resolve(true); },
      whyNotDurable: () => ({ why: 'failed', code: 'EIO' }),
      // r4362 (the flake census): two facts a leg waits on instead of a count of turns — the durability waits asked of a file, and the
      // reply bounds armed on it (an answer AT a bound can only come where one is armed)
      waitersOf: (f) => { const s = S.get(f); return s ? s.waiters.length : 0; },
      boundsOf: (f) => armed.get(f) || 0,
      // the writer's afterLanding: `step` at the REAL landing (never at a bound), `answer` once — at the landing, or false at `timeoutMs`
      afterLanding(f, step, { timeoutMs = null, answer = null } = {}) {
        const s = S.get(f); let replied = false; const reply = (ok) => { if (replied) return; replied = true; if (answer) answer(ok); };
        const go = () => { step(); reply(true); };
        if (!s || (!s.dirty && !s.flight)) { go(); return Promise.resolve({ landed: true }); }
        s.rides.push({ version: s.v, go });
        if (Number.isFinite(timeoutMs) && timeoutMs > 0) { armed.set(f, (armed.get(f) || 0) + 1); const t = setTimeout(() => reply(false), timeoutMs); if (t.unref) t.unref(); }
        return Promise.resolve({ landed: null });
      },
      flushSync(files) { for (const f of files || [...S.keys()]) land(f, true); return { written: [], left: [] }; },
      forget: (f) => { S.delete(f); },
    };
    return { W, land, landAll: () => { for (const f of [...S.keys()]) land(f, true); }, ridesOf: (f) => { const s = S.get(f); return s ? s.rides.length : 0; }, waitersOf: W.waitersOf, boundsOf: W.boundsOf };   // r3796: what still rides a file's landing
  };
  // r3796 (B-7e49): a scene's own count of the reads of ONE file in flight — each ended a turn after it settles, so the reader's own
  // .then chain has run: what a wait on «the read again has answered» ends on
  const readsOf = (file) => { const prf = fs.promises.readFile, c = { n: 0, started: 0, stop: () => { fs.promises.readFile = prf; } }; fs.promises.readFile = function (f, ...a) { const p = prf.call(this, f, ...a); if (String(f) === file) { c.n++; c.started++; const done = () => setImmediate(() => { c.n--; }); p.then(done, done); } return p; }; return c; };
  const seedDone = () => fx.jobs.filter((j) => j.state === 'done' && !j.cron && !j.cronParent).map(strip);
  const scene = async (Mod, tag, g = gatedJobsWriter()) => {
    const d = mkDir('jobs-archive-writer-' + tag);
    fs.writeFileSync(path.join(d, 'jobs.json'), JSON.stringify(seedDone())); fs.writeFileSync(path.join(d, 'job-notifications.json'), '{}');
    const logs = [], bcs = [];
    const J = new Mod.JobManager({ dataDir: d, broadcast: (t, p) => bcs.push({ t, p }), notifyUser: () => ({ ok: true }), log: (...a) => logs.push(a.join(' ')), archivePolicy: () => policy, writer: g.W, logsSweep: { bootDelayMs: 3600e3 }, recLineMax: 8192, recReadBoundMs: 60e3 });
    J.init(); g.landAll();
    await firstRead(J); await (J.archiveReady({ now: T0 + 25 * H }) || null);   // row B-1ec1 slice A (主开发 r14284 C): the archive's records read as the pass reads them (the line sized for the store: one chunk) — a sweep judges only what its pass's pre-read answered
    return { d, g, J, AF: path.join(d, 'jobs-archive.json'), logs, bcs };
  };
  const MJb = mutantCopies('jobs-archive-b0248', ROOT);
  const JSRC = fs.readFileSync(path.join(ROOT, 'src/jobs.js'), 'utf8');
  // (1) THE RECORDS LEAVE AT THE LANDING; the readers see what landed: in flight, every record listed ONCE (live), none archived
  const releaseScene = async (Mod, tag, { refuse = false } = {}) => {
    const { g, J, AF } = await scene(Mod, tag); const n0 = J.jobs.size; let ans = null;
    const h = J.archiveSweep({ now: T0 + 25 * H, answer: (x) => { ans = x; } });
    const inFlight = { handed: (h.handed || []).length, live: J.jobs.size, archived: J.archivedCount(), answered: !!ans };
    g.land(AF, !refuse);
    const after = { live: J.jobs.size, archived: J.archivedCount(), released: ans ? (ans.archived || []).length : null, failed: ans && ans.failed };
    try { J.shutdown(); } catch { }
    return { n0, inFlight, after };
  };
  const RL = await releaseScene({ JobManager }, 'real');
  ok(RL.inFlight.handed > 0 && RL.inFlight.live === RL.n0 && RL.inFlight.archived === 0 && RL.inFlight.answered === false
    && RL.after.released === RL.inFlight.handed && RL.after.live === RL.n0 - RL.inFlight.handed && RL.after.archived === RL.inFlight.handed,
    `the sweep HANDS the archive (${RL.inFlight.handed} records): in flight every one is still listed once, as a live job (none archived yet); at its LANDING they leave the store and the archive lists them`, RL);
  const NOW_A = "    this._ride(this.archiveFile, 'the archive', step, { timeoutMs: replyMs, answer: reply });\n";
  ok(JSRC.split(NOW_A).length === 2, 'control setup: the archive\'s step and reply at its landing are found once');
  const atOnce = MJb.load('src/jobs.js', anchored(JSRC, NOW_A, "    step(); reply(true);   // MUTANT: landed at the hand-off\n", 'archive-at-once'), 'archive-at-once');
  const RLX = await releaseScene(atOnce, 'atonce');
  ok(RLX.inFlight.live < RLX.n0 && RLX.inFlight.archived === 0, 'CONTROL (answered at the hand-off, in a copy): the records leave the store before the archive holding them landed — listed in NEITHER (red)', RLX.inFlight);
  // (2) A REFUSED ARCHIVE KEEPS EVERY RECORD (the 2026-09-16 law), said FAILED once; the writer's write AGAIN lands them (never at a bound)
  const refusedScene = async (Mod, tag) => {
    const { g, J, AF, logs } = await scene(Mod, tag); const n0 = J.jobs.size;
    const h = J.archiveSweep({ now: T0 + 25 * H });
    g.land(AF, false);                                            // the storage refuses it
    const refused = { live: J.jobs.size, archived: J.archivedCount(), said: logs.filter((l) => /archive write FAILED/.test(l)).length };
    g.land(AF, true);                                             // the writer's write again lands
    const after = { live: J.jobs.size, archived: J.archivedCount() };
    try { J.shutdown(); } catch { }
    return { n0, handed: (h.handed || []).length, refused, after };
  };
  const RF = await refusedScene({ JobManager }, 'refused');
  ok(RF.handed > 0 && RF.refused.live === RF.n0 && RF.refused.archived === 0 && RF.refused.said === 1 && RF.after.live === RF.n0 - RF.handed && RF.after.archived === RF.handed,
    'an archive the storage refuses keeps every record in the store and is said FAILED once; the store writer\'s write again lands it — only then do the records leave (a retry, never a loss, never at a bound)', RF);
  const RFX = await refusedScene(atOnce, 'refusedx');
  ok(RFX.refused.live < RFX.n0, 'CONTROL (released at the hand-off, in a copy): the records leave the store under an archive the storage refused — gone for good (red)', RFX.refused);
  // (3) A PERSON's ✕ IS ANSWERED AT THE LANDING: in flight no answer, the row still listed; landed, answered and gone
  const rmScene = async (Mod, tag) => {
    const { g, J, AF } = await scene(Mod, tag);
    J.archiveSweep({ now: T0 + 25 * H }); g.landAll();
    const id = J.archivedList()[0].id; let ans = null;
    const r = J.rmArchived(id, (x) => { ans = x; });
    const inFlight = { sync: !!(r && r.pending), answered: !!ans, listed: !!J.archivedById(id) };
    g.land(AF);
    const out = { inFlight, answered: ans, listed: !!J.archivedById(id) };
    try { J.shutdown(); } catch { }
    return out;
  };
  const RM = await rmScene({ JobManager }, 'real');
  ok(gateOf(RM.inFlight.sync) && !RM.inFlight.answered && gateOf(RM.inFlight.listed) && gateOf(RM.answered) && RM.answered.ok === true && !RM.listed, 'a person\'s ✕ on an archived row: no answer while its removal is in flight (the row still listed); at the landing it is answered and the row is gone', RM);
  const RMX = await rmScene(atOnce, 'atonce');
  ok(RMX.inFlight.answered === true && RMX.inFlight.listed === true, 'CONTROL (answered at the hand-off, in a copy): the ✕ is answered «gone» while the row is still on disk and listed (red)', RMX.inFlight);
  // (4) AN ARCHIVE WRITE THIS PROCESS STILL OWES IS NEVER READ PAST — AND NEVER FLUSHED ON THE LOOP (r1908 (5)): a second engine on the
  // same folder (and writer) holds the archive UNREAD (EOWED) while the write is owed, then its read again (off the loop) reads what landed
  const owedScene = async (Mod2, tag) => {
    const g = gatedJobsWriter(); const { d, J, AF } = await scene({ JobManager }, tag, g);
    J.archiveSweep({ now: T0 + 25 * H });   // handed, not landed
    let flushes = 0; const fs0 = g.W.flushSync; g.W.flushSync = (files) => { if (!files || files.includes(AF)) flushes++; return fs0(files); };
    const logs2 = [];   // the unread backoff set past the leg (60 s): the read again must come from the LANDING itself
    const J2 = new Mod2.JobManager({ dataDir: d, broadcast: () => { }, notifyUser: () => ({ ok: true }), log: (...a) => logs2.push(a.join(' ')), archivePolicy: () => policy, writer: g.W, logsSweep: { bootDelayMs: 3600e3 }, unreadRetry: { firstMs: 60e3, maxMs: 60e3 } });
    const n0 = J2.archivedCount(), held = (J2._unread.archive && J2._unread.archive.code) || null, flushed = flushes;
    const clearWords = ((J2.clearJobs(['jb-0000c1e0'], { by: 'owner' }) || {}).archiveUnread) || '';   // r2255 (2): a clear met while it holds
    g.W.flushSync = fs0;
    const rd = readsOf(AF);
    try {
      g.land(AF);                                                 // the first engine's write lands (its riders run inside the landing)
      // r3796 (B-7e49): the wait ends on its FACT — the hold lifted, or nothing left that could lift it (no ride on the archive, no read
      // of it in flight, no write of it owed): a copy that never reads again ends here at once, not at the 2 s bound
      for (let i = 0; i < 200 && J2._unread.archive && (g.ridesOf(AF) || rd.n || g.W.pending(AF)); i++) await new Promise((r) => setTimeout(r, 10));
    } finally { rd.stop(); }
    const n = J2.archivedCount(), noted = !!(J2._logsNoteOwed && J2._logsNoteOwed.archive), saidFailed = logs2.some((l) => /could not be read/.test(l));
    try { J.shutdown(); } catch { } try { J2.shutdown(); } catch { }
    return { n0, held, flushed, n, readAgain: !J2._unread.archive, noted, saidFailed, clearWords };
  };
  const OW = await owedScene({ JobManager }, 'owed');
  ok(OW.n0 === 0 && OW.held === 'EOWED' && OW.flushed === 0 && gateOf(OW.readAgain) && OW.n > 0 && !OW.noted && !OW.saidFailed && gateOf(/has not landed yet/.test(OW.clearWords)) && !/For you/.test(OW.clearWords), 'an archive write this process still owes is never read past and never flushed on the loop: a second engine holds the archive unread (EOWED) — none of a failed read\'s notes, a clear meanwhile says the write has not landed — and reads it again off the loop at THAT write\'s landing', OW);
  const OWC_A = "this._unread.archive.owed ? `Background Work: archived records could not be reached";
  ok(JSRC.split(OWC_A).length === 2, 'control setup: the owed hold\'s own clear words are found once');
  const OWC = await owedScene(MJb.load('src/jobs.js', anchored(JSRC, OWC_A, "false /* MUTANT: the failed read's words */ ? `Background Work: archived records could not be reached", 'archive-owed-clear-words'), 'archive-owed-clear-words'), 'owedc');
  ok(verdictOf(/For you/.test(OWC.clearWords)), 'CONTROL (the owed hold\'s own words cut, in a copy): a clear meanwhile says «could not be read … For you says what to check» — no such item exists (red)', OWC.clearWords);
  const OWED_A = "if (typeof W.pending === 'function' && W.pending(this.archiveFile)) owedStill = 'its write has not landed yet';";
  ok(JSRC.split(OWED_A).length === 2, 'control setup: the archive load\'s owed check is found once');
  const OWX = await owedScene(MJb.load('src/jobs.js', anchored(JSRC, OWED_A, "if (false) owedStill = 'x';   /* MUTANT: the owed write read past */", 'archive-read-past'), 'archive-read-past'), 'owedx');
  ok(OWX.held === null && OWX.n === 0, 'CONTROL (the owed check cut, in a copy): the second engine reads the older file past the write still owed, and never again (red)', OWX);
  const OWF = await owedScene(MJb.load('src/jobs.js', anchored(JSRC, OWED_A, "if (typeof W.pending === 'function' && W.pending(this.archiveFile)) { const r = W.flushSync([this.archiveFile]); if (r.deferred) owedStill = 'x'; }   /* MUTANT: the owed write flushed on the loop (eed25565e) */", 'archive-owed-flushed'), 'archive-owed-flushed'), 'owedf');
  ok(OWF.flushed === 1, 'CONTROL (the owed write flushed at the read, in a copy — the unit as it was): a synchronous flush on the loop (red)', OWF);
  const OWH_A = "    if (owedStill) return this._archiveOwedHold(owedStill);\n";
  ok(JSRC.split(OWH_A).length === 2, 'control setup: the owed write\'s light hold is found once');
  const OWM = await owedScene(MJb.load('src/jobs.js', anchored(JSRC, OWH_A, "    if (owedStill) { this._archiveAnswer(SR.storeAnswer({ error: Object.assign(new Error('owed'), { code: 'EOWED' }) }, { valid: Array.isArray })); return this.archive; }   /* MUTANT: a failed read's machinery */\n", 'archive-owed-as-failed'), 'archive-owed-as-failed'), 'owedm');
  ok(OWM.noted === true || OWM.saidFailed === true, 'CONTROL (the owed write held as a FAILED read, in a copy — the follow as first built): «could not be read» (and its notes) for a write that only had not landed (red)', OWM);
  const OWR_A = "    this._ride(this.archiveFile, 'the owed archive read again', again);\n    return [];";
  ok(JSRC.split(OWR_A).length === 2, 'control setup: the owed archive\'s read again at the landing is found once');
  const OWR = await owedScene(MJb.load('src/jobs.js', anchored(JSRC, OWR_A, "    /* MUTANT: not read again at the landing */\n    return [];", 'archive-owed-never-read'), 'archive-owed-never-read'), 'owedr');
  ok(OWR.readAgain === false && OWR.n === 0, 'CONTROL (not read again at the landing, in a copy): the second engine stays held past the write\'s landing — its archive empty until the backoff (red)', OWR);
  // (4b) r2255 (2): the read again looks at the writer ONCE MORE before it loads — a write this process handed while it read (the first
  // engine's next archive) is waited for at ITS landing; the older file is never loaded. RED: the second look cut
  const owedRace = async (Mod2, tag) => {
    const g = gatedJobsWriter(); const { d, J, AF } = await scene({ JobManager }, tag, g);
    J.archiveSweep({ now: T0 + 25 * H });   // write 1, handed
    const J2 = new Mod2.JobManager({ dataDir: d, broadcast: () => { }, notifyUser: () => ({ ok: true }), log: () => { }, archivePolicy: () => policy, writer: g.W, logsSweep: { bootDelayMs: 3600e3 }, unreadRetry: { firstMs: 60e3, maxMs: 60e3 } });
    J2.archivedCount();                      // held (EOWED)
    const rd = readsOf(AF);
    try {
    g.land(AF);                              // write 1 lands: the second engine's read again starts (off the loop)
    const n1 = JSON.parse(fs.readFileSync(AF, 'utf8')).length;
    J._writeArchive(J._archiveNext().slice(1));   // write 2 (one record fewer), handed WHILE that read runs
    // r3796 (B-7e49): ends on its FACT — the read again begun at write 1's landing has ANSWERED (a copy that loads it lifts the hold;
    // the engine rides write 2's landing): never a 500 ms clock
    for (let i = 0; i < 50 && J2._unread.archive && !(rd.started && !rd.n); i++) await new Promise((r) => setTimeout(r, 10));
    const midway = { held: !!J2._unread.archive, n: J2.archivedCount() };
    g.land(AF);                              // write 2 lands
    for (let i = 0; i < 200 && J2._unread.archive; i++) await new Promise((r) => setTimeout(r, 10));
    const after = { held: !!J2._unread.archive, n: J2.archivedCount() };
    try { J.shutdown(); } catch { } try { J2.shutdown(); } catch { }
    return { n1, midway, after };
    } finally { rd.stop(); }
  };
  const OR = await owedRace({ JobManager }, 'owed-race');
  ok(OR.n1 > 1 && gateOf(OR.midway.held) && OR.midway.n === 0 && !OR.after.held && OR.after.n === OR.n1 - 1, 'a write handed while the owed read again reads is waited for at ITS landing — the second engine never loads the older file, and reads the newer once it lands', OR);
  const ORA_A = "        if (owedNow()) { this._ride(this.archiveFile, 'the owed archive read again', again); return; }   // handed while it read";
  ok(JSRC.split(ORA_A).length === 2, 'control setup: the read again\'s second look is found once');
  const ORX = await owedRace(MJb.load('src/jobs.js', anchored(JSRC, ORA_A, "        /* MUTANT: no second look */   // handed while it read", 'archive-owed-no-second-look'), 'archive-owed-no-second-look'), 'owedracex');
  ok(ORX.midway.held === false && ORX.midway.n === ORX.n1, 'CONTROL (the second look cut, in a copy): the second engine loads the older file while a newer write is owed (red)', ORX);
  // (6) A RECORD CHANGED IN THE WINDOW STAYS THE STORE's (the read's MUST): ran again, removed or edited between the hand-off and the
  // landing — kept live, its handed copy taken out of the archive again by a follow-up write; never listed twice. RED: the as-handed check cut
  const changedScene = async (Mod, tag) => {
    const { g, J, AF } = await scene(Mod, tag);
    const h = J.archiveSweep({ now: T0 + 25 * H }); const id = (h.handed || [])[0];
    J.jobs.get(id).note = 'edited while its archive was in flight';
    g.land(AF);                                                   // the archive lands: the changed record is not released
    const atLanding = { live: J.jobs.has(id), listedArchived: !!J.archivedById(id), inList: J.archivedList().some((r) => r.id === id) };
    g.land(AF);                                                   // the follow-up lands: its copy is out of the file
    let inFile = null; try { inFile = JSON.parse(fs.readFileSync(AF, 'utf8')).some((r) => r.id === id); } catch { }
    try { J.shutdown(); } catch { }
    return { atLanding, inFile, note: J.jobs.get(id) && J.jobs.get(id).note };
  };
  const CH = await changedScene({ JobManager }, 'real');
  ok(gateOf(CH.atLanding.live) && !CH.atLanding.listedArchived && !CH.atLanding.inList && CH.inFile === false && verdictOf(/edited/.test(CH.note || '')), 'a record changed while its archive was in flight stays the store\'s (its change kept), is listed once — live — and its handed copy is taken out of the archive by a follow-up write', CH);
  const ASH_A = "if (j && storeBytes(j) === handedSigs.get(m.id)) out.push(m); else back.push(m.id);";
  ok(JSRC.split(ASH_A).length === 2, 'control setup: the as-handed check is found once');
  const CHX = await changedScene(MJb.load('src/jobs.js', anchored(JSRC, ASH_A, "if (j) out.push(m); else back.push(m.id);   /* MUTANT: the as-handed check cut */", 'archive-as-handed-cut'), 'archive-as-handed-cut'), 'ashandedx');
  ok(CHX.atLanding.live === false, 'CONTROL (the as-handed check cut, in a copy): the record edited in the window is released — the person\'s change is lost under the older copy (red)', CHX.atLanding);
  // (7) A ✕ REPEATED WHILE ITS REMOVAL IS IN FLIGHT says «being removed» (409), never «no such archived job» for a row still listed
  const rmTwice = async (Mod, tag) => {
    const { g, J, AF } = await scene(Mod, tag);
    J.archiveSweep({ now: T0 + 25 * H }); g.landAll();
    const id = J.archivedList()[0].id;
    J.rmArchived(id, () => { }); const again = J.rmArchived(id, () => { });
    g.land(AF); try { J.shutdown(); } catch { }
    return { code: again && again.code, error: again && again.error };
  };
  const RT = await rmTwice({ JobManager }, 'real');
  ok(RT.code === 'being-removed', 'a ✕ repeated while its removal is in flight says «being removed» (409) — the row is still listed, never «no such archived job»', RT);
  const BR_A = "? { error: 'its removal is not on disk yet — it finishes by itself', code: 'being-removed' } : ";
  ok(JSRC.split(BR_A).length === 2, 'control setup: the «being removed» answer is found once');
  const RTX = await rmTwice(MJb.load('src/jobs.js', anchored(JSRC, BR_A, "? { error: 'no such archived job' } : /* MUTANT: «being removed» cut */ ", 'archive-being-removed-cut'), 'archive-being-removed-cut'), 'beingx');
  ok(RTX.code !== 'being-removed' && verdictOf(/no such archived job/.test(RTX.error || '')), 'CONTROL («being removed» cut, in a copy): the repeat says «no such archived job» for a row still listed (red)', RTX);
  // (8) A CREATE's OR A STOP's ANSWER NEVER WAITS ON THE ARCHIVE (the read's should): persisted() waits for it only while a clear owes it
  const persScene = async (Mod, tag) => {
    const { g, J, AF } = await scene(Mod, tag);
    J.archiveSweep({ now: T0 + 25 * H });                         // an archive in flight (a sweep's — no person waits on it)
    let p1 = null; J.persisted((ok) => { p1 = ok; });
    const out = { p1 }; g.land(AF); try { J.shutdown(); } catch { }
    return out;
  };
  const PS = await persScene({ JobManager }, 'real');
  ok(PS.p1 === true, 'a door\'s persisted() answers once jobs.json and the notices are on disk — a sweep\'s archive in flight is not its to wait for', PS);
  const PER_A = "...(archiveSeq > this._archiveLandedSeq ? [this.archiveFile] : [])";
  ok(JSRC.split(PER_A).length === 2, 'control setup: the archive in persisted() only for a clear is found once');
  const PSX = await persScene(MJb.load('src/jobs.js', anchored(JSRC, PER_A, "this.archiveFile /* MUTANT: always */", 'archive-persisted-always'), 'archive-persisted-always'), 'persx');
  ok(PSX.p1 === null, 'CONTROL (the archive always waited for, in a copy): a create\'s or a stop\'s answer waits on a sweep\'s archive (red)', PSX);
  // (9) TWO SWEEPS IN FLIGHT NEVER HAND ONE RECORD TWICE (its second read's MUST): a record live AND in the landed archive (a crash
  // between an archive's landing and jobs.json's release) handed by sweep A; sweep B while A's write is in flight skips it — whatever the
  // landed archive holds. The real writer's order (each write made when it starts). RED: the handed set cut — A releases it, B's landing
  // finds it gone and its follow-up takes the archived copy out: the record in NEITHER file
  const twoSweeps = async (Mod, tag) => {
    const g = gatedJobsWriter({ fifo: true });
    const d = mkDir('jobs-archive-twice-' + tag); const recs = seedDone();
    fs.writeFileSync(path.join(d, 'jobs.json'), JSON.stringify(recs)); fs.writeFileSync(path.join(d, 'job-notifications.json'), '{}');
    fs.writeFileSync(path.join(d, 'jobs-archive.json'), JSON.stringify(recs.map((r) => ({ ...r, archivedAt: 1, archivedWhy: 'done' }))));   // the crash's state: in both files
    const J = new Mod.JobManager({ dataDir: d, broadcast: () => { }, notifyUser: () => ({ ok: true }), log: () => { }, archivePolicy: () => policy, writer: g.W, logsSweep: { bootDelayMs: 3600e3 }, recLineMax: 8192, recReadBoundMs: 60e3 });
    J.init(); g.landAll();
    await firstRead(J); await (J.archiveReady({ now: T0 + 25 * H }) || null);   // row B-1ec1 slice A (主开发 r14284 C): the archive's records read as the pass reads them (the line sized for the store: one chunk) — a sweep judges only what its pass's pre-read answered
    const AF = path.join(d, 'jobs-archive.json'), id = recs[0].id;
    const A = J.archiveSweep({ now: T0 + 25 * H }), B = J.archiveSweep({ now: T0 + 25 * H + 1 });
    for (let i = 0; i < 6; i++) g.land(AF);
    let inFile = false; try { inFile = JSON.parse(fs.readFileSync(AF, 'utf8')).some((r) => r.id === id); } catch { }
    try { J.shutdown(); } catch { }
    return { aHanded: (A.handed || []).length, bHanded: (B.handed || []).length, live: J.jobs.has(id), inFile, ...(A.failed || B.failed ? { failed: [A.failed || null, B.failed || null] } : {}) };
  };
  const TW = await twoSweeps({ JobManager }, 'real');
  ok(TW.aHanded > 0 && TW.bHanded === 0 && TW.live === false && TW.inFile === true, 'two sweeps in flight never hand one record twice: the second skips what the first handed (whatever the landed archive holds) — released once, archived once', TW);
  const HS_A = "      else if (this._archiveHandedIds.has(id)) moved.splice(i, 1);";
  ok(JSRC.split(HS_A).length === 2, 'control setup: the handed set\'s skip is found once');
  const TWX = await twoSweeps(MJb.load('src/jobs.js', anchored(JSRC, HS_A, "      /* MUTANT: the handed set's skip cut */", 'archive-handed-twice'), 'archive-handed-twice'), 'twicex');
  // the fact that forms its scene is the FIRST sweep's hand of the record (read); without it a red by its own name, never a verdict on the cut
  if (!(TWX.aHanded > 0)) ok(false, 'NOT FORMED — the handed set\'s red copy: its first sweep handed no record, so nothing is said of the cut', TWX);
  else ok(TWX.live === false && TWX.inFile === false, 'CONTROL (the handed set cut, in a copy): the record is handed twice — released by the first landing, its copy taken out by the second\'s follow-up: in NEITHER file (red)', TWX);
  // (10) A RECORD REMOVED IN THE WINDOW: its landed copy is hidden from every reader until the follow-up takes it out, and the pages are
  // told at that landing (its second read's should). RED: the hiding cut — the removed job shows as an archived row meanwhile
  const removedScene = async (Mod, tag) => {
    const { g, J, AF, bcs } = await scene(Mod, tag);
    const h = J.archiveSweep({ now: T0 + 25 * H }); const id = (h.handed || [])[0];
    J.rm(J.jobs.get(id));                                         // the person removes it while its archive is in flight
    g.land(AF);                                                   // the archive lands (holding it)
    const atLanding = { listed: !!J.archivedById(id), inList: J.archivedList().some((r) => r.id === id) };
    const told0 = bcs.filter((b) => b.t === 'jobs-updated').length;
    g.land(AF);                                                   // the follow-up lands
    let inFile = null; try { inFile = JSON.parse(fs.readFileSync(AF, 'utf8')).some((r) => r.id === id); } catch { }
    const told = bcs.filter((b) => b.t === 'jobs-updated').length - told0;
    try { J.shutdown(); } catch { }
    return { atLanding, inFile, told };
  };
  const RV = await removedScene({ JobManager }, 'real');
  ok(!RV.atLanding.listed && !RV.atLanding.inList && RV.inFile === false && RV.told >= 1, 'a record removed while its archive was in flight is never listed as archived: hidden until the follow-up takes its copy out, the pages told at that landing', RV);
  const TO_A = "  archivedById(id) { if (this.jobs.has(id) || this._archiveTakingOut.has(id)) return null;";
  ok(JSRC.split(TO_A).length === 2, 'control setup: the hiding of a copy being taken out is found once');
  const RVX = await removedScene(MJb.load('src/jobs.js', anchored(JSRC, TO_A, "  archivedById(id) { if (this.jobs.has(id)) return null;   /* MUTANT: the hiding cut */", 'archive-hiding-cut'), 'archive-hiding-cut'), 'hidingx');
  ok(RVX.atLanding.listed === true, 'CONTROL (the hiding cut, in a copy): the job the person removed shows as an archived row until the follow-up lands (red)', RVX.atLanding);
  // (11) r1917: logsGone() ASKED BETWEEN A ✕'s HAND-OFF AND ITS LANDING WAITS FOR THE LANDING — never «gone» for a folder the remover
  // was not handed yet (the heavy suite's eight asked it right after the ✕; the routes wait for the landing's answer). RED: not armed at
  // the hand-off — «gone» at once while the row is still on disk
  const goneScene = async (Mod, tag) => {
    const { g, J, AF } = await scene(Mod, tag);
    J.archiveSweep({ now: T0 + 25 * H }); g.landAll(); g.landAll();
    const id = J.archivedList()[0].id;
    J._logsWhole = (ids) => Promise.resolve({ gone: [], keptWhy: Object.fromEntries(ids.map((x) => [x, 'running'])) });   // the remover's answer: a run still running
    J.rmArchived(id, () => { });
    let v = null; J.logsGone(id, 3000).then((x) => { v = x; });
    for (let i = 0; i < 5; i++) await new Promise((r) => setImmediate(r));
    const inFlight = v;
    g.land(AF);
    for (let i = 0; i < 100 && v === null; i++) await new Promise((r) => setTimeout(r, 5));
    try { J.shutdown(); } catch { }
    return { inFlight, atLanding: v };
  };
  const GN = await goneScene({ JobManager }, 'gone');
  ok(GN.inFlight === null && gateOf(GN.atLanding) && GN.atLanding.kept === 'running', 'logsGone() asked between a ✕\'s hand-off and its landing waits for the landing, then says what stays and why (here «running») — never «gone» for a folder the remover was not handed yet', GN);
  const GN_A = "    this._logsGone.set(id, handed); handed.then(";
  ok(JSRC.split(GN_A).length === 2, 'control setup: the ✕\'s hand-off arming logsGone is found once');
  const GNX = await goneScene(MJb.load('src/jobs.js', anchored(JSRC, GN_A, "    /* MUTANT: not armed at the hand-off */ handed.then(", 'archive-gone-unarmed'), 'archive-gone-unarmed'), 'gonex');
  ok(gateOf(GNX.inFlight) && GNX.inFlight.gone === true, 'CONTROL (not armed at the hand-off, in a copy): logsGone() says «gone» while the ✕ is in flight and its folder was never handed to the remover (red)', GNX);
  // r4362 (row B-3dbd's family, the flake census at 2.369.419): the waits below end on the FACT each leg reads, never on a count of
  // turns standing in for it. factOf polls the fact (every 5 ms) under a generous bound whose expiry is a NAMED failed line. drained()
  // is used only where the answer is IN MEMORY (an already-settled promise and its thens): one macrotask runs after EVERY pending
  // microtask — the event loop's own order, which no load reorders (never «a few turns» for work on a disk).
  const FACT_MS = 20000;
  const factOf = async (fact, what) => { const t0 = Date.now(); while (!fact() && Date.now() - t0 < FACT_MS) await new Promise((r) => setTimeout(r, 5)); const there = !!fact(); if (!there) ok(false, `the leg's fact never came: ${what} — waited ${FACT_MS} ms`); return there; };
  const drained = () => new Promise((r) => setImmediate(r));
  // (11b) r2001: a ✕ whose removal the STORAGE HELD is OWED — logsGone() says «still being deleted» whenever it is asked, never the map's
  // default «gone» once the held answer settled (the heavy suite's three held legs asked late). RED: the owed answer cut
  const heldScene = async (Mod, tag) => {
    const { g, J, AF } = await scene(Mod, tag);
    J.archiveSweep({ now: T0 + 25 * H }); g.landAll(); g.landAll();
    const id = J.archivedList()[0].id;
    J._logsRm = { whole: async () => ({ error: 'held', held: true, gone: [] }), sweep: async () => ({}), settled: () => Promise.resolve(), busy: () => false, held: () => true, state: async () => ({}), forget: () => { }, stop() { } };   // the storage holds the removal
    J._logsKeepOwed = () => { };   // the owed RECORD's write is the heavy suite's leg; this one reads the answer
    J.rmArchived(id, () => { }); g.land(AF);
    await factOf(() => J._logsOwed.has(id) && !J._logsGone.has(id), `${tag}: the held answer settled (the ✕ owed, its hand-off ended)`);   // r4362: the held answer settles — waited on it
    const late = await J.logsGone(id, 1000), owed = J._logsOwed.has(id);
    try { J.shutdown(); } catch { }
    return { late, owed };
  };
  const HL = await heldScene({ JobManager }, 'held');
  // r4362 (主开发 r4340 law 3): THE RACE MADE RED AT WILL — the storage's held answer comes 40 turns after the ask (a placed hold in the
  // remover's stand-in): the OLD wait (20 turns) reads the ✕ NOT owed yet — a leg judged then read the map's default; the wait on the
  // fact reads it owed
  {
    const { g, J, AF } = await scene({ JobManager }, 'held-placed');
    J.archiveSweep({ now: T0 + 25 * H }); g.landAll(); g.landAll();
    const id = J.archivedList()[0].id;
    J._logsRm = { whole: async () => { for (let i = 0; i < 40; i++) await new Promise((r) => setImmediate(r)); return { error: 'held', held: true, gone: [] }; }, sweep: async () => ({}), settled: () => Promise.resolve(), busy: () => false, held: () => true, state: async () => ({}), forget: () => { }, stop() { } };
    J._logsKeepOwed = () => { };
    J.rmArchived(id, () => { }); g.land(AF);
    for (let i = 0; i < 20; i++) await new Promise((r) => setImmediate(r));   // the OLD wait, as it stood
    const owedAtTurns = J._logsOwed.has(id);
    const owedAtFact = await factOf(() => J._logsOwed.has(id) && !J._logsGone.has(id), 'held-placed: the held answer settled');
    try { J.shutdown(); } catch { }
    ok(owedAtTurns === false && owedAtFact === true, 'PLACED (r4340 law 3): the storage\'s held answer 40 turns after the ask — the old wait (20 turns) read the ✕ NOT owed yet (red at will for a leg judged then); the wait on the fact read it owed', { owedAtTurns, owedAtFact });
  }
  ok(gateOf(HL.owed) && gateOf(HL.late) && HL.late.pending === true, 'a ✕ the storage held is OWED, and logsGone() asked after its answer settled still says «still being deleted» — never «gone»', HL);
  const HL_A = "if (!p) return Promise.resolve(this._logsOwed && this._logsOwed.has(id) ? { pending: true } : { gone: true });";
  ok(JSRC.split(HL_A).length === 2, 'control setup: logsGone\'s owed answer is found once');
  const HLX = await heldScene(MJb.load('src/jobs.js', anchored(JSRC, HL_A, "if (!p) return Promise.resolve({ gone: true });   /* MUTANT: the owed answer cut */", 'archive-held-gone'), 'archive-held-gone'), 'heldx');
  ok(gateOf(HLX.owed) && gateOf(HLX.late) && HLX.late.gone === true, 'CONTROL (the owed answer cut, in a copy): a removal the storage held reads «gone» once its answer settled (red)', HLX);
  // (5) THE LOOP NO LONGER WAITS FOR THE ARCHIVE: the REAL store writer (its own thread), 300 ms placed in each main-thread rename /
  // fsync of the scene's folder; judged against the red's own figure (the release's write at the call, in a copy)
  const SWr = require(path.join(ROOT, 'src/store-writer.js'));
  const SAB = new Int32Array(new SharedArrayBuffer(4)), STALL = 300;
  const sleepMs = (ms) => new Promise((r) => setTimeout(r, ms));
  const archLoop = async (Mod, tag) => {
    const d = mkDir('jobs-archive-loop-' + tag);
    fs.writeFileSync(path.join(d, 'jobs.json'), JSON.stringify(seedDone())); fs.writeFileSync(path.join(d, 'job-notifications.json'), '{}');
    const w = SWr.create({ log: { warn() { }, log() { }, error() { } }, graceMs: 5000 });
    const J = new Mod.JobManager({ dataDir: d, broadcast: () => { }, notifyUser: () => ({ ok: true }), log: () => { }, archivePolicy: () => policy, writer: w, logsSweep: { bootDelayMs: 3600e3 }, recLineMax: 8192, recReadBoundMs: 60e3 });
    J.init();
    await firstRead(J); await (J.archiveReady({ now: T0 + 25 * H }) || null);   // row B-1ec1 slice A (主开发 r14284 C): the archive's records read as the pass reads them (the line sized for the store: one chunk) — a sweep judges only what its pass's pre-read answered — before the stall is placed
    const AF = path.join(d, 'jobs-archive.json');
    const oRen = fs.renameSync, oFsync = fs.fsyncSync;
    fs.renameSync = function (a, ...r) { if (String(a).startsWith(d)) Atomics.wait(SAB, 0, 0, STALL); return oRen.call(this, a, ...r); };
    fs.fsyncSync = function (...r) { Atomics.wait(SAB, 0, 0, STALL); return oFsync.apply(this, r); };
    let last = performance.now(), gap = 0, on = true;
    const tick = () => { const t = performance.now(); if (t - last > gap) gap = t - last; last = t; if (on) setTimeout(tick, 1); };
    setTimeout(tick, 1);
    let onDisk = 0;
    try {
      J.archiveSweep({ now: T0 + 25 * H });
      for (let i = 0; i < 300; i++) { await sleepMs(10); try { onDisk = JSON.parse(fs.readFileSync(AF, 'utf8')).length; } catch { onDisk = 0; } if (onDisk > 0) break; }   // a wait for WHAT HAPPENED: the archive on disk
    } finally { fs.renameSync = oRen; fs.fsyncSync = oFsync; on = false; }
    await sleepMs(5);
    try { J.shutdown(); } catch { } try { w.stop(); } catch { }
    return { gap: Math.round(gap), onDisk };
  };
  const AL = await archLoop({ JobManager }, 'real');
  console.log(`  ⊙ the loop's longest turn with ${STALL} ms placed in each main-thread rename / fsync, a sweep that moves ${AL.onDisk} records: ${AL.gap} ms`);
  const CALL_A = "    let bytes, W;\n    try { bytes = storeBytes(arr); W = this._writer(); } catch (e) { return { ok: false, error: e.message }; }\n";
  ok(JSRC.split(CALL_A).length === 2, 'control setup: the archive\'s hand-off is found once');
  const atCall = MJb.load('src/jobs.js', anchored(JSRC, CALL_A, "    try { { const tmp = this.archiveFile + '.tmp-' + process.pid; fs.writeFileSync(tmp, storeBytes(arr)); fs.renameSync(tmp, this.archiveFile); } this.archive = arr; if (onLanded) onLanded(); if (answer) answer({ ok: true }); return { ok: true }; } catch (e) { return { ok: false, error: e.message }; }   // MUTANT: the release's write at the call\n    let bytes, W;\n", 'archive-at-call'), 'archive-at-call');
  const ALX = await archLoop(atCall, 'atcall');
  console.log(`  ⊙ the red's own figure: the release's write at the call ${ALX.gap} ms; the tree ${AL.gap} ms`);
  ok(AL.onDisk > 0 && AL.gap * 2 < ALX.gap, `the loop no longer waits for the archive: the longest turn ${AL.gap} ms — under half of the red's own ${ALX.gap} ms; the archive on disk`, { tree: AL, atCall: ALX });
  ok(ALX.gap >= STALL && ALX.onDisk > 0, `CONTROL (the release's write at the call, in a copy): the loop is held ${ALX.gap} ms (≥ ${STALL}) by the archive's rename (red)`, ALX);
  // ── r1908's FOLLOW (round wwe6mu63f): every client sees the landing; a stale copy hidden while it is taken out; the panel's own words;
  // the sweep's answer on every return; the two holds, the clear door and the ✕'s bound; an ended engine's landing said ──
  // (12) EVERY CLIENT SEES THE LANDING: a clear of an ARCHIVED record is told when the archive holding it lands — never at the hand-off
  // (a page that refetched then read the landed archive, the old words, and nothing told it again). RED: told at the hand-off
  const clearScene = async (Mod, tag) => {
    const { g, J, bcs } = await scene(Mod, tag);
    J.archiveSweep({ now: T0 + 25 * H }); g.landAll(); g.landAll();
    const id = J.archivedList()[0].id, b0 = bcs.length;
    const told = () => bcs.slice(b0).filter((b) => b.t === 'jobs-updated' && b.p && (b.p.cleared || []).includes(id)).length;
    const out = J.clearJobs([id], { by: 'owner' });
    const atHandOff = { told: told(), clearedOnDisk: !!(J.archivedById(id) || {}).clearedAt };
    g.landAll();
    const atLanding = { told: told(), clearedOnDisk: !!(J.archivedById(id) || {}).clearedAt };
    try { J.shutdown(); } catch { }
    return { cleared: (out.cleared || []).includes(id), atHandOff, atLanding };
  };
  const CL = await clearScene({ JobManager }, 'clear-told');
  ok(gateOf(CL.cleared) && CL.atHandOff.told === 0 && !CL.atHandOff.clearedOnDisk && CL.atLanding.told === 1 && verdictOf(CL.atLanding.clearedOnDisk), 'a clear of an ARCHIVED record is told to every page when the archive holding it lands (once) — never at the hand-off, while the landed archive still reads the old words', CL);
  const CLT_A = "    clearMade = true; if (!archChanged || clearLanded) tellCleared();";
  ok(JSRC.split(CLT_A).length === 2, 'control setup: the clear\'s one broadcast, at the archive\'s landing, is found once');
  const CLX = await clearScene(MJb.load('src/jobs.js', anchored(JSRC, CLT_A, "    clearMade = true; tellCleared();   /* MUTANT: told at the hand-off */", 'archive-clear-told-early'), 'archive-clear-told-early'), 'cleartoldx');
  ok(CLX.atHandOff.told >= 1 && !CLX.atHandOff.clearedOnDisk, 'CONTROL (told at the hand-off, in a copy): the pages are told «cleared» while the archive on disk still holds the old words (red)', CLX.atHandOff);
  // (13) A LIVE JOB REMOVED WHOSE STALE ARCHIVED COPY A CRASH LEFT: the copy is hidden while it is taken out — never an archived row for
  // the job just removed. RED: not hidden
  const staleScene = (Mod, tag) => {
    const g = gatedJobsWriter();
    const d = mkDir('jobs-archive-stale-' + tag); const recs = seedDone();
    fs.writeFileSync(path.join(d, 'jobs.json'), JSON.stringify(recs)); fs.writeFileSync(path.join(d, 'job-notifications.json'), '{}');
    fs.writeFileSync(path.join(d, 'jobs-archive.json'), JSON.stringify([{ ...recs[0], archivedAt: 1, archivedWhy: 'done' }]));   // the crash's state: one record in both files
    const J = new Mod.JobManager({ dataDir: d, broadcast: () => { }, notifyUser: () => ({ ok: true }), log: () => { }, archivePolicy: () => policy, writer: g.W, logsSweep: { bootDelayMs: 3600e3 } });
    J.init(); g.landAll();
    const AF = path.join(d, 'jobs-archive.json'), id = recs[0].id;
    const r = J.rm(J.jobs.get(id));
    const inFlight = { removed: !!(r && r.ok) && !J.jobs.has(id), byId: !!J.archivedById(id), inList: J.archivedList().some((x) => x.id === id) };
    g.landAll();
    let inFile = null; try { inFile = JSON.parse(fs.readFileSync(AF, 'utf8')).some((x) => x.id === id); } catch { }
    const after = !!J.archivedById(id);
    try { J.shutdown(); } catch { }
    return { inFlight, inFile, after };
  };
  const ST = staleScene({ JobManager }, 'stale');
  ok(gateOf(ST.inFlight.removed) && !ST.inFlight.byId && !ST.inFlight.inList && ST.inFile === false && !ST.after, 'a live job removed whose stale archived copy a crash left: that copy is hidden while it is taken out (never an archived row for the job just removed), and out of the file at its landing', ST);
  const STK_A = "      this._archiveTakingOut.add(job.id);\n      const w = this._writeArchive(";
  ok(JSRC.split(STK_A).length === 2, 'control setup: the removal\'s hiding of its stale copy is found once');
  const STX = staleScene(MJb.load('src/jobs.js', anchored(JSRC, STK_A, "      /* MUTANT: the stale copy not hidden */\n      const w = this._writeArchive(", 'archive-stale-shown'), 'archive-stale-shown'), 'stalex');
  ok(STX.inFlight.byId === true, 'CONTROL (not hidden, in a copy): the job just removed shows as an archived row until the take-out lands (red)', STX.inFlight);
  // (14) THE ✕'s THREE NEW REFUSALS REACH THE PANEL AS ITS OWN WORDS: being removed (409), live (409), not durable (503) — each by its
  // code to t() words with zh and ja, never the server's English (jobAction EVALUATED). RED: a mapping cut
  const PANEL = fs.readFileSync(path.join(ROOT, 'src/lib/jobs-panel.js'), 'utf8');
  const I18N = { zh: fs.readFileSync(path.join(ROOT, 'src/lib/i18n-zh.js'), 'utf8'), ja: fs.readFileSync(path.join(ROOT, 'src/lib/i18n-ja.js'), 'utf8') };
  const jobActionOf = (src) => { const at = src.indexOf('\nasync function jobAction('); return at < 0 ? '' : src.slice(at + 1, src.indexOf('\n}\n', at + 1) + 2); };
  const toastsFor = async (src) => {
    const body = jobActionOf(src); if (!body) return null;
    const out = {};
    for (const [code, status] of [['being-removed', 409], ['live', 409], ['not-durable', 503]]) {
      const toasts = [];
      const f = new Function('t', 'fetchJson', 'showToast', 'showConfirmDialog', 'openInteractWindow', 'isCleared', 'clearedText', 'budgetRefusalPersonWords', 'stopWaitsWords', `${body}; return jobAction;`)(
        (k) => k, async () => ({ error: `the server's own English (${code})`, code, status }), (m) => toasts.push(m), async () => true, () => { }, () => false, () => '', () => '', stopWaitsWords);
      await f({}, { id: 'jb-0000aaaa', name: 'x' }, 'rm', () => { });
      out[code] = toasts[0] || null;
    }
    return out;
  };
  const inLang = (lang, k) => { const at = I18N[lang].indexOf(JSON.stringify(k) + ': "'); if (at < 0) return false; const v = I18N[lang].slice(at + JSON.stringify(k).length + 3, I18N[lang].indexOf('"', at + JSON.stringify(k).length + 3)); return /[぀-ヿ一-鿿]/.test(v); };
  const PW = await toastsFor(PANEL);
  ok(gateOf(PW) && verdictOf(Object.values(PW).every((w) => w && !/the server's own English/.test(w) && inLang('zh', w) && inLang('ja', w))), 'the ✕\'s three new refusals (being removed, live, not durable) reach the panel as its own words, each with zh and ja — never the server\'s English', PW);
  for (const code of ['being-removed', 'live', 'not-durable']) {
    const MAP = `  if (act === 'rm' && r?.error && r.code === '${code}') r.error = t(`;
    ok(PANEL.split(MAP).length === 2, `control setup: the panel's «${code}» words are found once`);
    const PWX = await toastsFor(PANEL.replace(MAP, "  if (false) r.error = t("));
    ok(gateOf(PWX) && verdictOf(/the server's own English/.test(PWX[code] || '')), `CONTROL (the «${code}» mapping cut, in a copy): the panel shows the server's English (red)`, PWX);
  }
  // (15) THE SWEEP's ANSWER ON ITS EARLY RETURNS TOO: nothing due, every due record already handed — answered at once, never left to a
  // caller's bound. RED: the early answer cut
  const earlyScene = async (Mod, tag) => {
    const { g, J } = await scene(Mod, tag);
    let a1 = null; J.archiveSweep({ now: T0, answer: (x) => { a1 = x; } });                     // nothing due yet
    J._unread.archive = { code: 'EIO', why: 'a stand-in', at: Date.now() };
    let a3 = null; J.archiveSweep({ now: T0 + 25 * H, answer: (x) => { a3 = x; } });             // a refusal: the archive unread
    J._unread.archive = null;
    J.archiveSweep({ now: T0 + 25 * H });                                                        // hands every due record
    let a2 = null; J.archiveSweep({ now: T0 + 25 * H + 1, answer: (x) => { a2 = x; } });          // every due record handed already
    g.landAll(); try { J.shutdown(); } catch { }
    return { a1, a2, a3 };
  };
  const EA = await earlyScene({ JobManager }, 'early');
  ok(gateOf(EA.a1) && gateOf(Array.isArray(EA.a1.archived)) && EA.a1.archived.length === 0 && gateOf(EA.a2) && gateOf(Array.isArray(EA.a2.archived)) && EA.a2.archived.length === 0 && gateOf(EA.a3) && EA.a3.failed === 'archive-unread', 'the sweep answers its early returns at once (nothing due; every due record already handed; a refusal) — never left to a caller\'s bound', EA);
  const EA_A = "    const early = (x) => { if (answer) {";
  ok(JSRC.split(EA_A).length === 2, 'control setup: the sweep\'s early answer is found once');
  const EAX = await earlyScene(MJb.load('src/jobs.js', anchored(JSRC, EA_A, "    const early = (x) => { if (false) {   /* MUTANT: the early answer cut */", 'archive-early-unanswered'), 'archive-early-unanswered'), 'earlyx');
  ok(EAX.a1 === null && EAX.a2 === null && EAX.a3 === null, 'CONTROL (the early answer cut, in a copy): a sweep that moves nothing never answers — its caller waits out its own bound (red)', EAX);
  // (15b) …and at the stop: a sweep whose archive lands after the engine ended answers «ended» (its records stay the store's). RED: cut
  const sweepEnded = async (Mod, tag) => {
    const { g, J, AF } = await scene(Mod, tag);
    let a = null; J.archiveSweep({ now: T0 + 25 * H, answer: (x) => { a = x; } });
    J.shutdown(); g.land(AF);
    return { a };
  };
  const SE = await sweepEnded({ JobManager }, 'sweep-ended');
  ok(gateOf(SE.a) && SE.a.ended === true && SE.a.archived.length === 0, 'a sweep whose archive lands after the engine ended still answers — «ended», nothing released', SE);
  const SE_A = "ended: () => early({ archived: [], ended: true }), ";
  ok(JSRC.split(SE_A).length === 2, 'control setup: the sweep\'s ended answer is found once');
  const SEX = await sweepEnded(MJb.load('src/jobs.js', anchored(JSRC, SE_A, "/* MUTANT: the ended answer cut */ ", 'archive-sweep-ended-unanswered'), 'archive-sweep-ended-unanswered'), 'sweependedx');
  ok(SEX.a === null, 'CONTROL (the ended answer cut, in a copy): the sweep\'s caller is never answered (red)', SEX);
  // (16) HOLD ONE, ITS ORDER: the cap's dropped records' log folders go only once the archive that no longer names them landed AND
  // jobs.json's save after it — the remover is asked at THAT landing, never at the archive's. RED: asked at the archive's landing
  const CAP = Number((JSRC.match(/const ARCHIVE_CAP = (\d+)/) || [])[1]) || 2000;
  const capScene = async (Mod, tag) => {
    const g = gatedJobsWriter();
    const d = mkDir('jobs-archive-cap-' + tag);
    fs.writeFileSync(path.join(d, 'jobs.json'), JSON.stringify(seedDone())); fs.writeFileSync(path.join(d, 'job-notifications.json'), '{}');
    const own = fx.jobs[0];
    fs.writeFileSync(path.join(d, 'jobs-archive.json'), JSON.stringify(Array.from({ length: CAP }, (_, i) => ({ id: 'jb-c' + String(i).padStart(7, '0'), kind: 'task', name: 'old-' + i, state: 'done', owner: own.owner, access: own.access, runs: [{ startedAt: 1000 + i, endedAt: 2000 + i }], archivedAt: 3000 + i, archivedWhy: 'done' }))));   // full: the next sweep's records push the oldest out
    const J = new Mod.JobManager({ dataDir: d, broadcast: () => { }, notifyUser: () => ({ ok: true }), log: () => { }, archivePolicy: () => policy, writer: g.W, logsSweep: { bootDelayMs: 3600e3 }, recLineMax: 8192, recReadBoundMs: 60e3 });
    J.init(); g.landAll();
    const asked = []; J._logsWhole = (ids) => { asked.push(ids.slice()); return Promise.resolve({ gone: ids }); };   // the remover, asked
    const AF = path.join(d, 'jobs-archive.json'), JF = path.join(d, 'jobs.json');
    await firstRead(J); await (J.archiveReady({ now: T0 + 25 * H }) || null);   // row B-1ec1 slice A (主开发 r14284 C): the archive's records read as the pass reads them
    let ans = null; J.archiveSweep({ now: T0 + 25 * H, answer: (x) => { ans = x; } });
    g.land(AF);                                                   // the archive lands — jobs.json's save not yet
    const atArchive = { asked: asked.length, dropped: ans ? ans.dropped : null, sweep: ans };   // the sweep's whole answer: a refused one («archive-unread») asks nobody and looks like a control that caught nothing (主开发 r16173)
    g.land(JF);                                                   // jobs.json's save lands
    const atStore = { asked: asked.flat().length };
    try { J.shutdown(); } catch { }
    return { atArchive, atStore };
  };
  const CP = await capScene({ JobManager }, 'cap');
  ok(CP.atArchive.dropped > 0 && CP.atArchive.asked === 0 && CP.atStore.asked === CP.atArchive.dropped, `the cap's ${CP.atArchive.dropped} dropped records' log folders are handed to the remover only once jobs.json's save landed after the archive — none at the archive's landing`, CP);
  const CAP_A = "this._ride(this.file, 'the archive cap\\'s dropped records', () => this._logsWhole(ids));";
  ok(JSRC.split(CAP_A).length === 2, 'control setup: the dropped folders riding jobs.json\'s landing are found once');
  const CPX = await capScene(MJb.load('src/jobs.js', anchored(JSRC, CAP_A, "this._logsWhole(ids);   /* MUTANT: at the archive's landing */", 'archive-cap-early'), 'archive-cap-early'), 'capx');
  ok(CPX.atArchive.asked === 1, 'CONTROL (asked at the archive\'s landing, in a copy): the folders go while jobs.json still lists their records — a crash then leaves records without their logs (red)', CPX.atArchive);
  // (17) HOLD TWO: the hub's stop with an archive HANDED and not landed (the REAL store writer, the stop's own order) — the exit's rank-0
  // pass lands it whole with its step inside (the records' release), jobs.json's save goes in the last pass: after the stop each record is
  // in ONE file. RED: the release on a later turn — after the stop the records are in both
  const stopScene = async (Mod, tag) => {
    const d = mkDir('jobs-archive-stop-' + tag);
    fs.writeFileSync(path.join(d, 'jobs.json'), JSON.stringify(seedDone())); fs.writeFileSync(path.join(d, 'job-notifications.json'), '{}');
    const w = SWr.create({ log: { warn() { }, log() { }, error() { } }, graceMs: 5000 });
    const J = new Mod.JobManager({ dataDir: d, broadcast: () => { }, notifyUser: () => ({ ok: true }), log: () => { }, archivePolicy: () => policy, writer: w, logsSweep: { bootDelayMs: 3600e3 }, recLineMax: 8192, recReadBoundMs: 60e3 });
    J.init(); w.flushSync();
    await firstRead(J); await (J.archiveReady({ now: T0 + 25 * H }) || null);   // row B-1ec1 slice A (主开发 r14284 C): the archive's records read as the pass reads them
    const h = J.archiveSweep({ now: T0 + 25 * H }); const ids = h.handed || [];
    // server.js's stop, in one synchronous run: beginExit, the rank-0 flush, the engines' shutdown, the last exit flush
    w.beginExit(); w.exitFlush({ only: 'rank0' }); try { J.shutdown(); } catch { } w.exitFlush();
    const list = (f) => { try { const v = JSON.parse(fs.readFileSync(path.join(d, f), 'utf8')); return Array.isArray(v) ? v : (v && v.jobs) || []; } catch { return null; } };
    const A = list('jobs-archive.json'), S = list('jobs.json');
    try { w.stop(); } catch { }
    return { sweep: h, handed: ids.length, inArch: A ? ids.filter((id) => A.some((r) => r.id === id)).length : null, inStore: S ? ids.filter((id) => S.some((r) => r.id === id)).length : null };
  };
  const SP = await stopScene({ JobManager }, 'stop');
  ok(SP.handed > 0 && SP.inArch === SP.handed && SP.inStore === 0, `the hub's stop with an archive handed and not landed: the exit lands it whole, its records released inside it and jobs.json saved after — each of the ${SP.handed} in ONE file`, SP);
  const SPX = await stopScene(MJb.load('src/jobs.js', anchored(JSRC, NOW_A, "    this._ride(this.archiveFile, 'the archive', () => { setImmediate(step); }, { timeoutMs: replyMs, answer: reply });   // MUTANT: the release on a later turn\n", 'archive-release-later'), 'archive-release-later'), 'stopx');
  ok(SPX.inArch === SPX.handed && SPX.inStore === SPX.handed, 'CONTROL (the release on a later turn, in a copy): the stop lands the archive but its records are never released — in BOTH files after it (red)', SPX);
  // (18) THE CLEAR DOOR WAITS FOR ITS OWN ARCHIVE WRITE: «Clear content…» of an archived job through record-clear — no answer while the
  // archive holding the clear is not on disk (jobs.json and the notices landed), answered at its landing. RED: the archive's sequence not
  // passed (record-clear, in a copy) — answered «cleared» before the words left the disk
  const RCSRC = fs.readFileSync(path.join(ROOT, 'src/server/record-clear.js'), 'utf8');
  const doorScene = async (RCmod, tag) => {
    const { g, J, d, AF } = await scene({ JobManager }, tag);
    J.archiveSweep({ now: T0 + 25 * H }); g.landAll(); g.landAll();
    const id = J.archivedList()[0].id;
    const RCs = RCmod.create({ getJobs: () => J, log: () => { } });
    let ans = null; RCs.clearMany([{ kind: 'job', id }], { caller: { role: 'owner' }, answer: (r) => { ans = r; } });
    const JF = path.join(d, 'jobs.json'), NF = path.join(d, 'job-notifications.json');
    // r4362: the clear's own awaits end when it ASKS its writes' durability (a wait on jobs.json and the notices: the fact), never 20 turns
    await factOf(() => g.waitersOf(JF) >= 1 && g.waitersOf(NF) >= 1, `${tag}: the clear asked its writes' durability`);
    g.land(JF); g.land(NF);
    // then: the two durability answers ran INSIDE land() and the clear's answer to them is in memory — drained, never 5 turns; a clear
    // that waits for its archive has asked the archive's durability too (said beside the verdict: waitsOnArchive)
    await drained();
    const beforeArchive = ans, waitsOnArchive = g.waitersOf(AF);
    g.land(AF);
    if (beforeArchive === null) await factOf(() => ans !== null, `${tag}: the clear answered at the archive's landing`);
    try { J.shutdown(); } catch { }
    return { beforeArchive, waitsOnArchive, atLanding: ans && { ok: ans.ok, cleared: ans.cleared, notOnDisk: !!ans.notOnDisk } };
  };
  const DR = await doorScene(require(path.join(ROOT, 'src/server/record-clear.js')), 'door');
  ok(DR.beforeArchive === null && gateOf(DR.atLanding) && gateOf(DR.atLanding.ok) && DR.atLanding.cleared === 1 && !DR.atLanding.notOnDisk, 'a person\'s «Clear content…» of an ARCHIVED job is answered only once the archive holding the clear landed — not when jobs.json and the notices did', DR);
  const DOOR_A = "name === 'jobs' && (touched.archiveSeq || touched.spillSeq) ? { archiveSeq: touched.archiveSeq || 0, spillSeq: touched.spillSeq || 0 } : undefined";   // 主开发 r9404: the history's rewrite rides the same door
  ok(RCSRC.split(DOOR_A).length === 2, 'control setup: record-clear passing the archive\'s sequence is found once');
  const DRX = await doorScene(MJb.load('src/server/record-clear.js', anchored(RCSRC, DOOR_A, "undefined /* MUTANT: the archive's sequence not passed */", 'record-clear-no-archive-seq'), 'record-clear-no-archive-seq'), 'doorx');
  ok(DRX.beforeArchive !== null, 'CONTROL (the archive\'s sequence not passed, in a copy of record-clear): «cleared» is answered while the archive on disk still holds the words (red)', DRX);
  // (19) THE ✕ PAST THE LANDING's BOUND: through the route, 503 «not-durable» at its bound while the archive is not on disk; a repeat
  // meanwhile 409 «being-removed»; and the removal still lands by itself (the row gone, the pages told). RED: the bound cut (in a copy)
  const routeScene = async (mod, tag) => {
    const bd = mkDir('jobs-archive-bound-' + tag), own = fx.jobs[0];
    const arc = { id: 'jb-b0d0e001', kind: 'task', name: 'bound-one', state: 'done', owner: own.owner, access: own.access, runs: [{ startedAt: T0 - 3 * H, endedAt: T0 - 2 * H }], archivedAt: T0 - H, archivedWhy: 'done' };
    fs.writeFileSync(path.join(bd, 'jobs.json'), '[]'); fs.writeFileSync(path.join(bd, 'job-notifications.json'), '{}'); fs.writeFileSync(path.join(bd, 'jobs-archive.json'), JSON.stringify([arc]));
    const broadcasts = []; const B = boot(bd, { broadcasts, mod });
    const g = gatedJobsWriter(); B.jm.d.writer = g.W; B.jm.d.rmReplyMs = 60;
    const r1 = await B.call('POST', '/api/jobs/:id/:act', { params: { id: arc.id, act: 'rm' } });
    const r2 = await B.call('POST', '/api/jobs/:id/:act', { params: { id: arc.id, act: 'rm' } });
    const listedMeanwhile = !!B.jm.archivedById(arc.id);
    g.land(path.join(bd, 'jobs-archive.json'));
    const gone = !B.jm.archivedById(arc.id), told = broadcasts.some((m) => JSON.stringify(m).includes(arc.id) && /removed/.test(JSON.stringify(m)));
    try { B.jm.shutdown(); } catch { }
    return { r1: { status: r1.status, code: r1.body && r1.body.code }, r2: { status: r2.status, code: r2.body && r2.body.code }, listedMeanwhile, gone, told };
  };
  const RO = await routeScene(wiring, 'route');
  ok(RO.r1.status === 503 && RO.r1.code === 'not-durable' && RO.r2.status === 409 && RO.r2.code === 'being-removed' && gateOf(RO.listedMeanwhile) && gateOf(RO.gone) && verdictOf(RO.told), 'the ✕ past its landing\'s bound, through the route: 503 «not-durable» while the archive is not on disk, a repeat 409 «being-removed», and the removal still lands by itself — the row gone, the pages told', RO);
  const WSRC19 = fs.readFileSync(path.join(ROOT, 'src/server/jobs-wiring.js'), 'utf8');
  const RO_A = "const r = jm.rmArchived(rec.id, (x) => { if (x.error) return res.status(x.notDurable ? 503 : 400).json({ error: x.error, ...(x.notDurable ? { code: 'not-durable' } : {}) });";
  ok(WSRC19.split(RO_A).length === 2, 'control setup: the route\'s «not durable» answer is found once');
  const ROX = await routeScene(MJb.load('src/server/jobs-wiring.js', anchored(WSRC19, RO_A, "const r = jm.rmArchived(rec.id, (x) => { if (x.error) return res.status(400).json({ error: x.error });   /* MUTANT: the route's not-durable cut */", 'wiring-not-durable-cut'), 'wiring-not-durable-cut'), 'routex');
  ok(ROX.r1.status === 400 && !ROX.r1.code, 'CONTROL (the route\'s «not durable» cut, in a copy of the wiring): the person reads a plain failure for a removal that still lands (red)', ROX.r1);
  const boundScene = async (Mod, tag) => {
    const { g, J, AF } = await scene(Mod, tag); J.d.rmReplyMs = 60;
    J.archiveSweep({ now: T0 + 25 * H }); g.landAll(); g.landAll();
    const id = J.archivedList()[0].id; let ans = null;
    const bounds0 = g.boundsOf(AF);   // r4362: the reply bounds armed before this ✕ (the scene's own sweeps)
    J.rmArchived(id, (x) => { ans = x; });
    // r3796 (B-7e49): the bound's OWN TURN is the fact — a timer of the bound's length set after the ✕ fires after the bound's timer (Node
    // runs timers of one length in the order they were set), then the answer's own turns: the answer is there (r2255 (4)), or a copy
    // with no bound has given none — read at the bound, never at a 1 s clock
    await new Promise((r) => setTimeout(r, J.d.rmReplyMs));
    await factOf(() => ans !== null || g.boundsOf(AF) === bounds0, `${tag}: the ✕'s answer at its bound (its bound armed answers; none armed for it, none can)`);   // r4362: the fact, never 10 turns
    const atBound = ans;
    let later = null; J.logsGone(id, 60e3).then((x) => { later = x; });   // r1963: a later ask, the write still not landed
    await drained();   // answered AT ONCE from memory (logsGone's map), or it waits with the write — r4362: every microtask run, never «10 turns»
    const laterAtOnce = later;
    g.land(AF); try { J.shutdown(); } catch { }
    return { atBound, later: laterAtOnce };
  };
  const BD_A = "{ onLanded: () => atLanding(this._rmLanded(id)), replyMs, ended,";
  ok(JSRC.split(BD_A).length === 2, 'control setup: the ✕\'s reply bound is found once');
  const BD = await boundScene({ JobManager }, 'bound');
  ok(gateOf(BD.atBound) && BD.atBound.notDurable === true && gateOf(BD.later) && BD.later.pending === true, 'the ✕\'s reply comes at its bound while the archive is not on disk — «not durable», never a wait for ever; and a later logsGone() for it says «pending» at once (r1963)', BD);
  const BDP_A = "if (!r.ok && this._logsGone.get(id) === handed) this._logsGone.set(id, Promise.resolve({ pending: true })); ";
  ok(JSRC.split(BDP_A).length === 2, 'control setup: the ✕\'s bound turning logsGone «pending» is found once');
  const BDP = await boundScene(MJb.load('src/jobs.js', anchored(JSRC, BDP_A, "/* MUTANT: logsGone waits with the write */ ", 'archive-gone-waits'), 'archive-gone-waits'), 'gonewaitsx');
  ok(BDP.later === null, 'CONTROL (the bound\'s «pending» cut, in a copy): a later logsGone() waits with a write that has not landed — no answer (red)', BDP);
  const BDX = await boundScene(MJb.load('src/jobs.js', anchored(JSRC, BD_A, "{ onLanded: () => atLanding(this._rmLanded(id)), replyMs: null /* MUTANT: no bound */, ended,", 'archive-rm-unbounded'), 'archive-rm-unbounded'), 'boundx');
  ok(BDX.atBound === null, 'CONTROL (the bound cut, in a copy): the person\'s ✕ is not answered while the storage holds the write (red)', BDX);
  // (20) A ✕ WHOSE REMOVAL LANDS AFTER THE ENGINE ENDED (the round's lens 1): its log folder is left to the clean-up's own pass — SAID,
  // and logsGone answers «still being deleted». RED: unsaid
  const endedScene = async (Mod, tag) => {
    const { g, J, AF, logs } = await scene(Mod, tag);
    J.archiveSweep({ now: T0 + 25 * H }); g.landAll(); g.landAll();
    const id = J.archivedList()[0].id;
    J.rmArchived(id, () => { }); J.shutdown(); g.land(AF);
    await drained();   // r2001: asked LATE, after every promise of the landing settled (the landing's steps ran in land(); r4362: drained, never «20 turns»)
    let lg = null; J.logsGone(id, 60e3).then((x) => { lg = x; });
    await drained();   // answered at once from memory, never a wait (r4362: drained, never «10 turns»)
    return { said: logs.filter((l) => l.includes(id) && /its removal landed after the jobs engine ended/.test(l)).length, logsGone: lg };
  };
  const EN = await endedScene({ JobManager }, 'ended');
  ok(EN.said === 1 && gateOf(EN.logsGone) && EN.logsGone.pending === true, 'a ✕ whose removal lands after the engine ended is SAID once — its log folder left to the clean-up\'s own pass — and logsGone answers «still being deleted» at once', EN);
  const END_A = "replyMs, ended, answer:";
  ok(JSRC.split(END_A).length === 2, 'control setup: the ✕\'s ended words are found once');
  const ENX = await endedScene(MJb.load('src/jobs.js', anchored(JSRC, END_A, "replyMs, /* MUTANT: unsaid */ answer:", 'archive-ended-unsaid'), 'archive-ended-unsaid'), 'endedx');
  ok(ENX.said === 0, 'CONTROL (unsaid, in a copy): the folder is left with no word (red)', ENX);
}

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
