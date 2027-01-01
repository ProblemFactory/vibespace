import { escHtml, showToast, showContextMenu } from './utils.js';
import { t, tc, deviceLocale } from './i18n.js';
import { dateOf } from './page-time.js'; // lane ui-language: the ONE formatter of a time / number a person reads
import { maskedNoteOf } from './foryou-links.js'; // lane mask-value-shape: a link a belt masked inside says so (THE note, one rule with For you)
import { registerOpenAction } from './window-types.js';
// the ONE backlog order every reader shares (PURE CJS, esbuild interop like
// backend-caps): open by priority high → normal → low, newest first within one
import { BACKLOG_ROW_FIELDS, PRIORITIES, normalizePriority, priorityMarker, sortBacklog } from '../backlog-select.js';
// "Clear content…" (2026-09-28): the ONE confirm dialog + request path, and the cleared sentence's words
import { clearRecords, isCleared, clearedText } from './record-clear-ui.js';
import { touches, windowVerdict } from '../task-delta.js'; // PURE (lane task-group-fanout): does a tasks-updated delta concern this group
import { matchSnippet } from '../record-clear.js'; // PURE: why a Find matched a row whose note does not say it (the dialog's line)
import { enterSubmits } from './chat-enter-keys.js';
import { left, blurCommits } from './blur-commit.js';
import { boundLine } from './too-long.js'; // r19123: words past their bound are not sent, said under their box
import { personInput, personPut, fillHeld, holdFill, PROSE } from './person-input.js';   // B-b589: the add boxes commit on blur only what a person put there (lane task-group-context: they save when left, after the release)
import { whenOn, timeOn, pageZone } from './owner-facts.js'; // B-7960 a: the board's times = the agents' words (the owner's zone, named)
import { nameOfConv } from '../session-name.js';   // what a conversation is called, in every place

/**
 * Task Group log viewer — a full-window browser for the two lists that
 * outgrow the task-detail editor: the Backlog (2.122.0 — the group's parking
 * lot for NON-immediate items: deferred decisions, "later" work; NOT the
 * removed 2.121.0 checklist of agent work items) and the Activity log (up to
 * 500 entries). Entry points: the ⧉ buttons on those sections in task-detail
 * + the board header context menu.
 *
 * Both tabs carry SESSION ATTRIBUTION: activity entries show which session
 * filed them; backlog items show who parked them and who resolved them.
 * Clicking a session chip filters the view to that session.
 */

// A NOTE NOT SENT OUTLIVES ITS BOX (r18884): another tab of the window and ✕ end a viewer, and the note box with it. The person's own words, this page's memory
const OWED = new Set();   // { task, id, no, words, next } = the notes no box shows; `id` = the mark one was sent with, `no` = its place in the order they were written, `next` = the box that showed it then
const STANDS = new Set();   // { task, box, back, say } = the note boxes that stand; `back` = the notes at its head that came back into it, in their order; `say` = the line under it looks again
let SENT = 0;
const PARK = new Set();   // { task, add, hold, next } = what stood in «+ Park an item» as its viewer ended, where no box shows it; `next` = told of an answer that comes later
const EDITS = new Set();   // { task, id, text, opened, ti, ta, ps, view } = the open editors of Backlog rows whose viewer ended (r19123): ONE object from its opening to its end, whichever viewer shows it (`view`; none here)
const noteMark = () => { const a = new Uint8Array(3); crypto.getRandomValues(a); return `P-${Array.from(a, (x) => x.toString(16).padStart(2, '0')).join('')}`; };   // (the log's own form of an id)
const joined = (...words) => words.filter(Boolean).join(' '), headOf = (h) => joined(...h.back.map((o) => o.words)), sinceIn = (h) => h.box.value.slice(headOf(h).length).replace(/^ /, '');
/** the notes that came back stand at their box's head, in the order they were written, and what was typed since behind them */
const layBack = (h, back) => {
  const { box } = h, was = box.value, since = sinceIn(h), at = box === document.activeElement ? [box.selectionStart, box.selectionEnd] : null;
  h.back = back.sort((a, b) => a.no - b.no); const now = joined(headOf(h), since); if (now === was) return;
  box.value = now; h.say?.(); if (at) box.setSelectionRange(...at.map((n) => (n >= was.length - since.length ? n + now.length - was.length : Math.min(n, now.length))));   // the caret stays at the letter it stood by
};
/** an open input method keeps its word: what comes meanwhile is laid as that word ends */
const whenCalm = (h, fn) => { if (!h.composing) fn(); else if (!h.calm.includes(fn)) h.calm.push(fn); };
const calmDown = (h) => { h.composing = false; for (const fn of h.calm.splice(0)) fn(); };

export function openTaskLog(app, taskId, { tab, syncId } = {}) {
  const sidebar = app.sidebar;
  const existing = [...app.wm.windows.values()].find(w => w._taskLogId === taskId);
  if (existing) {
    app.wm.revealWindow(existing.id, { replay: !!syncId });
    if (tab && existing._taskLogSetTab) existing._taskLogSetTab(tab);
    return existing;
  }

  const task = sidebar._taskById(taskId);
  if (!task && sidebar._tasksLoaded) { showToast(t('Task Group not found'), { type: 'error' }); return null; }

  const openSpec = { action: 'openTaskLog', taskId, tab: tab === 'backlog' ? 'backlog' : 'activity' };
  const winInfo = app.wm.createWindow({
    title: (task?.title || t('Task Group')) + ' — ' + t('Log'),
    type: 'task', syncId, openSpec, width: 640, height: 620,
  });
  winInfo._taskLogId = taskId;

  const root = document.createElement('div');
  winInfo.content.appendChild(root);
  const view = mountTaskLog(app, taskId, root, {
    tab, signal: winInfo._listenerCtl?.signal,
    onTitle: (title) => app.wm.setTitle(winInfo.id, title + ' — ' + t('Log')),
    onGone: () => app.wm.closeWindow(winInfo.id),
    onTab: (tb) => { openSpec.tab = tb; },
  });
  winInfo._taskLogSetTab = view.setTab;
  const prevClose = winInfo.onClose;
  winInfo.onClose = () => { view.destroy(); prevClose?.(); };
  return winInfo;
}

/** The Backlog / Activity viewer drawn into `root` — the log window above and the Task Group window's Backlog and 活动记录
 *  tabs share it (lane task-group-context). `embedded` = the host draws the tabs (this one's strip is not drawn);
 *  onTitle(title) / onGone() / onTab(tab) let a window follow it. → { setTab, render, destroy } */
export function mountTaskLog(app, taskId, root, { tab, embedded = false, signal = null, onTitle = null, onGone = null, onTab = null } = {}) {
  const sidebar = app.sidebar;
  let task = sidebar._taskById(taskId);
  root.classList.add('task-log');
  if (embedded) root.classList.add('task-log-embedded');
  const ctl = new AbortController();
  if (signal) signal.addEventListener('abort', () => ctl.abort(), { once: true });

  // View state survives re-renders (tasks-updated fires on every group edit).
  const state = {
    tab: tab === 'backlog' ? 'backlog' : 'activity',
    search: '',
    session: null,        // session-key filter (null = all)
    statusFilter: 'all',  // backlog: all | open | done | dropped
    // ACTIVITY SELECTION ("Clear selected", 2026-09-28): keyed by the entry's id, never its index (the 500-entry
    // cap shifts indices); only entries SHOWN under the current Find text / session filter are acted on
    select: false,
    picked: new Set(),
    openIds: new Set(),   // entries whose detail the user expanded — kept across live repaints
    // an entry whose DETAIL alone matches the Find text opens by itself (the row shows only the note —
    // verify r2: an entry was selected with no visible reason); one the user closed stays closed
    // until the Find text changes
    userClosed: new Set(),
  };
  const setTab = (tb) => { state.tab = tb === 'backlog' ? 'backlog' : 'activity'; onTab?.(state.tab); render(); };

  // ── Session attribution helpers ──
  // Keys are session-status keys (backend:backendSessionId) or 'user'.
  const sessionLabel = (key) => {
    if (!key) return null;
    if (key === 'user') return t('you');
    const all = sidebar._allSessions || [];
    for (const s of all) {
      if (sidebar._getSessionStateKey(s) === key) return nameOfConv(sidebar, s) || key;
    }
    return key.replace(/^(\w+):(.{8}).*/, '$1:$2…'); // session gone from discovery — short key
  };
  const sessionChip = (key, { clickable = true } = {}) => {
    if (!key) return '';
    const label = sessionLabel(key);
    const cls = 'task-log-chip' + (key === 'user' ? ' user' : '') + (clickable ? ' clickable' : '') + (state.session === key ? ' active' : '');
    return `<span class="${cls}" data-skey="${escHtml(key)}" title="${escHtml(key === 'user' ? t('Added from the UI') : key)}">${escHtml(label)}</span>`;
  };
  // lane agent-context-owner-facts (B-7960 a): a row's time is THE formatter's (src/when-words.js) in the owner's zone,
  // named — what an agent reading the same entry tells them (16:16 PT), never this browser's clock
  const fmtTime = (ts) => timeOn(app, ts);
  // the DEVICE's language, never the browser's (verify r2: 9/28/2026 · 01:25 AM on a zh page, beside a
  // confirm dialog that said 2026年9月28日) — the one Intl tag every surface prints dates with; the DAY is the owner's zone's
  const fmtDay = (ts) => dateOf(ts, { full: true });   // page-time prints in the page's zone (app.js hands it pageZone at boot)
  const matches = (text) => !state.search || String(text || '').toLowerCase().includes(state.search.toLowerCase());

  // B-0248 step 3 (r1443 (ii)/(iii)): WHAT THE PERSON TYPED on the Backlog tab survives a re-render. Every tasks-updated of this group (an
  // agent's note, a claim) rebuilds the tab whole: the add box, an open editor and the caret are read here into `state` and put back
  // by renderBacklog; a box removed by the rebuild is no press (`state.rerendering`: its blur saves nothing)
  const captureBacklogDraft = () => {
    const b = root.querySelector('.task-log-body');
    if (!b || !b.querySelector('.task-log-addwrap')) return;   // not the Backlog tab's body: what state holds stays
    const add = b.querySelector('.task-log-add'), addD = b.querySelector('.task-log-addwrap .task-log-edit-detail');
    state.blAdd = { text: add ? add.value : '', detail: addD ? addD.value : '', open: !!(addD && !addD.classList.contains('hidden')), fill: !!(add && fillHeld(add)), fillD: !!(addD && fillHeld(addD)) };   // B-b589: a fill carried over the rebuild stays a fill's
    // EVERY open editor, by its row's id (r1699 (4): two editors open keep both)
    const forms = [...b.querySelectorAll('.task-log-edit[data-bl-id]')], act = document.activeElement;
    let hit = [['add', add], ['addDetail', addD]].find(([, el]) => el && el === act), fid = null;
    for (const form of forms) {
      const d = blEdits().get(form.dataset.blId);
      const ti = form.querySelector('input'), ta = form.querySelector('textarea'), ps = form.querySelector('select');
      if (d) Object.assign(d, { ti: ti.value, ta: ta.value, ps: ps.value });
      if (!hit && (act === ti || act === ta)) { hit = [act === ti ? 'ti' : 'ta', act]; fid = form.dataset.blId; }
    }
    state.blFocus = hit ? { where: hit[0], id: fid, sel: typeof act.selectionStart === 'number' ? [act.selectionStart, act.selectionEnd] : null } : null;
  };
  /** r10466: what a Backlog row SHOWS (its words, status, priority, attribution and the chips' names, the session filter's mark) — equal ⇒ its element stays as it is */
  const blRowSig = (it) => JSON.stringify([it.id, it.text, it.detail || '', it.status || 'open', normalizePriority(it.priority), it.addedBy || '', it.addedAt || 0, it.claimedBy || [], it.resolvedBy || '', it.resolvedAt || 0,
    state.session || '', [it.addedBy, ...(it.claimedBy || []), it.resolvedBy].filter(Boolean).map((k) => sessionLabel(k))]);
  /** …and what the whole tab shows (the rows in their order and the view's own filters) — equal ⇒ a broadcast changes nothing in it */
  const blListSig = (shown) => JSON.stringify([state.statusFilter, state.session || '', state.search, shown.map(blRowSig)]);
  /** r10466 (2): a row that truly goes (done or dropped elsewhere, or removed) while its menu stands: the menu closes */
  const closeGoneMenu = (items2) => { const m = state.blMenu; if (!m || !m.el || !m.el.isConnected) return; const now = items2.find((x) => x.id === m.id); if (!now || (now.status || 'open') !== m.status) { m.el.remove(); state.blMenu = null; } };
  const blEdits = () => state.blEdits || (state.blEdits = new Map());   // row id → its open editor's draft (opened values + what is typed)
  const blView = { capture: () => captureBacklogDraft(), gone: (d) => { if (blEdits().get(d.id) === d) blEdits().delete(d.id); (state.blHiddenOwnSaid || new Set()).delete(d.id); if (root.isConnected) render(); } };
  /** the hub took what an editor sent (`sent`): it ends, in whichever viewer shows it by now, or where it waits for one. Typed on meanwhile, it stays, and goes from what was saved */
  const editTaken = (d, sent) => {
    d.view?.capture();
    if (d.ti !== sent.ti || d.ta !== sent.ta || d.ps !== sent.ps) { d.opened = { ...d.opened, text: sent.ti, detail: sent.ta, priority: sent.ps }; return; }
    EDITS.delete(d); d.view?.gone(d);
  };
  const clip80 = (v) => { const x = String(v || ''); return x.length > 80 ? x.slice(0, 79) + '…' : x; };
  // the Activity tab's own note box (it was the detail window's; lane task-group-context: leaving it saves it, like Enter). MADE ONCE a viewer (row
  // B-b4ff): a conversation's first line in the group draws the tab whole, and the box went with it, half a sentence in it, which was SENT (r18867)
  const makeNoteBox = () => {
    const progAdd = document.createElement('input');
    progAdd.className = 'task-detail-input task-log-add task-log-progadd';
    progAdd.placeholder = t('+ Add activity note (Enter)');
    // (the hub took it though its answer was lost: the log has it by its mark)
    const hear = () => { const log = new Map(((sidebar._taskById(taskId) || {}).progress || []).map((p) => [p.id, p])), isIn = (o) => { const p = o.id && log.get(o.id); return !!p && (isCleared(p) || p.note === o.words); }; if (here.back.some(isIn)) layBack(here, here.back.filter((o) => !isIn(o))); };
    const here = { task: taskId, box: progAdd, back: [], heard: () => whenCalm(here, hear), composing: false, calm: [] }, waits = [...OWED].filter((o) => o.task === taskId);
    let ended = false, kept = [];   // its viewer is over · what it handed on then
    // left again as they came back: each goes as the note it was, under its own mark (the hub takes it once); anything else is one note
    const asBack = () => here.back.length > 0 && here.back.every((o) => o.id) && headOf(here) === progAdd.value.trim();
    const over = boundLine(progAdd, 'note', () => (asBack() ? here.back.map((o) => o.words) : [progAdd.value])); here.say = over.say; state.noteLine = over.el;
    for (const o of waits) { OWED.delete(o); o.next = here; }
    layBack(here, waits); STANDS.add(here); state.noteHeard = here.heard;
    progAdd.addEventListener('compositionstart', () => { here.composing = true; }); progAdd.addEventListener('compositionend', () => calmDown(here));
    // written over: the person's own words now, laid between by nothing
    progAdd.addEventListener('beforeinput', () => { if (progAdd.selectionStart < headOf(here).length) here.back = []; });
    progAdd.addEventListener('input', () => { const h = headOf(here); if (h && progAdd.value !== h && !progAdd.value.startsWith(`${h} `)) here.back = []; });
    state.noteEnds = () => {
      calmDown(here); ended = true; STANDS.delete(here); if (!progAdd.value.trim() || !personPut(progAdd)) return;
      const since = sinceIn(here); kept = [...here.back, ...(since ? [{ task: taskId, no: ++SENT, words: since }] : [])];
      for (const o of kept) { o.next = null; OWED.add(o); }
    };
    personInput(progAdd, PROSE);   // r6188: a note is prose (wired before blurCommits, which names no list)
    blurCommits(progAdd, async (how) => {
      const note = progAdd.value.trim();
      if (!note || over.stops()) return;
      const parts = asBack() ? here.back : [{ task: taskId, id: noteMark(), no: ++SENT, words: note }];
      progAdd.value = ''; here.back = [];
      for (const o of kept.splice(0)) { OWED.delete(o); if (o.next) layBack(o.next, o.next.back.filter((b) => b !== o)); }   // sent after all, behind the release of the press that ended its viewer: it stands in no other box
      for (let i = 0; i < parts.length; i++) {
        const { id, words } = parts[i], r = await sidebar._taskApi('POST', `/api/tasks/${encodeURIComponent(taskId)}/progress`, { id, note: words });
        if (r && !r.error) continue;
        // refused, or nobody answered (_taskApi said why): it comes back before what was typed since; its viewer over by now, into the box that stands, else into the next one
        const to = ended ? [...STANDS].filter((x) => x.task === taskId).pop() : here;
        const rest = parts.slice(i); for (const o of rest) { o.next = null; if (!to) OWED.add(o); }
        if (to) whenCalm(to, () => { layBack(to, [...to.back, ...rest]); to.heard(); });
        return;
      }
      if (how === 'blur') showToast(t('Saved when you left the box — no Enter needed'));
    });
    return progAdd;
  };
  // «+ PARK AN ITEM» OVER ITS VIEWERS (r18889): another tab of the Task Group window and ✕ end a viewer. Its words wait for the next one of that group on this page; where the
  // hub takes them after all (the add of a press that ended the viewer answers later) they leave the box that shows them by then; refused, they stand there. Two that wait: the
  // older one first, the other as the box is empty again. `state.blHold.sent` = the item sent last { typed, detail, addedAt }: sent again as it stands it is the same item
  state.blHold = { sent: null };
  const parkEnds = () => {
    captureBacklogDraft(); state.over = true; const x = state.blAdd;
    const a = x && { ...x, text: x.fill && x.text !== state.blLaid ? '' : x.text, detail: x.fillD ? '' : x.detail, fill: false, fillD: false };   // what a browser filled in goes with its box, as the note and the key file have it
    if (a && (a.text || a.detail)) PARK.add(state.parked = { task: taskId, add: a, hold: state.blHold, next: null });
    for (const d of blEdits().values()) { d.view = null; EDITS.add(d); }   // an open editor waits with what is in it
  };
  /** the add boxes take what this viewer holds, or what waits for one */
  const fillAdd = (add, addDetail) => {
    const o = state.blAdd && (state.blAdd.text || state.blAdd.detail) ? null : [...PARK].find((x) => x.task === taskId);
    if (o) { PARK.delete(o); o.next = parkTook; state.blAdd = o.add; state.blHold = o.hold; }
    const a = state.blAdd; if (!a) return;
    if (a.text || a.detail) { add.value = a.text; addDetail.value = a.detail; if (a.fill) holdFill(add); if (a.fillD) holdFill(addDetail); }
    if (a.open) addDetail.classList.remove('hidden');
    state.addSay?.();
    if (o && state.blFocus && ['add', 'addDetail'].includes(state.blFocus.where)) { holdFill(add); state.blLaid = a.text; }   // laid under a caret that stood in the empty box: leaving it sends nothing, Enter or a letter more does
  };
  /** the hub took these words: they leave the boxes of this viewer, or go on to the one after it; what was typed since stays */
  const parkTook = (text, detail) => {
    const less = (a) => { const more = a.detail === detail ? '' : a.detail; return { ...a, text: a.text === text ? '' : a.text, detail: more, open: !!(a.open && more) }; };
    const o = state.parked;
    if (state.over) { if (o) { o.add = less(o.add); if (!o.add.text && !o.add.detail) PARK.delete(o); o.next?.(text, detail); } return; }
    captureBacklogDraft(); if (state.blAdd) state.blAdd = less(state.blAdd);
    const cur = root.querySelector('.task-log-addwrap .task-log-add'), curD = root.querySelector('.task-log-addwrap .task-log-edit-detail');   // the CURRENT boxes
    if (cur && cur.value === text) cur.value = '';
    if (curD && curD.value === detail) curD.value = '';
    if (cur && curD) fillAdd(cur, curD);
  };
  /** what the hub took though its answer was lost, seen in the log or the list by its own mark: out of the boxes, as behind a yes */
  const heardAll = () => {
    state.noteHeard?.();
    const sent = state.blHold.sent, now = sidebar._taskById(taskId); if (!sent || state.blAdding || !now) return;
    if ((now.backlog || []).some((b) => b && b.addedBy === 'user' && b.addedAt === sent.addedAt && String(b.text).trim() === sent.typed.trim())) { state.blHold.sent = null; parkTook(sent.typed, sent.detail); }
  };
  const render = () => {
    captureBacklogDraft();
    state.rerendering = true; queueMicrotask(() => { state.rerendering = false; });   // the rebuild below removes the boxes: their blur is no press
    task = sidebar._taskById(taskId);
    if (!task) {
      state.blFocus = null;   // the caret goes nowhere at the lift: the person may be typing elsewhere by then
      const v = windowVerdict(task, { loaded: sidebar._tasksLoaded, unread: sidebar._tasksUnread });   // THE STORE HELD UNREAD: a held mirror keeps the window
      if (v !== 'gone') { root.innerHTML = `<div class="empty-hint">${escHtml(v === 'held' ? t("Task Groups cannot be read right now — this window stays and fills in when they read again") : t('Loading task…'))}</div>`; return; }
      onGone?.();
      return;
    }
    onTitle?.(task.title);

    // Preserve focus/scroll across live re-renders (same guard as task-detail:
    // never clobber a field mid-typing — but here search text lives in state,
    // so we re-render and restore instead of skipping).
    const hadFocus = root.contains(document.activeElement) && document.activeElement.classList.contains('task-log-search');
    const scrollEl = root.querySelector('.task-log-body');
    const scrollTop = scrollEl ? scrollEl.scrollTop : 0;
    const noteBox = state.tab === 'activity' ? (state.noteBox || (state.noteBox = makeNoteBox())) : null;
    for (const c of [...root.children]) if (!noteBox || (c !== noteBox && c !== state.noteLine)) c.remove();   // …and the note box is drawn ROUND, never taken out
    if (noteBox && noteBox.parentNode !== root) root.append(noteBox, state.noteLine);

    // ── Header: tabs + search + session filter ──
    const head = document.createElement('div');
    head.className = 'task-log-head';
    const tabs = document.createElement('div');
    tabs.className = 'sidebar-subtabs task-log-tabs';
    const backlog = task.backlog || [];
    const prog = task.progress || [];
    for (const [key, label, count] of [
      ['backlog', t('Backlog'), `${backlog.filter(b => b.status === 'open').length}/${backlog.length}`],
      ['activity', t('Activity log'), String(prog.length)],
    ]) {
      const b = document.createElement('button');
      b.className = 'sidebar-subtab' + (state.tab === key ? ' active' : '');
      b.innerHTML = `${escHtml(label)} <span class="task-log-count">${escHtml(count)}</span>`;
      b.onclick = () => { state.tab = key; onTab?.(key); render(); };
      tabs.appendChild(b);
    }
    if (!embedded) head.appendChild(tabs);

    const search = document.createElement('input');
    search.className = 'task-log-search';
    search.placeholder = state.tab === 'activity' ? t('Find…') : t('Search...'); // Activity: THE Find box — what it matches, "Select all shown" picks
    search.value = state.search;
    search.oninput = () => { state.search = search.value; state.userClosed.clear(); renderBody(); };
    head.appendChild(search);

    // Session filter dropdown — distinct attributed sessions in the CURRENT tab.
    const keys = new Map(); // key → count
    if (state.tab === 'activity') for (const p of prog) { if (p.session) keys.set(p.session, (keys.get(p.session) || 0) + 1); }
    else for (const it of backlog) { for (const k of [it.addedBy, it.resolvedBy]) if (k) keys.set(k, (keys.get(k) || 0) + 1); }
    if (keys.size) {
      const sel = document.createElement('select');
      sel.className = 'task-log-sessfilter';
      sel.innerHTML = `<option value="">${escHtml(t('All sessions'))}</option>`
        + [...keys.entries()].sort((a, b) => b[1] - a[1])
          .map(([k, n]) => `<option value="${escHtml(k)}"${state.session === k ? ' selected' : ''}>${escHtml(sessionLabel(k))} (${n})</option>`).join('');
      sel.onchange = () => { state.session = sel.value || null; renderBody(); };
      head.appendChild(sel);
    } else if (state.session) state.session = null;

    if (state.tab === 'backlog') {
      const df = document.createElement('select');
      df.className = 'task-log-sessfilter';
      df.innerHTML = [['all', t('All')], ['open', tc('status', 'Open')], ['done', t('Done')], ['dropped', t('Dropped')]]
        .map(([v, l]) => `<option value="${v}"${state.statusFilter === v ? ' selected' : ''}>${escHtml(l)}</option>`).join('');
      df.onchange = () => { state.statusFilter = df.value; renderBody(); };
      head.appendChild(df);
    }

    if (state.tab === 'activity') {
      // Select… ⇄ Done: checkboxes on every row + the bar below ("Select all shown", "Clear selected (N)")
      const selBtn = document.createElement('button');
      selBtn.className = 'task-detail-btn task-log-selbtn' + (state.select ? ' active' : '');
      selBtn.textContent = state.select ? tc('select', 'Done') : t('Select…'); // tc: "Done" here ends a selection (the plain key is the status word)
      selBtn.title = t('Pick several entries — for example every one Find matches — and clear their content at once');
      selBtn.onclick = () => { state.select = !state.select; if (!state.select) state.picked.clear(); render(); };
      head.appendChild(selBtn);
    }

    const copyBtn = document.createElement('button');
    copyBtn.className = 'task-detail-btn';
    copyBtn.textContent = t('Copy as Markdown');
    copyBtn.title = t('Copy the current (filtered) view as a markdown list');
    copyBtn.onclick = () => { copyMarkdown(); };
    head.appendChild(copyBtn);
    root.insertBefore(head, noteBox);

    // the selection bar (Activity, Select mode): patched in place by paintSelBar on every repaint
    const selBar = document.createElement('div');
    selBar.className = 'task-log-selbar';
    selBar.style.display = state.tab === 'activity' && state.select ? '' : 'none';
    root.insertBefore(selBar, noteBox);

    const body = document.createElement('div');
    body.className = 'task-log-body';
    root.insertBefore(body, noteBox);

    const renderBody = () => {
      if (state.tab === 'activity') { paintActivity(body, selBar); return; } // KEYED: rows patched in place, never rebuilt
      captureBacklogDraft();
      state.rerendering = true; queueMicrotask(() => { state.rerendering = false; });
      body.innerHTML = '';
      renderBacklog(body);
    };
    renderBody();

    root.dataset.sessKeys = [...new Set((task.progress || []).map((p) => p.session).filter(Boolean))].sort().join('\u0000');
    if (hadFocus) { search.focus(); search.setSelectionRange(search.value.length, search.value.length); }
    heardAll();
    const newScrollEl = root.querySelector('.task-log-body');
    if (newScrollEl) newScrollEl.scrollTop = scrollTop;
  };

  // ── Activity tab: newest first, grouped by day — KEYED ROWS (2026-09-28) ──
  // A row is keyed by the entry's stable P- id (`data-pid`), a day header by its
  // day; a repaint (the Find box, a filter, every tasks-updated broadcast)
  // PATCHES the rows it keeps, creates the new ones, removes the gone ones and
  // moves a node only when it is out of place — so an expanded detail, a ticked
  // checkbox and the Find box in use survive another client's clear. A cleared
  // entry keeps its place and time and reads the cleared sentence, dimmed.
  const keyOf = (p) => p.id || ('at-' + p.at);
  // ── OLDER ENTRIES (2.369.204, the owner 2026-10-03): the live list holds the newest 500; older ones are read
  // page by page from the archive (GET /api/tasks/:id/progress?before=) as the reader nears the END of the list
  // (newest first: older = further down) — a sentinel row one screen ahead becomes a skeleton row while a page is
  // read, and its rows join the same keyed paint (Find, Select…, Clear selected act on them too). No button. ──
  const older = { list: [], done: false, busy: false, gen: 0, pending: 0, clearedAt: (task && task.archiveClearedAt) || 0 };
  // (opened before the page heard the group's first lines, the archive's page holds what the live list brings a moment later: one line, one row)
  const allEntries = () => { const live = task.progress || [], has = new Set(live.map(keyOf)); return older.list.filter((p) => !has.has(keyOf(p))).concat(live); };
  const moreEl = document.createElement('div');
  moreEl.className = 'task-log-older';
  moreEl.setAttribute('aria-hidden', 'true');
  const checkMore = () => {
    const body = root.querySelector('.task-log-body');
    if (!body || state.tab !== 'activity' || !moreEl.isConnected || older.busy || older.done) return;
    if (moreEl.getBoundingClientRect().top - body.getBoundingClientRect().bottom < body.clientHeight) loadOlder();
  };
  /** the next page below the list — or, with `want`, the archive rows already held re-read (a clear reached them) */
  const loadOlder = async (want = 0) => {
    if (older.busy) { if (want) older.pending = Math.max(older.pending, want); return; }
    if (older.done && !want) return;
    older.busy = true;
    moreEl.classList.add('task-log-skel');
    const g0 = older.gen;
    const got = [];
    let more = true, before = want ? ((task.progress || [])[0] || {}).at || '' : (allEntries()[0] || {}).at || '';
    try {
      do {
        const r = await fetch(`/api/tasks/${encodeURIComponent(taskId)}/progress?before=${encodeURIComponent(before)}&limit=100`).then((x) => (x.ok ? x.json() : null));
        if (g0 !== older.gen) return;
        if (!r || !Array.isArray(r.entries)) return;
        got.push(...r.entries);
        more = !!r.more;
        if (r.entries.length) before = r.entries[r.entries.length - 1].at;
      } while (want && more && got.length < want);
      const have = new Set((want ? (task.progress || []) : allEntries()).map(keyOf));
      const fresh = got.filter((p) => p && !have.has(keyOf(p)) && have.add(keyOf(p))).reverse();
      older.list = want ? fresh : fresh.concat(older.list);
      older.done = !more;
    } catch { /* offline: the next scroll asks again */ } finally {
      older.busy = false;
      moreEl.classList.remove('task-log-skel');
      if (older.pending) { const n = older.pending; older.pending = 0; setTimeout(() => loadOlder(n), 0); }
    }
    repaintActivity();
    requestAnimationFrame(checkMore);
  };
  root.addEventListener('scroll', checkMore, true);
  const shownEntries = () => allEntries()
    .filter((p) => (!state.session || p.session === state.session) && (isCleared(p) ? matches(clearedText()) : (matches(p.note) || matches(p.detail))))
    .slice().reverse();
  /** the Find text matches this entry's DETAIL but not its note: the row alone would not say why it is shown */
  const detailOnlyMatch = (p) => !!state.search && !isCleared(p) && !!p.detail && !matches(p.note) && matches(p.detail);
  /** open / close a row's detail FOR the user's view (the toggle listener knows it was not their click) */
  const setOpen = (row, v) => { if (row.open === v) return; row._paintOpen = v; row.open = v; };
  const actSig = (p) => [keyOf(p), p.at, p.note, p.detail || '', p.session || '', p.clearedAt || 0, state.select ? (state.picked.has(keyOf(p)) ? 2 : 1) : 0, state.session === p.session ? 1 : 0, p.session ? sessionLabel(p.session) : ''].join('\u0000');
  const buildActRow = (p) => {
    const k = keyOf(p);
    const exp = !!p.detail && !isCleared(p);
    const row = document.createElement(exp ? 'details' : 'div');
    row.className = 'task-log-row task-log-act' + (exp ? ' task-log-exp' : '') + (isCleared(p) ? ' task-log-cleared' : '');
    row.dataset.pid = k;
    const line = exp ? document.createElement('summary') : row;
    if (state.select && isCleared(p)) {
      // a CLEARED entry is not selectable (nothing left to clear — verify r2: its box ticked but never
      // counted); an empty slot the checkbox's width keeps the rows' columns aligned
      const sp = document.createElement('span');
      sp.className = 'task-log-pick-sp';
      sp.setAttribute('aria-hidden', 'true');
      line.appendChild(sp);
    } else if (state.select) {
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.className = 'task-log-pick';
      cb.checked = state.picked.has(k);
      cb.setAttribute('aria-label', t('Select this entry'));
      line.appendChild(cb);
    }
    const time = document.createElement('span');
    time.className = 'task-log-time';
    time.textContent = fmtTime(p.at);
    line.appendChild(time);
    if (p.session) line.insertAdjacentHTML('beforeend', sessionChip(p.session)); // sessionChip escapes every string it interpolates
    const note = document.createElement('span');
    note.className = 'task-log-note' + (isCleared(p) ? ' rc-cleared' : '');
    note.textContent = isCleared(p) ? clearedText() : p.note; // TEXT — an agent's words
    line.appendChild(note);
    const noteMask = isCleared(p) ? '' : maskedNoteOf(note.textContent, t);   // lane mask-value-shape: a link a belt masked inside — the note
    if (noteMask) { const mn = document.createElement('span'); mn.className = 'masked-link-note'; mn.textContent = noteMask; note.appendChild(mn); }   // r2 (m7): inside the note's own column, its own line (a flex sibling squeezed the note to ~40 px)
    if (exp) { const dg = document.createElement('span'); dg.className = 'task-log-dagger'; dg.textContent = '†'; line.appendChild(dg); }
    if (menuItemsFor(p).length) { // a row with nothing on its menu offers no ⋯ (a cleared row while selecting)
      const more = document.createElement('button');
      more.type = 'button';
      more.className = 'task-detail-x task-log-more';
      more.textContent = '⋯';
      more.title = t('More actions');
      more.setAttribute('aria-label', t('More actions'));
      line.appendChild(more);
    }
    if (exp) {
      row.appendChild(line);
      const d = document.createElement('div');
      d.className = 'task-log-detail';
      d.textContent = p.detail;
      const detailMask = maskedNoteOf(d.textContent, t);   // lane mask-value-shape
      if (detailMask) { const dm = document.createElement('span'); dm.className = 'masked-link-note'; dm.textContent = detailMask; d.append(' ', dm); }
      row.appendChild(d);
      // the USER's open / close is remembered; an open or close the paint made (setOpen) is not theirs
      row.addEventListener('toggle', () => {
        if (row._paintOpen !== undefined) { const v = row._paintOpen; row._paintOpen = undefined; if (v === row.open) return; }
        if (row.open) { state.openIds.add(k); state.userClosed.delete(k); } else { state.openIds.delete(k); state.userClosed.add(k); }
      });
    }
    row.dataset.sig = actSig(p);
    return row;
  };
  const patchActRow = (row, p) => {
    if (row.dataset.sig === actSig(p)) return row;
    const fresh = buildActRow(p);
    row.replaceWith(fresh);
    return fresh;
  };
  const paintSelBar = (selBar, entries) => {
    if (!selBar) return;
    const on = state.tab === 'activity' && state.select;
    selBar.style.display = on ? '' : 'none';
    if (!on) return;
    // the picks that still exist; the ones SHOWN are the ones a clear acts on
    const live = new Set(allEntries().map(keyOf));
    for (const k of [...state.picked]) if (!live.has(k)) state.picked.delete(k);
    const clearable = entries.filter((p) => !isCleared(p));
    const shownPicked = entries.filter((p) => state.picked.has(keyOf(p)) && !isCleared(p));
    const allOn = clearable.length > 0 && clearable.every((p) => state.picked.has(keyOf(p)));
    const sig = [clearable.length, shownPicked.length, allOn ? 1 : 0].join('/');
    if (selBar.dataset.sig === sig) return;
    selBar.dataset.sig = sig;
    selBar.textContent = '';
    const all = document.createElement('button');
    all.type = 'button';
    all.className = 'task-detail-btn task-log-pickall';
    all.textContent = allOn ? t('Select none') : t('Select all shown ({n})', { n: clearable.length });
    all.disabled = !clearable.length;
    all.onclick = () => {
      const now = shownEntries().filter((p) => !isCleared(p));
      const every = now.length > 0 && now.every((p) => state.picked.has(keyOf(p)));
      for (const p of now) { if (every) state.picked.delete(keyOf(p)); else state.picked.add(keyOf(p)); }
      repaintActivity();
    };
    const n = document.createElement('span');
    n.className = 'task-log-picked';
    n.textContent = t('{n} selected', { n: shownPicked.length });
    const go = document.createElement('button');
    go.type = 'button';
    go.className = 'task-detail-btn task-log-clearsel';
    go.textContent = t('Clear selected ({n})', { n: shownPicked.length });
    go.disabled = !shownPicked.length;
    go.onclick = () => {
      const rows = shownEntries().filter((p) => state.picked.has(keyOf(p)) && !isCleared(p) && p.id)
        .map((p) => ({ kind: 'activity', groupId: taskId, id: p.id, at: p.at, words: p.note, ...(detailOnlyMatch(p) ? { match: matchSnippet(p.detail, state.search, 90) } : {}) }));
      // a batch that went through ENDS the selection (verify r2: the window stayed in Select mode with
      // everything unticked) — the same as pressing Done; a partial refusal was already said by a toast
      clearRecords(rows).then((r) => { if (r && r.ok) { state.picked.clear(); state.select = false; render(); } });
    };
    selBar.append(all, n, go);
  };
  const paintActivity = (body, selBar) => {
    const entries = shownEntries();
    paintSelBar(selBar, entries);
    const existing = new Map();
    for (const c of [...body.children]) {
      if (c.dataset && c.dataset.pid) existing.set('p:' + c.dataset.pid, c);
      else if (c.dataset && c.dataset.day) existing.set('d:' + c.dataset.day, c);
      else if (c !== moreEl) c.remove(); // the empty hint (or a stray node from another tab)
    }
    if (!entries.length) {
      for (const n of existing.values()) n.remove();
      const e = document.createElement('div');
      e.className = 'empty-hint';
      e.textContent = t('No matching entries');
      body.appendChild(e);
      placeMore(body);
      return;
    }
    const perDay = new Map();
    for (const p of entries) { const d = fmtDay(p.at); perDay.set(d, (perDay.get(d) || 0) + 1); }
    const want = [];
    let lastDay = null;
    for (const p of entries) {
      const day = fmtDay(p.at);
      if (day !== lastDay) {
        lastDay = day;
        let h = existing.get('d:' + day);
        if (h) existing.delete('d:' + day);
        else { h = document.createElement('div'); h.className = 'task-log-day'; h.dataset.day = day; h.append(document.createElement('span'), Object.assign(document.createElement('span'), { className: 'task-log-day-n' })); }
        if (h.firstChild.textContent !== day) h.firstChild.textContent = day;
        const cnt = String(perDay.get(day));
        if (h.lastChild.textContent !== cnt) h.lastChild.textContent = cnt;
        want.push(h);
      }
      const k = 'p:' + keyOf(p);
      let row = existing.get(k);
      if (row) { existing.delete(k); row = patchActRow(row, p); } else row = buildActRow(p);
      if (row.tagName === 'DETAILS') setOpen(row, state.openIds.has(keyOf(p)) || (detailOnlyMatch(p) && !state.userClosed.has(keyOf(p))));
      want.push(row);
    }
    for (const n of existing.values()) n.remove();
    let prev = null;
    for (const n of want) {
      const slot = prev ? prev.nextElementSibling : body.firstElementChild;
      if (n !== slot) body.insertBefore(n, slot);
      prev = n;
    }
    placeMore(body);
  };
  /** the sentinel stays the list's last row until the archive is read to its start */
  const placeMore = (body) => {
    if (older.done) { moreEl.remove(); return; }
    if (body.lastElementChild !== moreEl) body.appendChild(moreEl);
    requestAnimationFrame(checkMore);
  };
  const repaintActivity = () => {
    const body = root.querySelector('.task-log-body');
    if (body && state.tab === 'activity') paintActivity(body, root.querySelector('.task-log-selbar'));
  };
  /** The row's menu (⋯ and right-click / long-press): Clear content… (and Select, into the batch).
   *  A CLEARED entry has nothing to clear and cannot be picked: outside Select mode its menu only
   *  starts a selection (of the others); in Select mode it has no menu. */
  function menuItemsFor(p) {
    const k = keyOf(p);
    if (isCleared(p)) return state.select ? [] : [{ label: t('Select…'), action: () => { state.select = true; render(); } }];
    const items = [];
    if (p.id) items.push({ label: t('Clear content…'), action: () => clearRecords([{ kind: 'activity', groupId: taskId, id: p.id, at: p.at, words: p.note }]) });
    items.push({ label: state.select ? (state.picked.has(k) ? t('Unselect') : t('Select')) : t('Select…'), action: () => {
      if (!state.select) { state.select = true; state.picked.add(k); render(); return; }
      if (state.picked.has(k)) state.picked.delete(k); else state.picked.add(k);
      repaintActivity();
    } });
    return items;
  }
  const activityMenu = (p, x, y) => { const items = menuItemsFor(p); if (items.length) showContextMenu(x, y, items); };
  const entryOf = (el) => {
    const row = el && el.closest && el.closest('.task-log-act');
    const k = row && row.dataset.pid;
    return k ? allEntries().find((p) => keyOf(p) === k) || null : null;
  };
  // ONE delegated set of listeners on the window's root (rows come and go; the root stays)
  root.addEventListener('click', (e) => {
    if (state.tab !== 'activity') return;
    const more = e.target.closest('.task-log-more');
    if (more) {
      e.preventDefault(); e.stopPropagation();
      const p = entryOf(more);
      if (p) { const r = more.getBoundingClientRect(); activityMenu(p, r.left, r.bottom + 2); }
      return;
    }
    const chip = e.target.closest('.task-log-act .task-log-chip.clickable');
    if (chip) { e.preventDefault(); e.stopPropagation(); const k = chip.dataset.skey; state.session = state.session === k ? null : k; render(); return; }
    const cb = e.target.closest('.task-log-pick');
    if (cb) {
      e.stopPropagation(); // a checkbox in a <summary> must not toggle the detail
      const p = entryOf(cb);
      if (!p) return;
      if (cb.checked) state.picked.add(keyOf(p)); else state.picked.delete(keyOf(p));
      repaintActivity();
    }
  }, { signal: ctl.signal });
  root.addEventListener('contextmenu', (e) => {
    if (state.tab !== 'activity') return;
    const p = entryOf(e.target);
    if (!p || !menuItemsFor(p).length) return;
    e.preventDefault(); e.stopPropagation();
    activityMenu(p, e.clientX, e.clientY);
  }, { signal: ctl.signal });

  // ── Backlog tab: open first (by priority, newest first — sortBacklog), then
  //    resolved; expandable detail + inline edit; a priority chip per row ──
  // r12128: a row write's two answers are read HERE, in the mount's scope — the Backlog tab's writes (renderBacklog) and the claim
  // chip's × (wireChips) both call them (declared inside renderBacklog, the chip's press threw a ReferenceError: 2026-11-21 to r12128)
  // r1443 (iii): a row gone (or closed / reopened) meanwhile is SAID by its text, never a silent refresh; the list is read again
  // after it (what was typed survives that re-render: captureBacklogDraft)
  const rowGone = (was) => (d) => {
    if (!d || (d.code !== 'backlog_row_gone' && d.code !== 'backlog_row_moved')) return false;
    showToast(d.code === 'backlog_row_gone' ? t('"{text}" is no longer in this group\'s backlog — it was removed meanwhile; nothing was written', { text: clip80(was.text) })
      : t('"{text}" was closed or reopened meanwhile by someone else — nothing was written; the list shows it now', { text: clip80(was.text) }), { type: 'error' });
    if (!sidebar._tasksFetching) sidebar._fetchTasks();
    return true;
  };
  // the hub TOOK it as one row (`backlogRows` in its answer); a hub older than this page ignores a row and answers 200: said, never «done»
  const tookRow = (data) => { if (!data) return false; if (data.backlogRows) return true; showToast(t('This page is newer than VibeSpace — reload it once VibeSpace has restarted (nothing changed)'), { type: 'error' }); return false; };
  const STATUS_META = () => ({
    open: { icon: '○', label: tc('status', 'Open') }, // lane ui-plain-words task-groups-8: the STATE «未完成», not the verb «打开»
    done: { icon: '✓', label: t('Done') },
    dropped: { icon: '⊘', label: t('Dropped') },
  });
  /** the Backlog rows this view shows: its status filter, its session filter, its search — one predicate for the whole build and the patch */
  const blKeep = (it) => (state.statusFilter === 'all' || it.status === state.statusFilter)
    && (!state.session || it.addedBy === state.session || it.resolvedBy === state.session)
    && (matches(it.text) || matches(it.detail));
  /** r10466 (row B: the Backlog tab keyed): does the row the person acted from still stand as they saw it — there, and in the status it
   *  had (a row done, dropped or removed on another device is gone for that act: its menu never acts on it, never on another row) */
  const rowStands = (it) => { const now = (task.backlog || []).find((b) => b && it && b.id === it.id); return !!now && (now.status || 'open') === (it.status || 'open'); };
  const renderBacklog = (body) => {
    const items = (task.backlog || []).map((b, i) => ({ ...b, _i: i }));
    const visible = sortBacklog(items).filter((it) => blKeep(it));
    if (!visible.length && !items.length) { body.innerHTML = `<div class="empty-hint">${escHtml(t('Nothing parked — backlog holds non-immediate items: deferred decisions, future work'))}</div>`; }

    // B-0248 step 3 (r1436, the lost claim): a press writes ONE ROW, by its id — the fields `fn` changed on a copy of the row
    // (null = the row deleted); never this page's copy of the whole list, which would write out an agent's claim, row or close
    // that landed after it (the store applies the row to its LIVE list: src/task-groups.js backlogWithRow)
    // r1886 (3): «Drop this edit» drops it NOW — an editor its row brought back on screen goes at that press, not at the next re-draw
    const dropEdit = (id) => { const d = blEdits().get(id); if (d && d.view !== blView) { EDITS.delete(d); d.view?.gone(d); } blEdits().delete(id); (state.blHidden || new Set()).delete(id); (state.blHiddenOwnSaid || new Set()).delete(id); if (root.isConnected) render(); };
    // r1886 (2): COPY IS AN ATTENDED PRESS — an action closes its notice at the press, so the words are shown again at once and stay until
    // the copy answered: copied ⇒ that notice goes and «Copied» is said; a clipboard that refused is SAID and the words stay to select
    const wordsNotice = (ed, words) => showToast(t('"{text}" was removed from this group\'s backlog meanwhile — what you typed: {words}', { text: clip80(ed.text), words: words.length > 400 ? words.slice(0, 399) + '…' : words }), { type: 'error', pinned: true, action: { label: t('Copy'), run: () => {
      const kept = wordsNotice(ed, words);
      import('./utils.js').then(({ copyText }) => copyText(words)).then((ok) => { if (ok) { try { kept.remove(); } catch { } showToast(t('Copied')); } else showToast(t('The clipboard refused the copy — the words are still in the notice, to select'), { type: 'error' }); }, () => showToast(t('The clipboard refused the copy — the words are still in the notice, to select'), { type: 'error' }));
    } } });
    // → true (taken) · false (refused / not taken: what was typed stays) · null (nothing to send). `base` = what the fields were when the
    // press began (the editor's own opening values: a box's own normalization is never sent as an edit); a close / reopen carries the
    // status the press SAW (an agent's close meanwhile is refused, never written over)
    const patchItem = async (row0, fn, base = null) => {
      const was = (task.backlog || []).find((b) => b && row0 && b.id === row0.id);   // r1699 (5): the row by its OWN id, never by where it was drawn
      if (!was || !was.id) return false;
      const now = fn({ ...was });
      const ref = base || was;
      const row = { id: was.id };
      if (!now) row.remove = true;
      else {
        const set = {};
        for (const k of BACKLOG_ROW_FIELDS) if (now[k] !== ref[k]) set[k] = now[k] === undefined ? null : now[k];
        if (!Object.keys(set).length) return null;
        row.set = set;
        if (set.status !== undefined) row.expect = { status: was.status || 'open' };
      }
      return tookRow(await sidebar._taskUpdate(taskId, { backlogRow: row }, { onRefused: rowGone(was) }));
    };
    // Priority: ONE row write through the same persistence path; the
    // store's tasks-updated broadcast repaints (never a local mutation).
    const PRIO_LABEL = () => ({ high: t('High'), normal: t('Normal'), low: t('Low') });
    const setPriority = (it, p) => {
      if (normalizePriority(it.priority) === p) return;
      if (!rowStands(it)) return;   // r10466 (2): the row went (done / dropped / removed elsewhere) while its menu stood open
      patchItem(it, (b) => ({ ...b, priority: p }));
    };
    const prioChip = (p) => {
      const n = normalizePriority(p);
      if (n === 'normal') return null;
      const c = document.createElement('span');
      c.className = 'bl-prio bl-prio-' + n;
      c.textContent = PRIO_LABEL()[n];
      c.title = n === 'high' ? t('High priority') : t('Low priority');
      return c;
    };

    const attrHtml = (it) => {
      let html = '';
      const claims = it.claimedBy || [];
      // parker == claimant is the common case (parking auto-claims) — collapse it
      // into ONE part instead of repeating the same session as two loud chips
      const selfClaim = !!it.addedBy && claims.includes(it.addedBy);
      const claimX = (k) => `<button class="task-log-claim-x" data-unclaim="${escHtml(k)}" data-bid="${escHtml(it.id || '')}" title="${escHtml(t('Remove this claim'))}">×</button>`;
      if (it.addedBy || it.addedAt) {
        html += `<span class="task-log-attr-part" title="${escHtml(t('Parked by') + (it.addedAt ? ' · ' + whenOn(app, it.addedAt) : ''))}">+ ${sessionChip(it.addedBy)}${it.addedAt ? ` <span class="task-log-time">${escHtml(fmtDay(it.addedAt))}</span>` : ''}${selfClaim ? `<span class="task-log-selfclaim" title="${escHtml(t('Claimed by {n} session(s)', { n: claims.length }))}">⚑</span>${claimX(it.addedBy)}` : ''}</span>`;
      }
      const foreign = claims.filter((k) => k !== it.addedBy);
      if (foreign.length) {
        html += `<span class="task-log-attr-part" title="${escHtml(t('Claimed by {n} session(s)', { n: claims.length }))}">⚑ ${foreign.map((k) => `${sessionChip(k)}${claimX(k)}`).join('')}</span>`;
      } else if (!claims.length && it.status === 'open') {
        html += `<span class="task-log-attr-part task-log-unclaimed" title="${escHtml(t('No session has claimed this item'))}">${escHtml(t('unclaimed'))}</span>`;
      }
      if (it.status !== 'open' && (it.resolvedBy || it.resolvedAt)) {
        html += `<span class="task-log-attr-part" title="${escHtml((it.status === 'done' ? t('Resolved by') : t('Dropped by')) + (it.resolvedAt ? ' · ' + whenOn(app, it.resolvedAt) : ''))}">${it.status === 'done' ? '✓' : '⊘'} ${sessionChip(it.resolvedBy)}${it.resolvedAt ? ` <span class="task-log-time">${escHtml(fmtDay(it.resolvedAt))}</span>` : ''}</span>`;
      }
      return html;
    };

    // Inline editor: text input + detail textarea in place of the row.
    // `draft` (B-0248 step 3): an editor put back after a re-render — its typed values and the values it OPENED with
    const editForm = (it, replaceEl, draft = null) => {
      const form = document.createElement('div');
      form.className = 'task-log-edit';
      form.dataset.blId = it.id || '';
      const ti = document.createElement('input');
      ti.className = 'task-detail-input'; ti.value = it.text;
      const live = { text: ti.value, detail: '', priority: normalizePriority(it.priority) };
      const ta = document.createElement('textarea');
      ta.className = 'task-log-edit-detail'; ta.rows = 5;
      ta.placeholder = t('Detail — context, options discussed, why it was deferred (optional)');
      ta.value = it.detail || '';
      live.detail = ta.value;   // (as the boxes have it)
      // drawn again: a box nobody typed in follows the item, which another device or an agent may have written meanwhile
      if (draft) { for (const [k, f] of [['text', 'ti'], ['detail', 'ta'], ['priority', 'ps']]) if (draft[f] === draft.opened[k]) { draft.opened = { ...draft.opened, [k]: live[k] }; draft[f] = live[k]; } ti.value = draft.ti; ta.value = draft.ta; }
      const prioWrap = document.createElement('label');
      prioWrap.className = 'task-log-edit-prio';
      const prioLbl = document.createElement('span');
      prioLbl.textContent = t('Priority');
      const ps = document.createElement('select');
      ps.className = 'task-log-sessfilter';
      for (const p of PRIORITIES) {
        const o = document.createElement('option');
        o.value = p; o.textContent = PRIO_LABEL()[p];
        if ((draft ? draft.ps : normalizePriority(it.priority)) === p) o.selected = true;
        ps.appendChild(o);
      }
      prioWrap.append(prioLbl, ps);
      const tiOver = boundLine(ti, 'backlogItem'), taOver = boundLine(ta, 'detail');
      const opened = draft && draft.opened ? draft.opened : { text: ti.value, detail: ta.value, priority: ps.value, status: it.status || 'open' };   // read back: the boxes' own form of the row (+ the status it opened on)
      const mine = Object.assign(draft || {}, { task: taskId, id: it.id, text: it.text, opened, ti: ti.value, ta: ta.value, ps: ps.value, view: blView }); blEdits().set(it.id, mine);
      const says = document.createElement('div'); says.className = 'ctx-warn'; says.setAttribute('role', 'status'); says.hidden = true;
      const btns = document.createElement('div');
      btns.className = 'task-log-edit-btns';
      const save = document.createElement('button');
      save.className = 'btn-create'; save.textContent = t('Save');
      save.onclick = async () => {
        const text = ti.value.trim();
        if (!text || [tiOver, taOver].map((x) => x.stops()).includes(true)) return;
        // what was typed would write over what another device or an agent wrote since the editor opened: said, and the next press does it
        const at = ((sidebar._taskById(taskId) || task).backlog || []).find((b) => b && b.id === it.id) || it, flat = (v) => String(v || '').replace(/\r\n?/g, '\n').trim();
        const under = [['text', ti.value], ['detail', ta.value]].filter(([k, v]) => flat(at[k]) !== flat(mine.opened[k]) && flat(v) !== flat(mine.opened[k]) && flat(v) !== flat(at[k])).map(([k]) => flat(at[k]) || '—'), over = JSON.stringify(under);
        if (under.length && mine.told !== over) { mine.told = over; says.textContent = t('Changed elsewhere meanwhile, to: {words}. Press Save again to write yours over it', { words: under.map(clip80).join(' · ') }); says.hidden = false; return; }
        const from = mine.opened, sent = { ti: ti.value, ta: ta.value, ps: ps.value }, base = { ...it, text: from.text.trim(), priority: from.priority };
        if (from.detail.trim()) base.detail = from.detail.trim(); else delete base.detail;
        const took = await patchItem(it, (b) => { b.text = text; b.priority = ps.value; if (ta.value.trim()) b.detail = ta.value.trim(); else delete b.detail; return b; }, base);
        if (took !== false) editTaken(mine, sent);   // taken (or nothing changed): closed; refused: it stays with what was typed
      };
      const cancel = document.createElement('button');
      cancel.className = 'task-detail-btn'; cancel.textContent = t('Cancel');
      cancel.onclick = () => dropEdit(it.id);
      btns.append(save, cancel);
      form.append(ti, tiOver.el, prioWrap, ta, taOver.el, says, btns);
      replaceEl.replaceWith(form);
      if (!draft) ti.focus();
    };

    const addItemRow = (it, into = null) => {
      const isExp = !!it.detail;
      const meta = STATUS_META()[it.status] || STATUS_META().open;
      // r10466 (3): an edit from another device PATCHES the row — the same element filled again (an expanded detail stays expanded);
      // a row that gains or loses its detail changes its element's kind (div ⇄ details), the one case drawn anew
      const reuse = !!into && into.tagName === (isExp ? 'DETAILS' : 'DIV');
      const row = reuse ? into : document.createElement(isExp ? 'details' : 'div');
      if (reuse) row.replaceChildren();
      row.className = 'task-log-row task-log-bl' + (it.status !== 'open' ? ' resolved' : '') + (isExp ? ' task-log-exp' : '');
      row.dataset.blId = it.id || '';
      const line = document.createElement(isExp ? 'summary' : 'div');
      line.className = 'task-log-blline';
      // TWO-ROW layout: top = status+id+text(+†)+actions; bottom = attribution
      // chips (parked/claimed/resolved). Cramming attribution into the same
      // flex row squeezed the text to a one-char column (real report).
      const top = document.createElement('div');
      top.className = 'task-log-bltop';
      line.appendChild(top);

      const st = document.createElement('span');
      st.className = 'task-log-bl-status';
      st.textContent = meta.icon;
      st.title = meta.label;
      top.appendChild(st);
      let idChip = null;
      if (it.id) {
        // the stable id — click to copy, so the user can hand it to ANY agent
        // ("look at backlog B-xxxx"), which can then view/claim it
        const idc = document.createElement('code');
        idc.className = 'task-log-blid';
        idc.textContent = it.id;
        idc.title = t('Click to copy — paste it to any agent of this group ("look at backlog {id}")', { id: it.id });
        idc.onclick = (e) => {
          e.preventDefault(); e.stopPropagation();
          import('./utils.js').then(({ copyText }) => copyText(it.id).then(() => showToast(t('Copied {id}', { id: it.id }))));
        };
        idChip = idc; // lane ui-plain-words task-groups-8: no column of its own — it sits with the row's actions (seen on hover / focus, always on a touch screen)
      }
      const chip = prioChip(it.priority);
      if (chip) top.appendChild(chip);
      const txt = document.createElement('span');
      txt.className = 'task-log-note';
      txt.textContent = it.text;
      top.appendChild(txt);
      if (isExp) {
        const dg = document.createElement('span');
        dg.className = 'task-log-dagger'; dg.textContent = '†';
        top.appendChild(dg);
      }
      const acts = document.createElement('span');
      acts.className = 'task-log-blacts';
      top.appendChild(acts);
      if (idChip) acts.appendChild(idChip);
      const btn = (txt2, title, onClick) => {
        const b = document.createElement('button');
        b.className = 'task-detail-x task-log-blbtn'; b.textContent = txt2; b.title = title;
        b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); onClick(); };
        acts.appendChild(b);
      };
      btn('✎', t('Edit text and detail'), () => editForm(it, row));
      if (it.status === 'open') {
        btn('✓', t('Mark decided/finished'), () => patchItem(it, (b) => ({ ...b, status: 'done', resolvedBy: 'user', resolvedAt: Date.now() })));
        btn('⊘', t('Drop as obsolete'), () => patchItem(it, (b) => ({ ...b, status: 'dropped', resolvedBy: 'user', resolvedAt: Date.now() })));
      } else {
        btn('↺', t('Reopen'), () => patchItem(it, (b) => { const nb = { ...b, status: 'open' }; delete nb.resolvedBy; delete nb.resolvedAt; return nb; }));
      }
      btn('×', t('Delete item'), () => patchItem(it, () => null));
      const metaRow = document.createElement('div');
      metaRow.className = 'task-log-blmeta';
      metaRow.innerHTML = attrHtml(it);
      line.appendChild(metaRow);

      // right-click / long-press: the row's menu — a Priority submenu (three
      // choices, the current one ticked) beside the verbs the buttons carry
      line.addEventListener('contextmenu', (e) => {
        e.preventDefault(); e.stopPropagation();
        const cur = normalizePriority(it.priority);
        state.blMenu = { id: it.id, status: it.status || 'open', el: null };   // r10466 (2): a row that goes while this menu stands closes it
        state.blMenu.el = showContextMenu(e.clientX, e.clientY, [
          { label: t('Priority'), children: PRIORITIES.map((p) => ({ label: (p === cur ? '✓ ' : '\u2003') + PRIO_LABEL()[p], action: () => setPriority(it, p) })) },
          { separator: true },
          { label: t('Edit text and detail'), action: () => { if (rowStands(it) && row.isConnected) editForm(it, row); } },
        ]);
      });
      row.appendChild(line);
      if (isExp) {
        const d = document.createElement('div');
        d.className = 'task-log-detail';
        d.textContent = it.detail;
        row.appendChild(d);
      }
      return row;
    };

    const open = visible.filter((i) => i.status === 'open');
    const resolved = visible.filter((i) => i.status !== 'open');
    if (open.length) {
      const h = document.createElement('div'); h.className = 'task-log-day'; h.dataset.blHead = 'open';
      h.innerHTML = `<span>${escHtml(tc('status', 'Open'))}</span><span class="task-log-day-n">${open.length}</span>`;
      body.appendChild(h);
      for (const it of open) body.appendChild(addItemRow(it));
    }
    if (resolved.length) {
      const h = document.createElement('div'); h.className = 'task-log-day'; h.dataset.blHead = 'resolved';
      h.innerHTML = `<span>${escHtml(t('Resolved'))}</span><span class="task-log-day-n">${resolved.length}</span>`;
      body.appendChild(h);
      for (const it of resolved) body.appendChild(addItemRow(it));
    }

    // Add-item row (records UI attribution) — the † toggle reveals an optional
    // detail textarea so a parked item can carry its full context.
    const addWrap = document.createElement('div');
    addWrap.className = 'task-log-addwrap';
    const addLine = document.createElement('div');
    addLine.className = 'task-log-blline';
    const add = document.createElement('input');
    add.className = 'task-detail-input task-log-add';
    add.placeholder = t('+ Park an item (Enter)');
    const addDetail = document.createElement('textarea');
    addDetail.className = 'task-log-edit-detail hidden';
    addDetail.rows = 4;
    addDetail.placeholder = t('Detail — context, options discussed, why it was deferred (optional)');
    const dToggle = document.createElement('button');
    dToggle.className = 'task-detail-btn';
    dToggle.textContent = t('Add detail…'); // lane ui-plain-words task-groups-8: what the press does, not the log's † mark
    dToggle.title = t('Attach full context to the new item');
    dToggle.onclick = () => addDetail.classList.toggle('hidden');
    // B-0248 step 3 (r1443 (ii)): the boxes are cleared once the hub TOOK the row — a refused add keeps what was typed. One add in flight
    // (state: a re-render meanwhile builds new boxes); the same words sent again after a lost answer carry the SAME stamp — the store
    // takes the row once (backlogWithRow)
    const commit = async (how) => {
      if (state.blAdding || !add.value.trim()) return;
      // r6191 (a): leaving the box commits the TITLE the person put there; a fill sitting in the detail box stays in it, uncommitted (a
      // press — Enter — commits the detail as it stands, as before)
      const typed = add.value, typedDetail = how === 'blur' && !personPut(addDetail) ? '' : addDetail.value;
      if ([addOver, ...(typedDetail ? [detOver] : [])].map((x) => x.stops()).includes(true)) return;   // r19123: too long: nothing goes, both boxes keep their words
      const hold = state.blHold; if (!hold.sent || hold.sent.typed !== typed || hold.sent.detail !== typedDetail) hold.sent = { typed, detail: typedDetail, addedAt: Date.now() };
      const mine = hold.sent;
      const item = { text: typed.trim(), status: 'open', addedBy: 'user', addedAt: mine.addedAt };
      if (typedDetail.trim()) item.detail = typedDetail.trim();
      state.blAdding = true;
      let took = false;
      try { took = tookRow(await sidebar._taskUpdate(taskId, { backlogAdd: item })); } finally { state.blAdding = false; }   // one row, appended to the LIVE list
      if (!took) { heardAll(); return; }
      if (hold.sent === mine) hold.sent = null;
      parkTook(typed, typedDetail);
      if (how === 'blur') showToast(t('Saved when you left the box — no Enter needed'));
    };
    // blur commits (lane task-group-context): leaving the box saves it like Enter; the detail box keeps it open while typed into.
    // B-b589 (主开发 r6115, the owner's find: a row «Vault Password» nobody typed — a browser's saved sign-in fill landed here): leaving
    // it commits ONLY what a person put in these boxes (src/lib/person-input.js); a fill stays in the box, uncommitted; Enter is a press
    personInput(add, PROSE); personInput(addDetail, PROSE);   // r6188: prose boxes keep the keyboard's capitals and correction
    const titleOwn = () => personPut(add);   // r6191 (a): the blur judges the box whose text is committed — the title (a fill in the detail never holds back a typed title, and a typed detail never carries a filled title)
    add.addEventListener('keydown', (e) => { if (enterSubmits(e)) { e.preventDefault(); commit('enter'); } });
    add.addEventListener('input', () => { const h = state.blHold; if (h.sent && add.value !== h.sent.typed) h.sent = null; });   // written over: the same words again are another item
    add.addEventListener('blur', (e) => { if (!state.rerendering && add.value.trim() && titleOwn() && e.relatedTarget !== addDetail && e.relatedTarget !== dToggle) left(add, () => commit('blur')); });
    addDetail.addEventListener('blur', (e) => { if (!state.rerendering && add.value.trim() && titleOwn() && e.relatedTarget !== add && e.relatedTarget !== dToggle) left(addDetail, () => commit('blur')); });
    const addOver = boundLine(add, 'backlogItem'), detOver = boundLine(addDetail, 'detail'); state.addSay = () => { addOver.say(); detOver.say(); };
    addLine.append(add, dToggle);
    addWrap.append(addLine, addOver.el, addDetail, detOver.el);
    body.appendChild(addWrap);
    // B-0248 step 3: what was typed comes back (captureBacklogDraft), or what waits for a box
    fillAdd(add, addDetail);
    // every open editor comes back on its row (r1699 (4): NO TYPED WORD IS LOST WITHOUT A WORD), one whose viewer ended as well (r19123; where two wait for one row, the other one comes as the first is closed)
    for (const d of EDITS) if (d.task === taskId && !blEdits().has(d.id)) { EDITS.delete(d); d.view = blView; blEdits().set(d.id, d); }
    const hidden = state.blHidden || (state.blHidden = new Set());
    for (const ed of [...blEdits().values()]) {
      const it = items.find((x) => x.id === ed.id), rowEl = it ? [...body.querySelectorAll('.task-log-bl')].find((el) => el.dataset.blId === ed.id) : null;
      if (rowEl) { editForm(it, rowEl, ed); hidden.delete(ed.id); continue; }
      if (!it) {
        // the row was REMOVED meanwhile: SAID by its text (r1443 (iii)); what was typed goes to the add box when that is empty, else it is
        // said in the notice itself, with a Copy
        blEdits().delete(ed.id); hidden.delete(ed.id);
        const typedT = String(ed.ti || '').trim(), typedD = String(ed.ta || '');
        const typed = !!ed.opened && (typedT !== ed.opened.text.trim() || typedD.trim() !== ed.opened.detail.trim());
        const into = typed && !add.value.trim() && !addDetail.value.trim();
        if (into) { add.value = typedT; addDetail.value = typedD; if (typedD.trim()) addDetail.classList.remove('hidden'); state.blAdd = { text: typedT, detail: typedD, open: !!typedD.trim() }; state.addSay(); }
        const words = typedT + (typedD.trim() ? ' — ' + typedD.trim() : '');
        if (into) showToast(t('"{text}" was removed from this group\'s backlog meanwhile — what you typed is in the add box', { text: clip80(ed.text) }), { type: 'error' });
        else if (typed) wordsNotice(ed, words);
        else showToast(t('"{text}" was removed from this group\'s backlog meanwhile', { text: clip80(ed.text) }), { type: 'error' });
        continue;
      }
      // still there, but this view hides it now: the edit is KEPT, said by its CAUSE (r1886 (1)) with the one press that drops it — closed or
      // reopened meanwhile (its status is not the one it opened on): said each time it is hidden; hidden by the person's OWN search or
      // filter: said once for this editor (never again at each keystroke in the search box)
      const moved = !!(ed.opened && ed.opened.status && (it.status || 'open') !== ed.opened.status);
      const ownSaid = state.blHiddenOwnSaid || (state.blHiddenOwnSaid = new Set());
      if (moved ? !hidden.has(ed.id) : !ownSaid.has(ed.id)) {
        (moved ? hidden : ownSaid).add(ed.id);
        showToast(moved ? t('"{text}" changed meanwhile and this view hides it now — your edit is kept until it shows again', { text: clip80(ed.text) })
          : t('"{text}" is hidden by this view\'s search or filter — your edit is kept until it shows again', { text: clip80(ed.text) }), { action: { label: t('Drop this edit'), run: () => dropEdit(ed.id) } });
      }
    }
    const f = state.blFocus; state.blFocus = null;
    if (f) {
      const form = f.id ? [...body.querySelectorAll('.task-log-edit')].find((x) => x.dataset.blId === f.id) : null;
      const el = f.where === 'add' ? add : f.where === 'addDetail' ? addDetail : form ? form.querySelector(f.where === 'ti' ? 'input' : 'textarea') : null;
      if (el) { el.focus(); if (f.sel && typeof el.setSelectionRange === 'function') { try { el.setSelectionRange(f.sel[0], f.sel[1]); } catch { } } }
    }
    wireChips(body);
    for (const el of body.querySelectorAll(':scope > .task-log-bl')) { const it = visible.find((x) => x.id === el.dataset.blId); if (it) el._blSig = blRowSig(it); }
    body._blSig = blListSig(visible);
    body._blPaint = (b) => paintRows(b);   // r10466: the broadcast's patch, over the rows this build drew
    // r10466: the patch of the rows this build drew (THE same closures — patchItem, editForm, the menu): a broadcast's road
    const paintRows = (b) => {
      const items2 = (task.backlog || []).map((x, i) => ({ ...x, _i: i }));
      const shown = sortBacklog(items2).filter(blKeep);
      const wrap = b.querySelector(':scope > .task-log-addwrap');
      const forms = new Map([...b.querySelectorAll(':scope > .task-log-edit[data-bl-id]')].map((f) => [f.dataset.blId, f]));
      const shownIds = new Set(shown.map((x) => x.id));
      // what this patch does not keep in place goes the whole road (the drafts' own handling, r1699 / r1886): an editor whose row went or
      // hides, a kept editor whose row shows again, an empty list
      if (!wrap || !shown.length || [...forms.keys()].some((id) => !shownIds.has(id)) || [...blEdits().keys()].some((id) => shownIds.has(id) && !forms.has(id))) return false;
      closeGoneMenu(items2);
      const sig = blListSig(shown);
      if (b._blSig === sig) return true;   // r10466 (law 2): a delta that changes nothing of the backlog changes nothing in the tab
      const rows = new Map([...b.querySelectorAll(':scope > .task-log-bl')].map((r) => [r.dataset.blId, r]));
      const head = (which, n, words) => {
        let h = b.querySelector(`:scope > .task-log-day[data-bl-head="${which}"]`);
        if (!h) { h = document.createElement('div'); h.className = 'task-log-day'; h.dataset.blHead = which; h.append(document.createElement('span'), Object.assign(document.createElement('span'), { className: 'task-log-day-n' })); }
        if (h.firstElementChild.textContent !== words) h.firstElementChild.textContent = words;
        if (h.lastElementChild.textContent !== String(n)) h.lastElementChild.textContent = String(n);
        return h;
      };
      let held = false;
      const nodeOf = (it) => {
        if (forms.has(it.id)) return forms.get(it.id);   // law 3: an open editor is never replaced; what came meanwhile shows when it closes
        const r = rows.get(it.id), rs = blRowSig(it);
        if (r && r._blSig === rs) return r;
        // law 3: a row under the pointer, the focus or its open menu stays as it is until it is left (its press keeps its element)
        if (r && (r.matches(':hover') || r.contains(document.activeElement) || (state.blMenu && state.blMenu.id === it.id && state.blMenu.el && state.blMenu.el.isConnected))) { held = true; if (!r._blHold) { r._blHold = true; r.addEventListener('mouseleave', () => { r._blHold = false; if (b.isConnected) paintRows(b); }, { once: true }); } return r; }
        const n = addItemRow(it, r || null); n._blSig = rs; return n;
      };
      const open2 = shown.filter((x) => x.status === 'open'), done2 = shown.filter((x) => x.status !== 'open');
      const seq = [];
      if (open2.length) seq.push(head('open', open2.length, tc('status', 'Open')), ...open2.map(nodeOf));
      if (done2.length) seq.push(head('resolved', done2.length, t('Resolved')), ...done2.map(nodeOf));
      seq.push(wrap);
      const keep = new Set(seq);
      for (const el of [...b.children]) if (!keep.has(el)) el.remove();
      // law 4: a change of order MOVES the elements (never makes them anew); an open editor is never moved (the rest go around it)
      let prev = null;
      for (const el of seq) { if (!el.classList.contains('task-log-edit')) { const at = prev ? prev.nextSibling : b.firstChild; if (at !== el) b.insertBefore(el, at); } prev = el; }
      wireChips(b);
      b._blSig = held ? null : sig;
      return true;
    };
  };

  // Session chips filter the view on click; claim × buttons strip a claim.
  const wireChips = (body) => {
    body.querySelectorAll('.task-log-chip.clickable').forEach((el) => {
      el.onclick = (e) => {
        e.stopPropagation(); e.preventDefault();
        const k = el.dataset.skey;
        state.session = state.session === k ? null : k;
        render();
      };
    });
    body.querySelectorAll('.task-log-claim-x').forEach((el) => {
      el.onclick = (e) => {
        e.stopPropagation(); e.preventDefault();
        const key = el.dataset.unclaim;
        const was = (task.backlog || []).find((b) => b && b.id === el.dataset.bid);   // r1699 (5): the row by its own id
        if (was && was.id) sidebar._taskUpdate(taskId, { backlogRow: { id: was.id, unclaim: [key] } }, { onRefused: rowGone(was) }).then(tookRow);   // B-0248 step 3: this one claim leaves the LIVE row
      };
    });
  };

  const copyMarkdown = () => {
    let md = '';
    if (state.tab === 'activity') {
      const entries = allEntries()
        .filter((p) => (!state.session || p.session === state.session) && (matches(p.note) || matches(p.detail)));
      md = entries.map((p) => {
        const who = p.session ? ` _(${sessionLabel(p.session)})_` : '';
        const detail = p.detail ? '\n' + p.detail.split('\n').map((l) => '  > ' + l).join('\n') : '';
        return `- ${whenOn(app, p.at)} ${isCleared(p) ? clearedText() : p.note}${who}${detail}`;
      }).join('\n');
    } else {
      // the view's own order (sortBacklog) and TASK.md's markers (`!` high · `↓` low)
      md = sortBacklog(task.backlog || [])
        .filter((it) => (state.statusFilter === 'all' || it.status === state.statusFilter) && (matches(it.text) || matches(it.detail)))
        .map((it) => `- [${it.status === 'done' ? 'x' : it.status === 'dropped' ? '-' : ' '}] ${priorityMarker(it.priority) ? priorityMarker(it.priority) + ' ' : ''}${it.text}${it.resolvedBy ? ` _(${sessionLabel(it.resolvedBy)})_` : ''}${it.detail ? '\n' + it.detail.split('\n').map((l) => '  > ' + l).join('\n') : ''}`).join('\n');
    }
    import('./utils.js').then(({ copyText }) => copyText(md).then(() => showToast(t('Copied'))));
  };

  render();

  // A BROADCAST IS A PATCH on the Activity tab (2026-09-28): the tab counts and the rows are
  // brought up to date in place — the Find box, a ticked selection, an expanded detail and the
  // scroll position are never rebuilt under the user (another client's clear lands mid-selection).
  // A change of the session set behind the filter, or the Backlog tab, still re-renders whole.
  const refresh = () => {
    const prevLive = (task && task.progress) || [];
    task = sidebar._taskById(taskId);
    if (task) {
      // entries that left the live list were MOVED to the archive: they stay where the reader saw them
      const now = new Set((task.progress || []).map(keyOf)), held = new Set(older.list.map(keyOf)), first = (task.progress || [])[0];
      const moved = prevLive.filter((p) => !now.has(keyOf(p)) && !held.has(keyOf(p)) && (!first || p.at <= first.at));
      if (moved.length) older.list = older.list.concat(moved);
      // a clear reached the archive: the archive rows this window holds are read again (patched in place by key)
      if ((task.archiveClearedAt || 0) !== older.clearedAt) { older.clearedAt = task.archiveClearedAt || 0; older.gen++; if (older.list.length) loadOlder(older.list.length); }
      heardAll();
    }
    const body = root.querySelector('.task-log-body');
    // r10466 (row B, the Backlog tab keyed): a broadcast PATCHES the Backlog tab's rows by their id — never emptied; one that changes
    // nothing of the backlog changes nothing there; the whole road stays for what the patch does not keep in place (paintRows says)
    if (task && body && state.tab === 'backlog') {
      const blKeys = [...new Set((task.backlog || []).flatMap((b) => [b.addedBy, b.resolvedBy]).filter(Boolean))].sort().join('\u0000');
      if (root.dataset.blSessKeys !== undefined && root.dataset.blSessKeys !== blKeys && document.activeElement?.classList?.contains('task-log-sessfilter') !== true) { render(); return; }
      root.dataset.blSessKeys = blKeys;
      onTitle?.(task.title);
      const bcounts = root.querySelectorAll('.task-log-tabs .task-log-count');
      const blist = task.backlog || [];
      const bwant = [`${blist.filter((b) => b.status === 'open').length}/${blist.length}`, String((task.progress || []).length)];
      bcounts.forEach((c, i) => { if (bwant[i] !== undefined && c.textContent !== bwant[i]) c.textContent = bwant[i]; });
      if (typeof body._blPaint === 'function' && body._blPaint(body)) return;
      render(); return;
    }
    if (!task || state.tab !== 'activity' || !body) { render(); return; }
    const sessKeys = [...new Set((task.progress || []).map((p) => p.session).filter(Boolean))].sort().join('\u0000');
    if (root.dataset.sessKeys !== undefined && root.dataset.sessKeys !== sessKeys && document.activeElement?.classList?.contains('task-log-sessfilter') !== true) { render(); return; }
    onTitle?.(task.title);
    const counts = root.querySelectorAll('.task-log-tabs .task-log-count');
    const bl = task.backlog || [];
    const want = [`${bl.filter((b) => b.status === 'open').length}/${bl.length}`, String((task.progress || []).length)];
    counts.forEach((c, i) => { if (want[i] !== undefined && c.textContent !== want[i]) c.textContent = want[i]; });
    paintActivity(body, root.querySelector('.task-log-selbar'));
  };
  const onTasksMsg = (msg) => { if (msg.type === 'tasks-updated' && touches(msg, taskId)) refresh(); };   // lane task-group-fanout: another group's write repaints nothing here
  app.ws.onGlobal(onTasksMsg);
  return { setTab, render, destroy: () => { state.noteEnds?.(); parkEnds(); app.ws.offGlobal(onTasksMsg); ctl.abort(); } };
}

// ── openSpec ACTION REGISTRATION (Plugin Ph1) ── opens a 'task'-kind window (kind owned by task-detail.js)
registerOpenAction({ action: 'openTaskLog', type: 'task', replay: (app, spec, { syncId } = {}) => app.openTaskLog(spec.taskId, { tab: spec.tab, syncId }) });
