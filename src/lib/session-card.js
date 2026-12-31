import { personChange, personPut } from './person-input.js'; // B-b589: a box that commits on change commits only what a person put there
import { agoText, escHtml, copyText, createPopover, showConfirmDialog, showContextMenu, uiScale, optionHome } from './utils.js';
import { t as tr, tc } from './i18n.js';
import { markRescue, noteOwnRescue, endOwnRescue, rescueOutcomeWords } from './rescue-marks.js';   // 主开发 r10125 (iii): «Rescuing» on every page's card
import { staleTip } from './stale-words.js'; // B-5278 (r951): a machine that replied is never called unreachable
import { stampAt as when, clockOf, stampAt as whenAt } from './page-time.js'; // lane ui-language: the ONE formatter of a time / number a person reads
import { reportLine, wholeReport } from './cli-models-words.js';
import { agoText as agoWords } from './user-todos-row.js'; // the model menus' own relative-time words: one line, one spelling
import { valueWord, modelOptions, rowsElsewhere } from './value-words.js'; // lane ui-language: the board status's stored values in words (the walk's task-groups-19 / -23)
import { registerCommand, registerMenuItem, menuItems } from './contributions.js';
import { SESSION_STATE_META, SESSION_URGENCY_META } from './sidebar-tasks.js';
import { shownStateOf, activityOf, waitKeyOf, TERMINAL_STATE_META } from './terminal-says-view.js'; // row B-1c52: what a row shows, a terminal's own word included
import { UI_ICONS } from './icons.js';
import { muteBell, muteWords } from './mute-marks.js'; // 主开发 r19459: a muted conversation's struck bell
import { shownText } from './record-clear-ui.js'; // "Clear content…": a cleared status reason is worded in this device's language
import { sessionDisplayName } from '../session-name.js'; // lane session-title-record: THE name ladder
import { defaultArgsSay } from './mode-args-said.js'; // row B-4492: the default extra args name a permission mode too
import { browserFactWords } from '../browser-fact.js'; // lane S2: THE browser fact's words (the card's chip prints them)
import { chipWords as stoppedChipWords } from '../stopped-by.js'; // lane auto-resume-bulk: WHY it stopped — the card's mark («因用量停止 · 重置 14:00»)
import { savedMode as startsIn, byHandOf } from '../saved-mode.js'; // PURE CJS (row B-4e07): the mode a conversation starts in, a plan that stands beside the saved one first
import { stashHintChip } from './stash-strip.js'; // 2026-09-27: "N waiting" — what waits for this agent's next turn (the stash fact)
import { stoppedWhyOf, keptAccountOf } from './stopped-why.js'; // lane dead-socket-keeps-chat-meta: a stopped row says WHY (its process ended while the server was down)
import { createBackendIcon, createAgentKindIcon, createModeBackendIcon, getBackendMeta, getAgentKindMeta, getAgentRoleLabel, getAgentRoleShortLabel, getSessionKey, backendFeatureCaps, forkCannotBeMade, settingsPrefixFor, billingRow, effortDoorViewFor, effortPopoverRow, effortLabel, uiRow, accountBound } from './agent-meta.js';
import { wayBackOf, windowOf, windowRowOf, enterRow } from './resume-pacer.js';   // B-fb3d (r16717): the way back into a terminal's program that a paired machine still holds
import { heldAccountNote, modelStaysNote } from './resume-account-bar.js'; // r11177 K1: THE note of a conversation that lives under one account · row B-206b: …of a model that does not go along
import { badgeTail } from './account-tails.js'; // B-ba7d: the badge carries no key tail — the person's read does (by account id)
const stopClock = (ms, now) => whenAt(ms, { now });   // the stop mark's time through the ONE formatter (page-time)
import { wakeGrantDoor, waitingWords } from './wake-grant-rows.js'; // the manager design's piece 7: the person's grant rows in the Terminate confirm; an ended row's «n notices are waiting»

/** THE SESSION STATUS CHIP of a card (agent-set via vibespace-status / user-set / seen by VibeSpace) — state color + urgency marks; click to adjust
 *  (overrides are relayed to the agent). Drawn with the card, and again in place when a terminal's own word moves (sidebar _saysMoved) or the session's status does (`_statusNow`) → the chip */
export function paintStateChip(card, s, state) {
  const stateChip = card.querySelector('.session-card-row .sess-state-chip');
  const st = state.getSessionStatus?.(s);
  const isLive = s.status === 'live' || s.status === 'tmux';
  const waiting = isLive && !!(state._waitingSet?.().has(waitKeyOf(s)));
  // Synthesize a display state so EVERY live session shows one at a glance: agent-declared wins; else a window that blinks for the person ⇒ needs-input,
  // otherwise a live chat reads as "working". Row B-1c52: a terminal shows its program's own word, «waits for you» over a declared one while it stands, and
  // "running" where nothing is known. Non-live shows nothing here (the connection badge already says stopped/external).
  // STALE DECAY (shownOf): a stopped session's declared working/needs-input describes a process that no longer runs — drop it. Result-like
  // states (done/review/blocked) persist on stopped cards but render dashed like derived ones.
  const shown = shownStateOf(s, { status: st, blinks: waiting }), dstate = shown ? shown.state : null;
  card._says = s.webuiMode === 'terminal' ? (s.says ? `${s.says.is}:${s.says.kind || ''}` : '') : undefined;
  const staleResult = !isLive && !!dstate;
  // Urgency defaults to 'normal' once a session has ANY state — so every such
  // card carries an urgency for its background tint (#4/#5); the agent/user can
  // still raise it. data-urgency drives the card background color.
  const urg = st?.urgency || (dstate ? 'normal' : null);
  if (urg && dstate) card.dataset.urgency = urg; else delete card.dataset.urgency;
  if (!dstate) { stateChip.style.display = 'none'; stateChip.textContent = ''; delete stateChip.dataset.tip; stateChip.className = 'sess-state-chip'; stateChip.onclick = null; }   // (its word was taken back, and the reason with it)
  if (dstate) {
    const meta = SESSION_STATE_META[dstate] || TERMINAL_STATE_META[dstate] || { label: dstate || tr('status'), color: 'var(--text-dim)' };
    const mark = SESSION_URGENCY_META[st?.urgency]?.mark || '';
    const derived = shown.derived; // synthesized by VibeSpace, not agent/user-declared
    const label = meta.label + (mark ? ' ' + mark : '');
    stateChip.style.display = '';
    stateChip.style.setProperty('--chip-color', meta.color);
    // Icon + text: the text shows on a wide sidebar, the icon-only when narrow
    // (container query). data-tip gives the instant tooltip in icon mode.
    stateChip.innerHTML = `<span class="chip-icon">${meta.icon || ''}</span><span class="chip-text">${escHtml(label)}</span>`;
    stateChip.classList.toggle('sess-state-derived', derived || staleResult);
    const declaredWords = st?.state ? `${tr('state: {state}', { state: (SESSION_STATE_META[st.state] || {}).label || st.state })}${st.urgency ? tr(' · urgency: {urgency}', { urgency: valueWord('urgency', st.urgency, tr) }) : ''}${st.reason ? ' — ' + shownText(st, st.reason) : ''}${staleResult ? tr(' (set before the session stopped)') : ''}${tr(' (set by {who}; click to change)', { who: st.setBy === 'agent' ? tr('the agent') : tr('you') })}` : '';
    stateChip.dataset.tip = derived
      ? tr('{state} — {activity} (observed by VibeSpace; the agent can set its own state with vibespace-status). Click to set manually.', { state: meta.label, activity: activityOf(shown) || (waiting ? tr('finished, waiting for you') : tr('active')) }) + (declaredWords ? ' · ' + declaredWords : '')
      : declaredWords;
    stateChip.classList.toggle('sess-state-urgent', st?.urgency === 'urgent' && !card._muted);   // (a muted one: its colour, never the pulse)
    stateChip.onclick = (e) => { e.stopPropagation(); state._showSessionStatusPopover?.(stateChip, s); };
  }
  return stateChip;
}

/** Inline SVG icon helper — returns an HTML string for a 12x12 stroked icon */
const _s = (d, fill = false) => `<svg style="width:12px;height:12px;vertical-align:-2px" viewBox="0 0 16 16" fill="${fill ? 'currentColor' : 'none'}" stroke="${fill ? 'none' : 'currentColor'}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg">${d}</svg>`;
const ICON = {
  starOn:    _s('<path d="M8 1.5l2 4.2 4.5.6-3.3 3.1.8 4.6L8 11.5l-4 2.5.8-4.6L1.5 6.3 6 5.7z"/>', true),
  starOff:   _s('<path d="M8 1.5l2 4.2 4.5.6-3.3 3.1.8 4.6L8 11.5l-4 2.5.8-4.6L1.5 6.3 6 5.7z"/>'),
  archive:   _s('<path d="M2 4h12M3 4v8a1 1 0 001 1h8a1 1 0 001-1V4"/><path d="M6.5 8h3"/>'),
  unarchive: _s('<path d="M2 4h12M3 4v8a1 1 0 001 1h8a1 1 0 001-1V4"/><path d="M8 7v4M6 9l2-2 2 2"/>'),
  rename:    _s('<path d="M11.5 1.5l3 3L5 14H2v-3z"/>'),
  find:      _s('<circle cx="7" cy="7" r="4"/><path d="M10 10l4 4"/>'),
  chat:      _s('<path d="M2 3a2 2 0 012-2h8a2 2 0 012 2v6a2 2 0 01-2 2H6l-4 3V3z"/>'),
  history:   _s('<circle cx="8" cy="8" r="6"/><path d="M8 4v4l3 1.5"/>'),
  terminal:  _s('<rect x="1.5" y="2.5" width="13" height="11" rx="1.5"/><path d="M4.5 7l2 2-2 2M8.5 11h3"/>'),
  terminate: _s('<path d="M4 4l8 8M12 4l-8 8"/>'),
  goto:      _s('<path d="M5 1l7 7-7 7"/>'),
  move:      _s('<path d="M8 1v14M1 8h14M8 1L6 3M8 1l2 2M8 15l-2-2M8 15l2-2M1 8l2-2M1 8l2 2M15 8l-2-2M15 8l-2 2"/>'),
  fork:      _s('<path d="M8 2v6M8 8c-3 0-4 2-4 4M8 8c3 0 4 2 4 4"/><circle cx="4" cy="13" r="1.5"/><circle cx="12" cy="13" r="1.5"/><circle cx="8" cy="2" r="1.5"/>'),
};

/** A ROW's resume / view options — ONE definition (the card's menu, and a link of the scheme's «Resume here» / «Read its history»,
 *  lane login-request-card piece 1): remote rows resume and view ON their host; a live keeper session is ADOPTED (B-4058). */
export function agentOptsOf(s) {
  return {
    backend: s.backend || 'claude',
    backendSessionId: s.backendSessionId || s.sessionId,
    hostId: s.host || undefined, // remote sessions resume/view ON their host
    keeperSid: s.keeperSid || undefined, // live remote keeper session — resume ADOPTS it (B-4058)
    heldSid: wayBackOf(s) || undefined, // a terminal's program its paired machine still holds — «Resume in Terminal» goes back into it (B-fb3d)
    chatSid: wayBackOf(s, 'chatSid') || undefined, // …and a chat's program that still runs on its machine — «Resume in Chat» goes back into it
    agentKind: s.agentKind || 'primary',
    agentRole: s.agentRole || '',
    agentNickname: s.agentNickname || '',
    sourceKind: s.sourceKind || '',
    parentThreadId: s.parentThreadId || null,
  };
}

/**
 * Render the detail groups section inside a session card.
 * @param {HTMLElement} container - DOM container for groups
 * @param {object|string} sessionRef
 * @param {boolean} clickToCopy
 * @param {object} state - sidebar instance (for _getSessionTasks, _showTaskBindPopover, _taskBind, _taskUnbind)
 */
// ── SESSION COMMANDS + the 'session-card' MENU (contributions registry,
//    Plugin Ph1). The verbs are `session.*` commands over ctx.s (the sidebar
//    session object) so the window title-bar menu (taskbar.js) and a plugin
//    can reuse them; the card's right-click menu is the registrations below,
//    rendered by menuItems('session-card', ctx) in the hand-built order
//    (scripts/test-contributions.mjs diffs it against a verbatim copy of the
//    pre-registry builder — byte-identical labels/separators/submenus).
//    ctx = { app, state (the sidebar), settings, s, card, event, displayName,
//    customName, originalName, onRename, agentOpts }.
//    Keep this block self-contained (the gate suite extracts + replays it):
//    it closes over registerCommand, registerMenuItem, tr, backendFeatureCaps,
//    copyText, showConfirmDialog, forkCannotBeMade, windowOf, windowRowOf, enterRow only. ──

export function registerSessionCardMenu() {
  const M = 'session-card';
  const live = (c) => c.s.status === 'live' && !!c.s.webuiId;
  const stopped = (c) => c.s.status === 'stopped';
  const wayBack = (c, of = 'heldSid') => !!(c.agentOpts && c.agentOpts[of]);   // B-fb3d: it runs on its paired machine, and this card leads back into it, a terminal by «Resume in Terminal» alone, a chat by «Resume in Chat» alone: the other one is a start
  const resumeWith = (c, mode) => {
    const cfgA = c.state.getSessionConfig?.(c.s) || {};
    // r11177 K1: a conversation that lives under one account (`c.heldBy`) is handed no pick — it resumes where its files are
    return c.app.resumeSession(c.s.sessionId, c.s.cwd, c.customName || c.s.name, { mode, accountId: c.heldBy ? undefined : (cfgA.account || undefined), ...c.agentOpts });
  };
  // verbs (session.* — shared with the window menu where the semantics are identical)
  registerCommand({ id: 'session.focusWindow', title: () => tr('Focus window'), run: (c) => (c.s.runsIn ? enterRow(c.app, c.s, c.displayName) : c.app.attachSession(c.s.webuiId, c.s.webuiName || c.displayName, c.s.cwd, { mode: c.s.webuiMode, ...c.agentOpts })) });
  // one-click Terminate+Resume (owner UX 2.369.8 — the entry used to
  // support only terminate-then-hunt-then-resume); also 'Resume session' on a
  // dead window's title menu (dead sessions skip straight to resume)
  registerCommand({ id: 'session.restart', title: (c) => ((c?.s?.standing && c.s.webuiMode !== 'chat') || c?.s?.unspoken ? tr('Restart (begins a new conversation)') : tr('Restart (Terminate + Resume)')), run: (c) => c.app.restartConversationInPlace(c.s) });
  registerCommand({ id: 'session.viewTmux', title: () => tr('View (tmux)'), run: (c) => c.app.attachTmuxSession(c.s.tmuxTarget, c.displayName, c.s.cwd) });
  registerCommand({ id: 'session.resumeChat', title: () => tr('Resume in Chat'), run: (c) => resumeWith(c, 'chat') });
  registerCommand({ id: 'session.resumeTerminal', title: () => tr('Resume in Terminal'), run: (c) => resumeWith(c, 'terminal') });
  registerCommand({ id: 'session.viewHistory', title: () => tr('View History'), run: (c) => c.app.viewSession(c.s.sessionId, c.s.cwd, c.customName || c.s.name, { ...c.agentOpts }) });
  // FORK'S CONDITION LIVES ON THE COMMAND (lane think-tools-phone, 主开发 2026-11-17 — the owner: «另外右键菜单我怎么找不到fork»): the
  // harness can fork, and never an external process. Every menu that offers session.fork (this card's, the window's —
  // src/lib/taskbar.js) shows it under this ONE condition, so the two menus cannot disagree about when a fork is possible.
  registerCommand({ id: 'session.fork', title: () => tr('Fork…'), run: (c) => c.app.forkSession(c.s), when: (c) => !!backendFeatureCaps(c.s.backend || 'claude').fork && c.s.status !== 'external' && !forkCannotBeMade(c.s, c.app) });
  // S9 remainder (c): a shell the OpenCode SERVE owns, in this conversation's
  // own directory. Local machine only — the serve streams its ptys over a
  // loopback websocket, so a remote conversation's terminal is the host's own
  // (that is what "Resume in Terminal" / the file explorer already give).
  registerCommand({ id: 'session.opencodeTerminal', title: () => tr('Open terminal in this session'), run: (c) => c.app.openOpencodeTerminal(c.s) });
  registerCommand({ id: 'session.toggleStar', title: (c) => (c.state.isStarred(c.s) ? tr('Unstar') : tr('Star')), run: (c) => c.state.toggleStar(c.s) });
  // 主开发 r19459 (the owner's wish): no blink and no pop-up when its turn is over; a question keeps its still point and its place in For you. A fork before its first word is still its source
  registerCommand({ id: 'session.toggleMute', title: (c) => { c.mutes = !c.app.mutes?.isMuted(c.s); return c.mutes ? tr('Mute this conversation') : tr('Unmute this conversation'); }, run: (c) => c.app.mutes.mute(c.s, c.mutes),   // (a press does what its row said, whatever another screen did meanwhile)
    when: (c) => !!c.app.mutes && !c.s.early?.fork });
  registerCommand({ id: 'session.toggleArchive', title: (c) => (c.state.isArchived(c.s) ? tr('Unarchive') : tr('Archive')), run: (c) => c.state.toggleArchive(c.s), when: (c) => !c.s.early?.fork });
  registerCommand({ id: 'session.rename', title: () => tr('Rename…'), run: (c) => c.onRename(c.s, c.originalName) });
  registerCommand({ id: 'session.setStatus', title: () => tr('Set status…'), run: (c) => c.state._showSessionStatusPopover?.(c.card, c.s) });
  registerCommand({ id: 'session.copyId', title: () => tr('Copy session ID'), run: (c) => copyText(c.s.sessionId || '') });
  registerCommand({ id: 'session.copyPath', title: () => tr('Copy path'), run: (c) => copyText(c.s.cwd || '') });
  // Host-aware: a remote session's cwd opens in the explorer ON its host
  registerCommand({ id: 'session.openCwd', title: () => tr('Open working directory'), run: (c) => c.app.openFileExplorer(c.s.cwd, { host: c.s.host || undefined, attended: true }) });   // B-23e5 (a): a person's command
  registerCommand({ id: 'session.findWindow', title: () => tr('Find window'), run: (c) => c.app.flashWindow(windowOf(c.s)) });
  registerCommand({ id: 'session.goToWindow', title: () => tr('Go to window'), run: (c) => c.app.goToWindow(windowOf(c.s)) });
  registerCommand({ id: 'session.moveWindow', title: () => tr('Move window…'), run: (c) => c.app.moveSessionWindow(windowOf(c.s)) });
  // Billing switch straight from the card — on phones there are no window
  // title bars, so the title-bar identity badge (the desktop entry point)
  // doesn't exist; this menu is the universal path.
  registerCommand({ id: 'session.switchBilling', title: () => tr('Switch billing…'), run: (c) => c.app.showBillingSwitcher(c.s, { x: c.event.clientX, y: c.event.clientY }) });
  // agent browser P1 (§3.2.5): the pin's ONE entry point — the same class of
  // act as the billing switch (change an identity this session runs under);
  // shown only when the client holds a profile digest (the feature is on)
  registerCommand({ id: 'session.pinBrowser', title: () => tr('Agent browser profile…'), run: (c) => c.app.showBrowserProfilePicker(c.s, { x: c.event.clientX, y: c.event.clientY }) });
  // agent browser P2 (§4.4): the live view of this session's browser — one
  // window, N viewers on one upstream; shown for a live local session with a key
  registerCommand({ id: 'session.browserLive', title: () => tr('Agent browser — live view'), run: (c) => c.app.openBrowserLive({ sessionId: c.s.webuiId }) });
  // agent browser P3 (§4.3): an EXPLICIT handback from the card — shown only
  // while the live fact says a human drives one of this session's browsers
  registerCommand({ id: 'session.browserHandback', title: () => tr('Hand the agent browser back'), run: (c) => c.app.browserHandback?.(c.s.webuiId) });
  // transcript rescue (2.360.0, owner request after the 79928a2b 38MB
  // poisoning): stubs oversized records in place (full backup) so a
  // conversation whose resume dies / history blanks comes back
  registerCommand({
    id: 'session.rescueTranscript', title: () => tr('Rescue transcript…'),
    run: async (c) => {
      const s = c.s;
      const { showConfirmDialog, fetchJson: fj, showToast: toast } = await import('./utils.js');
      const okGo = await showConfirmDialog({ title: tr('Rescue this conversation?'), message: tr('Scans the transcript for oversized broken records (giant image pastes etc.), replaces them with small stubs and keeps a full backup next to the file. Use when resume keeps dying or the history opens blank.'), confirmText: tr('Rescue') });
      if (!okGo) return;
      // 主开发 r10125 (iii): the card says «Rescuing» at once (the rescue runs off the hub's loop and takes its time, the hub alive)
      noteOwnRescue(s.sessionId);
      const r = await fj('/api/session-rescue', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sessionId: s.sessionId, cwd: s.cwd, backend: s.backend || 'claude' }) });
      // a reply that never arrived is SAID (the release read its first field off null: a TypeError, and the person was told nothing);
      // the hub's sessions answer then tells its end here too
      if (!r) { endOwnRescue(s.sessionId, false); toast(tr('The rescue\'s answer did not arrive — the hub may still be rescuing; its end shows on this conversation\'s card'), { type: 'error' }); return; }
      endOwnRescue(s.sessionId, r.code !== 'rescue-running', { marked: r.marked !== false, since: Number.isFinite(r.since) ? r.since : null });   // r11055 F2: bound by its reply's mark   // a press refused because another runs: that one's end is told when it ends; r10792 R2: refused before any mark — nothing kept
      if (r.error) { toast(r.code === 'transcript-is-a-copy' ? tr('This conversation is on a paired machine; what is here is a copy of it. Rescue it on that machine.') : r.error, { type: 'error' }); return; }
      // row B-54e3 (主开发 r9237 (c)): a record past the line bound is removed whole, never read — the toast says it (rescue-marks.js: one set of words for every page)
      const w = rescueOutcomeWords({ ok: true, ...r });
      toast(w.say, { duration: 9000 });
    },
  });
  registerCommand({ id: 'session.properties', title: () => tr('Properties…'), run: (c) => c.app.openSessionProps(c.s) });
  // unit what-it-may-use (the owner, 2026-11-17): ONE command opens Properties at «What it may use» — every door, by what
  registerCommand({ id: 'session.mayUse', title: () => tr('What it may use…'), run: (c) => c.app.openSessionProps(c.s, { section: 'may-use' }) });
  registerCommand({ id: 'session.locate', title: () => tr('Locate in sidebar'), run: (c) => c.app.locateSessionInSidebar(c.s.early?.fork ? `webui:${c.s.webuiId}` : c.s.sessionId) });   // row B-34bd: a waiting fork by its own name: it shows its source's id
  registerCommand({
    id: 'session.terminate', title: () => tr('Terminate'),
    run: async (c) => {
      const s = c.s;
      const wg = await wakeGrantDoor(windowRowOf(c.app, s));   // piece 7: the jobs and schedules it owns, each with the person's grant to resume it later (none owned ⇒ today's confirm)
      const ok = await showConfirmDialog({ title: tr('Terminate Session'), message: tr('Terminate session "{name}"? The running agent process will be killed.', { name: c.displayName }), confirmText: tr('Terminate'), danger: true, extra: wg ? wg.node : null });
      if (!ok) return;
      if (wg) await wg.save();   // the grants first: a schedule that fires right after the end reads them
      if (windowOf(s)) c.app.endConversation(windowOf(s), undefined, { endTree: true });   // B-70f9 ②: a person's Terminate — the kill, then the notice of its running jobs · B-c134: it ends the background tree
      else if (s.pid) { c.app.killPid(s.pid, s.host, s.pidStart); c.app.noticeOwnedJobs?.([s.sessionId]); }
    },
  });
  // row B-5418: A CHAT THAT RUNS HERE LEADS A NEW TEAM, from its own card: the form of a new team opens with it as the lead, in the group it is in. One that is of a team already is offered none: a conversation is of one team alone
  registerCommand({
    id: 'session.leadTeam', title: () => tr('Let it lead a new team…'), when: (c) => !!c.state._teamsOpen && c.s.status === 'live' && !!c.s.webuiId && c.s.webuiMode === 'chat' && !c.s.host && !c.s.early?.fork && !c.state._inTeam?.(c.s),
    run: (c) => c.app.showNewSessionDialog({ team: true, lead: c.state._memberKey(c.s), taskIds: (c.state._getSessionTaskGroups?.(c.s) || []).map((g) => g.id) }),
  });
  // ── the card's right-click menu, group by group (explicit separators) ──
  // 0_primary: open / resume / history / fork
  // the regular class (lane duo-build-1, SPEC-v3 §2.3): a tap on the row IS the window's focus — no window verbs in its menu
  const wmVerbs = (c) => c.app._vc !== 'regular';
  registerMenuItem({ menu: M, group: '0_primary', order: 10, command: 'session.focusWindow', when: (c) => c.s.status === 'live' && !!windowOf(c.s) && wmVerbs(c) });
  registerMenuItem({ menu: M, group: '0_primary', order: 20, command: 'session.restart', when: live, label: (c, title) => '⟳ ' + title });
  registerMenuItem({ menu: M, group: '0_primary', order: 10, command: 'session.viewTmux', when: (c) => c.s.status === 'tmux' });
  registerMenuItem({ menu: M, group: '0_primary', order: 10, command: 'session.resumeChat', when: (c) => stopped(c) || wayBack(c, 'chatSid') });
  registerMenuItem({ menu: M, group: '0_primary', order: 20, command: 'session.resumeTerminal', when: (c) => stopped(c) || wayBack(c) });
  registerMenuItem({ menu: M, group: '0_primary', order: 30, command: 'session.viewHistory' });
  registerMenuItem({ menu: M, group: '0_primary', order: 40, command: 'session.fork' });   // its condition: the command's own (above)
  registerMenuItem({ menu: M, group: '0_primary', order: 50, command: 'session.opencodeTerminal', when: (c) => (c.s.backend || 'claude') === 'opencode' && !c.s.host });
  // 1_state: star / archive / rename / status / task groups
  registerMenuItem({ menu: M, group: '1_state', order: 0, separator: true });
  registerMenuItem({ menu: M, group: '1_state', order: 10, command: 'session.toggleStar' });
  registerMenuItem({ menu: M, group: '1_state', order: 15, command: 'session.toggleMute' });
  registerMenuItem({ menu: M, group: '1_state', order: 20, command: 'session.toggleArchive' });
  registerMenuItem({ menu: M, group: '1_state', order: 30, command: 'session.rename' });
  registerMenuItem({ menu: M, group: '1_state', order: 40, command: 'session.setStatus' });
  const activeGroups = (c) => (c.state._tasks || []).filter((t) => !t.archived && !(t.led && t.led.making));   // (row B-5418: a team that is still being made is nobody's to join)
  registerMenuItem({
    menu: M, group: '1_state', order: 50, id: 'session-card/task-groups', label: () => tr('Task Groups'),
    children: (c) => { // an empty list drops the submenu (registry rule) — the legacy `if (groups.length)`
      const explicitIds = new Set((c.state._getSessionTasks?.(c.s) || []).map((t) => t.id));
      const folderIds = new Set((c.state._getSessionTaskGroups?.(c.s) || []).map((t) => t.id));
      return activeGroups(c).map((t) => ({
        label: (explicitIds.has(t.id) ? '✓ ' : folderIds.has(t.id) ? '◇ ' : ' ') + t.title + (!explicitIds.has(t.id) && folderIds.has(t.id) ? tr(' (folder)') : ''),
        action: () => { explicitIds.has(t.id) || folderIds.has(t.id) ? c.state._taskUnbind(t.id, c.s) : c.state._taskBind(t.id, c.s); },   // row B-34bd: one that is in by a folder is taken out too
      }));
    },
  });
  registerMenuItem({ menu: M, group: '1_state', order: 60, command: 'session.leadTeam' });   // its condition: the command's own
  // 2_locate: ids / paths / window
  registerMenuItem({ menu: M, group: '2_locate', order: 0, separator: true });
  registerMenuItem({ menu: M, group: '2_locate', order: 10, command: 'session.copyId' });
  registerMenuItem({ menu: M, group: '2_locate', order: 20, command: 'session.copyPath' });
  registerMenuItem({ menu: M, group: '2_locate', order: 30, command: 'session.openCwd', when: (c) => !!c.s.cwd });
  registerMenuItem({ menu: M, group: '2_locate', order: 40, command: 'session.findWindow', when: (c) => !!windowOf(c.s) && wmVerbs(c) });
  registerMenuItem({ menu: M, group: '2_locate', order: 50, command: 'session.goToWindow', when: (c) => !!windowOf(c.s) && wmVerbs(c) });
  registerMenuItem({ menu: M, group: '2_locate', order: 60, command: 'session.moveWindow', when: (c) => !!windowOf(c.s) && !c.app.isMobile });
  // 3_admin: billing / rescue / properties / terminate
  registerMenuItem({ menu: M, group: '3_admin', order: 0, separator: true });
  registerMenuItem({ menu: M, group: '3_admin', order: 10, command: 'session.switchBilling', when: (c) => !c.s.runsIn && backendFeatureCaps(c.s.backend || 'claude').accounts });   // row B-8c35: a switch restarts the window, which holds the conversation before this one: that one's row offers it
  registerMenuItem({ menu: M, group: '3_admin', order: 15, command: 'session.pinBrowser', when: (c) => !!(c.app && c.app._browserProfiles && Array.isArray(c.app._browserProfiles.profiles)) && c.s.status === 'live' && !!c.s.webuiId && !c.s.host });
  registerMenuItem({ menu: M, group: '3_admin', order: 16, command: 'session.browserLive', when: (c) => !!(c.app && c.app._browserProfiles) && c.s.status === 'live' && !!c.s.webuiId && !!c.s.browserKey && !c.s.host });
  registerMenuItem({ menu: M, group: '3_admin', order: 17, command: 'session.browserHandback', when: (c) => c.s.status === 'live' && !!c.s.webuiId && !!c.s.browserKey && !c.s.host && c.s.browserInput === 'user' });
  registerMenuItem({ menu: M, group: '3_admin', order: 20, command: 'session.rescueTranscript', when: (c) => stopped(c) && !c.s.host });
  registerMenuItem({ menu: M, group: '3_admin', order: 30, command: 'session.properties' });
  registerMenuItem({ menu: M, group: '3_admin', order: 31, command: 'session.mayUse' });
  registerMenuItem({ menu: M, group: '3_admin', order: 40, command: 'session.terminate', when: (c) => c.s.status !== 'stopped', style: 'color: var(--red, #e55)' });
}
registerSessionCardMenu();
// end registerSessionCardMenu (scripts/test-contributions.mjs extracts the block above)

function renderDetailGroups(container, sessionRef, clickToCopy, state) {
  container.innerHTML = '';
  const explicit = state._getSessionTasks(sessionRef);
  const explicitIds = new Set(explicit.map(t => t.id));
  // Show ALL groups this session belongs to — explicit tag AND auto-include
  // folder match (folder ones marked: this popover ticks the tags; the card's menu takes one out that is in by a folder).
  const allGroups = state._getSessionTaskGroups ? state._getSessionTaskGroups(sessionRef) : explicit;
  const summary = allGroups.length
    ? allGroups.map(t => explicitIds.has(t.id) ? t.title : t.title + tr(' (folder)')).join(', ')
    : tr('None');

  const row = document.createElement('div');
  row.className = 'session-detail-row';
  const lbl = document.createElement('span'); lbl.className = 'session-detail-label'; lbl.textContent = tr('Task Groups');
  const val = document.createElement('span'); val.className = 'session-detail-value';
  val.style.cssText = 'flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap';
  val.textContent = summary;
  if (clickToCopy) {
    val.classList.add('session-detail-copyable');
    val.title = tr('Click to copy');
    val.onclick = (e) => {
      e.stopPropagation();
      // copyText handles non-HTTPS contexts (navigator.clipboard is undefined
      // over HTTP — the bare property access threw synchronously here)
      copyText(summary);
      const orig = val.textContent; val.textContent = tr('Copied!');
      setTimeout(() => { val.textContent = orig; }, 800);
    };
  }
  row.append(lbl, val);
  const btn = document.createElement('button');
  btn.className = 'session-detail-btn';
  btn.textContent = '\u25be';
  btn.style.cssText = 'padding:1px 6px;font-size:10px;min-width:0';
  btn.onclick = (e) => {
    e.stopPropagation();
    const taskIds = new Set(state._getSessionTasks(sessionRef).map(t => t.id));
    state._showTaskBindPopover(btn,
      (task) => taskIds.has(task.id),
      (task, checked) => (checked ? state._taskBind(task.id, sessionRef) : state._taskUnbind(task.id, sessionRef)));
  };
  row.appendChild(btn);
  container.appendChild(row);
}

/**
 * Render a session card element.
 * @param {object} s - session data object
 * @param {object} opts
 * @param {object} opts.state - sidebar instance (isStarred, isArchived, getCustomName, getSessionMode, toggleStar, toggleArchive, etc.)
 * @param {object} opts.app - App instance (attachSession, resumeSession, etc.)
 * @param {object} opts.settings - SettingsManager
 * @param {string|null} opts.expandedCardId - currently expanded card ID
 * @param {function} opts.onExpandToggle - callback(sessionId) when expand toggled
 * @param {function} opts.onRename - callback(session, originalName) for rename
 * @param {object|null} opts.startLine - row B-16eb: { kind, text, tip?, add? }, how the conversation's start stands in the group it is drawn under; opts.onStartAdd: that press
 * @param {object|null} opts.standLine - row B-0848: the same shape: a terminal whose program went on, the conversation it runs or the one it left (window-standing-view.js rowWords); opts.onStandPress: its press
 * @param {object|null} opts.ticksLine - row B-604a: the same shape: what was ticked at its start and is not given (start-ticks-ui.js offeredLine); opts.onTicksPress: its press
 * @param {string} opts.called - row B-5418: what its team calls a member that has no name of its own (team-model.js calledOf), in the place of its folder's
 * @returns {HTMLElement}
 */
/** r11177 K1: the conversation's row as the list holds it NOW (a card's `s` is the row of its last render) */
function heldRowOf(app, s) {
  const be = s.backend || 'claude', id = s.backendSessionId || s.sessionId;
  return (app?.sidebar?._allSessions || []).find((x) => (x.backend || 'claude') === be && (x.backendSessionId || x.sessionId) === id) || null;
}
/** what a command of a conversation (session.*) is handed, for a row that is pressed elsewhere than on its card (row B-5418: a team's page) */
export function rowContext(app, s) {
  const state = app.sidebar, customName = state.getCustomName(s), originalName = sessionDisplayName(s, '');
  return { app, state, settings: app.settings, s, displayName: customName || originalName, customName, originalName, onRename: (x, name) => state.renameSession(x, name), agentOpts: agentOptsOf(s), heldBy: heldAccountOfRow(app, s) };
}
/** the mark of what it is billed to → html, '' where it has none */
function billMark(s) {
  // Billing identity: EVERY API-billed session gets the amber key —
  // whether via an env key OR a console global login at spawn — so
  // sessions that keep burning API money after a subscription
  // re-login stay visible. Subscription = quiet (no badge).
  const a = s.auth;
  if (!a) return '';
  // A NAMED subscription account shows which one it bills (so you never
  // burn the wrong plan); the plain CLI global login stays quiet.
  if (a.source === 'subscription') {
    if (!a.name) return '';
    // Compact: crown SVG + just the first character of the name (full
    // name in the tooltip). No emoji.
    const CROWN = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 12.5h11M3 12.5L2 4.5l3.2 2.6L8 3l2.8 4.1L14 4.5l-1 8z"/></svg>';
    const first = [...String(a.name)][0] || '';
    return `<span class="session-card-badge badge-sub" data-tip="${escHtml(tr('Subscription — {name}', { name: a.name }))}">${CROWN}${escHtml(first)}</span>`;
  }
  const KEY = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="5" cy="8" r="3"/><path d="M8 8h6.5M12 8v2.5M14.5 8v2"/></svg>';
  if (a.source === 'api-key' || a.source === 'api-console' || a.source === 'api-other') {
    const who = a.source === 'api-console' ? tr('Console login')
      : a.name ? `${a.name}${badgeTail(a) ? ' (…' + badgeTail(a) + ')' : ''}` : (a.detail || tr('API key'));
    return `<span class="session-card-badge badge-account" data-tip="${escHtml(tr('API billing (pay per use) — {who}', { who }))}${a.guessed ? escHtml(tr(' · estimated from the login state at spawn')) : ''}">${KEY}</span>`;
  }
  if (a.source === 'unknown' && (s.status === 'live' || s.status === 'tmux')) {
    return `<span class="session-card-badge badge-account badge-account-unknown" data-tip="${tr('Billing identity unknown (started before tracking — could be subscription or API)')}">${KEY}?</span>`;
  }
  return '';
}
/** its agent's steps, while some are left → html, '' where there is nothing to say */
const stepsMark = (s) => (s.todo && s.todo.total > 0 && s.todo.done < s.todo.total ? `<span class="session-todo-pill" data-tip="${escHtml(s.todo.current ? tr('Now: {step}', { step: s.todo.current }) : tr('Agent steps'))} ${tr('({done}/{total} done)', { done: s.todo.done, total: s.todo.total })}"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2 4.5l1.2 1.2L5.5 3.4M2 9.5l1.2 1.2 2.3-2.3M8 4.5h6M8 9.5h6M8 13h4"/></svg>${s.todo.done}/${s.todo.total}</span>` : '');

/** r11177 K1: the account a conversation of an account-bound harness on THIS machine lives under (its row's holder) → id | undefined */
function heldAccountOfRow(app, s) {
  const be = s.backend || 'claude';
  return accountBound(be) && !s.host ? keptAccountOf(app?.sidebar?._allSessions, be, s.backendSessionId || s.sessionId) : undefined;
}

export function renderSessionCard(s, { state, app, settings, expandedCardId, onExpandToggle, onRename, showCwd, called = '', startLine = null, onStartAdd = null, standLine = null, onStandPress = null, ticksLine = null, onTicksPress = null }) {
  const card = document.createElement('div'); card.className = 'session-item-card';
  card._sessionId = s.sessionId; // Store for highlight lookup
  card._forkName = s.early?.fork ? `webui:${s.webuiId}` : null;   // row B-34bd: what Locate looks for on a waiting fork's card
  card._webuiId = s.webuiId || null; // the live session's id — the sidebar patches the "N waiting" hint in place by it
  card._row = s; // whose it is: a status word is written on it in place (sidebar-status.js)
  card._muted = !!app.mutes?.quiet(s);   // 主开发 r19459: by its own mark, its Task Group's or its desktop's
  card.draggable = true;
  card.addEventListener('dragstart', (e) => {
    e.dataTransfer.setData('application/x-session-id', s.sessionId);
    const sessionKey = getSessionKey(s);
    if (sessionKey) e.dataTransfer.setData('application/x-session-key', sessionKey);
    if (s.webuiId) e.dataTransfer.setData('application/x-webui-id', s.webuiId);   // row B-34bd: a drop on a group names the live session (_taskBind)
    if (s.webuiId && s.early?.fork) e.dataTransfer.setData('application/x-waiting-fork', '1');   // …and that the key is its source's
    e.dataTransfer.effectAllowed = 'link';
  });
  const isArchived = state.isArchived(s);
  if (isArchived) card.classList.add('archived');
  if (expandedCardId === s.sessionId) card.classList.add('expanded');
  const date = new Date(s.startedAt);
  const customName = state.getCustomName(s);
  // THE name ladder (src/session-name.js): a GIVEN live name (lane peer-card-sender) › the CLI's own title (lane
  // session-title-record) › the first message › … — the user's rename (customName) outranks all of them
  const originalName = sessionDisplayName(s, '');
  const displayName = customName || called || originalName;
  const backendMeta = getBackendMeta(s.backend || 'claude');
  const agentKindMeta = getAgentKindMeta(s.agentKind || 'primary');
  const agentRoleLabel = getAgentRoleLabel(s.agentRole);
  const agentRoleShort = getAgentRoleShortLabel(s.agentRole);
  const showAgentKind = (s.agentKind || 'primary') !== 'primary';
  const agentOpts = agentOptsOf(s);

  const badgeMap = {
    live:     { cls: 'badge-live', text: tr('LIVE') },
    tmux:     { cls: 'badge-tmux', text: tr('TMUX') },
    external: { cls: 'badge-external', text: tr('EXTERNAL') },
    stopped:  { cls: 'badge-stopped', text: tr('STOPPED') },
  };
  const badge = badgeMap[s.status] || badgeMap.stopped;

  const starred = state.isStarred(s);
  // Compact row: star archive mode/backend icon name status expand
  // Two rows. Row 1: a connection-status DOT (LIVE/STOPPED/… as a colored dot
  // left of the name) + name + tag badges (role, config gear, host, and the
  // session-status chip — text on a wide sidebar, icon-only when narrow via a
  // container query). Row 2 (task board only, via showCwd): the session's own
  // cwd, left-truncated. Left control icons center across the rows.
  const cwdText = s.cwd ? escHtml(s.cwd.replace(/^\/home\/[^/]+/, '~')) : '';
  // B-318f (主开发 r8920 (2); 主开发 r8995, B-318f's full round (b)): ONE visible mark of an end, the sub-line below — «Ending…» while this
  // page's press waits or the hub's end runs, «Ended, not proven gone» for as long as the hub keeps a row it could not prove gone (the
  // active list's `ending` fact); the connection label stays the connection's
  const endingWords = s.status === 'stopped' ? ''
    : app?._endingIds?.has?.(s.webuiId) || s.ending === 'ending' ? tr('Ending…')
    : s.ending === 'not-proven-gone' ? tr('Ended, not proven gone') : '';
  const connLabel = s.status === 'stopped' && s.liveness === 'unknown' ? tr('Stopped (still checking)') // B-f64b: codex's liveness walk has not answered yet
    : { live: tr('LIVE'), tmux: tr('TMUX'), external: tr('External'), stopped: tr('Stopped') }[s.status] || tr('Stopped');
  let bill = billMark(s), steps = stepsMark(s), startedNow = null, staleNow = null;   // (written again in place: `_factsNow`)
  card.innerHTML = `<div class="session-card-row">
    <div class="session-card-lines">
      <div class="session-card-main">
        ${app.mutes?.isMuted(s) ? muteBell(muteWords()) : ''}<span class="session-card-name">${escHtml(displayName)}</span>
        ${agentRoleShort ? `<span class="session-card-badge badge-agent-role" data-tip="${escHtml(agentRoleLabel)}">${escHtml(agentRoleShort)}</span>` : ''}
        ${bill}
        ${s.hostName ? `<span class="session-host-badge" data-tip="Remote session on ${escHtml(s.hostName)}">${escHtml(s.hostName)}</span>` : ''}
        ${s.worktree ? `<span class="session-card-badge badge-worktree" data-tip="${escHtml(s.worktreePath
            ? tr('Running in its own git worktree: {path}', { path: s.worktreePath })
            : tr('Running in its own git worktree (the CLI has not reported the path yet)'))}">${UI_ICONS.worktree}</span>` : ''}
        ${steps}
        <span class="sess-state-chip" style="display:none"></span>
      </div>
      ${showCwd && cwdText ? `<div class="session-card-sub"><span class="session-card-cwd" data-tip="${escHtml(s.cwd)}">${cwdText}</span></div>` : ''}
      ${stoppedWhyOf(s) ? `<div class="session-card-sub session-card-why" data-stop-reason="${escHtml(s.stopReason)}">${escHtml(stoppedWhyOf(s))}</div>` : ''}
      ${s.status === 'stopped' && s.moving === true ? `<div class="session-card-sub session-card-moving">${escHtml(tr('Move not finished'))}</div>` : ''}
      ${s.status === 'stopped' && s.waiting && waitingWords(s.waiting, when) ? `<div class="session-card-sub session-card-waiting">${escHtml(waitingWords(s.waiting, when))}</div>` : ''}
      ${endingWords ? `<div class="session-card-sub session-card-ending">${escHtml(endingWords)}</div>` : ''}
    </div>
  </div>`;
  const row = card.querySelector('.session-card-row');
  // row B-16eb: HOW ITS START IN THE GROUP IT IS DRAWN UNDER STANDS (sidebar-tasks _startLineOf) — one line; where it was not added, the one press that adds it
  for (const [says, press] of [[startLine, onStartAdd], [standLine, onStandPress], [ticksLine, onTicksPress]]) if (says) {
    const line = document.createElement('div'), words = document.createElement('span');
    line.className = 'session-card-sub session-card-start'; line.dataset.start = says.kind;
    words.className = 'session-card-start-words'; words.textContent = says.text; if (says.tip) words.dataset.tip = says.tip;
    line.appendChild(words);
    if (says.add) {
      const add = document.createElement('button');
      add.type = 'button'; add.className = 'session-card-start-add'; add.textContent = says.add;
      add.onclick = (e) => { e.stopPropagation(); press?.(); };
      add.ondblclick = (e) => e.stopPropagation();   // two quick presses never open the card's window
      line.appendChild(add);
    }
    card.querySelector('.session-card-lines')?.appendChild(line);
  }
  const stateChip = paintStateChip(card, s, state);
  // Transport truth chip (2.219.1, real confusion): a remote session whose
  // LOCAL wrapper is alive but whose host machine is unreachable showed a
  // plain LIVE card — it looked conversable while every input just queued.
  // The amber dashed chip says what's actually happening; input still queues
  // and flushes when the host returns (the wrapper's reconnect semantics).
  if (s.remoteState && (s.status === 'live' || s.status === 'tmux')) {
    const rchip = document.createElement('span');
    rchip.className = 'sess-state-chip sess-state-derived sess-remote-chip';
    rchip.style.setProperty('--chip-color', 'var(--yellow)'); // theme var only (§17) — every theme defines --yellow, so the old literal fallback was dead as well as illegal
    if (s.remoteState === 'vault-locked') {
      // lane vault-e2e-password-fix-r2 (verify RED-2): the link WAITS for the vault — a state with its door, never "unreachable"
      rchip.classList.add('sess-vault-wait-chip');
      rchip.innerHTML = `<span class="chip-icon">${UI_ICONS.lock || ''}</span><span class="chip-text">${escHtml(tr('waiting for the vault to be unlocked'))}</span>`;
      rchip.dataset.tip = tr('This session waits for the vault — unlock it with the second password (Unlock… at the top of the page; For you names what is waiting on it); it reconnects by itself and nothing is lost.');
      rchip.addEventListener('click', (e) => { e.stopPropagation(); window.dispatchEvent(new CustomEvent('vs-vault-door')); });
    } else if (s.remoteState === 'files-reading') {
      // lane hub-loop-stalls unit 2 of (g) (主开发 r6456): a survivor LISTED while its files are still read (a slow disk past the start's
      // cap) — the record-unread road's listing (never opened, Stop ends it), registered in full by itself once its read lands
      rchip.innerHTML = `<span class="chip-icon">${UI_ICONS.refresh || ''}</span><span class="chip-text">${escHtml(tr('its files are still being read'))}</span>`;   // r6695 (7): one of the page's own drawn icons
      rchip.dataset.tip = tr('This conversation keeps running. VibeSpace is still reading its files from the data folder, so it is not opened here yet; it opens by itself once its files are read. Stop ends it.');
    } else if (s.remoteState === 'may-run') {
      // B-0bd4 U2 (主开发 r7574 (b)): the keeper could not prove the CLI's process on its machine — it may still run there; the wrapper
      // is ending (never «host unreachable», never running): the stopped row says it whole once its record is kept
      rchip.innerHTML = `<span class="chip-icon">${UI_ICONS.alert || ''}</span><span class="chip-text">${escHtml(tr('not stopped — may still run there'))}</span>`;
      rchip.dataset.tip = tr("Not stopped: this conversation's agent CLI may still be running on its machine — look there among its processes (for example with «ps -ef»), and only if one is this conversation's agent CLI, end it. Then press Resume again.");
    } else if (s.remoteState === 'record-unread') {
      // r3245 (1): a live conversation whose record could not be read at the hub's start — LISTED by its socket's name, never opened
      // here (its attach is refused by name, its words saying why); Stop ends it (r3749: words of its own, the record's, not «status»)
      rchip.innerHTML = `<span class="chip-icon">${UI_ICONS.alert || ''}</span><span class="chip-text">${escHtml(tr('its record could not be read'))}</span>`;
      rchip.dataset.tip = tr('This conversation keeps running, but its record could not be read when VibeSpace started, so it is not opened here. It opens after the next start once its record reads. Stop ends it.');
    } else {
      // row B-0577: `agent-held` = that machine's Hub automation list holds its agent's start back: no dropped link, and a message starts it (the chat's chip says the same: src/lib/chat-status-bar.js)
      const held = s.remoteState === 'agent-held';
      rchip.innerHTML = `<span class="chip-icon">${held ? UI_ICONS.alert || '' : '⟳'}</span><span class="chip-text">${escHtml(held ? tr('not reached · Hub automation') : tr('host unreachable'))}</span>`;
      rchip.dataset.tip = held ? tr('This conversation is not reached: VibeSpace’s agent does not run on that machine now, and the machine’s Hub automation does not let VibeSpace start it by itself. A message you send in this conversation starts it.')
        : tr('The machine this session runs on is unreachable — the connection retries automatically; messages you send are queued and delivered when it returns.');
    }
    stateChip.after(rchip);
  }
  // WHY IT STOPPED (lane auto-resume-bulk, .349 — a fleet power user, 2026-10-23: dozens of conversations stopped on
  // usage walls the same day, and nothing on the list said which). A session a usage wall or an overloaded model
  // stopped wears the mark until it RUNS again (the server clears the fact then) — on a LINE of its own under the
  // card's path, so the words survive a narrow sidebar (the row's chips go icon-only below 190 px, and an hourglass
  // alone says nothing): «因用量停止 · 重置 14:00» / «模型过载 · 停于 13:42» (PURE src/stopped-by.js chipWords), and
  // beside it its auto-resume state «自动继续：开/关» — a click flips it through the chat chip's own road (ws
  // `auto-resume` + the resume carrier). SVG icons (the icon law), escaped text.
  const stopF = s.stoppedBy && typeof s.stoppedBy === 'object' && s.webuiId ? s.stoppedBy : null;
  const stopW = stopF ? stoppedChipWords(stopF, tr, { autoResumeOn: stopF.autoResume === true ? true : stopF.autoResume === false ? false : null, waiting: stopF.waiting || false, clock: stopClock }) : null;
  if (stopW) {
    const line = document.createElement('div');
    line.className = `session-card-stop ${stopW.cls}`;
    const wchip = document.createElement('span');
    wchip.className = `sess-stopped-chip ${stopW.cls}`;
    wchip.innerHTML = `<span class="chip-icon">${UI_ICONS.hourglass || ''}</span><span class="chip-text">${escHtml(stopW.text)}</span>`;
    wchip.dataset.tip = stopW.tip;
    line.appendChild(wchip);
    if (stopW.toggle) {
      const tchip = document.createElement('button');   // a control: focus + keyboard (a span took neither)
      tchip.type = 'button';
      const paintToggle = (on) => {
        tchip.className = 'sess-stopped-autoresume' + (on ? ' on' : '');
        tchip.setAttribute('aria-pressed', on ? 'true' : 'false');
        const words = stoppedChipWords(stopF, tr, { autoResumeOn: on, waiting: on ? (stopF.waiting || false) : null, clock: stopClock });
        tchip.innerHTML = `<span class="chip-icon">${UI_ICONS.autoContinue || ''}</span><span class="chip-text">${escHtml(words.toggle)}</span>`;
        tchip.dataset.tip = on ? (stopF.held ? tr('Auto-continue is on, but the record of waiting continues could not be read — this session does not continue by itself until it reads; open it to continue')   // r3004 / r3104
            : stopF.lost ? tr('The record of waiting continues was damaged; its damaged bytes are kept beside it as {copy}. If this session was waiting to continue, it does not continue by itself: open it to continue, or mend its file by hand and restart VibeSpace.', { copy: String(stopF.lost) })
            : stopF.waiting === 'timed' ? tr('Auto-continue is on: this session continues by itself when its limit resets — click to turn it off')
            : stopF.waiting === 'early' ? tr('Auto-continue is on, but this reset is too far to wait for — the session continues only if the limit clears early — click to turn it off')
            : tr('Auto-continue is on for the next limit; this session is not waiting for this one (its reset has passed or is too far) — open it to continue'))
          : tr('Auto-continue is off: this session waits for you — click to have it continue by itself when its limit resets');
      };
      paintToggle(stopF.autoResume === true);
      tchip.onclick = (e) => {
        e.stopPropagation();
        const on = !(stopF.autoResume === true);
        try { app?.ws?.send({ type: 'auto-resume', sessionId: s.webuiId, enabled: on }); } catch { }
        try { state.setSessionConfig?.(s, { ...(state.getSessionConfig?.(s) || {}), autoResume: on }); } catch { } // survives the next resume, like the chat chip
        stopF.autoResume = on;
        const ahead = Number(stopF.resetsAt) - Date.now();   // what the server arms (auto-resume.js setEnabled — a wait within its bound, else a watch); the next list restates it
        const bound = Number(stopF.waitBoundMs) || 0;   // the SERVER's waiting bound (statusFor maxWaitMs) — none known ⇒ no timed promise
        stopF.waiting = !on || !(ahead > 0) || stopF.held ? false : bound && ahead <= bound ? 'timed' : (stopF.bucket ? 'early' : false);   // r3004: held — no wait is kept by itself
        paintToggle(on);
      };
      line.appendChild(tchip);
    }
    row.querySelector('.session-card-lines')?.appendChild(line);
  }
  // GIT CHIP (design-unknown-records, 2026-09-21): the last `vcs_state_changed`
  // fact the CLI announced — "push · fix/x" — a session FACT, never a card in
  // the flow. SVG icon (the icon law); every string is harness-authored ⇒ escaped.
  if (s.vcs && typeof s.vcs === 'object' && s.vcs.kind) {
    const gchip = document.createElement('span');
    gchip.className = 'sess-state-chip sess-state-derived sess-vcs-chip';
    gchip.style.setProperty('--chip-color', 'var(--text-dim)');
    const label = s.vcs.branch ? `${s.vcs.kind} · ${s.vcs.branch}` : s.vcs.kind;
    gchip.innerHTML = `<span class="chip-icon">${UI_ICONS.forkBranch || ''}</span><span class="chip-text">${escHtml(label)}</span>`;
    gchip.dataset.tip = tr('Last git event the agent reported: {kind}{branch}{when}', { kind: s.vcs.kind, branch: s.vcs.branch ? ' on ' + s.vcs.branch : '', when: s.vcs.at ? ' · ' + clockOf(s.vcs.at) : '' });
    stateChip?.after(gchip);
  }
  // WHAT WAITS (2026-09-27, the owner: "我在界面里完全看不到'有消息在 queue'这件事情"): "N waiting" — notices held for
  // this agent's next turn (the stash fact); the tooltip names them; kept current in place by patchStashHints
  const stashChip = (s.status === 'live' || s.status === 'tmux') && s.webuiId ? stashHintChip(s.stash) : null;
  if (stashChip) stateChip?.after(stashChip);
  // AGENT BROWSER CHIP (lane H, 2026-09-25 — the owner watched an agent's
  // ephemeral browser start and nothing said so): shown while a browser of this
  // session runs (`browserFact.live`). lane S2: its words are THE browser fact's
  // (src/browser-fact.js) — the same line the status-bar chip, the live view and
  // Session Properties print; amber when the pin and the browser in use differ.
  // Click = the live view. Escaped; SVG icon (the icon law).
  const bfact = s.browserFact && typeof s.browserFact === 'object' ? s.browserFact : null;
  if (bfact && bfact.live && (s.status === 'live' || s.status === 'tmux') && s.webuiId) {
    const bw = browserFactWords(bfact, tr);
    const bchip = document.createElement('span');
    bchip.className = 'sess-state-chip sess-state-derived sess-browser-chip' + (bw.amber ? ' amber' : '');
    bchip.style.setProperty('--chip-color', bw.amber ? 'var(--yellow, #e5c07b)' : 'var(--accent)');
    const btext = tr('Agent browser') + ' · ' + bw.line;
    bchip.innerHTML = `<span class="chip-icon">${UI_ICONS.browserLive || ''}</span><span class="chip-text">${escHtml(btext)}</span>`;
    bchip.dataset.tip = tr('{what} is running — click for the live view', { what: tr('Agent browser') + ' · ' + bw.name }) + '\n' + bw.tooltip;
    bchip.onclick = (e) => { e.stopPropagation(); app?.openBrowserLive?.({ sessionId: s.webuiId }); };
    stateChip?.after(bchip);
  }
  // PR CHIPS: every change this session published ("PR #608") — an ESCAPED link
  // the user may click; never auto-opened, never fetched (the CLI itself calls
  // the url unverified). The transcript's pr-link row and the live record are
  // the same fact, keyed by url.
  if (Array.isArray(s.prLinks) && s.prLinks.length) {
    for (const pr of s.prLinks.slice(-3)) {
      if (!pr || typeof pr.url !== 'string' || !/^https?:\/\//i.test(pr.url)) continue;
      const a = document.createElement('a');
      a.className = 'sess-state-chip sess-state-derived sess-pr-chip';
      a.href = pr.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
      a.style.setProperty('--chip-color', 'var(--accent)');
      a.innerHTML = `<span class="chip-icon">${UI_ICONS.pullRequest || ''}</span><span class="chip-text">${escHtml(pr.identifier ? '#' + pr.identifier : tr('change'))}${pr.action ? ' · ' + escHtml(pr.action) : ''}</span>`;
      a.dataset.tip = `${pr.repo ? pr.repo + ' ' : ''}${pr.url}`;
      a.onclick = (e) => e.stopPropagation(); // a link, not a card select
      stateChip?.after(a);
    }
  }
  // LAST-KNOWN discovery chip: the server serves a previous scan tagged
  // {stale, staleAt} when the machine is unreachable, and the sidebar rendered
  // it identically to fresh discovery — an hours-old 'external' card implies a
  // live remote process that may have exited long ago.
  if (s.stale) {
    const schip = document.createElement('span');
    schip.className = 'sess-state-chip sess-state-derived sess-stale-chip';
    schip.style.setProperty('--chip-color', 'var(--yellow, #e5c07b)');
    const label = () => (s.staleAt ? tr('last known · {ago}', { ago: agoText(s.staleAt) }) : tr('last known'));
    schip.innerHTML = `<span class="chip-icon">⚠</span><span class="chip-text">${escHtml(label())}</span>`;
    staleNow = () => { schip.lastElementChild.textContent = label(); };
    // B-5278 (r908 (4), r951): the words by the row's reason — a machine that answered is never «unreachable» (stale-words.js)
    schip.dataset.tip = staleTip(s.staleWhy, tr);
    stateChip?.after(schip);
  }
  // Custom config marker: shown when this session has persisted model/effort/permission overrides
  // Custom-config indicator = BOTTOM-LEFT corner dot on the backend icon
  // (2.224.1, user-directed — the row pill cost ~20px for a pure indicator;
  // the icon's corners now carry conn (top-right), mode (bottom-right) and
  // config (bottom-left), details in the dot's tooltip).
  const updateCfgBadge = () => {
    const cfg = state.getSessionConfig?.(s) || {};
    const acctLabel = cfg.account === 'subscription' ? tr('Subscription')
      : cfg.account ? ((app._accounts?.accounts || []).find(a => a.id === cfg.account)?.name || cfg.account) : null;
    const its = { ...cfg, permission: startsIn(cfg) }, parts = ['model', 'effort', 'permission'].filter(k => its[k]).map(k => `${k}: ${its[k]}`);
    if (acctLabel) parts.push(`account: ${acctLabel}`);
    let dot = card.querySelector('.config-corner-dot');
    if (!parts.length) { dot?.remove(); return; }
    if (!dot) {
      const iconEl = card.querySelector('.conn-host-icon');
      if (!iconEl) return;
      dot = document.createElement('span');
      dot.className = 'config-corner-dot';
      iconEl.appendChild(dot);
    }
    // details live in the icon's hover legend (no per-dot tooltip — a 6px
    // hover target inside the icon double-fired with the legend)
  };
  // Structural narrow-width optimization (2.224.0, user-directed design):
  // the two side-by-side left buttons cost ~44px of EVERY card. They now
  // STACK VERTICALLY in a ~14px column (visible as before — no hover hiding;
  // the card is already two lines tall in cwd mode, and a hair taller
  // otherwise), and the connection status merges into the backend icon as a
  // corner dot (see below) — together freeing ~37px for the title.
  const sideCol = document.createElement('div');
  sideCol.className = 'session-side-controls';
  const starBtn = document.createElement('button');
  starBtn.className = 'session-inline-btn' + (starred ? ' starred' : '');
  starBtn.innerHTML = starred ? ICON.starOn : ICON.starOff;
  starBtn.title = starred ? tr('Unstar') : tr('Star');
  starBtn.onclick = (e) => { e.stopPropagation(); state.toggleStar(s); };
  sideCol.appendChild(starBtn);
  row.insertBefore(sideCol, row.firstChild);
  // Archive button (inline, always visible). In manage mode it becomes a
  // MARK toggle — same position, so entering manage mode doesn't reshuffle
  // the controls the user already knows.
  const manageKey = state._markKeyOf(s);
  const mark = state._manageMode ? (state._manageMarks?.get(manageKey) || {}) : null;
  const archBtn = document.createElement('button');
  if (mark) {
    archBtn.className = 'session-inline-btn session-mark-toggle' + (mark.archive ? ' mark-on' : '');
    archBtn.innerHTML = isArchived ? ICON.unarchive : ICON.archive;
    archBtn.title = isArchived ? tr('Mark to unarchive') : tr('Mark to archive');
    archBtn.onclick = (e) => { e.stopPropagation(); state._toggleManageMark(manageKey, 'archive'); };
  } else {
    archBtn.className = 'session-inline-btn' + (isArchived ? ' archived' : '');
    archBtn.innerHTML = isArchived ? ICON.unarchive : ICON.archive;
    archBtn.title = isArchived ? tr('Unarchive') : tr('Archive');
    archBtn.onclick = (e) => { e.stopPropagation(); state.toggleArchive(s); };
  }
  if (!s.early?.fork) sideCol.appendChild(archBtn);   // row B-34bd: the archive is kept by a conversation's id, and a waiting fork's is its source's
  // Manage mode: a terminate-mark button right next to archive (running only)
  if (mark && s.status !== 'stopped') {
    const termMark = document.createElement('button');
    termMark.className = 'session-inline-btn session-mark-toggle session-term-mark' + (mark.terminate ? ' mark-on' : '');
    termMark.innerHTML = ICON.terminate;
    termMark.title = tr('Mark to terminate');
    termMark.onclick = (e) => { e.stopPropagation(); state._toggleManageMark(manageKey, 'terminate'); };
    row.insertBefore(termMark, row.children[2]);
  }
  if (mark && (mark.terminate || mark.archive)) card.classList.add('manage-marked');
  // Composite icon: mode shape (chat/terminal) + backend logo inside
  // For live sessions with known mode: composite icon before name
  // For stopped/external: plain backend icon before name
  // Connection status rides the ICON as a top-right corner dot (user-directed
  // merge — the standalone 7px dot + gap leaves the row; the mode badge
  // already proved the corner-badge pattern at bottom-right). The icon's
  // tooltip carries the status label the dot used to hold.
  {
    // Mode corner for EVERY card (2.226.1, real report "stopped的角标显示都不全"):
    // live webui sessions show their RUNNING mode; tmux/external run in a real
    // terminal so 'terminal' is the honest label; stopped cards show the mode
    // the Resume button will USE (persisted per-session toggle, else the
    // session.defaultMode setting) — same sources as the resume split button.
    // Non-live sources get .mode-implied (badge slightly dimmed).
    const iconMode = s.webuiMode
      || ((s.status === 'tmux' || s.status === 'external') ? 'terminal' : null)
      || (s.status === 'stopped' ? (state.getSessionMode?.(s) || settings?.get('session.defaultMode') || 'terminal') : null);
    const iconEl = iconMode
      ? createModeBackendIcon(s.backend || 'claude', iconMode, {
          className: 'session-composite-icon',
          title: `${backendMeta.label} ${iconMode === 'chat' ? tr('Chat') : tr('Terminal')} · ${connLabel}`,
        })
      : createBackendIcon(s.backend || 'claude', {
          className: 'session-backend-icon',
          title: `${backendMeta.label} · ${connLabel}`,
        });
    iconEl.classList.add('conn-host-icon');
    if (iconMode && !s.webuiMode) iconEl.classList.add('mode-implied');
    if (s.status && s.status !== 'stopped') { // stopped = default state, no dot (a dim smudge on most cards read as a render glitch)
      const cd = document.createElement('span');
      cd.className = 'conn-corner-dot';
      cd.dataset.status = s.status;
      iconEl.appendChild(cd);
    }
    row.insertBefore(iconEl, row.querySelector('.session-card-lines'));

    // Icon LEGEND popover (user request): the icon now packs FOUR dimensions
    // (backend identity + mode + connection + custom config) into 14px —
    // hovering it opens a structured mini panel decoding THIS session's
    // corner badges, replacing the native title / scattered dot tooltips.
    iconEl.removeAttribute('title');
    let legendTimer = null;
    const removeLegend = () => { document.querySelector('.icon-legend-pop')?.remove(); };
    iconEl.addEventListener('mouseenter', () => {
      clearTimeout(legendTimer);
      legendTimer = setTimeout(() => {
        removeLegend();
        const cfg = state.getSessionConfig?.(s) || {};
        const cfgParts = [cfg.model, cfg.effort, startsIn(cfg)].filter(Boolean);
        if (cfg.account) cfgParts.push(cfg.account === 'subscription' ? tr('Subscription') : ((app._accounts?.accounts || []).find(a => a.id === cfg.account)?.name || cfg.account));
        const dot = (color, dim) => `<span class="ilp-dot" style="background:${color};${dim ? 'opacity:.45' : ''}"></span>`;
        const connColor = (s.status === 'live' || s.status === 'tmux') ? 'var(--green)' : s.status === 'external' ? 'var(--yellow, #e5c07b)' : 'var(--text-dim)';
        const rows = [];
        rows.push(`<div class="ilp-row"><span class="ilp-glyph">${iconEl.querySelector('svg')?.outerHTML || ''}</span><span>${escHtml(backendMeta.label)}</span></div>`);
        if (iconMode) rows.push(`<div class="ilp-row"><span class="ilp-glyph ilp-corner br"></span><span>${escHtml(s.status === 'stopped' ? tr('Mode (on resume)') : tr('Mode'))}: ${escHtml(iconMode === 'chat' ? tr('Chat') : tr('Terminal'))}</span></div>`);
        rows.push(`<div class="ilp-row"><span class="ilp-glyph ilp-corner tr">${s.status === 'stopped' ? '' : dot(connColor)}</span><span>${escHtml(tr('Connection'))}: ${escHtml(connLabel)}</span></div>`);
        if (cfgParts.length) rows.push(`<div class="ilp-row"><span class="ilp-glyph ilp-corner bl">${dot('var(--magenta, #c678dd)')}</span><span>${escHtml(tr('Custom config'))}: ${escHtml(cfgParts.join(' · '))}</span></div>`);
        const pop = document.createElement('div');
        pop.className = 'icon-legend-pop';
        pop.innerHTML = rows.join('');
        document.body.appendChild(pop);
        const r = iconEl.getBoundingClientRect();
        const pr = pop.getBoundingClientRect();
        pop.style.left = (Math.max(4, Math.min(r.left, window.innerWidth - pr.width - 4)) / uiScale()) + 'px';
        pop.style.top = ((r.bottom + 6 + pr.height > window.innerHeight ? r.top - pr.height - 6 : r.bottom + 6) / uiScale()) + 'px';
        const kill = () => { removeLegend(); document.removeEventListener('pointerdown', kill, true); document.removeEventListener('scroll', kill, true); };
        document.addEventListener('pointerdown', kill, true);
        document.addEventListener('scroll', kill, true);
      }, 0);
    });
    iconEl.addEventListener('mouseleave', () => { clearTimeout(legendTimer); removeLegend(); });
  }
  updateCfgBadge(); // needs .conn-host-icon in the DOM (config corner dot)

  if (showAgentKind) {
    const agentKindIcon = createAgentKindIcon(s.agentKind || 'primary', {
      className: 'session-agent-kind-icon',
      title: agentKindMeta.label,
    });
    row.insertBefore(agentKindIcon, row.querySelector('.session-card-lines'));
  }

  // Expand/collapse button on the right side, after badge
  const expandBtn = document.createElement('button');
  expandBtn.className = 'session-expand-btn';
  expandBtn.textContent = expandedCardId === s.sessionId ? '\u25BE' : '\u25B8';
  expandBtn.title = tr('Show details');
  expandBtn.onclick = (e) => {
    e.stopPropagation();
    if (expandedCardId === s.sessionId) {
      onExpandToggle(null);
    } else {
      onExpandToggle(s.sessionId);
    }
  };
  card.querySelector('.session-card-main').appendChild(expandBtn);

  // Detail panel (shown when expanded)
  const detailPanel = document.createElement('div');
  detailPanel.className = 'session-card-detail';

  const visibleFields = settings?.get('sessionCard.visibleFields') ?? ['id', 'backend', 'cwd', 'started', 'status', 'groups'];
  const clickToCopy = settings?.get('sessionCard.clickToCopy') ?? false;
  const cwdShort = (s.cwd || '').replace(/^\/home\/[^/]+/, '~').replace(/^\/Users\/[^/]+/, '~');

  const fields = [
    { key: 'id', label: tr('ID'), display: s.sessionId, copy: s.sessionId, copiable: true, midTruncate: true },
    { key: 'backend', label: tr('Agent'), display: [backendMeta.label, showAgentKind ? agentKindMeta.label : null, agentRoleLabel, s.agentNickname || null].filter(Boolean).join(' / '), copy: [backendMeta.label, showAgentKind ? agentKindMeta.label : null, agentRoleLabel, s.agentNickname || null].filter(Boolean).join(' / ') },
    { key: 'cwd', label: tr('CWD'), display: cwdShort, copy: s.cwd || '', copiable: true, leftTruncate: true },
    { key: 'started', label: tr('Started'), display: when(date, { full: true }), copy: date.toISOString() },
    { key: 'status', label: tr('Status'), display: null, badge: true, copy: `${s.status}${s.pid ? ' PID ' + s.pid : ''}` },
  ];

  for (const f of fields) {
    if (!visibleFields.includes(f.key)) continue;
    const row = document.createElement('div'); row.className = 'session-detail-row';
    row.style.position = 'relative';
    const lbl = document.createElement('span'); lbl.className = 'session-detail-label'; lbl.textContent = f.label;
    const val = document.createElement('span'); val.className = 'session-detail-value';
    if (f.badge) {
      val.innerHTML = `<span class="session-card-badge ${badge.cls}">${badge.text}</span>`;
    } else if (f.midTruncate && f.display.length > 12) {
      // Middle truncation: flexible head (ellipsis) + fixed tail
      val.classList.add('session-detail-mid-truncate');
      const head = document.createElement('span'); head.className = 'mid-truncate-head'; head.textContent = f.display.slice(0, -4);
      const tail = document.createElement('span'); tail.className = 'mid-truncate-tail'; tail.textContent = f.display.slice(-4);
      val.append(head, tail);
    } else {
      val.textContent = f.display;
      val.style.display = 'block';
      if (f.leftTruncate) { val.style.direction = 'rtl'; val.style.unicodeBidi = 'plaintext'; }
    }
    if (f.copiable || clickToCopy) {
      val.classList.add('session-detail-copyable');
      val.title = f.copy;
      val.onclick = (e) => {
        e.stopPropagation();
        copyText(f.copy).then(() => {
          const tip = document.createElement('span');
          tip.className = 'session-detail-tooltip';
          tip.textContent = tr('Copied!');
          row.appendChild(tip);
          setTimeout(() => tip.remove(), 1000);
        });
      };
    }
    if (f.key === 'started') startedNow = () => { const d = new Date(s.startedAt); f.copy = d.toISOString(); val.textContent = when(d, { full: true }); if (val.title) val.title = f.copy; };
    row.append(lbl, val);
    detailPanel.appendChild(row);
  }

  // Session status row — view/adjust the agent-set (or your) status indicator
  let markNow = null, historyNow = null;
  {
    const row = document.createElement('div');
    row.className = 'session-detail-row';
    // the BOARD mark (vibespace-status), not the run badge above it — two rows were both «状态» (the walk's sidebar-sessions-1)
    const lbl = document.createElement('span'); lbl.className = 'session-detail-label'; lbl.textContent = tc('session-card', 'Mark');
    const val = document.createElement('span'); val.className = 'session-detail-value';
    val.style.cssText = 'flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap';
    markNow = () => {
      const st = state.getSessionStatus?.(s);
      val.textContent = st && (st.state || st.urgency)
        ? `${st.state ? valueWord('session-state', st.state, tr) : ''}${st.urgency ? (st.state ? ' · ' : '') + valueWord('urgency', st.urgency, tr) : ''}${st.reason ? ' — ' + shownText(st, st.reason) : ''} (${st.setBy === 'agent' ? tr('agent') : tr('you')})`
        : tr('None');
      if (st?.reason) val.title = shownText(st, st.reason); else val.removeAttribute('title');
    };
    markNow();
    const btn = document.createElement('button');
    btn.className = 'session-detail-btn';
    btn.textContent = '\u25be';
    btn.style.cssText = 'padding:1px 6px;font-size:10px;min-width:0';
    btn.onclick = (e) => { e.stopPropagation(); state._showSessionStatusPopover?.(btn, s); };
    row.append(lbl, val, btn);
    detailPanel.appendChild(row);
  }

  // Groups section
  if (visibleFields.includes('groups')) {
    const groupsContainer = document.createElement('div'); groupsContainer.className = 'session-detail-groups';
    detailPanel.appendChild(groupsContainer);
    renderDetailGroups(groupsContainer, s, clickToCopy, state);
  }

  // Status HISTORY timeline (replaced the agent-TODO Steps replay — the raw
  // todo dump read as noise; the vibespace-status trail is the meaningful
  // "what happened here" record). Newest first, lazily fetched on expand.
  // The live todo summary stays available as the row pill.
  if (expandedCardId === s.sessionId) {
    const histWrap = document.createElement('div');
    histWrap.className = 'session-detail-steps';
    detailPanel.appendChild(histWrap);
    const keys = [state._statusKeyOf(s), s.webuiId ? 'webui:' + s.webuiId : null].filter(Boolean).join(',');   // row B-34bd: never a source's for its fork
    let asked = 0;   // (an answer that a newer question overtook is not drawn)
    historyNow = () => { const mine = ++asked; fetch(`/api/session-status/history?sessionKey=${encodeURIComponent(keys)}`)
      .then(r => r.json()).then(d => {
        const hist = (d?.history || []).slice(-15).reverse();
        if (mine !== asked || !histWrap.isConnected) return;
        if (!hist.length) { histWrap.textContent = ''; return; }
        const row = document.createElement('div'); row.className = 'session-detail-row';
        row.innerHTML = `<span class="session-detail-label">${tr('History')}</span>`;
        const list = document.createElement('div'); list.className = 'session-history-list';
        const today = new Date().toDateString();
        for (const h of hist) {
          const li = document.createElement('div');
          li.className = 'session-history-item';
          const when = new Date(h.at);
          const t = whenAt(when);   // the ONE formatter (lane ui-language) — was a hand-built «M/D hh:mm»
          const meta = h.state ? (SESSION_STATE_META[h.state] || { label: valueWord('session-state', h.state, tr), color: 'var(--text-dim)' }) : null;
          li.innerHTML = `<span class="session-history-time">${escHtml(t)}</span>`
            + `<span class="session-history-dot" style="--h-color:${meta ? meta.color : 'var(--text-dim)'}"></span>`
            + `<span class="session-history-state">${escHtml(h.cleared ? tr('cleared') : (meta?.label || ''))}${h.urgency && h.urgency !== 'normal' ? ' !' + (h.urgency === 'urgent' ? '!' : '') : ''}</span>`
            + (h.reason ? `<span class="session-history-reason${h.clearedAt ? ' rc-cleared' : ''}" title="${escHtml(shownText(h, h.reason))}">${escHtml(shownText(h, h.reason))}</span>` : '')
            + `<span class="session-history-by">${h.setBy === 'user' ? tr('you') : tr('agent')}</span>`;
          list.appendChild(li);
        }
        row.appendChild(list);
        histWrap.replaceChildren(row);
      }).catch(() => {}); };
    historyNow();
  }
  /** ITS STATUS WORD MOVED (sidebar-status.js): the chip with its hover and the card's colour, the Mark line and, where the card is open, its history */
  card._statusNow = () => { paintStateChip(card, s, state); markNow(); historyNow?.(); };
  /** …and WHAT ITS ROW SAYS WITHOUT ASKING FOR A DRAW (sidebar.js LIVE_SESSION_FACTS, `digest: null`; its row was brought along: sidebar-status.js _rowsNow): what it is billed to, its agent's steps, the time of its record and the age of a list that
   *  is only the last known → true: a mark of its first line is another one */
  let started = s.startedAt;
  card._factsNow = () => {
    const main = card.querySelector('.session-card-main'), b = billMark(s), p = stepsMark(s), moved = !!main && (b !== bill || p !== steps);
    if (moved && b !== bill) { main.querySelector('.badge-sub, .badge-account')?.remove(); if (b) main.querySelector('.session-host-badge, .badge-worktree, .session-todo-pill, .sess-state-chip').insertAdjacentHTML('beforebegin', b); bill = b; }
    if (moved && p !== steps) { main.querySelector('.session-todo-pill')?.remove(); if (p) main.querySelector('.sess-state-chip').insertAdjacentHTML('beforebegin', p); steps = p; }
    if (s.startedAt !== started) { started = s.startedAt; startedNow?.(); }
    staleNow?.();
    return moved;
  };

  const actionsDiv = document.createElement('div'); actionsDiv.className = 'session-detail-actions';
  detailPanel.appendChild(actionsDiv);

  // Rename button
  const detailRenameBtn = document.createElement('button');
  detailRenameBtn.className = 'session-detail-btn';
  detailRenameBtn.innerHTML = ICON.rename + ' ' + tr('Rename');
  detailRenameBtn.onclick = (e) => { e.stopPropagation(); onRename(s, originalName); };
  actionsDiv.appendChild(detailRenameBtn);

  // Find / GoTo split button
  if (windowOf(s)) {
    const findWrap = document.createElement('div');
    findWrap.className = 'session-resume-split';
    const findBtn = document.createElement('button');
    findBtn.className = 'session-detail-btn';
    const findDrop = document.createElement('button');
    findDrop.className = 'session-resume-drop session-find-drop';
    const getFindMode = () => settings?.get('sessionCard.findMode') ?? 'find';
    const updateFindLabel = () => {
      const m = getFindMode();
      findBtn.innerHTML = m === 'goto' ? (ICON.goto + ' ' + tr('GoTo')) : (ICON.find + ' ' + tr('Find'));
    };
    updateFindLabel();
    findBtn.onclick = (e) => {
      e.stopPropagation();
      if (getFindMode() === 'goto') app.goToWindow(windowOf(s));
      else app.flashWindow(windowOf(s));
    };
    findDrop.textContent = '\u25BE';
    findDrop.onclick = (e) => {
      e.stopPropagation();
      settings?.set('sessionCard.findMode', getFindMode() === 'goto' ? 'find' : 'goto');
      updateFindLabel();
    };
    findWrap.append(findBtn, findDrop);
    actionsDiv.appendChild(findWrap);

    // Move: attach the window to the cursor, click to place — the recovery
    // path for a window accidentally dragged off-screen (pointer-only, so
    // desktop only)
    if (!app.isMobile) {
      const moveBtn = document.createElement('button');
      moveBtn.className = 'session-detail-btn';
      moveBtn.innerHTML = ICON.move + ' ' + tr('Move');
      moveBtn.title = tr('Move the window with the cursor (recovers off-screen windows)');
      moveBtn.onclick = (e) => { e.stopPropagation(); app.moveSessionWindow(windowOf(s)); };
      actionsDiv.appendChild(moveBtn);
    }
  }

  // Resume/Attach action button
  if (s.status === 'live' && windowOf(s)) {
    const detailAttachBtn = document.createElement('button');
    detailAttachBtn.className = 'session-detail-btn session-detail-btn-primary';
    detailAttachBtn.innerHTML = ICON.terminal + ' ' + tr('Attach');
    detailAttachBtn.onclick = (e) => { e.stopPropagation(); if (s.runsIn) return void enterRow(app, s, displayName); app.attachSession(s.webuiId, s.webuiName || displayName, s.cwd, { mode: s.webuiMode, ...agentOpts }); };
    actionsDiv.appendChild(detailAttachBtn);
  } else if (s.status === 'tmux') {
    const detailTmuxBtn = document.createElement('button');
    detailTmuxBtn.className = 'session-detail-btn session-detail-btn-primary';
    detailTmuxBtn.innerHTML = ICON.terminal + ' ' + tr('View');
    detailTmuxBtn.onclick = (e) => { e.stopPropagation(); app.attachTmuxSession(s.tmuxTarget, displayName, s.cwd); };
    actionsDiv.appendChild(detailTmuxBtn);
  } else if (agentOpts.heldSid || agentOpts.chatSid) {
    const backBtn = document.createElement('button'), inChat = !agentOpts.heldSid;
    backBtn.className = 'session-detail-btn session-detail-btn-primary';
    backBtn.innerHTML = (inChat ? ICON.chat : ICON.terminal) + ' ' + (inChat ? tr('Resume in Chat') : tr('Resume in Terminal'));
    backBtn.onclick = (e) => { e.stopPropagation(); app.resumeSession(s.sessionId, s.cwd, customName || s.name, { ...agentOpts, mode: inChat ? 'chat' : 'terminal' }); };
    actionsDiv.appendChild(backBtn);
  } else if (s.status === 'stopped') {
    const savedMode = state.getSessionMode(s);
    const defaultMode = settings?.get('session.defaultMode') ?? 'terminal';
    let resumeMode = savedMode || defaultMode;

    // Per-session config (model / effort / permission) — popover
    const backend = s.backend || 'claude';
    const opts = app.getSessionOptions(backend);
    const prefix = settingsPrefixFor(backend);
    const defaults = {
      model: settings?.get(`${prefix}.defaultModel`) ?? '',
      effort: settings?.get(`${prefix}.defaultEffort`) ?? '',
      permission: settings?.get(`${prefix}.defaultPermissionMode`) ?? '',
    };
    // Overrides are persisted per-session in user state (survives sidebar re-renders
    // and applies to ALL resume paths via app.resumeSession's savedCfg lookup).
    // Empty string = no override (use global default).
    const savedCfg = state.getSessionConfig?.(s) || {};
    const overrides = { model: savedCfg.model || '', effort: savedCfg.effort || '', permission: startsIn(savedCfg), permissionByHand: byHandOf(savedCfg), account: savedCfg.account || '' };
    let stays = null;   // row B-206b: what is said at the account's row of the model that does not go along; a press there says it, then saves
    const persistOverrides = (key = '') => {
      if (key === 'permission') overrides.permissionByHand = overrides.permission;   // row B-4492: this row is a person's hand (src/stated-picks.js ⑪); another row's change leaves the mark as it was
      if (key === 'account' || key === 'model') stays?.say();
      // the popover edits FOUR keys of the conversation's config — everything else it holds (the
      // pool pin, the model lock, the response style…) rides along untouched (verify r1: a fresh
      // four-key object erased the rest at every pick here)
      // (row B-4e07: only the mode's own row names one. What it shows may be a plan that stands beside the saved mode, and a press on any other row leaves both as they are)
      const { permission, permissionByHand, ...rest } = overrides, names = key === 'permission';
      state.setSessionConfig?.(s, { ...(state.getSessionConfig?.(s) || {}), ...(names ? overrides : rest) }, { names });
      updateCfgBadge();
    };

    const resumeWrap = document.createElement('div');
    resumeWrap.className = 'session-resume-split';

    const resumeBtn = document.createElement('button');
    const dropBtn = document.createElement('button');
    const updateLabel = () => {
      const isChat = resumeMode === 'chat';
      resumeBtn.innerHTML = isChat ? (ICON.chat + ' ' + tr('Resume in Chat')) : (ICON.terminal + ' ' + tr('Resume in Terminal'));
      resumeBtn.className = 'session-detail-btn ' + (isChat ? 'session-detail-btn-chat' : 'session-detail-btn-primary');
      dropBtn.className = 'session-resume-drop ' + (isChat ? 'session-detail-btn-chat' : 'session-detail-btn-primary');
    };
    updateLabel();
    resumeBtn.onclick = (e) => {
      e.stopPropagation();
      app.resumeSession(s.sessionId, s.cwd, customName || s.name, {
        mode: resumeMode,
        model: overrides.model || undefined,
        effort: overrides.effort || undefined,
        // (no mode, row B-4e07: a pick on this card is saved as it is made, so the settings themselves say it as they are at the press, a plan that stands too, and not as they were when this card was drawn: resumeSession)
        accountId: heldAccountOfRow(app, s) ? undefined : (overrides.account || undefined),   // r11177 K1: a held conversation is handed no pick
        ...agentOpts,
      });
    };

    dropBtn.textContent = '\u25BE';
    dropBtn.onclick = (e) => {
      e.stopPropagation();
      resumeMode = resumeMode === 'chat' ? 'terminal' : 'chat';
      state.setSessionMode(s, resumeMode);
      updateLabel();
    };

    // Config button (gear) — opens popover for model/effort/permission
    const configBtn = document.createElement('button');
    configBtn.className = 'session-resume-drop ' + (resumeMode === 'chat' ? 'session-detail-btn-chat' : 'session-detail-btn-primary');
    configBtn.innerHTML = '<svg style="width:10px;height:10px" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="8" r="2.5"/><path d="M8 1.5v1.3M8 13.2v1.3M1.5 8h1.3M13.2 8h1.3M3.4 3.4l.9.9M11.7 11.7l.9.9M3.4 12.6l.9-.9M11.7 4.3l.9-.9"/><path d="M6.5 1.5h3l.3 1.5.8.3 1.3-.8 2.1 2.1-.8 1.3.3.8 1.5.3v3l-1.5.3-.3.8.8 1.3-2.1 2.1-1.3-.8-.8.3-.3 1.5h-3l-.3-1.5-.8-.3-1.3.8-2.1-2.1.8-1.3-.3-.8L1.5 9.5v-3l1.5-.3.3-.8-.8-1.3 2.1-2.1 1.3.8.8-.3z"/></svg>';
    configBtn.title = tr('Session parameters');
    configBtn.style.borderLeft = '1px solid var(--border)';
    configBtn.onclick = (e) => {
      e.stopPropagation();
      _showConfigPopover(configBtn);
    };

    const _showConfigPopover = (anchor) => {
      const pop = createPopover(anchor, 'session-config-popover');

      const makeRow = (label, options, key, isModel) => {
        const curVal = overrides[key];
        const defaultVal = defaults[key];
        const isDefault = !curVal || (curVal === defaultVal && key !== 'model' && !(key === 'permission' && overrides.permissionByHand === curVal));   // (rows B-206b, B-4492: a model saved with it, and a mode picked by hand, is a pick where it equals the default too, and is drawn as one: drawn as the default, a press on any other row wiped it)
        const row = document.createElement('div'); row.className = 'session-config-row';
        const cb = document.createElement('input'); cb.type = 'checkbox';
        cb.className = 'session-config-cb'; cb.checked = !isDefault;
        cb.title = cb.checked ? tr('Uncheck to use global default') : tr('Check to override');
        const lbl = document.createElement('span'); lbl.className = 'session-config-label'; lbl.textContent = label;
        const sel = document.createElement('select'); sel.className = 'session-config-select';
        for (const opt of options) {
          const o = document.createElement('option');
          o.value = opt.value || opt.id || '';
          // the default row (no value) is the page's own «Default» — never the server's English label (the walk's sidebar-sessions-2)
          o.textContent = !(opt.value || opt.id) ? tr('Default') : (opt.label || opt.value);
          if (String(o.value) === String(isDefault ? defaultVal : curVal)) o.selected = true;
          optionHome(sel, opt).appendChild(o);
        }
        // Custom… for free-form input — NOT for the effort of a harness whose models carry their own (lane lg-providers, 主开发 r5749:
        // agy's slugs fix their level, a typed effort was a pair no verdict saw); claude's and codex's keep it (a paired machine's CLI
        // may know a level this page's list lacks)
        const customOpt = document.createElement('option'); customOpt.value = '__custom__'; customOpt.textContent = tr('Custom…');
        const noCustom = key === 'effort' && !!uiRow(backend).modelEffort;
        if (!noCustom) sel.appendChild(customOpt);
        const input = document.createElement('input'); input.type = 'text'; input.className = 'session-config-input';
        input.placeholder = isModel ? 'e.g. claude-opus-4-6' : 'e.g. xhigh';
        const known = options.map(o => o.value || o.id || '');
        const cv = isDefault ? defaultVal : curVal;
        if (!noCustom && cv && !known.includes(cv)) {
          sel.value = '__custom__'; input.value = cv; input.style.display = '';
        } else { input.style.display = 'none'; }   // an effort outside the list: the verdict below sets it back to the default
        sel.onchange = () => {
          if (sel.value === '__custom__') { input.style.display = ''; input.focus(); overrides[key] = input.value; }
          else { input.style.display = 'none'; overrides[key] = sel.value; }
          if (!cb.checked) { cb.checked = true; applyDisabled(); }
          persistOverrides(key);
        };
        input.onchange = personChange(input, () => { overrides[key] = input.value; if (!cb.checked) { cb.checked = true; applyDisabled(); } persistOverrides(key); });   // B-b589
        const applyDisabled = () => {
          const disabled = !cb.checked;
          sel.disabled = disabled;
          if (input) input.disabled = disabled;
          row.classList.toggle('session-config-disabled', disabled);
          if (disabled) overrides[key] = ''; // revert to global default
        };
        cb.onchange = () => {
          applyDisabled();
          if (cb.checked) { overrides[key] = sel.value === '__custom__' ? (input?.value || '') : sel.value; }
          persistOverrides(key);
        };
        row.append(cb, lbl, sel);
        if (input) row.appendChild(input);
        applyDisabled();
        return row;
      };

      // the models in the menus' own words and under the same dividing line (主开发 r15580); a conversation of another machine is offered VibeSpace's list
      const modelRow = makeRow(tr('Model'), modelOptions(s.host ? rowsElsewhere(opts.models) : opts.models, tr), 'model', true), effortRow = makeRow(tr('Effort'), opts.efforts, 'effort');
      {   // …and the menus' own line: whose list it is where the installed program's cannot be read, or that another machine's program was not asked (主开发 r15579 (3), (4))
        const rep = wholeReport(opts.reports, backend, s.host || ''), line = reportLine(rep, { t: tr, ago: (ts) => agoWords(ts, tr), harness: rep ? rep.by : '', machine: s.hostName || s.host || '' });
        if (line) { const n = document.createElement('small'); n.className = 'session-config-note'; n.textContent = line.text; modelRow.appendChild(n); }
      }
      // THE MODEL / EFFORT VERDICT (lane lg-providers, 主开发 r5749): the effort row FOLLOWS THE MODEL chosen here — a model whose own
      // slug fixes its effort shows that level as a fact (no second control); one that takes none says so; otherwise only the model's
      // own levels are offered, and an effort the model does not take falls to the default (src/effort-verdict.js)
      // 主开发 r5979 M1: A SAVED CHOICE IS CHANGED ONLY BY A PRESS — a draw shows the verdict; only a person's model change writes it
      const judgeEffort = (press = false) => {
        const effSel = effortRow.querySelector('select.session-config-select');
        if (!effSel) return;
        const was = String(overrides.effort || '');
        const dv = effortPopoverRow(backend, { options: (opts.efforts || []).map((o) => ({ value: o.value || o.id || '', label: o.label || o.value || '' })), model: String(overrides.model || defaults.model || ''), effort: was, press });   // r6090: drawn as the start will send
        let fact = effortRow.querySelector('.session-config-fact'), note = effortRow.querySelector('.session-config-note');
        if (!fact) { fact = document.createElement('span'); fact.className = 'session-config-fact'; effSel.after(fact); }
        if (!note) { note = document.createElement('small'); note.className = 'session-config-note'; effortRow.appendChild(note); }
        effSel.style.display = dv.fact ? 'none' : '';
        fact.style.display = dv.fact ? '' : 'none';
        fact.textContent = dv.fact === 'fixed' ? tr('{level} — set by the model', { level: effortLabel(backend, dv.v.fixed, { capitalize: true }) }) : dv.fact === 'none' ? tr('Set by the model') : '';
        // the choices drawn = the view's (a level the model does not take is not drawn — never a disabled choice); rebuilt each judge,
        // so a model changed back draws its own levels again
        { const cust = [...effSel.options].find((o) => o.value === '__custom__') || null;
          for (const o of [...effSel.options]) if (o.value && o.value !== '__custom__') o.remove();
          for (const x of dv.offered) if (x.value) { const o = document.createElement('option'); o.value = x.value; o.textContent = x.label || x.value; effSel.insertBefore(o, cust); } }
        // SAID, never silent (r5749 (3)): the saved effort the model does not take falls back to the default — the popover says so
        note.style.display = dv.note ? '' : 'none';
        note.textContent = !dv.note ? '' : dv.note === 'fixed' ? tr('Effort back to automatic: this model sets its own ({level}).', { level: dv.v.fixed })
          : dv.note === 'not-offered' ? tr('Effort back to automatic: «{was}» is not one of this model\'s levels.', { was }) : tr('Effort back to automatic: this model takes no separate effort.');
        effSel.value = dv.value;
        if (dv.write) { overrides.effort = dv.value; persistOverrides(); }   // a draw never writes; a person's press writes the mended value
      };
      for (const el of modelRow.querySelectorAll('select, input')) el.addEventListener('change', () => { if (personPut(el)) judgeEffort(true); });   // B-b589 (r6227): the custom box's change mends and WRITES the effort — a fill's change writes nothing (a select is never wired: personPut true)
      judgeEffort(false);
      pop.appendChild(modelRow);
      pop.appendChild(effortRow);
      const permRow = makeRow(tr('Permission'), opts.permissions, 'permission');
      {   // row B-4492: a start with the default extra args goes by them where they name a mode; said under the pick, and again at each change of it
        const note = document.createElement('small'), judge = () => { const says = defaultArgsSay(settings, backend, { terminal: resumeMode !== 'chat', picked: overrides.permission || defaults.permission, hand: !!overrides.permission && overrides.permissionByHand === overrides.permission, pick: savedCfg.tools }); note.textContent = says; note.style.display = says ? '' : 'none'; };
        note.className = 'session-config-note'; permRow.appendChild(note); permRow.addEventListener('change', judge); judge();
      }
      pop.appendChild(permRow);
      // Account (billing identity) — local Claude sessions only. Resume with a
      // different account = the quota-escape hatch: subscription limit hit →
      // switch to an API key here and Resume, the conversation continues on
      // API billing.
      const acctList = (app._accounts?.accounts || []).filter(a => (a.backend || 'claude') === backend);
      if (backendFeatureCaps(backend).accounts && acctList.length) {
        // the ONE exception to «left out» below: the conversation's OWN saved pick is that provider — its row stays, by its name
        // (never the raw pv- id in «Custom…»), and one line under it says why a resume there is refused (the resume path refuses
        // it in the same words, session-lifecycle); the person can pick another account here
        const awayOnly = (a) => !!s.host && (a.type === 'provider' || !!a.hereOnly || !!a.pooled || a.type === 'pooled');   // …and an account whose sign-in never leaves this machine (the row's `hereOnly`), and a pool
        const savedPv = acctList.find((a) => awayOnly(a) && a.id === overrides.account) || null;
        const acctOpts = [
          { value: 'subscription', label: tr((s.host && billingRow(backend).pickLoginHost) || billingRow(backend).switchLogin) },   // a card that carries another machine: that machine's own
          // Pooled pseudo-account (either backend): names its CURRENT target —
          // the old else-branch labeled it "— API …undefined" (2.369.18, same
          // class as the New Session dialog's fix)
          // a third-party provider runs on this machine only: a card that carries another machine LEAVES ITS ROW OUT (the create
          // refuses it there by name, provider-remote) — never a grey row with a hint (the coordinator, 21:50Z)
          ...acctList.filter((a) => !awayOnly(a) || a === savedPv).map(a => ({ value: a.id, label: (a.pooled || a.type === 'pooled') ? a.name + (a.currentName ? ` → ${a.currentName}` : ' · ' + tr('pool'))
            : a.type === 'provider' ? tr('{name} (third party)', { name: a.name })   // lane lg-providers chain cure: as New Session / Session Properties name it
            : a.type === 'subscription' ? `${a.name} (${tr('subscription')})` : (a.tail ? `${a.name} — API …${a.tail}` : a.name) })),
        ];
        // r11177 K1: a conversation that LIVES UNDER ONE ACCOUNT draws no account choice that is not one — the holder in plain words and
        // ONE note (Switch billing moves it; a pick made for it before is said, never dropped in silence)
        const heldBy = heldAccountOfRow(app, s);
        const heldGone = !!heldBy && !acctOpts.some((o) => o.value === heldBy);   // r11205 N1: its holder was REMOVED (no account of this page)
        if (heldGone) {
          // r11205 N1: the resume's own words, as text — never a raw id, never «it resumes there», no door that leads nowhere
          const row = document.createElement('div'); row.className = 'session-config-row';
          const lbl = document.createElement('span'); lbl.className = 'session-config-label'; lbl.textContent = tr('Account');
          const val = document.createElement('span'); val.className = 'session-config-held'; val.dataset.heldBy = heldBy; val.dataset.heldGone = '1';
          val.textContent = tr('The account this conversation lived in was removed — the conversation stays in that account’s own store, so no other account can resume it.');
          row.append(lbl, val);
          pop.appendChild(row);
        } else if (heldBy) {
          const labelOf = (id) => (acctOpts.find((o) => o.value === id) || {}).label || '';
          const row = document.createElement('div'); row.className = 'session-config-row';
          const lbl = document.createElement('span'); lbl.className = 'session-config-label'; lbl.textContent = tr('Account');
          const val = document.createElement('span'); val.className = 'session-config-held'; val.dataset.heldBy = heldBy; val.textContent = labelOf(heldBy) || heldBy;
          row.append(lbl, val);
          pop.appendChild(row);
          const note = heldAccountNote({ apart: app?._accounts?.homeStorage?.[s.backend || 'claude'] === 'other', machine: heldBy === 'subscription', picked: overrides.account && overrides.account !== heldBy ? labelOf(overrides.account) : '',
            onSwitch: (ev) => { pop.remove(); app.showBillingSwitcher?.(heldRowOf(app, s) || s, { x: ev.clientX, y: ev.clientY }); } });
          note.classList.add('session-config-note');
          note.dataset.heldWhy = heldBy;
          pop.appendChild(note);
        } else { const row = makeRow(tr('Account'), acctOpts, 'account'); if (!s.host) { stays = modelStaysNote(app, s, () => overrides, row.querySelector('select')); stays.el.classList.add('session-config-note'); row.appendChild(stays.el); } pop.appendChild(row); }
        if (savedPv) { const note = document.createElement('div'); note.className = 'session-config-note chat-status-dim'; note.textContent = savedPv.type === 'provider' ? tr('A third-party model runs on this machine only for now — start the conversation here') : savedPv.hereOnly ? tr('“{name}” runs on this machine only. On another machine, pick that machine’s own login.', { name: savedPv.name }) : tr('Pooled accounts run on this machine only'); pop.appendChild(note); }
        // nothing picked for it, and «Default» names such an account: said under the row (the unticked row shows no name of its own)
        const defHere = overrides.account ? null : acctList.find((a) => a.hereOnly && awayOnly(a) && a.id === app._accounts?.[billingRow(backend).defaultIdField]);
        if (defHere) { const note = document.createElement('div'); note.className = 'session-config-note chat-status-dim'; note.textContent = tr('Default ({name})', { name: defHere.name }) + ' — ' + tr('“{name}” runs on this machine only. On another machine, pick that machine’s own login.', { name: defHere.name }); pop.appendChild(note); }
      }
    };

    resumeWrap.append(resumeBtn, dropBtn, configBtn);
    actionsDiv.appendChild(resumeWrap);

    // View History button (read-only, no resume)
    const viewBtn = document.createElement('button');
    viewBtn.className = 'session-detail-btn';
    viewBtn.innerHTML = ICON.history + ' ' + tr('View History');
    viewBtn.onclick = (e) => {
      e.stopPropagation();
      app.viewSession(s.sessionId, s.cwd, customName || s.name, {
        ...agentOpts,
      });
    };
    actionsDiv.appendChild(viewBtn);

    // Fork button — not where the fork cannot be made (主开发 r13382: forkCannotBeMade)
    if (!forkCannotBeMade(s, app)) {
      const forkBtn = document.createElement('button');
      forkBtn.className = 'session-detail-btn';
      forkBtn.innerHTML = ICON.fork + ' ' + tr('Fork');
      forkBtn.onclick = (e) => { e.stopPropagation(); app.forkSession(s); };
      actionsDiv.appendChild(forkBtn);
    }
  }

  // Properties — the full reference sheet for this session (identity, billing,
  // state history, groups, agent steps). Everything the card can't fit.
  const propsBtn = document.createElement('button');
  propsBtn.className = 'session-detail-btn';
  propsBtn.innerHTML = '<svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="8" cy="8" r="6.2"/><path d="M8 7.2v4M8 4.8v.2"/></svg> ' + tr('Properties');
  propsBtn.onclick = (e) => { e.stopPropagation(); app.openSessionProps(s); };
  actionsDiv.appendChild(propsBtn);

  // Terminate button (for any running session)
  if (s.status !== 'stopped') {
    const terminateBtn = document.createElement('button');
    terminateBtn.className = 'session-detail-btn';
    terminateBtn.style.color = 'var(--red, #e55)';
    terminateBtn.innerHTML = ICON.terminate + ' ' + tr('Terminate');
    terminateBtn.onclick = async (e) => {
      e.stopPropagation();
      const wg = await wakeGrantDoor(windowRowOf(app, s));   // piece 7 (see the menu's Terminate)
      const ok = await showConfirmDialog({ title: tr('Terminate Session'), message: tr('Terminate session "{name}"? The running agent process will be killed.', { name: displayName }), confirmText: tr('Terminate'), danger: true, extra: wg ? wg.node : null });
      if (!ok) return;
      if (wg) await wg.save();
      if (windowOf(s)) app.endConversation(windowOf(s), undefined, { endTree: true });   // B-70f9 ②: a person's Terminate — the kill, then the notice of its running jobs · B-c134: it ends the background tree
      else if (s.pid) { app.killPid(s.pid, s.host, s.pidStart); app.noticeOwnedJobs?.([s.sessionId]); }
    };
    actionsDiv.appendChild(terminateBtn);
  }

  card.appendChild(detailPanel);

  // Right-click (long-press on touch): quick actions without expanding the
  // card. Everything here calls the SAME handlers as the expanded buttons.
  // Items come from the 'session-card' MENU REGISTRY (contributions.js, Plugin
  // Ph1) — registerSessionCardMenu() at the top of this file holds the core
  // entries in the hand-built order; a plugin adds rows through the same call.
  card.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    e.stopPropagation();
    const ctx = { app, state, settings, s, card, event: e, displayName, customName, originalName, onRename, agentOpts, heldBy: heldAccountOfRow(app, s) };
    showContextMenu(e.clientX, e.clientY, menuItems('session-card', ctx));
  });

  // Double-click name to rename (sets --name for next resume)
  const nameEl = card.querySelector('.session-card-name');
  if (nameEl) {
    if (customName) nameEl.title = tr('Custom name (--name on resume). Original: {name}', { name: originalName });
    nameEl.addEventListener('dblclick', (e) => { e.stopPropagation(); onRename(s, originalName); });
  }

  const clickBehavior = settings?.get('sessionCard.clickBehavior') ?? 'focus';
  const pressResumes = s.status === 'stopped' || !!(agentOpts.heldSid || agentOpts.chatSid);   // B-fb3d: a press goes back into a program its machine still holds
  if (s.status === 'external' && !pressResumes) {
    card.style.opacity = '0.7';
    if (clickBehavior === 'focus') card.style.cursor = 'default';
    card.title = tr('Running in unsupported terminal (PID {pid})', { pid: s.pid || '?' });
  }
  if (s.runsIn) { const w = windowRowOf(app, s); card.title = tr('Runs in the window of “{name}”, which went on with this conversation (after a /clear, for example)', { name: w === s ? '?' : w.webuiName || w.name || '?' }); }   // row B-8c35
  if (clickBehavior === 'expand') {
    // Click expands/collapses; use buttons inside detail to open/resume
    card.onclick = (e) => {
      if (e.target.closest('.session-detail-btn') || e.target.closest('.session-inline-btn') || e.target.closest('.session-expand-btn') || e.target.closest('.session-detail-copyable')) return;
      if (expandedCardId === s.sessionId) {
        onExpandToggle(null);
      } else {
        onExpandToggle(s.sessionId);
      }
    };
  } else if (clickBehavior === 'flash') {
    card.onclick = (e) => {
      if (e.target.closest('.session-detail-btn') || e.target.closest('.session-inline-btn') || e.target.closest('.session-expand-btn') || e.target.closest('.session-detail-copyable')) return;
      if (windowOf(s)) app.flashWindow(windowOf(s));
      else if (s.status === 'tmux') app.attachTmuxSession(s.tmuxTarget, displayName, s.cwd);
      else if (s.status === 'live') enterRow(app, s, displayName);   // no window known: it is said, nothing starts
      else if (pressResumes) app.resumeSession(s.sessionId, s.cwd, customName || s.name, { ...agentOpts });
    };
  } else if (clickBehavior === 'goto') {
    card.onclick = (e) => {
      if (e.target.closest('.session-detail-btn') || e.target.closest('.session-inline-btn') || e.target.closest('.session-expand-btn') || e.target.closest('.session-detail-copyable')) return;
      if (windowOf(s)) app.goToWindow(windowOf(s));
      else if (s.status === 'tmux') app.attachTmuxSession(s.tmuxTarget, displayName, s.cwd);
      else if (s.status === 'live') enterRow(app, s, displayName);   // no window known: it is said, nothing starts
      else if (pressResumes) app.resumeSession(s.sessionId, s.cwd, customName || s.name, { ...agentOpts });
    };
  } else {
    // Default 'focus': click opens/resumes directly
    if (s.status === 'live' && s.webuiId) {
      card.onclick = () => app.attachSession(s.webuiId, s.webuiName || displayName, s.cwd, { mode: s.webuiMode, ...agentOpts });
    } else if (s.runsIn) {
      card.onclick = () => enterRow(app, s, displayName);   // row B-8c35: the window it runs in, a /clear in another conversation's, say
    } else if (s.status === 'tmux') {
      card.onclick = () => app.attachTmuxSession(s.tmuxTarget, displayName, s.cwd);
      card.title = tr("Running in tmux \u2014 click to view (closing won't kill it)");
    } else if (s.status === 'live') {
      // LIVE with no window known: nothing is started beside it (that start would end it), and the press says so
      card.onclick = () => enterRow(app, s, displayName);
    } else if (pressResumes) {
      card.onclick = () => app.resumeSession(s.sessionId, s.cwd, customName || s.name, {
        ...agentOpts,
      });
    }
  }
  // Adaptive tags (per-card, content-driven — not a fixed width threshold):
  // collapse the status chip to ICON-only when the tags (at full text width)
  // are as wide as the title's CURRENTLY DISPLAYED area — the name is flex and
  // its area shrinks as the tags grow, so we compare against `clientWidth` (the
  // shown title width), not `scrollWidth` (the full untruncated text). When the
  // tags reach the title area, they'd be out-widthing what's actually shown, so
  // switch them to icons to give the title back its room. Re-measured on any
  // width change (sidebar resize, folder expand).
  const fitTags = () => {
    const name = card.querySelector('.session-card-name');
    const main = card.querySelector('.session-card-main');
    if (!name || !main || !name.isConnected || name.offsetParent === null) return; // hidden/detached
    card.classList.remove('tags-icon'); // measure tags at full (text) width — sync reflow, no paint
    let tagsW = 0;
    for (const el of main.children) {
      if (el === name || el.classList.contains('session-conn-dot') || el.classList.contains('session-expand-btn')) continue;
      if (getComputedStyle(el).display === 'none') continue;
      tagsW += el.offsetWidth;
    }
    if (tagsW >= name.clientWidth) card.classList.add('tags-icon'); // tags reached the displayed title area
  };
  card._fitTags = fitTags;
  requestAnimationFrame(fitTags);
  try { const ro = new ResizeObserver(fitTags); ro.observe(card); card._tagsRO = ro; } catch {}
  markRescue(card, s.sessionId);   // a rescue of it running (the hub's last word, or this page's press): «Rescuing» from the card's first draw

  return card;
}
