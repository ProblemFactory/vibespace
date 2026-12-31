// events carry the CLIENT bundle's baked version — the server otherwise
// stamps ITS OWN, which hid the stale-tab fleet incident (old bundle looked
// current in every telemetry event)
import { BUILD_VERSION } from './build-version.js';
import { isBrowserNote, BROWSER_NOTE } from '../browser-notes.js'; // B-402f: the browser's ResizeObserver loop note is a note, never a client error
// Client-side telemetry: catches what today's audits kept finding the hard
// way — silent boot crashes, runtime exceptions in long-running tabs — plus a
// few coarse feature events so rollout iteration has usage signal.
//
// PRIVACY: events carry names/stacks only, never content. Everything goes to
// THIS instance's own server (data/telemetry/); central forwarding is a
// server-side opt-in. `installTelemetry()` must run BEFORE the App constructor
// so a boot crash is captured (the class of bug that shipped in 2.82.0's first
// build would have been visible immediately).
const QUEUE = [];
let flushTimer = null;
let seq = 0;
const SESSION_START = Date.now();

// SURVIVABLE SEND (2.340.1): the update-window freezes are exactly when the
// server is DOWN — beacon/fetch failures silently dropped the one telemetry
// window we care about. Failed batches park in localStorage (cap 200) and
// drain on the next boot; pagehide still uses best-effort beacon.
const PENDING_KEY = 'vsTelemetryPending';
function parkFailed(events) {
  try {
    const cur = JSON.parse(localStorage.getItem(PENDING_KEY) || '[]');
    const next = cur.concat(events).slice(-200);
    localStorage.setItem(PENDING_KEY, JSON.stringify(next));
  } catch { }
}
export function drainParked() {
  try {
    const cur = JSON.parse(localStorage.getItem(PENDING_KEY) || '[]');
    if (!cur.length) return;
    localStorage.removeItem(PENDING_KEY);
    send(cur.map((e) => ({ ...e, parked: true })));
  } catch { }
}
function send(events, { beacon = false } = {}) {
  try {
    const body = JSON.stringify({ events });
    if (beacon && navigator.sendBeacon) { navigator.sendBeacon('/api/telemetry', new Blob([body], { type: 'application/json' })); return; }
    fetch('/api/telemetry', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true })
      .then((r) => { if (!r.ok) parkFailed(events); })
      .catch(() => parkFailed(events));
  } catch { }
}

function flush() {
  if (flushTimer) { clearTimeout(flushTimer); flushTimer = null; }
  if (!QUEUE.length) return;
  send(QUEUE.splice(0));
}

// Numeric metric — its own budget (periodic samples would eat the error cap).
let metricSeq = 0;
/** `own`: a caller with a bound of its own (the hand's numbers, 24 an hour at the most): neither stopped by the page's 500 nor counted among them, or a page that stays open for days, the slow one, would say nothing of it */
export function metric(name, value, { own = false } = {}) {
  if (!Number.isFinite(value) || (!own && metricSeq >= 500)) return;
  if (!own) metricSeq++;
  QUEUE.push({ kind: 'metric', name, value: Math.round(value * 10) / 10, version: BUILD_VERSION, t: Date.now() });
  if (QUEUE.length >= 10) flush();
  else if (!flushTimer) flushTimer = setTimeout(flush, 15000);
}

export function track(kind, name, detail, stack) {
  // Bound the queue and rate: a hot error loop must not DoS the server —
  // cap 60 events per page session, identical-name errors capped at 5.
  if (seq >= 60) return;
  if (kind === 'error') {
    const same = QUEUE.filter((e) => e.name === name).length + (track._sent?.[name] || 0);
    if (same >= 5) return;
    (track._sent = track._sent || {})[name] = same + 1;
  }
  seq++;
  QUEUE.push({ kind, name, detail, stack, ua: navigator.userAgent, version: BUILD_VERSION, t: Date.now() });
  if (QUEUE.length >= 10) flush();
  else if (!flushTimer) flushTimer = setTimeout(flush, 15000);
}

/** B-402f: what a window 'error' event IS for the telemetry — `{kind, name, detail, stack}`: an error, or the browser's
 *  own ResizeObserver loop note (src/browser-notes.js) as a NOTE (kind 'event', never counted as a client error) */
export function windowErrorEntry(e) {
  const message = (e && e.error && e.error.message) || (e && e.message) || 'window.onerror';
  if (isBrowserNote(message)) return { kind: 'event', name: BROWSER_NOTE, detail: String(message).slice(0, 200) };
  return { kind: 'error', name: message, detail: `${(e && e.filename) || ''}:${(e && e.lineno) || 0}`, stack: e && e.error && e.error.stack };
}

export function installTelemetry() {
  setTimeout(drainParked, 3000); // failed batches from a server-restart window resend after boot
  let noted = false;   // B-402f: the browser's note fires at every resize burst — ONE per page is the whole fact
  window.addEventListener('error', (e) => {
    const x = windowErrorEntry(e);
    if (x.kind !== 'error') { if (noted) return; noted = true; }
    track(x.kind, x.name, x.detail, x.stack);
  });
  window.addEventListener('unhandledrejection', (e) => {
    const r = e.reason;
    track('error', (r && r.message) || String(r).slice(0, 120), 'unhandledrejection', r && r.stack);
  });
  window.addEventListener('pagehide', () => {
    track('event', 'page-session-end', String(Math.round((Date.now() - SESSION_START) / 1000)) + 's');
    // page is going away — fetch won't complete; beacon is the only channel
    if (flushTimer) { clearTimeout(flushTimer); flushTimer = null; }
    if (QUEUE.length) send(QUEUE.splice(0), { beacon: true });
  });
  track('boot', 'page-load');

  // ── Performance metrics (all passive, all names-and-numbers only) ──
  // Long tasks: the direct measure of UI jank. Aggregated per minute so a
  // stutter burst is one event, not fifty.
  try {
    let ltCount = 0, ltTotal = 0, ltMax = 0;
    const po = new PerformanceObserver((list) => {
      for (const e of list.getEntries()) { ltCount++; ltTotal += e.duration; ltMax = Math.max(ltMax, e.duration); }
    });
    po.observe({ entryTypes: ['longtask'] });
    setInterval(() => {
      if (!ltCount) return;
      metric('longtask-count-per-min', ltCount);
      metric('longtask-max-ms', ltMax);
      metric('longtask-total-ms-per-min', ltTotal);
      ltCount = 0; ltTotal = 0; ltMax = 0;
    }, 60000);
  } catch {}

  // Heap + DOM growth: the long-lived-tab leak signals (heap is Chrome-only).
  // First sample after the workspace settles, then every 10 minutes.
  const sampleFootprint = () => {
    try {
      if (performance.memory) metric('js-heap-mb', performance.memory.usedJSHeapSize / 1048576);
      metric('dom-nodes', document.getElementsByTagName('*').length);
      const app = window.app;
      if (app?.wm) metric('open-windows', app.wm.windows.size);
    } catch {}
  };
  setTimeout(sampleFootprint, 30000);
  setInterval(sampleFootprint, 600000);
}

// Boot duration — call from client.js once app.ready resolves (nav start → workspace restored).
// ── Main-thread stall watch (2.338.0, Windows freeze debugging) ──────────
// PerformanceObserver('longtask') sees every main-thread task >50ms. We keep
// a small ring of the BIG ones (≥400ms) and report each ≥1s stall as a
// metric with attribution: what the user was doing (focused element) and the
// last ws message types processed (window.__vsWsRing, maintained by ws.js).
// This is the instrument that separates "the browser/OS froze the page" from
// "our JS blocked the main thread" — the 45s suspend-wake detector reads the
// ring to tell the two apart.
const _longTasks = [];
export function recentLongTasks() { return _longTasks.slice(); }
// EVERY window.__vs* ring accessor is set ONLY WHEN UNSET (lane window-close-stall, the owner's 14 newest «renderer freeze»
// bundles all with snapshot.longTasks EMPTY): the lazy doc editor bundle (public/doc-editor.js ← src/lib/utils.js) carries a
// SECOND copy of this module whose installers never run — its accessors pointed the recorder at its own empty rings the moment
// the first Doc window opened. The first copy (client.js, the one that installs the watches) owns them for the page's life.
try { window.__vsLongTasks ||= recentLongTasks; window.__vsScreenEvents ||= () => _screenEvents.slice(); } catch { }
// ── COMPOSITOR-STALL detector (2.339.4, the RTX-5090 verdict) ────────────
// rAF callbacks are driven by the compositor's vsync; timers are not. When a
// 1s timer observes the last rAF tick aging past 2s while the page is
// visible, the COMPOSITOR/GPU pipeline is stalled — the exact freeze shape
// the Windows incidents show (idle main thread, frozen OS cursor, zero
// longtasks). Records duration on recovery; ring feeds incident bundles.
const _compStalls = [];
export function recentCompositorStalls() { return _compStalls.slice(); }
// FREEZE LISTENERS (2.369.137, owner: Windows 上越用越卡, 切桌面/跨显示器拖窗口整机卡顿 —
// "想办法解决或者埋点识别问题"): the month's telemetry from that client said 54
// renderer freezes (timer AND rAF stopped) of which only 7 sat beside a long
// task — the rest are GPU / OS side, invisible to the main thread. A listener
// gets every freeze ≥ 1 s on recovery so the incident recorder can capture the
// scene AUTOMATICALLY (what happened in the seconds before, what the page held).
const _freezeListeners = [];
export function onRendererFreeze(fn) { if (typeof fn === 'function') _freezeListeners.push(fn); }
function notifyFreeze(f) { for (const fn of _freezeListeners) { try { fn(f); } catch { } } }
// SCREEN WATCH: a DPR change (a window dragged to a monitor with another
// scale) and a screen move are the owner's two named triggers — recorded as
// events with the numbers, and kept in a ring the snapshot carries.
const _screenEvents = [];
function noteScreen(kind, detail) {
  _screenEvents.push({ t: Date.now(), k: kind, ...detail });
  if (_screenEvents.length > 40) _screenEvents.shift();
  track('event', kind, JSON.stringify(detail).slice(0, 160));
}
export function installScreenWatch() {
  try {
    let dpr = window.devicePixelRatio;
    const arm = () => {
      try {
        const mq = matchMedia(`(resolution: ${dpr}dppx)`);
        const onChange = () => { const next = window.devicePixelRatio; if (next !== dpr) { noteScreen('dpr-change', { from: dpr, to: next, screen: `${screen.width}x${screen.height}` }); dpr = next; } try { mq.removeEventListener('change', onChange); } catch { } arm(); };
        mq.addEventListener('change', onChange);
      } catch { }
    };
    arm();
    let last = `${window.screenX},${window.screenY},${screen.width}x${screen.height},${screen.availLeft || 0},${screen.availTop || 0}`;
    setInterval(() => {
      try {
        const cur = `${window.screenX},${window.screenY},${screen.width}x${screen.height},${screen.availLeft || 0},${screen.availTop || 0}`;
        if (cur !== last) { noteScreen('screen-move', { from: last, to: cur, dpr: window.devicePixelRatio }); last = cur; }
      } catch { }
    }, 1000);
    const pushScreen = (e) => { _screenEvents.push({ t: Date.now(), ...e }); if (_screenEvents.length > 40) _screenEvents.shift(); };
    document.addEventListener('visibilitychange', () => pushScreen({ k: 'visibility', v: document.visibilityState }));
    // THE SCREEN FACTS THE BUNDLE LACKED (2.369.339, inc-mvi5ggqh-1tz8): a paint gap
    // on an idle desktop looked identical to a freeze until the bundle could say what
    // the window was doing — frozen by the browser, unfocused, or the OS gone idle.
    window.addEventListener('focus', () => pushScreen({ k: 'focus' }));
    window.addEventListener('blur', () => pushScreen({ k: 'blur' }));
    document.addEventListener('freeze', () => pushScreen({ k: 'freeze' }));   // Page Lifecycle: the browser froze the tab
    document.addEventListener('resume', () => pushScreen({ k: 'resume' }));
    try {
      if (window.IdleDetector && navigator.permissions && navigator.permissions.query) {
        navigator.permissions.query({ name: 'idle-detection' }).then((p) => {
          if (!p || p.state !== 'granted') return;                            // NEVER a new prompt — only if already held
          const det = new IdleDetector();
          det.addEventListener('change', () => pushScreen({ k: 'idle', user: det.userState, screen: det.screenState }));
          det.start({ threshold: 60000 });
        }).catch(() => { });
      }
    } catch { }
  } catch { }
}
/** PURE: is a late 1 s tick a FREEZE, or a tab that was hidden / just returned?
 *  (2.369.141, owner: "没有实际卡顿但我切回标签页的时候突然提示抓取卡顿现场" —
 *  Chrome throttles a hidden tab's timers to once a minute, so the first tick
 *  after a return arrives 4–60 s late with `document.hidden` already false.)
 *  A gap counts only when the page was VISIBLE for the whole of it: the
 *  previous tick fired after the page last became visible, no hide happened
 *  since, the page is not hidden now, and it did not become visible within
 *  the last 3 s (the return spike). */
/** PURE: a JANK STORM — frames that keep coming but slowly (2.369.143, the owner's
 *  live reproduction: a ~14 s stall he felt, timers late by 1–3 s per tick and
 *  frames every 1–2 s — under both freeze detectors' thresholds). Over the last
 *  `windowMs` of frame intervals (ms): a storm when the slow frames (≥ slowMs)
 *  together cover ≥ `coverMs` — the page was "alive" but unusable. */
export function jankStormVerdict(intervals, { now, visibleSince = 0, windowMs = 20000, slowMs = 500, coverMs = 6000, longTasks = [], inputs = [] } = {}) {
  let covered = 0, slow = 0, worst = 0;
  for (const f of intervals) {
    if (!f || now - f.t > windowMs) continue;
    // A TAB RETURN IS NOT A FRAME (inc-mudv05ja-n5rv): an interval that began
    // before the page last became visible spans the hidden period — the 13.3 s
    // "storm" the auto incident captured was one such return, read 3 s later.
    if (frameGapIsReturn({ now: f.t, gap: f.gap, visibleSince })) continue;
    if (f.gap < slowMs) continue;
    // UNPAINTED ≠ JANK (2.369.339, inc-mvi5ggqh-1tz8): a slow "frame" with no busy
    // main thread and nobody there was the window not painting (idle desktop / lock
    // screen), not a storm — the base verdict counted it and filed a 620 s «freeze».
    if (paintGapKind(f, { longTasks, inputs }) !== 'jank') continue;
    covered += f.gap; slow++; if (f.gap > worst) worst = f.gap;
  }
  return { storm: covered >= coverMs, coveredMs: covered, slowFrames: slow, worstMs: worst };
}
/** PURE (inc-mudv05ja-n5rv): is a rAF interval a RETURN rather than a frame?
 *  On a tab return the first frame's interval spans the hidden period and
 *  `document.hidden` is already false, so a `!hidden` gate lets it through.
 *  An interval whose START (now − gap) precedes the last visibility return
 *  (`visibleSince`), or during which the page went hidden (`hiddenAt` after
 *  its start), measured the tab being away — never the renderer. */
export function frameGapIsReturn({ now, gap, visibleSince = 0, hiddenAt = 0 }) {
  const start = now - gap;
  if (visibleSince && start < visibleSince) return true;
  if (hiddenAt && hiddenAt > start) return true;
  return false;
}

/** PURE (2.369.339, inc-mvi50qdh-ygmh / inc-mvi5ggqh-1tz8, the owner's idle Windows
 *  desktop): classify ONE paint gap. A gap in painting is JANK only when the main
 *  thread was BUSY (a long task overlaps ≥ half of it) or a PERSON was there (a
 *  pointer / key landed during it or within 1 s after it ended). Otherwise it is
 *  UNPAINTED — the window simply stopped painting (monitor off, lock screen, an
 *  occluded or GPU-asleep window; Chrome keeps visibilityState 'visible' on a lock
 *  screen, so neither the hidden gate nor the return filter catches it). An
 *  unpainted gap never counts toward a jank storm and never auto-files an incident.
 *  longTasks: [{at, ms}] (at = end time); inputs: [ms] (or [{t}]). The window's
 *  visibility / focus now ride the bundle as screenEvents; the firm JANK tests are a
 *  busy main thread or a person at the keyboard. */
export function paintGapKind({ t, gap } = {}, { longTasks = [], inputs = [] } = {}) {
  const end = t, start = t - gap;
  for (const lt of (longTasks || [])) {
    if (!lt) continue;
    const le = lt.at != null ? lt.at : lt.t;
    if (le == null) continue;
    const lm = lt.ms != null ? lt.ms : (lt.dur != null ? lt.dur : lt.duration) || 0;
    const overlap = Math.min(end, le) - Math.max(start, le - lm);
    if (overlap > 0 && overlap >= gap / 2) return 'jank';   // the main thread was busy over half the gap
  }
  for (const it of (inputs || [])) {
    const ts = typeof it === 'number' ? it : (it && it.t);
    if (ts == null) continue;
    if (ts >= start && ts <= end + 1000) return 'jank';     // a person was there (during it or ≤ 1 s after)
  }
  return 'unpainted';
}
// INPUT STAMPS (2.369.339): a lightweight ring of pointer / key timestamps so the
// paint-gap verdict can tell a window someone is using from an idle desktop — a
// frame gap with an input during it or just after is jank the person could feel.
const _inputs = [];
export function recentInputs() { return _inputs.slice(); }
try { window.__vsInputs ||= recentInputs; } catch { }   // the bundle's "was anyone there?" ring — timestamps only
function noteInput() { _inputs.push(Date.now()); if (_inputs.length > 60) _inputs.shift(); }
export function installInputStamp() {
  try {
    window.addEventListener('pointerdown', noteInput, { capture: true, passive: true });
    window.addEventListener('keydown', noteInput, { capture: true, passive: true });
  } catch { }
}
const _frameGaps = [];   // {t, gap} for every frame that took ≥ 300 ms (a tab return excluded)
const _tickLags = [];    // {t, gap, hidden, visibleAgo} for every 1 s tick ≥ 1.5 s late
export function recentFrameGaps() { return _frameGaps.slice(); }
export function recentTickLags() { return _tickLags.slice(); }
try { window.__vsFrameGaps ||= recentFrameGaps; window.__vsTickLags ||= recentTickLags; } catch { }
// ── WHOSE CODE A LONG STOP RAN (row B-7cb3): the captured scene had the length of each stop and nothing else, so what to cure was guessed ──
/** PURE: the browser's own record of a long frame (Long Animation Frames) → { ms, script, layout, top }: its length, all scripts together, the style and layout behind them, and the three scripts that took longest, each
 *  { ms, forced, fn, pos, from, by }: `forced` = how much of it went into laying the page out in its middle, `fn` at `pos` = the function and the character of the built file, which the build's map turns into a line, `by` = who
 *  called it. Names of functions and numbers alone: no address, no element's id, no word of a page. Under the hub's own address stand not only the page's built files but whatever a person opens by it (/proxy/, /svc/, a
 *  published page), and the last part of such an address may be their words: only a script directly under the root is named by its file, a plugin's is «a plugin», every other one «a page», without its function */
export function frameStory(e, origin = '') {
  const ms = (x) => Math.max(0, Math.round(Number(x) || 0)), end = (Number(e.startTime) || 0) + (Number(e.duration) || 0), scripts = [...(e.scripts || [])];
  const from = (u) => { const s = String(u || ''), path = origin && s.startsWith(origin + '/') ? s.slice(origin.length).split(/[?#]/)[0] : null; return !s ? '' : /^[a-z]+(-[a-z]+)*-extension:/i.test(s) ? 'an extension' : path === null ? 'elsewhere' : /^\/[\w.-]{1,40}\.js$/.test(path) ? path.slice(1) : path.startsWith('/plugins/') ? 'a plugin' : 'a page'; };
  const ours = (f) => f === 'a plugin' || f.endsWith('.js');
  const by = (s) => { const w = String(s.invoker || ''), on = /^([A-Za-z][\w-]*)[\s\S]*\.(on[a-z]+)$/.exec(w); return on ? `${on[1]}.${on[2]}` : /^[\w.:]{1,40}$/.test(w) ? w : String(s.invokerType || ''); };
  return { ms: ms(e.duration), script: ms(scripts.reduce((n, s) => n + (Number(s.duration) || 0), 0)), layout: Number(e.styleAndLayoutStart) > 0 ? ms(end - e.styleAndLayoutStart) : 0,
    top: scripts.sort((a, b) => (b.duration || 0) - (a.duration || 0)).slice(0, 3).map((s) => { const f = from(s.sourceURL); return { ms: ms(s.duration), forced: ms(s.forcedStyleAndLayoutDuration), fn: ours(f) ? String(s.sourceFunctionName || '').slice(0, 60) : '', pos: ours(f) && Number(s.sourceCharPosition) >= 0 ? Number(s.sourceCharPosition) : null, from: f, by: by(s) }; }) };
}
/** …in one line, for the report's note and the telemetry */
export const stopWords = (s) => `${s.ms} ms: script ${s.script}, layout ${s.layout}${s.top.map((x) => ` · ${x.fn || 'no name'}@${x.from}:${x.pos ?? '?'} ${x.ms} (forced ${x.forced}, ${x.by})`).join('')}`;
let _stopsTold = 0;      // (ten a page at the most: errors share the page's sixty events)
const _longStops = [];   // { at: its end, …frameStory } of the last 20 frames of 200 ms and more while the page was looked at
export function recentLongStops() { return _longStops.slice(); }
try { window.__vsLongStops ||= recentLongStops; } catch { }
function noteLongStop(e, at) {
  if (!(e.duration >= 200) || document.hidden) return;
  const s = { at, ...frameStory(e, location.origin) }; _longStops.push(s); if (_longStops.length > 20) _longStops.shift();
  if (s.ms >= 1000 && _stopsTold++ < 10) track('event', 'client-long-stop', stopWords(s));
}

// ── HOW LONG THE HAND WAITS FOR ITS PICTURE (the page follows the hand): the page's own reading, so that two releases can be held against each other without a recording ──
const HAND = { pointerover: 'hover', keydown: 'key', click: 'click' };
/** PURE: of `all` such events the browser names those that took 16 ms and more (`slow`, in steps of 8 ms); the others were quicker and stand as 16 → { n, p50, p90 } */
export function handTimes(slow, all) {
  const s = slow.slice().sort((a, b) => a - b), n = Math.max(Number(all) || 0, s.length), quick = n - s.length, at = (q) => { const i = Math.min(n - 1, Math.floor(n * q)); return i < quick ? 16 : s[i - quick]; };
  return n ? { n, p50: at(0.5), p90: at(0.9) } : null;
}
/** a quarter of an hour at a time, and only where there was a hand (`least` events) */
export function installHandWatch({ everyMs = 900000, least = 20 } = {}) {
  try {
    if (typeof PerformanceObserver !== 'function' || !(PerformanceObserver.supportedEntryTypes || []).includes('event') || !performance.eventCounts) return;
    const slow = { hover: [], key: [], click: [] }, was = {};
    new PerformanceObserver((list) => { for (const e of list.getEntries()) { const k = HAND[e.name]; if (k && slow[k].length < 5000) slow[k].push(e.duration); } }).observe({ type: 'event', durationThreshold: 16 });
    setInterval(() => { for (const [name, k] of Object.entries(HAND)) { const count = performance.eventCounts.get(name) || 0, n = count - (was[k] || 0); if (n < least) continue; const r = handTimes(slow[k], n); was[k] = count; slow[k] = []; metric(`hand-${k}-p50-ms`, r.p50, { own: true }); metric(`hand-${k}-p90-ms`, r.p90, { own: true }); } }, everyMs);
  } catch { }
}
export function selfGapIsFreeze({ tickGap, prevTick, now, hiddenNow, visibleSince, hiddenAt, minGapMs = 4000 }) {
  if (!(tickGap > minGapMs) || hiddenNow) return false;
  if (prevTick < visibleSince) return false;           // the gap started before the page came back
  if (hiddenAt > prevTick) return false;               // it went hidden during the gap
  if (now - visibleSince < 3000) return false;         // the return spike itself
  return true;
}
export function installCompositorStallWatch() {
  const t0 = Date.now();
  let stallStart = 0;
  let stormOpen = 0;
  // visibility state first: the rAF loop's return filter reads it
  let visibleSince = document.hidden ? 0 : t0, hiddenAt = document.hidden ? t0 : 0;
  try { document.addEventListener('visibilitychange', () => { if (document.hidden) hiddenAt = Date.now(); else visibleSince = Date.now(); }); } catch { }
  // THE PAGE NEVER ASKS FOR A FRAME IT DOES NOT PAINT (lane window-close-stall — the owner's own recording, 2026-11-11: this
  // watch's rAF loop re-asked a frame at EVERY vsync for the page's life; with nobody acting each forced frame cost ≈ 1.9 ms —
  // two intersection passes, the commit, a style pass — ≈ 190 ms of main thread a second at 98 Hz). No loop now:
  //   (1) A LONG FRAME is the browser's own word — the Long Animation Frames observer: a frame ≥ 300 ms is a gap {t: its end,
  //       gap: its length}, the ring's meaning unchanged (jankStormVerdict / paintGapKind read the same {t, gap});
  //   (2) ONE rAF A SECOND, asked by the 1-s tick below — THE STALL ARM COUNTS HOW LONG A FRAME THE PAGE ASKED FOR WENT
  //       UNDELIVERED WHILE ITS TIMERS RAN (主开发's read of C's first form, which asked «how long since the last answer» of a
  //       once-a-second heartbeat and filed «compositor … GPU side» for a plain 1.1–1.9 s main-thread task — 4 to 44 of 50
  //       phases in a virtual page): a tick that comes LATE means the MAIN THREAD held the page, never the compositor, so the
  //       undelivered time is counted from that tick on; a stall opens after two ON-TIME ticks found the frame still undelivered
  //       and closes when it comes (its length = from the request). A late answer is a frame gap too, judged at the next tick
  //       — once the long-frame observer has named any long frame that covers it (never counted twice);
  //   (3) a browser WITHOUT the observer: the old per-frame loop, and only while a person acts (≤ 2 s after an input).
  const pushGap = (end, gap) => {
    if (gap >= 300 && !document.hidden && !frameGapIsReturn({ now: end, gap, visibleSince, hiddenAt })) { _frameGaps.push({ t: end, gap }); if (_frameGaps.length > 200) _frameGaps.shift(); }
  };
  const longFrames = []; // [{start, end}] — the last long frames the observer named (Date ms)
  let observed = false;
  try {
    if (typeof PerformanceObserver === 'function' && (PerformanceObserver.supportedEntryTypes || []).includes('long-animation-frame')) {
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) {
          const end = Math.round(performance.timeOrigin + e.startTime + e.duration), gap = Math.round(e.duration);
          longFrames.push({ start: end - gap, end }); if (longFrames.length > 40) longFrames.shift();
          noteLongStop(e, end);
          pushGap(end, gap);
        }
      }).observe({ type: 'long-animation-frame' });
      observed = true;
    }
  } catch { observed = false; }
  let probeAt = 0, undeliveredSince = 0, heldTicks = 0, probeGap = null, lastAnswer = Date.now(), presenceFrom = 0;
  // a stall that ended: its ring line, and an incident only when a person was there or the main thread was busy over it —
  // «there» asked over the whole time the page could not vouch a frame was delivered: from the LAST FRAME IT KNOWS ARRIVED
  // (`from`, the answer before the unanswered request), not from the request (主开发's second driver: a click as the frames
  // stopped fell outside a window opened at the request — 0 / 12 / 33 of 50 at 0 / 300 / 700 ms into a 3-s stall)
  const endStall = (ended, from = stallStart) => {
    const dur = Math.round((ended - stallStart) / 1000 * 10) / 10;
    _compStalls.push({ at: stallStart, s: dur });
    if (_compStalls.length > 20) _compStalls.shift();
    // UNPAINTED ≠ A STALL WORTH FILING (2.369.339, inc-mvi5ggqh-1tz8): the arm was
    // built for the GPU case (the RTX-5090 verdict) where the person is THERE —
    // keep that incident. But an idle desktop (monitor off / lock screen / an
    // occluded window) stops painting with no busy main thread and nobody present:
    // a metric + a ring line, never an auto incident the owner never felt.
    if (paintGapKind({ t: ended, gap: ended - Math.min(from || stallStart, stallStart) }, { longTasks: _longTasks, inputs: _inputs }) === 'jank') {
      metric('compositor-stall-s', dur);
      track('event', 'compositor-stall', `${dur}s (rAF dead, timers alive — GPU/driver side)`);
      notifyFreeze({ kind: 'compositor', s: dur, at: stallStart, longTasks: _longTasks.slice(-5) });
    } else {
      metric('paint-gap-s', dur);
      track('event', 'paint-gap', `${dur}s (rAF dead, timers alive — window not painting; no busy main thread, nobody present)`);
    }
    stallStart = 0;
  };
  const probe = () => {
    if (probeAt) return; // (one in flight: a stalled compositor never stacks them)
    probeAt = undeliveredSince = Date.now(); heldTicks = 0; presenceFrom = lastAnswer;
    try {
      requestAnimationFrame(() => {
        const now = Date.now(), lat = now - probeAt; probeAt = 0; heldTicks = 0;
        if (lat >= 300) probeGap = { end: now, gap: lat };
        if (stallStart) endStall(now, presenceFrom);
        lastAnswer = now;
      });
    } catch { probeAt = 0; }
  };
  // a late answer is a gap unless a long frame the observer named covers ≥ half of it (judged a tick later: the entry may come
  // after the frame)
  const mainHeld = (a, b) => longFrames.some((f) => f.end > a && f.start < b) || _longTasks.some((lt) => { const e = lt.at != null ? lt.at : lt.t, d = lt.ms != null ? lt.ms : (lt.dur || 0); return e > a && e - d < b; });
  const flushProbeGap = () => {
    const g = probeGap; probeGap = null;
    if (g && !longFrames.some((f) => Math.min(f.end, g.end) - Math.max(f.start, g.end - g.gap) >= g.gap / 2)) pushGap(g.end, g.gap);
  };
  if (!observed) {
    let running = false, lastFrame = 0, lastInput = 0;
    const loop = () => {
      const now = Date.now(); if (lastFrame) pushGap(now, now - lastFrame); lastFrame = now;
      if (now - lastInput < 2000) requestAnimationFrame(loop); else { running = false; lastFrame = 0; }
    };
    const acted = () => { lastInput = Date.now(); if (running) return; running = true; lastFrame = 0; try { requestAnimationFrame(loop); } catch { running = false; } };
    try { for (const t of ['pointerdown', 'pointermove', 'keydown', 'wheel']) window.addEventListener(t, acted, { capture: true, passive: true }); } catch { }
  }
  let lastTick = Date.now();
  setInterval(() => {
    // SELF-GAP (2.340.3): if THIS 1s timer itself fired late by >3s, the whole
    // renderer (or the OS) was frozen — a case rAF-vs-timer cannot see (both
    // stop together) and the 45s suspend detector ignores. Covers the 5-45s
    // whole-freeze band. A hidden or just-returned tab is NOT a freeze (2.369.141).
    const tickNow = Date.now();
    const prevTick = lastTick;
    const tickGap = tickNow - prevTick; lastTick = tickNow;
    if (tickGap >= 1500) { _tickLags.push({ t: tickNow, gap: tickGap, hidden: !!document.hidden, visibleAgo: tickNow - visibleSince }); if (_tickLags.length > 120) _tickLags.shift(); }
    // JANK STORM (2.369.143): frames alive but slow — the freeze the owner feels
    // that neither the self-gap nor the rAF-dead arm can see. One event + one
    // capture per storm; the storm closes after 20 s without a slow frame.
    if (!document.hidden && tickNow - visibleSince >= 3000) {
      const v = jankStormVerdict(_frameGaps, { now: tickNow, visibleSince, longTasks: _longTasks, inputs: _inputs });
      if (v.storm && !stormOpen) {
        stormOpen = tickNow;
        metric('jank-storm-covered-s', Math.round(v.coveredMs / 100) / 10);
        track('event', 'jank-storm', `${Math.round(v.coveredMs / 1000)}s of slow frames in 20 s (${v.slowFrames} frames ≥ 500 ms, worst ${Math.round(v.worstMs)} ms; timers alive)`);
        notifyFreeze({ kind: 'jank', s: Math.round(v.coveredMs / 100) / 10, at: tickNow - 20000, longTasks: _longTasks.slice(-5), frames: v });
      } else if (stormOpen && !v.storm && tickNow - stormOpen > 20000) stormOpen = 0;
    }
    if (selfGapIsFreeze({ tickGap, prevTick, now: tickNow, hiddenNow: document.hidden, visibleSince, hiddenAt })) {
      metric('renderer-freeze-s', Math.round((tickGap - 1000) / 100) / 10);
      track('event', 'renderer-freeze', `${Math.round((tickGap - 1000) / 1000)}s (timer AND rAF stalled — whole renderer/system)`);
      notifyFreeze({ kind: 'renderer', s: Math.round((tickGap - 1000) / 100) / 10, at: tickNow - tickGap, longTasks: _longTasks.slice(-5) });
    }
    if (document.hidden || Date.now() - visibleSince < 3000) { stallStart = 0; heldTicks = 0; undeliveredSince = Date.now(); return; } // hidden tabs legitimately stop rAF; a return spike is not a stall
    flushProbeGap();
    if (!probeAt) { probe(); return; } // the one frame this second asks for
    // the frame asked for has not come: a HELD tick = on time AND no long frame / long task of the page's own since the last
    // one (the timers ran, the main thread was free — the compositor did not deliver); otherwise the MAIN THREAD held the page
    // (a task, a storm of them) — its own hold, counted from here on, never a compositor stall
    if (tickGap < 1500 && !mainHeld(prevTick, tickNow)) heldTicks++; else { heldTicks = 0; undeliveredSince = tickNow; }
    if (heldTicks >= 2 && !stallStart) stallStart = undeliveredSince;
  }, 1000);
}

// GPU tier probe (2.339.3): the compositor-stall verdict needs to know WHAT
// is rasterizing — ANGLE/D3D11 (real GPU) vs SwiftShader (software = every
// raster storm lands on the CPU). One throwaway context at boot, cached.
export function gpuRenderer() {
  if (gpuRenderer._v !== undefined) return gpuRenderer._v;
  let v = null;
  try {
    const cv = document.createElement('canvas');
    const gl = cv.getContext('webgl', { failIfMajorPerformanceCaveat: false });
    const ext = gl && gl.getExtension('WEBGL_debug_renderer_info');
    if (gl && ext) v = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
    if (gl) { const lose = gl.getExtension('WEBGL_lose_context'); lose && lose.loseContext(); }
  } catch { }
  return (gpuRenderer._v = v);
}

// ── THE PAGE'S LAST REQUESTS (lane vault-slow-load — inc-mvk5jyv3 «保险库操作好像加载时间有点长» carried no timing at all) ──
// The incident snapshot carries this page's last 20 requests to its own hub: the ROUTE (the first three path segments — the
// server's own slow-request rule: never a query, an id or a path) and the milliseconds from the request to its last byte, so
// a «加载有点长» record answers itself.
export const FETCH_TIMINGS_KEPT = 20;
const _fetchTimings = [];
/** PURE: a resource-timing entry → { at, route, ms } for a request this page made to its own hub's /api/, else null. */
export function fetchTimingOf(e, origin, timeOrigin = 0) {
  if (!e || (e.initiatorType !== 'fetch' && e.initiatorType !== 'xmlhttprequest')) return null;
  let u;
  try { u = new URL(String(e.name)); } catch { return null; }
  if (u.origin !== origin || !u.pathname.startsWith('/api/')) return null;
  const ms = e.responseEnd > 0 ? e.responseEnd - e.startTime : e.duration;
  return { at: Math.round(timeOrigin + (Number(e.startTime) || 0)), route: u.pathname.split('/').slice(0, 4).join('/'), ms: Math.max(0, Math.round(Number(ms) || 0)) };
}
export function recentFetchTimings() { return _fetchTimings.slice(); }
export function installFetchTimingWatch() {
  try {
    if (typeof PerformanceObserver === 'undefined') return;
    const po = new PerformanceObserver((list) => {
      for (const e of list.getEntries()) {
        const rec = fetchTimingOf(e, location.origin, performance.timeOrigin);
        if (!rec) continue;
        _fetchTimings.push(rec);
        if (_fetchTimings.length > FETCH_TIMINGS_KEPT) _fetchTimings.shift();
      }
    });
    po.observe({ type: 'resource', buffered: true });
  } catch { }
}
try { window.__vsFetchTimings ||= recentFetchTimings; } catch { }

export function installLongTaskWatch() {
  try {
    if (typeof PerformanceObserver === 'undefined') return;
    const po = new PerformanceObserver((list) => {
      for (const e of list.getEntries()) {
        if (e.duration < 200) continue; // finer ring — freezes are often many medium tasks
        const rec = { at: Date.now(), ms: Math.round(e.duration) };
        _longTasks.push(rec);
        if (_longTasks.length > 40) _longTasks.shift();
        if (e.duration >= 1000) {
          let ctx = '';
          try {
            const ae = document.activeElement;
            ctx = (ae && ae !== document.body) ? `${ae.tagName.toLowerCase()}.${String(ae.className).split(' ')[0] || ''}` : 'none';
          } catch { }
          let ws = '';
          try { ws = (window.__vsWsRing || []).slice(-4).join(','); } catch { }
          metric('client-longtask-ms', Math.round(e.duration));
          track('event', 'client-longtask', `${Math.round(e.duration)}ms focus=${ctx} ws=${ws}`);
        }
      }
    });
    po.observe({ type: 'longtask', buffered: true });
  } catch { }
}

export function reportBootTime() {
  try {
    const ms = performance.now();
    if (ms > 0 && ms < 300000) metric('boot-to-ready-ms', ms);
  } catch {}
}

// ── TEMPORARY code-line overlap tracer (2.105.x, remove after diagnosis) ──
// Real report: in a chat code block a LONG line paints its wrapped
// continuation ON TOP of itself (Chrome/mac, persistent — scrolling away and
// back does not heal it). A fresh view-only rebuild of the same card measures
// clean, so the bad state depends on the live window's history. This scanner
// samples VISIBLE code lines every 10s and, when two sibling rows' rects
// overlap vertically (or a row paints taller than its layout box), ships ONE
// diagnostic event with the geometry + computed styles that matter
// (white-space, content-visibility/contain of the enclosing .chat-msg, wrap
// class, char length). Names/numbers only — never text content.
let overlapReports = 0;
