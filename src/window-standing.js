'use strict';
// WHICH CONVERSATION IS THIS WINDOW, NOW (row B-0848, step one). A person can clear, branch or bring back a conversation inside a terminal
// that runs Claude, and its program goes on with another one while the window stays. THE LAW: a window is told, reached, shown and granted as
// the conversation its own program runs now, or as nobody; never as one it has left. So a window has one of three standings:
//
//   its own       the id fields name it (the conversation of its start, or the next one that began in this very window)
//   NOBODY        the id fields are EMPTY, in memory and in the record, and one fact stands beside them: `_nobody` = { was, named, since, left, why }
//                   was    the conversation the window ran last as its own · named  what its program says it runs now, or null
//                   heard  what a hook's call named last, until the program's own lock names it too (in this hub's memory alone: a start of the hub asks the lock)
//                   left   true once `was` is PROVEN left (its own program's lock names another); until then a live window may still run it
//                   why    why nobody can say more (WHY below), null while it is being asked
//                   brought  how `named` came up, by the program's own word: true = brought back, false = made here · calls  its program's calls are heard · noWord  its program does not say when it rests, so no message is an act · mode  the last permission mode it was in that was no plan, by its own prompts ('unknown': nobody can say) · stays  why the window did not go on with it at a person's message (row B-0848, step two: src/older-in-place.js STAYS)
//                   fresh  a clear went on with it, and that it began here could not be proven
//                   begun, older   what was known of `was` itself: it began in this window, or it was older than it (for when it comes back)
//                   before         { at, older }: when the window had last let one go before `was`, and what was known of that one (for the same)
//                   first  it is this from its start on: a Restart began it, and something the window before it ran is left out of a permission. The first id its program names is its own, once it is left out there too
//   its own next  a conversation proven to have begun HERE is taken as the window's own, and the standing is «its own» again
//
// A CHAT (row B-8656) keeps the same law, and its own stream is the proof: the line of a clear names the one that begins. So it goes from its own to its own next in one turn, and is nobody only while what a person left the one before out of
// is not on the disk for the next one too (`why`: left-out). No older one is ever brought back in it.
//
// A hook's call only ASKS (a claim, whoever makes it); the lock the program itself keeps is the proof, and only the proof moves a standing.
// This file is the rule alone: what a call means, what a lock says, what proves a beginning. PURE (it requires PURE files alone: the keys of a session, what a run is known to have, what each program can): it reads nothing and starts
// nothing. src/server/window-standing.js reads the files, asks on its clock and writes the outcome.
//
// For a terminal that runs Claude, on this computer or behind the agent of a paired machine (which answers for its own: row B-8656), and for one that runs Codex, on either too (row B-9a0f): there the proof is no record of the program but the locks it holds, one for each conversation it has
// open, the newest in front (src/server/codex-here.js, by discovery-facts frontAnswer; on a paired machine that one's own agent reads them). A Codex terminal has its first id by a road of its own (codex-session-store armCodexWitness); from then on this law holds. For nothing else: a chat's program says its id in its own stream, a machine reached by
// SSH alone is not asked, nor is one whose agent does not know the question, and a computer without process files is left as it was (row B-9eb4).
// which terminals this is about, the fact itself, and what carries a window's name (the words are below, above windowSince): they stand beside a session's keys, for a machine's agent holds that file and not this one
const { standsFor, byRecord, byLocks, locksThere, holdsOpen, saysFor, nobodyOf, goneOn, windowNames, idOk, answeredIn, headOf } = require('./window-reach.js');   // (…and what the head of a transcript says: that agent reads it for a terminal of its own machine, row B-8656)
const { runValuesOf, savedPicksOf, nameGiven } = require('./resume-continuity.js');
const { endsHere } = require('./start-ticks.js');   // PURE (row B-604a)
const { stoodBack } = require('./stated-picks.js'), { capsOf } = require('./backend-caps.js');

/** when its lock is looked at after a call that names another conversation, counted from that call: one chain a window */
const LOOKS_MS = Object.freeze([50, 250, 1000, 5000, 15000, 60000]);
/** …and how far apart behind the last of them, for a window that a Restart began, while its program has not told its first id: that look has no end, as the release's own for a new window has none (claude-lock-capture captureDelay): a start has
 *  outlived a minute before, and where the hooks are off no call asks again */
const FIRST_MS = 30000;
const firstWaits = (n) => n.first === true && ['no-answer', 'no-program', 'no-file'].includes(n.why);
/** how long a hook's own call waits for one look, inside the three seconds the hook waits for its answer */
const CALL_MS = 800;
/** how much earlier than the moment the program went on the first record of a cleared conversation may stand: the chain's own minute. The two are
 *  written some 20 ms apart, by one clock; the minute is for a computer slower than the ones measured */
const GRACE_MS = 60000;
/** after this long a page is told that it is being asked */
const SAID_MS = 1000;

/** WHY A WINDOW IS NOBODY, a closed list (`held`: another window runs that conversation now · `known`: the hub held it before, and it runs nowhere else: a window let it go, or the record of a run that ended is kept): what the page and the agent's sentence say of it (src/lib/window-standing-view.js has the words) */
const WHY = Object.freeze(['held', 'known', 'older', 'branch', 'no-answer', 'no-file', 'no-program', 'record', 'left-out']);

const i18nKey = (k) => k;

const heldIdOf = (s) => (s && (s.claudeSessionId || s.backendSessionId)) || null;

/** WHICH CONVERSATION A CHAT ENDS IN THAT IS NOBODY for the moment (`why`: left-out, longer than some ms where the vault is locked): the one its own clear's line named, which its program ran last and which can be opened again like any other. So what waited there, and
 *  the box of this run, are that one's. null: a terminal, for what a hook named is no proof, and a window that holds one */
const endsIn = (s) => (saysFor(s) && !heldIdOf(s) && (nobodyOf(s) || {}).named) || null;

/** does `cid` name a conversation that this window has let go, and does not go by again? A restart pressed on a page that had not heard of it yet names that one (row B-8656) */
const hasLeft = (s, cid) => idOk(cid) && goneOn(s) && heldIdOf(s) !== cid && (nobodyOf(s) || {}).named !== cid && Array.isArray(s._letGoThreads) && s._letGoThreads.includes(cid);
/** …and all of them, the newest first (row B-8656: what waits for one of them is said in this window, src/server/stash-handover.js waitsBefore) */
const leftOf = (s) => (s && Array.isArray(s._letGoThreads) ? [...s._letGoThreads].reverse().filter((x) => hasLeft(s, x)) : []);
/** THE CONVERSATIONS A HELPER OF THIS WINDOW MAY HAVE BEGUN IN, the likeliest first (row B-8656: a chat that was cleared shows the helpers of the one before it above its line, and its log lies under that one): the one kept beside the call that started it, the one held now, then those let go, the newest first */
const helperRan = (s, call) => (s ? [...new Set([((s._taskRecords || {})[call] || {}).cid, heldIdOf(s), (nobodyOf(s) || {}).named, ...(Array.isArray(s._letGoThreads) ? [...s._letGoThreads].reverse() : [])])].filter(idOk) : []);

/** THE FACT AS A RECORD HOLDS IT, or null. (`name`: one given by hand to the conversation that was left; the next one that begins in the window has it too, 主开发 r17938 · `browser`: what became of its browser, src/server/browser-goes-on.js) */
const NAME_MAX = 300, BROWSER_RE = /^(apart|bk-[0-9a-f]{8})$/;
function nobodyKept(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const id = (v) => (idOk(v) ? v : null), stood = id(raw.gives) ? stoodBack(raw.stood) : null;
  const resumed = raw.resumed === true || (raw.older === true && id(raw.gives) !== null && raw.gives === raw.was);   // (a record from before that word stood beside the giver says it so: nothing moved the giver then)
  return { was: id(raw.was), named: id(raw.named), begun: raw.begun === true, older: raw.older === true, gives: id(raw.gives), ...(resumed ? { resumed } : {}), ...(stood ? { stood } : {}), waits: raw.waits === true, since: Number(raw.since) > 0 ? Number(raw.since) : 0, left: raw.left === true, why: WHY.includes(raw.why) ? raw.why : null, ...(typeof raw.name === 'string' && raw.name ? { name: raw.name.slice(0, NAME_MAX) } : {}), ...(typeof raw.browser === 'string' && BROWSER_RE.test(raw.browser) ? { browser: raw.browser } : {}), ...(raw.before && typeof raw.before === 'object' ? { before: { at: Number(raw.before.at) || null, older: raw.before.older === true } } : {}), ...(raw.fresh === true ? { fresh: true } : {}), ...(typeof raw.brought === 'boolean' ? { brought: raw.brought } : {}), ...(raw.calls === true ? { calls: true } : {}), ...(raw.noWord === true ? { noWord: true } : {}), ...(typeof raw.mode === 'string' && /^[A-Za-z]{1,30}$/.test(raw.mode) ? { mode: raw.mode } : {}), ...(typeof raw.stays === 'string' && /^[a-z-]{1,20}$/.test(raw.stays) ? { stays: raw.stays } : {}), ...(raw.first === true ? { first: true } : {}), ...(Array.isArray(raw.ran) && raw.ran.some(ranOk) ? { ran: raw.ran.filter(ranOk).slice(-RAN_MAX) } : {}) };
}
/** what a window may have run, or was known by (`webui:<its id>`): a name a person's exception may stand under */
const ranOk = (v) => typeof v === 'string' && idOk(v.replace(/^webui:/, ''));
/** …THE FACT OF A WINDOW THAT A RESTART BEGAN, from its start on, where something `ran`, the window before it, is left out of a permission (src/server/window-standing.js begins) */
const nobodyYet = (ran, at) => nobodyKept({ first: true, ran, since: at });
/** …A RECORD THAT LOST IT FAILS CLOSED: the ids of a Claude terminal are empty and it shows that it once held one, so it is no window «before its first id» */
function nobodyBack(s, meta) {
  const m = meta || {}, kept = nobodyKept(m.nobody);
  if (!standsFor(s) && !saysFor(s)) return null;
  if (kept) return heldIdOf(s) ? null : kept;
  if (heldIdOf(s)) return null;
  const gone = (Array.isArray(m.letGoThreads) ? m.letGoThreads : []).filter(idOk), was = idOk(m.begunId) ? m.begunId : gone[gone.length - 1] || null;
  return was ? { was, named: null, since: 0, left: gone.includes(was), why: 'record' } : null;
}

/** …the way home of a window that went on with an older conversation (src/older-in-place.js homeOf), as its record holds it, or null */
function homeBack(raw) {
  const n = raw && typeof raw === 'object' && raw.fields && typeof raw.fields === 'object' && !Array.isArray(raw.fields) ? nobodyKept(raw.n) : null; if (!n) return null;
  return { n: { ...n, left: true, why: null }, name: raw.name && typeof raw.name.name === 'string' ? { name: raw.name.name.slice(0, NAME_MAX), explicit: raw.name.explicit === true } : null, list: (Array.isArray(raw.list) ? raw.list : []).filter(idOk), fields: { ...raw.fields } };
}
/** …and which conversation was in front in it from when on (src/older-in-place.js frontsWith) → { program, list }, or null: nothing in it can be read */
const frontsBack = (raw) => { const list = (raw && Array.isArray(raw.list) ? raw.list : []).filter((f) => f && typeof f.of === 'string' && Number.isFinite(f.from) && f.from >= 0).map((f) => ({ of: f.of.slice(0, 80), from: f.from })); return list.length ? { program: String(raw.program || ''), list } : null; };
/** …and what a record says of it, at a start of the hub (boot-restore, beside task-membership startBack) */
const standingBack = (s, meta) => ({ _nobody: nobodyBack(s, meta), _home: byRecord(s) && meta ? homeBack(meta.home) : null, _fronts: byRecord(s) && meta && meta.fronts ? frontsBack(meta.fronts) : null, _nextWaits: !!meta && meta.nextWaits === true, _startAs: standsFor(s) && meta ? startAsBack(meta.startAs) : null, _outOwed: (standsFor(s) || saysFor(s)) && meta ? outOwedBack(meta.outOwed) : null, _outDone: standsFor(s) && meta ? outDoneBack(meta.outDone) : null });
/** the ones it has left out once though they are not proven its own (leftWithToo `done`), as a record holds them → a list, or null */
const outDoneBack = (raw) => { const list = (Array.isArray(raw) ? raw : []).filter(idOk).slice(-RAN_MAX); return list.length ? list : null; };

/** HOW A TERMINAL WAS STARTED, as its create asked it (`_startAs`, the record's `startAs`): what a person's Restart of a window that is nobody begins a NEW conversation with, in the same terminal. A create that brought
 *  a conversation back (or attached to one) names that one's name: it is its own, none of the next one's. The Task Groups are the window's start's, whichever it was: the next one of a clear has them too (task-membership
 *  birthBindOwed). `startOver`: the fields of that create laid over the new one's, the absent ones absent */
const START_KEYS = Object.freeze(['form', 'model', 'permissionMode', 'effort', 'outputStyle', 'fileCheckpoints', 'worktree', 'extraArgs', 'tools', 'accountId', 'modelLock', 'lockModel', 'lockContext', 'autoResume', 'browserProfileId', 'spawnOriginHint']);
const startAs = (data) => { const back = !!(data.resume || data.keeperSid) && !data.fork; return { ...Object.fromEntries([...START_KEYS, 'taskId', 'taskIds', ...(back ? [] : ['sessionName'])].filter((k) => data[k] !== undefined && data[k] !== null && data[k] !== '').map((k) => [k, data[k]])), ...(data.fork ? { copy: true } : {}) }; };   // (`copy`: it began as a copy of a conversation, rightsOf below; none of the fields a new one is begun with)
/** …where its own arguments brought a conversation back (`--continue`, `--resume <id>`): those and the name are that one's too */
const startAsNew = (as, broughtBack) => (broughtBack ? { ...Object.fromEntries(Object.entries(as).filter(([k]) => !['extraArgs', 'sessionName'].includes(k))), ...(as.extraArgs ? { typedBack: true } : {}) } : as);   // (`typedBack`: there were some, and they are not said here)
/** …and behind the rules of that start (`data` as they left it): a branch runs in the mode, and with what of the tools, its source leaves it, which the page did not name; picked by hand there, it says so. The conversation that a Restart begins in
 *  its place has no more leave than that run had */
const RULED_KEYS = Object.freeze(['model', 'effort', 'permissionMode', 'tools', 'spawnOriginHint']);
function startAsRan(as, data) {
  const hand = !!(data._branch && data._branch.hand), ran = hand ? { ...data, spawnOriginHint: { ...(data.spawnOriginHint || {}), permissionByHand: true } } : data, ruled = startAs({ ...Object.fromEntries(RULED_KEYS.map((k) => [k, ran[k]])), keeperSid: true });
  return { ...Object.fromEntries(Object.entries(as).filter(([k]) => !RULED_KEYS.includes(k))), ...ruled };
}
const startAsBack = (raw) => (raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : null);
/** …OF A TERMINAL WHOSE RECORD HOLDS NO SUCH NOTE (an earlier release opened it): made of what its run is known to have, as a restart carries a run (src/resume-continuity.js restartCarry). `run`: 'known' · 'not-known':
 *  nothing says what it runs with, so its next one gets the narrower road: the program's strictest mode, and no going on by itself. `byKey` = did an automation key start it, null: not known; what the hub does not
 *  hold of an older start (its style, its arguments; its model where none was picked) is left to the page's own values, and the arguments to who started it (`startOver`) */
function startAsRunning(s) {
  const v = runValuesOf(s), full = v && v.accountOnly !== true ? v : null, groups = Array.isArray(s._initialGroupIds) && s._initialGroupIds.length ? s._initialGroupIds : null;
  const model = s._pickedModel || s._spawnModel || null, hint = { ...(model ? { model: s._modelOrigin || 'conversation' } : {}), ...(full && full.effort ? { effort: full.effortOrigin || 'conversation' } : {}) };
  const as = { run: full ? 'known' : 'not-known', byKey: full ? full.byKey : null, model, permissionMode: full && full.permission, effort: full && full.effort, spawnOriginHint: Object.keys(hint).length ? hint : null,
    accountId: full ? full.accountId || 'subscription' : v && v.accountId, tools: s._toolPick, worktree: s._worktree === true ? true : null, taskId: s._initialGroupId, taskIds: groups,
    ...(s._modelLocked === true ? { modelLock: true, lockModel: s._lockedModel, lockContext: s._lockedContext } : {}), ...(full ? {} : { autoResume: false }), ...(v && v.argsLeft === true ? { argsLeft: true } : {}) };
  return Object.fromEntries(Object.entries(as).filter(([k, x]) => k === 'byKey' || (x !== null && x !== undefined && x !== '')));
}
/** …with the person's word on going on by itself as it stands NOW (`_autoResume`: its switch is pressed while the window runs, so the create's own words do not know it), the member of a pool the person pinned it to (`poolPin`), `ran`: what the next one is left out with (leftWith), and `after`: the conversation it comes
 *  after, by its key: a group that one was taken out of does not take the next (task-membership birthBindOwed `follows`). One nobody had spoken to was in no group yet: the one before it is asked. `ticksHere`: what was
 *  ticked for each conversation of this window (row B-604a). A name given by hand since goes before the one its start stated.
 *  OF A WINDOW THAT NEVER HAD A CONVERSATION (row B-9a0f, 主开发 r19021) the groups are not the note's: somebody may have taken it out of one since, under its own name, which no next window hears of. They are those its start still owes
 *  (`_birthBind`), and those it was put into since, which the Task Groups know by that name (`byName`: src/server/conversation-ops.js startAsOf); so it is wherever a start still owes.
 *  WHATEVER ITS PROGRAM IS (since row B-9a0f; before that a Claude's came after the empty one): pressed just as the window took a conversation that nobody has spoken in, a Restart's new one comes after the last that somebody did.
 *  ONE THAT HAS A CONVERSATION BY NOW, WHILE THE PAGE THAT WAS PRESSED DID NOT KNOW IT (r19078): that is the one the next comes after, for what was taken from it since is kept under its id; not where it was there before this window (`_begunNot`): no group of the start took that one */
function startAsNow(s) {
  const as = s && (s._startAs || (standsFor(s) ? startAsRunning(s) : null)); if (!as) return null;
  const n = nobodyOf(s), list = Array.isArray(s._letGoThreads) ? s._letGoThreads : [], held = !!(n && !n.left && n.was && !n.waits), last = held ? (n.older ? null : n.was) : s._letGoOlder ? null : list[list.length - 1], owed = !held && !s._letGoOlder && s._birthBind;
  const own = n || s._nextWaits === true ? null : heldIdOf(s), stood = own && !s._birthBind && !(s._begunNot && s._begunNot.is === 'older') ? own : last, after = stood ? `${s.backend || 'claude'}:${stood}` : (owed && owed.follows) || null, pin = s._poolPin && s._poolPin.memberId ? { memberId: s._poolPin.memberId, at: s._poolPin.at, poolId: s._poolPin.poolId || s._accountId || undefined } : null, ran = [...new Set(n ? [...(n.ran || []), n.named, n.was] : [heldIdOf(s)])].filter(Boolean), ticksHere = endsHere(s, n ? (held ? n.was : null) : heldIdOf(s));
  const owes = n ? null : s._birthBind ? s._birthBind.groupIds || [s._birthBind.groupId] : own || list.length || s._letGoOlder ? null : [];
  return { ...as, ...(owes ? { taskId: owes[0], taskIds: owes.length ? [...owes] : undefined, byName: true } : {}), ...(typeof s._startedByKey === 'boolean' ? { byKey: s._startedByKey } : {}), ...(typeof s._autoResume === 'boolean' ? { autoResume: s._autoResume } : {}), ...(after ? { after } : {}), ...(pin ? { poolPin: pin } : {}), ...(ticksHere ? { ticksHere } : {}), ...(nameGiven(s) ? { sessionName: nameGiven(s) } : {}), ran };
}
/** of a window this hub knows nothing of any more (it was started again between the end and the new start) */
const START_NOT_KNOWN = Object.freeze({ run: 'not-known', byKey: null, autoResume: false });
/** `page` = what the page filled in; `strictest` = the program's strictest mode; `byPerson` = is it known that a person started that one: then the instance's own arguments go along, as at any restart */
function startOver(as, { page = {}, strictest = '', byPerson = false } = {}) {
  const out = Object.fromEntries([...START_KEYS, 'sessionName', 'taskId', 'taskIds', 'poolPin'].map((k) => [k, as[k]])); if (!as.run) return out;
  if (!out.form && page.form) out.form = page.form;   // row B-1c52: the page still has that window and names its form: a terminal in its place would come in silence
  for (const k of ['model', 'outputStyle', 'fileCheckpoints']) out[k] = as[k] || page[k];
  if (as.run !== 'known') out.permissionMode = strictest || undefined;
  return { ...out, extraArgs: byPerson ? page.extraArgs : undefined, spawnOriginHint: { ...(page.spawnOriginHint || {}), ...(as.spawnOriginHint || {}) } };
}
/** …said, where nothing was known (src/ws-create.js) */
const START_NOT_KNOWN_SAID = i18nKey('VibeSpace does not know how the terminal before “{name}” was opened. So “{name}” asks before it acts and does not go on by itself after a limit. What VibeSpace still knows of that terminal (its account, its tools, its Task Groups) goes along; all else is that of any new session.');

/** WHAT CARRIES THE WINDOW'S NAME. Much is kept under the window as well as under its conversation, for what is made before a conversation has an id: a job's owner, an approval of the vault, a page, a
 *  design, a grant. Once a window has gone on with another conversation its name answers for NOTHING made before that: the one it left is found by its own id, and the next has an id from its first
 *  moment. `goneOn`: it has (or its program may have). The five after it are the only readers: since when the name stands for what runs here now (a job's owner is the window AND this moment), the name
 *  the vault keeps its approvals by, the names a grant may stand under beside the conversation's own id, and that id with them */
const windowSince = (s) => (goneOn(s) && Number(s._letGoAt) > 0 ? Number(s._letGoAt) : Number(s && s.createdAt) || 0);
const windowScope = (s, id) => (goneOn(s) ? `${id}.${Number(s._letGoAt) || 0}` : String(id));
/** row B-f7b2: WHOSE ARE THE RIGHTS UNDER A WINDOW'S NAME as its program is proven to have left the conversation of `n` → 'its': that one's, as ever. A window that began as a COPY on a paired machine was served by its own name till that machine told
 *  its conversation: what was given then is the copy's. 'copy': it goes whole, for the first one such a window leaves is known to have begun there, and by its program's start (`_copyOwn`). 'none': an older one that somebody brought back in it, one begun elsewhere since, one that nobody can tell, and every later one get nothing of it. A chat's own stream tells its id, a branch's too (row B-8656): 'its' */
const rightsOf = (s, n) => { const later = Array.isArray(s._letGoThreads) && s._letGoThreads.length > 0; if (saysFor(s) || !s.host || !(s._forkSourceId || (s._startAs && s._startAs.copy === true))) return 'its'; return !later && s._copyOwn === true && n.begun === true ? 'copy' : 'none'; };
/** …THAT IT BEGAN AS A COPY has to be known behind its first going-on too, and its source goes with the one that is left. `copy` in how it was started says it; one that an earlier release opened has it from here on, noted before anything of that one is let go → what the record holds from now on, or null: it is there, or it is no such window */
const copyNoted = (s) => (!saysFor(s) && s.host && s._forkSourceId && !(s._startAs && s._startAs.copy === true) ? { ...(s._startAs || startAsRunning(s)), copy: true } : null);
/** …and every key a live window answers to by itself: its conversation's id, then its name while that stands (a grant made before the conversation had an id) */
const windowKeys = (s, id) => [...new Set([heldIdOf(s), ...windowNames(s, id, { browser: false })])].filter(Boolean).map(String);

/** A CHAT OF THIS COMPUTER LET `cid` GO JUST NOW (row B-8656): its own line said so, and the registry of the programs, which a program writes by itself, may name the one before for a moment still. For that long nothing is posted by what it names (src/server/window-standing.js inboxes) */
const LEFT_MS = 2000, justLeft = (s, cid, now) => { const ago = now - Number((s && s._letGoAt) || 0); return saysFor(s) && !s.host && Array.isArray(s._letGoThreads) && s._letGoThreads[s._letGoThreads.length - 1] === cid && ago >= 0 && ago < LEFT_MS; };

/** MAY A LIVE WINDOW RUN CONVERSATION `id`? Every id its program may be running: the held one; the last one until it is proven left; the one its program was
 *  last heard to name, by its lock or by a call of its own. It only ever closes a door: what is held is asked of the id fields. `but` = a window that does not count */
const mayRunIds = (s) => { const n = nobodyOf(s); return n ? [...new Set([n.left ? null : n.was, n.named, n.heard])].filter(Boolean) : [heldIdOf(s)].filter(Boolean); };
const RAN_MAX = 16;
/** WOULD THE WINDOW GO ON WITH THE ONE THAT RUNS THERE, as itself, at a person's first message to it (row B-0848, step two)? One that somebody brought back in a Claude terminal of this computer: never one that the program's own word says was made here
 *  and that could not be proven so (a clear, a branch: `fresh`, `brought`), and a branch of the one the window held only where that word says that it was brought back. Whether it may, is asked at that message */
const olderHere = (s) => { const n = nobodyOf(s); return !!n && n.left === true && !!n.named && !n.fresh && byRecord(s) && !s.host && (['older', 'known', 'held'].includes(n.why) ? n.brought !== false : n.why === 'branch' && n.brought === true); };
/** the program of a window that is nobody runs `x` now. `ran` = what it ran on the way, an older one brought back or one of another window: none is ever the window's own, but what a person left one of
 *  them out of, the next one begun there is left out of too */
function runsNow(n, x) { if (n.named !== x) { delete n.brought; delete n.stays; } if (n.named && n.named !== x && n.named !== n.was) n.ran = [...(n.ran || []).filter((y) => y !== n.named), n.named].slice(-RAN_MAX); n.named = x; }
/** the names that one is left out with: the conversation the window was left with, and what ran in between */
const leftWith = (n) => [...new Set([n.was, ...(n.ran || [])])].filter(Boolean);
/** since when the window has run `x`, as far as is known: the one before, since it let another go for it; one brought back on the way, since the window is nobody; else since its own beginning */
const ranSince = (s, n, x) => Number(x === n.was ? n.before && n.before.at : (n.ran || []).includes(x) && n.since) || Number(s.createdAt) || 0;
/** …AND ONE THAT IS NOT TAKEN AS THE WINDOW'S OWN, though it comes from one its program ran (row B-1222): its head names as its parent a conversation of leftWith, or one that waits here (`owed`), or the call of the
 *  window's own program said that a clear began it. The proof may only be missing (a home that keeps no births, a hub started again in between). Leaving out too much is the safe side, so it is left out of
 *  what those are; nothing else of the window's goes to it, for it may have been made elsewhere. Never one that another window holds or let go, as far as the hub's notes reach.
 *  NEVER ONE THAT SHOWS IT WAS NOT MADE HERE: an old branch that was only brought back has nothing to do with this window. `came` is how the program said it began, by its own call ('clear', 'fork': made here · 'resume':
 *  brought back); where no such word is remembered its file's birth tells (`born`, null: not known), held against the moment the window began to run the one it was made of (`since`: ranSince), less the chain's own minute.
 *  Once (`done`, the window's own `_outDone`): an entry a person takes off stays off, wherever the terminal goes in between → those names, or null */
const UNPROVEN = 'unproven';
function leftWithToo(n, x, { held, from = null, came = '', born = null, since = 0, owed = [], done = [] }) {
  const ours = from ? from !== x && (leftWith(n).includes(from) || owed.includes(from)) : came === 'clear';
  const brought = came === 'resume' || (came !== 'clear' && came !== 'fork' && born !== null && born < since - GRACE_MS);
  return held === false && ours && !brought && !(done || []).includes(x) ? [...new Set([...leftWith(n), from])].filter((y) => y && y !== x) : null;
}
function windowMayRun(sessions, id, { but = null, on } = {}) {   // `on`: the machine that start is for (null: this computer), where it is known: another one's terminal runs nothing of it, though a copy of that conversation may lie there
  const by = (runs) => [...(sessions || [])].find(([wid, s]) => wid !== but && s && (on === undefined || (s.host || null) === (on || null)) && runs(s)) || null;
  return id ? by((s) => nobodyOf(s) && mayRunIds(s).includes(id)) || by((s) => holdsOpen(s, id)) : null;   // (one that has it in front, or may, goes before one that only has it open still)
}

/** A START OF A CONVERSATION THAT AN OPEN TERMINAL RUNS, OR MAY RUN, IS REFUSED BY NAME (`resume-in-terminal`, the sister of `resume-fork-waits`): no start ends a program that lives and whose end nobody asked
 *  for. `name` the conversation's, `window` the terminal's, `inId` its id for the page's press; `cannotTell`: the conversation it was opened for, not proven left. `unnamed`: what a credential's road hands on */
const IN_TERMINAL = i18nKey('“{name}” runs in the terminal “{window}”. To open it here, that terminal is terminated, and what its program is doing now ends.');
const MAY_BE_IN_TERMINAL = i18nKey('The terminal “{window}” may still run this conversation; VibeSpace cannot tell. To open it here, that terminal is terminated, and what its program is doing now ends.');
function inTerminalRefusal({ id, name, window, inId, cannotTell = false }) {
  const key = cannotTell ? MAY_BE_IN_TERMINAL : IN_TERMINAL, params = { name: name || String(id || '').slice(0, 8), window: window || 'Session' };
  return { code: 'resume-in-terminal', resumeId: id, inId, maybe: cannotTell, unnamed: cannotTell ? 'an open terminal may still run this conversation: the user ends that terminal before it is resumed' : 'this conversation runs in an open terminal: the user ends it there before it is resumed',
    i18n: { key, params }, message: key.replace(/\{(\w+)\}/g, (m, k) => params[k]) };
}
/** …AND OF ONE THAT THE PROGRAM OF A LIVING WINDOW HOLDS OPEN, whichever it has in front (row B-449d: Codex lets go of none it had open, a helper's among them; found by the conversation's own file, src/writer-sweep.js `held`). A terminal is ended for it as above, on a person's
 *  yes; a chat is not: the way is that chat, or a copy (`resume-in-chat`). `win` = [its id, the session] */
const HELD_IN_TERMINAL = i18nKey('“{name}” is open in the terminal “{window}”. To open it here, that terminal is terminated, and what its program is doing now ends.');
const HELD_IN_CHAT = i18nKey('“{name}” is open in the chat “{window}”, and two programs must not write one conversation. Go to that chat, or make a copy (Fork…).');
function heldInWindow({ id, name, win: [wid, s] }) {
  const chat = s.mode === 'chat', key = chat ? HELD_IN_CHAT : HELD_IN_TERMINAL, r = inTerminalRefusal({ id, name, window: s.name, inId: wid }), message = key.replace(/\{(\w+)\}/g, (m, k) => r.i18n.params[k]);
  return { ...r, message, i18n: { ...r.i18n, key }, ...(chat ? { code: 'resume-in-chat', unnamed: 'this conversation is open in a chat: the user ends that chat, or makes a copy of the conversation' } : {}) };
}
/** …of the live window [wid, s] that may run `id`, or has it open still behind another one (holdsOpen) */
const refusedBy = ([wid, s], id, name) => (!(nobodyOf(s) && mayRunIds(s).includes(id)) && holdsOpen(s, id) ? heldInWindow({ id, name, win: [wid, s] }) : inTerminalRefusal({ id, name, window: s.name, inId: wid, cannotTell: !!(nobodyOf(s) && nobodyOf(s).named !== id) }));

/** WHAT A HOOK SAYS OF ITS OWN PROGRAM (three headers of data/bin/vibespace-hook.mjs) → { id, source, parents: [{ pid, start, file }], whole } or null: an older hook, or a claim that is no id.
 *  `parents`: the processes above the hook, the nearest first; `file` names the program file a process runs (its device and number, never a path); `whole`: the list reached the top */
const HEADER = Object.freeze({ id: 'x-vibespace-conversation', source: 'x-vibespace-source', parents: 'x-vibespace-parents' });
const PARENTS_MAX = 8;
/** the processes that a call says it came from, the nearest first → { parents: [{ pid, start, file }], whole: the list reached the top } */
function lineOf(headers, max) {
  const said = String((headers || {})[HEADER.parents] || ''), whole = said.endsWith('.'), parents = [];
  for (const one of (whole ? said.slice(0, -1) : said).split(',').slice(0, max)) {
    const m = /^(\d{1,10}):(\d{1,20}):([0-9a-f]{0,40})$/.exec(one); if (!m) break;
    parents.push({ pid: Number(m[1]), start: m[2], file: m[3] });
  }
  return { parents, whole };
}
function callOf(headers) {
  const h = headers || {}, id = String(h[HEADER.id] || '');
  if (!idOk(id)) return null;
  const { parents, whole } = lineOf(h, PARENTS_MAX);
  return { id, source: /^[a-z]{1,20}$/.test(String(h[HEADER.source] || '')) ? String(h[HEADER.source]) : '', parents, whole: whole && parents.length > 0 };
}

/** THE TOKEN A WINDOW'S AGENT HANDS, read in ONE place: its header, else the body's (`body: false`: a route that never took one there). The gate below and every
 *  route that looks a window up by it read the same words; one that spells its own is red (scripts/test-window-standing.mjs) */
const agentTokenOf = (req, { body = true } = {}) => String((req.headers && req.headers.authorization) || '').replace(/^Bearer\s+/i, '') || (body ? String((req.body && req.body.token) || '') : '');

/** WHAT A WINDOW THAT IS NOBODY MAY STILL ASK BY ITS TOKEN, a closed list; each of them answers for a window that is nobody by itself. All else is refused at the one gate
 *  (src/server/window-standing.js gate), whatever its path begins with: the token names the window, never the path */
/** …and the two of them that say somebody spoke to the conversation the call names: a message is sent to it, or its answer ends (row B-69d0) */
const SPEAKS = Object.freeze(['/api/agent/prompt-context', '/api/agent/stop-check']);
const OPEN_PATHS = Object.freeze(['/api/agent/task-context', '/api/agent/prompt-context', '/api/agent/prompt-context/carried', '/api/agent/stop-check', '/api/agent/sign-in-notice', '/api/editor/open']);
/** …AND WHAT ITS AGENT IS TOLD, by what the window stands at. `code`: what a refused tool answers with */
const SENTENCE = Object.freeze({
  checking: { code: 'window_checking', text: 'VibeSpace is checking which conversation this terminal runs now. Try again in a moment.' },   // ui-words: read by a program, not by a person
  'went-on': { code: 'window_went_on', text: 'This terminal went on with another conversation, so VibeSpace\'s tools are off here. The terminal shows the user the ways on.' },   // ui-words: read by a program, not by a person
  before: { code: 'command_of_another', text: 'This command was started by another conversation, which ran in this terminal before the one that runs there now. VibeSpace\'s tools answer a command of this terminal in the name of the conversation in front, so this one is not answered. Start it again in the conversation that is to speak.' },   // ui-words: read by a program, not by a person
  unknown: { code: 'window_went_on', text: 'VibeSpace cannot tell which conversation this terminal runs now, so its tools are off here. It asks again at the user\'s next message; the terminal shows the user the ways on.' },   // ui-words: read by a program, not by a person
});
/** …of a chat (row B-8656): it is nobody for one thing alone, and nothing but that write is waited for */
const CHAT_SENTENCE = Object.freeze({
  checking: { code: 'window_checking', text: 'This chat has just begun a new conversation, and VibeSpace is saving what the user left the one before it out of. Try again in a moment.' },   // ui-words: read by a program, not by a person
  'went-on': { code: 'window_went_on', text: 'This chat went on with a new conversation, and VibeSpace could not save yet what the user left the one before it out of. Its tools are off here until it is saved; it tries again at the user\'s next message, and the chat says why.' },   // ui-words: read by a program, not by a person
});
const sentenceOf = (s, at) => (saysFor(s) && CHAT_SENTENCE[at]) || SENTENCE[at];
/** A PERSON'S NARROWER WORD THAT IS NOT WRITTEN YET for a conversation begun in a terminal (src/server/window-standing.js leftOut), by the code of the store that refused it: 'locked': the vault marks that row, and is
 *  locked · 'unread': nobody can read now who is left out of what · 'full': a list takes no further entry, and `full` says which: { kind, name }, the word its window goes by and the name a person sees there, '' where none
 *  is known (src/server/may-use.js rowName) · 'list': any other (the write failed) */
const OUT_WHY = Object.freeze({ vault_locked: 'locked', too_many: 'full', store_owed: 'unread', store_unreadable: 'unread', grants_unread: 'unread', vault_use_marks_unread: 'unread' });
/** …as a record holds it → a list, or null */
const fullBack = (f) => (f && typeof f.kind === 'string' && f.kind ? { kind: f.kind.slice(0, 40), name: typeof f.name === 'string' ? f.name.slice(0, 200) : '' } : null);
/** …and what is known of such a one: `gives`: whose saved settings it takes, and `stood`: those settings as it began (row B-69d0, stated-picks asBegan) · `spoken`: somebody has spoken to it · `saved`: how it runs and who pays for it is saved with it (src/server/window-standing.js owedGoes), and which mode, effort and account VibeSpace wrote there:
 *  the note its window compares with at a Restart, once it has taken it (resume-continuity savedPicksOf) */
const owedMarks = (o) => { const saved = savedPicksOf(o && o.saved), stood = o && idOk(o.gives) ? stoodBack(o.stood) : null; return { ...(o && idOk(o.gives) ? { gives: o.gives } : {}), ...(stood ? { stood } : {}), ...(o && o.spoken === true ? { spoken: true } : {}), ...(saved ? { saved } : {}) }; };
/** …as its record takes it: that how it runs is saved, once that list is on disk (`landing`: not yet, one hub's memory) */
const outOwedKept = (list) => list && list.map(({ landing = false, quiet, saved, ...o }) => ({ ...o, ...(saved && !landing ? { saved } : {}) }));
const outOwedBack = (raw) => { const l = (Array.isArray(raw) ? raw : []).filter((o) => o && idOk(o.id)).slice(-RAN_MAX).map((o) => ({ id: o.id, kind: ['branch', UNPROVEN].includes(o.kind) ? o.kind : 'clear', after: (Array.isArray(o.after) ? o.after : []).filter(ranOk).slice(-RAN_MAX - 1), why: ['locked', 'unread', 'full'].includes(o.why) ? o.why : 'list', ...(fullBack(o.full) ? { full: fullBack(o.full) } : {}), ...owedMarks(o) })); return l.length ? l : null; };
const OUT_LOCKED = i18nKey('“{name}” cannot be opened yet. You left the conversation before it out of a stored secret, and VibeSpace can save that for this one only while the vault is unlocked. Unlock the vault (Unlock… at the top of the page), then open it again.');
const OUT_UNREAD = i18nKey('“{name}” cannot be opened yet: VibeSpace cannot read right now what the conversation before it is left out of. Try again in a moment.');
const OUT_LIST = i18nKey('“{name}” cannot be opened yet: you left the conversation before it out of a permission, and VibeSpace could not save that for this one.');
const OUT_FULL = i18nKey('“{name}” cannot be opened yet: you left the conversation before it out of “{row}”, and the list of who is left out there is full. Take an entry off that list, then open it again.');
const OUT_FULL_NAMED = i18nKey('“{name}” cannot be opened yet: you left the conversation before it out of “{kind} · {row}”, and the list of who is left out there is full. Take an entry off that list, then open it again.');
/** a start of it is refused by name (`resume-left-out`), so that it opens nowhere wider than the one before it. `full` = which list is (OUT_WHY); `words`: the param that is an interface word, said in the reader's language */
function leftOutRefusal({ id, name, why = 'list', full = null }) {
  const at = why === 'full' ? full : null, key = why === 'locked' ? OUT_LOCKED : why === 'unread' ? OUT_UNREAD : !at ? OUT_LIST : at.name ? OUT_FULL_NAMED : OUT_FULL;
  const params = { name: name || String(id || '').slice(0, 8), ...(!at ? {} : at.name ? { kind: at.kind, row: at.name } : { row: at.kind }) };
  return { code: 'resume-left-out', resumeId: id, unnamed: 'what the user left the conversation before it out of is not saved for this one yet, so it is not opened', i18n: { key, params, ...(at ? { words: [at.name ? 'kind' : 'row'] } : {}) }, message: key.replace(/\{(\w+)\}/g, (m, k) => params[k]) };
}
/** …AND OF A RESTART OF A TERMINAL NOBODY HAD SPOKEN IN (`restart-left-out`, row B-9a0f): it has ended, and no new one was begun where what it was left out of could not be saved for that one */
const ANEW_LOCKED = i18nKey('The terminal ended, and no new one was started. You had left it out of a stored secret, and VibeSpace can save that for a new one only while the vault is unlocked. Unlock the vault (Unlock… at the top of the page), start a new session, and leave it out there again.');
const ANEW_LIST = i18nKey('The terminal ended, and no new one was started. You had left it out of a permission, and VibeSpace could not save that for a new one. Start a new session, and leave it out there again.');
const ANEW_UNREAD = i18nKey('The terminal ended, and no new one was started. VibeSpace cannot read right now what that terminal was left out of, so it cannot say the same of a new one. Try again in a moment with a new session.');
const anewRefusal = (why) => { const key = why === 'locked' ? ANEW_LOCKED : why === 'unread' ? ANEW_UNREAD : ANEW_LIST; return { code: 'restart-left-out', i18n: { key, params: {} }, message: key }; };
/** …AND SAID BEFORE ANYTHING ENDS, where the hub knows it by then (src/server/window-standing.js anewHeld): the terminal runs on → { key, params } */
const HELD_LOCKED = i18nKey('This terminal was not restarted, and nothing was ended. You left what ran in it out of a stored secret, and VibeSpace can save that for a new one only while the vault is unlocked. Unlock the vault (Unlock… at the top of the page), then press Restart again.');
const HELD_LIST = i18nKey('This terminal was not restarted, and nothing was ended. You left what ran in it out of a permission, and VibeSpace cannot save that for a new one now.');
const HELD_FULL = i18nKey('This terminal was not restarted, and nothing was ended. You left what ran in it out of a permission, and the list of who is left out there is full. Take an entry off that list, then press Restart again.');
const HELD_UNREAD = i18nKey('This terminal was not restarted, and nothing was ended. VibeSpace cannot read right now what it was left out of. Try again in a moment.');
const anewHeldWords = (why) => ({ key: { locked: HELD_LOCKED, unread: HELD_UNREAD, full: HELD_FULL }[why] || HELD_LIST, params: {} });
/** WHICH CONVERSATIONS A START'S OWN TYPED ARGUMENTS BRING BACK (those the adapter's `bringsBack` said yes to) → { ids: named by a whole id after `--resume` · last: `--continue`, the last one of the start's own folder ·
 *  any: a list to pick from, a name, a pull request, which reach other folders too }: of the last two, which one is not known before it runs */
const WHOLE_ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
function typedBack(args) {
  const ids = []; let last = false, any = false;
  const words = (args || []).map(String), end = words.indexOf('--');   // (behind the program's own separator every word is text)
  (end < 0 ? words : words.slice(0, end)).forEach((a, i, all) => {
    const m = /^(?:--resume|-r)(?:=?(.+))?$/.exec(a), v = m && (m[1] || all[i + 1] || ''); if (m && WHOLE_ID.test(v)) ids.push(v.toLowerCase());
    else if (/^(?:--continue(?:=.*)?|-p*c)$/.test(a)) last = true;
    else if (m || /^(?:--(?:from-pr|teleport)(?:=|$)|-p*[cr])/.test(a)) any = true;
  });
  return { ids, last, any: any || !(last || ids.length) };
}
/** …AND OF A PROGRAM THAT DOES IT BY A WORD OF ITS OWN (Codex: `resume`; one that names its conversation is taken for the Resume it is, codex.js typedResume): does that start bring one back that is not known before it runs → true: it is asked as `any` above */
const listsBack = (backend, args) => { const { threadLocks } = capsOf(backend), words = (args || []).map(String), end = words.indexOf('--'); return threadLocks === true && (end < 0 ? words : words.slice(0, end)).includes('resume'); };
/** …the form of such an id: it carries the moment it was made (discovery-facts madeAt); a Claude's does not */
const madeByCodex = (id) => /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-/i.test(String(id || ''));
/** the refusals of a start that end by themselves: who asked for it by itself waits (a wake: src/server/delivery-wake.js) */
const WAITS_FOR_WINDOW = Object.freeze(['resume-in-terminal', 'resume-in-chat', 'resume-left-out']);
/** what a window that is nobody stands at → a key of SENTENCE, or null: it is somebody */
const standsAt = (s) => { const n = nobodyOf(s); return !n ? null : !n.why ? 'checking' : n.left ? 'went-on' : 'unknown'; };

/** WHOSE CALL IS IT. `wrapperPid` = the window's own wrapper, `locks` = Map(pid → the lock file of that pid, as read; only the parents'; `{ unreadable: true }`: a program of the kind has one there that names no
 *  writer, torn or of a build that writes none). The window's own program is the writer of the lock NEAREST THE WRAPPER (a launcher that starts the program again is above it, a program the program runs is below
 *  it). `known` = the window's program as told before, where it still lives: it counts as one though its lock was not read whole this time, else a program inside it would pass for it. Not known, a nearest lock
 *  that names no writer is no answer, never a reason to judge the next one down (claude-lock-capture pickClaudeLock has the same rule). `source` = how the caller began its conversation: a living program that goes
 *  on names a clear, a resume or a compaction, so a START of a program while the known one lives is another program's
 *  → { is: 'own', witness } · { is: 'other' }: a program inside it, or one in the background that kept the window's token · { is: 'unread' }: nothing here can tell */
function whoseCall({ parents = [], whole = false, source = '' } = {}, { wrapperPid = null, locks = new Map(), known = null } = {}) {
  if (!parents.length || !(Number(wrapperPid) > 1)) return { is: 'unread' };
  const at = parents.findIndex((p) => p.pid === Number(wrapperPid));
  if (at < 0) return { is: whole ? 'other' : 'unread' };
  const inside = parents.slice(0, at), torn = (p) => (locks.get(p.pid) || {}).unreadable === true, wrote = (p) => { const l = locks.get(p.pid); return !!l && !torn(p) && String(l.procStart || '') === p.start; };
  const own = Math.max(inside.map(wrote).lastIndexOf(true), known ? inside.findIndex((p) => p.pid === known.pid && p.start === known.start) : -1);
  if (own < 0 || inside.map(torn).lastIndexOf(true) > own) return { is: 'unread' };
  const w = inside[own];
  if ((known && source === 'startup') || inside.slice(0, own).some((p) => wrote(p) || torn(p) || (!!w.file && p.file === w.file))) return { is: 'other' };
  return { is: 'own', witness: { pid: w.pid, start: w.start } };
}

/** WHAT THE LOCK OF ITS PROGRAM SAYS → { id, at, first, cwd, version } or null: no answer (gone, torn, another process under that number). `at` = the moment the program went on with
 *  that id by its own clock, else the start of the program (its first id carries no moment of its own: `first`) */
function lockSays(lock, witness) {
  if (!lock || !witness || !idOk(lock.sessionId) || Number(lock.pid) !== witness.pid || String(lock.procStart || '') !== String(witness.start)) return null;
  const at = Number(lock.sessionSince) > 0 ? Number(lock.sessionSince) : Number(lock.startedAt) || 0;
  return { id: lock.sessionId, at, first: !(Number(lock.sessionSince) > 0), cwd: typeof lock.cwd === 'string' ? lock.cwd : '', version: typeof lock.version === 'string' ? lock.version.slice(0, 40) : '' };
}

/** IS `x` THIS WINDOW'S OWN NEXT CONVERSATION? All of it holds, or it is not:
 *    the hub never held it (`held`: true = another live window runs it; 'known' = this one or another had it before, or a kept record names it; null = the kept records are not read yet)
 *    a clear    its head names no parent, and its first dated record is no earlier than the moment the program went on with it (GRACE_MS)
 *    a branch   its head names the conversation this window held at THIS going-on, and its file was born after the hub last heard that one run here
 *  `head` = headOf's answer or null (no file) · `born` = its file's birth, null where this home keeps none · `was` = the conversation held, or the one that waits its head names · `heardAt` = when it was last heard here
 *  `made` (a program whose id tells its own making, row B-9a0f): 'before': older than the moment it was taken up here, by more than the two could lie apart, so it was brought back, though that was within the minute
 *  → { own: 'clear' | 'branch' } · { not: a word of WHY } for good · { wait: a word of WHY } the next look may tell */
function beganHere({ held, head, moment, was, born = null, heardAt = 0, made = null }) {
  if (held) return { not: held === 'known' ? 'known' : 'held' };
  if (held === null) return { wait: 'no-answer' };
  if (!head) return { wait: 'no-file' };
  if (!(head.at > 0)) return { wait: 'no-file' };
  if (head.parent) {
    if (!was || head.parent !== was) return { not: 'older' };
    return made !== 'before' && born !== null && heardAt > 0 && born >= heardAt ? { own: 'branch' } : { not: 'branch' };
  }
  return made !== 'before' && moment > 0 && head.at >= moment - GRACE_MS ? { own: 'clear' } : { not: 'older' };
}

/** WHAT ONE LOOK MEANS. `n` = the fact as it stands · `says` = lockSays' answer · `mine(id)` = may this window take back the conversation it ran last (no other window may run it, no start of it is on its way)
 *  → { to: 'back' } it is `was` again · { to: 'left', named } the lock names another: `was` is proven left · { to: 'stay' } nothing is told: the next look, or the next call */
function lookSays(n, says, { mine = () => true } = {}) {
  if (!says) return { to: 'stay' };
  if (says.id === n.was) return mine(says.id) ? { to: 'back' } : { to: 'left', named: says.id };
  return { to: 'left', named: says.id };
}

/** (`invites`: a message to it, and the window goes on with it as itself · `stays`: why it did not at the last one: row B-0848, step two) WHAT A PAGE IS TOLD of a window that is nobody, or null → { is: 'asking' | 'other' | 'unknown', named, why, since, was, fresh, late, out } (`other`: its program runs a conversation this window is not; `out`: that one is not
 *  written yet where the one before it is left out, and why (OUT_WHY): no press opens it elsewhere; `unproven`: nor is it the window's once that is written; not while a look waits for that write, a moment: `quiet` · `ran`: it ran in this very window, which let it go for the next one, and was brought back) */
function standingShown(s, now = Date.now()) {
  const n = nobodyOf(s); if (!n) return null;
  const out = (s._outOwed || []).find((o) => o.id === n.named && !o.quiet) || null;
  return { ...(out ? { out: out.why, ...(out.full ? { full: out.full } : {}), ...(out.kind === UNPROVEN ? { unproven: true } : {}) } : {}), is: !n.why ? 'asking' : n.named && n.left ? 'other' : 'unknown', named: n.named, why: n.why, since: n.since, was: n.left ? null : n.was, ...(n.fresh ? { fresh: true } : {}), ...(olderHere(s) && !out ? (n.stays ? { stays: n.stays } : n.calls && !n.noWord && n.why !== 'held' ? { invites: true } : {}) : {}), ...(n.left && (s._letGoThreads || []).includes(n.named) ? { ran: true } : {}), late: now - n.since >= SAID_MS };
}
/** …and of one that has let a conversation go, or null → { was, hand }: the last one, and the Task Groups somebody put that one in by hand (`listing` = the groups whose list names a conversation): what the window's
 *  start gave is owed to the next one too, those are not */
function wentOn(s, listing = () => []) {
  const was = goneOn(s) && Array.isArray(s._letGoThreads) ? s._letGoThreads[s._letGoThreads.length - 1] : null; if (!was) return null;
  if (s._home) return { was, hand: [] };   // (what runs there is an older one, with groups of its own)
  const given = new Set([s._initialGroupId, ...(s._initialGroupIds || [])]), hand = listing(`${s.backend || 'claude'}:${was}`).filter((g) => !given.has(g.id)).map((g) => g.title).slice(0, 5);
  return { was, hand };
}

module.exports = { sentenceOf, endsIn, hasLeft, leftOf, helperRan, LEFT_MS, justLeft, LOOKS_MS, FIRST_MS, firstWaits, IN_TERMINAL, MAY_BE_IN_TERMINAL, wentOn, startAs, startAsRan, startAsNew, startAsNow, startOver, START_NOT_KNOWN, START_NOT_KNOWN_SAID, answeredIn, OUT_WHY, outOwedBack, outOwedKept, owedMarks, windowKeys, leftOutRefusal, anewRefusal, anewHeldWords, typedBack, listsBack, madeByCodex, nobodyYet, WAITS_FOR_WINDOW, RAN_MAX, goneOn, saysFor, idOk, windowSince, windowScope, rightsOf, copyNoted, windowNames, CALL_MS, GRACE_MS, SAID_MS, WHY, runsNow, leftWith, leftWithToo, ranSince, UNPROVEN, HEADER, PARENTS_MAX, agentTokenOf, OPEN_PATHS, SPEAKS, SENTENCE, standsAt, standsFor, byRecord, byLocks, locksThere, holdsOpen, nobodyOf, nobodyKept, nobodyBack, standingBack, homeBack, frontsBack, olderHere, heldIdOf, mayRunIds, windowMayRun, inTerminalRefusal, heldInWindow, refusedBy, callOf, lineOf, whoseCall, lockSays, headOf, beganHere, lookSays, standingShown };
