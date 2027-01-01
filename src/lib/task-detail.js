import { escHtml, showToast, autoTaskColor, showContextMenu, markLanded, fetchJson, sayNotOnDisk } from './utils.js';
import { t, tc } from './i18n.js';
import { techFoldHtml } from './plain-words.js'; // lane ui-plain-words: the budget's rule under ONE fold
import { registerWindowType, svgIcon16 } from './window-types.js';
import { mountTaskLog } from './task-log.js'; // the Backlog / 活动记录 tabs ARE the log viewer
import { touches, metaChanged, windowVerdict } from '../task-delta.js'; // PURE (lane task-group-fanout): what a tasks-updated delta moved
import { blurCommits, afterPointerUp, left } from './blur-commit.js'; // a box saves when left, after the release
import { isTeam } from './team-model.js'; // PURE (row B-5418)
import { isRootRow } from '../task-membership.js'; // PURE: B-06de — a machine's whole disk is never a discover row (one linear test)
import { overlayLastRuns } from './mounts-live.js'; // B-06de: a fresh machines list keeps the pushed last runs
import { openMachinesTab } from './agent-update-door.js'; // B-06de: the machines, in Remote
import { pathField } from './path-field.js'; // lane path-field's component — the Context table's path cells, the export file
import { personChange, personPut, fillHeld, holdFill, PROSE } from './person-input.js'; // B-b589: a box that commits on change commits only what a person put there
import { boundLine, cutWords } from './too-long.js'; // r19123: words past their bound are not sent, said under their box
import { KEY_FILES, ridesDown, sanitizeRow } from '../task-context.js'; // PURE: the Context table's default key files (the store's rules); which rows ride to a group below
import { principalPicker, rosterFromApp } from './principal-picker.js'; // lane grants-unify: the «除了» row of the visibility
import { goneGroupWords } from './task-delete-words.js'; // row B-96a4: an archived or a deleted group in a grant
import { lostLine } from './group-picker.js'; // row B-5418: what a group has no more, with «Undo»
import { rowToPick, pickToRow, exceptSaved } from './principal-picker-model.js';
import { nameOfConv } from '../session-name.js';   // what a conversation is called, in every place

/**
 * THE TASK GROUP WINDOW (lane task-group-context — the POC v2.2 Group board + the owner's fourth level, 2026-10-23).
 * Tabs 设置 · Backlog (N) · 活动记录 · 成员 (N). 设置, top to bottom: 名称 → 父组 (the groups this one inherits from — «No parent
 * group» and the add link when there is none; lane lg-group-parents U5a) → 说明 / 常驻指令 (told word for word to every
 * member — the ONE home of the group's rules) → the CONTEXT TABLE (path · note · 告诉 agent in four levels · verbs · ×;
 * ＋ 添加路径… / ＋ 引用另一个任务组…; the budget bar) → 「新对话会收到」 (the renderer's EXACT output, GET
 * /api/tasks/:id/context — never an imitation) → 更多选项 (通知 · 对外可见性 · 浏览器档案 · 颜色 · 导出/导入, their
 * values on the fold's chips). Backlog and 活动记录 are the full viewers (task-log.js mountTaskLog); 成员 = the member
 * rows (★ = the session star — a standing conversation sorts first in the sidebar; 移出; 「在这里开始对话」).
 * Every edit PATCHes /api/tasks/:id (改动即时保存) and the tasks-updated broadcast repaints every client. BLUR COMMITS:
 * a typed path takes effect on blur / Enter only when it resolves — otherwise it keeps its text and says 未生效.
 */

// Quick-pick palette (expanded 6→18 in 2.230.0). The REAL scalability answer
// for many groups is the Auto swatch (deterministic distinct hue per group id,
// see utils.taskGroupColor) + the native custom picker (any color); these are
// just convenient presets.
const SWATCHES = [
  '#e06c75', '#e5533d', '#e5a04c', '#e5c07b', '#b8bb26', '#98c379',
  '#2ea043', '#56b6c2', '#39c5bb', '#61afef', '#4078f2', '#7c7cf0',
  '#c678dd', '#d33682', '#e56399', '#a0522d', '#8a919e', '#5c6370',
];
const TABS = ['settings', 'backlog', 'activity', 'members'];
const WORDS_TYPED = new Map();   // Task Group id → the words of its own boxes (its name, its standing instructions, its Context rows' notes) that were not taken: too long, or refused; and what was typed for a row that is gone (this page's memory)
const KEYS_TYPED = new Map();   // Task Group id → its rows' key-file names typed and not taken yet (this page's memory)
const foldOpen = new Map();   // taskId → the 更多选项 fold was left open (this page's memory)
const kb = (n) => (n < 1024 ? `${n} B` : `${(n / 1024).toFixed(1).replace(/\.0$/, '')} KB`);
const tilde = (p, home) => (home && p && (p === home || p.startsWith(home + '/')) ? '~' + p.slice(home.length) : p);

export function openTaskDetail(app, taskId, { syncId, tab, full } = {}) {
  const sidebar = app.sidebar;
  const existing = [...app.wm.windows.values()].find(w => w._taskDetailId === taskId);
  if (existing) { app.wm.revealWindow(existing.id, { replay: !!syncId }); if (tab && existing._taskDetailSetTab) (syncId ? existing._taskDetailSetTab : existing._taskDetailPressTab)(tab); return existing; }

  let task = sidebar._taskById(taskId);   // the group as last read: while the store is held unread it stays in hand (`held`), so whatever comes late still finds one
  let held = !task;   // set by render() alone: nothing is drawn over the window's words, and nothing is written from here
  if (!task && sidebar._tasksLoaded) { showToast(t('Task Group not found'), { type: 'error' }); return null; }

  const openSpec = { action: 'openTaskDetail', taskId };
  const state = { tab: TABS.includes(tab) ? tab : 'settings', full: !!full };   // full = the preview shows everything (kept in the layout)
  if (state.tab !== 'settings') openSpec.tab = state.tab;
  if (state.full) openSpec.full = true;
  const winInfo = app.wm.createWindow({ title: task?.title || t('Task Group'), type: 'task', syncId, openSpec, width: 860, height: 780 });
  winInfo._taskDetailId = taskId;

  const root = document.createElement('div');
  root.className = 'task-detail';
  winInfo.content.appendChild(root);
  const tabsBar = document.createElement('div');
  tabsBar.className = 'sidebar-subtabs task-detail-tabs';
  const body = document.createElement('div');
  body.className = 'task-detail-body';
  const footer = document.createElement('div');
  footer.className = 'task-detail-footer';
  root.append(tabsBar, body, footer);
  // the phone / a narrow window: the Context table's rows become one card each (POC Phone.html)
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => root.classList.toggle('narrow', root.clientWidth < 620)) : null;
  ro?.observe(root);

  // THE ONE WRITE of the group's own fields: refused here while the groups cannot be read — a box taken away with its words, a menu or a picker still open commit then too, over lists this page has emptied
  const patch = async (p) => { if (held) { showToast(t("Task Groups cannot be read right now — nothing was recorded. For you says why and what to do."), { type: 'error' }); return null; } return sidebar._taskUpdate(taskId, p); };
  const home = () => app._localHome || null;   // the local home (app.js reads it once at boot) — paths show as ~/…

  // what the group has no more, once a group above it was taken away on this page (row B-5418): ids and counts, over the paints
  let undoParents = null; const lostParents = lostLine({ groupNow: (id) => (sidebar._tasks || []).find((g) => g && g.id === id) || null, undo: (was) => undoParents?.(was) });

  // ── tabs ──
  let viewer = null;          // the mounted Backlog / Activity viewer (it repaints itself on tasks-updated)
  const counts = () => {
    const bl = task.backlog || [];
    const members = sidebar._getTaskSessionKeys ? sidebar._getTaskSessionKeys(task, sidebar._allSessions || []).size : (task.sessions || []).length;
    return { settings: '', backlog: `${bl.filter((b) => b.status === 'open').length}`, activity: '', members: String(members) };
  };
  const tabLabel = { settings: () => t('Settings'), backlog: () => t('Backlog'), activity: () => tc('tab', 'Activity log'), members: () => t('Members') };
  const paintTabs = () => {
    const c = counts();
    if (!tabsBar.children.length) {
      for (const key of TABS) {
        const b = document.createElement('button');
        b.className = 'sidebar-subtab';
        b.dataset.tab = key;
        b.onclick = () => pressTab(key);
        tabsBar.appendChild(b);
      }
    }
    for (const b of tabsBar.children) {
      const key = b.dataset.tab;
      const want = escHtml(tabLabel[key]()) + (c[key] ? ` <span class="task-log-count">(${escHtml(c[key])})</span>` : '');
      if (b.innerHTML !== want) b.innerHTML = want;
      b.classList.toggle('active', state.tab === key);
    }
  };
  const setTab = (key) => {
    if (!TABS.includes(key)) return;
    state.tab = key;
    if (key === 'settings') delete openSpec.tab; else openSpec.tab = key;
    mountTab();
  };
  winInfo._taskDetailSetTab = setTab;
  let byPerson = false;   // a PERSON leaves the tab, or closes the window (window.js requestClose): only then is a path that stands in its box asked for. A layout record of another device closes the window too, or turns its tab: nobody left the box, and half a path can be a folder (主开发 r19199)
  const pressTab = (key) => { byPerson = true; try { setTab(key); } finally { byPerson = false; } };
  winInfo._taskDetailPressTab = pressTab;
  const prevAsk = winInfo.onCloseRequest;
  winInfo.onCloseRequest = (o) => { if (typeof prevAsk === 'function' && prevAsk(o) === false) return false; byPerson = true; return true; };

  // ── 设置 ──
  let fields = [];            // the path fields of the current paint (each holds document listeners — destroyed when its row goes)
  // lane dialog-yield r5: THE KEYED-ROW LAW (2.369.169) for the path fields — row key → its field, carried ACROSS repaints: a
  // tasks-updated broadcast while row A's picker was open rebuilt every field (Browse… on the rebuilt row opened a SECOND picker,
  // a pick in the first wrote nothing, in silence — measured on 37c1b566); a field whose row is gone is destroyed (its picker closes, said)
  let byRow = new Map();
  const unresolved = new Map(); // row key → the typed text that did not take (it stays in its box, saying 未生效)
  const keyTyped = KEYS_TYPED.get(taskId) || new Map(); KEYS_TYPED.set(taskId, keyTyped); // row key → a key file's name typed and not taken yet (it stands over a repaint and the window's own end, and comes back when the hub refuses it)
  const wordsTyped = WORDS_TYPED.get(taskId) || new Map(); WORDS_TYPED.set(taskId, wordsTyped); // which box → what was written in it and not taken
  /** A BOX OF THE GROUP's OWN WORDS (r19123), taken as it is left. What is too long, or refused, stays in it over every draw and the window's own end, and is asked again
   *  as the box is left again; the line under it says by how much it is too long. `send(words)` → truthy once the hub took them */
  const wordsBox = (box, keyOf, field, stored, send) => {   // `keyOf()`: a row's name can move while its answer is awaited
    box.value = wordsTyped.has(keyOf()) ? wordsTyped.get(keyOf()) : stored;
    const line = boundLine(box, field); let busy = false, asked = false;   // `asked`: this leaving of the box was a change, which asks by itself
    const go = async () => {
      asked = true; wordsTyped.set(keyOf(), box.value); if (busy) return;   // (left again before the answer: that goes as the answer has come)
      busy = true;
      try {
        for (let words; (words = wordsTyped.get(keyOf())) !== undefined;) {
          if (words === stored) { wordsTyped.delete(keyOf()); break; }
          if (line.stops() || !await send(words)) break;
          stored = words; if (wordsTyped.get(keyOf()) === words) wordsTyped.delete(keyOf());
        }
      } finally { busy = false; }
    };
    box.onchange = personChange(box, go, PROSE);
    box.addEventListener('focus', () => { asked = false; });
    box.addEventListener('blur', () => { if (!asked && wordsTyped.has(keyOf()) && personPut(box)) left(box, go); });
    return line.el;
  };
  const noteBox = (note, r, h) => { note._row = h; note.dataset.noteOf = h.key; return wordsBox(note, () => 'note:' + h.key, 'rowNote', r.note || '', (v) => rowAct(h, { set: { note: v.trim() } }, v)); };   // B-b589: a fill never commits (r6188: a note is prose)
  const unresolvedFill = new Map(); // B-b589: row key → the text a browser's FILL left in its box (a repaint that refills that text keeps it a fill's: never committed when left)
  let preview = null;         // the last GET /api/tasks/:id/context answer
  let lostNow = [];           // B-06de cure (MUST 2): this paint's conversations on another machine in a hub row's folder, not gathered
  const openMachines = () => openMachinesTab({ app: sidebar.app });
  // B-06de cure (the read's M2): the machines a row names are read FRESH when the table shows one (the sidebar's list is fetched
  // once a page): a machine paired or removed since is said as it is NOW — the table repaints when the list changed
  let hostsAskedAt = 0, closed = false;   // `closed`: set by onClose — an answer landing after the window closed paints nothing
  const freshHosts = () => {
    if (Date.now() - hostsAskedAt < 5000) return;
    hostsAskedAt = Date.now();
    const key = (d) => (d && Array.isArray(d.hosts) ? JSON.stringify(d.hosts.map((h) => [h && h.id, h && h.name])) : null);   // «no list» is not «an empty list»
    fetchJson('/api/hosts').then((d) => {
      if (closed || !d || d.unread || !Array.isArray(d.hosts)) return;   // a HELD list (`unread`) is never the roster: the table keeps what it said, asked again on the next paint
      const was = key(sidebar._hostsData);
      try { overlayLastRuns(d.hosts, sidebar._lastRunSeen); } catch { }   // a run pushed while this list was on its way stays shown (the Machines panel's rule)
      sidebar._hostsData = d;
      if (key(d) !== was && state.tab === 'settings') renderSettings();
    }).catch(() => { });
  };
  let previewSeq = 0, previewTimer = null;
  let settingsDirty = false;

  /** a path field that goes with its tab or its window as a PERSON presses that: what was typed in it and not asked yet is asked now (leaving the box does so 150 ms later, and the field would be gone), and the field goes behind that */
  const fieldEnds = (f) => {
    const h = f._row, v = f.input.value.trim(), key = () => (h ? h.key : '+add'), end = () => { try { f.destroy(); } catch { } };
    if (!byPerson) {   // …else it stands in its box where the tab was only turned, and says that it was not taken
      if (!closed && v && ![key(), h && h.asked].includes(v) && (sanitizeRow({ path: v }) || {}).path !== key() && !unresolved.has(key()) && personPut(f.input)) notTaken.set(key(), { text: v, why: '' });
      return end();
    }
    if (!v || (v === key() && !(h && h.asked && f.input._put)) || [unresolved.get(key()), (notTaken.get(key()) || {}).text, h && h.asked].includes(v) || !personPut(f.input)) return end();   // (its own name typed back while another one is on its way is a change too)
    f.close(); if (h) { const old = h.waits; h.waits = f; if (old && old !== f) old.destroy(); }   // (the next path of this row lets go of the one that waits: the newest counts)
    Promise.race([f.commit(), new Promise((z) => setTimeout(z, 10000))]).then((info) => {
      const says = info ? '' : f.verdict().text, late = h && h.waits !== f; if (h && !late) h.waits = null; end(); if (info || late) return;
      if (closed) { showToast(`${v} · ${says}`, { type: 'error' }); return; }
      if (!unresolved.has(key())) notTaken.set(key(), { text: v, why: '' });   // it stands in its box, the one that is drawn by now too, and the line under it says so
      showIn(key(), v); if (state.tab === 'settings') renderSettings();
    });
  };
  const destroyFields = () => { for (const f of fields) fieldEnds(f); fields = []; byRow = new Map(); };
  const section = (parent, label, hint, cls = '') => {
    const s = document.createElement('div');
    s.className = 'task-detail-section' + (cls ? ' ' + cls : '');
    s.innerHTML = `<div class="task-detail-label">${escHtml(label)}${hint ? `<span class="task-detail-hint">${escHtml(hint)}</span>` : ''}</div>`;
    parent.appendChild(s);
    return s;
  };
  let facts = new Map(), factsOf = null;   // a row's key → where it points. The hub's answer to an act brings the table before the broadcast brings its facts: until then each row keeps its own, by its name
  const resOf = (i) => {
    const rows = task.ctx || [], res = task.ctxRes || []; if (factsOf !== task) { factsOf = task; if (rows.length === res.length) facts = new Map(rows.map((r, k) => [rowKeyOf(r), res[k]])); }
    return (rows[i] && facts.get(rowKeyOf(rows[i]))) || (rows.length === res.length ? null : { abs: null, kind: 'reading', via: null });   // (a row just added: nothing is said of it yet)
  };
  const kindOf = (i) => { const x = resOf(i); return x ? x.kind : 'missing'; };
  const effTell = (r, kind) => { const lvl = r.tell || (kind === 'file' ? 'contents' : 'index'); return kind === 'file' && lvl === 'index' ? 'contents' : lvl; };
  /** THE ROWS THAT ARE DRAWN, each with a handle of its own (主开发 r19157): `key` = its name NOW, moved by this window's own answers; `share`, `children` = whom it is open to, as far as the
   *  person saw, `typed` = the same as a path was begun in its box (`sees`: those whose answer is awaited); `gone` = this window took it away. Every act, the key of what waits for a row and the way back to the caret ask the handle, for a box and a button keep the row as
   *  it was drawn. A draw carries a handle over by its name and drops the rest: nothing is remembered longer than what is on the page */
  let handles = [];
  const ctxNow = () => (sidebar._taskById(taskId) || task).ctx || [], liveOf = (h) => ctxNow().find((o) => rowKeyOf(o) === h.key) || {};
  const seenNow = (h) => ({ share: h.share, children: h.children });
  /** a tag pressed: its direction is fixed at the press, from the row as it is drawn and this window's own presses since (the handle moves at once, for the next one), never as its turn comes: a draw
   *  behind the press has the hub's newest by then, and the press would turn round. Refused: it is as it was drawn */
  const pressRow = (h, r, move, act) => { move(); rowAct(h, act).then((d) => { if (!d && h.row === r) Object.assign(h, rights(r)); }); };
  const rights = (r) => ({ share: r.share || null, children: r.children === true, tags: r.tags || [] });
  const moveTo = (h, to) => {   // …and what waits for the row goes along
    const was = h.key; h.key = to; h.next = null; if (was === to) return; notTaken.delete(was);
    for (const [m, of] of [[wordsTyped, 'note:'], [keyTyped, ''], [unresolved, ''], [byRow, '']]) if (m.has(of + was)) { m.set(of + to, m.get(of + was)); m.delete(of + was); }
    const f = byRow.get(to); if (f) f.input.dataset.rowKey = to;   // (its field too: a draw between the next path typed there and its leaving would make another one, and that path would go without a word)
  };
  const drawHandles = (rows) => {
    const names = new Set(rows.map(rowKeyOf)), old = handles, before = old.filter((h) => !h.gone);
    for (const h of before) if (h.next && names.has(h.next) && !names.has(h.key)) moveTo(h, h.next);   // the hub's word of this window's own new path, before the answer
    handles = rows.map((r) => Object.assign(before.find((h) => h.key === rowKeyOf(r)) || { key: rowKeyOf(r), next: null, gone: false, typed: null, sees: [], asked: null, waits: null }, { said: false, ref: r.ref || null, row: r, ...rights(r) }));
    // what waits for a row that is not there any more stands under the table, but no path for a row that this window took away, nor one that is a row of the table by now (its answer never came)
    const mine = new Set(old.filter((h) => h.gone || h.leaves).map((h) => h.key)), done = (k, v) => mine.has(k) || names.has((sanitizeRow({ path: v }) || {}).path);
    for (const [m, of] of [[wordsTyped, 'note:'], [keyTyped, '']]) for (const [k, words] of [...m]) if (k.startsWith(of) && !names.has(k.slice(of.length))) { m.delete(k); standsUnder(k.slice(of.length), words); }
    for (const [m, of] of [[notTaken, (n) => n.text], [unresolved, (v) => v]]) for (const [k, v] of [...m]) if (k !== '+add' && !names.has(k)) { m.delete(k); if (!done(k, of(v)) && (m !== unresolved || unresolvedFill.get(k) !== v)) standsUnder(k, of(v)); }
    for (const f of byRow.values()) { const h = f._row, v = f.input.value.trim(); if (h && !handles.includes(h) && v && (sanitizeRow({ path: v }) || {}).path !== h.key && !done(h.key, v) && personPut(f.input)) standsUnder(h.key, v); }   // …and a path half typed in its box
  };
  /** AN ACT ON THE TABLE CHANGES ITS OWN ROW ALONE (r19123, sidebar-tasks _ctxAct). One behind the other: the next one waits for the answer of the one before (10 s at most), and
   *  only then asks what it does (`act` may be a function: null = nothing to change by then). `typed` = the person's words in it. → the hub's answer, true where nothing was left to do ·
   *  null: refused, and said · false: the row is gone, and what was typed for it stands under the table */
  let acting = Promise.resolve();
  const actOn = (send) => { const before = acting, mine = (async () => { await Promise.race([before, new Promise((z) => setTimeout(z, 10000))]); return held ? patch({}) : send(); })(); acting = mine.catch(() => { }); return mine; };
  const rowAct = (h, act, typed = '', onNo = null, saw = h) => actOn(async () => {
    const a = typeof act === 'function' ? act() : act, words = String(typed).trim(); if (!a || ((h.gone || h.said) && a.remove)) return true;   // (a second press on a cross: it is done, or said)
    const to = a.set && a.set.path !== undefined ? (sanitizeRow({ path: a.set.path }) || {}).path : null; h.next = to || null; h.leaves = !!a.remove;   // as the hub will spell it
    let gone = false, no = false; const d = await sidebar._ctxAct(taskId, { ctxRow: { ...(h.ref ? { ref: h.ref } : { path: h.key }), ...a, ...(to ? { expect: { share: saw.share, children: saw.children } } : {}) } }, (code, says) => {
      no = true; if (code !== 'ctx_row_gone') { onNo?.(code, says); return false; }
      if (a.remove) gone = h.said = true; if (words) { leftOver(h, words); gone = true; } return !!words;
    });
    h.leaves = false; if (d || no) h.next = null; if (gone) return !!a.remove;   // (nobody answered: `next` stands, for the hub's own word may say that it was taken)
    if (!d && !no && to) { const now = ctxNow().map(rowKeyOf); if (!now.includes(h.key) && now.includes(to)) moveTo(h, to); }
    if (d) { if (a.remove) h.gone = true; if (to) moveTo(h, to); for (const k of ['share', 'children']) if (a.set && a.set[k] !== undefined) for (const x of [h.typed || {}, ...h.sees]) x[k] = a.set[k]; }   // (what this window opened itself was seen)
    return d || (!!to && h.key === to) || d;   // (no answer came, and the hub's list shows the new path: it was taken)
  });
  const standsUnder = (row, words) => {   // `row` = its key
    if (!String(words).trim()) return; const id = row[0] === '@' ? row.slice(1) : null, name = id ? (sidebar._taskById(id) || {}).title || id : row; let k = `left:${name}`;
    for (; wordsTyped.has(k); k += ' ') if (wordsTyped.get(k).trim() === words.trim()) return;   // (it stands there already)
    wordsTyped.set(k, words); showToast(t('The row {path} is gone — {picked} was not written', { path: name, picked: words.length > 80 ? words.slice(0, 79) + '…' : words }), { type: 'error' });
  };
  const leftOver = (h, words) => {
    const note = 'note:' + h.key; if (String(wordsTyped.get(note) ?? '').trim() === words) wordsTyped.delete(note);   // (these very words; what else waits for that row follows at the draw)
    standsUnder(h.key, words); if (state.tab === 'settings') renderSettings();
  };
  /** a typed path, taken (`d`) or not: what was refused stands in its box, and the line under it says so, over a draw and a change of tab. `key` = the row's, or '+add' */
  const notTaken = new Map();   // …key → { text, why }
  const showIn = (key, text) => { const f = byRow.get(key); if (f && f.input.value.trim() === (key === '+add' ? '' : key)) f.set(text, { commit: false }); };   // …into the box that is drawn by now, where nothing else was typed
  let refusedBox = null;   // …the box a draw goes round with the person in it: its words stay, the line under it and the row's tags are drawn as they are now
  const pathAnswer = (key, text, d, why, input) => { if (d) { if (key !== '+add' || (notTaken.get(key) || {}).text === text) notTaken.delete(key); } else if (d === null) { notTaken.set(key, { text, why }); showIn(key, text); refusedBox = input; if (state.tab === 'settings') renderSettings(); refusedBox = null; } };
  const notTakenWords = (key, old = '') => { const n = notTaken.get(key); return n ? n.why || (old ? t('Not taken: {path}. The row keeps {old}. Press Enter in the box to try again', { path: n.text, old }) : t('Not taken: {path}. Press Enter in the box to try again', { path: n.text })) : ''; };
  const paintLeft = (host) => {
    for (const [k, words] of wordsTyped) {
      if (!k.startsWith('left:')) continue;
      const line = document.createElement('div'); line.className = 'ctx-left';
      const says = document.createElement('span'); says.className = 'ctx-res ctx-warn'; says.textContent = t('Written for the row {path}, which is gone:', { path: k.slice(5).trim() });
      const box = document.createElement('input'); box.className = 'task-detail-input'; box.readOnly = true; box.value = words;
      const letGo = document.createElement('button'); letGo.className = 'task-detail-x'; letGo.textContent = '×'; letGo.title = t('Let go of these words'); letGo.onclick = () => { wordsTyped.delete(k); line.remove(); };
      line.append(says, box, letGo); host.appendChild(line);
    }
  };
  const TELL_LABEL = { note: () => t('Note only'), names: () => t('File names'), index: () => t('Names + key files'), contents: () => t('Contents') };
  const VIA = { prev: () => t('resolved against the row above'), first: () => t("resolved against the group's first folder (the row above's folder does not have it)"), homerel: () => t('resolved against home'), home: () => '', abs: () => '' };

  // the row above's folder, then the group's first folder — the bases a relative path resolves against (home last, the field's own)
  const basesFor = (i) => {
    const out = [];
    for (let j = Math.min(i, (task.ctx || []).length) - 1; j >= 0; j--) {
      const r = task.ctx[j], x = resOf(j);
      if (!r || r.ref || !x || !x.abs) continue;
      if (x.kind === 'dir') out.push({ path: x.abs, label: t('the row above') });
      else if (x.kind === 'file') out.push({ path: x.abs.replace(/\/[^/]*$/, '') || '/', label: t('the row above') });
      break;
    }
    const first = (task.ctx || []).findIndex((r, j) => r && !r.ref && /^(\/|~)/.test(r.path) && kindOf(j) === 'dir');
    if (first >= 0 && !out.some((b) => b.path === resOf(first).abs)) out.push({ path: resOf(first).abs, label: t("the group's first folder") });
    return out;
  };
  const groupEntry = () => ({ id: task.id, name: task.title, color: sidebar.getTaskColor ? sidebar.getTaskColor(task) : null, folders: sidebar._folderPaths(task), context: task.contextDir || null, selected: false });

  /** a row's path field: the one its key held at the last paint (moved into the new row, its picker and its words kept), else a new one */
  const makePathField = (input, { at, onCommit, onEmpty = null, key = null, was = null }) => {
    const old = key && was ? was.get(key) : null;
    // r6: a kept field is PAINTED against the world as it is now (a rebuilt one was — 0ae9fbcb's kept row A still said «does not exist»)
    if (old) { was.delete(key); old._bind.at = at; old._bind.onCommit = onCommit; old._bind.onEmpty = onEmpty; fields.push(old); byRow.set(key, old); old.refresh(); return old; }
    const bind = { at, onCommit, onEmpty };
    const pf = pathField(input, {
      bases: () => basesFor(bind.at), groupsOf: () => [groupEntry()], host: () => null,
      kind: 'file', create: 'never', picker: true, id: 'task-context-row', onCommit: (info) => bind.onCommit(info), personOnly: true,   // B-b589: leaving it writes the row: only a person's text
      // r7: a box the person EMPTIED drops its «not applied» words — a repaint never brings back text they deleted (f2c3b9c2 refilled
      // the add box from the stale entry, «Not applied … was not found» under it)
      onState: (v) => { const k = input.dataset.rowKey || ''; if (v.status === 'unresolved') unresolved.set(k, input.value); else if (v.status === 'ok' || v.status === 'empty') { unresolved.delete(k); if (v.status === 'empty') bind.onEmpty?.(); } },
    });
    for (const ev of ['input', 'click']) pf.el.addEventListener(ev, () => { const h = input._row; if (h && !h.typed) h.sees.push(h.typed = seenNow(h)); input._put = input._put || ev === 'input'; }, true);
    input.addEventListener('input', () => { const k = input.dataset.rowKey || ''; if (fillHeld(input)) unresolvedFill.set(k, input.value); else unresolvedFill.delete(k); });   // B-b589: after person-input's own (capture) word
    pf._bind = bind;
    fields.push(pf);
    if (key) byRow.set(key, pf);
    return pf;
  };

  /** which files of the group's folder stand here and on that machine and neither was laid over the other, and why (src/ctx-sync.js LEFT): those that are not the same, those that
   *  nobody could compare, and that its list of them ended early (task-groups.js noteLeft) */
  const leftWords = ({ host, what, n, files }) => {
    const WHY = { 'unread-here': () => t('could not be read here'), 'unread-there': () => t('could not be read there'), 'big-here': () => t('over 16 MB here'), 'big-there': () => t('over 16 MB there'), 'link-here': () => t('a link here'), 'link-there': () => t('a link there'), 'folder-here': () => t('a folder here'), 'folder-there': () => t('a folder there'), 'shut-here': () => t('may not be written here'), 'shut-there': () => t('may not be written there'), count: () => t('more than 1000 files here'), 'kept-most': () => t('5 earlier versions of it are kept already') };
    const machine = (sidebar._hostNameOf && sidebar._hostNameOf(host)) || host; if (what === 'cut') return t('{machine} gave only a part of its list of files: whatever is beyond it was left as it is', { machine });
    const names = files.slice(0, 3).map((f) => `${f.rel} (${WHY[f.why] ? WHY[f.why]() : f.why})`); if (n > names.length) names.push(t('and {n} more', { n: n - names.length }));
    return what === 'unread' ? t('Not compared with {machine}, and left as they are on both sides: {files}', { machine, files: names.join(', ') }) : t('Not the same on {machine}, and left as they are on both sides: {files}', { machine, files: names.join(', ') });
  };
  /** the earlier versions that lie beside their files (src/kept-beside.js): said once, whichever machines it was */
  const keptWords = ({ n, files }) => t('May have been changed on two machines at once, so the earlier version is kept beside the file, on this computer: {files}. You can delete it once you have what you want from it.', { files: [...files.slice(0, 3), ...(n > 3 ? [t('and {n} more', { n: n - 3 })] : [])].join(', ') });
  const rowKeyOf = (r) => (r.ref ? '@' + r.ref : r.path);

  /** ONE path row of the table. `h` = its handle; `was` = the last paint's fields by key (its own is carried over) */
  const pathRow = (table, r, i, h, was = null, ae = null) => {
    const x = resOf(i), kind = kindOf(i), rk = h.key;
    const row = document.createElement('div');
    row.className = 'ctx-row';
    row.dataset.row = String(i); row._path = r.path;
    row.dataset.kind = kind;
    // ① 路径 — the shared path field (files as well as folders); under it: where it resolved, then the plan's words
    const pc = document.createElement('div'); pc.className = 'ctx-cell ctx-path';
    const kept = was && was.get(rk);
    const input = kept ? kept.input : document.createElement('input');
    input.className = 'task-detail-input ctx-path-input';
    input.dataset.rowKey = rowKeyOf(r); input._row = h;
    const want = unresolved.has(rk) ? unresolved.get(rk) : notTaken.has(rk) ? notTaken.get(rk).text : r.path;
    // B-292f (dialog-yield r8): a kept row's box is the person's while they are IN it (path-field's inUse: focused, its list
    // open, typed, picking) — by `ae`, the active element renderSettings read BEFORE it emptied the body. r7 read
    // document.activeElement here, after the empty (always <body>): a row box the person had emptied was refilled under the caret,
    // and words typed and not yet committed were overwritten by the row's own path (a row is matched by its path, so a kept
    // row's path never changed elsewhere — only the person's words differ from it). So a kept row is refilled ONLY when its box
    // is EMPTY and the person is not in it (inUse counts any typed words): this is no focus guard
    if (!kept) { input.value = want; if (unresolved.has(rowKeyOf(r)) && unresolvedFill.get(rowKeyOf(r)) === want) holdFill(input); } else if (!kept.inUse(ae) && input.value !== want) kept.set(want, { commit: false });
    input.title = r.path; if (input.value === r.path && !h.asked && !(kept && kept.picking())) { h.sees = h.sees.filter((x) => x !== h.typed); h.typed = null; input._put = false; }
    if (!kept) pc.appendChild(input);
    const res = document.createElement('div'); res.className = 'ctx-res';
    const resWords = [];
    if (x && x.abs && x.abs !== r.path && x.kind !== 'remote') resWords.push('= ' + tilde(x.abs, home()));
    if (x && VIA[x.via] && VIA[x.via]()) resWords.push(VIA[x.via]());
    if (kind === 'missing') resWords.push(t('Not found right now'));
    else if (kind === 'blocked') resWords.push(t('Its storage is not answering'));
    else if (kind === 'reading' && x && (x.why === 'restarting' || x.why === 'slow')) resWords.push(x.why === 'slow' ? t('Not read now: its storage did not answer in time — look again in a moment') : t('Not read now: its reader is restarting — look again in a moment'));   // B-422c: a reader refusal, never «not answering»
    else if (kind === 'remote') {
      // B-06de cure (WITH IT): the machine by its NAME; an id the machines list does not hold is said as such, with its door (a list
      // not here yet says the id, never «not paired»)
      const nm = sidebar._hostNameOf ? sidebar._hostNameOf(x.host) : null;
      if (nm || !sidebar._hostsData) resWords.push(t('On the machine {host}: told only to conversations opened there', { host: nm || x.host || '' }));
      else resWords.push(t('On a machine that is not paired any more ({id}): it gathers no conversation until the row names a paired machine', { id: x.host || '' }));
    }
    if (x && isRootRow(x.abs)) resWords.push(t('Gathers no conversation: a whole machine is not a Task Group folder'));   // B-06de: a root row — said whether or not it was ticked
    res.textContent = resWords.join(' · '); res._waits = kind === 'reading' && !!x && (x.why === 'restarting' || x.why === 'slow');   // (it says already that it was not read)
    // 主开发 r18368: a row that the preview knows as refused was taken for one that is not there: `_say(no)` takes those words off, and has them back where the preview says otherwise
    const gone = t('Not found right now'), all = [...resWords];
    res._say = (no) => { resWords.splice(0, resWords.length, ...all.filter((w) => !(no && w === gone))); const words = resWords.join(' · '); if (!res.classList.contains('ctx-warn') && !res.querySelector('button') && res.textContent !== words) res.textContent = words; };
    if (unresolved.has(rowKeyOf(r))) { res.textContent = t('Not applied: {path} was not found — the row keeps {old}', { path: unresolved.get(rowKeyOf(r)), old: r.path }); res.classList.add('ctx-warn'); }
    else if (notTaken.has(rk)) { res.textContent = notTakenWords(rk, r.path); res.classList.add('ctx-warn'); }
    const plan = document.createElement('div'); plan.className = 'ctx-plan';
    pc.append(res, plan);
    if (Array.isArray(r.tags) && r.tags.includes('notes')) for (const c of task.notesLeft || []) { const line = document.createElement('div'); line.className = 'ctx-res ctx-warn ctx-left'; line.textContent = leftWords(c); pc.append(line); }   // 主开发 r19209
    if (Array.isArray(r.tags) && r.tags.includes('notes') && task.notesKept?.n) { const line = document.createElement('div'); line.className = 'ctx-res ctx-kept'; line.textContent = keptWords(task.notesKept); pc.append(line); }   // 主开发 r19231
    if (kind === 'remote' && x && x.host && sidebar._hostsData && !(sidebar._hostNameOf && sidebar._hostNameOf(x.host))) {
      const door = document.createElement('button'); door.type = 'button'; door.className = 'task-detail-link ctx-door'; door.textContent = t('Machines'); door.onclick = openMachines;
      res.append(' ', door);
    }
    // B-06de cure (主开发 08:04Z MUST 2): conversations on ANOTHER machine in a folder of this row's spelling that the group does not
    // gather (the machine-scoped rule; before it, a bare row gathered them) — said on the row, with the one press that puts it right
    for (const o of lostNow.filter((o) => x && o.path === x.abs && kind !== 'remote' && Array.isArray(r.tags) && r.tags.includes('discover'))) {
      const name = (sidebar._hostNameOf && sidebar._hostNameOf(o.host)) || o.host;
      const line = document.createElement('div'); line.className = 'ctx-res ctx-warn ctx-lost';
      const words = document.createElement('span');
      words.textContent = o.n === 1 ? t('1 conversation on {machine} is in a folder of this name: not gathered', { machine: name }) : t('{n} conversations on {machine} are in a folder of this name: not gathered', { n: o.n, machine: name });
      const add = document.createElement('button'); add.type = 'button'; add.className = 'task-detail-link ctx-door';
      const repoint = kind === 'missing' && lostNow.filter((q) => q.path === o.path).length === 1 && !(sidebar._hubSessionsIn && sidebar._hubSessionsIn(o.path));   // one machine only (another's loss stays said), and no conversation of THIS machine gathered by the row (they would leave in silence)
      add.textContent = repoint ? t('Point this row at {machine}', { machine: name }) : t("Add {machine}'s folder", { machine: name });
      add.onclick = () => {
        const p = `${o.host}::${o.path}`;
        // a hub row NOT FOUND here (written from that machine's Files before the rule) is RE-POINTED in place — its note, tell, tags
        // and place kept (the group's first folder stays first); else the one add door (_taskAddFolder: an existing row of that
        // spelling gets its «Discover sessions» back, never a duplicate)
        if (repoint && !(sidebar._hubSessionsIn && sidebar._hubSessionsIn(o.path))) { if (!ctxNow().some((q) => !q.ref && q.path === p)) { rowAct(h, { set: { path: p }, tags: { drop: ['notes'] } }, '', null, seenNow(h)).then((d) => { const f = byRow.get(h.key); if (d && f && f.input.value.trim() === r.path) f.set(h.key, { commit: false }); }); return; } }   // a remote row holds no notes folder
        sidebar._taskAddFolder(task.id, p);
      };
      line.append(words, ' ', add);
      pc.appendChild(line);
    }
    row.appendChild(pc);
    const pf = makePathField(input, {
      at: i, key: rk, was,
      // B-292f: a box the person EMPTIED drops its «Not applied: <their words>» line — the row's own words come back (r7 did it
      // for the add row only: an emptied row box kept naming the words that were deleted, until another client's edit)
      onEmpty: () => { notTaken.delete(h.key); if (res.classList.contains('ctx-warn')) { res.classList.remove('ctx-warn'); res.textContent = h.key === r.path ? resWords.join(' · ') : ''; } },
      onCommit: (info) => {
        const text = String(info.text || '').trim() || info.path;
        if (info.how === 'blur' && ((text === r.path && !input._put) || [h.asked, (notTaken.get(h.key) || {}).text].includes(text))) return;   // nothing was typed in it; on its way; or refused and left as it stands: only Enter, or a pick, asks again
        if (h.waits && h.waits !== pf && text !== h.key) { const old = h.waits; h.waits = null; old.destroy(); }
        unresolved.delete(h.key); let why = ''; h.asked = text; const saw = h.typed || seenNow(h);   // (the table is drawn as the box is left, before this: what counts is what was seen as it was typed)
        // the verbs follow the kind (POC v2.1): a file never auto-joins nor holds the notes; B-06de: a whole machine never auto-joins (the row says so), and ONE rule — another machine's
        // row holds no notes folder (notesDir reads the hub's rows)
        const off = [...(info.isFile || isRootRow(text) ? ['discover'] : []), ...(info.isFile || /^[^:/\s]+::\//.test(text) ? ['notes'] : [])];
        // the row AS IT IS NOW, by its name, compared as its turn comes (put back at once in the same box is a change too): gone ⇒ said, never a silent drop (r5)
        rowAct(h, () => (text === h.key && !h.next ? null : { set: { path: text }, ...(off.length ? { tags: { drop: off } } : {}) }), text, (code, says) => { why = says; }, saw).then((d) => {   // (`next`: the answer before did not come in its ten seconds)
          if (h.asked === text) h.asked = null; if (h.typed === saw && input.value.trim() === text) h.typed = null;   // (another path is begun in the box: what was seen before it counts for that one too)
          h.sees = h.sees.filter((x) => x === h.typed || x !== saw);
          pathAnswer(h.key, text, d, why, input); if (d && !notTaken.has(h.key) && !unresolved.has(h.key)) pf._bind.onEmpty();   // («Not taken» goes with the yes, the caret still in the box)
        });
      },
    });
    pf._row = h; pc.insertBefore(pf.el, res);
    // ② 说明 — for people AND the agent (it is the row's line)
    const nc = document.createElement('div'); nc.className = 'ctx-cell ctx-note';
    const note = document.createElement('input');
    note.className = 'task-detail-input ctx-note-input';
    note.placeholder = t('What this path is for (one line)');
    const noteLine = noteBox(note, r, h);
    nc.append(note, noteLine);
    row.appendChild(nc);
    // ③ 告诉 agent — four levels (a file has no separate key-file level)
    const tc_ = document.createElement('div'); tc_.className = 'ctx-cell ctx-tell';
    const seg = document.createElement('div'); seg.className = 'ctx-seg';
    const eff = effTell(r, kind);
    for (const lvl of (kind === 'file' ? ['note', 'names', 'contents'] : ['note', 'names', 'index', 'contents'])) {
      const b = document.createElement('button');
      b.className = 'ctx-seg-btn' + (eff === lvl ? ' active' : '');
      b.dataset.tell = lvl;
      b.textContent = TELL_LABEL[lvl]();
      b.setAttribute('aria-pressed', eff === lvl ? 'true' : 'false');
      b.onclick = () => rowAct(h, () => (liveOf(h).tell === lvl ? null : { set: { tell: lvl } }));   // (against the row as it is, not as it was drawn: a slip put right at once counts)
      seg.appendChild(b);
    }
    tc_.appendChild(seg);
    if (eff === 'index' && kind !== 'file') {
      // the key files whose CONTENTS ride along — a small chip list, the default set unless edited
      const keys = r.keys || KEY_FILES;
      const kc = document.createElement('div'); kc.className = 'ctx-keys';
      kc.innerHTML = `<span class="task-detail-hint">${escHtml(t('Key files:'))}</span>`;
      for (const k of keys) {
        const chip = document.createElement('span'); chip.className = 'ctx-key';
        chip.textContent = k;
        const x_ = document.createElement('button'); x_.className = 'ctx-key-x'; x_.textContent = '×'; x_.title = t('Remove {name} from the key files', { name: k });
        x_.onclick = () => rowAct(h, { keys: { drop: k } });
        chip.appendChild(x_);
        kc.appendChild(chip);
      }
      const add = document.createElement('input');
      add.className = 'ctx-key-add';
      add.placeholder = t('+ file name'); add._row = h; add.dataset.keysOf = rk; add.dataset.group = taskId; add.value = keyTyped.get(rk) || '';
      blurCommits(add, async () => {
        const v = add.value.trim();
        if (v.includes('/')) { showToast(t('A key file is named without its folder: {name} was not added', { name: v }), { type: 'error' }); return; }   // it stands in its box
        add.value = ''; keyTyped.delete(h.key);
        if (!v) return;
        const d = await rowAct(h, { keys: { add: v } }, v); if (d || d === false) return;   // (a file taken off its list meanwhile stays off)
        // refused, or nobody answered (the write said why): it comes back, before what was typed since, in the box that stands there now, this window's or the next one's of that group
        keyTyped.set(h.key, [v, keyTyped.get(h.key)].filter(Boolean).join(' '));
        for (const box of document.querySelectorAll(`.ctx-key-add[data-group="${CSS.escape(taskId)}"]`)) if (box._row === h || box.dataset.keysOf === h.key) box.value = keyTyped.get(h.key);
      });
      add.addEventListener('input', () => { if (add.value && !fillHeld(add)) keyTyped.set(h.key, add.value); else keyTyped.delete(h.key); });
      kc.appendChild(add);
      tc_.appendChild(kc);
    }
    row.appendChild(tc_);
    // ④ 标签 — plain verbs (a file: only 不许改 / 可引用)
    const gc = document.createElement('div'); gc.className = 'ctx-cell ctx-tags';
    const tags = r.tags || [];
    const chip = (key, label, on, { disabled = false, title = '' } = {}) => {
      const b = document.createElement('button');
      b.className = 'ctx-tag' + (on ? ' on' : '');
      b.dataset.tag = key;
      b.textContent = label;
      b.disabled = disabled;
      if (title) b.title = title;
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      gc.appendChild(b);
      return b;
    };
    const isFile = kind === 'file';
    const toggle = (key) => {
      const on = h.tags.includes(key); pressRow(h, r, () => { h.tags = on ? h.tags.filter((x) => x !== key) : [...h.tags, key]; }, { tags: { [on ? 'drop' : 'add']: [key] } });   // (one row holds the notes, and a row that agents may not change is not it: the hub's rule)
    };
    chip('discover', t('Discover sessions'), tags.includes('discover'), { disabled: isFile || (isRootRow(x && x.abs) && !tags.includes('discover')), title: t('Conversations started in this folder (or below it) join this group') }).onclick = () => toggle('discover');
    chip('notes', t('Agents keep notes here'), tags.includes('notes'), { disabled: isFile || (kind === 'remote' && !tags.includes('notes')), title: t("This group's shared memory: agents write their notes here (one row); its .vibespace/TASK.md mirrors the group") }).onclick = () => toggle('notes');
    chip('readonly', t('Agents may not change it'), tags.includes('readonly')).onclick = () => toggle('readonly');
    // lane lg-group-parents U5a: 含子组 — the row rides READ-ONLY to every child group (a child of a child too); drawn BEFORE the share
    // chip so the share's Read-only / Read-write switch stays beside its own chip (the U5a read, 7)
    const kids = chip('children', t('Child groups see it'), r.children === true, { title: r.children === true ? t('Every child Task Group (and theirs) is told this row, read-only') : (sidebar._tasks || []).some((g) => isTeam(g) && !g.archived && (g.parents || []).includes(task.id)) ? t('A team in this group is told every row. Press to tell every other child Task Group this one too, read-only') : t('Every child Task Group (and theirs) is told this row, read-only') });
    kids.onclick = () => { const to = !h.children; pressRow(h, r, () => { h.children = to; }, { set: { children: to } }); };
    const share = chip('share', t('Other groups may reference it'), !!r.share, { title: t('Another Task Group can take this row into its own Context table') });
    share.onclick = () => { const to = h.share ? null : 'ro'; pressRow(h, r, () => { h.share = to; }, { set: { share: to } }); };
    if (r.share) {
      const sw = document.createElement('span'); sw.className = 'ctx-seg ctx-share';
      for (const [v, label] of [['ro', t('Read-only')], ['rw', t('Read-write')]]) {
        const b = document.createElement('button');
        b.className = 'ctx-seg-btn' + (r.share === v ? ' active' : '');
        b.dataset.share = v;
        b.textContent = label;
        b.disabled = v === 'rw' && tags.includes('readonly');
        b.onclick = () => { const was = h.share; pressRow(h, r, () => { h.share = v; }, () => { const now = liveOf(h).share || null; return now === v || (was && !now) ? null : { set: { share: v } }; }); };   // (which of the two, of a row that is open: closed by another device since, it stays closed)
        sw.appendChild(b);
      }
      gc.appendChild(sw);
    }
    row.appendChild(gc);
    // ⑤ ×
    const del = document.createElement('button');
    del.className = 'task-detail-x ctx-del'; del.textContent = '×'; del.title = t('Remove this row');
    del.onclick = () => rowAct(h, { remove: true });
    row.appendChild(del);
    table.appendChild(row);
  };

  /** A 引用任务组「X」的 Context 表 row. */
  const refRow = (table, r, i, h) => {
    const g = sidebar._taskById(r.ref);
    const row = document.createElement('div');
    row.className = 'ctx-row ctx-ref';
    row.dataset.row = String(i);
    const pc = document.createElement('div'); pc.className = 'ctx-cell ctx-path';
    const head = document.createElement('div'); head.className = 'ctx-ref-head';
    head.textContent = g ? t('The Context table of the Task Group 「{name}」', { name: g.title }) : t('A Task Group that no longer exists ({id})', { id: r.ref });
    if (g) { head.classList.add('clickable'); head.onclick = () => app.openTaskDetail(g.id); }
    const n = g ? (g.ctx || []).filter((o) => !o.ref && o.share).length : 0;
    const sub = document.createElement('div'); sub.className = 'ctx-res';
    sub.textContent = g ? t('The rows it marked 「Other groups may reference it」: {n} — read-only here unless it shares them read-write', { n }) : '';
    pc.append(head, sub);
    row.appendChild(pc);
    const nc = document.createElement('div'); nc.className = 'ctx-cell ctx-note';
    const note = document.createElement('input');
    note.className = 'task-detail-input ctx-note-input';
    note.placeholder = t('What this group brings (one line)');
    const noteLine = noteBox(note, r, h);
    nc.append(note, noteLine);
    row.appendChild(nc);
    const tcell = document.createElement('div'); tcell.className = 'ctx-cell ctx-tell';
    tcell.innerHTML = `<span class="task-detail-hint">${escHtml(t('As that group set them'))}</span>`;
    row.appendChild(tcell);
    const gc = document.createElement('div'); gc.className = 'ctx-cell ctx-tags';
    gc.innerHTML = `<span class="ctx-tag on ctx-tag-ref">${escHtml(t('Reference · read-only / read-write as shared'))}</span>`;
    row.appendChild(gc);
    const del = document.createElement('button');
    del.className = 'task-detail-x ctx-del'; del.textContent = '×'; del.title = t('Stop referencing this group');
    del.onclick = () => rowAct(h, { remove: true });
    row.appendChild(del);
    table.appendChild(row);
  };

  const paintPlan = () => {
    if (!preview || state.tab !== 'settings') return;
    const host = body.querySelector('.task-detail-settings');
    if (!host) return;
    // each own row's plan words (what it is told; a stepped row says so) — on the row that is DRAWN for that path: one that moved since the preview was made waits for the next one
    for (const pr of preview.rows || []) {
      const at = pr.i == null || pr.i < 0 || !pr.path ? null : host.querySelector(`.ctx-row[data-row="${pr.i}"]`), el = at && at._path === pr.path ? at.querySelector('.ctx-plan') : null;
      if (!el) continue;
      const res = el.previousElementSibling; if (res && res._say) res._say(!!pr.no);
      let words = '';
      if (pr.no) words = t('This machine may not read it (permission denied)');
      else if (pr.late) words = res && res._waits ? '' : t('Not read now: its storage did not answer in time — look again in a moment');
      else if (pr.kind === 'dir' && pr.files != null) words = '✓ ' + t('{n} files', { n: pr.files });
      else if (pr.kind === 'file') words = '✓ ' + t('a file');
      if (pr.level !== pr.chosen && (pr.kind === 'dir' || pr.kind === 'file')) {
        words += (words ? ' · ' : '') + (pr.need != null
          ? t('Over the injection budget (「{chosen}」 needs {need}, {left} left) — this row is told as 「{level}」', { chosen: TELL_LABEL[pr.chosen](), need: kb(pr.need), left: kb(pr.left), level: TELL_LABEL[pr.level]() })
          : t('Too big to tell as 「{chosen}」 — this row is told as 「{level}」', { chosen: TELL_LABEL[pr.chosen](), level: TELL_LABEL[pr.level]() }));
        el.classList.add('ctx-warn');
      } else el.classList.toggle('ctx-warn', !!pr.no);
      if (el.textContent !== words) el.textContent = words;
    }
    // the budget bar
    const bar = host.querySelector('.ctx-budget');
    if (bar) {
      const b = preview.budget || {};
      const eff = Math.max(1, b.effective || 1);
      const pct = Math.min(100, Math.round(((preview.used || 0) / eff) * 100));
      bar.querySelector('.ctx-budget-words').textContent = t('A new conversation gets {used} of {budget} at the start', { used: kb(preview.used || 0), budget: kb(b.effective || 0) });
      // the set / room arithmetic is a fold line (lane ui-plain-words, task-groups-6) — said only when the room is under what was set
      const foldBody = bar.querySelector('.ctx-budget-fold .tech-fold-body');
      let room = foldBody && foldBody.querySelector('.ctx-budget-room');
      const roomWords = b.own && b.room < b.own ? t('({own} set; the tools and the standing instructions leave {room})', { own: kb(b.own), room: kb(b.room) }) : '';
      if (foldBody && roomWords && !room) { room = document.createElement('div'); room.className = 'tech-fold-line ctx-budget-room'; foldBody.prepend(room); }
      if (room) { if (roomWords) room.textContent = roomWords; else room.remove(); }
      bar.querySelector('.ctx-budget-fill').style.width = pct + '%';
      const warn = bar.querySelector('.ctx-budget-warn');
      const stepped = (preview.rows || []).filter((pr) => pr.level !== pr.chosen && (pr.kind === 'dir' || pr.kind === 'file'));
      warn.textContent = stepped.map((pr) => (pr.need != null
        ? t('「{path}」 needs {need} for 「{chosen}」 → told as 「{level}」 (the agent still knows where it is and what it is for)', { path: tilde(pr.abs || pr.path || '', home()), need: kb(pr.need), chosen: TELL_LABEL[pr.chosen](), level: TELL_LABEL[pr.level]() })
        : t('「{path}」 is too big to tell as 「{chosen}」 → told as 「{level}」 (the agent still knows where it is and what it is for)', { path: tilde(pr.abs || pr.path || '', home()), chosen: TELL_LABEL[pr.chosen](), level: TELL_LABEL[pr.level]() }))).join('\n');
      warn.hidden = !stepped.length;
    }
    // 「新对话会收到」
    const pre = host.querySelector('.task-detail-preview');
    if (pre) {
      const text = state.full ? preview.text : preview.block;
      if (pre.textContent !== text) pre.textContent = text;
      const meta = host.querySelector('.task-detail-preview-meta');
      if (meta) meta.textContent = t('{n} in all', { n: kb(preview.bytes || 0) });
    }
  };
  const fetchPreview = (again = false) => {   // (`again`: the one ask that follows by itself behind a row that was not read in time: its answer lands meanwhile)
    clearTimeout(previewTimer);
    previewTimer = setTimeout(async () => {
      previewTimer = null; const seq = ++previewSeq;
      try {
        const r = await fetch(`/api/tasks/${encodeURIComponent(taskId)}/context`);
        if (!r.ok || seq !== previewSeq) return;
        preview = await r.json();
        paintPlan();
        if (!again && !previewTimer && !closed && (preview.rows || []).some((pr) => pr.late)) fetchPreview(true);
      } catch { /* the next change asks again */ }
    }, again ? 4000 : 200);
  };

  let exportRow = null;   // Export / Import's row, for as long as the window stands: { el, input, pf, suggested }
  const makeExportRow = (suggested) => {
    const repoRow = document.createElement('div'); repoRow.className = 'task-detail-section'; repoRow.dataset.moreRow = 'export';
    repoRow.innerHTML = `<div class="task-detail-label">${escHtml(t('Export / Import'))}<span class="task-detail-hint">${escHtml(t('a self-contained markdown file (frontmatter + objective + activity) — commit it into a git repo so the task travels with the code, or move it between machines'))}</span></div>`;
    const repoWrap = document.createElement('div'); repoWrap.className = 'task-detail-acwrap task-detail-ctxrow';
    const repoInput = document.createElement('input'); repoInput.className = 'task-detail-input';
    repoInput.placeholder = t('Absolute path for the .md file');
    repoInput.value = suggested;
    // lane path-field: the file field — a relative path resolves, a missing file is made only once ticked, and what does not
    // take is said under the field (「未生效：…」) — the export / import buttons read its resolution
    // B-5736's follow (r1218 1): the box's prefill is the PRODUCT's suggestion — a first export writes it in one press (the field gives the
    // «create» choice for that path while the box holds it untouched); a path the person types keeps the tick rule
    const repoPf = pathField(repoInput, { kind: 'file', create: 'ask', id: 'task-export-file', createWhen: t('Create this file when exporting'), suggests: repoInput.value });
    // the field's resolution (a relative one too) — B-5736: one that does not take is said under the field and nothing is sent: never the
    // box's raw text (it skipped the field's judge and its «create» tick)
    const repoAnswer = async () => { if (!repoInput.value.trim()) return ''; const v = await repoPf.commit(); if (!v) { const vd = repoPf.verdict(); if (vd?.text) showToast(vd.text, vd.status === 'pending' ? {} : { type: 'error' }); return null; } return v; };   // r1279 c: «Asking the machine…» is information
    const exportBtn = document.createElement('button'); exportBtn.className = 'task-detail-btn'; exportBtn.textContent = t('Export');
    exportBtn.onclick = async () => {
      const v = await repoAnswer();
      if (v === null) return;   // said under the field (and in the toast)
      if (!v) { showToast(t('Enter a file path first'), { type: 'error' }); return; }
      const p = v.path;
      try {
        const res = await fetch(`/api/tasks/${encodeURIComponent(taskId)}/export`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ path: p }) });
        const d = await res.json().catch(() => ({}));
        if (res.ok) { showToast(t('Exported to {path}', { path: d.path })); repoPf.refresh(); }   // the file is there now: the field's «absent» answer is stale (an Import next is asked again, never refused on it)
        else showToast(d.code === 'TASK_GROUPS_UNREAD' ? t("Task Groups cannot be read right now — nothing was recorded. For you says why and what to do.") : (d.error || t('Export failed')), { type: 'error' });   // THE STORE HELD UNREAD: the page's own words   // r1279: a refused export SAYS its error (a comment once swallowed this branch)
      } catch { showToast(t('Export failed — server unreachable'), { type: 'error' }); }
    };
    const importBtn = document.createElement('button'); importBtn.className = 'task-detail-btn'; importBtn.textContent = t('Import');
    importBtn.title = t('Read a task markdown file back into the store (its frontmatter id/title/status are authoritative; existing sessions/folders/progress are preserved)');
    importBtn.onclick = async () => {
      const v = await repoAnswer();
      if (v === null) return;   // said under the field (and in the toast)
      if (!v) { showToast(t('Enter the .md file path first'), { type: 'error' }); return; }
      // r1218 3: the one field is Export's too — its «create» answer is no file to read: Import refuses it by name, in its own words
      if (v.create) { showToast(t('There is no file at {path} to import', { path: v.display || v.path }), { type: 'error' }); return; }
      const p = v.path;
      try {
        const res = await fetch('/api/tasks/import', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ path: p }) });
        const d = await res.json().catch(() => ({}));
        if (res.ok) { showToast(t('Imported {id}', { id: d.task?.id || '' })); if (cutWords(d)) showToast(cutWords(d), { type: 'warn', duration: 12000 }); sayNotOnDisk(d); } else showToast(d.code === 'TASK_GROUPS_UNREAD' ? t("Task Groups cannot be read right now — nothing was recorded. For you says why and what to do.") : d.code === 'EVSARCHIVEBUSY' ? t('The Activity log is still being written to its storage — nothing was changed. Try again in a moment.') : d.code === 'EVSARCHIVEFAILING' ? t("The Activity log's archive write keeps failing — nothing was imported. Its entries are kept, and the write is retried.") : d.code === 'EVSIMPORTSTOPPED' ? ((d.applied || []).length ? t('VibeSpace was stopping before this import finished. Already applied: {applied}. Import the same file again once VibeSpace is back.', { applied: d.applied.join(', ') }) : t('VibeSpace was stopping — nothing of this import was applied. Import it again once VibeSpace is back.')) : d.code === 'EVSIMPORTBUSY' ? t('Another import is still being applied — nothing of this one was applied. Import again once that one has finished.') : (d.error || t('Import failed')), { type: 'error' });
      } catch { showToast(t('Import failed — server unreachable'), { type: 'error' }); }
    };
    repoWrap.append(repoPf.el, exportBtn, importBtn);
    repoRow.append(repoWrap);
    return { el: repoRow, input: repoInput, pf: repoPf, suggested };
  };
  const renderSettings = (to = null) => {
    if (held || closed) return;   // held: drawn at the lift (render); closed: a box left as its window goes draws nothing
    // B-292f: `to` = where the focus is going (a focusout's relatedTarget) — a repaint the typing guard held back runs INSIDE the
    // focusout when no press is down, while the document's focus is in transit (<body>): Tab into «+ Add a path…» rebuilt the box
    const _ae = (!document.activeElement || document.activeElement === document.body) && to && body.contains(to) ? to : document.activeElement;
    const typing = _ae !== refusedBox && body.contains(_ae) && /^(INPUT|TEXTAREA)$/.test(_ae.tagName) && _ae.value;
    if (typing) { settingsDirty = true; fetchPreview(); return; }   // never clobber a box being typed in — repainted when it is left
    settingsDirty = false; task = sidebar._taskById(taskId) || task;   // (an act's own answer is there before the broadcast is)
    drawHandles(task.ctx || []);   // (before the caret's way back is asked: a row whose path this window changed goes by its new name)
    const refocus = body.contains(_ae) && /^(INPUT|TEXTAREA)$/.test(_ae.tagName) ? (_ae.dataset.rowKey ? `[data-row-key="${CSS.escape(_ae._row ? _ae._row.key : _ae.dataset.rowKey)}"]` : _ae.dataset.keysOf ? `[data-keys-of="${CSS.escape(_ae._row.key)}"]` : _ae.dataset.noteOf ? `[data-note-of="${CSS.escape(_ae._row.key)}"]` : _ae.placeholder ? `[placeholder="${CSS.escape(_ae.placeholder)}"]` : null) : null;
    const scrollTop = body.scrollTop;
    const was = byRow; byRow = new Map(); fields = [];   // r5: each row's field is carried over by its key; the rest are destroyed below
    body.innerHTML = '';
    const host = document.createElement('div');
    host.className = 'task-detail-settings';
    body.appendChild(host);

    // 名称
    const nameSec = section(host, t('Name'));
    const title = document.createElement('input');
    title.className = 'task-detail-input task-detail-title';
    title.title = t('Task Group title');
    const titleLine = wordsBox(title, () => 'title', 'title', task.title, (v) => (v.trim() && v.trim() !== (sidebar._taskById(taskId) || task).title ? patch({ title: v.trim() }) : true));   // B-b589 (r6188: a name written in words is prose). Compared with the name as it is NOW: this window's own copy is a broadcast behind its last answer, and a name put back at once was not written
    nameSec.append(title, titleLine);

    // lane lg-group-parents U5a: 父组 — the groups this one inherits from (the owner's rule ①: several = the union). The store
    // is the judge (a cycle is refused there by name); the list greys what it would refuse, from the view's derived lineage
    const parSec = section(host, t('Parent groups'), t('this group uses what each parent is granted, and is told the rows and rules each parent gives its child groups'));
    parSec.classList.add('task-parents');
    // r600 (1) — A SETTINGS PAINT HOLDS NO COPY OF ANOTHER RECORD'S WORDS BETWEEN PAINTS: every closure of this paint shares ONE
    // context (the path fields' callbacks among them), and a typing guard defers the repaint — a Map of whole groups kept here held a
    // cleared group's notes reachable from the page. Another group is read from the LIVE list at use; the paint keeps ids only.
    const groupNow = (id) => (sidebar._tasks || []).find((g) => g && g.id === id) || null;
    const parents = Array.isArray(task.parents) ? task.parents.filter((id) => !!groupNow(id)) : [];
    // the U5a read, 4: an edit reads the list as the store last answered it (never the last paint), one write at a time
    let parentsBusy = false;
    const parentsNow = () => { const cur = (sidebar._tasks || []).find((g) => g.id === task.id) || task; return (Array.isArray(cur.parents) ? cur.parents : []).filter((id) => !!groupNow(id)); };
    // the chain's cure (A): the copy the next edit reads is the store's ANSWER at once — an answer without the list is the empty
    // list, never the old one (the last parent removed then a parent added before the broadcast put the removed one back)
    // the cure's cure (2): the list the copy holds (the store's last answer) rides as the base — a stale one is refused parents_stale
    const setParents = async (next) => { if (parentsBusy) return; parentsBusy = true; parSec.classList.add('busy'); try { const was = (sidebar._tasks || []).find((g) => g.id === task.id) || task; const r = await patch({ parents: next, parentsBase: (Array.isArray(was.parents) ? was.parents : []).join(',') }); const m = r && r.task ? (sidebar._tasks || []).find((g) => g.id === task.id) : null; if (m) m.parents = Array.isArray(r.task.parents) ? [...r.task.parents] : []; if (m) { lostParents.saw((Array.isArray(was.parents) ? was.parents : []).filter((id) => !!groupNow(id)), m.parents, r.lost); lostParents.follow(m.parents); } if (!r) render(); } finally { parentsBusy = false; parSec.classList.remove('busy'); } };   // cure 3 (a): a refusal redraws from the copy (a stale one: the store's list)
    undoParents = setParents;
    const parList = document.createElement('div'); parList.className = 'task-parents-list';
    if (!parents.length) parList.innerHTML = `<span class="task-detail-hint">${escHtml(t('No parent group'))}</span>`;
    for (const pid of parents) {
      const g = groupNow(pid);
      const c = document.createElement('span'); c.className = 'task-parent-chip' + (g.archived ? ' archived' : '');
      c.innerHTML = `<span class="task-parent-name">${escHtml(g.title || pid)}</span>${g.archived ? `<span class="task-detail-hint">${escHtml(t('archived — gives nothing itself (its parents still reach through it)'))}</span>` : ''}`;
      const x = document.createElement('button'); x.className = 'task-detail-x task-parent-x'; x.textContent = '×'; x.title = t('Remove this parent');
      x.onclick = () => setParents(parentsNow().filter((p) => p !== pid));
      c.appendChild(x);
      parList.appendChild(c);
    }
    parSec.appendChild(parList);
    const addPar = document.createElement('button');
    addPar.className = 'task-detail-link task-parent-add';
    addPar.textContent = t('+ Add a parent group…');
    addPar.onclick = (e) => {
      const below = new Set(Array.isArray(task.descendants) ? task.descendants : []);
      const others = (sidebar._tasks || []).filter((g) => g.id !== task.id && !parents.includes(g.id) && !isTeam(g));   // (row B-5418: nothing is put under a team)
      const full = parents.length >= 8;
      const items = full ? [{ caption: t('At most {n} parent groups', { n: 8 }) }] : others.length ? others.map((g) => (below.has(g.id)
        ? { label: g.title, off: t('sits below this group — it cannot also be its parent') }   // the U5a read, 1: a row that cannot work SAYS WHY (test-control-says-why)
        : { label: g.title + (g.archived ? ` — ${t('archived — gives nothing itself (its parents still reach through it)')}` : ''), action: () => setParents([...parentsNow(), g.id]) }))
        : [{ caption: (sidebar._tasks || []).some((g) => g.id !== task.id && !isTeam(g)) ? t('Every other Task Group is already a parent') : t('No other Task Group yet') }];
      const rect = addPar.getBoundingClientRect();
      showContextMenu(e.clientX || rect.left, e.clientY || rect.bottom, items);
    };
    parSec.append(addPar, lostParents.el); lostParents.follow(parentsNow());

    // 说明 / 常驻指令 — the ONE home of the group's rules
    const objSec = section(host, t('Description / standing instructions'), t("told word for word to every member conversation — the one home of this group's rules"));
    const obj = document.createElement('textarea');
    obj.className = 'task-detail-objective';
    obj.placeholder = t('What this group is for, and the rules every conversation in it follows…');
    // a save that LANDED releases the person's words (the stale page's hold): only when the patch answered with the group, the group
    // stores exactly what was sent and the box still holds it — a failed save (the door
    // resolves with nothing) never releases them
    const objLine = wordsBox(obj, () => 'objective', 'objective', task.objective || '', (v) => Promise.resolve(patch({ objective: v, ...(task.kind !== 'task' ? { kind: 'task' } : {}) })).then((d) => { if (d && d.task && d.task.objective === v && obj.value === v) markLanded(obj); return d; }, () => null));   // B-b589 (r6188: prose)
    objSec.append(obj, objLine);
    // lane lg-group-parents U5a: «继承自 X» — each ancestor's standing instructions, read-only here (nearest parent first)
    const inhRules = (Array.isArray(task.ancestors) ? task.ancestors : []).map((id) => groupNow(id)).filter((g) => g && String(g.objective || '').trim());
    if (inhRules.length) {
      const box = document.createElement('div'); box.className = 'task-inherited task-inherited-rules';
      box.innerHTML = `<div class="task-detail-hint">${escHtml(t('Standing rules inherited from parent groups (read-only here)'))}</div>`
        + inhRules.map((g) => `<div class="task-inherited-item"><div class="task-inherited-from">${escHtml(t('Inherited from {name}', { name: g.title }))}</div><pre class="task-inherited-text">${escHtml(String(g.objective).trim())}</pre></div>`).join('');
      objSec.appendChild(box);
    }

    // the CONTEXT TABLE
    const ctxSec = section(host, t('Context table'), t("every row tells the agent its path and note; 「Tell the agent」 sets only how deep. A relative path resolves against the row above's folder, then the group's first folder, then home."));
    const table = document.createElement('div');
    table.className = 'ctx-table';
    const headRow = document.createElement('div');
    headRow.className = 'ctx-row ctx-headrow';
    headRow.innerHTML = [t('Path'), t('Note (for people and the agent)'), t('Tell the agent'), t('Tags'), ''].map((l) => `<div class="ctx-cell">${escHtml(l)}</div>`).join('');
    table.appendChild(headRow);
    const rows = task.ctx || [];
    lostNow = sidebar._lostByMachine ? sidebar._lostByMachine(task, sidebar._allSessions || []) : [];
    if (lostNow.length || (task.notesLeft || []).length || (task.ctxRes || []).some((x) => x && x.kind === 'remote')) freshHosts();
    rows.forEach((r, i) => (r.ref ? refRow(table, r, i, handles[i]) : pathRow(table, r, i, handles[i], was, _ae)));
    if (!rows.length) {
      const empty = document.createElement('div'); empty.className = 'empty-hint';
      empty.textContent = t('No rows yet — add the folders and files this group works in. A new conversation is told each one at the depth you choose.');
      table.appendChild(empty);
    }
    ctxSec.appendChild(table); paintLeft(ctxSec);
    // ＋ 添加路径… — r7: carried over while the person is IN it (path-field's `inUse()`: focused, its list open, typed, or picking —
    // f2c3b9c2 rebuilt an EMPTY box with its list open, the list closing under the person); one they left empty is drawn fresh.
    // It is RESET only after a successful add (onCommit below: 0ae9fbcb kept the ADDED path's «= ~/x ✓» under an empty box)
    const addWas = was.get('+add');
    const addKept = addWas && addWas.inUse(_ae) ? addWas : null;   // (_ae: read before the body was emptied)
    const addInput = addKept ? addKept.input : document.createElement('input');
    addInput.className = 'task-detail-input ctx-add-input';
    addInput.placeholder = t('+ Add a path… (a folder or a file; relative = against the row above; takes effect when you leave the box or press Enter)');
    addInput.dataset.rowKey = '+add';
    if (unresolved.has('+add') && !addKept) { addInput.value = unresolved.get('+add'); if (unresolvedFill.get('+add') === addInput.value) holdFill(addInput); }   // B-b589: a fill's text comes back a fill's
    else if (notTaken.has('+add') && !addInput.value) { if (addKept) addKept.set(notTaken.get('+add').text, { commit: false }); else addInput.value = notTaken.get('+add').text; }
    const addWrap = document.createElement('div'); addWrap.className = 'ctx-add';
    if (!addKept) addWrap.appendChild(addInput);
    ctxSec.appendChild(addWrap);
    let addWarn = null;   // «Not applied: … was not found» — gone with the words it names (r7)
    const addPf = makePathField(addInput, {
      at: rows.length, key: '+add', was: addKept ? was : null,   // (an add row not kept is a NEW field; the old one is destroyed with the rest below)
      onEmpty: () => { notTaken.delete('+add'); if (addWarn) { addWarn.remove(); addWarn = null; } },
      onCommit: (info) => {
        const text = String(info.text || '').trim() || info.path;
        const waits = notTaken.get('+add'); if (info.how === 'blur' && waits && waits.text === text) return;   // (refused, and left as it stands)
        unresolved.delete('+add'); let why = '';
        const row = { path: text, note: '', tell: null, tags: info.isFile || isRootRow(text) ? [] : ['discover'], share: null };
        addPf.set('', { commit: true }); if (waits && waits.text !== text) notTaken.set('+add', waits);   // (another one that was refused still waits)   // r6: the add row is RESET — its box empty, its line the empty-box hint (never the added path's facts)
        actOn(() => sidebar._ctxAct(taskId, { ctxAdd: row }, (code, says) => { why = says; })).then((d) => { pathAnswer('+add', text, d, why, addInput); if (d) showToast(t('Added row {n}: {path} · told 「{level}」{tags} (change it on the row)', { n: ((d.task || {}).ctx || []).length, path: text, level: TELL_LABEL[info.isFile ? 'contents' : 'index'](), tags: info.isFile || isRootRow(text) ? '' : ' · ' + t('Discover sessions') })); });   // said once it was taken: a refused one has its own words
      },
    });
    if (unresolved.has('+add') || notTaken.has('+add')) { addWarn = document.createElement('div'); addWarn.className = 'ctx-res ctx-warn'; addWarn.textContent = unresolved.has('+add') ? t('Not applied: {path} was not found', { path: unresolved.get('+add') }) : notTakenWords('+add'); addWrap.appendChild(addWarn); }
    if (addKept) addWrap.insertBefore(addPf.el, addWrap.firstChild);
    // ＋ 引用另一个任务组…
    const refBtn = document.createElement('button');
    refBtn.className = 'task-detail-link ctx-ref-add';
    refBtn.textContent = t('+ Reference another Task Group…');
    refBtn.title = t("Takes the rows another group marked 「Other groups may reference it」 into this group's table (read-only here unless shared read-write)");
    refBtn.onclick = (e) => {
      const taken = new Set(rows.filter((r) => r.ref).map((r) => r.ref));
      const others = (sidebar._tasks || []).filter((g) => g.id !== task.id && !taken.has(g.id));
      const items = others.length ? others.map((g) => ({ label: `${g.title} — ${t('{n} shared rows', { n: (g.ctx || []).filter((o) => !o.ref && o.share).length })}`, action: () => actOn(() => sidebar._ctxAct(taskId, { ctxAdd: { ref: g.id, note: '' } })) }))
        : [{ caption: t('No other Task Group to reference yet') }];
      const rect = refBtn.getBoundingClientRect();
      showContextMenu(e.clientX || rect.left, e.clientY || rect.bottom, items);
    };
    ctxSec.appendChild(refBtn);
    // lane lg-group-parents U5a: the rows each ancestor gives its child groups (含子组), read-only here — «继承自 X»
    // the U5a read, 8: each row shown where it points (the parent's resolved path), and once — the group's own rows and a nearer
    // parent's win, as the injection tells them (src/task-groups.js _toldRows)
    // r600 (1): the «seen» set is scoped to its own function — a closure of THIS paint holding it would keep the parents' row paths
    const inhRows = ((seenAt) => (Array.isArray(task.ancestors) ? task.ancestors : []).map((id) => groupNow(id)).filter(Boolean)
      .map((g) => ({ g, rows: (g.ctx || []).map((o, k) => ({ o, at: ((g.ctxRes || [])[k] || {}).abs || (o && o.path) })).filter(({ o, at }) => ridesDown(o, !!task.led) && !seenAt.has(at) && (seenAt.add(at), true)) }))
      .filter((x) => x.rows.length))(new Set((task.ctx || []).map((o, k) => ((task.ctxRes || [])[k] || {}).abs || (o && o.path)).filter(Boolean)));
    if (inhRows.length) {
      const box = document.createElement('div'); box.className = 'task-inherited task-inherited-rows';
      box.innerHTML = `<div class="task-detail-hint">${escHtml(t('Rows inherited from parent groups (read-only here — change them in the parent)'))}</div>`
        + inhRows.map(({ g, rows: rs }) => `<div class="task-inherited-item"><div class="task-inherited-from">${escHtml(t('Inherited from {name}', { name: g.title }))}</div>${rs.map(({ o, at }) => `<div class="task-inherited-row"><span class="ctx-path">${escHtml(at)}</span><span class="task-detail-hint">${escHtml(o.note || '')}</span></div>`).join('')}</div>`).join('');
      ctxSec.appendChild(box);
    }
    // the budget bar
    const budget = document.createElement('div');
    budget.className = 'ctx-budget';
    // lane ui-plain-words (task-groups-6): the face says what a new conversation gets; the step-down rule and the set / room arithmetic fold
    budget.innerHTML = `<div class="ctx-budget-head"><span class="ctx-budget-words"></span></div>${techFoldHtml([t('rows go in table order; one that does not fit steps down a level: contents → names + key files → names → note only')], { className: 'ctx-budget-fold' })}<div class="ctx-budget-track"><div class="ctx-budget-fill"></div></div><div class="ctx-budget-warn ctx-warn" hidden></div>`;
    ctxSec.appendChild(budget);

    // 「新对话会收到」 — the renderer's exact output
    const pvSec = section(host, t('What a new conversation receives'), t('exactly what the agent reads — change anything above and it follows'));
    const pvBar = document.createElement('div'); pvBar.className = 'task-detail-preview-bar';
    const full = document.createElement('label'); full.className = 'task-detail-folder-rec';
    const fullCb = document.createElement('input'); fullCb.type = 'checkbox'; fullCb.checked = state.full;
    fullCb.onchange = () => { state.full = fullCb.checked; if (state.full) openSpec.full = true; else delete openSpec.full; paintPlan(); };
    full.append(fullCb, document.createTextNode(t('Show everything (with the tool instructions, backlog and activity)')));
    const meta = document.createElement('span'); meta.className = 'task-detail-hint task-detail-preview-meta';
    pvBar.append(full, meta);
    const pre = document.createElement('pre'); pre.className = 'task-detail-preview';
    pre.textContent = preview ? (state.full ? preview.text : preview.block) : t('Loading…');
    // lane ui-plain-words (task-groups-1): the verbatim block is the AGENT's text (English, sent as it is) — folded under words that
    // say so; never edited (the section promises «exactly what the agent reads», its Task ID line included)
    const pvFold = document.createElement('details'); pvFold.className = 'task-detail-preview-fold';
    const pvSum = document.createElement('summary'); pvSum.textContent = t('Show the text the agent receives (English, sent as it is)');
    pvFold.append(pvSum, pre);
    pvSec.append(pvBar, pvFold);

    // 更多选项 — folded, its values on the chips
    paintMore(host);

    for (const f of was.values()) { try { f.destroy(); } catch { } }   // their rows are gone (an open picker closes, said)
    if (refocus) { const el = body.querySelector(refocus); if (el && document.activeElement !== el) el.focus(); }
    else if (exportRow?.el.contains(_ae) && document.activeElement !== _ae) _ae.focus({ preventScroll: true });   // on its way to Export: the button is the one of before
    body.scrollTop = scrollTop;
    paintPlan();
    fetchPreview();
  };

  const paintMore = (host) => {
    const fold = document.createElement('details');
    fold.className = 'task-detail-more';
    fold.open = !!foldOpen.get(taskId);
    fold.ontoggle = () => foldOpen.set(taskId, fold.open);
    const sum = document.createElement('summary');
    const v = (s) => `<span class="ctx-chip-v">${escHtml(s)}</span>`;
    const profile = (app.browserProfileOptions ? app.browserProfileOptions() : []).find((o) => o.value === task.browserProfileId);
    sum.innerHTML = `<span class="task-detail-more-title">${escHtml(t('More options'))}</span>`
      + `<span class="ctx-chip" data-more="notify">${escHtml(t('Notify'))} ${v(task.jobNotify === true ? t('On') : task.jobNotify === false ? t('Off') : t('Inherit'))}</span>`
      + `<span class="ctx-chip" data-more="visibility">${escHtml(t('External'))} ${v(task.externalVisibility === 'visible' ? t('Visible') : task.externalVisibility === 'messageable' ? t('Messageable') : t('Closed'))}</span>`
      + `<span class="ctx-chip" data-more="browser">${escHtml(t('Browser profile'))} ${v(profile ? profile.label : t('Default'))}</span>`
      + `<span class="ctx-chip" data-more="color">${escHtml(t('Color'))} ${v(!task.color ? t('Auto') : task.color === 'none' ? t('None') : t('Custom'))}</span>`
      + `<span class="ctx-chip" data-more="export">${escHtml(t('Export / Import'))}</span>`;
    // a chip opens the fold ON its row
    sum.addEventListener('click', (e) => {
      const c = e.target.closest('.ctx-chip');
      if (!c) return;
      e.preventDefault();
      fold.open = true; foldOpen.set(taskId, true);
      requestAnimationFrame(() => fold.querySelector(`[data-more-row="${c.dataset.more}"]`)?.scrollIntoView({ block: 'nearest' }));
    });
    fold.appendChild(sum);
    const inner = document.createElement('div'); inner.className = 'task-detail-more-body';
    fold.appendChild(inner);
    const labelled = (key, label, el, title = '') => {
      const w = document.createElement('label');
      w.className = 'task-detail-folder-rec task-detail-inject';
      w.dataset.moreRow = key;
      if (title) w.title = title;
      const l = document.createElement('span'); l.textContent = label + ': ';
      w.append(l, el);
      inner.appendChild(w);
      return w;
    };
    const select = (opts, value, onChange) => {
      const sel = document.createElement('select'); sel.className = 'toolbar-select';
      for (const [val, label] of opts) { const o = document.createElement('option'); o.value = val; o.textContent = label; sel.appendChild(o); }
      sel.value = value;
      sel.onchange = () => onChange(sel.value);
      return sel;
    };
    // Context injection toggle (P6) — off = sessions still belong but this group's context is NOT injected into them
    const injWrap = document.createElement('label');
    injWrap.className = 'task-detail-folder-rec task-detail-inject';
    injWrap.title = t("When off, this group's objective / file index is NOT injected into its sessions. They still belong to it — the board, vibespace-task and status keep working.");
    const injCb = document.createElement('input'); injCb.type = 'checkbox'; injCb.checked = task.injectContext !== false;
    injCb.onchange = () => patch({ injectContext: injCb.checked });
    injWrap.append(injCb, document.createTextNode(t("Inject this group's context into its sessions")));
    inner.appendChild(injWrap);
    // Background-job auto-notify tri-state (2.344.0) — an explicit Off here wins over any other group's On (quietest rule)
    labelled('notify', t('Job auto-notify'), select([['inherit', t('Inherit (global)')], ['on', t('On')], ['off', t('Off')]], task.jobNotify === true ? 'on' : task.jobNotify === false ? 'off' : 'inherit',
      (val) => patch({ jobNotify: val === 'on' ? true : val === 'off' ? false : null })),
    t('When a background job owned by one of this group\'s conversations finishes, fails, or asks for input, message that conversation (Claude Code cross-session messaging; stashed for resume when it is closed). "Inherit" follows the global Integration setting.'));
    // Channels v1 (2.362.0): reach for agent sessions OUTSIDE the group (inside, reach is always mutual)
    const evSel = select([['none', t('Closed (default)')], ['visible', t('Visible')], ['messageable', t('Messageable')]], task.externalVisibility || 'none',
      (val) => { patch({ externalVisibility: val === 'none' ? null : val }); syncEvExcept(); });
    labelled('visibility', t('External visibility'), evSel,
    t('Agent-to-agent messaging reach for sessions OUTSIDE this group. Closed (default): outsiders cannot list or message this group\'s sessions. Visible: outsiders can list them. Messageable: outsiders can also send them messages. Inside the group, sessions always see and message each other.'));
    // lane grants-unify — «除了»: the members of THIS group left out of what outsiders see / may message — THE picker's own
    // exception row (its main list is this group, picked and hidden), one PATCH per change through the ONE writer
    const evGroupKey = `group:${task.id}`;
    const evRows = () => rosterFromApp(app).filter((r) => r.kind === 'agent' || r.key === evGroupKey);
    const evPick = rowToPick({ to: [{ kind: 'group', id: task.id }], except: task.externalVisibilityExcept || [] }, evRows(), { notRunning: t('not running now'), ...goneGroupWords(app) });
    let evHeld = evPick.except.slice();   // lane held-except-doors: the 除了 as stored now
    const evExcept = principalPicker({
      items: () => evRows(), app, multi: true, selected: [evGroupKey], cls: 'pp-except-only',
      label: t('External visibility'),
      // lane held-except-doors (judged): this group is always picked, so the row is always offered and a chip's ✕ IS the shown
      // removal (each change lands at its click — no Save to preview); `held` = the 除了 as stored now (were the group's own row
      // ever missing from the roster, the stored list rides as it is), and each one taken away is NAMED on the wire
      except: { selected: evPick.except, extra: evPick.extra, onChange: (keys) => {
        const rows = [...evRows(), ...evPick.extra, ...evExcept.knownRows()];
        const row = pickToRow(rows, [evGroupKey], keys, { held: evHeld });
        const pk = (p) => (p.kind === 'group' ? `group:${p.id}` : `conversation:${p.key}`);
        const keep = new Set(row.except.map(pk));
        const gone = pickToRow(rows, [evGroupKey], evHeld, { held: evHeld }).except.map(pk).filter((k) => !keep.has(k));
        evHeld = exceptSaved(rows, [evGroupKey], keys, { held: evHeld });
        patch({ externalVisibilityExcept: row.except, ...(gone.length ? { externalVisibilityRemoveExcept: gone } : {}) });
      } },
    });
    evExcept.el.classList.add('task-detail-ev-except');
    evExcept.el.dataset.moreRow = 'visibility-except';
    inner.appendChild(evExcept.el);
    const syncEvExcept = () => { evExcept.el.style.display = evSel.value === 'none' ? 'none' : ''; };
    syncEvExcept();
    // agent browser P1 (§3.2.5 row 3) + MULTIVIEW D4 — only while the client holds the profile digest
    if (app._browserProfiles && Array.isArray(app._browserProfiles.profiles)) {
      const opts = app.browserProfileOptions().map((o) => [o.value, o.label]);
      labelled('browser', t('Default browser profile'), select(opts, task.browserProfileId && opts.some(([val]) => val === task.browserProfileId) ? task.browserProfileId : '', (val) => patch({ browserProfileId: val || null })),
        t('The default browser profile of NEW sessions in this group (never a retroactive edit of running ones)'));
      labelled('browser-cap', t('Browsers per conversation'), select([['', t('Instance default')], ...[1, 2, 3, 4, 5, 6].map((n) => [String(n), String(n)])], Number.isInteger(task.browserCap) ? String(task.browserCap) : '', (val) => patch({ browserCap: val ? Number(val) : null })),
        t('How many browsers a new conversation of this group may run at once (each conversation can change its own; one already running keeps the limit it started with)'));
    }
    // Color + texture
    const colorRow = document.createElement('div'); colorRow.className = 'task-detail-section'; colorRow.dataset.moreRow = 'color';
    colorRow.innerHTML = `<div class="task-detail-label">${escHtml(t('Color'))}</div>`;
    const swatchRow = document.createElement('div'); swatchRow.className = 'task-detail-swatches';
    const autoSw = document.createElement('button');
    autoSw.className = 'task-detail-swatch auto' + (!task.color ? ' active' : '');
    autoSw.style.background = (sidebar.getTaskColor && sidebar.getTaskColor({ ...task, color: null })) || autoTaskColor(task.id);
    autoSw.title = t('Auto (distinct per group)'); autoSw.textContent = 'A';
    autoSw.onclick = () => patch({ color: null });
    swatchRow.appendChild(autoSw);
    for (const c of SWATCHES) {
      const sw = document.createElement('button');
      sw.className = 'task-detail-swatch' + (task.color === c ? ' active' : '');
      sw.style.background = c;
      sw.onclick = () => patch({ color: task.color === c ? null : c });
      swatchRow.appendChild(sw);
    }
    const customWrap = document.createElement('label');
    const isCustom = !!task.color && task.color !== 'none' && !SWATCHES.includes(task.color);
    customWrap.className = 'task-detail-swatch custom' + (isCustom ? ' active' : '');
    customWrap.title = t('Custom color…');
    customWrap.style.background = isCustom ? task.color : 'transparent';
    const colorInput = document.createElement('input'); colorInput.type = 'color';
    colorInput.value = isCustom && /^#[0-9a-fA-F]{6}$/.test(task.color) ? task.color : '#61afef';
    colorInput.onchange = () => patch({ color: colorInput.value });
    customWrap.appendChild(colorInput);
    swatchRow.appendChild(customWrap);
    const noColor = document.createElement('button');
    noColor.className = 'task-detail-swatch none' + (task.color === 'none' ? ' active' : '');
    noColor.title = t('No color');
    noColor.onclick = () => patch({ color: 'none' });
    swatchRow.appendChild(noColor);
    colorRow.appendChild(swatchRow);
    // Texture (2.231.0): the chips preview the actual styles on the group's current color
    const texRow = document.createElement('div'); texRow.className = 'task-detail-swatches task-detail-textures';
    const curColor = (sidebar.getTaskColor && sidebar.getTaskColor(task)) || 'var(--text-secondary)';
    for (const tx of [{ v: null, label: t('Auto') }, { v: 'solid', label: t('Solid') }, { v: 'dash', label: t('Dashed') }, { v: 'dot', label: t('Dotted') }, { v: 'diag', label: t('Diagonal') }]) {
      const chip = document.createElement('button');
      chip.className = 'task-detail-texture' + ((task.pattern || null) === tx.v ? ' active' : '');
      chip.title = tx.label;
      const bar = document.createElement('span'); bar.className = 'task-detail-texture-bar';
      if (tx.v && tx.v !== 'solid') bar.dataset.pattern = tx.v;
      bar.style.setProperty('--g-color', curColor);
      if (tx.v === null) chip.appendChild(document.createTextNode('A')); else chip.appendChild(bar);
      chip.onclick = () => patch({ pattern: tx.v });
      texRow.appendChild(chip);
    }
    colorRow.appendChild(texRow);
    inner.appendChild(colorRow);
    // Export / Import (P4): a task ⇄ a committable markdown file — the path takes effect only when its folder is there
    // THE ROW IS MADE ONCE (row B-b4ff): drawn anew at each word of the group, a typed path went back to the suggested one as the box was left, and Export
    // wrote there. Another suggestion (the group's own folder moved) makes it anew only while nobody typed in it
    const suggested = task.contextDir ? `${task.contextDir}/${task.id}.md` : '';
    if (!exportRow || (exportRow.suggested !== suggested && exportRow.input.value === exportRow.suggested)) { exportRow?.pf.destroy(); exportRow = makeExportRow(suggested); }
    else exportRow.pf.refresh();   // what its machine said before is old by now: the next press asks again, as a field made anew would
    inner.appendChild(exportRow.el);
    // Danger
    const del = document.createElement('button');
    del.className = 'task-detail-btn task-detail-delete';
    del.textContent = t('Delete Task Group');
    del.onclick = () => sidebar._askTaskDelete(task);
    inner.appendChild(del);
    host.appendChild(fold);
  };

  // ── 成员 ──
  const renderMembers = () => {
    if (held || closed) return;   // held: drawn at the lift (render); closed: a box left as its window goes draws nothing
    body.innerHTML = '';
    const host = document.createElement('div'); host.className = 'task-detail-members';
    body.appendChild(host);
    const all = sidebar._allSessions || [];
    const members = sidebar._membersOf(task, all);   // row B-34bd: by the row, never by its key — a fork shows its source's until its first message
    const starred = (s) => !!(s && sidebar.isStarred && sidebar.isStarred(s)), byFolder = (k) => members.get(k).via === 'folder';
    const keys = [...members.keys()].sort((a, b) => Number(starred(members.get(b).s)) - Number(starred(members.get(a).s)) || Number(byFolder(a)) - Number(byFolder(b)));
    const head = document.createElement('div'); head.className = 'task-detail-label';
    head.innerHTML = `${escHtml(t('Members'))}<span class="task-detail-hint">${escHtml(t('{n} conversations · ★ = a standing conversation (it sorts first in the sidebar)', { n: keys.length }))}</span>`;
    host.appendChild(head);
    // B-06de cure (the read's S6): the rule change's loss is said where the members are listed too — one line, the door to the table
    const lostN = sidebar._lostKeys ? sidebar._lostKeys(task, all).size : 0;   // distinct conversations (nested rows count one once)
    if (lostN) {
      const line = document.createElement('div'); line.className = 'task-detail-hint ctx-warn ctx-lost';
      line.append(t('{n} conversation(s) on another machine are in a folder this group names but not gathered — a folder row gathers its own machine\'s only.', { n: lostN }), ' ');
      const go = document.createElement('button'); go.type = 'button'; go.className = 'task-detail-link ctx-door'; go.textContent = t('Context table'); go.onclick = () => pressTab('settings');
      line.appendChild(go); host.appendChild(line);
    }
    const startRow = document.createElement('div'); startRow.className = 'task-detail-member-start';
    const start = document.createElement('button'); start.className = 'task-detail-btn task-detail-primary';
    const firstFolder = sidebar._folderPaths(task)[0] || '';
    start.textContent = t('+ Start a conversation here');
    start.onclick = () => sidebar._openGroupSession(task);   // B-06de cure: ONE door — its row's machine, a machine not paired any more refused by name
    const startHint = document.createElement('span'); startHint.className = 'task-detail-hint';
    startHint.textContent = firstFolder ? t('New Session with 「{name}」 selected, its folder = {path}', { name: task.title, path: /::\//.test(firstFolder) && sidebar._folderLabel ? sidebar._folderLabel(firstFolder) : tilde(firstFolder, home()) }) : t('New Session with 「{name}」 selected', { name: task.title });
    startRow.append(start, startHint);
    host.appendChild(startRow);
    const list = document.createElement('div'); list.className = 'task-detail-sessions';
    for (const key of keys) {
      const { s } = members.get(key), via = byFolder(key);
      const row = document.createElement('div');
      row.className = 'task-detail-session task-detail-member' + (via ? ' via-folder' : '');
      row.dataset.key = key;
      const name = nameOfConv(sidebar, s) || key;
      row.innerHTML = `<span class="task-detail-session-dot" data-status="${escHtml(s?.status || 'unknown')}"></span>`
        + `<span class="task-detail-session-name" title="${escHtml(key)}">${starred(s) ? '★ ' : ''}${escHtml(name)}</span>`
        + (s?.cwd ? `<span class="task-detail-member-cwd">${escHtml(tilde(s.cwd, home()))}</span>` : '')
        + (via ? `<span class="task-detail-hint">${escHtml(t('via folder'))}</span>` : '');
      const star = document.createElement('button');
      star.className = 'task-detail-btn task-detail-star' + (starred(s) ? ' active' : '');
      star.textContent = starred(s) ? t('★ Standing') : t('☆ Mark standing');
      star.disabled = !s;
      star.onclick = () => { if (s) { sidebar.toggleStar(s); renderMembers(); } };
      row.appendChild(star);
      const out = document.createElement('button');
      out.className = 'task-detail-btn task-detail-unbind';
      out.textContent = t('Remove from group');
      // row B-34bd: whoever is here by a folder is taken out as any other — the group keeps it in mind, and the folder goes on for the rest
      out.title = via ? t('It is here because of a folder of this group. Taken out, it stays out; the folder still gathers the others') : t('Remove from task');
      out.onclick = () => sidebar._taskUnbind(taskId, s || key);   // the row where there is one: a press names its live session
      row.appendChild(out);
      list.appendChild(row);
    }
    // row B-16eb: …and who was started here and is not in it (sidebar-tasks _startLineOf): its own line and the one press, under the members and never counted with them
    for (const s of sidebar._startedOlder ? sidebar._startedOlder(task, all) : []) {
      const says = sidebar._startLineOf(task, s), row = document.createElement('div');
      row.className = 'task-detail-session task-detail-member not-added'; row.dataset.key = sidebar._memberKey(s);
      row.innerHTML = `<span class="task-detail-session-dot" data-status="${escHtml(s.status || 'unknown')}"></span>`
        + `<span class="task-detail-session-name">${escHtml(nameOfConv(sidebar, s) || row.dataset.key)}</span><span class="task-detail-hint">${escHtml(says.text)}</span>`;
      const add = document.createElement('button');
      add.type = 'button'; add.className = 'task-detail-btn'; add.textContent = says.add;
      add.onclick = () => sidebar._taskBind(taskId, s);
      row.appendChild(add);
      list.appendChild(row);
    }
    if (!keys.length && !list.children.length) list.innerHTML = `<div class="empty-hint">${escHtml(t('Tag sessions from their card (Tasks row) or drag a card onto this task in the sidebar'))}</div>`;
    host.appendChild(list);
  };

  const paintFooter = () => {
    footer.innerHTML = `<span class="task-detail-saved">✓ ${escHtml(t('Changes save as you make them (a path row takes effect when you leave the box, or on Enter)'))}</span>`;
    const arch = document.createElement('button');
    arch.className = 'task-detail-btn';
    arch.textContent = task.archived ? t('Unarchive') : t('Archive');
    arch.title = task.archived ? t('Restore this group') : t('Archive this group (hide it; it stops auto-including new sessions)');
    arch.onclick = () => patch({ archived: !task.archived });
    footer.appendChild(arch);
  };

  const sayHeld = () => { body.innerHTML = `<div class="empty-hint">${escHtml(held === 'held' ? t("Task Groups cannot be read right now — this window stays and fills in when they read again") : t('Loading task…'))}</div>`; };
  const mountTab = () => {
    if (!task || held) { if (task) paintTabs(); if (viewer) { viewer.destroy(); viewer = null; sayHeld(); } return; }   // the groups cannot be read: the window keeps saying so; the tab pressed is marked, and opens at the lift (render)
    viewer?.destroy(); viewer = null;
    destroyFields();
    paintTabs();
    body.innerHTML = '';
    body.classList.toggle('task-detail-body-log', state.tab === 'backlog' || state.tab === 'activity');
    if (state.tab === 'settings') renderSettings();
    else if (state.tab === 'members') renderMembers();
    else {
      const host = document.createElement('div');
      body.appendChild(host);
      viewer = mountTaskLog(app, taskId, host, { tab: state.tab, embedded: true });
    }
  };

  // a tasks-updated broadcast: the tabs' counts, the footer and the open tab (a viewer repaints itself)
  const render = () => {
    const now = sidebar._taskById(taskId);
    if (!now) {
      // Layout restore can replay this window before the initial /api/tasks
      // fetch lands — show a placeholder and let tasks-updated re-render.
      const v = windowVerdict(now, { loaded: sidebar._tasksLoaded, unread: sidebar._tasksUnread });   // THE STORE HELD UNREAD: a held mirror keeps the window (never closed as «deleted elsewhere»)
      if (v !== 'gone') { held = v; if (viewer) viewer.render(); else sayHeld(); return; }   // the Backlog and Activity tabs say it themselves, and keep what is typed in them for the lift
      app.wm.closeWindow(winInfo.id); // deleted elsewhere
      return;
    }
    const lifted = held; task = now; held = false;
    app.wm.setTitle(winInfo.id, task.title);
    paintTabs();
    paintFooter();
    if (!body.children.length || body.querySelector(':scope > .empty-hint:only-child')) { mountTab(); return; }   // (this window's own hint: an empty log's «No matching entries» drew the tab anew at any word, half a note in it)
    if (lifted) viewer?.render();
    if (state.tab === 'settings') renderSettings();
    else if (state.tab === 'members') renderMembers();
  };
  // a box being typed in held a repaint back — it comes the moment that box is left (after the click that left it)
  root.addEventListener('focusout', (e) => { if (settingsDirty) afterPointerUp(() => { if (settingsDirty && state.tab === 'settings') renderSettings(e.relatedTarget); }); });

  if (task) { paintTabs(); paintFooter(); mountTab(); } else render();

  // lane task-group-fanout: this group's own change, or another group's title / membership / table (a reference row, the
  // members) — never another group's Activity line
  const onTasksMsg = (msg) => { if (msg.type === 'tasks-updated' && (touches(msg, taskId) || metaChanged(msg))) render(); };
  app.ws.onGlobal(onTasksMsg);
  // row B-34bd: WHO IS IN IT CAN CHANGE WITH THE SESSION LIST ALONE (one started here, a fork: no id a list could hold yet) — asked again 300 ms after a list
  // came (one question a burst), and only the count and the members' own tab are drawn, only when they moved
  const membersSig = () => (task ? JSON.stringify([[...sidebar._membersOf(task, sidebar._allSessions || [])].map(([k, m]) => [k, m.via, !!m.s]), (sidebar._startedOlder ? sidebar._startedOlder(task, sidebar._allSessions) : []).map((s) => sidebar._memberKey(s))]) : '');
  let sigWas = membersSig(), listTimer = null;
  const onListMsg = (msg) => {
    if (msg.type !== 'active-sessions' || listTimer) return;
    listTimer = setTimeout(() => { listTimer = null; const sig = membersSig(); if (closed || !task || sig === sigWas) return; sigWas = sig; paintTabs(); if (state.tab === 'members') renderMembers(); }, 300);
  };
  app.ws.onGlobal(onListMsg);
  // tasks.autoStyleOrder is render-time-read (Auto swatch + texture chip
  // previews show the group's CURRENT auto style) — re-render on change
  // (2.112.4 rule), unsubscribe on close.
  const onOrderChange = () => { try { render(); } catch {} };
  app.settings?.on?.('tasks.autoStyleOrder', onOrderChange);
  const prevClose = winInfo.onClose;
  winInfo.onClose = () => { closed = true; app.ws.offGlobal(onTasksMsg); app.ws.offGlobal(onListMsg); clearTimeout(listTimer); app.settings?.off?.('tasks.autoStyleOrder', onOrderChange); viewer?.destroy(); destroyFields(); exportRow?.pf.destroy(); ro?.disconnect(); clearTimeout(previewTimer); prevClose?.(); };

  return winInfo;
}

// ── WINDOW-TYPE REGISTRATION (Plugin Ph1) ── the 'task' kind is shared with
// task-log.js (openTaskLog) and session-props.js (openSessionProps), which
// register their actions onto it via registerOpenAction.
registerWindowType({
  type: 'task', label: 'Task Group',
  icon: svgIcon16('<rect x="2" y="2" width="12" height="12" rx="1.5"/><path d="M5 6h6M5 9h6M5 12h3"/>'),
  action: 'openTaskDetail', replay: (app, spec, { syncId } = {}) => app.openTaskDetail(spec.taskId, { syncId, tab: spec.tab, full: spec.full }),
});
