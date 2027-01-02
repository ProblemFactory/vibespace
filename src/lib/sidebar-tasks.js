import { escHtml, createPopover, showContextMenu, showInputDialog, showConfirmDialog, showToast, taskGroupColor, seqTaskColor, stripCwdHostLabel, fetchJson, sayNotOnDisk, grantHalfWords, heldWordsOf } from './utils.js';
import { UI_ICONS } from './icons.js';
import { muteBell, muteWords } from './mute-marks.js'; // 主开发 r19459: a muted Task Group's struck bell
import { track } from './telemetry-client.js';
import { t as tr, tc } from './i18n.js';
import { overWords, refusedLong, cutWords } from './too-long.js'; // r19123: words past their bound are said, never cut in silence
import { valueWord } from './value-words.js'; // lane ui-language: the board's state / urgency words live in the ONE door
import { keptPicks, picksOf } from './state-filter.js'; // row B-5418: what the flat list is narrowed to
import { remarkOf } from './conv-now.js'; // row B-5418: what is said of it beside its state
import { deleteAsker, deleteRefusedText } from './task-delete-words.js'; // row B-96a4: what a delete says
import { openMachinesTab } from './agent-update-door.js'; // B-06de: the machines, in Remote
import { folderOf, insideFolder, membershipCwds, memberFolders, folderOnHost, onOtherMachine, isRootRow, leftOutOf, askedAs, liveIdOf, isMemberOf, startAnswer } from '../task-membership.js'; // PURE (lane open-task-binds): THE folder rule, the server's groupsForSession asks the same one
import { applyTasksDelta, applyStatusDelta, frameStep, fetchVerdict, metaChanged, clears, listVerdict } from '../task-delta.js'; // PURE (lane task-group-fanout): a broadcast is a DELTA in the hub's order
import { asListed, blocksOf, isMaking, isTeam } from './team-model.js'; // PURE (row B-5418): where a team stands in the list
import { knowsNo, teamNo } from './team-words.js';
import { tickBack } from './person-input.js'; // row B-5418: a tick that the hub refused goes back
import { pressResumeGroup } from './resume-pacer.js'; // lane resume-all-paced (L1): the group's button paces its resumes
import { nameOfConv } from '../session-name.js';   // what a conversation is called, in every place

/**
 * Sidebar tasks mixin — the task system's client (docs/design-task-system.md).
 *
 * Tasks ⊃ Groups: the old Groups tab grew into the task board. kind:'group'
 * tasks render exactly like the old groups; kind:'task' adds status /
 * objective / attention. Data lives in data/tasks.json on the server
 * (AUTHORITATIVE — never derived from agent output); this mixin holds a
 * client mirror (`_tasks`), synced via `tasks-updated` WS broadcasts (DELTAS since lane task-group-fanout — `_onTasksDelta`), and
 * writes through /api/tasks (granular bind/unbind so concurrent clients
 * can't clobber each other).
 */

// Task Groups (岗位) have NO status — a persistent role, only `archived`.
// (Removed TASK_STATUS_META; task STATUS lives on the session — SESSION_STATE_META.)

const ICON_DETAIL = '<svg style="width:10px;height:10px" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="12" height="12" rx="1.5"/><path d="M5 6h6M5 9h6M5 12h3"/></svg>';

// Session-level status indicators — set by the AGENT itself (vibespace-status
// CLI in its env) or by the user (card popover). User overrides of agent-set
// values are relayed to the agent on the next message (server-side).
/** WHAT A GROUP'S HEAD SAYS beside its name, in words, on the one line that it always had: who waits for the person (else who says that it is stuck), and how many of how many work. All of it stands at the pointer. Signs with a bare number were guessed at */
const groupSays = (task, team, n) => [task.archived ? tr('archived') : team ? tr('Team') : '', tr('{n} sessions', { n })].filter(Boolean).join(' · ');
const attnWords = (a, { all = false } = {}) => { const l = [a.waiting ? tr('{n} wait for you', { n: a.waiting }) : '', a.blocked ? tc('team', '{n} stuck', { n: a.blocked }) : ''].filter(Boolean); return (all ? l.join(' · ') : l[0]) || (a.declared ? (all && a.declared.reason) || tr('needs attention') : ''); };
const _si = (d) => `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
export const SESSION_STATE_META = {
  working: { label: valueWord('session-state', 'working', tr), color: 'var(--green)', icon: _si('<path d="M1.5 8h3l1.5-4 2 8 1.5-4h3.5"/>') },
  'needs-input': { label: valueWord('session-state', 'needs-input', tr), color: 'var(--yellow, #e5c07b)', icon: _si('<path d="M6 6a2 2 0 113 1.7c-.6.5-1 .9-1 1.8"/><circle cx="8" cy="12" r=".7" fill="currentColor" stroke="none"/>') },
  blocked: { label: valueWord('session-state', 'blocked', tr), color: 'var(--red, #e55)', icon: _si('<circle cx="8" cy="8" r="6"/><path d="M4 4l8 8"/>') },
  review: { label: valueWord('session-state', 'review', tr), color: 'var(--blue, #61afef)', icon: _si('<path d="M1.5 8s2.5-4 6.5-4 6.5 4 6.5 4-2.5 4-6.5 4-6.5-4-6.5-4z"/><circle cx="8" cy="8" r="1.7"/>') },
  'asks-lead': { label: tr('asks its lead'), color: 'var(--text-secondary)', icon: _si('<path d="M6 6a2 2 0 113 1.7c-.6.5-1 .9-1 1.8"/><circle cx="8" cy="12" r=".7" fill="currentColor" stroke="none"/>') },   // row B-5418: a member's question that lies with whoever leads, none of the person's
  done: { label: valueWord('session-state', 'done', tr), color: 'var(--text-dim)', icon: _si('<path d="M2.5 8.5l3.5 3.5 7.5-9"/>') },
};
export const SESSION_URGENCY_META = {
  low: { label: valueWord('urgency', 'low', tr), mark: '', color: 'var(--text-dim)' },
  normal: { label: valueWord('urgency', 'normal', tr), mark: '', color: 'var(--blue, #61afef)' },
  high: { label: valueWord('urgency', 'high', tr), mark: '!', color: 'var(--yellow, #e5c07b)' },
  urgent: { label: valueWord('urgency', 'urgent', tr), mark: '!!', color: 'var(--red, #e55)' },
};

// row B-16eb: why nothing can tell whether a conversation began in its window, and what ends that (conversation-ops settleBegun's kinds)
const START_CANNOT = {
  'agent-older': () => tr("That machine's agent is older; for windows opened after its update this is known."),
  'not-its-terminal': () => tr("The connection to that machine was lost, or its agent was restarted or updated, before VibeSpace had read when this terminal was started."),
  'no-agent': () => tr('That machine is reached without a VibeSpace agent; with one this is known.'),
  'no-birth': () => tr('The disk that keeps this conversation does not say when a file was made.'),
  'other-config': () => tr('VibeSpace was started with another Claude folder than the one in your home folder.'),
  'no-time': () => tr("This conversation's id does not say when it began."),
};

export function installSidebarTasks(SidebarClass) {
  const proto = SidebarClass.prototype;

  // ── State + sync ──

  proto._initTasks = function() {
    this._tasks = [];
    this._tasksLoaded = false; // gates "task not found" decisions during startup
    // Tasks-tab view: 'groups' = Task Groups (岗位) with member sessions;
    // 'tasks' = a FLAT list of every session (活儿) — tagged sorted on top by
    // status+urgency, untagged sunk to the bottom. The default comes from the
    // SETTING sidebar.defaultBoardView (applied one-shot after async load in
    // sidebar.js); in-session toggling is transient (no localStorage — the
    // setting IS the persistence, synced across clients).
    const ls = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
    this._boardView = this.app.settings?.get('sidebar.defaultBoardView') || 'groups';
    this._taskViewSortMode = ls('vibespace.taskViewSort', 'urgency'); // urgency|status|recent|name
    this._taskViewStatusFilter = keptPicks();
    this._sessionStatuses = {}; // sessionKey → {state, urgency, reason, setBy, at}
    this._fetchTasks();
    this._fetchStatuses();
    this.app.ws.onGlobal((msg) => {
      if (msg.type === 'tasks-updated' && !msg.local) this._onTasksDelta(msg);
      else if (msg.type === 'session-status-updated' && msg.statuses) this._onStatusDelta(msg);
    });
  };

  // ── THE TWO BROADCAST MIRRORS (lane task-group-fanout, 2026-10-24) ──
  // Measured on the owner's instance: every Activity line sent EVERY Task Group whole (1.57 MB to every client, 267 a
  // day) and every `vibespace-status` all 500 status records (106 KB). A frame is now a DELTA (src/task-delta.js) with
  // its place in the hub's order ({epoch, base, seq}); the mirror takes it only when it follows exactly — not loaded yet
  // ⇒ held until the fetch lands; already in ⇒ dropped; a gap, another boot, a frame too big ⇒ fetched again (and held
  // meanwhile) — never a stale mirror (the StateSync reconnect law).
  const HELD_MAX = 50;
  const hold = (list, msg) => { list.push(msg); if (list.length > HELD_MAX) list.shift(); };

  proto._onTasksDelta = function(msg, { replayed = false } = {}) {
    // THE STORE HELD UNREAD: a frame after the hold (the lift's notify) asks the list again — and a frame landing while a
    // fetch is in flight asks once more after it (that fetch may have been answered before the lift: held for ever else)
    if (this._tasksUnread) { if (this._tasksFetching) this._tasksAskAgain = true; else this._fetchTasks(); return; }
    this._tasksHeld = this._tasksHeld || [];
    const step = frameStep(this._tasksMark, msg, { replayed });
    // an unordered frame (a suite's synthetic one) / a REPLAYED frame that still does not follow: a fetch covers it, the
    // frame is never held (held and replayed it would ask again for ever); a frame held while no fetch is on its way (the
    // last one failed) asks again — a mirror never waits for a reconnect
    if (step === 'refresh' || step === 'cover') { if (!this._tasksFetching) this._fetchTasks(); return; }
    if (step === 'hold') { hold(this._tasksHeld, msg); if (!this._tasksFetching) this._fetchTasks(); return; }
    if (step === 'drop') return;
    const r = step === 'apply' ? applyTasksDelta(this._tasks, msg) : null;
    if (!r && replayed) { if (!this._tasksFetching) this._fetchTasks(); return; }
    if (!r) { this._tasksMark = null; hold(this._tasksHeld, msg); this._fetchTasks(); return; }
    // THE BROADCAST IS NEWER THAN ANY FETCH IN FLIGHT (R4 verify r1,
    // 2026-09-27, the e2e ⑮ flake): every write of the mirror bumps a
    // generation; a fetch issued before it must not overwrite it.
    this._tasksGen = (this._tasksGen || 0) + 1;
    this._tasks = r.tasks;
    this._tasksMark = { loaded: true, epoch: msg.epoch, seq: msg.seq };
    this._tasksLoaded = true;
    this._afterTasksChange(msg);
  };
  /** after the mirror moved: the board repaints only when something it draws moved (an Activity line, a Backlog item, a
   *  clock leave it as it is) — and any list, whatever tab, when an Activity line was CLEARED or the list was fetched anew: what stands
   *  drawn holds the group as it was, the cleared words in it, and since 主开发 r19458 no word of an agent draws it again; the windows reading the mirror heard the frame itself — a FETCHED list is announced to them
   *  as a local `tasks-updated` ({local, refetch}: every window re-reads) */
  proto._afterTasksChange = function(msg) {
    if (clears(msg)) this._render(); else if (this._activeTab === 'tasks' && metaChanged(msg)) this._drawRun();   // (a run of changes is drawn together: sidebar-status.js)
    this._lastAttnSig = null; // declared attention may have changed
    this.refreshTaskAttention();
    this.app.onTasksUpdated?.(this._tasks);
    { const sig = JSON.stringify((this._tasks || []).filter((x) => x && x.led && x.led.asks).map((x) => x.led.asks)); if (sig !== (this._asksSig || '[]')) { this._asksSig = sig; for (const fn of this._listHears || []) { try { fn(); } catch { } } } }   // row B-5418: with whom a member's request lies, or that its lead answered one: a card that stands says it anew (./lead-asks.js)
    const muted = (this._tasks || []).some((t) => t && t.muted); if ((muted || this._hadMuted) && metaChanged(msg)) this.app.updateTaskbar?.(); this._hadMuted = muted;   // 主开发 r19459: a group muted here or on another screen, or who is in it: its windows' signs
    if (msg && msg.local) for (const h of [...(this.app.ws?.globalHandlers || [])]) { try { h(msg); } catch { } }
  };

  proto._onStatusDelta = function(msg, { replayed = false } = {}) {
    // a frame without its place in the order (a suite's synthetic frame) is a whole map, as before
    if (typeof msg.seq !== 'number') { this._statusGen = (this._statusGen || 0) + 1; this._takeStatuses(msg.statuses, msg, null); return; }
    this._statusHeld = this._statusHeld || [];
    const v = frameStep(this._statusMark, msg, { replayed });
    if (v === 'hold') { hold(this._statusHeld, msg); if (!this._statusFetching) this._fetchStatuses(); return; }
    if (v === 'drop') return;
    if (v === 'cover') { if (!this._statusFetching) this._fetchStatuses(); return; }   // a replayed frame: covered by a fetch, never held again
    if (v !== 'apply') { this._statusMark = null; hold(this._statusHeld, msg); this._fetchStatuses(); return; }
    this._statusGen = (this._statusGen || 0) + 1; // a status fetch issued before this frame never replaces it (_fetchStatuses)
    this._statusMark = { loaded: true, epoch: msg.epoch, seq: msg.seq };
    this._takeStatuses(applyStatusDelta(this._sessionStatuses, msg), msg, msg);
  };
  /** the status mirror takes a map. Change-guard (audit round-2): every agent's vibespace-status call broadcasts to every
   *  client — a frame that changes nothing must not trigger a full sidebar rebuild (folder grouping over ~5k sessions)…
   *  EXCEPT a history clear (lane-redact verify r5, reproduced in chrome): a cleared entry that is not the current status
   *  leaves the records identical, and the expanded card's history (fetched at render) kept the words — the broadcast
   *  names what it cleared (`cleared`, ids only) and that is a change. `delta` = the frame's own keys (the guard reads
   *  only those), null = a whole map (the guard compares each record of both). WHOSE words moved is written where they stand
   *  (sidebar-status.js _statusWords, 主开发 r19458): the list is not drawn anew for a word. What was cleared is: whole and at once. */
  proto._takeStatuses = function(next, msg, delta) {
    const prev = this._sessionStatuses || {};
    const cleared = Array.isArray(msg && msg.cleared) ? msg.cleared.map((c) => c && c.key).filter(Boolean) : [];   // a history clear IS a change (verify r5)
    const asked = delta ? [...(delta.removed || []), ...Object.keys(delta.statuses || {})] : [...new Set([...Object.keys(prev), ...Object.keys(next || {})])];
    const moved = asked.filter((k) => JSON.stringify(prev[k]) !== JSON.stringify((next || {})[k]));
    this._sessionStatuses = next;
    if (cleared.length) { this._render(); this.refreshTaskAttention(); }
    else if (moved.length) this._statusWords(moved);
  };

  // ── Session status (state/urgency chips on cards) ──

  /** THE STATUS MIRROR'S FETCH — the page load and the ws-reconnect resync (app.js) share it. A FETCH NEVER OVERWRITES A
   *  NEWER BROADCAST (the `_tasksGen` rule of `_fetchTasks`, lane-redact verify r6 — reproduced in chrome): a snapshot the
   *  server answered BEFORE a "Clear content…" of the current status, parsed AFTER the clear's `session-status-updated`,
   *  put the cleared reason back on the session's card (its chip, its tooltip) — and the change guard then dropped every
   *  later frame equal to the cleared map, so it stayed until some other status changed. The generation taken before
   *  the request says whether a broadcast landed meanwhile; if so the answer is dropped (the broadcast is newer). */
  proto._fetchStatuses = function() {
    this._statusFetching = true;   // lane task-group-fanout: a frame held meanwhile does not ask again
    const gen = this._statusGen || 0;
    return fetch('/api/session-status').then(r => r.ok ? r.json() : null).then(d => {
      // lane task-group-fanout: the answer says where it sits in the hub's order ({epoch, seq}) — dropped only when a
      // broadcast NEWER than it landed meanwhile; the frames held while it was in flight are replayed after it
      if (!d?.statuses || ((this._statusGen || 0) !== gen && fetchVerdict(this._statusMark, d) === 'drop')) return;
      // r3005: session-status.json held (it could not be read) — the board is empty because it is UNREAD: said once a hold
      if (d.code === 'status_unread') { if (!this._statusHeldSaid) { this._statusHeldSaid = true; showToast(tr('VibeSpace cannot read the conversations’ statuses right now, so none is shown. Nothing is lost: they come back when they read (it tries again every few minutes); status changes wait until then.'), { type: 'error', duration: 9000 }); } } else this._statusHeldSaid = false;
      this._statusGen = (this._statusGen || 0) + 1;
      this._sessionStatuses = d.statuses;
      this._statusMark = { loaded: true, epoch: Number(d.epoch) || 0, seq: Number(d.seq) || 0 };
      this._render();
      this._lastAttnSig = null; // declared attention may have changed while we were away
      this.refreshTaskAttention();
      this._statusFetching = false;
      for (const m of (this._statusHeld || []).splice(0)) this._onStatusDelta(m, { replayed: true });
    }).catch(() => { }).finally(() => { this._statusFetching = false; });
  };

  /** row B-34bd: the key a conversation's status is kept by — none for a fork that still shows its source's: what it says of itself before its first
   *  message the hub files under the source's key (agent-routes/status.js), and there it stays the source's; what a person sets on its row is under `webui:<id>` */
  proto._statusKeyOf = function(s) { return s && s.early && s.early.fork && liveIdOf(s) ? null : this._getSessionStateKey(s); };
  proto._sessionStatusKeyFor = function(sessionOrKey) {
    // Write to the key an EXISTING record lives under — the agent keys its
    // record webui:<serverId> until the backend id exists, and a user
    // override must land on THAT record (a second record under the state key
    // would silently skip override detection).
    const sts = this._sessionStatuses || {};
    const key = this._statusKeyOf(sessionOrKey);
    if (key && sts[key]) return key;
    const webuiId = sessionOrKey && typeof sessionOrKey === 'object' ? (sessionOrKey.webuiId || sessionOrKey.id) : null;
    if (webuiId && sts['webui:' + webuiId]) return 'webui:' + webuiId;
    return key || (webuiId ? 'webui:' + webuiId : null);
  };

  proto.getSessionStatus = function(sessionOrKey) {
    const sts = this._sessionStatuses || {};
    const key = this._statusKeyOf(sessionOrKey);
    if (key && sts[key]) return asListed(sts[key]);
    const webuiId = sessionOrKey && typeof sessionOrKey === 'object' ? (sessionOrKey.webuiId || sessionOrKey.id) : null;
    return (webuiId && asListed(sts['webui:' + webuiId])) || null;
  };

  proto.setSessionStatusUser = async function(sessionOrKey, fields) {
    const sessionKey = this._sessionStatusKeyFor(sessionOrKey);
    if (!sessionKey) return;
    try {
      const res = await fetch('/api/session-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionKey, ...fields }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        showToast(heldWordsOf(d) || d.error || tr('Failed to set status'), { type: 'error' });
      }
    } catch { showToast(tr('Failed to set status — server unreachable'), { type: 'error' }); }
  };

  proto._showSessionStatusPopover = function(anchor, sessionRef) {
    const pop = createPopover(anchor, 'groups-popover session-status-pop');
    const cur = this.getSessionStatus(sessionRef) || {};
    const mkSel = (label, options, value) => {
      const row = document.createElement('label');
      row.className = 'session-status-pop-row';
      row.appendChild(document.createTextNode(label));
      const sel = document.createElement('select');
      const none = document.createElement('option');
      none.value = ''; none.textContent = '—';
      sel.appendChild(none);
      for (const [v, meta] of Object.entries(options)) {
        const o = document.createElement('option');
        o.value = v; o.textContent = meta.label; o.selected = value === v;
        sel.appendChild(o);
      }
      row.appendChild(sel);
      pop.appendChild(row);
      return sel;
    };
    const stateSel = mkSel(tr('State'), SESSION_STATE_META, cur.state);
    const urgSel = mkSel(tr('Urgency'), SESSION_URGENCY_META, cur.urgency);
    const reasonRow = document.createElement('label');
    reasonRow.className = 'session-status-pop-row';
    reasonRow.appendChild(document.createTextNode(tr('Reason')));
    const reasonInp = document.createElement('input');
    // a cleared reason ("Clear content…") is not offered back for editing
    const prefill = cur.clearedAt ? '' : (cur.reason || '');
    reasonInp.type = 'text'; reasonInp.value = prefill; reasonInp.placeholder = tr('optional');
    reasonRow.appendChild(reasonInp);
    pop.appendChild(reasonRow);
    if (cur.setBy === 'agent') {
      const hint = document.createElement('div');
      hint.className = 'session-status-pop-hint';
      hint.textContent = tr('Set by the agent — if you change it, the agent is told on your next message.');
      pop.appendChild(hint);
    }
    const btnRow = document.createElement('div');
    btnRow.className = 'session-status-pop-btns';
    const apply = document.createElement('button');
    apply.className = 'task-detail-btn'; apply.textContent = tr('Apply');
    apply.onclick = (e) => {
      e.stopPropagation();
      // A PREFILL IS NOT THE OWNER'S WORDS (lane-redact verify r6 — the r5 held LOW, re-judged): a popover opened BEFORE a
      // "Clear content…" of this reason (another device, the agent) still holds it, and Apply — pressed to change the state
      // only — re-filed it as the owner's own status. An UNTOUCHED box follows the LIVE record at the press (a cleared
      // reason is dropped, an agent's newer one is not overwritten by the older); what the owner typed is theirs.
      const live = this.getSessionStatus(sessionRef) || {};
      const reason = reasonInp.value === prefill ? (live.clearedAt ? '' : (live.reason || '')) : reasonInp.value;
      this.setSessionStatusUser(sessionRef, { state: stateSel.value || null, urgency: urgSel.value || null, reason });
      pop._closeCtl?.abort(); pop.remove(); // its outside-press listeners go WITH it (they would keep the box — the words — until the next press)
    };
    const clearB = document.createElement('button');
    clearB.className = 'task-detail-btn'; clearB.textContent = tr('Clear');
    clearB.onclick = (e) => { e.stopPropagation(); this.setSessionStatusUser(sessionRef, { clear: true }); pop._closeCtl?.abort(); pop.remove(); };
    btnRow.append(apply, clearB);
    pop.appendChild(btnRow);
  };

  proto._fetchTasks = async function() {
    // A failed boot fetch used to be swallowed AND leave _tasksLoaded false
    // forever: the Tasks board then rendered as "no groups" (indistinguishable
    // from an empty store) with no retry — the group board silently vanished
    // for the tab's lifetime if the page loaded during a restart window
    // (2.272.1 campaign). Now: surface once, keep the last good list, and let
    // the reconnect refetch (app.js) recover.
    // A FETCH NEVER OVERWRITES A NEWER BROADCAST (R4 verify r1, 2026-09-27 —
    // the channels e2e ⑮ flake, 3–4 of 30 page loads under a 12× CPU
    // throttle): two GETs are in flight at page load (the boot fetch here
    // and the ws-connect refetch in app.js), both answered BEFORE a group is
    // created; when the second one's body parses AFTER the `tasks-updated`
    // broadcast that carried the new group, the stale snapshot replaced the
    // fresh list and every roster built from the mirror (Grant access…,
    // Reach & policy) was empty. The generation taken before the request
    // says whether a broadcast landed meanwhile; if so the answer is only
    // an "I loaded" signal.
    this._tasksFetching = true;   // lane task-group-fanout: a frame held meanwhile does not ask again
    const gen = this._tasksGen || 0;
    try {
      const res = await fetch('/api/tasks');
      if (!res.ok) throw new Error(`${res.status} ${res.statusText || 'request failed'}`);
      const data = await res.json();
      if (data?.error) throw new Error(String(data.error));
      if (this._teamsOpen !== (data.teamsOpen === true)) { this._teamsOpen = data.teamsOpen === true; this.app?._nsPaintTeam?.(); }   // row B-5418: may a person make a team here (src/team-record.js); not said = no. A form that was opened before this answer has its switch from now on
      // lane task-group-fanout: …in the hub's order — the answer says where it sits ({epoch, seq}); it is dropped only when
      // a broadcast NEWER than it is already in the mirror, and the frames held while it was in flight are replayed after it
      if ((this._tasksGen || 0) !== gen && fetchVerdict(this._tasksMark, data) === 'drop') { this._tasksLoaded = true; this._tasksLoadErr = null; return; }
      // THE STORE HELD UNREAD (lane bl-windows — 主开发 00:41Z MUST 3; AFTER the order guard above: nothing writes the mirror before it): the hub could not read task-groups.json — its empty list is NOT «no
      // Task Groups»: the mirror stays HELD (never loaded-and-empty), so no Task Group / Task log window closes itself as «deleted
      // elsewhere», no open refuses as «not found», no layout is pruned; the board says the hold; the lift's broadcast fetches again
      if (listVerdict(data) === 'held') { this._tasksUnread = data.unread; this._tasks = []; this._tasksMark = null; if ((this._tasksHeld || []).splice(0).length) this._tasksAskAgain = true; this._tasksLoaded = false; this._tasksLoadErr = null; this._afterTasksChange({ type: 'tasks-updated', local: true, refetch: true }); return; }
      this._tasksUnread = null;
      this._tasksGen = (this._tasksGen || 0) + 1;
      this._tasks = Array.isArray(data.tasks) ? data.tasks : [];
      this._tasksMark = { loaded: true, epoch: Number(data.epoch) || 0, seq: Number(data.seq) || 0 };
      this._tasksLoaded = true;
      this._tasksLoadErr = null;
      this._afterTasksChange({ type: 'tasks-updated', local: true, refetch: true });
      this._tasksFetching = false;
      for (const m of (this._tasksHeld || []).splice(0)) this._onTasksDelta(m, { replayed: true });
    } catch (e) {
      this._tasksLoadErr = String(e?.message || e);
      if (!this._tasksLoadWarned) {
        this._tasksLoadWarned = true; // once per page — the reconnect retry is silent
        try { showToast(tr('Couldn’t load Task Groups — retrying on reconnect'), { type: 'error' }); } catch { }
      }
    } finally {
      this._tasksFetching = false;
      // a frame came while this fetch was out (the held branch of _onTasksDelta, or frames held across a held answer — the lift's,
      // maybe): ask once more, held or not (an answer that loaded may predate that frame)
      if (this._tasksAskAgain) { this._tasksAskAgain = false; this._fetchTasks(); }
    }
  };

  proto._taskById = function(id) { return (this._tasks || []).find(t => t.id === id) || null; };

  // Board order: attention first, then working tasks, then plain groups,
  // done last; newest first within a bucket.
  // row B-8ff7: a group's bucket is a walk over every conversation of the page, so it is reckoned ONCE for each group, never inside the comparison; and
  // the order is KEPT FOR ONE TURN of the page (one letter in the New Session form asks for it sixteen times), dropped with a microtask. Nobody reads an
  // old one: each ask compares what the kept order was reckoned from (the groups, the conversations, the statuses, the waiting windows); a group
  // written in place drops it (_upsertTaskLocal). Every caller gets a list of its own. The bucket reads `waiting` alone, so where no window waits no group
  // is walked at all (主开发 r17859)
  /** who needs the person, as the order of the groups is compared by it: reckoned once for the turn of the page, as the order is (a form asks many times for one letter) */
  proto._needsSig = function(rows, statuses) {
    const had = this._needsKept, blink = [...(this.app.getWaitingSessionKeys?.() || [])].join('\n'), open = this.app._inboxModel?.todos?.open || null; if (had && had.rows === rows && had.statuses === statuses && had.blink === blink && had.open === open) return had.sig;
    const mine = this._needsKept = { rows, statuses, blink, open, sig: this._needsNow ? [...this._needsNow().keys()].join('\n') : blink };
    queueMicrotask(() => { if (this._needsKept === mine) this._needsKept = null; }); return mine.sig;
  };
  proto._taskBoardOrder = function() {
    const tasks = (this._tasks || []).filter((t) => !isMaking(t)) /* (row B-5418: a team that waits for its lead is nobody's to see yet) */, rows = this._allSessions, statuses = this._sessionStatuses, waiting = this._needsSig(rows, statuses);   // (who needs the person, and not whose window blinks)
    let kept = this._boardKept;
    if (!kept || kept.tasks !== this._tasks || kept.rows !== rows || kept.statuses !== statuses || kept.waiting !== waiting) {
      const bucket = new Map(tasks.map((t) => [t, waiting && this._taskAttention(t).waiting ? 0 : t.archived ? 3 : 1]));
      const order = [...tasks].sort((a, b) => bucket.get(a) - bucket.get(b) || (b.createdAt || 0) - (a.createdAt || 0));
      const mine = kept = this._boardKept = { tasks: this._tasks, rows, statuses, waiting, order };
      queueMicrotask(() => { if (this._boardKept === mine) this._boardKept = null; });
    }
    return [...kept.order];
  };

  // ── API write-through (broadcast echoes back to all clients incl. us) ──

  /** Canonical group-color resolver (2.230.1): explicit color wins, 'none' =
   *  neutral, unset = the set-aware GUARANTEED-distinct assignment (see
   *  utils.assignDistinctTaskColors — ≥20° hue separation per lightness
   *  band). The map is lazily recomputed whenever the client task list
   *  syncs. Every group-color consumer goes through here. */
  proto.getTaskColor = function(t) {
    if (!t) return null;
    if (t.color === 'none') return null;
    if (t.color) return t.color;
    // pure function of the group's immutable colorSeq (see utils.seqTaskColor)
    if (t.colorSeq != null) return seqTaskColor(t.colorSeq, this.app?.settings?.get('tasks.autoStyleOrder')).color;
    return taskGroupColor(t); // pre-migration record / remote list without seq
  };
  /** Texture channel of the auto assignment (null | 'stripe' | 'dot' |
   *  'hatch') — hue-independent third dimension; explicit-color groups
   *  are always solid. */
  proto.getTaskPattern = function(t) {
    if (!t) return null;
    // manual pick wins (2.231.0): 'solid' forces no texture, others render
    // as chosen — works for BOTH explicit-color and auto-color groups
    if (t.pattern) return t.pattern === 'solid' ? null : t.pattern;
    if (t.color) return null; // explicit color, no manual texture → solid
    return t.colorSeq != null ? seqTaskColor(t.colorSeq, this.app?.settings?.get('tasks.autoStyleOrder')).pattern : null;
  };

  const titleFits = (v) => overWords('title', v);   // a name past its bound: said under the box, and the question stays open
  proto._taskApi = async function(method, url, body, onRefused = null) {   // lane lg-group-parents (cure 3): + onRefused(answer, status)
    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
      const raw = await res.text().catch(() => '');
      let data = {}; try { data = raw ? JSON.parse(raw) : {}; } catch { }
      if (res.ok) sayNotOnDisk(data);   // lane lg-store-writes, the U4/U5 cure: an act applied but not on disk yet is SAID
      if (!res.ok) {
        // NEVER a bare "operation failed" (2.227.12): a body with no `error`
        // key (an HTML 502 from the ingress, a body-parser 413, a proxy
        // timeout) used to render a message that told the user — and the
        // engineer reading the report — NOTHING. Always name the status, and
        // leave a telemetry breadcrumb so it is diagnosable after the fact.
        if (data && data.code === 'TASK_GROUPS_UNREAD') { showToast(tr("Task Groups cannot be read right now — nothing was recorded. For you says why and what to do."), { type: 'error' }); if (!this._tasksUnread) this._fetchTasks(); return null; }   // THE STORE HELD UNREAD: worded HERE, in the person's language (主开发 00:41Z (c)); the mirror learns the hold
        if (data && grantHalfWords(data.grantHalf)) { showToast(grantHalfWords(data.grantHalf), { type: 'error', duration: 12000 }); return null; }   // B-574d: who may see it, not on disk
        if (data && data.code === 'window_nobody') { showToast(data.chat ? tr('This chat went on with a new conversation, so the Task Group was not changed. The chat itself says why.') : tr('This terminal runs another conversation than its own, so the Task Group was not changed. The terminal itself says how to go on.'), { type: 'error' }); return null; }   // row B-0848
        if (data && data.code === 'row_ended') { showToast(tr('This fork ended before its first message — the Task Group was not changed.'), { type: 'error' }); return null; }   // row B-34bd: its row still showed its source's name
        if (data && data.code === 'EVSARCHIVEBUSY') { showToast(tr('The Activity log is still being written to its storage — nothing was changed. Try again in a moment.'), { type: 'error' }); return null; }   // B-0248 step 3 (c) (r2104): a delete refused while an Activity-log append is on its way
        if (data && data.code === 'EVSIMPORTSTOPPED' && Array.isArray(data.applied) && data.applied.length) { showToast(tr('VibeSpace was stopping before this import finished. Already applied: {applied}. Import the same file again once VibeSpace is back.', { applied: data.applied.join(', ') }), { type: 'error' }); return null; }   // 主开发 r13320 (3): applied when the exit began
        if (data && data.code === 'EVSIMPORTSTOPPED') { showToast(tr('VibeSpace was stopping — nothing of this import was applied. Import it again once VibeSpace is back.'), { type: 'error' }); return null; }   // B-574d, the import doors (主开发 r13005): an import still waiting its turn when the hub stopped
        if (data && data.code === 'EVSIMPORTBUSY') { showToast(tr('Another import is still being applied — nothing of this one was applied. Import again once that one has finished.'), { type: 'error' }); return null; }   // 主开发 r13320 (4): waited past its bound for its turn
        if (data && data.code === 'too_long') { showToast(refusedLong(data), { type: 'error' }); return null; }   // r19123: past the hub's own bound
        let said = false;
        if (typeof onRefused === 'function') { try { said = onRefused(data, res.status) === true; } catch { } }   // a refusal that carries the store's state hands it on first
        if (said) return null;   // B-0248 step 3: the caller SAID it in its own words (a backlog row gone: by its text)
        if (data && knowsNo(data.code)) { showToast(teamNo(data), { type: 'error', duration: 9000 }); return null; }   // row B-5418: what a team does not take
        const detail = data.error || (raw && !raw.startsWith('<') ? raw.slice(0, 120) : '');
        showToast(`${tr('Task Group operation failed')} (HTTP ${res.status}${detail ? ' — ' + detail : ''})`, { type: 'error' });
        try { track('error', `task-api-${res.status}`, `${method} ${String(url).split('?')[0].split('/').slice(0, 3).join('/')}`); } catch { }   // 主开发 r13581 MUST 2's law: the hub's own route word (/api/<family>) — never a task's or a row's id a person named
        return null;
      }
      return data;
    } catch (e) {
      showToast(`${tr('Task Group operation failed — server unreachable')}${e?.message ? ' (' + String(e.message).slice(0, 80) + ')' : ''}`, { type: 'error' });
      try { track('error', 'task-api-network', `${method} ${String(url).split('?')[0].split('/').slice(0, 3).join('/')}`); } catch { }   // the same route word
      return null;
    }
  };

  /** Upsert one task into the CLIENT MIRROR synchronously from an API
   *  response (2.231.3, real report "创建任务组后总提示未找到任务组"): the
   *  mirror otherwise updates only when the tasks-updated BROADCAST lands,
   *  and the awaited POST response beats the WS message essentially always —
   *  so create → openTaskDetail(id) looked the fresh id up in a stale mirror
   *  and toasted "Task Group not found". The later broadcast idempotently
   *  overwrites this. */
  // render-time-read setting → change listener (2.112.4 rule); wired once at
  // install via a microtask (app.settings exists after construction)
  queueMicrotask(() => {
    try { window.app?.settings?.on?.('tasks.autoStyleOrder', () => { try { window.app.sidebar?._render(); } catch {} }); } catch {}
  });

  proto._upsertTaskLocal = function(task) {
    if (!task?.id) return;
    if (!Array.isArray(this._tasks)) this._tasks = [];
    const i = this._tasks.findIndex((x) => x.id === task.id);
    // MERGED, never replaced (lane task-group-fanout): the API answers the stored record, the mirror holds the wire view
    // (+ the derived ctxRes / folders / contextDir / visibility) — a broadcast is a delta now and carries only what MOVED,
    // so a replaced entry would lose the derived fields for good
    if (i >= 0) this._tasks[i] = { ...this._tasks[i], ...task }; else this._tasks.push(task);
    this._boardKept = null;   // the one write inside the list: the order kept for this turn is of the group as it was
    this._tasksLoaded = true;
  };
  proto._taskCreate = async function(fields) {
    const data = await this._taskApi('POST', '/api/tasks', fields);
    if (data?.task) this._upsertTaskLocal(data.task);
    return data?.task || null;
  };
  proto._taskUpdate = async function(id, patch, { onRefused = null } = {}) {   // B-0248 step 3: + the caller's own refusal words (true = said)
    // lane lg-group-parents (cure 3 (a)): a parents write refused as stale carries the store's list — the copy adopts it at once
    // (a missed broadcast never leaves every later press refused until the tab is reopened)
    const data = await this._taskApi('PATCH', `/api/tasks/${encodeURIComponent(id)}`, patch, (d) => { if (d && d.code === 'parents_stale' && Array.isArray(d.parents) && (this._tasks || []).some((x) => x && x.id === id)) this._upsertTaskLocal({ id, parents: d.parents.map(String) }); return typeof onRefused === 'function' ? onRefused(d) : false; });   // only a group the copy holds (never a partial record)
    if (data?.task) this._upsertTaskLocal(data.task);
    return data;
  };
  /** row B-96a4: THE ONE QUESTION before a Task Group is deleted (the card's menu, its Details window): what goes with it, asked of the hub
   *  at the press, then the delete (./task-delete-words.js deleteAsker: one question at a time, a silent hub bounded). */
  proto._askTaskDelete = function(task) {
    if (!this._deleteAsker) this._deleteAsker = deleteAsker({
      rightsOf: (id, signal) => fetchJson(`/api/tasks/${encodeURIComponent(id)}/rights`, { signal }),
      sure: (message) => showConfirmDialog({ title: tr('Delete Task Group'), message, confirmText: tr('Delete'), danger: true }), remove: (id) => this._taskDelete(id), isTeam });
    return this._deleteAsker(task);
  };
  proto._taskDelete = async function(id) {
    const data = await this._taskApi('DELETE', `/api/tasks/${encodeURIComponent(id)}`, undefined, (d) => { const said = deleteRefusedText(d); if (said) showToast(said, { type: 'error', duration: 12000 }); return !!said; });
    if (data?.success && Array.isArray(this._tasks)) this._tasks = this._tasks.filter((t) => t.id !== id);
    return data;
  };
  // row B-34bd: a press says WHICH LIVE SESSION it was made on (`webuiId`) beside the row's key — a fork's row carries its source's key until its
  // first input, and one that has no id yet has no key a list could keep: the hub names the member (task-groups-wiring memberPress).
  // `fork`: the row is a fork that still shows its source's key — where that session has ended meanwhile the hub refuses (row_ended): the key would name the source.
  // `press` (row B-16eb): SOMEBODY PRESSED IT. The groups a conversation was started in are the hub's to add; a post that does not say so is taken for a late add of an older page's.
  const rowOf = (s) => { const webuiId = liveIdOf(s); return webuiId ? { webuiId, ...(s.early && s.early.fork ? { fork: true } : {}) } : {}; };
  /** a third word `{ quiet: true }`: one that was of it a moment ago is put back (./team-cast.js backAgain), and what is told of a newcomer is not said */
  proto._taskBind = function(id, sessionOrKey) {
    const sessionKey = this._getSessionStateKey(sessionOrKey);
    if (!sessionKey) return;
    const done = this._taskApi('POST', `/api/tasks/${encodeURIComponent(id)}/bind`, { sessionKey, press: true, ...rowOf(sessionOrKey) });
    if (!arguments[2]?.quiet) this._saysJoined?.(id, done); return done;
  };
  /** → the hub's answer | null: it was not done, and that was said | false: the person kept it there (row B-5418: the one that leads a team is taken out after a yes) */
  proto._taskUnbind = function(id, sessionOrKey) {
    const sessionKey = this._getSessionStateKey(sessionOrKey);
    if (!sessionKey) return;
    const asks = this._leadAsks?.(id, sessionOrKey), go = () => this._taskApi('POST', `/api/tasks/${encodeURIComponent(id)}/unbind`, { sessionKey, ...rowOf(sessionOrKey) });
    return asks ? asks.then((yes) => (yes ? go() : false)) : go();
  };
  // Folders are {path, recursive} records; tolerate legacy bare strings (and a
  // glob tail `/x/**` = the recursive switch — PURE folderOf).
  proto._folderRec = (f) => folderOf(f) || { path: typeof f === 'string' ? f : String(f?.path || ''), recursive: true };
  // lane task-group-context: a group's folders ARE its Context table's 自动发现会话 rows — read off the rows (`ctx` +
  // where the server resolved each, `ctxRes`), written as rows (a folder linked from the sidebar / the explorer is a
  // row at the kind's default depth, auto-joining). A hub from before the table answers `folders` only.
  proto._folderPaths = function(task) {
    if (!Array.isArray(task?.ctx)) return (task?.folders || []).map((f) => this._folderRec(f).path);
    const res = task.ctxRes || [];
    return task.ctx.map((r, i) => (r && !r.ref && (r.tags || []).includes('discover') && res[i] && res[i].abs && res[i].kind !== 'file' ? res[i].abs : null)).filter(Boolean);
  };
  /** B-06de: the group's FIRST folder for a New Session — {cwd, hostId}: another machine's `host::/path` row opens on THAT machine
   *  (never a hub session with the literal `host::/path` as its cwd); none ⇒ {} */
  proto._firstFolder = function(task) {
    const f = this._memberFolderRecs(task)[0];
    return f ? { cwd: (folderOf(f.path) || { path: f.path }).path, ...(f.host ? { hostId: f.host } : {}) } : {};   // the fallback names the machine too (_memberFolderRecs); a glob tail is no cwd
  };
  /** B-06de cure (主开发 08:04Z MUST 1) — EVERY New Session opened from a group: a first folder that names a machine NOT PAIRED any more
   *  (removed, or paired again under a new id) never opens anywhere else — the dialog would fall to This machine with the folder of
   *  the same name prefilled (a billed conversation on the hub). Refused BY NAME where the person pressed, with the door to Machines
   *  and the group's own Context table (re-point the row); nothing is opened, nothing prefilled. A machines list that cannot be read
   *  refuses the same way (said as such). */
  proto._openGroupSession = async function(task, extra = {}) {
    const first = this._firstFolder(task);
    if (first.hostId) {
      let d = null; try { d = await fetchJson('/api/hosts'); } catch { d = null; }
      const unread = !d || d.error || d.unread || !Array.isArray(d.hosts);   // a HELD list (the hub's `unread`: hosts.json held) is said as unread, never «not paired any more»
      if (unread || !d.hosts.some((h) => h && h.id === first.hostId)) {
        const msg = unread ? tr('The machines list cannot be read right now, so this Task Group\'s folder on another machine was not opened — nothing was started.')
          : tr('This Task Group\'s first folder is on a machine that is not paired any more ({id}) — nothing was opened. Point the folder at a paired machine in the group\'s Context table.', { id: first.hostId });
        showToast(msg, { type: 'warn', duration: 12000, actions: [
          { label: tr('Machines'), run: () => openMachinesTab({ app: this.app }) },
          { label: tr('Context table'), run: () => this.app.openTaskDetail?.(task.id, { tab: 'settings' }) },
        ] });
        return null;
      }
    }
    return this.app.showNewSessionDialog({ ...first, ...extra, taskId: task.id });
  };
  /** AN ACT ON A GROUP's CONTEXT TABLE CHANGES ITS OWN ROW ALONE (r19123): `act` = { ctxRow } or { ctxAdd } (src/task-context.js withRowAct), the row named by what it is, on
   *  the hub's own table; never this page's copy of the whole one. → the hub's answer · null: refused, and said. `onNo(code, words)` hears a refusal first: true = the caller said it */
  proto._ctxAct = async function(id, act, onNo = null) {
    const path = (act.ctxRow || act.ctxAdd).path || (this._taskById((act.ctxRow || act.ctxAdd).ref) || {}).title || '';
    const d = await this._taskUpdate(id, act, { onRefused: (a) => {
      const words = a.code === 'ctx_row_gone' ? tr('The row {path} is gone: nothing was changed', { path })
        : a.code === 'ctx_row_there' ? tr('The table has a row for {path} already: nothing was changed', { path: (act.ctxRow && act.ctxRow.set && act.ctxRow.set.path) || path })
          : a.code === 'ctx_row_moved' ? tr('The row {path} is open to more groups by now than when you typed: its new path was not taken. Look at its tags, then press Enter again', { path })
            : a.code === 'ctx_full' ? tr('A Context table holds at most {max} rows: nothing was added', { max: a.max }) : a.code === 'ctx_keys_full' ? tr('A row names at most {max} key files: nothing was added', { max: a.max }) : '';
      const said = onNo && onNo(a.code, words); if (words && !said) showToast(words, { type: 'error' });
      return !!words;
    } });
    if (d && !d.ctxRows) { showToast(tr('This page is newer than VibeSpace — reload it once VibeSpace has restarted (nothing changed)'), { type: 'error' }); return null; }   // (an older hub knows no act, and answers yes)
    return d;
  };
  const ctxRowOf = (t, folderPath) => (t.ctx || []).find((r, i) => !r.ref && (r.path === folderPath || ((t.ctxRes || [])[i] || {}).abs === folderPath));
  proto._taskAddFolder = function(id, folderPath) {
    const t = this._taskById(id);
    if (!t || !folderPath) return;
    // B-06de cure (WITH IT): a machine's ROOT (`R::/`, or the hub's `/`) gathers no conversation — the folder rule trims «/» to
    // nothing (a whole disk gathering every conversation on it would put all of them under the group's grants): never written,
    // said where the person pressed (the three doors meet here: Files «Add to task», a drag, the sidebar link)
    if (isRootRow(folderPath)) { showToast(tr('A whole machine cannot be a Task Group folder — add a folder inside it.'), { type: 'warn' }); return; }
    const row = ctxRowOf(t, folderPath);
    if (row && (row.tags || []).includes('discover')) return;
    return this._ctxAct(id, row ? { ctxRow: { path: row.path, tags: { add: ['discover'] } } } : { ctxAdd: { path: folderPath, note: '', tell: null, tags: ['discover'], share: null } });
  };
  proto._taskRemoveFolder = function(id, folderPath) {
    const t = this._taskById(id);
    if (!t) return;
    const row = ctxRowOf(t, folderPath);
    if (!row) return;
    return this._ctxAct(id, { ctxRow: { path: row.path, tags: { drop: ['discover'] }, prune: true } });   // a row that was there only to auto-join (no other verb, no note) goes with it
  };

  // ── Resolvers ──

  /** row B-34bd: LEAVING IS REAL ON THE PAGE TOO — the page asks THE HUB'S ONE QUESTION (task-membership isMemberOf) with the hub's facts: the group's list,
   *  whom somebody took out of it (the answer's `left`: their names, leftOutOf), its folders; and of a conversation its names, its folder, and `early` (the live
   *  row's fact while it has no id of its own): a fork that still shows its source's id, the groups it was started in. So the board and the rights say one thing. */
  const leftSets = new WeakMap();
  const rowAsks = new WeakMap();
  proto._leftSet = function(task) {
    const left = task && task.left;
    if (!Array.isArray(left) || !left.length) return new Map();
    let set = leftSets.get(left); if (!set) leftSets.set(left, set = new Map(leftOutOf(left).map((k) => [k, 'person'])));
    return set;
  };
  /** whom an ask about `s` (a row, a raw live session, or a name) speaks of → { keys: the names it is known by, own: a waiting fork's own, `webui:<id>`, started: the groups its start counts for }.
   *  row B-16eb: once it has its id, its start counts as the hub says (`start`, task-membership startAnswer: while that is asked, and where nothing can tell); an older one's counts for none */
  proto._askOf = function(s) {
    const id = liveIdOf(s), early = (id && s.early) || null, live = id ? `webui:${id}` : null, own = early && early.fork ? live : null;
    const f = !early && id && s.start, started = early ? early.started || [] : f && startAnswer(f.is).counts ? [...(f.groups || []), ...(f.put || [])] : [];
    return { own, keys: [own ? null : live, this._getSessionStateKey(s), this._getLegacySessionId(s)].filter(Boolean), started: started.length ? new Set(started) : null };
  };
  /** A ROW'S NAME AMONG THE MEMBERS: its live session's while it has no id of its own (a fork's row shows its source's key, so by the key two rows are one), else its key */
  proto._memberKey = function(s) { const id = liveIdOf(s); return id && s.early ? `webui:${id}` : this._getSessionStateKey(s); };
  /** a group as isMemberOf reads it; `many`: asked for a whole list of rows (the names as a Set, the folders read once) */
  proto._groupFacts = function(task, many = false) {
    const list = (task && task.sessions) || [], dirs = many ? this._memberFolderRecs(task) : null;
    const under = (g) => (this._tasks || []).filter((x) => x && x.led && !x.archived && x.id !== g.id && Array.isArray(x.ancestors) && x.ancestors.includes(g.id)).map((x) => this._groupFacts(x));   // row B-5418: the living teams under it, as the hub asks (src/task-groups.js _teamsUnder)
    let below = null; return { id: task && task.id, team: !!(task && task.led), sessions: many ? new Set(list) : { has: (k) => list.includes(k) }, left: this._leftSet(task), dirs: () => dirs || this._memberFolderRecs(task), below: () => below || (below = under(task)) };
  };
  /** THE FOLDERS A CONVERSATION IS LOOKED FOR IN — its cwd, or the symlink-resolved realCwd the HUB stamped (the latter only for the hub's own conversations: B-df5f,
   *  task-membership membershipCwds — a row merged with another machine's live session keeps no hub real path). Remote webui sessions carry the merged DISPLAY cwd
   *  "<host>: /path" (the sidebar's grouping key): the label is stripped before comparing, or every remote session fails the folder rows while the server, which
   *  sees the raw cwd, says it belongs (B-b87b). WHICH rows are of its machine: isMemberOf (folderOnHost, B-06de). */
  proto._cwdsOf = (s) => membershipCwds({ cwd: stripCwdHostLabel(s.cwd), realCwd: s.realCwd, hostRealCwd: s.hostRealCwd, host: s.host });
  /** HOW `s` is of `task`: 'listed' (the list holds it, or it was started here and has no id a list could hold), 'folder', or '' — it is not */
  proto._membership = function(task, s, g = this._groupFacts(task), ask = this._askOf(s), cwds = s ? this._cwdsOf(s) : []) {
    if (!s || s.standing || !isMemberOf(g, { ...ask, cwds, hostId: s.host })) return '';   // row B-0848: a terminal that is nobody is in no group, by its folder neither
    return (ask.started && ask.started.has(g.id)) || askedAs(g, ask.keys, ask.own).names.some((k) => g.sessions.has(k)) ? 'listed' : 'folder';
  };
  proto._takenOutOf = function(task, s) { const g = this._groupFacts(task), a = this._askOf(s); return g.left.size > 0 && askedAs(g, a.keys, a.own).marks.some((k) => g.left.has(k)); };
  proto._listedIn = function(task, s) { return this._membership(task, s) === 'listed'; };
  /** row B-16eb: WHAT THE HUB SAYS OF THIS LIVE CONVERSATION'S START IN `task` (task-membership startFact), as the one line its row carries under that group → { kind, text, tip?, add? } or null.
   *  older: it was there before its window, so it was not added (`add`: the press that adds it, as it reads); asking: said only once it takes long; cannot: the start counts, and the tip says why nobody can tell */
  proto._startLineOf = function(task, s) {
    const f = task && s && liveIdOf(s) ? s.start : null, here = (l) => Array.isArray(l) && l.includes(task.id);
    if (!f || !(here(f.groups) || here(f.put))) return null;
    if (f.is === 'older') {
      if (this._membership(task, s) || this._takenOutOf(task, s)) return null;   // somebody added it since that list came, or took it out after
      return { kind: 'older', add: tr('Add to {group}', { group: task.title }), text: here(f.groups) ? tr('Started here, not added: this conversation is older than the window') : tr('Put here before the window showed it, not added: this conversation is older than the window') };
    }
    if (f.is === 'asking') return f.late ? { kind: 'asking', text: here(f.groups) ? tr('Started here. Checking that this conversation began in this window.') : tr('Checking that this conversation began in this window.') } : null;
    if (f.is !== 'cannot') return null;
    const why = START_CANNOT[f.why];
    return { kind: 'cannot', text: tr('Counted as begun here'), tip: tr('Nothing can tell whether this conversation began in this window, so the Task Group counts it as begun here.') + (why ? ' ' + why() : '') };
  };
  /** …the live rows that were started (or put) in `task` and are not in it: drawn last under it, never counted with its members */
  proto._startedOlder = function(task, sessions) { return (sessions || []).filter((s) => s && s.start && s.start.is === 'older' && !!this._startLineOf(task, s)); };
  /** THE MEMBERS OF `task` among `sessions` → Map (a member's name → { s: its row, or null, via: 'listed' | 'folder' }), the list's own order first. Every reader
   *  that draws or counts members asks this: two rows of one key (a fork and its source) are two members. A name of the list that no row bears stays (`s` null) */
  proto._membersOf = function(task, sessions) {
    const g = this._groupFacts(task, true), at = new Map(), rest = [], out = new Map();
    let rows = sessions ? rowAsks.get(sessions) : []; if (!rows || rows.length !== (sessions || []).length) rowAsks.set(sessions, rows = sessions.map((s) => s && [s, this._askOf(s), this._cwdsOf(s)]));   // a board asks one list for every group; a merge makes a new list
    for (const row of rows) {
      if (!row) continue;
      const [s, ask, cwds] = row, via = this._membership(task, s, g, ask, cwds);
      if (!via) continue;
      const hit = [this._memberKey(s), { s, via }], names = (ask.own ? [ask.own] : ask.keys).filter((k) => g.sessions.has(k));   // a fork stands for itself, never for its source's entry
      if (names.length) for (const k of names) at.set(k, hit); else rest.push(hit);
    }
    for (const k of (task && task.sessions) || []) { const hit = at.get(k); if (hit) out.set(hit[0], hit[1]); else out.set(k, { s: null, via: 'listed' }); }
    for (const [k, m] of rest) out.set(k, m);
    return out;
  };

  /** B-06de: a group's folder rows FOR MEMBERSHIP, machine-scoped (task-membership memberFolders over the answer's ctx rows +
   *  their resolution — the server's list); an answer without the table keeps the old folders (the hub's) */
  proto._memberFolderRecs = function(task) {
    if (task && Array.isArray(task.ctx) && Array.isArray(task.ctxRes) && task.ctxRes.length === task.ctx.length) return memberFolders(task.ctx, task.ctxRes);
    // the read's S2: the fallback's raw `host::/path` still names its machine (never a hub rec with the literal as its path) — parsed
    // BEFORE folderOf, which trims a root `h1::/` to `h1::`
    return ((task && task.folders) || []).map((f) => {
      const raw = typeof f === 'string' ? f : f && f.path, m = /^([^:/\s]+)::(\/.*)$/.exec(String(raw || ''));
      if (!m) return this._folderRec(f);
      const p2 = m[2].replace(/\/{2,}/g, '/');   // folded like memberFolders' (an interior `//` too)
      const r = folderOf(typeof f === 'string' ? p2 : { ...f, path: p2 });
      return { path: r ? r.path : '/', recursive: r ? r.recursive : true, host: m[1] };
    }).filter(Boolean);   // a PATCH's answer (new ctx, the old resolutions) waits for its delta
  };

  /** B-06de cure (主开发 08:04Z MUST 2) — THE RULE CHANGE'S LOSS, SAID WHERE THE PERSON LOOKS AT THE GROUP: before the machine-scoped
   *  rule a hub folder row gathered another machine's conversations by SPELLING (Files «Add to task», a drag and the sidebar link
   *  wrote a bare path for another machine's folder); now only the hub's. → [{ path, host, n }]: per hub folder row of `task` and
   *  machine, the conversations on that machine whose folder is inside a folder of the row's spelling and that the group does NOT
   *  gather. The Context table says them on the row, with the one press that puts it right (that machine's own row). */
  proto._lostByMachine = function(task, allSessions, withKeys = false) {
    const hubRows = this._memberFolderRecs(task).filter((f) => f.host == null);
    const all = allSessions || this._allSessions || [], out = [];
    if (!hubRows.length || !all.length) return out;
    const g = this._groupFacts(task, true);
    for (const s of all) {
      if (!s || !onOtherMachine(s.host) || this._membership(task, s, g) || this._takenOutOf(task, s)) continue;   // taken out is no loss of the rule's
      const cwds = this._cwdsOf(s);   // the page's one rule's facts (B-16d7: that machine's own real folder too)
      for (const f of hubRows) {
        if (!cwds.some((c) => insideFolder(c, f))) continue;
        let o = out.find((x) => x.path === f.path && x.host === String(s.host));
        if (o) o.n++; else { o = { path: f.path, host: String(s.host), n: 1 }; out.push(o); }
        if (withKeys) (o.keys || (o.keys = [])).push(this._memberKey(s));
      }
    }
    return out;
  };
  /** does any conversation of THIS machine sit inside `p`? (a hub row re-pointed at another machine would drop them — the delta read) */
  proto._hubSessionsIn = function(p) { return (this._allSessions || []).some((s) => s && !onOtherMachine(s.host) && membershipCwds({ cwd: stripCwdHostLabel(s.cwd), realCwd: s.realCwd, host: s.host }).some((c) => insideFolder(c, { path: p }))); };
  /** the distinct conversations the rule change left out of `task` (nested hub rows count one conversation once) */
  proto._lostKeys = function(task, allSessions) { const s = new Set(); for (const o of this._lostByMachine(task, allSessions, true)) for (const k of o.keys || []) s.add(k); return s; };
  /** B-06de cure (WITH IT): the group's folders AS PATHS ON ONE MACHINE (`host`: none / '' / 'local' = the hub) — the hub's rows for
   *  the hub, `R::/x` → `/x` for machine R. A chip, a base, the folder that follows a picked group: never the raw `host::/path` */
  proto._folderPathsOn = function(task, host = null) {
    return this._memberFolderRecs(task).filter((f) => folderOnHost(f, host)).map((f) => (folderOf(f.path) || { path: f.path }).path);   // a glob tail is no chip
  };
  /** a paired machine's NAME by its id; null when the machines list is not here or does not hold it */
  proto._hostNameOf = function(id) {
    const h = (this._hostsData?.hosts || []).find((x) => x && x.id === id);
    return h ? (h.name || h.id) : null;
  };
  /** a folder row AS A PERSON READS IT: `R::/x` → «<R's name>: /x» (its id when the list does not name it) */
  proto._folderLabel = function(p) {
    const m = /^([^:/\s]+)::(\/.*)$/.exec(String(p || ''));
    return m ? `${this._hostNameOf(m[1]) || m[1]}: ${m[2]}` : String(p || '');
  };

  /** the members' names (each row's own, _memberKey) */
  proto._getTaskSessionKeys = function(task, allSessions) { return new Set(this._membersOf(task, allSessions).keys()); };

  // Tasks this session is EXPLICITLY tagged with (folder-derived membership is
  // dynamic and not toggleable from the bind popover).
  proto._getSessionTasks = function(sessionOrKey) { return (this._tasks || []).filter((t) => this._listedIn(t, sessionOrKey)); };

  // Task Groups this session BELONGS to — explicit tag OR auto-include folder
  // match of one nobody took out (_membership: the hub's one question). The board's
  // _membersOf and the server's groupsForSession ask the same, so Task View
  // membership matches Group view. Excludes archived. (Distinct from
  // _getSessionTasks, which is tag-only for the toggleable bind popover.)
  proto._getSessionTaskGroups = function(s) {
    return (this._tasks || []).filter(t => {
      if (t.archived) return false;
      return !!this._membership(t, s);   // row B-34bd: the hub's one question — no folder brings back who was taken out
    });
  };

  // ── Attention (P1 backbone: VibeSpace's OWN idle detection — a bound
  // session's window blinking "waiting" makes the task need you; zero agent
  // cooperation required. Agent-declared attention arrives in P3.) ──

  /** `seen`: whom another group of the same block has counted already */
  proto._taskAttention = function(task, allSessions, seen = null, drawn = false) {
    const waitingKeys = this.app.getWaitingSessionKeys?.() || new Set();
    const statuses = this._sessionStatuses || {};
    const anyStatus = Object.keys(statuses).length > 0;
    if (!waitingKeys.size && !task.attention && !anyStatus && !(this.app._inboxModel?.todos?.open || []).length && !(this._webuiSessions || []).some((w) => w.turn === 'waiting')) return { waiting: 0, blocked: 0, declared: null };
    let waiting = 0, blocked = 0; const mutes = this.app.mutes, hushed = (m, name) => (m.s ? mutes?.quiet(m.s) : mutes?.arrives(name)); let loud = !!task.attention && !mutes?.group(task);   // 主开发 r19459: whoever is muted raises no pulse
    // row B-34bd: each member by ITS OWN name (_memberKey: the one a window's blink is told by, app getWaitingSessionKeys) and its own status record, as its card
    // reads it — a brand-new conversation's is under webui:<id>; a source that was taken out never raises the badge for its fork, nor the other way round
    for (const [name, m] of this._membersOf(task, allSessions || this._allSessions || [])) {
      if (drawn && !m.s) continue; if (seen) { if (seen.has(name)) continue; seen.add(name); }
      if (m.s && this._needsPerson ? this._needsPerson(m.s, waitingKeys) : waitingKeys.has(name)) { waiting++; loud = loud || !hushed(m, name); continue; }   // (it is counted once, whatever its agent said of itself)
      if ((m.s ? this.getSessionStatus(m.s) : asListed(statuses[name]))?.state === 'blocked') { blocked++; loud = loud || !hushed(m, name); } // agent/user-declared blocked feeds the task badge
    }
    return { waiting, blocked, declared: task.attention || null, ...(!loud && (waiting || blocked || task.attention) ? { still: true } : {}) };
  };

  /** …of a block of the list: a group's own, and that of the teams drawn in it (row B-5418). Whoever is in two of them is one conversation that waits. `drawn`: of these rows alone, not of a member that a search or a filter leaves out */
  proto._attentionOf = function(tasks, sessions, drawn = false) {
    const seen = new Set(), all = tasks.map((t) => this._taskAttention(t, sessions, seen, drawn));
    return { waiting: all.reduce((n, a) => n + (a.waiting || 0), 0), blocked: all.reduce((n, a) => n + (a.blocked || 0), 0), declared: (all.find((a) => a.declared) || {}).declared || null, ...(all.some((a) => a.still) && all.every((a) => a.still || !(a.waiting || a.blocked || a.declared)) ? { still: true } : {}) };
  };

  /** `loud`: any that is not muted */
  proto.anyTaskAttention = function(loud = false) {
    return (this._tasks || []).some(t => {
      const a = this._taskAttention(t); if (loud && a.still) return false;
      return a.waiting > 0 || (a.blocked || 0) > 0 || !!a.declared;
    });
  };

  // Called (debounced) from app.updateTaskbar — the funnel every waiting-blink
  // toggle passes through. Signature guard: only touch the DOM when the set of
  // waiting sessions actually changed, since updateTaskbar also fires on
  // focus/layout churn.
  proto.refreshTaskAttention = function() {
    const on = this._attnOn(), sig = on.rest + '|' + on.states;
    if (sig === this._lastAttnSig) return;
    this._lastAttnSig = sig; this._attnTab?.();
    // …and the board, where it was drawn from something else than this (`_attnDrawn`: what the last whole draw stood on, its states brought along by each word written on a card;
    // words that wait for the next picture of the screen are written there: sidebar-status.js)
    const was = this._attnDrawn; if (this._activeTab === 'tasks' && !(was && was.rest === on.rest && (was.states === on.states || this._statusOwed))) { if (!this._runTimer) this._render(); }   // (a draw that is owed has it along)
    // …on any other list the card of a window that began or ceased to blink is written in place, as a status word is (it waited for the next whole draw there)
    else if (was && this._activeTab !== 'tasks') { const had = new Set(was.waits), has = new Set(on.waits), moved = [...on.waits.filter((k) => !had.has(k)), ...was.waits.filter((k) => !has.has(k))]; was.waits = on.waits; if (moved.length) this._statusWords(moved); }
  };
  /** the ⚠ of the tab and of the rail */
  proto._attnTab = function() {
    const tab = this.el?.querySelector('.sidebar-tab[data-tab="tasks"]'), has = this.anyTaskAttention();
    if (tab) {
      let badge = tab.querySelector('.task-attn-badge');
      if (has && !badge) {
        badge = document.createElement('span');
        badge.className = 'task-attn-badge';
        badge.textContent = '⚠';
        tab.appendChild(badge);
      } else if (!has && badge) badge.remove();
      if (has) badge.classList.toggle('still', !this.anyTaskAttention(true));
    }
    this._railSetBadge?.('tasks', has ? '\u26a0' : '');
  };
  /** WHAT THE GROUPS' ATTENTION IS DERIVED FROM, beside the groups themselves → { rest: the waiting windows and the session list (blocked-key resolution and folder auto-include both
   *  depend on it: the initial status fetch races the first session poll, so a session-list change must re-evaluate), states: what each conversation declared, waits: whose windows blink for the person } */
  proto._attnOn = function() {
    const waiting = this.app?.getWaitingSessionKeys?.() || new Set();
    return { waits: [...waiting], rest: [...waiting].sort().join(',') + '|' + (this._sessionDigest || ''), states: Object.entries(this._sessionStatuses || {}).map(([k, v]) => k + ':' + (v.past ? '' : v.state)).sort().join(',') };
  };

  // ── Popovers / menus (shared by board, session cards, file explorer) ──

  proto._showTaskBindPopover = function(anchor, isCheckedFn, onToggleFn) {
    const pop = createPopover(anchor, 'groups-popover');
    const tasks = this._taskBoardOrder();
    for (const t of tasks) {
      const row = document.createElement('label'); row.className = 'session-detail-group-item';
      const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = isCheckedFn(t);
      cb.onchange = (e) => { e.stopPropagation(); tickBack(cb, onToggleFn(t, cb.checked, pop)); };
      const lbl = document.createElement('span'); lbl.textContent = t.title;
      row.append(cb, lbl);
      row.onclick = (e) => e.stopPropagation();
      pop.appendChild(row);
    }
    if (!tasks.length) {
      const hint = document.createElement('div'); hint.className = 'empty-hint'; hint.textContent = this._tasksUnread ? tr("Task Groups cannot be read right now — For you says why") : tr('No Task Groups yet');   // THE STORE HELD UNREAD: the hold, never «none»
      pop.appendChild(hint);
      if (this._tasksUnread) return;   // …and nothing offers to create over it
    }
    const createRow = document.createElement('div'); createRow.className = 'session-detail-group-create';
    createRow.textContent = tr('+ New task');
    createRow.onclick = async (e) => {
      e.stopPropagation();
      const name = await showInputDialog({ title: tr('New Task Group'), label: tr('Task Group title'), confirmText: tr('Create'), validate: titleFits });
      if (name && name.trim()) {
        const t = await this._taskCreate({ title: name.trim() });
        if (t) { onToggleFn(t, true, pop); pop.remove(); }
      }
    };
    pop.appendChild(createRow);
  };

  proto._showTaskFoldersPopover = function(anchor, taskId) {
    const pop = createPopover(anchor, 'groups-popover');
    const folders = this._taskById(taskId)?.folders || [];
    if (folders.length === 0) {
      const hint = document.createElement('div'); hint.className = 'empty-hint';
      hint.textContent = tr('No linked folders. Sessions under a linked folder join this task automatically. Link via the file explorer right-click menu or drag a folder onto the task.');
      pop.appendChild(hint);
    } else {
      for (const f of folders) {
        const rec = this._folderRec(f);
        const row = document.createElement('div'); row.className = 'session-detail-group-item';
        row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:6px;padding:4px 8px;cursor:default';
        const pathSpan = document.createElement('span');
        pathSpan.style.cssText = 'flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px';
        pathSpan.textContent = rec.path.replace(/^\/home\/[^/]+/, '~') + (rec.recursive ? '' : tr(' (this folder only)')); pathSpan.title = rec.path;
        const removeBtn = document.createElement('button');
        removeBtn.className = 'task-detail-x'; // shared red × (was an inline clone of it)
        removeBtn.style.flexShrink = '0';
        removeBtn.textContent = '×'; removeBtn.title = tr('Unlink folder');
        removeBtn.onclick = (e) => { e.stopPropagation(); this._taskRemoveFolder(taskId, rec.path); pop.remove(); };
        row.append(pathSpan, removeBtn);
        pop.appendChild(row);
      }
    }
  };

  proto._showTaskContextMenu = function(x, y, taskId) {
    const t = this._taskById(taskId);
    if (!t) return;
    const team = isTeam(t), items = [
      ...(team ? [{ label: tr('Open the team'), action: () => this.app.openTeam?.(taskId) }, { label: tr('Team settings…'), action: () => this.app.openTeam?.(taskId, { tab: 'settings' }) }] : []),
      { label: tr('Details…'), action: () => this.app.openTaskDetail(taskId) },
      { label: tr('Backlog & activity…'), action: () => this.app.openTaskLog(taskId, { tab: 'activity' }) },
      { label: team ? tr('New member…') : tr('New session in this task…'), action: () => this._openGroupSession(t) },   // B-06de cure: a gone machine refused by name
      ...(team || t.archived || !this._teamsOpen ? [] : [{ label: tr('New team in this Task Group…'), action: () => this._openGroupSession(t, { team: true }) }]),   // row B-5418
      { label: tr('Rename'), action: async () => {
        const n = await showInputDialog({ title: tr('Rename Task Group'), label: tr('Title'), value: t.title, confirmText: tr('Rename'), validate: titleFits });
        if (n && n.trim() && n.trim() !== t.title) this._taskUpdate(taskId, { title: n.trim() });
      } },
    ];
    // A Task Group (岗位) has no status — only archive.
    if (!t.archived) items.push({ label: t.muted ? tr('Unmute this Task Group') : tr('Mute this Task Group'), action: () => this._taskUpdate(taskId, { muted: !t.muted }) });   // 主开发 r19459: for all its conversations
    items.push({ label: t.archived ? tr('Unarchive') : tr('Archive'), action: () => this._taskUpdate(taskId, { archived: !t.archived }) });
    if (t.kind !== 'task' && !team) {
      items.push({ label: tr('Convert to task'), action: () => this._taskUpdate(taskId, { kind: 'task' }) });
    }
    items.push(
      { label: tr('Linked folders'), action: () => {
        const anchor = document.createElement('span');
        anchor.style.cssText = 'position:fixed;left:' + x + 'px;top:' + y + 'px;width:0;height:0';
        document.body.appendChild(anchor);
        this._showTaskFoldersPopover(anchor, taskId);
        anchor.remove();
      } },
      { separator: true },
      { label: tr('Delete Task Group'), style: 'color:var(--red,#e55)', action: () => this._askTaskDelete(t) },
    );
    showContextMenu(x, y, items);
  };

  // ── Desktop board (the old Groups tab, grown up) ──

  // Groups | Tasks sub-tabs at the top of the Task Groups tab (same visual
  // language as the Folders/Task Groups/Remote tabs, one level down).
  proto._buildBoardViewTabs = function() {
    const wrap = document.createElement('div');
    wrap.className = 'sidebar-subtabs';
    for (const [view, label, tip] of [
      ['groups', tr('Groups'), tr('Task Groups with their member sessions')],
      ['tasks', tr('Tasks'), tr('Every session flat, sorted by status + urgency; untagged at the bottom')],
    ]) {
      const b = document.createElement('button');
      b.className = 'sidebar-subtab' + (this._boardView === view ? ' active' : '');
      b.textContent = label;
      b.title = tip;
      b.onclick = () => {
        if (this._boardView === view) return;
        this._boardViewTouched = true; // manual choice wins over the async default
        this._boardView = view;
        this._updateTabs(); // sort button shows only in the flat Tasks view
        this._render();
      };
      wrap.appendChild(b);
    }
    return wrap;
  };

  // What the flat list sorts and filters a row by: what its card says it does now (row B-5418, sidebar-team.js _nowOf), and beside it what is said of it, where the card shows that → the boxes of the filter that find it (./state-filter.js)
  proto._picksOf = function(s, waiting) { const n = this._nowOf(s); return picksOf(n, remarkOf(this.getSessionStatus(s), n), this._needsPerson(s, waiting)); };

  // Task View sort rank: urgency dominates (mode 'urgency'), or the state does (mode 'status'): who needs the person or is stuck comes up, who is done sinks.
  const WEIGHT = { you: 5, 'said:stuck': 5, 'said:look': 3, busy: 2, rests: 2, queue: 2, lead: 2, terminal: 2, 'said:done': 1 };
  proto._taskViewRank = function(s, waiting, mode) {
    const st = this.getSessionStatus(s) || {}, by = this._picksOf(s, waiting).filter((x) => WEIGHT[x] && !(x === 'terminal' && s.status === 'external'));
    const urg = { urgent: 4, high: 3, normal: 2, low: 1 }[st.urgency || (by.length ? 'normal' : null)] || 0; // default normal (#4)
    const stateW = by.includes('said:done') && !by.includes('you') ? 1 : Math.max(0, ...by.map((x) => WEIGHT[x]));
    return mode === 'status' ? stateW * 10 + urg : urg * 10 + stateW;
  };

  proto._taskViewSortFn = function(waiting) {
    const mode = this._taskViewSortMode;
    // Starred = tiebreaker right after the primary key (same precedence as the
    // Folders sort: urgency/attention first, then ★, then recency). 'name'
    // stays purely alphabetical — star-jumping would break scanning.
    const star = (s) => (this._stateSetHas(this._starredIds, s) ? 1 : 0);
    const recent = (a, b) => (b.lastActivity || b.startedAt || 0) - (a.lastActivity || a.startedAt || 0);
    if (mode === 'recent') return (a, b) => star(b) - star(a) || recent(a, b);
    if (mode === 'name') return (a, b) => String(a.name || a.webuiName || a.sessionId || '').localeCompare(String(b.name || b.webuiName || b.sessionId || ''));
    const had = new Map(), rank = (s) => { let r = had.get(s); if (r === undefined) had.set(s, r = this._taskViewRank(s, waiting, mode)); return r; };   // (asked once of each row for one draw, not at every comparison)
    return (a, b) => rank(b) - rank(a)
      || star(b) - star(a)
      || recent(a, b);
  };

  proto._taskViewMatch = function(s, waiting) {
    const f = this._taskViewStatusFilter;
    if (!f || !f.length) return true;
    return this._picksOf(s, waiting).some((x) => f.includes(x));
  };
  /** the states moved (sidebar-team.js _nowMoved): with a filter on, the flat list is drawn anew where a row comes or goes by it → whether it was */
  proto._filterMoved = function() {
    if (!(this._activeTab === 'tasks' && this._boardView === 'tasks' && this._taskViewStatusFilter?.length)) return false;
    const flat = this._flatRows, waiting = this._waitingSet(); if (!flat || !flat.box.isConnected || !flat.rows.some((s) => flat.on.has(s) !== this._taskViewMatch(s, waiting))) return false; this._render(); return true;
  };

  proto._taskViewRow = function(s, withGroups) {
    const row = document.createElement('div');
    row.className = 'task-view-row';
    // Group membership as LEFT color bars (one per group) instead of a badge
    // row below — saves vertical space. Hover a bar for the group name/objective,
    // click to open it.
    const groups = withGroups ? this._getSessionTaskGroups(s) : [];
    if (groups.length) {
      const bars = document.createElement('div');
      bars.className = 'task-view-colorbars';
      for (const g of groups) {
        const bar = document.createElement('span');
        bar.className = 'task-view-colorbar';
        bar.style.setProperty('--g-color', this.getTaskColor(g) || 'var(--text-dim)');
        const pat = this.getTaskPattern(g);
        if (pat) bar.dataset.pattern = pat;
        bar.dataset.tip = g.title + (g.objective ? ' — ' + g.objective.slice(0, 100) : '');
        // the handlers keep the group's ID, never the group object (lane-redact verify r5, a heap snapshot: a closure over
        // `g` kept the whole record — its Activity notes included — reachable after a clear, until the row was rebuilt)
        const gid = g.id;
        bar.onclick = (e) => { e.stopPropagation(); this.app.openTaskDetail(gid); };
        // Right-click (long-press on touch) = the group's full action menu —
        // incl. "New session in this task…" — so the flat view can act on a
        // group without switching to the Groups board.
        bar.addEventListener('contextmenu', (e) => {
          e.preventDefault(); e.stopPropagation();
          this._showTaskContextMenu(e.clientX, e.clientY, gid);
        });
        bars.appendChild(bar);
      }
      row.appendChild(bars);
    }
    row.appendChild(this._buildSessionCard(s, { showCwd: true }));
    return row;
  };

  // Task View: every session (活儿) flat. Tagged sessions (in ≥1 Task Group)
  // sort to the top by status+urgency; untagged sink to a labeled section at the
  // bottom. Each card shows its cwd; tagged cards show their group badge(s).
  proto._renderTaskViewFlat = function(sessions) {
    const waiting = (this._waitingSet && this._waitingSet()) || new Set();
    this._flatAll = sessions; const match = (s) => this._taskViewMatch(s, waiting);
    const sortFn = this._taskViewSortFn(waiting);
    const tagged = sessions.filter(s => this._getSessionTaskGroups(s).length > 0 && match(s)).sort(sortFn);
    // Untagged sink to the bottom — but only LIVE/tmux (active, unorganized
    // work). The (often thousands of) historical STOPPED untagged sessions live
    // in Folders (paginated); piling them here would be useless + slow, so we
    // surface just a count + pointer.
    const untaggedAll = sessions.filter(s => this._getSessionTaskGroups(s).length === 0 && match(s));
    const untagged = untaggedAll.filter(s => s.status === 'live' || s.status === 'tmux').sort(sortFn);
    const untaggedStopped = untaggedAll.length - untagged.length;
    const list = document.createElement('div');
    list.className = 'task-view-list';
    // "+ New session" with a Task-Group picker — the flat view's equivalent of
    // the Groups board's per-header + button (this view has no group headers).
    const addCard = document.createElement('div');
    addCard.className = 'session-item-card new-session-card';
    addCard.innerHTML = `<div class="session-card-name" style="color:var(--accent-hover)">${tr('+ New session in a Task Group…')}</div>`;
    addCard.onclick = (e) => {
      const groupsAll = (this._taskBoardOrder?.() || []).filter(g => !g.archived);
      showContextMenu(e.clientX, e.clientY, [
        ...groupsAll.map(g => ({
          label: g.title,
          style: (() => { const c = this.getTaskColor(g); return c ? `box-shadow: inset 3px 0 0 ${c}` : ''; })(),
          action: () => this._openGroupSession(g),   // B-06de: another machine's first folder opens there — a gone machine refused by name
        })),
        ...(groupsAll.length ? [{ separator: true }] : []),
        { label: tr('No group'), action: () => this.app.showNewSessionDialog({}) },
      ]);
    };
    list.appendChild(addCard);
    // THE STORE HELD UNREAD (lane bl-windows): every session would read «Untagged» — the hold is said above them
    if (this._tasksUnread) { const hold = document.createElement('div'); hold.className = 'empty-hint task-board-unread'; hold.textContent = tr("Task Groups cannot be read right now — For you says why"); list.appendChild(hold); }
    if (this._taskViewStatusFilter?.length) this._flatRows = { box: list, rows: sessions, on: new Set(sessions.filter(match)) };   // (said also where nobody is on it: the first one that a word lets in draws it)
    if (!tagged.length && !untagged.length && !untaggedStopped) {
      const empty = document.createElement('div');
      empty.className = 'empty-hint task-view-empty';
      empty.textContent = (this._taskViewStatusFilter && this._taskViewStatusFilter.length)
        ? tr('No sessions match the current status filter.')
        : this._narrow ? '' : tr('No sessions yet. Sessions tagged into a Task Group sort to the top here.');
      if (empty.textContent) list.appendChild(empty);
      this.listEl.appendChild(list); this._narrowFoot?.([], { says: !empty.textContent });
      return;
    }
    const order = { sort: (a) => a.sort(this._taskViewSortFn(this._waitingSet())) }; this._ordered(list, tagged, order); this._ordered(list, untagged, order);   // a status word moves its row (sidebar-status.js)
    for (const s of tagged) list.appendChild(this._taskViewRow(s, true));
    if (untagged.length || untaggedStopped) {
      const h = document.createElement('div');
      h.className = 'task-view-untagged-header';
      h.innerHTML = `<span>${tr('Untagged')}</span>`
        + (untaggedStopped ? `<span class="tv-untagged-note">${tr('{n} stopped · see Folders', { n: untaggedStopped })}</span>` : '')
        + `<span class="folder-count">${untagged.length}</span>`;
      list.appendChild(h);
      for (const s of untagged) list.appendChild(this._taskViewRow(s, false));
    }
    this.listEl.appendChild(list);
  };

  /** what is dropped on `el` goes into the group `id`, whose head `header` is marked while it is held there */
  proto._dropsInto = function(el, id, header) {
    const mark = (on) => { for (const x of this.listEl.querySelectorAll('.drop-target')) x.classList.remove('drop-target'); if (on) header.classList.add('drop-target'); };   // (one place at a time: a team stands inside its group's block, whose own mark no leaving takes away)
    el.addEventListener('dragover', (e) => {
      if (e.dataTransfer.types.includes('application/x-folder-path') || e.dataTransfer.types.includes('application/x-session-id') || e.dataTransfer.types.includes('application/x-session-key')) {
        e.preventDefault(); e.stopPropagation(); mark(true);
      }
    });
    el.addEventListener('dragleave', (e) => { if (!el.contains(e.relatedTarget)) mark(false); });
    el.addEventListener('drop', (e) => {
      e.preventDefault(); e.stopPropagation(); mark(false);
      const folderPath = e.dataTransfer.getData('application/x-folder-path'), folderHost = e.dataTransfer.getData('application/x-file-host');   // B-06de: a folder dragged from ANOTHER machine's Files is that machine's row
      const sessionKey = e.dataTransfer.getData('application/x-session-key');
      const sessionId = e.dataTransfer.getData('application/x-session-id');
      if (folderPath) this._taskAddFolder(id, folderHost ? `${folderHost}::${folderPath}` : folderPath);
      else if (sessionKey || sessionId) this._taskBind(id, sessionKey ? { sessionKey, webuiId: e.dataTransfer.getData('application/x-webui-id'), early: { fork: !!e.dataTransfer.getData('application/x-waiting-fork') } } : sessionId);
    });
  };

  proto._renderTaskBoard = function(sessions) {
    // View toggle: Groups (岗位, member-session board) | Tasks (活儿, flat list).
    this.listEl.appendChild(this._buildBoardViewTabs());
    if (this._boardView === 'tasks') { this._renderTaskViewFlat(sessions); return; }
    // Observer must exist before _observeFolder calls (see _renderGrouped)
    this._setupLazyFolders();
    const assignedIds = new Set();

    const addRow = document.createElement('div');
    addRow.className = 'task-board-addrow';
    const addCard = document.createElement('div');
    addCard.className = 'session-item-card new-session-card';
    addCard.innerHTML = `<div class="session-card-name" style="color:var(--accent-hover)">${tr('+ New Task Group')}</div>`;
    addCard.onclick = async () => {
      const name = await showInputDialog({ title: tr('New Task Group'), label: tr('Task Group title'), confirmText: tr('Create'), validate: titleFits });
      if (name && name.trim()) {
        const t = await this._taskCreate({ title: name.trim() });
        if (t) this.app.openTaskDetail(t.id);
      }
    };
    // Import a task from a committable repo file (P4)
    const importCard = document.createElement('div');
    importCard.className = 'session-item-card new-session-card task-board-import';
    // SVG icon, not text (2.232.3, real report "导入按钮是个空白图标"):
    // .session-card-name's flex:1/min-width:0/overflow:hidden semantics are
    // built for the session-card flex row — inside this shrink-to-fit card
    // the text collapsed to 0 width, leaving an empty dashed square.
    importCard.innerHTML = UI_ICONS.import;
    importCard.dataset.tip = tr('Import a task from a VibeSpace task markdown file');
    importCard.onclick = async () => {
      const p = await showInputDialog({ title: tr('Import Task Group'), label: tr('Absolute path to a VibeSpace task .md file'), placeholder: '/path/to/repo/T-xxxxxx.md', confirmText: tr('Import') });
      if (!p || !p.trim()) return;
      const data = await this._taskApi('POST', '/api/tasks/import', { path: p.trim() });
      if (data?.task) { this._upsertTaskLocal(data.task); showToast(tr('Imported: {title}', { title: data.task.title })); if (cutWords(data)) showToast(cutWords(data), { type: 'warn', duration: 12000 }); this.app.openTaskDetail(data.task.id); }
    };
    addRow.append(addCard, importCard);
    // THE STORE HELD UNREAD: the board says the hold where it would say «no groups», and offers no create / import over it
    if (this._tasksUnread) { const hold = document.createElement('div'); hold.className = 'empty-hint task-board-unread'; hold.textContent = tr("Task Groups cannot be read right now — For you says why"); this.listEl.appendChild(hold); }
    else this.listEl.appendChild(addRow);

    const { blocks, inside } = blocksOf(this._taskBoardOrder()), hidden = [];   // row B-5418: a team of a group stands in that group's block
    for (const task of blocks) {
      const team = isTeam(task), { teams, members, own, all: taskSessions, names, older, shown } = this._blockNow(task, team ? [task] : inside.get(task.id) || [], sessions);
      for (const id of names) assignedIds.add(id); if (!shown) { hidden.push(task); continue; }   // (a search or a filter leaves nobody of it: ./sidebar-narrow.js)
      const attnOf = () => this._attentionOf([...(team ? [] : [task]), ...teams.map((f) => f.team)], this._narrow ? taskSessions : sessions, !!this._narrow);

      const groupEl = document.createElement('div');
      groupEl.className = 'folder-group task-board-item';
      const collapseKey = 'group:' + task.id;
      groupEl._collapseKey = collapseKey; // for highlightSession to expand on jump
      if (this._collapsedFolders.has(collapseKey)) groupEl.classList.add('collapsed');
      {
        const c = this.getTaskColor(task);
        if (c) { groupEl.style.setProperty('--task-color', c); groupEl.dataset.colored = '1'; }
        const pat = this.getTaskPattern(task);
        if (c && pat) groupEl.dataset.pattern = pat;
      }

      const linkedFolders = task.folders || [];
      const folderHint = linkedFolders.length ? tr(' ({n} folders)', { n: linkedFolders.length }) : '';
      const attnBadge = () => {
        const attn = attnOf(), attnCount = (attn.waiting || 0) + (attn.blocked || 0);
        return attnCount || attn.declared ? `<span class="task-attn-badge${attn.still ? ' still' : ''}">${escHtml(attnWords(attn))}</span>` : '';
      };
      let attnHtml = attnBadge();

      const header = document.createElement('div');
      header.className = 'folder-header';
      header.innerHTML = `<span class="folder-chevron">▼</span>`
        + (task.muted ? muteBell(muteWords()) : '')
        + `<span class="folder-path" style="direction:ltr">${escHtml(task.title)}<span style="color:var(--text-dim);font-weight:400;font-size:10px">${folderHint}</span></span>`
        + `<span class="folder-say">${attnHtml}<span class="folder-count">${task.archived ? escHtml(tr('archived')) + ' · ' : ''}${taskSessions.length}</span></span>`;
      groupEl._attnNow = () => {   // a member's status word moved: the count at the head alone (sidebar-status.js)
        const is = attnBadge(); if (is === attnHtml) return; attnHtml = is;
        header.querySelector('.task-attn-badge')?.remove(); if (is) header.querySelector('.folder-say').insertAdjacentHTML('afterbegin', is); tip();
      };
      header.querySelector('.folder-count').before(this._busyMark(taskSessions, { of: taskSessions.length }));   // (sidebar-team.js: how many of them work)
      const tip = () => { header.querySelector('.folder-say').dataset.tip = [groupSays(task, team, taskSessions.length), attnWords(attnOf(), { all: true })].filter(Boolean).join(' · '); }; tip();

      const nameSpan = header.querySelector('.folder-path');
      if (nameSpan) {
        nameSpan.addEventListener('dblclick', async (e) => {
          e.stopPropagation();
          const newName = await showInputDialog({ title: tr('Rename Task Group'), label: tr('Title'), value: task.title, confirmText: tr('Rename'), validate: titleFits });
          if (newName && newName.trim() && newName.trim() !== task.title) this._taskUpdate(task.id, { title: newName.trim() });
        });
        nameSpan.title = tr('Double-click to rename');
      }

      const plusBtn = document.createElement('button');
      plusBtn.className = 'folder-add-btn';
      plusBtn.textContent = '+';
      plusBtn.title = tr('New session in this task') + (this._folderPaths(task)[0] ? ` (${this._folderLabel(this._folderPaths(task)[0])})` : '');   // B-06de: another machine's row says its machine by name («<name>: /path»), never `host::/path`
      plusBtn.onclick = (e) => {
        e.stopPropagation();
        // Reuse the normal dialog PRE-FILLED (user confirms all params):
        // cwd defaults to the first auto-include folder, task pre-selected.
        this._openGroupSession(task);   // B-06de: its machine too — a gone machine refused by name
      };
      header.appendChild(plusBtn);

      const detailBtn = document.createElement('button');
      detailBtn.className = 'folder-add-btn';
      detailBtn.innerHTML = ICON_DETAIL;
      detailBtn.title = team ? tr('Open the team') : tr('Task Group details (objective, backlog, activity log)');
      detailBtn.onclick = (e) => { e.stopPropagation(); if (team) this.app.openTeam?.(task.id); else this.app.openTaskDetail(task.id); };
      header.appendChild(detailBtn);

      const resumeAllBtn = document.createElement('button');
      resumeAllBtn.className = 'folder-add-btn';
      resumeAllBtn.textContent = '▶';
      resumeAllBtn.title = tr('Resume all sessions in "{title}"', { title: task.title });
      resumeAllBtn.onclick = (e) => {
        e.stopPropagation();
        // lane resume-all-paced (L1): the live members attached and the tmux ones opened at once; the STOPPED ones resumed ONE AT A
        // TIME, each when the previous one's create has ended — never every create in one synchronous loop (resume-pacer.js); the first as the
        // press, every later one quiet (M2: it takes neither the focus nor the desktop on show)
        pressResumeGroup(this.app, taskSessions, { nameOf: (s) => nameOfConv(this, s, { own: true }) });   // a throw inside the pace is said, never an unhandled rejection
      };
      header.appendChild(resumeAllBtn);

      header.addEventListener('contextmenu', (e) => {
        e.preventDefault(); e.stopPropagation();
        this._showTaskContextMenu(e.clientX, e.clientY, task.id);
      });

      const _setupTaskDrop = (el, id = task.id, header = groupEl.querySelector('.folder-header')) => this._dropsInto(el, id, header);
      groupEl.appendChild(header); _setupTaskDrop(groupEl);

      header.onclick = (e) => {
        if (e.target.closest('.folder-add-btn')) return;
        this._toggleCollapse(groupEl, collapseKey);
      };

      const sessionsDiv = document.createElement('div');
      sessionsDiv.className = 'folder-sessions';
      const rows = [...own, ...older];   // row B-16eb: …and who was started here and is not in it, last
      const inOrder = () => { own.splice(0, own.length, ...rows.slice(0, own.length)); taskSessions.splice(0, taskSessions.length, ...teams.flatMap((f) => f.all), ...own); };   // ▶ starts them as they are drawn
      this._ordered(sessionsDiv, rows, { n: own.length, then: inOrder });

      if (rows.length === 0 && !teams.length) {
        const empty = document.createElement('div'); empty.className = 'empty-hint';
        empty.textContent = this._narrow?.filter && members.size ? tr('No matches') : tr('No sessions in this task');   // (drawn for its name, and a filter leaves nobody of it)
        sessionsDiv.appendChild(empty);
      } else if (rows.length) {
        this._observeFolder(groupEl, sessionsDiv, rows, { showCwd: true, group: task.id });
      }
      if (teams.length) { const box = document.createElement('div'); box.className = 'folder-teams'; for (const f of teams) box.appendChild(this._teamBlock(f, { drop: _setupTaskDrop, then: inOrder })); groupEl.appendChild(box); }   // row B-5418

      groupEl.append(sessionsDiv);
      this.listEl.appendChild(groupEl);
    }

    // Untagged
    const untagged = sessions.filter(s => !assignedIds.has(this._memberKey(s)));
    if (untagged.length > 0) {
      const groupEl = document.createElement('div'); groupEl.className = 'folder-group';
      const collapseKey = 'group:__ungrouped__';
      groupEl._collapseKey = collapseKey; // for highlightSession to expand on jump
      if (this._collapsedFolders.has(collapseKey)) groupEl.classList.add('collapsed');
      const header = document.createElement('div'); header.className = 'folder-header';
      header.innerHTML = `<span class="folder-chevron">▼</span><span class="folder-path" style="direction:ltr;font-style:italic">${tr('Untagged')}</span><span class="folder-count">${untagged.length}</span>`;
      header.onclick = () => this._toggleCollapse(groupEl, collapseKey);
      const sessionsDiv = document.createElement('div'); sessionsDiv.className = 'folder-sessions';
      this._sortSessions(untagged); this._ordered(sessionsDiv, untagged);
      this._observeFolder(groupEl, sessionsDiv, untagged, { showCwd: true });
      groupEl.append(header, sessionsDiv);
      this.listEl.appendChild(groupEl);
    }
    const none = !this.listEl.querySelector('.folder-group'); if (hidden.length || (this._narrow && none)) this._narrowFoot(hidden, { none });
  };

  // ── Mobile (two-level drill, same as folders) ──

  // Mobile Tasks tab: the same Groups | Tasks sub-views as desktop. Groups =
  // the two-level drill-down; Tasks = the SAME flat urgency-sorted Task View
  // renderer as desktop (cards are the shared renderer, already touch-ready).
  proto._renderMobileTaskBoard = function(sessions) {
    this.listEl.appendChild(this._buildBoardViewTabs());
    if (this._boardView === 'tasks') { this._renderTaskViewFlat(sessions); return; }
    this._renderMobileTaskList(sessions);
  };

  proto._renderMobileTaskList = function(sessions) {
    const MOBILE_ICON_TASK = '<svg class="mobile-folder-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="12" height="12" rx="1.5"/><path d="M5 6h6M5 9h6M5 12h3"/></svg>';
    const assignedIds = new Set();
    const { blocks, inside } = blocksOf(this._taskBoardOrder()), hidden = [];   // row B-5418
    for (const task of blocks) {
      const team = isTeam(task), { teams, own, all: taskSessions, names, shown } = this._blockNow(task, team ? [task] : inside.get(task.id) || [], sessions);
      for (const id of names) assignedIds.add(id); if (!shown) { hidden.push(task); continue; }   // (as on the wide board)
      const attn = this._attentionOf([...(team ? [] : [task]), ...teams.map((f) => f.team)], this._narrow ? taskSessions : sessions, !!this._narrow);
      const card = document.createElement('div'); card.className = 'mobile-folder-card';
      const waits = attnWords(attn); card.innerHTML = MOBILE_ICON_TASK + `<span class="mobile-folder-path">${task.muted ? muteBell(muteWords()) : ''}${escHtml(task.title)}</span>${waits ? `<span class="task-attn-badge${attn.still ? ' still' : ''}">${escHtml(waits)}</span>` : ''}`
        + `<span class="mobile-folder-meta">${escHtml(groupSays(task, team && !waits, taskSessions.length))}</span>`
        + `<span class="mobile-folder-arrow">›</span>`;
      const atWork = this._busyMark(taskSessions, { words: true }); card.querySelector('.mobile-folder-meta').append(atWork); atWork._now();
      card.onclick = () => { this._mobileDrilldown = { type: 'group', key: task.id, label: task.title }; this._renderMobileTaskDetail(task.title, own, sessions, task.id); };
      // Long-press — same task menu as desktop's header right-click
      card.addEventListener('contextmenu', (e) => {
        e.preventDefault(); e.stopPropagation();
        this._showTaskContextMenu(e.clientX, e.clientY, task.id);
      });
      this.listEl.appendChild(card);
    }
    // Untagged: list ACTIVE ones only — since 2.47 the tasks tab gets the
    // UNFILTERED session list (thousands of stopped) and the mobile drill-down
    // has no pagination; rendering them all would freeze the phone.
    const untaggedAll = sessions.filter(s => !assignedIds.has(this._memberKey(s)));
    const untagged = untaggedAll.filter(s => s.status === 'live' || s.status === 'tmux');
    const untaggedStopped = untaggedAll.length - untagged.length;
    if (untagged.length > 0 || untaggedStopped > 0) {
      const card = document.createElement('div'); card.className = 'mobile-folder-card';
      card.innerHTML = MOBILE_ICON_TASK
        + `<span class="mobile-folder-path" style="font-style:italic">${tr('Untagged')}</span>`
        + `<span class="mobile-folder-meta">${tr('{n} active', { n: untagged.length })}${untaggedStopped ? ' · ' + tr('{n} stopped (see Folders)', { n: untaggedStopped }) : ''}</span>`
        + `<span class="mobile-folder-arrow">›</span>`;
      card.onclick = () => { this._mobileDrilldown = { type: 'group', key: '__ungrouped__' }; this._renderMobileTaskDetail(tr('Untagged'), untagged, sessions); };
      this.listEl.appendChild(card);
    }
    const none = !this.listEl.querySelector('.mobile-folder-card'); if (hidden.length || (this._narrow && none)) this._narrowFoot(hidden, { none });
  };

  proto._renderMobileTaskDetail = function(title, taskSessions, allSessions, group = null) {
    this.listEl.innerHTML = ''; this._orders = [];
    this._lastRenderView = this._viewKey();   // a tap draws it outside _render: the next render keeps its place (row B-0add)
    this._appendStaleHint?.(); // a frozen list says so here too (the sweep's -cure r4: the phone's task-group view wiped it)
    const back = document.createElement('div'); back.className = 'mobile-folder-back';
    back.innerHTML = `<span class="mobile-folder-back-arrow">‹</span> <span>${tr('All Task Groups')}</span>`;
    back.onclick = () => { this._mobileDrilldown = null; this._render(); }; // full re-render restores the sub-tab bar
    this.listEl.appendChild(back);
    const titleRow = document.createElement('div'); titleRow.className = 'mobile-folder-title';
    titleRow.innerHTML = `<span>${escHtml(title)}</span>`;
    this.listEl.appendChild(titleRow);
    const task = group ? this._taskById(group) : null, now = task ? this._blockNow(task, this._teamsIn(task), allSessions) : null, teams = now ? now.teams : []; if (now) taskSessions = now.own;   // row B-5418: a team's are drawn as a team, and there alone
    for (const f of teams) this.listEl.appendChild(this._teamBlock(f));
    this._sortSessions(taskSessions); this._ordered(this.listEl, taskSessions);
    const older = now ? now.older : [];   // row B-16eb: who was started here and is not in it, last
    for (const s of [...taskSessions, ...older]) this.listEl.appendChild(this._buildSessionCard(s, { showCwd: true, group })); if (now && !now.shown) this._narrowFoot();
  };
}
