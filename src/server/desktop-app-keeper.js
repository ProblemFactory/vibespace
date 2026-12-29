'use strict';
/**
 * DESKTOP-APP KEEPER — the REGISTRY + POLICY of every desktop application
 * VibeSpace opens in a window (docs/design-desktop-apps.zh.md §2 row 3; P8-1,
 * 2026-09-13; r2 2026-09-14). ORCH tier: it knows NO application, NO rung and
 * touches NO WebSocket (the bridge is src/server/desktop-stream.js, the
 * routes src/routes/desktop-apps.js).
 *
 * LANE C1 (2026-09-25, docs/design-desktop-apps-seamless.zh.md §3.5): the
 * half that happens ON THE MACHINE — bring-up, part identity, the marker
 * census, teardown, the fit belt, window enumeration, the resource SAMPLE and
 * the record file — moved VERBATIM to the SHARED src/desktop-serve.js (the
 * daemon bundles the same module; its essay carries the keeper's ten rules).
 * THIS file keeps what a hub decides: the x5 viewer election, the IDLE
 * verdict, the resource REPORT (never a stop — the 2.369.171 law), the Scale ▸
 * relaunch's seat carry, and the broadcasts. For device #0 the machine keeper
 * runs IN-PROCESS and the two halves share ONE store (data/desktop-apps.json,
 * every record `hostId: 'local'`): the hub's policy reaches it through the
 * install hooks, called exactly where the pre-extraction keeper ran that code,
 * so the local behaviour is byte-identical. A paired device's apps are reached
 * through src/server/desktop-access.js (the `desktop-serve` agentd op).
 *
 * The policy, as it always was:
 *   · a COUNT CAP (a refusal AT LAUNCH naming the holders — never a kill;
 *     counted by the machine over its own sessions)
 *   · a RESOURCE REPORT, NEVER A STOP (the owner's 2026-09-25 ruling: "这个
 *     keeper到底是干啥的，没必要别乱加会影响使用的feature" — a person is using
 *     this app; Chrome legitimately passes any fixed ceiling). One /proc
 *     sample per GUARD_SAMPLE_MS over the whole session set; memory = ΣPss
 *     (never a sum of VmRSS), judged by src/runaway-guard.js against
 *     src/keeper-limits.js (a browser row by the browser numbers, `guardFor`).
 *     OVER ⇒ the live row carries it, a server notice when a crossing begins
 *     (r2: re-armed only by 3 clear samples under 90 % of the line, never
 *     within an hour of the last one, re-sent under the same key when no
 *     client received it), telemetry `desktop-app-resource` — and the
 *     app keeps running: no stop, no park, no profile removed. Until
 *     2026-09-25 this was a runaway STOP + an hour's PARK + the profile
 *     deleted; the headless OpenCode serve keeps that policy, nothing a
 *     person uses does
 *   · per-app IDLE timeout from the last INPUT the bridge reported (DA3:
 *     30 min default, settings `desktop.idleTimeoutMin`, 0 = never; "keep
 *     running" is one explicit action)
 *   · stop = SIGTERM the app, then the picture server, then the WM, then the
 *     X display, each VERIFIED gone (SIGKILL after a grace), then whatever
 *     still carries the session marker (rule 10) — no orphans on a machine
 *     with a readable /proc (the machine half's rules 1–10, src/desktop-serve.js)
 *   · every state change is saved AND broadcast (`desktop-apps-updated`)
 */
const M = require('../desktop-apps');
const RG = require('../runaway-guard'); // the ONE resource verdict + guard pick + report level (2026-09-25: report only, never a stop)
const LIMITS = require('../keeper-limits');
const displayFacts = require('../desktop-display');
// B-91aa: on the hub (device #0) the belt's X tools are started by THE STARTER (one small process), never by a fork of the hub
displayFacts.useStarter(require('./child-starter').childStarter());
require('../mark-carriers.js').useStarter(require('./child-starter').childStarter());   // row B-6bb9: and the look for what a session left behind
const DV = require('../desktop-viewers');
const DS = require('../desktop-serve'); // THE MACHINE HALF (SHARED — the daemon bundles it)
const fs = require('fs');
const path = require('path');
const SR = require('../store-read.js');   // B-f276's remainder (lane bl-windows): the paired machines' file under THE STORE READ
const namedError = (code, msg) => { const e = new Error(msg); e.code = code; return e; };

/** P8-2 x5 defaults (2.369.156, the verifier's two INFO items made the
 *  product's defaults): when the ACTIVE viewer's socket closes while other
 *  viewers remain, the seat is HELD for its pane for VIEWER_GRACE_MS — a
 *  page reload or a network blip must not hand the app to another device;
 *  the same pane (or the window that names it as its predecessor, `prev`)
 *  reconnecting inside the grace takes the seat back, and only when the
 *  grace runs out is the most recently active remaining viewer elected. */
const VIEWER_GRACE_MS = 5000;
/** Desktop A r1: a Scale ▸ relaunch CARRIES the old window's active pane to the successor — held (every other joiner
 *  blocked) through the old session's teardown, then for RELAUNCH_SEAT_MS after the answer for that pane to attach.
 *  Without it the relaunching client (it learns the successor from the HTTP answer, after the teardown) always lost the
 *  first-attach election to a client that retargeted from the `replacedBy` broadcast (measured: the blocked one won). */
const RELAUNCH_SEAT_MS = 10000;
/** The xpra rung's app title for a BLOCKED pane (it has no protocol session
 *  to read it from): re-read from X (`windows(id)`, two spawns) when a
 *  blocked seat appears and on the tick while one exists, at most this often. */
const XPRA_TITLE_EVERY_MS = 10000;
/** LANE C2 — the hub's REGISTRY of a paired machine's apps (D8: the device holds the record, the hub keeps what it
 *  last saw so a restart can show — and re-ask — an app whose machine is not answering): data/<REMOTE_FILE>, ONE
 *  file beside the local store and never inside it (the local machine keeper owns data/desktop-apps.json whole; a
 *  remote record there would be judged by THIS machine's pids and reaped). */
const REMOTE_FILE = 'desktop-apps-hosts.json';
/** A launching remote record is re-asked this often until it settles (the tick's cadence would make the window wait
 *  up to a whole TICK_MS after the device's app was ready); bounded by REMOTE_SETTLE_MS. */
const REMOTE_FOLLOW_MS = 400;
const REMOTE_SETTLE_MS = 45000;
/** A machine that did not answer is re-asked at most this often (every live record of an offline machine would
 *  otherwise start a connect attempt per tick). */
const REMOTE_OFFLINE_RETRY_MS = 30000;

/**
 * @param {object} deps
 *   dataDir        — the instance's data/ (record + per-app logs)
 *   env            — () => sanitised base env (ws-handler.agentEnv), NEVER process.env
 *   broadcast      — (msg) => void  (desktop-apps-updated)
 *   serverSetting  — (key) => value (desktop.idleTimeoutMin, desktop.backendPrefs, desktop.appScale)
 *   getTelemetry   — () => telemetry | null
 *   singleton      — optional () => ({ running, display, port, authFile, refresh? }) — the
 *                    pre-existing in-container desktop (src/vnc.js) for the
 *                    desktop-singleton rung; absent ⇒ that rung never resolves.
 *                    `refresh()` (= vnc.js status()) is asked before every verdict.
 *   display        — the desktop-display module (injectable for the suite)
 *   limits         — src/keeper-limits (injectable: the resource suite shrinks them)
 *   getUserTodos   — optional () => the For-you store (lane app-display-notify-sink: an app's notification that needs the person)
 *   serverNotice   — optional (key, text, opts) => number — the resource report (server.js's notice; returns the clients
 *                    it reached — 0 ⇒ the report level re-sends the same key on the next over sample)
 *   registryRows   — the registry (default DEFAULT_REGISTRY; the suite hands a CPU burner)
 *   backends       — the capability table (default M.DISPLAY_BACKENDS; the suite hands a copy
 *                    with a fourth rung to prove this file needs no change for one)
 *   log, now, tickMs, geometry, hostId
 *   fitSlowBeltMs  — the settled belt's cadence (default FIT_SLOW_BELT_MS; the suite shrinks it)
 *   viewerGraceMs  — x5: how long the active pane's seat is held after its socket closed (default VIEWER_GRACE_MS; 0 = re-elect at once)
 *   relaunchSeatMs — A r1: how long a relaunch's carried seat waits for its pane after the answer (default RELAUNCH_SEAT_MS)
 */
function create({ dataDir, env, broadcast, serverSetting = () => undefined, getTelemetry = () => null, serverNotice = null, singleton = null, getUserTodos = () => null,
  display = displayFacts, limits = LIMITS, registryRows = M.DEFAULT_REGISTRY, backends = M.DISPLAY_BACKENDS, log = console, now = Date.now, tickMs = DS.TICK_MS, guardSampleMs = null, geometry, hostId = null, fitSlowBeltMs = DS.FIT_SLOW_BELT_MS, viewerGraceMs = VIEWER_GRACE_MS, relaunchSeatMs = RELAUNCH_SEAT_MS,
  access = null, hostLabel = (h) => h, remoteHosts = () => [], writer = undefined } = {}) {
  if (!dataDir) throw new Error('desktop-app-keeper: dataDir is required');
  if (typeof env !== 'function') throw new Error('desktop-app-keeper: env must be a function returning the sanitised base env');

  // ── state (the POLICY's; the machine's lives in src/desktop-serve.js) ──
  const guard = new Map();      // id -> { prev, hotSince, report: { reported, crossings }, memOffSaid } (the report level's slot)
  const live = new Map();       // id -> { cpuPct, memBytes, memMetric, rssBytes (deprecated), pids, over, since, sampledAt }
  // P8-2 x5 — THE VIEWERS of each app window (docs/design-desktop-apps §7 P8-2 "x5 多客户端 = 单活跃 viewer"): ONE active
  // human viewer per window, the rule PURE in src/desktop-viewers.js. Viewer ids only — the sockets are the bridge's (this
  // file touches no WebSocket); never persisted: a restart re-elects from the sockets that come back.
  const viewerSets = new Map(); // id -> { active: viewerId|null, entries: Map viewerId -> {viewerId, pane, label, since, joinedAt}, paneActiveAt: Map pane -> ms, grace: {pane, timer, until}|null }
  const viewerListeners = new Set();
  const titleReads = new Map(); // id -> { at, inflight } (x5: the xpra rung's app title for a blocked pane)
  let dirty = false;            // the report's live row changed (the machine's end-of-tick commit carries it)
  let timer = null;
  // lane browser-display-holders: a browser display's holders (declared before the machine is installed — its hooks call view)
  let browserHoldersOf = null;            // (profileId, displayId) => { holders, userStopped? } — the browser keeper's (setBrowserHolders)
  const holdersSeen = new Map();          // display record id → the holders digest the last browserHoldersMoved sent (a move ⇒ one broadcast)
  const displayStopListeners = new Set(); // ({ profileId, displayId, by }) => void — a person stopping a browser's display

  // THE MACHINE KEEPER of device #0 — in-process, ONE store shared with this registry; the policy is handed in as hooks
  // lane lg-store-writes (主开发 2026-11-20 03:10Z): the hub's record file is written by the process's store writer (off the loop;
  // a suite may hand its own, or null for the release's write at the call) — the device agent hands none
  const machine = DS.install({ dataDir, env, serverSetting, singleton, display, limits, registryRows, backends, log, now, tickMs, guardSampleMs, geometry, hostId, fitSlowBeltMs,
    writer: writer === undefined ? require('../store-writer.js').storeWriter() : writer,
    hooks: { view, onCommit: () => { dirty = false; notify(); }, idle: idleVerdict, readyTick, onSample: reportSample, onTeardown, onWitness: notifyWitness, onNotify, onQuickExit },
    remoteapp: { setup: (h) => acc().remoteappSetup(h), forward: (h) => acc().remoteappForward(h), signin: (h) => acc().remoteappSignin(h) } }); // lane remoteapp-r1a: a RemoteApp's way to its machine (late-bound); r1b: + the first connection's sign-in
  /** The shared store, read through the machine (it owns load/save). */
  const store = { get apps() { return machine._store().apps; } };

  /** lane apps-dialog-fast: this machine's "Installed outside VibeSpace" listing landed — ONE `desktop-apps-witness`
   *  {host, witness, rows} to every client; an open launcher patches its group in place (it never waited for the walk). */
  function notifyWitness({ witness, rows }) {
    try { broadcast?.({ type: 'desktop-apps-witness', host: 'local', witness, rows }); } catch (e) { log.warn?.(`[desktop] witness broadcast failed: ${e.message}`); }
  }
  function notify() {
    try { broadcast?.({ type: 'desktop-apps-updated', apps: listApps() }); } catch (e) { log.warn?.(`[desktop] broadcast failed: ${e.message}`); }
    signalFileChanges();
    // x5: a session that ended takes its viewer set with it — the bridge's refresh closes the sockets it still holds open
    for (const id of [...viewerSets.keys()]) { const r = recOf(id); if (!r || !M.isLiveState(r.state)) { clearGrace(viewerSets.get(id)); viewerSets.delete(id); titleReads.delete(id); publishViewers(id); } }
  }
  /**
   * §7.9 — THE AFTER-EDIT SIGNAL (docs/design-desktop-apps.zh.md §7.9): a document's app ENDED and the machine that
   * holds the file recorded it changed (src/desktop-serve.js noteFileEnd: its mtime at the teardown vs at launch) ⇒
   * ONE `file-changed {host, path, mtime}` to every client — `host` null for this machine, the paired machine's id
   * otherwise (the file explorer's / the code editor's `host`); the code editor's freshness check honours it (a clean
   * editor reloads, a dirty one shows its disk chip) and any viewer of that file may. Once per record: stamped
   * `fileSignalledAt` on the local record (saved with the machine's next commit) or on the hub's row of a paired
   * machine's record, so a restart or a re-broadcast never repeats it. An unchanged file says nothing.
   */
  function signalFileChanges() {
    const out = [];
    let local = false;
    for (const rec of Object.values(store.apps)) {
      if (!rec || !rec.file || rec.fileChanged !== true || rec.fileSignalledAt || M.isLiveState(rec.state)) continue;
      rec.fileSignalledAt = now(); local = true; out.push({ host: null, rec });
    }
    for (const [hid, h] of Object.entries(remote.hosts || {})) {
      for (const rec of Object.values((h && h.apps) || {})) {
        if (!rec || !rec.file || rec.fileChanged !== true || M.isLiveState(rec.state)) continue;
        const hub = hubRow(hid, rec.id);
        if (hub.fileSignalledAt) continue;
        hub.fileSignalledAt = now(); remoteDirty = true; out.push({ host: hid, rec });
      }
    }
    for (const { host, rec } of out) {
      try { broadcast?.({ type: 'file-changed', host, path: rec.file, mtime: Number.isFinite(rec.fileMtimeAtEnd) ? rec.fileMtimeAtEnd : null, by: 'desktop-app', appId: rec.id, label: rec.label || null }); }
      catch (e) { log.warn?.(`[desktop] file-changed broadcast failed: ${e.message}`); }
      log.log?.(`[desktop] ${rec.id}: its file changed on ${host || 'this machine'} while it was open — told every client (file-changed)`);
    }
    if (local) machine.markDirty();
  }
  /** The stored record of an id on ANY machine (the local store first) — the remote one as the hub last saw it. */
  function recOf(id) { return store.apps[id] || (remoteOf(id) || {}).rec || null; }
  function commit() { machine.commit(); }

  // ── P8-2 x5: the viewer election (see the state block) ──
  const seatOf = (id) => { let s = viewerSets.get(id); if (!s) { s = { active: null, entries: new Map(), paneActiveAt: new Map(), grace: null }; viewerSets.set(id, s); } return s; };
  const clearGrace = (s) => { if (s && s.grace) { clearTimeout(s.grace.timer); s.grace = null; } };
  /** The `desktop-app-viewers` payload: viewers by their PUBLIC pane key, the active pane (never a socket's id) —
   *  during a grace the pane that holds the seat while it reconnects (so the others stay blocked, never "nobody"). */
  function viewersView(id) { const s = viewerSets.get(id); return DV.viewersView(id, { active: s ? s.active : null, activePane: s && s.grace ? s.grace.pane : null }, s ? [...s.entries.values()] : []); }
  function publishViewers(id) {
    const v = viewersView(id);
    try { broadcast?.(v); } catch (e) { log.warn?.(`[desktop] viewers broadcast failed: ${e.message}`); }
    for (const fn of viewerListeners) { try { fn(id, v); } catch (e) { log.warn?.(`[desktop] a viewers listener failed: ${e && e.message}`); } }
  }
  /** Moves the active seat, stamping the instant each pane stopped / started being active (the re-election's recency). */
  function moveActive(s, viewerId) {
    const t = now();
    const prev = s.active != null ? s.entries.get(s.active) : null;
    if (prev) s.paneActiveAt.set(prev.pane, t);
    s.active = viewerId != null ? String(viewerId) : null;
    const cur = s.active != null ? s.entries.get(s.active) : null;
    if (cur) s.paneActiveAt.set(cur.pane, t);
  }
  const paneOf = (s, viewerId) => { const e = viewerId != null ? s.entries.get(String(viewerId)) : null; return e ? e.pane : null; };
  /** A viewer's socket opened. The first one (or the first after the active one left) becomes active; the ACTIVE
   *  pane reconnecting through a NEWER socket takes the seat with it at once (LOW-4: a pane is one client — its older
   *  socket may be a silent drop the pings have not noticed yet, up to two rounds); during a grace the seat is the
   *  held pane's (or its successor's, `prev`), every other joiner is blocked. */
  function viewerJoined(id, { viewerId, pane = null, prev = null, label = '' } = {}) {
    if (!id || !viewerId) return null;
    const s = seatOf(id);
    const v = String(viewerId), p = String(pane || viewerId), pv = prev != null && prev !== '' ? String(prev) : null;
    const t = now();
    let since = t;
    for (const e of s.entries.values()) if (e.pane === p && e.since < since) since = e.since; // a pane reconnecting keeps its first join
    s.entries.set(v, { viewerId: v, pane: p, label: String(label || '').slice(0, 80), since, joinedAt: t });
    const cur = s.active != null ? s.entries.get(s.active) : null;
    if (cur && cur.pane === p && s.active !== v) {
      moveActive(s, v);
      log.log?.(`[desktop] ${id}: the active pane ${p} reconnected through a new socket — the seat moves to it (a pane is one client; its older socket is cut)`);
    } else if (s.grace && (s.grace.pane === p || (pv !== null && s.grace.pane === pv))) {
      const held = s.grace.pane;
      clearGrace(s);
      if (held !== p && s.paneActiveAt.has(held)) s.paneActiveAt.set(p, s.paneActiveAt.get(held)); // the successor inherits its predecessor's recency
      moveActive(s, v);
      log.log?.(`[desktop] ${id}: pane ${p}${held !== p ? ` (the successor of pane ${held})` : ''} came back inside the ${Math.round(viewerGraceMs / 1000)} s grace — it keeps the seat`);
    } else if (!s.grace) {
      const next = DV.activeAfterJoin({ active: s.active }, [...s.entries.values()], v);
      if (next !== s.active) { moveActive(s, next); log.log?.(`[desktop] ${id}: viewer pane ${p} is ACTIVE (first attach) — its pane drives the app, the others are blocked`); }
    }
    publishViewers(id);
    if (s.active !== v) refreshAppTitle(id, 'blocked-join'); // a blocked pane has no protocol to name the app — the record does (xpra rung)
    return viewersView(id);
  }
  /** The grace ran out with nobody back: the most recently active remaining viewer takes over. */
  function graceExpired(id) {
    const s = viewerSets.get(id);
    if (!s || !s.grace) return;
    const held = s.grace.pane;
    s.grace = null;
    if (s.active == null) {
      const next = DV.nextActive([...s.entries.values()], null, s.paneActiveAt);
      if (next) { moveActive(s, next); log.log?.(`[desktop] ${id}: pane ${held} did not come back within ${Math.round(viewerGraceMs / 1000)} s — pane ${paneOf(s, next)} (the most recently active) takes over`); }
    }
    publishViewers(id);
  }
  /** A viewer's socket closed: when it was the active one and others remain, the seat is HELD for its pane for
   *  viewerGraceMs (a reload / a blip must not hand the app to another device), then the most recently active
   *  remaining viewer takes over; with a grace of 0 at once. */
  function viewerLeft(id, viewerId) {
    const s = viewerSets.get(id);
    const v = viewerId != null ? String(viewerId) : null;
    if (!s || v == null || !s.entries.has(v)) return false;
    const wasActive = s.active === v;
    const leftPane = paneOf(s, v);
    if (wasActive) moveActive(s, null);
    s.entries.delete(v);
    if (wasActive && s.entries.size) {
      if (viewerGraceMs > 0) {
        clearGrace(s);
        const timer = setTimeout(() => graceExpired(id), viewerGraceMs);
        timer.unref?.();
        s.grace = { pane: leftPane, timer, until: now() + viewerGraceMs };
        log.log?.(`[desktop] ${id}: the active viewer (pane ${leftPane}) left — its seat is held ${Math.round(viewerGraceMs / 1000)} s for it to come back, the others stay blocked`);
      } else {
        const next = DV.nextActive([...s.entries.values()], v, s.paneActiveAt);
        if (next) { moveActive(s, next); log.log?.(`[desktop] ${id}: the active viewer (pane ${leftPane}) left — pane ${paneOf(s, next)} (the most recently active) takes over`); }
      }
    } else if (wasActive) log.log?.(`[desktop] ${id}: the active viewer (pane ${leftPane}) left — nobody else is watching`);
    if (!s.entries.size) { clearGrace(s); viewerSets.delete(id); }
    publishViewers(id);
    return true;
  }
  /** "Resume here": this viewer becomes the active one, the previous active one is blocked (a pending grace ends —
   *  a person's explicit move wins). */
  function takeoverViewer(id, viewerId) {
    const s = viewerSets.get(id);
    const v = viewerId != null ? String(viewerId) : null;
    if (!s || v == null || !s.entries.has(v)) return { ok: false, code: 'no_viewer', error: `no live viewer of ${id} by that id — the pane is not connected (reconnect, then Resume here)` };
    if (s.active === v) return { ok: true, already: true, viewers: viewersView(id) };
    const prevPane = paneOf(s, s.active) || (s.grace ? s.grace.pane : null);
    clearGrace(s);
    moveActive(s, v);
    log.log?.(`[desktop] ${id}: pane ${paneOf(s, v)} RESUMED here — it is active${prevPane ? `, pane ${prevPane} is blocked` : ''}`);
    publishViewers(id);
    refreshAppTitle(id, 'takeover'); // the pane just blocked keeps its last protocol title; the record's is re-read for later joiners
    return { ok: true, already: false, viewers: viewersView(id) };
  }
  /** x5 LOW-2: the app window's OWN title on the xpra rung's RECORD (the keeper-fitted rungs record it at every fit
   *  run): a blocked pane has no protocol session, so without this its overlay named the launch label. Read from X
   *  (`windows(id)` — the seamless rows, the main = the largest classed one, PURE `appMainWindow`) when a blocked
   *  seat appears, at a takeover, and on the tick while one exists — at most every XPRA_TITLE_EVERY_MS; an
   *  unreadable name keeps the last one. Fire-and-forget: a failure is a log line, never a thrown join. */
  function refreshAppTitle(id, why) {
    const rec = recOf(id);
    if (!rec || rec.state !== 'ready' || !M.capsOf(rec, backends).perWindow) return null;
    let tr = titleReads.get(id);
    if (!tr) { tr = { at: 0, inflight: null }; titleReads.set(id, tr); }
    if (tr.inflight) return tr.inflight;
    const t = now();
    if (why === 'tick' && t - tr.at < XPRA_TITLE_EVERY_MS) return null;
    if (why !== 'tick' && t - tr.at < 1000) return null; // a burst of joins reads X once
    tr.at = t;
    tr.inflight = (async () => {
      const r = await windows(id);
      if (!r || !r.ok) return null;
      const main = M.appMainWindow(r.windows.map((w) => ({ ...w, name: w.title })), { seamless: true }); // windows(id) already kept only the app's own rows on this rung
      const title = main ? M.windowTitleOf(main.name) : null;
      const ro = store.apps[id] ? null : remoteOf(id);
      if (ro) { // lane C2: a paired machine's record — the title is the HUB's row (the device's record never learns it)
        const hub = hubRow(ro.hostId, id);
        if (title && ro.rec.state === 'ready' && hub.appTitle !== title) { hub.appTitle = title; saveRemote(); notify(); }
        return title;
      }
      const cur = store.apps[id];
      if (title && cur && cur.state === 'ready' && cur.appTitle !== title) { cur.appTitle = title; commit(); }
      return title;
    })().catch((e) => { log.warn?.(`[desktop] ${id}: could not read the app's title (${why}): ${e && e.message}`); return null; }).finally(() => { tr.inflight = null; });
    return tr.inflight;
  }
  function activeViewer(id) { const s = viewerSets.get(id); return s ? s.active : null; }
  /** Desktop A r1 — a relaunch CARRIES the seat: the old window's active pane (or the pane its grace holds) holds the
   *  successor's seat as a grace with NO timer (the old session is still being torn down — however long that takes,
   *  every other joiner is blocked; the same pane attaching takes it through viewerJoined's grace branch). The returned
   *  `arm()` starts the RELAUNCH_SEAT_MS countdown once the answer is out; nobody active on the old window ⇒ nothing
   *  carried (arm is a no-op). */
  function carrySeat(fromId, toId) {
    const from = viewerSets.get(fromId);
    const pane = from ? (paneOf(from, from.active) || (from.grace ? from.grace.pane : null)) : null;
    if (!pane || !toId) return () => {};
    const s = seatOf(toId);
    if (s.active != null) return () => {}; // somebody already holds the successor (never overridden)
    clearGrace(s);
    const hold = { pane, timer: null, until: null };
    s.grace = hold;
    if (from.paneActiveAt.has(pane)) s.paneActiveAt.set(pane, from.paneActiveAt.get(pane));
    log.log?.(`[desktop] ${toId}: the relaunch of ${fromId} carries the seat — pane ${pane} holds it, other clients attach blocked`);
    publishViewers(toId);
    return () => {
      if (s.grace !== hold || viewerSets.get(toId) !== s) return; // taken (or the set is gone): nothing to arm
      hold.until = now() + relaunchSeatMs;
      hold.timer = setTimeout(() => graceExpired(toId), relaunchSeatMs);
      hold.timer.unref?.();
    };
  }
  /** The bridge's hook: every change of a window's viewer set (join / leave / takeover / the session ended). */
  function onViewers(fn) { if (typeof fn !== 'function') return () => {}; viewerListeners.add(fn); return () => viewerListeners.delete(fn); }

  // ── views ──
  /** The machine's view + the POLICY's rows: the resource report's live row and the idle verdict (same key order as ever);
   *  a browser's display session also carries its profile's holders (lane browser-display-holders — an app's view unchanged). */
  function view(rec) {
    const l = live.get(rec.id) || null;
    return { ...machine.machineView(rec), live: l ? { ...l } : null, idle: M.isLiveState(rec.state) ? M.idleState(rec, now(), rec.idleTimeoutMs) : null, ...holdersView(rec) };
  }
  // ── lane browser-display-holders (the owner 2026-10-25, «可以»): ONE NOTION OF HELD ──
  // The owner's ✕ on a browser profile's display window («W8N3 · Screeps live - Google Chrome») asked Chrome to close and a
  // second ✕ stopped it, while TWO conversations were attached to that profile: the window's own `lease` (lane E's app lease)
  // was null, so the close verdict took the user-held road, and the browser keeper then healed the person's Stop as a crash.
  // The browser keeper's attached conversations now ride the display record (`holders`, `profileId`; `userStopped` while the
  // person's stop stands) — read from the keeper at every view, broadcast when they move (`browserHoldersMoved`, called on
  // every browser registry commit); a PERSON's stop of a browser's display is told to the browser keeper BEFORE the teardown
  // (`onBrowserDisplayStop`) — Chrome dies with the display, and the keeper must know who ended it before its tick sees that.
  function holdersView(rec) {
    if (!M.isDisplayForBrowser(rec) || typeof browserHoldersOf !== 'function') return {};
    let h = null;
    try { h = browserHoldersOf(rec.forBrowser, rec.id); } catch (e) { log.warn?.(`[desktop] ${rec.id}: the holders of ${rec.forBrowser} could not be read (${e.message})`); }
    return { profileId: rec.forBrowser, holders: h && Number.isInteger(h.holders) && h.holders > 0 ? h.holders : 0, ...(h && h.userStopped ? { userStopped: { at: Number(h.userStopped.at) || 0, by: 'user' } } : {}) };
  }
  const holdersDigest = (v) => `${v.holders}|${v.userStopped ? 1 : 0}`;
  /** The browser keeper's reader of a profile's holders (late-bound by its setDisplaySessions). */
  function setBrowserHolders(fn) { browserHoldersOf = typeof fn === 'function' ? fn : null; holdersSeen.clear(); }
  /** A browser registry write may have moved who holds a profile: re-read every browser display record's holders and
   *  broadcast ONCE when any digest moved (the cache-invalidation-must-notify law); nothing moved ⇒ nothing sent. */
  function browserHoldersMoved() {
    if (typeof browserHoldersOf !== 'function') return false;
    let moved = false;
    for (const rec of Object.values(store.apps)) {
      if (!M.isDisplayForBrowser(rec)) continue;
      const d = holdersDigest(holdersView(rec));
      if (holdersSeen.get(rec.id) !== d) { holdersSeen.set(rec.id, d); moved = true; }
    }
    for (const id of [...holdersSeen.keys()]) if (!store.apps[id]) holdersSeen.delete(id);
    if (moved) notify();
    return moved;
  }
  function onBrowserDisplayStop(fn) { if (typeof fn !== 'function') return () => {}; displayStopListeners.add(fn); return () => displayStopListeners.delete(fn); }
  /** Every record of the registry: device #0's, then every paired machine's (lane C2) — newest first. With no
   *  remote record the answer is the machine's own list, untouched (local behaviour byte-identical). */
  function listApps() {
    const local = machine.listApps();
    const rem = remoteViews();
    return rem.length ? local.concat(rem).sort((a, b) => b.startedAt - a.startedAt) : local;
  }
  /** THIS machine's live sessions only — the capacity other keepers count against (the browser keeper's ONE
   *  ceiling) and the window-targets engine's world are both this machine's; a paired machine counts its own. */
  function liveRecords() { return machine.liveRecords(); }
  function get(id) { return machine.get(id) || remoteGet(id); }
  /** The launch dialog's per-machine answer: THAT machine's catalog, ladder and cap (greyed by ITS facts), and the
   *  running sessions of every machine. `host` absent / 'local' = this machine, exactly as before lane C2. */
  async function list(opts = {}) {
    const host = opts && opts.host;
    const witness = opts && opts.witness === 'recheck' ? { witness: 'recheck' } : {}; // lane apps-launcher-witness: the group's Check again
    if (isLocalHost(host)) { const r = await machine.list(witness); return hasRemote() ? { ...r, apps: listApps() } : r; }
    const r = await acc().call(host, 'list', { settings: settingsForOp(), ...witness });
    ingestHost(host, r.apps, { www: r.availability && r.availability.xpra ? r.availability.xpra.www || null : null });
    return { apps: listApps(), registry: r.registry, ...(r.cut && Number(r.cut.registry) > 0 ? { catalogCut: Number(r.cut.registry) } : {}) /* B-5278 (r4443): the catalog the machine cut to its reply's size — said in the launcher */, availability: r.availability && { ...r.availability, caps: M.capsOf(r.availability, backends) }, cap: r.cap, idleTimeoutMin: r.idleTimeoutMin, host: { hostId: host, label: labelOf(host) } };
  }

  // ── the machine's acts (device #0 in-process — zero hops; a paired machine through the desktop-serve op) ──
  // 主开发 r7317 / r8170 (5)(10): THIS machine's ONE start gate of an app's folder (src/server/cwd-wait.js ask) — a launch AND a Scale ▸ relaunch;
  // its refusal carries the storage ({ why, name }) so the page words it in the reader's language with its door (a held list: the hub's words)
  const localCwdGate = async (cwd, appId) => { const CW = require('./cwd-wait.js'), w = await CW.ask(String(cwd), { label: `the start of the desktop app ${appId}` }); return w ? { words: CW.doorWords(w, String(cwd), 'the app was not started'), storage: w.held ? null : { why: w.why, name: w.name || '' } } : null; };
  async function launch(body, opts = {}) {
    const host = opts && opts.host;
    // 主开发 r7317: THE START DOOR — THIS machine's launch asks the ONE verdict of its folder (src/server/cwd-wait.js ask) through the
    // gate it hands the shared launch; a paired machine's launch hands none (its own storage stays outside, as for every remote start)
    if (isLocalHost(host)) { const o = { ...opts }; delete o.host; o.cwdGate = localCwdGate; return machine.launch(body, o); }
    let r;
    try { r = await acc().call(host, 'launch', { body, settings: settingsForOp() }); }
    catch (e) {
      // §7.9: an agent that predates the LibreOffice rows answers a document's launch "unknown appId" — say what it IS
      if (e && e.code === 'bad-request' && body && body.file != null && /unknown appId/.test(String(e.message))) throw namedError('host_needs_daemon', `the VibeSpace agent on ${labelOf(host)} predates opening files in LibreOffice — reconnect the machine to upgrade it`);
      throw e;
    }
    ingestOne(host, r.app);
    followUntilSettled(host, r.app.id);
    return remoteGet(r.app.id) || r.app;
  }
  async function stop(id, opts = {}) {
    const ro = store.apps[id] ? null : remoteOf(id);
    if (!ro) { const waits = userStoppedDisplay(store.apps[id], opts); if (waits.length) await Promise.all(waits); return machine.stop(id, opts); }   // lane lg-store-writes, the census cure: the browser keeper's stamp lands (bounded) before the teardown
    const r = await acc().call(ro.hostId, 'stop', { id, why: opts.why || 'user', ...(opts.force === true ? { force: true } : {}) }); // B-04da ④
    ingestOne(ro.hostId, r.app);
    return remoteGet(id) || r.app;
  }
  /** lane browser-display-holders: a PERSON's stop (the window's Stop, the second ✕, the Desktop list's Close — the route's
   *  `why: 'user'`) of a live browser's display session is told to the browser keeper before the teardown starts. */
  function userStoppedDisplay(rec, opts) {
    const waits = [];   // the census cure: a listener whose record is not on disk yet answers `landing` — the teardown waits for it (bounded by the listener)
    if (!rec || !M.isDisplayForBrowser(rec) || !M.isLiveState(rec.state) || !opts || opts.why !== 'user') return waits;
    for (const fn of displayStopListeners) { try { const r = fn({ profileId: rec.forBrowser, displayId: rec.id, by: 'user' }); if (r && r.landing && typeof r.landing.then === 'function') waits.push(r.landing.catch(() => null)); } catch (e) { log.warn?.(`[desktop] ${rec.id}: the browser keeper was not told of the person's stop (${e.message})`); } }
    return waits;
  }
  /** lane e2b (§E2.2): the window's pinned pixel size — the machine's record writer (a paired machine's through its `pin` op). */
  function setPin(id, pin) {
    const ro = store.apps[id] ? null : remoteOf(id);
    if (!ro) return machine.setPin(id, pin);
    return acc().call(ro.hostId, 'pin', { id, pin }).then((r) => { ingestOne(ro.hostId, r.app); return remoteGet(id) || r.app; });
  }
  function keepAlive(id) {
    const ro = store.apps[id] ? null : remoteOf(id);
    if (!ro) return machine.keepAlive(id);
    return acc().call(ro.hostId, 'keep-alive', { id }).then((r) => { ingestOne(ro.hostId, r.app); return remoteGet(id) || r.app; });
  }
  /** int267 seam: the person's outer ✕ asked the app — stamped where the app runs (a device older than the op answers
   *  without the stamp: its record stands, the close is still sent). */
  function closeAsked(id) {
    const ro = store.apps[id] ? null : remoteOf(id);
    if (!ro) return machine.closeAsked(id);
    return acc().call(ro.hostId, 'close-asked', { id }).then((r) => { if (r && r.app) ingestOne(ro.hostId, r.app); return remoteGet(id) || (r && r.app) || null; }, () => remoteGet(id) || null);
  }
  function noteInput(id) {
    const ro = store.apps[id] ? null : remoteOf(id);
    if (!ro) return machine.noteInput(id);
    if (!M.isLiveState(ro.rec.state)) return;
    hubRow(ro.hostId, id).lastInputAt = now(); remoteDirty = true; // the IDLE verdict is the hub's: a device never sees the input
  }
  function noteDesktopSize(id, w, h) {
    const ro = store.apps[id] ? null : remoteOf(id);
    if (!ro) return machine.noteDesktopSize(id, w, h);
    acc().call(ro.hostId, 'fit', { id, w, h }).catch((e) => log.warn?.(`[desktop] ${id}: the fit on ${ro.hostId} failed — ${e && e.message}`));
  }
  async function windows(id) {
    const ro = store.apps[id] ? null : remoteOf(id);
    if (!ro) return machine.windows(id);
    try { const r = await acc().call(ro.hostId, 'windows', { id }); return { ok: true, why: null, windows: r.windows || [] }; }
    catch (e) { return { ok: false, why: `${labelOf(ro.hostId)}: ${e && e.message}`, code: e && e.code, windows: [] }; }
  }
  /** The bridge's target: THIS machine's socket file (or the port of a picture from before it), or a paired machine's app or port (with `hostId`, which the bridge turns into a
   *  socket file at this end through desktop-access.forwardPicture — streamEndpointFor). null while it is not ready or
   *  its machine does not answer. */
  function streamTarget(id) {
    if (store.apps[id]) return machine.streamTarget(id);
    const ro = remoteOf(id);
    if (!ro || remote.hosts[ro.hostId].online === false) return null;
    const t = M.streamTargetOf(ro.rec);
    return t ? { ...t, hostId: ro.hostId, ...(t.sock ? { app: id } : {}) } : null;   // its machine says THAT it has a file (`sock: true`), never which: the app is named
  }
  /** The installed xpra html5 client the hosted-client route serves for a record: THIS machine's, else — a remote
   *  record on a hub without xpra — the paired machine's own tree (`{hostId, dir}`: read through the agent). */
  async function xpraWwwFor(id) {
    let own = null;
    try { own = await machine.xpraWww(); } catch { own = null; }
    if (own || store.apps[id]) return own ? { hostId: 'local', dir: own } : null;
    const ro = remoteOf(id);
    const www = ro && remote.hosts[ro.hostId].www;
    return www ? { hostId: ro.hostId, dir: www } : null;
  }

  /** Round 3 A3 (docs/design-desktop-apps-seamless §3.4): the per-window Scale ▸ — the SAME app (catalog row or typed
   *  command) launched again at the chosen scale (GDK_SCALE is read once, at the app's start: a relaunch is the only
   *  way), then the old session stopped. The successor starts FIRST (a refusal — the cap, a vanished binary — leaves
   *  the running app untouched), the old record names it (`replacedBy`, committed before its stop broadcasts) so every
   *  client showing it follows the successor in the SAME window instead of closing it.
   *  → { app: <the new record>, replaced: <the old record, exited, stoppedBy 'relaunch'> } */
  async function relaunch(id, body) {
    const ro = store.apps[id] ? null : remoteOf(id);
    if (ro) { // lane C2: the device's ONE relaunch runs there (the op); the seat is carried the moment the answer is back
      const r = await acc().call(ro.hostId, 'relaunch', { id, body: body || {}, settings: settingsForOp() });
      ingestOne(ro.hostId, r.replaced); ingestOne(ro.hostId, r.app);
      carrySeat(id, r.app.id)();
      followUntilSettled(ro.hostId, r.app.id);
      return { app: remoteGet(r.app.id) || r.app, replaced: remoteGet(id) || r.replaced };
    }
    // ONE implementation (src/desktop-serve.js relaunch — the device's `relaunch` op runs it too): the successor
    // first, the seat carried between its record and the old session's stop, a browser's profile moved onto it (2.369.176)
    return machine.relaunch(id, body, { onSuccessor: (nextId) => carrySeat(id, nextId), cwdGate: localCwdGate });   // 主开发 r8170 (5): a relaunch passes the same gate as a launch
  }

  // ── the POLICY in the machine's tick (called exactly where the pre-extraction tick ran it) ──
  /** The IDLE verdict: a ready record with no input for its timeout is stopped (why 'idle'); true = the machine skips it. */
  function idleVerdict(rec, t) {
    const idle = M.idleState(rec, t, rec.idleTimeoutMs);
    // B-04da ④: a LibreOffice session the idle stop only ASKED (its save prompt is up — it answers `ready`) restarts its
    // idle clock: never a second prompt every tick, never a kill over unsaved edits
    if (idle.expired) { stop(rec.id, { why: 'idle' }).then((v) => { if (v && M.isLiveState(v.state)) noteInput(rec.id); }).catch(() => { }); return true; }
    return false;
  }
  /** x5 LOW-2: while a BLOCKED pane exists on the xpra rung, the record keeps the app's own title fresh (rate-limited). */
  function readyTick(rec) { const vs = viewerSets.get(rec.id); if (vs && [...vs.entries.keys()].some((v) => v !== vs.active)) refreshAppTitle(rec.id, 'tick'); }
  /** A session ended (every terminal path passes the machine's teardown): its report slot and live row go with it. */
  function onTeardown(id) { guard.delete(id); live.delete(id); notifySeen(id); }
  // ── lane app-display-notify-sink: an app's notification (the sink on its private bus → the machine's journal) — a toast
  // INSIDE its window on every client (`desktop-app-notify`), and ONE For-you item per app while it is critical or no
  // pane shows the window (M.notifyVerdict); the item resolves when the person raises the window (POST …/notifications/seen)
  // or the app ends. A second notification while the item is open is the window's (toast + ⋯ ▸ Notifications), never a second item.
  const attention = new Map(); // id -> the open For-you item's id
  const NOTIFY_INBOX_KEY = 'desktop-app-notify';
  /** lane app-launch-singleton (fleet inc-mv7hxc2n-2cvr): a launch whose app ended within QUICK_EXIT_MS of its start (the
   *  machine's `quickExit` fact) — ONE server notice naming the instance that still runs (the window keeps the sentence and
   *  the Apps card says it; this reaches a person whose window is elsewhere). */
  function onQuickExit(rec) {
    const run = rec && rec.quickExit && rec.quickExit.running ? machine.get(rec.quickExit.running) : null;
    try { serverNotice?.(`desktop-app-quick-exit:${rec.id}`, M.quickExitNoticeText(rec, run), { level: 'warn', ...(rec.quickExit && rec.quickExit.running ? { journal: `running ${rec.quickExit.running}` } : {}) }); } catch (e) { log.warn?.(`[desktop] ${rec.id}: the quick-exit notice failed: ${e && e.message}`); }   // B-ae8c step two (P1)
  }
  function onNotify(rec, note) {
    const s = viewerSets.get(rec.id);
    const v = M.notifyVerdict({ note, visible: !!(s && (s.active || s.entries.size)) });
    const label = String(rec.label || rec.appId || rec.id).slice(0, 80);
    try { broadcast?.({ type: 'desktop-app-notify', id: rec.id, label, note, attention: v.forYou }); } catch (e) { log.warn?.(`[desktop] ${rec.id}: notify broadcast failed: ${e.message}`); }
    if (!v.forYou) return;
    const todos = getUserTodos && getUserTodos();
    const held = attention.get(rec.id);
    if (!todos || (held && todos.get(held) && todos.get(held).status === 'open')) return;
    try {
      const r = todos.add(NOTIFY_INBOX_KEY, { origin: 'server', urgency: note.urgency === 'critical' ? 'high' : 'normal', by: 'agent', sessionName: label,
        text: `${label}: ${note.summary || note.body}`, detail: note.summary ? note.body || null : null, action: { type: 'desktop-app-notify', appId: rec.id } });   // B-76dc: the store cuts past its caps AND MARKS the cut — a pre-slice to exactly TEXT_MAX / DETAIL_MAX left a silent one (a link cut there read whole)
      const itemId = r && (r.id || (r.item && r.item.id));
      if (itemId) attention.set(rec.id, itemId);
    } catch (e) { log.warn?.(`[desktop] ${rec.id}: the For-you item was not filed — ${e.message}`); }
  }
  /** The person raised the window (or the app ended): its open For-you item resolves. → whether one did. */
  function notifySeen(id) {
    const itemId = attention.get(id);
    attention.delete(id);
    const todos = itemId && getUserTodos && getUserTodos();
    if (!todos) return false;
    try { const it = todos.get(itemId); if (it && it.status === 'open') { todos.setStatus(itemId, 'done', 'agent'); return true; } } catch { /* the person cleared it */ }
    return false;
  }
  /**
   * THE RESOURCE REPORT of one sample (the machine sampled the whole session set; `pids` = what it counted).
   * ONE verdict module (src/runaway-guard.js) and ONE guard pick per record (guardFor: a browser row by the browser
   * numbers). REPORT ONLY (the owner's 2026-09-25 ruling): the app a person is using keeps running whatever the
   * sample says — no stop, no park, no profile touched. OVER ⇒ the live row names it; a notice when a crossing
   * begins (r2: hysteresis + a per-session floor, and a notice nobody received is re-sent on the next over sample).
   * Returns true when the live row changed (the machine's end-of-tick commit carries it).
   */
  function reportSample(rec, s, t, pids) {
    const g = guard.get(rec.id) || { prev: null, hotSince: 0 };
    const lim = RG.guardFor(rec, limits);
    const v = RG.resourceVerdict(s, g.prev, g.hotSince, t, { limits: lim });
    g.prev = s ? { at: t, cpuTicks: s.cpuTicks } : null; g.hotSince = v.hotSince;
    const lvl = RG.reportTransition(g.report, v, { now: t, limits: lim }); g.report = lvl.state;
    guard.set(rec.id, g);
    if (s) { const was = live.get(rec.id); live.set(rec.id, { cpuPct: v.cpuPct, memBytes: s.memBytes, memMetric: s.memMetric, rssBytes: s.rssBytes /* deprecated: ΣVmRSS, a fact never judged — one release */, pids: s.pids, over: v.over, since: v.over ? ((was && was.over && was.since) || t) : null, sampledAt: t }); dirty = true; }
    if (v.memGuard === 'unavailable' && !g.memOffSaid) { g.memOffSaid = true; log.warn?.(`[desktop] ${RG.memGuardOffLine(rec.id, s)}`); }
    if (lvl.fire) {
      log.warn?.(`[desktop] ${rec.id} (${pids.length} process(es) in its sessions) is over the reporting threshold: ${v.over} — reported, left running`);
      try { getTelemetry()?.record?.({ kind: 'event', name: 'desktop-app-resource', detail: `${rec.label}: ${v.over}`, value: Math.round((s?.memBytes || 0) / 1048576) }); } catch { /* telemetry is optional */ }
    }
    if (lvl.notify) {
      const who = rec.appTitle || rec.label || rec.appId || rec.id;
      let delivered;
      try { delivered = serverNotice?.(`desktop-app-resource:${rec.id}:${lvl.state.crossings}`, RG.resourceNoticeText({ who, where: 'Desktop panel', verdict: v, sample: s }), { level: 'warn' }); } catch (e) { log.warn?.(`[desktop] ${rec.id}: the resource notice failed: ${e && e.message}`); }
      g.report = RG.reportDelivery(g.report, delivered);
    }
    return dirty;
  }
  /** ONE pass: the machine's tick (liveness, the idle verdict, the belt, the sample + this report), then a row the
   *  report changed and the machine did not carry. */
  async function tick() {
    rereadRemote();   // B-f276's remainder: a HELD paired-machines file read again at the keeper's own pass, first (no-op when it reads)
    await machine.tick();
    if (dirty) commit();
    await syncRemoteAll();
  }
  function start() {
    if (timer) return;
    timer = setInterval(() => { tick().catch((e) => log.warn?.(`[desktop] tick failed: ${e.message}`)); }, tickMs);
    if (timer.unref) timer.unref();
  }
  /** Timers only — the apps SURVIVE a VibeSpace exit by design. */
  function shutdown() { if (timer) clearInterval(timer); timer = null; for (const s of viewerSets.values()) clearGrace(s); machine.shutdown(); if (remoteDirty) saveRemote(); flushRemote(); }
  /** B-0248 unit 3: the stop writes what is owed of the paired machines' file (the writer's flushSync); a write that cannot land is said */
  function flushRemote() {
    if (typeof remoteWriter.flushSync !== 'function') return;
    try { const r = remoteWriter.flushSync([remoteFile]); const m = r && !r.deferred && (r.left || []).find((x) => x && x.file === remoteFile); if (m) log.warn?.(`[desktop] ${REMOTE_FILE} could not be written at the stop: ${m.why}`); }
    catch (e) { log.warn?.(`[desktop] ${REMOTE_FILE} could not be written at the stop: ${e.message}`); }
  }
  /** B-0248 unit 3: true once this file's owed write is on disk (nothing owed ⇒ true at once); false when it failed */
  const whenRemoteWritten = () => (typeof remoteWriter.durable === 'function' ? remoteWriter.durable(remoteFile) : Promise.resolve(true));

  // ── LANE C2: the paired machines' apps (docs/design-desktop-apps-seamless §3.5, D5 / D8) ──────────────────────
  // The device's machine keeper holds each record (~/.vibespace/desktop-apps.json there); the hub keeps what it last
  // SAW per machine (REMOTE_FILE) plus its own rows — the last input (the idle verdict is the hub's), the app's title
  // for a blocked pane — and re-asks: `status` on every tick while a machine has a live record, `list` at boot for
  // every machine it knows. A machine that does not answer keeps its records, shown as HOST_OFFLINE_STATE until it
  // answers again (never "exited": the app may well be running there). The resource REPORT judges the device's own
  // sample with the same verdict module (report only — the 2.369.171 law); the idle verdict stops through the op.
  let remote = { hosts: {} }; // hostId → { apps: {id: device view}, hub: {id: {lastInputAt, appTitle}}, online, lastSyncAt, lastError, www }
  //   + `installed` (the installed-apps list, owner 2026-10-11): hostId → { platform, rows, total, truncated, listedAt } — a Windows / macOS
  //   machine's INSTALLED apps as it last listed them (src/installed-apps.js; asked by src/server/desktop-access.js)
  let remoteDirty = false;
  // B-0248 step 2, unit 3 (lane bl-loop-b, 主开发 r3320): this file is written by THE STORE WRITER — its temp, its write and its rename
  // on the writer's thread (the release's synchronous temp + rename held the loop for the rename's whole delay, on the 5 s tick while a
  // paired machine's app or a viewer's input moved). The writer the machine half is handed, else the process's (a suite's null
  // means the machine's own record is written at the call — never this file's). The bytes are made at the write's moment; a failed
  // write is said once and stays owed (written again at the next save); the keeper's shutdown writes what is owed
  const remoteWriter = writer || require('../store-writer.js').storeWriter();
  let remoteWriteFailed = false;
  const syncing = new Map();   // hostId → the in-flight sync (single flight)
  const judged = new Map();    // id → the sample instant last judged (a device sample is judged once)
  const following = new Set(); // ids a launch/relaunch is following until they settle
  const remoteFile = path.join(dataDir, REMOTE_FILE);
  // B-f276's remainder (lane bl-windows, 主开发 r1702): THE STORE READ (src/store-read.js). The release read a FAILED read (EIO, EACCES…)
  // as an empty file and its next save wrote over it: a machine that was not answering lost its apps' records (they are shown, and
  // re-asked, only because this file keeps them), and torn bytes were written over unkept. Now a failed read HOLDS the file:
  // nothing is written over it (said once), the keeper works in memory (a machine that answers is still adopted), and the file is
  // read again OFF the loop at the keeper's own tick, never sooner than the store read's gap — once it reads, the machines it names
  // that memory does not hold join. Bytes that were READ and do not parse are set aside (`.corrupt-<ts>`), never written over; a
  // set-aside that fails leaves them HELD (their only copy).
  let remoteHeld = null;   // { code, at, tries, readAt, said } while the file could not be read
  let remoteReading = null, remoteAsiding = false, remoteAsidingP = null;
  const remoteAsideName = () => `${remoteFile}.corrupt-${new Date(now()).toISOString().replace(/[:.]/g, '-')}`;   // ONE name for torn bytes (the start's and the read again's)
  const REMOTE_VALID = (j) => !!j && typeof j === 'object' && !!j.hosts && typeof j.hosts === 'object' && !Array.isArray(j.hosts);
  const remoteDocOf = (j) => ({ hosts: j.hosts, ...(j.installed && typeof j.installed === 'object' ? { installed: j.installed } : {}) });
  const notAskedYet = (hosts) => { for (const h of Object.values(hosts)) { if (!h || typeof h !== 'object') continue; h.apps = h.apps || {}; h.hub = h.hub || {}; h.online = null; } };
  function holdRemote(a) {
    const was = remoteHeld;
    remoteHeld = { code: String(a.code || 'unreadable'), at: was ? was.at : now(), tries: (was ? was.tries : 0) + 1, readAt: was ? was.readAt : now(), said: !!(was && was.said) };
    if (!was) log.warn?.(`[desktop] ${REMOTE_FILE} could not be read (${remoteHeld.code}) — HELD: kept as it is, nothing is written over it; the paired machines that answer are adopted in memory, and it is read again at the keeper's tick`);
  }
  function remoteAside(a, moved, aside) {
    const b = SR.afterSetAside(a, moved ? path.basename(aside) : null);
    if (b.state === 'unreadable') { holdRemote(b); return false; }   // their only copy: HELD
    log.warn?.(`[desktop] ${REMOTE_FILE} did not parse (${a.why}) — set aside as ${aside} (its bytes kept); the paired machines are re-asked`);
    return true;
  }
  /** torn bytes set aside OFF the loop (the start's and the read again's — one at a time); a save waits for it (never over the
   *  bytes while they move); moved ⇒ the keeper goes on (a held file lifts), not moved ⇒ HELD */
  function asideRemote(a) {
    if (remoteAsidingP) return remoteAsidingP;
    const aside = remoteAsideName();
    remoteAsiding = true;
    remoteAsidingP = fs.promises.rename(remoteFile, aside).then(() => true, (e) => { log.warn?.(`[desktop] ${REMOTE_FILE} did not parse and could not be set aside (${e.message}) — HELD, never written over`); return false; })
      .then((moved) => { remoteAsiding = false; remoteAsidingP = null; const was = !!remoteHeld; if (remoteAside(a, moved, aside)) { if (was) liftRemote(null); else if (remoteDirty) saveRemote(); } });
    return remoteAsidingP;
  }
  function loadRemote() {
    let read;
    try { read = { text: fs.readFileSync(remoteFile, 'utf8') }; } catch (e) { read = { error: e }; }   // the keeper's own start
    const a = SR.storeAnswer(read, { valid: REMOTE_VALID });
    if (a.state === 'data') remote = remoteDocOf(a.value);
    else if (a.state === 'unreadable') holdRemote(a);
    else if (a.state === 'corrupt') asideRemote(a);
    notAskedYet(remote.hosts); // not asked yet this boot
  }
  /** the HELD file read again at the keeper's tick (one read at a time, never sooner than SR.retryDelay after the last) */
  function rereadRemote() {
    const H = remoteHeld;
    if (!H || remoteReading || remoteAsiding || now() - Number(H.readAt || 0) < SR.retryDelay(H.tries)) return remoteReading;
    H.readAt = now();
    const p = fs.promises.readFile(remoteFile, 'utf8').then((text) => ({ text }), (error) => ({ error })).then((read) => {
      if (!remoteHeld) return;
      const a = SR.storeAnswer(read, { valid: REMOTE_VALID });
      if (a.state === 'unreadable') { holdRemote(a); return; }
      if (a.state === 'corrupt') return asideRemote(a);
      liftRemote(a.state === 'data' ? remoteDocOf(a.value) : null);
    }).catch((e) => log.warn?.(`[desktop] the held ${REMOTE_FILE}'s read again failed: ${e && e.message}`)).finally(() => { if (remoteReading === p) remoteReading = null; });
    remoteReading = p;
    return p;
  }
  /** the hold lifts: what the file names and memory does not hold joins (memory's own rows win — they are newer) */
  function liftRemote(doc) {
    const H = remoteHeld;
    if (!H) return;
    remoteHeld = null;
    let n = 0;
    if (doc) {
      notAskedYet(doc.hosts);
      for (const [hid, h] of Object.entries(doc.hosts)) if (h && typeof h === 'object' && !remote.hosts[hid]) { remote.hosts[hid] = h; n++; }
      if (doc.installed) { remote.installed = remote.installed || {}; for (const [hid, e] of Object.entries(doc.installed)) if (!remote.installed[hid]) remote.installed[hid] = e; }
    }
    log.log?.(`[desktop] ${REMOTE_FILE} reads again — its hold is lifted (held ${Math.round((now() - H.at) / 1000)} s)${n ? `; ${n} paired machine(s) it named join` : ''}`);
    saveRemote(); notify();
  }
  function saveRemote() {
    if (remoteHeld || remoteAsiding) { remoteDirty = true; if (remoteHeld && !remoteHeld.said) { remoteHeld.said = true; log.warn?.(`[desktop] ${REMOTE_FILE} not written: it is HELD (it could not be read) — nothing is written over it until it reads`); } return; }
    remoteDirty = false;
    try {
      remoteWriter.dirty(remoteFile, { name: 'desktop-apps-hosts.write', debounceMs: 500, makeDir: true,
        // held or its torn bytes moving aside by the write's moment: nothing is written over it (owed again, saved at the lift).
        // NO ROAD REACHES THIS TODAY (主开发 r3884): a hold begins only at the keeper's create (before any save) or inside a read again
        // while already held, and a set-aside only at the create's torn read or a read again while held; while either stands,
        // saveRemote returns before it hands anything. So no handed write ever meets a hold here. Were a road ever to reach it, null
        // would let the writer settle as on disk (whenRemoteWritten true for a withheld change): answer the writer's LATER mark then,
        // with a leg that places the hold between the mark and the landing
        produce: () => { if (remoteHeld || remoteAsiding) { remoteDirty = true; return null; } return JSON.stringify(remote, null, 2); },
        onWritten: (ok, e) => {
          if (ok) { if (remoteWriteFailed) { remoteWriteFailed = false; log.log?.(`[desktop] ${REMOTE_FILE} is written again`); } return; }
          remoteDirty = true;
          if (e && e.code === 'EDROPPED') return;   // r12667 R2 (a): a DROP is owed again (the writer says it) — never a failure line, never the failure's one saying spent
          if (!remoteWriteFailed) { remoteWriteFailed = true; log.warn?.(`[desktop] could not write ${REMOTE_FILE}: ${(e && (e.code || e.name)) || 'an error'} — kept in memory, written again at the next save`); }   // r14791 (C): its code, else its name — never its message
        } });
    } catch (e) { remoteDirty = true; log.warn?.(`[desktop] could not write ${REMOTE_FILE}: ${(e && (e.code || e.name)) || 'an error'}`); }   // r14809 (6): the code, else the name
  }
  const acc = () => {
    const a = typeof access === 'function' ? access() : access;
    if (!a || typeof a.call !== 'function') { const e = new Error('desktop apps on other machines are not wired on this instance'); e.code = 'host_unavailable'; throw e; }
    return a;
  };
  const isLocalHost = (h) => h == null || h === '' || h === 'local';
  const labelOf = (h) => { try { return hostLabel(h) || h; } catch { return h; } };
  const hasRemote = () => Object.values(remote.hosts).some((h) => h && Object.keys(h.apps || {}).length);
  function hostRow(hostId) { let h = remote.hosts[hostId]; if (!h) { h = { apps: {}, hub: {}, online: null, lastSyncAt: 0, lastError: null, www: null }; remote.hosts[hostId] = h; } return h; }
  function hubRow(hostId, id) { const h = hostRow(hostId); let r = h.hub[id]; if (!r) { r = {}; h.hub[id] = r; } return r; }
  function remoteOf(id) {
    for (const [hid, h] of Object.entries(remote.hosts)) { const rec = h && h.apps && h.apps[id]; if (rec) return { hostId: hid, h, rec }; }
    return null;
  }
  const settingsForOp = () => { const o = {}; for (const k of DS.SETTING_KEYS) { const v = serverSetting(k); if (v !== undefined) o[k] = v; } return o; };
  /** A paired machine's record as every client sees it: the device's view, re-labelled with the HUB's host id and
   *  label (a DISPLAY string — never into a spawn), the hub's rows over it, the offline state when its machine does
   *  not answer, the report's live row and the idle verdict (same keys as a local view). */
  function remoteView(hostId, rec) {
    const h = remote.hosts[hostId];
    const hub = (h && h.hub && h.hub[rec.id]) || {};
    const base = { ...rec, caps: M.capsOf(rec, backends), hostId, hostLabel: labelOf(hostId), appTitle: hub.appTitle || rec.appTitle || null };
    delete base.live; delete base.idle;
    if (hub.lastInputAt && hub.lastInputAt > (Number(rec.lastInputAt) || 0)) base.lastInputAt = hub.lastInputAt;
    const offline = !!(h && h.online === false && M.isLiveState(rec.state));
    if (offline) { base.state = M.HOST_OFFLINE_STATE; base.lastKnownState = rec.state; base.hostError = h.lastError || null; }
    const l = live.get(rec.id) || null;
    return { ...base, live: l ? { ...l } : null, idle: M.isLiveState(rec.state) && !offline ? M.idleState(base, now(), rec.idleTimeoutMs) : null };
  }
  function remoteGet(id) { const ro = remoteOf(id); return ro ? remoteView(ro.hostId, ro.rec) : null; }
  function remoteViews() { const out = []; for (const [hid, h] of Object.entries(remote.hosts)) for (const rec of Object.values((h && h.apps) || {})) out.push(remoteView(hid, rec)); return out; }
  /** One record the device answered (launch / stop / keep-alive / relaunch): stored as the device's view. */
  function ingestOne(hostId, app) {
    if (!app || !app.id) return;
    if (store.apps[app.id]) { log.warn?.(`[desktop] ${hostId} answered a record ${app.id} this machine also holds — kept this machine's, ignored the other`); return; }
    const other = remoteOf(app.id);
    if (other && other.hostId !== hostId) { log.warn?.(`[desktop] ${hostId} answered a record ${app.id} that ${other.hostId} holds — ignored (adoption is by host and id)`); return; }
    const h = hostRow(hostId);
    const rec = { ...app }; delete rec.live; delete rec.idle; rec.hostId = 'local'; // the DEVICE's view of itself (D8) — re-labelled on the way out
    const was = h.apps[app.id];
    h.apps[app.id] = rec; h.online = true; h.lastError = null; h.lastSyncAt = now();
    if (!M.isLiveState(rec.state) && (!was || M.isLiveState(was.state))) remoteEnded(app.id);
    saveRemote(); notify();
  }
  /** A machine's WHOLE list (list / status answered): records it no longer holds leave the registry (its history
   *  prune); a collision with another machine's id is refused by name (adoption is by host AND id). */
  function ingestHost(hostId, apps, { www = undefined } = {}) {
    const h = hostRow(hostId);
    const before = JSON.stringify(h.apps);
    const next = {};
    for (const app of Array.isArray(apps) ? apps : []) {
      if (!app || !app.id) continue;
      if (store.apps[app.id]) { log.warn?.(`[desktop] ${hostId} lists ${app.id}, an id this machine holds — ignored`); continue; }
      const other = remoteOf(app.id);
      if (other && other.hostId !== hostId) { log.warn?.(`[desktop] ${hostId} lists ${app.id}, which ${other.hostId} holds — ignored`); continue; }
      const rec = { ...app }; delete rec.live; delete rec.idle; rec.hostId = 'local';
      const was = h.apps[app.id];
      if (was && M.isLiveState(was.state) && !M.isLiveState(rec.state)) remoteEnded(app.id);
      next[app.id] = rec;
    }
    for (const id of Object.keys(h.apps)) if (!next[id]) { remoteEnded(id); delete h.hub[id]; }
    const wasOnline = h.online;
    h.apps = next; h.online = true; h.lastError = null; h.lastSyncAt = now();
    if (www !== undefined) h.www = www;
    const changed = before !== JSON.stringify(h.apps) || wasOnline !== true;
    if (changed || remoteDirty) saveRemote();
    if (changed) notify();
    return changed;
  }
  function remoteEnded(id) { guard.delete(id); live.delete(id); judged.delete(id); }
  function markOffline(hostId, e) {
    const h = hostRow(hostId);
    const was = h.online;
    h.online = false; h.lastError = String((e && e.message) || e || 'no answer').slice(0, 300); h.lastSyncAt = now();
    if (was !== false) { log.warn?.(`[desktop] ${hostId} did not answer (${h.lastError}) — its ${Object.values(h.apps).filter((r) => M.isLiveState(r.state)).length} live app(s) are shown as ${M.HOST_OFFLINE_STATE} until it does`); saveRemote(); notify(); }
  }
  /** ONE sync of a machine (single flight): `status` → the records + the device's latest samples → the hub's
   *  policy on each live one (the idle verdict, the resource report, the blocked pane's title). */
  function syncHost(hostId) {
    if (syncing.has(hostId)) return syncing.get(hostId);
    const p = (async () => {
      let r;
      try { r = await acc().call(hostId, 'status', {}); }
      catch (e) {
        if (e && (e.code === 'unsupported-host')) { // the machine was removed from this instance: its records go with it
          log.log?.(`[desktop] ${hostId} is no longer a machine on this instance — its desktop-app records are dropped`);
          for (const id of Object.keys(hostRow(hostId).apps)) remoteEnded(id);
          delete remote.hosts[hostId]; saveRemote(); notify(); return false;
        }
        markOffline(hostId, e); return false;
      }
      ingestHost(hostId, r.apps);
      const t = now();
      let changed = false;
      for (const rec of Object.values(hostRow(hostId).apps)) {
        if (rec.state !== 'ready') continue;
        const v = remoteView(hostId, rec);
        if (v.idle && v.idle.expired) { stop(rec.id, { why: 'idle' }).catch((e) => log.warn?.(`[desktop] ${rec.id}: the idle stop on ${hostId} failed — ${e && e.message}`)); continue; }
        const smp = r.samples && r.samples[rec.id];
        if (smp && smp.at && judged.get(rec.id) !== smp.at) { judged.set(rec.id, smp.at); if (reportSample(v, smp.sample || null, t, new Array(Number(smp.pids) || 0).fill(0))) changed = true; }
        readyTick(rec);
      }
      if (remoteDirty) saveRemote();
      if (changed) notify(); // the report's live row of a REMOTE record (the local commit's `dirty` is this machine's alone)
      return true;
    })().finally(() => syncing.delete(hostId));
    syncing.set(hostId, p);
    return p;
  }
  /** Every machine with a live record is re-asked each tick; one that did not answer, at most every
   *  REMOTE_OFFLINE_RETRY_MS. */
  async function syncRemoteAll() {
    const t = now();
    const due = Object.entries(remote.hosts).filter(([, h]) => h && Object.values(h.apps || {}).some((r) => M.isLiveState(r.state)) && (h.online !== false || t - (h.lastSyncAt || 0) >= REMOTE_OFFLINE_RETRY_MS)).map(([hid]) => hid);
    await Promise.all(due.map((hid) => syncHost(hid).catch((e) => log.warn?.(`[desktop] sync of ${hid} failed: ${e && e.message}`))));
  }
  /** A launch / relaunch answered `launching`: re-ask THAT machine every REMOTE_FOLLOW_MS until the record settles
   *  (ready / exited / failed) or REMOTE_SETTLE_MS pass — the window must not wait a whole tick for its picture. */
  function followUntilSettled(hostId, id) {
    if (following.has(id)) return;
    following.add(id);
    const until = now() + REMOTE_SETTLE_MS;
    const step = async () => {
      const rec = (remote.hosts[hostId] && remote.hosts[hostId].apps[id]) || null;
      if (!rec || rec.state !== 'launching' || now() > until) { following.delete(id); return; }
      await syncHost(hostId).catch(() => { });
      const tm = setTimeout(step, REMOTE_FOLLOW_MS); tm.unref?.();
    };
    const tm = setTimeout(step, REMOTE_FOLLOW_MS); tm.unref?.();
  }
  /** BOOT: every machine the registry remembers, and every machine the instance says is dialed in now
   *  (`remoteHosts()`), is asked `list`; its records are adopted by host AND id. One that does not answer keeps its
   *  records (offline) and is re-asked by the tick. Runs AFTER this machine's own adoption, in the background: a slow
   *  or dead link never holds this machine's apps. */
  async function adoptRemote() {
    let extra = [];
    try { extra = (remoteHosts() || []).filter((h) => h && !isLocalHost(h)); } catch { extra = []; }
    const ids = [...new Set([...Object.keys(remote.hosts), ...extra])];
    await Promise.all(ids.map(async (hid) => {
      const known = !!remote.hosts[hid];
      try {
        const r = await acc().call(hid, 'list', { settings: settingsForOp() });
        if (!known && !(r.apps || []).length) return; // a dialed-in machine with no desktop app: nothing to register
        ingestHost(hid, r.apps, { www: r.availability && r.availability.xpra ? r.availability.xpra.www || null : null });
        const n = Object.values(hostRow(hid).apps).filter((x) => M.isLiveState(x.state)).length;
        if (n) log.log?.(`[desktop] adopted ${n} live app(s) on ${hid}`);
      } catch (e) {
        if (!known) return; // never asked before and not answering (an old agent, an ssh host) — nothing to keep
        if (e && e.code === 'unsupported-host') { for (const id of Object.keys(hostRow(hid).apps)) remoteEnded(id); delete remote.hosts[hid]; saveRemote(); notify(); return; }
        markOffline(hid, e);
      }
    }));
  }
  async function adoptAll() {
    await machine.adoptAll();
    adoptRemote().catch((e) => log.warn?.(`[desktop] adopting the paired machines' apps failed: ${e && e.message}`));
  }
  // the installed-apps list, owner 2026-10-11: the paired machines' installed-app lists live in THIS file (beside, never inside, a host's
  // app records — a listed machine is not a machine with desktop apps to adopt); the access layer decides when to list
  const installedOf = (hostId) => { const e = remote.installed && remote.installed[hostId]; return e && Array.isArray(e.rows) ? e : null; };
  function noteInstalled(hostId, entry) {
    if (!remote.installed) remote.installed = {};
    if (entry && Array.isArray(entry.rows)) remote.installed[hostId] = entry; else delete remote.installed[hostId];
    saveRemote();
  }
  /** The window-targets engine's world is THIS machine's (an agent acts through xdotool / AT-SPI here): a view of this
   *  keeper whose get / listApps never answer a paired machine's record. */
  function localOnly(k) { return Object.assign({}, k, { get: (id) => machine.get(id), listApps: () => machine.listApps() }); }
  loadRemote();

  const keeper = { launch, launchDisplay: machine.launchDisplay /* lane one-browser-b1: a browser's display-only session (this machine) */, relaunch, startDeferred: machine.startDeferred, stop, reshapeStore: machine.reshapeStore, setPin, keepAlive, closeAsked, noteInput, noteDesktopSize, setWatchProbe: machine.setWatchProbe, fitApp: machine.fitApp, get, list, listApps, liveRecords, streamTarget, x11EnvFor: machine.x11EnvFor, windows, xpraWww: machine.xpraWww, xpraWwwFor, instancePrefs: machine.instancePrefs, facts: machine.facts, registry: machine.registry, adoptAll, adoptRemote, syncHost, start, shutdown, tick, sessionPids: machine.sessionPids,
    viewerJoined, viewerLeft, takeoverViewer, activeViewer, viewersView, onViewers, refreshAppTitle, viewerGraceMs, carrySeat, relaunchSeatMs, // P8-2 x5 + A r1
    machine, // lane C1: device #0's machine keeper — src/server/desktop-access.js runs its local rung against THIS object (never a second keeper on the same store)
    held: machine.held, heldWords: machine.heldWords, // r3189: desktop-apps.json's own hold (src/desktop-serve.js) — keeper.local carries it to the window engine's reconcile
    storeFile: machine.storeFile, logRoot: machine.logRoot, STORE_FILE: DS.STORE_FILE, LOG_DIR: DS.LOG_DIR, SESSION_ENV: DS.SESSION_ENV, _store: machine._store,
    remoteFile, REMOTE_FILE, _remote: () => remote, whenRemoteWritten, // lane C2; B-0248 unit 3: the paired machines' file on disk
    _remoteHeld: () => (remoteHeld ? { ...remoteHeld } : null), _remoteReading: () => remoteReading, _remoteAsiding: () => remoteAsidingP, // B-f276's remainder: the file held unread, its read again
    installedOf, noteInstalled, // the installed-apps list, owner 2026-10-11
    setBrowserHolders, browserHoldersMoved, onBrowserDisplayStop }; // lane browser-display-holders: a browser's display carries its holders; a person's stop is told
  // lane app-display-secrets: the logins an app's Secret Service keeps (device #0's apps) — the ⋯ menu's count + its door
  keeper.appSecrets = (id) => displayFacts.appSecretsOf({ rec: machine.get(id), dir: path.join(machine.logRoot, id) });
  keeper.forgetAppSecrets = (id) => displayFacts.forgetAppSecrets({ rec: machine.get(id), dir: path.join(machine.logRoot, id) });
  keeper.local = localOnly(keeper);
  keeper.notifications = (id) => machine.notifications(id); // lane app-display-notify-sink (device #0's apps)
  keeper.notifySeen = notifySeen;
  return keeper;
}

module.exports = { create, REMOTE_FILE, REMOTE_FOLLOW_MS, REMOTE_SETTLE_MS, REMOTE_OFFLINE_RETRY_MS, STORE_FILE: DS.STORE_FILE, LOG_DIR: DS.LOG_DIR, TICK_MS: DS.TICK_MS, STOP_GRACE_MS: DS.STOP_GRACE_MS, RFB_DEADLINE_MS: DS.RFB_DEADLINE_MS, SETTLE_BRINGUP_MS: DS.SETTLE_BRINGUP_MS, SESSION_ENV: DS.SESSION_ENV, FIT_DEBOUNCE_MS: DS.FIT_DEBOUNCE_MS, FIT_FIRST_STEP_MS: DS.FIT_FIRST_STEP_MS, FIT_FIRST_WINDOW_MS: DS.FIT_FIRST_WINDOW_MS, FIT_REFUSED_RETRY_MS: DS.FIT_REFUSED_RETRY_MS, FIT_SETTLE_RUNS: DS.FIT_SETTLE_RUNS, FIT_ACTIVE_MS: DS.FIT_ACTIVE_MS, FIT_SLOW_BELT_MS: DS.FIT_SLOW_BELT_MS, VIEWER_GRACE_MS, RELAUNCH_SEAT_MS, XPRA_TITLE_EVERY_MS, EXIT_CENSUS_MS: DS.EXIT_CENSUS_MS };
