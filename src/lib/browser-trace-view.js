// THE ACTION TRACE'S CLIENT HALF (agent browser P5 — docs/design-agent-browser-v2.md
// §4.5, D7 / D35). Nothing is decided here: the server's recorder writes the
// entries (src/server/browser-trace.js), the PURE model names every rule
// (src/browser-trace.js), and this module DRAWS them on three surfaces:
//
//   · THE TOOL CARD (the transcript): a shell tool call whose command drives
//     the agent browser (`commandDrivesBrowser`) carries a `.chat-browser-trace`
//     holder (chat-renderers); `createCardTraceLoader(view)` fills it — ONE
//     batched fetch for every holder a render produced (the union of their
//     windows, then `assignEntriesToWindows` gives each card exactly its own
//     actions), thumbnails ALWAYS (D7 (c): the after-frame of every action as a
//     strip), the full entry list behind the card's own expander (D35), and a
//     live `browser-trace-appended` re-queues the newest cards. A STOPPED
//     conversation's cards still find their actions: the ask carries the
//     conversation id and the route resolves the key through the bindings
//     store — a review is done after the fact, which is the point.
//   · THE ENTRY DIALOG: before / after side by side, the position DRAWN on the
//     picture (a dot for a point, a rectangle for the element's box — geometry
//     from `overlayGeometry`, in the drawn picture's CSS px, so the overlay is
//     right at any window size), the command, the position line, the result
//     and duration; ← / → step through the list the click came from.
//   · THE TIMELINE (the live view's third pane, `createTraceTimeline`): the
//     session's actions on the pane you are looking at (the profile's scope),
//     seeded by one GET and grown by the stream's `trace` records.
// While the hub still reads the record after a start, each says so in the list's place and asks again by itself (`recordAsker`,
// B-574d «first read»): never «no actions» for a list that is not read yet.
//   · THE AGENT BROWSER WINDOW (window type `browser-profiles`, ⚙ → Tools →
//     Agent browser…, the rail's window-with-a-dot, `app.openBrowserProfiles({focus})`;
//     titled "Browser profiles" before the faces rename): the housekeeping
//     view — states with their why, sizes, trace digests, recordings and the
//     per-profile screencast opt-in (D7), the orphans to adopt or set aside
//     (§8 step 3), the set-aside ledger where the ONE permanent deletion is
//     the user's click (D8), the sweep. Nothing here proposes a deletion.
//
// The frames are drawn through `img.src` (never markup — the image-overlay
// law); every string from the wire goes through textContent; theme vars only,
// SVG icons only. A frame is a SECRET of a logged-in page (§6.4): the dialog
// says how long it is kept, and nothing here caches a byte.
import { t, tc, deviceLocale } from './i18n.js';
import { clockOf, dateOf, stampAt } from './page-time.js';
import { needLine, needDoorButton, settingsDoor } from './need-line.js'; // lane ui-needs-a-button pick 5: the trace switches' doors
import { SETTINGS_SCHEMA } from './settings-schema.js';   // row B-ae8c: the refused line names the list's setting as Settings does
import { fetchJson, createModalShell, showToast, showConfirmDialog, showInputDialog, showContextMenu, escHtml, attachPopoverClose, heldWordsOf } from './utils.js';   // B-50e7: heldWordsOf — the settings held, said by the family's one table
import { registerWindowType, svgIcon16 } from './window-types.js';
import { registerMenuItem } from './contributions.js';
import { btn, el as chromeEl, icon as chromeIcon } from './channel-chrome.js';
import { createBackendIcon } from './agent-meta.js';
import { whoChips, foldChips, CHIPS_WIDE, allAgentsSentence } from './browser-who-model.js';
import { openWhoDialog, nameHelpers } from './browser-who-dialog.js';
import { mountLinkedVibeSpaces } from './browser-peer-links.js';   // row B-98ea lane B: the asking side's part of «Linked VibeSpaces» (r12199)
import { openNewProfileDialog } from './browser-new-profile.js'; // lane browser-admin: the panel's New profile…
import { machineStepWords } from './browser-new-profile-model.js'; // row B-456e: «Use it here» on a machine with no browser to run: the one command
import { openBuildDialog, openOwnEngine } from './browser-build-dialog.js'; // lane browser-admin 2a: a row's Change build…
import { cardBuildLine, engineShort, engineTip, ownNextWords, ownCannotWords, machineRefusalWords, restartRefusalWords, temporaryBrowserWords } from './browser-build-model.js'; // lane browser-admin 2a: the row's Chrome build line (PURE words); B-53df: a restart's refusal by its code
import { cliRowWords, cliOfferLabel, cliConfirmWords, cliOutcomeWords } from './browser-cli-model.js'; // lane browser-admin 2b: the Browser CLI row
import { UI_ICONS } from './icons.js';
import { memoryText } from '../runaway-guard.js';
import { metaChanged } from '../task-delta.js'; // PURE (lane task-group-fanout): a Task Group's title / membership moved
import { startUnreadyWords, startText, startSaid } from '../browser-fact.js'; // r15311 (2): a start whose time ran out, in the page's language
import { stepWord } from '../browser-cover.js'; // row B-8b15 (主开发 r8038): a press refused as covered / not judged, said on its step
import { stuckWords, unresponsiveWords } from '../browser-stuck.js'; // lane browser-stuck: a profile row whose page waits on a dialog / does not respond
import { frameUrl, bytesText, traceSummary, timelineLabel, positionText, overlayGeometry, traceWindowFor, unionWindow, assignEntriesToWindows, armGapFor, EPHEMERAL_SCOPE, TRACE_BYTES_PER_PROFILE, foldFits, visibleEntries, isFitEntry, fitCount, mayRunText /* r15335 */ } from '../browser-trace.js'; // lane trace-fits: the page-size fold
import { sessionOfEntry, sessionOrdinals } from '../browser-sessions.js'; // 2026-09-27: the live view's session dividers + Sessions list (PURE)
import { humanStateLine, humanRefusalText } from '../browser-human.js'; // BROWSE YOURSELF (B-6ae8): the row's "You are browsing it" line (PURE)
import { dividerText, sessionRowText, sessionReplays, retentionText, sizeText, traceHeldText, sweepHeldText, sweepNotDoneText /* r4703 */, noPictureText, recordText } from './browser-session-words.js'; // the words every session surface shares
import { displayFactText } from './browser-display-words.js';
import { rowLine, rowFold, rowMenu, gridNeed, orphanOrder, usageLine as usageCell, diskFold, linkedReadOf, stateLines, deleteRequest, deleteRefusal, refusedWhere, standsText, useHereConfirm, useHereRefusal, pressUseHere, goingWords, goingEnded } from './browser-panel-model.js'; // design 015 (lane browser-panel-tidy): the row's line / fold / menu (PURE)
import { createPasskeysSection, isPhoneWidth } from './browser-passkeys-view.js'; // lane passkey-ui: a profile's Passkeys table
import { barLayout, chipLineLayout } from './live-bar-layout.js'; // design 015 §2b: a cell's line never wraps — what does not fit folds by width (the bar-fold rule) // lane headless-fallback: a browser that runs headless because the machine has no desktop session says so
import { createTakeoverSection, takeoverWindowTitle } from './browser-takeover-queue.js'; // lane browser-takeover-queue: «Waiting for you» — the takeover requests, above Profiles
import { viaChip } from './browser-way-words.js';
import { openProxyDialog, sayProxyRefusal } from './browser-proxy-dialog.js'; // B-8b87: a profile's proxy and its login (kept in the vault)
import { PROXY_REFUSALS } from './browser-proxy-model.js'; // B-8b87 cure: a proxy refusal in the page's words (B-7aef: said by browser-proxy-dialog.js's sayProxyRefusal)
import { openExitDialog } from './browser-exit-dialog.js'; // the exit check (the owner 2026-11-17)
import { openEnvironmentDialog } from './browser-environment-dialog.js'; // B-9584 U3: the profile's environment
import { agentUpdateAction, isAgentOld } from './agent-update-door.js'; // row B-456e: «Use it here» refused by an agent too old for it
import { registerBrowserProfileCommands } from './browser-profile-commands.js'; // B-acb9: a plugin's window opens this card's «Proxy…» / «Check the exit…»
import { techFold } from './plain-words.js';   // r3104: where a damaged list's bytes are kept — in the fold, never on the face

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const STRIP_MAX = 12;
const FLUSH_MS = 150;
const APPEND_DEBOUNCE_MS = 600;

/** takeover C3: an ephemeral browser's state in the device's words. */
/** B-346d (主开发 r9766): THE PRESS IS REAL — a conversation's browser's Stop: offered while it runs, AND while its own daemon still
 *  stands though the record is not live (`e.silent`: the keeper's mark — its start found that daemon still the same process and not
 *  answering, and told the person to press Stop here); never a greyed control under a hint → { enabled, title } */
export function ephemeralStopOf(e) {
  if (!e) return { enabled: false, title: t('Not running') };
  if (!e.live && e.silent) return { enabled: true, title: t('Its browser is not answering — Stop ends it, and the conversation\'s next command starts a new one') };
  if (!e.live) return { enabled: false, title: t('Not running') };
  // lane browser-resume (§3.9): what a stop keeps is said from the kept fact (its logins + tabs, tabs only, or nothing)
  return { enabled: true, title: e.kept && e.kept.kind === 'checking' ? t('Stop this browser now — the conversation\'s next command starts it again (what it keeps is still being checked)') /* B-7a30: its folder not checked yet — never a claim either way */ : (e.kept && e.kept.kind === 'full' ? t('Stop this browser now — its logins and tabs are kept; the conversation\'s next command starts it again') : (e.kept ? t('Stop this browser now — its tabs are kept, a login in it is not; the conversation\'s next command starts it again') : t('Stop this browser now — the conversation\'s next command starts it again (a login in it is gone)'))) };
}
/** B-346d (主开发 r9923 (ii)): THE TOAST SAYS WHAT THE KEEPER REPLIED — a Stop's reply ({ browser }) whose state reads failed (something it
 *  named still stands) is never told «Stopped» → { type, text } */
export function stopToastOf(reply, label) {
  const b = reply && reply.browser;
  if (b && b.elsewhere) return { type: 'warn', text: b.elsewhere.state === 'another' ? t('{label} was not closed: another VibeSpace uses it now — its row says what you can do', { label: String(label || '') }) : t('{label} was not closed: its machine does not know it as this VibeSpace\'s — its row says what you can do', { label: String(label || '') }) };   // row B-456e U2: another one is named only where the machine named one
  { const st = standsText(b, t); if (st) return { type: 'error', text: `${String(label || '')} — ${st}` }; }   // 主开发 r15769: why, and the one act that makes Stop work
  if (b && b.state === 'failed') return { type: 'error', text: t('{label} is NOT stopped — something it named still stands; its row says what', { label: String(label || '') }) };
  if (mayRunText(b)) return { type: 'error', text: `${String(label || '')} — ${t('its browser may still be running')}` };   // r15335: its machine could not be asked, or its stop failed there
  return { type: null, text: t('Stopped {label}', { label: String(label || '') }) };
}
export const sayStop = (reply, label) => { const st = stopToastOf(reply, label); showToast(st.text, st.type ? { type: st.type, duration: 9000 } : { duration: 4000 }); };
export function ephemeralStateText(e) {
  if (!e) return '';
  if (e.state === 'ready') return e.adopted ? t('running (adopted)') : t('running');
  if (e.state === 'starting') return t('starting');
  if (e.state === 'failed') return t('failed');
  if (e.state === 'stopped') return e.endedEarly ? t('found gone early') : e.stoppedBy === 'idle' ? t('idled out') : e.stoppedBy === 'manager' ? t('stopped by a conversation with a key') : t('stopped'); // B-346d law 2: a daemon gone before its idle timeout never reads «idled out»; lane browsers-stop: who stopped it
  return t('not started');
}

/** The kind word for a position (the wire's closed kinds → the device's words). */
export function positionKindText(position) {
  const k = position && position.kind;
  if (k === 'point') return t('click at');
  if (k === 'box') return t('element');
  if (k === 'target') return t('target');
  if (k === 'keys') return t('keys');
  if (k === 'scroll') return t('scroll');
  if (k === 'navigation') return t('navigate to');
  if (k === 'viewport') return t('page size'); // lane S4 verify r1 F6: the live view's own resize
  return t('input');
}
/** hh:mm:ss for a row. */
export function clockText(at) { const d = new Date(Number(at) || 0); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`; }
/** The one-line status of an entry. */
export function statusText(e) {
  if (!e) return '';
  // row B-8b15 (主开发 r8038): a press the hub refused as covered says so in its own words (nothing was pressed — never «failed»); a
  // press the hub did not judge carries that note beside its outcome
  const cw = stepWord(e.cover);
  if (e.cover && e.cover.state === 'covered') return t(cw);
  const note = cw ? ` · ${t(cw)}` : '';
  if (e.ok === false) return t('failed') + (e.error ? `: ${String(e.error)}` : '') + note;
  if (e.ok === true) return t('ok') + (Number.isFinite(e.durationMs) ? ` · ${Math.round(e.durationMs)} ms` : '') + note;
  return t('no result') + note;
}
const coveredClass = (e) => (e && e.cover && e.cover.state === 'covered' ? ' covered' : ''); // row B-8b15: drawn apart from a press that landed
/** The retention sentence every surface repeats (§6.4: the UI says so). */
/** 2026-09-27 (the owner: "按照容量，每个浏览器 profile 最多保留 1GB 记录"): by SIZE only — the limit the server
 *  answered (`limit`, the setting), else the 1 GiB default; the oldest frames go first, every action list stays. */
let knownLimit = TRACE_BYTES_PER_PROFILE; // the last limit the server answered (the housekeeping view / a sessions list)
export function noteTraceLimit(n) { if (Number(n) > 0) knownLimit = Number(n); }
export function retentionSentence(limitBytes = null) {
  return retentionText(Number(limitBytes) > 0 ? Number(limitBytes) : knownLimit);
}

// ── lane trace-fits (2026-10-01): THE PAGE-SIZE FOLD every surface draws ──
// The owner: every resize / move of the live view re-fits the page and was a row of its own — the Actions list was all
// "view fit". The recorder already folds a storm into one entry (src/browser-trace.js F1); here CONSECUTIVE fit entries
// fold into ONE dim row (PURE `foldFits`), the counts say agent actions with the fits beside, and ONE per-device
// preference (this toggle, localStorage, default OFF) expands them wherever a list is drawn.
const SHOW_FITS_KEY = 'vibespace.browserTrace.showFits';
export function showFitsPref() { try { return localStorage.getItem(SHOW_FITS_KEY) === '1'; } catch { return false; } }
export function setShowFitsPref(on) { try { if (on) localStorage.setItem(SHOW_FITS_KEY, '1'); else localStorage.removeItem(SHOW_FITS_KEY); } catch { /* a device without storage keeps the default */ } }
/** The toggle — a <label> wrapping its checkbox (a named control); `onChange(on)` runs after the preference is written. */
export function fitsToggle({ onChange = null } = {}) {
  const lab = el('label', 'browser-trace-fits-toggle');
  const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = showFitsPref();
  lab.title = t('Every resize or move of the live view fits the page to it and is recorded. Off: consecutive page-size changes are one dim row. On: each is its own row with its frames.');
  cb.onchange = () => { setShowFitsPref(cb.checked); onChange && onChange(cb.checked); };
  lab.append(cb, document.createTextNode(' ' + t('Show page-size changes')));
  return { el: lab, input: cb, sync: () => { cb.checked = showFitsPref(); } };
}
/** The fold row's words: "Live view fitted ×N · 1072×907 (last)". */
export function fitRowText(row) {
  const size = positionText(row && row.last && row.last.position) || '';
  return row && row.n > 1 ? t('Live view fitted ×{n} · {size} (last)', { n: row.n, size }) : t('Live view fitted · {size}', { size });
}
export function fitRowTitle(row) { return t('{n} page-size change(s) between {from} and {to} — the live view was resized or moved and the page fitted to it; click for the last one.', { n: row ? row.n : 0, from: clockText(row ? row.at : 0), to: clockText(row ? row.lastAt : 0) }); }
/** The count line: "N action(s)[ · M failed][ · K page-size change(s)]" — fits beside, never in N. */
export function countText(s) {
  const base = s.n ? t('{n} action(s)', { n: s.n }) + (s.failed ? ' · ' + t('{n} failed', { n: s.failed }) : '') : '';
  const fits = s.fits ? t('{n} page-size change(s)', { n: s.fits }) : '';
  return base && fits ? base + ' · ' + fits : base || fits;
}

// ── the thumbnail strip ──
/** A strip of after-frame thumbnails (the before-frame when nothing repainted, or when the action failed before anything
 *  could); a run of page-size changes is ONE dim thumb (its last frame, "×N") unless the toggle expands them. */
export function renderTraceStrip(container, entries, { onOpen = null, max = STRIP_MAX, expand = showFitsPref() } = {}) {
  container.replaceChildren();
  const rows = foldFits((entries || []).filter(Boolean), { expand });
  const list = visibleEntries(rows);
  const shown = rows.slice(Math.max(0, rows.length - max));
  for (const r of shown) {
    const e = r.kind === 'fits' ? r.last : r.entry;
    const b = el('button', 'browser-trace-thumb' + (e.ok === false ? ' failed' : '') + coveredClass(e) + (r.kind === 'fits' || r.fit ? ' fits' : ''));
    b.type = 'button';
    b.dataset.traceId = e.id;
    b.title = r.kind === 'fits' ? fitRowTitle(r) : `${clockText(e.at)} · ${timelineLabel(e)} · ${statusText(e)}`;
    const which = e.after ? 'after' : (e.before ? 'before' : null);
    if (which) { const img = el('img', 'browser-trace-thumb-img'); img.alt = ''; img.loading = 'lazy'; img.draggable = false; img.src = frameUrl(e.id, which) + (isFitEntry(e) && e.n > 1 ? `?v=${e.n}` : ''); b.appendChild(img); }
    else b.appendChild(el('span', 'browser-trace-thumb-empty', t('no frame')));
    b.appendChild(el('span', 'browser-trace-thumb-label', r.kind === 'fits' ? (r.n > 1 ? `×${r.n}` : t('page size')) : String(e.action || '?')));
    b.onclick = (ev) => { ev.stopPropagation(); onOpen && onOpen(e, list); };
    container.appendChild(b);
  }
  if (rows.length > shown.length) { const more = el('span', 'browser-trace-thumb-more', t('+{n} earlier', { n: rows.length - shown.length })); container.appendChild(more); }
  return shown.length;
}

// ── the entry dialog: before / after with the overlay ──
/** Draw the position on a picture: after the image lands, the dot / rect in the drawn picture's px. */
export function drawOverlay(pane, img, entry, which) {
  const frame = entry && entry[which];
  const old = pane.querySelector('.browser-trace-overlay'); if (old) old.remove();
  if (!frame || !entry.position) return;
  const place = () => {
    const prev = pane.querySelector('.browser-trace-overlay'); if (prev) prev.remove();
    // the img is `width:100%; height:auto` inside the pane — the picture IS the box, offset by the img's position in the pane
    const g = overlayGeometry({ position: entry.position, frame, drawn: { left: img.offsetLeft, top: img.offsetTop, width: img.clientWidth, height: img.clientHeight } });
    if (!g) return;
    const o = el('div', 'browser-trace-overlay ' + g.shape + coveredClass(entry)); // row B-8b15: a covered press's mark is drawn apart
    o.style.left = `${g.left}px`; o.style.top = `${g.top}px`;
    if (g.shape === 'rect') { o.style.width = `${g.width}px`; o.style.height = `${g.height}px`; }
    pane.appendChild(o);
  };
  if (img.complete && img.naturalWidth) place(); else img.addEventListener('load', place, { once: true });
}
/**
 * B-2449 (the owner, 2026-12-02: «this picture cannot be enlarged»; 主开发 r7619: «as large as the PAGE allows»): A STEP's
 * PICTURE LARGE, OVER THE WHOLE PAGE. `host` = the page (document.body): the frame as large as the page allows — fixed over
 * it, capped by the viewport and NEVER stretched past its own pixels (max-width / max-height only: a frame smaller than the
 * page is shown at its own size) —, its click point drawn as on the small one (drawOverlay). The app's own picture overlay
 * (utils.js showImageOverlay) carries no click point and no keys, so this viewer stands beside it with the same reach. A
 * second press on it closes it, and so does Escape by the app's ONE float protocol (data-popover: the floats go first, the
 * dialog stays). It takes the focus; `onKey(key)` → true = handled: the window's own steps (← / →, the replay's Home / End /
 * Space) are handed to the window that opened it, which shows the new step in it. The image is set by its src property —
 * never markup — at the frame's own address (no new route). Its removal (either road) hands the focus back to the picture
 * the person pressed. → { show(entry, which, url), close(), isOpen(), which() }
 */
export function frameViewer(host, { onKey = null } = {}) {
  let v = null, which = null, before = null, mo = null;
  const gone = () => {
    if (mo) { mo.disconnect(); mo = null; }
    const back = before; v = null; which = null; before = null;
    if (back && back.isConnected && typeof back.focus === 'function') { try { back.focus({ preventScroll: true }); } catch { /* */ } }
  };
  const close = () => { if (v && v.isConnected) v.remove(); if (v) gone(); };
  function show(entry, w, url) {
    if (!v || !v.isConnected) {
      if (v) gone();
      before = document.activeElement;
      v = el('div', 'browser-trace-viewer');
      v.dataset.popover = '1';   // the app's Escape removes every float first (src/lib/app.js), a form's own Escape waits for it
      v.tabIndex = -1;
      v.setAttribute('role', 'dialog');
      v.setAttribute('aria-label', t('Close the large picture (Esc)'));
      v.title = t('Close the large picture (Esc)');
      const box = el('div', 'browser-trace-viewer-box');
      const img = el('img', 'browser-trace-viewer-img'); img.alt = ''; img.draggable = false;
      box.appendChild(img); v.appendChild(box);
      v.addEventListener('click', (ev) => { ev.stopPropagation(); close(); });   // the second press
      v.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' || typeof onKey !== 'function') return; if (onKey(ev.key)) { ev.preventDefault(); ev.stopPropagation(); } });   // the window's steps, handed back to it (Escape: the app's float protocol)
      host.appendChild(v);
      if (typeof MutationObserver === 'function') { mo = new MutationObserver(() => { if (v && !v.isConnected) gone(); }); mo.observe(host, { childList: true }); }
      try { v.focus({ preventScroll: true }); } catch { /* */ }
    }
    const box = v.firstChild, img = box.firstChild;
    which = w === 'before' ? 'before' : 'after';
    v.dataset.which = which;
    if (img.dataset.url !== url) { img.dataset.url = url; img.src = url; }
    drawOverlay(box, img, entry, which);
  }
  return { show, close, isOpen: () => !!(v && v.isConnected), which: () => (v && v.isConnected ? which : null) };
}
/** B-2449: a picture a person can press to see it large (a button to the keyboard too: Enter / Space). */
function pressable(node, open) {
  node.setAttribute('role', 'button');
  node.tabIndex = 0;
  node.title = t('Show this picture large');
  node.addEventListener('click', (ev) => { ev.stopPropagation(); open(); });
  node.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); ev.stopPropagation(); open(); } });
}
/** Open ONE entry; `list` = the entries it came from (← / → step through them). */
export function openTraceEntryDialog(app, entry, list = null) {
  const entries = Array.isArray(list) && list.length ? list : [entry];
  let index = Math.max(0, entries.findIndex((e) => e && e.id === entry.id));
  let viewer = null;   // B-2449: the large picture lives on the page — it goes with the dialog
  const shell = createModalShell({ id: 'browser-trace-entry-dialog', key: entry && entry.id, title: t('Browser action'), dialogClass: 'browser-trace-dialog', minWidth: '520px', escapeToClose: true, kind: 'form', onClose: () => { if (viewer) viewer.close(); } });
  if (shell.raised) return null;   // raised: the same subject's form, as it was
  const { body, overlay, close } = shell;
  // B-2449 (r7619): either picture, pressed, as large as the PAGE allows; ← / → still step this dialog (handed back by the viewer)
  viewer = frameViewer(document.body, { onKey: (k) => (k === 'ArrowLeft' ? (show(index - 1), true) : k === 'ArrowRight' ? (show(index + 1), true) : false) });
  const head = el('div', 'browser-trace-dialog-head');
  const prev = el('button', 'file-tool-btn', '←'); prev.title = t('Previous action');
  const next = el('button', 'file-tool-btn', '→'); next.title = t('Next action');
  const pos = el('span', 'browser-trace-dialog-pos');
  const cmd = el('code', 'browser-trace-dialog-cmd');
  head.append(prev, pos, next, cmd);
  const pics = el('div', 'browser-trace-dialog-pics');
  const mk = (label) => { const w = el('div', 'browser-trace-dialog-pane'); w.appendChild(el('div', 'browser-trace-dialog-cap', label)); const box = el('div', 'browser-trace-dialog-box'); const img = el('img', 'browser-trace-dialog-img'); img.alt = ''; img.draggable = false; box.appendChild(img); w.appendChild(box); return { w, box, img, cap: w.firstChild }; };
  const before = mk(t('Before')), after = mk(t('After'));
  pics.append(before.w, after.w);
  for (const [pane, which] of [[before, 'before'], [after, 'after']]) pressable(pane.box, () => { const e = entries[index]; if (e && e[which]) viewer.show(e, which, frameUrl(e.id, which)); });
  const meta = el('div', 'browser-trace-dialog-meta');
  const note = el('div', 'browser-trace-dialog-note chat-status-dim', retentionSentence());
  body.append(head, pics, meta, note);
  function show(i) {
    index = Math.max(0, Math.min(entries.length - 1, i));
    const e = entries[index];
    pos.textContent = tc('replay', '{i} of {n}', { i: index + 1, n: entries.length }) + ' · ' + clockText(e.at); // "action k of n" — the replay window's words
    cmd.textContent = String(e.text || e.action || '');
    prev.disabled = index === 0; next.disabled = index >= entries.length - 1;
    for (const [pane, which] of [[before, 'before'], [after, 'after']]) {
      const f = e[which];
      pane.box.classList.toggle('empty', !f);
      pane.box.classList.toggle('has-frame', !!f);
      pane.img.style.display = f ? '' : 'none';
      const missing = pane.box.querySelector('.browser-trace-dialog-missing'); if (missing) missing.remove();
      if (f) { pane.img.src = frameUrl(e.id, which); drawOverlay(pane.box, pane.img, e, which); }
      else { pane.box.appendChild(el('div', 'browser-trace-dialog-missing', noPictureText(e, which))); }
    }
    after.cap.textContent = e.afterSame ? t('After (nothing repainted)') : t('After');
    if (viewer.isOpen()) { const w = viewer.which(); if (e[w]) viewer.show(e, w, frameUrl(e.id, w)); else viewer.close(); }   // B-2449: the keys step the large picture too
    meta.replaceChildren();
    const row = (k, v) => { if (!v) return; const r = el('div', 'browser-trace-dialog-row'); r.appendChild(el('span', 'browser-trace-dialog-k', k)); r.appendChild(el('span', 'browser-trace-dialog-v', v)); meta.appendChild(r); };
    row(t('Action'), `${String(e.action || '')} · ${positionKindText(e.position)} ${positionText(e.position)}`.trim());
    row(t('Result'), statusText(e));
    if (e.url) row(t('Page'), String(e.url));
    if (e.profileId) row(t('Profile'), (app && app._browserProfiles && (app._browserProfiles.profiles || []).find((p) => p.id === e.profileId) || {}).label || e.profileId);
    else row(t('Profile'), t('no profile (temporary browser)')); // lane S2: plain words
  }
  prev.onclick = () => show(index - 1);
  next.onclick = () => show(index + 1);
  overlay.addEventListener('keydown', (ev) => { if (ev.key === 'ArrowLeft') { ev.preventDefault(); show(index - 1); } else if (ev.key === 'ArrowRight') { ev.preventDefault(); show(index + 1); } });
  show(index);
  return { ...shell, show, close, index: () => index, viewer };
}

// ── an ask the browser record's first read turned back ──
/** B-574d «first read» (主开发 r15310 / r15321): a list the server answered «being read» is asked again by itself, `ms` later — only while
 *  the replies say so: the first other one ends it, for nothing arms it. A hidden page does not ask; it asks once it is shown. */
export const RECORD_ASK_MS = 3000;
export function recordAsker(ask, { ms = RECORD_ASK_MS, doc = globalThis.document || null } = {}) {
  let timer = null, shown = null;
  const stop = () => { if (timer) clearTimeout(timer); timer = null; if (shown) doc.removeEventListener('visibilitychange', shown); shown = null; };
  const due = () => {
    timer = null;
    if (!doc || !doc.hidden) { ask(); return; }
    shown = () => { if (!doc.hidden) { stop(); ask(); } };
    doc.addEventListener('visibilitychange', shown);
  };
  return { stop, see: (r) => { if (r && r.code === 'browser_record_reading' && !timer && !shown) timer = setTimeout(due, ms); }, waiting: () => !!(timer || shown) };
}

// ── the tool card loader ──
/**
 * One per ChatView. `observe(el)` = a rendered message element (every path
 * that makes one calls it through `_applyElementMarks`, so a rebuilt history,
 * a live card and a paged-in slab all get their strip); `onAppended(msg)` =
 * the `browser-trace-appended` broadcast; `dispose()`.
 */
export function createCardTraceLoader(view) {
  // r2 L5: `armFail` = the recorder's last `browser-trace-status` arm_failed for this conversation (null once `armed`)
  const st = { queued: new Set(), timer: null, appendTimer: null, key: null, disposed: false, loads: 0, armFail: null };
  const holders = () => [...(view._messageList?.querySelectorAll?.('.chat-browser-trace') || [])];
  // B-574d «first read»: the cards the server turned back while it reads the browser record are asked again together
  const again = recordAsker(() => { for (const h of holders()) if (h.dataset.traceState === 'record') delete h.dataset.traceState; observe(view._messageList); });
  /** The ids the ask carries: the live webui id, and the conversation id for a stopped one. */
  function askParams() {
    const q = new URLSearchParams();
    const sid = String(view.sessionId || '');
    if (sid && !sid.startsWith('view-') && !view._cards) q.set('sessionId', sid);   // (`_cards`: a terminal's Cards face, under an id that is no session's)
    let ids = null; try { ids = view._getSessionIds ? view._getSessionIds() : null; } catch { ids = null; }
    const conv = ids && (ids.claudeId || ids.backendSessionId || ids.claudeSessionId);
    if (conv) q.set('conversation', String(conv));
    if (st.key) q.set('browserKey', st.key);
    return q;
  }
  /** The card's window: its own ts back 2 s, forward to the next message's ts (+2 s) or now. */
  function windowOf(holder) {
    const ts = Number(holder.dataset.traceTs) || 0;
    let nextTs = null;
    const msgEl = holder.closest('.chat-msg');
    let n = msgEl ? msgEl.nextElementSibling : null;
    // a browser SESSION card (2026-09-27) is not the next message: it lands INSIDE the call that started the browser
    // (the launch happens while the command runs) — ending the card's window there cut off the call's own actions
    while (n) { const v = n.classList && n.classList.contains('chat-browser-session') ? 0 : Number(n.dataset && n.dataset.ts); if (v > ts) { nextTs = v; break; } n = n.nextElementSibling; }
    return { id: holder.dataset.traceKey, ts, ...traceWindowFor({ ts, nextTs, now: Date.now() }) };
  }
  function observe(root) {
    if (st.disposed || !root || !root.querySelectorAll) return;
    const found = root.classList && root.classList.contains('chat-browser-trace') ? [root] : [...root.querySelectorAll('.chat-browser-trace')];
    for (const h of found) {
      if (h.dataset.traceState) continue;
      h.dataset.traceState = 'queued';
      h.dataset.traceKey = h.dataset.traceKey || ('c' + (++st.loads) + '-' + Math.random().toString(36).slice(2, 7));
      wireHolder(h);
      st.queued.add(h);
    }
    if (st.queued.size && !st.timer) st.timer = setTimeout(flush, FLUSH_MS);
  }
  function wireHolder(h) {
    const btn = h.querySelector('.chat-browser-trace-btn');
    if (btn && !btn._traceWired) { btn._traceWired = true; btn.addEventListener('click', (ev) => { ev.stopPropagation(); toggleList(h); }); }
  }
  async function flush() {
    st.timer = null;
    if (st.disposed) return;
    const hs = [...st.queued].filter((h) => h.isConnected); st.queued.clear();
    if (!hs.length) return;
    const windows = hs.map((h) => ({ h, w: windowOf(h) }));
    const u = unionWindow(windows.map((x) => x.w));
    if (!u) return;
    const q = askParams();
    if (![...q.keys()].length) { for (const { h } of windows) render(h, [], { off: false, unknown: true }); return; }
    q.set('from', String(u.from)); q.set('to', String(u.to)); q.set('limit', '1000');
    const r = await fetchJson(`/api/browser/actions?${q}`);
    if (st.disposed) return;
    again.see(r);
    if (!r || r.error) { for (const { h } of windows) render(h, [], { error: (r && r.error) || t('server unreachable'), record: recordText(r) }); return; }
    if (r.browserKey && !st.key) st.key = String(r.browserKey);
    // no key to match by (a browser the keeper never started — an agent's own agent-browser profile, an
    // unregistered directory): the honest word is NOT "no actions", it is "not traced" (2.369.145, owner
    // "为啥都是没有记录到操作" — every card on an instance whose agents drive their own profiles read that)
    const untraced = !r.browserKey && !r.sessionId;
    const byCard = assignEntriesToWindows(windows.map((x) => x.w), r.entries || []);
    for (const { h, w } of windows) render(h, byCard[w.id] || [], { off: r.traceOn === false, held: r.traceUnread || null, untraced, gap: armGapFor(w, st.armFail) });
  }
  function render(h, entries, { off = false, held = null, error = null, record = null, unknown = false, untraced = false, gap = null } = {}) {
    h.dataset.traceState = record ? 'record' : error ? 'error' : 'loaded';
    h.dataset.traceUntraced = untraced && !entries.length ? '1' : '';
    h._traceEntries = entries; h._traceRecord = record;
    const sum = h.querySelector('.chat-browser-trace-sum');
    const strip = h.querySelector('.chat-browser-trace-strip');
    const s = traceSummary(entries);
    if (sum) {
      if (record) sum.textContent = record;
      else if (error) sum.textContent = t('trace unavailable: {why}', { why: String(error) });
      else if (s.n || s.fits) sum.textContent = countText(s); // lane trace-fits: agent actions, the page-size changes beside
      else if (off && held) sum.textContent = traceHeldText();   // r3941 (3): off BY THE HOLD — its reason, no door Settings would refuse
      else if (off) { sum.textContent = t('action trace is off'); const d = settingsDoor(view && view.app, 'browser.actionTrace', { label: t('Turn on…'), kind: 'secondary' }); if (d) sum.append(' ', needDoorButton(d)); }
      else if (unknown) sum.textContent = t('no conversation id to look up');
      // r2 L5: the recorder could not tap this browser — its actions in [at, until] were NOT recorded, and that is said
      else if (gap) sum.textContent = t('not recorded until {time}: {why}', { time: clockText(gap.until), why: gap.error });
      else if (untraced) sum.textContent = t('not traced — this browser was not started through VibeSpace (Agent browser)');
      else sum.textContent = h.closest('.chat-msg')?.querySelector('.chat-tool-output-pending') ? (view?._cards ? '' : t('waiting for actions…')) : t('no recorded actions in this call');
      sum.classList.toggle('empty', !s.n);
    }
    if (strip) { const n = renderTraceStrip(strip, entries, { expand: showFitsPref(), onOpen: (e, list) => openTraceEntryDialog(view.app, e, list) }); strip.style.display = n ? '' : 'none'; }
    if (h.dataset.traceOpen === '1') renderList(h);
  }
  function renderList(h) {
    const list = h.querySelector('.chat-browser-trace-list'); if (!list) return;
    list.replaceChildren();
    const entries = h._traceEntries || [];
    if (!entries.length) { list.appendChild(el('div', 'chat-status-dim', h._traceRecord ? h._traceRecord : h.dataset.traceUntraced === '1' ? t('Actions are recorded only for browsers VibeSpace started (profiles) — this call drove a browser of its own.') : t('No actions were recorded in this call.'))); return; }
    // lane trace-fits: consecutive page-size changes are ONE dim row (the toggle in the live view's Actions pane expands them)
    const rows = foldFits(entries, { expand: showFitsPref() });
    const open = visibleEntries(rows);
    for (const r of rows) {
      if (r.kind === 'fits') {
        const fr = el('button', 'browser-trace-row fits chat-status-dim'); fr.type = 'button'; fr.dataset.traceId = r.id; fr.dataset.fits = String(r.n);
        const top = el('div', 'browser-trace-row-top');
        top.appendChild(el('span', 'browser-trace-row-time', clockText(r.at) + (r.n > 1 ? '–' + clockText(r.lastAt) : '')));
        top.appendChild(el('span', 'browser-trace-row-fits', fitRowText(r)));
        fr.appendChild(top);
        fr.title = fitRowTitle(r);
        fr.onclick = (ev) => { ev.stopPropagation(); openTraceEntryDialog(view.app, r.last, open); };
        list.appendChild(fr);
        continue;
      }
      const e = r.entry;
      const row = el('div', 'browser-trace-row' + (e.ok === false ? ' failed' : '') + coveredClass(e) + (r.fit ? ' fits' : ''));
      const top = el('div', 'browser-trace-row-top');
      top.appendChild(el('span', 'browser-trace-row-time', clockText(e.at)));
      top.appendChild(el('code', 'browser-trace-row-cmd', String(e.text || e.action || '')));
      top.appendChild(el('span', 'browser-trace-row-status', statusText(e)));
      const pos = el('div', 'browser-trace-row-pos', `${positionKindText(e.position)} ${positionText(e.position)}`.trim());
      const pics = el('div', 'browser-trace-row-pics');
      for (const which of ['before', 'after']) {
        const b = el('button', 'browser-trace-thumb'); b.type = 'button'; b.title = which === 'before' ? t('Before') : t('After');
        if (e[which]) { const img = el('img', 'browser-trace-thumb-img'); img.alt = ''; img.loading = 'lazy'; img.draggable = false; img.src = frameUrl(e.id, which); b.appendChild(img); }
        else b.appendChild(el('span', 'browser-trace-thumb-empty', t('no frame')));
        b.appendChild(el('span', 'browser-trace-thumb-label', which === 'before' ? t('before') : (e.afterSame ? t('after (same)') : t('after'))));
        b.onclick = (ev) => { ev.stopPropagation(); openTraceEntryDialog(view.app, e, open); };
        pics.appendChild(b);
      }
      row.append(top, pos, pics);
      list.appendChild(row);
    }
    list.appendChild(el('div', 'browser-trace-row-note chat-status-dim', retentionSentence()));
  }
  function toggleList(h) {
    const list = h.querySelector('.chat-browser-trace-list'); if (!list) return;
    const open = h.dataset.traceOpen === '1';
    h.dataset.traceOpen = open ? '0' : '1';
    list.style.display = open ? 'none' : '';
    const btn = h.querySelector('.chat-browser-trace-btn'); if (btn) btn.classList.toggle('active', !open);
    if (!open) renderList(h);
  }
  /** A new entry for this conversation: the newest cards whose window may hold it are asked again (debounced). */
  function onAppended(msg) {
    if (st.disposed || !msg || !msg.entry) return;
    const mine = (msg.sessionId && msg.sessionId === view.sessionId) || (st.key && msg.browserKey === st.key);
    if (!mine) return;
    const at = Number(msg.entry.at) || Date.now();
    for (const h of holders()) { const w = windowOf(h); if (at >= w.from - 2000 && at <= w.to + 2000) { delete h.dataset.traceState; } }
    if (st.appendTimer) clearTimeout(st.appendTimer);
    st.appendTimer = setTimeout(() => { st.appendTimer = null; observe(view._messageList); }, APPEND_DEBOUNCE_MS);
  }
  /** r2 L5: the recorder's `browser-trace-status` for this conversation — `arm_failed` (its verbs until `until` are
   *  not recorded, and why) or `armed` (cleared); the cards whose window it covers are asked again (debounced). */
  function onStatus(msg) {
    if (st.disposed || !msg || msg.type !== 'browser-trace-status') return;
    // r4060 (3): the settings' LIFT is every conversation's — its cards are asked again at once (they said the hold's words)
    const mine = msg.code === 'settings-lifted' || (msg.sessionId && msg.sessionId === view.sessionId) || (st.key && msg.browserKey === st.key);
    if (!mine) return;
    st.armFail = msg.code === 'arm_failed' ? { code: 'arm_failed', at: Number(msg.at) || Date.now(), until: Number(msg.until) || 0, error: String(msg.error || '') } : null;
    for (const h of holders()) delete h.dataset.traceState;
    if (st.appendTimer) clearTimeout(st.appendTimer);
    st.appendTimer = setTimeout(() => { st.appendTimer = null; observe(view._messageList); }, APPEND_DEBOUNCE_MS);
  }
  function dispose() { st.disposed = true; again.stop(); if (st.timer) clearTimeout(st.timer); if (st.appendTimer) clearTimeout(st.appendTimer); st.queued.clear(); }
  return { observe, onAppended, onStatus, dispose, flush, state: () => ({ queued: st.queued.size, key: st.key, loads: st.loads, armFail: st.armFail }) };
}

// ── the live view's timeline pane ──
/**
 * The session's actions on ONE pane (the profile's scope, or the ephemeral
 * one): `load({profileId, ephemeral})` seeds from GET, `push(entry)` grows it
 * from the stream's `trace` record (deduped by id), `clear()` on a pane switch.
 * 2026-09-27 (browser SESSIONS): the pane opens with a `Sessions` list (newest
 * first — when · how long · how many actions, each with Replay) and the actions
 * below it carry a DIVIDER where a session begins ("Session 3 · started 10:02");
 * the list is re-read when a session starts or ends (`onSessions`), and a view
 * of a STOPPED browser still has it (`sessionsCount`, the live window opens the
 * pane then).
 */
export function createTraceTimeline(app, { sessionId, browserKey: ownKey = null, reload = null } = {}) {
  // BROWSE YOURSELF (B-6ae8): the user's own browsing window has no session — its pane reads HIS key (`hu-…`, the route's
  // `browserKey`), the profile's scope
  const askBy = () => (sessionId ? { sessionId } : ownKey ? { browserKey: ownKey } : null);
  const root = el('div', 'browser-live-trace');
  const sessBox = el('div', 'browser-live-sessions');
  const sessHead = el('div', 'browser-live-sessions-head', t('Sessions'));
  const sessList = el('div', 'browser-live-sessions-list');
  sessBox.append(sessHead, sessList);
  sessBox.style.display = 'none';
  const head = el('div', 'browser-live-trace-head');
  const count = el('span', 'browser-live-trace-count', '');
  // lane trace-fits: the toggle expands the folded page-size changes (shown once there are any)
  const toggle = fitsToggle({ onChange: () => { st.showFits = showFitsPref(); renderList(); renderHead(); } });
  toggle.el.style.display = 'none';
  head.append(count, toggle.el);
  const listEl = el('div', 'browser-live-trace-list');
  const empty = el('div', 'browser-live-trace-empty chat-status-dim', '');
  root.append(sessBox, head, listEl, empty);
  const st = { entries: [], ids: new Set(), scope: undefined, off: false, loading: false, error: null, record: null, known: false, seq: 0, sessions: [], ordinals: new Map(), browserKey: ownKey || null, conversation: null, lastSid: undefined, sessTimer: null, rows: new Map(), sessRows: new Map(), folds: new Map(), divs: new Map(), showFits: showFitsPref() };
  function scopeQuery() { if (st.scope === undefined) return ''; return st.scope === null ? EPHEMERAL_SCOPE : String(st.scope); }
  const agentCount = () => st.entries.filter((e) => !isFitEntry(e)).length;
  const fitTotal = () => st.entries.reduce((n, e) => n + fitCount(e), 0);
  function renderHead() {
    const fits = fitTotal();
    const none = !st.entries.length, words = none ? st.record : null;   // B-574d «first read»: the record's own sentence stands where the list would
    if (st.error) count.textContent = t('trace unavailable: {why}', { why: String(st.error) });
    else if (words || (none && st.loading && !st.off)) count.textContent = '';   // no number before an answer named one
    else if (st.off && st.offHeld) count.textContent = traceHeldText();   // r3941 (3)
    else if (st.off) { count.textContent = t('action trace is off'); const d = settingsDoor(app, 'browser.actionTrace', { label: t('Turn on…'), kind: 'secondary' }); if (d) count.append(' ', needDoorButton(d)); } // lane ui-needs-a-button pick 5
    else count.textContent = countText({ n: agentCount(), failed: 0, fits }) + ' · ' + t('newest last');
    toggle.el.style.display = fits && !st.error ? '' : 'none';
    toggle.sync();
    empty.textContent = words || t('No actions yet — every agent action lands here with its before / after frames.');
    empty.style.display = words ? '' : !none || st.off || st.error || st.loading ? 'none' : '';
  }
  const openList = () => visibleEntries(foldFits(st.entries, { expand: st.showFits }));
  function rowFor(e) {
    const row = el('button', 'browser-live-trace-row' + (e.ok === false ? ' failed' : '') + coveredClass(e) + (isFitEntry(e) ? ' fits' : '')); row.type = 'button'; row.dataset.traceId = e.id;
    const which = e.after ? 'after' : (e.before ? 'before' : null);
    const thumb = el('span', 'browser-live-trace-thumb');
    if (which) { const img = el('img', 'browser-trace-thumb-img'); img.alt = ''; img.loading = 'lazy'; img.draggable = false; img.src = frameUrl(e.id, which) + (isFitEntry(e) && e.n > 1 ? `?v=${e.n}` : ''); thumb.appendChild(img); }
    const text = el('span', 'browser-live-trace-text');
    text.appendChild(el('span', 'browser-live-trace-time', clockText(e.at)));
    text.appendChild(el('span', 'browser-live-trace-label', timelineLabel(e) + (isFitEntry(e) && e.n > 1 ? ` ×${e.n}` : ''))); // a coalesced fit, expanded, says how many it stands for
    text.appendChild(el('span', 'browser-live-trace-status', statusText(e)));
    row.append(thumb, text);
    row.title = String(e.text || '');
    row.onclick = () => openTraceEntryDialog(app, e, openList());
    return row;
  }
  /** lane trace-fits: ONE dim row per run of page-size changes, keyed by its first fit and patched in place. */
  function foldRow(r) {
    let node = st.folds.get(r.id);
    if (!node) { node = el('button', 'browser-live-trace-row fits fold chat-status-dim'); node.type = 'button'; node.dataset.traceId = r.id; st.folds.set(r.id, node); }
    const sig = JSON.stringify([r.n, r.lastAt, r.last.id, positionText(r.last.position), r.failed]);
    if (node.dataset.sig !== sig) {
      node.dataset.sig = sig; node.dataset.fits = String(r.n);
      const e = r.last;
      const which = e.after ? 'after' : (e.before ? 'before' : null);
      const thumb = el('span', 'browser-live-trace-thumb');
      if (which) { const img = el('img', 'browser-trace-thumb-img'); img.alt = ''; img.loading = 'lazy'; img.draggable = false; img.src = frameUrl(e.id, which) + (e.n > 1 ? `?v=${e.n}` : ''); thumb.appendChild(img); }
      const text = el('span', 'browser-live-trace-text');
      text.appendChild(el('span', 'browser-live-trace-time', clockText(r.at) + (r.n > 1 ? '–' + clockText(r.lastAt) : '')));
      text.appendChild(el('span', 'browser-live-trace-label', fitRowText(r)));
      node.replaceChildren(thumb, text);
      node.title = fitRowTitle(r);
      node.onclick = () => openTraceEntryDialog(app, r.last, openList());
    }
    return node;
  }
  /** The session an entry belongs to (its tag, else the implicit session of a pre-session record). */
  const sidOf = (e) => sessionOfEntry(e, st.sessions);
  function dividerFor(sid) {
    const s = st.sessions.find((x) => x.id === sid) || null;
    const words = s ? dividerText(st.ordinals.get(sid) || 1, s.startAt) : t('Session {k} · started {time}', { k: st.ordinals.size + 1, time: '…' });
    let d = st.divs.get(sid || '');
    if (!d) { d = el('div', 'browser-live-trace-divider'); d.dataset.session = sid || ''; st.divs.set(sid || '', d); }
    if (d.textContent !== words) d.textContent = words;
    return d;
  }
  /** Rebuild the list from the entries, the SAME row nodes kept (keyed by id), a divider where a session begins;
   *  consecutive page-size changes are ONE dim row unless the toggle expands them (lane trace-fits). */
  function renderList() {
    const nodes = [];
    let prev;
    for (const r of foldFits(st.entries, { expand: st.showFits })) {
      const first = r.kind === 'fits' ? r.entries[0] : r.entry;
      const sid = sidOf(first);
      if (sid !== prev && sid) nodes.push(dividerFor(sid));
      prev = sid;
      if (r.kind === 'fits') { nodes.push(foldRow(r)); continue; }
      let n = st.rows.get(r.entry.id); if (!n) { n = rowFor(r.entry); st.rows.set(r.entry.id, n); }
      nodes.push(n);
    }
    st.lastSid = prev;
    listEl.replaceChildren(...nodes);
  }
  function renderSessions() {
    const list = st.sessions;
    sessBox.style.display = list.length ? '' : 'none';
    sessHead.textContent = `${t('Sessions')} (${list.length})`;
    const out = list.map((x) => {
      let r = st.sessRows.get(x.id);
      if (!r) {
        r = el('div', 'browser-live-session'); r.dataset.session = x.id;
        const txt = el('span', 'browser-live-session-text');
        const b = btn(t('Replay'), () => app.openBrowserReplay?.({ browserKey: st.browserKey || x.browserKey || null, conversation: st.conversation, session: x.id }), 'browser-live-session-replay');
        b.title = t('Watch this browser session again, action by action');
        r.append(txt, b);
        st.sessRows.set(x.id, r);
      }
      const words = sessionRowText(x);
      const txt = r.firstChild;
      if (txt.textContent !== words) txt.textContent = words;
      // BROWSE YOURSELF (B-6ae8): the user's own session offers Replay only once something of his was recorded
      { const rb = r.lastChild; const show = x.holder !== 'user' || sessionReplays(x); if (rb && rb.style.display !== (show ? '' : 'none')) rb.style.display = show ? '' : 'none'; }
      r.classList.toggle('open', !!x.open);
      return r;
    });
    const kids = sessList.childNodes;
    for (let i = 0; i < out.length; i++) if (kids[i] !== out[i]) sessList.insertBefore(out[i], kids[i] || null);
    while (kids.length > out.length) sessList.removeChild(kids[kids.length - 1]);
    for (const k of [...st.sessRows.keys()]) if (!list.some((x) => x.id === k)) st.sessRows.delete(k);
  }
  // B-574d «first read»: the pane the server turned back while it reads the browser record is loaded again (`reload` = the window's own way in)
  const again = recordAsker(() => { if (reload) reload(); else load({ profileId: st.scope }); });
  async function loadSessions() {
    if (!askBy()) return;
    const q = new URLSearchParams(askBy());
    const sc = scopeQuery(); if (sc) q.set('profile', sc); const my = st.seq;
    const r = await fetchJson(`/api/browser/sessions?${q}`);
    if (my !== st.seq) return;   // closed, cleared, switched or loaded again meanwhile: this reply is not its own (a load asks for the list anew)
    again.see(r);
    if (!r || r.error) return; // the actions still show; the list is an addition, its absence says nothing false
    noteTraceLimit(r.limit);
    st.sessions = Array.isArray(r.sessions) ? r.sessions : [];
    st.browserKey = r.browserKey || st.browserKey; st.conversation = r.conversation || null;   // (whose list it is: the browser may have been another conversation's before, row B-8656)
    st.ordinals = sessionOrdinals(st.sessions);
    renderSessions(); renderList();
  }
  /** A new entry (or, lane trace-fits, a REPLACED fit row under its run's id — patched in place); `render: false` while
   *  a load seeds many at once. */
  function push(entry, { render = true } = {}) {
    if (!entry || !entry.id) return false;
    if (st.ids.has(entry.id)) {
      const i = st.entries.findIndex((e) => e.id === entry.id);
      if (i < 0) return false;
      st.entries[i] = entry; st.rows.delete(entry.id);
    } else { st.ids.add(entry.id); st.entries.push(entry); }
    const sid = sidOf(entry);
    if (sid && !st.sessions.some((x) => x.id === sid)) onSessions(); // a session the list has not heard of yet — re-read it
    if (render) { renderList(); renderHead(); listEl.scrollTop = listEl.scrollHeight; }
    return true;
  }
  function clear() { st.entries = []; st.ids = new Set(); st.rows = new Map(); st.folds = new Map(); st.divs = new Map(); st.lastSid = undefined; listEl.replaceChildren(); st.error = null; st.record = null; st.known = false; st.loading = false; st.seq++; again.stop(); st.sessions = []; st.ordinals = new Map(); st.sessRows = new Map(); sessList.replaceChildren(); sessBox.style.display = 'none'; renderHead(); }
  /** A session started or ended on this conversation's browser: re-read the list (debounced). */
  function onSessions() { if (st.sessTimer) clearTimeout(st.sessTimer); st.sessTimer = setTimeout(() => { st.sessTimer = null; loadSessions(); }, 500); }
  /** Seed (or re-seed after a reconnect — same scope keeps what it has, `push` dedups; a pane switch clears first). */
  async function load({ profileId = undefined } = {}) {
    if (st.scope !== profileId || st.error) { st.scope = profileId; clear(); }
    if (!askBy()) return;
    again.stop(); const my = ++st.seq; st.loading = true; renderHead();
    const q = new URLSearchParams({ ...askBy(), limit: '300' });
    const sc = scopeQuery(); if (sc) q.set('profile', sc);
    const [r] = await Promise.all([fetchJson(`/api/browser/actions?${q}`), loadSessions()]);
    if (my !== st.seq) return;   // the pane was switched, cleared or loaded again meanwhile
    again.see(r);
    st.loading = false; st.record = recordText(r);
    if (!r || r.error) { st.error = st.record ? null : (r && r.error) || t('server unreachable'); renderHead(); return; }
    st.off = r.traceOn === false; st.offHeld = r.traceUnread || null;
    if (r.browserKey) st.browserKey = r.browserKey;
    st.known = true;
    for (const e of r.entries || []) push(e, { render: false });
    st.entries.sort((a, b) => (Number(a.at) || 0) - (Number(b.at) || 0));   // a step pushed before this list came (the record was still being read) stands at its own time, not above the older ones
    renderList();
    renderHead();
    listEl.scrollTop = listEl.scrollHeight;
  }
  renderHead();
  function dispose() { st.seq++; again.stop(); if (st.sessTimer) clearTimeout(st.sessTimer); st.sessTimer = null; }
  // lane trace-fits: `count()` = the agent's actions (the window's "Actions (N)"); the fits are `fits()`
  return { el: root, load, push, clear, dispose, unread: () => !st.entries.length && (!!st.record || !st.known), onSessions, count: () => st.entries.filter((e) => !isFitEntry(e)).length, fits: fitTotal, sessionsCount: () => st.sessions.length, browserKey: () => st.browserKey, state: () => ({ n: agentCount(), entries: st.entries.length, fits: fitTotal(), folds: listEl.querySelectorAll('.browser-live-trace-row.fold').length, fitRows: listEl.querySelectorAll('.browser-live-trace-row.fits:not(.fold)').length, showFits: st.showFits, off: st.off, error: st.error, record: st.record, waiting: again.waiting(), scope: st.scope, sessions: st.sessions.length, dividers: listEl.querySelectorAll('.browser-live-trace-divider').length }) };
}

// ── THE BROWSER PROFILES PANEL (§6.4 / §8 step 3 / D7 / D8) ──
// The panel over `GET /api/browser/housekeeping`: every profile with its
// STATE and WHY, its size (measured in a child, cached), its trace digest and
// its recordings, the per-profile screencast opt-in (D7), the orphans under
// ~/.agent-browser for the user to ADOPT or set aside (§8 step 3), the
// set-aside ledger where THE one permanent deletion is the user's click (D8),
// the sweep. Nothing here proposes a deletion; a cookie jar is somebody's
// login. Re-rendered from the three broadcasts while open; the ws handler is
// removed on close.
const PANEL_TYPE = 'browser-profiles';
const PANEL_REFRESH_DEBOUNCE_MS = 1200;
/** The state words — one per entry of the PURE closed set (pinned by the suite). */
/** 主开发 r9685 (3) / r10204 (row B-d62d's follow): THE ONE READER of a failed start's clause, for BOTH rows — a conversation's own
 *  (the keeper's ephemerals() row) and a named one (its browser record, as list() hands it): the line said after the driver's own
 *  sentence, or null when the row is not failed or names nothing. `w` = the panel's words ({t} at the least) */
export function openLeftLineOf(row, w = { t }) {
  const ol = row && row.state === 'failed' && row.openLeft && typeof row.openLeft === 'object' ? row.openLeft : null;
  return ol ? (stateLines({}, { openLeft: ol, w }).find((l) => l.key === 'open-left') || null) : null;
}
export function stateText(state) {
  switch (state) {
    case 'not-ours': return t('not ours');
    case 'in-use': return t('in use');
    case 'held': return t('stopped · held by a conversation');   // r14992: a conversation's lease beside a browser that is NOT running — never «in use», never «running»
    case 'live': return t('running');
    case 'recent': return t('recent');
    case 'stale': return t('stale');
    case 'kept': return t('kept');
    default: return String(state || '');
  }
}
/** `3 d ago` / `5 h ago` / `12 min ago` / `just now`; '' for unknown. */
/** lane browser-profile-clone: a day in the device's locale ("copied from X on 8 Oct 2026" / "2026年10月8日"). */
function cloneDateText(ms) { return dateOf(ms, { full: true }); }
export function agoText(ms) {
  if (ms === null || ms === undefined || !Number.isFinite(Number(ms))) return '';
  const s = Math.max(0, Math.round(Number(ms) / 1000));
  if (s < 60) return t('just now');
  if (s < 5400) return t('{n} min ago', { n: Math.round(s / 60) });
  if (s < 172800) return t('{n} h ago', { n: Math.round(s / 3600) });
  return t('{n} d ago', { n: Math.round(s / 86400) });
}
/**
 * A profile row's state in the device's words, from the row's STRUCTURE (2026-09-28, the naive-user verifier: the server's
 * English `why` — "attached by 2 session(s)", "last used 0 h ago" — sat inside the zh / ja panel; `why` stays the agent's
 * and the CLI's sentence).
 */
export function rowWhyText(r) {
  const x = r || {};
  const closed = x.browserClosed === 'browser_unstable' ? (x.closedHow === 'failing' ? t('its browser could not be started; VibeSpace stopped trying (Stop resets it)') : t('its browser keeps closing; VibeSpace stopped starting it (Stop resets it)'))
    : x.browserClosed === 'profile_locked' ? t('its folder is held by another browser')
      : x.browserClosed === 'browser_engine_older' ? t('its browser is closed, and the one it would start is older than the one that last opened the profile (Change build…)')
      : x.browserClosed ? t('its browser is closed (the next command starts it again)') : x.mayRun ? t('its browser may still be running') : '';   // r15335: the row's `mayRun`
  const age = Number.isFinite(Number(x.ageMs)) && x.ageMs !== null ? Number(x.ageMs) : null;
  const w = rowStateWhy(x, closed, age);
  // lane browsers-stop: a named profile a conversation's key stopped says so, as the short-lived rows do (ephemeralStateText)
  return x.stoppedBy === 'manager' && w ? `${w} · ${t('stopped by a conversation with a key')}` : w;
}
function rowStateWhy(x, closed, age) {
  switch (x.state) {
    case 'held': { const n = Number(x.held) || 0; return x.buildMissing && x.buildMissing.code === 'browser_engine_older' ? t('its browser is stopped, and does not start until you choose another build for it (Change build…)') : n === 1 ? t('its browser is stopped; 1 conversation holds it — its next command starts it again') : t('its browser is stopped; {n} conversations hold it — their next command starts it again', { n }); }   // r14992
    case 'in-use': { const n = Number(x.held) || 0; const head = n === 1 ? t('1 conversation uses it') : t('{n} conversations use it', { n }); return closed ? `${head} · ${closed}` : head; }
    case 'live': return closed || t('its browser is running');
    case 'recent': return t('written {ago}; it may still be in use', { ago: agoText(age) });
    case 'stale': return t('unused for {n} days; listed, never deleted by itself', { n: Math.round((age || 0) / 86400000) });
    case 'kept': return age === null ? t('never used yet') : t('last used {ago}', { ago: agoText(age) });
    case 'not-ours': return t("VibeSpace doesn't keep this profile's folder here, so it is only listed");
    default: return String(x.why || '');
  }
}
/**
 * design 015 §2b (lane browser-panel-tidy): ONE cell line that never wraps — every item keeps its width; what does not
 * fit folds, from the end, into the line's "+n" pill (the bar-fold rule, PURE barLayout: priority 0 never folds).
 * `items` = [{el, priority}] in DOM order (the line's flex items, one gap). → the folded items ([] while unlaid).
 * `chip` (r600 (2), a CHIP line): { first: the first chip's index (-1: none), compactPxOf(el) → a chip's width without its own
 * words (0: none), minPxOf(el) → the first chip's minimum } — PURE chipLineLayout: the words yield first, the first chip is squeezed
 * before it folds whole (classes is-compact / is-squeezed, drawn by the chip's own CSS rule).
 */
export function fitLine(line, items, more, moreText, chip = null) {
  const width = line.getBoundingClientRect().width;
  if (!(width > 0)) return [];
  for (const it of items) { it.el.style.display = ''; it.el.classList.remove('is-compact', 'is-squeezed'); }   // measured at full width
  more.textContent = moreText(items.filter((it) => it.priority > 0).length); more.style.display = '';
  const px = (e) => e.getBoundingClientRect().width;
  const gap = parseFloat(getComputedStyle(line).columnGap) || 0;
  const rows = items.map((it, i) => { const c = chip && typeof chip.compactPxOf === 'function' ? chip.compactPxOf(it.el) : 0; return { key: String(i), px: px(it.el), priority: it.priority, ...(c > 0 ? { compactPx: c } : {}) }; });
  const fi = chip && Number.isInteger(chip.first) && chip.first >= 0 && chip.first < items.length ? chip.first : -1;
  const plan = chip ? chipLineLayout({ widthPx: width, items: rows, gapPx: gap, overflowPx: px(more), firstKey: fi >= 0 ? String(fi) : null, firstMinPx: fi >= 0 && typeof chip.minPxOf === 'function' ? chip.minPxOf(items[fi].el) : 0 })
    : barLayout({ widthPx: width, items: rows, gapPx: gap, overflowPx: px(more) });
  const folded = new Set(plan.overflow.map(Number)), compact = new Set((plan.compact || []).map(Number));
  items.forEach((it, i) => { it.el.style.display = folded.has(i) ? 'none' : ''; if (chip) { it.el.classList.toggle('is-compact', compact.has(i)); it.el.classList.toggle('is-squeezed', plan.squeezed === String(i)); } });
  more.style.display = 'none';
  return items.filter((_, i) => folded.has(i));
}
// ── OWNER RULING A (2026-09-26): WHO CAN USE a profile — the row's "Who can use it" cell, Rename…, Delete… ──
/**
 * THE "WHO CAN USE IT" CELL of one profile row (2026-09-27 — a LIST of conversations and Task Groups; design 015: the
 * table's third column): l1 = the VALUE ("All agents" — lane everyone-principal: the All chip, "(N more rows)" when
 * rows are kept beside it — or one chip per row of the list — a conversation by its backend glyph and name, dim with a
 * hollow dot when not running; a Task Group by the people glyph and its title, amber when deleted — at most CHIPS_WIDE,
 * then folded by WIDTH into "+N more" (`fit`, the bar-fold rule: nothing wraps, nothing is cut) and the house text
 * button "Change…" (never folds; the dialog, src/lib/browser-who-dialog.js); l2 = the amber "Nobody can use it now…"
 * line when every row is dead. KEYED IN PLACE: the cell element and its chips are kept across loads and broadcasts —
 * chips reconciled by `data-key`, a text replaced only when it changed — so a who-change never re-creates the row or a
 * chip that did not change. Returns `{el, patch(row), fit()}`.
 */
const FIRST_NAME_MIN_PX = 30;   // r600 (2): the first chip's name never squeezed below about two characters and the ellipsis
export function whoCell(app, { onChange = null, linkNameOf = () => null } = {}) {
  const root = chromeEl('div', 'bprof-cell bprof-who');
  const line = chromeEl('div', 'bprof-l1 bprof-who-line');
  const value = chromeEl('span', 'bprof-who-value');
  // ALL AGENTS (lane everyone-principal): the value's first chip — the everyone glyph + "All agents"
  const allText = chromeEl('span', 'bprof-who-all bprof-who-chip is-everyone');
  allText.appendChild(chromeIcon('everyone', 12, 'bprof-who-glyph'));
  const allWords = chromeEl('span', 'bprof-who-name');
  allText.appendChild(allWords);
  const chips = chromeEl('span', 'bprof-who-chips');
  const more = chromeEl('span', 'bprof-who-more');
  value.append(allText, chips, more);
  let rowNow = null, countRest = [];
  const change = btn(t('Change…'), () => { if (rowNow) openWhoDialog(app, rowNow.id, { label: String(rowNow.label || rowNow.id), onSaved: onChange }); }, 'bprof-who-change');
  line.append(value, change);
  const note = chromeEl('div', 'bprof-l2 bprof-who-nobody');
  note.appendChild(chromeIcon('alert', 11));
  const noteText = chromeEl('span', '');
  note.appendChild(noteText);
  // 主开发 r7996: the linked chips' own line (a tight row keeps «All agents» and every chip readable — both names, never one cut to nothing)
  const linkedLine = chromeEl('div', 'bprof-l2 bprof-who-linked');
  root.append(line, linkedLine, note);
  const nodes = new Map();   // chip key → node
  const setText = (n, v) => { if (n.textContent !== v) n.textContent = v; };
  function chipNode(c) {
    let n = nodes.get(c.key);
    const sig = JSON.stringify([c.kind, c.cls, c.glyph, c.name, c.reach || '', c.live, c.amber, c.tooltip, c.backend, !!c.only]);
    if (n && n.dataset.sig === sig) return n;
    if (!n) { n = chromeEl('span', 'bprof-who-chip'); n.dataset.key = c.key; nodes.set(c.key, n); }
    n.dataset.sig = sig;
    n.textContent = '';
    // 主开发 r7853: the chip's class and glyph are the model's (whoChips: a conversation, a Task Group, a linked VibeSpace) — never a kind read here
    n.className = 'bprof-who-chip ' + (c.cls || 'is-session') + (c.stopped ? ' is-stopped' : '') + (c.amber ? ' is-amber' : '');
    if (c.glyph === 'users' || c.glyph === 'link') n.appendChild(chromeIcon(c.glyph, 12, 'bprof-who-glyph'));
    else if (c.glyph === 'backend') { const bi = createBackendIcon(c.backend || 'claude', { className: 'bprof-who-glyph' }); bi.setAttribute('aria-hidden', 'true'); n.appendChild(bi); }
    else n.appendChild(chromeEl('span', 'bprof-who-dot'));
    n.appendChild(chromeEl('span', 'bprof-who-name', c.name));
    if (c.kind === 'task' && !c.dead) n.appendChild(chromeEl('span', 'bprof-who-reach', c.only ? t('this group only') : t('and its child groups')));   // the chain's cure (B1)
    else if (c.reach) n.appendChild(chromeEl('span', 'bprof-who-reach', c.reach));   // 主开发 r7853: a linked VibeSpace's chip — its reach words (the model's), yielding first
    n.title = c.tooltip ? c.name + ' — ' + c.tooltip : c.name;
    return n;
  }
  function patch(r) {
    rowNow = r;
    const h = nameHelpers(app);
    const m = whoChips(r && r.use, { t, nameOfConversation: h.nameOfConversation, taskOf: h.taskOf, linkNameOf });
    const firstLine = m.chips.filter((c) => c.line !== 2), second = m.chips.filter((c) => c.line === 2);   // 主开发 r7996: the model's line
    const f = foldChips(firstLine, CHIPS_WIDE, { t }); // CHIPS_WIDE is the upper bound; the cell's WIDTH folds the rest (fit)
    allText.style.display = m.mode === 'all' ? '' : 'none';
    setText(allWords, m.mode === 'all' ? (m.allText || t('All agents')) : '');
    allText.title = allWords.textContent; // design 015: a narrow column ellipsizes the one value before Change… is cut
    const out = f.shown.map(chipNode);
    const kids = chips.childNodes;
    for (let i = 0; i < out.length; i++) if (kids[i] !== out[i]) chips.insertBefore(out[i], kids[i] || null);
    while (kids.length > out.length) chips.removeChild(kids[kids.length - 1]);
    const out2 = second.map(chipNode), kids2 = linkedLine.childNodes;
    for (let i = 0; i < out2.length; i++) if (kids2[i] !== out2[i]) linkedLine.insertBefore(out2[i], kids2[i] || null);
    while (kids2.length > out2.length) linkedLine.removeChild(kids2[kids2.length - 1]);
    linkedLine.style.display = out2.length ? '' : 'none';
    for (const k of [...nodes.keys()]) if (!m.chips.some((c) => c.key === k)) nodes.delete(k);
    chips.style.display = out.length ? '' : 'none';
    countRest = firstLine.slice(f.shown.length);
    setText(noteText, m.nobody || '');
    note.style.display = m.nobody ? '' : 'none';
    // BROWSE YOURSELF (B-6ae8): the list names conversations and Task Groups — never the user, who may always browse it
    const tip = (m.mode === 'all' ? allAgentsSentence(r && r.agentRoad, t) : m.linked ? t('Only the conversations, Task Groups and linked VibeSpaces listed here can use it. Picking it for another conversation (New Session, Session properties) adds that conversation.') : t('Only the conversations and Task Groups listed here can use it. Picking it for another conversation (New Session, Session properties) adds that conversation.')) + ' ' + t('You can always browse it yourself.');
    if (root.title !== tip) root.title = tip;
    root.dataset.mode = m.mode;
    fit();
  }
  /** design 015 §2b: the chips fold by WIDTH into "+N more" (its title names every folded row); Change… never folds. */
  function fit() {
    const shown = [...chips.childNodes];
    const items = [...(allText.style.display === 'none' ? [] : [{ el: allText, priority: 0 }]), ...shown.map((el) => ({ el, priority: 1 })), { el: change, priority: 0 }];
    // r600 (2): the first row is shown BY NAME at every width where Change… fits — the chips' reach words yield first, then the first
    // chip is squeezed (its name ellipsized) before it folds whole (PURE chipLineLayout)
    const wpx = (e) => (e ? e.getBoundingClientRect().width : 0), ml = (e) => (e ? parseFloat(getComputedStyle(e).marginLeft) || 0 : 0);
    const chipFit = { first: shown.length ? (allText.style.display === 'none' ? 0 : 1) : -1,
      compactPxOf: (el) => { const r = el.classList.contains('bprof-who-chip') && !el.classList.contains('bprof-who-all') ? el.querySelector('.bprof-who-reach') : null; return r ? Math.max(1, wpx(el) - wpx(r) - ml(r)) : 0; },
      minPxOf: (el) => { const r = el.querySelector('.bprof-who-reach'); return Math.max(1, wpx(el) - wpx(el.querySelector('.bprof-who-name')) - wpx(r) - ml(r) + FIRST_NAME_MIN_PX); } };
    const folded = fitLine(line, items, more, (n) => '+' + (n + countRest.length), chipFit);
    const rest = [...folded.filter((it) => it.priority > 0).map((it) => (it.el.querySelector('.bprof-who-name') || it.el).textContent), ...countRest.map((c) => c.name)];
    more.style.display = rest.length ? '' : 'none';
    setText(more, rest.length ? '+' + rest.length : ''); // the mockup's "+n" pill (its title names every folded row)
    more.title = rest.join('\n');
    more.setAttribute('aria-label', rest.length ? t('+{n} more', { n: rest.length }) : '');
  }
  return { el: root, patch, fit, chipNodes: nodes , again: () => { if (rowNow) patch(rowNow); } };
}
/** The live conversations that USE a profile (a lease or a pin) — the Delete… warning's and the narrowing's count. */
export function usersOf(row) { return (Array.isArray(row && row.usedBy) ? row.usedBy : []).filter((u) => u && (u.leased || u.pinned)); }
/** A user-action call: fetchJson never throws, so `{error}` IS the failure and must reach the user. `wordsOf(r)` = the door's
 *  own words for a refusal by its code (B-53df: the restarts); '' ⇒ the server's sentence. */
async function act(url, init, what, wordsOf = null) {
  const r = startSaid(await fetchJson(url, init), t);
  if (!r || r.error) {
    if (PROXY_REFUSALS.includes(r && r.code)) { sayProxyRefusal(r, what); return null; }   // B-8b87 cure: a proxy's refusal in the page's words, with its press (B-7aef: the profile's own move, aimed at the id the hub's answer names)
    showToast(t('{what} — {reason}', { what, reason: (r && r.error && typeof wordsOf === 'function' && wordsOf(r)) || (r && r.error) || t('server unreachable') }), { type: 'error', duration: 9000 }); return null;
  }
  return r;
}
/** B-53df: a profile row's Restart refusal in the device's words (PURE restartRefusalWords by its code). */
const restartWordsOf = (row) => (r) => restartRefusalWords(r, { label: String((row && (row.label || row.id)) || ''), machine: hostOf(row), human: humanRefusalText, step: machineStepWords(r && r.step, { machine: hostOf(row), t }) }, t);
/** row B-456e (主开发 r15909 (b)): what a paired machine refused, for a row's Stop and its Delete — the one table's words. */
const hostOf = (row) => String((row && row.host) || '');
const machineWordsOf = (row) => (r) => machineRefusalWords(r, { machine: hostOf(row) }, t);
const jsonInit = (method, body) => ({ method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });

export function openBrowserProfilesWindow(app, { syncId, focus = null, open = null } = {}) {
  for (const [, w] of app.wm.windows) if (w.type === PANEL_TYPE) { app.wm.revealWindow(w.id, { replay: !!syncId }); if (focus && w._browserProfiles) w._browserProfiles.focusRow(focus, open); return w; }
  app._hideWelcome?.();
  const winInfo = app.wm.createWindow({ title: t('Agent browser'), type: PANEL_TYPE, syncId, openSpec: { action: 'openBrowserProfiles' }, width: 860, height: 600 });
  const st = { view: null, error: null, busy: false, closed: false, timer: null, focus, open, orphansOpen: false }; // `open`: 'passkeys' (lane ui-needs-a-button)
  // KEYED (2026-09-27): each profile's "Who can use it" cell and its row are kept across loads — a load whose only change
  // for a row is its list PATCHES the cell in place; a row whose other facts moved is rebuilt around the SAME cell
  const whoCells = new Map();   // profileId → whoCell
  const rowsById = new Map();   // profileId → { row, sig }
  // 主开发 r7853: the links' names as the panel last READ them (GET /api/peer-link/links) — a linked chip names its VibeSpace by them
  const linkNames = { read: false, byId: new Map() };
  const whoCellFor = (id) => { let c = whoCells.get(id); if (!c) { c = whoCell(app, { onChange: () => load(), linkNameOf: (pid) => (linkNames.read ? (linkNames.byId.get(String(pid)) || '') : null) }); whoCells.set(id, c); } return c; };
  /** What a profile row draws OTHER than its list — equal ⇒ the row element is kept (its who cell patched). */
  // lane browser-admin: the row's AGE enters the signature as the words it prints (rowWhyText — minutes / hours), never the
  // raw `ageMs`, which moves every millisecond and rebuilt every row on every load (the keyed reuse never held: a click
  // across a load hit a detached node; the heavy UI suite caught it keeping the row a New profile… create must leave alone)
  const rowSig = (r, v) => { const { use, ageMs, disk, usage, ...rest } = r || {}; /* lane browser-disk-sample: `disk` is patched in place (patchDisk) */ /* r12828 u1: of the usage SAMPLE the signature takes what the row draws (its memory text and its over mark) — never its time, share, bytes or numbers, written anew each minute */ return JSON.stringify([rest, usage ? [memoryText(usage.memBytes, usage.memMetric), usage.over || null] : null, rowWhyText(r), r && r.egress && r.egress.checkedAt ? agoText(Date.now() - Number(r.egress.checkedAt)) : null, app.browserChipFor ? app.browserChipFor(r.id) : null, v?.limits?.recordingFloor || null, st.busy, joinRefusedOf(r.id), standingOf(r.id), pageStuckOf(r.id), autoDialogsOf(r), openLeftOf(r.id), heldOf(r.id), runningBuildOf(r.id)]); }; // row B-d62d's follow (主开发 r10204): + a failed start's clause — a row drawn before it is rebuilt when it comes, and when Stop clears it // lane browser-admin 2a: + the build its browser reports // lane browser-stuck: the page's state is part of what the row prints (+ verify r1 A6: its dialog mode)
  const root = el('div', 'bprof');
  const bar = el('div', 'bprof-bar');
  const summary = el('span', 'bprof-summary', t('Loading…'));
  // design 015 (c): the header is ONE line — the summary, an ⓘ that says how long records are kept (opened on press,
  // closed on an outside press), New profile… and ⟳; the Browser CLI row, the sweep and the retention text in full live
  // in the Maintenance section at the bottom
  const info = el('button', 'file-tool-btn bprof-info'); info.type = 'button';
  info.appendChild(chromeIcon('info', 13)); info.title = t('How long records are kept'); info.setAttribute('aria-label', info.title);
  const spacer = el('span'); spacer.style.flex = '1';
  const sweepBtn = el('button', 'file-tool-btn bprof-btn', t('Sweep now')); sweepBtn.title = t('Apply the size limit now: over it, the oldest sessions\' frames are removed and every action list stays; recordings keep their own limit — profiles are never touched');
  const refreshBtn = el('button', 'file-tool-btn bprof-btn', '⟳'); refreshBtn.title = t('Refresh');
  // lane browser-admin: THE create a person can reach without a conversation (the owner: "不能手动创建profile") — the
  // New profile… dialog (name · browser · machine · build · who can use it); the new row appears in place and is focused
  const newBtn = el('button', 'file-tool-btn bprof-btn bprof-new', t('New profile…'));
  newBtn.title = t('Create a profile: its name, which browser, the computer it runs on and who can use it');
  newBtn.onclick = () => openNewProfileDialog(app, { onCreated: (p) => { if (p && p.id) st.focus = p.id; load(); } });
  bar.append(summary, info, spacer, newBtn, refreshBtn);
  const hint = el('div', 'bprof-hint chat-status-dim');
  // lane browser-admin 2b: THE BROWSER CLI ROW — which agent-browser VibeSpace drives (the measured version, the one on
  // PATH, drift) and its ONE act; a keyed line, patched in place (its own fetch, GET /api/browser/cli); design 015: it
  // sits in the Maintenance section
  const cliRow = el('div', 'bprof-cli');
  const cliText = el('span', 'bprof-cli-text');
  const cliBtn = el('button', 'file-tool-btn bprof-btn bprof-cli-btn', '');
  cliRow.append(cliText, cliBtn);
  cliRow.style.display = 'none';
  const body = el('div', 'bprof-body');
  root.append(bar, body);
  // lane browser-takeover-queue: «Waiting for you» ABOVE Profiles — every request the person may see (the app's ONE copy:
  // GET /api/browser/takeovers + `browser-takeovers-updated`), keyed rows patched in place; the window's title says the count
  const tq = createTakeoverSection(app);
  const tqRender = (list) => { if (st.closed) return; const r = tq.render(list); try { app.wm.setTitle(winInfo.id, takeoverWindowTitle(r.n)); } catch { /* window gone */ } };
  const tqOff = typeof app.onBrowserTakeovers === 'function' ? app.onBrowserTakeovers(tqRender) : () => {};
  const tqTick = setInterval(() => tqRender(app._browserTakeovers || []), 60000); // «在等你 · 3 分钟前» moves with the clock (a row's signature carries the minute: only its words patch)
  // row B-98ea unit 1, lane A (主开发 r6995; lane hub-loop-stalls): «LINKED VIBESPACES» — the owning side's rows (each name the linked
  // VibeSpace's own words, drawn as text), its holders (a linked conversation using a profile here) with «Close its tab», and «End link»
  // (its confirm says what stops). The asking side's part (src/lib/browser-peer-links.js: this hub's copies of its links and «Add a
  // linked VibeSpace…») mounts in `linkedAsking` (主开发 r12199, form A): the section STANDS on every hub — the owning rows and the
  // unread line show as before (only while the owning list shows), the heading and the asking part always.
  const linked = el('div', 'bprof-linked bprof-section');   // the panel's section box, as section() gives every other: its padding, its head's rule
  const linkedHead = el('div', 'bprof-section-head');
  linkedHead.appendChild(el('span', 'bprof-section-title', t('Linked VibeSpaces')));
  const linkedRows = el('div', 'bprof-linked-rows');
  const linkedAsking = el('div', 'bprof-linked-asking');
  const linkedUnread = el('div', 'bprof-linked-unread chat-status-dim');   // 主开发 r10441 (b): a read that did not answer, said in one line
  linked.append(linkedHead, linkedUnread, linkedRows, linkedAsking);
  linkedUnread.style.display = 'none'; linkedRows.style.display = 'none';
  body.appendChild(linked);
  const linkedAsk = mountLinkedVibeSpaces(linkedAsking, { app });   // its handle: destroyed at the window's close (a StateSync listener on peer-link-copies)
  async function loadLinked() {
    const r = await fetchJson('/api/peer-link/links');
    if (st.closed) return;
    // 主开发 r10441 (b): NOT READ IS NEVER EMPTY — a read that did not answer keeps what was shown (its rows, the names the who cells
    // read) and says so in one line; only a read that answered draws its list, hidden only when that list is empty
    const lr = linkedReadOf(r, { hadRows: linkedRows.childElementCount > 0 });
    linkedUnread.textContent = lr.read ? '' : lr.kept ? t('The linked VibeSpaces could not be read just now — the list below is from the last read that answered') : t('The linked VibeSpaces could not be read just now');
    linkedUnread.style.display = lr.shown ? '' : 'none'; linkedRows.style.display = lr.shown ? '' : 'none';   // r12199: the owning part alone hides
    if (!lr.read) return;
    linkedRows.textContent = '';
    const links = lr.links;
    linkNames.read = true; linkNames.byId = new Map(links.map((l) => [String(l.id), String(l.name || '')]));
    for (const c of whoCells.values()) if (c && typeof c.again === 'function') c.again();   // r7853: every row's linked chips named again
    for (const l of links) {
      const row = el('div', 'bprof-linked-row');
      row.append(el('span', 'bprof-linked-name', String(l.name || '')), el('span', 'chat-status-dim', ' · ' + t('added from {from} at {time} · the name is its own', { from: String(l.from || '?'), time: stampAt(Number(l.at) || 0, { words: true }) }) + ' · ' + (l.lastUsedAt ? t('last used {time}', { time: stampAt(Number(l.lastUsedAt), { words: true }) }) : t('never used'))));
      const end = btn(t('End link'), null, 'bprof-linked-end');   // 主开发 r7695 (2): a button at rest, as the row's «Change…» (the house button)
      end.onclick = async () => {
        const n = (Array.isArray(l.holders) ? l.holders : []).reduce((a, h) => a + (Array.isArray(h.profiles) ? h.profiles.length : 0), 0);
        if (!(await showConfirmDialog({ title: t('End link'), message: t('{name} loses the use of {n} profile(s) here', { name: String(l.name || ''), n }), confirmText: t('End link'), danger: true }))) return;
        await act(`/api/peer-link/links/${encodeURIComponent(l.id)}/end`, jsonInit('POST'), t('End link'));
        loadLinked(); load();
      };
      row.append(end);
      linkedRows.append(row);
      // row B-98ea unit 2c (r8718 line 4): a hand-back whose holder ended before its next ask — the linked agent was never told
      // 主开发 r20201: …or that never said it read it: the line says what is known, and why it is no more
      for (const u of Array.isArray(l.untold) ? l.untold : []) { const v = { who: String(u.name || '?'), time: stampAt(Number(u.endedAt) || 0, { words: true }) }; linkedRows.append(el('div', 'bprof-linked-untold chat-status-dim', u.why === 'newer' ? t('An earlier hand-back to {who} was not confirmed — later ones took its place ({time})', v) : u.why === 'older' ? t('A hand-back to {who} was sent — its VibeSpace is an older version and cannot confirm receipt ({time})', v) : u.unknown ? t('A hand-back to {who} was sent — receipt was never confirmed ({time})', v) : t('A hand-back to {who} was never told — its holder ended first ({time})', v))); }
      for (const h of Array.isArray(l.holders) ? l.holders : []) for (const p of Array.isArray(h.profiles) ? h.profiles : []) {
        const hr = el('div', 'bprof-linked-holder chat-status-dim', t('in use by {who} of {name} · {label}', { who: String(h.name || '?'), name: String(l.name || ''), label: String(p.label || p.profileId || '') }));
        const close = btn(t('Close its tab'), null, 'bprof-linked-close');   // r7695 (2): the same house button
        close.onclick = async () => { await act(`/api/peer-link/holders/${encodeURIComponent(h.browserKey)}/close`, jsonInit('POST', { profileId: p.profileId }), t('Close its tab')); loadLinked(); load(); };
        // row B-98ea unit 2b (主开发 r8725): the owner WATCHES that holder's tab in the owner's own live view (watch only; a view starts nothing)
        const watch = btn(t('Watch'), null, 'bprof-linked-watch');
        watch.onclick = () => { try { app.openBrowserLinked?.({ profileId: p.profileId, key: h.browserKey, name: String(l.name || ''), who: String(h.name || ''), label: String(p.label || p.profileId || '') }); } catch { /* the live view is optional */ } };
        hr.append(watch, close);
        linkedRows.append(hr);
        if (h.noteWaits && p === h.profiles[0]) { const v = { who: String(h.name || '?'), time: stampAt(Number(h.noteAt) || 0, { words: true }) }; linkedRows.append(el('div', 'bprof-linked-untold chat-status-dim', h.noteSent ? t('Your hand-back was sent to {who} — receipt not confirmed yet ({time})', v) : t('{who} has not been told of your hand-back yet — it is sent with its next command ({time})', v))); }   // r20201
        // 主开发 r7022: what it did there — its newest commands, the verb and the time only (the action trace lists a linked holder from unit 2 on)
        const recent = Array.isArray(h.recent) ? h.recent : [];
        if (recent.length) linkedRows.append(el('div', 'bprof-linked-recent chat-status-dim', t('its last commands: {list}', { list: recent.slice().reverse().map((c) => `${String(c.verb || '?')} ${clockOf(Number(c.at) || 0)}`).join(' · ') })));
      }
    }
  }
  loadLinked();
  winInfo.content.appendChild(root);
  info.onclick = (ev) => {
    ev.stopPropagation();
    const had = root.querySelector('.bprof-info-pop');
    if (had) { had.remove(); return; }
    const pop = el('div', 'bprof-info-pop', hint.textContent);
    pop.dataset.popover = '1'; // the global Escape closes it
    root.appendChild(pop);
    pop.style.top = (bar.offsetTop + bar.offsetHeight + 2) + 'px';
    pop.style.left = Math.max(8, Math.min(info.offsetLeft - 8, root.clientWidth - pop.offsetWidth - 8)) + 'px';
    attachPopoverClose(pop, info);
  };

  const section = (title, sub) => { const s = el('div', 'bprof-section'); const h = el('div', 'bprof-section-head'); h.appendChild(el('span', 'bprof-section-title', title)); if (sub) h.appendChild(el('span', 'bprof-section-sub chat-status-dim', sub)); s.appendChild(h); body.appendChild(s); return s; };
  const cell = (row, cls, text, title) => { const c = el('span', 'bprof-cell ' + cls, text); if (title) c.title = title; row.appendChild(c); return c; };
  // 2026-09-25: the keeper's live resource reading (memBytes labelled by its metric — "412 MB (PSS)"), and its REPORT
  // sentence as the tooltip when over the threshold; the keeper never stops a browser for it
  // lane ui-plain-words browser-live-16: «内存 829 MB» on the face; the metric's name («PSS») and an over-limit reason on hover
  const usageLine = (host, u) => { const full = u ? memoryText(u.memBytes, u.memMetric) : ''; if (!full) return; const s = el('span', 'bprof-usage' + (u.over ? ' bprof-usage-over' : ''), t('Memory {size}', { size: memoryText(u.memBytes, null) })); s.title = [full, u.over ? String(u.over) : ''].filter(Boolean).join(' — '); host.appendChild(s); };
  // lane headless-fallback: the launch's DISPLAY FACT under the state (no desktop session ⇒ headless; the window is back)
  const displayLine = (host, fact) => { const txt = displayFactText(fact); if (!txt) return; const s = el('span', 'bprof-display', txt); s.title = txt; host.appendChild(s); };

  /** lane trace-fits: the live view's own page-size frames, beside the row's {used} of {size} (they go first in a sweep). */
  const fitsLine = (host, tr) => {
    if (!(Number(tr && tr.fitBytes) > 0)) return;
    const fl = el('span', 'bprof-trace-fits chat-status-dim', t('page-size frames: {size}', { size: bytesText(Number(tr.fitBytes) || 0) }));
    fl.title = t('{n} page-size change(s)', { n: Number(tr.fits) || 0 }) + ' — ' + t('Every resize or move of the live view fits the page to it and is recorded. Off: consecutive page-size changes are one dim row. On: each is its own row with its frames.');
    host.appendChild(fl);
  };
  function renderHint(v) {
    // 2026-09-27: by SIZE only (the setting, 1 GB by default) — the recordings keep their own days / MB bound
    const size = sizeText(v?.limits?.bytesPerProfile || TRACE_BYTES_PER_PROFILE);
    const days = Math.round((v?.limits?.recordingRetentionMs || 7 * 86400000) / 86400000), mb = Math.round((v?.limits?.recordingBytesPerProfile || 200 * 1048576) / 1048576);
    noteTraceLimit(v?.limits?.bytesPerProfile);
    // B-50e7: the settings held with the bound unread ⇒ the held words, never the default size as the person's (the sweep waits meanwhile)
    if (v?.limits?.settingsUnread) { hint.textContent = heldWordsOf(v.limits.settingsUnread); return; }
    hint.textContent = t('Each profile keeps its records up to {size}; over it, the oldest sessions\' frames are removed first and every action list stays. Recordings are kept {days} days or {mb} MB. Frames of a logged-in page are secrets. Nothing here deletes a profile by itself: setting one aside moves its directory beside itself, and only your click on a set-aside row deletes it.', { size, days, mb });
    if (v && v.traceOn === false && v.traceUnread) hint.append(' ', needLine({ words: traceHeldText(), tone: 'off', doors: [] }));   // r3941 (3): the hold's reason, no door
    else if (v && v.traceOn === false) hint.append(' ', needLine({ words: t('The action trace is off.'), tone: 'off', doors: [settingsDoor(app, 'browser.actionTrace', { label: t('Turn on…'), kind: 'secondary' })] }));
  }
  function renderSummary(v) {
    const rows = v?.profiles || [];
    const bytes = rows.reduce((s, r) => s + (Number(r.bytes) || 0), 0);
    const traces = rows.reduce((s, r) => s + (r.trace ? r.trace.n : 0), 0) + (v?.ephemeral?.trace?.n || 0);
    const recs = rows.reduce((s, r) => s + (r.recordings ? r.recordings.length : 0), 0);
    summary.textContent = t('{n} profile(s) · {size} on disk', { n: rows.length, size: bytesText(bytes) }) + (v?.orphans?.length ? ' · ' + t('{n} unregistered director(ies)', { n: v.orphans.length }) : '');
    summary.dataset.traces = String(traces); summary.dataset.recordings = String(recs); // design 015: the counts live on the rows
    summary.title = summary.textContent; // a narrow window ellipsizes the line; the whole of it is here (a phone wraps it — style.css)
  }
  /** lane browser-admin 2a: the build a profile's browser REPORTS (the digest's browser record — the fact, not the choice). */
  /** 主开发 r9685 (3): a failed start's clause — read only while its record is still failed (a later Stop or start leaves it) */
  function openLeftOf(id) { const b = app._browserProfiles && app._browserProfiles.browsers ? app._browserProfiles.browsers[id] : null; return openLeftLineOf(b) ? b.openLeft : null; }   // r10204: the one reader decides (its words need only t; rowSig reads it)
  /** r15305: a paired machine's start refused over a browser that runs there, by its code — read only while its record is still that failed one */
  function joinRefusedOf(id) { const b = app._browserProfiles && app._browserProfiles.browsers ? app._browserProfiles.browsers[id] : null; return (b && b.state === 'failed' && b.joinRefused) || null; }
  /** 主开发 r15769: what a Stop named and left (src/lib/browser-panel-model.js standsText) — read only while the record is still that failed one */
  function standingOf(id) { const b = app._browserProfiles && app._browserProfiles.browsers ? app._browserProfiles.browsers[id] : null; return b && b.state === 'failed' && b.standing ? { state: b.state, standing: true, standingBy: b.standingBy || null } : null; }
  /** row B-456e U1: the record's set-aside words (its view carries no process number) */
  function heldOf(id) { const b = app._browserProfiles && app._browserProfiles.browsers ? app._browserProfiles.browsers[id] : null; return b && b.held && typeof b.held === 'object' ? b.held : null; }
  function runningBuildOf(id) { const b = app._browserProfiles && app._browserProfiles.browsers ? app._browserProfiles.browsers[id] : null; return b && typeof b.runningBuild === 'string' ? b.runningBuild : null; }
  /** lane browser-stuck: the digest's `pageStuck` row fact (a dialog holds its page / it does not respond). */
  // ── lane passkey-ui (design-passkey-store §2.5): a profile's Passkeys table (src/lib/browser-passkeys-view.js) — desk: a
  // fold-out under its row that survives a rebuild; phone: a bottom sheet ──
  const pkOpen = new Map(); // profileId → the open section
  const pkCountOf = (id) => (app._browserProfiles && app._browserProfiles.passkeysHeld ? null : Math.max(0, Number((app._browserProfiles && app._browserProfiles.passkeyCounts && app._browserProfiles.passkeyCounts[id]) || 0)));   // r3261: HELD ⇒ unknown (null), never 0
  function pkClose(pid) { const o = pkOpen.get(pid); if (!o) return; pkOpen.delete(pid); o.close(); }
  function pkToggle(r) {
    if (pkOpen.has(r.id)) { pkClose(r.id); return; }
    const o = createPasskeysSection({ profileId: r.id, label: String(r.label || r.id), words: WORDS, phone: isPhoneWidth(), onClose: () => pkOpen.delete(r.id) });
    pkOpen.set(r.id, o);
    if (!o.sheet) { const had = rowsById.get(r.id); if (had && had.row.isConnected) had.row.after(o.sec); }
    o.load();
  }
  function pageStuckOf(id) { const m = app._browserProfiles && app._browserProfiles.pageStuck; return m && typeof m === 'object' && m[id] && typeof m[id] === 'object' ? m[id] : null; }
  /** verify r1 A6: a running local browser launched BEFORE the lane (its record carries no `holdDialogs` launch stamp) still
   *  has 0.38.1 accept alert + leave-page dialogs by itself until its next start — the row SAYS which mode it runs in. */
  function autoDialogsOf(r) { const b = r && app._browserProfiles && app._browserProfiles.browsers ? app._browserProfiles.browsers[r.id] : null; return !!(r && r.live && !r.host && b && b.state === 'ready' && !b.holdDialogs); }
  // design 015 (lane browser-panel-tidy): THE PROFILE ROW — one grid line of five cells (each two lines: `l1` the
  // one-glance fact, `l2` the secondary), a chevron fold for everything else, ONE primary act and ONE ⋯ menu. The words
  // and which acts exist come from the PURE model (src/lib/browser-panel-model.js); the acts themselves stay here (RUN,
  // below). A fold's open state is per row and survives a rebuild (it is not in the row signature).
  const WORDS = { t, way: (r) => viaChip(r, t) /* row B-1c15: the paired computer a profile goes out by */, state: stateText, why: rowWhyText, ago: agoText, bytes: bytesText, size: sizeText, memory: memoryText, display: displayFactText, human: humanStateLine, date: cloneDateText,
    settingName: (key) => { const row = SETTINGS_SCHEMA[key]; return row ? { label: String(row.label || '') } : null; } };   // row B-ae8c: the refused line names the list's setting as the Settings window does
  const openFolds = new Set();   // profileId → its fold is open
  /** lane browser-disk-sample: a new disk sample PATCHES the kept row (its size cell + the fold's On disk) — never a rebuild */
  const patchDisk = (row, r) => {
    const x = { w: WORDS }, c = row.querySelector('.bprof-size'), f = diskFold(r, x), fv = row.querySelector('.bprof-fold-disk');
    if (c) c.textContent = usageCell(r, x).l1; // usageCell: openBrowserProfilesWindow's own `usageLine` (the live memory cell) shadows the model's name
    if (fv) { fv.textContent = f.v; fv.title = f.title || ''; fv.classList.toggle('warn', f.tone === 'warn'); }
  };
  function profileRow(r, v) {
    const row = el('div', 'bprof-row bprof-profile'); row.dataset.profileId = r.id;
    const ps = pageStuckOf(r.id);
    const psw = ps ? stuckWords(ps, t) : null;
    const autoText = autoDialogsOf(r) ? t('Accepts leave-page dialogs by itself (typed input is lost) until its next start') : null;
    // lane browser-admin 2a: WHICH CHROME BUILD — the choice and, while it runs, the build the browser itself reports (the fold)
    const buildLine = cardBuildLine({ buildChoice: r.buildChoice, choice: r.browser, running: runningBuildOf(r.id), missing: r.buildMissing, live: !!r.live, kernelLive: r.kernelLive || null }, t); // B-cf42: + its running kernel's answer
    // lane browser-unresponsive: the keeper's verdict, in the viewer's clock ("Not answering since 16:34")
    const uw = r.unresponsive && Number.isFinite(r.unresponsive.since) ? unresponsiveWords({ since: r.unresponsive.since, cause: r.unresponsive.cause || null, label: String(r.label || r.id), clock: clockOf(r.unresponsive.since) }, t) : null;
    const x = { openLeft: openLeftOf(r.id), held: heldOf(r.id), standing: standingOf(r.id), joinRefused: joinRefusedOf(r.id), unresponsive: uw, w: WORDS, chip: app.browserChipFor ? app.browserChipFor(r.id) : null, mine: app._browserProfiles && app._browserProfiles.machine ? String(app._browserProfiles.machine.host || '') : '', stuck: psw, autoDialogs: !!autoText, autoText, buildLine, limits: v?.limits || null, now: Date.now() };
    const L = rowLine(r, x);
    const isOpen = openFolds.has(r.id);
    // ① the profile: the chevron + the name (cut, never wrapped — whole in its title and the fold), then its chips
    const ident = el('div', 'bprof-cell bprof-ident');
    const n1 = el('div', 'bprof-l1');
    const chev = el('button', 'bprof-chev'); chev.type = 'button'; chev.appendChild(chromeIcon('chevronRight', 12));
    const name = el('span', 'bprof-label', L.name.l1); name.title = L.name.title;
    n1.append(chev, name);
    const n2 = el('div', 'bprof-l2 bprof-chips');
    for (const c of L.name.chips) { const s = el('span', c.cls || 'bprof-chip', c.text); s.dataset.key = c.key; if (c.title) s.title = c.title; n2.appendChild(s); }
    n2.appendChild(el('span', 'bprof-chip bprof-chip-more'));
    ident.append(n1, n2);
    // ② the state: the dot + the word, then its ONE secondary sentence by priority (the fold lists every one)
    const state = el('div', 'bprof-cell bprof-state state-' + L.state.tone); state.title = L.state.title;
    const s1 = el('div', 'bprof-l1'); s1.append(el('span', 'bprof-dot'), el('span', 'bprof-state-word', L.state.l1));
    state.append(s1, el('div', 'bprof-l2 bprof-why' + (L.state.l2 && L.state.l2.tone ? ' ' + L.state.l2.tone : ''), L.state.l2 ? L.state.l2.text : ''));
    // ③ "WHO CAN USE IT" (2026-09-27, a LIST): the KEPT cell (patched in place, never re-created for a who-change); the
    // legacy record has no list — its words say so
    let who;
    if (L.who.kind === 'list') { const wc = whoCellFor(r.id); wc.patch(r); who = wc.el; }
    else { who = el('div', 'bprof-cell bprof-who bprof-who-legacy'); who.append(el('div', 'bprof-l1 chat-status-dim', L.who.l1), el('div', 'bprof-l2')); }
    // ④ the size on disk (never cut) and the counts (cut at the cell's end; "recording" in red)
    const use = el('div', 'bprof-cell bprof-use'); use.title = r.dir ? String(r.dir) : '';
    const u2 = el('div', 'bprof-l2 bprof-trace');
    L.usage.l2.forEach((p, i) => { if (i) u2.appendChild(document.createTextNode(' · ')); u2.appendChild(el('span', p.tone === 'rec' ? 'bprof-rec-live' : p.tone === 'warn' ? 'bprof-rec-refused' : '', p.text)); });
    use.append(el('div', 'bprof-l1 bprof-size', L.usage.l1), u2);
    // ⑤ the acts: BROWSE YOURSELF (B-6ae8, the owner 2026-09-28) — his own tab in its browser, or his open browsing
    // window — ABSENT (never greyed) where it cannot run; then the ⋯ menu with every other act
    const acts = el('div', 'bprof-cell bprof-act');
    if (L.primary) {
      const bb = el('button', 'file-tool-btn bprof-btn bprof-browse' + (L.primary.open ? ' open' : ''), L.primary.label);
      bb.title = L.primary.title;
      bb.onclick = () => { if (app.browseYourself) app.browseYourself(r.id, { label: String(r.label || r.id) }); };
      if (L.primary.id === 'use-here') { bb.className = 'file-tool-btn bprof-btn bprof-use-here'; bb.onclick = () => RUN['use-here'](r); }   // row B-456e U2: never greyed — a press while another act is on its way says so (RUN)
      if (L.primary.id === 'restart') { bb.className = 'file-tool-btn bprof-btn bprof-restart bprof-restart-primary'; bb.onclick = () => RUN.restart(r); } // lane browser-unresponsive: the hung browser's ONE way out
      acts.appendChild(bb);
    }
    const menuBtn = el('button', 'file-tool-btn bprof-more'); menuBtn.type = 'button';
    menuBtn.appendChild(chromeIcon('more', 14)); menuBtn.title = t('More actions'); menuBtn.setAttribute('aria-label', menuBtn.title);
    menuBtn.onclick = (ev) => { ev.stopPropagation(); openRowMenu(r, x, menuBtn); };
    acts.appendChild(menuBtn);
    row.append(ident, state, who, use, acts);
    // the FOLD: every fact the line leaves out, each under its label
    const fold = el('div', 'bprof-fold');
    // row B-ae8c (主开发 r12523 (c)): where its refused sites' list is changed — the setting by its name, its door beside the words
    { const rw = refusedWhere(r, x); if (rw) { const d = rw.setting ? settingsDoor(app, rw.setting, { kind: 'secondary' }) : null; const nl = needLine({ words: rw.words, tone: 'need', doors: d ? [d] : [] }); nl.classList.add('bprof-refused-where'); fold.appendChild(nl); } }
    for (const f of rowFold(r, x)) { const it = el('div', 'bprof-fold-item'); const fv = el('span', 'bprof-fold-v bprof-fold-' + f.key + (f.key === 'build' ? ' bprof-build' : '') + (f.mono ? ' bprof-mono' : '') + (f.tone ? ' ' + f.tone : ''), f.v); if (f.title) fv.title = f.title; it.dataset.key = f.key; it.append(el('span', 'bprof-fold-k', f.k), fv); fold.appendChild(it); }
    const setOpen = (on) => { fold.hidden = !on; row.classList.toggle('open', on); chev.setAttribute('aria-expanded', String(on)); chev.title = on ? t('Hide details') : t('Show details'); };
    setOpen(isOpen);
    chev.onclick = () => { const on = !openFolds.has(r.id); if (on) openFolds.add(r.id); else openFolds.delete(r.id); setOpen(on); };
    row.appendChild(fold);
    return row;
  }
  /** The ⋯ menu (showContextMenu): the model's items in order — the record switches as check rows, Delete… last in the
   *  warn colour; each row carries its act's class (`bprof-replay`, `bprof-stop`, `bprof-restart`, `bprof-forget`, …). */
  const ACT_CLASS = { 'end-held': 'bprof-end-held', passkeys: 'bprof-passkeys', record: 'bprof-record', 'record-mine': 'bprof-record-mine', replay: 'bprof-replay', build: 'bprof-build-btn', rename: 'bprof-rename', stop: 'bprof-stop', restart: 'bprof-restart', 'restart-hold': 'bprof-restart-hold', delete: 'bprof-forget' };
  function openRowMenu(r, x0, anchor) {
    const x = { ...x0, passkeys: pkCountOf(r.id) }; // lane passkey-ui: the menu's "Passkeys (n)…" reads the digest's count now
    const items = rowMenu(r, x).map((m) => {
      if (m.sep) return { separator: true };
      const check = m.check === undefined ? '' : `<span class="chan-menu-check${m.check ? ' chan-menu-check-on' : ''}">${m.check ? UI_ICONS.check : ''}</span>`;
      return { label: m.label, labelHtml: `${check}<span class="bprof-mi ${ACT_CLASS[m.id] || ''}" data-act="${escHtml(m.id)}">${escHtml(m.label)}</span>`, title: m.title || '', style: m.warn ? 'color: var(--red, #e55)' : '', action: () => { if (!st.busy && RUN[m.id]) RUN[m.id](r); } };
    });
    const rc = anchor.getBoundingClientRect();
    showContextMenu(rc.left, rc.bottom + 2, items);
  }
  /** One PATCH of a profile's switch (D7: the screencast opt-in; BROWSE YOURSELF (the owner, 4): "Also record my own
   *  actions"); the keeper answers and the row re-reads. */
  const patchSwitch = async (r, body) => { st.busy = true; await act(`/api/browser/profiles/${encodeURIComponent(r.id)}`, jsonInit('PATCH', body), t('Could not change recording')); st.busy = false; load(); };
  // THE ACTS by the model's ids — the ⋯ menu's rows run these (the primary and the who cell's Change… are their own buttons)
  const RUN = {
    passkeys: (r) => pkToggle(r), // lane passkey-ui: the profile's Passkeys table (desk: fold-out under the row; phone: a bottom sheet)
    record: (r) => patchSwitch(r, { record: !r.record }),
    'record-mine': (r) => patchSwitch(r, { recordMine: r.recordMine === false }),
    // 2026-09-27: every browser session on this profile, each with its replay (the replay window, this profile's list)
    replay: (r) => app.openBrowserReplay?.({ profileId: r.id }),
    // lane browser-admin 2a: Change build… — a Chromium profile's Chrome build (a running browser restarts; its
    // conversations are told; the dialog says so before the button)
    build: (r) => openBuildDialog(app, r.id, { label: String(r.label || r.id), onDone: () => load() }),
    // B-8b87: Proxy… — the address alone and its login from the vault (applied at the next start); «Move the password to the
    // vault» — an address saved WITH its password (never used): one press, the vault entry made and the profile rewritten
    proxy: (r) => openProxyDialog(app, r, { onDone: () => load() }),
    // the exit check (the owner 2026-11-17): a person's press, through this profile's own proxy; kept only on Keep
    'exit-check': (r) => openExitDialog(app, r, { onDone: () => load() }),
    // B-9584 U3: Environment… — time zone, language, location and its sites; the person's save, applied at the next start
    environment: (r) => openEnvironmentDialog(app, r, { onDone: () => load() }),
    'proxy-move': async (r) => {
      const res = await fetchJson('/api/vault/proxy-logins/move', jsonInit('POST', { profileId: r.id }));
      if (!res || res.error || res.ok === false) { sayProxyRefusal(res && { ...res, profileId: r.id }, t('Could not move the password'), { act: 'move' }); load(); return; }   // B-8b87 cure: the move's own words + press
      if (res) showToast(t('{label}\'s proxy password is in the vault now — the profile keeps the address alone', { label: String(r.label || r.id) }), { duration: 6000 });
      load();
    },
    // Rename… — validated like a new profile's name (unique, a human name, never a path)
    rename: async (r) => {
      const name = await showInputDialog({ title: t('Rename {label}', { label: String(r.label || r.id) }), label: t('Name'), value: String(r.label || ''), confirmText: t('Rename'), rows: [{ label: t('ID'), value: String(r.id) }] });   // B-ae8c (主开发 r11922 (a)): its ID, the one the journal names it by
      if (name === null || name === undefined || !String(name).trim() || String(name).trim() === String(r.label || '')) return;
      const res = await act(`/api/browser/profiles/${encodeURIComponent(r.id)}`, jsonInit('PATCH', { label: String(name).trim() }), t('Could not rename'));
      if (res) showToast(t('Renamed to {label}', { label: String(res.profile?.label || name) }), { duration: 4000 });
      load();
    },
    // lane H verify r5: a live NAMED profile's browser can be stopped here — the remedy the "keeps closing" notice names
    // (a Stop ends the record and its restart count); its logins stay in the profile, the next command starts it again
    stop: async (r) => { const res = await act(`/api/browser/profiles/${encodeURIComponent(r.id)}/stop`, jsonInit('POST'), t('Could not stop the browser'), machineWordsOf(r)); if (res) { sayStop(res, String(r.label || r.id)); stoppedNow(r.id, res); } load(); },   // r9923 (ii): what the keeper replied
    // (r14992 — the press's OWN answer is the row's at once, before the re-read lands: see stoppedNow)
    // lane browser-stuck: a page that does not respond — the user's Restart (never automatic)
    restart: async (r) => { const res = await act(`/api/browser/profiles/${encodeURIComponent(r.id)}/restart`, jsonInit('POST'), t('Could not restart the browser'), restartWordsOf(r)); if (res) showToast(t('Restarted {label}', { label: String(r.label || r.id) }), { duration: 4000 }); load(); },
    // verify r2 (the builder's open question 2): a browser launched before the lane still accepts leave-page dialogs
    // itself until its next start — ONE click starts that next start (the same human Restart; its tabs close, logins stay)
    // row B-456e U1 (r9826 (4)): THE PERSON's END of a browser set aside — ONE confirm that says whose it may be, then the owner's door
    'end-held': async (r) => {
      const h = heldOf(r.id) || {};
      const whose = h.whose === 'another' && h.other ? t('It may belong to the VibeSpace at {folder}.', { folder: String(h.other) }) : h.whose === 'another' ? t("It carries a VibeSpace mark other than the one this VibeSpace holds now — whose browser it is could not be told.") : h.whose === 'pending' ? t('It may belong to the VibeSpace this data folder was copied from, or be this one\'s from before a move.') : h.whose === 'program' ? t('It carries no VibeSpace launch mark: it may be your own browser or another program\'s.') : t('VibeSpace could not prove which VibeSpace started it.');
      // 主开发 r11604 F4: WHAT A PERSON IS TOLD IS TRUE — a row whose identities have no recorded start: this press ends nothing, it clears
      const yes = await showConfirmDialog({ title: t('End the browser of {label}?', { label: String(r.label || r.id) }), message: [whose, h.clearOnly ? t('VibeSpace never recorded when this browser started, so this press ends nothing: it clears the row. A browser of this profile that still runs is closed where it was started.') : t('Its processes are ended by their identity; its tabs close, the logins in its folder stay. Nothing else is touched.')].join(' '), confirmText: h.clearOnly ? t('Clear it') : t('End it') });
      if (!yes) return;
      const res = await act(`/api/browser/profiles/${encodeURIComponent(r.id)}/end-held`, jsonInit('POST'), t('Could not end the browser'));
      // 主开发 r10005 (4): each answer by name — «already exited» is a success said as such
      const rs = res && Array.isArray(res.ended) ? res.ended.map((x) => x && x.result) : [];
      // 主开发 r11584 R1 / r11585: a browser with no recorded start is never signalled, and the press CLEARS the row all the same (when
      // every other identity ended or was gone) — the words say exactly that: nothing of it was ended, and where a browser still running is closed
      const cleared = rs.includes('unrecorded') && rs.every((x) => x === 'ended' || x === 'gone' || x === 'unproven' || x === 'unrecorded');
      const notEnded = cleared ? (rs.includes('ended') ? t('Ended what VibeSpace could prove and cleared this row — one browser was not ended: VibeSpace never recorded when it started, so it cannot tell whether it still runs. If a browser of this profile still runs, close it where it was started.') : t('Cleared this row — nothing was ended: VibeSpace never recorded when that browser started, so it cannot tell whether it still runs. If a browser of this profile still runs, close it where it was started.')) : rs.includes('changed') ? t('Not ended — its folder is now held by another process; start it again to see which') : rs.includes('unproven') ? t('Not ended — that process number now belongs to another process') : rs.includes('survived') ? t('Not ended — the browser did not exit; press End again, or close it where it runs') : null;   // r11604 F5: the way on
      if (res) showToast(notEnded || ((rs.length === 0 || rs.every((x) => x === 'gone')) ? t('That browser had already exited — nothing to end') : t('Ended the browser of {label}', { label: String(r.label || r.id) })), { duration: notEnded ? 6000 : 4000 });
      load();
    },
    // row B-456e U2 (主开发 r15164): THE PRESS «Use it here» — the machine is asked first (whose it is NOW, and whether a browser runs), the
    // confirm says exactly that, and the press carries what the person read: anything that changed meanwhile asks again, with nothing done
    'use-here': async (r) => {
      if (st.busy) { showToast(t('Another act on this page is still on its way; press again in a moment')); return; }   // one act at a time, and it says so
      const base = `/api/browser/profiles/${encodeURIComponent(r.id)}`, label = String(r.label || r.id), what = t('Could not use it here'), words = (e) => useHereRefusal(e, { machine: String(r.host || ''), unready: startUnreadyWords(e && e.error, t), step: machineStepWords(e && e.step, { machine: String(r.host || ''), t }), folder: `~/.agent-browser/vs-${r.id}`, common: machineRefusalWords(e, { machine: String(r.host || '') }, t) }, t);
      // a refusal of the look or of the press, said once; an agent too old for it carries its machine's door «Update its agent…» (src/machine-needs.js agent-version)
      const refused = (e) => showToast(t('{what} — {reason}', { what, reason: words(e) || (e && e.error) || t('server unreachable') }), { type: 'error', duration: 12000, action: e && isAgentOld(e.code) ? agentUpdateAction(r.host, { app }) : undefined });
      const held = async (f) => { st.busy = true; try { return await f(); } finally { st.busy = false; } };
      const out = await pressUseHere({
        look: () => held(async () => { const a = await fetchJson(`${base}/owner`); if (a && !a.error) return a.owner; refused(a); return null; }),
        ask: (o, changed) => { const c = useHereConfirm(o, { label, changed, now: Date.now() }, t, agoText); return showConfirmDialog({ title: c.title, message: c.message, confirmText: c.confirmText, danger: !!o.running }); },
        send: (shown) => held(async () => {
          const note = showToast(t('Starting {label} here…', { label }), { pinned: true });   // it stands until the reply: a browser closes there and one starts here
          try { return await fetchJson(`${base}/use-here`, jsonInit('POST', { shown })); } finally { note.remove(); }
        }),
      });
      if (out.sent && (!out.res || out.res.error)) refused(out.res);
      else if (out.sent) showToast(t('{label} is used here now', { label }), { duration: 5000 });
      load();
    },
    'restart-hold': async (r) => {
      const yes = await showConfirmDialog({ title: t('Restart {label}?', { label: String(r.label || r.id) }), message: t('Its open tabs close (logins in the profile stay). From its next start VibeSpace holds leave-page dialogs for a decision, so nothing typed on a page is lost without a word.'), confirmText: t('Restart') });
      if (!yes) return;
      const res = await act(`/api/browser/profiles/${encodeURIComponent(r.id)}/restart`, jsonInit('POST'), t('Could not restart the browser'), restartWordsOf(r));
      if (res) showToast(t('Restarted {label}', { label: String(r.label || r.id) }), { duration: 4000 });
      load();
    },
    // Delete… — the existing two steps (set aside now, "Delete permanently" below later), and it no longer waits for you to
    // detach anything: every conversation using it is told, loses it, and its pin is cleared (owner ruling A (6))
    delete: async (r) => {
      // verify r1 (H4): Delete… while he browses it himself is refused by name (the server too) — his Close / Quit first
      if (r.human) { showToast(humanRefusalText('browsing_yourself', { label: String(r.label || r.id) }, t), { type: 'warn', duration: 9000 }); return; }
      const users = usersOf(r);
      const names = users.map((u) => u.name).filter(Boolean);
      const warn = users.length ? t('{n} conversation(s) use it — they go back to a temporary browser.', { n: users.length }) + (names.length ? ' (' + names.slice(0, 8).join(', ') + ')' : '') + ' ' : '';
      // lane remote-profile-start: a paired machine's profile is deleted WITH its folder there (no set-aside on another machine) — said before the click
      const yes = await showConfirmDialog({ title: t('Delete {label}?', { label: String(r.label || r.id) }), message: warn + (r.host && r.keepsFolder === 'held' ? (r.keepsNoFolder ? t('Only its record in this VibeSpace is deleted: its browser on {machine} is left as it is — this VibeSpace cannot prove it is its own.', { machine: String(r.host) }) /* r12690 (1): no folder named that the record does not have */ : t('Only its record in this VibeSpace is deleted: its folder and its browser on {machine} are left as they are — this VibeSpace cannot prove they are its own.', { machine: String(r.host) })) : r.host && r.keepsFolder === 'copy' ? t('Only its record in this VibeSpace is deleted: its folder on {machine} is left there — this VibeSpace is a copy and cannot prove that folder is its own.', { machine: String(r.host) }) : r.host && r.keepsFolder === 'elsewhere' ? t('Only its record in this VibeSpace is deleted: its folder on {machine} is left there — that machine does not know this VibeSpace as the one it belongs to.', { machine: String(r.host) }) : r.host ? t('Its folder on {machine} is deleted with its logins — this cannot be undone.', { machine: String(r.host) }) : t('Its logins are kept aside under “Deleted profiles” until you press Delete permanently there.'))
        // 主开发 r12565 A3: a removal of the RECORD only names what else of this VibeSpace goes with it, and is no dangerous act where
        // nothing on the machine is touched (only conversations that use it make it one)
        + (r.host && r.keepsFolder ? ' ' + t('Its passkeys saved in this VibeSpace and its “Who can use it” list go with the record.') : ''),
        confirmText: t('Delete'), danger: users.length > 0 || (!!r.host && !r.keepsFolder) });
      if (!yes) return;
      const rq = deleteRequest(r);   // 主开发 r12565 M4: the menu item's own act — the page presses exactly this
      const res = await act(rq.url, jsonInit(rq.method, rq.body), t('Could not delete'), (e) => deleteRefusal(e, t) || machineWordsOf(r)(e));
      // 主开发 r12253 ruling 1 / r12468 (A) (C): a removal of the RECORD only says what it left, in the page's language, by the keeper's code
      if (res && res.machine && res.machine.code === 'remote_held') showToast(res.machine.dir ? t('Deleted {label} here; its folder and its browser on {machine} were left as they are: this VibeSpace cannot prove they are its own', { label: String(r.label || r.id), machine: String(res.machine.host || r.host || '') }) : t('Deleted {label} here; its browser on {machine} was left as it is: this VibeSpace cannot prove it is its own', { label: String(r.label || r.id), machine: String(res.machine.host || r.host || '') }),   /* r12690 (1): the keeper's answer names no folder (dir null) — nor does the page */ { type: 'warn', duration: 12000 });
      else if (res && res.machine && res.machine.code === 'remove_unanswered') showToast(t('Deleted {label} here; {machine} had not answered when VibeSpace stopped waiting, and may still be deleting its folder there', { label: String(r.label || r.id), machine: String(res.machine.host || r.host || '') }), { type: 'warn', duration: 12000 });   // 主开发 r15909 (c)
      else if (res && res.machine && res.machine.left) showToast(t('Deleted {label}, but its folder on {machine} was left there: {why}', { label: String(r.label || r.id), machine: String(res.machine.host || r.host || ''), why: res.machine.code === 'copy_unproven' ? t('this VibeSpace is a copy and cannot prove that folder is its own') : machineRefusalWords(res.machine, { left: true }, t) || String(res.machine.left) }), { type: 'warn', duration: 12000, action: isAgentOld(res.machine.code) ? agentUpdateAction(r.host, { app }) : undefined });
      else if (res && res.machine) showToast(t('Deleted {label} and its folder on {machine}', { label: String(r.label || r.id), machine: String(res.machine.host || r.host || '') }), { duration: 7000 });
      // the moved line's must 3's should (主开发 2026-11-19 22:38Z): a Forget that only partly happened is SAID — a removal not on disk
      // yet was said by fetchJson (it finishes by itself: no «deleted» on top of it); a record removed whose folder could not be set
      // aside says so, naming the folder's path (主开发's cure read wis993v2b: «the unregistered directories» was false for a profile adopted from a folder outside the browser's own base)
      else if (res && res.notOnDisk) { /* said by fetchJson's sayNotOnDisk */ }
      else if (res && res.left) showToast(t('Deleted {label}, but its folder could not be set aside — it stays at {path}', { label: String(r.label || r.id), path: String(res.from || '') }), { type: 'warn', duration: 12000 });
      else if (res) showToast(t('Deleted {label} — kept aside until you delete it permanently', { label: String(r.label || r.id) }) + (res.detached || res.unpinned ? ' · ' + t('{n} conversation(s) no longer use it', { n: Math.max(Number(res.detached) || 0, Number(res.unpinned) || 0) }) : ''), { duration: 7000 });
      load();
    },
  };
  /** takeover C3 (design-browser-takeover §5.3): one managed EPHEMERAL browser —
   *  the record, whose conversation, its state, and the user's Stop (the
   *  profile stop route; the conversation's next command starts it again). */
  /** lane ui-plain-words browser-live-16: the record's label in words — browser-build-model.js temporaryBrowserWords (one implementation) */
  const ephemeralWords = (e) => temporaryBrowserWords(e.label, t);
  function ephemeralRow(e) {
    const row = el('div', 'bprof-row bprof-ephemeral-browser');
    row.dataset.profileId = String(e.profileId || '');
    const ident = el('div', 'bprof-ident'); ident.appendChild(el('span', 'bprof-label', ephemeralWords(e))); if (e.child) ident.appendChild(el('span', 'bprof-chip', t('sub-agent'))); ident.title = String(e.profileId || ''); row.appendChild(ident);
    // row B-e523: what it runs, or ran last, by the engine's own name (the version whole in the hover, beside the conversation's key), and where it stands to the default
    const nx = e.next || null, engine = cell(row, 'bprof-conv', engineShort(e.engine), [engineTip(e.engine, { live: !!e.live, ran: !!e.startedAt && e.state !== 'failed' }, t), String(e.browserKey || ''), e.sessionId ? t('session {id}', { id: String(e.sessionId) }) : ''].filter(Boolean).join(' · ')); // lane ui-plain-words browser-live-16: the browser key is the tooltip's, not a column of ids
    const st = cell(row, 'bprof-state state-' + (e.live ? 'live' : 'kept'), ephemeralStateText(e));
    if (e.lastError) st.title = startText(e.lastError, t);
    if (e.live) usageLine(st, e.usage);
    displayLine(st, e.display);
    { const ol = openLeftLineOf(e, WORDS); if (ol) st.appendChild(el('div', 'bprof-open-left', ol.text)); }   // 主开发 r9685 (3): a conversation's own failed start
    cell(row, 'bprof-age', e.startedAt ? t('started {ago}', { ago: agoText(Date.now() - Number(e.startedAt)) }) : '');
    const stop = el('button', 'file-tool-btn bprof-btn bprof-stop', t('Stop'));
    const so = ephemeralStopOf(e);   // B-346d r9766: offered while it runs, and while its own silent daemon still stands (never greyed under a hint)
    stop.disabled = !so.enabled;
    stop.title = so.title;
    stop.onclick = async () => { stop.disabled = true; const r = await act(`/api/browser/profiles/${encodeURIComponent(String(e.profileId || ''))}/stop`, jsonInit('POST'), t('Could not stop the browser')); if (r) sayStop(r, String(e.label || '')); load(); };   // r9923 (ii): what the keeper replied
    const acts = el('div', 'bprof-own-acts');
    // row B-e523: the engine it was made with cannot run here, so no command starts it: said on its row, with the way out (the notice in For you names this very press)
    if (e.cannot) { engine.append(el('div', 'bprof-own-cannot', ownCannotWords(e.cannot, t))); for (const to of [e.cannot.to, e.cannot.also]) if (to) { const go = el('button', 'file-tool-btn bprof-btn bprof-own-engine', to.empty ? t('Start empty on {engine}…', { engine: to.name }) : t('Use {engine}…', { engine: to.name })); go.onclick = () => openOwnEngine(e.profileId, to.engine, { onDone: () => load() }); engine.append(go); } }   // (`also`: where a person says which engine opens it)
    else if (nx) {
      const words = ownNextWords(nx, t); if (words) engine.appendChild(el('div', 'bprof-own-next' + (nx.is === 'older' || nx.is === 'back' ? ' bprof-own-cannot' : ''), words));
      if (nx.is === 'stays' || nx.is === 'older' || nx.is === 'back' || nx.is === 'picked') { const go = el('button', 'file-tool-btn bprof-btn bprof-own-engine', nx.is === 'older' ? t('Start empty on {engine}…', { engine: nx.name }) : t('Use {engine}…', { engine: nx.name })); go.onclick = () => openOwnEngine(e.profileId, nx.engine, { onDone: () => load() }); engine.appendChild(go); }
    }
    acts.appendChild(stop); row.appendChild(acts);
    // r10133 (c) / r10136: A CONVERSATION's OWN BROWSER SET ASIDE (or a holder kept from its start) has the person's End on its row
    // too — the same door, the same one confirm; the words handed to an agent never promise a control the row does not have
    if (e.held && typeof e.held === 'object') {
      const hl = stateLines({}, { held: e.held, w: WORDS }).find((l) => l.key === 'held'); if (hl) st.appendChild(el('div', 'bprof-held', hl.text));
      if (e.held.endable) { const end = el('button', 'file-tool-btn bprof-btn bprof-end-held', t('End it…')); end.title = t('End this browser by its identity — VibeSpace asks first whose it may be'); end.onclick = () => RUN['end-held']({ id: String(e.profileId || ''), label: ephemeralWords(e) }); acts.appendChild(end); }
    }
    return row;
  }
  /** lane browser-resume (§3.9): why a kept browser stopped, in the device's words (the store's closed vocabulary). */
  const keptWhyText = (w) => ({ 'turn-idle': t('released after its turn'), idle: t('idled out'), ended: t('it was found gone before its idle timeout'), heal: t('its browser was restarted'), restart: t('VibeSpace restarted'), 'conversation-gone': t('its session ended'), manager: t('stopped by a conversation with a key'), user: t('stopped by you'), agent: t('closed by the agent') }[w] || '');
  /** lane browser-resume (§3.9): ONE kept browser — a conversation's own browser's logins + tabs after it stopped. KEYED
   *  (by its browser key, rebuilt only when what it prints moved); Forget only on a stopped one (a running one says so). */
  const keptRows = new Map(); // browserKey → { row, sig }
  function keptRow(k) {
    const row = el('div', 'bprof-row bprof-kept');
    row.dataset.browserKey = String(k.browserKey || '');
    const ident = el('div', 'bprof-ident');
    ident.appendChild(el('span', 'bprof-label', String(k.label || k.browserKey || '')));
    if (k.kind === 'checking') ident.appendChild(el('span', 'bprof-chip', t('checking…'))); // B-7a30: its folder not checked since the hub started — redrawn when the check lands
    if (k.recovered) { const c = el('span', 'bprof-chip', t('found again')); c.title = t('Found again from its folder after the list of kept browsers was damaged — its tabs are not known'); ident.appendChild(c); }   // r3585
    if (k.notKept) { const c = el('span', 'bprof-chip', t('not kept')); c.title = k.notKept === 'kept_folder_taken' ? t('Not kept: its sign-ins end with it — its kept folder became a browser profile that this conversation may not use') : k.notKept === 'kept_reconcile_unfinished' ? t('Not kept: its sign-ins end with it — VibeSpace had not finished reading its kept browsers when it was handed') : k.notKept === 'kept_records_unfinished' ? t("Not kept: its sign-ins end with it — VibeSpace had not finished reading its conversations' records when it was handed") : t('Not kept: its sign-ins end with it — the note that keeps them could not be written in its folder'); ident.appendChild(c); }   // r3786 (hold 5)
    if (k.kind !== 'checking' && k.kind !== 'full') { const c = el('span', 'bprof-chip', t('tabs only')); c.title = k.kind === 'fenced' ? t('tabs only — this conversation is fenced to allowed domains, its logins are not kept') : t('tabs only — this browser had no folder of its own, its logins are not kept'); ident.appendChild(c); }
    ident.title = String(k.browserKey || '');
    row.appendChild(ident);
    const tabs = Array.isArray(k.tabs) ? k.tabs : [];
    const tc0 = cell(row, 'bprof-kept-tabs', t('{n} tab(s)', { n: tabs.length }), tabs.map((x) => (x.active ? t('on show') + ': ' : '') + (x.title ? x.title + ' — ' : '') + x.url).join('\n'));
    tc0.dataset.tabs = String(tabs.length);
    cell(row, 'bprof-size', k.kind !== 'full' ? '' : (Number(k.unmeasuredSince) > 0 ? t('not measured since {ago}', { ago: agoText(Date.now() - Number(k.unmeasuredSince)) }) : (k.bytes === null || k.bytes === undefined ? t('not measured') : bytesText(k.bytes))));   // r3786: «not measured» with its age
    const state = k.live ? t('running') : [k.stoppedAt ? t('kept since {ago}', { ago: agoText(Date.now() - Number(k.stoppedAt)) }) : '', keptWhyText(k.stoppedWhy), k.restore && k.restore.mode === 'auto' ? t('its next start reopens its tabs') : ''].filter(Boolean).join(' · ');
    cell(row, 'bprof-state state-' + (k.live ? 'live' : 'kept'), state);
    // lane browser-resume B (§3.9, the owner's ruling 2): RESUME — only while a live session carries the key (the route
    // resolves that session; a stopped conversation's row says what to do instead: never a dead button)
    if (!k.live && k.carried) {
      const rs = el('button', 'file-tool-btn bprof-btn bprof-kept-resume', t('Resume'));
      rs.title = t('Reopen this browser with its last tabs');
      rs.onclick = async () => {
        rs.disabled = true;
        const res = await act(`/api/browser/kept/${encodeURIComponent(String(k.browserKey || ''))}/resume`, jsonInit('POST'), t('Could not resume the browser'));
        rs.disabled = false;
        if (res) {
          const n = Number(res.restored) || 0;
          showToast(res.already ? t('The browser is running — reconnecting') : n ? t('Resumed — {n} tab(s) reopened', { n }) : t('Resumed — the browser runs again'), { duration: 4000 });
          if (res.sessionId) { try { app.openBrowserLive?.({ sessionId: res.sessionId }); } catch { /* the live view is optional */ } }
        }
        load();
      };
      row.appendChild(rs);
    }
    else if (!k.live && !(k.recovered && !k.conversationKnown)) row.appendChild(el('span', 'bprof-cell bprof-kept-resume-hint chat-status-dim', t('Resume the conversation to reopen its browser')));   // r3585: a found-again row no conversation names offers no Resume at all
    if (!k.live) {
      const fg = el('button', 'file-tool-btn bprof-btn bprof-kept-forget', t('Forget'));
      fg.title = t('Remove this browser\'s kept logins and tabs now');
      fg.onclick = async () => {
        const yes = await showConfirmDialog({ title: t('Forget this browser?'), message: t('Its logins and its {n} kept tab(s) are removed. The conversation\'s next browser command starts a fresh one.', { n: tabs.length }), confirmText: t('Forget'), danger: true });
        if (!yes) return;
        fg.disabled = true;
        // 主开发 r12410: a Forget refused because a browser this VibeSpace cannot prove it started holds it names the act that ends it
        const res = await act(`/api/browser/kept/${encodeURIComponent(String(k.browserKey || ''))}`, jsonInit('DELETE'), t('Could not forget the browser'), (r) => (r && r.code === 'kept_held' ? t('A browser this VibeSpace cannot prove it started still holds it — press End it… on the conversation\'s browser row, then forget it') : r && r.code === 'kept_released' ? t('A browser VibeSpace did not end still holds it — close that browser where it was started, then forget it') : ''));
        if (res && res.listSaved === false) showToast(t('{label} is forgotten, but the list of kept browsers is not saved yet: the storage is slow or does not answer. If VibeSpace restarts before it is, the browser is in the list again. Forget it once more then.', { label: String(k.label || k.browserKey || '') }), { type: 'warn', duration: 12000 });   // row B-574d (c), 主开发 r19493: this answer was said to be «Forgotten»
        else if (res) showToast(t('Forgotten {label}', { label: String(k.label || k.browserKey || '') }), { duration: 4000 });
        load();
      };
      row.appendChild(fg);
    } else row.appendChild(el('span', 'bprof-cell bprof-kept-live chat-status-dim', k.held === 'kept' || k.held === 'held' ? t('held by a browser this VibeSpace cannot prove it started — press End it… on the conversation\'s browser row to forget it') : k.held === 'released' ? t('held by a browser VibeSpace did not end — close it where it was started to forget it') : t('stop it to forget it')));   // 主开发 r12410: the row names the act that ends what holds it
    return row;
  }
  /** row B-456e U1 (r9829 (8)): an orphan folder's kind in words — held by a live process, another VibeSpace's (its lineage marker),
   *  no marker (older than the marker), or this VibeSpace's own leftover (null: the row as before) */
  function orphanKindWords(kind) {
    if (kind === 'held') return { chip: t('in use'), title: t('A running browser holds this folder — it is never set aside while it runs'), confirm: t('A running browser holds this folder now: VibeSpace refuses to set it aside until that browser stops.') };
    if (kind === 'another') return { chip: t('another VibeSpace\'s'), title: t('Its marker names another VibeSpace of this user — not an orphan of this one'), confirm: t('This folder belongs to another VibeSpace of this user (its marker says so). Set it aside only if that VibeSpace no longer exists.') };
    if (kind === 'unmarked') return { chip: t('owner unknown'), title: t('Older than VibeSpace\'s folder marker: which VibeSpace made it cannot be told'), confirm: t('Which VibeSpace made this folder cannot be told (it is older than the folder marker). Set it aside only if no VibeSpace of yours uses it.') };
    return null;
  }
  /** 主开发 r10248 (2), row B-456e: whose a listed browser may be — plain words, as far as it is known (no «mark», no number) */
  function unprovenWhose(e) {
    if (e && e.whose === 'another' && e.other) return t('It may belong to the VibeSpace at {folder}.', { folder: String(e.other) });
    if (e && e.whose === 'another') return t("It carries a VibeSpace mark other than the one this VibeSpace holds now — whose browser it is could not be told.");   // 主开发 r10448 (5) / r10631 S4: its own command line carries an id that is not the one this folder holds now — said as far as it is known (a gone hub's, or this folder's own id lost with its file, cannot be told apart)
    if (e && e.whose === 'program') return t("Nothing shows VibeSpace started it: it may be your own browser or another program's.");
    return t("VibeSpace could not tell whether it started this browser — it may be from before an update, or another VibeSpace's.");
  }
  function unprovenLabel(e) { return e && e.label ? String(e.label) : e && e.kind === 'conversation' ? t("A conversation's browser") : t('A browser of a profile this VibeSpace does not have'); }
  /** ONE ROW of THE LIST: its name, whose it may be, and «End it…» — the person's own press, behind a confirm that names whose it is */
  function unprovenRow(e) {
    const row = el('div', 'bprof-row bprof-unproven');
    const ident = el('div', 'bprof-ident'); ident.appendChild(el('span', 'bprof-label', unprovenLabel(e))); row.appendChild(ident);
    cell(row, 'bprof-why chat-status-dim', unprovenWhose(e));
    const end = el('button', 'file-tool-btn bprof-btn bprof-end-held', t('End it…'));
    end.title = t('End this browser by its identity — VibeSpace asks first whose it may be');
    end.onclick = async () => {
      const yes = await showConfirmDialog({ title: t('End this browser?'), message: [unprovenWhose(e), t('Its processes are ended by their identity; its tabs close, the logins in its folder stay. Nothing else is touched.')].join(' '), confirmText: t('End it') });
      if (!yes) return;
      const res = await act(`/api/browser/unproven/${encodeURIComponent(String(e.token || ''))}/end`, jsonInit('POST'), t('Could not end the browser'), (r) => (r && r.code === 'list_changed' ? t('This list changed — nothing was ended; open it again to see what it holds now') : null));   // 主开发 r10631 S5: the code, in the page's own words
      const rs = res ? String(res.result || '') : '';
      const notEnded = rs === 'unproven' ? t('Not ended — that process number now belongs to another process') : rs === 'survived' ? t('Not ended — the browser did not exit') : null;
      if (res) showToast(notEnded || (rs === 'gone' ? t('That browser had already exited — nothing to end') : t('Ended that browser')), { duration: notEnded ? 6000 : 4000 });
      load();
    };
    row.append(end);
    return row;
  }
  function orphanRow(o) {
    const row = el('div', 'bprof-row bprof-orphan');
    const ident = el('div', 'bprof-ident'); ident.appendChild(el('span', 'bprof-label bprof-mono', String(o.name || ''))); ident.title = String(o.dir || ''); row.appendChild(ident);
    // row B-456e U1 (r9829 (8)): its KIND, in words — never every folder called an orphan
    { const kw = orphanKindWords(o.kind); if (kw) { const c = el('span', 'bprof-chip' + (o.kind === 'held' || o.kind === 'another' ? ' bprof-chip-warn' : ''), kw.chip); c.title = kw.title; ident.appendChild(c); } }
    cell(row, 'bprof-size', o.bytes === null || o.bytes === undefined ? t('not measured') : bytesText(o.bytes));
    cell(row, 'bprof-age', o.ageMs === null || o.ageMs === undefined ? '' : t('last used {ago}', { ago: agoText(o.ageMs) }));
    const adopt = el('button', 'file-tool-btn bprof-btn', t('Adopt…')); adopt.title = t('Give this directory a name and keep it as a profile, in place');
    adopt.onclick = async () => {
      const label = await showInputDialog({ title: t('Adopt {name}', { name: String(o.name || '') }), label: t('Profile label'), placeholder: t('e.g. Shopping (old)'), confirmText: t('Adopt') });
      if (!label || !String(label).trim()) return;
      const res = await act('/api/browser/orphans/adopt', jsonInit('POST', { dir: o.dir, label: String(label).trim() }), t('Could not adopt'));
      if (res) showToast(t('Adopted as {label}', { label: String(res.profile?.label || label) }), { duration: 5000 });
      load();
    };
    const aside = el('button', 'file-tool-btn bprof-btn bprof-forget', t('Set aside')); aside.title = t('Move it beside itself and list it below — nothing is deleted until you click Delete permanently');
    aside.onclick = async () => {
      const kw = orphanKindWords(o.kind);   // row B-456e U1: whose it may be, said first
      const yes = await showConfirmDialog({ title: t('Set aside {name}?', { name: String(o.name || '') }), message: [kw && kw.confirm ? kw.confirm : '', t('The directory is moved beside itself (…forgotten-<time>) and listed under “Deleted profiles (kept aside)” below. Nothing is deleted until you click Delete permanently.')].filter(Boolean).join(' '), confirmText: t('Set aside') });
      if (!yes) return;
      const res = await act('/api/browser/orphans/forget', jsonInit('POST', { dir: o.dir }), t('Could not set aside'));
      if (res && !res.notOnDisk) showToast(t('Set aside: {from} → {to}', { from: String(res.from || ''), to: String(res.to || '') }), { duration: 7000 });   // its row not on disk: said by fetchJson's sayNotOnDisk (B-574d «browser-trace»)
      load();
    };
    row.append(adopt, aside);
    return row;
  }
  /** 主开发 r18896: on its way aside, the data drive has not answered yet (goingWords) — no press: it finishes by itself */
  function goingRow(g) {
    const w = goingWords(g, { t, clock: clockOf }), row = el('div', 'bprof-row bprof-going'); row.title = w.title;
    const ident = el('div', 'bprof-ident'); ident.appendChild(el('span', 'bprof-label', String(g.label || ''))); ident.appendChild(el('span', 'bprof-mono chat-status-dim', String(g.dir || ''))); row.appendChild(ident);
    cell(row, 'bprof-going-why', w.line);
    return row;
  }
  function forgottenRow(f) {
    const row = el('div', 'bprof-row bprof-forgotten' + (f.deletedAt ? ' deleted' : ''));
    const ident = el('div', 'bprof-ident'); ident.appendChild(el('span', 'bprof-label', String(f.label || f.name || f.from || ''))); ident.appendChild(el('span', 'bprof-mono chat-status-dim', String(f.dir || f.to || ''))); ident.title = `${String(f.from || '')} → ${String(f.dir || f.to || '')}`; row.appendChild(ident);
    cell(row, 'bprof-size', f.bytes === null || f.bytes === undefined ? '' : bytesText(f.bytes));
    cell(row, 'bprof-age', f.at ? t('set aside {ago}', { ago: agoText(Date.now() - Number(f.at)) }) : '');
    if (f.deletedAt) { cell(row, 'bprof-deleted', t('deleted {ago}', { ago: agoText(Date.now() - Number(f.deletedAt)) })); return row; }
    const del = el('button', 'file-tool-btn bprof-btn bprof-delete', t('Delete permanently')); del.title = t('The ONE permanent deletion — the directory and its cookies are gone for good');
    del.onclick = async () => {
      const yes = await showConfirmDialog({ title: t('Delete {name} permanently?', { name: String(f.label || f.name || f.from || '') }), message: t('This removes the set-aside directory for good — its cookies and logins with it. There is no undo.'), confirmText: t('Delete permanently'), danger: true });
      if (!yes) return;
      const res = await act(`/api/browser/forgotten/${encodeURIComponent(f.id)}/delete`, jsonInit('POST'), t('Could not delete'));
      if (res && !res.notOnDisk) showToast(t('Deleted permanently'), { duration: 4000 });   // its record not on disk: said by fetchJson's sayNotOnDisk (B-574d «browser-trace»)
      load();
    };
    row.appendChild(del);
    return row;
  }
  function render() {
    body.replaceChildren(tq.el); // lane browser-takeover-queue: the queue first — kept (keyed) across every render, even an error's
    if (st.error) { body.appendChild(el('div', 'bprof-error', t('Browser profiles unavailable: {why}', { why: String(st.error) }))); return; }
    const v = st.view; if (!v) return;
    renderHint(v); renderSummary(v);
    const prof = section(t('Profiles'), '');
    // design 015 §2b: THE TABLE — one template; the column titles and every row are subgrids of it
    const table = el('div', 'bprof-table');
    const head = el('div', 'bprof-head');
    for (const h of [t('Profile'), t('State'), t('Who can use it'), t('Disk · records'), '']) head.appendChild(el('span', 'bprof-th', h));
    table.appendChild(head);
    const rows = v.profiles || [];
    if (!rows.length) prof.appendChild(el('div', 'bprof-empty chat-status-dim', t('No profiles yet — create one with New profile…; an agent can make one too, or keep a conversation\'s browser from its session card.')));
    const seen = new Set();
    for (const r of rows) {
      seen.add(r.id);
      const sig = rowSig(r, v), had = rowsById.get(r.id);
      let row;
      if (had && had.sig === sig) { row = had.row; if (!r.legacy) whoCellFor(r.id).patch(r); }
      else { row = profileRow(r, v); rowsById.set(r.id, { row, sig }); }
      patchDisk(row, r);
      table.appendChild(row);
      const pko = pkOpen.get(r.id); if (pko && !pko.sheet) table.appendChild(pko.sec); // lane passkey-ui: an open table stays under its row across a rebuild
    }
    if (rows.length) prof.appendChild(table);
    for (const id of [...rowsById.keys()]) if (!seen.has(id)) { rowsById.delete(id); whoCells.delete(id); openFolds.delete(id); pkClose(id); }
    // takeover C3: every conversation's managed ephemeral browser — watched like a profile, gone with its conversation
    // design 015 (a): the browsers without a profile — their records' count and size in this section's head (no pseudo-row)
    const et = v.ephemeral?.trace || { n: 0, bytes: 0 };
    const ephs = section(t('Temporary browsers'), t('one for each conversation that browses without a profile — it stops when idle and goes with the conversation') + ' · ' + (et.reading ? t('actions are still being read') : (et.n ? t('{n} action(s)', { n: et.n }) : t('no actions')) + ' · ' + t('{used} of {size}', { used: bytesText(Number(et.used) || 0), size: sizeText(Number(et.limit) || v?.limits?.bytesPerProfile || TRACE_BYTES_PER_PROFILE) })));
    fitsLine(ephs.firstChild, et);
    const erows = Array.isArray(v.ephemeralBrowsers) ? v.ephemeralBrowsers : [];
    if (!erows.length) ephs.appendChild(el('div', 'bprof-empty chat-status-dim', t('None — no conversation has browsed without a profile since its start.')));
    for (const e of erows) ephs.appendChild(ephemeralRow(e));
    // lane browser-resume (§3.9): the KEPT browsers — keyed rows (a broadcast never rebuilds a row whose words did not move)
    const kl = v.limits || {};
    const keptSec = section(t('Kept browsers'), kl.keptUnread ? heldWordsOf(kl.keptUnread) /* B-50e7: the bounds unread — the hold said, no number as the person's */ : kl.keptTotal ? t('Kept until the conversation ends or the kept browsers pass {size} (each at most {per})', { size: sizeText(kl.keptTotal), per: sizeText(kl.keptPerConversation || 0) }) + '' : '');
    if (kl.keptOn === false) keptSec.appendChild(needLine({ words: t('Keeping is off'), tone: 'off', doors: [settingsDoor(app, 'browser.keepConversationBrowser', { label: t('Turn on…'), kind: 'secondary' })] })); // lane ui-needs-a-button pick 5
    // verify r2 (Y2): the kept sweep's report reaches the user, not only the journal — the total bound held open by
    // running conversations (never removed) is SAID here with what frees it (a per-row Forget); nothing to free is said too
    const ksw = v.keptSweep;
    if (ksw && Number(ksw.used) > Number(ksw.limit) && Array.isArray(ksw.reported)) {
      const held = ksw.reported.filter((r) => r && r.key && /conversation is running/.test(String(r.why || ''))).length;
      const p = { used: bytesText(Number(ksw.used) || 0), limit: sizeText(Number(ksw.limit) || 0), n: held };
      keptSec.appendChild(el('div', 'bprof-kept-report chat-status-dim', held ? t('{used} of {limit} kept — {n} kept browser(s) past the bound are held because their conversations run; Forget frees one', p) : t('{used} of {limit} kept — the running browsers alone pass the bound; nothing can be freed until one stops', p)));
    }
    const krows = Array.isArray(v.kept) ? v.kept : [];
    // r3585: the list HELD — its words, never «None»; found again from the folders after it was damaged — the count and the copy's name
    if (v.keptUnread) keptSec.appendChild(el('div', 'bprof-empty chat-status-dim', krows.length ? t('VibeSpace cannot read its list of kept browsers right now, so only the browsers used since are shown here. Nothing is lost: no kept browser is removed meanwhile, and the list comes back by itself (it tries again every few minutes).') : t('VibeSpace cannot read its list of kept browsers right now, so none is shown here. Nothing is lost: no kept browser is removed meanwhile, and the list comes back by itself (it tries again every few minutes).')));   // r3717: never «none is shown» above the rows it draws
    else if (v.keptRecovered) keptSec.appendChild(el('div', 'bprof-kept-report chat-status-dim', v.keptRecovered.copy ? t('The list of kept browsers was damaged: {n} kept browser(s) were found again from their folders, without their tabs. The damaged copy is kept as {copy}.', { n: Number(v.keptRecovered.n) || 0, copy: String(v.keptRecovered.copy) }) : t('The list of kept browsers could not be read and is gone: {n} kept browser(s) were found again from their folders, without their tabs.', { n: Number(v.keptRecovered.n) || 0 })));
    if (v.bindingsUnread) keptSec.appendChild(el('div', 'bprof-kept-report chat-status-dim', t('VibeSpace cannot read which browser belongs to which conversation right now — no kept browser ends meanwhile, and it comes back by itself (it tries again every few minutes).')));   // r3585: the bindings held
    else if (v.bindingsRecovered && v.bindingsRecovered.copy) keptSec.appendChild(el('div', 'bprof-kept-report chat-status-dim', t("Which browser belongs to which conversation was damaged and found again from the conversations' records ({n} found). The damaged copy is kept as {copy}.", { n: Number(v.bindingsRecovered.n) || 0, copy: String(v.bindingsRecovered.copy) })));
    // r3773 LAW 3: the found-again rows (a folder with no note) are OUTSIDE the limit — said, with what frees one
    { const nOut = krows.filter((k) => k && k.recovered).length; if (nOut) keptSec.appendChild(el('div', 'bprof-kept-report chat-status-dim', t('{n} kept browser(s) found again from their folders are kept outside the limit until you Forget them', { n: nOut }))); }
    if (!v.keptUnread && !krows.length) keptSec.appendChild(el('div', 'bprof-empty chat-status-dim', t('None — no conversation\'s browser has stopped with something to keep.')));
    const kseen = new Set();
    for (const k of krows) {
      kseen.add(k.browserKey);
      const sig = JSON.stringify([k, Math.floor((Date.now() - Number(k.stoppedAt || 0)) / 60000), Math.floor((Date.now() - Number(k.unmeasuredSince || 0)) / 60000)]);
      const had = keptRows.get(k.browserKey);
      let row;
      if (had && had.sig === sig) row = had.row; else { row = keptRow(k); keptRows.set(k.browserKey, { row, sig }); }
      keptSec.appendChild(row);
    }
    for (const kk of [...keptRows.keys()]) if (!kseen.has(kk)) keptRows.delete(kk);
    // 主开发 r10248 (2), row B-456e: THE LIST — only when it holds one (an empty list shows NOTHING AT ALL: no heading, no count, no notice)
    { const ul = Array.isArray(v.unprovenBrowsers) ? v.unprovenBrowsers : [];
      if (ul.length) { const us = section(t('Browsers VibeSpace could not prove it started'), t('Still running. VibeSpace leaves them alone — End one here if it is yours.')); for (const e of ul) us.appendChild(unprovenRow(e)); } }
    // design 015 (d): the unregistered directories FOLD by default — the head says how many and how much; open, they
    // list by size (largest first), each with Adopt… / Set aside
    const ol = orphanOrder(v.orphans || []);
    const orph = section(t('Unregistered directories'), ol.length ? t('{n} director(ies) · {size}', { n: ol.length, size: bytesText(ol.reduce((s2, o) => s2 + (Number(o.bytes) || 0), 0)) }) : '');
    if (ol.length) {
      const oh = orph.firstChild; oh.classList.add('bprof-section-fold');
      const oc = el('button', 'bprof-chev'); oc.type = 'button'; oc.appendChild(chromeIcon('chevronRight', 12));
      oc.setAttribute('aria-expanded', String(!!st.orphansOpen)); oc.title = st.orphansOpen ? t('Hide details') : t('Show details');
      oh.prepend(oc); oh.classList.toggle('open', !!st.orphansOpen);
      oh.onclick = () => { st.orphansOpen = !st.orphansOpen; render(); };
    }
    if (v.orphansWhy) orph.appendChild(el('div', 'bprof-empty chat-status-dim', String(v.orphansWhy)));
    else if (!ol.length) orph.appendChild(el('div', 'bprof-empty chat-status-dim', t('None — every profile directory here is named by a record.')));
    else if (st.orphansOpen) {
      if (v.orphansBase) orph.appendChild(el('div', 'bprof-empty chat-status-dim', t('under {base} — a Chromium profile no record names; adopt the ones worth keeping, set the rest aside', { base: String(v.orphansBase) })));
      for (const o of ol) orph.appendChild(orphanRow(o));
    }
    const fg = section(t('Deleted profiles (kept aside)'), t('never deleted by themselves — only «Delete permanently» deletes one'));
    if (v.forgottenUnread) fg.appendChild(el('div', 'bprof-empty chat-status-dim', t('The list of browsers set aside could not be read — VibeSpace reads it again every few minutes. Nothing set aside is lost; setting a browser aside or deleting one waits until it reads.')));   // r3008: HELD, never «Nothing set aside»
    else if (v.forgottenDamaged) { fg.appendChild(el('div', 'bprof-empty chat-status-dim', t("The list of browsers set aside was damaged, so it starts again empty. The browsers it listed are still in their folders: mend the list by hand and restart VibeSpace to see them here again, or delete those folders by hand."))); const fd = techFold([t("Its damaged bytes are kept beside it as: {name}", { name: String(v.forgottenDamaged.copy || '') }), t("The folders it listed: {path}", { path: '~/.agent-browser/…' + '.forgotten-…' })], { mono: true }); if (fd) fg.appendChild(fd); }   // r3104: a torn list lifted empty — said in place, never «restore that copy»
    for (const g of v.going || []) fg.appendChild(goingRow(g));
    if (!v.forgottenUnread && !(v.forgotten || []).length && !v.forgottenDamaged && !(v.going || []).length) fg.appendChild(el('div', 'bprof-empty chat-status-dim', t('Nothing set aside.')));
    for (const f of v.forgotten || []) fg.appendChild(forgottenRow(f));
    // design 015 (c): MAINTENANCE — the Browser CLI row, the last sweep + Sweep now, the retention text in full
    // row B-98ea lane A, the pictures' follow's find F-a (test-browser-who-ui ⑪ S3 / S4, run 11cf484ef-20261202053759h-box): «Linked VibeSpaces» is built ONCE
    // (above, its rows its own loader's) and this render's replaceChildren took it away at the first render — no person ever saw it.
    // It is put back at EVERY render, after the profiles and before Maintenance
    body.appendChild(linked);
    const mt = section(t('Maintenance'), '');
    const s = v.sweep;
    const swl = el('div', 'bprof-sweep');
    swl.append(el('span', 'chat-status-dim', s ? t('Last sweep {ago}: removed the frames of {n} action(s) ({bytes}) and {r} recording(s) ({rbytes}); every action list is kept.', { ago: agoText(Date.now() - Number(s.at || 0)), n: s.removed || 0, bytes: bytesText(s.bytesRemoved || 0), r: s.recordingsRemoved || 0, rbytes: bytesText(s.recordingBytesRemoved || 0) }) : t('No sweep has run yet (it runs at boot and every hour).')), sweepBtn);
    mt.append(cliRow, swl, hint);
    if (st.focus) focusRow(st.focus, st.open);
    layout();
  }
  /** design 015 §2b: what the CSS cannot know — the stacked re-flow when the grid's minimums plus the widest row's acts
   *  pass the list's width (a phone, a narrow window), and every line that folds by WIDTH (a row's chips past the
   *  browser chip into "+n"; the who chips into "+N more"). Run after each render and on every resize. */
  function layout() {
    const table = body.querySelector('.bprof-table');
    if (!table || !table.clientWidth) return;
    const actsPx = Math.max(0, ...[...table.querySelectorAll('.bprof-act')].map((a) => [...a.children].reduce((sum, c) => sum + Math.ceil(c.getBoundingClientRect().width), 0) + 6 * Math.max(0, a.children.length - 1)));
    root.classList.toggle('bprof-stacked', table.clientWidth < gridNeed(actsPx));
    for (const line of table.querySelectorAll('.bprof-profile .bprof-chips')) {
      const kids = [...line.children], tail = kids.pop();
      const folded = fitLine(line, kids.map((c) => ({ el: c, priority: c.dataset.key === 'browser' ? 0 : 1 })), tail, (n) => '+' + n);
      tail.style.display = folded.length ? '' : 'none';
      tail.textContent = folded.length ? '+' + folded.length : '';
      tail.title = folded.map((f) => f.el.textContent).join('\n');
    }
    for (const [, wc] of whoCells) wc.fit();
  }
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => layout()) : null;
  if (ro) ro.observe(body);
  function focusRow(profileId, open = null) {
    st.focus = null; st.open = null;
    const row = body.querySelector(`.bprof-profile[data-profile-id="${String(profileId).replace(/[^a-z0-9-]/gi, '')}"]`);
    if (row) { row.classList.add('focus'); row.scrollIntoView({ block: 'center' }); setTimeout(() => row.classList.remove('focus'), 2500); }
    // lane ui-needs-a-button (browser-live-13): `open: 'passkeys'` — that profile's Passkeys table opened (a door from the live view)
    const r = open === 'passkeys' ? ((st.view && st.view.profiles) || []).find((x) => x && x.id === profileId) : null;
    if (r && !pkOpen.has(r.id)) pkToggle(r);
  }
  function renderCli() {
    const w = cliRowWords(st.cli, t);
    cliRow.style.display = w ? '' : 'none';
    if (!w) return;
    if (cliText.textContent !== w.text) cliText.textContent = w.text;
    cliText.title = w.title || '';
    cliRow.classList.toggle('warn', !!w.warn);
    const label = cliOfferLabel(w.offer, t, { version: w.version, table: st.cli && st.cli.table }); // verify r1 (F10): a named version by its number
    cliBtn.style.display = label ? '' : 'none';
    if (label && cliBtn.textContent !== label) cliBtn.textContent = label;
    cliBtn.dataset.offer = w.offer || '';
  }
  cliBtn.onclick = async () => {
    const offer = cliBtn.dataset.offer;
    const f = st.cli;
    if (!offer || !f) return;
    // the setting is THE choice (`browser.cli`): the keeper re-reads it on its next resolve of the CLI
    if (offer === 'use-path') { app.settings?.set?.('browser.cli', 'path'); showToast(t('VibeSpace drives the agent-browser on PATH from its next command.'), { duration: 6000 }); setTimeout(loadCli, 1500); return; }
    if (offer === 'use-pinned') { app.settings?.set?.('browser.cli', 'pinned'); showToast(t('VibeSpace drives its own agent-browser {version} from its next command.', { version: f.table }), { duration: 6000 }); setTimeout(loadCli, 1500); return; }
    const version = f.pinned && f.pinned.version ? f.pinned.version : f.table;
    if (!(await showConfirmDialog({ ...cliConfirmWords(f, t, { version }) }))) return;
    cliBtn.disabled = true;
    const r = await fetchJson('/api/browser/cli/install', jsonInit('POST', { version }));
    cliBtn.disabled = false;
    const o = cliOutcomeWords(r, t);
    showToast(o.text, { type: o.tone === 'error' ? 'error' : o.tone === 'warn' ? 'warn' : 'info', duration: 9000 });
    if (r && r.ok && !r.error && (f.choice || {}).mode === 'path') app.settings?.set?.('browser.cli', version === f.table ? 'pinned' : version);
    loadCli();
  };
  async function loadCli() {
    const c = await fetchJson('/api/browser/cli');
    if (st.closed) return;
    st.cli = c && !c.error ? c : null;
    renderCli();
  }
  async function load() {
    if (st.closed) return;
    loadCli();
    const r = await fetchJson('/api/browser/housekeeping');
    if (st.closed) return;
    if (!r || r.error) { st.error = (r && r.error) || t('server unreachable'); render(); return; }
    const ended = goingEnded(st.view && st.view.going, r);
    st.error = null; st.view = r; render();
    for (const e of ended) showToast(e.kind === 'folder' ? t('Set aside: {from} → {to}', { from: String(e.from), to: String(e.to) }) : t('Deleted {label} — kept aside until you delete it permanently', { label: String(e.label) }), { duration: 9000 });   // the drive answered (one that stayed after all: the hub's notice)
  }
  /** r14992 (the owner: «after pressing Stop the row still shows running»): THE PRESS's OWN ANSWER IS ITS ROW's AT ONCE — a stop
   *  the keeper answered as done (its record, never `failed`) leaves the row not live; a conversation's lease still standing makes it
   *  the verdict's own 'held' (its browser stopped, held by a conversation), none makes it 'recent' (the verdict's word for a folder
   *  just written). The re-read that follows (load) confirms it; a failed stop leaves the row as it is and its toast says why.
   *  r15335: and so does every answer whose record does not read stopped, or says that the browser may still run. */
  function stoppedNow(id, res) {
    const b = res && res.browser;
    if (!b || b.state !== 'stopped' || mayRunText(b)) return;
    const row = (st.view && Array.isArray(st.view.profiles) ? st.view.profiles : []).find((p) => p && p.id === id);
    if (!row || !row.live) return;
    row.live = false;
    row.state = Number(row.held) > 0 ? 'held' : 'recent';
    if (row.state === 'recent') row.ageMs = 0;
    render();
  }
  const scheduleLoad = () => { if (st.timer) clearTimeout(st.timer); st.timer = setTimeout(() => { st.timer = null; load(); }, PANEL_REFRESH_DEBOUNCE_MS); };
  // (+ tasks-updated: a Task Group's title / membership on a "Who can use it" chip follows the store)
  const onGlobal = (m) => { if (st.closed || !m) return; if (m.type === 'peer-links-changed') { loadLinked(); return; } /* row B-98ea lane A: the link engine's every change */ if (m.type === 'browser-passkeys-updated' && m.profileId == null) { for (const o of pkOpen.values()) o.load(); } /* r3261: the store's hold lifted — every open list reads again */ else if (m.type === 'browser-passkeys-updated' && pkOpen.has(String(m.profileId || ''))) pkOpen.get(String(m.profileId)).load(); if (m.type === 'browser-housekeeping-updated' || m.type === 'browser-profiles-updated' || m.type === 'browser-trace-appended' || (m.type === 'tasks-updated' && metaChanged(m)) || m.type === 'browser-kept-updated') scheduleLoad(); }; // lane task-group-fanout: a title / membership move only // lane browser-resume: + the kept browsers
  app.ws?.onGlobal?.(onGlobal);
  sweepBtn.onclick = async () => { sweepBtn.disabled = true; const r = await act('/api/browser/housekeeping/sweep', jsonInit('POST'), t('Sweep failed')); sweepBtn.disabled = false; const notDone = sweepNotDoneText(r || {}); /* r4703: what the press did NOT sweep, said */ if (r && (r.running || r.stopped)) { showToast(notDone, { duration: 8000 }); load(); return; } if (r && r.held) { const n = (r.removed || 0) + (r.recordingsRemoved || 0); showToast((n ? t('Sweep: removed the frames of {n} action(s) ({bytes}) and {r} recording(s) ({rbytes})', { n: r.removed || 0, bytes: bytesText(r.bytesRemoved || 0), r: r.recordingsRemoved || 0, rbytes: bytesText(r.recordingBytesRemoved || 0) }) + ' ' : '') + sweepHeldText(r.held) + (notDone ? ' ' + notDone : ''), { duration: 8000 }); } else if (r) showToast(t('Sweep: removed the frames of {n} action(s) ({bytes}) and {r} recording(s) ({rbytes})', { n: r.removed || 0, bytes: bytesText(r.bytesRemoved || 0), r: r.recordingsRemoved || 0, rbytes: bytesText(r.recordingBytesRemoved || 0) }) + (notDone ? ' ' + notDone : ''), { duration: notDone ? 8000 : 6000 }); load(); };
  refreshBtn.onclick = () => load();
  winInfo.onClose = () => { st.closed = true; clearInterval(tqTick); try { tqOff(); tq.dispose(); } catch { /* optional */ } try { linkedAsk.destroy(); } catch { /* optional */ } if (st.timer) clearTimeout(st.timer); try { ro?.disconnect(); } catch { /* optional */ } try { app.ws?.offGlobal?.(onGlobal); } catch { /* optional */ } };
  winInfo._browserProfiles = { takeovers: () => tq.rows(), focusRow, load, layout, whoCell: (id) => whoCells.get(id) || null, keptRow: (bk) => (keptRows.get(bk) || {}).row || null, state: () => ({ error: st.error, profiles: (st.view?.profiles || []).length, orphans: (st.view?.orphans || []).length, forgotten: (st.view?.forgotten || []).length, kept: (st.view?.kept || []).map((k) => ({ browserKey: k.browserKey, tabs: (k.tabs || []).length, kind: k.kind, live: !!k.live })) }) };
  load();
  return winInfo;
}

// B-acb9: the two CORE commands a plugin's window runs (api.runCommand) — the card's own dialogs on the profile's own row; the caller
// hears onDone('done' | 'cancelled') and nothing else (src/lib/browser-profile-commands.js)
registerBrowserProfileCommands({
  openProxy: openProxyDialog, openExit: openExitDialog, titles: { proxy: () => t('Goes out by…'), exit: () => t('Check the exit…') },
  rowOf: async (id) => { const d = await fetchJson('/api/browser/profiles'); if (!d || d.error || !Array.isArray(d.profiles)) throw new Error((d && d.error) || 'no reply'); return d.profiles.find((x) => x && x.id === id) || null; },
  notFound: (id) => showToast(t('No browser profile {id} here', { id: id || '?' }), { type: 'error' }),
  noReply: () => showToast(t('The browser profiles could not be read — the server did not answer; try again'), { type: 'error' }),
});
export function installBrowserTrace(App) {
  /** THE profiles panel, one window: `{syncId?, focus?: profileId}`. */
  App.prototype.openBrowserProfiles = function (opts) { return openBrowserProfilesWindow(this, opts || {}); };
}

// ── WINDOW-TYPE REGISTRATION (Plugin Ph1) + the ⚙ row (Tools ▸ Agent browser…; the window was "Browser profiles" before the faces rename) ──
registerWindowType({
  type: 'browser-profiles', label: 'Agent browser', singleton: true, // a LITERAL type: the window-types census reads it (a constant reads as a dynamic plugin kind)
  icon: svgIcon16('<rect x="1.5" y="2.5" width="13" height="10" rx="1.5"/><path d="M1.5 5.5h13M4 4h.01M6 4h.01M4 8h4M4 10.5h6"/>'),
  action: 'openBrowserProfiles', replay: (app, spec, { syncId } = {}) => app.openBrowserProfiles({ syncId }),
});
registerMenuItem({ menu: 'gear', parent: 'tools', order: 35, icon: UI_ICONS.browserLive, /* under Tools ▸ (Usage 10 · Background Work 20 · Desktop apps 30 · this 35 · Plugins 40); the agent's face on its window-with-a-dot glyph — the globe is the web view's (design-browser-faces B) */ when: (c) => !!c.app._browserProfiles, label: () => t('Agent browser…'), run: (c) => c.app.openBrowserProfiles() });
