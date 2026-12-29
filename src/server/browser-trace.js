'use strict';
/**
 * THE ACTION-TRACE RECORDER, THE PER-PROFILE SCREENCAST AND THE HOUSEKEEPING
 * — ORCH (agent browser P5, docs/design-agent-browser-v2.md §4.5 / §6.4 / §7.1
 * / §8 step 3, D7 / D8 / D35). Every decision is src/browser-trace.js's
 * (PURE); this module owns the files, the timers and the two seams it hangs on:
 *
 *   · THE BRIDGE'S TAPS (src/server/browser-stream.js `tap`): for every lease
 *     whose browser is live — and for every relay a live view opens, the
 *     ephemeral browser included — the recorder listens to the stream server's
 *     own `command` / `result` / `frame` / `url` records. A traced `command`
 *     snapshots the LAST frame held as the BEFORE picture; the matching
 *     `result` starts the after-clock (the first frame ≥ AFTER_SETTLE_MS later,
 *     else the latest by AFTER_MAX_MS) and, for a target action, ONE `get box
 *     <selector>` through the daemon (the only way the element's box is known;
 *     best effort, bounded, its own `boundingbox` command never traced). The
 *     entry is written as `<id>.json` + `<id>-before.jpg` + `<id>-after.jpg`
 *     under data/browser-trace/<profileId | ephemeral>/, appended to that
 *     scope's `index.ndjson`, pushed to the live view's viewers as a `trace`
 *     record and to every client as `browser-trace-appended` (no bytes).
 *     Setting `browser.actionTrace` (default ON, D35) gates the whole thing.
 *   · THE KEEPER'S LEASE SEAM (`onLease`): attach / browser-ready arm a tap
 *     (a tap NEVER starts a browser — only a live one is tapped; the bridge's
 *     `streamPortFor` then only asks the daemon for its port); detach /
 *     lease-dropped / browser-stopped disarm it. LANE H (2026-09-25): a
 *     conversation's managed EPHEMERAL browser is a holder like any lease — its
 *     `browser-ready` (and every `verb` on it while no tap holds it) arms a tap
 *     on THAT browser (`EPHEMERAL_REF`, never the session's default pane) with
 *     no viewer at all, scope `ephemeral`; the arming promise is RETURNED so the
 *     keeper holds the verb until the tap is connected (bounded) and the first
 *     command is on the record; a sub-agent's ephemeral (its pairs are not its
 *     session's) is not tapped in this release. The same seam starts and
 *     stops the per-profile SCREENCAST (`record start <file>` / `record stop`
 *     under the lease's own session, `record: true` profiles only, refused BY
 *     NAME below the 0.37.0 floor — D7's opt-in; frames of a logged-in profile
 *     are a secret with a storage bill).
 *
 * BROWSER SESSIONS (the owner, 2026-09-27): the same lease seam opens and
 * closes a SESSION per (conversation's browser key, trace scope) — a `start`
 * marker when the lease is granted / the browser is joined or launched, an
 * `end` marker when the lease is released (detach, lease dropped, a stop by a
 * person, a backend switch; an IDLE stop is not an end — src/browser-sessions.js
 * `stopEndsSession`) — appended to `data/browser-trace/<scope>/sessions.ndjson`;
 * every entry of the run carries the session id (`browserSession`), an action
 * with no open session opens one. A restart re-opens a session whose lease came
 * back, else writes its end with reason `restart`. `onSession(marker)` (the
 * wiring) puts the chat card into the live conversation; every marker is
 * broadcast `browser-sessions-updated`.
 * RETENTION BY SIZE ONLY: an hourly sweep (and one at boot) applies the PURE
 * `traceSizePlan` — over the per-scope limit (setting
 * `browser.traceBytesPerProfile`, default 1 GiB) the oldest sessions' FRAMES go
 * first, every action list stays (its entry is stamped `framesRemoved`) — and the
 * recordings their own 7 d / 200 MB bound (src/browser-recording-retention.js);
 * it logs what it removed and why. HOUSEKEEPING (§8 step 3, D8): sizes are measured with `du -sb` in a
 * child (never a sync walk on the loop — 98 GB live under ~/.agent-browser on
 * the design's machine), cached; orphans are directories carrying a Chromium
 * marker that no record names; `forget` RENAMES the directory beside itself
 * (`<dir>.forgotten-<ts>`) and files a ledger row BEFORE the record goes;
 * permanent deletion is `deleteForgotten`, its own route, a human's click.
 * Nothing here deletes a profile directory on a timer.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { execFile } = require('child_process');
const T = require('../browser-trace.js');
const BS = require('../browser-sessions.js'); // 2026-09-27: browser SESSIONS (markers, pairing, the chat cards) — PURE
const RR = require('../browser-recording-retention.js'); // the video recordings keep their own 7 d / 200 MB bound
const INT = require('../browser-interrupt.js'); // the owner's ruling (2026-09-27): what was IN FLIGHT at a takeover is read off this recorder's ring
const B = require('../browser-profiles.js');
const S = require('../browser-stream.js');
const SR = require('../store-read.js');
const HOLD = require('../store-read-hold.js');   // r3008 (主开发): the forgotten ledger under the store-read law — the tree's ONE hold
const GO = require('../browser-goes-on.js'); // PURE (row B-8656): which part of a browser's record is whose, where it went along with the conversation begun in its window
const HM = require('../browser-human.js'); // BROWSE YOURSELF (B-6ae8): the user's own browsing — his session markers, his recorded acts

const SWEEP_EVERY_MS = 60 * 60 * 1000;
// row B-360d (主开发 r4522 / r4527): THE SWEEP LEAVES THE LOOP. It walks at most SWEEP_SLICE entries in one turn of the hub's loop
// (a line parsed, a plan row built, an entry judged or written out), then gives the loop back; its file acts are async, one
// scope at a time. A scope's first read that has not answered in SWEEP_READ_BOUND_MS is no reading: that scope waits for the next
// pass. While a scope's index is rewritten its appends are HELD and written after the rename, in their order; past
// SWEEP_HOLD_MAX held lines the rewrite gives up before its rename (the old index stands) and the held lines are written to it —
// never one dropped.
const SWEEP_SLICE = 400;
const SWEEP_READ_BOUND_MS = 20000;
const SWEEP_HOLD_MAX = 2000;
// r4703 (the round's hung-mount class): a person's Sweep press waits this long for the sweep, then answers «still running» by name
const SWEEP_PRESS_BOUND_MS = 25000;
const SIZE_CACHE_MS = 10 * 60 * 1000;
/** VERIFY r1 L1: a `verb` does not re-arm a tap whose arming FAILED within this long (a new browser always arms). */
const ARM_RETRY_MS = 30 * 1000;
const DU_TIMEOUT_MS = 120 * 1000;
const INDEX_FILE = 'index.ndjson';
const FILE_MODE = 0o600;
// B-574d (主开发 r15237 (5) / r15249 (2)): THE RECORDER'S LANE — the pictures waiting for the disk hold at most STEP_PICS_MAX bytes for ALL
// browsers together (a step past it keeps its line and says its pictures were not kept); a file call with no answer for STEP_SLOW_MS is
// said once (`trace-waits`), and at a stop such a storage is not waited for again; a line that failed is tried again every LANE_RETRY_MS;
// the stop writes what waits for at most STOP_BOUND_MS (主开发 r15260): the stores flushed after it need their turn too
const STEP_PICS_MAX = 64 * 1024 * 1024;
const STEP_SLOW_MS = 10 * 1000;
const LANE_RETRY_MS = 5 * 1000;
const STOP_BOUND_MS = 5 * 1000;
// 主开发 r15273 (4): the short wait of an ask that comes before the record's first read is home (recordWithin) — past it the ask is told so
const RECORD_WAIT_MS = 2 * 1000;

const namedError = (code, msg, extra = {}) => { const e = new Error(msg); e.code = code; Object.assign(e, extra); return e; };
// B-574d «browser-trace» (lane lg-store-writes, 主开发 r14072 / r14078): a press whose ledger row did not land inside its bound — the
// folder moved (or removed) as the release does it first, the row in memory and owed (the store writer keeps trying); the code names
// what a restart before the landing leaves (the page's sayNotOnDisk words): a folder set aside with no row naming it, or a row of a folder gone
const SET_ASIDE_NOT_ON_DISK = Object.freeze({ notOnDisk: true, code: 'set-aside-not-on-disk' });
const DELETE_NOT_ON_DISK = Object.freeze({ notOnDisk: true, code: 'delete-not-on-disk' });
const SCOPE_RE = /^(bp-[0-9a-f]{8}|ephemeral)$/;

function create({ dataDir, homeDir = os.homedir(), keeper = null, bridge = null, serverSetting = () => undefined, serverNotice = null, broadcast = null, log = console, now = Date.now,
  execFileImpl = execFile, sweepEveryMs = SWEEP_EVERY_MS, runtime = null,
  // B-574d «browser-trace»: the store writer — the ledger and the index's rewrite land through it (a suite hands its own; production none)
  storeWriter = null,
  // r4522 (B-360d): a suite's PLACED hold — awaited (when given) at each slice's end ({where, scope}) and between a rewrite's temp
  // write and its rename ({where: 'rewrite-written'}) — B-574d «browser-trace»: the bytes made, before the store writer's hand; and
  // ({where: 'rewrite-handed'}) handed, before its landing is waited for; production passes none
  sweepHold = null,
  // r4703: the bounds, a suite's to shorten (production keeps the file's numbers)
  sweepReadBoundMs = SWEEP_READ_BOUND_MS, sweepPressBoundMs = SWEEP_PRESS_BOUND_MS,
  // the wait of an ask that comes before the record is home, a suite's to shorten
  recordWaitMs = RECORD_WAIT_MS,
  // B-574d: the lane's bounds, a suite's to shorten (production keeps the file's numbers), and the clock they are read on, a suite's to place
  stepPicsMax = STEP_PICS_MAX, stepSlowMs = STEP_SLOW_MS, laneRetryMs = LANE_RETRY_MS, tick = () => performance.now(),
  // 2026-09-27: every session marker, as it is written — the wiring puts the chat card into the live conversation
  onSession = null } = {}) {
  if (!dataDir) throw new Error('browser-trace: dataDir is required');
  const traceRoot = path.join(dataDir, T.TRACE_DIR);
  const recRoot = path.join(dataDir, T.RECORDING_DIR);
  const forgottenFile = path.join(dataDir, T.FORGOTTEN_FILE);
  const abBase = path.join(homeDir, '.agent-browser');
  const rt = () => runtime || (keeper && keeper._runtime) || null;
  // B-574d «browser-trace» (主开发 r14078): THE LEDGER OF THE BROWSERS SET ASIDE and THE INDEX's SWEEP REWRITE go through THE STORE WRITER —
  // its thread writes the temp, SYNCS it and renames it (the file's own unsynced temp + rename are gone)
  const SWr = () => storeWriter || require('../store-writer.js').storeWriter();
  /** a press's wait for its ledger row: the writer's own sync bound (as mounts' _bound) — past it the press is answered, the row owed */
  /** what waits behind a press's first landing goes by what is left of the press's bound (主开发 r19063); past it: false, the row owed and said by its code */
  const within = (p, ms) => { let t = null; return Promise.race([p, new Promise((r) => { t = setTimeout(() => r(false), Math.max(0, ms)); })]).finally(() => clearTimeout(t)); };
  const ledgerBound = () => { const w = SWr(); return typeof w.flushDeadline === 'function' ? Math.max(0, w.flushDeadline() - w.flushDeadline(0)) : undefined; };
  // B-50e7 (r3747, the census of readers): while the SETTINGS are held the held view carries no browser.* row — the trace's two reads
  // took their defaults as the person's: ON for a person who turned it off (a record they refused), and the default size bound for the
  // sweep that deletes frames down to it. Each value read while they READ is noted in ONE memo of this process (memory only); held, a
  // read answers it; nothing known ⇒ the safe side: the trace records nothing, and its sweep removes nothing (the reader's own hold marker)
  const lastKnown = new Map();
  const settingsHeldNow = () => { try { return serverSetting(Symbol.for('vibespace.settings-held')) || null; } catch { return null; } };
  const readSetting = (k) => {
    if (settingsHeldNow()) return lastKnown.has(k) ? { v: lastKnown.get(k), known: true, held: true } : { v: undefined, known: false, held: true };
    let v; try { v = serverSetting(k); } catch { v = undefined; }
    lastKnown.set(k, v);
    return { v, known: true, held: false };
  };
  const setting = (k, d, safe) => { const r = readSetting(k); if (r.held && !r.known) return safe === undefined ? d : safe; const v = r.v; return v === undefined || v === null || v === '' ? d : v; };
  const enabled = () => { const v = setting('browser.actionTrace', true, false); return v !== false && v !== 'false'; };
  /** B-50e7: the size bound is unread (held, nothing known) — the sweep waits, the panel says the hold, never the default as the person's */
  const boundUnread = () => { const r = readSetting(T.TRACE_BYTES_SETTING); return !!(r.held && !r.known); };
  /** r3941 (3): the SWITCH unread (held, nothing known) — the trace is off by the hold, said by ITS reason (never «off», no «Turn on» door) */
  const switchUnread = () => { const r = readSetting('browser.actionTrace'); return !!(r.held && !r.known); };
  const HELD_TRACE_WHY = 'VibeSpace\'s settings cannot be read right now, so the action trace records nothing until they can be read';
  const offRefusal = () => (switchUnread() ? { ok: false, code: 'browser_settings_unread', error: HELD_TRACE_WHY } : { ok: false, code: 'trace_off', error: 'the action trace is off (browser.actionTrace)' });
  /** what the views carry beside `traceOn` while the switch is unread (null when it reads) */
  const traceHeld = () => (switchUnread() ? { code: 'browser_settings_unread' } : null);
  /** The per-scope record limit in bytes (setting MB → bytes, default 1 GiB, floor 64 MB). */
  const bytesLimit = () => T.traceBytesLimit(setting(T.TRACE_BYTES_SETTING, undefined));

  // ── state ──
  const taps = new Map();        // key → tap state
  const indexes = new Map();     // scope → entries[] (loaded lazily)
  const byId = new Map();        // entry id → { scope, entry }
  const recordings = new Map();  // `${profileId}|${browserKey}` → { profileId, browserKey, sessionId, file, since }
  const recStarting = new Map(); // lane live-input: the same key → the ONE start in flight (single flight)
  const recordingRefusals = new Map(); // profileId → { code, error, at }
  const sizeCache = new Map();   // dir → { bytes, at }
  let forgotten = null;
  // r3008 (主开发; lane bl-machines-b's census of the stores, batch 3): THE FORGOTTEN LEDGER UNDER THE STORE-READ LAW. The release read
  // ANY failure of browser-forgotten.json as «no row» and the next Forget wrote that over the file: the rows naming the moved-aside
  // `.forgotten-` folders (with their sign-ins) were gone, so nothing could find or delete those folders again. Now its ONE read at the
  // start answers through the store-read law (src/store-read-hold.js): HELD, the panel says so (never «Nothing set aside»), a Forget and
  // a Delete are refused BY NAME before anything moves, nothing is written over the file, and it is read again off the loop; torn bytes
  // are kept aside once per content, then it starts empty. NO REMOVER reads this store's silence (by reading the tree: a `.forgotten-`
  // folder is removed only by deleteForgotten — a person's click on a row the ledger NAMES; the orphan list skips `.forgotten-` names;
  // no sweep, size bound or migration removes by it), so the helper's empty lift after the copy is safe here.
  const FORGOTTEN_SHAPE = (v) => !!v && typeof v === 'object' && !Array.isArray(v) && (v.forgotten === undefined || Array.isArray(v.forgotten));
  const fgHold = HOLD.create({
    file: forgottenFile, valid: FORGOTTEN_SHAPE, code: 'forgotten_unread', aside: (mark) => forgottenFile + '.corrupt-' + mark,
    words: (h) => `the list of the browsers set aside (browser-forgotten.json in VibeSpace's data folder) could not be read (${h.code}); VibeSpace reads it again every few minutes. Nothing set aside is lost: nothing is written over it, and setting a browser aside or deleting one waits until it reads`,
    log: (s) => log.warn?.('[browser-trace] ' + s), now,
    onLift: (v, f) => { forgotten = v && Array.isArray(v.forgotten) ? v.forgotten : []; fgDamaged = !v && f && f.setAside ? { copy: String(f.setAside), at: now() } : damagedOf(v); if (!v && fgDamaged) saveForgotten(); bc({ type: 'browser-housekeeping-updated' }); },   // r3185: the mark is WRITTEN with the new list at the torn lift
  });
  let fgStarted = false;
  // r3104: TORN bytes lifted as empty — the person is told IN PLACE that the list was damaged and WHERE its bytes are kept (the copy's
  // base name; never «restore that copy»: they are the damaged bytes), with what they can do (the panel's words)
  let fgDamaged = null;
  // r3185 (主开发): THE MARK SURVIVES A RESTART — the new list's own file carries `damaged {copy, at}` from the torn lift on, read back at
  // a start, shown as today, and gone when a list without it is read (the person mended it or wrote a new one by hand). The release reads
  // `forgotten` only: an extra field it ignores (a way back keeps the rows; its first save drops the mark)
  const damagedOf = (v) => (v && v.damaged && typeof v.damaged === 'object' && typeof v.damaged.copy === 'string' && v.damaged.copy ? { copy: v.damaged.copy, at: Number(v.damaged.at) || null } : null);
  let lastSweep = null;
  let timer = null;
  // r4522 (B-360d): the sweep off the loop — one at a time; each scope's index read (torn lines, a failed read: NO removal for it);
  // the appends held while a scope's rewrite runs; the stop that ends a sweep in hand
  let sweeping = null;
  let sweepStopped = false;
  const readState = new Map();   // scope → { torn, code } — its index could not be READ (a code, a silent read): no removal for it, never rewritten
  const tornRaw = new Map();     // r4703 (the round's must): scope → its torn index lines, RAW — kept byte for byte at the head of every rewrite
  let sweepingSince = 0;
  const rewriting = new Map();   // scope → { held: [lines], tmp, file, over } — the rewrite running now
  const turn = () => new Promise((r) => setImmediate(r));
  let unsubLease = null;
  // VERIFY r1 L1: tap key → when its last arming FAILED — a `verb` does not re-arm (and hold) it inside ARM_RETRY_MS
  const armFailedAt = new Map();
  // VERIFY r2 L5: tap key → the failure (its armFailedAt) already SAID to the clients — a verb inside the backoff records
  // nothing, and that is said ONCE per failure (typed), never an unexplained empty Browser actions row
  const armFailSaid = new Map();
  // 2026-09-27 BROWSER SESSIONS: scope → markers (loaded lazily from sessions.ndjson, appended in memory), and the OPEN
  // session per (browser key, scope) — loaded from disk once (a start with no end) before the first event decides anything
  const markersFailed = new Map();   // r4739 (the smaller shape): scope → the code its session list's read FAILED with — held until the next start
  const markersBy = new Map();
  const openSessions = new Map();
  let openLoaded = false;

  const bc = (m) => { try { broadcast?.(m); } catch (e) { log.warn?.(`[browser-trace] broadcast failed: ${e && e.message}`); } };
  /** VERIFY r2 L5: `browser-trace-status` — `arm_failed` {until = the end of the backoff, the why} when an EPHEMERAL
   *  tap's arming failed (until then its verbs are not recorded), `armed` when a later arming clears it. Once per failure. */
  function sayTapStatus(tp, code, { at = null, error = null } = {}) {
    if (!tp || tp.profileId) return; // the backoff (and so the gap) is the ephemeral tap's alone
    const base = { type: 'browser-trace-status', sessionId: tp.sessionId, profileId: null, browserKey: tp.wantKey || tp.browserKey || null, child: !!tp.childKey, code };
    if (code === 'arm_failed') {
      if (armFailSaid.get(tp.key) === at) return;
      armFailSaid.set(tp.key, at);
      bc({ ...base, at, until: at + ARM_RETRY_MS, error: String(error || 'the tap could not be armed').slice(0, 300) });
    } else if (armFailSaid.has(tp.key)) { armFailSaid.delete(tp.key); bc({ ...base, at: now() }); }
  }
  // naive study 2 (finding 4): a SUB-AGENT's ephemeral browser is its own tap (`<session>|child:<key>`), scope `ephemeral`
  const tapKey = (sessionId, profileId, childKey = null) => (childKey ? `${sessionId}|child:${childKey}` : `${sessionId}|${profileId || T.EPHEMERAL_SCOPE}`);
  const scopeDir = (scope) => path.join(traceRoot, scope);

  // ── THE RECORD'S FIRST READ, OFF THE LOOP (lane bl-accounts, 主开发 r15273 (4)) ──
  // Every browser's list (some 850 bytes a step, no upper bound) and its session marks were read WHOLE on the hub's loop by their first
  // asker: a lease event of the start, a chat's cards, a page, the boot's check of the sessions left open. The hub asks ONE read of all of
  // them as it wires the recorder (readRecord; a boot nobody asked it before asks it itself): one file call at a time, parsed in slices.
  //   · UNTIL IT IS HOME no list is read or answered: a reader THROWS `browser_record_reading` (a route waits RECORD_WAIT_MS, then answers it
  //     by name) — never an empty list for one that is not read;
  //   · WHAT THE BROWSERS DO MEANWHILE waits in its order (`held`: a step, a session's start or end, each with its own instant) and is
  //     recorded at home. Its two pictures count in the lane's own bound (noRoom): past it a step waits without them, and says so; the
  //     frames its after picture was picked from are let go at once;
  //   · THE READ HAS NO BOUND: its disk is the one the lane writes to. One that does not answer is said by the lane's own line (laneCall);
  //   · A STOP BEFORE IT IS HOME records what waits without it (shutdown): a second start of a browser still open on disk is ended by the
  //     next start (ensureOpenLoaded), and an end whose start is on that disk is said in the journal (endNotRecorded), not recorded.
  // After it no list is read on the loop again: a browser that memory does not know has no file. Never asked (a suite, a script): a list is
  // read by its first asker, as before.
  let first = null;                 // {home, p, held: [{at, run}], code: the folder's own failed read, asked: a reader was refused}
  let heldPics = 0, heldAt = 0;     // the bytes of the pictures that wait in `held`; the instant of the act being recorded at home (else 0)
  const reading = () => !!first && !first.home;
  const clock = () => heldAt || now();
  const hold = (run) => { first.held.push({ at: now(), run }); };
  /** every reader of a list passes here: refused while the record is read → true when memory is the whole record */
  const inMemory = () => { if (reading()) { first.asked = true; throw namedError('browser_record_reading', 'the browser record is still being read — ask again in a moment'); } return !!first; };
  function readRecord() {
    if (first) return first.p;
    const f = first = { home: false, p: null, held: [], code: null, asked: false };
    const whole = async (file) => { try { return { text: await laneCall(() => fs.promises.readFile(file, 'utf8')) }; } catch (e) { return { text: null, code: codeOf(e) === 'ENOENT' ? null : codeOf(e) }; } };
    let n = 0; const step = async () => { if (++n % SWEEP_SLICE === 0) await turn(); };
    f.p = (async () => {
      let names = [];
      try { names = (await laneCall(() => fs.promises.readdir(traceRoot))).filter((x) => SCOPE_RE.test(x)); }
      catch (e) { if (codeOf(e) !== 'ENOENT') { f.code = codeOf(e); log.warn?.(`[browser-trace] the browser record's folder could not be read (${f.code}) — read again at the next start; the steps from now on are recorded`); } }
      for (const sc of names) {   // one browser's bad file ends its own read alone: it is a list that was not read, like one the disk refused
        if (f.home) return;
        const bad = (e) => { log.warn?.(`[browser-trace] the record of ${sc} could not be read (${codeOf(e)}) — read again at the next start; the steps from now on are recorded`); return codeOf(e); };
        try { await loadMarkersAsync(sc, step, whole); } catch (e) { markersFailed.set(sc, bad(e)); loadedNone(markersBy, sc, BS.MARKERS_FILE); }
        try { await loadIndexAsync(sc, step, whole); } catch (e) { noteRead(sc, [], bad(e)); loadedNone(indexes, sc, INDEX_FILE); }
      }
      f.whole = true; recordHome(f);
      if (f.asked) bc({ type: 'browser-housekeeping-updated', sweep: { record: true } });   // the panel and an open replay ask again
    })().catch((e) => { if (!f.home) f.code = f.code || codeOf(e); log.warn?.(`[browser-trace] the first read of the browser record ended early (${codeOf(e)})`); recordHome(f); });
    return f.p;
  }
  /** a list that was not read: empty in memory, its file's end unknown (its next line takes a line end first) */
  const loadedNone = (by, scope, file) => { noteTail(scope, file, null, true); if (!by.has(scope)) by.set(scope, []); };
  /** memory is the record: the code of why a browser it does not know was NOT READ (the folder refused; the hub stops before the read is
   *  home), or null = there is none on the disk */
  const notRead = () => first.code || (first.whole ? null : 'not_read');
  /** the record is home (or the hub stops): what waited is recorded in its order, in this turn — nothing newer comes before it */
  function recordHome(f) {
    if (f.home) return;
    f.home = f.homing = true;   // homing: what is written now is of the past — its chat card takes its own place
    try { ensureOpenLoaded(); } catch (e) { log.warn?.(`[browser-trace] the sessions left open were not read off the record (${codeOf(e)})`); }
    for (const h of f.held.splice(0)) { heldAt = h.at; try { h.run(); } catch (e) { log.warn?.(`[browser-trace] an act that waited for the browser record was not recorded (${codeOf(e)})`); } finally { heldAt = 0; } }
    f.homing = false;
    if (!laneRun) laneDrained();
  }
  /** is the record home, waited for at most `ms`? A route, the panel, a chat's cards: a short wait, then the truth */
  async function recordWithin(ms = recordWaitMs) {
    if (!reading()) return true;
    await Promise.race([first.p, pause(ms)]);
    if (reading()) first.asked = true;
    return !reading();
  }
  /** the code of a list the ask COVERS that could not be READ, or null: with one, an empty answer is no answer. `profileId` (null = the
   *  ephemeral ones) covers that browser; a conversation's ask (its key, its webui id) covers every browser but one whose other half was read
   *  and names others alone. `marks: false` = the steps are asked for, not the sessions */
  function recordUnread({ profileId = undefined, browserKey = null, sessionId = null, marks = true } = {}) {
    if (first && first.code) return first.code;
    const noSteps = (sc) => (readState.get(sc) || {}).code || null, of = (sc) => noSteps(sc) || (marks && markersFailed.get(sc)) || null;
    if (profileId !== undefined) return of(profileId || T.EPHEMERAL_SCOPE);
    const its = (x) => (browserKey && (x.browserKey === browserKey || (B.isChildKey(x.browserKey) && B.parentKeyOf(x.browserKey) === browserKey))) || (sessionId && (x.sessionId === sessionId || x.webuiSessionId === sessionId));
    const covers = (sc) => { const known = [...(markersFailed.has(sc) ? [] : markersBy.get(sc) || []), ...(noSteps(sc) ? [] : indexes.get(sc) || [])]; return !known.length || known.some(its); };
    for (const sc of new Set([...readState.keys(), ...markersFailed.keys()])) if (of(sc) && covers(sc)) return of(sc);
    return null;
  }
  const bytesOf = (rec) => (rec && rec.data ? Math.floor(rec.data.length * 3 / 4) : 0);
  /** a step that came before the record is home */
  function holdStep(tp, p) {
    const url = tp.lastUrl, same = p.after === p.before, pics = bytesOf(p.before) + (same ? 0 : bytesOf(p.after)), full = noRoom(pics);
    const bare = (rec) => (rec && rec.data ? { ...rec, data: null, lost: true } : rec);
    p.since.length = 0;   // its after picture is picked: the frames it was picked from do not wait with it
    if (full) { p.before = bare(p.before); p.after = same ? p.before : bare(p.after); } else heldPics += pics;
    hold(() => { if (!full) heldPics -= pics; const was = tp.lastUrl; tp.lastUrl = url; try { finalize(tp, p); } finally { tp.lastUrl = was; } });
  }

  // ── the index per scope ──
  /** a file's END as it was read: a hub killed in the middle of a line left half of it there, and the first line after it would be one torn
   *  line with it (the step gone at the next start). A file that could not be read may end so too: a line end first (a blank line is
   *  no line to any reader) */
  const noteTail = (scope, f, text, unknown = null) => { if (unknown || (text && !text.endsWith('\n'))) halfLine.add(path.join(scopeDir(scope), f)); };
  function loadIndex(scope) {
    if (inMemory() && !indexes.has(scope)) { const un = notRead(); noteRead(scope, [], un); noteTail(scope, INDEX_FILE, null, un); indexes.set(scope, []); }
    if (indexes.has(scope)) return indexes.get(scope);
    const out = [];
    // lane trace-fits: the index stays APPEND-ONLY — a coalesced fit is appended again under the run's id, and the later
    // line SUPERSEDES the earlier at load (the sweep's rewrite compacts the file; no tombstone, the id is the key)
    const pos = new Map(), raw = []; let torn = 0, code = null;
    try {
      const text = fs.readFileSync(path.join(scopeDir(scope), INDEX_FILE), 'utf8'); noteTail(scope, INDEX_FILE, text);
      for (const line of text.split('\n')) { const k = parseIndexLine(scope, line, out, pos); if (k) raw.push(line); torn += k; }   // r4703: a torn line is KEPT raw (every rewrite writes it back as it stands)
    } catch (e) { if (!(e && e.code === 'ENOENT')) code = (e && e.code) || 'EIO'; } // no index yet — or a read that failed: counted
    noteRead(scope, raw, code); if (code) noteTail(scope, INDEX_FILE, null, code);
    indexes.set(scope, out);
    return out;
  }
  /** One index line into `out` (a later line of an id supersedes the earlier). → 1 when the line is torn (no JSON, no entry id), else 0. */
  function parseIndexLine(scope, line, out, pos) {
    if (!line.trim()) return 0;
    let e; try { e = JSON.parse(line); } catch { return 1; }
    if (!(e && T.isEntryId(e.id))) return 1;
    e = T.cleanStoredEntry(e);   // B-2449: a target's why kept raw before the cure (a command line, the mediator's address + token) is read back clean
    if (pos.has(e.id)) out[pos.get(e.id)] = e; else { pos.set(e.id, out.length); out.push(e); }
    byId.set(e.id, { scope, entry: e });
    return 0;
  }
  /** r4703 (the round's must): a TORN line no longer holds its scope — it is kept raw (tornRaw) and written back byte for byte at the head of
   *  every rewrite, and the scope is swept by its readable lines (bounded again; nothing a later reader could use is lost). Only a read
   *  that FAILED (a code) or stayed silent holds a scope — the store-read law. */
  const noteRead = (scope, raw, code) => { if (raw.length) tornRaw.set(scope, raw); else tornRaw.delete(scope); if (code) readState.set(scope, { torn: raw.length, code }); else readState.delete(scope); };
  /** r4522: a file read off the loop, bounded: {text} | {text: null} (no file) | {text: null, code} (a failed read) | {silent: true}.
   *  r4739 (the hung-mount class): a read that went SILENT stays in the thread pool until it settles — that file is never asked again
   *  meanwhile (it answers silent at once, its scope held): at most ONE outstanding read of a silent file; when it settles, a pass may ask. */
  const outstanding = new Map();   // file → its silent read, not settled yet
  async function boundRead(file) {
    if (outstanding.has(file)) return { silent: true, outstanding: true };
    let to = null;
    const read = fs.promises.readFile(file, 'utf8').then((text) => ({ text }), (e) => ({ text: null, code: e && e.code === 'ENOENT' ? null : ((e && e.code) || 'EIO') }));
    const bound = new Promise((res) => { to = setTimeout(() => res({ silent: true }), sweepReadBoundMs); if (to.unref) to.unref(); });
    try {
      const r = await Promise.race([read, bound]);
      if (r.silent) { outstanding.set(file, read); read.then(() => { if (outstanding.get(file) === read) outstanding.delete(file); }); }
      return r;
    } finally { clearTimeout(to); }
  }
  /** r4522: a scope's FIRST index read for the sweep — async, parsed in slices into the SAME cache loadIndex fills (a road that read it
   *  meanwhile stands: an append or a replace reads the index itself first, so it is in that reading). null: no reading (the bound
   *  passed) — not cached, a later pass may read again (one outstanding read a file). r4739 (the smaller shape): a reading that FAILED
   *  (a code) is cached like any other and STANDS UNTIL THE NEXT START — its scope held every pass, never read again inside a running hub
   *  (a re-read could replace a list an append or a replace changed meanwhile). */
  async function loadIndexAsync(scope, step, read = boundRead) {
    if (indexes.has(scope)) return indexes.get(scope);
    const r = await read(path.join(scopeDir(scope), INDEX_FILE));
    if (indexes.has(scope)) return indexes.get(scope);
    if (r.silent) { readState.set(scope, { torn: 0, code: 'silent' }); return null; }
    const out = [], pos = new Map(), raw = [];
    if (r.text != null) { for (const line of r.text.split('\n')) { if (parseIndexLine(scope, line, out, pos)) raw.push(line); await step('read', scope); if (indexes.has(scope)) return indexes.get(scope); } }
    noteRead(scope, raw, r.code || null); noteTail(scope, INDEX_FILE, r.text, r.code);
    indexes.set(scope, out);
    return out;
  }
  function scopes() {
    let names = [];
    if (!inMemory()) { try { names = fs.readdirSync(traceRoot).filter((n) => SCOPE_RE.test(n)); } catch { names = []; } }
    for (const by of [indexes, markersBy]) for (const [sc, l] of by) if (l.length && !names.includes(sc) && SCOPE_RE.test(sc)) names.push(sc);   // B-574d: a browser whose folder still waits in the lane is a scope already
    return names;
  }
  // ── THE RECORDER'S ONE LANE (B-574d, lane bl-accounts, 主开发 r15237 (5) / r15249 (2)) ──
  // A step's pictures, its own file, its list line and a session's marker were each a synchronous call on the hub's loop, on the data
  // storage. Each is now a JOB of one lane, in order, ONE file call out at a time: a storage that does not answer holds one of the four
  // threads every async file call shares, never more. NOT the store writer's thread: a file it once rewrote «made again» (the index, by the
  // sweep) is in neither of the exit's passes for good, so a line appended through it could be left out at a stop.
  //   · THE ORDER ON DISK: a step's pictures, its file, the superseded picture gone, its list line — a line never names a picture not there;
  //   · the memory (the list, byId) and the page have the step at once; a picture not on disk yet is answered from its bytes (frameInHand);
  //   · A LINE IS NEVER DROPPED: its append is tried again (LANE_RETRY_MS), after a line end (a failed one may have left half a line);
  //   · A PICTURE MAY BE: past `stepPicsMax` bytes waiting (all browsers together) a step keeps its line and no picture (`framesLost`, said on
  //     its own card alone, of the side that was lost); one whose write failed is taken from its step before the step's file and line are
  //     written, the page told again. A RE-FIT's run keeps the picture it had then: the old one goes only once the new one stands (putOut);
  //   · THE INDEX HAS ONE HAND AT A TIME (r15260): the sweep's rewrite waits for the append that is out (lineOut), and every line of its scope
  //     is held from its first act until the new index stands (lineIn);
  //   · AT THE STOP (laneStop) what waits is written in that turn, inside the stop's own bound (STOP_BOUND_MS: half of it spent, a step keeps
  //     its line and no picture; all of it, nothing more) — and not at all when a call out has not answered for `stepSlowMs` (outFor). What
  //     did not fit is counted in one journal line, a step given after the stop with it;
  //   · WHAT A HARD KILL CAN LOSE: the jobs waiting — milliseconds, or as long as the storage does not answer.
  // A line that stands twice (the stop's, beside one in flight) is one: a later line of an id supersedes, a marker is paired by its id.
  const laneQ = [];                 // {scope, marker} | {scope, entry, first, file, pics: [{file, buf}], old, oldSame, said}, the head is the one at work
  const inHand = new Map();         // a picture's path → its bytes, until it is on disk (or its write failed)
  const newSteps = new Set();       // the steps whose first line is not handed to the index yet (a rewrite leaves them to that line)
  const halfLine = new Set();       // the files whose last append failed, or that end in half a line (noteTail): the next begins with a line end
  let laneRun = null, laneStopped = false, handBytes = 0, slowSaid = false, fullSaid = false, noRoomN = 0;
  let lineOut = null;               // {file, out}: the append to an index that is out now — the sweep's rewrite of that file waits for its end
  let stopAt = null;                // the stop's first act (`tick`), else null
  const stopSpent = (part = 1) => stopAt !== null && tick() - stopAt > STOP_BOUND_MS * part;
  const codeOf = (e) => (e && e.code) || 'error';
  // a picture's name is minted once, so it is opened WITHOUT cutting: at a stop its open may still be out beside the stop's own write
  const PIC_FLAG = fs.constants.O_WRONLY | fs.constants.O_CREAT;
  const pause = (ms) => new Promise((r) => { const t = setTimeout(r, ms); if (t.unref) t.unref(); });
  // the file calls out now ({at}: the lane's one, and a rewrite's held lines): the longest wait past `stepSlowMs`, else 0 — a stop asks
  // nothing more of a storage that does not answer (one synchronous call there would hold the exit)
  const callsOut = new Set();
  const outFor = () => { let m = 0; for (const c of callsOut) m = Math.max(m, tick() - c.at); return m > stepSlowMs ? m : 0; };
  async function laneCall(fn) {
    const c = { at: tick() }; callsOut.add(c);
    const t = setTimeout(() => { if (slowSaid) return; slowSaid = true; log.warn?.(`[browser-trace] trace-waits: the disk of the data folder has not answered for ${Math.round(stepSlowMs / 1000)} s — ${laneQ.length + (first ? first.held.length : 0)} step(s) of the browser record wait in memory, the hub goes on`); }, stepSlowMs);
    if (t.unref) t.unref();
    try { return await fn(); } finally { clearTimeout(t); callsOut.delete(c); }
  }
  /** the queue is empty again: what was said once may be said again, and what was not kept is counted */
  function laneDrained() {
    if (fullSaid) log.warn?.(`[browser-trace] the disk took the browser record again: ${noRoomN} step(s) kept their line and no picture`);
    slowSaid = false; fullSaid = false; noRoomN = 0;
  }
  /** `need` more bytes of pictures past the bound → true: the step keeps its line and no picture (`keeps`: a re-fit's run keeps the one it had) */
  function noRoom(need, keeps = false) {
    if (!need || heldPics + handBytes + need <= stepPicsMax) return false;
    if (!fullSaid) log.warn?.(`[browser-trace] trace-waits: ${Math.round((heldPics + handBytes) / 1048576)} MB of pictures wait for the disk of the data folder — until it takes them the next steps keep their line and no picture`);
    fullSaid = true; if (!keeps) noRoomN++;
    return true;
  }
  const letGo = (scope, p) => { if (inHand.delete(path.join(scopeDir(scope), p.file))) handBytes -= p.buf.length; };
  /** a side of a step whose picture was not kept (`framesLost {at, why, which}`): said of that side alone, never of one that never was */
  const sideLost = (e, w) => { const was = e.framesLost || null; e.framesLost = { at: was ? was.at : now(), why: 'storage', which: [...new Set([...(was ? was.which || [] : []), w])] }; };
  /** a picture that is not kept: every entry of its step that names it — the job's, the list's, the ones that still wait (`among`) — names it no
   *  more. A re-fit's run takes back the picture it had (`old`) and nothing is said; a side left with none says so. A later re-fit that counted
   *  on this picture counts on `old` instead. → true when a side is left with none */
  function pictureGone(job, file, among = laneQ) {
    const h = byId.get(job.entry.id), old = job.old || null, mine = among.filter((j) => j.entry && j.entry.id === job.entry.id);
    let none = false;
    for (const e of new Set([job.entry, h && h.entry, ...mine.map((j) => j.entry)])) {
      if (!e) continue;
      if (e.before && e.before.file === file) { e.before = null; sideLost(e, 'before'); none = true; }
      if (!e.after || e.after.file !== file) continue;
      if (old) { e.after = { ...old }; e.afterSame = !!job.oldSame; } else { e.after = null; sideLost(e, 'after'); none = true; }
    }
    for (const j of mine) if (j !== job && j.old && j.old.file === file) { j.old = old; j.oldSame = !!job.oldSame; }
    return none;
  }
  /** the picture a re-fit put out of its run → its file, ONLY once the new one stands (one refused or failed gave the run its old one back) */
  const putOut = ({ entry: e, old }) => (old && e.after && e.after.file !== old.file && !(e.before && e.before.file === old.file) ? old.file : null);
  /** one line at the end of `f`, tried again until it is there (the lane waits with it) or the hub stops */
  async function lineIn(scope, f, line) {
    const file = path.join(scopeDir(scope), f);
    for (let said = false; !laneStopped;) {
      const rw = f === INDEX_FILE ? rewriting.get(scope) : null;
      if (rw) { rw.held.push(line); if (rw.held.length > SWEEP_HOLD_MAX) rw.over = true; return; }   // r4522: its scope's rewrite is running — HELD, written after the new index lands, in this order (never dropped); a line whose append failed before the rewrite began too
      const out = laneCall(() => fs.promises.appendFile(file, (halfLine.has(file) ? '\n' : '') + line, { mode: FILE_MODE }));
      if (f === INDEX_FILE) lineOut = { file, out };
      try { await out; halfLine.delete(file); return; }
      catch (e) { halfLine.add(file); if (!said) { said = true; log.warn?.(`[browser-trace] a line was not written (${scope}/${f}): ${(e && e.code) || 'error'} — kept, tried again`); } }
      finally { lineOut = null; }
      await pause(laneRetryMs);
      if (!laneStopped) { try { await laneCall(() => fs.promises.mkdir(scopeDir(scope), { recursive: true, mode: 0o700 })); } catch { /* the append says it */ } }
    }
  }
  async function laneWork(job) {
    const { scope, entry } = job, dir = scopeDir(scope);
    try { await laneCall(() => fs.promises.mkdir(dir, { recursive: true, mode: 0o700 })); } catch (e) { log.warn?.(`[browser-trace] cannot create the folder of ${scope}: ${(e && e.code) || 'error'}`); }
    if (job.marker) return lineIn(scope, BS.MARKERS_FILE, job.marker);
    let lost = 0;
    for (const p of job.pics || []) {
      if (laneStopped) return;   // the stop wrote this job whole (laneStop)
      try { await laneCall(() => fs.promises.writeFile(path.join(dir, p.file), p.buf, { mode: FILE_MODE, flag: PIC_FLAG })); }
      catch (e) { lost++; pictureGone(job, p.file); log.warn?.(`[browser-trace] a picture was not written (${scope}): ${(e && e.code) || 'error'}`); }
      letGo(scope, p);
    }
    if (job.file && !laneStopped) { try { await laneCall(() => fs.promises.writeFile(path.join(dir, `${entry.id}.json`), JSON.stringify(entry), { mode: FILE_MODE })); } catch (e) { log.warn?.(`[browser-trace] entry write failed: ${(e && e.code) || 'error'}`); } }
    const outOf = putOut(job);
    if (outOf && !laneStopped) { try { await laneCall(() => fs.promises.unlink(path.join(dir, outOf))); } catch { /* gone already */ } }
    if (laneStopped) return;
    if (lost && job.said) job.said();
    if (job.first) newSteps.delete(entry.id);   // BEFORE its append is out: a rewrite that begins now takes the step from the list
    await lineIn(scope, INDEX_FILE, JSON.stringify(entry) + '\n');
  }
  function laneAdd(job) {
    for (const p of job.pics || []) { inHand.set(path.join(scopeDir(job.scope), p.file), p.buf); handBytes += p.buf.length; }
    if (laneStopped) { laneNow([job]); return; }
    if (job.first) newSteps.add(job.entry.id);
    laneQ.push(job);
    if (laneRun) return;
    laneRun = (async () => {
      while (laneQ.length && !laneStopped) { const j = laneQ[0]; try { await laneWork(j); } catch (e) { log.warn?.(`[browser-trace] a step of the record failed: ${(e && e.code) || 'error'}`); } if (laneQ[0] === j) laneQ.shift(); }
      laneRun = null; laneDrained();
    })();
  }
  /** what waits, written in THIS turn (the stop alone): the job at work too — its call out may not land any more — with the pictures still in
   *  hand (the others are on the disk, or were refused and are named no more). THE STOP'S OWN BOUND: past the half of it a step's line alone,
   *  past the whole of it — or when a call out has not answered (outFor) — nothing. What did not fit is counted in ONE journal line; a step
   *  given AFTER the stop's own turn takes the same road, and one that does not fit either says that line again with the count of all */
  const atStop = { left: 0, bare: 0, why: null };
  function laneNow(jobs) {
    const n0 = atStop.left + atStop.bare, out = outFor();
    for (const job of jobs) {
      if (out) { atStop.left++; atStop.why = `the disk of the data folder has not answered for ${Math.round(out / 1000)} s`; continue; }
      if (stopSpent()) { atStop.left++; continue; }
      const { scope, entry, marker } = job, dir = scopeDir(scope), late = stopSpent(0.5);
      let none = false;
      const put = (f, data, flag) => fs.writeFileSync(path.join(dir, f), (flag === 'a' && halfLine.has(path.join(dir, f)) ? '\n' : '') + data, { mode: FILE_MODE, flag });
      try { fs.mkdirSync(dir, { recursive: true, mode: 0o700 }); } catch { /* the line says it */ }
      for (const p of job.pics || []) {
        if (!inHand.has(path.join(dir, p.file))) continue;
        let kept = false;
        if (!late) { try { fs.writeFileSync(path.join(dir, p.file), p.buf, { mode: FILE_MODE, flag: PIC_FLAG }); kept = true; } catch (e) { atStop.why = codeOf(e); } }
        if (!kept && pictureGone(job, p.file, jobs)) none = true;
      }
      if (none) atStop.bare++;
      try { if (job.file && !late) put(`${entry.id}.json`, JSON.stringify(entry), 'w'); } catch { /* the index line is the record */ }
      const outOf = entry && putOut(job);
      if (outOf) { try { fs.unlinkSync(path.join(dir, outOf)); } catch { /* gone already */ } }
      const f = marker ? BS.MARKERS_FILE : INDEX_FILE;
      try { put(f, marker || JSON.stringify(entry) + '\n', 'a'); halfLine.delete(path.join(dir, f)); } catch (e) { atStop.left++; atStop.why = codeOf(e); }
    }
    if (atStop.left + atStop.bare > n0) log.warn?.(`[browser-trace] ${atStop.left} step(s) of the record not written at the stop, ${atStop.bare} kept their line and not every picture: ${atStop.why || `the stop has ${STOP_BOUND_MS / 1000} s for them`}`);
  }
  function laneStop() { laneStopped = true; laneNow(laneQ.splice(0)); }
  /** every job asked before the call is done (a reader of the FILES: a suite; the hub never waits on it) */
  async function whenWritten() { while (laneRun) await laneRun; }
  /** a step whose job still waits: the size sweep leaves it to its next pass (its picture may not be there to remove yet) */
  const stepWaits = (id) => laneQ.some((j) => !!j.entry && j.entry.id === id);
  /** a picture that is not on disk yet → its bytes, else null */
  function frameInHand(id, which) { const fp = framePath(id, which); return (fp && inHand.get(fp)) || null; }
  /** a step in memory at once, its line (and with `more` its pictures and its own file) in the lane */
  function appendIndex(scope, entry, more = {}) {
    const list = loadIndex(scope);
    list.push(entry);
    byId.set(entry.id, { scope, entry });
    laneAdd({ ...more, scope, entry, first: true });
  }
  /** lane trace-fits: a coalesced fit REPLACES its run in memory and is appended under the run's id (folded at load). */
  function replaceIndex(scope, entry, more = {}) {
    const list = loadIndex(scope);
    const i = list.findIndex((e) => e.id === entry.id);
    if (i >= 0) list[i] = entry; else list.push(entry);
    byId.set(entry.id, { scope, entry });
    laneAdd({ ...more, scope, entry });
  }
  /** r4522: THE index rewrite (its ONE caller: the sweep). Its lines built off the loop in slices; WRITTEN BY THE STORE WRITER (B-574d
   *  «browser-trace», 主开发 r14078: its thread writes the temp, SYNCS it, renames it — one write). It NEVER runs over an index it could
   *  not READ (readState: a failed or silent read); a torn line is written back raw at its head (tornRaw, r4703). While it runs, the
   *  scope's appends are held (lineIn) and written AFTER THE NEW INDEX LANDS, in their order. A stop of the hub (shutdown) or more
   *  than SWEEP_HOLD_MAX held lines end it BEFORE the writer is handed it (the bytes made, at the 'rewrite-written' hold): the old index
   *  stands, the held lines are appended to it. Once handed, the writer lands it (a failed write it tries again) and the held lines
   *  follow it. MADE AGAIN by the next sweep (rederived): never rank 0 — a stop leaves it owed, unwritten, and the held lines land at once
   *  in the index that stands (shutdown). → true when the new index stands */
  async function rewriteIndexAsync(scope, step) {
    if (readState.has(scope)) return false;
    const list = indexes.get(scope) || [];
    const file = path.join(scopeDir(scope), INDEX_FILE);
    const rw = { held: [], file, over: false, flushing: [], handed: false };   // flushing: the batch whose append is in flight (r4703: the stop writes it again)
    const torn = tornRaw.get(scope) || [];   // r4703: the scope's torn lines, raw, at the HEAD of the new index — never erased
    rewriting.set(scope, rw);
    let done = false;
    try {
      if (lineOut && lineOut.file === file) await lineOut.out.catch(() => { });   // B-574d (r15260): the append that is out ends first — its line is in the list; refused, it is held like the others (lineIn)
      const n0 = list.length, parts = torn.slice();
      for (let k = 0; k < n0; k++) { if (!newSteps.has(list[k].id)) parts.push(JSON.stringify(list[k])); await step('rewrite', scope); }   // B-574d: a step whose first line still waits in the lane is left to that line (its pictures may not be on disk yet)
      const body = parts.join('\n') + (parts.length ? '\n' : '');
      if (typeof sweepHold === 'function') await sweepHold({ where: 'rewrite-written', scope });   // the bytes made, the writer not handed yet
      if (sweepStopped) throw Object.assign(new Error('the hub is stopping'), { code: 'stopping' });
      if (rw.over) throw Object.assign(new Error(`more than ${SWEEP_HOLD_MAX} appends held`), { code: 'hold_full' });
      const w = SWr();
      w.dirty(file, { name: 'browser-trace-index.write', produce: () => body, mode: FILE_MODE, rederived: true });
      rw.handed = true;
      if (typeof sweepHold === 'function') await sweepHold({ where: 'rewrite-handed', scope });   // a suite's seam: handed, not taken yet (its pace)
      // the landing waited for with NO bound (a failed write is tried again) — and the process HELD meanwhile, as a durable() answer holds it
      // (the writer's thread never does): a hub has other work alive; a suite or a script has only this wait. Gone at any answer, the
      // exit's «not landed» too
      const keep = setInterval(() => { }, 60000);
      let L = null; try { L = await w.afterLanding(file, () => true, { what: 'the index\'s held appends', timeoutMs: null }); } finally { clearInterval(keep); }
      done = !!(L && L.landed); if (done) halfLine.delete(file);   // the new index ends with a line end
      if (!done) log.warn?.(`[browser-trace] index rewrite not landed (${scope}) — the stop left it owed (made again by the next sweep); the index as it stood is kept, nothing lost`);
    } catch (e) {
      log.warn?.(`[browser-trace] index rewrite not done (${scope}, ${(e && e.code) || 'failed'}) — the index as it stood is kept, nothing lost`);
    } finally {
      // the held appends, in their order, into the index that stands (the new one, or the old one kept) — still held while they land
      for (let heldSaid = false; ;) {
        if (rewriting.get(scope) !== rw) break;   // the stop wrote them already (shutdown)
        const q = rw.held.splice(0); if (!q.length) break;
        rw.flushing = q;
        try { await laneCall(() => fs.promises.appendFile(file, (halfLine.has(file) ? '\n' : '') + q.join(''), { mode: FILE_MODE })); halfLine.delete(file); rw.flushing = []; }
        catch (e) {   // B-574d: never dropped — back at the head, in their order, tried again after a line end; a stop meanwhile writes them (shutdown)
          halfLine.add(file); if (!heldSaid) { heldSaid = true; log.warn?.(`[browser-trace] index append failed (${scope}): ${q.length} held line(s) — ${(e && e.code) || 'error'} — kept, tried again`); }
          if (rewriting.get(scope) === rw) { rw.held = q.concat(rw.held); rw.flushing = []; await pause(laneRetryMs); }
        }
      }
      if (rewriting.get(scope) === rw) rewriting.delete(scope);
    }
    return done;
  }

  // ── browser sessions: the markers, the open set, start / end ──
  function loadMarkers(scope) {
    if (inMemory() && !markersBy.has(scope)) { const un = notRead(); if (un) markersFailed.set(scope, un); noteTail(scope, BS.MARKERS_FILE, null, un); markersBy.set(scope, []); }
    if (markersBy.has(scope)) return markersBy.get(scope);
    const out = [];
    try {
      const text = fs.readFileSync(path.join(scopeDir(scope), BS.MARKERS_FILE), 'utf8'); noteTail(scope, BS.MARKERS_FILE, text);
      for (const line of text.split('\n')) { if (!line.trim()) continue; try { const m = JSON.parse(line); if (BS.isMarker(m)) out.push(m); } catch { /* a torn line is skipped */ } }
    } catch (e) { if (e && e.code !== 'ENOENT') { markersFailed.set(scope, e.code || 'EIO'); noteTail(scope, BS.MARKERS_FILE, null, true); } /* ENOENT: no markers yet — r4739: a FAILED read holds the scope's sweep until the next start (never read as none) */ }
    markersBy.set(scope, out);
    return out;
  }
  function appendMarker(scope, m) {
    loadMarkers(scope).push(m);
    laneAdd({ scope, marker: JSON.stringify(m) + '\n' });
  }
  /** Every start with no end, per (key, scope) — read once, before the first lease event or action decides anything. */
  function ensureOpenLoaded() {
    if (openLoaded) return;
    inMemory();
    openLoaded = true;
    for (const sc of scopes()) {
      const pending = new Map();
      for (const m of loadMarkers(sc)) { if (m.phase === 'start') pending.set(m.id, m); else pending.delete(m.id); }
      if (!pending.size) continue;
      const counts = new Map(); let last = new Map();
      for (const e of loadIndex(sc)) if (pending.has(e.browserSession)) { if (!T.isFitEntry(e)) counts.set(e.browserSession, (counts.get(e.browserSession) || 0) + 1); last.set(e.browserSession, Math.max(last.get(e.browserSession) || 0, Number(e.lastAt) || Number(e.at) || 0)); } // a session counts the agent's actions; a fit only moves its last instant
      for (const m of pending.values()) {
        const k = BS.sessionKey(m.browserKey, sc);
        const prev = openSessions.get(k);
        // two starts for one key on disk (a crash between them): the newer is the one still open; the older is ended
        if (prev && prev.at > m.at) { endOpen(sc, m, 'restart', counts.get(m.id) || 0, Math.max(m.at, last.get(m.id) || 0)); continue; }
        if (prev) endOpen(sc, prev, 'restart', prev.count, Math.max(prev.at, prev.lastAt || 0));
        openSessions.set(k, { ...m, scope: sc, count: counts.get(m.id) || 0, lastAt: last.get(m.id) || 0, fromDisk: true });
      }
    }
  }
  function sayMarker(m) {
    bc({ type: 'browser-sessions-updated', browserKey: m.browserKey, profileId: m.profileId || null, marker: m });
    // `late`: the mark is of the PAST — its act waited for the record, or (主开发 r15360) it is an end this start's own check writes at the browser's last known moment (`restart`): its card takes its own place, never the end of a chat drawn before
    try { onSession?.(m, { late: (!!first && first.homing === true) || m.reason === 'restart' }); } catch (e) { log.warn?.(`[browser-trace] session hook failed: ${e && e.message}`); }
  }
  /** Open the session of (browser key, scope) unless one is open; answers it. */
  function startSession({ browserKey, profileId = null, webuiSessionId = null, why = null, at = null, holder = null, recorded = null } = {}) {
    // BROWSE YOURSELF (B-6ae8): the gate widens ONLY for the user's own browsing — a `hu-` key, `holder: 'user'`, on a
    // named profile's scope (never a chat card: chatCardsFor refuses the key and skips the holder)
    const human = holder === 'user' && HM.isHumanKey(browserKey) && B.isProfileId(profileId);
    if (!human && !/^bk-[0-9a-f]{8}(\.\d{1,4})?$/.test(String(browserKey || ''))) return null;
    // the trace switch OFF means nothing is recorded — no new session either (an open one still ends: its end is written)
    if (!enabled()) return null;
    if (reading()) { hold(() => startSession({ browserKey, profileId, webuiSessionId, why, at, holder, recorded })); return null; }
    ensureOpenLoaded();
    const scope = profileId || T.EPHEMERAL_SCOPE;
    const k = BS.sessionKey(browserKey, scope);
    const had = openSessions.get(k);
    if (had) { if (webuiSessionId && !had.webuiSessionId) had.webuiSessionId = webuiSessionId; return had; }
    let label = null; try { label = profileId && keeper && typeof keeper.profile === 'function' ? (keeper.profile(profileId) || {}).label || null : null; } catch { label = null; }
    const m = BS.markerFor({ phase: 'start', id: BS.mintSessionId(crypto.randomBytes(4).toString('hex')), browserKey, profileId, webuiSessionId: human ? null : webuiSessionId, label, at: at || clock(), reason: why, ...(human ? { holder: 'user', recorded: recorded === true } : {}) });
    appendMarker(scope, m);
    const o = { ...m, scope, count: 0, lastAt: 0 };
    openSessions.set(k, o);
    log.log?.(`[browser-trace] browser session ${m.id} started: ${browserKey} on ${profileId || 'its own browser'}${why ? ` (${why})` : ''}`);
    sayMarker(m);
    return o;
  }
  function endOpen(scope, o, reason, count, at) {
    const m = BS.markerFor({ phase: 'end', id: o.id, browserKey: o.browserKey, profileId: o.profileId || null, webuiSessionId: o.webuiSessionId || null, label: o.label || null, at, count, durationMs: Math.max(0, at - o.at), reason, ...(o.holder === 'user' ? { holder: 'user' } : {}) });
    appendMarker(scope, m);
    log.log?.(`[browser-trace] browser session ${o.id} ended (${reason}): ${o.browserKey} on ${o.profileId || 'its own browser'}, ${count} action(s)`);
    sayMarker(m);
    return m;
  }
  /** an end whose start may stand among marks that were NOT READ (a stop before the record is home, a list the disk refused): it has no
   *  session to end, so it is not recorded — said once a browser, by ids; the next start ends what it finds open (`restart`) */
  const endsUnread = new Set();
  function endNotRecorded(scope, browserKey, reason) {
    if (first) loadMarkers(scope);
    const code = markersFailed.get(scope), k = `${scope}${browserKey ? `, ${browserKey}` : ''}`;
    if (!code || endsUnread.has(k)) return;
    endsUnread.add(k);
    log.warn?.(`[browser-trace] the end of a browser session on ${k} may not be recorded (${reason}) — its marks were not read (${code}); the next start ends what it finds open`);
  }
  /** Close the open session of (browser key, scope) — `reason` ∈ BS.END_REASONS. */
  function endSession({ browserKey, profileId = null, reason = 'stopped', at = null } = {}) {
    if (reading()) { hold(() => endSession({ browserKey, profileId, reason, at })); return null; }
    ensureOpenLoaded();
    const scope = profileId || T.EPHEMERAL_SCOPE;
    const k = BS.sessionKey(browserKey, scope);
    const o = openSessions.get(k); gone.delete(k);
    if (!o) { endNotRecorded(scope, browserKey, reason); return null; }
    openSessions.delete(k);
    return endOpen(scope, o, reason, o.count, at || clock());
  }
  /** row B-8656 (主开发 r18328 b): THE BROWSER OF `key` GOES ALONG with the conversation begun in its window; the one before was let go `at`. Its sessions end there, its helpers' too, and what the next one does opens one of its own.
   *  A step that was on its way then is still the one's before (`gone`). Said while that conversation stands in its window, so the card of the end is drawn in its chat. */
  const gone = new Map();   // sessionKey → the session that ended so
  function wentOn(key, at) {
    if (reading()) { hold(() => wentOn(key, at)); return; }
    ensureOpenLoaded();
    for (const [k, o] of [...openSessions]) if (!o.holder && o.at <= at && B.parentKeyOf(String(o.browserKey || '')) === key) { endSession({ browserKey: o.browserKey, profileId: o.profileId || null, reason: 'went-on', at }); gone.set(k, { ...o, until: at }); if (gone.size > 256) gone.delete(gone.keys().next().value); }
  }
  /** The open session an entry of this tap belongs to — an action with none opens one (it is its own session). `at`: when it began */
  function sessionForTap(tp, at = Infinity) {
    const bk = tp.browserKey || tp.wantKey || null;
    if (!bk) return null;
    { const g = gone.get(BS.sessionKey(bk, tp.profileId || T.EPHEMERAL_SCOPE)); if (g && at <= g.until) return g; }
    if (tp.human) return startSession({ browserKey: bk, profileId: tp.profileId || null, why: 'action', holder: 'user', recorded: true }); // BROWSE YOURSELF: his own session
    return startSession({ browserKey: bk, profileId: tp.profileId || null, webuiSessionId: tp.sessionId || null, why: 'action' });
  }

  // ── the tap listener ──
  function tapState(key, { sessionId, profileId, browserKey, target }) {
    // `ops` = every command / result record of an agent OPERATION (traced or not — `eval` is an observation to the trace,
    // an operation to a takeover), bounded: PURE browser-interrupt.inFlightAt reads it at the takeover instant
    // lane trace-fits: `lastCmd` = the last TRACED command on this tap (what a fit must not be separated from its run by),
    // `lastFit` = the fit row written last (the run a fit may fold into), `lastFitCmdId` = the command that wrote it
    return { key, sessionId, profileId: profileId || null, browserKey: browserKey || null, target, untap: null, pending: new Map(), frames: [], lastUrl: '', ended: false, timers: new Set(), entries: 0, ops: [], lastCmd: null, lastFit: null, lastFitCmdId: null };
  }
  /** lane J: the page size a frame shows — the picture's own size + the relay's page reading (src/browser-stream.js). */
  function pageOf(msg, relay) {
    const pic = typeof msg.data === 'string' ? S.jpegSize(msg.data) : null;
    const v = relay && relay.viewport && relay.viewport.ok ? relay.viewport : null;
    const md = msg.metadata || {};
    return S.frameGeometry({ picW: pic ? pic.width : 0, picH: pic ? pic.height : 0, page: v, meta: Number(md.deviceWidth) > 0 ? { width: Number(md.deviceWidth), height: Number(md.deviceHeight) } : null });
  }
  function onRecord(tp, msg, relay = null) {
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'tap-end') { tp.ended = true; for (const p of [...tp.pending.values()]) finalizeNow(tp, p, 'the stream ended'); if (taps.get(tp.key) === tp) taps.delete(tp.key); for (const t of tp.timers) clearTimeout(t); return; }
    // 主开发 r15416 (c): THE RELAY MOVED to the driver that serves its session now — told before anything of the new stream. Every step in flight
    // ends here: one whose after picture is owed gets none (a picture of the OLD tab that came after its result stays its after), one whose
    // result never came is written; the kept frames and the address go, so the first step of the new driver takes no old tab as its before (r15455 (4): the ring a takeover reads too — a command the old driver never answered was named «interrupted» for five minutes)
    if (msg.type === 'tap-moved') { for (const p of [...tp.pending.values()]) { if (!p.afterDone && !p.since.length) { p.afterDone = true; p.after = null; p.afterSame = false; } finalizeNow(tp, p, 'another driver serves the session'); } tp.frames.length = 0; tp.ops.length = 0; tp.lastUrl = ''; return; }
    if (msg.type === 'url' && typeof msg.url === 'string') { tp.lastUrl = msg.url; return; }
    // row B-8b15 (主开发 r8038): a press the hub did not judge — its note waits for the driver's next command of that verb (≤ 15 s)
    if (msg.type === 'cover-note') { tp.coverNote = { action: String(msg.action || '').toLowerCase(), cover: msg.cover && typeof msg.cover === 'object' ? msg.cover : null, at: now() }; return; }
    if (msg.type === 'frame') {
      const rec = { at: now(), seq: Number.isFinite(msg.seq) ? msg.seq : tp.frames.length ? (tp.frames[tp.frames.length - 1].seq || 0) + 1 : 1, meta: T.frameMeta(msg, pageOf(msg, relay)), data: typeof msg.data === 'string' ? msg.data : '' };
      tp.frames.push(rec);
      if (tp.frames.length > T.FRAME_RING) tp.frames.splice(0, tp.frames.length - T.FRAME_RING);
      for (const p of tp.pending.values()) if (p.resultAt && !p.afterDone) { p.since.push({ at: rec.at, seq: rec.seq, rec }); checkAfter(tp, p); }
      return;
    }
    // the owner's ruling (2026-09-27): EVERY operation's command / result lands on the ring a takeover reads (bounded)
    if ((msg.type === 'command' || msg.type === 'result') && msg.id != null) INT.noteRecord(tp.ops, { kind: msg.type, id: msg.id, action: msg.action, at: now() });
    if (msg.type === 'command') {
      if (!T.isTracedCommand(msg)) return;
      if (tp.pending.size >= T.PENDING_CAP) { const oldest = tp.pending.keys().next().value; finalizeNow(tp, tp.pending.get(oldest), 'too many actions in flight'); }
      const before = tp.frames.length ? tp.frames[tp.frames.length - 1] : null;
      // lane trace-fits: the traced command BEFORE this one (a fit folds into its run only when that is the run's own last fit)
      const prevCmd = tp.lastCmd;
      tp.lastCmd = { id: msg.id, action: String(msg.action || '').toLowerCase(), at: now() };
      // row B-8b15: the step's cover — the hub's own refused step carries it; a driver's press takes the waiting note of its verb
      const noteFits = !!(tp.coverNote && tp.coverNote.action === tp.lastCmd.action && now() - tp.coverNote.at <= 15000);
      const coverNow = msg.cover && typeof msg.cover === 'object' ? msg.cover : noteFits ? tp.coverNote.cover : null;
      if (noteFits) tp.coverNote = null;
      tp.pending.set(msg.id, { cover: coverNow, id: msg.id, command: msg, at: now(), before, kind: T.classifyAction(msg.action), resultAt: 0, result: null, since: [], afterDone: false, after: null, afterSame: false, box: null, boxWhy: null, boxDone: false, url: tp.lastUrl, prevCmd });
      return;
    }
    if (msg.type === 'result') {
      const p = tp.pending.get(msg.id);
      if (!p) return;
      p.result = msg; p.resultAt = now();
      const sel = p.kind === 'target' ? T.selectorOf(msg.params || p.command.params) : null;
      if (sel) probeBox(tp, p, sel); else p.boxDone = true;
      const t = setTimeout(() => { tp.timers.delete(t); if (!p.afterDone) checkAfter(tp, p, true); }, T.AFTER_MAX_MS + 20);
      if (t.unref) t.unref();
      tp.timers.add(t);
      checkAfter(tp, p);
    }
  }
  function checkAfter(tp, p, timedOut = false) {
    if (p.afterDone) return;
    const pick = T.afterFramePick({ resultAt: p.resultAt, frames: p.since, beforeSeq: p.before ? p.before.seq : null, now: timedOut ? p.resultAt + T.AFTER_MAX_MS : now() });
    if (pick.pick === 'wait') return;
    p.afterDone = true;
    if (pick.index >= 0) { p.after = p.since[pick.index].rec; p.afterSame = !!pick.same; }
    else { p.after = p.before; p.afterSame = true; }
    maybeFinalize(tp, p);
  }
  function probeBox(tp, p, selector) {
    const r = rt();
    if (!r || typeof r.exec !== 'function') { p.boxWhy = 'no runtime to ask'; p.boxDone = true; maybeFinalize(tp, p); return; }
    const tg = tp.target || {};
    const ns = tg.kind === 'ephemeral' ? null : tg.ns;
    // naive study 2: a profile's probe runs under the lease's session over the keeper browser's CDP url
    // (keeper.leaseCliOpts) — never with the profile directory, which would start a second Chrome on it
    const optsP = tg.kind === 'ephemeral' ? Promise.resolve({ extraEnv: S.pairsToEnv(tg.envPairs || []) })
      : Promise.resolve(keeper && typeof keeper.leaseCliOpts === 'function' ? keeper.leaseCliOpts(tg.profileId, String(tg.sessionName || '').replace(/^vs-/, '')) : null);
    optsP.then((o) => { if (!o) throw new Error('the browser answered no CDP url — nothing to probe without starting a second browser'); return r.exec(ns, ['get', 'box', selector], { ...o, timeout: T.BOX_PROBE_TIMEOUT_MS }); }).then((res) => {
      const box = T.boxFromProbe(res && res.json);
      if (box) p.box = box; else p.boxWhy = (res && (res.error || (res.json && res.json.error) || res.stderr || '').toString().trim().slice(0, 200)) || 'the element box was not answered';
    }).catch((e) => { p.boxWhy = String(e && e.message || e).slice(0, 200); }).finally(() => { p.boxDone = true; maybeFinalize(tp, p); });
  }
  function maybeFinalize(tp, p) { if (p.afterDone && p.boxDone && !p.written) finalize(tp, p); }
  function finalizeNow(tp, p, why) { if (p.written) return; if (!p.afterDone) { p.afterDone = true; p.after = p.since.length ? p.since[p.since.length - 1].rec : p.before; p.afterSame = !p.since.length; } if (!p.boxDone) { p.boxDone = true; p.boxWhy = p.boxWhy || why; } finalize(tp, p); }
  function finalize(tp, p) {
    p.written = true;
    tp.pending.delete(p.id);
    if (reading()) { holdStep(tp, p); return; }   // the record is still being read: the step waits for it, in its order
    const id = T.mintEntryId(crypto.randomBytes(6).toString('hex'));
    const scope = tp.profileId || T.EPHEMERAL_SCOPE;
    // B-574d: nothing here touches the disk — the step is in memory and on the page in this turn; its pictures' bytes, its own file and
    // its line are ONE job of the lane (its order there). Past the lane's bound the step keeps everything but its pictures, and says so
    const pics = [];
    let lost = false;
    const writeFrame = (rec, which, entryId = id) => {
      if (!rec || !rec.data || lost) return null;
      const file = `${entryId}-${which}.jpg`, buf = Buffer.from(rec.data, 'base64');
      pics.push({ file, buf });
      return { file, bytes: buf.length, ...rec.meta, at: rec.at };
    };
    const position = T.positionOf({ kind: p.kind, params: p.command.params, box: p.box, boxWhy: p.boxWhy });
    const bs = sessionForTap(tp, p.at); // 2026-09-27: the browser session this action belongs to (an action with none opens one)
    const isFit = String(p.command.action || '').toLowerCase() === T.FIT_ACTION;
    const said = (entry, replaced) => {
      if (!tp.childKey && !tp.holder && !(bs && bs.until)) { try { bridge?.broadcastTo?.(tp.sessionId, tp.profileId, { type: 'trace', entry, ...(replaced ? { replaced: true } : {}) }); } catch { /* optional */ } } // a sub-agent's browser has no live view of its own; row B-98ea unit 2c: a holder's step never rides the profile-wide sessionless send
      bc({ type: 'browser-trace-appended', sessionId: tp.sessionId, profileId: tp.profileId, browserKey: tp.browserKey, entry: { id: entry.id, at: entry.at, action: entry.action, kind: entry.kind, text: entry.text, ok: entry.ok, scope, browserSession: entry.browserSession, ...(isFit ? { n: entry.n, lastAt: entry.lastAt } : {}), ...(replaced ? { replaced: true } : {}) } });
    };
    const nowOf = (e) => { const h = byId.get(e.id); return h ? h.entry : e; };   // the step as it stands now (a later re-fit may have taken the run's place)
    // lane trace-fits (F1, the owner 2026-10-01): a re-fit of the live view landing within FIT_COALESCE_MS of this tap's
    // last fit, with no other traced action between, REPLACES that run — the run keeps its id, its first instant and its
    // first before frame, takes this fit's geometry and after frame (a NEW file: a client may hold the old one cached
    // under the same URL), counts it; the superseded after frame is unlinked by the same job, never left for the sweep
    const run = isFit ? tp.lastFit : null;
    const between = p.prevCmd && !(run && p.prevCmd.id === tp.lastFitCmdId) ? p.prevCmd : null;
    const v = isFit ? T.fitCoalesceVerdict(run, { action: T.FIT_ACTION, at: p.at, browserKey: tp.browserKey, scope }, { now: p.at, between }) : null;
    if (v && v.coalesce) {
      const rid = run.id;
      const n = T.fitCount(run) + 1;
      lost = noRoom(bytesOf(p.after), !!run.after);
      const after = p.after && p.after.data ? writeFrame(p.after, `after-${n}`, rid) : null;
      const fresh = T.entryFor({ id: rid, at: p.at, sessionId: tp.sessionId, browserKey: tp.browserKey, profileId: tp.profileId, browserSession: run.browserSession || (bs ? bs.id : null), command: p.command, result: p.result, position, before: null, after, afterSame: false, url: tp.lastUrl || p.url || null, holder: tp.human ? 'user' : null });
      const entry = T.coalesceFits(run, fresh);
      // a new picture past the bound: the run keeps the one it had (coalesceFits), and nothing is said; a side with none left says so — and
      // what the run said before stays, of the sides that still have none
      const gone = ['before', 'after'].filter((w) => !entry[w] && ((run.framesLost && run.framesLost.which.includes(w)) || ((lost || (p.after && p.after.lost)) && w === 'after')));
      if (gone.length) entry.framesLost = { at: run.framesLost ? run.framesLost.at : now(), why: 'storage', which: gone };
      if (bs) bs.lastAt = Math.max(bs.lastAt || 0, entry.lastAt);
      replaceIndex(scope, entry, { file: true, pics, old: run.after || null, oldSame: !!run.afterSame, said: () => said(nowOf(entry), true) });
      tp.lastFit = entry; tp.lastFitCmdId = p.id;
      said(entry, true);
      return;
    }
    lost = noRoom(bytesOf(p.before) + (p.afterSame && p.after === p.before ? 0 : bytesOf(p.after)));
    const before = writeFrame(p.before, 'before');
    const after = p.afterSame && p.after === p.before ? (before ? { ...before, file: before.file } : null) : writeFrame(p.after, 'after');
    const entry = T.entryFor({ cover: p.cover || null, id, at: p.at, sessionId: tp.sessionId, browserKey: tp.browserKey, profileId: tp.profileId, browserSession: bs ? bs.id : null, command: p.command, result: p.result, position, before, after, afterSame: p.afterSame, url: tp.lastUrl || p.url || null, holder: tp.human ? 'user' : null, job: typeof keeper?.jobOf === 'function' ? keeper.jobOf(tp.browserKey) : null });
    const none = ['before', 'after'].filter((w) => p[w] && (p[w].lost || (lost && p[w].data)));   // `lost`: a picture left behind while the step waited for the record (holdStep)
    if (none.length) entry.framesLost = { at: now(), why: 'storage', which: none };
    if (bs) { if (!isFit) bs.count++; bs.lastAt = Math.max(bs.lastAt || 0, entry.at); } // a session counts the agent's actions; a fit rides beside
    appendIndex(scope, entry, { file: true, pics, said: () => said(nowOf(entry), true) });
    tp.entries++;
    tp.lastFit = isFit ? entry : null; tp.lastFitCmdId = isFit ? p.id : null;
    said(entry, false);
  }

  // ── arming ──
  /**
   * Arm ONE tap: a named profile's (`profileId`) or — `profileId` null — the
   * session's own EPHEMERAL browser (`S.EPHEMERAL_REF`: never whatever pane is
   * the session's default, which would file an attachment's actions under the
   * `ephemeral` scope). A tap never STARTS a browser: a profile must be live,
   * and an ephemeral one must be `ready` in the keeper (asking its stream
   * status with no daemon would make the CLI launch one). Concurrent callers
   * share the one arming (`tp.arming`) — the keeper's verb waits on it.
   */
  function watch({ sessionId, profileId = null, browserKey = null, child = false } = {}) {
    if (!enabled()) return Promise.resolve(offRefusal());
    if (!bridge || typeof bridge.tap !== 'function') return Promise.resolve({ ok: false, code: 'unavailable', error: 'the stream bridge is not wired' });
    if (!sessionId) return Promise.resolve({ ok: false, code: 'bad-request', error: 'a session id is required' });
    const childKey = !profileId && child && B.isChildKey(browserKey) ? String(browserKey) : null;
    const key = tapKey(sessionId, profileId, childKey);
    const had = taps.get(key);
    if (had) return had.arming ? had.arming.then((r) => (r && r.ok ? { ...r, already: true } : r)) : Promise.resolve({ ok: true, key, already: true });
    // a tap never STARTS a browser — a named profile must already be live
    if (profileId && keeper) { const rec = keeper.browserOf(profileId); if (!rec || rec.state !== 'ready') return Promise.resolve({ ok: false, code: 'not-live', error: `profile ${profileId} has no live browser to trace` }); }
    // lane H: an ephemeral tap needs its HOLDER ROW (the keeper's one representation — ready, not a sub-agent's)
    if (!profileId && keeper && browserKey && typeof keeper.holdersFor === 'function') { const held = keeper.holdersFor(browserKey).some((r) => r.ephemeral && !!r.child === !!childKey && r.browserKey === browserKey); if (!held) return Promise.resolve({ ok: false, code: 'not-live', error: `the ephemeral browser of ${browserKey} is not running — nothing to trace` }); }
    const tp = tapState(key, { sessionId, profileId, browserKey: null, target: null });
    tp.childKey = childKey;
    tp.wantKey = browserKey ? String(browserKey) : null; // r2 L5: the key a status names before the relay says it
    taps.set(key, tp);
    tp.arming = arm(tp, key, sessionId, profileId).finally(() => { tp.arming = null; });
    return tp.arming;
  }
  async function arm(tp, key, sessionId, profileId) {
    let r;
    // the ref: a named profile's id, a sub-agent's `~child:<key>` (its OWN browser, naive study 2), else the session's own ephemeral
    const ref = profileId || (tp.childKey ? S.childRefFor(tp.childKey) : S.EPHEMERAL_REF);
    // r2 L5: every failed arming is recorded for the backoff AND said (once) to the clients
    const failArm = (code, error) => { const at = now(); armFailedAt.set(key, at); sayTapStatus(tp, 'arm_failed', { at, error }); return { ok: false, code, error }; };
    try { r = await bridge.tap(sessionId, ref, (msg, _text, relay) => onRecord(tp, msg, relay)); } catch (e) { if (taps.get(key) === tp) taps.delete(key); return failArm('internal', String(e && e.message)); } // lane J: the relay rides along (its page reading stamps the frame)
    if (!r || !r.ok) { if (taps.get(key) === tp) taps.delete(key); try { r && r.untap && r.untap(); } catch { /* */ } return failArm((r && r.code) || 'refused', (r && r.error) || 'tap refused'); }
    armFailedAt.delete(key);
    // disarmed while it was connecting (the browser stopped, the lease went): let the relay go
    if (taps.get(key) !== tp) { try { r.untap && r.untap(); } catch { /* */ } return { ok: false, code: 'ended', error: 'disarmed while the tap was connecting' }; }
    tp.untap = r.untap;
    const relay = bridge._relays ? [...bridge._relays.values()].find((x) => x.key === r.key) : null;
    tp.browserKey = relay ? relay.browserKey : (tp.childKey || null);
    tp.target = relay ? relay.target : (r.target || null);
    if (tp.ended) { taps.delete(key); return failArm('ended', 'the stream ended at once'); }
    sayTapStatus(tp, 'armed');
    log.log?.(`[browser-trace] tracing ${sessionId} on ${profileId || (tp.childKey ? 'its sub-agent browser ' + tp.childKey : 'its ephemeral browser')}`);
    return { ok: true, key };
  }
  /**
   * BROWSE YOURSELF (B-6ae8, the owner 3/4): the tap on the USER's own browsing (his relay, scope = the profile) — armed
   * while a window of his holds his tab (the keeper's `human-start` / `human-driving`), only when the trace is on AND the
   * profile records his actions (`recordMine`, default on); disarmed when he goes away / ends, or the switch goes off.
   * His acts arrive as the bridge's synthetic command/result pairs; the address row's own commands mirror by themselves.
   */
  function watchHuman({ key, profileId } = {}) {
    if (!enabled()) return Promise.resolve(offRefusal());
    if (!bridge || typeof bridge.tapHuman !== 'function') return Promise.resolve({ ok: false, code: 'unavailable', error: 'the stream bridge is not wired' });
    const p = keeper && typeof keeper.profile === 'function' ? keeper.profile(profileId) : null;
    if (!p || !HM.recordsMine(p)) return Promise.resolve({ ok: false, code: 'record_mine_off', error: 'this profile does not record your own actions' });
    const k = 'human:' + key;
    const had = taps.get(k);
    if (had) return had.arming ? had.arming.then((r) => (r && r.ok ? { ...r, already: true } : r)) : Promise.resolve({ ok: true, key: k, already: true });
    const tp = tapState(k, { sessionId: null, profileId, browserKey: key, target: null });
    tp.human = true;
    taps.set(k, tp);
    tp.arming = (async () => {
      let r;
      try { r = await bridge.tapHuman(key, (msg, _text, relay) => onRecord(tp, msg, relay)); } catch (e) { r = { ok: false, code: 'internal', error: String(e && e.message) }; }
      if (!r || !r.ok) { if (taps.get(k) === tp) taps.delete(k); try { r && r.untap && r.untap(); } catch { /* */ } return { ok: false, code: (r && r.code) || 'refused', error: (r && r.error) || 'tap refused' }; }
      if (taps.get(k) !== tp) { try { r.untap && r.untap(); } catch { /* */ } return { ok: false, code: 'ended', error: 'disarmed while the tap was connecting' }; }
      tp.untap = r.untap;
      tp.target = r.target || null;
      log.log?.(`[browser-trace] recording the user's own browsing of ${profileId} (${key})`);
      return { ok: true, key: k };
    })().finally(() => { tp.arming = null; });
    return tp.arming;
  }
  /** row B-98ea unit 2c (r8718 line 1, moved from 2b): THE HOLDER TAP — a linked VibeSpace's holder's own acts on this profile, recorded
   *  in the person's own tap's shape: its relay `holder:<key>|<profile>`, armed while the keeper holds that holder's lease (its attach,
   *  a browser ready again, a restart's adoption) and let go at its detach / lease drop / browser stop. Its steps are said only by the
   *  hub-wide record (`browser-trace-appended`, keyed by its browserKey) — never by the profile-wide live send (a sessionless send
   *  reaches every sessionless window of that profile: the person's own, another holder's). Its writes are the recorder's own. */
  const holderTapKey = (hk, pid) => `holder:${hk}|${pid}`;
  const holderLeaseLive = (bk, pid) => { try { return !!(keeper && typeof keeper.holderLive === 'function' && keeper.holderLive(bk, pid)); } catch { return false; } };
  function watchHolder({ holderKey, profileId } = {}) {
    if (!enabled()) return Promise.resolve(offRefusal());
    if (!bridge || typeof bridge.tapHolder !== 'function') return Promise.resolve({ ok: false, code: 'unavailable', error: 'the stream bridge is not wired' });
    const k = holderTapKey(holderKey, profileId);
    const had = taps.get(k);
    if (had) return had.arming ? had.arming.then((r) => (r && r.ok ? { ...r, already: true } : r)) : Promise.resolve({ ok: true, key: k, already: true });
    const tp = tapState(k, { sessionId: null, profileId, browserKey: holderKey, target: null });
    tp.holder = true;
    taps.set(k, tp);
    tp.arming = (async () => {
      let r;
      try { r = await bridge.tapHolder(holderKey, profileId, (msg, _text, relay) => onRecord(tp, msg, relay)); } catch (e) { r = { ok: false, code: 'internal', error: String(e && e.message) }; }
      if (!r || !r.ok) { if (taps.get(k) === tp) taps.delete(k); try { r && r.untap && r.untap(); } catch { /* */ } return { ok: false, code: (r && r.code) || 'refused', error: (r && r.error) || 'tap refused' }; }
      if (taps.get(k) !== tp) { try { r.untap && r.untap(); } catch { /* */ } return { ok: false, code: 'ended', error: 'disarmed while the tap was connecting' }; }
      tp.untap = r.untap;
      tp.target = r.target || null;
      log.log?.(`[browser-trace] recording the linked holder ${holderKey} on ${profileId}`);
      return { ok: true, key: k };
    })().finally(() => { tp.arming = null; });
    return tp.arming;
  }
  function unwatchKey(k) {
    armFailedAt.delete(k); armFailSaid.delete(k);
    const tp = taps.get(k);
    if (!tp) return false;
    for (const p of [...tp.pending.values()]) finalizeNow(tp, p, 'tracing stopped');
    for (const t of tp.timers) clearTimeout(t);
    taps.delete(k);
    try { tp.untap?.(); } catch { /* */ }
    return true;
  }
  const unwatchHuman = (key) => unwatchKey('human:' + key);
  const unwatchHolder = (holderKey, profileId) => unwatchKey(holderTapKey(holderKey, profileId));   // row B-98ea unit 2c
  function unwatch({ sessionId, profileId = null, childKey = null } = {}) {
    const key = tapKey(sessionId, profileId, childKey);
    armFailedAt.delete(key); armFailSaid.delete(key);
    const tp = taps.get(key);
    if (!tp) return false;
    for (const p of [...tp.pending.values()]) finalizeNow(tp, p, 'tracing stopped');
    for (const t of tp.timers) clearTimeout(t);
    taps.delete(key);
    try { tp.untap?.(); } catch { /* */ }
    return true;
  }
  /** Arm a tap for every lease on a profile whose browser is live (attach / browser-ready / boot). */
  function armProfile(profileId) {
    if (!keeper) return Promise.resolve([]);
    const ps = [];
    for (const l of keeper.leasesOn(profileId)) {
      if (l.sessionId) ps.push(watch({ sessionId: l.sessionId, profileId }).catch(() => null));
      else if (l.peer && holderLeaseLive(l.browserKey, profileId)) ps.push(watchHolder({ holderKey: l.browserKey, profileId }).catch(() => null));   // row B-98ea unit 2c
    }
    return Promise.all(ps);
  }
  /** Lane H: the tap on a conversation's managed EPHEMERAL browser (scope
   *  `ephemeral`) — armed on its `browser-ready`, re-armed on a `verb` when no
   *  tap holds it; a sub-agent's ephemeral is not its session's pane. */
  /** Naive study 2 (finding 4): a SUB-AGENT's ephemeral browser is recorded too ("no recorded actions" under every
   *  helper's command: nobody was viewing) — its own tap, `~child:<key>`, never a live view. */
  function armEphemeral(ev) {
    if (!ev.sessionId) return Promise.resolve(null);
    return watch({ sessionId: ev.sessionId, profileId: null, browserKey: ev.browserKey || null, child: !!ev.child }).catch(() => null);
  }
  /** VERIFY r1 L1: THE ARM WAIT BELONGS TO THE VERB THAT STARTED THE BROWSER. A `verb` on an already-live browser
   *  arms only when NO tap holds it — never joining an arming another event started (a tap stuck arming used to
   *  hold EVERY verb for the whole wait: 3150 / 3098 / 3108 ms on 0.38.1) — and not within ARM_RETRY_MS of a
   *  FAILED arming of the same key (a failed tap was deleted and every next verb re-armed and waited again). A
   *  `browser-ready` (a NEW browser) always arms. */
  function armOnVerb(ev) {
    if (!ev.sessionId) return null;
    const key = tapKey(ev.sessionId, null, ev.child && B.isChildKey(ev.browserKey) ? ev.browserKey : null);
    if (taps.has(key)) return null;
    const failed = armFailedAt.get(key);
    // r2 L5: inside the backoff this verb is not recorded — said once per failure (a no-op when the failure already was)
    if (failed != null && now() - failed < ARM_RETRY_MS) { sayTapStatus({ key, sessionId: ev.sessionId, profileId: null, wantKey: ev.browserKey || null, childKey: ev.child && B.isChildKey(ev.browserKey) ? ev.browserKey : null }, 'arm_failed', { at: failed, error: 'the last arming failed' }); return null; }
    return armEphemeral(ev);
  }
  /** Every event answers a promise when it ARMS a tap — the keeper holds the
   *  verb that caused it until the tap is connected (bounded, lane H). */
  /** 2026-09-27: the SESSION half of a lease event — a grant / a launch / a join opens (per holder), a release closes
   *  (after the taps finalized what was in flight, so the last actions carry the session they happened in); an IDLE
   *  stop closes nothing. Sessions are recorded whether or not the trace is on (they are small, and say what ran). */
  function sessionsOnEvent(ev) {
    // BROWSE YOURSELF (B-6ae8): the user's own browsing is a session of the PROFILE's scope — its start names whether his
    // actions are recorded (the trace on AND the profile's "Also record my own actions"); its end names why
    if (ev.kind === 'human-start') { const p = keeper && keeper.profile ? keeper.profile(ev.profileId) : null; startSession({ browserKey: ev.key, profileId: ev.profileId, why: 'browse', holder: 'user', recorded: enabled() && HM.recordsMine(p) }); return; }
    if (ev.kind === 'human-end') { endSession({ browserKey: ev.key, profileId: ev.profileId, reason: BS.END_REASONS.includes(ev.reason) ? ev.reason : 'released' }); return; }
    if (ev.kind === 'human-driving' || ev.kind === 'human-away') return;
    const reason = BS.endReasonFor(ev);
    if (ev.ephemeral) {
      if (!ev.browserKey) return;
      if (ev.kind === 'browser-ready' || ev.kind === 'verb') startSession({ browserKey: ev.browserKey, profileId: null, webuiSessionId: ev.sessionId || null, why: ev.kind === 'verb' ? 'verb' : 'launch' });
      else if (reason) endSession({ browserKey: ev.browserKey, profileId: null, reason });
      return;
    }
    if (!ev.profileId) return;
    if (ev.kind === 'attach') startSession({ browserKey: ev.browserKey, profileId: ev.profileId, webuiSessionId: ev.sessionId || null, why: 'attach' });
    else if (ev.kind === 'browser-ready') { for (const l of keeper ? keeper.leasesOn(ev.profileId) : []) startSession({ browserKey: l.browserKey, profileId: ev.profileId, webuiSessionId: l.sessionId || null, why: 'launch' }); }
    else if ((ev.kind === 'detach' || ev.kind === 'lease-dropped') && reason) endSession({ browserKey: ev.browserKey, profileId: ev.profileId, reason });
    else if (ev.kind === 'browser-stopped' && reason) { if (reading()) { hold(() => sessionsOnEvent(ev)); return; } ensureOpenLoaded(); for (const o of [...openSessions.values()]) if (o.profileId === ev.profileId) endSession({ browserKey: o.browserKey, profileId: ev.profileId, reason }); endNotRecorded(ev.profileId, null, reason); }
  }
  function onLeaseEvent(ev) {
    if (!ev) return null;
    const out = leaseTaps(ev);
    try { sessionsOnEvent(ev); } catch (e) { log.warn?.(`[browser-trace] session bookkeeping failed on ${ev.kind}: ${e && e.message}`); }
    return out;
  }
  function leaseTaps(ev) {
    // BROWSE YOURSELF (B-6ae8): his tap follows his window — armed while one holds his tab, never while he is away
    if (ev.kind === 'human-start' || ev.kind === 'human-driving') return ev.key ? watchHuman({ key: ev.key, profileId: ev.profileId }).catch(() => null) : null;
    if (ev.kind === 'human-away' || ev.kind === 'human-end') { if (ev.key) unwatchHuman(ev.key); return null; }
    if (ev.kind === 'profile-updated' && ev.changed && ev.changed.recordMine) {
      const h = keeper && typeof keeper.humanOf === 'function' ? keeper.humanOf(ev.profileId) : null;
      if (h && ev.changed.recordMine.now && h.state === 'driving') watchHuman({ key: h.browserKey, profileId: ev.profileId }).catch(() => { });
      else if (h && !ev.changed.recordMine.now) unwatchHuman(h.browserKey);
      return null;
    }
    if (ev.ephemeral) {
      if (ev.kind === 'browser-ready') return armEphemeral(ev);
      if (ev.kind === 'verb') return armOnVerb(ev);
      if ((ev.kind === 'browser-stopped' || ev.kind === 'lease-dropped' || ev.kind === 'detach') && ev.sessionId) unwatch({ sessionId: ev.sessionId, profileId: null, childKey: ev.child && B.isChildKey(ev.browserKey) ? ev.browserKey : null });
      return null;
    }
    if (ev.kind === 'attach') { const p = ev.sessionId ? watch({ sessionId: ev.sessionId, profileId: ev.profileId }).catch(() => null) : ev.browserKey && holderLeaseLive(ev.browserKey, ev.profileId) ? watchHolder({ holderKey: ev.browserKey, profileId: ev.profileId }).catch(() => null) : null;   // row B-98ea unit 2c: a linked holder's attach arms its tap
 maybeStartRecording(ev.profileId, ev.browserKey, ev.sessionId).catch(() => { }); return p; }
    else if (ev.kind === 'browser-ready') { const p = armProfile(ev.profileId); for (const l of keeper ? keeper.leasesOn(ev.profileId) : []) maybeStartRecording(ev.profileId, l.browserKey, l.sessionId).catch(() => { }); return p; }
    else if (ev.kind === 'detach' || ev.kind === 'lease-dropped') { if (ev.sessionId) unwatch({ sessionId: ev.sessionId, profileId: ev.profileId }); else if (ev.browserKey) unwatchHolder(ev.browserKey, ev.profileId); stopRecording(ev.profileId, ev.browserKey, ev.kind).catch(() => { }); }
    else if (ev.kind === 'browser-stopped') { for (const tp of [...taps.values()]) if (tp.profileId === ev.profileId) { if (tp.human || tp.holder) unwatchKey(tp.key); else unwatch({ sessionId: tp.sessionId, profileId: tp.profileId }); } for (const k of [...recordings.keys()]) if (k.startsWith(ev.profileId + '|')) recordings.delete(k); }
    else if (ev.kind === 'profile-updated' && ev.changed && ev.changed.record) { if (ev.changed.record.now) { for (const l of keeper ? keeper.leasesOn(ev.profileId) : []) maybeStartRecording(ev.profileId, l.browserKey, l.sessionId).catch(() => { }); } else { for (const k of [...recordings.keys()]) if (k.startsWith(ev.profileId + '|')) stopRecording(ev.profileId, k.slice(ev.profileId.length + 1), 'record off').catch(() => { }); } }
    return null;
  }

  // ── the per-profile screencast (D7) ──
  async function maybeStartRecording(profileId, browserKey, sessionId = null) {
    if (!keeper || !browserKey) return { ok: false, code: 'bad-request' };
    const p = keeper.profile(profileId);
    const v = T.recordingVerdict({ version: keeper._facts ? keeper._facts.lastVersion() : undefined, profile: p });
    if (!v.ok) { if (p && p.record && v.code !== 'recording_off') { recordingRefusals.set(profileId, { code: v.code, error: v.error, at: now() }); log.warn?.(`[browser-trace] recording refused for ${profileId}: ${v.error}`); } return v; }
    const rec = keeper.browserOf(profileId);
    if (!rec || rec.state !== 'ready') return { ok: false, code: 'not-live', error: 'no live browser' };
    const key = `${profileId}|${browserKey}`;
    if (recordings.has(key)) return { ok: true, already: true, ...recordings.get(key) };
    // lane live-input (the owner's journal: "recording … → …132332.webm" then, 106 ms later, "record start failed … 132438.webm"):
    // ONE start per recording at a time — the `attach` every agent command emits and the panel's record-on fan-out raced
    // through the awaits below. A second ask while one is starting answers with THAT start (never a second `record start`).
    if (recStarting.has(key)) return recStarting.get(key).then((x) => (x && x.ok ? { ...x, already: true } : x));
    const run = startRecording(profileId, browserKey, sessionId, key).finally(() => { if (recStarting.get(key) === run) recStarting.delete(key); });
    recStarting.set(key, run);
    return run;
  }
  async function startRecording(profileId, browserKey, sessionId, key) {
    const refuse = (code, error) => {
      // a refusal is recorded only when it is REAL: this recording is not running (a start another ask won cannot fail it)
      if (!recordings.has(key)) { recordingRefusals.set(profileId, { code, error, at: now() }); try { keeper.list && bc({ type: 'browser-profiles-updated', ...keeper.list() }); } catch { /* */ } }
      return { ok: false, code, error };
    };
    const r = rt();
    if (!r) return { ok: false, code: 'unavailable', error: 'no runtime' };
    const rel = T.recordingFileFor({ profileId, sessionId: sessionId || browserKey, at: now() });
    const file = path.join(recRoot, rel);
    try { await fs.promises.mkdir(path.dirname(file), { recursive: true, mode: 0o700 }); } catch (e) { return refuse('dir_unwritable', e.message); }
    // naive study 2: under the lease's session over the keeper browser's CDP url — never the profile directory
    const o = typeof keeper.leaseCliOpts === 'function' ? await keeper.leaseCliOpts(profileId, browserKey) : null;
    if (!o) return refuse('browser_no_cdp', 'the browser answered no CDP url — a screencast cannot join it without starting a second browser');
    const res = await r.exec(B.sessionNameFor(profileId), ['record', 'start', file], { ...o, timeout: 20000 });
    if (!res.ok) { const why = T.cleanRecordError(res.error || res.stderr || res.stdout || ''); log.warn?.(`[browser-trace] record start failed for ${profileId}: ${why}`); return refuse('record_failed', why); }
    const st = { profileId, browserKey, sessionId: sessionId || null, file: rel, since: now() };
    recordings.set(key, st);
    recordingRefusals.delete(profileId);
    log.log?.(`[browser-trace] recording ${profileId} (${browserKey}) → ${rel}`);
    try { keeper.list && bc({ type: 'browser-profiles-updated', ...keeper.list() }); } catch { /* */ }
    // turned off while it was starting ⇒ stopped at once (the switch's last word wins)
    const pNow = keeper.profile(profileId);
    if (pNow && !pNow.record) stopRecording(profileId, browserKey, 'record off (while starting)').catch(() => { });
    return { ok: true, ...st };
  }
  async function stopRecording(profileId, browserKey, why = 'stop') {
    const key = `${profileId}|${browserKey}`;
    const st = recordings.get(key);
    if (!st) return { ok: false, code: 'not_recording' };
    recordings.delete(key);
    const r = rt(); const p = keeper ? keeper.profile(profileId) : null;
    let res = null;
    if (r && p) { try { const o = typeof keeper.leaseCliOpts === 'function' ? await keeper.leaseCliOpts(profileId, browserKey) : null; res = o ? await r.exec(B.sessionNameFor(profileId), ['record', 'stop'], { ...o, timeout: 20000 }) : { ok: false, error: 'the browser answered no CDP url (it stopped?) — nothing to tell to stop recording' }; } catch (e) { res = { ok: false, error: String(e && e.message) }; } }
    log.log?.(`[browser-trace] recording of ${profileId} (${browserKey}) stopped (${why})${res && !res.ok ? ' — record stop answered: ' + (res.error || res.stderr || '').trim().slice(0, 200) : ''}`);
    try { keeper && keeper.list && bc({ type: 'browser-profiles-updated', ...keeper.list() }); } catch { /* */ }
    return { ok: true, file: st.file, stopped: !!(res && res.ok) };
  }
  function recordingsOf(profileId) {
    const dir = path.join(recRoot, String(profileId));
    let names = [];
    try { names = fs.readdirSync(dir).filter(T.isRecordingFile); } catch { return []; }
    return names.map((n) => { let st = null; try { st = fs.statSync(path.join(dir, n)); } catch { return null; } const live = [...recordings.values()].find((x) => x.file === `${profileId}/${n}`); return { file: n, bytes: st.size, mtime: st.mtimeMs, live: !!live }; }).filter(Boolean).sort((a, b) => b.mtime - a.mtime);
  }
  /** r4522: recordingsOf off the loop — a readdir and a stat a file, async (the sweep's road). */
  async function recordingsOfAsync(profileId, step) {
    const dir = path.join(recRoot, String(profileId));
    let names = [];
    try { names = (await fs.promises.readdir(dir)).filter(T.isRecordingFile); } catch { return []; }
    const out = [];
    for (const n of names) { let st = null; try { st = await fs.promises.stat(path.join(dir, n)); } catch { st = null; } await step('recordings', profileId); if (!st) continue; const live = [...recordings.values()].find((x) => x.file === `${profileId}/${n}`); out.push({ file: n, bytes: st.size, mtime: st.mtimeMs, live: !!live }); }
    return out.sort((a, b) => b.mtime - a.mtime);
  }
  function recordingPath(profileId, file) {
    if (!B.isProfileId(profileId) || !T.isRecordingFile(file)) return null;
    return path.join(recRoot, profileId, file);
  }
  function digest() {
    const out = {};
    for (const st of recordings.values()) out[st.profileId] = { file: st.file, since: st.since, browserKey: st.browserKey, sessionId: st.sessionId };
    const refused = {}; for (const [id, r] of recordingRefusals) refused[id] = { ...r };
    return { recording: out, recordingRefused: refused, traceOn: enabled(), ...(traceHeld() ? { traceUnread: traceHeld() } : {}), traceTaps: taps.size };
  }

  // ── reading ──
  /** `anyOf`: an entry matches when it carries the session id OR the browser
   *  key (a resume re-carries the key while the webui id churns — the tool
   *  card of a resumed conversation still finds its actions); default = both.
   *  `parts` (row B-8656; src/server/browser-goes-on.js partsOf) in the place of
   *  the key: what was done in one of those browsers is judged by its time, for a
   *  browser goes along with the conversation begun in its window; the window's
   *  id speaks for the others alone. */
  function list({ sessionId = null, profileId = undefined, browserKey = null, parts = null, anyOf = false, from = 0, to = Infinity, limit = 200 } = {}) {
    const names = profileId ? [String(profileId)] : (profileId === null ? [T.EPHEMERAL_SCOPE] : scopes());
    let all = [];
    for (const sc of names) { if (!SCOPE_RE.test(sc)) continue; all = all.concat(loadIndex(sc)); }
    let hits = T.entriesInWindow(all, { sessionId: anyOf ? null : sessionId, from: Number(from) || 0, to: Number.isFinite(Number(to)) && to !== Infinity ? Number(to) : Infinity });
    // naive study 2 (finding 4): a conversation's key also finds its SUB-AGENTS' browsers (`bk-<key>.<n>`) — the helpers' actions stay findable after it stops
    const keyHit = (e) => e.browserKey === browserKey || (B.isChildKey(e.browserKey) && B.parentKeyOf(e.browserKey) === browserKey);
    if (parts) hits = hits.filter((e) => GO.inParts(parts, e.browserKey, e.at) ?? !!(sessionId && e.sessionId === sessionId));
    else if (anyOf && (sessionId || browserKey)) hits = hits.filter((e) => (sessionId && e.sessionId === sessionId) || (browserKey && keyHit(e)));
    else if (browserKey) hits = hits.filter(keyHit);
    hits.sort((a, b) => a.at - b.at);
    const n = Math.max(1, Math.min(1000, Number(limit) || 200));
    return hits.length > n ? hits.slice(hits.length - n) : hits;
  }
  function entry(id) { if (!T.isEntryId(id)) return null; if (!byId.has(id)) for (const sc of scopes()) { loadIndex(sc); if (byId.has(id)) break; } const h = byId.get(id); return h ? h.entry : null; }
  /** 2026-09-27: every scope's sessions (PURE pairing over markers + entries), filtered — newest first. `browserKey`
   *  = a conversation's own key (its helpers' child keys included), `profileId` = one scope (null = the ephemeral one),
   *  `sessionId` = a live webui id (matched with the key, a resume churns the id), `parts` as `list` takes them: a
   *  session is the conversation's in whose part it started. */
  function sessions({ browserKey = null, profileId = undefined, sessionId = null, parts = null } = {}) {
    ensureOpenLoaded();
    const names = profileId ? [String(profileId)] : (profileId === null ? [T.EPHEMERAL_SCOPE] : scopes());
    let out = [];
    for (const sc of names) {
      if (!SCOPE_RE.test(sc)) continue;
      out = out.concat(BS.pairSessions({ markers: loadMarkers(sc), entries: loadIndex(sc), now: now() }).map((x) => ({ ...x, scope: sc })));
    }
    if (parts) out = out.filter((x) => GO.inParts(parts, x.browserKey, x.startAt) ?? !!(sessionId && x.webuiSessionId === sessionId));
    else if (browserKey || sessionId) {
      const byKey = browserKey ? new Set(BS.sessionsOfKey(out, browserKey).map((x) => x.id)) : new Set();
      out = out.filter((x) => byKey.has(x.id) || (sessionId && x.webuiSessionId === sessionId));
    }
    return out.sort((a, b) => b.startAt - a.startAt || (b.order || 0) - (a.order || 0));
  }
  /** One session's entries, oldest first (its tag, or — an implicit one — the span of its browser). */
  function sessionEntries(id, { scope = null } = {}) {
    if (!BS.isSessionId(id)) return [];
    const names = scope ? [scope] : scopes();
    for (const sc of names) {
      if (!SCOPE_RE.test(sc)) continue;
      const all = loadIndex(sc);
      const tagged = all.filter((e) => e.browserSession === id);
      if (tagged.length) return tagged.slice().sort((a, b) => a.at - b.at);
      const ss = BS.pairSessions({ markers: loadMarkers(sc), entries: all, now: now() });
      const s = ss.find((x) => x.id === id);
      if (s) return all.filter((e) => BS.sessionOfEntry(e, ss) === id).sort((a, b) => a.at - b.at);
    }
    return [];
  }
  /** The chat cards of ONE conversation (its browser key; `part` = the part of that browser's record that is its own): start + end per session, stable ids, oldest first. */
  function chatCardsFor(browserKey, part = null) {
    if (!B.isBrowserKey(browserKey)) return [];
    if (reading()) return [];   // the wiring's card source waited (recordWithin) before this ask
    try { return BS.chatCardsFor(sessions(part ? { parts: [part] } : { browserKey }), browserKey, { limit: bytesLimit() }); } catch (e) { log.warn?.(`[browser-trace] chat cards for ${browserKey} not derived: ${e && e.message}`); return []; }
  }
  function framePath(id, which) {
    const e = entry(id);
    if (!e) return null;
    const f = which === 'before' ? e.before : e.after;
    if (!f || !f.file) return null;
    return path.join(scopeDir(e.scope || e.profileId || T.EPHEMERAL_SCOPE), f.file);
  }

  // ── retention: BY SIZE ONLY (the owner, 2026-09-27) ──

  /** r4703: the running sweep's start (0: none) and the press's bound — the sweep-now route answers «still running» past it, by name. */
  const sweepRunningSince = () => (sweeping ? sweepingSince : 0);
  const sweepPressBound = () => sweepPressBoundMs;
  /** r4522 (B-360d): the plan's input for one scope, its entries walked in SLICES (a plan row a step) — the same rows as scopeForPlan. */
  async function scopeForPlanSliced(sc, entries, markers, step) {
    const ss = BS.pairSessions({ markers, entries, now: now() });
    const byS = new Map(ss.map((x) => [x.id, { id: x.id, startAt: x.startAt, open: x.open, entries: [] }]));
    const loose = { id: null, startAt: 0, open: false, entries: [] };
    const n0 = entries.length;   // an action appended while the plan walks is the newest: it waits for the next pass
    for (let k = 0; k < n0; k++) { const e = entries[k]; const sid = BS.sessionOfEntry(e, ss); (byS.get(sid) || loose).entries.push({ id: e.id, at: e.at, frameBytes: T.entryFrameBytes(e), listBytes: T.entryListBytes(e), fit: T.isFitEntry(e) }); await step('plan', sc); }
    return { key: sc, sessions: [...byS.values(), ...(loose.entries.length ? [loose] : [])] };
  }
  let sweepHeldSaid = false;
  /** r4522 (B-360d): the markers' first read for the sweep, async (the same cache loadMarkers fills). → {list} | {hold: code} — r4703: a
   *  markers read that FAILED or stayed silent is never read as none: the scope is held as for its index; r4739: a FAILED one (either
   *  road) until the next start. */
  async function loadMarkersAsync(scope, step, read = boundRead) {
    if (markersFailed.has(scope)) return { hold: markersFailed.get(scope) };
    if (markersBy.has(scope)) return { list: markersBy.get(scope) };
    const r = await read(path.join(scopeDir(scope), BS.MARKERS_FILE));
    if (markersBy.has(scope)) return { list: markersBy.get(scope) };
    if (r.silent) return { hold: 'silent' };
    noteTail(scope, BS.MARKERS_FILE, r.text, r.code);
    if (r.code) { markersFailed.set(scope, r.code); return { hold: r.code }; }
    const out = [];
    if (r.text != null) for (const line of r.text.split('\n')) { if (line.trim()) { try { const m = JSON.parse(line); if (BS.isMarker(m)) out.push(m); } catch { /* a torn marker line is skipped (no marker is ever rewritten) */ } } await step('read', scope); if (markersBy.has(scope)) return { list: markersBy.get(scope) }; }
    markersBy.set(scope, out);
    return { list: out };
  }
  /** THE SWEEP (row B-360d, r4522): one at a time — a second ask answers with the one running. Off the hub's loop: at most
   *  SWEEP_SLICE entries walked a turn, every file act async, one scope at a time. Its verdicts are the release's (T.traceSizePlan
   *  over the same rows; RR.recordingRetentionPlan); its order of removal too (the pictures, the entry, then the index). A scope
   *  whose index or session list could not be READ (a failed or silent read) loses NOTHING this pass: one journal line, a count
   *  and a code, no path; the FIRST silent read stops the pass (r4703). A torn index line is kept raw, the scope swept by its readable
   *  lines. → Promise of {at, removed, …, plan, recordings, scopesHeld, stopped?} */
  function sweep() {
    if (sweeping) return sweeping;
    sweepingSince = now();
    sweeping = (async () => { try { return await sweepNow(); } finally { sweeping = null; sweepingSince = 0; } })();
    return sweeping;
  }
  async function sweepNow() {
    if (first) await first.p;   // the lists it judges are the first read's
    const t = now();
    // B-50e7 (r3747, the census of readers): the frames' size bound unread (the settings held, nothing known) ⇒ that part WAITS — no
    // frame is removed on a default bound; the recordings below keep their own bound (a constant, no setting)
    const unread = boundUnread();
    if (unread) { if (!sweepHeldSaid) { sweepHeldSaid = true; log.warn?.('[browser-trace] the frames\' size sweep waits while VibeSpace\'s settings cannot be read (its bound is unread) — said once a hold'); } } else sweepHeldSaid = false;   // r3941: once a hold, never once a pass
    const limit = bytesLimit();
    let walked = 0;
    const step = async (where, scope) => {
      walked += 1;
      if (walked % SWEEP_SLICE) return;
      await turn();
      if (typeof sweepHold === 'function') await sweepHold({ where, scope });
      if (sweepStopped) throw Object.assign(new Error('the hub is stopping'), { code: 'stopping' });
    };
    const held = new Map();   // scope → its code: no removal this pass
    let names = [];
    // B-50e7's rule kept whole (主开发 r4547): the bound unread ⇒ no plan and no index read for the frames — the frames wait
    if (!unread) { try { names = (await fs.promises.readdir(traceRoot)).filter((n) => SCOPE_RE.test(n)); } catch { names = []; } }
    const planned = [];
    let stopped = null;
    for (const sc of names) {
      const entries = await loadIndexAsync(sc, step);
      const mk = entries && !readState.has(sc) ? await loadMarkersAsync(sc, step) : null;   // r4739: an index that could not be read — its session list is not asked
      const rs = readState.get(sc), code = rs ? rs.code : !entries ? 'silent' : mk && mk.hold ? mk.hold : null;
      if (code) { held.set(sc, code); if (code === 'silent') { stopped = 'silent'; break; } continue; }   // r4703: the FIRST silent read stops the pass — the mount does not answer; no more of its reads are asked
      planned.push(await scopeForPlanSliced(sc, entries, mk.list, step));
    }
    const plan = unread || stopped ? { removeFrames: [], bytesRemoved: 0, kept: [] } : T.traceSizePlan({ scopes: planned, bytesPerScope: limit });   // r4703: a pass stopped at a silent read removes nothing
    const later = { n: 0, bytes: 0 };
    for (const sc of new Set(plan.removeFrames.map((r) => r.key))) {
      if (readState.has(sc)) { held.set(sc, readState.get(sc).code || 'torn'); continue; }   // read again torn while the plan walked: nothing of it removed
      const gone = new Map(plan.removeFrames.filter((r) => r.key === sc).map((r) => [r.id, r]));
      const list = indexes.get(sc) || [];   // the LIVE list: an action appended during the sweep is in it, and in the rewrite
      const n0 = list.length;
      for (let k = 0; k < n0; k++) {
        const e = list[k]; await step('remove', sc);
        if (!e || !gone.has(e.id)) continue;
        if (stepWaits(e.id)) { later.n++; later.bytes += Number(gone.get(e.id).bytes) || 0; continue; }   // B-574d: its job still waits in the lane — the next pass takes it
        const files = new Set([e.before && e.before.file, e.after && e.after.file].filter(Boolean));
        for (const f of files) { try { await fs.promises.unlink(path.join(scopeDir(sc), f)); } catch { /* gone already */ } }
        // the ACTION LIST stays: the entry keeps everything but its pictures, and says why they went
        e.before = null; e.after = null;
        e.framesRemoved = { at: t, why: 'size', limit };
        try { await fs.promises.writeFile(path.join(scopeDir(sc), `${e.id}.json`), JSON.stringify(e), { mode: FILE_MODE }); } catch { /* the index line is the record */ }
      }
      await rewriteIndexAsync(sc, step);
    }
    // recordings: their own bound, per profile (src/browser-recording-retention.js), over the files themselves
    const recRemoved = [];
    let recDirs = [];
    if (!stopped) { try { recDirs = (await fs.promises.readdir(recRoot)).filter((n) => B.isProfileId(n)); } catch { recDirs = []; } }
    for (const pid of recDirs) {
      const files = (await recordingsOfAsync(pid, step)).filter((f) => !f.live).map((f) => ({ id: f.file, at: f.mtime, bytes: f.bytes }));
      const rp = RR.recordingRetentionPlan({ groups: [{ key: pid, entries: files }], now: t });
      for (const r of rp.remove) { try { await fs.promises.unlink(path.join(recRoot, pid, r.id)); recRemoved.push({ profileId: pid, file: r.id, why: r.why, bytes: r.bytes }); } catch { /* */ } }
    }
    if (held.size) { const codes = {}; for (const c of held.values()) codes[c] = (codes[c] || 0) + 1; log.warn?.(`[browser-trace] sweep: ${held.size} scope(s) not swept this pass — their action index or session list could not be read (${Object.entries(codes).map(([c, n]) => `${c} ×${n}`).join(', ')}); nothing of theirs removed${Object.keys(codes).some((c) => c !== 'silent') ? ' — a read that FAILED is asked again only at the next start' : ''}${stopped ? ' — the pass STOPPED at a read that did not answer (the data folder may be hung); a later pass asks again once that read has settled' : ''}`); }
    const framesRemoved = plan.removeFrames.length - later.n, bytesRemoved = plan.bytesRemoved - later.bytes;
    lastSweep = { at: t, removed: framesRemoved, framesRemoved, bytesRemoved, limit, ...(unread ? { held: true } : {}), recordingsRemoved: recRemoved.length, recordingBytesRemoved: recRemoved.reduce((n, r) => n + r.bytes, 0), kept: plan.kept, scopesHeld: held.size /* r4522 (B-360d): the scopes not swept this pass (an index or a session list that could not be read) — its own name: `held` is the settings' hold (B-50e7) */, ...(stopped ? { stopped } : {}) };
    if (framesRemoved || recRemoved.length) log.log?.(`[browser-trace] sweep: the frames of ${framesRemoved} action(s) (${Math.round(bytesRemoved / 1024)} KB) + ${recRemoved.length} recording(s) removed — ${[...plan.removeFrames, ...recRemoved].slice(0, 3).map((r) => r.why).join('; ')}${framesRemoved + recRemoved.length > 3 ? '; …' : ''} (every action list kept)`);
    bc({ type: 'browser-housekeeping-updated', sweep: lastSweep });
    return { ...lastSweep, plan, recordings: recRemoved };
  }
  /** What one scope holds now against its limit (the panel's `{used} of {size}`). lane trace-fits: `used` = the agent
   *  actions' bytes, `fitBytes` = the live view's re-fits' (frames + lists) beside it, `total` = both (the limit's measure). */
  function usageOf(sc) {
    let frames = 0, lists = 0, fit = 0;
    for (const e of loadIndex(sc)) { const f = T.entryFrameBytes(e), l = T.entryListBytes(e); frames += f; lists += l; if (T.isFitEntry(e)) fit += f + l; }
    const total = frames + lists;
    return { used: total - fit, fitBytes: fit, total, frameBytes: frames, listBytes: lists, limit: bytesLimit() };
  }

  // ── sizes (a child process, cached) ──
  function duBatch(dirs, { timeoutMs = DU_TIMEOUT_MS } = {}) {
    const want = dirs.filter((d) => d && !sizeCache.has(d) || (sizeCache.get(d) && now() - sizeCache.get(d).at > SIZE_CACHE_MS));
    if (!want.length) return Promise.resolve(Object.fromEntries(dirs.map((d) => [d, sizeCache.get(d) ? sizeCache.get(d).bytes : null])));
    return new Promise((resolve) => {
      let done = false;
      const finish = (out) => { if (done) return; done = true; resolve(Object.fromEntries(dirs.map((d) => [d, sizeCache.get(d) ? sizeCache.get(d).bytes : (out[d] ?? null)]))); };
      try {
        execFileImpl('du', ['-sb', '--', ...want], { timeout: timeoutMs, maxBuffer: 4 * 1024 * 1024, encoding: 'utf8' }, (err, stdout) => {
          const out = {};
          for (const line of String(stdout || '').split('\n')) { const m = /^(\d+)\s+(.+)$/.exec(line.trim()); if (m) { out[m[2]] = Number(m[1]); sizeCache.set(m[2], { bytes: Number(m[1]), at: now() }); } }
          if (err && !Object.keys(out).length) log.warn?.(`[browser-trace] du failed: ${err.message}`);
          finish(out);
        });
      } catch (e) { log.warn?.(`[browser-trace] du unavailable: ${e && e.message}`); finish({}); }
    });
  }
  const dirMtime = (d) => { try { return fs.statSync(d).mtimeMs; } catch { return 0; } };

  // ── the forgotten ledger ──
  /** the ledger's rows. Its ONE read at the start (the first ask) answers through the store-read law; HELD ⇒ no rows are known — an
   *  empty list each time, never cached as the ledger (the panel says the hold, every change is refused before this is asked) */
  function loadForgotten() {
    if (forgotten) return forgotten;
    if (!fgStarted) {
      fgStarted = true;
      let read; try { read = { text: fs.readFileSync(forgottenFile, 'utf8') }; } catch (error) { read = { error }; }
      const a = SR.storeAnswer(read, { valid: FORGOTTEN_SHAPE });
      if (fgHold.start(a) === 'data') { forgotten = Array.isArray(a.value.forgotten) ? a.value.forgotten : []; fgDamaged = damagedOf(a.value); return forgotten; }
    }
    if (fgHold.held()) return [];
    forgotten = []; return forgotten;
  }
  /** the ledger's save, THROUGH THE STORE WRITER (B-574d «browser-trace», 主开发 r14078): the newest list handed to the writer (made when the
   *  write is due; the answer lane — a person's press waits on it), → its landing: true once on disk, false at the writer's bound (the row
   *  stays owed: the writer keeps trying, a stop's flush writes it) or when nothing could be handed */
  function saveForgotten() {
    if (!fgHold.writable('a row of the browsers set aside')) return Promise.resolve(false);
    const w = SWr();
    try { w.dirty(forgottenFile, { name: 'browser-forgotten.write', produce: () => JSON.stringify({ version: 1, forgotten: loadForgotten(), ...(fgDamaged ? { damaged: { ...fgDamaged } } : {}) }, null, 2), mode: FILE_MODE, answers: true }); }
    catch (e) { log.warn?.(`[browser-trace] forgotten ledger not saved: ${e && e.message}`); return Promise.resolve(false); }
    return Promise.resolve(w.durable(forgottenFile, { timeoutMs: ledgerBound() })).catch(() => false);
  }
  /** a row into the ledger → `{ row, landing }` (the landing: saveForgotten's); `at` — when it was set aside (now, unless a folder found says it) */
  function fileForgotten({ profileId = null, label = '', dir, to, bytes = null, why = 'forgotten', at = null }) {
    const row = { id: 'fg-' + crypto.randomBytes(4).toString('hex'), profileId, label, from: dir, dir: to, bytes, at: Number.isFinite(at) && at > 0 ? at : now(), why, deletedAt: null };
    loadForgotten().push(row);
    return { row, landing: saveForgotten() };
  }
  /** verify r9 (T1 ④): the lineage entry follows a Forget BEFORE the rename — re-keyed by the keeper and handed to its writer; the rename
   *  rides that landing (主开发 r18896). A registry that is held is a refused Forget (`forget_failed`, nothing moved, the cause named).
   *  → the keeper's `{ok, moved, key}` (no keeper / no lineage ⇒ a no-op). */
  function moveLineageFirst(lineageKey, to, what) {
    if (!lineageKey || !keeper || typeof keeper.moveDirLineage !== 'function') return { ok: true, moved: false, key: null };
    let mv = null; try { mv = keeper.moveDirLineage(lineageKey, to); } catch (e) { mv = { ok: false, moved: false, key: null, error: e && e.message }; }
    if (!mv || mv.ok === false) throw namedError('forget_failed', `the lineage of ${what} could not be written under its new name (${(mv && mv.error) || 'unknown'}) — nothing was moved`);
    return mv;
  }
  /** the folder of a browser that is being removed, on its way aside (the keeper's `goesAside`): no leftover of anybody's yet */
  const isGoing = (dir) => !!(keeper && typeof keeper.goesAside === 'function' && keeper.goesAside(dir));
  /** `forget` a registry profile: verdict → the lineage under the new name and the record out, in ONE write → at its landing the directory RENAMED beside
   *  itself and its ledger row. Nobody waits for the drive in place (主开发 r18896): the reply comes within `replyMs`, «it finishes by itself» where the drive
   *  has not answered; the panel shows the folder as on its way (going), and what became of it once the drive did. */
  async function forgetProfile(id, { unpin = false, keeps = undefined, act = null, replyMs = 2000 } = {}) {   // `act` (row B-1bcc): the person whose press it is, for the folder on a paired machine
    if (!keeper) throw namedError('unavailable', 'no keeper');
    loadForgotten(); fgHold.refuse('setting this browser aside');   // r3008: the ledger HELD — refused by name before anything moves
    { const ph = keeper && typeof keeper.passkeyHeldNow === 'function' ? keeper.passkeyHeldNow() : null; if (ph) throw namedError('passkeys_unread', `this browser was not set aside: its passkeys could not be read (${ph.code || 'unread'}), and removing it now would drop them from a store that could not be read — nothing was moved; VibeSpace reads them again by itself, then it can be set aside`); }   // r3632 MUST 1: the passkeys HELD — refused before the unwatch and the lineage's move
    if (typeof keeper.ready === 'function') await keeper.ready();   // 主开发 r11540 A1: Forget waits for this start's proof reads before its verdict
    const p = keeper.profile(id);
    { const dc = typeof keeper.deleteChanged === 'function' ? keeper.deleteChanged(id, keeps) : null; if (dc) throw namedError(dc.code, dc.error); }   // row B-456e U2: asked again after the release (a press it waited for may have landed); nothing awaits between here and the removal
    const reg = keeper._reg();
    const v = T.forgetVerdict({ profile: p, leases: reg.leases, browsers: reg.browsers, heldBy: p && typeof keeper.heldFor === 'function' && !(typeof keeper.keepsFolderOf === 'function' && keeper.keepsFolderOf(id) === 'held') ? keeper.heldFor({ profileId: id }) : null });   /* 主开发 r12474 (1): a paired machine's held record passes — its Delete removes the record only */   // 主开发 r11524 K4: the held judge, before anything moves
    if (!v.ok) throw namedError(v.code, v.error);
    // lane S2: a profile a conversation still PINS is never moved aside (the rename would come before the removal's own refusal)
    if (!unpin && typeof keeper.pinnedBy === 'function' && keeper.pinnedBy(id).length) { const pv = require('../browser-fact.js').deletePinnedVerdict({ label: p.label, pinnedBy: keeper.pinnedBy(id) }); throw namedError(pv.code, pv.error); }
    // 主开发 r11585 (c): the rename below moves the folder — a living holder of it is read first through the keeper's ONE door, kept for
    // the person's End where it can be and refused by name: nothing moved (the route asked it before its release too)
    if (typeof keeper.folderDoor === 'function') { const fd = keeper.folderDoor(id); if (!fd.ok) throw namedError(fd.code, fd.error, { holderPid: fd.holderPid, ...(fd.endable ? { endable: true } : {}) }); }
    for (const tp of [...taps.values()]) if (tp.profileId === id) unwatch({ sessionId: tp.sessionId, profileId: id });
    const bytes = sizeCache.get(p.dir) ? sizeCache.get(p.dir).bytes : null;
    let to = null;
    let exists = false; try { exists = fs.statSync(p.dir).isDirectory(); } catch { exists = false; }
    // verify r8 (T2 ②): the lineage key is asked while the directory still exists (the entry follows the rename below)
    const lineageKey = exists && typeof keeper.lineageKeyOf === 'function' ? keeper.lineageKeyOf(p.dir, { retireOf: id }) : '';
    // THE RECORD LANDS FIRST, THE RENAME AFTER (the census cure's hunt, finding 6 — 主开发 19:44Z; older than the chain, its window
    // widened by the writer): the profile's data is never renamed while the record that names it is not on disk (a kill there left the
    // registry naming a path that no longer exists, an empty Chrome at the next start). A folder whose parent refuses a write is refused
    // FIRST, nothing removed; the lineage goes under the new name (a registry that is held refuses the Forget — nothing moved, the
    // record kept) and the record leaves, in ONE write of the registry (主开发 r18896: the lineage's own write was waited for in place,
    // up to thirty seconds for everybody); then the rename — riding that landing. A rename that fails AFTER the record is gone leaves the folder where it was, its
    // lineage moved back, said (Housekeeping lists it) — nothing else is undone.
    if (exists) { try { fs.accessSync(path.dirname(p.dir), fs.constants.W_OK); } catch (e) { throw namedError('forget_failed', `could not move ${p.dir} aside (${(e && (e.code || e.message)) || e}) — nothing was removed`); } }
    const dest = exists ? T.forgottenDirName(p.dir, now()) : null;
    const mv = exists ? moveLineageFirst(lineageKey, dest, `profile ${id}`) : null;   // throws forget_failed (nothing moved) when the registry refuses it
    // lane remote-profile-start: a PAIRED machine's profile has no folder here — its folder THERE is removed by the machine's
    // own op (never a path from here), or the ledger + the answer say what was left
    // verify r1: the record goes FIRST (sync), the machine is asked after with the snapshot (a start never lands between)
    // lane lg-store-writes (the moved2 cure 2 — THE STEP RIDES THE LANDING): the machine is asked by the keeper's own step, once the
    // record's removal is ON DISK; this answer waits a bounded time (not yet ⇒ said by its code, the folder there follows by itself)
    // must 3 (主开发 2026-11-19 22:38Z): the removal is told the folder's lineage is this Forget's (written under the new name above) —
    // its own retire remember would re-key it BACK to the old path before the rename
    const r0 = p.host && typeof keeper.removeOnMachine === 'function' ? keeper.removeProfile(id, { unpin, machine: p, replyMs: 20000, lineageMoved: exists, act }) : null;
    const L0 = r0 && r0.landing ? await r0.landing : null;
    const m = !r0 ? null : L0 ? (L0.landed ? (L0.value && L0.value.onMachine ? await L0.value.onMachine : null) : (r0 && r0.kept) || { host: p.host, left: 'asked by itself once the removal is on disk' })
      : await keeper.removeOnMachine(id, { profile: p, act });   // a keeper without the law (a suite's stand-in)
    const why = m ? (m.removed ? `deleted by the user (its folder ${m.dir} on ${m.host} deleted there)` : m.left ? `deleted by the user — ${m.left}` : `deleted by the user (its folder on ${m.host} was already gone)`)
      : exists ? 'forgotten by the user (directory moved aside, never deleted by itself)' : 'forgotten by the user (its directory was already gone)';
    // row B-10dd: the folder goes aside IN THE STEP of the record's landing (`aside`; a hub that stops lands it in its last write): nothing comes between the two
    let row = null, left = null, rowLanding = null, went = false, late = false, lost = false;   // `late`: the reply went out before the drive answered · `lost`: the folder was no longer there
    const pressed = tick();
    const moveAside = () => {
      if (went) return; went = true;
      if (exists) {
        try { if (typeof keeper.folderHeld === 'function' && keeper.folderHeld(p.dir)) throw new Error('a browser that runs uses it by now'); fs.renameSync(p.dir, dest); to = dest; }
        catch (e) {
          putBack(); lost = !!e && e.code === 'ENOENT';   // gone: it stays nowhere
          if (!lost) left = `its folder could not be moved aside (${(e && e.message) || e}) — it stays at ${p.dir}; Housekeeping lists it`;
          if (late) staysAfterAll(lost ? FOLDER_GONE : 'Deleted {label}, but its folder could not be set aside — it stays at {path}', p.label, p.dir, id);
        }
      }
      ({ row, landing: rowLanding } = fileForgotten({ profileId: id, label: p.label, dir: p.dir, to, bytes, why: lost ? 'forgotten by the user (its directory was gone by the time it was to be moved)' : left ? `forgotten by the user — ${left}` : why }));
      log.log?.(`[browser-trace] profile ${id} forgotten: ${p.dir} → ${to || '(no directory)'} (ledger ${row.id})`);
      bc({ type: 'browser-housekeeping-updated', forgotten: row });
    };
    const putBack = () => { if (mv && mv.moved) { try { keeper.moveDirLineage(mv.key, p.dir); } catch { /* said by the keeper */ } } };
    let r = r0; if (!r) { try { r = keeper.removeProfile(id, { unpin, replyMs, lineageMoved: exists, aside: moveAside }); } catch (e) { putBack(); throw e; } }   // refused after all: the folder stays, its lineage under the name it has
    if (!r0 && !(r && r.landing) && typeof keeper.landNow === 'function') { try { keeper.landNow(); } catch { /* said by the reply below */ } }   // (a stand-in's: the keeper's own removal answers its landing, awaited below)
    const L = L0 || (r && r.landing ? await r.landing : null);
    if (L && !L.landed && !r0) { late = true; bc({ type: 'browser-housekeeping-updated' }); }   // the panels show it on its way
    if (!L || L.landed) moveAside();   // (a paired machine's, and a stand-in keeper's, here and in the line below: a folder of this machine has gone aside in the keeper's own landing, by `aside`)
    else if (typeof keeper.whenLanded === 'function') keeper.whenLanded({ timeoutMs: null }).then((L2) => { if (L2 && L2.landed) { try { moveAside(); } catch (e) { log.warn?.(`[browser-trace] profile ${id}: its folder was not moved aside at the record's landing (${(e && e.message) || e})`); } } });
    // B-574d «browser-trace»: the move ran now ⇒ its row's landing is awaited (bounded) — not landed ⇒ said by its code, never «done» alone
    const rowLanded = rowLanding ? await (r0 ? rowLanding : within(rowLanding, replyMs - (tick() - pressed))) : true;
    return { ok: true, removed: r.removed, from: p.dir, to, ledger: row, ...(left ? { left } : {}), ...(m ? { machine: m } : {}), ...(L && !L.landed ? { notOnDisk: true, code: r0 ? 'finishes-on-landing' : 'removal-not-on-disk' } : rowLanded ? {} : SET_ASIDE_NOT_ON_DISK) };   // never «done» said for a removal still queued (the move's hunt, C)
  }
  /** B-574d «browser-trace» follow (主开发 r14083 (2)): A SET-ASIDE FOLDER NO ROW NAMES IS LISTED AGAIN. A crash between a Forget's move
   *  aside and its row's landing leaves a `.forgotten-` folder the ledger never names — and the orphan list skips that name, so nothing
   *  listed it again (its sign-ins on disk, out of every press's reach). The list names it: each such folder under the browser base is
   *  filed AGAIN as a row of the ledger — its origin and its set-aside time read from its own name, its Delete permanently the person's
   *  press —, once (filed, it is named). Never while the ledger is HELD: its emptiness is no evidence (the store-read law). → how many */
  function refileUnnamed(names) {
    loadForgotten();
    if (fgHold.held()) return 0;
    const named = new Set(loadForgotten().map((r) => r.dir).filter(Boolean));
    let n = 0;
    for (const nm of names) {
      if (!nm || !nm.isDir || !T.isForgottenName(nm.name)) continue;
      const to = path.join(abBase, nm.name);
      if (named.has(to)) continue;
      const i = to.lastIndexOf(T.FORGOTTEN_SUFFIX), from = i > 0 ? to.slice(0, i) : to, at = i > 0 ? Number(to.slice(i + T.FORGOTTEN_SUFFIX.length)) : NaN;
      const { row } = fileForgotten({ profileId: null, label: path.basename(from), dir: from, to, why: 'found set aside with no row naming it (its row did not reach the disk before a restart) — listed again', at });
      named.add(to); n += 1;
      log.warn?.(`[browser-trace] a set-aside folder no row named is listed again (ledger ${row.id})`);
    }
    if (n) bc({ type: 'browser-housekeeping-updated' });
    return n;
  }
  /** 主开发 r18896: the press was answered long ago («it finishes by itself») and the folder stays after all, or was gone by then: said to the person by the hub's
   *  own notice, whichever window is open by then (`key` = its sentence, worded by each page) */
  const FOLDER_GONE = '{label}: its folder was no longer there, so nothing was set aside';
  function staysAfterAll(key, label, dir, id) {
    try { serverNotice?.(`browser-folder-stays:${id}:${now()}`, key.replace('{label}', () => String(label)).replace('{path}', () => dir), { level: 'warn', keep: false, i18n: { key, params: { label: String(label), path: dir } } }); } catch { /* the journal has it */ }
  }
  /** the B-f276 remainder (bl-jobs): while the profile registry is HELD (unread) nothing here may read its emptiness as «no profile
   *  names this folder» — Housekeeping listed EVERY named profile's folder as an orphan, Forget moved it aside, Delete removed it */
  const refuseIfKeeperHeld = () => { if (keeper && typeof keeper.held === 'function' && keeper.held()) throw namedError('store_unread', keeper.heldWords()); };
  /** `forget` an orphan directory (no record): verdict on the path → rename → ledger (its landing awaited, bounded — B-574d «browser-trace»). */
  async function forgetOrphan(dir, { replyMs = 2000 } = {}) {
    refuseIfKeeperHeld();
    loadForgotten(); fgHold.refuse('setting this folder aside');   // r3008: the ledger HELD — refused by name before anything moves
    const v = T.orphanPathVerdict({ dir, base: abBase });
    if (!v.ok) throw namedError(v.code, v.error);
    let real = null; try { real = fs.realpathSync(dir); } catch { throw namedError('not-found', `${dir} does not exist`); }
    if (!real.startsWith(fs.realpathSync(abBase) + '/')) throw namedError('not_ours', `${dir} resolves outside ${abBase}`);
    if (isGoing(real)) throw namedError('leased', `${dir} belongs to a browser that is being removed: it is set aside by itself as soon as that is on the disk`);
    if (keeper && keeper._reg().profiles.some((p) => p.dir === dir || p.dir === real)) throw namedError('leased', `${dir} is a registered profile — forget it from its row`);
    // row B-456e U1 (r9829 (8)): never while a live process holds it — another VibeSpace's running browser, or anything else
    { const h = keeper && typeof keeper.folderHeld === 'function' ? (keeper.folderHeld(real) || keeper.folderHeld(dir)) : null;
      if (h) throw namedError('held_by_process', `${dir} is in use by a running browser — a folder is never set aside while it runs: stop that browser first, in the VibeSpace that started it`); }   // r10133 (c): no process number in any view
    const to = T.forgottenDirName(dir, now());
    const lineageKey = keeper && typeof keeper.lineageKeyOf === 'function' ? keeper.lineageKeyOf(dir) : ''; // verify r8 (T2 ②): asked while it exists
    const mv = moveLineageFirst(lineageKey, to, `orphan ${dir}`); // verify r9 (T1 ④): under the new name BEFORE the rename (the orphan path never committed at all)
    let late = false; const pressed = tick();   // `late`: the reply went out before the drive answered; what became of it is told by the broadcast
    const goAside = () => {
      try { if (keeper && typeof keeper.folderHeld === 'function' && (keeper.folderHeld(real) || keeper.folderHeld(dir))) throw new Error('a browser that runs uses it by now'); fs.renameSync(dir, to); }   // asked again in this very step: the drive took its time, however short, and somebody may have opened it
      catch (e) { if (mv.moved) { try { keeper.moveDirLineage(mv.key, dir); } catch { /* said by the keeper */ } } if (late) { bc({ type: 'browser-housekeeping-updated' }); staysAfterAll(e.code === 'ENOENT' ? FOLDER_GONE : '{label} could not be set aside. It stays at {path}', path.basename(dir), dir, 'leftover'); } throw namedError('forget_failed', `could not move ${dir} aside (${e.message}) — nothing was removed`); }
      const f = fileForgotten({ profileId: null, label: path.basename(dir), dir, to, bytes: sizeCache.get(dir) ? sizeCache.get(dir).bytes : null, why: 'orphan forgotten by the user (directory moved aside, never deleted by itself)' });
      log.log?.(`[browser-trace] orphan ${dir} forgotten → ${to} (ledger ${f.row.id})`);
      bc({ type: 'browser-housekeeping-updated', forgotten: f.row });
      return f;
    };
    // 主开发 r18896: a folder with a lineage goes aside at the registry's landing (its new name on the disk first), one without at once
    const L = mv.moved && typeof keeper.setsAside === 'function' ? await keeper.setsAside(dir, goAside, { label: path.basename(dir), replyMs }) : { landed: true, value: goAside() };
    if (L.error) throw L.error;
    if (!L.landed) { late = true; bc({ type: 'browser-housekeeping-updated' }); return { ok: true, from: dir, to: null, ledger: null, notOnDisk: true, code: 'removal-not-on-disk' }; }
    const { row, landing } = L.value;
    const landed = await within(landing, replyMs - (tick() - pressed));
    return { ok: true, from: dir, to, ledger: row, ...(landed ? {} : SET_ASIDE_NOT_ON_DISK) };
  }
  /** The ONE permanent deletion — a human's explicit click on a forgotten row. */
  async function deleteForgotten(fid) {
    loadForgotten(); fgHold.refuse('deleting a browser set aside');   // r3008: the ledger HELD — never «no such row»
    const row = loadForgotten().find((r) => r.id === fid);
    if (!row) throw namedError('not-found', `no forgotten row ${fid}`);
    if (row.deletedAt) return { ok: true, already: true, row };
    if (row.dir) {
      const v = T.orphanPathVerdict({ dir: row.dir, base: abBase });
      if (!v.ok && !String(row.dir).startsWith(abBase + '/')) throw namedError('not_ours', `${row.dir} is not under ${abBase} — refusing to delete it`);
      if (!T.isForgottenName(row.dir)) throw namedError('not_ours', `${row.dir} is not a forgotten directory — refusing to delete it`);
      try { await fs.promises.rm(row.dir, { recursive: true, force: true }); } catch (e) { throw namedError('delete_failed', `could not delete ${row.dir}: ${e.message}`); }
    }
    row.deletedAt = now();
    const landing = saveForgotten();
    log.log?.(`[browser-trace] forgotten ${fid} deleted permanently (${row.dir || 'no directory'})`);
    bc({ type: 'browser-housekeeping-updated', deleted: row });
    const landed = await landing;
    return { ok: true, row, ...(landed ? {} : DELETE_NOT_ON_DISK) };
  }
  /** Adopt an orphan directory in place (migration step 3's "label the ones worth keeping"). */
  function adoptOrphan({ dir, label }) {
    if (!keeper) throw namedError('unavailable', 'no keeper');
    refuseIfKeeperHeld();
    const v = T.orphanPathVerdict({ dir, base: abBase });
    if (!v.ok) throw namedError(v.code, v.error);
    const r = keeper.adoptDirectory({ label, dir, legacy: false, owner: { kind: 'instance', id: null } });
    if (!r.profile) throw namedError('adopt_failed', r.why || 'could not adopt');
    bc({ type: 'browser-housekeeping-updated', adopted: r.profile.id });
    return r;
  }

  // ── the panel's view ──
  async function orphans() {
    let names = [];
    try { names = fs.readdirSync(abBase, { withFileTypes: true }).map((d) => ({ name: d.name, isDir: d.isDirectory() })); } catch { return { base: abBase, orphans: [], why: `${abBase} is not readable` }; }
    const rows = [];
    for (const n of names) {
      if (!n.isDir) continue;
      const full = path.join(abBase, n.name);
      let markers = []; try { markers = fs.readdirSync(full).filter((x) => T.PROFILE_MARKERS.includes(x)); } catch { markers = []; }
      rows.push({ name: n.name, isDir: true, markers, mtime: dirMtime(full) });
    }
    refuseIfKeeperHeld();   // the B-f276 remainder: no folder is an orphan of an UNREAD registry
    refileUnnamed(names);   // B-574d «browser-trace» follow: a set-aside folder no row names — filed again in the ledger (its Delete the person's)
    const registered = keeper ? keeper._reg().profiles.map((p) => p.dir).filter(Boolean) : [];
    const cands = T.orphanCandidates({ names: rows, registeredDirs: registered, base: abBase, now: now() }).filter((c) => !isGoing(c.dir));
    const sizes = await duBatch(cands.map((c) => c.dir));
    // row B-456e U1 (r9826 (5) / r9829 (8)): EACH FOLDER's KIND, its own words — held by a live process (refused at set-aside, said);
    // ANOTHER VibeSpace's by its lineage marker (its own group, never called an orphan); NO marker at all (older than the marker:
    // whose it is cannot be told); else this VibeSpace's own leftover. A person can always clean their own disk: each is set aside by
    // the person's press behind its confirm, never while a live process holds it
    const kindOf = (dir) => {
      if (keeper && typeof keeper.folderHeld === 'function' && keeper.folderHeld(dir)) return 'held';
      if (keeper && typeof keeper.folderOwner === 'function' && keeper.folderOwner(dir) === 'another') return 'another';   // row B-456e U2: a VibeSpace that uses this computer as a paired machine says so in the folder itself
      const lin = keeper && typeof keeper.lineageOfDir === 'function' ? keeper.lineageOfDir(dir) : null;
      return !lin || !lin.marked ? 'unmarked' : lin.ours ? 'orphan' : 'another';
    };
    // r10133 (e): one lock read (a readlink and the holder's own /proc) a candidate, and the loop is let go between candidates — never
    // the whole list in one stretch of the main loop
    const out = [];
    for (const c of cands) { out.push({ ...c, kind: kindOf(c.dir), bytes: sizes[c.dir] ?? null }); await new Promise((r) => setImmediate(r)); }
    return { base: abBase, orphans: out };
  }
  async function housekeeping() {
    refuseIfKeeperHeld();   // the B-f276 remainder: the panel says the hold, never an empty list of profiles
    // 主开发 r15273 (4): the record not home yet — its figures are said as being read (never as none), the rest of the panel is answered
    await recordWithin();
    const unreadOf = (sc) => { const code = recordUnread({ profileId: sc, marks: false }); return code ? { unread: code } : {}; };   // its steps could not be read: said so, never «none»
    const traceOf = (sc) => (reading() ? { n: 0, reading: true, limit: bytesLimit() } : { ...T.scopeDigest(loadIndex(sc)), ...usageOf(sc), ...unreadOf(sc) });
    const reg = keeper ? keeper._reg() : { profiles: [], leases: [], browsers: {} };
    const scope = T.sweepScope(reg.profiles);
    const sizes = await duBatch(scope.map((p) => p.dir).filter(Boolean));
    const dirFacts = {};
    for (const p of scope) if (p.dir) dirFacts[p.id] = { bytes: sizes[p.dir] ?? null, mtime: dirMtime(p.dir) };
    const rows = T.housekeepingVerdict({ profiles: reg.profiles, leases: reg.leases, browsers: reg.browsers, dirFacts, now: now() });
    for (const r of rows) {
      r.trace = traceOf(r.id);
      r.recordings = recordingsOf(r.id);
      r.recordingBytes = r.recordings.reduce((s, f) => s + f.bytes, 0);
      r.recording = [...recordings.values()].find((x) => x.profileId === r.id) || null;
      r.recordingRefused = recordingRefusals.get(r.id) || null;
      r.usage = keeper && typeof keeper.usageOf === 'function' ? keeper.usageOf(r.id) : null; // 2026-09-25: the live resource row (report only — memBytes + memMetric, `over`)
      r.refused = keeper && typeof keeper.egressRefusedOf === 'function' ? keeper.egressRefusedOf(r.id) : null; // row B-ae8c (主开发 r12154 (2)): the sites its list refused — memory only, null when none
      r.disk = keeper && typeof keeper.diskOf === 'function' ? keeper.diskOf(r.id) : null; // lane browser-disk-sample: the keeper's du sample {bytes, at, state} (the row's On disk)
      // row B-456e U2: whose it is on its paired machine, and what its Delete leaves there — the row's own words and its confirm read them here
      // (the confirm of a copy's row read a field this list never carried, and said the folder is deleted when only the record goes)
      { const kf = keeper && typeof keeper.keepsFolderOf === 'function' ? keeper.keepsFolderOf(r.id) : null; if (kf) { r.keepsFolder = kf; if (kf === 'held' && !(B.providerRow(r.provider) || {}).starts) r.keepsNoFolder = true; } }
      { const ew = keeper && typeof keeper.elsewhereFact === 'function' ? keeper.elsewhereFact(r.id) : null; if (ew) r.elsewhere = ew; }
      r.human = keeper && typeof keeper.humanOf === 'function' ? keeper.humanOf(r.id) : null; // BROWSE YOURSELF (B-6ae8): the user browsing it himself (the row's state line)
      r.display = keeper && typeof keeper.browserOf === 'function' ? ((keeper.browserOf(r.id) || {}).display || null) : null; // lane headless-fallback: its launch's display fact (headless instead of a window, and why)
      r.engineDropped = keeper && typeof keeper.browserOf === 'function' ? ((keeper.browserOf(r.id) || {}).engineDropped || null) : null; // lane hotfix-attach-engine-args: its engine's switches the attach road dropped (the row says so)
      // lane profile-lock-roll (L3): the machine its browser last started on, and the takeover of a previous name's lock (a day)
      r.launchHost = keeper && typeof keeper.browserOf === 'function' ? ((keeper.browserOf(r.id) || {}).host || null) : null;
      r.renamedFrom = keeper && typeof keeper.profile === 'function' ? require('../browser-profiles.js').renamedFromFact(keeper.profile(r.id), now()) : null;
      r.buildChoice = !!(require('../browser-profiles.js').providerRow(r.provider) || {}).buildChoice; // lane dc-browser-providers: the row's cell (Change build…, the build line) — the panel never asks the id
    }
    const eph = { scope: T.EPHEMERAL_SCOPE, trace: traceOf(T.EPHEMERAL_SCOPE) };
    const o = await orphans();
    // takeover C3: every managed ephemeral browser — the record, whose conversation, its state (the panel's Stop is the profile stop route)
    const ephemeralBrowsers = keeper && typeof keeper.ephemerals === 'function' ? keeper.ephemerals() : [];
    // 主开发 r10248 (2): THE LIST — browsers this hub could not prove its own (a door kept them, or the start's scan found a mark with no
    // hub id); absent when empty (the panel then shows nothing at all)
    const unprovenBrowsers = keeper && typeof keeper.unprovenBrowsers === 'function' ? keeper.unprovenBrowsers() : [];
    // lane browser-resume (§3.9): the KEPT browsers — a conversation's own browser's logins + tabs after it stopped (the
    // panel's "Kept browsers" rows: Forget; the route strips the tabs for an agent's token)
    const ks = keeper && typeof keeper.keptStore === 'function' ? keeper.keptStore() : null;
    let kept = [], keptLimits = null, keptSweep = null, keptUnread = null, keptRecovered = null, bindingsUnread = null, bindingsRecovered = null;
    if (ks) { try { kept = ks.list(); keptLimits = ks.limits(); keptSweep = ks.lastSweep(); keptUnread = typeof ks.heldFacts === 'function' ? ks.heldFacts() : null; keptRecovered = typeof ks.recoveredFacts === 'function' ? ks.recoveredFacts() : null; bindingsUnread = typeof ks.bindingsHeld === 'function' ? ks.bindingsHeld() : null; bindingsRecovered = typeof ks.bindingsRecovered === 'function' ? ks.bindingsRecovered() : null; } catch (e) { log.warn?.(`[browser-trace] the kept browsers could not be listed: ${e && e.message}`); } }
    return { profiles: rows, ephemeral: eph, ephemeralBrowsers, ...(unprovenBrowsers.length ? { unprovenBrowsers } : {}), kept, keptSweep, ...(keptUnread ? { keptUnread } : {}), ...(keptRecovered ? { keptRecovered } : {}), ...(bindingsUnread ? { bindingsUnread } : {}), ...(bindingsRecovered ? { bindingsRecovered } : {}), orphans: o.orphans, orphansBase: o.base, orphansWhy: o.why || null, forgotten: loadForgotten().slice().reverse(), going: keeper && typeof keeper.goingAsideRows === 'function' ? keeper.goingAsideRows() : [], ...(fgHold.held() ? { forgottenUnread: { file: 'browser-forgotten.json', code: fgHold.held().code, since: fgHold.held().since } } : {}), ...(fgDamaged ? { forgottenDamaged: { ...fgDamaged } } : {}), sweep: lastSweep,
      limits: { bytesPerProfile: bytesLimit(), ...(boundUnread() ? { settingsUnread: { code: 'browser_settings_unread' } } : {}), bytesDefault: T.TRACE_BYTES_PER_PROFILE, bytesFloor: T.TRACE_BYTES_FLOOR, recordingRetentionMs: RR.RECORDING_RETENTION_MS, recordingBytesPerProfile: RR.RECORDING_BYTES_PER_PROFILE, staleDays: T.STALE_PROFILE_DAYS, graceMs: T.INFLIGHT_GRACE_MS, recordingFloor: T.RECORDING_FLOOR, ...(keptLimits ? { keptOn: keptLimits.on, keptPerConversation: keptLimits.perConversation, keptTotal: keptLimits.total, ...(keptLimits.unread ? { keptUnread: { code: keptLimits.code } } : {}) } : {}) },
      traceOn: enabled(), ...(traceHeld() ? { traceUnread: traceHeld() } : {}), taps: [...taps.values()].map((tp) => ({ sessionId: tp.sessionId, profileId: tp.profileId, entries: tp.entries, pending: tp.pending.size })), version: keeper && keeper._facts ? keeper._facts.lastVersion() ?? null : null };
  }

  // ── boot / timers ──
  /** the taps of the browsers RUNNING now (their leases): the boot's arming, and (r3941 (2)) the settings' LIFT's — a hold at a start armed
   *  none, and the trace the person turned on comes back with no restart and no launch. watch() is idempotent (an armed tap stays). */
  async function armRunning() {
    let armed = 0;
    if (keeper && enabled()) {
      const reg = keeper._reg();
      // lane H: a managed ephemeral browser that is READY (adopted across the restart) is tapped too — scope `ephemeral`,
      // on THAT browser; never a screencast (a per-profile opt-in), never a sub-agent's (its pairs are not its session's)
      for (const l of reg.leases) {
        const rec = reg.browsers[l.profileId];
        if (rec && rec.state === 'ready' && !l.sessionId && l.peer && holderLeaseLive(l.browserKey, l.profileId)) { const r = await watchHolder({ holderKey: l.browserKey, profileId: l.profileId }); if (r && r.ok) armed++; continue; }   // row B-98ea unit 2c: a linked holder adopted across a restart
        if (!rec || rec.state !== 'ready' || !l.sessionId) continue;
        if (typeof keeper.isEphemeral === 'function' && keeper.isEphemeral(l.profileId)) { const r = await watch({ sessionId: l.sessionId, profileId: null, browserKey: l.browserKey, child: B.isChildKey(l.browserKey) }); if (r.ok) armed++; continue; } // naive study 2: a sub-agent's too
        const r = await watch({ sessionId: l.sessionId, profileId: l.profileId }); if (r.ok) armed++; maybeStartRecording(l.profileId, l.browserKey, l.sessionId).catch(() => { });
      }
    }
    return armed;
  }
  /** r3941 (2): the settings READ again — what the hold turned off comes back (the hub's ONE lift hook calls this). r4060: a person's OWN
   *  browsing tap (their opt-in recording of their own tab) is armed too while they drive, and the open views are told at once (the panel
   *  and the replay pane by the housekeeping word, the conversation's cards and the live view's Actions pane by the status). A second lift
   *  doubles nothing: watch() and watchHuman() keep an armed tap as it is. */
  function settingsLifted() {
    if (!enabled()) return Promise.resolve(0);
    return (async () => {
      let armed = await armRunning();
      try {
        const reg = keeper && typeof keeper._reg === 'function' ? keeper._reg() : { profiles: [] };
        for (const p of reg.profiles || []) {
          const h = keeper && typeof keeper.humanOf === 'function' ? keeper.humanOf(p.id) : null;
          if (h && h.state === 'driving' && h.browserKey) { const r = await watchHuman({ key: h.browserKey, profileId: p.id }); if (r && r.ok) armed++; }
        }
      } catch (e) { log.warn?.(`[browser-trace] a person's own browsing could not be armed at the settings' lift: ${e && e.message}`); }
      bc({ type: 'browser-housekeeping-updated', sweep: { lifted: true } });
      bc({ type: 'browser-trace-status', code: 'settings-lifted', sessionId: null, profileId: null, browserKey: null });
      return armed;
    })().catch((e) => { log.warn?.(`[browser-trace] the taps could not be armed at the settings' lift: ${e && e.message}`); return 0; });
  }
  async function boot() {
    loadForgotten();
    if (keeper && typeof keeper.onLease === 'function' && !unsubLease) unsubLease = keeper.onLease(onLeaseEvent);
    if (keeper && typeof keeper.addDigest === 'function') keeper.addDigest(digest);
    const armed = await armRunning();
    // 2026-09-27: a session left open by the last run is RE-OPENED when its lease came back (the keeper re-adopted it),
    // else it ENDS with reason `restart` at its last known moment (its last action, else its start)
    let reopened = 0, endedAtBoot = 0;
    try {
      await readRecord();   // 主开发 r15273 (4): off the loop — asked by the wiring already, or here
      if (sweepStopped) return { armed, reopened, endedAtBoot, sweep: null };   // the hub stopped meanwhile (shutdown recorded what waited)
      const reg = keeper ? keeper._reg() : { leases: [] };
      // the B-f276 remainder: a HELD registry names no lease — every session left open would END («restart») while its browser lives on
      if (keeper && typeof keeper.held === 'function' && keeper.held()) throw Object.assign(new Error('the profile registry is held — the sessions left open stay open until it reads'), { quiet: true });
      for (const [k, o] of [...openSessions.entries()]) {
        if (!o.fromDisk) continue;
        const held = (reg.leases || []).some((l) => l.browserKey === o.browserKey && (o.profileId ? l.profileId === o.profileId : (typeof keeper.isEphemeral === 'function' && keeper.isEphemeral(l.profileId))));
        if (held) { o.fromDisk = false; reopened++; continue; }
        openSessions.delete(k);
        endOpen(o.scope, o, 'restart', o.count, Math.max(o.at, o.lastAt || 0));
        endedAtBoot++;
      }
    } catch (e) { log.warn?.(`[browser-trace] boot session check failed: ${e && e.message}`); }
    if (reopened || endedAtBoot) log.log?.(`[browser-trace] boot: ${reopened} browser session(s) re-opened (their lease came back), ${endedAtBoot} ended (restart)`);
    // r4522 (B-360d): the boot's own sweep holds no step of the boot — started, never awaited; its own journal line says what it removed
    sweep().catch((e) => { if (!(e && e.code === 'stopping')) log.warn?.(`[browser-trace] boot sweep failed: ${e && e.message}`); });
    if (!timer && sweepEveryMs > 0) { timer = setInterval(() => { sweep().catch((e) => { if (!(e && e.code === 'stopping')) log.warn?.(`[browser-trace] sweep failed: ${e && e.message}`); }); }, sweepEveryMs); if (timer.unref) timer.unref(); }
    return { armed, reopened, endedAtBoot, sweep: null };
  }
  /**
   * WHAT WAS IN FLIGHT AT A TAKEOVER (the owner's ruling, 2026-09-27): the keeper asks at the instant; the tap of that
   * (conversation, browser) — a profile's, the conversation's ephemeral one, a helper's (`child:<key>`) — answers PURE
   * `inFlightAt(ring, at)`. No tap (the trace is off, or the browser was never tapped) ⇒ [] (the mediator's aborted
   * calls then name what was cut).
   */
  function inFlightFor({ sessionId = null, browserKey = null, profileId = null, at = 0 } = {}) {
    const childKey = !profileId && browserKey && B.isChildKey(browserKey) ? String(browserKey) : null;
    let tp = sessionId ? taps.get(tapKey(sessionId, profileId, childKey)) : null;
    if (!tp) tp = [...taps.values()].find((x) => (profileId ? x.profileId === profileId : !x.profileId && (childKey ? x.childKey === childKey : !x.childKey)) && (x.browserKey === browserKey || x.wantKey === browserKey)) || null;
    return tp ? INT.inFlightAt(tp.ops, at) : [];
  }
  function install() {
    if (keeper && typeof keeper.onLease === 'function' && !unsubLease) unsubLease = keeper.onLease(onLeaseEvent);
    if (keeper && typeof keeper.addDigest === 'function') keeper.addDigest(digest);
    if (keeper && typeof keeper.setInFlightReader === 'function') keeper.setInFlightReader(inFlightFor); // the owner's ruling (2026-09-27)
  }
  function shutdown() { stopAt = tick(); sweepStopped = true; if (first) recordHome(first); for (const [sc, rw] of [...rewriting]) { rewriting.delete(sc); const lines = rw.flushing.concat(rw.held); try { if (lines.length && outFor()) throw Object.assign(new Error('the storage does not answer'), { code: 'no_answer' }); if (lines.length) fs.appendFileSync(rw.file, (halfLine.has(rw.file) ? '\n' : '') + lines.join(''), { mode: FILE_MODE }); } catch (e) { log.warn?.(`[browser-trace] ${lines.length} held index line(s) not written at the stop (${sc}): ${e && e.code}`); } } /* r4522 (B-360d): at the hub's stop, a rewrite not yet handed to the writer never lands (sweepStopped) — its held appends are written NOW to the index that stands. B-574d «browser-trace» (the stop's windows with the writer): a HANDED rewrite is made again (rederived) — in neither of the exit's passes; one IN FLIGHT was settled by the exit's first pass (a started rename is never taken back), before this stop — so these lines land in the index that stands: the new one when it landed, the old one when it is still owed (its file keeps its previous bytes until the next sweep); a batch whose append is in flight is written again (a later line of an id supersedes the earlier) */ fgHold.stop(); if (timer) clearInterval(timer); timer = null; for (const tp of [...taps.values()]) { if (tp.human || tp.holder) unwatchKey(tp.key); else unwatch({ sessionId: tp.sessionId, profileId: tp.profileId }); } try { unsubLease?.(); } catch { /* */ } unsubLease = null; laneStop();   // B-574d: LAST — the taps above gave their last steps to the lane; what waits is written in this turn
  }

  return {
    wentOn, enabled, traceHeld /* r3941 (3) */, readRecord, reading, recordWithin, recordUnread /* 主开发 r15273 (4): the first read, off the loop */, settingsLifted /* r3941 (2) */, watch, unwatch, watchHuman, unwatchHuman, watchHolder, unwatchHolder, list, entry, framePath, frameInHand /* B-574d: a picture not on disk yet, its bytes */, whenWritten /* B-574d: a suite that reads the FILES waits for the lane */, sweep, housekeeping, sessions, sessionEntries, chatCardsFor, startSession, endSession, usageOf, bytesLimit, orphans, forgetProfile, forgetOrphan, deleteForgotten, adoptOrphan,
    maybeStartRecording, stopRecording, recordingsOf, recordingPath, digest, boot, install, shutdown, inFlightFor,
    traceRoot, recRoot, forgottenFile, abBase, sweepRunningSince, sweepPressBound /* r4703: the sweep-now route's «still running» */, _replaceIndex: replaceIndex /* r4739: the suite's seam for a replace */, _appendIndex: appendIndex /* r4522 (B-360d): the suite's seam — an action's own append road (appendIndex), asked while a sweep is held */, _forgottenHold: fgHold /* r3008: a suite asks its read again (the ladder's try, never a clock) */, _taps: taps, _recordings: recordings, _onRecord: onRecord, _lastSweep: () => lastSweep, _openSessions: openSessions,
  };
}

module.exports = { create, SWEEP_EVERY_MS, SWEEP_SLICE /* r4522 */, SWEEP_HOLD_MAX, SWEEP_PRESS_BOUND_MS /* r4703 */, INDEX_FILE, ARM_RETRY_MS, STEP_PICS_MAX, STEP_SLOW_MS, STOP_BOUND_MS /* B-574d */, RECORD_WAIT_MS };
