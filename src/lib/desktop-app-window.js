// THE `desktop-app` WINDOW (docs/design-desktop-apps.zh.md §2 row 7; P8-1,
// 2026-09-13): one window per app session, tab-group capable, restored from
// its openSpec `{ action:'openDesktopApp', id }` on reload / on every other
// client (N browsers watch ONE display — the picture server is `-shared`).
// The picture is the SHARED component (vnc-view.js) on the ONE bridge
// (/api/desktop/<id>/stream); this file only adds what an app session has
// that the singleton desktop does not: the backend rung + why it fell back
// (the user must know whether they are looking at one window or a whole
// display), CPU/RSS from the keeper's broadcast, the idle countdown, "Keep
// running" and Stop. It never fetches process facts itself — it READS the
// `desktop-apps-updated` broadcast (one GET at open for the first record).
//
// THE `window-live` FORM (P9b, docs/design-agent-browser-v2 §4.3 / §4.9 /
// §6.6): the SAME window, when an agent holds a lease on the app — the bar
// grows the browser live view's three modes (the badge with its exact three
// phrases, Take over, Hand back), the §6.6 class marker ("VibeSpace-started
// window": the other class, the user's own desktop, never appears here) and
// who holds it; the title says it is an agent window; noVNC is view-only in
// Watch and while somebody else drives (the bridge drops that input anyway —
// the client mirrors the server's verdict, it never enforces it). The pane
// names itself with ONE viewer id on its stream upgrade AND its takeover, so
// the lease can say which viewer holds it and the bridge can hand back when
// that socket closes. The lease arrives on the `window-leases-updated`
// broadcast (one GET at open); the mode arithmetic is PURE
// (src/lib/window-live-mode.js).
//
// THE XPRA RUNG (P8-2; chunk x1 2026-09-21 hosted the upstream client in an
// iframe as the D21 (c) (a) VALIDATION SLICE; chunk x2 2026-09-22 draws it
// OURSELVES — D21 (c) (b), §4.4: the window is ours): a record whose `stream`
// is 'xpra' renders through xpra-view.js (one canvas per xpra top-level
// window on the SAME picture shell as the RFB view — DPI-correct at net zoom
// 1, the app window filling the pane and following its size, dialogs inside
// it, the clipboard both ways with the plain-http chip) with the upstream
// html5 protocol WORKER as its transport (served from the installed package
// behind our auth at /api/desktop/<id>/xpra-ui/js/Protocol.js). The picture
// KIND is the record's `stream`, never a backend id, and it is known only
// once the first record answers — so the view is built lazily, the bar's
// controls are added to whichever view it is. The app window's OWN title
// (escaped: setTitle uses textContent) and icon (PNG bytes → a validated
// data: URL → <img>.src, never innerHTML interpolation) reach the title bar;
// the label is the fallback until the protocol names the window.
//
// ONE ACTIVE VIEWER (P8-2 x5, docs/design-desktop-apps.zh.md §7 P8-2 "x5
// 多客户端 = 单活跃 viewer"; the owner's ruling: "直接block掉非active客户端的app
// 界面，因为多客户端同时操作鼠标感觉也会有问题" + "仿照terminal…可以手动take
// over"): the pane reads its state from the `desktop-app-viewers` broadcast
// (+ the lease) through PURE src/desktop-viewers.js `paneState` — ACTIVE (as
// before: its size drives the app), BLOCKED (the picture hidden behind an
// overlay: the app's title as TEXT, "Active on another client", a house
// "Resume here" — the terminal's size-override overlay made the default) or
// WATCH (an agent drives: the picture scaled to fit, nothing sent). Resume
// here flips the pane LOCALLY at once (optimistic — never waiting for the
// broadcast echo) and POSTs /viewers/takeover; the answer or the broadcast
// corrects it. The pane names itself with a stable PUBLIC pane key (`?pane=`)
// beside the per-socket secret viewer id; the broadcast only ever says panes.
//
// HiDPI + THE APP'S MINIMUM (2.369.158, docs/design-desktop-apps.zh.md §7.6;
// the owner's 2026-09-23 report on a devicePixelRatio-2 screen): the xpra view
// renders the app at the record's SCALE (fixed at launch by `desktop.appScale`
// — the bar's `2×` chip says which; a change needs a relaunch) in device px,
// with the record's font `dpi` as the client's dpi. The app's minimum (its size
// constraints, via the view's `onMinSize`) becomes THIS window's minimum —
// pane + this window's own chrome (title bar, status strip), measured in
// viewport px and turned into layout px under the UI scale — through
// WindowManager.setMinSize: the resize drag stops there and a smaller size is
// raised. On a phone the view scales the picture to fit instead.
// THE APP'S FIXED SIZE (lane app-fit-fixed, 2026-10-03, the owner: 「对于自己定死尺寸的窗口我们应该遵循他们的尺寸并且禁止缩放」):
// a window whose size the app FIXES (the view's `onFixedSize` — WeChat's login, Inkscape's welcome) makes THIS window
// exactly that pane + its chrome through WindowManager.setFixedSize — frame = picture, never capped at the workspace,
// not resizable (no handles, no maximize, no snap or grid sizing); null gives the window back its size, resizable.
//
// THE APP'S EXIT CLOSES THIS WINDOW; THE OUTER ✕ IS THE APP'S OWN CLOSE (round 3
// A2, docs/design-desktop-apps-seamless §3.2 — the owner: "我关闭内部窗口之后外部
// 窗口还要额外关闭一次"). A record arriving in a terminal state is decided ONCE by
// PURE `exitCloseVerdict` (src/desktop-apps.js) over the keeper's `windowsAtExit`
// census + this pane's lease: an exit that took its windows with it, or any stop,
// closes the window on EVERY client (each from its own broadcast) after a toast
// "<app> exited" / "<app> stopped"; `failed` keeps its red sentence, an agent lease
// keeps the window with its marker, a window still left on the display keeps it
// too. A dead record met by the FIRST GET (a layout replay of an app that died
// while nobody watched, a record the keeper forgot) opens no window: the window
// is born `desktop-app-pending` (opacity 0, no pointer) and is closed before it
// ever paints. The title-bar ✕ (and every user close: WindowManager.requestClose)
// asks `outerCloseVerdict`: the active xpra pane sends `close-window` to the app's
// MAIN window (the app may show its own save dialog — nothing closes then), a
// second ✕ within OUTER_CLOSE_AGAIN_MS is the Stop; everywhere the app cannot be
// asked (a blocked / Watch pane, an agent lease, the RFB rung, no main window, an
// ended record) the ✕ closes the pane as it always did. A browser profile's display
// that conversations are attached to (the record's `holders`, lane browser-display-
// holders) is theirs: its ✕ closes this view only — never an ask, never a Stop — so
// the «press ✕ again to stop it» toast appears only with no holder and no lease.
// AN APP'S SECOND WINDOW (design 016 S1, lane app-guest-window, 2026-10-03 — WeChat's
// Moments drawn over its main window, cut at the bottom): this window's minimum is the
// union of every app window's (the view's onMinSize), the title names the FRONT window
// ("微信 · 朋友圈" while Moments is in front, the taskbar following setTitle), and the ✕
// closes THAT window (`ask-front`: close-window to it) — the app is asked only when its
// main window is in front.
// A WINDOW PER TOP-LEVEL (design 016 S2, lane app-satellite-windows, 2026-10-03 — the owner's YES to 「应用再打开的顶层窗口
// （比如微信的朋友圈）要不要变成 VibeSpace 里一个独立的窗口」): an app's second NORMAL window opens its OWN window of type
// `desktop-app` — a SATELLITE (`openSatelliteWindow`, openSpec `{action:'openDesktopApp', id, wid, title}`): titled
// "{app} · {window}" ("微信 · 朋友圈"), its own taskbar entry, opened focused BESIDE this window (or where the person
// last left one of this app — desktopAppSatellite), its size the X window's (fixed when the app fixes it, else resizable
// with its minimum), folded by ITS decorations (windowSeamless), moved by its own header bar. Its pane is a viewport of
// THIS window's session (xpra-view attachSatellite): ONE xpra connection per app session — a satellite never opens a
// stream (test-architecture's census). It closes when its X window goes ("朋友圈 已关闭" only if it was in front), when
// the main window adopts its window (the app's main lost) and when this window goes; its ✕ asks the app to close that X
// window (a second ✕ hands the window back to this pane). A reload / another client replays it from the layout and
// RE-BINDS it by wid; a wid the session no longer has closes it quietly. Watch and Blocked draw one picture here.
//
// THE SCALE, DERIVED AND PER WINDOW (round 3 A3, docs/design-desktop-apps-seamless §3.4 — the owner: "内部app的dpi
// 也应该是可调的，最好是能从vibespace自身的dpi自动推导"): the launch carries this client's UI scale beside its
// devicePixelRatio (the keeper derives `auto` from their product, PURE scalePick), and the record says where its
// scale came from (`scaleOrigin` auto | setting | chosen) — the chip prints both ("2.5× · auto") and its tooltip the
// numbers (dpr × UI scale, GDK_SCALE, dpi). The ⋯ button (and the title-bar / taskbar menu's "Scale" row) offers
// Scale ▸ Auto (n×) / 1× / 1.5× / 2× from PURE scaleMenuModel; a pick asks first ("the app restarts; unsaved work
// is lost"), then POST …/relaunch: the keeper starts the same app at that scale and stops this one with
// `replacedBy` — and THIS window (on every client, each from the broadcast; the asking one from the answer at once)
// RETARGETS to the successor: same window, same place, the picture reconnects. A layout replay of a replaced id
// follows the chain the same way.
//
// SEAMLESS (round 3 lane B, docs/design-desktop-apps-seamless §3.3 — the owner: "如果内部窗口具有完整的窗口控制能力
// （关闭按钮啥的），外部窗口就不应该显示任何东西"): an app that draws its OWN title bar (xpra's main-window metadata
// `decorations: 0` — GTK's header bar) gets `.window.seamless`: the VibeSpace title bar and the status strip fold into
// a 0-height hot zone (the 1 px active border and the resize handles stay), and come back — both, together — on a
// 250 ms hover of the window's top edge or while Alt is held (PURE revealStep: they linger 1.5 s after the pointer
// goes back into the app or Alt is released; leaving the window folds them). The ONE verdict is PURE seamlessVerdict
// (src/lib/desktop-seamless.js) over: the app's CSD, the global `desktop.seamless` (auto | off), the per-APP "Show
// window frame ▸ Auto / On / Off" (user state `desktopAppFrame`, synced), and the PAUSES — an agent lease (the user
// must see an agent is driving), a tab chain (its tab bar lives in the title bar), a phone (the title bar is its way
// back), a picture that is not connected (the status + Reconnect must show). The app's own header bar MOVES this
// window: xpra's `initiate-moveresize` (the view's onMoveResize) enters WindowManager.beginDragFromPointer /
// beginResizeFromPointer — the title bar's own drag / the handles' own resize (snap, shake, tab merge, desktop drop,
// the minimum) — while the X main window stays at 0,0; its maximize / minimize buttons (`window-metadata`) map to ours
// (PURE windowStateAction, SET semantics) and ours are told back to the display (setAppState). What must stay
// reachable with the bars folded (the design's honest list): the blocked overlay and the fit badge live in the pane;
// the plain-http copy chip FLOATS at the pane's top-right and hides itself after 10 s; Show window frame ▸, Scale ▸,
// Keep running and Stop app ride the taskbar / window menu as well as the ⋯; the idle stop < 1 min is a toast.
//
// LANE D (b) (2026-09-25 — the owner: "那个1.5x 已选的提示直接可以点快速切换"): the scale CHIP is a control — a click or
// Enter / Space opens the same Scale ▸ rows right at the chip (one function, `scaleItems`; plain text with its reason
// while the window cannot relaunch). The rows end with the APP's default scale (PURE src/lib/desktop-app-scale.js; user
// state `desktopAppScale`, set on the launch dialog's cards too): its row marked, "Make n× the default for this app",
// "Forget this app's default". A record launched at that default says "1.5× · App default". Both per-app maps (frame +
// scale) come from ONE loader, src/lib/desktop-app-prefs.js.
//
// THE BAR WITHOUT JARGON (design 009 §B2, lane apps-interface, 2026-10-03 — the owner's screenshot "xpra · 1.5× · 已选 ·
// 50 MB (PSS)"): the strip holds status · Stop · ⋯ · Paste. The backend and the memory are ONE line at the top of the ⋯
// ("About this window: 131 MB memory · shown with xpra", PURE aboutWindowText); their chips stay in the DOM, never shown,
// as the facts the heavy suites read. The scale chip appears only when the scale is NOT automatic, in words ("Larger
// 1.5×" / "Actual size" — never "chosen"); an automatic scale lives under ⋯ (Scale ▸ Auto (n×)).
//
// SHARING WITH AGENTS (desktop lane E, docs/design-desktop-apps-seamless §3.6 — the owner's D1–D7): every window is
// HIDDEN from every agent until the user shares it. The ⋯ (now on EVERY rung — before lane E it held only xpra rows)
// and the title-bar / taskbar menu carry "Share with agent…" and "Ask an agent to take control…" (src/lib/window-
// share.js); a "Shared with N · <mode>" chip (its tooltip names who) appears once anybody is shared, and a click on it
// opens the same dialog. The chip follows the `window-reach-updated` broadcast; an app on a PAIRED machine is not an
// agent target (lane C) and offers neither row.
import { workerUrlFor } from './xpra-view.js'; // THE worker asset of a display session (one place)
import { t, resolveLang } from './i18n.js';
import { storageRefusalText } from './mount-page-verdicts.js'; // 主开发 r8170 (10): a relaunch refused for its storage — the one page sentence
import { escHtml, fetchJson, showConfirmDialog, showContextMenu, showToast, uiScale } from './utils.js';
import { windowMinForPane } from './window-min-size.js';
import { registerWindowType, svgIcon16 } from './window-types.js';
import { streamUrl } from './vnc-view.js';
import { closeWordsKey } from './picture-shell.js';
import { viewOf, STATUS_KIND } from './stream-views.js'; // rv-desktop-apps F-B4: the view of each stream kind — one line per kind there
import { windowLiveMode, windowModeBadge, windowStreamBadge, leaseTransition, newViewerId } from './window-live-mode.js';
import { paneState, paneSeated, RESUME_WAIT_MS } from '../desktop-viewers.js';
import { exitCloseVerdict, outerCloseVerdict, OUTER_CLOSE_AGAIN_MS, scaleKnobs, scaleMenuModel, renderOf, relaunchPaneCss, relaunchVerdict } from '../desktop-fit.js';
import { memoryText } from '../runaway-guard.js';
import { launchDpr, launchUiScale, explicitScaleLabel, stopDesktopApp, confirmDiscard, agentBrowserText } from './desktop-app-launcher.js';
import { quickExitText } from './desktop-app-words.js'; // lane app-launch-singleton
import { satelliteFocus, agentOpenedRecord } from './desktop-app-placement.js';
import { startCenterVerdict } from '../office-open.js'; // B-04da ⑤ (PURE)
import { pinOf, pinChipText } from '../desktop-pin.js'; // lane e2b (§E2.2): the pinned pixel size (PURE)
import { pinSizeItems } from './pin-size-ui.js'; // lane launch-picture-size: the ONE size table's rows + Custom… + Auto
import { UI_ICONS } from './icons.js';
import { registerMenuItem } from './contributions.js';
import { createBarFold } from './bar-fold.js'; // lane I: the strip folds into ⋯ by priority — never wraps, never overlaps
import { mountFillPanel } from './window-fill-panel.js'; // B-47aa U1: the fill panel — the person types vault values into this window by their own presses
import { shortModeBadge } from './live-bar-layout.js';
import { minPaneCss } from './xpra-proto.js';
import { seamlessVerdict, windowSeamless, isCsd, isPaused, revealStep, revealInitial, HOT_ZONE_PX, moveResizeAction, windowStateAction, frameKeyOf, frameChoiceOf, setFrameChoice, frameMenuModel, userToggleOfFrame } from './desktop-seamless.js';
import { SCALE_PREF_KEY, scaleChoiceOf, setScaleChoice, appDefaultModel, relaunchHandOver, relaunchPlanHolds, relaunchPlanAfterFit, relaunchPressTakes } from './desktop-app-scale.js';
import { wireAppPrefs, appPrefs, onAppPrefs, saveAppPrefs, SATELLITE_PREF_KEY, satellitePlacement, setSatelliteOffset } from './desktop-app-prefs.js';
import { openShareDialog, openAskDialog, shareChipText } from './window-share.js';
import { appSecretsKeyWords } from './key-file-words.js'; // lane key-file-law-stores: the stored logins' key file, said
import { VC_PHONE_MEDIA } from '../viewport-class.js'; // lane duo-build-1: the phone paths' ONE media list (compact ∪ regular)
import { deskDoorAct } from '../browser-picture.js'; // lane desktop-x-seat-browser r2: the Watch door's ONE act (PURE)
import { lateFocus, mayTakeKeys, openClock, PAGE_START, unattendedOpen } from './late-focus.js'; // B-c87d: a focus after an await goes through THE door (the keyboard stays where the person last put it)
/** int267 seam: how long the outer ✕ waits for the hub's `close-asked` stamp before it sends close-window anyway. */
const CLOSE_STAMP_WAIT_MS = 1500;

const WATCH_HINT_EVERY_MS = 8000;
/** ONE PACER PER SENTENCE (lane desktop-x-seat-browser r7, acceptance r6): `say(key, now)` is true at most once per `everyMs` for
 *  each key — one sentence's toast never silences another's (a refused press, said, hid the wheel's own refusal for up to 8 s). PURE. */
export function hintPacer(everyMs = WATCH_HINT_EVERY_MS) {
  const at = new Map();
  return (key, now) => { const t = at.get(key); if (t !== undefined && now - t <= everyMs) return false; at.set(key, now); return true; };
}
/** The status's minimum on the strip (its ONE flexible item) — public/style.css `.desktop-bar > .desktop-status` min-width says the same (test-live-bar-layout pins the pair). */
export const DESK_STATUS_MIN_PX = 40;
// lane app-display-notify-sink: an app's notification inside its window (= src/desktop-apps.js NOTIFY_TOAST_MS / NOTIFY_JOURNAL_MAX)
export const NOTE_TOAST_MS = 6000;
export const NOTE_RING_MAX = 50;
/** ⋯ ▸ Notifications: one row — the time, the summary (the body rides the row's tooltip). */
export function noteLine(n) {
  const d = new Date(Number(n && n.at) || 0);
  const hm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  return `${hm}  ${String((n && (n.summary || n.body)) || '').slice(0, 80)}`;
}
/** The toast's bell (an SVG built in the SVG namespace — markup parsed as HTML draws nothing). */
function noteIcon() {
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('class', 'desktop-app-note-icon'); svg.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('d', 'M12 3a6 6 0 0 0-6 6v4l-2 3h16l-2-3V9a6 6 0 0 0-6-6zm-2 15a2 2 0 0 0 4 0');
  p.setAttribute('fill', 'none'); p.setAttribute('stroke', 'currentColor'); p.setAttribute('stroke-width', '1.8'); p.setAttribute('stroke-linejoin', 'round');
  svg.appendChild(p);
  return svg;
}

/** A capability cell of the record's rung, as the server served it (`rec.caps` — src/desktop-apps.js capsOf on the
 *  view; lane dc-desktop-caps): the window reads these, never a rung id or a stream kind. An absent cell is false. */
const cap = (rec, k) => !!(rec && rec.caps && rec.caps[k] === true);
const ICON = svgIcon16('<rect x="1.5" y="2.5" width="13" height="10" rx="1"/><path d="M1.5 5.5h13M4 4h.01M6 4h.01"/>');

/** HiDPI (2.369.158): the scale chip — "2×" / "1.5×" for an xpra record, '' elsewhere (a whole-display rung is CSS px).
 *  Round 3 A3: with its ORIGIN — "2.5× · auto" (derived from the launching screen), "1.5× · chosen" (this window's
 *  Scale ▸), "2× · Settings" (an explicit desktop.appScale), lane D "1.5× · App default" (the default scale chosen for
 *  this app in the launch dialog); a record from before A3 has no origin: the number alone. */
export function scaleChipText(rec) {
  if (!cap(rec, 'scales')) return '';
  const s = Number(rec.scale);
  if (!(Number.isFinite(s) && s > 0)) return '';
  // design 009 §B2: only a scale somebody CHOSE is on the strip, in words (its origin is the tooltip's); automatic (or a
  // record from before round 3, which has no origin) lives under ⋯
  if (!rec.scaleOrigin || rec.scaleOrigin === 'auto') return '';
  return s > 1 ? t('Larger {scale}×', { scale: s }) : t('Actual size');
}
/** Design 009 §B2: the ⋯ menu's first line — what the bar's jargon chips said, in words: the memory the app takes and how
 *  its window reaches you ("About this window: 131 MB memory · shown with xpra"); '' before either is known. */
export function aboutWindowText(rec) {
  if (!rec) return '';
  const l = rec.live, parts = [];
  if (l && Number.isFinite(l.memBytes) && l.memBytes >= 0) parts.push(t('{size} memory', { size: memSize(l.memBytes) }));
  if (rec.backend) parts.push(rec.fallbackWhy ? t('shown with {backend} — {why}', { backend: rec.backend, why: rec.fallbackWhy }) : t('shown with {backend}', { backend: rec.backend }));
  // lane app-display-portal: a sandboxed app's own portal (3 processes) — or why its dialogs open on the main desktop
  if (rec.portal === 'on') parts.push(t('file dialogs in this window (3 processes)'));
  else if (typeof rec.portal === 'string' && rec.portal.startsWith('unavailable')) parts.push(t('file dialogs on your main desktop — {why}', { why: rec.portal.replace(/^unavailable:\s*/, '') }));
  return parts.length ? t('About this window: {facts}', { facts: parts.join(' · ') }) : '';
}
/** The ⋯ of a desktop window's bar (an app's here, the shared Desktop's in desktop-window.js). */
export function moreButton() {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'file-tool-btn desktop-app-more'; b.style.cssText = 'width:auto;padding:0 6px';
  b.innerHTML = UI_ICONS.more; b.title = t('More'); b.setAttribute('aria-label', t('More'));
  return b;
}
/** The ⋯ menu's quiet second line: an app whose picture was started by an earlier version and still listens where that one put it. The
 *  machine it runs on says so (`pictureOnPort`, src/desktop-serve.js machineView: that machine would give it a file now) — an older
 *  agent never does, and opening the app again there would change nothing. A picture whose file was deleted under it (`pictureGone`) says
 *  that instead, here and over the empty pane. '' for every other record. */
export function olderPictureText(rec) {
  if (rec && rec.state === 'ready' && rec.pictureGone === true) return t('The file this app’s picture comes through was deleted from the temporary folder. A window that still shows the app goes on showing it; a new one cannot. The app itself runs on: save your work where you still see it, then close the app and open it again.');   // nobody can make that file again (desktop-serve.js pictureLost)
  if (!rec || rec.state !== 'ready' || rec.pictureOnPort !== true) return '';
  return t('Opened before VibeSpace was updated. Close it and open it again to finish the update for this app.');
}
/** A footprint in plain units — "131 MB" / "1.4 GB" (the metric's name stays in the tooltip). */
export function memSize(bytes) {
  const mb = Math.max(0, Number(bytes) || 0) / 1048576;
  return mb >= 1024 ? `${Math.round(mb / 102.4) / 10} GB` : `${Math.max(1, Math.round(mb))} MB`;
}
/** The chip's tooltip: the numbers behind the scale (dpr × UI scale for auto, GDK_SCALE and the font dpi) — and, lane D,
 *  what a click does: `why` = the relaunch verdict's CODE when the window cannot change its scale (the chip is plain
 *  text then and the tooltip says why), else the chip is a control ("Click to change the scale"). */
export function scaleChipTitle(rec, why = null) {
  if (!cap(rec, 'scales')) return '';
  const k = scaleKnobs(rec.scale), rd = renderOf(rec);
  // lane D (a): "widgets" = the widgets' TRUE scale (GDK_SCALE × the picture scale — 1.5 for a fractional record drawn at 2×
  // and shown at 75 %; ⌊s⌋ for a record from before lane D, whose fraction reached the text only), the text = widgets × dpi ÷ 96
  const p = { scale: k.scale, gdk: rd.widget, dpi: Number.isInteger(rec.dpi) ? rec.dpi : k.dpi };
  const drawn = rd.picture < 1 ? ' ' + t('Drawn at {gdk}× and shown at {pct}% — a fractional scale is resampled.', { gdk: rd.gdk, pct: Math.round(rd.picture * 1000) / 10 }) : '';
  // lane D (b): what a click on the chip does — or, while the window cannot relaunch, why it is plain text
  const tail = drawn + ' ' + (why ? scaleWhyText(why) || t('Only a running app can be relaunched at another scale') : t('Click to change the scale'));
  if (rec.scaleOrigin === 'auto' && rec.scaleFrom) return t('Scale {scale}× derived from the screen it was launched on: devicePixelRatio {dpr} × UI scale {ui}% — widgets {gdk}×, text at {dpi} dpi.', { ...p, dpr: rec.scaleFrom.dpr, ui: Math.round(rec.scaleFrom.uiScale * 100) }) + tail;
  if (rec.scaleOrigin === 'chosen') return t('Scale {scale}× chosen for this window — widgets {gdk}×, text at {dpi} dpi.', p) + tail;
  if (rec.scaleOrigin === 'setting') return t('Scale {scale}× from Settings → Desktop app scale — widgets {gdk}×, text at {dpi} dpi.', p) + tail;
  if (rec.scaleOrigin === 'app') return t('Scale {scale}× — the default you chose for this app — widgets {gdk}×, text at {dpi} dpi.', p) + tail;
  return t('The scale this app was started at (Settings → Desktop app scale). A change takes effect when the app is launched again.');
}
/** Lane D: the chip is a CONTROL (a click opens the Scale ▸ rows) exactly when this window can relaunch at another scale
 *  — a running xpra app (PURE relaunchVerdict); null ⇒ a control, else the verdict's code (plain text, the reason in
 *  its tooltip). An agent lease / another client's seat keep it a control: its menu names that reason on its first line. */
export function scaleChipWhy(rec) {
  const v = relaunchVerdict(rec);
  return v ? v.code : null;
}
/** Round 3 A3: the words for a Scale ▸ row and for the reason CODE a window cannot relaunch (PURE scaleMenuModel). */
export function scaleRowLabel(row) {
  const mark = row.current ? '✓ ' : '\u2003';
  const tail = row.appDefault ? ' · ' + t('App default') : ''; // lane D: the row this app starts at by default
  if (row.choice === 'auto') return mark + t('Auto ({scale}×)', { scale: row.scale }) + tail;
  return mark + explicitScaleLabel(row.choice) + tail;
}
/** B-b659 (the reading of 2026-11-18): a window that cannot relaunch keeps ONE caption, the scale its app RUNS at — the record's
 *  own, never the one THIS client would derive (a second client at another pixel ratio read «✓ Auto (1×)» of an app running at
 *  2×). `model` = PURE scaleMenuModel's → [{ caption }], or [] when no row is the running one. */
export function scaleRunsCaption(model, rec) {
  const r = model && Array.isArray(model.rows) ? model.rows.find((x) => x.current) : null;
  if (!r) return [];
  const s = Number(rec && rec.scale);
  return [{ caption: scaleRowLabel({ ...r, scale: Number.isFinite(s) && s > 0 ? s : r.scale }) }];
}
/** Lane D: the rows after the scale rows — the app's default (PURE appDefaultModel): one status line when the window runs
 *  at it, "Make n× the default for this app", "Forget this app's default (n×)". `save(choice)` stores ('auto' = forget). */
export function appDefaultItems(model, save) {
  if (!model) return [];
  const sep = 'border-top: 1px solid var(--border); margin-top: 2px; padding-top: 6px;';
  const out = [];
  if (model.isDefault) out.push({ caption: t('{scale}× is this app’s default', { scale: model.def }) });
  if (model.make != null) out.push({ label: t('Make {scale}× the default for this app', { scale: model.make }), action: () => save(model.make) });
  if (model.clear) out.push({ label: t('Forget this app’s default ({scale}×)', { scale: model.def }), action: () => save('auto') });
  if (out.length) out[0] = { ...out[0], style: sep };
  return out;
}
export function scaleWhyText(code) {
  if (code === 'lease') return t('An agent holds this app — relaunching it would end the agent\'s lease');
  if (code === 'seat') return t('Active on another client — Resume here first');
  if (code === 'not-xpra') return t('Only an xpra app has a scale — this display is drawn at the browser\'s pixels');
  if (code === 'not-ready' || code === 'not-found') return t('Only a running app can be relaunched at another scale');
  return '';
}
/** The status-chip text for a record: "vnc-display (xpra not on PATH)". */
export function backendChipText(rec) {
  if (!rec || !rec.backend) return '';
  return rec.fallbackWhy ? `${rec.backend} (${rec.fallbackWhy})` : rec.backend;
}
/** P8-2 x4: the FIT limit of a whole-display rung whose framebuffer cannot
 *  follow the window ('fixed' — Xvfb+x11vnc: the keeper fits the app to the
 *  fixed framebuffer and the browser scales); '' on a rung whose display
 *  follows (Xvnc, xpra) or before the keeper measured the framebuffer. The
 *  binary named is the group's X server (`via` 'Xvfb+x11vnc' ⇒ Xvfb). */
export function fitChipText(rec) {
  if (!rec || rec.fitMode !== 'fixed') return '';
  const by = String(rec.via || '').split('+')[0] || rec.backend || '';
  const fb = rec.fb && rec.fb.w > 0 && rec.fb.h > 0 ? `${rec.fb.w}x${rec.fb.h}` : '';
  return fb ? t('fixed {geometry} ({by}) — install tigervnc for a window that follows', { geometry: fb, by }) : t('fixed display ({by}) — install tigervnc for a window that follows', { by });
}
/** "CPU 3% · 412 MB (PSS)" or '' when the keeper has not sampled yet. The
 *  memory is the keeper's FOOTPRINT reading labelled by its metric
 *  (`memBytes` + `memMetric`, 2026-09-25 — never the deprecated `rssBytes`, a
 *  per-process RSS sum that counted every shared page once per process). */
export function liveChipText(rec) {
  const l = rec && rec.live;
  if (!l || !Number.isFinite(l.memBytes)) return '';
  const cpu = Number.isFinite(l.cpuPct) ? `CPU ${Math.max(0, Math.round(l.cpuPct))}% · ` : '';
  return `${cpu}${memoryText(l.memBytes, l.memMetric)}`;
}
/** ms until the idle stop (null when the app never times out / is not running). */
export function idleRemainingMs(rec, now = Date.now()) {
  if (!rec || !(rec.idleTimeoutMs > 0) || rec.state !== 'ready') return null;
  return Math.max(0, (Number(rec.lastInputAt) || Number(rec.startedAt) || now) + rec.idleTimeoutMs - now);
}
/** Idle countdown text from the record's own clock, computed locally each
 *  second between broadcasts; '' when the app never times out. */
export function idleChipText(rec, now = Date.now()) {
  const remaining = idleRemainingMs(rec, now);
  if (remaining == null) return '';
  const min = Math.ceil(remaining / 60000);
  return min > 1 ? t('idle stop in {n} min', { n: min }) : t('idle stop in under a minute');
}
/** The terminal-state sentence. */
export function endedText(rec) {
  if (!rec) return '';
  if (rec.state === 'failed') return rec.lastError ? t('Failed: {why}', { why: rec.lastError }) : t('Failed');
  if (rec.state === 'exited') {
    if (rec.quickExit && !rec.stoppedBy) return quickExitText(rec); // lane app-launch-singleton: it ended as it started — say why it usually does
    if (rec.stoppedBy === 'user') return t('Stopped');
    if (rec.lastError) return t('Exited: {why}', { why: rec.lastError });
    return Number.isInteger(rec.exitCode) ? t('Exited (code {code})', { code: rec.exitCode }) : t('Exited');
  }
  return '';
}

/** lane C2: the window title of an app on a PAIRED machine carries the machine's name (the host record's label — a
 *  DISPLAY string: it only ever reaches textContent / setTitle, never a spawn); an app on this machine is untouched. */
export function hostTitleText(label, rec) {
  return rec && rec.hostLabel && rec.hostId && rec.hostId !== 'local' ? t('{label} — on {machine}', { label, machine: rec.hostLabel }) : label;
}
/** lane C2: the host chip's words ('' on this machine): the machine's name, or that it is not answering. */
export function hostChipText(rec) {
  if (!rec || !rec.hostLabel || !rec.hostId || rec.hostId === 'local') return '';
  return rec.state === 'unknown-host-offline' ? t('{machine} is not answering', { machine: rec.hostLabel }) : t('on {machine}', { machine: rec.hostLabel });
}

/** round 3 A2: the toast a window closing on its app's end shows ("Calculator exited" / "… stopped"). */
export function exitToastText(rec, name) {
  const app = name || (rec && (rec.appTitle || rec.label)) || t('Desktop app');
  if (!rec || !rec.stoppedBy) return t('{app} exited', { app });
  if (rec.stoppedBy === 'user') return t('{app} stopped', { app });
  if (rec.stoppedBy === 'idle') return t('{app} stopped after {n} min without input', { app, n: Math.max(1, Math.round((Number(rec.idleTimeoutMs) || 0) / 60000)) });
  // lane e2a r3 (verify r1 #12): the agent's own desktop browser ends with the conversation that opened it / by its own stop
  if (rec.stoppedBy === 'opener-ended' || rec.stoppedBy === 'opener-gone') return t('{app} closed with the conversation that opened it', { app });
  if (rec.stoppedBy === 'opener-stopped') return t('{app} was closed by the agent that opened it', { app });
  return rec.lastError ? t('{app} stopped: {why}', { app, why: rec.lastError }) : t('{app} stopped', { app });
}

// ── SEAMLESS: the per-app "Show window frame" choice (user state `desktopAppFrame`) and, lane D, the app's default scale
// (`desktopAppScale`) — ONE loader for both (desktop-app-prefs.js: read once per page and on every reconnect, kept in
// step by the user-state-updated broadcast; a save is an EDIT of this app's entry — shown locally FIRST, applied to the
// server's current map, PATCHed merge-only; a refused save rolls back and toasts) ──
const saveFrameChoice = (key, choice) => { if (key) saveAppPrefs('desktopAppFrame', (map) => setFrameChoice(map, key, choice), t('Could not save the window frame choice')); };
const saveScaleDefault = (key, choice) => { if (key) saveAppPrefs(SCALE_PREF_KEY, (map) => setScaleChoice(map, key, choice), t('Could not save the app’s default scale')); };
/** The first, disabled line of Show window frame ▸: what the verdict is and why (the reason words). */
export function frameStatusText(v) {
  if (!v) return '';
  if (v.seamless) return v.why === 'user' ? t('Frame hidden (your choice for this app)') : t('Frame hidden — the app draws its own title bar');
  if (v.why === 'lease') return t('Frame shown while an agent drives this app');
  if (v.why === 'chain') return t('Frame shown in a tab group');
  if (v.why === 'phone') return t('Frame shown on a small screen');
  if (v.why === 'disconnected') return t('Frame shown until the picture is connected');
  if (v.why === 'setting-off') return t('Frame shown (Settings → Seamless desktop app windows is off)');
  if (v.why === 'user') return t('Frame shown (your choice for this app)');
  return t('Frame shown — the app has no title bar of its own');
}
export function frameRowLabel(row) {
  const mark = row.current ? '✓ ' : '\u2003';
  return mark + (row.choice === 'on' ? t('On') : row.choice === 'off' ? t('Off') : t('Auto'));
}

// ── S2: the main windows' xpra views by app id — a satellite binds to its session's ONE view (no socket of its own) ──
const mainViews = new Map();   // app id → { view, winInfo }
const viewWaiters = new Map(); // app id → Set(fn) — satellites replayed before their main window's view exists
function announceMainView(id, entry) {
  if (entry) mainViews.set(id, entry); else mainViews.delete(id);
  for (const fn of [...(viewWaiters.get(id) || [])]) { try { fn(entry); } catch { /* one satellite's error never stops another */ } }
}
const mainWindowOf = (app, id) => [...app.wm.windows.values()].find((w) => w._desktopAppId === id && !w._desktopSatelliteWid) || null;

export function openDesktopApp(app, id, { syncId, wid = 0, title = '', intoChain, quiet = false } = {}) {
  if (typeof id !== 'string' || !id) return null;
  if (Number.isInteger(wid) && wid > 0) return openSatelliteWindow(app, id, wid, { syncId, title }); // S2: a satellite (a replay / another client)
  for (const [winId, win] of app.wm.windows) {
    if (win._desktopAppId === id && !win._desktopSatelliteWid) { if (!quiet) app.wm.revealWindow(winId, { replay: !!syncId }); return win; } // quiet (an agent's open): it stays where it is
  }
  app._hideWelcome();
  const openAt = unattendedOpen(app, quiet) ? PAGE_START : openClock();   // B-c87d (r364): the app window's open began NOW (its picture connects later); nobody on this page started it (an agent's quiet open, a boot, another device's record): the page's start
  let connectedOnce = false;   // B-c87d: only the first connect is the open's (a reconnect keeps the release's rule: the active window)
  const winInfo = app.wm.createWindow({
    title: t('Desktop app'), type: 'desktop-app', syncId, width: 900, height: 620,
    openSpec: { action: 'openDesktopApp', id }, ...(intoChain ? { intoChain } : {}), // lane e2a: the agent's browser beside its chat (app.linkPlacement)
    ...(quiet ? { quiet: true } : {}), // lane agent-window-no-steal: an agent's open never takes the focus (createWindow's asked quiet)
  });
  winInfo._desktopAppId = id;
  // round 3 A2: unseen until the first record answers — a dead record (a layout replay) closes it before it ever paints
  // …one that a record laid in its place too (row B-b8f0): no window is seen to come and go at a page's start, and a living app's comes into its place as its record answers
  winInfo.element.classList.add('desktop-app-pending');
  setTimeout(() => { if (!closed) winInfo.element.classList.remove('desktop-app-pending'); }, 3000); // a GET that never answers must not leave an invisible window
  // The viewer id is a per-SOCKET secret (2026-09-21): re-minted at every
  // (re)connect because the bridge binds it to one socket and refuses a second
  // claimant; the takeover answers with an OPAQUE tag, and that tag — never the
  // id — is what the broadcast lease carries and what `mine` compares.
  let viewerId = newViewerId();
  let myTag = null;
  winInfo._windowViewerId = viewerId;
  // x5: the pane's PUBLIC key — stable across its sockets, the only name the viewers broadcast uses for it
  const paneKey = 'pn-' + newViewerId().slice(3, 23);
  winInfo._desktopPaneKey = paneKey;
  // 2.369.156 (the grace): the pane THIS TAB's previous window of this app had (a page reload, a closed-and-reopened
  // window) rides the stream url as `prev` — inside the keeper's grace the successor keeps the seat instead of the app
  // going to another device. Per tab (sessionStorage); only a hint — it never takes a seat that is not being held.
  let prevPane = null;
  const claimPane = () => {
    const prevKey = `vibespace.desktopPane.${id}`;
    prevPane = null;
    try { prevPane = sessionStorage.getItem(prevKey); sessionStorage.setItem(prevKey, paneKey); } catch { /* storage off: no successor hint */ }
    if (prevPane === paneKey || !/^[A-Za-z0-9._-]{1,64}$/.test(prevPane || '')) prevPane = null;
  };
  claimPane();
  let seats = { known: false, active: null, viewers: [] }; // the last `desktop-app-viewers` answer for this app
  let optimistic = null;  // { state, until } — Resume here flips the pane before the answer / the broadcast

  let rec = null;
  let gone = false;
  let closed = false;       // round 3 A2: this window closed itself (its app ended) — late answers are ignored
  let exitDecided = false;  // the terminal-state verdict is taken ONCE (a lease dropping later never re-decides it)
  let closeAskedAt = 0;     // the outer ✕ asked the app (close-window) at — a second ✕ within OUTER_CLOSE_AGAIN_MS stops it
  let lease = null;        // P9b: the agent lease on this app (null = the user's own app, nothing gated)
  const sayPaced = hintPacer(WATCH_HINT_EVERY_MS); // r7: each toast sentence on its own pace (the key names the sentence)
  // seamless (round 3 lane B) — declared before the view exists (its callbacks read them)
  const lsig = winInfo._listenerCtl?.signal;
  let mainMeta = null;          // the app's main X window metadata (decorations 0 = it draws its own title bar)
  let startCenterEnding = false; // B-04da ⑤: this window already ended its file session for the Start Center
  let viewConnected = false;    // the picture is up (the verdict pauses while it is not)
  let appIconified = false;     // the app minimized itself through its own button (restoring ours tells the display)
  let seamless = { seamless: false, why: 'ssd' };
  let revealState = revealInitial(), revealTimer = null;
  let lastPointer = null;       // the last pointer point over this window (a header-bar drag continues from it)
  let idleWarned = false;
  const phoneMq = typeof matchMedia === 'function' ? matchMedia(VC_PHONE_MEDIA) : null;
  const frameKey = () => frameKeyOf(rec);
  const frameChoice = () => frameChoiceOf(appPrefs('desktopAppFrame'), frameKey());
  /** int243: the record's state only moves launching → ready → ended (a relaunch is a NEW id): an answer that says `launching`
   *  for the same start while this window already holds it past that is OLD (an HTTP answer and the ws broadcast race). */
  const staleLaunching = (r) => !!(r && rec && r.state === 'launching' && rec.state !== 'launching' && r.startedAt === rec.startedAt);
  const readyGate = async () => {
    // int243 (the E2 chrome race): a record that says `launching` is re-read here — a STALE one (an answer that lost the race
    // to the ready broadcast) must never park the view's retry loop on "Starting application…" with no picture
    if (!rec || rec.state === 'launching') { const r = await fetchJson(`/api/desktop/apps/${encodeURIComponent(id)}`); if (r && !r.error && !staleLaunching(r)) rec = r; }
    if (!rec) return { ok: false, error: t('This desktop app no longer exists') };
    if (rec.state === 'launching') return { ok: false, error: t('Starting application…') };
    if (rec.state !== 'ready') return { ok: false, error: endedText(rec) };
    return { ok: true };
  };
  /** x5: 'active' | 'blocked' | 'watch' — this pane's state (PURE paneState over the lease + the viewers broadcast). */
  const seatState = () => (browserDisplay() ? bseat.seat || 'watch' : optimistic && Date.now() < optimistic.until ? optimistic.state : paneState({ lease, myTag, active: seats.active, myPane: paneKey, known: seats.known })); // lane desktop-x-seat-browser: a browser display's seat is the BROWSER's (the bridge's word to this socket; r2: unknown ⇒ watch, never paneState's 'active')
  const applyViewOnly = () => renderSeat();
  // THE PICTURE KIND IS THE RECORD'S `stream` (never a backend id) — known once the
  // first record answers, so the view is built then; both kinds share the shell.
  let view = null;
  let appTitle = '';      // the app window's own title, from the xpra protocol ('' = none yet)
  let front = null;       // design 016 S1c: the FRONT X window when it is NOT the app's main ({wid, title} — WeChat's Moments)
  // the stream KIND the record declares; src/lib/stream-views.js answers with its view (keyed by the view module's own STREAM_KIND)
  const streamKindOf = (r) => (r && r.stream) || STATUS_KIND;
  // B-92aa (the coordinator's r1635): the relaunch fit's PLAN for the new connection's first map — { id, width, height } (CSS px),
  // from the fit's ONE computation, read once by THAT app's first connect (another app's view never takes it), null when no plan
  // exists (the first map then measures the pane, as before). r2217: ONLY A SIZE THE WINDOW TAKES — the window manager's own
  // answer (refused ⇒ none; capped ⇒ the capped), dropped when the fit applied another size or the window was resized by
  // anything else before the read (relaunchPlanHolds), and when the successor's record never answers a running app
  let relaunchPlanned = null;
  // B-a52d (主开发 r4884): THIS WINDOW's OWN PRESS in flight — { fromId, geo, at, nextId? } — what the plan is made from, kept until
  // the FIRST event that carries the successor's record plans it (planRelaunch: the answer, or the record's door), and ENDED by its
  // answer whatever it is (r5011 (a): never left to shape a later relaunch); null otherwise
  let relaunchPress = null;
  /** how large the picture is in a window that was put down before it was ever laid out (a page loaded so): laid out for the length of one look, which nothing draws. In a tab behind another, or on a phone, it is nobody's to say yet → null */
  const unseenPane = () => { const el = winInfo.element, p = view && view.pane; if (!p || el.style.display !== 'none') return null; el.style.display = ''; const size = { width: p.clientWidth, height: p.clientHeight }; el.style.display = 'none'; return size.width > 0 && size.height > 0 ? size : null; };
  const viewOpts = () => ({
    unseenPane,
    firstPane: () => { const p = relaunchPlanned; relaunchPlanned = null; if (!p || p.id !== id) return null; const el = winInfo.element; return relaunchPlanHolds({ at: p.at, fit: p.fitCss, now: { w: el.style.width, h: el.style.height }, refused: !app.wm.fitSizeFor(winInfo.id, p.ask), landed: !!p.landed }) ? { width: p.width, height: p.height } : null; },
    url: () => { viewerId = newViewerId(); winInfo._windowViewerId = viewerId; return streamUrl(`/api/desktop/${encodeURIComponent(id)}/stream`) + `?viewer=${encodeURIComponent(viewerId)}&pane=${encodeURIComponent(paneKey)}` + (prevPane ? `&prev=${encodeURIComponent(prevPane)}` : ''); }, // the ONE bridge path (test-vnc-view's census) + a fresh per-socket viewer id + the stable pane key (x5) + its predecessor (the grace)
    labels: { starting: t('Starting application…'), unavailable: t('Desktop app unavailable') },
    before: readyGate, autoReconnect: true,
    onStatus: (s) => { viewConnected = s === 'connected'; drawLost(); if (s === 'disconnected') sayNoFolder(); if (s === 'connected') { applyViewOnly(); askBrowserSeat(); } else if (bseat.seat || bseat.failed) { Object.assign(bseat, { seat: null, why: null, failed: false, refused: 0, acts: 0 }); bseat.asked++; } applySeamless(); }, // lane desktop-x-seat-browser: each socket asks its own seat
    onSeat: (v) => applyBrowserSeat(v), // r2: the bridge's own word to THIS socket (its seat, why, a refused act) — never silent
    onRefused: (v) => sayClientRefusal(v), // r6: an act the client refused itself (his wheel where a raise would take his focus) — said too
    mayFocus: () => { const first = !connectedOnce; connectedOnce = true; return app.wm.activeWindowId === winInfo.id && (!first || mayTakeKeys({ win: winInfo, since: openAt })); }, // B-c87d: the FIRST connect (the open) asks the door; a reconnect is no open (r364) · lane agent-window-no-steal: a picture that connects behind the person's work never takes the caret
  });
  const setAppIcon = (dataUrl) => {
    if (!dataUrl || !/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(dataUrl)) return;
    const img = document.createElement('img');
    img.className = 'window-app-icon';
    img.alt = '';
    img.src = dataUrl; // the .src PROPERTY — the image-overlay law
    winInfo.iconSpan.replaceChildren(img);
    winInfo._typeIcon = `<img class="window-app-icon" alt="" src="${dataUrl}">`; // the tab bar re-renders from _typeIcon; the url's alphabet was validated above
    if (winInfo._tabChain) { app.wm._renderTabBar(winInfo._tabChain); app.wm._notify(); } // the strip re-draws the tab's icon from _typeIcon (setTitleMeta is a no-op for an unchanged meta since lane badge-stale)
  };
  const ensureView = (kind) => {
    if (view) return view;
    // ONE call for every kind: each view reads the options it knows (the RFB view none of the protocol window's callbacks)
    view = viewOf(kind)(winInfo.content, { ...viewOpts(), workerUrl: workerUrlFor(id), onTitle: (text) => { appTitle = String(text || ''); render(); }, onIcon: setAppIcon, onMinSize: applyMinSize, onFixedSize: applyFixedSize, fixedFollows: () => !app.wm._mobileLayout(), onFront: (f) => { front = f && !f.main ? { wid: f.wid, title: String(f.title || '') } : null; render(); }, onSatellite: ({ wid, title }) => { openSatelliteWindow(app, id, wid, { title, beside: winInfo, fresh: true, quiet: !satelliteFocus({ agentOpened: agentOpenedRecord(rec), mainActive: app.wm.activeWindowId === winInfo.id, front: app.settings?.get('desktop.agentWindowsFront') === true }).focus }); }, onMain: onAppMain, onState: onAppState, onMoveResize: onAppMoveResize, dpi: () => (rec && Number.isInteger(rec.dpi) ? rec.dpi : 96), pictureScale: () => renderOf(rec).picture, hostPlatform: () => (rec && rec.platform) || null }) // lane D (a): the RECORD says what it was drawn at; lane xpra-mac-modifiers: the machine's platform when the record names one (none does today — unnamed = Linux) picks the modifier map;
    view.mount.classList.add('desktop-app-mount');
    winInfo._desktopAppView = view; // the raw handle the heavy suite reads (never the DOM)
    if (cap(rec, 'satellites')) announceMainView(id, { view, winInfo }); // S2: satellites replayed before this view bind to it now
    for (const el of [view.bar, view.pane]) if (el && minRo) minRo.observe(el); // the status strip's height is chrome; the pane shown again re-measures (the RFB view has no pane)
    for (const el of controls) view.addControl(el);
    // lane I: the strip never wraps — every child at its natural width on one line, the status alone flexing; the rest
    // folds into ⋯ by DESK_BAR_PRIORITY (the shell's own items never fold). One fold per view (a retarget disposes it).
    barFold?.dispose();
    const bar = view.bar;
    barFold = createBarFold(bar, {
      more: moreBtn,
      moreAlways: () => !!rec && (cap(rec, 'seamless') || cap(rec, 'scales') || shareable() || !!aboutWindowText(rec)), // xpra's own rows, lane E's share rows (a local app, every rung), or design 009's about line; read in a frame, never during this body
      items: () => [...bar.children].filter((el) => el !== moreBtn && !el.classList.contains('bar-ruler-host')).map((el, i) => ({
        key: DESK_BAR_KEY.get(el) || `shell-${i}-${String(el.className || el.tagName).split(/\s+/)[0]}`, el,
        priority: DESK_BAR_PRIORITY.get(el) || 0,
        flexMin: el.classList.contains('desktop-status') ? DESK_STATUS_MIN_PX : undefined,
      })),
      signal: winInfo._listenerCtl?.signal,
      onLayout: (v) => { winInfo._desktopBarLayout = v; }, // the raw handle the heavy census reads (never the DOM)
    });
    view.mount.appendChild(blockedEl); // x5: the overlay of a blocked pane (hidden while active / watching)
    view.mount.appendChild(xDoor); // lane desktop-x-seat-browser: a browser display's Watch door (over the picture, never over its input when held)
    // in Watch a click on the picture is a hint, never input (the view is view-only; the bridge would drop it anyway)
    view.mount.addEventListener('pointerdown', () => {
      const m = windowLiveMode({ lease, viewerTag: myTag });
      if (!m.leased || m.mine || seatState() !== 'watch') return;
      const now = Date.now();
      if (sayPaced(m.mode === 'takeover' ? 'takeover' : 'watch', now)) { showToast(m.mode === 'takeover' ? t('Another viewer holds this window') : t('Watch mode — the agent is driving; press Take over to send input'), { duration: 3500 }); }
    }, { capture: true, signal: winInfo._listenerCtl?.signal });
    // B-5ee0 ⑥ (cannot be fixed here): xpra hands its clipboard to ONE client — the first that asked, the active pane —
    // so a Watch pane never receives what the app copies, and sends nothing. Copy / paste keys in Watch SAY so.
    view.mount.addEventListener('keydown', (e) => {
      if (browserDisplay()) return; // lane desktop-x-seat-browser: a browser display's Watch says its own way (the door) — no «Take over» hint
      if (seatState() !== 'watch' || !(e.ctrlKey || e.metaKey) || !/^[cvx]$/i.test(e.key || '')) return;
      const now = Date.now();
      if (sayPaced('clipboard', now)) { showToast(t('Copy and paste reach only the window that drives the app — xpra gives its clipboard to one viewer. Take over to copy or paste here.'), { duration: 5000 }); }
    }, { capture: true, signal: winInfo._listenerCtl?.signal });
    lastSeat = null;
    applyViewOnly();
    view.setFloatingChip?.(seamless.seamless);
    return view;
  };

  // ── the app's minimum → this window's minimum (pane + chrome, viewport px → layout px) ──
  // Re-measured whenever it can change (r2, the verifier: a one-time snapshot went stale): the chrome's own size
  // (the title bar / the status strip — the UI font scale, a wrapping strip), the window becoming visible again
  // (a background tab, another desktop, a minimize: display:none measures nothing — a ResizeObserver fires when
  // it is laid out again, where the old bounded retry gave up after 20 s), and the UI scale (layout = viewport ÷ it).
  let minPane = null, minRaf = 0, fixedPane = null;
  function applyMinSize(m) { minPane = m || null; applyMinNow(); }
  function applyFixedSize(f) { fixedPane = f || null; applyMinNow(); }
  function applyMinNow() {
    if (!fixedPane && winInfo.fixedSize) { app.wm.setFixedSize(winInfo.id, null); winInfo._desktopFixedPane = null; } // the app's window is resizable again
    if (!minPane && !fixedPane) { app.wm.setMinSize(winInfo.id, null); winInfo._desktopMinPane = null; return; }
    const paneEl = view && view.pane;
    const er = winInfo.element.getBoundingClientRect(), pr = paneEl ? paneEl.getBoundingClientRect() : null;
    if (!pr || !(er.width > 0) || !(pr.width > 0)) return; // hidden: the observer below re-runs this once it is laid out
    // lane app-fit-fixed: the FIXED pane + this window's chrome (the minimum's own measure) = the window, exactly
    if (fixedPane) { winInfo._desktopFixedPane = { ...fixedPane }; app.wm.setFixedSize(winInfo.id, windowMinForPane(fixedPane, { w: er.width - pr.width, h: er.height - pr.height }, uiScale())); }
    if (!minPane) { app.wm.setMinSize(winInfo.id, null); winInfo._desktopMinPane = null; return; }
    const min = windowMinForPane(minPane, { w: er.width - pr.width, h: er.height - pr.height }, uiScale());
    winInfo._desktopMinPane = { ...minPane }; // the raw handle the heavy suite reads
    app.wm.setMinSize(winInfo.id, min);
  }
  const scheduleMin = () => { if ((!minPane && !fixedPane) || minRaf) return; minRaf = requestAnimationFrame(() => { minRaf = 0; applyMinNow(); }); };
  const minRo = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(scheduleMin) : null;
  minRo?.observe(winInfo.element); minRo?.observe(winInfo.titleBar);
  window.addEventListener('vs:ui-scale', scheduleMin, { signal: winInfo._listenerCtl?.signal });

  // ── x5: the BLOCKED overlay (the terminal's "Resume here", house classes) ──
  const blockedEl = document.createElement('div'); blockedEl.className = 'term-blocked-overlay desktop-app-blocked'; blockedEl.style.display = 'none';
  const blockedTitle = document.createElement('div'); blockedTitle.className = 'desktop-app-blocked-title';
  const blockedMsg = document.createElement('div'); blockedMsg.className = 'term-blocked-msg'; blockedMsg.textContent = t('Active on another client');
  const resumeBtn = document.createElement('button'); resumeBtn.type = 'button'; resumeBtn.className = 'term-blocked-btn desktop-app-resume'; resumeBtn.textContent = t('Resume here');
  resumeBtn.title = t('Make this window the active one — the other client is blocked until it resumes');
  blockedEl.append(blockedTitle, blockedMsg, resumeBtn);
  // ── lane desktop-x-seat-browser (ONE PERSON, ONE SEAT, 2026-10-30 — the owner: «桌面模式打开从一开始就无法交互»): a BROWSER
  // DISPLAY's pane is seated by the browser, never this window's election (MEASURED: it believed itself active, sent every click
  // and the bridge cut them all — a silent watch). r2 (acceptance r1): its seat is the BRIDGE's word to this socket (`onSeat`,
  // in-band; GET browser-seat at every (re)connect and digest change until it speaks; a failed answer = WATCH, said — never
  // 'active' by default): 'input' while the person browses that browser himself and this is his ELECTED pane — the view keeps
  // Watch's picture and sends his keys and pointer, which reach HIS window only (Chrome's own dialogs over it — a passkey
  // prompt, a print dialog — included; never a size, never an agent's window); else 'watch', SAID over the picture with who
  // uses it and the way, the door's label IS its act (deskDoorAct): Browse yourself (his own tab — browse-yourself's road;
  // none on a conversation's temporary browser, said why) or, his other pane holding the seat, Use it here.
  const bseat = { seat: null, why: null, asked: 0, failed: false, refused: 0, acts: 0 };
  const browserDisplay = () => !!rec && rec.kind === 'display-for-browser' && !!rec.forBrowser;
  const xDoor = document.createElement('div'); xDoor.className = 'desktop-app-xseat'; xDoor.style.display = 'none'; xDoor.setAttribute('role', 'status');
  const xDoorText = document.createElement('span'); xDoorText.className = 'desktop-app-xseat-text';
  const xDoorBtn = document.createElement('button'); xDoorBtn.type = 'button'; xDoorBtn.className = 'file-tool-btn desktop-app-xseat-take';
  xDoor.append(xDoorText, xDoorBtn);
  const setBrowserSeat = (seat, why, { failed = false } = {}) => {
    bseat.seat = seat === 'input' ? 'input' : 'watch'; bseat.why = why || null; bseat.failed = failed;
    winInfo._desktopBrowserSeat = bseat.seat; winInfo._desktopBrowserSeatWhy = bseat.failed ? 'unread' : bseat.why; // the raw handles the heavy suite reads (never the DOM)
    renderSeat();
  };
  const askBrowserSeat = async () => {
    if (!browserDisplay() || !viewConnected) return;
    const n = ++bseat.asked;
    const r = await fetchJson(`/api/desktop/apps/${encodeURIComponent(id)}/browser-seat?viewer=${encodeURIComponent(viewerId)}`);
    if (closed || n !== bseat.asked) return;
    if (!r || r.error || !r.seat) setBrowserSeat('watch', null, { failed: true }); // FAIL 3: an unread seat is WATCH, said — never 'active'
    else setBrowserSeat(r.seat, r.why);
  };
  /** r6 (acceptance r5 MINOR 1): his wheel over a window of his that another may cover in X while another window of his holds his
   *  focus — the client sent nothing (a raise would move his keys off his own dialog): said, on its own pace (r7: never silenced by
   *  the bridge's refusal toast, never silencing it). */
  const sayClientRefusal = (v) => {
    if (!v || v.code !== 'click-first' || !browserDisplay() || bseat.seat !== 'input') return;
    const now = Date.now();
    if (sayPaced('click-first', now)) { showToast(t('Click your window first — another window is over it there, so the scroll would land in that one'), { duration: 3500 }); }
  };
  /** The bridge's word (in-band, this socket's own): the seat, why it watches, a refused act — said once per act. */
  const applyBrowserSeat = (v) => {
    if (!v || !browserDisplay()) return;
    bseat.asked++; // a GET still in flight is older than this word
    const more = (Number(v.acts) || 0) > bseat.acts; // r3: a refused ACT (his press, his key) — a pointer passing by is told too, never toasted
    bseat.refused = Number(v.refused) || 0; bseat.acts = Number(v.acts) || 0;
    setBrowserSeat(v.seat, v.why || null);
    if (more && bseat.seat === 'input') {
      const now = Date.now();
      if (sayPaced('not-your-window', now)) { showToast(t('Only your own window takes your clicks and keys here — the agents\' windows are view only'), { duration: 3500 }); }
    }
  };
  /** The conversations on this browser now (the digest's holder rows, by this client's names) — who the Watch sentence names. */
  const browserUsers = () => ((app._browserProfiles && app._browserProfiles.leases) || []).filter((l) => l && l.profileId === rec.forBrowser && !l.human).map((l) => app.conversationNameOf?.(l.browserKey) || '').filter(Boolean);
  const browserHuman = () => ((app._browserProfiles && app._browserProfiles.leases) || []).some((l) => l && l.profileId === rec.forBrowser && l.human);
  let doorAct = null;
  const renderBrowserDoor = () => {
    const bd = !!view && browserDisplay();
    const st = bd ? bseat.seat || 'watch' : null;
    xSeatChip.style.display = st === 'input' ? '' : 'none';
    const on = bd && st === 'watch';
    xDoor.style.display = on ? '' : 'none';
    if (!on) return;
    doorAct = null;
    if (bseat.failed) xDoorText.textContent = t('View only — this window\'s seat could not be read; it is asked again when it reconnects');
    else if (bseat.why === 'other-window') { xDoorText.textContent = t('View only — your other window holds your seat on this browser'); doorAct = 'take'; }
    else {
      const prof = ((app._browserProfiles && app._browserProfiles.profiles) || []).find((x) => x && x.id === rec.forBrowser) || null; // a NAMED profile — a conversation's temporary browser is not one
      const a = deskDoorAct({ profile: prof, human: browserHuman() });
      const names = browserUsers();
      if (!a.act) xDoorText.textContent = t('View only — this is a conversation\'s temporary browser: only its agent uses it, it cannot be browsed yourself');
      else { doorAct = a.act; xDoorText.textContent = names.length === 1 ? t('View only — this browser is used by the agent of «{name}»; browse it yourself to act in your own window here', { name: names[0] }) : names.length > 1 ? t('View only — this browser is used by the agents of {n} conversations; browse it yourself to act in your own window here', { n: names.length }) : t('View only — browse this browser yourself to act in your own window here'); }
    }
    xDoorBtn.style.display = doorAct ? '' : 'none';
    xDoorBtn.textContent = doorAct === 'take' ? t('Use it here') : doorAct === 'open' ? t('Open your browsing window') : t('Browse yourself');
    xDoorBtn.title = doorAct === 'take' ? t('Make this window the one your clicks and keys reach this browser through — your other window then only watches') : t('Open your own tab in this browser — your clicks and keys then reach your window here; the agents keep working in theirs');
    xDoorBtn.dataset.act = doorAct || '';
  };
  /** «Use it here»: THIS pane's socket takes his seat (his other panes — a copy the layout synced to another client too — watch). */
  const takeSeatHere = () => fetchJson(`/api/desktop/apps/${encodeURIComponent(id)}/browser-seat`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ viewerId }) });
  xDoorBtn.onclick = async () => {
    const pid = rec && rec.forBrowser;
    if (!pid) return;
    if (doorAct === 'take') {
      const r = await takeSeatHere();
      if (!r || r.error) showToast((r && r.error) || t('server unreachable'), { type: 'error', duration: 5000 });
      return;
    }
    if ((doorAct === 'browse' || doorAct === 'open') && typeof app.browseYourself === 'function') {
      await takeSeatHere(); // the press is his act in THIS window: its pane holds his seat once he browses (MEASURED in test-browser-x-picture ⑥: a synced copy on another client connected later and, the newest, took it)
      const p = ((app._browserProfiles && app._browserProfiles.profiles) || []).find((x) => x && x.id === pid);
      app.browseYourself(pid, { label: (p && p.label) || '' }); // browse-yourself's own road: his own tab — the seat follows (human-start re-seats this display, the bridge tells this socket)
    }
  };
  let lastSeat = null;
  // THE APP'S NAME (LOW-2, 2.369.156): an active / watching pane names the app by its LIVE protocol title (xpra) and
  // the record's otherwise; a BLOCKED pane has no protocol session (or only the last title it saw before the cut),
  // so the RECORD's title — the keeper re-reads it from X while a blocked pane exists — comes first. The launch label
  // only when neither exists. Peer-controlled text: it reaches the page through textContent / setTitle only.
  const titleText = () => (seatState() === 'blocked' ? (rec && rec.appTitle) || appTitle : appTitle || (rec && rec.appTitle)) || (rec && rec.label) || t('Desktop app');
  /** Applies this pane's state to the view: the overlay, the mode (input / geometry / fit), the reconnect of a cut pane. */
  function renderSeat() {
    if (!view) return;
    applySeamless(); // the lease / the seat are verdict inputs
    const st = seatState();
    renderBrowserDoor(); // lane desktop-x-seat-browser: Watch is said (who + the way), the seat held is said
    if (rec) render(); else blockedTitle.textContent = titleText(); // the title bar + the overlay follow the seat (the name's source depends on it) — peer-controlled text, never markup
    if (st === lastSeat) return;
    lastSeat = st;
    const blocked = st === 'blocked';
    blockedEl.style.display = blocked ? '' : 'none';
    view.mount.classList.toggle('desktop-app-is-blocked', blocked);
    if (typeof view.setMode === 'function') view.setMode(st);
    else if (typeof view.setViewOnly === 'function') view.setViewOnly(st !== 'active');
    // a pane the bridge cut (another client resumed) reconnects at once as a blocked viewer — it must stay seated to be re-elected
    if (rec && rec.state === 'ready' && !gone && view.wanted && view.state !== 'connected' && view.state !== 'connecting' && view.state !== 'starting') view.connect();
  }
  // lane live-input-under-load: Resume here names THIS pane's socket (its viewer id) — asked only once that socket is SEATED
  // (the viewers broadcast lists the pane: PURE paneSeated). A press that beat the pane's own socket was refused no_viewer
  // and the pane then joined as a blocked viewer and stayed so (measured: three other clients attached first, 2-cpu load).
  let seatWaits = [];
  const whenSeated = (ms) => (paneSeated(seats, paneKey) ? Promise.resolve(true) : new Promise((resolve) => {
    const w = { resolve, timer: setTimeout(() => { seatWaits = seatWaits.filter((x) => x !== w); resolve(false); }, Math.max(0, ms)) };
    seatWaits.push(w);
  }));
  const applyViewers = (v) => {
    if (!v || v.id !== id) return;
    seats = { known: true, active: v.active == null ? null : String(v.active), viewers: Array.isArray(v.viewers) ? v.viewers : [] };
    winInfo._desktopSeats = seats; // the raw handle the heavy suite reads (never the DOM)
    renderSeat();
    if (seatWaits.length && paneSeated(seats, paneKey)) for (const w of seatWaits.splice(0)) { clearTimeout(w.timer); w.resolve(true); }
  };
  resumeBtn.onclick = async () => {
    const at = openClock();   // B-c87d: «Resume here» began NOW; the lease answers later
    const until = Date.now() + RESUME_WAIT_MS;
    optimistic = { state: 'active', until };
    renderSeat(); // the overlay goes NOW — the takeover never waits for the broadcast echo
    if (view && view.state !== 'connected' && view.state !== 'connecting' && view.state !== 'starting') view.connect();
    await whenSeated(until - Date.now()); // the pane's own socket seated (a socket still opening — or reopened just now — is not yet a viewer)
    if (closed) return;
    const r = await fetchJson(`/api/desktop/apps/${encodeURIComponent(id)}/viewers/takeover`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ viewerId }) });
    optimistic = null;
    if (!r || r.error) { showToast(r?.error || t('Could not resume here'), { type: 'error' }); renderSeat(); return; }
    if (r.lease && r.lease.takenBy && r.lease.takenBy.tag) myTag = String(r.lease.takenBy.tag);
    if (r.lease !== undefined) lease = r.lease || null;
    applyViewers(r.viewers); renderLease();
    lateFocus(view, { win: winInfo, since: at });   // B-c87d: the keys only if the person did nothing elsewhere while the lease came back
  };

  // ── the bar: backend rung, CPU/RSS, idle countdown, Keep running, Stop ──
  // design 009 §B2: the backend and memory chips are never shown — their words are the ⋯'s "About this window" line; they
  // stay in the DOM (display none = absent for the fold) as the facts the heavy suites read
  const backendChip = document.createElement('span'); backendChip.className = 'desktop-app-chip desktop-app-chip-backend'; backendChip.style.display = 'none';
  const hostChip = document.createElement('span'); hostChip.className = 'desktop-app-chip desktop-app-chip-host'; // lane C2: which machine the app runs on (a paired one only)
  const scaleChip = document.createElement('span'); scaleChip.className = 'desktop-app-chip desktop-app-chip-scale'; // HiDPI: the app's scale, fixed at launch; lane D: a CONTROL (role=button) whenever the window can relaunch
  // lane e2b (design-agent-browser-v2 §E2.2): "1920×1080 (pinned)" — the X window is that size, the picture scales to the pane; a CONTROL (the Pin size… rows)
  const pinChip = document.createElement('span'); pinChip.className = 'desktop-app-chip desktop-app-chip-pin is-control'; pinChip.setAttribute('role', 'button'); pinChip.tabIndex = 0; pinChip.setAttribute('aria-haspopup', 'menu');
  pinChip.title = t('Pinned: the app draws at exactly this many pixels and the picture scales to the window — click to change it');
  const fitChip = document.createElement('span'); fitChip.className = 'desktop-app-chip desktop-app-chip-fit'; // P8-2 x4: names a display that cannot follow the window
  fitChip.title = t('This rung’s display cannot resize: the app is fitted to the fixed framebuffer and scaled in the browser. With TigerVNC (Xvnc) the display follows the window.');
  const liveChip = document.createElement('span'); liveChip.className = 'desktop-app-chip desktop-app-chip-live';
  const idleChip = document.createElement('span'); idleChip.className = 'desktop-app-chip desktop-app-chip-idle';
  const keepBtn = document.createElement('button'); keepBtn.className = 'file-tool-btn'; keepBtn.style.cssText = 'width:auto;padding:0 8px;font-size:10px';
  keepBtn.textContent = t('Keep running'); keepBtn.title = t('Never stop this app for being idle');
  const stopBtn = document.createElement('button'); stopBtn.className = 'file-tool-btn desktop-app-stop'; stopBtn.style.cssText = 'width:auto;padding:0 8px;font-size:10px';
  stopBtn.textContent = t('Stop'); stopBtn.title = t('Stop this application and its display');
  // ── P9b: the window-live controls (shown only while an agent holds the lease) ──
  const originChip = document.createElement('span'); originChip.className = 'desktop-app-chip desktop-app-chip-origin';
  originChip.textContent = t('VibeSpace-started window'); originChip.title = t('This window runs on a display VibeSpace started — an agent may act in it only while you share it with that agent. Your own desktop is never listed or addressable.');
  const agentChip = document.createElement('span'); agentChip.className = 'desktop-app-chip desktop-app-chip-agent';
  const modeBadge = document.createElement('span'); modeBadge.className = 'browser-live-mode';
  const takeBtn = document.createElement('button'); takeBtn.className = 'file-tool-btn browser-live-mode-btn'; takeBtn.textContent = t('Take over');
  const handBtn = document.createElement('button'); handBtn.className = 'file-tool-btn browser-live-handback'; handBtn.textContent = t('Hand back'); handBtn.title = t('Hand back to the agent');
  // round 3 A3: the ⋯ button — the window's own menu (Scale ▸ today); the same rows ride the title-bar / taskbar menu
  // lane I: the ⋯ is ALSO the strip's overflow — shown while anything is folded (bar-fold.js owns its `bar-folded` class)
  const moreBtn = moreButton(); moreBtn.classList.add('bar-folded');
  // lane E: "Shared with N · <mode>" — a click opens the share dialog (a button: it does something)
  const shareChip = document.createElement('button'); shareChip.type = 'button'; shareChip.className = 'desktop-app-chip desktop-app-chip-share'; shareChip.style.display = 'none';
  // lane desktop-x-seat-browser: the seat HELD, said — he browses this browser himself, so this picture takes his input
  const xSeatChip = document.createElement('span'); xSeatChip.className = 'desktop-app-chip desktop-app-chip-xseat'; xSeatChip.style.display = 'none';
  xSeatChip.textContent = t('You are browsing it'); xSeatChip.title = t('You browse this browser yourself, so your clicks and keys reach your own window here — Chrome\'s own windows over it included (a passkey prompt, a print dialog); the agents\' windows are view only');
  const controls = [originChip, agentChip, modeBadge, takeBtn, handBtn, xSeatChip, shareChip, hostChip, backendChip, scaleChip, pinChip, fitChip, liveChip, idleChip, keepBtn, stopBtn, moreBtn];
  // lane I: THE STRIP'S FOLD PRIORITIES (src/lib/live-bar-layout.js; the live view's rule): the picture shell's own items
  // (status — the ONE flexible item —, Paste, Reconnect, the copy chip + hint) and the mode badge + Take over / Hand
  // back never fold (0); the holder chip and, lane E, the share chip 2 (who may see this window — its words also ride the ⋯ as a fact); the origin marker and the fact chips 3 (the machine chip of a paired-machine app, 2.369.178, is one); Keep running / Stop 4 (both are
  // rows of this ⋯ menu already). Equal priorities fold right-to-left.
  const DESK_BAR_PRIORITY = new Map([[agentChip, 2], [xSeatChip, 2], [shareChip, 2], [originChip, 3], [hostChip, 3], [backendChip, 3], [scaleChip, 3], [pinChip, 3], [fitChip, 3], [liveChip, 3], [idleChip, 3], [keepBtn, 4], [stopBtn, 4]]);
  const DESK_BAR_KEY = new Map([[originChip, 'origin'], [agentChip, 'agent'], [xSeatChip, 'xseat'], [modeBadge, 'badge'], [takeBtn, 'take'], [handBtn, 'handback'], [shareChip, 'share'], [hostChip, 'host'], [backendChip, 'backend'], [scaleChip, 'scale'], [pinChip, 'pin'], [fitChip, 'fit'], [liveChip, 'live'], [idleChip, 'idle'], [keepBtn, 'keep'], [stopBtn, 'stop']]);
  let barFold = null;
  // the badge's words come from the PURE tables; t() needs the literal keys below to be extractable
  void [t('Agent is driving'), t('You are driving — agent asked to pause'), t('Another viewer is driving — agent asked to pause'), t('You are driving'), t('Another viewer is driving'), t('Agent is driving, sees it live'), t('The agent sees this window live, every change of it, until it stops, you take over, or you take the share back')];
  const liveChanged = new Set();   // B-47aa U1 (r6321): who redraws when the lease moves (the fill panel's Take over)
  const renderLease = () => {
    for (const fn of liveChanged) { try { fn(); } catch { /* the listener's own */ } }   // B-47aa U1 (r6321): the fill panel's Take over follows the lease
    const m = windowLiveMode({ lease, viewerTag: myTag });
    const show = m.leased;
    for (const el of [originChip, agentChip, modeBadge]) el.style.display = show ? '' : 'none';
    // lane I: ONE toggle, as on the live view — Take over while the agent drives, Hand back while a human does
    takeBtn.style.display = show && m.mode !== 'takeover' ? '' : 'none';
    handBtn.style.display = show && m.mode === 'takeover' ? '' : 'none';
    if (!show) { winInfo.content.classList.remove('window-live-driving'); applyViewOnly(); return; }
    const who = lease.sessionName || lease.sessionId || '';
    agentChip.textContent = m.orphaned ? t('Agent gone: {name}', { name: who }) : t('Agent: {name}', { name: who });
    agentChip.title = m.orphaned ? t('The session that held this window is no longer live — the lease is free for the next agent') : t('The agent session holding this window (one holder per window)');
    const seen = windowStreamBadge({ ...m, streaming: lease.streaming });   // lane window-frames: the agent is streamed this window — said where it is said that it drives
    modeBadge.textContent = t(shortModeBadge(m)); if (seen) modeBadge.textContent = t(seen.short); // lane I: the short words on the strip, the full sentence in the tooltip
    // lane e2c: the reach record's mode (the agent's `--mode` / `vibespace-window mode`, or auto's resolution) in the tooltip
    const how = reachView ? (reachView.mode !== 'auto' ? reachView.mode : (reachView.resolved && reachView.resolved.mode) || null) : null;
    modeBadge.title = t(windowModeBadge({ ...m, how })) + (seen ? `\n${t(seen.full)}` : '');
    modeBadge.classList.toggle('takeover', m.mode === 'takeover' && m.mine);
    modeBadge.classList.toggle('other', m.mode === 'takeover' && !m.mine);
    takeBtn.classList.toggle('active', m.mine);
    takeBtn.disabled = m.mode === 'takeover' && !m.mine;
    takeBtn.title = m.mode === 'takeover' && !m.mine ? t('Another viewer holds this window') : t('Take over this window — the agent’s actions are refused and nothing is injected until you hand back');
    winInfo.content.classList.toggle('window-live-driving', m.mine);
    applyViewOnly();
  };
  const applyLease = (next) => {
    const prev = lease; lease = next || null;
    const tr = leaseTransition(prev, lease, myTag);
    if (tr === 'took-over') showToast(t('You are driving this window directly — the agent is not injecting until you hand back'), { duration: 4000 });
    else if (tr === 'handed-back') showToast(t('Control handed back to the agent'), { duration: 3500 });
    else if (tr === 'lapsed') showToast(t('Your takeover lapsed (no input) — the agent is driving again'), { duration: 5000 });
    else if (tr === 'other-took' && !takingNow) showToast(t('Another viewer took over this window'), { duration: 3500 });   // r6436 (8): this page's own Take over in flight (its tag not yet known) is never «another viewer»
    renderLease(); render();
  };
  let takingNow = false;   // r6436 (8): this page's Take over is in flight — the lease's broadcast can arrive before its answer names the tag
  takeBtn.onclick = async () => {
    const at = openClock();   // B-c87d: «Take over» began NOW; the lease answers later
    const m = windowLiveMode({ lease, viewerTag: myTag });
    if (m.mine) return;
    takingNow = true;
    let r;
    try { r = await fetchJson(`/api/desktop/apps/${encodeURIComponent(id)}/takeover`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ viewerId }) }); } finally { takingNow = false; }
    if (!r || r.error) { showToast(r?.error || t('Could not take over'), { type: 'error' }); return; }
    myTag = r.lease && r.lease.takenBy && r.lease.takenBy.tag ? String(r.lease.takenBy.tag) : null; // my takeover's public name — the only way this pane learns it
    if (r.viewers) applyViewers(r.viewers); // x5: the human who took over is the ACTIVE viewer
    applyLease(r.lease); lateFocus(view, { win: winInfo, since: at });   // B-c87d
  };
  handBtn.onclick = async () => {
    const r = await fetchJson(`/api/desktop/apps/${encodeURIComponent(id)}/handback`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ viewerId }) });
    if (!r || r.error) { showToast(r?.error || t('Could not hand back'), { type: 'error' }); return; }
    applyLease(r.lease); myTag = null;
  };
  const render = () => {
    if (!rec) return;
    const label = titleText(); // the app window's own title — xpra's protocol names it, on a keeper-fitted rung (and for a blocked xpra pane) the record does — else the label
    const named = front && front.title && seatState() !== 'blocked' ? `${label} · ${front.title}` : label; // design 016 S1c: "微信 · 朋友圈" while an app's second window is in front (the taskbar follows setTitle)
    app.wm.setTitle(winInfo.id, hostTitleText(lease ? t('{label} — agent window', { label: named }) : named, rec));
    const hc = hostChipText(rec); hostChip.textContent = hc; hostChip.style.display = hc ? '' : 'none';
    // lane e2a r3 (verify r1 #11): the AGENT's own browser says so (and whose) — every other window keeps its words
    const ab = agentBrowserText(rec); originChip.textContent = ab || t('VibeSpace-started window'); originChip.classList.toggle('desktop-app-chip-agent-browser', !!ab);
    hostChip.classList.toggle('is-offline', rec.state === 'unknown-host-offline');
    hostChip.title = rec.state === 'unknown-host-offline' ? t('The machine this app runs on is not answering — the app may still be running there; the window reconnects when it returns') + (rec.hostError ? ` (${rec.hostError})` : '') : '';
    blockedTitle.textContent = label; // x5: the overlay names the app (textContent — the title is peer-controlled)
    backendChip.textContent = backendChipText(rec);
    backendChip.title = rec.fallbackWhy ? t('Backend: {backend} — fell back because {why}', { backend: rec.backend, why: rec.fallbackWhy }) : t('Backend: {backend}', { backend: rec.backend || '' });
    if (cap(rec, 'crispText')) backendChip.title += ' — ' + t('xpra streams each app window as pixels; text stays crisp at your screen’s scale');
    const sc = scaleChipText(rec); scaleChip.textContent = sc; scaleChip.style.display = sc ? '' : 'none';
    applyScaleChipControl(sc);
    winInfo._desktopAppCaps = rec.caps || null; // the window-menu rows read the cells (Scale ▸ / Show window frame ▸)
    app._mobileNav?.bar?.update?.(); // the regular bar's ⋯ stands for the rows these facts make (caps; keep / stop read rec.state)
    barFold?.schedule(); // lane I: bar-fold.js decides the ⋯ — shown for xpra (Show window frame ▸ / Scale ▸), for a shareable app on EVERY rung (lane E: Share with agent… / Ask an agent…) and while anything is folded
    const ft = fitChipText(rec); fitChip.textContent = ft; fitChip.style.display = ft ? '' : 'none';
    // lane e2b: the record's pin — the chip, and the view re-fits IN PLACE (every showing client hears the broadcast; no re-create)
    const pt = pinChipText(rec.pin, resolveLang()); pinChip.textContent = pt; pinChip.style.display = pt ? '' : 'none';
    view?.setPin?.(pinOf(rec.pin));
    liveChip.textContent = liveChipText(rec); liveChip.style.display = 'none'; // design 009 §B2: said by the ⋯'s about line
    liveChip.title = rec.live && rec.live.over ? String(rec.live.over) : ''; // the keeper's report (never a stop) — the sentence names the metric
    const it = idleChipText(rec); idleChip.textContent = it; idleChip.style.display = it ? '' : 'none';
    keepBtn.style.display = rec.state === 'ready' && rec.idleTimeoutMs > 0 ? '' : 'none';
    stopBtn.style.display = rec.state === 'ready' || rec.state === 'launching' ? '' : 'none';
    if (rec.state === 'exited' || rec.state === 'failed') {
      if (!gone) { gone = true; view?.disconnect(); }
      view?.setStatus(endedText(rec), { error: rec.state === 'failed', reconnect: false });
      if (rec.quickExit && !rec.stoppedBy) showQuickExit();
    }
    drawLost();
    pokeSatellites(); // S2: their titles carry this window's name (and the agent / machine words)
  };
  /** A picture whose file is gone (`pictureGone`): over the empty pane the window says what happened and what to do; a pane that still shows
   *  the app is told once, while the work in it can still be saved. The file made again (beside a display it is) ⇒ the picture comes back. */
  let lostPanel = null, lostTold = false;
  const drawLost = () => {
    const gone1 = !!rec && rec.state === 'ready' && rec.pictureGone === true, lost = gone1 && !viewConnected;
    if (gone1 && viewConnected && !lostTold) { lostTold = true; showToast(olderPictureText(rec), { type: 'warn' }); }
    if (lost === !!lostPanel) return;
    if (lost) {
      lostPanel = document.createElement('div'); lostPanel.className = 'desktop-app-quick-exit desktop-app-picture-gone';
      const p = document.createElement('p'); p.className = 'desktop-app-quick-exit-text'; p.textContent = olderPictureText(rec); lostPanel.appendChild(p);
      view?.disconnect(); view?.setStatus(t('No picture'), { error: true, reconnect: false }); (view?.mount || winInfo.content).appendChild(lostPanel);
    } else { lostPanel.remove(); lostPanel = null; if (rec && rec.state === 'ready' && !viewConnected) view?.connect(); }
  };
  /** a paired machine's picture that found no folder at THIS end: the machine is there, so its window does not leave it at «lost» */
  const sayNoFolder = async () => {
    if (!rec || !rec.hostId || rec.hostId === 'local') return;
    const r = await fetchJson(`/api/desktop/machine-desktop/last-close?app=${encodeURIComponent(id)}`), c = r && !r.error ? r.close : null;
    if (c && c.code === 'no-picture-folder' && !viewConnected && !closed) view?.setStatus(`${t('Connection lost')} — ${t(closeWordsKey(c.code))}`, { error: true, reconnect: true });
  };
  /** lane app-launch-singleton (fleet inc-mv7hxc2n-2cvr): a launch whose app ended as it started (the keeper's `quickExit`) —
   *  the window SAYS so over its empty pane (never a blank window that blinks shut) and, when the same app still runs,
   *  offers THAT one (the attach door: its own window); "Close this window" is the person's. */
  let quickPanel = null;
  const showQuickExit = () => {
    if (quickPanel || !rec || !rec.quickExit) return;
    const q = rec.quickExit;
    quickPanel = document.createElement('div'); quickPanel.className = 'desktop-app-quick-exit';
    const said = document.createElement('p'); said.className = 'desktop-app-quick-exit-text'; said.textContent = quickExitText(rec, titleText());
    const acts = document.createElement('div'); acts.className = 'desktop-app-quick-exit-acts';
    if (q.running) {
      const o = document.createElement('button'); o.type = 'button'; o.className = 'btn-create desktop-app-quick-exit-open';
      o.textContent = q.runningDisplay ? t('Open the one running on {display}', { display: q.runningDisplay }) : t('Open the running one');
      o.onclick = () => { app.openDesktopApp(q.running); app.wm.closeWindow(winInfo.id); };
      acts.appendChild(o);
    }
    const c = document.createElement('button'); c.type = 'button'; c.className = 'desktop-app-quick-exit-close'; c.textContent = t('Close this window');
    c.onclick = () => app.wm.closeWindow(winInfo.id);
    acts.appendChild(c);
    quickPanel.append(said, acts);
    if (getComputedStyle(winInfo.content).position === 'static') winInfo.content.style.position = 'relative';
    winInfo.content.appendChild(quickPanel);
  };
  /** S2: what a satellite of this window reads — its full title, the seamless context, the app key — and the poke. */
  const pokeSatellites = () => { for (const w of app.wm.windows.values()) if (w._desktopAppId === id && w._desktopSatelliteWid) w._desktopSatelliteRender?.(); };
  winInfo._desktopAppName = () => titleText();
  // the machine rename's follow (主开发 r11541 G5): an app of a renamed machine reads the new name in its title and chip at once (the record's
  // label is the keeper's, read at each list — the next record agrees)
  winInfo._onHostRenamed = (r) => { if (!rec || rec.hostId !== r.hostId) return; rec.hostLabel = r.to; render(); };
  winInfo._desktopSatelliteTitle = (title) => { const label = titleText(), named = title ? `${label} · ${title}` : label; return rec ? hostTitleText(lease ? t('{label} — agent window', { label: named }) : named, rec) : named; };
  winInfo._desktopAppKey = () => frameKey();
  /** round 3 A2: a record in a terminal state, decided ONCE (exitCloseVerdict): close this window with a toast, or keep it
   *  (failed / a lease / a window still on the display) with the ended sentence. `first` = the first GET answered (the
   *  window has not painted: a replayed dead record opens nothing). Returns true when the window closed. */
  function decideExit(r) {
    if (closed) return true;
    if (exitDecided || !r || (r.state !== 'exited' && r.state !== 'failed')) return false;
    exitDecided = true;
    const v = exitCloseVerdict(r, { leased: !!lease });
    winInfo._desktopExitVerdict = v; // the raw handle the heavy suite reads
    if (!v.close) return false;
    const name = (appTitle || r.appTitle || r.label || '');
    closed = true;
    showToast(exitToastText(r, name), { duration: 3500 });
    app.wm.closeWindow(winInfo.id); // programmatic: never vetoed; the layout autosave carries the removal to the other clients
    return true;
  }
  const reveal = () => winInfo.element.classList.remove('desktop-app-pending');
  const applyRecord = (r) => {
    if (closed || followReplacement(r) || decideExit(r)) return;
    reveal();
    planRelaunch(r); // B-a52d: the successor of this window's own press, met here FIRST (the broadcast's follow): planned and fitted before its view connects
    rec = r; ensureView(streamKindOf(r)); render();
    // the keeper's answer is the fact: ready (just came up, or ADOPTED after a
    // restart) and the picture is not up ⇒ connect; the view's own ladder
    // covers a dropped transport in between
    if (r.state !== 'ready' || gone) return;
    if (view.state !== 'connected' && view.state !== 'connecting' && view.state !== 'starting') view.connect();
  };
  const refetch = async () => { const r = await fetchJson(`/api/desktop/apps/${encodeURIComponent(id)}`); if (closed) return; if (r && !r.error) applyRecord(r); else if (r && r.code === 'not-found') forgotten(); };
  /** The keeper forgot this record (pruned history): nothing to show — the window goes with a toast (never a dead shell). */
  const forgotten = () => { if (closed) return; closed = true; showToast(t('This desktop app no longer exists'), { duration: 3500 }); app.wm.closeWindow(winInfo.id); };

  keepBtn.onclick = async () => {
    const r = await fetchJson(`/api/desktop/apps/${encodeURIComponent(id)}/keep-alive`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    if (!r || r.error) { showToast(r?.error || t('Could not change the idle timeout'), { type: 'error' }); return; }
    applyRecord(r); showToast(t('This app will keep running until you stop it'));
  };
  const stopApp = async () => {
    stopBtn.disabled = true;
    const r = await stopDesktopApp(id, { name: titleText() }); // B-04da ④: LibreOffice is asked to quit first (its save prompt); "stop anyway" is the person's
    stopBtn.disabled = false;
    if (!r) return;
    applyRecord(r); // exited + stoppedBy ⇒ the window closes (exitCloseVerdict) — here AND on every other client from the broadcast
  };
  stopBtn.onclick = stopApp;

  // ── round 3 A2: the OUTER ✕ asks the app (close-window to its main window); a second ✕ within 5 s is the Stop ──
  winInfo.onCloseRequest = () => {
    const now = Date.now();
    const v = outerCloseVerdict({
      state: rec ? rec.state : null, perWindow: cap(rec, 'perWindow'), seat: seatState(), leased: !!lease, holders: rec ? Number(rec.holders) || 0 : 0, // lane browser-display-holders: a browser the agents hold — the ✕ closes this view only
      connected: !!view && view.state === 'connected', mainWid: view && view.client ? view.client.mainWid : 0, frontWid: front ? front.wid : 0, askedAt: closeAskedAt, now,
    });
    winInfo._desktopCloseVerdict = v; // the raw handle the heavy suite reads
    if (v.act === 'close') return true;
    if (v.act === 'stop') { closeAskedAt = 0; stopApp(); return false; }
    if (v.act === 'ask-front') return !view.closeFront(); // S1c: the app's second window (WeChat's Moments) closes — the app and this window stay; a refused packet = today's pane-only close
    // int267 seam (the guard-programmatic-not-the-press law): a person's own close is never a failed launch — the record is
    // stamped `closeAskedAt` BEFORE close-window is sent (a bounded wait: a slow hub never holds the ✕), so the exit that
    // answers it closes this window, with no "exited right after it started" sentence and no notice (quickExitVerdict asked)
    closeAskedAt = now;
    const stamped = fetchJson(`/api/desktop/apps/${encodeURIComponent(id)}/close-asked`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }).catch(() => null);
    Promise.race([stamped, new Promise((r) => setTimeout(r, CLOSE_STAMP_WAIT_MS))]).then(() => {
      if (closed) return;
      if (!view || !view.closeApp()) { closeAskedAt = 0; closed = true; app.wm.closeWindow(winInfo.id); return; } // the socket refused the packet: today's pane-only close, never a dead button
      showToast(t('Asked {app} to close — no agent is using it, so pressing ✕ again within {n} s stops the app', { app: titleText(), n: Math.round(OUTER_CLOSE_AGAIN_MS / 1000) }), { duration: OUTER_CLOSE_AGAIN_MS, timed: true });   // B-7a51: it names a time — held, its words would turn false
    });
    return false;
  };

  // ── round 3 A3: the per-window Scale ▸ (a relaunch) and following a replacement ──
  /** The Scale ▸ rows for THIS window (PURE scaleMenuModel; auto = what this client's dpr × UI scale derives now). */
  const scaleModel = () => scaleMenuModel(rec, { dpr: launchDpr(), uiScale: launchUiScale(), leased: !!lease, seat: seatState(), appDefault: scaleChoiceOf(appPrefs(SCALE_PREF_KEY), frameKey()) });
  const scaleItems = () => {
    const m = scaleModel();
    const why = scaleWhyText(m.why);
    // B-b659 (the menu grammar): the present choice is a live ✓ row — pressing it keeps it (the model's `disabled` there =
    // nothing to relaunch: no confirm, no relaunch); a window that cannot relaunch draws no choice row — its caption says why,
    // the scale its app RUNS at stays said in words (an automatic scale has no chip: «✓ Auto (2.5×)» is the one place it is read)
    const rows = m.why ? scaleRunsCaption(m, rec) : m.rows.map((r) => ({ label: scaleRowLabel(r), action: () => { if (!r.disabled) relaunchAt(r.choice, r.scale); } }));
    // lane D: the app's default scale — stored under the same per-app key as the frame choice, heard by every client
    const tail = appDefaultItems(appDefaultModel(rec, appPrefs(SCALE_PREF_KEY)), (choice) => saveScaleDefault(frameKey(), choice));
    return why ? [{ caption: why }, ...rows, ...tail] : [...rows, ...tail];
  };
  winInfo._desktopAppScaleItems = scaleItems;
  winInfo._desktopScaleMenu = scaleModel; // the raw handle the heavy suite reads
  winInfo._desktopScaleDefault = () => appDefaultModel(rec, appPrefs(SCALE_PREF_KEY)); // the raw handle the suites read (lane D)
  // lane D (the owner: "那个1.5x 已选的提示直接可以点快速切换"): the scale CHIP opens the same Scale ▸ rows, right there — a
  // button to the keyboard (role=button, Enter / Space) whenever the window can relaunch; plain text with its reason else
  const openScaleMenu = (e) => {
    e?.stopPropagation?.();
    if (scaleChip.getAttribute('role') !== 'button') return;
    const r = scaleChip.getBoundingClientRect();
    showContextMenu(r.left, r.bottom + 2, scaleItems());
  };
  scaleChip.addEventListener('click', openScaleMenu, { signal: lsig });
  scaleChip.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') { e.preventDefault(); openScaleMenu(e); } }, { signal: lsig });
  function applyScaleChipControl(text) {
    const why = cap(rec, 'scales') ? scaleChipWhy(rec) : 'not-xpra'; // design 009 §B2: an automatic scale hides the chip, never its verdict
    const control = !why;
    scaleChip.classList.toggle('is-control', control);
    if (control) { scaleChip.setAttribute('role', 'button'); scaleChip.tabIndex = 0; scaleChip.setAttribute('aria-haspopup', 'menu'); scaleChip.setAttribute('aria-label', `${text} — ${t('Click to change the scale')}`); }
    else { scaleChip.removeAttribute('role'); scaleChip.removeAttribute('tabindex'); scaleChip.removeAttribute('aria-haspopup'); scaleChip.removeAttribute('aria-label'); }
    scaleChip.title = scaleChipTitle(rec, why);
    winInfo._desktopScaleChip = { control, why, text, title: scaleChip.title }; // the raw handle the suites read
  }
  // ── lane e2b (design-agent-browser-v2 §E2.2): Pin size… — the USER pins any window (lane launch-picture-size: the table's rows + Custom… + Auto) ──
  const pinTo = async (size) => {
    const r = await fetchJson(`/api/desktop/apps/${encodeURIComponent(id)}/pin`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ size }) });
    if (!r || r.error) { showToast(r?.error || t('Could not change the pinned size'), { type: 'error' }); return; }
    applyRecord(r);
  };
  const pinItems = () => pinSizeItems(pinOf(rec && rec.pin), (size) => { pinTo(size); });
  winInfo._desktopPinItems = pinItems; // the raw handle the suites read
  const openPinMenu = (e) => { e?.stopPropagation?.(); const r = pinChip.getBoundingClientRect(); showContextMenu(r.left, r.bottom + 2, pinItems()); };
  pinChip.addEventListener('click', openPinMenu, { signal: lsig });
  pinChip.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') { e.preventDefault(); openPinMenu(e); } }, { signal: lsig });
  // lane app-display-secrets: the logins the app's Secret Service keeps on its private bus — ⋯ ▸ Stored logins (n) with
  // ONE door (Forget all, confirmed); the count is read when the window opens and each time the pointer reaches ⋯
  let secretsCount = null;
  const refetchSecrets = async () => { if (!rec || rec.secrets !== 'on') return; const r = await fetchJson(`/api/desktop/apps/${encodeURIComponent(id)}/secrets`); if (!closed && r && Number.isInteger(r.count)) secretsCount = r.count; };
  const forgetSecrets = async () => {
    const ok = await showConfirmDialog({ title: t('Forget the logins this app keeps?'), message: t('VibeSpace keeps this app\'s logins for it in its own session; after you forget them the app asks again.'), confirmText: t('Forget all'), danger: true });
    if (!ok) return;
    const r = await fetchJson(`/api/desktop/apps/${encodeURIComponent(id)}/secrets/forget`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    if (!r || r.error) { showToast(r?.error || t('Could not forget the logins'), { type: 'error' }); return; }
    secretsCount = 0;
    showToast(t('Forgot {n} stored logins', { n: r.forgot || 0 }), { duration: 3500 });
  };
  const secretsItems = () => [
    { caption: t('VibeSpace keeps this app\'s logins for it in its own session; after you forget them the app asks again.'), style: 'min-width:18em;max-width:22em;white-space:normal' },
    { label: t('Forget all'), action: () => forgetSecrets(), disabled: !secretsCount },
  ];
  moreBtn.addEventListener('pointerenter', () => { refetchSecrets(); }, { signal: lsig });
  refetchSecrets();
  moreBtn.onclick = (e) => {
    e.stopPropagation();
    const r = moreBtn.getBoundingClientRect();
    // lane I: first the strip's FOLDED facts (their live words; Keep running / Stop are rows below already), then the window's own rows
    const folded = barFold ? barFold.folded() : [];
    const items = [];
    const about = aboutWindowText(rec); // design 009 §B2: what the backend + memory chips said, one line
    if (about) items.push({ caption: about, title: [backendChip.title, liveChip.title].filter(Boolean).join(' — ') });
    const older = olderPictureText(rec); if (older) items.push({ caption: older, style: 'min-width:18em;max-width:22em;white-space:normal' });
    for (const [el, key] of DESK_BAR_KEY) if (folded.includes(key) && key !== 'keep' && key !== 'stop' && el.textContent) items.push({ caption: el.textContent, title: el.title || '' });
    if (items.length) items.push({ separator: true });
    if (cap(rec, 'seamless')) items.push({ label: t('Show window frame'), children: frameItems() });
    if (cap(rec, 'scales')) items.push({ label: t('Scale'), children: scaleItems() });
    if (cap(rec, 'scales')) items.push({ label: t('Pin size…'), children: pinItems() }); // lane e2b: the xpra per-window rung (the client fits the pin)
    if (rec && rec.secrets === 'on') items.push({ label: t('Stored logins ({n})', { n: secretsCount == null ? '…' : secretsCount }), children: secretsItems() }); // lane app-display-secrets
    if (rec && appSecretsKeyWords(rec.secrets)) items.push({ caption: t('Stored logins: {why}', { why: appSecretsKeyWords(rec.secrets) }) }); // lane key-file-law-stores: kept sealed, never re-keyed
    items.push(...shareItems()); // lane E: Share with agent… / Ask an agent to take control… (a local app, every rung)
    if (canKeep()) items.push({ label: t('Keep running'), action: () => keepBtn.onclick() });
    if (canStop()) items.push({ label: t('Stop app'), action: () => stopApp() });
    if (rec && (rec.notify === 'on' || appNotes.length)) items.push({ label: t('Notifications'), children: notesItems() }); // lane app-display-notify-sink
    if (items.length && items[items.length - 1].separator) items.pop();
    if (!items.length) return;
    showContextMenu(r.left, r.bottom + 2, items);
  };
  let relaunching = false;
  /** LANE D (a) F2: what a Scale ▸ relaunch keeps — the record it was, the pane (viewport px = CSS px at net zoom 1), the
   *  app's main X window (larger than the pane when its minimum is scaled to fit), the chrome around the pane (the
   *  seamless state it was in) and this screen's ratio. Read BEFORE the relaunch: the view is replaced after it. */
  const relaunchGeometry = () => {
    if (!view || !view.pane || !cap(rec, 'scales')) return null;
    const er = winInfo.element.getBoundingClientRect(), pr = view.pane.getBoundingClientRect();
    if (!(pr.width > 0) || !(pr.height > 0) || !(er.width > 0)) return null;
    // the main's own size only when the view SCALES it to fit (its minimum is larger than the pane) — otherwise it is the
    // pane rounded to the device grid, and reading it would drift the window by a pixel per relaunch
    const c = view.client, main = c && c.mainWid && view.stageScale < 1 ? c.windows.get(c.mainWid) : null;
    return { from: { ...rec }, pane: { w: pr.width, h: pr.height }, mainPx: main ? { w: main.w, h: main.h } : null, chrome: { w: Math.max(0, er.width - pr.width), h: Math.max(0, er.height - pr.height) }, dpr: typeof devicePixelRatio === 'number' && devicePixelRatio > 0 ? devicePixelRatio : 1 };
  };
  /** …and after it: THIS window takes the size that shows the same app content at the new scale (PURE relaunchPaneCss —
   *  the app's logical size kept, "你窗口尺寸计算不对"), top-left kept, capped at and slid inside the workspace. Only the
   *  ASKING client (the layout sync carries the bounds to the others); never a maximized / minimized window, a tab
   *  chain or the phone layout (WindowManager.resizeWindowTo refuses them). Called AFTER retarget, which clears the old
   *  app's minimum — the new app's own minimum arrives with its window and may raise it again. */
  /** B-92aa (r1635): THE ONE COMPUTATION of the relaunch fit — the pane the window is about to have (PURE relaunchPaneCss), or null.
   *  The new connection's first map and the window's resize below take THIS value; there is no second estimate. */
  const relaunchFitPlan = (g, next) => (!g || !next || closed ? null : (relaunchPaneCss({ pane: g.pane, mainPx: g.mainPx, dpr: g.dpr, from: g.from, to: next }) || null));
  const fitAsk = (g, p) => { const s = uiScale(); return { w: (p.w + g.chrome.w) / s, h: (p.h + g.chrome.h) / s }; }; // the window size the plan asks (layout px)
  /** B-92aa (r2217): THE PLAN THE NEW CONNECTION IS HANDED — only a size the window TAKES: the window manager's own answer to the
   *  fit's ask (fitSizeFor, what resizeWindowTo applies): refused ⇒ null (the pane, today's road); capped or raised ⇒ the pane
   *  of THAT size, rounded as the pane is measured (PURE relaunchHandOver). Stamped with the window's size now and the fit's, so
   *  a resize by anything else before the first connect reads it drops it (PURE relaunchPlanHolds, in firstPane). */
  const relaunchPlanFor = (g, next, p) => {
    if (!g || !next || closed || !p) return null;
    const ask = fitAsk(g, p), fit = app.wm.fitSizeFor(winInfo.id, ask);
    const pane = relaunchHandOver({ fit, chrome: g.chrome, uiScale: uiScale() });
    return pane ? { id: next.id, width: pane.width, height: pane.height, ask, fit, fitCss: { w: fit.w + 'px', h: fit.h + 'px' }, at: { w: winInfo.element.style.width, h: winInfo.element.style.height }, landed: false } : null;
  };
  const fitAfterRelaunch = (g, next, p) => {
    if (!g || !next || closed || !p) return false;
    const done = app.wm.resizeWindowTo(winInfo.id, fitAsk(g, p));
    winInfo._desktopRelaunchFit = { pane: p, chrome: { ...g.chrome }, from: renderOf(g.from), to: renderOf(next), applied: !!done }; // the raw handle the heavy suite reads
    // B-92aa (r2217): THE RESIZE'S OWN RESULT DECIDES — a plan not read yet stays only when the window applied exactly its size
    // (PURE relaunchPlanAfterFit); r2389: from here on only the fit's own size holds it (a window put BACK at its old size in the
    // wait drops it). In the product this runs in the plan's own tick, so no read ever meets a not-landed plan (r2391)
    if (relaunchPlanned && relaunchPlanned.id === next.id) relaunchPlanned = relaunchPlanAfterFit(relaunchPlanned, done);
    return done;
  };
  /** B-a52d (主开发 r4884): THE PLAN AND THE FIT, AT THE FIRST OF THE TWO EVENTS — the answer to this window's press (relaunchAt) or
   *  the successor's record at its door (applyRecord, before the view connects), whichever comes first; the press goes with it, so
   *  the second changes nothing (PURE relaunchPressTakes). The fit runs after retarget (the old app's view gone, its minimum cleared):
   *  the old app is never resized for the press. A declaration: applyRecord names it above. */
  function planRelaunch(next, { answer = false } = {}) {
    if (!relaunchPressTakes(relaunchPress, { nextId: next && next.id, now: Date.now(), answer })) return false; // r5322: the answer's own road has no age bound
    const geo = relaunchPress.geo;
    relaunchPress = null;
    const plan = relaunchFitPlan(geo, next);
    relaunchPlanned = relaunchPlanFor(geo, next, plan);
    fitAfterRelaunch(geo, next, plan); // lane D (a) F2: the window keeps the app's size at the new scale — the SAME plan
    return true;
  }
  async function relaunchAt(choice, scale) {
    if (relaunching || !rec) return;
    const name = titleText();
    // B-04da ④: LibreOffice is asked to quit first (its own save prompt) — the words say so instead of "unsaved work is lost"
    const okd = await showConfirmDialog({ title: t('Relaunch {app} at {scale}×?', { app: name, scale }), message: rec && rec.browser ? t('The browser restarts at the new scale with the same profile (logins and tabs kept); unsaved page state is lost.') : rec && rec.office ? t('LibreOffice is asked to close first — it asks in its window about any unsaved changes, then restarts at the new scale.') : t('The app restarts at the new scale; unsaved work in it is lost.'), confirmText: t('Relaunch'), danger: !(rec && rec.office) });
    if (!okd || closed) return;
    relaunching = true;
    const geo = relaunchGeometry();
    relaunchPress = { fromId: id, geo, at: Date.now() }; // B-a52d: the press keeps what its plan is made from — the plan waits for the successor's record
    const id0 = id; // r5322 (the release's own): the relaunch asked is THIS press's app — a broadcast that retargets the window while the person decides never turns the confirmed request onto the successor
    const post = (force) => fetchJson(`/api/desktop/apps/${encodeURIComponent(id0)}/relaunch`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ scale: choice, dpr: launchDpr(), uiScale: launchUiScale(), ...(force ? { force: true } : {}) }) });
    let r = await post(false);
    if (r && r.code === 'app-asked' && !closed) {
      relaunchPress = null; // B-a52d (r5322): NO press while the person decides — another client's relaunch meanwhile maps here as a second client's
      if (!(await confirmDiscard({ name, act: 'relaunch' })) || closed) { relaunching = false; showToast(t('{app} keeps running — answer its question in its window', { app: name }), { duration: 4000 }); return; }
      relaunchPress = { fromId: id0, geo, at: Date.now() }; // B-a52d (r5322): the confirmed request is a press of its own, from now
      r = await post(true);
    }
    relaunching = false;
    if (!r || r.error || !r.app || !r.app.id) { relaunchPress = null; if (r && r.code === 'storage_blocked' && r.storage) showToast(storageRefusalText(r.storage, t), { type: 'error', action: { label: t('Show in Remote'), run: () => app._openMountsAt?.(r.storage.name) } }); else showToast(r?.error || t('Could not relaunch the app'), { type: 'error' }); return; }   // 主开发 r8170 (5)(10): a relaunch refused for its folder's storage, in the reader's language with its door // B-a52d: the press ends with its answer — a refusal or a lost one leaves nothing for a later relaunch
    showToast(t('{app} relaunched at {scale}×', { app: name, scale: r.app.scale }), { duration: 3500 });
    // B-92aa (r1635, int361's row 104: «the ORDER IS NAMED»): the fit planned ONCE, so the NEW connection's first map takes the
    // planned pane — final whenever the window's resize lands (a loaded box landed it after the map: a stale map, then a refit).
    // r2217: handed only as the size the window TAKES, asked of the window manager once the retarget cleared the old app's
    // minimum (the same tick: the new connection reads it behind the record fetch and the ready gate)
    // B-a52d (主开发 r4884): the hub broadcasts the successor BEFORE this answer, and the window follows it at once — so the plan and
    // the fit are made at the FIRST of the two (planRelaunch): here when the answer is first, else at the record's door already
    retarget(r.app.id); // at once — never waiting for the broadcast echo (the other clients follow it from theirs)
    planRelaunch(r.app, { answer: true }); // r5322: this press's own answer plans whenever it comes
    relaunchPress = null; // B-a52d: whatever the answer, the press ends with it — never left to shape a later relaunch (another press, another client's)
  }
  /** A record that names its successor (`replacedBy`): this window follows it — same window, the picture reconnects. */
  function followReplacement(r) {
    if (!r || !r.replacedBy || r.id !== id) return false;
    retarget(r.replacedBy);
    return true;
  }
  function retarget(nextId) {
    if (closed || typeof nextId !== 'string' || !nextId || nextId === id) return;
    // another window already shows the successor (a second client's replay, a manual open): this one goes quietly
    for (const [, w] of app.wm.windows) if (w !== winInfo && w._desktopAppId === nextId && !w._desktopSatelliteWid) { closed = true; app.wm.closeWindow(winInfo.id); return; }
    if (mainViews.get(id)?.winInfo === winInfo) announceMainView(id, null); // S2: the old session's satellites go with its view
    if (view) { try { view.dispose(); } catch {} try { view.container.remove(); } catch {} }
    barFold?.dispose(); barFold = null;
    view = null; rec = null; gone = false; exitDecided = false; closeAskedAt = 0; lastSeat = null;
    mainMeta = null; viewConnected = false; appIconified = false; startCenterEnding = false; applySeamless();
    seats = { known: false, active: null, viewers: [] }; optimistic = null; lease = null; myTag = null;
    applyMinSize(null);
    if (relaunchPress && relaunchPress.fromId === id) relaunchPress = { ...relaunchPress, nextId }; // B-a52d: the successor of THIS window's own press — named on it, whichever road retargets first
    id = nextId;
    winInfo._desktopAppId = id;
    winInfo._openSpec = { action: 'openDesktopApp', id };
    try { app.wm._notify?.(); } catch { /* optional */ }
    claimPane();
    refetchLease(); refetchViewers(); reachView = null; applyReach(null); // lane E: the share follows the successor on the server — re-read once its record answers
    fetchJson(`/api/desktop/apps/${encodeURIComponent(id)}`).then((r) => {
      if (closed || winInfo._desktopAppId !== nextId) return;
      if (!r || r.error || r.code === 'not-found') relaunchPlanned = null; // B-92aa (r2217): no running successor ⇒ no plan left behind for a later connect
      if (r && r.code === 'not-found') { forgotten(); return; }
      if (!r || r.error) { ensureView(STATUS_KIND).setStatus(r?.error ? `${t('Desktop app unavailable')}: ${r.error}` : t('Desktop app unavailable'), { error: true, reconnect: false }); return; }
      applyRecord(r); refetchReach();
      if (rec && rec.state === 'launching') { if (view.starting) view.starting(); else view.setStatus(t('Starting application…')); } // design 009 §B8: an xpra pane counts the seconds
    });
  }

  // ── lane E: sharing with agents (the chip, the rows, the broadcast) — kept in its own functions ──
  let reachView = null;
  const shareable = () => !!rec && (!rec.hostId || rec.hostId === 'local') && (rec.state === 'ready' || rec.state === 'launching');
  function applyReach(v) {
    reachView = v && v.handle === id ? v : null;
    const txt = shareable() ? shareChipText(reachView) : '';
    shareChip.textContent = txt;
    shareChip.style.display = txt ? '' : 'none';
    // ALL AGENTS first, by its words (lane everyone-principal)
    const rowsAll = reachView ? [...reachView.rows.filter((r) => r.principal.kind === 'everyone'), ...reachView.rows.filter((r) => r.principal.kind !== 'everyone')] : [];
    const names = rowsAll.map((r) => (r.principal.kind === 'everyone' ? t('All agents') : r.principal.name || r.principal.id));
    shareChip.title = names.length ? t('Shared with {names} — click to change', { names: names.join(', ') }) : '';
    winInfo._desktopReach = reachView; // the raw handle the heavy suite reads
    renderLease(); // lane e2c: the badge's tooltip names the mode the broadcast just carried
  }
  const shareItems = () => (shareable() ? [
    { label: t('Share with agent…'), action: () => openShareDialog(app, id, { label: titleText() }) },
    { label: t('Ask an agent to take control…'), action: () => openAskDialog(app, id, { label: titleText() }) },
  ] : []);
  shareChip.onclick = () => openShareDialog(app, id, { label: titleText() });
  const refetchReach = async () => { if (!shareable()) { applyReach(null); return; } const r = await fetchJson(`/api/desktop/apps/${encodeURIComponent(id)}/reach`); if (closed) return; applyReach(r && !r.error ? r : null); };
  winInfo._desktopAppShareable = shareable;
  // B-47aa U1: shown only while an agent's fill of this window is open; r6321 — it carries THIS view's own Take over / Hand back
  const fillPanel = mountFillPanel(winInfo.content, id, { mode: () => windowLiveMode({ lease, viewerTag: myTag }), takeOver: () => takeBtn.onclick(), handBack: () => handBtn.onclick(), onChange: (fn) => { liveChanged.add(fn); return () => liveChanged.delete(fn); } });
  winInfo._desktopAppShare = () => openShareDialog(app, id, { label: titleText() });
  winInfo._desktopAppAsk = () => openAskDialog(app, id, { label: titleText() });

  const off = app.ws.onGlobal((m) => {
    if (m.type === 'window-reach-updated') { const v = (m.reach || []).find((x) => x && x.handle === id) || null; if (v || reachView) applyReach(v); return; } // lane E
    if (m.type === 'desktop-app-viewers') { if (m.id === id) applyViewers(m); return; } // x5
    if (m.type === 'browser-profiles-updated') { if (browserDisplay()) askBrowserSeat(); return; } // lane desktop-x-seat-browser: a holder came or went — this socket's seat is asked again (and the door's words)
    if (m.type === 'desktop-app-notify') { if (m.id === id) showAppNote(m); return; } // lane app-display-notify-sink
    if (m.type === 'window-fill-updated') { if (m.handle === id) fillPanel.refresh(); return; } // B-47aa U1: the handle only — the rows come by the person's door
    if (m.type === 'vault-state') { fillPanel.vaultState(m.state); return; } // B-47aa U1 (r6451 (a)): unlocked or locked by ANY road — the fill panel reads its entries' names again
    if (m.type === 'window-leases-updated') { const l = (m.leases || []).find((x) => x && x.handle === id) || null; if ((l && !lease) || (!l && lease) || (l && lease && (l.input !== lease.input || l.sessionId !== lease.sessionId || (l.takenBy && l.takenBy.viewerId) !== (lease.takenBy && lease.takenBy.viewerId) || !l.streaming !== !lease.streaming))) applyLease(l); else lease = l; return; }
    if (m.type !== 'desktop-apps-updated') return;
    const r = (m.apps || []).find((a) => a.id === id);
    if (r) applyRecord(r);
  });
  // ── lane app-display-notify-sink: the app's notifications (the sink on its private bus → the hub) — a toast INSIDE this
  // window (the app's name, its words, NOTE_TOAST_MS, a click raises the window), the last 50 under ⋯ ▸ Notifications, and
  // "seen" told to the hub when the person is at the window while a For-you item waits (it resolves there).
  let appNotes = [], noteWaiting = false;
  const refetchNotes = async () => { const r = await fetchJson(`/api/desktop/apps/${encodeURIComponent(id)}/notifications`); if (!closed && r && Array.isArray(r.notes)) appNotes = r.notes.slice(-NOTE_RING_MAX); };
  const noteSeen = () => { if (!noteWaiting) return; noteWaiting = false; fetchJson(`/api/desktop/apps/${encodeURIComponent(id)}/notifications/seen`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }); };
  const notesItems = () => (appNotes.length ? appNotes.slice().reverse().map((n) => ({ caption: noteLine(n), title: n.body || '' })) : [{ caption: t('No notifications yet') }]);
  const showAppNote = (m) => {
    const n = m.note || {};
    appNotes.push(n); if (appNotes.length > NOTE_RING_MAX) appNotes.splice(0, appNotes.length - NOTE_RING_MAX);
    if (m.attention) noteWaiting = true;
    let stack = winInfo.content.querySelector(':scope > .desktop-app-notes');
    if (!stack) { stack = document.createElement('div'); stack.className = 'desktop-app-notes'; winInfo.content.appendChild(stack); }
    const el = document.createElement('div');
    el.className = 'desktop-app-note' + (n.urgency === 'critical' ? ' desktop-app-note-critical' : '');
    el.setAttribute('role', 'status'); el.title = t('Show this window');
    el.appendChild(noteIcon());
    const words = document.createElement('div'); words.className = 'desktop-app-note-words';
    for (const [cls, text] of [['desktop-app-note-app', m.label || titleText()], ['desktop-app-note-summary', n.summary], ['desktop-app-note-body', n.body]]) {
      if (!text) continue;
      const d = document.createElement('div'); d.className = cls; d.textContent = String(text); words.appendChild(d);
    }
    el.appendChild(words);
    el.addEventListener('click', () => { el.remove(); app.wm.revealWindow(winInfo.id); noteSeen(); });
    stack.appendChild(el);
    while (stack.children.length > 3) stack.firstElementChild.remove();
    setTimeout(() => el.remove(), NOTE_TOAST_MS);
  };
  const refetchLease = async () => { const r = await fetchJson(`/api/desktop/apps/${encodeURIComponent(id)}/lease`); if (r && !r.error) applyLease(r.lease); };
  const refetchViewers = async () => { const r = await fetchJson(`/api/desktop/apps/${encodeURIComponent(id)}/viewers`); if (r && !r.error) applyViewers(r); };
  // a server restart ADOPTS the session before any client reconnects, so the
  // adoption broadcast reaches nobody — re-read the record on every reconnect
  const onWs = (connected) => { if (connected) { refetch(); refetchLease(); refetchViewers(); refetchReach(); refetchNotes(); } };
  app.ws.onStateChange(onWs);
  winInfo.element.addEventListener('pointerdown', () => noteSeen(), { capture: true, signal: lsig }); // lane app-display-notify-sink: the person is at this window
  const tick = setInterval(() => {
    if (rec && rec.state === 'ready') { const it = idleChipText(rec); idleChip.textContent = it; idleChip.style.display = it ? '' : 'none'; }
    // seamless: the idle chip is folded away — the last minute before an idle stop is said as a toast, once per approach
    const left = idleRemainingMs(rec);
    if (left != null && left < 60000 && seamless.seamless) {
      if (!idleWarned) { idleWarned = true; winInfo._desktopIdleWarned = Date.now(); showToast(t('{app} stops in under a minute without input — Keep running is in the window menu', { app: titleText() }), { duration: 8000 }); }
    } else if (left == null || left >= 60000) idleWarned = false;
  }, 1000);
  let offPrefs = null;
  winInfo._listenerCtl?.signal.addEventListener('abort', () => { try { off?.(); } catch {} try { app.ws.offStateChange?.(onWs); } catch {} clearInterval(tick); clearTimeout(revealTimer); try { offPrefs?.(); } catch {} });
  winInfo.onMoved = () => view?.resnap?.(); // a moved window puts the picture back on the device-pixel grid (r2)
  winInfo.onClose = () => { minRo?.disconnect(); if (minRaf) cancelAnimationFrame(minRaf); if (mainViews.get(id)?.winInfo === winInfo) announceMainView(id, null); view?.dispose(); }; // S2: the view's dispose closes this app's satellites

  // ── SEAMLESS: the verdict, the hot zone, the header bar driving this window, the app's own maximize / minimize ──
  function applySeamless() {
    const v = seamlessVerdict({
      // the per-app frame choice is about xpra windows (the only ones with a header bar to drag): a whole-display rung is 'auto' + no CSD
      csd: isCsd(mainMeta), setting: app.settings.get('desktop.seamless'), userToggle: cap(rec, 'seamless') ? userToggleOfFrame(frameChoice()) : 'auto',
      lease: !!lease, chain: !!winInfo._tabChain, phone: !!phoneMq?.matches, connected: viewConnected,
    });
    const was = seamless.seamless;
    seamless = v;
    winInfo._desktopSeamless = { ...v, paused: isPaused(v), csd: isCsd(mainMeta), frame: frameChoice(), key: frameKey() }; // the raw handle the suites read
    winInfo.element.classList.toggle('seamless', v.seamless);
    view?.setFloatingChip?.(v.seamless);
    if (was && !v.seamless) stepReveal({ type: 'reset' });
    pokeSatellites();
  }
  winInfo._desktopSeamlessCtx = () => ({ setting: app.settings.get('desktop.seamless'), userToggle: cap(rec, 'seamless') ? userToggleOfFrame(frameChoice()) : 'auto', lease: !!lease, phone: !!phoneMq?.matches, connected: viewConnected });
  function stepReveal(ev) {
    const r = revealStep(revealState, ev, performance.now());
    revealState = r.state;
    winInfo.element.classList.toggle('seamless-revealed', r.revealed && seamless.seamless);
    winInfo._desktopReveal = { ...revealState };
    clearTimeout(revealTimer); revealTimer = null;
    if (r.wakeAt != null) revealTimer = setTimeout(() => { revealTimer = null; stepReveal({ type: 'tick' }); }, Math.max(0, r.wakeAt - performance.now()) + 1);
  }
  const frameItems = () => {
    const m = frameMenuModel(frameChoice());
    const head = frameStatusText(seamless);
    const rows = m.map((r) => ({ label: frameRowLabel(r), action: () => { if (!r.current) saveFrameChoice(frameKey(), r.choice); } })); // B-b659: the ✓ row is live, pressing it keeps it
    return head ? [{ caption: head }, ...rows] : rows;
  };
  const canKeep = () => !!rec && rec.state === 'ready' && rec.idleTimeoutMs > 0;
  const canStop = () => !!rec && (rec.state === 'ready' || rec.state === 'launching');
  winInfo._desktopAppFrameItems = frameItems;
  winInfo._desktopAppCanKeep = canKeep;
  winInfo._desktopAppCanStop = canStop;
  winInfo._desktopAppKeep = () => keepBtn.onclick();
  winInfo._desktopAppStop = () => stopApp();
  winInfo.onChainChanged = applySeamless;
  offPrefs = onAppPrefs(() => { applySeamless(); if (rec) render(); }); // a frame choice re-decides the verdict; a default scale re-words the chip's menu
  wireAppPrefs(app);
  app.settings.on('desktop.seamless', applySeamless);
  winInfo._listenerCtl?.signal.addEventListener('abort', () => { app.settings.off('desktop.seamless', applySeamless); });
  phoneMq?.addEventListener?.('change', applySeamless, { signal: lsig });
  // the hot zone: the top HOT_ZONE_PX of the window (a geometry test, so the resize handles keep the edge) — and, once
  // revealed, the bars themselves
  winInfo.element.addEventListener('pointermove', (e) => {
    lastPointer = { clientX: e.clientX, clientY: e.clientY, pointerId: e.pointerId }; // the id rides along so a header-bar drag continued from it can capture (lane-drag-release)
    if (!seamless.seamless) return;
    const r = winInfo.element.getBoundingClientRect();
    const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top - 2 && e.clientY <= r.bottom;
    const onBar = revealState.revealed && !!(e.target && e.target.closest && e.target.closest('.window-titlebar, .desktop-bar'));
    const inZone = inside && (e.clientY - r.top <= HOT_ZONE_PX * uiScale() || onBar);
    if (inZone !== revealState.inZone) stepReveal({ type: inZone ? 'zone-enter' : 'zone-leave' });
  }, { signal: lsig });
  winInfo.element.addEventListener('pointerleave', () => { if (seamless.seamless || revealState.revealed) stepReveal({ type: 'window-leave' }); }, { signal: lsig });
  // Alt held reveals the bars of the ACTIVE seamless window (the key still reaches the app — nothing is swallowed)
  document.addEventListener('keydown', (e) => { if (e.key === 'Alt' && !e.repeat && seamless.seamless && app.wm.activeWindowId === winInfo.id) stepReveal({ type: 'alt', down: true }); }, { capture: true, signal: lsig });
  document.addEventListener('keyup', (e) => { if (e.key === 'Alt' && revealState.alt) stepReveal({ type: 'alt', down: false }); }, { capture: true, signal: lsig });
  window.addEventListener('blur', () => { if (revealState.alt) stepReveal({ type: 'alt', down: false }); }, { signal: lsig });
  // a press inside the picture makes this THE active window (the pane cancels its pointerdown, so the window's own
  // mousedown focus never fires for a click on the app — measured on the real rung, round 3 lane B)
  winInfo.element.addEventListener('pointerdown', () => { if (app.wm.activeWindowId !== winInfo.id) app.wm.focusWindow(winInfo.id); }, { capture: true, signal: lsig });

  /** xpra's `class-instance` ([res_name, res_class]) as strings — the protocol may carry them as bytes. */
  const classesOf = (v) => (Array.isArray(v) ? v.map((x) => (typeof x === 'string' ? x : x && typeof x.length === 'number' ? new TextDecoder().decode(x instanceof Uint8Array ? x : Uint8Array.from(x)) : '')) : []);
  function onAppMain(meta) {
    mainMeta = meta || null; applySeamless();
    // B-04da ⑤: the person closed the document from inside LibreOffice (File ▸ Close, the menu bar's ✕) and its Start
    // Center took the window — a FILE session ends with its document (PURE startCenterVerdict; the generic row keeps its
    // Start Center). Only the ACTIVE pane acts (one stop, never one per client); nothing is open, so the ask quits at once.
    if (!meta || !rec || closed || startCenterEnding) return;
    const v = startCenterVerdict({ office: rec.office || null, file: rec.file || null, classInstance: classesOf(meta['class-instance']) });
    winInfo._desktopStartCenter = v; // the raw handle the heavy suite reads
    if (!v.end || rec.state !== 'ready' || seatState() !== 'active') return;
    startCenterEnding = true;
    showToast(t('{file} was closed — LibreOffice ends with it', { file: rec.label || titleText() }), { duration: 4000 });
    stopApp();
  }
  /** The app's own header-bar gesture → THIS window (only the driving pane; a dialog's own drag stays the app's). */
  function onAppMoveResize(ev) {
    const a = moveResizeAction(ev && ev.direction);
    const log = (winInfo._desktopMoveResizeLog ||= []);
    const entry = { direction: ev && ev.direction, op: a ? a.op : null, dir: a && a.dir, main: !!(ev && ev.main), at: Date.now(), started: false };
    log.push(entry); if (log.length > 20) log.shift();
    if (!a || !ev.main || seatState() !== 'active') return;
    if (a.op === 'cancel') { entry.started = app.wm.cancelPointerOp(winInfo.id); return; }
    const opts = { press: ev.press || null, at: lastPointer };
    entry.started = a.op === 'move' ? app.wm.beginDragFromPointer(winInfo.id, opts) : app.wm.beginResizeFromPointer(winInfo.id, a.dir, opts);
  }
  /** The app's own maximize / minimize buttons → this window (SET semantics; the driving pane only). */
  function onAppState(changed) {
    if (seatState() !== 'active') return;
    const act = windowStateAction(changed, { maximized: !!winInfo.isMaximized, minimized: !!winInfo.isMinimized });
    (winInfo._desktopStateLog ||= []).push({ changed: { ...changed }, act, at: Date.now() });
    if (mainMeta) Object.assign(mainMeta, 'maximized' in changed ? { maximized: changed.maximized } : {}, 'iconic' in changed ? { iconic: changed.iconic } : {});
    if (act) app.wm.witnessGeometry?.(winInfo.id); // the app's own □ / ▁ is the user's act on THIS window — the app's state is the machine's truth, never undone by another page's older record (lane desktop-move verify r5 ③)
    if (act === 'maximize' || act === 'restore') app.wm.toggleMaximize(winInfo.id);
    else if (act === 'minimize') { appIconified = true; app.wm.minimize(winInfo.id); }
  }
  // …and back: what the user did to THIS window reaches the app's header bar (restore after its own minimize draws
  // it again; our maximize flips its maximize / restore button) — csd apps only, the driving pane only
  winInfo.onResize = () => {
    if (!view || typeof view.setAppState !== 'function' || !isCsd(mainMeta) || seatState() !== 'active') return;
    if (appIconified && !winInfo.isMinimized) { appIconified = false; view.setAppState({ iconified: false }); }
    const xMax = !!(mainMeta && mainMeta.maximized);
    if (xMax !== !!winInfo.isMaximized && !winInfo.isMinimized) { mainMeta.maximized = !!winInfo.isMaximized; view.setAppState({ maximized: !!winInfo.isMaximized }); }
  };
  applySeamless();

  renderLease();
  refetchLease();
  refetchViewers();
  refetchNotes(); // lane app-display-notify-sink
  // first record, then the connect (the gate re-reads if the GET raced the launch)
  fetchJson(`/api/desktop/apps/${encodeURIComponent(id)}`).then((r) => {
    if (closed) return;
    if (r && r.code === 'not-found') { forgotten(); return; } // a replay of a record the keeper forgot: no window
    if (r && !r.error && staleLaunching(r)) { refetchReach(); return; } // int243: the ready broadcast answered first (applyRecord connected) — this older answer never undoes it
    if (r && !r.error) { if (followReplacement(r) || decideExit(r)) return; reveal(); rec = r; ensureView(streamKindOf(r)); render(); refetchReach(); } // a dead record replayed: closed before it ever painted; a replaced one follows its successor
    else { reveal(); ensureView(STATUS_KIND).setStatus(r?.error ? `${t('Desktop app unavailable')}: ${r.error}` : t('Desktop app unavailable'), { error: true, reconnect: false }); return; }
    if (rec.state === 'launching') {
      if (view.starting) view.starting(); else view.setStatus(t('Starting application…')); // design 009 §B8: an xpra pane counts the seconds
      // the broadcast flips it to ready; connect then (applyRecord)
    } else if (rec.state === 'ready') view.connect();
  });
  return winInfo;
}

/**
 * S2 (design 016) — A SATELLITE WINDOW: one VibeSpace window per secondary top-level of an app, bound to `wid` for the
 * session's lifetime (see the header). `fresh` = opened by the main window for a window that just mapped (focused, placed
 * beside the main); a replay (`syncId`) keeps the layout's place. Its pane is the main window's view's attachSatellite —
 * never a socket. Raw handles the heavy suite reads: _desktopSatellite (the pane handle), _desktopSatelliteWid,
 * _desktopSatelliteGone (why it closed itself), _desktopSeamless, _desktopCloseVerdict, _desktopMinPane / _desktopFixedPane.
 */
function openSatelliteWindow(app, id, wid, { syncId, title = '', beside = null, fresh = false, quiet = false } = {}) {
  // a window the app just opened comes to the front (on a phone: the shown window) — unless `quiet` (lane agent-window-no-steal
  // rule 3: an agent-opened app's new top-level is placed beside its main pane, under the active window, its taskbar entry pulsing)
  const inFront = (w) => { if (fresh && !quiet) app.wm.revealWindow(w.id); else if (fresh) { app.wm.placeBehind(w.id); app.wm.markArrived(w.id); } return w; };
  for (const w of app.wm.windows.values()) if (w._desktopAppId === id && w._desktopSatelliteWid === wid) return inFront(w);
  const main = beside || mainWindowOf(app, id);
  const entry0 = mainViews.get(id), c0 = entry0 && entry0.view.client, r0 = entry0 ? entry0.view.ratio : 1;
  const x0 = c0 ? c0.windows.get(wid) : null, m0 = c0 ? minPaneCss(c0.constraintsOf(wid), r0) : null;
  // its pane: the X window's own size (CSS px), never under the minimum of its pane; the chrome is measured once mounted
  const paneCss = x0 ? { w: Math.max(Math.ceil(x0.w / r0 - 1e-9), m0 ? m0.w : 0), h: Math.max(Math.ceil(x0.h / r0 - 1e-9), m0 ? m0.h : 0) } : { w: 640, h: 480 };
  const ws = app.wm.workspace, key = main && typeof main._desktopAppKey === 'function' ? main._desktopAppKey() : null;
  const at = !syncId && main && ws ? satellitePlacement({ x: main.element.offsetLeft, y: main.element.offsetTop, w: main.element.offsetWidth, h: main.element.offsetHeight }, { w: paneCss.w, h: paneCss.h + 32 }, { w: ws.clientWidth, h: ws.clientHeight }, key ? appPrefs(SATELLITE_PREF_KEY)[key] : null) : null;
  const satAt = unattendedOpen(app) ? PAGE_START : openClock();   // B-c87d (r364): the satellite's open began NOW (the app showed a window — the person's key in it often did); a boot or another device's record: the page's start
  const winInfo = app.wm.createWindow({ title: title || t('Desktop app'), type: 'desktop-app', syncId, width: paneCss.w, height: paneCss.h + 32, ...(at || {}), openSpec: { action: 'openDesktopApp', id, wid, title: String(title || '') }, ...(quiet ? { quiet: true } : {}) });
  winInfo._desktopAppId = id;
  winInfo._desktopSatelliteWid = wid;
  const lsig = winInfo._listenerCtl?.signal;
  const mount = document.createElement('div'); mount.className = 'desktop-app-mount desktop-satellite-mount';
  winInfo.content.appendChild(mount);
  const chromeOf = () => { const er = winInfo.element.getBoundingClientRect(), pr = mount.getBoundingClientRect(); return er.width > 0 && pr.width > 0 ? { w: Math.max(0, er.width - pr.width), h: Math.max(0, er.height - pr.height) } : null; };
  const ch0 = fresh ? chromeOf() : null;
  if (ch0) app.wm.resizeWindowTo(winInfo.id, windowMinForPane(paneCss, ch0, uiScale())); // the frame holds the X window exactly
  let handle = null, closed = false, winTitle = String(title || ''), meta = null, minPane = null, fixedPane = null, askedAt = 0, iconified = false, lastPointer = null;
  let seamless = { seamless: false, why: 'ssd' }, revealState = revealInitial(), revealTimer = null;
  const render = () => {
    const m = mainWindowOf(app, id);
    app.wm.setTitle(winInfo.id, m && typeof m._desktopSatelliteTitle === 'function' ? m._desktopSatelliteTitle(winTitle) : winTitle || t('Desktop app'));
    if (winTitle && winInfo._openSpec && winInfo._openSpec.title !== winTitle) winInfo._openSpec.title = winTitle; // the layout replays it with its last title
    applySeamless();
  };
  const applyMin = () => {
    if (!fixedPane && winInfo.fixedSize) app.wm.setFixedSize(winInfo.id, null);
    const ch = chromeOf();
    if (!ch) return; // hidden: re-applied when it is laid out again
    winInfo._desktopFixedPane = fixedPane ? { ...fixedPane } : null; winInfo._desktopMinPane = minPane ? { ...minPane } : null;
    if (fixedPane) app.wm.setFixedSize(winInfo.id, windowMinForPane(fixedPane, ch, uiScale()));
    app.wm.setMinSize(winInfo.id, minPane ? windowMinForPane(minPane, ch, uiScale()) : null);
  };
  function stepReveal(ev) {
    const r = revealStep(revealState, ev, performance.now());
    revealState = r.state;
    winInfo.element.classList.toggle('seamless-revealed', r.revealed && seamless.seamless);
    clearTimeout(revealTimer); revealTimer = null;
    if (r.wakeAt != null) revealTimer = setTimeout(() => { revealTimer = null; stepReveal({ type: 'tick' }); }, Math.max(0, r.wakeAt - performance.now()) + 1);
  }
  function applySeamless() {
    const m = mainWindowOf(app, id), ctx = m && typeof m._desktopSeamlessCtx === 'function' ? m._desktopSeamlessCtx() : {};
    const v = windowSeamless(meta, { ...ctx, chain: !!winInfo._tabChain, connected: !!ctx.connected && !!handle && handle.bound });
    const was = seamless.seamless;
    seamless = v;
    winInfo._desktopSeamless = { ...v, csd: isCsd(meta) }; // the raw handle the suites read
    winInfo.element.classList.toggle('seamless', v.seamless);
    if (was && !v.seamless) stepReveal({ type: 'reset' });
  }
  winInfo._desktopSatelliteRender = render;
  // the hot zone of a folded satellite: the same PURE reveal as the main window's (hover the top edge 250 ms, or Alt)
  winInfo.element.addEventListener('pointermove', (e) => {
    lastPointer = { clientX: e.clientX, clientY: e.clientY, pointerId: e.pointerId };
    if (!seamless.seamless) return;
    const r = winInfo.element.getBoundingClientRect();
    const onBar = revealState.revealed && !!(e.target && e.target.closest && e.target.closest('.window-titlebar'));
    const inZone = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top - 2 && e.clientY <= r.bottom && (e.clientY - r.top <= HOT_ZONE_PX * uiScale() || onBar);
    if (inZone !== revealState.inZone) stepReveal({ type: inZone ? 'zone-enter' : 'zone-leave' });
  }, { signal: lsig });
  winInfo.element.addEventListener('pointerleave', () => { if (seamless.seamless || revealState.revealed) stepReveal({ type: 'window-leave' }); }, { signal: lsig });
  document.addEventListener('keydown', (e) => { if (e.key === 'Alt' && !e.repeat && seamless.seamless && app.wm.activeWindowId === winInfo.id) stepReveal({ type: 'alt', down: true }); }, { capture: true, signal: lsig });
  document.addEventListener('keyup', (e) => { if (e.key === 'Alt' && revealState.alt) stepReveal({ type: 'alt', down: false }); }, { capture: true, signal: lsig });
  winInfo.element.addEventListener('pointerdown', () => { if (app.wm.activeWindowId !== winInfo.id) app.wm.focusWindow(winInfo.id); }, { capture: true, signal: lsig });
  const minRo = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => { if (minPane || fixedPane) applyMin(); }) : null;
  minRo?.observe(winInfo.element);
  const cb = {
    onTitle: (text) => { winTitle = String(text || ''); render(); },
    onMinSize: (m) => { minPane = m || null; applyMin(); },
    onFixedSize: (f) => { fixedPane = f || null; applyMin(); },
    onMeta: (m) => { meta = m || null; applySeamless(); },
    // its own header bar moves / resizes THIS window (the view routes the gesture of a satellite's window here)
    onMoveResize: (ev) => {
      const a = moveResizeAction(ev && ev.direction);
      const log = (winInfo._desktopMoveResizeLog ||= []);
      const entry = { direction: ev && ev.direction, op: a ? a.op : null, at: Date.now(), started: false };
      log.push(entry); if (log.length > 20) log.shift();
      if (!a) return;
      if (a.op === 'cancel') { entry.started = app.wm.cancelPointerOp(winInfo.id); return; }
      const opts = { press: ev.press || null, at: lastPointer };
      entry.started = a.op === 'move' ? app.wm.beginDragFromPointer(winInfo.id, opts) : app.wm.beginResizeFromPointer(winInfo.id, a.dir, opts);
    },
    onState: (changed) => {
      const act = windowStateAction(changed, { maximized: !!winInfo.isMaximized, minimized: !!winInfo.isMinimized });
      if (act) app.wm.witnessGeometry?.(winInfo.id);
      if (act === 'maximize' || act === 'restore') app.wm.toggleMaximize(winInfo.id);
      else if (act === 'minimize') { iconified = true; app.wm.minimize(winInfo.id); }
    },
    onGone: (why) => {
      if (closed) return;
      closed = true;
      winInfo._desktopSatelliteGone = why; // the raw handle the heavy suite reads
      if (why === 'lost' && winTitle && app.wm.activeWindowId === winInfo.id) showToast(t('{window} closed', { window: winTitle }), { duration: 3000 }); // only the window the person had in front says so
      app.wm.closeWindow(winInfo.id);
    },
  };
  winInfo.onResize = () => { if (iconified && !winInfo.isMinimized && handle) { iconified = false; handle.setAppState({ iconified: false }); } };
  // where the person leaves it is where this app's next satellite opens (relative to the main window)
  winInfo.onMoved = () => {
    handle?.resnap();
    const m = mainWindowOf(app, id), k = m && typeof m._desktopAppKey === 'function' ? m._desktopAppKey() : null;
    if (!k || app.wm._mobileLayout() || winInfo.isMaximized) return;
    const off = { dx: winInfo.element.offsetLeft - m.element.offsetLeft, dy: winInfo.element.offsetTop - m.element.offsetTop }, cur = appPrefs(SATELLITE_PREF_KEY)[k];
    if (!cur || cur.dx !== off.dx || cur.dy !== off.dy) saveAppPrefs(SATELLITE_PREF_KEY, (map) => setSatelliteOffset(map, k, off), t('Could not save the choice'));
  };
  // its ✕ asks the app to close THAT X window (it closes when the window goes); nothing to ask — or a second ✕ within the
  // ask window — closes this pane and hands the X window back to the main window's pane
  winInfo.onCloseRequest = () => {
    const now = Date.now();
    if (!handle || !handle.bound || (askedAt && now - askedAt <= OUTER_CLOSE_AGAIN_MS)) { winInfo._desktopCloseVerdict = { act: 'close', why: handle && handle.bound ? 'again' : 'not-bound' }; return true; }
    if (!handle.close()) { winInfo._desktopCloseVerdict = { act: 'close', why: 'refused' }; return true; }
    askedAt = now; winInfo._desktopCloseVerdict = { act: 'ask-window', wid };
    return false;
  };
  winInfo.onClose = () => { closed = true; off(); clearTimeout(revealTimer); minRo?.disconnect(); try { handle?.dispose(); } catch {} handle = null; };
  // bind to the session's ONE view — now, or when the main window's view appears (a replay may come first)
  const bindTo = (entry) => {
    if (closed || handle || !entry || !entry.view || typeof entry.view.attachSatellite !== 'function') return;
    off();
    handle = entry.view.attachSatellite(mount, wid, cb);
    winInfo._desktopSatellite = handle; // the raw handle the heavy suite reads
    render();
    if (fresh && !quiet) lateFocus(handle, { win: winInfo, since: satAt });   // B-c87d: a bind that comes late never takes the keys the person put elsewhere
  };
  const waiters = viewWaiters.get(id) || viewWaiters.set(id, new Set()).get(id);
  let lonely = null;
  function off() { waiters.delete(bindTo); clearTimeout(lonely); }
  waiters.add(bindTo);
  lonely = setTimeout(() => { if (!handle && !closed) { closed = true; winInfo._desktopSatelliteGone = 'no-main'; app.wm.closeWindow(winInfo.id); } }, 15000); // no main window of this app ever came: nothing to show
  bindTo(mainViews.get(id));
  render();
  return inFront(winInfo);
}

// ── WINDOW-TYPE REGISTRATION (Plugin Ph1) ── one window per app session
registerWindowType({
  type: 'desktop-app', label: 'Desktop app', icon: ICON,
  action: 'openDesktopApp', replay: (app, spec, { syncId } = {}) => app.openDesktopApp(spec?.id, { syncId, wid: Number(spec?.wid) || 0, title: typeof spec?.title === 'string' ? spec.title : '' }),
});

// round 3 A3: the same Scale ▸ rows on the title-bar / taskbar / window-list menu of a desktop-app window
registerMenuItem({
  menu: 'window', group: '1_window', order: 35, id: 'window/desktop-app-scale', kind: 'scale',
  when: (c) => !!c.win && c.win.type === 'desktop-app' && typeof c.win._desktopAppScaleItems === 'function' && cap({ caps: c.win._desktopAppCaps }, 'scales'),
  label: () => t('Scale'), children: (c) => c.win._desktopAppScaleItems(),
});
// round 3 lane B (seamless §3.3): with the bars folded the window menu is the way to every control of the window —
// Show window frame ▸ (per app), Keep running, Stop app — the same rows the ⋯ carries
const isXpraApp = (c) => !!c.win && c.win.type === 'desktop-app' && cap({ caps: c.win._desktopAppCaps }, 'seamless');
registerMenuItem({
  menu: 'window', group: '1_window', order: 34, id: 'window/desktop-app-frame', kind: 'frame',
  when: (c) => isXpraApp(c) && typeof c.win._desktopAppFrameItems === 'function',
  label: () => t('Show window frame'), children: (c) => c.win._desktopAppFrameItems(),
});
// desktop lane E (D2 / D3): Share with agent… and Ask an agent to take control… on the title-bar / taskbar / window-list
// menu — every rung, this machine's apps only (the same rows the ⋯ carries)
const isShareable = (c) => !!c.win && c.win.type === 'desktop-app' && typeof c.win._desktopAppShareable === 'function' && c.win._desktopAppShareable();
registerMenuItem({
  menu: 'window', group: '1_window', order: 38, id: 'window/desktop-app-share', kind: 'share',
  when: isShareable, label: () => t('Share with agent…'), run: (c) => { c.win._desktopAppShare(); },
});
registerMenuItem({
  menu: 'window', group: '1_window', order: 39, id: 'window/desktop-app-ask', kind: 'ask',
  when: isShareable, label: () => t('Ask an agent to take control…'), run: (c) => { c.win._desktopAppAsk(); },
});
registerMenuItem({
  menu: 'window', group: '1_window', order: 36, id: 'window/desktop-app-keep', kind: 'keep',
  when: (c) => !!c.win && c.win.type === 'desktop-app' && typeof c.win._desktopAppCanKeep === 'function' && c.win._desktopAppCanKeep(),
  label: () => t('Keep running'), run: (c) => { c.win._desktopAppKeep(); },
});
registerMenuItem({
  menu: 'window', group: '1_window', order: 37, id: 'window/desktop-app-stop', kind: 'stop',
  when: (c) => !!c.win && c.win.type === 'desktop-app' && typeof c.win._desktopAppCanStop === 'function' && c.win._desktopAppCanStop(),
  label: () => t('Stop app'), run: (c) => { c.win._desktopAppStop(); },
});

/** A one-line HTML label for lists (escaped — labels come from the user's own
 *  command line and sync to every client). */
