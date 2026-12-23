'use strict';
/**
 * THE CDP MEDIATION RULES — PURE (imports nothing; CJS so the mediator, the
 * keeper, the routes, the CLI AND the bundle share ONE rule set).
 * docs/design-agent-browser-v2.md §6.2 / §6.5 / D6, phase P6 ("hard mediation").
 *
 * The problem (§3.4 / §6.5): a profile's CDP endpoint is unauthenticated and
 * confers authority over EVERY target in that browser, so any session that
 * can reach it can drive any tab — including during a human takeover. Between
 * one owner's own sessions that is the trust level every other surface here
 * runs at (`sharing: "owner"`, cooperative). `sharing: "instance"` widens it
 * past the owner's own work, so it is REFUSED until the mediating proxy
 * exists — and accepted after (D6).
 *
 * The mechanism: each (profile, conversation) lease is handed its OWN CDP url,
 * served by a small proxy (src/server/cdp-mediator.js) that
 *   · SCOPES `Target.*` to the targets that lease owns — the ones it created
 *     through its url, the ones opened BY those (opener / owned context),
 *     and the tab the lease was minted with; every other target is invisible
 *     (filtered out of `Target.getTargets` / the discovery events) and
 *     unreachable (`attachToTarget` / `activateTarget` / `closeTarget` /
 *     `getTargetInfo` refused BY NAME);
 *   · REFUSES, while the USER holds the input side (P3's `lease.input === 'user'`),
 *     every method whose CENSUS CLASS is `input`, `view` or `page-mutation`
 *     (src/cdp-census.js — ONE row per method of the installed Chrome's own
 *     /json/protocol: every `Input.*`, the navigation family, a file upload, a
 *     dialog answer, a focus move, the tab acts, viewport / emulation / a frozen
 *     page, script evaluation, DOM / CSS edits, cookies…) — a typed
 *     `browser_interrupted` CDP error naming the takeover, never a timeout
 *     (verify r4: three rounds each found a hand-written list one method short);
 *     every method WITHOUT a row (a newer Chrome's, or an older one's — the
 *     census names the Chromes it read, CENSUS_CHROMES) is refused
 *     `method_unclassified` WHOEVER drives (lane chrome-157, 2026-11-12: it was
 *     forwarded while the agent drove), NAMED so the census can be extended.
 *     THE OWNER'S RULING (2026-09-27, verbatim):
 *     "关于接管浏览器的时候agent脚本，其实应该直接打断所有脚本和agent操作，告知agent发生了打断，
 *     交还时提醒它重新运行" — D6's open script door and the r4 switch
 *     `browser.fenceScriptsWhileDriven` are gone; only `read`, `session` and
 *     `harmless` answer while the user drives, and `interruptPlan` names the
 *     calls IN FLIGHT at the takeover that the mediator aborts at once (a
 *     running script is also asked to stop — src/browser-interrupt.js);
 *   · REFUSES the census's `refused` class outright (`Browser.close` /
 *     `crash*`, `Target.exposeDevToolsProtocol`, `Target.setRemoteLocations`,
 *     the deprecated `Target.sendMessageToTarget`, the deaf-page arm,
 *     Tethering, an unpacked extension…) — a shared browser is nobody's to
 *     kill through a session url;
 *   · a message on a CDP `sessionId` the proxy did not hand out is refused;
 *   · REFUSES a BROWSER-level `Target.setAutoAttach` that pauses new targets
 *     (`waitForDebuggerOnStart: true` with no `sessionId` — identity verify r4,
 *     2026-09-28, measured on Chrome 153.0.8010.47: one client arms it, ANOTHER
 *     client's new tab answers `Runtime.evaluate` but its `Page.navigate` never
 *     returns until the arming client sends `Runtime.runIfWaitingForDebugger`
 *     on a session it alone was handed). Through the proxy that session's
 *     `attachedToTarget` is DROPPED for a target the lease does not own, so the
 *     lease could never resume the tabs it froze — every other conversation's
 *     and the user's own new tab in that shared browser would hang at its first
 *     navigation for as long as the lease's connection lived. The page-level
 *     form (on a `sessionId`: a page's own frames / workers — what the 0.38.1
 *     daemon sends, tapped) and the browser-level form WITHOUT the pause pass;
 *     `Target.autoAttachRelated` names a target and the scope rule covers it.
 * What it CANNOT do: recall a script already running in the page when it is
 * AWAITING (a timer, a fetch) — its continuation runs later; the CALL is
 * rejected and the agent told (measured on Chrome 153, §6.2).
 *
 * Everything here is a DECISION over one JSON message and a scope; the
 * mediator does the I/O, the suite drives these with literal messages.
 */

// §6.2's `sharing` verdict and `isMediatedProfile` live in src/browser-profiles.js
// (the registry's own validator — this file owns the CDP rules only).

// ── the per-session url ────────────────────────────────────────────────────
const TOKEN_RE = /^[A-Za-z0-9_-]{32}$/;
const PATH_RE = /^\/m\/([A-Za-z0-9_-]{32})(\/json\/version|\/json\/list|\/json|\/devtools\/browser|\/devtools\/page\/([A-Za-z0-9_.-]{1,128}))\/?$/;
function isToken(t) { return TOKEN_RE.test(String(t || '')); }
/** `/m/<token>/json/version` · `/json/list` · `/json` · `/devtools/browser` ·
 *  `/devtools/page/<targetId>` → `{token, kind, targetId}`; anything else null
 *  (the mediator answers 404 — an unknown path confirms nothing). */
function parseMediatedPath(pathname) {
  const m = PATH_RE.exec(String(pathname || '').split('?')[0]);
  if (!m) return null;
  const rest = m[2];
  const kind = rest === '/json/version' ? 'version' : (rest === '/json/list' || rest === '/json') ? 'list' : rest === '/devtools/browser' ? 'browser' : 'page';
  return { token: m[1], kind, targetId: kind === 'page' ? m[3] : null };
}
/** The ws url a lease is handed (`AGENT_BROWSER_CDP`): agent-browser connects
 *  a `ws://` url directly (measured 0.32.0: an http url is asked
 *  `/json/version` first, a ws url is the browser endpoint itself). */
function mediatedBrowserUrl({ port, token } = {}) {
  const p = Number(port);
  if (!Number.isInteger(p) || p < 1 || p > 65535 || !isToken(token)) return null;
  return `ws://127.0.0.1:${p}/m/${token}/devtools/browser`;
}
function mediatedHttpBase({ port, token } = {}) {
  const p = Number(port);
  if (!Number.isInteger(p) || p < 1 || p > 65535 || !isToken(token)) return null;
  return `http://127.0.0.1:${p}/m/${token}`;
}
/** `/json/version` through the proxy: the upstream's own answer with the
 *  browser endpoint re-pointed at THIS lease's url (never the raw one). */
function versionAnswer(upstream, { port, token } = {}) {
  const src = upstream && typeof upstream === 'object' ? upstream : {};
  const out = {};
  for (const k of ['Browser', 'Protocol-Version', 'User-Agent', 'V8-Version', 'WebKit-Version']) if (src[k] != null) out[k] = String(src[k]);
  out.webSocketDebuggerUrl = mediatedBrowserUrl({ port, token });
  return out;
}
/** `/json/list` through the proxy: only the targets in scope, each one's
 *  page endpoint re-pointed at the lease's url; the frontend url (which
 *  embeds the raw endpoint) is dropped. */
function listAnswer(upstreamList, scope, { port, token } = {}) {
  const base = mediatedBrowserUrl({ port, token });
  if (!base) return [];
  const root = base.replace(/\/devtools\/browser$/, '');
  return (Array.isArray(upstreamList) ? upstreamList : []).filter((t) => t && typeof t === 'object' && inScope(scope, t.id)).map((t) => {
    const { devtoolsFrontendUrl, webSocketDebuggerUrl, ...rest } = t;
    return { ...rest, webSocketDebuggerUrl: `${root}/devtools/page/${t.id}` };
  });
}

// ── the scope ──────────────────────────────────────────────────────────────
/** What ONE lease may touch: its targets, the CDP sessions the proxy handed
 *  it (sessionId → targetId, null for the browser target) and the browser
 *  contexts it created. Sets — the mediator mutates them per message. */
const RECENT_MAX = 64;
function newScope({ targets = [], contexts = [] } = {}) {
  // `recent` = the last target infos this lease was NOT shown (bounded): Chrome
  // announces `Target.targetCreated` BEFORE it answers `Target.createTarget`,
  // so the tab a lease is creating is out of scope for one message — the
  // reply admits it and REPLAYS that announcement (measured on agent-browser
  // 0.32.0 + Chrome 153: without the replay the daemon's target registry
  // never learns its own tab and `open` hangs forever)
  // lane chrome-157 (the .401 read, W2): `frames` = the frame ids seen under this lease's own sessions (Page.frameAttached /
  // frameNavigated — a download's frameId names where it began); `downloads` = the guids this lease's own tabs began while its
  // own frames began (the mediator records them at the begin, window or not) — the only downloads it is told of and may cancel
  return { targets: new Set((targets || []).filter(Boolean).map(String)), sessions: new Map(), contexts: new Set((contexts || []).filter(Boolean).map(String)), recent: new Map(), frames: new Set(), downloads: new Map() };
}
function remember(scope, info) {
  if (!scope || !scope.recent || !info || !info.targetId) return;
  scope.recent.delete(String(info.targetId));
  scope.recent.set(String(info.targetId), info);
  while (scope.recent.size > RECENT_MAX) scope.recent.delete(scope.recent.keys().next().value);
}
function inScope(scope, targetId) { return !!scope && !!targetId && scope.targets.has(String(targetId)); }
/** May this target INFO join the scope? Its own id already in, its opener in
 *  (a tab a scoped page opened — window.open / target=_blank), or its browser
 *  context one this lease created. */
function admissible(scope, info) {
  if (!scope || !info || typeof info !== 'object') return false;
  if (inScope(scope, info.targetId)) return true;
  if (info.openerId && scope.targets.has(String(info.openerId))) return true;
  if (info.browserContextId && scope.contexts.has(String(info.browserContextId))) return true;
  return false;
}
function admitTarget(scope, targetId) { if (scope && targetId) scope.targets.add(String(targetId)); return scope; }
/** B-70af (three fleet reports, 2026-11-01 … 11-07, one the owner's instance): a tab the KEEPER makes on its own socket (a lease's
 *  new window after its last tab closed — no opener in the scope) is admitted only AFTER Chrome announced it, so every connection
 *  of the lease had dropped that `Target.targetCreated` (filterEvent) and its driver never learned the tab — each `tab <id>` bind
 *  answered «No tab with target id» for good (measured with the real driver 0.38.2 over this mediator, Chrome 154: 0 of 3 binds).
 *  A CONNECTION keeps the announcements it was NOT shown (`withheld`, bounded like the scope's `recent`); an entry ends when the
 *  connection is shown that target by any road (`shown` — a later announcement, a child's attach) or the target is destroyed
 *  (shown or not). An admission that brings a target INTO the scope from outside the connection's own reply replays the entry
 *  there once; a target ALREADY in scope (the lease's own createTarget reply replayed it; an attach by id; a grant's targetIds
 *  asked again at every CLI call) only drops the entry — so a connection hears of a tab once, never twice, never a gone one. */
function withhold(withheld, ev, { shown = false } = {}) {
  if (!withheld || !ev || typeof ev.method !== 'string') return;
  const p = ev.params && typeof ev.params === 'object' ? ev.params : {};
  const id = p.targetInfo && p.targetInfo.targetId ? String(p.targetInfo.targetId) : null;
  if (ev.method === 'Target.targetCreated' || ev.method === 'Target.targetInfoChanged') { if (shown) { if (id) withheld.delete(id); } else remember({ recent: withheld }, p.targetInfo); }
  else if (ev.method === 'Target.attachedToTarget') { if (shown && id) withheld.delete(id); }
  else if (ev.method === 'Target.targetDestroyed' && p.targetId) withheld.delete(String(p.targetId));
}
function replayOnAdmit(withheld, targetId, { wasInScope = false } = {}) {
  const k = targetId ? String(targetId) : '';
  const seen = withheld && k ? withheld.get(k) : null;
  if (!seen) return null;
  withheld.delete(k);
  return wasInScope ? null : { method: 'Target.targetCreated', params: { targetInfo: seen } };
}
/** B-0645 (3): a target in a browser context of the lease's OWN (it created that context) is known by its own targetInfo wherever
 *  that arrives — created, changed, auto-attached, listed — never only by a createTarget reply (a tab its page opened there, an
 *  out-of-process frame); a download any of them begins saves where THAT context does, never in the person's profile's folder. */
function noteCtxTarget(scope, info) {
  if (!scope || !info || info.targetId == null || info.browserContextId == null || !scope.contexts || !scope.contexts.has(String(info.browserContextId))) return;
  scope.ctxTargets = scope.ctxTargets || new Set();
  if (scope.ctxTargets.size < FRAMES_MAX) scope.ctxTargets.add(String(info.targetId));
}

// ── the method tables — DERIVED from the census (verify S2 r4, 2026-09-26) ────
// One source of truth: src/cdp-census.js classes EVERY method of the installed Chrome's protocol. The sets below are
// views of it for the readers that want a set (the suites, the CLI's words); the judge reads the census directly.
const CENSUS = require('./cdp-census.js');
const INT = require('./browser-interrupt.js'); // the owner's ruling (2026-09-27): the ONE spelling of `browser_interrupted`
const WIN = require('./browser-windows.js'); // lane browser-windows (U1): a lease's new tab opens in a window of its own (PURE, imports nothing)
const { INTERRUPTED_CODE } = INT;
/** Whole-browser acts no session url may perform, and the escape hatches out of the mediation (the census's `refused` class). */
const ALWAYS_REFUSED = CENSUS.methodsOf('refused');
/** The words of an always-refused method that carries its own (the default names the whole shared browser). */
const ALWAYS_REFUSED_WHY = Object.freeze(Object.fromEntries([...ALWAYS_REFUSED].map((m) => [m, CENSUS.rowOf(m).why]).filter(([, w]) => w)));
/** Methods that NAME a target (`params.targetId`) — in scope or refused. */
const TARGET_METHODS = new Set(['Target.attachToTarget', 'Target.activateTarget', 'Target.closeTarget', 'Target.getTargetInfo', 'Browser.getWindowForTarget']);
/** identity verify r4: the ONE spelling of the browser-level pause refusal (the suite and the CLI's words read it). */
const AUTO_ATTACH_PAUSE_WORDS = 'Target.setAutoAttach with waitForDebuggerOnStart at the browser level would pause every NEW tab of this shared browser at its first navigation — other conversations\' and the user\'s — and this lease is never shown those tabs, so it could not resume them; attach per tab (Target.attachToTarget on a tab of yours, then setAutoAttach on that session) or pass waitForDebuggerOnStart:false';
/** Methods that NAME a browser context — one this lease created or refused. */
const CONTEXT_METHODS = new Set(['Target.disposeBrowserContext']);
/** The paused classes as sets (readers only — `pausedVerdict` is the rule): every `Input.*` is an `input` row
 *  (the deaf-page arm is `refused`), so the old prefix stays true by construction. Since the owner's ruling of
 *  2026-09-27 the page-mutation rows are in the set too (the census's PAUSED_RULE says 'refuse' for all three). */
const PAUSED_METHODS = new Set(CENSUS.rows().filter((r) => CENSUS.PAUSED_RULE[r.cls] === 'refuse' && r.fence === 'mediator' && r.domain !== 'Input').map((r) => r.domain + '.' + r.method));
/**
 * THE PAUSED FENCE IS A CENSUS, NOT A LIST (verify S2 r4). `{refuse, why, row}`: `why` names the class that refused
 * (`input` / `view` / `page-mutation` — the owner's ruling of 2026-09-27 retired the r4 switch: scripts and page edits
 * are refused like input), `unclassified` for a method the census does not list (a newer Chrome — FAIL CLOSED, and said by name;
 * judge() refuses it in BOTH driving states before it asks this — lane chrome-157), else null. A row whose `fence` is `anchor` (Page.bringToFront) is refused by
 * the live view's takeover anchor, never here (measured r2 + r3). A second argument (the retired `{fenceScripts}`) is
 * IGNORED — nothing can re-open the script door.
 */
function pausedVerdict(method) {
  const row = CENSUS.rowOf(method);
  if (!row) return { refuse: true, why: 'unclassified', row: null };
  if (row.fence === 'anchor') return { refuse: false, why: null, row };
  const rule = CENSUS.PAUSED_RULE[row.cls];
  if (rule === 'refuse') return { refuse: true, why: row.cls, row };
  return { refuse: false, why: null, row };
}
/** The sentence a refusal while the user drives carries — `browser_interrupted: <INT.interruptedText(…)>` (the CLI's
 *  refusal reader keys on the code's prefix; the takeover, the interruption and the way out are named). */
function pausedWords(method, pv) {
  if (pv && pv.why === 'unclassified') return INT.interruptedText(`${method} is not in VibeSpace's CDP census — censused on Chrome ${CENSUS.CENSUS_CHROMES.join(' + ')}, src/cdp-census.js; a row classing it lifts this`);
  return INT.interruptedText(method);
}
function isPausedMethod(method) { return pausedVerdict(method).refuse; }
const LIVE_FILL_CODE = 'login_fill_live';
const LIVE_FILL_REFUSED_DOMAINS = new Set(['Debugger', 'HeapProfiler', 'Profiler', 'Audits', 'Tracing']);
/** lane chrome-157 (vault-login round 32, 主开发 2026-11-15 item 2): the methods of a class the fence forwards unjudged (input / view /
 *  session / harmless) whose answer CAN carry what the fenced document controls — CLOSED on a fenced tab: a search's match counts
 *  are an oracle over the page's text (FindInPage), a frame begun headless can return its picture (HeadlessExperimental.beginFrame),
 *  a mirror streams the tab's picture elsewhere (Cast.startTabMirroring), DevTools opened on the tab reads all of it. */
const LIVE_FILL_CLOSED_METHODS = new Set(['FindInPage.findFirst', 'FindInPage.findNext', 'FindInPage.findPrev', 'HeadlessExperimental.beginFrame', 'Cast.startTabMirroring', 'Target.openDevTools']);
/** …and A FENCED TAB'S EVENTS PASS BY THIS LIST ALONE (it replaced a four-name drop list: console, exceptions, log, audits), each argued to carry nothing the fenced document controls (its text, DOM, a
 *  picture, its title, its address after the fill, a network body, its console): the load cycle's Chrome-named marks, ids and
 *  times; the TOP frame's navigation and its contexts (a navigation ends the fence — door 1 — and the next document is not the
 *  fenced one); context teardown (ids); the targets (every targetInfo rewritten to the address at the fill with no title). Every
 *  other event of a fenced tab is dropped and counted — network, DOM, storage, console, dialogs, a child frame's address or origin. */
const LIVE_FILL_EVENTS_ALLOWED = new Set(['Page.lifecycleEvent', 'Page.loadEventFired', 'Page.domContentEventFired', 'Page.frameStartedLoading', 'Page.frameStoppedLoading', 'Page.frameDetached', 'Page.frameResized',
  'Page.frameNavigated', 'Runtime.executionContextCreated', 'Runtime.executionContextDestroyed', 'Runtime.executionContextsCleared',
  'Target.targetCreated', 'Target.targetInfoChanged', 'Target.targetDestroyed', 'Target.attachedToTarget', 'Target.detachedFromTarget', 'Target.targetCrashed',
  'Inspector.detached', 'Inspector.targetCrashed', 'Inspector.targetReloadedAfterCrash']);
/** PURE: may this event of a FENCED tab (its target id = its top frame's id) reach the agent? The top-frame-only events judge their frame. */
function liveFillEventAllowed(ev, tabId = null) {
  const m = ev && typeof ev.method === 'string' ? ev.method : '';
  if (!LIVE_FILL_EVENTS_ALLOWED.has(m)) return false;
  const p = (ev && ev.params) || {};
  if (m === 'Page.frameNavigated') return Boolean(p.frame && !p.frame.parentId);
  if (m === 'Runtime.executionContextCreated') { const fid = p.context && p.context.auxData && p.context.auxData.frameId; return Boolean(tabId && fid && String(fid) === String(tabId)); }
  return true;
}

const LIVE_FILL_ALLOWED_CLASSES = new Set(['input', 'view', 'session', 'harmless']);
const POINTER_LOCATE_METHODS = Object.freeze(['Browser.getVersion', 'DOM.getBoxModel', 'DOM.resolveNode', 'DOM.getDocument', 'DOM.querySelector']);
const NAV_HANDSHAKE_METHODS = Object.freeze(['Browser.getVersion', 'Page.getFrameTree']);
const CLI_HANDSHAKE_METHODS = Object.freeze(['Browser.getVersion']);
/** Exact non-script `read` CDP methods exempted per allowed CLI verb while a vault secret stands filled (measured on agent-browser 0.38.2).
 *  `Runtime.evaluate` and `Runtime.callFunctionOn` are NEVER exempted wholesale — only built-in non-value locator/scroll/nav expressions pass `isAllowedVerbScript`. */
const LIVE_FILL_VERB_METHODS = Object.freeze({
  click: new Set(POINTER_LOCATE_METHODS),
  dblclick: new Set(POINTER_LOCATE_METHODS),
  hover: new Set(POINTER_LOCATE_METHODS),
  focus: new Set(POINTER_LOCATE_METHODS),
  fill: new Set(POINTER_LOCATE_METHODS),
  type: new Set(POINTER_LOCATE_METHODS),
  check: new Set(POINTER_LOCATE_METHODS),
  uncheck: new Set(POINTER_LOCATE_METHODS),
  select: new Set(POINTER_LOCATE_METHODS),
  scrollintoview: new Set(POINTER_LOCATE_METHODS),
  scroll: new Set(CLI_HANDSHAKE_METHODS),
  wait: new Set(CLI_HANDSHAKE_METHODS),
  press: new Set(CLI_HANDSHAKE_METHODS),
  keyboard: new Set(CLI_HANDSHAKE_METHODS),
  keydown: new Set(CLI_HANDSHAKE_METHODS),
  keyup: new Set(CLI_HANDSHAKE_METHODS),
  mouse: new Set(CLI_HANDSHAKE_METHODS),
  size: new Set(CLI_HANDSHAKE_METHODS),
  stop: new Set(CLI_HANDSHAKE_METHODS),
  close: new Set(CLI_HANDSHAKE_METHODS),
  open: new Set(NAV_HANDSHAKE_METHODS),
  goto: new Set(NAV_HANDSHAKE_METHODS),
  navigate: new Set(NAV_HANDSHAKE_METHODS),
  back: new Set(NAV_HANDSHAKE_METHODS),
  forward: new Set(NAV_HANDSHAKE_METHODS),
  reload: new Set(NAV_HANDSHAKE_METHODS),
  // lane chrome-157 (vault-login round 32, 主开发's ruling Q3): on a FENCED tab the `tab` acts (open a new tab, switch to another)
  // need nothing of the fenced document — no frame tree (its present address), no title, no location; `window` is not admitted
  tab: new Set(CLI_HANDSHAKE_METHODS),
});
const NAV_META_EXPRS = new Set(['location.href', 'document.title', '1', 'JSON.stringify([window.innerWidth,window.innerHeight])']);
const EVAL_SECRET_READ_RE = /\.\s*value\b|[A-Za-z0-9_$)\]]\s*\[|\b(?:FormData|cookie|localStorage|sessionStorage|indexedDB|innerHTML|outerHTML|textContent|innerText|fetch|XMLHttpRequest|sendBeacon|WebSocket|BroadcastChannel|eval|Function)\b|\bwindow\s*\.\s*name\b/;
const QS_HANDLE_EXPR_RE = /^document\.querySelector\((?:"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')\)$/;
const SCROLL_EXPR_RE = /^window\.scroll(?:By|To)\(\s*-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?\s*\)$/;
const LOCATOR_IIFE_HEAD_RE = /^\(\(\)\s*=>\s*\{\s*const el = document\.querySelector\((?:"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')\);\s*/;
const BLOCKER_AT_BODY_NORM = "const blockerAt = (doc, el, x, y) => { let d = doc, lx = x, ly = y; let hit = d.elementFromPoint(lx, ly); while (hit && (hit.tagName === 'IFRAME' || hit.tagName === 'FRAME') && hit.contentDocument && hit !== el) { const r = hit.getBoundingClientRect(); lx -= r.x + hit.clientLeft; ly -= r.y + hit.clientTop; d = hit.contentDocument; hit = d.elementFromPoint(lx, ly); } if (!hit || hit === el) return null; const up = (n) => n.parentNode || n.host || (n.getRootNode && n.getRootNode().host) || null; for (let n = hit; n; n = up(n)) { if (n === el) return null; } for (let n = el; n; n = up(n)) { if (n === hit) return null; } const hitLabel = hit.closest ? hit.closest('label') : null; if (hitLabel && (hitLabel.control === el || hitLabel.contains(el))) return null; const elLabel = el.closest ? el.closest('label') : null; if (elLabel && elLabel.contains(hit)) return null; let desc = hit.tagName.toLowerCase(); if (hit.id) desc += '#' + hit.id; else if (typeof hit.className === 'string' && hit.className.trim()) desc += '.' + hit.className.trim().split(/\\s+/).slice(0, 2).join('.'); if (!hit.id && hit.closest) { const anchored = hit.closest('[id]'); if (anchored && anchored !== hit) desc += ' inside ' + anchored.tagName.toLowerCase() + '#' + anchored.id; } return desc; };";
const LOCATOR_IIFE_TAIL_NORM = `if (!el) return null; const inView = (r) => r.width > 0 && r.height > 0 && r.bottom > 0 && r.right > 0 && r.top < (window.innerHeight || document.documentElement.clientHeight) && r.left < (window.innerWidth || document.documentElement.clientWidth); let rect = el.getBoundingClientRect(); if (!inView(rect)) { el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }); rect = el.getBoundingClientRect(); } const x = rect.x + rect.width / 2; const y = rect.y + rect.height / 2; ${BLOCKER_AT_BODY_NORM} return { x: x, y: y, blocker: blockerAt(document, el, x, y) }; })()`;
const BLOCKER_CALL_FN_NORM = `function(x, y) { let topDoc = this.ownerDocument || document; while (topDoc.defaultView && topDoc.defaultView.frameElement) { topDoc = topDoc.defaultView.frameElement.ownerDocument; } ${BLOCKER_AT_BODY_NORM} return blockerAt(topDoc, this, x, y); }`;
const CHECKED_CALL_FN_NORM = "function() { var el = this; var tag = el.tagName && el.tagName.toUpperCase(); if (tag === 'INPUT' && (el.type === 'checkbox' || el.type === 'radio')) { return el.checked; } var role = el.getAttribute && el.getAttribute('role'); var ariaCheckedRoles = ['checkbox','radio','switch','menuitemcheckbox','menuitemradio','option','treeitem']; if (role && ariaCheckedRoles.indexOf(role) !== -1) { return el.getAttribute('aria-checked') === 'true'; } var label = el; if (tag !== 'LABEL') { label = el.closest && el.closest('label'); } if (label && label.tagName && label.tagName.toUpperCase() === 'LABEL' && label.control) { var ctrl = label.control; if (ctrl.type === 'checkbox' || ctrl.type === 'radio') { return ctrl.checked; } } var input = el.querySelector && el.querySelector('input[type=\"checkbox\"], input[type=\"radio\"]'); if (input) return input.checked; return false; }";
const SELECT_CALL_FN_NORM = "function(vals) { const normalize = (value) => String(value ?? '') .replace(/[\\u200B\\u200C\\u200D\\u2060\\uFEFF]/g, '') .replace(/\\s+/g, ' ') .trim(); const options = Array.from(this.options); const wanted = new Set(); for (const value of vals) { let matches = options.filter((opt) => value === opt.value || value === opt.label.trim() || value === opt.textContent.trim() ); if (matches.length === 0) { const normalizedValue = normalize(value); matches = options.filter((opt) => normalize(opt.label) === normalizedValue ); if (matches.length > 1) { return { error: 'Multiple options matched ' + JSON.stringify(value) + ' after whitespace normalization' }; } } if (matches.length === 0) { const available = options.map(o => o.value + ' (\"' + normalize(o.label) + '\")').join(', '); return { error: 'No option matched ' + JSON.stringify(vals) + '. Available options: ' + available }; } for (const opt of matches) wanted.add(opt); } if (wanted.size === 0) { const available = options.map(o => o.value + ' (\"' + normalize(o.label) + '\")').join(', '); return { error: 'No option matched ' + JSON.stringify(vals) + '. Available options: ' + available }; } for (const opt of options) opt.selected = wanted.has(opt); this.dispatchEvent(new Event('change', { bubbles: true })); return { matched: wanted.size }; }";
const SCROLL_CALL_FNS_NORM = new Set([
  'function() { this.focus(); }',
  "function() { this.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }); }",
  'function() { if (this.scrollIntoViewIfNeeded) this.scrollIntoViewIfNeeded(); else this.scrollIntoView(); }',
]);
const normVerbJs = (s) => String(s || '').replace(/\/\/[^\r\n]*/g, '').replace(/\s+/g, ' ').trim();
const NAV_META_VERBS = new Set(['open', 'goto', 'navigate', 'back', 'forward', 'reload', 'size', 'wait']);   // lane chrome-157 (round 32, Q3): not `tab` / `window` — a fenced tab's title and location are its document's
const LOCATOR_VERBS = new Set(['click', 'dblclick', 'hover', 'focus', 'fill', 'type', 'check', 'uncheck', 'select', 'scrollintoview', 'wait']);
const CALL_FN_VERBS = new Set(['click', 'dblclick', 'hover', 'focus', 'fill', 'type', 'check', 'uncheck', 'select', 'scrollintoview']);
/** lane chrome-157 (vault-login round 32, 主开发's ruling Q3): AN ADMITTED VERB RETURNS NOTHING THE FENCED DOCUMENT CONTROLS. The
 *  navigation verbs (door 1) are admitted on a fenced tab with their handshake — the frame tree, the title, the location — and a
 *  page can copy what was typed into its title and its address. So on a FENCED tab those answers are the fill's, never the
 *  document's: the top frame's url and `location.href` are the address at the fill, `document.title` is empty, the child frames are
 *  left out (a page names its iframes). PURE: → the result to send, or null when the call is not one of these. */
function fencedReadResult(method, params, reply, urlAtFill) {   // `reply` = the browser's message; its body is looked at behind the method alone, so a large one opens for a method rewritten here and no other (src/cdp-large-reply.js)
  const at = String(urlAtFill || ''), body = () => (reply && reply.result && typeof reply.result === 'object' ? reply.result : {});
  if (method === 'Page.getFrameTree') {
    const result = body();
    if (!result.frameTree || !result.frameTree.frame) return null;
    const frame = { ...result.frameTree.frame, url: at };
    delete frame.urlFragment;
    return { ...result, frameTree: { frame } };
  }
  if (method === 'Runtime.evaluate' && params && typeof params.expression === 'string') {
    const expr = params.expression.trim(), result = body();
    if (!result.result || typeof result.result !== 'object') return null;
    if (expr === 'document.title') return { ...result, result: { ...result.result, type: 'string', value: '' } };
    if (expr === 'location.href') return { ...result, result: { ...result.result, type: 'string', value: at } };
  }
  return null;
}
function isAllowedVerbScript(verb, method, params) {
  if (!verb || !params || typeof params !== 'object') return false;
  if (method === 'Runtime.evaluate') {
    const expr = typeof params.expression === 'string' ? params.expression.trim() : '';
    const exprNoStr = expr.replace(/(?:"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/g, '""');
    if (!expr || expr.length > 4096 || EVAL_SECRET_READ_RE.test(exprNoStr)) return false;
    if (NAV_META_VERBS.has(verb) && NAV_META_EXPRS.has(expr)) return true;
    if (verb === 'scroll' && SCROLL_EXPR_RE.test(expr)) return true;
    if (LOCATOR_VERBS.has(verb) && !params.returnByValue && QS_HANDLE_EXPR_RE.test(expr)) return true;
    if (LOCATOR_VERBS.has(verb)) {
      const m = LOCATOR_IIFE_HEAD_RE.exec(expr);
      if (m && normVerbJs(expr.slice(m[0].length)) === LOCATOR_IIFE_TAIL_NORM) return true;
    }
    return false;
  }
  if (method === 'Runtime.callFunctionOn') {
    if (!CALL_FN_VERBS.has(verb)) return false;
    const fn = typeof params.functionDeclaration === 'string' ? params.functionDeclaration.trim() : '';
    if (!fn || fn.length > 4096) return false;
    const norm = normVerbJs(fn);
    if (SCROLL_CALL_FNS_NORM.has(norm)) return true;
    if (norm === BLOCKER_CALL_FN_NORM) return true;
    if ((verb === 'check' || verb === 'uncheck') && norm === CHECKED_CALL_FN_NORM) return true;
    if (verb === 'select' && norm === SELECT_CALL_FN_NORM) return true;
    return false;
  }
  return false;
}
/** lane vault-login-chrome r3+r4: THE LIVE-FILL CDP FENCE IS A CENSUS, NOT A DENY-LIST.
 *  Gates on `src/cdp-census.js` classes: refuses `read`, `page-mutation`, `refused`, and `unknown` (no row in `src/cdp-census.js`),
 *  plus the Debugger-class domains (`Debugger`, `HeapProfiler`, `Profiler`, `Audits`); allows `input`, `view`, `session`, and `harmless`
 *  outside those domains. When a specific allowed CLI verb is in flight (`allowVerb` = string verb name), exempts ONLY the exact
 *  methods named in `LIVE_FILL_VERB_METHODS[allowVerb]` (and built-in non-value locator expressions via `isAllowedVerbScript`,
 *  NEVER `Runtime.evaluate` or `Runtime.callFunctionOn` wholesale). */
function liveFillCdpVerdict(method, { allowVerb = null, params = null, holdReason = '' } = {}) {
  const m = String(method || '');
  if (m === 'Browser.getVersion') return { refuse: false, code: null, why: null, error: null };
  const row = CENSUS.rowOf(m);
  const msg = holdReason === 'unknown_typed'
    ? `${m} is refused because VibeSpace can no longer verify whether a filled login secret is still in this tab — reload or navigate this tab (a reload of an address too long to check keeps it held: go to another page), or open or switch to another tab (until this tab reloads or navigates, cross-origin requests from this page are blocked)`
    : holdReason === 'await_vault'
      ? `${m} is refused — open or switch to another tab: VibeSpace restarted while a filled login secret was in this tab, and it checks this tab again once the vault is unlocked`
    : holdReason === 'entry_gone'
      ? `${m} is refused because what was filled in this tab is no longer in the vault, so VibeSpace cannot check this tab again — open or switch to another tab (closing this tab ends it)`
    : holdReason === 'value_shown'
      ? `${m} is refused because the page put the filled login secret into its own address or title — navigate this tab to another page (a reload of this address keeps it refused), or open or switch to another tab (until this tab leaves this page, cross-origin credential requests from it are blocked)`
    : holdReason === 'too much text to check'
      ? `${m} is refused while a vault login fill is held in this tab (too much text to verify wipe) — reload or navigate this tab, or open or switch to another tab (until this tab reloads or navigates, cross-origin requests from this page are blocked)`
      : `${m} is refused while a vault login fill is in progress or unsubmitted in this tab — wait for the fill to finish and submit the form, reload or navigate this tab, or open or switch to another tab (until this tab submits, reloads, or navigates, cross-origin credential requests from this page are blocked)`;
  const refuse = (why) => ({
    refuse: true,
    code: LIVE_FILL_CODE,
    why,
    error: msg,
  });
  if (!row) return refuse('unclassified');
  if (LIVE_FILL_REFUSED_DOMAINS.has(row.domain)) return refuse(row.domain);
  if (row.cls === 'refused') return refuse('refused');
  if (LIVE_FILL_CLOSED_METHODS.has(m)) return refuse('closed');   // (lane chrome-157, round 32: an unjudged class's reader, closed)
  if (LIVE_FILL_ALLOWED_CLASSES.has(row.cls)) return { refuse: false, code: null, why: null, error: null };
  const verb = typeof allowVerb === 'string' && allowVerb ? allowVerb.trim() : '';
  if (verb) {
    const exact = LIVE_FILL_VERB_METHODS[verb];
    if (exact && exact.has(m)) return { refuse: false, code: null, why: null, error: null };
    if (isAllowedVerbScript(verb, m, params)) return { refuse: false, code: null, why: null, error: null };
  }
  return refuse(row.cls);
}
/**
 * lane chrome-157 (主开发's ruling, 2026-11-12): A METHOD WITH NO CENSUS ROW IS REFUSED BY NAME ON EVERY MEDIATED LEASE, IN BOTH
 * DRIVING STATES. judge() consulted the census only while the person drove, so the census's «never a hole» held only then: a
 * newer Chrome's methods (Chrome 157's three; a whole-browser act among a later Chrome's would be the same) reached the agent
 * while it drove, until somebody wrote their row. The words are the AGENT's (never i18n): the method, the browser's version,
 * that this VibeSpace does not know it yet, and what to do — there is no way round it; an update that classes it lifts it.
 * The scope road (judgeScope — an owner's cooperative lease) is untouched: it forwards every call by design.
 */
/**
 * THE WHOLE-PROFILE LAW (the owner's, 2026-11-13; lane chrome-157, measured with the real driver on Chrome 154 + 157): on a profile a
 * person shares with agents, an agent's lease never performs an act on the WHOLE profile. ONE verdict, the census's own list (rows
 * marked `law`), called by judge (the mediated road) AND judgeScope (the scope road) — never a second list, whatever the wire shape
 * (no session, a browser-target session, the lease's own page session — the verdict reads the method, never the session):
 *   · law 'whole-profile' (class refused): method_refused, the row's words saying what to do instead — the profile's acts AND the
 *     whole browser's (close / crash, a mock camera, the privacy signal, extensions, tethering) AND the two that carry a call past
 *     this verdict (Target.sendMessageToTarget, exposeDevToolsProtocol) — the .401 read: so the scope road keeps the whole law;
 *   · law 'whole-profile-own-context': answered only when the call names a browser context THIS lease created (scope.contexts);
 *   · law 'whole-profile-own-download' (Browser.cancelDownload): only a download this lease's own tab began (scope.downloads);
 *   · law 'whole-profile-window' (Browser.setDownloadBehavior): a context of the lease's own ⇒ forwarded as it is; another's ⇒
 *     refused; 'deny' ⇒ refused (it blocks every download of the person's); otherwise THE WINDOW decides (windowStep, below).
 */
/**
 * B-9584 (B), 主开发 r2311 (3)(4): A PROFILE HELD TO A PLACE OR «BLOCKED» — an agent never sets or clears a tab's position and never
 * gives the location permission, on either road. On a LISTED site's tab, a cleared position leaves the hold's grant with NO position
 * (this machine's real one; automation libraries send that clear in ordinary use); a «granted» in a browser context of the agent's
 * own is an allow beside the person's list (an unlisted site reads the place) and, while the hold is down, a site with no position at
 * all. Refused BY NAME (`place_held`); every other permission as before. `place` = the keeper's live answer (the profile's location
 * kind, or null), asked only for these calls — PURE but for that callback.
 */
const GEO_POSITION_METHODS = new Set(['Emulation.setGeolocationOverride', 'Emulation.clearGeolocationOverride', 'Page.setGeolocationOverride', 'Page.clearGeolocationOverride']);
function asksGeolocation(method, params) {
  if (GEO_POSITION_METHODS.has(method)) return true;
  const p = params && typeof params === 'object' ? params : {};
  if (method === 'Browser.setPermission') return !!p.permission && typeof p.permission === 'object' && String(p.permission.name) === 'geolocation';
  if (method === 'Browser.grantPermissions') return Array.isArray(p.permissions) && p.permissions.map(String).includes('geolocation');
  return false;
}
function placeVerdict(msg, place) {
  const method = msg && typeof msg.method === 'string' ? msg.method : '';
  if (!asksGeolocation(method, msg && msg.params)) return null;
  let held = null; try { held = typeof place === 'function' ? place() : place; } catch { held = null; }
  if (!held) return null;
  const sid = msg.sessionId == null ? null : String(msg.sessionId);
  const what = GEO_POSITION_METHODS.has(method) ? "would set or clear a tab's position" : 'would give a site the location';
  return { kind: 'refuse', why: 'place_held', reply: refusal(msg.id, 'place_held', `${method} ${what} — this profile's location is set by the person (${held === 'blocked' ? '«blocked»' : 'a place, given only to the sites on its list'}, in its Environment); an agent never changes it here`, sid) };
}
const LAW_OF = new Map(CENSUS.rows().filter((r) => r.law).map((r) => [r.domain + '.' + r.method, r]));
const LAW_HEAD = "on a profile a person shares with agents it would act on the WHOLE profile (lane chrome-157, the owner's law)";
function wholeProfileVerdict(msg, scope, { road = MEDIATED_MODE } = {}) {
  const method = msg && typeof msg.method === 'string' ? msg.method : '';
  const row = LAW_OF.get(method);
  if (!row) return null;
  const sid = msg.sessionId == null ? null : String(msg.sessionId);
  const refuse = (words) => ({ kind: 'refuse', why: 'whole-profile', reply: refusal(msg.id, 'method_refused', `${method} ${words}`, sid) });
  if (row.law === 'whole-profile') return refuse(row.why || 'acts on the whole profile a person shares with agents');
  const params = msg.params && typeof msg.params === 'object' ? msg.params : {};
  const c = params.browserContextId == null ? '' : String(params.browserContextId);
  const own = !!(c && scope && scope.contexts && scope.contexts.has(c));
  if (row.law === 'whole-profile-window') {
    if (c) return own ? null : refuse(`names a browser context this lease did not create — ${LAW_HEAD}; set the download folder with no context (VibeSpace lends you the profile's folder while your download is in flight) or for a browser context of your own`);
    if (params.behavior === 'deny') return refuse(`with behavior 'deny' would refuse every download of the person's WHOLE profile — ${LAW_HEAD}; to keep a page from downloading, do not click its download`);
    return null;
  }
  if (row.law === 'whole-profile-own-download') {
    const guid = params.guid == null ? '' : String(params.guid);
    if (guid && scope && scope.downloads && scope.downloads.has(guid)) return null;
    return refuse(`${guid ? 'names a download no tab of this lease began' : 'names no download'} — ${LAW_HEAD}; the person's downloads and another conversation's are theirs: cancel only a download your own tab began`);
  }
  if (own) return null;
  // the closure list S8 (d): the recipe names the door that exists — the `permission` verb for a site's permission, site-reset for one site's cookies
  const door = method === 'Storage.clearCookies' ? 'clear ONE site with `vibespace-browser site-reset --host <host>` (on a shared profile it asks the person), or ask the person' : 'set ONE site\'s permission with `vibespace-browser permission <kind> allow|deny [origin]` (the agent manual says what it does), or ask the person';
  return refuse(`${c ? 'names a browser context this lease did not create' : 'names no browser context'} — on a profile a person shares with agents it would change the WHOLE profile (lane chrome-157, the owner's law); it is answered for a browser context this lease made itself (Target.createBrowserContext) — for the person's own profile, ${door}`);
}

/**
 * THE WINDOW (the .401 read, 主开发 2026-11-13 — W1–W6; the closure list S1–S8; measured on Chrome 154 + 157 with the real driver
 * agent-browser 0.38.2). Browser.setDownloadBehavior, sent with no session OR on a page session (the real driver's `download` sends
 * {behavior:'allowAndName', downloadPath, eventsEnabled:true} on its page session and clicks 1–3 ms later), moves the WHOLE
 * profile's download folder; a {behavior:'default'} from any connection or on that session puts it back; a download's folder is
 * FIXED when it begins (a put-back right after the begin left that download completing in the agent's folder); the driver gives up
 * at 30 s (its own timeout — measured: a first byte at 1 s / 10 s begins 1.0 s / 10.0 s after the set, at 30 s it never does).
 * The profile's folder is an agent's only while ITS download needs it. ONE small state per PROFILE and this PURE transition; the
 * mediator only executes its effects. Pinned by a GENERATED table (scripts/download-window-cells.mjs; test-cdp-census ⑫,
 * test-browser-mediation ⑥e).
 *   state: null — no window
 *          · {phase:'open', owner, n, began:[guid…], bound, deadline, pending} — lent to `owner`; began empty = armed: the deadline is
 *            fixed at the opening set (a re-set never moves it); in flight: the deadline is the last begin + the bound (the ceiling —
 *            the folder is fixed at the begin, so the put-back then harms no download); `pending` = a set came after the last begin
 *            (one more expectation, once)
 *          · {phase:'closing', owner, n, ordered, then} — the put-back on its way (`ordered`: on the owner's own setting channel)
 *          · {phase:'lapsed', owner, n, unseen?} — the bound passed with no download begun; ends at the owner's next set, its end, a
 *            repoint. `unseen` (row B-54e3): the owner's connection was not being read as the bound passed ({kind:'bound', unread})
 *   act:   {kind:'set', by, behavior, now, paused, boundMs} · {kind:'begin', own, guid, now} (own = a frame of the window's lease) ·
 *          {kind:'end', guid} · {kind:'bound', now} · {kind:'takeover'} · {kind:'leaseEnd', key} · {kind:'connGone', key} (the
 *          SETTING connection — the window lives with it) · {kind:'putBackDone', n} · {kind:'putBackLost', n} (the ordered put-back's
 *          answer did not come in its bound — F1: closing always ends) · {kind:'repoint'} · {kind:'hubStop'} ·
 *          {kind:'adopt'} (a hub start)
 *   →      {state, forward, refuse:{code, words}|null, putBack: why|null, admit: guid|null, told: why|null, toldTo}
 *          (`toldTo: 'actor'` = told to the lease whose tab began the download — another's window's lease is not the one told)
 *          (`told`: the lease is TOLD — a free notice at its next turn: the bound passed, the ceiling, a takeover, its setting
 *          connection closed, or a download of its tab began while no folder of its was lent — it went to the profile's own place)
 */
const WINDOW_BOUND_MS = 30000;   // the real driver's own download timeout (measured 30.0 s on 154 and 157)
const WINDOW_PUTBACK_TRIES = 3;   // B-0645 (2): the hub's OWN put-back, unanswered, is sent again — this many times in all
const WINDOW_BUSY_TEXT = "another conversation's download is in progress in this profile — try again in a moment (lane chrome-157: one download window per profile)";
const WINDOW_CLOSING_TEXT = "this profile's download folder is being put back — try again in a moment";
const NO_WINDOW_TOLD = 'a download your tab began while no download folder of yours was lent';
// the re-run's F4 / F5: a sentence about where a file went is said only where the hub KNOWS it — another conversation's lent folder
// (its window is open), a place it cannot name (a put-back still on its way), a browser context of the lease's own
const OTHER_WINDOW_TOLD = "a download your tab began while another conversation's download folder was lent";
const PLACE_UNKNOWN_TOLD = 'a download your tab began while this profile\'s download folder was being put back';
const OWN_CONTEXT_TOLD = 'a download your tab began in a browser context of your own';
// row B-54e3: the connection of the window's owner rested (its client did not read) as the bound passed: the browser's word of a download
// was not read, so nothing is said of one; a begin read afterwards has a place the hub cannot name
const UNSEEN_WHY = 'its connection to the browser was not being read, so how its download stood could not be seen';
const UNSEEN_BEGIN_TOLD = 'a download your tab began while your connection to the browser was not being read';
function windowStep(state, act) {
  const st = state || null;
  const out = { state: st, forward: false, refuse: null, putBack: null, admit: null, told: null };
  const a = act || {};
  const OPEN = !!(st && st.phase === 'open');
  const secs = (ms) => `${Math.round((Number(ms) || WINDOW_BOUND_MS) / 100) / 10} s`;
  const close = (why, { ordered = false, then = null, told = null } = {}) => ({ ...out, state: { phase: 'closing', owner: st.owner, n: st.n, ordered: !!ordered, then }, putBack: why, told });
  const after = () => (st.then ? { phase: 'lapsed', owner: st.owner, n: st.n, ...(st.then === 'unseen' ? { unseen: true } : {}) } : null);   // what a put-back leaves
  switch (a.kind) {
    case 'set': {
      if (a.behavior === 'default') {
        if (!st || st.phase === 'lapsed') return { ...out, state: null, forward: true };
        if (st.owner === a.by) return { ...out, state: null, forward: true };
        return { ...out, refuse: { code: 'method_refused', words: WINDOW_BUSY_TEXT } };
      }
      if (a.paused) return { ...out, refuse: { code: 'browser_interrupted', words: 'interrupted' } };
      const bound = Number(a.boundMs) > 0 ? Number(a.boundMs) : WINDOW_BOUND_MS;
      const now = Number(a.now) || 0;
      const n = (st && st.n || 0) + 1;
      const open = () => ({ ...out, state: { phase: 'open', owner: a.by, n, began: [], bound, deadline: now + bound, pending: false }, forward: true });
      if (!st || st.phase === 'lapsed') return open();
      if (st.owner !== a.by) return { ...out, refuse: { code: 'method_refused', words: WINDOW_BUSY_TEXT } };
      if (st.phase === 'closing') return st.ordered ? open() : { ...out, refuse: { code: 'method_refused', words: WINDOW_CLOSING_TEXT } };
      if (!st.began.length || st.pending) return { ...out, forward: true };   // S2 (c): a re-set never moves the deadline
      return { ...out, state: { ...st, pending: true, deadline: Math.max(Number(st.deadline) || 0, now + (Number(st.bound) || bound)) }, forward: true };   // one more expectation, once
    }
    case 'begin': {
      if (!a.own || !a.guid) return out;
      if (a.ownContext) return { ...out, told: OWN_CONTEXT_TOLD, toldTo: 'actor' };   // F5: its own context's folder, never the person's profile's — the window is not about it
      if (st && a.by && st.owner !== a.by) return { ...out, told: st.phase === 'open' ? OTHER_WINDOW_TOLD : st.phase === 'closing' ? PLACE_UNKNOWN_TOLD : NO_WINDOW_TOLD, toldTo: 'actor' };   // F4: ANOTHER conversation's own download — told the true thing
      if (OPEN) return st.began.includes(a.guid) ? out : { ...out, state: { ...st, began: [...st.began, a.guid], deadline: (Number(a.now) || 0) + (Number(st.bound) || WINDOW_BOUND_MS), pending: false }, admit: a.guid };
      return { ...out, told: st && st.phase === 'closing' ? PLACE_UNKNOWN_TOLD : st && st.unseen ? UNSEEN_BEGIN_TOLD : NO_WINDOW_TOLD, toldTo: 'actor' };   // S2 (b) + S4: ONE rule — never canceled; F5: the place said only where it is known
    }
    case 'end': {
      if (!OPEN || !st.began.includes(a.guid)) return out;
      const left = st.began.filter((g) => g !== a.guid);
      if (left.length) return { ...out, state: { ...st, began: left } };
      if (st.pending) return { ...out, state: { ...st, began: [], pending: false } };   // the set after its begin waits for its own download (to the deadline)
      return close('its download ended', { ordered: !!a.ordered });
    }
    case 'bound':
      if (!OPEN || Number(a.now) < Number(st.deadline)) return out;
      if (a.unread) return close(UNSEEN_WHY, { ordered: !!a.ordered, then: 'unseen', told: UNSEEN_WHY });   // row B-54e3
      if (!st.began.length) { const why = `no download of its tab began within ${secs(st.bound)} of its set`; return close(why, { ordered: !!a.ordered, then: 'lapsed', told: why }); }
      { const why = `its download ran past ${secs(st.bound)} — the file still lands in its own folder (fixed when it began)`; return close(why, { ordered: !!a.ordered, told: why }); }   // S1: the ceiling
    case 'takeover':
      if (OPEN) return close('the person took over', { ordered: !!a.ordered, told: 'the person took over' });
      if (st && st.phase === 'lapsed') return { ...out, state: null };
      return out;
    case 'putBackLost':   // F1: the ordered put-back's answer did not come within its bound — the hub puts it back on a connection of its own
      if (st && st.phase === 'closing' && st.n === a.n && a.own) {   // B-0645 (2): the hub's OWN put-back unanswered — sent again, a bounded number of times
        const tries = Number(st.tries) || 1;
        if (tries < WINDOW_PUTBACK_TRIES) return { ...out, state: { ...st, ordered: false, tries: tries + 1 }, putBack: `its put-back was not answered — sent again (${tries + 1} of ${WINDOW_PUTBACK_TRIES})` };
        return { ...out, state: after(), lost: true };   // given up: the journal says so; the window ends as one unanswered put-back always ended it
      }
      if (st && st.phase === 'closing' && st.ordered && st.n === a.n && !a.own) return { ...out, state: { ...st, ordered: false }, putBack: 'its put-back was not answered' };
      return out;
    case 'leaseEnd':
      if (st && st.phase === 'closing' && st.ordered && st.owner === a.key) return { ...out, state: { ...st, ordered: false }, putBack: 'the lease ended before its put-back was answered' };   // F1
      if (OPEN && st.owner === a.key) return close('the lease ended');
      if (st && st.owner === a.key && st.phase === 'lapsed') return { ...out, state: null };
      return out;
    case 'connGone':
      if (st && st.phase === 'closing' && st.ordered && st.owner === a.key) return { ...out, state: { ...st, ordered: false }, putBack: 'its connection ended before the put-back was answered' };   // F1: the answer can no longer come on it
      if (OPEN && st.owner === a.key) return close('its connection ended', { told: 'its connection ended' });   // S1: the window lives with the connection that set it
      return out;
    case 'putBackDone':   // B-0645 (1): `via` = which put-back answered — the hub's own always ends it; the ORDERED one only while it is still the one
      // out (after putBackLost the hub's own is on its way: a late ordered answer must not end the window under it — a new set would
      // be admitted and the hub's put-back land on it)
      if (st && st.phase === 'closing' && st.n === a.n && (a.via !== 'ordered' || st.ordered)) return { ...out, state: after() };
      return out;
    case 'repoint':
      return { ...out, state: null };
    case 'hubStop':
      return { ...out, state: null, putBack: OPEN ? 'the hub stopped' : null };
    case 'adopt':
      return st ? out : { ...out, putBack: 'a hub start adopted the profile' };   // a window standing at boot puts itself back by its own doors
    default:
      return out;
  }
}
/** row B-54e3 (主开发 r15625 (b)): A CLIENT THAT TOOK NOTHING for the whole bound while bytes waited for it lost its connection to the
 *  browser. The journal's half and the agent's: numbers and the profile's label alone, never a byte of what waited. `own`: the hub knows
 *  whose connection it was (its proxy); false = one that was dialed past the proxy, so every conversation on that road is told. */
const SLOW_CLIENT_TOLD = 'its client read nothing';
const heldWords = (n) => `${(Math.max(0, Number(n) || 0) / 1e6).toFixed(1)} MB`;
const quietWords = (ms) => { const n = Math.max(0, Number(ms) || 0); return n >= 120000 ? `${Math.round(n / 60000)} minutes` : `${Math.round(n / 1000)} seconds`; };
const slowClientJournal = ({ quietMs, held } = {}) => `a client's connection was ended: it had taken nothing from the hub for ${quietWords(quietMs)} while ${heldWords(held)} waited for it (the browser and its other clients go on; its next command connects again)`;
function slowClientText({ quietMs, held, label = null, own = true } = {}) {
  const lab = label ? Array.from(String(label)).slice(0, 80).join('') : '', where = lab ? `the "${lab}" browser` : 'this browser';
  return `${own ? `Your connection to ${where} was ended: the program on it` : `A connection to ${where} was ended: the program that opened it`} had taken nothing from VibeSpace for ${quietWords(quietMs)} while ${heldWords(held)} of the browser's answers and events waited for it. The browser itself was not touched. ${own ? '' : 'If it was yours: '}${own ? 'Your' : 'your'} next command connects again; what had waited is gone, so ask again for what you still need, and let a script of yours read its connection while it waits.`;
}

/** AN EVENT READ LATE (row B-54e3): its connection rested while a login stood filled in its tab, and the fill may be gone by the time it
 *  is read. Of an event the fence's list lets through, what names the tab's address names its site alone and its title nothing: the
 *  hub can no longer ask whether that address showed the typed value. */
const siteAlone = (url) => { try { const o = new URL(String(url)).origin; return o === 'null' ? '' : o; } catch { return ''; } };
function lateEvent(ev) {
  const p = (ev && ev.params) || {}, fr = ev && ev.method === 'Page.frameNavigated' ? p.frame : null, info = p.targetInfo;
  if (fr && !fr.parentId) {
    const frame = { ...fr, url: siteAlone(fr.url) }; delete frame.urlFragment;
    if (frame.unreachableUrl) frame.unreachableUrl = siteAlone(fr.unreachableUrl);
    return { ...ev, params: { ...p, frame } };
  }
  return info && typeof info === 'object' ? { ...ev, params: { ...p, targetInfo: { ...info, title: '', url: siteAlone(info.url) } } } : ev;
}

/** The words the lease is told (a free notice at its next turn) — one sentence per reason. */
function windowToldText(why, { label = null } = {}) {
  const lab = label ? Array.from(String(label)).slice(0, 80).join('') : '';   // (the keeper hands the store's cleanLabel; never a split pair here)
  const where = lab ? `the "${lab}" browser` : 'this browser';
  // (never the download's own file name: a site chose it — this sentence reaches the agent as a system note)
  if (why === NO_WINDOW_TOLD) return `A download your tab began in ${where} went to the profile's own download place — the person's Downloads folder — because no download folder of yours was lent at that moment. Set the folder and click in one step: \`vibespace-browser download <selector> <path>\`.`;
  if (/no download of its tab began/.test(String(why))) return `Your download folder in ${where} was put back to the person's own: ${String(why).replace('its tab', 'your tab').replace('its set', 'your set')}. A download your tab begins now goes to the person's Downloads folder — run \`vibespace-browser download <selector> <path>\` again.`;
  if (/ran past/.test(String(why))) return `Your download folder in ${where} was put back to the person's own while your download was still running (it ${String(why).replace(/^its download /, '').replace('its own folder', 'your folder')}). Set it again before your next download.`;
  if (why === 'the person took over') return `The person took over ${where}, and your download folder there was put back to the person's own — set it again before your next download (\`vibespace-browser download <selector> <path>\` does it in one step).`;
  if (why === 'its connection ended') return `Your browser connection to ${where} ended, so your download folder there was put back to the person's own — set it again before your next download.`;
  if (why === OTHER_WINDOW_TOLD) return `A download your tab began in ${where} went to ANOTHER conversation's download folder — its download was in progress, so the profile's folder was lent to it. Run your download again in a moment (\`vibespace-browser download <selector> <path>\`).`;
  if (why === PLACE_UNKNOWN_TOLD) return `A download your tab began in ${where} started while the profile's download folder was being put back — VibeSpace cannot tell you where it went. Run \`vibespace-browser download <selector> <path>\` again.`;
  if (why === UNSEEN_WHY) return `Your download folder in ${where} was put back to the person's own: your connection to the browser was not being read, so VibeSpace could not see how your download stood. If a file of yours is missing, run \`vibespace-browser download <selector> <path>\` again.`;
  if (why === UNSEEN_BEGIN_TOLD) return `A download your tab began in ${where} was seen only once your connection to the browser was read again, and your download folder had been put back meanwhile — VibeSpace cannot tell you where it went. Run \`vibespace-browser download <selector> <path>\` again.`;
  if (why === OWN_CONTEXT_TOLD) return `A download your tab began in ${where} went where your own browser context saves downloads — VibeSpace lends folders only in the person's profile.`;
  return `Your download folder in ${where} was put back to the person's own.`;   // F7: an unknown reason is never echoed (a later reason could carry a site's string)
}
const FRAMES_MAX = 4096;
/** Is `frameId` one of this lease's own (a tab it holds, or a frame seen under one of its sessions)? */
function isLeaseFrame(scope, frameId) { const f = frameId == null ? '' : String(frameId); return !!(f && scope && ((scope.targets && scope.targets.has(f)) || (scope.frames && scope.frames.has(f)))); }
const UNCLASSIFIED_CODE = 'method_unclassified';
/**
 * lane chrome-157 r2 (主开发's round 2, MUST): A METHOD NAME IS JUDGED FOR SHAPE BEFORE ANYTHING OF IT IS REMEMBERED OR SAID.
 * Every census row and every censused Chrome's fixture (153–157: 685 methods) is `Domain.method` in letters — the longest
 * 58 characters (BluetoothEmulation.simulateCharacteristicOperationResponse); a custom kernel's VibeSpace.* the same. A name
 * of any other shape (a newline, a space, 10 MB) is no CDP method: refused `bad_message`, its words echo only a short
 * JSON-escaped head, and the mediator keeps and journals NOTHING of it (a count). Asked only on the no-row branch, so no
 * classified verdict can move. Only a SHAPED name reaches the bounded lists and the journal (src/server/cdp-mediator.js).
 */
const METHOD_NAME_MAX = 100;
const METHOD_NAME_SHAPE = /^[A-Za-z][A-Za-z0-9]*\.[A-Za-z][A-Za-z0-9]*$/;
function methodShaped(method) { return typeof method === 'string' && method.length <= METHOD_NAME_MAX && METHOD_NAME_SHAPE.test(method); }
/** The browser's own name of itself, made safe to print: printable ASCII only, at most 80 characters (null if none). */
function browserLabel(browser) { const b = browser == null ? '' : String(browser).replace(/[^\x20-\x7e]/g, '?').slice(0, 80).trim(); return b || null; }
function unclassifiedWords(method, browser = null) {
  const b = browserLabel(browser);
  return `${method} is not a method this VibeSpace knows yet — ${b ? `the browser is ${b}` : 'the browser\'s version is not known on this connection yet'} and VibeSpace's CDP census (src/cdp-census.js) has no row for it, so it is refused on this lease whoever drives; there is no way round it: a VibeSpace update that classes the method lifts this (censused on Chrome ${CENSUS.CENSUS_CHROMES.join(' + ')})`;
}
/** The words for a name that is not a CDP method's shape — never the name itself, only a short escaped head of it. */
function malformedWords(method) {
  const m = String(method);
  return `a method name ${JSON.stringify(m.slice(0, 40))}${m.length > 40 ? `… (${m.length} characters)` : ''} is not the shape of a CDP method (Domain.method, letters and digits, at most ${METHOD_NAME_MAX} characters) — refused; nothing of it is kept`;
}
/**
 * THE TAKEOVER INTERRUPTS (the owner's ruling, 2026-09-27): which calls STILL WAITING on the browser at the takeover
 * instant the mediator answers NOW with `browser_interrupted` (`abort`: every pending call whose method is refused
 * while the user drives — the same census rule a new call meets; a read / session / harmless call in flight is left
 * to finish, the live view's own stream rides those), and on which CDP sessions it asks Chrome to stop the script
 * RUNNING there (`terminate`: the sessions of the aborted script calls — Runtime.evaluate / callFunctionOn /
 * runScript; `null` = the page endpoint's own target). Measured on Chrome 153.0.8010.47: a running 5 s busy loop
 * stops within ~2 ms of `Runtime.terminateExecution` (its evaluate answers -32603, the page answers the next probe at
 * once, the loop's last statement never runs); sent with nothing running it changes nothing (the page's own timer
 * 400 ms later still ran); a script AWAITING a timer is not running — its continuation still runs (cannot be recalled).
 * `pending` = [{id, method, sessionId}] (one connection's); `pageConn` = a page endpoint (its messages carry no sessionId).
 */
function interruptPlan(pending, { pageConn = false } = {}) {
  const abort = []; const terminate = [];
  const seen = new Set();
  for (const p of Array.isArray(pending) ? pending : []) {
    if (!p || p.aborted || p.id === undefined || p.id === null) continue;
    const method = String(p.method || '');
    if (!pausedVerdict(method).refuse) continue;
    const sid = p.sessionId == null || p.sessionId === '' ? null : String(p.sessionId);
    abort.push({ id: p.id, method, sessionId: sid });
    if (INT.SCRIPT_METHODS.includes(method) && (sid || pageConn)) { const k = sid || '(page)'; if (!seen.has(k)) { seen.add(k); terminate.push(sid); } }
  }
  return { abort, terminate };
}

/**
 * THE USER'S OWN INPUT PASSES THE PAUSED FENCE — ON A CREDIT (lane S2, naive study 2 T4: a takeover of a MEDIATED
 * browser typed nothing and said nothing). A mediated lease's live view streams from the SESSION's own daemon over
 * its scoped url, so the stream server's `Input.*` calls for the USER'S takeover arrive on the very connection the
 * fence judges — and were refused `browser_paused` because the user drives. Measured on agent-browser 0.38.1: one
 * viewer record = exactly one `Input.*` call (6 of 6 kinds), and the stream server reports nothing back. So the live
 * view's bridge mints ONE credit per record it forwards, BEFORE it forwards; the next `Input.*` on that grant spends
 * the oldest live credit and is admitted (the paused fence stays for every `Input.*` without one — an agent driving
 * the url directly while the user drives is still refused); a credit unspent after `INPUT_CREDIT_MS` expires (the
 * stream server never dispatched it — "not delivered"). Credits are FIFO; nothing else is admitted by one.
 */
const INPUT_CREDIT_MS = 1200;
const isInputMethod = (method) => String(method || '').startsWith('Input.');
/**
 * A CREDIT IS BOUND TO THE RECORD'S OWN CDP CALL (lane S2 verify, 2026-09-26 — the credit was a per-grant COUNT: the
 * agent's own commands ride the same daemon connection as the stream server's dispatches, so a concurrent
 * `agent-browser click` / `Input.insertText` / a second socket of the lease spent the user's credit — the agent's
 * input landed during the takeover, the user's own key was refused browser_paused, and the receipt said "delivered").
 * Measured on 0.38.1 (scripts/measure-input-receipts.mjs): the stream server hands CDP the record's fields VERBATIM
 * (`eventType` → `params.type`; a mouse record's x/y/button/clickCount/modifiers[/deltaX/deltaY]; a key record's
 * key/code/text/windowsVirtualKeyCode/modifiers; a touch record's touchPoints), one call per record, in order, under a
 * 61-record burst too. So `creditExpectation(record)` names the call the record BECOMES and only an `Input.*` that
 * matches it (method + every field the record carried) spends that credit — anything else is judged as if no credit
 * existed (refused while the user drives; it burns nothing). The agent can pass the fence only by issuing the exact
 * event the user just made, which is the user's own act.
 */
const CREDIT_METHODS = Object.freeze({ input_mouse: 'Input.dispatchMouseEvent', input_keyboard: 'Input.dispatchKeyEvent', input_touch: 'Input.dispatchTouchEvent' });
const CREDIT_FIELDS = Object.freeze({ input_mouse: ['x', 'y', 'button', 'clickCount', 'modifiers', 'deltaX', 'deltaY'], input_keyboard: ['key', 'code', 'text', 'windowsVirtualKeyCode', 'modifiers'], input_touch: ['modifiers'] });
/**
 * …AND TO THE TAB THE USER IS LOOKING AT (verify r2, 2026-09-26 — the r1 binding named the call's method + params but
 * not its TARGET: measured on 0.38.1, every dispatch rides a page `sessionId`, so an agent's OWN CDP socket, attached
 * to ITS tab B, could flood the exact Enter the user was about to press on tab A — the first arrival spent the credit,
 * a TRUSTED Enter landed on B, the user's own Enter was refused browser_paused, and the receipt said delivered). The
 * stream server's `tabs` record names the active tab's CDP `targetId` (0.38.1), so the bridge binds the credit to it:
 * `creditExpectation(record, {targetId})`, and `creditSessionOk` admits only an `Input.*` on a PAGE session the lease
 * was HANDED (`scope.sessions`: sessionId → targetId) whose target IS that tab. No session, an unknown session, the
 * browser session, another tab: no credit — judged as if none existed, burning nothing. A credit with no targetId
 * (a stream server whose `tabs` carry none) accepts any handed page session. What remains is the user's own tab and
 * the user's own act: an agent session on tab A mirroring the user's Enter lands ONE Enter on A either way.
 */
/** The CDP call a viewer input record becomes: `{method, params, targetId}` (only the fields the record carries; the
 *  tab the user is looking at, or null when the stream did not name it), or null. */
function creditExpectation(record, { targetId = null } = {}) {
  if (!record || typeof record !== 'object') return null;
  const method = CREDIT_METHODS[record.type]; const eventType = String(record.eventType || '');
  if (!method || !eventType) return null;
  const params = { type: eventType };
  for (const k of CREDIT_FIELDS[record.type]) if (record[k] !== undefined && record[k] !== null) params[k] = typeof record[k] === 'number' ? record[k] : String(record[k]);
  if (record.type === 'input_touch') params.touchPoints = Array.isArray(record.touchPoints) ? record.touchPoints.map((p) => ({ x: Number(p && p.x), y: Number(p && p.y) })) : [];
  return { method, params, targetId: targetId == null || targetId === '' ? null : String(targetId) };
}
/** May a call on CDP session `sid` — which the lease's scope maps to `target` (a targetId; null = the browser session;
 *  undefined = never handed to this lease) — spend a credit with this expectation? A page session of the lease, on
 *  the credit's tab (any handed page session when the credit names none). */
function creditSessionOk(expect, sid, target) {
  if (!expect || !sid || typeof sid !== 'string') return false;
  if (target === undefined || target === null || target === '') return false;
  return expect.targetId == null || String(target) === expect.targetId;
}
const sameValue = (a, b) => ((typeof a === 'number' || typeof b === 'number') ? Number(a) === Number(b) : String(a) === String(b));
/** Does THIS CDP message match the credit's expectation? (method + every expected field; extra params are the stream server's defaults) */
function creditMatches(expect, msg) {
  if (!expect || !msg || typeof msg !== 'object' || String(msg.method || '') !== expect.method) return false;
  const p = msg.params && typeof msg.params === 'object' ? msg.params : {};
  for (const [k, v] of Object.entries(expect.params)) {
    if (k === 'touchPoints') { const tp = Array.isArray(p.touchPoints) ? p.touchPoints : []; if (tp.length !== v.length || v.some((q, i) => !tp[i] || Number(tp[i].x) !== q.x || Number(tp[i].y) !== q.y)) return false; continue; }
    if (p[k] === undefined || p[k] === null || !sameValue(p[k], v)) return false;
  }
  return true;
}
/** Take the credit THIS `Input.*` spends — the first live one whose expectation it matches AND whose tab its session
 *  is on (`sessionTarget(sid)` = the scope's sessionId → targetId read; FAIL CLOSED: no resolver, no session, an
 *  unknown one = no credit); expired ones leave wherever they sit (returned so their waiter is told).
 *  VERIFY r3: `otherTab` = the live credits this call MATCHED but could not spend because its session is on another
 *  tab — returned so the mediator can MARK them (never burn them: a hostile mirror on its own tab must not cost the
 *  user their key); an unspent marked credit expires with an honest `other_tab` receipt instead of `not_dispatched`. */
function takeCredit(credits, now, { ttlMs = INPUT_CREDIT_MS, msg = null, sessionTarget = null } = {}) {
  const expired = [];
  const q = Array.isArray(credits) ? credits : [];
  for (let i = q.length - 1; i >= 0; i--) if (now - (Number(q[i].at) || 0) > ttlMs) expired.unshift(q.splice(i, 1)[0]);
  const sid = msg && msg.sessionId != null ? String(msg.sessionId) : null;
  let target;
  try { target = sid && typeof sessionTarget === 'function' ? sessionTarget(sid) : undefined; } catch { target = undefined; }
  const i = msg ? q.findIndex((c) => c && creditMatches(c.expect, msg) && creditSessionOk(c.expect, sid, target)) : -1;
  const otherTab = msg && i < 0 ? q.filter((c) => c && creditMatches(c.expect, msg) && !creditSessionOk(c.expect, sid, target)) : [];
  return { credit: i >= 0 ? q.splice(i, 1)[0] : null, expired, otherTab };
}
/** The receipt a spent credit answers, from the browser's own reply to the `Input.*` call. */
function creditReceipt(reply) {
  if (!reply || typeof reply !== 'object') return { ok: false, code: 'no_reply', error: 'the browser did not answer' };
  if (reply.error) return { ok: false, code: 'browser_refused', error: String(reply.error.message || 'the browser refused it') };
  return { ok: true, code: null, error: null };
}
/** VERIFY r3: the receipt of a credit that EXPIRED — honest about what was seen: `spent` (the call went to the browser,
 *  which has not answered — measured: a mouse dispatch on a HIDDEN tab never answers), `otherTab` (an `Input.*` matching
 *  the record arrived on another tab of the lease and was refused there), else nothing matching ever came. */
function creditExpiryReceipt(c) {
  if (c && c.spent) return { ok: false, code: 'no_reply', error: 'the browser has not answered it (a hidden tab answers no mouse input)' };
  if (c && c.otherTab) return { ok: false, code: 'other_tab', error: 'it arrived on another tab than the one you are looking at and was refused there' };
  return { ok: false, code: 'not_dispatched', error: 'the browser was never asked to act on it' };
}

/** The CDP error a refusal becomes: JSON-RPC's server-error code, the
 *  message PREFIXED with the typed code (agent-browser prints the message;
 *  the CLI's refusal reader keys on the prefix). */
const CDP_REFUSAL_CODE = -32000;
function refusal(id, code, error, sessionId = null) {
  const out = { id: id == null ? null : id, error: { code: CDP_REFUSAL_CODE, message: `${code}: ${error}` } };
  if (sessionId) out.sessionId = sessionId;
  return out;
}
/** Read the typed code back off a refusal (the CLI / the suite). */
function refusalCodeOf(reply) {
  const m = /^([a-z_]+): /.exec(String(reply && reply.error && reply.error.message || ''));
  return reply && reply.error && reply.error.code === CDP_REFUSAL_CODE && m ? m[1] : null;
}

/**
 * Judge ONE client→browser message. Returns
 *   {kind:'forward', pending:{method, params, sessionId}}  — send upstream, remember by id (`rewrite` = the params to send
 *                                                             instead of the client's: a create into a window of its own)
 *   {kind:'refuse', reply}                                  — answer the client, send nothing
 *   {kind:'drop', why}                                      — not a CDP call (no id): say nothing
 * `paused` is the live input side (true = the user drives). A refusal carries `why`
 * (the census class, or 'unclassified'). The retired `fenceScripts` option is ignored.
 */
function judge(msg, scope, { paused = false, browser = null, place = null } = {}) {
  if (!msg || typeof msg !== 'object' || Array.isArray(msg)) return { kind: 'drop', why: 'not an object' };
  const id = msg.id;
  const method = typeof msg.method === 'string' ? msg.method : '';
  const params = msg.params && typeof msg.params === 'object' ? msg.params : {};
  const sid = msg.sessionId == null ? null : String(msg.sessionId);
  if (!method) return id == null ? { kind: 'drop', why: 'no method' } : { kind: 'refuse', reply: refusal(id, 'bad_message', 'a CDP call names a method', sid) };
  if (id == null) return { kind: 'drop', why: 'no id' };
  if (sid && !scope.sessions.has(sid)) return { kind: 'refuse', reply: refusal(id, 'session_out_of_scope', `CDP session ${sid} was not handed to this lease`, sid) };
  { const wp = wholeProfileVerdict(msg, scope, { road: MEDIATED_MODE }); if (wp) return wp; }   // (lane chrome-157: the one whole-profile verdict)
  { const pv = placeVerdict(msg, place); if (pv) return pv; }   // B-9584 (B), r2311 (3)(4): a held place is the person's
  if (ALWAYS_REFUSED.has(method)) return { kind: 'refuse', why: 'refused', reply: refusal(id, 'method_refused', `${method} ${ALWAYS_REFUSED_WHY[method] || 'acts on the whole shared browser — not through a session url'}`, sid) };
  if (!CENSUS.hasRow(method)) {   // (lane chrome-157: both driving states; r2: one Set lookup a message, the name's SHAPE judged first)
    if (!methodShaped(method)) return { kind: 'refuse', why: 'malformed', reply: refusal(id, 'bad_message', malformedWords(method), sid) };
    return { kind: 'refuse', why: 'unclassified', reply: refusal(id, UNCLASSIFIED_CODE, unclassifiedWords(method, browser), sid) };
  }
  if (paused) { const pv = pausedVerdict(method); if (pv.refuse) return { kind: 'refuse', why: pv.why, reply: refusal(id, INT.INTERRUPTED_CODE, pausedWords(method, pv), sid) }; }
  if (TARGET_METHODS.has(method)) {
    const t = params.targetId == null ? '' : String(params.targetId);
    if (!inScope(scope, t)) return { kind: 'refuse', reply: refusal(id, 'target_out_of_scope', `target ${t || '(none)'} is not one of this lease's tabs`, sid) };
  }
  // identity verify r4 (2026-09-28): a browser-level auto-attach that PAUSES new targets freezes every other conversation's
  // (and the user's) new tab in this shared browser — and this lease is never shown those tabs, so it could not resume them
  if (method === 'Target.setAutoAttach' && !sid && params.autoAttach && params.waitForDebuggerOnStart === true) return { kind: 'refuse', why: 'auto_attach_pause', reply: refusal(id, 'auto_attach_pause_refused', AUTO_ATTACH_PAUSE_WORDS, sid) };
  if (method === 'Target.autoAttachRelated' && params.waitForDebuggerOnStart === true && !inScope(scope, params.targetId == null ? '' : String(params.targetId))) return { kind: 'refuse', reply: refusal(id, 'target_out_of_scope', `target ${params.targetId == null ? '(none)' : String(params.targetId)} is not one of this lease's tabs`, sid) };
  if (method === 'Target.detachFromTarget') {
    const s2 = params.sessionId == null ? '' : String(params.sessionId);
    const t = params.targetId == null ? '' : String(params.targetId);
    if (!(s2 && scope.sessions.has(s2)) && !inScope(scope, t)) return { kind: 'refuse', reply: refusal(id, 'session_out_of_scope', `nothing of this lease's to detach`, sid) };
  }
  if (CONTEXT_METHODS.has(method) || (method === 'Target.createTarget' && params.browserContextId != null)) {
    const c = params.browserContextId == null ? '' : String(params.browserContextId);
    if (!scope.contexts.has(c)) return { kind: 'refuse', reply: refusal(id, 'context_out_of_scope', `browser context ${c || '(none)'} is not one this lease created`, sid) };
  }
  // lane browser-windows (U1, measured on 0.38.1 + Chrome 154): a create names no window — Chrome puts a plain one in its
  // LAST FOCUSED window, often another conversation's, where the new tab takes the show and hides that conversation's
  // page (0 fps, a click 4.6 s). Every tab a lease creates opens in a NEW unfocused window of its own instead (`rewrite`
  // = the params the proxy sends; a window / hidden / tab-type create is left as written). Its pages' own popups stay in
  // its window (Chrome's rule — measured), so the lease's scope IS its windows' tabs.
  if (method === 'Target.createTarget') {
    const ow = WIN.ownWindowParams(params);
    if (ow.rewritten) return { kind: 'forward', pending: { method, params: ow.params, sessionId: sid }, rewrite: ow.params };
  }
  return { kind: 'forward', pending: { method, params, sessionId: sid } };
}

// ── lane browser-shared-profile-freeze (fb-8727ee62fb / fb-0898d92d0a — userW's jarvis-work «freezes for every session at
// once»): THE SCOPE ROAD. MEASURED on agent-browser 0.38.2 + Chrome 154 (scripts/measure-shared-profile-freeze.mjs, the real
// keeper + routes + CLI, four conversations on one profile): the driver attached over CDP discovers EVERY page target of the
// browser (`Target.setDiscoverTargets`), attaches each NEW one and holds its next command until that target answers
// `runIfWaitingForDebugger` + `Page.enable` — 30 s per try, tried twice. One new tab that cannot answer at birth (a page that
// holds its main thread as it loads: B, D, E's own-tab `eval 1+1` 19.8 s each; a confirm() at load: 59.8 s each) froze every
// conversation on the profile at once, while `/json/list`, the tab list and `session info` answered; the mediated road
// (each lease shown only its own targets) answered the same births in 103–117 ms. A profile its conversations share
// cooperatively (`owner`) therefore hands each AGENT lease a scoped url too — THIS judge: every call passes as written (the
// cooperative trust — no census class but the whole-profile law (lane chrome-157), no takeover fence, no new-window rewrite: the keeper's own windows and /resolve's pause
// stay that road's rules); what the connection DISCOVERS is the lease's own (filterEvent / admitReply, the scope above), and
// an explicit attach by id (the keeper's bind, `tab <targetId>`) admits that target.
const SCOPE_MODE = 'scope', MEDIATED_MODE = 'mediated';
/** The scope road's judge (PURE): `{kind:'forward', pending}` for every CDP call, `drop` for what is not one. */
function judgeScope(msg, scope = null, { place = null } = {}) {
  if (!msg || typeof msg !== 'object' || Array.isArray(msg)) return { kind: 'drop', why: 'not an object' };
  const method = typeof msg.method === 'string' ? msg.method : '';
  if (msg.id == null) return { kind: 'drop', why: method ? 'no id' : 'no method' };
  if (!method) return { kind: 'refuse', reply: refusal(msg.id, 'bad_message', 'a CDP call names a method', msg.sessionId == null ? null : String(msg.sessionId)) };
  { const wp = wholeProfileVerdict(msg, scope, { road: SCOPE_MODE }); if (wp) return wp; }   // (lane chrome-157, 主开发 2026-11-13: the law reaches the scope road — the ONE verdict; nothing else of the census here)
  { const pv = placeVerdict(msg, place); if (pv) return pv; }   // B-9584 (B), r2311 (3)(4): the same on the scope road
  return { kind: 'forward', pending: { method, params: msg.params && typeof msg.params === 'object' ? msg.params : {}, sessionId: msg.sessionId == null ? null : String(msg.sessionId) }, explicit: true };
}
/**
 * WHICH ROAD a lease's CDP url takes (PURE) → `{mode: 'mediated'|'scope'|null, why[, paired]}`, each raw case by ITS OWN reason
 * (B-19a9, the coordinator's r1846 (b): never one flag that lumps them):
 *   · a mediated profile (`instance` sharing)                                  ⇒ 'mediated' (its own judge, unchanged)
 *   · no mediating proxy in this process                                       ⇒ null 'no-proxy' (the raw url, as before)
 *   · an ephemeral browser (the conversation's own — nobody else's tabs in it) ⇒ null 'ephemeral'
 *   · an OUTSIDE endpoint (a `cdp` profile — a browser this hub did not start) ⇒ null 'external'
 *   · a conversation on ANOTHER machine (a remote session's lease)             ⇒ null 'remote-session' (the hub's loopback is not its)
 *   · the user's own session (Browse yourself) or no agent key                 ⇒ null 'human' (a person sees every tab)
 *   · else (an agent's lease on a named profile shared cooperatively)          ⇒ 'scope' — on THIS machine, or on a PAIRED one
 *     (`paired: true`): a paired machine's browser is reached through this hub's OWN loopback forward (browser-access forwardCdp),
 *     so its drivers run HERE and the same proxy stands in front of that forward — a machine is a PARAMETER, never a second road
 *     (B-19a9: the 30 s bind under another holder's tabs, and the false «tab gone», are the hub's drivers' on either machine).
 */
// ── B-f1b5 (主开发 r11590 / r11594, lane bl-tests-chrome): THE PLACE IS SET BEFORE A LISTED SITE's FIRST SCRIPT, on every road by which
// an agent makes a tab. Row 2776 measured it: a tab MADE WITH ITS ADDRESS runs its first script ~9 ms after its birth while the
// location hold's pause holds it not at all; the place came first only by a race of ~4 ms. The law is judged where an ADDRESS
// REACHES A TAB through the hub's proxy, never only at the create: the create with its address (a new browser context's too), a
// navigate on a target, and a call that runs the page's own script on a tab not yet placed (the address it may set is unknown).
// A tab a page's OWN script opens (window.open) is the hold's own pause: the hold auto-attaches it, waiting, and places it first.
const ADDRESS_SCRIPT_METHODS = new Set(['Runtime.evaluate', 'Runtime.callFunctionOn', 'Runtime.runScript', 'Page.setDocumentContent']);
const BLANK_ADDRESS = /^about:blank(?:[?#].*)?$/i;
/** WHERE AN ADDRESS REACHES A TAB (PURE): one CDP call (for a wrapped one, its inner method and params) → `{kind: 'create', url}`
 *  (Target.createTarget with an address other than about:blank) · `{kind: 'navigate', url}` (Page.navigate) · `{kind: 'script'}`
 *  (the page's own script is run: an address it may set is unknown) · null (no address reaches a tab by this call). */
function addressOf(method, params) {
  method = String(method || ''); const prm = params && typeof params === 'object' ? params : {};
  if (method === 'Target.createTarget') { const u = typeof prm.url === 'string' ? prm.url.trim() : ''; return u && !BLANK_ADDRESS.test(u) ? { kind: 'create', url: u } : null; }
  if (method === 'Page.navigate') { const u = typeof prm.url === 'string' ? prm.url.trim() : ''; return u && !BLANK_ADDRESS.test(u) ? { kind: 'navigate', url: u } : null; }
  if (ADDRESS_SCRIPT_METHODS.has(method)) return { kind: 'script' };
  return null;
}
const PLACE_NOT_SET_CODE = 'place_not_set', PLACE_NEEDS_PROXY_CODE = 'place_needs_proxy', ADDRESS_NOT_SENT_CODE = 'address_not_sent';
/** The refusal's words when the planned place could not be set on a tab inside the hold's bound (one shape for the proxy and the
 *  keeper's door): what was not done, why it matters, what to do. `site` = the listed origin (or null: a script on a tab not placed). */
function placeNotSetWords({ site = null, ms = null, why = null, closed = null } = {}) {   // r11769: `closed` false ⇒ the words say the empty tab could NOT be closed
  const within = ms == null ? '' : ` in ${Math.round(Number(ms) / 100) / 10} s`;
  return `the planned place of this browser profile could not be set on the tab${within}${why ? ` (${String(why).slice(0, 80)})` : ''}, so ${site ? `it was not sent to ${String(site).slice(0, 120)}` : 'nothing ran in it'}${closed === false ? '; the empty tab it was born as could NOT be closed and is still open, blank' : ''} — a listed site there would have read no planned place. Ask again; if it keeps failing, the browser may be busy or its location hold down (stop and start the browser)`;
}
/** r11597 S1: the hub placed the new tab but its own navigation to the address FAILED — the answer never claims an open that did not happen. */
function addressNotSentWords({ site = null, error = null, closed = null } = {}) {
  return `the new tab's planned place was set, but VibeSpace could not send it to ${site ? String(site).slice(0, 120) : 'its address'}${error ? ` (${String(error).slice(0, 120)})` : ''} — ${closed === false ? 'the empty tab could NOT be closed and is still open, blank' : 'the empty tab was closed'}; ask again`;
}
/** r11867 R3: the words of a refusal where what decides the place could NOT BE READ — WHAT could not be read, and nothing that does
 *  not cure it (for a create no tab was made, and a restart cures nothing). `what`: 'plan' (the profile's planned place, or its look) ·
 *  'address' (an address that does not parse — no scheme, a scheme with no host, a space in its host: it is not a full address,
 *  so whether it is listed cannot be told). `kind`: 'create' · 'navigate' · 'script'. */
function placeNotReadWords({ site = null, what = 'plan', kind = 'create' } = {}) {
  const s = site ? String(site).slice(0, 120) : null;
  const did = kind === 'create' ? `no tab was opened${s ? ` for ${s}` : ''}` : kind === 'navigate' ? `the tab was not sent${s ? ` to ${s}` : ''}` : 'nothing ran in the tab';
  return what === 'address'
    ? `VibeSpace could not read the address ${s || '(none)'} — it is not a full address — so it cannot tell whether it is one of the sites this browser profile's planned place lists, and ${did}. Give the address in full, with its scheme (https://…)`
    : `VibeSpace could not read this browser profile's planned place, so ${did}: a site it lists would have read no planned place. Nothing was opened or run`;
}
/** r11597 S2: a create CARRIED INSIDE another call (Target.sendMessageToTarget) is never split for the planned place — the plain call is the way. */
function wrappedCreateWords() {
  return 'a tab created inside Target.sendMessageToTarget is not opened on this browser profile, which has a planned place for listed sites: such a create cannot be held until the place is set — send Target.createTarget as a plain call';
}
function leaseRoadVerdict({ mediated = false, proxy = false, ephemeral = false, external = false, remoteSession = false, paired = false, agent = false } = {}) {
  if (mediated) return { mode: MEDIATED_MODE, why: 'mediated' };
  if (!proxy) return { mode: null, why: 'no-proxy' };
  if (ephemeral) return { mode: null, why: 'ephemeral' };
  if (external) return { mode: null, why: 'external' };
  if (remoteSession) return { mode: null, why: 'remote-session' };
  if (!agent) return { mode: null, why: 'human' };
  return paired ? { mode: SCOPE_MODE, why: 'shared', paired: true } : { mode: SCOPE_MODE, why: 'shared' };
}

/** row B-a64a (主开发 r9197 (2)): THE PERSON's OWN VIEW past a lease's unread bound — the pause gives nothing that serves the HOLDER, and
 *  the person's view is the person's: while a viewer of the PERSON is attached to that lease's stream, these screencast calls of the
 *  holder's daemon and these events pass the pause (counted apart); nothing else passes. With no viewer attached they are refused and
 *  dropped like everything else. What it leaves: the frames go through the holder's daemon on their way to the hub's bridge, and an
 *  agent that reads its own daemon's stream port meanwhile is not defended against (the raw road's class). A CLOSED list. */
const UNREAD_VIEW_METHODS = Object.freeze(new Set(['Page.startScreencast', 'Page.stopScreencast', 'Page.screencastFrameAck']));
const UNREAD_VIEW_EVENTS = Object.freeze(new Set(['Page.screencastFrame', 'Page.screencastVisibilityChanged']));
/** r9250: two of them ALWAYS pass while paused, a viewer or none — they give the holder nothing and end (or pace) the upstream cast */
const UNREAD_ALWAYS_METHODS = Object.freeze(new Set(['Page.stopScreencast', 'Page.screencastFrameAck']));
const LOGIN_CHANNEL_CODE = 'login_channel_unmediated';
const quoteCliArg = (s) => (/^[A-Za-z0-9._-]+$/.test(s) ? s : JSON.stringify(s));
/**
 * THE LOGIN-CHANNEL LAW (PURE, ONE verdict — lane vault-login r29):
 * Vault login fills (and `vibespace-vault request --kind login`) run ONLY on a LOCAL MEDIATED CHANNEL
 * (`road.mode === 'mediated'` or `'scope'`, with `proxy`, `!external`, `!remote`, `!remoteSession`, `hasCdp`).
 * Every other channel is refused by name (`login_channel_unmediated`) with actionable next steps for THIS conversation.
 */
function loginFillChannelVerdict(road, { proxy = true, external = false, remote = false, remoteSession = false, hasCdp = true, usableProfiles = [], restrictedCount = 0, profileLabel = '', action = 'fill' } = {}) {
  const mode = road && typeof road === 'object' ? road.mode : null;
  const why0 = road && typeof road === 'object' && road.why ? String(road.why) : 'unmediated';
  const admittedMode = mode === MEDIATED_MODE || mode === SCOPE_MODE;
  if (admittedMode && proxy !== false && !external && !remote && !remoteSession && hasCdp !== false) {
    return { ok: true, code: null, mode, why: why0, error: null };
  }
  const actWords = action === 'request' ? 'request the login and sign in' : 'sign in';
  const names = (Array.isArray(usableProfiles) ? usableProfiles : [])
    .map((x) => String(x && typeof x === 'object' ? (x.label || x.id || '') : (x || '')).trim())
    .filter(Boolean);
  const shown = names.slice(0, 6);
  const more = names.length > shown.length ? ` (+${names.length - shown.length} more)` : '';
  const firstCmd = shown.length ? `vibespace-browser use ${quoteCliArg(shown[0])}` : '';
  const switchStep = shown.length
    ? `Authorized local named profile${names.length === 1 ? '' : 's'} for this conversation: ${shown.map((n) => `"${n}"`).join(', ')}${more} — run \`${firstCmd}\` to switch there, then ${actWords}.`
    : Number(restrictedCount) > 0
      ? `No local named browser profile is currently authorized for this conversation — ask the user (or use \`vibespace-ask\`) to add this conversation or its Task Group under Agent browser panel → <profile> → Who can use it → Change… (never create a duplicate profile for an existing login), then run \`vibespace-browser use <profile>\` and ${actWords} there.`
      : `No local named browser profile is authorized for this conversation yet — ask the user to authorize or create a local named profile in the Agent browser panel (or create one for a new site with \`vibespace-browser new <label>\` and \`vibespace-browser use <label>\`), then ${actWords} there.`;
  const labelWord = profileLabel ? `"${String(profileLabel).slice(0, 80)}"` : 'this profile';
  let why = why0;
  let reason;
  if (remoteSession) {
    why = 'remote-session';
    reason = 'this conversation runs on another machine — Vault login fills run only on a local mediated named browser profile on this Hub — ask the user to run this sign-in from a conversation on this Hub.';
  } else if (proxy === false || why0 === 'no-proxy') {
    why = 'no-proxy';
    reason = 'this server has no mediating CDP proxy running — Vault login fills require a local mediated browser channel — ask the user to restart VibeSpace: the proxy starts with it, and the server log says why it did not.';
  } else if (why0 === 'ephemeral') {
    why = 'ephemeral';
    reason = 'this is the conversation\'s own temporary browser — Vault does not fill logins here (its CDP channel is unmediated, and any sign-in is lost when the temporary browser closes).';
  } else if (external) {
    why = 'external';
    reason = `${labelWord} is an external browser reached over raw CDP — Vault does not fill logins on unmediated external browsers.`;
  } else if (hasCdp === false) {
    why = 'no-cdp';
    reason = `${labelWord} has no mediated CDP channel — Vault login fills require a local mediated named browser profile.`;
  } else if (remote || why0 === 'remote') {
    why = 'remote';
    reason = `${labelWord} runs on a paired machine — Vault login fills run only on a local mediated named browser profile on this Hub.`;
  } else {
    why = why0 || 'unmediated';
    reason = `this browser session is not on an agent's local mediated CDP channel (mode ${JSON.stringify(mode || null)}, why ${JSON.stringify(why)}) — Vault login fills require a local mediated named browser profile.`;
  }
  const needSwitchStep = !remoteSession && why !== 'no-proxy';
  return {
    ok: false,
    code: LOGIN_CHANNEL_CODE,
    mode: null,
    why,
    usableProfiles: names,
    error: needSwitchStep ? `${reason} ${switchStep}` : reason,
  };
}

/**
 * A browser→client REPLY to a forwarded call: grow the scope from what the
 * browser handed back (a target this lease created, a session it was
 * attached, a context it made) and FILTER the answers that list the whole
 * browser. Returns `{reply, emit}` — the reply to send (rewritten in place is
 * fine — the object is the proxy's own parse) and the events to send BEFORE
 * it (the replayed `targetCreated` of a tab this lease just created).
 */
function admitReply(reply, pending, scope, { explicit = false } = {}) {
  if (!reply || typeof reply !== 'object' || !pending) return { reply, emit: [] };
  // row B-54e3: only a Target.* answer moves a scope, so any other's body is not even LOOKED at — a large reply's opens at the first look
  // (src/cdp-large-reply.js, its table's 'Target.*' row)
  if (!String(pending.method || '').startsWith('Target.')) return { reply, emit: [] };
  const r = reply.result && typeof reply.result === 'object' ? reply.result : null;
  const p = pending.params || {};
  const emit = [];
  switch (pending.method) {
    case 'Target.createTarget':
      if (r && r.targetId) {
        admitTarget(scope, r.targetId);
        if (p.browserContextId != null && scope.contexts.has(String(p.browserContextId))) { scope.ctxTargets = scope.ctxTargets || new Set(); scope.ctxTargets.add(String(r.targetId)); }   // (lane chrome-157, F5: a tab in a context of its own saves where THAT context says)
        const seen = scope.recent && scope.recent.get(String(r.targetId));
        if (seen) { scope.recent.delete(String(r.targetId)); emit.push({ method: 'Target.targetCreated', params: { targetInfo: seen } }); }
      }
      break;
    case 'Target.attachToTarget': if (r && r.sessionId && explicit && p.targetId) admitTarget(scope, p.targetId); if (r && r.sessionId && inScope(scope, p.targetId)) scope.sessions.set(String(r.sessionId), String(p.targetId)); break; // the scope road: an attach BY ID is the lease's own act
    case 'Target.attachToBrowserTarget': if (r && r.sessionId) scope.sessions.set(String(r.sessionId), null); break;
    case 'Target.createBrowserContext': if (r && r.browserContextId) scope.contexts.add(String(r.browserContextId)); break;
    case 'Target.detachFromTarget': if (p.sessionId) scope.sessions.delete(String(p.sessionId)); break;
    case 'Target.disposeBrowserContext': if (p.browserContextId) scope.contexts.delete(String(p.browserContextId)); break;
    case 'Target.closeTarget': if (r && r.success !== false && p.targetId) scope.targets.delete(String(p.targetId)); break;
    case 'Target.getTargets': if (r && Array.isArray(r.targetInfos)) { for (const ti of r.targetInfos) { if (!inScope(scope, ti && ti.targetId) && admissible(scope, ti)) admitTarget(scope, ti.targetId); if (inScope(scope, ti && ti.targetId)) noteCtxTarget(scope, ti); } r.targetInfos = r.targetInfos.filter((ti) => inScope(scope, ti && ti.targetId)); } break;
    case 'Target.getBrowserContexts': if (r && Array.isArray(r.browserContextIds)) r.browserContextIds = r.browserContextIds.filter((c) => scope.contexts.has(String(c))); break;
    default: break;
  }
  return { reply, emit };
}

/**
 * A browser→client EVENT: forward only what concerns this lease's scope,
 * admitting what is admissible (a tab a scoped page opened; a sub-target
 * auto-attached under a scoped session; a target in a context it created).
 * Returns the event to forward, or null to drop it.
 */
function filterEvent(ev, scope) {
  if (!ev || typeof ev !== 'object' || typeof ev.method !== 'string') return null;
  const p = ev.params && typeof ev.params === 'object' ? ev.params : {};
  const evSid = ev.sessionId == null ? null : String(ev.sessionId);
  switch (ev.method) {
    case 'Target.targetCreated':
    case 'Target.targetInfoChanged': {
      const info = p.targetInfo;
      if (!admissible(scope, info)) { remember(scope, info); return null; }
      admitTarget(scope, info.targetId); noteCtxTarget(scope, info);
      return ev;
    }
    case 'Target.targetDestroyed':
    case 'Target.targetCrashed': {
      if (!inScope(scope, p.targetId)) return null;
      if (ev.method === 'Target.targetDestroyed') { scope.targets.delete(String(p.targetId)); for (const [s, t] of [...scope.sessions]) if (t === String(p.targetId)) scope.sessions.delete(s); }
      return ev;
    }
    case 'Target.attachedToTarget': {
      const info = p.targetInfo;
      const viaParent = !!(evSid && scope.sessions.has(evSid));
      if (!viaParent && !admissible(scope, info)) return null;
      if (info && info.targetId) { admitTarget(scope, info.targetId); noteCtxTarget(scope, info); }
      if (p.sessionId) scope.sessions.set(String(p.sessionId), info && info.targetId ? String(info.targetId) : null);
      return ev;
    }
    case 'Target.detachedFromTarget': {
      if (!p.sessionId || !scope.sessions.has(String(p.sessionId))) return null;
      scope.sessions.delete(String(p.sessionId));
      return ev;
    }
    case 'Target.receivedMessageFromTarget':
      return p.sessionId && scope.sessions.has(String(p.sessionId)) ? ev : null;
    case 'Browser.downloadWillBegin':
    case 'Browser.downloadProgress':
      // lane chrome-157 (the .401 read, W2 — MEASURED on 154 + 157: with the browser form of Browser.setDownloadBehavior +
      // eventsEnabled, the PERSON's download in another tab reached the agent's connection, its url and its file name): a
      // download event reaches a lease ONLY for a download its own tab began — window or not (scope.downloads, recorded at the
      // begin by the mediator, src/server/cdp-mediator.js, which also keeps it to the channel the lease asked on); all else dropped
      return p.guid != null && scope.downloads && scope.downloads.has(String(p.guid)) ? ev : null;
    case 'Page.frameAttached':
    case 'Page.frameNavigated': {
      // the frames under this lease's own sessions are its own (a download names the frame it began in); no sessionId = a page
      // connection of the lease's own tab (/devtools/page/<its targetId>) — passed as before
      if (evSid && !scope.sessions.has(evSid)) return null;
      const fid = ev.method === 'Page.frameAttached' ? p.frameId : (p.frame && p.frame.id);
      if (fid != null && scope.frames && scope.frames.size < FRAMES_MAX) scope.frames.add(String(fid));
      { const t = evSid ? scope.sessions.get(evSid) : null; if (fid != null && t && scope.ctxTargets && scope.ctxTargets.has(String(t)) && scope.ctxTargets.size < FRAMES_MAX) scope.ctxTargets.add(String(fid)); }   // B-0645 (3): a frame of an own-context tab is of that context too
      return ev;
    }
    default:
      // a session-scoped event (Page.*, Runtime.*, Network.* … on a sessionId)
      // reaches the lease only on a session the proxy handed it; a browser-
      // level event with no sessionId is not a target's and passes
      return evSid ? (scope.sessions.has(evSid) ? ev : null) : ev;
  }
}

// ── the env a MEDIATED lease browses with ─────────────────────────────────
/** A mediated attachment's namespace = the profile's + this conversation's:
 *  the session runs ITS OWN agent-browser daemon over its scoped url (two
 *  sessions in one namespace would share one daemon and one url — the second
 *  would ride the first's scope). */
function mediatedNamespace(profileId, browserKey) { return `vs-${String(profileId || '')}-${String(browserKey || '')}`; }
/** The pairs: session name, the per-session namespace, the SCOPED url (never
 *  a profile directory — the state lives in the profile's browser) and an
 *  EXPLICIT idle timeout for this session's own daemon: it may idle out on
 *  its own (the browser lives on under the keeper; the scope lives in the
 *  mediator; the next command reconnects through the same url). */
function mediatedEnvFor({ browserKey, profileId, url, idleMs = 0 } = {}) {
  const bk = String(browserKey || ''), pid = String(profileId || '');
  if (!bk || !pid || !/^ws:\/\/127\.0\.0\.1:\d{1,5}\/m\/[A-Za-z0-9_-]{32}\/devtools\/browser$/.test(String(url || ''))) return [];
  const idle = Math.max(0, Math.floor(Number(idleMs) || 0));
  return [
    `AGENT_BROWSER_SESSION=vs-${bk}`,
    `AGENT_BROWSER_NAMESPACE=${mediatedNamespace(pid, bk)}`,
    `AGENT_BROWSER_CDP=${url}`,
    `AGENT_BROWSER_IDLE_TIMEOUT_MS=${idle}`,
  ];
}
/** The key a grant is looked up by: one per (profile, conversation) — the
 *  same unit as the lease. */
function grantKey(profileId, browserKey) { return `${String(profileId || '')}|${String(browserKey || '')}`; }
/** What a grant looks like to a route / the digest: never the token, never
 *  the raw upstream. */
function grantView(g) {
  if (!g) return null;
  return { profileId: g.profileId, browserKey: g.browserKey, mode: g.mode === SCOPE_MODE ? SCOPE_MODE : MEDIATED_MODE, targets: g.scope ? g.scope.targets.size : 0, sessions: g.scope ? g.scope.sessions.size : 0, contexts: g.scope ? g.scope.contexts.size : 0, connections: g.conns ? g.conns.size : 0, createdAt: g.createdAt || 0, lastUsedAt: g.lastUsedAt || 0, upstreamKnown: !!g.upstream, unclassified: g.unclassified ? [...g.unclassified] : [], unclassifiedMore: Number(g.unclassifiedMore) || 0, malformed: Number(g.malformed) || 0,   /* lane chrome-157 r2: the list is BOUNDED (the mediator keeps ≤ UNCLASSIFIED_KEEP shaped names; `unclassifiedMore` = refused calls of names not listed, `malformed` = calls whose name was no CDP method's shape — counts, never the names) */ // verify r4: the methods this lease was refused for lacking a census row
    // the owner's ruling (2026-09-27): what the LAST takeover interrupted on this lease (counts + method names + the browser's answers to terminateExecution — never a param)
    lastInterrupt: g.lastInterrupt ? { at: g.lastInterrupt.at, aborted: g.lastInterrupt.aborted, methods: [...(g.lastInterrupt.methods || [])], terminated: g.lastInterrupt.terminated, terminateAnswers: [...(g.lastInterrupt.terminateAnswers || [])], landed: Number(g.lastInterrupt.landed) || 0, landedMethods: [...(g.lastInterrupt.landedMethods || [])] } : null }; // verify r6: `landed` = aborted calls the browser still answered with a success (they took effect)
}
/** The one-line sentence a chip / the CLI prints for a mediated profile. THE SENTENCE NAMES THE FENCE'S REAL SCOPE
 *  (2026-09-21, the verifier's finding; re-worded 2026-09-27 for the owner's ruling): everything but reads is refused
 *  while the user drives, and what was running when they took over is interrupted. The retired `fenceScripts`
 *  option is ignored. */
function mediationSentence({ profileLabel = '', others = 0 } = {}) {
  const n = Number(others) || 0;
  return `"${profileLabel}" is shared instance-wide through a mediated CDP url: you see and drive only your own tabs${n ? ` (${n} other session${n === 1 ? '' : 's'} attached, each confined the same way)` : ''}; while the user drives, everything but reads is refused (browser_interrupted) and what you had running there when they took over is interrupted — wait for the handback, then run it again.`;
}

/** B-0645 cure (主开发 09:07Z, as if a must): A FOLDER THAT COULD NOT BE CONFIRMED PUT BACK IS TOLD TO THE PERSON. After the hub's
 *  own put-back is given up (WINDOW_PUTBACK_TRIES) on a browser that is still alive, the person's own downloads may land in the
 *  folder a conversation was lent: ONE For-you notice per browser (its door: Restart), resolved when a later put-back is
 *  confirmed or the browser ends (the keeper). Stored English; the page translates by key. */
const FOLDER_LOST_WORDS = Object.freeze({
  text: 'Agent browser "{label}" may still save your downloads to the folder a conversation was lent — Restart it',   // (no apostrophe: a key holding " is matched single-quoted)
  detail: 'A conversation was lent this browser\'s download folder. When the lending ended, VibeSpace asked the browser {tries} times to put your own folder back and it never answered. Until it does, a file you download in it may land in the lent folder. Restarting the browser puts your folder back.',
});
const fillWords = (key, params) => String(key).replace(/\{(\w+)\}/g, (m, k) => (params[k] === undefined ? m : String(params[k])));
function folderLostNotice({ label = '', tries = WINDOW_PUTBACK_TRIES } = {}) {
  const params = { label: String(label || '').replace(/[\0-\x1f\x7f]/g, ' ').slice(0, 80), tries: String(tries) };
  return { text: fillWords(FOLDER_LOST_WORDS.text, params), detail: fillWords(FOLDER_LOST_WORDS.detail, params),
    i18n: { text: { key: FOLDER_LOST_WORDS.text, params }, detail: [{ key: FOLDER_LOST_WORDS.detail, params }] } };
}

/** 主开发 r2445 laws 2 + 6 (lane lg-vault-file, the frame scrub's worker) — ONE ORDERED SENDER for one client socket (the mediator
 *  makes one a connection). post(r, bytes, reply): `r` = a frame (a string), null (nothing to send — its place kept), or a promise of
 *  { out } | { withheld } (a frame scrubbed off the loop). Frames leave in the order posted; a pending one holds the frames behind it
 *  until it is answered; with nothing waiting a frame leaves at once (synchronously). What waits is bounded in BYTES (`maxBytes`):
 *  past it a frame is withheld. `withheld(why, reply)` gives what leaves in a withheld frame's place — a refusal by name for a reply
 *  (`reply` = its {id, sessionId}), null for an event. `own` (主开发 r3342 (1)) = the mediator's OWN frame (its refusal, a reply it
 *  makes: small, one for a call of the client's): never withheld by the bound — it waits in its order, counted in what waits, and
 *  leaves (a driver never waits on an id the mediator answered itself). `bytes` = the frame's UTF-8 bytes, the caller's count (a
 *  refusal left in a withheld frame's place is counted by its length: its words are ASCII). */
function orderedSender({ send, maxBytes, withheld }) {
  const q = [];
  let waiting = 0;
  const flush = () => { while (q.length && q[0].done) { const it = q.shift(); waiting -= it.bytes; if (it.out != null) { try { send(it.out); } catch { /* gone */ } } } };
  function post(r, bytes, reply = null, own = false) {
    if (typeof r === 'string' && !q.length) { send(r); return; }
    let n = Number(bytes) || 0;
    if (!own && q.length && waiting + n > maxBytes) {   // the bound judges the browser's frames: the mediator's own (`own`) always wait in order
      if (r && typeof r.then === 'function') r.then(() => { }, () => { });
      r = withheld('the frames waiting for this connection are past their bound', reply);
      n = r ? r.length : 0;
    }
    const it = { done: typeof r === 'string' || r == null, out: typeof r === 'string' ? r : null, bytes: n };
    q.push(it);
    waiting += n;
    if (it.done) { flush(); return; }
    Promise.resolve(r).then((a) => { it.out = a && typeof a.out === 'string' ? a.out : withheld((a && a.withheld) || 'no answer', reply); }, () => { it.out = withheld('the scrub failed', reply); })
      .then(() => { it.done = true; flush(); });
  }
  return { post, waiting: () => q.length, bytes: () => waiting };
}

module.exports = {
  orderedSender,   // 主开发 r2445 laws 2 + 6: one client socket's ordered, byte-bounded sender
  FOLDER_LOST_WORDS, folderLostNotice, // B-0645 cure: the folder not confirmed put back, told to the person
  WINDOW_PUTBACK_TRIES,
  TOKEN_RE, isToken, parseMediatedPath, mediatedBrowserUrl, mediatedHttpBase, versionAnswer, listAnswer,
  newScope, inScope, admissible, admitTarget, remember, RECENT_MAX, withhold, replayOnAdmit, // B-70af: the out-of-band admission's replay
  ALWAYS_REFUSED, TARGET_METHODS, CONTEXT_METHODS, PAUSED_METHODS, isPausedMethod, AUTO_ATTACH_PAUSE_WORDS, // identity verify r4: the browser-level pause refusal's words
  SLOW_CLIENT_TOLD, slowClientJournal, slowClientText, lateEvent, // row B-54e3: a client that read nothing lost its connection
  UNREAD_VIEW_METHODS, UNREAD_VIEW_EVENTS, UNREAD_ALWAYS_METHODS, CENSUS, pausedVerdict, pausedWords, wholeProfileVerdict, placeVerdict, GEO_POSITION_METHODS, windowStep, windowToldText, NO_WINDOW_TOLD, OTHER_WINDOW_TOLD, PLACE_UNKNOWN_TOLD, OWN_CONTEXT_TOLD, UNSEEN_BEGIN_TOLD, isLeaseFrame, WINDOW_BOUND_MS, WINDOW_BUSY_TEXT, WINDOW_CLOSING_TEXT, UNCLASSIFIED_CODE, unclassifiedWords, METHOD_NAME_MAX, methodShaped, malformedWords, browserLabel, // verify r4: the paused fence is a CENSUS over the vendor's own method list (src/cdp-census.js)
  interruptPlan, INTERRUPTED_CODE, // the owner's ruling (2026-09-27): a takeover interrupts what is in flight
  LIVE_FILL_CODE, LIVE_FILL_REFUSED_DOMAINS, LIVE_FILL_CLOSED_METHODS, LIVE_FILL_EVENTS_ALLOWED, liveFillEventAllowed, LIVE_FILL_ALLOWED_CLASSES, LIVE_FILL_VERB_METHODS, isAllowedVerbScript, fencedReadResult, liveFillCdpVerdict, // lane vault-login-chrome r3+r4+r5+r28: census-class CDP fence + dropped page read events while a vault secret stands filled in the tab
  CDP_REFUSAL_CODE, refusal, refusalCodeOf, judge, admitReply, filterEvent,
  SCOPE_MODE, MEDIATED_MODE, judgeScope, leaseRoadVerdict, addressOf, PLACE_NOT_SET_CODE, PLACE_NEEDS_PROXY_CODE, ADDRESS_NOT_SENT_CODE, placeNotSetWords, placeNotReadWords, addressNotSentWords, wrappedCreateWords, /* B-f1b5 */ LOGIN_CHANNEL_CODE, loginFillChannelVerdict, // lane browser-shared-profile-freeze + vault-login r29: the scope road & the ONE login-channel verdict
  INPUT_CREDIT_MS, isInputMethod, takeCredit, creditReceipt, creditExpectation, creditMatches, creditSessionOk, CREDIT_METHODS, // lane S2: the user's own input passes the paused fence on a credit BOUND to its record's own CDP call AND to the tab the user is looking at (verify r2)
  creditExpiryReceipt, ALWAYS_REFUSED_WHY, // verify r3: honest expiry words (spent / other_tab / not_dispatched); the deaf-page method's words
  mediatedNamespace, mediatedEnvFor, grantKey, grantView, mediationSentence,
};
