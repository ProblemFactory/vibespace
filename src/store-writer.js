'use strict';
/**
 * THE STORE WRITER (lane hub-loop-stalls, commit 2 — «NO STORE WRITE HOLDS THE MAIN THREAD»). A store keeps its state in
 * memory (memory is authoritative) and asks for a write of its FILE — `dirty(file, {name, produce})`; this writer decides
 * WHEN, asks `produce()` for the bytes on the main thread at that moment (the latest state: a burst of changes is ONE
 * write), and hands them to its OWN THREAD (src/store-writer-worker.js), which does the syscalls — temp file,
 * write, rename. The main loop never waits on the storage.
 *
 * MEASURED (lane dir c2/slowstore, a scratch hub, strace delay injection on its own renames): every atomic store write
 * held the main thread for its whole rename — the channels index 54 times a minute at 500 ms a rename (~28 s of that
 * minute), session-meta, the usage cursors, … — and on the owner's hub 58 of 64 holds ≥ 1 s in six hours were the
 * channels index's rename (1.3 s median, 2.6 s max, 21.7 MB rewritten whole).
 *
 * THE LAWS (the coordinator's rulings; round 2's six each pinned by a leg red on the round-1 tree — test-store-write-census ⑥,
 * test-store-writer ⑦ ⑧, the slow-storage room):
 *  · ONE WRITE IN FLIGHT ACROSS ALL STORES, on its own thread — a slow storage takes that thread, never the fs threadpool
 *    (DNS, crypto and every other async fs call keep their four threads).
 *  · EVERY BYTE OR NOTHING (A): nothing is renamed over a store unless every byte of every part was written and the temp
 *    closed without error (writeAll — a short count loops, a 0 throws); an append is fsync'd, and truncated back on a
 *    failure. The main thread's own writes (the exit flush, a store's close) run the same writeJob.
 *  · THE ORDER (round 3, law 1; 主开发 r5776): an act (`durable(file)`, an urgent change) is the next write; a
 *    paced store writes when no act waits, and an OVERDUE one (its oldest change past its max age) takes ONE turn ahead of
 *    the waiting acts, never two paced turns in a row — an act is on disk within 2K + 1 writes (K the stores urgent at its arrival, first-come by the moment each became urgent), an
 *    overdue paced store within 2P + 1 (src/store-pace.js states both); a paced store is due no sooner than max(its gap —
 *    ½ s per MB, 0.5 … 30 s —, its last write's MEASURED time, 30 s of it at most: a hang is no pace); one write of a store at a time, each a later state.
 *  · THE CRASH STORY: a SIGKILL loses a paced store's changes not yet written (at most its max age + 2P + 1 writes); an
 *    answered act is on disk; the file is always a WHOLE version (temp + rename).
 *  · THE EXIT (round 3, law 2; round 6, E1 — NO BOUND OF OURS CUTS AN EXIT THAT IS STILL WRITING): NO STORE BYTE IS
 *    WRITTEN ON THE MAIN THREAD AT THE EXIT, and after a stop the ONLY bound is the service manager's. `noteSignal` starts
 *    the stop's grace; `beginExit()` comes FIRST, then `exitFlush({only: 'rank0'})` — what cannot be re-derived, BEFORE the
 *    shutdown's unmoved stores (census debt) — and `exitFlush({debtMs})` last: every write handed to the THREAD and waited
 *    for (Atomics — `writeWaiting`) as long as it takes, the write in flight first, then the exit order (rank 0, the
 *    smallest, the oldest) — A WRITE THAT HANGS IS WAITED FOR LAST (主开发 r18853, `freeAtExit`, `exitPass`: a second old it goes
 *    aside with its thread, its file fenced, and the healthy files are written meanwhile; the first pass waits for its own hung ones
 *    until a third of the grace is gone); ONE journal line names what it wrote, what came before the debt and its time, and a store
 *    whose write FAILED. A storage that never answers: the exit waits, as master's did, and the KEEPER (another thread,
 *    started at the server's boot — bootKeeper) says what is still owed shortly before the grace ends; the manager's kill
 *    follows. A crash with no stop asked: the keeper gives the exit one full grace from the crash, then ends it. Only a
 *    writer whose thread is gone writes on the main thread (law E i's fallback, said once).
 *  · ITS OWN FAILURES (E): a thread that dies is restarted (≤ RESTARTS_MAX an hour), then the main thread — said once,
 *    and such a write never says the loop did not wait; forget() never waits and never stops the queue; bad bytes are
 *    that store's failed write (never a throw out of the timer); a killed process's temps are swept; a failing store
 *    keeps its backoff even when acts wait on it.
 *  · A FAILED ACT IS SAID (F): durable() resolves false — the caller tells the person (the channels index rejects
 *    `not-durable`). A slow write is SAID (≥ SLOW_MS), once a minute a store; store-timing (src/timed-sync.js `record`)
 *    keeps its time under the store's name.
 */
const P = require('./store-pace.js');
const SF = require('./store-folder.js');   // B-574d: PURE — the folder's identity by the kernel's mount table, the judgment
const LC = require('./server/loop-counts.js');   // loop-day-report M5: the hour's counts (a property add)
const { syncUnsupportedWords } = require('./fd-close.js');   // r5010: the hub door's one spelling of a sync the file system does not do (Node builtins only)

const GRACE = P.stopGraceOf(process.env);   // what the service manager allows a stop (systemd 90 s, a pod 30 s, or stated) — round 6: the exit's only bound
const SLOW_MS = 1000;           // a single write slower than this is said
// B-dfa4 cut 3: a producer's answer NOT READY (the channels index's layout built in slices): nothing is written and nothing
// is settled — every durable() waiter waits for the write its store asks for (dirty) when its bytes are ready; null stays
// «equal to the disk». A synchronous flush asks produce({sync: true}): the bytes in that turn. One symbol by name, so a
// store reads it without loading this module first.
const LATER = Symbol.for('vibespace.store-writer.later');
const SLOW_SAY_EVERY_MS = 60000;
// 主开发 r7856 (2): WHEN THE LOOP WAITS ON A STORE's WRITE, THE JOURNAL NAMES THE STORE — a synchronous settle (the main thread blocked
// until the writer thread's job lands, or its bound) that waited this long or more says ONE line; at most once a minute for one store
// and one kind of caller, the waits not said then counted in the next line
const WAIT_SAY_MS = 250, WAIT_SAY_EVERY_MS = 60000;
const mono = () => { const t = process.hrtime(); return t[0] * 1e3 + t[1] / 1e6; };
const mbOf = (b) => (b >= P.MB ? `${(b / P.MB).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

const RESTARTS_MAX = 3, RESTART_WINDOW_MS = 3600000;
/** 主开发 r7888: THE STORES WHOSE DOORS ANSWER «stored» AT ONCE WHILE THE HUB SERVES — each flushed BY NAME by its own door (the census of the
 *  flushSync callers, B-574d; a new such door adds its store's code name here, or declares `answers: true`): the ANSWER LANE writes them,
 *  so their synchronous flush never waits behind a large store's write — WHATEVER ITS SIZE (主开发 r11371: an answering store never leaves
 *  the answer lane; a door of one past 1 MiB that left for the writer thread stood behind the channels index's whole rewrite there) */
const ANSWERING = new Set(['msg-stash.write', 'jobs-notifs.write', 'jobs.write', 'accounts.write', 'hosts.write', 'machine-mounts.write', 'mounts.write',
  'port-forwards.write', 'auto-resume.write', 'task-groups.write', 'api-proposals.write', 'decision-examples.write', 'decision-memo.write', 'decision-usage.write',
  'decision-journal.write', 'browser-bindings.write', 'browser-profiles.write', 'browser-env-cwd.write', 'browser-keeper-records.write', 'browser-lineage-ledger.write',
  'window-targets.write', 'desktop-apps.write', 'desktop-apps-hosts.write', 'device-alerts.write', 'feedback-outbox.write', 'session-status.write', 'session-meta.write',
  'turn-carry-outstanding.write', 'user-todos.write', 'settings.write']);
/** 主开发 r8104 (U3b's find): A HUNG WRITE OF ANOTHER STORE NEVER HOLDS AN ANSWERING DOOR — on the answer lane, a door that meets another
 *  store's job in flight for SIDELINE_AFTER_MS or more SIDELINES that thread (see sidelineFor), and the writer's own clock does it for an act
 *  nobody waits on that long (watchHung); at most SIDELINE_MAX a lane at once. AT THE EXIT every lane does it, up to EXIT_ASIDE_MAX (freeAtExit) */
const SIDELINE_AFTER_MS = 1000, SIDELINE_MAX = 2, EXIT_ASIDE_MAX = 8;
/** 主开发 r18853: a write out this long without an answer, or a file whose writes fail this long, and the drive «does not take» what it is given
 *  (notTaken); while that lasts the count is looked at again every so often */
const NOT_TAKEN_AFTER_MS = 60000, NOT_TAKEN_EVERY_MS = 10000;
/** row B-574d (c): a press waits this long before the drive is asked whether it is there, is looked at this often, and asks again this seldom (waitsAsPress) */
const PRESS_MS = Object.freeze({ look: 300, every: 250, ask: 1000 });
const EXIT_ROUNDS = 4;          // round 6's amend: the exit's last pass writes what its own writes' callbacks dirtied, at most 4 more rounds   // the writer's thread restarted at most 3 times an hour, then the main thread — said

const BYREF = Symbol.for('vibespace.store-writer.byRef');
const PIECE_BYTES = 4 * 1024 * 1024;   // measure 6 (r1323, the test machine): a 4 MB piece's turn 3.8–5.2 ms; the join of 186 MB 127–265 ms
/** A WHOLE WRITE HANDED BY REFERENCE (the produce contract, 主开发 r1328): `list` = the Buffers of ONE turn (a store's chunk cache
 *  — its buffers are REPLACED, never written into), with that turn's seq read in the same turn. The store PROMISES none of them
 *  is written into until that write's answer; the writer copies the list piece by piece, a turn each (law 1: no whole write
 *  holds a turn). A producer that cannot promise it returns a plain list: copied in its turn, as before. */
function byRef(list) { return Object.freeze({ [BYREF]: true, list: Array.isArray(list) ? list : [list] }); }
/** a handed buffer's bytes, summed (suites only — `verifyByRef`): a buffer written into after the hand-over fails its write */
const sumOf = (b) => require('crypto').createHash('sha1').update(b).digest('base64');
/** the bytes `produce()` returned → {parts, transfer, size, append}: ONE exact ArrayBuffer (a copy — a Buffer the store keeps,
 *  a cached chunk, is never handed away), transferred. `{append: bytes}` = an APPEND job (the acts journal). Bytes that are
 *  not a string / Buffer / an array of them, or EMPTY (unless the store said `allowEmpty`), THROW — that store's failed
 *  write, said (round 2, law E iii: `[]` or `''` renamed an empty file over a store with durable() true). */
function partsOf(bytes, { allowEmpty = false, verify = false } = {}) {
  // A REWRITE of an append store from its own bytes (row B-360d, the OTel stash's trim — 主开发 r725 a): `{rewrite: {ranges,
  // size}, then: bytes, as}` = the byte ranges [s, e) of the file's first `size` bytes (a Float64Array, ascending; a range
  // that ends at size + 1 ends with the newline the file lacks), then every byte the file holds past `size`, then `then`,
  // written to the temp on the writer's THREAD in bounded pieces and renamed over the file (store-writer-worker.js
  // rewriteJob) — in order with the store's appends; `as` = the store-timing row it is timed under. Never on the main thread.
  if (bytes && typeof bytes === 'object' && !Array.isArray(bytes) && typeof bytes.byteLength !== 'number' && bytes.rewrite) {
    const R = bytes.rewrite;
    if (!(R.ranges instanceof Float64Array) || R.ranges.length % 2 || !(Number.isFinite(R.size) && R.size >= 0)) throw Object.assign(new Error('its rewrite is not {ranges: Float64Array of pairs, size}'), { code: 'EBADBYTES' });
    // round wgxur2rci (2): a rewrite is never in pieces — its lines handed BY REFERENCE would come back as pieces with no parts and
    // land with none of them, answered true: refused BY NAME
    if (bytes.then && bytes.then[BYREF]) throw Object.assign(new Error('a rewrite\'s lines were handed by reference (byRef): hand them as plain bytes — a rewrite is never written in pieces'), { code: 'EBADBYTES' });
    const then = bytes.then == null || bytes.then === '' ? null : partsOf(bytes.then, { allowEmpty: true });
    const ranges = R.ranges.slice();   // a copy: what the store keeps is never handed away
    return { parts: then ? then.parts : [], transfer: [...(then ? then.transfer : []), ranges.buffer], size: then ? then.size : 0, append: false, rewrite: { ranges, size: R.size }, as: typeof bytes.as === 'string' ? bytes.as : null };
  }
  let append = false;
  if (bytes && bytes[BYREF]) {   // ONE TURN'S SNAPSHOT, BY REFERENCE (the writer unit, r1328): copied piece by piece, a turn each
    const list = bytes.list;
    let size = 0;
    for (const b of list) { if (!(b && typeof b === 'object' && typeof b.byteLength === 'number' && b.buffer)) throw Object.assign(new Error(`its bytes handed by reference are not Buffers (${b === null ? 'null' : typeof b})`), { code: 'EBADBYTES' }); size += b.byteLength; }
    if (!size && !allowEmpty) throw Object.assign(new Error('its bytes are empty'), { code: 'EEMPTY' });
    if (size > PIECE_BYTES) return { parts: null, transfer: [], size, append: false, pieces: list.slice(), sums: verify ? list.map(sumOf) : null };
    bytes = list;   // one piece or less: copied in this turn, as any list
  }
  if (bytes && typeof bytes === 'object' && !Array.isArray(bytes) && typeof bytes.byteLength !== 'number' && 'append' in bytes) { append = true; bytes = bytes.append; }
  const list = Array.isArray(bytes) ? bytes : [bytes];
  let size = 0;
  for (const b of list) {
    if (typeof b === 'string') size += Buffer.byteLength(b);
    else if (b && typeof b === 'object' && typeof b.byteLength === 'number' && b.buffer) size += b.byteLength;
    else throw Object.assign(new Error(`its bytes are not a string or a Buffer (${b === null ? 'null' : Array.isArray(b) ? 'an array' : typeof b})`), { code: 'EBADBYTES' });
  }
  if (!size && !allowEmpty) throw Object.assign(new Error('its bytes are empty'), { code: 'EEMPTY' });
  const all = Buffer.concat(list.map((b) => (typeof b === 'string' ? Buffer.from(b) : Buffer.from(b.buffer, b.byteOffset, b.byteLength))), size);
  const ab = all.byteOffset === 0 && all.byteLength === all.buffer.byteLength ? all.buffer : all.buffer.slice(all.byteOffset, all.byteOffset + all.byteLength);
  return { parts: [ab], transfer: [ab], size, append };
}

function create({ log = console, now = mono, record = null, graceMs: graceIn = null, exitBudgetMs = null, slowMs = SLOW_MS, pace = {}, fs = require('fs'), path = require('path'), workerPath = null, verifyByRef = false, restartsMax = RESTARTS_MAX, durableMs = 60000, keeper: keeperOn = false, keeperPath = null, folderLookMs = 10000, wall = Date.now, takenMs = { after: NOT_TAKEN_AFTER_MS, every: NOT_TAKEN_EVERY_MS }, pressMs = PRESS_MS } = {}) {
  // the stop grace (round 6): stated, or rounds 3–5's `exitBudgetMs` (a third of it), or the process's own
  const graceMs = Number.isFinite(graceIn) && graceIn > 0 ? graceIn : Number.isFinite(exitBudgetMs) && exitBudgetMs > 0 ? exitBudgetMs * 3 : GRACE.graceMs;
  const syncBound = P.syncBoundMs(graceMs);
  const stores = new Map();
  // B-ae8c (主开发 r11999): THE WORD A JOURNAL LINE NAMES A STORE BY — its code name: the row of src/timed-sync.js's closed list
  // (STORES) its owner hands dirty() (accounts.write, jobs.write …), else its file's base name as store() keeps it; a store this
  // writer keeps no more
  // (forgotten, or never kept), by its WHOLE path (the law: whole paths stay — masked at the two doors that carry the journal off
  // the machine). Never content, never a word a person gave
  const storeWordOf = (s, file) => (s ? s.name : String(file || ''));
  let waitsTimedOut = 0;
  let seq = 0, timer = null, timerAt = 0, exiting = false, exited = false, exitAnswered = false, stopped = false, verify = !!verifyByRef;
  // THE TWO LANES (the writer unit, 主开发 r1328): W writes WHOLE files (and unlinks), A APPENDS — each its OWN thread (the same
  // script), its own cells, its own job in flight, restart count and main-only fallback, said by its own name. THE FENCE IS A
  // FILE: a file has at most ONE job across both (in flight, or made and waiting for its lane) — an append and a whole write or
  // fold of THAT file never interleave; an append never waits behind ANOTHER file's whole write (law 2). Each lane's lastCls:
  // round 3 (law 1) — the class of the lane's write just started; 主开发 r5776: never two paced turns in a row on a
  // lane while an act waits there; r5851 (1): the class of the last job HANDED to that lane's thread (post), never of a pick.
  const lane = (name) => ({ name, worker: null, S: null, posted: 0, inflight: null, mainOnly: false, lastCls: null, restarts: [], parked: [], feed: null });
  // 主开发 r7888 (B-574d U3b) — THE ANSWER LANE: A SYNCHRONOUS FLUSH NEVER WAITS ON A WRITE OF ANOTHER CLASS. S writes the stores whose
  // doors answer «stored» at once — declared (`dirty(file, {answers: true})`), or named in ANSWERING (the stores a door flushes BY NAME
  // while the hub serves, by their code names) — on its OWN thread, its own job in flight: such a flush waits at most for one write of its own lane,
  // never behind a large store that is only ever handed (W) or an append (A). A store joins S once and stays, WHATEVER ITS SIZE (主开发 r11371:
  // the one exception, the size, is out — a store past 1 MiB that left for W stood its door behind the channels index's whole rewrite there);
  // its order is its lane's, the fence — one job a file across every lane — keeps it at its one move. Another store's long write on S holds
  // a door at most the sideline's second (SIDELINE_AFTER_MS, sidelineFor); with both sidelines taken (SIDELINE_MAX) the door waits its own
  // bound. A job's lane is MARKED where its bytes are made (laneMark)
  const LW = lane('W'), LA = lane('A'), LS = lane('S'), LANES = [LW, LA, LS];
  const laneOf = (p) => (p && p.onS ? LS : p && p.append ? LA : LW);
  const laneByName = (n) => (n === 'S' ? LS : n === 'A' ? LA : LW);
  const laneGuess = (s) => (s.onS ? LS : s.lane === 'A' ? LA : LW);   // the lane a store's next bytes most likely take (its bytes decide: laneOf)
  const threadWord = (l) => (l === LW ? 'writer thread' : l === LA ? 'append thread' : 'answer thread');
  /** the lane that holds this FILE (its job in flight there, or made and waiting there) — the fence */
  const sideOf = (file) => { for (const l of LANES) for (const x of (l.sidelined || [])) if (x.inflight && x.inflight.name === file) return x; return null; };   // r8104: a sidelined job still fences its file
  const holder = (file) => LANES.find((l) => (l.inflight && l.inflight.name === file) || l.parked.some((j) => j.s.file === file) || (l.sidelined || []).some((x) => x.inflight && x.inflight.name === file)) || null;
  const inflightOf = (file) => { const l = LANES.find((x) => x.inflight && x.inflight.name === file); if (l) return l.inflight; const x = sideOf(file); return x ? x.inflight : null; };
  const say = (line) => { try { log.warn?.(line); } catch { } };
  // 主开发 r14788 / r14791 — THE JOURNAL LAW AT THE ONE WRITER: an error reaches a said line, a journal seam or a word a store's reader
  // prints by its CODE, else its NAME, else a closed word — never its MESSAGE (a message can carry a path under the data folder, or a
  // person's words: a store's bytes-maker throws what it likes). The message rides ONE field of its own, `forPerson` (bounded at
  // PERSON_MAX), on the answers a person's door reads (whyNotDurable, a flush's `left` entry): no said line and no journal seam prints it
  // (pinned by test-store-write-census ⑰: a closed list of the files that may name the field, and no line that names it makes a log call)
  const PERSON_MAX = 240;
  const codeOf = (e, word = 'an error') => String((e && (e.code || e.name)) || word).slice(0, 80);
  // r14810 (PARITY WITH THE RELEASE: no door shows more than the release showed there, the journal shows less): the release's not-durable code
  // was «the code, else the message» — a door read the MESSAGE only for an error with NO code. So forPerson is set ONLY for an error with no
  // code; a coded error gives its code alone, at every door, as the release did
  const forPersonOf = (e) => { if (e && e.code) return {}; const m = e && typeof e.message === 'string' ? e.message : typeof e === 'string' ? e : ''; return m ? { forPerson: m.slice(0, PERSON_MAX) } : {}; };
  const waitSaid = new Map();   // r7856 (2): «<store name>\n<caller kind>» → { at, unsaid, longest }
  /** 主开发 r5002 / r5010: a store's write whose SYNC its file system does not do at all LANDED (the thread's answer, its cells, or the
   *  main thread's own road) — SAID ONCE for this writer's whole life (both lanes, a restarted thread, the main-thread road), in the hub
   *  door's one spelling (src/fd-close.js syncUnsupportedWords): the store's name and the code, no path */
  let noSyncSaid = false;
  const noSyncSeen = (s, code) => {
    if (!code || noSyncSaid) return;
    noSyncSaid = true;
    say(`[store-write] ${syncUnsupportedWords(s ? storeWordOf(s) : 'a store', code)} (said once: every later write of this writer whose sync is refused so lands the same way)`);
  };
  const W = () => require('./store-writer-worker.js');   // writeJob (the main thread's own road uses the SAME code)

  /** 主开发 r13213 — RANK 0 IS WHAT CANNOT BE MADE AGAIN (a person's act, a binding, a decision or billing record); URGENT IS SOMEONE
   *  WAITING NOW. A store MADE AGAIN (`dirty(file, {rederived: true})` — a start's housekeeping its owner writes again from the tree at
   *  the next start: the agent tools) may become urgent when a road waits for it, but NEVER rank 0 — by none of the four doors that
   *  mark an act (dirty's urgent, durable(), afterLanding(), the urgentNext carry) nor the re-made write after a drop: the exit's
   *  rank-0 pass never spends the manager's grace on it, and the rest pass leaves it owed (said in the exit's one line). r13296 (3), THE
   *  EXACT WORDS: the law takes the QUEUE of such writes out of the first pass, not ONE already IN FLIGHT on a lane — a started rename
   *  cannot be taken back, so the rank-0 pass still settles it (the base the same) */
  function actRank(s) { if (!s.rederived) s.rank = 0; }
  /** r7888: a store whose door answers at once joins the answer lane — r11371: whatever its size, and it never leaves it */
  function answering(s) {
    if (!s || s.onS) return;
    s.onS = true;
  }
  /** r7888: the job takes its store's lane, marked where its bytes are made (r11371: no size takes a store off the answer lane) */
  function laneMark(s, p) { if (s.onS && p && !p.append && !p.rewrite) p.onS = true; if (p) p.asks = asksOf(s); return p; }   // r8169 (a should): an append keeps the append lane; a rewrite (a copy of ranges) goes to the writer thread (r11404 E3: laneOf) · B-574d: what its store asks is taken WITH its bytes — a job that waits for a lane names the keeper it was made under, never a later one
  /** 主开发 r8104 (U3b's find) — WHAT BOUNDS ONE STORE's FAILING WRITE FROM HOLDING ANOTHER's. A write that FAILS (a folder gone, a full disk,
   *  a refused folder) ends its job at once and its store backs off (1 s … 60 s): it never takes a turn while in its backoff. A write that
   *  HANGS (a parked storage: the kernel never answers its open, write or rename) held its lane's one thread for as long as the kernel did,
   *  and a door that answers «stored» at once waited its whole bound behind it (a third of the stop's grace, 30 s under systemd) — the
   *  find. NOW, on the ANSWER LANE: a door whose flush meets ANOTHER store's job in flight for SIDELINE_AFTER_MS or more (from that job's
   *  start) SIDELINES that thread — it keeps its one job (its store stays FENCED: no second job of that file while it hangs; its answer,
   *  whenever the kernel gives it, settles that store as any answer does, and the thread ends) — and the lane goes on with a fresh thread
   *  for the door's write. At most SIDELINE_MAX threads a lane sidelined at once: past it the door waits its own bound, as before; said
   *  once a sideline, by the hung store's name */
  function sidelineFor(l, s, deadline, waitedBy) {
    if (l !== LS || !l.inflight || l.inflight.name === s.file || l.inflight.unlink) return;
    if (settleInflight(l, now(), waitedBy)) return;   // r8169 (3): a job that already ENDED (its answer still queued) is settled, never sidelined
    const at = l.inflight.startedAt + SIDELINE_AFTER_MS;
    if (now() < at && settleInflight(l, Math.min(deadline, at), waitedBy)) return;   // it landed within the bound: nothing to do
    if (l.inflight && l.inflight.name !== s.file && now() < deadline) sideline(l);
  }
  function sideline(l, max = SIDELINE_MAX) {
    const f = l.inflight, w = l.worker;
    if (!f || !w || l.feed || (l.sidelined || []).length >= max) return false;
    const side = { worker: w, S: l.S, posted: l.posted, inflight: f };   // r8169 (1): its own cells and count — the exit settles it through them
    (l.sidelined || (l.sidelined = [])).push(side);
    w.removeAllListeners('message'); w.removeAllListeners('error'); w.removeAllListeners('exit');
    w.on('message', (m) => sideAnswer(l, side, m));
    w.on('error', () => sideEnded(l, side));
    w.on('exit', () => sideEnded(l, side));
    l.worker = null; l.S = null; l.inflight = null; l.posted = 0; l.heldBy = null;
    const file = f.name, s = stores.get(file);
    if (s && s.sideSaid) return true;   // B-574d (主开发 r15177): said once a spell for a file — a storage that holds each of its writes past the second said it at every one; `finish` ends the spell at the file's first quick landing
    if (s) s.sideSaid = true;
    say(`[store-write] ${storeWordOf(s, file)}'s ${f.unlink ? 'removal' : 'write'} has been in flight ${((now() - f.startedAt) / 1000).toFixed(1)} s — the ${threadWord(l)} goes on with a fresh thread; that ${f.unlink ? 'removal' : 'write'} keeps its own, its store waits for its answer`);
    return true;
  }
  /** B-574d SET TWO (lane lg-store-writes) — THE CLOCK SIDELINES TOO. sidelineFor needs a door that waits up to SIDELINE_AFTER_MS: the delivery's
   *  doors wait half a second at most, and what is only HANDED (a drain, a claim, a door inside its spell) flushes nothing — each stood
   *  behind another store's hung write for as long as the kernel held it. So the lane's job in flight is looked at when it is
   *  SIDELINE_AFTER_MS old: an act of another store due by then (or one a flush made and could not post) sidelines it, by the same rule and
   *  limits. Armed only for a job `sideline` would take: with both sidelines taken a sideline's own end schedules again. An act due sooner
   *  than the one it was armed for (a store in its backoff waits up to a minute) moves the look forward */
  let hungTimer = null, hungAt = 0;
  const behindDue = (l) => { const at = dueRows(l).filter((r) => r.urgent || (stores.get(r.name) || {}).droppedRoad).map((r) => r.due); if (l.parked.length) at.push(-Infinity); return at.length ? Math.min(...at) : null; };
  function watchHung(l) {
    const f = l.inflight;
    if (!f || f.unlink || !l.worker || l.feed || (l.sidelined || []).length >= SIDELINE_MAX) return;
    const old = f.startedAt + SIDELINE_AFTER_MS;
    if (hungTimer && hungAt <= old) return;   // no act can move it earlier
    const due = behindDue(l); if (due === null) return;
    const at = Math.max(old, due);
    if (hungTimer) { if (hungAt <= at) return; clearTimeout(hungTimer); }
    hungAt = at;
    hungTimer = setTimeout(() => {
      hungTimer = null;
      if (stopped || exiting) return;
      if (l.inflight === f && l.S && Atomics.load(l.S, 1) < l.posted && now() - f.startedAt >= SIDELINE_AFTER_MS) { const d = behindDue(l); if (d !== null && d <= now()) sideline(l); }
      schedule();
    }, Math.max(1, at - now()));
    hungTimer.unref?.();
  }
  function sideAnswer(l, side, m) {
    if (m && m.ev === 'written' && m.own && m.file) { const s = stores.get(m.file); if (s) s.own = m.own; }
    if (m && m.ev === 'written' && m.noSync && !m.err) noSyncSeen(m.file ? stores.get(m.file) : null, m.noSync);   // as onMessage (the round's should)
    if (m && m.ev === 'written' && m.lookFound && !m.err && m.file) lookFound(stores.get(m.file), m.lookFound);
    if (m && m.ev === 'folder' && m.file) { folderReply(path.dirname(m.file), m.dev || null, m.found || null); return; }
    if (!m || !side.inflight || m.id !== side.inflight.id) return;
    if (m.ev === 'unlinked') { const f = side.inflight; side.inflight = null; sideOver(l, side); if (f.removal) settleRemoval(f.removal, removalOf(m.err)); const s = stores.get(f.name); if (s && s.forgotten) stores.delete(f.name); schedule(); return; }   // r10348 (1): a sidelined removal answered from its own reply
    if (m.ev !== 'written') return;
    const f = side.inflight; side.inflight = null;
    const s = stores.get(f.name), sideSaid = !!(s && s.sideSaid);
    if (s) { finish(s, m.err, m.ms, f.size, f.since, false, f.append, null, f.as, f.land); s.sideSaid = sideSaid; }   // this landing is the one that was late: it ends no spell
    // r8169 (2): AN UNLINK IS NEVER UNDONE BY A RENAME THAT LANDS AFTER IT — a store forgotten while its write hung on this thread: its file
    // goes again, on this same thread, the file fenced (the sidelined entry holds it) until the unlink's answer
    if (s && s.forgotten && !m.err && !f.append) {
      const id = ++seq; side.inflight = { id, name: f.name, unlink: true, startedAt: now() }; side.posted++;
      try { side.worker.postMessage({ ev: 'unlink', id, file: f.name }); return; }
      catch { side.inflight = null; say(`[store-write] ${storeWordOf(s)}: its sidelined thread could not take the unlink of the file its owner removed (the thread is gone) — that file may stand`); }   // never a main-thread unlink against the storage that just stalled (the round's should)
    }
    sideOver(l, side);
    if (s && s.forgotten) stores.delete(f.name);
    schedule();
  }
  /** a sidelined thread whose job is over: out of the lane's list, ended */
  function sideOver(l, side) { l.sidelined = (l.sidelined || []).filter((x) => x !== side); try { side.worker.removeAllListeners('exit'); side.worker.terminate(); } catch { } }
  /** r8169 (1), THE MUST: THE EXIT WAITS FOR A SIDELINED WRITE — through the job's OWN cells (its thread's count), as settleInflight waits for
   *  a lane's job in flight: blocking, until `deadline` (the exit's: as long as it takes, E1). Landed: its store settled (a forgotten store's
   *  file goes again, here — the exit's own road); failed: its failure said; still held at the deadline: false */
  function settleSide(l, side, deadline, waitedBy = 'the exit') {
    const f = side.inflight, S = side.S;
    if (!f) return true;
    if (!S) return false;
    while (Atomics.load(S, 1) < side.posted) {
      const rest = deadline - now();
      if (rest <= 0) return false;
      Atomics.wait(S, 1, Atomics.load(S, 1), Math.min(rest, 50));
    }
    side.inflight = null;
    const s = stores.get(f.name), failed = Atomics.load(S, 2) === 2, cells = { S };
    if (f.unlink) { sideOver(l, side); if (f.removal) settleRemoval(f.removal, failed ? removalOf({ code: jobErrorCode(cells) }) : { removed: true, why: null }); if (s && s.forgotten) stores.delete(f.name); return true; }
    if (s) { const o = jobOwn(cells); if (o) s.own = o; finish(s, failed ? { code: jobErrorCode(cells) } : null, now() - f.startedAt, f.size, f.since, false, f.append, waitedBy, f.as, f.land); }
    if (s && s.forgotten && !failed && !f.append) {   // (2) on the exit's road: the unlink handed to that same thread and waited through its cells (the exit writes nothing on the main thread)
      const id = ++seq; side.inflight = { id, name: f.name, unlink: true, startedAt: now() }; side.posted++;
      try { side.worker.postMessage({ ev: 'unlink', id, file: f.name }); return settleSide(l, side, deadline, waitedBy); } catch { side.inflight = null; say(`[store-write] ${storeWordOf(s)}: at the exit its sidelined thread could not take the unlink of the file its owner removed (the thread is gone) — that file may stand`); }   // r8243: said as the answer's road says it
    }
    sideOver(l, side);
    if (s && s.forgotten) stores.delete(f.name);
    return true;
  }
  /** 主开发 r18853 — AT THE EXIT NO LANE STANDS BEHIND ONE WRITE. The exit waited in place for each job in flight and each write it posted: ONE file whose
   *  write hung kept every other file's last changes out of the disk until the manager ended the process (played: 21 of 21 stores lost theirs
   *  to one). NOW, on EVERY lane, a job SIDELINE_AFTER_MS old goes aside by the sideline's own rule (its thread, its cells, its file FENCED:
   *  nobody else writes that file while the first write can still land) and the lane goes on with a fresh thread; exitPass waits for it LAST.
   *  At most EXIT_ASIDE_MAX a lane: a drive wholly gone hangs every write, and there is nothing to go on with. `ended(s, landed)` hears each
   *  store whose write was settled here. → true: the lane is free · false: its thread holds a job that cannot go aside */
  function freeAtExit(l, ended) {
    if (!l.inflight) return true;
    const f = l.inflight, s = stores.get(f.name), n0 = s ? s.failures : 0, a0 = s && s.appeared, k0 = s && s.unkept;
    if (settleInflight(l, Math.max(now(), f.startedAt + SIDELINE_AFTER_MS), 'the exit')) {
      if (s && !f.unlink) ended(s, !(s.failures > n0 || (s.appeared && s.appeared !== a0) || s.unkept !== k0));   // writeWaiting's rule, by the store: its callbacks ran in there, and one may have posted the lane's next job over this one's cells
      return !l.inflight;   // a forgotten file's unlink may have taken the lane
    }
    if ((l.sidelined || []).length >= EXIT_ASIDE_MAX) for (const side of [...(l.sidelined || [])]) settleEnded(l, side, ended);   // one that ended meanwhile gives its place back: no answer is read while this thread is blocked
    if (!sideline(l, EXIT_ASIDE_MAX)) return false;
    publishExit();
    return true;
  }
  const jobEnded = (c) => !!c.S && Atomics.load(c.S, 1) >= c.posted;
  /** at the exit: a job that ENDED (aside, or — `side` null — the lane's own) is settled through its cells and told to `ended`; a failed one is owed
   *  again (fail) → false: it has not ended */
  function settleEnded(l, side, ended) {
    const c = side || l, f = c.inflight;
    if (!f || !jobEnded(c)) return false;
    const s = stores.get(f.name), landed = Atomics.load(c.S, 2) !== 2;
    if (side) settleSide(l, side, now() + SIDELINE_AFTER_MS); else settleInflight(l, now(), 'the exit');   // (it ended: the second is for the unlink of a file its owner let go meanwhile)
    if (s && !f.unlink) ended(s, landed);
    return true;
  }
  /** blocking, at the exit: until ANY of these jobs ended — `hung` = [{ l, side }], a job aside or (`side` null) a lane's own — or `deadline` → true: one ended.
   *  Never one after the other: the first may never come back while the second did */
  function waitAnyEnds(hung, deadline) {
    const cells = hung.map((h) => h.side || h.l), first = cells.find((c) => c.S);
    while (!cells.some(jobEnded)) {
      const rest = deadline - now();
      if (!first || !(rest > 0)) return false;
      Atomics.wait(first.S, 1, Atomics.load(first.S, 1), Math.min(rest, 50));
    }
    return true;
  }
  /** a sidelined thread that ended before its answer: its job is owed again as a lost thread's is (requeueInflight's rule) */
  function sideEnded(l, side) {
    const f = side.inflight; side.inflight = null;
    l.sidelined = (l.sidelined || []).filter((x) => x !== side);
    if (f) {
      const s0 = stores.get(f.name);
      if (s0 && f.append && !f.rewrite && !s0.forgotten) fail(s0, f.since, Object.assign(new Error('the sidelined thread stopped during the append'), { code: 'ETHREAD' }));
      else if (s0 && !f.unlink && !f.removal && !s0.forgotten && s0.produce) dropped(s0, f.since, 'its sidelined thread was lost', { posted: true });   // r12547 F1
      if (s0 && !f.append) s0.landedKey = null;
    }
    schedule();
  }
  function startWorker(l) {
    if (l.worker || l.mainOnly || stopped) return l.worker;
    try {
      const { Worker } = require('worker_threads');
      const sab = new SharedArrayBuffer(64);   // [0..3] the cells, then a failed job's error code (≤ 32 bytes; r5010: or a landed job's no-sync code), then the own numbers (dev, ino) of the file an own-only job wrote — store-writer-worker.js
      l.S = new Int32Array(sab); l.posted = 0;
      const w = new Worker(workerPath || path.join(__dirname, 'store-writer-worker.js'), { workerData: { sab }, stdout: false, stderr: false });
      l.worker = w;
      try { require('./worker-memory.js').trackWorker(l === LW ? 'store-writer' : l === LA ? 'store-writer-append' : 'store-writer-answer', w); } catch { }   // the memory census (src/worker-memory.js)
      w.on('message', (m) => { if (l.worker === w) onMessage(l, m); });   // r10513 F1: a lane hears only the thread it holds (a thread let go is heard by none)
      w.on('error', (e) => { if (l.worker === w) lost(l, `an error: ${codeOf(e)}`); });
      w.on('exit', (code) => { if (l.worker === w && !stopped) lost(l, `it exited (${code})`); });
      w.unref();
    } catch (e) { goMain(l, `no ${threadWord(l)} (${codeOf(e)})`); }
    return l.worker;
  }
  /** A LANE'S THREAD IS GONE (round 2, law E i — per lane since the writer unit): its job in flight is owed again; the thread
   *  is RESTARTED — at most restartsMax an hour, each said — and past that the lane's writes run on the main thread, SAID ONCE
   *  (and a write there never claims the loop did not wait) */
  function lost(l, why) {
    l.worker = null;
    const t = now();
    while (l.restarts.length && t - l.restarts[0] > RESTART_WINDOW_MS) l.restarts.shift();
    // r10513 F1: THE DECISION BEFORE THE HAND-BACK — requeueInflight schedules, and the removal queue it runs would start a thread past the
    // limit and hand it the job (a thread no lane then hears): the lane decides between a restart and the main thread first, then hands back
    if (l.restarts.length < restartsMax) { l.restarts.push(t); say(`[store-write] the ${threadWord(l)} stopped (${why}) — restarted (${l.restarts.length} of ${restartsMax} this hour)`); requeueInflight(l); return; }
    goMain(l, `the ${threadWord(l)} stopped ${l.restarts.length + 1} times within an hour (${why})`);
    requeueInflight(l);
  }
  function goMain(l, why) {
    if (!l.mainOnly) say(l === LW ? `[store-write] ${why} — from now on every store is written ON THE MAIN THREAD (each write holds the loop for its whole time) until a restart`
      : l === LS ? `[store-write] ${why} — from now on every store of the answer lane is written ON THE MAIN THREAD (each write holds the loop for its whole time) until a restart`
      : `[store-write] ${why} — from now on every append is written ON THE MAIN THREAD (each write holds the loop for its whole time) until a restart`);
    l.mainOnly = true; l.worker = null;
    schedule();
  }
  /** the lane's job in flight is owed again. A WHOLE write: its store is dirty again (the next write makes its NEWER state; a
   *  temp the thread left is truncated by that write, or swept by the next process — never renamed, never read). AN APPEND
   *  whose thread died after its bytes left this thread (r1328 (3)/(4)): a FAILED write — its tail on disk is unknown, so the
   *  store's own rule runs (onWritten(false): its next journal job a whole one), its waiters hear false and the writer writes
   *  it again: never lost and answered true. Jobs made and waiting for the lane stay (its restarted thread takes them). */
  function requeueInflight(l) {
    const f = l.inflight; l.inflight = null; l.feed = null;
    if (f && f.removal && !f.removal.done) f.removal.posted = false;   // r10348 (1): a removal the thread did not finish is handed again to the next thread (a file already gone answers «absent»)
    if (f) {
      const s = stores.get(f.name);
      // round wgxur2rci (1): a REWRITE (line 42's trim) is not a lost append: its rename may have landed. It keeps the base's road —
      // the store dirty again, so its producer says honestly «the trim was not confirmed» — never «FAILED, the stash stays whole»
      if (s && f.append && !f.rewrite && !f.unlink && !s.forgotten) fail(s, f.since, Object.assign(new Error(`the ${threadWord(l)} stopped during the append`), { code: 'ETHREAD' }));
      else if (s && !f.unlink && !f.removal && !s.forgotten && s.produce) dropped(s, f.since, 'its thread was lost', { posted: true });   // r12547 F1: not known landed — told (EDROPPED)
      // 主开发 r6051 (2): a WHOLE write lost with its thread may have renamed before the thread died — what is on disk is UNKNOWN now
      // (the older landed fact or the newer bytes): the fact is cleared, so a change back to the older content is written, never skipped
      if (s && !f.append && !f.unlink) s.landedKey = null;
    }
    schedule();
  }
  function store(file) {   // keyed by the FILE (two stores of one name in one process — a suite's — never share a queue)
    let s = stores.get(file);
    if (!s) {
      s = { name: require('path').basename(file), file, produce: null, debounceMs: P.MIN_GAP_FLOOR_MS, mode: null, dirty: false, dirtySince: null, lastEndAt: null, bytes: 0, failures: 0, failedAt: null,
        writes: 0, bytesWritten: 0, lastMs: 0, maxMs: 0, slow: 0, slowSaidAt: -Infinity, onWritten: null, rank: 1, keepRank: 1, urgent: false, version: 0, writtenVersion: 0, writingVersion: 0, waiters: [],
        allowEmpty: false, forgotten: false, badSaid: '' };
      stores.set(file, s);
      s.dir = path.dirname(file); readFolder(folderOf(file));   // B-574d: a store never noted at its read — its folder read at its first change
    }
    return s;
  }
  // ── B-574d, THE FOLDER A STORE WRITES INTO IS THE FOLDER IT READ (主开发 r5793 / r5826 — PURE src/store-folder.js; the thread's
  // check, src/store-writer-worker.js folderCheck). Each store's FOLDER is read when that store first reads its file (`noteRead`)
  // or, never noted, at its first change: its device and its identity by the kernel's mount table — OFF the loop (one stat of the
  // folder, one read of /proc/self/mountinfo), once a folder. A job carries it; the thread refuses a write into ANOTHER folder at
  // the path (EFOLDER). The whole folder is then REFUSED: every store in it HELD BY NAME — nothing of it written, every durable()
  // answered false at once (whyNotDurable {why: 'failed', code: 'EFOLDER'}), its changes kept in memory, owed — said ONCE (and to
  // `onFolder`'s listeners: the person's notice). A look off the loop every FOLDER_LOOK_MS LIFTS IT BY ITSELF when the folder at the
  // path is again the folder read (the same four): the owed writes go on, said. The same folder mounted again (another device, the
  // same four) is NEVER refused: the thread notes its new device (`folderDev`). Named limits: a bind mount from the same disk keeps
  // the device (no trigger); a platform without the mount table holds until the device is the start's again (or a restart)
  // r5999: A REFUSED FOLDER IS REFUSED ON EVERY ROAD — the fact rides every job (the thread judges the synchronous flush, a parked
  // job, the main thread's own write, the exit) and the synchronous flush and a parked job leave a held store out, named NOT WRITTEN;
  // so the restart the notice advises reads the files there and writes nothing held. ONE look for all folders; the folder resolved
  // through a link; a folder with no fact takes its first job's. Limits: a source spelled otherwise after a remount, an overlay (its
  // source names nothing) — another folder; the stores that write outside the writer (the settings, the grants'
  // land, the delivery stores, the continue's record) are not held by this check
  const FOLDER_LOOK_MS = Math.max(10, Number(folderLookMs) || 10000);   // the refused folder's look (a suite states a short one)
  const folders = new Map();   // dir → {dir, real, dev, id, reading, refused: null | {why, at}}
  const folderHooks = new Set();
  function folderOf(file) { const dir = path.dirname(file); let f = folders.get(dir); if (!f) { f = { dir, real: null, dev: null, id: null, reading: null, refused: null }; folders.set(dir, f); } return f; }
  const fsp = () => (fs && fs.promises && typeof fs.promises.stat === 'function' ? fs.promises : null);
  // r5999 (b): A DATA FOLDER BEHIND A LINK — the device is read through the link, so the identity is the RESOLVED folder's: resolved
  // once, off the loop, with the start's reading (`real`), and the thread judges by it too
  const lookAt = (f) => { const P2 = fsp(); if (!P2) return Promise.resolve([null, null, null]); return Promise.all([P2.stat(f.dir, { bigint: true }).then((st) => String(st.dev), () => null), P2.readFile('/proc/self/mountinfo', 'utf8').then((t) => t, () => null), typeof P2.realpath === 'function' ? P2.realpath(f.dir).then((r) => String(r), () => null) : Promise.resolve(null)]); };
  function readFolder(f) {
    if (f.reading || f.dev != null) return f.reading;
    f.reading = lookAt(f).then(([dev, text, real]) => { if (dev != null && f.dev == null) { f.real = real || f.dir; f.dev = dev; f.id = text == null ? null : SF.identityOf(text, f.real); } }).catch(() => { }).finally(() => { f.reading = null; });
    return f.reading;
  }
  /** r5999 (f) / (d): the thread's answer (or the main thread's own job) about a store's folder — `found`: a folder with NO fact yet
   *  (not there at the read, or made by the writer itself) takes the one its first job found; `dev`: the same folder mounted again,
   *  its new device (handed back once — never one table read a write) */
  function folderReply(dir, dev, found) {
    const f0 = folders.get(dir); if (!f0) return;
    if (found && f0.dev == null && found.dev != null) { f0.dev = String(found.dev); f0.id = found.id || null; f0.real = found.real || f0.dir; return; }
    if (dev && !f0.refused) f0.dev = String(dev);
  }
  /** a store READ its file now (its first read at the start): its folder's device and identity are read at once, off the loop */
  function noteRead(file) { if (file) return readFolder(folderOf(file)) || Promise.resolve(); return Promise.resolve(); }
  const folderHeld = (s) => { const f = s && s.dir ? folders.get(s.dir) : null; return !!(f && f.refused); };
  // r5999 M1: THE START's FACT RIDES EVERY JOB, the folder refused or not — the thread judges on every road (paced, synchronous,
  // parked, the main thread's own, the exit); a folder with no fact yet rides as {dev: null}: its first job FINDS it (r5999 (f))
  const folderMsg = (s) => { const f = s && s.dir ? folders.get(s.dir) : null; if (!f) return null; return { dir: f.dir, real: f.real, dev: f.dev, id: f.id }; };
  /** r5999 M1: a held store's words where it is NOT written (a synchronous flush, the exit's line) */
  const heldWhy = (s) => { const f = s && s.dir ? folders.get(s.dir) : null; return `its folder is not the one the hub read at its start (${f && f.refused ? f.refused.why : 'another folder'}) — nothing written there`; };
  /** r5999 (c): the folders refused now — the person's notice reads THIS (one item, the count), never one event a folder */
  const foldersRefused = () => [...folders.values()].filter((f) => f.refused).map((f) => ({ dir: f.dir, why: f.refused.why, at: f.refused.at, stores: [...stores.values()].filter((x) => x.dir === f.dir).length }));
  /** a suite's seam: what the writer holds of `file`'s folder (a copy) */
  const folderFact = (file) => { const f = folders.get(path.dirname(file)); return f ? { dir: f.dir, real: f.real, dev: f.dev, id: f.id ? { ...f.id } : null, refused: f.refused ? { ...f.refused } : null } : null; };
  const folderHook = (kind, f, extra = {}) => { for (const fn of folderHooks) { try { fn({ kind, dir: f.dir, why: f.refused ? f.refused.why : null, ...extra }); } catch { } } };
  function onFolder(fn) { if (typeof fn === 'function') folderHooks.add(fn); return () => folderHooks.delete(fn); }
  function folderRefused(s, since, err) {
    const f = folderOf(s.file);
    if (!s.dirty) { s.dirty = true; s.dirtySince = since != null ? since : now(); } else if (since != null && since < s.dirtySince) s.dirtySince = since;   // OWED: its change stays in memory
    const first = !f.refused, episode = first && ![...folders.values()].some((x) => x.refused);   // r5999 (c): the journal says an EPISODE once, never a line a folder
    // r5999 (g): the why is a WORD — the thread's message when it has one (`<dir>: <why> — …`), never an object's default text
    if (first) { const m = err && typeof err.message === 'string' ? err.message : ''; const w0 = m.startsWith(f.dir + ': ') ? m.slice(f.dir.length + 2).split(' — ')[0] : ''; f.refused = { why: w0 || 'not the folder read at the start', at: now() }; folderLookSoon(); }
    let held = 0;
    for (const x of stores.values()) if (x.dir === f.dir) {
      x.notDurable = { why: 'failed', code: 'EFOLDER' }; held++;
      if (x.waiters.length) { const ws = x.waiters; x.waiters = []; for (const w of ws) { try { w.resolve(false); } catch { } } }   // every act waiting there: «not kept», at once
    }
    if (s.onWritten) { try { s.onWritten(false, err); } catch { } }
    if (episode) say(`[store-write] ${f.dir} is not the folder the hub read at its start (${f.refused.why}) — nothing the writer holds is written there; ${held} store${held === 1 ? '' : 's'} keep their changes in memory and write them once that folder is back (a restart reads the files that are there now; what is held is not written at the stop)`);
    if (first) folderHook('refused', f, { stores: held });
  }
  /** an Error a held store's job is refused with (the thread's own words' shape) */
  const folderErr = (s) => { const f = folders.get(s.dir); return Object.assign(new Error(`${s.dir}: ${f && f.refused ? f.refused.why : 'not the folder read at the start'} — nothing is written there; its stores keep their changes in memory`), { code: 'EFOLDER' }); };
  // r5999 (a) (主开发 r5061): AT MOST ONE LOOK IS OUT, FOR ALL FOLDERS — one timer, one look in flight, its folders' stats one at a
  // time (a share that HANGS holds one pool thread, never one a folder); a look not answered is never asked again while it is out
  let lookT = null, lookOut = false;
  function folderLookSoon() { if (lookT || lookOut || stopped) return; lookT = setTimeout(() => { lookT = null; folderLook(); }, FOLDER_LOOK_MS); lookT.unref?.(); }
  function folderLook() {
    if (stopped || lookOut) return;
    const refused = [...folders.values()].filter((f) => f.refused);
    if (!refused.length) return;
    const P2 = fsp();
    lookOut = true;
    (async () => {
      if (!P2) return;
      const text = await P2.readFile('/proc/self/mountinfo', 'utf8').then((t) => t, () => null);
      let lifted = 0, n = 0, one = null;
      for (const f of refused) {
        if (!f.refused || stopped) continue;
        const dev = await P2.stat(f.dir, { bigint: true }).then((st) => String(st.dev), () => null);
        if (!f.refused || stopped) continue;
        const v = dev == null ? { same: false } : !f.id ? { same: dev === String(f.dev) } : SF.sameFolder(f.id, text == null ? null : SF.identityOf(text, f.real || f.dir));
        if (!v.same) continue;
        f.refused = null; f.dev = dev; lifted++; one = f;
        let k = 0; for (const x of stores.values()) if (x.dir === f.dir && x.notDurable && x.notDurable.code === 'EFOLDER') { x.notDurable = null; if (x.dirty) k++; }
        n += k;
        folderHook('lifted', f, { stores: k });
      }
      if (lifted) {
        const still = [...folders.values()].filter((x) => x.refused).length;
        say(lifted === 1 ? `[store-write] ${one.dir} is again the folder the hub read at its start — the writes owed there go on (${n} store${n === 1 ? '' : 's'})${still ? `; ${still} folder${still === 1 ? '' : 's'} still held` : ''}`
          : `[store-write] ${lifted} folders are again the folders the hub read at its start — the writes owed there go on (${n} store${n === 1 ? '' : 's'})${still ? `; ${still} folder${still === 1 ? '' : 's'} still held` : ''}`);
        schedule();
      }
    })().catch(() => { }).finally(() => { lookOut = false; if ([...folders.values()].some((x) => x.refused)) folderLookSoon(); });
  }
  /** a store's change: its FILE, its name (store-timing's row: «channels-index.write»), its producer (called on the main
   *  thread when the write is due — a string, a Buffer, an array of them, `{append: bytes}`, or null for «nothing to
   *  write»), its debounce, its mode, its `onWritten(ok, err)`, its exit `rank` (0 = cannot be re-derived: written first
   *  at a stop), `allowEmpty` (an empty file is a valid state of it), `makeDir` (channel-store-off-loop cure r1: the ONE
   *  store that may make its missing parent directory — a new account's people.json; any other store whose directory is
   *  gone fails its write ENOENT, said, as before). */
  // ── 主开发 r6005 (the pace unit): «EQUAL TO THE DISK» IS A FACT ABOUT BYTES THAT LANDED — and the WRITER owns it. A store that
  // writes nothing when its state is what is on disk hands `keyOf` (a function making its content's key now — its stamps aside; or
  // `true`: the bytes are the key) and tells what its READ gave (`landedRead`: the key of the file's content; a missing file its empty
  // default's; a held read none). At each job the writer makes the key with the bytes, in the same turn: equal to what LANDED ⇒ nothing
  // is written (settled); else the key rides THAT job and its landing records exactly it; a write that FAILED records nothing. The
  // producer has no memory: a second call of it from anywhere (owed(), a census, a suite) changes nothing
  function keyNow(s, bytes) {
    if (!s.keyOf) return undefined;
    try { const k = s.keyOf === true ? (typeof bytes === 'string' ? bytes : null) : s.keyOf(); return k == null ? null : String(k); } catch { return null; }
  }
  /** what a READ of `file` gave (its content's key; null: not known — the next change writes): the store's load, and its read again */
  function landedRead(file, key) { const s = store(file); s.landedKey = key == null ? null : String(key); }
  function dirty(file, { name, produce, debounceMs, mode, onWritten, rank, allowEmpty, makeDir, rotateAt, rotateTo, urgent = false, exclusive, ownOnly, keyOf, memory, noCopy, answers = false, dirMode, rederived, exitLast, flushed, syncDir, keeper, look, answered = false } = {}) {
    const s = store(file);
    // B-f276 1b (主开发 r809, THE MISSING LAW): `exclusive: true` — its store read the file MISSING: its whole writes are EXCLUSIVE creates
    // until one lands; `false` — its store holds the file (it took in the one that appeared): writes rename again. A file that APPEARED
    // is never written over: its store's changes are not taken until it says `false` (durable() answers false, EEXIST)
    // B-f276 1c (主开发 r1143 (1)): `ownOnly: true` — its store read the file missing and has not read it since: every whole write renames
    // only over the file it made itself, every append opens only that file (the thread checks the file's own numbers); `false` — its
    // store read the file (took in the one that appeared): writes go as any store's again
    if (ownOnly !== undefined) s.ownOnly = !!ownOnly;
    if (keyOf !== undefined) s.keyOf = keyOf === true || typeof keyOf === 'function' ? keyOf : null;
    if (noCopy !== undefined) s.noCopy = !!noCopy;   // r12547 F1 (r12590 (2)): its producer gives its bytes up at the making — a write the writer drops is NOT made again (dropped() says «not kept»)
    if (memory !== undefined) s.memory = !!memory;   // 主开发 r6051 (1): its producer KEEPS MEMORY — the owed() door never runs it (it answers null, said once)   // 主开发 r6005: what makes its content's key (true: the bytes are the key)
    // r5999 (e): `exclusive: 'again'` — its store took the file in and then found it GONE again: the writer's appeared mark is cleared
    // AND the next whole write is an exclusive create once more (a file that reappears before it is never written over)
    if (exclusive === false) { s.exclusive = false; if (!s.ownOnly) s.appeared = null; } else if (exclusive === 'again') { s.exclusive = true; if (!s.ownOnly) s.appeared = null; } else if (exclusive) s.exclusive = true;
    if (s.appeared) { if (typeof onWritten === 'function') s.onWritten = onWritten; return; }
    if (s.forgotten) s.forgotten = false;   // a new owner of the file: the pending unlink after the write in flight is off
    if (name) s.name = name;
    if (answers || ANSWERING.has(s.name)) answering(s);   // r7888: its doors answer «stored» at once — the answer lane from its first write
    // 主开发 r13213 / r13218: a store MADE AGAIN is never rank 0 — a rank 0 asked of it (with the mark, or after it) is REFUSED, never the
    // write and never the process: for a REFUSED RANK dirty() throws nothing (its callers are timers and start steps) — r13296 (3), the
    // narrower words: a call with no file name still throws in the store's lookup (older than this law; every caller passes its file);
    // the store is written at its kept rank and the refusal is said by its code ONCE a store in the journal (the census makes the misuse red at the gate)
    if (rederived === true && !s.rederived) { s.rederived = true; if (s.rank === 0) s.rank = s.keepRank; }
    if (rank === 0) { if (s.rederived) { if (!s.rankRefusedSaid) { s.rankRefusedSaid = true; say(`[store-write] ${storeWordOf(s)}: rank 0 asked of a store made again at the next start — refused (EREDERIVEDRANK): rank 0 is what cannot be made again; it is written at its kept rank`); } } else s.rank = 0; }   // a person's act / a binding is pending: it goes first at the exit (until written)
    if (allowEmpty !== undefined) s.allowEmpty = !!allowEmpty;
    s.version++;
    s.later = false;   // B-dfa4 cut 3: its store asks again — due once more
    if (s.urgentNext) { s.urgentNext = false; if (!s.urgent) s.urgentSince = s.urgentNextSince != null ? s.urgentNextSince : now(); s.urgentNextSince = null; s.urgent = true; actRank(s); }   // B-dfa4 cut 3: a write answered LATER while a durable() waited stays urgent
    if (typeof produce === 'function') s.produce = produce;
    if (Number.isFinite(debounceMs)) s.debounceMs = debounceMs;
    if (mode !== undefined) s.mode = mode;
    if (makeDir) s.makeDir = true;
    if (dirMode !== undefined) s.dirMode = dirMode == null ? null : Number(dirMode);   // B-574d FEATURE ONE (bl-jobs' unit 2): its folder made exactly this mode at each write
    if (syncDir !== undefined) s.syncDir = !!syncDir;   // B-574d (主开发 r15568 (4)): its folder synced after its rename — asked by the spend ledger alone
    if (look !== undefined) s.look = look && typeof look.was === 'function' && typeof look.found === 'function' ? { was: look.was, found: look.found, aside: typeof look.aside === 'string' && look.aside ? look.aside : null } : null;   // B-574d U2b: another program writes this file too — the thread looks at it just before its rename (store-writer-worker.js lookCheck)
    if (keeper !== undefined) s.keeper = keeper && keeper.lock && keeper.token ? { lock: String(keeper.lock), token: String(keeper.token), take: Number(keeper.take) || 0, ...(keeper.unmade ? { unmade: true, stale: keeper.stale == null ? null : String(keeper.stale), ...(keeper.read ? { read: { by: keeper.read.by == null ? null : String(keeper.read.by), seq: Number(keeper.read.seq) || 0 } } : {}) } : {}) } : null;   // B-574d (r15568 (5)): written only while that lock file names this process, by this very taking of it (ENOTKEEPER, final); `unmade`: while none names another, and only over its own write or the one it last read (`read`)
    if (Number.isFinite(rotateAt) && rotateAt > 0) s.rotateAt = rotateAt;   // B-48a4: an append store that is a RING — the thread moves the live file to `.1` past this size, before the append
    if (s.rotateAt) s.appends = true;   // a ring is an append store: the append lane's from its first write
    if (exitLast !== undefined) s.exitLast = !!exitLast;   // B-54e3 round 395 R6: written after every other store of its rank at the exit (a kept head's appends: a copy of history, never ahead of a store)
    if (flushed !== undefined) s.flushed = flushed !== false;   // B-574d (主开发 r15483 (1)): `false` — an APPEND store whose lines are not synced one by one (the channels' audit: the release's appendFileSync never was); landed = its write returned. A whole write is always synced
    if (typeof rotateTo === 'string' && rotateTo && rotateTo !== file && path.dirname(rotateTo) === path.dirname(file)) s.rotateTo = rotateTo;   // B-574d family 2's follow (主开发 r11562 G7): the ring's rolled file under ITS OWN name (the release's), in the same folder and never the ring itself (r11619: a ring rolled onto itself never rolls) — else `.1`
    if (typeof onWritten === 'function') s.onWritten = onWritten;
    if (!s.dirty) { s.dirty = true; s.dirtySince = now(); }
    if (answered) s.failedAt = null;   // row B-e5ba: its owner has just seen another file of the same folder land, so the storage takes writes again: this file's next try waits for no backoff (its failures stay counted: the next one waits as it would have)
    // `urgent`: an act nobody waits on here (its answer waits through durable() elsewhere, or none does) — the writer's next
    // writes, as durable() asks, without a waiter or its timer (lane lg-store-writes, the U4/U5 cure)
    if (urgent) { if (!s.urgent) s.urgentSince = now(); s.urgent = true; actRank(s); }   // r5851 (2): its place among the acts = the moment it became urgent
    schedule();
  }
  const backoffEnd = (s) => (s.failures > 0 && Number.isFinite(s.failedAt) ? s.failedAt + P.retryMs(s.failures, pace) : -Infinity);
  // 主开发 r5776: a paced row says when it is OVERDUE (its oldest change past its max age — store-pace overdueAt):
  // only then may it take a turn ahead of a waiting act
  const rowOf = (s) => {
    const due = s.urgent ? Math.max(s.dirtySince, backoffEnd(s)) : P.dueAt({ dirtySince: s.dirtySince, lastEndAt: s.lastEndAt, bytes: s.bytes, debounceMs: s.debounceMs, failures: s.failures, failedAt: s.failedAt, lastMs: s.lastMs }, pace);
    return { name: s.file, dirtySince: s.dirtySince, urgent: s.urgent, urgentSince: s.urgent && Number.isFinite(s.urgentSince) ? s.urgentSince : null, failedAt: s.failures > 0 ? s.failedAt : null, due,
      overdueAt: s.urgent ? null : P.overdueAt({ dirtySince: s.dirtySince, due, bytes: s.bytes, lastMs: s.lastMs }, pace) };
  };
  // a lane's due stores: none fenced (no job of its file in flight or waiting on either lane). W takes every store not known
  // as an append store; A every store that ever appended (the acts journal — its whole compaction then goes to W by its
  // bytes) AND every store not known yet (a first append never waits behind another file's whole write; a first WHOLE write
  // made there waits for W, made — one at a time: never a pile of whole writes made early behind a busy W)
  const dueRows = (l) => [...stores.values()].filter((s) => s.dirty && !s.later && s.produce && s.file && !holder(s.file) && !folderHeld(s) && (l === LS ? !!s.onS : !s.onS && (l === LA ? (!!s.appends || (!s.lane && !LW.parked.length)) : s.lane !== 'A'))).map(rowOf);
  // ── B-574d (lane bl-jobs' unit 2, 主开发 r9666) — FEATURE TWO: A FILE REMOVED ON THE WRITER's THREAD AFTER OTHER STORES LAND ──
  // removeAfter(file, { after, answer }) → Promise<{ removed, why }>: the unlink is handed to the whole-writes lane's thread once every
  // owed state of the stores named in `after` has landed (none dirty, none in flight, none parked) — NEVER on the loop; with no `after`
  // at once. ONE file, never a link followed, never a folder (an unlink). `answer(res)` is durable()'s synchronous road: called ONCE inside
  // the writer's own settle (the unlink's landing, its failure, the exit's pass), the promise resolving with the same. At the exit's last
  // pass it runs after that pass lands its stores, or not at all. A writer with no thread answers «no writer thread» (never the loop)
  // r10348: the names in `after` are the writer's OWN keys — each the file AS ITS STORE WAS MADE (dirty(file)), never re-spelled; a name
  // this writer keeps no store of is SAID once and the removal REFUSED ({ removed: false }: an unknown store never counts as landed).
  // `answer` runs inside the writer's settle — the caller's OWN frame when the removal is answered at the call (the exit already
  // answered, a lane writing on the main thread for good, an `after` naming no store). A removal a lost thread did not finish is handed
  // again to the next thread (a file already gone then answers «absent»); at the exit every removal shares ONE deadline (one third of
  // the stop grace for all of them together), and reads only ITS OWN job's answer
  const removals = [];
  const saidUnknown = new Set();
  function settleRemoval(r, res) {
    if (r.done) return; r.done = true;
    const i = removals.indexOf(r); if (i >= 0) removals.splice(i, 1);
    if (r.answer) { try { r.answer(res); } catch (e) { answerThrew(path.basename(r.file), e); } }
    try { r.resolve(res); } catch { /* a promise resolves once */ }
  }
  const REMOVAL_WORDS = { ENOENT: 'absent', EISDIR: 'a folder is never removed', EXDEV: "it is not on its folder's file system — nothing removed", EFOLDER: 'its folder is another file system now — nothing removed' };
  const removalOf = (err) => (err ? { removed: false, why: REMOVAL_WORDS[err.code] || codeOf(err) } : { removed: true, why: null });
  function removeAfter(file, { after = [], answer = null } = {}) {
    const r = { file: path.resolve(String(file || '')), after: [...new Set([].concat(after || []).map((x) => String(x)))], answer: typeof answer === 'function' ? answer : null, posted: false, done: false };   // r10348 (4): the writer's own keys
    const out = new Promise((resolve) => { r.resolve = resolve; });
    if (exitAnswered || exited || stopped) { settleRemoval(r, { removed: false, why: 'its stores did not land at the exit' }); return out; }
    const unknown = r.after.filter((f) => !stores.has(f));
    if (unknown.length) {
      for (const f of unknown) if (!saidUnknown.has(f)) { saidUnknown.add(f); say(`[store-write] a removal of ${r.file} names ${f}, which this writer keeps no store of — refused: an unknown store never counts as landed`); }
      settleRemoval(r, { removed: false, why: 'its after names a store this writer does not keep' }); return out;
    }
    removals.push(r); runRemovals();
    return out;
  }
  function runRemovals() {
    if (stopped || exiting) return;
    for (const r of removals.slice()) {
      if (r.posted || r.done || r.after.some((f) => pending(f))) continue;
      const l = LW;
      if (l.mainOnly) { settleRemoval(r, { removed: false, why: 'no writer thread' }); continue; }   // r10348: only a lane that writes on the main thread for good has no thread
      if (!startWorker(l) || !l.worker) continue;   // its thread between two starts (or not started yet): the removal waits for it
      if (l.inflight || l.parked.length) return;   // the lane's own job first; its landing calls this again (schedule)
      postRemoval(l, r);
      return;   // one job a lane at a time
    }
  }
  function postRemoval(l, r) {
    const id = ++seq;
    r.posted = true;
    l.inflight = { id, name: r.file, since: null, startedAt: now(), size: 0, unlink: true, removal: r };
    l.posted++;
    const fm = folderMsg({ dir: path.dirname(r.file) });   // the writer's own reading of its folder, when a store of it read it: the thread judges it (r9666's law)
    try { l.worker.postMessage({ ev: 'unlink', id, file: r.file, removal: true, ...(fm ? { folder: fm } : {}) }); watchTaken(); }
    catch (e) { l.inflight = null; l.posted--; settleRemoval(r, { removed: false, why: codeOf(e) }); }
  }
  /** at the exit, in its own synchronous run: a removal handed to the thread is settled through the lane's shared cells (bounded) */
  function exitRemoval(r, deadline) {   // deadline: r10348 (5), ONE for every removal of this exit
    const l = LW;
    const waitCells = (S, posted) => { while (S && Atomics.load(S, 1) < posted) { const rest = deadline - now(); if (rest <= 0) break; Atomics.wait(S, 1, Atomics.load(S, 1), Math.min(rest, 50)); } return !!S && Atomics.load(S, 1) >= posted; };
    if (!r.posted) {
      if (l.mainOnly) { settleRemoval(r, { removed: false, why: 'no writer thread' }); return; }
      if (!l.worker && !startWorker(l)) { settleRemoval(r, { removed: false, why: l.mainOnly ? 'no writer thread' : 'its thread could not start at the exit' }); return; }   // r10348: a thread never started (or between two starts) is started now
      if (l.inflight) { settleRemoval(r, { removed: false, why: 'its lane was still held at the exit' }); return; }
      if (deadline - now() <= 0) { settleRemoval(r, { removed: false, why: "the exit's bound was spent before it was handed to its thread" }); return; }   // r10513 F4: never posted past the shared bound
      postRemoval(l, r);
      if (r.done) return;
    }
    // r10513 F4: «still held by the storage» only of a job its thread BEGAN (the thread's first cell names the job it runs); a thread that
    // never began it (one started at the exit that did not come up, or one still on the job before) says so in its own words
    const side = (l.sidelined || []).find((x) => x.inflight && x.inflight.removal === r);   // 主开发 r18853: set aside by the exit's passes — its own thread, its own cells
    const notYet = (S, f) => settleRemoval(r, { removed: false, why: S && f && f.removal === r && Atomics.load(S, 0) === f.id ? 'its removal was still held by the storage at the exit' : "its thread had not begun it by the exit's bound" });
    if (side) { if (!settleSide(l, side, deadline)) notYet(side.S, side.inflight); return; }
    if (!waitCells(l.S, l.posted)) { notYet(l.S, l.inflight); return; }
    l.inflight = null;
    settleRemoval(r, Atomics.load(l.S, 2) === 2 ? removalOf({ code: jobErrorCode(l) }) : { removed: true, why: null });
  }
  function schedule() {
    if (stopped || exiting) return;
    if (removals.length) runRemovals();   // B-574d FEATURE TWO: a removal whose stores have landed goes when its lane is free
    watchHung(LS);   // B-574d SET TWO: an act behind another answering store's hung write waits at most the sideline's second
    const free = LANES.filter((l) => !l.inflight);
    if (free.some((l) => l.parked.length)) { if (timer) clearTimeout(timer); timerAt = now(); timer = setTimeout(tick, 0); timer.unref?.(); return; }   // a job made and waiting for a lane now free
    const rows = free.flatMap((l) => dueRows(l));
    if (!rows.length) { if (timer) { clearTimeout(timer); timer = null; timerAt = 0; } return; }
    const t = Math.min(...rows.map((r) => r.due));
    if (timer && timerAt <= t) return;
    if (timer) clearTimeout(timer);
    timerAt = t;
    timer = setTimeout(tick, Math.max(0, t - now()));
    timer.unref?.();
  }
  /** the writer NEVER throws out of its own timer (round 2, law E iii): a store's bad bytes are its failed write, said */
  function tick() {
    timer = null; timerAt = 0;
    if (stopped || exiting) return;
    for (const l of LANES) { if (l.inflight) continue; try { step(l); } catch (e) { say(`[store-write] the writer's own step failed (${codeOf(e)}) — the stores stay owed`); } }
    schedule();
  }
  /** ONE job for a FREE lane: a job made earlier and waiting for it, first; else the lane's next due store, its bytes made now.
   *  The BYTES decide the lane (an append → A, any whole write → W): a job for the OTHER lane while that one is busy waits
   *  there, made (its file fenced meanwhile) — never a second job of one file */
  // r5851 (1) — «NEVER TWO PACED TURNS IN A ROW WHILE AN ACT WAITS» IS A LAW OF WRITES: a lane's last class is the class of the last job
  // HANDED TO ITS THREAD on THAT lane (post), never of a pick (a pick that writes nothing — equal to the disk, LATER, a throw — is no
  // turn), and a job parked onto a lane obeys that lane's order: a parked PACED job waits behind a waiting act while the lane's last
  // write was paced or its store is not overdue (it never stands ahead of an act the order would not let it)
  const actWaits = (l) => { const t = now(); return dueRows(l).some((r) => r.urgent && r.due <= t); };
  function step(l) {
    while (l.parked.length && folderHeld(l.parked[0].s)) { const j = l.parked.shift(); folderRefused(j.s, j.since, folderErr(j.s)); }   // r5999 M1: a job PARKED before its folder was refused is never posted — its store owed, as any refused job's
    if (l.parked.length) {
      const j = l.parked[0];
      if (!(j.cls === 'paced' && actWaits(l) && (l.lastCls === 'paced' || !(j.overdueAt <= now())))) { l.parked.shift(); post(l, j.s, j.p, j.since, j.cls); return; }
    }
    const next = P.nextOf(dueRows(l), now(), { last: l.lastCls });
    if (!next) return;
    const cls = next.urgent ? 'urgent' : 'paced', overdueAt = next.overdueAt;   // recorded when its job is handed to a thread (post)
    const s = stores.get(next.name);
    const since = s.dirtySince, us = s.urgentSince;
    s.dirty = false; s.dirtySince = null; s.urgent = false; s.urgentSince = null;   // a change from here on dirties it again, with its own time
    s.writingVersion = s.version;
    let p;
    try {
      const bytes = s.produce();
      if (bytes === LATER) { s.dirty = true; s.dirtySince = since; s.later = true; if (s.waiters.length) { s.urgentNext = true; s.urgentNextSince = us; } schedule(); return; }   // still OWED (an exit's flush writes it; stats say it) but not due until its store dirties it again   // B-dfa4 cut 3: NOT READY — nothing written, nothing settled: its waiters wait for the write its store asks for when ready
      if (bytes === null) { settled(s, s.writingVersion); return; }   // equal to the disk: nothing to write — ONLY null says so (round 3, smaller 4: undefined is a failed write, said)
      const key = keyNow(s, bytes);
      if (key != null && key === s.landedKey) { settled(s, s.writingVersion); return; }   // r6005: its content is what LANDED (or what its read gave) — nothing to write
      p = laneMark(s, partsOf(bytes, { allowEmpty: s.allowEmpty, verify }));
      if (key !== undefined) p.landKey = key;   // r6005: the key rides THIS job — its landing records exactly it
    } catch (e) { fail(s, since, e); return; }
    const to = laneOf(p);
    if (!p.rewrite) s.lane = to.name; if (p.append) s.appends = true;   // round wgxur2rci (4): a rewrite leaves its append store's lane guess
    if (to !== l && (to.inflight || to.parked.length)) { to.parked.push({ s, p, since, cls, overdueAt }); return; }
    post(to, s, p, since, cls);
  }
  /** a job's bytes for the main-only road: a list by reference is written whole or NOT AT ALL (a fed list has copied entries let
   *  go: never written short and renamed — the round wyjiekiey) */
  function mainParts(s, p, since) {
    if (!p.pieces) return p;
    if (p.pieces.some((x) => !x)) { fail(s, since, Object.assign(new Error('its list handed by reference was already partly sent'), { code: 'EPIECE' })); return null; }
    return { ...p, parts: p.pieces };
  }
  /** B-574d: the two things one store asks (its folder synced, its keeper) — on every road's job, its pieces' too; nothing for any other */
  const asksOf = (s) => ({ ...(s.syncDir ? { syncDir: true } : {}), ...(s.keeper ? { keeper: s.keeper } : {}), ...(s.look ? { look: { was: lookWas(s), aside: s.look.aside } } : {}) });
  /** B-574d U2b: the text a store whose file another program writes too last knew in it, taken WITH the bytes · what the thread found there instead, handed to it before it hears of the landing */
  const lookWas = (s) => { let t = null; try { t = s.look.was(); } catch { } return typeof t === 'string' ? t : null; };
  const lookFound = (s, found) => { if (s && s.look && found) { try { s.look.found(found); } catch (e) { say(`[store-write] ${storeWordOf(s)}: what another program had written there was not taken in (${(e && e.code) || 'an error'})`); } } };
  /** hand ONE job to a lane's thread — or, its thread gone for good (said), write it here */
  function post(l, s, p, since, cls = null) {
    if (cls) l.lastCls = cls;   // r5851 (1): the class of the job handed to THIS lane's thread (a write, not a pick)
    if (l.mainOnly || !startWorker(l)) { const wp = mainParts(s, p, since); if (wp) writeHere(s, wp, since); return; }
    const id = ++seq;
    l.inflight = { id, name: s.file, since, startedAt: now(), size: p.size, append: p.append || !!p.rewrite, rewrite: !!p.rewrite, as: p.as || null, land: p.landKey };   // r6005: the key this job carried   // line 42: a rewrite keeps the store an append store (its pace, never unlinked as a forgotten whole file)
    l.posted++; watchTaken();
    LC.inc('writes');   // loop-day-report M5: a write handed to the writer thread
    const msg = { ev: 'write', id, file: s.file, tmp: `${s.file}.tmp-${process.pid}-w`, mode: s.mode, ...(s.dirMode != null ? { dirMode: s.dirMode } : {}), makeDir: !!s.makeDir, rotateAt: s.rotateAt || 0, rotateTo: s.rotateTo || null, append: p.append, exclusive: !!s.exclusive, ownOnly: !!s.ownOnly, own: s.own || null, rewrite: p.rewrite || null, ...p.asks, folder: folderMsg(s) };   // B-f276 1b's exclusive create, 1c's own-only fields and line 42's rewrite ride every job of a lane (a piece's too; a rewrite is never in pieces)
    if (p.append && s.flushed === false) msg.flushed = false;
    if (p.pieces) { feedPieces(l, s, msg, p, since); return; }
    try { l.worker.postMessage({ ...msg, parts: p.parts }, p.transfer); }
    catch (e) { l.inflight = null; l.posted--; fail(s, since, e); }
  }
  // ── LAW 1, NO WHOLE WRITE HOLDS A TURN (主开发 r1328): one turn's snapshot handed BY REFERENCE (byRef), copied PIECE_BYTES at a
  // time, ONE PIECE A TURN. The file is in flight from its first piece to the thread's answer (the fence): a second whole write
  // of it waits and takes the NEWER snapshot — never two temps of one file. A synchronous flush or the exit mid-pieces sends the
  // rest IN ITS CALL, in order (drainPieces); a thread lost mid-pieces drops its temp (the write is owed again from a newer
  // snapshot — never a renamed temp that lacks pieces). The snapshot pins the buffers it names until each is copied: at most
  // the store's size, falling piece by piece. With `verifyByRef` (suites) a handed buffer WRITTEN INTO before its piece fails
  // the write by name (EBYREF), said.
  function feedPieces(l, s, msg, p, since) {
    const f = { l, s, msg, since, list: p.pieces, sums: p.sums, i: 0, off: 0, first: true, done: false };
    l.feed = f;
    sendPiece(f);
    if (!f.done) setImmediate(() => pumpPieces(f));
  }
  function pumpPieces(f) { if (f.done || f.l.feed !== f) return; sendPiece(f); if (!f.done) setImmediate(() => pumpPieces(f)); }
  function drainPieces(l) { const f = l.feed; while (f && !f.done && l.feed === f) sendPiece(f); }
  function sendPiece(f) {
    const l = f.l;
    if (f.done || l.feed !== f || !l.worker) return;
    let msg, transfer = [];
    // THE PIECE'S MAKING IS INSIDE THE TRY (the round wyjiekiey, r1388 (3)): a handed buffer detached or shrunk, a sum that
    // differs, a 4 MB allocation that fails — the store's write FAILS BY NAME (an abort piece: the thread drops its temp, the
    // store stays owed), never an exception out of an immediate (a dead hub)
    try {
      const take = [];
      let bytes = 0, bad = null;
      while (f.i < f.list.length && bytes < PIECE_BYTES) {
        const b = f.list[f.i];
        if (f.sums && f.off === 0 && sumOf(b) !== f.sums[f.i]) { bad = f.i; break; }
        const n = Math.min(b.byteLength - f.off, PIECE_BYTES - bytes);
        if (!(n > 0)) throw Object.assign(new Error(`a buffer it handed by reference (#${f.i}) is shorter than when it was handed`), { code: 'EBYREF' });
        take.push(Buffer.from(b.buffer, b.byteOffset + f.off, n)); bytes += n; f.off += n;
        if (f.off >= b.byteLength) {
          // a buffer that SPANNED pieces is summed again at its last slice: bytes written into its later part are seen (r1388 (7))
          if (f.sums && n < b.byteLength && sumOf(b) !== f.sums[f.i]) { bad = f.i; break; }
          f.list[f.i] = null; f.i++; f.off = 0;   // copied: the snapshot lets it go
        }
      }
      const last = bad !== null || f.i >= f.list.length;
      if (bad !== null) msg = { ...f.msg, ev: 'piece', parts: [], first: f.first, last: true, abort: true, code: 'EBYREF', why: `a buffer it handed by reference (#${bad}) was written into before its write ended` };
      else {
        const one = Buffer.concat(take, bytes), ab = one.byteOffset === 0 && one.byteLength === one.buffer.byteLength ? one.buffer : one.buffer.slice(one.byteOffset, one.byteOffset + one.byteLength);
        msg = { ...f.msg, ev: 'piece', parts: [ab], first: f.first, last }; transfer = [ab];
      }
    } catch (e) {
      msg = { ...f.msg, ev: 'piece', parts: [], first: f.first, last: true, abort: true, code: (e && e.code) || 'EBYREF', why: `its bytes handed by reference could not be read (${codeOf(e)})` }; transfer = [];
    }
    const last = !!msg.last;
    f.first = false;
    if (last) { f.done = true; l.feed = null; }
    try { l.worker.postMessage(msg, transfer); }
    catch (e) { f.done = true; if (l.feed === f) l.feed = null; if (l.inflight && l.inflight.id === f.msg.id) { l.inflight = null; l.posted--; } fail(f.s, f.since, e); schedule(); }   // the bytes could not go: a failed write, said (the thread's half temp is its next first piece's to drop)
  }
  function onMessage(l, m) {
    if (m && m.ev === 'memory') return;   // the census's answer (src/worker-memory.js)
    if (m && m.ev === 'written' && m.own && m.file) { const s0 = stores.get(m.file); if (s0) s0.own = m.own; }   // B-f276 1c: also a write the shared cells settled
    if (m && m.ev === 'written' && m.noSync && !m.err) noSyncSeen(m.file ? stores.get(m.file) : null, m.noSync);
    if (m && m.ev === 'written' && m.lookFound && !m.err && m.file) lookFound(stores.get(m.file), m.lookFound);   // B-574d U2b: also a write the shared cells settled, or one of a thread set aside (below)
    if (m && m.ev === 'folder' && m.file) { folderReply(path.dirname(m.file), m.dev || null, m.found || null); return; }   // B-574d: the same folder mounted again — its new device noted (the thread's own line before its answer)   // r5010: also a write the shared cells settled
    if (!m || !l.inflight || m.id !== l.inflight.id) return;
    if (m.ev === 'unlinked') { const f = l.inflight; l.inflight = null; if (f.removal) { settleRemoval(f.removal, removalOf(m.err)); schedule(); return; } const s0 = stores.get(f.name); if (s0 && s0.forgotten) stores.delete(f.name); schedule(); return; }
    if (m.ev !== 'written') return;
    const f = l.inflight; l.inflight = null;
    const file = f.name, s = stores.get(file);
    if (m.dropped) say(`[store-write] ${storeWordOf(s, file)}: the temp of an earlier write that never finished could not be closed (${m.dropped}) — it was removed`);
    if (s) finish(s, m.err, m.ms, f.size, f.since, false, f.append, null, f.as, f.land);
    if (s && s.forgotten && !m.err && !f.append) { postUnlink(l, s); return; }   // forgotten while its write flew: the file it renamed goes again
    if (s && s.forgotten) stores.delete(f.name);
    schedule();
  }
  /** a forgotten store's file goes again — on the lane whose write of it just ended (that lane is free now) */
  function postUnlink(l, s) {
    if (!l.worker) { try { fs.unlinkSync(s.file); } catch { } stores.delete(s.file); schedule(); return; }
    const id = ++seq;
    l.inflight = { id, name: s.file, since: null, startedAt: now(), size: 0, unlink: true };
    l.posted++;
    try { l.worker.postMessage({ ev: 'unlink', id, file: s.file }); watchTaken(); } catch { l.inflight = null; l.posted--; stores.delete(s.file); schedule(); }
  }
  function finish(s, err, ms, size, since, onMain = false, append = false, waitedBy = null, as = null, land = undefined) {
    if (err) { driveFailed(s, since, err); return; }   // r6005: a write that FAILED records nothing
    if (land !== undefined) s.landedKey = land;   // r6005: A LANDING RECORDS WHAT THAT WRITE CARRIED — never what was handed last
    if (s.exclusive && !append) s.exclusive = false;   // B-f276 1b: its first whole write landed — the file is its store's own now
    if (s.sideSaid && ms < SIDELINE_AFTER_MS) s.sideSaid = false;
    s.failures = 0; s.failedAt = null; s.lastEndAt = now(); if (!append) s.bytes = size; s.writes++; s.bytesWritten += size; s.lastMs = ms; s.maxMs = Math.max(s.maxMs, ms);
    if (!onMain) LC.max('writeMaxMs', ms);   // loop-day-report M5: the hour's longest write on the writer thread
    if (Number.isFinite(since)) s.ageMaxMs = Math.max(s.ageMaxMs || 0, s.lastEndAt - since);   // round 3: the MEASURED age of its oldest change when it reached the disk
    settled(s, s.writingVersion);
    if (exiting) { exitWritten.push(s.name); publishExit(); }   // round 6: the keeper's line names what IS on disk
    if (!s.dirty) s.rank = s.keepRank;
    if (record) { try { record(as || s.name, ms); } catch { } }
    if (ms >= slowMs && now() - s.slowSaidAt >= SLOW_SAY_EVERY_MS) {
      s.slow++; s.slowSaidAt = now();
      // a write on the main thread HELD it — said as such, never «the main loop did not wait» (round 2, law E i)
      // round 3 (law 2): a write the main thread WAITED for (the exit, a synchronous flush) never says the loop did not wait
      say(`[store-write] ${storeWordOf(s)} took ${(ms / 1000).toFixed(1)} s to reach the disk (${mbOf(size)}) — ${onMain ? 'ON THE MAIN THREAD: the main loop was held that long' : waitedBy ? `the storage is slow; ${waitedBy} waited for it (the main thread blocked${waitedBy === 'the exit' ? '' : ', within its bound'})` : 'the storage is slow; the main loop did not wait'}`);
    } else if (ms >= slowMs) s.slow++;
    if (s.onWritten) { try { s.onWritten(true, null); } catch { } }
  }
  /** 主开发 r18853 — THE ONE FACT WHEN THE DRIVE TAKES NOTHING: how many files hold changes that are not on disk, and since when. The changes stay
   *  in memory and land by themselves once the drive answers, so what a person must know is not to end the process now. It BEGINS when a write
   *  has been out NOT_TAKEN_AFTER_MS without an answer, or a file's writes have failed for as long: a file that waits for its turn begins
   *  nothing. While it lasts the files are those, and every file that owes a change behind such a write on its lane; each leaves the count
   *  once that change is on disk (or its store is gone), and it is OVER when none is left: not at the first landing. Said in the journal
   *  at its begin and at its end; `onNotTaken` hears the begin, the end (null), and between them what moved, one look every
   *  NOT_TAKEN_EVERY_MS (`takenMs: null`, a suite's: no look). `why`: «no answer» (a write is out), or «refused» where the storage's own no came back for one of them, with its code
   *  (a full disk is a thing a person can cure): refused goes first. A folder exchanged for another one has its own word (onFolder) and is not counted; the exit has its own line.
   *  `notTaken(under)`: of the files under that folder alone, since the first of them (who words it as that folder's drive: a mailbox may be kept on another one) */
  let untaken = null, takenTimer = null, toldTaken = 'null'; const takenHooks = new Set();   // toldTaken: the fact as the listeners heard it last
  /** what is no loss to tell a person of: gone, not ready yet, made again at the next start, or in a refused folder */
  const noneOwed = (s) => !s || s.forgotten || s.later || s.rederived || folderHeld(s);
  /** a write the STORAGE failed (never bytes its store could not make, nor a write that is final: refused for its lock or a file that appeared) */
  function driveFailed(s, since, err) { const n = s.failures; fail(s, since, err); if (s.failures > n && err.code !== 'EBYREF' && err.code !== 'EPIECE') { s.failingCode = codeOf(err); if (s.failingSince == null) { s.failingSince = now(); watchTaken(); } } }
  function onNotTaken(fn) { if (typeof fn === 'function') takenHooks.add(fn); return () => takenHooks.delete(fn); }
  const notTaken = (under = null) => {
    const its = under === null ? () => true : (f) => f.startsWith(path.resolve(under) + path.sep), files = untaken ? [...untaken.files].filter(([f, v]) => its(f) && !((stores.get(f) || {}).writtenVersion >= v)).map(([f]) => f) : [];   // (one that has landed since the last look is none: a stop's last flush is followed by no look)
    const told = [...stores.values()].filter((s) => inSight(s) && its(s.file) && !files.includes(s.file)); files.push(...told.map((s) => s.file));   // (…and one that a person was told of since is one: no look comes behind that either)
    if (!files.length) return null;
    // ENOENT comes last, and only where it is every one's: a file whose folder was removed fails for as long as the hub lives, and its reader must be able to tell that from a drive
    const bad = files.map((f) => stores.get(f)).filter((s) => s && s.failingSince != null), no = bad.find((s) => s.failingCode !== 'ENOENT') || (bad.length === files.length ? bad[0] : null);
    const u = untaken || { began: now(), sinceMs: wall(), first: [] }, first = under === null && untaken ? u.began : Math.min(...[...u.first].filter(([f]) => its(f)).map(([, at]) => Math.max(u.began, at)), ...told.map((s) => s.toldHeld.at));   // (`first`: of every file of it, also one that has landed since: the time stands)
    return { files: files.length, sinceMs: u.sinceMs + first - u.began, why: no ? 'refused' : 'no answer', ...(no ? { code: no.failingCode } : {}) };   // the code held beside failingSince: a door's own bound that passes says why IT is not on disk, and takes no code away
  };
  function watchTaken(ms = takenMs ? takenMs.after : 0) { if (!takenMs || takenTimer || stopped || exiting) return; takenTimer = setTimeout(lookTaken, Math.max(1, ms)); takenTimer.unref?.(); }
  function lookTaken() {
    takenTimer = null; if (stopped || exiting) return;
    const t = now(), files = new Map(); let from = Infinity, next = Infinity;   // files: each with the instant it began at
    const old = (at) => { if (t - at >= takenMs.after) return true; next = Math.min(next, at + takenMs.after - t); return false; };
    const out = (c) => !!c.inflight && !jobEnded(c);   // one that ended in its cells is home: this loop stood still, and its answer is still to be read
    const add = (at, names) => { for (const n of names) if (!noneOwed(stores.get(n))) { files.set(n, Math.min(at, files.get(n) ?? at)); from = Math.min(from, at); } };
    for (const l of LANES) {
      for (const x of (l.sidelined || [])) if (out(x) && !x.inflight.unlink && old(x.inflight.startedAt)) add(x.inflight.startedAt, [x.inflight.name]);
      if (!out(l) || !old(l.inflight.startedAt)) continue;
      next = Math.min(next, takenMs.every);   // nothing behind it yet (a removal): what comes behind it is posted nowhere, so nothing else arms this look
      add(l.inflight.startedAt, [...(l.inflight.unlink ? [] : [l.inflight.name]), ...l.parked.map((j) => j.s.file)]);
      for (const s of stores.values()) if (s.dirty && s.produce && laneGuess(s) === l) add(l.inflight.startedAt, [s.file]);
    }
    for (const s of stores.values()) if (s.failingSince != null && (s.dirty || holder(s.file)) && old(s.failingSince)) add(s.failingSince, [s.file]);   // its retry out: still one
    for (const s of stores.values()) if (inSight(s)) add(s.toldHeld.at, [s.file]);   // a person was told that this change is kept here: counted from that press on, no minute is waited for (keptInSight)
    const begins = !untaken && files.size > 0;
    if (begins) untaken = { began: from, sinceMs: wall() - (t - from), files: new Map(), first: new Map(), landed: 0, other: 0 };
    if (untaken) {
      for (const [f, at] of files) { untaken.files.set(f, stores.get(f).version); if (!untaken.first.has(f)) untaken.first.set(f, at); }
      for (const [f, v] of untaken.files) { const s = stores.get(f); const landed = !!s && s.writtenVersion >= v; if (landed || noneOwed(s) || (!s.dirty && !holder(f))) { untaken.files.delete(f); untaken[landed ? 'landed' : 'other']++; } }
      const n = untaken.files.size, u = untaken, count = (k) => `${k} file${k === 1 ? '' : 's'}`;
      if (begins) { const names = [...u.files.keys()].map((f) => storeWordOf(stores.get(f))), more = names.length - 3; say(`[store-write] ${count(n)} hold${n === 1 ? 's' : ''} changes the storage has not taken since ${new Date(u.sinceMs).toTimeString().slice(0, 5)} (${names.slice(0, 3).join(', ')}${more > 0 ? ` and ${more} more` : ''}) — kept in memory, written when it answers; a process ended before that loses them`); }
      if (!n) {   // «again» only where something landed
        untaken = null; const secs = Math.round((t - u.began) / 1000), gone = 'no longer asked of it (gone, final, or its folder refused)';
        say(`[store-write] ${u.landed ? `the storage takes changes again after ${secs} s — ${count(u.landed)} it had not taken ${u.landed === 1 ? 'is' : 'are'} on disk${u.other ? `, ${u.other} ${gone}` : ''}` : `nothing waits for the storage any more after ${secs} s — ${count(u.other)} it had not taken ${u.other === 1 ? 'is' : 'are'} ${gone}`}`);
      }
      const is = JSON.stringify(notTaken());   // against what was TOLD: why and code are read live, and move between two looks
      if (is !== toldTaken) { toldTaken = is; for (const fn of [...takenHooks]) { try { fn(notTaken()); } catch (e) { say(`[store-write] a listener of what the storage has not taken threw (${(e && e.code) || 'an error without a code'})`); } } }
    }
    if (untaken) watchTaken(takenMs.every); else if (next < Infinity) watchTaken(next);
  }
  /** the count is looked at in the next turn, not at the next look's time */
  function takenSoon() { if (!takenMs || stopped || exiting) return; if (takenTimer) { clearTimeout(takenTimer); takenTimer = null; } watchTaken(1); }
  // ── A PERSON'S PRESS DOES NOT WAIT FOR A DRIVE THAT SAYS NOTHING (row B-574d (c), 主开发 r19425 / r19493). A wait asked with `press: true` (durable, whenDurable, afterLanding) ends
  // with the very answer that it has at its bound, «not on disk, still owed», as soon as the drive has been silent for as long as a question of a page may wait (2.5 s). Nothing else of
  // it changes: the change stays owed and lands by itself, a step that rides the landing stays there. A drive that is slow and answers shortens nothing.
  //   · WHO SAYS THAT THE DRIVE IS SILENT is the hub's own watch (src/server/data-drive.js, through `onDrive`), never the age of a write: a large file on a slow drive is out for long too.
  //     The watch looks every ten seconds; a press that has waited `pressMs.look` has it look at once, so a drive that fell silent a moment ago is found by the press itself. The word is
  //     believed one turn of the loop later: a hub that was held itself has the drive's answer lying there unread. And for a file outside the data folder nobody can say it: the bound stands.
  //   · A DRIVE THAT ANSWERS THE LOOK AND TAKES NOTHING is the same to a press, once the write that holds this file up has been out as long as the untaken fact asks (a minute).
  //   · WHAT WAS TOLD IS KEPT IN SIGHT: from then on the file counts among those that the storage has not taken (notTaken, no minute first), so that every page says how many are not saved
  //     yet, till it lies there, and says that it may be lost where the hub went before that. However the wait ended: by the silence (`whyNotDurable` says `drive: true` then), by a write that
  //     failed, at its bound, in the stop's own last pass. Only a door that takes its change back told nobody so.
  //   · WHO ASKS WITHOUT IT, a program's start, a sign-in, an agent, a loop of the hub's own, waits as before: scripts/test-press-ends.mjs names each one and why.
  //   · A DOOR THAT TAKES THE CHANGE BACK, and does not keep it, asks with `press: 2` (the settings): the drive has to be silent for the time of two looks. One that takes three seconds to answer saves what it saved before.
  let drive = null, pressT = null, askedAt = -Infinity; const presses = new Set();
  /** `d` = { dir, silent(looks), look() } of the drive that holds the data → its undo */
  function onDrive(d) { drive = d || null; return () => { if (drive === d) drive = null; }; }
  /** the write that holds this file up has had no answer for as long as a write is given before it counts as not taken */
  function stoodStill(s) {
    const old = (c) => !!takenMs && !!c.inflight && !jobEnded(c) && now() - c.inflight.startedAt >= takenMs.after, l = holder(s.file) || laneGuess(s);
    return old(l) || (l.sidelined || []).some((x) => x.inflight && x.inflight.name === s.file && old(x));
  }
  /** → the wait of one press, to be ended by whoever answers first; null: its bound alone */
  function waitsAsPress(s, end, press) {
    if (!drive || !takenMs || stopped || !s.file.startsWith(drive.dir + path.sep)) return null;
    const w = { s, at: now(), version: s.version, end, looks: Number(press) || 1 }; presses.add(w); pressSoon(pressMs.look); return w;
  }
  /** its wait is over; `ok` false: not on the disk, which its door says now */
  function pressOver(w, ok) { if (!w) return; if (presses.delete(w) && !ok && keptInSight(w)) takenSoon(); if (!presses.size && pressT) { clearTimeout(pressT); pressT = null; } }
  /** → whether the file of this press counts from now on */
  function keptInSight(w) { const s = w.s, h = s.toldHeld; if (w.looks > 1 || !(s.dirty || holder(s.file))) return false; s.toldHeld = { at: Math.min(w.at, h ? h.at : Infinity), version: Math.max(w.version, h ? h.version : 0) }; return true; }
  const inSight = (s) => !!s.toldHeld && s.toldHeld.version > s.writtenVersion && (s.dirty || !!holder(s.file)) && !noneOwed(s);
  function pressSoon(ms = pressMs.every) { if (pressT || !presses.size || exiting || stopped) return; pressT = setTimeout(() => { pressT = null; pressLook(); }, ms); }
  function pressLook(sure = false) {
    if (!presses.size || !drive || exiting || stopped) return;
    const t = now(), ends = [...presses].filter((w) => t - w.at >= pressMs.look && (drive.silent(w.looks) || stoodStill(w.s)));
    if (ends.length && !sure) { setImmediate(() => pressLook(true)); return; }
    if (ends.length) {
      for (const w of ends) { presses.delete(w); keptInSight(w); }
      if (takenTimer) { clearTimeout(takenTimer); takenTimer = null; } lookTaken();   // the pages know it before the first of the answers goes out
      for (const w of ends) { queuedWord(w.s, { drive: true }); w.end(); }
    } else if ([...presses].some((w) => t - w.at >= pressMs.look) && t - askedAt >= pressMs.ask) { askedAt = t; try { drive.look(); } catch { } }
    pressSoon();
  }
  /** why a wait that ended before its landing did: the write is on its way, or waits its turn (round 4, true words 4: never «its write failed») */
  const queuedWord = (s, more = {}) => { s.notDurable = { why: 'queued', ahead: aheadOf(s), lastMs: s.lastMs || null, ...(s.droppedRoad ? { dropped: s.droppedRoad } : {}), ...more }; };
  /** the versions up to `v` are on disk: their waiters (durable()) resolve */
  function settled(s, v) {
    s.failingSince = null; s.failingCode = null;   // landed, or nothing to write: what is on disk is this
    if (v > s.writtenVersion) s.writtenVersion = v;
    if (s.toldHeld && s.toldHeld.version <= s.writtenVersion) { s.toldHeld = null; takenSoon(); }   // what a person was told is kept here lies on the disk: the pages hear it now
    s.notDurable = null; s.droppedRoad = null; s.droppedSaid = null;   // landed: nothing owed to a waiter's caller (nor a drop's road; its line said again in a new episode)
    if (s.waiters.length) {
      const keep = [];
      for (const w of s.waiters) { if (w.version <= s.writtenVersion) { try { w.resolve(true); } catch { } } else keep.push(w); }
      s.waiters = keep;
    }
    runLanded(s);
  }
  /** the steps riding a version now on disk run (afterLanding) — taken off the store first, so a step that dirties the store
   *  again rides the NEXT landing, never this one */
  function runLanded(s, all = false) {
    if (!s.afterLanded || !s.afterLanded.length) return;
    const due = all ? s.afterLanded : s.afterLanded.filter((x) => x.version <= s.writtenVersion);
    if (!due.length) return;
    s.afterLanded = all ? [] : s.afterLanded.filter((x) => x.version > s.writtenVersion);
    for (const x of due) x.go();
  }
  /** A PERSON'S ACT IS DURABLE BEFORE THE ANSWER — without holding the loop: the store's current state is the NEXT write
   *  after the one in flight (its pace set aside — never its failure backoff), and the promise resolves when it is on
   *  disk (false: the write failed and stays owed — the caller says so).
   *  `answer(ok)` — THE SYNCHRONOUS ROAD (lane lg-store-writes, the U4/U5 cure: an act answered is an act answered at the
   *  stop): called ONCE, inside the writer's own settle — the write landing, its failure, the bound, the exit's flush —
   *  never a microtask later. The hub's exit runs exitFlush and process.exit in ONE synchronous run (server.js), so a
   *  route answering from a promise's .then never answered there and its caller repeated the act (a second job); a route
   *  answering from `answer` sends its answer inside the exit's flush. After the exit's last pass nothing more is written:
   *  a durable() asked then answers at once with what the disk holds. */
  function durable(file, { timeoutMs = durableMs, answer = null, press = false } = {}) {
    const s = stores.get(file);
    const now1 = (ok) => { if (answer) { try { answer(ok); } catch (e) { answerThrew(s ? s.name : path.basename(file), e); } } return Promise.resolve(ok); };
    if (s && s.appeared) { s.notDurable = { why: 'failed', code: 'EEXIST' }; return now1(false); }   // B-f276 1b: its file appeared — nothing of it is written
    if (s && folderHeld(s) && (s.dirty || holder(file))) { s.notDurable = { why: 'failed', code: 'EFOLDER' }; return now1(false); }   // B-574d: its folder is not the one read — «not kept», at once
    if (!s || (!s.dirty && !holder(file) && s.writtenVersion >= s.version)) return now1(true);
    if (!s.dirty && !holder(file) && s.notDurable && s.notDurable.code === 'ENOTKEEPER') return now1(false);   // B-574d: another process keeps its file — nothing writes that version
    if (s.noCopy && s.droppedRoad && !s.dirty && !holder(file)) { s.notDurable = { why: 'not-kept', dropped: s.droppedRoad }; return now1(false); }   // r12547 F1 (r12608): its dropped bytes were given up — nothing writes that version again: false at once, «not kept»
    if (exitAnswered) { if (press) pressOver(waitsAsPress(s, null, press), false); return now1(false); }   // the exit's last pass is over: owed now = not on disk, and nothing writes it
    const want = s.version;
    if (s.dirty) { if (!s.urgent) s.urgentSince = now(); s.urgent = true; actRank(s); }
    return new Promise((resolve) => {
      let said = false, w = null;
      const left = () => { s.waiters = s.waiters.filter((x) => x.resolve !== done); done(false); };
      // NOT unref'd: an answer awaiting the disk keeps the process up until the write lands, fails, or the timeout
      const t = setTimeout(() => { queuedWord(s); left(); }, timeoutMs);
      const done = (ok) => { if (said) return; said = true; clearTimeout(t); pressOver(w, ok); resolve(ok); if (answer) { try { answer(ok); } catch (e) { answerThrew(s.name, e); } } };
      s.waiters.push({ version: want, resolve: done }); if (press) w = waitsAsPress(s, left, press);
      schedule();
    });
  }
  /** ONE answer for a store kept in several files (the jobs store and its notifications): `answer(ok)` once, when every
   *  file's state owed now is on disk — false when any of them failed, passed the bound or was left by the exit — on
   *  durable()'s synchronous road; the promise resolves with the same `ok` */
  function whenDurable(files, { timeoutMs = durableMs, press = false } = {}, answer = null) {
    const list = [...new Set(files || [])];
    return new Promise((resolve) => {
      let n = list.length, all = true;
      const end = () => { resolve(all); if (answer) { try { answer(all); } catch (e) { answerThrew(list.map((f) => path.basename(f)).join('+'), e); } } };
      if (!n) { end(); return; }
      const one = (ok) => { if (!ok) all = false; if (--n === 0) end(); };
      for (const f of list) { let asked = false; try { durable(f, { timeoutMs, press, answer: (ok) => { asked = true; one(ok); } }); } catch { if (!asked) one(false); } }   // a durable() that THREW counts as not on disk — the answer is never lost
    });
  }
  /** THE STEP THAT CANNOT BE UNDONE RIDES THE LANDING (lane lg-store-writes, the moved2 cure 2 — 主开发's ruling: ONE law, built
   *  once beside the writer and used at every such site; NO ROLL BACK ANYWHERE). An act changes memory and marks its store
   *  (dirty) as it always did; its IRREVERSIBLE part — a folder deleted, a job woken, an item resolved, a kept copy dropped, a
   *  machine asked to remove — is handed here as `step` and runs when, and ONLY when, the store's state owed at this call has
   *  LANDED (that version written, by whichever write lands it). A process that dies first leaves the old record on disk and
   *  the step never ran: the act simply did not happen. The step runs ONCE, on the main thread, inside the writer's own settle
   *  (never a microtask later — at a stop, inside the exit's flush); a step that throws is said, once a store.
   *  A HELD WRITE AT A BOUND IS NOT A FAILED ONE (its bytes may be in flight) — and under this law that case needs no road of
   *  its own: nothing is undone at a bound, the step waits for its version to land, whichever write lands it; a FAILED write
   *  keeps it waiting too (the store stays owed, the writer retries). Only the exit's last pass ends the wait: a store still
   *  owed then is not on disk, its step never runs (the old record is what the next start reads).
   *  `answer(landed, value)` — the reply's road, called ONCE: at the landing (after the step, with what it returned), at
   *  `timeoutMs` (false: «saved here, it finishes by itself when the storage answers» — the step stays registered), or at the
   *  exit's last pass (false). `timeoutMs: null` — no bound (nobody waits on the reply). A store with nothing owed runs the
   *  step NOW. → a promise of {landed, value, error?} (the same as the answer) */
  function afterLanding(file, step, { what = null, timeoutMs = durableMs, answer = null, press = false } = {}) {
    const s = stores.get(file), word = storeWordOf(s, file);
    let replied = false, t = null, w = null, resolveP = null;
    const p = new Promise((r) => { resolveP = r; });
    const reply = (landed, value, error) => {
      if (replied) return; replied = true;
      if (t) { clearTimeout(t); t = null; } pressOver(w, landed);
      resolveP({ landed, value, ...(error ? { error } : {}) });
      if (answer) { try { answer(landed, value); } catch (e) { answerThrew(word, e); } }
    };
    let ran = false;
    const go = () => { if (ran) return; ran = true; let v, err = null; try { v = step(); } catch (e) { err = e; stepThrew(word, what, e); } reply(true, v, err); };
    if (!s || (!s.dirty && !holder(file) && s.writtenVersion >= s.version)) { go(); return p; }
    if (exitAnswered) { if (press) w = waitsAsPress(s, null, press); reply(false); return p; }   // the exit's last pass is over: owed now is not on disk and nothing writes it
    (s.afterLanded || (s.afterLanded = [])).push({ version: s.version, go, end: () => reply(false) });
    if (s.dirty) { if (!s.urgent) s.urgentSince = now(); s.urgent = true; actRank(s); }   // as durable(): the writer's next writes, its pace set aside
    if (Number.isFinite(timeoutMs) && timeoutMs > 0) {
      // NOT unref'd (as durable()'s): a reply waiting on the disk keeps the process up until the landing or the bound
      t = setTimeout(() => { t = null; if (!replied) queuedWord(s); reply(false); }, timeoutMs);
    }
    if (press) w = waitsAsPress(s, () => reply(false), press);
    schedule();
    return p;
  }
  const stepThrewSaid = new Set();
  function stepThrew(word, what, e) {   // `word`: the store's (storeWordOf)
    if (stepThrewSaid.has(word)) return; stepThrewSaid.add(word);
    try { say(`[store-write] a step riding ${word}'s landing${what ? ` (${what})` : ''} threw (${codeOf(e)})`); } catch { }
  }
  /** an answer that THREW is SAID — once a store (a route's res.json that failed: its caller sees no answer, so the hub's
   *  log names it) */
  const answerThrewSaid = new Set();
  function answerThrew(word, e) {   // `word`: the store's (storeWordOf), or the files its caller names
    if (answerThrewSaid.has(word)) return; answerThrewSaid.add(word);
    try { say(`[store-write] an answer waiting on ${word} threw (${codeOf(e)}) — its caller got no answer`); } catch { }
  }
  /** the writes CERTAINLY ahead of this store's (round 6, smaller 2 — a lower bound, never more): the one in flight of
   *  another store + the urgent stores DUE NOW (not in their failure backoff) whose place in the urgent order comes first
   *  (store-pace placeOf: a failed store by the time it failed). The paced turns between them only add to it. */
  function aheadOf(s) {
    const laneOfStore = (x) => holder(x.file) || (x.onS ? LS : x.lane === 'A' ? LA : LW);   // the lane its job is on, or goes to next (r1388 (8))
    const t = now(), mine = P.placeOf(rowOf(s)), l = laneOfStore(s), onL = (x) => laneOfStore(x) === l;   // its own lane's writes only
    let n = l.inflight && l.inflight.name !== s.file ? 1 : 0;
    for (const x of stores.values()) if (x !== s && x.dirty && x.urgent && x.produce && !holder(x.file) && onL(x) && backoffEnd(x) <= t && P.placeOf(rowOf(x)) < mine) n++;
    return n;
  }
  /** why a durable act of this store is not on disk yet — {why: 'queued' | 'failed', ahead?, lastMs?} — for its caller's line */
  function whyNotDurable(file) { const s = stores.get(file); return s && s.notDurable ? { ...s.notDurable } : null; }
  /** r12547 F1 (主开发 r12585): A MADE JOB ALWAYS ENDS IN ITS STORE'S HEARING — landed (finish), failed (fail) or DROPPED here: a job
   *  whose bytes were made and that leaves without a landing this writer witnessed — a synchronous flush that gave up before posting it
   *  (its lane held by another store's write for the bound), a parked job left at a flush's bound, a WHOLE write lost with its thread or
   *  its sidelined thread (it may in truth have landed: «not known landed» — the store's next write makes its bytes again, from memory).
   *  The store is owed again and it hears onWritten(false, EDROPPED) so its own owe-again runs. 主开发 r12608: ITS WAITERS keep the end
   *  the base gave them — the re-made write's landing (true, and honest: the hook heard the drop and owes its bytes again, so the write
   *  that lands holds them), a failure (false), their own bound (false: `queued`, with the road) or the exit; a store that keeps NO copy
   *  hears false at the drop (nothing writes it again). Nothing FAILED: no failure count, no backoff; one journal line a store a road
   *  (its code name, the road by a word). One of the three ends of a made job: a job leaving its lane by a road no row names is red in test-store-writer-dropped (A7) */
  function dropped(s, since, road, { posted = false } = {}) {
    if (!s || s.forgotten) return;
    // r12590 (1): the words TRUE A ROAD — a flush's road never posted the job («not posted»); a lost thread's road had posted it (its
    // rename may have landed: «not known landed»). (2): a store that declares it KEEPS NO COPY of what it hands (dirty's `noCopy` — its
    // producer gives its bytes up at the making) is never told «kept, written again»: nothing of it is owed again, said as not kept
    const what = posted ? `a write it posted is not known landed (${road})` : `a write it made was not posted (${road})`;
    const after = s.noCopy ? 'not kept: this store keeps no copy of what it hands' : 'kept in memory, written again by itself';
    if (!s.noCopy) { if (!s.dirty) { s.dirty = true; s.dirtySince = since != null ? since : now(); } else if (since != null && since < s.dirtySince) s.dirtySince = since; }
    s.droppedRoad = road;   // r12608 (3): a waiter's own bound passing says «queued» WITH the road (durable's timer reads it) until a landing
    s.notDurable = s.noCopy ? { why: 'not-kept', dropped: road } : { why: 'queued', ahead: aheadOf(s), lastMs: s.lastMs || null, dropped: road };   // the house's words: kept, written again by itself
    if (s.noCopy && s.waiters.length) { const ws = s.waiters; s.waiters = []; for (const w of ws) { try { w.resolve(false); } catch { } } }   // r12608: nothing writes it again — false now
    // r12667 R5: said ONCE AN EPISODE — a store, a road, until a landing of that store (a second episode days later is said again)
    if (!s.droppedSaid) s.droppedSaid = new Set();
    if (!s.droppedSaid.has(road)) { s.droppedSaid.add(road); say(`[store-write] ${storeWordOf(s)}: ${what} — ${after}`); }
    // r12667 R4: A PERSON's ACT ACROSS A DROP IS NOT SLOWED — where waiters stand, the re-made write is the next one (its urgency back)
    if (!s.noCopy && s.waiters.length) { if (!s.urgent) s.urgentSince = now(); s.urgent = true; actRank(s); }
    if (s.onWritten) { try { s.onWritten(false, Object.assign(new Error(`${what} — ${after}`), { code: 'EDROPPED', road, posted: !!posted, noCopy: !!s.noCopy })); } catch { } }
  }
  function fail(s, since, err) {
    if (err && err.code === 'EFOLDER') { folderRefused(s, since, err); return; }   // B-574d: ANOTHER folder at the path — the folder refused, never retried by the clock (its look lifts it)
    if (err && err.code === 'ENOTKEEPER') { notKeeperHere(s, err); return; }   // B-574d: the store's lock names another process — FINAL, never retried by the clock (its owner's lock road asks again)
    if (err && err.code === 'EEXIST' && (s.exclusive || s.ownOnly || err.familyHeld)) { appearedHere(s, err); return; }   // B-f276 1c: or not its own file; its round wp3niroz5 (1): or a producer refusing for its family held «appeared» — FINAL, never retried
    // r14791: its code by the error's code, else its name — never its message; the message rides `forPerson` alone (a person's door reads it,
    // bounded); EFOLDERMODE's detail is the thread's own closed sentence (its mode and the system's code — store-writer-worker.js folderMode)
    // r14809 (2): A FAILED WRITE NEVER HAS A NULL CODE — the thread hands a plain record ({ code: null, message }) where its error had no code:
    // codeOf's closed word stands there (the release said the message; a door that reads the code would drop the reason whole)
    s.failures++; s.failedAt = now(); s.droppedRoad = null; s.notDurable = { why: 'failed', code: err ? codeOf(err) : null, ...forPersonOf(err), ...(err && err.code === 'EFOLDERMODE' ? { detail: String(err.message || '').slice(0, PERSON_MAX) } : {}) };   // B-574d FEATURE ONE: a refused folder mode named in its words
    if (!s.dirty) { s.dirty = true; s.dirtySince = since != null ? since : now(); } else if (since != null && since < s.dirtySince) s.dirtySince = since;
    // the waiters hear it NOW (false — the change stays owed and the writer retries; the caller says so) — AFTER the store is
    // owed again (the U4/U5 cure's own read: an answer that asks durable() again finds it dirty, so urgent)
    if (s.waiters.length) { const ws = s.waiters; s.waiters = []; for (const w of ws) { try { w.resolve(false); } catch { } } }
    const code = codeOf(err);
    const why = err && (err.code === 'EBADBYTES' || err.code === 'EEMPTY') ? `${err.code} — its store gave no bytes to write` : code;
    // round 6's amend: at the exit there is no «retrying in 1 s» — the rank-0 pass's failure gets the exit's last pass, the
    // last pass's failure is named in the exit's own line (never a promise the next line takes back)
    const next = !exiting ? `kept in memory, retrying in ${Math.round(P.retryMs(s.failures, pace) / 1000)} s` : exited ? 'not retried at the exit — named in its exit line' : 'the exit\'s last pass tries it once more';
    if (exiting || s.failures === 1 || s.failures % 10 === 0) say(`[store-write] ${storeWordOf(s)} not written (${why}; attempt ${s.failures}) — ${next}`);
    if (s.onWritten) { try { s.onWritten(false, err); } catch { } }
  }
  /** B-f276 1b (THE MISSING LAW): an exclusive write met a file that APPEARED since its store read it missing — NEVER retried, never
   *  written over: the change is not written here (its store reads and keeps the file — onWritten(false, EEXIST)); its waiters hear
   *  false, said once */
  function appearedHere(s, err) {
    s.appeared = { at: now() }; s.dirty = false; s.dirtySince = null; s.urgent = false; s.later = false;
    s.notDurable = { why: 'failed', code: 'EEXIST' };
    say(`[store-write] ${storeWordOf(s)} not written: its file appeared since its store read it missing — kept as it is, nothing written over it`);
    // THE STORE HEARS IT FIRST (the first landing, r3691): its onWritten holds it «appeared» BEFORE the waiting answers resolve — an
    // answer made on durable()'s synchronous road (a route's landing answer) then sees the hold and says «not kept», never «kept»
    if (s.onWritten) { try { s.onWritten(false, err); } catch { } }
    if (s.waiters.length) { const ws = s.waiters; s.waiters = []; for (const w of ws) { try { w.resolve(false); } catch { } } }
  }
  /** B-574d (主开发 r15568 (5)): the write of a store that names its KEEPER met a lock file that does not name this process (just before its
   *  rename: nothing written; just after: not believed) — never retried here. What it owed when the job was made is let go (a change
   *  made since asks for its own write); its waiters hear false, its owner hears ENOTKEEPER and goes its lock road. Said by the owner */
  function notKeeperHere(s, err) {
    s.notDurable = { why: 'failed', code: 'ENOTKEEPER' }; s.unkept = (s.unkept || 0) + 1;
    if (s.waiters.length) { const ws = s.waiters; s.waiters = []; for (const w of ws) { try { w.resolve(false); } catch { } } }
    if (s.onWritten) { try { s.onWritten(false, err); } catch { } }
  }
  /** the bytes written on THIS thread — the SAME writeJob as the thread's (every byte, the close's error, then the rename;
   *  an append fsynced) — the exit flush, a store's own close, a process without a writer thread */
  function writeHere(s, p, since) {
    if (p.rewrite) { fail(s, since, Object.assign(new Error('a rewrite is never written on the main thread (it copies the file)'), { code: 'EREWRITEMAIN' })); return false; }   // its store keeps the file whole and goes on
    const t0 = now(), tmp = `${s.file}.tmp-${process.pid}`;
    try {
      const job = { file: s.file, tmp, parts: p.parts, mode: s.mode, ...(s.dirMode != null ? { dirMode: s.dirMode } : {}), makeDir: !!s.makeDir, rotateAt: s.rotateAt || 0, rotateTo: s.rotateTo || null, append: p.append, exclusive: !!s.exclusive, ownOnly: !!s.ownOnly, own: s.own || null, ...p.asks, folder: folderMsg(s) };
      if (p.append && s.flushed === false) job.flushed = false;
      const r = W().writeJob(job, fs);
      if (job.folderDev || job.folderFound) folderReply(s.dir, job.folderDev || null, job.folderFound || null);   // r5999 (d) / (f): handed back, as the thread's — one table read, never one a write
      if (r && r.own) s.own = r.own;   // B-f276 1c: the numbers of the file this own-only store made
      if (r && r.found) lookFound(s, r.found);   // B-574d U2b, as the thread's answer
      if (r && r.noSync) noSyncSeen(s, r.noSync);   // r5010: its sync the file system does not do — landed, said once
      finish(s, null, now() - t0, p.size, since, true, p.append, null, null, p.landKey);
      return true;
    } catch (e) { if (e && e.own) s.own = e.own; if (!p.append) { try { fs.unlinkSync(tmp); } catch { } } driveFailed(s, since, e); return false; }   // r2593 (2): a FIRST own-only append that made the file and then failed hands its numbers to the store's cell here too
  }
  /** the failed job's own error code, from the shared cells (round 6's amend: the exit road said «EWRITE» for an EIO) — r5010: the same
   *  cells carry a LANDED job's no-sync code (its outcome 1) */
  function jobErrorCode(l) {
    const S = l.S;
    try { const n = Atomics.load(S, 3); if (n > 0 && S.byteLength >= 48) return Buffer.from(new Uint8Array(S.buffer, 16, Math.min(32, n))).toString('latin1'); } catch { }
    return 'EWRITE';
  }
  /** the own numbers {dev, ino} of the file the lane's last job wrote for an own-only store, from the shared cells (B-f276 1c × the
   *  lanes: one thread's map is not the other's — the store's own cell carries them across) — or null */
  function jobOwn(l) {
    const S = l.S;
    try { if (S.byteLength >= 64) { const B = new BigUint64Array(S.buffer, 48, 2); if (B[1] > 0n) return { dev: B[0], ino: B[1] }; } } catch { }
    return null;
  }
  /** wait (blocking — the loop cannot turn here) for the thread's job in flight, at most until `deadline`. The thread
   *  NOTIFIES the cell this waits on: a waited write ends when the write ends (round 6's amend — it ended at the 50 ms
   *  poll); `waitsTimedOut` counts a wait that ended by its poll with the job still in flight (the fast pin reads it) */
  function settleInflight(l, deadline, waitedBy = 'the exit', asked = null) {
    if (!l.inflight) return true;
    const S = l.S;
    if (!S) return false;
    const w0 = now(), f0 = l.inflight;   // r7856 (2): how long the loop waits here, and on whose write
    if (l.feed) drainPieces(l);   // a whole write mid-pieces: the rest goes out NOW, in this call, in order (r1328 (2))
    if (!l.inflight) return true;   // the drain's post threw: the job is over, its failure said (fail) — the flush and the EXIT go on (r1388 (2))
    while (Atomics.load(S, 1) < l.posted) {
      const rest = deadline - now();
      if (rest <= 0) { waitSaidOf(f0, now() - w0, waitedBy, false, asked); return false; }
      if (Atomics.wait(S, 1, Atomics.load(S, 1), Math.min(rest, 50)) === 'timed-out' && Atomics.load(S, 1) < l.posted) waitsTimedOut++;
    }
    waitSaidOf(f0, now() - w0, waitedBy, true, asked);
    const f = l.inflight; l.inflight = null;
    const s = stores.get(f.name);
    if (f.unlink) { if (f.removal) settleRemoval(f.removal, Atomics.load(S, 2) === 2 ? removalOf({ code: jobErrorCode(l) }) : { removed: true, why: null }); if (s && s.forgotten) stores.delete(f.name); return true; }   // B-574d FEATURE TWO: a removal settled by a synchronous flush is answered HERE, from its own cells
    if (s) { const o = jobOwn(l); if (o) s.own = o; }   // the file its store made, known BEFORE the job's answer is read: the next write of it (the other lane, in this call) is not refused as not its own
    if (s && Atomics.load(S, 2) !== 2 && Atomics.load(S, 3) > 0) noSyncSeen(s, jobErrorCode(l));   // r5010: a LANDED job's no-sync code rides the same cells
    if (s) finish(s, Atomics.load(S, 2) === 2 ? { code: jobErrorCode(l) } : null, now() - f.startedAt, f.size, f.since, false, f.append, waitedBy, f.as, f.land);
    if (s && s.forgotten && !f.append && Atomics.load(S, 2) !== 2) postUnlink(l, s);   // forgotten while it flew: gone again — on the thread
    return true;
  }
  /** 主开发 r7856 (2): THE LOOP's WAIT ON A STORE's WRITE, SAID BY THE STORE's NAME — one line when a synchronous settle waited
   *  WAIT_SAY_MS or more: the store's word (storeWordOf: its row's code name; a store no longer kept, its whole path — never content), how long the loop waited, the kind
   *  of caller that asked (`waitedBy`), whether the write landed or was still in flight at the bound, and — when the loop waited behind
   *  another store's write in the same lane — the store it asked for. At most once a minute for one store and one kind of caller; the
   *  waits not said then are counted, with their longest, in the next line */
  function waitSaidOf(f, waitedMs, waitedBy, landed, asked) {
    if (!f || !(waitedMs >= WAIT_SAY_MS)) return;
    const s = stores.get(f.name), word = storeWordOf(s, f.name), kind = String(waitedBy || 'a synchronous flush');
    const key = word + '\n' + kind, t = now(), w = waitSaid.get(key);
    if (w && t - w.at < WAIT_SAY_EVERY_MS) { w.unsaid++; w.longest = Math.max(w.longest, waitedMs); return; }
    const more = w && w.unsaid ? ` · ${w.unsaid} more such wait${w.unsaid === 1 ? '' : 's'} of it since the last line, the longest ${(w.longest / 1000).toFixed(2)} s` : '';
    waitSaid.set(key, { at: t, unsaid: 0, longest: 0 });
    say(`[store-write] the main loop WAITED ${(waitedMs / 1000).toFixed(2)} s on ${word}'s write (${kind}${asked && asked !== word ? `; it asked for ${asked}` : ''}) — ${landed ? 'it landed' : 'it was still in flight at the bound'}${more}`);
  }
  /** ROUND 3 (law 2): a write the main thread needs NOW is still the THREAD's — posted, then waited for (Atomics, bounded by
   *  `deadline`); the main thread never writes a moved store's bytes itself (only a writer whose thread is gone — law E i's
   *  fallback, said once — writes here). → 'ok' | 'failed' | 'held' (the thread still has it at the deadline) */
  function writeWaiting(s, p, since, deadline, waitedBy) {
    const l = laneOf(p);
    if (!p.rewrite) s.lane = l.name; if (p.append) s.appends = true;   // round wgxur2rci (4): a rewrite leaves its append store's lane guess
    if (l.inflight && !settleInflight(l, deadline, waitedBy, s.name)) return 'unposted';   // r12547 F1: the made job never left — dropped by land(). its OWN lane's job first (an append never waits on W) — r7856 (2): the store asked for, named when the wait was behind another's
    if (l.mainOnly || !startWorker(l) || !l.S) { const wp = mainParts(s, p, since); return wp && writeHere(s, wp, since) ? 'ok' : 'failed'; }
    const f0 = s.failures, a0 = s.appeared, k0 = s.unkept;   // B-574d: a write refused because another process keeps the file is no «ok» either
    post(l, s, p, since);
    if (!l.inflight) return s.failures > f0 ? 'failed' : 'ok';   // the bytes could not go: failed, said
    if (l.feed) drainPieces(l);   // a write in pieces: every piece in this call, in order
    if (exiting) publishExit();   // round 6's amend: the keeper's line names this write as IN FLIGHT, not «still owed»
    if (!settleInflight(l, deadline, waitedBy)) return 'held';
    return s.failures > f0 || (s.appeared && s.appeared !== a0) || s.unkept !== k0 ? 'failed' : 'ok';   // its round wp3niroz5 (6): a write refused as «appeared» is no «ok»
  }
  /** a store's bytes for a flush that blocks, made in this turn → its job { p, since }, or null: nothing to write (what is on disk is this), or it
   *  stands in `left` with the reason */
  function makeNow(s, left) {
    const since = s.dirtySince;
    s.dirty = false; s.dirtySince = null; s.urgent = false; s.writingVersion = s.version;
    let p;
    try {
      const bytes = s.produce({ sync: true });   // B-dfa4 cut 3: a synchronous flush (close, the exit, a suite) — a store makes its bytes in this turn
      if (bytes === LATER) { s.dirty = true; s.dirtySince = since; s.later = true; left.push({ name: s.name, file: s.file, why: 'its bytes were not ready' }); return null; }
      if (bytes === null) { settled(s, s.writingVersion); return null; }
      const key = keyNow(s, bytes);
      if (key != null && key === s.landedKey) { settled(s, s.writingVersion); return null; }   // r6005: what LANDED is this — nothing to write
      p = laneMark(s, partsOf(bytes, { allowEmpty: s.allowEmpty, verify }));
      if (key !== undefined) p.landKey = key;   // the flush's job carries it too
    }
    catch (e) { fail(s, since, e); left.push({ name: s.name, file: s.file, why: `its bytes could not be made (${codeOf(e)})`, ...forPersonOf(e) }); return null; }
    return { p, since };
  }
  /** THE SYNCHRONOUS FLUSH of the stores of these FILES (all when `names` is null): every OTHER dirty store first, in the
   *  exit ORDER (what cannot be re-derived first, then the smaller, then the oldest change), then the file whose write is
   *  in flight (that write lands first — settled through the shared cells — then its newer state), until `budgetMs`:
   *  ALWAYS BOUNDED (round 2, law D: a rename the storage never answered held close() for ever). During the exit (after
   *  beginExit) a store's own flush only keeps it dirty — exitFlush writes everything once. → {written, left, ms, budgetMs} */
  /** r5156 (a removal's read, S1): a deadline in THIS writer's own clock, `budgetMs` (a synchronous flush's bound) from now — two stores
   *  landed by ONE person's act share it, so a stalled storage holds the loop one bound, never one bound a store */
  function flushDeadline(budgetMs = syncBound) { return now() + budgetMs; }
  function flushSync(names = null, { budgetMs = syncBound, deadline: dl = null, only = null, waitedBy = 'a synchronous flush' } = {}) {
    const t0 = now(), deadline = dl != null ? dl : t0 + budgetMs, written = [], left = [];
    // r12547 F1 8 (a): a flush asked during the exit NAMES what it leaves (an empty «left» read as written by a caller that reads `left` only)
    // 主开发 r12667 M1: A FLUSH DEFERRED BY THE EXIT IS OWED, NEVER FAILED — `left` stays the base's (empty: a reader that throws or says a
    // failure for any entry of it — the channel store's close, the For-you flush — reads nothing failed) and the owed files are NAMED in
    // `owed` (r12547 F1 8 (a): a reader that must not read «on disk» reads `deferred` or `owed`); every reader is a row of the census
    if (exiting && !exited && names) { const owed = []; for (const f of names) if (pending(f)) { const s0 = stores.get(f); owed.push({ name: s0 ? s0.name : path.basename(f), file: f, why: 'the hub is stopping — the exit\'s flush writes it next', deferred: true }); } return { written, left, owed, ms: 0, budgetMs, deferred: true }; }
    if (exiting && !names) return exitPass(only, waitedBy);   // 主开发 r18853: the exit's own two passes
    // r5999 M1: A REFUSED FOLDER IS REFUSED ON THIS ROAD TOO — its stores are left out (nothing of them written, nor a temp made
    // there) and named NOT WRITTEN with the why; their jobs parked before the refusal too (the thread's own check is the second belt)
    const asked = (s) => s.dirty && s.produce && s.file && (!names || names.includes(s.file)) && (!only || only(s));
    const want = (s) => asked(s) && !folderHeld(s);
    for (const s of stores.values()) if (asked(s) && folderHeld(s)) left.push({ name: s.name, file: s.file, why: heldWhy(s) });
    const held = new Set();   // the LANES whose thread holds a write past the deadline: nothing more can be written on them
    const land = (s, p, since) => {
      const l = laneOf(p);
      sidelineFor(l, s, deadline, waitedBy);   // r8104: never behind ANOTHER store's hung write on the answer lane
      const r = writeWaiting(s, p, since, deadline, waitedBy);
      if (r === 'ok') written.push(s.name);
      else if (r === 'failed') left.push({ name: s.name, file: s.file, why: `the write failed (${(s.notDurable && s.notDurable.code) || 'an error'}; ${s.failures} attempt${s.failures === 1 ? '' : 's'})`, ...(s.notDurable && s.notDurable.forPerson ? { forPerson: s.notDurable.forPerson } : {}) });   // round 6's amend: its own code (r14791: never its message — that rides forPerson)
      else if (r === 'unposted') { held.add(l); l.heldBy = l.inflight; dropped(s, since, 'its lane was held');   // r12547 F1: the job made here is told (EDROPPED); laneHeld() reads the lane
        left.push({ name: s.name, file: s.file, why: s.noCopy ? 'not kept: its write was not posted (its lane was held) and this store keeps no copy of what it hands' : `its write was still held by the storage at the bound (${((now() - (l.inflight ? l.inflight.startedAt : t0)) / 1000).toFixed(1)} s)` }); }
      else { held.add(l); l.heldBy = l.inflight; s.dirty = true; s.dirtySince = since;   // F1 (row B-9a24 R9's follow, r4551): laneHeld() reads it
        left.push({ name: s.name, file: s.file, why: `its write was still held by the storage at the bound (${((now() - (l.inflight ? l.inflight.startedAt : t0)) / 1000).toFixed(1)} s)` }); }
    };
    const writeOne = (s) => {
      if (sideOf(s.file)) { left.push({ name: s.name, file: s.file, why: `its write is still held by the storage (${((now() - sideOf(s.file).inflight.startedAt) / 1000).toFixed(1)} s, on a sidelined thread)`, sidelined: true }); return; }   // r8104: fenced — r11404 E1: marked, so the exit's last pass writes it once that older job settled
      if (held.has(laneGuess(s)) || now() >= deadline) { left.push({ name: s.name, file: s.file, why: held.has(laneGuess(s)) ? `the ${threadWord(laneGuess(s))} was still held by the storage` : 'the bound was spent' }); return; }
      const job = makeNow(s, left);
      if (job) land(s, job.p, job.since);
    };
    // the writes in flight of the files asked (every lane's, for a flush of all) land first — their state is older than any
    // owed now; a write mid-pieces sends its rest in this call
    for (const l of LANES) {
      const busy = l.inflight && !l.inflight.unlink ? l.inflight : null;
      if (!busy || (names && !names.includes(busy.name))) continue;
      if (!settleInflight(l, deadline, waitedBy)) { held.add(l); l.heldBy = l.inflight; const s0 = stores.get(busy.name);   // r4812 M1: the job given up on IN FLIGHT is held too (laneHeld)
        left.push({ name: s0 ? s0.name : busy.name, file: busy.name, why: `its write was still held by the storage after ${((now() - busy.startedAt) / 1000).toFixed(1)} s` }); }
    }
    // the jobs MADE and waiting for a lane (their bytes are this turn's or older): written next, in the order they were made
    for (const l of LANES) for (const j of l.parked.filter((x) => (!names || names.includes(x.s.file)) && (!only || only(x.s)))) {
      if (folderHeld(j.s)) { if (!left.some((x) => x.file === j.s.file)) left.push({ name: j.s.name, file: j.s.file, why: heldWhy(j.s) }); continue; }   // r5999 M1: kept parked, never written here
      l.parked.splice(l.parked.indexOf(j), 1);
      if (held.has(l) || now() >= deadline) { dropped(j.s, j.since, 'the bound was spent while it waited'); left.push({ name: j.s.name, file: j.s.file, why: held.has(l) ? `the ${threadWord(l)} was still held by the storage` : 'the bound was spent' }); continue; }
      land(j.s, j.p, j.since);
    }
    for (const s of P.exitOrder([...stores.values()].filter(want))) writeOne(s);   // what cannot be re-derived first
    // B-574d SET TWO: a file asked BY NAME whose last write hangs on a sidelined thread, nothing newer owed: not on disk, and never read as such
    if (names) for (const f of names) { const side = sideOf(f), s1 = side && !side.inflight.unlink ? stores.get(f) : null; if (s1 && !left.some((x) => x.file === f)) left.push({ name: s1.name, file: f, why: `its write is still held by the storage (${((now() - side.inflight.startedAt) / 1000).toFixed(1)} s, on a sidelined thread)`, sidelined: true }); }
    if (!exiting) schedule();
    // r12667 (smalls): a file is named ONCE (a hook that dirtied its store again after a drop must not name it twice)
    const seen = new Set(), leftOnce = left.filter((x) => { const k = x && x.file; if (k == null) return true; if (seen.has(k)) return false; seen.add(k); return true; });
    return { written, left: leftOnce, ms: now() - t0, budgetMs: deadline - t0 };
  }
  /** 主开发 r18853 — ONE PASS OF THE EXIT (exitFlush: rank 0 first, then the rest). A STOP WRITES THE HEALTHY FILES BEFORE IT WAITS FOR THE ONE THAT
   *  HANGS. It goes round what is owed (`round`: what cannot be made again first, a made job before its rank's stores), and only when nothing more
   *  can be begun does it wait: for ANY of what still hangs (`hungNow`), then round again — that file's newer state, and what stood behind its
   *  lane. Nothing is dropped, skipped or cut short; every file ends on disk or in `left` with its reason:
   *  · A FILE HAS ONE HAND: while a job of it is in flight, aside or made (`holder`), no other is begun.
   *  · A write this pass BEGAN that failed is named, not tried again here (the last pass tries the rank-0 pass's once more); one that was out
   *    before it is tried once. A store that changes again at each landing is written `most` times, then named (round 6's amend): so a pass ends.
   *  · THE LAST PASS waits without a bound (E1: the service manager's is the only one). THE RANK-0 PASS waits for what hangs until a third of the
   *    stop's grace, counted from the stop, is gone (主开发 r18881): a person's last word on a SLOW storage is on disk before the shutdown's other
   *    stores (r15284 W12), and a write that never comes back keeps neither those nor the last pass's files waiting for ever. WHILE IT WAITS it
   *    writes the last pass's files on the lanes where nothing hangs (`oneOfTheRest`), ONE at a time: what hung and landed goes before the next.
   *  · A pass that waited says so in ONE line: how long, for which files, what became of each */
  function exitPass(only, waitedBy) {
    const t0 = now(), written = [], left = [], begun = new Set(), made = new Map(), stuck = new Set();   // stuck: the lanes whose thread holds a job that could not go aside
    const until = exited ? Infinity : (exitFrom != null ? exitFrom : t0) + syncBound, most = exited ? EXIT_ROUNDS + 1 : 1;
    const barred = (s) => folderHeld(s);   // r5999 M1: A REFUSED FOLDER IS REFUSED ON THIS ROAD TOO — named with the why, nothing of it written
    const listed = (s) => !!s && (!only || only(s)), asked = (s) => s.dirty && s.produce && s.file && listed(s), isLeft = (s) => left.some((x) => x.file === s.file);
    const name = (s, why, more = {}) => { if (!isLeft(s)) left.push({ name: s.name, file: s.file, why, ...more }); };
    const failed = (s) => folderHeld(s) || name(s, `the write failed (${(s.notDurable && s.notDurable.code) || 'an error'}; ${s.failures} attempt${s.failures === 1 ? '' : 's'})`, s.notDurable && s.notDurable.forPerson ? { forPerson: s.notDurable.forPerson } : {});   // round 6's amend: its own code (r14791: never its message — that rides forPerson)
    const waited = new Map(); let waitedMs = 0;   // the files this pass waited for → what became of them
    const ended = (s, landed) => { if (waited.has(s.file)) waited.set(s.file, `${s.name} ${landed ? 'landed' : `failed, ${(s.notDurable && s.notDurable.code) || 'an error'}`}`); if (landed) { if (exitBegun.has(s.file)) written.push(s.name); } else if (begun.has(s.file) || (!s.dirty && !s.forgotten)) failed(s); };   // a job settled here. Landed: counted if the stop began it. Failed: named if this pass began it, or if the no is final (its lock names another process, its file appeared: nothing owes it any more); else it is owed and tried once
    const free = (l) => { const ok = freeAtExit(l, ended); if (ok) stuck.delete(l); else stuck.add(l); return ok; };
    const mayMake = (s) => asked(s) && !barred(s) && !isLeft(s) && !holder(s.file) && (made.get(s.file) || 0) < most;
    const land = (s, p, since) => {   // → false: its lane is not free: the job stands made behind it, its file fenced
      const l = laneOf(p);
      if (stuck.has(l) || !free(l)) { l.parked.push({ s, p, since, cls: 'urgent', overdueAt: since }); publishExit(); return false; }   // a stuck lane is tried again by the next round alone, which begins with what cannot be made again
      begun.add(s.file); exitBegun.add(s.file);
      const r = writeWaiting(s, p, since, now() + SIDELINE_AFTER_MS, waitedBy);
      if (r === 'failed') failed(s); else if (r !== 'ok') free(l); else if (!(s.dirty && folderHeld(s))) written.push(s.name);   // held for its second: aside, or its lane is stuck; its folder refused meanwhile: the next round names it
      return true;
    };
    const behind = (l) => l.parked.some((j) => listed(j.s) && !barred(j.s)) || [...stores.values()].some((s) => mayMake(s) && laneGuess(s) === l);
    const actBack = () => LANES.some((l) => [l, ...(l.sidelined || [])].some((c) => c.inflight && !c.inflight.unlink && jobEnded(c) && (stores.get(c.inflight.name) || {}).rank === 0));   // a write of what cannot be made again ended meanwhile
    const round = () => {   // → did anything move
      let moved = false;
      // 主开发 r18955: what ended ASIDE is settled first, and the lesser half is left as soon as an act of it did: a person's newer answer behind an older write goes out before the next
      // lesser file, not behind all of them (a storage that is back but slow would not take it in time)
      for (const l of LANES) for (const side of [...(l.sidelined || [])]) settleEnded(l, side, ended);
      for (const l of LANES) { if (!l.inflight) stuck.delete(l); else if (!l.inflight.unlink || behind(l)) free(l); }   // the write in flight first (its state is older than any owed now), for its second; one mid-pieces sends its rest in this call
      for (const first of [true, false]) {
        const turn = (s) => (s.rank === 0) === first;
        for (const l of LANES) for (const j of l.parked.filter((x) => listed(x.s) && turn(x.s))) {   // the jobs MADE and waiting for a lane, in the order they were made (r1388 (5): the pass's own list only)
          if (barred(j.s)) { name(j.s, heldWhy(j.s)); continue; }   // kept parked, never written here
          if (!first && actBack()) return true;
          if (stuck.has(l)) continue;
          l.parked.splice(l.parked.indexOf(j), 1);
          if (land(j.s, j.p, j.since)) moved = true;
        }
        for (const s of P.exitOrder([...stores.values()].filter((x) => asked(x) && turn(x)))) {
          if (barred(s)) { name(s, heldWhy(s)); continue; }
          if (!first && actBack()) return true;
          if (!mayMake(s) || ((s.lane || s.onS) && stuck.has(laneGuess(s)))) continue;   // a store that wrote nothing yet: its bytes say its lane
          made.set(s.file, (made.get(s.file) || 0) + 1);
          const job = makeNow(s, left);
          if (!job || land(s, job.p, job.since)) moved = true;
        }
      }
      return moved;
    };
    const waitsFor = (f) => { const s = stores.get(f.name); return f.unlink ? !!s && asked(s) : listed(s); };   // a removal, or the unlink of a file its store let go, holds no stop unless something is owed behind it
    const hungNow = () => [...LANES.flatMap((l) => (l.sidelined || []).filter((x) => x.inflight && waitsFor(x.inflight)).map((side) => ({ l, side }))),
      ...LANES.filter((l) => l.inflight && (waitsFor(l.inflight) || behind(l))).map((l) => ({ l, side: null }))];
    const oneOfTheRest = () => {   // the last pass's (never a store that goes after every other: a kept head's)
      const s = P.exitOrder([...stores.values()].filter((x) => !listed(x) && !x.rederived && !x.exitLast && x.dirty && x.produce && x.file && !barred(x) && !isLeft(x) && !holder(x.file) && !made.has(x.file) && !laneGuess(x).inflight && !(laneGuess(x).sidelined || []).length))[0];
      if (!s) return false;
      made.set(s.file, 1); const job = makeNow(s, left); if (job) land(s, job.p, job.since);
      return true;
    };
    for (;;) {
      if (round()) continue;   // what was written may have changed another store (the channels index's onWritten: the acts' compaction)
      const hung = hungNow(), w0 = now();
      if (!hung.length) break;
      if (!exited && w0 < until && !hung.some(({ l, side }) => jobEnded(side || l)) && oneOfTheRest()) continue;
      for (const { l, side } of hung) { const f = (side || l).inflight, s1 = f.unlink ? null : stores.get(f.name); if (s1) waited.set(s1.file, `${s1.name} still held`); }
      const came = waitAnyEnds(hung, until); waitedMs += now() - w0;
      if (!came) {
        for (const { l, side } of hung) { const f = (side || l).inflight, s1 = stores.get(f.name); if (listed(s1)) name(s1, `${f.unlink ? 'the removal before it' : 'its write'} was still held by the storage after ${((now() - f.startedAt) / 1000).toFixed(1)} s${side ? ' (a sidelined thread)' : ''}`, { sidelined: true }); }
        break;
      }
      for (const { l, side } of hung) settleEnded(l, side, ended);
    }
    if (waited.size) say(`[store-write] ${exited ? 'the exit\'s last pass' : 'the exit\'s first pass (what cannot be made again)'} waited ${(waitedMs / 1000).toFixed(1)} s for ${waited.size} write${waited.size === 1 ? '' : 's'} that hung: ${[...waited.values()].join(', ')}${exited || ![...waited.values()].some((x) => x.endsWith(' still held')) ? '' : ' — the last pass waits for what is still held'}`);
    // the last pass leaves nothing unnamed: a store that changed at each of its writes. (`unbegun` has no road today, the last pass has no bound: it stands because a file left behind without a word would be the worse mistake)
    if (exited) {
      const unbegun = 'its write was not begun';
      for (const s of stores.values()) if (asked(s)) name(s, (made.get(s.file) || 0) >= most ? `it changed again during the exit's last pass ${most} times — its last change is not written` : unbegun);
      for (const l of LANES) for (const j of l.parked) if (listed(j.s)) name(j.s, unbegun);
    }
    return { written, left, ms: now() - t0, budgetMs: Infinity };
  }
  // ── THE EXIT (round 6, E1 — 主开发's law: NO BOUND OF OURS CUTS AN EXIT THAT IS STILL WRITING). After a stop the ONLY
  // bound is the service manager's: every store owed at the signal — moved or not — is written if its grace allows it,
  // rank 0 first (`exitFlush({only: 'rank0'})` before the shutdown's unmoved stores, `exitFlush({debtMs})` after them),
  // each handed to the THREAD and waited for as long as it takes (never written by the main thread itself); nothing is
  // dropped, skipped or cut short by a budget of ours, and the exit code is the caller's (master's). A crash takes the same
  // road. Shortly before the grace ends the KEEPER says what is still owed (it ends nothing after a stop).
  let exitFrom = null, stopAt = null, crashAt = null;
  const exitWritten = [];   // the writer's stores written since the exit began (the keeper's line names them)
  /** the shutdown starts (`at`: the signal's own time when the caller kept it): no more writes are started by the timer; a
   *  store's own flush only keeps it dirty (exitFlush writes everything once). `crash`: the crash road (uncaughtException) */
  // 主开发 r13320 (1) — THE EXIT'S START, ONE HOOK: `onExitBegin(fn)` — every listener runs ONCE, synchronously, at the FIRST beginExit
  // (the stop's road and the crash road both call it), each in its own catch (a throw said by its code; the exit goes on). A listener only
  // ANSWERS — no store write, no dirty(), no await, no module's first load, no timer armed: its cost is one answer a waiting caller. A
  // listener registered AFTER the exit began runs AT ONCE, synchronously, in the same catch (a road that asks late is answered too).
  // Nothing else of the exit moves: the listeners run at the end of beginExit, before the caller's rank-0 pass, as cheap as their answers
  const exitBeginFns = new Set(); let exitBegan = false;
  const runExitBegin = (fn) => { try { fn(); } catch (e) { say(`[store-write] a listener at the exit's start threw (${(e && e.code) || 'an error without a code'}) — the exit goes on`); } };
  /** → an unsubscribe function (a no-op once the listener ran) */
  function onExitBegin(fn) {
    if (typeof fn !== 'function') return () => { };
    if (exitBegan) { runExitBegin(fn); return () => { }; }
    exitBeginFns.add(fn); return () => { exitBeginFns.delete(fn); };
  }
  function beginExit({ at = null, crash = false } = {}) {
    exiting = true; if (exitFrom == null) exitFrom = Number.isFinite(at) ? at : now(); if (timer) { clearTimeout(timer); timer = null; }
    if (crash && crashAt == null) crashAt = now();
    armKeeper(crash ? 'crash' : 'stop');
    if (!exitBegan) { exitBegan = true; const fns = [...exitBeginFns]; exitBeginFns.clear(); for (const fn of fns) runExitBegin(fn); }   // r13320 (1)
  }
  /** the SIGNAL came (the shutdown's hand-over settle may still run): the stop's grace runs from now — the writer keeps
   *  writing as before until beginExit */
  function noteSignal({ at = null } = {}) { const t = Number.isFinite(at) ? at : now(); if (stopAt == null) stopAt = t; if (exitFrom == null) exitFrom = t; armKeeper('stop'); }
  // THE EXIT KEEPER (round 6, E2 + E3): a thread that is NOT the main thread — src/store-exit-keeper.js — started at the
  // SERVER'S BOOT by name (bootKeeper() below; no other process has one), so nothing is read from the install or the data
  // directory when it is needed. ONE clock: a STOP asked ⇒ it SPEAKS at the grace less its slack and ends nothing (a crash
  // after it changes only the words); a CRASH with no stop asked ⇒ it is the manager: one full grace from the crash, then
  // the line and SIGKILL. This thread publishes its word on the stores into the shared text at each step of the exit.
  // I[0] armed · I[1] the text's bytes · I[2] the kind (1 stop · 2 crash) · I[3] a wake cell; F[0] the deadline · F[1] the
  // clock's start (the stop or the crash) · F[2] the grace · F[3] a crash's time after a stop (NaN: none); T the text
  let KS = null, KI = null, KF = null, keeperT = null;
  function startKeeper() {
    if (keeperT || stopped) return !!keeperT;
    try {
      if (!KS) { KS = new SharedArrayBuffer(64 + 4096); KI = new Int32Array(KS, 0, 4); KF = new Float64Array(KS, 16, 4); KF[3] = NaN; }
      const { Worker } = require('worker_threads'), FS = require('fs');   // the real fs (a suite's write spy is for the stores)
      // round 6's amend (item 5): the keeper's code and store-pace's are read HERE, now — the boot — and the thread starts from
      // their TEXT (eval): it reads nothing of the install, so a crash in its first moments finds it able to act when it runs
      const code = FS.readFileSync(keeperPath || path.join(__dirname, 'store-exit-keeper.js'), 'utf8'), paceSource = FS.readFileSync(path.join(__dirname, 'store-pace.js'), 'utf8');
      keeperT = new Worker(code, { eval: true, workerData: { sab: KS, paceSource, source: graceIn || exitBudgetMs ? 'stated to this writer' : GRACE.source } });
      keeperT.unref(); keeperT.on('error', () => { keeperT = null; });
    } catch { keeperT = null; }
    return !!keeperT;
  }
  const bump = () => { Atomics.store(KI, 3, Atomics.load(KI, 3) + 1); Atomics.notify(KI, 3); };   // this thread is the cell's one writer (never Atomics.add: the inbox census reads it as a filing)
  /** arm the keeper: 'stop' (it speaks at the grace less its slack) or 'crash' (it ends the exit one grace after the crash
   *  — only when no stop was asked; after a stop a crash changes the words alone) */
  function armKeeper(kind) {
    if (!KS || stopped) return;
    const armed = Atomics.load(KI, 0) === 1;
    if (kind === 'crash' && armed && KI[2] === 1) { if (!Number.isFinite(KF[3])) { KF[3] = crashAt; publishExit(); bump(); } return; }   // a crash after a stop: the words only
    if (armed) { publishExit(); return; }   // armed: a second signal, a stop after a crash — the deadline stands
    const crash = kind === 'crash', from = crash ? crashAt : (stopAt != null ? stopAt : exitFrom != null ? exitFrom : now());
    KF[1] = from; KF[2] = graceMs;
    KF[0] = from + (crash ? P.keeperCrashMs(graceMs) : P.keeperStopAtMs(graceMs));   // the writer's clock is the keeper's (process.hrtime)
    KI[2] = crash ? 2 : 1; publishExit(); Atomics.store(KI, 0, 1); bump();
  }
  /** 主开发 r13296 (2): EVERY made-again store the exit leaves — owed (dirty), a job already MADE and parked on a lane, or (`sidelined`)
   *  one set aside in flight on a stalled thread: the next start makes each again; none is ever «lost» */
  function madeAgainLeft({ sidelined = true } = {}) {
    const files = new Set();
    for (const s of stores.values()) if (s.rederived && s.dirty) files.add(s.file);
    for (const l of LANES) {
      for (const j of l.parked) if (j.s && j.s.rederived) files.add(j.s.file);
      if (sidelined) for (const x of (l.sidelined || [])) { const s0 = x.inflight && !x.inflight.unlink ? stores.get(x.inflight.name) : null; if (s0 && s0.rederived) files.add(s0.file); }
    }
    return [...files].map((f) => stores.get(f).name);
  }
  /** the writer's word on its stores, for the keeper's line: written during the exit / still owed / left for the next start / in flight */
  function publishExit() {
    if (!KS) return;
    try {
      const owed = [...stores.values()].filter((s) => ((s.dirty && s.produce) || LANES.some((l) => l.parked.some((j) => j.s === s))) && !s.rederived).map((s) => s.name);   // r13296 (2): a made-again store is LEFT, said apart
      const fly = [...LANES.filter((l) => l.inflight && !l.inflight.unlink).map((l) => l.inflight), ...LANES.flatMap((l) => (l.sidelined || []).map((x) => x.inflight).filter((f) => f && !f.unlink))].map((f) => (stores.get(f.name) || {}).name || 'a write');   // r8169: a sidelined write in flight is named too
      const text = P.exitSummary({ written: exitWritten, owed, madeAgain: madeAgainLeft({ sidelined: false }), inflight: fly.length ? fly.join(' + ') : null });   // a sidelined job is named in flight
      KI[1] = new TextEncoder().encodeInto(text.length > 1500 ? text.slice(0, 1500) + '…' : text, new Uint8Array(KS, 64)).written;
    } catch { }
  }
  /** the time the exit started (for a caller that keeps its own parts' times) */
  const exitStartedAt = () => exitFrom;
  let exitR0 = null; const exitBegun = new Set();   // the files whose write the exit itself began, both passes
  /** the shutdown ends: every dirty store written — as long as it takes (E1) — and ONE line names what was written (and a
   *  store whose write FAILED or whose bytes could not be made: nothing else is ever left) */
  function exitFlush({ only = null, debtMs = null } = {}) {
    exiting = true; if (timer) { clearTimeout(timer); timer = null; }
    if (exitFrom == null) exitFrom = now();
    // `only: 'rank0'` — the stores that cannot be re-derived (a person's act, a binding), BEFORE the shutdown's unmoved
    // stores; then (no `only`) everything else, once
    const rank0 = only === 'rank0';
    if (!rank0) exited = true;
    // 主开发 r13213: a store MADE AGAIN (rederived) is in neither pass — a stop never owes a start's housekeeping ahead of a person's
    // last act, nor spends the manager's grace on it after them: it is left owed, named in the exit's one line, and its file keeps its
    // previous whole bytes (tmp and rename) until the next start writes the difference
    const r = flushSync(null, { deadline: Infinity, only: rank0 ? (s) => s.rank === 0 && !s.rederived : (s) => !s.rederived, waitedBy: 'the exit' });
    if (!rank0) {
      // THE ANSWERS GO OUT BEFORE THE PROCESS LEAVES (lane lg-store-writes, the U4/U5 cure): the caller ends the process in
      // this same synchronous run — every waiter still here is answered NOW on durable()'s synchronous road: true when its
      // version reached the disk, false when it did not (its write failed, or it changed again past the last pass)
      // B-574d FEATURE TWO at the exit: AFTER this last pass — a removal whose stores landed runs on the thread now (settled through the
      // cells, in this same synchronous run); one whose stores did not land never runs, its answer says so
      const removalDeadline = now() + syncBound;   // r10348 (5): ONE deadline for every removal of this exit together
      for (const r of removals.slice()) { if (r.done) continue; if (!r.posted && r.after.some((f) => pending(f))) { settleRemoval(r, { removed: false, why: 'its stores did not land at the exit' }); continue; } exitRemoval(r, removalDeadline); }
      exitAnswered = true;
      for (const s of stores.values()) if (s.waiters.length) { const ws = s.waiters; s.waiters = []; for (const w of ws) { try { w.resolve(w.version <= s.writtenVersion); } catch { } } }
      // the steps riding a landing (afterLanding): a version on disk ran its step inside settle; one still owed NEVER runs — its
      // reply says not landed, the old record is what the next start reads
      for (const s of stores.values()) if (s.afterLanded && s.afterLanded.length) { const xs = s.afterLanded; s.afterLanded = []; for (const x of xs) { try { x.end(); } catch { } } }
    }
    const from = crashAt != null ? crashAt : exitFrom;   // the crash road says its time from the crash (a crash after a stop too)
    r.fromStartMs = now() - from; r.debtMs = debtMs; r.part = rank0 ? 'rank0' : 'rest';
    publishExit();
    if (rank0) { exitR0 = r; return r; }
    // ONE line for the whole exit: what cannot be re-derived first (before the unmoved stores), then the rest
    const leftNames = new Set(r.left.map((x) => x.file || x.name));   // a store left twice is named once (the later reason)
    const madeAgain = madeAgainLeft();   // r13213: owed, left for the next start — r13296 (2): a made job parked on a lane or set aside on a stalled thread too
    const all = { written: [...(exitR0 ? exitR0.written : []), ...r.written], left: [...(exitR0 ? exitR0.left.filter((x) => !r.written.includes(x.name) && !leftNames.has(x.file || x.name) && !(x.sidelined && !pending(x.file))) : []), ...r.left], ms: r.fromStartMs, debtMs, rank0: exitR0 ? exitR0.written.length : 0, crash: crashAt != null, madeAgain };
    if (all.left.length || all.ms >= 250 || all.written.length || all.madeAgain.length) say(P.exitLine(all));
    r.all = all;
    return r;
  }
  /** a store's FILE is going away (its owner unlinks it next): its pending write is dropped — NEVER a wait on the loop and
   *  never a stopped queue (round 2, law E ii): a write of it in flight is let land, then the file it renamed is unlinked
   *  again on the writer's thread (an unlink is never undone by a rename landing after it) */
  function forget(file) {
    const s = stores.get(file);
    if (!s) return;
    s.dirty = false; s.dirtySince = null; s.produce = null; s.urgent = false;
    if (s.waiters.length) { const ws = s.waiters; s.waiters = []; for (const w of ws) { try { w.resolve(true); } catch { } } }   // the file is gone by its owner's word
    runLanded(s, true);   // …and so are the steps riding it (afterLanding): the record they waited for is its owner's removal
    if (holder(file)) { s.forgotten = true; return; }
    stores.delete(file);
  }
  /** the bytes this writer still OWES `file` — its newest state, made now by its store's producer (lane lg-store-writes, the moved2
   *  cure 2: a load right after another owner's write that is still held reads THESE, never the older file); null when nothing
   *  is owed or the bytes are not a whole text (an append) */
  function owed(file) {
    const s = stores.get(file);
    if (!s || !s.produce || (!s.dirty && s.writtenVersion >= s.version)) return null;
    // 主开发 r6051 (1) — r6005's law AT THE DOOR: a producer that keeps memory (what it is writing, a count) is run by the writer's own
    // job alone; owed() answers null for it (its caller reads the file; the change stays owed and lands by itself), said once
    if (s.memory) { if (!s.memorySaid) { s.memorySaid = true; say(`[store-write] owed() asked of ${storeWordOf(s)}, whose producer keeps memory — not run (its file is read; the change it owes lands by itself)`); } return null; }
    try {
      const b = s.produce();
      if (typeof b === 'string') return b;
      if (Buffer.isBuffer(b)) return b.toString('utf8');
      if (Array.isArray(b) && b.every((x) => typeof x === 'string' || Buffer.isBuffer(x))) return b.map((x) => (typeof x === 'string' ? x : x.toString('utf8'))).join('');
      return null;
    } catch { return null; }
  }
  const pending = (file) => { const s = stores.get(file), f = inflightOf(file); return !!(s && (s.dirty || (f && !f.unlink) || LANES.some((l) => l.parked.some((j) => j.s.file === file)))); };
  function stats() {
    const t = now();
    return [...stores.values()].map((s) => ({ name: s.name, writes: s.writes, bytes: s.bytes, bytesWritten: s.bytesWritten, lastMs: Math.round(s.lastMs), maxMs: Math.round(s.maxMs), slow: s.slow,
      failures: s.failures, dirty: s.dirty, inflight: !!holder(s.file), file: s.file, oldestAgeMs: s.dirty ? Math.round(t - s.dirtySince) : 0,
      version: s.version,   // the store's change count (dirty() bumps it): a caller tells «changed since» by it (the boot's migrations)
      // round 3: maxAgeMs is MEASURED (the oldest change's age when a write of it landed, or the one still owed now) —
      // never the designed bound; the bound the queue keeps is store-pace.js's, in writes
      gapMs: Math.max(P.minGapMs(s.bytes, pace), Math.round(P.ownTimeMs(s.lastMs, pace))), maxAgeMs: Math.round(Math.max(s.ageMaxMs || 0, s.dirty ? t - s.dirtySince : 0)), urgent: !!s.urgent,
      later: !!s.later, lane: s.lane || null, appends: !!s.appends, rank: s.rank, rederived: !!s.rederived }));   // r13213: its rank and whether it is made again · r5897: the order's own facts of a store (a «later» answer, the lane it is the store of, an append in this life) — the slow-storage series reads them
  }
  const modeOf = (l) => (l.mainOnly ? 'main' : l.worker ? 'thread' : 'idle');
  const mode = () => modeOf(LW);   // the whole-write lane's (every store's but the appends)
  const modes = () => ({ whole: modeOf(LW), append: modeOf(LA), answer: modeOf(LS) });
  function stop() { stopped = true; if (timer) clearTimeout(timer); timer = null; if (takenTimer) clearTimeout(takenTimer); takenTimer = null; if (pressT) clearTimeout(pressT); pressT = null; for (const l of LANES) { const w = l.worker; l.worker = null; l.feed = null; try { w && w.terminate(); } catch { } for (const x of (l.sidelined || [])) { try { x.worker.removeAllListeners(); x.worker.terminate(); } catch { } } l.sidelined = []; } const k = keeperT; keeperT = null; try { k && k.terminate(); } catch { } }
  /** suites: a handed buffer's bytes checked at its piece (byRef's promise) — a buffer written into fails its write (EBYREF) */
  const verifyByRefOn = (on = true) => { verify = !!on; };
  if (keeperOn) startKeeper();   // a suite's own writer may ask for one; the server's is started by bootKeeper() at its boot
  const waits = () => ({ timedOut: waitsTimedOut });
  /** (row B-9a24 R9's follow F1, 主开发 r4551) the lane that writes `file` still holds the very job a synchronous flush already gave up
   *  on at its bound: a caller that would wait on it again asks first and refuses at once (its next try after the job settles) */
  // laneHeld is LANE-WIDE (r5209, a should): another store's job held on the same lane refuses this file's landing at once too
  const laneHeld = (file) => { const s = stores.get(file); const l = s && s.onS ? LS : s && s.lane === 'A' ? LA : LW; return !!(l && l.inflight && l.heldBy && l.heldBy === l.inflight); };   // round 6's amend: waits that ended by their poll, not the write's end
  /** 主开发 r18896: A DOOR THAT WOULD WAIT IN PLACE ASKS FIRST — for how long the longest write out now has had no answer, on any queue or set aside
   *  (0: none is out). A data drive that hangs holds them all, whichever queue the door's own file takes. Nothing is waited for. `under`: of what lies
   *  in that folder alone (a file in a storage's own folder, the mail's sync point there, says nothing of the data drive) */
  const longestOutMs = (under = null) => Math.max(0, ...LANES.flatMap((l) => [l, ...(l.sidelined || [])]).filter((c) => c.S && c.inflight && Atomics.load(c.S, 1) < c.posted && (!under || path.resolve(c.inflight.name).startsWith(path.resolve(under) + path.sep))).map((c) => now() - c.inflight.startedAt));
  return { LATER, notTaken, onNotTaken, onDrive, landedRead, noteRead, onFolder, foldersRefused, folderFact, dirty, removeAfter, durable, whenDurable, onExitBegin, afterLanding, owed, whyNotDurable, flushSync, flushDeadline, laneHeld, longestOutMs, noteSignal, beginExit, exitFlush, exitStartedAt, startKeeper, forget, pending, stats, waits, mode, modes, verifyByRef: verifyByRefOn, stop, graceMs, durableMs, _now: now };   // durableMs: the bound a durable() waits by default (B-0248: the desktops' doors and points read it)
}

/** THE process's writer (one thread, one queue for every store) */
let shared = null;
function storeWriter() {
  if (!shared) {
    let record = null; try { const TS = require('./timed-sync.js'); record = (name, ms) => (TS.enabled() ? TS.record(name, ms) : false); } catch { }   // store-timing's own switch
    shared = create({ record });   // round 6 (E3 c): no keeper here — a script or a suite that writes the stores has none
    try { require('./store-reads.js').listen((file) => shared.noteRead(file)); } catch { }   // B-574d: every store's first read, its folder read then
  }
  return shared;
}
/** THE SERVER'S BOOT starts the exit keeper BY NAME (round 6, E3 a — server.js; the only caller): the process's writer is
 *  made now if no store has written yet, its keeper thread loaded from the install while the install answers, idle until
 *  the exit arms it. A stated grace that was not used is SAID here, once. → the writer */
function bootKeeper({ log = console } = {}) {
  const w = storeWriter();
  w.startKeeper();
  if (GRACE.refused) { try { log.warn?.(`[store-write] ${GRACE.refused}`); } catch { } }
  return w;
}
/** AN HTTP ANSWER MADE WHILE THE HUB STOPS GOES OUT UNENCODED (the U4/U5 cure's own read): the hub's compression() middleware
 *  gzips a body of 1 KB or more through an ASYNCHRONOUS zlib stream — process.exit, in the exit flush's own run, comes first
 *  and the answer is lost; `Cache-Control: no-transform` makes compression() pass it through as written. A no-op before the
 *  stop's signal (and for a process without the shared writer). Every route answering on durable()'s road calls it. */
function identityAtExit(res) {
  try { if (shared && shared.exitStartedAt() != null && res && !res.headersSent && typeof res.setHeader === 'function') res.setHeader('Cache-Control', 'no-transform'); } catch { }
}

/** WHOSE WAIT IT IS (row B-574d (c)): what a door whose answer waits for its landing hands to the writer. A page's press ends with the drive's silence; an agent's request keeps the whole bound, for its
 *  command waits as long and has words for it, and an early «not yet» would only have it ask again */
function pageWait(res) { const q = res && res.req; return { press: !!q && !String(q.originalUrl || q.url || '').startsWith('/api/agent/') }; }

/** THE LAW for a module handed its writer by its caller (a suite's stand-in may be one): the writer's afterLanding; a writer
 *  without it (a stand-in that writes in place) or none runs the step now, answered as landed. → the same promise */
function ride(W, file, step, opts = {}) {
  if (W && typeof W.afterLanding === 'function') return W.afterLanding(file, step, opts);
  let v, error = null; try { v = step(); } catch (e) { error = e; }
  if (opts.answer) { try { opts.answer(true, v); } catch { } }
  return Promise.resolve({ landed: true, value: v, ...(error ? { error } : {}) });
}

module.exports = { create, storeWriter, bootKeeper, partsOf, byRef, identityAtExit, pageWait, ride, GRACE, SLOW_MS, RESTARTS_MAX, LATER, PIECE_BYTES };
