import { UI_ICONS } from './icons.js';
import { escHtml, copyText, showConfirmDialog, stripCwdHostLabel, taskGroupColor, askInit, fetchJson, showToast, showContextMenu, statusListHeldWords, heldWordsOf } from './utils.js';
import { lineWords } from './folder-ask.js';
import { clearRecords, isCleared, clearedText } from './record-clear-ui.js'; // "Clear content…" (2026-09-28): a status entry's menu + the cleared sentence
import { SESSION_STATE_META, SESSION_URGENCY_META } from './sidebar-tasks.js';
import { capsOf as hubCapsOf } from '../backend-caps.js';   // the hub's own row of a program
import { getBackendMeta, uiRow, terminalOnly, getAgentKindMeta, getAgentRoleLabel, responseStyleCaps, responseStyleOrigin, spawnValueOrigin, effortDisplay, composerSendModes, notificationDeliveryFor, worktreeCapsFor, worktreePick, permissionRulesCaps, billingRow, hasEffortMenu, backendFeatureCaps, accountBound, memberBound } from './agent-meta.js';
import { heldWho } from '../resume-account.js';
import { oatDeadFor, oatExpiredBy } from '../login-expiry.js'; // B-8703 follow: ONE verdict + ONE last day (the server's)
import { loadInto, renderInto, ruleAddedNote } from './permission-rules-view.js';
import { t, tc, deviceLocale } from './i18n.js';
import { stampAt as when, stampAt as whenAt } from './page-time.js';
import { valueWord } from './value-words.js'; // lane ui-language: an unknown board state is shown through the door too
import { needLine, needDoorButton, settingsDoor } from './need-line.js'; // lane ui-needs-a-button (task-groups-15): a need + its door on one line
import { techFold } from './plain-words.js'; // lane ui-plain-words: the mechanics under ONE fold
import { sayingOf } from './terminal-says-view.js'; // row B-1c52: a terminal's own word on the «Now» line
import { maskedNoteOf } from './foryou-links.js'; // lane mask-value-shape: a link a belt masked inside says so (THE note, one rule with For you)
import { placementNote } from './pool-priority-model.js'; // 2026-09-28 (PURE)
import { poolMarkRefusalWords, boundPickWords, poolSelectChange } from './account-wall-words.js'; // B-4373 unit C: the Pool row's refusals (PURE)
import { registerOpenAction } from './window-types.js';
import { asksByItself, owe, owesAsk } from './late-focus.js'; // row B-0577: a window a layout laid again asks by itself until the person acts in it
import { notLookedWords } from './reader-words.js';
import { tickBack } from './person-input.js'; // row B-5418: a tick that the hub refused goes back
import { metaChanged } from '../task-delta.js'; // PURE (lane task-group-fanout): did a tasks-updated delta move anything but a log
import { ownedJobsView } from '../job-model.js'; // B-70f9 ② (PURE): the jobs this conversation owns, attention first
import { liveIdOf } from '../task-membership.js'; // PURE (row B-34bd): a row's live session
import { savedMode } from '../saved-mode.js'; // PURE CJS (row B-4e07): the mode a conversation starts in
import { btn as textBtn, icon as uiIcon } from './channel-chrome.js'; // the house text button (`mounts-btn`) and the tree's own icons
import { urgentRow } from './urgent-line.js'; // row B-8c64: what it and its jobs called urgent today, and the person's press
import { idThereWords } from './id-there-words.js'; // row B-8656 (PURE): why a terminal on a paired machine shows no conversation
import { agentUpdateDoor } from './agent-update-door.js'; // …and the way out where its machine's agent is too old to say it
import { cpuPriorityWords } from './cpu-priority-words.js'; // B-460d (PURE): the CPU priority the conversation started at
import { mountMayUse } from './may-use-section.js'; // unit what-it-may-use: «What it may use» — every door, by what (GET /api/may-use)
import { pressHold } from './may-use-rows.js'; // row B-604a: the window is not drawn anew under a person's press
import { switchModel as filesSwitchModel, restartDoorWords } from './file-checkpoints-words.js'; // PURE (row B-437e U1): «Rewinding files», the switch's words
import { keptAccountOf } from './stopped-why.js'; // r11158: the account a bound conversation's row names (its holder)
import { heldAccountNote, modelStaysNote } from './resume-account-bar.js'; // r11177 K1: THE note of a conversation that lives under one account · row B-206b: …of a model that does not go along
import { badgeTail } from './account-tails.js'; // B-ba7d: the badge carries no key tail — the person's read does (by account id)
import { nameOfConv } from '../session-name.js';   // what a conversation is called, in every place

/** 2026-09-27: how many browser sessions a conversation has, per ask (the window re-renders on every broadcast, so the
 *  count is remembered here and re-asked at most every 15 s; the row appears once the answer says there are some). */
const browserSessionCounts = new Map(); // query → { n, at, busy }
function browserSessionsAsk(s) {
  const q = new URLSearchParams();
  if (s.status === 'live' && s.webuiId && !s.host) q.set('sessionId', s.webuiId);
  const conv = s.backendSessionId || s.claudeSessionId || s.sessionId || '';
  if (conv && !s.host) q.set('conversation', conv);
  if (/^bk-[0-9a-f]{8}$/.test(String(s.browserKey || ''))) q.set('browserKey', s.browserKey);
  return [...q.keys()].length ? q.toString() : '';
}
/** B-70f9 ②: the Background Work jobs this conversation owns — asked like the browser sessions (memoised per
 *  conversation, re-asked at most every 15 s, `onChange` only when the list moved). */
const ownedJobsMemo = new Map(); // conversation id → { rows, at, busy, key }
// G2 (for-you-jobs verify r1): every jobs-updated — a "Clear content…" of a job included — drops the memo and bumps the
// generation, so a read that began before the clear never paints the words it took (its answer is discarded)
let ownedJobsGen = 0;
function dropOwnedJobs() { ownedJobsGen++; ownedJobsMemo.clear(); }
function ownedJobs(conv, onChange) {
  if (!conv) return null;
  const c = ownedJobsMemo.get(conv);
  if (!c || (!c.busy && Date.now() - c.at > 15000)) {
    const was = c ? c.key : null;
    ownedJobsMemo.set(conv, { ...(c || { rows: null, key: null }), at: Date.now(), busy: true });
    const gen = ownedJobsGen;
    fetchJson('/api/jobs?heads=1').then((r) => {
      if (gen !== ownedJobsGen) return;
      const rows = r && !r.error && Array.isArray(r.jobs) ? ownedJobsView(r.jobs, conv) : (c ? c.rows : null);
      const key = JSON.stringify(rows);
      ownedJobsMemo.set(conv, { rows, at: Date.now(), busy: false, key });
      if (key !== was) onChange();
    }).catch(() => { if (gen === ownedJobsGen) ownedJobsMemo.set(conv, { ...(ownedJobsMemo.get(conv) || {}), busy: false, at: Date.now() }); });
  }
  return ownedJobsMemo.get(conv);
}
/** row B-d4c0: WHAT THE PERSON ANSWERED ABOUT THIS CONVERSATION'S FOLDER, for its program (src/server/folder-door.js): asked as the browser sessions are. → { q, answer } | null: that program is not asked about */
const folderAnswers = new Map();   // the question → { answer, at, busy }
function folderAnswer(s, onChange) {
  if (!s.cwd || !(hubCapsOf(s.backend || 'claude').asks || {}).without || (s.status !== 'stopped' && (s.webuiMode || s.mode) !== 'chat')) return null;   // (in a terminal the program asks by itself, and nothing is left out)
  const q = { backend: s.backend || 'claude', cwd: stripCwdHostLabel(s.cwd), host: s.host || '', session: s.webuiId || '' }, k = JSON.stringify(q), c = folderAnswers.get(k);
  if (!c || (!c.busy && Date.now() - c.at > 15000)) {
    const was = c ? c.answer : null; folderAnswers.set(k, { answer: was, at: Date.now(), busy: true });
    fetchJson('/api/folder-answer?' + new URLSearchParams(q)).then((r) => { const answer = r && r.ok ? r.answer : was; folderAnswers.set(k, { answer, at: Date.now(), busy: false }); if (JSON.stringify(answer) !== JSON.stringify(was)) onChange(); });
  }
  return { q, answer: folderAnswers.get(k).answer };
}
/** …the line of it: what new chats there do, how this one runs, and the way to take the answer back: the next chat there is asked about anew, and those that ran go on as they were opened */
function folderAnswerRow(s, row, redraw) {
  const a = folderAnswer(s, redraw); if (!a || !a.answer) return;
  const r = row(t('What this folder brings of its own'), escHtml((a.answer.lines || []).map(lineWords).join(' '))); if (!a.answer.again) return;
  const b = document.createElement('button'); b.className = 'task-detail-btn folder-ask-again'; b.textContent = t('Ask again next time'); r.appendChild(b);
  b.onclick = async () => {
    b.disabled = true; const x = await fetchJson('/api/folder-answer/ask-again', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(a.q) });
    if (!x || !x.ok) { b.disabled = false; showToast(x && x.code === 'not_saved' ? t('Not saved: the storage did not write it (it is slow or failing). It is as it was before. Try again.') : t('Nothing was changed. Try again.'), { type: 'error' }); return; }
    folderAnswers.set(JSON.stringify(a.q), { answer: x.answer, at: Date.now(), busy: false }); redraw();
  };
}
function browserSessionsCount(s, onChange) {
  const k = browserSessionsAsk(s);
  if (!k) return null;
  const c = browserSessionCounts.get(k);
  if (!c || (!c.busy && Date.now() - c.at > 15000)) {
    const was = c ? c.n : null;
    browserSessionCounts.set(k, { n: was, at: Date.now(), busy: true });
    fetchJson('/api/browser/sessions?' + k).then((r) => {
      const n = r && !r.error && Array.isArray(r.sessions) ? r.sessions.length : was;
      browserSessionCounts.set(k, { n, at: Date.now(), busy: false, browserKey: r && r.browserKey || null });
      if (n !== was) onChange();
    });
  }
  return browserSessionCounts.get(k);
}

/**
 * Session Properties window — the FULL view of everything VibeSpace knows
 * about one session (活儿): identity, connection, billing, per-session config,
 * Task Group membership, agent TODO steps, and the status history timeline.
 * The card stays a glanceable summary; this window is the reference sheet.
 *
 * Live-synced: re-renders on active-sessions / tasks-updated /
 * session-status-updated broadcasts (read-only layout — no focus guard
 * needed except the account select, which re-applies its value).
 * openSpec `openSessionProps` replays across clients/restores.
 */
/** lane mask-value-shape: a status's words holding a link a belt masked inside say so (escaped). r3 (H): the reason's note is its own
 *  flex item after the row's words — the Now value is a nowrap row, so the note takes a line of its own (style.css `:has`). */
const maskNoteHtml = (words) => { const n = maskedNoteOf(words, t); return n ? ` <span class="masked-link-note">${escHtml(n)}</span>` : ''; };
/** THE «Now» VALUE of a session's status record (the current state, its reason — a cleared one in this device's words — and its detail),
 *  as HTML (every string escaped). r4: module-level so the masked-note render leg draws the real markup. */
export function statusNowHtml(st) {
  const meta = st?.state ? (SESSION_STATE_META[st.state] || { label: valueWord('session-state', st.state, t), color: 'var(--text-dim)' }) : null;
  const urgMark = st?.urgency ? (SESSION_URGENCY_META[st.urgency]?.mark || '') : '';
  return meta
    ? `<span style="color:${meta.color};font-weight:600">${escHtml(meta.label)}${urgMark ? ' ' + urgMark : ''}</span>${st.reason ? ` <span style="color:var(--text-dim)"${isCleared(st) ? ' class="rc-cleared"' : ''}>— ${escHtml(isCleared(st) ? clearedText() : st.reason)}</span>` : ''} <span class="sp-dim-note">(${st.setBy === 'agent' ? escHtml(t('agent')) : escHtml(t('you'))})</span>${st.reason && !isCleared(st) ? maskNoteHtml(st.reason) : ''}${st.detail ? `<details class="sp-status-detail"><summary>${escHtml(t('detail'))}</summary><div>${escHtml(st.detail)}${maskNoteHtml(st.detail)}</div></details>` : ''}`
    : `<span style="color:var(--text-dim)">${escHtml(t('none declared'))}</span>`;
}

/** row B-1c52: a terminal's own word at the head of that line, before what its agent declared (every string escaped); '' where nothing is known */
function saysNowHtml(says) {
  if (!says) return '';
  const { word, color, more } = sayingOf(says);
  return `<span style="color:${color};font-weight:600">${escHtml(word)}</span> <span class="sp-dim-note">(${escHtml(more || t('its own program says so'))})</span> · `;
}

/** THIS conversation's open chat view's status bar — where its start facts (a tool that did not start, the record kinds
 *  its CLI added) are held; null when no view of it is open (lane mask-value-shape). */
function startBarOf(app, s) {
  const ids = [s && s.webuiId, s && s.sessionId].filter(Boolean);
  for (const v of (app.sessions?.values?.() || [])) if (v && v._statusBar && ids.includes(v.sessionId)) return v._statusBar;
  return null;
}

export function openSessionProps(app, sessionRef, { syncId, section = null } = {}) {
  const sidebar = app.sidebar;
  // row B-34bd: ONE THAT HAS NO ID OF ITS OWN YET IS NAMED BY ITS LIVE SESSION, `webui:<id>` — here, in the saved window and in what is asked of the hub (its
  // status, what it may use): a fork shows its source's key until its first message, and by that key the window turned into its source's. It takes its own
  // key when it gets one; one that ended without is no longer known
  const named = typeof sessionRef === 'string', row = named ? (/^webui:(.+)$/.exec(sessionRef) || [])[1] || '' : liveIdOf(sessionRef), early = !!row && (named || !!sessionRef.early), ofFork = early && !named && !!sessionRef.early.fork;
  let refKey = early ? `webui:${row}` : named ? sessionRef : sidebar._getSessionStateKey(sessionRef), keyMoved = null;
  const findSession = () => {
    const all = sidebar._allSessions || [], keyOf = (x) => sidebar._getSessionStateKey(x), mine = row ? all.find((x) => x.webuiId === row && (early || keyOf(x) === refKey)) : null;
    if (mine && early && !mine.early && keyOf(mine) !== refKey) { refKey = keyOf(mine); if (keyMoved) keyMoved(); }
    return mine || all.find((x) => !x.early?.fork && keyOf(x) === refKey) || (named || ofFork ? null : sessionRef);
  };
  const s0 = findSession();
  if (!s0) return null;

  const existing = [...app.wm.windows.values()].find(w => w._sessionPropsKey === refKey);
  if (existing) { app.wm.revealWindow(existing.id, { replay: !!syncId }); if (section === 'may-use') existing.content?.querySelector?.('.session-props-may-use')?.scrollIntoView?.({ block: 'start' }); if (section === 'rules') existing._showRules?.(); return existing; }

  const openSpec = { action: 'openSessionProps', sessionKey: refKey, cwd: s0.cwd || '', name: s0.name || '' };
  const winInfo = app.wm.createWindow({
    title: (nameOfConv(sidebar, s0) || t('Session')) + t(' — Properties'),
    type: 'task', syncId, openSpec, width: 440, height: 620,
  });
  winInfo._sessionPropsKey = refKey;
  keyMoved = () => { winInfo._sessionPropsKey = openSpec.sessionKey = refKey; app.wm._notify?.(); };
  winInfo._mayUseFocus = section === 'may-use';   // the menu's «What it may use…» opens at that section

  // The Task Group window's shape (task-detail.js): the `.task-detail` root is only the flex column, and ONE scrolling
  // `.task-detail-body` holds every section — the padding, the gap between sections and the scroll live on the body
  // class since 2.369.346, so a root that held its sections directly lost all three (lane session-props-scroll)
  const root = document.createElement('div');
  root.className = 'task-detail session-props';
  const body = document.createElement('div');
  body.className = 'task-detail-body';
  root.appendChild(body);
  winInfo.content.appendChild(root);
  // «What it may use» (the hosted cure, 主开发 00:53Z): its two helpers live at the WINDOW's scope, never inside render() —
  // the ref the section keeps for the window's whole life must not hold the first render's DOM (test-record-clear-client: a
  // cleared record's words stayed reachable through it), and the asked scroll lands on the section ON the page at the frame:
  // looked up then, the flag cleared only after the scroll (a render may replace the section before the frame)
  const mayUseRef = () => { const x = findSession(); return x ? { sessionKey: refKey, webuiId: x.webuiId || null } : null; };
  const scrollToMayUse = () => requestAnimationFrame(() => {
    const sec = body.querySelector('.session-props-may-use');
    if (!winInfo._mayUseFocus || !sec || !sec.isConnected) return;   // replaced before the frame: the next render's frame lands it
    try { sec.scrollIntoView({ block: 'start' }); } catch { }
    // the box run (主开发 04:23Z): a scroll before the answer was drawn stopped short (the section 63 px down: the body could not
    // scroll a «Reading…» section to its top) and nothing scrolled again — the flag holds until the answer is drawn; its paint asks
    if (winInfo._mayUse && winInfo._mayUse.painted()) winInfo._mayUseFocus = false;
  });
  const onMayUsePainted = () => { if (winInfo._mayUseFocus) scrollToMayUse(); };   // the section drew an answer: land the asked scroll on it
  // …and «Permission rules», for the line under a chat's permission menu (主开发 r19992): the press there is the person's ask, so the rules are read at once where none stand yet. Here at the window's scope too, for the same reason
  const scrollToRules = () => requestAnimationFrame(() => { try { body.querySelector('.session-props-rules')?.scrollIntoView?.({ block: 'start' }); } catch { } });
  const showRules = winInfo._showRules = () => { const btn = winInfo._permRulesLoaded ? null : body.querySelector('.session-props-rules > .task-detail-btn'); winInfo._rulesFocus = !!btn; scrollToRules(); btn?.click(); };

  /** The "Now" value — the CURRENT status record's state, reason (a cleared one in this device's words) and detail. */
  const nowHtml = (s) => saysNowHtml(s && s.says) + statusNowHtml(sidebar.getSessionStatus?.(s));   // lane mask-value-shape r4: the row's markup is module-level (a render leg draws the real one) · row B-1c52: behind a terminal's own word
  /** The status HISTORY timeline — 主开发 r10600 (lane card-door-in-chat; the law for lists a person acts in): ONE list element for
   *  the window's life, its rows PATCHED BY THEIR RECORD, never emptied (a whole draw moves the element into the new body: the rows
   *  stay the same elements); ONE fetch in flight (a burst of this conversation's status changes is one fetch after it settles); a
   *  fetch that fails says so where the list stands and keeps what was shown (not read is never empty). Only the first draw and a
   *  status of THIS conversation fetch it (a history entry is a record's words; the store's broadcast is the refetch). */
  const hist = { el: null, shown: false, ctl: null, gen: 0, last: null, menu: null, key: refKey };
  let closed = false;   // r10732 R1: the window's work ends with the window (no settle, no read, no draw after its close)
  const histRows = new Map();   // an entry's key (its kind + its time) → its row element, for the window's life
  let drawnJobsKey = null;   // r10600: the owned jobs the last draw showed (their memo's key)
  /** what this machine holds of the accounts (TTL-guarded; the broadcast-driven draw picks the answer up). row B-0577: asked by itself in a window nobody opened, it is asked again when the window is its person's */
  const askAccounts = (host) => { const byItself = asksByItself(winInfo, app); app._warmHostAccountCache?.(host, { byItself }); if (byItself) owe(winInfo, 'accounts', () => app._warmHostAccountCache?.(host)); };
  let stepsEl = null, stepsTodo = null, stepsGen = 0;   // r11438: the steps list's kept element, the todo its steps are of, the latest fill
  // r11474 (2) (lane bl-accounts' reading): THE LISTS' ARRIVAL. The system conversations list comes by the sidebar's own poll and the
  // accounts list by its first read, so neither is a broadcast: a window drawn before them says «not yet» under «On resume» and
  // nothing would settle it. While that line is drawn, this watch asks for a settle the moment either arrives (the signature names
  // both), then stops — at the arrival, or with the window
  let arrivalWatch = null;
  const arrivalOf = () => `${Array.isArray(sidebar._systemSessions)}|${app._accounts?.answered === true}|${!!app._accounts?.held}`;
  const watchArrival = () => {
    if (arrivalWatch || closed) return;
    const was = arrivalOf();
    arrivalWatch = setInterval(() => { if (!closed && arrivalOf() === was) return; clearInterval(arrivalWatch); arrivalWatch = null; if (!closed) { due.draw = true; soon(); } }, 250);
  };
  const histKeyOf = (h) => `${h && h.event === 'vcs' ? 'vcs' : 'status'}|${h && h.at}`;
  /** what a row SHOWS (equal ⇒ its element stays as it is; the day is in it: a row's time words say the date once it is not today) */
  const histSig = (h, today) => JSON.stringify([today, h.event || '', h.kind || '', h.state || '', h.reason || '', h.branch || '', h.detail || '', h.cleared || null, isCleared(h), h.setBy || '']);
  // a row's menu (right-click / long-press): Clear content… — the one confirm dialog; the store's broadcast (session-status-updated)
  // refetches the history, which patches the row; …and the row's ⋯ (verify r2: the verb had no visible door) opens the same menu under it
  const clearable = (h) => !!h && !isCleared(h) && !!(h.reason || h.detail || h.branch);
  const histMenu = (h, x, y) => { const el = showContextMenu(x, y, [{ label: t('Clear content…'), action: () => { clearRecords([{ kind: 'status', sessionKey: hist.key, id: String(h.at), at: h.at, words: h.reason || h.branch || '' }]); } }]); hist.menu = { k: h._vsKey || histKeyOf(h), el }; letGo(el); };
  /** r10732 R4: a row held only by its open menu is let go when the menu closes with no act (Escape, a press elsewhere) */
  const letGo = (el) => { if (!el) return; const mo = new MutationObserver(() => { if (el.isConnected) return; mo.disconnect(); if (hist.menu && hist.menu.el === el) hist.menu = null; if (!closed && hist.el && hist.el.isConnected) paintHistory(); }); mo.observe(el.parentNode || document.body, { childList: true }); };
  const rowEntry = (el) => { const li = el && el.closest && el.closest('.session-history-item'); return li ? li._h || null : null; };
  const moreBtn = (h) => (clearable(h) ? `<button type="button" class="session-history-more" title="${escHtml(t('More actions'))}" aria-label="${escHtml(t('More actions'))}">⋯</button>` : '');
  const fillRow = (li, h) => {
    li.className = 'session-history-item' + (isCleared(h) ? ' rc-row-cleared' : '');
    li._h = h;
    const when = new Date(h.at);
    const tm = whenAt(when);
    // A NON-STATUS event row (design-unknown-records): the git fact the
    // agent reported — "push · fix/x" — drawn in the same timeline.
    if (h.event === 'vcs') {
      li.innerHTML = `<span class="session-history-time">${escHtml(tm)}</span>`
        + `<span class="session-history-dot" style="--h-color:var(--text-dim)"></span>`
        + `<span class="session-history-state">${UI_ICONS.forkBranch || ''} ${escHtml(t('git {kind}', { kind: String(h.kind || '') }))}</span>`
        + (h.branch ? `<span class="session-history-reason" title="${escHtml(h.branch)}">${escHtml(h.branch)}</span>` : isCleared(h) ? `<span class="session-history-reason rc-cleared">${escHtml(clearedText())}</span>` : '')
        + `<span class="session-history-by">${escHtml(t('agent'))}</span>` + moreBtn(h);
      return;
    }
    const m = h.state ? (SESSION_STATE_META[h.state] || { label: valueWord('session-state', h.state, t), color: 'var(--text-dim)' }) : null;
    li.innerHTML = `<span class="session-history-time">${escHtml(tm)}</span>`
      + `<span class="session-history-dot" style="--h-color:${m ? m.color : 'var(--text-dim)'}"></span>`
      + `<span class="session-history-state">${escHtml(h.cleared ? t('cleared') : (m?.label || ''))}</span>`
      + (isCleared(h) ? `<span class="session-history-reason rc-cleared">${escHtml(clearedText())}</span>` : h.reason ? `<span class="session-history-reason" title="${escHtml(h.reason)}">${escHtml(h.reason)}</span>` : '')
      + `<span class="session-history-by">${h.setBy === 'user' ? escHtml(t('you')) : escHtml(t('agent'))}</span>` + moreBtn(h);
  };
  const histEl = () => {
    if (hist.el) return hist.el;
    const el = hist.el = document.createElement('div');
    el.className = 'session-history-list';
    el.style.marginTop = '4px';
    el.innerHTML = `<div class="empty-hint" style="padding:2px 0">${escHtml(t('Loading history…'))}</div>`;
    el.oncontextmenu = (ev) => {
      const h = rowEntry(ev.target);
      if (!clearable(h)) return;
      ev.preventDefault(); ev.stopPropagation();
      histMenu(h, ev.clientX, ev.clientY);
    };
    el.onclick = (ev) => {
      const more = ev.target.closest('.session-history-more');
      const h = more && rowEntry(more);
      if (!clearable(h)) return;
      ev.preventDefault(); ev.stopPropagation();
      const q = more.getBoundingClientRect();
      histMenu(h, q.left, q.bottom + 2);
    };
    return el;
  };
  /** a row under the pointer, the focus or its open menu stays as it is until it is left (its press keeps its element) */
  const histHeld = (li) => li.matches(':hover') || li.contains(document.activeElement) || (!!hist.menu && !!hist.menu.el && hist.menu.el.isConnected && hist.menu.k === li._k);
  const paintHistory = () => {
    const d = hist.last, el = histEl();
    if (!d || closed) return;
    el.style.minHeight = '';
    hist.key = d.key || refKey;   // the key the entries sit under — a "Clear content…" addresses an entry by it + its time
    const list = (d.history || []).slice(-20).reverse(), today = new Date().toDateString();
    // two entries of ONE time (a burst written in the same millisecond) are two rows: each keyed by its record, the second of a time #2
    const seen = new Map();
    for (const h of list) { const b = histKeyOf(h), c = (seen.get(b) || 0) + 1; seen.set(b, c); h._vsKey = c > 1 ? `${b}#${c}` : b; }
    const want = new Set(list.map((h) => h._vsKey));
    // an entry that truly goes closes its open menu: the menu never acts on an entry that is gone
    if (hist.menu && hist.menu.el && hist.menu.el.isConnected && !want.has(hist.menu.k)) { hist.menu.el.remove(); hist.menu = null; }
    for (const [k, li] of [...histRows]) if (!want.has(k)) { if (li._held) li._held.abort(); li.remove(); histRows.delete(k); }
    const seq = list.map((h) => {
      const k = h._vsKey, sig = histSig(h, today);
      let li = histRows.get(k);
      if (li && li._sig === sig) return li;
      // r10732 R4: a CLEARED entry is never held (the words leave the screen at once — that is what the clear is for), and its open
      // menu closes (it no longer offers a clear of what is cleared)
      if (isCleared(h) && hist.menu && hist.menu.k === k && hist.menu.el && hist.menu.el.isConnected) { hist.menu.el.remove(); hist.menu = null; }
      if (li && !isCleared(h) && histHeld(li)) {
        if (!li._held) {   // ONE pair of once-listeners a row: the half that did not fire ends with the other (r10732 small)
          const ac = new AbortController(); li._held = ac;
          const again = () => { ac.abort(); li._held = null; if (!closed && el.isConnected) paintHistory(); };
          li.addEventListener('mouseleave', again, { once: true, signal: ac.signal }); li.addEventListener('focusout', again, { once: true, signal: ac.signal });
        }
        return li;
      }
      if (li && li._held) { li._held.abort(); li._held = null; }
      if (!li) { li = document.createElement('div'); li._k = k; histRows.set(k, li); }
      fillRow(li, h); li._sig = sig;
      return li;
    });
    // an empty list says why in words (r3104 (a): a held store — never «no changes recorded»)
    if (!list.length) { const w = document.createElement('div'); w.className = 'empty-hint'; w.style.padding = '2px 0'; w.textContent = d?.code === 'status_unread' ? statusListHeldWords() : t('No status changes recorded yet'); seq.unshift(w); }
    const keep = new Set(seq);
    for (const n of [...el.children]) if (!keep.has(n)) n.remove();   // a refresh that answered takes the last failure's words away
    let prev = null;
    for (const n of seq) { const at = prev ? prev.nextSibling : el.firstChild; if (at !== n && !n.contains(document.activeElement)) el.insertBefore(n, at); prev = n; }
    hist.shown = true;
  };
  const fetchHistory = () => {
    const s = findSession();
    if (!s || closed) return;
    // ONE fetch in flight: a newer need takes the place of the read before it (aborted — its answer, if one still comes, is dropped)
    if (hist.ctl) { try { hist.ctl.abort(); } catch { } }
    const ctl = hist.ctl = new AbortController(), my = hist.gen = hist.gen + 1;
    const keys = [refKey, s.webuiId ? 'webui:' + s.webuiId : null].filter(Boolean).join(',');
    fetch(`/api/session-status/history?sessionKey=${encodeURIComponent(keys)}`, { signal: ctl.signal }).then(r => {
      if (!r.ok) throw new Error(`${r.status} ${r.statusText || 'request failed'}`);
      return r.json();
    }).then((d) => { if (my !== hist.gen) return; hist.last = d || {}; paintHistory(); }).catch((e) => {   // the latest need paints (r5 ④)
      // A permanent "Loading history…" is indistinguishable from an op still in progress — the section says the failure; a list
      // already shown KEEPS its rows and says it above them (the next status of this conversation is the retry)
      if (my !== hist.gen || (e && e.name === 'AbortError')) return;   // a read a newer one took the place of says nothing
      const el = histEl(), words = t('Couldn’t load the status history — {reason}', { reason: e?.message || t('server unreachable') });
      el.style.minHeight = '';
      if (!hist.shown) { el.innerHTML = `<div class="usage-warn" style="padding:2px 0">${escHtml(words)}</div>`; return; }
      let w = el.querySelector(':scope > .usage-warn');
      if (!w) { w = document.createElement('div'); w.className = 'usage-warn'; w.style.padding = '2px 0'; el.prepend(w); }
      w.textContent = words;
    }).finally(() => { if (hist.ctl === ctl) hist.ctl = null; });
  };
  /** r10600: where the keyboard stands in the window, found again after a whole draw (a history row is the same element) */
  const focusOf = () => {
    const a = document.activeElement;
    if (!a || a === body || !body.contains(a)) return null;
    if (hist.el && hist.el.contains(a)) return { el: a };
    const sec = a.closest('.task-detail-section'), lab = sec && sec.querySelector('.task-detail-label');
    const sel = a.tagName.toLowerCase() + String(a.className || '').trim().split(/\s+/).filter(Boolean).map((c) => '.' + CSS.escape(c)).join('');
    return { label: lab ? lab.textContent : null, sel, i: sec ? [...sec.querySelectorAll(sel)].indexOf(a) : -1, range: typeof a.selectionStart === 'number' ? [a.selectionStart, a.selectionEnd] : null };
  };
  const refocus = (f) => {
    if (!f) return;
    let el = f.el && f.el.isConnected ? f.el : null;
    if (!el && f.label != null) { const sec = [...body.querySelectorAll('.task-detail-section')].find((x) => x.querySelector('.task-detail-label')?.textContent === f.label); el = sec && f.i >= 0 ? sec.querySelectorAll(f.sel)[f.i] : null; }
    if (!el) return;
    try { el.focus({ preventScroll: true }); if (f.range && typeof el.setSelectionRange === 'function') el.setSelectionRange(f.range[0], f.range[1]); } catch { }
  };
  // r10600: what the window SHOWS from the broadcasts that reach it — equal at the settle ⇒ nothing is drawn and nothing fetched.
  // r10732 (主开发's round of r10600): IT COVERS WHAT THE DRAW READS — every value the draw reads from outside the window (the app's
  // caches, the side bar's data, a setting, the person's account tails) is named here, or has a row in the census that says why not
  // (scripts/test-record-clear.mjs, r10732: a new read with no row is red) — never a list a reader keeps by hand
  const SIG_SETTINGS = ['accounts.shipSubscriptionToRemote', 'agents.allowGroupManagement', 'agents.jobNotify'];
  // r11337 (a) (lane bl-tests-chrome): of the conversation's ROW, only the fields THE DRAW READS — its own s.<field> and those of each
  // helper handed the row whole (startBarOf, browserSessionsAsk, file-checkpoints-words' switchModel, browserPinSummaryHtml). The row
  // whole moved at every carried fact the window never draws (a working conversation's steps, several a turn: `todo`) and drew the
  // window whole each time. The census (scripts/test-record-clear.mjs) holds this list to those reads, both ways: a field read with no
  // place here is red, and so is one here that no read carries
  const SIG_FIELDS = ['agentKind', 'agentNickname', 'agentRole', 'auth', 'autoAllowed', 'backend', 'backendSessionId', 'browserCap', 'browserFact', 'browserKey', 'claudeSessionId', 'cpuNice', 'cwd', 'early', 'effort', 'effortOrigin', 'fileCheckpoints', 'host', 'hostName', 'idThere', 'mode', 'modelOrigin', 'name', 'outputStyle', 'pid', 'poolPin', 'sessionId', 'spawnModel', 'startedAt', 'status', 'webuiId', 'webuiMode', 'webuiName', 'worktree', 'worktreePath'];
  let lastViewSig = null;
  const viewSig = () => {
    const s = findSession();
    if (!s) return null;
    const row = SIG_FIELDS.map((k) => (s[k] === undefined ? null : s[k]));   // r11337 (a): the fields the draw reads, never the row whole
    const groups = (sidebar._tasks || []).filter((g) => !g.archived).map((g) => [g.id, g.title, g.jobNotify ?? null, app.sidebar?.getTaskColor ? app.sidebar.getTaskColor(g) : null]);
    const rHost = s.host || null;   // a conversation on a paired machine: its account check's answer lands in the page's caches
    try {
      return JSON.stringify([row, (app._accounts?.accounts || []).map((a) => [a, badgeTail(a)]), sidebar.getCustomName(s) || '', sidebar.getSessionConfig?.(s) || {}, groups,
        (sidebar._getSessionTasks?.(s) || []).map((x) => x.id), (sidebar._getSessionTaskGroups?.(s) || []).map((x) => x.id), !!sidebar._tasksUnread,
        SIG_SETTINGS.map((k) => app.settings?.get?.(k) ?? null), app._browserProfiles || null,
        rHost ? [app._hostVerdicts?.[rHost] || null, app._hostAcctWarmState?.[rHost] || null, app._hostOwnUsage?.[rHost]?.orgEmail || null, app._hostOwnEmailKnown?.[rHost] || null,
          app._hostSubsKnown?.[rHost] || null, (sidebar._hostsData?.hosts || []).find((x) => x && x.id === rHost) || null] : null,
        // r11432 (the move's meeting in this file: slice 1a's «On resume» read three things no signature named): the system conversations
        // list's arrival, the account the conversation's HOLDER row names (another row of the list), the accounts list's answered/held facts
        Array.isArray(sidebar._systemSessions), keptAccountOf(sidebar._allSessions, s.backend || 'claude', s.backendSessionId || s.sessionId) ?? null,
        app._accounts?.answered === true, !!app._accounts?.held, app._accounts?.notFor || []]);
    } catch { return `unread ${Date.now()}`; }
  };
  /** r11438 (lane bl-tests-chrome): the «Agent steps» list fetched into `stepList` — a whole draw's, and the settle's alone when only the
   *  row's todo moved (the steps' own signal, no field the draw shows). A refill keeps the shown steps until its answer paints (only a list
   *  never shown says «Loading…», as a draw makes it); the LATEST fill paints (a step burst is one answer at the end) */
  const fillSteps = (stepList, s) => {
    const my = ++stepsGen, byItself = asksByItself(winInfo, app);
    let notLooked = false;   // row B-0577: that machine did not let VibeSpace look by itself — the steps kept, said so, and asked again as the person
    const rid = s.backendSessionId || s.sessionId;
    fetch(`/api/session-todos?backend=${encodeURIComponent(s.backend || 'claude')}&backendSessionId=${encodeURIComponent(rid)}&cwd=${encodeURIComponent(s.cwd || '')}${s.host ? `&host=${encodeURIComponent(s.host)}` : ''}${s.webuiId ? `&webuiId=${encodeURIComponent(s.webuiId)}` : ''}`, askInit({ byItself }))   // B-952b smalls: the window's own conversation (a fork still on its parent's thread id)
      .then(r => {
        if (!r.ok) throw new Error(`${r.status} ${r.statusText || 'request failed'}`);
        return r.json();
        // r11438: an answer a newer fill overtook paints nothing — judged in a step of its own, so the callback below stays the release's
        // own bytes (test-task-scan-loop lifts it whole); the catch's own guard ends it
      }).then((answer) => {
        if (my !== stepsGen) throw new Error('a newer fill overtook it');
        notLooked = owesAsk(winInfo, { byItself, answer: { code: answer?.hostFetchCode }, what: 'steps', again: () => { if (stepList.isConnected) fillSteps(stepList, s); } });
        return notLooked ? { ...answer, hostFetchError: undefined } : answer;
      }).then(d => {
        if (!stepList.isConnected) return;
        stepList.style.minHeight = '';
        const todos = (d?.todos || []).filter(t => (t.content || t.step || '').trim());
        // B-5cf8: a machine that did not answer (or a read that failed) is said with its reason — never «hasn't kept a todo list»;
        // steps read before it stopped answering are shown, with that said under them
        const failed = d?.hostOffline ? t('it does not answer') : (d?.hostFetchError || d?.error || '');   // a machine that served only its last copy: worded here
        const hostName = s.host && d?.hostFetchError ? (sidebar._hostsData?.hosts?.find(h => h.id === s.host)?.name || s.host) : '';   // the machine is named only for ITS failure
        const failLine = (words) => `<div class="usage-warn" style="padding:2px 0">${escHtml(words)}</div>`;
        stepList.innerHTML = todos.length ? '' : failed
          ? failLine(hostName ? t('Couldn’t load the steps from {host} — {reason}', { host: hostName, reason: failed }) : t('Couldn’t load the steps — {reason}', { reason: failed }))
          : `<div class="empty-hint" style="padding:2px 0">${escHtml(t("The agent hasn't kept a todo list"))}</div>`;
        const mkStep = (t) => {
          const li = document.createElement('div');
          li.className = 'session-step ' + (t.status === 'completed' ? 'done' : t.status === 'in_progress' ? 'active' : '');
          li.textContent = (t.status === 'completed' ? '✓ ' : t.status === 'in_progress' ? '▸ ' : '○ ') + (t.content || t.step || '');
          return li;
        };
        // Open work first; completed collapsed to the last 2 with an
        // expandable "N more" row (long histories drowned the actionable steps).
        const open = todos.filter(t => t.status !== 'completed');
        const done = todos.filter(t => t.status === 'completed');
        for (const t of open) stepList.appendChild(mkStep(t));
        const hidden = done.slice(0, -2);
        if (hidden.length) {
          const toggle = document.createElement('div');
          toggle.className = 'session-step session-step-more';
          toggle.textContent = t('✓ {n} more completed…', { n: hidden.length });
          toggle.onclick = () => {
            const frag = document.createDocumentFragment();
            for (const t of hidden) frag.appendChild(mkStep(t));
            toggle.replaceWith(frag);
          };
          stepList.appendChild(toggle);
        }
        for (const t of done.slice(-2)) stepList.appendChild(mkStep(t));
        if (todos.length && failed) {
          const warn = document.createElement('div');
          warn.className = 'usage-warn'; warn.style.padding = '2px 0';
          warn.textContent = hostName ? t('Couldn’t refresh the steps from {host} — {reason}. These are the last ones read.', { host: hostName, reason: failed }) : t('Couldn’t load the steps — {reason}', { reason: failed });
          stepList.appendChild(warn);
        }
      }).then(() => {
        if (!notLooked || !stepList.isConnected) return;
        const said = document.createElement('div'); said.className = 'usage-warn'; said.style.padding = '2px 0'; said.textContent = notLookedWords();
        stepList.querySelector('.empty-hint')?.remove(); stepList.appendChild(said);
      }).catch((e) => {
        // Remote sessions read the steps out of an ssh-fetched transcript — a
        // slow/dead host used to leave this section on 'Loading…' forever.
        if (!stepList.isConnected || my !== stepsGen) return;
        stepList.style.minHeight = '';
        stepList.innerHTML = `<div class="usage-warn" style="padding:2px 0">${escHtml(s.host
          ? t('Couldn’t load the steps from {host} — {reason}', { host: sidebar._hostsData?.hosts?.find(h => h.id === s.host)?.name || s.host, reason: e?.message || t('unreachable') })
          : t('Couldn’t load the steps — {reason}', { reason: e?.message || t('server unreachable') }))}</div>`;
      });
  };
  const press = pressHold(root, { signal: winInfo._listenerCtl?.signal });
  const render = () => {
    if (press.wait(render)) return;   // row B-604a: the row or the button pressed stands until its release
    const s = findSession();
    if (!s) { body.innerHTML = `<div class="empty-hint">${escHtml(t('Session no longer known (transcript gone from discovery).'))}</div>`; return; }
    // Don't clobber an open native select the user is interacting with — but the STATUS the window shows is a record's
    // words, never the select: its "Now" line and its history are repainted in place from the store (lane-redact verify r5,
    // reproduced in chrome: a window whose select kept the focus showed a cleared history entry's words for good — every
    // broadcast returned here)
    if (root.contains(document.activeElement) && document.activeElement.tagName === 'SELECT') {
      const nv = root.querySelector('.sp-now-value');
      if (nv) { const h = nowHtml(s); if (nv.innerHTML !== h) nv.innerHTML = h; }
      return;
    }
    // a rebuild keeps the reader's place: the scroll offset is put back below, and the two lists that refill
    // asynchronously hold their old height until their answer paints (else the content under them jumps by it)
    const keepTop = body.scrollTop;
    const heldHeight = (sel) => { const n = body.querySelector(sel); return n ? n.offsetHeight : 0; };
    const stepsHeld = heldHeight('.session-steps-list');
    const kept = focusOf();   // r10600: the focus stays (found again below)
    body.innerHTML = '';
    const customName = sidebar.getCustomName(s);
    const displayName = customName || s.name || s.webuiName || (s.cwd || '').split('/').pop() || s.sessionId;
    app.wm.setTitle(winInfo.id, displayName + t(' — Properties'));

    const section = (label) => {
      const el = document.createElement('div');
      el.className = 'task-detail-section';
      el.innerHTML = `<div class="task-detail-label">${escHtml(label)}</div>`;
      body.appendChild(el);
      return el;
    };
    const row = (parent, label, valueHtml, { copy, wrap } = {}) => {
      const r = document.createElement('div');
      r.className = 'session-detail-row';
      r.innerHTML = `<span class="session-detail-label">${escHtml(label)}</span>`;
      const v = document.createElement('span');
      v.className = 'session-detail-value';
      v.style.cssText = wrap
        ? 'flex:1;min-width:0;white-space:normal;overflow-wrap:anywhere'
        : 'flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap';
      v.innerHTML = valueHtml;
      if (copy) {
        v.classList.add('session-detail-copyable');
        v.dataset.tip = t('Click to copy');
        v.onclick = () => { copyText(copy); v.dataset.tip = t('Copied!'); setTimeout(() => { v.dataset.tip = t('Click to copy'); }, 900); };
      }
      r.appendChild(v);
      parent.appendChild(r);
      return r;
    };

    // ── Identity ──
    const idSec = section(t('Identity'));
    row(idSec, t('Name'), escHtml(displayName) + (customName ? ` <span class="sp-dim-note">${escHtml(t('(custom)'))}</span>` : ''));
    row(idSec, t('ID'), escHtml(s.sessionId || ''), { copy: s.sessionId || '' });
    const noConv = idThereWords(s.idThere, t), convRow = noConv ? row(idSec, t('Conversation'), escHtml(noConv), { wrap: true }) : null;
    if (convRow && s.idThere === 'agent-older') convRow.lastChild.append(' ', agentUpdateDoor(s.host || null, { cls: 'mounts-btn need-door agent-update-door', app }));   // that machine's old agent: the way to its update, on its line
    if (/^bk-[0-9a-f]{8}$/.test(String(s.browserKey || ''))) row(idSec, t('Browser key'), escHtml(s.browserKey), { copy: s.browserKey });   // B-ae8c (主开发 r11922 (b)): the key the journal names this conversation's browser by — only for one that has one
    const bm = getBackendMeta(s.backend || 'claude');
    const agentBits = [bm.label, (s.agentKind && s.agentKind !== 'primary') ? getAgentKindMeta(s.agentKind).label : null, getAgentRoleLabel(s.agentRole), s.agentNickname || null].filter(Boolean).join(' / ');
    row(idSec, t('Agent'), escHtml(agentBits));
    row(idSec, t('Mode'), escHtml(s.webuiMode || s.mode || 'terminal'));
    if (s.hostName) row(idSec, t('Machine'), escHtml(s.hostName));
    row(idSec, t('CWD'), escHtml((s.cwd || '').replace(/^\/home\/[^/]+/, '~')), { copy: s.cwd || '' });
    if (s.startedAt) row(idSec, t('Started'), escHtml(when(s.startedAt, { full: true })));
    const connLabel = { live: t('LIVE (VibeSpace-managed)'), tmux: t('Running in tmux'), external: t('Running externally'), stopped: t('Stopped') }[s.status] || s.status;
    row(idSec, t('Connection'), escHtml(connLabel) + (s.pid ? ` <span style="color:var(--text-dim)">PID ${escHtml(String(s.pid))}</span>` : ''));
    // B-460d: where a person looks for «why is my build slower» — the priority THIS start got (none for an older start)
    const cpuWords = cpuPriorityWords(s.cpuNice, t, { remote: !!s.host });   // B-460d's remainder: a paired machine's step is below ITS agent
    if (cpuWords) row(idSec, t('CPU priority'), escHtml(cpuWords));

    // ── State (current + change) ──
    const stSec = section(t('State'));
    const stRow = document.createElement('div');
    stRow.className = 'session-detail-row';
    stRow.innerHTML = `<span class="session-detail-label">${escHtml(t('Now'))}</span>
      <span class="session-detail-value sp-now-value" style="flex:1">${nowHtml(s)}</span>`;
    const chg = document.createElement('button');
    chg.className = 'task-detail-btn';
    chg.textContent = t('Change…');
    chg.onclick = () => sidebar._showSessionStatusPopover?.(chg, s);
    stRow.appendChild(chg);
    stSec.appendChild(stRow);
    urgentRow(s.backendSessionId || s.claudeSessionId || s.sessionId || '', (label) => row(stSec, label, '', { wrap: true }).querySelector('.session-detail-value'), () => { if (root.isConnected) render(); });   // row B-8c64
    // History timeline — THE SAME element across draws (r10600): fetched at the first draw, then by this conversation's status only
    stSec.appendChild(histEl());
    if (!hist.shown && !hist.ctl) fetchHistory();

    // ── AT ITS START (lane mask-value-shape, the strip's step two — page §4: the details' homes off the chat window's strip): a
    // tool that did not start (the init frame's health rows, the start card's own words) and the kinds of record the agent's
    // CLI added — read from this conversation's open chat view (its status bar holds them; absent ≠ clean: nothing said) ──
    {
      const bar = startBarOf(app, s);
      const health = bar?.initHealthWords?.() || [], kinds = bar?.addedKindsWords?.() || null;
      if (health.length || kinds) {
        const startSec = section(t('At its start'));
        startSec.classList.add('session-props-start');
        for (const h of health) { const hr = row(startSec, h.kind === 'plugin' ? tc('session-props', 'Plugin') : tc('session-props', 'Tool'), escHtml(h.words), { wrap: true }); hr.title = h.row; }   // the page's plain words; the protocol row one hover away
        if (health.length) { const n = document.createElement('div'); n.className = 'empty-hint session-props-start-note'; n.textContent = t('Reported by the harness in this session\u2019s start frame.'); startSec.appendChild(n); }
        if (kinds) { const kr = row(startSec, t('New records'), escHtml(kinds.text), { wrap: true }); kr.title = kinds.title; }
      }
    }

    // ── Billing ──
    const bilSec = section(t('Billing')); bilSec.classList.add('session-props-billing');   // (a team's window leads here: who of it runs on which account)
    const a = s.auth;
    const idle = !a && s.status === 'stopped';   // nothing runs, and no payer was kept: «This run» would speak of nothing
    if (!a && (terminalOnly(s.backend || 'claude') || (idle && !uiRow(s.backend || 'claude').billing))) bilSec.remove();   // a terminal: nothing in it is known to be paid by anybody
    const authLabel = !a ? t('It cannot be seen here who pays')   // row B-6631: no payer known is no subscription
      : a.source === 'subscription' ? (a.guessed ? t('Subscription (estimated from login state at spawn)') : t('Subscription (Pro/Max plan)'))
      : a.source === 'api-key' ? t('API key — {name}{tail} · pay per use{est}', { name: a.name || 'key', tail: badgeTail(a) ? ' (…' + badgeTail(a) + ')' : '', est: a.guessed ? t(' (estimated)') : '' })
      : a.source === 'api-console' ? t('API — Console login · pay per use{est}', { est: a.guessed ? t(' (estimated)') : '' })
      : a.source === 'api-other' ? t('API — {detail} · pay per use', { detail: a.detail || (a.provider && a.name) || t('other key source') })
      // pooled (claude or codex) + the two codex shapes fell through to
      // "Unknown (started before tracking)" — a labeled identity is never
      // unknown (2.369.18)
      : a.source === 'pooled' ? t('Pooled account — {name}', { name: a.name || t('Pool') }) + (a.poolTarget ? ' → ' + a.poolTarget : ' · ' + t('no target')) + (placementNote(a, t) ? ` (${placementNote(a, t)})` : '') // 2026-09-28: which rule placed it
      : a.source === 'codex-subscription' ? t('ChatGPT account — {name}', { name: a.name || 'ChatGPT' })
      : a.source === 'codex-cli' ? t('ChatGPT login (the machine’s own)')
      // the descriptor's own words (antigravity: 'Google account' / 'Google login'), never an id branch
      : a.source === 'login-account' && a.pool ? t('{login} — {pool} → {name}', { login: t(a.label || 'Subscription'), pool: String(a.pool), name: a.name || '' })   // B-4373 unit C (r7362): the pool its mark names → the account it is bound to
      : a.source === 'login-account' ? t('{login} — {name}', { login: t(a.label || 'Subscription'), name: a.name || '' })
      : a.source === 'login-cli' ? t('{login} (the machine’s own)', { login: t(a.label || 'CLI login') })
      : t('Unknown (started before tracking)');
    // remote session: the login is the HOST's — name the machine (2.188.0)
    const authLabelHost = a?.hostName ? authLabel + ' · @ ' + a.hostName : authLabel;
    if (!idle) row(bilSec, t('This run'), (a && a.source?.startsWith('api')) ? `<span style="color:var(--yellow,#e5c07b)">${escHtml(authLabelHost)}</span>` : escHtml(authLabelHost));
    // 主开发 r7397 (3): why THIS account — a new conversation started on one a person marked reset, as that mark's one proof (desktop and phone)
    if (a && a.proofStart && a.proofStart.name) row(bilSec, '', escHtml(t('Started on {name}: you marked it reset, not yet confirmed — its first turn tells.', { name: String(a.proofStart.name).slice(0, 80) })), { wrap: true });   // 主开发 r7877 (4): a sentence a person must read wraps — never cut at the window's edge
    // THE CONVERSATION'S POOL PIN (2026-09-28): said in words — the pin holds until the member
    // cannot serve, then the pool's own rules run until it can again
    if (a && a.source === 'pooled' && s.poolPin && s.poolPin.name) row(bilSec, t('Pool pin'), escHtml(t('Pinned to {name} (automatic otherwise)', { name: s.poolPin.name })));
    // B-4373 unit C (主开发 r7362): the line after the create, drawn again under «This run» (desktop and phone — a phone has no hover)
    if (a && a.source === 'login-account' && a.pool && a.pick) { const w = boundPickWords(a.pick, { t, member: a.name || '', pool: a.pool }); if (w) row(bilSec, '', escHtml(w), { wrap: true }); }   // a sentence a person must read wraps — never cut at the window's edge (主开发 r7877 (4), the same law)
    // B-4373 unit C (主开发 r7362): THE CONVERSATION's POOL — a member-bound pool's conversation (Antigravity) is put IN a pool that lists its
    // account, or OUT («Stay on this account»: never offered a move, never moved), by the mark's person-only route; its refusals in words
    {
      const sbe0 = s.backend || 'claude', acctId = a && a.source === 'login-account' ? a.accountId || null : null;
      const pools = acctId && !s.host && s.webuiId && memberBound(sbe0) ? (app._accounts?.accounts || []).filter((x) => x && x.type === 'pooled' && x.memberBound && (x.backend || 'claude') === sbe0 && (!Array.isArray(x.members) || x.members.includes(acctId))) : [];
      if (pools.length) {
        const pr = document.createElement('div'); pr.className = 'session-detail-row';
        pr.innerHTML = `<span class="session-detail-label">${escHtml(t('Pool'))}</span>`;
        const sel = document.createElement('select'); sel.className = 'session-config-select'; sel.style.flex = '1';
        const cur = (a && a.poolId) || '';   // the pool the window opened on
        for (const p of pools) { const o = document.createElement('option'); o.value = p.id; o.textContent = p.name || p.id; if (p.id === cur) o.selected = true; sel.appendChild(o); }
        const stay = document.createElement('option'); stay.value = ''; stay.textContent = t('Stay on this account'); if (!cur) stay.selected = true; sel.appendChild(stay);
        // r10031 R5 / 主开发 r10091 (1): the select's memory is the pool a change that WORKED SENT (account-wall-words poolSelectChange) — never
        // the select's value when a reply arrives: a second pick made before the first reply is remembered only once its own reply says it worked
        sel.onchange = poolSelectChange(sel, cur, (pool) => fetchJson('/api/accounts/pool-mark', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sessionId: s.webuiId, pool }) }),
          (r, pool) => { if (r && r.ok) showToast(pool ? t('Marked in pool «{pool}».', { pool: (pools.find((p) => p.id === pool) || {}).name || pool }) : t('Stays on {name}.', { name: (a && a.name) || '' })); else showToast(poolMarkRefusalWords(r, { t }), { type: 'error' }); });
        pr.appendChild(sel); bilSec.appendChild(pr);
      }
    }
    // Account override for the NEXT resume
    const acctRow = document.createElement('div');
    acctRow.className = 'session-detail-row';
    acctRow.innerHTML = `<span class="session-detail-label">${escHtml(t('On resume'))}</span>`;
    const acctSel = document.createElement('select');
    acctSel.className = 'session-config-select';
    acctSel.style.flex = '1';
    const savedCfg = sidebar.getSessionConfig?.(s) || {};
    const sbe = s.backend || 'claude';
    const accts = (app._accounts?.accounts || []).filter(x => (x.backend || 'claude') === sbe);
    const bill = billingRow(sbe); // the declared billing row (words, host-login semantics, api keys)
    const globalLabel = t(bill.globalLogin);
    // Remote session: subscription accounts can't spawn there (dial: never;
    // ssh: only with the ship opt-in) — offering them was fail-late (2.188.0)
    const rHost = s.host || null;
    const rTransport = rHost ? (sidebar._hostsData?.hosts?.find(h => h.id === rHost)?.transport || 'ssh') : null;
    const shipSubs = !!app.settings?.get?.('accounts.shipSubscriptionToRemote');
    // SERVER-COMPUTED verdicts are the ONE authority (B-f531): this surface
    // used to recompute linked/held here from page caches that start COLD and
    // that NOTHING on this window ever warmed — so on a fresh page a remote
    // session's Properties disabled every host-held/linked subscription as
    // "blocked on this host" and only un-greyed if some OTHER surface happened
    // to probe (the 2.239.2 cold-page lie, and it missed every verdict-only
    // reason: held-identity-mismatch, oat rungs, not-on-this-host).
    if (rHost) askAccounts(rHost); // TTL-guarded; the broadcast-driven re-render picks up the answer
    const vOf = (x) => (rHost ? app._hostVerdicts?.[rHost]?.[x.id] : null) || null;
    const warmState = rHost ? app._hostAcctWarmState?.[rHost] : null;
    // gated on the warm state: a pre-verdict server sends no `verdicts` at
    // all, and a bare absence test would claim "checking…" forever there
    const verdictsCold = !!rHost && !app._hostVerdicts?.[rHost] && (warmState === 'pending' || warmState === 'error');
    // linked/held accounts run on the host's own/held login — never blocked
    // (PR #23 brought session-props up to the switcher's semantics); a valid
    // long-lived token keeps its own exemption (B-211a); macOS Keychain-
    // backed logins (localOnly) can never ship regardless of the opt-in.
    const hostOwnEmail = rHost
      ? String(app._hostOwnUsage?.[rHost]?.orgEmail || app._hostOwnEmailKnown?.[rHost] || '').trim().toLowerCase()
      : '';
    const acctEmailOf = (x) => String(x.email || (String(x.name || '').includes('@') ? x.name : '')).trim().toLowerCase();
    const hostLinked = (x) => { const v = vOf(x); if (v) return v.usable && v.how === 'host-login'; return bill.hostLogin && !!hostOwnEmail && acctEmailOf(x) === hostOwnEmail; };
    const hostSubHeld = (x) => { const v = vOf(x); if (v) return v.usable && v.how === 'host-held'; return bill.hostLogin && (app._hostSubsKnown?.[rHost] || []).includes(x.id); };
    const subBlocked = (x) => {
      if (x.pooled && Array.isArray(x.members) && !x.members.length) return true;   // (row B-6631) nobody is in it yet: a resume there is refused by name
      if (x.type === 'provider') return !!rHost;   // a third-party provider runs on this machine only (lane lg-providers U5 r1)
      if (rHost && x.hereOnly) return true;   // its harness sends no sign-in to another machine (antigravity)
      const v = vOf(x);
      // B-8703 follow (主开发 r919): ONE verdict with the billing menu — a dead long-lived token is not offered as a choice, a
      // LOCAL conversation's too (it was offered there with no word, saved for the resume, then refused by the server)
      if (oatDeadFor(x, v)) return true;
      if (v) return !v.usable; // verdict is authoritative — the same call the spawn makes
      return (x.oat && !oatExpiredBy(x)) ? false : (rHost
        && (!bill.apiKeys || x.type === 'subscription')
        && !hostLinked(x)
        && !hostSubHeld(x)
        && (rTransport === 'dial' || !shipSubs || x.localOnly));
    };
    // Suffix + tooltip for a blocked row: verbatim from the verdict when we
    // have one, honest about being a GUESS while the probe is out.
    const blockedNote = (x) => {
      const v = vOf(x); if (x.pooled && Array.isArray(x.members) && !x.members.length) return [t('nobody is in it yet'), t('Put an account into it in Manage agents first.')];
      if (rHost && x.hereOnly) return [t('this machine only'), t('“{name}” runs on this machine only. On another machine, pick that machine’s own login.', { name: x.name || '?' })];
      if (v?.reason === 'held-identity-mismatch') return [t('host login belongs to {email}', { email: heldWho(v, t) }), t('The login held on this machine for this account belongs to someone else — in Manage agents, use “Log in on {host} as “{name}”…”.', { host: s.hostName || (sidebar._hostsData?.hosts || []).find((h) => h && h.id === rHost)?.name || t('this machine'), name: x.name || '?' })];
      if (v?.reason === 'not-on-this-host') return [t('not logged in on this machine'), t('This account is signed in elsewhere — log it in on this machine, or run the session where it is signed in.')];
      if (v?.reason === 'never-signed-in') return [t('never finished signing in'), t('Complete this account’s login in Manage agents first.')];
      if (oatDeadFor(x, v)) return [t('long-lived token expired'), t('Re-mint it with «Re-mint “{name}”’s long-lived token…» on this line.', { name: x.name || '?' })];
      if (v?.reason === 'pool-local-only') return [t('this machine only'), t('Pooled accounts run on the local machine only.')];
      if (verdictsCold) {
        return warmState === 'error'
          ? [t('availability unknown'), t('Couldn’t reach this session’s machine to check which accounts it can use — this row is a guess from cached data.')]
          : [t('checking…'), t('Still checking which accounts this session’s machine can use — this row is a guess until it answers.')];
      }
      return [t('blocked on this host'), t('Subscription logins don’t ship to this machine — log in there, or use an API-key account')];
    };
    // «Default» names an account that runs on this machine only: marked, still a choice (the create refuses it by name). The machine's own login is named as that
    // machine's, the row the sentence points at
    const defHere = rHost ? accts.find((x) => x.hereOnly && x.id === app._accounts?.[bill.defaultIdField]) : null;
    for (const [v, label, blocked, acctRec] of [['', t('Default')], ['subscription', (rHost && bill.pickLoginHost) ? t(bill.pickLoginHost) : globalLabel], ...accts.map(x => [x.id, x.type === 'subscription' ? `${x.name} (${t('subscription')})` : (x.tail ? `${x.name} — API …${x.tail}` : x.name), subBlocked(x), x])]) {   // B-ba7d: no tail known ⇒ the name alone
      const o = document.createElement('option'); o.value = v;
      if (blocked) {
        const [why, tip] = blockedNote(acctRec || {});
        o.textContent = label + ' · ' + why;
        o.disabled = true; o.title = tip;
      } else o.textContent = label;
      if (!v && defHere) { const [why, tip] = blockedNote(defHere); o.textContent = label + ' · ' + why; o.title = tip; }
      acctSel.appendChild(o);
    }
    acctSel.value = [...acctSel.options].some(o => o.value === (savedCfg.account || '')) ? (savedCfg.account || '') : '';
    let stays = null;   // row B-206b: what becomes of the conversation's model on the account that is chosen; the press says it, then saves
    acctSel.onchange = () => { stays?.say(); sidebar.setSessionConfig?.(s, { ...(sidebar.getSessionConfig?.(s) || {}), account: acctSel.value }); };
    // r11158 → 主开发 r11175 (the house rule, the owner's words on a greyed control with a hint: «you will not let me» — a HARD LIMIT is said
    // in ONE plain sentence where the person is, visible with no hover (a phone has none), with the working path named; no greyed control):
    // an ACCOUNT-BOUND conversation whose row names the account that HOLDS it resumes there (resumeAccountOf: the row first), so «On
    // resume» STATES that account as text and its sentence stands under it. The saved pick is KEPT, untouched: a draw never writes
    // (B-b589), and it is used again only where the row names no account.
    const heldBy = accountBound(sbe) && !rHost ? keptAccountOf(sidebar._allSessions, sbe, s.backendSessionId || s.sessionId) : undefined;
    const heldOpt = heldBy ? [...acctSel.options].find(o => o.value === heldBy) : null;
    // row B-8604: an account saved with this conversation that the list does not have is shown for what it is: «Default» in its place would say what is not saved, and pressing that would change nothing (a select tells no change on the row it stands on)
    if (savedCfg.account && !heldBy && acctSel.value !== savedCfg.account) { const o = document.createElement('option'), gone = app._accounts?.answered === true && !app._accounts.held, off = (app._accounts?.notFor || []).find((x) => x.id === savedCfg.account && x.backend === sbe); o.value = savedCfg.account; o.disabled = true; o.textContent = off ? `${off.name} · ${t('not for this agent')}` : gone ? t('That account no longer exists') : t('checking…'); acctSel.prepend(o); acctSel.value = savedCfg.account; if (!gone) watchArrival(); }
    // r11205 N1: the holder names an account this page does not know — it was REMOVED (the conversation stays in that account's own
    // store): the resume's own words, as text; and before the list has answered, an account-bound conversation draws no choice either
    // r11214 P1: «REMOVED» ONLY ONCE THE ACCOUNTS LIST HAS ANSWERED, WITH A LIST, WITHOUT THAT ACCOUNT (the house rule, src/lib/oat-door.js,
    // r4586): a held list, a failed answer, or one not yet there is no «removed» — the not-yet line, or the hold's own words, as text
    const accNow = app._accounts || {};
    const accountsAnswered = accNow.answered === true && !accNow.held;
    const heldGone = !!heldBy && !heldOpt && accountsAnswered;
    const listCold = accountBound(sbe) && !rHost && ((!heldBy && !Array.isArray(sidebar._systemSessions)) || (!!heldBy && !heldOpt && !accountsAnswered));
    if (listCold) watchArrival();   // r11474 (2): the «not yet» line goes the moment its list answers
    if (heldGone || listCold) {
      const v = document.createElement('span');
      v.className = 'session-detail-value';
      v.style.cssText = 'flex:1;min-width:0;white-space:normal;overflow-wrap:anywhere';
      v.dataset.heldBy = heldBy || '';
      v.dataset.heldGone = heldGone ? '1' : '';
      v.textContent = heldGone ? t('The account this conversation lived in was removed — the conversation stays in that account’s own store, so no other account can resume it.') : (accNow.held ? heldWordsOf(accNow.held) : t('Its account is read from the list, which has not answered yet.'));
      acctRow.appendChild(v);
    } else if (heldOpt) {
      const v = document.createElement('span');
      v.className = 'session-detail-value';
      v.style.cssText = 'flex:1;min-width:0;white-space:normal;overflow-wrap:anywhere';
      v.dataset.heldBy = heldBy;
      v.textContent = heldOpt.textContent;   // the option's own words (a blocked holder says why after «·»)
      acctRow.appendChild(v);
    } else { acctRow.appendChild(acctSel); if (!rHost) stays = modelStaysNote(app, s, () => ({ account: acctSel.value, model: sidebar.getSessionConfig?.(s)?.model }), acctSel); }
    // B-8703 unit 2 (主开发 r700): an account whose long-lived token EXPIRED (oatDeadFor, the billing menu's own verdict) is a disabled
    // option (its tooltip says so) — the door is a
    // labelled button on THIS line that opens that account's own long-lived token dialog (the Manage Agents row menu's item opens it too)
    for (const x of accts) if (oatDeadFor(x, vOf(x))) { const b = document.createElement('button'); b.type = 'button'; b.className = 'mounts-btn need-door'; b.dataset.door = 'oat-remint'; b.textContent = t('Re-mint “{name}”’s long-lived token…', { name: x.name || '?' }); b.onclick = () => app._oatDialog?.(x.id, x); acctRow.appendChild(b); acctRow.classList.add('sp-doors'); }
    if (uiRow(sbe).billing) { bilSec.appendChild(acctRow); if (stays) bilSec.appendChild(stays.el); }   // row B-6631: a program that names no payer of its own (OpenCode) has none to pick: «Subscription» was offered there
    if (heldOpt) {
      // r11177 K1: ONE note, always drawn; «Switch billing…» opens the switcher on this conversation; a pick made for it before is said
      const pickedOpt = savedCfg.account && savedCfg.account !== heldBy ? [...acctSel.options].find(o => o.value === savedCfg.account) : null;
      const rowNow = () => findSession() || s;   // this window's own row: a waiting fork shows its source's id (row B-34bd)
      const r = document.createElement('div');
      r.className = 'session-detail-row';
      r.innerHTML = '<span class="session-detail-label"></span>';
      const note = heldAccountNote({ apart: app._accounts?.homeStorage?.[sbe] === 'other', machine: heldBy === 'subscription', picked: pickedOpt ? pickedOpt.textContent : '', onSwitch: (e) => app.showBillingSwitcher?.(rowNow(), { x: e.clientX, y: e.clientY }) });
      note.style.cssText = 'flex:1;min-width:0';
      note.dataset.heldWhy = heldBy;
      r.appendChild(note);
      bilSec.appendChild(r);
    }

    // ── Agent browser (agent browser P1, §3.2.5's EXPLAINING surface; named for the face since direction B) ──
    // The pinned profile + WHICH rung chose it + how many sessions share it,
    // and the same picker the card menu opens. Only for a live local session
    // with a browser key while the client holds the profile digest.
    // lane S2 (naive study 2, T5): the section prints THE browser fact (`browserFact`, the same line the chip and the
    // live view print — "work", or "pinned work · running nothing — work could not start"); it re-renders on the
    // active-sessions broadcast the fact rides (a pin shows at once, never only after a reopen); ONE line (a name never
    // wraps mid-word — the whole sentence is the tooltip); the window's own buttons (never the browser's white default).
    // 2026-09-28 (the naive-user verifier): the row WRAPS between its parts — at the default 400 px window the ellipsis
    // cut exactly the new words (who can use it, how many use it now) with no way to read them; the NAME and the
    // browser's chip stay whole on their line (style.css `.session-props-browser`)
    if (app._browserProfiles && s.browserFact && s.status === 'live' && s.webuiId && !s.host) {
      const brSec = section(t('Agent browser'));
      brSec.classList.add('session-props-browser');
      row(brSec, t('Browser'), app.browserPinSummaryHtml(s), { wrap: true });
      const brRow = document.createElement('div');
      brRow.className = 'session-detail-row';
      brRow.innerHTML = `<span class="session-detail-label">${escHtml(t('Pin'))}</span>`;
      const brBtn = document.createElement('button');
      brBtn.className = 'task-detail-btn session-props-browser-pin';
      brBtn.textContent = t('Agent browser profile…');
      brBtn.onclick = (e) => app.showBrowserProfilePicker(s, { x: e.clientX, y: e.clientY });
      brRow.appendChild(brBtn);
      // P2 (§4.4): the live view — the same window the card menu and the status-bar chip open
      const lvBtn = document.createElement('button');
      lvBtn.className = 'task-detail-btn session-props-browser-live';
      lvBtn.style.marginLeft = '6px';
      lvBtn.textContent = t('Live view');
      lvBtn.onclick = () => app.openBrowserLive({ sessionId: s.webuiId });
      brRow.appendChild(lvBtn);
      brSec.appendChild(brRow);
      // MULTIVIEW D4 (design-browser-multiview): THIS conversation's browser limit — the same value the Agent browser
      // window's own/cap chip steps (1..6); Default = its Task Group's default, else the instance setting (3)
      const capRow = document.createElement('div');
      capRow.className = 'session-detail-row';
      capRow.innerHTML = `<span class="session-detail-label">${escHtml(t('Browsers at once'))}</span>`;
      const capSel = document.createElement('select');
      capSel.className = 'toolbar-select session-props-browser-cap';
      { const o = document.createElement('option'); o.value = ''; o.textContent = t('Default'); capSel.appendChild(o); }
      for (let n = 1; n <= 6; n++) { const o = document.createElement('option'); o.value = String(n); o.textContent = String(n); capSel.appendChild(o); }
      capSel.value = Number.isInteger(s.browserCap) ? String(s.browserCap) : '';
      capSel.title = t('How many browsers this conversation (with its helpers) may run at once; the machine keeps its own ceiling');
      capSel.onchange = async () => {
        const r = await fetchJson('/api/browser/cap', { method: 'POST', body: JSON.stringify({ sessionId: s.webuiId, cap: capSel.value ? Number(capSel.value) : null }), headers: { 'Content-Type': 'application/json' } });
        if (!r || r.error) { showToast((r && r.error) || t('server unreachable'), { type: 'error' }); capSel.value = Number.isInteger(s.browserCap) ? String(s.browserCap) : ''; }
      };
      capRow.appendChild(capSel);
      brSec.appendChild(capRow);
    }
    // 2026-09-27: "Browser sessions (n)" — every run of this conversation's browser, each with its replay (the replay
    // window's list); a stopped conversation's too (found by its id through the bindings store). Shown once there are some.
    {
      const bc = browserSessionsCount(s, () => { if (root.isConnected) render(); });
      if (bc && bc.n > 0) {
        const host = root.querySelector('.task-detail-section.session-props-browser') || section(t('Agent browser'));
        const r = document.createElement('div');
        r.className = 'session-detail-row session-props-browser-sessions';
        r.innerHTML = `<span class="session-detail-label">${escHtml(t('Browser sessions ({n})', { n: bc.n }))}</span>`;
        const b = textBtn(t('Replay'), () => app.openBrowserReplay?.({ browserKey: (/^bk-[0-9a-f]{8}$/.test(String(s.browserKey || '')) ? s.browserKey : bc.browserKey) || null, conversation: s.backendSessionId || s.claudeSessionId || s.sessionId || null }), 'session-props-browser-replay');
        b.title = t('Every run of this conversation\'s browser, action by action');
        r.appendChild(b);
        host.appendChild(r);
      }
    }

    // ── Config overrides (summary; edit via the card ⚙) ──
    const cfg = sidebar.getSessionConfig?.(s) || {};
    const shown = { ...cfg, permission: savedMode(cfg) }, cfgBits = ['model', 'effort', 'permission'].filter(k => shown[k]).map(k => `${k}: ${shown[k]}`);
    // ONE header, however many of the rows below exist. `section()` APPENDS a
    // new header every time it is called, so the `cfgSec || section(...)`
    // idiom below was only ever correct while exactly ONE lazy row could
    // follow it; the moment a second one did (the 'Sending during a turn' row)
    // a codex session with no saved override — the common case — printed the
    // 'Config overrides' header TWICE (round-2 verifier's minor). The header
    // is now created at most once, on first demand.
    let cfgSecMemo = cfgBits.length ? section(t('Config overrides')) : null;
    const cfgSection = () => { if (!cfgSecMemo) cfgSecMemo = section(t('Config overrides')); return cfgSecMemo; };
    if (cfgSecMemo) row(cfgSecMemo, t('Saved'), escHtml(cfgBits.join(' · ')));

    // ── Model + effort: the EFFECTIVE value and WHICH FACT it is (B-6b6d) ──
    // The owner ruling: a resumed conversation keeps its OWN model/effort, and
    // the instance default only applies to a NEW session. That makes "where did
    // this value come from" a real question with four answers, and one the
    // panel cannot work out for itself — the conversation's own value and the
    // instance default are frequently the same string. So the SERVER states the
    // origin at spawn (src/resume-continuity.js) and it rides the session
    // record; `spawnValueOrigin` only decides how to show it, and still flips to
    // 'spawn' when a pick saved afterwards disagrees with the live value, so the
    // origin can never contradict the "(saved: …)" note next to it.
    const ORIGIN_LABEL = {
      chosen: () => t('your choice for this session'),
      conversation: () => t('this conversation\u2019s own value'),
      'task-group': () => t('Task-Group default'),
      instance: () => t('instance default'),
      spawn: () => t('what this session started with'),
      saved: () => t('saved \u2014 applies on the next resume'),
      harness: () => t('harness default \u2014 the agent\u2019s own config decides'),
    };
    {
      const originRow = (label, live, picked, stated, render) => {
        const shown = live || (picked || '');
        if (!shown) return;   // nothing commanded and nothing picked: no row rather than an empty claim
        // 'unknown' = a session that predates the stated origin and offers
        // nothing to compare (r2 review). It gets the VALUE and no
        // parenthetical \u2014 an origin we do not have must not be invented, and
        // "(instance default)" was wrong for every session whose model came
        // from the New Session dialog.
        const originKey = spawnValueOrigin(stated, live, picked);
        const originBit = ORIGIN_LABEL[originKey]
          ? ` <span class="chat-status-dim">${escHtml('(' + ORIGIN_LABEL[originKey]() + ')')}</span>` : '';
        const pendBit = (live && picked !== undefined && (picked || '') !== live)
          ? ` <span class="chat-status-dim">${escHtml(t('(saved: {v} \u2014 applies on the next resume)', { v: picked || t('agent default') }))}</span>` : '';
        row(cfgSection(), label,
          `${escHtml(render ? render(shown) : shown)}${originBit}${pendBit}`,
          // an origin row states TWO facts; the second must not be the one the
          // ellipsis eats (375x667: it is the last thing on the line)
          { wrap: true });
      };
      originRow(t('Model'), s.spawnModel || '', cfg.model, s.modelOrigin);
      if (hasEffortMenu(s.backend || 'claude')) { // the declared ui.effortLevels (lane effort-menu-per-harness)
        originRow(t('Effort'), s.effort || '', cfg.effort, s.effortOrigin,
          (v) => effortDisplay(s.backend || 'claude', v, { model: s.spawnModel || '' }));
      }
    }

    // ── Response style, EFFECTIVE + its ORIGIN (2.369.58) ──
    // Two different facts, and the panel says which is which: `s.outputStyle`
    // is what the LIVE session actually runs with (server truth, null = no key
    // was ever sent), `cfg.outputStyle` is the pick saved for this conversation.
    // Before this, a codex session silently ran a hardcoded 'pragmatic' while
    // the panel showed nothing at all.
    const rsCaps = responseStyleCaps(s.backend || 'claude');
    if (rsCaps.values.length) {
      const live = s.outputStyle || '';           // server truth for a LIVE session ('' = no key was ever sent)
      const picked = cfg.outputStyle;             // undefined = never picked here
      // Three different facts, said apart. A STOPPED session has no live value
      // at all, so a saved pick must not be reported as "the harness default".
      const shown = live || (picked || '');
      // The origin is decided by COMPARING the two, not by "does a pick exist"
      // (2.369.58): with a live 'Explanatory' and a saved 'Concise' the old
      // rule called the live value "your choice for this session" while the
      // note beside it said the choice had not landed yet.
      // ONE label map for all three rows (above) — a second copy is how the
      // same fact starts being worded two ways in one panel.
      const origin = ORIGIN_LABEL[responseStyleOrigin(live, picked)]();
      const pendBit = (live && picked !== undefined && (picked || '') !== live)
        ? ` <span class="chat-status-dim">${escHtml(t('(saved: {v} \u2014 applies on the next resume)', { v: picked || t('agent default') }))}</span>` : '';
      row(cfgSection(), t('Response style'),
        `${escHtml(shown || t('agent default'))} <span class="chat-status-dim">${escHtml('(' + origin + ')')}</span>${pendBit}`,
        { wrap: true });   // same family, same reason
    }

    // ── Per-session git worktree (owner ruling 9) ──
    // TWO facts, said apart, exactly like the response-style row above — and
    // they are genuinely different things, so they never share a control:
    //   · `s.worktree` / `s.worktreePath` = what THIS RUN is, decided by the
    //     CLI's own init frame (the arbiter, both directions: a worktree it
    //     could not re-enter turns the live fact OFF). Read-only by nature —
    //     a running process cannot be moved into or out of a checkout.
    //   · `cfg.worktree` = the standing PICK for this conversation, which is
    //     what a fork (and a restart from this config) asks for. That one is
    //     the CHECKBOX, mirroring the New Session dialog's row.
    // A resume is deliberately NOT in that list: `--worktree` is emitted on a
    // new session and on a fork only, because the CLI records the binding on
    // the conversation and re-enters it by itself (2.1.257 `worktreeSession`,
    // stripped by --fork-session) — a second flag would create a SECOND tree.
    // The hint says exactly that, so an unticked box is never a broken promise.
    // Gated on the CAPS MIRROR, never on a backend id.
    {
      const wtCaps = worktreeCapsFor(s.backend || 'claude');
      const live = !!s.worktree;
      if (wtCaps.supported) {
        const sec = cfgSection();
        const lbl = document.createElement('label');
        lbl.className = 'session-props-group';
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        // ONE rule, shared with the fork path (worktreePick): an absent pick
        // shows what this RUN is, and the box the user is looking at is
        // therefore exactly what a fork of this conversation will ask for.
        cb.checked = worktreePick({ saved: cfg.worktree, live });
        // The pick is TRI-STATE and written as a BOOLEAN: `false` has to
        // persist, or unticking the box while the run IS isolated is a control
        // that re-checks itself on the next render (accept-and-ignore) — and
        // the fork would keep inheriting a preference the user just revoked.
        cb.onchange = () => sidebar.setSessionConfig?.(s, { ...(sidebar.getSessionConfig?.(s) || {}), worktree: cb.checked });
        const txt = document.createElement('span');
        txt.textContent = t('Run in a git worktree');
        lbl.append(cb, txt);
        sec.appendChild(lbl);
        const hint = document.createElement('div');
        hint.className = 'empty-hint';
        hint.textContent = t('Applies when a new session or a fork starts. A resume re-enters whatever worktree the CLI recorded for this conversation, so it cannot gain or lose one.');
        sec.appendChild(hint);
        // What this RUN actually is — the CLI's own word, or an honest absence.
        if (live) {
          const r = row(sec, t('Git worktree'), s.worktreePath
            ? `<span class="session-detail-path">${escHtml(s.worktreePath)}</span>`
            : escHtml(t('on \u2014 the CLI has not reported the directory yet')),
          s.worktreePath ? { copy: s.worktreePath } : {});
          r.classList.add('sp-wrap');
        } else if (cfg.worktree === true) {
          // Ticked, but this run is not isolated — say so rather than letting
          // the checkbox imply otherwise (the CLI clears a binding whose
          // worktree is gone, and a resume can never create one).
          row(sec, t('Git worktree'), `<span class="chat-status-dim">${escHtml(t('not isolated in this run'))}</span>`);
        }
      }
    }

    // ── What a send DURING a running turn does here (2026-09-07) ──
    // The HARNESS row, not the live intersection: a properties panel describes
    // what this KIND of agent does, and it is opened on stopped sessions too.
    // A harness with no queue surface (shell has no turn) gets NO row — the
    // owner's rule for the chord is the same one here: 不支持queue的就不显示.
    // Claude reads «Enter hands it to the running turn · Alt+Enter queues it»
    // since 2.369.361 (lane claude-steer-inject, the owner's ruling «A»).
    {
      const sm = composerSendModes(getBackendMeta(s.backend || 'claude')?.caps?.inputModes);
      if (sm.showHint) {
        // Enter's door first, then the second key's — the SAME table the composer draws (lane claude-steer-inject)
        const bits = [];
        if (sm.enterDoor === 'queue') bits.push(t('Enter queues it — it runs after this turn'));
        if (sm.enterDoor === 'steer') bits.push(t('Enter hands it to the running turn — the agent reads it at its next tool call'));
        // B-f3d9 follow (主开发 r10099 (4)): where the harness's steer is a stop, the row says the stop
        if (sm.altDoor === 'steer') bits.push(sm.steerStops ? t('Alt+Enter stops the running turn and runs the message first (what the turn already did stays)') : t('Alt+Enter injects it into the running turn (the agent sees it at its next reply)'));
        if (sm.altDoor === 'queue') bits.push(t('Alt+Enter queues it until the turn ends — editable until then'));
        row(cfgSection(), t('Sending during a turn'), escHtml(bits.join(' \u00b7 ')));
      }
    }

    // lane bypass-no-prompts: the asks the bypass door answered for this conversation (this run)
    if (s.autoAllowed > 0) row(cfgSection(), t('Auto-allowed under bypass'), escHtml(t('{n} this run', { n: String(s.autoAllowed) })));
    folderAnswerRow(s, (label, html) => row(cfgSection(), label, html, { wrap: true }), () => { if (root.isConnected) render(); });   // row B-d4c0
    // ── Permission rules (READ-ONLY, owner ruling 10) ──
    // "Where does this rule come from" for THIS session. Gated on the caps row
    // (`permissionRules`), never on a backend id — a harness with no rule
    // surface (shell) gets no section at all, and one that only answers for
    // the whole machine (opencode: the serve reports ONE resolved config with
    // no per-key origin) says so instead of pretending it is session-scoped.
    // HUMAN-TRIGGERED: the tree loads on the button, never on render — the
    // codex rung asks the session's own agent (a 20s round trip on ITS
    // app-server), and a panel that re-rendered on every broadcast would ask
    // it again on every broadcast.
    //
    // …WHICH IS EXACTLY WHY THE LOADED RECORD IS KEPT ON THE WINDOW (round-3
    // verifier, reproduced at 375×667): `render()` starts with
    // `body.innerHTML = ''` and re-runs on every 'active-sessions' broadcast —
    // i.e. continuously while the session you opened Properties for is
    // working. The tree the user just paid an agent round trip for vanished
    // within a second and the button went back to "Show rules…". The record is
    // re-RENDERED (never re-fetched: nothing here may talk to the agent
    // without a click) and it is keyed by the QUERY it answered, so if the
    // session's backend/cwd/host changes underneath, the stale tree is dropped
    // rather than relabelled — a tree is an answer to one specific question.
    {
      const prCaps = permissionRulesCaps(s.backend || 'claude');
      if (prCaps.source) {
        const prSec = section(t('Permission rules')); prSec.classList.add('session-props-rules');
        const hint = document.createElement('div');
        hint.className = 'agents-note';
        hint.textContent = prCaps.session
          ? t('Read-only: which rule comes from which file or layer.')
          : t('Read-only, and machine-wide: this agent reports one resolved set of rules, not a per-session one.');
        prSec.appendChild(hint);
        { const added = ruleAddedNote(s.backend || 'claude'); if (added) prSec.appendChild(added); }
        const query = {
          backend: s.backend || 'claude',
          scope: prCaps.session ? 'session' : 'instance',
          sessionId: prCaps.session ? (s.webuiId || '') : '',
          // TWO fields of a merged session record, both of which have been
          // wrong here before (round-2 verifier, both reproduced):
          //  · `s.host` is the field. `s.hostId` does not exist on a session
          //    — it is an OPENSPEC name (session-card.js / sidebar-tasks.js
          //    both MAP `hostId: s.host` when they build one), so reading it
          //    here sent `host=` EMPTY for every remote session and the
          //    server's `remote-session` guard never fired: the panel showed
          //    THIS machine's ~/.claude/settings.json as the remote
          //    session's rules.
          //  · `s.cwd` on a merged record is the host-labeled DISPLAY string
          //    ("box: /home/u/proj", sidebar.js _merge) — the 2.225.2 law
          //    says it must never reach an operation, and a settings-file
          //    reader is an operation. Strip it here too, so a mistake in
          //    ONE of the two fields cannot compose a fake path either.
          cwd: stripCwdHostLabel(s.cwd || ''),
          host: s.host || '',
        };
        const queryKey = JSON.stringify(query);
        const tree = document.createElement('div');
        const btn = document.createElement('button');
        btn.className = 'task-detail-btn';
        const held = winInfo._permRulesLoaded;
        const haveHeld = !!held && held.key === queryKey && !!held.record;
        btn.textContent = haveHeld ? t('Reload rules') : t('Show rules…');
        if (haveHeld) renderInto(tree, held.record);
        btn.onclick = () => {
          btn.disabled = true;
          loadInto(tree, query)
            .then((rec) => {
              if (!rec) return;
              winInfo._permRulesLoaded = { key: queryKey, record: rec };
              // A broadcast that lands WHILE the read is in flight rebuilt the
              // section around a now-detached tree, and loadInto correctly
              // refuses to paint a detached node — so the answer would have
              // been held and never shown. Repaint from the held record (no
              // second fetch, so the click is still the only thing that ever
              // asks the agent).
              if (!tree.isConnected) render();
              if (winInfo._rulesFocus) { winInfo._rulesFocus = false; scrollToRules(); }   // (the section was too short for it before they stood there)
            })
            .finally(() => { btn.disabled = false; btn.textContent = t('Reload rules'); });
        };
        prSec.append(btn, tree);
      }
    }

    // ── Task Groups (every one it belongs to is ticked; the tick taken off takes it out, one that is in by a folder too: row B-34bd) ──
    const tgSec = section(t('Task Groups'));
    const explicitIds = new Set((sidebar._getSessionTasks?.(s) || []).map(t => t.id));
    const belonged = sidebar._getSessionTaskGroups?.(s) || [];
    const byId = new Map(belonged.map(t => [t.id, t]));
    for (const g of (sidebar._tasks || []).filter(x => !x.archived && !(x.led && x.led.making))) {   // (row B-5418: a team that is still being made is nobody's to join)
      const isExplicit = explicitIds.has(g.id);
      const viaFolder = !isExplicit && byId.has(g.id);
      const lbl = document.createElement('label');
      lbl.className = 'session-props-group';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = isExplicit || viaFolder;
      // the handler keeps the group's ID, never the group (lane-redact verify r5, a heap snapshot: under the select guard
      // this section outlives a broadcast, and a closure over `g` kept its whole record — Activity notes included)
      const gid = g.id;
      cb.onchange = () => tickBack(cb, cb.checked ? sidebar._taskBind(gid, s) : sidebar._taskUnbind(gid, s));   // (it leads that team and the person kept it there, or the hub refused: the tick says again how it stands)
      const txt = document.createElement('span');
      txt.textContent = g.title + (viaFolder ? t(' (folder)') : '');
      {
        const c = app.sidebar?.getTaskColor ? app.sidebar.getTaskColor(g) : taskGroupColor(g);
        if (c) { const dot = document.createElement('span'); dot.className = 'tvg-dot'; dot.style.setProperty('--g-color', c); lbl.append(cb, dot, txt); }
        else lbl.append(cb, txt);
      }
      tgSec.appendChild(lbl);
    }
    if (!(sidebar._tasks || []).filter(t => !t.archived).length) tgSec.insertAdjacentHTML('beforeend', `<div class="empty-hint">${escHtml(sidebar._tasksUnread ? t("Task Groups cannot be read right now — For you says why") : t('No Task Groups yet'))}</div>`);

    // ── What it may use (unit what-it-may-use — the owner, 2026-11-17) — every door, by what, read from the hub; MOUNTED ONCE
    // per window: its element rides every render (a broadcast repaints this body; the section refetches on its own events only)
    {
      const muSec = section(t('What it may use'));
      muSec.classList.add('session-props-may-use');
      if (!winInfo._mayUse) winInfo._mayUse = mountMayUse(app, mayUseRef, { onPainted: onMayUsePainted });
      muSec.appendChild(winInfo._mayUse.el);
      if (winInfo._mayUseFocus) scrollToMayUse();
    }

    // ── Agent permissions: Group manager delegation (issue #21) ──
    // Double-gated: this per-session toggle AND the global setting
    // agents.allowGroupManagement must both be on for /api/agent/group-admin.
    // Not on a fork that waits for its first message: it is kept by a conversation's id, and that one is its source's still (row B-34bd)
    if (!s.early?.fork) {
      const mgrSec = section(t('Agent permissions'));
      const lbl = document.createElement('label');
      lbl.className = 'session-props-group';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = !!(sidebar.getSessionConfig?.(s) || {}).groupManager;
      cb.onchange = () => sidebar.setSessionConfig?.(s, { ...(sidebar.getSessionConfig?.(s) || {}), groupManager: cb.checked || undefined });
      const txt = document.createElement('span');
      txt.textContent = t('Group manager — may organize ALL Task Groups from its CLI (not just its own)');
      lbl.append(cb, txt);
      mgrSec.appendChild(lbl);
      const hint = document.createElement('div');
      hint.className = 'empty-hint';
      if (app.settings?.get('agents.allowGroupManagement')) hint.textContent = t('Globally enabled — a designated session can list/create/configure/bind EVERY group and act on any of them with --group (audited in each group\'s activity log). The agent is told about these powers on its next turn.');
      else hint.appendChild(needLine({ words: t('Also needs “Allow agents to manage Task Groups” — it is off.'), tone: 'off', doors: [settingsDoor(app, 'agents.allowGroupManagement', { label: t('Turn on…') })] }));
      mgrSec.appendChild(hint);
    }

    // ── Background Work: auto-notify visibility (2.344.0, owner request) ──
    // READ-ONLY effective state for this session's conversation: global
    // setting > any bound group's tri-state (explicit OFF wins). The toggles
    // themselves live in Settings → Integration and the Task Group window.
    {
      const bwSec = section(t('Background Work'));
      const globalOn = app.settings?.get('agents.jobNotify') !== false;
      // same membership set as the Task Groups section above (explicit binds
      // + folder-derived) — a job's owner snapshot is taken from these
      const memberIds = new Set([...explicitIds, ...byId.keys()]);
      const groups = (sidebar._tasks || []).filter(g => !g.archived && memberIds.has(g.id) && (g.jobNotify === true || g.jobNotify === false));
      const offGroup = groups.find(g => g.jobNotify === false);
      const onGroup = groups.find(g => g.jobNotify === true);
      const eff = offGroup ? false : onGroup ? true : globalOn;
      const src = offGroup ? t('group “{name}”', { name: offGroup.title }) : onGroup ? t('group “{name}”', { name: onGroup.title }) : t('global setting');
      const rowEl = document.createElement('div');
      rowEl.className = 'session-detail-row';
      rowEl.innerHTML = `<span class="session-detail-label">${escHtml(t('Job auto-notify'))}</span><span class="session-detail-value">${escHtml(eff ? t('On') : t('Off'))} · ${escHtml(src)}</span>`;
      bwSec.appendChild(rowEl);
      const hint = document.createElement('div');
      hint.className = 'empty-hint';
      // lane ui-plain-words (task-groups-16): ONE plain line; the mechanics (closed ⇒ queued, where it is switched) fold under 技术细节
      hint.textContent = eff ? t('Background jobs tell this conversation when they finish or need input.') : t('This conversation is not told when its background jobs finish — the agent has to check by itself.');
      { const d = settingsDoor(app, 'agents.jobNotify', { label: t('Change…'), kind: 'secondary' }); if (d) hint.append(' ', needDoorButton(d)); } // lane ui-needs-a-button pick 5
      bwSec.appendChild(hint);
      const bwFold = techFold([eff
        ? t('Background jobs owned by this conversation message it when they finish, fail, get parked, or ask for input; while it is closed, notifications queue and inject at resume. Each Task Group can also set its own.')
        : t('This conversation is NOT notified when its background jobs finish — agents must poll. Each Task Group can also set its own.')]);
      if (bwFold) bwSec.appendChild(bwFold);
      // B-70f9 ② (design §9): the jobs this conversation OWNS — glyph · name · state; a click opens the Background Work
      // panel at that job. Read-only here; when a person ENDS or archives the conversation, one notice names those still running with «Stop these too» (B-70f9 ②).
      {
        const conv = s.backendSessionId || s.claudeSessionId || '';
        const oj = ownedJobs(conv, () => { if (root.isConnected) render(); });
        drawnJobsKey = oj ? oj.key ?? null : null;   // r10600: what this draw showed of them (a job change draws only when it moved)
        const rows = oj && Array.isArray(oj.rows) ? oj.rows : null;
        const list = document.createElement('div');
        list.className = 'session-detail-row sp-owned-jobs';
        const label = document.createElement('span');
        label.className = 'session-detail-label';
        label.textContent = t('Background jobs');
        const val = document.createElement('span');
        val.className = 'session-detail-value';
        if (!rows) val.textContent = conv ? t('Loading…') : t('No conversation id yet');
        else if (!rows.length) val.textContent = t('None — no background job belongs to this conversation');
        else for (const j of rows) {
          const a = document.createElement('button');
          a.type = 'button';
          a.className = 'sp-owned-job';
          a.dataset.jobId = j.id;
          a.dataset.state = j.state;
          if (isCleared(j)) a.classList.add('rc-cleared');
          a.textContent = `${j.glyph} ${isCleared(j) ? clearedText() : j.name} · ${t(j.words)}`;
          a.title = t('Open it in Background Work');
          a.onclick = () => app.openJobs?.({ focusJobId: j.id });
          val.appendChild(a);
        }
        list.append(label, val);
        bwSec.appendChild(list);
      }
      // HOW a notification reaches a BUSY session — derived from the harness
      // capability row (backend-caps peerDelivery + inputModes.steer), never
      // from a backend id. Owner decision 2026-09-07: notifications STEER,
      // human messages QUEUE, and a steer carries only itself.
      if (eff) {
        const lane = notificationDeliveryFor(s.backend || 'claude');
        const laneRow = document.createElement('div');
        laneRow.className = 'session-detail-row';
        const laneValue = lane === 'steer' ? t('Steered into the running turn')
          : lane === 'queue' ? t('Queued — runs after the current turn')
            : lane === 'cli-inbox' ? t('The CLI decides (it queues mid-turn itself)')
              : t('Stashed — injected at the next turn');
        laneRow.innerHTML = `<span class="session-detail-label">${escHtml(t('While busy'))}</span><span class="session-detail-value">${escHtml(laneValue)}</span>`;
        bwSec.appendChild(laneRow);
        const laneHint = document.createElement('div');
        laneHint.className = 'empty-hint';
        laneHint.textContent = lane === 'steer'
          ? t('A notification arriving mid-turn joins the RUNNING turn and carries only itself — the input queue is untouched, and several notifications merge into one injection (Codex TUI parity). Messages from other agents are different: they QUEUE and run as their own turn, because a person\u2019s message is its own task.')
          : lane === 'queue' ? t('This harness has no steer verb, so a notification arriving mid-turn waits in the input queue and runs as its own turn afterwards — like a message from another agent.')
            : lane === 'cli-inbox' ? t('Delivery goes through the CLI\u2019s own inbox: it queues a mid-turn notification itself and opens a turn when the session is idle. Same for messages from other agents.')
              : t('This harness has no live delivery lane, so notifications and agent messages are stashed and injected at the session\u2019s next turn.');
        // lane ui-plain-words (task-groups-16): how a notification is delivered is mechanics — under ONE fold, never a paragraph
        const laneFold = techFold([laneHint.textContent], { summary: t('How it is delivered') }); // closure F6: its own title beside the other fold
        if (laneFold) bwSec.appendChild(laneFold);
      }
    }

    // ── Agent steps (native TODO) ──
    const stepSec = section(t('Agent steps'));
    const stepList = document.createElement('div');
    stepList.className = 'session-steps-list';
    stepList.innerHTML = `<div class="empty-hint" style="padding:2px 0">${escHtml(t('Loading…'))}</div>`;
    if (stepsHeld) stepList.style.minHeight = stepsHeld + 'px';
    stepSec.appendChild(stepList);
    stepsEl = stepList; stepsTodo = JSON.stringify(s.todo ?? null);   // r11438: what this draw's steps are of (the settle compares it)
    fillSteps(stepList, s);
    // ── B-437e U1, THE FILES SWITCH (the owner's A, 2026-11-28 — 主开发 r5719 / r5725): the conversation's OWN setting, OFF by default,
    // the LAST of its settings. The CLI reads it at its start (src/file-checkpoints.js): the state line says whether it is in effect,
    // since when, or what it waits for — never a greyed box; where it cannot act (not a Claude chat) no box, one sentence why
    {
      const fcSec = section(t('Rewinding files'));
      const cfgNow = () => sidebar.getSessionConfig?.(s) || {};
      const fm = filesSwitchModel({ s, want: cfgNow().fileCheckpoints === true, rewind: backendFeatureCaps(s.backend || 'claude').checkpoints });   // the rewind door's declared row
      const line = (words, cls = 'empty-hint') => { const d = document.createElement('div'); d.className = cls; d.textContent = words; fcSec.appendChild(d); return d; };
      if (!fm.offered) line(fm.why);
      else {
        const lbl = document.createElement('label');
        lbl.className = 'session-props-group session-props-files-switch';
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = cfgNow().fileCheckpoints === true;
        cb.onchange = () => { sidebar.setSessionConfig?.(s, { ...(sidebar.getSessionConfig?.(s) || {}), fileCheckpoints: cb.checked || undefined }); render(); };   // OVER the saved config; on or absent (never a stored false)
        const txt = document.createElement('span');
        txt.textContent = fm.label;
        lbl.append(cb, txt);
        fcSec.appendChild(lbl);
        line(fm.cost);
        { const where = techFold([t('Where Claude keeps them: {path}', { path: fm.where }), t('VibeSpace never removes these copies; Claude itself decides how long they stay.')]); if (where) { where.querySelector('.tech-fold-line')?.classList.add('tech-fold-path'); fcSec.appendChild(where); } }   // the folder's path and who clears it: in the fold, never in the face (r5839 (7)); the path in its fixed-width face (r5967 (c))
        if (fm.door === 'setting') fcSec.appendChild(needLine({ words: fm.stateLine, tone: 'off', doors: [settingsDoor(app, 'accounts.cliSelfMeasure', { label: t('Turn on…') })] }));   // r5839 (3): the setting that decides is one press away
        else line(fm.stateLine, 'session-props-files-state');
        if (fm.door === 'restart' && typeof app.restartConversationInPlace === 'function') { const rb = textBtn(restartDoorWords(), () => app.restartConversationInPlace(s)); rb.prepend(uiIcon('refresh', 12)); fcSec.appendChild(rb); }   // the tree's own icon, never a glyph (r5839 (7))
      }
    }
    refocus(kept);
    lastViewSig = viewSig();
    body.scrollTop = keepTop;
  };

  render();
  // Debounced (audit round-2, high): 'active-sessions' fires every 5s poll +
  // every broadcast — an open Properties window re-rendered its whole body
  // (plus a /api/session-todos fetch) each time. 300ms trailing-edge coalesce.
  let renderTimer = null, burstAt = 0, nowWord = null;
  const statusNamesMe = (msg) => {
    const s = findSession();
    const mine = new Set([refKey, s && s.webuiId ? 'webui:' + s.webuiId : null].filter(Boolean));
    return [...Object.keys(msg.statuses || {}), ...(msg.removed || []), ...(msg.cleared || []).map((c) => c && c.key)].some((k) => mine.has(k));
  };
  // r10600 (lane card-door-in-chat): what a burst asked for, done ONCE when it settles — a status of THIS conversation repaints its
  // «Now» line in place and refetches the history (one fetch in flight); a job change re-asks the jobs it owns and draws only when
  // they moved; every other kind draws the window only when what it shows moved (viewSig)
  const due = { draw: false, status: false, jobs: false, force: false };
  const settle = () => {
    renderTimer = null; burstAt = 0;
    if (closed) return;
    const s = findSession();
    if (s && s.host) askAccounts(s.host);   // r10732: the check the first draw starts is asked again at every settle (where the old draw asked it): its retry lives
    if (due.status && s) { const nv = root.querySelector('.sp-now-value'); if (nv) { const h = nowHtml(s); if (nv.innerHTML !== h) nv.innerHTML = h; } fetchHistory(); }
    if (due.jobs && s) { const conv = s.backendSessionId || s.claudeSessionId || ''; ownedJobs(conv, () => { if (root.isConnected && (ownedJobsMemo.get(conv)?.key ?? null) !== drawnJobsKey) render(); }); }
    const word = JSON.stringify((s && s.says) || null); if (s && word !== nowWord) { nowWord = word; const nv = root.querySelector('.sp-now-value'); if (nv) { const h = nowHtml(s); if (nv.innerHTML !== h) nv.innerHTML = h; } }   // row B-1c52: a terminal's own word moves with every turn: its line alone
    const draw = due.force || !s || (due.draw && viewSig() !== lastViewSig);
    due.draw = due.status = due.jobs = due.force = false;
    if (draw) render();
    // r11438: the steps' own road — the row's todo moved (a working conversation's step) and nothing the window shows did: the steps list
    // alone is asked again into its kept element, never a whole draw
    else if (s && stepsEl && stepsEl.isConnected && JSON.stringify(s.todo ?? null) !== stepsTodo) { stepsTodo = JSON.stringify(s.todo ?? null); fillSteps(stepsEl, s); }
  };
  // r10732 R2: a burst that never pauses still settles — the trailing wait is bounded (2 s from the burst's first arrival)
  const soon = () => { const now = Date.now(); if (!burstAt) burstAt = now; clearTimeout(renderTimer); renderTimer = setTimeout(settle, Math.max(0, Math.min(300, burstAt + 2000 - now))); };
  const onMsg = (msg) => {
    // G2 (verify r1): the owned-jobs list follows every job change (a clear's jobs-updated included) — dropped, re-asked
    if (msg.type === 'jobs-updated') { dropOwnedJobs(); due.jobs = true; soon(); return; }
    if (!['tasks-updated', 'session-status-updated', 'active-sessions', 'accounts-updated', 'user-state-updated'].includes(msg.type)) return;
    // lane task-group-fanout: a delta that moves nothing this window draws (an Activity line, a Backlog item; another
    // conversation's status) repaints nothing — and refetches no history
    if (msg.type === 'tasks-updated' && !metaChanged(msg)) return;
    if (msg.type === 'session-status-updated') { if (typeof msg.seq === 'number' && !statusNamesMe(msg)) return; due.status = true; soon(); return; }
    due.draw = true; soon();
  };
  app.ws.onGlobal(onMsg);
  // a start fact of THIS conversation changed (its status bar's 'vs-start-facts'): the «At its start» section re-reads it
  window.addEventListener('vs-start-facts', (e) => {
    const s = findSession(); if (!s || !e.detail || (e.detail.sessionId !== s.webuiId && e.detail.sessionId !== s.sessionId)) return;
    due.force = true; soon();
  }, { signal: winInfo._listenerCtl?.signal });
  // lane S2 (naive study 2, T5: "Esc does not close it"): Esc closes the Properties window when focus is inside it
  // and nothing of its own is open — a floating popover / an open <select> list takes the key first (the global
  // `data-popover` protocol in app.js runs on the same keydown and removes those; a composing IME keeps it)
  winInfo.element?.addEventListener?.('keydown', (e) => {
    if (e.key !== 'Escape' || e.isComposing || e.defaultPrevented) return;
    if (document.querySelector('[data-popover]')) return;
    if (e.target && e.target.tagName === 'SELECT') return;
    e.preventDefault(); e.stopPropagation();
    try { if (typeof app.wm.requestClose === 'function') app.wm.requestClose(winInfo.id); else app.wm.closeWindow(winInfo.id); } catch { /* already closing */ }
  }, { signal: winInfo._listenerCtl?.signal });
  if (winInfo.element && !winInfo.element.hasAttribute('tabindex')) winInfo.element.tabIndex = -1; // focusable, so a click in it gives it the key
  const prevClose = winInfo.onClose;
  winInfo.onClose = () => { closed = true; clearTimeout(renderTimer); if (hist.ctl) { try { hist.ctl.abort(); } catch { } } app.ws.offGlobal(onMsg); try { winInfo._mayUse?.destroy(); } catch { } prevClose?.(); };   // r10732 R1
  if (section === 'rules') showRules();
  return winInfo;
}

// ── openSpec ACTION REGISTRATION (Plugin Ph1) ── opens a 'task'-kind window (kind owned by task-detail.js)
registerOpenAction({ action: 'openSessionProps', type: 'task', replay: (app, spec, { syncId } = {}) => app.openSessionProps(spec.sessionKey, { syncId }) });
