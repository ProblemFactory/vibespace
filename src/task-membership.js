'use strict';
/**
 * TASK GROUP MEMBERSHIP RULES (lane open-task-binds, the owner 2026-10-23 05:4x: «你最近建立的车道都不在 VibeSpace 车道
 * 这个组里») — PURE, imports the PURE src/start-ticks.js alone; the server (src/task-groups.js, src/server/conversation-ops.js) and the bundle
 * (src/lib/sidebar-tasks.js, src/lib/app.js) share it, so the owner's panel and the agent's `groupsForSession` read ONE rule.
 *
 *   folderOf(raw)              an auto-include folder record {path, recursive} | null. A legacy bare string is recursive. A
 *                              GLOB TAIL is the recursive switch written as text, never a folder name: `/x/**` (what the
 *                              agent context prints for a recursive folder, and what an agent then wrote back into the
 *                              store) ⇒ {path: '/x', recursive: true}. Trailing slashes go; '/' alone is no folder (as before).
 *   insideFolder(cwd, folder)  THE folder rule: a folder INCLUDES ITSELF (cwd === path); a recursive one also every path under
 *                              it — on a whole segment (`/x-old` is not inside `/x`). Every Task Group folder match calls it
 *                              (scripts/test-task-groups.mjs's census refuses a hand-rolled `startsWith(<folder>.path + '/')`).
 *   birthBindVerdict(s, {forkPending})  a conversation opened INTO a group (`_birthBind`, set by ws-create from the create's `taskId`):
 *                              {none} · {wait, why} until it has its OWN id (a fork's row carries its source's until adopted:
 *                              `forkPending` is the CALLER's answer, src/claude-lock-capture.js liveForkPending — a Codex fork keeps
 *                              the raw `_forkRequested` for life, 主开发 r15201; not handed, the raw flag is read and waits)
 *                              · {bind, groupId, groupIds} — the birth group is a MEMBERSHIP, written through the one bind
 *                              writer; `groupIds` = every group the create named (`taskIds`, the order picked; int346).
 *   birthBindOwed(s)           主开发 r15104 (a): the mark a RUNNING session with no id of its own still owes its start's groups,
 *                              or null: the one it carries (row B-16eb: it is in the session's record, `startOwes`, birthBindKept);
 *                              else a new one — after its machine opened a new program and its thread was let go (the first mark was
 *                              spent on that thread). `follows` = the thread let go last: only a group that still holds THAT
 *                              one takes the new (a person who took it out is not overruled) — conversation-ops settleBirthGroups.
 *   onOtherMachine(host)       B-df5f: a conversation's host / hostId names ANOTHER machine than the hub (none, '', false and
 *                              'local' are the hub) — task-groups _realHere and the /api/sessions row builder (routes/sessions).
 *   membershipCwds({cwd, realCwd, hostRealCwd, host})  B-df5f: the PAGE's cwds of a conversation (sidebar-tasks _cwdsOf): its
 *                              cwd, and the hub-stamped realCwd only for the hub's own.
 *   keepRealCwds(rows, before) 主开发 r18901: a list whose rows say «the real path is not read yet» (`realCwdUnread`: a hub that started a
 *                              moment ago) takes it from the list before, for the same conversation in the same folder.
 *   memberFolders(rows, res)   B-06de: the folder rows FOR MEMBERSHIP, machine-scoped — a Task Group's 'discover' rows with
 *                              their resolution → [{path, recursive, host}]: a hub row (host null) and another machine's
 *                              `host::/path` row (host = that machine, the path as it is there). The server's walk + member
 *                              index and the page's board read the same list.
 *   folderOnHost(f, host)      B-06de: a folder row belongs to the machine a conversation runs on — a hub row only to the
 *                              hub's conversations, `R::/x` only to machine R's (`host`: the conversation's host / hostId).
 *   membersWithout(list, keys, {exact, same})  THE unbind rule (lane task-group-fanout): a group's members (sessions[]) without
 *                              `keys` → { keep, gone }. A key `<backend>:<id>` matches itself; a BARE id (an older archive
 *                              list's spelling) matches any member with that id unless `exact`; `same` (row B-34bd: a press on
 *                              ONE conversation): every spelling of it. The store's ONE unbind writer and the archived-members
 *                              migration's file road ask it.
 *   conversationOf(key)        row B-34bd: the id inside a name, whatever stands before it — `claude:X`, `X` alone (the old session
 *                              groups' spelling), `X` under another program's name and `webui:X` are ONE conversation (an id is minted
 *                              once). Who was taken out is judged by it; membership itself is asked by the whole name.
 *   memberNames(list, nameOf)  row B-34bd: a member list with each entry under the one name the hub asks by → { list, renamed, left: [entry
 *                              nobody could name] } (the one-shot repair and every write of a list).
 *   WHO WAS TAKEN OUT (row B-34bd) — a group's `left` list, [{ k, by, at, was? }], and the ONE verdict that reads it (below).
 *   isMemberOf(g, ask)         «is this conversation of this group?» — the store's index, its walk, the page and any other list ask this one. `g.team`: the group
 *                              is a team (row B-5418): its list and a start in it make a member, never a folder.
 *   startAnswer(word)          row B-16eb: DOES A START COUNT for the conversation its window shows (begun there, older, being asked, not to be known) — the hub's and the page's one answer;
 *                              startFact = what a page is told of it, begunNotKept = what a record keeps of it.
 *   earlyFact(s, fork)         what the hub tells a page of a live conversation that has no id of its own yet: is it a fork that still shows its
 *                              source's, and the groups it was started in (no list can hold it by its name) — so the page can ask the same.
 */

const { tickedBack, hereBack, carriedOf, whoBack } = require('./start-ticks.js');   // row B-604a: what was ticked for the conversation of a start, and for each its window begins, as a record holds it

const GLOB_TAIL = /(?:\/\*{1,2})+\/*$/;

function folderOf(raw) {
  let p;
  let recursive = true;
  if (typeof raw === 'string') p = raw;
  else if (raw && typeof raw === 'object' && typeof raw.path === 'string') { p = raw.path; recursive = raw.recursive !== false; }
  else return null;
  p = p.trim();
  if (GLOB_TAIL.test(p)) { p = p.replace(GLOB_TAIL, ''); recursive = true; }
  p = p.replace(/\/+$/, '');
  return p ? { path: p, recursive: !!recursive } : null;
}

function insideFolder(cwd, folder) {
  const f = folderOf(folder);
  if (!f || typeof cwd !== 'string') return false;
  const c = cwd.length > 1 ? cwd.replace(/\/+$/, '') : cwd;
  if (!c) return false;
  if (c === f.path) return true;
  return f.recursive && c.startsWith(f.path + '/');
}

/** B-df5f — is `host` (a conversation's host / hostId) ANOTHER machine than the hub? None and 'local' are the hub. ONE
 *  predicate for the server (task-groups _realHere), the /api/sessions row builder and the page (membershipCwds). */
function onOtherMachine(host) { return !(host == null || host === '' || host === false || host === 'local'); }

/** 主开发 r18901 — the page's rows as they came, each that says its folder's real path is not read yet with the one the list before had: nobody leaves
 *  a Task Group for the moment in which the hub does not know. Another folder, or a hub that says «none», takes nothing over. → `rows` */
function keepRealCwds(rows, before) {
  if (!Array.isArray(rows) || !Array.isArray(before) || !rows.some((r) => r && r.realCwdUnread && !r.realCwd)) return rows;
  const had = new Map(); for (const b of before) if (b && b.realCwd && b.sessionKey) had.set(b.sessionKey, b);
  for (const r of rows) { const b = r && r.realCwdUnread && !r.realCwd ? had.get(r.sessionKey) : null; if (b && b.cwd === r.cwd) r.realCwd = b.realCwd; }
  return rows;
}
/** B-df5f — THE PAGE'S cwds of a conversation for the folder rule: its own cwd, and the row's `realCwd` (the HUB's realpath,
 *  stamped by /api/sessions) ONLY for a conversation of the hub. A row the page merged with another machine's live session
 *  (sidebar _merge: the hub's discovery row of a shared home + `host`) keeps no hub real path — as the server's
 *  groupsForSession gives such a conversation none. B-16d7: ANOTHER machine's conversation is matched by the real path THAT
 *  machine resolved (`hostRealCwd`, the discovery fact R — src/discovery-facts.js), its own field: the page's `realCwd` is only
 *  ever the hub's stamp. → the distinct non-empty strings. */
function membershipCwds({ cwd = null, realCwd = null, hostRealCwd = null, host = null } = {}) {
  const out = [];
  for (const c of [cwd, onOtherMachine(host) ? hostRealCwd : realCwd]) if (typeof c === 'string' && c && !out.includes(c)) out.push(c);
  return out;
}

function birthBindVerdict(s, { forkPending = !!(s && s._forkRequested) } = {}) {
  const want = s && s._birthBind;
  if (!want || typeof want.groupId !== 'string' || !want.groupId) return { none: true };
  if (forkPending) return { wait: true, why: 'fork-source-id' };
  if (!(s.backendSessionId || s.claudeSessionId)) return { wait: true, why: 'no-id-yet' };
  // int346: a create that named SEVERAL groups (new-session-form's `taskIds`) binds each, in the order picked
  const groupIds = [want.groupId];
  for (const g of Array.isArray(want.groupIds) ? want.groupIds : []) if (typeof g === 'string' && g && !groupIds.includes(g)) groupIds.push(g);
  return { bind: true, groupId: want.groupId, groupIds };
}

/** the groups a live conversation was started in, in the order picked */
const startGroupsOf = (s) => [...new Set([...(Array.isArray(s._initialGroupIds) ? s._initialGroupIds : []), s._initialGroupId].filter((g) => typeof g === 'string' && g))];

/** WHAT THE START STILL OWES IS IN THE SESSION'S RECORD (row B-16eb, 主开发 r16470 S1): `_birthBind`, written there as `startOwes` and never worked out again from the start's
 *  list. A record without one (a release that kept none) owes only where the session shows no id yet: one that has its id was bound, or taken out, long ago.
 *  `follows`: the thread its terminal ran before (B-7e2d), so that a group it was taken out of does not take the next; never one that was older than the window: no group took it */
function birthBindOwed(s) {
  if (!s) return null;
  if (s._birthBind) return s._birthBind;
  const groupIds = startGroupsOf(s);
  if (!groupIds.length) return null;
  const gone = Array.isArray(s._letGoThreads) && !s._letGoOlder ? s._letGoThreads[s._letGoThreads.length - 1] : null;
  const mark = { groupId: groupIds[0], groupIds, by: null, ...(gone ? { follows: `${s.backend || 'claude'}:${gone}` } : {}) };
  return birthBindVerdict({ _birthBind: mark, _forkRequested: s._forkRequested, backendSessionId: s.backendSessionId, claudeSessionId: s.claudeSessionId }).wait ? mark : null;
}
/** …the start a restart goes on with (startCarried), as a record holds it: its own times, whether its window was a chat (what a chat shows is its start's own; what a terminal shows may be an older one a person
 *  brought back there, and stays that when a message opens the conversation again as a chat), and when the thread its debt follows was let go */
const startKept = (raw) => ({ asked: Number(raw.asked) || null, began: Number(raw.began) || null, chat: raw.chat === true, ...(Number(raw.letGo) > 0 ? { letGo: Number(raw.letGo) } : {}) });
/** …as a record holds it → `_birthBind`'s own shape, or null. `who`: who asked for that start (src/start-ticks.js whoBack), `under`: by which right (an automation key's): the add that is paid later is theirs in the book of decisions */
function birthBindKept(raw) {
  const ids = [...new Set((raw && typeof raw === 'object' && Array.isArray(raw.groupIds) ? raw.groupIds : []).filter((g) => typeof g === 'string' && g))];
  return ids.length ? { groupId: ids[0], groupIds: ids, by: raw.by && typeof raw.by === 'object' ? raw.by : null, ...(whoBack(raw.who) ? { who: whoBack(raw.who), ...(Array.isArray(raw.under) && raw.under.length ? { under: raw.under.filter((k) => typeof k === 'string').slice(0, 40) } : {}) } : {}), ...(typeof raw.follows === 'string' && raw.follows ? { follows: raw.follows } : {}), ...(raw.start && typeof raw.start === 'object' ? { start: startKept(raw.start) } : {}) } : null;
}
/** …without the groups `gone` (a person put it in one, or took it out: that add is owed no more) → the mark that is left, or null: nothing is owed */
const birthBindWithout = (mark, gone) => (mark ? birthBindKept({ ...mark, groupIds: (mark.groupIds || [mark.groupId]).filter((g) => !gone.includes(g)) }) : null);

// DID THE START BEGIN WHAT THE WINDOW SHOWS (row B-16eb, 主开发 r16470 S2 / S3)? A window opened INTO a group brings into it the conversation it begins, never an older one a person
// brings back in it: whoever a grant lets reach that group would reach that conversation too. What is known of it is one word (claude-lock-capture startWord):
//   none     no id of its own yet, or nothing is owed any more · own     begun here · asking   not known now: a fact is on its way
//   older    begun before this window · cannot   nothing can tell (named by its kind): the release's rule stands
/** THE ONE ANSWER, the hub's and the page's: does the start count (`counts`), and is that still being read (`reading`)? Not read is never «not a member» */
const startAnswer = (word) => ({ counts: word !== 'older', reading: word === 'asking' });
/** what is kept of an answer that is not «its own», as a record holds it → { id, is, why, groups, put? } or null: `id` = the conversation it is about, `groups` = where it was started, `put` = where a person had put the window before it had an id */
function begunNotKept(raw) {
  if (!raw || typeof raw !== 'object' || !['older', 'cannot'].includes(raw.is) || !(typeof raw.id === 'string' && raw.id || raw.id === null && raw.why === 'typed')) return null;
  const list = (l) => [...new Set((Array.isArray(l) ? l : []).filter((g) => typeof g === 'string' && g))];
  return { id: raw.id, is: raw.is, why: typeof raw.why === 'string' ? raw.why.slice(0, 40) : '', groups: list(raw.groups), ...(list(raw.put).length ? { put: list(raw.put) } : {}) };
}
/** A RESTORED SESSION'S START, from its record (boot-restore, both roads): what it still owes its groups, what is known of whose conversation it shows, and when a paired machine started its program (`openedThere`, by that machine's clock). A record of an older release says nothing of
 *  either: such a start owes while the session has no id of its own (birthBindOwed); one that has its id was bound, or taken out, long ago */
function startBack(s, meta) {
  const m = meta || {}, older = m.letGoOlder === true;
  return { _ticked: tickedBack(m.ticked), _ticksHere: hereBack(m.ticksHere), _letGoOlder: older, _begunNot: begunNotKept(m.begunNot), _openedThere: Number(m.openedThere) > 0 ? Number(m.openedThere) : null, _birthBind: 'startOwes' in m ? birthBindKept(m.startOwes) : birthBindOwed({ ...s, _letGoOlder: older }) };
}
/** WHAT A START STILL OWES GOES ON WITH A RESTART (row B-16eb). The new run resumes the ended one's conversation, and names at most a group that lists it already, so the debt ended with the window that had it: a restart pressed while it was still
 *  asked whose conversation this is, or while the groups' store could not be read, left it out of them for good. `s` = the run that ends, or what its kept record holds of it. The mark takes that start's own
 *  times along (`start`): `asked`, who was taken out since, `began`, by the clock that made the conversation's id or its file, whose it is, whether it was a chat's, and when the thread its debt follows was let go. Where neither that time nor an answer is known (a
 *  terminal of a paired machine that never said when it was opened) nothing could tell it later: nothing goes on, as before. What was ticked for that conversation and is not given yet goes the same way (`ticked`, row B-604a), beside the groups or alone (`mark` null).
 *  → { mark, begunNot, begunId, groups, ticked? }, or null: nothing is owed */
function startCarried(s) {
  const mark = s ? birthBindKept(s._birthBind) : null, ticked = carriedOf(s); if (!mark && !ticked) return null;
  const start = (mark && mark.start) || (ticked && ticked.start && startKept(ticked.start)) || startKept({ asked: startAskedAt(s), began: s.host ? s._openedThere : s.createdAt, chat: s.mode === 'chat', letGo: s._letGoAt }), begunNot = begunNotKept(s._begunNot), begunId = typeof s._begunId === 'string' && s._begunId ? s._begunId : null;
  const groups = startGroupsOf(s);
  return start.began || begunNot || begunId || start.chat ? { mark: mark && { ...mark, start }, begunNot, begunId, groups: groups.length || !mark ? groups : mark.groupIds, ...(ticked ? { ticked: { ...ticked, start } } : {}) } : null;
}
/** …as the session it starts holds it: the start it goes on with, in the place of a plain resume's «older, nothing owed» */
const startGoesOn = ({ mark, begunNot, begunId, groups, ticked = null }) => ({ ...(mark ? { _birthBind: { ...mark }, _initialGroupId: groups[0], _initialGroupIds: [...groups] } : {}), _begunNot: begunNot, _begunId: begunId, ...(ticked ? { _ticked: ticked } : {}) });
/** WHAT A PAGE IS TOLD of a live conversation that has its id, or is known to be older before it shows one (a flag of its start) → { is, groups, put?, why?, late? }, or null: nothing to say. `groups`: the ones it was started in that this is about, `put`: the ones somebody
 *  had put its window in before it had an id (`early`: whose lists hold it so still); `keep(g)`: is there something to say of that one. `late`: the asking takes long enough to be said */
function startFact(s, word, { early = [], keep = () => true, late = false } = {}) {
  if (!s || !['asking', 'older', 'cannot'].includes(word)) return null;
  const not = (word !== 'asking' && s._begunNot) || {}, groups = (word === 'asking' || not.id === null ? startGroupsOf(s) : not.groups || []).filter(keep), put = [...new Set([...early, ...(not.put || [])])].filter((g) => !groups.includes(g) && keep(g));
  if (!groups.length && !put.length) return null;
  return { is: word, groups, ...(put.length ? { put } : {}), ...(word === 'cannot' && not.why ? { why: not.why } : {}), ...(word === 'asking' && late ? { late: true } : {}) };
}

/** row B-34bd: a live conversation that has NO ID OF ITS OWN yet, for the page → { fork, started: [group id] }, null once it has one. `fork`: it still shows its
 *  source's id (the caller's liveForkPending); `out(id)`: it is out of that start (the store's outOfStart: a mark a page is not told of) */
function earlyFact(s, fork = false, out = null) {
  if (!s || (!fork && (s.backendSessionId || s.claudeSessionId))) return null;
  return { fork: !!fork, started: startGroupsOf(s).filter((g) => !(typeof out === 'function' && out(g))) };
}

const conversationOf = (key) => { const v = String(key == null ? '' : key); return v.slice(v.indexOf(':') + 1); };
const sameConversation = (a, b) => a === b || (!!conversationOf(a) && conversationOf(a) === conversationOf(b));

/** row B-34bd: when a conversation's start was ASKED — whoever took it out of a group after that meant this run; null: nobody knows */
const startAskedAt = (s) => (s && (Number(s._startAskedAt) || Number(s.createdAt))) || null;

function membersWithout(list, keys, { exact = false, same = false } = {}) {
  const full = new Set(), bare = new Set();
  for (const k of Array.isArray(keys) ? keys : []) { const v = String(k == null ? '' : k); if (!v) continue; full.add(v); if (same) bare.add(conversationOf(v)); else if (!exact && !v.includes(':')) bare.add(v); }
  const keep = [], gone = [];
  for (const k of Array.isArray(list) ? list : []) {
    const v = String(k);
    if (full.has(v) || (bare.size && bare.has(conversationOf(v)))) gone.push(k); else keep.push(k);
  }
  return { keep, gone };
}

function memberNames(list, nameOf) {
  const out = [], left = []; let renamed = 0;
  for (const k of Array.isArray(list) ? list : []) {
    const v = String(k == null ? '' : k), name = (typeof nameOf === 'function' && nameOf(v)) || v;
    if (name !== v) renamed++; else if (!leftKey(v) || conversationOf(v).startsWith('sess-') && !v.startsWith('webui:')) left.push(v);
    if (name && !out.includes(name)) out.push(name);
  }
  return { list: out, renamed, left };
}

// ── WHO WAS TAKEN OUT (row B-34bd, 主开发 r15828 / r15842) ───────────────────────────────────────────────────────────────────
// A conversation is a member of a group by any of three facts: the group's list (sessions[]), the group it was STARTED in (carried on
// the conversation itself, from its first turn, before it has an id a list could hold), a folder row of the group that finds it. «Remove
// from group» took it off the list alone: a conversation started there, or found by its folder, was counted in by every reader (the
// context it is sent, who may write to it, every grant of the group, its jobs) while the person's board showed it out. So a group
// keeps WHO WAS TAKEN OUT, `left`: [{ k: its session key, by, at, was?: its names before an id change }].
//   by = 'person'   a person's press. Only a person puts the conversation back, by adding it; a later start of it does not (leftWithout).
//        'agent'    a conversation the person named «Group manager». An agent's own add, or a person's, puts it back.
//        'archive'  the conversation was set aside. It is out of the list and of the group it was started in; its folder still finds it.
//        'update'   nobody pressed since the update that began to keep this list: the board had shown the conversation out of the group it was
//                   started in (repairedMembers). It is out of that start; its folder still finds it, and whoever adds it lifts this.
// A key is never both listed and marked: the list wins, so whoever adds a conversation takes its mark off (or is refused by name) —
// by the conversation (conversationOf), never by the spelling: an add under another spelling of a marked one is the same add.
const LEFT_BY = ['archive', 'update', 'agent', 'person'];   // the weakest first: a stronger mark is never written over by a weaker
const LEFT_START_ONLY = new Set(['archive', 'update']);     // out of the start alone: a folder still counts it in
const LEFT_MAX = 2000, LEFT_ARCHIVED_MAX = 300, LEFT_NAMES_MAX = 8;   // 300: an archived conversation's mark speaks for the jobs it left alone
const LEFT_KEY = /^[A-Za-z][\w.-]{0,40}:[^\s]{1,250}$/;   // `<backend>:<id>`, `webui:<id>` — a bare id names nobody the membership function asks for
const leftKey = (k) => typeof k === 'string' && LEFT_KEY.test(k);
const leftNamesOf = (m) => [m.k, ...(m.was || [])];
/** the list as it is read: every row whole (an unknown `by` is a person's: never weaker than it was), one row a name */
function leftMarks(raw) {
  const out = [], seen = new Set();
  for (const m of Array.isArray(raw) ? raw : []) {
    if (!m || typeof m !== 'object' || !leftKey(m.k) || seen.has(m.k)) continue;
    seen.add(m.k);
    const was = (Array.isArray(m.was) ? m.was : []).filter((k, i, l) => leftKey(k) && k !== m.k && l.indexOf(k) === i).slice(-LEFT_NAMES_MAX);
    out.push({ k: m.k, by: LEFT_BY.includes(m.by) ? m.by : 'person', at: Number.isFinite(m.at) ? m.at : 0, ...(was.length ? { was } : {}) });
  }
  return out;
}
// WHAT A CONVERSATION IS CALLED NOW (主开发 r16098 (1)). A resume that copies a conversation gives it a new id, and a job made before that keeps the old one for
// good: it is asked about by it. Whoever was taken out FIRST and changed its id THEN has a mark that carries both (`was`); the other way round nothing named
// the old id, for a listed member has no mark, and the job kept the group's rights. So the store keeps what each such id became, and when:
//   later = { a name: [[the name of the conversation that went on from it, the time of the change]] }   (the earliest first, bounded; `webui:<id>` is nobody's name)
// A JOB'S OWNER goes by the name its conversation has now (laterName, task-groups ownerNames). The old id stays in the list of conversations and may be opened
// again, as a conversation of its own: a press on the one that went on is not about that one, so no mark takes its name, and a job it makes is its own. The two
// are told apart by TIME (ownerSince): a job keeps when it was made (`owner.madeAt`; one of an earlier version when its owner's session began), and a job made
// after the change is one of the old id opened again. A schedule's runs carry the schedule's own.
const LATER_MAX = 2000;
const laterOf = (map, k) => (map && Array.isArray(map[k]) ? map[k].filter((e) => Array.isArray(e) && leftKey(e[0]) && Number.isFinite(e[1])) : []);
const ownerSince = (owner) => Number(owner && owner.namedAt) || ownerFirst(owner);
const ownerFirst = (owner) => Number(owner && owner.madeAt) || Number(owner && owner.sessionCreatedAt) || 0;
// THE JOBS ENGINE'S OWN RECORDS FOLLOW (src/jobs.js followNames; r16197): a job says which conversation owns it, which ones subscribed to it, and whose open episode
// of failures it is; each of those is written anew once that conversation has another id, with the time of the change (`namedAt`): asked again, it is asked of the
// new name from then on, so what that id was called before, for somebody else, is not looked at. `madeAt` and `ts` stay as they were. The ids its owner had stay
// too (`was`, the earliest first; `wasAt`: until when): what was kept under one by then is still that conversation's, and the job's to use as before (a vault value it
// stored, its browser, its message groups).
const OWNER_WAS_MAX = 16;
/** every id a job's owner was called by in its record: the present one, then the earlier ones, the latest first */
function ownerIds(owner) {
  const o = owner || {};
  return [o.conversation && o.conversation.id, ...(Array.isArray(o.was) ? o.was : []).slice().reverse()].filter((x, i, l) => typeof x === 'string' && x !== '' && l.indexOf(x) === i);
}
/** until when that conversation was called `id` (its owner's record beside `was`: `wasAt`; a change the update learned from the records: the earliest it can have been); Infinity:
 *  it is called so now; 0: its record does not say. What is stored under an earlier id AFTER that is not shown to be its own: the old id was opened again, as a conversation of its own */
function ownerUntil(owner, id) {
  const o = owner || {}; if (o.conversation && o.conversation.id === id) return Infinity;
  const i = Array.isArray(o.was) ? o.was.indexOf(id) : -1; return i >= 0 && Array.isArray(o.wasAt) ? Number(o.wasAt[i]) || 0 : 0;
}
/** …and the one the job was made under, which stays in the list also where its owner is called so again */
const ownerBorn = (owner) => (owner && Array.isArray(owner.was) && typeof owner.was[0] === 'string' && owner.was[0]) || (owner && owner.conversation && owner.conversation.id) || null;
const subscribersOf = (job) => (job && Array.isArray(job.subscribers) ? job.subscribers : []);
/** the conversations a job's record names, its owner first → [{ id, at: as of when, first: when that conversation came to the job, was: the owner's earlier ids }] */
function jobNames(job) {
  const o = (job && job.owner) || {}, own = o.conversation && o.conversation.id;
  return [...(own ? [{ id: own, at: ownerSince(o), first: ownerFirst(o), was: ownerIds(o).slice(1) }] : []),
    ...subscribersOf(job).filter((s) => s && s.conversationId).map((s) => ({ id: s.conversationId, at: Number(s.namedAt) || Number(s.ts) || 0, first: Number(s.ts) || 0 }))];
}
/** …and what the record says once they are called `now` ([{ id, at, by?: [[id, when the one before it ended]] }], in jobNames' order) → the parts that change ({ owner?, awayFail?, subscribers? }), or null: none.
 *  Two subscriptions that are one conversation's now are one: the later asked */
function jobRenamed(job, now) {
  const left = [...now], out = {}, o = (job && job.owner) || {}, own = o.conversation && o.conversation.id;
  if (own) {
    const to = left.shift();
    if (to && to.id !== own) {
      const until = new Map((Array.isArray(o.was) ? o.was : []).map((x) => [x, ownerUntil(o, x)])); let id = own;   // …each until the next one's time: two changes heard of at once leave the one between them too
      for (const [next, t] of to.by || [[to.id, to.at]]) { until.set(id, t); id = next; }
      const all = [...until].filter(([x], i) => typeof x === 'string' && (!i || x !== to.id)), kept = all.length > OWNER_WAS_MAX ? [all[0], ...all.slice(1 - OWNER_WAS_MAX)] : all;
      out.owner = { ...o, conversation: { ...o.conversation, id: to.id }, namedAt: to.at, was: kept.map(([x]) => x), wasAt: kept.map(([, t]) => t) };
      if (job.awayFail && ownerIds(o).includes(job.awayFail.cid)) out.awayFail = { ...job.awayFail, cid: to.id };
    }
  }
  const open = new Set(), had = subscribersOf(job), subs = had.map((s) => { const to = s && s.conversationId ? left.shift() : null; if (!to && s && s.conversationId) open.add(s.conversationId); return to && to.id !== s.conversationId ? { ...s, conversationId: to.id, namedAt: to.at } : s; });
  if (subs.some((s, i) => s !== had[i]) || (!open.size && new Set(subs.map((s) => s && s.conversationId).filter(Boolean)).size < subs.filter((s) => s && s.conversationId).length)) {   // (…or two that stood beside each other while one of them could not be said)
    const last = new Map(); for (const s of subs) if (s && s.conversationId) { const l = last.get(s.conversationId); if (!l || (Number(s.ts) || 0) >= (Number(l.ts) || 0)) last.set(s.conversationId, s); }
    out.subscribers = subs.filter((s) => !s || !s.conversationId || open.has(s.conversationId) || last.get(s.conversationId) === s);
  }
  return out.owner || out.subscribers ? out : null;
}
/** SINCE WHEN a thing that waits has stood under the id it stands under (主开发 r17058 (a)): when it last went on with its conversation (`namedAt`), else when it was FILED (`filedAt`: no
 *  lift, no retry and no pause moves it). One of an earlier version keeps no such field: the earliest time it does say (a retry's `firstAt` moved with a pause; the id it was given at the
 *  filing did not, and it brought that id along where it fell to the list). 0: it says none */
const RETRY_ID = /^(?:p-)?rt-([0-9a-z]{6,10})-/;
function standsSince(e) {
  const n = (x) => (Number.isFinite(Number(x)) && Number(x) > 0 ? Number(x) : 0); if (!e) return 0;
  const said = [e.ts, e.firstAt, ...[e.id, e.sid].map((x) => { const m = RETRY_ID.exec(typeof x === 'string' ? x : ''); return m ? parseInt(m[1], 36) : 0; })].map(n).filter(Boolean);
  return n(e.namedAt) || n(e.filedAt) || (said.length ? Math.min(...said) : 0);
}
/** WHOSE IS A THING THAT WAITS UNDER THE ID `cid`, NOW: THE ONE RULE (r17058 (b)), asked by the jobs (a notice), by the list of what waits for a conversation and by the retry park; whoever
 *  asks moves what is its own and rules nothing itself. By WHEN it stands there (`e`: standsSince): the old id opened again is another conversation, and what came for it since is that one's.
 *  `names`: whom a record beside it names (noticeNames). `shown`: the thing is to be SHOWN whose it is, for nothing but its time says it: where the changes do not show it, it stays.
 *  `asks` → [{ id, at, … }] for the Task Groups' list (task-groups ownersNow); `whose(answers)` → { id, at: since when }, or null: nobody can say (kept where it is, and said) */
function heldFor(cid, e, { names = [], shown = true } = {}) {
  const since = standsSince(e), mine = !shown ? { id: cid, at: since } : { id: cid, at: since || Number.MAX_SAFE_INTEGER, kept: true, ...(since ? {} : { upTo: true }) };
  return { asks: [...names.map((n) => ({ id: cid, at: n.first })), mine], whose(now) {
    const byTime = now[now.length - 1]; if (byTime && byTime.maybe) return byTime.maybe.some((x) => x !== cid) ? null : { id: cid, at: since };   // (a list too long to keep every change says «maybe» of what is older than it: with no other name beside it, nothing says that this one changed)
    // (row B-aaf5: the list that is asked in a hold cannot say every name. What the record itself says needs none of it; where neither does, nobody can say)
    const called = names.map((n, i) => (n.id === cid || (n.was || []).includes(cid) ? true : now[i] ? now[i].id === n.id : null)); if (called.includes(null)) return null;
    const its = names.map((n, i) => ({ id: n.id, at: now[i] && now[i].id === n.id ? now[i].at : n.at, is: called[i] })).filter((x) => x.is), ids = new Set(its.map((x) => x.id)); if (ids.size !== 1 && !byTime) return null;
    return ids.size === 1 ? its[0] : ids.has(byTime.id) || !ids.has(cid) ? byTime : its.find((x) => x.id === cid);
  } };
}
/** A NOTICE THAT WAITS under the id `cid`, about `job` (its record as it is now; none: it is gone; `parent`: the schedule it is a run of, whose subscribers hear it too):
 *  whose is it? The one they name that is called `cid`, now or at an earlier time: the record says so, or the answer for when it came to them. That is asked, not when
 *  the notice came: one stashed after the change, while nobody could tell of it yet, is that conversation's too; and one that has followed already is asked no more
 *  what its new id was called before, for somebody else. Where they name none such, or two (the old id opened again and subscribed), the notice's own time decides, from
 *  its last move on (`namedAt`). → heldFor's */
const noticeNames = (cid, notice, job, parent = null) => heldFor(cid, notice, { names: [...jobNames(job), ...jobNames(parent)], shown: false });
/** the conversation called `from` is called `to` since `at` (`until`: where that time is not known, the latest it can have been: laterSeed); `map` is written → was
 *  that news (told twice is none, unless it had come back to `from` meanwhile) */
function laterMove(map, from, to, at, until = 0) {
  if (from === to || ![from, to].every((k) => leftKey(k) && !k.startsWith('webui:')) || !Number.isFinite(at)) return false;
  const had = laterOf(map, from), last = had[had.length - 1];
  if (last && last[0] === to && laterName(map, to, last[1]) !== from) return false;
  map[from] = [...had, until ? [to, at, Math.max(at, until)] : [to, at]].sort((a, b) => a[1] - b[1]); return true;
}
/** the bound: the changes of longest ago go → how many. The list keeps UNTIL WHEN one may be missing from it (the latest time a change that went can have come), under a name no
 *  conversation has: laterDoubt reads it, for every id (one that keeps none of its changes can say nothing itself) */
const LATER_GONE = '(gone)', laterGone = (map) => Number(map && map[LATER_GONE]) || 0;
function laterBound(map) {
  const all = Object.keys(map).flatMap((k) => laterOf(map, k).map((e) => [k, e])), over = Math.max(0, all.length - LATER_MAX);
  for (const [k, e] of all.sort((a, b) => a[1][1] - b[1][1]).slice(0, over)) { map[k] = map[k].filter((x) => x !== e); if (!map[k].length) delete map[k]; map[LATER_GONE] = Math.max(laterGone(map), e[2] || e[1]); }
  return over;
}
/** what the conversation that `key` named in a session begun at `since` is called now: the first change after that, then the first after THAT one (0: from the first on) */
const laterName = (map, key, since = 0) => laterSince(map, key, since)[0];
/** …and since when → [name, time, the changes it went through: [[name, time, the latest it can have been: laterSeed's alone]], the last one's among them] (`since` and none where it has its name still). `until`: along the changes up to that time alone (row B-8893) */
function laterSince(map, key, since = 0, until = Infinity) {
  const met = new Set(); let now = key, t = Number.isFinite(since) ? since : 0;
  for (;;) { const e = laterOf(map, now).find((x) => x[1] >= t && x[1] <= until && !met.has(x)); if (!e) return [now, t, [...met]]; met.add(e); [now, t] = e; }
}
/** a bare id → the names of `map` that are its (one a program it ran under): the map gone through once, for a whole list of asks */
function laterSpelled(map) { const by = new Map(); for (const k in map) { const c = conversationOf(k), had = by.get(c); if (had) had.push(k); else by.set(c, [k]); } return (id) => by.get(id) || []; }
/** …and what whoever was called `id` at `since` is called now, by the bare ids: { id, at: since when, by: the changes it went through, [[id, when the one before it ended]] }; { id, at } as asked where it has its name still. ONE RULE for the two lists that keep the changes: the Task
 *  Groups' (task-groups ownersNow) and, while that one is held unread, the list of the changed ids (src/id-changes.js calledBy: row B-aaf5) */
function laterCalled(map, keys, id, since = 0, until = Infinity) {
  const to = keys.map((k) => [k, ...laterSince(map, k, since, until)]).find(([k, name]) => name !== k);
  return to ? { id: conversationOf(to[1]), at: to[2], by: to[3].map(([k, t]) => [conversationOf(k), t]) } : { id, at: since };
}
/** THE FIRST TIME FROM `now` ON THAT STANDS BEHIND what this list knows of `key`: each change of it (a learned one by the latest time it can have come), and the time up to which one may be missing. The clock may
 *  stand before one of them (it went back since): what comes now came after it all the same, and dated by the clock alone it would be older than a change it followed (row B-8893). For a thing that is filed;
 *  never for a CHANGE: this list is asked by the hub's plain clock as well (jobs, starts, logins), and one dated ahead of it would give them to the wrong conversation */
const laterBehind = (map, key, now) => laterOf(map, key).reduce((at, x) => Math.max(at, (x[2] || x[1]) + 1), Math.max(now, laterGone(map) ? laterGone(map) + 1 : 0));
/** …and is that SHOWN, for a door that opens something kept under `key` at `since` (row B-c902: a vault value, by the time it was sealed)? null: every change on the way was heard as it
 *  came. Else → { maybe: [the names it may be], lost }: a change learned from the records says neither when the id changed nor that the conversation went over at all (laterSeed: its original
 *  may have run on, or been opened again, and ended without a record), so for all that was kept by the latest time it can have come nobody is sure; and of what was
 *  kept by the time up to which a change may be missing (laterBound) nobody knows who it may be, whatever id it stands under (`lost`) */
function laterDoubt(map, key, since = 0) {
  const maybe = new Set(), met = new Set(), from = Number.isFinite(since) ? since : 0, todo = [[key, from]], lost = from <= laterGone(map) && laterGone(map) > 0; let learned = false;
  while (todo.length) {
    const [now, t] = todo.pop(), l = laterOf(map, now), heard = l.find((x) => !x[2] && x[1] >= t && !met.has(x)), next = [...l.filter((x) => x[2] >= t && !met.has(x)), ...(heard ? [heard] : [])];
    if (next.some((x) => x[2])) learned = true;
    if (!heard) maybe.add(now);   // (a learned change may never have taken it along: it may have its name still)
    // (…and where it did, no later than x[2]: a change of its next name heard in between may have come before it, and then took nothing along)
    for (const x of next) { met.add(x); todo.push([x[0], x[1]]); if (x[2]) for (const y of laterOf(map, x[0])) if (!y[2] && y[1] >= x[1] && y[1] < x[2]) todo.push([x[0], y[1] + 1]); }
  }
  return learned || lost ? { maybe: [...maybe], lost } : null;
}
/** …and of what was kept under `key` at a time nobody wrote down, `by` the latest it can have been (row B-f2ad: a login last sealed then): every change of that name heard before `by` may
 *  have come before it was kept, or after: it went along with that one or with the next, and which of them is not shown. Null: no such change, so it is as if kept at `by` */
function laterDoubtBy(map, key, by) {
  const heard = laterOf(map, key).filter((x) => !x[2] && x[1] < by), all = [0, ...heard.map((x) => x[1] + 1)].map((at) => laterDoubt(map, key, at) || (heard.length ? { maybe: [laterName(map, key, at)], lost: false } : null)).filter(Boolean);
  return all.length ? { maybe: [...new Set(all.flatMap((x) => x.maybe))], lost: all.some((x) => x.lost) } : null;
}
/** THE CHANGES THEMSELVES, by the bare ids → [{ was, now, at }], the earliest first: for what was done under an id until then (src/team-people.js, src/turn-lines.js `older`). One that was learned from the records says neither when it was nor that the
 *  conversation went over at all (laterSeed), so it is not among them */
const laterMoves = (map) => Object.keys(map || {}).flatMap((k) => laterOf(map, k).filter((x) => !x[2]).map(([to, at]) => ({ was: conversationOf(k), now: conversationOf(to), at }))).filter((m) => m.was && m.now && m.was !== m.now).sort((a, b) => a.at - b.at);
/** does the list lead from `key` to `to`, by any of the changes it names, one after the other? (laterName follows the first of them alone) */
function laterReaches(map, key, to) {
  const met = new Set(), todo = [[key, 0]];
  while (todo.length) { const [now, t] = todo.pop(); if (now === to) return true; for (const x of laterOf(map, now)) if (x[1] >= t && !met.has(x)) { met.add(x); todo.push([x[0], x[1]]); } }
  return false;
}
/** …and the ids that changed before this was kept: every record says which ones its conversation was copied from (`was`), and when its session began (`at`): the change
 *  came after that, and before any later session of the old id. An old id that a session begun BEFORE it still has is an original that lives on beside its
 *  copy; one that a list still holds, where the new one is not and was not started, is a member by itself (`groups` = [{ id, sessions }]). WHEN the id changed no record says:
 *  not before its session began, and by `learned` (now), or by the first later session of the old id: that is kept beside it, and says how long nobody knows whose
 *  the old id was. No door takes it for the end of that name: the old id opened again, or an original that ran on beside its copy, and ended before this leaves no
 *  record (its file goes with its session), so what was kept under the old id by then is not shown to be the copy's (主开发 r16643). An id that the list already leads to this
 *  conversation, by whatever steps, learns nothing (this may run again: a start whose repair failed) → { map: a new one, moved } */
function laterSeed(map, records, groups = [], learned = 0) {
  const out = { ...(map || {}) }, own = new Map(), lists = groups.map((g) => ({ id: g.id, ids: new Set((Array.isArray(g.sessions) ? g.sessions : []).map(conversationOf)) })); let moved = false;
  for (const r of records) if (r && r.key) { const c = conversationOf(r.key), at = r.at || 0; if (!own.has(c) || at < own.get(c)) own.set(c, at); }
  for (const r of records) if (r && r.key && !r.borrowed) {
    const program = r.key.slice(0, r.key.indexOf(':') + 1), now = conversationOf(r.key), at = r.at || 0;
    for (const w of r.was || []) {
      const k = w.startsWith(program) ? w : program + w, c = conversationOf(k);
      if ((own.has(c) && own.get(c) <= at) || laterReaches(out, k, r.key) || lists.some((g) => g.ids.has(c) && !g.ids.has(now) && !(r.groups || []).includes(g.id))) continue;
      if (laterMove(out, k, r.key, at, own.get(c) || learned)) moved = true;
    }
  }
  laterBound(out);
  return { map: out, moved };
}
/** `keys` leave: a mark each, the stronger stands, the later time of one strength; then the bound — the oldest archive marks go
 *  first, then the oldest of an agent, a person's last → { left, moved, dropped: [mark] } (dropped: the caller says it) */
function leftWith(raw, keys, { by = 'person', at = 0 } = {}) {
  const left = leftMarks(raw), rank = LEFT_BY.indexOf(by), named = new Map(); let moved = false;
  for (const m of left) for (const k of leftNamesOf(m)) if (!named.has(k)) named.set(k, m);
  for (const k of new Set(Array.isArray(keys) ? keys : [])) {
    if (!leftKey(k) || rank < 0) continue;
    const m = named.get(k);
    if (!m) { const one = { k, by, at }; left.push(one); named.set(k, one); moved = true; continue; }
    if (LEFT_BY.indexOf(m.by) < rank || (m.by === by && at > m.at)) { m.by = by; m.at = at; moved = true; }
  }
  const dropped = [], over = (l, n) => l.slice().sort((a, b) => a.at - b.at).slice(0, Math.max(0, l.length - n));
  const drop = (l) => { for (const m of l) { left.splice(left.indexOf(m), 1); dropped.push(m); moved = true; } };
  drop(over(left.filter((m) => m.by === 'archive'), LEFT_ARCHIVED_MAX));
  for (const b of LEFT_BY) { const l = left.filter((m) => m.by === b); drop(over(l, Math.max(0, l.length - (left.length - LEFT_MAX)))); }
  return { left, moved, dropped };
}
/** `keys` come back: the marks this act may lift go → { left, moved, held: [mark] } — held = the marks it may not lift: the caller
 *  refuses by name and adds nothing. by = 'person' lifts every mark; 'agent' (an agent's own add, an automation's) none of a person's;
 *  'start' (a start of the conversation in the group, a person's or an automation's, landing once it has an id) none of a person's either, and of an
 *  agent's only what is OLDER than that start (`since`): a conversation that has a person's mark was there before its start, so that start is a RESUME,
 *  and a page that has not heard of the removal yet still names the group (主开发 r16098 (g)): adding it there again is an act of its own; 'unarchive' an archive's alone. */
function leftWithout(raw, keys, { by = 'person', since = null } = {}) {
  const left = [], held = [], names = new Set(Array.isArray(keys) ? keys : []), ids = new Set([...names].map(conversationOf).filter(Boolean)); let moved = false;
  const asked = (k) => names.has(k) || ids.has(conversationOf(k));   // by the conversation, as sameConversation reads two names
  const older = (m) => Number.isFinite(since) && m.at < since;
  const may = (m) => (by === 'person' ? true : by === 'agent' ? m.by !== 'person' : by === 'start' ? older(m) && m.by !== 'person' : by === 'unarchive' ? m.by === 'archive' : false);
  for (const m of leftMarks(raw)) {
    if (!leftNamesOf(m).some(asked)) { left.push(m); continue; }
    if (!may(m)) { held.push(m); left.push(m); continue; }
    moved = true;
    if (asked(m.k)) continue;
    const was = m.was.filter((x) => !asked(x));   // an earlier name alone is put back: the conversation of today stays out
    left.push({ k: m.k, by: m.by, at: m.at, ...(was.length ? { was } : {}) });
  }
  return { left, moved, held };
}
/** an id change: the mark of `from` names the conversation by `to`, and keeps `from` among its names (a job it made keeps that one);
 *  `webui:<id>` is nobody's name once the conversation has its own. `copyAt` (a time): `from` stays a conversation of its own — a
 *  terminal whose machine opened a new program THEN: the thread it ran before had been taken out, and what runs there now is no member
 *  either. Only what was done to that thread while this terminal ran it: a press after it was let go is that conversation's own, an
 *  archive never is this one's, and a mark `to` has itself stands → { left, moved } */
function leftRekey(raw, from, to, { copyAt = null } = {}) {
  const left = leftMarks(raw), m = left.find((x) => leftNamesOf(x).includes(from)), copy = copyAt !== null;
  if (!m || !leftKey(to) || leftNamesOf(m).includes(to)) return { left, moved: false };
  const there = left.find((x) => leftNamesOf(x).includes(to)), rank = (x) => LEFT_BY.indexOf(x.by);
  if (copy && (there || m.by === 'archive' || !(m.at <= copyAt))) return { left, moved: false };
  const strong = there && rank(there) >= rank(m) ? there : m, k = there ? there.k : to;   // two marks of one conversation become one, the stronger
  const was = [...(copy ? [] : leftNamesOf(m)), ...(there ? leftNamesOf(there) : [])].filter((x, i, l) => x !== k && !x.startsWith('webui:') && l.indexOf(x) === i).slice(-LEFT_NAMES_MAX);
  return { left: [...left.filter((x) => x !== there && (copy || x !== m)), { k, by: strong.by, at: strong.at, ...(was.length ? { was } : {}) }], moved: true };
}
/** a terminal's thread was let go at `at`: does its start's group still take the next one? Listed, or out of it by an archive (that set
 *  the old thread aside, not the terminal), or by a press made after it was let go */
function startStands({ sessions = null, left = null } = {}, key, at = null) {
  if ((Array.isArray(sessions) ? sessions : []).some((k) => sameConversation(k, key))) return true;
  const m = leftMarks(left).find((x) => leftNamesOf(x).includes(key));
  return !!m && (m.by === 'archive' || (Number.isFinite(at) && m.at > at));
}
/** the archive list as it is now (`has(name)`): an archive's mark of a conversation it does not hold any more goes → { left, moved } */
function leftUnarchived(raw, has) {
  const back = leftMarks(raw).filter((m) => m.by === 'archive' && !leftNamesOf(m).some((k) => has(k) || has(conversationOf(k)))).map((m) => m.k);
  return back.length ? leftWithout(raw, back, { by: 'unarchive' }) : { left: leftMarks(raw), moved: false };
}
/** WHO IS ASKED ABOUT: a fork that has no id of its own yet is asked for by its source's name (a borrowed one: src/claude-lock-capture.js
 *  liveForkPending). `own` = its live session's name, `webui:<id>`: where the group's list or its marks hold that one, somebody decided about
 *  the fork itself, and that decides. Else it has its source's PLACE on the list, never its source's MARK: whoever took the source out decided
 *  about the source, and the fork is a conversation of its own, in by its own start and folder. The store and the page ask the same.
 *  → { names: whom the list may hold, marks: whose marks count } */
const askedAs = (g, keys, own) => { if (!own) return { names: keys, marks: keys }; const itself = g.sessions.has(own) || g.left.has(own); return { names: itself ? [own] : keys, marks: itself ? [own] : [] }; };
/** THE PAGE: a conversation's live session id — a row says it as webuiId, the roster's raw live sessions (three pickers judge those) as id; '' for a
 *  stopped one, and for a name */
const liveIdOf = (s) => (s && typeof s === 'object' ? s.webuiId || (typeof s.id === 'string' && s.id.startsWith('sess-') ? s.id : '') : '');
/** → Map name → by: every name of whoever was taken out (the membership index's look-up) */
function leftIndex(raw) { const out = new Map(); for (const m of leftMarks(raw)) for (const k of leftNamesOf(m)) if (!out.has(k) || LEFT_BY.indexOf(out.get(k)) < LEFT_BY.indexOf(m.by)) out.set(k, m.by); return out; }
/** → [name]: whoever a folder does not bring back — what a page is told (the store's rows and the page's own copy alike) */
function leftOutOf(raw) { if (Array.isArray(raw) && raw.every((k) => typeof k === 'string')) return raw.filter(leftKey); return [...leftIndex(raw)].filter(([, by]) => !LEFT_START_ONLY.has(by)).map(([k]) => k); }
/** THE ONE VERDICT, asked by the store's index, by its walk and by the page (`started`: earlyFact's, while it has no id): `listed` — on the group's list;
 *  `left` — who took it out (null: nobody); `started` — the group is one it was started in; `inFolder()` — a folder row finds it */
function memberVerdict({ listed = false, left = null, started = false, inFolder = null } = {}) {
  if (listed) return true;
  if (left && !LEFT_START_ONLY.has(left)) return false;
  if (started && !left) return true;
  return typeof inFolder === 'function' && !!inFolder();
}

/** «IS THIS CONVERSATION OF THIS GROUP?» — THE ONE QUESTION (主开发 r15951: its name stays), asked by the store's index and by its walk alike, and by
 *  whoever needs the answer for a group the two leave out (an archived one). `g` = { id, sessions: Set of names, left: leftIndex's Map, dirs: () =>
 *  memberFolders' rows }; the ask = { keys: the names the conversation is known by, own: its live session's name while its id is a borrowed one
 *  (askedAs), started: Set of the groups it was started in, cwds: its folders, hostId: its machine }. PURE */
function isMemberOf(g, ask = {}) {
  const { keys = [], own = null, started = null, cwds = [], hostId = null } = ask;
  const { names, marks } = askedAs(g, g.team && own ? [own] : keys, own);   // (row B-5418: a fork of a team's member that still shows its source's name has not its source's place: what is shared in a team is its members' alone)
  let left = null; if (g.left.size) for (const k of marks) { const by = g.left.get(k); if (by && LEFT_BY.indexOf(by) > LEFT_BY.indexOf(left)) left = by; }   // the strongest of its names' marks
  return memberVerdict({ listed: names.some((k) => g.sessions.has(k)), left, started: !!started && started.has(g.id),
    inFolder: () => !g.team && cwds.length > 0 && g.dirs().some((f) => folderOnHost(f, hostId) && cwds.some((c) => insideFolder(c, f))) && !(typeof g.below === 'function' ? g.below() : []).some((b) => isMemberOf(b, ask)) });   // `below` (row B-5418): the living teams under this group. Whoever is of one belongs here by that team, and not by its folder besides: what is kept from it in the team would reach it so
}

// ── THE LISTS WRITTEN BEFORE THIS (row B-34bd, 主开发 r15938): the one-shot repair, PURE (src/server/migrations.js 2026-12-task-group-member-names)
/** a bare id → its one name, or null: the session record that has it (`records`), a full name any group holds for it, and the ids Claude Code mints
 *  (a UUID of the first five versions: no other program had an id here while bare ones were written — the old session groups) */
const CLAUDE_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const claudeName = (id) => (CLAUDE_ID.test(id) ? `claude:${id}` : null);
function bareNamer(groups, records) {
  const by = new Map(), add = (k) => { const id = conversationOf(k); if (leftKey(k) && !k.startsWith('webui:') && !id.startsWith('sess-') && !by.has(id)) by.set(id, k); };
  for (const r of Array.isArray(records) ? records : []) if (r && r.key) add(r.key);
  for (const t of Array.isArray(groups) ? groups : []) if (t && typeof t === 'object') for (const k of [...(Array.isArray(t.sessions) ? t.sessions : []), ...leftIndex(t.left).keys()]) if (typeof k === 'string' && k.includes(':')) add(k);
  for (const r of Array.isArray(records) ? records : []) if (r && r.key && !r.borrowed) for (const w of r.was || []) add(w.includes(':') ? w : r.key.slice(0, r.key.indexOf(':') + 1) + w);   // an id it had before: the same program's
  return (id) => by.get(id) || claudeName(id);
}
/** A list took every entry as its writer spelled it. After the repair it says what the BOARD showed before it, and nobody the board showed as out comes in:
 *    a bare id            the board counted it in, the hub never did → its one name
 *    `<program>:sess-…`   written by a press on a conversation that had no id yet; the board counted it in until the id came → `webui:sess-…` while its
 *                         record still has none (it moves with the id then); one whose record has an id showed nobody → it goes (`gone`, kept aside),
 *                         and so does a `webui:sess-…` whose record has an id of its own: that name is nobody's any more
 *    what nobody can name stays as it was written; two spellings of one conversation become one
 *  …and whoever was STARTED in the group, has an id, and is not on its list was shown out, while every reader on the hub counted it in: out of its start
 *  from now on (a mark `update`). ONE EXCEPTION: the list still holds it by an EARLIER id, one its own record says it was copied from (`was`: a resume gave it a
 *  new id before the lists followed one). Nobody took that one out: it is listed by the id it has, beside the old entry. And a job's owner is
 *  judged, and marked, by the name its conversation has now (`later`): a job keeps the id its owner had. `owed` = the ids of the running ones whose start's own add is still to come
 *  (an id that landed while the records were read): that add decides, no mark is written before it.
 *  `records` = [{ id: 'sess-…' | null, key: '<program>:<its own id>' | null, at: when its session began, bare: a conversation's id alone (a job's owner; `at` its session's), borrowed: a fork that still has
 *  its source's id, was: [earlier id], groups: [id] }]; `later` = laterSeed's map → { sessions, left, dropped, moved, named, gone: [entry], unnamed: [entry], out: [name], followed: [name] } */
function repairedMembers({ id = '', sessions = null, left = null } = {}, { records = [], nameOf = () => null, at = 0, owed = null, later = null } = {}) {
  const byId = new Map(); for (const r of records) if (r && r.id) byId.set(r.id, r);
  const marked = leftIndex(left), out = [], gone = [], unnamed = []; let named = 0;
  for (const k of Array.isArray(sessions) ? sessions : []) {
    const v = String(k == null ? '' : k), c = conversationOf(v); let name = v;
    if (c.startsWith('sess-')) {
      const r = byId.get(c), early = v.startsWith('webui:');
      if (r && (early ? r.key && !r.borrowed : r.key || r.borrowed)) { gone.push(v); continue; }
      if (r) name = `webui:${c}`;
    } else if (!v.includes(':')) name = nameOf(v) || v;
    if (name === v) { if (!leftKey(v) || (c.startsWith('sess-') && !v.startsWith('webui:'))) unnamed.push(v); }
    else if (marked.has(name)) { gone.push(v); continue; }   // taken out by its name: an older spelling brings nobody back
    else named++;
    if (name && !out.includes(name)) out.push(name);
  }
  const shownOut = new Set(), followed = new Set(), ids = new Set(out.map(conversationOf)), markedIds = new Set([...marked.keys()].map(conversationOf));
  const startedHere = (r, bare) => r && !r.borrowed && !!r.bare === bare && (r.key || r.bare) && Array.isArray(r.groups) && r.groups.includes(id), waits = (c) => !!(owed && owed.has(c));
  for (const r of records) if (startedHere(r, false)) { const c = conversationOf(r.key); if (!ids.has(c) && !markedIds.has(c) && !waits(c)) ((r.was || []).some((w) => ids.has(w)) ? followed : shownOut).add(r.key); }
  const here = new Set([...ids, ...[...followed].map(conversationOf), ...markedIds]);
  for (const r of records) if (startedHere(r, true)) { const key = laterName(later, nameOf(r.bare) || `claude:${r.bare}`, r.at), c = conversationOf(key); if (!here.has(c) && !waits(c)) shownOut.add(key); }
  for (const k of followed) { out.push(k); shownOut.delete(k); }
  const m = leftWith(left, [...shownOut], { by: 'update', at });
  return { sessions: out, left: m.left, dropped: m.dropped, marks: m.moved, moved: m.moved || named > 0 || gone.length > 0 || out.length !== (Array.isArray(sessions) ? sessions.length : 0), named, gone, unnamed, out: [...shownOut], followed: [...followed] };
}
/** …what a repair did, over the groups' answers → { groups: how many changed, named, gone, unnamed, out, followed } */
function repairCounts(list) {
  const n = { groups: 0, named: 0, gone: 0, unnamed: 0, out: 0, followed: 0 };
  for (const r of list) { if (r.moved) n.groups++; n.named += r.named; for (const k of ['gone', 'unnamed', 'out', 'followed']) n[k] += r[k].length; }
  return n;
}

const HOST_ROW = /^([^:/\s]+)::(\/.*)$/;   // host::/path — a folder on another machine (task-context's HOST_RE: one spelling)
/** B-06de — THE FOLDER ROWS FOR MEMBERSHIP, machine-scoped (the row's own words: «Task Group folder rows match conversations of
 *  their own machine only»): every 'discover' row of `rows` with its resolution `res[i]` (task-context resolveRows) that names a
 *  folder → {path, recursive: true, host} — host null for the hub's own row; for `host::/path` (resolved `kind: 'remote'`) that
 *  machine's id and the path as written there. A file never; a folder once per machine. */
function memberFolders(rows, res) {
  const out = [];
  (Array.isArray(rows) ? rows : []).forEach((r, i) => {
    const x = Array.isArray(res) ? res[i] : null;
    if (!r || r.ref || !Array.isArray(r.tags) || !r.tags.includes('discover') || !x || typeof x.abs !== 'string' || !x.abs || x.kind === 'file') return;
    const hm = HOST_ROW.exec(x.abs);
    if (x.kind === 'remote' && !hm) return;
    const host = hm ? String(x.host || hm[1]) : null, p = hm ? (hm[2].replace(/\/{2,}/g, '/').replace(/\/+$/, '') || '/') : x.abs;   // the path as written there, its doubled / trailing slashes folded
    if (!out.some((o) => o.path === p && o.host === host)) out.push({ path: p, recursive: true, host });
  });
  return out;
}
/** B-06de — does folder row `f` belong to the machine a conversation runs on (`host`: its host / hostId — none / 'local' is the
 *  hub)? A row with no host is the hub's: only the hub's conversations; `R::/x` only machine R's. */
function folderOnHost(f, host) {
  const h = f && f.host != null && f.host !== '' ? String(f.host) : null;
  return h === null ? !onOtherMachine(host) : onOtherMachine(host) && String(host) === h;
}

/** B-06de — is `p` a machine's WHOLE disk (`/`, `/.`, `h1::/`, `h1::/./`)? Such a folder row gathers nothing (folderOf trims «/» to
 *  nothing), and gathering every conversation of a machine would put all of them under the group's grants: never a discover row.
 *  Linear — each repeat takes ONE slash (a `(\/+…)+` shape backtracked exponentially on a long run of slashes). */
const ROOT_ROW = /^(?:[^:/\s]+::)?(?:\/\.?)+$/;
function isRootRow(p) { return ROOT_ROW.test(String(p == null ? '' : p).trim()); }

/** how many Task Groups may stand above one (the store refuses more: src/task-groups.js; the page offers no more: src/lib/group-picker.js) */
const PARENTS_MOST = 8;

module.exports = { PARENTS_MOST, folderOf, insideFolder, onOtherMachine, membershipCwds, keepRealCwds, birthBindVerdict, birthBindOwed, birthBindKept, birthBindWithout, startAnswer, begunNotKept, startBack, startCarried, startGoesOn, startFact, startGroupsOf, earlyFact, membersWithout, memberFolders, folderOnHost, isRootRow,
  LEFT_MAX, LEFT_ARCHIVED_MAX, LEFT_NAMES_MAX, LATER_MAX, leftKey, leftMarks, leftNamesOf, laterMove, laterBound, laterName, laterMoves, laterSince, laterSpelled, laterCalled, laterBehind, laterDoubt, laterDoubtBy, laterSeed, ownerSince, ownerIds, ownerUntil, ownerBorn, jobNames, jobRenamed, standsSince, heldFor, noticeNames, leftWith, leftWithout, leftRekey, leftIndex, leftOutOf, memberVerdict,
  conversationOf, sameConversation, memberNames, startStands, startAskedAt, leftUnarchived, askedAs, liveIdOf, isMemberOf, bareNamer, claudeName, repairedMembers, repairCounts };
