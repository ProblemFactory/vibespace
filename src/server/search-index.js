'use strict';
// THE SEARCH INDEX OWNER (lane global-search, .221) — ORCH. Starts the index
// worker lazily (src/search-index-worker.js: node:sqlite + every transcript
// parse on ITS thread), feeds it from three doors and answers the routes:
//   (1) THE BACKFILL — every conversation the sessions sweep (+ the remote
//       copies the hub already holds in data/remote-jsonl, never a fetch) knows,
//       one at a time, idle-paced (never in the first 60 s after boot, paused
//       while the loop lags), resumable by the worker's cursors;
//   (2) LIVE — session-stdout's feedLive (the ONE gate every stdout consumer —
//       stream-json, codex-events, acp-events — feeds the normalizer through)
//       calls noteLive(session); the session's new complete cards are appended
//       in PORTIONS, one a loop turn and one at the worker, for all conversations
//       (a conversation's first walk asks first which of them stand there);
//   (3) ARTIFACTS — the artifact registry's one writer (noteOp) and noteEdit
//       call noteArtifact(); the file is (re)read in the worker.
// A CLEARED GROUP MESSAGE IS NOT FOUND (B-b291): the groups engine's clear
// calls noteCleared(group) and the worker rewrites that group's rows; a
// starting worker is handed every group's cleared copies FIRST (the source the
// channels wiring sets: card keys + witnesses, in the worker's memory only),
// so every row is judged at its write — the live door, the backfill, a rebuild.
// Total-cost rules: a query never reads a transcript (the index answers whole);
// a backfill never blocks the loop (worker + yields); the index never lives on
// data/ or on a network mount (refused by name). HARNESS-NEUTRAL: no harness
// is named here — a conversation is {sid, backend, cwd, host} and the worker
// reads it through that backend's descriptor.
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { Worker } = require('worker_threads');
const { trackWorker } = require('../worker-memory.js');
const { exitWithout } = require('./exit-hook.js'); // THE re-raise past a join bound (lane usage-fold-worker-exit-hook)
const M = require('../search-model.js');
const PACK = require('../copy-pack.js'); // row B-333c: a paired machine's copy that nobody opens lies packed
const { takenBack } = require('../card-search-text.js'); // PURE: a card that its program took out of the list
const AN = require('../assistant-note.js'); // PURE (B-19bd): the person-row verdict a live row carries into the index

const REASON = Object.freeze({ OFF: 'not-started', STARTING: 'starting', NO_SQLITE: 'no-node-sqlite', LOCKED: 'locked-by-another-server', WRITE_FAILED: 'write-failed',
  EXITED: 'worker-exited', CLOSED: 'closed', UNDER_DATA: 'index-under-data', NOT_LOCAL: 'not-local-disk' });
const NETWORK_FS = new Set([0x6969 /* nfs */, 0xff534d42 /* cifs */, 0xfe534d42 /* smb2 */, 0x65735546 /* fuse */, 0x517b /* smb */, 0x564c /* ncp */]);
// ONE TURN OF THE LIVE DOOR (row B-de10, 主开发 r18051): the cards it looks at, its milliseconds, the characters it hands over (a hand-over is a copy on this
// thread, and one message may be long). The first bound met ends the portion; one card is always taken
const PORTION = Object.freeze({ cards: 1000, ms: 10, chars: 512 * 1024 });
const MOVES_MAX = 256;
const TYPED_STEPS_A_WALK = 1000;   // row B-8685 (主开发 r11257 V4): the one-time pass's steps a backfill walk at most (TYPED_STEP rowids each: a table of 20 000 000 rows)
const MOVE_TRIES = 5;   // 主开发 r11151 T3: a conversation's row moves refused this many flushes in a row are left to the backfill, said   // E7 step four unit A (S1): a conversation's row moves held for the next flush (card-lines' KEYS_MAX a landing)
const LIVE_TRIES = 5, OWED_BACKFILL_MAX = 4096, OWED_IDS_MAX = 4096;   // B-8ab4 F2 (主开发 r12547 / r12549): a cursor's live batches refused this many times in a row are KEPT for the backfill

/** The index's directory: LOCAL disk, one per data/ REAL path (the usage index's rule). */
function indexDirFor(dataDir, homeDir = os.homedir()) {
  let real; try { real = fs.realpathSync(dataDir); } catch { real = path.resolve(dataDir); }
  const hash = crypto.createHash('sha256').update(real).digest('hex').slice(0, 16);
  return { dir: path.join(homeDir, '.vibespace', 'db', hash), real };
}

/** null = the directory may hold the index; else the refusal's NAME. */
function localDiskVerdict(dir, dataReal, { statfs = fs.statfsSync } = {}) {
  const parentOf = (d) => { let p = d; while (p && !fs.existsSync(p)) { const up = path.dirname(p); if (up === p) break; p = up; } try { return fs.realpathSync(p); } catch { return p; } };
  const real = parentOf(dir);
  const inside = (a, b) => a === b || a.startsWith(b.endsWith(path.sep) ? b : b + path.sep);
  if (dataReal && (inside(path.resolve(dir), dataReal) || inside(real, dataReal))) return REASON.UNDER_DATA;
  try { const st = statfs(real); if (NETWORK_FS.has(Number(st.type) >>> 0)) return REASON.NOT_LOCAL; } catch { }
  return null;
}

function create({ dataDir, homeDir = os.homedir(), workerFile = path.join(__dirname, '..', 'search-index-worker.js'), buffersDir = null,
  listConversations = async () => [], keptOf = (c, why) => require('./search-kept.js').keptOf(c, why), copies = null, activeSessions = () => new Map(), log = console, heapMb = 1536, idleExitMs = 10 * 60 * 1000,
  bootDelayMs = 60 * 1000, backfillEveryMs = 30 * 60 * 1000, clearedRetryMs = 60 * 1000, liveDebounceMs = 1500, livePortion = PORTION, turnClock = () => performance.now(), closeBoundMs = 2000, searchWaitMs = 15000, exitHook = true, statfs, now = () => Date.now(),
  clearedCopies = (gid, o) => (clearedSource ? clearedSource(gid, o) : {}), clearedCopiesAll = () => (clearedSourceAll ? clearedSourceAll() : null),
  retryTimer = (fn, ms) => { const t = setTimeout(fn, ms); t.unref?.(); return t; } } = {}) {
  let worker = null, dir = null, dataReal = null, st = 'off', reason = REASON.OFF, code = null, ready = null;
  let seq = 1, idleTimer = null, lastCallAt = 0, backfillTimer = null, walking = null;
  const calls = new Map();
  const ctl = new Int32Array(new SharedArrayBuffer(8));
  const counts = { appended: 0, liveQueued: 0, artifacts: 0, walked: 0, failed: 0 };
  /** a heal's answer: the person's own doubles, and what another wrote, each by its name (主开发 r16561) */
  const countHealed = (r) => { const sent = (r && r.sent) || 0; counts.typedHealed = (counts.typedHealed || 0) + ((r && r.healed) || 0) - sent; counts.sentHealed = (counts.sentHealed || 0) + sent; };
  const progress = { done: 0, total: 0, running: false, startedAt: 0, finishedAt: 0, rows: 0, bytes: 0, ms: 0 };
  const names = new Map(); // `${host}|${sid}` → {name, backend, cwd} from the last listing
  let movesSaidAt = 0, typedSwept = false, liveSaidAt = 0, unmadeSaidAt = 0;
  // B-8ab4 F2: the live conversations whose refused cards are KEPT for the backfill («host|sid»): its next walk reads each as not live
  // (the transcript whole, the typed rows kept), and lets the key go when a read of it parsed (bounded: OWED_BACKFILL_MAX, the oldest let go)
  const owedBackfill = new Map();   // r12725 t1: «host|sid» → the kept card ids (OWED_IDS_MAX at most a conversation), handed back to the live door after the read
  // R5/R6 (the cure's reader): «a build has finished since this index was (re)created» — from the worker's meta at open
  // (never after a rebuild from scratch), set when a walk ends, unset by a rebuild; a window says «Indexing…» until it is
  let lastBuildAt = null, scheduledAt = 0, clearedRetries = 0, buildGen = 0; // buildGen: a Rebuild bumps it — a walk it overtook builds nothing (cure 2)

  const setState = (s, r = null, extra = {}) => { st = s; reason = r; code = extra.code || null; };
  const onMessage = (m) => {
    if (m && m.ev === 'memory') return; // the memory census's answer (askMemory takes it)
    if (m && m.ev === 'state') {
      if (m.state === 'ready') {
        ready = m; lastBuildAt = m.rebuilt ? null : (m.lastBuild || lastBuildAt || null);
        // an index rebuilt from scratch past the boot's own delay (a corrupt file, a lost folder) is walked again soon
        if (m.rebuilt && scheduledAt && now() - scheduledAt >= bootDelayMs && !walking) { const t = setTimeout(() => backfill({ reason: 'rebuilt' }).catch(() => { }), 2000); t.unref?.(); }
        setState('ready'); log.log?.(`[search-index] ready: ${m.rows} messages, ${m.artifacts} files, ${m.bytes} bytes (${dir})${m.rebuilt ? ' — rebuilt: ' + m.rebuilt : ''}`); }
      else if (m.state === 'disabled') { setState('disabled', m.reason, { code: m.code }); log.log?.(`[search-index] off — ${m.reason}${m.code ? ' (' + m.code + ')' : ''}${m.detail ? ': ' + m.detail : ''}`); }
      return;
    }
    const c = calls.get(m && m.id);
    if (!c) return;
    calls.delete(m.id);
    if (m.ok) c.resolve(m.result);
    else c.reject(Object.assign(new Error(m.error?.message || 'search index error'), { status: 503, reason: m.error?.reason || 'error', code: m.error?.code }));
  };
  function onExit() {
    if (closeSync() !== 'timed-out') return;
    exitWithout(`[search-index] the index worker did not close within ${closeBoundMs} ms — exiting without it`, log);
  }
  function armIdle() {
    lastCallAt = now();
    if (idleTimer || !idleExitMs) return;
    const tick = () => {
      idleTimer = null;
      if (!worker) return;
      if (calls.size || walking || now() - lastCallAt < idleExitMs) { idleTimer = setTimeout(tick, Math.max(1000, idleExitMs - (now() - lastCallAt))); idleTimer.unref?.(); return; }
      log.log?.(`[search-index] idle ${Math.round(idleExitMs / 60000)} min — the worker exits (it starts again on the next need)`);
      close().catch(() => { });
    };
    idleTimer = setTimeout(tick, idleExitMs); idleTimer.unref?.();
  }

  /** Start the worker (once per need) — refuses data/ and network mounts by name. */
  function start() {
    if (worker || st === 'closed') return api;
    const where = indexDirFor(dataDir, homeDir);
    dir = where.dir; dataReal = where.real;
    const refuse = localDiskVerdict(dir, dataReal, statfs ? { statfs } : {});
    if (refuse) { if (reason !== refuse) log.log?.(`[search-index] off — ${refuse}: ${dir} (the index lives on local disk, never beside data/)`); setState('disabled', refuse); return api; }
    setState('starting', REASON.STARTING);
    try {
      worker = new Worker(workerFile, { workerData: { dbDir: dir, dataReal, buffersDir, ctl: ctl.buffer }, ...(heapMb > 0 ? { resourceLimits: { maxOldGenerationSizeMb: heapMb, maxYoungGenerationSizeMb: 32 } } : {}) });
    } catch (e) { worker = null; setState('disabled', REASON.EXITED, { code: e.code }); return api; }
    Atomics.store(ctl, 0, 0); Atomics.store(ctl, 1, 0);
    trackWorker('search-index', worker); // the memory census (src/worker-memory.js)
    worker.unref();
    worker.on('message', onMessage);
    worker.on('error', (e) => { log.error?.('[search-index] worker error:', e && e.message); });
    worker.on('exit', () => {
      worker = null;
      for (const [id, c] of calls) { calls.delete(id); c.reject(Object.assign(new Error('search index worker exited'), { status: 503, reason: REASON.EXITED })); }
      if (st !== 'closed' && st !== 'idle') setState(st === 'disabled' ? 'disabled' : 'off', st === 'disabled' ? reason : REASON.EXITED, { code });
    });
    if (exitHook) process.on('exit', onExit);
    armIdle();
    // B-b291: the FIRST op of every worker (one FIFO): what no row may hold — before any row is written. With an async
    // source (the hub's) that is the groups engine's cache, never a log read on this loop; the whole set follows
    // (read off the loop) and a search waits for it (clearedReady).
    partialGroups.clear();   // 2c's cure (r6878): a starting worker is handed every group's set — the partial ones named by its own answer
    const all = (() => { try { return clearedCopiesAll(); } catch { return null; } })();
    if (all && typeof all.then === 'function') {
      // B-4543: this worker's OWN chain — ten tries of its own, and until its whole set lands a search says a cleared word may be found
      const mine = worker; clearedRetries = 0; clearedPartial = true;
      call('setCleared', { groups: copiesOf(null, { cachedOnly: true }), whole: false }).catch(() => { });
      clearedReady = all.then((r) => (worker === mine ? handOver(r, mine) : null), (e) => { log.warn?.(`[search-index] the cleared group messages were not read: ${e && e.message}`); if (worker !== mine) return null; retryCleared(mine); return call('addCleared', { groups: copiesOf(null, { cachedOnly: true }), whole: false }); }).catch(() => { }); // a failed read never falls back to the loop's synchronous reads (the readers' should)
    } else { call('setCleared', { groups: copiesOf(null), whole: true }).catch(() => { }); clearedReady = null; clearedPartial = false; }
    return api;
  }
  let clearedReady = null, clearedPartial = false;   // B-4543: the worker holds less than the whole cleared set — a search answer says so
  // row B-5ab4 unit 2c's cure (主开发 r6878): groups a clear's notice handed AS PARTIAL (the groups engine could not read their set whole
  // yet) — a search answer says a cleared word may be found until each one's whole set lands (the refill's own notice)
  const partialGroups = new Set();
  /** The async set handed over: `whole` only when every group was read (a group whose log could not be read is asked again). */
  const handOver = (r, mine) => { const groups = (r && r.groups) || {}, partial = (r && Array.isArray(r.partial)) ? r.partial : []; if (partial.length) retryCleared(mine); else clearedRetries = 0; clearedPartial = partial.length > 0; return call('addCleared', { groups, whole: !partial.length }).catch((e) => { if (worker === mine) clearedPartial = true; throw e; }); }; // a whole set gives a later partial its ten tries again (cure 2); a delivery the live worker refused is said
  /** B-4543: ONLY A FAILED READ SPENDS A TRY, and a chain belongs to ITS worker. A delivery lost to an exiting worker spends
   *  nothing — the next worker's first op hands the whole set over — and a timer born under one worker never runs a chain
   *  on the next (two chains on one counter). Spent tries: a search answer keeps saying a cleared word may be found. */
  function retryCleared(mine) {
    if (clearedRetries >= 10) { log.warn?.('[search-index] the cleared group messages are still partial after 10 tries — a search answer says so; the next worker start asks again'); return; }
    clearedRetries++;
    retryTimer(() => { if (!worker || worker !== mine) return; Promise.resolve().then(() => clearedCopiesAll()).then((r) => (r && worker === mine ? handOver(r, mine) : null), () => (worker === mine ? retryCleared(mine) : null)).catch(() => { }); }, clearedRetryMs);
  }
  const CLEARED_WAIT_MS = 5000;
  const copiesOf = (gid, o) => { try { return clearedCopies(gid, o) || {}; } catch (e) { log.warn?.(`[search-index] the cleared group messages were not read: ${e && e.message}`); return {}; } };
  /** A group message was cleared: its group's rows are judged again. No worker now ⇒ the next one is handed the whole set. */
  function noteCleared(gid) {
    if (!worker || !gid) return;
    const groups = copiesOf(String(gid)), g = groups[String(gid)];
    if (g && g.partial) partialGroups.add(String(gid)); else partialGroups.delete(String(gid));   // 2c's cure (r6878): handed as partial, said so
    call('addCleared', { groups }).catch(() => { });
  }

  function call(op, payload, { timeoutMs = 0 } = {}) {
    if (!worker && st !== 'closed' && st !== 'disabled') start();
    return new Promise((resolve, reject) => {
      if (!worker) return reject(Object.assign(new Error(`search index unavailable: ${reason}`), { status: 503, reason }));
      const id = seq++;
      const c = { op, resolve, reject };
      // the worker does what it is asked in the order it was asked: the oldest call it has not answered is what it is at. Where that is the reading of a
      // conversation (a long one, or one whose compressed files are unpacked first), the one who searched is told so, by its reason (主开发 r16186). A call
      // whose time is out stays in the list until the worker answers it: the worker is still at it, or still will be
      if (timeoutMs > 0) { const t = setTimeout(() => {
        if (!calls.has(id)) return;
        const reading = calls.values().next().value.op === 'indexConversation';
        reject(Object.assign(new Error(reading ? 'the search index is reading a long conversation: try again in a moment' : 'the search index did not answer in time'), { status: 503, reason: reading ? 'reading' : 'unresponsive' }));
      }, timeoutMs); t.unref?.(); }
      calls.set(id, c);
      armIdle();
      worker.postMessage({ id, op, payload });
    });
  }

  // ── (2) LIVE ──
  const liveTimers = new Map();
  const sidOf = (s) => (s && (s.backendSessionId || s.claudeSessionId)) || null;
  // B-437e unit 1 B2: a later file of this conversation its harness knows of (no disk read), else null — the index's worker finds files by itself and keeps what it found
  const presentFileOf = (c) => { try { const st = require('../harnesses').get(c.backend).store; return st && typeof st.presentFile === 'function' ? st.presentFile(c.sid) : null; } catch { return null; } };
  const whoWrote = (m) => { const v = AN.personRow(m); return v.person ? null : v.why; };
  /** THE ONE BUILDER of a card's row (the walk's and the re-key fallback's, 主开发 r11151 T7) */
  const rowOf = (m, body) => ({ mid: m.id, ts: m.ts, role: m.role, content: [{ type: 'text', text: body }], ...(m.peerGroup ? { peerGroup: { id: m.peerGroup.id } } : m.originKind === 'peer-message' ? { peerCard: true } : {}), ...(m.role === 'user' ? { who: whoWrote(m) } : {}), ...(m.ownNotice === true ? { alone: true } : {}), ...(m.rewound ? { struck: true } : {}) });   // alone: no record of the file is this card's (src/notice-ring.js, its first law)
  /** a card id's record part (`<prefix>:<record part>`), as the index keeps it */
  const nameOf = (id) => { const s = String(id || ''), i = s.indexOf(':'); return i < 0 ? '' : s.slice(i + 1); };
  /** row B-8685: the hash ids a live conversation's cards still hold (a typed message the CLI has not written yet), and, each with its moment, the names of its cards of no record that say what was said to the agent (主开发 r16354) — never healed away. The list's last 4096 of both kinds TOGETHER: one before them is taken for a card that stands no more (r16533) */
  const typedHeld = (mm) => { const out = []; for (const m of (mm && mm.messages) || []) { let id = String((m && m.id) || ''); if (!'hsnx'.includes(id.charAt(id.indexOf(':') + 1))) continue; const name = nameOf(id); if (M.bareMid(name)) { if (m.role !== 'user') continue; id += M.heldName(name, m.ts).slice(name.length); } else if (!name.startsWith('h:')) continue; out.push(id); } return out.slice(-4096); };
  /** Called by session-stdout's feedLive gate for every live record: the
   *  session's NEW complete cards go to the index ~1.5 s later. Never throws. A conversation being walked is not begun a second time: its
   *  walk reads the list as it stands and meets what came, and what came behind its last portion has the next one, 1.5 s after its end */
  function noteLive(session) {
    try {
      const running = walks.get(session);
      if (running) { running.noted = true; return; }
      if (!session || !session._normalizer || liveTimers.has(session)) return;
      const t = setTimeout(() => { liveTimers.delete(session); flushLive(session); }, liveDebounceMs);
      t.unref?.();
      liveTimers.set(session, t);
    } catch { }
  }
  /** how far down its list a live conversation's cards were handed to the index: a position (every one before it went, or is owed by its own road). Infinity: no index runs, and nothing waits for it. Asked by whoever
   *  lets the oldest cards of a list go (src/server/history-trim.js): one that leaves before it was handed over is met by no later walk. 0 while a walk of several portions runs, or one that asks what the index has (`strayed`): the list is looked through at its end for a card no portion met, and none leaves before that */
  function sentTo(session) {
    if (st === 'disabled' || st === 'closed') return Infinity;
    const cur = session && session._searchIx;
    return cur && cur.mm === session._normalizer && cur.epoch === (session._normEpoch || 0) && !cur.strayed ? cur.from : 0;
  }
  // THE WALKS (row B-de10, 主开发 r18051). The first flush behind a start walked a conversation's whole list in one turn of this loop, and
  // past the queue's bound its batch was refused and walked again, five times. Now a walk goes in PORTIONS (PORTION's three bounds), one a turn, and ONE PORTION AT THE WORKER for all
  // conversations together: they stand in line, and go to its end for their next one. ONE WALK A CONVERSATION, on its cursor (session._searchIx). A walk that is broken off leaves a
  // cursor that passes no card nobody took: `from` never goes past the lowest open card met, nor past the place the walk has reached
  const walks = new Map();   // session → its walk { noted (something came meanwhile), cur, on, at (a position), low, lowId (the lowest open card's place and name), open (their ids), aside, asideWas, owedAside, took (what this portion hands over: `out`, `outCards`, and `rest`, the cards it asks for while no answer came), over, broken }
  let portionOut = false;
  const posOf = (mm, i) => (typeof mm.posOf === 'function' ? mm.posOf(i) : i), idxOf = (mm, p) => (typeof mm.idxOf === 'function' ? mm.idxOf(p) : p);
  /** the history was laid anew (another normalizer, another epoch): the cursor is of the one before */
  const stale = (session, cur) => cur.mm !== session._normalizer || cur.epoch !== (session._normEpoch || 0);
  function flushLive(session) {
    if (walks.has(session)) { walks.get(session).noted = true; return; }
    walks.set(session, { noted: false, cur: null });
    nextPortion();
  }
  function nextPortion() {
    if (portionOut || !walks.size) return;
    const [session, w] = walks.entries().next().value;
    portionOut = true;
    let rows = null;
    try { rows = portionOf(session, w); } catch { threw(session, w); }
    const behind = () => {
      if (w.over) endWalk(session, w);
      if (walks.delete(session)) walks.set(session, w);   // behind the others for its next one
      setImmediate(() => { portionOut = false; nextPortion(); });
    };
    if (rows) rows.then(behind, () => { threw(session, w); behind(); }); else behind();
  }
  /** a portion that threw: its walk is broken off, and what it had taken was handed to nobody: owed, as a refused one's is */
  function threw(session, w) {
    w.over = w.broken = true; counts.liveQueued = 0;
    const { out = [], outCards = [], rest = [] } = w.took || {};
    if (!out.length && !rest.length) return;
    counts.liveRefused = (counts.liveRefused || 0) + out.length + rest.length;
    try { oweLive(session, w.cur, out, outCards); } catch { }
  }
  /** ONE PORTION: what one turn takes. → the worker's answer to its rows, or null where it had none; `w.over`: the list and what is kept beside it are at their end */
  function portionOf(session, w) {
    const mm = session._normalizer, sid = sidOf(session), host = session.host || '';
    w.took = null;
    if (!mm || !sid || st === 'disabled' || st === 'closed') { w.over = w.broken = true; return null; }
    // a history that is being laid anew (src/normalizers.js rebuildHistory: an empty list, filled a slice at a time) has no end yet and does not know the cards an owed move names:
    // the walk is let go and asked again, till the list is whole. Its cursor stays the one before, with all it owes
    if (session._rebuildQueue) { w.over = w.broken = w.noted = true; return null; }
    let cur = session._searchIx;
    // row B-8685 (主开发 r11211): a NEW cursor (this hub's first flush of the conversation, or a history rebuilt) heals the typed
    // messages' hash rows its record rows double — once, behind the walk's last portion (endWalk)
    if (!cur || stale(session, cur)) {
      // 主开发 r11151 T1 (a): a cursor replaced (a rebuild of the conversation's history) CARRIES the moves it still owes, and their fallback
      // r11211 W1: a carried move is kept only where the NEW normalizer holds its new id and not its old one (a rebuild that mints the
      // hash id again would else get the reverse double)
      const fits = (x) => !!(x && mm.messageIndex && mm.messageIndex.has(x.to) && !mm.messageIndex.has(x.from));
      const owed = cur ? { moves: (cur.moves || []).filter(fits), redo: (cur.redo || []).filter(fits), tries: cur.tries || 0 } : null;
      const left = ((cur && cur.again) || []).map((c) => c.id).filter((id) => !(mm.messageIndex && mm.messageIndex.has(id)));   // their rows are dropped already, and the new list does not hold them: the backfill's
      if (left.length) { keepFor(host + '|' + sid, left); counts.liveKept = (counts.liveKept || 0) + left.length; }
      if (cur && cur.walking) { keepFor(host + '|' + sid, []); counts.walksCut = (counts.walksCut || 0) + 1; }   // its walk was not over: what it had not reached may be on no list any more (one laid anew shorter), and a live conversation's file is read again only where it is kept for that (主开发 r18074)
      cur = session._searchIx = { epoch: session._normEpoch || 0, mm, from: 0, asks: true, sent: new Set(), walked: new Set(), heal: true, ...(owed && (owed.moves.length || owed.redo.length) ? owed : {}) };
    }
    if (w.cur !== cur) {   // the walk begins: the conversation's, or, between two portions, that of a history laid anew
      Object.assign(w, { cur, on: false, at: cur.from, low: Infinity, open: new Set(), aside: mm.olderDues ? cur.aside || 0 : 0, owedAside: Infinity });   // (row B-8656: a chat that was cleared has none kept, and what it keeps later counts from one again)
      // the open card the cursor stood at has slipped from its place (cards above it went): the look at this walk's end finds it
      const first = (mm.messages || [])[idxOf(mm, cur.from)]; if (cur.heldBy && !(first && first.id === cur.heldBy)) cur.strayed = true;
      cur.walking = true;   // …till a walk of it comes to its end (endWalk)
      cur.flushes = (cur.flushes || 0) + 1;   // r11211 W3: the ceiling's own count
      // E7 step four unit A (S1): a move that failed falls to «drop the row and send the card again» HERE, at the next walk; its cards wait on the cursor for a portion that has room
      if (cur.redo && cur.redo.length) (cur.again || (cur.again = [])).push(...resendOf(session, cur, sid));
    }
    if (mm.messageIndex) M.forgetLeft(cur, mm._headCut || 0, (id) => mm.messageIndex.has(id));   // the oldest cards left the list (a floor)
    if (cur.moves && cur.moves.length) moveRows(session, cur, sid);   // …and each portion's moves go to the worker before its new rows (one FIFO: a move lands before a later append)
    const out = [], outCards = [], asks = [], own = [], t0 = turnClock();
    let chars = 0, looked = 0;
    const full = () => looked >= livePortion.cards || chars >= livePortion.chars || turnClock() - t0 >= livePortion.ms;
    w.took = { out, outCards, rest: asks }; w.asideWas = w.aside;
    const put = (m) => { if (m.beforeClear === true) return false;   // (row B-8656: a word said before the clear is the conversation's before; its own file is read for it. None is asked for either, below: this one's index has no row of it, and the answer would send it)
      const n = putRow(m, out, outCards); chars += n; return n > 0; };
    while (cur.again && cur.again.length && !(looked && full())) {   // S1: a card whose row's move failed, sent again under its present id (once, whatever the walk says)
      const m = cur.again.shift(); looked++;
      if (mm.messageIndex && !mm.messageIndex.has(m.id)) { keepFor(host + '|' + sid, [m.id]); counts.liveKept = (counts.liveKept || 0) + 1; continue; }   // it left the list while it waited: no card the list does not hold is sent, and its words are the backfill's
      if (!cur.sent.has(m.id) && M.isFinal(m) && put(m)) cur.sent.add(m.id);   // the walk's own rule (B-54e3): an ended card, however it ended
    }
    let ended = false;
    if (!(looked && full())) {
      // the walk is PURE (search-model liveWalk): the cursor never passes the afloat block — cards inserted above a
      // person's unread message are indexed live (lane midturn-order r2 m6)
      // E8 cut (i) (主开发 r14499): the cursor is a POSITION in the epoch (the cards trimmed from the head count), read here as a list index
      const msgs = mm.messages || [], before = looked;
      const walk = M.liveWalk(msgs, Math.max(0, Math.min(idxOf(mm, w.at), msgs.length)), cur.sent, Array.isArray(mm._afloat) ? mm._afloat.length : 0, cur.walked,
        { on: w.on, full: (n) => { looked = before + n; return full(); }, take: (m) => { if (cur.asks && m.beforeClear !== true && mayStand(m)) asks.push(m); else put(m); cur.sent.add(m.id); } });
      for (const id of walk.passed) cur.walked.add(id);   // r4 m13: what a walk passed, sent or not (what becomes of a refused portion's: oweLive)
      for (const i of walk.open) { w.open.add(msgs[i].id); if (posOf(mm, i) < w.low) { w.low = posOf(mm, i); w.lowId = msgs[i].id; } }
      looked = before + walk.passed.length + walk.open.length;
      w.at = posOf(mm, walk.at); w.on = true;
      cur.from = Math.min(posOf(mm, walk.from), w.low);
      cur.heldBy = cur.from === w.low ? w.lowId : null;
      ended = walk.at >= msgs.length;
    }
    // 主开发 r16001: what the older pages lay is no card of the list, and still this conversation's words: sent once the load is whole, then the ones that joined or changed since
    // (主开发 r16333), in the order they did. Their rows are taken out first: the index keeps the row it has of a card's id, and a kept card may say something new under its own (a group's
    // message cleared). Never a notice's: its number counts from one again with each start of the hub, and the row that has it may be another's (r16354: set aside at the write)
    const dues = ended && mm.olderDues ? [...mm.olderDues.values()].filter((d) => d.rev > w.aside).sort((a, b) => a.rev - b.rev) : [];
    for (const due of dues) {
      if (looked && full()) { ended = false; break; }
      looked++; w.aside = due.rev;
      try { for (const { card } of require('../normalizers.js').drawDues(mm, [due], session.backend || undefined)) if (put(card)) own.push(card.id); } catch { unmade(); }   // it is passed (`aside`, above): the ones behind it have their turn
    }
    cur.aside = Math.min(w.aside, w.owedAside);
    w.over = ended;
    if (!ended || asks.length) cur.strayed = true;   // (a card that is asked for is not handed over yet)
    counts.portions = (counts.portions || 0) + 1;
    if (!out.length && !asks.length) return null;
    const mids = own.filter((id) => !M.bareMid(nameOf(id)));
    if (mids.length) call('dropMessages', { sid, host, mids }).catch(() => owedAside(w, cur));
    const rows = out.length ? sendRows(session, cur, sid, host, out, outCards, asks.length > 0) : null;   // …and written again in this one turn: nothing stands between the two in the worker's line, a question neither
    return asks.length ? sendLacking(session, w, cur, sid, host, rows) : rows;
  }
  /** a card made ready for the worker, laid behind the others → its characters; 0: it has no words, or none could be made of it. B-b291: the group a card is of (a peer card that names none: peerCard); B-19bd: who wrote it, judged on the whole card */
  function putRow(m, out, outCards) {
    let body = '', row = null;
    try { body = M.textOf(m); row = body ? rowOf(m, body) : null; } catch { unmade(); }
    if (!row) return 0;
    outCards.push(m); out.push(row);
    return body.length;
  }
  /** rows to the worker → its answer; refused, they are owed. `beside` a question: that they were taken says nothing of the cards asked for, so the refusals in a row are counted on till those had their answer (sendLacking) */
  function sendRows(session, cur, sid, host, out, outCards, beside = false) {
    counts.liveQueued = out.length;
    return call('appendMessages', { sid, host, backend: session.backend || null, msgs: out })
      .then((r) => { counts.appended += (r && r.rows) || 0; if (!beside) liveCur(session, cur).liveRefusals = 0; }, () => { counts.liveRefused = (counts.liveRefused || 0) + out.length; oweLive(session, cur, out, outCards); })
      .finally(() => { counts.liveQueued = 0; });
  }
  // WHAT THE INDEX HAS ALREADY IS NOT HANDED OVER AGAIN (row B-07ae, 主开发 r18074). A cursor is new behind each start of the hub, and its first walk handed the words of every card of every open conversation to the worker, which
  // passes over a card whose row it has. Now that walk asks first, a portion at a time, by the names alone (the worker's `missingOf`), and makes the words of the missing ones. A row that stands stays as it is, as it always did.
  /** may a row that stands under this card's name be this card's? Not where the list made the name (it counts anew with each list), nor for a notice of the hub's own: its row is told so each time (`alone`). A card of
   *  another role than these two never has a row (M.textOf), and is not worth the question */
  const mayStand = (m) => m.ownNotice !== true && (m.role === 'user' || m.role === 'assistant') && !M.bareMid(nameOf(m.id));
  /** A PORTION THAT ASKS (`w.took.rest`: the cards asked for; `rows`: the answer to what goes in any case, or null): the missing ones' words, ONE TURN'S SHARE of them. What is over is taken out of the cursor's books
   *  and the walk goes back to the first of it, so the next portion, behind the other conversations', asks for it again by its names. No answer: all of them are missing. Rows refused, and the walk broken off: they are owed
   *  with the cards asked for (oweLive) */
  async function sendLacking(session, w, cur, sid, host, rows) {
    const asks = w.took.rest, mm = cur.mm, out = [], outCards = [];
    const [named] = await Promise.all([call('missingOf', { sid, host, mids: asks.map((m) => m.id) }).then((r) => (r && Array.isArray(r.missing) ? r.missing : null), () => null), rows]);
    if (w.broken) return;
    const lacks = named && new Set(named);   // places among the cards asked for: one that is named twice is one card
    let left = lacks ? asks.filter((m, k) => lacks.has(k)) : asks;
    w.took = { out, outCards, rest: left }; w.asideWas = w.aside;   // the older pages' cards of this portion were taken: a refusal behind them is not theirs
    counts.stood = (counts.stood || 0) + asks.length - left.length;
    const gone = mm.messageIndex ? left.filter((m) => !mm.messageIndex.has(m.id)).map((m) => m.id) : [];   // they left the list while they were asked for: as with a card that is sent again (portionOf)
    if (gone.length) { keepFor(host + '|' + sid, gone); counts.liveKept = (counts.liveKept || 0) + gone.length; left = left.filter((m) => mm.messageIndex.has(m.id)); }
    const t0 = turnClock();
    let chars = 0, made = 0;
    while (made < left.length && !(made && (chars >= livePortion.chars || turnClock() - t0 >= livePortion.ms))) chars += putRow(left[made++], out, outCards);
    const over = new Set(left.slice(made).map((m) => m.id));
    for (const id of over) { cur.sent.delete(id); cur.walked.delete(id); }
    if (over.size) { w.at = firstOf(mm, over, w.at); cur.from = Math.min(cur.from, w.at); w.over = false; }
    w.took = { out, outCards };
    if (out.length) await sendRows(session, cur, sid, host, out, outCards);
    else if (lacks || rows) liveCur(session, cur).liveRefusals = 0;   // nothing was missing: that share waits no more, and its refusals are no later one's
  }
  /** CARDS THAT STAND ABOVE A LIST AND WERE NEVER IN IT (主开发 r18345; src/server/short-load.js): no walk of this hub meets them. Most have a row from before the start. Asked by their names, a share at a time (`ids`: of cards
   *  that had words); one that is missing keeps the conversation for the backfill, which reads its file again, as far up as a whole load does. → true: these all stand, or none was to be asked for; false: ask no further (it is kept now, or there was no answer:
   *  the next start asks again) */
  function askAbove(session, ids) {
    const sid = sidOf(session), host = (session && session.host) || '', mids = ids.filter((id) => !M.bareMid(nameOf(id)));
    if (!sid || st === 'disabled' || st === 'closed') return Promise.resolve(false);
    if (!mids.length) return Promise.resolve(true);
    return call('missingOf', { sid, host, mids }).then((r) => {
      const gone = r && Array.isArray(r.missing) ? r.missing.map((k) => mids[k]) : null;
      if (gone && gone.length) { keepFor(host + '|' + sid, gone); counts.aboveKept = (counts.aboveKept || 0) + 1; }
      return !!gone && !gone.length;
    }, () => false);
  }
  /** …and where nothing can name them: the conversation is kept unasked */
  function keepAbove(session) {
    const sid = sidOf(session); if (!sid || st === 'disabled' || st === 'closed') return;
    keepFor(((session && session.host) || '') + '|' + sid, []); counts.aboveKept = (counts.aboveKept || 0) + 1;
  }
  /** the place of the first card of these names that a list holds below a place; none: that place */
  const firstOf = (mm, ids, below) => { const list = mm.messages || []; for (let i = 0; i < list.length && posOf(mm, i) < below; i++) if (list[i] && ids.has(list[i].id)) return posOf(mm, i); return below; };
  /** A CARD THE INDEX COULD MAKE NO WORDS OF (its drawing threw, or its text): passed, so that it holds back no card behind it, and said in one line a minute, by the count alone */
  function unmade() {
    counts.unmade = (counts.unmade || 0) + 1;
    if (now() - unmadeSaidAt > 60000) { unmadeSaidAt = now(); log.warn?.(`[search-index] ${counts.unmade} message(s) could not be made ready for the index so far: passed, and not found by a search while their conversation is live`); }
  }
  /** a refused portion's own dues are owed: the next walk sends them again, and no later portion of this one says otherwise */
  const owedAside = (w, cur) => { if (w.aside > w.asideWas) w.owedAside = Math.min(w.owedAside, w.asideWas); cur.aside = Math.min(cur.aside, w.owedAside); };
  /** A WALK AT ITS END. A history laid anew meanwhile is walked at once. Behind more than one portion the list is looked through once more, by ids alone (M.unmetAt: a card that no portion
   *  met), and the walk goes on there. Then, once, the heal of the typed rows (row B-8685): behind the last portion's answer and the moves noted since. A walk broken off heals nothing: the next one does */
  function endWalk(session, w) {
    try {
      const cur = w.cur, mm = session._normalizer;
      if (!w.broken && cur && mm) {
        if (stale(session, cur)) { w.over = false; return; }
        const at = cur.strayed ? M.unmetAt(mm.messages || [], cur.walked, w.open) : -1;
        if (at >= 0) { w.at = posOf(mm, at); w.over = false; return; }
        cur.strayed = cur.walking = cur.asks = false;
        if (cur.heal === true) {
          // a card that took its record's name while the last portion was at the worker: its row moves BEFORE the heal, in this one turn. The held names say the new one alone, and the row under the old one, its
          // words said before in the same conversation, would go for a double; the move behind it would find none, and answer well (主开发 r18074)
          if (cur.moves && cur.moves.length) moveRows(session, cur, sidOf(session));
          cur.heal = false; call('healTypedRows', { sid: sidOf(session), host: session.host || '', keep: typedHeld(mm) }).then(countHealed, () => { cur.heal = true; });
        }
      }
    } catch { }
    walks.delete(session);
    if (w.noted) noteLive(session);
  }

  // ── (3) ARTIFACTS ──
  /** E7 STEP FOUR UNIT A (主开发 r11038 S1 / r11060 (a)): A RE-KEY MOVES THE KEPT ROW. The hub's re-key (src/server/card-lines.js) hands
   *  its moves here; the next flush asks the worker to move each row (rekeyMessages: the index's own write, off the loop). A move that
   *  is dropped or fails is NOT SILENT: it falls to «drop the row and send the card again» at the next flush (one is asked at once).
   *  THE LAW: a hit never names an id no card holds for longer than one flush. Never throws. */
  function noteRekeys(session, rekeys) {
    try {
      const cur = session && session._searchIx;
      if (!cur || cur.mm !== session._normalizer || !Array.isArray(rekeys)) return;
      const moves = cur.moves || (cur.moves = []);
      for (const r of rekeys) if (r && typeof r.from === 'string' && typeof r.to === 'string' && r.from !== r.to) moves.push({ from: r.from, to: r.to });
      if (moves.length > MOVES_MAX) { counts.movesDropped = (counts.movesDropped || 0) + moves.length - MOVES_MAX; (cur.redo || (cur.redo = [])).push(...moves.splice(0, moves.length - MOVES_MAX)); }
      if (moves.length) noteLive(session);
    } catch { }
  }
  function moveRows(session, cur, sid) {
    const moves = cur.moves, flush = cur.flushes; cur.moves = [];
    counts.moveCallMax = Math.max(counts.moveCallMax || 0, moves.length);   // E8 (a) (主开发 r12230): the largest one call has carried (2 × MOVES_MAX at most: resendOf)
    call('rekeyMessages', { sid, host: session.host || '', moves })
      .then((r) => { liveCur(session, cur).tries = 0; counts.rowsMoved = (counts.rowsMoved || 0) + ((r && r.moved) || 0) + ((r && r.dropped) || 0); },
        () => { counts.moveFailed = (counts.moveFailed || 0) + moves.length; owe(session, cur, moves, flush); });
  }
  /** r11211 W2: a refusal that comes back after the cursor was replaced is owed to the LIVE cursor (the one the session holds now), never
   *  to the one the call's closure captured */
  const liveCur = (session, cur) => { const live = session && session._searchIx; return live && live.mm === session._normalizer ? live : cur; };
  /** 主开发 r11151 T3: THE FAILURE LOOP's CEILING — a worker that keeps refusing (a full disk) is asked again at the next flushes, MOVE_TRIES
   *  times in a row at most; past them THOSE moves are let go, said in ONE journal line (at most one a minute): the old row stays while the
   *  conversation is live; it goes at the next backfill read after the conversation ends, or at a new cursor's heal (a restart of the hub,
   *  a rebuild of the history), wherever the record's row stands with the same words (row B-8685; 主开发 r11372) */
  function owe(session, was, moves, flush = null) {
    const cur = liveCur(session, was);
    if (cur !== was) moves = moves.filter((x) => cur.mm && cur.mm.messageIndex && cur.mm.messageIndex.has(x.to) && !cur.mm.messageIndex.has(x.from));   // W1's rule for a move that crossed the replacement
    if (!moves.length) return;
    // r11211 W3: the ceiling counts FLUSHES — two refusals of one flush (its move and its fallback) count once
    if (flush == null || cur.failedFlush !== flush) { cur.tries = (cur.tries || 0) + 1; cur.failedFlush = flush; }
    if (cur.tries > MOVE_TRIES) {
      // past the ceiling only THESE refused moves are let go — moves queued since, never tried, stay owed
      counts.movesLeft = (counts.movesLeft || 0) + moves.length; cur.tries = 0;
      if (now() - movesSaidAt > 60000) { movesSaidAt = now(); log.warn?.(`[search-index] a re-key's row could not be moved ${MOVE_TRIES} times in a row — ${counts.movesLeft} row move(s) let go — the old row stays while the conversation is live (a hit may name a hash key no card holds until then); it goes at the next backfill read after the conversation ends, or at a new cursor's heal, wherever the record's row stands with the same words — conversation ${sidOf(session) || 'unknown'}, row ${moves[0].from}${moves.length > 1 ? ` and ${moves.length - 1} more` : ''}`); }   // E8 (a) (主开发 r12226 (1)): by their ids, never a title or a word of the message
      return;
    }
    (cur.redo || (cur.redo = [])).push(...moves);
    noteLive(session);
  }
  /** a refused batch: a card re-keyed since its row was captured is sent again under its new key at the next flush (the fallback's road) */
  function againIfRekeyed(session, cur, out, outCards) {
    const moved = [];
    for (let k = 0; k < outCards.length; k++) if (out[k] && outCards[k] && outCards[k].id !== out[k].mid) moved.push({ from: out[k].mid, to: outCards[k].id });
    if (moved.length) owe(session, cur, moved, cur.flushes);
  }
  /** B-8ab4 F2 (主开发 r12547 / r12549 / r12725): A SEARCH-INDEX ROW THAT CANNOT BE SENT AGAIN IS NEVER DROPPED — at the live door too. A
   *  PORTION the worker refused (it ended with calls queued: its heap bound under a long backfill, an idle close)
   *  was walked and marked «sent» at its making; its cards, and no others (主开发 r18051), are OWED: out of «sent» (S1: under the id each card holds now; a card re-keyed
   *  since is owed under its new key, againIfRekeyed) AND out of «walked», and the cursor's start pulled back to the first of them as the
   *  list holds them now — the walk is broken off there, and the next one sends them again (this owing asks it). FIVE such walks again in a row (a
   *  success resets the count: LIVE_TRIES); at the SIXTH refusal the cards stay walked, the conversation is KEPT for the backfill with
   *  their ids (keepFor), and the walk goes on behind them. t2: a refused card the list no longer holds (it left the list; a cursor replaced since by a rebuilt list without
   *  it) is met by no walk — kept for the backfill too. Said in ONE journal line at most a minute (counts only) */
  function oweLive(session, cur, out, outCards) {
    const w = walks.get(session), rest = (w && w.cur === cur && w.took && w.took.rest) || [];   // …with the cards its portion asks for beside it, unless the walk goes on with them
    for (const m of out) cur.sent.delete(m.mid);
    if (w && w.cur === cur) owedAside(w, cur);   // the older pages' own cards may have been among them
    for (const c of outCards) cur.sent.delete(c.id);   // S1: the card's id AS IT IS NOW (a re-key may have moved `sent` since the capture)
    againIfRekeyed(session, cur, out, outCards);
    const key = (session.host || '') + '|' + sidOf(session);
    const index = session._normalizer && session._normalizer.messageIndex;   // r12758 (a): the list's OWN index of ids (MessageWindow keeps it with the list) — never a set of the whole list built at every refusal
    const dues = session._normalizer && session._normalizer.olderDues;   // a card kept for the older pages is in no list, and is sent again by `aside`: not one that left. By the CARD's id: a notice's due goes by its store's
    const aside = new Set(dues && dues.size ? [...dues.values()].map((d) => d.id) : []);
    const gone = index && typeof index.has === 'function' ? outCards.map((c) => c.id).filter((id) => !index.has(id) && !aside.has(id)) : [];   // t2: cards that left the list — no walk meets them
    if (stale(session, cur)) { if (gone.length) keepFor(key, gone); return; }   // a history laid anew since: its own walk passes every card its list holds
    cur.liveRefusals = (cur.liveRefusals || 0) + 1;
    if (cur.liveRefusals > LIVE_TRIES) {
      cur.liveRefusals = 0;
      const kept = w && w.broken ? [...outCards, ...rest] : outCards;
      keepFor(key, kept.map((c) => c.id));
      counts.liveKept = (counts.liveKept || 0) + kept.length;
    } else {
      if (w) w.over = w.broken = true;
      const ids = new Set(outCards.map((c) => c.id));
      for (const m of out) { ids.add(m.mid); cur.walked.delete(m.mid); }
      for (const c of outCards) cur.walked.delete(c.id);
      for (const c of rest) { ids.add(c.id); cur.sent.delete(c.id); cur.walked.delete(c.id); if (index && !index.has(c.id)) gone.push(c.id); }
      cur.from = firstOf(session._normalizer, ids, cur.from);   // E8 cut (i): a position
      if (gone.length) keepFor(key, gone);
      noteLive(session);
    }
    if (now() - liveSaidAt > 60000) { liveSaidAt = now(); log.warn?.(`[search-index] a live batch was refused — ${counts.liveRefused || 0} message(s) owed so far: walked again at the next flush; ${counts.liveKept || 0} kept for the backfill at the sixth refusal in a row`); }
  }
  /** r12725 t1: a conversation KEPT for the backfill, with the card ids it owes (bounded: OWED_IDS_MAX a conversation, OWED_BACKFILL_MAX
   *  conversations, the oldest let go — then its rows wait for the conversation to stop). r12758 (b): at worst 4096 by 4096 = 16 777 216
   *  ids held; a conversation's ids past its bound are NOT kept (their rows wait for its stop, as at the release) */
  function keepFor(key, ids) {
    const set = owedBackfill.get(key) || new Set();
    for (const id of ids) { if (set.size >= OWED_IDS_MAX) break; if (id) set.add(id); }
    owedBackfill.delete(key); owedBackfill.set(key, set);
    while (owedBackfill.size > OWED_BACKFILL_MAX) owedBackfill.delete(owedBackfill.keys().next().value);
  }
  /** r12725 t1: AFTER THE BACKFILL's READ of a kept conversation the kept cards are HANDED BACK TO THE LIVE DOOR (bounded by the kept ids):
   *  out of its cursor's «walked» (and «sent»), the start pulled back to the first the list holds, a flush asked — so a card the transcript
   *  did not hold yet at that read is sent again by the door; one the read did hold is ONE row still (the index inserts once a record key).
   *  A conversation no longer live: its read was of the whole stopped transcript — nothing to hand back */
  function handBack(session, ids) {   // r12758 (c): a throw reaches the walk, which keeps the mark (the next walk hands back again)
    const cur = session && session._searchIx;
    if (!cur || cur.mm !== session._normalizer || !ids || !ids.size) return;
    for (const id of ids) { cur.walked.delete(id); cur.sent.delete(id); }
    cur.from = firstOf(cur.mm, ids, cur.from);   // E8 cut (i): the cursor a position
    counts.liveHandedBack = (counts.liveHandedBack || 0) + ids.size;
    noteLive(session);
  }
  /** a failed move's fallback — E8 (a) (主开发 r11935 / r12226): A ROW THAT CANNOT BE SENT AGAIN IS NEVER DROPPED. A card the conversation
   *  holds: its row dropped by its old id, the card sent again by this flush under its present id. A card it no longer holds (not resident
   *  — the window may let cards leave memory): its row stays, and its MOVE is owed again — the worker renames a row by its mid, a move needs
   *  no card's words — asked at this very flush, under the ceiling (MOVE_TRIES); past it the row stays under its old id (owe's one line) */
  function resendOf(session, cur, sid) {
    const redo = cur.redo.splice(0, MOVES_MAX), mm = session._normalizer, cards = [], sent = [], kept = [], flush = cur.flushes;
    for (const x of redo) { const c = mm.messageIndex && mm.messageIndex.get(x.to); if (c) { cur.sent.delete(c.id); cards.push(c); sent.push(x); } else kept.push(x); }
    // 主开发 r12230: HOW MANY MOVES ONE CALL CARRIES — the kept moves join the moves queued for this flush, which noteRekeys keeps at
    // MOVES_MAX at most (its overflow goes to the fallback first), and this fallback takes MOVES_MAX at most: ONE call to the worker carries
    // 2 × MOVES_MAX moves at most (512). A refused call of that size comes back through owe's one ceiling like any other: its rows are
    // never dropped (no card to send again), past the ceiling they stand under their old ids, said in owe's one line
    if (kept.length) (cur.moves || (cur.moves = [])).push(...kept);
    if (sent.length) {
      call('dropMessages', { sid, host: session.host || '', mids: sent.map((x) => x.from) })
        .then((r) => { liveCur(session, cur).tries = 0; counts.rowsDropped = (counts.rowsDropped || 0) + ((r && r.dropped) || 0); }, () => owe(session, cur, sent, flush));
    }
    return cards;
  }
  function noteArtifact({ sessionId = null, host = '', path: p } = {}) {
    try {
      if (typeof p !== 'string' || !p.startsWith('/') || st === 'disabled' || st === 'closed') return;
      counts.artifacts++;
      call('indexArtifact', { sessionId, host: host || '', path: p }).catch(() => { });
    } catch { }
  }

  // ── (1) THE BACKFILL ──
  const lagMs = () => new Promise((r) => { const t0 = performance.now(); setImmediate(() => r(performance.now() - t0)); });
  const sleep = (ms) => new Promise((r) => { const t = setTimeout(r, ms); t.unref?.(); });
  // r11257 V2: the live conversations as they stand NOW («host|sid»), read by each step of the one-time pass
  const liveKeys = () => { const out = []; try { for (const s of activeSessions().values()) { const sid = sidOf(s); if (sid) out.push((s.host || '') + '|' + sid); } } catch { } return out; };
  /** ONE WHOSE WORDS ITS PROGRAM GIVES TO NOBODY HERE (`why`: what the worker said of it): read from what VibeSpace keeps of it, from where the last reading of that very record ended; a record that stands as it did costs its making and one look. `over()`: this walk is none any more, or a window runs it: its own
   *  list goes to the index, and what was laid meanwhile stands → { read: all of it is in the index } | { no: why not now } | null: nobody has anything of it */
  const KEPT_FOR = new Set(['no-reader', 'no-transcript', 'serve-backed', 'failed-before', 'cannot-unpack']);
  async function walkKept(c, why, over) {
    const k = await keptOf(c, why); if (!k || k.no) return k; if (k.same) return { read: true }; let read = false;
    try { const r = await readKept(k, { sid: c.sid, host: c.host || '', backend: c.backend }, over); read = !!r.read; return r; } finally { await k.done?.(read); }
  }
  async function readKept(k, of, over) {
    const was = await call('keptState', of);
    let p = await k.page(was.done ? 0 : was.from); if (!p) return { no: 'moved' }; if (p.mark === was.mark && was.done) return { read: true }; if (p.mark !== was.mark && was.from && !was.done) p = await k.page(0);
    for (const { mark } = p || {}; p; ) {
      if (over()) return { no: 'over' }; if (p.mark !== mark) return { no: 'moved' };   // (it went on, or was made anew, while it was read: the next walk reads what it is then)
      const msgs = []; for (const m of p.cards) { const body = M.textOf(m); if (body) msgs.push(rowOf(m, body)); }
      const r = await call('indexKept', { ...of, mark, next: p.next, msgs }); progress.rows += (r && r.rows) || 0; counts.keptRows = (counts.keptRows || 0) + ((r && r.rows) || 0);
      if (p.next === null) { counts.kept = (counts.kept || 0) + 1; return { read: true }; } await sleep(0); p = await k.page(p.next);
    }
    return { no: 'moved' };
  }
  // WHAT IS SEARCHED BY NOTHING, AND WHY (row B-333c): as the last walk that ended left it, in the order of the list. Nobody is told of one while the first walk since the hub began is still at it: what it has not come to is not read YET (`left`)
  const UNREAD_SAID = 500; let unread = null, left = null;
  /** …what the worker said of a conversation (`r`) and what came of its record (`k`) → a word for the window, or null: it is searched, it had nothing to say, or the next walk asks again */
  function whyNot(c, r, k) {
    if (!r || r.parsed || (k && k.read) || !['too-large', ...KEPT_FOR].includes(r.skipped)) return null;
    if (c.host) return r.skipped === 'no-transcript' ? 'device' : r.skipped === 'too-large' ? 'too-large' : 'unreadable';
    const no = k && k.no; if (r.skipped === 'too-large' || no === 'too-large') return 'too-large'; if (no === 'storage') return 'storage'; if (['over', 'moved', 'owed', 'rests', 'stopped', 'dropped'].includes(no)) return null;
    if (no === 'none') return require('./conversation-record.js').keepsOf(c.backend) ? 'program' : null;   // (it was made in the program itself, and VibeSpace never opened it)
    if (!no && r.skipped !== 'failed-before' && r.skipped !== 'cannot-unpack') return null;   // (neither its program nor VibeSpace has a word of it: there is nothing to search)
    return 'unreadable';
  }
  async function backfill({ reason: why = 'tick' } = {}) {
    if (walking) return walking;
    walking = (async () => {
      const t0 = now(), gen = buildGen;
      Object.assign(progress, { running: true, startedAt: t0, done: 0, total: 0, rows: 0, bytes: 0 });
      let list = [];
      try { list = (await listConversations()) || []; } catch (e) { log.warn?.(`[search-index] backfill: the conversation list failed: ${e.message}`); }
      // B-8ab4 F2's one line (主开发 r12547): the live conversations are read AT EACH conversation, never once at the walk's start — a
      // conversation resumed during a long walk is live when its step comes (its typed rows kept, its cursor not walked as a stopped one's)
      const liveNow = (key) => { try { for (const s of activeSessions().values()) { const sid = sidOf(s); if (sid && (s.host || '') + '|' + sid === key) return s; } } catch { } return null; };
      progress.total = list.length; const not = new Map(); if (!unread) left = list.length;
      if (copies) await copies.soon(list);   // (row B-333c: those that their program clears away soon, before anything else is read: src/server/idle-copies.js. The window says how many are left meanwhile)
      for (const c of list) {
        if (st === 'closed' || st === 'disabled' || gen !== buildGen) break;   // cure 3: a walk a Rebuild overtook stops (the fresh walk reads everything again)
        const key = (c.host || '') + '|' + c.sid;
        names.set(key, { name: c.name || null, backend: c.backend, cwd: c.cwd || '' });
        let r = null, k = null;
        try {
          // B-8ab4 F2: a live conversation whose refused cards were KEPT for the backfill (oweLive) is read as not live, once — its transcript
          // whole — and its typed rows kept as a live one's. 主开发 r12758 THE LAW: A PARSED READ TAKES THE MARK ONLY IF IT IS THE READ THE MARK
          // ASKED FOR (owed when the read was sent: `owed` is taken before the await) — then the kept cards are handed back to the live door
          // and the mark goes after the hand-back (kept again if it throws); a mark set WHILE another read flew (a sixth refusal in those
          // seconds) stays for the next walk; a conversation not live at the send and not live now lets it go (that read was its whole
          // stopped transcript)
          const ls = liveNow(key), owed = !!ls && owedBackfill.has(key);
          const present = c.host ? null : presentFileOf(c);
          if (c.packed) { r = await call('indexConversation', { sid: c.sid, host: c.host, backend: c.backend, packed: c.packed }); if (r.skipped === 'packed') { r = null; await PACK.ready(c.packed.file).catch(() => { }); } }   // (row B-333c: what it says is in the index by then; where it is not, it is laid out to be read)
          if (!r) r = await call('indexConversation', { sid: c.sid, host: c.host || '', backend: c.backend, cwd: c.cwd || '', ...(present ? { present } : {}), live: !!ls && !owed, sent: require('./sent-record.js').rowsFor(c.sid) || null, ...(ls ? { keepTyped: typedHeld(ls._normalizer) } : {}) });   // B-9a2e: the conversation's own record, as data
          if (r && r.parsed) {
            const lsNow = liveNow(key);
            if (owed) { const kept = owedBackfill.get(key); try { if (kept && lsNow) handBack(lsNow, kept); owedBackfill.delete(key); } catch { } }   // r12725 t1 + r12758 (c)
            else if (!ls && !lsNow) owedBackfill.delete(key);
          }
          if (r && r.parsed) { counts.walked++; progress.rows += r.rows || 0; progress.bytes += r.bytes || 0; }
          else if (r && KEPT_FOR.has(r.skipped) && !ls) {   // (`isGone`: deleted while a portion was fetched, not one word of it is written behind that)
            k = await walkKept(c, r.skipped, () => st === 'closed' || st === 'disabled' || gen !== buildGen || !!liveNow(key) || require('./deleted-list.js').isGone(c.sid, c.backend)); if (k && k.read) owedBackfill.delete(key);
          }
        } catch (e) { counts.failed++; r = { skipped: 'failed-before' }; k = null; if (e.reason === REASON.EXITED) { await sleep(1000); } }
        { const w = liveNow(key) ? null : whyNot(c, r, k); if (w) not.set(key, { sid: c.sid, host: c.host || '', backend: c.backend, name: c.name || null, cwd: c.cwd || '', why: w, ...(r.had ? { part: true } : {}), ...(w === 'program' ? { program: require('../harnesses').get(c.backend).label || c.backend } : {}) }); }
        progress.done++; if (left !== null) left = list.length - progress.done;
        // idle pacing: yield every conversation, back off while the loop lags
        for (let i = 0; i < 20 && (await lagMs()) > 50; i++) await sleep(250);
      }
      // row B-8685: the rows ALREADY doubled before this cure — ONCE, by the worker (off the loop), never a live conversation. 主开发 r11257:
      // in STEPS, each one call of the worker's line (a person's search is answered between two, V4); the live set read RIGHT BEFORE each
      // step, never the walk's start (a conversation resumed during a long walk is live, V2); a doubled conversation skipped as live is owed
      // and the pass is done only once none is (V1) — at most TYPED_STEPS_A_WALK steps a walk, paced like the walk
      for (let i = 0; i < TYPED_STEPS_A_WALK && !typedSwept && gen === buildGen && st !== 'closed' && st !== 'disabled'; i++) {
        let r = null;
        try { r = await call('healTypedAll', { live: liveKeys() }); } catch { r = null; }
        if (!r) break;
        countHealed(r);
        if (r.done) typedSwept = true;
        if (r.waits) break;   // only live conversations are owed: the next walk asks again
        for (let j = 0; j < 20 && (await lagMs()) > 50; j++) await sleep(250);
      }
      try { await call('sweepArtifacts', {}); } catch { }
      if (gen === buildGen && st !== 'closed' && st !== 'disabled') { // cure 2: a walk a Rebuild overtook, or one broken off, built nothing
        try { await call('noteBuild', { at: now() }); } catch { }
        unread = not; left = null;
        if (copies) copies.recent(list).catch(() => { });   // (…and all others behind the walk: nobody waits for it)
        lastBuildAt = now(); // a walk that ended says so even when a closing call failed — an open window stops asking
      }
      Object.assign(progress, { running: false, finishedAt: now(), ms: now() - t0 });
      log.log?.(`[search-index] backfill (${why}): ${progress.done} of ${progress.total} conversations, ${progress.rows} new messages, ${Math.round(progress.bytes / 1048576)} MB read in ${progress.ms} ms`);
    })().finally(() => { walking = null; });
    return walking;
  }
  function schedule() {
    if (backfillTimer) return api;
    const run = () => { backfillTimer = setTimeout(run, backfillEveryMs); backfillTimer.unref?.(); backfill().catch(() => { }); };
    scheduledAt = now();
    backfillTimer = setTimeout(run, bootDelayMs); backfillTimer.unref?.();
    return api;
  }

  // ── READS ──
  /** of a conversation that a window runs its own list says what stands rewound now: the index learns of it once the file, or the record, is read again. One that its program took out of the list has no card to go to, and is no hit */
  function asItStands(r) {
    const lists = new Map(); for (const s of activeSessions().values()) { const sid = sidOf(s), mm = s && s._normalizer; if (sid && mm && mm.messageIndex instanceof Map) lists.set((s.host || '') + '|' + sid, mm); } if (!lists.size) return;
    const gone = new Map(); r.hits = r.hits.filter((h) => { const k = (h.host || '') + '|' + h.sid, mm = h.kind === 'message' ? lists.get(k) : null, card = mm && mm.messageIndex.get(`${mm.sessionId}:${h.uuid}`); if (!card || typeof card !== 'object') return true; if (takenBack(card)) { gone.set(k, (gone.get(k) || 0) + 1); return false; } if (card.rewound) h.struck = true; else delete h.struck; return true; });
    for (const g of r.groups || []) if (g.kind === 'message') g.count = Math.max(0, g.count - (gone.get((g.host || '') + '|' + g.sid) || 0)); r.total = Math.max(0, r.total - [...gone.values()].reduce((a, b) => a + b, 0));
  }
  const notSearched = () => ({ ...(left ? { left } : {}), ...(unread && unread.size ? { missed: unread.size } : {}) });
  async function search({ q, scope = 'all', limit = 20, offset = 0 } = {}) {
    const sc = ['all', 'chats', 'artifacts'].includes(scope) ? scope : 'all';
    if (!worker) start();
    if (clearedReady) { let t; await Promise.race([clearedReady, new Promise((r) => { t = setTimeout(r, CLEARED_WAIT_MS); t.unref?.(); })]); clearTimeout(t); } // B-b291: no answer before the worker holds the whole cleared set
    const r = await call('search', { q: String(q || '').slice(0, 500), scope: sc, limit, offset }, { timeoutMs: searchWaitMs });
    for (const h of r.hits) { const n = names.get((h.host || '') + '|' + (h.kind === 'artifact' ? h.sessionId : h.sid)); h.name = (n && n.name) || null; if (h.kind === 'message' && n) h.cwd = n.cwd; if (h.kind === 'message' && unread && (unread.get((h.host || '') + '|' + h.sid) || {}).part) h.part = true; }   // (`part`: not all of that conversation was searched)
    asItStands(r);
    return r;
  }
  async function status() {
    const base = { state: st, reason, code, dir, backfill: { ...progress }, live: { ...counts }, ...notSearched(), ...(unread && unread.size ? { missedList: [...unread.values()].slice(0, UNREAD_SAID) } : {}) };
    if (st !== 'ready' && st !== 'starting' && worker == null && st !== 'off') return base;
    try { return { ...base, index: await call('status', {}, { timeoutMs: 15000 }), state: st }; } catch { return base; }
  }
  async function rebuild() {
    buildGen++; // cure 2: a walk already running ends without «built» (the drop removed what it had walked)
    try {
      await call('drop', {});
      lastBuildAt = null; // the window says «Indexing…» until this walk ends
      names.clear(); unread = null; left = null;
    } finally { Promise.resolve(walking).catch(() => { }).then(() => backfill({ reason: 'rebuild' })).catch(() => { }); } // a fresh walk after the one in flight (even when the drop failed: the overtaken walk built nothing)
    return { ok: true, rebuilding: true };
  }
  async function forget({ sid, host = '' } = {}) { return call('clearConversation', { sid, host }); }
  /** row B-333c (主开发 r19514): THE CONVERSATIONS ARE DELETED (`ids`): their messages on every machine and the texts of the files they made → { removed }. An index that is off (its file could not be opened, a rebuild runs) holds them still: it throws, and
   *  its caller asks again. `names` is what the list was called by */
  async function forgetConversations(ids, { spans = [] } = {}) { for (const m of [names, unread || new Map()]) for (const k of [...m.keys()]) if (ids.includes(k.slice(k.indexOf('|') + 1))) m.delete(k); return call('forgetConversations', { ids, spans }, { timeoutMs: 120000 }); }

  function closeSync(boundMs = closeBoundMs) {
    if (!worker) return 'none';
    Atomics.store(ctl, 1, 1);
    try { worker.postMessage({ id: 0, op: 'close' }); } catch { return 'none'; }
    return Atomics.wait(ctl, 0, 0, boundMs) === 'timed-out' ? 'timed-out' : 'closed';
  }
  /** Close the worker (idle exit, a suite): `final` = never start again. */
  async function close({ final = false } = {}) {
    if (exitHook) process.removeListener('exit', onExit);
    clearTimeout(idleTimer); idleTimer = null;
    if (final) { clearTimeout(backfillTimer); setState('closed', REASON.CLOSED); }
    const w = worker;
    const r = closeSync();
    if (w) { try { await w.terminate(); } catch { } }
    if (!final && st !== 'disabled') setState('off', REASON.OFF);
    return r;
  }

  const api = { start, schedule, backfill, noteLive, sentTo, askAbove, keepAbove, noteRekeys, noteArtifact, noteCleared, search, status, rebuild, forget, forgetConversations, close, call, stats: () => ({ state: st, reason, code, dir, ready, lastBuild: lastBuildAt, clearedPartial: clearedPartial || partialGroups.size > 0, liveWalks: walks.size, ...counts, backfill: { ...progress }, ...notSearched() }), get dir() { return dir; } };
  return api;
}

// ── THE ROUTES (cookie-only: an agent's session / job token is refused — reach
// across conversations is msg-acl's business, not an agent search) ──
const isAgentBearer = (req) => /^Bearer\s+(vsst_|jbt_)/i.test(String((req.headers && req.headers.authorization) || ''));
function mount(app, ix) {
  const deny = (req, res) => { if (!isAgentBearer(req)) return false; res.status(403).json({ error: 'search is the owner\'s — an agent token cannot search every conversation', code: 'agent_forbidden' }); return true; };
  app.get('/api/search', async (req, res) => {
    if (deny(req, res)) return;
    const t0 = Date.now();
    try {
      const q = String(req.query.q || '');
      const r = await ix.search({ q, scope: req.query.scope, limit: Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20)), offset: Math.max(0, parseInt(req.query.offset, 10) || 0) });
      const s = ix.stats();
      res.json({ hits: r.hits, groups: r.groups, total: r.total, took: Date.now() - t0, empty: r.empty || null, index: { state: s.state, backfill: s.backfill, lastBuild: s.lastBuild || null, ...(s.clearedPartial ? { clearedPartial: true } : {}), ...(s.left ? { left: s.left } : {}), ...(s.missed ? { missed: s.missed } : {}) } }); // lastBuild (B-b291 cure): a window says «Indexing…» until one build has finished
    } catch (e) { res.status(e.status || 500).json({ error: e.message, reason: e.reason || null, hits: [], total: 0 }); }
  });
  app.get('/api/search/status', async (req, res) => {
    if (deny(req, res)) return;
    try { res.json(await ix.status()); } catch (e) { res.status(500).json({ error: e.message }); }
  });
  app.post('/api/search/rebuild', async (req, res) => {
    if (deny(req, res)) return;
    try { res.json(await ix.rebuild()); } catch (e) { res.status(e.status || 500).json({ error: e.message, reason: e.reason || null }); }
  });
  return ix;
}

// ── server.js's ONE line: the conversations to walk = the sessions sweep (every
// registered harness's store.discover) + the remote copies the hub holds ──
const store = (b) => { try { return require('../harnesses').get(b).store || {}; } catch { return {}; } };
/** THE CONVERSATIONS OF PAIRED MACHINES OF WHICH A COPY IS HERE: each lies where its program says (Codex's in a folder of their own: row B-333c, they were looked for among Claude's and never found) */
function copiesHere(dataDir) {
  const out = [], at = (host, b, sid) => { const find = store(b).remoteFind; return path.join(dataDir, 'remote-jsonl', host, typeof find === 'function' ? find(sid).cacheRel : `${sid}.jsonl`); };
  try {
    const ci = JSON.parse(fs.readFileSync(path.join(dataDir, 'conversation-index.json'), 'utf-8'));
    for (const [sid, c] of Object.entries((ci && ci.conv) || {})) for (const [host, h] of Object.entries(c.hosts || {})) if (h && h.backend) { const f = at(host, h.backend, sid), s = fs.existsSync(f) ? null : fs.statSync(PACK.packedName(f), { throwIfNoEntry: false }); if (s !== undefined) out.push({ sid, backend: h.backend, cwd: h.cwd || '', host, name: null, ...(s ? { packed: { file: f, mtime: Math.floor(s.mtimeMs) } } : {}) }); }
  } catch { }
  return out;
}
let wired = null;
/** `rowsOf(fields)`: the conversations as the sessions list has them, cut to `fields` (src/routes/sessions.js sessionRows, handed in by server.js) · `idOf(session)`: the id that a live session may be addressed by (src/claude-lock-capture.js addressableId, handed in likewise) */
function wire({ app, rootDir, activeSessions, buffersDir, rowsOf, idOf, harnessSetting = () => undefined, log = console }) {
  if (typeof rowsOf !== 'function') throw new Error('[search] wire: nobody handed in the list of conversations (rowsOf)');
  if (typeof idOf !== 'function') throw new Error('[search] wire: nobody handed in which conversation a live session is (idOf)');
  const dataDir = path.join(rootDir, 'data');
  const listConversations = async () => {
    const out = [], seen = new Set();
    const DELETED = require('./deleted-list.js');   // row B-333c: a deleted one is not walked, whatever still names it
    const add = (c) => { const k = (c.host || '') + '|' + c.sid; if (c.sid && c.backend && !seen.has(k) && !DELETED.isGone(c.sid, c.backend)) { seen.add(k); out.push(c); } };
    try {
      // B-891e: the sweep's rows live in its worker — asked for, cut to the fields read here (never parsed on the loop)
      const rows = await rowsOf(['backendSessionId', 'sessionId', 'backend', 'cwd', 'projectPath', 'host', 'name', 'cliTitle', 'title', 'summary', 'startedAt', 'status', 'ownLines']);
      for (const e of rows) add({ sid: e.backendSessionId || e.sessionId, backend: e.backend, cwd: e.cwd || e.projectPath || '', host: e.host || '', name: e.cliTitle || e.name || e.title || e.summary || null, at: e.startedAt || 0, runs: !!e.status && e.status !== 'stopped', ours: e.ownLines === true });
    } catch { }
    for (const c of copiesHere(dataDir)) add(c);
    return out;
  };
  const REC = require('./conversation-record.js');
  const copies = require('./idle-copies.js').create({
    records: REC.installed, asked: (c) => REC.ofEnded({ backend: c.backend, conv: c.sid, cwd: c.cwd, name: c.name || '' }), isFile: (b) => REC.sourceOf(b) === 'file', runs: (c) => c.runs || c.ours || [...activeSessions.values()].some((s) => s && !s.host && idOf(s) === c.sid),
    clearsAfter: (b) => { const f = store(b).clearsAfter; return typeof f === 'function' ? f((key) => harnessSetting(b, key)) : null; }, over: () => !wired || wired.stats().state === 'closed',
  });
  wired = create({ dataDir, buffersDir, copies, activeSessions: () => activeSessions, listConversations, log });
  mount(app, wired);
  wired.schedule();
  return wired;
}
const get = () => wired;
const use = (ix) => { wired = ix; return ix; }; // a suite points the live / artifact doors at its own index
// the live gate + the artifact registry call these; both are no-ops before wire()
const noteLive = (session) => { if (wired) wired.noteLive(session); };
const sentTo = (session) => (wired && typeof wired.sentTo === 'function' ? wired.sentTo(session) : Infinity);
const askAbove = (session, ids) => (wired && typeof wired.askAbove === 'function' ? wired.askAbove(session, ids) : Promise.resolve(false));
const keepAbove = (session) => { if (wired && typeof wired.keepAbove === 'function') wired.keepAbove(session); };
const noteArtifact = (a) => { if (wired) wired.noteArtifact(a); };
const noteRekeys = (session, rekeys) => { if (wired && typeof wired.noteRekeys === 'function') wired.noteRekeys(session, rekeys); };   // E7 step four unit A (S1): the hub's re-key
// B-b291: the channels wiring sets the source (the groups engine's clearedCopies) and tells every clear
let clearedSource = null, clearedSourceAll = null;
const setClearedSource = (fn, all = null) => { clearedSource = typeof fn === 'function' ? fn : null; clearedSourceAll = typeof all === 'function' ? all : null; };
const noteCleared = (gid) => { if (wired && typeof wired.noteCleared === 'function') wired.noteCleared(gid); };

module.exports = { create, mount, wire, copiesHere, get, use, noteLive, sentTo, askAbove, keepAbove, noteRekeys, noteArtifact, noteCleared, setClearedSource, indexDirFor, localDiskVerdict, REASON, PORTION };
