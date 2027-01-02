import { Resizer } from './resizer.js';
import { agoText, escHtml, createPopover, hostStateChip, hubSays, sessionMatchesFilter, showContextMenu, showToast, driveAwayWords } from './utils.js';
import { t as tr } from './i18n.js';
import { BACKEND_META, createAgentKindIcon, createBackendIcon, getAgentKindMeta, getBackendMeta, getSessionKey, AGENT_KIND_FILTER_KEY, agentKindFilterAtLoad, passesAgentKindFilter, agentKindsIn, accountBound } from './agent-meta.js';
import { installSidebarState } from './sidebar-state.js';
import { namedRow, rowTitle } from '../session-name.js';
import { folderSetKey, turnFoldKeys } from '../user-state-ops.js'; // the rename's U1: the folder sets keyed by the machine's id (PURE CJS, as sidebar-state imports it)
import { installSidebarRender } from './sidebar-render.js';
import { installSidebarRenderMobile } from './sidebar-render-mobile.js';
import { installSidebarMounts } from './sidebar-mounts.js';
import { installSidebarRail, PANEL_TABS } from './sidebar-rail.js';
import { isSignInRow } from '../day-one.js'; // lane door-day-one-landing: a sign-in terminal is not a session row
import { installSidebarWorkbench } from './sidebar-workbench.js';
import { installSidebarColumn } from './sidebar-column.js'; // lane duo-build-1: the regular class's list column (one stream of rows)
import { installSidebarTasks } from './sidebar-tasks.js';
import { installSidebarTeam } from './sidebar-team.js'; // row B-5418: a team in the list of Task Groups
import { installSidebarNarrow } from './sidebar-narrow.js'; // what of the groups is drawn under a search or a filter
import { installSidebarStatus } from './sidebar-status.js'; // 主开发 r19458: a status word is written on its card, the list is not drawn anew for it
import { keepRealCwds } from '../task-membership.js'; // PURE (主开发 r18901): a row whose folder's real path is not read yet keeps the one the list before had
import { withoutGone } from './conversation-delete.js';   // row B-333c
import { openRefreshLive, REFRESH_ICON } from './refresh-live.js'; // lane refresh-live-sessions: the list's ⋯ menu entry 「刷新所有活着的会话」
import { isStoppedBy, filterWords as stoppedFilterWords, stillWalled } from '../stopped-by.js'; // lane auto-resume-bulk: the «因限额/过载停止 (N)» filter + the menu's count
import { locateVerdict } from '../locate-verdict.js'; // B-b842: the sessions list's ONE filter predicate — the list draws what it shows, Locate names what drops a row
import { setAutoResumeForAll, openResumeStoppedDialog } from './bulk-resume.js'; // lane auto-resume-bulk: the two bulk acts
import { UI_ICONS } from './icons.js';
import { createBarFold } from './bar-fold.js'; // lane ui-controls-and-bugs: the filter row folds through THE chrome-bar fold
import { applyRescues } from './rescue-marks.js';   // 主开发 r10125 (iii): the rescue's mark on every page
import { patchSays } from './terminal-says-view.js'; // row B-1c52: a terminal's own word on its card, patched in place too
import { stateBoxes } from './state-filter.js'; // row B-5418: the flat list is narrowed by the states its cards show
import { paintStateChip } from './session-card.js';
import { patchStashHints } from './stash-strip.js'; // 2026-09-27: the card's "N waiting" hint (the stash fact), patched in place
import { standRowsOf, opensBehind } from './window-standing-view.js'; // row B-0848: the live rows whose program went on, or that let a conversation go
import { noteWarmthAnswer } from './warmth-chrome.js'; // lane cache-warmth-band (q-059 r1b): the poll tick's ONE warmth pass
import { rerenderVerdict, noteAskOnce } from './mounts-live.js'; // B-a31a cure: what a re-render does to the Remote panel (keep a healthy one, refresh a slow one)

// Consecutive failed /api/sessions polls before the sidebar admits the list is
// frozen. 3 × 5s ≈ 15s — long enough that one blip stays invisible, short
// enough that a real outage never renders a silently stale list.
const SESSION_POLL_STALE_AFTER = 3;

/**
 * THE per-session LIVE FACTS the `active-sessions` payload publishes under the
 * names every client surface reads them by — carried through `_merge()` as ONE
 * list instead of one hand-copied line each.
 *
 * WHY A LIST AND NOT MORE LINES (round-3 verifier, BLOCKER). `_merge()` does
 * not spread the live row: it REBUILDS it (the webui half is renamed into
 * webuiId/webuiName/webuiMode, `cwd` becomes the composed display/grouping
 * key, `status` is derived), so a fact that is not named here is DROPPED — and
 * `/api/sessions` discovery does not carry any of these, so the `...s` spread
 * cannot supply them either. That is the whitelist-drift class this project
 * has now been bitten by six times (2.368.4 named it at the fifth), and three
 * facts were dead RIGHT HERE when this list was written:
 *   · `worktree`/`worktreePath` (owner ruling 9) — the card badge never drew,
 *     Session Properties said "not isolated in this run" about a session the
 *     server had just reported isolated WITH a path, and the fork's
 *     `worktreePick({saved, live: sessionInfo.worktree})` always got
 *     `live: undefined` — so a fork of an isolated conversation ran in the
 *     user's real working tree;
 *   · `outputStyle` (2.369.58) — Session Properties' response-style row read
 *     `s.outputStyle` and never saw a live value, so a session running a style
 *     reported the harness default;
 *   · `remoteState` (2.219.1) — the "host unreachable" chip could not draw, so
 *     a session whose machine was gone still read as conversable.
 * Adding a key to the server payload and NOT to this list fails the drift
 * guard in scripts/test-worktree-userchan-ui.mjs, which re-derives the payload's
 * own key set from server.js.
 */
/**
 * REACHING `_merge()` IS HALF THE HOP (round-4 verifier). `_mergeAndRender()`
 * only re-renders when its DIGEST changes, and the digest listed neither
 * `worktree`/`worktreePath` nor `remoteState` — so the `worktree-path`
 * broadcast this branch added specifically to keep the badge honest repainted
 * NOTHING, and neither badge nor chip has any partial-update path (both exist
 * only inside `renderSessionCard`). A card kept claiming "Running in its own
 * git worktree" after the CLI retired the fact, and a keeper link going down
 * (`remoteState` set, `status` still 'live') could not draw its chip, until
 * some unrelated digest field happened to change.
 *
 * So each fact declares BOTH halves here: it is always CARRIED, and `digest`
 * names the projection that gates the re-render (null = carried only).
 * Gating facts must be cheap SCALARS whose value changes when the rendered
 * result changes — the digest comment below explains why churn is forbidden
 * (`startedAt` bumps on every write; a 5000-row list re-rendered every poll
 * yanks scroll/expanded state out from under the user — two real reports).
 * The four gating rows change at most once per session (an init frame, a
 * transport transition, a style pick), so they cannot reintroduce that churn.
 *
 * DELIBERATELY carried-only, measured not assumed: `todo` is an OBJECT whose
 * `current` step string changes several times per TURN, and `auth` is an
 * object the pool re-points; gating on either is exactly the 2.72.0/2.106.1
 * churn. Their surfaces (the TodoWrite pill, the billing badge) therefore
 * still repaint late (with the next draw, or in place at the next status word
 * of anybody: sidebar-status.js _rowsNow) — the same class as this finding, but a change with its
 * own churn measurement to make, not a line to slip in here.
 */
const LIVE_SESSION_FACTS = Object.freeze({
  hostRealCwd: { digest: (v) => v || '' },            // B-16d7: another machine's own real folder (Task Group membership, task-membership membershipCwds)
  remoteState: { digest: (v) => v || '' },            // 2.219.1 "host unreachable" chip
  linkHolds: { digest: null },                        // row B-0577: its wrapper keeps a line till the way stands: For you's reply box reads it (inbox-reply.js); no card draws it
  // B-318f (主开发 r8995, B-318f's full round (b)): what an end holding the row says — 'ending' | 'not-proven-gone' | null; the card's one
  // end sub-line draws it, so it GATES (a scalar that moves at most twice an end)
  ending: { digest: (v) => v || '' },
  // 主开发 r15104 (b): the threads this terminal's ended programs ran ([id] | undefined). CARRIED-ONLY: no card draws it — a saved window
  // that still names one is judged by it (desktop-manager.js threadLetGo, off the list as it arrived)
  letGo: { digest: null },
  opens: { digest: (v) => (v ? [...v].sort().join(' ') : '') },   // row B-9a0f: the conversations that a Codex terminal of a paired machine has open beside the one in front: the cards of that machine's list are drawn by it (window-standing-view.js statusThere), so it GATES; it moves once a going-on
  // row B-8656 (主开发 r18488): [{ id, n, name? }], the newest first: what waits for the conversations that this window went on from. CARRIED-ONLY: that conversation's own row says it on its card
  // (`waiting`); the window's quiet line is drawn at every merge (window-standing-view.js paintStandings)
  waitsBefore: { digest: null },
  // row B-8c35: the id of the conversation that this window's program went on in (after a /clear, say) while the window holds the one before. CARRIED-ONLY here: the
  // row it changes is the newer conversation's, whose `runsIn` and status gate its own card (_merge, _mergeAndRender)
  runs: { digest: null },
  idThere: { digest: null },                          // row B-8656: why its machine cannot tell which conversation this terminal runs: Session Properties says it (id-there-words.js); no card draws it
  // row B-34bd: { fork, started: [group id] } while the conversation has no id of its own (task-membership earlyFact): the Task Groups' lists ask by it
  // whose row this is and where it was started; it goes once, with the id, so it GATES
  early: { digest: (v) => (v ? `${v.fork ? 'fork' : 'first'} ${(v.started || []).join(' ')}` : '') },
  // row B-16eb: { is: 'asking' | 'older' | 'cannot', groups, put?, why?, late? } once it has its id (or is known older before one, by a flag of its start), where a Task Group's start list is about it (task-membership startFact): the groups' lists ask by it, and its row there
  // says it in one line. It moves a few times at most, all in its first minutes, so it GATES
  start: { digest: (v) => (v ? [v.is, (v.groups || []).join(' '), (v.put || []).join(' '), v.why || '', v.late ? 'late' : ''].join('|') : '') },
  // row B-0848: { is, named, why, since, was, fresh?, late } while the terminal is nobody (its program runs a conversation that is not its own), and { was, hand } once it has let one go (src/window-standing.js standingShown, wentOn).
  // The card's one line and the terminal's bar draw them (window-standing-view.js); each moves a few times at a going-on, so both GATE
  standing: { digest: (v) => (v ? [v.is, v.named, v.was, v.why, v.fresh ? 'fresh' : '', v.late ? 'late' : ''].join('|') : '') },
  wentOn: { digest: (v) => (v ? [v.was, ...(v.hand || [])].join('|') : '') },
  unspoken: { digest: (v) => (v ? '1' : '') },        // row B-9a0f: nobody has spoken in this Codex terminal yet, so a Restart of it begins anew (session-lifecycle.js), and the card's menu says so by the row it was drawn from. It moves a few times, in a window's first minutes
  accountId: { digest: null }, accountName: { digest: null }, accountTail: { digest: null },
  auth: { digest: null },                             // object (source/name/poolTarget)
  todoOff: { digest: null },                          // row B-5e94: that step was put away beside the chat's box, or is of a turn before (chat-input.js)
  todo: { digest: null },                             // object, changes per TodoWrite
  // THE CONVERSATION'S POOL PIN (2026-09-28): {memberId, name, at} | null — CARRIED-ONLY: the billing
  // submenu (✓ + "pinned") and Session Properties read the merged row when they open; the chip's
  // tooltip rides `auth.pinned`, so no card re-render is bought here
  poolPin: { digest: null },
  // design-user-inbox-reply D1.7: 'running'|'idle'|'waiting' — the For-you
  // inbox's running dot. CARRIED-ONLY: it flips twice per turn and no card
  // draws it, so gating on it would re-render the list every turn (the
  // 2.72.0/2.106.1 churn); the panel patches its dots from the payload itself.
  turn: { digest: null },
  // row B-1c52: { is, kind } what a Claude terminal says of itself, null: not known (src/server/terminal-says.js). A wait's begin and end GATE (its card
  // moves up); working and idle change with every turn, so the chip is patched in place then (terminal-says-view.js patchSays), as `stash` is
  says: { digest: (v) => (v && v.is === 'waiting' ? `waits ${v.kind || ''}` : '') },
  // …and the id of the window that a conversation is which a start of the hub has not read yet: it stands in the list under its socket's name (row B-6cfa). CARRIED-ONLY: the press on a For-you item finds that window by it
  // (user-todos-actions.js jump)
  standsFor: { digest: null },
  // row B-1c52: the third mode, a terminal with a form of its own ('interactive', undefined: a plain one): set at its start, so it GATES once · { stage, waits: { kind, words } | null, calls, why? },
  // what is known of it without its screen: CARRIED-ONLY, its card draws `says`
  form: { digest: (v) => v || '' }, interactive: { digest: null },
  outputStyle: { digest: (v) => v || '' },            // 2.369.58 response-style row
  // lane peer-card-sender: the live name was GIVEN (at creation / by a rename) — the card shows it before the first
  // message; a scalar that flips at most once per session (a rename), so it gates the re-render
  nameExplicit: { digest: (v) => (v ? '1' : '') },
  // lane session-title-record: the CLI's own title (2.1.288 session_title_changed) — the name ladder's middle rung
  // (src/session-name.js); a scalar that changes a few times per session at most, and the card draws it, so it gates
  cliTitle: { digest: (v) => v || '' },
  namesGiven: { digest: null },   // carried for the line above it in the merge: the names the person gave it
  // The B-6b6d spawn knobs and the origin each one came from. CARRIED-ONLY:
  // nothing on the CARD draws them (Session Properties does, and it re-reads
  // the merged row when it opens), so gating on them would buy a re-render
  // with no rendered difference — the churn this table exists to bound.
  spawnModel: { digest: null }, effort: { digest: null },
  modelOrigin: { digest: null }, effortOrigin: { digest: null },
  // agent browser P1 (§3.2.5): the conversation's browser key + rung and which
  // rung chose the pin — CARRIED-ONLY (Session Properties and the card's
  // picker read the merged row). P2 (§3.8 layer ③): the status-bar Browser
  // chip is TWO facts side by side — the profile the agent LAST USED vs the
  // PINNED default — so BOTH are scalar rows with their own digest (a digest
  // over an object must PROJECT, never return the object: `{a}` and `{b}`
  // both digest to ':[object Object]' and the chip would never repaint).
  // `browserProfileActive`: null = never used (no claim), '' = the ephemeral
  // browser, else a profile id — the three states must digest differently.
  browserKey: { digest: null }, browserVariant: { digest: null },
  browserProfileId: { digest: (v) => v || '' },                       // the PINNED half
  browserProfileActive: { digest: (v) => (v == null ? '' : (v || '~ephemeral')) }, // the LAST-USED half
  browserPinOrigin: { digest: null },
  // MULTIVIEW D4 (design-browser-multiview): the conversation's EXPLICIT browser limit (null = the default) —
  // CARRIED-ONLY: Session Properties reads the merged row when it opens; no card draws it
  browserCap: { digest: null },
  // agent browser P3 (§4.3): 'user' while somebody drives one of this
  // conversation's browsers, 'agent' when it has one, null when none — the
  // card's "Hand back" row and the status-bar chip's driving state gate on it
  browserInput: { digest: (v) => v || '' },
  // lane H (2026-09-25): the browser this conversation's agent holds LIVE right
  // now — '' none, 'ephemeral' its own managed ephemeral browser, else a
  // profile id. The card's Agent browser chip and the status-bar chip read it.
  browserLive: { digest: (v) => v || '' },
  // lane S2 (naive study 2 — three answers to "which browser"): THE browser fact — which browser this conversation
  // uses now, its pin and why they differ (src/browser-fact.js; computed ONCE server-side over the keeper's registry).
  // Every surface prints ITS words (chip, card chip, strip tab, live view title, Session Properties, the pin menu);
  // the digest is the fact's own projection (a string — never the object, the `[object Object]` trap above)
  browserFact: { digest: (v) => (v && typeof v === 'object' ? String(v.digest || '') : '') },
  worktree: { digest: (v) => (v ? '1' : '0') },       // owner ruling 9 badge
  worktreePath: { digest: (v) => v || '' },           // …and the path its tooltip names
  // design-unknown-records (2026-09-21): the last VCS fact (git chip) and the
  // published changes (PR chips) — both drawn on the card, so both GATE.
  vcs: { digest: (v) => (v ? `${v.kind}:${v.branch || ''}:${v.at || ''}` : '') },
  prLinks: { digest: (v) => (Array.isArray(v) ? v.map((r) => r.url + '@' + (r.action || '')).join('|') : '') },
  // 2026-09-27 (the owner: "我在界面里完全看不到'有消息在 queue'这件事情"): what waits for this agent's next turn
  // ({count, oldestAt, items} — src/stash-summary.js). CARRIED-ONLY: it changes with every stash write and drain,
  // so the card's "N waiting" hint and the chat's strip are PATCHED in place from the payload (patchStashHints
  // below, ChatInput's strip) — a stash change never re-renders the list
  stash: { digest: null },
  // the manager design's piece 7 (rule 3): {key, params, at} — a DELIVERY resumed it. The window's line reads it from the RAW list
  // (chat-view _onActiveSessions); carried so the MERGED row holds it too (the census: published ⇒ carried or read by name) —
  // no sidebar surface draws it, so it re-renders nothing
  resumedBy: { digest: null },
  // B-d578 (line 955, the conversation's own press): {on | can} — the conversation's fallback fact. Its status strip reads it from the
  // RAW list (chat-view _onActiveSessions: each broadcast, and the sidebar's last copy when a window opens); carried so the MERGED
  // row holds it too (the census: published ⇒ carried or read by name) — no sidebar surface draws it, so it re-renders nothing
  poolFallback: { digest: null },
  // lane bypass-no-prompts: how many of the CLI's own asks the bypass door answered this run (server.js `autoAllowed`) —
  // CARRIED-ONLY: Session Properties reads the merged row when it opens; no card draws it
  autoAllowed: { digest: null },
  // B-460d: the CPU priority the conversation started at (server.js `cpuNice`) — CARRIED-ONLY: Session Properties' row
  cpuNice: { digest: null },
  fileCheckpoints: { digest: null },   // B-437e U1 (r5967): the files fact — CARRIED-ONLY: Session Properties reads the merged row and redraws on every active-sessions frame; no card draws it
  // lane auto-resume-bulk (.349): WHY the conversation stopped — {kind: 'quota'|'overload', at, resetsAt, said,
  // autoResume} (src/stopped-by.js) — the card's chip («因用量停止 · 重置 14:00» + «自动继续：开/关») and the filter
  // row's «因限额/过载停止 (N)» draw it, so it GATES — on a scalar projection (never the object, the trap above). It
  // moves at most twice per stop (set at the turn end, cleared when the session runs) plus a toggle.
  stoppedBy: { digest: (v) => (v && typeof v === 'object' ? `${v.kind}|${v.at || ''}|${v.resetsAt || ''}|${v.autoResume === true ? 'on' : v.autoResume === false ? 'off' : ''}|${v.waiting || ''}|${v.resetsAt && v.resetsAt <= Date.now() ? 'passed' : ''}|${v.held ? 'held' : ''}|${v.lost || ''}` : '') },   // «waiting» and a reset that PASSED redraw the card
});
const LIVE_SESSION_FACT_KEYS = Object.freeze(Object.keys(LIVE_SESSION_FACTS));
/** Carry the live facts verbatim; an absent live row states nothing (null). */
const liveSessionFacts = (src) => {
  const out = {};
  for (const k of LIVE_SESSION_FACT_KEYS) out[k] = src ? (src[k] ?? null) : null;
  return out;
};
/** The render-gate projection of one row's live facts (see the digest below). */
const liveFactsDigestPart = (s) => {
  let out = '';
  for (const k of LIVE_SESSION_FACT_KEYS) {
    const d = LIVE_SESSION_FACTS[k].digest;
    if (d) out += ':' + d(s ? s[k] : null);
  }
  return out;
};

/** The regular class's landscape list column, hidden or not — this tab's choice (lane desktop-switch-phone). */
const LIST_HIDDEN_KEY = 'vibespace.listHidden';
/** THE LIST ⋯'s ROWS (lane ui-controls-and-bugs — the round's walk: the sort's words ran the filter row past a 200 / 260 px
 *  sidebar). The row folds through THE chrome-bar fold (bar-fold.js): the sort gives up its words first (its icon), then manage
 *  and sort fold into this ⋯ — and a FOLDED control is a row here (in the regular class the pair is always here: SPEC-v3 §2.3).
 *  PURE. → the row keys in order */
const SORT_ICONS = Object.freeze({
  arrows: '<svg style="width:11px;height:11px;vertical-align:-1px" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3v10M5 13l-2.5-2.5M5 13l2.5-2.5M11 13V3M11 3L8.5 5.5M11 3l2.5 2.5"/></svg>',
  clock: '<svg style="width:11px;height:11px;vertical-align:-1px" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="8" cy="8" r="6"/><path d="M8 4v4l3 1.5"/></svg>',
  folder: '<svg style="width:11px;height:11px;vertical-align:-1px" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2 4h4l2 2h6v7a1 1 0 01-1 1H3a1 1 0 01-1-1V4z"/></svg>',
});
export function listMenuKeys({ regular = false, folded = [] } = {}) {
  const f = new Set(folded || []);
  return ['refresh', ...['sort', 'manage'].filter((k) => regular || f.has(k))];
}
/** THE LIST'S PLACE OVER A RENDER (row B-0add): `places` (read before the render, one per box of `hosts`) is written back at once, and once more one
 *  frame later where the box had cut it, its content being shorter than before for a moment. That second write is owed only while the box still stands
 *  where the first one left it: who scrolled meanwhile, a person's wheel or a program's «into sight», is not taken back */
function keepPlaces(hosts, places, frame = requestAnimationFrame) {
  hosts.forEach((el, i) => {
    const keep = places[i];
    if (!keep) return;
    el.scrollTop = keep;
    const left = el.scrollTop;
    if (Math.abs(left - keep) > 2) frame(() => { if (el.scrollTop === left) el.scrollTop = keep; });
  });
}
const landscapeNow = () => { try { return window.matchMedia('(orientation: landscape)').matches; } catch { return false; } };

class Sidebar {
  constructor(app) {
    this.app = app; this.el = document.getElementById('sidebar');
    this.listEl = document.getElementById('all-sessions-list');
    this.isOpen = false;
    this._resizePreviewEl = null;

    // Resizable sidebar width — handle inside sidebar (position:fixed can't use sibling)
    this._resizer = new Resizer(this.el, 'horizontal', {
      min: 200, max: 500, initial: parseInt(localStorage.getItem('sidebarWidth')) || 260,
      storageKey: 'sidebarWidth', inside: true, liveResize: false,
      invert: () => this.app.settings?.get('sidebar.position') === 'right',
      onResizeStart: (w) => {
        this._setSidebarResizing(true);
        this._showSidebarResizePreview(w);
      },
      onResize: (w) => this._showSidebarResizePreview(w),
      onResizeEnd: (w) => {
        this._hideSidebarResizePreview();
        this._applySidebarLayoutWidth(w);
        this._fitVisibleSessions();
        requestAnimationFrame(() => this._setSidebarResizing(false));
      },
    });
    this._allSessions = [];
    this._webuiSessions = [];

    // Load from localStorage as initial cache/fallback
    this._starredIds = new Set(JSON.parse(localStorage.getItem('starredSessions') || '[]'));
    this._archivedIds = new Set(JSON.parse(localStorage.getItem('archivedSessions') || '[]'));
    this._archivedFolders = new Set(JSON.parse(localStorage.getItem('archivedFolders') || '[]').map(folderSetKey)); // folder keys — sessions under these default to archived (incl. future ones)
    this._customNames = JSON.parse(localStorage.getItem('sessionCustomNames') || '{}');
    this._sessionModes = JSON.parse(localStorage.getItem('sessionModes') || '{}'); // { sessionId: 'terminal'|'chat' }
    this._sessionConfigs = JSON.parse(localStorage.getItem('sessionConfigs') || '{}'); // { sessionKey: {model, effort, permission} }
    this._sessionGroups = JSON.parse(localStorage.getItem('sessionGroups') || '{}'); // { groupName: [sessionId, ...] }
    this._groupFolders = JSON.parse(localStorage.getItem('groupFolders') || '{}'); // { groupName: [folderPath, ...] }
    this._userSync(); // lane sidebar-echo-order: the page's user-state engine starts HERE, from this display copy — before any act

    this._sortMode = localStorage.getItem('sessionSort') || 'recent';
    this._backendFilter = new Set(JSON.parse(localStorage.getItem('backendFilter') || '[]'));
    this._hostFilter = new Set(JSON.parse(localStorage.getItem('hostFilter') || '[]')); // empty = all; 'local' or host ids
    // Default = PRIMARY only (owner report 2.369.32: codex sub-agent threads
    // flooded the list). '' = ALL. A choice is a VIEW of this page, kept in
    // sessionStorage only (2026-09-24: a persisted ALL/↳ from one click kept
    // flooding every later load) — the legacy localStorage key is dropped.
    try { localStorage.removeItem(AGENT_KIND_FILTER_KEY); } catch { }
    let storedKind = null;
    try { storedKind = sessionStorage.getItem(AGENT_KIND_FILTER_KEY); } catch { }
    this._agentKindFilter = agentKindFilterAtLoad(storedKind);
    this._collapsedFolders = new Set(JSON.parse(localStorage.getItem('collapsedFolders') || '[]'));
    this._expandedFolders = new Set(JSON.parse(localStorage.getItem('expandedFolders') || '[]'));
    // the rename's U1: an old fold key (a remote folder's LABEL) waits for the machines list to be moved (_moveFoldKeys) — asked now
    if ([...this._collapsedFolders, ...this._expandedFolders].some((k) => k.includes(': ') && !k.includes('::'))) setTimeout(() => this._ensureHostsData?.(), 0);   // any key a machine's label may head (F1: a name with a colon, a drive-letter path)
    this._expandedCardId = null; // only one card expanded at a time

    // Tab state: 'folders' | 'tasks' | 'mounts'
    this._activeTab = 'folders';
    // Mobile mode from centralized app.isMobile
    this._mobileMode = app.isMobile;

    // Fetch server state (source of truth)
    this._fetchUserState();
    // Task store (tasks ⊃ groups — the board data, from /api/tasks)
    this._initTasks(); this._handHeard();

    // Card-level settings are read at CARD BUILD time — without a re-render
    // kick, changing them only took effect on the next digest change (users
    // read that as "needs a page refresh"). _render() preserves scroll.
    for (const k of ['sessionCard.clickBehavior', 'sessionCard.findMode', 'sessionCard.clickToCopy',
      'sessionCard.visibleFields']) {
      app.settings?.on(k, () => this._render());
    }

    // Mounts/machines WS handlers (incl. the machine-ports-new toast) must be
    // live from PAGE LOAD — gated behind the Remote tab's first render, a user
    // who never opened that tab NEVER saw a new-port notification (real report)
    setTimeout(() => { try { this._initMountsSync?.(); } catch {} }, 0);
    // vscode-style activity rail (sidebar.activityRail, default ON)
    setTimeout(() => { try { this._railInit?.(); } catch {} }, 0);

    // Listen for user-state-updated WebSocket messages from other clients
    app.ws.onGlobal((msg) => {
      if (msg.type === 'user-state-updated' && msg.state) {
        if (this._applyServerState(msg.state) === false) return;   // lane sidebar-echo-order: the past (stateRev at or below the page's)
        this._render();
        this.app.updateTaskbar();
      }
    });

    document.getElementById('sidebar-toggle').onclick = () => this.toggle();
    document.getElementById('sidebar-close').onclick = () => this.toggle(false);
    // 150ms debounce: every keystroke re-ran the full folder-grouping render
    // over ~5k sessions (audit round-2)
    document.getElementById('session-filter').oninput = () => {
      this._doorFound = null; // the tile door's one match is marked only while its search stands (r4)
      this._doorQuery = null; // …and what the status filter hides of it is said only then (B-54d9 N5)
      clearTimeout(this._filterTimer);
      this._filterTimer = setTimeout(() => this._render(), 150);
    };

    // Build tab bar
    this._buildTabBar();

    // Sort toggle
    const sortBtn = document.getElementById('sort-toggle');
    this._updateSortBtn(sortBtn);
    // the sort menu opens where it was asked from: the button, or — in the regular class, where the button is hidden and sort
    // is a row of the list's ⋯ — that ⋯ (lane ui-controls-and-bugs: never against a hidden button at the screen's corner)
    sortBtn.onclick = (e, from = sortBtn) => {
      if (this._activeTab === 'tasks') {
        // Task View sort menu (urgency/status/recent/name) — same control
        // position as the Folders sort, per-context contents.
        const r = from.getBoundingClientRect();
        const SORTS = { urgency: tr('Urgency + status'), status: tr('Status'), recent: tr('Recent'), name: tr('Name') };
        showContextMenu(r.left, r.bottom + 2, [{ caption: tr('Sort by') }, ...Object.entries(SORTS).map(([k, label]) => ({
          label: (this._taskViewSortMode === k ? '✓ ' : '  ') + label,
          action: () => {
            this._taskViewSortMode = k;
            try { localStorage.setItem('vibespace.taskViewSort', k); } catch {}
            this._updateSortBtn(sortBtn);
            this._render();
          },
        }))]);
        return;
      }
      // Folders: a menu of its two orders (it toggled on each press, saying nothing — lane ui-controls-and-bugs)
      const r = from.getBoundingClientRect();
      showContextMenu(r.left, r.bottom + 2, [{ caption: tr('Sort by') }, ...[['recent', tr('Recent')], ['folder', tr('Folder')]].map(([k, label]) => ({
        label: (this._sortMode === k ? '✓ ' : '  ') + label,
        action: () => {
          this._sortMode = k;
          localStorage.setItem('sessionSort', this._sortMode);
          this._updateSortBtn(sortBtn);
          this._render();
        },
      }))]);
    };

    // Status filter dropdown (multi-select: live, running, stopped, archived)
    const defaultFilter = this.app.settings?.get('sidebar.defaultStatusFilter') ?? ['live', 'tmux', 'external', 'stopped'];
    this._statusFilter = new Set(defaultFilter);
    this._activeView = null; // null = ALL (show all selected filters), or a specific status string
    const filterBtn = document.getElementById('live-filter');
    filterBtn.onclick = (e) => {
      e.stopPropagation();
      const own = document.querySelector('.status-filter-menu:not(.backend-filter-menu)');
      if (own) { own.remove(); return; }
      this._showStatusFilterMenu(filterBtn);
    };
    const backendFilterBtn = document.getElementById('backend-filter');
    backendFilterBtn.onclick = (e) => {
      e.stopPropagation();
      if (document.querySelector('.backend-filter-menu')) { document.querySelector('.backend-filter-menu').remove(); return; }
      this._showBackendFilterMenu(backendFilterBtn);
    };
    this._updateBackendFilterBtn(backendFilterBtn);
    // Manage mode: batch-terminate via a ✕ on every running card's collapsed row
    const manageBtn = document.getElementById('manage-toggle');
    if (manageBtn) {
      manageBtn.onclick = (e) => {
        e.stopPropagation();
        this._manageMode = !this._manageMode;
        this._manageMarks = new Map(); // fresh selection each time
        manageBtn.classList.toggle('active', this._manageMode);
        this.el.classList.toggle('manage-mode', this._manageMode);
        this._render();
      };
    }
    // THE LIST-WIDE ACTIONS (lane refresh-live-sessions): the session list had no menu of its own — the ⋯ beside sort
    // holds what acts on every session in the list; today 「刷新所有活着的会话」 (src/lib/refresh-live.js)
    const listMenuBtn = document.getElementById('session-list-menu');
    if (listMenuBtn) {
      listMenuBtn.innerHTML = UI_ICONS.more;   // the library's own static SVG
      listMenuBtn.onclick = (e) => {
        e.stopPropagation();
        const r = listMenuBtn.getBoundingClientRect();
        // lane auto-resume-bulk: the two bulk acts (also on Settings → Spending, the auto-resume row). N = the marked
        // sessions whose own stated reset has passed (the dialog re-asks the pool and says who is still walled)
        const stoppedN = (this._allSessions || []).filter((s) => isStoppedBy(s) && !stillWalled(s.stoppedBy).walled).length;
        const flipAll = async (on) => {
          try {
            const r = await setAutoResumeForAll(this.app, on);
            showToast(on ? tr('Auto-continue is on for {n} more sessions', { n: r.changed || 0 }) : tr('Auto-continue is off for {n} sessions', { n: r.changed || 0 }) + (r.stoppedBatch ? ' ' + tr('The running resume of stopped sessions was stopped.') : ''));   // lg-recovery U2 cure: the flip stopped a running batch — said
          } catch (err) { showToast(tr('Could not change auto-continue: {why}', { why: err.message }), { type: 'error' }); }
        };
        const ROWS = {
          refresh: { labelHtml: `${REFRESH_ICON} ${escHtml(tr('Refresh all live sessions…'))}`, label: tr('Refresh all live sessions…'), action: () => openRefreshLive(this.app) },
          sort: { label: tr('Sort by'), action: () => document.getElementById('sort-toggle')?.onclick?.(null, listMenuBtn) },   // its menu at this ⋯
          manage: { label: tr('Manage mode — show quick terminate buttons'), action: () => document.getElementById('manage-toggle')?.click() },
        };
        // the regular class's head has no room for sort / manage, and a narrow row folds them: they are rows of this ⋯ then
        const rows = listMenuKeys({ regular: this._regularMode, folded: this._filterFold?.folded() }).map((k) => ROWS[k]);
        rows.splice(1, 0,   // the bulk acts sit beside the other act on every session (refresh), above the folded controls
          { labelHtml: `${UI_ICONS.autoContinue || ''} ${escHtml(tr('Turn auto-continue on for every session'))}`, label: tr('Turn auto-continue on for every session'), action: () => flipAll(true) },
          { labelHtml: `${UI_ICONS.pause || ''} ${escHtml(tr('Turn auto-continue off for every session'))}`, label: tr('Turn auto-continue off for every session'), action: () => flipAll(false) },
          { labelHtml: `${UI_ICONS.playAll || ''} ${escHtml(tr('Resume every session a usage limit or overload stopped ({n})', { n: stoppedN }))}…`, label: tr('Resume every session a usage limit or overload stopped ({n})', { n: stoppedN }), action: () => openResumeStoppedDialog(this.app) },
        );
        showContextMenu(r.left, r.bottom + 2, rows);
      };
      // THE FILTER ROW never runs past the sidebar: search · filter · manage · sort · ⋯ through THE chrome-bar fold — the sort's
      // words go first (its icon, the order in its title), then manage, then sort fold into the ⋯ (above); the search and the
      // filter never fold. The regular class moves the filter and the ⋯ into the head: the fold stands aside there.
      const row = document.getElementById('session-filter-row');
      if (row) {
        row.classList.add('sfr-bar'); sortBtn.classList.add('sort-btn'); listMenuBtn.classList.add('sfr-more');
        const FOLD = { search: 0, filter: 0, live: 0, manage: 20, sort: 10 };   // 0 never folds; a higher one folds first
        this._filterFold = createBarFold(row, {
          more: listMenuBtn,
          moreAlways: () => listMenuBtn.style.display !== 'none',
          suspended: () => !!this._regularMode,
          items: () => [['search', 'session-filter'], ['filter', 'backend-filter'], ['live', 'live-filter'], ['manage', 'manage-toggle'], ['sort', 'sort-toggle']]
            .map(([key, id]) => ({ key, el: document.getElementById(id), priority: FOLD[key], ...(key === 'search' ? { flexMin: 64 } : {}), ...(key === 'sort' ? { compactClass: 'sort-compact' } : {}) }))
            .filter((it) => it.el && it.el.parentElement === row),
        });
      }
    }
    // Apply defaultStatusFilter once after async settings load (setting may differ from schema default)
    const _applyDefaultFilter = (val) => {
      this._statusFilter = new Set(val);
      this._activeView = null;
      this._updateFilterBtn(filterBtn);
      this._updateBackendFilterBtn(backendFilterBtn);
      this._renderQuickTabs(); // quick-tab row must reflect the async-loaded filter too
      this._render();
      this.app.settings?.off('sidebar.defaultStatusFilter', _applyDefaultFilter);
    };
    this.app.settings?.on('sidebar.defaultStatusFilter', _applyDefaultFilter);
    // Default tab + Task-Groups default sub-view (one-shot after async settings
    // load, same pattern as defaultStatusFilter; a manual click wins).
    const _applyDefaultTab = (val) => {
      this.app.settings?.off('sidebar.defaultTab', _applyDefaultTab);
      if (!this._tabTouched && val && ['folders', 'tasks', 'mounts'].includes(val) && val !== this._activeTab) {
        this._activeTab = val;
        this._updateTabs();
        this._render();
        // Rail chrome must follow (real report: content landed on the default
        // tab while the rail highlight + header title stayed on the
        // localStorage-restored pre-refresh panel — the rail restores first,
        // this async one-shot then switched content only)
        this._railSync?.();
        this._railApplyTitle?.();
      }
    };
    this.app.settings?.on('sidebar.defaultTab', _applyDefaultTab);
    const _applyDefaultView = (val) => {
      this.app.settings?.off('sidebar.defaultBoardView', _applyDefaultView);
      if (!this._boardViewTouched && (val === 'groups' || val === 'tasks') && val !== this._boardView) {
        this._boardView = val;
        if (this._activeTab === 'tasks') this._render();
      }
    };
    this.app.settings?.on('sidebar.defaultBoardView', _applyDefaultView);
    this._updateTabs(); // apply per-tab chrome for the initial tab
    this._renderQuickTabs();
    this._renderAgentKindQuickTabs();
    // Re-render quick tabs after settings finish loading (async)
    this.app.settings?.on('sidebar.enableStatusQuickTabs', () => this._renderQuickTabs());

    this._sessionDigest = '';
    app.ws.onGlobal((msg) => {
      if (msg.type === 'active-sessions') { this._webuiSessions = msg.sessions; this._mergeAndRender(); patchStashHints(this.listEl, msg.sessions); try { this._followPins(msg.sessions); } catch { } try { this.app?._followResumed?.(msg.sessions); } catch { } }   // the "N waiting" hint: patched in place, never a re-render; the manager design's piece 4: an ENDED window turns live in its row when its conversation runs again (session-lifecycle _followResumed)
      if (msg.type === 'active-sessions') this._teamsNow?.();   // row B-5418: a member that begins or ends its turn is said on its lead's card, where no list is drawn anew
    });
    this._poll();
  }

  /** row B-1c52: a terminal works or rests, and nothing else of the list moved: its chip alone is drawn again (each card holds the word it was drawn with); with a state filter on, the board is, where a row comes or goes by it */
  _saysMoved() {
    const rows = this._allSessions || [];
    if (this._activeTab === 'tasks' && this._boardView === 'tasks' && this._taskViewStatusFilter?.length) {
      const waiting = this._waitingSet(), on = rows.filter((s) => s.says && this._taskViewMatch(s, waiting)).map((s) => s.webuiId).join();
      if (on !== this._saysOn) { this._render(); this._saysOn = on; return; }
    }
    patchSays(this.listEl, rows, (card, s) => { paintStateChip(card, s, this); card._fitTags?.(); });
  }

  // State methods (star/archive/rename/groups/migration) installed by sidebar-state.js mixin

  // ── Tab Bar ──

  _buildTabBar() {
    const section = this.listEl.parentElement;
    const tabBar = document.createElement('div');
    tabBar.className = 'sidebar-tabs';
    const foldersTab = document.createElement('button');
    foldersTab.className = 'sidebar-tab active';
    foldersTab.textContent = tr('Folders');
    foldersTab.dataset.tab = 'folders';
    foldersTab.onclick = () => { this._tabTouched = true; this._activeTab = 'folders'; this._updateTabs(); this._render(); };
    const tasksTab = document.createElement('button');
    tasksTab.className = 'sidebar-tab';
    tasksTab.textContent = tr('Task Groups');
    tasksTab.dataset.tab = 'tasks';
    tasksTab.onclick = () => { this._tabTouched = true; this._activeTab = 'tasks'; this._updateTabs(); this._render(); };
    const mountsTab = document.createElement('button');
    mountsTab.className = 'sidebar-tab';
    mountsTab.textContent = tr('Remote');
    mountsTab.dataset.tab = 'mounts';
    mountsTab.onclick = () => { this._tabTouched = true; this._activeTab = 'mounts'; this._updateTabs(); this._render(); };
    tabBar.append(foldersTab, tasksTab, mountsTab);
    section.insertBefore(tabBar, section.firstChild);
  }

  _updateTabs() {
    const tabs = this.el.querySelectorAll('.sidebar-tab');
    tabs.forEach(t => t.classList.toggle('active', t.dataset.tab === this._activeTab));
    // Per-tab chrome: ONE filter/sort story per tab. Folders keeps the full
    // global set; Task Groups keeps just the text filter + manage mode (its
    // views carry their own sort/filter toolbar); Remote needs none of it.
    const t = ['ports', 'agents', 'plugins'].includes(this._activeTab) ? 'mounts' : this._activeTab;
    const show = (id, on) => { const el = document.getElementById(id); if (el) el.style.display = on ? '' : 'none'; };
    show('session-filter', t !== 'mounts');
    // The unified filter menu (status/backend/machine/kind) applies on BOTH
    // session tabs — its backend/host/kind dimensions filter the Tasks tab too
    // (hiding it while they silently kept filtering was a 2.47.0 bug); its
    // Status section self-hides on the tasks tab (see _showBackendFilterMenu).
    show('backend-filter', t !== 'mounts');
    // Sort: Folders = recent/folder cycle; Tasks tab shows it only in the flat
    // Tasks view (the Groups board has a fixed attention order). Same button,
    // per-context behavior — no separate toolbar row inside the view.
    show('sort-toggle', t === 'folders' || (t === 'tasks' && this._boardView === 'tasks')); // Tasks flat view has its sort on ALL form factors now
    this._updateSortBtn(document.getElementById('sort-toggle'));
    show('manage-toggle', t !== 'mounts');
    show('session-list-menu', t !== 'mounts'); // the list-wide ⋯ menu: wherever sessions are listed
    show('status-quick-tabs', t === 'folders');
    show('stopped-quick-tabs', t === 'folders'); // lane auto-resume-bulk: the «stopped by a limit or overload» pill — a quick-view tab like its neighbour
    show('agent-kind-quick-tabs', t !== 'mounts'); // agentKind filter applies on tasks too
  }

  // ── Highlight / Sort / Filter ──

  highlightSession(sessionId) {
    this.listEl.querySelectorAll('.session-item-card').forEach(c => c.classList.remove('highlighted', 'highlight-flash'));
    // Only a focus CHANGE may expand folders / scroll the card into view.
    // This runs repeatedly (every focus notify + broadcast re-render) and the
    // old unconditional scrollIntoView dragged the list back to the focused
    // card while the user browsed OTHER cards — the "sidebar keeps jumping
    // back" mystery (user-diagnosed). While the pointer is inside the sidebar
    // the user owns the scroll — never yank it.
    const isNew = this._lastHighlightId !== sessionId;
    this._lastHighlightId = sessionId;
    if (!sessionId) return;
    const userBrowsing = !!this.el?.matches?.(':hover');
    const mayScroll = isNew && !userBrowsing;

    // The target card may be inside a COLLAPSED folder/group (CSS-hidden) or a
    // LAZY folder whose cards haven't rendered yet — in both cases a plain
    // scroll finds nothing or a hidden node. First locate the containing
    // folder-group via its stored lazy item list (present even before render),
    // expand it (persisting so it stays open), and force-render its cards.
    if (mayScroll) this._openFolderOf(sessionId);

    for (const card of this.listEl.querySelectorAll('.session-item-card')) {
      if ((card._forkName || card._sessionId) === sessionId) {
        card.classList.add('highlighted');
        if (isNew) requestAnimationFrame(() => card.classList.add('highlight-flash'));
        if (mayScroll) {
          if (card.scrollIntoViewIfNeeded) card.scrollIntoViewIfNeeded(false);
          else card.scrollIntoView({ block: 'nearest' });
        }
        break;
      }
    }
  }

  /** The folder that holds this conversation, OPENED and DRAWN: a collapsed folder opened and remembered as expanded, a LAZY
   *  folder's cards built (highlightSession's jump and «Locate in sidebar» share it — lane think-tools-phone). → true when a folder
   *  of the list holds it. */
  _openFolderOf(sessionId) {
    if (this._openTeamOf(sessionId)) return true;   // row B-5418: in a team, whose cards are no folder's
    for (const group of this.listEl.querySelectorAll('.folder-group')) {
      const sessionsDiv = group.querySelector('.folder-sessions');
      const items = sessionsDiv?._lazyItems;
      if (!items || !items.some(s => (s.early?.fork ? `webui:${s.webuiId}` : s.sessionId) === sessionId)) continue;
      if (group.classList.contains('collapsed')) {
        group.classList.remove('collapsed');
        const key = group._collapseKey;
        if (key) {
          this._collapsedFolders.delete(key);
          // Counts as explicit expansion — a huge auto-collapsed folder must
          // not re-collapse on the next render right after we jumped into it
          this._expandedFolders.add(key);
          localStorage.setItem('collapsedFolders', JSON.stringify([...this._collapsedFolders]));
          localStorage.setItem('expandedFolders', JSON.stringify([...this._expandedFolders]));
        }
      }
      if (sessionsDiv.dataset.lazy && sessionsDiv.dataset.lazy !== 'rendered') {
        sessionsDiv.innerHTML = '';
        sessionsDiv.style.minHeight = '';
        for (const s of items) sessionsDiv.appendChild(this._buildSessionCard(s, sessionsDiv._lazyOpts || {}));   // under its group, with what it says there (row B-16eb: «not added» and its press)
        sessionsDiv.dataset.lazy = 'rendered';
      }
      return true;
    }
    return false;
  }

  /** THE LOCATE FACTS (lane think-tools-phone, 主开发 2026-11-17): the sessions list's own facts about ONE conversation, for the PURE
   *  verdict (src/locate-verdict.js) — built by the SAME builder the list filters every row with (B-b842: `_listRowFacts`). */
  _locateFacts(sessionId) {
    const s = (this._allSessions || []).find((x) => (x.early?.fork ? `webui:${x.webuiId}` : x.sessionId) === sessionId);   // row B-34bd: two rows show one id: by it the source, a waiting fork by its own name
    if (!s) return { present: false };
    return this._listRowFacts(s, this._listFilterCtx((document.getElementById('session-filter')?.value || '').toLowerCase()));
  }

  /** THE LIST'S FILTER SETTINGS, read once per pass (B-b842): the search words, the agent / location / kind filters, the «stopped by
   *  a limit or overload» pill, the tab, the status filter and the quick view — what every row is judged against. */
  _listFilterCtx(term) {
    return {
      term, backendFilter: [...this._backendFilter], hostFilter: [...this._hostFilter], kindFilter: this._agentKindFilter || null,
      stoppedOnly: !!this._stoppedOnly, tasksTab: this._activeTab === 'tasks', showArchived: this._statusFilter.has('archived'),
      statusFilter: [...this._statusFilter], statusOn: [...this._statusFilter].filter((x) => x !== 'archived'), activeView: this._activeView || null,   // statusOn: once a draw, not once a row
    };
  }

  /** ONE ROW'S FACTS for the verdict (B-b842): the same matchers the list always used — the search box's (shared with the remote
   *  zones), the agent kind's, the stopped pill's — each asked only when its filter is on. */
  _listRowFacts(s, ctx) {
    return {
      present: true, term: ctx.term, matchesTerm: !ctx.term || sessionMatchesFilter(s, ctx.term),
      backend: s.backend || 'claude', backendFilter: ctx.backendFilter, host: s.host || 'local', hostFilter: ctx.hostFilter,
      kindPass: !ctx.kindFilter || passesAgentKindFilter(s, ctx.kindFilter), stoppedOnly: ctx.stoppedOnly, stoppedBy: ctx.stoppedOnly ? isStoppedBy(s) : false,
      tasksTab: ctx.tasksTab, archived: !!this.isArchived(s), showArchived: ctx.showArchived, status: s.status, statusFilter: ctx.statusFilter,
      statusOn: ctx.statusOn, activeView: ctx.activeView,
    };
  }

  /** THE SESSIONS LIST'S FILTERS — ONE PREDICATE (B-b842, 主开发 2026-11-19): every row is judged by the PURE verdict Locate says
   *  (src/locate-verdict.js) over `_listRowFacts`; the rows it shows are the list. The counts the hints read come from the same
   *  verdicts: `searched` — what the search and the filters before the status filter leave (B-54d9 N5); `archivedHid` — the
   *  archived rows the default filter hides (never on the Tasks board); `statusLeft` — what is left after the status filter and
   *  Archived, before a quick view (null on the Tasks board, which has neither). */
  _filterSessions(term) {
    const ctx = this._listFilterCtx(term);
    const sessions = [];
    let searched = 0, archivedHid = 0, statusLeft = ctx.tasksTab ? null : 0;
    for (const s of this._allSessions || []) {
      const v = locateVerdict(this._listRowFacts(s, ctx));
      if (v.show) sessions.push(s);
      if (v.show || v.why === 'archived' || v.why === 'status' || v.why === 'view') searched++;
      if (v.why === 'archived' && !ctx.tasksTab) archivedHid++;
      if (statusLeft !== null && (v.show || v.why === 'view')) statusLeft++;
    }
    return { sessions, searched, statusLeft, archivedHid };
  }

  /** A locate verdict's NAME in the words the list's own controls show — the filter menu's rows (Live / Stopped…, an agent's
   *  label, Local or a machine's name) and the quick tabs (LIVE / STOP…) — never a raw id («stopped» is no word in zh or ja). */
  _locateName(why, name) {
    const id = String(name || '');
    if (why === 'status') return ({ live: tr('Live'), tmux: tr('Tmux'), external: tr('External'), stopped: tr('Stopped') })[id] || id;
    if (why === 'view') return ({ live: tr('LIVE'), tmux: tr('TMUX'), external: tr('EXT'), stopped: tr('STOP'), archived: tr('ARCH') })[id] || id.toUpperCase();
    if (why === 'backend') return getBackendMeta(id).label;
    if (why === 'host') return id === 'local' ? tr('Local') : ((this._hostsData?.hosts || []).find((h) => h.id === id)?.name || (this._allSessions || []).find((s) => s.host === id)?.hostName || id);
    return id;
  }

  /** A locate verdict's DOOR: the one act that shows the row — the same writes the filter's own row in the funnel makes (its saved
   *  value, the quick view back to ALL, the button's look), then the list drawn again. */
  _locateDoor(why) {
    const btn = (id) => document.getElementById(id);
    if (why === 'search') { const el = btn('session-filter'); if (el) el.value = ''; }
    else if (why === 'backend') { this._backendFilter = new Set(); this._saveListFilters(); this._activeView = null; if (btn('backend-filter')) this._updateBackendFilterBtn(btn('backend-filter')); }
    else if (why === 'host') { this._hostFilter = new Set(); this._saveListFilters(); this._activeView = null; }
    else if (why === 'kind') { this._showAllAgentKinds(); return; }
    else if (why === 'stopped') { this._stoppedOnly = false; this._renderStoppedQuickTab?.(); }   // the pill's own press (B-b842)
    else if (why === 'archived' || why === 'status') {
      if (why === 'archived') this._statusFilter.add('archived'); else for (const x of ['live', 'tmux', 'external', 'stopped']) this._statusFilter.add(x);
      this._saveListFilters();
      this._activeView = null;
      if (btn('live-filter')) this._updateFilterBtn(btn('live-filter'));
    } else if (why === 'view') this._activeView = null;
    this._renderQuickTabs?.();   // the quick-view row says ALL again (the ALL tab and showSessionsNamed do the same)
    this._render();
  }

  /** ALL THAT NARROWS THE LIST, TAKEN AWAY BY ONE PRESS (./sidebar-narrow.js): the search, and what of the filters counts on the tab that is open. The conversation kinds go back to how they always stand */
  _clearNarrow() {
    const n = this._narrow, btn = (id) => document.getElementById(id), box = btn('session-filter'); if (box) box.value = ''; clearTimeout(this._filterTimer); this._doorFound = this._doorQuery = null;
    if (n && n.filter) {
      this._backendFilter = new Set(); this._hostFilter = new Set(); if (btn('backend-filter')) this._updateBackendFilterBtn(btn('backend-filter'));
      if (this._agentKindFilter && this._agentKindFilter !== 'primary') this._mainKinds();
      if (this._activeTab !== 'tasks') { this._stoppedOnly = false; for (const x of ['live', 'tmux', 'external', 'stopped']) this._statusFilter.add(x); }
      this._activeView = null; this._saveListFilters(); if (btn('live-filter')) this._updateFilterBtn(btn('live-filter')); this._renderStoppedQuickTab?.(); this._renderQuickTabs?.();
    }
    this._render();
  }

  /** The list's three saved filters, written in ONE place — the funnel's rows and a Locate door both come here (lane
   *  think-tools-phone: test-user-state-echo holds every browser-store write to the sites master makes). */
  _saveListFilters() {
    localStorage.setItem('statusFilter', JSON.stringify([...this._statusFilter]));
    localStorage.setItem('backendFilter', JSON.stringify([...this._backendFilter]));
    localStorage.setItem('hostFilter', JSON.stringify([...this._hostFilter]));
  }

  _updateSortBtn(btn) {
    if (!btn) return;
    // Context-aware: on the Task Groups tab (Tasks view) the button owns the
    // Task View sort menu; on Folders the recent / folder menu.
    // lane ui-controls-and-bugs (the walk's sidebar-sessions-18: sort was a clock): the button SAYS the current order (its menu
    // offers the others) — on the Task Groups tab its own orders, on Folders recent / folder
    const words = this._activeTab === 'tasks'
      ? ({ urgency: tr('Urgency + status'), status: tr('Status'), recent: tr('Recent'), name: tr('Name') })[this._taskViewSortMode] || tr('Urgency + status')
      : (this._sortMode === 'recent' ? tr('Recent') : tr('Folder'));
    // its ICON is the fold's short form (a narrow row): the release's own drawings, the order still in the title
    const icon = this._activeTab === 'tasks' ? SORT_ICONS.arrows : this._sortMode === 'recent' ? SORT_ICONS.clock : SORT_ICONS.folder;
    btn.innerHTML = `<span class="sort-ico" aria-hidden="true">${icon}</span><span class="sort-words">${escHtml(words)} ▾</span>`;
    btn.setAttribute('aria-haspopup', 'menu');
    btn.title = tr('Sort by: {mode}', { mode: words });
  }

  _showStatusFilterMenu(anchor) {
    const menu = createPopover(anchor, 'status-filter-menu');

    const items = [
      { id: 'live', label: tr('Live'), color: 'var(--green)' },
      { id: 'tmux', label: tr('Tmux'), color: 'var(--blue)' },
      { id: 'external', label: tr('External'), color: 'var(--yellow)' },
      { id: 'stopped', label: tr('Stopped'), color: 'var(--text-dim)' },
      { id: 'archived', label: tr('Archived'), color: 'var(--text-dim)' },
    ];
    for (const item of items) {
      const row = document.createElement('label'); row.className = 'status-filter-item';
      const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = this._statusFilter.has(item.id);
      const dot = document.createElement('span'); dot.style.cssText = `width:6px;height:6px;border-radius:50%;background:${item.color};flex-shrink:0`;
      const lbl = document.createElement('span'); lbl.textContent = item.label;
      cb.onchange = () => {
        if (cb.checked) this._statusFilter.add(item.id); else this._statusFilter.delete(item.id);
        this._activeView = null; // reset to ALL when filter changes
        this._updateFilterBtn(anchor);
        this._renderQuickTabs();
        this._render();
      };
      row.append(cb, dot, lbl);
      menu.appendChild(row);
    }
  }

  _getAvailableBackends() {
    const ids = new Set(this._backendFilter.size ? [...this._backendFilter] : ['claude']);
    for (const s of [...(this._systemSessions || []), ...(this._webuiSessions || [])]) {
      if (s.backend) ids.add(s.backend);
    }
    return [...ids];
  }

  _showBackendFilterMenu(anchor) {
    // Unified filter (2026-07 redesign): one popover with Status / Backend /
    // Location / Agent-kind sections replaces three rows of controls.
    // Own class — sharing .status-filter-menu made the two filter buttons'
    // open/close toggles fight each other (status click closed the backend
    // menu; backend's own toggle check never matched)
    const menu = createPopover(anchor, 'backend-filter-menu status-filter-menu');
    // On the Task Groups tab (flat Tasks view) the first section is the session
    // STATE filter (./state-filter.js, by the cards' words) — it lives HERE so all
    // narrowing controls share one menu instead of a second toolbar row.
    if (this._activeTab === 'tasks' && this._boardView === 'tasks') {
      const head = document.createElement('div');
      head.className = 'status-filter-sec';
      head.style.borderTop = 'none';
      head.textContent = tr('State');
      menu.appendChild(head);
      const waiting = this._waitingSet(), found = new Set((this._flatAll || []).flatMap((s) => this._picksOf(s, waiting)));
      stateBoxes(menu, this._taskViewStatusFilter, found, (picks) => { this._taskViewStatusFilter = picks; this._render(); });
      const hint = document.createElement('div');
      hint.className = 'status-filter-hint';
      hint.textContent = tr('none checked = show all states');
      menu.appendChild(hint);
    }
    // The connection-Status section is FOLDERS-ONLY: the Task Groups tab
    // deliberately bypasses the status filter (a group's members are often
    // stopped — 2.41.0), and Task View has its own state filter (above). Showing
    // dead checkboxes there would misrepresent what's being filtered.
    if (this._activeTab !== 'tasks') {
      const head = document.createElement('div');
      head.className = 'status-filter-sec';
      head.style.borderTop = 'none';
      head.textContent = tr('Status');
      menu.appendChild(head);
      for (const [id, label] of [['live', tr('Live')], ['tmux', tr('Tmux')], ['external', tr('External')], ['stopped', tr('Stopped')], ['archived', tr('Archived')]]) {
        const row = document.createElement('label'); row.className = 'status-filter-item';
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = this._statusFilter.has(id);
        cb.onchange = () => {
          if (cb.checked) this._statusFilter.add(id); else this._statusFilter.delete(id);
          this._saveListFilters();
          this._activeView = null;
          this._render();
        };
        const lbl = document.createElement('span'); lbl.textContent = label;
        row.append(cb, lbl);
        menu.appendChild(row);
      }
    }
    const backends = this._getAvailableBackends(), several = backends.length > 1 || this._backendFilter.size > 0 || !menu.childNodes.length;   // (of one program there is nothing to choose, like of one machine below; the menu is never empty)
    if (several) {
      const bhead = document.createElement('div');
      bhead.className = 'status-filter-sec';
      if (this._activeTab === 'tasks' && this._boardView !== 'tasks') bhead.style.borderTop = 'none';
      bhead.textContent = tr('Backend');
      menu.appendChild(bhead);
    }
    for (const id of several ? backends : []) {
      const meta = getBackendMeta(id);
      const row = document.createElement('label'); row.className = 'status-filter-item';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = this._backendFilter.size === 0 || this._backendFilter.has(id);
      const dot = createBackendIcon(id, { className: 'sidebar-backend-filter-icon', title: meta.label });
      const lbl = document.createElement('span'); lbl.textContent = meta.label;
      cb.onchange = () => {
        const next = this._backendFilter.size === 0 ? new Set(backends) : new Set(this._backendFilter);
        if (cb.checked) next.add(id); else next.delete(id);
        this._backendFilter = next.size === backends.length ? new Set() : next;
        this._saveListFilters();
        this._activeView = null;
        this._updateBackendFilterBtn(anchor);
        this._render();
      };
      row.append(cb, dot, lbl);
      menu.appendChild(row);
    }

    // ── Location section (local / each remote host) ──
    const hosts = new Map([['local', tr('Local')]]);
    for (const s of this._allSessions || []) if (s.host) hosts.set(s.host, s.hostName || s.host);
    for (const h of this._hostsData?.hosts || []) hosts.set(h.id, h.name);
    if (hosts.size > 1) {
      const head = document.createElement('div');
      head.className = 'status-filter-sec';
      head.textContent = tr('Location');
      menu.appendChild(head);
      const all = [...hosts.keys()];
      for (const [hid, label] of hosts) {
        const row = document.createElement('label'); row.className = 'status-filter-item';
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = this._hostFilter.size === 0 || this._hostFilter.has(hid);
        const lbl = document.createElement('span'); lbl.textContent = label; if (hid === 'local') { const s = document.createElement('small'); s.className = 'status-filter-says'; s.textContent = hubSays(); lbl.appendChild(s); }
        cb.onchange = () => {
          const next = this._hostFilter.size === 0 ? new Set(all) : new Set(this._hostFilter);
          if (cb.checked) next.add(hid); else next.delete(hid);
          this._hostFilter = next.size === all.length ? new Set() : next;
          this._saveListFilters();
          this._activeView = null;
          this._render();
        };
        row.append(cb, lbl);
        menu.appendChild(row);
      }
    }
  }

  _updateFilterBtn(btn) {
    // Default state: 4 non-archived filters on, archived off
    const isDefault = this._statusFilter.size === 4 && !this._statusFilter.has('archived');
    btn.style.color = isDefault ? '' : 'var(--accent-hover)';
    btn.title = isDefault ? tr('Filter by status') : tr('Showing: {list}', { list: [...this._statusFilter].join(', ') });
  }

  _updateBackendFilterBtn(btn) {
    const isDefault = this._backendFilter.size === 0;
    btn.style.color = isDefault ? '' : 'var(--accent-hover)';
    btn.title = isDefault ? tr('Filter by agent backend') : tr('Agents: {list}', { list: [...this._backendFilter].join(', ') });
    // lane ui-controls-and-bugs (the walk's sidebar-sessions-18: the filter read as two agent logos): a FUNNEL — what the button
    // does — with a count while it filters (how many agents it keeps)
    btn.innerHTML = UI_ICONS.filter;   // the library's own static SVG
    if (!isDefault) { const n = document.createElement('span'); n.className = 'backend-filter-count'; n.textContent = String(this._backendFilter.size); btn.appendChild(n); }
  }

  _renderQuickTabs() {
    const enabled = this.app.settings?.get('sidebar.enableStatusQuickTabs') ?? false;
    const container = document.getElementById('status-quick-tabs');
    if (!container) return;
    container.innerHTML = '';
    const filters = [...this._statusFilter];
    // Only show tabs if enabled and more than 1 filter is selected
    if (!enabled || filters.length <= 1) return;

    const labelMap = { live: tr('LIVE'), tmux: tr('TMUX'), external: tr('EXT'), stopped: tr('STOP'), archived: tr('ARCH') };
    const colorMap = { live: 'var(--green)', tmux: 'var(--blue)', external: 'var(--yellow)', stopped: 'var(--text-dim)', archived: 'var(--text-dim)' };

    // ALL button
    const allBtn = document.createElement('button'); allBtn.className = 'status-quick-tab';
    if (this._activeView === null) allBtn.classList.add('active');
    allBtn.textContent = tr('ALL');
    allBtn.onclick = () => { this._activeView = null; this._renderQuickTabs(); this._render(); };
    container.appendChild(allBtn);

    for (const f of filters) {
      const btn = document.createElement('button'); btn.className = 'status-quick-tab';
      if (this._activeView === f) btn.classList.add('active');
      btn.textContent = labelMap[f] || f.toUpperCase();
      btn.style.setProperty('--tab-color', colorMap[f] || 'var(--text-dim)');
      btn.onclick = () => { this._activeView = f; this._renderQuickTabs(); this._render(); };
      container.appendChild(btn);
    }
  }

  // The census spans the local list AND every loaded remote host (verifier r1,
  // 2026-09-24): the remote zones filter by kind too, so a sub-agent that
  // lives only on an ssh/paired box needs the ↳ tab to be reachable at all.
  _getAvailableAgentKinds() {
    const lists = [this._allSessions || []];
    for (const st of this._wbRemoteHosts?.values() || []) if (st?.sessions) lists.push(st.sessions);
    return agentKindsIn(lists);
  }

  // ALL, for this page — the kind tabs' ALL button and every "hidden by the
  // agent-kind filter" row share it.
  _showAllAgentKinds() {
    this._agentKindFilter = '';
    try { sessionStorage.setItem(AGENT_KIND_FILTER_KEY, 'all'); } catch { } // this page only (the default is primary-only)
    this._renderAgentKindQuickTabs();
    this._render();
  }

  // A remote zone / search whose matches the kind filter removed says so,
  // with the way to show them (verifier r1: "No sessions found on Box" for a
  // host holding only sub-agents read as an empty machine).
  _kindHiddenRow(n, host) {
    const row = document.createElement('div');
    row.className = 'wb-empty sidebar-kind-hint wb-kind-hidden-row';
    const label = document.createElement('span');
    label.textContent = tr('{n} more on {host} hidden by the agent-kind filter.', { n, host }) + ' ';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'sidebar-kind-hint-btn';
    btn.textContent = tr('Show all agent types');
    btn.onclick = (e) => { e.stopPropagation(); this._showAllAgentKinds(); };
    row.append(label, btn);
    this.listEl.appendChild(row);
    return row;
  }

  /** «因限额/过载停止 (N)» (lane auto-resume-bulk): the filter row's pill for the sessions a usage wall or an overloaded
   *  model stopped (the live `stoppedBy` fact) — drawn only while there are some (or while it is on), so it never sits
   *  there greyed; a press shows only them, a second press shows everything again. */
  _renderStoppedQuickTab() {
    const box = document.getElementById('stopped-quick-tabs');
    if (!box) return;
    const n = this._stoppedUnderFilters().length;   // N = exactly what a press shows (every other filter of the list applied)
    // a stated reset that passes REDRAWS the cards («resets 14:00» becomes «the limit has reset») — one timer, the earliest
    if (this._stopTimer) { clearTimeout(this._stopTimer); this._stopTimer = null; }
    const nextReset = Math.min(...(this._allSessions || []).filter((s) => isStoppedBy(s) && Number(s.stoppedBy.resetsAt) > Date.now()).map((s) => Number(s.stoppedBy.resetsAt)));
    if (Number.isFinite(nextReset)) this._stopTimer = setTimeout(() => { this._stopTimer = null; this._renderStoppedQuickTab(); this._render(); }, Math.min(2 ** 31 - 1, nextReset - Date.now() + 500));   // re-arms the NEXT reset at once
    // rebuilt only when what it shows moved (every render asks — its focus and hover are kept otherwise)
    const key = `${n}|${this._stoppedOnly ? 1 : 0}|${stoppedFilterWords(n, tr)}`;
    if (key === this._stoppedPillKey) return;
    this._stoppedPillKey = key;
    box.innerHTML = '';
    if (!n && !this._stoppedOnly) return;
    const btn = document.createElement('button');
    btn.className = 'status-quick-tab stopped-quick-tab' + (this._stoppedOnly ? ' active' : '');
    btn.style.setProperty('--tab-color', 'var(--yellow)');
    btn.textContent = stoppedFilterWords(n, tr);
    btn.title = this._stoppedOnly ? tr('Showing only the sessions a usage limit or an overloaded model stopped — click to show all')
      : tr('Show only the sessions a usage limit or an overloaded model stopped');
    btn.onclick = () => { this._stoppedOnly = !this._stoppedOnly; this._renderStoppedQuickTab(); this._render(); };
    box.appendChild(btn);
  }

  /** The stopped sessions a press of the pill shows: the list's ONE predicate with the pill on (B-b842 — it was a third hand copy
   *  of the chain); on the Tasks board, which the pill never narrows, the stopped rows the board shows. */
  _stoppedUnderFilters() {
    const ctx = { ...this._listFilterCtx((document.getElementById('session-filter')?.value || '').toLowerCase()), stoppedOnly: true };
    return (this._allSessions || []).filter((s) => isStoppedBy(s) && locateVerdict(this._listRowFacts(s, ctx)).show);
  }

  _renderAgentKindQuickTabs() {
    const container = document.getElementById('agent-kind-quick-tabs');
    if (!container) return;
    container.innerHTML = '';
    const kinds = this._getAvailableAgentKinds();
    if (kinds.length <= 1 && !kinds.includes('subagent') && !kinds.includes('review')) return;

    const allBtn = document.createElement('button'); allBtn.className = 'status-quick-tab';
    if (!this._agentKindFilter) allBtn.classList.add('active');
    allBtn.textContent = tr('ALL');
    allBtn.title = tr('Show all agent types');
    allBtn.onclick = () => this._showAllAgentKinds();
    container.appendChild(allBtn);

    for (const kind of kinds.sort()) {
      const meta = getAgentKindMeta(kind);
      const btn = document.createElement('button'); btn.className = 'status-quick-tab';
      if (this._agentKindFilter === kind) btn.classList.add('active');
      btn.title = meta.label;
      btn.appendChild(createAgentKindIcon(kind, { className: 'agent-kind-quick-tab-icon', title: meta.label }));
      btn.style.setProperty('--tab-color', meta.color);
      btn.onclick = () => {
        this._agentKindFilter = kind;
        try { sessionStorage.setItem(AGENT_KIND_FILTER_KEY, kind); } catch { }
        this._renderAgentKindQuickTabs();
        this._render();
      };
      container.appendChild(btn);
    }
  }

  _toggleCollapse(el, key) {
    el.classList.toggle('collapsed');
    if (el.classList.contains('collapsed')) {
      this._collapsedFolders.add(key);
      this._expandedFolders.delete(key);
    } else {
      this._collapsedFolders.delete(key);
      // Remember explicit expansion so huge folders don't re-auto-collapse
      this._expandedFolders.add(key);
    }
    this._keepFolds();
  }
  /** …both sets, as this browser remembers them (a team's fold too: sidebar-team.js) */
  _keepFolds() {
    localStorage.setItem('collapsedFolders', JSON.stringify([...this._collapsedFolders]));
    localStorage.setItem('expandedFolders', JSON.stringify([...this._expandedFolders]));
  }

  /** THE RENAME'S U1 (主开发 r11346): this page's OWN fold sets (localStorage, never the server's) held a remote folder by its LABEL
   *  («<name>: <path>»); the folder sets key it by the machine's id now. Turned IN MEMORY whenever the machines list is read: the one
   *  machine of that name ⇒ `<id>::<path>`; a key that names none stays as it was (a fold state, never data). No storage write of its
   *  own (the page's storage writes are master's — test-user-state-echo's census): the turned sets land at the page's next fold press
   *  (_toggleCollapse / _openFolderOf write them whole), and until then the old keys are turned again at each read of the list. */
  _moveFoldKeys(hosts) {
    if (!Array.isArray(hosts)) return;
    if (turnFoldKeys(this._collapsedFolders, hosts) + turnFoldKeys(this._expandedFolders, hosts)) this._render();   // the pure turn (src/user-state-ops.js, F6)
  }

  _applySidebarLayoutWidth(width = this.el.offsetWidth) {
    const right = this.app.settings?.get('sidebar.position') === 'right';
    // collapsed-with-rail keeps a 44px strip on screen (sidebar.railPersistent)
    const w = this.isOpen ? `${width}px` : (this.el.classList.contains('rail-collapsed') ? (this.el.classList.contains('rail-labelled') ? '68px' : '44px') : '0');   // 68px: the rail with its words (lane door-day-one-landing)
    const mw = document.getElementById('main-wrapper');
    mw.style.marginLeft = right ? '0' : w;
    mw.style.marginRight = right ? w : '0';
    // Published for fixed-position chrome that must respect the sidebar too —
    // the auto-hide taskbar + its hotzone are out of the flex flow and would
    // otherwise span the full viewport underneath the sidebar.
    const root = document.documentElement.style;
    root.setProperty('--sidebar-inset-left', right ? '0px' : w);
    root.setProperty('--sidebar-inset-right', right ? w : '0px');
  }

  _setSidebarResizing(active) {
    document.getElementById('main-wrapper').classList.toggle('sidebar-resizing', !!active);
  }

  _ensureSidebarResizePreview() {
    if (this._resizePreviewEl) return this._resizePreviewEl;
    const el = document.createElement('div');
    el.className = 'sidebar-resize-preview';
    document.body.appendChild(el);
    this._resizePreviewEl = el;
    return el;
  }

  _showSidebarResizePreview(width) {
    const el = this._ensureSidebarResizePreview();
    const right = this.app.settings?.get('sidebar.position') === 'right';
    const x = right ? window.innerWidth - Math.max(0, width) : Math.max(0, width) - 1;
    el.style.transform = `translate3d(${x}px, 0, 0)`;
    el.classList.add('visible');
  }

  _hideSidebarResizePreview() {
    if (!this._resizePreviewEl) return;
    this._resizePreviewEl.classList.remove('visible');
  }

  _fitVisibleSessions() {
    for (const [, session] of this.app.sessions) {
      if (!session.fit || !session.winInfo) continue;
      if (session.winInfo.isMinimized || session.winInfo._hiddenByDesktop) continue;
      session.fit();
    }
  }

  /** A VIEWPORT CLASS SWITCH (lane duo-build-1; src/lib/viewport-switch.js): the sidebar becomes what a fresh load at the
   *  new class builds — the phone's closed overlay with its two-level list and three tabs (B-f5ec: the desktop rail
   *  stayed drawn over the phone layout after a fold), or the desktop's rail (sidebar.activityRail) beside a closed
   *  sidebar. The person's width, sort, filters and Task Group view stay theirs. */
  setPhoneMode(phone) {
    if (this._mobileMode === !!phone) return;
    this._mobileMode = !!phone;
    this._mobileDrilldown = null;
    if (this.isOpen) this.toggle(false);
    if (phone) this._removeRail?.(); else this._railInit?.();
    this._applySidebarLayoutWidth();
    this._render();
  }

  /** THE REGULAR CLASS (lane duo-build-1 slice 2, SPEC-v3 §2.3 / §4): the list is a static COLUMN beside the conversation,
   *  never an overlay — so the phone's «close the drawer» calls (a window's focus, a dialog) leave it; its head becomes
   *  «Sessions» · filter · + · ⋯ (the + of the list, Mail's Compose; Sort and Manage move into the ⋯). Entered and left
   *  by the class switch (src/lib/viewport-switch.js). */
  setRegularMode(on) {
    on = !!on;
    if (this._regularMode === on) return;
    if (on && this.isOpen) { this.isOpen = false; this.el.classList.remove('open'); document.getElementById('main-wrapper')?.classList.remove('sidebar-open'); }
    this._regularMode = on;
    this.restoreListHidden();
    const head = this.el.querySelector('.sidebar-header'), closeBtn = document.getElementById('sidebar-close');
    if (!head) return;
    if (!this._regularNew) {
      const b = document.createElement('button');
      b.id = 'sidebar-new'; b.type = 'button'; b.className = 'icon-btn'; b.textContent = '+';
      b.title = tr('New session'); b.setAttribute('aria-label', b.title);
      b.onclick = () => this.app.showNewSessionDialog();
      // a long press (touch: the synthesized contextmenu) = the phone's «+» sheet: Agent session / Terminal / Files / …
      b.addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopPropagation(); this.app._mobileNav?._showCreateSheet?.(); });
      head.insertBefore(b, closeBtn);
      this._regularNew = b;
    }
    for (const id of ['backend-filter', 'session-list-menu']) {
      const el = document.getElementById(id);
      if (!el) continue;
      if (on) { if (!el._listHome) el._listHome = { parent: el.parentNode, next: el.nextSibling }; head.insertBefore(el, id === 'backend-filter' ? this._regularNew : closeBtn); }
      else if (el._listHome) { const h = el._listHome; if (h.next && h.next.parentNode === h.parent) h.parent.insertBefore(el, h.next); else h.parent.appendChild(el); }
    }
  }

  /** The regular class's list column: shown, or hidden by the person (the ☰, a swipe from it). Portrait: a view state of
   *  this page and this orientation only, never kept (SPEC-v3 §4). Landscape (the owner 2026-10-25, 与原文不同 — SPEC-v3
   *  kept it static there; userW wants the conversation to take the width): this TAB's choice, kept for a reload and a
   *  rotation back (sessionStorage, like the phone's window on show) — shown until the person hides it. */
  setListHidden(hidden) {
    this._listHidden = !!hidden && !!this._regularMode;
    if (this._regularMode && landscapeNow()) { try { sessionStorage.setItem(LIST_HIDDEN_KEY, this._listHidden ? '1' : '0'); } catch { } }
    document.documentElement.classList.toggle('vs-list-hidden', this._listHidden);
    this.app?._mobileNav?.bar?.update?.();
  }
  toggleList() { this.setListHidden(!this._listHidden); }
  /** The list column as this orientation starts it (the class entered, a rotation): landscape = this tab's last choice,
   *  portrait = shown. */
  restoreListHidden() {
    let hidden = false;
    if (this._regularMode && landscapeNow()) { try { hidden = sessionStorage.getItem(LIST_HIDDEN_KEY) === '1'; } catch { } }
    this.setListHidden(hidden);
  }

  toggle(force) {
    // the regular class's COLUMN: only an explicit «show» shows it (a hidden list); nothing a phone does to its drawer closes it
    if (this._regularMode) { if (force === true) this.setListHidden(false); return; }
    this.isOpen = force !== undefined ? force : !this.isOpen;
    this.el.classList.toggle('open', this.isOpen);
    const wrapper = document.getElementById('main-wrapper');
    wrapper.classList.toggle('sidebar-open', this.isOpen);
    this._railApplyCollapsed?.(); // rail strip may persist through a collapse
    this._applySidebarLayoutWidth(this.el.offsetWidth);
    if (this.isOpen) this.app?._drawPrograms?.();   // (the accounts, drawn while it was shut: what goes by their words' width is measured as they come on show, not at the next poll. Where none stand on the page it draws nothing)
    setTimeout(() => this._fitVisibleSessions(), 250);
  }

  /** THE WAY BACK from a window that lost its conversation (lane layout-stopped-window r3, the «Session unavailable» tile's
   *  «Open the session list»): the list opened on this page — the sessions tab on ALL, searched by the window's name — where
   *  the person opens the conversation by hand. THE NAME IS THE KEY, NOT THE STATUS (r4): the conversation of a nameless
   *  window may be running (the resume-all's late answers started it in a session no window shows), stopped, tmux or
   *  external — r3 narrowed to Stopped and hid the running row. The person's status filter is theirs and is not touched; a
   *  quick view (LIVE / STOP…) goes back to ALL, and so does the «stopped by a limit or overload» pill (B-b842: it hid every
   *  namesake no wall stopped). Exactly one row shown ⇒ it is marked (`door-found`, kept across the list's
   *  re-renders until the search changes) and scrolled to. → that row's sessionId, else null. */
  showSessionsNamed(query = '') {
    if (this._activeTab !== 'folders') { this._activeTab = 'folders'; this._updateTabs(); }
    this._activeView = null;
    this._stoppedOnly = false;   // a quick narrowing like the quick view (B-b842) — the pill redraws with the list
    this._mobileDrilldown = null; // the phone's list, not one folder's drill-down
    const q = String(query || '');
    const f = document.getElementById('session-filter');
    if (f) f.value = q;
    clearTimeout(this._filterTimer);
    this._doorFound = null;
    this._doorQuery = q.toLowerCase() || null; // its search, while it stands: what the status filter hides of it is said (B-54d9 N5)
    this.toggle(true);
    this._renderQuickTabs();
    this._render();
    const shown = q.trim() ? (this._shownSessions || []) : [];
    if (shown.length !== 1) return null;
    const sid = this._doorFound = shown[0].sessionId;
    const card = [...(this.listEl?.querySelectorAll?.('.session-item-card') || [])].find((c) => c._sessionId === sid);
    if (card) { card.classList.add('door-found'); card.scrollIntoView?.({ block: 'nearest' }); }
    return sid;
  }

  /** THE LIST READ AGAIN NOW (B-4373 slice 1a: a conversation moved to another account — its row names the new one at once, never at the
   *  next 5 s / 30 s tick); the callers that asked for it (session-lifecycle's move door, app.js's `conversation-moved`, chat-view's
   *  incomplete-identity resume) called a method that did not exist: their read waited for the poll. One timer chain: the tick is replaced */
  refresh() { clearTimeout(this._pollTimer); return this._poll(); }

  async _poll() {
    // r11177 K8 / r11205 N2: an OLDER answer never paints over a newer one — held by ORDER, not by a lock: each poll takes its number
    // here and paints only if no LATER-started poll has painted. Nothing waits on a request that never answers (the tick, a refresh, the
    // tab's return each start their own poll; the timer chain stays single: every poll that ends re-arms the one timer)
    const seq = (this._pollSeq = (this._pollSeq || 0) + 1);
    // Hidden tab: skip the fetch + merge entirely (each poll costs a server
    // discovery scan and, with thousands of sessions, a client-side merge +
    // digest). A visibilitychange listener reschedules an immediate catch-up
    // poll — single timer chain, so the two paths can never double-poll.
    if (!this._visListener) {
      this._visListener = () => {
        if (!document.hidden) { clearTimeout(this._pollTimer); this._pollTimer = setTimeout(() => this._poll(), 100); }
      };
      document.addEventListener('visibilitychange', this._visListener);
    }
    if (!document.hidden) {
      // Fetch and render are SEPARATE try/catches: a throw out of the render
      // would skip the reschedule below (poll chain dead for the page's
      // lifetime) and, folded into one catch, would also be miscounted as a
      // server failure and freeze-mark a list that actually arrived fine.
      let sessions = null, pollErr = '', warmthAnswer = null, hubStale = null, rescuesAnswer = null;
      try {
        const res = await fetch('/api/sessions');
        const data = await res.json().catch(() => null);
        // NEVER replace the list with [] on a failure (campaign finding): a
        // transient 500 from the discovery sweep (a project dir deleted
        // mid-readdir, any throw under NFS lag) parses as {error} → the old
        // `data.sessions || []` wiped the ENTIRE discovered list from the
        // sidebar for ≥5s and flip-flopped back on the next good poll
        // (empty↔full flicker under sustained lag). Keep the last good
        // snapshot and MARK it stale instead.
        if (!res.ok || !data || data.error || !Array.isArray(data.sessions)) {
          pollErr = data?.code === 'storage_drive_away' ? driveAwayWords() : data?.error || `${res.status} ${res.statusText || 'session list unavailable'}`;
        } else {
          sessions = data.sessions;
          rescuesAnswer = data.rescues && typeof data.rescues === 'object' ? data.rescues : null;   // 主开发 r10125 (iii): a rescue running or just ended
          // lane cache-warmth-band (q-059 r1b): the prompt-cache warmth rides THIS answer — the facts, the hub's clock and
          // this device's clock at the moment it arrived (the only device-clock reading the bands ever use)
          warmthAnswer = (data.warmth && typeof data.warmth === 'object' && data.serverNow > 0) ? { map: data.warmth, serverNow: data.serverNow, receivedAt: Date.now() } : null;
          // the sweep's -cure (B): the hub SERVES its last list while its rebuilds keep failing — it says so (since when, why)
          hubStale = (data.listStale && typeof data.listStale === 'object' && data.listStale.since > 0) ? { ...data.listStale, at: Date.now() - (Number(data.listStale.ageMs) || 0) } : null;   // its age by the HUB's reading (this device's clock may be off)
        }
      } catch (e) { pollErr = e?.message || 'server unreachable'; }
      const olderAnswer = seq < (this._paintedSeq || 0);   // r11205 N2 / r11214 P3: a later-started poll has painted already — its list OR its failure changes nothing
      try {
        if (olderAnswer) {
          // r11205 N2 / r11214 P3: an older answer arriving after a newer poll painted changes NOTHING — a list paints nothing, a failure counts nothing
        } else if (sessions) {
          this._paintedSeq = seq;
          const wasStale = (this._pollFails || 0) >= SESSION_POLL_STALE_AFTER;
          this._systemSessions = withoutGone(keepRealCwds(sessions, this._systemSessions));
          this._lastPollOkAt = Date.now();
          this._pollFails = 0; this._pollError = '';
          const staleKey = (x) => (x ? `${x.since}|${!!x.paused}|${x.running != null}` : ''), staleMoved = staleKey(this._hubStale) !== staleKey(hubStale);   // r3 (S2): its presence + since, not its count; the -cure's read (S4): + a pause or a running sweep starting / ending
          this._hubStalePolls = hubStale ? (this._hubStalePolls || 0) + 1 : 0;
          this._hubStale = hubStale;
          this._mergeAndRender();
          applyRescues(rescuesAnswer);   // every card of a conversation being rescued says so; an ended one's outcome told once on this page
          const drawsLine = this._activeTab !== 'mounts' && !PANEL_TABS.includes(this._activeTab);   // the Remote tab / a rail panel draws no list line
          if (drawsLine && (staleMoved || (hubStale && this._hubStalePolls % 12 === 0))) this._render(); // the hub's own line drawn / cleared even when the list did not change (its digest skips the render); its age moves every 12 polls
          if (wasStale) this._render(); // drop the staleness row now that data is fresh
        } else {
          this._pollFails = (this._pollFails || 0) + 1;
          this._pollError = pollErr;
          // Announce once at the threshold (a single blip stays invisible),
          // then periodically so the "as of" age keeps ticking.
          if (this._pollFails === SESSION_POLL_STALE_AFTER
            || (this._pollFails > SESSION_POLL_STALE_AFTER && this._pollFails % 12 === 0)) this._render();
        }
      } catch {}
      // THE ONE WARMTH PASS per tick (src/lib/warmth-chrome.js): a failed fetch (undefined) re-derives from the last good
      // answer; a good answer without warmth (null) clears — its own try, so a paint throw never kills the poll chain
      if (!olderAnswer) try { noteWarmthAnswer(this.app, sessions ? warmthAnswer : undefined); } catch {}
    }
    clearTimeout(this._pollTimer);
    this._pollTimer = setTimeout(() => this._poll(), document.hidden ? 30000 : 5000);
  }

  /** The stale line's door (the sweep's -cure): the hub rebuilds the list NOW (past its 4.5 s cache), then the poll redraws. */
  async _retryRebuild() {
    if (this._retrying) return;   // r3 (S1): one press at a time — the line's button says «Retrying…» until it answers
    this._retrying = true; this._render();
    const ac = typeof AbortController === 'function' ? new AbortController() : null;
    const t = ac ? setTimeout(() => ac.abort(), 60000) : null;   // a wedged rebuild never holds the connection past a minute
    try { await fetch('/api/sessions?rebuild=1', ac ? { signal: ac.signal } : undefined); } catch { }
    finally { if (t) clearTimeout(t); this._retrying = false; this._render(); }   // r4: the door says «Retry» again at once, answered or not
    clearTimeout(this._pollTimer);
    this._poll();
  }

  _merge() {
    const system = this._systemSessions || [];
    const webui = this._webuiSessions || [];
    const matchedWebuiIds = new Set();

    // One Map instead of an Array.find per system session — this was
    // O(system × webui) on every 5s poll / active-sessions broadcast
    // (5000-entry lists on this deployment; audit round-3). First-wins on
    // duplicate keys preserves Array.find semantics.
    const webuiByKey = new Map();
    for (const ws of webui) {
      if (ws.early?.fork) continue;   // row B-34bd: a fork that still shows its source's id is a row of its own (below), never laid over its source's: a source that was stopped had none
      const k = (ws.backend || 'claude') + ':' + (ws.backendSessionId || ws.claudeSessionId || ws.id);
      if (!webuiByKey.has(k)) webuiByKey.set(k, ws);
    }
    // row B-8c35: a window whose program went on in a newer conversation holds the one before. The newer one runs: its row says so and names that window (`runsIn`),
    // never as its own (`webuiId` stays one row's alone: a dozen places go through the rows by it)
    const ranIn = new Map();
    for (const ws of webui) if (ws.runs && !ws.early?.fork) ranIn.set((ws.backend || 'claude') + ':' + ws.runs, ws);
    const unified = system.map(s => {
      const wm = webuiByKey.get((s.backend || 'claude') + ':' + (s.backendSessionId || s.sessionId));
      const on = wm ? null : ranIn.get((s.backend || 'claude') + ':' + (s.backendSessionId || s.sessionId)) || null;
      if (wm) matchedWebuiIds.add(wm.id);
      // Only upgrade to 'live' for dtach-managed sessions (not tmux/external — those keep their status)
      const status = ((wm || on) && s.status !== 'tmux' && s.status !== 'external') ? 'live' : s.status;
      return namedRow({
        ...s,
        sessionKey: s.sessionKey || wm?.sessionKey || getSessionKey(s),
        status,
        sourceKind: s.sourceKind || wm?.sourceKind || null,
        agentKind: s.agentKind || wm?.agentKind || 'primary',
        agentRole: s.agentRole || wm?.agentRole || '',
        agentNickname: s.agentNickname || wm?.agentNickname || '',
        parentThreadId: s.parentThreadId || wm?.parentThreadId || null,
        host: wm?.host || null,
        hostName: wm?.hostName || null,
        webuiId: wm?.id || null,
        webuiName: wm?.name || null,
        webuiMode: wm ? (wm.mode || 'terminal') : null,
        ...(on ? { runsIn: on.id } : {}),
        // Every remaining live fact, by the server's own name (see
        // LIVE_SESSION_FACTS): billing identity, the agent's TodoWrite pill,
        // the transport chip, the response style and the worktree badge/path.
        ...liveSessionFacts(wm),
        // B-4373 slice 1a (lane bl-accounts): a STOPPED row of an ACCOUNT-BOUND harness keeps the account its list row names (the holder
        // record over the old index — routes/sessions holderOver). The live facts above blank it for a row with no live session, so the
        // page's Resume (stopped-why keptAccountOf) stated no account — or a stale saved pick — and the switcher ticked the saved pick
        ...(!wm && accountBound(s.backend) && typeof s.accountId === 'string' && s.accountId ? { accountId: s.accountId } : {}),
        // the CLI's title: the live fact (the newest) else the transcript's (discovery) — an absent live row must not blank it
        cliTitle: rowTitle(s, wm),
      });   // (its `name` is that title, for whoever asks no ladder: src/session-name.js namedRow)
    });

    for (const ws of webui) {
      if (isSignInRow(ws)) continue;   // lane door-day-one-landing: the terminal a sign-in opened — a window, never a session row
      if (!matchedWebuiIds.has(ws.id)) {
        const backend = ws.backend || 'claude';
        const backendSessionId = ws.backendSessionId || ws.claudeSessionId || ws.id;
        // a waiting fork is not in the list the hub made: its folder's real path is on its source's row, where the two share the folder
        const src = ws.early?.fork && !ws.host ? system.find((s) => (s.backend || 'claude') === backend && (s.backendSessionId || s.sessionId) === backendSessionId && s.cwd === ws.cwd) : null;
        // …and it stands right AFTER its source's row: whoever looks a conversation up by its id (a dozen places of the page) meets the source, never its fork
        const beside = ws.early?.fork ? unified.findIndex((x) => (x.backend || 'claude') === backend && (x.backendSessionId || x.sessionId) === backendSessionId) : -1;
        unified.splice(beside + 1, 0, {
          ...(src?.realCwd ? { realCwd: src.realCwd } : {}),
          backend,
          backendSessionId,
          sessionKey: ws.sessionKey || `${backend}:${backendSessionId}`,
          claudeSessionId: ws.claudeSessionId || null,
          sessionId: backendSessionId,
          // remote sessions group under a host-prefixed folder in the list.
          // ⚠ this composed "host: /path" string is the DISPLAY label
          // (a LABEL only since the rename's U1: archivedFolders, the fold sets and the groups key on folderKeyOf — the
          // machine's id + the bare folder, src/user-state-ops.js; the name in it is read from the record by id) and
          // MUST NOT reach any spawn: session-lifecycle strips it via
          // stripCwdHostLabel at createSession/attachSession/viewSession, and
          // ws-handler strips server-side (already-persisted openSpecs).
          cwd: ws.hostName ? `${ws.hostName}: ${ws.cwd}` : ws.cwd,
          host: ws.host || null,
          hostName: ws.hostName || null,
          startedAt: ws.createdAt,
          status: 'live',
          sourceKind: ws.sourceKind || null,
          agentKind: ws.agentKind || 'primary',
          agentRole: ws.agentRole || '',
          agentNickname: ws.agentNickname || '',
          parentThreadId: ws.parentThreadId || null,
          webuiId: ws.id,
          webuiName: ws.name,
          name: ws.name || '',
          webuiMode: ws.mode || 'terminal',
          ...liveSessionFacts(ws), // the SAME list as the matched branch above
        });
      }
    }

    this._allSessions = unified;
  }

  /** row B-5418: `fn()` behind each new list of conversations, one that a poll brought too → the end of it. No message of the hub says that a stopped conversation is on the list: a page that draws one waits for this */
  hearList(fn) { (this._listHears ||= new Set()).add(fn); return () => this._listHears.delete(fn); }
  _mergeAndRender() {
    this._merge();
    this.app?.layoutManager?.paintOfferDoors?.({ judge: true }); // the resume-all door's count follows the list; its merges alone judge a door off the page (B-6352)
    this._opensThere = opensBehind(this._allSessions);   // row B-9a0f
    this._standRows = standRowsOf(this._allSessions);   // row B-0848: the few live rows another card's line asks about
    for (const v of this.app?.sessions?.values?.() || []) { try { v?._refreshResumeNote?.(); } catch { } }   // B-882d (主开发 r7701 (3)): an ended window's bar says its row's sentence once the row arrives
    for (const fn of this._listHears || []) { try { fn(); } catch { } }
    try { this.app?.paintStandings?.(); } catch { }   // row B-0848: the bar of a terminal whose program went on
    // Task ⚠ badges depend on the session list (folder auto-include + blocked
    // key resolution) — re-evaluate; signature-guarded, so usually a no-op
    this.refreshTaskAttention?.();
    // lane sidebar-echo-order r2: the key migration runs on the first SERVER state, never on the stale display copy (it moved
    // an item the person never touched before the first GET landed)
    if (this._userStateFetched && this._migrateUserStateKeys(this._allSessions)) {
      // Never push migration results before the initial server fetch has been
      // applied — doing so POSTs the stale localStorage cache as full state,
      // wiping changes made from other devices (server is last-write-wins).
      // Migration re-runs after the fetch, so deferring loses nothing.
      if (this._userStateFetched) this._pushUserState();
    }
    // NOTE: startedAt is deliberately NOT in the digest. For active sessions it
    // is the JSONL/rollout mtime, which bumps on every write — including it made
    // the list fully re-render on every 5s poll while a session was producing
    // output, yanking scroll/expanded-card state out from under the user. The
    // digest now only changes when the visible content does (which sessions,
    // their status/name/identity). Recency re-sorting is picked up on the next
    // real change, or by the next status word of anybody (sidebar-status.js
    // _rowsNow), instead of churning continuously.
    // The digest is also ORDER-INSENSITIVE (.sort()): discovery orders by
    // transcript mtime, so with several busy sessions the ARRAY ORDER reshuffles
    // on nearly every poll with zero content change — measured live: 5058
    // entries, 0 changed, order-only diff, full re-render every ~5-10s
    // (flickering the Remote tab and expanded cards; two user reports).
    // Identity sync runs on EVERY merge, NOT behind the digest gate: it feeds
    // window title-bar badges/titleMeta/openSpec identity, all internally
    // no-op-guarded (setTitleMeta only since lane badge-stale, 2026-09-30: it re-drew every tab strip — every tab's
    // billing chip — on every merge). It re-judges the rows `_merge()` built from the LAST `active-sessions` frame:
    // `auth` has no other source (the poll carries none), so a server writer of a payload fact that does not
    // broadcast leaves every window on the old value however often this runs (the 30-minute stale title chip — the
    // per-session pool link, accounts.js _notifyLinks). Behind the gate, a freshly loaded page whose windows
    // restore AFTER the first merge never got billing badges — the 2.72.0
    // order-insensitive digest made changes so rare it never re-fired
    // (real report: 订阅徽章消失 on reload).
    this.app.syncSessionIdentity?.(this._allSessions);
    // …and the regular class's trailing bar: a conversation's menu holds its rows once its session is in this list, and ⋯
    // stands only while the window's menu holds a row (主开发 2026-11-18 23:09Z) — re-judged when a merge moved the window on
    // show's own session facts (+ the state word); a merge that moved nothing costs a key
    this.app?._mobileNav?.bar?.onList?.();
    // …and the render-gating LIVE facts (round-4 verifier): a fact that reaches
    // `_merge()` but not this digest cannot repaint the card that draws it.
    // The suffix is DERIVED from LIVE_SESSION_FACTS so the drift guard covers
    // the render gate too — a new payload key must choose gate-or-carry there.
    // r11158 hunt: `moving` (a stopped row whose move is not finished — the card's «Move not finished» line) gates the render too
    const digest = JSON.stringify(this._allSessions.map(s => `${this._getSessionStateKey(s)}:${s.status}:${s.name || ''}:${s.webuiName || ''}:${s.webuiId || ''}:${s.runsIn || ''}:${s.agentKind || 'primary'}:${s.agentRole || ''}:${s.agentNickname || ''}:${s.moving === true ? 'moving' : ''}:${s.realCwd || ''}:${s.ownCopy === true ? 'copy' : ''}:${s.pidStart || ''}${liveFactsDigestPart(s)}`).sort());   // `realCwd`: a row's real path may come a list later (主开发 r18901), and a Task Group is drawn by it
    if (digest === this._sessionDigest) { this._saysMoved?.(); return; }   // row B-1c52: a terminal's word alone moved
    this._sessionDigest = digest;
    this._updateBackendFilterBtn(document.getElementById('backend-filter'));
    this._renderAgentKindQuickTabs();
    this._renderStoppedQuickTab();
    this._render();   // it keeps the list's place, as at every render (keepPlaces): browsing further down is not interrupted by a jump
  }

  // EVERY render preserves the list scroll (2.106.1, real report: "sidebar 不断
  // 被刷新, scroll 位置被破坏"): broadcast-triggered re-renders (tasks-updated /
  // session-status-updated / user-state-updated — agents' vibespace-task and
  // vibespace-status calls fire these constantly) reset the scroll to top;
  // only the 5s-poll digest path used to preserve it. A view change (tab /
  // board sub-view / mobile drill-down) resets deliberately — different content.
  /** "Stopped OpenCode conversations are hidden — turn the service on."
   *  ONE row per harness that declares a control plugin (BACKEND_META
   *  .servicePlugin), gated on the state the server broadcasts. Chrome gates
   *  on the DECLARATION, never on a backend id. */
  _renderServiceHintRows(sessions) {
    for (const meta of Object.values(BACKEND_META)) {
      const svc = meta.servicePlugin ? meta.service : null;
      if (!svc || svc.unread || !svc.installed || svc.enabled || svc.running) continue;   // B-f276 family unit 1: a held plugins.json is no «off»
      const met = svc.prompted || (sessions || []).some((x) => (x.backend || 'claude') === meta.id);
      if (!met) continue;                      // never nag someone who has not used this harness here
      const row = document.createElement('div');
      row.className = 'empty-hint sidebar-service-hint';
      const label = document.createElement('span');
      label.textContent = tr('Stopped {name} conversations are hidden — its background service is off.', { name: meta.label || meta.id }) + ' ';
      row.append(label);
      // Ops forced it off (VIBESPACE_OPENCODE_SERVE=0): this row still EXPLAINS
      // the incomplete list — silently short lists read as a bug — but carries
      // no button, because nothing the user can click here would work. (It is
      // also the only in-product word about it now that a deliberately-off
      // service no longer counts as a broken store, i.e. no error toast.)
      if (svc.envForced !== false) {
        const enable = document.createElement('button');
        enable.className = 'mounts-btn sidebar-service-enable';
        enable.textContent = tr('Enable…');
        enable.onclick = () => { this.app.enableHarnessService?.(meta.id); };
        row.append(enable);
      }
      this.listEl.appendChild(row);
    }
  }

  /** What the list shows, as one word: a render keeps the list's place only where the last draw showed the same */
  _viewKey() { return `${this._activeTab}:${this._boardView || ''}:${JSON.stringify(this._mobileDrilldown || null)}`; }

  _render() {
    this._runDrawn?.(); this._statusOwed = null; this._attnDrawn = this._attnOn?.();   // the words that wait for the next picture (sidebar-status.js) are in what is drawn now, and so is what the groups' attention stands on
    this._orders = []; this._flatRows = null; this._rowsDrawn = this._rowsAs = this._allSessions;   // …whose order and whose place on it go by status, and the rows it is drawn from: said anew by each draw, a panel's too (the list that stood there is gone)
    this._saysOn = null;   // row B-1c52: behind a whole draw the terminals that a state filter lets in are judged anew (_saysMoved)
    try { this._renderStoppedQuickTab(); } catch { }   // the pill's N follows every filter as it changes (typing, backend, host) — U1 cure 2
    // The ACTUAL scrolling element moved over time (.sidebar-section
    // classically; #all-sessions-list itself in the current layout — measured
    // 391/7106 vs the section's 443/443). Anchoring the preserve on one
    // element ROTS SILENTLY when CSS evolves (the 2.228.3 recurrence: every
    // scrollTop read returned 0, so "preserved" scroll was a no-op and any
    // re-render — e.g. clicking a card's expand arrow — landed at the top).
    // Preserve BOTH candidates; restoring a non-scroller is a harmless no-op.
    const hosts = [this.listEl, this.listEl?.closest('.sidebar-section')].filter(Boolean);
    const keeps = this._lastRenderView === this._viewKey() ? hosts.map((el) => el.scrollTop) : hosts.map(() => 0);
    // Remember every lazy folder's CURRENT height so the rebuild can reserve
    // it (see _observeFolder) — without this the post-rebuild scrollHeight
    // collapses and the scrollTop restore below clamps to the top.
    const heights = new Map();
    this.listEl?.querySelectorAll('.folder-sessions').forEach((d) => {
      if (d._lazyKey && d.offsetHeight) heights.set(d._lazyKey, d.offsetHeight);
    });
    this._lazyHeights = heights;
    // a rail panel and the Remote tab's are built once and stand through a render: a list that was not drawn has no place to keep (row B-0add)
    const panel = PANEL_TABS.includes(this._activeTab) || this._activeTab === 'mounts' ? this.listEl?.firstElementChild : null;
    this._renderInner();
    this._lastRenderView = this._viewKey();   // asked behind the draw: a phone's drill-down whose group is gone ends inside it
    if (!panel || this.listEl.firstElementChild !== panel) keepPlaces(hosts, keeps);
  }

  /** the main conversations alone, as the list always stands */
  _mainKinds() { this._agentKindFilter = 'primary'; try { sessionStorage.setItem(AGENT_KIND_FILTER_KEY, 'primary'); } catch { } this._renderAgentKindQuickTabs(); }

  // Agent-kind disclosure (2026-09-24, the sub-agent flood): a list that is
  // NOT primary-only says so in words, with the one-click way back — the ALL /
  // ↳ tabs are 12 px icons, and a flood with no visible cause read as a bug.
  _appendKindHint() {
    if (this._agentKindFilter === 'primary' || !this._getAvailableAgentKinds().some((k) => k !== 'primary')) return;
    const row = document.createElement('div');
    row.className = 'empty-hint sidebar-kind-hint';
    const label = document.createElement('span');
    label.textContent = (this._agentKindFilter
      ? tr('Showing only {kind} threads.', { kind: tr(getAgentKindMeta(this._agentKindFilter).label) })
      : tr('Sub-agent and review threads are listed too.')) + ' ';
    const back = document.createElement('button');
    back.type = 'button';
    back.className = 'sidebar-kind-hint-btn';
    back.textContent = tr('Main conversations only');
    back.onclick = () => { this._mainKinds(); this._render(); };
    row.append(label, back);
    this.listEl.appendChild(row);
  }

  /** THE FROZEN LIST SAYS SO — both lines: the poll failing (the server not answering) and the hub's own (its rebuilds
   *  failed twice in a row: the sweep's -cure (B)). Drawn again by EVERY render that wipes the list (sidebar-workbench,
   *  sidebar-column — the Sessions tab on a desktop and on a phone; r3: the line the cure added was wiped there in the same
   *  render), as _appendStatusHint is. */
  _appendStaleHint() {
    if (!this.listEl) return;
    // Frozen-list disclosure: _poll KEEPS the last good snapshot when the
    // discovery sweep fails, so without this row the sidebar would render an
    // out-of-date list that looks exactly like a live one (静默失败零容忍).
    if ((this._pollFails || 0) >= SESSION_POLL_STALE_AFTER) {
      const row = document.createElement('div');
      row.className = 'empty-hint sidebar-poll-stale';
      const label = document.createElement('span');
      label.textContent = tr('Session list may be out of date — the server is not responding.') + ' ';
      row.append(label, hostStateChip('error', {
        text: this._lastPollOkAt ? tr('as of {ago}', { ago: agoText(this._lastPollOkAt) }) : tr('unreachable'),
        title: this._pollError || '',
      }));
      this.listEl.appendChild(row);
    } else if (this._hubStale) {
      // the sweep's -cure (B): the server answers, but with the LAST list it could build — its rebuilds failed twice in a row
      // (a worker that died, wedged or throws): new conversations would never appear, ended ones stay live. One line, its
      // age, why (the chip's title), and its door: Retry asks the hub to rebuild now
      const row = document.createElement('div');
      row.className = 'empty-hint sidebar-poll-stale sidebar-hub-stale';
      const label = document.createElement('span');
      const stillRunning = this._hubStale.running != null && !this._hubStale.fails;   // the -cure's read (S2): a long sweep that has not failed is not «could not»
      label.textContent = (stillRunning ? tr('The session list is still being rebuilt — new conversations may not appear yet.') : tr('Session list is out of date — the hub could not rebuild it.')) + ' ';
      const retry = document.createElement('button');
      retry.type = 'button'; retry.className = 'status-quick-tab'; retry.textContent = this._retrying ? tr('Retrying…') : tr('Retry');
      // one press at a time (r3, S1: a press holds one of the browser's few connections to the hub) — the door stays LIVE and says
      // so («Retrying…»); a press while one runs is answered by the one running (_retryRebuild returns)
      retry.onclick = () => this._retryRebuild();
      // a paused discovery (a storage mount not answering) holds every rebuild — the chip's title names it and no door is offered
      // that cannot act (the chain's -cure); the line stays
      row.append(label, hostStateChip(stillRunning ? 'pending' : 'error', { text: tr('as of {ago}', { ago: agoText(this._hubStale.at) }), title: String(this._hubStale.why || '') }));   // the -cure's read: a healthy long sweep is not drawn as an error
      if (!this._hubStale.paused && this._hubStale.running == null) row.append(' ', retry);   // no door that cannot act: a pause holds a rebuild, a running sweep would only be joined
      this.listEl.appendChild(row);
    }
  }

  /** THE DOOR'S SEARCH SAYS WHAT THE FILTER HIDES (B-54d9 N5 — the layout-stopped-window r4 review: a status filter the person
   *  narrowed hid a conversation of the tile's name without a word): while the «Open the session list» search stands, the matches
   *  the person's status filter leaves out are counted in one line, and the ARCHIVED ones in their own (the default filter hides
   *  Archived — the person narrowed nothing: never blamed on their filter, the cure of the batch-4 verdict) — not a quick view's
   *  (LIVE / STOP), not the Tasks tab's. The filter stays theirs. Drawn again by each render that wipes the list. The archived
   *  line carries its DOOR (B-54d9 cure 3): «Show archived», the very act Locate's toast hands (`_locateDoor('archived')`). */
  _appendStatusHint() {
    if (!this.listEl) return;
    const say = (text, door = null) => { const row = document.createElement('div'); row.className = 'empty-hint sidebar-status-hint';
      const label = document.createElement('span'); label.textContent = text + (door ? ' ' : ''); row.append(label);
      if (door) { const b = document.createElement('button'); b.type = 'button'; b.className = 'sidebar-kind-hint-btn'; b.textContent = door.label; b.onclick = () => this._locateDoor(door.why); row.append(b); }
      this.listEl.appendChild(row);
    };
    const n = this._statusHid || 0, a = this._archivedHid || 0;
    if (n) say(n === 1 ? tr('1 more match is hidden by your status filter.') : tr('{n} more matches are hidden by your status filter.', { n }));
    if (a) say(a === 1 ? tr('1 more match is archived.') : tr('{n} more matches are archived.', { n: a }), { label: tr('Show archived'), why: 'archived' }); // the default filter hides Archived: its own words (B-54d9 cure) and its door (cure 3)
  }

  _renderInner() {
    const f = (document.getElementById('session-filter')?.value || '').toLowerCase();
    // THE LIST'S FILTERS ARE ONE PREDICATE (B-b842): the search box → the agent / location / kind filters → «stopped by a limit or
    // overload» (lane auto-resume-bulk; never the Tasks board) → archived → the status filter → the quick view, every row judged by
    // the verdict Locate says (`_filterSessions` — src/locate-verdict.js), and the counts the hints read from the same verdicts
    // (B-54d9 N5). The Tasks tab organizes Task-Group membership — a group's sessions are often stopped, so only Archived narrows it
    // there (Task View has its OWN status filter, per view).
    const filtered = this._filterSessions(f);
    let sessions = filtered.sessions; this._narrowTo(this._listFilterCtx(f), sessions);
    const { searched, statusLeft, archivedHid } = filtered;
    const door = f && this._doorQuery === f && statusLeft != null;
    this._statusHid = door ? searched - statusLeft - archivedHid : 0; // what the person's status filter hides of the door's search…
    this._archivedHid = door ? archivedHid : 0; // …and what is hidden because it is archived (the default filter hides Archived)

    // Rail panel tabs dispatch BEFORE the innerHTML wipe (2.195.0, real
    // report): _renderRailPanel's renders-once guard checks for the live
    // panel element — wiping first defeated it on EVERY digest change (a
    // session appearing/exiting, user-state broadcasts…), so the Agents
    // panel rebuilt with a fresh closure and its Machine selection reset to
    // local mid-use (userN: "login on host → dialog jumps machines"). The
    // panel wipes listEl itself when it genuinely rebuilds (tab change).
    // ONE list (sidebar-rail's own PANEL_TABS) — a hand-copied literal here was
    // a second spelling of the same set, and a rail id added to only one of them
    // renders nothing at all (the whitelist-drift class).
    // the session search / filter row belongs to the SESSION tabs — a rail
    // panel (Channels, Ports, …) and the Remote tab carry their own controls
    // (owner 2026-09-21: "搜索框和filter似乎和这个界面无关")
    this.el.classList.toggle('sb-no-session-filter', PANEL_TABS.includes(this._activeTab) || this._activeTab === 'mounts');
    if (PANEL_TABS.includes(this._activeTab)) { this._renderRailPanel?.(); return; }
    // B-a31a: the Remote panel renders once, like the rail panels above — a sidebar re-render (a digest change, a held hub's
    // staleness row, its recovery) never wipes it to «Loading…» and refetches; it refreshes on its own frames and calls.
    // Only a tab change (another tab's content in the list) paints it anew.
    // The cure (07:52Z): a panel saying «the server is slow» is NOT healthy — a re-render (the poll's recovery edge) asks ONCE.
    if (this._activeTab === 'mounts') {
      const shown = this.listEl.querySelector(':scope > .mounts-panel'), slowEl = shown && shown.querySelector(':scope > .mounts-slow');
      const v = rerenderVerdict({ tab: this._activeTab, shown: !!shown, slow: !!slowEl });
      if (v === 'keep') return;
      if (v === 'refresh') { if (noteAskOnce(slowEl)) this._renderMountsSoon?.(); return; } // cure 2: ONCE per note
    }

    this.listEl.innerHTML = '';

    // Remote tab renders machines + storage — it doesn't depend on the session
    // list AT ALL. Dispatch before the new-session card and the no-sessions
    // early-return: with ZERO sessions (fresh managed instance) that return
    // fired first and the Remote tab showed the Folders empty state instead
    // of the mounts panel (real report: "remote 功能直接坏了").
    if (this._activeTab === 'mounts') { this._renderMounts(); return; }

    this._appendStaleHint();

    // Agent-kind disclosure (2026-09-24) — also drawn by the workbench, which
    // re-wipes the list (sidebar-workbench.js _renderWorkbench)
    this._appendKindHint();
    this._appendStatusHint();

    // "New Session" card at the top — NOT on the Tasks tab (it has its own
    // "+ New Task Group" card; a bare New Session there is meaningless).
    if (this._activeTab !== 'tasks') {
      const newCard = document.createElement('div'); newCard.className = 'session-item-card new-session-card';
      newCard.innerHTML = `<div class="session-card-name" style="color:var(--accent-hover)">${tr('+ New Session')}</div>`;
      newCard.onclick = () => this.app.showNewSessionDialog();
      this.listEl.appendChild(newCard);
    }

    // Tasks tab renders its board (groups + view toggle) even with zero sessions.
    // A SEARCH with zero LOCAL matches must still reach the workbench (2.125.1,
    // real report: searching a remote session's id showed "No sessions" — this
    // early-return fired before the workbench's cross-host Remote-matches
    // section ever rendered; the 2.124.0 cutoff fix was unreachable).
    // Same class with REMOTE HOSTS configured (2.186.8, real report: fresh
    // instance + a remote machine full of sessions = "No sessions" and NO host
    // switcher anywhere — the workbench's Recent/History switchers are the
    // only path to them). _ensureHostsData re-renders once /api/hosts loads,
    // so the very first paint may still early-return and then self-heal.
    const searchActive = !!(document.getElementById('session-filter')?.value || '').trim();
    this._ensureHostsData?.();
    const hasHosts = !!this._hostsData?.hosts?.length;
    // A stored Recent/History host that the roster no longer knows is healed
    // HERE, before any early return — the empty branch below used to skip the
    // workbench where the heal lived (sidebar-workbench.js _wbHealHostSelections).
    this._wbHealHostSelections?.();
    if (!sessions.length && this._activeTab !== 'tasks' && !searchActive && !hasHosts) {
      if (this._narrow) this._narrowFoot(); else this.listEl.insertAdjacentHTML('beforeend', `<div class="empty-hint">${tr('No sessions')}</div>`);
      // The "stopped OpenCode conversations are hidden — its service is off"
      // row must survive the empty branch: an instance whose ONLY conversations
      // are the hidden ones is exactly the one this row exists for (the list is
      // empty BECAUSE the history is hidden). The workbench render below is
      // where the row normally lives; this early return used to skip it, and
      // only a machine with unrelated sessions ever showed the way back
      // (caught by the Actions mirror, which has no sessions at all).
      this._renderServiceHintRows?.(sessions);
      return;
    }

    this._shownSessions = sessions; // what the list is handed — the tile door's «exactly one row» (showSessionsNamed)
    if (this._mobileMode) {
      // Restore drill-down state if we were inside a folder/group
      if (this._mobileDrilldown) {
        const dd = this._mobileDrilldown;
        if (dd.type === 'folder') {
          const items = sessions.filter(s => (s.cwd || '/unknown') === dd.key);
          if (items.length) { this._renderMobileFolderDetail(dd.key, dd.label, items, sessions); return; }
        } else if (dd.type === 'group') {
          // dd.key is a task id (or '__ungrouped__' for untagged)
          if (dd.key === '__ungrouped__') {
            const assignedIds = new Set();
            for (const t of this._tasks || []) this._getTaskSessionKeys(t, sessions).forEach(id => assignedIds.add(id));
            // Live/tmux only — matches _renderMobileTaskList (the unfiltered
            // tasks-tab list holds thousands of stopped sessions; rendering
            // them all in the drill-down would freeze the phone).
            const untagged = sessions.filter(s => (s.status === 'live' || s.status === 'tmux')
              && !assignedIds.has(this._memberKey(s)));
            if (untagged.length) { this._renderMobileTaskDetail(tr('Untagged'), untagged, sessions); return; }
          } else {
            const task = this._taskById(dd.key);
            if (task) {
              const taskSessions = [...this._membersOf(task, sessions).values()].map((m) => m.s).filter(Boolean);
              if (this._narrow ? this._blockNow(task, this._teamsIn(task), sessions).shown : taskSessions.length || this._startedOlder(task, sessions).length || this._teamsIn(task).length) { this._renderMobileTaskDetail(task.title, taskSessions, sessions, task.id); return; }
            }
          }
        }
        this._mobileDrilldown = null; // fallback to list if drill-down target gone
      }
      if (this._activeTab === 'mounts') { if (!this.listEl.querySelector('.mounts-panel')) this._renderMounts(); }
      else if (this._activeTab === 'tasks') this._renderMobileTaskBoard(sessions);
      // Sessions tab uses the same three-zone workbench as desktop — it's a
      // plain vertical card list (no hover-only affordances), so it's more
      // touch-friendly than the old two-level folder drill-down.
      else this._renderWorkbench(sessions);
    } else {
      if (this._activeTab === 'mounts') { if (!this.listEl.querySelector('.mounts-panel')) this._renderMounts(); }
      else if (this._activeTab === 'tasks') this._renderTaskBoard(sessions);
      else this._renderWorkbench(sessions);
    }
  }

  // Rendering methods (_renderGrouped, _buildSessionCard) installed by sidebar-render.js; task board by sidebar-tasks.js
  // installed by sidebar-render.js mixin

}

installSidebarState(Sidebar);
installSidebarRender(Sidebar);
installSidebarRenderMobile(Sidebar);
installSidebarMounts(Sidebar);
installSidebarRail(Sidebar);
installSidebarWorkbench(Sidebar);
installSidebarColumn(Sidebar);
installSidebarTasks(Sidebar);
installSidebarTeam(Sidebar);
installSidebarNarrow(Sidebar);
installSidebarStatus(Sidebar);
export { Sidebar };
