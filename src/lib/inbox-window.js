// THE For-you WINDOW (docs/design-user-inbox-reply.md §9, 2026-09-27).
//
// The owner: "有时候agent给我发好几条很长的消息，在这么小的面板很难review，给我做一个对长文本更友好
// 的"展开详情"面板吧，可以打开一个独立窗口来查看和处理这个inbox里的消息。" — the popup (and the
// title-bar mini inbox) cut a long item after a few lines behind a "▸ detail" expander in a
// ~400 px panel. This window is a MAIL CLIENT over the same inbox:
//   LEFT  the list — the SAME entries the popup shows (the PURE user-todos-layout.js order:
//         sortGroups → openLayout on open, nextLayout on every broadcast — a row resolved
//         here keeps its slot, dimmed, until the next open), two tabs (Actions | Notices)
//         with the popup's counts, a scope (All sessions | the session you are reading) and
//         a text filter (PURE scopeRows); rows keyed and patched in place (reconcileKeyed)
//   RIGHT the item at FULL WIDTH — its title and detail in THE tray's renderer (lane foryou-honest P1-2: plain
//         text + the For-you links, every byte escaped — never markdown: it made `__tests__/` a bold «tests/»
//         on the answer surface), its option chips (explicit, else the detail's parsed — PURE
//         src/ask-options.js), a multi-line reply box, and the action row (Reply · Mark done ·
//         Dismiss · Reopen · Copy · the producer's action) — every verb THE model's
//         (src/lib/user-todos-actions.js), the same routes the popup calls
// After THIS client resolves the selected item the selection moves to the next open one
// (PURE nextSelection, the mail-client rule); keyboard ↑/↓ j/k · Enter · Esc ·
// Ctrl/Cmd+Enter; below NARROW_PX (PURE paneMode) one pane at a time with a ‹ back.
// A registered window type (`inbox`, singleton), so layout restore, cross-client sync,
// desktops, tab groups and the taskbar work for free; `app.openInbox({itemId, sessionKey})`
// is THE door (the popup's ⤢, a row's ⤢, the mini inbox's ⤢, ⚙ Communication ▸ For you…).
import { whoseWords } from './who-asks-view.js';   // row B-5418: an item whose first line has the name says below it whose that one is
import { buttonsOf } from '../foryou-actions.js';   // lane queued-is-not-woke: a row's declared buttons
import { t, tc, resolveLang } from './i18n.js';
import { cardWords } from './app-card-model.js'; // design 009: THE words of an app install's one card
import { copyText, showContextMenu, showToast, markTyped } from './utils.js';
import { UI_ICONS } from './icons.js';
import { pressVerdict } from './press-arm.js'; // verify-r6 V1: an Allow counts only once its pane has been shown ARM_MS
import { registerWindowType, svgIcon16 } from './window-types.js';
import { registerMenuItem } from './contributions.js';
import { REACH_CHOICES, reachWord, reachTitle, askedGroupsText } from './automation-reach.js'; // lane key-instance-scope: an automation card's reach choices in the pane
import { inboxModel, actionWords, mountProposalRows, proposalPressOf, heldWords } from './user-todos-actions.js'; // THE store + the verbs (one implementation with the popup)
import { sortGroups, openLayout, nextLayout, entriesFor, splitNotices, isNotice, noticeGroups, noticeReadAll, tabCounts, originOf, ORIGIN_LABELS } from './user-todos-layout.js'; // PURE: the popup's order, notices, counts; «Mark all read»'s ids
import { movedLine, controlKey, paintWorking, boxInUse } from './user-todos-row.js'; // r10866: a press refused because its item moved — the row's one line; r10911: a press in flight
import { reconcileKeyed, agoText, expiresText, statusWords, resolvedByText, endCodeOf, appCardHtml, askChipEls, linkifyInto, plainOf, grantAskOf, proposalCardOf, proposalCardEls, optionWords, wordsHtml, runFactsHtml, apiMoreHtml, armDeadlines, hubNow, hubClock, settingCardOf, settingCardEls, patchSettingVolatile } from './user-todos-row.js'; // THE keyed reconciler + the row words (r7: the run card's facts, its deadline's ticker)
import { apiTechInItem } from './channel-api-card-view.js'; // row B-46db: a raw-API item's fold draws the call's own card when it is opened
import { TABS, nextSelection, holdSelection, paneMode, viewAsMeasured, scopeRows, rowPreview, itemView, readOnSight, NOTICE_READ_MS } from './inbox-window-layout.js'; // PURE: the window's rules (test-inbox-window-model)
import { whyYours } from './team-words.js';
import { wordsOf as teamWordsOf } from '../team-answer.js'; // PURE (CJS, row B-5418): one of a team asks — whom its lasting answer gives the right to
import { closersOf, doorOf, hideSaysOf, isDecisionRow, runCardOf, deadlineOf, factsDroppedWords, CHECK_AGAIN_TYPES, ROW_OF as FY_ROW, isParkedAsk, verbsOf, savingWords } from '../foryou-actions.js';
import { needLine } from './need-line.js'; // lane ui-needs-a-button: a sentence that says something is needed carries its door on its line // PURE (lane wake-approve-card r2): a decision row's two verbs, no generic closer; r3: a pointer's one closer, Hide
import { fyLinkMenu } from './internal-link-door.js'; // lane login-request-card piece 1: a link of the scheme in an item's words — «Go» · «Copy link»
import { attachDictation, voiceField } from './voice-input.js'; // lane voice-everywhere: the microphone on every message box
import { fieldWhole } from '../inbox-origin.js'; // B-76dc: the tray row's answer to «is this field the agent's own whole words» (a line-end «…» link kept)
import { replyPictures, backendOfKey } from './reply-pictures.js'; // B-51dd: a reply takes a picture (button · paste · drop) through THE picture door
import { showSecretPasteDialog } from './vault-paste-box.js'; // lane vault-paste-request: a paste request's box, as a dialog over this window

// The taskbar For-you button's own glyph (UI_ICONS.inbox's paths), in the registry's 16px chrome.
const ICON = svgIcon16('<path d="M2 9.5h3l1 1.8h4l1-1.8h3"/><path d="M3.5 3.5h9l1.5 6v3.5a1 1 0 01-1 1H3a1 1 0 01-1-1V9.5z"/>');

// THE WORDS OF AN ITEM — ONE RENDERER WITH THE TRAY (lane foryou-honest, the stress evaluation's P1-2, 2026-10-25): an
// item's title / detail are written by an agent (or a peer) and sync to EVERY client. This pane rendered them as MARKDOWN
// and the tray as plain text: `test/ 还是 __tests__/？` reached the pane as «test/ 还是 <strong>tests</strong>/？» — the
// two options the person answered between were not the agent's. Now both draw user-todos-row.js wordsHtml — the words
// EXACTLY as written (pre-wrap keeps the line breaks), every segment escaped, a link a span around its own words.
// B-76dc: `whole` = the field is the agent's own stored words (PURE inbox-origin fieldWhole — the tray row's answer): a «…» the
// writer put at a line's end keeps its link, as in the tray
function wordsInto(el, src, whole = false, plain = false) {
  if (plain) { el.textContent = String(src || ''); return; }   // B-1bdf (r7117): a row that declares plainWords — never a pressable path
  el.innerHTML = wordsHtml(src, { whole });
}

const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const TAB_SEG = { urgent: 'ut-seg-urgent', high: 'ut-seg-high', normal: 'ut-seg-norm', low: 'ut-seg-norm', quiet: 'ut-seg-quiet' };
const tabWord = (tab) => (tab === 'notices' ? t('Notices') : tc('inbox', 'Actions'));

/**
 * Open (or reveal) THE For-you window. `itemId` = select that item (its tab
 * follows it), `sessionKey` = scope the list to that session, `scope: 'all'` = every
 * session (the tray head's ⤢ — an open window another device scoped is widened). A replay
 * (`syncId`, another client's layout) builds the window from its spec and
 * never re-points an open one.
 */
/** lane ui-needs-a-button (for-you-2; reader follow-up #4 — its own function, so a suite draws it): the pane's WHY line. A PARKED ASK's
 *  note carries its door — «Open the conversation and answer» (model.jump, the ONE «go there»), never «click the item» in words; the
 *  line is redrawn only when its words or its door change (a repaint never rebuilds the button under the pointer). */
export function paintWhy(el, whyTxt, v, it, model) {
  const parked = !v.reply.show && v.reply.code === 'card_item';
  const whySig = whyTxt + (parked ? '\u0000door' : '');
  if (el.dataset.need === whySig) return;
  el.dataset.need = whySig;
  if (parked) el.replaceChildren(needLine({ words: whyTxt, doors: [{ label: t('Open the conversation and answer'), kind: 'primary', door: 'jump', run: () => model.jump(it.sessionKey, it) }] }));
  else el.textContent = whyTxt;
}
export function openInboxWindow(app, { itemId = null, sessionKey = null, scope: wantScope = null, syncId } = {}) {
  for (const [id, w] of app.wm.windows || []) {
    if (w && w.type === 'inbox') {
      app.wm.revealWindow(id, { replay: !!syncId });
      if (!syncId && w._inbox) w._inbox.show({ itemId, sessionKey, scope: wantScope });
      return w;
    }
  }
  app._hideWelcome?.();
  const spec = { action: 'openInbox' };
  if (itemId) spec.itemId = String(itemId);
  if (sessionKey) spec.sessionKey = String(sessionKey);
  const winInfo = app.wm.createWindow({ title: t('For you'), type: 'inbox', syncId, openSpec: spec, width: 920, height: 640 });
  const signal = winInfo._listenerCtl?.signal;
  const model = inboxModel(app);

  // ── the skeleton (built once) ──
  const root = mk('div', 'iw');
  root.dataset.view = 'list';
  const bar = mk('div', 'iw-bar');
  const tabs = mk('div', 'iw-tabs');
  tabs.setAttribute('role', 'tablist');
  for (const tab of TABS) {
    const b = mk('button', 'iw-tab');
    b.type = 'button';
    b.dataset.tab = tab;
    b.setAttribute('role', 'tab');
    b.append(mk('span', 'iw-tab-label', tabWord(tab)));
    for (const k of tab === 'actions' ? ['action'] : ['notice']) { const n = mk('span', 'ut-count iw-tab-n'); n.dataset.n = k; n.style.display = 'none'; b.append(n); }
    tabs.append(b);
  }
  // «Mark all read» (lane inbox-fyi-mark-all): beside the Notices tab's count, on that tab only — every open notice the
  // list shows (the scope and the filter in force) in ONE request, a 5 s Undo after it
  const readAll = mk('button', 'iw-read-all', t('Mark all read'));
  readAll.type = 'button';
  readAll.style.display = 'none';
  const scope = mk('div', 'iw-scope');
  scope.setAttribute('role', 'group');
  scope.setAttribute('aria-label', t('Sessions'));
  const scopeAll = mk('button', 'iw-scope-btn', t('All sessions'));
  scopeAll.type = 'button'; scopeAll.dataset.scope = 'all';
  const scopeOne = mk('button', 'iw-scope-btn iw-scope-one');
  scopeOne.type = 'button'; scopeOne.dataset.scope = 'one';
  scope.append(scopeAll, scopeOne);
  const filter = mk('input', 'iw-filter');
  filter.type = 'search';
  filter.placeholder = t('Filter…');
  filter.setAttribute('aria-label', t('Filter…'));
  bar.append(tabs, readAll, scope, filter);
  const body = mk('div', 'iw-body');
  const list = mk('div', 'iw-list');
  list.tabIndex = 0;
  list.setAttribute('role', 'listbox');
  list.setAttribute('aria-label', t('For you'));
  const groupsBox = mk('div', 'iw-groups');
  const listEmpty = mk('div', 'empty-hint iw-list-empty');
  const tail = mk('div', 'iw-tail');
  const tailHead = mk('button', 'iw-tail-head');
  tailHead.type = 'button';
  const tailRows = mk('div', 'iw-tail-rows');
  tail.append(tailHead, tailRows);
  list.append(groupsBox, listEmpty, tail);
  const pane = mk('div', 'iw-pane');
  pane.tabIndex = -1;
  const paneBar = mk('div', 'iw-pane-bar');
  const back = mk('button', 'iw-back', '‹');
  back.type = 'button';
  back.title = t('Back');
  back.setAttribute('aria-label', t('Back'));
  paneBar.append(back);
  const paneNone = mk('div', 'empty-hint iw-none');
  pane.append(paneBar, paneNone);
  body.append(list, pane);
  root.append(bar, body);
  winInfo.content.appendChild(root);

  // ── state (PER CLIENT: the selection is this device's, the window syncs like any window) ──
  const st = {
    tab: 'actions', scopeKey: sessionKey || null, query: '', selected: null, pendingItem: itemId || null,
    layout: null, noticeOrder: null, tailOpen: false, display: [], mode: 'split', rowMin: 0, cur: null,
    tailIds: new Set(), // the resolved tail's ids of the last render (the tail head must still close while one is selected)
    readIds: [],        // «Mark all read»'s ids at the last render (PURE noticeReadAll over the listed notices)
    measured: false, asked: null, byDoor: !syncId, // row B-5418: has the window had a width yet · the item a door of this page named before it had one · a door of this page named the item that waits (a window that another device left is opened by none, until somebody here presses one)
    loadErr: null,      // {id, why} — a previewed detail whose rest could not be loaded (the pane says so)
  };

  const textOf = (i) => [model.wordsOf(i), model.detailOf(i), model.nameFor(i.sessionKey, [i]), ...(Array.isArray(i.options) ? i.options : [])].join('\n');

  /** The item a door asked for: its tab follows it, the scope widens if it is outside it, the filter clears. */
  const applyPending = () => {
    const id = st.pendingItem;
    if (!id || !model.loaded) return;
    st.pendingItem = null;
    const it = model.byId(id);
    if (!it) return;
    st.tab = isNotice(it) ? 'notices' : 'actions';
    if (st.scopeKey && !model.keysFor(st.scopeKey).includes(it.sessionKey)) st.scopeKey = null;
    if (st.query) { st.query = ''; filter.value = ''; }
    st.selected = id;
    if (it.status !== 'open' && !(st.layout && st.layout.groups.some((g) => g.ids.includes(id)))) st.tailOpen = true; // a resolved item lives in the tail
    if (st.mode === 'single') root.dataset.view = 'item';
    else if (!st.measured && st.byDoor) st.asked = id;
  };

  // ── the list ──
  const rowSig = (e) => {
    const i = e.item;
    const run = runCardOf(i, { t }); // r7: a run card reads its headline, its command under it (never the old clients' prose)
    const words = run ? run.headline : model.wordsOf(i);
    const sub = rowPreview(model.detailOf(i), 160); // the CUT form — the pane has the whole text
    const cut = run && run.cmd ? rowPreview(run.cmd, 160) : sub; // r7: a run card's preview is its command (lane vault-standing-request r2: a standing request has none — its words)
    const bits = [];
    if (!st.scopeKey || e.notice || e.tail) bits.push(whoseWords(t, i, model.nameFor(i.sessionKey, [i])));
    bits.push(agoText(e.resolved ? (i.resolvedAt || i.createdAt) : i.createdAt, t));
    if (e.resolved) bits.push(statusWords(i, t)); // r3: a hidden pointer «hidden — nothing was decided»
    else if (model.optionsFor(i).length) bits.push(t('{n} options', { n: model.optionsFor(i).length })); // lane foryou-honest: a parsed «A …；B …» counts too
    const urg = e.resolved ? '' : (e.notice ? 'notice' : (i.urgency || 'normal'));
    return { words, sub: cut, meta: bits.join(' · '), urg, sig: [words, cut, bits.join('\u0001'), urg, e.resolved ? 1 : 0].join('\u0000') };
  };
  const patchListRow = (el, e) => {
    const p = rowSig(e);
    el._utItem = e.item; if (e.item.rowShown) el.dataset.shown = e.item.rowShown; else delete el.dataset.shown;   // r10866: what this paint drew
    const on = e.item.id === st.selected;
    const cls = 'iw-row' + (e.resolved ? ' iw-row-resolved' : '') + (e.notice ? ' iw-row-notice' : '') + (e.item.clearedAt ? ' iw-row-cleared' : '') + (on ? ' on' : '');
    if (el.className !== cls) el.className = cls;
    if (el.dataset.sig !== p.sig) {
      el.replaceChildren();
      const dot = mk('span', 'ut-dot');
      dot.dataset.urgency = p.urg === 'notice' ? '' : p.urg;
      const b = mk('div', 'iw-row-body');
      b.append(mk('div', 'iw-row-title', p.words));
      if (p.sub) b.append(mk('div', 'iw-row-sub', p.sub));
      b.append(mk('div', 'iw-row-meta', p.meta));
      el.append(dot, b);
      el.dataset.sig = p.sig;
    }
    movedLine(el.querySelector(':scope > .iw-row-body'), model.movedOf(e.item.id) ? model.movedWords(e.item.id) : '', 'iw-row-moved');   // r10866: its one line (device-update unit 3: by the item)
    if (el.getAttribute('aria-selected') !== String(on)) el.setAttribute('aria-selected', String(on));
  };
  const listRow = (e) => {
    const el = mk('div', 'iw-row');
    el.dataset.id = e.item.id;
    el.setAttribute('role', 'option');
    el.id = `iw-row-${e.item.id}`; // aria-activedescendant target (an id minted by the store: ut-<hex>)
    patchListRow(el, e);
    return el;
  };
  const reconcileList = (box, entries, head) => reconcileKeyed(box, entries, {
    head, isRow: (c) => c.classList.contains('iw-row'), create: listRow, patch: patchListRow,
  });
  const groupEl = (key) => {
    const g = mk('div', 'iw-group');
    g.dataset.key = key;
    const head = mk('div', 'iw-group-head');
    if (st.tab === 'actions' && key.includes(':')) { const dot = mk('span', 'ut-live-dot'); dot.dataset.key = key; dot.setAttribute('role', 'img'); head.append(dot); }
    head.append(mk('span', 'iw-group-name'), mk('span', 'iw-group-n'));
    g.append(head);
    return g;
  };

  // ── the tab counts (the popup's: tabCounts over the open items IN SCOPE — All = the popup's numbers) ──
  const setCount = (span, n, seg, title) => {
    const disp = n > 0 ? '' : 'none';
    if (span.style.display !== disp) span.style.display = disp;
    const txt = n > 0 ? String(n) : '';
    if (span.textContent !== txt) span.textContent = txt;
    const cls = 'ut-count iw-tab-n ' + seg;
    if (span.className !== cls) span.className = cls;
    if (span.title !== title) span.title = title;
  };
  const patchTabs = (openInScope) => {
    const c = tabCounts(openInScope, [], 0);
    for (const b of tabs.children) {
      const on = b.dataset.tab === st.tab;
      if (b.classList.contains('on') !== on) b.classList.toggle('on', on);
      if (b.getAttribute('aria-selected') !== String(on)) b.setAttribute('aria-selected', String(on));
      if (b.dataset.tab === 'actions') {
        const words = actionWords(openInScope.filter((i) => !isNotice(i)), c.inbox.action); // lane foryou-honest: c.inbox.action = THE honest count (openCount)
        setCount(b.querySelector('[data-n="action"]'), c.inbox.action, TAB_SEG[c.inbox.urgency] || 'ut-seg-norm', c.inbox.action ? words : '');
        const label = tabWord('actions') + (c.inbox.action ? ', ' + words : '');
        if (b.getAttribute('aria-label') !== label) b.setAttribute('aria-label', label);
      } else {
        const nWords = t('{n} notices (for your information)', { n: c.inbox.notice });
        setCount(b.querySelector('[data-n="notice"]'), c.inbox.notice, 'ut-seg-notice', c.inbox.notice ? nWords : '');
        const label = tabWord('notices') + (c.inbox.notice ? ', ' + nWords : '');
        if (b.getAttribute('aria-label') !== label) b.setAttribute('aria-label', label);
      }
    }
  };
  /** «Mark all read»: shown on the Notices tab only; disabled — with its reason as the title — when nothing listed is open. */
  const patchReadAll = (ids) => {
    st.readIds = ids || [];
    st.readShown = model.drawnShownOf(st.readIds);   // r10866: what THIS render drew of them
    { // r11006 R4: a «Mark all read» that left moved notices as they are says ONE line beside it, in THIS window, until its next press
      const n = model.batchMovedOf('window-notices'), w = n ? model.batchMovedWords(n) : '';
      let mv = readAll.parentNode ? readAll.parentNode.querySelector(':scope > .ut-notices-moved') : null;
      if (w && readAll.parentNode) { if (!mv) { mv = mk('div', 'ut-notices-moved'); mv.setAttribute('role', 'status'); readAll.after(mv); } if (mv.textContent !== w) mv.textContent = w; } else if (mv) mv.remove();
    }
    const disp = ids ? '' : 'none';
    if (readAll.style.display !== disp) readAll.style.display = disp;
    const off = !st.readIds.length || readAll.dataset.busy === '1';
    if (readAll.disabled !== off) readAll.disabled = off;
    const title = st.readIds.length ? t('Mark the {n} notices listed here read (Undo for 5 s)', { n: st.readIds.length }) : t('No unread notices here');
    if (readAll.title !== title) readAll.title = title;
  };
  const patchScope = () => {
    const sel = st.selected ? model.byId(st.selected) : null;
    // the candidate is a SESSION (or Background Work) — an instance-level key (`accounts`: a spend
    // or login notice) has no session to scope to, and its first item's name ("Spending") would
    // label a button that scopes every account-level notice (verify round)
    const selKey = sel && typeof sel.sessionKey === 'string' && (sel.sessionKey.includes(':') || sel.sessionKey === 'jobs') ? sel.sessionKey : null;
    const cand = st.scopeKey || selKey;
    const allOn = !st.scopeKey;
    if (scopeAll.classList.contains('on') !== allOn) scopeAll.classList.toggle('on', allOn);
    scopeAll.setAttribute('aria-pressed', String(allOn));
    if (!cand) { if (scopeOne.style.display !== 'none') scopeOne.style.display = 'none'; scopeOne.dataset.key = ''; return; }
    if (scopeOne.style.display) scopeOne.style.display = '';
    const name = model.nameFor(cand, sel && sel.sessionKey === cand ? [sel] : []); // TEXT — a session name is user/peer-controlled
    if (scopeOne.textContent !== name) scopeOne.textContent = name;
    scopeOne.dataset.key = cand;
    const title = t('Only this session: {name}', { name });
    if (scopeOne.title !== title) scopeOne.title = title;
    scopeOne.classList.toggle('on', !allOn);
    scopeOne.setAttribute('aria-pressed', String(!allOn));
  };

  // ── the item pane (keyed by the selected id; patched in place — a reply being typed survives every broadcast) ──
  const buildItem = (id) => {
    const el = mk('div', 'iw-item');
    el.dataset.id = id;
    const head = mk('div', 'iw-item-head');
    const dot = mk('span', 'ut-dot');
    const sess = mk('button', 'iw-sess');
    sess.type = 'button';
    sess.title = t('Go to this session');
    const ld = mk('span', 'ut-live-dot');
    ld.setAttribute('role', 'img');
    const nm = mk('span', 'iw-sess-name');
    const board = mk('span', 'ut-board iw-board');
    sess.append(ld, nm, board);
    const meta = mk('div', 'iw-meta');
    head.append(dot, sess, meta);
    const title = mk('div', 'iw-title');
    const lies = mk('div', 'ut-team-line iw-lies'); // row B-5418: a member's question that came past its lead says why
    const dl = mk('div', 'ut-deadline iw-deadline'); // r7 addendum: a card with a deadline shows it (the row's line, the page ticker's)
    const detail = mk('div', 'iw-detail');
    const replied = mk('div', 'iw-replied');
    const cutLine = mk('div', 'iw-detail-cut'); // "showing the first N characters — loading the rest…" / the load's failure, by name
    const opts = mk('div', 'iw-opts');
    const reach = mk('div', 'iw-reach'); // lane key-instance-scope: an automation card's REACH radios (只有它开的会话 / 这些岗位的会话 / 整个 VibeSpace), above its answers
    reach.setAttribute('role', 'radiogroup');
    const reply = mk('div', 'iw-reply');
    const ta = mk('textarea', 'iw-reply-input');
    ta.rows = 3;
    ta.placeholder = t('Reply…');
    ta.setAttribute('aria-label', t('Reply'));
    ta.value = model.drafts.get(id) || '';
    if (ta.value) markTyped(ta);   // the person's own words (a draft holds only what this box held), carried into the rebuilt box: they still hold a stale page's reload
    const why = mk('div', 'iw-reply-why'); // the box's one-line note ABOVE it: the verdict's fact (an ended conversation: the send reopens it)
    reply.append(why, voiceField(ta, attachDictation(ta, { onIdle: () => { if (st.cur && st.cur.ta === ta) patchLivePane(); } })));
    const pics = replyPictures({ box: reply, ta, id, store: model.pictures, t, backend: () => { const it = model.byId(id); return backendOfKey(it && it.sessionKey); } }); // B-51dd: the item's pictures above the field, the picture button after it — judged with its conversation's harness limits (batch 20 cure)
    reply.insertBefore(pics.strip, why.nextSibling);
    reply.append(pics.btn, pics.input, pics.camera.input);
    const actions = mk('div', 'iw-actions');
    const arts = mk('div', 'iw-arts'); // lane foryou-attachments: the ask's --artifact chips, under the question
    const moved = mk('div', 'iw-moved'); // r10866: the ONE line of a press refused because the item moved since this pane drew it
    moved.setAttribute('role', 'status');
    moved.style.display = 'none';
    el.append(head, title, dl, lies, arts, opts, detail, cutLine, replied, reach, reply, actions); // ONE ORDER (lane ui-phone-and-fit pick 0, 主开发 13:34Z): the question, its options, then the detail
    title.after(moved);   // r10866: the line sits under the question
    const setting = mk('div', 'iw-setting'); // lane setting-doors pick 2: a proposed change's box (THE row's — its press is the action row's), under the question
    setting.style.display = 'none';
    dl.after(setting);
    const proposal = mk('div', 'iw-proposal'); // lane login-request-card (piece 3b): THE proposal card (THE row's, as nodes — its presses are the action row's)
    proposal.style.display = 'none';
    dl.after(proposal);
    return { el, id, dot, sess, ld, nm, board, meta, title, moved, dl, lies, setting, proposal, arts, detail, cutLine, replied, opts, reach, reply, ta, why, pics, actions, sig: {}, drawn: null };
  };
  /** A previewed detail (a resolved item's snapshot carries 300 chars): load the rest ONCE
   *  through the model; a failure lands on the pane as its sentence, never silently. */
  const loadDetail = (id) => {
    if (st.loadErr && st.loadErr.id !== id) st.loadErr = null;
    model.ensureDetail(id).then(({ error }) => { if (error) { st.loadErr = { id, why: error }; if (st.selected === id) renderPane(); } });
  };
  /** a row's DECLARED button (foryou-actions buttonsOf) as a window action `btn:<answer>` — its label and title are the row's */
  const btnOf = (it, a) => ((it && it.action && buttonsOf(it.action.type, it.action)) || []).find((b) => 'btn:' + b.answer === a) || null;
  const btnAct = (a, it) => { const b = btnOf(it, a); return actBtn(a, null, b ? t(b.label, b.params) : a, b ? t(b.title) : a, b && (b.door === 'jump' || b.door === 'connect') ? 'iw-act-primary' : ''); };
  const actBtn = (id, icon, label, title, cls = '') => {
    const b = mk('button', 'iw-act' + (cls ? ' ' + cls : ''));
    b.type = 'button';
    b.dataset.act = id;
    if (icon) { const i = mk('span', 'iw-act-icon'); i.innerHTML = icon; b.append(i); }
    b.append(mk('span', 'iw-act-label', label)); // a VISIBLE label names the button (the title adds the long form)
    b.title = title;
    return b;
  };
  const ACT = {
    reply: () => actBtn('reply', UI_ICONS.send, t('Reply'), t('Send reply (Enter) · newline (Shift+Enter)'), 'iw-act-primary'),
    done: () => actBtn('done', UI_ICONS.check, t('Mark done'), t('Handled — mark done'), 'iw-act-done'),
    dismiss: () => actBtn('dismiss', UI_ICONS.close, tc('inbox', 'Dismiss'), t('Dismiss (not going to act on this)'), 'iw-act-dismiss'),
    hide: (it) => actBtn('hide', UI_ICONS.close, isParkedAsk(it) ? t('Stop reminding (the conversation stays paused)') : t('Hide'), t(hideSaysOf(it)), 'iw-act-dismiss'), // lane wake-approve-card r3: a pointer's one closer
    reopen: () => actBtn('reopen', UI_ICONS.refresh, t('Reopen'), t('Reopen')),
    copy: () => actBtn('copy', UI_ICONS.copy, t('Copy'), t('Copy the whole item')),
    producer: () => actBtn('producer', UI_ICONS.refresh, t('Use a reset credit…'), t('Use a reset credit…'), 'iw-act-producer'),
    // lane ui-needs-a-button pick 6: a pointer's DOOR its registry row declares («Open the Outbox») — the model's jump opens it
    // ui-words: the door's verb is an i18nKey its registry row declares (foryou-actions.js open-outbox `door`), never a stored value
    door: (it) => { const d = doorOf(it) || { verb: '', title: '' }; return actBtn('door', UI_ICONS.external, t(d.verb), t(d.title || d.verb), 'iw-act-primary'); },
    // "Clear content…" (verify r2: the verb had no visible door, only a right-click) — THE model's verb, the one dialog
    clear: () => actBtn('clear', UI_ICONS.eraser, t('Clear content…'), t('Replace this item’s text — it keeps its place and time'), 'iw-act-clear'),
    'channel-reauth': (it) => (it && it.action && it.action.signin === 'expired'   // lane channel-reauth-visible: a dead sign-in's verb is Reconnect (the same dialog)
      ? actBtn('channel-reauth', UI_ICONS.refresh, t('Reconnect'), t('Open the account\'s Re-authorize'), 'iw-act-primary')
      : actBtn('channel-reauth', UI_ICONS.check, t('Re-authorize'), t('Re-authorize'), 'iw-act-primary')), // lane channel-names-readable: the account's Re-authorize dialog
    'desktop-app-show': () => actBtn('desktop-app-show', UI_ICONS.check, t('Show window'), t('Show the app’s window'), 'iw-act-primary'), // lane app-display-notify-sink
    // lane controls-that-lie: an ask that names a grant — the button DOES it («Who can use it» gains the conversation, then the agent is told)
    // lane login-request-card (piece 3b): THE proposal card's presses — the person's own Terminate over the ticked rows · keep them all;
    // the wake kind: allow the jobs left ticked · keep them all as they are
    'endprop-go': () => actBtn('endprop-go', UI_ICONS.check, t('Terminate selected'), t('Terminate selected'), 'iw-act-primary'),
    'endprop-save': () => actBtn('endprop-save', UI_ICONS.check, t('Allow the ticked ones'), t('Allow the ticked ones'), 'iw-act-primary'),
    'endprop-keep': (it) => { const pc = proposalCardOf(it, t); const w = pc && !pc.end ? t('Keep all as they are') : t('Keep all'); return actBtn('endprop-keep', UI_ICONS.close || UI_ICONS.check, w, w); },
    'browser-grant': (it) => { const g = grantAskOf(it) || { label: '' }; return actBtn('browser-grant', UI_ICONS.check, t('Let this conversation use {label}', { label: g.label }), t('Adds this conversation under “Who can use it” for {label}, then tells the agent', { label: g.label }), 'iw-act-primary'); },
    // lane setting-doors pick 2: an ask that proposes one change of one setting — the button DOES it; its words name the amount and the moment
    'setting-press': (it) => { const sc = settingCardOf(it, t); const b = actBtn('setting-press', UI_ICONS.check, sc && sc.button ? sc.button.words : '', sc && sc.button ? sc.button.title : '', 'iw-act-primary'); if (sc) b.dataset.shown = String(sc.now); return b; },
    'browser-restart': () => actBtn('browser-restart', UI_ICONS.check, t('Restart'), t('Restart the browser that stopped answering — logins stay in the profile, its tabs are re-opened'), 'iw-act-primary'), // lane browser-unresponsive
    // the «Check again» verbs (B-0b8c's browser version, lane cli-self-measure's held Claude Code): the registry row declares the hover
    ...Object.fromEntries(CHECK_AGAIN_TYPES.map((ty) => [ty, () => actBtn(ty, UI_ICONS.refresh, FY_ROW[ty].checkLabel ? t(FY_ROW[ty].checkLabel) : t('Check again'), t(FY_ROW[ty].checkAgain), 'iw-act-primary')])),   // B-5ce7: a row may name its verb (a parked mount's Reconnect)
    'exit-allow': () => actBtn('exit-allow', UI_ICONS.check, t('Allow'), t('Allow'), 'iw-act-primary iw-act-exit'),
    'exit-deny': () => actBtn('exit-deny', UI_ICONS.close, t('Deny'), t('Deny'), 'iw-act-exit'),
    // lane hub-act-ask: a hub act held on a cluster instance — Allow once (primary) / Always on this machine / Deny
    'hub-once': () => actBtn('hub-once', UI_ICONS.check, t('Allow once'), t('Allow once'), 'iw-act-primary iw-act-exit'),
    'hub-always': () => actBtn('hub-always', UI_ICONS.check, t('Always on this machine'), t('Sets Hub automation of this machine to Always allow — every kind, no more asks'), 'iw-act-exit'),
    'hub-deny': () => actBtn('hub-deny', UI_ICONS.close, t('Deny'), t('Deny'), 'iw-act-exit'),
    'words-allow': () => actBtn('words-allow', UI_ICONS.check, t('Allow'), t('Write these words on the entry — every agent that may use it reads them'), 'iw-act-primary iw-act-exit'),   // lane vault-entry-description
    'team-allow': () => actBtn('team-allow', UI_ICONS.check, t('Allow'), t('The team may do this from now on; you are not asked about the same again'), 'iw-act-primary iw-act-exit'),   // row B-5418: what a team asks for once
    'job-allow': () => actBtn('job-allow', UI_ICONS.check, t('Allow'), t('Let this job use the secret at each start — asks for your second password first'), 'iw-act-primary iw-act-exit'),   // lane vault-job-approval
    // design q-046 (lane automation-keys-core): a held automation call's Always grants the key to THAT conversation
    'auto-always': () => actBtn('auto-always', UI_ICONS.check, t('Always for this conversation'), t('Grants the key to this conversation — the Vault window lists it; take it back there'), 'iw-act-exit'),
    // q-053 P0b (decision ①): a pool's move to another provider — Always lets THIS pool make such a move by itself from now on
    'pool-always': () => actBtn('pool-always', UI_ICONS.check, t('Always for this pool'), t('Lets this pool move a conversation to another provider by itself from now on, with a line in the conversation each time'), 'iw-act-exit'),
    // B-4373 step 2 (主开发 r13915): a member-bound pool's move at a limit — Always lets THIS pool move a conversation by itself (each move counted)
    'pool-bound-always': () => actBtn('pool-bound-always', UI_ICONS.check, t('Always for this pool'), t('Always lets this pool move a conversation by itself when it reaches a limit, each move counted in the pool\'s hourly limit.'), 'iw-act-exit'),
    // lane vault-standing-request r7: «Allow for 1 hour» — where the card has no hosts «Always»: this conversation uses it in any
    // run for one hour, each use a notice (never filed here) — the second password again first
    'shape-window': () => actBtn('shape-window', UI_ICONS.check, t('Allow for 1 hour'), t('For 1 hour this conversation uses this secret without asking; each use shows a notice (never filed in For you); then it asks again.'), 'iw-act-exit'),
    // lane vault-run-door: a held run's «always» = this command SHAPE for this conversation, 30 days — the second password again first
    'shape-always': (it) => (it && it.action && it.action.command ? actBtn('shape-always', UI_ICONS.check, t('Always (this command)'), t('A standing approval for this command: this conversation runs it with these secrets without asking until you take it back — VibeSpace cannot see where it sends them; a changed program or script asks again. Asks for the second password first'), 'iw-act-exit') : actBtn('shape-always', UI_ICONS.check, t('Always let this conversation use it (these hosts)'), t('A standing approval: this conversation runs commands with these secrets for these hosts without asking for 30 days — the Vault window lists it and takes it back; asks for the second password first'), 'iw-act-exit')),   // lane vault-use-grants: «Always» = a vault-use grant; lane vault-standing-request: «Always (this command)» where no host can be read
    // lane vault-manual-and-lock: an agent's request for a stored secret — For 8 hours = every run of that conversation with it for 8 hours (a lock ends it)
    // lane vault-paste-request: an agent's request for a secret — Paste… opens THE paste box (the tray's, as a dialog); Refuse tells the agent
    // B-ab6c (主开发 r5287 must 3): an UPDATE ask of a stored login says the card's own words — «Change password» / «It still works»
    'secret-paste': (it) => (it && it.action && it.action.kind === 'file' ? actBtn('secret-paste', UI_ICONS.check, t('Choose a file…'), t('Opens a file box — the file goes straight into the vault; the agent is told only that it is there'), 'iw-act-primary iw-act-exit') : it && it.action && it.action.update ? actBtn('secret-paste', UI_ICONS.check, t('Change password'), t('Type its new password — the current one is kept as the previous one'), 'iw-act-primary iw-act-exit') : actBtn('secret-paste', UI_ICONS.check, t('Paste and save…'), t('Opens a masked box — what you paste goes straight into the vault; the agent is told only that it is there'), 'iw-act-primary iw-act-exit')),
    'secret-deny': (it) => (it && it.action && it.action.update ? actBtn('secret-deny', UI_ICONS.close, t('It still works'), t('The agent is told the stored password still works'), 'iw-act-exit') : actBtn('secret-deny', UI_ICONS.close, t('Refuse'), t('The agent is told you refused, on its next turn'), 'iw-act-exit')),
    // lane vault-standing-request: an agent's STANDING request — Allow writes the owner's «Who may use it…» row (until the owner takes it back)
    'grant-standing': () => actBtn('grant-standing', UI_ICONS.check, t('Allow (standing)'), t('A standing grant, the same as «Who may use it…» on its row — until you take it back there; asks for the second password first'), 'iw-act-primary iw-act-exit'),
    'grant-8h': () => actBtn('grant-8h', UI_ICONS.check, t('For 8 hours'), t('Every run of this conversation with this secret, for 8 hours — a new kind of command still shows its card; locking the vault ends it'), 'iw-act-exit'),
    // lane browser-propose: the agent's browser proposal — ONE primary Approve (runs exactly what the item says), a quiet Reject
    'proposal-approve': (it) => { const v = verbsOf(it && it.action && it.action.type); return actBtn('proposal-approve', UI_ICONS.check, v ? t(v.approve) : t('Approve'), v ? t(v.title) : t('Runs exactly what this card says'), 'iw-act-primary iw-act-exit'); },   // r8831: a row's own words (an access request's «Approve (this session, this conversation)»)
    'proposal-reject': (it) => (isDecisionRow(it) ? actBtn('proposal-reject', UI_ICONS.close, t('Deny'), t('Deny'), 'iw-act-exit') : actBtn('proposal-reject', UI_ICONS.close, t('Reject'), t('Reject'), 'iw-act-exit')), // lane wake-approve-card r2: a decision row's two verbs are Approve / Deny on every door
    // Layer 0 apps: an agent's install proposal — Install… opens THE install dialog (the plan first), Not now declines
    // design 009: a CARD's Install installs (one click — the label is its kind's verb); an item filed before the card opens THE dialog
    'app-install': (it) => (it && it.card ? actBtn('app-install', UI_ICONS.check, cardWords(it.card, t, resolveLang()).go, t('Runs exactly what this card says'), 'iw-act-primary iw-act-exit') : actBtn('app-install', UI_ICONS.check, t('Install…'), t('Shows the plan first — nothing runs until you confirm'), 'iw-act-primary iw-act-exit')),
    'app-retry': () => actBtn('app-retry', UI_ICONS.refresh, t('Try again'), t('Runs exactly what this card says'), 'iw-act-primary'),
    'app-open': () => actBtn('app-open', null, t('Open'), t('Open'), 'iw-act-primary'),
    more: () => actBtn('more', null, '⋯', t('More')),
    'app-reject': () => actBtn('app-reject', UI_ICONS.close, t('Not now'), t('Not now'), 'iw-act-exit'),
  };
  const LASTING_ACTS = ['browser-grant', 'auto-always', 'shape-always', 'grant-standing', 'proposal-approve'];
  /** row B-5418: AN ACT AS IT STANDS WHERE ONE OF A TEAM ASKS: the answer that lasts is named for whoever gets it, and `<act>-alone` is «Only the lead» / «Only this one» (the layout puts it there) */
  const actEl = (a, it) => {
    const w = teamWordsOf(it);
    if (a.endsWith('-alone')) return actBtn(a, null, t(w.alone.key), t(w.hint.key), 'iw-act-exit');
    const b = (ACT[a] || ((x) => btnAct(a, x)))(it);
    if (w && LASTING_ACTS.includes(a)) { if (w.allow) b.querySelector('.iw-act-label').textContent = t(w.allow.key, w.allow.params); b.title = t(w.line.key); }
    return b;
  };
  /** row B-5418: is the pane's box in the person's hand? THE word the tray's rows ask too (user-todos-row.js boxInUse): words (one that an input method is still composing stands in the field too), a picture, the caret, a microphone at work */
  const inHand = (id) => { const c = st.cur; return !!c && c.id === id && (boxInUse(c.reply) || (model.pictures.get(id) || []).length > 0); };
  const viewOf = (it, e) => itemView(it, { buttonsOf, inHand: inHand(it.id), team: teamWordsOf(it),   // lane queued-is-not-woke: a row's declared buttons (the layout imports nothing)
    settingAsk: (() => { const sc = settingCardOf(it, t); return sc ? { press: !!sc.button } : null; })(),   // lane setting-doors pick 2: the press only while THE verdict against the value NOW allows it
    proposalAsk: (() => { const pc = proposalCardOf(it, t); return pc ? { end: pc.end } : null; })(),   // lane login-request-card (piece 3b): the card's kind
    t, words: it.card && it.action && it.action.type === 'app-install' ? cardWords(it.card, t, resolveLang()).title : (runCardOf(it, { t }) || { headline: model.wordsOf(it) }).headline, detail: model.detailOf(it), options: model.optionsFor(it), replyOpen: st.replyOpen === it.id, name: model.nameFor(it.sessionKey, [it]),
    origin: { origin: originOf(it), label: ORIGIN_LABELS[originOf(it)] || '' }, notice: isNotice(it), resolved: !!(e && e.resolved) || it.status !== 'open',
    reply: model.replyState(it), closers: closersOf(it, !!(e && e.resolved) || it.status !== 'open'), door: doorOf(it), ago: (ts) => agoText(ts, t), expires: (ts) => { const d = deadlineOf(it, { t, now: hubNow(), clock: hubClock() }); return d && d.state !== 'late' ? '' : expiresText(ts, t); }, statusWords: (item) => statusWords(item, t), resolvedBy: (by, item) => resolvedByText(by, t, item), endCode: (item) => endCodeOf(item),
    detailState: !it.detailTruncated ? 'whole' : (st.loadErr && st.loadErr.id === it.id ? 'failed' : 'loading'), loadError: st.loadErr && st.loadErr.id === it.id ? st.loadErr.why : '',
  });
  /** The session's board chip beside its name (the popup's chunk-4 chip: needs input / blocked / review / working). */
  const patchBoardPane = () => {
    const c = st.cur;
    const it = c ? model.byId(c.id) : null;
    if (!it) return;
    const b = String(it.sessionKey || '').includes(':') ? model.boardOf(it.sessionKey) : null;
    const word = b ? b.word : '';
    if (c.board.textContent !== word) c.board.textContent = word;
    c.board.style.display = word ? '' : 'none';
    if (word) { c.board.dataset.state = b.rec.state; c.board.title = b.why || ''; } // an agent's words (or the cleared sentence, worded here) — a title PROPERTY
  };
  const patchLivePane = () => {
    const c = st.cur;
    if (!c) return;
    const it = model.byId(c.id);
    if (!it) return;
    model.patchDot(c.ld);
    const v = viewOf(it, st.display.find((e) => e.item.id === c.id));
    if (v.resolved && v.reply.show !== (c.reply.style.display !== 'none')) { renderPane(); return; }   // row B-5418: a question that is over, and its box was sent, emptied or left since it was drawn: judged once more
    // THE BOX IS NEVER DISABLED (lane inbox-reply-dead-session, userW inc-mvfuzlom-nwav 2026-10-19: ten presses on a
    // disabled box of an ended conversation, the reason only in a hover title): the verdict's fact is SAID in the note
    // above it, an ended conversation's send reads "Reopen and send" and reopens it, a refused send is said by name —
    // only a send in flight holds the send and the chips
    const box = model.replyBox(it);
    c.ta.disabled = false;
    const said = v.reply.show && box.note ? t(box.note.key, { why: box.note.why || '' }) : v.reply.why ? t(v.reply.why) : '';
    const whyTxt = [v.reply.over, said].filter(Boolean).join(' · ');   // row B-5418: first that the question is over, and by whom
    paintWhy(c.why, whyTxt, v, it, model);
    c.why.style.display = whyTxt ? '' : 'none';
    c.why.dataset.reopen = box.reopen ? '1' : '';
    // only the option BUTTONS — the row also holds its «Reply:» label (pick 0), which is no option and takes no reply's tip
    for (const o of c.opts.querySelectorAll('.iw-opt')) { o.disabled = false; o.title = v.reply.enabled ? t('Reply with "{label}"', { label: o.textContent }) : box.reopen ? t('Reopen and send "{label}"', { label: o.textContent }) : whyTxt; }   // r10911: the chips stay free while a reply is in flight (its own press says it works)
    const rb = c.actions.querySelector('[data-act="reply"]');
    if (rb) {
      rb.disabled = false;   // r10911: its own press says it works (the working state); a second press of it does nothing
      rb.title = t(box.sendTitle);
      const lb = rb.querySelector('.iw-act-label');
      if (lb && lb.textContent !== t(box.send)) lb.textContent = t(box.send);
    }
    paintWorking(c.el, c.id, model.isWorking, model.workingWords());   // r10911: the press in flight, again after a repaint
  };
  const renderPane = () => {
    const id = st.selected;
    const it = id ? model.byId(id) : null;
    if (!it) {
      if (st.cur) { stash(st.cur); st.cur.pics.dispose(); st.cur.el.remove(); st.cur = null; }   // B-51dd hosted cure: a pane that leaves leaves the picture registry (its words with it)
      paneNone.style.display = '';
      paneNone.textContent = !model.loaded ? t('Loading…') : (st.display.length ? t('Select an item to read it here.') : '');
      paneNone.style.display = paneNone.textContent ? '' : 'none';
      return;
    }
    paneNone.style.display = 'none';
    if (!st.cur || st.cur.id !== id) {
      if (st.cur) { stash(st.cur); st.cur.pics.dispose(); st.cur.el.remove(); }
      // design 009: the pane's item changed HERE — its one-click Install (and an Allow / Approve) arms from now; render()'s
      // stamp ran before holdSelection could move the selection (a pane opened onto an item stayed unarmed: every press refused)
      if (st.armId !== id) { st.armId = id; st.armAt = performance.now(); }
      st.cur = buildItem(id);
      pane.append(st.cur.el);
      pane.scrollTop = 0;
    }
    const c = st.cur;
    const e = st.display.find((x) => x.item.id === id);
    const v = viewOf(it, e);
    // head: urgency dot · the session (live dot + name, a button to go there) · the meta words
    c.dot.dataset.urgency = v.notice || v.resolved ? '' : v.urgency;
    c.dot.title = v.meta[0] ? v.meta[0].text : '';
    if (c.ld.dataset.key !== (it.sessionKey || '')) c.ld.dataset.key = it.sessionKey || '';
    c.ld.style.display = String(it.sessionKey || '').includes(':') ? '' : 'none';
    if (c.nm.textContent !== v.name) c.nm.textContent = v.name; // TEXT — a session name is user/peer-controlled
    const metaSig = v.meta.map((m) => m.kind + '\u0001' + m.text).join('\u0000');
    if (c.sig.meta !== metaSig) {
      c.meta.replaceChildren(...v.meta.map((m) => { const s = mk('span', 'iw-meta-' + m.kind, m.text); return s; }));
      c.sig.meta = metaSig;
    }
    c.el.classList.toggle('iw-item-resolved', v.resolved);
    c.el.classList.toggle('iw-item-cleared', model.isCleared(it)); // "Clear content…": the cleared sentence, dimmed
    // the words: the title and the detail at FULL width, THE tray's renderer (plain + links, escaped), selectable
    if (c.sig.title !== v.title) { wordsInto(c.title, v.title, fieldWhole(it, 'text', v.title), plainOf(it)); c.sig.title = v.title; } // lane foryou-attachments: its paths / links press-to-open (lane foryou-honest: wordsHtml makes them)
    // r7 addendum: THE deadline line (foryou-actions deadlineOf — «valid for 60 sec · 42 sec left by the server's clock», then
    // «time is up …» or the late answer's words); the page ticker (user-todos-row tickDeadlines) moves it every second at the
    // HUB's time (r8), this paint only (re)arms it — it never withdraws the answers (the producer's settle does)
    const dln = v.resolved ? null : deadlineOf(it, { t, now: hubNow(), clock: hubClock() });
    const dlSig = dln ? [dln.at, dln.from, dln.state, it.action && it.action.late ? 1 : 0, it.action && it.action.restartLost ? 1 : 0].join('\u0000') : '';
    if (c.sig.deadline !== dlSig) {
      for (const k of ['deadlineAt', 'deadlineFrom', 'deadlineLate', 'deadlineLost']) delete c.dl.dataset[k];
      if (dln) {
        Object.assign(c.dl.dataset, { deadlineAt: String(dln.at), deadlineFrom: String(dln.from), state: dln.state }, it.action && it.action.late ? { deadlineLate: '1' } : {}, it.action && it.action.late && it.action.restartLost === true ? { deadlineLost: '1' } : {});
        c.dl.textContent = dln.text;
        c.dl.classList.toggle('ut-deadline-warn', dln.warn);
        armDeadlines();
      }
      c.dl.style.display = dln ? '' : 'none';
      c.sig.deadline = dlSig;
    }
    { const why = whyYours(it.lies); if (c.lies.textContent !== why) c.lies.textContent = why; c.lies.style.display = why ? '' : 'none'; }
    // lane setting-doors pick 2: a proposed change's box — THE row's words (the label and its door, the value NOW, the proposal and
    // its «until», a standing hold, the ask's age, why no press); its press is the action row's. A box whose facts changed re-arms
    // the press (a reworded button is not the one the user read); its clock words are patched in place
    const sc = v.resolved ? null : settingCardOf(it, t);
    const scSig = sc ? sc.sig : '';
    if (c.sig.setting !== scSig) {
      c.setting.replaceChildren(...(sc ? settingCardEls(it, t) : [])); // NODES — every word textContent (the pane's XSS rule)
      if (c.sig.setting !== undefined && st.armId === id) st.armAt = performance.now();
      c.sig.setting = scSig;
    } else if (sc) patchSettingVolatile(c.setting, it, t);
    c.setting.style.display = sc ? '' : 'none';
    // lane login-request-card (piece 3b): THE proposal card — redrawn only when its card changed (a tick the person set stays until then);
    // its job rows through piece 7's ONE helper (the tray's own mount)
    const pc = v.resolved ? null : proposalCardOf(it, t);
    const pcSig = pc ? pc.sig : '';
    if (c.sig.proposal !== pcSig) { c.proposal.replaceChildren(...(pc ? proposalCardEls(it, t) : [])); mountProposalRows(c.proposal, () => it); if (c.sig.proposal !== undefined && st.armId === id) st.armAt = performance.now(); c.sig.proposal = pcSig; }
    c.proposal.style.display = pc ? '' : 'none';
    const artsSig = JSON.stringify((!model.isCleared(it) && it.artifacts) || null);
    if (c.sig.arts !== artsSig) { c.arts.replaceChildren(...askChipEls(it, t)); c.arts.style.display = c.arts.childElementCount ? '' : 'none'; c.sig.arts = artsSig; } // NODES, its words textContent
    // verify-r4 F4: an exit ask's detail IS the command it asks to run — shown VERBATIM (textContent in a <pre>), never as
    // markdown: `echo "*important*"` rendered as "echo "important"" (the asterisks gone) and a `# clean up` line as a
    // heading, the line breaks folded — the user allowed a command the pane did not show (reproduced)
    const isCmd = !!(it.action && (it.action.type === 'exit-run-ask' || it.action.type === 'vault-run-ask')); // open or answered: a command is never markdown (lane vault-run-door: the run card's command line shows VERBATIM — a `*` or `#` must not be eaten by markdown; SEAM int330)
    // verify r6 F3: a helper's ask carries its WHOLE request in the detail — verbatim too (markdown would eat a `*`,
    // fold its lines and make a `# …` line a heading: the same trap as F4 of r4)
    const verbatim = isCmd || !!(it.action && it.action.type === 'helper-ask');
    // lane browser-propose: a browser proposal's detail is what its Approve runs, line for line — verbatim too, never markdown
    // lane parked-ask-inbox: a conversation's own ask carries its whole request too — verbatim, never markdown
    const plain = verbatim || !!(it.action && (it.action.type === 'browser-proposal' || it.action.type === 'main-ask' || it.action.type === 'vault-grant-ask' || it.action.type === 'secret-request'));   // lane vault-paste-request: a paste request's words are the agent's OWN — verbatim   // lane vault-manual-and-lock (int331 seam): a vault GRANT ask's detail = the entry ref + the agent's OWN words (the purpose) — shown verbatim, never markdown (a `*`/`#`/line-break the agent wrote must not re-render — the exit card's verify-r4 F4 trap)
    // design 009: an app install's ONE card — its lines, progress and Details fold (escaped; its buttons are the action row)
    const card = it.card && it.action && it.action.type === 'app-install' ? it.card : null;
    const run = card ? null : runCardOf(it, { t }); // r7: the run card's FACTS (a record without them: its prose, as before)
    const dropped = card || run ? null : factsDroppedWords(it, { t }); // r9: facts the store dropped — one line above the text
    const more = card || run ? '' : apiMoreHtml(it, t); // row B-60d4: a storage's command — what is cut, by number, and its lines
    const detailSig = card ? 'card\u0000' + (v.resolved ? 'r' : 'o') + JSON.stringify(card) : run ? 'run\u0000' + (v.resolved ? 'r' : 'o') + (it.action && it.action.late ? 'l' : '') + JSON.stringify(it.facts) + JSON.stringify(teamWordsOf(it)) : (plain ? 'cmd\u0000' : 'txt\u0000') + v.detail + (dropped ? '\u0000' + dropped : '') + (more ? '\u0000' + more : '');
    if (run && c.sig.detail !== detailSig) { c.detail.innerHTML = runFactsHtml(it, t, { buttons: false }); c.detail.style.display = ''; c.sig.detail = detailSig; } // r7: its answers are this pane's action row; the masking sentence is in its fold
    if (c.sig.detail !== detailSig) {
      if (card) { c.detail.innerHTML = appCardHtml(it, t, { lang: resolveLang(), resolved: v.resolved, buttons: false }); c.detail.style.display = ''; }
      else if (plain) { const pre = mk('pre', 'iw-exit-cmd'); pre.textContent = v.detail; c.detail.replaceChildren(pre); }
      else wordsInto(c.detail, v.detail, fieldWhole(it, 'detail', v.detail), plainOf(it)); // lane foryou-honest: THE tray's renderer (never markdown)
      // lane vault-scrub-forms (q-043 verify M1): a RUN card says what the scrubbing does not promise — the owner reads the command
      if (more) { const box = mk('div', 'iw-api-more'); box.innerHTML = apiMoreHtml(it, t); apiTechInItem(box); c.detail.append(box); }
      if (dropped) c.detail.prepend(mk('div', 'ut-run-cut ut-facts-dropped', dropped));
      if (!card && it.action && it.action.type === 'vault-run-ask') c.detail.append(mk('div', 'iw-run-note', t('The output is scrubbed of the secret\'s common spellings; a command that re-encodes it can still show it — read the whole command before you allow it.')));
      if (plain) linkifyInto(c.detail); // lane foryou-attachments: text nodes only — the words stay as written (a command's <pre>; the words' own renderer makes its links)
      if (!card) c.detail.style.display = v.detail || dropped ? '' : 'none';
      c.sig.detail = detailSig;
    }
    // a PREVIEWED detail (a resolved item's snapshot): the rest is loaded once, and the pane SAYS it is not whole yet
    if (it.detailTruncated) loadDetail(id);
    const cutTxt = v.cut ? v.cut.text : '';
    if (c.cutLine.textContent !== cutTxt) c.cutLine.textContent = cutTxt;
    c.cutLine.dataset.state = v.cut ? v.cut.state : '';
    c.cutLine.style.display = cutTxt ? '' : 'none';
    const rep = v.youSaid;
    if (c.replied.textContent !== rep) c.replied.textContent = rep; // the WHOLE reply (a row shows 80 chars)
    c.replied.style.display = rep ? '' : 'none';
    // option chips (one click = a reply whose text IS the label, addressed by INDEX)
    const optSig = v.options.map((o) => o.label).join('\u0000');
    if (c.sig.opts !== optSig) {
      // THE OPTIONS LAW (lane ui-phone-and-fit pick 0): «Reply:» once before the options, each pill its own whole words (the
      // accessible name and the tip keep the whole reply — lane controls-that-lie)
      c.opts.replaceChildren(mk('span', 'iw-opts-label', t('Reply:')), ...v.options.map((o) => { const b = mk('button', 'iw-opt', String(o.label)); b.type = 'button'; b.dataset.idx = String(o.idx); b.setAttribute('aria-label', optionWords(o.label, t)); b.title = optionWords(o.label, t); return b; }));
      c.sig.opts = optSig;
    }
    c.opts.style.display = v.options.length ? '' : 'none';
    // lane key-instance-scope: an open automation card's reach choices (keyed by the ask — a re-render never drops the pick)
    const rk = v.hubAsk && v.hubAsk.type === 'automation-ask' && !v.resolved ? v.hubAsk : null;
    const reachSig = rk ? rk.askId + '\u0000' + rk.groups.join(',') : '';
    if (c.sig.reach !== reachSig) {
      c.reach.setAttribute('aria-label', t('Reach'));
      c.reach.replaceChildren(...(rk ? [mk('span', 'iw-reach-lbl', t('Reach')), ...REACH_CHOICES.filter((r) => r !== 'groups' || rk.groups.length).map((r) => {
        const lab = mk('label', `iw-reach-opt iw-reach-${r}`); lab.title = reachTitle(r, askedGroupsText(rk.groups));
        const rb = mk('input'); rb.type = 'radio'; rb.name = `iw-ak-reach-${rk.askId}`; rb.value = r; rb.checked = r === 'opened';
        lab.append(rb, mk('span', null, reachWord(r)));
        return lab;
      })] : []));
      c.sig.reach = reachSig;
    }
    c.reach.style.display = rk ? '' : 'none';
    // the reply box exists while the item has a reply surface, and as long as it is in the person's hand; its node is never replaced
    c.reply.style.display = v.reply.show ? '' : 'none';
    // the action row, keyed by the verdict's action list
    // …and, last, Clear content… on an item that still has words (a cleared one has nothing left to clear)
    const acts = model.isCleared(it) || v.actions.includes('more') ? v.actions : [...v.actions, 'clear']; // a card's Clear content… is in its ⋯
    // r7: beside a run card's missing «Always», why it is not offered (the model's words, in the answers' row)
    const hint = run && !v.resolved && acts.includes('hub-once') && (!acts.includes('shape-always') || (it && it.action && it.action.command)) ? run.always.hint : null;   // lane vault-standing-request: «Always (this command)» keeps its plain words
    const whint = run && !v.resolved && acts.includes('shape-window') && run.window && run.window.hint ? run.window.hint : run && !v.resolved && run.window && run.window.excepted ? run.window.excepted : null;   // r7: «Allow for 1 hour»'s own words; r8: or why it is not offered (除了)
    const actSig = acts.join(',') + '\u0000' + JSON.stringify(hint) + '\u0000' + JSON.stringify(whint) + '\u0000' + scSig + '\u0000' + savingWords(it, t) + '\u0000' + JSON.stringify(teamWordsOf(it));   // lane setting-doors pick 2: the press's words follow the value NOW
    if (c.sig.actions !== actSig) {
      c.actions.replaceChildren(...acts.map((a) => actEl(a, it)));
      if (!v.resolved && savingWords(it, t)) c.actions.prepend(mk('span', 'ut-run-hint ut-saving', savingWords(it, t)));   // B-574d: the answer that was pressed is on its way to the disk
      const deny = hint && c.actions.querySelector('[data-act="hub-deny"]');
      if (deny) { const h = mk('span', 'ut-run-hint'); h.append(...hint.map((x) => (x.code != null ? mk('code', 'ut-run-code', x.code) : x.mono != null ? mk('span', 'ut-run-mono', x.mono) : document.createTextNode(x.text || '')))); deny.after(h); } // TEXT nodes
      const denyW = whint && c.actions.querySelector('[data-act="hub-deny"]');
      if (denyW) { const h = mk('span', `ut-run-hint ${acts.includes('shape-window') ? 'ut-run-hint-window' : 'ut-run-hint-window-off'}`); h.append(...whint.map((x) => document.createTextNode(x.text || ''))); (c.actions.querySelector('.ut-run-hint') || denyW).after(h); } // r7: TEXT nodes
      { const last = [...c.actions.querySelectorAll('.iw-act-exit')].pop(); if (last && acts.some((a) => a.endsWith('-alone'))) last.after(mk('span', 'ut-team-line', t(teamWordsOf(it).line.key))); }   // …and under the answers, what the first of the two opens
      c.sig.actions = actSig;
    }
    // the verdict's sentence sits under the box — or, with no box, where the box would be
    // (a helper's ask is answered on its card, a job item in the job panel: itemView's `why`)
    if (!v.reply.show) { if (c.why.parentNode !== c.el) c.el.insertBefore(c.why, c.actions); }
    else if (c.why.parentNode !== c.reply) c.reply.prepend(c.why); // above the box (lane inbox-reply-dead-session)
    // r10866 (A PRESS SAYS WHAT IT SAW): the copy THIS paint drew — the pane's every press acts on it and carries its digest
    c.drawn = it; if (it.rowShown) c.el.dataset.shown = it.rowShown; else delete c.el.dataset.shown;
    const mvW = model.movedOf(it.id) ? model.movedWords(it.id) : '';
    if (c.moved.textContent !== mvW) c.moved.textContent = mvW;
    c.moved.style.display = mvW ? '' : 'none';
    patchBoardPane();
    patchLivePane();
  };
  const stash = (c) => { if (c && c.ta) { if (c.ta.value) model.drafts.set(c.id, c.ta.value); else model.drafts.delete(c.id); } };

  // ── THE RENDER (every snapshot, every change of tab / scope / filter / selection) ──
  function render() {
    // verify-r6 V1: the pane's item changed ⇒ its Allow starts its ARM_MS now
    if (st.selected !== st.armId) { st.armId = st.selected; st.armAt = performance.now(); }
    const todos = model.todos;
    if (model.loaded) {
      // STABLE ORDER WHILE OPEN (inc-mtw02kbq-kj96, the popup's rule): append-only until the next open
      st.layout = st.layout ? nextLayout(st.layout, todos) : openLayout(sortGroups(todos.open));
      applyPending();
    }
    const layout = st.layout || { groups: [] };
    const inPlace = new Set(layout.groups.flatMap((g) => g.ids));
    const { action, notices } = splitNotices(entriesFor(layout, todos).map((g) => [g.key, g.entries, g.openCount]));
    const keys = st.scopeKey ? model.keysFor(st.scopeKey) : null;
    const scoped = (entries) => scopeRows(entries, { sessionKey: keys, query: st.query, tab: st.tab, textOf });
    const tailAll = todos.resolved.filter((i) => !inPlace.has(i.id)).map((item) => ({ item, resolved: true, tail: true, notice: isNotice(item), key: item.sessionKey }));
    const tailRowsIn = scoped(tailAll);
    st.tailIds = new Set(tailRowsIn.map((e) => e.item.id));
    // the groups this tab shows, each [key, label, entries]
    let groups;
    if (st.tab === 'notices') {
      const ns = scoped(notices.map((e) => ({ item: e.item, resolved: e.resolved, notice: true, key: e.key })));
      const gs = noticeGroups(ns, 'all', { prev: st.noticeOrder });
      st.noticeOrder = gs.map((g) => g.origin);
      groups = gs.map((g) => ['origin:' + g.origin, t(g.label), g.entries]);
    } else {
      groups = [];
      for (const [key, entries] of action) {
        const es = scoped(entries.map((e) => ({ ...e, key, notice: false })));
        if (es.length) groups.push([key, model.nameFor(key, es.map((e) => e.item)), es]);
      }
    }
    if (st.selected && tailRowsIn.some((e) => e.item.id === st.selected)) st.tailOpen = true;
    const main = groups.flatMap((g) => g[2]);
    st.display = [...main, ...(st.tailOpen ? tailRowsIn : [])];
    if (model.loaded) st.selected = holdSelection(st.display, st.selected);
    // the groups, keyed by data-key (rebuilt only when the tab changes the kind of group)
    if (groupsBox.dataset.tab !== st.tab) { groupsBox.replaceChildren(); groupsBox.dataset.tab = st.tab; }
    const gExisting = new Map([...groupsBox.children].map((c) => [c.dataset.key, c]));
    let gPrev = null;
    for (const [key, label, entries] of groups) {
      let g = gExisting.get(key);
      if (g) gExisting.delete(key); else g = groupEl(key);
      const slot = gPrev ? gPrev.nextElementSibling : groupsBox.firstElementChild;
      if (g !== slot) groupsBox.insertBefore(g, slot);
      gPrev = g;
      const head = g.firstElementChild;
      const nm = head.querySelector(':scope > .iw-group-name');
      if (nm.textContent !== label) nm.textContent = label; // TEXT
      const n = head.querySelector(':scope > .iw-group-n');
      const open = String(entries.filter((e) => !e.resolved).length);
      if (n.textContent !== open) n.textContent = open;
      const dot = head.querySelector(':scope > .ut-live-dot');
      if (dot) model.patchDot(dot);
      reconcileList(g, entries, head);
    }
    for (const g of gExisting.values()) g.remove();
    // the resolved tail, folded behind its head unless opened (or it holds the selection)
    tail.style.display = tailRowsIn.length ? '' : 'none';
    const th = t('Recently resolved') + ` (${tailRowsIn.length})`;
    if (tailHead.textContent !== th) tailHead.textContent = th;
    tailHead.setAttribute('aria-expanded', String(st.tailOpen));
    reconcileList(tailRows, st.tailOpen ? tailRowsIn : [], null);
    // the empty hint
    // the empty hint names WHY the list is empty — under a session scope "nothing needs you" would be a lie (verify round)
    const emptyTxt = !model.loaded ? t('Loading…')
      : main.length ? ''
      : heldWords(todos) ? heldWords(todos)   // B-44f3: the list could not be read — said, never «nothing»
      : st.query ? t('No matches')
      : st.scopeKey ? (st.tab === 'notices' ? t('No notices for this session.') : t('No open items for this session.'))
      : st.tab === 'notices' ? t('No notices right now.')
      : t('Nothing needs you right now. Agents file items here with vibespace-ask when they need a decision or input.');
    if (listEmpty.textContent !== emptyTxt) listEmpty.textContent = emptyTxt;
    listEmpty.style.display = emptyTxt ? '' : 'none';
    // the tab counts over the open items in scope
    const inScope = keys ? todos.open.filter((i) => keys.includes(i.sessionKey)) : todos.open;
    patchTabs(inScope);
    patchReadAll(st.tab === 'notices' ? noticeReadAll(main, 'all') : null);
    patchScope();
    const selRow = st.selected ? list.querySelector(`.iw-row[data-id="${CSS.escape(st.selected)}"]`) : null;
    if (selRow) list.setAttribute('aria-activedescendant', selRow.id); else list.removeAttribute('aria-activedescendant');
    if (st.mode === 'single' && root.dataset.view === 'item' && !st.selected) root.dataset.view = 'list';
    renderPane();
    armRead();
  }

  // ── A NOTICE IS READ BY READING IT (lane inbox-fyi-mark-all): one that asks nothing (PURE readOnSight) shown in the
  // pane NOTICE_READ_MS — the page visible, the window the one the person is in (focus inside it: a window left open
  // behind others whose selection fell onto a notice that just arrived reads nothing), the pane showing — or left by
  // ‹ back is marked done, the same status write as Mark done (kept for the keyboard); the selection stays where the
  // reader is. One clock, for the selected id.
  let readClock = null, readFor = null;
  // 主开发 r11067 T4 — the copy a read nobody pressed FAILED on (any failure: moved, the hub not reached, refused): that copy is not
  // read again — the read arms again only on the copy as redrawn (a list read again: the hub back, the item refiled), never on a clock
  let readFailed = null;
  const paneOnScreen = () => root.isConnected && root.clientWidth > 0 && document.visibilityState === 'visible' && root.contains(document.activeElement) && (st.mode === 'split' || root.dataset.view === 'item');
  function armRead() {
    const it = st.selected ? model.byId(st.selected) : null;
    const want = it && readOnSight(it) && paneOnScreen() ? it.id : null;
    if (want && readFailed && readFailed.id === want && st.cur && st.cur.id === want && st.cur.drawn === readFailed.drawn) { if (readFor === want) { clearTimeout(readClock); readClock = null; readFor = null; } return; }   // r11067 T4: the failed copy, not redrawn
    if (want === readFor) return; // the same notice still on screen: its clock runs on (a broadcast does not restart it)
    clearTimeout(readClock); readClock = null; readFor = want;
    if (want) readClock = setTimeout(() => { readClock = null; const cur = model.byId(want), drawn = st.cur && st.cur.id === want ? st.cur.drawn : null; if (st.selected === want && cur && readOnSight(cur) && paneOnScreen()) model.setStatus(want, 'done', { shown: st.cur && st.cur.id === want ? st.cur.el.dataset.shown || null : null, quiet: true }).then((ok) => { if (!ok) { readFailed = { id: want, drawn }; if (readFor === want) readFor = null; } }); else readFor = null; }, NOTICE_READ_MS);   // r10866: the notice as the pane drew it — r11006 R1: a read nobody pressed says nothing on a refusal and arms again on the copy as redrawn
  }
  /** ‹ back from a notice that asks nothing: it was read — marked at once, whatever its clock says. */
  const readOnBack = () => {
    const it = st.cur ? model.byId(st.cur.id) : null;
    if (!it || !readOnSight(it)) return;
    clearTimeout(readClock); readClock = null; readFor = it.id;
    model.setStatus(it.id, 'done', { shown: st.cur.el.dataset.shown || null, quiet: true });   // r10866: the notice as the pane drew it — r11006 R1: no line of a press nobody made
  };
  /** «Mark all read»: the ids the last render listed, ONE request (THE model's verb — the Undo toast is its). */
  const readAllPress = async () => {
    const ids = st.readIds.slice();
    if (!ids.length || readAll.dataset.busy === '1') return;
    readAll.dataset.busy = '1'; readAll.disabled = true; readAll.setAttribute('aria-busy', 'true'); readAll.classList.add('ut-working');   // r10911
    await model.readNotices(ids, { shown: st.readShown || null, head: 'window-notices' });   // r10866: what the render that listed them drew — r11006 R4: its own head
    delete readAll.dataset.busy; readAll.removeAttribute('aria-busy'); readAll.classList.remove('ut-working');
    render();
  };

  /** Keyboard focus where the user is: the list, or — one pane showing the item — the pane. */
  const focusHome = () => { if (st.mode === 'single' && root.dataset.view === 'item') pane.focus({ preventScroll: true }); else list.focus({ preventScroll: true }); };
  // ── selection + the mail-client rule ──
  const select = (id, { reveal = true, show = false } = {}) => {
    if (st.cur && st.cur.id !== id) stash(st.cur);
    st.selected = id;
    if (show && st.mode === 'single') root.dataset.view = 'item';
    render();
    if (reveal) list.querySelector(`.iw-row[data-id="${CSS.escape(id)}"]`)?.scrollIntoView({ block: 'nearest' });
  };
  /** THIS client resolved `id` (Done / Dismiss / a reply that resolved it): the selection moves on. */
  const advance = (id) => {
    if (st.selected !== id) return;
    const next = nextSelection(st.display, id);
    st.selected = next;
    if (!next && st.mode === 'single') root.dataset.view = 'list';
    render();
    if (next) list.querySelector(`.iw-row[data-id="${CSS.escape(next)}"]`)?.scrollIntoView({ block: 'nearest' });
    focusHome();
  };
  const step = (delta) => {
    const ids = st.display.map((e) => e.item.id);
    if (!ids.length) return;
    const at = ids.indexOf(st.selected);
    const k = at < 0 ? 0 : Math.max(0, Math.min(ids.length - 1, at + delta));
    if (ids[k] !== st.selected) select(ids[k]);
  };

  // ── the verbs (THE model's; the same routes the popup calls) ──
  // 主开发 r11006 THE MUST — ONE DOOR FOR A REPLY'S SEND in this window (the Enter key, the Reply button, a chip): while a reply of
  // this item is in flight a second send does nothing; its working state lasts until THIS send's own end
  const sendReply = (text, opts = {}) => {
    const c = st.cur;
    if (!c) return Promise.resolve(false);
    if (model.isWorking(c.id, 'reply')) return Promise.resolve(false);
    return model.trackWorking(c.id, 'reply', sendReplyNow(c, text, opts));
  };
  const sendReplyNow = async (c, text, { chip = false } = {}) => {
    const body = String(text || '').trim();
    const pics = chip ? [] : (model.pictures.get(c.id) || []);   // B-51dd: the box's pictures ride its send (an option chip sends its label only)
    if (!body && !pics.length) return;
    const it = model.byId(c.id);
    if (!it) return;
    const wasOpen = it.status === 'open';
    patchLivePane();
    const held = chip ? (model.pictures.get(c.id) || []).length : 0;   // B-51dd: an option chip sends its label only — said, when the box holds pictures
    const shown = c.el.dataset.shown || null;   // r10866: what the pane drew
    const ok = await (pics.length ? model.postReply(c.id, body, { pictures: pics, shown }) : held ? model.postReply(c.id, body, { shown, sentToast: t('{label} sent — the {n} picture(s) in the reply box were not sent', { label: body, n: held }) }) : model.postReply(c.id, body, { shown }));
    const late = ok && !wasOpen && st.cur === c, here = late && root.contains(document.activeElement);   // row B-5418: it went out after its question was over: the box has done its work, and the caret that stands in it holds it no longer
    if (ok && !chip && st.cur === c) { c.ta.value = ''; c.pics.draw(); if (late) c.ta.blur(); }
    patchLivePane();
    if (ok && wasOpen) advance(c.id);
    else if (here) focusHome();
  };
  const act = async (act0, id, drawnRow = null) => {
    const alone = act0.endsWith('-alone'), a = alone ? act0.slice(0, -6) : act0;   // row B-5418: the same answer, for nobody else of its team
    // r10866 (A PRESS SAYS WHAT IT SAW): a press acts on the copy its row or pane DREW and carries its digest — never the list read again
    const d = drawnRow || (st.cur && st.cur.id === id ? { item: st.cur.drawn, shown: st.cur.el.dataset.shown || null } : null);
    const it = d && d.item ? d.item : null, shown = d ? d.shown : null;
    if (!it) return;
    if (a === 'reply') {
      // an empty box: the button puts the cursor where the reply goes instead of doing nothing (verify round)
      const txt = st.cur ? st.cur.ta.value : '';
      if (st.cur && (model.pictures.get(st.cur.id) || []).length) return sendReply(txt);   // B-51dd: a picture alone is a reply — r11006: awaited (the button works until the send ends)
      if (!String(txt).trim()) { if (st.cur && !st.cur.ta.disabled) st.cur.ta.focus(); return; }
      return sendReply(txt);   // r11006: awaited — the Reply button's working state lasts until the send's own end
    }
    if (a === 'copy') {
      // a previewed detail is loaded whole first (a failed load is said, and what the pane holds is copied)
      const { error } = await model.ensureDetail(id);
      if (error) showToast(t('Could not load the rest of the text: {why}', { why: error }), { type: 'error' });
      const cur = model.byId(id) || it;
      copyText(itemView(cur, { t, words: model.wordsOf(cur), detail: model.recordOf ? model.recordOf(cur) : model.detailOf(cur) }).copy); showToast(t('Copied')); return;   // r3 (lane owner-press-attended): the RECORD — a fold said whole
    }
    if (a === 'producer') { model.runAction(it); return; }
    if (a === 'door') { model.jump(it.sessionKey, it); return; } // lane ui-needs-a-button pick 6: the door its row declares (the Outbox)
    if (a === 'app-install' || a === 'app-retry') {
      // design 009: a card's Install runs on this click — a pane shown a moment ago is not a press on what the user read
      if (it.card && a === 'app-install') { const pv = pressVerdict({ since: st.armId === id ? st.armAt : null, now: performance.now() }); if (!pv.ok) { showToast(t('That Install moved under the pointer just now — read it, then press it again')); return; } }
      model.runAction(it, 'install'); return;
    }
    if (a === 'app-open') { model.runAction(it, 'open'); return; }
    if (a === 'more') {
      // design 009: the card's ⋯ — Reply (opens the box), Mark done, Ignore (both decline it), Copy, Clear content…
      const b = st.cur && st.cur.actions.querySelector('[data-act="more"]');
      const r = b ? b.getBoundingClientRect() : { left: 0, bottom: 0 };
      const rs = model.replyState(it);
      showContextMenu(r.left, r.bottom, [
        ...(rs.show && it.status === 'open' ? [{ label: t('Reply'), action: () => { st.replyOpen = id; renderPane(); if (st.cur && !st.cur.ta.disabled) st.cur.ta.focus(); } }] : []),
        { label: t('Mark done'), action: () => act('done', id, d) },   // r10866: the copy the menu's pane drew
        { label: tc('inbox', 'Dismiss'), action: () => act('dismiss', id, d) },
        { label: t('Copy'), action: () => act('copy', id, d) },
        ...model.menuFor(id),
      ]);
      return;
    }
    if (a === 'channel-reauth') { await model.runAction(it); return; } // lane channel-names-readable: the dialog opens; the engine resolves the item
    if (a === 'desktop-app-show') { if (await model.runAction(it)) advance(id); return; } // lane app-display-notify-sink: the window raised resolves the item
    if (a === 'endprop-go' || a === 'endprop-keep' || a === 'endprop-save') {
      // lane login-request-card (piece 3b): what the pane's card shows ticked — a pane shown (or redrawn) a moment ago is not a press on what the user read
      const pv = pressVerdict({ since: st.armId === id ? st.armAt : null, now: performance.now() });
      if (!pv.ok) { showToast(t('That button moved under the pointer just now — read it, then press it again')); return; }
      const pane = st.cur && st.cur.id === id ? st.cur.proposal.querySelector('.ut-proposal-card') : null;
      const { go, terminate, wakeTicks, grant, drawn } = proposalPressOf(pane, a === 'endprop-go' ? 'terminate' : a === 'endprop-save' ? 'save' : 'keep');
      if (go && !terminate.length) { showToast(t('Tick the conversations to terminate first')); return; }
      if (await model.runAction(it, 'proposal', { terminate, wakeTicks, drawn, ...(grant ? { grant } : {}) })) advance(id);
      return;
    }
    if (a === 'browser-grant') {
      // lane controls-that-lie: the grant an ask names, performed — a pane shown a moment ago is not a press on what the user read
      const pv = pressVerdict({ since: st.armId === id ? st.armAt : null, now: performance.now() });
      if (!pv.ok) { showToast(t('That button moved under the pointer just now — read it, then press it again')); return; }
      if (await model.runAction(it, 'grant', { itemShown: shown, alone })) advance(id);   // r10869: the item's door asked first
      return;
    }
    if (a === 'setting-press') {
      // lane setting-doors pick 2: the change an ask proposes, in ONE press — a pane shown (or a button reworded) a moment ago is not a press on what the user read
      const pv = pressVerdict({ since: st.armId === id ? st.armAt : null, now: performance.now() });
      if (!pv.ok) { showToast(t('That button moved under the pointer just now — read it, then press it again')); return; }
      const b = st.cur && st.cur.id === id ? st.cur.actions.querySelector('[data-act="setting-press"]') : null;
      if (await model.runAction(it, 'setting', { shown: b ? b.dataset.shown : undefined, itemShown: shown })) advance(id);   // r10866: the item judged before the value
      return;
    }
    if (a.startsWith('btn:') && (btnOf(it, a) || {}).armed && !pressVerdict({ since: st.armId === id ? st.armAt : null, now: performance.now() }).ok) { showToast(t('That button moved under the pointer just now — read it, then press it again')); return; }   // .468: the next account's question stands where this one's was answered
    if (a.startsWith('btn:')) { const b = btnOf(it, a); if (b && await model.runAction(it, b.answer) && b.door !== 'jump' && b.door !== 'connect') advance(id); return; }   // B-8edd: a door that opens a dialog keeps the item selected   // a row's declared button (lane queued-is-not-woke)
    if (a === 'browser-restart') { if (await model.runAction(it)) advance(id); return; } // lane browser-unresponsive: THE model's verb (the server resolves the item)
    if (CHECK_AGAIN_TYPES.includes(a)) { if (await model.runAction(it)) advance(id); return; } // B-0b8c + lane cli-self-measure: one check now — an answer withdraws the item server-side
    if (a === 'app-reject') { if (await model.runAction(it, 'reject')) advance(id); return; }
    if (a === 'clear') { model.clearContent(id); return; } // the store's broadcast repaints the pane (and drops this button)
    if (a === 'proposal-approve' || a === 'proposal-reject') {
      // lane browser-propose: an Approve on a pane shown a moment ago is not a press on what the user read (the exit ask's V1 rule)
      if (a === 'proposal-approve') { const pv = pressVerdict({ since: st.armId === id ? st.armAt : null, now: performance.now() }); if (!pv.ok) { showToast(t('That Approve moved under the pointer just now — read it, then press it again')); return; } }
      if (await model.runAction(it, a === 'proposal-approve' ? 'approve' : 'reject', { alone })) advance(id);
      return;
    }
      if (a === 'hub-once' || a === 'hub-always' || a === 'hub-deny' || a === 'auto-always' || a === 'pool-always' || a === 'pool-bound-always' || a === 'shape-always' || a === 'shape-window' || a === 'grant-8h' || a === 'grant-standing' || a === 'words-allow' || a === 'job-allow' || a === 'team-allow') {
      // lane hub-act-ask: the same arm as every Allow (a pane shown ARM_MS ago or less is not the one the user read)
      if (a !== 'hub-deny') { const pv = pressVerdict({ since: st.armId === id ? st.armAt : null, now: performance.now() }); if (!pv.ok) { showToast(t('That Allow moved under the pointer just now — read it, then press it again')); return; } }
        const reachPick = st.cur && st.cur.id === id ? st.cur.reach.querySelector('input:checked') : null;   // lane key-instance-scope: the pane's picked reach rides an automation answer
        if (await model.runAction(it, a === 'auto-always' || a === 'pool-always' || a === 'pool-bound-always' || a === 'shape-always' ? 'always' : a === 'shape-window' ? 'window' : a === 'grant-8h' ? '8h' : a === 'grant-standing' ? 'standing' : a === 'words-allow' || a === 'job-allow' || a === 'team-allow' ? 'allow' : a.slice(4), { ...(reachPick ? { reach: reachPick.value } : {}), alone })) advance(id);
      return;
    }
    if (a === 'secret-paste') { showSecretPasteDialog(model, it, { words: model.wordsOf(it), detail: model.detailOf(it) }); return; }   // lane vault-paste-request: the box as a dialog (the store resolves the item — the pane follows)
    if (a === 'secret-deny') { if (await model.runAction(it, 'deny')) advance(id); return; }
    if (a === 'exit-allow' || a === 'exit-deny') {
      // verify-r6 V1: Allow advances to the next item, whose pane shows Allow in the same place — a press on a pane
      // shown ARM_MS ago or less is not a press on what the user read (a double-click allowed the next ask unseen)
      if (a === 'exit-allow') { const pv = pressVerdict({ since: st.armId === id ? st.armAt : null, now: performance.now() }); if (!pv.ok) { showToast(t('That Allow moved under the pointer just now — read it, then press it again')); return; } }
      if (await model.runAction(it, a === 'exit-allow' ? 'allow' : 'deny')) advance(id);
      return;
    }
    if (a === 'reopen') { await model.setStatus(id, 'open', { shown }); return; }
    if (a === 'done' || a === 'dismiss' || a === 'hide') { if (await model.setStatus(id, a === 'done' ? 'done' : 'dismissed', { shown })) advance(id); } // r3: Hide = the store's hide (a pointer's 'dismissed' by the person)
  };

  // ── events (all bound to this window's life: the listener controller's signal) ──
  root.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.classList && e.target.classList.contains('fy-link')) { e.preventDefault(); e.target.click(); } });
  root.addEventListener('click', (e) => {
    // lane foryou-attachments: a chip (THE one artifact door) / a link in the words (the asker's cwd on its host)
    const fy = e.target.closest('.ut-art, .fy-link');
    if (fy && st.cur && st.cur.el.contains(fy)) {
      e.preventDefault();
      const it = model.byId(st.cur.id);
      if (it) { if (fy.classList.contains('ut-art')) model.openArtifact(it, Number(fy.dataset.ai)); else model.openLink(it, fy.dataset.fy, fy.dataset.ref, { x: e.clientX, y: e.clientY, el: fy }); }
      return;
    }
    // A NAVIGATION IS A NEW VIEW (verify round): a tab or scope switch re-sorts the list like an open
    // does (a row resolved here leaves its slot for the tail, a newer urgent group rises) — the
    // append-only slots (inc-mtw02kbq-kj96) hold only BETWEEN navigations, where the pointer rests
    const tb = e.target.closest('.iw-tab');
    if (tb) { if (tb.dataset.tab !== st.tab) { st.tab = tb.dataset.tab; st.noticeOrder = null; st.layout = null; render(); } return; }
    const sb = e.target.closest('.iw-scope-btn');
    if (sb) { st.scopeKey = sb.dataset.scope === 'all' ? null : (sb.dataset.key || null); st.layout = null; render(); return; }
    if (e.target.closest('.iw-tail-head')) {
      // closing the tail while one of its rows is selected: the selection moves to the first open row
      // (render re-opens the tail around a selected tail row — the head was a dead control otherwise)
      if (st.tailOpen && st.selected && st.tailIds.has(st.selected)) st.selected = null;
      st.tailOpen = !st.tailOpen; render(); return;
    }
    if (e.target.closest('.iw-read-all')) { readAllPress(); return; }
    if (e.target.closest('.iw-back')) { readOnBack(); root.dataset.view = 'list'; armRead(); list.focus({ preventScroll: true }); return; }
    const row = e.target.closest('.iw-row');
    if (row) { select(row.dataset.id, { reveal: false, show: true }); focusHome(); return; }
    const c = st.cur;
    if (!c || !c.el.contains(e.target)) return;
    if (e.target.closest('.iw-sess')) { const it = model.byId(c.id); if (it) model.jump(it.sessionKey, it); return; }
    const opt = e.target.closest('.iw-opt');
    if (opt) {
      const it = c.drawn;   // r10866: the label THIS pane drew — the drawn copy's option at its index, never the list's now
      const label = it ? model.optionsFor(it)[Number(opt.dataset.idx)] : null; // lane foryou-honest: explicit, else the detail's parsed option
      if (label && !opt.disabled) sendReply(label, { chip: true });   // r11006: the reply's ONE door tracks it
      return;
    }
    const b = e.target.closest('.iw-act');
    if (b && !b.disabled) { const k = controlKey(b); if (!model.isWorking(c.id, k)) model.trackWorking(c.id, k, act(b.dataset.act, c.id)); }   // r10911: it says it works until its answer
  }, { signal });
  // A ROW'S / THE ITEM'S MENU (right-click; a touch long-press is a contextmenu too): "Clear content…"
  // (2026-09-28) through THE model's verb — the one confirm dialog; the store's broadcast repaints
  // the row and the pane in place. The reply box keeps its own native menu.
  root.addEventListener('contextmenu', (e) => {
    if (e.target.closest('.iw-reply')) return;
    if (fyLinkMenu(e)) return;   // lane login-request-card piece 1: a link of the scheme in the words — «Go» · «Copy link»
    const row = e.target.closest('.iw-row');
    const id = row ? row.dataset.id : (st.cur && st.cur.el.contains(e.target) ? st.cur.id : null);
    const items = id ? model.menuFor(id) : [];
    if (!items.length) return;
    e.preventDefault(); e.stopPropagation();
    showContextMenu(e.clientX, e.clientY, items);
  }, { signal });
  list.addEventListener('keydown', (e) => {
    if (e.target !== list || e.isComposing) return;
    if (e.key === 'ArrowDown' || e.key === 'j') { e.preventDefault(); step(1); }
    else if (e.key === 'ArrowUp' || e.key === 'k') { e.preventDefault(); step(-1); }
    else if (e.key === 'Enter' && st.selected) {
      e.preventDefault();
      if (st.mode === 'single') root.dataset.view = 'item';
      const c = st.cur;
      if (c && c.reply.style.display !== 'none' && !c.ta.disabled) c.ta.focus();
      else pane.focus({ preventScroll: true });
    }
  }, { signal });
  pane.addEventListener('keydown', (e) => {
    const ta = e.target.closest?.('.iw-reply-input');
    if (!ta) return;
    if (e.key === 'Escape' && !e.isComposing) {
      // Esc in the box returns to the list (the text stays); nothing above it closes
      e.preventDefault(); e.stopPropagation();
      if (st.mode === 'single') root.dataset.view = 'list';
      list.focus({ preventScroll: true });
      return;
    }
    // Enter / Ctrl+Enter / Cmd+Enter send; Shift+Enter is a newline; an IME composition's Enter is the IME's
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); sendReply(ta.value); }
  }, { signal });
  pane.addEventListener('input', (e) => {
    const ta = e.target.closest?.('.iw-reply-input');
    if (ta && st.cur && st.cur.ta === ta) { if (ta.value) model.drafts.set(st.cur.id, ta.value); else model.drafts.delete(st.cur.id); }
  }, { signal });
  // row B-5418: the hand left the box of a question that is over: an empty one goes (behind the press that took the hand away, or its button would move from under it)
  pane.addEventListener('focusout', (e) => { const c = st.cur; if (c && c.reply.contains(e.target)) setTimeout(() => { if (st.cur === c && root.isConnected) patchLivePane(); }, 300); }, { signal });
  filter.addEventListener('input', () => { st.query = filter.value; render(); }, { signal });
  filter.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && filter.value) { e.preventDefault(); e.stopPropagation(); filter.value = ''; st.query = ''; render(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); list.focus({ preventScroll: true }); if (!st.selected) step(1); }
  }, { signal });

  // ── one pane or two (PURE paneMode over the MEASURED width; the phone is always narrow) ──
  const touch = !!app.isTouch;
  const applyMode = () => {
    const m = paneMode(root.clientWidth, { touch });
    if (!m) return; // unmeasured (minimized / hidden): keep the mode
    const view = viewAsMeasured({ mode: m.mode, was: st.mode, view: root.dataset.view, asked: st.asked, selected: st.selected }), here = root.contains(document.activeElement);
    st.measured = true; st.asked = null;
    if (m.mode !== st.mode) {
      st.mode = m.mode;
      root.classList.toggle('iw-single', m.mode === 'single');
    }
    if (root.dataset.view !== view) { root.dataset.view = view; if (here && view === 'item') focusHome(); }   // (the list that had the keyboard is not drawn any more)
    const px = m.rowMin ? m.rowMin + 'px' : '';
    if (root.style.getPropertyValue('--iw-row-min') !== px) { if (px) root.style.setProperty('--iw-row-min', px); else root.style.removeProperty('--iw-row-min'); }
    armRead(); // a window shrunk to one pane showing the list (or minimized) is no longer reading the notice
  };
  let ro = null;
  if (typeof ResizeObserver === 'function') {
    ro = new ResizeObserver(() => applyMode());
    ro.observe(root);
    signal?.addEventListener('abort', () => { try { ro.disconnect(); } catch {} });
  }
  winInfo.onResize = applyMode;

  // ── live: the store, the live facts, the board statuses (subscriptions end with the window) ──
  model.on('todos', () => render(), { signal });
  model.on('live', () => {
    for (const dot of groupsBox.querySelectorAll('.ut-live-dot')) model.patchDot(dot);
    patchLivePane();
  }, { signal });
  model.on('status', () => patchBoardPane(), { signal }); // chips only, never a row (the popup's chunk-4 rule)
  document.addEventListener('visibilitychange', () => armRead(), { signal }); // a hidden page reads nothing: the clock stops, and starts afresh on return
  root.addEventListener('focusin', () => armRead(), { signal }); // the person came into the window: the notice shown starts being read
  root.addEventListener('focusout', () => setTimeout(armRead, 0), { signal }); // …and left it (activeElement settles after the event)
  signal?.addEventListener('abort', () => { stash(st.cur); if (st.cur) st.cur.pics.dispose(); clearTimeout(readClock); });   // the window closed: its pane's box leaves the picture registry

  /** The door for an OPEN window (a user's ⤢ / menu): select the item, apply the scope, re-sort (a new open). */
  const show = ({ itemId: id = null, sessionKey: key = null, scope = null } = {}) => {
    if (key) st.scopeKey = key;
    else if (scope === 'all') st.scopeKey = null; // lane foryou-honest (P3-7): the tray head's ⤢ = the tray's scope, never the one another device left
    if (id) { st.pendingItem = id; st.byDoor = true; }
    st.layout = null; // every door is an OPEN: the list re-sorts (the popup's rule; a window kept open all day would never re-sort otherwise)
    render();
    if (id) list.querySelector(`.iw-row[data-id="${CSS.escape(id)}"]`)?.scrollIntoView({ block: 'nearest' });
    if (!syncId) list.focus({ preventScroll: true });
  };
  winInfo._inbox = { show, get state() { return { tab: st.tab, scopeKey: st.scopeKey, query: st.query, selected: st.selected, mode: st.mode, view: root.dataset.view, tailOpen: st.tailOpen }; } };
  applyMode();
  render();
  if (itemId) list.querySelector(`.iw-row[data-id="${CSS.escape(itemId)}"]`)?.scrollIntoView({ block: 'nearest' });
  if (!syncId) setTimeout(() => { if (root.isConnected && !root.contains(document.activeElement)) list.focus({ preventScroll: true }); }, 0);
  return winInfo;
}

registerWindowType({
  type: 'inbox', label: 'For you', singleton: true, icon: ICON,
  action: 'openInbox',
  replay: (app, spec, { syncId } = {}) => app.openInbox({ itemId: spec && spec.itemId, sessionKey: spec && spec.sessionKey, syncId }),
});
/** ⚙ Communication ▸ For you… — the whole inbox as a window (§9 entry point d). */
registerMenuItem({
  menu: 'gear', parent: 'comm', order: 5, icon: ICON, // under Communication ▸ (gear-menu.js head 'comm'; this 5 · Channels 10 · Outbox 20)
  label: () => t('For you…'),
  run: (c) => c.app.openInbox(),
});
