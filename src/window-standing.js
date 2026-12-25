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
//                   fresh  a clear went on with it, and that it began here could not be proven
//                   begun, older   what was known of `was` itself: it began in this window, or it was older than it (for when it comes back)
//   its own next  a conversation proven to have begun HERE is taken as the window's own, and the standing is «its own» again
//
// A hook's call only ASKS (a claim, whoever makes it); the lock the program itself keeps is the proof, and only the proof moves a standing.
// This file is the rule alone: what a call means, what a lock says, what proves a beginning. PURE (one require, the table of what each program does): it reads nothing and starts
// nothing. src/server/window-standing.js reads the files, asks on its clock and writes the outcome.
//
// For a terminal that runs Claude on THIS computer, and for nothing else: a chat's program says its id in its own stream, a Codex terminal's
// thread is read by its own witness, another machine's files are not read here, and a computer without process files is left as it was (row B-9eb4).
const { capsOf } = require('./backend-caps.js');

/** when its lock is looked at after a call that names another conversation, counted from that call: one chain a window */
const LOOKS_MS = Object.freeze([50, 250, 1000, 5000, 15000, 60000]);
/** how long a hook's own call waits for one look, inside the three seconds the hook waits for its answer */
const CALL_MS = 800;
/** how much earlier than the moment the program went on the first record of a cleared conversation may stand: the chain's own minute. The two are
 *  written some 20 ms apart, by one clock; the minute is for a computer slower than the ones measured */
const GRACE_MS = 60000;
/** after this long a page is told that it is being asked */
const SAID_MS = 1000;

/** WHY A WINDOW IS NOBODY, a closed list: what the page and the agent's sentence say of it (src/lib/window-standing-view.js has the words) */
const WHY = Object.freeze(['held', 'older', 'branch', 'no-answer', 'no-file', 'no-program', 'record', 'left-out']);

const idOk = (v) => typeof v === 'string' && /^[A-Za-z0-9][\w-]{5,79}$/.test(v);

/** A terminal of this computer whose program can go on with another conversation by itself, and says which one by its own lock (its caps row: Claude) */
const standsFor = (s) => !!s && !s.host && s.mode === 'terminal' && capsOf(s.backend).terminalGoesOn === true && !s.isTmuxView;
/** the fact, or null */
const nobodyOf = (s) => (s && s._nobody && typeof s._nobody === 'object' ? s._nobody : null);
const heldIdOf = (s) => (s && (s.claudeSessionId || s.backendSessionId)) || null;

/** THE FACT AS A RECORD HOLDS IT, or null */
function nobodyKept(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const id = (v) => (idOk(v) ? v : null);
  return { was: id(raw.was), named: id(raw.named), begun: raw.begun === true, older: raw.older === true, gives: id(raw.gives), waits: raw.waits === true, since: Number(raw.since) > 0 ? Number(raw.since) : 0, left: raw.left === true, why: WHY.includes(raw.why) ? raw.why : null, ...(raw.fresh === true ? { fresh: true } : {}), ...(Array.isArray(raw.ran) && raw.ran.some(idOk) ? { ran: raw.ran.filter(idOk).slice(-RAN_MAX) } : {}) };
}
/** …A RECORD THAT LOST IT FAILS CLOSED: the ids of a Claude terminal are empty and it shows that it once held one, so it is no window «before its first id» */
function nobodyBack(s, meta) {
  const m = meta || {}, kept = nobodyKept(m.nobody);
  if (!standsFor(s)) return null;
  if (kept) return heldIdOf(s) ? null : kept;
  if (heldIdOf(s)) return null;
  const gone = (Array.isArray(m.letGoThreads) ? m.letGoThreads : []).filter(idOk), was = idOk(m.begunId) ? m.begunId : gone[gone.length - 1] || null;
  return was ? { was, named: null, since: 0, left: gone.includes(was), why: 'record' } : null;
}

/** …and what a record says of it, at a start of the hub (boot-restore, beside task-membership startBack) */
const standingBack = (s, meta) => ({ _nobody: nobodyBack(s, meta), _nextWaits: !!meta && meta.nextWaits === true, _startAs: standsFor(s) && meta ? startAsBack(meta.startAs) : null });

/** HOW A TERMINAL WAS STARTED, as its create asked it (`_startAs`, the record's `startAs`): what a person's Restart of a window that is nobody begins a NEW conversation with, in the same terminal. A create that brought
 *  a conversation back (or attached to one) names that one's name and groups: they are its own, none of the next one's. `startOver`: the fields of that create laid over the new one's, the absent ones absent */
const START_KEYS = Object.freeze(['model', 'permissionMode', 'effort', 'outputStyle', 'fileCheckpoints', 'worktree', 'extraArgs', 'tools', 'accountId', 'modelLock', 'lockModel', 'lockContext', 'autoResume', 'browserProfileId', 'spawnOriginHint']);
const startAs = (data) => { const back = !!(data.resume || data.keeperSid) && !data.fork; return Object.fromEntries([...START_KEYS, ...(back ? [] : ['sessionName', 'taskId', 'taskIds'])].filter((k) => data[k] !== undefined && data[k] !== null && data[k] !== '').map((k) => [k, data[k]])); };
/** …where its own arguments brought a conversation back (`--continue`, `--resume <id>`): those, the name and the groups are that one's too */
const startAsNew = (as, broughtBack) => (broughtBack ? Object.fromEntries(Object.entries(as).filter(([k]) => !['extraArgs', 'sessionName', 'taskId', 'taskIds'].includes(k))) : as);
/** …and behind the rules of that start (`data` as they left it): a branch runs in the mode, and with what of the tools, its source leaves it, which the page did not name; picked by hand there, it says so. The conversation that a Restart begins in
 *  its place has no more leave than that run had */
const RULED_KEYS = Object.freeze(['model', 'effort', 'permissionMode', 'tools', 'spawnOriginHint']);
function startAsRan(as, data) {
  const hand = !!(data._branch && data._branch.hand), ran = hand ? { ...data, spawnOriginHint: { ...(data.spawnOriginHint || {}), permissionByHand: true } } : data, ruled = startAs({ ...Object.fromEntries(RULED_KEYS.map((k) => [k, ran[k]])), keeperSid: true });
  return { ...Object.fromEntries(Object.entries(as).filter(([k]) => !RULED_KEYS.includes(k))), ...ruled };
}
const startAsBack = (raw) => (raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : null);
/** …with the person's word on going on by itself as it stands NOW (`_autoResume`: its switch is pressed while the window runs, so the create's own words do not know it) */
const startAsNow = (s) => (s && s._startAs ? (typeof s._autoResume === 'boolean' ? { ...s._startAs, autoResume: s._autoResume } : s._startAs) : null);
const startOver = (as) => Object.fromEntries([...START_KEYS, 'sessionName', 'taskId', 'taskIds'].map((k) => [k, as[k]]));

/** WHAT CARRIES THE WINDOW'S NAME. Much is kept under the window as well as under its conversation, for what is made before a conversation has an id: a job's owner, an approval of the vault, a page, a
 *  design, a grant. Once a window has gone on with another conversation its name answers for NOTHING made before that: the one it left is found by its own id, and the next has an id from its first
 *  moment. `goneOn`: it has (or its program may have). The four after it are the only readers: since when the name stands for what runs here now (a job's owner is the window AND this moment), the name
 *  the vault keeps its approvals by, and the names a grant may stand under beside the conversation's own id */
const goneOn = (s) => standsFor(s) && (!!nobodyOf(s) || (Array.isArray(s._letGoThreads) && s._letGoThreads.length > 0));
const windowSince = (s) => (goneOn(s) && Number(s._letGoAt) > 0 ? Number(s._letGoAt) : Number(s && s.createdAt) || 0);
const windowScope = (s, id) => (goneOn(s) ? `${id}.${Number(s._letGoAt) || 0}` : String(id));
const windowNames = (s, id, { browser = true } = {}) => (goneOn(s) ? [] : [`webui:${id}`, browser && s && s._browserKey ? String(s._browserKey) : null].filter(Boolean));

/** MAY A LIVE WINDOW RUN CONVERSATION `id`? Every id its program may be running: the held one; the last one until it is proven left; the one its program was
 *  last heard to name, by its lock or by a call of its own. It only ever closes a door: what is held is asked of the id fields. `but` = a window that does not count */
const mayRunIds = (s) => { const n = nobodyOf(s); return n ? [...new Set([n.left ? null : n.was, n.named, n.heard])].filter(Boolean) : [heldIdOf(s)].filter(Boolean); };
const RAN_MAX = 16;
/** the program of a window that is nobody runs `x` now. `ran` = what it ran on the way, an older one brought back or one of another window: none is ever the window's own, but what a person left one of
 *  them out of, the next one begun there is left out of too */
function runsNow(n, x) { if (n.named && n.named !== x && n.named !== n.was) n.ran = [...(n.ran || []).filter((y) => y !== n.named), n.named].slice(-RAN_MAX); n.named = x; }
/** the names that one is left out with: the conversation the window was left with, and what ran in between */
const leftWith = (n) => [...new Set([n.was, ...(n.ran || [])])].filter(Boolean);
function windowMayRun(sessions, id, { but = null } = {}) {
  if (id) for (const [wid, s] of sessions || []) if (wid !== but && nobodyOf(s) && mayRunIds(s).includes(id)) return [wid, s];
  return null;
}

/** A START OF A CONVERSATION THAT AN OPEN TERMINAL RUNS, OR MAY RUN, IS REFUSED BY NAME (`resume-in-terminal`, the sister of `resume-fork-waits`): no start ends a program that lives and whose end nobody asked
 *  for. `name` the conversation's, `window` the terminal's, `inId` its id for the page's press; `cannotTell`: the conversation it was opened for, not proven left. `unnamed`: what a credential's road hands on */
const i18nKey = (k) => k;
const IN_TERMINAL = i18nKey('“{name}” runs in the terminal “{window}”. To open it here, that terminal is terminated, and what its program is doing now ends.');
const MAY_BE_IN_TERMINAL = i18nKey('The terminal “{window}” may still run this conversation; VibeSpace cannot tell. To open it here, that terminal is terminated, and what its program is doing now ends.');
function inTerminalRefusal({ id, name, window, inId, cannotTell = false }) {
  const key = cannotTell ? MAY_BE_IN_TERMINAL : IN_TERMINAL, params = { name: name || String(id || '').slice(0, 8), window: window || 'Session' };
  return { code: 'resume-in-terminal', resumeId: id, inId, maybe: cannotTell, unnamed: cannotTell ? 'an open terminal may still run this conversation: the user ends that terminal before it is resumed' : 'this conversation runs in an open terminal: the user ends it there before it is resumed',
    i18n: { key, params }, message: key.replace(/\{(\w+)\}/g, (m, k) => params[k]) };
}
/** …of the live window [wid, s] that may run `id` */
const refusedBy = ([wid, s], id, name) => inTerminalRefusal({ id, name, window: s.name, inId: wid, cannotTell: !!(nobodyOf(s) && nobodyOf(s).named !== id) });

/** WHAT A HOOK SAYS OF ITS OWN PROGRAM (three headers of data/bin/vibespace-hook.mjs) → { id, source, parents: [{ pid, start, file }], whole } or null: an older hook, or a claim that is no id.
 *  `parents`: the processes above the hook, the nearest first; `file` names the program file a process runs (its device and number, never a path); `whole`: the list reached the top */
const HEADER = Object.freeze({ id: 'x-vibespace-conversation', source: 'x-vibespace-source', parents: 'x-vibespace-parents' });
const PARENTS_MAX = 8;
function callOf(headers) {
  const h = headers || {}, id = String(h[HEADER.id] || '');
  if (!idOk(id)) return null;
  const said = String(h[HEADER.parents] || ''), whole = said.endsWith('.'), parents = [];
  for (const one of (whole ? said.slice(0, -1) : said).split(',').slice(0, PARENTS_MAX)) {
    const m = /^(\d{1,10}):(\d{1,20}):([0-9a-f]{0,40})$/.exec(one); if (!m) break;
    parents.push({ pid: Number(m[1]), start: m[2], file: m[3] });
  }
  return { id, source: /^[a-z]{1,20}$/.test(String(h[HEADER.source] || '')) ? String(h[HEADER.source]) : '', parents, whole: whole && parents.length > 0 };
}

/** THE TOKEN A WINDOW'S AGENT HANDS, read in ONE place: its header, else the body's (`body: false`: a route that never took one there). The gate below and every
 *  route that looks a window up by it read the same words; one that spells its own is red (scripts/test-window-standing.mjs) */
const agentTokenOf = (req, { body = true } = {}) => String((req.headers && req.headers.authorization) || '').replace(/^Bearer\s+/i, '') || (body ? String((req.body && req.body.token) || '') : '');

/** WHAT A WINDOW THAT IS NOBODY MAY STILL ASK BY ITS TOKEN, a closed list; each of them answers for a window that is nobody by itself. All else is refused at the one gate
 *  (src/server/window-standing.js gate), whatever its path begins with: the token names the window, never the path */
const OPEN_PATHS = Object.freeze(['/api/agent/task-context', '/api/agent/prompt-context', '/api/agent/prompt-context/carried', '/api/agent/stop-check', '/api/agent/sign-in-notice', '/api/editor/open']);
/** …AND WHAT ITS AGENT IS TOLD, by what the window stands at. `code`: what a refused tool answers with */
const SENTENCE = Object.freeze({
  checking: { code: 'window_checking', text: 'VibeSpace is checking which conversation this terminal runs now. Try again in a moment.' },   // ui-words: read by a program, not by a person
  'went-on': { code: 'window_went_on', text: 'This terminal went on with another conversation, so VibeSpace\'s tools are off here. The terminal shows the user the ways on.' },   // ui-words: read by a program, not by a person
  unknown: { code: 'window_went_on', text: 'VibeSpace cannot tell which conversation this terminal runs now, so its tools are off here. It asks again at the user\'s next message; the terminal shows the user the ways on.' },   // ui-words: read by a program, not by a person
});
/** what a window that is nobody stands at → a key of SENTENCE, or null: it is somebody */
const standsAt = (s) => { const n = nobodyOf(s); return !n ? null : !n.why ? 'checking' : n.left ? 'went-on' : 'unknown'; };

/** WHOSE CALL IS IT.`wrapperPid` = the window's own wrapper, `locks` = Map(pid → the lock file of that pid, as read; only the parents'). The window's own program is the writer of the lock
 *  NEAREST THE WRAPPER (a launcher that starts the program again is above it, a program the program runs is below it). `known` = the window's program as told before, where it still lives: it counts as one
 *  though its lock was not read whole this time, else a program inside it would pass for it
 *  → { is: 'own', witness } · { is: 'other' }: a program inside it, or one in the background that kept the window's token · { is: 'unread' }: nothing here can tell */
function whoseCall({ parents = [], whole = false } = {}, { wrapperPid = null, locks = new Map(), known = null } = {}) {
  if (!parents.length || !(Number(wrapperPid) > 1)) return { is: 'unread' };
  const at = parents.findIndex((p) => p.pid === Number(wrapperPid));
  if (at < 0) return { is: whole ? 'other' : 'unread' };
  const inside = parents.slice(0, at), wrote = (p) => { const l = locks.get(p.pid); return !!l && String(l.procStart || '') === p.start; };
  const own = Math.max(inside.map(wrote).lastIndexOf(true), known ? inside.findIndex((p) => p.pid === known.pid && p.start === known.start) : -1);
  if (own < 0) return { is: 'unread' };
  const w = inside[own];
  if (inside.slice(0, own).some((p) => wrote(p) || (!!w.file && p.file === w.file))) return { is: 'other' };
  return { is: 'own', witness: { pid: w.pid, start: w.start } };
}

/** WHAT THE LOCK OF ITS PROGRAM SAYS → { id, at, cwd, version } or null: no answer (gone, torn, another process under that number). `at` = the moment the program went on with
 *  that id by its own clock, else the start of the program (its first id carries no moment of its own) */
function lockSays(lock, witness) {
  if (!lock || !witness || !idOk(lock.sessionId) || Number(lock.pid) !== witness.pid || String(lock.procStart || '') !== String(witness.start)) return null;
  const at = Number(lock.sessionSince) > 0 ? Number(lock.sessionSince) : Number(lock.startedAt) || 0;
  return { id: lock.sessionId, at, cwd: typeof lock.cwd === 'string' ? lock.cwd : '', version: typeof lock.version === 'string' ? lock.version.slice(0, 40) : '' };
}

/** THE HEAD OF A TRANSCRIPT, from its first bytes → { parent, at }: the conversation its first dated record says it was made from (null: none) and that record's date (0: no dated record yet, or a torn one) */
function headOf(text, { whole = true } = {}) {
  const lines = String(text || '').split('\n');
  if (!whole || !String(text || '').endsWith('\n')) lines.pop();   // (a line still being written)
  for (const line of lines) {
    let r = null; try { r = JSON.parse(line); } catch { return { parent: null, at: 0 }; }
    const at = r && typeof r === 'object' ? Date.parse(r.timestamp) : NaN;
    if (!(at > 0)) continue;
    const from = r.forkedFrom && typeof r.forkedFrom === 'object' ? r.forkedFrom.sessionId : null;
    return { parent: idOk(from) ? from : null, at };
  }
  return { parent: null, at: 0 };
}

/** IS `x` THIS WINDOW'S OWN NEXT CONVERSATION? All of it holds, or it is not:
 *    the hub never held it (`held`: another live window, this one before, or a kept record names it; null = the kept records are not read yet)
 *    a clear    its head names no parent, and its first dated record is no earlier than the moment the program went on with it (GRACE_MS)
 *    a branch   its head names the conversation this window held at THIS going-on, and its file was born after the hub last heard that one run here
 *  `head` = headOf's answer or null (no file) · `born` = its file's birth, null where this home keeps none · `was` = the conversation held · `heardAt` = when it was last heard here
 *  → { own: 'clear' | 'branch' } · { not: a word of WHY } for good · { wait: a word of WHY } the next look may tell */
function beganHere({ held, head, moment, was, born = null, heardAt = 0 }) {
  if (held) return { not: 'held' };
  if (held === null) return { wait: 'no-answer' };
  if (!head) return { wait: 'no-file' };
  if (!(head.at > 0)) return { wait: 'no-file' };
  if (head.parent) {
    if (!was || head.parent !== was) return { not: 'older' };
    return born !== null && heardAt > 0 && born >= heardAt ? { own: 'branch' } : { not: 'branch' };
  }
  return moment > 0 && head.at >= moment - GRACE_MS ? { own: 'clear' } : { not: 'older' };
}

/** WHAT ONE LOOK MEANS. `n` = the fact as it stands · `says` = lockSays' answer · `mine(id)` = may this window take back the conversation it ran last (no other window may run it, no start of it is on its way)
 *  → { to: 'back' } it is `was` again · { to: 'left', named } the lock names another: `was` is proven left · { to: 'stay' } nothing is told: the next look, or the next call */
function lookSays(n, says, { mine = () => true } = {}) {
  if (!says) return { to: 'stay' };
  if (says.id === n.was) return mine(says.id) ? { to: 'back' } : { to: 'left', named: says.id };
  return { to: 'left', named: says.id };
}

/** WHAT A PAGE IS TOLD of a window that is nobody, or null → { is: 'asking' | 'other' | 'unknown', named, why, since, was, fresh, late } (`other`: its program runs a conversation this window is not) */
function standingShown(s, now = Date.now()) {
  const n = nobodyOf(s); if (!n) return null;
  return { is: !n.why ? 'asking' : n.named && n.left ? 'other' : 'unknown', named: n.named, why: n.why, since: n.since, was: n.left ? null : n.was, ...(n.fresh ? { fresh: true } : {}), late: now - n.since >= SAID_MS };
}
/** …and of one that has let a conversation go, or null → { was, hand }: the last one, and the Task Groups somebody put that one in by hand (`listing` = the groups whose list names a conversation): what the window's
 *  start gave is owed to the next one too, those are not */
function wentOn(s, listing = () => []) {
  const was = goneOn(s) && Array.isArray(s._letGoThreads) ? s._letGoThreads[s._letGoThreads.length - 1] : null; if (!was) return null;
  const given = new Set([s._initialGroupId, ...(s._initialGroupIds || [])]), hand = listing(`claude:${was}`).filter((g) => !given.has(g.id)).map((g) => g.title).slice(0, 5);
  return { was, hand };
}

module.exports = { LOOKS_MS, IN_TERMINAL, MAY_BE_IN_TERMINAL, wentOn, startAs, startAsRan, startAsNew, startAsNow, startOver, goneOn, windowSince, windowScope, windowNames, CALL_MS, GRACE_MS, SAID_MS, WHY, runsNow, leftWith, HEADER, PARENTS_MAX, agentTokenOf, OPEN_PATHS, SENTENCE, standsAt, standsFor, nobodyOf, nobodyKept, nobodyBack, standingBack, heldIdOf, mayRunIds, windowMayRun, inTerminalRefusal, refusedBy, callOf, whoseCall, lockSays, headOf, beganHere, lookSays, standingShown };
