/**
 * TaskGroupManager — the structured store for Task Groups (岗位; the persistent
 * role a session belongs to). docs/design-task-system.md + design-task-refactor.md.
 *
 * A Task Group is a TAG above sessions and a SUPERSET of the old user groups:
 * kind:'group' entries are exactly the old groups, kind:'task' adds
 * objective/activity/attention. `data/task-groups.json` (migrated
 * once from the legacy data/tasks.json) is AUTHORITATIVE for everything the
 * board renders — the UI never parses agent-authored text (agents are
 * non-deterministic; see §3.2 of the design).
 *
 * - Legacy Groups migration: on first load with no store, sessionGroups +
 *   groupFolders from user-state.json become kind:'group' entries (one-time,
 *   guarded by file existence). user-state keeps the legacy keys dormant.
 * - THE CONTEXT TABLE (lane task-group-context, 2.369.346): ONE ordered list
 *   `ctx` of rows (src/task-context.js — path + note + how much the agent is
 *   told + verbs) replaces the two old folder bindings. Derived, never stored
 *   twice: the 'discover' rows = the old folders[] (auto-include by cwd), the
 *   'notes' row = the old contextDir (the .vibespace/TASK.md mirror). The old
 *   fields stay in the FILE one release (an older build reads them) but are
 *   held aside at load (_legacy) and read only by the one migration
 *   (migrateContextRows, src/server/migrations.js).
 * - Atomic writes + tasks-updated broadcast via onChange, same manager
 *   pattern as hosts.js/mounts.js. Export/import for config transfer.
 * NOTE: internal identifiers still say `task`/`progress` in places — the
 * user-facing concept is Task Group / Activity log; wire names (JSON fields,
 * API paths, the `tasks-updated` event, CLI commands) are kept for data +
 * contract compatibility.
 * CHECKLIST REMOVED (2.121.0, user decision): a group-level checklist of agent
 * WORK ITEMS never made sense — agents don't care about other agents' work
 * items; those live at the SESSION level (the agent's own native todo list,
 * surfaced as the card's Steps). Stored `plan` arrays are kept DORMANT in the
 * JSON (never rendered, never written) so nothing is destroyed.
 * BACKLOG ADDED (2.122.0, user decision): a different concept with the same
 * shelf — the group's PARKING LOT for NON-immediate items (deferred user
 * decisions, "later" work). See the BACKLOG_STATUSES note.
 */

const fs = require('fs');
const path = require('path');
const DOOR = require('./mount-door'); // B-afc4: the blocked-path door — asked BEFORE a user-path read
// lane hub-fuse-sync-guard: a context row on a STORAGE mount (src/storage-path.js) is never read on the main thread — the
// production hub's 6.5-min hold of 2026-10-23 had this store's _kindOf statSync on a OneDrive row in its window (the
// journal, 21:44: 1209 ms). Its stat / walk / text come from SafeFs facts (src/storage-facts.js: the last off-thread
// answer, re-read in the background past 4 s — the same TTL as the caches below); a local row keeps its sync road.
const SP = require('./storage-path.js');
const SRH = require('./store-read-hold.js');   // r5778 should 3: the first landing's mark, ONE owner (landingMark)
const SRD = require('./store-reads.js');   // B-574d (r5826): its first read noted — the writer reads the folder it may write into then
const GM = require('./grant-model.js'); // lane grants-unify: the group's outside visibility is a row of the ONE grants store
const { timedSync } = require('./timed-sync.js'); // PURE: the store-write clock (design 011 lane 1, store-timing)
const SR = require('./store-read.js'); // B-f276's law for THIS store (lane bl-windows): a store that could not be read is never written over
// THE STORE HELD UNREAD (lane bl-windows 2026-11-18, 主开发 23:05Z — the release's _load read ANY failure as «no file»: the boot
// then saved the old tasks.json, or an empty store, OVER task-groups.json it could not read; every group, backlog row and activity
// log of the instance gone, nothing said). Only a file that is truly ABSENT falls to tasks.json or to an empty store; a read that
// FAILED, bytes that do not parse, bytes not of the store's shape: the store is HELD — nothing writes it, every act that would
// record something is refused BY NAME, the person is told ONCE, the read is tried again at a bounded pace (and at every start).
const STORE_SHAPE = (v) => !!v && typeof v === 'object' && !Array.isArray(v) && !!v.tasks && typeof v.tasks === 'object' && !Array.isArray(v.tasks) && Object.values(v.tasks).every((t) => !!t && typeof t === 'object' && !Array.isArray(t)); // a plain map of records (an array of tasks, a null record: held, never loaded into a boot that crashes or a save that drops them)
const UNREAD_TEXT = "Task Groups cannot be read right now — {file} in VibeSpace's data folder could not be read ({code})"; // ui-words: an English KEY — the client words it through t() where the For-you item is drawn (zh / ja rows)
const UNREAD_DETAIL = "It is kept exactly as it is: nothing writes it. Until it reads, Task Groups are not shown and nothing is recorded — an agent's progress line or a parked row is refused, and the agent is told. VibeSpace reads it again every few minutes and at every start; check the storage that holds the data folder."; // ui-words: an English KEY (zh / ja rows) — r6744 (lane bl-vault, the U3 follow): its first line; the lost-wake clause is its second (UNREAD_WATCHES), each within the For-you store's I18N_KEY_MAX
const UNREAD_WATCHES = "A channel watch by a Task Group, or one that leaves a Task Group out, wakes nobody until it reads; what arrives meanwhile stays in its channel."; // ui-words: an English KEY (zh / ja rows) — r6744: the second line of the unread and the damaged holds' detail
const UNREAD_REFUSAL = "Task Groups: {act} was refused — {file} in VibeSpace's data folder could not be read ({code}); it is kept exactly as it is and read again every few minutes. Until it reads, Task Groups are not shown and nothing is recorded.";
// THE WAY OUT FOR DAMAGED BYTES (主开发 00:41Z (a)): bytes that do not parse or are not the store's shape never read better by
// themselves — the store stays HELD (never set aside and started empty by itself: an empty store agents then write into is worse
// than a stop) and the words name the door: a backup put in its place is read within minutes; a file moved aside needs a restart
// (a start then judges an absent file: no Task Groups)
const UNREAD_TEXT_DAMAGED = "Task Groups cannot be read — {file} in VibeSpace's data folder is damaged"; // ui-words: an English KEY (zh / ja rows) — no {code}: a damaged file's «code» is an English why
const UNREAD_DETAIL_DAMAGED = "It is kept exactly as it is: nothing writes it, and it will not read better by itself. Put a backup of it in its place (read within minutes), or move it aside and restart VibeSpace — a start then finds no file and begins with no Task Groups. Until then Task Groups are not shown and nothing is recorded."; // ui-words: an English KEY (zh / ja rows) — r6744: its first line; UNREAD_WATCHES its second
const UNREAD_REFUSAL_DAMAGED = "Task Groups: {act} was refused — {file} in VibeSpace's data folder is damaged; it is kept exactly as it is. Put a backup in its place, or move it aside and restart VibeSpace. Until then nothing is recorded.";
// THE FIRST LANDING (lane lg-store-writes, 主开发 r3616 / r3691): a start that found no task-groups.json lands its first write as an
// EXCLUSIVE create — a file that appeared since is never written over: HELD «appeared», read again, ADOPTED at the lift
const UNREAD_TEXT_APPEARED = "Task Groups were found after VibeSpace started — {file} appeared in VibeSpace's data folder after this start found none"; // ui-words: an English KEY (zh / ja rows)
const UNREAD_DETAIL_APPEARED = "Nothing was written over it, and the change that met it was not kept (its answer said so). VibeSpace reads the file again by itself and shows its Task Groups then."; // ui-words: an English KEY (zh / ja rows)
const appearedOf = (u) => !!u && u.code === 'appeared';
// r5778 should 1: the «appeared» hold's OWN words on the agents' doors and the hook line (the release read it as a read error with an
// internal code: «could not be read (appeared) … read again every few minutes»)
const UNREAD_REFUSAL_APPEARED = "Task Groups: {act} was refused — {file} appeared in VibeSpace's data folder after this start found none; nothing was written over it, and VibeSpace reads it again by itself. Until it reads, nothing is recorded.";
/** r3691 — A ROUTE's ANSWER AT ITS ACT's LANDING (the person's /api/tasks doors and the agents' task doors, ONE implementation):
 *  landed ⇒ the body; not landed and the store HELD (its first landing found the file there: «appeared», adopted at the lift) ⇒ the
 *  act was NOT kept: 503 TASK_GROUPS_UNREAD by the held words, never «kept, the writer retries»; not landed otherwise ⇒ notOnDisk
 *  (kept in memory, the writer retries). Asks only what the store object already carries (isHeldUnread, unreadRefusal). */
function landingAnswerOf(tasks, saved, body, notYet = null) {
  if (saved) return { status: 200, body };
  let held = false; try { held = !!(tasks && typeof tasks.isHeldUnread === 'function' && tasks.isHeldUnread()); } catch { held = false; }
  if (held) return { status: 503, body: { error: `this change was not kept: ${tasks.unreadRefusal('this change')}`, code: 'TASK_GROUPS_UNREAD', notKept: true } };
  return { status: 200, body: { ...body, notOnDisk: true, ...(notYet || {}) } };
}
// row B-96a4 (主开发 r15955): an id that holds grant-model's sign would be read as an ARCHIVED group's mark. No door of VibeSpace gives or takes one
// (a new group's id is minted, the two imports refuse it by name), so only a file edited by hand holds it: held as a damaged one is, and said with its id
const SIGNED_WHY = 'a group id holds a sign VibeSpace keeps for itself';
const UNREAD_TEXT_SIGNED = "Task Groups cannot be read — a group in {file} has an id VibeSpace cannot use: {id}"; // ui-words: an English KEY (zh / ja rows)
const UNREAD_DETAIL_SIGNED = "The file in VibeSpace's data folder is kept exactly as it is: nothing writes it. An id is letters, digits, “-” and “_” after “T-”; “#” is VibeSpace's own sign. Give that group an id without it, in both places where it stands, and VibeSpace reads the file again within minutes. Until then Task Groups are not shown and nothing is recorded."; // ui-words: an English KEY (zh / ja rows)
const signedOf = (u) => !!u && u.why === SIGNED_WHY;
/** store-read's answer for the store's file, with one thing more: a file with such an id is not read — held by name, with the id */
function groupsAnswer(a) {
  const id = a.state === 'data' ? Object.entries(a.value.tasks).flatMap(([k, t]) => [k, t.id]).find((x) => typeof x === 'string' && holdsMark(x)) : undefined;
  return id === undefined ? a : { state: 'unreadable', code: 'group id', why: SIGNED_WHY, id: agentLine(id, 80), writable: false };
}
const damagedOf = (u) => !!u && (u.why === 'did not parse' || u.why === 'not the expected shape' || signedOf(u));
const fillWords = (t, p) => t.replace(/\{(\w+)\}/g, (m, k) => (k in p ? String(p[k]) : m));
/** the person's words while the store is held (the For-you notice, once) → {text, detail, i18n} */
function unreadNoticeWords(u) {
  const p = { file: u.file, code: u.code, ...(u.id ? { id: u.id } : {}) };
  const [T, D] = appearedOf(u) ? [UNREAD_TEXT_APPEARED, UNREAD_DETAIL_APPEARED] : signedOf(u) ? [UNREAD_TEXT_SIGNED, UNREAD_DETAIL_SIGNED] : damagedOf(u) ? [UNREAD_TEXT_DAMAGED, UNREAD_DETAIL_DAMAGED] : [UNREAD_TEXT, UNREAD_DETAIL];
  const D2 = appearedOf(u) ? null : UNREAD_WATCHES;   // r6744 (lane bl-vault): the lost-wake clause as its OWN line (an «appeared» hold loses no wake)
  return { text: fillWords(T, p), detail: [D, D2].filter(Boolean).map((x) => fillWords(x, p)).join('\n'), i18n: { text: { key: T, params: p }, detail: [D, D2].filter(Boolean).map((key) => ({ key, params: p })) } };
}
const crypto = require('crypto');
const FC = require('./fd-close.js');   // B-ddf3 unit 3 (r4634): a sync the file system does not do lands, said once (syncUnsupportedLands)
const os = require('os');
const { readExactSync, readWholeSync } = require('./read-exact.js');   // r7700: the hub's one counted reader (the short-read law)
const TC = require('./task-context.js'); // PURE: the Context table's rows, resolution, derivations, budget plan (lane task-group-context)
const { pickColorSeq } = require('./task-color-seq');
const { folderOf, insideFolder, membersWithout, onOtherMachine, memberFolders, folderOnHost, startAnswer, LEFT_MAX, PARENTS_MOST: PARENTS_MAX, leftKey, leftMarks, leftNamesOf, leftWith, leftWithout, leftRekey, leftIndex, leftOutOf, laterMove, laterBound, laterName, laterMoves, laterSpelled, laterCalled, laterBehind, laterDoubt, laterDoubtBy, laterSeed, ownerSince, LATER_MAX, conversationOf, sameConversation, memberNames, startStands, leftUnarchived, askedAs, isMemberOf, bareNamer, claudeName, repairedMembers, repairCounts } = require('./task-membership.js'); // PURE (lane open-task-binds): THE folder rule (a folder includes itself; a glob tail is the recursive switch) — the bundle's panel asks the same one
const { keysOf } = require('./id-changes.js'); // PURE (row B-f2a0): the two names of a conversation whose id changed
const { markOut, markReading, markNot, splitGroups, holdsMark } = require('./grant-model.js'); // PURE (row B-96a4): an archived group's id in a grant's list
const PEOPLE = require('./team-people.js'); // PURE: who is of a team, and from when to when
const GONE_TEAMS_MAX = 100;
const TR = require('./team-record.js'); // PURE (row B-5418): a team's record, the group's field `led`
const TEAM_RIGHTS = require('./team-rights.js'); // PURE (row B-5418): who may do what to whom in a team
const MATERIAL = require('./team-material.js'); // PURE (row B-5418): what a member is told of its team's material by itself
const { isKept } = require('./kept-beside.js'); // the names of the versions kept beside a file: they lie on this computer alone
const belt = require('./agent-output-belt.js'); // lane agent-output-sinks: the sink belt — a progress note / detail a reader sees never carries a credential in the clear
// lane cli-call-timeouts: one TASK.md mirror write's bound (each op through SafeFs / fs.promises) and the retry after a miss
const MIRROR_BOUND_MS = 10000;
const MIRROR_RETRY_MS = 30000;
// lane groups-sweep-on-change commit 2 — MEMBERSHIP IS AN INDEX (groupsForSession): its result map holds at most this many
// asks between two rebuilds — one per distinct (session key, cwd + its realpath, spawned-into ids) asked, i.e. every live
// and discovered session × its cwds — and is CLEARED at the cap (an answer is recomputed, never wrong)
const MEMBER_RESULTS_MAX = 2048;
const READING_ASKS_MAX = 2048;   // row B-96a4: conversations with a group still being read when they were asked for (_noteReading)
// row B-34bd: an add that may not undo who took the conversation out (task-membership leftWithout) — refused by name, nothing written
const takenOut = (by) => Object.assign(new Error(by === 'person' ? 'a person took this conversation out of that Task Group — only a person puts it back' : 'this conversation was taken out of that Task Group after it was started — adding it again is a new add, not its start\'s'), { code: 'taken_out' });
// row B-5418: what a road of the store refuses about a team, by name, nothing written (the words: src/team-record.js)
const teamNo = (code, team, more = {}) => Object.assign(new Error(TR.REFUSALS[code].replace('{team}', () => agentLine(String(team || ''), 200))), { code, team: String(team || ''), ...more });
// B-55dc: the membership facts' reader when the store has no SafeFs worker (suites; an embedded store) — fs.promises, the
// libuv pool, never a sync call on the main thread
const MEMBER_FALLBACK = Object.freeze({
  stat: (p) => fs.promises.stat(p).then((st) => ({ isDirectory: st.isDirectory(), isFile: st.isFile() })),
  realpath: (p) => fs.promises.realpath(p).then((r) => ({ path: r })),
});
// B-55dc THE DECIDING DOOR's bound: how long an ask that decides what an agent is told or allowed waits for the first read
// of a path never read, before it answers with the «reading» answer (the rules then arrive at the next hook)
const DECIDE_BOUND_MS = 1500;
// task-context's own rooted rule (src/task-context.js isRooted): a rooted row resolves without the disk
const ROOTED_ROW = (p) => p.startsWith('/') || p === '~' || p.startsWith('~/') || TC.isRemote(p);
// what membership READS, per record, in store order: its key, id, archived, createdAt (the answer's order), sessions[], who was taken
// out (`left`, row B-34bd) and its Context rows (the discover folders). A store write that moves none of it (a progress line, a title, a note, a
// backlog item) keeps the index; this is the split of the revision — by what membership reads, never by a list of writers
// (a writer added later that forgets to say «membership» would leave a stale index, and a stale membership is a wrong grant)
function memberSig(tasks) {
  const h = crypto.createHash('sha1');
  for (const [k, t] of Object.entries(tasks)) h.update(JSON.stringify(t && typeof t === 'object' ? [k, t.id, !!t.archived, t.createdAt ?? null, t.sessions ?? null, t.left ?? null, t.ctx ?? null, TR.isTeam(t), t.parents ?? null] : [k, typeof t]) + '\n');   // (row B-5418: `parents`, for whoever is of a team below is not of this one by its folder)
  return h.digest('hex');
}
// …a group as task-membership's one question reads it (`dirs`: its folders, asked only when the list and the marks leave it open; `below`: the living teams under it, only where a folder of its own would take somebody)
const memberRowOf = (t, dirs, below = () => []) => ({ id: t.id, sessions: new Set(Array.isArray(t.sessions) ? t.sessions : []), left: leftIndex(t.left), team: TR.isTeam(t), dirs, below });
const startedIn = (one, many) => new Set([...(Array.isArray(many) ? many : []), one].filter((x) => typeof x === 'string' && x));
const NO_START = Object.freeze({ started: new Set(), early: null, reading: false });   // row B-16eb: an ask without its start (_startAlone)
const OUTSIDE_ID = /^T-[\w-]{1,60}$/;   // an id a file or a bundle may bring (never one that holds grant-model's sign: row B-96a4)
const DISCOVER = (r) => !!r && Array.isArray(r.tags) && r.tags.includes('discover');
const RELATIVE_FIND = (r) => DISCOVER(r) && !r.ref && typeof r.path === 'string' && !ROOTED_ROW(r.path);   // …one whose folder hangs on what is on disk
const ageOf = (t) => (Number.isFinite(t.createdAt) ? t.createdAt : 0), byAge = (a, b) => ageOf(a) - ageOf(b);
// Backlog PRIORITY + the ownership-aware selection every READ uses (TASK.md,
// the per-turn reminders, the show/backlog listing) — the store keeps every
// item; which ones a read shows is decided there (2026-09-22).
const { BACKLOG_ROW_FIELDS, PRIORITIES: BACKLOG_PRIORITIES, normalizePriority, markedText, escapeItemText, unescapeItemText, sortBacklog, selectReminders, nudgeThreshold, backlogNudge, nudgeTextAll } = require('./backlog-select');
// "Clear content…" (2026-09-28): the ONE definition of what a clear replaces and
// who may do it — this store only holds the door (clearProgress below).
const { applyClear } = require('./record-clear');
// lane peer-census verify r4 F1: A TASK GROUP'S WORDS ARE ANOTHER SESSION'S. A progress note and a backlog item are
// written by ANY agent of the group (`vibespace-task progress` / `backlog-add`, a manager agent's audit line, a TASK.md
// file imported from disk), the title and objective by the user or a manager agent, a shared file's NAME by whoever wrote
// the file; every session of the group reads them through the hook's injection (renderContext / renderMultiContext / the
// two diff blocks), the generated TASK.md in the context folder and `vibespace-task show` — with NO rule at all, a note
// carrying `<system-reminder>…</system-reminder>` was live in every member's context (reproduced over this store). THE
// belt (src/peer-text.js) at every render: a title, an item's text, a note, a file name as ONE LINE PIECE (a cut is the
// belt's `max` — bound, THEN judged, r2 F1's rule), a detail and the objective as a BLOCK (each line judged on its own).
// The STORE keeps the words as written (the user's board draws them as textContent); the agent routes' answers take the
// same belt in src/agent-routes.js (taskShowAnswer / taskItemAnswer / taskEntryAnswer / taskGroupBrief).
const { toAgentText } = require('./peer-text.js');
const { artifactsIntroLine } = require('./harnesses/artifacts-of.js'); // PURE: the one Artifacts sentence (lane artifacts-prompt-hint)
const agentLine = (s, max = 0) => toAgentText(s == null ? '' : s, { kind: 'line', ...(max > 0 ? { max } : {}) });
// THE GROUP-WIDE WORDS (lane injection-relevance): a line that asks, is blocked or waits on somebody is every member's news —
// an update ranks it right after the lines addressed to the member (the injection audit's ask-word heuristic, en + zh;
// matched on lowercased text)
const GROUP_WIDE_RE = /\b(?:ask(?:s|ed|ing)?|block(?:s|ed|er|ing)?|needs[- ]input|waiting (?:on|for)|for[- ]you|urgent)\b|待你|阻塞|卡住|需要你|请你|等你/;
const ACTIVITY_ROOM = 2200;   // an update's picked activity lines: at most 8 in this many bytes (the digest rides beside them)
const agentBlock = (s) => toAgentText(s == null ? '' : s, { kind: 'block' });

// lane cli-registry: the SessionStart tools section renders from THE agent CLI registry (one row per CLI on PATH — its
// paragraph, its gate); CHANNELS_SECTION_LINES (lane channels-teach: the paragraph by reach) lives in its row, re-exported
const { renderSessionStartTools, CHANNELS_SECTION_LINES } = require('./agent-cli-registry.js');
const TG = require('./trail-groups.js'); // PURE: what of a group's record is a decision, and what changed between two saves (the book of decisions)
const { K, SETS_MAX } = require('./trail.js'), TEAM_TRAIL = require('./trail-team.js'), TRAIL = require('./server/trail.js'), WHO = require('./server/who-acts.js'); // …its keys, the book itself, and who acts now
const OF = require('./server/owner-facts.js'); // lane agent-context-owner-facts (B-7960): the owner's clock + tray words (PURE src/when-words.js, src/tray-words.js bound to the instance)

// Task Groups (岗位) have NO status — they are persistent roles; only an
// `archived` flag. Task STATUS lives on the session (session-status.js STATES,
// which now includes `done`).
const KINDS = ['task', 'group'];
// NO CAP ON THE BACKLOG STORE (2026-09-22, owner: "没必要设上限，只要有合适的
// priority 分级和 ownership，每次 push 能选择正确的条目就行"). The old
// `backlogItems: 200` was a cap on the STORE — the 工作 group sat at exactly
// 200 (150 done + 48 open + 2 dropped) and every backlog-add was sliced off
// silently while the CLI echoed the last surviving id. A bound belongs to a
// READ (what an injection or a listing SELECTS, by ownership and priority
// within its byte budget), never to a WRITE: storage keeps everything, a
// write is acknowledged only once it is found stored (agent-routes), and
// scripts/test-backlog-no-truncation.mjs fails any slice on this store.
const CAPS = TC.BOUNDS;
// r19123: WORDS PAST THEIR BOUND ARE REFUSED WHOLE, BY NAME, on every road into the store (they were cut to it, and the answer was a plain success):
// `within(field, text)` throws too_long {field, max, chars} before anything moves. Words that were cut are gone; refused, they stay with whoever wrote them
const TOO_LONG = Object.freeze({
  title: ["a Task Group's name", 'shorten it'], objective: ["a Task Group's standing instructions", 'shorten them, or put a part of them into a file of its Context table'],
  note: ['an Activity note', `shorten it and put the rest in its detail (up to ${CAPS.detail} characters)`], detail: ['a detail', 'keep the whole text in a file and name its path in the detail'],
  rowNote: ["a Context row's note", 'shorten it'], rowPath: ["a Context row's path", 'shorten it'], keyName: ["a key file's name", 'shorten it'],
  reason: ['a reason', 'shorten it'], backlogItem: ["a backlog item's line", `shorten it and put the rest in its detail (up to ${CAPS.detail} characters)`],
});
function within(field, text) {
  const o = TC.overBound(field, text); if (!o) return;
  throw Object.assign(new Error(`${TOO_LONG[field][0]} holds at most ${o.max} characters, and this has ${o.chars}, ${o.over} too many. Nothing was written: ${TOO_LONG[field][1]}`), { code: 'too_long', field, max: o.max, chars: o.chars });
}
/** …as an answer carries it: the page says it in its own words, a program reads the bound */
const tooLongOf = (e) => (e && e.code === 'too_long' ? { code: e.code, field: e.field, max: e.max, chars: e.chars } : {});
/** what a FILE brings in keeps its bound: → keep(field, text, of) gives the text as the store takes it, and every one it cut stands in `keep.cut` ({group, field, id?, chars, max}) */
function fileKeeps(group) {
  const keep = (field, text, id = null) => {
    const s = String(text == null ? '' : text), o = TC.overBound(field, s), max = CAPS[field];
    if (!o) return s.length > max ? s.trim() : s;
    keep.cut.push({ group: agentLine(String(group || ''), 120), field, ...(id ? { id } : {}), chars: o.chars, max });
    return (field === 'objective' ? s : s.trim()).slice(0, max);
  };
  keep.cut = [];
  /** …the rows of a Context table: each one's words, and how many rows and key files there are */
  keep.rows = (rows) => {
    const most = (field, n, max, id = null) => { if (n > max) keep.cut.push({ group: agentLine(String(group || ''), 120), field, ...(id ? { id } : {}), chars: n, max }); };
    const out = rows.map((r) => {
      if (!r || typeof r !== 'object') return r;
      const id = agentLine(String(r.path || r.ref || ''), 80), kept = { ...r }; if (typeof r.note === 'string') kept.note = keep('rowNote', r.note, id); if (typeof r.path === 'string') kept.path = keep('rowPath', r.path, id);
      if (Array.isArray(r.keys)) { kept.keys = r.keys.map((k) => keep('keyName', k, id)); most('keys', r.keys.length, TC.LIMITS.keys, id); }
      return kept;
    });
    most('rows', rows.length, TC.MAX_ROWS); return out;
  };
  return keep;
}
// lane task-group-context: the default byte budget of ONE group's Context table in an injection (setting
// tasks.contextIndexBytes — the key B-86d3 ② gave the old folder index, kept; 0 = only the inline room) — see _ctxPlan.
// The table never plans past what the hook carries: INJECT_ROOM = agent-routes' INLINE_CAP, LOG_RESERVE = the activity
// log's floor below it (the law: tools / rules first, then the context block, the log last).
const CONTEXT_BUDGET_BYTES = TC.DEFAULT_BUDGET;
const INJECT_ROOM = 9600;
const LOG_RESERVE = 1200;
// a listed folder is walked at most this deep / this many entries (a walk that hits the cap is "over N files")
const WALK_DEPTH = 4;
const WALK_CAP = 400;
// lane task-group-fanout: the turn's off-thread signature read — the hook path waits at most SIG_BOUND_MS (its call aborts
// at 3 s); one worker call's own deadline is SIG_READ_MS (past it the worker is presumed wedged — SafeFs replaces it)
const SIG_BOUND_MS = 1000;
const SIG_READ_MS = 10000;
const LOOKED_MS = 60000;   // so old may an answer be that the preview in a group's window is made of, where this look's own is not in
const LISTS_SHARE = 0.7;   // of the one second, what `show --full` gives the prompt's own read; the files of the rows told by their words alone have the rest, also where a folder hangs
const partWords = (shut) => `could not read a part of it (${shut.slice(0, 3).map((p) => (p ? agentLine(p) : 'its own files')).join(', ')}${shut.length > 3 ? ` and ${shut.length - 3} more` : ''})`;
// THIS MACHINE IS CALLED BY ITS NAME, in every text that an agent reads: one that runs elsewhere reads them too (主开发 r18456)
const thisMachine = () => `the machine "${agentLine(os.hostname())}"`, mayNot = () => `${thisMachine()} may not read it (permission denied)`, partNot = (shut) => `${thisMachine()} ${partWords(shut)}`;
// what a storage's own answer says stands at a path (a size or a time that changed moves nothing)
const standsAs = (v) => (!v ? '' : !v.ok ? String(v.code) : v.result.isDirectory ? 'dir' : v.result.isFile ? 'file' : 'missing');
const listingOf = (fact) => { const files = fact.files || [], shut = fact.shut || []; return { files: files.slice(0, WALK_CAP), over: files.length > WALK_CAP, ...(shut.length ? { shut } : {}) }; };
const sigEsc = (p) => p.replace(/%/g, '%25').replace(/\|/g, '%7C');
// 主开发 r18286: the entry of a folder or file that was LATE when its group was told without it: its list is owed (diffChanges tells the row again once it was read)
const LATE_MARK = '?late:';
// 主开发 r18331: …and of a row that this machine may not read, or of a folder below one that it could not: said once with its row, and no file under it is new or removed for it
const NO_MARK = '?no:';
const sigEntries = (sig) => String(sig || '').split('|').filter(Boolean), pathOf = (e) => (e.startsWith(NO_MARK) ? e.slice(NO_MARK.length) : e.replace(/:[^:]*:[^:]*$/, ''));
/** one group's change lines as an update prints them → { own, lists }: the lists that were owed and are read now stand at the very end of the whole text, behind every group's other lines. What is cut off the end
 *  comes again of them, and of nothing else (主开发 r18348) */
const listsLast = (changes, lines = changes.lines) => { const { from, n } = changes.lists || { from: 0, n: 0 }; return { own: [...lines.slice(0, from), ...lines.slice(from + n)], lists: lines.slice(from, from + n) }; };
/** two signatures that hold the same are one: `held`, in its own order */
const sameSig = (held, sig) => { const a = new Set(sigEntries(held)), b = sigEntries(sig); return held != null && new Set(b).size === a.size && b.every((e) => a.has(e)) ? held : sig; };
const markedIn = (sig, mark) => new Set(sigEntries(sig).filter((e) => e.startsWith(mark)).map((e) => e.slice(mark.length).replace(/%7C/g, '|').replace(/%25/g, '%'))), lateIn = (sig) => markedIn(sig, LATE_MARK);
const nameOf = (it) => (it && it.x && it.x.abs) || (it && it.row && it.row.path) || null;   // what a row's list is owed by: its place, or the words of the table while nobody can place it (a relative row over a folder that was not read)
const at4s = (h) => !!h && Math.abs(Date.now() - h.at) < 4000;   // (of later than now: the clock was set back)
// what a row's one call is asked for (src/safe-fs-worker.js contextRow): its files and texts by how it is told, or only what stands there
const JUST_THERE = { tell: 'note', keys: [] }, tellOf = (r) => (r.tell === 'note' ? JUST_THERE : { tell: r.tell || '', keys: (r.keys || TC.KEY_FILES).map((k) => k.toLowerCase()) });
const NOT_ALLOWED = ' — may not be read (permission denied)';
// how far into a path a row asks (what stands there, its list, the texts), and how far one has to ask to meet its refusal: a folder's is its list, a file's its text, and what may not even be looked at is refused to all. An
// answer to a lesser question says nothing of a deeper one
const ROOTED = (r) => !!r && !r.ref && ROOTED_ROW(r.path) && !TC.isRemote(r.path), RELATIVE = (r) => !!r && !r.ref && !ROOTED_ROW(r.path);
const deepOf = (tell) => ({ note: 0, names: 1 })[tell] ?? 2, REFUSED_AT = { missing: 0, dir: 1, file: 2 }, refuses = (f, deep, how = 'no') => !!(f && f[how]) && deep >= (REFUSED_AT[f.kind] || 0);
const FORBIDDEN = new Set(['EACCES', 'EPERM']), FAULTY = new Set(['ENOTCONN', 'ESTALE', 'EIO']), ROWS_KEPT = 1024, SEEN_SAYS = new Map([...[...FORBIDDEN].map((c) => [c, 'refused']), ...[...FAULTY].map((c) => [c, 'blocked'])]);
// a told file is read up to this many bytes (a bigger one never fits a budget whole — it steps down)
const READ_CAP = 64 * 1024;
// the four depths in the agent's words (a stepped row's line names both)
// row B-422c, second half (主开发 r3499 / r3507; lane mask-value-shape): a storage fact refused BY THE OFF-THREAD READER (its worker
// restarting after a deadline — SafeFs no-worker / no-idle-worker —, no reader wired, or its own read past the deadline) is UNKNOWN,
// never a fact about the folder or the file: «not read now», with why, never «empty», «absent» or «not answering». A refusal the
// STORAGE gave (EIO, EACCES) stays blocked; ENOENT stays missing. → 'restarting' | 'slow' | null
const READER_DOWN = new Set(['no-worker', 'no-idle-worker', 'no-reader']);
// line 834's round (主开发 r3771): a deadline met while NO worker was ever taken (SafeFs's `noWorker`, carried by storage-facts) is
// the reader restarting; the reader's own one-try refusal (`path-trying`: the first press on that path has not answered yet) is
// the storage not answering in time — both the reader's, never a fact about the file
const readerDownWhy = (f) => (!f || f.ok || f.pending ? null : f.noWorker === true ? 'restarting' : f.timedOut || f.code === 'timeout' || f.code === 'path-trying' ? 'slow' : READER_DOWN.has(f.code) ? 'restarting' : null);
const LEFT_SHOWN = 8;   // how many of the files that a copy left as they are ride a group's wire (their number does too)
const notesAt = (rows) => rows.findIndex((r) => !r.ref && r.tags && r.tags.includes('notes'));   // the row TC.notesDir goes by
const NOT_READ_WORDS = { restarting: 'its reader is restarting', slow: 'its storage did not answer in time' };
const KEPT_GOOD_MAX = 256;   // the folders whose last good listing is kept for a refused read (TaskGroupManager._keepGood)
// line 834's follow (主开发 r3809): the kept listing's age as the tree's other marks say one — s, min, h, d (never «10800 s ago»)
const readAgo = (ms) => { const s = Math.max(0, Math.round(Number(ms) / 1000)); return s < 90 ? `${s} s ago` : s < 5400 ? `${Math.round(s / 60)} min ago` : s < 48 * 3600 ? `${Math.round(s / 3600)} h ago` : `${Math.round(s / 86400)} d ago`; };
const TELL_WORDS = { note: 'the path and note only', names: 'file names', index: 'file names + key files', contents: 'full contents' };
// the unclaimed-HIGH reminder line's TEXT budget in BYTES (CJK = 3 B/char), shared by every group of one injection
const HIGH_LINE_TEXT_BYTES = 600;
// Multi-group payloads share ONE text budget for the "claimed by THIS session"
// item lines too (2026-09-22 verifier: 2 groups × 5 CJK items ≈ 4.8 KB of item
// text put a 2-group SessionStart at 9.8 KB before anything else was added);
// past it an item keeps its id + marker + a short clip (`backlog-show <id>`).
const MINE_LINE_TEXT_BYTES = 1500;
const MINE_CLIP_OVER_BUDGET = 40;
// Backlog (2.122.0) = the group's PARKING LOT for non-immediate items: deferred
// user decisions, "later" work. Semantically NOT the removed checklist (agent
// work items — those live on each session's own todo): injection never dumps
// it (only a summary + a one-line query pointer), and agents are taught to
// never start backlog items unasked.
// CLAIM MODEL (2.123.0, user directive): each item has a stable short `id`
// (B-xxxx — the user can copy it and hand it to ANY member agent, which can
// then view/claim it) and a `claimedBy` list of session keys. The session that
// parks an item auto-claims it. Injection reminders show the items a session
// CLAIMED (not merely created), and diff events for an item go ONLY to
// sessions that created or claimed it — everyone else just has the count line.
const BACKLOG_STATUSES = ['open', 'done', 'dropped'];
const BACKLOG_ID_RE = /^B-[0-9a-f]{4,8}$/i;
function mintBacklogId(taken) {
  let id;
  do { id = 'B-' + crypto.randomBytes(2).toString('hex'); } while (taken.has(id));
  taken.add(id);
  return id;
}
// B-0248 step 3 (r1436, THE LOST CLAIM): A PAGE'S BACKLOG CHANGE IS ONE ROW, BY ITS ID, applied to the LIVE list. The page used to
// send its copy of the WHOLE list, and the store took it: an agent's claim, row or close that landed after that copy reached the
// page was written out of the store (the agent told «done»). `backlogRow: {id, expect?: {status}, set?: {text, detail, priority,
// status, resolvedBy, resolvedAt}, unclaim?: [session key], remove?: true}` · `backlogAdd: row`. Each field is typed (a string; the
// time a number): a field set to null or '' leaves the row — never its line (a row keeps its text). `expect.status` = the status the
// press saw: a row closed or reopened meanwhile is refused (backlog_row_moved), never written over (an agent's close keeps its own
// «resolved by»). An ADD is taken once: the same row again (its addedBy + addedAt + text — the page keeps the stamp of a try whose
// answer was lost) adds nothing. A row gone meanwhile is refused BY NAME (backlog_row_gone), a malformed one too (backlog_row_bad):
// nothing written. → the next list; the store's own normalization (ids, caps, statuses) runs on it as on any backlog write
const BACKLOG_REFUSALS = Object.freeze(['backlog_row_gone', 'backlog_row_moved', 'backlog_row_bad', 'backlog_whole']);
const BACKLOG_ROW_TYPES = Object.freeze({ text: 'string', detail: 'string', priority: 'string', status: 'string', resolvedBy: 'string', resolvedAt: 'number' });
function backlogWithRow(list, { backlogRow, backlogAdd } = {}) {
  const bad = (why) => Object.assign(new Error(`${why} — nothing was written`), { code: 'backlog_row_bad' });
  const next = (Array.isArray(list) ? list : []).map((b) => ({ ...b, claimedBy: [...(Array.isArray(b.claimedBy) ? b.claimedBy : [])] }));
  if (backlogRow !== undefined) {
    const r = backlogRow;
    if (!r || typeof r !== 'object' || typeof r.id !== 'string' || !BACKLOG_ID_RE.test(r.id)) throw bad("backlogRow names its row by the row's id (B-…)");
    const i = next.findIndex((b) => b.id === r.id);
    if (i < 0) throw Object.assign(new Error(`backlog row ${r.id} is no longer in this group (removed meanwhile) — nothing was written`), { code: 'backlog_row_gone', id: r.id });
    if (r.expect !== undefined) {
      if (!r.expect || typeof r.expect !== 'object' || typeof r.expect.status !== 'string') throw bad('backlogRow.expect names the status the press saw');
      const live = next[i].status || 'open';
      if (live !== r.expect.status) throw Object.assign(new Error(`backlog row ${r.id} is ${live} now (changed meanwhile) — nothing was written`), { code: 'backlog_row_moved', id: r.id, status: live });
    }
    if (r.remove === true) next.splice(i, 1);
    else {
      const b = next[i];
      if (r.set !== undefined) {
        if (!r.set || typeof r.set !== 'object' || Array.isArray(r.set)) throw bad('backlogRow.set is one object of fields');
        for (const k of Object.keys(r.set)) if (!BACKLOG_ROW_FIELDS.includes(k)) throw bad(`backlogRow.set takes ${BACKLOG_ROW_FIELDS.join(', ')} — not «${String(k).slice(0, 40)}»`);
        for (const k of BACKLOG_ROW_FIELDS) {
          if (!Object.prototype.hasOwnProperty.call(r.set, k)) continue;
          const v = r.set[k];
          if (v === null || v === '') { if (k === 'text') throw bad('a backlog row keeps its line'); delete b[k]; continue; }
          if (typeof v !== BACKLOG_ROW_TYPES[k] || (k === 'text' && !v.trim())) throw bad(`backlogRow.set.${k} is a ${BACKLOG_ROW_TYPES[k]}${k === 'text' ? ' with words' : ''}`);
          b[k] = v;
        }
      }
      if (r.unclaim !== undefined) { const gone = new Set(sanitizeStrArray(r.unclaim, 20)); b.claimedBy = b.claimedBy.filter((k) => !gone.has(k)); }
    }
  }
  if (backlogAdd !== undefined) {
    if (!backlogAdd || typeof backlogAdd !== 'object' || Array.isArray(backlogAdd)) throw bad('backlogAdd is one row');
    if (typeof backlogAdd.text !== 'string' || !backlogAdd.text.trim()) throw bad('backlogAdd.text is the row\'s line (words)');
    const { id: _id, claimedBy: _claims, ...row } = backlogAdd;   // a new row's id is the store's; nobody's claim rides a page's add
    const sameAdd = (b) => Number(row.addedAt) > 0 && Number(b.addedAt) === Number(row.addedAt) && String(b.addedBy || '') === String(row.addedBy || '') && String(b.text || '').trim() === row.text.trim();   // both sides trimmed (r1699 (6): a row stored by another road keeps its spaces)
    if (!next.some(sameAdd)) next.push(row);   // a try whose answer was lost, sent again: taken once
  }
  return next;
}
/** B-0248 step 3 (r1443 (ii)): a page from BEFORE the update still sends its whole copy. Its ADD (the copy + ONE row without an id —
 *  every stored row carries its id, so the only id-less row a page sends is the one the person just typed, and that page cleared its
 *  box at the press) → that row, taken as one row (the typed words kept, the stale copy of the rest never written); any other
 *  whole list → null (refused by name: reload) */
function oldPageAdd(body) {
  if (!body || typeof body !== 'object' || Object.keys(body).length !== 1 || !Array.isArray(body.backlog)) return null;
  const fresh = body.backlog.filter((it) => it && typeof it === 'object' && !(typeof it.id === 'string' && BACKLOG_ID_RE.test(it.id)));
  return fresh.length === 1 ? fresh[0] : null;
}
// ACTIVITY-LOG ENTRY IDS (2026-09-28, "Clear content…"): an entry used to be
// {at, note, detail?, session} — addressable only by its millisecond (two
// writers can share one, an import mints whole minutes) or by an array index
// the 500-entry cap shifts. Every entry now carries a stable `P-<6 hex>` id,
// minted at addProgress and backfilled once at load (the backlog-id precedent
// above); `vibespace-task show` prints it for the caller's own entries and
// `progress-redact <id>` names it.
const PROGRESS_ID_RE = /^P-[0-9a-f]{6}$/;
function mintProgressId(taken) {
  let id;
  do { id = 'P-' + crypto.randomBytes(3).toString('hex'); } while (taken.has(id));
  taken.add(id);
  return id;
}
// PROGRESS ARCHIVE (2.369.204, the owner 2026-10-03: "进展记录不再删除"): the live list keeps the newest
// LIVE_PROGRESS entries; an entry leaving it is MOVED — appended to data/task-groups-archive/<taskId>/<YYYY-MM>.ndjson
// (the entry's own `at`, UTC month), one JSON line per entry, THROUGH THE STORE WRITER (B-0248 step 3 (c): an append job on its
// thread, fsynced — the main thread never opens the share at a note), and the live list is trimmed only once that append LANDED
// (_archiveLanded): a crash between the two leaves the entry twice (every reader dedups by id), never nowhere. A month
// file is only ever appended to, except by a clear and a config import (each rewrites ONE month file, tmp + rename);
// a Task Group delete removes its directory. Reads page backwards by `before` (readProgress), bounded per request.
const LIVE_PROGRESS = 500;
const ARCHIVE_DIR = 'task-groups-archive';
const ARCHIVE_MONTH_WHERE = 'a Task Group\'s archived Activity month (task-groups-archive)';   // B-574d: the synced replace's site name (said once)
const MONTH_FILE_RE = /^(\d{4}-\d{2})\.ndjson$/;
const ARCHIVE_CHUNK = 128 * 1024;          // ≥ one entry's line (note 2000 + detail 6000 chars, JSON-escaped)
const ARCHIVE_READ_BUDGET = 4 * 1024 * 1024; // bytes one page may read from the archive
const monthOf = (at) => { const d = new Date(Number(at) || 0); return isNaN(d) ? '1970-01' : d.toISOString().slice(0, 7); };
const archivableId = (id) => typeof id === 'string' && /^[\w-]{1,80}$/.test(id);
// B-0248 step 3 (c) follow (r1821 (1)): a clear's or an import's month rewrite, or a group's removal, while an archive append is still
// on its way past the writer's bound — REFUSED BY NAME, nothing changed (the person tries again; the append lands meanwhile)
const ARCHIVE_BUSY = (why) => Object.assign(new Error(`the Activity log's storage is still writing (${why}) — nothing was changed; try again in a moment`), { code: 'EVSARCHIVEBUSY' });
/** row B-96a4: a delete that did not happen, by how far it came — nothing moved (KEPT); the codes alone are left (PART); all it was allowed is
 *  gone and its archived Activity log could not be removed (ARCHIVE). `cause` = the store's own code, for the page's advice */
const RIGHTS_REFUSALS = Object.freeze({ TASK_RIGHTS_KEPT: 'this Task Group was not deleted and nothing has changed: what it was allowed could not be taken back', TASK_RIGHTS_PART: 'this Task Group was not deleted: it has lost what it was allowed, except its two-step codes — delete it again to finish', TASK_RIGHTS_UNSAVED: 'this Task Group was not deleted yet: what it was allowed is taken back, and that is not saved yet — delete it again to finish', TASK_RIGHTS_GONE: 'this Task Group was not deleted: what it was allowed has been taken back, but Task Groups cannot be read now — delete it again once they can', TASK_ARCHIVE_KEPT: 'this Task Group was not deleted: its archived Activity log could not be removed; what it was allowed has been taken back already — delete it again to finish' });
const rightsError = (code, why, cause = null) => Object.assign(new Error(`${RIGHTS_REFUSALS[code]} (${why})`), { code, why: String(why), ...(cause ? { cause: String(cause) } : {}) });
// r2292: an IMPORT whose owed archive months could not be written first (the storage keeps failing) — refused by name, nothing imported
// B-574d, S-groups' import doors (主开发 r13005 (1)): an import still WAITING its turn when the hub stops — nothing of it applied, answered
// on the writer's synchronous road (inside the exit's flush); the page says it in the reader's language by its code
const IMPORT_STOPPED = () => Object.assign(new Error('VibeSpace was stopping — nothing of this import was applied. Import it again once VibeSpace is back.'), { code: 'EVSIMPORTSTOPPED' });
// 主开发 r13320 (3) / r13322 (a): a holder that had APPLIED sections when the exit began answers ONCE what it applied — true whether it
// stopped between sections or had applied them all and only waited for their landings (a person holds one file: the same file again,
// never «the rest»); `part`: the words of a turn that applied something (r13322 (b): a route answers them by its own list)
const IMPORT_PART = (applied) => Object.assign(new Error(`VibeSpace was stopping before this import finished. Already applied: ${[].concat(applied || []).join(', ')}. Import the same file again once VibeSpace is back.`), { code: 'EVSIMPORTSTOPPED', part: true, applied: [].concat(applied || []) });
// 主开发 r13320 (4): an import that waited past the writer's synchronous bound for its turn — refused 409, nothing applied; no time promised
const IMPORT_BUSY = () => Object.assign(new Error('Another import is still being applied — nothing of this one was applied. Import again once that one has finished.'), { code: 'EVSIMPORTBUSY' });
const ARCHIVE_FAILING = (why) => Object.assign(new Error(`the Activity log's archive write keeps failing (${why}) — nothing was imported; its entries stay in the live list and the store writer retries`), { code: 'EVSARCHIVEFAILING' });
const parseLine = (ln) => { try { const p = JSON.parse(ln); return p && typeof p === 'object' && p.id ? p : null; } catch { return null; } };
// r7700 / r7717: the archive's window WHOLE or «not read» — a shorter answer joined bytes that do not meet (a page of the Activity
// log glued from two places) or misplaced the month's cut; the throw (ESHORTREAD, its words) reaches the page's route, said
function readAt(fd, pos, len) { const b = Buffer.alloc(len); readWholeSync(fd, b, 0, len, pos, 'the Activity log\'s archive'); return b; }
/** the first whole line starting at or after `pos` (pos 0 = the file's first line): {start, end, at} or null */
function lineFrom(fd, pos, size) {
  const from = Math.max(0, pos - 1);
  const b = readAt(fd, from, Math.min(ARCHIVE_CHUNK, size - from));
  const nl = pos === 0 ? -1 : b.indexOf(10);
  if (pos !== 0 && nl < 0) return null;
  const s = pos === 0 ? 0 : nl + 1;
  const e = b.indexOf(10, s);
  if (e < 0) return null;
  const p = parseLine(b.subarray(s, e).toString('utf8'));
  return { start: from + s, end: from + e + 1, at: p ? Number(p.at) : -Infinity };
}
/** the byte offset just past the last line older than `lim` in a time-ordered month file (binary search, then ≤ 3 chunks) */
function monthCut(fd, size, lim) {
  if (!Number.isFinite(lim)) return size;
  let lo = 0, hi = size;
  while (hi - lo > 2 * ARCHIVE_CHUNK) {
    const mid = Math.floor((lo + hi) / 2);
    const ln = lineFrom(fd, mid, size);
    if (!ln || ln.at >= lim) hi = ln ? ln.start : mid; else lo = ln.end;
  }
  const b = readAt(fd, lo, Math.min(size, hi + ARCHIVE_CHUNK) - lo);
  let at = 0;
  while (at < b.length) {
    const e = b.indexOf(10, at);
    if (e < 0) break;
    const p = parseLine(b.subarray(at, e).toString('utf8'));
    if (p && Number(p.at) >= lim) return lo + at;
    at = e + 1;
  }
  return lo + at;
}

function slugify(title) {
  return String(title || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 24);
}

// agent browser P1 (§3.2.5 row 3): a group's default profile is a profile ID
// (bp-<8 hex>) or null — a label would drift with a rename, so the picker
// sends the id; anything else is null (never a throw out of a patch).
// lane lg-group-parents (B-91a7): at most this many parents a group names (the owner's rule ①: several = the union)
// lane lg-group-parents U4: the parents' standing rules a child's injection tells — each at most, and in all at most (bytes)
const INHERITED_RULE_MAX = 1500, INHERITED_RULES_MAX = 3000;
// the U2 read (7): a parent WIDENS what a child may use — a bearer (an agent, a job, an automation key) never sets one, sign-in on or off
// the chain's cure (E): the parent refusals by CODE — a route hands the code on (a client keys on it, never on the words)
const PARENT_REFUSALS = Object.freeze(['bad_parents', 'unknown_parent', 'parent_self', 'too_many_parents', 'parent_cycle', 'parents_owner_only', 'parents_stale']);
const PARENTS_OWNER_ONLY = () => Object.assign(new Error("a Task Group's parents are the owner's to set (the group's settings, signed in) — a bearer never sets them"), { code: 'parents_owner_only' });
function sanitizeBrowserProfileId(v) { const s = typeof v === 'string' ? v.trim() : ''; return /^bp-[0-9a-f]{8}$/.test(s) ? s : null; }
/** MULTIVIEW D4 (docs/design-browser-multiview.zh.md): the group's default PER-CONVERSATION browser cap, 1..6, or null (follow the instance setting). */
function sanitizeBrowserCap(v) { if (v === null || v === undefined || v === '') return null; const n = Number(v); return Number.isFinite(n) ? Math.max(1, Math.min(6, Math.round(n))) : null; }
function sanitizeStrArray(arr, cap = 200) {
  if (!Array.isArray(arr)) return [];
  const seen = new Set();
  const out = [];
  for (const x of arr) {
    if (typeof x !== 'string' || !x || seen.has(x)) continue;
    seen.add(x);
    out.push(x);
    if (out.length >= cap) break;
  }
  return out;
}

// B-9ac8: the activity log's count when a cap's re-pick kept NO line — none fit, how many, where they are (`gid` = `--group <id> `
// in a payload of several groups: the CLI refuses a bare `show` there; `show` prints the NEWEST entries, never all)
const noneFitWords = (n, gid = '') => `none fit inline — ${n} line${n === 1 ? '' : 's'}; \`vibespace-task ${gid}show\` prints the newest`;

class TaskGroupManager {
  constructor({ dataDir, onChange, readUserState, getSetting, isPathShadowed, mirrorFs, mirrorBoundMs, sigBoundMs, isLiveKey, liveNames = null, borrowedNameOf = null, startsOwed = null, startOf = null, startAsk = null, isNobody = null, grants = null, homeDir, unreadNotice = null, unreadRetry = null, hostRealOf = null, writer = null, idChanges = null, onSeen = null, trail = null }) {   // trail: the book of decisions, where it is not the one of `dataDir` (a suite's)
    // B-16d7: (hostId, cwd) → the real path THAT machine resolved for a cwd it listed (src/hosts.js realCwdOf), or null
    this._hostRealOf = typeof hostRealOf === 'function' ? hostRealOf : () => null;
    this._writerDep = writer;   // lane lg-store-writes U5: the store writer (a suite's stand-in), else the process's
    // lane grants-unify: the group's outside visibility is a ROW of the ONE grants store (door group-visibility) — the store (or
    // a getter); absent ⇒ none (every group opaque, a write refused by name)
    this._grants = typeof grants === 'function' ? grants : () => grants;
    // (path) → the disconnected storage whose mount point contains it, or
    // null. Late singleton (mounts wire up after this store) — the getter
    // resolves at call time; server.js re-runs syncAllContextMd() once
    // mounts exist and on every mounts-updated.
    this._isPathShadowed = isPathShadowed || (() => null);
    // Authoritative store for Task Groups (岗位). Renamed from tasks.json in the
    // 岗位/活儿 refactor; _load migrates the old file once. The internal
    // `_state.tasks` map keeps its key (a wire/data structure — renaming it would
    // break existing files for no user-visible gain).
    this._file = path.join(dataDir, 'task-groups.json');
    this._legacyFile = path.join(dataDir, 'tasks.json');
    this._archiveRoot = path.join(dataDir, ARCHIVE_DIR);
    this._removing = new Map();   // B-574d S-groups: a group whose removal waits for its archive's flight → the presses' answers
    this._archWaits = new Set();   // B-574d S-groups: the removals and clears waiting for an archive append on its way (_whenArchiveSettled)
    this._archQ = new Map();   // B-0248 step 3 (c): month file → { gid, month, ids (owed, not made yet), flying ([{id, clearedAt}] in an append on its way) }
    this._onChange = onChange || (() => {});
    this._state = { version: 1, tasks: {} };
    this._lastMd = new Map(); // groupId → last written TASK.md content (skip no-op writes)
    // lane cli-call-timeouts (hub feedback 2026-10-23: `vibespace-task progress` hung 30+ min): the TASK.md MIRROR is
    // written OFF the store write — queued per group (the newest content wins), through SafeFs (`mirrorFs()` = server.js
    // app.locals.safeFs: a worker with a deadline, a blocked mount refused at its door; fs.promises when none) and BOUNDED
    // by MIRROR_BOUND_MS. A route answers after the store write; mirrorStateOf(id) says when the copy is behind.
    this._mirrorFs = typeof mirrorFs === 'function' ? mirrorFs : (mirrorFs ? () => mirrorFs : () => null);
    // a landed storage fact that differs from the kept one drops the derived caches (the next ask re-derives)
    this._facts = require('./storage-facts.js').create({ safeFs: () => this._mirrorFs(), away: (p) => this._away(p), onLanded: (op, q, v, was) => { for (const c of [this._resCache, this._walkCache, this._sigCache, this._mresCache]) if (c) c.clear(); if (op === 'stat' && this._mdOwed && this._mdOwed.size && standsAs(v) !== standsAs(was)) this._seenMoved(); if (this._handedUnread) this._memberMoved('stat'); } });   // row B-96a4: …and an answer handed out «still being read» is settled by a storage fact as by any other
    // B-55dc: THE MEMBERSHIP ANSWER COSTS THE MAIN LOOP NO FILE CALL — a discover row's kind and a cwd's realpath are the last
    // OFF-LOOP read (SafeFs's worker, else fs.promises); a read that changes who is a member says so once (_memberMoved)
    this._mfacts = require('./member-facts.js').create({ reader: () => this._mirrorFs(), fallback: MEMBER_FALLBACK, onMoved: (op, p, v) => this._memberMoved(op, p, v), log: (m) => console.log(`[task-groups] ${m}`) });
    // 主开发 r18386: what stands at a row's path, for who draws the tables (the list of all groups, 400 ms behind every write; the page; each minute's copies). The last answer, two asked at a time, each kept for a day; one that
    // moves something is told once (_seenMoved)
    this._seen = require('./member-facts.js').create({ reader: () => this._mirrorFs(), keepMs: 24 * 60 * 60 * 1000, most: 2, says: SEEN_SAYS, away: (p) => this._away(p), onRead: (op, p, v, bare) => { if (!bare && v !== 'refused' && v !== 'blocked') this._stands(p, v); }, onMoved: () => this._seenMoved() });
    this._onSeen = onSeen || (() => {});
    this._mirror = new Map(); // groupId → { want: {dir, content}|null, inflight, since, startedAt, failedAt, why, retry }
    this._mirrorBoundMs = Number(mirrorBoundMs) > 0 ? Number(mirrorBoundMs) : MIRROR_BOUND_MS;   // (a suite shortens it)
    this._sigBoundMs = Number(sigBoundMs) > 0 ? Number(sigBoundMs) : SIG_BOUND_MS;   // lane task-group-fanout: the turn read's bound (a suite shortens it)
    this._getSetting = getSetting || null; // tasks.autoStyleOrder for the allocator
    this._home = homeDir || os.homedir(); // a Context row's ~ and its last relative base
    // lane task-group-context: the OLD folder fields (folders[] / contextDir) — held aside per group, written back
    // into the file by _save (an older build still reads them, one release), read ONLY by migrateContextRows
    this._legacy = new Map();
    // lane task-group-fanout: the archive list the last user-state write held — noteArchived unbinds only what is NEW in it;
    // `isLiveKey(key)` (server.js: a running conversation) keeps an archived one in its groups until it ends
    this._isLiveKey = typeof isLiveKey === 'function' ? isLiveKey : () => false;
    // row B-34bd: `liveNames()` → Map (a live session's id, and its conversation's own id) → the ONE name the hub asks by (_nameOf);
    // `borrowedNameOf(startGroups)` → `webui:<id>` of the live fork whose start's own list that is, while it has no id of its own
    this._liveNames = typeof liveNames === 'function' ? liveNames : () => null;
    this._borrowedNameOf = typeof borrowedNameOf === 'function' ? borrowedNameOf : () => null;
    this._startsOwed = typeof startsOwed === 'function' ? startsOwed : () => null;   // → Set of the ids whose start's own add is still to come (the lists' repair)
    // row B-16eb: `startOf(startGroups)` → { name: `webui:<id>`, is, begun(): claude-lock-capture's words } of the live session whose start's own list that is; `startAsk` → the promise of the answer it waits for, or null
    this._startOf = typeof startOf === 'function' ? startOf : () => null; this._startAsk = typeof startAsk === 'function' ? startAsk : () => null;
    this._isNobody = typeof isNobody === 'function' ? isNobody : () => false;   // row B-0848: is the window of this name (`webui:<id>`) nobody now: its program runs a conversation that is not its own
    this._archPressed = [];   // [{ key, on, at: { by, via, under } }]: who put it in the archive, or took it out, till that has landed
    this._archLive = new Map();   // …archived while it runs: its key → who put it in the archive, for it leaves its groups at its end
    this._archOwed = new Map();   // the census cure (finding 3): archived keys whose unbind is not on disk yet — kept OUT of the baseline (B-0248 step 3: key → the generation of its unbind)
    this._archSeen = null;
    this._archList = null; this._archLanding = false; this._archAgain = false; this._archGen = 0;   // B-0248 step 3: the last archive list, the owed unbind's one landing in flight (_landArchived), the owed keys' generation
    if (typeof readUserState === 'function') { try { const st = readUserState(); this._archSeen = new Set((st && Array.isArray(st.archivedSessions) ? st.archivedSessions : []).map(String)); } catch (e) { this._archSeen = e && e.code === 'store_unread' ? null : new Set(); } }   // B-225b: a HELD list is no list — its first read after the lift is taken as seen, nothing unbound on a guess
    // THE STORE HELD UNREAD: `unreadNotice` = { say(words) → a handle | null (the For-you door; null/throw = not up yet — said at
    // the next try), lift(handle) } (task-groups-wiring.js); `unreadRetry` = { firstMs, maxMs } of the read again (a suite's)
    this._readUserState = readUserState;
    this._unread = null; this._unreadSaid = null; this._unreadTries = 0; this._unreadT = null; this._unreadP = null;
    this._unreadNotice = unreadNotice && typeof unreadNotice.say === 'function' ? unreadNotice : null;
    this._unreadRetryCfg = unreadRetry && typeof unreadRetry === 'object' ? unreadRetry : {};
    // THE BOOK OF DECISIONS (src/trail.js): `_told` = the copy that the next save is held against (src/trail-groups.js), none while a file is being read · `_toldMoved`: the ids that changed since · `_toldFell`: the keys that a bound pushed out ·
    // `_lines`: made and in no file yet · `_linesIn`: those in the bytes that are being written
    this._book = trail || TRAIL.of(dataDir, { writer }); this._ride = this._book.riding('task-groups', () => this._lines); this._idList = idChanges;
    this._told = null; this._toldMoved = []; this._toldFell = new Set(); this._lines = []; this._linesIn = []; this._begins = false;
    this._ids = idChanges ? idChanges.keeper('the Task Groups', () => { if (!this._unread) { this.followIds(); this._notify(); } }) : null;   // row B-f2a0
    this._mark = SRH.landingMark();   // THE FIRST LANDING's MARK, its one owner (r5778 MUST 2 / should 3): its own facts, never the hold's code
    this._afterLoad(this._load()); this._toldNow();
    if (!this._unread) this._closeStaleNotice(0); // S1: a held boot's notice does not outlive a start that reads
  }

  /** a notice an EARLIER (held) boot filed, while this one reads: closed — when the For-you door stands (the boot builds it later) */
  _closeStaleNotice(n) {
    if (!this._unreadNotice || typeof this._unreadNotice.closeOpen !== 'function' || n > 3) return;
    const later = () => { const t = setTimeout(() => this._closeStaleNotice(n + 1), 30_000); t.unref?.(); };
    const tryNow = () => { if (this._unread) return; try { this._unreadNotice.closeOpen(); } catch { later(); } };
    if (typeof setImmediate === 'function') setImmediate(tryNow); else tryNow();
  }

  /** what follows a load (the boot's, and a held store's read again that answered): the old fields held, the one-time
   *  migrations, the saves they need, every TASK.md — NOTHING of it while the store is held (`existed` null) */
  _afterLoad(existed) {
    if (existed === null) return; // held: no migration, no save, no TASK.md (the in-memory store is empty — never the truth)
    const readUserState = this._readUserState;
    for (const t of Object.values(this._state.tasks)) this._holdLegacy(t);
    this._primeMemberRows();   // B-55dc: the boot STARTS every Context row's first read, once, off the loop (no refresh loop)
    // lane lg-group-parents (the U2 read, MAJOR 1): the lineage as the writer would take it — a gone id, a built-in name, a cycle a
    // hand edit (or an older build) left are dropped at load, in memory; written with the store's next save
    try { const dropped = this._healParents(); if (dropped.length) console.log(`[task-groups] load: ${dropped.length} parent link(s) dropped (a gone group, itself, or a cycle): ${dropped.slice(0, 5).map(([child, parent]) => `${child} › ${parent}`).join(', ')}`); } catch { /* a heal never blocks the boot */ }
    // One-time migration: Task Groups lost their status (岗位 refactor) — a
    // `done` group becomes archived, others just drop the field.
    let migrated = false;
    // colorSeq backfill (2.231.1): pre-existing groups get their immutable
    // auto-identity slot in creation order, through the SAME allocator used
    // at create (occupied slots + manual-color masks accumulate as we go).
    {
      const all = Object.values(this._state.tasks);
      const missing = all.filter((t) => !Number.isInteger(t.colorSeq))
        .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0) || String(a.id).localeCompare(String(b.id)));
      for (const t of missing) { t.colorSeq = pickColorSeq(all, this._styleOrder()); migrated = true; }
    }
    for (const t of Object.values(this._state.tasks)) {
      if ('status' in t) { if (t.archived === undefined) t.archived = (t.status === 'done'); delete t.status; migrated = true; }
      // Backfill (in-memory is enough; persisted on the next change): content
      // gate falls back to the coarse updatedAt until a content edit happens.
      if (t.contentUpdatedAt === undefined) t.contentUpdatedAt = t.updatedAt;
      // One-time Backlog seed (2.122.0, user decision): the removed checklist's
      // dormant UNCHECKED items become open backlog items (they were exactly
      // "not done yet" = parked). Guard = backlog undefined, so this runs once;
      // the dormant plan array itself stays untouched.
      if (t.backlog === undefined) {
        t.backlog = (Array.isArray(t.plan) ? t.plan : [])
          .filter((p) => p && p.text && !p.done)
          .map((p) => ({
            text: String(p.text),   // (whole, as it stood in the store: a bound is asked where words are written)
            status: 'open',
            ...(typeof p.detail === 'string' && p.detail ? { detail: String(p.detail) } : {}),
            ...(p.addedBy ? { addedBy: String(p.addedBy).slice(0, 120) } : {}),
            ...(Number(p.addedAt) ? { addedAt: Number(p.addedAt) } : {}),
          }));
        migrated = true;
      }
      // Claim-model backfill (2.123.0): every item gets a stable id; the
      // creator auto-claims (except UI-added 'user' — claims are session
      // identities). Idempotent — only touches items missing the fields.
      {
        const taken = new Set((t.backlog || []).map((b) => b.id).filter(Boolean));
        for (const b of t.backlog || []) {
          if (!b.id || !BACKLOG_ID_RE.test(b.id)) { b.id = mintBacklogId(taken); migrated = true; }
          if (!Array.isArray(b.claimedBy)) {
            b.claimedBy = (b.addedBy && b.addedBy !== 'user') ? [b.addedBy] : [];
            migrated = true;
          }
        }
      }
      // Activity-log entry ids (2026-09-28): every entry gets its stable P- id,
      // idempotently — an entry that already has a valid, unique one keeps it.
      {
        const taken = new Set();
        for (const p of (Array.isArray(t.progress) ? t.progress : [])) {
          if (!p || typeof p !== 'object') continue;
          if (typeof p.id === 'string' && PROGRESS_ID_RE.test(p.id) && !taken.has(p.id)) { taken.add(p.id); continue; }
          p.id = mintProgressId(taken); migrated = true;
        }
      }
    }
    const went = !!this._ids && this._followIds().save;   // row B-f2a0: here the file has become the memory; no writer, no lift hook and no listener has run yet
    if (existed === false && typeof readUserState === 'function') { // a store that could not be read is NOT absent: never migrated over
      // One-time legacy Groups migration (file existence is the guard: once the
      // store exists, legacy sessionGroups in user-state stay dormant).
      let listHeld = false;
      try { this._migrateGroups(readUserState()); } catch (e) { if (e && e.code === 'store_unread') listHeld = true; /* else: a fresh install */ }
      // B-225b R9: the conversation list HELD is not «no legacy groups» — the store is not written now, so the next start (its file
      // still absent) migrates from the list it reads; a change made before then writes it as any change does
      if (listHeld) console.warn('[task-groups] the conversation list could not be read — the one-time legacy groups migration waits for a start that reads it');
      else this._save({ boot: true });
    } else if (migrated) {
      this._save({ boot: true });
    } else if (went && existed) this._save();   // (a lift is no boot: nothing waits on the loop for it; no file, no write: that is the one-time step's guard)
    // Regenerate every context folder's TASK.md at boot (state may have
    // changed while a previous server was down; the program is the ONLY
    // writer of .vibespace/, so regenerating is always safe).
    for (const t of Object.values(this._state.tasks)) this._syncTaskMd(t);
  }

  _load() {
    SRD.note(this._file);   // B-574d: the folder task-groups.json is read in is the folder its writes may go into
    // Prefer the current file; fall back to the legacy tasks.json ONCE and migrate it forward (write the new file) — ONLY when
    // the current file is truly ABSENT (THE STORE READ, src/store-read.js). The legacy file is left in place (harmless) so an
    // older server build could still read it if rolled back. → true (read) · false (absent: empty) · null (HELD unread)
    // lane lg-store-writes U5: A LOAD READS WHAT THIS PROCESS STILL OWES — a store made again in the same process (a suite's
    // restart) lands the write the last one handed the writer before it reads (a hub's boot owes nothing: no wait)
    try { const W = this._writer(); if (W.pending(this._file)) W.flushSync([this._file]); } catch { }
    const read = (f) => { try { return { text: timedSync('task-groups.read', () => fs.readFileSync(f, 'utf-8')) }; } catch (error) { return { error }; } };
    const a = groupsAnswer(SR.storeAnswer(read(this._file), { valid: STORE_SHAPE }));
    if (a.state === 'data') { this._state = this._linesOut(a.value); return true; }
    this._state = { version: 1, tasks: {} };
    if (a.state !== 'missing') { this._holdUnread(a, this._file); return null; } // NEVER written over: held
    const l = groupsAnswer(SR.storeAnswer(read(this._legacyFile), { valid: STORE_SHAPE }));
    if (l.state === 'data') { this._state = this._linesOut(l.value); this._mark.missingRead(); this._save({ boot: true }); return true; } // migrate tasks.json → task-groups.json (r3616: its first write exclusive — task-groups.json was not there) (lane lg-store-writes U5: a boot save, landed before the boot's migrations read the file)
    if (l.state === 'unreadable') { this._holdUnread(l, this._legacyFile); return null; } // the old file EXISTS and could not be read: held, never started over
    this._mark.missingRead();   // THE FIRST LANDING (r3616): absent at this start — its first write is an exclusive create
    return false; // absent (an unparsable legacy file is an old build's, left in place as before)
  }

  // ── THE STORE HELD UNREAD (see STORE_SHAPE above) ──
  /** the store could not be read: HELD — said once (the log, and the person through `unreadNotice`), read again soon */
  _holdUnread(a, file) {
    const was = this._unread;
    this._unread = { file: path.basename(file), code: String(a.code || a.why || 'unreadable'), why: String(a.why || 'unreadable'), at: (was && was.at) || Date.now() };
    if (a.id) this._unread.id = a.id;   // row B-96a4: the group id that holds the model's sign
    if (!was) console.warn(`[tasks] ${this._unread.file} could not be read (${this._unread.code}: ${this._unread.why}) — HELD: kept exactly as it is, nothing writes it, nothing is recorded until it reads; read again soon`);
    // r5778 should 2: a hold that CHANGES its kind (appeared → damaged, appeared → a read error …) says its new words: the notice said
    // for the old kind is lifted and the new one said once (an «appeared … reads it again by itself» never stands over a damaged file)
    const kindOf = (u) => (appearedOf(u) ? 'appeared' : signedOf(u) ? `id ${u.id}` : damagedOf(u) ? 'damaged' : 'unread');
    if (was && this._unreadSaid && kindOf(was) !== kindOf(this._unread)) { try { this._unreadNotice && typeof this._unreadNotice.lift === 'function' && this._unreadNotice.lift(this._unreadSaid.handle); } catch { /* its own words */ } this._unreadSaid = null; }
    this._sayUnread();
    if (!this._unreadSaid && typeof setImmediate === 'function') setImmediate(() => this._sayUnread()); // the boot builds the For-you door after this store: said once it stands
    this._unreadRetrySoon();
  }
  /** → whether the store is held (and what it is: { file, code, why, at }) — the routes' and the board's question */
  unreadState() { return this._unread ? { ...this._unread, damaged: damagedOf(this._unread) } : null; }
  /** → whether the store is held, without a copy (the grant model asks it at every judgment of a live agent) */
  isHeldUnread() { return !!this._unread; }
  /** THE MEMBERSHIP A GRANT IS JUDGED ON (主开发 00:41Z MUST 1): the ids of groupsForSession — or, while the store is HELD, a THROW by
   *  name (code TASK_GROUPS_UNREAD): an empty list there reads as «in no Task Group» (an «All agents except G» row admits G's own; a
   *  lease kept to G is detached). Every grant reader already maps a throw to UNREADABLE (the grant model refuses an undecided
   *  group and keeps what it holds). groupsForSession itself stays non-throwing (its many plain readers). */
  groupIdsForGrant(args, reader = 'grant') {
    // ONE LOG LINE A HOLD (主开发's follow): the refusal is thrown at every call (every list broadcast, every verb) — the FIRST of a hold
    // is marked `firstOfHold`, and the grant readers log only that one
    // …PER READER (`reader`: the logging callers name themselves — a silent reader never takes another's one line)
    if (this._unread) { try { this._refuseUnread('judging a grant by Task Group'); } catch (e) { const said = this._grantSaid || (this._grantSaid = new Map()), k = String(reader); if (said.get(k) !== this._unread.at) { said.set(k, this._unread.at); e.firstOfHold = true; } throw e; } }
    return this.memberIds(args);
  }
  /** the ONE line an agent's hook injection carries while the store is held (主开发 00:41Z (b)) — else null: never «in no group» in silence */
  unreadHookLine() { const u = this._unread; return u ? `VibeSpace: Task Groups cannot be read right now — ${u.file} in VibeSpace's data folder ${appearedOf(u) ? 'appeared after this start found none and has not been read yet' : `${damagedOf(u) ? 'is damaged' : 'could not be read'} (${u.code})`}. This conversation's Task Groups are UNKNOWN, not empty: their context is not shown and vibespace-task is refused until the store reads again.` : null; }
  /** an act that would record something, while the store is held: REFUSED BY NAME (code TASK_GROUPS_UNREAD) — the route answers it */
  _refuseUnread(act) {
    if (!this._unread) return;
    const e = new Error(this.unreadRefusal(act));
    e.code = 'TASK_GROUPS_UNREAD';
    throw e;
  }
  /** → the refusal's words while held (else null) — for a caller that answers instead of throwing (the agent routes) */
  unreadRefusal(act) { return this._unread ? fillWords(appearedOf(this._unread) ? UNREAD_REFUSAL_APPEARED : damagedOf(this._unread) ? UNREAD_REFUSAL_DAMAGED : UNREAD_REFUSAL, { act, file: this._unread.file, code: this._unread.code }) : null; }
  /** the person is told ONCE (a For-you notice); a door not up yet (the boot builds it later) is tried again at the next read */
  _sayUnread() {
    if (!this._unread || this._unreadSaid || !this._unreadNotice) return;
    let h = null;
    try { h = this._unreadNotice.say(unreadNoticeWords(this._unread)); } catch { h = null; }
    if (h != null && h !== false) this._unreadSaid = { handle: h };
  }
  _unreadRetrySoon() {
    if (this._unreadT || !this._unread) return;
    const n = ++this._unreadTries;
    const t = setTimeout(() => { this._unreadT = null; this.readAgain().catch((e) => { console.warn(`[tasks] the read again failed: ${e && e.message}`); this._unreadRetrySoon(); }); }, SR.retryDelay(n, this._unreadRetryCfg));
    t.unref?.(); this._unreadT = t;
  }
  /** ONE read again of a held store, OFF the loop (fs.promises), one in flight → true when it answered (the hold LIFTED: the
   *  store loaded as the boot loads it, its notice lifted, every listener told); false = still held (the next try is armed) */
  readAgain() {
    if (!this._unread) return Promise.resolve(true);
    if (this._unreadP) return this._unreadP;
    const job = this._unreadP = (async () => {
      const read = (f) => fs.promises.readFile(f, 'utf-8').then((text) => ({ text }), (error) => ({ error }));
      const a = groupsAnswer(SR.storeAnswer(await read(this._file), { valid: STORE_SHAPE }));
      let state = null, existed = null, held = null; const file = this._file;
      if (a.state === 'data') { state = a.value; existed = true; }
      // GONE SINCE THE HOLD (the reader's must): a hold PROVES the file was there — a read that now finds no file (a detached mount, a
      // missing data folder) is NOT a fresh install: STILL HELD (no empty store, no migration, no save, the notice stands); the next
      // START judges a truly absent file (the boot's rule), the reads go on meanwhile (the storage may come back)
      else if (a.state === 'missing' && this._unread.file === path.basename(this._legacyFile)) {
        // the hold was the LEGACY file's (task-groups.json absent at the boot, tasks.json unreadable): read IT again — migrated forward when it answers
        const l = groupsAnswer(SR.storeAnswer(await read(this._legacyFile), { valid: STORE_SHAPE }));
        if (l.state === 'data') { state = l.value; existed = 'legacy'; }
        else if (l.state === 'missing') held = { code: 'ENOENT', why: 'the file is not there since it could not be read' };
        else held = l;
        if (held) { this._holdUnread(held, this._legacyFile); return false; }
      }
      else if (a.state === 'missing') held = { code: 'ENOENT', why: 'the file is not there since it could not be read' };
      else held = a;
      if (held) { this._holdUnread(held, file); return false; }
      const was = this._unread, said = this._unreadSaid, tries = this._unreadTries;
      // THE HOLD LIFTS ONLY AFTER A WHOLE LOAD: the load (its migrations, their saves) runs with the hold down; a throw restores it
      this._unread = null; this._told = null; this._lines = []; this._linesIn = []; this._state = this._linesOut(state);   // (what was changed in memory before the hold is not kept: neither are its lines)
      this._mark.lifted();   // r5778 MUST 2: the adopted file is this store's own now — the next write clears the writer's mark, by the mark's OWN fact (a hold whose code a read again changed never strands it)
      try { if (existed === 'legacy') this._save(); this._afterLoad(true); this._toldNow(); } // the legacy file migrated forward, as the boot does
      // the HOLD FIRST, then the empty state (must 1): from the hold on, every write this load queued is refused at its write
      catch (e) { this._unread = was; this._state = { version: 1, tasks: {} }; this._unreadSaid = said; console.warn(`[tasks] ${was.file} read again but its load failed (${e && e.message}) — STILL HELD`); this._unreadRetrySoon(); return false; }
      this._unreadSaid = null; this._unreadTries = 0;
      if (this._unreadT) { clearTimeout(this._unreadT); this._unreadT = null; }
      console.log(`[tasks] ${was.file} read again after ${tries} tr${tries === 1 ? 'y' : 'ies'}: ${Object.keys(this._state.tasks || {}).length} Task Group(s) — the hold is lifted`);
      if (said && this._unreadNotice && typeof this._unreadNotice.lift === 'function') { try { this._unreadNotice.lift(said.handle); } catch { } }
      for (const when of [true, 'end']) for (const fn of [...(this._liftHooks || [])]) if (fn.first === when) { try { fn(); } catch { /* a listener's own */ } }   // (`end`: behind the other first ones) row B-34bd: the id changes of the hold are in the record before any listener judges by it (an open exit was closed for good by a name its conversation no longer had)
      if (this._begins) this.trailBegins().catch(() => { });   // …and what stands in it is held against the book of decisions, as at a start
      this._notify(); // the late load: every listener told (the re-judge of reach, the board, the roster)
      for (const fn of [...(this._liftHooks || [])]) { try { fn(); } catch { /* a listener's own */ } }   // B-f276 unit B: the family's one notice hears the lift
      return true;
    })();
    const free = () => { if (this._unreadP === job) this._unreadP = null; };
    job.then(free, free);
    return job;
  }

  // the old fields leave the live record (nothing can read them by accident) and wait in _legacy for the file
  _holdLegacy(t) {
    if (!t || typeof t !== 'object' || !('folders' in t || 'contextDir' in t)) return;
    this._legacy.set(t.id, { folders: t.folders, contextDir: t.contextDir });
    delete t.folders; delete t.contextDir;
  }

  /** lane roster-per-pass: a counter that moves with EVERY write of the state (each save, each notify) — the live roster's
   *  Task Groups half is valid only while it holds still (src/server/roster-pass.js) */
  rev() { return this._rev || 0; }

  /** the process's store writer (src/store-writer.js) — or a suite's */
  _writer() { return this._writerDep || require('./store-writer.js').storeWriter(); }
  /** the document on disk: the held old fields ride back beside each record (one release — see _holdLegacy) */
  _docForDisk() {
    const doc = !this._legacy.size ? this._state : { ...this._state, tasks: Object.fromEntries(Object.entries(this._state.tasks).map(([id, t]) => [id, this._legacy.has(id) ? { ...t, ...this._legacy.get(id) } : t])) };
    this._linesIn = this._lines.slice(); const trail = [...this._ride.doc(), ...this._linesIn]; return trail.length ? { ...doc, trail } : doc;   // the lines of the book travel in the write that holds what they say, till the book has them
  }

  // ── THE BOOK OF DECISIONS (src/trail.js; what of a record is a decision: src/trail-groups.js) ──
  /** the lines that the file held at a start, or at a lift, out of the state: they are the book's, asked at `trailBegins` */
  _linesOut(state) { if (state && 'trail' in state) { const { trail, ...rest } = state; this._ride.back(trail); return rest; } return state; }
  /** a file has become the memory, its own steps done: from here on each save says what changed (nothing before this is a difference: `trailBegins`) */
  _toldNow() { this._told = this._unread ? null : TG.copies(this._state.tasks); this._toldMoved = []; this._toldFell.clear(); }
  /** THE ONE PLACE THAT SAYS WHAT A SAVE CHANGED: the records against the copy of the last one → one line, owed with the write. `rule`: VibeSpace's own act, by its name · `word`: …by a writer's word (who-acts.js HUB_WORDS) · `how` · `under`: the rights
   *  it leans on · `meant`: of a team's record, the keys that the change is about (`writeLed`): all else that moves in it went along. Who else it was is asked of the chain it runs in. Lines that cannot be made are the book's to count: no save fails for one */
  _decided({ rule = null, word = '', how = null, under = null, meant = null } = {}) {
    if (!this._told) return;
    let sets = []; try { sets = TG.changed(this._told, this._state.tasks, { renames: this._toldMoved, fell: this._toldFell, meant, along: !!rule }); } catch (e) { console.warn(`[tasks] what a change decided could not be told to the book of decisions (${(e && (e.code || e.name)) || 'an error'})`); this._told = TG.copies(this._state.tasks); }
    this._toldMoved = []; this._toldFell.clear(); if (!sets.length) return;
    this._lines.push(...this._book.make({ act: 'group', sets, word, how, under, ...(rule ? { by: WHO.hub(rule) } : {}) }));
  }
  /** THIS FILE HAS BECOME THE MEMORY OF A LIFE (server.js, once its start's steps are over; the lift of a hold): what stands is held against the last word of the book (src/server/trail.js held), off the loop, and nobody waits for it → a promise */
  trailBegins() {
    this._begins = true; if (this._unread) return Promise.resolve({ ok: false, code: 'store_unreadable' });
    return this._book.held('task-groups', () => ({ standing: TG.standing(this._state.tasks), waiting: this._lines, ride: this._ride, renames: (this._idList && typeof this._idList.all === 'function' ? this._idList.all().changes : []).map((c) => ({ from: c.from, to: c.to, at: c.at })) }), { act: 'group' });
  }
  /** THE ANSWER OF AN ACT WAITS FOR THE STORE (lane lg-store-writes U5): true once task-groups.json holds every change made so
   *  far (false: a write failed, is still queued at the writer's bound, or the exit left it — said by the writer); the loop
   *  never waits. `answer(saved)` — the route's answer on the writer's SYNCHRONOUS road (the U4/U5 cure): called inside the
   *  writer's own settle, so an answer still waiting when the hub stops goes out inside the exit's flush */
  persisted(answer = null, { press = false } = {}) { try { return this._writer().durable(this._file, { timeoutMs: 20000, answer, press }).catch(() => false); } catch { if (answer) { try { answer(false); } catch { } } return Promise.resolve(false); } }   // 20 s: under the CLI's 30 s write budget (src/cli-call.js), so a stalled mount answers «notOnDisk» in time, never «no answer»
  /** THE STORE'S SAVE GOES THROUGH THE STORE WRITER (lane lg-store-writes, B-0248 U5): task-groups.json (every group's record,
   *  its backlog and Activity log, pretty-printed) was written whole — temp + rename — on the main thread at every progress
   *  note, bind and update (6.6 s of holds in five hours on the production hub, 3.1 s the longest). Now its bytes are handed
   *  to the writer by name, made when the write is due (a burst of notes is one write), as an ACT (rank 0 + durable(): an
   *  agent's note and a person's edit are the writer's next writes, and their routes answer once persisted() resolves). A
   *  BOOT save (a legacy migration, a migrated record) lands before the boot's migrations read the file: `{ boot: true }`. */
  _save({ boot = false, rule = null, word = '', how = null, under = null, meant = null } = {}) {   // the last five: what the book of decisions says beside the change (_decided)
    if (this._unread) return false; // HELD unread: task-groups.json is never written over (THE STORE HELD UNREAD)
    this._rev = (this._rev || 0) + 1;
    for (const t of Object.values(this._state.tasks)) if (TR.isTeam(t)) t.led = TEAM_RIGHTS.pruned(TR.kept(t.led, t.sessions), t.sessions);   // row B-5418: whichever road took the lead off the list, it leads no more; whichever took a right from a member, what hung on it is gone
    this._decided({ rule, word, how, under, meant });
    let landed = { ok: true, why: null };   // the census cure ((b)): a BOOT save answers its landing — its caller's failure branch reads it
    try {
      const W = this._writer();
      // an act is URGENT by the writer's own flag (the U4/U5 cure: no durable() asked here — the route that answers waits
      // through persisted())
      // the cure of the moved line's must 1 (主开发 2026-11-19 22:38Z): the bytes are made AT the write — so a write queued before
      // a hold was restored (a read again whose load threw) must never land the held, EMPTY store: the producer refuses while
      // held (EHELD, the hosts.js law) — the writer keeps it owed, and once the store reads again it writes the state READ
      W.dirty(this._file, { name: 'task-groups.write', rank: 0, urgent: !boot, ...this._firstLanding(), produce: () => { if (this._unread) throw Object.assign(new Error('task-groups.json is held (its read failed) — nothing is written over it until it reads'), { code: 'EHELD' }); return JSON.stringify(this._docForDisk(), null, 2); }, onWritten: (ok, e) => this._storeWritten(ok, e) });
      if (boot) { const r = W.flushSync([this._file]); const miss = r.deferred ? { why: 'the hub is stopping — its exit flush writes it next' } : r.left.find((x) => x.file === this._file); if (miss) landed = { ok: false, why: miss.why }; if (miss) console.warn(`[tasks] task-groups.json not on disk at the boot (${miss.why}) — kept in memory, the store writer retries`); }
    } catch (e) { landed = { ok: false, why: (e && (e.code || e.name)) || 'an error' }; console.warn(`[tasks] save failed: ${e.message}`); }
    // Keep every context folder's generated TASK.md in lockstep with the
    // store (content-compare guard makes this a no-op for unchanged tasks)
    for (const t of Object.values(this._state.tasks)) this._syncTaskMd(t);
    return landed;
  }

  /** THE FIRST LANDING's options (r3616): {exclusive: true} once after a start that found no file; {exclusive: false} once after the
   *  lift of an appeared hold (the writer's mark of it cleared); else {} */
  _firstLanding() { return this._mark.options(); }   // the mark's ONE owner: src/store-read-hold.js landingMark (r5778 should 3)
  /** the first landing met a file that APPEARED since the start found none (EEXIST): HELD «appeared» — never written over, said once
   *  (its own notice words), read again off the loop; the lift adopts it. The act whose write met it is told by the held code (the
   *  routes' landing answers: answerOnDisk, task-groups-wiring's onDisk) */
  _appeared() { this._mark.appeared(); this._holdUnread({ code: 'appeared', why: 'found after this start found none' }, this._file); }
  /** a store write's outcome (the writer's onWritten): a failure said once until one lands */
  _storeWritten(ok, e) {
    if (ok && this._linesIn.length) { const went = new Set(this._linesIn); this._linesIn = []; this._lines = this._lines.filter((l) => !went.has(l)); this._ride.went([...went]); }   // they are on the disk with what they say: the book's now
    if (!ok && e && e.code === 'EEXIST') { this._appeared(); return; }
    if (!ok && e && e.code === 'EFOLDER') { if (!this._storeOwedSaid) { this._storeOwedSaid = true; console.warn('[tasks] task-groups.json not written: its folder is not the folder this start read (another drive or share is mounted there?) — kept in memory, written once that folder is back'); } return; }   // B-574d: the writer holds the folder; every act is answered «not kept» by its landing
    if (!ok && e && e.code === 'EDROPPED') return;   // r12667 R2 (a): a DROP is owed again (the writer says it) — never a failure line, never the failure's one saying spent
    if (!ok) { if (!this._storeOwedSaid) { this._storeOwedSaid = true; console.warn(`[tasks] task-groups.json not written: ${(e && (e.code || e.name)) || 'an error'} — kept in memory, the store writer retries`); } return; }
    if (this._storeOwedSaid) { this._storeOwedSaid = false; console.warn('[tasks] task-groups.json is on disk again'); }
  }

  // ── Context folder: generated TASK.md + injection payload (P2) ──

  // lane agent-context-owner-facts (B-7960 a): every time this store renders for an agent goes through THE formatter in
  // the owner's zone, named (`2026-10-20 16:16 PT` — src/when-words.js; the instance's zone: src/server/owner-facts.js).
  // `now` drops today's date — passed ONLY by the injection, whose head states that day (OF.zoneSentence); TASK.md (a
  // file read on later days), `show` and the update block keep every date.
  _tsShort(ms, now = null) { return OF.when(ms, { now }); }

  // cap = how many Activity-log entries to include (TASK.md keeps 50).
  // cap = 0 omits the log entirely (renderContext appends its own budgeted log
  // section LAST instead — see the truncation note there).
  renderTaskMd(t, cap = 50, { now = null } = {}) {
    const ts = (ms) => this._tsShort(ms, now);
    const lines = [
      `# ${agentLine(t.title)}`,
      '',
      `- Task ID: ${t.id}`,
      `- Updated: ${ts(t.updatedAt)}`,
    ];
    // lane task-group-context: the objective IS the group's standing instructions — the ONE home of its rules, told
    // verbatim to every member whatever its folder (study 3 C4: one rule in three drifting copies)
    lines.push('', '## Objective — the group\'s standing rules', '', agentBlock(t.objective?.trim()) || '_(not set yet)_');
    // the full renderings (TASK.md) list the Context table's rows, one line each (no contents — the injection tells
    // them at their chosen depth); verify r5 F2 (lane peer-census): a path is a manager agent's words too — a piece
    if (cap > 0) {
      const rows = this._ctxRows(t);
      if (rows.length) {
        lines.push('', '## Context', '');
        const res = this._res(t);
        rows.forEach((r, i) => lines.push(this._rowHead(r, res[i], { full: true })));
      }
    }
    // Backlog rides in the FULL renderings only (TASK.md / show) — the
    // injection payload (cap 0) deliberately omits it (user directive 2.122.0:
    // don't dump the backlog every hook; renderContext adds only a summary of
    // items THIS session parked + a one-line query pointer).
    // Listed in sortBacklog order (priority high → normal → low, newest first
    // within a priority); `!` = high, `↓` = low after the id.
    const openBl = sortBacklog((t.backlog || []).filter((b) => b.status === 'open'));
    if (cap > 0 && openBl.length) {
      lines.push('', '## Backlog  _(parked — deferred decisions / future work, NOT immediate tasks; `!` high · `↓` low)_', '');
      for (const b of openBl) {
        // markedText: the marker, then the text — a text that itself begins "! "/"↓ " is backslash-escaped
        lines.push(`- [${b.id || '?'}] ${markedText({ priority: b.priority, text: agentLine(b.text) })}${b.claimedBy?.length ? `  _(claimed by ${b.claimedBy.join(', ')})_` : '  _(unclaimed)_'}`);
        if (b.detail) for (const dl of agentBlock(b.detail).split('\n')) lines.push(`  > ${dl}`);
      }
    }
    const total = (t.progress || []).length;
    const prog = cap > 0 ? (t.progress || []).slice(-cap) : [];
    if (prog.length) {
      lines.push('', '## Activity log', '');
      if (total > cap) lines.push(`_(showing the last ${cap} of ${total} entries — run \`vibespace-task show\` or read this file for the rest)_`, '');
      for (const p of prog) {
        lines.push(`- ${ts(p.at)} ${agentLine(p.note)}${p.session ? ` _(${p.session})_` : ''}`);
        if (p.detail) for (const dl of agentBlock(p.detail).split('\n')) lines.push(`  > ${dl}`);
      }
    }
    lines.push('', '---', '_Generated by VibeSpace from the task store — do NOT edit (overwritten on every change). Update the task via the VibeSpace UI or the `vibespace-task` command._', '');
    return lines.join('\n');
  }

  /** Regenerate every context folder's TASK.md (content-compared no-op when
   *  unchanged; a folder skipped as shadowed retries here once its storage
   *  is back). */
  syncAllContextMd() {
    for (const t of Object.values(this._state.tasks)) this._syncTaskMd(t);
  }

  _syncTaskMd(t, w = null) {   // (`w`: the wait that this call ends)
    if (this._turn) return this._turnIs(null, () => this._syncTaskMd(t));
    // WHERE IT GOES, AND WHAT IT SAYS OF ITS ROWS, BY ANSWERS OF THIS MOMENT (`_mdOwed`: group → since when it is owed, when the looks of its place were `asked` for, and what is `out`; null = nobody can say now where it goes, or
    // `nowhere`: nothing stands there, and it is written once something does). The looks of the whole table are waited for once; behind that, those that its place depends on (a row that was edited meanwhile, a folder of long ago
    // that the table goes on to), and the first ones at a path that nobody ever had an answer for. Behind a wait for anything but its place, what is known of that place is judged anew: it may have moved meanwhile
    const owed = (this._mdOwed ||= new Map()), was = owed.get(t.id), m0 = this._mirror && this._mirror.get(t.id);
    if (was && was.out && was !== w) return;   // (its looks are out: what changed since is asked for behind them)
    const asked = (w && w.asked) || Date.now(), since = Math.min(asked, was && !was.nowhere ? was.since : (m0 && m0.since) || asked), now = this.notesNow(t, asked), place = (w && now.out) || [], out = !w ? now.all || [] : place.length ? place : now.first || [];
    if (out.length) {
      const n = { since, asked: place.length ? asked : 0, out: place.length ? Promise.race(out) : Promise.all(out) }; owed.set(t.id, n);
      n.out.then(() => { if (owed.get(t.id) !== n) return; if (this._has(t.id)) this._syncTaskMd(this._state.tasks[t.id], n); else owed.delete(t.id); });
      return;
    }
    if (now.out) { owed.set(t.id, { since, out: null }); this._owedLater(); } else if (now.all && !now.dir) owed.set(t.id, { since, out: null, nowhere: true }); else owed.delete(t.id);
    const ctxDir = now.out ? null : now.dir;   // the 'notes' row's folder (lane task-group-context)
    if (!ctxDir) return this._mirrorLeave(t.id);
    // A context folder living on a storage that is currently DISCONNECTED:
    // writing would recreate the tree on the bare mount point (stranded,
    // and the reconnect then fails "not empty" — real OneDrive incident).
    // Skip; the next syncAllContextMd after the mount comes back writes it.
    const shadow = now.shadow;
    if (shadow) {
      if (!(this._shadowWarned ||= new Set()).has(t.id)) {
        this._shadowWarned.add(t.id);
        console.warn(`[tasks] TASK.md for ${t.id} skipped: ${ctxDir} is on storage ${shadow.id || '?'}, which is not connected`);
        global.__vsEvent?.('ctx-md-skipped-shadowed');
      }
      return;
    }
    this._shadowWarned?.delete(t.id);
    // B-afc4: a context folder under a BLOCKED mount (the liveness probe: slow / wedged / dead) is skipped the same way —
    // the write would hang inside the dead FUSE. The next syncAllContextMd after it answers writes it.
    if (DOOR.blocked(ctxDir)) {
      if (!(this._blockWarned ||= new Set()).has(t.id)) {
        this._blockWarned.add(t.id);
        console.warn(`[tasks] TASK.md for ${t.id} skipped: ${ctxDir} is on a storage that is not answering`);
      }
      return;
    }
    this._blockWarned?.delete(t.id);
    let content;
    try { content = this.renderTaskMd(t); } catch { return; }
    const m = this._mirror.get(t.id);
    if (this._lastMd.get(t.id) === content && !(m && (m.inflight || m.want))) return;
    this._queueMirror(t.id, ctxDir, content);
  }

  /** every TASK.md that waits for its place, where no look is out for it */
  _owedNow() { for (const [id, w] of [...(this._mdOwed || [])]) if (!this._has(id)) this._mdOwed.delete(id); else if (!w.out) this._syncTaskMd(this._state.tasks[id]); }
  /** …asked for again half a minute later (a disk that gives no answer lands none that would bring it back) */
  _owedLater() { if (this._mdLater) return; this._mdLater = setTimeout(() => { this._mdLater = null; this._owedNow(); }, MIRROR_RETRY_MS); this._mdLater.unref?.(); }
  /** a copy that waits for its next try is given up: where it was to go is no place any more, or nobody can say */
  _mirrorLeave(id) { const m = this._mirror && this._mirror.get(id); if (!m) return; clearTimeout(m.retry); m.retry = null; m.want = null; if (!m.inflight) this._mirror.delete(id); }
  /** a write that failed is tried again half a minute later, as any other: where it goes is asked anew (it had made a folder again that somebody moved meanwhile, or written to the one that a changed row pointed at before) */
  _mirrorAgain(id) {
    const m = this._mirror.get(id); if (!m) return;
    m.retry = setTimeout(() => { m.retry = null; this._mirrorNext(id); }, MIRROR_RETRY_MS); m.retry.unref?.();
  }
  /** …and so is one that waited behind a write that took long */
  _mirrorNext(id) {
    const m = this._mirror.get(id); if (!m) return;
    if (this._has(id)) this._syncTaskMd(this._state.tasks[id]); else this._mirrorLeave(id); if (m.want && !m.inflight && !m.retry && this._mirror.get(id) === m) this._mirrorAgain(id);
  }

  /** lane cli-call-timeouts: queue the group's TASK.md (the newest content wins) — never a write on the caller's turn */
  _queueMirror(id, contextDir, content) {
    const m = this._mirror.get(id) || { want: null, inflight: false, since: 0, startedAt: 0, failedAt: 0, why: '', retry: null };
    m.want = { dir: contextDir, content };
    if (!m.since) m.since = Date.now();
    this._mirror.set(id, m);
    if (!m.inflight) this._runMirror(id);
  }

  /** the fs the mirror writes through: SafeFs's ops (a worker, a deadline) or fs.promises — each op bounded */
  _mirrorIo() {
    const sf = (() => { try { return this._mirrorFs(); } catch { return null; } })();
    const bound = (p) => new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(Object.assign(new Error('the shared folder did not answer in ' + this._mirrorBoundMs + ' ms'), { code: 'MIRROR_TIMEOUT' })), this._mirrorBoundMs);
      timer.unref?.();
      Promise.resolve(p).then((v) => { clearTimeout(timer); resolve(v); }, (e) => { clearTimeout(timer); reject(e); });
    });
    const o = { timeoutMs: this._mirrorBoundMs };
    if (sf && typeof sf.call === 'function') return {
      mkdir: (p) => bound(sf.call('mkdir', { path: p }, o)),
      read: (p) => bound(sf.call('readText', { path: p, maxSize: 4 << 20 }, o)).then((r) => (r && typeof r.content === 'string' ? r.content : null)),
      write: (p, c) => bound(sf.call('writeFile', { path: p, content: c }, o)),
      rename: (a, b) => bound(sf.call('rename', { oldPath: a, newPath: b }, o)),
    };
    const fsp = fs.promises;
    return {
      mkdir: (p) => bound(fsp.mkdir(p, { recursive: true })),
      read: (p) => bound(fsp.readFile(p, 'utf-8')),
      write: (p, c) => bound(fsp.writeFile(p, c)),
      rename: (a, b) => bound(fsp.rename(a, b)),
    };
  }

  /** write the queued TASK.md of one group; a failed / timed-out write keeps it queued and retries (backoff) */
  async _runMirror(id) {
    const m = this._mirror.get(id);
    if (!m || m.inflight || !m.want) return;
    if (m.retry) { clearTimeout(m.retry); m.retry = null; }
    const { dir: contextDir, content } = m.want;
    m.want = null; m.inflight = true; m.startedAt = Date.now();
    const io = this._mirrorIo();
    const dir = path.join(contextDir, '.vibespace');
    const file = path.join(dir, 'TASK.md');
    let ok = false; let why = '';
    try {
      await io.mkdir(dir);
      let cur = null;
      try { cur = await io.read(file); } catch { cur = null; }
      if (cur !== content) { const tmp = file + '.tmp'; await io.write(tmp, content); await io.rename(tmp, file); }
      ok = true;
    } catch (e) { why = e && (e.code === 'MIRROR_TIMEOUT' || e.safeFsTimeout) ? 'timeout' : e && e.code === 'storage-blocked' ? 'blocked' : 'error'; }
    m.inflight = false;
    const t = this._state.tasks[id];
    if (ok) {
      this._lastMd.set(id, content);
      m.failedAt = 0; m.why = '';
      if (!m.want) m.since = 0;
    } else {
      m.failedAt = Date.now(); m.why = why;
      if (!m.want) {   // nothing newer came: keep this copy for ONE retry timer (a change or syncAllContextMd before it retries at once)
        if (!t) { this._mirror.delete(id); return; }
        m.want = { dir: contextDir, content }; this._mirrorAgain(id); return;   // (where it goes is asked then, not judged now: in this moment the table may not know)
      }
      // a newer copy was queued while this one hung: it is tried now (the writes stay serialized, each one bounded)
    }
    if (m.want) this._mirrorNext(id);
    else if (!m.since) this._mirror.delete(id);
  }

  /** lane cli-call-timeouts: the group's mirror, as a fact a route can answer — null = current (nothing queued);
   *  { behind: true, since, why } once a write has been waiting longer than MIRROR_BOUND_MS or the last one failed */
  mirrorStateOf(id, now = Date.now()) {
    const m = this._mirror.get(id), w = this._mdOwed && this._mdOwed.get(id);
    if (w && !w.nowhere && now - w.since > this._mirrorBoundMs) return { behind: true, pending: true, since: w.since, why: 'slow' };   // (nobody could say yet where it goes)
    if (!m || !m.since) return null;
    const late = m.failedAt > 0 || (m.inflight && now - m.startedAt > this._mirrorBoundMs);
    return { behind: !!late, pending: true, since: m.since, why: m.why || (late ? 'slow' : '') };
  }

  /** every queued mirror write landed or gave up (tests; a clean shutdown) */
  async mirrorIdle(maxMs = 30000) {
    const until = Date.now() + maxMs;
    while (Date.now() < until && ([...this._mirror.values()].some((m) => m.inflight || (m.want && !m.retry)) || [...(this._mdOwed || new Map()).values()].some((w) => w.out))) await new Promise((r) => setTimeout(r, 5));
  }

  _listContextFiles(dir, cap = 100) {
    this._lastReadFrom = null;
    if (SP.storageRootOf(dir)) {
      const f = this._facts.get('contextFiles', { path: dir, cap });
      // line 834's follow (主开发 r3809): a storage listing is as old as the READ that gave it — when that read began, never when it is taken
      if (f.ok) { this._lastReadFrom = typeof this._facts.askedAt === 'function' ? this._facts.askedAt('contextFiles', { path: dir, cap }) : null; return Array.isArray(f.result) ? f.result : []; }
      if (f.pending || readerDownWhy(f)) { this._lastUnknown = f.pending ? 'pending' : readerDownWhy(f); return null; }   // B-422c: UNKNOWN, never []
      return [];
    }
    if (this._beside()) { this._lastUnknown = 'pending'; return null; }
    const out = [];
    const walk = (d, rel, depth) => {
      if (out.length >= cap || depth > 4) return;
      let entries = [];
      try { entries = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
      for (const e of entries.sort((a, b) => a.name.localeCompare(b.name))) {
        if (out.length >= cap) return;
        if (e.name === '.vibespace' || e.name === '.git' || e.name === 'node_modules') continue;
        const p = path.join(d, e.name);
        const r = rel ? rel + '/' + e.name : e.name;
        if (e.isDirectory()) walk(p, r, depth + 1);
        else {
          let st; try { st = fs.statSync(p); } catch { continue; }
          out.push({ path: r, size: st.size, mtime: st.mtimeMs });
        }
      }
    };
    walk(dir, '', 0);
    return out;
  }

  // Cheap content signature of a context folder — path:size:mtime of each
  // indexed file. Detects USER-written changes (files added / edited / removed
  // in contextDir, OUTSIDE the task store, which therefore don't bump
  // updatedAt) so the next agent turn re-injects the group. Ignores .vibespace/
  // (program-managed) since _listContextFiles skips it. TTL-cached: this runs
  // on EVERY prompt for every belonged group — without the cache a big context
  // dir would put a recursive dir walk on the hook's 3s-timeout path.
  // NO CALLER IN src/ (row B-422c's line 834 rounds, 主开发 r3771 / r3809): it stays as the suites' door to the LEGACY, notes-relative
  // signature that renderContextDiff still parses — test-context-diff (the escaped «|») and test-peer-text-census build it here
  contextDirSignature(dir) {
    if (!dir) return '';
    if (!this._sigCache) this._sigCache = new Map();
    const hit = this._sigCache.get(dir);
    if (hit && Date.now() - hit.at < 4000) return hit.sig;
    // Path is escaped (% then |) so renderContextDiff can parse entries back
    // out of the joined string — a raw '|' in a filename would shear the entry.
    const listed = this._listContextFiles(dir, 200);
    if (listed == null) return hit ? hit.sig : '';   // B-422c: a listing not read now keeps the last signature, never an empty one
    const sig = listed
      .map((f) => `${f.path.replace(/%/g, '%25').replace(/\|/g, '%7C')}:${f.size}:${Math.round(f.mtime || 0)}`)
      .join('|');
    this._sigCache.set(dir, { sig, at: Date.now() });
    return sig;
  }

  // ── THE CONTEXT TABLE (lane task-group-context, POC v2.2 + the owner's fourth level) ──
  // ONE ordered list of rows replaces folders[] + contextDir (src/task-context.js has the rules). Every row is told
  // with its path + note, at the depth the group chose (只说明 · 文件名 · 文件名 + 关键文件内容 · 内容), in table order,
  // within ONE byte budget: a row that does not fit steps DOWN a level and its line says so — a shared file is never
  // silently reduced to a name (study 3 C2). Referenced groups' shareable rows come last.

  _ctxRows(t) { return Array.isArray(t && t.ctx) ? t.ctx : []; }
  _groupOf(tOrId) { return typeof tOrId === 'string' ? this._state.tasks[tOrId] || null : tOrId || null; }

  // (abs) → 'dir' | 'file' | 'missing' | 'blocked' — the mount door is asked BEFORE the stat (B-afc4)
  _kindOf(abs) {
    if (typeof abs !== 'string' || !path.isAbsolute(abs)) return 'missing';
    if (DOOR.blocked(abs)) return 'blocked';
    if (SP.storageRootOf(abs)) {
      const f = this._facts.get('stat', { path: abs }), why = this._noteRead(abs, f);   // B-422c: what this read is, kept for the words
      if (f.pending) return 'reading';
      if (f.ok) return f.result.isDirectory ? 'dir' : f.result.isFile ? 'file' : 'missing';
      if (why) return 'reading';   // B-422c: the reader refused — not read now, never «not answering»
      return f.code === 'ENOENT' || f.code === 'ENOTDIR' ? 'missing' : 'blocked';
    }
    if (this._beside()) return 'reading';
    try { const st = fs.statSync(abs); return st.isDirectory() ? 'dir' : st.isFile() ? 'file' : 'missing'; } catch { return 'missing'; }
  }

  /** THE LAW OF A TURN (主开发 r18331, by construction since r18386): while a hook's answer is composed (`fn`: the route, one step of the loop), nothing of a Context table is asked of a disk on the main thread. `_turn` is that
   *  turn's own knowledge, by path: the lists, sizes and texts that its groups' signatures were read with (_adoptFact; the newer of two), and each table laid once over the last answers (_res), as it is asked for: so a group that joined, a row
   *  that was edited and an answer that was dropped while the turn waited need no word of their own. What is not in it counts as not read. Without an off-thread reader there is no such turn: all is read here, as it always was */
  inTurn(fn) { return this._turnIs(this._sigReader() ? new Map() : null, fn); }
  _turnIs(turn, fn) { const was = this._turn, teller = this._tellTo; this._turn = turn; this._tellTo = null; try { return fn(); } finally { this._turn = was; this._tellTo = teller; } }   // (null = as at any other moment: what a turn makes for others, a page's row of a group or a TASK.md, says nothing of what THIS turn did not read)
  /** WHO IS TOLD (`keys`: the names it goes by), FOR WHAT IS LEFT OF THIS TURN (row B-5418, src/team-material.js): of a team, a member is told what was chosen for it: the text, the snapshot, the changes and the signature are all of the same rows then. Called behind the
   *  turn's read, which is the group's own and reads all of it for everybody; what a turn makes for others (_turnIs) is made whole */
  tellTo(...keys) { this._tellTo = keys.length ? keys : null; }
  _choiceOf(t, keys = this._tellTo) { return keys && TR.isTeam(t) ? TR.toldHere(t.led, t.sessions, keys) : null; }
  _whole(fn) { const teller = this._tellTo; this._tellTo = null; try { return fn(); } finally { this._tellTo = teller; } }
  /** …is that one told nothing of this group by itself */
  toldNothing(tOrId, ...keys) { const c = this._choiceOf(this._groupOf(tOrId), keys); return !!c && !!c.off; }
  /** …the mark of the choice, for the signature that it keeps of what it was told ('' = all of it) */
  choiceMark(tOrId) { return MATERIAL.markOf(this._choiceOf(this._groupOf(tOrId))); }
  /** …and the rows a choice picks from: the whole table with what comes from other groups, as it stands now */
  materialOf(tOrId) { const t = this._groupOf(tOrId); return t ? this._whole(() => MATERIAL.choices(this._toldRows(t))) : []; }
  /** …and outside of a turn too (主开发 r18386): where a reader stands beside the main thread, no disk is asked here for anything of a Context table, whoever asks */
  _beside() { return !!this._sigReader(); }
  /** WHERE A GROUP'S NOTES FOLDER IS BY ANSWERS OF THIS MOMENT, for who WRITES there: its TASK.md, the copies on other machines (主开发 r18386). The table's own answers may be a day old, and what goes by them makes a folder anew that
   *  somebody moved since. So only what was answered since `asked` counts, or in the four seconds before it; an older answer says nothing, also where a look behind it failed (its disk did not answer). A storage is asked by its own
   *  facts beside: both count, or the one goes by the other's of long ago. What was read while the storage of a path was away is no answer (_away), and a path that nobody can ask now, and that has no better last word than «not there», is as
   *  unknown as one that was never read: a relative row over it would go on to another folder of its name (主开发 r18456). → { dir, shadow: the storage of that folder that is not connected, or null } (dir null = no such row, one of
   *  another machine, or nothing stands there), or { out } = nobody can say yet: the looks that are out (each is given up after five seconds), none = nor will anybody by waiting: the disk gives no answer now;
   *  `all` = those of the whole table, `first` = those of them at a path that never had an answer. A rooted row's place is its own path, whoever answers */
  notesNow(tOrId, asked = Date.now()) {
    const t = this._groupOf(tOrId), rows = t ? this._ctxRows(t) : [], i = notesAt(rows), looks = new Set(), never = new Set();
    if (i < 0) return { dir: null };
    const is = (dir, more) => ({ dir, shadow: dir ? this._shadowOf(dir) : null, ...more }); if (!this._beside()) return is(this.contextDirOf(t));
    const rooted = ROOTED_ROW(rows[i].path), from = asked - this._seen.ttlMs, now = Date.now(), fresh = (at) => at > from && at <= now;
    const old = (a) => {
      const stored = !!SP.storageRootOf(a), q = { path: a }; this._seenOf(a); if (stored) this._facts.get('stat', q);
      const at = this._seen.readAt('stat', a), too = stored ? this._facts.readAt('stat', q) : at;
      if (fresh(at) && fresh(too)) { const off = this._away(a); if (off || !(this._seen.bare('stat', a) || (stored && this._facts.bare('stat', q)))) return off; }   // (…and where the storage is back, it is being asked anew)
      for (const l of [this._seen.reading('stat', a), stored && this._facts.reading('stat', q)]) if (l) { looks.add(l); if (!at || !too) never.add(l); }
      return true;
    };
    const res = this._resOff(rows, (a) => this._seenOf(a), old), x = res[i], all = [...looks], first = [...never]; if (x.kind === 'remote') return { dir: null };
    if (rooted ? x.kind === 'reading' && all.length : x.no || x.kind === 'reading' || x.kind === 'blocked') return { out: all, all, first };
    return is(TC.notesDir(rows, res), { all, first });
  }
  /** the last answer for a path, as `_resOff` takes one (null = none yet); it is asked again behind it once it is four seconds old */
  _seenOf(abs) { const k = this._seen.kind(abs); return k === 'reading' ? null : k === 'refused' ? { kind: 'missing', no: true } : k === 'blocked' ? { kind: 'missing', down: true } : { kind: k }; }
  /** the storage that `p` lies on where it is not connected, or null; the mounts are read once for all that one step of the loop asks */
  _shadowOf(p) { const step = (this._mountsNow ||= (queueMicrotask(() => { this._mountsNow = null; }), {})); try { return this._isPathShadowed(p, step) || null; } catch { return null; } }
  /** THE STORAGE OF A PATH IS AWAY (主开发 r18456): it is not connected, and what stands at its place is the bare folder, or it is one that nobody may ask now. What was read there meanwhile is no answer: it is not kept as what the
   *  path was, and counts for nobody who writes, also when the storage is back within the four seconds */
  _away(p) { return !!DOOR.blocked(p) || !!this._shadowOf(p); }
  /** …for who copies a folder, and asks it again before each write */
  storageAway(p) { return this._away(p); }
  /** what a path was by the last answer that could say, whichever reader had it: 1024 of them, or as many as are asked for; the oldest dropped first */
  _stands(abs, kind) { const m = (this._stood ||= new Map()); m.delete(abs); m.set(abs, kind); const most = Math.max(ROWS_KEPT, this._seen.size()); for (const k of m.keys()) { if (m.size <= most) break; m.delete(k); } }
  _ofTurn(what, at) { const h = this._turn && this._turn.get(`${what} ${at}`); return h ? h.v : null; }
  /** …of two answers for one path the newer, each thing for itself (a size may be newer than the text beside it) */
  _forTurn(what, at, v, read = 0) { const k = `${what} ${at}`, h = this._turn.get(k); if (!h || h.read <= read) this._turn.set(k, { v, read }); return v; }

  /** Where each row points (TC.resolveRows over the store's stat): [{ abs, kind, via }] in table order. Cached 4 s per
   *  table — membership asks it on every prompt of every session. `rows` = resolve these instead (a probe). In a turn: over the last answers. Outside of one, for the list of all groups, the page and the copies: over the last
   *  answer of each path (`_seen`), which is asked again behind it once it is four seconds old */
  _res(t, rows = null) {
    const list = rows || this._ctxRows(t);
    if (!list.length) return [];
    const key = this._resKey(list);
    if (this._turn) return this._ofTurn('table', key) || this._forTurn('table', key, this._resOff(list, (a) => this._lastOf(a)));
    if (!this._resCache) this._resCache = new Map();
    const hit = this._resCache.get(key);
    if (at4s(hit)) return hit.res.map((x) => (x.abs && x.kind !== 'remote' && DOOR.blocked(x.abs) ? { ...x, kind: 'blocked', unread: false } : x));   // (its mount may have closed within the four seconds: 主开发 r18331)
    const res = this._beside() ? this._resOff(list, (a) => this._seenOf(a)) : TC.resolveRows(list, { home: this._home, kindOf: (a) => this._kindOf(a) });
    // THE CACHE HOLDS WHAT THE STORE HAS (lane groups-sweep-on-change commit 2, 主开发's cliff 2026-11-11): a fixed 256
    // cleared whole, so past 256 groups with Context rows every membership ask re-statted every row of every group
    // (260 groups: ~780 stats an ask) — its bound grows with the store's groups (+ room for a render's probes)
    if (this._resCache.size > Math.max(256, 2 * Object.keys(this._state.tasks || {}).length + 64)) this._resCache.clear();
    this._resCache.set(key, { res, at: Date.now() });
    return res;
  }

  _resKey(list) { return JSON.stringify(list.map((r) => (r.ref ? '@' + r.ref : [r.path, deepOf(r.tell)]))); }   // (how far a row asks says whether it meets a refusal: _resOff)

  /** an answer that moves a row, or a first one that failed: the tables are laid anew at the next ask, the pages hear of the groups it changed (`onSeen`), and a TASK.md that waited for it is written */
  _seenMoved() {
    if (this._resCache) this._resCache.clear();
    if (this._seenTimer) return;
    this._seenTimer = setImmediate(() => {
      this._seenTimer = null; try { this._onSeen(); } catch { }
      this._owedNow();
    });
    if (typeof this._seenTimer.unref === 'function') this._seenTimer.unref();
  }

  /** «STILL READING» NEVER READS AS MEMBER (cure r1, the readers' MUST 2): a RELATIVE discover row resolves against the
   *  previous row's folder (`prev`), then the group's first DIR (`first`), then home — the first that EXISTS. While a base it
   *  could use, or the candidate it stopped at, is still being read, the release might have answered another folder (the
   *  home candidate is the wide one), so the row admits NOTHING until its facts are read: under-include only, flagged.
   *  `exact` (row B-96a4, _doubtRes): a row that found its folder under `prev` never asked `first`, so an unknown `first` has no say in it. The
   *  living answer keeps the wider caution: there it lasts for one read, here for as long as a mount does not answer. */
  _memberUnderInclude(list, res, exact = false, every = false, dark = null) {
    const why = (x) => (dark && x.abs && dark.has(x.abs) ? 'blocked' : 'reading');   // (`dark`: the places that give no answer now and never gave one: a row over one of them waits for no read, so it says so; 主开发 r18413)
    let firstUnknown = null;   // `first` = the first rooted row that is a dir: a rooted row still being read before it could be it
    for (let i = 0; i < list.length; i++) {
      const r = list[i], x = res[i];
      if (!r || r.ref || typeof r.path !== 'string' || !ROOTED_ROW(r.path) || TC.isRemote(r.path)) continue;
      if (x && x.kind === 'dir') break;
      if (x && x.kind === 'reading') { firstUnknown = why(x); break; }
    }
    let prevUnknown = null;     // `prev` = the nearest earlier row that resolved to a dir / a file: still being read ⇒ unknown
    const baseUnknown = (x) => prevUnknown || (exact && x && x.via === 'prev' ? null : firstUnknown);
    for (let i = 0; i < list.length; i++) {
      const r = list[i], x = res[i];
      if (!r || r.ref || typeof r.path !== 'string' || TC.isRemote(r.path)) continue;
      if (!ROOTED_ROW(r.path) && ((every && baseUnknown(x)) || (Array.isArray(r.tags) && r.tags.includes('discover') && (baseUnknown(x) || !x || x.kind === 'reading' && !every)))) {
        res[i] = baseUnknown(x) === 'blocked' ? { abs: null, kind: 'blocked', via: null } : { abs: null, kind: 'reading', via: null, unread: true };
      }
      const y = res[i];
      // THE CARRY (cure r2, the coordinator's law): «unknown» is carried forward by every row resolved over it — a relative
      // row of ANY tag resolved while a base above it was unknown resolved against the wrong one, so its folder (the next
      // `prev`) is unknown too, whatever it answered. Only a ROOTED row that was itself read, or a relative row resolved
      // while nothing above it was unknown, clears it (a missing / blocked row moves no `prev` and clears nothing).
      if (y && y.kind === 'reading') prevUnknown = why(y);
      else if (!ROOTED_ROW(r.path) && baseUnknown(x)) prevUnknown = baseUnknown(x);
      else if (y && (y.kind === 'dir' || y.kind === 'file')) prevUnknown = null;
    }
  }

  /** The old folders[], derived: every 'discover' row's folder [{ path, recursive: true }] (membership by cwd). */
  foldersOf(tOrId) { const t = this._groupOf(tOrId); return t ? TC.discoverFolders(this._ctxRows(t), this._memberRes(t)) : []; }
  /** B-06de: the folder rows FOR MEMBERSHIP, machine-scoped ({path, recursive, host}: a hub row, or `host::/path` another machine's) */
  memberFoldersOf(tOrId) { const t = this._groupOf(tOrId); return t ? memberFolders(this._ctxRows(t), this._memberRes(t)) : []; }
  /** B-55dc: a row's kind FOR MEMBERSHIP — _kindOf's answer with no file call: the door, a STORAGE row's SafeFs fact (as
   *  _kindOf), else the last off-loop read of this path ('reading' before its first one lands). */
  _memberKindOf(abs) {
    if (typeof abs !== 'string' || !path.isAbsolute(abs)) return 'missing';
    if (DOOR.blocked(abs) || SP.storageRootOf(abs)) return this._kindOf(abs);   // neither reaches a sync call there
    return this._mfacts.kind(abs);
  }
  /** _res for membership: the same TC.resolveRows over _memberKindOf, kept 4 s per table AND per landed fact (a read that
   *  lands re-derives at the next ask) — a separate cache, so a render's resolution (its own stat) never mixes in */
  _memberRes(t) {
    const list = this._ctxRows(t);
    if (!list.length) return [];
    const key = this._resKey(list), gen = this._mfacts.gen(), now = Date.now();
    if (!this._mresCache) this._mresCache = new Map();
    const hit = this._mresCache.get(key);
    if (hit && hit.gen === gen && now - hit.at < 4000) return hit.res;
    // a group with no RELATIVE discover row needs no file fact at all: its rooted rows match by their string (a dir, a
    // missing path and «reading» answer alike for a cwd — a file holds none), so none is read (cure r1, the readers' should)
    const rel = list.some((r) => r && Array.isArray(r.tags) && r.tags.includes('discover') && typeof r.path === 'string' && !ROOTED_ROW(r.path));
    const res = TC.resolveRows(list, { home: this._home, kindOf: rel ? (a) => this._memberKindOf(a) : () => 'reading' });
    if (rel) this._memberUnderInclude(list, res);
    if (this._mresCache.size > Math.max(256, 2 * Object.keys(this._state.tasks || {}).length + 64)) this._mresCache.clear();
    this._mresCache.set(key, { res, at: now, gen });
    return res;
  }
  /** The old contextDir, derived: the 'notes' row's absolute folder or null (the .vibespace/TASK.md mirror lives there). */
  contextDirOf(tOrId) { const t = this._groupOf(tOrId); return t ? TC.notesDir(this._ctxRows(t), this._res(t)) : null; }
  /** …as this turn's text may name it: not to a member that its row is not told to (row B-5418) */
  _notesTold(t) { return this._choiceOf(t) && !this._toldRows(t).some((it) => !it.from && (it.row.tags || []).includes('notes')) ? null : this.contextDirOf(t); }

  // a row's stat, behind the mount door (B-afc4: a blocked mount is answered, never read) — null when blocked / gone
  _stat(abs) {
    if (DOOR.blocked(abs)) return null;
    const own = this._ofTurn('size', abs); if (own) return own;
    if (SP.storageRootOf(abs)) { const f = this._facts.get('stat', { path: abs }); this._noteRead(abs, f); return f.ok ? { size: f.result.size, mtimeMs: f.result.mtimeMs, isDirectory: () => !!f.result.isDirectory, isFile: () => !!f.result.isFile } : null; }
    if (this._beside()) return null;
    try { return fs.statSync(abs); } catch { return null; }
  }
  // B-422c: a storage path NOT READ NOW (its fact pending, or refused by the reader) → its why ('pending' | 'restarting' | 'slow'),
  // else null — what the readers above RECORDED from the fact they read (no second read, nothing asked of the mount here)
  _notReadOf(abs) { return (this._notReadWhy && this._notReadWhy.get(abs)) || (this._beside() ? 'pending' : null); }
  _noteRead(abs, f) {
    const why = f.pending ? 'pending' : readerDownWhy(f);
    if (!this._notReadWhy) this._notReadWhy = new Map();
    if (why) { if (this._notReadWhy.size > 512) this._notReadWhy.clear(); this._notReadWhy.set(abs, why); } else this._notReadWhy.delete(abs);
    return why;
  }

  // a listed folder's files, path order (≤ WALK_DEPTH deep, ≤ WALK_CAP; `over` = more were there) — cached 4 s per folder;
  // a folder on a blocked mount lists nothing (asked BEFORE the walk)
  _walk(dir, { fresh = false } = {}) {
    if (DOOR.blocked(dir)) return { files: [], over: false };
    const own = this._ofTurn('list', dir); if (own) return own;
    if (!this._walkCache) this._walkCache = new Map();
    const hit = this._walkCache.get(dir);
    if (hit && !fresh && Date.now() - hit.at < 4000) return hit.w;
    const files = this._listContextFiles(dir, WALK_CAP + 1);
    // B-422c (r3507 hold 1): a listing NOT READ NOW is never cached as empty — the LAST READ one is kept, marked with its why and its age
    // line 834's round (主开发 r3771): the storage facts' landing clears the walk's cache, and a refusal replacing a listing IS such a
    // landing — so the last listing read is taken from _lastGood, which that clear never reaches
    const kept = (this._lastGood && this._lastGood.get(dir)) || hit;   // the newest READ listing, stamped with its read's own time
    if (files == null) return { ...(kept ? kept.w : { files: [], over: false }), reading: true, notRead: this._lastUnknown || 'pending', readAt: kept ? kept.at : null };
    const w = { files: files.slice(0, WALK_CAP), over: files.length > WALK_CAP };
    if (this._walkCache.size > 256) this._walkCache.clear();
    const at = Date.now();
    this._walkCache.set(dir, { w, read: this._lastReadFrom, at });   // (a storage's fact may be an old one: never taken for newer than what a turn read since)
    this._keepGood(dir, w, this._lastReadFrom != null ? this._lastReadFrom : at);
    return w;
  }
  /** row B-422c (line 834's round, 主开发 r3771): a folder's LAST GOOD listing and when it was read — written wherever the walk's cache
   *  is set from a read, never cleared by the facts' landing (src/storage-facts.js onLanded), so a refused read can say what was read
   *  last and how long ago. Bounded: KEPT_GOOD_MAX folders, the oldest dropped first; a NEWER read replaces its folder's (an older one,
   *  adopted late from a signature hit, is dropped — line 834's follow). `at` is the read's own time: when its answer came, for one that a turn's
   *  signature made; when it began, for a storage's kept answer; the moment itself, for a walk on the main thread. */
  _keepGood(dir, w, at) {
    if (!this._lastGood) this._lastGood = new Map();
    const had = this._lastGood.get(dir);
    if (had && had.at > at) return;   // line 834's follow: a signature hit adopted late never puts an OLDER listing back over a newer one
    this._lastGood.delete(dir);
    if (this._lastGood.size >= KEPT_GOOD_MAX) this._lastGood.delete(this._lastGood.keys().next().value);
    this._lastGood.set(dir, { w, at });
  }

  // a told file's text: { text, size, binary, big } — never past READ_CAP (a bigger file is `big`, never read whole)
  _readText(abs) {
    const own = this._ofTurn('text', abs); if (own) return own;
    if (SP.storageRootOf(abs) && !DOOR.blocked(abs)) {
      const f = this._facts.get('textHead', { path: abs, cap: READ_CAP });
      if (f.ok) return f.result;
      const down = readerDownWhy(f);   // B-422c: the reader refused — reading (not read now), never blocked
      return { text: '', size: 0, binary: false, big: false, reading: !!f.pending || !!down, missing: f.code === 'ENOENT', blocked: !f.pending && !down && f.code !== 'ENOENT' };
    }
    if (this._beside()) return { text: '', size: 0, binary: false, big: false, reading: true };   // (its row steps down, as for any text that is not there to tell)
    const st = this._stat(abs);   // the mount door is asked there, BEFORE any read
    if (!st) return { text: '', size: 0, binary: false, big: false, blocked: DOOR.blocked(abs), missing: !DOOR.blocked(abs) };
    let fd = null;
    try {
      const size = st.size;
      if (size > READ_CAP) return { text: '', size, binary: false, big: true };
      fd = fs.openSync(abs, 'r');
      const b = Buffer.alloc(size);
      // r7308 (the short-read law, lane card-door-in-chat): read to the size asked at its start; short ⇒ «not read» (`reading`: the
      // Context plan says nothing of it) — never a cut file quoted as «contents below» beside its full size; the storage road's twin
      const n = readExactSync(fd, b, 0, size, 0);   // r7700: the hub's one counted reader
      if (n < size) return { text: '', size, binary: false, big: false, reading: true };
      const buf = b;
      if (buf.subarray(0, 8192).includes(0)) return { text: '', size, binary: true, big: false };
      return { text: buf.toString('utf-8'), size, binary: false, big: false };
    } catch { return { text: '', size: 0, binary: false, big: false, missing: true }; }
    finally { if (fd !== null) { try { fs.closeSync(fd); } catch { } } }
  }

  // `tasks.contextIndexBytes` as a number — the Context table's budget per group (absent ⇒ 10240; 0 = no table budget,
  // only the inline room the hook carries)
  contextIndexBytes() {
    let raw; try { raw = this._getSetting?.('tasks.contextIndexBytes'); } catch { raw = undefined; }
    const v = raw === undefined || raw === null || raw === '' ? NaN : Number(raw);
    return Number.isFinite(v) && v >= 0 ? Math.floor(v) : CONTEXT_BUDGET_BYTES;
  }

  // the rows a group's injection tells, in order: its own path rows, then each referenced group's shareable rows
  // (read-only here unless shared 可写) — [{ row, x (resolution), from (null | the referenced group), refNote }]
  _toldRows(t, o) { return MATERIAL.narrowed(this._tableRows(t, o), this._choiceOf(t)); }   // (row B-5418: less, where a member of a team is told that it is told less)
  _tableRows(t, { skipFrom = null, resOf = (g) => this._res(g) } = {}) {
    const own = this._ctxRows(t), res = resOf(t);
    const out = [];
    own.forEach((r, i) => { if (!r.ref) out.push({ row: r, x: res[i], from: null, k: r.path }); });
    for (const r of own) {
      if (!r.ref) continue;
      const g = this._state.tasks[r.ref];
      if (!g) { out.push({ row: r, x: { ref: true }, from: null, gone: true, k: '@' + r.ref }); continue; }
      const gr = this._ctxRows(g), gres = resOf(g);
      const shared = [];
      gr.forEach((sr, i) => { if (!sr.ref && TC.SHARES.includes(sr.share)) shared.push({ row: TC.sharedRows([sr])[0], x: gres[i], from: g, refNote: r.note, k: `@${g.id}:${sr.path}` }); });
      out.push({ row: r, x: { ref: true }, from: g, head: true, n: shared.length, k: '@' + r.ref });
      out.push(...shared);
    }
    // lane lg-group-parents U4: every ANCESTOR's rows marked 含子组 (TC.childRows) ride here READ-ONLY — nearest parent first,
    // one head each («inherited from the parent Task Group X»); an ancestor that marked none adds nothing. A row that points
    // where a row already told points (the group's own, a reference's, a nearer parent's) is told ONCE — the nearer one wins
    // (the U4 read, 4: never «you may edit it» and «read-only» for one path); `skipFrom` = a multi-group injection's own groups
    // (their rows are told as themselves — the U4 read, 5)
    const where = (it) => (it.x && it.x.abs ? 'abs:' + it.x.abs : 'path:' + (it.row && it.row.path));
    const told = new Set(out.filter((it) => !it.head && !it.gone && it.row && it.row.path).map(where));
    const toTeam = TR.isTeam(t);   // row B-5418: to a team EVERY row of the groups above it, ticked or not (the owner's point 1: it has the group's context)
    for (const aid of this.ancestorsOf([t.id])) {
      if (skipFrom && skipFrom.has(aid)) continue;
      const a = this._state.tasks[aid], ar = this._ctxRows(a);
      if (!ar.some((sr) => TC.ridesDown(sr, toTeam))) continue;
      const ares = resOf(a), rows = [];
      ar.forEach((sr, i) => {
        if (!TC.ridesDown(sr, toTeam)) return;
        const it = { row: { ...TC.childRows([sr], { toTeam })[0], fromParent: true }, x: ares[i], from: a, k: `^${a.id}:${sr.path}` };
        if (told.has(where(it))) return;
        told.add(where(it)); rows.push(it);
      });
      if (!rows.length) continue;
      out.push({ row: { parent: a.id }, x: { ref: true }, from: a, head: true, n: rows.length, k: '^' + a.id });
      out.push(...rows);
    }
    return out;
  }
  /** lane lg-group-parents (the U4 read, BLOCKER 1): does this group's injection tell ANY Context row — its own, or one a parent
   *  gives it (a child with no table of its own is still told its parents' 含子组 rows)? */
  _hasTold(t) {
    if (!t) return false; if (this._choiceOf(t)) return this._toldRows(t).length > 0;
    if (this._ctxRows(t).length) return true;
    return this.ancestorsOf([t.id]).some((aid) => this._ctxRows(this._state.tasks[aid]).some((r) => TC.ridesDown(r, TR.isTeam(t))));
  }
  /** lane lg-group-parents (the U4 read, MAJOR 2): every DESCENDANT of `id` (breadth-first, archived ones too) — a lineage move
   *  (a parent added / dropped / archived / removed) changes what each is told, so each one's content instant moves. */
  _descendantsOf(id) {
    const seen = new Set([id]), out = [], queue = [id];
    while (queue.length) for (const c of this.childrenOf(queue.shift())) if (!seen.has(c)) { seen.add(c); out.push(c); queue.push(c); }
    return out;
  }
  _touchDescendants(id, at) { const out = []; for (const d of this._descendantsOf(id)) { const g = this._state.tasks[d]; if (g) { g.contentUpdatedAt = Math.max(g.contentUpdatedAt || 0, at); out.push(d); } } return out; }   // the chain's cure (E): → the ids it touched (each named in the change notice)
  /** lane lg-group-parents U4: the standing instructions of every ANCESTOR (nearest first) — [{ id, title, objective }], only
   *  those that hold any (the owner's «继承自 X»). */
  inheritedRulesOf(tOrId, { skip = null } = {}) {
    const t = this._groupOf(tOrId);
    if (!t) return [];
    return this.ancestorsOf([t.id]).filter((aid) => !(skip && skip.has(aid))).map((aid) => this._state.tasks[aid]).filter((a) => a && String(a.objective || '').trim()).map((a) => ({ id: a.id, title: String(a.title || a.id), objective: String(a.objective).trim() }));
  }
  /** The inherited rules as the injection tells them: each ancestor's, bounded (INHERITED_RULE_MAX each, INHERITED_RULES_MAX in
   *  all — a parent's long text never evicts the child's own table); one past the bound is NAMED, never dropped silently. */
  _inheritedRuleLines(t, { skip = null, room = null, toldAbove = null } = {}) {
    // `skip`: a multi-group injection's own groups and the parents already told · `room`: ONE byte budget for the WHOLE injection
    // (the U4 read, 3 — a multi-group payload shares it; every heading and line counted) · `toldAbove`: the parents an earlier
    // group of the same injection told (named, never repeated)
    const R = room || { bytes: INHERITED_RULES_MAX };
    const list = this.inheritedRulesOf(t, { skip });
    const out = [], untold = [];
    const B = (s) => Buffer.byteLength(s, 'utf-8') + 1;
    const name = (a) => `"${agentLine(a.title)}" (${agentLine(a.id)})`;
    const names = (xs) => xs.slice(0, 5).map(name).join(', ') + (xs.length > 5 ? ` and ${xs.length - 5} more` : '');
    for (const a of list) {
      const head = `## Standing rules inherited from the parent Task Group ${name(a)}`;
      const body = agentBlock(a.objective);
      const left = R.bytes - B('') - B(head);
      if (left < 200) { untold.push(a); continue; }
      const cap = Math.min(INHERITED_RULE_MAX, left - 80);
      const bytes = Buffer.byteLength(body, 'utf-8');
      const text = bytes > cap ? Buffer.from(body, 'utf-8').subarray(0, cap).toString('utf-8').replace(/\uFFFD+$/, '') + ` … (the rest — ${bytes - cap} bytes — is cut here)` : body;
      out.push('', head, text);
      R.bytes -= B('') + B(head) + B(text);
    }
    if (untold.length) { const l = `- also inherits the standing rules of ${names(untold)} — not told here (no room left)`; out.push('', l); R.bytes -= B('') + B(l); }
    if (toldAbove && toldAbove.length) { const l = `- also inherits the standing rules of ${names(toldAbove)} (told above)`; out.push('', l); R.bytes -= B('') + B(l); }
    return out;
  }

  // the path an agent reads a row by: the notes row of a REMOTE session reads its live-synced copy (ctxBase)
  _shown(x, ctxBase = null, notesAbs = null) {
    if (!x || !x.abs) return null;
    return ctxBase && notesAbs && (x.abs === notesAbs || x.abs.startsWith(notesAbs + '/')) ? ctxBase + x.abs.slice(notesAbs.length) : x.abs;
  }

  /** the files of a listing as the one who is told them has them: a version kept beside a file lies on this computer alone (主开发 r19288, src/ctx-sync.js), so an agent that reads the
   *  folder's copy on another machine (`shown` is not the row's own path) is not told of it */
  _toldFiles(x, shown, w) { return shown && x && shown !== x.abs && w.files.some((f) => isKept(f.path)) ? { ...w, files: w.files.filter((f) => !isKept(f.path)) } : w; }

  /** ONE row's head line (verify r5 F2: a path, a note, a file name are a member's words — pieces through the belt). */
  _rowHead(r, x, { full = false, shown = null, from = null } = {}) {
    if (r.ref) return `- The Context table of another Task Group — "${agentLine(from ? from.title : r.ref)}" (${agentLine(r.ref)})${r.note ? ` — ${agentLine(r.note)}` : ''}`;
    if (r.parent) return `- Inherited from the parent Task Group "${agentLine(from ? from.title : r.parent)}" (${agentLine(r.parent)})`;   // lane lg-group-parents U4
    const isDir = x && x.kind === 'dir';
    const where = x && x.abs && !x.no ? agentLine(shown || x.abs) + (isDir ? '/' : '') : agentLine(r.path);
    const verbs = [];
    const tags = r.tags || [];
    if (tags.includes('discover')) verbs.push('conversations started here auto-join');
    if (tags.includes('notes')) verbs.push('agents keep the group\'s shared notes here');
    if (tags.includes('readonly')) verbs.push('read-only: never modify it');
    if (from) verbs.push(r.fromParent ? `inherited from the parent Task Group "${agentLine(from.title)}"` : `from the Task Group "${agentLine(from.title)}"${tags.includes('readonly') ? '' : ', you may edit it'}`);
    let state = '';
    if (x && x.no) state = ` — ${mayNot()}`;   // 主开发 r18331: the path as the table has it
    else if (x && x.unread) state = '';   // (what it is was not read yet: a path and its note)
    else if (!x || (!x.abs && x.kind === 'missing')) state = ' — not there now';
    else if (x.kind === 'missing') state = ' — not there now';
    else if (x.kind === 'blocked') state = ' — its storage is not answering, not read';
    else if (x.kind === 'reading' && NOT_READ_WORDS[this._notReadOf(x.abs)]) state = ` — not read now (${NOT_READ_WORDS[this._notReadOf(x.abs)]}): it is read again at the next ask`;   // B-422c
    else if (x.kind === 'reading') state = ' — on a storage mount, read off the main loop: its first answer has not landed yet';
    else if (x.kind === 'remote') state = ` — a folder on the machine "${agentLine(x.host)}": told only to conversations opened there`;
    const told = full ? ` [told: ${TELL_WORDS[TC.chosenTell(r, x && x.kind)]}]` : '';
    return `- ${where} — ${r.note ? agentLine(r.note) : '(no note yet)'}${verbs.length ? ` (${verbs.join(' · ')})` : ''}${state}${told}`;
  }

  /** is this row one whose files are late this turn (`late`: the paths)? A row told 只说明 lists none, so it owes none */
  _isLate(r, x, late) { return !!late && !!x && late.has(nameOf({ row: r, x })) && TC.chosenTell(r, x.kind) !== 'note'; }

  // the lines of ONE row at ONE level → { lines, bytes } (bytes = Infinity when the level cannot be told whole: a
  // listing past WALK_CAP, a file past READ_CAP, a contents walk past `cap` bytes — the planner then steps down)
  _rowAt(r, x, level, { cap = Infinity, shown = null, from = null, late = null } = {}) {
    let head = this._rowHead(r, x, { shown, from });
    const B = (ls) => Buffer.byteLength(ls.join('\n'), 'utf-8') + 1;
    const ok = x && (x.kind === 'dir' || x.kind === 'file') && !x.no;
    // 主开发 r18286: LATE THIS TURN, and never asked of here (a listing would hold the loop for as long as the folder is slow). Said of a late one alone: one
    // that is there and empty has «0 files below», one that is gone «not there now». The same words at every depth: a table with no room left says them too
    if ((ok || (x && x.unread)) && this._isLate(r, x, late)) { const l = `${head} — ${x.kind === 'dir' ? 'its files' : 'it'} could not be read in time: a later message has ${x.kind === 'dir' ? 'them' : 'it'}, once read`; return { lines: [l], bytes: B([l]) }; }
    if (level === 'note' || !ok) return { lines: [head], bytes: B([head]) };
    const kb = (n) => (n < 1024 ? n + ' B' : (n / 1024).toFixed(1).replace(/\.0$/, '') + ' KB');
    const quote = (text) => agentBlock(text.replace(/\s+$/, '')).split('\n').map((l) => '  > ' + l);
    // the bytes files not yet read would add (their size + a header line + the quote marks, about 1 in 16 bytes a line)
    const estimate = (files) => files.reduce((n, f) => n + (f.size || 0) + Math.ceil((f.size || 0) / 16) + B([`  ${f.path} (00.0 KB):`]), 0);
    if (x.kind === 'file') {
      // B-422c: a told file's size not read now is said so, never «0 B»
      if (level === 'names') { const st = this._stat(x.abs), nr = !st && this._notReadOf(x.abs); const l = `${head} — ${st ? kb(st.size) : nr ? `size not read now (${NOT_READ_WORDS[nr] || 'its first answer has not landed yet'})` : kb(0)}`; return { lines: [l], bytes: B([l]) }; }
      const f = this._readText(x.abs);
      if (f.big || f.missing || f.blocked || f.reading) return { lines: [head], bytes: Infinity };
      if (f.binary) { const l = `${head} — ${kb(f.size)}, binary (not shown)`; return { lines: [l], bytes: B([l]) }; }
      const ls = [`${head} — contents below (${kb(f.size)}):`, ...quote(f.text)];
      return { lines: ls, bytes: B(ls) };
    }
    const w = this._toldFiles(x, shown, this._walk(x.abs));
    if (w.shut) head += ` — ${partNot(w.shut)}`;
    if (w.over) return { lines: [head], bytes: Infinity, over: true };
    const names = w.files.map((f) => `  - ${agentLine(f.path)} (${kb(f.size)})`);
    if (w.notRead) {   // B-422c (r3507 hold 1): not read now — the last read listing, said as such with its age; no file of it is read
      const why = NOT_READ_WORDS[w.notRead] || 'its first answer has not landed yet', n = w.files.length;
      const ls = [`${head} — not read now (${why}): ${w.readAt ? `the listing below is the LAST READ one, ${readAgo(Date.now() - w.readAt)} — ${n} file${n === 1 ? '' : 's'}` : 'no listing read yet'}; ask again in a moment`, ...(w.readAt ? names : [])];
      return { lines: ls, bytes: B(ls), files: n };
    }
    if (level === 'names') {
      const ls = [`${head} — ${w.files.length} file${w.files.length === 1 ? '' : 's'} below (paths relative to it), read what you need:`, ...names];
      return { lines: ls, bytes: B(ls), files: w.files.length };
    }
    if (level === 'index') {
      const keys = (r.keys || TC.KEY_FILES).map((k) => k.toLowerCase());
      const hits = keys.map((k) => w.files.find((f) => !f.path.includes('/') && f.path.toLowerCase() === k)).filter(Boolean);
      const body = [];
      for (const [k, f] of hits.entries()) {
        const c = this._readText(path.join(x.abs, f.path));
        if (c.no) { body.push(`  ${agentLine(f.path)}${NOT_ALLOWED}`); continue; }
        if (c.big || c.missing || c.blocked || c.reading) return { lines: [head], bytes: Infinity };
        body.push(`  ${agentLine(f.path)} (${kb(c.size)})${c.binary ? ' — binary (not shown)' : ':'}`, ...(c.binary ? [] : quote(c.text)));
        if (B(body) > cap) return { lines: [head], bytes: Infinity, need: B([head, ...names, ...body]) + estimate(hits.slice(k + 1)) };   // past the room: what it WOULD need, read no further
      }
      const ls = [`${head} — ${w.files.length} file${w.files.length === 1 ? '' : 's'} below (paths relative to it), read what you need; ${hits.length ? `the key files' contents follow (${hits.map((f) => agentLine(f.path)).join(', ')})` : 'none of its key files is here'}:`, ...names, ...body];
      return { lines: ls, bytes: B(ls), files: w.files.length };
    }
    const body = [];
    let total = 0;
    for (const [k, f] of w.files.entries()) {
      const c = this._readText(path.join(x.abs, f.path));
      if (c.no) { body.push(`  ${agentLine(f.path)}${NOT_ALLOWED}`); continue; }
      if (c.big || c.missing || c.blocked || c.reading) return { lines: [head], bytes: Infinity };
      total += c.size;
      body.push(`  ${agentLine(f.path)} (${kb(c.size)})${c.binary ? ' — binary (not shown)' : ':'}`, ...(c.binary ? [] : quote(c.text)));
      if (B(body) > cap) return { lines: [head], bytes: Infinity, need: B([head, ...body]) + estimate(w.files.slice(k + 1)) };   // past the room: what it WOULD need, read no further
    }
    const ls = [`${head} — every file's contents below (${w.files.length} file${w.files.length === 1 ? '' : 's'}, ${kb(total)}):`, ...body];
    return { lines: ls, bytes: B(ls), files: w.files.length };
  }

  /**
   * THE TABLE AT ITS DEPTHS, within `budget` bytes: every told row in order at its chosen level, stepping down while it
   * does not fit; a stepped row's line says what it needed and what it is told instead. → { lines, used, rows: [{ row,
   * x, from, level, chosen, need, left, files }] } — the preview and the injection read the same plan.
   */
  _ctxPlan(t, budget, { ctxBase = null, gid = '', only = null, skipFrom = null, late = null } = {}) {
    const told = this._toldRows(t, { skipFrom }).filter((it) => !only || only.has(it.k));
    const notesAbs = this.contextDirOf(t);
    const kb = (n) => (n < 1024 ? n + ' B' : (n / 1024).toFixed(1).replace(/\.0$/, '') + ' KB');
    // each told row asks TC.planRows (THE step-down rule) through a lazy cost: a level is rendered only when the plan asks
    // it, at the bytes left then (a contents walk stops reading past them and answers what it WOULD need)
    const items = told.map((it) => {
      if (it.head || it.gone) {
        const line = this._rowHead(it.row, null, { from: it.from }) + (it.gone ? ' — that group no longer exists' : it.part ? ` — ${it.n} row${it.n === 1 ? '' : 's'} of it, below:` : it.row.parent ? ` — ${it.n} row${it.n === 1 ? '' : 's'} it gives its child groups, below:` : it.n ? ` — ${it.n} row${it.n === 1 ? '' : 's'} it shares, below:` : ' — it shares no rows yet');
        return { it, kind: 'ref', chosen: 'note', shown: null, cache: new Map([['note', { lines: [line], bytes: Buffer.byteLength(line, 'utf-8') + 1 }]]) };
      }
      const shown = this._shown(it.x, ctxBase, notesAbs);
      return { it, kind: it.x && it.x.kind, chosen: TC.chosenTell(it.row, it.x && it.x.kind), shown, cache: new Map(), late: this._isLate(it.row, it.x, late) };
    });
    const at = (m, lvl, cap) => {
      if (!m.cache.has(lvl)) m.cache.set(lvl, this._rowAt(m.it.row, m.it.x, lvl, { cap, shown: m.shown, from: m.it.from, late }));
      return m.cache.get(lvl);
    };
    const bare = (r) => (Number.isFinite(r.bytes) ? r.bytes : r.need != null ? r.need : Infinity);
    // the «[over the injection budget: …]» words a folder / file row stepped down to `level` carries — ONE builder for the cost
    // and the render (B-4a9f: the note's own bytes were not charged, so a plan's used bytes could pass the budget it respected)
    const stepSaid = (m, from, level, need, left) => {
      const over = m.kind === 'dir' && !!(at(m, from, left) || {}).over;   // the chosen level's own render says it (never a second walk that could have moved)
      const why = need != null ? `${TELL_WORDS[from]} need ${kb(need)}, ${kb(left)} was left` : `${TELL_WORDS[from]} ${over ? `cover more than ${WALK_CAP} files` : 'cannot be told whole'}`;
      return ` [over the injection budget: ${why} — told as ${TELL_WORDS[level]} instead${level === 'note' ? `; \`vibespace-task ${gid}show --full\` lists every file` : ''}]`;
    };
    const withSaid = (lines, said) => [lines[0].replace(/:$/, '') + said + (lines.length > 1 ? ':' : ''), ...lines.slice(1)];
    const cost = (m) => (lvl, left) => {
      const r = at(m, lvl, left), b = bare(r);
      if (!Number.isFinite(b) || lvl === m.chosen || m.late || !(m.kind === 'dir' || m.kind === 'file') || !Array.isArray(r.lines) || !r.lines.length) return b;
      const n = bare(at(m, m.chosen, left));   // planRows' own `need` (the chosen level's cost, at the same bytes left)
      const said = stepSaid(m, m.chosen, lvl, Number.isFinite(n) ? n : null, left);
      return b + Buffer.byteLength(withSaid(r.lines, said)[0], 'utf-8') - Buffer.byteLength(r.lines[0], 'utf-8');   // the step-down note, CHARGED
    };
    const plan = TC.planRows(items.map((m) => ({ kind: m.kind, chosen: m.chosen, cost: cost(m) })), budget);
    const out = [], rowsOut = [];
    items.forEach((m, i) => {
      const p = plan[i];
      const { row, x, from } = m.it;
      const r = at(m, p.level, p.left);
      let lines = r.lines;
      if (p.from && !m.late && (m.kind === 'dir' || m.kind === 'file')) lines = withSaid(lines, stepSaid(m, p.from, p.level, p.need, p.left));
      out.push(...lines);
      rowsOut.push({ row, x, from, level: m.late ? m.chosen : p.level, chosen: m.chosen, need: p.need, left: p.left, files: r.files == null ? null : r.files, bytes: Buffer.byteLength(lines.join('\n'), 'utf-8') + 1, lines, ...(m.kind === 'ref' ? { ref: true } : {}) });
    });
    const used = rowsOut.reduce((n, r) => n + r.bytes, 0);
    return { lines: out, used, rows: rowsOut };
  }

  /** The Context block as the injection prints it (heading + plan lines), or [] (no rows). */
  _ctxBlock(t, budget, { ctxBase = null, gid = '', heading = '## Context', late = null } = {}) {
    if (!this._hasTold(t)) return { lines: [], plan: null };   // lane lg-group-parents (the U4 read, 1): a parent's rows count
    const plan = this._ctxPlan(t, budget, { ctxBase, gid, late });
    return { lines: ['', `${heading} (each row: path — note (what it is for); told at the depth the group chose, within ${(budget / 1024).toFixed(1).replace(/\.0$/, '')} KB)`, '', ...plan.lines], plan };
  }

  /** Every told file's state (path:size:mtime, % and | escaped, absolute paths): detects USER-written changes under the
   *  rows — files added / edited / removed outside the store, which bump nothing — so the next turn re-tells them. Rows
   *  told at 只说明 are not walked. TTL-cached 4 s (it runs on EVERY prompt for every belonged group). The hook path reads
   *  it OFF the main thread first (readSignatures) and asks signatureFact; this string form is the same answer. */
  contextSignature(tOrId) { return this.signatureFact(tOrId).sig; }

  _sigKey(t) {
    const told = this._tablesOf(t).slice(1).map((g) => [g.id, this._ctxRows(g).filter((r) => r && !r.ref).map((r) => [r.path, r.tell || '', r.share || '', !!r.children, r.keys || 0])]);   // lane lg-group-parents: a parent's rows are read too, and a referenced group's
    return 'ctx:' + t.id + ':' + JSON.stringify(this._ctxRows(t).map((r) => [r.path || '@' + r.ref, r.tell || '', ...(r.keys ? [r.keys] : [])])) + (told.length ? ':^' + JSON.stringify(told) : '');
  }
  /** the groups whose tables a group's own is told from: itself, those it references, the parents that give it rows */
  _tablesOf(t) {
    const own = this._ctxRows(t), of = (id) => this._state.tasks[id], gives = (g) => this._ctxRows(g).some((r) => r && !r.ref && r.children === true);
    return [...new Set([t, ...own.filter((r) => r.ref).map((r) => of(r.ref)), ...this.ancestorsOf([t.id]).map(of).filter(gives)])].filter(Boolean);
  }

  /** the off-thread reader the signature walks through (SafeFs — the server's pool) or null (a suite, a CLI: the old
   *  synchronous walk, byte-identical — scripts/test-task-group-fanout.mjs replays it as the control) */
  _sigReader() { let sf = null; try { sf = this._mirrorFs(); } catch { sf = null; } return sf && typeof sf.call === 'function' ? sf : null; }

  /** the signature as the old synchronous walk computes it (a FRESH walk — it refreshes the render's cache too, so a
   *  re-delivery this signature causes lists what it saw) */
  _syncSig(t, key) {
    const parts = [], jobs = this._sigJobs(t);
    for (const j of jobs) {
      if (j.kind === 'file') { const st = this._stat(j.abs); if (!st && this._notReadOf(j.abs)) return null; if (st) parts.push(`${sigEsc(j.abs)}:${st.size}:${Math.round(st.mtimeMs || 0)}`); }
      else { const w = this._walk(j.abs, { fresh: true }); if (w.notRead) return null; for (const f of w.files) parts.push(`${sigEsc(j.abs + '/' + f.path)}:${f.size}:${Math.round(f.mtime || 0)}`); }   // B-422c: a listing not read now is no fact
    }
    const sig = parts.join('|');
    this._sigPut(key, { sig, at: Date.now(), on: jobs.map((j) => j.abs) });
    return sig;
  }
  _sigPut(key, e) {
    if (!this._sigCache) this._sigCache = new Map();
    if (this._sigCache.size > 256) this._sigCache.clear();
    this._sigCache.set(key, e);
  }
  /** the last signature read, or none where a mount of it (`on`: its paths) closed since, a path of it is gone or may not be read by a later answer, or a row that gave it no answer (`off`) gives one by now: the text says
   *  of each what is so now, and the mark holds what the text says (主开发 r18331, r18413) */
  _sigHit(key) { const h = this._sigCache && this._sigCache.get(key); return h && !(h.on || []).some((p) => DOOR.blocked(p)) && ![...(h.facts || [])].some(([p, x]) => this._goneSince(p, x)) && !(h.off || []).some((p) => !this._isOut(p)) ? h : null; }
  /** has a later answer than `h` (another group's read of the same path) that nothing is there, or that it may not be read as deep as `h` asked, where `h` says otherwise? */
  _goneSince(abs, h) { const w = this._rowsWere && this._rowsWere.get(abs); return !!h && !!w && w.at > h.at && !w.down && ((w.kind === 'missing' && h.fact.kind !== 'missing') || (refuses(w, h.deep) && !h.fact.no)); }
  /** a path that gives no answer now: its mount is closed (a word in memory), or its disk answered the last call with a fault of its own (`down`: ENOTCONN, ESTALE, EIO; 主开发 r18386) */
  _isOut(abs) { return !!DOOR.blocked(abs) || !!((this._rowsWere && this._rowsWere.get(abs)) || {}).down; }
  /** …and the last answer of a path, for the table of a turn. That nothing was there is so for as long as a read may be out: later, nobody knows */
  _lastOf(abs) { const w = this._rowsWere && this._rowsWere.get(abs); return w && (w.no || w.down || w.kind !== 'missing' || Date.now() - w.at < SIG_READ_MS) ? w : null; }

  /** the rows told 只说明 that no answer is known of, neither from this turn's read nor from one before it (their paths; null = none): whether they may be read is not known */
  unknownRows(tOrId) { const l = this._toldRows(this._groupOf(tOrId)).filter((it) => !it.head && !it.gone && it.x && it.x.unread && TC.chosenTell(it.row, it.x.kind) === 'note' && !(this._rowsWere && this._rowsWere.has(it.x.abs))).map(nameOf); return l.length ? new Set(l) : null; }
  /** what the signature reads: every told row's file / folder in table order ([{ kind, abs, k: the row, w: what it is asked for, no: it may not be read, or might not when it was asked last }]). A row told 只说明 is read for
   *  one thing alone, that it may not be: its line says so */
  _sigJobs(t, resOf) {
    const jobs = [];
    for (const it of this._toldRows(t, { resOf })) {
      if (it.head || it.gone || !it.x) continue;
      const no = !!it.x.no || (!!it.x.unread && refuses(this._rowsWere && this._rowsWere.get(it.x.abs), deepOf(it.row.tell)));
      if (TC.chosenTell(it.row, it.x.kind) === 'note' && !no) continue;
      if (it.x.kind === 'file' || it.x.kind === 'dir' || it.x.no || it.x.unread) jobs.push({ kind: it.x.kind, abs: it.x.abs, k: it.k, name: nameOf(it), no, w: JSON.stringify(tellOf(it.row)) });
    }
    return jobs;
  }

  /**
   * THE SIGNATURE A TURN MAY USE (lane task-group-fanout) → { sig, stale, answered: the paths it was read of (off the main thread) }. A read within the last 4 s (the TTL it always
   * had) answers; with no off-thread reader the old synchronous walk; else the LAST signature, `stale: true` — the hook
   * path then DEFERS that group (nothing told on a fact it did not read, no seen mark moved; the next turn reads again).
   * `after` (a session's sigStale mark — the landing count when it went stale): only a read that LANDED after it answers,
   * fresh or not (a root slower than the bound every time is still told, one turn late — never dropped).
   */
  signatureFact(tOrId, { after = null } = {}) {
    const t = this._groupOf(tOrId);
    if (this._choiceOf(t)) {   // (row B-5418: the read is the group's, and the answer is of the rows that this member is told; one that is late and that it is not told of keeps nothing back)
      const f = this._whole(() => this.signatureFact(t, { after })); if (!f.stale) return { ...f, sig: this._sigWithin(t, f.sig) };
      const l = this.lateFact(t, { after }); return l.late ? { sig: this._sigWithin(t, f.sig), stale: true } : { sig: l.whole, stale: false, answered: l.answered };
    }
    if (!t || !this._hasTold(t)) return { sig: '', stale: false };
    const key = this._sigKey(t);
    const hit = this._sigHit(key);
    const take = (h) => {
      // the render lists exactly what this signature saw (its walks, adopted for this turn)
      for (const [abs, x] of h.facts || []) this._adoptFact(abs, x.fact, x.at);
      return { sig: h.sig, stale: false, answered: h.answered };
    };
    const got = this._sigGot && this._sigGot.get(t.id);   // (a table that is back by now: its read of before the group's last but one is no answer any more, as in lateFact; 主开发 r18348)
    if (after != null) return hit && (hit.gen || 0) > after && !(got && hit.read < got.read - 1) ? take(hit) : { sig: hit ? hit.sig : '', stale: true };
    if (at4s(hit)) return take(hit);
    if (!this._sigReader()) { const sg = this._syncSig(t, key); return sg == null ? { sig: hit ? hit.sig : '', stale: true } : { sig: sg, stale: false }; }   // B-422c: a fact not read now defers, as the off-thread road does
    return { sig: hit ? hit.sig : '', stale: true };
  }
  /** `sig` with the entries of those rows alone that whoever is told now is told of (tellTo) */
  _sigWithin(t, sig) { const tops = this._sigJobs(t).map((j) => sigEsc(j.name)), at = (e) => (e.startsWith(LATE_MARK) ? e.slice(LATE_MARK.length) : pathOf(e)); return sigEntries(sig).filter((e) => tops.some((p) => at(e) === p || at(e).startsWith(p + '/'))).join('|'); }
  /** a listing that a turn's fact saw is what that turn's render lists, for the four seconds from now (the main thread never lists the folder instead), but never over one that was READ
   *  after it: `read` = when its answer came (one may have waited behind a folder that hangs), and a folder may stand under two groups whose reads are seconds apart */
  _adoptWalk(dir, w, read) {
    if (!this._walkCache) this._walkCache = new Map();
    const h = this._walkCache.get(dir), had = h ? h.read ?? h.at : 0;
    this._walkCache.set(dir, { ...(had > read ? { w: h.w, read: had } : { w, read }), at: Date.now() });
    this._keepGood(dir, w, read);
  }
  /**
   * WHAT IS KNOWN WHERE THE READ IS LATE AGAIN (主开发 r18286) → { sig, whole, late, stale: false, answered }, for the second turn in a row that a group's read misses: it is told
   * without what is late, `late` (the paths; null = nothing is, by now). Every folder and file stands for itself: what this read answered, or the one before it where
   * that landed after the mark `after`, is as good as ever. `whole` = the signature of a group told whole now: a late one has an entry that says its list is owed. `sig` = of a group the
   * session was told of: a late one keeps the entries it had in `held` (nothing is known of a change, and nothing is gone), and where its row is new or changed since (`snap`) it is told now
   * and its list is owed beside them
   */
  lateFact(tOrId, { after = null, held = null, snap = null, since = null } = {}) {
    const t = this._groupOf(tOrId), jobs = this._sigJobs(t), had = sigEntries(held);
    const got = this._sigReader() ? (this._sigGot && this._sigGot.get(t.id)) || { parts: new Map() } : null, rows = (keys) => new Map(keys.map((r) => [r.k, r.h])), answered = new Set(), inner = [];
    const read = jobs.map((j) => {
      const p = got ? got.parts.get(j.abs) : this._syncPart(j);
      if (!p || (got && (!p.told.has(j.w) || (p.read !== got.read && !(after != null && p.gen > after) && !(since != null && p.at > since))))) return null;
      answered.add(j.abs);
      if (got) this._adoptFact(j.abs, p.fact, p.at);
      const { parts, w } = this._sigPartOf(j.abs, p.fact); if (!p.fact.no && !(w && (w.over || w.shut))) inner.push(sigEsc(j.abs));
      return parts;
    });
    const was = snap && Array.isArray(snap.ctxRows) && snap.ctxHash !== this._ctxHash(t) ? rows(snap.ctxRows) : null, now = was && rows(this._ctxKeys(t));
    const keyOf = (e) => (e.startsWith(NO_MARK) ? NO_MARK : '') + pathOf(e), seen = new Map(read.flatMap((parts) => parts || []).map((e) => [keyOf(e), e])), late = new Set(), whole = [], told = [];   // (a file may stand under two rows: what one of them saw is so for both)
    jobs.forEach((j, i) => {
      if (read[i]) { whole.push(...read[i]); told.push(...read[i]); return; }
      const at = sigEsc(j.name), owed = LATE_MARK + at;
      if (j.no) { whole.push(NO_MARK + at); told.push(NO_MARK + at); return; }   // (its line says what the last answer was: that it may not be read)
      late.add(j.name); whole.push(owed);
      const old = had.filter((e) => e === owed || (!e.startsWith(LATE_MARK) && (pathOf(e) === at || pathOf(e).startsWith(at + '/')) && (seen.has(keyOf(e)) || !inner.some((p) => p.startsWith(at + '/') && (pathOf(e) === p || pathOf(e).startsWith(p + '/')))))).map((e) => seen.get(keyOf(e)) || e);   // (what a row inside it, read now, has no more is gone)
      told.push(...new Set([...(held == null || (was && was.get(j.k) !== now.get(j.k)) ? [owed] : []), ...old]));
    });
    return { sig: sameSig(held, told.join('|')), whole: whole.join('|'), late: late.size ? late : null, stale: false, answered };
  }
  /** a list that is owed (`held`: what the session was told) stays owed until this turn's fact was read of it (`answered`), or its row is gone, says that nothing is there, or lists none by now → `sig`, with it. A
   *  relative row points nowhere while its folder's
   *  mount is closed (`lost`: what no row names is owed until none is). Read a moment ago, and owed still: of its files the mark says what it said, and so it does of a row that gives no answer now (主开发 r18331) */
  keepOwed(tOrId, held, sig, answered = null) {
    const owed = [...lateIn(held)], out = (it) => it.x.kind === 'blocked' || it.x.kind === 'reading', read = (p) => !answered || answered.has(p);
    const rows = this._toldRows(this._groupOf(tOrId)).filter((it) => !it.head && !it.gone && it.x), lost = rows.some(out), no = lost ? markedIn(held, NO_MARK) : null;
    const shut = lost ? rows.filter((it) => out(it) && it.x.abs && (TC.chosenTell(it.row, it.x.kind) !== 'note' || no.has(it.x.abs))).map((it) => it.x.abs) : [];   // (one told 只说明 has said one thing of a disk: that it may not be read)
    if (!owed.length && !shut.length) return sig;
    const still = owed.filter((p) => {
      const its = rows.filter((it) => it.x.abs === p || it.row.path === p);
      if (read((its[0] && its[0].x.abs) || p) && !its.some(out)) return false;
      return its.length ? its.some((it) => it.x.kind !== 'missing' && TC.chosenTell(it.row, it.x.kind) !== 'note') : lost;
    }), under = this._under(rows, [...still.filter(read), ...shut]);
    return still.length || shut.length ? sameSig(held, this.owing([...sigEntries(sig).filter((e) => !under(e)), ...sigEntries(held).filter(under)].join('|'), still)) : sig;
  }
  /** (entry) → is it of one of `paths`, and of no told row inside that one which answers for itself? */
  _under(rows, paths) {
    const at = (q, p) => q === p || q.startsWith(p + '/'), of = paths.map(sigEsc), own = rows.filter((it) => it.x.abs && (it.x.kind === 'dir' || it.x.kind === 'file' || it.x.no) && TC.chosenTell(it.row, it.x.kind) !== 'note').map((it) => sigEsc(it.x.abs));
    return (e) => !e.startsWith(LATE_MARK) && of.some((p) => at(pathOf(e), p) && !own.some((o) => o.startsWith(p + '/') && at(pathOf(e), o)));
  }
  /** `sig` of a group that is told whole: a row that gives no answer now (its mount is closed, its storage is still being read, or nobody can place it for that) is told without its files, whatever was told of it before
   *  (this text takes the place of any earlier one), so it owes them like a late one */
  oweShut(tOrId, sig) {
    const rows = this._toldRows(this._groupOf(tOrId)).filter((it) => !it.head && !it.gone && it.x), out = rows.filter((it) => it.x.kind === 'blocked' || it.x.kind === 'reading'), byWords = (it) => TC.chosenTell(it.row, it.x.kind) === 'note', shut = out.filter((it) => !byWords(it)).map(nameOf);
    const unsaid = new Set(out.filter(byWords).map((it) => NO_MARK + sigEsc(nameOf(it)))); if (unsaid.size) sig = sigEntries(sig).filter((e) => !unsaid.has(e)).join('|');   // (one told 只说明 owes no list; that it may not be read, this text does not say)
    if (!shut.length) return sig;
    const under = this._under(rows, shut); return this.owing(sigEntries(sig).filter((e) => !under(e)).join('|'), shut);
  }
  /** the paths whose lists `held` owes and `sig` does not: read by now */
  owedRead(held, sig) { const still = lateIn(sig); return [...lateIn(held)].filter((p) => !still.has(p)); }
  /** `sig` with the lists of `paths` owed */
  owing(sig, paths) { return [...new Set([...sigEntries(sig), ...paths.map((p) => LATE_MARK + sigEsc(p))])].join('|'); }
  /** one path's answer where nothing reads off the main thread (a suite, a CLI): the walk and the stat as they always were → a fact, null = not read now */
  _syncPart(j) {
    if (j.kind === 'file') { const st = this._stat(j.abs); return !st && this._notReadOf(j.abs) ? null : { fact: { kind: st ? 'file' : 'missing', ...(st || {}) } }; }
    const w = this._walk(j.abs); return w.notRead ? null : { fact: { kind: 'dir', files: w.files } };
  }
  /** one path's part of the signature, from what its read answered (src/safe-fs-worker.js contextRow) → { parts, w: a folder's listing } */
  _sigPartOf(abs, fact) {
    const at = sigEsc(abs);
    if (fact.no) return { parts: [NO_MARK + at], w: null };
    if (fact.kind === 'file') return { parts: [`${at}:${fact.size}:${Math.round(fact.mtimeMs || 0)}`], w: null };
    if (fact.kind !== 'dir') return { parts: [], w: null };
    const w = listingOf(fact);
    return { parts: [...w.files.map((f) => `${sigEsc(abs + '/' + f.path)}:${f.size}:${Math.round(f.mtime || 0)}`), ...(w.shut || []).map((rel) => `${NO_MARK}${at}/${sigEsc(rel)}`)], w };   // (a refused file of the folder itself: `<folder>/`)
  }
  /** what a turn's signature was read with is what that turn's text says: the list (with what of it could not be read), the size, the texts */
  _adoptFact(abs, fact, read) {
    const { w } = this._sigPartOf(abs, fact); if (w) this._adoptWalk(abs, w, read);
    if (!this._turn) return;
    if (w) this._forTurn('list', abs, w, read);
    if (fact.kind === 'file') this._forTurn('size', abs, { size: fact.size, mtimeMs: fact.mtimeMs, isDirectory: () => false, isFile: () => true }, read);
    for (const [rel, text] of fact.texts || []) this._forTurn('text', rel ? path.join(abs, rel) : abs, text, read);
  }
  /** a table from what was read off the main thread: `known(path)` → that path's fact, or nothing: its row is not read, and neither is a relative one that resolves over it (membership's rule); `old(path)`: for who writes (notesNow), what is known of it counts for nothing here */
  _resOff(list, known, old = null) {
    // a path that gives no answer now (its mount is closed, its disk is faulty) or may not be asked after counts as what it was by the last answer: the relative rows over it stay where they were, and go on to no other folder for it.
    // Where nobody ever had one (`dark`) it counts as one still being read, for the same end: a row over it says that its storage does not answer (主开发 r18413: the agent was told that a folder is gone which is there, or of another one)
    const dark = new Set(), stood = (a) => { const k = this._stood && this._stood.get(a); return k && !(old && k === 'missing') ? k : (dark.add(a), 'reading'); }, none = (f) => !!f && f.kind === 'missing';
    const noStat = (a) => { const f = SP.storageRootOf(a) ? this._facts.get('stat', { path: a }) : null; return !!f && !f.pending && !f.ok && FORBIDDEN.has(f.code); }, no = (a) => refuses(known(a), deep.get(a)) || noStat(a);
    const out = (a, d = 0) => !!DOOR.blocked(a) || refuses(known(a), d, 'down') || (!!SP.storageRootOf(a) && !none(known(a)) && this._kindOf(a) === 'blocked' && !noStat(a));   // (a storage's own word for it: its kept answer is a fault)
    const kindOf = (a) => { if (old && !DOOR.blocked(a) && old(a)) return 'reading'; if (out(a)) return stood(a); const f = known(a); return none(f) ? (f.no ? stood(a) : 'missing') : noStat(a) ? stood(a) : SP.storageRootOf(a) ? this._kindOf(a) : f ? f.kind : 'reading'; };
    const res = TC.resolveRows(list, { home: this._home, kindOf }), deep = new Map(); res.forEach((x, i) => { if (x.abs) deep.set(x.abs, Math.max(deep.get(x.abs) || 0, deepOf(list[i].tell))); });   // (how far this table asks into each path)
    this._memberUnderInclude(list, res, true, true, dark);
    return res.map((x) => (x.ref || x.kind === 'remote' ? x : x.abs && out(x.abs, deep.get(x.abs)) ? { ...x, kind: 'blocked' } : x.abs && no(x.abs) ? { ...x, kind: (known(x.abs) || { kind: 'missing' }).kind, no: true } : x.kind === 'reading' && !(x.abs && SP.storageRootOf(x.abs)) ? { ...x, unread: true } : x));
  }

  /** the landing count a stale mark records (signatureFact `after`) */
  sigGen() { return this._sigGen || 0; }

  /** ONE group's table read OFF the main thread, a call a row (src/safe-fs-worker.js contextRow, 主开发 r18331: what stands there, its files, the texts it is told with), joined while one is in flight. A row that
   *  resolves over another (a relative path) is asked once that one answered. A worker that does not answer (its deadline, a blocked mount at the pool's door), and any fault that is no answer, is a row that was
   *  not read — never a fact. What each path answered to this read and to the one before it is kept as it lands (`_sigGot`, for lateFact), by the GROUP and the path: an answer read under an earlier table is
   *  older like any other. The read waits for them all: one that fails takes no other along, and what lands behind a turn's bound is there for the next. A PATH THAT HUNG IN THE READ BEFORE (its own call was running
   *  when its worker was given up: not one that only waited behind it, nor one that a pool with no worker refused; and it stays one until it answers) IS SENT BEHIND ALL THE OTHERS, of every group of the turn (主开发 r18319: a reader's worker does one thing after the other, so what stood behind a folder that hangs was late with it, at
   *  every turn). One path at one depth is asked ONCE at a time, whichever groups want it (`_rowAsks`; 主开发 r18386: a folder that hangs under many groups would take every worker of the pool). → a promise of its end */
  _readSig(t, sf) {
    const key = this._sigKey(t);
    if (!this._sigReads) this._sigReads = new Map();
    const out = this._sigReads.get(key); if (out) return out;
    const at = Date.now(), tables = this._tablesOf(t);
    if (!this._sigGot) this._sigGot = new Map();
    if (!this._sigGot.has(t.id) && this._sigGot.size >= 256) this._sigGot.clear();
    const got = this._sigGot.get(t.id) || { read: 0, parts: new Map() }, read = ++got.read, hung = got.hung || new Set();
    got.hung = new Set(); got.at = at; this._sigGot.set(t.id, got);
    for (const [k, h] of got.parts) if (h.read < read - 1) got.parts.delete(k);
    if (!this._rowAsks) this._rowAsks = new Map();
    if (!this._rowsWere) this._rowsWere = new Map();   // the newest answer of each path, whoever asked: what it is, whether it may be read, its texts
    const were = this._rowsWere, mine = new Map(), begun = new Map(), last = (abs) => hung.has(abs);
    const landed = () => (this._sigGen = (this._sigGen || 0) + 1), newer = (abs) => { const h = got.parts.get(abs); return h && h.read > read ? h : null; };
    const now = () => { const m = new Map(tables.map((g) => [g, this._resOff(this._ctxRows(g), (a) => mine.get(a) && mine.get(a).fact)])); return (g) => m.get(g) || []; };
    // `told`: what the path was asked for, by this read's calls so far (a row that is told by its files is answered by its own call, never by one that asked only what stands there; and such an answer takes no list away)
    const keep = (abs, fact, had, tells, bare) => {
      const was = mine.get(abs), deep = Math.max(...tells.map((w) => deepOf(w.tell))), full = deep > 0, texts = new Map(was ? was.fact.texts : []), before = were.get(abs) || {}, g0 = got.parts.get(abs); for (const [rel, x] of fact.texts || []) texts.set(rel, x.same ? had.get(rel) : x);
      const h = { fact: { ...(was && was.full ? (full ? { ...fact, no: fact.no || (was.fact.no && was.fact.kind === fact.kind), shut: [...new Set([...(was.fact.shut || []), ...(fact.shut || [])])] } : was.fact) : fact), texts }, at: Date.now(), read, gen: landed(), full: full || !!(was && was.full), deep: Math.max(deep, was ? was.deep : 0), told: new Set([...(was ? was.told : []), ...tells.map((w) => JSON.stringify(w))]) };
      mine.set(abs, h); if (!fact.down && !newer(abs) && (h.full || !(g0 && g0.full))) got.parts.set(abs, h); if (full) this._goodOf(abs, h.fact, h.at);   // (a fault says nothing of a file)
      const same = before.kind === h.fact.kind, more = same && before.deep > h.deep, stands = (how) => !!h.fact[how] || (same && !!before[how] && h.deep < REFUSED_AT[h.fact.kind]);   // (asked less than the one before it: a refusal, or a fault, stands that this question does not come to)
      if (!bare && !((fact.no || fact.down) && fact.kind === 'missing')) this._stands(abs, fact.kind);
      were.delete(abs); were.set(abs, { kind: h.fact.kind, no: stands('no'), down: stands('down'), deep: more ? before.deep : h.deep, at: h.at, texts: texts.size ? texts : had });
      for (const k of were.keys()) { if (were.size <= ROWS_KEPT) break; were.delete(k); }
    };
    const one = (abs, tells) => {
      if (DOOR.blocked(abs)) return Promise.resolve();   // B-afc4: a blocked mount is asked nothing, and its row says so (_resOff)
      const id = JSON.stringify([abs, tells]); let ask = this._rowAsks.get(id);
      if (!ask) {
        const had = (were.get(abs) || {}).texts || new Map(), known = new Map([...had].filter(([, x]) => !x.big && !x.missing && !x.reading).map(([rel, x]) => [rel, [x.size, x.mtime, !x.binary]])), over = () => this._rowAsks.delete(id), off = this._away(abs);
        ask = sf.call('contextRow', { path: abs, cap: WALK_CAP + 1, tells, room: Math.max(INJECT_ROOM, CONTEXT_BUDGET_BYTES), textCap: READ_CAP, known }, { timeoutMs: SIG_READ_MS }).then((fact) => ({ fact, had, bare: off || this._away(abs) }));
        this._rowAsks.set(id, ask); ask.then(over, over);
      }
      return ask.then(({ fact, had, bare }) => keep(abs, fact, had, tells, bare), (e) => { if (e && (e.safeFsTimeout || e.status === 503) && (last(abs) || ((e.deadline || e.mayHaveRun) && !e.neverStarted))) got.hung.add(abs); });
    };
    /** every row the turn tells was answered by this read (or by a later one, under another table, since) → the signature */
    const put = () => {
      if (this._sigKey(t) !== key) return;   // (the table was changed meanwhile: the answers stay, by their paths, and the table of now has a read of its own)
      const laid = now(), jobs = this._sigJobs(t, laid), facts = new Map(), off = tables.flatMap(laid).filter((x) => x && x.abs && x.kind === 'blocked' && this._isOut(x.abs)).map((x) => x.abs); let parts = [];
      for (const j of jobs) { const h = j.abs && [newer(j.abs), mine.get(j.abs)].find((x) => x && x.told.has(j.w)); if (!h) return; facts.set(j.abs, h); parts.push(...this._sigPartOf(j.abs, h.fact).parts); }
      this._sigPut(key, { sig: parts.join('|'), at, gen: landed(), read, facts, on: [...facts.keys()], off, answered: new Set(facts.keys()) });
      if (!this._walkCache) this._walkCache = new Map();
      if (this._walkCache.size > 256) this._walkCache.clear();
      for (const [abs, h] of facts) this._adoptFact(abs, h.fact, h.at);
    };
    const rel = tables.some((g) => this._ctxRows(g).some(RELATIVE));   // (a relative row alone is resolved over what another answered)
    let open = 0, listed = 0, end = null; const done = new Promise((r) => { end = r; });
    const step = () => {
      const resOf = now(), asks = new Map(), ask = (x, r) => {   // (a path no told row stands for is asked for what it is alone)
        if (!x || !x.abs || !(x.unread || x.no || (r && r.tell !== 'note' && (x.kind === 'dir' || x.kind === 'file')))) return;
        const w = r ? tellOf(r) : JUST_THERE, had = begun.get(x.abs) || begun.set(x.abs, new Set()).get(x.abs), k = JSON.stringify(w);
        if (had.has(k) || (!r && had.size)) return;
        had.add(k); asks.set(x.abs, [...(asks.get(x.abs) || []), w]);
      };
      for (const it of this._tableRows(t, { resOf })) if (!it.head && !it.gone) ask(it.x, it.row);   // (all of them, whoever's turn asked: row B-5418)
      // a row the group is never told is asked only where a relative one that it is told may stand over it (主开发 r18386: a folder of a parent's own that hangs held every child's turn): each row before that one, and the
      // table's rooted rows, one by one, until one is a folder
      for (const g of tables) {
        const rows = this._ctxRows(g), res = resOf(g), last = rows.reduce((n, r, i) => (RELATIVE(r) && (g === t || r.children === true || TC.SHARES.includes(r.share)) ? i : n), -1);   // (by the table: while its place is not known, a parent's row counts as the group's own of the same words)
        if (last >= 0) rows.forEach((r, i) => { if (i < last || (ROOTED(r) && !rows.some((q, j) => j < i && ROOTED(q) && ['dir', 'reading'].includes(res[j].kind)))) ask(res[i], null); });
      }
      for (const [abs, tells] of asks) {
        const lists = tells.some((w) => w.tell !== 'note') ? 1 : 0; open++; listed += lists;
        (last(abs) ? Promise.resolve().then(() => one(abs, tells)) : one(abs, tells)).then(() => { listed -= lists; if (rel) step(); if (!listed) put(); }).catch(() => {}).then(() => { if (--open === 0) end(); });   // (a read that fails is a turn that is late)
      }
    };
    step(); if (!open) { put(); end(); }
    const r = done.finally(() => { if (this._sigReads.get(key) === r) this._sigReads.delete(key); }); this._sigReads.set(key, r);   // (behind the first step: one that throws leaves no read here that never ends)
    return r;
  }

  /**
   * THE TURN'S READ (lane task-group-fanout; the owner's constraint 2026-10-24: what the model is told must not change). The
   * hook path's Context-table signatures were a synchronous walk of every told folder on the main thread — 92–185 ms per
   * turn on the owner's NFS rows (not a storage mount, so the .350 SafeFs road never covered them). Now every group whose
   * signature is older than its TTL (or `stale` — the session's marks: re-read unless one landed after the mark) is read
   * OFF the main thread, and the call waits at most `boundMs` (inside the hook's 3 s). → a Promise that settles by then, or
   * null when nothing needs reading (every signature fresh, or no off-thread reader: the route stays synchronous). `waitMs`:
   * the whole wait of who asks, where this read is only the first part of it.
   */
  readSignatures(groups, { boundMs = this._sigBoundMs, stale = null, waitMs = boundMs } = {}) {
    const sf = this._sigReader();
    if (!sf) return null;
    const margin = Math.min(Math.max(0, waitMs), 1000), young = (h) => at4s(h) && Date.now() - h.at < 4000 - margin;   // (what is still fresh now is told behind the wait for the others: it must be fresh then)
    const list = [], last = (a) => { const w = this._rowsWere && this._rowsWere.get(a); return young(w) ? w : null; }, known = (t) => !this._tableRows(t, { resOf: (g) => this._resOff(this._ctxRows(g), last) }).some((it) => it.x && it.x.unread);   // (what the rows are is read with them: the turn's text asks nothing of a disk)
    for (const g of Array.isArray(groups) ? groups : []) {
      const t = this._groupOf(g && typeof g === 'object' ? g.id : g);
      if (!t || !this._hasTold(t)) continue;
      const hit = this._sigHit(this._sigKey(t));
      const mark = stale && Object.prototype.hasOwnProperty.call(stale, t.id) ? stale[t.id] : null;
      if (mark == null && young(hit) && known(t)) continue;
      list.push(t);
    }
    if (!list.length) return null;
    let timer = null;
    const bound = new Promise((r) => { timer = setTimeout(r, Math.max(0, boundMs)); });   // a request waits on it: never unref'd
    return Promise.race([Promise.all(list.map((t) => this._readSig(t, sf))), bound]).then(() => { clearTimeout(timer); });
  }

  /** The WHOLE listing behind `vibespace-task show --full` (where a stepped-down row points): the notes folder (dir +
   *  files, the old answer's shape) and every row's files. Paths as the agent reads them (a remote session's synced copy).
   *  Asked in a turn, behind readShown. A row that may not be read, or did not answer in time, says so: with the listing that was read last and its age where one is held, else with no
   *  files and `unread`, never as «0 files» (主开发 r18368) */
  contextIndexOf(id, ctxBase = null) {
    const t = this.get(id);
    if (!t || !this._hasTold(t)) return null;
    const off = !!this._sigReader(), late = off ? this.lateNow(t) : null, notesAbs = this.contextDirOf(t), rows = [], lists = new Map(), AGAIN = 'ask again in a moment';
    for (const it of this._toldRows(t)) {
      const x = it.x;
      if (it.head || it.gone || !x || (!x.abs && !x.unread && x.kind !== 'blocked')) continue;
      const shown = this._shown(x, ctxBase, notesAbs) || it.row.path, filesOf = (w) => this._toldFiles(x, shown, w).files.map((f) => ({ path: shown + '/' + f.path, size: f.size }));
      const partOf = (w) => [w.shut && partNot(w.shut), w.over && `only the first ${WALK_CAP} files are listed`];   // (a listing that is not whole says so)
      const row = (words, w = null, files = w && filesOf(w)) => { const why = [words, ...(w ? partOf(w) : [])].filter(Boolean).join('; '); if (files && x.abs) lists.set(x.abs, files); rows.push({ path: shown, note: [it.row.note, why && `(${why})`].filter(Boolean).join(' — '), files: files || [], ...(files ? {} : { unread: true }) }); };
      const notIn = () => { const h = x.abs && this._lastGood && this._lastGood.get(x.abs); if (h) row(`not read in time: the files are the LAST READ listing, ${readAgo(Date.now() - h.at)}; ${AGAIN}`, h.w); else row(`not read in time: ${AGAIN}`); };
      const byWords = off && (x.kind === 'dir' || x.kind === 'file') && TC.chosenTell(it.row, x.kind) === 'note', look = byWords ? this._lookOf(x.abs) : null, kind = look ? look.kind : x.kind;   // (told by its words alone: no turn reads its files, so this look does)
      if (x.no || (look && look.no)) row(mayNot());
      else if (kind === 'blocked' || (look && look.down)) row('its storage is not answering');
      else if (x.unread || kind === 'reading' || (byWords ? !look : this._isLate(it.row, x, late))) notIn();
      else if (kind === 'dir') {
        const w = look ? listingOf(look) : this._walk(x.abs);
        if (w.notRead === 'pending' && off) notIn(); else if (w.notRead) row(`not read now: ${NOT_READ_WORDS[w.notRead] || 'its first answer has not landed yet'} — ${w.readAt ? `the files are the LAST READ listing, ${readAgo(Date.now() - w.readAt)}` : 'no listing read yet'}; ${AGAIN}`, w.readAt ? w : null);   // B-422c
        else row('', w);
      } else if (kind === 'file') {
        const st = look || this._stat(x.abs), nr = !st && this._notReadOf(x.abs);
        if (!st && off && (!nr || nr === 'pending')) notIn(); else row(nr ? `size not read now: ${NOT_READ_WORDS[nr] || 'its first answer has not landed yet'}; ${AGAIN}` : '', null, [{ path: shown, size: st ? st.size : nr ? null : 0 }]);   // B-422c: never size 0 for a size not read
      }
    }
    return { dir: notesAbs ? (ctxBase || notesAbs) : null, files: lists.get(notesAbs) || [], rows };
  }

  /** A GROUP'S TABLE FOR WHO LOOKS AT IT (主开发 r18368): the page's preview and `vibespace-task show` ask what a prompt's text asks, by the same read beside the main thread, in the same second (`full`: with the files of the rows
   *  that are told by their words alone) → a Promise, or null: all of it is fresh, or nothing reads beside it here */
  readShown(id, { full = false, boundMs = this._sigBoundMs } = {}) {
    const end = performance.now() + boundMs, p = this.readSignatures([id], { boundMs: full ? boundMs * LISTS_SHARE : boundMs, waitMs: boundMs });
    const looks = () => (full ? this.readLooks(id, { boundMs: Math.max(0, end - performance.now()) }) : null);
    return p ? p.then(looks) : looks();
  }
  /** the rows of a group whose read is not in, by name (as lateFact names them), or null. `since`: an answer that landed after that moment counts, whichever read it was of: a folder slower than the bound would be late at every look */
  lateNow(t, { since = null } = {}) { return this._hasTold(t) && this.signatureFact(t).stale ? this.lateFact(t, { since }).late : null; }

  /** the rows that are told by their words alone, for `show --full`: their files, or that they may not be read, asked beside the main thread → a Promise settled within `boundMs`, or null. Kept by themselves for four seconds
   *  (`_looks`), so no conversation's text or mark is made of them. One that did not answer what stands there is asked no more, and one look at a path is out at a time */
  readLooks(id, { boundMs = this._sigBoundMs } = {}) {
    const sf = this._sigReader(), t = this._groupOf(id);
    if (!sf || !t || !this._hasTold(t)) return null;
    const got = this._sigGot && this._sigGot.get(t.id), there = (abs) => { const w = this._rowsWere && this._rowsWere.get(abs); return !!SP.storageRootOf(abs) || !!(got && w && w.at >= got.at); };   // (whoever asked since this group's read began)
    const due = new Set(this.inTurn(() => this._toldRows(t)).filter((it) => !it.head && !it.gone && it.x && it.x.abs && !it.x.no && (it.x.kind === 'dir' || it.x.kind === 'file') && TC.chosenTell(it.row, it.x.kind) === 'note' && !DOOR.blocked(it.x.abs) && !this._lookOf(it.x.abs) && there(it.x.abs)).map((it) => it.x.abs));
    if (!due.size) return null;
    if (!this._looks) { this._looks = new Map(); this._looksOut = new Map(); }
    for (const [p, h] of this._looks) if (!at4s(h)) this._looks.delete(p);
    const one = (abs) => {
      const r = sf.call('contextRow', { path: abs, cap: WALK_CAP + 1, tells: [tellOf({ tell: 'names' })] }, { timeoutMs: SIG_READ_MS }).then((fact) => { this._looks.set(abs, { fact, at: Date.now() }); this._goodOf(abs, fact, Date.now()); }, () => { }).then(() => { this._looksOut.delete(abs); });
      this._looksOut.set(abs, r); return r;
    };
    let timer = null;
    const reads = [...due].map((abs) => this._looksOut.get(abs) || one(abs)), bound = new Promise((r) => { timer = setTimeout(r, Math.max(0, boundMs)); });   // a request waits on it: never unref'd
    return Promise.race([Promise.all(reads), bound]).then(() => { clearTimeout(timer); });
  }
  _lookOf(abs) { const h = this._looks && this._looks.get(abs); return at4s(h) ? h.fact : null; }
  /** a folder's listing as it lands is its last good one, also where the rest of its group is late */
  _goodOf(abs, fact, at) { if (fact.kind === 'dir' && !fact.no && fact.files) this._keepGood(abs, listingOf(fact), at); }

  /** ONE migration (2026-10-task-group-context-rows, src/server/migrations.js): every group that has no table yet gets
   *  its rows from its held old fields (TC.rowsFromLegacy — folders[] → 文件名 + 自动发现会话, contextDir → 文件名 +
   *  记笔记). The old fields stay in the file one release, no longer read. Idempotent (a group with `ctx` is skipped). */
  migrateContextRows() {
    this._refuseUnread("the Context rows' migration"); // THE STORE HELD UNREAD: refused BY NAME before anything moves
    const rep = { groups: 0, rows: 0, folders: 0, notes: 0, merged: 0, nonRecursive: 0, skipped: 0 };
    for (const t of Object.values(this._state.tasks)) {
      if (Array.isArray(t.ctx)) { rep.skipped++; continue; }
      const old = this._legacy.get(t.id) || {};
      // int346 (lane open-task-binds' folder rule): a stored glob tail (the agent context's own print of a recursive folder,
      // written back) is the recursive switch, never part of the row's path — PURE folderOf, as every other reader of folders[]
      const m = TC.rowsFromLegacy({ ...old, folders: Array.isArray(old.folders) ? old.folders.map((f) => folderOf(f) || f) : old.folders });
      t.ctx = m.rows;
      rep.groups++; rep.rows += m.rows.length; rep.folders += m.folders; rep.notes += m.notes; rep.merged += m.merged; rep.nonRecursive += m.nonRecursive;
    }
    if (rep.groups) {   // lane lg-store-writes U5: the boot migration's rows are on disk when it returns (the ledger records it next)
      const L = this._save({ boot: true, word: 'migration' }); this._notify();
      // the census cure ((b), B-a09e's class): rows not on disk at the bound ⇒ the migration THROWS by name — not recorded, and the
      // runner holds the migrations after it (EVSNOTONDISK, the order law); the next boot migrates again (idempotent: ctx set ⇒ skipped)
      if (!L.ok) throw Object.assign(new Error(`task-groups.json: the migrated context rows are in memory and not on disk yet (${L.why}) — not recorded, the migration runs again at the next boot`), { code: 'EVSNOTONDISK' });
    }
    return rep;
  }

  // THE FIRST PROMPT AFTER A RESTART (B-86d3 ①): the groups whose restored seen marks say "unchanged since you last saw
  // it" are not repeated — ONE line names them and where their current state is (src/seen-marks.js).
  renderUnchangedNote(groupIds, { multi = false } = {}) {
    const ts = (groupIds || []).map((id) => this._state.tasks[id]).filter((t) => t && !t.archived);
    if (!ts.length) return '';
    const names = ts.map((t) => `"${agentLine(t.title)}" (${t.id})`).join(', ');
    return `<vibespace-task-unchanged>VibeSpace restarted; unchanged since you last saw ${ts.length > 1 ? 'them' : 'it'}, so not repeated: ${names} — \`vibespace-task ${multi ? '--group <id> ' : ''}show --full\` prints the current state.</vibespace-task-unchanged>`;
  }

  /** …and ONE line where a start or a prompt goes without groups the agent was not told of yet: a folder their table names was not read in time (主开发 r18255). `multi` = the session is in more
   *  than one, so the show names one; `show` = the task tool is on here (it reads no folder: it answers while this one is still slow). '' = none of them stands */
  renderWaitsNote(groupIds, { multi = false, show = true } = {}) {
    const ts = (groupIds || []).map((id) => this._state.tasks[id]).filter((t) => t && !t.archived);
    if (!ts.length) return '';
    const one = ts.length === 1, names = ts.slice(0, 5).map((t) => `"${agentLine(t.title)}" (${t.id})`).join(', ');
    return `<vibespace-task-waits>Your Task Group${one ? '' : 's'} ${names}${ts.length > 5 ? ` and ${ts.length - 5} more` : ''} ${one ? 'is' : 'are'} not told here yet: a folder ${one ? 'it names' : 'they name'} could not be read in time. ${one ? 'It comes' : 'They come'} with a later message${show ? `; \`vibespace-task ${multi ? '--group <id> ' : ''}show\` prints ${one ? 'it' : 'one'} now` : ''}.</vibespace-task-waits>`;
  }

  // The SessionStart injection payload (design §4a): rendered task state +
  // Class-B file INDEX (names only, agents read what they need) + the rules.
  // ctxBase: for REMOTE sessions the context folder is auto-synced to
  // <remoteHome>/.vibespace/ctx/<groupId> — pass that as ctxBase and every
  // file path in the injection is translated to the remote copy (an agent on
  // the host can't read the local paths).
  // ORDER + SIZE MATTER (real incident): Claude Code persists an oversized hook
  // additionalContext to disk and hands the agent only a ~2KB HEAD preview.
  // The old layout put a ~24KB Activity log FIRST and the tool rules LAST — so
  // agents saw a pure log preview, never learned vibespace-task/-status/-ask,
  // and simply didn't use them. Now: identity/objective → TOOL RULES
  // → context folder → Activity log LAST, with the log byte-budgeted so the
  // whole payload stays inline (< ~8KB) in the common case.
  // Newest-first Activity-log picker. THREE layers of truncation so one very
  // long entry can't starve the rest (user directive 2026-07-13): (1) at most
  // MAX_ENTRIES lines, (2) each note capped to PER_NOTE chars (the overflow is
  // recoverable via `show --full`, flagged with †), then (3) the byte budget as
  // a floor-guarded stop — and the route applies a final hard byte-cap on top.
  _pickLogLines(t, room, now = null, min = 3, memo = null) {   // F1 (lane injection-relevance): `min` — a re-pick under a cap keeps fewer; `memo` — its re-picks reuse the lines
    const MAX_ENTRIES = 12;   // how many history lines at most
    const PER_NOTE = 200;     // per-entry char cap so long notes don't hog the budget
    const total = (t.progress || []).length;
    const picked = [];
    for (let i = total - 1; i >= 0 && picked.length < MAX_ENTRIES; i--) {
      const p = t.progress[i];
      let line = memo ? memo.get(p) : undefined;
      if (line === undefined) {
        const raw = String(p.note || '');
        const clipped = raw.length > PER_NOTE;
        // clean char-slice (no word-boundary regex — that gutted CJK notes, which
        // have no spaces: /\s+\S*$/ stripped back to the first space); the belt cuts BEFORE it judges (verify r4 F1)
        const note = agentLine(raw, clipped ? PER_NOTE : 0);
        line = `- ${this._tsShort(p.at, now)} ${note}${(p.detail || clipped) ? ' †' : ''}${p.session ? ` _(${p.session})_` : ''}`;
        if (memo) memo.set(p, line);
      }
      const len = Buffer.byteLength(line, 'utf-8') + 1;
      if (picked.length >= min && len > room) break;
      picked.unshift(line); room -= len;
    }
    return { picked, total };
  }

  // Self-rescue for the CLI's oversized-hook handling: past ~10KB Claude Code
  // persists the payload to disk and the agent sees only a ~2KB head preview —
  // but the preview NAMES the full file (verified empirically, 2.77.0). One
  // early line teaches the agent to Read it, which makes truncation recoverable
  // instead of fatal.
  _persistRescueLine() {
    return '(If this arrives wrapped in <persisted-output> with only a 2KB preview, FIRST use the Read tool on the full-output file path named in it, THEN continue — the rules and group state matter.)';
  }

  // The shared tools teaching, one emission per payload. gid = the --group
  // prefix agents must use ('' single-group; '--group <id> ' generic in the
  // shared multi-group section).
  _toolsSectionParts(gid, multi, tools = null, fileTools = undefined) {
    // DISCOVERY layer (2.111.22) with COPY-READY samples (2.111.25, user directive): every line shows the COMPLETE correct
    // invocation. Per-feature toggles (2.211.0): a disabled tool is OMITTED. Since lane cli-registry the header and the
    // paragraphs (task / status / ask / jobs / channels by reach / msg) are the rows of src/agent-cli-registry.js — the
    // header's count = the paragraphs that rendered; every toggle and the reach closed ⇒ no section at all.
    const out = renderSessionStartTools(tools, { gid, multi, tray: OF.tray().phrase });   // B-7960 b: the tray by its label and CURRENT place
    if (!out.length) return [];
    // the section's TRAILER (it teaches no CLI): absolute paths + lane artifacts-prompt-hint's sentence — which writes become
    // Artifacts, the session's harness names its file tools (agent-routes fileToolsOf). It rides the paths line, whose half
    // is tightened then (141 → 69 B): the 9600 B fixtures had ~100 B of room
    const artifactsLine = artifactsIntroLine(fileTools);
    out.push(
      '',
      artifactsLine
        ? `In chat replies use ABSOLUTE file paths (the UI makes them clickable). ${artifactsLine}`
        : 'In chat replies use ABSOLUTE file paths (e.g. /home/user/out/final.wav) — the UI makes them clickable; bare/relative names may not resolve.');
    return out;
  }

  // Backlog note for INJECTION (user directive 2.122.0/2.123.0): never dump
  // the whole backlog per hook. The SELECTION is selectReminders
  // (src/backlog-select.js, 2026-09-22 — the store has no cap, so the read
  // picks): ≤ 5 OPEN items THIS session CLAIMED, by priority then recency
  // (the session that parks one auto-claims it, so the responsible agent
  // re-surfaces them); ONE line naming the open HIGH items nobody owns (so an
  // unowned urgent item cannot rot); everything else is a count. Returns lines.
  //
  // `isLiveClaim(key)` (optional — agent-routes passes "is that session
  // running"): a high item whose claimants are all gone counts as unowned.
  // `highBudget` = the BYTES the unclaimed-HIGH line may spend on item TEXT
  // (default 600; ids beyond it). renderMultiContext passes ONE shared budget
  // so N groups never repeat ~1.5 KB of CJK text each.
  //
  // `mineBudget` = the same for the claimed-item lines (multi-group only;
  // absent = each item's own 160-char clip, the single-group shape).
  //
  // THE CLEANUP NUDGE (2026-09-22): when the items this session HOLDS (claimed
  // or parked by it, open) reach `tasks.backlogNudgeAt` (default 20, 0 = off;
  // `nudgeAt` overrides the setting for callers that already read it), the
  // note ends with ONE nudgeText paragraph — the same words the route's
  // add/edit/claim answers carry. `nudge: false` = the caller aggregates
  // (renderMultiContext: ONE paragraph for every group, one 500 B budget).
  // This note rides every FULL context injection (SessionStart, the codex
  // first prompt, a full re-delivery); the turns in between get the same
  // paragraph from prompt-context through backlogNudgeFor.
  _backlogNoteLines(t, { gid = '', sessionKey = null, tools = null, isLiveClaim = null, highBudget = null, mineBudget = null, nudgeAt = null, nudge: withNudge = true } = {}) {
    if (tools && tools.task === false) return []; // backlog commands ride vibespace-task
    const open = (t.backlog || []).filter((b) => b.status === 'open');
    if (!open.length) return [];
    const LIMIT = 5;
    const sel = selectReminders(open, sessionKey, { limit: LIMIT, isLive: isLiveClaim });
    const budget = highBudget || { bytes: HIGH_LINE_TEXT_BYTES };
    const highLine = () => {
      if (!sel.unclaimedHigh.length) return [];
      const more = sel.unclaimedHighTotal - sel.unclaimedHigh.length;
      const parts = [];
      let used = 0;
      for (const b of sel.unclaimedHigh) {
        const full = `[${b.id || '?'}] ${escapeItemText(agentLine(b.text, 100))}${b.stale ? ' (claimant not running)' : ''}`;
        const cost = Buffer.byteLength(full, 'utf-8') + 3;
        if (used + cost <= budget.bytes) { parts.push(full); used += cost; } else parts.push(`[${b.id || '?'}]`);
      }
      budget.bytes = Math.max(0, budget.bytes - used);
      return [`- unclaimed HIGH: ${parts.join(' · ')}${more > 0 ? ` · +${more} more` : ''}  _(no running session owns these — \`backlog-claim <id>\` if one is yours to carry)_`];
    };
    const out = [''];
    if (sel.mine.length) {
      out.push(`### Backlog reminders — items CLAIMED by THIS session, still open  _(highest priority first, \`!\` high · \`↓\` low; surface them to the user when relevant; \`vibespace-task ${gid}backlog-done <id>\` once decided/finished; \`backlog-unclaim <id>\` to hand one back)_`);
      for (const b of sel.mine) {
        const whole = agentLine(b.text);
        let clipped = whole.length > 160;
        let text = clipped ? agentLine(b.text, 160) : whole;
        if (mineBudget) {
          const cost = Buffer.byteLength(text, 'utf-8');
          if (cost <= mineBudget.bytes) mineBudget.bytes -= cost;
          else if (whole.length > MINE_CLIP_OVER_BUDGET) { text = agentLine(b.text, MINE_CLIP_OVER_BUDGET); clipped = true; }
        }
        out.push(`- [${b.id || '?'}] ${markedText({ priority: b.priority, text })}${(b.detail || clipped) ? ' †' : ''}`);
      }
      if (sel.mineTotal > LIMIT) out.push(`- … +${sel.mineTotal - LIMIT} more claimed by you`);
      out.push(...highLine());
      const others = sel.othersCount;
      out.push(`(group backlog holds ${open.length} open parked item${open.length > 1 ? 's' : ''}${others ? ` incl. ${others} not claimed by you` : ''} — \`backlog\` lists them)`);   // the short verb, as `backlog-unclaim` above: the heading of this block said the whole command. Row B-96a4: an id is nine characters longer, told five times a group in a many-group text — this mention pays them back
    } else {
      out.push(`Group backlog: ${open.length} open parked item${open.length > 1 ? 's' : ''} (deferred decisions / future work — NOT immediate tasks; never start one unasked). \`vibespace-task ${gid}backlog\` lists them; \`backlog-claim <id>\` takes ownership of one.`);
      out.push(...highLine());
    }
    if (withNudge) {
      const e = this._nudgeEntry(t, sessionKey, gid, nudgeAt);
      if (e) out.push(nudgeTextAll([e]));
    }
    return out;
  }

  // one group's nudge for this session, or null (under the threshold / off)
  _nudgeEntry(t, sessionKey, gid = '', nudgeAt = null) {
    const nudge = backlogNudge((t && t.backlog) || [], sessionKey, { threshold: nudgeAt != null ? nudgeAt : this.backlogNudgeAt() });
    return nudge ? { nudge, gid, group: t.id } : null;
  }

  // THE nudge paragraph for a session across `groupIds` ('' = none): ONE
  // paragraph under ONE 500 B budget however many groups are over the
  // threshold (nudgeTextAll). Used by renderMultiContext and by the per-turn
  // delivery (prompt-context) — one wording on every carrier. `multi` = the
  // session belongs to several groups (commands carry --group). The backlog
  // commands ride vibespace-task, so the task tool off ⇒ ''.
  backlogNudgeFor(groupIds, sessionKey, { multi = false, tools = null, nudgeAt = null } = {}) {
    if (!sessionKey || (tools && tools.task === false)) return '';
    const entries = [];
    for (const id of (groupIds || [])) {
      const t = this._state.tasks[id];
      if (!t || t.archived) continue;
      const e = this._nudgeEntry(t, sessionKey, multi ? `--group ${id} ` : '', nudgeAt);
      if (e) entries.push(e);
    }
    return nudgeTextAll(entries);
  }

  // `tasks.backlogNudgeAt` as a number (absent ⇒ 20; 0 = off) — the store's
  // getSetting IS serverSetting in production (server.js)
  backlogNudgeAt() {
    try { return nudgeThreshold(this._getSetting?.('tasks.backlogNudgeAt')); } catch { return nudgeThreshold(undefined); }
  }

  // the Context table's bytes in ONE injection: its own budget (tasks.contextIndexBytes; 0 = none) capped by the room
  // the hook carries after `before` and `after` (the notes teaching) and the activity log's floor
  _budgetFor(before, after = [], { share = 1, reserve = LOG_RESERVE } = {}) {
    const B = (ls) => Buffer.byteLength(ls.join('\n'), 'utf-8') + 1;
    const room = Math.max(0, Math.floor((INJECT_ROOM - reserve - B(before) - (after.length ? B(after) : 0)) / Math.max(1, share)));
    const own = this.contextIndexBytes();
    return own ? Math.min(own, room) : room;
  }

  // the notes row's teaching (the old shared-context-folder sections, its listing now told by the table row)
  _notesTeaching(ctxBase, notesAbs) {
    const base = ctxBase || notesAbs;
    const cbase = agentLine(base);   // verify r5 F2 (the third spelling the first pass missed — reproduced by the suite's own leg): a line piece
    return ['', `## Shared context folder (the group's shared memory)`, '',
      (ctxBase
        ? `\`${cbase}\` — a live-synced copy (newer file wins, ~1 min lag) of this group's shared context folder (its 记笔记 row in the Context table above).`
        : `\`${cbase}\` — this group's shared context folder (its 记笔记 row in the Context table above).`)
      + ` It is the group's SHARED MEMORY between agents: every session working this Task Group — now and in the future — reads it. It is NOT a place to publish deliverables for the user (put user-facing output wherever the user asked for it).`,
      '', '### Using the shared context folder', '',
      `Whenever you learn something that OTHER agents working this group will likely need — conventions you discovered, gotchas, decisions and their reasons, or details another ROLE depends on (e.g. a compliance-focused session needs technical specifics that only a development session knows — the dev session should write them up) — organize it into a file in \`${cbase}\` yourself, without waiting to be asked. Write for a fellow agent starting cold: skimmable, factual, dated where it matters. Prefer updating/consolidating an existing file over piling up new ones.`,
      '',
      ctxBase
        ? `Files you write to \`${cbase}\` sync back to the group's shared folder (newer file wins, within ~1 minute). Do not create a \`.vibespace/\` subfolder there.`
        : `Everything under \`${agentLine(notesAbs)}/.vibespace/\` is GENERATED by VibeSpace and read-only for you — never create, edit, or delete anything there (\`TASK.md\` in it always mirrors the state above). Write your shared files in the context folder itself, outside \`.vibespace/\`.`];
  }

  /** 「新对话会收到」 (the Task Group window's preview): what a NEW conversation of this group receives — renderContext's
   *  EXACT output (`text`) — plus the group's own part of it (`block`: the identity, the standing instructions and the
   *  Context table, the slice the window edits) and the plan behind the table (`rows`, `budget`, `used`). */
  contextPreview(id, { tools = null, fileTools = undefined } = {}) {
    const t = this.get(id);
    const now = Date.now(), late = this.lateNow(t, { since: now - LOOKED_MS });
    const text = this.renderContext(id, { tools, fileTools, now, late });
    const parts = this._contextHead(t, { now, tools, fileTools });
    const notesAbs = this.contextDirOf(t);
    const teach = notesAbs ? this._notesTeaching(null, notesAbs) : [];
    const effective = this._budgetFor(parts, teach);
    const B = (ls) => Buffer.byteLength(ls.join('\n'), 'utf-8') + 1;
    const room = Math.max(0, INJECT_ROOM - LOG_RESERVE - B(parts) - (teach.length ? B(teach) : 0));
    const { lines, plan } = this._ctxBlock(t, effective, { ctxBase: null, gid: '', late });
    const own = this._ctxRows(t);
    const rows = plan ? plan.rows.map((r) => ({
      i: r.from ? null : own.findIndex((o) => (r.ref ? o.ref === r.row.ref : !o.ref && o.path === r.row.path)),
      from: r.from ? { id: r.from.id, title: r.from.title } : null,
      path: r.row.ref || r.row.parent ? null : r.row.path, ref: r.row.ref || null, note: r.row.note || '',
      ...(r.row.parent ? { parent: r.row.parent } : {}), ...(r.row.fromParent ? { inherited: true } : {}),   // lane lg-group-parents U4
      abs: r.x && r.x.abs ? r.x.abs : null, kind: r.x ? (r.x.ref ? 'ref' : r.x.kind) : null, via: r.x && r.x.via ? r.x.via : null, ...(r.x && r.x.no ? { no: true } : (r.x && (r.x.unread || r.x.kind === 'reading')) || this._isLate(r.row, r.x, late) ? { late: true } : {}),
      level: r.level, chosen: r.chosen, need: r.need, left: r.left, files: r.files, bytes: r.bytes || 0,
    })) : [];
    const block = [this.renderTaskMd(t, 0, { now }).replace(/\n---\n[\s\S]*$/, '').trim(), ...this._inheritedRuleLines(t), ...lines].join('\n');
    return { text, block, bytes: Buffer.byteLength(text, 'utf-8'), budget: { own: this.contextIndexBytes(), room, effective, cap: INJECT_ROOM }, used: plan ? plan.used : 0, rows };
  }

  // the head of a single-group injection, up to and including the tools section (everything the table rides after)
  _contextHead(t, { multi = false, of = 0, now = Date.now(), skipTools = false, sessionKey = null, tools = null, isLiveClaim = null, fileTools = undefined } = {}) {
    const parts = [
      `<vibespace-task-context>`,
      of > 1 ? `This session belongs to ${of} VibeSpace Task Groups (岗位); one of them is told here: "${agentLine(t.title)}" (${t.id}). The state below is shared across ALL sessions of that group. ${OF.zoneSentence(now)}`
        : `This session belongs to VibeSpace Task Group "${agentLine(t.title)}" (${t.id}). The state below is shared across ALL sessions of this group. ${OF.zoneSentence(now)}`,
      this._persistRescueLine(),
      '',
      // cap=0: meta/objective only — the log is appended LAST below.
      this.renderTaskMd(t, 0, { now }).replace(/\n---\n[\s\S]*$/, '').trim(),
      ...this._inheritedRuleLines(t),   // lane lg-group-parents U4: the parents' standing rules, «继承自 X»
      ...this._backlogNoteLines(t, { gid: multi ? `--group ${t.id} ` : '', sessionKey, tools, isLiveClaim }),
    ];
    // ── How to report back — self-documenting + scoped + enum-disambiguated ──
    // In multi-group payloads the tools section is emitted ONCE by
    // renderMultiContext (skipTools) — repeating ~2.3KB per group is what blew
    // a 2-group payload to 9.8KB / 3-group to 15.7KB, past the hook persist
    // threshold (agents then see only a ~2KB head preview and never learn the
    // tools — the same fleet-wide failure 2.68.0 fixed for the single-group case).
    if (!skipTools) parts.push(...this._toolsSectionParts(multi ? `--group ${t.id} ` : '', multi, tools, fileTools));
    return parts;
  }

  renderContext(id, { multi = false, of = 0, ctxBase = null, logBudget = 8000, skipTools = false, sessionKey = null, tools = null, isLiveClaim = null, fileTools = undefined, now: nowAt = null, cap = 0, late = null, onRows = null } = {}) {
    const t = this.get(id);
    const now = nowAt || Date.now();   // B-7960: ONE instant for the zone sentence and every dateless time below it
    const parts = this._contextHead(t, { multi, of, now, skipTools, sessionKey, tools, isLiveClaim, fileTools });
    // ── THE CONTEXT TABLE (lane task-group-context): AFTER the rules and the tools (the injection-budget law), every row
    // at its chosen depth within the table's budget AND the room the hook carries — INJECT_ROOM less what came before,
    // the notes teaching below it and the activity log's floor — so a row steps down and SAYS so, never cut silently
    const notesAbs = this._notesTold(t);
    const teach = notesAbs ? this._notesTeaching(ctxBase, notesAbs) : [];
    const table = this._ctxBlock(t, this._budgetFor(parts, teach), { ctxBase, gid: multi ? `--group ${t.id} ` : '', late });
    parts.push(...table.lines);
    if (onRows && table.plan) onRows(table.plan.rows);   // the table as told (the prompt route looks whether a list that was owed got into its text)
    parts.push(...teach);
    // Activity log LAST — the one section that can safely lose lines to a cut.
    // Newest entries win the byte budget (≥3, ≤12), printed oldest → newest.
    const totalLog = (t.progress || []).length;
    const close = `</vibespace-task-context>`;
    if (totalLog) {
      const used = Buffer.byteLength(parts.join('\n'), 'utf-8');
      const memo = new Map();   // a cap's re-picks reuse the rendered lines
      const logOf = (room, min) => {
        const { picked } = this._pickLogLines(t, room, now, min, memo);
        // B-9ac8: a re-pick under the cap can keep NO line (the preamble + other groups' contexts used the room) — the header
        // then says so, how many there are and where they are; «last 0 of 500» was honest and useless
        const head = !picked.length ? `  _(${noneFitWords(totalLog, multi ? `--group ${t.id} ` : '')})_`
          : picked.length < totalLog ? `  _(last ${picked.length} of ${totalLog} — \`vibespace-task ${multi ? `--group ${t.id} ` : ''}show\` prints more)_` : '';   // B-9ac8 follow-up: the partial header names its group as the none-fit one does
        return ['', '## Activity log' + head + (picked.some(l => l.includes(' †')) ? `  _(† = has detail — \`vibespace-task ${multi ? `--group ${t.id} ` : ''}show --full\`)_` : ''), '', ...picked];
      };
      let room = Math.max(1200, logBudget - used);
      let log = logOf(room, 3);
      // F1 (lane injection-relevance): over the caller's `cap` the log is RE-PICKED under a smaller room — its OLDEST
      // lines go and the header still counts them; a tail cut of the joined text would take the NEWEST (printed last)
      const over = () => Buffer.byteLength([...parts, ...log, close].join('\n'), 'utf-8') - cap;
      while (cap > 0 && room > 0 && over() > 0) { room = Math.max(0, room - Math.max(128, over())); log = logOf(room, 0); }
      parts.push(...log);
    }
    parts.push(close);
    return parts.join('\n');
  }

  // ── Diff-based UPDATE injection (2.113.0, user request) ──
  // A mid-session group change used to re-inject the ENTIRE group context
  // (identity + tools teaching + folder index + activity log) —
  // several KB per member agent per change, mostly repeating what the agent
  // already knows. Instead agent-routes keeps a compact per-session SNAPSHOT
  // of what each group looked like at last delivery (next to _groupSeenAt)
  // and updates deliver only the DELTA via renderContextDiff. Full context
  // still goes out on first contact / after a restart (snapshot lost with the
  // in-memory session — same accepted trade-off as _groupSeenAt).

  _h(s) { return crypto.createHash('sha1').update(String(s)).digest('hex').slice(0, 12); }

  // What the injected context RENDERS, compactly — the diff can only ever be
  // as good as this coverage, so it mirrors exactly the fields that bump
  // contentUpdatedAt (title/objective/the Context table) + progress. The
  // rows' FILE state is deliberately absent: agent-routes already keeps
  // the table's signature separately (_ctxSig) and passes old/new to the diff.
  // the table as told, row by row: { k (own: its path · a reference: @<group> · a shared row: @<group>:<path>), h, path }
  _ctxKeys(t) {
    const shown = (r) => { if (!r || r.children !== true) return r; const { children, ...rest } = r; return rest; };   // the U4 read (7): 含子组 is never told to the group's own members
    return this._toldRows(t).map((it) => ({ k: it.k, h: this._h(JSON.stringify([shown(it.row), it.n == null ? null : it.n, it.gone ? 1 : 0])), path: it.row.ref ? '@' + it.row.ref : it.row.parent ? '^' + it.row.parent : it.row.path }));
  }
  _ctxHash(t) { return this._h(JSON.stringify(this._ctxKeys(t).map((r) => [r.k, r.h]))); }
  /** lane lg-group-parents U4: the inherited rules' hash — a group with no ancestor holding any hashes as [] (so a snapshot from
   *  before this release, which has none, reads as «unchanged» for it). */
  _inhHash(t) { return this._h(JSON.stringify(this.inheritedRulesOf(t).map((a) => [a.id, a.title, a.objective]))); }

  /** The instant agent-routes' injection gate compares: the group's own content instant, or a REFERENCED group's table
   *  instant when later (its shared rows are told here — an edit there must reach this group's members). */
  contentAtOf(tOrId) {
    const t = this._groupOf(tOrId);
    if (!t) return 0;
    let at = t.contentUpdatedAt || t.updatedAt || 0;
    for (const r of this._ctxRows(t)) if (r.ref) { const g = this._state.tasks[r.ref]; if (g && (g.ctxUpdatedAt || 0) > at) at = g.ctxUpdatedAt; }
    // lane lg-group-parents U4: an ANCESTOR's content (its standing rules, its 含子组 rows) is told here too
    for (const aid of this.ancestorsOf([t.id])) { const a = this._state.tasks[aid]; const aat = Math.max(a.contentUpdatedAt || 0, a.ctxUpdatedAt || 0); if (aat > at) at = aat; }
    return at;
  }

  snapshotForDiff(id) {
    const t = this.get(id);
    const prog = t.progress || [];
    return {
      title: t.title,
      objHash: this._h(t.objective || ''),
      inhHash: this._inhHash(t),          // lane lg-group-parents U4: the parents' standing rules as told
      ctxHash: this._ctxHash(t),          // lane task-group-context: the table as told (own rows + the referenced shared rows)
      ctxRows: this._ctxKeys(t),          // …row by row, so the update can say which rows changed (in memory only — the LITE one keeps the hash)
      backlog: (t.backlog || []).map((b) => ({ id: b.id, text: b.text, status: b.status || 'open', p: normalizePriority(b.priority), d: b.detail ? this._h(b.detail) : '', addedBy: b.addedBy || null, claimedBy: [...(b.claimedBy || [])] })),
      // New activity = entries with at > this. Two writes inside the SAME ms
      // split by an injection in between could drop one line from a diff —
      // accepted (unreachable in practice; recoverable via show --full).
      lastProgressAt: prog.length ? prog[prog.length - 1].at : 0,
    };
  }

  // Compute one group's delta between snap (what the session last saw) and its
  // current state → { lines, bits } (bits = phrase-level summary fragments for
  // enumeration headers, e.g. ['objective updated', '3 new activity']).
  // lines EMPTY when nothing the injection renders actually changed (e.g. an
  // objective re-saved with identical text — the old behavior re-injected the
  // whole group for that; caller skips injection, still advances markers).
  // Returns null when the snapshot is unusable OR the change cannot be told as
  // a delta (a pre-table / LITE snapshot whose rows changed; a file told by its
  // CONTENTS changed — the agent needs the new text) → caller falls back to full
  // delivery. Rows added / changed are re-told at their depths (a one-line
  // "folder is now X" left pre-existing files permanently invisible,
  // review-caught); removed rows are named. Line order mirrors
  // renderContext (identity → objective → folder → activity LAST)
  // so tail-first truncation drops the safest section first.
  diffChanges(id, snap, { gid = '', ctxBase = null, oldSig = '', newSig = '', sessionKey = null, sessionName = '', late = null, own = null } = {}) {
    const t = this.get(id);
    if (!snap || typeof snap !== 'object' || typeof snap.objHash !== 'string') return null;
    // lane task-group-context: a snapshot from before the Context table cannot be diffed against it; a restored LITE one
    // (the hash only) cannot say WHICH rows changed — both fall back to the full delivery
    if (typeof snap.ctxHash !== 'string') return null;
    const other = MATERIAL.markIn(oldSig) !== MATERIAL.markIn(newSig), anew = new Set(); oldSig = MATERIAL.unmarked(oldSig); newSig = MATERIAL.unmarked(newSig);   // (row B-5418: that another choice holds is no file; its rows say what changed. `anew`: the ones it tells of now, with their files, which are not new)
    const rowsChanged = snap.ctxHash !== this._ctxHash(t);
    if (rowsChanged && !Array.isArray(snap.ctxRows)) return null;
    const ch = [];
    const bits = []; // summary fragments, same order as the sections
    if (snap.title !== t.title) { ch.push(`- Renamed: "${agentLine(snap.title)}" → "${agentLine(t.title)}"`); bits.push('renamed'); }
    // lane lg-group-parents U4: the parents' standing rules changed (a parent's edit, a parent added / removed / archived) —
    // told again whole (bounded as the full injection bounds them); a snapshot without the hash reads as «no inherited rules»
    if ((typeof snap.inhHash === 'string' ? snap.inhHash : this._h('[]')) !== this._inhHash(t)) {
      bits.push('inherited rules updated');
      const inh = this._inheritedRuleLines(t);
      ch.push(inh.length ? '- Standing rules inherited from parent groups, NOW:' : '- No standing rules are inherited from a parent group any more');
      for (const l of inh) if (l) ch.push(l.startsWith('## ') ? '  ' + l.slice(3) + ':' : l.split('\n').map((x) => '  > ' + x).join('\n'));
    }
    if (this._h(t.objective || '') !== snap.objHash) {
      bits.push('objective updated');
      const obj = agentBlock((t.objective || '').trim());
      if (!obj) ch.push('- Objective CLEARED');
      else {
        ch.push('- Objective UPDATED to:');
        let room = 1800, cut = false; // bounded so a 20KB objective can't evict the sections below
        for (const l of obj.split('\n')) {
          const len = Buffer.byteLength(l, 'utf-8') + 4;
          if (len > room) { if (room > 200) ch.push('  > ' + agentLine(l, Math.floor(room / 2))); cut = true; break; }
          ch.push('  > ' + l); room -= len;
        }
        if (cut) ch.push(`  > … _(truncated — \`vibespace-task ${gid}show --full\` for the rest)_`);
      }
    }
    // Backlog changes are EVENTS (a parked/resolved item), so they do ride the
    // diff — unlike the standing content, which injection never dumps (2.122.0).
    // Matched by the stable per-item `id` (2.123.0 — text edits read as
    // "reworded", not REMOVED+NEW; the old occurrence-indexed text pairing is
    // gone with the ids). TARGETED (user directive): an item's events go ONLY
    // to sessions that created OR claimed it — pass sessionKey to filter; a
    // null sessionKey (tests/legacy callers) keeps every event.
    const relevant = (it) => !sessionKey || it.addedBy === sessionKey || (it.claimedBy || []).includes(sessionKey);
    const oldById = new Map();
    for (const b of (snap.backlog || [])) if (b.id) oldById.set(b.id, b);
    const blCh = [];
    // F2 (lane injection-relevance): what OTHER sessions parked or resolved since the snapshot — never named mid-session
    // before (the injection audit: 179 of 179 HIGH parks) — is told as ONE count line below, HIGH ids named. A restored
    // LITE snapshot (seen-marks: `of`) keeps only this session's items, so the others' are judged by time there: parked /
    // resolved after its last activity line (a re-tell after a restart is the safe direction)
    const lite = snap.of !== undefined;
    const since = Number(snap.lastProgressAt) || 0;
    const byOthers = { parked: [], resolved: 0 };
    for (const b of t.backlog || []) {
      const o = b.id ? oldById.get(b.id) : null;
      const st = b.status || 'open';
      if (!o) {
        // brand-new items: only OPEN ones are worth announcing (a new item
        // already resolved is history, not a pending parked thing)
        if (st === 'open' && relevant(b)) blCh.push(`- Backlog PARKED [${b.id}]: ${agentLine(b.text)}${b.detail ? ' †' : ''}${b.addedBy ? `  _(by ${b.addedBy})_` : ''}`);
        else if (sessionKey && !relevant(b)) {
          if (st === 'open' && (!lite || (b.addedAt || 0) > since)) byOthers.parked.push(b);
          else if (lite && st !== 'open' && (b.resolvedAt || 0) > since) byOthers.resolved++;
        }
        continue;
      }
      oldById.delete(b.id); // remaining at the end = removed items
      if (!relevant(b) && !relevant(o)) { if ((o.status || 'open') === 'open' && st !== 'open') byOthers.resolved++; continue; } // not this session's item — F2's count line covers it
      if ((o.status || 'open') !== st) {
        const verb = st === 'done' ? 'RESOLVED' : st === 'dropped' ? 'DROPPED' : 'REOPENED';
        blCh.push(`- Backlog ${verb} [${b.id}]: ${agentLine(b.text)}${b.resolvedBy && st !== 'open' ? `  _(by ${b.resolvedBy})_` : ''}`);
        continue; // the status flip is the headline — skip lesser deltas
      }
      const oldClaims = o.claimedBy || [], newClaims = b.claimedBy || [];
      const gained = newClaims.filter((x) => !oldClaims.includes(x));
      const lost = oldClaims.filter((x) => !newClaims.includes(x));
      if (gained.length) blCh.push(`- Backlog CLAIMED [${b.id}]: ${agentLine(b.text)}  _(by ${gained.join(', ')})_`);
      if (lost.length) blCh.push(`- Backlog UNCLAIMED [${b.id}]: ${agentLine(b.text)}  _(${lost.join(', ')} handed it back)_`);
      // a snapshot taken before priorities existed carries no `p` — that is not a change
      if (st === 'open' && o.p !== undefined && o.p !== normalizePriority(b.priority)) blCh.push(`- Backlog priority ${o.p} → ${normalizePriority(b.priority)} [${b.id}]: ${agentLine(b.text)}`);
      if (st === 'open' && o.text !== b.text) blCh.push(`- Backlog item reworded [${b.id}]: ${agentLine(b.text)}`);
      else if (st === 'open' && (b.detail ? this._h(b.detail) : '') !== (o.d || '')) {
        blCh.push(`- Backlog item detail updated [${b.id}]: ${agentLine(b.text)}  _(† \`vibespace-task ${gid}show --full\`)_`);
      }
    }
    for (const [, o] of oldById) if ((o.status || 'open') === 'open' && relevant(o)) blCh.push(`- Backlog REMOVED [${o.id}]: ${agentLine(o.text)}`);
    const nBlChanges = blCh.length;
    if (blCh.length > 15) {
      const extra = blCh.length - 15;
      blCh.length = 15;
      blCh.push(`- … +${extra} more backlog changes  _(\`vibespace-task ${gid}backlog\`)_`);
    }
    ch.push(...blCh);
    if (nBlChanges) bits.push(`${nBlChanges} backlog change${nBlChanges > 1 ? 's' : ''}`);
    if (byOthers.parked.length || byOthers.resolved) {
      const hi = byOthers.parked.filter((b) => normalizePriority(b.priority) === 'high').map((b) => b.id);
      const said = [];
      if (byOthers.parked.length) said.push(`${byOthers.parked.length} parked${hi.length ? ` (${hi.length} HIGH [${hi.slice(0, 4).join(', ')}${hi.length > 4 ? `, +${hi.length - 4}` : ''}])` : ''}`);
      if (byOthers.resolved) said.push(`${byOthers.resolved} resolved`);
      ch.push(`- Backlog: ${said.join(', ')} by others since your last update — \`vibespace-task ${gid}backlog\``);
      bits.push('backlog by others');
    }
    // ── the Context table (lane task-group-context): rows removed are named; rows added or changed are re-told at their
    // depths within a slice of the update's room (the same plan the full context prints)
    const retold = new Set(), landed = []; let lists = null;
    // 主开发 r18286: what was owed and is read now, by its path, and the lines that tell it (`landed`)
    // 主开发 r18331: and a row that could be read and may not be now, or the other way round, itself or a folder below it: told again as it is, and none of its files is new or removed for it
    const rows = this._toldRows(t), no = [markedIn(oldSig, NO_MARK), markedIn(newSig, NO_MARK)], turnedNo = [...no[0], ...no[1]].filter((p) => !no[0].has(p) || !no[1].has(p));
    // (the innermost row whose telling comes to it says it: a file that may not be opened is seen by one told with its text alone, a folder's list by one told 文件名 too; one told 只说明 only where its own line says it)
    // (what was refused is asked of the side that refused it: a folder that may not be listed can be a file by now, which its name's row lists; the file of a row of its own is in the other side's entries alone)
    const files = [oldSig, newSig].map((s) => new Set(sigEntries(s).filter((e) => !e.startsWith(LATE_MARK) && !e.startsWith(NO_MARK)).map(pathOf))), turnedRows = new Set(turnedNo.flatMap((p) => {
      const at = rows.filter((it) => it.x && it.x.abs === p), opens = no[0].has(p), side = opens ? 0 : 1, deep = files[side].has(sigEsc(p)) || (at.length && files[1 - side].has(sigEsc(p))) ? 2 : 1, sees = rows.filter((it) => it.x && it.x.abs && (p === it.x.abs || p.startsWith(it.x.abs + '/')) && deepOf(TC.chosenTell(it.row, it.x.kind)) >= deep), top = Math.max(0, ...sees.map((it) => it.x.abs.length));
      return [...sees.filter((it) => it.x.abs.length === top), ...at.filter((it) => it.x.no || opens || !sees.length)];   // (`opens`: its own line may have said it too)
    })), underTurned = (p, top) => turnedNo.some((q) => (q === top || q.startsWith(top + '/')) && (q.endsWith('/') ? p.startsWith(q) && !p.slice(q.length).includes('/') : p === q || p.startsWith(q + '/')));
    const turned = [...turnedRows].map((it) => it.x.abs), late1 = this.owedRead(oldSig, newSig).flatMap((p) => { const its = rows.filter((it) => it.x && it.row.path === p).map(nameOf); return its.length ? its : [p]; });
    const owed = [...late1, ...turned], tells = (plan) => { for (const r of plan.rows) if (r.x && owed.includes(nameOf(r)) && TC.chosenTell(r.row, r.x.kind) !== 'note') landed.push({ path: nameOf(r), text: r.lines.map((l) => '  ' + l).join('\n') }); };
    if (rowsChanged) {
      const keys = this._ctxKeys(t);
      const was = new Map(snap.ctxRows.map((r) => [r.k, r]));
      const now = new Set(keys.map((r) => r.k));
      const less = [], table = this._choiceOf(t) ? new Set(this._whole(() => this._toldRows(t)).map((it) => it.k)) : null;   // (row B-5418: a row that stands, and that this member is told no more)
      for (const r of snap.ctxRows) if (!now.has(r.k)) {
        if (table && table.has(r.k)) { if (!(/^[@^]/.test(r.k) && this._state.tasks[r.k.slice(1)])) less.push(agentLine(r.path)); continue; }   // (a group's own line goes with its last row)
        if (table && keys.some((x) => x.path === r.path && !was.has(x.k))) continue;   // (it moved to another table, and is told below where it stands now)
        // lane lg-group-parents (the U4 read, 6): an inherited row's removal says where it came from, never a raw key
        const m = /^\^([^:]+)(?::(.*))?$/.exec(String(r.k || ''));
        if (m && m[2] === undefined) ch.push(`- No Context rows are inherited from the parent Task Group ${agentLine(m[1])} any more`);
        else if (m) ch.push(`- Context row REMOVED (it was inherited from the parent Task Group ${agentLine(m[1])}): ${agentLine(m[2])}`);
        else ch.push(`- Context row REMOVED: ${agentLine(r.path)}`);
      }
      if (less.length) ch.push(`- Context row${less.length > 1 ? 's' : ''} not told to you automatically any more (\`vibespace-task ${gid}show --full\` has ${less.length > 1 ? 'them' : 'it'}): ${less.slice(0, 8).join(', ')}${less.length > 8 ? `, and ${less.length - 8} more` : ''}`);   // (one line, however many: what is told from now on needs the room)
      const touched = keys.filter((r) => !was.has(r.k) || was.get(r.k).h !== r.h);
      if (touched.length) {
        for (const r of touched) { retold.add(r.k); if (other && !was.has(r.k)) anew.add(r.k); }
        const plan = this._ctxPlan(t, 2400, { ctxBase, gid, only: new Set(touched.map((r) => r.k)), late });
        if (plan.rows.some((r) => r.level !== r.chosen && r.x && owed.includes(nameOf(r)))) return null;   // (as below: its list was owed)
        tells(plan);
        ch.push(`- Context row${touched.length > 1 ? 's' : ''} ${other ? [touched.some((r) => !was.has(r.k)) && 'told to you automatically from now on', touched.some((r) => was.has(r.k)) && 'CHANGED'].filter(Boolean).join(', or ') : touched.every((r) => !was.has(r.k)) ? 'ADDED' : 'ADDED or CHANGED'} — as told now:`, ...plan.lines.map((l) => '  ' + l));
      }
      bits.push('context table changed');
    }
    if (oldSig !== newSig && this._hasTold(t)) {
      // Signature format is path:size:mtime joined by | (contextSignature — absolute paths; a legacy
      // contextDirSignature's are relative to the notes folder; % and | escaped there) — peel size:mtime off the END
      // so paths containing ':' stay intact, then unescape the path.
      const parseSig = (s) => {
        const m = new Map();
        for (const e of sigEntries(s)) {
          if (e.startsWith(LATE_MARK) || e.startsWith(NO_MARK)) continue;
          const i = e.lastIndexOf(':'); if (i < 0) continue;
          const j = e.lastIndexOf(':', i - 1); if (j < 0) continue;
          m.set(e.slice(0, j).replace(/%7C/g, '|').replace(/%25/g, '%'), e.slice(j));
        }
        return m;
      };
      const a = parseSig(oldSig), b = parseSig(newSig);
      const notesAbs = this.contextDirOf(t);
      const abs = (p) => (p.startsWith('/') ? p : notesAbs ? notesAbs + '/' + p : p);
      // 主开发 r18286: a row that was told without its files, or whose list had no room, read since: told again as it is now (its list, or that it is empty, or gone), once, BEHIND the lines of
      // changed files (what is cut off the end comes again, and those do not). A row told 只说明 by now lists none, and one that a parent gives the group is the parent's to tell where the
      // conversation is in that group too (`own`). Where it would step down in the room of an update, the full delivery has the room its table had
      const came = new Set(rows.filter((it) => !it.head && !it.gone && it.x && owed.includes(nameOf(it)) && !retold.has(it.k) && TC.chosenTell(it.row, it.x.kind) !== 'note' && !(it.row.fromParent && own && own.has(it.from.id))).map((it) => it.k)), read = [];
      const words = new Set([...turnedRows].filter((it) => !it.head && !it.gone && !retold.has(it.k) && TC.chosenTell(it.row, it.x.kind) === 'note' && !(it.row.fromParent && own && own.has(it.from.id))).map((it) => it.k));   // (told by its words alone it has no list that could come again: a line of the update like any other, before those that are cut first)
      if (words.size) { ch.push(`- Context row${words.size > 1 ? 's' : ''} that ${thisMachine()} reads differently now — as told now:`, ...this._ctxPlan(t, 2400, { ctxBase, gid, only: words, late }).lines.map((l) => '  ' + l)); bits.push('context rows read differently'); }
      if (came.size) {
        const plan = this._ctxPlan(t, 2400, { ctxBase, gid, only: came, late });
        if (plan.rows.some((r) => r.level !== r.chosen)) return null;
        tells(plan);
        const why = [...(late1.length ? ['not told in full before'] : []), ...([...turnedRows].some((it) => came.has(it.k)) ? [`that ${thisMachine()} reads differently now`] : [])].join(', or ');
        read.push(`- Context row${came.size > 1 ? 's' : ''} ${why} — as read now:`, ...plan.lines.map((l) => '  ' + l));
      }
      const changed = new Map();   // told item → { upd, add, del } (paths relative to the row)
      const told = rows.filter((it) => !it.head && !it.gone && it.x && it.x.abs && !late1.includes(it.x.abs) && (it.x.kind === 'dir' || it.x.kind === 'file') && !anew.has(it.k) && !(retold.has(it.k) && TC.chosenTell(it.row, it.x.kind) === 'note'));   // (a list that was owed is told whole, above: no file of it is new; of a row that is told 只说明 from now on none is gone)
      // a path may sit under several rows (a folder row and a file row inside it) — each row hears it at its own depth
      const itemsOf = (p) => told.filter((it) => (it.x.kind === 'file' ? p === it.x.abs : p.startsWith(it.x.abs + '/')));
      const note = (p, kind) => {
        const ap = abs(p); if (ctxBase && notesAbs && ap.startsWith(notesAbs + '/') && isKept(ap)) return;   // (_toldFiles)
        for (const it of itemsOf(ap)) {
          if (kind !== 'upd' && underTurned(ap, it.x.abs)) continue;   // (what lies under a part of this row that may not be read any more is not gone, and under one that may be again it is not new: the row that says so is told above. A row INSIDE that part hears of its own files as ever, 主开发 r18386)
          if (kind === 'add' && landed.some(({ path: p }) => (ap === p || ap.startsWith(p + '/')) && p.startsWith(it.x.abs + '/'))) continue;   // (a list that this text tells names its files itself: they are not new again under a row ABOVE it. A row inside it hears of them as ever, 主开发 r18348)
          if (!changed.has(it)) changed.set(it, { upd: [], add: [], del: [] });
          changed.get(it)[kind].push(it.x.kind === 'file' ? '' : ap.slice(it.x.abs.length + 1));
        }
      };
      for (const k of b.keys()) if (a.has(k) && a.get(k) !== b.get(k)) note(k, 'upd');
      for (const k of b.keys()) if (!a.has(k)) note(k, 'add');
      for (const k of a.keys()) if (!b.has(k)) note(k, 'del');
      for (const [it, c] of changed) {
        // a file told by its CONTENTS changed ⇒ the agent needs the new text: the full delivery re-tells it
        const lvl = TC.chosenTell(it.row, it.x.kind);
        const keys = (it.row.keys || TC.KEY_FILES).map((k) => k.toLowerCase());
        const told1 = (rel) => lvl === 'contents' || (lvl === 'index' && !rel.includes('/') && keys.includes(rel.toLowerCase()));
        if (!came.has(it.k) && [...c.upd, ...c.add, ...c.del].some(told1)) return null;   // (…and a row that is told anew above has its texts there)
      }
      for (const [it, c] of changed) {
        if (it.x.kind === 'file') {
          // a file row told by name: its folder row (if any) names the change, else its own line does
          if ([...changed.keys()].some((o) => o !== it && o.x.kind === 'dir' && it.x.abs.startsWith(o.x.abs + '/'))) continue;
          ch.push(`- ${agentLine(this._shown(it.x, ctxBase, notesAbs))} — ${c.del.length ? 'removed' : c.add.length ? 'is there now' : 'updated'}`);
          if (!bits.includes('shared files changed')) bits.push('shared files changed');
          continue;
        }
        const shown = this._shown(it.x, ctxBase, notesAbs);
        const isNotes = notesAbs && it.x.abs === notesAbs;
        const list = (arr) => arr.slice(0, 8).map((p) => `${agentLine(shown)}${p ? '/' + agentLine(p) : ''}`).join(', ') + (arr.length > 8 ? ` (+${arr.length - 8} more)` : '');
        const fbits = [];
        if (c.upd.length) fbits.push(`updated ${list(c.upd)}`);
        if (c.add.length) fbits.push(`new ${list(c.add)}`);
        if (c.del.length) fbits.push(`removed ${list(c.del)}`);
        if (fbits.length) { ch.push(isNotes ? `- Shared context folder files — ${fbits.join('; ')}` : `- Files under ${agentLine(shown)} — ${fbits.join('; ')}`); if (!bits.includes('shared files changed')) bits.push('shared files changed'); }
      }
      if (read.length) { lists = { from: ch.length, n: read.length }; ch.push(...read); bits.push('context rows told in full'); }
    }
    const fresh = (t.progress || []).filter((p) => p.at > (snap.lastProgressAt || 0));
    let act = null;
    if (fresh.length) {
      const pick = this.renderNewActivity(t, fresh, { sessionKey, sessionName, snap });
      const lines = pick(ACTIVITY_ROOM);
      if (lines.length) { act = { from: ch.length, room: ACTIVITY_ROOM, pick }; ch.push(...lines); bits.push(`${fresh.length} new activity`); }
    }
    const out = { lines: ch, bits };
    // the activity section's RE-PICK (F1) rides the result unenumerated: a block over its cap shrinks it by a smaller room
    // (renderDiffBlock / renderContextDiffMulti) — the result's shape stays { lines, bits }
    if (act) Object.defineProperty(out, 'act', { value: act });
    if (landed.length) Object.defineProperty(out, 'landed', { value: landed });   // …and the lists that were owed: a text cut before their end has not told them (the route asks)
    if (lists) Object.defineProperty(out, 'lists', { value: lists });   // …and where they stand in `lines` (listsLast)
    return out;
  }

  // THE NEW ACTIVITY OF AN UPDATE (lane injection-relevance, 2026-10-24). The owner asked whether a member's model can
  // fail to learn that something it needs EXISTS; the injection audit replayed the store through these renderers: half of
  // the other sessions' lines logged inside a member's span never reached it (97 % to the count of 8, which sat at the
  // cadence's p90), a sixth of the lines ADDRESSED to it among them, a third of the 8 slots repeating its OWN lines.
  // Inside the same 8 lines / 2200 B now: the member's own lines are COUNTED, never repeated; the others' are RANKED —
  // 0 addressed to it (its key or uuid head, its name — whole, or an identifier-like word of it: a peer writes
  // `injection-relevance` for «lane injection-relevance» — a backlog id it parked or claims), 1 group-wide (an ask /
  // blocked / needs-input word, an open HIGH id), 2 the rest, 3 a cleared entry (its words are gone) — newest first inside
  // a rank; a line that does not fit is SKIPPED (never `break`); the picked ones print in TIME order. Every session left
  // out is NAMED above them (≤ 6 digest lines + ONE overflow line; a cleared entry is never quoted — a clear is not news):
  // existence before text, so any cut takes text first. Returns pick(room) → the section's lines ([] when only the
  // member's own lines are new); a block over its cap re-picks under a smaller room (F1: the lowest-ranked, oldest go).
  renderNewActivity(t, fresh, { sessionKey = null, sessionName = '', snap = null } = {}) {
    const key = sessionKey ? String(sessionKey) : '';
    const needles = [];
    if (key) {
      needles.push(key.toLowerCase());
      const head = /^[0-9a-z]{8}/i.exec(key.slice(key.indexOf(':') + 1));
      if (head) needles.push(head[0].toLowerCase());
    }
    const name = String(sessionName || '').trim().toLowerCase();
    if (name.length >= 3) needles.push(name, ...name.split(/\s+/).filter((w) => w !== name && w.length >= 5 && /[-_0-9]/.test(w) && /^[a-z0-9._-]+$/.test(w)));
    const its = (b) => !!key && (b.addedBy === key || (b.claimedBy || []).includes(key));
    const mine = new Set([...(t.backlog || []), ...((snap && snap.backlog) || [])].filter((b) => b && b.id && its(b)).map((b) => String(b.id).toLowerCase()));
    const highs = new Set((t.backlog || []).filter((b) => b.id && (b.status || 'open') === 'open' && normalizePriority(b.priority) === 'high').map((b) => String(b.id).toLowerCase()));
    let own = 0;
    const rows = [];
    fresh.forEach((p, i) => {
      if (key && p.session === key) { own++; return; }
      const raw = String(p.note || '');            // per-entry cap so one long
      const clipped = raw.length > 200;            // note can't starve the diff
      const note = agentLine(raw, clipped ? 200 : 0); // clean slice (CJK has no spaces); the belt cuts BEFORE it judges (verify r4 F1)
      const tail = ` ${note}${(p.detail || clipped) ? ' †' : ''}${p.session ? ` _(${p.session})_` : ''}`;
      let rank = 3;
      if (!p.clearedAt) {
        const text = (raw + '\n' + String(p.detail || '')).slice(0, 4000).toLowerCase();
        const ids = text.match(/\bb-[0-9a-f]{4,8}\b/g) || [];
        rank = needles.some((n) => text.includes(n)) || ids.some((x) => mine.has(x)) ? 0
          : GROUP_WIDE_RE.test(text) || ids.some((x) => highs.has(x)) ? 1 : 2;
      }
      rows.push({ i, p, rank, tail, min: Buffer.byteLength(tail, 'utf-8') + 5, line: null, len: 0 });   // min: the line's bytes before its time
    });
    if (!rows.length) return () => [];
    const order = rows.slice().sort((a, b) => a.rank - b.rank || b.i - a.i);
    // the time is formatted only for a row that may still fit, once (the owner's-clock format costs ~0.15 ms a line:
    // a 500-line burst spent ~55 ms on lines it never printed)
    const lineOf = (r) => { if (r.line === null) { r.line = `  - ${this._tsShort(r.p.at)}${r.tail}`; r.len = Buffer.byteLength(r.line, 'utf-8') + 1; } return r.len; };
    return (room) => {
      const told = new Set();
      for (const r of order) { if (told.size >= 8) break; if (r.min > room || lineOf(r) > room) continue; told.add(r); room -= r.len; }
      const bySession = new Map();
      for (const r of rows) {
        if (told.has(r)) continue;
        const k = r.p.session || '';
        let g = bySession.get(k);
        if (!g) bySession.set(k, (g = { k, n: 0, addressed: 0, best: 9, last: -1, quote: null }));
        g.n++; if (r.rank === 0) g.addressed++;
        g.best = Math.min(g.best, r.rank); g.last = Math.max(g.last, r.i);
        if (!r.p.clearedAt) g.quote = r;   // rows run oldest → newest: the last one kept is its newest
      }
      const sessions = [...bySession.values()].sort((a, b) => a.best - b.best || b.last - a.last);
      const digest = sessions.slice(0, 6).map((g) => `  - ${g.k || 'unattributed'} logged ${g.n} more${g.addressed ? ` (${g.addressed} addressed to you)` : ''}${g.quote ? ` — newest: "${agentLine(g.quote.p.note, 48)}"` : ''}`);
      const rest = sessions.slice(6);
      if (rest.length) {
        const n = rest.reduce((a, g) => a + g.n, 0), addressed = rest.reduce((a, g) => a + g.addressed, 0);
        digest.push(`  - … ${n} more from ${rest.length} other session${rest.length === 1 ? '' : 's'}${addressed ? ` (${addressed} addressed to you)` : ''}`);
      }
      const picked = rows.filter((r) => told.has(r)).map((r) => r.line);
      const first = [...told].filter((r) => r.rank === 0).length;
      const more = rows.length - told.size;
      const head = `- New activity (${fresh.length}${own ? `, ${own} of them yours — not repeated` : ''})${more ? ` — ${told.size} told${first ? ` (${first} addressed to you first)` : ''}, ${more} more below by session` : ''}:${picked.some((l) => l.includes(' †')) ? '  _(† = has detail)_' : ''}`;
      return [head, ...digest, ...picked];
    };
  }

  // ONE group's delta as a standalone <vibespace-task-update> block.
  // Back-compat single-group API: computes + renders. Returns null (fall back
  // to full) / '' (no-op change, skip) / the block.
  renderContextDiff(id, snap, { multi = false, ctxBase = null, oldSig = '', newSig = '', sessionKey = null, sessionName = '' } = {}) {
    const gid = multi ? `--group ${id} ` : '';
    const r = this.diffChanges(id, snap, { gid, ctxBase, oldSig, newSig, sessionKey, sessionName });
    if (r === null) return null;
    if (!r.lines.length) return '';
    return this.renderDiffBlock(id, r, { multi, ctxBase });
  }

  // Render a single group's precomputed diffChanges result as a block.
  renderDiffBlock(id, changes, { multi = false, ctxBase = null, cap = 5000 } = {}) {
    const t = this.get(id);
    const notesAbs = this._notesTold(t);
    const gid = multi ? `--group ${t.id} ` : '';
    const laid = (ls) => { const p = listsLast(changes, ls); return [...p.own, ...p.lists]; };
    let ch = laid(changes.lines); // cap loop mutates
    const head = [
      '<vibespace-task-update>',
      // TASK.md pointer is LOCAL-only: the remote ctx rsync excludes
      // .vibespace/, so <ctxBase>/.vibespace/TASK.md never exists on a host.
      `Task Group "${agentLine(t.title)}" (${t.id}) changed since your last update — DELTAS ONLY below; everything else you already know still stands. Full current state: \`vibespace-task ${gid}show --full\`${notesAbs && !ctxBase ? ` (or \`${agentLine(notesAbs)}/.vibespace/TASK.md\`)` : ''}.`,
      '',
    ];
    // Hard cap ~5KB (`cap`: less when the route fits the block into what is left). The activity sits last = the safest
    // to lose, and it shrinks FIRST by a RE-PICK under a smaller room (F1, lane injection-relevance: its lowest-ranked,
    // OLDEST lines go — a pop from the end took the NEWEST — and the digest naming every session left out stays); only
    // then are change lines dropped from the END (the full-state pointer in the header always survives).
    const act = changes.act;
    const over = () => Buffer.byteLength([...head, ...ch, '</vibespace-task-update>'].join('\n'), 'utf-8') - cap;
    for (let room = act ? act.room : 0; room > 0 && over() > 0;) {
      room = Math.max(0, room - Math.max(128, over()));
      ch = laid([...changes.lines.slice(0, act.from), ...act.pick(room)]);
    }
    let dropped = 0;
    let lines = [...head, ...ch, '</vibespace-task-update>'];
    while (Buffer.byteLength(lines.join('\n'), 'utf-8') > cap && ch.length > 1) {
      ch.pop(); dropped++;
      lines = [...head, ...ch, `- … (+${dropped} more lines — \`vibespace-task ${gid}show --full\`)`, '</vibespace-task-update>'];
    }
    return lines.join('\n');
  }

  // SEVERAL groups changed on one turn → ONE combined block, LAYERED like
  // renderMultiContext (same directive class as 2.68.0): stacking per-group
  // blocks one after another meant a ~2KB persisted-preview truncation could
  // show ONLY the first group — the agent never learned the FACT that a second
  // group also changed (user directive). The HEADER enumerates every changed
  // group with a phrase summary, so truncation can only cost details, never
  // the existence of a group's update; per-group sections follow SMALLEST
  // FIRST (a big group's bulk truncates last, and the tail-drop hits it first),
  // the lists that were owed behind all of them, under their group's name again: what is cut of a list comes again.
  // items: [{ id, changes }] from diffChanges, each with non-empty lines.
  renderContextDiffMulti(items, { cap = 6500 } = {}) {
    const metas = items
      .map((it) => ({ ...it, t: this.get(it.id), size: Buffer.byteLength(it.changes.lines.join('\n'), 'utf-8') }))
      .sort((a, b) => a.size - b.size);
    const enumStr = metas.map((m) => `"${agentLine(m.t.title)}" (${m.t.id}): ${m.changes.bits.join(' + ') || 'changed'}`).join(' · ');
    const head = [
      '<vibespace-task-update>',
      `${metas.length} of your Task Groups changed since your last update — DELTAS ONLY below; everything else you already know still stands. Changed: ${enumStr}. Full state per group: \`vibespace-task --group <id> show --full\`.`,
    ];
    let body = [];
    const build = () => { const at = metas.map((m) => listsLast(m.changes, m.lines)); body = []; for (const part of ['own', 'lists']) metas.forEach((m, i) => { if (at[i][part].length) body.push('', `## "${agentLine(m.t.title)}" (${m.t.id})`, ...at[i][part]); }); };
    build();
    // Cap ~6.5KB total (`cap`: less when the route fits the block into what is left). F1 (lane injection-relevance): the
    // biggest group's activity (it sits last) is RE-PICKED under a smaller room first, then the next group's — the
    // lowest-ranked, OLDEST lines go, never the newest, each digest stays. Only then are body lines dropped from the END;
    // a section emptied down to its heading loses the heading too. The enumeration header always survives, so no
    // group's update can vanish.
    const size = () => Buffer.byteLength([...head, ...body, '</vibespace-task-update>'].join('\n'), 'utf-8');
    for (let i = metas.length - 1; i >= 0 && size() > cap; i--) {
      const m = metas[i], act = m.changes.act;
      for (let room = act ? act.room : 0; room > 0 && size() > cap;) {
        room = Math.max(0, room - Math.max(128, size() - cap));
        m.lines = [...m.changes.lines.slice(0, act.from), ...act.pick(room)];
        build();
      }
    }
    let lines = [...head, ...body, '</vibespace-task-update>'];
    let over = false;
    while (Buffer.byteLength(lines.join('\n'), 'utf-8') > cap && body.length > 3) {
      body.pop(); over = true;
      while (body.length && (body[body.length - 1].startsWith('## ') || body[body.length - 1] === '')) body.pop();
      lines = [...head, ...body, `- … (truncated — per-group \`vibespace-task --group <id> show --full\`)`, '</vibespace-task-update>'];
    }
    return lines.join('\n');
  }

  // Reverse lookup: every NON-archived Task Group this session belongs to, by
  // (a) explicit membership (sessions[] holds its key), (b) an auto-include
  // folder matching its cwd, or (c) the group it was spawned into
  // (initialGroupId — covers the window before the async UI bind lands).
  // Whoever was TAKEN OUT of a group (`left`, row B-34bd) is in it by (a) alone: task-membership isMemberOf, THE one question.
  // lane new-session-form: the New Session form spawns into SEVERAL groups —
  // `initialGroupIds` is that LIST (selection order; the session's
  // `_initialGroupIds`), joined with the single `initialGroupId` older callers
  // pass. Belonging is LIVE: a UI bind/drag or a folder change takes effect on the
  // agent's next turn with no respawn (fixes the old bind≠context gap). Returns
  // full task objects, stable order.
  //
  // lane groups-sweep-on-change commit 2 — MEMBERSHIP IS AN INDEX. Callers ask per prompt (agent-routes prompt-context,
  // server.js ctxGroupsOf), per roster build × every live session (roster-pass), per agent call / route (task-context,
  // resolveAgentGroup, jobs, msg endpoints — every session per send) and per grant / mount check (mounts-plugins-wiring,
  // spawn caps, automations, peer cards, apps access); the walk below looped every group per call and, per group, built
  // the Context rows' cache key by serializing them. The index (_memberIndex) holds what membership reads, once per store
  // revision: the unarchived groups in the answer's order, each one's session-key Set and its resolved discover folders,
  // and a result map keyed by the call's own strings. Its truth:
  //  · the store moved (rev) ⇒ memberSig is asked: what membership reads unchanged ⇒ the index stays (a progress line
  //    every few seconds costs one signature, not a rebuild); changed ⇒ rebuilt;
  //  · a group's folders are the ones _res holds NOW: the index keeps the very cache entry they came from and re-derives
  //    them when that entry is gone or past its 4 s bound — a folder created on disk is seen within it, as by the walk;
  //  · the result map is bounded (MEMBER_RESULTS_MAX) and dropped when the store or a folder list moves;
  //  · ON ANY DOUBT THE WALK ANSWERS, said nowhere: a call shape the index does not key (a non-string key / cwd), a record
  //    that is not an object or whose createdAt is not a number, any throw while the index is read or built. A stat that
  //    throws, a symlink loop, a cwd that no longer exists are the walk's own answers (_kindOf ⇒ missing, the realpath ⇒
  //    the cwd alone) — the index reads the same _res / _realOf, so it gives them; never a throw into a grant check.
  //
  // B-df5f — A FOLDER IS RESOLVED ON THE MACHINE IT BELONGS TO, OR NOT AT ALL: `hostId` (the session's machine, a parameter —
  // never a branch on which machine) names a conversation of ANOTHER machine; its cwd is matched as written (or by a
  // `realCwd` its own machine resolved), never through the hub's realpath — a path of the other machine that exists on the
  // hub as a symlink would resolve to the hub's target and match a group it should not (or miss one).
  groupsForSession(args = {}) {
    if (args && args.asStart) return this._groupsForSessionWalk(args, false, { started: startedIn(args.initialGroupId, args.initialGroupIds), early: null, reading: false });   // row B-0848: the start call of a window's next conversation, told what the window's start gave: words alone, nobody is a member by it
    if (this._ofNobody(args)) return [];
    let ans = null;
    try { ans = this._memberAnswer(args || {}); } catch { ans = null; }   // a doubt: the walk answers
    if (ans) this._mixStats.answers++;
    else { this._mixStats.walks++; ans = this._groupsForSessionWalk(args); }
    // B-55dc THE LAW «nobody loses anything on an answer still being read»: the answer says, as a NON-enumerable flag,
    // whether a path it depended on is not read yet — a site that would REVOKE / END / DROP on «not a member» does
    // nothing while it is up and re-judges at the store's signal when the read lands (a grant may refuse: it is asked again)
    if (Array.isArray(ans) && this.membershipUnread(args)) { Object.defineProperty(ans, 'unread', { value: true, enumerable: false }); this._handedUnread = true; }
    // row B-16eb: …and so it is while a group holds it by nothing but its start, and whether the start began it is still being asked. `asking` names those: a door that lets someone REACH IN by them refuses
    const asks = Array.isArray(ans) ? this._startAlone(args || {}, ans) : [];
    if (asks.length) { Object.defineProperty(ans, 'unread', { value: true, enumerable: false }); Object.defineProperty(ans, 'asking', { value: asks.map((t) => t.id), enumerable: false }); this._handedStart = true; }
    return ans;
  }

  /** B-55dc: the member groups' IDS, carrying the drawing door's `unread` flag (a `.map` would drop it) — server.js's two
   *  synchronous wrappers (the exit's and the window reach's `groupsOf`) read this, so a re-judge there can keep.
   *  row B-96a4: A LIST FOR A GRANT'S FACTS — the archived groups of the conversation ride it, and every group still being read, each under grant-model's mark. Whoever
   *  asks «is it in that group» or draws a name asks groupsForSession, or grant-model livingOf over this */
  memberIds(args = {}) {
    const gs = this.groupsForSession(args) || [];
    const mine = gs.map((g) => g.id), a = args || {}, ids = [...mine, ...this._keptMarks(mine, [a.sessionKey, ...(a.alsoKeys || [])]), ...this.livingMarks(args, gs), ...this.archivedMarks(args)];
    if (gs.unread) Object.defineProperty(ids, 'unread', { value: true, enumerable: false });
    if (gs.asking) Object.defineProperty(ids, 'asking', { value: gs.asking, enumerable: false });   // row B-16eb
    return ids;
  }

  /** row B-5418 — WHAT A TEAM KEEPS FROM THIS ONE (team-record thingsKept, by the names `keys` it goes by), as grant-model's marks beside the living groups `ids` it is of: `<team>#not:<thing>`. A row of that thing gives it nothing by the team */
  _keptMarks(ids, keys) { return ids.flatMap((id) => { const t = this._state.tasks[id]; return t && TR.isTeam(t) ? TR.thingsKept(t.led, t.sessions, keys).map((x) => markNot(id, x)) : []; }); }

  /** row B-0848: this ask is of a window that is nobody now: it is in no group, by its start, by its folder or by a list */
  _ofNobody(args) { const k = args && args.sessionKey; if (typeof k !== 'string' || !k.startsWith('webui:')) return false; try { return this._isNobody(k) === true; } catch { return false; } }

  /** row B-96a4 — AN ARCHIVED GROUP GIVES NOTHING AND STILL LEAVES ITS CONVERSATIONS OUT: the archived groups this ask is of, by the one question
   *  the living ones are asked (the same index entry, the walk on any doubt), as grant-model's marks — `<id>#out`, and `<id>#reading` for one
   *  whose folder rows were never read and could bring the ask in. `unread` never says that one: the living answer does not hang on it. */
  archivedMarks(args = {}) {
    if (this._ofNobody(args)) return [];
    const a = args || {};
    let out = null;
    try { out = this._memberAnswer(a, true); } catch { out = null; }
    if (!out) out = this._groupsForSessionWalk(a, true);
    const reading = this._archivedReading(a, out);
    if (reading.length) { this._handedUnread = true; this._noteReading(a); }   // …the landing that ends it re-judges whoever was refused, or kept, on it
    return [...out.filter((g) => !reading.includes(g)).map((g) => markOut(g.id)), ...reading.map((g) => markReading(g.id))];
  }
  /** …and A LIVING GROUP BESIDE THE ANSWER `gs` THAT MAY HOLD THIS ASK (主开发 r16057): the living answer gives it nothing, and a row that leaves the group
   *  out must not read that as «not of it». The same mark, by the same bound; what the answer holds stays plain */
  livingMarks(args = {}, gs = []) {
    const a = args || {}, open = this._mayHold(a, this._askRows(false)).filter((t) => !gs.includes(t));
    if (open.length) { this._handedUnread = true; this._noteReading(a); }
    return open.map((t) => markReading(t.id));
  }
  /** the archived groups, or the living ones, as the one question reads them: the index's rows, else made here (its doubt) */
  _askRows(archived) {
    const ix = this._memberIndex();   // its rows hold each group's member list ready
    if (ix) return archived ? ix.archived : ix.groups;
    return Object.values((this._state && this._state.tasks) || {}).filter((t) => t && typeof t === 'object' && !!t.archived === archived).map((t) => ({ t, ...memberRowOf(t, () => [], () => this._teamsUnder(t.id)) }));
  }
  /** …the archived groups that MAY hold this ask and are not SURE to (`out` holds it; _sureOf), by the one question, asked over the folders a read still owed could bring:
   *    a relative row not read               any of its candidate folders (_unreadFolders): still «reading», or on a mount that does not answer;
   *    the conversation's own folder unread  (it may be a link to anywhere) any archived group that finds conversations by a folder of this machine.
   *  So a folder that never answers holds back only a conversation that works where that row could lead, never everybody. A conversation of
   *  another machine waits for no read of the hub's. */
  _archivedReading(a = {}, out = null) {
    const found = this._mayHold(a, this._askRows(true));
    if (!found.length) return [];
    const sure = out || this._groupsForSessionWalk(a, true);
    return found.filter((t) => !sure.includes(t) || !this._sureOf(t, a)).sort(byAge);
  }
  /** a group the answer found this ask in, and no mount that does not answer had a say in it: where one did, a relative row was taken for the next
   *  folder it could mean (home's, say) and would mean the one behind the mount */
  _sureOf(t, a) {
    if (!this._ctxRows(t).some(RELATIVE_FIND)) return true;
    const res = this._doubtRes(t);
    return res === this._memberRes(t) || isMemberOf(memberRowOf(t, () => memberFolders(this._ctxRows(t), res), () => this._teamsUnder(t.id)), this._askOf(a));
  }
  /** what the one question is asked with (isMemberOf), of a call's own arguments */
  _askOf({ sessionKey, alsoKeys, cwd, realCwd, hostId, initialGroupId, initialGroupIds }) {
    const st = this._startSeen({ initialGroupId, initialGroupIds });
    return { keys: this._askedKeys(sessionKey, alsoKeys, st.early), own: this._ownName(initialGroupIds), started: st.started, cwds: [cwd, this._realHere(cwd, realCwd, hostId)].filter(Boolean), hostId };
  }
  /** …of the groups `rows` (the index's, or memberRowOf's), those a folder not read yet could make the ask's */
  _mayHold(a, rows) {
    const { cwd, hostId } = a || {};
    if (typeof cwd !== 'string' || !cwd || onOtherMachine(hostId)) return [];
    const byFolder = rows.filter((g) => this._ctxRows(g.t).some((r) => DISCOVER(r) && typeof r.path === 'string' && !TC.isRemote(r.path)));
    if (!byFolder.length) return [];
    const ask = this._askOf(a), cwds = ask.cwds, own = cwds.length < 2 && this._ownFolderUnread(cwd);
    return byFolder.filter((g) => {
      if (!own && !this._ctxRows(g.t).some(RELATIVE_FIND)) return false;   // its folders are written in full: no read moves them
      const may = own ? [cwd] : this._unreadFolders(g.t, cwds, this._doubtRes(g.t)) || [cwd];   // null: the bound itself in doubt, counted
      return may.length > 0 && isMemberOf({ ...g, dirs: () => may.map((p) => ({ path: p, recursive: true, host: null })) }, ask);
    }).map((g) => g.t);
  }
  /** A LIST WITH SUCH A MARK CAN BE WRITTEN DOWN (a draft, a waiting word, an «always allow»), and its conversation can be over when it is judged:
   *  what the conversation was asked with is kept here by its own id, so the judgment asks again (_readingNow). In memory: after a start of the
   *  hub a stopped conversation's mark stays «not known», refused by name for the rows that leave that group out. */
  _noteReading(a) {
    const c = conversationOf(String((a && a.sessionKey) || '')), m = this._readingAsks || (this._readingAsks = new Map());
    if (!c) return;
    m.delete(c); if (m.size >= READING_ASKS_MAX) m.delete(m.keys().next().value);
    m.set(c, { sessionKey: a.sessionKey, alsoKeys: a.alsoKeys, cwd: a.cwd, realCwd: a.realCwd, hostId: a.hostId, initialGroupId: a.initialGroupId, initialGroupIds: a.initialGroupIds });
  }
  /** ids written down as «still being read» → what each is NOW for the conversation `who`: found (living or archived), still being read, or (in none of
   *  the three) not of the group. Nobody named, or nothing kept of that conversation: still being read, never a guess. `again` = it was asked anew,
   *  so the next judgment may know more. A group that lives again is asked as the archived one was (livingMarks): a mount that does not answer is no «no» */
  _readingNow(ids, who) {
    const a = ids.length && who && this._readingAsks ? this._readingAsks.get(conversationOf(String(who))) : null;
    if (!a) return { living: [], out: [], reading: ids, again: false };
    const list = this.memberIds(a), now = splitGroups(list), living = ids.filter((id) => now.living.includes(id)), out = ids.filter((id) => now.out.includes(id));
    return { living, out, reading: ids.filter((id) => !living.includes(id) && !out.includes(id) && now.reading.includes(id)), again: true };
  }
  /** the folder a conversation works in: its real path was never read (the ask starts it). A blocked or a storage one is never read: it is matched as written */
  _ownFolderUnread(cwd) { return path.isAbsolute(cwd) && !DOOR.blocked(cwd) && !SP.storageRootOf(cwd) && this._mfacts.real(cwd) === undefined; }
  /** the RELATIVE discover rows of `t` that are «reading» in `res` (its indexes) */
  _readingRows(t, res) { return this._ctxRows(t).map((r, i) => (RELATIVE_FIND(r) && res[i] && res[i].kind === 'reading' ? i : -1)).filter((i) => i >= 0); }
  /** …and the folders these rows could turn out to be that hold one of `near` (TC.relativeCandidates: home, the rooted rows, every earlier row's
   *  folder, each joined with the row's relative part): [] = none; null = the bound itself in doubt */
  _unreadFolders(t, near, res) {
    const at = this._readingRows(t, res);
    if (!at.length) return [];
    try { const c = TC.relativeCandidates(this._ctxRows(t), { home: this._home, near }, at); return at.flatMap((i) => c[i] || []); } catch { return null; }
  }
  /** _memberRes for who asks what a group LEAVES OUT (row B-96a4): a mount that does not answer (blocked by its door, or an error that states no
   *  fact) is a folder not read. The living answer passes over it, as before: there it only gives nothing. The folder such a mount hangs on is
   *  one (the living answer takes it so too); what is behind it is what nobody knows. Kept as _memberRes keeps */
  _doubtRes(t) {
    const res = this._memberRes(t);
    if (!res.some((x) => x && x.kind === 'blocked')) return res;
    const list = this._ctxRows(t), key = `blocked\u0001${this._resKey(list)}`, gen = this._mfacts.gen(), now = Date.now(), hit = this._mresCache.get(key);
    if (hit && hit.gen === gen && now - hit.at < 4000) return hit.res;
    const wide = TC.resolveRows(list, { home: this._home, kindOf: (a) => { const k = this._memberKindOf(a); return k !== 'blocked' ? k : DOOR.blocked(a) === a ? 'dir' : 'reading'; } });
    this._memberUnderInclude(list, wide, true);
    this._mresCache.set(key, { res: wide, at: now, gen });
    return wide;
  }

  /** 主开发 r14859, unit two — THE LAW «not read is never "not a member"»: the ids of the live groups whose RELATIVE discover
   *  row is «reading» for membership NOW (its candidate or a base above it not read: a storage row in flight or refused, which
   *  the deciding door never waits for and membershipUnread never names — _memberNeeds keeps local paths only). Such a row
   *  admits nothing (_memberUnderInclude), so an empty answer beside it is not «not a member»: an agent door asks this before
   *  it says so. A ROOTED row matches by its string whatever its kind — never here. No file call (the membership resolution).
   *  r14862 (b): given a conversation (`cwd`, `realCwd`, `hostId`), only the rows that COULD hold it count — one of the row's
   *  candidate folders (_unreadFolders) holds its folder or that folder's real path as last read; a relative row is the hub's, so a conversation of
   *  another machine is held by none. With no conversation: every reading row (the store's own view). */
  membershipRowsReading({ cwd = null, realCwd = null, hostId = null } = {}) {
    const out = [];
    const asked = typeof cwd === 'string' && !!cwd;
    if (asked && onOtherMachine(hostId)) return out;
    let cwds = [];
    if (asked) { let real = null; try { real = this._realHere(cwd, realCwd, hostId); } catch { real = null; } cwds = [cwd, real && real !== cwd ? real : null].filter(Boolean); }
    for (const t of Object.values((this._state && this._state.tasks) || {})) {
      if (!t || typeof t !== 'object' || t.archived) continue;
      let res = []; try { res = this._memberRes(t); } catch { res = []; }
      const could = asked ? this._unreadFolders(t, cwds, res) : this._readingRows(t, res);
      if (!could || could.length) out.push(t.id);   // null, a doubt in the bound itself: counted
    }
    return out;
  }

  /** B-55dc: does THIS ask's answer depend on a path not read yet? (a cwd whose realpath, or a discover group whose row,
   *  has no fact yet — every such read is started by the asking). A key alone depends on no file fact ⇒ false. */
  membershipUnread(args = {}) {
    const a = args || {};
    if (typeof a.cwd !== 'string' || !a.cwd) return false;
    // the ROWS half (a relative discover row whose candidates are not read) does not depend on the cwd — any such row could
    // move any cwd's answer (a safe over-flag: a keeping site keeps a little longer, never revokes on it): kept per landed
    // facts (gen) and store rev
    const gen = this._mfacts.gen(), rev = this.rev();
    let r = this._rowsUnread;
    if (!r || r.gen !== gen || r.rev !== rev) {
      let v = false;
      try { v = this._memberNeeds({}, { rowsOnly: true }).length > 0; } catch { v = false; }
      r = this._rowsUnread = { gen: this._mfacts.gen(), rev, v };
    }
    if (r.v) return true;
    // the CWD half: its realpath not read yet AND it could add a group (the rule _memberNeeds applies) — kept per cwd. A
    // conversation of ANOTHER machine (B-df5f: `hostId`) takes no hub realpath at all, so its cwd is never flagged for one
    if (a.realCwd || onOtherMachine(a.hostId) || !path.isAbsolute(a.cwd) || DOOR.blocked(a.cwd) || SP.storageRootOf(a.cwd)) return false;
    if (this._mfacts.real(a.cwd) !== undefined) return false;   // read already (the asking started it)
    const c = this._cwdMatters || (this._cwdMatters = new Map());
    const hit = c.get(a.cwd);
    if (hit && hit.gen === gen && hit.rev === rev) return hit.v;
    let v = false;
    try {
      const discover = (x) => x && Array.isArray(x.tags) && x.tags.includes('discover');
      v = Object.values((this._state && this._state.tasks) || {}).some((t) => t && typeof t === 'object' && !t.archived && this._ctxRows(t).some(discover) && !this.foldersOf(t).some((f) => insideFolder(a.cwd, f)));
    } catch { v = false; }
    if (c.size >= 4096) c.clear();
    c.set(a.cwd, { gen, rev, v });
    return v;
  }



  get _mixStats() { return this.__mixStats || (this.__mixStats = { builds: 0, kept: 0, answers: 0, walks: 0, hits: 0, cleared: 0, waited: 0, bounded: 0, unknownNow: 0, moves: 0, settles: 0 }); }
  memberIndexStats() { const ix = this._mix; return { ...this._mixStats, results: ix ? ix.results.size : 0, max: MEMBER_RESULTS_MAX }; }

  _memberIndex() {
    const tasks = this._state && this._state.tasks;
    if (!tasks || typeof tasks !== 'object') return null;
    const rev = this.rev(), now = Date.now();
    let ix = this._mix;
    if (ix && (ix.tasks !== tasks || ix.rev !== rev)) {
      // …and every record it answers with is still the store's own object (an import may replace one with an equal copy)
      if (ix.tasks === tasks && memberSig(tasks) === ix.sig && [...ix.groups, ...ix.archived].every((g) => tasks[g.key] === g.t)) { ix.rev = rev; this._mixStats.kept++; }
      else ix = this._mix = null;
    }
    if (!ix) {
      const groups = [], archived = [];   // row B-96a4: the archived ones beside them — asked the same, answered apart (_memberAnswer)
      for (const [key, t] of Object.entries(tasks)) {
        if (!t || typeof t !== 'object') return null;
        if (!t.archived && !(t.createdAt == null || Number.isFinite(t.createdAt))) return null;
        const g = { key, t, ...memberRowOf(t, () => g.paths, () => g.teams || (g.teams = this._teamsUnder(t.id))), teams: null, rows: this._ctxRows(t).length > 0, resKey: null, resEntry: null, paths: [], fsig: '' };
        (t.archived ? archived : groups).push(g);
      }
      groups.sort((a, b) => (a.t.createdAt || 0) - (b.t.createdAt || 0));
      archived.sort((a, b) => byAge(a.t, b.t));
      ix = this._mix = { tasks, rev, sig: memberSig(tasks), groups, archived, results: new Map() };
      this._mixStats.builds++;
    }
    let moved = false;
    for (const g of [...ix.groups, ...ix.archived]) {
      if (!g.rows) continue;   // no rows ⇒ no folders (the walk's _res answers [] there, uncached)
      const e = g.resKey !== null && this._mresCache ? this._mresCache.get(g.resKey) : undefined;
      if (e !== undefined && e === g.resEntry && e.gen === this._mfacts.gen() && now - e.at < 4000) continue;
      g.paths = this.memberFoldersOf(g.t);   // B-06de: machine-scoped rows
      g.resKey = this._resKey(this._ctxRows(g.t));
      g.resEntry = this._mresCache ? this._mresCache.get(g.resKey) : undefined;
      const fsig = JSON.stringify(g.paths);
      if (fsig !== g.fsig) { if (g.fsig) (this._movedIds || (this._movedIds = new Set())).add(g.t.id); g.fsig = fsig; moved = true; }
    }
    if (moved && ix.results.size) ix.results.clear();
    return ix;
  }

  /** row B-34bd: the names an ask speaks for — its key, and the other spellings of the SAME conversation (`alsoKeys`: a stopped job's
   *  owner, known by its bare id alone): one question, so that a mark under one of them is the answer for all */
  _askedKeys(sessionKey, alsoKeys, early = null) { return [...new Set([sessionKey, ...(Array.isArray(alsoKeys) ? alsoKeys : []), early].filter((k) => typeof k === 'string' && k))]; }
  /** row B-34bd: the ask of a fork that has no id of its own yet speaks its source's name. Every ask of a live session hands that session's
   *  OWN start list (`_initialGroupIds`, one array a session: ws-create, boot-restore), so the hub knows whose ask it is by that list
   *  → its own name, `webui:<id>`, or null: whoever took the SOURCE out decided about the source, so the ask must know the two apart (askedAs) */
  _ownName(initialGroupIds) { if (!Array.isArray(initialGroupIds)) return null; try { return this._borrowedNameOf(initialGroupIds) || null; } catch { return null; } }

  /** row B-16eb: WHAT AN ASK'S START COUNTS FOR (task-membership startAnswer: the page asks the same), taken once an ask and before its answer's key is built. Every ask of a live session hands that
   *  session's own start list, so the hub knows whose it is (as _ownName does) → { started: Set of the groups it counts for, early: the name of its window, where an entry somebody made before it had an
   *  id waits in a list, reading: is it still being asked whether the conversation began in that window }. An ask that hands another list (a job's record, a stopped one's) is taken as it says */
  _startSeen({ initialGroupId, initialGroupIds } = {}) {
    let st = null; try { st = Array.isArray(initialGroupIds) ? this._startOf(initialGroupIds) : null; } catch { st = null; }
    const a = startAnswer(st ? st.is : 'none'), early = st && this.earlyKeys().has(st.name) && startAnswer(st.begun()).reading ? st.name : null;
    return { started: a.counts ? startedIn(initialGroupId, initialGroupIds) : new Set(), early, reading: a.reading || !!early };
  }
  /** …the groups of the answer `ans` that nothing but that open question holds (the list, a folder: neither does) → [group] */
  _startAlone(a, ans) {
    if (!ans.length || !this._startSeen(a).reading) return [];
    let sure = null; try { sure = this._memberAnswer(a, false, NO_START); } catch { sure = null; }
    if (!sure) sure = this._groupsForSessionWalk(a, false, NO_START);
    return ans.filter((t) => !sure.includes(t));
  }
  /** …the wait for it (conversation-ops startAsked) → a promise, or null: nothing is asked, or its next ask is not due */
  _startWait(a) { try { return Array.isArray(a.initialGroupIds) ? this._startAsk(a.initialGroupIds) || null : null; } catch { return null; } }
  /** …the answer is here: whoever kept, or was refused, on «still being read» judges anew (the signal names no group: a write of the lists has named its own) */
  startSettled() { if (this._handedStart) { this._handedStart = false; this._notify([]); } }

  /** the index's answer: the living groups, or (`archived`, row B-96a4) the archived ones; one kept entry holds both */
  _memberAnswer({ sessionKey, alsoKeys, cwd, realCwd, hostId, initialGroupId, initialGroupIds } = {}, archived = false, st = this._startSeen({ initialGroupId, initialGroupIds })) {
    for (const v of [sessionKey, cwd, realCwd, hostId]) if (v != null && typeof v !== 'string') return null;   // a shape the index does not key
    if (alsoKeys != null && !Array.isArray(alsoKeys)) return null;
    const ix = this._memberIndex();
    if (!ix) return null;
    if (archived && !ix.archived.length) return [];
    const spawned = [...st.started].sort();
    const real = this._realHere(cwd, realCwd, hostId);
    const cwds = [cwd, real && real !== cwd ? real : null].filter(Boolean);
    const keys = this._askedKeys(sessionKey, alsoKeys, st.early), own = this._ownName(initialGroupIds);
    const key = JSON.stringify([keys.length > 1 ? keys : keys[0] || '', cwds, spawned, ...(own ? [own] : [])]);
    const hkey = onOtherMachine(hostId) ? `${key}\u0001${hostId}` : key;   // B-06de: the machine is part of the answer
    let hit = ix.results.get(hkey);
    if (hit) this._mixStats.hits++;
    else {
      const sp = new Set(spawned);
      const inIt = (g) => isMemberOf(g, { keys, own, started: sp, cwds, hostId });   // row B-34bd: THE ONE QUESTION, the walk's below
      hit = { groups: ix.groups.filter(inIt), archived: ix.archived.filter(inIt) };
      if (ix.results.size >= MEMBER_RESULTS_MAX) { ix.results.clear(); this._mixStats.cleared++; }
      ix.results.set(hkey, hit);
    }
    return (archived ? hit.archived : hit.groups).map((g) => g.t);
  }

  /** B-df5f: the cwd's realpath — the hub's own (`_realOf`) for a conversation of THIS machine; for one of another machine
   *  (`hostId`, task-membership onOtherMachine: 'local' is the hub) only a `realCwd` that machine resolved itself — handed, or
   *  the one its discovery said (B-16d7, hostRealOf) — else none (the cwd is matched as written). */
  _realHere(cwd, realCwd, hostId) {
    if (!onOtherMachine(hostId)) return this._realOf(cwd, realCwd);
    if (realCwd) return realCwd;
    let r = null; try { r = this._hostRealOf(hostId, cwd); } catch { r = null; }
    return typeof r === 'string' && r ? r : null;
  }

  // Match a folder against the cwd AND its symlink-resolved realpath (a session
  // opened under claude-code-webui → vibespace must match a folder on either).
  // The realpath is read ONCE per cwd, OFF the loop (B-55dc: it was a fs.realpathSync per new cwd on the main thread — this
  // runs per prompt): before that read lands the cwd alone matches; the deciding door waits for it (groupsForSessionDecided).
  _realOf(cwd, realCwd) {
    let real = realCwd;
    if (!real && cwd) {
      if (DOOR.blocked(cwd)) real = null;   // B-afc4: a dead FUSE — never read; resolved once it answers
      else if (SP.storageRootOf(cwd)) real = null;   // lane hub-fuse-sync-guard: never a walk into a storage mount — the cwd itself matches
      else { const r = this._mfacts.real(cwd); real = r === undefined ? null : r; }
    }
    return real;
  }

  // ── B-55dc: THE TWO DOORS ────────────────────────────────────────────────────────────────────────────────────────────
  // groupsForSession is THE DRAWING DOOR: synchronous, no file call — the last off-loop facts; before a path's first read
  // a rooted discover row counts as a folder, a relative row stops at its first candidate, the cwd matches without its
  // realpath. groupsForSessionDecided is THE DECIDING DOOR, for whatever decides what an agent is TOLD or ALLOWED (the
  // hooks' injection, the agent doors, the spawn road): it first WAITS — a promise, never the loop — for the first read
  // of every path this ask needs that was never read, then answers as the release did from the very first ask. The wait
  // is bounded (DECIDE_BOUND_MS): a mount that does not answer gets the «reading» answer when it passes (where the release
  // held the whole hub while the mount hung) — a fact whose read FAILED and waits its back-off gets it at once (cure r2) —
  // and the group's rules arrive at the next hook by the seen marks.
  /** THE DECIDING DOOR's wait alone, for a synchronous route that re-enters itself (agent-routes' hooks): null when this
   *  ask needs no first read (the route goes straight on, synchronously), else the promise of the bounded wait. */
  membershipRead(args = {}, { boundMs = DECIDE_BOUND_MS } = {}) {
    if (this._ofNobody(args)) return null;
    let keys = [];
    try { keys = this._memberNeeds(args || {}); } catch { keys = []; }
    return keys.length || this._startWait(args || {}) ? this.groupsForSessionDecided(args, { boundMs }).then(() => true, () => false) : null;
  }

  async groupsForSessionDecided(args = {}, { boundMs = DECIDE_BOUND_MS } = {}) {
    const a = args || {};
    const until = Date.now() + Math.max(0, Number(boundMs) || 0);
    const start = this._startWait(a);   // row B-16eb: whether its window's start began it: asked now, and waited for inside the same bound
    if (start) { let t = null; await Promise.race([Promise.resolve(start).catch(() => null), new Promise((r) => { t = setTimeout(r, Math.max(0, until - Date.now())); })]); clearTimeout(t); }
    for (let round = 0; round < 8; round++) {   // a relative row asks its next candidate only once the previous one answered
      let keys = [];
      try { keys = this._memberNeeds(a); } catch { keys = []; }
      if (!keys.length) break;
      const left = until - Date.now();
      const all = left > 0 ? await this._mfacts.wait(keys, left) : false;
      // only keys waiting their back-off (no read in flight): the «reading» answer AT ONCE, never the whole bound (cure r2)
      if (all === null) { this._mixStats.unknownNow++; break; }
      if (!all) { this._mixStats.bounded++; break; }
      this._mixStats.waited++;
    }
    return this.groupsForSession(a);
  }

  /** The facts THIS ask needs that were never read (their reads started): the cwd's realpath, and every path a discover
   *  group's resolution asks — a rooted row (a file is no folder), each relative candidate, the group's first folder. */
  _memberNeeds(args = {}, { rowsOnly = false } = {}) {
    const { cwd, realCwd, hostId } = args || {};
    if (!rowsOnly && (typeof cwd !== 'string' || !cwd)) return [];   // a key alone needs no file fact
    const groups = Object.values((this._state && this._state.tasks) || {}).filter((t) => t && typeof t === 'object' && !t.archived && this._ctxRows(t).some(DISCOVER));
    // row B-96a4: …and an ARCHIVED group whose folder could hold this ask: what it leaves out is decided on that read (never in the rows' half: the living answer does not hang on it)
    const archived = rowsOnly ? [] : this._archivedReading(args);
    if (!groups.length && !archived.length) return [];   // no discover row anywhere: no folder can make anyone a member — no file fact matters
    const need = [...groups, ...archived].flatMap((t) => this._rowReadsOwed(t));
    if (rowsOnly) return need;
    // THE CWD's REALPATH can only ADD a group whose folders do not already hold the cwd itself: read it only then — and
    // only for a conversation of the hub (B-df5f _realHere: another machine's cwd is matched as written, never read here)
    if (!realCwd && !onOtherMachine(hostId) && (archived.length || groups.some((t) => !this.foldersOf(t).some((f) => insideFolder(cwd, f)))) && this._ownFolderUnread(cwd)) need.push(['realpath', cwd]);
    return need;
  }


  /** THE ROWS of one group whose reads are owed: only a RELATIVE discover row's folder depends on what is on disk (its candidates, and
   *  the rows that are its bases). A ROOTED discover row matches by its string — a dir, a missing path and «reading» alike, and a file
   *  can hold no cwd — so its kind never moves a membership: never read for it */
  _rowReadsOwed(t) {
    const rows = this._ctxRows(t), need = [];
    if (!rows.some((r) => DISCOVER(r) && typeof r.path === 'string' && !ROOTED_ROW(r.path))) return need;
    TC.resolveRows(rows, { home: this._home, kindOf: (p) => { const k = this._memberKindOf(p); if (k === 'reading' && typeof p === 'string' && path.isAbsolute(p) && !DOOR.blocked(p) && !SP.storageRootOf(p)) need.push(['stat', p]); return k; } });
    return need;
  }

  /** a landed fact that differs from the kept one: when it MOVES a membership answer — a discover group's folders changed,
   *  or a cwd's realpath (a symlinked cwd) landed — the store's own change signal goes out ONCE (coalesced into one tick):
   *  a page that drew the «reading» answer redraws without anyone asking. A first read that moves nothing says nothing —
   *  but the settle below; a first read that FAILS calls here too (`v` undefined, cure r2), for that settle alone. */
  /** B-16d7: another machine's real folders moved (its discovery's R facts, src/hosts.js) — the groups each one adds or takes are
   *  named and the change fans out (onChange: the exit re-judge, the roster), as a landed realpath of this machine's own does */
  hostRealMoved(pairs, hostId = null) { for (const [c, r] of Array.isArray(pairs) ? pairs : []) if (typeof c === 'string' && typeof r === 'string') this._memberMoved('realpath', c, r, hostId); }   // the pairs' machine (B-06de × B-16d7)
  _memberMoved(op, p, v, host = null) {   // `host`: the machine whose real folder moved (none = the hub's own, member-facts)
    const pend = this._mmPending || (this._mmPending = { real: [] });
    if (op === 'realpath' && v != null && v !== p) pend.real.push([p, v, host]);   // a symlinked cwd: the groups its realpath ADDS are named at the flush
    if (this._mmTimer) return;
    this._mmTimer = setImmediate(() => {
      this._mmTimer = null;
      const reals = (this._mmPending && this._mmPending.real) || []; this._mmPending = null;
      try { this._memberIndex(); } catch { }   // re-derives every discover group from the landed facts (no file call)
      const moved = new Set(this._movedIds || []); this._movedIds = null;
      // a symlinked cwd's realpath can only ADD the groups whose folders hold the real path and not the cwd — named, never
      // «every group» (the readers' should: a null signal pushed every group's delta to every page)
      for (const [cwd, rp, host] of reals) {
        for (const t of Object.values((this._state && this._state.tasks) || {})) {
          if (!t || typeof t !== 'object') continue;   // row B-96a4: an archived group is named too — what it leaves out moved
          const fo = this.memberFoldersOf(t).filter((f) => folderOnHost(f, host));   // B-06de × B-16d7 (the meeting, LAW): only the rows on THAT machine — a far machine's moved folder never names a hub row's group, nor the hub's a far row's
          if (fo.some((f) => insideFolder(rp, f)) && !fo.some((f) => insideFolder(cwd, f))) moved.add(t.id);
        }
      }
      const ids = [...moved];
      // a settle waits for the last FIRST read in flight (cure r1, MUST 3: the re-derive's own re-reads of known facts do not
      // count) — a relative row's next candidate, a cwd's realpath still on its way keep the flag for the landing that ends them
      const handed = !!this._handedUnread && !this._mfacts.pending();
      if (handed || ids.length) this._handedUnread = false;
      if (ids.length) { this._mixStats.moves++; this._notify(ids); }
      // an answer handed out «still being read» is read now and moved nothing: the sites that KEPT on it re-judge (the same
      // signal, naming no group — nothing is broadcast to a page); a re-judge that asks again re-arms it until all is read
      else if (handed) { this._mixStats.settles++; this._notify([]); }
    });
    if (this._mmTimer && typeof this._mmTimer.unref === 'function') this._mmTimer.unref();
  }

  // THE WALK — membership as it was asked before the index, kept as the index's answer on any doubt and as its
  // equality pin (scripts/test-groups-sweep-on-change.mjs: every call shape ≡ the walk over seeded stores)
  _groupsForSessionWalk({ sessionKey, alsoKeys, cwd, realCwd, hostId, initialGroupId, initialGroupIds } = {}, archived = false, st = this._startSeen({ initialGroupId, initialGroupIds })) {
    const real = this._realHere(cwd, realCwd, hostId);
    const cwds = [cwd, real && real !== cwd ? real : null].filter(Boolean);
    const out = [], keys = this._askedKeys(sessionKey, alsoKeys, st.early), own = this._ownName(initialGroupIds);
    for (const t of Object.values(this._state.tasks)) {
      if (!!t.archived !== archived) continue;
      // lane task-group-context: the 自动发现会话 rows (recursive) — B-06de: of the conversation's OWN machine
      if (isMemberOf(memberRowOf(t, () => this.memberFoldersOf(t), () => this._teamsUnder(t.id)), { keys, own, started: st.started, cwds, hostId })) out.push(t);
    }
    return out.sort(archived ? byAge : (a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  }

  // Injection payload for a session across N groups. 0 → '' (caller falls back
  // to the baseline tools intro). 1 → the normal single-group context. N → each
  // group's context, prefaced so the agent knows it spans multiple 岗位 and must
  // use `--group <id>` to act on a specific one.
  // `lateOf(id)`: what of a group's table is late (lateFact) · `of`: the session's groups are that many, and these are not all of them (主开发 r18286: a
  // start gives the groups that were read; the others are named in renderWaitsNote's line) — the text then says how many of how many it tells, also where that is one
  renderMultiContext(groupIds, { ctxBaseFor = null, sessionKey = null, tools = null, isLiveClaim = null, fileTools = undefined, cap = 0, lateOf = null, of = 0 } = {}) {
    const ids = (groupIds || []).filter((id) => this._state.tasks[id] && !this._state.tasks[id].archived);
    if (!ids.length) return '';
    const baseOf = (id) => (ctxBaseFor ? ctxBaseFor(id) : null), late = (id) => (lateOf ? lateOf(id) : null), part = of > ids.length;
    if (ids.length === 1) return this.renderContext(ids[0], { multi: part, of: part ? of : 0, ctxBase: baseOf(ids[0]), sessionKey, tools, isLiveClaim, fileTools, cap, late: late(ids[0]) });
    // LAYERED, not per-group blocks (user directive): tools → ALL identities →
    // ALL shared folders → ALL activity logs. Truncation then degrades by
    // LAYER — the first group's bulk can no longer erase the very EXISTENCE of
    // groups 2..N from a persisted payload's 2KB preview.
    const ts = Object.fromEntries(ids.map((id) => [id, this.get(id)]));
    const titles = ids.map((id) => `"${agentLine(ts[id].title)}" (${id})`).join(', ');
    const now = Date.now();   // B-7960: the zone sentence ONCE, every dateless time below it against the same day
    const head = [
      `<vibespace-task-context>`,
      `This session belongs to ${part ? of : ids.length} VibeSpace Task Groups (岗位)${part ? `; ${ids.length} of them are told here` : ''}: ${titles}. Their shared state follows in LAYERS (all groups' identities → their Context tables → recent activity)${(!tools || tools.task !== false) ? '; use \`vibespace-task --group <id> …\` to act on a specific group' : ''}. ${OF.zoneSentence(now)}`,
      this._persistRescueLine(),
    ];
    head.push(...this._toolsSectionParts('--group <id> ', true, tools, fileTools));
    head.push('', '## Your Task Groups');
    // ONE text budget for every group's unclaimed-HIGH line — past it, ids
    // only — and ONE for every group's claimed-item lines (short clips past it)
    const highBudget = { bytes: HIGH_LINE_TEXT_BYTES };
    const mineBudget = { bytes: MINE_LINE_TEXT_BYTES };
    const toldInh = new Set();   // lane lg-group-parents U4: the parents whose rules this injection already told
    const inhRoom = { bytes: INHERITED_RULES_MAX };   // …and ONE room for all of them (the U4 read, 3)
    for (const id of ids) {
      // renderTaskMd's H1/H2 demoted one level so groups nest under the layer heading
      const md = this.renderTaskMd(ts[id], 0, { now }).replace(/\n---\n[\s\S]*$/, '').trim().replace(/^(#{1,2}) /gm, '#$1 ');
      head.push('', md);
      // lane lg-group-parents U4: each group's parents' rules — a parent that is one of this session's own groups, or that an earlier
      // group of it already told, is told ONCE
      const above = this.inheritedRulesOf(ts[id]).filter((a) => toldInh.has(a.id) && !ids.includes(a.id));
      head.push(...this._inheritedRuleLines(ts[id], { skip: new Set([...ids, ...toldInh]), room: inhRoom, toldAbove: above }).map((l) => l.replace(/^## /, '### ')));
      for (const a of this.inheritedRulesOf(ts[id])) toldInh.add(a.id);
      // per-group backlog note (own-parked summary or a one-line pointer)
      const bl = this._backlogNoteLines(ts[id], { gid: `--group ${id} `, sessionKey, tools, isLiveClaim, highBudget, mineBudget, nudge: false })
        .map((l) => l.replace(/^### /, '#### '));
      head.push(...bl);
    }
    // THE cleanup nudge, ONCE for every group over the threshold (one 500 B
    // budget — N per-group paragraphs pushed a 2-group payload past 10 KiB)
    const nudge = this.backlogNudgeFor(ids, sessionKey, { multi: true, tools });
    if (nudge) head.push('', nudge);
    // ── THE CONTEXT TABLES (lane task-group-context): each group's rows at their depths, the room shared — a group
    // takes at most its own budget and an even share of what is left, its unused bytes carried to the next
    const own = new Set(ids);   // lane lg-group-parents: a parent that is one of these groups is told as itself (its rows and rules once)
    const withRows = ids.filter((id) => (!this._choiceOf(ts[id]) && this._ctxRows(ts[id]).length) || this._toldRows(ts[id], { skipFrom: own }).length);
    const withNotes = ids.filter((id) => this._notesTold(ts[id]));
    const teach = [];
    if (withNotes.length) {
      teach.push('', `## Shared context folders (each group's shared memory)`, '',
        `Each folder below is that group's SHARED MEMORY between agents (its 记笔记 row in the group's Context table) — every session working the group, now and future, reads it (NOT a place for user-facing deliverables). When you learn something other agents of a group will likely need (conventions, gotchas, decisions and their reasons, cross-role details), organize it into a file in that group's folder yourself, without waiting to be asked — skimmable, factual, dated; prefer updating existing files over piling up new ones. The \`.vibespace/\` subfolder inside each is GENERATED and read-only (its TASK.md mirrors the group state).`);
      for (const id of withNotes) teach.push(`- "${agentLine(ts[id].title)}" → \`${agentLine(baseOf(id) || this.contextDirOf(ts[id]))}\`` + (baseOf(id) ? ' _(live-synced copy, newer file wins, ~1 min lag)_' : ''));
    }
    if (withRows.length) {
      head.push('', `## Context tables (path — note (use); told at each group's chosen depth)`);
      withRows.forEach((id, i) => {
        // the logs keep ~600 B a group (≥ 3 lines each, _pickLogLines)
        const budget = this._budgetFor(head, teach, { share: withRows.length - i, reserve: Math.max(LOG_RESERVE, 600 * ids.filter((g) => (ts[g].progress || []).length).length) });
        const plan = this._ctxPlan(ts[id], budget, { ctxBase: baseOf(id), gid: `--group ${id} `, skipFrom: own, late: late(id) });
        head.push('', `### "${agentLine(ts[id].title)}"`, ...plan.lines);   // its id is in the identities layer above
      });
    }
    head.push(...teach);
    const withLog = ids.filter((id) => (ts[id].progress || []).length);
    const memo = new Map();   // F1: a cap's re-picks reuse the rendered lines
    const build = (roomPer, min = 3) => {
      const parts = [...head];
      if (withLog.length) {
        parts.push('', `## Recent activity  _(newest last; \`vibespace-task --group <id> show --full\` prints more; † = has detail)_`);
        for (const id of withLog) {
          const { picked, total } = this._pickLogLines(ts[id], roomPer, now, min, memo);
          parts.push('', `### "${agentLine(ts[id].title)}"` + (picked.length < total ? `  _(${picked.length ? `last ${picked.length} of ${total}` : noneFitWords(total, `--group ${id} `)})_` : ''), ...picked);   // B-9ac8: never «last 0 of N»
        }
      }
      parts.push(`</vibespace-task-context>`);
      return parts.join('\n');
    };
    const headBytes = Buffer.byteLength(head.join('\n'), 'utf-8');
    let roomPer = Math.max(700, Math.floor((8200 - headBytes) / Math.max(1, withLog.length)));
    let out = build(roomPer);
    while (Buffer.byteLength(out, 'utf-8') > 8400 && roomPer > 700) {
      roomPer = Math.max(700, Math.floor(roomPer / 2));
      out = build(roomPer);
    }
    // F1 (lane injection-relevance): over the caller's `cap` every group's log is RE-PICKED under a smaller room — the
    // OLDEST lines go and each heading still counts them; a tail cut of the text would take the last group's NEWEST
    const over = () => Buffer.byteLength(out, 'utf-8') - cap;
    while (cap > 0 && withLog.length && roomPer > 0 && over() > 0) {
      roomPer = Math.max(0, roomPer - Math.max(128, Math.ceil(over() / withLog.length)));
      out = build(roomPer, 0);
    }
    return out;
  }

  // lane task-group-fanout: a write names the groups it touched (`ids`; null = every group) — the hub's ONE broadcaster
  // (src/server/task-fanout.js) sends those groups' DELTA, never the store (1.57 MB to every client per Activity line before)
  /** B-f276 unit B (主开发 r3212): a listener told at EVERY lift of a held store (the family's one notice) → its off. One that carries `first` changes the record itself:
   *  it runs before the lift is told, takes itself off, and tells nobody (the lift's own telling covers it) */
  onLift(fn) { if (typeof fn !== 'function') return () => { }; (this._liftHooks ||= new Set()).add(fn); return () => this._liftHooks.delete(fn); }
  /** told of whoever comes into a team, once the record has them: fn(team, [keys], { opened: it was opened in the team, by a member or on its page }) → its off (src/server/team-values.js cameIn) */
  onCameIn(fn) { (this._cameHooks ||= new Set()).add(fn); return () => this._cameHooks.delete(fn); }
  _saidCame(t, keys, more = {}) { if (!keys.length || !this._cameHooks || !TR.isTeam(t)) return; for (const fn of this._cameHooks) try { fn(t.id, keys, more); } catch (e) { console.warn(`[tasks] ${t.id}: who came into it was not heard (${(e && (e.code || e.name)) || 'an error'})`); } }
  /** something that belongs to this group and lies elsewhere changed (the tasks of a team, src/server/team-tasks.js): its pages hear of it, and nothing is written here. They are sent what moved in the group alone, so it has a number of this hub's life that moves (`beside`) */
  touched(id) { if (!this._has(id)) return; const all = (this._moves ||= new Map()); all.set(id, (all.get(id) || 0) + 1); this._notify(id); }
  _notify(ids = null) { this._rev = (this._rev || 0) + 1; this._primeMemberRows(); try { this._onChange({ ids: ids == null ? null : [].concat(ids) }); } catch { } }
  /** B-55dc PRIMING: a store edit (a Context row added or changed) STARTS the off-loop reads membership will need, so a
   *  synchronous asker after it finds them read; no file call here (the reads are promises), nothing when nothing is new */
  _primeMemberRows() { try { if (this._mfacts) this._memberNeeds({}, { rowsOnly: true }); } catch { } }

  _migrateGroups(userState) {
    const groups = userState?.sessionGroups && typeof userState.sessionGroups === 'object' ? userState.sessionGroups : {};
    const folders = userState?.groupFolders && typeof userState.groupFolders === 'object' ? userState.groupFolders : {};
    const names = new Set([...Object.keys(groups), ...Object.keys(folders)]);
    let at = Date.now();
    for (const name of names) {
      const id = this._genId(name);
      this._state.tasks[id] = {
        id,
        title: String(name),
        // Migrated groups become full tasks (user decision 2026-07-05: 把现有的
        // group folders都升级成tasks) — a title-only task behaves like a group
        kind: 'task',
        archived: false,
        attention: null,
        objective: '',
        backlog: [],
        progress: [],
        sessions: this._named(sanitizeStrArray(groups[name], 2000)),   // row B-34bd: the old groups held bare ids
        ctx: TC.rowsFromLegacy({ folders: sanitizeStrArray(folders[name], 100) }).rows,   // lane task-group-context: the old group folders → 自动发现会话 rows
        color: null,
        injectContext: true,
        createdAt: at,
        updatedAt: at,
      };
      at += 1; // preserve a stable relative order
    }
  }

  _genId(title) {
    const d = new Date();
    const ymd = String(d.getFullYear() % 100).padStart(2, '0')
      + String(d.getMonth() + 1).padStart(2, '0')
      + String(d.getDate()).padStart(2, '0');
    // row B-96a4 (主开发 r15843): AN ID IS NEVER A SECOND GROUP'S. It was the day and the title, with a tail only while the id still stood:
    // a group deleted and made again under its title that day got the SAME id, and with it every row that named the old one. Now the
    // random tail always (8 hex digits, whatever the title ends in; a title with no letter of its own is the tail alone). Ids that
    // exist stay as they are; every reader of the form takes up to 60 characters or more (this one is at most 42)
    const slug = slugify(title);
    let id;
    do id = ['T', ymd, ...(slug ? [slug] : []), crypto.randomBytes(4).toString('hex')].join('-'); while (this._state.tasks[id]);
    return id;
  }

  list() {
    return this._withChildIndex(() => Object.values(this._state.tasks)
      .map((t) => this._view(t))
      .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0)));
  }

  /** lane grants-unify: a group's outside visibility AS THE STORE HOLDS IT → `{externalVisibility: 'visible'|'messageable'|null,
   *  externalVisibilityExcept: [principal]}` (the members left out; an unreadable row ⇒ null — opaque). */
  visibilityOf(id) {
    let rows = [];
    try { const g = this._grants(); rows = g ? g.rowsFor('group-visibility', String(id)) : []; } catch { rows = []; }
    const n = rows.length ? GM.normRow(rows[0]) : null;
    if (!n || !n.ok) return { externalVisibility: null, externalVisibilityExcept: [] };
    const e = n.row.to.find((x) => x.kind === 'group' && x.id === String(id));
    return { externalVisibility: e && (e.level === 'visible' || e.level === 'messageable') ? e.level : null, externalVisibilityExcept: n.row.except };
  }
  /** THE ONE WRITER of a group's outside visibility: `{externalVisibility?, externalVisibilityExcept?}` (each absent ⇒ kept).
   *  lane held-except-doors: Closed KEEPS the members left out (an except-only row — they hold again when the group is opened
   *  again; never a silent drop), and `externalVisibilityRemoveExcept` names each one the change takes away (one left out
   *  unnamed ⇒ the ONE writer's `except_unnamed`, thrown with its code). */
  _setVisibility(id, patch, by = 'user') {   // `by`: whose the door takes it for, handed on: an agent's change is not said to be the person's
    const g = this._grants();
    if (!g) throw new Error('the grants store is not available — the visibility was not changed');
    const cur = this.visibilityOf(id);
    const level = patch.externalVisibility !== undefined ? (['visible', 'messageable'].includes(patch.externalVisibility) ? patch.externalVisibility : null) : cur.externalVisibility;
    const except = patch.externalVisibilityExcept !== undefined ? (Array.isArray(patch.externalVisibilityExcept) ? patch.externalVisibilityExcept : null) : cur.externalVisibilityExcept;
    if (except === null) throw new Error('externalVisibilityExcept must be a list of conversations ({kind:"conversation", key}) and Task Groups');
    const removeExcept = Array.isArray(patch.externalVisibilityRemoveExcept) ? patch.externalVisibilityRemoveExcept : [];
    const w = g.set('group-visibility', String(id), { to: level ? [{ kind: 'group', id: String(id), level }] : [], except, removeExcept }, by);
    if (!w.ok) throw Object.assign(new Error(w.error || w.code), { code: w.code });
  }

  // ONE group as the wire carries it (list() / view()) — copies, never the live record.
  // lane task-group-context: the table + where each row points (`ctxRes`, derived); `folders` / `contextDir` are the
  // DERIVED old names (the 'discover' rows, the 'notes' row) — every reader of the wire keeps working, nothing stores them
  _view(t) {
    if (this._turn) return this._turnIs(null, () => this._view(t));
    const rows = this._ctxRows(t), res = this._res(t);
    return {
      ...t, plan: undefined, backlog: (t.backlog || []).map((b) => ({ ...b })), progress: [...(t.progress || [])], sessions: [...(t.sessions || [])],
      ...(TR.isTeam(t) ? { led: { ...TR.read(t.led, t.sessions), ...TR.asksShown(t.led) } } : {}),   // row B-5418: a team's record as it holds, never as it may lie torn in the file; and with whom its members' requests lie
      ...(this._moves && this._moves.has(t.id) ? { beside: this._moves.get(t.id) } : {}),
      left: leftOutOf(t.left),   // row B-34bd: the names no folder brings back (the page's own folder match asks them) — [] when none, a copy that merges this answer drops its old ones
      ...(Array.isArray(t.parents) ? { parents: [...t.parents] } : {}),   // lane lg-group-parents: a copy, never the live list
      // lane lg-group-parents U5a: the lineage as the store reads it, DERIVED (never stored) — the window draws «继承自 X» and greys
      // a parent pick that would close a cycle from these, so it never re-implements the walk
      ancestors: this.ancestorsOf([t.id]), descendants: this._descendantsOf(t.id),
      ctx: rows.map((r) => ({ ...r, ...(r.tags ? { tags: [...r.tags] } : {}) })),
      ctxRes: res.map((x) => (x.ref ? { ref: true } : { abs: x.abs || null, kind: x.kind, via: x.via || null, ...(x.host ? { host: x.host } : {}), ...(x.kind === 'reading' && NOT_READ_WORDS[this._notReadOf(x.abs)] ? { why: this._notReadOf(x.abs) } : {}) })),   // B-422c: the page words a reader refusal
      folders: TC.discoverFolders(rows, res), contextDir: TC.notesDir(rows, res),
      notesLeft: [...(this._notesLeft?.get(t.id) || [])].flatMap(([host, said]) => ['differ', 'unread'].map((what) => ({ host, what, n: said[what].length, files: said[what].slice(0, LEFT_SHOWN) })).filter((x) => x.n).concat(said.cut ? [{ host, what: 'cut', n: 0, files: [] }] : [])),   // [] when none, as `left`
      notesKept: ((k) => ({ n: k.length, files: k.slice(0, LEFT_SHOWN) }))(this._notesKept?.get(t.id) || []),
      ...this.visibilityOf(t.id),   // int346: lane grants-unify's outside visibility (rows of the grants store) rides this ONE wire shape
    };
  }
  view(id) { return this._view(this.get(id)); }
  /** 主开发 r19209: WHICH FILES OF THE GROUP'S FOLDER A COPY TO ANOTHER MACHINE LEFT AS THEY ARE, on both sides (src/ctx-sync.js `left`: [{rel, why, differs}]), of its last pass: the
   *  folder's row names them, those that are not the same (`differ`) apart from those that nobody could compare (`unread`); `cut`: that machine's list of its files ended early. Of this
   *  hub's life, never stored; the next pass says it anew */
  noteLeft(id, host, files, cut = false, missed = []) {
    const all = (this._notesLeft ||= new Map()), of = all.get(id) || new Map(), list = (files || []).map((x) => ({ rel: String(x.rel), why: String(x.why), d: !!x.differs })), old = of.get(host);
    if (old && missed.length) { const now = new Set(list.map((x) => x.rel)), un = new Set(missed); for (const [k, d] of [['differ', true], ['unread', false]]) for (const x of old[k]) if (un.has(x.rel) && !now.has(x.rel)) list.push({ ...x, d }); }   // (`missed`: files this pass did not get to, a link that dropped half way: what was said of them stands)
    list.sort((a, b) => (a.rel < b.rel ? -1 : 1));
    const pick = (d) => list.filter((x) => x.d === d).map(({ rel, why }) => ({ rel, why })), now = list.length || cut ? { differ: pick(true), unread: pick(false), cut: !!cut } : null;
    if (JSON.stringify(of.get(host) || null) === JSON.stringify(now)) return false;
    if (now) of.set(host, now); else of.delete(host); if (of.size) all.set(id, of); else all.delete(id);
    if (this._has(id)) this._notify(id); return true;
  }
  /** 主开发 r19231: THE EARLIER VERSIONS THAT LIE BESIDE THEIR FILES in the group's folder, because two machines changed one at once (src/kept-beside.js; on this computer alone): the folder's row says them once, whichever machine it was, as long as they lie there */
  noteKept(id, files) {
    const all = (this._notesKept ||= new Map()), now = [...new Set((files || []).map(String))].sort(); if (JSON.stringify(all.get(id) || []) === JSON.stringify(now)) return false;
    if (now.length) all.set(id, now); else all.delete(id); if (this._has(id)) this._notify(id); return true;
  }
  keptOf(id) { return [...(this._notesKept?.get(id) || [])]; }
  /** …and of the copies that are still made (`<machine id>:<group id>`): what is said of another goes. The versions kept beside a file stay said until a copy finds them gone */
  leftOnly(keys) { for (const [id, of] of [...(this._notesLeft || [])]) for (const host of [...of.keys()]) if (!keys.has(`${host}:${id}`)) this.noteLeft(id, host, []); }

  get(id) {
    const t = this._state.tasks[id];
    if (!t) throw new Error('task not found');
    return t;
  }

  // ── THE LINEAGE (lane lg-group-parents, B-91a7 — the owner's four rules of 2026-11-05) ─────────────────────────────────
  // A group may name SEVERAL parents (`parents: [groupId]`, ≤ PARENTS_MAX; rule ①: the union — a DAG, no order, no override).
  // ONE writer (create / update, through _sanitizeParents — a cycle is refused before anything is written; remove() takes a
  // gone group out of every child's list; importBundle heals what a bundle brings). ONE reader for the grant doors
  // (grantGroupsOf: own groups + their ancestors, PURE src/grant-model.js judges). Setting a parent WIDENS what the child may
  // use, so it is the owner's door only (PATCH /api/tasks/:id) — the manager agent's group-admin verb never takes it.
  _titleOf(id) { const t = this._has(id) ? this._state.tasks[id] : null; return t ? String(t.title || id) : String(id); }
  /** the U2 read (6): a group id is one this store HOLDS — its own key, never a built-in name (`constructor`, `__proto__`) */
  _has(id) { return typeof id === 'string' && Object.prototype.hasOwnProperty.call(this._state.tasks, id) && !!this._state.tasks[id]; }
  /** The path UP from `from` (through every parent, archived ones too — an unarchive must never close a cycle) to `target`
   *  → [from, …, target], or null. Breadth-first with a visited set: a cycle hand-written on disk ends the walk. */
  _pathUp(from, target) {
    const back = new Map([[from, null]]), queue = [from];
    while (queue.length) {
      const id = queue.shift();
      if (id === target) { const out = []; for (let x = id; x !== null; x = back.get(x)) out.unshift(x); return out; }
      const t = this._has(id) ? this._state.tasks[id] : null;
      for (const p of t && Array.isArray(t.parents) ? t.parents : []) if (this._has(p) && !back.has(p)) { back.set(p, id); queue.push(p); }
    }
    return null;
  }
  /** A `parents` patch → the clean list, or a thrown Error with its `code` (nothing written): a list of ids of groups this
   *  store holds (`unknown_parent`), never the group itself (`parent_self`), at most PARENTS_MAX (`too_many_parents`), never
   *  one that already sits below it (`parent_cycle` — the words name the path, top down). `selfId` null = a new group (no
   *  child yet, so no cycle). */
  _sanitizeParents(list, selfId) {
    const no = (code, msg) => { throw Object.assign(new Error(msg), { code }); };
    if (list === null) return [];   // the U2 read (10): null clears, as the sibling fields read it
    if (!Array.isArray(list)) no('bad_parents', 'parents must be a list of Task Group ids');
    const out = [];
    for (const raw of list) {
      const id = typeof raw === 'string' ? raw : raw && typeof raw === 'object' && typeof raw.id === 'string' ? raw.id : '';
      if (!this._has(id)) no('unknown_parent', `no Task Group "${String(id).slice(0, 80)}" to be a parent`);
      if (id === selfId) no('parent_self', 'a Task Group cannot be its own parent');
      if (TR.isTeam(this._state.tasks[id])) throw this._teamNo('team_no_parent', id);   // row B-5418: what a parent is given its children get, and a team's rights are its members' alone
      if (!out.includes(id)) out.push(id);
    }
    if (out.length > PARENTS_MAX) no('too_many_parents', `a Task Group names at most ${PARENTS_MAX} parents`);
    if (selfId) for (const p of out) {
      const up = this._pathUp(p, selfId);   // p … selfId: selfId already sits above p
      if (up) no('parent_cycle', `«${this._titleOf(p)}» already sits below «${this._titleOf(selfId)}» (${up.slice().reverse().map((x) => this._titleOf(x)).join(' › ')}) — it cannot also be its parent`);
    }
    return out;
  }
  /** The parents a group names that this store still holds (its own order). */
  parentsOf(id) { const t = this._has(id) ? this._state.tasks[id] : null; return t && Array.isArray(t.parents) ? t.parents.filter((p) => p !== id && this._has(p)) : []; }
  /** The groups that name `id` as a parent (direct children, creation order). */
  childrenOf(id) {
    if (this._childIx) return this._childIx.get(id) || [];   // the U5a read, 2: a list() builds the index ONCE (else every step scanned every group)
    return Object.values(this._state.tasks).filter((t) => t && Array.isArray(t.parents) && t.parents.includes(id)).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0)).map((t) => t.id);
  }
  _withChildIndex(fn) {
    if (this._childIx) return fn();
    const ix = new Map();
    for (const t of Object.values(this._state.tasks).sort((a, b) => ((a && a.createdAt) || 0) - ((b && b.createdAt) || 0))) for (const p of t && Array.isArray(t.parents) ? t.parents : []) { if (!ix.has(p)) ix.set(p, []); if (!ix.get(p).includes(t.id)) ix.get(p).push(t.id); }
    this._childIx = ix;
    try { return fn(); } finally { this._childIx = null; }
  }
  /** Every ANCESTOR of the groups `ids` (breadth-first, nearest first; never one of `ids` themselves). An archived group gives
   *  nothing ITSELF but the road runs THROUGH it (the U3a read, MAJOR 4: a grandparent's «除了» must still cover a grandchild
   *  whose middle group was archived — rule ③ fails closed); a parent this store no longer holds is skipped; a cycle
   *  hand-written on disk ends the walk (visited set). */
  /** the chain's cure (B): a group's NAME as a grant door's lineage words say it to an agent (GM.lineageWords' nameOf) — ONE LINE
   *  PIECE of the peer-text belt (a member wrote it); null for an id this store does not hold (the words then say the id). */
  lineageNameOf(id) { const g = this._has(id) ? this._state.tasks[id] : null; return g ? agentLine(String(g.title || ''), 200) : null; }
  ancestorsOf(ids) {
    const start = new Set((Array.isArray(ids) ? ids : [ids]).filter((x) => typeof x === 'string' && x));
    // the U2 read (9): a start this store does not hold, or an ARCHIVED one, gives nothing (as an archived group's members get nothing)
    const seen = new Set(start), out = [], queue = [...start].filter((x) => this._has(x) && !this._state.tasks[x].archived);
    while (queue.length) {
      for (const p of this.parentsOf(queue.shift())) {
        if (seen.has(p)) continue;
        seen.add(p);
        queue.push(p);   // the road runs through an archived group …
        if (!this._state.tasks[p].archived) out.push(p);   // … which itself gives nothing
      }
    }
    return out;
  }
  /** THE ONE READER the grant doors take a caller's groups from: `groups` (groupsForSession's records, memberIds' ids, or ids kept
   *  with a request or a proposal) → `{ ids, inherited }` = its own group ids and those above them (grant-model `groupIds` /
   *  `inheritedGroupIds`). Row B-96a4, each own id decided HERE, NOW, whatever it was when it was written down: a living group is
   *  plain, an archived one is marked (it gives nothing and leaves out), one this store does not hold is gone. The road up runs
   *  through archived groups: what a LIVING own group reaches gives and leaves out; an archived group on it, and whatever only an
   *  archived own group reaches, leaves out alone. One own group's folder still being read: it and what only it reaches say so; written down
   *  earlier, it is decided anew too, by what the store kept of the conversation `who` (_readingNow).
   *  Row B-5418: what its team keeps from it (_keptMarks) is said of the team, and of every group that it reaches BY THAT TEAM ALONE; one it is of, or reaches, by another road gives what it gives. Of a list written down it is read anew where `who` is named */
  grantGroupsOf(groups, who = null) {
    // the release's hold (2.369.411) meets B-91a7: while the store is HELD unread, a parent's members are UNKNOWN by name — refused as
    // groupIdsForGrant refuses (TASK_GROUPS_UNREAD), never «no parents» (every caller maps the throw to unreadable)
    this._refuseUnread('judging a grant by Task Group (its parent groups)');
    const handed = splitGroups((Array.isArray(groups) ? groups : []).map((g) => (g && typeof g === 'object' ? g.id : g)));
    const archived = (id) => !!this._state.tasks[id].archived, held = (ids) => [...new Set(ids)].filter((id) => this._has(id));
    const waited = this._readingNow(held(handed.reading), who);
    const mine = held([...handed.living, ...handed.out, ...waited.living, ...waited.out]), plain = mine.filter((id) => !archived(id)), left = mine.filter(archived);
    const reading = waited.reading.filter((id) => !mine.includes(id));   // never found a member: it is never a living group's right
    const said = new Set(mine), inherited = [];
    const put = (ids, as) => { for (const id of ids) if (!said.has(id)) { said.add(id); inherited.push(as(id)); } };
    put(this._above(plain), (id) => (archived(id) ? markOut(id) : id));
    put(this._above(left), markOut);
    for (const id of reading) said.add(id);
    put(this._above(reading), markReading);
    const kept = (who ? splitGroups(this._keptMarks(plain, [String(who)])).not : handed.not).filter((x) => plain.includes(x.id));
    for (const team of new Set(kept.map((x) => x.id))) {
      const others = plain.filter((id) => id !== team), byOthers = new Set([...others, ...this._above(others)]);
      for (const up of this._above([team])) if (!byOthers.has(up) && !archived(up)) inherited.push(...kept.filter((x) => x.id === team).map((x) => markNot(up, x.thing)));
    }
    const out = { ids: [...plain, ...kept.map((x) => markNot(x.id, x.thing)), ...left.map(markOut), ...reading.map(markReading)], inherited };
    if (reading.length && waited.again) Object.defineProperty(out, 'again', { value: true, enumerable: false });   // what is still being read here is asked anew at the next judgment
    // B-55dc meets B-91a7 (the restack): a membership still being READ under-includes its ancestors too — the drawing door's
    // non-enumerable `unread` rides on BOTH lists (a door that keeps on it sees it on the lineage), never dropped by the walk
    if (groups && groups.unread) for (const a of [out.ids, out.inherited]) Object.defineProperty(a, 'unread', { value: true, enumerable: false });
    return out;
  }
  /** every group above `ids`, archived ones too, nearest first; never one of `ids` (ancestorsOf answers what these GIVE: its six other readers) */
  _above(ids) {
    const seen = new Set(ids), out = [], queue = [...ids];
    while (queue.length) for (const p of this.parentsOf(queue.shift())) if (!seen.has(p)) { seen.add(p); queue.push(p); out.push(p); }
    return out;
  }
  /** BY WHICH ROADS a conversation is of the group `id`, as it stands now (the question «where does this right come from», src/trail.js): each living group it is of that is `id`, or stands under it, the shortest road first →
   *  [{ group, by: 'listed' · 'folder' (that group's row finds it) · 'started' (it was opened into it, and its start still owes it the place on the list), key: what the book of decisions has it under (null: 'started'), up: the key of each step to
   *  a parent }]; [] = by none; null = nobody can say now. `args`: groupsForSession's. The same facts in the same order as the one verdict (task-membership memberVerdict) */
  wayInto(args = {}, id = '') {
    if (this._unread) return null; if (!this._has(id) || this._state.tasks[id].archived) return [];   // (one that is put away has nobody in it, by any road: no grant goes by it either)
    const own = this.groupsForSession(args), ask = this._askOf(args), out = [];
    for (const t of own) {
      const up = this._pathUp(t.id, id); if (!up) continue;
      const row = memberRowOf(t, () => []), names = askedAs(row, row.team && ask.own ? [ask.own] : ask.keys, ask.own).names, name = names.find((k) => row.sessions.has(k)), by = name !== undefined ? 'listed' : isMemberOf(row, ask) ? 'started' : 'folder';
      const rows = by === 'folder' ? this._ctxRows(t) : [], res = rows.length ? this._memberRes(t) : [], at = rows.find((r, i) => memberFolders([r], [res[i]]).some((f) => folderOnHost(f, ask.hostId) && ask.cwds.some((c) => insideFolder(c, f))));
      out.push({ group: t.id, by, key: by === 'listed' ? K.in(t.id, TG.convOf(name)) : at ? K.folder(t.id, at.path) : null, up: up.slice(1).map((p, i) => K.parent(up[i], p)) });
    }
    return !out.length && own.unread ? null : out.sort((a, b) => a.up.length - b.up.length);
  }
  /** The heal (the boot's load and importBundle): every group's parents re-read as the writer would take them — gone ids,
   *  built-in names, itself and duplicates dropped, the cap kept AFTER that, and an edge that would close a cycle dropped. The
   *  edges are taken again one by one, each judged against the edges taken so far: the store's OWN groups first (they were
   *  acyclic), then `late` (a bundle's groups) — so of a cycle a bundle brings, the BUNDLE's edge is the one dropped (the U2 read,
   *  3); groups in id order, parents in their order. → the dropped edges `[[child, parent]]` (the caller says them). */
  _healParents(late = null) {
    const asked = new Map();
    for (const [id, t] of Object.entries(this._state.tasks)) if (t && Array.isArray(t.parents)) { asked.set(id, t.parents); t.parents = []; }
    const lateSet = late instanceof Set ? late : new Set(late || []);
    const order = [...asked.keys()].sort((a, b) => (lateSet.has(a) - lateSet.has(b)) || (a < b ? -1 : a > b ? 1 : 0));
    const dropped = [];
    for (const id of order) {
      const t = this._state.tasks[id], was = asked.get(id);
      for (const p of was) {
        if (typeof p !== 'string' || p === id || !this._has(p) || TR.isTeam(this._state.tasks[p]) || t.parents.includes(p)) {   // (row B-5418: a team is nobody's parent, whoever wrote the file)
          if (typeof p === 'string' && p !== id && !t.parents.includes(p)) dropped.push([id, p]); continue; }
        if (t.parents.length >= PARENTS_MAX || this._pathUp(p, id)) { dropped.push([id, p]); continue; }
        t.parents.push(p);
      }
    }
    for (const id of asked.keys()) { const t = this._state.tasks[id]; if (!t.parents.length) delete t.parents; }
    return dropped;
  }
  /** (the U2 read, 8) a record handed back to a caller: a copy of the live parents list, never the list itself */
  // the chain's cure (A, the U5a must): an answer ALWAYS says the list — `[]` when none is stored. A copy that MERGES the answer
  // ({...old, ...answer}, the sidebar's) kept the old parents when the key was absent, and its next edit wrote them back
  _out(t) { return { ...t, left: leftOutOf(t.left), parents: Array.isArray(t.parents) ? [...t.parents] : [], ...(TR.isTeam(t) ? { led: TR.read(t.led, t.sessions) } : {}) }; }

  create({ title, kind, archived, objective, sessions, ctx, folders, contextDir, color, pattern, injectContext, browserProfileId, browserCap, parents } = {}, { bearer = false, led = null } = {}) {   // `led`: a team's record, from createTeam alone (a body never brings one)
    this._refuseUnread('a new Task Group'); // THE STORE HELD UNREAD: refused BY NAME before anything moves
    const cleanTitle = String(title || '').trim();
    if (!cleanTitle) throw new Error('title required');
    within('title', cleanTitle); if (typeof objective === 'string') within('objective', objective);   // r19123: never cut in silence
    // lane lg-group-parents (the U2 read, 7): a bearer never NAMES a parent; `parents: null` on a create is «none», what a new group has
    // anyway — the update refuses a bearer's null on purpose (clearing a parent can let a descendant out of an ancestor's «除了»)
    if (parents !== undefined && parents !== null && bearer) throw PARENTS_OWNER_ONLY();
    const cleanParents = parents !== undefined ? this._sanitizeParents(parents, null) : [];   // lane lg-group-parents: refused before anything is made
    const id = this._genId(cleanTitle);
    const now = Date.now();
    const t = {
      id,
      title: cleanTitle,
      kind: KINDS.includes(kind) ? kind : 'task',
      archived: !!archived, ...(archived ? { archivedAt: now } : {}), // a Task Group (岗位) has NO status — persistent role; only archived, and since when
      attention: null,
      objective: typeof objective === 'string' ? objective : '',
      backlog: [],
      progress: [],
      sessions: this._named(sanitizeStrArray(sessions, 2000)),   // row B-34bd: each by the name the hub asks by
      // lane task-group-context: THE table; the old fields still create it (the CLI's --folder / --context-dir ship to
      // other hosts, an agent manager's verb, an old bundle) — as the rows they mean
      ctx: this._ctxFromCreate({ ctx, folders, contextDir, id }),
      color: this._sanitizeColor(color),
      pattern: (() => { try { return this._sanitizePattern(pattern); } catch { return null; } })(),
      // Immutable auto-identity slot (2.231.1): lowest free sequence index,
      // skipping slots masked by existing manual color/texture picks.
      // Deletion frees the slot for the next creation; the slot never
      // changes for the life of the group.
      colorSeq: pickColorSeq(Object.values(this._state.tasks), this._styleOrder()),
      injectContext: injectContext !== false, // per-group context-injection toggle (default on)
      // agent browser P1 (§3.2.5 row 3): the DEFAULT browser profile of this
      // group's NEW sessions — never a retroactive edit of running ones
      browserProfileId: sanitizeBrowserProfileId(browserProfileId),
      browserCap: sanitizeBrowserCap(browserCap), // MULTIVIEW D4: the group's default per-conversation browser cap (null = the instance setting)
      ...(cleanParents.length ? { parents: cleanParents } : {}),   // lane lg-group-parents: stored only when it names one
      ...(led ? { led } : {}),   // row B-5418
      createdAt: now,
      updatedAt: now,
      contentUpdatedAt: now,
    };
    this._state.tasks[id] = t;
    this._archRebound(t.sessions);   // B-0248 step 3 follow (r1699 (1)): a member named at the group's creation is a person's act — an owed archive unbind of it is not retried
    // lane lg-group-parents (the U2 read, MAJOR 1): an id given out fresh never inherits an edge left on disk by a group of the
    // same id that is gone (a hand edit, an older build's remove) — no child is adopted without the owner choosing it
    const purged = [];   // the chain's cure (E): each child rewritten is named in the change notice
    for (const c of Object.values(this._state.tasks)) if (c && c !== t && Array.isArray(c.parents) && c.parents.includes(id)) { purged.push(c.id); const left = c.parents.filter((p) => p !== id); if (left.length) c.parents = left; else delete c.parents; }
    this._save();
    this._notify(purged.length ? [id, ...purged] : id);
    return this._out(t);
  }

  _ctxFromCreate({ ctx, folders, contextDir, id }) {
    let rows = Array.isArray(ctx) ? TC.sanitizeRows(ctx, { selfId: id }) : [];
    if (folders !== undefined || (contextDir !== undefined && contextDir !== null && contextDir !== '')) {
      const dir = this._sanitizeContextDir(contextDir);
      rows = TC.applyLegacyPatch(rows, null, { ...(folders !== undefined ? { folders: this._sanitizeFolders(folders) } : {}), ...(dir ? { contextDir: dir } : {}) });
    }
    return rows;
  }

  // Folders are {path, recursive}. recursive:true (default) = sessions in any
  // SUBFOLDER auto-join; false = only sessions whose cwd is EXACTLY path.
  // Accepts legacy bare strings (→ {path, recursive:true}) so old data + old
  // callers keep working; dedup by path. PURE folderOf (lane open-task-binds):
  // a glob tail (`/x/**` — the agent context's own print of a recursive
  // folder, written back into the store) is the recursive switch, never part
  // of the path — the stored folder matched no conversation at all.
  _sanitizeFolders(folders) {
    if (!Array.isArray(folders)) return [];
    const seen = new Set();
    const out = [];
    for (const raw of folders) {
      const f = folderOf(raw);
      if (!f || seen.has(f.path)) continue;
      const p = f.path;
      if (!(path.isAbsolute(p) || /^[^:]+::\//.test(p))) continue; // plain abs path or host::path
      seen.add(p);
      out.push(f);
      if (out.length >= 100) break;
    }
    return out;
  }

  _sanitizeContextDir(dir) {
    if (typeof dir !== 'string' || !dir.trim()) return null;
    const p = dir.trim();
    if (!path.isAbsolute(p)) throw new Error('contextDir must be an absolute path');
    return p;
  }

  // Texture line-style (2.231.0): null = auto assignment decides; explicit
  // value = the user's manual pick (incl. 'solid' to force no texture).
  // Visual-only like color — never bumps contentUpdatedAt.
  /** tasks.autoStyleOrder — read via the injected settings getter so the
   *  allocator's mask comparisons use the SAME slot renderings the client
   *  draws (order mismatch would let auto colors collide with manual ones). */
  _styleOrder() {
    try { const v = this._getSetting?.('tasks.autoStyleOrder'); return v === 'solid-first' ? 'solid-first' : 'interleaved'; } catch { return 'interleaved'; }
  }

  _sanitizePattern(v) {
    if (v == null || v === '') return null;
    const p = String(v).trim();
    if (!['solid', 'dash', 'dot', 'diag'].includes(p)) throw new Error('invalid pattern');
    return p;
  }

  _sanitizeColor(c) {
    if (typeof c !== 'string' || !c.trim()) return null;
    const v = c.trim().slice(0, 40);
    if (/[{};]/.test(v)) throw new Error('invalid color');
    return v;
  }

  update(id, patch = {}, { bearer = false } = {}) {
    this._refuseUnread('a change to a Task Group (a field, a backlog row)'); // THE STORE HELD UNREAD: refused BY NAME before anything moves
    const t = this.get(id);
    if (patch.parents !== undefined && bearer) throw PARENTS_OWNER_ONLY();   // lane lg-group-parents (the U2 read, 7): a bearer never sets a lineage
    if (bearer) this._notByAgent(t);   // row B-5418
    const parents = patch.parents !== undefined ? this._sanitizeParents(patch.parents, t.id) : undefined;   // lane lg-group-parents: refused BEFORE any field moves; applied LAST (below)
    // the cure's cure (2): a whole-list write that names the list it READ (`parentsBase`, the ids joined by commas) is refused when the
    // list moved meanwhile — a second window's stale copy would write a removed parent back (the (A) class through a narrow door)
    if (patch.parents !== undefined && patch.parentsBase !== undefined && String(patch.parentsBase) !== (Array.isArray(t.parents) ? t.parents : []).join(',')) throw Object.assign(new Error('the parent groups changed meanwhile (another window) — nothing was written; the tab shows them as they are now'), { code: 'parents_stale', parents: Array.isArray(t.parents) ? [...t.parents] : [] });   // cure 3 (a): the answer carries the list as it is
    // B-0248 step 3 (r1436): ONE ROW of the backlog (a page's change) is applied to the LIVE list (backlogWithRow), before any field moves
    if (patch.backlogRow !== undefined || patch.backlogAdd !== undefined) {
      if (patch.backlog !== undefined) throw Object.assign(new Error('a backlog write is the whole list or one row (backlogRow / backlogAdd), never both — nothing was written'), { code: 'backlog_row_bad' });
      patch = { ...patch, backlog: backlogWithRow(t.backlog, patch) };
    }
    // r19123: ONE ROW of the Context table (ctxRow / ctxAdd) is laid on the LIVE one (src/task-context.js withRowAct), before any field moves
    if (patch.ctxRow !== undefined || patch.ctxAdd !== undefined) {
      if (patch.ctx !== undefined || patch.folders !== undefined || patch.contextDir !== undefined) throw Object.assign(new Error('a write of the Context table is one row (ctxRow / ctxAdd) or the whole table, never both; nothing was written'), { code: 'ctx_row_bad' });
      patch = { ...patch, ctx: TC.withRowAct(this._ctxRows(t), patch, { selfId: t.id, within }) };
    }
    // r19123: …and no word past its bound, before any field moves. Of a list only what this write changes is asked: a longer one that stands holds nothing up
    if (patch.title !== undefined) within('title', patch.title);
    if (patch.objective !== undefined) within('objective', patch.objective);
    if (patch.attention) within('reason', patch.attention.reason);
    if (Array.isArray(patch.backlog)) {
      const stood = new Map((t.backlog || []).map((b) => [b.id, b]));
      for (const it of patch.backlog) { const b = (it && stood.get(it.id)) || {}; if (it && it.text !== b.text) within('backlogItem', it.text); if (it && typeof it.detail === 'string' && it.detail !== b.detail) within('detail', it.detail); }
    }
    // row B-34bd: the members written whole — judged before any field moves: whoever the list takes away was taken out by this write, whoever it adds comes back
    const members = patch.sessions !== undefined ? this._named(sanitizeStrArray(patch.sessions, 2000)) : null, membersLeft = members ? this._leftOfWrite(t, members, bearer ? 'agent' : 'person') : null;
    if (patch.archived !== undefined && !patch.archived && t.archived) this._backAsTeam(t, members || (Array.isArray(t.sessions) ? t.sessions : [])); else if (members && !patch.archived) this._oneTeam(t, members);
    // THE CHANGE IS WORKED OUT WHOLE, AND THEN LAID IN: `next` has each field as it shall stand (undefined: it goes), and nothing of the record moves before all of them are good. A refusal halfway left what it had moved in memory, the next save of anybody wrote
    // that to the disk, and the book of decisions (_decided) had it as that one's act
    const next = {};
    if (patch.title !== undefined) {
      const clean = String(patch.title || '').trim();
      if (!clean) throw new Error('title required');
      next.title = clean;
    }
    if (patch.kind !== undefined) {
      if (!KINDS.includes(patch.kind)) throw new Error('invalid kind');
      next.kind = patch.kind;
    }
    if (patch.archived !== undefined) { const was = t.archived === true; if (was && !patch.archived && TR.isTeam(t)) { const away = PEOPLE.awayOf([...PEOPLE.awayOf(t.away), { from: PEOPLE.endOf(t), till: Date.now() }]); if (away.length) next.away = away; } next.archived = !!patch.archived; if (!next.archived) next.archivedAt = undefined; else if (!was) next.archivedAt = Date.now(); }   // (when it was put away: a team counts its members' use up to then, and again from when it is back, src/server/usage-teams.js)
    if (patch.objective !== undefined) next.objective = String(patch.objective || '');
    const before = members && TR.isTeam(t) ? t.sessions || [] : [], out = before.filter((k) => !members.some((x) => sameConversation(x, k)));   // row B-5418: who leaves the team by this write
    // lane task-group-context: the table is written whole (`ctx`); the old fields still edit it, as the rows they mean
    // (folders = exactly these 自动发现会话 folders, contextDir = this 记笔记 folder / null = none)
    const ctxBefore = JSON.stringify(this._ctxRows(t));
    if (patch.ctx !== undefined) {
      if (!Array.isArray(patch.ctx)) throw new Error('ctx must be an array of rows');
      next.ctx = TC.sanitizeRows(patch.ctx, { selfId: t.id });
    }
    if (patch.folders !== undefined || patch.contextDir !== undefined) {
      const legacy = {};
      if (patch.folders !== undefined) legacy.folders = this._sanitizeFolders(patch.folders);
      if (patch.contextDir !== undefined) legacy.contextDir = this._sanitizeContextDir(patch.contextDir);
      const as = { ...t, ...next }; next.ctx = TC.applyLegacyPatch(this._ctxRows(as), this._res(as), legacy);
    }
    const ctxChanged = JSON.stringify(this._ctxRows({ ...t, ...next })) !== ctxBefore;
    if (patch.color !== undefined) next.color = this._sanitizeColor(patch.color);
    if (patch.pattern !== undefined) next.pattern = this._sanitizePattern(patch.pattern);
    if (patch.muted !== undefined) next.muted = patch.muted === true ? true : undefined;   // 主开发 r19459 (the owner's wish): none of its conversations blinks or pops up (src/lib/mute-marks.js); no agent is told of it
    if (patch.injectContext !== undefined) next.injectContext = !!patch.injectContext;
    // Background-job owner-notify tri-state (2.344.0): true/false override the
    // global agents.jobNotify for jobs owned by this group's sessions; null =
    // inherit. Any group's explicit false wins over another's true (quietest).
    if (patch.jobNotify !== undefined) next.jobNotify = patch.jobNotify === true ? true : patch.jobNotify === false ? false : null;
    // agent browser P1 (§3.2.5): the group's default profile for NEW sessions
    // (a `bp-<8 hex>` id or null); binding/unbinding never rewrites a running
    // session's pin — a default is where a session STARTS
    if (patch.browserProfileId !== undefined) next.browserProfileId = sanitizeBrowserProfileId(patch.browserProfileId);
    // MULTIVIEW D4: the group's default per-conversation browser cap — a conversation's own value (chip / Session Properties) wins
    if (patch.browserCap !== undefined) next.browserCap = sanitizeBrowserCap(patch.browserCap);
    // patch.plan is deliberately IGNORED (checklist removed 2.121.0) — an old
    // client bundle may still send it; a stored dormant t.plan stays untouched.
    if (patch.backlog !== undefined) {
      if (!Array.isArray(patch.backlog)) throw new Error('backlog must be an array');
      const taken = new Set(); // ids stay unique — a duplicated id gets re-minted
      const normalized = patch.backlog.map((it) => ({
        // stable identity — survives text edits, referenced by CLI/diff/user
        id: (typeof it?.id === 'string' && BACKLOG_ID_RE.test(it.id) && !taken.has(it.id)) ? (taken.add(it.id), it.id) : mintBacklogId(taken),
        text: String(it?.text || ''),
        status: BACKLOG_STATUSES.includes(it?.status) ? it.status : 'open',
        // closed set high|normal|low — anything else (absent, typo) is 'normal'
        priority: normalizePriority(it?.priority),
        // sessions that CLAIMED the item (reminder + diff-notification targets)
        claimedBy: sanitizeStrArray(it?.claimedBy, 20),
        // optional full context behind the one-liner (same split as Activity)
        ...(typeof it?.detail === 'string' && it.detail.trim() ? { detail: it.detail.trim() } : {}),
        // attribution: who parked it / who resolved it ('user' = from the UI)
        ...(it?.addedBy ? { addedBy: String(it.addedBy).slice(0, 120) } : {}),
        ...(Number(it?.addedAt) ? { addedAt: Number(it.addedAt) } : {}),
        ...(it?.resolvedBy ? { resolvedBy: String(it.resolvedBy).slice(0, 120) } : {}),
        ...(Number(it?.resolvedAt) ? { resolvedAt: Number(it.resolvedAt) } : {}),
      })).filter((it) => it.text);
      next.backlog = normalized; // every item — see the CAPS note: a bound is a READ's, never the store's
    }
    if (patch.attention !== undefined) {
      next.attention = patch.attention
        ? { reason: String(patch.attention.reason || ''), since: Number(patch.attention.since) || Date.now() }
        : null;
    }
    // Communication Channels v1 (2.362.0): how visible this group's sessions
    // are to sessions OUTSIDE the group — 'none' (default, opaque) |
    // 'visible' (listable) | 'messageable' (listable + can be messaged).
    // lane grants-unify: the level and the members it leaves OUT («除了») are the group's row of the ONE grants store, written
    // through the ONE writer — the record's own pre-unify `externalVisibility` stays on disk one release, never read
    if (patch.externalVisibility !== undefined || patch.externalVisibilityExcept !== undefined) this._setVisibility(id, patch, bearer ? 'agent' : 'user');
    // …and nothing can refuse any more: all of it is laid in
    for (const [f, v] of Object.entries(next)) if (v === undefined) delete t[f]; else t[f] = v;
    const came = members && TR.isTeam(t) ? members.filter((k) => !before.some((x) => sameConversation(x, k))) : []; if (members && TR.isTeam(t)) t.led = this._comeIn(t, t.led, came);
    if (members) { t.sessions = members; this._setLeft(t, membersLeft); this._archRebound(t.sessions); }
    const ancBefore = parents !== undefined ? this.ancestorsOf([t.id]) : [];   // the chain's cure (E, its read): the ancestors before the move
    if (parents !== undefined) { if (parents.length) t.parents = parents; else delete t.parents; }
    const ancMoved = parents !== undefined ? [...new Set([...ancBefore, ...this.ancestorsOf([t.id])])] : [];   // … and after: their derived descendants moved
    t.updatedAt = Date.now();
    // contentUpdatedAt gates AGENT re-injection: only what the injected context
    // actually renders (title/objective/backlog/the Context table) counts.
    // Cosmetic patches (color, injectContext, archived, kind, binds) bump only
    // updatedAt — they used to trigger a full "was UPDATED" re-injection to
    // every member agent. The table's own instant (ctxUpdatedAt) also reaches
    // every group that REFERENCES this one (contentAtOf).
    if (['title', 'objective', 'backlog', 'parents'].some((k) => patch[k] !== undefined) || ctxChanged) {
      t.contentUpdatedAt = t.updatedAt;
    }
    // lane lg-group-parents U4 (the read, MAJOR 2): what every DESCENDANT is told moves with this group's lineage, its archive, its
    // standing rules and its table — each one's own instant moves (an archived or removed parent is no longer an ancestor the
    // child's gate could read)
    const touched = (parents !== undefined || patch.archived !== undefined || patch.objective !== undefined || patch.title !== undefined || ctxChanged) ? this._touchDescendants(t.id, t.updatedAt) : [];
    if (ctxChanged) t.ctxUpdatedAt = t.updatedAt;
    this._save(); this._saidCame(t, came);
    const noticeIds = [...new Set([...touched, ...ancMoved, ...(patch.archived === false ? this._withAbove(t).slice(1) : [])])];
    if (out.length) this._sharesEnd(id, out, bearer ? 'agent' : 'user');
    this._notify(noticeIds.length ? [id, ...noticeIds] : id);   // the chain's cure (E, the U4 should + its read): every descendant touched, and the old and new ancestors, named in the notice
    return this._out(t);
  }

  remove(id, { answer = null, by = {} } = {}) {   // `by` = {who, ip} of the person's request (row B-96a4: the vault's own audit line names it)
    this._refuseUnread('deleting a Task Group'); // THE STORE HELD UNREAD: refused BY NAME before anything moves
    { const t = this.get(id); if (by.bearer) this._notByAgent(t); } // throws if missing; row B-5418: no other agent ends a team
    // B-574d family (4), S-groups (主开发 r12116 / r12362): an append of its archive ON ITS WAY lands FIRST — awaited, never the loop's
    // (_whenArchiveSettled); the removal (below, _removeNow) runs at that landing. The same removal pressed again while it waits JOINS it
    // (one removal, each press answered once); while it waits no new append of this group begins (_archiveProduce)
    const waiting = this._removing.get(id);
    if (waiting) { if (answer) waiting.push(answer); return { pending: true }; }
    const at = WHO.now(), as = (fn) => WHO.as(at.by, () => TRAIL.saying({ how: 'group-deleted' }, fn), at.via); by = { ...by, as };   // (whoever pressed is known now, and each step below is theirs however long it waits: the book of decisions)
    const due = archivableId(id) ? [...this._archQ].filter(([, q]) => q.gid === id && q.flying).map(([f]) => f) : [];
    const ears = answer ? [answer] : [];
    this._removing.set(id, ears);
    const end = (err, v) => {
      this._removing.delete(id);
      // refused (nothing removed): what the group still owes its archive is asked again — its producer gave nothing while the removal waited
      if (err) for (const [f, q] of this._archQ) if (q.gid === id && q.ids.size && !q.flying) this._archiveAsk(f);
      for (const ear of ears.splice(0)) { try { ear(err || null, v); } catch { } }
    };
    let behind = false;   // B-574d: what it was allowed is on its way off the disk, and the record goes behind that (_removeNow)
    const r = this._whenArchiveSettled(due, () => as(() => this._removeNow(id, by)), (err, v) => { if (!err && v && typeof v.then === 'function') { behind = true; v.then((x) => end(null, x), end); } else end(err, v); });
    if (r.pending || behind || answer) return r.pending || behind ? { pending: true } : r.value;
    if (r.err) throw r.err;   // answered at once (nothing on its way, or a refusal at once): as before
    return r.value;
  }
  /** the removal itself, once nothing of its archive is on its way (remove's step; the group may have gone meanwhile: nothing then) */
  _removeNow(id, by = {}) {
    // 主开发 r12380: the entry's two checks read AGAIN at the landing — a hold can BEGIN inside the wait (the store's first landing met a
    // file that appeared: _appeared), and a held store removes nothing (its archive folder would go while its record stays on disk)
    this._refuseUnread('deleting a Task Group');
    if (!this._state.tasks[id]) return;
    // row B-96a4 (主开发 r15843 / r15860): WHAT IT WAS ALLOWED GOES WITH IT, in an order in which a stop between two steps may take a right
    // away and never hands one out: (0) both stores that hold it answer, and no append of its archive is on its way, else the delete is
    // refused by name and nothing has moved; (1) every row it was GIVEN, its visibility row among them, in one write; (2) the
    // two-step codes it was given; (3) its archive and its record; (4) the rows that LEAVE IT OUT, once the record's removal is on disk —
    // taken earlier, a stop would let its conversations in at each of those places while the group still stands. B-574d: the rows are written off the loop, so
    // (3) waits for the landing of (1) (grants-store.js landing): a record gone first would leave them to the group that a backup brings back under its id. Not on disk ⇒ the group stands, without them, and says so
    const held = () => this.rightsOf(id), mine = held(); if (!mine.ok) throw rightsError('TASK_RIGHTS_KEPT', mine.error, mine.code);
    this._archiveIdle(id);
    const g = this._grants(), take = () => { this._takeRights(id, mine, by); return { ok: true }; };
    if (!g || typeof g.landing !== 'function') { take(); return this._dropRecord(id, held(), by); }
    let waited = false; const as = by.as || ((fn) => fn()), r = g.landing(take, () => as(() => {
      if (waited) try { this._refuseUnread('deleting a Task Group'); } catch (e) { throw rightsError('TASK_RIGHTS_GONE', e.message, e.code); }   // (that one IS saved: what stops the delete is the list of the groups)
      if (!this._state.tasks[id]) return undefined;
      const now = held();   // what it was given while that was on its way goes too, before its record
      return waited && now.ok && (now.to.length || now.codes.length) ? this._removeNow(id, by) : this._dropRecord(id, now, by);
    }));
    if (!r || typeof r.then !== 'function') return r;
    waited = true; return r.then((x) => { if (x && x.half) throw rightsError('TASK_RIGHTS_UNSAVED', 'the storage is slow or failing', x.why); });
  }
  /** …and its archive with its record: steps 3 and 4 (`mine`: what still names it, rightsOf) */
  _dropRecord(id, mine, by = {}) {
    // THE BASE'S ORDER (the release is the oracle — the census cure, 主开发 2026-11-19 08:56Z, the hunt's finding 4): the cleanup in
    // the other stores FIRST, then the record. A kill before the record lands brings the group back WITHOUT its visibility row (the
    // safe side: it admits nobody new).
    // its archived Activity log goes with it (first: a failed delete keeps the group, never orphaned words)
    const was = this._state.tasks[id];
    try { if (archivableId(id)) { this._archiveDrop(id); fs.rmSync(path.join(this._archiveRoot, id), { recursive: true, force: true }); } }
    catch (e) { throw rightsError('TASK_ARCHIVE_KEPT', e.code || e.message, e.code); }
    const touched = this._touchDescendants(id, Date.now());   // lane lg-group-parents U4: the descendants are told without it (the cure (E): each named in the notice)
    delete this._state.tasks[id];
    for (const c of Object.values(this._state.tasks)) if (c && Array.isArray(c.parents) && c.parents.includes(id)) { if (!touched.includes(c.id)) touched.push(c.id); const left = c.parents.filter((p) => p !== id); if (left.length) c.parents = left; else delete c.parents; }   // lane lg-group-parents: a gone parent leaves every child's list
    this._legacy.delete(id); this._keepsGone(was);
    const saved = this._save();
    // step 4 rides the landing (src/store-writer.js ride): a write that fails or waits keeps it, and it runs when the removal lands,
    // however late; a hub that stops before then never ran it — the group is back on disk, and still left out
    if ((!mine.ok || mine.except.length) && saved && saved.ok) require('./store-writer.js').ride(this._writer(), this._file, () => (by.as || ((fn) => fn()))(() => this._dropLeftOut(id, by)), { what: 'a deleted Task Group leaves the lists that left it out', timeoutMs: null });
    this._notify(touched.length ? [id, ...touched] : id);
  }
  /** WHAT STAYS OF A TEAM THAT IS DELETED: its name as it stands at that moment and who was of it from when to when (PURE src/team-people.js goneOf), so that what it used is still one row in the Usage window (src/server/usage-teams.js).
   *  Nothing else of it stays, and it gives nobody anything: no list, no right and no id is read from here. An ordinary group leaves nothing. At most GONE_TEAMS_MAX of them, the latest. It goes in the write that takes the record away */
  _keepsGone(t) {
    if (!TR.isTeam(t)) return;
    const row = PEOPLE.goneOf(t, TR.read(t.led, t.sessions), { at: Date.now(), before: this.namesBefore() }); if (row) this._state.goneTeams = [...this.goneTeams().filter((x) => x.id !== t.id), row].slice(-GONE_TEAMS_MAX);
  }
  /** …the ones that are not there again under their id (a backup brought them back) → [{ id, title, at, lead, members: [{ key, as, by, left? }], spans: [{ sid, key, from, till }] }], the one that was deleted last at the end */
  goneTeams() { return (Array.isArray(this._state.goneTeams) ? this._state.goneTeams : []).filter((x) => x && typeof x.id === 'string' && Array.isArray(x.spans) && Array.isArray(x.members) && !this._has(x.id)); }
  /** …and the name of one goes from there, on the person's press in the Usage window: what it used stays, in a row without a name → is there one */
  unnameGone(id) {
    this._refuseUnread('taking away the name of a deleted team'); const row = this.goneTeams().find((x) => x.id === id); if (!row) return false;
    if (row.title) { this._state.goneTeams = this._state.goneTeams.map((x) => (x === row ? { ...row, title: '' } : x)); this._save(); } return true;
  }
  /** CONVERSATIONS DELETED FOR GOOD (`ids`, bare or with their program) go from what is kept of deleted teams, every row of it (PURE src/team-people.js goneWithout). What the ledger still holds of one is a row of its own from then on.
   *  → { ids: how many of them stood there, teams: how many teams went whole, for nothing was left of them, notOnDisk?: true }. With `notOnDisk` they are gone here and the write is owed; a restart before that brings them back, so whoever asks says so */
  async forgetInGoneTeams(ids) {
    this._refuseUnread('taking deleted conversations out of what is kept of deleted teams'); const r = PEOPLE.goneWithout(this._state.goneTeams, ids); if (!r.ids) return { ids: 0, teams: 0 };
    this._state.goneTeams = r.rows; this._save(); const landed = await this.persisted();
    return { ids: r.ids, teams: r.teams, ...(landed ? {} : { notOnDisk: true }) };
  }
  /** row B-96a4: the two-step codes' list (src/server/vault-totp.js, built later than this store) — a store or a getter. Until it is handed
   *  over nobody knows what it holds: rightsOf says so, and a delete waits */
  setCodes(codes) { this._codes = typeof codes === 'function' ? codes : () => codes; }
  /** row B-96a4: WHAT A GROUP WAS ALLOWED, AND WHERE IT IS LEFT OUT, by the two stores that hold it (the grants store and the codes' own
   *  list; a locked vault answers both: neither holds a secret). A store that cannot be READ is a refusal by its own words, and the codes'
   *  list NOT HANDED OVER is one too (主开发 r15954), never «nothing»: what it holds for this group is unknown. Only a group store made with
   *  no grants store at all (a suite's bare one) holds no right.
   *  → {ok:true, to:[{door, resource}], except:[{door, resource}], codes:[name]} | {ok:false, code, error} */
  rightsOf(id) {
    const g = this._grants(), c = this._codes ? this._codes() : null;
    if (g && !c) return { ok: false, code: 'codes_not_open', error: 'the list of the two-step codes is not open yet' };
    const r = g ? g.groupHolds(String(id)) : { ok: true, to: [], except: [] };
    if (!r.ok) return { ok: false, code: r.code, error: r.error };
    const k = c ? c.groupHolds(String(id)) : { ok: true, names: [] };
    if (!k.ok) return { ok: false, code: k.code, error: k.why || k.code };
    return { ok: true, to: r.to, except: r.except, codes: k.names };
  }
  /** row B-96a4: WHAT THE CONFIRM OF A DELETE COUNTS — rightsOf, and what reaches its sessions by the groups around it: `above` = the rows
   *  its parent groups were given (not «this group only») and the ones that leave a parent out; `children` = its child groups, when anything
   *  reaches them through it (an ARCHIVED group gives nothing itself, but the road to its child groups runs through it: ancestorsOf). By the
   *  archive's law (second unit) an archived group still LEAVES OUT, itself, those under it and through it: what leaves out any group above
   *  counts, an archived one's too, whether this group lives or not, and an archived child group counts when anything leaves it out. A
   *  read only: a delete takes the rows of the group itself, never a parent's. */
  deleteFactsOf(id) {
    const mine = this.rightsOf(id); if (!mine.ok) return mine;
    const g = this._grants(), t = this._state.tasks[id], above = { to: [], except: [] };
    const under = this._descendantsOf(id), kids = under.filter((c) => !this._state.tasks[c].archived).length;
    const seen = new Set([id]), road = g && t ? [...this.parentsOf(id)] : [];
    while (road.length) {
      const a = road.shift(); if (seen.has(a)) continue;
      seen.add(a); road.push(...this.parentsOf(a));
      const r = g.groupHolds(a); if (!r.ok) return { ok: false, code: r.code, error: r.error };
      if (!this._state.tasks[a].archived && (!t.archived || kids)) above.to.push(...r.to.filter((x) => !x.only));
      above.except.push(...r.except);
    }
    const leaves = above.except.length || mine.except.length, gives = above.to.length || (t && !t.archived && mine.to.some((x) => !x.only));   // what an archived group was given reaches nobody under it
    return { ...mine, above, children: leaves ? under.length : gives ? kids : 0 };
  }
  /** WHAT REACHES THIS GROUP, as keys: `rows` (a line of the Context tables it is told, its own and those of the groups above it, each once), `rules` (a group above it whose standing rules it is told), `given` (a place that it, or
   *  one above it, was given, not «this group only») and `out` (a place that leaves out it or one above it, an archived one too: _above). `unknown`: what was given cannot be read now. An archived group is told and given nothing.
   *  Asked before and behind a change of the groups above it (PATCH /api/tasks/:id): the difference is what it has no more (src/may-use-model.js reachLost) */
  reachOf(id) {
    const t = this.get(id), g = this._grants(), up = this.ancestorsOf([id]), out = { rows: new Set(), rules: new Set(), given: new Map(), out: new Map(), unknown: false }; if (t.archived) return out;
    for (const it of this._tableRows(t)) if (!it.head && !it.gone && it.row && it.row.path) out.rows.add(it.x && it.x.abs ? 'abs:' + it.x.abs : 'path:' + it.row.path);
    for (const a of up) if (String(this._state.tasks[a].objective || '').trim()) out.rules.add(a);
    const living = new Set([id, ...up]);
    for (const a of g ? [id, ...this._above([id])] : []) {
      const r = g.groupHolds(a); if (!r.ok) { out.unknown = true; break; }
      if (living.has(a)) for (const x of r.to) if (a === id || !x.only) out.given.set(`${x.door}|${x.resource}`, { door: x.door, resource: x.resource });
      for (const x of r.except) out.out.set(`${x.door}|${x.resource}`, { door: x.door, resource: x.resource });
    }
    return out;
  }
  /** steps 1 and 2 of a delete: what it was given goes, one write a store. A refusal keeps the group and says what it lost. */
  _takeRights(id, mine, by = {}) {
    const g = this._grants(), c = this._codes ? this._codes() : null;
    const w = g ? g.dropGroup(String(id), 'to', by.bearer ? 'agent' : 'user') : { ok: true };
    if (!w.ok) throw rightsError('TASK_RIGHTS_KEPT', w.error || w.code, w.code);
    const k = c && mine.codes.length ? c.dropGroup(String(id), { who: (by && by.who) || null, ip: (by && by.ip) || null }) : { ok: true };
    if (!k.ok) throw rightsError('TASK_RIGHTS_PART', k.why || k.code, k.code);
  }
  /** step 4 of a delete: the rows that leave the group out let go of it, its removal on disk. A group that is back under its id by then (an
   *  import) keeps them: they are its own. What stays names nobody: no new group gets its id. */
  _dropLeftOut(id, by = {}) {
    if (this._state.tasks[id]) { console.warn(`[tasks] ${id} was deleted and is there again: the places that leave it out stay, they are its own`); return; }
    let why = null; try { const r = this._grants().dropGroup(String(id), 'except', by.bearer ? 'agent' : 'user'); if (!r.ok) why = r.code || 'refused'; } catch (e) { why = (e && (e.code || e.name)) || 'an error'; }
    if (why) console.warn(`[tasks] ${id} is deleted; the places that leave it out still name it (${why}) — they leave out nobody`);
  }
  /** row B-5418: whoever was taken out of a team leaves behind what was shared with it there, and what it shared: it gave nothing from then on, and comes back to nothing (one that the archive took out is only away). What of a cleared chat has not
   *  followed yet counts as the one's whose place it is by now (team-record sharesLeft): it goes with that one, and stays where the old one alone is taken out. A store that cannot
   *  take it now keeps them, and says so here: they give nothing while that one is out, and the page of the thing names each with its own press */
  _sharesEnd(id, keys, by = 'user') {
    const t = this._state.tasks[id], out = t && TR.isTeam(t) ? keys.map(String).filter((k) => GM.keyFromSessionKey(k)) : []; if (!out.length) return;
    let why = null; try { const g = this._grants(), r = g ? g.dropShares(String(id), (door) => TR.sharesLeft(t.led, out, door).map((k) => GM.keyFromSessionKey(k)), by) : { ok: true }; if (!r.ok) why = r.code || 'refused'; } catch (e) { why = (e && (e.code || e.name)) || 'an error'; }
    if (why) console.warn(`[tasks] ${id}: what was shared with ${out.length} that left it stays on the lists (${why}) — it gives nothing while they are out`);
  }
  // Granular tag add/remove — atomic server-side so two clients binding
  // different sessions never clobber each other's sessions array.
  // row B-34bd: `by` says whose act it is — 'person' (the default), 'agent', and a START's own add, which lands once the conversation has
  // an id: 'start' with `since`, the time of that start (task-membership leftWithout). An add that may not undo who
  // took the conversation out is REFUSED BY NAME (code taken_out), nothing written.
  //  row B-5418: `says` = what a team's record says of a new member ({ for, by, mode }), in the same write as its place: one that is there and of whom nothing is said is nobody's to understand
  bind(id, sessionKey, { by = 'person', since = null, says = null } = {}) {
    this._refuseUnread('adding a conversation to a Task Group'); // THE STORE HELD UNREAD: refused BY NAME before anything moves
    const t = this.get(id);
    if (by === 'agent') this._notByAgent(t);   // row B-5418
    const key = this._named([String(sessionKey || '')])[0] || '';
    if (!key) throw new Error('sessionKey required');
    this._oneTeam(t, [key]);
    if (!Array.isArray(t.sessions)) t.sessions = [];
    const back = t.sessions.includes(key) ? null : leftWithout(t.left, [key], { by, since });
    if (back && back.held.length) throw takenOut(back.held.some((m) => m.by === 'person') ? 'person' : null);
    // the census cure (finding 3): a conversation bound AGAIN after its archive stays — an unbind still owed for it is not retried
    // (it re-enters the baseline: the person's later act wins)
    this._archRebound([key]);
    const come = TR.isTeam(t) && back ? this._comeIn(t, t.led, [key]) : t.led, now1 = Date.now(), led = TR.isTeam(t) && says ? TR.withPicks(TR.withMember(come, key, says, now1), key, says.picks, says.by, now1) : come, meant = led === come ? null : TEAM_TRAIL.meantBy(come, led, id);   // (whoever put it there, its row says since when it is in the team: what it did before is not the team's)
    if (back || led !== t.led) {
      if (back) { const rest = t.sessions.filter((k) => !sameConversation(k, key)), at = TR.isTeam(t) ? this._placeOf(t, rest, key) : rest.length; t.sessions = [...rest.slice(0, at), key, ...rest.slice(at)]; this._setLeft(t, back); }   // an older spelling of the same conversation gives way to its name
      if (led !== t.led) t.led = led;
      t.updatedAt = Date.now();
      this._save({ meant }); if (back) this._saidCame(t, [key], { opened: !!says });
      this._notify(this._withAbove(t));
    }
    return { ...t, left: leftOutOf(t.left) };
  }

  unbind(id, sessionKey, { by = 'person' } = {}) {
    this._refuseUnread('removing a conversation from a Task Group'); // THE STORE HELD UNREAD: refused BY NAME before anything moves
    const t = this.get(id);
    if (by === 'agent') this._notByAgent(t);
    this.unbindKeys([String(sessionKey || '')], { ids: [id], exact: true, by });
    return { ...t, left: leftOutOf(t.left) };
  }

  /** THE ONE UNBIND WRITER (lane task-group-fanout): `keys` leave the members (sessions[]) of `ids` (every group when
   *  null) — ONE save, ONE notify naming the groups that changed (the rule: task-membership membersWithout). `dryRun`
   *  writes nothing (the migration archives what would go first). → { changed: [group id], gone: { groupId: [key] } }
   *  row B-34bd: LEAVING IS REAL — the list is one of three facts that make a member, so whoever leaves is MARKED (`left`, who took it out:
   *  `by`), with a bound. A press that names its group marks a conversation the list does not hold too: one started there whose own add never
   *  landed, one its folder finds. Every group at once (the archive) marks only whom it took off a list. A press speaks of the CONVERSATION
   *  (its keys are read as names, _named): whatever spelling an older list holds it by, it leaves. */
  unbindKeys(keys, { ids = null, exact = false, dryRun = false, by = 'person' } = {}) {
    if (!dryRun) this._refuseUnread('a membership change'); // THE STORE HELD UNREAD (a dry run writes nothing)
    const changed = [], gone = {}, at = Date.now();
    if (ids) keys = this._named(Array.isArray(keys) ? keys.map(String) : []);
    for (const t of ids ? ids.map((i) => this._state.tasks[i]).filter(Boolean) : Object.values(this._state.tasks)) {
      const r = membersWithout(t.sessions, keys, { exact, same: !!ids });
      const left = !dryRun && (ids || r.gone.length) ? leftWith(t.left, ids ? keys : r.gone.map(String), { by, at }) : null;
      if (!r.gone.length && !(left && left.moved)) continue;
      changed.push(t.id); if (r.gone.length) gone[t.id] = r.gone;
      if (dryRun) continue;
      t.sessions = r.keep;
      this._setLeft(t, left);
      t.updatedAt = at;
    }
    if (changed.length && !dryRun) { this._save({ how: by === 'archive' ? 'archived' : null }); if (by !== 'archive') for (const [g, out] of Object.entries(gone)) this._sharesEnd(g, out, by === 'agent' ? 'agent' : 'user'); this._notify(changed); }
    return { changed, gone };
  }

  // ── A TEAM (row B-5418, 主开发 r18278; what its record says and what holds in it: src/team-record.js) ─────────────────────────────────
  _teamNo(code, id) { return teamNo(code, this._has(id) ? this._titleOf(id) : id, { teamId: id }); }
  /** no other agent acts on a team: a Group manager may change, join and empty any ordinary group, and with a team it would come to hold what the team holds. A START's own add ('start') and the
   *  archive's take-out are none of these */
  notByAgent(id) { this._notByAgent(this.get(id)); }
  _notByAgent(t) { if (TR.isTeam(t)) throw this._teamNo('led_by_person_only', t.id); }
  /** a conversation is of one team alone: whoever leads one team would else be a member of another, whose lead could end it */
  _oneTeam(t, keys) { if (!TR.isTeam(t) || t.archived) return; for (const k of keys) { const other = this.teamsWith(k).find((x) => x !== t.id); if (other) throw this._teamNo('in_other_team', other); } }
  /** …nor where a start owes it to another one (`owed`: its group ids), which no list shows yet: refused as an add to group `id` */
  oneTeamWith(id, owed) { const other = (owed || []).find((x) => { const t = x !== id && this._has(x) ? this._state.tasks[x] : null; return TR.isTeam(t) && !t.archived; }); if (other) throw this._teamNo('in_other_team', other); }
  /** …AND A TEAM THAT IS PUT AWAY HOLDS NOBODY (主开发 r18288): its conversations may be of another team meanwhile. Brought back while one of them is, it stays away, and `members` names them: [{ key, teamId, team }] */
  _backAsTeam(t, keys) { if (!TR.isTeam(t)) return; const members = keys.flatMap((key) => this.teamsWith(key).filter((x) => x !== t.id).slice(0, 1).map((x) => ({ key, teamId: x, team: this._titleOf(x) }))); if (members.length) throw Object.assign(this._teamNo('members_elsewhere', t.id), { members }); }
  /** the team's record as it holds → { lead, limits, members, manage, folders, making? } | null: that group is no team. While the store is held nobody can say (isHeldUnread) */
  ledOf(id) { const t = this._has(id) ? this._state.tasks[id] : null; return TR.isTeam(t) ? TR.read(t.led, t.sessions) : null; }
  /** the home folder that this store reads a group's folders with (src/server/why.js judges one as it does) */
  get homeFolder() { return this._home; }
  /** the living teams whose list names this conversation, by any spelling → [group id]: one that is put away holds nobody */
  teamsWith(sessionKey) { const k = String(sessionKey || ''); return k ? Object.values((this._state && this._state.tasks) || {}).filter((t) => TR.isTeam(t) && !t.archived && Array.isArray(t.sessions) && t.sessions.some((x) => sameConversation(x, k))).map((t) => t.id) : []; }
  /** the open rows this conversation has claimed, over every living group → [{ id, group, text }] (the turn log: the task a turn was for). None while the store is held */
  claimsOf(sessionKey) { const k = String(sessionKey || ''); if (!k || this._unread) return []; return Object.values((this._state && this._state.tasks) || {}).filter((t) => !t.archived).flatMap((t) => (t.backlog || []).filter((b) => (b.status || 'open') === 'open' && Array.isArray(b.claimedBy) && b.claimedBy.some((x) => sameConversation(x, k))).map((b) => ({ id: b.id, group: t.id, text: b.text }))); }
  /** the living teams under the group `id`, as the one question reads them (task-membership isMemberOf `below`); none where no team stands, which is asked at every prompt */
  _teamsUnder(id) { return this.teams().length ? this._descendantsOf(id).map((x) => this._state.tasks[x]).filter((t) => TR.isTeam(t) && !t.archived).map((t) => memberRowOf(t, () => [])) : []; }
  /** whom a write names that puts somebody into a team, or brings a team back: the groups above it as well, for whoever was of one of them by its folder alone is not any more (_teamsUnder) → [id, …] */
  _withAbove(t) { return TR.isTeam(t) ? [t.id, ...this._above([t.id])] : [t.id]; }
  /** WHERE THE LEAD OF A TEAM SPEAKS FOR IT: the living Task Groups its team stands in, one step up → [group id]; for whoever leads none, []. The rule is src/msg-acl.js levelFor's: outside its team a team is spoken for by its lead alone */
  speaksIn(sessionKey) { const k = String(sessionKey || ''); return [...new Set(this.teamsWith(k).filter((id) => { const lead = this._state.tasks[id].led.lead; return !!lead && sameConversation(lead, k); }).flatMap((id) => this.parentsOf(id)))].filter((p) => !this._state.tasks[p].archived); }
  /** the teams there are → [group id]; `all`: also those that are put away, which hold nobody */
  teams({ all = false } = {}) { return Object.values((this._state && this._state.tasks) || {}).filter((t) => TR.isTeam(t) && (all || !t.archived)).map((t) => t.id); }
  /** a new team in ONE write, marked as being made: the mark goes in the write that names its lead (setTeamLead). `limits`: as team-record limitsPlan answered them */
  createTeam(body, { limits = null } = {}) { return this.create(body, { led: TR.fresh({ limits }) }); }
  /** THE ONE WRITER of a team's record: `fn` gets it as it stands and answers the one that shall stand; the very same one = nothing to write → was anything written */
  writeLed(id, act, fn, { about = null } = {}) {   // `about`: the one head of its keys that the act is about (src/trail-team.js), where the same change takes other things along
    this._refuseUnread(act);
    const t = this.get(id); if (!TR.isTeam(t)) throw this._teamNo('no_team', id);
    const next = fn(t.led); if (next === t.led) return false;
    const meant = new Set([...TEAM_TRAIL.meantBy(t.led, next, id)].filter((k) => !about || k.startsWith(`${about}|`))); t.led = next; t.updatedAt = Date.now(); this._save({ meant }); this._notify(id); return true;
  }
  /** WHO LEADS (null: nobody): a person's act, no agent's road comes here. The new lead is put on the team's list in the same write, and the former one stays on it as a member → { lead, was } */
  setTeamLead(id, sessionKey = null) {
    this._refuseUnread('who leads a team');
    const t = this.get(id), was = (this.ledOf(id) || {}).lead || null; if (!TR.isTeam(t)) throw this._teamNo('no_team', id);
    const key = sessionKey === null ? null : this._named([String(sessionKey || '')])[0] || ''; if (key === '') throw new Error('sessionKey required');
    if (key) this.bind(id, key, { by: 'person' });   // (refused here where it is of another team)
    this.writeLed(id, 'who leads a team', (led) => (key ? TR.whole(TR.withLead(led, key)) : TR.withLead(led, null)), { about: 'lead' });   // (what one had as a member goes as it leads, and so does what others might do to it: nobody took that back)
    return { lead: key, was };
  }
  /** A CHAT WAS CLEARED: the window that showed `fromKey` goes on as `toKey` (主开发 r18288; what moves: team-record movedOn). In every living team that has the old one on its list the new one gets the place, in one
   *  write; the old one stays as an ordinary member. A new one that is of another team by its own keeps to that, and is said. ONCE for the two of them, whoever asks again and when (each start of the hub does): what somebody
   *  changed since stands. Taken out of the team by a person before a word was said to it, the new one stays out, and the place where it was. `clearedAt`: when it was. A place that went on from the old one since (opened
   *  again elsewhere and cleared there) stays where it went: a start asks for the earlier window too → the group ids */
  placeMovesOn(fromKey, toKey, { log = (m) => console.log(m), clearedAt = 0 } = {}) {
    this._refuseUnread('a place in a team that goes along with its window');
    const [from] = this._named([String(fromKey || '')]), [to] = this._named([String(toKey || '')]), ids = [], its = []; if (!from || !to || sameConversation(from, to)) return ids;
    for (const id of this.teamsWith(from)) {
      const t = this._state.tasks[id], other = this.teamsWith(to).find((x) => x !== id); if (((t.led && t.led.members) || []).some((m) => m && m.goneOn && sameConversation(m.key, from) && (sameConversation(m.goneOn, to) || (clearedAt > 0 && Number(m.goneAt) >= clearedAt)))) continue;
      if (other) { log(`[tasks] ${id}: a cleared chat's place stays with the old conversation, for the new one is of the team ${other}`); continue; }
      const back = t.sessions.some((k) => sameConversation(k, to)) ? null : leftWithout(t.left, [to], { by: 'agent' }); if (back && back.held.length) continue; if (back) { t.sessions = [...t.sessions, to]; this._setLeft(t, back); }
      its.push(...TG.keysWith(t, TG.convOf(from))); t.led = TR.movedOn(t.led, from, to, Date.now()); t.updatedAt = Date.now(); ids.push(id);
    }
    if (ids.length) { this._save({ rule: 'clear', under: [...new Set([...ids.map((id) => K.in(id, TG.convOf(from))), ...its])].slice(0, SETS_MAX) }); this._notify([...new Set(ids.flatMap((id) => this._withAbove(this._state.tasks[id])))]); }
    return ids;
  }
  /** …and what others of the team let it use, and it let them, follows in the grants (src/server/team-gives.js followOver): what has not yet, the earliest clear first → [{ team, from, to: whose the place is by now, however often that window was cleared since, owed: 'all' | 'vault', at }] */
  sharesOwed() {
    return this._unread ? [] : this.teams().flatMap((id) => this.ledOf(id).follows.map((d) => ({ team: id, ...d })));
  }
  /** …it has, or (`owed`) all but that */
  sharesFollowed(id, { from, to }, owed = null) { this.writeLed(id, 'what goes along with a cleared chat', (led) => TR.followed(led, from, to, owed)); }
  /** A THING HAS ANOTHER NAME FROM NOW ON (a window that was started again): what a team keeps from one of it by the old name is kept by the new one, in every team → how many teams said something of it */
  thingMovesOn(door, from, to) { this._refuseUnread('what is kept from a member of a team'); const was = (id) => this.ledOf(id).notFor.filter((r) => r.door === String(door) && r.resource === String(from)).map((r) => TEAM_TRAIL.notKey(id, r));
    return this.teams({ all: true }).filter((id) => WHO.as(WHO.hub('window-went-on'), () => TRAIL.saying({ under: was(id) }, () => this.writeLed(id, 'what a member may use', (led) => TR.thingRenamed(led, String(door), String(from), String(to)))))).length; }   // (VibeSpace's own step, whoever started that window again: who keeps it from whom is as it was)
  /** is a team of 2.369.462 here still, whose record is to be made of what its key says (the migration below): its key is no waste before that */
  oldTeamsStand() { return this._unread ? null : TR.hasOld(this._state.tasks); }
  /** THE TEAMS OF 2.369.462 GET THEIR RECORD, once (src/server/migrations.js 2026-12-team-record; what of them comes along: team-record fromOld). `aside(gone)` is handed the hidden groups before
   *  anything moves: a throw there moves nothing. One write holds the new record and the end of the old one → how many of each */
  oldTeams({ keys = null, known = [], aside = null } = {}) {
    this._refuseUnread('the teams\' own record');
    const tasks = this._state.tasks; if (!TR.hasOld(tasks)) return { teams: 0, gone: 0 };
    const r = TR.fromOld(tasks, typeof keys === 'function' ? keys() : keys, { known });
    if (aside) aside(Object.fromEntries(r.gone.map((id) => [id, tasks[id]])));
    this._state.tasks = TR.laid(tasks, r, Date.now()); for (const id of r.gone) this._legacy.delete(id);
    for (const [id, from] of Object.entries(r.above)) this.addProgress(id, { note: `This Task Group stood under ${from.map((x) => `"${this._titleOf(x)}"`).join(', ')}, which is a team now. Nothing stands under a team, so what that one is given does not reach this group any more` });   // (said where the person reads it; the load would take the link out in silence)
    this._save({ word: 'migration' }); this._notify();
    return { teams: Object.keys(r.led).length, gone: r.gone.length, ...(Object.keys(r.above).length ? { unlinked: Object.keys(r.above) } : {}) };
  }

  /** row B-34bd: ONE NAME A CONVERSATION. The hub asks for a member by `<program>:<its own id>`, or `webui:<id>` while it has none; a page names one
   *  that has no id yet `claude:sess-…`, an agent may write the bare id, or another program's name before it, and the list took each as it came: the
   *  hub never found that member, and a person's mark did not meet it. So every write of a list goes through here (bind, unbind, the members
   *  written whole, an import): the live session's name (`liveNames`), a full name as it stands, a bare id by the full name this store has for
   *  it, or as Claude Code's by its form (claudeName, the repair's own rule); what nobody can name stays as it was written. → (key) => name */
  _nameOf() {
    let live = null, known = null; try { live = this._liveNames(); } catch { live = null; }
    return (k) => {
      const v = String(k == null ? '' : k), id = conversationOf(v); if (!id) return v;
      if (live && live.get(id)) return live.get(id);
      if (v.includes(':')) return v;
      if (!known) { known = new Map(); for (const t of Object.values(this._state.tasks)) if (t && typeof t === 'object') for (const x of [...(Array.isArray(t.sessions) ? t.sessions : []), ...leftIndex(t.left).keys()]) if (leftKey(x) && !known.has(conversationOf(x))) known.set(conversationOf(x), x); }
      return known.get(id) || claudeName(id) || v;
    };
  }
  _named(list) { return memberNames(list, this._nameOf()).list.filter(Boolean); }

  /** the repair reads its records off the loop: between its start and its end nothing moves a `webui:<id>` entry to the id its session got since (the
   *  repair says which of those showed nobody). Whoever has to wait asks whenWhole: run now, or once the store reads again and the repair has ended.
   *  `first`: at a lift it runs among the id changes, before any listener is told (readAgain); `fn(true)` = that telling is still to come, it tells nobody itself */
  repairStarts() { this._repairOwes = this._repairOwes || []; this._repairMoved = this._repairMoved || []; }
  // (its end is told though no list moved: what was kept because a name was not known yet is judged again then: an open exit, and the browsers whose list names a Task Group)
  repairEnds() { const owed = this._repairOwes; if (!owed) return; this._repairOwes = null; this._repairMoved = null; for (const fn of owed) this.whenWhole(fn); this._notify([]); }
  whenWhole(fn, { first = false, untold = false } = {}) {
    if (this._unread) { const off = this.onLift(Object.assign(() => { off(); this.whenWhole(fn, { first, untold: first }); }, { first })); return false; }
    if (this._repairOwes) { this._repairOwes.push(fn); return false; }
    try { fn(untold); } catch (err) { console.warn(`[tasks] what waited for the Task Groups' lists failed (${(err && err.code) || 'an error'})`); }
    return true;
  }
  isRepairing() { return !!this._repairOwes; }
  /** row B-34bd: THE LISTS WRITTEN BEFORE THIS RELEASE, put right once (src/server/migrations.js 2026-12-task-group-member-names; the rule: task-membership
   *  repairedMembers). `records`: every session record; `aside(gone)`: called before anything moves, with the entries that go ({ groupId: [entry] }) — a throw
   *  there moves nothing. → a promise of the counts, kept once the lists are ON DISK (the store writer's landing, never the loop's); else it fails by name: the
   *  next start does it again, and says the same */
  async repairMemberNames({ records = [], aside = null } = {}) {
    this._refuseUnread("the member lists' repair"); // THE STORE HELD UNREAD: refused BY NAME before anything moves
    // an id that changed while the records were read: its record says the old one, the lists the new
    for (const [from, to] of this._repairMoved || []) records = records.map((r) => (r && r.key === from && !r.borrowed ? { ...r, key: to, was: [...(r.was || []), conversationOf(from)] } : r));
    const all = Object.values(this._state.tasks).filter((t) => t && typeof t === 'object'), nameOf = bareNamer(all, records), at = Date.now(), owed = this._startsOwed();
    const later = laterSeed(this._state.later, records, all, at), plan = all.map((t) => [t, repairedMembers(t, { records, nameOf, at, owed, later: later.map })]), gone = {};
    for (const [t, r] of plan) if (r.gone.length) gone[t.id] = r.gone;
    if (Object.keys(gone).length && typeof aside === 'function') aside(gone);
    const ids = [];
    for (const [t, r] of plan) if (r.moved) { t.sessions = r.sessions; this._setLeft(t, { left: r.left, moved: r.marks, dropped: r.dropped }); ids.push(t.id); }
    if (later.moved) this._state.later = later.map;
    this.repairEnds();   // the lists say it now: a start's bind waits for the records' read, never for the disk below
    if (ids.length || later.moved) {
      this._save({ word: 'migration' }); if (ids.length) this._notify(ids);
      if (!(await this.persisted())) throw Object.assign(new Error('task-groups.json: the repaired member lists are in memory and not on disk yet — not recorded, the repair runs again at the next boot'), { code: 'EVSNOTONDISK' });
    }
    return repairCounts(plan.map(([, r]) => r));
  }

  /** row B-34bd (主开发 r16098 (c)): of `jobs` (data/jobs.json's records) those whose owner is out of a group it was started in by the repair's own mark (`update`:
   *  nobody pressed it) and in it by nothing else (its folder) → { jobs: [{ job: its record, groups: [title] }], unread: how many could not be judged, a folder of
   *  such a group being still unread }. Read from what stands: asked again it says the same */
  async jobsLeftOut(jobs) {
    const out = [], marked = new Map(), nameOf = this._nameOf(); let unread = 0;
    for (const t of Object.values(this._state.tasks)) if (t && !t.archived) { const l = [...leftIndex(t.left)].filter(([, by]) => by === 'update').map(([k]) => conversationOf(k)); if (l.length) marked.set(t.id, new Set(l)); }
    for (const j of marked.size && Array.isArray(jobs) ? jobs : []) {
      const o = (j && j.owner) || {}, id = (o.conversation && o.conversation.id) || '', into = Array.isArray(o.initialGroupIds) ? o.initialGroupIds : [];
      if (!id || !into.some((g) => marked.has(g))) continue;
      const names = this.ownerNames([nameOf(id), ...Object.keys(this._state.later || {}).filter((k) => conversationOf(k) === id)], ownerSince(o)), from = into.filter((g) => marked.has(g) && names.some((k) => marked.get(g).has(conversationOf(k)))); if (!from.length) continue;
      const gs = await this.groupsForSessionDecided({ sessionKey: names[0], alsoKeys: names.slice(1), cwd: o.cwd || '', hostId: o.hostId || null, initialGroupIds: into }) || [], is = new Set(gs.map((g) => g.id)), groups = from.filter((g) => !is.has(g));
      if (groups.length && gs.unread) unread++; else if (groups.length) out.push({ job: j, groups: groups.map((g) => String(this._state.tasks[g].title || g).slice(0, 80)) });
    }
    return { jobs: out, unread };
  }

  /** row B-34bd (主开发 r16098 (1)): A JOB'S OWNER, asked about while it is stopped (mounts-plugins-wiring stoppedOwnerGroupIds): the job keeps the id its owner had,
   *  and its conversation may be called by another since (task-membership `later`). `keys` = the spellings of the id the job holds, `since` = when its owner's
   *  session began (the job keeps that too; not known: 0) → the name that conversation has now, or `keys` where its id never changed */
  ownerNames(keys, since = 0) { const now = keys.map((k) => laterName(this._state.later, k, since)), moved = now.filter((k, i) => k !== keys[i]); return moved.length ? [...new Set(moved)] : keys; }
  /** …and that name as a bare id, for the doors that look for the owner's LIVE session (groups-hold ownerNow): the old id opened again is not it */
  ownerIdNow(cid, owner = null) { const keys = [], end = `:${cid}`, map = this._state.later || {}; for (const k in map) if ((k === cid || k.endsWith(end)) && conversationOf(k) === cid) keys.push(k); return this._ownerId(cid, keys, ownerSince(owner)); }
  _ownerId(cid, keys, since) { return keys && keys.length ? conversationOf(this.ownerNames(keys, since)[0]) : cid; }
  /** …the same of a whole list ([{ id, at }] → [{ id: what it is called now, at: since when, by: the changes it went through, [[id, when the one before it ended: where no record says when, the EARLIEST it can have been]] }], in that order; `at` as asked, and no `by`, where it has its name still): what
   *  is kept in mind is gone through once, not once an ask. `kept: true` (row B-c902): something kept under `id` at that time is asked about, by a door that opens it: where the changes do not
   *  SHOW whose it is, the answer is { id, at, maybe: [the ids it may be], lost? } (task-membership laterDoubt), its `id` as asked. `upTo: true` with it (row B-f2ad): kept at `at` or at any time
   *  before, which nobody wrote down (laterDoubtBy). `behind: true` (row B-8893): no owner is asked for, but the time something filed under `id` at `at` is to be given: { id, at } (laterBehind). `until` (row B-8893): what it was called at that time, along the changes up to it, whatever the list has for later (a doubt, `kept`, is answered first, and by all of them) */
  ownersNow(list) {
    const map = this._state.later || {}, named = laterSpelled(map), orIt = (id) => { const l = named(id); return l.length ? l : [id]; };
    const doubt = (id, since, upTo) => { const all = orIt(id).map((k) => (upTo ? laterDoubtBy : laterDoubt)(map, k, since)).filter(Boolean); return all.length ? { id, at: since, maybe: [...new Set(all.flatMap((x) => x.maybe).map(conversationOf))], ...(all.some((x) => x.lost) ? { lost: true } : {}) } : null; };
    return list.map(({ id, at, kept, upTo, behind, until }) => { const since = Number(at) || 0; if (behind) return { id, at: Math.max(...orIt(id).map((k) => laterBehind(map, k, since))) }; const open = kept === true ? doubt(id, since, upTo === true) : null; if (open) return open; return laterCalled(map, named(id), id, since, until); });
  }
  /** row B-aaf5: …WHERE THIS LIST CANNOT BE ASKED (its file is held; a start whose repair may still have to run), for a job's record alone ([{ id, at }], nothing else is asked): from the list of the changed ids,
   *  which has every change first (src/server/id-changes-store.js) and which this store follows: the two say the same → in that order { id, at, by? }, or null at the place of one that list cannot say (a name
   *  older than its oldest entry); null: it says nothing of any */
  ownersListed(list) { return this._ids ? this._ids.called(list) : null; }
  /** what ids were called that changed, and until when → [{ was, now, at }], by the bare ids, the earliest first: whose an older use of the accounts is (src/team-people.js) */
  namesBefore() { return laterMoves(this._state.later); }
  ownerIdsNow(list) { return this.ownersNow(list).map((o) => o.id); }
  /** …an id change is kept there → was it news (a `webui:<id>` is no such name) */
  _laterMoved(from, to, at = Date.now()) {
    if (this._repairMoved && !from.startsWith('webui:')) this._repairMoved.push([from, to]);
    const map = this._state.later || {}; if (!laterMove(map, from, to, at)) return false;
    this._state.later = map;
    const lost = laterBound(map); if (lost) console.warn(`[tasks] ${lost} of the conversations' id changes of longest ago are not kept in mind any more (at most ${LATER_MAX})`);
    return true;
  }
  /** the marks as an act left them (`r`: task-membership leftWith / leftWithout / leftRekey), stored only when there is one. A mark that fell to
   *  the bound is said: that conversation is counted in again where it was started, or by its folder. An archived one's is not: it is no news */
  _setLeft(t, r) {
    if (!r || !r.moved) return;
    if (r.left.length) t.left = r.left; else delete t.left;
    for (const m of r.dropped || []) this._toldFell.add(K.out(t.id, TG.convOf(m.k)));   // (the bound's doing, not whoever's act this is: the book of decisions has it as fallen)
    const lost = (r.dropped || []).filter((m) => m.by !== 'archive').length;
    if (lost) console.warn(`[tasks] ${t.id}: ${lost} of the conversations taken out of it longest ago are not kept in mind any more (at most ${LEFT_MAX})`);
  }
  /** where a member that comes back stands: where it stood, by the rows of the team's record, which are in the order they came and stay while one is away; at the end where it was never there */
  _placeOf(t, rest, key) { const rows = Array.isArray(t.led && t.led.members) ? t.led.members : [], n = (k) => rows.findIndex((r) => r && r.key && sameConversation(r.key, k)), was = n(key), at = was < 0 ? -1 : rest.findIndex((k) => n(k) > was); return at < 0 ? rest.length : at; }
  /** WHO COMES ONTO THE LIST OF A TEAM NOW (`keys`), said in their rows BEFORE the marks of who left are lifted: one that was of it before and left is in it anew from now on, and was until then (team-record cameBack), also where it had no row: since when it was there nobody knows then → the record */
  _comeIn(t, led, keys) {
    const marks = leftMarks(t.left), at = Date.now();
    for (const k of keys) { const m = marks.find((x) => leftNamesOf(x).some((y) => sameConversation(y, k))), row = ((led && led.members) || []).find((r) => r && r.key && sameConversation(r.key, k)), till = m ? Number(m.at) || 0 : Number(row && row.outAt) || 0; led = m || till ? TR.cameBack(led, k, { till, at }) : TR.withMember(led, k, {}, at, { came: true }); }
    return led;
  }
  /** the members written whole (`next`), judged against who was taken out → what _setLeft takes, or a throw by name */
  _leftOfWrite(t, next, by) {
    const was = Array.isArray(t.sessions) ? t.sessions : [], now = new Set(next.map(conversationOf)), had = new Set(was.map((k) => conversationOf(k)));
    const back = leftWithout(t.left, next.filter((k) => !had.has(conversationOf(k))), { by });
    if (back.held.length) throw takenOut('person');
    const r = leftWith(back.left, was.filter((k) => !now.has(conversationOf(k))), { by, at: Date.now() });
    return { ...r, moved: r.moved || back.moved };
  }
  /** an import of a group: who was taken out of the group it replaces, and out of the one it brings, together — a backup older than a
   *  press never undoes it in silence; a member it LISTS is in, as a person's own add. A bearer's import takes nobody out as a person,
   *  and puts back nobody a person took out. → { sessions, left? } */
  _importMembers(raw, had, bearer) {
    const own = leftMarks(raw.left).map((m) => (bearer && m.by === 'person' ? { ...m, by: 'agent' } : m)), strong = (m) => (m.by === 'person' ? 0 : m.by === 'agent' ? 1 : 2);
    const all = leftWith([...leftMarks(had && had.left), ...own].sort((a, b) => strong(a) - strong(b)), []).left, asked = this._named(sanitizeStrArray(raw.sessions, 2000));
    const back = leftWithout(all, asked, { by: bearer ? 'agent' : 'person' }), out = new Set([...leftIndex(back.held).keys()].map(conversationOf));
    return { sessions: asked.filter((k) => !out.has(conversationOf(k))), ...(back.left.length ? { left: back.left } : {}) };
  }
  /** row B-34bd: the `webui:<id>` names in the lists and the marks — an act on a conversation before it had an id of its own. The one that
   *  hears the id (conversation-ops settleBirthGroups) moves them; read once a revision */
  earlyKeys() {
    const rev = this.rev();
    if (!this._early || this._early.rev !== rev) { const keys = new Set(); for (const t of Object.values((this._state && this._state.tasks) || {})) if (t && typeof t === 'object') for (const k of [...(Array.isArray(t.sessions) ? t.sessions : []), ...(Array.isArray(t.left) ? t.left : []).map((m) => m && m.k)]) if (typeof k === 'string' && k.startsWith('webui:')) keys.add(k); this._early = { rev, keys }; }
    return this._early.keys;
  }
  /** row B-34bd: a terminal's machine opened a new program at `at` (boot-restore letGoThread, kept in its record): what runs there now is out of
   *  every group a person, or an agent, had taken the thread before it out of BY THEN — a COPY, that thread stays the conversation it was,
   *  and what is done to it later is its own. A listed one is in, one marked itself stays as it is; asked again (the next start of the hub)
   *  it says the same. No time known (a record of an older release, which kept no marks): nothing. → the group ids that changed */
  leftFollows(fromKey, toKey, at, { byPress = false } = {}) {
    if (this._unread || !Number.isFinite(at)) return [];
    const ids = [];
    for (const t of Object.values(this._state.tasks)) {
      if (!Array.isArray(t.left) || (Array.isArray(t.sessions) && t.sessions.includes(toKey))) continue;
      if (byPress && !['person', 'agent'].includes(leftIndex(t.left).get(String(fromKey || '')))) continue;   // row B-16eb: that thread was older than the window: the mark that says so is its own
      const r = leftRekey(t.left, String(fromKey || ''), String(toKey || ''), { copyAt: at });
      if (r.moved) { this._setLeft(t, r); t.updatedAt = Date.now(); ids.push(t.id); }
    }
    if (ids.length) { this._save({ rule: 'left-out-along', under: ids.map((id) => K.out(id, TG.convOf(fromKey))) }); this._notify(ids); }
    return ids;
  }
  /** …and does group `id` still take the next thread of a terminal that was started in it (task-membership startStands)? A group deleted since: no */
  startStands(id, threadKey, at) { const t = this._state.tasks[id]; return !!t && startStands(t, String(threadKey || ''), at); }
  /** …where it does not, the one that runs there now (`key`) is out of that start. leftFollows marked it, unless the thread before was taken out under a
   *  release that kept no marks: then here (`update`: nobody pressed since; whoever adds it lifts it) */
  leaveStart(id, key) {
    const t = this._state.tasks[id], k = String(key || '');
    if (this._unread || !t || (Array.isArray(t.sessions) && t.sessions.some((x) => sameConversation(x, k))) || this.outOfStart(id, k)) return false;
    const r = leftWith(t.left, [k], { by: 'update', at: Date.now() }); if (!r.moved) return false;
    this._setLeft(t, r); t.updatedAt = Date.now(); this._save({ rule: 'not-begun-here' }); this._notify([id]); return true;
  }
  /** row B-16eb: is the conversation `name` on the list of group `id` (by any spelling) */
  lists(id, name) { const t = this._state.tasks[id]; return !!t && Array.isArray(t.sessions) && t.sessions.some((k) => sameConversation(k, String(name || ''))); }
  /** row B-0848: …the living groups whose own list names the conversation `name` (by any spelling), never one it is in by a folder → [{ id, title }]; [] while the store is held unread. Walked once a revision for each name
   *  asked for (every page's list asks it for each terminal that went on, at each broadcast) */
  listing(name) {
    if (this._unread) return [];
    const k = String(name || ''), rev = this.rev(); if (!this._listing || this._listing.rev !== rev || this._listing.of.size >= 512) this._listing = { rev, of: new Map() };
    let hit = this._listing.of.get(k);
    if (!hit) this._listing.of.set(k, hit = Object.values(this._state.tasks).filter((t) => t && !t.archived && Array.isArray(t.sessions) && t.sessions.some((x) => sameConversation(x, k))).map((t) => ({ id: t.id, title: String(t.title || t.id) })));
    return hit.map((g) => ({ ...g }));
  }
  /** …the groups whose list holds the window `name` (`webui:<id>`) itself: an entry made before it had an id */
  earlyGroups(name) { return this.earlyKeys().has(name) ? Object.values(this._state.tasks).filter((t) => t && Array.isArray(t.sessions) && t.sessions.includes(name)).map((t) => t.id) : []; }
  /** …and has somebody taken it out of group `id`, or is that group gone or set aside: then nothing is said of its start there */
  startSilent(id, name) { const t = this._state.tasks[id], by = t ? leftIndex(t.left).get(String(name || '')) : null; return !t || !!t.archived || (!!by && by !== 'update'); }
  /** row B-16eb: the entry somebody made for a window before it had an id (`webui:<id>`) leaves the lists: that window shows a conversation that was there before it, and by the entry it would come in.
   *  No mark: nobody took it out → the group ids it stood in (the window's record keeps them: conversation-ops settleTakenOut) */
  dropEarly(name, { tell = true, rule = 'window-ended' } = {}) {   // `rule`: why, as the book of decisions has it
    const k = String(name || ''), ids = [];
    if (this._unread || !k.startsWith('webui:')) return ids;
    for (const t of Object.values(this._state.tasks)) if (t && Array.isArray(t.sessions) && t.sessions.includes(k)) { t.sessions = t.sessions.filter((x) => x !== k); t.updatedAt = Date.now(); ids.push(t.id); }
    if (ids.length) { this._save({ rule }); if (tell) this._notify(ids); }   // (`tell` false: the caller tells, once what goes with it has moved)
    return ids;
  }
  /** is `name` (a conversation's, or its live session's) out of the start in group `id` — by any mark, the ones a page is not told of too */
  outOfStart(id, name) { const t = this._state.tasks[id]; return !!t && Array.isArray(t.left) && t.left.length > 0 && leftIndex(t.left).has(String(name)); }

  /** row B-9bf6, the group half (主开发 r11403 / r11407, lane lg-vault-file): A CONVERSATION'S PLACE IN ITS TASK GROUPS FOLLOWS AN ADOPTED
   *  ID CHANGE — every key of this file that names the conversation by its OLD session key names the new one: the groups' members
   *  (sessions[]), the backlog's claimedBy / addedBy / resolvedBy, the Activity log's author (progress[].session). MOVED, never added
   *  (G4): a list that already holds the new key keeps ONE entry. ONE write (_save: the store writer, urgent — the road bind takes). The
   *  listeners are told only when the caller calls the answer's tell() (G2: the id-change hook lands the grants' move in between, so no
   *  door judges the conversation through groups that still name its old key). The log lines already moved to a month's archive keep
   *  the key they were written under. A HELD store refuses by name before anything moves.
   *  row B-34bd: WHO WAS TAKEN OUT MOVES WITH THE MEMBERS (the mark names the new key and keeps the old among its names: a job made before the
   *  change asks by that one). Where the new key is marked itself, that stands: an id change puts nobody back.
   *  `members` false (row B-16eb): the lists' entries stay, all else moves.
   *  `waiting` (row B-3a0a) = the forks of this conversation that wait for their first message, [{ name: `webui:<id>`, owes: [group id] }]: such a one stands in a
   *  list by the name it shows, its source's. Where its start owes it that group it stays in it, by its own name, until it has an id: whoever leaves the group out goes on leaving it out
   *  `save` false (row B-f2a0): the caller writes, once for all it moves
   *  → { memberships, backlog, log, left, ids: [group id], some: something is another now, tell() } (counts) */
  rekeyConversation(fromKey, toKey, { at = Date.now(), members = true, waiting = [], save = true } = {}) {
    this._refuseUnread('moving a conversation to its new id');
    const out = { memberships: 0, backlog: 0, log: 0, left: 0, ids: [], tell: () => { } };
    const f = String(fromKey || ''), to = String(toKey || '');
    if (!f || !to || f === to) return out;
    if (members) this._toldMoved.push([TG.convOf(f), TG.convOf(to)]);   // (one line of the book, `renamed`, said by whoever heard of the change: what stands under the old name is no difference here)
    const swap = (list) => (list.includes(to) ? list.filter((k) => k !== f) : list.map((k) => (k === f ? to : k))), kept = this._laterMoved(f, to, at);
    for (const t of Object.values(this._state.tasks)) {
      let touched = false;
      if (TR.isTeam(t) && (members || !(Array.isArray(t.sessions) && t.sessions.includes(f)))) { const led = TR.renamed(t.led, f, to); if (led !== t.led) { t.led = led; touched = true; } }   // row B-5418: its record follows as the list does (where the entry stays, below, so do its rows)
      if (!members && Array.isArray(t.sessions) && t.sessions.includes(f)) { }   // row B-16eb: whose conversation the window shows is still being asked, or it is an older one: this entry stays under the window's own name
      else if (Array.isArray(t.sessions) && t.sessions.includes(f)) {
        // what a person said of the id it has now stands, and an agent's press too, unless this entry is itself an add (`webui:<id>`: made while the session
        // had no id); a mark nobody pressed (an archive's, the update's) goes, as at any add
        const by = leftIndex(t.left).get(to), stays = by === 'person' || (by === 'agent' && !f.startsWith('webui:')); t.sessions = stays ? t.sessions.filter((k) => k !== f) : swap(t.sessions); out.memberships++; touched = true;
        if (stays) console.log(`[tasks] ${t.id}: a member's new id is one that was taken out of this group before; it stays out`);
        else if (by) this._setLeft(t, leftWithout(t.left, [to], { by: 'agent' }));
        for (const w of waiting) if (w.owes.includes(t.id) && !t.sessions.includes(w.name) && !leftIndex(t.left).has(w.name)) t.sessions.push(w.name);
      }
      // taken out before it had an id, and the thread it opened is a member of its own: the list says so, and nobody has the old name any more
      else if (f.startsWith('webui:') && Array.isArray(t.left) && Array.isArray(t.sessions) && t.sessions.includes(to)) { const r = leftWithout(t.left, [f]); if (r.moved) { this._setLeft(t, r); out.left++; touched = true; } }
      else if (Array.isArray(t.left) && !(Array.isArray(t.sessions) && t.sessions.includes(to))) { const r = leftRekey(t.left, f, to); if (r.moved) { this._setLeft(t, r); out.left++; touched = true; } }
      for (const b of Array.isArray(t.backlog) ? t.backlog : []) {
        let row = false;
        if (Array.isArray(b.claimedBy) && b.claimedBy.includes(f)) { b.claimedBy = swap(b.claimedBy); row = true; }
        if (b.addedBy === f) { b.addedBy = to; row = true; }
        if (b.resolvedBy === f) { b.resolvedBy = to; row = true; }
        if (row) { out.backlog++; touched = true; }
      }
      for (const p of Array.isArray(t.progress) ? t.progress : []) if (p && p.session === f) { p.session = to; out.log++; touched = true; }
      if (touched) { t.updatedAt = Date.now(); out.ids.push(t.id); }
    }
    out.some = out.ids.length > 0 || kept; if (save) { if (out.some) this._save({ rule: !f.startsWith('webui:') ? 'id-change' : to.startsWith('webui:') ? 'window-went-on' : 'id-known' }); else this._toldMoved = []; }
    if (out.some) { const ids = out.ids.slice(); out.tell = () => this._notify(ids); }   // row B-8e40: a conversation in no group is told of too (no id named): the list of the changed ids says another thing now
    return out;
  }

  /** row B-f2a0 (主开发 r17366): THE LISTS FOLLOW EVERY CHANGE OF A CONVERSATION'S ID that they have not followed yet (src/server/id-changes-store.js); the number of the last one stands beside the
   *  groups in the same file (`followed`), in the write that holds the move. A step answers rekeyConversation's own answer (its program is not known: null) */
  followIds() { this._refuseUnread('moving a conversation to its new id'); if (this._followIds().save) this._save({ rule: 'id-change' }); else this._toldMoved = []; }
  _followIds() { return this._ids.follow(this._state, (c) => { const keys = keysOf(c); return keys && this.rekeyConversation(...keys, { at: c.at, waiting: c.forks, save: false }); }); }

  /** An ARCHIVED conversation leaves every group (lane task-group-fanout; measured: 752 member keys in the lanes group,
   *  never pruned). The user-state write hook hands the archive list in; only the keys NEW since the last list are
   *  unbound (a conversation bound again after its archive stays). One still RUNNING keeps its groups until it ends —
   *  its next turn still needs the group's context (the owner's constraint) — and leaves at the first write after.
   *  The list is handed in once it is on the disk, in nobody's request: who put it there, or took it out, was noted as it was pressed (archivePressed)
   *  → the group ids that changed */
  noteArchived(list) {
    if (this._unread) return []; // THE STORE HELD UNREAD: nothing consumed — the archive list is judged after the hold lifts
    const now = new Set((Array.isArray(list) ? list : []).map(String));
    const here = WHO.now(), its = (a, k) => a.key === k || sameConversation(a.key, k), whose = (k, on) => (this._archPressed.filter((a) => a.on === on && its(a, k)).pop() || { at: here }).at, as = (at, fn) => WHO.as(at.by, () => TRAIL.saying({ under: at.under || [] }, fn), at.via);
    if (Array.isArray(list)) this._liftUnarchived(now, whose, as);
    const was = this._archSeen;
    this._archList = now;              // B-0248 step 3: the list itself (a landing that answers later puts its keys back into the baseline only while it holds them)
    this._archSeen = new Set(now);
    const fresh = new Set([...now].filter((k) => was && !was.has(k))), by = new Map(); for (const k of fresh) this._archLive.set(k, whose(k, true));
    this._archPressed = this._archPressed.filter((a) => a.on !== now.has(a.key));   // (what this list has is over; a press that it does not have yet lands with a later one)
    if (!was) return [];
    const due = [];
    for (const [k, put] of [...this._archLive]) {
      if (!now.has(k)) { this._archLive.delete(k); continue; }   // unarchived meanwhile
      let live = false; try { live = !!this._isLiveKey(k); } catch { live = false; }
      if (!live) { this._archLive.delete(k); due.push(k); if (!by.has(put)) by.set(put, []); by.get(put).push(k); } else if (fresh.has(k)) as(put, () => this._leadsNoMore(k));
    }
    if (!due.length && !this._archOwed.size) return [];
    const changed = [...new Set([...by].flatMap(([at, keys]) => as(at, () => this.unbindKeys(keys, { by: 'archive' }).changed)))];   // (each by whoever put it in the archive: for one that ran on, that was another write of this list)
    // B-0248 step 3 (r1436): THE UNBIND OFF THE LOOP. It is handed to the store writer (unbindKeys' save: an act, the writer's next
    // writes) — never a synchronous flush of the whole store on the main thread (it was one: lane lg-store-writes U5's law D). THE
    // BASELINE LAW STANDS (the census cure, 主开发 2026-11-19 08:56Z — the hunt's finding 3): from the hand-off until the store says it
    // holds the unbind (persisted() true), its keys stay OUT of the baseline — a pass meanwhile sees them as new and hands the landing
    // again; a landing that fails keeps them out; a landed one puts them back into the CURRENT baseline (a conversation bound again
    // after it stays). THE CRASH WINDOW is the writer's: the user-state file (this pass's list) is written before this hook, so a kill
    // before the writer's next write leaves the archived conversation a member for good (the next start's baseline already holds its
    // key) — a window the release had only on a failed landing; now it is every unbind's, milliseconds unless the storage stalls.
    if (changed.length) { const gen = ++this._archGen; for (const k of due) this._archOwed.set(k, gen); }   // each key owed BY ITS UNBIND (a later one is a later generation)
    if (this._archOwed.size) this._landArchived();
    for (const k of this._archOwed.keys()) this._archSeen.delete(k);
    return changed;
  }
  /** WHO CHANGES THE ARCHIVE, as the change is made (src/routes/persistence.js writeUserState; the book of decisions): kept beside the keys it put in or took out till a list that has them lands (noteArchived) */
  archivePressed(was, is) {
    const from = was || [], to = is || []; if (from.length === to.length && from.every((k, i) => k === to[i])) return;   // (every write of the user's state comes by here, and hardly one moves this list: no set is built and nobody is asked for a list that stands as it did)
    const a = new Set(from.map(String)), b = new Set(to.map(String)), at = { ...WHO.now(), under: TRAIL.leans() };
    for (const key of b) if (!a.has(key)) this._archPressed.push({ key, on: true, at }); for (const key of a) if (!b.has(key)) this._archPressed.push({ key, on: false, at }); this._archPressed = this._archPressed.slice(-5000);
  }
  /** row B-5418: A LEAD THAT IS ARCHIVED WHILE IT RUNS leads no more from that moment on, for that is what the person was told before the press; it stays a member until it ends, as in every group. Once a press: whoever is put back in the lead after it keeps the place */
  _leadsNoMore(key) { for (const t of Object.values(this._state.tasks)) if (TR.isTeam(t)) { if (t.led.lead && sameConversation(t.led.lead, key)) this.setTeamLead(t.id, null); this.writeLed(t.id, 'who may do what in a team', (led) => TR.managesNoMore(led, key)); } }
  /** …and is it on the archive list, as that was handed in last, or read at the start? One that runs still is of its groups until it ends, and is given nothing new there (src/server/team-manage.js) */
  archivedNow(key) { const l = this._archList || this._archSeen, k = String(key || ''); return !!k && !!l && [...l].some((x) => sameConversation(x, k)); }
  /** row B-34bd: whoever the archive list names no more is set aside no more: the archive's mark goes (never a person's, never an agent's), so it is
   *  of the group it was started in as before its archive, and a job it left is judged by that. The list it left is not written back */
  _liftUnarchived(now, whose, as) {
    const by = new Map();   // whoever took it out of the archive → Map group → its marks
    for (const t of Object.values(this._state.tasks)) {
      if (!t || !Array.isArray(t.left) || !t.left.some((m) => m && m.by === 'archive')) continue;
      const stay = new Set(leftUnarchived(t.left, (k) => now.has(k)).left.map((m) => m.k)); for (const m of leftMarks(t.left)) if (!stay.has(m.k)) { const at = whose(m.k, false); if (!by.has(at)) by.set(at, new Map()); by.get(at).set(t, [...(by.get(at).get(t) || []), m.k]); }
    }
    for (const [at, its] of by) as(at, () => { for (const [t, keys] of its) { if (TR.isTeam(t)) for (const m of leftMarks(t.left)) if (m.by === 'archive' && keys.includes(m.k)) t.led = TR.withOut(t.led, m.k, m.at); this._setLeft(t, leftWithout(t.left, keys, { by: 'unarchive' })); t.updatedAt = Date.now(); } this._save({ how: 'archived' }); this._notify([...its.keys()].map((t) => t.id)); });
  }
  /** a conversation bound AGAIN (bind, a whole members write): an unbind still owed for it is not retried — it re-enters the baseline
   *  (the census cure, finding 3: the person's later act wins; B-0248 step 3: every membership-adding road, not only bind) */
  _archRebound(keys) { for (const k of keys || []) if (this._archOwed && this._archOwed.delete(k) && this._archSeen) this._archSeen.add(k); }
  /** B-0248 step 3: the owed archive unbind's landing, asked of the store writer (persisted(): bounded, the loop never waits) — ONE
   *  at a time, a pass meanwhile asks again after it. Landed ⇒ its keys leave the owed set and enter the current baseline while the
   *  archive list still holds them (bind() takes a key out of the owed set itself: the person's later act wins) */
  _landArchived() {
    if (this._archLanding) { this._archAgain = true; return; }
    const keys = [...this._archOwed];   // [key, generation]: a landing settles the unbinds made before it, never a later one of the same key
    this._archLanding = true; this._archAgain = false;
    const settle = (saved) => {
      this._archLanding = false;
      if (saved === true) for (const [k, gen] of keys) if (this._archOwed.get(k) === gen) { this._archOwed.delete(k); if (this._archList && this._archList.has(k) && this._archSeen) this._archSeen.add(k); }
      if (this._archAgain && this._archOwed.size) this._landArchived();
    };
    this.persisted().then(settle, () => settle(false));
  }

  // User-visible progress note (P1: from the detail UI; P3: vibespace-task CLI).
  // note = the ONE-LINE summary everyone sees inline (board, injected context);
  // detail = optional full context, retrieved on demand (TASK.md, show --full,
  // the board's expandable rows). Keeping them separate is what lets the
  // injected Activity log stay dense without losing information.
  // `id` in the body = the mark a page gives a note it sends (r18915): sent again after a lost answer it is the note that is in already.
  addProgress(id, { note, detail, session, id: mark } = {}) {
    this._refuseUnread('an activity-log line'); // THE STORE HELD UNREAD: refused BY NAME before anything moves
    const t = this.get(id);
    const dataDir = path.dirname(this._file);   // the belt finds the vault from here
    within('note', note); if (typeof detail === 'string') within('detail', detail);   // r19123: the words as they were written; the belt's own marks may make a line longer, and it stands so
    const clean = belt.maskForSink(String(note || '').trim(), { dataDir, message: true });   // agent-output-sinks: mask BEFORE it lands
    if (!clean) throw new Error('note required');
    const cleanDetail = typeof detail === 'string' && detail.trim() ? belt.maskForSink(detail.trim(), { dataDir, message: true }) : null;
    const asked = typeof mark === 'string' && PROGRESS_ID_RE.test(mark) ? mark : null, had = asked && t.progress.find((p) => p && p.id === asked);
    if (had && (had.clearedAt || had.note === clean)) return { ...t };
    const taken = new Set((t.progress || []).map((p) => p && p.id).filter(Boolean));
    t.progress.push({ id: asked && !had ? asked : mintProgressId(taken), at: Date.now(), note: clean, ...(cleanDetail ? { detail: cleanDetail } : {}), session: typeof session === 'string' ? session.slice(0, 200) : null });
    t.progress = this._keepLive(id, t.progress);
    t.updatedAt = Date.now();
    t.contentUpdatedAt = t.updatedAt; // progress is injected content
    this._save();
    this._notify(id);
    return { ...t };
  }

  // ── THE ARCHIVE APPEND OFF THE LOOP (B-0248 step 3 (c), r1443) — every note of a group at its LIVE_PROGRESS bound appended its oldest
  // entry to its month file on the main thread (an open + write + close on the data folder's share). Now the overflow is handed to
  // the store writer by its ids: it STAYS LIVE (in memory and in task-groups.json) until its append landed, then it leaves the live
  // list in one more save; a failed append keeps it live and the writer retries (the release's law). The bytes are made AT the write
  // from the live entry — a clear of an entry still owed is written cleared; one cleared while its append flew is cleared in the
  // file once it landed. A month file a clear or an import rewrites, and a group's removal, settle what is owed to it first. ──
  /** `list` over the live LIVE_PROGRESS: its overflow is owed to the archive (its month files) — the list is returned WHOLE (each
   *  entry leaves it once its append landed: _archiveLanded); an id the archive cannot hold keeps its overflow live, as before */
  _keepLive(id, list) {
    if (list.length <= LIVE_PROGRESS || !archivableId(id)) return list;
    for (const p of list.slice(0, list.length - LIVE_PROGRESS)) {
      if (!p || typeof p !== 'object' || typeof p.id !== 'string') continue;   // an entry with no id stays live (every entry has one since 2026-09-28)
      const file = path.join(this._archiveRoot, id, monthOf(p.at) + '.ndjson');
      const q = this._archQ.get(file) || { gid: id, month: monthOf(p.at), ids: new Set(), flying: null };
      if (q.flying && q.flying.some((x) => x.id === p.id)) continue;
      q.ids.add(p.id); this._archQ.set(file, q);
    }
    for (const [file, q] of this._archQ) if (q.gid === id && q.ids.size) this._archiveAsk(file);
    return list;
  }
  /** a month file's append handed to the store writer (THE archive writer; its timed-sync row's literal name) */
  _archiveAsk(file) {
    try { this._writer().dirty(file, { name: 'task-groups-archive.write', makeDir: true, produce: () => this._archiveProduce(file), onWritten: (ok, e) => { try { this._archiveLanded(file, ok, e); } finally { this._archiveWaitsCheck(); } } }); }   // S-groups: a removal or a clear waiting for this flight judges it now
    catch (e) { console.warn(`[tasks] an Activity-log archive append could not be handed to the store writer: ${e && e.message}`); }
  }
  /** the bytes of one append, made NOW from the live entries still owed (a cleared one written cleared) → {append} | null (nothing owed) */
  _archiveProduce(file) {
    if (this._unread) throw Object.assign(new Error('task-groups.json is held (its read failed) — nothing is appended until it reads'), { code: 'EHELD' });
    const q = this._archQ.get(file);
    if (!q || !q.ids.size) { if (q && !q.flying) this._archQ.delete(file); return null; }   // nothing owed: no empty entry left behind (r1821 (4))
    if (this._removing.has(q.gid)) return null;   // B-574d S-groups: its group's removal waits for what flies — nothing new begins (the drop takes it)
    const t = this._state.tasks[q.gid];
    const live = new Map(((t && t.progress) || []).filter((p) => p && p.id).map((p) => [p.id, p]));
    const sent = [], lines = [];
    for (const id of q.ids) { const p = live.get(id); if (p) { sent.push({ id, clearedAt: p.clearedAt || null }); lines.push(JSON.stringify(p) + '\n'); } }
    q.ids.clear();
    if (!lines.length) { if (!q.flying) this._archQ.delete(file); return null; }
    q.flying = sent; q.flyingSince = Date.now(); q.heldAt = null;   // on its way from now (the settle's «already older than the bound»)
    return { append: lines.join('') };
  }
  /** an append's outcome: landed ⇒ its entries leave the live list (one save); failed ⇒ owed again, said once until one lands */
  _archiveLanded(file, ok, e) {
    const q = this._archQ.get(file);
    if (!q) return;
    const fly = q.flying || [];
    q.flying = null; q.flyingSince = null; q.heldAt = null;
    if (!ok) {
      for (const x of fly) q.ids.add(x.id);
      // r12547 F1 (主开发 r12585): a write the WRITER DROPPED (EDROPPED) is owed again here and asked again; it is no failure of the
      // storage: no failWhy (an import's refusal stays «still writing», never «keeps failing»), no journal line of ours (the writer's
      // says it). This store writes APPENDS only and an append lost with its thread is fail(ETHREAD) — so its drop is always one a
      // synchronous flush never POSTED: nothing of it is in the month file. 主开发 r12605 (S-groups joined): the waits check (the finally)
      // then finds nothing flying and a removal or a clear that waited runs at once, as after a failed append (r2104 (b)) — a removal
      // forgets this store (the append asked again is never made) and takes the folder; a clear clears the live entries and the append
      // asked again writes them CLEARED (each entry once in the file, its words nowhere)
      if (e && e.code === 'EDROPPED') { if (q.ids.size) this._archiveAsk(file); return; }
      q.failWhy = String((e && (e.code || e.name)) || 'an error');   // r2292: an import's settle names a write that keeps failing
      if (!this._archiveFailSaid) { this._archiveFailSaid = true; console.warn(`[tasks] an Activity-log archive append was not written (${(e && (e.code || e.name)) || 'an error'}) — its entries stay in the live list, the store writer retries`); }
      if (q.ids.size) this._archiveAsk(file);
      return;
    }
    q.failWhy = null;
    if (this._archiveFailSaid && fly.length) { this._archiveFailSaid = false; console.warn('[tasks] the Activity-log archive is written again'); }
    const t = this._state.tasks[q.gid];
    if (t && fly.length && Array.isArray(t.progress)) {
      const byId = new Map(t.progress.filter((p) => p && p.id).map((p) => [p.id, p]));
      // cleared while its append flew: the file holds the words it had — cleared there now (the clear's own one-file rewrite)
      for (const x of fly) { const p = byId.get(x.id); if (p && p.clearedAt && p.clearedAt !== x.clearedAt) this._archiveClear(q.gid, q.month, new Set([x.id]), { by: p.clearedBy || 'owner', at: p.clearedAt }); }
      const landed = new Set(fly.map((x) => x.id));
      t.progress = t.progress.filter((p) => !(p && landed.has(p.id)));   // MOVED: on disk in its month file
      this._save();
    }
    if (!q.ids.size && !q.flying) this._archQ.delete(file);
  }
  /** B-574d family (4), S-groups (主开发 r12116 / r12362): WHAT FLIES TO `due` (month files) LANDS FIRST — AWAITED, never the loop's —
   *  then `step()` runs, once. r2104 (a) kept: an append already older than the bound, or held at its file's last wait, is refused AT
   *  ONCE (no hold). Nothing flying: the step now. Else the wait ends at THE STORE'S OWN WORD of the flight's end (_archiveAsk's
   *  onWritten → _archiveWaitsCheck: inside the writer's own settle — the landing, its failure, the exit's flush; never a microtask
   *  later; the writer answers its durable() waiters BEFORE onWritten, so the flight is judged here, after the store has heard it) or
   *  at THE BOUND (the writer's synchronous bound, a third of its grace — the synchronous flush's it replaces): what still flies then
   *  is refused by name in that flush's words (ARCHIVE_BUSY; held from then: the next press is refused at once). A FAILED append is no
   *  flight (r2104 (b): the act goes on). `answer(err, value)` once. → { pending: true } | { pending: false, err, value } (answered
   *  before the return: nothing flying, or a refusal at once) */
  _whenArchiveSettled(due, step, answer) {
    const W = this._writer(), bound = Math.round((Number.isFinite(W.graceMs) && W.graceMs > 0 ? W.graceMs : 90000) / 3);   // the writer's own synchronous bound (store-pace syncBoundMs)
    const flyingIn = () => due.filter((f) => { const q = this._archQ.get(f); return !!(q && q.flying); });
    let sync = true, out = null, said = false, timer = null;
    const wait = { check: () => { if (!flyingIn().length) run(); } };   // the store heard a flight end: landed, or failed (no flight)
    const tell = (res) => { if (said) return; said = true; if (timer) clearTimeout(timer); this._archWaits.delete(wait); if (sync) out = res; if (answer) { try { answer(res.err || null, res.value); } catch { } } };
    const run = () => { let res; try { res = { value: step() }; } catch (e) { res = { err: e }; } tell(res); };
    // r2104 (a): NO HOLD A PRESS — an append already older than the bound, or held at its file's last wait, is refused AT ONCE
    for (const f of flyingIn()) { const q = this._archQ.get(f), age = Date.now() - (q.flyingSince || Date.now()); if (q.heldAt || age >= bound) { tell({ err: ARCHIVE_BUSY(`its write has been held by the storage for ${Math.max(1, Math.round(age / 1000))} s`) }); return { pending: false, ...out }; } }
    if (!flyingIn().length) { run(); return { pending: false, ...out }; }
    this._archWaits.add(wait);
    timer = setTimeout(() => {   // THE BOUND: what still flies is refused by name (the flush's words), held from now (r2104 (a))
      const still = flyingIn();
      if (!still.length) { run(); return; }
      const q = this._archQ.get(still[0]);
      for (const f of still) this._archQ.get(f).heldAt = Date.now();
      tell({ err: ARCHIVE_BUSY(`its write was still held by the storage after ${((Date.now() - (q.flyingSince || Date.now())) / 1000).toFixed(1)} s`) });
    }, bound);
    sync = false;
    return { pending: true };
  }
  /** an archive append's end, heard by the store (landed or failed): every wait of _whenArchiveSettled judges its files again */
  _archiveWaitsCheck() { for (const w of [...this._archWaits]) { try { w.check(); } catch { } } }
  /** B-574d, S-groups' IMPORT DOORS (主开发 r13001 / r13005): THE IMPORT's SETTLE, AWAITED — never the loop's. An import replaces a group's
   *  live list, so what its archive OWES (overflowed entries not written yet: inside the writer's pause, after a failed append) or has ON
   *  ITS WAY lands FIRST (r2292: else those entries reach NEITHER place). Every month that owes or flies is asked of the writer NOW
   *  (durable: its next write, rank 0); the wait ends at the store's own word (_archiveLanded → _archiveWaitsCheck) or a month's durable
   *  answer — both inside the writer's settle, the exit's flush included — or at THE BOUND (the writer's synchronous bound, a third of its
   *  grace, counted from this call). `answer(err)` ONCE, on that road: null — nothing owed or on its way any more (the import goes on, in
   *  that same turn); EVSARCHIVEFAILING — an owed write FAILED inside this wait (the storage keeps failing); EVSARCHIVEBUSY — an append held
   *  at its file's last wait or older than the bound (at once), still owed or on its way at the bound, a month's landing refused otherwise
   *  (the hub stopping). The words are the synchronous settle's they replace. → { pending } (false: answered before the return) */
  importArchiveSettled(then) {
    const answer = WHO.handed(then);
    const W = this._writer(), bound = Math.round((Number.isFinite(W.graceMs) && W.graceMs > 0 ? W.graceMs : 90000) / 3);   // the writer's own synchronous bound (store-pace syncBoundMs)
    const owing = () => [...this._archQ.keys()].filter((f) => { const q = this._archQ.get(f); return !!(q && (q.flying || q.ids.size)); });
    let said = false, timer = null;
    const wait = { check: () => judge() };
    const tell = (err) => { if (said) return; said = true; if (timer) clearTimeout(timer); this._archWaits.delete(wait); try { answer(err || null); } catch (e) { console.warn(`[tasks] an import's answer on its archive's settle threw: ${(e && e.code) || 'an error without a code'}`); } };
    const judge = () => {
      if (said) return;
      const due = owing();
      if (!due.length) { tell(null); return; }
      const failed = due.find((f) => { const q = this._archQ.get(f); return !q.flying && q.failWhy; });   // r2292: a failure judged by THIS wait
      if (failed) tell(ARCHIVE_FAILING(this._archQ.get(failed).failWhy));
    };
    // a month's landing refused (its durable answered false): by the writer's own record — a failed write is FAILING, any other (its
    // bound, the exit's last pass, a held writer) is BUSY in the flush's words
    const refused = (f) => {
      if (said) return;
      const q = this._archQ.get(f);
      if (!q || (!q.flying && !q.ids.size)) { judge(); return; }   // landed meanwhile after all
      let n = null; try { n = typeof W.whyNotDurable === 'function' ? W.whyNotDurable(f) : null; } catch { n = null; }
      if (q.failWhy || (n && n.why === 'failed')) { tell(ARCHIVE_FAILING(q.failWhy || String((n && n.code) || 'an error'))); return; }
      tell(ARCHIVE_BUSY(q.flying ? 'its write has not landed' : 'its write was not made'));
    };
    const due0 = owing();
    if (!due0.length) { tell(null); return { pending: false }; }
    // r2104 (a): NO HOLD A PRESS — an append already older than the bound, or held at its file's last wait, is refused AT ONCE
    for (const f of due0) { const q = this._archQ.get(f); if (!q.flying) continue; const age = Date.now() - (q.flyingSince || Date.now()); if (age >= bound || q.heldAt) { tell(ARCHIVE_BUSY(`its write has been held by the storage for ${Math.max(1, Math.round(age / 1000))} s`)); return { pending: false }; } }
    for (const f of due0) this._archQ.get(f).failWhy = null;   // r2292: a failure is judged by THIS wait
    this._archWaits.add(wait);
    timer = setTimeout(() => {   // THE BOUND: what still owes or flies is refused by name (the flush's words), a flight held from now (r2104 (a))
      if (said) return;
      const still = owing();
      if (!still.length) { tell(null); return; }
      // r13240 (6): AT THE BOUND the writer's own record says what each month still owed IS — a write that FAILED in this wait is FAILING
      // (the store's fail word is cleared at the wait's start, and the writer's backoff outlasts the bound), never «still being written»
      for (const f of still) { const q = this._archQ.get(f); let n = null; try { n = typeof W.whyNotDurable === 'function' ? W.whyNotDurable(f) : null; } catch { n = null; } if (q.failWhy || (n && n.why === 'failed')) { tell(ARCHIVE_FAILING(q.failWhy || String((n && n.code) || 'an error'))); return; } }
      const fly = still.filter((f) => this._archQ.get(f).flying);
      for (const f of fly) this._archQ.get(f).heldAt = Date.now();
      tell(ARCHIVE_BUSY(fly.length ? `its write was still held by the storage after ${(bound / 1000).toFixed(1)} s` : 'its write was not made'));
    }, bound);
    for (const f of due0) {
      if (said) break;
      try { const p = W.durable(f, { timeoutMs: bound, answer: (ok) => { if (ok) judge(); else refused(f); } }); if (p && typeof p.then === 'function') p.then((ok) => { if (ok) judge(); else refused(f); }, () => refused(f)); }
      catch { refused(f); }
    }
    return { pending: !said };
  }
  /** the import doors' check AT THEIR USE (主开发 r13005 (2), record 4271's law: a fact read before an await is retold at its use): the
   *  caller awaited the settle (importArchiveSettled) before this turn's sections; nothing owed or on its way may remain — else the refusal
   *  by name, nothing imported. No flush here: the loop never waits */
  _archiveImportCheck() {
    const qs = [...this._archQ.values()];
    if (qs.some((q) => q.flying)) return ARCHIVE_BUSY('its write has not landed');
    const owed = qs.find((q) => q.ids.size);
    if (!owed) return null;
    return owed.failWhy ? ARCHIVE_FAILING(owed.failWhy) : ARCHIVE_BUSY('its write was not made');
  }
  /** B-574d, S-groups' import doors (主开发 r13001): the imported groups' LANDING, AWAITED (the writer's durable, its synchronous bound —
   *  the synchronous flush's it replaces): `answer(ok, why)` ONCE, on the writer's synchronous road (inside the exit's flush at a stop) */
  importLanded(then) {
    const answer = WHO.handed(then);
    const W = this._writer(), bound = Math.round((Number.isFinite(W.graceMs) && W.graceMs > 0 ? W.graceMs : 90000) / 3);
    let heard = false;
    const said = (ok) => {
      if (heard) return; heard = true;
      let why = null;
      if (!ok) {
        let stopping = false; try { stopping = typeof W.exitStartedAt === 'function' && W.exitStartedAt() != null; } catch { stopping = false; }
        let n = null; try { n = typeof W.whyNotDurable === 'function' ? W.whyNotDurable(this._file) : null; } catch { n = null; }
        why = stopping ? 'the hub is stopping — its exit flush writes it next' : String((n && (n.code || n.why)) || 'not landed');
        console.warn(`[tasks] a config import: task-groups.json not on disk yet (${why})`);
        if (!stopping && n && n.forPerson) why = String(n.forPerson);   // r14791 (A): the person's answer keeps the writer's message (bounded); the journal line above its code
      }
      try { answer(!!ok, why); } catch (e) { console.warn(`[tasks] an import's answer on its landing threw: ${(e && e.code) || 'an error without a code'}`); }
    };
    try { const p = W.durable(this._file, { timeoutMs: bound, answer: said }); if (p && typeof p.then === 'function') p.then(said, () => said(false)); }
    catch { said(false); }
  }
  /** B-574d, S-groups' import doors (主开发 r13005 (1)): ONE IMPORT AT A TIME — a configuration import and a task-file import each act in a
   *  TURN: a second waits behind the first, its bounds counted from its own turn. `run(done, turn)` starts at its turn and calls done() ONCE
   *  when its answer is given; `turn.applied` is set by the route at its first section, `turn.stopped` by the exit's start (below) — a
   *  continuation of a stopped turn applies nothing and answers nothing. `stopped(err)` answers an import that never acts: EVSIMPORTSTOPPED
   *  (503) at a stop, EVSIMPORTBUSY (409, r13320 (4)) when it WAITED past the writer's synchronous bound (a third of its grace — 30 s at the
   *  default 90 s) for its turn. `atExit()` (r13320 (3)): the holder that had applied sections when the exit began answers ONCE what it
   *  applied (IMPORT_PART). THE EXIT'S START (r13320 (1), the writer's onExitBegin, registered at the first turn): every waiting import is
   *  answered EVSIMPORTSTOPPED at once, and the holder — nothing applied: EVSIMPORTSTOPPED; sections applied: atExit — its turn ended there:
   *  a month that lands in the exit's pass, its own timer, a waiter the exit never resolves can no longer apply it or leave it unanswered.
   *  ONE THAT WAITED RUNS AS WHOEVER ASKED FOR IT (WHO.handed): the end of the one before it starts it, inside somebody else's request; so does what follows a landing of the store writer's (importArchiveSettled, importLanded).
   *  THE TWO MOMENTS (r13333 (6)): a NEW import, and one WAITING when the turn passes, is refused from the stop's SIGNAL (the writer's
   *  exitStartedAt); the HOLDER is answered at beginExit (the hook) — between the two it may still finish by itself.
   *  → { waiting } — how many imports were ahead of this one (0: it acts now) */
  importTurn(run, stopped, { atExit = null } = {}) {
    const q = this._imports || (this._imports = { busy: null, waiting: [] });
    const W = (() => { try { return this._writer(); } catch { return null; } })();
    const exiting = () => { try { return !!(W && typeof W.exitStartedAt === 'function' && W.exitStartedAt() != null); } catch { return false; } };
    if (W && typeof W.onExitBegin === 'function' && !(q.hookedOn || (q.hookedOn = new WeakSet())).has(W)) { q.hookedOn.add(W); W.onExitBegin(() => this._importsAtExit()); }   // r13333 (7): kept by writer
    const start = (job) => {
      if (job.timer) { clearTimeout(job.timer); job.timer = null; }
      q.busy = job; job.turn = { applied: false, stopped: false, ended: false };
      const done = () => { if (job.turn.ended) return; job.turn.ended = true; if (q.busy === job) q.busy = null; next(); };
      job.end = done;
      try { job.run(done, job.turn); } catch (e) { console.warn(`[tasks] an import's turn threw: ${(e && e.code) || 'an error without a code'}`); done(); }
    };
    const next = () => {
      if (q.busy || !q.waiting.length) return;
      if (exiting()) { for (const job of q.waiting.splice(0)) { if (job.timer) { clearTimeout(job.timer); job.timer = null; } try { job.stopped(IMPORT_STOPPED()); } catch { } } return; }
      start(q.waiting.shift());
    };
    const job = { run: WHO.handed(run), stopped, atExit, timer: null };
    if (exiting()) { try { stopped(IMPORT_STOPPED()); } catch { } return { waiting: 0 }; }   // asked after the exit began: nothing applied
    const ahead = q.waiting.length + (q.busy ? 1 : 0);
    if (q.busy) {
      q.waiting.push(job);
      const bound = Math.round((W && Number.isFinite(W.graceMs) && W.graceMs > 0 ? W.graceMs : 90000) / 3);   // the writer's synchronous bound
      job.timer = setTimeout(() => { job.timer = null; const i = q.waiting.indexOf(job); if (i < 0) return; q.waiting.splice(i, 1); try { stopped(IMPORT_BUSY()); } catch { } }, bound);
      job.timer.unref?.();
      return { waiting: ahead };
    }
    start(job);
    return { waiting: 0 };
  }
  /** r13320 (1): the exit's start — it only ANSWERS (no store write, no dirty, no await, no timer armed) */
  _importsAtExit() {
    const q = this._imports; if (!q) return;
    for (const job of q.waiting.splice(0)) { if (job.timer) { clearTimeout(job.timer); job.timer = null; } try { job.stopped(IMPORT_STOPPED()); } catch { } }
    const h = q.busy; if (!h || !h.turn || h.turn.ended) return;
    h.turn.stopped = true;
    // atExit(part): the route names what it applied. r13322 (b): a holder that APPLIED something and was handed no atExit is never told
    // «nothing of this import was applied» — the part words through stopped (an empty list: it named none)
    try { if (!h.turn.applied) h.stopped(IMPORT_STOPPED()); else if (typeof h.atExit === 'function') h.atExit(IMPORT_PART); else h.stopped(IMPORT_PART([])); } catch { }
    h.end();
  }

  /** a group's removal: what it still owes its archive is DROPPED (never written after its folder went); an append on its way lands
   *  first (an append that lands after the removal would make the folder again — a group made again under the same id inheriting it) */
  _archiveDrop(id) {
    const W = this._writer();
    const mine = [...this._archQ].filter(([, q]) => q.gid === id);
    // an append on its way landed FIRST (remove's _whenArchiveSettled, B-574d S-groups); one on its way NOW (it cannot begin while the
    // removal waits: _archiveProduce) refuses the removal by name, nothing removed
    const flying = mine.filter(([, q]) => q.flying);
    if (flying.length) throw ARCHIVE_BUSY('its write has not landed');
    for (const k of this._besides || []) k.gone(id);
    for (const [file, q] of mine) { q.ids.clear(); W.forget(file); this._archQ.delete(file); }
  }
  /** A FILE OF ANOTHER KEEPER THAT LIES WITH A GROUP'S OLD WORDS and goes with the group (the tasks of a team, src/server/team-tasks.js) → its path, null: no such place. `keeper`: { busy(id): is a write of it on its way, gone(id): the group goes now, nothing is written there any more } */
  sideFile(id, name) { return archivableId(id) && /^[a-z][a-z-]{1,40}\.ndjson$/.test(name) ? path.join(this._archiveRoot, id, name) : null; }
  besideArchive(keeper) { (this._besides ||= new Set()).add(keeper); return () => this._besides.delete(keeper); }
  /** throws while an append of this group's archive is on its way (row B-96a4: a delete asks it before it takes anything back) */
  _archiveIdle(id) { if ([...this._archQ.values()].some((q) => q.gid === id && q.flying) || [...(this._besides || [])].some((k) => k.busy(id))) throw ARCHIVE_BUSY('its write has not landed'); }
  _archiveMonths(id) {
    if (!archivableId(id)) return [];
    try { return fs.readdirSync(path.join(this._archiveRoot, id)).filter((f) => MONTH_FILE_RE.test(f)).sort().reverse(); } catch { return []; }
  }
  /** one month file's entries (deduped by id, a cleared copy wins), or [] */
  _monthEntries(id, file, { strict = false } = {}) {
    let text = '';
    try { text = fs.readFileSync(path.join(this._archiveRoot, id, file), 'utf8'); }
    catch (e) { if (strict && !(e && e.code === 'ENOENT')) { const x = new Error(`Task Groups: an import was refused — the archived month ${file} of ${id} could not be read (${(e && e.code) || 'unreadable'}); it is kept as it is`); x.code = 'TASK_GROUPS_UNREAD'; throw x; } return []; } // strict (the import's rewrite): a month that could not be read is never written over
    const byId = new Map();
    for (const ln of text.split('\n')) { const p = parseLine(ln); if (p && (!byId.has(p.id) || p.clearedAt)) byId.set(p.id, p); }
    return [...byId.values()];
  }
  /** the archived entries `ref` names (a P- id: every month; an ms `at`: its month) — one per id */
  _archiveFind(id, ref) {
    const r = String(ref == null ? '' : ref).trim();
    if (PROGRESS_ID_RE.test(r)) {
      for (const f of this._archiveMonths(id)) { const hit = this._monthEntries(id, f).find((p) => p.id === r); if (hit) return [hit]; }
      return [];
    }
    if (/^\d{10,}$/.test(r)) return this._monthEntries(id, monthOf(Number(r)) + '.ndjson').filter((p) => Number(p.at) === Number(r));
    return [];
  }
  /** a clear's archive half: every line of month `m` whose id is in `ids` cleared, the ONE file rewritten (tmp + rename) → the ids changed */
  _archiveClear(id, m, ids, { by, at }) {
    const f = path.join(this._archiveRoot, id, m + '.ndjson');   // its callers settle the month first (clearProgress, before anything moves)
    let text;
    try { text = fs.readFileSync(f, 'utf8'); } catch { return []; }
    const changed = new Set();
    const lines = text.split('\n').map((ln) => {
      const p = parseLine(ln);
      if (!p || !ids.has(p.id)) return ln;
      if (applyClear(p, { kind: 'activity', by, at }).changed) changed.add(p.id);
      return JSON.stringify(p);
    });
    // B-574d (lane lg-store-writes, 主开发 r6872): THE SYNCED REPLACE in place (src/fd-close.js renameSynced: its temp synced before its rename)
    // — still here, at the clear's act (a person's or an agent's clear; an entry cleared while its append flew, at that append's landing):
    // a rare act, never per message. ARCHIVE FIRST holds: a write, sync or rename that fails throws, the temp removed, the month as it
    // was, and nothing live changes; a sync the file system does not do at all lands, said once
    if (changed.size) FC.renameSynced(f + '.tmp', f, lines.join('\n'), { where: ARCHIVE_MONTH_WHERE, say: (l) => console.warn('[tasks] ' + l) });
    return [...changed];
  }
  /**
   * ONE PAGE of group `id`'s Activity log older than `before` (ms; absent = from the newest), newest first: the live
   * list, then the archive months newest-first — ≤ `limit` (1..200) entries (an instant shared with the page's last
   * entry rides along, so a `before` cursor never skips one), deduped by id, ≤ ARCHIVE_READ_BUDGET bytes read.
   * `more` = an older entry may exist (ask again with before = the last entry's `at`).
   */
  readProgress(id, { before = null, limit = 100 } = {}) {
    const t = this.get(id);
    const cap = Math.max(1, Math.min(200, Math.floor(Number(limit)) || 100));
    const lim = before === null || before === undefined || before === '' || !Number.isFinite(Number(before)) ? Infinity : Number(before);
    const out = [], seen = new Set();
    let stop = false;
    const add = (p) => {
      if (!p || !(Number(p.at) < lim)) return;
      if (out.length >= cap && Number(p.at) !== Number(out[out.length - 1].at)) { stop = true; return; }
      if (p.id && seen.has(p.id)) return;
      if (p.id) seen.add(p.id);
      out.push(p);
    };
    const live = Array.isArray(t.progress) ? t.progress : [];
    for (let i = live.length - 1; i >= 0 && !stop; i--) add(live[i]);
    let budget = ARCHIVE_READ_BUDGET;
    const top = Number.isFinite(lim) ? monthOf(lim) : null;
    for (const f of this._archiveMonths(id)) {
      if (stop || budget <= 0) break;
      if (top && f.slice(0, 7) > top) continue;
      let fd;
      try { fd = fs.openSync(path.join(this._archiveRoot, id, f), 'r'); } catch { continue; }
      try {
        let end = monthCut(fd, fs.fstatSync(fd).size, lim), carry = Buffer.alloc(0);
        while (end > 0 && !stop && budget > 0) {
          const from = Math.max(0, end - ARCHIVE_CHUNK);
          const b = Buffer.concat([readAt(fd, from, end - from), carry]);
          budget -= end - from;
          const lines = b.toString('utf8').split('\n');
          carry = from > 0 ? Buffer.from(lines.shift(), 'utf8') : Buffer.alloc(0);
          for (let i = lines.length - 1; i >= 0 && !stop; i--) add(parseLine(lines[i]));
          end = from;
        }
      } finally { fs.closeSync(fd); }
    }
    return { entries: out.map((p) => ({ ...p })), more: out.length > 0 && (stop || budget <= 0) };
  }

  /** The Activity-log entries `ref` names in group `id`: a `P-<hex>` id (at most
   *  one), or an entry's `at` in ms (every entry of that instant — the caller
   *  refuses an ambiguous one). [] = none. */
  findProgress(id, ref) {
    const t = this.get(id);
    const r = String(ref == null ? '' : ref).trim();
    if (!r) return [];
    if (PROGRESS_ID_RE.test(r)) return (t.progress || []).filter((p) => p && p.id === r);
    if (/^\d{10,}$/.test(r)) return (t.progress || []).filter((p) => p && Number(p.at) === Number(r));
    return [];
  }

  /**
   * "CLEAR CONTENT…" — THE door for an Activity-log entry (2026-09-28). Each ref
   * (a P- id or an entry's ms `at`) is looked up, asked `allow(entry)` (the
   * caller's PURE clearVerdict — this store knows no callers) and cleared IN
   * PLACE through src/record-clear.js applyClear: the note becomes the ONE
   * sentence, the detail goes, `clearedAt`/`clearedBy` are stamped; the id,
   * time, author and position stay. ONE atomic save for the whole batch —
   * `_save()` is also what regenerates every context folder's TASK.md — and ONE
   * `tasks-updated` broadcast. `updatedAt` moves, `contentUpdatedAt` does NOT:
   * the injected context re-renders from this store on every call, so the next
   * injection already shows the sentence, and nothing would be news to a member
   * agent (the diff snapshot keys activity by `lastProgressAt`, which a clear
   * keeps). Returns {cleared: [ids], already: [ids], unknown: [refs],
   * ambiguous: [refs], refused: [{ref, id, code, why, status}]}.
   */
  clearProgress(id, refs, { by = 'owner', at = Date.now(), allow = null, answer = null } = {}) {
    this._refuseUnread('clearing activity-log lines'); // THE STORE HELD UNREAD: refused BY NAME before anything moves
    this.get(id);
    // B-574d family (4), S-groups (主开发 r12116 / r12362): EVERY MONTH THIS CLEAR REWRITES — an append on its way to it lands FIRST, AWAITED
    // (never the loop's); the clear itself (_clearProgressNow: its targets read again, then the archive first, then the live list) runs at
    // that landing — `answer(err, out)` once (record-clear's clearOne awaits it)
    const months = new Set();
    if (archivableId(id)) for (const ref of Array.isArray(refs) ? refs : [refs]) { let hits = this.findProgress(id, ref); if (!hits.length) hits = this._archiveFind(id, ref); if (hits.length === 1) months.add(monthOf(hits[0].at)); }
    const due = [...months].map((m) => path.join(this._archiveRoot, id, m + '.ndjson'));
    const r = this._whenArchiveSettled(due, () => this._clearProgressNow(id, refs, { by, at, allow }), answer);
    if (r.pending || answer) return r.pending ? { pending: true } : r.value;
    if (r.err) throw r.err;
    return r.value;
  }
  /** the clear itself, once nothing flies to a month it rewrites (clearProgress's step) */
  _clearProgressNow(id, refs, { by = 'owner', at = Date.now(), allow = null } = {}) {
    this._refuseUnread('clearing activity-log lines');   // 主开发 r12380: read again at the landing — a hold can begin inside the wait
    const t = this.get(id);
    const out = { cleared: [], already: [], unknown: [], ambiguous: [], refused: [] };
    const targets = [];
    const months = new Map(); // archive month → the ids a clear looks for there
    for (const ref of Array.isArray(refs) ? refs : [refs]) {
      let hits = this.findProgress(id, ref), live = true;
      if (!hits.length) { hits = this._archiveFind(id, ref); live = false; }   // 2.369.204: an entry the live list no longer holds
      if (!hits.length) { out.unknown.push(String(ref)); continue; }
      if (hits.length > 1) { out.ambiguous.push(String(ref)); continue; }
      const p = hits[0];
      const v = allow ? allow(p) : { ok: true };
      if (!v || !v.ok) { out.refused.push({ ref: String(ref), id: p.id, code: (v && v.code) || 'not_yours', why: (v && v.why) || '', status: (v && v.status) || 403 }); continue; }
      targets.push({ p, live });
      // every archive copy too — a live entry's (a crash between the archive append and the trim leaves one)
      const m = monthOf(p.at);
      if (!months.has(m)) months.set(m, new Set());
      months.get(m).add(p.id);
    }
    // ARCHIVE FIRST: each month file a target may sit in is rewritten once — a failed write changes nothing live
    const archived = new Set();
    if (archivableId(id) && months.size) { const flying = [...months.keys()].filter((m) => { const q = this._archQ.get(path.join(this._archiveRoot, id, m + '.ndjson')); return !!(q && q.flying); }); if (flying.length) throw ARCHIVE_BUSY('its write has not landed'); }   // B-0248 step 3 (c) + S-groups: every month this clear rewrites is settled — what flew to it landed first (clearProgress); one flying NOW refuses by name
    for (const [m, ids] of archivableId(id) ? months : []) for (const x of this._archiveClear(id, m, ids, { by, at })) archived.add(x);
    for (const { p, live } of targets) {
      const r = live ? applyClear(p, { kind: 'activity', by, at }) : { changed: false };
      (r.changed || archived.has(p.id) ? out.cleared : out.already).push(p.id);
    }
    if (archived.size) t.archiveClearedAt = Date.now(); // the Task log window re-reads the archive rows it holds
    if (out.cleared.length) {
      t.updatedAt = Date.now();
      this._save();
      this._notify(id);
    }
    return out;
  }

  // ── Repo task files (P4): a task ⇄ a self-contained committable markdown
  // file with YAML frontmatter for the structured fields + human body. The
  // structured store stays authoritative; the file is a projection (export)
  // or a seed (import), never a live-parsed source of truth. ──

  renderRepoFile(t) {
    const esc = (v) => (v == null ? '' : String(v));
    const fm = [
      '---',
      'vibespace_task: ' + t.id,
      'title: ' + JSON.stringify(t.title),
      'kind: ' + t.kind,
      'archived: ' + (t.archived ? 'true' : 'false'),
      'color: ' + (t.color ? JSON.stringify(t.color) : 'null'),
      'backlog_priority: markers',
      '---',
      '',
    ];
    const body = [
      '# ' + esc(t.title),
      '',
      '## Objective',
      '',
      (t.objective && t.objective.trim()) || '_(none)_',
    ];
    const bl = t.backlog || [];
    if (bl.length) {
      body.push('', '## Backlog', '');
      // [ ] open · [x] done · [-] dropped; the [B-xxxx] id round-trips — parsed back on import;
      // a priority marker after the id (`!` high · `↓` low · none = normal) round-trips too, and a
      // text that itself begins "! "/"↓ " is backslash-escaped (markedText) so it never reads back
      // as one. The frontmatter's `backlog_priority: markers` tells the reader to parse markers.
      for (const b of bl) {
        body.push(`- [${b.status === 'done' ? 'x' : b.status === 'dropped' ? '-' : ' '}]${b.id ? ` [${b.id}]` : ''} ${markedText(b)}`);
        if (b.detail) for (const dl of b.detail.split('\n')) body.push(`  > ${dl}`);
      }
    }
    const prog = (t.progress || []).slice(-30);
    if (prog.length) {
      body.push('', '## Activity log', '');
      for (const p of prog) body.push(`- ${new Date(p.at).toISOString().slice(0, 16).replace('T', ' ')} ${p.note}${p.session ? ` _(${p.session})_` : ''}`);
    }
    body.push('');
    return fm.join('\n') + body.join('\n');
  }

  // Write a task to an absolute file path (creating parent dirs). → Promise<path>. B-ddf3 (lane bl-vault, r4361): OFF THE HUB's LOOP
  // (the path is any folder the person names, a slow or network one too) — the folder made, the file written, SYNCED and renamed
  // through the thread pool; a failed write or sync is a failed export, said by name (nothing renamed, the temp removed)
  async exportToFile(id, absPath) {
    const t = this.get(id);
    if (typeof absPath !== 'string' || !path.isAbsolute(absPath)) throw new Error('an absolute file path is required');
    const text = this.renderRepoFile(t);
    await fs.promises.mkdir(path.dirname(absPath), { recursive: true });
    const tmp = `${absPath}.${process.pid}.${crypto.randomBytes(6).toString('hex')}.tmp`;   // its OWN temp a call (r4634 small a: two exports to one path at once never share one)
    let h = null, fault = null;
    try { h = await fs.promises.open(tmp, 'wx'); await h.writeFile(text); } catch (e) { fault = e; }
    if (h && !fault) { try { await h.sync(); } catch (se) { if (!FC.syncUnsupportedLands(se, 'a Task Group export', (l) => console.warn(`[task-groups] ${l}`))) fault = se; } }   // r4634: no sync at all lands, said once
    if (h) { const c = await h.close().then(() => null, (x) => x); if (!fault && c) fault = c; }
    if (fault) { await fs.promises.unlink(tmp).catch(() => { }); throw new Error(`${path.basename(absPath)} could not be put on disk (${(fault && fault.code) || 'failed'}) — not exported, nothing was replaced`); }
    await fs.promises.rename(tmp, absPath);
    return absPath;
  }

  // Parse a repo task file (frontmatter is authoritative for id/title/kind/
  // status/color; body parsed leniently for objective + plan). Creates a new
  // task or updates the existing one with the same id. One-shot at import —
  // after this the structured store is the truth (never re-parsed live).
  importFromFile(absPath, { bearer = false } = {}) {   // `bearer`: an agent asks, and a team's name, rules and items are no other agent's to change (row B-5418)
    this._refuseUnread('an import'); // THE STORE HELD UNREAD: refused BY NAME before anything moves
    { const no = this._archiveImportCheck(); if (no) throw no; }   // B-0248 step 3 (c), r2292: what the archive is owed is WRITTEN before a group is replaced (else NEITHER place) — its door awaited that (importArchiveSettled, B-574d); checked here at its use (r13005 (2)), or nothing moves, refused by name
    if (typeof absPath !== 'string' || !path.isAbsolute(absPath)) throw new Error('an absolute file path is required');
    let text;
    try { text = fs.readFileSync(absPath, 'utf-8'); } catch (e) { if (e && e.code === 'EVSMOUNTSYNC') throw e; throw new Error('cannot read ' + absPath); } // lane hub-fuse-sync-guard: a refusal is said by name, never as a missing file
    text = text.replace(/\r\n/g, '\n'); // tolerate CRLF (Windows / git autocrlf checkouts)
    const m = text.match(/^---\n([\s\S]*?)\n---\n?/);
    if (!m) throw new Error('not a VibeSpace task file (missing frontmatter)');
    const fm = {};
    for (const line of m[1].split('\n')) {
      const i = line.indexOf(':');
      if (i < 0) continue;
      const key = line.slice(0, i).trim();
      let val = line.slice(i + 1).trim();
      if (val.startsWith('"')) { try { val = JSON.parse(val); } catch { } }
      fm[key] = val;
    }
    const id = fm.vibespace_task; if (bearer && typeof id === 'string' && this._has(id)) this._notByAgent(this._state.tasks[id]);
    if (typeof id !== 'string' || !OUTSIDE_ID.test(id)) throw new Error(`missing/invalid vibespace_task id in frontmatter${typeof id === 'string' && id ? `: ${agentLine(id, 80)}` : ''}`);
    const body = text.slice(m[0].length);
    // Objective = text under "## Objective". Stop only at a KNOWN next section
    // (legacy Plan/Checklist headings still recognized as STOPS so an old
    // file's checklist text is never absorbed into the objective — the
    // checklist content itself is dropped on import, feature removed 2.121.0)
    // or EOF, so an objective that itself contains a markdown heading
    // (e.g. "## Constraints") is preserved, not truncated.
    let objective = '';
    const objM = body.match(/##\s+Objective\s*\n([\s\S]*?)(?=\n##\s+(?:Backlog|Plan|Checklist|Progress|Activity log)\b|$)/i);
    if (objM) { objective = objM[1].trim(); if (objective === '_(none)_') objective = ''; }
    // Backlog = "- [ |x|-] text" lines under "## Backlog" (open/done/dropped);
    // blockquote continuations = the preceding item's detail (export round-trip)
    const backlog = [];
    const markersOn = fm.backlog_priority === 'markers';
    const blM = body.match(/##\s+Backlog\s*\n([\s\S]*?)(?=\n##\s+(?:Plan|Checklist|Progress|Activity log)\b|$)/i);
    if (blM) {
      for (const line of blM[1].split('\n')) {
        // optional priority marker after the id: `!` high · `↓` low — read ONLY
        // in a file whose frontmatter says `backlog_priority: markers` (written
        // since priorities exist; there a marker-like text is `\`-escaped). A
        // file without it (every file written before priorities) is taken
        // VERBATIM: its lines are normal and "! text" stays text.
        const bm = markersOn
          ? line.match(/^\s*-\s*\[([ xX-])\]\s+(?:\[(B-[0-9a-fA-F]{4,8})\]\s+)?(?:([!↓])\s+)?(.+)$/)
          : line.match(/^\s*-\s*\[([ xX-])\]\s+(?:\[(B-[0-9a-fA-F]{4,8})\]\s+)?()(.+)$/);
        if (bm) {
          const mark = bm[1].toLowerCase();
          const txt = markersOn ? unescapeItemText(bm[4].trim()) : bm[4].trim();
          backlog.push({ ...(bm[2] ? { id: bm[2] } : {}), text: txt, status: mark === 'x' ? 'done' : mark === '-' ? 'dropped' : 'open', priority: bm[3] === '!' ? 'high' : bm[3] === '↓' ? 'low' : 'normal' });
          continue;
        }
        const dm = line.match(/^\s*>\s?(.*)$/);
        if (dm && backlog.length) {
          const it = backlog[backlog.length - 1];
          it.detail = (it.detail ? it.detail + '\n' : '') + dm[1];
        }
      }
    }
    // Progress = "- <ISO date> <note> _(session)_" lines under "## Progress".
    // Round-trip fidelity: on a machine without the task yet, the FILE is the
    // only source of the progress log, so parse it rather than dropping it.
    const parsedProgress = [];
    const progM = body.match(/##\s+(?:Activity log|Progress)\s*\n([\s\S]*?)(?=\n##\s|\n#\s|$)/i);
    if (progM) {
      for (const line of progM[1].split('\n')) {
        const gm = line.match(/^\s*-\s+(\d{4}-\d\d-\d\d[ T]\d\d:\d\d)\s+(.+)$/);
        if (!gm) continue;
        let note = gm[2].trim();
        let session = null;
        const sm = note.match(/\s*_\(([^)]+)\)_\s*$/);
        if (sm) { session = sm[1]; note = note.slice(0, sm.index).trim(); }
        const at = Date.parse(gm[1].replace(' ', 'T') + 'Z');
        parsedProgress.push({ at: Number.isNaN(at) ? Date.now() : at, note, session });
      }
    }
    const now = Date.now();
    const existing = this._state.tasks[id];
    const named = fm.title || existing?.title || id, keep = fileKeeps(named); this._cutByFile = keep.cut;   // r19123: what is longer than its bound is cut to it, and said
    for (const it of backlog) { it.text = keep('backlogItem', it.text, it.id); if (it.detail) it.detail = keep('detail', it.detail, it.id); }
    this._state.tasks[id] = {
      id,
      title: keep('title', named),
      kind: KINDS.includes(fm.kind) ? fm.kind : (existing?.kind || 'task'),
      archived: existing?.archived ?? (String(fm.archived) === 'true'), ...(existing?.archived && existing.archivedAt ? { archivedAt: existing.archivedAt } : {}),
      attention: existing?.attention || null,
      objective: keep('objective', objective),
      // file wins when it carries a backlog; else keep the store's (an absent
      // section is indistinguishable from an empty one — prefer not to wipe).
      // Ids round-trip via the [B-xxxx] prefix; items matching an existing id
      // keep their claims/attribution (the file doesn't carry those).
      backlog: (() => {
        const prevById = new Map((existing?.backlog || []).filter((b) => b.id).map((b) => [b.id, b]));
        const taken = new Set();
        return (backlog.length ? backlog : (existing?.backlog || [])).map((b) => {
          const prev = b.id ? prevById.get(b.id) : null;
          return {
            ...(prev || {}),
            ...b,
            id: (b.id && BACKLOG_ID_RE.test(b.id) && !taken.has(b.id)) ? (taken.add(b.id), b.id) : mintBacklogId(taken),
            priority: normalizePriority(b.priority),
            claimedBy: Array.isArray(b.claimedBy) && b.claimedBy.length ? b.claimedBy : (prev?.claimedBy || []),
          };
        });
      })(),
      // a dormant stored checklist survives re-import untouched
      ...(existing?.plan?.length ? { plan: existing.plan } : {}),
      // prefer the store's live log if the task already exists (it's fuller —
      // the file caps at the last 30); otherwise seed from the file.
      progress: (() => {
        // every entry keeps (or gets) its stable P- id — a file-seeded log is minted here
        const list = this._keepLive(id, existing?.progress?.length ? existing.progress : parsedProgress.map((p) => ({ ...p, note: keep('note', p.note) })));
        const taken = new Set();
        return list.map((p) => ({ ...p, id: (typeof p.id === 'string' && PROGRESS_ID_RE.test(p.id) && !taken.has(p.id)) ? (taken.add(p.id), p.id) : mintProgressId(taken) }));
      })(),
      sessions: existing?.sessions || [],
      ...(existing && Array.isArray(existing.left) && existing.left.length ? { left: leftMarks(existing.left) } : {}),   // row B-34bd: who was taken out stays out (the file says nothing of it)
      ctx: existing ? this._ctxRows(existing) : [],   // lane task-group-context: the table is the store's, never the file's
      ...(existing && Array.isArray(existing.parents) ? { parents: [...existing.parents] } : {}),   // lane lg-group-parents (the U2 read, 5): the lineage too
      ...(existing && TR.isTeam(existing) ? { led: existing.led } : {}),   // row B-5418: a file says nothing of a team
      ...(existing?.muted === true ? { muted: true } : {}),   // a file says nothing of it: the mark stays
      color: (typeof fm.color === 'string' && fm.color !== 'null' && !/[{};]/.test(fm.color)) ? fm.color.slice(0, 40) : (existing?.color || null),
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };
    this._save({ how: 'file', meant: 'all' });
    this._notify(id);
    return { ...this._state.tasks[id] };
  }

  // ── Config transfer (same contract as hosts/mounts) ──
  // 2.369.204: the archived Activity log rides along — { <taskId>: { <YYYY-MM>: ndjson } } (Backup & migrate)
  exportBundle() {
    this._refuseUnread('a backup of Task Groups'); // THE STORE HELD UNREAD: never a backup that silently holds no groups
    const archive = {};
    // B-0248 step 3 (c) follow (r1821 (3)): an entry sits in both places while its append is owed or after a crash between the append and
    // the trim — the bundle carries it ONCE: a month's lines deduped by id (a cleared copy wins), an id still live left to the live list
    for (const id of Object.keys(this._state.tasks)) {
      const live = new Set(((this._state.tasks[id] && this._state.tasks[id].progress) || []).map((p) => p && p.id).filter(Boolean));
      for (const f of this._archiveMonths(id)) {
        const kept = this._monthEntries(id, f).filter((p) => !live.has(p.id)).sort((a, b) => a.at - b.at);
        if (kept.length) (archive[id] = archive[id] || {})[f.slice(0, 7)] = kept.map((p) => JSON.stringify(p) + '\n').join('');
      }
    }
    return { version: 1, tasks: Object.values(this._state.tasks), ...(Object.keys(archive).length ? { archive } : {}) };
  }
  /** an imported group's archive months, MERGED into this instance's (B-0248 step 3 (c): the imports settle every owed append first) (by id, a cleared copy wins, time order), one tmp + rename per month */
  _importArchive(id, months, read = null, keep = fileKeeps(id)) {
    if (!archivableId(id) || !months || typeof months !== 'object') return;
    const have = read instanceof Map ? read : new Map(); // every month read FIRST (strict): one that could not be read refuses the import before any month is written — importBundle hands the months it read for ALL groups (never read twice)
    if (!(read instanceof Map)) for (const [m, text] of Object.entries(months)) if (/^\d{4}-\d{2}$/.test(m) && typeof text === 'string') have.set(m, this._monthEntries(id, m + '.ndjson', { strict: true }));
    for (const [m, text] of Object.entries(months)) {
      if (!/^\d{4}-\d{2}$/.test(m) || typeof text !== 'string') continue;
      const byId = new Map(have.get(m).map((p) => [p.id, p]));
      for (const ln of text.split('\n')) {
        const p = parseLine(ln);
        if (!p || !PROGRESS_ID_RE.test(p.id) || !Number(p.at) || monthOf(p.at) !== m) continue;
        const e = { id: p.id, at: Number(p.at), note: keep('note', p.note || '', p.id), ...(typeof p.detail === 'string' && p.detail && !p.clearedAt ? { detail: keep('detail', p.detail, p.id) } : {}), session: typeof p.session === 'string' ? p.session.slice(0, 200) : null, ...(Number(p.clearedAt) ? { clearedAt: Number(p.clearedAt), clearedBy: String(p.clearedBy || 'owner').slice(0, 200) } : {}) };
        if (!byId.has(e.id) || (e.clearedAt && !byId.get(e.id).clearedAt)) byId.set(e.id, e);
      }
      const dir = path.join(this._archiveRoot, id), f = path.join(dir, m + '.ndjson');
      fs.mkdirSync(dir, { recursive: true });
      // B-574d (lane lg-store-writes, 主开发 r6872): each month by THE SYNCED REPLACE, after EVERY month was read (above): a write, sync or
      // rename that fails throws to the import, the temp removed and that month as it was
      FC.renameSynced(f + '.tmp', f, [...byId.values()].sort((a, b) => a.at - b.at).map((p) => JSON.stringify(p) + '\n').join(''), { where: ARCHIVE_MONTH_WHERE, say: (l) => console.warn('[tasks] ' + l) });
    }
  }

  /** the ids of the last import's groups this store did not take (no id of its form): the import's answer tells the person */
  notImported() { return [...(this._notImported || [])]; }
  /** what the last import cut to its bound (r19123): [{ group, field, id?, chars, max }] — the answer tells the person */
  cutByFile() { return [...(this._cutByFile || [])]; }
  importBundle(bundle, { bearer = false, log = (m) => console.log(m) } = {}) {
    this._refuseUnread('an import'); // THE STORE HELD UNREAD: refused BY NAME before anything moves
    { const no = this._archiveImportCheck(); if (no) throw no; }   // B-0248 step 3 (c), r2292: what the archive is owed is WRITTEN before a group is replaced (else NEITHER place) — its door awaited that (importArchiveSettled, B-574d); checked here at its use (r13005 (2)), or nothing moves, refused by name
    const items = Array.isArray(bundle?.tasks) ? bundle.tasks : [];
    // every group's archived months read STRICTLY first (主开发 00:41Z (e)): one that could not be read refuses the import before ANY group is applied — and what was read is what the loop merges (never a second read that could fail half-way)
    const pre = new Map();
    for (const raw of items) { if (!raw || typeof raw !== 'object' || typeof raw.id !== 'string' || !OUTSIDE_ID.test(raw.id) || !archivableId(raw.id)) continue; const months = bundle.archive && bundle.archive[raw.id]; if (!months || typeof months !== 'object') continue; const have = new Map(); for (const [m, text] of Object.entries(months)) if (/^\d{4}-\d{2}$/.test(m) && typeof text === 'string') have.set(m, this._monthEntries(raw.id, m + '.ndjson', { strict: true })); pre.set(raw.id, have); }
    let n = 0;
    const notTaken = this._notImported = [], cut = this._cutByFile = [];
    const late = new Set();   // lane lg-group-parents: the bundle's groups — their edges are judged after the store's own
    for (const raw of items) {
      if (!raw || typeof raw !== 'object' || typeof raw.id !== 'string' || !OUTSIDE_ID.test(raw.id)) { notTaken.push(agentLine((raw && raw.id) || '—', 80)); continue; }   // row B-96a4: said by name (notImported), never dropped in silence
      const stood = this._has(raw.id) && TR.isTeam(this._state.tasks[raw.id]) ? this._state.tasks[raw.id].led : null;   // row B-5418: a team that stands here is a person's to bring back, never an agent's, and an agent makes none by a bundle
      if (bearer && stood) { log(`[task-groups] import: ${raw.id} is a team that stands here; it stays as it is`); continue; }
      const now = Date.now(), named = raw.title || raw.id, keep = fileKeeps(named); keep.cut = cut;
      { const rd = pre.get(raw.id); pre.delete(raw.id); this._importArchive(raw.id, bundle.archive && bundle.archive[raw.id], rd, keep); }   // taken ONCE: the same id twice reads again after the first wrote
      this._legacy.delete(raw.id);   // the imported record is whole — no held old fields of a replaced one
      this._state.tasks[raw.id] = {
        id: raw.id,
        title: keep('title', named),
        kind: KINDS.includes(raw.kind) ? raw.kind : 'task',
        archived: !!raw.archived, ...(raw.archived && Number(raw.archivedAt) > 0 ? { archivedAt: Number(raw.archivedAt) } : {}), ...(PEOPLE.awayOf(raw.away).length ? { away: PEOPLE.awayOf(raw.away) } : {}),
        attention: raw.attention && typeof raw.attention === 'object'
          ? { reason: keep('reason', raw.attention.reason || ''), since: Number(raw.attention.since) || now } : null,
        objective: typeof raw.objective === 'string' ? keep('objective', raw.objective) : '',
        backlog: (() => {
          const taken = new Set();
          return Array.isArray(raw.backlog) ? raw.backlog.map((it) => ({
            id: (typeof it?.id === 'string' && BACKLOG_ID_RE.test(it.id) && !taken.has(it.id)) ? (taken.add(it.id), it.id) : mintBacklogId(taken),
            text: keep('backlogItem', it?.text || '', it?.id),
            status: BACKLOG_STATUSES.includes(it?.status) ? it.status : 'open',
            priority: normalizePriority(it?.priority),
            claimedBy: sanitizeStrArray(it?.claimedBy, 20),
            ...(typeof it?.detail === 'string' && it.detail ? { detail: keep('detail', it.detail, it?.id) } : {}),
            ...(it?.addedBy ? { addedBy: String(it.addedBy).slice(0, 120) } : {}),
            ...(Number(it?.addedAt) ? { addedAt: Number(it.addedAt) } : {}),
            ...(it?.resolvedBy ? { resolvedBy: String(it.resolvedBy).slice(0, 120) } : {}),
            ...(Number(it?.resolvedAt) ? { resolvedAt: Number(it.resolvedAt) } : {}),
          })).filter((it) => it.text) : [];
        })(),
        // dormant passthrough: a config bundle from an older instance may carry
        // a checklist — keep the data (never rendered), don't destroy it
        ...(Array.isArray(raw.plan) && raw.plan.length ? { plan: raw.plan.slice(0, 200) } : {}),
        // an entry keeps its P- id and, when it was cleared, its clear stamp (the sentence is its note)
        progress: (() => {
          const taken = new Set();
          return Array.isArray(raw.progress) ? this._keepLive(raw.id, raw.progress.map((p) => ({
            id: (typeof p?.id === 'string' && PROGRESS_ID_RE.test(p.id) && !taken.has(p.id)) ? (taken.add(p.id), p.id) : mintProgressId(taken),
            at: Number(p?.at) || now, note: keep('note', p?.note || '', p?.id), ...(typeof p?.detail === 'string' && p.detail && !Number(p.clearedAt) ? { detail: keep('detail', p.detail, p.id) } : {}),   // (its detail too: a backup brought the lines back without them)
            session: typeof p?.session === 'string' ? p.session.slice(0, 200) : null,
            ...(Number(p?.clearedAt) ? { clearedAt: Number(p.clearedAt), clearedBy: String(p?.clearedBy || 'owner').slice(0, 200) } : {}),
          }))) : [];
        })(),
        ...this._importMembers(raw, this._state.tasks[raw.id], bearer),   // row B-34bd: sessions[], and who was taken out
        // lane task-group-context: a bundle carries the table; an older instance's carries the old fields — their rows
        ctx: Array.isArray(raw.ctx) ? TC.sanitizeRows(keep.rows(raw.ctx), { selfId: raw.id })
          : TC.rowsFromLegacy({ folders: this._sanitizeFolders(raw.folders), contextDir: (typeof raw.contextDir === 'string' && path.isAbsolute(raw.contextDir)) ? raw.contextDir : null }).rows,
        color: (typeof raw.color === 'string' && !/[{};]/.test(raw.color)) ? raw.color.slice(0, 40) : null,
        ...(raw.muted === true ? { muted: true } : {}),
        // lane lg-group-parents: healed below, once every group is in (the cap AFTER the filter — the U2 read, 4); a BEARER's import
        // (the U2 read, 7) brings no lineage: an existing group keeps its own, a new one has none
        ...(bearer ? (this._state.tasks[raw.id] && Array.isArray(this._state.tasks[raw.id].parents) ? { parents: [...this._state.tasks[raw.id].parents] } : {})
          : Array.isArray(raw.parents) && raw.parents.length ? { parents: raw.parents.filter((p) => typeof p === 'string' && /^T-[\w-]{1,60}$/.test(p)).slice(0, 64) } : {}),
        ...(!bearer && TR.isTeam(raw) ? { led: TR.fromOutside(raw.led, stood) } : stood ? { led: stood } : {}),   // a backup of a release that knew no team leaves the one that stands
        createdAt: Number(raw.createdAt) || now,
        updatedAt: Number(raw.updatedAt) || now,
      };
      { const t = this._state.tasks[raw.id], held = TR.isTeam(t) && !t.archived ? t.sessions.filter((k) => this.teamsWith(k).some((x) => x !== t.id)) : []; if (held.length) { t.sessions = t.sessions.filter((k) => !held.includes(k)); log(`[task-groups] import: ${held.length} conversation(s) of the team ${t.id} are of another team here and stay there`); } }   // row B-5418
      late.add(raw.id);
      n++;
    }
    if (n) { const dropped = this._healParents(late); if (dropped.length) log(`[task-groups] import: ${dropped.length} parent link(s) not taken (a gone group, itself, past ${PARENTS_MAX}, or one that would close a cycle): ${dropped.slice(0, 5).map(([child, parent]) => `${child} › ${parent}`).join(', ')}`); }
    // the deferred-save census (its Task Groups pass): the config import writes other stores (credentials, hosts, the password) right after
    // this section — the groups LAND first (bounded), as the release's synchronous save did
    if (n) {
      for (const id of late) if (this._state.tasks[id]) this._archRebound(this._state.tasks[id].sessions);   // B-0248 step 3: an imported member is a person's act — an owed archive unbind of it is not retried
      this._save({ how: 'backup', meant: 'all' }); this._notify();
      // the census cure ((b)) — B-574d, S-groups' import doors (主开发 r13001): the groups LAND before the import writes the other stores,
      // AWAITED by the caller (importLanded: the writer's durable, its synchronous bound), never the loop's; not on disk in the bound,
      // the route stops the import there and says so (EVSNOTONDISK; the groups stay in memory and the writer lands them)
    }
    return n;
  }
}

// B-31d7: the item's line + detail caps, for the route that REFUSES past them before a write (never a silent clip)
module.exports = { landingAnswerOf, TaskGroupManager, IMPORT_PART, IMPORT_BUSY, PARENT_REFUSALS, RIGHTS_REFUSALS, BACKLOG_REFUSALS, backlogWithRow, oldPageAdd, tooLongOf, MEMBER_RESULTS_MAX, DECIDE_BOUND_MS, BACKLOG_PRIORITIES, BACKLOG_CAPS: Object.freeze({ text: CAPS.backlogItem, detail: CAPS.detail }), CHANNELS_SECTION_LINES };
