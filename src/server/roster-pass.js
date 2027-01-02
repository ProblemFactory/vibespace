'use strict';
// ONE ROSTER PER PASS (lane roster-per-pass, 2026-11-11; the owner's hub held its main thread 85–93 % of the time: one
// list() of the owner's 358 pair groups built the WHOLE live roster — every live conversation × its Task Groups — 1 432 times,
// 280–410 ms, and announce() lists on every post / marker / create / rename). The live roster is built HERE, and every
// reader of the channels side shares it:
//   · `read()` hands out the roster: a fresh ARRAY of FROZEN entries (each entry and its `groups` frozen — no reader can
//     change another's; `reachability` is the session's own override — a string or null, a value, so freezing loses nothing). `sessionOf(cid)`
//     is the roster's index (a Map by cid, the first entry of a cid as `find` answered).
//   · THE MEMO IS NEVER THE ANSWER WHEN SOMETHING THE ROSTER READS HAS CHANGED SINCE IT WAS BUILT: every read checks the
//     FINGERPRINT — exactly the session fields the builder reads (the map's ids and order, the addressable id, the status
//     key, the name, the cwd, the initial groups, whether they count (row B-16eb), the reachability) and the Task Groups' change counter (TaskGroupManager
//     rev(): every save and notify moves it) — a few µs over the live conversations, against a build's Task-Group walk per
//     conversation. A write is seen by the very next read — before any broadcast, inside one synchronous run, in a
//     continuation queued before the write.
//   · `pass(fn)`: a synchronous pass (list, listFor, announce, noteRoster) checks ONCE at its start and reads that one
//     roster throughout — nothing inside a synchronous pass writes a session or a Task Group.
//   · ITS LIFE ENDS at the end of the synchronous run that built it (a queued microtask), and at `invalidate()` (the
//     session list's notify point, the Task Groups' change) — so a fact the fingerprint does not cover (a folder's realpath
//     the Task Groups resolve) is never older than the run that read it.
//   · A builder that throws is not kept: the throw reaches the reader exactly as before.
// `builds()` counts the builds (the drill's counting roster).

const { stillReading, markReading } = require('../grant-model.js');   // PURE (row B-96a4)
const { startWord } = require('../claude-lock-capture.js');
/** the names a live conversation had within the last day (`_calledBefore`: src/server/called.js writes them), for whoever writes to it by one of them */
const namesBefore = (s, now = Date.now()) => ((s && s._calledBefore) || []).filter((x) => x.until > now && x.name !== s.name).map((x) => x.name);

/** The live roster of the session map (moved from server.js `liveSessions`, unchanged): every addressable conversation, its
 *  Task Groups, its webui id and reachability — and the FINGERPRINT of what it reads. */
/** row B-96a4 — A LIVE CONVERSATION'S GROUP IDS AS THE GRANT DOORS TAKE THEM, for the roster and the agent routes (one line, both): the store's
 *  memberIds — its archived groups ride it, marked (grant-model), and its `unread` flag. A stand-in store of a suite holds records alone. */
const groupIdsFor = (tasks, a) => (typeof tasks.memberIds === 'function' ? tasks.memberIds(a) : ((gs) => Object.assign(gs.map((g) => g.id), gs.unread ? { unread: true } : {}))(tasks.groupsForSession(a) || []));

/** row B-16eb — …AND BY WHICH OF THEM ANOTHER MAY REACH IN: while it is still being asked whether a window's start began the conversation it shows, a group that holds it by that start alone (`asking`)
 *  lets nobody of the group reach it: refused, asked again a moment later. What it is told and may do itself goes on (`groups`). It stands here as one still being read (grant-model's mark, row B-96a4):
 *  it joins nobody and shows nobody, and a row that leaves it out refuses as not known yet (one that leaves out a group above it refuses too): dropped from the list, that row would let in whom the answer may leave out.
 *  «Not known yet» is the model's inner word: the one who asks reads the door's one sentence for everybody who is not reached, never «ask again» (主开发 r16918) */
const reachedIn = (ids) => (Array.isArray(ids.asking) ? ids.map((g) => (ids.asking.includes(g) ? markReading(g) : g)) : [...ids]);

/** row B-5418 — WHERE THIS CONVERSATION SPEAKS FOR A TEAM THAT IT LEADS, for the roster and the agent routes: the Task Groups the team stands in (the store's speaksIn). A store that cannot say, or a suite's stand-in: nowhere */
const speaksInFor = (tasks, key) => { try { return key && typeof tasks.speaksIn === 'function' ? tasks.speaksIn(key) : []; } catch { return []; } };

function sessionRoster({ sessions, tasks, addressableId, statusKey }) {
  const heads = () => {
    const out = [];
    for (const [id, s] of sessions()) {
      // verify r5 (channel-withdraw): a BORROWED id (a pending fork) is nobody's address — listed under its parent's id it
      // let a third session mint the pair under the parent and bill it; ONE predicate with agent-routes' _msgEndpoints
      const cid = addressableId(s);
      if (!cid) continue;
      out.push([id, s, cid]);
    }
    return out;
  };
  // B-43bc (the B-55dc residual): an entry whose Task Groups answer is STILL BEING READ (the drawing door's `unread`) says so —
  // `groupsUnread: true`, set only then (a read entry is byte-identical to before) — so the channels readers can wait for the
  // read (readUnread below) instead of judging «not a member» on it and dropping a delivery
  // row B-96a4: `groupsReading: true` = one group's folder, archived or living, is what is still being read: every row but one that leaves out that
  // group is judged as ever, and a delivery such a row held back is kept the same way
  const build = () => heads().map(([id, s, cid]) => {
    let groups = [], unread = false, inherited = [], into = null;
    try { const ids = groupIdsFor(tasks(), { sessionKey: statusKey(s, id), cwd: s.cwd, hostId: s.host || null, initialGroupId: s._initialGroupId, initialGroupIds: s._initialGroupIds }); groups = [...ids]; unread = !!ids.unread; if (ids.asking) into = reachedIn(ids); } catch { unread = true; }   // B-a64a's follow (主开发 r9318 (3)): a groups read that THROWS is unread, never «in no group» (the API prune ends shapes on a known none)
    // lane lg-group-parents U3c: the ancestors of those groups (the ONE reader) — the channel doors' lineage; `groups` stays own
    // (msg-acl's «the same group» reads own groups only, `groupsIn` where there is one, and nothing above ever SHOWS a member — rule ④; a row of who sees the group that leaves out one above leaves the member out: row B-96a4)
    try { const tk = tasks(); inherited = tk && typeof tk.grantGroupsOf === 'function' ? tk.grantGroupsOf(groups).inherited : []; } catch { inherited = null; }   // the restack's cure: a read that throws is UNKNOWN (null ⇒ groupsUnreadable downstream), never «no parents»
    const speaks = speaksInFor(tasks(), cid);
    const was = namesBefore(s); return { cid, name: s.name || null, groups, ...(into ? { groupsIn: into } : {}), inherited, ...(speaks.length ? { speaksIn: speaks } : {}), webuiId: id, reachability: s._msgReachability || null, ...(was.length ? { was } : {}), ...(unread ? { groupsUnread: true } : {}), ...(stillReading(groups) ? { groupsReading: true } : {}) };
  });
  /** B-43bc — THE DECIDING DOOR FOR THE ROSTER: before a channels delivery judges a member (a wake, a recall note, a reaction
   *  digest), the live conversations (`cids`, or all) whose membership facts were never read are READ — the Task Groups'
   *  bounded `membershipRead` (off the loop; a mount that does not answer passes its bound). → how many reads were waited
   *  for (0: nothing to read — the caller goes straight on). The caller invalidates the roster when one was. */
  const readUnread = async (cids = null) => {
    const want = Array.isArray(cids) ? new Set(cids.map(String)) : null;
    let tk = null; try { tk = tasks(); } catch { tk = null; }
    if (!tk || typeof tk.membershipRead !== 'function') return 0;
    const waits = [];
    for (const [id, s, cid] of heads()) {
      if (want && !want.has(String(cid))) continue;
      let p = null;
      try { p = tk.membershipRead({ sessionKey: statusKey(s, id), cwd: s.cwd, hostId: s.host || null, initialGroupId: s._initialGroupId, initialGroupIds: s._initialGroupIds }); } catch { p = null; }
      if (p) waits.push(Promise.resolve(p).catch(() => false));
    }
    if (!waits.length) return 0;
    await Promise.all(waits);
    return waits.length;
  };
  const fingerprint = () => {
    let t = 0;
    try { const tk = tasks(); t = tk && typeof tk.rev === 'function' ? tk.rev() : 0; } catch { t = 0; }
    let fp = String(t);
    for (const [id, s, cid] of heads()) {
      fp += '\n' + JSON.stringify([id, cid, statusKey(s, id), s.name || null, namesBefore(s), s.cwd == null ? null : s.cwd, startWord(s), s._initialGroupId == null ? null : s._initialGroupId, s._initialGroupIds || null, s._msgReachability || null]);
    }
    return fp;
  };
  /** row B-5418: the living team a conversation is of (one at the most), or null; a store that cannot say: null */
  const teamOf = (cid) => { try { const tk = tasks(); return (tk && typeof tk.teamsWith === 'function' && tk.teamsWith(cid)[0]) || null; } catch { return null; } };
  return { build, fingerprint, readUnread, teamOf };
}

function createRosterPass(build, { fingerprint = null } = {}) {
  let memo = null;     // { list, byCid, fp }
  let pinned = null;   // the roster of the synchronous pass in progress
  let builds = 0;
  const freeze = (e) => {
    if (!e || typeof e !== 'object') return e;
    if (Array.isArray(e.speaksIn)) Object.freeze(e.speaksIn);
    if (Array.isArray(e.groups)) Object.freeze(e.groups);
    if (Array.isArray(e.inherited)) Object.freeze(e.inherited);   // lane lg-group-parents U3c
    if (Array.isArray(e.groupsIn)) Object.freeze(e.groupsIn);
    return Object.freeze(e);
  };
  const load = () => {
    if (pinned) return pinned;
    const fp = typeof fingerprint === 'function' ? fingerprint() : null;
    if (memo && memo.fp === fp && fp !== null) return memo;
    builds++;
    const list = build() || [];
    const mine = { list: (Array.isArray(list) ? list : []).map(freeze), byCid: null, fp };
    memo = mine;
    queueMicrotask(() => { if (memo === mine) memo = null; }); // the end of THIS synchronous run
    return mine;
  };
  const read = () => load().list.slice();
  const sessionOf = (cid) => {
    const m = load();
    if (!m.byCid) { m.byCid = new Map(); for (const s of m.list) if (s && s.cid && !m.byCid.has(s.cid)) m.byCid.set(s.cid, s); }
    return m.byCid.get(cid) || null;
  };
  /** A synchronous pass reads ONE roster: checked once at its start. Nested passes share the outer one. */
  const pass = (fn) => {
    if (pinned) return fn();
    pinned = load();
    try { return fn(); } finally { pinned = null; }
  };
  const invalidate = () => { memo = null; };
  read.sessionOf = sessionOf;
  read.pass = pass;
  return { read, sessionOf, pass, invalidate, builds: () => builds };
}

module.exports = { namesBefore, createRosterPass, sessionRoster, groupIdsFor, reachedIn, speaksInFor };
