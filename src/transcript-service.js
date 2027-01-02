'use strict';
/**
 * TranscriptService — ONE interface over the transcript parse stack
 * (R3 step 1 of docs/design-three-tier.md, pure refactor, server-hosted).
 *
 * Reading a conversation used to be a composite copy-pasted per endpoint:
 * refresh the remote cache (?host=) → warm the parse worker → prefer the live
 * session's normalizer (only once _historyLoaded) else rebuild from the
 * merged JSONL+buffer → answer page/turnmap/search/status/taskState; plus the
 * huge-file seek family (gapInfo/slab/full search/full turnmap) with its own
 * copy of the host-refresh dance. Three copies of the normalizer dance and
 * two of the host refresh lived in routes/sessions.js alone.
 *
 * THIS INTERFACE IS THE FUTURE DEVICE OP SCHEMA (`transcript.*`): when the
 * daemon hosts the same service next to the bytes, each method below becomes
 * an op and the orchestrator keeps calling the same shapes — locally
 * in-process (device #0, CS amendment #2), remotely over the mux. Keep
 * methods transport-neutral: refs in, plain serializable results out.
 *
 * ref = { backend, sessionId, cwd?, host? }
 */
const fs = require('fs');
const { LINE_BOUND } = require('./line-bound.js');   // row B-54e3: the rescue's line bound (its lines go through the one carry on the rescue's worker, 主开发 r10792 P1)
const { kindOf } = require('./device-acts.js');   // PURE
/** row B-0577: A HISTORY NOBODY LOOKED AT — that machine's Hub automation list held the hub's own look back. Said on the reader `sm` as every refused
 *  history is (its notLoaded marks), after its records are read: the kept copy's are drawn, and the history is not loaded by them */
const NOT_LOOKED = 'not-looked';
function markNotLooked(sm) {
  sm.raw();
  if (sm.notLoaded) return;
  Object.assign(sm, { notLoaded: 'transcript_reader_restarting', notLoadedStorage: false, notLoadedRetryAt: null, notLoadedReaderGone: false, notLoadedNotKnown: false, notFound: false, notLoadedReaderCause: NOT_LOOKED, notLoadedDetail: null });
}
const STANDS = require('./copy-stands.js');   // B-1309 step A: the copies of paired machines' files that stand still
let rescueLineBound = LINE_BOUND;   // tests only (_setRescueLineBoundForTest)
const {
  findSessionJsonlPath, isSubagentMessage, warmSessionJsonlAsync,
} = require('./session-store');
const { createMessageManager } = require('./normalizers');
const {
  findCodexSessionJsonlPath, jsonlGapInfoAsync, readJsonlLineRangeAsync,
  scanJsonlUserTurnsAsync, searchJsonlFull, NOT_READ_MAX,
} = require('./adapters/codex');
const { get: harnessOf } = require('./harnesses'); // S3: store.locate per harness

const DEVICE_HANDLE = '\u0000device:'; // opaque to the route; never a real path
// B-9a2e (round w5vyt4hhv's second small): THE HUB'S OWN READ FOR A PAIRED MACHINE runs under the device road's gate — an async scope
// the PURE sent-provenance module reads through its installed getter (setGate): the record answers only the ids the device road
// would have been handed (src/sent-provenance.js passes). Installed once; a read for this hub's own conversation has no scope.
const _readGate = new (require('async_hooks').AsyncLocalStorage)();
require('./sent-provenance.js').setGate(() => _readGate.getStore());
/** THE GATE, ONE helper: `fn` (a conversion of a paired machine's transcript done on the hub) runs under the device road's gate when
 *  `host` is set — the service's own fallback reads and the view-only attach (src/ws-handler.js) alike. → fn's value */
function gatedRead({ host = null, conv = null, from = null } = {}, fn) {
  if (!host || typeof conv !== 'string' || !conv) return fn();
  return _readGate.run({ conv, host, ids: require('./sent-provenance.js').idsFor(conv, Array.isArray(from) ? from : []) }, fn);
}
// lane chat-attachments-persist (the cut): pictures are read in ONE transcript worker of their own (its indexes are kept
// and extended there — one copy, never one per pool thread); inline (the pool down) the op answers «unavailable»
let _picturePool = null;
const PICTURES_ENDED_MAX = 6;   // threads that were ended at their deadline and still stand at a disk (row B-e5ba): one a conversation, and so many in all
const path = require('path');
const PICTURE_WORKER = path.join(__dirname, 'transcript-worker.js');   // a checkout constant (the device bundle has no such file)
function picturePool() {
  if (_picturePool) return _picturePool;
  // B-3b03: a bundle that ships no worker script (the device agent's single file) runs the op in place, as the release's inline
  // runner did there (`picture` on a main thread answers «unavailable» — the device answers its pictures through pictureHere); the
  // hub's checkout always has the script, so the hub never runs it in-main (its pool refuses: the route's 503 «finding»)
  if (!fs.existsSync(PICTURE_WORKER)) return (_picturePool = { inPlace: true, call: async (op, q) => (await require('./transcript-worker').runOp(op, q)).result });
  const { SafeFs } = require('./hub-pool').hubPool(PICTURE_WORKER);   // r2660 (B): the pool by a path the device build never follows
  _picturePool = new SafeFs({ workerPath: PICTURE_WORKER, name: 'transcript-picture', poolSize: 1, timeouts: { default: 120000 } });
  return _picturePool;
}
const stuckPictures = new Map();   // a conversation → what was asked of the thread that still stands for it
let heardPool = null;
/** the thread that was asked `payload` has really gone: that conversation's pictures are looked for again */
function heardOf(pool) { if (heardPool === pool || typeof pool.onWorkerEnded !== 'function') return; heardPool = pool; pool.onWorkerEnded((call) => { for (const [k, q] of stuckPictures) if (call && call.payload === q) stuckPictures.delete(k); }); }
const isDeviceHandle = (fp) => typeof fp === 'string' && fp.startsWith(DEVICE_HANDLE);
/** B-437e unit 1 B2: one page of the search on disk, read from ONE file of a conversation in several (`at`: { fp, from, lines }) → the page in the
 *  conversation's own lines; that file's start is not the conversation's: the next page goes on in the file before it. PURE */
function pageOver(at, x, before = null) {
  if (!at || !x || x.superseded || x.stopped) return x;
  const up = (n) => (Number.isFinite(n) ? n + at.from : n), end = at.lines === null ? null : at.from + at.lines;
  const more = !!x.more || at.from > 0;
  return { ...x, more, before: !more ? null : x.more ? (Number.isFinite(x.before) ? up(x.before) : before) : at.from,
    hits: (x.hits || []).map((h) => ({ ...h, line: up(h.line) })), covered: Array.isArray(x.covered) ? x.covered.map(up) : x.covered,
    notSearched: (x.notSearched || []).map((s) => ({ ...s, ...(s.from === undefined ? {} : { from: up(s.from) }), ...(s.to === undefined ? {} : { to: s.to === null ? end : up(s.to) }) })) };
}
// 主开发 r10041 line 7 / r10125 (lane bl-scratch) — THE RESCUE OFF THE LOOP: a person's Rescue made 8 synchronous calls on the hub's loop
// (an existence check, fuser under a 3 s bound, its stats, a WHOLE-FILE copy of the transcript for its backup — hundreds of MB, every
// person's hub frozen for it — the rename and its chmod). Now: the holder question goes through the HUB's STARTER (the restore's
// shape: src/server/child-starter.js — no fork of the hub, its bound, a child past it ended by the starter that holds it, by identity)
// and never touches a worker, so a fuser stuck on a storage folder holds no worker at all; the hub's own opens, the backup and the swap
// run on a pool of ONE worker of its own (src/transcript-rescue-worker.js — never the transcript pool, whose memory of a file's
// deadline would read a long copy's bound as that file's hang). The device agent's bundle carries neither (both asked by a COMPUTED
// path): the device never rescues (its agent names no rescue), and a process without the worker refuses by name.
const RESCUE_WORKER = path.join(__dirname, 'transcript-rescue-worker.js');
const STARTER = path.join(__dirname, 'server', 'child-starter.js');
/** r10990 W1: the starter's own guard (its answer may come this long after a request's bound) — read at the rescue, by the computed path (the
 *  device bundle never carries the starter) */
const starterGuardMs = () => { try { return Number(require(STARTER).GUARD_MS) || 2000; } catch { return 2000; } };
const RESCUE_BOUNDS = Object.freeze({
  holderMs: 3000,                    // fuser's bound (the starter answers «timed out» at it; its own guard after it: «no answer»)
  stuckForgetMs: 10 * 60000,         // a fuser that did not die at its bound: the file's next press is refused at once until it ends, this long at most
  floorMs: 30000, bytesPerMs: 20 * 1048576 / 1000,   // the backup's bound BY ITS SIZE: 30 s and 1 s for every 20 MB
  guardMs: 15000,                    // the pool's own deadline past the backup's bound (a worker stuck inside one read is ended by it)
  ownMs: 10000, swapMs: 60000,       // the hub's own opens; the swap (the temp's sync, its rename)
  endedKeepMs: 120000,               // an ended rescue's outcome stays in the sessions answer this long: every client's card leaves «Rescuing»
  // 主开发 r10792: EVERY STEP's BOUND IS THE HUB's — at it the shared word is set and the rescue ends there (its mark never waits on the
  // worker: THE MUST); the pool ends the worker `endMs` later (the word first, then the end — the ruling's order)
  endMs: 250,
  removeMs: 5000,                    // THE MUST: a removal after the mark is taken is bounded — past it «its removal was asked; a next press removes it by name»
  endingCap: 4,                      // P2: this pool's workers ended at a deadline whose thread has not exited (a dead folder holds each) — at this many, another conversation's press is refused by name
  // 主开发 r10557 R3: the REWRITE between the backup and the swap has its own bound — by its size, the backup's law (copyBoundOf): a
  // folder that dies under its read or its write ends the rescue there, said, its mark ended (never a card «Rescuing» until a restart)
});
const copyBoundOf = (size, b = RESCUE_BOUNDS) => Math.max(0, b.floorMs + Math.ceil(Math.max(0, Number(size) || 0) / b.bytesPerMs));
let _rescuePool = null;
function rescuePool() {
  if (_rescuePool) return _rescuePool;
  const hp = require('./hub-pool').hubPool(RESCUE_WORKER);
  if (!hp) return null;   // the device bundle: no rescue worker beside the code
  const { SafeFs } = hp;
  // r10557 M2: NO memory of a hung path (hungMs 0) — a rescue's next press is never refused by an earlier op's deadline; and ONE rescue
  // runs at a time (rescue() below), so each op's bound counts from when its own work begins, never while it waits behind another's
  _rescuePool = new SafeFs({ workerPath: path.join(__dirname, 'transcript-rescue-worker.js'), name: 'transcript-rescue', poolSize: 1, hungMs: 0, timeouts: { default: RESCUE_BOUNDS.swapMs } });
  // 主开发 r10792 L3: the pool counts a worker it ended at its deadline until its thread really exits, and says WHICH call it was running —
  // the file whose step that was hears its end HERE (its state stands until then)
  if (typeof _rescuePool.onWorkerEnded === 'function') _rescuePool.onWorkerEnded((c) => { const q = c && c.payload; if (!q) return; for (const w of [...PENDING.values()]) if (w.payload === q) w.heard('its thread exited'); });
  return _rescuePool;
}
// ONE RESCUE OF A FILE AT A TIME (r10125 (iii)): a press while one runs is refused by name; its end stays readable (rescuesView) so
// every client showing that card leaves «Rescuing» with the outcome — this process's, whatever service asked
const RESCUES = new Map();   // fp → { state: 'running' | 'ended', since, sessionId, endedAt, outcome }
const STUCK = new Map();     // fp → { at }: a fuser past its bound that has not ended yet (its own mark: only its own late end clears it)
// 主开发 r10792 L3 / P2: A FILE WHOSE LAST RESCUE STEP HAS NOT RETURNED — its bound passed, its thread still in the disk's hands. The file's
// state stands until that step is heard to end (its late answer, or the exit of the worker the pool ended at its deadline: the pool's
// own count and hook); a RESCUE press of that file is refused by name meanwhile (a START or a RESUME never is — the card's words say
// what to do); then ONE look says which file stands, told once on its card
const PENDING = new Map();   // fp → { step, since, payload, heard(why) }
// 主开发 r10990 (REQUIRED): THE LATE STEPS ARE THE REST OF THAT RESCUE — they obey ONE RESCUE AT A TIME: a late look (and its removal) waits
// while any rescue runs (it starts from that rescue's end), then HOLDS the same guard while it runs — a press meanwhile is refused by name
// with its latest end, the same file's press too. The file's «last step has not returned» state is cleared only AFTER the late look has
// set its outcome, never before
const LATE_JOBS = [], LATE_GUARD = new Map();   // fp → { sessionId, since, latest } while its late steps run
const lateMsOf = (b) => b.ownMs + b.removeMs + 2 * b.endMs;   // a late look's own bound: its look, its removal, two ends
/** r11055 F3: the late looks still queued — their bounds, summed (what a press must wait past the running rescue's end) */
const queuedLateMs = () => LATE_JOBS.reduce((n, j) => n + lateMsOf(j.ctx.b), 0);
/** B-ae8c (主开发 r11789 / r11953): THE JOURNAL NAMES A CONVERSATION BY ITS ID — the rescue's lines say «conversation <its session id>»,
 *  the id Properties shows under ID with its copy control (src/lib/session-props.js), never the transcript file's own name */
const convIdWords = (mark) => (mark && mark.sessionId ? `conversation ${mark.sessionId}` : 'a conversation');
function drainLate() {
  if (LATE_GUARD.size || [...RESCUES.values()].some((m) => m.state === 'running')) return;
  const job = LATE_JOBS.shift(); if (!job) return;
  const { ctx, step, why, w } = job, { fp, mark, b } = ctx;
  LATE_GUARD.set(fp, { sessionId: mark.sessionId, since: Date.now(), latest: Date.now() + lateMsOf(b) });
  lateLook(ctx, step, why).catch((e) => {
    const said = (e && e.message) || String(e);
    console.warn(`[transcript] rescue: the late look at the transcript of ${convIdWords(mark)} failed (${said})`);
    // r11055 F5: AN OUTCOME ON EVERY ROAD — the look's own failure is the late word, set before the file's pending state leaves
    if (mark.outcome && mark.outcome.pending) { mark.outcome = { ...mark.outcome, late: `rescue: the rescue's ${step} answered late, and the look at which file stands failed (${said}) — press Rescue again to look`, lateOk: false, lateAt: Date.now(), pending: false }; mark.endedAt = Date.now(); RESCUES.set(fp, mark); }
  }).finally(() => { LATE_GUARD.delete(fp); if (PENDING.get(fp) === w) PENDING.delete(fp); drainLate(); });
}
const hhmmss = (ms) => new Date(ms).toISOString().slice(11, 19);
function rescuesView(now = Date.now(), keepMs = RESCUE_BOUNDS.endedKeepMs) {
  const out = {};
  for (const [fp, m] of RESCUES) {
    if (m.state === 'ended' && now - m.endedAt > keepMs) { RESCUES.delete(fp); continue; }
    if (!m.sessionId) continue;
    out[m.sessionId] = m.state === 'ended' ? { state: 'ended', since: m.since, endedAt: m.endedAt, outcome: m.outcome } : { state: 'running', since: m.since };
  }
  return out;
}
const refused = (message, code, extra = {}) => Object.assign(new Error(message), { code }, extra);
const RESCUE_NOTHING = 'nothing was done, the transcript is as it was';
/** THE HOLDER CHECK's no-answer, ONE SENTENCE A CAUSE (r10125 line 3 (a)): an answer is fuser's own exit 0 or 1 (the restore's law,
 *  src/server/boot-restore.js); anything else is NO answer, never «nobody» — a writer's later lines must never fall into a file nobody
 *  reads. The tool absent is named, with what the rescue needs it for and where it comes from; every other cause says pressing again may answer */
function noAnswerWords(r, b) {
  const could = 'whether a process still writes this transcript could not be told';
  const again = `${RESCUE_NOTHING}; pressing Rescue again may answer`;
  if (r.started === false && String(r.error || '') === 'ENOENT') return { code: 'holder-tool-absent', words: `rescue: this machine has no fuser — the rescue needs it to tell whether a process still writes this transcript before it rewrites it (the shipped image carries it; a bare install may not: install it, the psmisc package, then press Rescue again) — ${RESCUE_NOTHING}` };
  if (r.timedOut) return { code: 'holder-no-answer', words: `rescue: fuser did not answer within ${b.holderMs / 1000} s and was ended at its bound (a storage folder that does not answer can hold it) — ${could}; ${again}` };
  if (r.unknown || r.rejected) return { code: 'holder-no-answer', words: `rescue: the hub's starter gave no answer for fuser — ${could}; ${again}` };
  if (r.started === false) return { code: 'holder-no-answer', words: `rescue: fuser could not be started (${r.error || 'its start failed'}) — ${could}; ${again}` };
  if (r.signal) return { code: 'holder-no-answer', words: `rescue: fuser was ended (${r.signal}) before it answered — ${could}; ${again}` };
  if (r.overflow) return { code: 'holder-no-answer', words: `rescue: fuser's answer passed its bound of output — ${could}; ${again}` };
  return { code: 'holder-no-answer', words: `rescue: fuser failed (its exit ${r.code == null ? 'without a number' : r.code}) — ${could}; ${again}` };
}
/** fuser of `fp` through the hub's starter → the pids it named ([] = nobody); a refusal by name for anything else. A fuser past its bound
 *  that does not die (a storage folder) is the starter's to end; until it ends (its late exit), the same file's next press is refused at
 *  once — never a second stuck fuser — for `stuckForgetMs` at most */
async function holdersOf(fp, { ask = null, b = RESCUE_BOUNDS } = {}) {
  const stuck = STUCK.get(fp);
  if (stuck && Date.now() - stuck.at < b.stuckForgetMs) throw refused(`rescue: the last fuser asked about this transcript (at ${hhmmss(stuck.at)} UTC) has still not ended — the storage it reads does not answer; ${RESCUE_NOTHING}; pressing Rescue again once it has ended may answer`, 'holder-stuck');
  STUCK.delete(fp);
  const run = ask || ((bin, args, o) => require(STARTER).childStarter().run(bin, args, o));
  // 主开发 r10557 M1: THE MARK AND ITS CLEARING ARE HEARD IN THE ORDER THEY HAPPEN. The starter calls onTimeout synchronously, before it reads
  // its next line — the late exit may stand in the same read (src/server/child-starter.js settle): the mark is made THERE, and its late end
  // clears only its own mark. A road that calls no onTimeout (the starter's old road) is marked after the answer — never once its end came
  let r = null, mark = null, ended = false;
  const markStuck = () => { if (!mark && !ended) { mark = { at: Date.now() }; STUCK.set(fp, mark); } };
  // r10792 R4: A MARK NEVER SAYS «has still not ended» OF A TOOL THAT IS GONE — a fault of the starter loses the end of what it held
  // (`onLost`): the mark ends with it (the next press asks again)
  const ends = () => { ended = true; if (mark && STUCK.get(fp) === mark) STUCK.delete(fp); };
  try { r = await run('fuser', [fp], { timeoutMs: b.holderMs, capture: true, maxBuffer: 64 * 1024, onTimeout: markStuck, onLateExit: ends, onLost: ends, ...(process.env.PATH != null ? { envAdd: { PATH: process.env.PATH } } : {}) }); }
  catch (e) { r = { rejected: String((e && e.message) || e) || 'rejected' }; }
  r = r && typeof r === 'object' ? r : { unknown: true };
  if (r.timedOut) markStuck();
  if (r.started !== false && !r.unknown && !r.timedOut && !r.overflow && !r.rejected && (r.code === 0 || r.code === 1)) {
    if (r.code === 1) return [];
    const pids = (String(r.stdout || '').match(/\d+/g) || []).map(Number).filter((n) => n > 0);
    return pids.length ? pids : [0];   // a holder it named without a number is a holder
  }
  const w = noAnswerWords(r, b);
  throw refused(w.words, w.code);
}
/** THE HUB's OWN PID IS LEFT OUT ONLY WHERE IT READS THE FILE (r10125 (i)): the worker reads the kernel's record of each of this
 *  process's opens of it (its device and inode; /proc/self/fdinfo «flags»). Open for writing = a holder, said as the hub's own; where it
 *  cannot tell (no /proc, a record it cannot read, none found) = a holder too, said so */
async function hubOwnOpens(fp, run, b, tail) {
  let o = null;
  try { o = await run('ownOpen', { fp }, { timeoutMs: b.ownMs }); }
  catch (e) { o = { known: false, why: `its look did not answer (${(e && (e.code || e.message)) || e})` }; }
  if (o && o.known && !o.write) return;
  if (o && o.known) throw refused(`rescue: this hub itself has this transcript open for writing (${o.write} open${o.write > 1 ? 's' : ''} in its own process) — ${tail}; press Rescue again once that write has ended`, 'hub-writes');
  throw refused(`rescue: this hub itself has this transcript open and could not tell whether for reading or for writing (${(o && o.why) || 'no answer'}) — ${tail}; pressing Rescue again may answer`, 'hub-holds-unknown');
}
async function noHolder(fp, { run, ask, b, tail = RESCUE_NOTHING }) {
  const pids = await holdersOf(fp, { ask, b }).catch((e) => { throw Object.assign(e, { message: e.message.replace(RESCUE_NOTHING, tail) }); });
  const others = pids.filter((p) => p !== process.pid);
  if (others.length) throw refused(`a process is still writing this transcript — terminate the session first, then rescue (${others[0] > 0 ? `process ${others.join(', ')}` : 'fuser named a holder'}; ${tail})`, 'holder');
  if (pids.includes(process.pid)) await hubOwnOpens(fp, run, b, tail);
}
const partsOf = (e) => ({ stage: null, sizeNow: null, copied: 0, cleared: [], closeFaults: [], bytesRead: null, tmpGone: null, ...((e && e.params) || {}), ...(e && e.stage ? { stage: e.stage, sizeNow: e.sizeNow == null ? null : e.sizeNow, copied: e.copied || 0, cleared: e.cleared || [], ...(e.bytesRead != null ? { bytesRead: e.bytesRead } : {}), ...(e.tmpGone != null ? { tmpGone: !!e.tmpGone } : {}), ...(Array.isArray(e.closeFaults) ? { closeFaults: e.closeFaults } : {}) } : {}) });
/** 主开发 r10792: ONE RESCUE's STEPS on its worker — each bounded by the HUB: at the bound the shared word is set (the worker reads it as the
 *  last thing before its rename: L1) and the rescue ends there (THE MUST: its mark never waits on the worker); the call itself stays
 *  WATCHED: the file's state «its last step has not returned» (L3) stands until it answers or its thread is heard to exit, then ONE look */
function rescueSteps(fp, run, pool, b, mark) {
  const word = new SharedArrayBuffer(4);
  const ctx = { fp, run, pool, b, mark, word, tmp: null, at: null, tmpId: null, backup: null };
  ctx.endWord = () => { try { Atomics.store(new Int32Array(word), 0, 1); } catch { } };
  ctx.watch = (name, call, q) => {
    const w = { step: name, since: Date.now(), payload: q, done: false };
    w.heard = (why) => { if (w.done) return; w.done = true; LATE_JOBS.push({ ctx, step: name, why, w }); drainLate(); };   // r10990: the rest of that rescue, one at a time
    PENDING.set(fp, w);
    // its answer (late), or — where the pool ended its worker at the deadline — the pool's hook at that thread's exit (rescuePool)
    call.then(() => w.heard('it answered late'), (e) => { if (pool && e && e.safeFsTimeout && !e.notTaken && !e.neverStarted) return; w.heard('it answered late'); });
  };
  ctx.step = (name, op, payload, boundMs) => {
    const q = { ...payload, ended: word };
    // r10792 P2: a pool whose one worker was just ended at a deadline is restarting it (its backoff) and answers `no-worker` meanwhile —
    // another conversation's step WAITS for the fresh worker (as the pool's own folder rule does, every 100 ms), within its own bound:
    // never refused as «no worker» while the dead folder's thread stands under the cap
    const t0 = Date.now();
    const once = () => Promise.resolve().then(() => run(op, q, { timeoutMs: Math.max(1, boundMs - (Date.now() - t0)) + b.endMs }))
      .catch((e) => { if (e && e.code === 'no-worker' && Date.now() - t0 < boundMs) return new Promise((res) => setTimeout(res, 100)).then(once); throw e; });
    const call = once();
    let timer = null;
    const atBound = new Promise((_, rej) => { timer = setTimeout(() => { ctx.endWord(); rej(Object.assign(new Error(`its ${name} did not answer within its bound`), { atBound: true, step: name, boundMs })); }, boundMs); });   // never unref'd: cleared when the step settles
    return Promise.race([call, atBound]).then((v) => { clearTimeout(timer); return v; }, (e) => {
      clearTimeout(timer);
      if (e && (e.atBound || (e.safeFsTimeout && !e.notTaken && !e.neverStarted))) ctx.watch(name, call, q);
      throw e;
    });
  };
  return ctx;
}
/** 主开发 r10792 L3: THE LATE LOOK — a step that had not returned is heard to end: ONE look says which file stands, told ONCE on the
 *  card (the mark's outcome gains its late word and a new end); its temp, if it stands, removed (bounded) */
async function lateLook(ctx, step, why) {
  const { fp, mark, b } = ctx, bk = ctx.backup ? path.basename(ctx.backup) : null;
  let words, ok = false;
  // r10990 W5: a late look that failed for another reason than its bound says so — in the journal, once, and on the card (never silence
  // with the file's state cleared); one that met its bound is watched again (that look is the file's step now)
  const looked = async (q) => {
    const t0 = Date.now();
    try { return { lk: await ctx.step('late look', 'look', q, b.ownMs) }; } catch (e0) {
      let e = e0;
      // r11055 F4: queued behind a rescue that ended at its bound, the look was rejected when the pool ended that worker (never started) —
      // asked ONCE more, on the fresh worker, inside its own bound
      if (e && (e.neverStarted || e.notTaken) && Date.now() - t0 < b.ownMs) { try { return { lk: await ctx.step('late look', 'look', q, b.ownMs - (Date.now() - t0)) }; } catch (e1) { e = e1; } }
      if (e && (e.atBound || (e.safeFsTimeout && !e.notTaken && !e.neverStarted))) return { watched: true };
      const why2 = (e && (e.code || e.message)) || String(e);
      console.warn(`[transcript] rescue: the late look at the transcript of ${convIdWords(mark)} could not be made (${why2})`);
      return { failed: why2 };
    }
  };
  if (!ctx.tmp) {
    words = `the rescue's ${step} answered late — nothing of it was written; ${step === 'backup' ? 'a next press removes what its copy left by its names and copies afresh' : 'this transcript can be rescued again'}`;
    if (step === 'backup' && ctx.backup) {   // r10990 W4: a backup that finished late beside the file is the person's: named, and kept
      const r = await looked({ fp, tmp: ctx.backup });
      if (r.watched) return;
      if (r.lk && r.lk.tmp) words = `the rescue's backup answered late — its copy finished beside the transcript (${bk}); it is yours and it is kept; nothing else was written, the transcript is as it was`;
      else if (r.failed) words += ` (whether its copy finished could not be looked at: ${r.failed})`;
    }
  } else {
    const r = await looked({ fp, tmp: ctx.tmp });
    if (r.watched) return;
    const lk = r.lk;
    const same = (x, y) => !!x && !!y && x.dev === y.dev && x.ino === y.ino;
    if (r.failed) words = `the rescue's ${step} answered late, and the look at which file stands could not be made (${r.failed}) — press Rescue again to look; its backup is kept: ${bk}`;
    else if (same(lk.at, ctx.tmpId)) { words = `the rescue's ${step} answered late: the rewritten transcript took its place when its folder answered (its backup is kept: ${bk})`; ok = true; }
    else if (same(lk.at, ctx.at) && lk.at.size === ctx.at.size) words = `the rescue's ${step} answered late: nothing was replaced — the transcript is as it was (its backup is kept: ${bk})`;
    else if (!lk.at) words = `the rescue's ${step} answered late: no file stands under the transcript's name now (its backup is kept: ${bk})`;
    else words = `the rescue's ${step} answered late: the file under the transcript's name is neither the one the rescue began with nor its rewrite (its backup is kept: ${bk})`;
    if (lk && lk.tmp) {
      const rm = await ctx.step('removal', 'remove', { names: [ctx.tmp] }, b.removeMs).catch((e) => ({ refused: e }));
      words += rm && !rm.refused && !(rm.faults || []).length ? '; its temp was removed' : removalWords(rm, 'its temp', b);
    }
  }
  mark.outcome = { ...(mark.outcome || { ok: false }), late: `rescue: ${words}`, lateOk: ok, lateAt: Date.now(), pending: false };
  mark.state = 'ended'; mark.endedAt = Date.now();
  RESCUES.set(fp, mark);   // told once more on its card (a new end), whatever the time since its first end
  console.log(`[transcript] rescue: the transcript of ${convIdWords(mark)} — ${words} (${why})`);
}
/** THE MUST's words for a removal after the mark is taken: removed (nothing said), or which of the two it was */
// r10990 W3: a removal REFUSED AT ONCE (its worker had been ended: never started) is said as that, never «did not answer within 5 s»
const removalWords = (rm, what, b) => (rm && rm.refused && (rm.refused.neverStarted || rm.refused.notTaken) ? `; ${what}'s removal was refused at once (the rescue's worker had been ended) — a next press removes it by name`
  : !rm || rm.refused ? `; ${what}'s removal was asked — its folder did not answer within ${Math.round(b.removeMs / 1000)} s; a next press removes it by name`
  : (rm.faults || []).length ? `; ${what} could not be removed (${rm.faults.join('; ')}) — a next press removes it by name` : '');
const mb = (n) => `${Math.round((Number(n) || 0) / 1048576)} MB`;
// a close the rescue's worker could not make is SAID with the rescue (test-fd-close-census: no close under an empty catch)
const saidCloses = (faults, mark) => { if (Array.isArray(faults) && faults.length) console.warn(`[transcript] rescue: a file it opened could not be closed beside the transcript of ${convIdWords(mark)} (${faults.join('; ')})`); };
const RANGE_BYTES = 4 * 1024 * 1024, RANGE_WAIT_MS = 10000, RANGE_LATE = Symbol('late');
const PAGE_WAIT_MS = 500;   // NOBODY WAITS LONGER THAN BEFORE (主开发 r17893): an older page waits this long for the one read of its file, and not at all where what is left of that read cannot be done in it (rangeCardsOf); the hub's own page is made then, and the read goes on for the next one. Half a second, for a page drawn so is put right while it stands (主开发 r18016 (2), src/lib/chat-view-seek.js _putRight). RANGE_WAIT_MS is the wait for the results of a page's calls
const FILE_FAULTS = new Set(['EACCES', 'EPERM', 'ENOENT', 'EIO', 'EISDIR', 'ENOTDIR', 'transcript-unreadable']);   // a range's failure that is the FILE's   // E4 stage 1: a range's records, the route's wait
const NOT_THERE = new Set(['ENOENT', 'ENOTDIR', 'ENAMETOOLONG', 'ELOOP']), SEARCH_HOLD_MS = 60000;   // r15241: a place with no file (the worker's own answer; a name no folder can hold and a link that ends nowhere, as the finder's look read them); a search that ran out its bound is not sent again for a minute
/** chat.hideEmptyHooks as the hub's own conversion reads it (server.js sets MessageManager.getSetting) — handed to the convert lane */
const hideEmptyHooksNow = () => { try { const MM = require('./message-manager').MessageManager; return !MM.getSetting || MM.getSetting('chat.hideEmptyHooks') !== false; } catch { return true; } };
const SEAM = require('./history-seam.js');   // PURE (E1, 主开发 r7068): the run rule every cut of the seam lands on
const ONCE = require('./read-once.js');   // PURE (row B-54e3): the lines a page of a window reads, where the file's repeats are told
const ABOUT_MAX = 8 * 1048576;   // …and the bytes of the lines read about a page of the range's cards (gapSlabAt)
const HAT = require('./history-at.js');   // PURE (E7 step one, 主开发 r9141): a record's place in its file, by its id
/** E1 (主开发 r7081 hold (b)): a paired machine that did not answer is a CAUSE, never an empty answer — a CODE WORD the page words
 *  in its own sentence; the machine's raw words went to the journal (tryDevice's warn), never to the page. */
const deviceRefusal = () => Object.assign(new Error('the paired machine did not answer this read'), { code: 'device-unreachable' });
/** THE SLAB's RESULTS ON A PAIRED MACHINE (主开发 r10681, lane lg-rewind) — law 2, ONE WAIT HANDED DOWN: the page's own wait is the
 *  machine's (the hub hands it; the agent takes it), never added to another, and never past the transcript op's own stall bound
 *  (src/agentd/client.js transcriptOp: 30 s with no chunk) less the answer's way back (5 s) */
const DEVICE_STALL_MS = 30000, DEVICE_WAIT_MAX = DEVICE_STALL_MS - 5000;
const deviceWaitOf = (ms) => Math.min(Number(ms) > 0 ? Number(ms) : RANGE_WAIT_MS, DEVICE_WAIT_MAX);
/** r10710 (iii): ON THE MACHINE the results' wait is counted from the ask's RECEIPT — the handed wait, never past DEVICE_WAIT_MAX less
 *  what the slab's own read took — so the whole answer leaves inside the op's clock (a slab read that took it all: refused at once) */
const agentWaitOf = (handed, elapsed) => Math.max(0, Math.min(deviceWaitOf(handed), DEVICE_WAIT_MAX - Math.max(0, Number(elapsed) || 0)));
/** law 3, WHAT A PERSON IS TOLD IS TRUE: the causes a machine says BY NAME as its slab's answer — the page's own words for each
 *  (src/routes/sessions.js: range-not-ready and transcript-unreadable its seam causes, the reader's refusal its own answer); any
 *  other failure of the machine's read is its history not read (transcript-unreadable), its words to the agent's journal.
 *  «device unreachable» stays only where the machine was not reached */
const NAMED_CAUSES = new Set(['range-not-ready', 'transcript-unreadable', 'transcript_reader_restarting']);
function namedRefusal(e, why = null) {
  const code = e && NAMED_CAUSES.has(e.code) ? e.code : 'transcript-unreadable';
  if (!(e && NAMED_CAUSES.has(e.code))) console.warn(`[transcript] a slab on this machine could not be read: ${(e && (e.code || e.message)) || e}`);
  return { refused: code, ...(why ? { why } : {}), ...(code === 'transcript_reader_restarting' ? { readerCause: e.readerCause || null, ...(e.readerDetail ? { readerDetail: e.readerDetail } : {}), why: e.why || why || null, retryAt: Number(e.retryAt) || null } : {}) };
}
/** r10710 (i): THE MACHINE's «why» IS ITS OWN FREE TEXT — bounded here before it enters a cause's words: plain text (control and line-
 *  separator characters as spaces), at most WHY_MAX characters. Where it reaches: the error's own words; for the reader's restart the
 *  route's 503 body (`error`, src/adapters/codex.js readerRefusedAnswer), which the page never shows — it words the refusal by its
 *  code and `readerCause` (src/lib/reader-words.js: a word it does not know says the general sentence); no journal line carries it.
 *  The reader cause is a short code word or none; the retry time is the hub's own (a machine's clock never sets it) */
const WHY_MAX = 160;
const plainWhy = (w) => (typeof w === 'string' && w ? (w.replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, WHY_MAX) || null) : null);
const causeWord = (w) => (typeof w === 'string' && /^[a-z][a-z-]{0,23}$/.test(w) ? w : null);
/** the hub's side of law 3: a machine's named refusal → that cause, thrown as the local road throws it */
function deviceCause(a) {
  const code = NAMED_CAUSES.has(a && a.refused) ? a.refused : 'transcript-unreadable', why = plainWhy(a && a.why);
  return Object.assign(new Error(`the paired machine could not answer this read (${code}${why ? `: ${why}` : ''})`), { code },
    code === 'transcript_reader_restarting' ? { readerCause: causeWord(a && a.readerCause), ...(a && a.readerDetail ? { readerDetail: detailWord(a.readerDetail) } : {}), why, storageHung: false, readerGone: false, retryAt: a && a.readerCause === 'too-large' ? null : Date.now() + 2000 } : {});   // B-574d: a record too large is final — no next try
}
/** E1: a local read of the transcript that failed is a cause too (a slab is never answered empty in its place); its words → the journal. */
/** E7 STEP TWO (主开发 r9479 (1), law 1 — A POSITION NAMES ITS FILE): THE MARK of the file a gap answer read — ONE opaque value the page
 *  only compares for equality and hands back: a short hash over the conversation id the PAGE NAMED (the route's ref) and the file's device and inode
 *  numbers; never a path, never the raw numbers. An append keeps it; an adoption (another conversation id) or a replaced file (another
 *  inode) changes it. */
const fileMark = (conv, dev, ino) => require('crypto').createHash('sha256').update(`${conv}\u0000${dev}\u0000${ino}`).digest('base64url').slice(0, 16);
/** the gap answer as the page may see it: the worker's `fid` taken out; the mark put in when asked (`mark`) */
const withMark = (gap, conv, mark) => { if (!gap || typeof gap !== 'object' || !gap.fid) return gap; const { fid, held, still, ...rest } = gap; return mark && fid && conv ? { ...rest, file: fileMark(conv, fid.dev, fid.ino) } : rest; };
const readRefusal = (e) => { console.warn(`[transcript] an older range could not be read: ${(e && (e.code || e.message)) || e}`); return Object.assign(new Error('the transcript could not be read'), { code: 'transcript-unreadable' }); };

const BULK = require('./bulk-read');   // B-cd4b r1062: the bulk mark's ONE place
// ── E4 (c) LINES 6–10 (主开发 r9514 / r9600, r18016): WHEN A CONVERSATION's PASS IS WALKED ──
// SINCE 主开发 r17700 / r17789 NOBODY CHOOSES IT, AND ONLY A CONVERSATION WITH AN OLDER PART IS WALKED: one whose list the hub holds from its
// file's first line is answered from memory alone (src/history-seam.js fromFirstLine; before its first load: the file's size, noOlderPart).
// THE WALK starts BEHIND the answer of a SHOWN window's attach (the page's own word, law a; an open waits for nothing of it) and at a person's first turn toward older history (the page
// asks once a load, the view within two viewports of its first card). ONE WALK A CONVERSATION (law b): every driver of a pass — an
// attach's walk, a first turn's, an older page — is registered here by the pass's own key (codex.js keys it by file,
// prefix and thread); an ask while one is in flight JOINS it and never drives a second. A PERSON's PAGE GOES FIRST (law c): a walk
// nobody waits on asks every page as a page (the pool serves any other job before a page: src/safe-fs.js _wait) until a person's ask
// joins it; from then its pages go first
const WALKING = new Map();   // the pass's key → { attended, why, at, pos, size, done }: the ONE driver in flight
const INFLIGHT = new Map();  // the pass's key → convert asks in flight (law b's own count: never two)
const WALK_COUNT = { drives: 0, joined: 0, twoAtOnce: 0, why: {} };
const PAGE_STATUS_MS = 250;  // how long an older page waits for the worker's word of what it holds of the pass (rangeCardsOf): part of the page's own wait
const WALK_RATE = 400e6;     // bytes a second, the judgement's unit: the pass's rate on test machine 1 in probe v4 (2026-12-05: 396–436 MB/s on its files). THE RATE FALLS AS THE RECORDS A MiB RISE: E8's measure of 2026-12-15 (run 76d5942df-20261215033302-box) read the walk at about 50–130 MB/s with 1 360 records a MiB, 70–210 at 805, 110–280 at 443 and 150–430 at 233 — this rate only at the thinnest, so where a list's records are counted the walk is judged by them (walkMsOf, 主开发 r17988)
// WHAT A WALK COSTS, IN MS (主开发 r17988): one part by the byte and one by the record, fitted to that measure (its eight cells within 15 per cent)
const WALK_MS = { MiB: 1.23, record: 0.0051 }, MIB = 1048576;
/** the walk of `bytes` of a file whose list has this stamp → ms, its records taken to stand as close as the list's own; a stamp that does not count them: by the one rate */
function walkMsOf(stamp, bytes) {
  const load = SEAM.loadOf(stamp), n = stamp ? stamp.records : NaN;
  return load && load.to > load.from && Number.isInteger(n) ? (bytes / MIB) * WALK_MS.MiB + bytes * (n / (load.to - load.from)) * WALK_MS.record : (bytes / WALK_RATE) * 1000;
}
const walkKey = (fp, prefix, threadId) => `${fp}\n${prefix || 'gap'}\n${threadId || ''}`;
const walkInputs = (threadId) => ({ sent: require('./sent-provenance.js').rowsOf(threadId) || [], hideEmptyHooks: hideEmptyHooksNow() });
/** law (a): the attach's own word, never inferred — `seen === true` only; this hub's own file, of a harness with a pass */
function wantsWalk({ seen, host, backend }) { return seen === true && !host && require('./history-pass.js').passable(backend || 'claude'); }
/** HAS THIS CONVERSATION AN OLDER PART, OR WILL IT HAVE ONE (主开发 r17789: a list held whole asks for no reading of its file)? `stamp`: a loaded list's own word; without one
 *  its first load decides, by the size (src/adapters/codex.js wholeAtLoad). ONE LOOK AT THE FILE, IN THIS PROCESS (主开发 r17893): the storage memory is asked first, so none is sent to a storage
 *  that does not answer. → null: it has; else why nothing is walked: 'held-whole', 'storage', 'no-file' */
async function noOlderPart(fp, stamp) {
  if (stamp) return SEAM.fromFirstLine(stamp) ? 'held-whole' : null;
  const C = require('./adapters/codex.js');
  if (C.fileStorageHung(fp)) return 'storage';
  const st = await statOnce(fp);
  return !st ? 'no-file' : C.wholeAtLoad(st.size) ? 'held-whole' : null;
}
function convertAsk(key, fp, backend, q, opts) {
  const n = (INFLIGHT.get(key) || 0) + 1; INFLIGHT.set(key, n); if (n > 1) WALK_COUNT.twoAtOnce++;
  const off = () => { const m = (INFLIGHT.get(key) || 1) - 1; if (m > 0) INFLIGHT.set(key, m); else INFLIGHT.delete(key); };
  let p;
  try { p = require('./adapters/codex.js').transcriptConvertAsync(fp, backend || 'claude', q, opts); } catch (e) { off(); return Promise.reject(e); }
  p.then(off, off);
  return p;
}
/** ONE DRIVER A PASS (law b): a driver in flight is joined (the wait bounded by `deadline`), then this one runs — never two at once.
 *  → { done } (this driver's answer) | { joined: true, late: true } (the wait ran out: the driver in flight goes on) */
async function walkTurn(key, why, make, { attended = false, deadline = Infinity } = {}) {
  for (let w; (w = WALKING.get(key));) {
    WALK_COUNT.joined++;
    const left = deadline - Date.now(); if (!(left > 0)) return { joined: true, late: true };
    if (attended) w.waiting++;   // a person's ask joins: the walk's pages go first WHILE it waits (law c; r9835 (c)) — counted once it waits (r9990: a join past its deadline never raises it)
    let t = null;
    const end = w.done.then(() => 'done', () => 'done'), out = await (left === Infinity ? end : Promise.race([end, new Promise((res) => { t = setTimeout(() => res('late'), left); })]));   // with no bound (rowsAbove) no timer: one that is told «Infinity» is over at once
    clearTimeout(t); if (attended) w.waiting--;   // r9835 (c): A PERSON's PRIORITY ENDS WITH THE PERSON's WAIT (done or given up)
    if (out === 'late') return { joined: true, late: true };
  }
  const w = { attended: !!attended, waiting: 0, why, at: Date.now(), pos: 0, size: 0, done: null };
  WALK_COUNT.drives++; WALK_COUNT.why[why] = (WALK_COUNT.why[why] || 0) + 1;
  WALKING.set(key, w);
  w.done = Promise.resolve().then(() => make(w));
  const end = () => { if (WALKING.get(key) === w) WALKING.delete(key); };   // r9835 MUST TWO: nothing remembered of a walk that ended
  w.done.then(end, end);
  return { done: w.done };
}
/** a walk nobody waits on (an attach's, a first turn's): joined at once when one is in flight; every page a page until a person joins */
const unattended = (w) => ({
  pageOf: () => !(w.waiting > 0),
  onPage: (m) => { if (m && Number.isFinite(m.pos)) { w.pos = m.walked ?? m.pos; if (Number.isFinite(m.size)) w.size = m.size; } },   // `walked`: a page of the line index, which the walk builds first, says how far the walk itself has come
});
function walkPass(fp, backend, { prefix, threadId, why, rows = null }) {   // `rows` = { byte, cwd } of a list that wants the rows of what stands above it (rowsAbove): where it begins, and the conversation's folder
  const key = walkKey(fp, prefix, threadId);
  return walkTurn(key, why, (w) => convertAsk(key, fp, backend, { kind: 'pass', prefix, threadId, ...(rows ? { rows: rows.byte, cwd: rows.cwd } : {}), ...(why === 'page' ? { person: true } : {}), ...walkInputs(threadId) }, unattended(w)), { attended: false, deadline: Date.now() });
}
/** THE ROWS OF WHAT STANDS ABOVE A LIST THAT BEGINS AT `byte` (主开发 r18345; src/walk-rows.js): the walk's, once it stands at the file's end, a portion at a time, each behind whoever drives that walk (law b). `on(part)`: false = no more of them.
 *  WHERE THEY FIND NO ROOM, all of them, in so long a file or beside other walks, THOSE OF THE NEWEST PART ALONE are asked for, from the first portion on (`near`: src/adapters/codex.js transcriptConvert; 主开发 r19331): what a whole load would hold in its list
 *  has its row at every size, and also where many conversations are opened at once: ONE SUCH WALK AT A TIME in the lane (`inNearLine`), whose rows go for no other walk's sake (passTrim). `to` = the end of what that list was read from (SEAM.loadOf): the size a whole load would have gone by. Of a list that was `short` alone: above one that was loaded as ever nothing of that part stands. `on(part, from)`:
 *  from 0 on a table begins.
 *  → null: all of them were handed over; else why not: 'over-budget' (the walk of so long a file is given up, or its rows), 'crowded' (there was no room for them beside other walks: a later ask may bring them), 'left' (`on` said so), 'no-answer' */
async function rowsAbove(fp, backend, { prefix, threadId, byte, cwd = '', to = null, short = false }, on) {
  const key = walkKey(fp, prefix, threadId), load = Number.isFinite(to) ? { load: to } : {};
  const portions = async (near) => {
    for (let from = 0; ;) {
      const part = await (await walkTurn(key, 'rows', (w) => convertAsk(key, fp, backend, { kind: 'rows', rows: byte, cwd, from, ...load, ...near, prefix, threadId, ...walkInputs(threadId) }, unattended(w)))).done;
      if (!part || part.overBudget || part.crowded) return !part ? 'no-answer' : part.crowded ? 'crowded' : 'over-budget';
      if (on(part, from) === false) return 'left';
      from += part.n;
      if (from >= part.of) return null;
    }
  };
  const word = await portions({});
  return short && (word === 'over-budget' || word === 'crowded') ? inNearLine(() => portions({ near: true })) : word;
}
let _nearLine = Promise.resolve();
const inNearLine = (go) => { const run = _nearLine.then(go); _nearLine = run.then(() => { }, () => { }); return run; };
/** a promise raced against a bound → its value, or undefined when the bound came first */
/** THE SLAB's RESULTS (主开发 r10436 / r10571, lane lg-rewind): the tool calls a slab's own records leave open — a tool_use whose
 *  tool_result is in none of them (a helper's sidechain records are no slab's) */
function openCallsOf(records) {
  const uses = [], done = new Set();
  for (const rec of records) {
    const c = rec && rec.message && Array.isArray(rec.message.content) ? rec.message.content : null; if (!c) continue;
    for (const b of c) { if (!b) continue; if (b.type === 'tool_use' && typeof b.id === 'string') uses.push(b.id); else if (b.type === 'tool_result' && typeof b.tool_use_id === 'string') done.add(b.tool_use_id); }
  }
  return [...new Set(uses.filter((id) => !done.has(id)))];
}
/** «still being read»: the page refused by name, its Retry answered from what the column kept (src/lib/history-causes.js) */
const notReadYet = () => Object.assign(new Error('the results of this page\'s calls are still being read'), { code: 'range-not-ready' });
/** r10682 R6: ONE ASK IN FLIGHT A FILE — fp → { key, p }: a press for the same page (its line, its calls) JOINS the ask that goes on;
 *  another page's ask waits for it to end (never two drivers of one file's column in one lane) */
const RES_ASKS = new Map();
const within = (p, ms) => { let t = null; return Promise.race([p, new Promise((res) => { t = setTimeout(() => res(undefined), Math.max(0, ms)); })]).finally(() => clearTimeout(t)); };
/** 主开发 r9835 MUST TWO, r9990 MUST A: the BYTES the WORKER HOLDS NOW of this file's pass — its own 'status' answers the pass's byte place (the next line's start; it creates and touches nothing), asked
 *  inside `ms`; a pass not held: 0. Null where nobody can say (a harness with no pass, a lane that refused), and undefined where the worker did not say inside the bound (it is busy, or was begun just now) */
async function heldNow(fp, backend, prefix, threadId, { ms = PAGE_STATUS_MS } = {}) {
  let r;
  try { r = await within(require('./adapters/codex.js').transcriptConvertAsync(fp, backend || 'claude', { kind: 'status', prefix, threadId }).catch(() => null), ms); } catch { r = null; }
  if (r === undefined) return r;
  return !r || typeof r.held !== 'boolean' ? null : r.held && Number.isFinite(r.byte) ? r.byte : 0;   // bytes, as the file's size it is held against (never `at`: a line)
}
/** r9990 (a), r10056 (ii) (v): THE ATTACH's PLACE — asked of the HARNESS's store, never of its name, and READING NOTHING: its own
 *  place (`placeOf`; claude's: the path a find answered, else its folder's own path, computed — never statted: a path with no file
 *  fails at the one look at its size, noOlderPart), else its awaited
 *  locator (`locateAsync`; codex: the rollout index), else none. A store that THROWS rejects: the caller says «no-place», never «no-file» */
async function attachPlace(backend, conv, cwd) {
  const S = harnessOf(backend || 'claude').store || {};
  if (typeof S.placeOf === 'function') return S.placeOf(conv, cwd) || null;
  if (typeof S.locateAsync === 'function') return (await S.locateAsync(conv, cwd)) || null;
  return null;
}
/** r10056 (ii): ONE STAT A FILE IN FLIGHT — a shown attach's walk joins the stat of its file that has not answered yet; a hung mount
 *  holds ONE threadpool stat a file however many attaches come (the place reads nothing) */
const STATS = new Map();
function statOnce(fp) {
  let p = STATS.get(fp);
  if (!p) { p = fs.promises.stat(fp).catch(() => null); STATS.set(fp, p); p.then(() => { if (STATS.get(fp) === p) STATS.delete(fp); }); }
  return p;
}
/** LINE 6 (law a): a SHOWN window's attach walks its conversation's pass — only when the PAGE stated that a person sees that window
 *  now (`seen`); an attach that states nothing walks nothing. → { walk } (a walk started) | { joined } (one was in flight) */
async function attachWalk({ backend = 'claude', conv = null, cwd = '', host = null, prefix, seen, stamp = null, fp: fpGiven = null, rows = null }) {   // `stamp`: of the list, where it is loaded
  if (!conv || !wantsWalk({ seen, host, backend })) return { walk: false };
  let fp = fpGiven;
  if (!fp) { try { fp = await attachPlace(backend, conv, cwd); } catch { return { walk: false, why: 'no-place' }; } }   // r10056 (v): a locator that threw is no «no-file»
  if (!fp) return { walk: false, why: 'no-file' };
  const none = await noOlderPart(fp, stamp); if (none) return { walk: false, why: none };
  const t = await walkPass(fp, backend, { prefix, threadId: conv, why: 'attach', rows });
  if (t.done) t.done.catch(() => { });
  return { walk: !t.joined, joined: !!t.joined, fp };
}
/** LINE 6, the second form: a person's first turn toward older history (the route's `walk=1`) walks the pass — joined if in flight */
async function firstTurnWalk({ fp, backend = 'claude', prefix, threadId, rows = null }) {
  if (!fp || isDeviceHandle(fp) || !require('./history-pass.js').passable(backend || 'claude')) return { walk: false };
  const t = await walkPass(fp, backend, { prefix, threadId, why: 'first-turn', rows });
  if (t.done) t.done.catch(() => { });
  return { walk: !t.joined, joined: !!t.joined, fp };
}
/** 主开发 r9835 (g), r18016: THE ROAD OF AN OLDER PAGE, the route's ONE decision: the range's cards, as the whole conversation draws them, wherever the harness has a pass and the file is this machine's,
 *  WHATEVER THE LIST BELOW IT WAS READ WITH: the pages are fitted to the list, never the list to them (src/history-pass.js rangeIn). Any other harness, a paired machine's file: E1's slab, and nothing is said of it.
 *  `told`: the asking page says that it reads the marks of an answer (`mark=1`, every page since .462). One of the release before, not loaded again yet, does not, nor whom its pages join (`meets`): the pages of the walk
 *  and the hub's own would stand mixed there, so it is answered as its own release answered it (主开发 r18081) */
function rangeRoad({ backend = 'claude', host = null, told = false, ceilLine }) {
  return !told || host || !require('./history-pass.js').passable(backend || 'claude') ? {} : { ranges: true, ceilLine };
}
// ── A COMPRESSED CODEX RECORD ON A PAIRED MACHINE (B-574d; 主开发 r15547 (1), r15562 lines 4–7) ──
// The machine's agent unpacks it in its own process (src/zst-plain.js, the one implementation). A machine that CANNOT (its Node is older)
// says so by name, and an older agent says nothing: it answers an empty page. Either way the hub reads its own copy of the record and
// unpacks that; only when no copy comes (the machine off, a record past the copy's 64 MB) does the page say the machine's word, with its
// Node's version and its name. Which conversations: remembered for a while, bounded — so the reads of one conversation take ONE road
const CANNOT_THERE_MS = 10 * 60000, CANNOT_THERE_MAX = 256;
const _cannotThere = new Map();   // «machine\nconversation» → { node, at }
const thereKey = (r) => `${r.host}\n${r.sessionId}`;
function cannotThereOf(r, now = Date.now()) {
  const k = thereKey(r), c = r.host ? _cannotThere.get(k) : null;
  if (c && now - c.at > CANNOT_THERE_MS) { _cannotThere.delete(k); return null; }
  return c || null;
}
function noteCannotThere(r, node) {
  const k = thereKey(r);
  _cannotThere.delete(k); _cannotThere.set(k, { node, at: Date.now() });
  if (_cannotThere.size > CANNOT_THERE_MAX) _cannotThere.delete(_cannotThere.keys().next().value);
}
const NODE_WORD = /^v?\d{1,3}\.\d{1,3}\.\d{1,4}$/;
/** what a refusal's sentence names, from a machine's answer: a version, a figure — shaped here, a machine's free text goes nowhere */
function detailWord(d, machine = null) {
  if (d && typeof d.node === 'string' && NODE_WORD.test(d.node)) return { node: d.node, ...(machine ? { machine } : {}) };
  const mb = Math.round(Number(d && d.maxMb));
  return mb > 0 && mb < 1e6 ? { maxMb: mb } : null;
}
/** one answer of the machine's agent, judged: it cannot unpack this record (said by name; or an OLDER agent's empty answer, believed only
 *  of a Node that can unpack) → undefined: the hub's own copy is read. REMEMBERED ONLY OF A RECORD KNOWN TO BE COMPRESSED (主开发 r15844;
 *  `kept`: the hub's own copy says it by its bytes, or the copy was refused for its size): «the file is there, no gap» is the ordinary answer
 *  for every small plain conversation, and it passes. Any other answer passes, its detail shaped. `kept` null: not known, of an agent too old to
 *  say it — no answer of its own is believed, and its age is the cause to name where no copy may answer (`tooOld`) */
async function deviceAnswer(r, method, answer, node, kept) {
  if (!answer || typeof answer !== 'object') return answer;
  if (answer.readerCause === 'cannot-unpack') { const d = detailWord(answer.readerDetail); noteCannotThere(r, (d && d.node) || node || null); return undefined; }
  if (kept && !answer.notLoaded && !answer.refused && typeof node === 'string' && NODE_WORD.test(node) && !require('./zst-plain.js').nodeUnpacks(node)) {
    const nothing = ['page', 'turnmap', 'searchIndexed'].includes(method) && Number(answer.total) === 0;
    if (nothing || (method === 'gapInfo' && answer.hasFile === true && !answer.gap)) {
      const packed = await kept();
      if (packed) noteCannotThere(r, node);
      if (packed === null) { r.agentOld = true; return undefined; }
      if (packed || nothing) return undefined;
    }
  }
  return answer.readerDetail ? { ...answer, readerDetail: detailWord(answer.readerDetail) } : answer;
}
/** A VIEW HISTORY's OWN LIST, as its attach begins it (src/ws-handler.js; E8 unit 11, 主开发 r16307): the stamp of what the reader handed on, the first bytes that stand there, the undelivered messages it holds, the place its records go to → the list (src/view-list.js), or null: no stamp, another file there meanwhile, or no
 *  answer of the reader, asked twice. Never throws */
async function ownListOf({ id, conv, cwd, stamp, recs = [], end = null, owed = false }) {
  if (!stamp || !Number.isFinite(stamp.byte) || stamp.ahead) return null;
  const ask = () => require('./session-store').viewHeadOf(conv, cwd, stamp.byte), head = await ask().catch(ask).catch(() => null);
  if (!head || !head.line || String(head.ino) !== String(stamp.ino) || String(head.dev) !== String(stamp.dev)) return null;
  return require('./hub-pool').hubOnly('view-list.js').viewList({ id, conv, cwd, start: stamp, size: head.size, head, end, recs, hide: hideEmptyHooksNow(), owed });
}
/** …and the browser's cards that were sent to its window after its answer (`cards`; `n` = the records it was drawn from): the list keeps them at the same places, or is let go (`cards` null:
 *  no place that stays, or the cards of a newer ask went to a window of this id) */
function lateInList(conv, mark, cards, n) {
  const ST = require('./session-store'), list = ST.viewListOf(conv, mark);
  if (list && !list.gone && !(cards && require('./hub-pool').hubOnly('view-list.js').late(list, cards, n))) ST.dropViewList(list);
}
function createTranscriptService({ activeSessions, createSessionMessages, hosts, loadLine = null, pictures = picturePool }) {
  // STAGE B (主开发 r7043, its ten lines 4 — memo 1 law 6): THE PER-REQUEST ROAD PASSES THE LOAD LINE. A view of a conversation whose
  // history is not loaded reads its whole tail into the main heap: it enters the hub's ONE line (`loadLine`, src/server/load-line.js —
  // the hub hands it; a device's service has none and reads as before) BEFORE its warm and its read, and holds the slot until its
  // conversion ends. ONE FLIGHT A CONVERSATION: a second request for the same conversation joins the first's read and its throwaway
  // manager (never a second read of one tail)
  const flights = new Map();
  // ── R3 SWITCHOVER (2.292.0): remote reads are served BY THE MACHINE THAT
  // HOLDS THE BYTES (the daemon's `transcript-op`, dark since 2.285.0 with a
  // byte-identical parity suite). The wire now carries parsed KBs instead of
  // multi-MB raw transcripts, which retires the whole partial-transfer
  // integrity class (2.187.0/2.188.1) for reads.
  // FALLBACK LADDER, per the design (never per-host, always per-op): device
  // op → the legacy fetch-to-data/remote-jsonl cache + local parse → honest
  // error. Capability-gated, so an un-upgraded daemon degrades silently.
  // LIVE SESSIONS DELIBERATELY SKIP THE DEVICE: the server owns the stdout
  // buffer overlay (the 2.74.0 position-preserving merge) and the live
  // normalizer, which the daemon-side service has no knowledge of — asking
  // the device there would drop the not-yet-flushed tail.
  let _devWarnedAt = 0;
  const LINED_OPS = new Set(['gapInfo', 'gapSlab', 'page', 'turnmap', 'searchIndexed']);   // answered from the line the machine's own loaded part begins at
  const BY_PLACE = new Set(['page', 'turnmap', 'searchIndexed']), OF_THE_LIST = new Set([...BY_PLACE, 'status', 'taskState']);   // counted in the list's places; read from the list at all
  const storeOf = (r) => { try { return harnessOf(r.backend || 'claude').store || {}; } catch { return {}; } };
  const runsIn = (r) => storeOf(r).messageRuns === true;   // does its file hold ONE message as several records (src/history-seam.js)
  const uncopied = (r) => { try { return storeOf(r).hostUnanswered?.(r.sessionId, r.host) || null; } catch { return null; } };   // why its last copy could not be had, or null
  /** its last copy could not be had (too large, not written here, not brought) AND none from before stands: the machine's own answer is the only one */
  const noCopyHere = async (r) => { if (!uncopied(r)) return false; try { return !(await searchPlace(r, storeOf(r))); } catch { return false; } };
  // B-9a2e part 1: the ops whose answer draws the person's own rows carry the rows VibeSpace noted for every id the read may consult
  // that the hub can name ({id: rows}, the PURE sent-provenance module's ONE helper sentFor — {} included, so the device never reads
  // an earlier op's rows) to an agent that names 'sent-rows'; an older agent is never sent a field it does not know
  const SENT_OPS = new Set(['page', 'turnmap', 'searchIndexed', 'gapSlab', 'fullTurnmap', 'folds']);
  // …and when the agent's answer names ids its read consulted with nothing handed (`unhanded` — that op's own: a fork the hub never
  // saw made) that the hub holds rows for and may hand (SP.mayHandMore: linked to this conversation, or never noted for a
  // conversation of another machine), ONE more ask hands them (first: never cut by the cap) and they are remembered for that
  // conversation's next reads (per machine: 4 ids, 256 conversations); a failed second ask leaves the first answer
  const sentMore = new Map();
  // a file it is drawn from became another one there and did not land here. Its records are read first, once in this hub's life: a window that
  // outlived a restart asks its older pages before any look
  const standsStill = async (r) => { if (!r.host) return false; try { await hosts?.standsKnown?.(r.host, r.backend, r.sessionId); } catch { } return STANDS.conversation(r.host, r.backend, r.sessionId); };
  const copyOfAnother = async (r, { drew = false } = {}) => { if (!r.host || typeof hosts?.copyIsOfAnother !== 'function') return false; try { return await hosts.copyIsOfAnother(r.host, r.backend, r.sessionId, { drew }); } catch { return true; } };   // not known counts as another's
  /** a window its machine's agent drew has no source here while the copy stands still — noted or not: a machine that went silent before any look
   *  leaves no note, and what the copy is of is then not known — so where the agent gives it nothing it is refused, by name */
  const notItsCopy = async (r) => r.byAgent && (await standsStill(r) || await copyOfAnother(r));
  /** …and its answer JUDGED (B-574d: deviceAnswer above): a conversation whose record that machine cannot unpack is read from the hub's copy — THE
   *  COPY OF THAT VERY RECORD. WHERE BOTH RULES MEET (a window its agent drew, whose record that machine then compressed and cannot unpack) the
   *  window's rule holds: a copy of another file is never its source (`notItsCopy`), because its cards, its count and its lines are of the file the
   *  agent read, and a page of another file beside them is a wrong page with nothing on it to say so. It is refused with that machine's own word
   *  (`cannotThereWhy`) till the compressed record has landed here: from then on the copy is of that record, and is read */
  async function tryDevice(r, method, params, { capParams = null, tooBig = false } = {}) {   // every caller hands what it adds BY NAME: `capParams` { cap, params, late } = asked only of an agent that names `cap` · `tooBig`: its copy was refused for its size — a plain record that long has a gap, so one with none is compressed
    if (cannotThereOf(r) && !otherNode(r)) return undefined;
    const met = {}, answer = await askDevice(r, method, params, { capParams, met });
    const judged = await deviceAnswer(r, method, answer, met.node, compressedOf(r) ? async () => tooBig || await packedThere(r, met) : null), noted = cannotThereOf(r);
    if (noted && !noted.record) noted.record = nodeOnRecord(r);
    return judged;
  }
  /** the Node that machine's record names (its agent's own word at its hello: src/hosts.js noteRuntime), or null */
  const nodeOnRecord = (r) => { try { return hosts.get(r.host).deviceRuntime.node || null; } catch { return null; } };
  /** that machine's Node is another one by now? What the one before could not unpack is forgotten, and it is asked again. Judged by the record alone, against what it said when
   *  the note was made: two agents of one machine may run on two Nodes, and the one that answered need not be the one the record names — that is no other Node, and would be one at every ask */
  const otherNode = (r) => { const c = cannotThereOf(r), now = nodeOnRecord(r), was = c && (c.record || c.node), bare = (v) => String(v).replace(/^v/, ''); if (!now || !was || bare(now) === bare(was)) return false; _cannotThere.delete(thereKey(r)); return true; };
  const compressedOf = (r) => { try { return harnessOf(r.backend || 'claude').store?.compressedRecords === true; } catch { return false; } };   // the harness's own word: its records may be kept compressed
  /** is the hub's own copy of the record compressed (its first bytes)? no copy here, or one that cannot be opened: not known to be */
  const copyPacked = async (r) => { try { const fp = await localTranscriptPathAsync(r); return !!fp && await require('./zst-plain.js').isZstFile(fp); } catch { return false; } };
  /** is the record itself, on that machine, a compressed one? The hub's copy says it OF THAT VERY RECORD: a window its agent drew past a copy of ANOTHER file
   *  (B-1309 step A) is told nothing by that copy's bytes. There an agent that names 'gap-parts' is believed — it says «cannot unpack» itself, the elder of
   *  the two words — and of one that does not name it nobody knows: null */
  const packedThere = async (r, met) => (r.byAgent && await copyOfAnother(r) ? (met.says ? false : null) : copyPacked(r));
  async function askDevice(r, method, params, { capParams, met }) {   // met.node: the Node its agent runs on · met.says: that agent says by name what it cannot unpack
    if (!r.host || !hosts?.deviceBounded) return undefined;
    // B-1309 step A: ONE WINDOW READS ONE SOURCE — the agent reads the machine's NEW file, the window was drawn from this hub's copy of the old
    // one. And the mirror of it (主开发 r16633): a window the AGENT drew, from the new file, says so with every ask (`byAgent`: `page` below) and
    // stays with it: the copy that was noted since is not what it was drawn from, nor is a history another page's load made of that copy
    if (!r.byAgent && (liveWithHistory(r) || await standsStill(r))) return undefined; // server-owned overlay wins
    if (r.since !== null && !r.end) return undefined;   // step A3: …the copy it was drawn from, whether that stands still or not; what is new at its end stays the agent's (every 2 s, no look of the hub's)
    let named = false;
    try {
      const dm = await hosts.deviceBounded(r.host, 6000, { by: r.by });
      if (!dm?.transcriptOp) return undefined;
      const hello = (await dm.connect?.())?.info, caps = hello?.capabilities;
      met.node = hello?.nodeVersion || null;
      if (!caps?.includes?.('transcript-op')) { r.agentOld = Array.isArray(caps); return undefined; }
      met.says = caps.includes('gap-parts');
      // E1 (主开发 r8119): the gap's info and slabs are asked ONLY of an agent that names 'gap-snap' (its ceiling and slabs keep the one
      // cut rule) — an older agent is never asked what its capabilities say it cannot do: the hub takes its own road on its own copy
      // (whose unstamped ceiling it snaps itself), so the copy's resident and the first slab agree
      if (LINED_OPS.has(method)) r.agentOld = (method.startsWith('gap') && !caps.includes('gap-snap')) || (runsIn(r) && !(met.says && (caps.includes('read-once') || !BY_PLACE.has(method))));   // …and that is the cause to name where no copy may answer (主开发 r16778 (5)), for the page, the map and the search as for the older lines
      if ((method === 'gapInfo' || method === 'gapSlab') && !caps.includes('gap-snap')) return undefined;
      // 主开发 r16099: 'gap-parts' = the rule as it is now. An agent without the word cuts a file with such messages (`messageRuns`) at another line than the
      // hub's copy (its first form), or nowhere (before it), and the window is drawn from the copy: what lay between was on neither side, and the
      // positions of its list are not the window's. Such an agent is asked only where no copy stands here (r16182): its answer is the only one
      // A RECORD IS READ ONCE (E8 unit B, 主开发 r16307): the hub's copy of this file does so, and one window is one list. An agent that names 'read-once' is asked by that rule (`once`); one
      // without the word counts every place, so what is counted in the list's places is asked of it only where no copy stands here, too: its answers are then one list among themselves
      if (LINED_OPS.has(method) && !(caps.includes('gap-parts') && (caps.includes('read-once') || !BY_PLACE.has(method))) && runsIn(r) && !(await noCopyHere(r))) return undefined;
      if (OF_THE_LIST.has(method) && caps.includes('read-once') && runsIn(r)) params = { ...(params || {}), once: true };
      if (capParams && caps.includes(capParams.cap)) { params = { ...(params || {}), ...capParams.params }; named = true; }   // r10681 law 1: never asked of an agent without the word
      const dref = { backend: r.backend, sessionId: r.sessionId, cwd: r.cwd }; met.asked = true;
      if (!SENT_OPS.has(method) || !caps.includes('sent-rows')) return await dm.transcriptOp(method, dref, params || {});
      const SPh = require('./sent-provenance.js'), key = `${r.host}\n${r.sessionId}`;
      const from = [...(sentMore.get(key) || []).filter((id) => SPh.mayHandMore(id, r.sessionId, r.host)), ...(liveSession(r)?.forkedFrom || [])];   // a remembered id passes the gate again at every read
      const sent = SPh.sentFor(r.sessionId, from), info = {}, t0 = Date.now();
      const answer = await dm.transcriptOp(method, dref, { ...(params || {}), sent }, info);
      const more = (info.unhanded || []).filter((id) => !Object.prototype.hasOwnProperty.call(sent, id) && (SPh.rowsOf(id) || []).length > 0 && SPh.mayHandMore(id, r.sessionId, r.host)).slice(0, 4);
      if (!more.length) return answer;
      const kept = (sentMore.get(key) || []).filter((id) => !more.includes(id));
      sentMore.delete(key); sentMore.set(key, [...more, ...kept].slice(0, 4));   // the next read hands them in its first ask
      while (sentMore.size > 256) sentMore.delete(sentMore.keys().next().value);
      // r10772 R3: ONE WAIT on this road too — the second ask is handed what is LEFT of the page's wait, never the whole again
      const left = named && Number(params && params.waitMs) > 0 ? { waitMs: Math.max(1, Number(params.waitMs) - (Date.now() - t0)) } : {};
      try { return await dm.transcriptOp(method, dref, { ...(params || {}), ...left, sent: SPh.sentFor(r.sessionId, [...more, ...from]) }); }   // the named ids first: never cut by the cap
      catch { return answer; }   // the first answer stands (today's for those ids)
    } catch (e) {
      if (met.asked && e && !e.code) r.failed = true;   // the machine's own word (src/agentd/client.js replyError): what the link or a clock ends has a code
      // Degradation must be VISIBLE (the swallowed-degrade lesson): one log
      // per minute, then the legacy path runs — never a silent hang.
      if (Date.now() - _devWarnedAt > 60000) {
        _devWarnedAt = Date.now();
        console.warn(`[transcript] device read failed for ${r.host} (${method}) — falling back to the transcript cache:`, e.message);
      }
      // r10710 (iii) / r10772 R2: «still being read» ONLY OF A MACHINE THAT ACKNOWLEDGED — the op's stall (src/agentd/client.js
      // transcriptOp: 30 s with nothing) is said only once the machine's ack came: a machine that answered is never «device
      // unreachable» on this road. The ack's own timeout (no ack in 60 s: nothing is being read) and a link lost (R1) say the release's words
      if (named && capParams.late && e && e.code === 'transcript-op-stalled') throw Object.assign(new Error('the paired machine answered after the read\'s own clock'), { code: capParams.late });
      return undefined;
    }
  }
  // Per-(host,session) throttle for the gap family: slabs hit this endpoint
  // once per scroll step, and old lines never change on an append-only file.
  const hostRefreshAt = new Map(), hostHeld = new Map();   // row B-0577: …and the name of its last look's refusal, where its list held it back
  const HOST_REFRESH_MS = 10000;

  const norm = (ref) => ({
    backend: ref.backend || 'claude',
    sessionId: ref.sessionId,
    cwd: ref.cwd || '',
    host: ref.host || null,
    by: ref.by,   // whose page asks (row B-1bcc): that machine is asked in that person's name
    memo: ref.memo && typeof ref.memo === 'object' ? ref.memo : null,   // ONE REQUEST, ONE READ (lane resume-all-paced L3 cure)
    webuiId: typeof ref.webuiId === 'string' && ref.webuiId ? ref.webuiId : null,   // B-952b smalls: the window's OWN conversation (a fork's)
    byAgent: ref.byAgent === true,   // B-1309 step A: the asking window was drawn by the machine's agent, past a copy of another file
    stepsLater: ref.stepsLater === true,   // a status whose asker shows no steps: a long look through the whole file for them is not waited for (主开发 r19447)
    agentOld: ref.agentOld === true,   // …and that agent, asked a moment ago, is too old for what was asked (`listFor`)
    once: ref.once === true,   // on a machine's agent: the asking hub reads a record once (tryDevice)
    names: ref.names === true,   // 主开发 r19488: the asking page says with each ask by position the name of the list its window was drawn from
    inList: SEAM.nameIn(ref.inList),   // …this one (src/history-seam.js listName)
    floorWord: ref.floorWord === true,   // E8 cut (ii) unit 11: the asking page reads that a list may begin at a floor (its window: webuiId)
    since: ref.host && ref.byAgent !== true && /^\d{1,16}$/.test(String(ref.rs || '')) ? Number(ref.rs) : null,   // B-1309 step A3: when the asking window's read of a paired machine's copy began; none of a window its agent drew, whatever mark it says: it is drawn from no copy
    end: ref.end === true,   // …and an ask at that window's END: what is newer than all it has
    gone: typeof ref.gone === 'function' ? ref.gone : null,   // B-cd4b r1093: the asker hung up — a door that replies to nobody consumes no mark
  });
  // B-952b: a LIVE conversation's reader gets the session's own id (its key in activeSessions — the webui id the hub spawned its
  // wrapper with): the wrapper's side file is BUFFERS_DIR/<that id>.json (codex: its plan — the Properties «Agent steps» — its
  // running tasks, model and usage; claude: its streaming flag, its start, and its task state FIRST when the wrapper holds todos), as
  // ws-handler's attach builds it — Properties and the chat answer alike. With no id the side file
  // was never read on these roads: a codex conversation's steps answered [] everywhere. A stopped one has no side file here (a
  // kill removes it), so it gets none, as before.
  const liveIdOf = (session) => { if (!session) return undefined; for (const [id, s] of activeSessions) if (s === session) return id; return undefined; };
  // the request's reader of this conversation (its memo's, else a fresh one), KEYED BY ROAD: the reader of a window its machine's agent drew is a stopped
  // conversation's, with no live id; the same request's status of a conversation that runs builds its own, with its id (its streaming flag, its task state)
  /** may the list made for this ask begin at the newest part of its file (主开发 r19488; src/server/short-load.js, the hub's alone)? The page that asks names its list from then on. `shortly`: this request's does */
  const shortLoad = () => require('./hub-pool').hubOnly('server/short-load.js');
  const mayShort = (r) => { const S = r.host || r.byAgent || r.once ? null : shortLoad(), s = S && liveSession(r); return !!S && !(s && s._fileCheckpoints === true) && S.viewWants({ sessionId: r.webuiId || (r.inList && r.inList.at) }); };
  const shortly = (r) => !!(r.memo && r.memo.short === true);
  const readerFor = (r, session) => {
    const k = r.byAgent && !session ? 'smAgent' : 'sm';   // …which `view` asks by no live list (B-1309 step A)
    if (r.memo && r.memo[k]) return r.memo[k];
    const sm = createSessionMessages(sessionShape(r, session), liveIdOf(session));
    if (r.memo) r.memo[k] = sm;
    return sm;
  };

  // B-952b smalls (主开发 03:40Z): the conversation the request NAMES first (`webuiId` — Properties sends it), then the first match ON
  // THE MACHINE the request names. While a fork shares its parent's thread id the one Properties window of that conversation key shows
  // the row the sidebar lists first (the newer one); the other routes name no webui id and take the first match
  /** Run `fn` (a conversion) under the device road's gate when `r` is a paired machine's conversation read HERE (the fallback). */
  const gateRun = (r, fn) => gatedRead({ host: r.host, conv: r.sessionId, from: liveSession(r)?.forkedFrom }, fn);
  const liveSession = (r) => {
    const sameConv = (s) => !!s && (s.backend || 'claude') === r.backend && (s.backendSessionId || s.claudeSessionId) === r.sessionId;
    if (r.webuiId) { const own = activeSessions.get(r.webuiId); if (sameConv(own)) return own; }
    for (const [, s] of activeSessions) {
      if (!sameConv(s) || (s.host || null) !== (r.host || null)) continue;
      return s;
    }
    return null;
  };
  // B-952b smalls: a reader's side file read OFF the loop before an answer reads it (every reader that keeps one has the loader:
  // claude's, codex's and the ACP reader — antigravity, opencode)
  const sideFileOf = async (sm) => { if (sm && typeof sm.loadWrapperMeta === 'function') { try { await sm.loadWrapperMeta(); } catch { } } return sm; };

  /** A live session whose normalizer already holds the FULL history — the
   *  only case where the server's in-memory view beats re-reading the file
   *  (and the only case that carries the un-flushed stdout tail). */
  const liveWithHistory = (r) => {
    const s2 = liveSession(r);
    return !!(s2?._normalizer && s2._normalizer.total > 0 && s2._historyLoaded);
  };

  /** B-1309 step A3: a file landed over a copy this window was drawn from since its read began — its places and lines count another file, so its
   *  ask is refused by name (`resident-moved`: the page draws it again). Judged before anything is read for it, and again before the answer
   *  goes: the ask's own look may be what lands the file. Asked of a paired machine's alone: a local ask waits no turn for it. `copyMovedNow`: what is known this moment, for an answer already in hand */
  const copyMovedNow = (r) => r.since !== null && STANDS.movedSince(r.host, r.backend, r.sessionId, r.since);
  async function copyMoved(ref) {
    const r = norm(ref);
    if (r.since === null) return false;
    try { await hosts?.standsKnown?.(r.host, r.backend, r.sessionId); await STANDS.recordsHome(r.host, r.backend, r.sessionId); } catch { }
    return copyMovedNow(r);
  }
  const COPY_MOVED = 'resident-moved';   // said by the name a list's move has: the window does the same, it draws itself again
  /** …BUT A LIVE CONVERSATION's LIST THAT THE HUB HOLDS UNDER THE VERY MARK ITS WINDOW SAYS is the list that window was drawn from, whatever landed since: its
   *  pages and its map are that list's, by its own places, and nothing of them is judged. One whose copy stands still keeps its list while another of its files
   *  lands (src/ws-handler.js takesBack), and judged, each of its pages would be refused for as long as this hub runs. The older lines and the search are read
   *  from the copies themselves: they stay judged. null: not held, or another mark */
  const heldUnder = (r) => { const s = r.since === null ? null : liveSession(r); return s && s._copyMark === r.since && liveWithHistory(r) ? s._normalizer : null; };
  /** ?host= transcript cache refresh. throttled=true is the gap-family mode.
   *  Returns an error MESSAGE (never throws): "no transcript" and "the
   *  machine holding it was unreachable" must stay distinguishable. */
  async function refreshRemote(r, { throttled = false } = {}) {
    if (!r.host || !hosts) return null;
    const key = `${r.host}:${r.sessionId}`, look = {};   // row B-0577: `r.held` — that machine's list held this ask's look back: nobody looked
    if (throttled) {
      const held = hostHeld.get(key);
      if (Date.now() - (hostRefreshAt.get(key) || 0) <= HOST_REFRESH_MS && !(held && kindOf(r.by) === 'human')) { r.held = held || null; return null; }   // …and a look held back is no answer: a person's ask is not told to wait for it
      hostRefreshAt.set(key, Date.now());
      if (hostRefreshAt.size > 512) hostRefreshAt.delete(hostRefreshAt.keys().next().value);
    }
    try {
      await hosts.fetchTranscript(r.host, r.backend || 'claude', r.sessionId, { by: r.by, look }); // descriptor store.remoteFind picks the find(1) expression + cache name (S3)
      return null;
    } catch (e) { return e.message; }
    finally { r.held = look.held || null; if (r.held) { hostHeld.set(key, r.held); if (hostHeld.size > 512) hostHeld.delete(hostHeld.keys().next().value); } else hostHeld.delete(key); }
  }
  /** row B-0577: the answer of an ask whose look was held back is drawn from the kept copy, and is «not looked at»: never a history that is loaded.
   *  This ask's alone (its copy of `v`), never the flight's that others joined; a live conversation's own loaded list needs no look */
  const asLooked = (r, v) => (!r.held || v.notLoaded || (v.session && v.session._historyLoaded) ? v : { ...v, notLoaded: 'transcript_reader_restarting', notLoadedInfo: { storageHung: false, readerGone: false, readerCause: NOT_LOOKED, retryAt: null, notKnownYet: false } });

  function sessionShape(r, session) {
    return session || {
      backend: r.backend,
      backendSessionId: r.sessionId,
      claudeSessionId: r.backend === 'claude' ? r.sessionId : null,
      cwd: r.cwd,
      host: r.host || '',   // r8097 (3): the machine whose «did not answer» note this load reads
      once: r.once,
      buffer: '',
    };
  }

  /** The normalizer dance, ONE home: prefer the live session's normalizer —
   *  but only once the WS attach loaded full history into it (_historyLoaded;
   *  after a restart processLive fills it with partial buffer data first, and
   *  serving that truncated history/search/turnmap to a handful of buffer
   *  messages) — else rebuild from the merged JSONL+buffer view. */
  /** The task-state and status roads warm ONLY what they read (the agy chain's cure): the harness's own TASK-STATE warm
   *  (store.warmTaskState — claude's task-tool scan; only claude declares it), never its transcript warm — codex's walks the
   *  whole sessions store with a synchronous listing to find a rollout and may start a codex app-server for a thread this
   *  machine does not hold, at every Properties refetch. A harness with none warms nothing. Never throws. */
  async function taskWarmOf(r) {
    try { const warm = harnessOf(r.backend || 'claude').store?.warmTaskState; if (warm) await warm(r.sessionId, r.cwd, { remote: !!r.host, bulk: bulkOf(r), standing: loadedNow(r), ...(r.stepsLater ? { steps: 'behind' } : {}), ...(shortly(r) ? { short: true } : {}) }); } catch { }
  }
  /** B-54e3 unit 7 (主开发 r15241): a live conversation whose history is loaded — its status and its steps are read from the facts kept in
   *  place of its transcript's tail (src/session-store.js `_facts`), at every Properties refetch */
  const loadedNow = (r) => { const s = liveSession(r); return !!(s && s._historyLoaded === true); };
  /** B-cd4b unit 2's follow (主开发 r1035): WHO IS BULK IS DECIDED BY THE CONVERSATION, not by the road that asks — the first history
   *  read of a conversation a paced «Resume all» created (its live session's `_bulkRead`, set by ws-create) is bulk on EVERY road
   *  that warms: the socket's first attach (ws-handler), this service's view and task warm, and codex's raw read — until a door
   *  replied it (THE DOORS, at the end of this factory) or a person's own act (personAsk, below). r1093: ONE REQUEST, ONE FIRST READ —
   *  the verdict is the request's, taken at its first door (`memo.bulk`): the history route's withStatus composite (page, status,
   *  turnmap on one memo) reads in one line. */
  function bulkOf(r) { return r.memo && typeof r.memo.bulk === 'boolean' ? r.memo.bulk : BULK.isBulk(liveSession(r)); }   // through the one place (src/bulk-read.js)
  /** A PERSON'S OWN ACT on a conversation whose history still waits (the creating page's quiet window: its pointer press, or the
   *  app going to it — src/lib/session-lifecycle.js): the conversation's bulk mark is cleared, and its warm is asked as a person's —
   *  it joins the one in flight for the file and moves it into the person's line (src/session-store.js promoteWarm). Never waits,
   *  never reads: the creating page's own history request lands it. A codex raw read already waiting keeps its place (its line has
   *  no move); the mark's clear serves its next. */
  function personAsk(ref) {
    const r = norm(ref);
    const live = liveSession(r);
    BULK.personAct(live);
    try { const warm = harnessOf(r.backend || 'claude').store?.warmTranscript; if (warm) Promise.resolve(warm(r.sessionId, r.cwd, { remote: !!r.host, ...(live ? { session: live } : {}), ...(r.names && mayShort(r) ? { short: true } : {}) })).catch(() => { }); } catch { }
    return { ok: true, live: !!live };
  }
  /** its agent is too old for what was asked of it, AND IS THERE: its words are its link's own memory, no answer to that ask, and a look that got none says the
   *  machine is away (its link not known to be dead yet) */
  const tooOld = (r) => r.agentOld === true && !hosts.saidNothing?.(r.host);
  async function view(ref) {
    const r = norm(ref);
    const copyFailed = await refreshRemote(r, { throttled: (r.since !== null && !r.end) || await standsStill(r) });   // B-1309 step A: its pages come from the copy now (step A3: a marked window's always, but for what is new at its end where no agent answered that) — each is no look of its own
    if (await notItsCopy(r)) return { mm: createMessageManager(r.backend, 'api', { threadId: r.sessionId }), session: null, notLoaded: 'transcript_reader_restarting', notLoadedInfo: { storageHung: false, readerGone: false, readerCause: tooOld(r) ? 'agent-old' : 'unreachable', ...cannotThereWhy(r), retryAt: null } };   // …of a window its agent drew, and that agent gave no page: refused by that name — by its age, or by its machine's own word of a record it cannot unpack (B-574d) —, never a page of the copy
    // through the harness descriptor (S3): claude = worker parse-cache warm,
    // codex = the 0.153 thread/read fallback for a MISSING rollout (B-21e4
    // item 5, local only); a harness without the hook skips
    // (B-299b A1: + the live session, when there is one — antigravity reads its account's cards for it; claude / codex ignore it)
    // B-1309 step A: a window its machine's agent drew is answered by no list that another page's load made: maybe of the file before, and by its own places
    const own = r.byAgent, live = own ? null : liveSession(r);   // (its warm — r1035's bulk mark kept — runs inside its flight below: STAGE B)
    const session = own ? null : liveSession(r);
    // An attach rebuild in flight: join it instead of converting again
    // (review-caught: the HTTP side re-entered the exact sync stall the
    // ws attach path had just shed — a scroll-up during the rebuild window).
    if (session?._rebuildPromise) { try { await session._rebuildPromise; } catch { } }
    if (session?._normalizer && session._normalizer.total > 0 && session._historyLoaded) {
      return { mm: session._normalizer, session };
    }
    if (r.memo && r.memo.view) return asLooked(r, r.memo.view);   // this request converted it already (one request, one read)
    // r7927 (stage B's round, REQUIRED): the view road and the attach road enter the hub's load line under ONE name a conversation —
    // a LIVE conversation's hub session id (the attach's key), else its own view key — so «one flight a conversation» holds across both:
    // a view behind an attach's read joins that slot and, the history loaded by it, reads nothing (an asker that hung up keeps its slot
    // only until the read ends, bounded by the line's slot deadline)
    let liveId = null;
    if (session) for (const [id, s] of activeSessions) if (s === session) { liveId = id; break; }
    const fk = liveId || `view:${r.host || ''}:${r.backend || 'claude'}:${r.sessionId}${r.once ? ':once' : ''}`;   // an agent two hubs ask by two rules has two reads
    const short = shortly(r), key = short ? `${fk}:short` : fk, flying = flights.get(key);   // …and a list of the newest part alone is no whole one's
    if (flying && !(flying.at && STANDS.movedSince(r.host, r.backend, r.sessionId, flying.at))) { const v = await flying; if (r.memo) r.memo.view = v; return asLooked(r, v); }   // STAGE B: one flight a conversation — this request joins it
    const at = r.host ? STANDS.tick() : null;   // B-1309 step A3: …unless a file landed since it began: what it reads may be the one before
    const run = (async () => {
      const ticket = loadLine && typeof loadLine.enter === 'function' ? await loadLine.enter(fk, { bulk: !!bulkOf(r), loaded: () => !!(session && session._historyLoaded) }) : null;   // STAGE B: its turn in the hub's line
      try {
        if (session && session._historyLoaded && session._normalizer && session._normalizer.total > 0) return { mm: session._normalizer, session };   // r7927: the joined attach loaded it — read nothing
        try { const warm = harnessOf(r.backend || 'claude').store?.warmTranscript; if (warm) await warm(r.sessionId, r.cwd, { remote: !!r.host, ...(live ? { session: live } : {}), bulk: bulkOf(r), ...(short ? { short: true } : {}) }); } catch { }   // r1035: in its slot now (the warm IS the whole-tail read)
        return await readView(r, session, { copyFailed, short });
      } finally { if (ticket && typeof ticket.leave === 'function') ticket.leave(); }   // STAGE B: the slot leaves when the conversion ends (or at a throw)
    })();
    run.at = at; flights.set(key, run);
    try { const v = await run; if (r.memo) r.memo.view = v; return asLooked(r, v); } finally { if (flights.get(key) === run) flights.delete(key); }
  }
  /** B-574d (主开发 r15562 line 7): NOTHING IS SHOWN of a paired machine's conversation, its copy did not come (`failed`: why): does that
   *  machine say its record is compressed and cannot be shown? Asked only when the copy failed for its size, or known already. No final
   *  word of it, and the copy failed for its size (r15844: that machine can unpack a record whose packed copy is past the 64 MB): it could
   *  not be read, asked again in a minute — an empty page is never the word for that
   *  → { readerCause, readerDetail, retryAt? } | null */
  async function compressedThere(ref, failed) {
    const r = norm(ref);
    if (!r.host || !failed || !compressedOf(r)) return null;
    const size = /^remote transcript too large/.test(String(failed)); let c = otherNode(r) ? null : cannotThereOf(r), a = null;
    if (!c && size) { a = await tryDevice(r, 'gapInfo', {}, { tooBig: true }); c = cannotThereOf(r); }
    if (c && c.node) return cannotThereWhy(r);
    if (a && a.readerCause === 'too-large' && a.readerDetail) return { readerCause: 'too-large', readerDetail: a.readerDetail };
    return size ? { readerCause: 'unreadable', readerDetail: null, retryAt: Date.now() + 60000 } : null;
  }
  /** what a refusal names of a record that machine is known not to unpack: its Node and the machine's name; null: not known of it */
  const cannotThereWhy = (r) => { const c = cannotThereOf(r); return c && c.node ? { readerCause: 'cannot-unpack', readerDetail: { node: c.node, machine: (typeof hosts?.nameOf === 'function' && hosts.nameOf(r.host)) || String(r.host) } } : null; };
  /** …and a machine that gave no lines, no map, no hits on its own file's handle: one that says there, first or again, that it cannot unpack the record (packed between two asks) answered, and is
   *  named by that; any other was not reached */
  const nothingThere = (r) => { const why = cannotThereWhy(r); return why ? Object.assign(new Error('the machine cannot unpack this record'), { code: 'transcript_reader_restarting', ...why, storageHung: false, readerGone: false, retryAt: null }) : deviceRefusal(); };
  /** …the whole map and the old search: a machine that FAILED at one answered, but its failure crosses without a name (src/agentd/agentd.js), so it is asked once what it says of its record. One
   *  that gave no answer (`failed` not said) is not asked again: that would be a second wait */
  const failedThere = async (r) => { if (r.failed) await tryDevice(r, 'gapInfo', {}); return nothingThere(r); };
  /** …said on the reader `sm` as every refused history is (its notLoaded marks): the page then says it, never an empty page */
  async function sayThere(sm, ref, failed) {
    if (!failed || !sm || sm.notLoaded || (sm.raw() || []).length) return false;
    const why = await compressedThere(ref, failed);
    if (!why) return false;
    Object.assign(sm, { notLoaded: 'transcript_reader_restarting', notLoadedStorage: false, notLoadedRetryAt: why.retryAt || null, notLoadedReaderGone: false, notLoadedNotKnown: false, notFound: false, notLoadedReaderCause: why.readerCause, notLoadedDetail: why.readerDetail });
    return true;
  }
  /** The read and the conversion of a view not loaded — inside its flight (STAGE B), the line's slot held around it */
  async function readView(r, session, { copyFailed = null, short = false } = {}) {
    const sm = readerFor(r, session);
    if (typeof sm.rawAsync === 'function') await sm.rawAsync({ bulk: bulkOf(r), ...(short ? { short: true } : {}) }); // lane resume-all-paced (L2): a store that reads its records off the loop does so first (codex) — r1035: in the bulk line while the conversation is a bulk resume's
    if (typeof sm.prepare === 'function') await sm.prepare(); // S9: a serve-backed reader (opencode stopped conversation) loads here — LOUD on failure, a user opened it
    if (copyFailed) await sayThere(sm, r, copyFailed);   // B-574d
    const draw = async () => {
      const mm = createMessageManager(r.backend, 'api', { threadId: r.sessionId }); // the rendered conversation's id (codex ledger key)
      if (sm.fromStart === false) mm.recordsFromStart = false;   // as rebuildHistory says it: what a rewind took back may lie above these records
      if (require('./hub-pool').hubOnly('view-list.js')) mm.cardsLate = 'ask';   // row B-512b: a helper's card that is still being read is no part of this answer; the window that shows its row asks the hub for it (`cards-ask`). A machine's agent reads them in place, and nobody could ask it
      await gateRun(r, () => mm.convertHistoryAsync(sm.raw()));   // a paired machine's transcript read here: the device road's gate
      return mm;
    };
    const why = (more) => (short && !r.inList && !sm.notLoaded ? shortLoad().viewWhy(sm._residentStart, { list: true, read: typeof sm.readOwn === 'function' && sm.total > 0, ...more }) : null), again = async () => { r.memo.short = false; await sm.rawAsync({ bulk: bulkOf(r), anew: true }); };
    if (why()) await again();   // known before it is drawn
    let mm = await draw();
    // …OF ITS NEWEST PART ALONE: the page a window begins with asks, as a View History's attach does (src/ws-handler.js), whether that part holds the newest screen. A later page of it names its list, and is of that one or refused
    if (why({ above: () => require('./text-window.js').textWindow(mm.messages).start })) { await again(); mm = await draw(); }
    // row B-422c: a history the transcript reader refused (its kept copy, or the live buffer alone) is SAID in every answer built on
    // it — `notLoaded`, the page's «not loaded yet» — never a short history passed off as the whole one
    const notLoaded = sm.notLoaded || null;
    const notLoadedInfo = notLoaded ? { storageHung: !!sm.notLoadedStorage, retryAt: sm.notLoadedRetryAt || null, readerGone: !!sm.notLoadedReaderGone, readerCause: sm.notLoadedReaderCause || null, ...(sm.notLoadedDetail ? { readerDetail: sm.notLoadedDetail } : {}), notKnownYet: sm.notLoadedNotKnown || false } : null;   // r1243: which door, when again; B-a60e (r2439): «not known yet» one more cause
    return { mm, session, notLoaded, notLoadedInfo, start: sm._residentStart || sm.heldStart || null, read: true, stood: STANDS.lineIn(sm.raw()) };   // read: by this road, no loaded list (B-1309 step A: `page` says a copy that stands still of it)
  }

  // ── A VIEW HISTORY COUNTS ITS OWN READ, FROM ITS OWN FIRST BYTE (E8 unit 11; 主开发 r16307) ⇒ kb-file-structure «A VIEW COUNTS ITS OWN READ» ──
  // An ask with a window's mark (`rs`, src/view-list.js; `sid` = its window id) is answered from the list that window drew: its records from its own first byte to the file's end, the hub's
  // cards where they were laid. Never from a loaded live conversation's list, never from the store's entry as it begins now: the same position is another card there. Where the list cannot be
  // had again the ask is refused as moved, by name, and the window draws itself anew. ONE FLIGHT A LIST: its conversions run one after another, each going on from the last one's end
  const MOVED = Object.freeze({ moved: true });
  /** THE CARDS OF A LIVE TERMINAL (row B-1c52): their list stands in the hub and goes on with its file (src/server/terminal-cards.js). The mark its pages say begins with `follow:`, on every machine's
   *  conversation alike → that list as the answers below take one · MOVED: it was drawn anew, or is kept no more: the page asks for it again · null: another kind of mark */
  function followed({ rs, sid } = {}) {
    if (typeof rs !== 'string' || !rs.startsWith('follow:')) return null;
    const TC = require('./hub-pool').hubOnly('server/terminal-cards.js'), mm = TC ? TC.listUnder(sid, rs) : null;
    return mm ? { mm, session: null, goesOn: true } : MOVED;
  }
  /** A WINDOW THAT IS DRAWN FROM A CONVERSATION's RECORD (row B-333c): its pages, its map and its search are the record's (src/server/record-view.js) → the answer · MOVED: that list is not to be had any more · null: another kind of mark */
  async function recorded(ref, rs, what, q) { if (typeof rs !== 'string' || !rs.startsWith('record:')) return null; const V = require('./hub-pool').hubOnly('server/record-view.js'); return (V && await V.ask(rs, norm(ref).sessionId, what, q)) || MOVED; }
  async function ownView(ref, rs, sid) {
    const on = followed({ rs, sid }); if (on) return on;
    const r = norm(ref), VL = require('./hub-pool').hubOnly('view-list.js');   // null: this is a machine's agent, which keeps no window's list
    if (!VL || r.host || typeof sid !== 'string' || !sid || !VL.placeIn(rs)) return MOVED;
    const key = `own:${r.sessionId}\n${rs}\n${sid}`;
    if (r.memo && r.memo[key]) return r.memo[key];
    let run = flights.get(key);
    if (!run) {
      run = (async () => {
        const ticket = loadLine && typeof loadLine.enter === 'function' ? await loadLine.enter(key, {}) : null;
        try { return await readOwnView(r, rs, sid); } finally { if (ticket && typeof ticket.leave === 'function') ticket.leave(); }
      })();
      flights.set(key, run);
      const off = () => { if (flights.get(key) === run) flights.delete(key); };
      run.then(off, off);
    }
    const v = await run;
    if (r.memo) r.memo[key] = v;
    return v;
  }
  async function readOwnView(r, rs, sid) {
    const VL = require('./hub-pool').hubOnly('view-list.js'), ST = require('./session-store'), N = require('./normalizers');
    const sm = createSessionMessages(sessionShape(r, null), undefined);
    if (typeof sm.readOwn !== 'function') return MOVED;   // a harness whose lists have no place in a file is handed no mark
    const fresh = () => createMessageManager(r.backend, sid, { threadId: r.sessionId });
    const unread = (e) => ({ mm: fresh(), session: null, notLoaded: 'transcript_reader_restarting', notLoadedInfo: { storageHung: !!(e && e.storageHung), retryAt: (e && e.retryAt) || null, readerGone: !!(e && e.readerGone), readerCause: (e && e.readerCause) || null, ...(e && e.readerDetail ? { readerDetail: e.readerDetail } : {}), notKnownYet: false } });
    const refusedBy = (sm) => unread({ storageHung: sm.notLoadedStorage, retryAt: sm.notLoadedRetryAt, readerGone: sm.notLoadedReaderGone, readerCause: sm.notLoadedReaderCause, readerDetail: sm.notLoadedDetail });
    const kept = ST.viewListOf(r.sessionId, rs);
    if (kept && kept.gone) return MOVED;
    let list = kept;
    if (!list) { try { list = await listAgain(r, rs, sid); } catch (e) { return unread(e); } }
    if (!list || list.id !== sid || !!list.hide !== !!hideEmptyHooksNow()) return MOVED;
    if (!(await sm.readOwn(list))) { ST.dropViewList(kept); return MOVED; }   // …and it never is again: a window drawn anew of the file as it is now is not handed this list for the same first bytes
    if (!kept && !sm.notLoaded && sm.raw().some((x) => x && x.type === 'last-prompt' && (x.rewound === true || x.explicit === true))) return MOVED;   // listAgain's last sentence (`explicit`: the row that proves a rewind made in the terminal)
    if (sm.notLoaded) return refusedBy(sm);
    { const home = N.browserCardsReady(); if (home) await home; }
    for (;;) {
      await new Promise((res) => setImmediate(res));   // the conversion begins in a turn of its own, behind what reading a whole file's records took
      // THE COUNT AGAINST WHAT WAS READ, before each draft and in its step: in any wait of this road a later window of the list may have taken it on, of a file grown since. What that one counted is read first, or the count would go back
      if (list.n > sm.raw().length) {
        if (!(await sm.readOwn(list))) { ST.dropViewList(list); return MOVED; }
        if (sm.notLoaded) return refusedBy(sm);
        continue;
      }
      const mm = fresh(), made = VL.draft(list), was = list.rev;
      if (sm.fromStart === false) mm.recordsFromStart = false;   // …as its attach said it
      await N.convertWithCards(mm, sm.raw(), N.browserCardsFor({ conversationId: r.sessionId }), { artifacts: N.artifactDeriveOpts({ backend: r.backend, cwd: list.cwd }), view: made });   // the list's own folder (its first window's; found again after a restart, the one its page says): another one in the ask would give a file its second card
      try { if (typeof mm.endLateAllows === 'function') mm.endLateAllows(false); } catch { }   // as its attach did: the agent never said
      if (kept ? ST.viewListOf(r.sessionId, rs) !== list : (made.out.laid.length || N.browserCardsOwed())) return MOVED;   // let go meanwhile; or a list found again that is laid cards now: whether they stood in it before, nothing says
      if (list.rev !== was) continue;   // while it was converted its browser cards came: they stand in the window, so they are counted. Or a later window took the list on
      VL.commit(list, { ...made, end: sm.listEnd(), total: mm.total });
      if (!kept) ST.noteViewStamp(ST.viewStampOf(sid) ? null : sid, r.sessionId, list.start, list);
      return { mm, session: null, notLoaded: null, notLoadedInfo: null };
    }
  }
  /** AFTER A RESTART OF THE HUB no list is kept. The mark carries its byte and the length of the head compared there: where a line starts there in the file as it stands, and the mark made again of
   *  a list with no card of the hub's is the very mark, it is that list. A list with a rewind's row in it is not: where its notice was drawn at an end, nothing says → the list, or null */
  async function listAgain(r, rs, sid) {
    const VL = require('./hub-pool').hubOnly('view-list.js'), ST = require('./session-store'), at = VL.placeIn(rs), head = await ST.viewHeadOf(r.sessionId, r.cwd, at.byte, at.len);
    if (!head || !head.line || head.len !== at.len) return null;
    const list = VL.viewList({ id: sid, conv: r.sessionId, cwd: r.cwd, start: { ino: head.ino, dev: head.dev, byte: at.byte, skipped: 0, runCut: null, held: false }, size: head.size, head, hide: hideEmptyHooksNow() });
    return ST.viewMarkOf(list) === rs ? list : null;
  }
  /** …and where it begins alone, for an ask that is made by no position (its map of the file, its older part): `null`, and nobody says that nothing stands above it → { conv, stamp } | null. Never throws */
  async function listStart(ref, { rs, sid } = {}) {
    const r = norm(ref), VL = require('./hub-pool').hubOnly('view-list.js'), at = VL && !r.host && typeof sid === 'string' && sid ? VL.placeIn(rs) : null;
    const list = at && at.byte > 0 ? await listAgain(r, rs, sid).catch(() => null) : null;
    return list ? { conv: r.sessionId, stamp: list.start } : null;
  }
  /** the list an ask counts by, where the machine's agent gave none: its window's own, or the conversation's as `view` has it, told what was learned of that agent */
  function listFor(ref, r, { rs, sid }) {
    if (r.host) rs = null;   // a paired machine's mark is the time its copy was read and names no list (B-1309 step A3): `copyMoved` alone judges it. Taken for a list's, each page and the map would be refused
    if (typeof rs === 'string' && rs) return ownView(ref, rs, sid);
    return view({ ...ref, agentOld: r.agentOld });
  }
  const saidOf = (v) => (v && v.notLoaded ? { notLoaded: v.notLoaded, ...(v.notLoadedInfo ? { storageHung: v.notLoadedInfo.storageHung, readerGone: !!v.notLoadedInfo.readerGone, readerCause: v.notLoadedInfo.readerCause || null, ...(v.notLoadedInfo.readerDetail ? { readerDetail: v.notLoadedInfo.readerDetail } : {}), ...(v.notLoadedInfo.notKnownYet ? { notKnownYet: v.notLoadedInfo.notKnownYet } : {}), retryAt: v.notLoadedInfo.retryAt, retryIn: Number(v.notLoadedInfo.retryAt) ? Math.max(0, v.notLoadedInfo.retryAt - Date.now()) : null } : {}) } : {});   // retryIn: the delay from the hub's now (a page's clock is not the hub's)

  /** B-1309 step A (主开发 r16633): THE SOURCE STAYS WITH THE WINDOW. The first page of a window made with its conversation (`webuiId`) came by
   *  the machine's agent: `byAgent` in the answer says that its copy here is of ANOTHER file than the one it was drawn from, and the window
   *  says it back with every ask it makes (`by=agent`) until its list is replaced. By the WINDOW and not by the conversation: another
   *  window of the same one may be drawn from the copy. A copy of the very file it was drawn from gives no such word: should another file
   *  take that one's place later, the copy is the window's own source, and the agent reads the other */
  async function firstOfAnother(r, answer, first) {
    return !!first && !!r.webuiId && Array.isArray(answer.messages) && answer.messages.length > 0 && await copyOfAnother(r, { drew: true });   // not known: the agent drew it
  }
  // ── AN ASK BY POSITION NAMES ITS LIST (主开发 r19488; src/history-seam.js listName) ──
  // A window that a Resume opened, and one whose program ended, ask of a conversation whose list the hub does not hold, or holds as another page's attach loaded it. Read whole in one place and from its newest part in the
  // other, the same position is a card thousands of cards away, and it was laid above the window's own without a word. Judged in the step that slices the list, on the list that answers
  const startOf = (v) => (v.session && v.session._normalizer === v.mm ? v.session._residentStart : v.start) || null;
  // …A HISTORY THAT IS NOT LOADED IS NO OTHER LIST: what answers is a kept copy, or nothing, until the file is read again, and the answer says so. The window keeps its cards and asks again (「审查」, 12-31)
  const otherList = (r, v) => { const name = r.inList && !v.notLoaded ? SEAM.nameIn(SEAM.listName(startOf(v))) : null; return !!name && name.at !== r.inList.at; };
  const named = (r, v) => { const name = r.names && !r.host ? SEAM.listName(startOf(v)) : null; return name ? { inList: name } : {}; };
  // ── AN ASK BY POSITION, WHERE THE LIST BEGINS AT A FLOOR (E8 cut (ii), unit 11; 主开发 r16307) ⇒ kb-file-structure «A FLOOR» ──
  // Judged on the list `view()` handed on, in the step that slices it: a floor may rise in any wait before. ONE WINDOW, ONE NUMBERING: what the list holds
  // is answered from it, whoever asks. What lies below: the window that says the word (`floorWord`, beside the name of its own session) is told so and
  // goes on by file line; every other ask is refused WHOLE, never answered short, empty or from another list's count.
  const floorOf = (v) => (v && v.session && v.session._normalizer === v.mm ? v.session._historyFloor || null : null);
  const saysFloor = (r, v) => r.floorWord && !!r.webuiId && activeSessions.get(r.webuiId) === v.session;
  const floorSaid = (r, v, first) => { const floor = floorOf(v); return floor && saysFloor(r, v) ? { ...(first === undefined ? {} : { first }), historyFloor: { ...floor } } : {}; };
  const belowFloor = () => Object.assign(new Error('this part of the history is no longer in the list this window counts by'), { code: 'history-floor', status: 409 });

  async function page(ref, { offset, limit, untilUuid, rs, sid } = {}) {
    const kept = await recorded(ref, rs, offset === undefined && limit === undefined ? 'newest' : 'page', { offset: parseInt(offset) || 0, limit: parseInt(limit) || 50 }); if (kept) return kept.moved ? { messages: [], total: 0, refused: 'resident-moved' } : { messages: kept.messages, total: kept.total };
    const on = followed({ rs, sid });   // …its places are that list's own: no machine is asked, no copy judged
    if (on) return on.moved ? { messages: [], total: 0, refused: 'resident-moved' } : { messages: offset === undefined && limit === undefined ? on.mm.tailWindow() : on.mm.slice(parseInt(offset) || 0, parseInt(limit) || 50), total: on.mm.total };
    const r0 = norm(ref), held = (offset !== undefined || limit !== undefined) && !untilUuid ? heldUnder(r0) : null;
    if (held) refreshRemote(r0, { throttled: true });   // (the look goes on beside it, at most every ten seconds)
    else if (r0.host && await copyMoved(ref)) return { messages: [], total: 0, refused: COPY_MOVED };
    const viaDev = held ? null : await tryDevice(r0, 'page', { offset, limit, untilUuid });
    if (viaDev) {
      if (r0.end) refreshRemote(r0, { throttled: true });   // step A3: an ask at the end looks at the file at most every ten seconds, beside its answer
      if (await copyMoved(ref)) return { messages: [], total: 0, refused: COPY_MOVED };
      return (await firstOfAnother(r0, viaDev, offset === undefined && limit === undefined)) ? { ...viaDev, byAgent: true } : viaDev;
    }
    if (r0.memo && !rs && !untilUuid && mayShort(r0) && (r0.inList ? r0.inList.short : r0.names && offset === undefined && limit === undefined)) r0.memo.short = true;   // the page a window begins with, or one of a list that began so
    const v = held ? { mm: held, session: liveSession(r0) } : await listFor(ref, r0, { rs, sid }), { mm } = v;   // (a held list is sliced below as any other is: from where it begins)
    if (v.moved || (r0.host && !held && await copyMoved(ref))) return { messages: [], total: 0, refused: 'resident-moved' };   // by name, never a page of another list (主开发 r12487 (b))
    if (otherList(r0, v)) return { messages: [], total: 0, refused: 'resident-moved' };
    if (untilUuid) {
      // E8 cut (i) (主开发 r14499): THE MISS IS ANSWERED ABSENT, BY NAME — a uuid this read does not hold (older than the part read, or no
      // card's) answers no card and says so; the release answered the NEWEST fifty as if they were the fork's place (a fork preview that
      // shows the wrong place). Found: the fifty cards up to it, `total` its position + 1 (the trimmed count with it)
      const idx = mm.messages.findIndex((m) => m.uuid === untilUuid);
      if (idx < 0) return { messages: [], total: mm.total, absent: 'until-uuid', ...saidOf(v) };
      return { messages: mm.messages.slice(Math.max(0, idx + 1 - 50), idx + 1), total: (typeof mm.posOf === 'function' ? mm.posOf(idx) : idx) + 1, ...named(r0, v), ...saidOf(v) };
    }
    if (offset !== undefined || limit !== undefined) {
      const from = parseInt(offset) || 0, count = parseInt(limit) || 50, floor = floorOf(v);
      if (floor && from < floor.at) {
        if (!saysFloor(r0, v)) throw belowFloor();
        if (from + count <= floor.at) return { messages: [], total: mm.total, refused: 'history-floor', ...floorSaid(r0, v, floor.at) };
      }
      return { messages: mm.slice(from, count), total: mm.total, ...floorSaid(r0, v, Math.max(from, floor ? floor.at : 0)), ...saidOf(v) };
    }
    // THE DEFAULT PAGE = the attach slab's rule (src/text-window.js) — the HTTP
    // withStatus read AND the daemon's `transcript-op page` (agentd bundles this
    // service), byte-identical by test-transcript-parity. An OLD daemon answers
    // tail(50); the client renders any N (nothing assumes 50).
    // B-1309 step A: whether these cards bear the line of a copy that stands still — a window drawn from this answer has no «attached» to say it
    const stood = !!r0.host && (v.read ? v.stood : !!v.session && v.session._copyStood === true);
    const newest = mm.tailWindow();
    return { messages: newest, total: mm.total, ...(stood ? { copyStands: true } : {}), ...floorSaid(r0, v, mm.total - newest.length), ...named(r0, v), ...saidOf(v) };
  }

  /** THE NEWEST SCREEN OF A CONVERSATION OF WHICH NO COPY IS HERE, drawn by its machine's own agent (row B-333c): that machine reads the end of its file, however long it is, and nothing of it has come here. Its window is that agent's (`by=agent` in every ask) until the copy is its source
   *  → { messages, total, chatStatus } | { old: true }: that agent does not know the ask | null: it could not be asked, or gave nothing */
  async function firstThere(ref) {
    const r = norm({ ...ref, byAgent: true }), answer = await tryDevice(r, 'page', {}); if (!answer || answer.refused || !Array.isArray(answer.messages) || !answer.messages.length) return r.agentOld ? { old: true } : null;
    return { messages: answer.messages, total: Number(answer.total) || answer.messages.length, chatStatus: (answer.chatStatus && typeof answer.chatStatus === 'object' && answer.chatStatus) || null };
  }

  /** Was this list read and drawn for the ask (a window's own list, a conversation nobody has loaded)? Then nobody writes into it, and it may hold a whole file: its map and its search go in slices.
   *  A loaded conversation's goes on meanwhile: the answer is of one moment */
  const readHere = (v) => v.read === true || (!v.session && !v.goesOn);
  async function turnmap(ref, { rs, sid } = {}) {
    const kept = await recorded(ref, rs, 'turns', {}); if (kept) return kept.moved ? { turns: [], total: 0, refused: 'resident-moved' } : { turns: kept.turns, total: kept.total };
    const on = followed({ rs, sid });
    if (on) return on.moved ? { turns: [], total: 0, refused: 'resident-moved' } : { turns: on.mm.turnMap(), total: on.mm.total };
    const r = norm(ref), held = heldUnder(r);
    if (held) { refreshRemote(r, { throttled: true }); return { turns: held.turnMap(), total: held.total, ...floorSaid(r, { mm: held, session: liveSession(r) }) }; }   // (…its look beside it, as a page's)
    if (r.host && await copyMoved(ref)) return { turns: [], total: 0, refused: COPY_MOVED };
    const viaDev = await tryDevice(r, 'turnmap', {});
    if (viaDev) return (await copyMoved(ref)) ? { turns: [], total: 0, refused: COPY_MOVED } : viaDev;
    if (r.memo && !rs && mayShort(r) && r.inList && r.inList.short) r.memo.short = true;
    const v = await listFor(ref, r, { rs, sid }), { mm } = v;
    if (otherList(r, v)) return { turns: [], total: 0, refused: 'resident-moved' };
    if (v.moved || (r.host && await copyMoved(ref))) return { turns: [], total: 0, refused: 'resident-moved' };   // …its minimap as its pages (主开发 r12646): never markers placed in another list
    return { turns: await (readHere(v) ? mm.turnMapSliced() : mm.turnMap()), total: mm.total, ...floorSaid(r, v), ...saidOf(v) };
  }

  async function searchIndexed(ref, q, { rs, sid } = {}) {
    const kept = await recorded(ref, rs, 'search', { q }); if (kept) return kept.moved ? { matches: [], total: 0, refused: 'resident-moved' } : { matches: kept.matches, total: kept.total };
    const on = followed({ rs, sid });
    if (on) return on.moved ? { matches: [], total: 0, refused: 'resident-moved' } : { matches: on.mm.search(q), total: on.mm.total };
    const r = norm(ref), viaDev = await tryDevice(r, 'searchIndexed', { q });
    if (viaDev) return viaDev;
    // row B-512b: this answer comes once, so it is the one that waits for what is read beside a history (a helper's card and its answer), bounded; a loaded live conversation's list has them, or is given them
    if (!r.host && !loadedNow(r)) { try { await harnessOf(r.backend || 'claude').store?.cardsForOnce?.(r.sessionId, { session: liveSession(r) || null }); } catch { } }
    const v = await listFor(ref, r, { rs, sid }), { mm } = v;
    if (v.moved) return { matches: [], total: 0, refused: 'resident-moved' };
    return { matches: await (readHere(v) ? mm.searchSliced(q) : mm.search(q)), total: mm.total, ...floorSaid(r, v), ...saidOf(v) };
  }

  /** chatStatus + taskState + turnMap composite (the withStatus attach shape).
   *  Permission mode isn't recoverable from the JSONL — the live session's
   *  spawn-time mode merges in when the transcript carries none. */
  async function status(ref) {
    const r = norm(ref);
    const session = liveSession(r);
    const viaDev = await tryDevice(r, 'status', {});
    if (viaDev) {
      // permissionMode is NOT in the transcript — it only exists in the live
      // session's spawn args, so the merge stays server-side either way
      if (session?._permissionMode && viaDev.chatStatus && !viaDev.chatStatus.permissionMode) viaDev.chatStatus.permissionMode = session._permissionMode;
      return viaDev;
    }
    if (await notItsCopy(r)) return { chatStatus: session?._permissionMode ? { permissionMode: session._permissionMode } : null, taskState: null };   // B-1309 step A: nor the copy's model and numbers beside the agent's cards; the mode is this hub's own word
    await taskWarmOf(r); // B-299b A2: the task-tool scan (claude) is read off the loop before taskState answers
    const sm = await sideFileOf(readerFor(r, session));
    if (typeof sm.rawAsync === 'function') await sm.rawAsync({ bulk: bulkOf(r), statusOnly: true, steps: !r.stepsLater }); // B-54e3 (round 354 M5 (a)): a status reads no kept head · lane resume-all-paced (L2): a store that reads its records off the loop does so first (codex) — r1035: in the bulk line while the conversation is a bulk resume's
    if (typeof sm.prepare === 'function') await sm.prepare(); // S9: a serve-backed reader (opencode stopped conversation) loads here — LOUD on failure, a user opened it
    const chatStatus = sm.chatStatus();
    if (session?._permissionMode && chatStatus && !chatStatus.permissionMode) {
      chatStatus.permissionMode = session._permissionMode;
    }
    return { chatStatus, taskState: sm.taskState?.() || null };
  }

  async function taskState(ref) {
    const r = norm(ref);
    // the cure's read (S1): the machine is asked only for a harness whose task state READS ITS TRANSCRIPT (the descriptor's
    // taskStateFromTranscript — claude); another's state is the wrapper's side file, read here as the release did — never a
    // device op or a remote find + copy at each Properties refetch for an answer that cannot differ (the route hands every
    // harness its machine; the descriptor decides what it is asked for)
    let fromTranscript = false; try { fromTranscript = harnessOf(r.backend || 'claude').store?.taskStateFromTranscript === true; } catch { }   // the descriptor's OWN field (its TAKEN verdict: never the warm hook read as a second meaning)
    const viaDev = fromTranscript ? await tryDevice(r, 'taskState', {}) : undefined;
    if (viaDev) return viaDev;
    const hostFetchError = fromTranscript ? await refreshRemote(r) : null;   // B-5cf8: the machine that failed is SAID (with its reason), never read as «no steps»
    const lastCopy = !hostFetchError && fromTranscript && r.host && hosts?.linkState?.(r.host) === 'offline' ? 'the machine does not answer' : null;   // …and so is one whose LAST COPY hosts served (an ssh failure with a cache)
    const live = liveSession(r);
    const sm = await sideFileOf(createSessionMessages(sessionShape(r, live), liveIdOf(live)));   // B-952b: the live session's id — its wrapper's side file holds codex's plan, read off the loop
    // B-54e3 unit 7: THE TRANSCRIPT's WARM IS THE LAST WAIT before taskState() reads — of a conversation whose history is loaded, its kept
    // facts (its own reader's ask); of any other, its warm. A wait between the two is a turn in which the warmed tail may be let go (its
    // history released, a window of it closed), and the read would then parse it whole on this loop
    if (fromTranscript && loadedNow(r) && typeof sm.rawAsync === 'function') await sm.rawAsync({ bulk: bulkOf(r), statusOnly: true, steps: true });
    else await taskWarmOf(r); // B-299b A2: GET /api/session-todos (a Properties window re-asks at every broadcast) — the scan off the loop
    if (typeof sm.prepare === 'function' && !sm.prepareIsOwn) await sm.prepare(); // S9: a serve-backed reader (opencode stopped conversation) loads here — LOUD on failure, a user opened it (row B-333c: not the lines VibeSpace kept: these facts stand in the side file)
    const st = sm.taskState() || {};
    if (r.held) return { ...st, hostFetchError: hostFetchError || 'not looked at', hostFetchCode: r.held };   // row B-0577: nobody looked — its name; the kept copy's steps with it
    return hostFetchError || lastCopy ? { ...st, hostFetchError: hostFetchError || lastCopy, ...(lastCopy ? { hostOffline: true } : {}) } : st;   // hostOffline: the page words it in the reader's language
  }

  // S3: the harness descriptor's store.locate owns "where does this
  // conversation live" — no backend ternary here (unknown ids throw in get()).
  function localTranscriptPath(r) {
    const h = harnessOf(r.backend || 'claude');
    if (!h.store || typeof h.store.locate !== 'function') return null;
    return h.store.locate(r.sessionId, r.cwd) || null;
  }
  function filePath(ref) {
    const r = norm(ref);
    return localTranscriptPath(r);
  }
  /** B-a60e remainder: the same, AWAITED where the harness declares it (codex: the rollout index — never a walk on this thread) */
  async function localTranscriptPathAsync(r) {
    const h = harnessOf(r.backend || 'claude');
    if (h.store && typeof h.store.locateAsync === 'function') return (await h.store.locateAsync(r.sessionId, r.cwd)) || null;
    return localTranscriptPath(r);
  }

  /** B-54e3 unit 3 (主开发 r15241): AN OLDER PAGE MAKES NO FILE CALL ON THE HUB's LOOP — a network disk that stopped answering held every
   *  window of every person while one reader scrolled up. The PLACES come from memory (the store's `placesOf`: the find's own first
   *  rungs, no read); what is there — or that nothing is — is said by `read` itself, in the transcript worker (its first call is the
   *  file's stat); a place with no file hands on to the next; when memory names none that stands, the WORKER searches (searchPlace),
   *  never a folder listing here. → { fp, out } | { fp, error } (a file that is there and could not be read) | { fp: null } (none on this
   *  machine) | { fp: null, error } (the search itself was refused, or it FOUND a file its reader then says is not there — 主开发 r15294 (1)
   *  (c): a rollout kept only compressed whose unpacked copy's folder was cleaned: not known, never «none», which a page takes for the
   *  conversation's beginning) */
  async function atPlace(r, read) {
    const S = harnessOf(r.backend || 'claude').store || {};
    const at = async (fp) => { try { return { fp, out: await read(fp) }; } catch (e) { return NOT_THERE.has(e && e.code) ? null : { fp, error: e }; } };
    for (const fp of typeof S.placesOf === 'function' ? S.placesOf(r.sessionId, r.cwd) : []) { const got = await at(fp); if (got) return got; }
    let found = null;
    try { found = await searchPlace(r, S); } catch (e) { return { fp: null, error: e }; }
    return found ? (await at(found)) || { fp: null, error: Object.assign(new Error('the file the search found is not there for its reader'), { code: 'found-not-there' }) } : { fp: null };
  }
  /** THE SEARCH, for a place memory does not name: the harness's own `locate` in the transcript worker, one a conversation in flight (a
   *  second ask joins it); what it finds is remembered (`notePlace`), so the next page asks no search. A search that ran out its bound is
   *  the storage's: said so, and no other of THAT HARNESS (its folders are the ones that did not answer) is sent for SEARCH_HOLD_MS (each
   *  would end a worker the other conversations read through). A device agent has no such worker: its own locator, as before */
  const searching = new Map(), searchHeld = new Map();   // key → the search in flight · harness → { until, e }
  const storageHold = (e) => { const until = Date.now() + SEARCH_HOLD_MS; return { until, e: Object.assign(e, { storageHung: true, retryAt: until }) }; };   // the ask itself ran out its bound: the storage's
  async function searchPlace(r, S) {
    const CX = require('./adapters/codex.js');
    if (typeof S.placesOf !== 'function' || CX.transcriptReadsInPlace()) return localTranscriptPathAsync(r);
    const backend = r.backend || 'claude', key = JSON.stringify([backend, r.sessionId, r.cwd || '']);
    let p = searching.get(key);
    if (!p) {
      const held = searchHeld.get(backend);
      if (held && Date.now() < held.until) throw held.e;
      p = CX.transcriptWorkerCall('locate', { backend, id: r.sessionId, cwd: r.cwd || '', path: true }, (e) => { throw e; })
        .then((x) => { const fp = (x && x.fp) || null; if (fp && typeof S.notePlace === 'function') S.notePlace(r.sessionId, fp); return fp; })
        .catch((e) => { if (e && e.deadline === true) searchHeld.set(backend, storageHold(e)); throw e; })
        .finally(() => { if (searching.get(key) === p) searching.delete(key); });
      searching.set(key, p);
    }
    return p;
  }

  /** B-437e unit 1 B2: A CODEX CONVERSATION TAKEN BACK IN ITS OWN TERMINAL HAS SEVERAL FILES, and the family below speaks of LINES: they are
   *  counted over all of them (adapters/codex.js piecedGapInfo). `earlierOf`: the files before its present one, or null — every other
   *  conversation, by its file's name alone. Which they are is written in their heads, so the TRANSCRIPT WORKER says it (its op
   *  `earlierFiles`; a device agent, which has none, reads them in place), handed the paths this hub's memory has: r15241 above, no file
   *  call here. ONE WALK A QUESTION: an ask in flight is joined, and one that ran out its bound (it reads several files and may walk every
   *  folder: no one file is blamed, src/safe-fs.js SIZE_OPS) is not sent again for SEARCH_HOLD_MS, of that conversation alone.
   *  `linePartsOf`: whose lines are whose [{ fp, from, lines, holes? }], the present one last, or null. */
  const wentBack = (r, fp) => { const st = !fp || isDeviceHandle(fp) ? null : harnessOf(r.backend || 'claude').store; return st && typeof st.earlierFiles === 'function' && st.wentBack(fp) ? st : null; };
  const askingEarlier = new Map(), earlierHeld = new Map();   // a conversation's present file → the ask in flight · → { until, e }
  async function earlierOf(r, fp) {
    const st = wentBack(r, fp);
    if (!st) return null;
    let p = askingEarlier.get(fp);
    if (p && !(p.since && STANDS.movedSince(r.host, r.backend, r.sessionId, p.since))) return p;   // B-1309 step A3: …unless a file landed since: the heads it reads may be those of the one before
    for (const [k, h] of earlierHeld) if (h.until <= Date.now()) earlierHeld.delete(k);
    if (earlierHeld.has(fp)) throw earlierHeld.get(fp).e;
    const since = r.host ? STANDS.tick() : null;
    p = require('./adapters/codex.js').transcriptWorkerCall('earlierFiles', { backend: r.backend || 'claude', id: r.sessionId, fp, known: st.knownFiles(r.sessionId) }, (e) => { throw e; })
      .catch((e) => { if (e && e.deadline === true) earlierHeld.set(fp, storageHold(e)); throw e; })
      .finally(() => { if (askingEarlier.get(fp) === p) askingEarlier.delete(fp); });
    p.since = since; askingEarlier.set(fp, p);
    return p;
  }
  /** atPlace's read for the gap facts: the file at one place, over the files before it too. THE PLACES GO ON PAST A LATER FILE TO AN EARLIER
   *  ONE, so only a later file that is not there may hand on: one that stood a moment ago (earlierOf's first call is its stat) and is then
   *  not found by its reader (compressed, the folder of its unpacked copy cleaned) is a cause by name, as atPlace's own search has it — the
   *  earlier file read in its place would show the turns taken back and none of the later ones */
  async function factsAt(r, fp, ceil, always, told = null) {
    const pieces = await earlierOf(r, fp);
    try { return await jsonlGapInfoAsync(fp, ceil, { always, runs: runsIn(r), ...(pieces ? { pieces } : told ? { told } : {}) }); }
    catch (e) { throw NOT_THERE.has(e && e.code) && wentBack(r, fp) ? Object.assign(new Error('the later file of the conversation stood and is not there for its reader'), { code: 'found-not-there' }) : e; }
  }
  async function linePartsOf(ref, fp) {
    try { const pieces = await earlierOf(norm(ref), fp); return pieces && (await jsonlGapInfoAsync(fp, null, { always: true, runs: runsIn(norm(ref)), pieces })).parts; } catch (e) { if (e && e.code === 'transcript_reader_restarting') throw e; throw readRefusal(e); }
  }
  /** …as the gap's facts of the same page read them: handed on to its lines, so the mark, the count and the lines are of ONE answer, and one
   *  file that is not here costs a page one walk of the folders. null: they were read, and the conversation has one file; undefined: ask */
  const partsIn = (gap) => (gap ? gap.parts || null : undefined);
  /** the records of the lines [from, to), read out of the files they lie in, each under its line's number in them all. `about`: null where they are more than its bound (src/adapters/codex.js
   *  readJsonlLineRange; one file alone) */
  async function linesOf(ref, fp, from, to, known, about = null) {
    const parts = known === undefined ? await linePartsOf(ref, fp) : known;
    if (!parts) return about ? readJsonlLineRangeAsync(fp, from, to, about) : readJsonlLineRangeAsync(fp, from, to);
    const out = [];
    for (const p of parts) {
      if (p.holes && (p.from === 0 ? from === 0 : from < p.from && p.from <= to)) for (const h of p.holes) out.push({ ...h, __line: p.from });   // what is not here is said in its place, by the one page that passes it
      const a = Math.max(0, from - p.from), b = p.lines === null ? to - p.from : Math.min(p.lines, to - p.from);
      if (b > a) for (const rec of await readJsonlLineRangeAsync(p.fp, a, b)) { if (Number.isFinite(rec.__line)) rec.__line += p.from; out.push(rec); }
      const line = p.lines !== null && b > a && b === p.lines ? STANDS.standsRecord(p.fp, { part: true }) : null;   // B-1309 step A: the page that passes the end of a copy that stands still says so there (one the window holds a part of: its own read said it)
      if (line) out.push({ ...line, __line: p.from + p.lines });
    }
    return out;
  }

  /** Huge-file seek family — switched to the device AS ONE UNIT (2.293.0,
   *  once the daemon gained a searchFull op). This family speaks in FILE LINE
   *  NUMBERS: serving gapInfo/slabs from the device while search read a local
   *  cache copy would put line offsets on TWO sources of truth and teleport
   *  the reader to the wrong place. So gapInfo returns an opaque HANDLE
   *  instead of a bare path — `device:<host>` when the device serves, else
   *  the local file path — and every follow-up (slab / search / turnmap)
   *  honours it. The route treats the handle as opaque (it only checks
   *  truthiness and passes it back), so the whole family switches atomically
   *  or not at all. E5 unit 1 (主开发 r9267): the search is the PAGE ASK (searchPage below) — the hub's own file through the
   *  transcript pool's search op; a paired machine's through its agent's one-batch `searchFull`, said as the old way. */
  async function gapInfo(ref, { ceil = null, press = false, always = false, mark = false, told = null } = {}) {   // `told(fp)` = what is known of that file's second places, to be judged with its facts (row B-54e3: `gap.read`)   // E7 step two: `mark` — the answer names its file (fileMark)   // E1: `ceil` = the load's stamp {ino, byte} (local files only; a device has no resident list)
    const r = norm(ref);
    const viaDev = await tryDevice(r, 'gapInfo', {});
    if (viaDev && viaDev.refused) return { gap: null, fp: DEVICE_HANDLE + r.host, hostFetchError: null, refused: deviceCause(viaDev) };   // B-574d: the machine's reader refused by name (a compressed record too large, one still being unpacked) — never «no gap»
    if (viaDev && viaDev.hasFile) return { gap: withMark(viaDev.gap, null, false), fp: DEVICE_HANDLE + r.host, hostFetchError: null };   // a paired machine's numbers never pass on (its road is closed: no mark)
    if (viaDev && viaDev.hasFile === false) return { gap: null, fp: null, hostFetchError: null };
    const hostFetchError = await refreshRemote(r, { throttled: !press });   // r8097 (1): the throttle is for what the page asks by itself — a person's press asks the machine
    if (r.byAgent && cannotThereWhy(r) && await notItsCopy(r)) return { gap: null, fp: null, hostFetchError: null, refused: Object.assign(new Error('the machine cannot unpack this record, and the copy here is of another file than its window'), { code: 'transcript_reader_restarting', ...cannotThereWhy(r), storageHung: false, readerGone: false, retryAt: null }) };   // B-574d with B-1309 step A: that machine's own word, as `view` says it
    if (await notItsCopy(r)) { const old = tooOld(r); return { gap: null, fp: null, hostFetchError: hostFetchError || `its agent ${old ? 'is too old to give its older lines' : 'gave no answer'}, and the copy here is of another file than its window`, hostFetchCause: old ? 'agent-old' : r.held ? NOT_LOOKED : 'unreachable' }; }   // B-1309 step A: as `view` refuses it
    let known = null;
    const at = await atPlace(r, (p) => factsAt(r, p, ceil, always, known = told && !r.host ? told(p) : null)), fp = at.fp;   // r15241: the place from memory, the file's facts and first line from the worker
    // B-1309 step A3: a window's mark is judged of the copies its conversation is drawn from, and this road may be the first of this hub's life to read them
    if (r.since !== null && fp) { for (const p of (at.out && at.out.parts) || [{ fp }]) STANDS.readBy(p.fp, { host: r.host, backend: r.backend, id: r.sessionId }); await STANDS.recordsHome(r.host, r.backend, r.sessionId); }
    // 主开发 r7942: a fetch THROTTLED here (one a 10 s per conversation) asks nothing — the machine's last answer is read from the
    // harness's note, so a Retry soon after a failed probe is the same cause, never «no gap» read as the conversation's start
    const unanswered = r.host ? uncopied(r) : null;   // r8097 (2)(3): its cause, that machine's
    let gap = null, refused = null, unreadable = null;
    try { if (at.error) throw at.error; if (fp) gap = withMark(at.out, r.sessionId, mark); if (gap && gap.parts) { const { parts } = gap; delete gap.parts; Object.defineProperty(gap, 'parts', { value: parts }); } if (gap && at.out.fid) Object.defineProperty(gap, 'read', { value: { fid: at.out.fid, held: at.out.held || null, told: at.out.still ? known : null } }); }   // B-437e unit 1 B2: the files stay the hub's — never in an answer
    catch (e) { if (e && e.code === 'transcript_reader_restarting') refused = e; else unreadable = readRefusal(e); }   // row B-422c: the reader's refusal carried to the route, never «no gap»; E1: an unreadable transcript is a cause too, never «no gap»
    const causes = { ...(refused ? { refused } : {}), ...(unreadable ? { unreadable } : {}) };
    if (!fp) return { ...causes, gap: null, fp: null, hostFetchError: hostFetchError || (r.held ? 'nobody looked at its machine' : unanswered ? `its machine did not answer its last fetch (${unanswered})` : null), hostFetchCause: r.held ? NOT_LOOKED : unanswered || (hostFetchError ? 'unreachable' : null) };
    return { gap, fp, hostFetchError, ...(r.held ? { hostFetchCause: NOT_LOOKED } : {}), ...causes };   // row B-0577: …and of the copy that is here, too: nobody looked whether it still says what the machine has
  }

  /** Normalize one raw line-range slab (subagent records dropped to match the
   *  display path; orphan tool calls acceptable for read-only browsing). */
  async function gapSlab(ref, fp, fromLine, toLine, parts) {
    if (isDeviceHandle(fp)) {
      const r0 = norm(ref);
      const viaDev = await tryDevice(r0, 'gapSlab', { fromLine, toLine });
      if (viaDev) return viaDev.messages || [];
      return []; // handle said device; a mid-family fallback would mix line spaces
    }
    // (the release's answer, kept for its callers; the route asks gapSlabAt below)
    let records = [];
    try { records = await linesOf(ref, fp, fromLine, toLine, parts); } catch (e) { if (e && e.code === 'transcript_reader_restarting') throw e; }   // row B-422c: the refusal reaches the route
    records = records.filter((rec) => !isSubagentMessage(rec));
    const r = norm(ref);
    const mm = slabManager(r, 'gap', fromLine); // a slab carries no session_meta — only the reader knows the file
    gateRun(r, () => mm.convertHistory(records));   // a paired machine's slab read here: the device road's gate
    return mm.tail(mm.total);
  }

  /** did the message `key`, one of whose records stands at `line`, begin ABOVE that line? The nearest record above that is a part of a message (a call's
   *  result may stand between two of them; a helper's is none of ours) says so; none within the second look: not known, so «yes», the
   *  rule as it was. Asked of a read downward, and of any page of one message alone (gapSlabAt) */
  async function beganAbove(ref, fp, line, key) {
    for (const back of [16, 1024]) {
      const from = Math.max(0, line - back), parts = (await linesOf(ref, fp, from, line)).filter((rec) => !isSubagentMessage(rec) && SEAM.runKeyOf(rec));
      if (parts.length) return SEAM.runKeyOf(parts[parts.length - 1]) === key;
      if (!from) return false;
    }
    return true;
  }

  /** E1 «THE SEAM TELLS THE TRUTH» (主开发 r7068 / r7081 / r7092): the slab the ROUTE answers — {messages, fromLine, toLine, runCut}.
   *  - IDS: minted with `prefix` (the conversation's own hub session id, once the route has judged it; else the release's 'gap').
   *  - RUN STARTS: a slab starting past line 0 skips its leading records of one message (they may continue a run that began above);
   *    the answered fromLine is the first kept line, so the next older slab ends exactly at a run start. A downward read (`snapEnd`)
   *    drops its trailing records of one message the same way, unless it reached the file's end; the next one BEGINS at that message, and
   *    keeps it (beganAbove): skipped there as well, the message stood on neither of the two pages. `follows` = the page above is drawn down
   *    to this very line, so records of a message begun above it come with no other page either (a page trimmed inside a message, a file
   *    that grew inside one): they are kept, under the exit's ids. A jump's page says it only when its line lay among such records; else the older page
   *    above it brings them.
   *  - THE EXIT: a slab that holds parts of ONE message alone, one begun above it (beganAbove), skips nothing; that key's cards take its first line in the discriminator
   *    (history-seam exitId) and `runCut` says it; `cutKey` (the stamp's own exit: the resident began inside a message) does the same
   *    to this slab's cards of that key.
   *  - CAUSES: a paired machine that did not answer, a local read that failed → a named refusal, never an empty slab. */
  /** the answering lines of a slab's open calls (src/transcript-folds.js resLines, in the folds worker: off the loop) → their records,
   *  each carrying only the asked calls' tool_result blocks — inside the page's own wait (RANGE_WAIT_MS unless a leg places it), else
   *  refused by name (range-not-ready) */
  async function slabResults(ref, fp, ids, from, waitMs = RANGE_WAIT_MS) {
    const key = `${from}:${ids.join(',')}`, cur = RES_ASKS.get(fp);
    let p;
    if (cur && cur.key === key) p = cur.p;   // r10682 R6: the second press joins the first
    else {
      const before = cur ? cur.p.then(() => { }, () => { }) : Promise.resolve();
      p = before.then(() => require('./adapters/codex.js').transcriptFoldsAsync(fp, norm(ref).backend || 'claude', { kind: 'resultLines', ids, from }));
      const entry = { key, p }; RES_ASKS.set(fp, entry);
      p.then(() => { }, () => { }).then(() => { if (RES_ASKS.get(fp) === entry) RES_ASKS.delete(fp); });
    }
    let ans;
    try { ans = await within(p, waitMs); }
    catch (e) { if (e && e.code === 'transcript_reader_restarting') throw e; if (e && FILE_FAULTS.has(e.code)) throw readRefusal(e); throw notReadYet(); }
    if (ans === undefined || !ans || !Array.isArray(ans.found)) throw notReadYet();   // past the page's own wait: the column goes on in the worker
    if (Array.isArray(ans.short) && ans.short.length) throw notReadYet();   // r10682 R2: a line that came back short is NOT READ — the page refused by name, never «running»
    const N0 = require('./message-manager.js').PICTURE_N0;   // r10747 (3): the handed block's own picture ordinal, on the tree's own symbol
    return ans.found.filter((x) => x && x.rec && Number.isFinite(x.line)).sort((a, b) => a.line - b.line)
      .map((x) => { const blk = x.rec.message && Array.isArray(x.rec.message.content) ? x.rec.message.content[0] : null; if (blk && typeof blk === 'object' && Number.isInteger(x.n0) && x.n0 >= 0) blk[N0] = x.n0;
        return Object.defineProperty(x.rec, '__line', { value: x.line, enumerable: false, configurable: true, writable: true }); });
  }
  /** THE MACHINE's OWN ANSWER to a hub's slab ask (src/agentd/agentd.js gapSlab; E1 主开发 r8097, THE SLAB's RESULTS r10681): `snap` the
   *  run-snapped slab, else the release's (an older hub); `results` (asked only by a hub that read 'gap-results') — its open calls'
   *  results inside the handed wait (`waitMs`), and every cause BY NAME as the answer ({ refused }): a throw here reaches the hub as a
   *  failed op, which it can only say as «device unreachable». Without `results` the answer is the agent's as it stood */
  async function gapSlabHere(ref, p = {}) {
    const named = !!(p && p.results), t0 = Date.now();
    // r10710 (ii): results are answered with the run-snapped slab only (the hub's ask always carries snap) — asked without, refused by name
    if (named && !p.snap) return { refused: 'transcript-unreadable', why: 'results are answered with the run-snapped slab only' };
    let g;
    try { g = await gapInfo(ref); } catch (e) { if (!named) throw e; return namedRefusal(e); }
    if (named && (g.refused || g.unreadable)) return namedRefusal(g.refused || g.unreadable);   // r15241: the place's own cause (a reader that refused, a file that could not be read), never «not on this machine»
    if (!g.fp) return named ? { refused: 'transcript-unreadable', why: 'not on this machine' } : { messages: [] };   // r10681 law 3: never an empty page in a cause's place
    if (!p.snap) return { messages: await gapSlab(ref, g.fp, Number(p.fromLine) || 0, Number(p.toLine) || 0, partsIn(g.gap)) };
    try {
      const sl = await gapSlabAt(ref, g.fp, Number(p.fromLine) || 0, Number(p.toLine) || 0, { prefix: 'gap', snapEnd: !!p.snapEnd, follows: !!p.follows, totalLines: Number(p.totalLines) || Infinity, cutKey: typeof p.cutKey === 'string' ? p.cutKey : null, parts: partsIn(g.gap),
        ...(named ? { results: true, rangeWaitMs: deviceWaitOf(p.waitMs), resultsSince: t0 } : {}) });   // r10772 R6: the wait counted when the results are asked
      return { messages: sl.messages, fromLine: sl.fromLine, toLine: sl.toLine, runCut: sl.runCut };
    } catch (e) { if (!named) throw e; return namedRefusal(e); }
  }
  /** the converter of a page of older lines: one that begins below the file's first line says so (src/message-manager.js _readChain: what a rewind in the terminal took back may lie above it) */
  const slabManager = (r, prefix, from) => { const mm = createMessageManager(r.backend, prefix, { threadId: r.sessionId }); if (from > 0) mm.belowStart = true; return mm; };
  async function gapSlabAt(ref, fp, fromLine, toLine, { prefix = 'gap', snapEnd = false, follows = false, totalLines = Infinity, cutKey = null, ranges = false, meets = null, jump = false, stamp = null, rangeWaitMs = null, ceilLine = null, results = false, resultsSince = null, parts, once = null, bytes = null, since = null } = {}) {   // `since`: when the ask this page is read for began (one may read up to four, src/server/read-once-file.js pageOf): the wait is the ask's, not each page's
    // A RECORD IS READ ONCE (row B-54e3, unit B): `once` = the places of the asking window (src/read-once.js placesFor). The page is drawn whole all the same, for what a rewind took back is
    // told by the cards it was said behind; with it goes `apart`, what its own records say by themselves, by which the caller lays each at its one place (src/read-once.js onePlace). Never in an answer
    const cardsOf = async (list) => { const r = norm(ref); await new Promise((res) => setImmediate(res)); const mm = slabManager(r, prefix, list.length ? list[0].__line : 0); gateRun(r, () => mm.convertHistory(list)); return mm.tail(mm.total); };   // the loop turns between two conversions
    /** `all` = the cards of every one of `records` (null: converted here); `tail` = those past the page's end are answers alone, of its calls (slabResults) */
    const withApart = async (page, records, all = null, tail = false) => {
      if (!once) return page;
      const held = Number.isFinite(ceilLine) ? ceilLine : Infinity, isOwn = (rec) => once.own(rec.__line), put = (value) => Object.defineProperty(page, 'apart', { value });
      if (records.every(isOwn)) return put({ calls: new Set(), held });
      // the answers read past the page's end go with the calls they answer
      const made = new Set(records.filter(isOwn).flatMap(SEAM.toolUseIdsOf)), other = new Set(records.filter((rec) => (tail && rec.__line >= page.toLine ? !SEAM.toolResultIdsOf(rec).some((id) => made.has(id)) : !isOwn(rec))));
      return put({ calls: ONCE.callsKept(records, once), ...ONCE.readApart(all || await cardsOf(records), await cardsOf(ONCE.listFacts(records, other, { whole: true })), once), held });
    };
    // E4 stage 1 (主开发 r8154): `ranges` (the route's: rangeRoad) asks THE RANGE's CARDS first; any other answer is E1's
    // slab below, said by `cards` (its reason). Without `ranges` this door answers E1's slab byte for byte
    let cards = null;
    if (ranges) {
      const rc = await rangeCardsOf(ref, fp, fromLine, toLine, { prefix, down: snapEnd, cutKey, apart: meets === 'hub', waitMs: rangeWaitMs ?? PAGE_WAIT_MS - (since === null ? 0 : Date.now() - since), ceil: !jump && Number.isFinite(ceilLine) ? ceilLine : null, bytes, stamp });   // (a jump's pages go on through the list's own lines: no list stands beside them)
      if (rc && Array.isArray(rc.messages)) {
        const page = { messages: rc.messages, fromLine: rc.fromLine, toLine: rc.toLine, runCut: null, cards: 'range' };
        // the pass hands on cards, not their records: they are read here, with the EDGE lines before the page and behind it, for a card may begin above it and its last one has the words of what follows;
        // and farther, FAR lines at most either way, where those do not tell it (intoAbove, sameWords). MORE THAN ABOUT_MAX BYTES OF THEM: the page goes by its own lines alone, or by as many as were read
        // before. What was written over an edge that no line read reaches past stands on both sides of it (acrossEdges, stays)
        const top = Math.max(0, rc.fromLine - ONCE.FAR), end = Math.min(totalLines, rc.toLine + ONCE.FAR); let lo = Math.max(0, rc.fromLine - ONCE.EDGE), hi = Math.min(end, rc.toLine + ONCE.EDGE), l = once ? top : end;
        while (l < end && once.own(l)) l++;
        if (l >= end) return withApart(page, []);
        const lines = async (a, b) => { try { const got = await linesOf(ref, fp, a, b, parts, { a: Math.min(a, lo), b: Math.max(b, hi), from: rc.fromLine, to: rc.toLine, max: ABOUT_MAX }); return got && got.filter((rec) => !isSubagentMessage(rec)); } catch (e) { if (e && e.code === 'transcript_reader_restarting') throw e; throw readRefusal(e); } };
        let near = await lines(lo, hi), more = null;
        if (!near) { lo = rc.fromLine; hi = rc.toLine; near = await lines(lo, hi); }
        let all = await cardsOf(near);
        while (lo > top && ONCE.intoAbove(rc.messages, all, once, rc) && (more = await lines(Math.max(top, lo - 512), lo))) { near = more.concat(near); lo = Math.max(top, lo - 512); all = await cardsOf(near); }
        while (hi < end && !ONCE.sameWords(rc.messages, all, once) && (more = await lines(hi, Math.min(end, hi + 512)))) { near = near.concat(more); hi = Math.min(end, hi + 512); all = await cardsOf(near); }
        await withApart(page, near, all);
        page.apart.extra = ONCE.acrossEdges(rc.messages, all, once, rc, page.apart); page.apart.kept = ONCE.stays(rc.messages, all, once);
        for (const k of ['words', 'extra']) for (const [at, c] of page.apart[k] || []) if (c.srcLine < rc.fromLine || c.srcLine >= rc.toLine) page.apart[k].delete(at);
        return page;
      }
      cards = (rc && rc.notHere) || 'slab';
    }
    if (isDeviceHandle(fp)) {
      // r8097: the machine's agent reads the RUN-SNAPPED slab (`snap`: its lines start at a run start, as the hub's), and answers the
      // lines it really covers; an older agent answers the release's lines, as asked
      // THE SLAB's RESULTS ON A PAIRED MACHINE (主开发 r10681): `results` asked only of an agent that names 'gap-results', with the page's
      // own wait handed down (one wait); its refusal comes back BY NAME and is thrown as that cause — «device unreachable» only where
      // the machine was not reached (no answer at all). An agent without the word: the old slab, the older agent's road
      const viaDev = await tryDevice(norm(ref), 'gapSlab', { fromLine, toLine, snap: 1, ...(snapEnd ? { snapEnd: 1 } : {}), ...(follows ? { follows: 1 } : {}), ...(Number.isFinite(totalLines) ? { totalLines } : {}), ...(cutKey ? { cutKey } : {}) },
        { capParams: results ? { cap: 'gap-results', params: { results: 1, waitMs: deviceWaitOf(rangeWaitMs) }, late: 'range-not-ready' } : null });
      if (!viaDev) throw nothingThere(norm(ref));
      if (viaDev.refused) throw deviceCause(viaDev);
      return { messages: viaDev.messages || [], fromLine: Number.isFinite(viaDev.fromLine) ? viaDev.fromLine : fromLine, toLine: Number.isFinite(viaDev.toLine) ? viaDev.toLine : toLine, runCut: viaDev.runCut || null, ...(cards ? { cards } : {}) };
    }
    let records = [];
    try { records = await linesOf(ref, fp, fromLine, toLine, parts); } catch (e) { if (e && e.code === 'transcript_reader_restarting') throw e; throw readRefusal(e); }
    // 主开发 r16182: a last line still being written reads as nothing: a page read downward to the file's end ends above it, and the next one brings it whole
    const read = records.length ? records[records.length - 1].__line + 1 : fromLine;
    records = records.filter((rec) => !isSubagentMessage(rec));
    let from = fromLine, to = snapEnd && toLine >= totalLines && read < toLine ? read : toLine, runCut = null, going = null;
    const lineOf = (rec, dflt) => (rec && Number.isFinite(rec.__line) ? rec.__line : dflt);
    if (fromLine > 0 && records.length) {
      const lead = SEAM.leadingRun(records, { runs: runsIn(norm(ref)) });
      if (lead.n && (snapEnd || lead.whole)) {
        let above; try { above = await beganAbove(ref, fp, fromLine, lead.key); } catch (e) { if (e && e.code === 'transcript_reader_restarting') throw e; throw readRefusal(e); }
        if (!above) Object.assign(lead, { n: 0, whole: false });
        else if (snapEnd && follows && !lead.whole) { going = { key: lead.key, line: fromLine }; lead.n = 0; }
      }
      if (lead.whole) runCut = { key: lead.key, line: fromLine };
      else if (lead.n) { records = records.slice(lead.n); from = lineOf(records[0], fromLine); }
    }
    if (snapEnd && toLine < totalLines && records.length && !runCut) {
      const tail = SEAM.trailingRun(records);
      if (tail.n && !tail.whole) { to = lineOf(records[records.length - tail.n], toLine); records = records.slice(0, records.length - tail.n); }
    }
    // THE SLAB's RESULTS (主开发 r10436 / r10571): a call this slab leaves open — its result past the slab's last line — is drawn WITH its
    // result, as the whole conversion draws it. The folds worker's RESULT COLUMN names the answering line (read back there: never
    // another call's) inside the page's own wait; past it, or the lane's own fault, the page is REFUSED by name — never a card
    // «running…» for a call not looked for. A call no line of the file answers is drawn as the whole conversion draws it. `results`:
    // the HUB's caller alone (its gap route) — the device agent's own slab asks none (主开发 r10571 (f): its road unchanged)
    const open = results ? openCallsOf(records) : [];
    // r10772 R6: on a machine (`resultsSince`, the ask's receipt) the results' wait is counted HERE, after the slab's own read: the handed
    // wait, never past DEVICE_WAIT_MAX less what the ask has spent so far
    if (open.length) records = records.concat(await slabResults(ref, fp, open, to, Number.isFinite(resultsSince) ? agentWaitOf(rangeWaitMs, Date.now() - resultsSince) : rangeWaitMs ?? RANGE_WAIT_MS));
    const r = norm(ref);
    const mm = slabManager(r, prefix, from); // a slab carries no session_meta — only the reader knows the file
    gateRun(r, () => mm.convertHistory(records));   // a paired machine's slab read here: the device road's gate
    let messages = mm.tail(mm.total);
    const own = messages;   // as the page's own lines have them: what the edge lines complete, or take away, is none of what its records are read apart for (withApart)
    if (ranges && meets === 'range') messages = await edgeCards(ref, fp, messages, { down: snapEnd, from, to, lim: jump || !Number.isFinite(ceilLine) ? totalLines : ceilLine, parts, prefix });
    const exits = [runCut, going, cutKey ? { key: cutKey, line: from } : null].filter(Boolean);
    if (exits.length) messages = messages.map((m) => { let id = m.id; for (const x of exits) id = SEAM.exitId(id, prefix, x.key, x.line); return id === m.id ? m : { ...m, id }; });
    return withApart({ messages, fromLine: from, toLine: to, runCut: runCut ? 'inside-one-message' : null, ...(cards ? { cards } : {}) }, records, own, true);
  }

  /** A PAGE DRAWN BY THE HUB ITSELF BESIDE ONE OF THE PASS (主开发 r18016, rule (a); src/history-pass.js rangeIn has the other half). A page of the pass says nothing of a record that completes a card above
   *  it, for that card has it; so a page drawn here ABOVE one reads the EDGE lines behind its end and takes what they complete, and one drawn here BELOW one reads the EDGE lines before it and leaves out
   *  the cards that went into theirs. Told by a card's line and kind (a hook's, a safety stop's, a document's page pictures); a record farther off than that is not looked for */
  async function edgeCards(ref, fp, messages, { down, from, to, lim, parts, prefix }) {
    const kindOf = (m) => (m.imageAttachment === true ? 'pages' : m.noticeKind === 'safety-stop' ? 'stop' : m.content && m.content[0] && m.content[0].hookData ? 'hook' : null);
    const near = new Set(messages.filter((m) => kindOf(m) && Number.isFinite(m.srcLine) && (down ? m.srcLine < from + ONCE.EDGE : m.srcLine >= to - ONCE.EDGE)));
    const a = down ? Math.max(0, from - ONCE.EDGE) : Math.min(...[...near].map((m) => m.srcLine)), b = down ? Math.max(...[...near].map((m) => m.srcLine)) + 1 : Math.min(lim, to + ONCE.EDGE);
    if (!near.size || !(down ? a < from : b > to)) return messages;
    let recs; try { recs = await linesOf(ref, fp, a, b, parts, { a, b, from: a, to: b, max: ABOUT_MAX }); } catch (e) { if (e && e.code === 'transcript_reader_restarting') throw e; throw readRefusal(e); }
    if (!recs) return messages;   // more bytes than are read about a page: it stands by its own lines
    const r = norm(ref), mm = createMessageManager(r.backend, prefix, { threadId: r.sessionId });
    gateRun(r, () => mm.convertHistory(recs.filter((rec) => !isSubagentMessage(rec))));
    const whole = new Map(mm.tail(mm.total).filter(kindOf).map((m) => [`${kindOf(m)} ${m.srcLine}`, m])), twin = (m) => whole.get(`${kindOf(m)} ${m.srcLine}`);
    return down ? messages.filter((m) => !near.has(m) || twin(m)) : messages.map((m) => (near.has(m) && twin(m) ? { ...m, content: twin(m).content } : m));
  }

  /** E4 STAGE 1 (主开发 r8146 / r8154; the ten lines §1 / §5 / §7): THE RANGE's CARDS — the lines [fromLine, toLine) of a LOCAL claude
   *  transcript as the WHOLE conversion draws them: the converter's own pass in the transcript pool's lane 'convert' (src/history-pass.js
   *  through src/adapters/codex.js transcriptConvert), with the hub's own inputs (the conversation's sent rows, chat.hideEmptyHooks).
   *  At most RANGE_BYTES of records a range (the lane moves the start up, or a downward read's end down: the answer says its lines), and
   *  beside them the lines that fold into one of its cards from below, 64 a card, a document's page pictures among them.
   *  The pass walks the file to its end before its first range (about 2 s a GiB at the probe's rate, and slower the more records a MiB holds); an answer later than `waitMs` is
   *  NOT waited for — { notHere: 'late' }, the route answers E1's slab and the pass goes on. NOR IS ONE THAT CANNOT COME IN TIME (主开发 r17893): of a long file (`bytes`, as the worker
   *  that read this page's facts found it: no look at the file here) what is held of the pass is asked first, and where the rest is more than a walk covers in the wait, the slab answers at once and the walk is started, or left to go on. A paired machine's file: { notHere } at
   *  once; a harness whose converter has no pass (the lane says it: noPass) and a conversation past the lane's budget, by name.
   *  A message the list's first line cuts in two keeps E1's exit there (`cutKey`) on this side, so no range card's id meets a card of the list's.
   *  gapSlabAt's own road (its door: one reply, one consume) → { messages, fromLine, toLine } | { notHere } */
  async function rangeCardsOf(ref, fp, fromLine, toLine, { prefix = 'gap', down = false, cutKey = null, apart = false, waitMs = PAGE_WAIT_MS, ceil = null, bytes = null, stamp = null } = {}) {
    const r = norm(ref);
    if (isDeviceHandle(fp) || r.host) return { notHere: 'device' };   // the hub's own copy of such a file too (主开发 r16782, row 8): its list has no stamp, so nobody could say where these cards end and the list begins
    if (!(waitMs > 0)) return { notHere: 'late' };   // an earlier page of the same ask waited it out
    const q = { kind: 'range', a: fromLine, b: toLine, ...(down ? { down: true } : {}), ...(Number.isFinite(ceil) ? { ceil, ...(stamp && Number.isFinite(stamp.began) ? { began: stamp.began } : {}) } : {}), ...(apart ? { apart: true } : {}), maxBytes: RANGE_BYTES, prefix, threadId: r.sessionId, sent: require('./sent-provenance.js').rowsOf(r.sessionId) || [], hideEmptyHooks: hideEmptyHooksNow() };
    // E4 law (b), 主开发 r9600: ONE WALK A CONVERSATION — a walk of this pass in flight (an attach's, a first turn's) is JOINED within this
    // page's own wait (a person waits here: the walk's pages go first from now, law c), then the range is asked; past the wait: «late»
    const key = walkKey(fp, prefix, r.sessionId);
    const t0 = Date.now();
    if (walkMsOf(stamp, bytes || 0) > waitMs) {   // (a file a walk covers in the wait is asked for as it is: nothing is asked beside it)
      const w = WALKING.get(key), held = w && (w.pos > 0 || w.size > 0) ? w.pos : await heldNow(fp, r.backend, prefix, r.sessionId, { ms: PAGE_STATUS_MS });
      // A WORKER THAT DOES NOT SAY HOLDS NOTHING HERE (undefined): begun just now, its pass let go with the one before it, or deep in a walk. Waited for all the same, the first older page of 1 GB came after 2.3 s
      if (held !== null && walkMsOf(stamp, bytes - (held || 0)) > waitMs) { walkPass(fp, r.backend || 'claude', { prefix, threadId: r.sessionId, why: 'page' }).then((t) => t.done && t.done.catch(() => { })); return { notHere: 'late' }; }
    }
    const turn = await walkTurn(key, 'page', () => convertAsk(key, fp, r.backend || 'claude', q), { attended: true, deadline: t0 + waitMs });
    if (!turn.done) return { notHere: 'late' };   // the walk in flight goes on; E1's slab answers this page
    const ask = turn.done;
    ask.catch(() => { });   // an answer no longer waited for: its failure is the next ask's own
    let timer = null;
    const late = new Promise((res) => { timer = setTimeout(() => res(RANGE_LATE), Math.max(0, waitMs - (Date.now() - t0))); });
    let x;
    try { x = await Promise.race([ask, late]); }
    catch (e) {
      if (e && e.code === 'transcript_reader_restarting') throw e;   // the reader's refusal: its own words (E1)
      if (e && FILE_FAULTS.has(e.code)) throw readRefusal(e);   // the FILE could not be read: E1's cause by name
      console.warn(`[transcript] the convert lane did not answer an older page (${(e && (e.code || e.message)) || e}) — E1's slab answers it`);
      return { notHere: 'lane' };   // the LANE's own fault (a worker gone, its deadline, a busy turn): the older page is E1's slab, said
    }
    finally { clearTimeout(timer); }
    if (x === RANGE_LATE) return { notHere: 'late' };
    if (x && x.overBudget) return { notHere: 'over-budget' };   // r8943 (A): past the lane's bound — E1's slab, said on the page
    if (x && x.noPass) return { notHere: String(x.noPass) };   // the harness's converter has no pass (the lane's word, never an id branch here)
    const from = Number(x && x.from), to = Number(x && x.to);
    let messages = Array.isArray(x && x.messages) ? x.messages : [];
    if (cutKey) messages = messages.map((m) => { const id = SEAM.exitId(m.id, prefix, cutKey, from); return id === m.id ? m : { ...m, id }; });
    return { messages, fromLine: Number.isFinite(from) ? from : fromLine, toLine: Number.isFinite(to) ? to : toLine };
  }

  /** THE OLD WAY's whole-file scan (E5 unit 1, 主开发 r9267 (1) / (2)): on the hub it is asked ONLY of a paired machine's agent (a
   *  device handle — searchPage's old way: one batch, the oldest 500, the record's raw text); its local road is the DEVICE's own op body
   *  (src/agentd/agentd.js transcript-op 'searchFull' calls it with the machine's own file) and never the hub's for a conversation of
   *  its own (searchPage). It goes with the device's op (E10's block: a new op is a signed agent release). */
  async function searchFull(ref, fp, q) {
    if (isDeviceHandle(fp)) { const r = norm(ref), res = await tryDevice(r, 'searchFull', { q }); if (!res) throw await failedThere(r); return res; }   // E1: a cause, never «no match»
    const { backend } = norm(ref), parts = await linePartsOf(ref, fp);
    if (!parts) return searchJsonlFull(fp, backend, q);
    // B-437e unit 1 B2: a machine's own scan of a conversation in several files — one after the other, each up to where the history left it, the lines counted over all
    const out = { matches: [], truncated: false }, notRead = [];
    let notReadMore = 0;
    for (const p of parts) {
      const x = searchJsonlFull(p.fp, backend, q, OLD_WAY_MAX - out.matches.length, { to: p.lines ?? Infinity }), up = (m) => ({ ...m, line: m.line + p.from });
      out.matches.push(...x.matches.map(up)); notRead.push(...(x.notRead || []).map(up)); notReadMore += x.notReadMore || 0;
      if (x.truncated) { out.truncated = true; break; }
      await new Promise((res) => setImmediate(res));   // the agent's loop turns between two files
    }
    if (notRead.length) { notReadMore += Math.max(0, notRead.length - 32); Object.assign(out, { notRead: notRead.slice(0, 32), notReadMore }); }   // the scan's own cap (NOT_READ_MAX)
    return out;
  }
  const OLD_WAY_MAX = 500;   // searchJsonlFull's own

  // ── E5 UNIT 1, COMMIT 2 (lane bl-chat-c; 主开发 r9257 / r9267, the ten lines §2 / §3 / §8): THE PAGE ASK's ANSWER ──
  // ONE SEARCH FOR EVERY CONVERSATION, a page at a time, NEWEST FIRST (the route's `search=<q>&page=1[&before=<line>]`):
  //   · THE HUB's OWN conversation with a file: the transcript pool's search op over EVERY line of it (src/adapters/codex.js
  //     transcriptSearchAsync — its own lane, bounded, a newer ask superseding the older) → { hits, covered, notSearched, more, before },
  //     then THE WINDOW THE HUB HOLDS joined in memory (joinResident): each hit whose card the hub's list holds gets its `index` there,
  //     and the HUB-ONLY cards of that list (a notice, a peer's card: no transcript record) that match are searched with the same
  //     extractor (the normalizer's own _extractText) and placed by their ANCHOR LINE — the line of the nearest card before them whose
  //     line this page knows (its own srcLine, or a hit of this page), else the resident's first line — each on the one page whose span
  //     holds that line;
  //   · A PAIRED MACHINE's conversation (ruling (1): no new device op): TODAY's search, said — its agent's whole-file scan when the
  //     machine serves the family AND the file has a gap (a device handle: oldRoad 'file', what passed its 500 named not searched;
  //     r9484 MUST 2: a file with no gap keeps the release's card list, whose hits carry their index), else the card list
  //     (its agent's `searchIndexed`, or the hub's copy read here: oldRoad 'list') — `oldWay: true`, one batch, `more` false. Where the
  //     asking window reads this hub's copy (row B-1309: gapInfo handed that file, not a device handle) and the copy is longer than what the
  //     hub holds of it, the copy is searched as any file of the hub's own;
  //   · a conversation of the hub's with NO file here (a harness that keeps none): its card list, the same old way.
  // THE QUERY IS NEVER IN THE ANSWER and never in a log line (ruling (5)): a preview is card text around the words.
  const HUB_ONLY = /^s\d+(?:\.\d+)?$/;   // a card minted outside any record (src/message-window.js _nextId's s-fallback): no transcript record
  /** a card id's record part — `<prefix>:<recordKey>[.n]` without its prefix (a live card's is the hub session's, a jump read's «gap») */
  const cardKeyOf = (id) => { const s = String(id == null ? '' : id), i = s.indexOf(':'); return i < 0 ? '' : s.slice(i + 1); };
  async function searchPage(ref, fp, q, { before = null, prefix = 'gap', gap = null, signal = null, asker = null, listFrom = null, rs = null, sid = null, once = null } = {}) {
    const r = norm(ref), query = String(q == null ? '' : q);
    if (!fp || (r.host && (!gap || isDeviceHandle(fp)))) return oldWayPage(ref, fp, query, gap, { rs, sid });
    // B-437e unit 1 B2: a page of a conversation in several files reads ONE of them, the newest below `before`; the next page goes on in the one before it
    const parts = gap && gap.parts, at = parts ? parts.filter((p) => !Number.isFinite(before) || p.from < before).pop() || parts[0] : null;
    const from = at ? (Number.isFinite(before) ? Math.min(before - at.from, at.lines ?? Infinity) : at.lines) : before;   // null: from the file's end
    const x = pageOver(at, await require('./adapters/codex.js').transcriptSearchAsync(at ? at.fp : fp, r.backend || 'claude', query, { before: Number.isFinite(from) ? from : null, prefix, threadId: r.sessionId, sent: require('./sent-provenance.js').rowsOf(r.sessionId) || [], hideEmptyHooks: hideEmptyHooksNow(), signal, ...(typeof asker === 'string' && asker ? { asker } : {}) }), before);   // r9484 (b): one ask an asker and a file
    if (x && x.superseded) return { superseded: true };   // a newer ask of this conversation took its place: dropped, never queued
    if (!x || x.stopped) return { stopped: true };        // the asker hung up
    if (r.memo && !ownsItsList(ref, { rs, sid }) && r.inList && r.inList.short && mayShort(r)) r.memo.short = true;   // the asking window's list began at the newest part: the hits are placed in that one, as its pages are
    const page = { hits: Array.isArray(x.hits) ? x.hits : [], covered: Array.isArray(x.covered) ? x.covered : null, notSearched: Array.isArray(x.notSearched) ? x.notSearched : [], more: !!x.more, before: x.more && Number.isFinite(x.before) ? x.before : null };
    if (once) await hitsOnce(ref, page, query, once, { gap, rs, sid });   // before the list's own cards are looked for
    await joinResident(ref, page, query, { gap, first: !Number.isFinite(before), listFrom, rs, sid });
    return page;
  }
  /** A RECORD WRITTEN TWICE IS FOUND ONCE (row B-54e3): the search reads every line, so it finds each place. One whose record has its place above the list is told there (what only the second
   *  place's card holds, an answer written once, is in the card there too); one the list holds goes where the list's card has the words, for that card is found by itself; else it stays,
   *  as the card of such a call does on the page (src/read-once.js callsKept). A list that cannot be had: it stays. AND A LIST NOBODY HOLDS IS NOT READ FOR A PAGE THAT LIES WHOLLY ABOVE IT
 *  (joinResident reads none for it either): a loaded conversation's stands in memory, another's (a View History, a conversation no window has open) would be read and drawn whole at each such
 *  page. NAMED: there the hit of such a second place stays, beside the one the first page found in the list */
  async function hitsOnce(ref, page, q, once, { gap = null, rs = null, sid = null } = {}) {
    const twice = page.hits.filter((h) => Number.isFinite(h.line) && !once.own(h.line)), gone = new Set();
    if (!twice.length) return;
    const own = ownsItsList(ref, { rs, sid }), above = !!page.covered && !(page.covered[1] > (gap && Number.isFinite(gap.tailStartLine) ? gap.tailStartLine : 0));
    let mm = null, cards = null;   // cards: the list's, by the message each is of and by its record; one reading of the list, at the first need
    if (twice.some((h) => !once.above(h.line)) && (!above || (!own && liveWithHistory(norm(ref))))) try { mm = (await (own ? ownView(ref, rs, sid) : view(ref))).mm || null; } catch { mm = null; }
    const N = q.toLowerCase(), CT = require('./card-search-text.js'), partOf = (id) => cardKeyOf(id).replace(/@L\d+/, '').replace(/\.\d+$/, ''), part = new Map(page.hits.map((h) => [h, partOf(h.id)]));
    const place = (h, line) => `${line} ${part.get(h)}`, there = new Set(page.hits.map((h) => place(h, h.line)));
    const listed = (h) => {
      if (!cards) { cards = new Map(); for (const m of (mm && Array.isArray(mm.messages) ? mm.messages : [])) if (m) for (const k of new Set([partOf(m.id), m.uuid ? `u:${m.uuid}` : ''])) { const l = cards.get(k); if (l) l.push(m); else if (k) cards.set(k, [m]); } }
      return cards.get(part.get(h)) || [];
    };
    const hasWords = (m) => { try { return String(CT.cardSearchText(m, CT.formOf(mm)) || '').toLowerCase().includes(N); } catch { return false; } };   // by the name: a list's card knows no line, as a rule
    for (const h of twice) {
      const at = once.at(h.line);
      if (!once.above(h.line)) { if (listed(h).some(hasWords)) gone.add(h); }
      else if (there.has(place(h, at))) gone.add(h);   // by the message: a copy that begins inside one numbers its cards from there
      else { h.line = at; there.add(place(h, at)); }
    }
    page.hits = page.hits.filter((h) => !gone.has(h)).sort((a, b) => b.line - a.line);
  }
  /** THE WINDOW THE HUB HOLDS, joined to one page (above). Read only when the page reaches it (its span past the resident's first line),
   *  through the hub's own list — a live conversation's loaded normalizer as it stands, else the request's view (the list the page's
   *  window and its jumps read: the same indexes). A list that could not be had is SAID (`hub-cards`), never «no match».
   *  THE SEAM (主开发 r9484 (c)): on the FIRST page the memory road also answers for every card the disk walk cannot see yet — a card of
   *  the list that is not hub-only whose srcLine is not known (a live card carries none) or lies at or past the walk's top (`covered[1]`,
   *  its whole lines; nothing walked: every such card) — searched with the op's own extractor (src/card-search-text.js, the list's form),
   *  placed by its line (else the anchor rule below), with its index; a card whose record part a disk hit of this page carries is skipped
   *  (never counted twice; a later page's copy the page keeps once, by its id). The streaming reply, whose record is not a whole line yet,
   *  is found so.
   *  A VIEW HISTORY's HITS ARE PLACED IN ITS OWN LIST (E8 unit 11, 主开发 r16307): the one its bar's mark names; never by another list's count */
  const ownsItsList = (ref, { rs, sid }) => !!followed({ rs, sid }) || !ref.host && ((typeof rs === 'string' && !!rs) || (/^view-/.test(String(sid || '')) && !activeSessions.get(sid) && (() => { try { return harnessOf(ref.backend || 'claude').Normalizer?.CARD_UUID === true; } catch { return false; } })()));   // (a paired machine's window has none here, and its mark is of another kind: `listFor`)
  const CLOCKS_MS = 1000, SAID_WITHIN_MS = 30 * 60000;   // two processes' clocks; the longest from a message's first piece to its line in the program's file
  async function joinResident(ref, page, q, { gap = null, first = true, listFrom = null, rs = null, sid = null } = {}) {
    const lo = gap && Number.isFinite(gap.tailStartLine) ? gap.tailStartLine : 0;   // the resident's first line (the whole file: no gap)
    const span = page.covered;
    if (span && !(span[1] > lo)) return;   // this page lies wholly below what the hub holds
    if (!span && !first) return;           // a page that covered nothing: the first one joined the hub's cards
    let v = null;
    try { v = ownsItsList(ref, { rs, sid }) ? await ownView(ref, rs, sid) : await view(ref); } catch { v = null; }
    const mm = v && v.mm;   // none: a list that could not be read, or a window's own that is refused, or not named: its hits have no position here, and are landed by their line
    if (!mm || !Array.isArray(mm.messages) || v.notLoaded) { page.notSearched.push({ from: null, to: null, why: 'hub-cards' }); if (rs && v && v.moved) page.listMoved = true; return; }   // a mark refused: the window hears it here as at any ask
    if (otherList(norm(ref), v)) { page.notSearched.push({ from: null, to: null, why: 'hub-cards' }); return; }   // another list than the asking window counts in: a place in it is another card there. Its hits are landed by their line, as those above a list are
    if (floorOf(v)) page.historyFloor = { ...floorOf(v) };   // E8 cut (ii) unit 11: the hits' positions are true ones, at or above it
    const list = mm.messages, at = new Map(), lineOf = new Map();
    for (let i = 0; i < list.length; i++) { const k = cardKeyOf(list[i] && list[i].id); if (k && !at.has(k)) at.set(k, i); }
    const posOf = (i) => (typeof mm.posOf === 'function' ? mm.posOf(i) : i);   // E8 cut (i): every index said is a position
    const N = q.toLowerCase(), CT = require('./card-search-text.js');
    // 主开发 r16180: TWO PLACES OF THE FILE ARE TWO CARDS. A hit above the line the list begins at (`listFrom`, the route's word on it) is none of the list's
    const begins = typeof listFrom === 'function' ? listFrom() : gap && gap.ceiling === 'stamp' ? lo : null, partOf = (id) => { const k = cardKeyOf(id); return /[@.]/.test(k) ? k.replace(/@L\d+/, '').replace(/\.\d+$/, '') : k; };
    const holds = (i) => { try { return String(CT.cardSearchText(list[i], CT.formOf(mm)) || '').toLowerCase().includes(N); } catch { return true; } };
    const push = (map, k, x) => { const l = map.get(k); if (l) l.push(x); else map.set(k, [x]); }, said = new Map(); let mine = null;   // a message → its hits on this page; → its cards in the list, read at the first need
    // A CODEX MESSAGE BEARS TWO NAMES (row B-dec5): its hit is named by the file's record, its card in a conversation that runs by the wrapper's, which that record is not (src/codex-session-store.js). A hit whose name no
    // card bears is the card of its role that shows the same words around the match, of two alike the last one begun by the time its line was written, each for one hit of a page; it goes by that card's name from here on
    // (`nameInFile`: the other one, by which the global search asks for it). A person's message bears one name in both, and one typed twice may still wait for its line: never matched so. Where the words themselves differ, a citation taken out, it stays what it was. Only the cards of the time this page's lines were written in
    // are read: a long list is not read whole at every page
    const byHash = (id) => /^h:/.test(cardKeyOf(id)), borne = N && page.hits.some((h) => byHash(h.id)) ? new Set(list.map((m) => partOf(m && m.id))) : null;
    const nameless = borne ? page.hits.filter((h) => h.role !== 'user' && byHash(h.id) && !borne.has(partOf(h.id)) && !(h.line < lo)).sort((a, b) => b.line - a.line) : [];
    if (nameless.length) {
      const named = new Set(page.hits.map((h) => partOf(h.id))), shows = new Map(), times = nameless.map((h) => h.ts), from = Math.min(...times) - SAID_WITHIN_MS, to = Math.max(...times) + CLOCKS_MS;
      for (const m of list) {
        const ts = Number(m && m.ts); if (!(ts >= from && ts <= to) || !byHash(m.id) || Number.isFinite(m.srcLine) || named.has(partOf(m.id))) continue;
        let words = ''; try { words = String(CT.cardSearchText(m, CT.formOf(mm)) || ''); } catch { continue; }
        const p = words.toLowerCase().indexOf(N); if (p >= 0) push(shows, `${m.role} ${CT.previewAt(words, p, N.length, 160)}`, m);
      }
      for (const h of nameless) {
        const alike = shows.get(`${h.role} ${h.preview}`) || []; let x = alike.length - 1;
        while (x >= 0 && Number(alike[x].ts) > h.ts + CLOCKS_MS) x--;
        if (x >= 0 && Number(alike[x].ts) >= h.ts - SAID_WITHIN_MS) { h.nameInFile = h.id; h.id = alike.splice(x, 1)[0].id; }
      }
    }
    for (const h of page.hits) if (begins === null || !(h.line < begins)) push(said, partOf(h.id), h);
    const cardsOf = (p) => { if (!mine) { mine = new Map(); list.forEach((m, i) => { const x = partOf(m && m.id); if (x) push(mine, x, i); }); } return mine.get(p) || []; };
    /** the cards of the list one message's hits stand for, hit by hit (undefined: not held). By the name, as ever. WHERE THE LIST HOLDS BOTH PLACES ITSELF it numbered
     *  them itself (`X`, then `X.1`) while a search names each hit by its own record: two hits of one name, a card of another line, or one without the
     *  words. Then by the lines the cards know; else in the file's order, where as many cards hold the words (a guess by their count: nothing there says that each is a hit's); else the one card left that holds them.
     *  A page may end between the two places. The FIRST page has the newest hits, so of the cards drawn from the hits' own records the last ones are theirs */
    const recordOf = (i) => { const c = i === undefined ? null : list[i], u = c && c.uuid; return typeof u === 'string' && !/-0{11,}1?$/.test(u) ? u : c && /^h:/.test(cardKeyOf(c.id)) ? partOf(c.id) : null; };   // by its id (the output's stand-in names none), else by the hash of its words
    const cardsFor = (p, hits) => {
      const named = hits.map((h) => at.get(cardKeyOf(h.id))); if (hits[0].nameInFile) return named;   // each was given its card above
      const cards = p ? cardsOf(p) : [], once = (l) => !l.includes(undefined) && new Set(l).size === l.length;
      if (!cards.length || (cards.length === 1 && hits.length === 1 && named[0] !== undefined)) return named;
      const byLine = hits.map((h, x) => { const there = cards.filter((i) => list[i].srcLine === h.line); return there.includes(named[x]) ? named[x] : there.find(holds); }); if (once(byLine)) return byLine;
      const held = cards.filter(holds), nth = (h) => Number((/\.(\d+)$/.exec(cardKeyOf(h.id)) || [])[1] || 0);
      const inOrder = (l) => { const order = hits.slice().sort((a, b) => a.line - b.line || nth(a) - nth(b)); return hits.map((h) => l[order.indexOf(h)]); };
      const records = new Set(named.map(recordOf)), theirs = first ? held.filter((i) => recordOf(i) && records.has(recordOf(i))) : []; if (theirs.length > hits.length) return inOrder(theirs.slice(-hits.length));
      if (once(named) && named.every((i, x) => (Number.isFinite(list[i].srcLine) ? list[i].srcLine === hits[x].line : holds(i)))) return named;
      if (held.length === hits.length) return inOrder(held);
      const left = held.filter((i) => !named.includes(i));
      return named.map((i) => (i !== undefined && !holds(i) && left.length === 1 ? left[0] : i));
    };
    for (const [p, hits] of said) cardsFor(p, hits).forEach((i, x) => {
      const h = hits[x]; if (i !== undefined && cardKeyOf(list[i].id) !== cardKeyOf(h.id)) h.id = list[i].id;
      const k = cardKeyOf(h.id);
      if (i !== undefined) { h.index = posOf(i); h.lineOwn = true; }   // E7 step four unit C (r11659): a disk hit's line is its own record's
      if (k && (begins !== null || !lineOf.has(k))) lineOf.set(k, h.line);   // two hits of one card, the newest first: a call written twice stands at its first place; a list that may begin at the later one has it there
    });
    const seam = first && N ? { top: span ? span[1] : -Infinity, form: CT.formOf(mm) } : null;   // r9484 (c): the first page only (above)
    let anchor = null;
    for (let i = 0; i < list.length; i++) {
      const m = list[i], k = cardKeyOf(m && m.id);
      if (!HUB_ONLY.test(k)) {
        const src = m && Number.isFinite(m.srcLine) ? m.srcLine : null, l = src != null ? src : lineOf.get(k);
        if (Number.isFinite(l)) anchor = l;
        if (!seam || !k || lineOf.has(k) || (src != null && src < seam.top)) continue;   // the disk walk saw it (a hit of this page, or a line below its top)
        let st = '';
        try { st = String(CT.cardSearchText(m, seam.form) || ''); } catch { st = ''; }
        const sp = st.toLowerCase().indexOf(N);
        if (sp >= 0) page.hits.push({ id: m.id, line: src != null ? src : anchor == null ? lo : anchor, ts: Number(m.ts) || 0, role: m.role || null, preview: CT.previewAt(st, sp, N.length, 160), index: posOf(i), ...(src != null ? { lineOwn: true } : {}) });   // unit C: own only when the card holds its line (else a neighbour's anchor)
        continue;
      }
      let text = '';
      try { text = String(mm._extractText(m) || ''); } catch { text = ''; }
      const pos = N ? text.toLowerCase().indexOf(N) : -1;
      if (pos < 0) continue;
      const line = anchor == null ? lo : anchor;
      if (span && !(line >= span[0] && line < span[1])) continue;   // its anchor lies in another page's span: joined there
      page.hits.push({ id: m.id, line, ts: Number(m.ts) || 0, role: m.role || null, preview: CT.previewAt(text, pos, N.length, 160), index: posOf(i), hubOnly: true });
    }
    const idx = (h) => (Number.isFinite(h.index) ? h.index : -1);
    page.hits.sort((a, b) => (b.line - a.line) || (idx(b) - idx(a)));   // newest first: by line, then the hub's own order (a hub-only card after its anchor)
  }
  /** TODAY's search of a conversation the hub's search op does not read (ruling (1)), in the page's shape, said `oldWay`. MUST 2 (主开发
   *  r9484): the agent's whole-file scan only for a conversation that HAS a gap (`gap` handed in: the release's file mode) — its hits name
   *  a line and no index, landed by the jump read, which a file with no gap does not have; a conversation with NO gap takes the card list
   *  (the release's index mode: every hit carries its `index`, landed in the window) */
  /** ROW B-54e3 (主开发 r11145 (b), (c); r11150 (1)): the lines a paired machine's scan passed over (src/adapters/codex.js
   *  searchJsonlFull's `notRead` / `notReadMore`) as the page's spans. ANOTHER PARTY's DATA, judged before any of it reaches a span:
   *  whole numbers, strictly in order, sizes whole and above nought, at most NOT_READ_MAX read, a count whole and at least nought (and
   *  never with no line said). A line INSIDE the hub's count of the file's lines is placed (its span); one AT OR PAST it is TRUE BUT
   *  BEYOND — the file grew after the hub counted it (a conversation still running on its machine) — counted, never placed: the hub
   *  places only what it holds. The rest ride ONE span with no place and `more`; where none is placed, one span with no place stands for
   *  the first. No count known: none placed, all counted. A bad shape is «not read»: one span with no place, never a throw and never
   *  empty. An agent of an older release says nothing: none */
  const notReadSpans = (res, lines) => {
    if (!res || typeof res !== 'object' || (res.notRead === undefined && res.notReadMore === undefined)) return [];
    const known = Number.isSafeInteger(lines) && lines >= 0, L = known ? lines : 0, bad = [{ why: 'line-bound' }];   // no count known: no line is placed
    const list = res.notRead, more = res.notReadMore === undefined ? 0 : res.notReadMore;
    if (!Array.isArray(list) || !Number.isSafeInteger(more) || more < 0 || (!list.length && more)) return bad;   // a count with no line said
    const out = [];
    let prev = -1, beyond = 0;
    for (let i = 0; i < Math.min(list.length, NOT_READ_MAX); i++) {
      const x = list[i];
      if (!x || typeof x !== 'object' || !Number.isSafeInteger(x.line) || x.line <= prev || !Number.isSafeInteger(x.bytes) || x.bytes <= 0) return bad;
      prev = x.line;
      if (x.line < L) out.push({ from: x.line, to: x.line + 1, why: 'line-bound', bytes: x.bytes });
      else beyond++;   // r11150 (1): at or past the hub's count — true but beyond: counted, never placed
    }
    let rest = beyond + Math.max(0, list.length - NOT_READ_MAX) + more;
    if (!Number.isSafeInteger(rest)) return bad;
    // r11164 K2: where the hub knows the file's lines the count is BOUNDED AGAIN — no more lines named than a file of that many can
    // hold: its count or, past it, the last line the agent named (a file grown after the count holds at least that many); unknown: as before
    if (known && out.length + rest > Math.max(L, prev + 1)) return bad;
    if (!out.length && rest) { out.push({ why: 'line-bound' }); rest--; }   // none placed: one span with no place stands for the first
    if (rest) out.push({ why: 'line-bound', more: rest });
    return out;
  };
  async function oldWayPage(ref, fp, q, gap, own = {}) {
    if (fp && isDeviceHandle(fp) && gap) {   // the machine serves the family and the file has a gap: its agent's whole-file scan (oldest first, at most 500, raw text)
      const res = await searchFull(ref, fp, q);   // a machine that did not answer: its cause by name, never «no match»
      const ms = Array.isArray(res && res.matches) ? res.matches : [], last = ms.length ? ms[ms.length - 1] : null;
      const hits = ms.slice().reverse().map((m) => ({ ...(m && typeof m.key === 'string' && m.key ? { id: 'gap:' + m.key } : {}), line: Number(m && m.line), ts: Number(m && m.ts) || 0, role: (m && m.role) || null, preview: String((m && m.preview) || '') }));
      const to = gap && Number.isFinite(gap.totalLines) ? gap.totalLines : null;
      return { hits, covered: null, notSearched: [...(res && res.truncated && last ? [{ from: Number(last.line) + 1, to, why: 'old-way-cap' }] : []), ...notReadSpans(res, to)], more: false, before: null, oldWay: true, oldRoad: 'file' };   // row B-54e3: the part past its 500 FIRST (r11164 K1: the page draws three spans — the cap's is never folded into «and N more»), then the lines its scan passed over
    }
    const res = await searchIndexed(ref, q, require('./hub-pool').hubOnly('server/record-view.js')?.isMark(own.rs) ? own : {});   // the card list: the machine's agent's, else the hub's copy read here (a «not loaded» said)
    const ms = Array.isArray(res && res.matches) ? res.matches : [];
    const hits = ms.slice().reverse().map((m) => ({ id: m && m.id, index: m && m.index, role: (m && m.type) || null, preview: String((m && m.preview) || '') }));
    const said = res && res.refused ? { refused: res.refused } : {};   // (a list that is not to be had any more: the window draws itself anew, src/lib/chat-search.js; never «no results»)
    if (res && res.notLoaded) for (const k of ['notLoaded', 'storageHung', 'readerGone', 'readerCause', 'readerDetail', 'notKnownYet', 'retryAt', 'retryIn']) if (res[k] !== undefined) said[k] = res[k];
    return { hits, covered: null, notSearched: [], more: false, before: null, oldWay: true, oldRoad: 'list', ...said };
  }
  /** WHERE A RECORD STANDS IN THE FILE AS IT IS NOW, by its id (E7 step one, 主开发 r9141 (7)): asked for one page alone, the older one of a window whose list this file is not (the
   *  route's `before`: the topmost card's id and some that follow it, comma-joined; src/history-at.js placeAmong). E4's id column, in the transcript pool's fold worker, OFF the loop; never a guessed line. `own` = the asking list's places of the
   *  records its file holds twice (row B-54e3). The lookup's own failure ends in a NAMED refusal (主开发 r9361). → { line, missing? } | { unplaced: cause } */
  async function lineOfRecord(ref, fp, uuid, own = null) {
    const names = String(uuid || '').split(',').filter(HAT.anchorable);
    if (!names.length || isDeviceHandle(fp)) return { unplaced: 'none' };
    try { return await HAT.placeAmong(names, async (one) => HAT.placeOf(await require('./adapters/codex.js').transcriptFoldsAsync(fp, norm(ref).backend, { kind: 'idLines', uuid: one }, null), own)); }
    catch (e) { if (e && e.code === 'transcript_reader_restarting') throw e; throw readRefusal(e); }
  }

  /** `talk` (row B-5418): with what the person typed into a running turn, and pictures without a word (src/adapters/codex.js scanJsonlUserTurns). A machine whose agent is older answers its map without them */
  async function fullTurnmap(ref, fp, gap = null, { talk = false } = {}) {
    if (isDeviceHandle(fp)) {
      const r = norm(ref), viaDev = await tryDevice(r, 'fullTurnmap', talk ? { talk } : {});
      if (!viaDev) throw await failedThere(r);   // E1: a cause, never a blank map
      { const t = viaDev?.turns || []; if (viaDev && viaDev.unjudged) t.unjudged = viaDev.unjudged; return t; }   // E3 r7410 (7): the device's code word kept
    }
    const parts = gap ? partsIn(gap) : await linePartsOf(ref, fp);
    if (parts) {   // B-437e unit 1 B2: file by file, each up to where the history left it
      const all = [];
      for (const p of parts) { const t = await scanJsonlUserTurnsAsync(p.fp, norm(ref).backend, require('./sent-provenance.js').rowsOf(norm(ref).sessionId), { talk }); for (const x of t) if (p.lines === null || x.line < p.lines) all.push({ ...x, line: x.line + p.from }); if (t.unjudged) all.unjudged = t.unjudged; }
      return all;
    }
    return scanJsonlUserTurnsAsync(fp, norm(ref).backend, require('./sent-provenance.js').rowsOf(norm(ref).sessionId), { talk });   // B-9a2e: the conversation's own record, as data (the PURE source: the hub's store on the hub, none on a device)
  }

  /** RESCUE (2.360.0, owner request after the 79928a2b 38MB poisoning): a
   *  transcript carrying MONSTER records (oversized single lines — shredded
   *  image pastes) kills resume (context overflow) AND blanks the history
   *  view (the tail window lands mid-line). Salvage = every oversized
   *  record's message content replaced IN PLACE by a short stub — same
   *  uuid/parent, so the chain, order and record count are untouched.
   *  Byte-preserved backup first; only rewritten lines are re-validated
   *  (untouched lines pass through byte-identical); atomic swap. Streamed —
   *  never blocks the loop on a multi-hundred-MB file. LOCAL only; refuses
   *  while any process still writes the file (the two-writer law).
   *  ROW B-54e3 (主开发 r9237 (c)): the bytes go through the line bound's carry, never readline (which built every line as
   *  one string on the loop and parsed exactly the giant ones): a line of maxLineBytes or less is written back byte for byte,
   *  never decoded; a longer one up to the line bound is parsed and stubbed as before; a line past the bound is never held
   *  whole or parsed — it is REMOVED WHOLE, and the reply says it (notRead: records, bytes). */
  async function rescue(ref, { maxLineBytes = 1024 * 1024, call = null, ask = null, bounds = null, piece = null, paceMs = 0, fault = null, holdSyncMs = 0 } = {}) {
    const r = norm(ref);
    if (r.hostId || r.host) throw new Error('rescue is local-only for now — copy the transcript here or run it on that machine');
    // the transcript's lookup is the transcript road's own, shared by every reader (kb: said, not cured here); every call AGAINST its
    // folder after it is the rescue worker's (主开发 r10792 P1)
    const fp = await localTranscriptPathAsync(r);
    const before = (m, code) => refused(m, code, { marked: false });   // r10792 R2: refused BEFORE any mark — the page keeps nothing of the press
    if (!fp || isDeviceHandle(fp)) throw before('transcript not found on this machine', 'transcript-not-found');
    if (STANDS.isCopy(fp)) throw before('this conversation is on a paired machine; what is here is a copy of it — rescue it on that machine', 'transcript-is-a-copy');   // B-1309 step A3: rewritten here, the copy would be a file no machine has
    // r10041 line 7: the hub's own opens, the backup, the rewrite, the swap and every look and removal on the rescue's worker; `call` /
    // `ask` / `bounds` / `piece` / `paceMs` / `fault` / `holdSyncMs` are the suites' seams — no route passes one
    const b = { ...RESCUE_BOUNDS, ...(bounds || {}) };
    // r10792 P2: THE FILE's LAST STEP HAS NOT RETURNED — refused by name, before any call against its folder
    const pend = PENDING.get(fp), lateHere = LATE_GUARD.get(fp);
    if (lateHere) throw before(`rescue: this transcript's last rescue is finishing its step that answered late — its late look runs since ${hhmmss(lateHere.since)} UTC and ends by ${hhmmss(lateHere.latest)} UTC at the latest; nothing was done by this press — its card says which file stands when that look ends`, 'rescue-pending');   // r10990
    // r11055 F3: its step HAS returned and its late look waits (one rescue at a time): said as that — what it waits for, by when, its own bound
    if (pend && pend.done) { const run0 = [...RESCUES.values()].find((m) => m.state === 'running'), g0 = [...LATE_GUARD.values()][0], at0 = run0 ? run0.latest || run0.since + b.ownMs : g0 ? g0.latest : Date.now(); throw before(`rescue: this transcript's last rescue step (its ${pend.step}) answered late — the look at which file stands waits for ${run0 ? `another conversation's rescue (conversation ${String(run0.sessionId).slice(0, 8)}, it ends by ${hhmmss(at0)} UTC at the latest)` : 'another rescue\'s late look'}, then runs within ${Math.round(lateMsOf(b) / 1000)} s; nothing was done by this press — its card says which file stands when that look ends`, 'rescue-pending'); }
    if (pend) throw before(`rescue: this transcript's last rescue step (its ${pend.step}, at ${hhmmss(pend.since)} UTC) has not returned — the disk under it has not answered; nothing was done by this press — press Rescue again once its folder answers (its card says which file stands when that step returns)`, 'rescue-pending');
    const pool = call ? null : rescuePool();
    const run = call || (pool ? (op, q, o) => pool.call(op, q, o) : null);
    if (!run) throw before('rescue: this process has no rescue worker (a device agent\'s bundle ships none) — the rescue runs on a hub; nothing was done', 'no-rescue-worker');
    // r10792 P2: WHAT A DEAD FOLDER CAN HOLD IS COUNTED AND BOUNDED — this pool's workers ended at a deadline whose thread has not exited
    // (each held by a folder that does not answer); NEVER the whole hub for one folder: another conversation's press is taken under the cap
    const held = pool && typeof pool.stats === 'function' ? Number(pool.stats().ending) || 0 : 0;
    if (held >= b.endingCap) throw before(`rescue: the disk has not answered ${held} earlier rescue steps (their threads are still held; at most ${b.endingCap} stand at once) — nothing was done by this press; press Rescue again once a folder answers`, 'rescue-cap');
    // 主开发 r10557 M2 + r10792 R3: ONE RESCUE AT A TIME ON THIS HUB — the busy words say which conversation's runs and by when it ends at the
    // latest (each of its steps ends at its own bound since the must's cure: their sum is real)
    const lateOther = [...LATE_GUARD.entries()].find(([p]) => p !== fp);   // r10990: the late steps hold the same guard a rescue holds
    const q = queuedLateMs(), thenQ = (at) => (q ? `, then ${LATE_JOBS.length} late look(s) of an ended rescue, within ${Math.round(q / 1000)} s — a press is taken after ${hhmmss(at + q)} UTC` : '');   // r11055 F3
    if (lateOther) { const g = lateOther[1]; throw before(`rescue: another conversation's rescue is finishing a step that answered late (conversation ${String(g.sessionId).slice(0, 8)}, since ${hhmmss(g.since)} UTC; it ends by ${hhmmss(g.latest)} UTC at the latest${thenQ(g.latest)}) — nothing was done by this press; press Rescue again then`, 'rescue-busy'); }
    const other = [...RESCUES.entries()].find(([p, m]) => p !== fp && m.state === 'running');
    if (other) {
      const m = other[1];
      throw before(`rescue: another conversation's transcript is being rescued (conversation ${String(m.sessionId).slice(0, 8)}, since ${hhmmss(m.since)} UTC; ${m.latest ? `it ends by ${hhmmss(m.latest)} UTC at the latest` : `its end is known once its first look answers, within ${Math.round(b.ownMs / 1000)} s`}${m.latest ? thenQ(m.latest) : ''}) — one rescue runs at a time on this hub; nothing was done by this press — press Rescue again after it ends`, 'rescue-busy');
    }
    const on = RESCUES.get(fp);
    if (on && on.state === 'running') throw before(`rescue: a rescue of this transcript is already running (since ${hhmmss(on.since)} UTC${on.latest ? `; it ends by ${hhmmss(on.latest)} UTC at the latest` : ''}) — its end shows on this conversation's card when it ends; nothing was done by this press`, 'rescue-running');
    const mark = { state: 'running', since: Date.now(), sessionId: String((ref && ref.sessionId) || ''), endedAt: 0, outcome: null, latest: 0 };
    RESCUES.set(fp, mark);
    const ctx = rescueSteps(fp, run, pool, b, mark);
    try {
      const out = await rescueOnce(fp, ctx, { maxLineBytes, ask, b, piece, paceMs, fault, holdSyncMs });
      mark.outcome = { ok: true, replaced: out.replaced, skipped: out.skipped, notRead: out.notRead, sizeBefore: out.sizeBefore, sizeAfter: out.sizeAfter };
      return { ...out, since: mark.since };   // r11055 F2: the press's reply names its mark's start — its page binds the press by it
    } catch (e) {
      mark.outcome = { ok: false, error: String((e && e.message) || e) };
      if (e && typeof e === 'object') e.since = mark.since;   // r11055 F2: a refusal after the mark names it too
      throw e;
    } finally {
      mark.state = 'ended'; mark.endedAt = Date.now();
      if (PENDING.has(fp) && mark.outcome) mark.outcome = { ...mark.outcome, pending: true };   // r10990: a late word is owed (its step is watched)
      rescuesView(); drainLate();   // r10990: the late steps that waited for this rescue's end
    }
  }

  async function rescueOnce(fp, ctx, { maxLineBytes, ask, b, piece, paceMs, fault, holdSyncMs }) {
    const { mark } = ctx;
    const ownRun = (op, q) => ctx.step('own-open look', op, q, b.ownMs);   // the hub's own opens (r10125 (i)), a bounded step too
    // 主开发 r10792 P1: THE FIRST LOOK on the rescue's worker (never the hub's shared pool: on a dead folder each press held a thread there)
    let lk = null;
    try { lk = await ctx.step('first look', 'look', { fp }, b.ownMs); }
    catch (e) {
      if (e && (e.atBound || e.safeFsTimeout)) throw refused(`rescue: its first look at the transcript did not answer within ${Math.round(b.ownMs / 1000)} s (the disk under it is not answering) — nothing was done, the transcript is as it was; this file's next press waits until that look has returned`, 'look-no-answer');
      if (e && (e.neverStarted || e.notTaken)) throw refused(`rescue: the rescue's worker was restarting after another rescue's step ended at its bound — nothing was done, the transcript is as it was; press Rescue again`, 'rescue-worker-restarting');   // r10990 W7
      throw refused(`rescue: the transcript could not be looked at (${(e && (e.code || e.message)) || e}) — nothing was done, the transcript is as it was`, (e && e.code) || 'EIO');
    }
    if (!lk || !lk.at) throw refused('transcript not found on this machine', 'transcript-not-found');
    const st0 = lk.at;
    const boundMs = copyBoundOf(st0.size, b), rewriteMs = b.rewriteMs != null ? b.rewriteMs : copyBoundOf(st0.size, b);
    // r10792 R3: BY WHEN IT ENDS AT THE LATEST — every step's own bound, summed (the holder check twice, its own-open looks, the backup, the
    // rewrite, a removal, the swap)
    // r10990 W1: each holder check counts the starter's own guard too (its answer may come up to 2 × GUARD_MS past its bound)
    mark.latest = mark.since + b.ownMs + 2 * (b.holderMs + 2 * starterGuardMs() + b.ownMs) + boundMs + b.guardMs + rewriteMs + b.removeMs + b.swapMs + 6 * b.endMs;
    await noHolder(fp, { run: ownRun, ask, b });   // r10125 line 3 + (i): nobody, or a refusal by name (the hub's own READ is not a holder)
    const stamp = Date.now();
    // r10792 R1: A RESCUE's TEMP IS ITS OWN — its name carries the rescue's stamp and the worker opens it `wx`: no late step of an ended
    // rescue can open or cut the temp of the next one; what a rescue that never ended left is removed by the name's shape (the backup op)
    const backup = fp + '.pre-rescue-' + stamp, tmp = fp + '.rescue-tmp-' + stamp;
    ctx.backup = backup;
    // THE BACKUP on the worker (r10125 (ii) + (iv)): what a rescue that never ended left beside the file goes first, by its names;
    // the copy in pieces to a staged name, synced, then its name — bounded by its size; a fault removes the stage, said as itself
    let made = null;
    try { made = await ctx.step('backup', 'backup', { fp, to: backup, boundMs, ...(piece ? { piece } : {}), ...(paceMs ? { paceMs } : {}) }, boundMs + b.guardMs); }
    catch (e) {
      const P = partsOf(e), code = (e && e.code) || 'EIO';
      saidCloses(P.closeFaults, ctx.mark);
      if (e && (e.atBound || e.safeFsTimeout)) throw refused(`rescue: its backup's copy did not answer within ${Math.round((boundMs + b.guardMs) / 1000)} s (the disk is not answering) — the copy goes no further; nothing was replaced, the transcript is as it was. This file's next press waits until that copy has returned; it then removes what this one left by its names and copies afresh`, 'backup-no-answer');
      if (code === 'ENOSPC') throw refused(`rescue: there is no room on this disk for its backup (ENOSPC, ${mb(P.copied)} of ${mb(st0.size)} copied) — the partial backup was removed; nothing was replaced, the transcript is as it was`, 'ENOSPC');
      if (code === 'RESCUE_SHORT') throw refused(`rescue: its backup was copied short (${mb(P.copied)} of ${mb(st0.size)} — the file shrank or its read ended early) — a short copy is never taken as a backup; it was removed; nothing was replaced, the transcript is as it was`, 'RESCUE_SHORT');
      if (code === 'RESCUE_BOUND') throw refused(`rescue: its backup was not copied within its bound (${Math.round(boundMs / 1000)} s for ${mb(st0.size)}: ${mb(P.copied)} copied) — the partial backup was removed; nothing was replaced, the transcript is as it was; pressing Rescue again tries again`, 'backup-bound');
      if (P.stage === 'sync') throw refused(`rescue: its backup could not be put on disk (${code}) — nothing was replaced, the transcript is as it was`, code);
      throw refused(`rescue: its backup could not be made (${code}${P.stage === 'name' ? ': its name stands already' : ''}) — nothing was replaced, the transcript is as it was`, code);
    }
    saidCloses(made.closeFaults, ctx.mark);
    if (made.cleared && made.cleared.length) console.log(`[transcript] rescue: removed what ${made.cleared.length} rescue(s) that never ended left beside the transcript of ${convIdWords(ctx.mark)} (${made.cleared.join(', ')})`);
    if (made.kept && made.kept.length) console.warn(`[transcript] rescue: a leftover of a rescue that never ended could not be removed beside the transcript of ${convIdWords(ctx.mark)} (${made.kept.join(', ')}) — this rescue goes on`);
    const sizeBefore = made.at.size;
    ctx.at = made.at; ctx.tmp = tmp;
    const kept = `nothing was replaced, the transcript is as it was (its backup: ${path.basename(backup)})`;
    // 主开发 r10792 P1: THE REWRITE on the rescue's worker — its reads and its writes against the folder never hold a thread of the hub's
    // shared pool (the hub's own streams on the transcript are gone with it). r10557 R3: its own bound by its size; at it the word is set
    // and the rescue ends HERE — THE MUST: no removal awaited (the worker removes its own temp when it answers; else the late look; else a
    // next press by the name's shape). r7308 THE WHOLE-BYTES LAW: the worker answers a short read as RESCUE_SHORT_READ, its temp removed
    let rw = null;
    try { rw = await ctx.step('rewrite', 'rewrite', { fp, tmp, at: made.at, backup, backupName: path.basename(backup), maxLineBytes, lineBound: rescueLineBound, ...(fault ? { fault } : {}), ...(paceMs ? { paceMs } : {}) }, rewriteMs); }
    catch (e) {
      const P = partsOf(e), code = (e && e.code) || 'EIO';
      saidCloses(P.closeFaults, ctx.mark);
      if (e && (e.atBound || e.safeFsTimeout)) throw refused(`rescue: its rewrite did not end within its bound (${Math.round(rewriteMs / 1000)} s for ${mb(sizeBefore)}) — the storage did not answer; it goes no further; ${kept}. Its partial rewrite is removed when its folder answers (this file's next press waits for that)`, 'RESCUE_REWRITE_BOUND');
      if (code === 'RESCUE_MOVED') throw refused(`rescue: the file was replaced meanwhile — ${kept}`, 'RESCUE_MOVED');
      if (code === 'RESCUE_SHORT_READ') throw refused(`rescue: read ${P.bytesRead == null ? '?' : P.bytesRead} of ${sizeBefore} bytes — ${kept}`, 'RESCUE_SHORT_READ');
      // r9884 (2): the words follow the fault's own side (the worker names it: its read, or its write)
      throw Object.assign(new Error(`rescue: ${P.stage === 'write' ? 'the rewritten transcript could not be written' : 'the transcript could not be read to its end'} (${(e && e.message) || e}) — ${kept}`), { code });
    }
    saidCloses(rw.closeFaults, ctx.mark);
    if (rw.nothing) return { replaced: 0, skipped: 0, notRead: rw.notRead, lines: rw.lines, sizeBefore, sizeAfter: sizeBefore, backup: null };   // its temp and the backup removed by the worker
    ctx.tmpId = rw.tmpId || null;
    // r10125 line 6: the holder check AGAIN before the swap (the session may have been resumed during the rewrite) — refused; its temp
    // removed by a bounded step (THE MUST: the words say which)
    try { await noHolder(fp, { run: ownRun, ask, b, tail: kept }); }
    catch (e) {
      const rm = await ctx.step('removal', 'remove', { names: [tmp] }, b.removeMs).catch((e2) => ({ refused: e2 }));
      throw Object.assign(e, { message: e.message + removalWords(rm, 'its rewritten temp', b) });
    }
    // B-ddf3 (THE LAW of B-9275: a file's new bytes are on disk before its name points at them): the rewritten transcript is synced before
    // the swap, on the rescue's worker; r10557 R1 the last look right before the rename; r10792 L1 the shared word read last of all
    let sw = null;
    try { sw = await ctx.step('swap', 'swap', { fp, tmp, at: made.at, ...(holdSyncMs ? { holdSyncMs } : {}) }, b.swapMs); }
    catch (e) {
      const P = partsOf(e), code = (e && e.code) || 'EIO';
      saidCloses(P.closeFaults, ctx.mark);
      // 主开发 r10792 L2: THE ONE CASE LEFT IS SAID, WITH WHAT TO DO — the rename call itself, in flight when the folder dies, lands when the
      // folder answers again; nothing else of this rescue goes on (L1). A START or a RESUME is never refused: these words carry it
      if (e && (e.atBound || e.safeFsTimeout)) throw refused(`rescue: the swap did not answer within ${Math.round(b.swapMs / 1000)} s (the disk is not answering) — nothing more of this rescue goes on, but a rename already asked of the disk lands when its folder answers again. Its backup is kept (${path.basename(backup)}). Do not resume this conversation until its folder answers again: lines written before then can be replaced. This card says which file stands once that step has returned, for ${Math.round(b.endedKeepMs / 60000)} minutes after (a restart of the hub before then forgets it; its journal keeps the line)`, 'swap-no-answer');
      const tmpWord = P.tmpGone === false ? ' (its rewritten temp could not be removed — a next press removes it by name)' : '';
      if (code === 'RESCUE_MOVED') throw refused(`rescue: read ${sizeBefore} of ${sizeBefore} bytes (${P.sizeNow == null || P.sizeNow < 0 ? 'the file is gone now' : P.sizeNow === sizeBefore ? 'the file was replaced meanwhile' : `the file is ${P.sizeNow} bytes now`}) — ${kept}${tmpWord}`, 'RESCUE_MOVED');
      if (P.stage === 'sync') throw refused(`rescue: the rewritten transcript could not be put on disk (${code}) — nothing was replaced, the transcript is as it was (its backup: ${backup})${tmpWord}`, code);
      throw refused(`rescue: the rewritten transcript could not take the transcript's name (${code}) — ${kept}${tmpWord}`, code);
    }
    saidCloses(sw.closeFaults, ctx.mark);
    return { replaced: rw.replaced, skipped: rw.skipped, notRead: rw.notRead, lines: rw.lines, sizeBefore, sizeAfter: sw.sizeAfter, backup };
  }

  /** lane chat-attachments-persist (the cut): A PICTURE FROM THE RECORD IT CAME IN — `params` = {agent, key, n} (a place,
   *  src/transcript-picture.js). On this machine: the transcript worker finds the file through the harness's own locate and
   *  answers the picture's byte span {ok, mediaType, fp, start, end, dev, ino}; on a paired machine: its agent answers with
   *  the SAME reader {ok, mediaType, b64} — asked ONLY when its hello-ack names `transcript-picture` (an agent without it is
   *  never asked: an unknown op would hang), else {oldAgent: true}. {gone: why} | {unknown: true} | {unavailable: true}. */
  async function picture(ref, params = {}) {
    const r = norm(ref);
    const q = { backend: r.backend, tx: r.sessionId, cwd: r.cwd, agent: params.agent || null, key: params.key, n: params.n };
    if (r.host) {
      if (!hosts?.deviceBounded) return { unavailable: true };
      try {
        const dm = await hosts.deviceBounded(r.host, 6000, { by: r.by });
        const caps = (await dm?.connect?.())?.info?.capabilities;
        if (!dm?.transcriptOp || !Array.isArray(caps) || !caps.includes('transcript-picture')) return { oldAgent: true };
        return await dm.transcriptOp('picture', { backend: r.backend, sessionId: r.sessionId, cwd: r.cwd }, { agent: q.agent, key: q.key, n: q.n });
      } catch (e) { return { unavailable: true, why: String((e && e.message) || e).slice(0, 120) }; }
    }
    const st = harnessOf(r.backend || 'claude').store, now = st && typeof st.presentFile === 'function' ? st.presentFile(r.sessionId) : null;   // B-437e unit 1 B2: the hub's list saw a later file of it; that thread walked before and would not look again
    if (now) q.present = now;
    // row B-e5ba: a thread ended at a drive that is away leaves when that drive answers. Until then no other one is sent for a picture of the same conversation (the view says «finding» and asks
    // again), and the pictures of every other conversation go on
    const pool = pictures(), at = `${r.backend || 'claude'} ${r.sessionId}`; heardOf(pool);
    if (stuckPictures.has(at) || (typeof pool.stats === 'function' && pool.stats().ending >= PICTURES_ENDED_MAX)) return { unavailable: true };
    try { return await pool.call('picture', q); } catch (e) {
      if (e && e.safeFsTimeout && !e.neverStarted && pool.onWorkerEnded) stuckPictures.set(at, q); else if (!(e && e.neverStarted)) throw e;   // (one that stood behind it was never looked for)
      return { unavailable: true };
    }
  }
  /** THE DEVICE'S ANSWER (its agent's transcript-op `picture`): the same reader over this machine's own transcript, the
   *  picture's base64 text included (the hub decodes it). */
  async function pictureHere(ref, params = {}) {
    const r = norm(ref);
    const TP = require('./transcript-picture.js');
    const fp = await TP.placeFile({ backend: r.backend, tx: r.sessionId, cwd: r.cwd, agent: params.agent || null }, { locate: async (id, cwd) => localTranscriptPathAsync({ ...r, sessionId: id, cwd }) });
    if (!fp) return { unknown: true };
    const out = await TP.findAmong(fp, { backend: r.backend, key: params.key, n: Number(params.n), withText: true }, params.agent ? null : harnessOf(r.backend || 'claude').store, r.sessionId);
    return out.ok ? { ok: true, mediaType: out.mediaType, b64: out.b64 } : out;
  }

  // E3 (lane lg-store-writes, 主开发 r7082 / r7106): THE FOLDS of a conversation's transcript (src/transcript-folds.js) — INERT in E3 (their
  // reader is E4): q.kind 'turnsIn' {from, to} (the turns before a range), 'cutsIn' {from}, 'status'. A paired machine's are asked of its agent ONLY
  // when its hello names 'transcript-folds' — checked HERE, before tryDevice: an older agent is never sent the method; the answer then
  // says why it has none (`unavailable`), and its reader decides (the hub's own copy, or the cause said)
  // r7410 (7): 'yes' | 'older' (its hello names no such word) | 'unreachable' (no hello read: the machine did not answer) — never «older» for a
  // machine that merely did not answer
  async function agentNames(r, word) {
    if (!r.host || !hosts?.deviceBounded) return 'unreachable';
    // r7846 (b): a hello READ with no list of capabilities is an OLDER agent (never asked), not an unreachable one
    try { const dm = await hosts.deviceBounded(r.host, 6000, { by: r.by }); const hello = await dm?.connect?.(); if (!hello || typeof hello !== 'object') return 'unreachable'; const caps = hello.info && hello.info.capabilities; if (!caps || typeof caps.includes !== 'function') return 'older'; return caps.includes(word) ? 'yes' : 'older'; }
    catch { return 'unreachable'; }
  }
  async function folds(ref, q = {}) {
    const r = norm(ref);
    if (r.host) {
      const named = await agentNames(r, 'transcript-folds');
      if (named !== 'yes') return { unavailable: named === 'older' ? 'agent-older' : 'unreachable' };
      const viaDev = await tryDevice(r, 'folds', { q });
      return viaDev || { unavailable: 'device' };
    }
    return foldsHere(ref, { q });
  }
  /** THE DEVICE'S ANSWER (its agent's transcript-op `folds`) and the hub's own: this machine's file, folded where it is read */
  async function foldsHere(ref, params = {}) {
    const r = norm(ref);
    const fp = await localTranscriptPathAsync(r);
    if (!fp) return { unavailable: 'no-file' };
    return require('./adapters/codex.js').transcriptFoldsAsync(fp, r.backend, (params && params.q) || {}, require('./sent-provenance.js').rowsOf(r.sessionId));
  }

  // THE DOORS (B-cd4b, 主开发 r1093): THE MARK IS CONSUMED AT THE DOORS, NEVER INSIDE A ROAD. Every entry this service answers that
  // replies a conversation's history or its facts consumes its bulk mark WHEN IT REPLIES (src/bulk-read.js `replied`), whatever served
  // the reply — the local read, the hub's own copy (a live normalizer holding the whole history), the paired machine, a fallback — so
  // an early return, or an entry added later, cannot skip it: EVERY export is a door but the ones NOT_DOORS names, each with its
  // reason. A door whose reply FAILS (it throws: a refusal, the pager's bound) or whose asker is gone (`gone`) consumes nothing: the
  // retry is still the first read. The request's verdict is taken at its first door (bulkOf, above).
  const NOT_DOORS = {
    copyMoved: 'did a file land over the copy an asking window was drawn from (B-1309 step A3) — it reads the copies\' records, never the history',
    copyMovedNow: 'the same, of what is known this moment',
    holdsUnder: 'does the hub keep the live list a window was drawn from, under the mark it says, for a copy of it that stands still — it reads nothing',
    filePath: 'the file\'s place on this machine — it reads none of it',
    refreshRemote: 'pulls the paired machine\'s copy into the cache — it replies an error or nothing, never the history',
    rescue: 'a person\'s repair of the file (POST) — it replies what it rewrote; the page then reads the history through a door',
    rescues: 'the rescues running or just ended in this process (r10125 (iii): the sessions list carries them to every card) — it reads no file',
    picture: 'one picture\'s bytes out of a message the page already shows (its history replied first)',
    pictureHere: 'the picture read on this machine (the same)',
    folds: 'the turns before a range and its cut rows — the range\'s own door replies the history and consumes the mark (E3, inert: E4 reads it)',
    foldsHere: 'the folds read on this machine (the same)',
    listStart: 'where a window\'s own list begins, by its mark — it reads the file\'s head, never the history',
    personAsk: 'a person\'s own act (bulk-read personAct) — it reads nothing',
    bulkOf: 'the verdict\'s reader',
    firstThere: 'the newest screen of a stopped conversation, drawn on its machine: no bulk resume has one',
    sayThere: 'why a paired machine shows nothing of a compressed record — a cause said on the reader, never the history',
  };
  const door = (fn) => (ref, ...rest) => {
    const r = norm(ref || {});
    const live = () => (r.sessionId ? liveSession(r) : null);
    if (r.memo && typeof r.memo.bulk !== 'boolean') r.memo.bulk = BULK.isBulk(live());   // the request's verdict, before any road reads
    const said = (out) => !!(out && out.notLoaded) || !!(r.memo && r.memo.view && r.memo.view.notLoaded);   // «not loaded» — this answer's, or the same request's history (主开发 r2246: the status beside a page that said it)
    const reply = (out) => { if (!(r.gone && r.gone()) && !said(out)) BULK.replied(live()); return out; };   // THE consume — here and nowhere in a road (row B-422c at the move: a «not loaded» answer is a refusal said: it consumes nothing)
    const out = fn(ref, ...rest);
    return out && typeof out.then === 'function' ? out.then(reply) : reply(out);
  };
  const api = { copyMoved, copyMovedNow: (ref) => copyMovedNow(norm(ref)), holdsUnder: (ref) => { const r = norm(ref); return !!heldUnder(r) && STANDS.conversation(r.host, r.backend, r.sessionId); }, view, listStart, firstThere, page, turnmap, searchIndexed, status, taskState, filePath, gapInfo, gapSlab, gapSlabAt, gapSlabHere, lineOfRecord, searchFull, searchPage, fullTurnmap, refreshRemote, rescue, rescues: () => rescuesView(), picture, pictureHere, folds, foldsHere, personAsk, bulkOf, sayThere };
  for (const k of Object.keys(api)) if (!Object.prototype.hasOwnProperty.call(NOT_DOORS, k)) api[k] = door(api[k]);
  return api;
}

// the route reads these through the service's own import (its require line is pinned): one name, no second require of this module
createTranscriptService.rangeRoad = rangeRoad;
createTranscriptService.firstTurnWalk = firstTurnWalk;
module.exports = { walkInputs, NOT_LOOKED, markNotLooked, ownListOf, lateInList, createTranscriptService, namedRefusal, gatedRead, rescuesView, copyBoundOf, RESCUE_BOUNDS, fileMark, withMark, deviceWaitOf, agentWaitOf, DEVICE_STALL_MS, DEVICE_WAIT_MAX, NAMED_CAUSES, WHY_MAX, _resAsksForTest: () => RES_ASKS, _setRescueLineBoundForTest: (n) => { rescueLineBound = n == null ? LINE_BOUND : n; }, rangeRoad, attachPlace, attachWalk, rowsAbove, firstTurnWalk,
  _walksForTest: { WALKING, WALK_COUNT, walkKey, walkTurn, reset: () => { WALKING.clear(); INFLIGHT.clear(); Object.assign(WALK_COUNT, { drives: 0, joined: 0, twoAtOnce: 0, why: {} }); } } };
