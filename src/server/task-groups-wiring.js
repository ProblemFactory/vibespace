'use strict';
// THE TASK GROUPS' WIRING — everything server.js did for Task Groups, MOVED WHOLE out of it by the «make room» unit
// (主开发 2026-11-17 22:33Z: the next train carries every taken unit at once and server.js sat 14 lines under its line cap;
// «the cap means code moves out»). NO BEHAVIOUR CHANGE: server.js calls these three at the block's three OLD places, so the
// start-up effects keep their order (the sysinfo and incident wiring between them stays in server.js); the names other code
// reads (tasks, taskFanout, convOps, scheduleCtxSync, remoteCtxBaseFor) stay server.js names, bound where they were bound;
// every require runs inside its call — and where it ran, but ONE: require('../ctx-sync') loads two requires later than it
// did (server.js keeps src/machine-probes and src/rate-limit-capture.js at their place, just before the ctxSync call), and
// that is inert: none of the three runs code at load beyond requires already loaded (fs, path, crypto, mount-door,
// cli-caps). A name server.js defines LATER is handed in as a getter, so a call made before it exists throws where it
// threw — inside the same try.
//   createStore  — the store (src/task-groups.js TaskGroupManager; data/task-groups.json is AUTHORITATIVE) with its onChange
//                  re-judges, and THE broadcast (src/server/task-fanout.js)            (server.js 2.369.407 lines 660–687)
//   mountRoutes  — /api/tasks … (list · create · patch · delete · bind / unbind · progress · export / import) and the
//                  Context table's routes (src/server/task-context-routes.js)            (734–783)
//   ctxSync      — the remote context-folder auto-sync, its 60 s timer and the path translation  (785–792, 795–863)
//   followIdChange — row B-9bf6's group half: THE ONE hook of an adopted id change (createStore installs it: the Task Groups' keys, the
//                  grants, the status record, the To-do items, under one verdict; one journal line a change)

/** row B-34bd, what the store asks of the live sessions: `liveNames()` — the ONE name a list holds a live conversation by, whatever a page or an agent
 *  called it (by its live session's id, by its own); `borrowedNameOf(startGroups)` — whose start list an ask brought, where that is a fork that has
 *  no id of its own yet (it is asked for by its source's name); `startsOwed()` — the ids of those whose start's own add into its groups is still to come;
 *  row B-16eb: `startOf(startGroups)` — what is known of whether that session's start began the conversation it shows (claude-lock-capture's words), `startAsk` — the promise of the answer */
function memberNames(activeSessions, sessionStatusKey) {
  const { liveForkPending, memberNameOf, startWord, begunWord } = require('../claude-lock-capture.js'), whose = new WeakMap();   // a start list → its session's id: asked at every question about a live conversation
  const sessionOf = (into) => {
    const was = activeSessions.get(whose.get(into)); if (was && was._initialGroupIds === into) return whose.get(into);
    for (const [id, s] of activeSessions) if (s && s._initialGroupIds === into) { whose.set(into, id); return id; }
    return null;
  };
  return {
    liveNames: () => { const m = new Map(); for (const [id, s] of activeSessions) { const own = liveForkPending(s) ? null : s.backendSessionId || s.claudeSessionId; if (own && !m.has(own)) m.set(own, sessionStatusKey(s, id)); m.set(id, memberNameOf(s, id, sessionStatusKey)); } return m; },
    startsOwed: () => { const owed = new Set(); for (const s of activeSessions.values()) if (s && s._birthBind && !liveForkPending(s) && (s.backendSessionId || s.claudeSessionId)) owed.add(s.backendSessionId || s.claudeSessionId); return owed; },
    borrowedNameOf: (into) => { const id = sessionOf(into); return id !== null && liveForkPending(activeSessions.get(id)) ? `webui:${id}` : null; },
    isNobody: (key) => !!(activeSessions.get(key.slice('webui:'.length)) || {})._nobody,   // row B-0848
    startOf: (into) => { const id = sessionOf(into), s = id === null ? null : activeSessions.get(id); return s ? { name: `webui:${id}`, is: startWord(s), begun: () => begunWord(s) } : null; },
    startAsk: (into) => { const id = sessionOf(into); return id === null ? null : require('./conversation-ops.js').startAsked(id, activeSessions.get(id)); },
  };
}

/** row B-34bd, THE ONE WORD ON A CONVERSATION THAT HAS NO ID OF ITS OWN YET (task-membership earlyFact), asked by BOTH lists of the live conversations: the one
 *  every page is sent (server.js activeSessionsPayload) and GET /api/active, which a page reads as it puts its windows back (主开发 r16098 (2): without it
 *  there a stopped source's window took its waiting fork, and what was typed as a reply to the source began a turn in the fork). `page` false: the caller
 *  is no person's page (a credential): it is told that a fork waits, never the groups a start named. → earlyFact's answer, undefined where there is none */
function earlyIn(tasks) {
  const { liveForkPending, startWord } = require('../claude-lock-capture.js'), { earlyFact } = require('../task-membership.js');
  return (s, id, { page = true } = {}) => { if (s && s._nobody) return page ? { fork: false, started: [] } : undefined;   // row B-0848: a terminal that is nobody has no id either: its row goes by the window's name, and the groups of its start are not its
    const e = earlyFact(s, liveForkPending(s), (g) => startWord(s) === 'older' || tasks.outOfStart(g, `webui:${id}`)); return !e ? undefined : page ? e : e.fork ? { fork: true } : undefined; };
}

/** row B-0848, THE ONE WORD ON A TERMINAL WHOSE PROGRAM WENT ON WITH ANOTHER CONVERSATION (src/window-standing.js), as both lists say it: `standing` while it is nobody, `wentOn` once it has let one go.
 *  A credential is told neither: that such a terminal names no conversation is all it reads */
function standingIn(tasks) {
  const { standingShown, wentOn } = require('../window-standing.js');
  return { standingOf: (s, { page = true } = {}) => (page && standingShown(s)) || undefined, wentOnOf: (s, { page = true } = {}) => (page && wentOn(s, (name) => tasks.listing(name))) || undefined };
}

/** row B-16eb, THE ONE WORD ON A CONVERSATION THAT HAS ITS ID (or is known older before it shows one), WHERE ITS WINDOW'S START WAS NOT PLAINLY ITS OWN (task-membership startFact), asked by both lists as earlyIn is: it is still being asked (the
 *  page counts the start as the hub does), it is older than the window (the board says where it was started, and that it was not added), or nothing can tell. A credential is told none of it. */
function startIn(tasks, sessionStatusKey) {
  const { begunWord, startWord, addressableId, begunNotOf } = require('../claude-lock-capture.js'), { startFact } = require('../task-membership.js');
  return (s, id, { page = true } = {}) => {
    if (!page || !s || !(addressableId(s) || begunNotOf(s))) return undefined;   // (no id yet: nothing to say, but for one known older by a flag of its start)
    const name = `webui:${id}`, early = tasks.earlyGroups(name), word = early.length && startWord(s) === 'none' ? begunWord(s) : startWord(s); if (word === 'none' || word === 'own') return undefined;
    const key = sessionStatusKey(s, id);
    let into = null; const inIt = (g) => { if (!into) into = new Set((tasks.groupsForSession({ sessionKey: key, cwd: s.cwd, hostId: s.host || null }) || []).map((t) => t.id)); return into.has(g); };   // …by its list or a folder: asked without its start
    return startFact(s, word, { early, late: require('./conversation-ops.js').startLate(s),
      keep: (g) => !tasks.startSilent(g, key) && (word === 'cannot' || !inIt(g)) }) || undefined;
  };
}

/** the book of decisions (src/server/trail.js), by the store of the grants this hub has: a changed name is one line of it, whoever hears of it first */
const bookOf = (g = require('./grants-store.js').store()) => (g && g.trail) || require('./trail.js').NONE;
/** row B-34bd: a session of another machine is back under a new live name (boot-restore onReadopted): what was done to it before it had an id of its own follows
 *  it, once the groups are read: at the lift of a hold among the id changes, first, so that no listener judges it by its new name before its membership has it */
const readoptedIn = (tasks) => (was, id) => { bookOf().renamed(`webui:${was}`, `webui:${id}`, { rule: 'window-went-on' }); tasks.whenWhole((untold) => { const r = tasks.rekeyConversation(`webui:${was}`, `webui:${id}`); if (!untold) r.tell(); }, { first: true }); };

/** row B-34bd: A JOB'S OWNER as the doors ask it (groups-hold ownerNow) → the bare id its conversation has now, or null. While the store is held unread what an old id
 *  became is not known from it (it reads EMPTY then, and the old id would be lent as it is): the list of the changed ids is asked, which had each change first (row B-aaf5: task-groups ownersListed). Nor is it
 *  known while the start's repair still learns the ids that changed under an earlier version (主开发 r16889: the old id, opened again since, would be lent for the one that went on). Where nobody can say it,
 *  sure is the very live session the job was made in, by its name here and its beginning, while it still carries that id; any other job's owner is not known, and the doors say so (ownerUnread).
 *  `all([{ cid, owner }])`: of a whole list, in one ask */
function ownerIn(tasks, activeSessions) {
  const { addressableId } = require('../claude-lock-capture.js'), { ownerSince } = require('../task-membership.js');
  const inItsWindow = (cid, owner) => {
    const s = owner && owner.sessionId && owner.sessionCreatedAt ? activeSessions.get(owner.sessionId) : null;
    return s && require('../window-standing.js').windowSince(s) === Number(owner.sessionCreatedAt) && addressableId(s) === cid ? cid : null;
  };
  const all = (list) => {
    const asks = list.map(({ cid, owner }) => ({ id: cid, at: ownerSince(owner) })), now = tasks.isRepairing() ? null : tasks.isHeldUnread() ? tasks.ownersListed(asks) : tasks.ownersNow(asks);
    return list.map(({ cid, owner }, i) => (now && now[i] ? now[i].id : inItsWindow(cid, owner)));
  };
  return Object.assign((cid, owner) => {
    if (!tasks.isHeldUnread() && !tasks.isRepairing()) return tasks.ownerIdNow(cid, owner);
    return all([{ cid, owner }])[0];
  }, { all });
}

/** → { tasks, taskFanout, earlyOf, startOf, standingOf, wentOnOf } — `exitProxy`, `channelsWiring`, `sessionStatus`, `mounts` are getters (server.js defines them later) */
function createStore({ app, wss, WS_OPEN, activeSessions, grants, persistenceRouter, serverSetting, sessionStatusKey, dataDir, exitProxy, channelsWiring, sessionStatus, mounts, userTodos = () => null, hosts = () => null }) {
  // ── Task Groups (岗位; task system — docs/design-task-system.md + refactor) ──
  // data/task-groups.json is AUTHORITATIVE for everything the board renders (the
  // store migrates the legacy data/tasks.json forward once). The one-time legacy
  // Groups migration (sessionGroups/groupFolders) runs in the constructor.
  const { TaskGroupManager } = require('../task-groups');
  const { memberNameOf } = require('../claude-lock-capture.js');
  const tasks = new TaskGroupManager({
    dataDir: dataDir, grants, // lane grants-unify: a group's outside visibility is its row of the ONE grants store
    readUserState: () => persistenceRouter.readUserState(),
    getSetting: (k) => serverSetting(k), isPathShadowed: (p, step) => { try { const s = mounts().shadowedBy(p, step); if (s) return s; } catch { } try { return require('../machine-mounts.js').pullShadowOf(p, { writer: true }); } catch { return null; } }, mirrorFs: () => app.locals.safeFs || null, isLiveKey: (k) => { for (const [id, s] of activeSessions) { const sk = memberNameOf(s, id, sessionStatusKey); if (sk === k || sk.endsWith(':' + k)) return true; } return false; }, // lane cli-call-timeouts: TASK.md is mirrored through SafeFs, off the store write; lane task-group-fanout: an archived conversation still RUNNING keeps its groups until it ends
    ...memberNames(activeSessions, sessionStatusKey),
    onChange: (ch) => {
      try { taskFanout.note(ch && ch.ids); } catch { } // lane task-group-fanout: THE broadcast = a coalesced DELTA of the groups this write named (src/server/task-fanout.js); the store never travels whole (GET /api/tasks only)
      try { exitProxy().rejudgeAll('task-groups'); } catch { } try { channelsWiring().rosterChanged(); } catch { } /* lane roster-per-pass: the live roster's Task Groups half moved */ // verify-r2: a group change is a revoke too — open exit connections judged NOW (exitProxy is built later: a boot-time change is a caught TDZ)
      try { require('./groups-hold.js').noteChange(); } catch { }   // the follow-owed unit: the read that lifts a hold runs what waited for it (a group's browser cap)
      try { const T = require('./team-tasks.js').current(); if (T) T.sweep(); } catch (e) { console.warn(`[team] what the members have to do was not looked at anew (${(e && (e.code || e.name)) || 'an error'})`); }   // whoever left a team leaves what it had in hand
      try { require('./team-at-once.js').current()?.moved(); require('./team-day.js').current()?.moved(); require('./team-pay.js').current()?.moved(); } catch { }   // …and how many may be at work there, and who counts
      try { require('./member-holds.js').looked(); } catch { }   // who is on hold in a team hangs on who is in it, and who leads it
      try { userTodos().teamsMoved(); } catch { }   // row B-5418: a card that names a team's lead says who that is by now (For you is built later than this store: a change at the start is a caught TDZ, and no page has the list yet)
      // identity verify r4 (2026-09-28): a Task Group change re-judges every browser lease a list admits THROUGH a Task
      // Group — a conversation removed from the group (or whose group is deleted) loses the kept profile AT ONCE like a
      // narrowing (its tab closes, a mediated grant is revoked), not at its next command. The keeper singleton is null before install.
      try {
        const rj = require('./browser-keeper.js').keeper()?.rejudgeAll?.('task-groups-changed', { changed: ch && ch.ids });
        tellBrowserEnded(rj && rj.detached, { activeSessions, sessionStatus, sessionStatusKey });
      } catch (e) { console.warn('[browser] the Task Group change re-judge failed — ' + (e && e.message)); }
    },
    onSeen: () => taskFanout.note([]),   // 主开发 r18386: a row's own answer came behind a list: each group whose table it moved is sent once (named by nobody: what is derived is compared), and nobody is judged anew for it
    // THE STORE HELD UNREAD (lane bl-windows 2026-11-18): task-groups.json could not be read — the person is told ONCE by a For-you
    // notice (origin server, «This machine»), lifted when the store reads again. `userTodos` is a getter: server.js builds the
    // For-you store later than this one, so a hold at the boot is said once it exists (the store tries again; a throw = not yet)
    // itemKey 'store': ONE item per (key, store) — a second held start finds the open one (user-todos' producer identity), never a second
    unreadNotice: {
      say: (w) => { const td = userTodos(); if (!td) return null; const it = td.add('task-groups-unread', { origin: 'server', kind: 'notice', urgency: 'high', by: 'system', sessionName: 'Task Groups', itemKey: 'store', text: w.text, detail: w.detail, i18n: w.i18n }); return it && it.id ? it.id : null; },
      lift: (id) => { const td = userTodos(); if (!td || !id) return; const open = td.idsWhere((i) => i.id === id && i.status === 'open'); if (open.length) td.setStatusMany(open, 'done', 'system'); }, // only an OPEN one (a person's dismissal stays theirs)
      closeOpen: () => { const td = userTodos(); if (!td) throw new Error('the For-you store is not up yet'); if (typeof td.isHeldUnread === 'function' && td.isHeldUnread()) { td.whenRead(() => { try { const ids = td.idsWhere((i) => i.sessionKey === 'task-groups-unread' && i.status === 'open'); if (ids.length) td.setStatusMany(ids, 'done', 'system'); } catch { } }, "the Task Groups store's stale notice"); return; }   /* B-44f3: For you held — its list reads empty: closed at its read */ const open = td.idsWhere((i) => i.sessionKey === 'task-groups-unread' && i.status === 'open'); if (open.length) td.setStatusMany(open, 'done', 'system'); },   // a held boot's notice, when a later start reads
    },
    hostRealOf: (hostId, cwd) => { const h = hosts(); if (h && !h.onRealCwdsMoved) h.onRealCwdsMoved = (pairs, hostId) => tasks.hostRealMoved(pairs, hostId); return h && typeof h.realCwdOf === 'function' ? h.realCwdOf(hostId, cwd) : null; },   // B-16d7: another machine's own real folder (its discovery's R fact); a moved one re-judges its groups
    idChanges: require('./id-changes-store.js').installed(),   // row B-f2a0
  });
  tasks.onCameIn((T, keys, how) => { const A = require('./conversation-ops.js').provide({}).teamActs; if (A && A.cameIn) A.cameIn(T, keys, how); });   // what the person picked for a chat before it came into a team stands there, and its mode is no wider than its lead's and its label's (src/server/team-acts.js)
  require('./groups-hold.js').setOwnerNow(ownerIn(tasks, activeSessions));   // row B-34bd: whose live session a job is lent
  require('./groups-hold.js').setLearning(() => tasks.isRepairing());   // …and the start's repair still learning what the old ids became
  require('./groups-hold.js').setHeld(() => tasks.isHeldUnread());   // THE STORE HELD UNREAD (lane bl-windows): the hub's fact the roster doors hand their verdicts
  const taskFanout = require('./task-fanout.js').create({ list: () => tasks.list(), send: (json) => wss.clients.forEach((c) => { if (c.readyState === WS_OPEN) { try { c.send(json); } catch {} } }) }); // lane task-group-fanout: the ONE tasks-updated broadcaster ({epoch, base, seq} — a client off `base` re-fetches)
  // B-fcc7 (read 6): a TASK.md skipped while a machine's pull folder was away (isPathShadowed) is written once the pull is up again —
  // the cloud storages' mounts-updated does it for theirs
  require('../machine-mounts.js').onPullLive(() => { try { tasks.syncAllContextMd(); } catch { } });
  // row B-9bf6, the group half (主开发 r11407): THE ONE id-change hook, installed HERE — the one place that holds every store it writes
  // (followIdChange below); the status key is THE key function's (server.js sessionStatusKey), so a paired machine's conversation moves
  // in the same key form (G7). The two getters are read at the change (server.js builds those stores later than this one).
  const live = (get) => { try { return get(); } catch { return null; } };
  require('../copied-from.js').onIdChange((ev) => followIdChange(ev, { activeSessions, grants: grants || require('./grants-store.js').store(), tasks,
    sessionStatus: live(sessionStatus), userTodos: live(userTodos), opened: (from, to) => require('./conversation-ops.js').callOp('openedMoved', from, to), signIns: () => require('./conversation-ops.js').callOp('signInWaiters'), ticks: (from, to) => require('./conversation-ops.js').ticksMoved(from, to), changes: require('./id-changes-store.js').installed(), jobs: (late) => require('./conversation-ops.js').callOp('jobsFollow', late), waiting: (change) => require('./conversation-ops.js').callOp('waitingFollow', change), messageGroups: (from, to) => require('./conversation-ops.js').callOp('groupsFollow', from, to),
    saved: (s, from, to, how) => require('./conversation-ops.js').savedGoesOn(s, from, to, how), pays: (s) => require('./conversation-ops.js').savedPays(s), noted: (s, from, ids) => require('./conversation-ops.js').savedNoted(s, from, ids),   // row B-ea64; `pays` and `noted` stand in the list of changes (rows B-f2a0, B-4e07)
    keyOf: typeof sessionStatusKey === 'function' ? (s, id) => sessionStatusKey({ backend: s && s.backend, backendSessionId: id }, '') : null }));
  askLate(require('./id-changes-store.js').installed());
  return { tasks, taskFanout, earlyOf: earlyIn(tasks), startOf: startIn(tasks, sessionStatusKey), ...standingIn(tasks), readopted: readoptedIn(tasks) };
}

/** row B-f2a0 (主开发 r17515): THE LIST OF THE CHANGED IDS COULD NOT BE READ AT THIS START, AND READS NOW. Each store has followed it by then; the background jobs and what waits for a conversation go
 *  by what the Task Groups say, and ask that by themselves only while an ask of theirs is owed: so they are asked once more; and so are the notes of what was saved as each run began (conversation-ops notesFollow). Not built yet: they ask as they come up */
function askLate(ids) { if (ids) ids.whenRead(() => { const { callOp } = require('./conversation-ops.js'); for (const [op, how] of [['jobsFollow', true], ['waitingFollow', null], ['notesFollow', true]]) try { callOp(op, how); } catch (e) { console.warn(`[id-change] the list was read, and ${op} did not ask again (${(e && (e.code || e.name)) || 'an error'})`); } }); }

/** each conversation a group change took off a kept browser hears it at its next message (layer ②, zero billed turns) — the PATCH's own
 *  notice. `detached` = the keeper's list [{sessionId, profileId}]; one road for a group's change and for its delete (row B-96a4) */
function tellBrowserEnded(detached, { activeSessions = new Map(), sessionStatus = () => null, sessionStatusKey = () => '' } = {}) {
  for (const d of detached || []) {
    const s = d.sessionId ? activeSessions.get(d.sessionId) : null;
    if (!s) continue;
    const label = (() => { try { return require('./browser-keeper.js').keeper()?.profile?.(d.profileId)?.label || ''; } catch { return ''; } })();
    try { sessionStatus().pushNotice(sessionStatusKey(s, d.sessionId), { ...require('../browser-profiles.js').profileChangeNotice({ was: label, now: '', by: 'user', handles: [], archived: d.archived }), kind: 'browser-profile' }); } catch { /* optional */ }
  }
}

/** row B-9bf6, the group half (主开发 r11403 / r11407, lane lg-vault-file): THE ONE HOOK of an adopted id change (src/copied-from.js
 *  idAdopted). ONE verdict (copied-from followVerdict: never a fork, nothing beside a living original, nothing when the new id is another
 *  live conversation's), handed to every writer, each in its own guard: one that throws stops no other. THE ORDER (G2), all of it
 *  synchronous, so nothing runs between the steps: (1) the Task Groups' keys IN MEMORY, their one write queued, their listeners NOT told;
 *  (1b) the background jobs' records and waiting notices (src/jobs.js followNames), which ask that list what its conversations are called now: before the grants, whose
 *  move judges the jobs that wait for an approval again, by the conversation that owns them; (1c) the message groups (row B-3a0a: src/server/groups-engine.js conversationMoved); then, asked of the same list, the messages that wait for a conversation, the
 *  deliveries tried again and the wakes it is owed (src/server/waiting-follow.js);
 *  (1d) what a person ticked for a window (row B-604a: src/server/start-ticks.js moved): in the live windows alone; (2) the grants' move — its landing tells the grants' listeners, which judge the conversation through groups that already name its new
 *  key; (3) the Task Groups' listeners told (the board's broadcast and the re-judges); (4) the status record; (5) the To-do items; (6) the opened rows of the automation keys; (7) what a person saved with it (row B-ea64; the one step a copy beside a living original has too: how the original was saved to run); (8) who waits for a sign-in (row B-f271: src/server/connections-store.js, one more keeper of the list of changes). Then
 *  ONE journal line at EVERY change the hook hears (r11407, so that the next ruling rests on a count): the old id, the new id, copy or
 *  fork, what moved as counts, and each store that did not move by its code — never a name or a path.
 *  row B-f2a0 (主开发 r17366 / r17367): (0) THE CHANGE GOES INTO THE LIST OF THEM FIRST (`changes`, src/server/id-changes-store.js), and each keeper follows that list: the Task Groups, the
 *  message groups, the grants, the status record, the To-do items, who waits for a sign-in, what a person saved. One that is HELD follows where its file becomes its memory, at its lift or at any later start, before anything writes it; what
 *  hangs on it here is only to ask the jobs and what waits once more, and one more line. THE VERDICT IS ASKED ONCE, for all of them: what a held file has under the old id is of before the change, and
 *  whoever opened that id since is another conversation. With no list (a store built alone, an id the list does not take) each moves by itself now, and one that is held moves nothing */
const FOLLOW_SKIP_WORDS = { 'not a copy': 'a fork is a new conversation', 'original lives': 'the original still runs on this hub', 'new id held': 'another live conversation holds its new id', 'no change': 'the id did not change' };
const jobWords = (j) => (j && (j.jobs || j.notices) ? `, ${j.jobs || 0} background jobs, ${j.notices || 0} waiting job notices` : '');   // r16197: said when there is one
const waitWords = (w) => (w && (w.messages || w.wakes) ? `, ${w.messages || 0} waiting messages, ${w.wakes || 0} deliveries and wakes owed` : '');   // row B-8893: said when there is one
const msgGroups = (n) => `${n} message group${n === 1 ? '' : 's'}`, groupWords = (n) => (n > 0 ? `, ${msgGroups(n)}` : '');   // row B-3a0a: said when there is one
const leftWords = (n) => (n > 0 ? `, ${n} mark${n === 1 ? '' : 's'} of who was taken out of a group` : '');   // row B-34bd: said when there is one
function followIdChange(ev, { activeSessions = new Map(), grants = null, tasks = null, sessionStatus = null, userTodos = null, opened = null, jobs = null, waiting = null, messageGroups = null, signIns = null, ticks = null, saved = null, pays = null, noted = null, keyOf = null, changes = null, log = (l) => console.warn(l) } = {}) {
  const e = ev || {};
  const mask = (x) => { try { return require('../secret-shapes.js').redactSecrets(String(x)).text; } catch { return '(an id)'; } };
  const codeOf = (err) => String((err && err.code) || 'error').slice(0, 40);
  const v = require('../copied-from.js').followVerdict(e, activeSessions, { waits: require('../claude-lock-capture.js').liveForkPending });
  // the forks of it that have not sent their first message, and the groups each one's start still owes it (TaskGroupManager.rekeyConversation `waiting`)
  const forks = () => { const { liveForkPending } = require('../claude-lock-capture.js'); return [...activeSessions].filter(([, s]) => s && s._birthBind && liveForkPending(s) && [s.claudeSessionId, s.backendSessionId].includes(e.oldId)).map(([id, s]) => ({ name: `webui:${id}`, owes: s._birthBind.groupIds || [s._birthBind.groupId] })); };
  const n = { memberships: 0, backlog: 0, log: 0, grantRows: 0, status: 0, todo: 0 }, notMoved = [];   // counts only
  const head = `[id-change] ${mask(e.oldId)} → ${mask(e.newId)} ${e.copy ? 'copy' : 'fork'}`;
  // r11427 (2): a store HELD at the change keeps the old key now and has moved by itself at its lift, before this is asked (the Task Groups' onLift, the To-do list's whenRead): one more journal line
  const atLift = (what, wait, move) => { try { wait(() => { try { log(`${head}: once ${what} read again, moved ${move()}`); } catch (e2) { log(`${head}: ${what} read again and did not move (${codeOf(e2)})`); } }); return true; } catch { return false; } };
  let from = null, to = null; const at = Date.now();   // row B-34bd: when the id changed, also for a store that hears of it at its lift
  const follow = (late) => { if (!jobs) return { jobs: 0, notices: 0 }; try { const r = jobs(late === true); return r && Number.isFinite(r.jobs) ? r : null; } catch { return null; } };
  const waits = (now) => { if (!waiting) return { messages: 0, wakes: 0 }; try { const r = waiting(now ? { from: e.oldId, to: e.newId, at } : null); return r && Number.isFinite(r.messages) ? r : null; } catch { return null; } };
  if (v.go && (tasks || sessionStatus || userTodos)) { try { from = keyOf(e.session, e.oldId); to = keyOf(e.session, e.newId); } catch (err) { notMoved.push(`the keyed stores (${codeOf(err)})`); } }
  const forkWaits = v.go && !!require('../claude-lock-capture.js').forkWaitingOn(activeSessions, e.oldId);   // row B-3a0a: whoever is left out by the old id stays out by a fork of it that has no id of its own yet
  const paidNow = () => { try { return pays ? pays(e.session) : null; } catch { return null; } };   // which account that run was started on, for what a person saved with it (7)
  const notedNow = () => { try { return noted ? noted(e.session, e.oldId, changes) : null; } catch (err) { notMoved.push(`an account that waits for its next start (${codeOf(err)})`); return null; } };   // …and what its note says of that: an account picked since, or put off, goes along too (row B-4e07)
  if (v.go) require('./turn-log.js').moved(e.session, e.oldId, e.newId);   // the turn log's own line: what a member spent goes on under its new id, for good
  const c = v.go && changes ? changes.add({ from: String(e.oldId), to: String(e.newId), program: from && from.endsWith(`:${e.oldId}`) ? from.slice(0, -String(e.oldId).length - 1) : null, at, forks: forks(), forkWaits, noted: notedNow(), pays: paidNow() }) : null;
  if (c && !changes.lasts()) notMoved.push('the list of changed ids (held: what a store that is held keeps under the old id is lost if this hub ends before the list reads)');
  /** a keeper follows the list → what its step answered for this change, thrown where it failed; `alone`: its own move, where there is no list */
  const went = (name) => { const r = changes.went(c, name); if (!r && r !== 0) throw Object.assign(new Error(name), { code: 'not_followed' }); if (r.failed) throw Object.assign(new Error(name), { code: r.failed }); return r; };
  const followed = (name, keeper, alone) => { if (!c) return alone(); keeper.followIds(); return went(name); };
  const endedForks = () => { for (const f of c.forks) if (!activeSessions.has(f.name.slice('webui:'.length))) tasks.dropEarly(f.name, { tell: false }); };   // a fork that waited for its id at the change and ended before the lift is nobody's name (the lift itself tells, behind every move). Asked last among the id changes of that lift: one of another machine that is back under a new window id has its new name by then (readoptedIn)
  if (v.go) {
    try { bookOf(grants || undefined).renamed(e.oldId, e.newId, { how: e.copy ? 'copy' : null, at }); } catch (err) { notMoved.push(`the book of decisions (${codeOf(err)})`); }   // one line a change, in front of what follows it: none of the stores says it again
    let g = null;
    if (tasks && from && to) {
      try { g = followed('the Task Groups', tasks, () => tasks.rekeyConversation(from, to, { at, waiting: forks() })); n.memberships = g.memberships; n.backlog = g.backlog; n.log = g.log; n.left = g.left || 0; }
      catch (err) {
        const later = c && err && err.code === 'TASK_GROUPS_UNREAD' && typeof tasks.onLift === 'function'
          && atLift('the Task Groups', (fn) => { const off = tasks.onLift(Object.assign(() => { off(); fn(); }, { first: true })), end = tasks.onLift(Object.assign(() => { end(); tasks.whenWhole(endedForks); }, { first: 'end' })); }, () => { const r = went('the Task Groups'), j = follow(true); return `${r.memberships} group memberships${leftWords(r.left)}, ${r.backlog} backlog rows, ${r.log} log lines${jobWords(j)}${waitWords(waits())}`; });
        notMoved.push(`Task Groups (${codeOf(err)}${later ? ', moves when it reads' : ''})`);
      }
    }
    // what it has in hand in its team goes along: BEHIND the move of the Task Groups, for the tasks are somebody's only while that one is on the team's list, and BEFORE they tell (below). Where that list is held, the tasks follow as it reads (src/server/team-tasks.js settle)
    { try { const T = require('./team-tasks.js').current(); if (T && g && from && to) T.renamed(from, to); } catch (err) { notMoved.push(`the tasks of a team (${codeOf(err)})`); } }
    const j = follow(); if (!j) notMoved.push('background jobs (their owners are not known yet or their records not read: they follow then; a hub that may only read the records moves none)'); else { if (j.jobs) n.jobs = j.jobs; if (j.notices) n.notices = j.notices; const left = j.unsaid && j.unsaid.get(String(e.oldId)); if (left) notMoved.push(`${left} background jobs (older than the list of the changed ids: they follow once the Task Groups can be asked)`); }
    // row B-3a0a: the message groups, by the bare ids (a member is a conversation, whatever program it runs); BEFORE what waits: a wake a group held goes on once its group says that the conversation does
    if (messageGroups) {
      try {
        const r = messageGroups(e.oldId, e.newId) || {};
        if (r.held) {
          const later = c && atLift('the message groups', r.whenRead, () => `${msgGroups(messageGroups(e.oldId, e.newId).inGroups)}${waitWords(waits())}`);
          notMoved.push(`message groups (held${later ? ', move when they read' : ''})`);
        } else if (Number.isFinite(r.inGroups)) n.groups = r.inGroups; else notMoved.push(`message groups (${r.code || 'the engine is not up yet'})`);
      } catch (err) { notMoved.push(`message groups (${codeOf(err)})`); }
    }
    const w = waits(true); if (!w) notMoved.push('waiting messages and owed wakes (what conversations are called now is not known yet: they are kept, and follow then)'); else { if (w.messages) n.messages = w.messages; if (w.wakes) n.wakes = w.wakes; }
    if (ticks) { try { ticks(e.oldId, e.newId); } catch (err) { notMoved.push(`what was ticked for a window (${codeOf(err)})`); } }   // row B-604a: which conversations have by it what they have; BEFORE the grants, whose listeners would find the earlier id there without them
    try {
      const r = require('./grants-store.js').followConversation(e, { store: grants || require('./grants-store.js').store(), log, verdict: v, forkWaits, change: c && { list: changes, of: c } });
      n.grantRows = r && Array.isArray(r.moved) ? r.moved.length : 0; if (!r || !r.ok) notMoved.push(`grants (${(r && r.code) || 'error'})`);
    } catch (err) { notMoved.push(`grants (${codeOf(err)})`); }
    if (g) { try { g.tell(); } catch { /* a listener's own throw — the store's _notify keeps its own */ } }
    if (sessionStatus && from && to) { try { const held = typeof sessionStatus.isHeldUnread === 'function' && sessionStatus.isHeldUnread(), m = held ? null : followed('the status record', sessionStatus, () => sessionStatus.rekey(from, to)); if (m === null) notMoved.push(`status (held${c ? ', moves when it reads' : ''})`); else n.status = m || 0; } catch (err) { notMoved.push(`status (${codeOf(err)})`); } }
    if (userTodos && from && to) {
      // a background job's items stand under `claude:<id>` whatever program its conversation runs (jobs-wiring notifyUser: a job's record names no program)
      const items = () => (userTodos.rekey(from, to) || 0) + (from === `claude:${e.oldId}` ? 0 : userTodos.rekey(`claude:${e.oldId}`, `claude:${e.newId}`) || 0);
      try { n.todo = followed('For you', userTodos, items); }
      catch (err) {
        // the change stands in the queue of what waits for the read, at its place: what was filed there before it goes along with it, what is filed behind it does not
        const later = c && err && err.code === 'todos-unread' && typeof userTodos.whenRead === 'function'
          && atLift('the To-do list', (fn) => userTodos.whenRead(fn, 'an id change\'s To-do move'), () => { userTodos.followIds({ upTo: c.n }); return `${went('For you')} To-do items`; });
        notMoved.push(`To-do (${codeOf(err)}${later ? ', moves when it reads' : ''})`);
      }
    }
  }
  // the rows of the conversations an automation key opened (automation-engine openedMoved): by the bare ids; held, they follow at the engine's next pass
  if (v.go && opened) { try { const r = opened(e.oldId, e.newId); if (Number.isFinite(r)) n.opened = r; else notMoved.push(`opened rows (${r === null ? 'waiting: held unread or the disk refused, they move once it lands' : (r && r.code) || 'error'})`); } catch (err) { notMoved.push(`opened rows (${codeOf(err)})`); } }
  // (7) row B-ea64: what a person SAVED with it (its settings, its name, its star, its place in the sidebar's groups: conversation-ops savedGoesOn). A copy whose original still runs here is a
  // conversation of its own, and is started again as the original was saved to be: the settings alone, the original keeps all of its own. (`n`: the change it is of: that list is one more keeper of
  // the changes, src/routes/persistence.js followSaved; a copy beside a living original is no change, and is owed in this hub's memory alone)
  let kept = null;
  if (saved && (v.go || v.why === 'original lives')) {
    try { const r = saved(e.session, e.oldId, e.newId, { settingsOnly: !v.go, n: c ? c.n : null }); if (r) kept = r.n; else notMoved.push('what was saved with it (held unread, goes with it when it reads)'); }
    catch (err) { notMoved.push(`what was saved with it (${codeOf(err)})`); }
  }
  // (8) who waits for a sign-in, by the bare ids; held: with the lift, by the list of changes. A hub that has not built them yet has nobody waiting in its memory: they follow as they read
  if (c && signIns) { try { const w = signIns(); if (w && typeof w.followIds === 'function') { if (w.held()) notMoved.push('who waits for a sign-in (held, moves when it reads)'); else n.signIns = followed('the connections', w); } } catch (err) { notMoved.push(`who waits for a sign-in (${codeOf(err)})`); } }
  const savedWords = kept ? [kept.settings && `${kept.settings} saved settings`, kept.name && 'its name', kept.view && 'its view', kept.star && 'its star', kept.groups && `${kept.groups} places in the sidebar's groups`].filter(Boolean).join(', ') : '';
  const words = !v.go ? `nothing moved: ${FOLLOW_SKIP_WORDS[v.why] || v.why}${savedWords ? `; copied ${savedWords}` : ''}${notMoved.length ? `; not copied: ${notMoved.join(', ')}` : ''}`
    : `moved ${n.memberships} group memberships${leftWords(n.left)}, ${n.backlog} backlog rows, ${n.log} log lines, ${n.grantRows} grant rows, ${n.status} status records, ${n.todo} To-do items${n.opened ? `, ${n.opened} opened rows` : ''}${n.signIns ? `, ${n.signIns} waits for a sign-in` : ''}${jobWords(n)}${waitWords(n)}${groupWords(n.groups)}${savedWords ? `, ${savedWords}` : ''}${notMoved.length ? `; not moved: ${notMoved.join(', ')}` : ''}`;
  try { log(`${head}: ${words}`); } catch { /* said nowhere */ }
  return { verdict: v, moved: n, notMoved };
}

/** row B-96a4 (主开发 r15860 (3)): EVERY OPEN LIST FOLLOWS A DELETED GROUP, with no reload. The delete takes the group's rows through the grants
 *  store alone, not through each door's own act, so the doors whose windows wait for a signal of their own are told here — a signal once a
 *  round, whatever the number of rows (a delete has two rounds: what it was given, then, its removal on disk, where it was left out).
 *  (Told already by the store's own mirror 'grants': Session Properties, the New Session form, the Connections dialog; the two-step codes
 *  tell it themselves.) What a RUNNING conversation holds by the group alone ends here too, as after a person's own ✕: a shared window is
 *  let go (its engine), a kept browser closed by the keeper's own hook is SAID to its conversation (`browserEnded`).
 *  `doors()` = the engines built later: { channels, windows }. → the hook's off() */
const GROUP_DELETE_SIGNALS = { 'browser-profile': 'browser', 'vault-use': 'vault', 'browser-login': 'vault', 'automation-key-use': 'vault', 'automation-key-reach': 'vault', exit: 'hosts', window: 'windows', 'channel-reach': 'channels', 'channel-watch': 'channels', 'channel-api': 'channels' };
function followGroupDeletes({ store, vault = null, bcast = () => { }, doors = () => ({}), browserEnded = () => { }, log = (l) => console.warn(l) } = {}) {
  let due = null;
  const act = {
    vault: () => vault && vault.contentsChanged('group-deleted'),
    hosts: () => bcast({ type: 'hosts-updated' }),
    windows: (resources) => { const w = (doors() || {}).windows; if (w) w.groupDeleted(resources); },
    channels: (resources, groups) => { const c = (doors() || {}).channels; if (c) c.groupDeleted(resources, groups); },
    browser: () => { const k = require('./browser-keeper.js').keeper(); browserEnded(k && k.takeGroupEnded ? k.takeGroupEnded() : []); },
  };
  const say = () => { const now = due; due = null; for (const [k, x] of now) { try { act[k](x.resources, [...x.groups]); } catch (e) { log(`[tasks] the open windows were not told of a deleted Task Group (${k}): ${(e && (e.code || e.name)) || 'an error'}`); } } };
  return store.onChange((c) => {
    const k = c && c.why === 'group-deleted' ? GROUP_DELETE_SIGNALS[c.door] : null;
    if (!k) return;
    if (!due) { due = new Map(); setImmediate(say); }
    if (!due.has(k)) due.set(k, { resources: [], groups: new Set() });
    due.get(k).resources.push(String(c.resource)); due.get(k).groups.add(String(c.group));
  });
}

/** WHAT A GROUP HAS NO MORE as the groups above it change (row B-5418): asked before the write, and what this answers is asked behind it → () => { lost } (src/may-use-model.js reachLost), or {} where the write names no groups
 *  above it, or what reached it could not be read: the page that pressed says it there */
function lostAbove(tasks, id, body) {
  const reach = () => { try { return body && body.parents !== undefined ? tasks.reachOf(id) : null; } catch { return null; } }, was = reach();
  return () => { const now = was && reach(); return now ? { lost: require('../may-use-model.js').reachLost(was, now) } : {}; };
}

/** the Task Groups' routes, mounted where server.js mounted them → { convOps } (server.js reads it later: the session list's notify
 *  point settles birth groups through it) */
function mountRoutes({ app, tasks, taskFanout, activeSessions, sameToken, serverSetting, sessionStatusKey, spendGuard }) {
  const { agentTokenOf } = require('../window-standing.js');   // the one reader of the token a window's agent hands
  // THE STORE HELD UNREAD (lane bl-windows): every Task Groups route but the list answers a held store BY NAME (503, TASK_GROUPS_UNREAD)
  // before it reads a group (never «not found» for a store that is held, not empty); the list answers none, with `unread` saying why
  app.use('/api/tasks', (req, res, next) => { const held = req.method === 'GET' && (req.path === '/' || req.path === '') ? null : tasks.unreadRefusal?.('this request'); if (held) return res.status(503).json({ error: held, code: 'TASK_GROUPS_UNREAD', unread: tasks.unreadState() }); next(); });
  app.get('/api/tasks', (req, res) => { const at = taskFanout.mark(); const unread = tasks.unreadState?.() || null; res.json({ tasks: tasks.list(), ...at, ...(unread ? { unread } : {}), ...(require('../team-record.js').teamsOpen() ? { teamsOpen: true } : {}) }); }); require('./task-context-routes.js').mount(app, { tasks, serverSetting }); // lane task-group-context: the Context table's preview + path probe (no new line — the size ratchet)
  // lane lg-store-writes U5 (B-0248): an act's answer follows the STORE write (task-groups.json through the store writer — the
  // loop never waits); a write not landed is SAID in the answer (notOnDisk: the act stays applied in memory, the writer retries)
  // (the U4/U5 cure: on the writer's SYNCHRONOUS road — an answer still waiting when the hub stops goes out inside its exit flush)
  // r3691 — THE ACT WHOSE WRITE MET THE FILE: the store started with no task-groups.json and its first landing found one (HELD «appeared»,
  // adopted at the lift): this change did NOT land and is not kept — said by the held code, never «kept, the writer retries»
  const onDisk = (res, body, notYet = null) => { if (typeof tasks.persisted !== 'function') { res.json(body); return; } tasks.persisted((saved) => { try { require('../store-writer.js').identityAtExit(res); const a = require('../task-groups.js').landingAnswerOf(tasks, saved, body, notYet); if (a.status !== 200) res.status(a.status); res.json(a.body); } catch { } }, require('../store-writer.js').pageWait(res)); };
  // row B-5418: what is refused of a team (src/team-record.js REFUSALS), on every road here: by its code, with the team's id. What only a person does is 403, what stands in the way 409
  const teamRefused = (res, e) => { if (!e || !Object.prototype.hasOwnProperty.call(require('../team-record.js').REFUSALS, String(e.code))) return false; res.status(/_by_person_only$/.test(e.code) ? 403 : 409).json({ error: e.message, code: e.code, ...(e.teamId ? { teamId: e.teamId } : {}), ...(e.members ? { members: e.members } : {}) }); return true; };
  const { tooLongOf } = require('../task-groups.js');   // r19123: words past their bound are refused by name: the bound and the length ride in the answer
  app.post('/api/tasks', (req, res) => {
    try { onDisk(res, { success: true, task: tasks.create(req.body || {}, { bearer: !!require('../write-origin.js').pressBearer(req.headers) }) }); }
    catch (e) { if (teamRefused(res, e)) return; res.status(e.code === 'parents_owner_only' ? 403 : 400).json({ error: e.message, ...(require('../task-groups.js').PARENT_REFUSALS.includes(e.code) ? { code: e.code } : {}), ...tooLongOf(e) }); }
  });
  app.patch('/api/tasks/:id', (req, res) => {
    // B-0248 step 3 (r1436, the lost claim): a page's backlog change is ONE ROW (backlogRow / backlogAdd, src/task-groups.js backlogWithRow) —
    // a whole list from a page's copy would write an agent's claim, row or close that landed after it OUT of the store: refused by name
    // …but a page from before the update keeps what the person TYPED: its add (its copy + the one id-less row) is taken as that row
    if (req.body && req.body.backlog !== undefined) { const one = require('../task-groups.js').oldPageAdd(req.body); if (!one) return res.status(409).json({ error: 'this page is older than the hub — copy anything you typed, then reload the page (nothing was written: a backlog change is now sent one row at a time)', code: 'backlog_whole' }); req.body = { backlogAdd: one }; }
    // a row write's answer says the hub TOOK it as one row (`backlogRows`): a page newer than its hub (an older hub ignores the row keys
    // and answers 200) tells the person so and keeps what was typed
    const rowWrite = !!(req.body && (req.body.backlogRow !== undefined || req.body.backlogAdd !== undefined));
    const lost = lostAbove(tasks, req.params.id, req.body);
    try { onDisk(res, { success: true, task: tasks.update(req.params.id, req.body || {}, { bearer: !!require('../write-origin.js').pressBearer(req.headers) }), ...(rowWrite ? { backlogRows: 1 } : {}), ...(req.body && (req.body.ctxRow !== undefined || req.body.ctxAdd !== undefined) ? { ctxRows: 1 } : {}), ...lost() }); }   // (ctxRows: the same for a row of the Context table, r19123)
    catch (e) { if (teamRefused(res, e)) return; res.status(e.message === 'task not found' ? 404 : e.code === 'except_unnamed' || e.code === 'parents_stale' || e.code === 'backlog_row_gone' || e.code === 'backlog_row_moved' || e.code === 'ctx_row_gone' || e.code === 'ctx_row_there' || e.code === 'ctx_row_moved' ? 409 : e.code === 'taken_out' ? 409 : e.code === 'parents_owner_only' ? 403 : 400).json({ error: e.message, ...(e.code === 'except_unnamed' || e.code === 'taken_out' || require('../task-groups.js').PARENT_REFUSALS.includes(e.code) || require('../task-groups.js').BACKLOG_REFUSALS.includes(e.code) ? { code: e.code } : {}), ...tooLongOf(e), ...(require('../task-context.js').ROW_REFUSALS.includes(e.code) ? { code: e.code, ...(e.max ? { max: e.max } : {}) } : {}), ...(e.code === 'parents_stale' && Array.isArray(e.parents) ? { parents: e.parents } : {}) }); }   // lane held-except-doors: a 除了 left out unnamed · the chain's cure (E): + the parent refusals' code
  });
  // row B-96a4: what a delete would take with it — read at the press of «Delete Task Group», since the codes' list is on no page. Kinds and
  // counts only ({kinds:{browser:2, …}, leftOut:n} + above / childGroups, may-use-model groupRightsCount); a store that cannot be read ⇒
  // {unknown:true}: the confirm says it without a count
  app.get('/api/tasks/:id/rights', (req, res) => {
    try { tasks.get(req.params.id); } catch (e) { return res.status(404).json({ error: e.message }); }
    try { const r = tasks.deleteFactsOf(req.params.id); res.json(r.ok ? require('../may-use-model.js').groupRightsCount(r) : { unknown: true, code: r.code }); }
    catch (e) { res.json({ unknown: true, code: (e && e.code) || 'failed' }); }
  });
  app.delete('/api/tasks/:id', (req, res) => {
    // B-574d family (4), S-groups (主开发 r12362): the removal runs once an archive append on its way has LANDED — awaited, never the
    // loop's; the answer comes from the removal's own (the writer's synchronous road: inside the exit's flush at a stop)
    const refused = (e) => { require('../store-writer.js').identityAtExit(res); if (teamRefused(res, e)) return; const held = !!e && e.code === 'TASK_GROUPS_UNREAD'; const rights = !!e && !!require('../task-groups.js').RIGHTS_REFUSALS[e.code]; res.status(e && e.code === 'EVSARCHIVEBUSY' ? 409 : held || rights ? 503 : 404).json({ error: e.message, ...(e && (e.code === 'EVSARCHIVEBUSY' || held || rights) ? { code: e.code } : {}), ...(rights ? { why: e.why, ...(e.cause ? { cause: e.cause } : {}) } : {}), ...(held ? { unread: tasks.unreadState() } : {}) }); };   // r12380: a hold begun inside the wait — the guard's own answer (503 TASK_GROUPS_UNREAD)   // B-0248 step 3 (c) follow: an archive append still on its way — refused by name, the group stays
    const removed = () => onDisk(res, { success: true }, { code: 'group-delete-not-on-disk' });   // the moved2 cure 2, row B-96a4: gone here, its removal lands by itself; a restart before then brings the group back WITHOUT what it was allowed — its own words on the page
    const by = { who: require('../auth.js').Auth.signInHandle(req), ip: String(req.ip || '').replace(/^::ffff:/, '') || null, bearer: !!require('../write-origin.js').pressBearer(req.headers) };   // row B-96a4: the vault's record of its codes names who, as the code's own ✕ does
    try {
      let heard = false;
      const v = tasks.remove(req.params.id, { by, answer: (err) => { heard = true; try { if (err) refused(err); else removed(); } catch { } } });
      if (!heard && !(v && v.pending === true)) removed();   // a store that answers by its return
    }
    catch (e) { refused(e); }
  });
  /** the name of a deleted team goes from the Usage window, where it stays with what the team used (src/task-groups.js unnameGone): the person's own press there */
  app.delete('/api/tasks/gone/:id/name', (req, res) => {
    try { if (!tasks.unnameGone(req.params.id)) return res.status(404).json({ error: 'no deleted team is kept under that id', code: 'no_gone_team' }); onDisk(res, { success: true }); }
    catch (e) { res.status(e && e.code === 'TASK_GROUPS_UNREAD' ? 503 : 400).json({ error: (e && e.message) || String(e), ...(e && e.code ? { code: e.code } : {}) }); }
  });
  // Granular tag ops (atomic server-side — concurrent clients can't clobber
  // each other's read-modify-write of the sessions array)
  const convOps = require('./conversation-ops.js'); convOps.provide({ tasks, spendGuard, membersLanded: () => taskFanout.flush() }); // lane automation-verbs: the conversation verbs' seams reach the task store + THE spend guard (an automation open is charged there)
  // row B-34bd: LEAVING IS REAL — whose press it is (a bearer's is an agent's: it puts back nobody a person took out, `taken_out`), and WHICH
  // conversation it is on. `webuiId` = the live session of the row that was pressed: a fork that has no id of its own yet shows its source's
  // name, so by the name alone «Remove» on the fork took the source out. Without it (a stopped row, an agent) the name decides; the store reads
  // any spelling of it. `fork`: that row was a fork still showing its source's name — once its session is gone nothing here can name it, and the
  // name would mean the source: refused (`row_ended`), nothing written.
  // row B-16eb (主开发 r16470 M4): AN ADD IS A PRESS ONLY WHERE THE POST SAYS SO (`press`). The hub adds a conversation it started in a group by itself (conversation-ops settleBirthGroups), once it is known
  // that the start began it; the pages of an older release post that add too, by the same road and with no word that it is theirs. So a post without the word is judged by what the hub holds of that window. (A bearer's is an agent's own: no page of any release sends one.)
  const { memberNameOf, begunNotOf } = require('../claude-lock-capture.js'), { startGroupsOf } = require('../task-membership.js');
  const memberPress = (req) => {
    const b = req.body || {}, bearer = !!require('../write-origin.js').pressBearer(req.headers), live = (id) => (typeof id === 'string' && id && activeSessions && typeof activeSessions.get === 'function' ? activeSessions.get(id) : null) || null;
    if (b.fork === true && !live(b.webuiId)) throw Object.assign(new Error('that fork has ended before it had a name of its own'), { code: 'row_ended' });
    const bare = typeof b.sessionKey === 'string' ? b.sessionKey.slice(b.sessionKey.indexOf(':') + 1) : '', id = live(b.webuiId) ? b.webuiId : bare, s = live(id), key = s ? memberNameOf(s, id, sessionStatusKey) : b.sessionKey;
    if (s && s._nobody && s.mode === 'chat') throw Object.assign(new Error('this chat went on with a new conversation that is not taken as its own yet, so it is in no Task Group and none was changed; the chat itself says why'), { code: 'window_nobody', chat: true });   // row B-8656
    if (s && s._nobody) throw Object.assign(new Error('this terminal runs a conversation that is not its own, so it is in no Task Group and none was changed; the terminal itself says how to go on'), { code: 'window_nobody' });   // row B-0848
    if (s || !activeSessions || typeof activeSessions.entries !== 'function') return { key, bearer, press: b.press === true || bearer, s, id: s ? id : null };
    const by = typeof key === 'string' && key ? [...activeSessions.entries()].find(([i, x]) => x && memberNameOf(x, i, sessionStatusKey) === key) : null;
    return { key, bearer, press: b.press === true || bearer, s: by ? by[1] : null, id: by ? by[0] : null };
  };
  /** …such a post for group `g`, where the window's start stands (it still owes its groups an add, or ended as «older»): → 'pending' (the hub adds it, or says on the row why not) · 'older' (no add: whoever
   *  pressed it needs the page of today) · null: nothing stands, it is taken as it always was. An older page posts a fork's OTHER groups this way, those its create could not carry: they join what is owed */
  const startAdd = ({ s, id, key }, g) => {
    if (!s) return null;
    const owed = s._birthBind ? s._birthBind.groupIds || [s._birthBind.groupId] : [], not = begunNotOf(s), older = !!not && not.is === 'older' && (not.groups.length > 0 || (not.put || []).length > 0);
    if (owed.includes(g)) return 'pending';
    if (owed.length && s._forkSourceId) { tasks.get(g); convOps.startGains(s, id, g); return 'pending'; }
    return owed.length || older || (startGroupsOf(s).includes(g) && tasks.outOfStart(g, key)) ? 'older' : null;   // …or it was started there and somebody took it out since: a late add never brings it back
  };
  const pressStatus = (e) => (e.message === 'task not found' ? 404 : ['taken_out', 'row_ended', 'page_older', 'window_nobody'].includes(e.code) ? 409 : 400), pressRefused = (res, e) => teamRefused(res, e) || res.status(pressStatus(e)).json({ error: e.message, ...(pressStatus(e) === 409 ? { code: e.code } : {}), ...(e.chat === true ? { chat: true } : {}) });
  app.post('/api/tasks/:id/bind', (req, res) => {
    try {
      const p = memberPress(req), said = p.press ? null : startAdd(p, req.params.id);
      if (said === 'pending') return res.json({ success: true, pending: true });
      if (said) throw Object.assign(new Error('nothing was added: this page was opened before the last update, and it does not say whether a person asked for this. Reload this page, then add the conversation again'), { code: 'page_older' });
      const task = convOps.bindConversation({ sessionKey: p.key }, req.params.id, { kind: p.bearer ? 'agent' : 'human', actBy: require('../device-audit.js').byOfReq(req) });
      onDisk(res, { success: true, task });
    } catch (e) { pressRefused(res, e); }
  });
  app.post('/api/tasks/:id/unbind', (req, res) => {
    try { const p = memberPress(req), task = tasks.unbind(req.params.id, p.key, { by: p.bearer ? 'agent' : 'person' }); if (p.s) convOps.startEnds(p.s, p.id, req.params.id); onDisk(res, { success: true, task }); }
    catch (e) { pressRefused(res, e); }
  });
  app.post('/api/tasks/:id/progress', (req, res) => {
    try { if (require('../write-origin.js').pressBearer(req.headers)) tasks.notByAgent(req.params.id); onDisk(res, { success: true, task: tasks.addProgress(req.params.id, req.body || {}) }); }
    catch (e) { if (teamRefused(res, e)) return; res.status(e.message === 'task not found' ? 404 : 400).json({ error: e.message, ...tooLongOf(e) }); }
  });
  // OLDER ACTIVITY (2.369.204): one page of a group's Activity log older than ?before=<ms> (≤ ?limit=200) — the live
  // list, then data/task-groups-archive/ — for the Task log window's scroll. The owner (cookie); an agent's token reads
  // only a group it belongs to (the vibespace-task scope), a job token none.
  const progressRead = new WeakSet();   // B-55dc: the requests whose membership read already ran
  app.get('/api/tasks/:id/progress', function progressRoute(req, res) {
    const bearer = agentTokenOf(req, { body: false });
    if (/^(vsst_|jbt_)/.test(bearer)) {
      const hit = bearer.startsWith('vsst_') ? [...activeSessions].find(([, s]) => sameToken(bearer, s.agentToken)) : null;
      // B-55dc THE DECIDING DOOR: «not a member» refuses an agent here — decided on a READ answer (awaited off the loop,
      // bounded), the route entered again once it settled
      if (hit && !progressRead.has(req) && typeof tasks.membershipRead === 'function') {
        const p = tasks.membershipRead({ sessionKey: sessionStatusKey(hit[1], hit[0]), cwd: hit[1].cwd, hostId: hit[1].host || null, initialGroupId: hit[1]._initialGroupId, initialGroupIds: hit[1]._initialGroupIds });
        if (p) { progressRead.add(req); p.then(() => progressRoute(req, res), () => progressRoute(req, res)); return; }
      }
      const mine = !!hit && tasks.groupsForSession({ sessionKey: sessionStatusKey(hit[1], hit[0]), cwd: hit[1].cwd, hostId: hit[1].host || null, initialGroupId: hit[1]._initialGroupId, initialGroupIds: hit[1]._initialGroupIds }).some((g) => g.id === req.params.id);
      if (!mine) return res.status(403).json({ error: 'this session does not belong to that Task Group', code: 'not_member' });
    }
    try { res.json({ success: true, ...tasks.readProgress(req.params.id, { before: req.query.before, limit: req.query.limit }) }); }
    catch (e) { res.status(e.message === 'task not found' ? 404 : 400).json({ error: e.message }); }
  });
  // P4 repo task files: export a task to a committable markdown file / import one.
  app.post('/api/tasks/:id/export', async (req, res) => {   // B-ddf3 (r4361): the export is written off the loop, its failure named
    try { res.json({ success: true, path: await tasks.exportToFile(req.params.id, req.body?.path) }); }
    catch (e) { res.status(e.message === 'task not found' ? 404 : 400).json({ error: e.message }); }
  });
  /** an answer made on the writer's road may be made INSIDE the hub's exit flush: unencoded (the store writer's identityAtExit) */
  const exitSafe = (res) => { try { require('../store-writer.js').identityAtExit(res); } catch { /* no writer module: nothing to mark */ } };
  app.post('/api/tasks/import', (req, res) => {
    // r2292: the archive's owed write first — held (409) or failing (503), refused by name. B-574d, S-groups' import doors (主开发 r13001 /
    // r13005): that settle AWAITED, never the loop's (importArchiveSettled), the file read and applied in the same turn of the loop as its
    // answer (importFromFile checks the archive again at its use), answered once its groups landed (onDisk); ONE IMPORT AT A TIME — this
    // import acts in its TURN, behind a configuration import still landing (a stop answers it waiting NOT LANDED, EVSIMPORTSTOPPED)
    const refuse = (e) => { if (res.headersSent) return; if (e && e.code === 'led_by_person_only') { exitSafe(res); teamRefused(res, e); return; } const ar = !!e && (e.code === 'EVSARCHIVEBUSY' || e.code === 'EVSARCHIVEFAILING'); exitSafe(res); res.status(ar ? (e.code === 'EVSARCHIVEFAILING' ? 503 : 409) : 400).json({ error: (e && e.message) || String(e), ...(ar ? { code: e.code } : {}) }); };
    // 主开发 r13320: the turn's handle (a continuation of a stopped turn applies nothing and answers nothing) and what this import applied
    let turn = { applied: false, stopped: false }, appliedNow = [];
    const run = (done, t) => {
      if (t) turn = t;
      const end0 = res.end; let fired = false;
      if (done) res.end = function (...a) { const r = end0.apply(this, a); if (!fired) { fired = true; try { done(); } catch { /* the turn's own end */ } } return r; };
      // r13240 (3): a synchronous throw at the start of its run is ANSWERED (refuse, its 400) — the turn ends with the answer
      try {
        // r13240 (2) THE BELT: the landing's answer is this route's own (the shared onDisk swallows a throw in its callback, and the turn
        // would stay open): a throw there is answered 500 by its words, with what was applied, and the turn ends
        const go = () => {
          if (turn.stopped) return undefined;
          let task; try { task = tasks.importFromFile(req.body?.path, { bearer: !!require('../write-origin.js').pressBearer(req.headers) }); } catch (e) { return refuse(e); }
          turn.applied = true; appliedNow = [String((task && task.title) || 'the imported Task Group')];   // its name as a person reads it, never an id
          const cut = tasks.cutByFile ? tasks.cutByFile() : [];   // r19123: what the file held past its bound
          const body = { success: true, task, ...(cut.length ? { cutByFile: cut.slice(0, 20), cutByFileCount: cut.length } : {}) };
          if (typeof tasks.persisted !== 'function') { exitSafe(res); res.json(body); return undefined; }
          tasks.persisted((saved) => {
            if (turn.stopped) return;   // answered at the exit's start (what it applied)
            try { exitSafe(res); const a = require('../task-groups.js').landingAnswerOf(tasks, saved, body); if (a.status !== 200) res.status(a.status); res.json(a.body); }
            catch (e) { if (!res.headersSent) { exitSafe(res); res.status(500).json({ error: (e && e.message) || String(e), code: (e && e.code) || 'import_failed', applied: appliedNow }); } else if (done) { try { done(); } catch { } } }
          });
          return undefined;
        };
        if (typeof tasks.importArchiveSettled !== 'function') return go();
        // r13333 (2): the settle's callback answers through a guard (the settle's own catch swallowed a throw of go() outside its inner try:
        // no answer, the turn open) — before anything was applied, the refusal; after it, 500 by its words with what was applied
        tasks.importArchiveSettled((err) => {
          try { if (turn.stopped) return undefined; if (err) return refuse(err); return go(); }
          catch (e) { if (!turn.applied) return refuse(e); if (!res.headersSent) { exitSafe(res); res.status(500).json({ error: (e && e.message) || String(e), code: (e && e.code) || 'import_failed', applied: appliedNow }); } return undefined; }
        });
      } catch (e) { refuse(e); }
      return undefined;
    };
    const partAnswer = (part) => { if (res.headersSent) return; exitSafe(res); const e = part(appliedNow); res.status(503).json({ error: e.message, code: e.code, applied: appliedNow }); };   // r13320 (3)
    if (typeof tasks.importTurn === 'function') {
      tasks.importTurn(run,
        (err) => { if (res.headersSent) return; if (err && err.part) { partAnswer(require('../task-groups.js').IMPORT_PART); return; } exitSafe(res); res.status(err && err.code === 'EVSIMPORTBUSY' ? 409 : 503).json({ error: String((err && err.message) || err), code: (err && err.code) || 'EVSIMPORTSTOPPED' }); },   // r13320 (4): waited past its bound: 409 · r13322 (b)
        { atExit: partAnswer });   // r13320 (3)
      return undefined;
    }
    return run(null);
  });
  return { convOps };
}

/** → { syncRemoteGroupCtx, ctxGroupsOf, scheduleCtxSync, remoteCtxBaseFor } — and the 60 s timer started HERE, where server.js
 *  started it; `hosts` is a getter (server.js defines it later) */
function ctxSync({ tasks, hosts, activeSessions, integrationEnabled, serverNotice, sessionStatusKey, getUserTodos = () => null }) {
  // ── Remote context-folder auto-sync ("mount"): a REMOTE session's belonged
  // groups with a contextDir get a live-synced copy at
  // <remoteHome>/.vibespace/ctx/<groupId> (bidirectional rsync, newer-wins, no
  // deletes, .vibespace excluded), and the injected file index is path-translated
  // to the remote copy (remoteCtxBase). Triggers: session spawn + a 60s timer
  // while any live remote session belongs to the group. Remote writes sync back
  // → the local signature changes → every member re-injects next turn. ──
  const { syncGroupCtx, FILE_CAP: CTX_FILE_CAP, MAX_FILES: MAX_CTX_FILES } = require('../ctx-sync');
  const { refusedByName } = require('../device-acts.js');
  const _ctxSyncBusy = new Set(); // `${hostId}:${groupId}` in-flight guard
  const _ctxSkipNoticed = new Set(); // one honest notice per host:group:file per boot
  const _ctxLeftSaid = new Map(); // `${hostId}:${groupId}` → how many files of which kind the last pass left as they are, as the journal said it
  const notLetIn = require('./shared-folder-notice.js').create({ getUserTodos });   // row B-907c
  const _ctxFailSaid = new Map(); // `${hostId}:${groupId}` → the cause last said (B-3972 unit 3, 主开发 r14608 (5)): a failure's cause said ONCE, again only when it changes; a sync that lands clears it
  // the machine and the group by their ids, the cause by its code and a closed kind (a full disk, a denied folder: src/ctx-sync.js kindOf), never a
  // machine's words nor a refusal's sentence, which name the machine or a folder (B-ae8c, row B-907c); a machine simply down (the 60 s tick) says it once
  const failSaid = (key, h, g, e) => {
    const cause = `${(e && (e.code || e.name)) || 'no cause named'}${e && e.copyKind ? ` (${e.copyKind})` : ''}`;
    if (_ctxFailSaid.get(key) !== cause) { _ctxFailSaid.set(key, cause); console.warn(`[ctx-sync] group ${g.id} on machine ${h.id}: ${cause}`); }
  };
  async function syncRemoteGroupCtx(h, g) {
    const key = `${h.id}:${g.id}`;
    if (_ctxSyncBusy.has(key)) return;
    _ctxSyncBusy.add(key);
    try {
      let no = null;   // row B-907c: the look at its home is this copy's first act there: refused by that machine's list it is the copy that is refused
      const home = await hosts().homeDir(h, { by: 'system:ctx-sync', refused: (e) => { no = e; } });
      if (no) throw no;
      if (!home) return;
      const rdir = `${home}/.vibespace/ctx/${g.id}`;
      // ONE implementation for every transport (src/ctx-sync.js, 2.277.0):
      // hashed newer-wins sync over the device link; ssh degrades to its legacy
      // rsync pair when the link is down. The old split (ssh=rsync uncapped,
      // dial=hashed with a SILENT 2MB/400-file cap) meant a 3MB context file
      // reached every ssh host and never reached a dial device, invisibly.
      const r = await syncGroupCtx({
        hosts: hosts(), host: h, group: g, remoteDir: rdir, names: { here: process.env.VIBESPACE_INSTANCE_NAME || require('os').hostname(), there: h.name || h.id }, kept: tasks.keptOf?.(g.id), away: () => !!tasks.storageAway?.(g.contextDir),
        onSkip: (rel, why, size) => {
          const k = `${key}:${rel}:${why}`;
          if (_ctxSkipNoticed.has(k)) return;
          _ctxSkipNoticed.add(k);
          const msg = why === 'count'
            ? `Context folder for "${g.title || g.id}" has more than ${MAX_CTX_FILES} files — the rest won't sync to ${h.name}.`
            : why !== 'size' ? `Context file ${rel} on ${h.name} exceeds the ${Math.round(CTX_FILE_CAP / 1024 / 1024)}MB sync cap and won't come here.` : `Context file ${rel} (${Math.round((size || 0) / 1024 / 1024)}MB) exceeds the ${Math.round(CTX_FILE_CAP / 1024 / 1024)}MB sync cap and won't reach ${h.name}.`;
          // B-ae8c: the journal names the group and the machine by their ids (the notice below keeps its words for the person)
          console.warn(`[ctx-sync] group ${g.id} on machine ${h.id}: ${why === 'count' ? `more than ${MAX_CTX_FILES} context files — the rest are not synced` : `a context file of ${Math.round((size || 0) / 1024 / 1024)}MB is over the ${Math.round(CTX_FILE_CAP / 1024 / 1024)}MB sync cap — not synced`}`);
          try { serverNotice(`ctx-skip:${k}`, msg, { level: 2 }); } catch { }
        },
      });
      if (r && Array.isArray(r.left)) {   // 主开发 r19209: what both have, and neither was laid over the other: the group's row names them (the rsync pair names none, and what the link's last pass said goes)
        const n = {}; for (const x of r.left) n[x.why] = (n[x.why] || 0) + 1; const said = Object.keys(n).sort().map((w) => `${n[w]} ${w}`).join(', ');
        if ((_ctxLeftSaid.get(key) || '') !== said && (said || !r.missed?.length)) {   // (a link that dropped before it got to any: nothing is known to be over)
          if (said) _ctxLeftSaid.set(key, said); else _ctxLeftSaid.delete(key); if (said || r.via === 'device') console.warn(`[ctx-sync] group ${g.id} on machine ${h.id}: ${said ? `left as they are on both sides: ${said}` : 'no file is left as it is any more'}`); }
        tasks.noteLeft?.(g.id, h.id, r.left, !!r.cut, r.missed);
      }
      if (r && Array.isArray(r.beside)) tasks.noteKept?.(g.id, r.beside);   // 主开发 r19231: the earlier versions that lie beside their files
      else if (r && r.gone) tasks.noteKept?.(g.id, tasks.keptOf(g.id).filter((n) => !r.gone.includes(n)));   // …and of those that the row names now, the ones the rsync road did not find any more
      if (r && r.kept) console.warn(`[ctx-sync] group ${g.id} on machine ${h.id}: ${r.kept} file${r.kept === 1 ? '' : 's'} may have been changed on both sides: the later one stands, the earlier one is kept beside it`);
      if (r && r.failed) failSaid(key, h, g, r.failed);   // the machine let the copy in, and files of it did not get through
      else _ctxFailSaid.delete(key);
      notLetIn.over(key);
    } catch (e) {
      // the list's own Never, by the asker's word for it: a card its person closed reads `denied`, and then the asker's own notice has said it; another answer of that machine ends it, a judge that failed (`error`) says nothing
      if (refusedByName(e) && e.code === 'hub_act_denied' && e.ask === 'never') notLetIn.refused(key, { machine: h.name, group: g.title }); else if (e && (e.code === 'op-not-allowed' || (refusedByName(e) && e.ask !== 'error'))) notLetIn.over(key);
      failSaid(key, h, g, e);
    }
    finally { _ctxSyncBusy.delete(key); }
  }
  // Groups a session belongs to that have a syncable context folder.
  function ctxGroupsOf(session, id, { unread = null } = {}) {
    if (!session.host) return [];
    const all = tasks.groupsForSession({ sessionKey: sessionStatusKey(session, id), cwd: session.cwd, hostId: session.host || null, initialGroupId: session._initialGroupId, initialGroupIds: session._initialGroupIds });
    if (all.unread) unread?.();   // B-55dc: «not a member» while a path is not read yet ends nothing
    return all.map((g) => tasks.view(g.id)).filter((g) => g.contextDir && g.injectContext !== false);   // lane task-group-context: the view's contextDir = the 记笔记 row
  }
  // …copied by an answer of this moment (主开发 r18386): the table's own may be a day old, and a copy would make a folder anew that somebody moved since; and none is made of a storage that is not connected, whose bare folder would be filled with what the other machine has, nor goes on where it goes meanwhile (`away`; 主开发 r18456)
  const _ctxLooks = new Set();   // …and one that waits for those looks is not joined by the next minute's
  async function copyWhereItIs(h, g) {
    const key = `${h.id}:${g.id}`, asked = Date.now(); if (_ctxLooks.has(key)) return;
    _ctxLooks.add(key); let now = {};
    try { while ((now = tasks.notesNow(g.id, asked)).out && now.out.length) await Promise.race(now.out); } catch (e) { failSaid(key, h, g, e); } finally { _ctxLooks.delete(key); }   // (none out and no place: nobody can say now, and the next minute's round asks again)
    if (now.dir && !now.shadow) syncRemoteGroupCtx(h, { ...g, contextDir: now.dir });
  }
  function scheduleCtxSync(session, id) {
    try {
      if (!session.host || !hosts()) return;
      let h; try { h = hosts().get(session.host); } catch { return; }
      for (const g of ctxGroupsOf(session, id)) copyWhereItIs(h, g);
    } catch { }
  }
  setInterval(() => {
    try {
      if (!integrationEnabled()) { tasks.leftOnly?.(new Set()); return notLetIn.round(new Set()); } // master switch off ⇒ no ctx-folder pushes either, and nothing is said of the last ones
      const seen = new Set(); let whole = !tasks.isHeldUnread?.();   // a round that could not read who is where ends no notice: the Task Groups held, a membership not read yet, the machines held
      for (const [id, s] of activeSessions) {
        if (!s.host) continue;
        let h; try { h = hosts().get(s.host); } catch (e) { if (e && e.code === 'hosts-unread') whole = false; continue; }
        if (typeof hosts().toolsKeptOff === 'function' && hosts().toolsKeptOff(s.host)) continue;   // row B-6631: nothing of VibeSpace's is laid there
        for (const g of ctxGroupsOf(s, id, { unread: () => { whole = false; } })) {
          const k = s.host + ':' + g.id;
          if (seen.has(k)) continue;
          seen.add(k);
          copyWhereItIs(h, g);
        }
      }
      if (whole) notLetIn.round(seen);
      if (whole) tasks.leftOnly?.(seen);
    } catch { }
  }, 60000);
  // Absolute remote path the injection should show for a group's context folder
  // (null → local session, keep local paths). Uses the cached remote home; if
  // the home isn't known yet (first contact) fall back to local paths this turn.
  // Row B-907c: that look is an act on the machine, and a machine that asks first tells its person of the shared folders for it: it is
  // made only where a Task Group of this conversation HAS a folder to show.
  function remoteCtxBaseFor(session, id) {
    if (!session.host || !hosts()) return null;
    const home = hosts()._homes?.get(session.host);
    if (!home) { try { if (ctxGroupsOf(session, id).length) hosts().homeDir(hosts().get(session.host), { by: 'system:ctx-sync' }); } catch { } return null; } // warm the cache async
    return (gid) => `${home}/.vibespace/ctx/${gid}`;
  }
  return { syncRemoteGroupCtx, ctxGroupsOf, scheduleCtxSync, remoteCtxBaseFor };
}

module.exports = { tellBrowserEnded, followGroupDeletes, GROUP_DELETE_SIGNALS, createStore, mountRoutes, ctxSync, followIdChange, askLate, memberNames, earlyIn, startIn, standingIn, ownerIn, readoptedIn };
