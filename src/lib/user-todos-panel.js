// Global user TODO inbox ("For you") — the merged view of every session's
// agent-filed items that need the USER (decisions, missing input, reviews).
// Taskbar button with an open-count badge; the popover groups items by owning
// session (each session's own list is just its group here) and jumps to that
// session to handle them. Items arrive via `vibespace-ask` (agent CLI) and are
// resolved/dismissed here (or by the agent once the user answers in chat).
// Chunk 4 of docs/design-user-inbox-reply.md: "Mark all seen" dismisses many
// asks in ONE request (lane foryou-folds: a band's, where it was a group's; the
// per-group flood fold and the board chip left with the group heads).
// B-328d (2026-09-24): the Notices area groups by the PRODUCER that filed each
// notice (origin — src/inbox-origin.js) behind filter chips kept per device,
// and the two tab labels carry counts patched in place (Inbox: the open asks +
// the grey notice count; Notifications: toasts since this device last looked).
// §9 (2026-09-27): the store, the live facts, the words of an item and every
// verb on one live in src/lib/user-todos-actions.js (the For-you WINDOW is a
// second surface over them); ⤢ on a row, on the popup's tab strip and on the
// mini inbox's head opens THE window (src/lib/inbox-window.js, app.openInbox) —
// the read-only viewer modal is retired.
// lane foryou-folds (design q-044, the owner's decisions 1 2 3 6 of 2026-10-19): THE INBOX PAGE IS THE ATTENTION LIST —
// src/attention-model.js `needsMe` drawn as five bands + 搁置 (flat rows, each naming its conversation), the first 6
// rows on the first screen and everything after them folded BY BAND behind 「还有 N 条 — 展开」 (expanded in place,
// keyed rows patched); 「全部标为已看」 acts on one band (never 紧急); notices are a grey count that opens in one
// click; the badge counts bands 1–4; an arrival toasts only in bands 1–2. The LLM plugin's three sections and the
// per-conversation flood fold are retired (the judge only breaks a band-5 tie).
// lane phone-first-screen (design q-044 decision 5): ON A PHONE THE SAME BANDS ARE THE FIRST SCREEN — a page over the
// window area (#phone-home, `app.phoneHome`): the boot opens on it when its first screen holds a row; a row's tap opens
// the conversation (every window open / focus hides the page — window.js's central yield); the back gesture returns to
// it (mobile-back.js: HOME = the page while the list has rows, else the conversation list); ☰ still opens the list.
import { t, tc } from './i18n.js';
import { SHEET_ROOTS, DIALOG_ROOTS, personDialogOf } from './form-yield.js'; // PURE (lane dialog-yield r2): the ONE dialog predicate set
import { rowOf as attentionRow, toastWorthy, PARKED, FOLD_HEAD, settingsPolicy, bandKey, BANDS, CAP_KEY } from '../attention-model.js'; // PURE: THE attention list (lane foryou-folds) — an arrival's band (the toast rule), the 搁置 band, the fold's words; the owner's switches + cap (lane attention-predicate-shared, settingsPolicy — their ONE reader)
import { sortGroups, openLayout, nextLayout, entriesFor, splitNotices, badgeOf, bandLayout, bandEntries, inboxBadgeFor, miniInboxEntries, noticeGroups, noticeChips, noticeFilterFor, tabCounts, NOTICE_FILTER_KEY, HISTORY_SEEN_KEY, noticeReadAll, openCount, sessionMark, firstAsked, firstLine } from './user-todos-layout.js'; // PURE: the append-only order while the popup is open (inc-mtw02kbq-kj96) — the notices' groups and the bands' slots (lane foryou-folds); notices split (2.369.118); notices by origin + the tab counts (B-328d)
import { inboxModel, tierCounts, actionWords, mountProposalRows, proposalPressOf, heldWords } from './user-todos-actions.js'; // THE client model (§9): the store, the live facts (the running dot + the reply verdict, D1.5/D1.7), the words, every verb — shared with the For-you window
import { trayWhere, labelled } from './user-todos-layout.js'; // lane S3: the new-item toast names the corner the tray sits in on this device
import { renderRow, patchRow, applyLive, replyBoxEl, reconcileKeyed, agoText as agoTextOf, reachFor, pickReach, forgetReachPicks, controlKey } from './user-todos-row.js'; // THE row renderer (one spelling of a row; keyed patching keeps a reply box alive)
import { anchorFixedPopup, copyText, createPopover, escHtml, fetchJson, getToastHistory, isTouchDevice, onOutsidePress, showContextMenu, showToast, stripLegacyRecordToasts, uiScale, chromeAvoidRects, frontRects, seenAt, toastDeskSpot, placeToastsSoon, MODAL_OPEN_EVENT, markTyped, sayTodosNotSaved } from './utils.js';
import { UI_ICONS } from './icons.js';
import { fyLinkMenu } from './internal-link-door.js'; // lane login-request-card piece 1: a link of the scheme in an item's words — «Go» · «Copy link»
import { announceWords, newestFirst, isLoud } from '../foryou-actions.js'; // PURE (lane needs-card-tail r10 addendum, r11): the announce card's words + clock, its stack's newest-first order (WHICH arrival announces: toastWorthy — one policy)
import { filesCard } from './phone-files.js'; // lane phone-files-door: the 文件 card under the phone page's bands
import { navOneBadge } from './title-chips.js'; // lane phone-titlebar-title: the phone bar's ONE-badge form
import { BACK_DISMISS_EVENT } from './back-guard.js'; // lane mobile-back-guard: the phone's back closes this sheet through hidePopup
import { pressVerdict, armAfterLayout, armKeyed } from './press-arm.js'; // verify-r6 V1: an Allow counts only once it sat still where it was read
import { replyPictures, backendOfKey, releaseBoxesIn, sweepBoxes } from './reply-pictures.js'; // B-51dd: a reply box takes a picture (button · paste · drop) through THE picture door
import { applySecretBox, submitSecretBox } from './vault-paste-box.js'; // lane vault-paste-request: an agent's request for a secret — its paste box's presses + state
import { onVaultFacts, showUnlock, showSetup } from './vault-unlock.js'; // … the box says a locked vault by name (live), its 解锁… is THE unlock dialog
import { TECH_FOLD_SELECTOR } from './plain-words.js';
/** A press on a fold opens THAT fold and nothing else (closure B1): the detail expander, and every «技术细节» fold the door draws —
 *  never the row's toggle, its jump or its close. */
const FOLD_PRESS = '.ut-detail-exp, ' + TECH_FOLD_SELECTOR;

const URG_RANK = { low: 0, normal: 1, high: 2, urgent: 3 };

export function installUserTodos(app) {
  const btn = document.getElementById('taskbar-user-todos');
  const popup = document.getElementById('user-todos-popup');
  if (!btn || !popup) return;
  // Phone entry point (docs/design-mobile-gaps.md #1): the taskbar — and with
  // it the ONLY binding of this inbox — is display:none ≤768px, so an agent's
  // question reached a phone only as a transient toast. The nav button carries
  // the same segmented badge and opens the same popup (the stylesheet's
  // full-width sheet rule for .usage-popup beats the inline anchor).
  const mBtn = document.getElementById('mobile-nav-todos');
  // lane foryou-honest (the owner: «切到其他窗口之后又回不来了»): the ☰ drawer's FIRST row «For you · N» (the honest count) —
  // the second door back to the phone's first screen beside the badge (style.css shows it on the compact class only)
  const drawerRow = (() => {
    const sec = document.querySelector('#sidebar > .sidebar-section');
    if (!sec) return null;
    const b = document.createElement('button');
    b.type = 'button';
    b.id = 'drawer-foryou';
    b.className = 'drawer-foryou';
    b.addEventListener('click', () => {
      app.sidebar?.toggle?.(false);
      if (!showHome() && popup.classList.contains('hidden')) togglePopup(mBtn || btn); // nothing on the page's first screen: the sheet
    });
    sec.prepend(b);
    return b;
  })();
  const paintDrawerRow = (total) => { if (drawerRow) drawerRow.innerHTML = UI_ICONS.inbox + `<span>${escHtml(t('For you'))} · ${heldWords(todos) ? escHtml(t('cannot be read')) : total}</span>`; };   // B-44f3: the phone drawer's row says the hold too
  const model = inboxModel(app); // THE one store + the verbs (src/lib/user-todos-actions.js) — the For-you window asks for the same one
  onVaultFacts(() => document.querySelectorAll('.ut-secret').forEach((b) => applySecretBox(b))); // lane vault-paste-request: every paste box says the vault's state live (locked ⇒ 解锁… inline; unlocked ⇒ ready)
  let todos = { open: [], resolved: [] };
  let knownIds = null; // null until the first load — no toast storm at boot
  let layout = null;   // the popup's row order while OPEN (inc-mtw02kbq-kj96: a ✓ must not slide the next row under the pointer)
  let tab = 'inbox'; // 'inbox' (default) | 'history' — resets to inbox on open
  // THE BANDS (lane foryou-folds): their slots while the popup is open (PURE bandLayout — the first screen, the folds, a
  // row resolved in place, an arrival appended; null on every open, like the layout) and, per band, the open ids the last
  // paint listed (folded rows included) — what that band's 「全部标为已看」 resolves
  let bands = null;
  const bandOpen = new Map();
  // lane attention-predicate-shared (decision 4): THE OWNER'S POLICY — the band switches + the first screen's size, read per
  // paint through the ONE reader (settingsPolicy); `bandOff` = the switched-off bands the last fresh layout moved rows from
  const attnPolicy = () => settingsPolicy((k) => app.settings?.get?.(k));
  let bandOff = [];
  let noticesOpen = false; // the notices are a grey count until one click opens them (per open, like the folds)
  // THE PHONE'S FIRST SCREEN (lane phone-first-screen): the SAME bands drawn as a PAGE (#phone-home) — while it is on show
  // it holds its own slots, folds, notice order and per-band open ids (the popup's rules: null on every show); hidden, it
  // keeps nothing but the drafts. Phone only (null on a desktop — nothing below runs there).
  // (lane duo-build-1: wired on every page — a desktop boot folded to the phone has it — and shown only while app.isMobile)
  const home = document.getElementById('phone-home');
  const H = { layout: null, bands: null, open: new Map(), noticesOpen: false, noticeOrder: null };
  // lane foryou-honest (the owner: «每次刷新都是这个»): per tab (sessionStorage, like the window on show — §6b guard 10), was
  // the page on show when this tab last ran ('1' / '0'; null = a COLD open). Read once, before anything shows.
  const HOME_ON_KEY = 'vibespace.phoneHomeOn';
  const homeWas = (() => { try { return sessionStorage.getItem(HOME_ON_KEY); } catch { return null; } })();
  const noteHomeOn = (on) => { try { sessionStorage.setItem(HOME_ON_KEY, on ? '1' : '0'); } catch { } };
  // NOTICES BY ORIGIN (B-328d): the filter is per DEVICE (like the language) and
  // survives a close; the group ORDER is append-only while the popup is open
  // (the origins the last paint listed — null on every open, like the layout).
  // THE FILTER IS HELD (r2): read from the device on every open, then fed through
  // noticeFilterFor on every paint — when its origin has no notice the answer
  // (`all`) BECOMES the filter, held AND stored, so an arrival never changes what
  // is shown; only a chip click chooses (see renderNotices).
  const readFilter = () => { try { return localStorage.getItem(NOTICE_FILTER_KEY) || 'all'; } catch { return 'all'; } };
  let noticeFilter = readFilter();
  let noticeOrder = null;
  // THE NOTIFICATIONS TAB'S UNREAD COUNT: toasts newer than this device's last
  // look at the tab. Stamped at install when absent, so an upgrade does not
  // open on the whole 100-entry history as "unread".
  const histSeen = () => { try { const v = Number(localStorage.getItem(HISTORY_SEEN_KEY)); return Number.isFinite(v) && v > 0 ? v : null; } catch { return null; } };
  const markHistorySeen = () => { try { localStorage.setItem(HISTORY_SEEN_KEY, String(Date.now())); } catch { } };
  if (histSeen() == null) markHistorySeen();
  // an older build kept a For-you item's WORDS in its arrival toast (this device's localStorage) — cut back to the head on every
  // load, in this device's language and in English (lane-redact verify r4; a cleared item's words must not outlive the clear here)
  stripLegacyRecordToasts([t('Added to For you'), 'Added to For you']);

  // The words of an item, its session's name, the jump to where it is answered
  // and the status POST are THE model's (moved verbatim, §9) — the popup hides
  // itself before a jump; the window stays.
  const { wordsOf, detailOf, nameFor } = model;
  // A CLOSED POPUP KEEPS NOTHING BUT THE DRAFTS (lane-redact verify r7): every closer — a jump, the ⤢, an outside press,
  // Escape, the button — goes through here, and the rows LEAVE the DOM with the close (a typed reply is kept as a draft
  // first). A record cleared while the popup is closed — the owner's natural path: the right-click on another surface's
  // row is the outside press that closed it — otherwise stayed in the hidden rows (the item's text, its session's status
  // chip) until the next open rebuilt them; an open popup is patched live, and every open builds a fresh skeleton.
  // EVERY CLOSER NAMES ITS CAUSE (lane phone-tray-voice-done, inc-mvhzgiq8-bs3j — the owner's phone tray closed under a dictated
  // reply twice, and the incident recorder could not say what closed it): an open popup's close leaves
  // { op: 'popup-hide', panel: 'for-you', why } in the recorder's op ring — outside / frame / escape / back / jump / artifact /
  // open-win / view / answer / button — so the next phone incident answers itself. A cause only, never a row's words.
  const notePopupHide = (why) => { if (popup.classList.contains('hidden')) return; try { window.__vsOp?.('popup-hide', { panel: 'for-you', why: String(why || 'other') }); } catch { } };
  const hidePopup = (why) => { notePopupHide(why); popup.classList.add('hidden'); layout = null; dropRows(); };
  popup.addEventListener(BACK_DISMISS_EVENT, (e) => { e.preventDefault(); hidePopup('back'); }); // the phone's back gesture: drafts stashed, rows dropped — the one closer
  const dropRows = () => { if (!popup.firstChild) return; stashDrafts(popup); popup.replaceChildren(); };
  const jump = (key, item) => model.jump(key, item, { close: () => { hidePopup('jump'); hideHome(); } }); // leaving: the popup AND the phone's page step aside (a jump to a dialog, the jobs panel or a plugin's sheet opens no window — the central yield never runs)
  /** lane foryou-attachments: a press on an ask's chip (THE one artifact door) or a link in its words (resolved against the
   *  asker's cwd on its host) — the tray steps aside first (on the phone it covers the viewer). True = handled. */
  const fyPress = (e, close) => {
    const fy = e.target.closest && e.target.closest('.ut-art, .fy-link');
    if (!fy) return false;
    e.preventDefault(); e.stopPropagation();
    const rowEl = fy.closest('.ut-item');
    const it = rowEl && byId(rowEl.dataset.id);
    if (!it) return true;
    close();
    if (fy.classList.contains('ut-art')) model.openArtifact(it, Number(fy.dataset.ai));
    else model.openLink(it, fy.dataset.fy, fy.dataset.ref, { x: e.clientX, y: e.clientY, el: fy });
    return true;
  };
  const setStatus = (id, status, o) => model.setStatus(id, status, o);   // r10866: `o.shown` = what the pressed row drew

  // the row words (ago / expires / who resolved it) live with THE row renderer
  const agoText = (ts) => agoTextOf(ts, t);

  // ── LIVE FACTS (design-user-inbox-reply D1.5/D1.7) ── the model's: the last
  // `active-sessions` payload keyed the way items are (factFor), the webui id →
  // sessionKey map (keyForWebui), the reply verdict per item (replyState)
  const byId = (id) => todos.open.find((i) => i.id === id) || todos.resolved.find((i) => i.id === id) || null;
  // THE row renderer's context (src/lib/user-todos-row.js) — the model's words,
  // names and the live verdict; chunk 3's mini inbox passes the same with mini:true
  const rowCtx = model.rowCtx;
  const drafts = model.drafts; // item id → the text of a FOLDED reply box (Esc folds, the reply button unfolds it back) — one draft per item across the popup and the window

  // The badge's tiers and its WORDS (tierCounts / actionWords) — ONE spelling
  // shared by the taskbar / nav button, the Inbox tab's count (B-328d: "same
  // words as the badge") and the For-you window's Actions tab: imported.
  const renderBtn = () => {
    // NOTICES (2.369.118, owner: spend notices are DISTRACTING beside real asks):
    // only ACTION items colour the badge; notices are a grey count of their own.
    // lane foryou-folds: the badge counts the attention list's bands 1–4 (a band-5 ask or a row in 搁置 moves only the list)
    const { action, notices } = badgeOf(todos.open, Date.now(), attnPolicy());
    // lane foryou-honest (the stress evaluation's P1-1): THE HONEST COUNT — every open action item (21 band-5 asks read
    // «Nothing waiting on you» here); `action` stays the loud part (the coloured tiers), the rest is ONE quiet segment
    const total = openCount(todos.open);
    const n = action.length, quiet = Math.max(0, total - n);
    const worst = action.reduce((w, i) => Math.max(w, URG_RANK[i.urgency || 'normal'] || 1), 0);
    btn.classList.toggle('ut-has-items', total > 0);
    btn.classList.toggle('ut-has-notices', notices > 0);
    btn.dataset.urgency = n ? (Object.keys(URG_RANK).find((k) => URG_RANK[k] === worst) || 'normal') : total ? 'quiet' : '';
    // SEGMENTED badge (owner request): one pill per urgency tier so the
    // high-priority count is readable at a glance — urgent (red) · high
    // (yellow) · rest (accent). Zero tiers don't render; one tier looks
    // exactly like the old single badge.
    const { cu, ch, cn } = tierCounts(action);
    const segs = [cu ? `<span class="ut-count ut-seg-urgent">${cu}</span>` : '',
                  ch ? `<span class="ut-count ut-seg-high">${ch}</span>` : '',
                  cn ? `<span class="ut-count ut-seg-norm">${cn}</span>` : '',
                  quiet ? `<span class="ut-count ut-seg-quiet" title="${t('{n} more, none pressing', { n: quiet })}">${quiet}</span>` : '',
                  notices ? `<span class="ut-count ut-seg-notice" title="${t('{n} notices (for your information)', { n: notices })}">${notices}</span>` : ''].join('');
    btn.innerHTML = `<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2 9.5h3l1 1.8h4l1-1.8h3"/><path d="M3.5 3.5h9l1.5 6v3.5a1 1 0 01-1 1H3a1 1 0 01-1-1V9.5z"/></svg>${segs}`;
    btn.title = (heldWords(todos) || actionWords(action, total)) + (notices ? ' · ' + t('{n} notices (for your information)', { n: notices }) : '');   // B-44f3: the chip says what the tray says — a held list is never «Nothing waiting on you»
    if (mBtn) {
      // same badge, same classes (the CSS colours by data-urgency / ut-has-items). lane phone-titlebar-title: + the bar's ONE-badge
      // form (style.css shows it while the phone bar's fold collapses the five — mobile-nav.js): the honest count in the worst
      // urgency's colour, the notices' grey count when no question is open; never a .ut-count (the badge's readers count those)
      const one = navOneBadge({ urgent: cu, high: ch, loud: n, total, notices });
      mBtn.innerHTML = UI_ICONS.inbox + segs + (one ? `<span class="mnav-one" data-seg="${one.seg}">${one.count}</span>` : '');
      mBtn.title = btn.title;
      mBtn.classList.toggle('ut-has-items', total > 0);
      mBtn.classList.toggle('ut-has-notices', notices > 0);
      mBtn.dataset.urgency = btn.dataset.urgency;
    }
    paintDrawerRow(total);
  };

  // ── THE POPUP: KEYED ROWS, RECONCILED IN PLACE (design-user-inbox-reply D1.9) ──
  // The inbox page is a skeleton built ONCE per open (tabs, title, groups,
  // notices, the recently-resolved tail); every broadcast then RECONCILES it:
  // a row whose `data-id` is still listed is patched (THE row renderer's
  // patchRow — a reply box on it keeps its focus and its text), a new row is
  // appended at its group's end, a row no longer listed is removed. The order
  // is the append-only layout (PURE user-todos-layout.js, inc-mtw02kbq-kj96),
  // so nothing moves under the pointer. Only the Notifications page and the
  // empty hint are still drawn whole (neither can hold an editor).
  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  // THE TABS (B-328d): built ONCE per open and PATCHED in place — the active
  // mark and the keyed count spans (`.ut-tab-n[data-n]`) follow every broadcast
  // and every toast; a page switch replaces the page below them, never them.
  const TAB_SEG = { urgent: 'ut-seg-urgent', high: 'ut-seg-high', normal: 'ut-seg-norm', low: 'ut-seg-norm', quiet: 'ut-seg-quiet' };
  const setCount = (span, n, seg, title) => {
    const disp = n > 0 ? '' : 'none';
    if (span.style.display !== disp) span.style.display = disp;
    const txt = n > 0 ? String(n) : '';
    if (span.textContent !== txt) span.textContent = txt;
    const cls = 'ut-count ut-tab-n ' + seg;
    if (span.className !== cls) span.className = cls;
    if (span.title !== title) span.title = title;
  };
  const patchTabs = () => {
    const d = popup.querySelector(':scope > .ut-tabs');
    if (!d) return;
    const now = Date.now();
    const c = tabCounts(todos.open, getToastHistory(), histSeen(), now, attnPolicy()); // lane foryou-folds: the Inbox tab = the badge's own number (bands 1–4)
    const { action } = badgeOf(todos.open, now, attnPolicy());
    for (const b of d.querySelectorAll(':scope > .ut-tab')) {
      const on = b.dataset.tab === tab;
      if (b.classList.contains('on') !== on) b.classList.toggle('on', on);
      if (b.getAttribute('aria-pressed') !== String(on)) b.setAttribute('aria-pressed', String(on));
      const q = (k) => b.querySelector(`:scope > .ut-tab-n[data-n="${k}"]`);
      let label;
      if (b.dataset.tab === 'inbox') {
        const words = actionWords(action, c.inbox.action); // the taskbar badge's own sentence (lane foryou-honest: c.inbox.action = THE honest count)
        const nWords = t('{n} notices (for your information)', { n: c.inbox.notice });
        setCount(q('action'), c.inbox.action, TAB_SEG[c.inbox.urgency] || 'ut-seg-norm', c.inbox.action ? words : '');
        setCount(q('notice'), c.inbox.notice, 'ut-seg-notice', c.inbox.notice ? nWords : '');
        const heldNow = heldWords(todos);   // B-44f3: the tab says what the tray says
        label = t('Inbox') + (heldNow ? ', ' + heldNow : c.inbox.action ? ', ' + words : '') + (c.inbox.notice ? ', ' + nWords : '');
      } else {
        const uWords = t('{n} unread', { n: c.history.unread });
        setCount(q('unread'), c.history.unread, 'ut-seg-norm', c.history.unread ? uWords : '');
        label = t('Notifications') + (c.history.unread ? ', ' + uWords : '');
      }
      if (b.getAttribute('aria-label') !== label) b.setAttribute('aria-label', label);
    }
  };
  const ensureTabs = () => {
    // Two pages (user request): the real inbox (default) and the recent
    // notification-popup history — messages only, newest first.
    let d = popup.querySelector(':scope > .ut-tabs');
    if (!d) {
      d = mk('div', 'ut-tabs');
      for (const [id, label, counts] of [['inbox', t('Inbox'), ['action', 'notice']], ['history', t('Notifications'), ['unread']]]) {
        const b = mk('button', 'ut-tab');
        b.type = 'button';
        b.dataset.tab = id;
        b.append(mk('span', 'ut-tab-label', label));
        for (const k of counts) { const n = mk('span', 'ut-count ut-tab-n'); n.dataset.n = k; n.style.display = 'none'; b.append(n); }
        d.append(b);
      }
      // §9: the WHOLE inbox as a window (long messages read at full width) — the
      // same ⤢ every row carries; a tab-strip sibling, never a `.ut-tab`
      const ow = mk('button', 'ut-act ut-open-win', '⤢');
      ow.type = 'button';
      ow.title = t('Open as a window');
      ow.setAttribute('aria-label', ow.title);
      d.append(ow);
      popup.prepend(d);
    }
    patchTabs();
    return d;
  };
  /** Keep a page's typed reply text as drafts before it leaves the DOM (a page
   *  switch — the box's own text would otherwise go with it). */
  const stashDrafts = (el) => {
    for (const box of el.querySelectorAll ? el.querySelectorAll('.ut-reply') : []) {
      const row = box.closest('.ut-item');
      const ta = box.querySelector('textarea');
      if (row && ta && ta.value) drafts.set(row.dataset.id, ta.value);
    }
    releaseBoxesIn(el);   // B-51dd hosted cure: …and its boxes leave the picture registry (every caller drops `el`'s rows next)
  };
  /** The popup = the tabs + ONE page (the inbox or the history). */
  const showPage = (page) => {
    const tabs = ensureTabs();
    for (const c of [...popup.children]) if (c !== tabs && c !== page) { stashDrafts(c); c.remove(); }
    if (page.parentNode !== popup) popup.append(page);
  };
  // a record's toast is worded from the LIVE store — its label and its words (a cleared item reads the sentence; one no longer
  // in the snapshot, nothing): the entry itself keeps the head only
  const histWords = (e) => { if (!e || !e.ref || e.ref.kind !== 'todo') return ''; const it = byId(e.ref.id); return it ? labelled(nameFor(it.sessionKey, [it]), wordsOf(it)) : ''; };
  const renderHistory = () => {
    markHistorySeen(); // the page is being LOOKED AT — its unread count clears
    const h = getToastHistory();
    const list = popup.querySelector(':scope > .ut-hist') || mk('div', 'ut-hist');
    list.innerHTML = h.length
      ? h.map((e) => `<div class="ut-hist-item${e.type === 'error' ? ' ut-hist-err' : ''}">
          <div class="ut-hist-msg">${escHtml(e.m)}${histWords(e) ? ' · ' + escHtml(histWords(e)) : ''}</div>
          <div class="ut-meta">${escHtml(agoText(e.ts))}</div>
        </div>`).join('')
      : `<div class="empty-hint">${escHtml(t('No notifications yet.'))}</div>`;
    showPage(list);
  };
  /** The notices' box (the popup's and the phone page's). */
  const noticesEl = () => {
    const notices = mk('div', 'ut-notices');
    // lane foryou-folds: the notices' head is ONE button — the grey count, a click opens the strip and the groups in place
    const nh = mk('button', 'ut-notice-head', t('Notices'));
    nh.type = 'button';
    nh.title = t('Show the notices');
    nh.append(mk('span', 'ut-head-sub'));
    // lane inbox-fyi-mark-all: 「全部已读」 on the head's line (a button never nests in the head button) — every notice it
    // counts (open: the section in force) in ONE request, a 5 s Undo after it
    const ra = mk('button', 'ut-read-all', t('Mark all read'));
    ra.type = 'button';
    // B-328d: the filter strip, then one group per ORIGIN (the producer that filed it)
    const chips = mk('div', 'ut-chips');
    chips.setAttribute('role', 'group');
    chips.setAttribute('aria-label', t('Notices by source'));
    notices.append(nh, ra, chips, mk('div', 'ut-notice-groups'));
    return notices;
  };
  const ensureInbox = () => {
    let root = popup.querySelector(':scope > .ut-inbox');
    if (root) { ensureTabs(); return root; }
    root = mk('div', 'ut-inbox');
    const title = mk('div', 'usage-section-title ut-title', t('For you'));
    title.append(mk('span', 'ut-head-sub'));
    const notices = noticesEl();
    const recent = mk('div', 'ut-recent');
    recent.append(mk('div', 'ut-resolved-head', t('Recently resolved')), mk('div', 'ut-recent-rows'));
    root.append(title, mk('div', 'ut-groups ut-bands'), mk('div', 'empty-hint ut-empty', t('Nothing needs you right now. Agents file items here with vibespace-ask when they need a decision or input.')), notices, recent);
    showPage(root);
    return root;
  };
  /** Bring `container`'s rows (after `head`, when given) to `entries`, keyed by
   *  data-id. A node moves only when it is out of place — never the common case
   *  while the layout is append-only (moving a focused textarea would blur it). */
  // B-51dd hosted cure: the reconciler's `drop` takes a row no longer listed — and its open box — out of the picture registry
  const reconcileRows = (container, entries, head = null, ctx = rowCtx, { arm = true } = {}) => {
    reconcileKeyed(container, entries, {
      head, isRow: (c) => c.classList.contains('ut-item'), create: (e) => renderRow(e, ctx), patch: (row, e) => patchRow(row, e, ctx), drop: releaseBoxesIn,
    });
    if (arm) armExitButtons(); // the chat's needs cards arm their own list, once, after a pass that changed one (round 4, #3)
    mountProposalRows(container, (place) => byId((place.closest('.ut-item') || {}).dataset?.id));   // lane login-request-card (piece 3b): piece 7's ONE helper fills the proposal card's job rows
    container.querySelectorAll(':scope > .ut-item .ut-live-dot').forEach((d) => patchDot(d)); // lane foryou-folds: a band row's running dot (a new / re-drawn row starts unpainted)
  };
  // verify-r6 V1: every "Allow … to run a command?" button in the page, re-stamped after each row pass — one that
  // appeared or MOVED (a resolved row above it shrank, an expiry) starts its ARM_MS again (PURE src/lib/press-arm.js)
  // 主开发 r6699 (c): a paste box's Save is armed too, KEYED BY ITS REQUEST — a box drawn again IN PLACE (a new element where the old
  // one stood) keeps its arm: the arm starts only when the box's place changed or it was first drawn, never at a redraw that left it
  // where it was (the arm never eats a person's first deliberate press on a box that did not move)
  const secretArm = new Map();
  // …and a box that changes its OWN size (its words line shown or hidden, a field grown) moves its Save inside it: re-stamped THEN, by
  // the box's own resize (never only at the press — that read a shift of seconds ago as «just moved» and ate a deliberate press)
  const boxRO = typeof ResizeObserver === 'function' ? new ResizeObserver((entries) => { const now = performance.now(); for (const en of entries) { if (!en.target.isConnected) { boxRO.unobserve(en.target); continue; } const sv = en.target.querySelector('.ut-secret-save'); if (sv) stampArm(sv, now); } }) : null;
  const stampArm = (b, now) => {
    const top = b.getBoundingClientRect().top;
    const key = b.classList.contains('ut-secret-save') ? ((b.closest('.ut-secret') || {}).dataset || {}).req || null : null;
    b._armSince = key ? armKeyed(secretArm, key, { top, now, prevTop: b._armTop ?? null, prevSince: b._armSince ?? null }) : armAfterLayout({ prevTop: b._armTop ?? null, top, prevSince: b._armSince ?? null, now });
    b._armTop = top;
    if (key && boxRO && !b._roBox) { const bx = b.closest('.ut-secret'); if (bx) { b._roBox = bx; boxRO.observe(bx); } }
  };
  const armExitButtons = (root = document) => {
    const now = performance.now();
    for (const b of root.querySelectorAll('.ut-action-endprop, .ut-action-exit.ut-exit-allow, .ut-armed, .ut-action-proposal.ut-proposal-approve, .ut-team-alone, .ut-action-app.ut-app-install, .ut-action-grant, .ut-action-setting, .ut-secret-save')) {   // lane login-request-card (piece 3b): + the proposal card's two // lane browser-propose: an Approve is armed the same way; design 009: so is a card's one-click Install; lane setting-doors pick 2: so is a proposed change's one button
      stampArm(b, now);
      armed.add(b);
    }
    syncArmScroll();
  };
  // lane chat-needs-you-card: a SCROLL moves every armed button too — the chat's needs cards ride the transcript, the tray's
  // rows its own scroll — so they are re-stamped AS they move (one pass a frame; a capture listener hears every element's
  // scroll): a press counts once the button has sat still for ARM_MS since the scroll stopped, never against the reading of
  // the last row pass before the scroll (which refused every first press after one). Round 3 (m4): the listener is on the
  // page ONLY while a stamped button is (the set below — added at the first stamp, removed when the last one has left), and
  // a scroll re-stamps that set, never a query over the document (an xterm, the sidebar, an editor scroll all the time)
  const armed = new Set();
  let armRaf = 0, armHears = false;
  const onArmScroll = () => {
    if (armRaf) return;
    armRaf = requestAnimationFrame(() => { armRaf = 0; const now = performance.now(); for (const b of armed) { if (b.isConnected) stampArm(b, now); else armed.delete(b); } syncArmScroll(); });
  };
  function syncArmScroll() {
    for (const b of armed) if (!b.isConnected) armed.delete(b);
    const want = armed.size > 0;
    if (want === armHears) return;
    armHears = want;
    if (want) document.addEventListener('scroll', onArmScroll, { capture: true, passive: true });
    else document.removeEventListener('scroll', onArmScroll, { capture: true });
  }
  const patchDot = (dot) => model.patchDot(dot); // THE running dot (D1.7: liveDotState over the model's live fact)
  // A BAND (lane foryou-folds) = its BAR — the band's name, its open count and, on every band but 紧急, 「全部标为已看」
  // (a button never nests in a button) — its SHOWN rows (keyed, patched in place), and its FOLD last: 「还有 N 条 — 展开」
  // opens the band where it stands. A band whose every row is folded (搁置 on every open) carries its fold IN the bar.
  const seenAllEl = () => {
    const b = mk('button', 'ut-seen-all', t('Mark all seen'));
    b.type = 'button';
    b.title = t('Dismiss every open row of this band (↺ reopens)');
    return b;
  };
  const bandEl = (band) => {
    const g = mk('div', 'ut-band' + (band === PARKED ? ' ut-band-parked' : ''));
    g.dataset.band = String(band);
    const bar = mk('div', 'ut-band-bar');
    bar.append(mk('span', 'ut-band-name'), mk('span', 'ut-band-n'));
    if (band !== 1) bar.append(seenAllEl()); // 紧急 has no 「全部标为已看」
    g.append(bar);
    return g;
  };
  /** The bands, keyed by data-band, in the list's order (PURE bandEntries over the held slots). */
  const drawBands = (box, drawn, open = bandOpen) => { // `open` = the surface's band → open ids (the popup's, or the phone page's H.open)
    const existing = new Map([...box.children].map((c) => [c.dataset.band, c]));
    let prev = null;
    for (const b of drawn) {
      let g = existing.get(String(b.band));
      if (g) existing.delete(String(b.band)); else g = bandEl(b.band);
      const slot = prev ? prev.nextElementSibling : box.firstElementChild;
      if (g !== slot) box.insertBefore(g, slot);
      prev = g;
      const bar = g.firstElementChild;
      const nm = bar.querySelector(':scope > .ut-band-name');
      const word = t(b.name); // a PURE table's English key — never item text
      if (nm.textContent !== word) nm.textContent = word;
      const n = bar.querySelector(':scope > .ut-band-n');
      if (n.textContent !== String(b.openCount)) n.textContent = String(b.openCount);
      const ids = b.openIds.slice(); ids.shown = model.drawnShownOf(ids); open.set(String(b.band), ids);   // r10866: what THIS paint drew of them
      const sa = bar.querySelector(':scope > .ut-seen-all');
      if (sa) { const show = b.openIds.length >= 2 ? '' : 'none'; if (sa.style.display !== show) sa.style.display = show; }
      // lane attention-predicate-shared (decision 4): A BAND SWITCHED OFF IS SAID, ONCE — on band 5's head, where its rows now sit
      let note = g.querySelector(':scope > .ut-band-off');
      const offWords = b.band === 5 ? bandOff.map((o) => (o.to ? t('{band} is switched off — {n} of its rows sit with Other questions', { band: t(o.name), n: o.n }) : t('Other questions is switched off — {n} rows wait behind the fold', { n: o.n }))).join(' · ') : '';
      if (offWords) {
        if (!note) { note = mk('div', 'ut-band-off'); bar.after(note); }
        if (note.textContent !== offWords) note.textContent = offWords;
      } else if (note) note.remove();
      // r10866: a «Mark all seen» that left moved rows as they are says ONE line on its head until its next press
      const mvN = model.batchMovedOf('band:' + b.band), mvWords = mvN ? model.batchMovedWords(mvN) : '';
      let mv = g.querySelector(':scope > .ut-band-moved');
      if (mvWords) { if (!mv) { mv = mk('div', 'ut-band-moved'); mv.setAttribute('role', 'status'); (note || bar).after(mv); } if (mv.textContent !== mvWords) mv.textContent = mvWords; note = mv; } else if (mv) mv.remove();   // the head the rows follow
      reconcileRows(g, b.entries.map((e) => ({ ...e, band: b.band })), note || bar);
      // THE FOLD (decision 1) IS A TOGGLE IN ITS OWN SLOT (lane attention-predicate-shared — the owner 2026-10-19, 「很容易误触」):
      // the bar's right end holds it for the whole open — 「还有 N 条 — 展开」 ⇄ 「收起」, one fixed width; 「全部标为已看」 keeps its own
      // slot left of it. Nothing held back any more (the folded rows resolved elsewhere) ⇒ the toggle hides but KEEPS its slot,
      // so no destructive control ever slides into a spot a fold button just vacated.
      // lane foryou-honest (acceptance round 2): ON A TOUCH SCREEN the fold is a full-width row AFTER the band's shown rows,
      // where the rows it reveals appear — the wrapped bar drew «N more — expand» above the newest rows it extends
      const foldHome = isTouchDevice() ? g : bar;
      let fe = g.querySelector(':scope > .ut-fold, :scope > .ut-band-bar > .ut-fold');
      if (b.foldable) {
        if (!fe) { fe = mk('button', 'ut-fold'); fe.type = 'button'; foldHome.append(fe); }
        fe.dataset.band = String(b.band);
        const live = b.expanded || b.hidden > 0;
        fe.dataset.state = b.expanded ? 'open' : 'folded';
        const words = b.expanded ? t('Show less') : t(FOLD_HEAD, { n: b.hidden });
        if (live && fe.textContent !== words) fe.textContent = words;
        fe.setAttribute('aria-expanded', String(b.expanded));
        fe.disabled = !live;
        const vis = live ? '' : 'hidden';
        if (fe.style.visibility !== vis) fe.style.visibility = vis;
        if (foldHome.lastElementChild !== fe) foldHome.append(fe);
      } else if (fe) fe.remove();
    }
    for (const g of existing.values()) { open.delete(g.dataset.band); g.remove(); }
  };
  // ── NOTICES BY ORIGIN (B-328d) ── the strip and the groups, keyed in place
  /** The filter strip, keyed by `data-origin`: `all` first, then one chip per
   *  origin present (PURE noticeChips), the active one `.on` + aria-pressed.
   *  One origin only ⇒ the strip hides (a filter over one group filters nothing). */
  const patchChips = (strip, chips, active) => {
    const disp = chips.length > 2 ? '' : 'none';
    if (strip.style.display !== disp) strip.style.display = disp;
    const existing = new Map([...strip.children].map((c) => [c.dataset.origin, c]));
    let prev = null;
    for (const c of chips) {
      let el = existing.get(c.origin);
      if (el) existing.delete(c.origin);
      else { el = mk('button', 'ut-chip'); el.type = 'button'; el.dataset.origin = c.origin; el.append(mk('span', 'ut-chip-label'), mk('span', 'ut-chip-n')); }
      const slot = prev ? prev.nextElementSibling : strip.firstElementChild;
      if (el !== slot) strip.insertBefore(el, slot);
      prev = el;
      const word = t(c.label); // a PURE table's English key — never item text
      const lab = el.querySelector(':scope > .ut-chip-label');
      if (lab.textContent !== word) lab.textContent = word;
      const n = el.querySelector(':scope > .ut-chip-n');
      if (n.textContent !== String(c.count)) n.textContent = String(c.count);
      const on = c.origin === active;
      if (el.classList.contains('on') !== on) el.classList.toggle('on', on);
      if (el.getAttribute('aria-pressed') !== String(on)) el.setAttribute('aria-pressed', String(on));
      const title = c.origin === 'all' ? t('Show all notices') : t('Show only {source} notices', { source: word });
      if (el.title !== title) el.title = title;
    }
    for (const el of existing.values()) el.remove();
  };
  const noticeGroupEl = (origin) => {
    const g = mk('div', 'ut-notice-group');
    g.dataset.origin = origin;
    const head = mk('div', 'ut-notice-group-head');
    head.append(mk('span', 'ut-group-name'), mk('span', 'ut-group-n'));
    g.append(head);
    return g;
  };
  /** The groups, keyed by `data-origin`, each head + its rows through THE row
   *  reconciler. A filtered-out group is HIDDEN, never removed — a reply box
   *  typed into on one of its rows keeps its node and its text. */
  const renderNotices = (nBox, entries, st = null) => { // `st` = the phone page's state (its own group order); null = the popup's
    // THE FILTER IN FORCE IS ALWAYS A DRAWN CHIP (r2, verifier: a stored choice
    // whose group was absent at open showed All — then a broadcast carrying one
    // notice of that origin silently re-applied it and every other group
    // vanished under an active All chip with no click). Once the store has
    // loaded (an open before the first load has no notices to judge by), the
    // held filter goes through noticeFilterFor and its answer becomes the
    // filter — held for this open and stored for the device, so the strip and
    // the store agree and an arrival never changes the filter in force.
    if (knownIds !== null) { const eff = noticeFilterFor(noticeFilter, entries); if (eff !== noticeFilter) setNoticeFilter(eff); }
    const groups = noticeGroups(entries, noticeFilter, { prev: st ? st.noticeOrder : noticeOrder });
    const order = groups.map((g) => g.origin);
    if (st) st.noticeOrder = order; else noticeOrder = order;
    patchChips(nBox.querySelector(':scope > .ut-chips'), noticeChips(entries, { prev: order }), noticeFilter);
    const box = nBox.querySelector(':scope > .ut-notice-groups');
    const existing = new Map([...box.children].map((c) => [c.dataset.origin, c]));
    let prev = null;
    for (const g of groups) {
      let el = existing.get(g.origin);
      if (el) existing.delete(g.origin); else el = noticeGroupEl(g.origin);
      const slot = prev ? prev.nextElementSibling : box.firstElementChild;
      if (el !== slot) box.insertBefore(el, slot);
      prev = el;
      const head = el.firstElementChild;
      const nm = head.querySelector(':scope > .ut-group-name');
      const word = t(g.label);
      if (nm.textContent !== word) nm.textContent = word;
      const n = head.querySelector(':scope > .ut-group-n');
      if (n.textContent !== String(g.open)) n.textContent = String(g.open);
      const disp = g.shown ? '' : 'none';
      if (el.style.display !== disp) el.style.display = disp;
      reconcileRows(el, g.entries, head);
    }
    for (const el of existing.values()) el.remove();
  };
  /** The notices under the bands — a GREY COUNT that opens in one click (lane foryou-folds); open: grouped by ORIGIN
   *  behind the filter strip (B-328d). `open` = drawn open; `st` = the phone page's state (null = the popup's). */
  const paintNotices = (nBox, notices, open, st = null) => {
    nBox.style.display = notices.length ? '' : 'none';
    const nHead = nBox.querySelector(':scope > .ut-notice-head');
    nHead.querySelector(':scope > .ut-head-sub').textContent = t('{n} for your information', { n: notices.filter((e) => !e.resolved).length });
    if (nHead.getAttribute('aria-expanded') !== String(open)) nHead.setAttribute('aria-expanded', String(open));
    if (nBox.classList.contains('ut-notices-open') !== open) nBox.classList.toggle('ut-notices-open', open); // closed: the strip and the groups are not drawn (style.css)
    renderNotices(nBox, notices.map((e) => ({ item: e.item, resolved: e.resolved, notice: true })), st);
    // «Mark all read»: closed, the head counts every open notice — the press covers them all; open, the section in force
    const ra = nBox.querySelector(':scope > .ut-read-all');
    ra._ids = noticeReadAll(notices, open ? noticeFilter : 'all');
    ra._shown = model.drawnShownOf(ra._ids);   // r10866: what THIS paint drew of them
    { // r10866: a «Mark all read» that left moved notices as they are says ONE line beside it until its next press
      const n = model.batchMovedOf('notices'), w = n ? model.batchMovedWords(n) : '';
      let mv = nBox.querySelector(':scope > .ut-notices-moved');
      if (w) { if (!mv) { mv = mk('div', 'ut-notices-moved'); mv.setAttribute('role', 'status'); ra.after(mv); } if (mv.textContent !== w) mv.textContent = w; } else if (mv) mv.remove();
    }
    const off = !ra._ids.length || ra.dataset.busy === '1';
    if (ra.disabled !== off) ra.disabled = off;
    const title = ra._ids.length ? t('Mark the {n} notices listed here read (Undo for 5 s)', { n: ra._ids.length }) : t('No unread notices here');
    if (ra.title !== title) ra.title = title;
  };
  /** «Mark all read» (lane inbox-fyi-mark-all): the ids its last paint chose, ONE request through THE model's verb (the
   *  store's one broadcast repaints every surface; the Undo toast is the verb's). */
  const readAllNotices = async (ra) => {
    const ids = Array.isArray(ra._ids) ? ra._ids.slice() : [];
    if (!ids.length || ra.dataset.busy === '1') return;
    ra.dataset.busy = '1'; ra.disabled = true; ra.setAttribute('aria-busy', 'true'); ra.classList.add('ut-working');   // r10911: it says it works
    await model.readNotices(ids, { shown: ra._shown || null, head: 'notices' });
    delete ra.dataset.busy; ra.removeAttribute('aria-busy'); ra.classList.remove('ut-working');
    ra.disabled = !(Array.isArray(ra._ids) && ra._ids.length);
  };
  const setNoticeFilter = (origin) => {
    noticeFilter = origin || 'all';
    try { localStorage.setItem(NOTICE_FILTER_KEY, noticeFilter); } catch { }
  };
  const renderPanel = () => {
    if (popup.classList.contains('hidden')) { noticeOrder = null; bands = null; noticesOpen = false; }
    if (popup.classList.contains('hidden')) { layout = null; dropRows(); return; } // a closed popup holds no rows (hidePopup, verify r7)
    if (tab === 'history') { renderHistory(); return; }
    const root = ensureInbox();
    const now = Date.now();
    // THE NOTICES keep their append-only slots by the session-group layout (PURE sortGroups — the For-you window orders
    // by the same function); STABLE ORDER WHILE OPEN (inc-mtw02kbq-kj96): a resolved row stays in its slot, dimmed with
    // ↺, until the popup closes (the next open rebuilds it sorted).
    const gs = sortGroups(todos.open);
    layout = layout ? nextLayout(layout, todos) : openLayout(gs);
    // THE ATTENTION LIST (lane foryou-folds): the bands' slots — the first 6 rows shown, the rest folded by band,
    // append-only while open (PURE bandLayout / bandEntries over src/attention-model.js needsMe)
    bands = bandLayout(todos, { now, prev: bands, policy: attnPolicy() });
    bandOff = bands.off || [];
    const drawn = bandEntries(bands, todos);
    const inPlace = new Set([...layout.groups.flatMap((g) => g.ids), ...bands.bands.flatMap((b) => b.ids)]);
    const allRows = entriesFor(layout, todos).map((g) => [g.key, g.entries, g.openCount]);
    // NOTICES (2.369.118): for-your-information rows leave the list for a section of their own under the bands
    const { notices } = splitNotices(allRows);
    const openActions = openCount(todos.open); // lane foryou-honest: THE honest count (the badge's number)
    const held = heldWords(todos);   // B-44f3: the list could not be read — never «all clear» / «Nothing needs you»
    root.querySelector(':scope > .ut-title > .ut-head-sub').textContent = held ? t('cannot be read') : openActions ? t('{n} open', { n: openActions }) : t('all clear');
    drawBands(root.querySelector(':scope > .ut-bands'), drawn);
    // the idle words are the element's own (its one site — a plain-words debt sentence never gains a site); held words swap in
    const emptyEl = root.querySelector(':scope > .ut-empty'), idle = emptyEl.dataset.idle != null ? emptyEl.dataset.idle : (emptyEl.dataset.idle = emptyEl.textContent), emptyWords = held || idle;
    if (emptyEl.textContent !== emptyWords) emptyEl.textContent = emptyWords;
    emptyEl.style.display = drawn.length ? 'none' : '';
    // notices — a GREY COUNT that opens in one click (lane foryou-folds); open: grouped by ORIGIN behind the filter strip (B-328d)
    paintNotices(root.querySelector(':scope > .ut-notices'), notices, noticesOpen);
    // the recently-resolved tail (a row still holding its slot above is not listed twice)
    const recent = todos.resolved.filter((i) => !inPlace.has(i.id)).slice(0, 6);
    const rBox = root.querySelector(':scope > .ut-recent');
    rBox.style.display = recent.length ? '' : 'none';
    reconcileRows(rBox.querySelector(':scope > .ut-recent-rows'), recent.map((item) => ({ item, resolved: true, tail: true })));
  };
  /** The live half ONLY (an `active-sessions` broadcast): every group dot and
   *  every row's reply controls follow the new facts; no row is rebuilt. */
  const patchLive = () => {
    const roots = [];
    if (!popup.classList.contains('hidden') && tab === 'inbox') roots.push(popup);
    if (mini && mini.pop.isConnected) roots.push(mini.pop); // the title-bar mini inbox follows the same facts
    if (homeShown()) roots.push(home); // …and so does the phone's page (lane phone-first-screen)
    for (const root of roots) {
      root.querySelectorAll('.ut-live-dot').forEach(patchDot);
      root.querySelectorAll('.ut-item').forEach((row) => { const i = byId(row.dataset.id); if (i) applyLive(row, i, rowCtx); });
    }
  };

  // ── THE REPLY (design-user-inbox-reply D1): a box under the row, or a chip ──
  const rowOf = (el) => el && el.closest && el.closest('.ut-item');
  const growBox = (ta) => { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 140) + 'px'; };
  const openBox = (row) => {
    const i = byId(row.dataset.id);
    if (!i) return;
    const body = row.querySelector(':scope > .ut-body');
    let box = body.querySelector(':scope > .ut-reply');
    if (!box) {
      box = replyBoxEl(t);
      body.append(box);
      const ta = box.querySelector('textarea');
      ta.value = drafts.get(i.id) || '';
      if (ta.value) markTyped(ta);   // the person's own words (a draft holds only what a reply box held), carried into the rebuilt box: they still hold a stale page's reload
      // B-51dd: the item's pictures (kept across a fold) above the field, the picture button beside Send
      const key = i.sessionKey;   // B-51dd hosted cure: the closure keeps the KEY, never the item — the snapshot's words outlived a clear in it
      const pics = replyPictures({ box, ta, id: i.id, store: model.pictures, t, backend: () => backendOfKey(key) });   // batch 20 cure: its conversation's harness limits
      box.insertBefore(pics.strip, box.querySelector(':scope > .voice-field') || ta);
      box.insertBefore(pics.btn, box.querySelector(':scope > .ut-reply-send'));
      box.append(pics.input, pics.camera.input);
      applyLive(row, i, rowCtx);
      growBox(ta);
    }
    box.querySelector('textarea').focus();
  };
  /** THE ONE EXIT FROM A REPLY BOX (lane chat-needs-you-card, round 4 #2): Esc, the fold verb, a blur on a card that kept
   *  it, a sent reply (`sent` — its text is no draft) — the text a draft, the box gone, and `ut-box-left` from its row: a
   *  surface that kept a box past an answer (the chat's needs cards) re-decides it in its next pass, never at an unrelated
   *  broadcast minutes later */
  const foldBox = (box, { sent = false } = {}) => {
    const row = rowOf(box);
    const ta = box.querySelector('textarea');
    if (row && ta && ta.value && !sent) drafts.set(row.dataset.id, ta.value); else if (row) drafts.delete(row.dataset.id);
    // B-51dd: a folded box keeps its pictures (model.pictures); a sent reply removed the ones it carried (postReply) —
    // the BOX leaves the picture registry with the page (hosted cure: a box kept there kept its row's words reachable)
    releaseBoxesIn(box);
    box.remove();
    row?.dispatchEvent(new CustomEvent('ut-box-left', { bubbles: true }));
  };
  // 主开发 r11006 THE MUST — ONE DOOR FOR A REPLY'S SEND on this surface (the Enter key, the send, a chip that fills and sends): while a
  // reply of this item is in flight a second send does nothing; its working state lasts until THIS send's own end (the model's
  // `reply` press; the row draws the send and the chips working)
  const sendReply = (row, text, opts = {}) => {
    const id = row.dataset.id;
    if (model.isWorking(id, 'reply')) return Promise.resolve(false);
    return model.trackWorking(id, 'reply', sendReplyNow(row, text, opts));
  };
  const sendReplyNow = async (row, text, { chip = false } = {}) => {
    const id = row.dataset.id;
    const body = String(text || '').trim();
    const pics = chip ? [] : (model.pictures.get(id) || []);   // B-51dd: the box's pictures ride its send (an option chip sends its label only)
    if (!body && !pics.length) return;   // r10911: a second press of the SAME control is the working state's; another control stays free
    row.dataset.sending = '1';
    const item0 = byId(id);
    if (item0) applyLive(row, item0, rowCtx);
    // THE model's POST: both outcomes reach the user as a toast (no silent
    // failures); on a failure the box keeps its text
    const held = chip ? (model.pictures.get(id) || []).length : 0;   // B-51dd: an option chip sends its label only — said, when the box holds pictures
    const replyOpts = { ...(pics.length ? { pictures: pics } : held ? { sentToast: t('{label} sent — the {n} picture(s) in the reply box were not sent', { label: body, n: held }) } : {}), shown: row.dataset.shown || null };   // r10866: what the row drew
    const sent = await model.postReply(id, body, replyOpts);
    delete row.dataset.sending;
    if (sent && !chip) { const box = row.querySelector(':scope > .ut-body > .ut-reply'); if (box) foldBox(box, { sent: true }); }
    const item1 = byId(id);
    if (item1 && row.isConnected) applyLive(row, item1, rowCtx);
  };

  // ── THE MINI INBOX (design-user-inbox-reply §3, chunk 3) ──────────────────
  // Every chat/terminal window's title bar carries a badge counting the open
  // ACTION items of the session it shows (window.js setInboxBadge — this module
  // is the only client-side store of items, so it computes the badges after
  // every broadcast and every window change). A click opens a popover of that
  // session's rows: THE SAME row renderer, THE SAME actions, its own
  // append-only layout (a row resolved while it is open keeps its slot),
  // reconciled in place on every broadcast; a createPopover ⇒ [data-popover] ⇒
  // the global Escape closes it before the panel (the panel's capture listener
  // defers to any [data-popover]).
  let mini = null; // {pop, winId, keys, layout, rows, dot, name, empty} while open
  const miniCtx = { ...rowCtx, mini: true };
  const dockCtx = { ...miniCtx, noPick: true }; // lane needs-card-tail r11: the attention dock — the summary + the plain buttons, never a pick (one form per item); r12: it SAYS the pick its answers carry
  /** The item keys a window answers for: the live payload's own sessionKey for
   *  its webui id, the openSpec's key (a view-only window of a stopped
   *  conversation has only that), and `webui:<id>` (an item filed before the CLI
   *  reported its id). null = not a session window (or a sub-agent's view). */
  const keysForWin = (winId) => {
    const win = app.wm?.windows?.get(winId);
    if (!win || (win.type !== 'chat' && win.type !== 'terminal')) return null;
    const spec = win._openSpec || {};
    if (spec.agentKind === 'subagent' || spec.sourceKind === 'subagent') return null;
    const view = app.sessions?.get(winId);
    const vid = view && typeof view.sessionId === 'string' ? view.sessionId : '';
    const wid = vid && !/^(view-|sub-)/.test(vid) ? vid : (spec.serverId || '');
    const keys = [];
    const add = (k) => { if (k && typeof k === 'string' && !keys.includes(k)) keys.push(k); };
    if (wid) add(model.keyForWebui(wid));
    add(spec.sessionKey);
    if (!spec.sessionKey && spec.backend && spec.backendSessionId) add(`${spec.backend}:${spec.backendSessionId}`);
    if (wid) add(`webui:${wid}`);
    return keys.length ? keys : null;
  };
  const primaryKey = (keys) => keys.find((k) => k.includes(':') && !k.startsWith('webui:')) || keys[0];
  let badgeQueued = false;
  const syncBadges = () => {
    badgeQueued = false;
    if (!app.wm?.windows || typeof app.wm.setInboxBadge !== 'function') return;
    const now = Date.now();
    for (const winId of [...app.wm.windows.keys()]) {
      const keys = keysForWin(winId);
      const b = keys ? inboxBadgeFor(todos.open, keys, now, attnPolicy()) : { count: 0, urgency: '' }; // lane foryou-folds: that conversation's rows in bands 1–4
      app.wm.setInboxBadge(winId, b.count ? b : null);
    }
  };
  /** Coalesced: a burst of window changes / broadcasts recounts once. */
  const scheduleBadges = () => { if (badgeQueued) return; badgeQueued = true; queueMicrotask(syncBadges); };
  const renderMini = () => {
    if (!mini) return;
    if (!mini.pop.isConnected) { mini = null; return; }
    mini.keys = keysForWin(mini.win ? mini.win.id : mini.winId) || mini.keys;   // the window held (r2355)
    const { layout: next, entries } = miniInboxEntries(mini.layout, todos, mini.keys);
    mini.layout = next;
    const pk = primaryKey(mini.keys);
    if (mini.dot.dataset.key !== pk) mini.dot.dataset.key = pk;
    patchDot(mini.dot);
    const name = nameFor(pk, entries.map((e) => e.item)); // TEXT — a session name is user/peer-controlled
    if (mini.name.textContent !== name) mini.name.textContent = name;
    reconcileRows(mini.rows, entries, null, miniCtx);
    mini.empty.style.display = entries.length ? 'none' : '';
  };
  const openMiniInbox = (anchor, winId) => {
    const keys = keysForWin(winId);
    if (!keys || !anchor) return null;
    const pop = createPopover(anchor, 'ut-mini-popover');
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-label', t('Inbox for this session'));
    const head = mk('div', 'ut-mini-head');
    const dot = mk('span', 'ut-live-dot');
    dot.setAttribute('role', 'img');
    const name = mk('span', 'ut-mini-name');
    // §9: this session's inbox as a WINDOW (scoped to it) — the same ⤢ the rows carry
    const ow = mk('button', 'ut-act ut-open-win', '⤢');
    ow.type = 'button';
    ow.title = t('Open this session\'s inbox as a window');
    ow.setAttribute('aria-label', ow.title);
    head.append(dot, mk('span', 'ut-mini-title', t('Inbox for this session')), name, ow);
    const rows = mk('div', 'ut-mini-rows');
    const empty = mk('div', 'empty-hint ut-mini-empty', t('all clear'));
    pop.append(head, rows, empty);
    pop.addEventListener('click', (e) => {
      if (e.target.closest('.ut-mini-head > .ut-open-win')) { pop.remove(); app.openInbox({ sessionKey: primaryKey(mini?.keys || keys) }); }
    });
    wireMiniRows(pop, { close: () => pop.remove() });
    mini = { pop, winId, win: app.wm?.windows?.get?.(winId) || null, keys, layout: null, rows, dot, name, empty };
    renderMini();
    return pop;
  };
  app.openMiniInbox = openMiniInbox;
  /** THE ROWS OF A SURFACE INSIDE A CONVERSATION'S OWN WINDOW — the title-bar mini inbox above and the chat's needs cards
   *  (lane chat-needs-you-card, src/lib/chat-needs-card.js): one wiring for both — a chip / a link in the words, the
   *  detail fold, every verb through rowClick({mini: true}) (the SAME routes as the tray; a body tap never jumps — the
   *  surface is already IN the conversation), the reply keys (Esc folds the box, kept as a draft), the row menu. */
  function wireMiniRows(root, { close = () => {} } = {}) {
    root.addEventListener('click', (e) => {
      if (fyPress(e, close)) return; // lane foryou-attachments: a chip / a link in the words
      if (e.target.closest(FOLD_PRESS)) return;
      const item = e.target.closest('.ut-item');
      if (item && root.contains(item)) rowClick(e, item, { mini: true });
    });
    root.addEventListener('keydown', (e) => {
      // Esc in a reply box folds the box (its text kept as a draft) and the
      // popover stays; any other Esc falls through to the global layer closer
      if (e.key === 'Escape' && !e.isComposing) {
        const box = e.target?.closest?.('.ut-reply');
        if (box && root.contains(box)) { foldBox(box); e.preventDefault(); e.stopPropagation(); }
        return;
      }
      replyKeys(e);
    });
    root.addEventListener('input', growOnInput);
    root.addEventListener('change', reachChange); // lane needs-card-tail r11: a reach picked on a card / the mini inbox is the item's
    root.addEventListener('contextmenu', rowMenu);
  }
  // lane chat-needs-you-card: the chat's needs cards draw THE rows (renderRow / patchRow, the mini inbox's context) and wire
  // THE verbs through the panel — never a second implementation of a row or of an answer
  let chromeFrame = 0; // (r16: chromeMoved's frame)
  app.foryouRows = {
    wire: wireMiniRows,
    reconcile: (container, entries) => reconcileRows(container, entries, null, miniCtx, { arm: false }), // round 4 (#3): the card stamps once per pass that changed
    reconcileDock: (container, entries) => reconcileRows(container, entries, null, dockCtx, { arm: false }), // lane needs-card-tail r11: the attention dock's rows — THE renderer, the summary + the plain buttons, never a pick (one form per item)
    keysForWin,
    primaryKey, // lane needs-card-tail r10: the attention dock's «View all» scopes the For-you window as the mini inbox's ⤢ does
    arm: (root) => armExitButtons(root), // acceptance round 2: a card the accordion opened shows its Allow just now — armed afresh (round 4: its list's only)
    stash: stashDrafts, // round 3 (#4): a card's typed reply is a draft before its words are replaced
    sweep: sweepBoxes, // B-51dd hosted cure: a card pass that dropped a row with an open box takes it out of the picture registry
    fold: (box) => foldBox(box), // …and a box kept on an answered card folds (its text a draft) when the person leaves it — THE one exit
    // lane needs-card-tail r15 (its own 700 px shot: a late run's strip grew under a stack placed a moment before — the card
    // stood on the strip's clock line until the next 1 s tick): a window's own controls changed size ⇒ the stack and the toasts
    // stand clear of them at once. r16 (the r15 acceptance: _dockPass read the strip's height on every pass, and a strip that
    // re-wrapped at a clock word or a window's resize never passed there): its ONE road is the strip's ResizeObserver
    // (chat-needs-card _dockWire); strips that changed in one frame are one move — the first call places (every strip's size
    // is laid out when the observer runs), the frame's others are none. → whether it placed
    letGo: (ids) => annLetGo(ids), // row B-60d4: the strip a person opened holds these items (chat-needs-card _dockFold)
    chromeMoved: () => { if (chromeFrame) return false; chromeFrame = requestAnimationFrame(() => { chromeFrame = 0; }); if (annStack && annStack.isConnected) annPlace(); placeToastsSoon(); return true; },
  };
  // r12613 B: what the page HOLDS OPEN, for this hub's own card address pressed inside VibeSpace (internal-link-ui pressCard) — an
  // item by its id; a reach (rq-) or wake (wr-) request by the id its open item's action carries (the id is the key, never the type)
  app.foryouHeld = {
    item: (id) => todos.open.find((i) => i.id === id) || null,
    request: (rid) => (/^(rq|wr)-/.test(String(rid)) ? todos.open.find((i) => i.action && i.action.id === rid) || null : null),
  };
  app._syncInboxBadges = scheduleBadges;

  // «NEEDS YOU · N» ON A SESSION ROW (lane foryou-honest — the stress evaluation's P2-4 and the owner's B, 2026-10-25): the
  // regular class's list column answered questions INLINE (lane duo-build-1 slice 2c: each question, its detail fold and four
  // 44 px chips in the row — 21 questions made the column 5.3 screens with no whole conversation on the first one, and the
  // chips were never the options). Now EVERY session row (the Duo's list column, the phone's drawer, the desktop's sidebar —
  // sidebar-render.js `_buildSessionCard`) carries ONE marker line when its conversation holds open items: «needs you · N ·
  // <the newest question's first line>» (PURE sessionMark / firstLine — the honest count); a tap opens THE For-you window
  // scoped to that conversation on the newest question (the row ⤢ road); answering happens there and in the tray.
  // Every marker on the page repaints from the CURRENT snapshot on each broadcast (a DOM query — nothing kept).
  const keysForRow = (s) => {
    if (!s) return null;
    const keys = [];
    const add = (k) => { if (k && typeof k === 'string' && !keys.includes(k)) keys.push(k); };
    if (s.webuiId) add(model.keyForWebui(s.webuiId));
    const bsid = s.backendSessionId || s.claudeSessionId || s.sessionId;
    if (bsid && !String(bsid).startsWith('sess-')) add(`${s.backend || 'claude'}:${bsid}`);
    if (s.webuiId) add(`webui:${s.webuiId}`);
    return keys.length ? keys : null;
  };
  const markOf = (s) => { const keys = keysForRow(s); return keys ? sessionMark(todos.open, keys) : { n: 0, newest: null }; };
  const paintMark = (el) => {
    const m = markOf(el._utRow);
    el.hidden = !m.n;
    if (!m.n) { if (el.firstChild) el.replaceChildren(); el.dataset.n = '0'; delete el.dataset.id; el._utLine = ''; el.removeAttribute('title'); el.removeAttribute('aria-label'); return; }
    const head = m.n === 1 ? t('asks you') : t('needs you · {n}', { n: m.n });
    const line = firstLine(wordsOf(m.newest)); // TEXT — an agent's words (a cleared item reads the cleared sentence)
    if (el.dataset.n !== String(m.n) || el.dataset.id !== m.newest.id || el._utLine !== line) {
      el.replaceChildren(mk('span', 'ut-sm-head', head), ...(line ? [mk('span', 'ut-sm-sep', '·'), mk('span', 'ut-sm-q', line)] : []));
      el.dataset.n = String(m.n); el.dataset.id = m.newest.id; el._utLine = line;
    }
    const title = t('Open the {n} open items of this conversation in the For-you window', { n: m.n });
    if (el.title !== title) el.title = title;
    const says = head + ' · ' + line; if (el.getAttribute('aria-label') !== says) el.setAttribute('aria-label', says);   // (the newest question's words: they move, or are cleared, while the count stands; no whole draw of the list makes the mark anew for it, 主开发 r19458)
  };
  app.sessionAsks = {
    /** How many open items this sidebar row's session holds (THE honest count — the column ranks those rows first). */
    count: (s) => markOf(s).n,
    /** Since when the first of them waits, or null. */
    since: (s) => { const keys = keysForRow(s); return keys ? firstAsked(todos.open, keys) : null; },
    /** …and the first that the conversation `key` put before its LEAD, which waits for that one and not for the person → { at } | null */
    leadSince: (key) => { const at = firstAsked(todos.withLead, [key]); return at === null ? null : { at }; },
    /** The newest of them in one line of TEXT, '' where there is none (row B-5418: a team's card says who waits, and for what). */
    line: (s) => { const m = markOf(s); return m.newest ? firstLine(wordsOf(m.newest)) : ''; },
    /** What the conversation `key` asked its LEAD, and nobody has answered yet (src/team-question.js): no part of the count, for it does not wait for the person → a line of TEXT each */
    withLead: (key) => (todos.withLead || []).filter((i) => i && i.sessionKey === key).map((i) => firstLine(wordsOf(i))),
    /** THE PRESS THAT LEADS TO THEM: the For-you window at the newest one → false: there is none. */
    show: (s) => {
      const m = markOf(s); if (!m.newest) return false;
      if (app.isMobile && app.viewportClass?.() !== 'regular' && app.sidebar?.isOpen) app.sidebar.toggle?.(false); // the phone's drawer steps aside for the window
      app.openInbox({ itemId: m.newest.id, sessionKey: m.newest.sessionKey }); return true;
    },
    /** Append the row's «needs you · N» marker to `card` (kept current on every snapshot while it is in the DOM). */
    markIn: (card, s) => {
      const el = mk('button', 'ut-sess-mark');
      el.type = 'button';
      el._utRow = s;
      el.addEventListener('click', (e) => { e.stopPropagation(); app.sessionAsks.show(el._utRow); }); // the row's own tap selects the conversation; the marker opens its questions
      card.appendChild(el);
      paintMark(el);
      return el;
    },
  };
  // after the panel's own listener stored the snapshot (registered below — a microtask later every listener has run)
  model.on('todos', () => queueMicrotask(() => { for (const el of document.querySelectorAll('.ut-sess-mark')) paintMark(el); app.sidebar?._teamsNow?.(); }));   // (row B-5418: …and what a team's card says of members that wait)

  const togglePopup = (anchor) => {
    notePopupHide('button'); // its own button again (an open popup only: an open says nothing)
    popup.classList.toggle('hidden');
    tab = 'inbox'; // default page on every open (user spec)
    bands = null; noticesOpen = false; // lane foryou-folds: the bands' slots and folds are per open, like the layout
    noticeOrder = null; // …and so is the notice groups' order (the FILTER is per device and stays)
    noticeFilter = readFilter(); // …read afresh from the device on every open (another tab may have chosen), then HELD (renderNotices)
    // a fresh open re-sorts (the layout is append-only only WHILE open) and
    // builds a fresh skeleton; a closed popup keeps nothing but the drafts
    if (!popup.classList.contains('hidden')) { layout = null; releaseBoxesIn(popup); popup.replaceChildren(); popup.scrollTop = 0; } // lane foryou-folds: an open starts at the FIRST screen (the persistent element kept the last open's scroll)
    renderPanel();
    // Anchor to the button's CURRENT position — customize mode can move it to
    // any bar, so the old fixed bottom-right CSS pointed nowhere.
    if (!popup.classList.contains('hidden')) anchorFixedPopup(popup, anchor);
    // lane browser-propose verify r1: the row pass above sampled every Allow / Approve BEFORE the anchor placed the popup —
    // so the first press after an open always read as "moved under the pointer" (reproduced in chrome: sampled at 696 px,
    // pressed at 709 px after 900 ms still). Sample again where the popup now IS: its buttons are armed from the open.
    if (!popup.classList.contains('hidden')) armExitButtons();
    if (!popup.classList.contains('hidden')) annYield(); // r13: the tray open — the announce's cards go (it points HERE)
  };
  btn.onclick = () => togglePopup(btn);
  if (mBtn) mBtn.onclick = () => {
    // lane foryou-honest: on the phone (the compact class) the badge IS the door to its first screen — ONE surface, never the
    // sheet drawing the page's rows a second time: it toggles the page (the window it covered is on show again; none ⇒ the
    // conversation list); the sheet only when the page has no row to show (the notices or 搁置 alone)
    if (app.viewportClass?.() === 'compact' && home) {
      if (homeShown()) { hideHome(); if (!app.wm?.activeWindowId) app.sidebar?.toggle?.(true); return; }
      if (showHome()) { if (!popup.classList.contains('hidden')) hidePopup('home'); if (app.sidebar?.isOpen) app.sidebar.toggle(false); return; }
    }
    togglePopup(mBtn);
  };
  // an outside press hides the popup — THE ONE closer (utils.js onOutsidePress: capture-phase pointerdown, so a press
  // into an app's picture counts too; lane M). A PERSISTENT element: armed once for the app's life. Its rules, kept:
  // the nav button is exempt like the taskbar one — a press on it would hide the popup and the click would re-open it
  // (a tap that never closes); the title-bar mini inbox (chunk 3) is a layer ABOVE the panel, not outside it; any
  // other popover is outside (the panel never honoured the chained-popover rule)
  onOutsidePress(popup, (e) => hidePopup(e?.type === 'blur' ? 'frame' : 'outside'), {
    exclude: [btn, mBtn],
    // a row's own menu (right-click → Clear content…) and the confirm dialog it opens are ABOVE the panel too
    ignore: (t) => !!t?.closest?.('.ut-mini-popover, .win-inbox-badge, .context-menu, #global-toasts, #record-clear-dialog, .chat-img-overlay'),   // B-51dd: a reply picture shown full size is not a press outside; B-7a51: nor a press on a toast (its Undo, its ✕)
    nested: false, once: false,
  });
  // Escape closes the popup / phone sheet (verifier r2). This is a PERSISTENT
  // element, so it cannot carry [data-popover] — the global handler (app.js
  // _setupDialogs) REMOVES those nodes. Layer-by-layer like that handler,
  // and explicitly ordered: this listener runs in the CAPTURE phase (before
  // the global bubble one) and DEFERS whenever a transient layer sits above
  // the sheet — an open [data-popover] or any visible .dialog-overlay (the
  // static #dialog-overlay or a createModalShell modal such as the reset-credit
  // dialog) — so one Escape closes exactly one layer; a terminal keeps its own
  // Esc. (A modal's own stopPropagation cannot order it: this capture listener
  // on document runs before the overlay's handler.) (Not `defaultPrevented`:
  // a synthesized keydown is rarely cancelable, so that flag is no order.)
  // A REPLY BOX is the innermost layer: Esc inside one folds it (its text is
  // kept as a draft) and the sheet stays open.
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || e.isComposing) return;
    if (popup.classList.contains('hidden')) return;
    if (e.target?.closest?.('.xterm, .ixs-view')) return;
    if (document.querySelector('[data-popover]')) return;
    // ANY visible .dialog-overlay — the static #dialog-overlay AND every
    // createModalShell overlay (the reset-credit dialog, a layout-history
    // modal…; the retired ⤢ viewer was the r1 case): a capture listener on
    // document runs BEFORE the modal's own keydown, so without this one
    // Escape closed two layers (inbox r1).
    for (const o of document.querySelectorAll(SHEET_ROOTS)) if (!o.classList.contains('hidden')) return;
    if (personDialogOf(e.target)) return; // lane dialog-yield r2: an Escape inside a FORM window is that form's (its shell's door), never the sheet's
    const box = e.target?.closest?.('.ut-reply');
    if (box && popup.contains(box)) { foldBox(box); e.preventDefault(); e.stopPropagation(); return; }
    hidePopup('escape');
    e.preventDefault();
  }, { capture: true });
  function replyKeys(e) {
    // lane vault-paste-request: Enter in a paste box = 存入保险库 (the same Enter rule — one test for both boxes; the tag in the
    // selector lets the Enter census read the element's kind off it, no markup search)
    const si = e.target?.closest?.('input.ut-secret-input');
    const ta = si ? null : e.target?.closest?.('.ut-reply-input');
    if (!ta && !si) return;
    // Enter sends, Shift+Enter is a newline; an IME composition's Enter is the IME's
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) {
      e.preventDefault();
      if (si) { const row = rowOf(si), sb = si.closest('div.ut-secret'); if (row && sb) submitSecretBox(model, byId(row.dataset.id), sb, 'store'); return; }
      const row = rowOf(ta);
      const send = row && row.querySelector(':scope > .ut-body > .ut-reply > .ut-reply-send');
      if (row && !(send && send.disabled)) sendReply(row, ta.value);
    }
  }
  const growOnInput = (e) => { if (e.target?.classList?.contains('ut-reply-input')) growBox(e.target); };
  // lane needs-card-tail r11: THE REACH PICK IS THE ITEM'S — a radio pressed on any copy (the tray, a card, the phone's home)
  // writes the one pick (user-todos-row.js pickReach) and every copy on the page follows; the answer reads it from there
  function reachChange(e) { const r = e.target; if (r && r.type === 'radio' && r.closest?.('.ut-ak-reach')) { const id = r.closest('.ut-item')?.dataset.id; if (id) pickReach(id, r.value); } }
  popup.addEventListener('keydown', replyKeys);
  popup.addEventListener('input', growOnInput);
  popup.addEventListener('change', reachChange);
  // A ROW'S MENU (right-click; a long-press on touch is a contextmenu too — utils
  // installLongPressContextMenu): "Clear content…" (2026-09-28) through THE model's
  // verb (the ONE confirm dialog, then the store's broadcast repaints the row in place).
  // A reply box is a place to type — its own native menu stays.
  function rowMenu(e) {
    if (e.target.closest('.ut-reply')) return;
    if (fyLinkMenu(e)) return;   // a link of the scheme in the words: its own menu
    const row = e.target.closest('.ut-item');
    const items = row ? model.menuFor(row.dataset.id) : [];
    if (!items.length) return;
    e.preventDefault(); e.stopPropagation();
    showContextMenu(e.clientX, e.clientY, items);
  }
  popup.addEventListener('contextmenu', rowMenu);
  // "Mark all seen" (chunk 4; lane foryou-folds: ONE BAND's): ONE POST for the band's open rows (folded ones included)
  // ⇒ the store's setStatusMany ⇒ ONE broadcast ⇒ every row strikes IN PLACE (the slot law) and the badges recount; a
  // failure is a toast.
  const markAllSeen = async (btnEl) => {
    const bEl = btnEl.closest('.ut-band');
    const ids = (bEl && (home && home.contains(bEl) ? H.open : bandOpen).get(bEl.dataset.band)) || []; // the band where it was pressed (the popup's, or the phone page's)
    if (!ids.length || btnEl.dataset.busy === '1') return;
    btnEl.dataset.busy = '1'; btnEl.disabled = true; btnEl.setAttribute('aria-busy', 'true'); btnEl.classList.add('ut-working');   // r10911: it says it works
    const head = 'band:' + (bEl && bEl.dataset.band);
    model.clearBatchMoved(head);
    // r10866: each id with what the band's paint drew of it — a moved one is left as it is and named (`moved`), the rest applies
    const r = await fetchJson('/api/user-todos/resolve-many', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ids: [...ids], status: 'dismissed', ...(ids.shown && Object.keys(ids.shown).length ? { shown: ids.shown } : {}) }) });
    delete btnEl.dataset.busy; btnEl.disabled = false; btnEl.removeAttribute('aria-busy'); btnEl.classList.remove('ut-working');
    if (r && Array.isArray(r.moved) && r.moved.length) model.noteBatchMoved(head, r.moved.length);
    if (r && r.code === 'todos-not-on-disk') sayTodosNotSaved(r);   // B-0248: dismissed in memory, its write not on disk yet
    else if (!r || !r.ok) showToast(t('Could not update {n} items: {why}', { n: ids.length, why: r && r.error ? r.error : t('server unreachable') }), { type: 'error' });
    // lane wake-approve-card r2: a DECISION row is passed by — it stays until you Approve or Deny it (or it expires); so is a question that would not come back once hidden (.468); said, never silent
    else {
      const left = Array.isArray(r.decisions) ? r.decisions.length : 0, asked = Array.isArray(r.asked) ? r.asked.length : 0;
      if (left) showToast(left === 1 ? t('1 decision left for you — Approve or Deny it') : t('{n} decisions left for you — Approve or Deny each', { n: left }));
      if (asked) showToast(asked === 1 ? t('1 question left for you: it is answered here or on the account’s row') : t('{n} questions left for you: they are answered here or on the accounts’ rows', { n: asked }));
    }
  };
  popup.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.classList && e.target.classList.contains('fy-link')) { e.preventDefault(); e.target.click(); } }); // a link span is keyboard-reachable (tabindex 0)
  popup.addEventListener('click', (e) => {
    if (fyPress(e, () => hidePopup('artifact'))) return; // lane foryou-attachments: a chip / a link in the words opens what it names, never the row's jump
    // §9: the whole inbox as THE window (the popup steps aside for it)
    if (e.target.closest('.ut-tabs > .ut-open-win')) { hidePopup('open-win'); app.openInbox({ scope: 'all' }); return; } // lane foryou-honest (P3-7): the tray's own scope — a window another device scoped to one conversation is widened, never inherited
    const tb = e.target.closest('.ut-tab');
    if (tb) { if (tb.dataset.tab !== tab) { tab = tb.dataset.tab; renderPanel(); } return; } // the page below the tabs switches; the tabs are patched, never rebuilt
    // a notice FILTER chip (B-328d): per device; the active origin chip again = all
    const chipEl = e.target.closest('.ut-chip');
    if (chipEl) {
      const o = chipEl.dataset.origin;
      setNoticeFilter(o !== 'all' && chipEl.classList.contains('on') ? 'all' : o);
      renderPanel();
      return;
    }
    // THE FOLD (lane foryou-folds): 「还有 N 条 — 展开」 opens its band IN PLACE (the held slots gain the band's rows); lane
    // attention-predicate-shared: the same button, now 「收起」, folds exactly those rows back (it never left its slot)
    const fb = e.target.closest('.ut-fold');
    if (fb) {
      const band = Number(fb.dataset.band);
      if (bands) bands = bandLayout(todos, { now: Date.now(), prev: bands, ...(fb.dataset.state === 'open' ? { collapse: band } : { expand: band }), policy: attnPolicy() });
      renderPanel();
      return;
    }
    // the notices' grey count opens (and closes) the notices in place
    if (e.target.closest('.ut-notice-head')) { noticesOpen = !noticesOpen; renderPanel(); return; }
    const ra = e.target.closest('.ut-read-all');
    if (ra) { readAllNotices(ra); return; }
    const sa = e.target.closest('.ut-seen-all');
    if (sa) { markAllSeen(sa); return; }
    // A click on the detail expander is a toggle, not a jump — without this
    // guard opening the detail would bubble into the row's jump-and-close.
    if (e.target.closest(FOLD_PRESS)) return;
    const item = e.target.closest('.ut-item');
    if (!item) return;
    rowClick(e, item, { expand: true });
  });
  /** Every action ON A ROW — the panel's and the mini inbox's (chunk 3) are the
   *  same rows through the same renderer, so one handler serves both; only the
   *  row-body click differs: the panel jumps to the session, the mini inbox is
   *  already IN that session's window (`mini` ⇒ no jump). */
  function rowClick(e, item, { mini = false, expand = false } = {}) {
    const id = item.dataset.id;
    // r10866 (A PRESS SAYS WHAT IT SAW): every press below acts on the copy THIS row drew and carries its digest — never the list
    // read again at the press (a page that has the refiled item but not its paint would send words nobody saw)
    const drawn = item._utItem || null, shown = item.dataset.shown || null;
    // 主开发 r10911: A PRESS THAT WAITS FOR ITS ANSWER SHOWS THAT IT WAITS — the pressed control is drawn working until its press settles
    // (the model's working state, every surface); a second press of THAT control while it works does nothing; every other one is free
    const ctl = e.target.closest('button'), own = ctl && item.contains(ctl) ? ctl : null, key = own ? controlKey(own) : '';
    if (own && model.isWorking(id, key)) { e.preventDefault(); e.stopPropagation(); return; }
    const track = (p) => (own ? model.trackWorking(id, key, p) : p);
    // lane foryou-honest: a folded row's trailing door — its conversation in ONE tap (the phone's first screen keeps decision 5's jump)
    if (e.target.closest('.ut-go')) { const rec = byId(id); if (rec) jump(rec.sessionKey, rec); return; }
    // lane ui-needs-a-button pick 6: a pointer's DOOR its registry row declares («Open the Outbox») — THE door (model.jump)
    if (e.target.closest('.ut-door')) { const rec = byId(id); if (rec) jump(rec.sessionKey, rec); return; }
    // the reply box is a place to type, never a jump
    const sendBtn = e.target.closest('.ut-reply-send');
    if (sendBtn) { if (!sendBtn.disabled) { const ta = item.querySelector(':scope > .ut-body > .ut-reply textarea'); sendReply(item, ta ? ta.value : ''); } return; }   // r11006: the reply's ONE door tracks it
    if (e.target.closest('.ut-reply')) return;
    // lane vault-paste-request: the PASTE box is a place to type — its own presses (存入保险库 / 拒绝 / 解锁… / 设置第二密码…), never a jump
    const sbox = e.target.closest('.ut-secret');
    if (sbox) {
      if (e.target.closest('.ut-secret-unlock')) { showUnlock({ then: () => applySecretBox(sbox) }); return; }
      if (e.target.closest('.ut-secret-setup')) { showSetup(); return; }
      const pressed = e.target.closest('.ut-secret-save') ? 'store' : e.target.closest('.ut-secret-deny') ? 'deny' : null;
      if (pressed === 'store') {   // 主开发 r6699 (c): a Save that moved under the finger inside the arm's time is refused AND SAID (the tray's own sentence)
        armExitButtons();
        const sv = e.target.closest('.ut-secret-save'), pv = pressVerdict({ since: sv && sv._armSince != null ? sv._armSince : null, now: performance.now() });
        if (!pv.ok) { showToast(t('That button moved under the pointer just now — read it, then press it again'), { type: 'warn' }); return; }
      }
      if (pressed) submitSecretBox(model, byId(id), sbox, pressed);
      return;
    }
    const chip = e.target.closest('.ut-opt');
    if (chip) {
      const rec = drawn;   // r10866: the label THIS chip drew — the drawn copy's option at its index, never the list's now
      const label = rec ? model.optionsFor(rec)[Number(chip.dataset.idx)] : null; // lane foryou-honest: the chip's own label (explicit, else the detail's parsed option)
      if (label && !chip.disabled) sendReply(item, label, { chip: true });   // r11006: the reply's ONE door tracks it
      return;
    }
    const rb = e.target.closest('.ut-reply-btn');
    if (rb) {
      if (rb.disabled) return;
      const box = item.querySelector(':scope > .ut-body > .ut-reply');
      if (box && !box.querySelector('textarea').value) foldBox(box); else openBox(item);
      return;
    }
    if (e.target.closest('.ut-view')) {
      // ⤢ = THE For-you window ON this item (§9: long text reads at full width,
      // replied to / handled there) — the mini inbox's opens it scoped to its session
      const rec = byId(id);
      if (!rec) return;
      if (mini) { document.querySelectorAll('.ut-mini-popover').forEach((p) => p.remove()); app.openInbox({ itemId: rec.id, sessionKey: rec.sessionKey }); }
      else { hidePopup('view'); app.openInbox({ itemId: rec.id }); }
      return;
    }
    if (e.target.closest('.ut-action-reset')) {
      model.runAction(todos.open.find((i) => i.id === id)); // THE producer's verb (the model maps the type) — it opens the reset dialog, which acts on its own fresh read
      return;
    }
    const appBtn = e.target.closest('.ut-action-app');
    if (appBtn) {
      // design 009: the card's Install INSTALLS (the card shows the progress in place) — an Install that appeared or moved
      // under the pointer a moment ago is not the one the user read (the exit ask's V1 rule); Try again is the same click;
      // Open starts the app; Not now declines. An item filed before the card (no view) opens THE install dialog, as before.
      const rec = drawn;   // r10866: the card THIS row drew
      const ans = appBtn.dataset.answer;
      if (ans === 'install' && rec && rec.card) {
        armExitButtons();
        const pv = pressVerdict({ since: appBtn._armSince ?? null, now: performance.now() });
        if (!pv.ok) { showToast(t('That Install moved under the pointer just now — read it, then press it again'), { type: 'warn' }); return; }   // B-7a51: a refused press is the person's failed act — it never yields to the panel it stands over
      }
      if ((ans === 'install' && !(rec && rec.card)) || ans === 'open') hidePopup('answer');
      appBtn.disabled = true;
      Promise.resolve(track(model.runAction(rec, ans))).finally(() => { appBtn.disabled = false; });
      return;
    }
    const moreBtn = e.target.closest('.ut-more');
    if (moreBtn) {
      // design 009: the card's ⋯ — what used to be five buttons beside its two (Mark done and Ignore still decline it)
      const rec = byId(id);
      if (!rec) return;
      const rs = model.replyState(rec);
      const r = moreBtn.getBoundingClientRect();
      showContextMenu(r.left, r.bottom, [
        ...(rs.show && rs.enabled ? [{ label: t('Reply'), action: () => openBox(item) }] : []),
        { label: t('Mark done'), action: () => setStatus(id, 'done', { shown }) },
        { label: tc('inbox', 'Dismiss'), action: () => setStatus(id, 'dismissed', { shown }) },
        { label: t('Copy'), action: () => { copyText([model.wordsOf(rec), model.recordOf ? model.recordOf(rec) : model.detailOf(rec)].filter(Boolean).join('\n\n')); showToast(t('Copied')); } },   // r3 (lane owner-press-attended): the RECORD — a fold said whole
        ...model.menuFor(id),
      ]);
      return;
    }
    const setBtn = e.target.closest('.ut-action-setting');
    if (setBtn) {
      // lane setting-doors pick 2: the change an ask proposes, in ONE press (the model's runAction → POST /api/setting-holds/press,
      // the value the button drew as `shown`) — a button that appeared, moved or was reworded a moment ago is not the one the user read
      armExitButtons();
      const pv = pressVerdict({ since: setBtn._armSince ?? null, now: performance.now() });
      if (!pv.ok) { showToast(t('That button moved under the pointer just now — read it, then press it again'), { type: 'warn' }); return; }
      setBtn.disabled = true;
      Promise.resolve(track(model.runAction(drawn, 'setting', { shown: setBtn.dataset.shown, itemShown: shown }))).finally(() => { setBtn.disabled = false; });   // r10866: the item judged before the value
      return;
    }
    const propBtn2 = e.target.closest('.ut-action-endprop');
    if (propBtn2) {
      // lane login-request-card (piece 3b): THE PROPOSAL CARD's press — the person's own Terminate over the ticked rows (the job ticks
      // stored first through piece 7's door), «Keep all»; the wake kind: the ticks of its rows — armed like every decision button
      armExitButtons();
      const pv = pressVerdict({ since: propBtn2._armSince ?? null, now: performance.now() });
      if (!pv.ok) { showToast(t('That button moved under the pointer just now — read it, then press it again')); return; }
      const { go, terminate, wakeTicks, grant, drawn } = proposalPressOf(propBtn2.closest('.ut-proposal-card'), propBtn2.dataset.answer);
      if (go && !terminate.length) { showToast(t('Tick the conversations to terminate first')); return; }
      propBtn2.disabled = true;
      Promise.resolve(track(model.runAction(item._utItem, 'proposal', { terminate, wakeTicks, drawn, ...(grant ? { grant } : {}) }))).finally(() => { propBtn2.disabled = false; });
      return;
    }
    const grantBtn = e.target.closest('.ut-action-grant');
    if (grantBtn) {
      // lane controls-that-lie: the GRANT an ask names, performed (the owner's «Who can use it» door, then the agent is
      // answered) — a grant that appeared or moved under the pointer a moment ago is not the one the user read
      armExitButtons();
      const pv = pressVerdict({ since: grantBtn._armSince ?? null, now: performance.now() });
      if (!pv.ok) { showToast(t('That button moved under the pointer just now — read it, then press it again'), { type: 'warn' }); return; }
      grantBtn.disabled = true;
      Promise.resolve(track(model.runAction(drawn, 'grant', { itemShown: shown, alone: grantBtn.dataset.alone === '1' }))).finally(() => { grantBtn.disabled = false; });   // r10869: the item's door asked first
      return;
    }
    const propBtn = e.target.closest('.ut-action-proposal');
    if (propBtn) {
      // lane browser-propose: the agent's proposal answered where it appears (Approve / Reject) — an Approve that appeared
      // or moved under the pointer a moment ago is not the one the user read (the exit ask's V1 rule)
      if (String(propBtn.dataset.answer || '').startsWith('pk:') && propBtn.classList.contains('ut-proposal-approve')) { // lane passkey-ui: a passkey card's primary (Allow once) obeys the same rule
        armExitButtons();
        const pk = pressVerdict({ since: propBtn._armSince ?? null, now: performance.now() });
        if (!pk.ok) { showToast(t('That Approve moved under the pointer just now — read it, then press it again'), { type: 'warn' }); return; }
      }
      if (propBtn.dataset.answer === 'approve') {
        armExitButtons();
        const pv = pressVerdict({ since: propBtn._armSince ?? null, now: performance.now() });
        if (!pv.ok) { showToast(t('That Approve moved under the pointer just now — read it, then press it again'), { type: 'warn' }); return; }
      }
      propBtn.disabled = true;
      Promise.resolve(track(model.runAction(drawn, propBtn.dataset.answer, { alone: propBtn.dataset.alone === '1' }))).finally(() => { propBtn.disabled = false; });   // row B-5418: `alone`, «only the lead» / «only this one» · r10866: the proposal THIS row drew (its own shown)
      return;
    }
    const exitBtn = e.target.closest('.ut-action-exit');
    if (exitBtn && (exitBtn.dataset.answer === 'allow' || exitBtn.classList.contains('ut-exit-allow') || exitBtn.dataset.alone === '1')) { // lane hub-act-ask: Allow once / Always too
      // verify-r6 V1: an Allow that appeared or moved under the pointer a moment ago is not the one the user read
      armExitButtons();
      const pv = pressVerdict({ since: exitBtn._armSince ?? null, now: performance.now() });
      if (!pv.ok) { showToast(t('That Allow moved under the pointer just now — read it, then press it again'), { type: 'warn' }); return; }
    }
    if (exitBtn && exitBtn.classList.contains('ut-armed')) {   // .468: a declared button that decides (foryou-actions `armed`): the row above it may have shrunk under the second half of a double click
      armExitButtons();
      if (!pressVerdict({ since: exitBtn._armSince ?? null, now: performance.now() }).ok) { showToast(t('That button moved under the pointer just now — read it, then press it again'), { type: 'warn' }); return; }
    }
    if (exitBtn) {
      // lane-pairing ⑥: an exit's "ask me" answered where it appears (Allow / Deny)
      // lane key-instance-scope: an automation card's answer carries the REACH the owner picked (absent = opened) — r11: THE
      // ITEM'S pick (user-todos-row.js reachFor), never read off this copy: the card, the dock, the tray and the phone send one;
      // r12: a copy with no pick (the dock) shows these same words beside its answers — a press point never sends a scope it does not show
      const rec = drawn, reach = reachFor(rec);   // r10866: the ask THIS row drew (its askId)
      exitBtn.disabled = true;
      Promise.resolve(track(model.runAction(rec, exitBtn.dataset.answer, { ...(reach ? { reach } : {}), alone: exitBtn.dataset.alone === '1' }))).finally(() => { exitBtn.disabled = false; });
      return;
    }
    if (e.target.closest('.ut-done')) track(model.resolveOne(id, 'done', { shown })); // lane foryou-honest (P3-2): ONE toast with Undo for 6 s (the ↺ road)
    else if (e.target.closest('.ut-dismiss')) track(model.resolveOne(id, 'dismissed', { shown }));
    else if (e.target.closest('.ut-reopen')) track(setStatus(id, 'open', { shown }));
    else {
      // the mini inbox and the chat's needs cards live in this session's own window — nothing to jump to; but an item whose
      // answer is its own DOOR (an access request's channel conversation, the vault's dialog — model.isDoor) opens it, as
      // its tray row does (lane chat-needs-you-card: «whatever the item's kind offers in the tray»)
      if (mini) { const rec = byId(id); if (rec && model.isDoor(rec.sessionKey, rec) && !String(window.getSelection?.() || '')) jump(rec.sessionKey, rec); return; }
      // a real text SELECTION inside the row must not jump-and-close
      if (String(window.getSelection?.() || '')) return;
      const rec = byId(id);
      // lane foryou-honest (the stress evaluation's P3-8): in the TRAY a row's body tap EXPANDS it (the whole question, its
      // detail open) — it never navigates away to the conversation; the conversation's name in its meta line is the door to
      // it. An item whose jump is its own DOOR (a plugin's sheet, a job's form, a channel, the vault — model.isDoor) still opens it
      // ON A TOUCH SCREEN THE ROW IS AN ACCORDION (the owner: «那我想看下一个对话怎么办？这个能折叠吗？»): a folded row is its
      // question + meta line and the whole row opens it — ONE open at a time; an open row's conversation name (or a door
      // item's body) is its door, the rest folds it back
      if (expand && isTouchDevice()) {
        if (!item.classList.contains('ut-open')) { openOne(item); return; }
        if (e.target.closest('.ut-sess') || (rec && model.isDoor(rec.sessionKey, rec))) { if (rec) jump(rec.sessionKey, rec); return; }
        toggleOpen(item);
        return;
      }
      // (a RESOLVED row has nothing to open — its body jumps to its conversation, as before: acceptance round 2)
      if (expand && !item.classList.contains('ut-item-resolved') && !e.target.closest('.ut-sess') && !(rec && model.isDoor(rec.sessionKey, rec))) { toggleOpen(item); return; }
      if (rec) jump(rec.sessionKey, rec);
    }
  }
  /** A tray row opened IN PLACE (P3-8): the clamp lifts and the detail fold opens; a second tap folds both back. */
  function toggleOpen(item) {
    const on = !item.classList.contains('ut-open');
    item.classList.toggle('ut-open', on);
    const d = item.querySelector(':scope > .ut-body > .ut-detail-exp');
    if (d) d.open = on;
  }
  /** The touch accordion's open: the row opens and every other open row of its surface (the sheet, the phone's page) folds
   *  — twenty open rows would be the five-screen column again. Its answers appeared just now: armed afresh (press-arm). */
  function openOne(item) {
    const surface = item.closest('#user-todos-popup, #phone-home') || item.parentElement;
    for (const o of surface.querySelectorAll('.ut-item.ut-open')) if (o !== item) toggleOpen(o);
    toggleOpen(item);
    armExitButtons();
    item.scrollIntoView?.({ block: 'nearest' });
  }

  // ── THE PHONE'S FIRST SCREEN (lane phone-first-screen, design q-044 decision 5) ─────────────────────────────────────
  // The attention list as a PAGE over the phone's window area: the bands' rows (THE row renderer, keyed, the slot law —
  // PURE bandLayout / bandEntries with the page's own slots), their fold heads and the notices' grey line; every verb is
  // the popup's (rowClick, the reply box, a row's menu). The cap is the attention list's (6) — never the viewport's.
  const homeShown = () => !!home && !home.classList.contains('hidden');
  /** Would the page show a row now? (the first screen of a fresh layout — 搁置 and the notices alone are no first screen) */
  const homeHasRows = () => !!home && bandLayout(todos, { now: Date.now(), policy: attnPolicy() }).shown.size > 0; // .319 seam: the phone page reads the owner's band switches + cap like the tray
  const renderHome = () => {
    if (!homeShown()) return;
    let root = home.querySelector(':scope > .ut-inbox');
    if (!root) { root = mk('div', 'ut-inbox ut-home'); root.append(mk('div', 'ut-groups ut-bands'), noticesEl()); home.append(root); }
    // THE 文件 CARD (lane phone-files-door): home, the last folder, the folders with files, the mounts — one tap opens the
    // explorer there. AFTER the bands: the first screen is the attention list's (test-mobile-gaps measures it to the pixel)
    if (!home.querySelector(':scope > .ph-files')) home.append(filesCard(app));
    const now = Date.now();
    H.layout = H.layout ? nextLayout(H.layout, todos) : openLayout(sortGroups(todos.open)); // the notices' slots (the popup's rule)
    H.bands = bandLayout(todos, { now, prev: H.bands, policy: attnPolicy() });
    const drawn = bandEntries(H.bands, todos);
    // NO EMPTY PAGE (decision 5): every row it held left the store (a resolved row keeps its slot — only a cleared or
    // pruned one goes) — the conversation list instead
    if (!drawn.length) { hideHome(); app.sidebar?.toggle?.(true); return; }
    drawBands(root.querySelector(':scope > .ut-bands'), drawn, H.open);
    const { notices } = splitNotices(entriesFor(H.layout, todos).map((g) => [g.key, g.entries, g.openCount]));
    paintNotices(root.querySelector(':scope > .ut-notices'), notices, H.noticesOpen, H);
  };
  /** Show the page (a fresh layout from its first screen, scrolled to the top) → true; false = nothing on its first
   *  screen (the caller shows the conversation list). Already on show: repainted where it stands. */
  const showHome = () => {
    if (!home || !app.isMobile || app.viewportClass?.() === 'regular') return false; // the regular class: its list column IS the attention list
    if (!homeShown()) {
      if (!homeHasRows()) return false;
      Object.assign(H, { layout: null, bands: null, noticesOpen: false, noticeOrder: null });
      H.open.clear();
      home.replaceChildren();
      home.classList.remove('hidden');
      home.scrollTop = 0;
      document.body.classList.add('phone-home-on'); // the nav's ✕ closes the ACTIVE window — hidden while the page covers it (style.css)
      noteHomeOn(true);
      app._updateMobileNavTitle?.();
    }
    renderHome();
    armExitButtons(); // sampled where the page now IS (the popup's open does the same)
    if (homeShown()) annYield(); // r13: the phone's page on show — the announce's cards go (the popup's open does the same)
    return homeShown();
  };
  /** Hide the page: its rows leave the DOM with it (a typed reply is kept as a draft first — the popup's rule, verify r7). */
  const hideHome = () => {
    if (!homeShown()) return;
    home.classList.add('hidden');
    stashDrafts(home);
    home.replaceChildren();
    Object.assign(H, { layout: null, bands: null });
    H.open.clear();
    document.body.classList.remove('phone-home-on');
    noteHomeOn(false);
    app._updateMobileNavTitle?.();
  };
  if (home) {
    home.addEventListener('click', (e) => {
      if (fyPress(e, hideHome)) return; // a chip / a link in the words opens what it names (the page steps aside for its viewer)
      const chipEl = e.target.closest('.ut-chip');
      if (chipEl) { // a notice filter chip: per device (the popup's own rule), the active origin chip again = all
        const o = chipEl.dataset.origin;
        setNoticeFilter(o !== 'all' && chipEl.classList.contains('on') ? 'all' : o);
        renderHome();
        return;
      }
      const fb = e.target.closest('.ut-fold');
      if (fb) { if (H.bands) H.bands = bandLayout(todos, { now: Date.now(), prev: H.bands, expand: Number(fb.dataset.band), policy: attnPolicy() }); renderHome(); return; } // THE FOLD opens its band IN PLACE
      if (e.target.closest('.ut-notice-head')) { H.noticesOpen = !H.noticesOpen; renderHome(); return; }
      const ra = e.target.closest('.ut-read-all');
      if (ra) { readAllNotices(ra); return; }
      const sa = e.target.closest('.ut-seen-all');
      if (sa) { markAllSeen(sa); return; }
      if (e.target.closest(FOLD_PRESS)) return;
      const item = e.target.closest('.ut-item');
      if (item) rowClick(e, item, { expand: isTouchDevice() }); // the row's verbs; its body opens the conversation (jump ⇒ the page steps aside) — on a touch screen the sheet's accordion (lane foryou-honest)
    });
    home.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !e.isComposing) { const box = e.target?.closest?.('.ut-reply'); if (box) { foldBox(box); e.preventDefault(); e.stopPropagation(); } return; } // a reply box folds (its text kept as a draft)
      if (e.key === 'Enter' && e.target.classList && e.target.classList.contains('fy-link')) { e.preventDefault(); e.target.click(); return; }
      replyKeys(e);
    });
    home.addEventListener('input', growOnInput);
    home.addEventListener('change', reachChange);
    home.addEventListener('contextmenu', rowMenu);
    /** THE PHONE OPENS ON THE ATTENTION LIST — once, after the boot's restore (app.ready) and the store's first snapshot;
     *  never when a `?` link opened a place, over the first-run wizard, or after the person already pressed something.
     *  An empty first screen leaves the phone where its restore put it (the conversation list is HOME — back gets there). */
    const bootHome = () => {
      if (location.search) return;
      let pressed = false;
      const press = () => { pressed = true; };
      document.addEventListener('pointerdown', press, { capture: true, once: true });
      const go = () => {
        document.removeEventListener('pointerdown', press, { capture: true });
        if (pressed || document.getElementById('welcome')?.classList.contains('onboarding')) return;
        // lane foryou-honest: a RELOAD of a tab that had a window on show keeps that window (mobile-nav.js restores it) — the
        // page takes the screen on a COLD open, when nothing is on show, or when it was on show itself; it is one tap away
        // (the badge, the drawer's first row)
        const reloaded = homeWas !== null || !!app._mobileNav?.shownAtBoot?.();
        if (reloaded && homeWas !== '1' && app.wm?.activeWindowId) return;
        if (showHome() && app.sidebar?.isOpen) app.sidebar.toggle(false);
      };
      if (model.loaded) { go(); return; }
      const off = model.on('todos', () => { off(); go(); });
    };
    app.phoneHome = { shown: homeShown, hasRows: homeHasRows, show: showHome, hide: hideHome, boot: bootHome };
  }

  // the For-you button the user can SEE on this device (taskbar, else the phone nav)
  const trayRect = () => {
    for (const b of [btn, mBtn]) {
      if (!b || !b.offsetParent) continue;
      const r = b.getBoundingClientRect();
      if (r.width > 0 || r.height > 0) return r;
    }
    return null;
  };
  // ── THE ANNOUNCE (lane needs-card-tail r10 addendum — the owner 2026-10-30 11:5x PDT: «有权限申请的时候窗口应该触发闪烁和 inbox
  // 附近的弹窗，有时候我都没发现有个后台任务才申请权限»): THE BAND 1–2 ARRIVAL'S TOAST, GROWN — ONE attention policy (r11, the r10
  // acceptance: r10 ran its own rule BEFORE the toast's gate and let bands 3–5 announce — Dropline's band-5 dictionary reminder,
  // a plain question, a vault-rotate suggestion: the owner's «一天到晚有这个 Dropline 让我发信息的消息» and q-044 §2's budget):
  // an arrival the toast rule raises (toastWorthy(attentionRow, attnPolicy()) — its knownIds: a reload announces nothing old)
  // keeps its toast (its words, its history entry, its tap — unchanged) and ALSO, once on this client:
  //  ① the asking window FLASHES — THE existing waiting blink (`window-waiting`: its title bar, its taskbar button, a tab group's
  //     tab, a hidden desktop's tab), never a second mechanism — until it is SEEN: the blink's own clear (the window touched or
  //     focused — chat-view _clearWaiting, a tab activated) or the item answered. THE BLINK HAS REASONS (r11 — r10 decided once
  //     whose blink it was, so an answer elsewhere cleared a turn's «finished» that came AFTER): `w._waitWhy` — 'turn' (chat-view's
  //     turn_complete; r12: a terminal window's idle too — the set is the window's), 'ask' (this), 'other' (a blink standing
  //     before with no reason told); an answer drops 'ask' and the blink goes only when no reason is left; seeing the window
  //     acknowledges them all;
  //     `window-announce` beside it fills the window's strip count (the attention dock) while an unseen item stands;
  //  ② a CARD in ONE stack at the For-you button (under the phone's top bar there) — a transient, non-blocking toast, NOT a
  //     popover (r11: r10's createPopover made it a [data-popover] — it took the first Esc, the phone's back press and the
  //     autohide taskbar while it stood): its own X and an answer anywhere close it; the global toasts stand clear of it (utils
  //     _toastAvoid). Who asks · what · its clock while it has one; one press opens it (THE door, model.jump); one card per
  //     item, the newest ANN_SHOWN (newestFirst: a same-ms tie by id) shown + «N more waiting» — a resync's burst is that one
  //     stack, never a storm; answered anywhere, or no longer inside the policy ⇒ gone; past its deadline ⇒ «expired», kept a
  //     while (a late card); else transient (ANN_MS, held while the pointer is on it);
  //  ③ the phone's nav button pulses once too (the tray button's pulse is the toast's own line).
  const ANN_MS = 20000, ANN_SHOWN = 3;
  let annStack = null, annTimer = 0;
  const annCards = new Map(); // item id → { el, key: {id, createdAt}, until, expiredAt }
  const annAnchor = () => [btn, mBtn].find((b) => b && b.getClientRects().length > 0) || null;
  const annWords = (it) => announceWords(it, { who: nameFor(it.sessionKey, [it]), what: wordsOf(it, { arrival: true }), now: Date.now(), t }); // B-99f7: a run ask says its card's headline
  let annAt = '', annPin = null, annBox = null; // r15: the card a POINTER rests on and its top (annHeld); r17: the box the last placement left (annFold)
  // r14: a card under the pointer stays where it was read — r15 (the r14 acceptance: a card that ARRIVED while the pointer rested
  // grew the held stack DOWNWARD: the read card slid away, the new one took its place under the pointer, the stack ran over the
  // For-you button and off the bottom): the HELD card keeps its rectangle (a card above it gone ⇒ the stack moves so it stays;
  // the card itself gone ⇒ the stack's top), new cards wait until the pointer leaves (annLayout), and the viewport clamp ALWAYS
  // runs. Held = a mouse or a pen resting on it (a finger's tap leaves a sticky :hover — never a hold)
  const annHeld = () => !!annAt && !!annPin && !!annStack.matches?.(':hover');
  // r16 (the r15 acceptance: the pointer on the second card, the top one gone — the card folded into «N more» unfolded BELOW the
  // read one and the held stack ran onto the For-you button and a maximized chat's strip, the clamp moving the read card): A
  // HELD STACK OBEYS THE FREE ONE'S RULE — the read card keeps its rectangle; a card of it that would stand on what the free
  // stack avoids (chromeAvoidRects: a composer, a strip, a title bar's buttons), on the For-you button or past the screen's
  // edge FOLDS into «N more» (the farthest from the read card first; the «N more» line itself last) until the pointer leaves —
  // annLayout unfolds nothing while held, so the clamp after it has nothing to move (it moves the read card only when that card
  // itself is past the edge: a window that shrank under it). → the stack's top
  // r17 (the r16 acceptance: a 3×3 tiled grid — the free rule found no room and stood at its own place over the composers; the
  // pointer resting on the middle card folded the other two AND the «N more» line, nothing else having changed): HELD ⊆ FREE —
  // a held stack folds only for what the free rule itself avoids in the same geometry, on ITS ladder: `lv` (annFree) is where
  // the free place stands — clear of everything (0: every rect avoided), over a title bar's buttons only (1: the soft give way),
  // over a composer or a strip because there was no room (2: only the For-you button and the screen's edge are avoided); a
  // fold that leaves the read card alone at 0 retries at 1 (the soft give way, as the free rule's do). THE STACK'S EXTENT
  // (`annBox`, the box the last placement left — r17, the r16 acceptance's MINOR: the read card's X pressed under the pointer
  // shrank the stack to «N more» instead of refilling the room it had): a held stack never grows past it — a folded card
  // comes back where it fits inside (the read card gone ⇒ the next one in its room), never below the bottom nor above the top.
  // r18 (the r17 acceptance's MINOR: the extent bounded every held placement — a card above the read one that grew by a line,
  // its «expired» clock, crossed the top and folded while the person read): THE EXTENT BOUNDS A REFILL ONLY — `fresh`, the
  // cards annLayout brought back this pass, and what stands beyond them from the read card; a card that grows moves the stack
  // (the read card kept) and folds only for what the free rule avoids or the screen's edge
  const annFold = (pin, left, top, w, vh, lv = 0, chrome = [], fresh = []) => {
    const a = annAnchor(), ar = a ? a.getBoundingClientRect() : null, tb = document.getElementById('toolbar'), tr = tb ? tb.getBoundingClientRect() : null;
    const btn = ar && ar.width ? [ar] : [], ext = annBox;
    const topV = tr && tr.height && tr.bottom < vh / 2 ? tr.bottom : 4, more = annStack.querySelector(':scope > .uta-more');
    const cards = [...annStack.querySelectorAll(':scope > .uta-card')], was = cards.map((e) => e.hidden), top0 = top;
    const pass = (avoid) => {
      let moreOff = false;
      for (let k = 0; k < 32; k++) {
        const sr = annStack.getBoundingClientRect(), dy = top - sr.top; // (measured where the stack stands now; it will stand dy lower)
        const kids = [...cards, more].filter((e) => e && !e.hidden), at = pin ? kids.indexOf(pin) : -1;
        const inExt = (j) => !!ext && (j > at ? kids.slice(at + 1, j + 1) : kids.slice(j, at)).some((e) => fresh.includes(e)); // (a refill, or pushed out by one)
        const bad = kids.map((e, j) => { const b = e.getBoundingClientRect(), t0 = b.top + dy, b0 = b.bottom + dy, x = inExt(j);
          return e !== pin && (t0 < (x ? Math.max(topV, ext.top - 0.5) : topV) || b0 > (x ? Math.min(vh - 4, ext.bottom + 0.5) : vh - 4) || avoid.some((r) => r.left < left + w && r.right > left && r.top < b0 && r.bottom > t0)); });
        const below = bad.some((x, j) => x && j > at), above = bad.some((x, j) => x && j < at);
        if (!below && !above) break;
        const rest = kids.filter((e) => e !== more && e !== pin);
        const fold = below ? (rest.filter((e) => kids.indexOf(e) > at).pop() || (more && !more.hidden && more !== pin ? more : null)) : rest.find((e) => kids.indexOf(e) < at) || null;
        if (!fold) break;
        fold.hidden = true;
        if (fold === more) moreOff = true;
        annMore(moreOff); // (a fold counted; the line that cannot stand gives its count to the read card's own row — annMore)
        top = pin ? annStack.getBoundingClientRect().top + (annPin.top - pin.getBoundingClientRect().top) : top; // (the read card's place kept)
      }
    };
    const hard = chrome.filter((x) => !x.soft);
    pass([...(lv < 1 ? chrome : lv < 2 ? hard : []), ...btn]);
    if (lv < 1 && hard.length < chrome.length && pin && cards.some((e, j) => !was[j] && e !== pin) && !cards.some((e) => e !== pin && !e.hidden)) {
      cards.forEach((e, j) => { e.hidden = was[j]; }); annMore(); top = top0; // (the free rule's middle rung: the soft give way)
      pass([...hard, ...btn]);
    }
    return top;
  };
  /** THE FREE RULE (r14; r17 — ONE function, the free placement's and the held stack's measure of it): its own place at the
   *  For-you button (above it, the taskbar at the bottom; below it, the phone's top bar), the clamp, then off the chrome it
   *  meets — r14 (the r13 acceptance's shot: the first card over Session 10's Send — the toasts above it stood clear of the
   *  composer, the stack did not): THE TOASTS' ONE RULE — never on a window's own controls a person SEES (utils
   *  chromeAvoidRects: a composer, an attention strip, a title bar's buttons — a covered window's are none): risen above what
   *  it meets (sunk below it, under a top bar's button); no room ⇒ its own place. → { left, top, chrome, lv } — `lv` what that
   *  place stands clear of: 0 everything, 1 all but a title bar's buttons (the soft gave way), 2 not a composer / a strip
   *  either (no room); `strip`: under a top bar's button, it stands over a strip a person opened. `seen`: the chrome an earlier
   *  ask of the same column read */
  const annFree = (w, h, vw, vh, seen = null) => {
    const a = annAnchor(), r = a ? a.getBoundingClientRect() : null, up = !!r && r.top > vh / 2; // the taskbar at the bottom: above it; the phone's top bar: below it
    let left = r ? r.right - w : (vw - w) / 2, top = r ? (up ? r.top - h - 6 : r.bottom + 6) : 8;
    top = Math.max(4, Math.min(vh - h - 4, top)); left = Math.max(4, Math.min(vw - w - 4, left));
    const tb = document.getElementById('toolbar'), tr = tb ? tb.getBoundingClientRect() : null;
    const chrome = seen || chromeAvoidRects(left, left + w, (e) => annStack.contains(e) || !!e.closest?.('#global-toasts'));
    const spot = toastDeskSpot({ rect: { left, right: left + w, top, bottom: top + h, height: h }, avoid: chrome, down: !up,
      topY: tr && tr.height && tr.bottom < vh / 2 ? tr.bottom : 4, bottomY: vh - 4, vh, scale: 1 });
    if (spot) top = spot.top != null ? spot.top : vh - spot.bottom - h;
    const meets = (list) => list.some((x) => x.left < left + w && x.right > left && x.top < top + h && x.bottom > top);
    return { left, top, chrome, lv: !meets(chrome) ? 0 : !meets(chrome.filter((x) => !x.soft)) ? 1 : 2, strip: !!r && !up && meets(chrome.filter((x) => x.openStrip)) };
  };
  /** row B-5525: A STRIP A PERSON OPENED KEEPS ITS HEAD. On a phone the stack hangs under the top bar, and on a short one two or three
   *  cards that came while a strip stood open reached over its head and its question, the presses that shut it. While the free place stands
   *  over an open strip, a card more folds into «N more waiting»: the oldest shown first, the newest as long as it has the room. Asked
   *  anew at every placement, so they come back with the room (the strip shut, a card gone); one that comes back, or the line they push
   *  down, may stand under the finger that shut the strip: its press answers nothing for ARM_MS (`_backAt`, annSettled). → the free place
   *  of what still shows */
  let annTucked = []; // the cards the last placement folded for an open strip
  const annTuck = (w, h, vw, vh) => {
    const cards = () => [...annStack.querySelectorAll(':scope > .uta-card')], high = () => annStack.getBoundingClientRect().height, was = annTucked;
    if (was.length) { cards().forEach((e, k) => { e.hidden = k >= ANN_SHOWN; }); annMore(false, false); h = high(); }
    annTucked = [];
    let at = annFree(w, h, vw, vh);
    while (at.strip) {
      const last = cards().filter((e) => !e.hidden).pop();
      if (!last) break; // (the line alone: as small as the stack gets)
      last.hidden = true; annTucked.push(last); annMore(false, false);
      at = annFree(w, high(), vw, vh, at.chrome);
    }
    if (was.length || annTucked.length) annMore(); // (the count said once, when it is known: the stack is a live region, a reader hears each change)
    const back = was.filter((e) => !e.hidden);
    if (back.length) for (const e of [...back, annStack.querySelector(':scope > .uta-more')]) e._backAt = performance.now();
    return at;
  };
  const annPlace = (fresh = []) => {
    if (!annStack || !annStack.isConnected) return;
    const Z = uiScale(), vw = window.innerWidth, vh = window.innerHeight, pr = annStack.getBoundingClientRect();
    let left, top;
    if (annHeld()) {
      const el = annPin.el.parentNode === annStack && !annPin.el.hidden ? annPin.el : null;
      left = pr.left; top = pr.top + (el ? annPin.top - el.getBoundingClientRect().top : 0);
      const f = annFree(pr.width, pr.height, vw, vh); // (r17: what the free rule would do in this geometry — the held stack's ladder)
      top = annFold(el, left, top, pr.width, vh, f.lv, Math.abs(f.left - left) < 1 ? f.chrome : chromeAvoidRects(left, left + pr.width, (e) => annStack.contains(e) || !!e.closest?.('#global-toasts')), fresh);
    } else {
      ({ left, top } = annTuck(pr.width, pr.height, vw, vh));
    }
    const ph = annStack.getBoundingClientRect().height; // (r16: a held stack folded since `pr` — its own height now)
    top = Math.max(4, Math.min(vh - ph - 4, top)); left = Math.max(4, Math.min(vw - pr.width - 4, left)); // THE CLAMP: nothing off the screen, held or not
    annStack.style.top = (top / Z) + 'px';
    annStack.style.left = (left / Z) + 'px';
    annBox = { top, bottom: top + ph }; // (r17: the extent a held stack keeps)
    const at = `${Math.round(top)},${Math.round(left)}`;
    if (at !== annAt) { const moved = !!annAt; annAt = at; if (moved) placeToastsSoon(); }
    if (annPin && annPin.el.parentNode === annStack) annPin.top = annPin.el.getBoundingClientRect().top; // (where the clamp left it)
    annAside();
  };
  /** r13 (the .365 runner: test-pair-dialog-ui's 生成新命令 — a FORM in its window, under a stack that stands above windows):
   *  THE OWNER'S OWN ACT stands where the stack would — a dialog or a form (DIALOG_ROOTS: a decision's overlay, a form in its
   *  window), a menu, a popover, the tray, the phone's For-you page (r14: `#phone-home` — a card arriving while it shows) —
   *  so the stack steps aside: hidden with its cards kept, back once that closes (the placement and the 1 s tick ask again; a
   *  window on another desktop is visibility:hidden — not the person's act). r14 (the r13 acceptance, MINOR D): what the
   *  person SEES there, never a rectangle alone — a form window BEHIND the window in front (a system-opened form opens behind
   *  the focused one) is no act: a point of the overlap (its corners and middle) must be clear of every box in FRONT of it (utils
   *  frontRects — the windows stacked above its window, the open floats; the stack's own and a toast passed over) — read from
   *  geometry, NEVER a hit test (lane window-close-stall: five a candidate at 10.8 ms each on the owner's page); and the open
   *  itself asks (annWatch), never the next tick. */
  const ANN_ASIDE = `${DIALOG_ROOTS}, [data-popover], .context-menu, .taskbar-context-menu, #user-todos-popup, #phone-home`;
  const annSees = (el, l, tp, rt, bt) => seenAt(l, tp, rt, bt, frontRects(el, (e) => annStack.contains(e) || !!e.closest?.('#global-toasts')), false); // (a toast above both is no act either)
  const annAside = () => {
    if (!annStack || !annStack.isConnected) return;
    const sr = annStack.getBoundingClientRect();
    const over = [...document.querySelectorAll(ANN_ASIDE)].some((el) => {
      if (annStack.contains(el) || !el.getClientRects().length || (typeof el.checkVisibility === 'function' && !el.checkVisibility({ visibilityProperty: true }))) return false;
      const r = el.getBoundingClientRect();
      const l = Math.max(r.left, sr.left), rt = Math.min(r.right, sr.right), tp = Math.max(r.top, sr.top), bt = Math.min(r.bottom, sr.bottom);
      return r.width > 0 && r.height > 0 && l < rt && tp < bt && annSees(el, l, tp, rt, bt);
    });
    if (annStack.style.visibility !== (over ? 'hidden' : '')) annStack.style.visibility = over ? 'hidden' : '';
  };
  /** r14 (MINOR D (2)): a dialog / a form announces its open (utils announceModal) and a menu / a popover / the desktop picker
   *  is a <body> child — the stack asks AT the open (and once the frame after, laid out), never a second later over it.
   *  r19 (.367 — test-automation-keys-chrome ⑫ red on the train tip, ④'s class: the open's own ask measured a form window
   *  before the form host had sized and placed it, and what came after — the window sized to its filled body, its picker list
   *  opened, a form window moved or RAISED under the stack — asked nothing until the 1 s tick, so a press inside that second
   *  landed on an announce card): THE WINDOW LAYER ASKS TOO — `#workspace`'s windows coming and going, and each window's own
   *  box and stacking (its style / class: placed, sized, raised, shown) ask the stack at that moment, the frame after once */
  let annMO = null, annLayerMO = null, annRaf = 0;
  const annSoon = () => { if (!annStack) return; annAside(); if (!annRaf) annRaf = requestAnimationFrame(() => { annRaf = 0; annAside(); }); };
  const ANN_WIN = { attributes: true, attributeFilter: ['style', 'class', 'hidden'] };
  const annWatch = (on) => {
    if (on && !annMO && typeof MutationObserver === 'function') {
      annMO = new MutationObserver(annSoon); annMO.observe(document.body, { childList: true });
      const layer = document.getElementById?.('workspace');
      if (layer) {
        annLayerMO = new MutationObserver((recs) => { for (const r of recs) for (const n of r.addedNodes || []) if (n.nodeType === 1 && n.parentNode === layer) annLayerMO.observe(n, ANN_WIN); annSoon(); });
        annLayerMO.observe(layer, { childList: true });
        for (const w of layer.children) annLayerMO.observe(w, ANN_WIN);
      }
    } else if (!on && annMO) { annMO.disconnect(); annMO = null; annLayerMO?.disconnect(); annLayerMO = null; }
  };
  document.addEventListener(MODAL_OPEN_EVENT, annSoon);
  const annDrop = (id) => { const c = annCards.get(id); if (c) c.el.remove(); annCards.delete(id); };
  /** r13 (the .365 runner, 2026-10-30: the stack stood OVER the tray it points to — its 允许 / 一直 pressed the card instead —
   *  and over a dialog's button, the pairing sheet's 生成新命令): THE OWNER OPENED FOR YOU — the tray or the phone's page
   *  draws every item the stack stood for, so its cards go (a window's flash stays: SEEN is the window's own). Called from
   *  the popup's open and the page's show (event time — the stack's names are bound by then). */
  const annYield = () => { if (!annCards.size) return; annCards.clear(); annLayout(); };
  /** …and THE OWNER OPENED A CONVERSATION'S STRIP (row B-60d4: on a phone three cards stood over that strip's head for an ask's whole
   *  clock): the cards of the items it holds go, by id. Nothing else changes: the items stay in For you and in the badge, another conversation's card
   *  stands, one that arrives later comes. → how many went */
  const annLetGo = (ids) => { const own = ids.filter((id) => annCards.has(id)); own.forEach(annDrop); if (own.length) annLayout(); return own.length; };
  const annLayout = () => {
    if (annStack && !annStack.isConnected) { annCards.clear(); annStack = null; } // Esc closed the stack: every card with it
    if (!annCards.size) { annStack?.remove(); annStack = null; annAt = ''; annPin = null; annBox = null; clearInterval(annTimer); annTimer = 0; annWatch(false); return; }
    const held = annHeld(); // r15: a card that arrives while a pointer rests on the stack waits off it until the pointer leaves
    const order = [...annCards.values()].filter((c) => !held || c.el.parentNode === annStack).sort((x, y) => newestFirst(x.key, y.key)); // the newest FILING first, a same-ms tie by id (r11 — a burst arrives in one snapshot)
    const more = annStack.querySelector(':scope > .uta-more'), line = held && annPin.el === more, fresh = [];
    // r17: a held stack refills, then annFold folds what would leave its extent (r16's: never below the read card). r18 (the r17
    // acceptance's MAJOR: the pointer resting on «N more waiting — open For you», a card above it answered elsewhere — the
    // refill brought the folded card back, the count fell to 0, the line went from under the pointer and the free placement
    // then put C0 there: the press meant for For you opened C0): THE PINNED LINE KEEPS ITS RECTANGLE — while it is read the
    // folded cards stay folded (its count stands); the refill waits until the pointer leaves
    order.forEach((c, k) => { const was = c.el.hidden; c.el.hidden = k >= ANN_SHOWN || (line && was); if (held && was && !c.el.hidden) fresh.push(c.el); });
    const kids = [...annStack.querySelectorAll(':scope > .uta-card')]; // moved only when the order changed (a card under the pointer stays put)
    for (const c of order) if (c.el.parentNode !== annStack) c.until = Math.max(c.until, Date.now() + ANN_MS); // (a card that waited: its time from when it shows)
    if (kids.length !== order.length || kids.some((e, k) => e !== order[k].el)) for (const c of order) annStack.insertBefore(c.el, more);
    annMore(false, held || !annTucked.length); // (row B-5525: over an open strip annTuck says the count)
    annPlace(fresh);
  };
  /** THE «N more waiting» LINE: the cards the stack folds (r16: what a held stack folded too). r17 (the r16 acceptance's break
   *  probe: the pointer on a maximized chat's last card, the strip grown — the line folded first and the folded card went
   *  UNCOUNTED): THE COUNT IS ALWAYS SAID — `off` = the line cannot stand (a held stack folded it) ⇒ the READ card's own head
   *  row carries it (.uta-more-in, beside who asks — the card's rectangle unchanged) */
  // B-be8f (the r18 acceptance, needs-card-tail r19: the pointer resting on the line, the FOLDED card itself gone — its 20 s up,
  // answered elsewhere, out of the policy — the count fell to 0 and the line hid from under the pointer; the stack ended above
  // it, Chrome's next hover pass left the stack and the free placement put the oldest card there: a press opened it): A HELD
  // LINE NEVER HIDES — with nothing folded it reads «Open For you» (its press does just that) in the rectangle it was read in
  // (its size kept: `_zero`), until the pointer leaves
  const annMore = (off = false, say = true) => {
    const more = annStack.querySelector(':scope > .uta-more'), cards = [...annStack.querySelectorAll(':scope > .uta-card')], n = cards.filter((e) => e.hidden).length;
    const zero = !off && n <= 0 && !more.hidden && annHeld() && annPin.el === more;
    if (zero && !more._zero) { const r = more.getBoundingClientRect(), Z = uiScale(); more._zero = true; more.style.minWidth = (r.width / Z) + 'px'; more.style.minHeight = (r.height / Z) + 'px'; }
    else if (!zero && more._zero) { more._zero = false; more.style.minWidth = ''; more.style.minHeight = ''; }
    if (zero) { const w = t('Open For you'); if (more.textContent !== w) more.textContent = w; }
    more.hidden = !zero && (n <= 0 || off);
    if (n > 0 && say) { const w = t('{n} more waiting — open For you', { n }); if (more.textContent !== w) more.textContent = w; }
    const on = off && n > 0 && annPin && annPin.el.parentNode === annStack ? annPin.el : null;
    for (const e of cards) {
      const c = e.querySelector?.('.uta-more-in');
      if (!c) continue;
      if (c.hidden !== (e !== on)) c.hidden = e !== on;
      if (e === on) { const w = t('{n} more waiting', { n }); if (c.textContent !== w) c.textContent = w; }
    }
  };
  const annPaint = (c, it) => {
    const w = annWords(it);
    for (const [cls, text] of [['uta-who', w.who], ['uta-what', w.what], ['uta-clock', w.clock]]) { const e = c.el.querySelector('.' + cls); if (e.textContent !== text) e.textContent = text; }
    c.el.querySelector('.uta-clock').hidden = !w.clock;
    c.el.classList.toggle('uta-expired', w.expired);
    if (w.expired && !c.expiredAt) { c.expiredAt = Date.now(); c.until = Math.max(c.until, c.expiredAt + ANN_MS); } // a late card stays a while
  };
  /** THE POLICY, asked again (r11): an item still open whose band the toast rule no longer raises (a band switched off since, a
   *  record re-filed lower) is announced no more — its card goes, its window's flash with it. */
  const annInPolicy = (it, now) => toastWorthy(attentionRow(it, now), attnPolicy());
  /** Every snapshot and every second while a card stands: answered elsewhere ⇒ gone; re-worded from the CURRENT record (a
   *  clear's sentence, the clock); its time up ⇒ gone; and the flashing windows whose items were all answered stop. */
  const annRefresh = () => {
    const now = Date.now();
    for (const [id, c] of [...annCards]) {
      const it = byId(id);
      const late = it && it.status !== 'open' && (it.resolvedBy === 'expired' || it.resolvedBy === 'ask-expired');
      if (!it || (it.status !== 'open' && !late) || (it.status === 'open' && !annInPolicy(it, now))) { annDrop(id); continue; }
      annPaint(c, it);
      if (now > c.until && !c.el.matches(':hover') && c.el.parentNode === annStack) annDrop(id); // (r15: a card waiting off a held stack has not shown yet)
    }
    for (const w of app.wm?.windows?.values?.() || []) {
      if (!w._annIds) continue;
      for (const id of [...w._annIds]) if (!todos.open.some((i) => i.id === id && annInPolicy(i, now))) w._annIds.delete(id);
      if (!w._annIds.size) annSeen(w, { answered: true });
    }
    annLayout();
  };
  /** The window SEEN (the blink's own clear: every reason acknowledged) or every item it flashed for answered (`answered`: the
   *  reason 'ask' goes — the blink with it only when no other reason stands: a turn's «finished» stays, r11). */
  const annSeen = (w, { answered = false } = {}) => {
    const why = w._waitWhy;
    if (!answered) why?.clear();
    else {
      why?.delete('ask');
      if (!why?.size && w.element.classList.contains('window-waiting')) { w.element.classList.remove('window-waiting'); w._notifyChanged?.(); }
    }
    w.element.classList.remove('window-announce');
    w._annMO?.disconnect(); w._annMO = null; w._annIds = null;
  };
  const annFlash = (it) => {
    for (const w of app.wm?.windows?.values?.() || []) {
      const keys = keysForWin(w.id);
      if (!keys || !(keys.includes(it.sessionKey) || (it.about && keys.includes(it.about)))) continue;
      if ((w.element.classList.contains('window-active') || app.wm.inFront?.(w)) && document.hasFocus() && !document.hidden) continue; // in front of the owner: seen (a tab on show, and whoever sits in a team's window: the frame around them is the active element)
      if (!w._annIds) {
        w._annIds = new Set();
        const why = w._waitWhy || (w._waitWhy = new Set()); // THE BLINK'S REASONS (r11; chat-view's turn_complete and terminal.js _setWaiting add 'turn')
        if (!w.element.classList.contains('window-waiting')) why.clear(); // a reason outlives no blink (a tab switch cleared it)
        else if (!why.size) why.add('other'); // a blink standing with no reason told (another writer's) — never ended by an answer
        // SEEN = the waiting blink's own clear (the window touched or focused, a tab activated) — read off the element itself
        w._annMO = new MutationObserver(() => { if (!w.element.classList.contains('window-waiting')) annSeen(w); });
        w._annMO.observe(w.element, { attributes: true, attributeFilter: ['class'] });
      }
      w._annIds.add(it.id);
      w._waitWhy.add('ask');
      w.element.classList.add('window-waiting', 'window-announce');
      w._notifyChanged?.(); // the taskbar button, a tab group's tab, a hidden desktop's tab
    }
  };
  /** row B-5525: may a press of `el` (a card, the line) answer? Not for ARM_MS after annTuck brought it under a finger (the press arm) */
  const annSettled = (el) => el._backAt == null || pressVerdict({ since: el._backAt, now: performance.now() }).ok || (showToast(t('That button moved under the pointer just now — read it, then press it again')), false);
  const annCard = (it) => {
    if (annCards.has(it.id)) return; // one card per item
    if (!annStack || !annStack.isConnected) {
      // r11: a transient, non-blocking card — no [data-popover] (Esc, the phone's back press, the autohide taskbar are the real
      // popover's / window's), no outside-press closer; fixed where annPlace puts it (public/style.css .ut-announce)
      annStack = mk('div', 'ut-announce');
      document.body.append(annStack);
      annWatch(true);
      annStack.setAttribute('role', 'status'); annStack.setAttribute('aria-live', 'polite'); annStack.setAttribute('aria-label', t('Waiting for you'));
      const more = mk('button', 'uta-more'); more.type = 'button'; more.hidden = true;
      more.onclick = () => { if (!annSettled(more)) return; const a2 = annAnchor(); annCards.clear(); annLayout(); if (a2 && popup.classList.contains('hidden')) togglePopup(a2); };
      annStack.append(more);
      // r15: the hold's pointer — a mouse or a pen resting on a card pins it (annPlace keeps it there); leaving lets the cards
      // that waited in (annLayout); a finger holds nothing
      annStack.addEventListener('pointerover', (e) => { const el = e.pointerType === 'touch' ? null : e.target.closest?.('.uta-card, .uta-more'); annPin = el && annStack?.contains(el) ? { el, top: el.getBoundingClientRect().top } : null; });
      annStack.addEventListener('pointerleave', () => { annPin = null; setTimeout(() => { if (annStack) annLayout(); }, 0); });
    }
    const el = mk('div', 'uta-card'); el.dataset.id = it.id;
    const go = mk('button', 'uta-go'); go.type = 'button'; go.title = t('Open it');
    const icon = mk('span', 'uta-icon'); icon.innerHTML = UI_ICONS.inbox; icon.setAttribute('aria-hidden', 'true');
    const txt = mk('span', 'uta-text');
    const head = mk('span', 'uta-head'), cnt = mk('span', 'uta-more-in'); cnt.hidden = true; // r17: the count the «N more» line could not stand to say (annMore)
    head.append(mk('span', 'uta-who'), cnt);
    txt.append(head, mk('span', 'uta-what'), mk('span', 'uta-clock'));
    go.append(icon, txt);
    const x = mk('button', 'uta-x'); x.type = 'button'; x.innerHTML = UI_ICONS.close; x.title = t('Dismiss'); x.setAttribute('aria-label', t('Dismiss'));
    el.append(go, x);
    // the press keeps the item's ID, never the item (the arrival toast's rule): it opens the LIVE record through THE door
    const id = it.id;
    go.onclick = () => { if (!annSettled(el)) return; const live = byId(id); annDrop(id); annLayout(); if (live) jump(live.sessionKey, live); };
    x.onclick = () => { if (!annSettled(el)) return; annDrop(id); annLayout(); };
    const c = { el, key: { id, createdAt: Number(it.createdAt) || Date.now() }, at: Date.now(), until: Date.now() + ANN_MS, expiredAt: 0 };
    if (Number(it.expiresAt) > c.at) c.until = Math.max(c.until, Number(it.expiresAt) + ANN_MS);
    annCards.set(id, c);
    annPaint(c, it);
    annLayout();
    if (!annTimer) annTimer = setInterval(annRefresh, 1000);
  };
  const announce = (it) => {
    annFlash(it); annCard(it);
    if (mBtn) { mBtn.classList.remove('ut-blink'); void mBtn.offsetWidth; mBtn.classList.add('ut-blink'); } // ③ the phone's nav button (the tray button: the toast's line)
  };
  const apply = (next) => {
    const prevKnown = knownIds;
    todos = next || { open: [], resolved: [] };
    // Toast genuinely NEW items — click one to jump. Known ids include the
    // resolved tail, so a user reopening an item doesn't get toasted for their
    // own action. The knownIds closure survives reconnects, so a resync after
    // an offline gap toasts exactly the items that arrived meanwhile (the
    // toast stack self-caps at 4).
    if (prevKnown) {
      const now = Date.now();
      for (const i of todos.open) {
        if (prevKnown.has(i.id)) continue;
        // lane foryou-folds (design q-044 §2): only an arrival in band 1 or 2 (urgent, someone waiting) raises a toast and
        // blinks the button — every other one moves a number (39 toasts a day ⇒ about 3)
        if (!toastWorthy(attentionRow(i, now), attnPolicy())) continue; // (the panel's own `rowOf` is a DOM helper — the attention row is imported under its own name; a band switched off never toasts)
        if (!isLoud(i) && app.mutes?.arrives(i.sessionKey, i.about)) { annFlash(i); continue; }   // 主开发 r19459: from a muted conversation, group or desktop: its place here and its window's still point, no pop-up and no blink. Round 1034: an alarm that could not be heard comes all the same, its sender reads that the user sees it
        // lane S3: the toast says WHERE the tray is ("Added to For you (bottom
        // right)") — measured off this device's own button, once per item
        const where = trayWhere(trayRect(), window.innerWidth, window.innerHeight);
        const head = where ? t('Added to For you ({where})', { where: t(where) }) : t('Added to For you');
        // the history keeps the HEAD + the item's id — never its words (lane-redact verify r4) NOR its label: a Background
        // Work ask's label (`sessionName`, what nameFor() falls back to) IS the job's name (verify r5, reproduced in chrome);
        // the label and the words are looked up live wherever the entry is shown
        const el = showToast(`${head} · ${labelled(nameFor(i.sessionKey, [i]), wordsOf(i, { arrival: true }))}`, { history: { m: head, ref: { kind: 'todo', id: i.id } } });
        if (el) { el.dataset.todoId = i.id; el.dataset.todoHead = head; }
        // the click keeps the item's ID and key, never the item (lane-redact verify r5, a heap snapshot: the toast's handler
        // kept the original record — its words — reachable for the toast's life after a clear); it jumps with the LIVE record
        if (el) { const id = i.id, key = i.sessionKey; el.style.cursor = 'pointer'; el.onclick = () => jump(key, byId(id)); }
        if (el) el.querySelector('.global-toast-body').classList.add('global-toast-tap');   // B-a42d: the ONE toast a body tap opens — its words, never the whole toast
        btn.classList.remove('ut-blink'); void btn.offsetWidth; btn.classList.add('ut-blink');
        announce(i); // lane needs-card-tail r11: THE TOAST, GROWN — the flash + the card by the tray (above); the same gate, nothing else
      }
    }
    knownIds = new Set([...todos.open, ...todos.resolved].map((i) => i.id));
    forgetReachPicks(todos.open); // r11: a reach pick lives while its item is open
    // A TOAST ON SCREEN IS A SURFACE TOO (lane-redact verify r5): an arrival toast keyed on its item is re-worded from the
    // CURRENT record on every snapshot — a cleared item's toast reads the sentence for the rest of its life (≤ 60 s)
    for (const el of document.querySelectorAll('#global-toasts > .global-toast[data-todo-id]')) {
      const it = byId(el.dataset.todoId);
      const b = el.querySelector('.global-toast-body');
      if (!it || !b || typeof el.dataset.todoHead !== 'string') continue;
      const want = `${el.dataset.todoHead} · ${labelled(nameFor(it.sessionKey, [it]), wordsOf(it, { arrival: true }))}`;
      if (b.textContent !== want) b.textContent = want;
    }
    renderBtn(); renderPanel(); renderMini(); scheduleBadges(); renderHome();
    annRefresh(); // the announce's cards and flashes follow the store (answered anywhere ⇒ gone; expired ⇒ said)
    sweepBoxes(); // B-51dd hosted cure: a reply box this snapshot's renders took off the page leaves the picture registry now
  };

  // THE MODEL'S THREE BROADCASTS (§9 — the subscriptions, the reconnect resync and
  // the first fetch live in src/lib/user-todos-actions.js; this surface paints):
  // every snapshot ⇒ apply; the live facts (D1.7: the session list's own
  // broadcast) ⇒ the running dot and the reply controls patched in place, rows
  // never re-rendered for it (lane foryou-folds: the board chips left with the group heads — a blocked board now PLACES
  // the row, in band 2)
  model.on('todos', (next) => apply(next));
  model.on('live', () => { patchLive(); scheduleBadges(); });
  // lane attention-predicate-shared (decision 4): A SWITCH OR THE CAP CHANGED (here or on another client — the settings
  // broadcast) ⇒ the badge, the title-bar badges and an open popup re-render at once; the open popup's slots are rebuilt
  // (a switch moves rows between bands — the slot law holds only while the policy does)
  const onPolicy = () => { bands = null; renderBtn(); scheduleBadges(); if (!popup.classList.contains('hidden')) renderPanel(); };
  for (const b of BANDS) app.settings?.on?.(bandKey(b.code), onPolicy);
  app.settings?.on?.(CAP_KEY, onPolicy);
  if (model.loaded) apply(model.todos); // a model built before this surface (the window opened first) already holds a snapshot
  // A toast fired while the history page is open → live-refresh it
  // (and on the inbox page the Notifications tab's unread count ticks up in place)
  window.addEventListener('vs-toast', () => { if (popup.classList.contains('hidden')) return; if (tab === 'history') renderPanel(); else patchTabs(); });
  renderBtn();
}
