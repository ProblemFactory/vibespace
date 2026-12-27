'use strict';
/**
 * THE TASK GROUPS STORE HELD UNREAD — the HUB's own fact (lane bl-windows, 主开发's follow): is task-groups.json held right now?
 * Set ONCE by the store's wiring (task-groups-wiring createStore). The hub's doors that judge a LIVE agent from the roster's
 * groups (the channel reach / watch / send, an automation key's reach) HAND it to the pure verdicts as a fact —
 * `groupsUnreadable` — the way the exit, browser and vault doors already pass their unreadable mark; a pure model never holds it
 * (src/grant-model.js rides the device agent's bundle as the release has it).
 */
let heldFn = () => false;
const changeFns = [];
/** the store's own predicate (one setter: task-groups-wiring) */
function setHeld(fn) { heldFn = typeof fn === 'function' ? fn : () => false; }
/** → true while held; a predicate that throws reads as held (fail closed) */
function held() { try { return heldFn() === true; } catch { return true; } }
/** row B-34bd (主开发 r16889): THE STORE READS, AND THE START'S ONE-SHOT REPAIR OF ITS LISTS STILL RUNS (task-groups isRepairing; one setter: task-groups-wiring): it learns the ids
 *  that changed under an earlier version, so until it ends what an old id became is not known, as while held. Of that name alone: whoever asks for groups by a name of now is
 *  answered (`fact` says nothing of it). A predicate that throws reads as learning (fail closed) */
let learningFn = () => false;
function setLearning(fn) { learningFn = typeof fn === 'function' ? fn : () => false; }
function learning() { try { return learningFn() === true; } catch { return true; } }
/** the fact as a spread for a verdict's facts / a principal: `{ groupsUnreadable: true }` while held, else nothing */
const fact = () => (held() ? { groupsUnreadable: true } : {});
/** `onStoreChange(fn)`: fn at EVERY store change — the read again that lifts a hold, and a membership read that LANDS (B-55dc's
 *  settle signal): what waited on an unknown answer asks again then (the browser keeper's waiting group CAP). `noteChange()` is
 *  the store's own signal (task-groups-wiring onChange); a throwing fn is contained. */
function onStoreChange(fn) { if (typeof fn === 'function') changeFns.push(fn); return () => { const i = changeFns.indexOf(fn); if (i >= 0) changeFns.splice(i, 1); }; }
function noteChange() { for (const fn of changeFns.slice()) { try { fn(); } catch { } } }
/** row B-34bd (主开发 r16098 (1)): WHICH CONVERSATION A JOB'S OWNER IS NOW. A job keeps the bare id its owner had when it was made; a resume may have given that
 *  conversation another one since, and the old id may be opened again as a conversation of its own, whose groups are not the job's. Every door that lends a
 *  job its owner's LIVE session asks this one (task-groups ownerIdNow; one setter: task-groups-wiring); a hub with no store wired says the id the job keeps. An
 *  answer that throws names nobody (fail closed) */
let ownerFn = null;
function setOwnerNow(fn) { ownerFn = typeof fn === 'function' ? fn : null; }
function ownerNow(job) {
  const cid = require('../browser-job-principal.js').ownerConversationOf(job);
  if (!cid || !ownerFn) return cid;
  try { return ownerFn(cid, job.owner) || null; } catch { return null; }
}
/** …of a whole list of jobs, in that order (row B-aaf5): what is kept in mind of the changes is gone through once, not once a job (task-groups-wiring ownerIn `all`) */
function ownersOf(jobs) {
  if (!ownerFn || typeof ownerFn.all !== 'function') return jobs.map(ownerNow);
  const { ownerConversationOf } = require('../browser-job-principal.js'), all = jobs.map((job) => ({ cid: ownerConversationOf(job), owner: job.owner })), asked = all.filter((x) => x.cid);
  let now = null; try { now = ownerFn.all(asked); } catch { now = null; }
  const by = new Map(asked.map((x, i) => [x, (now && now[i]) || null])); return all.map((x) => by.get(x) || null);
}
/** …and where what a job's owner is called now is NOT KNOWN: the store held unread, and the list of the changed ids cannot say it either; or the start's repair still learning the ids (task-groups-wiring ownerIn says which one is known then), or its
 *  answer threw (主开发 r16888). The ONE refusal of a door that needs it, one code, in the words of the cause: nothing is ever done under the id of the job's making in its place. null where it is
 *  known, or the job has none */
const OWNER_UNREAD = 'which conversation this job belongs to is not known just now: VibeSpace\'s Task Group list could not be read. It is read again every few minutes — run the same command again then';
const OWNER_LEARNING = 'which conversation this job belongs to is not known just now: after an update VibeSpace once goes through what it kept of its conversations, to learn the ids they had before. That takes two minutes at most — run the same command again then';
const ownerUnread = (job) => (require('../browser-job-principal.js').ownerConversationOf(job) && !ownerNow(job) ? { status: 503, code: 'unavailable', error: !held() && learning() ? OWNER_LEARNING : OWNER_UNREAD } : null);
/** WHAT MANY CONVERSATIONS ARE CALLED NOW, for one who asks it once a start (automation-engine: the rows an automation key opened). `names([{ id, at }])` → their ids now,
 *  in that order, or null: not known yet, ask again. Known = the store is read, and the one-shot repair of its lists, which also learns the ids that changed under an
 *  earlier version, has BEGUN and ended: `begun` (a promise's maker) settles after that beginning, and before it «not repairing» says nothing. `owners` answers each
 *  with the time of its last change too ([{ id, at }]), for one who writes the name down (src/jobs.js followNames). `first(fn)`: fn once, as
 *  soon as that is so; it may be long after the last change of the session list. `begun()`: that beginning has come, so the start's one-shot migrations, which run before it, have landed.
 *  `jobOwners`: the same as THE JOBS ENGINE asks it (row B-aaf5), for ids with their times and nothing more. Its records follow, so what can be said is said at once: while the Task Groups' file is held, and
 *  before that beginning, by the list of the changed ids (task-groups ownersListed), with null at the place of one that list cannot say: asked again, as whatever is owed */
function namesOver({ getTasks, begun = null }) {
  let known = typeof begun !== 'function';
  const store = () => (getTasks && getTasks()) || null, after = known ? Promise.resolve() : Promise.resolve().then(begun).then(() => { known = true; });
  const said = (tk, list) => { if (!tk || held() || tk.isRepairing()) return null; if (!list.length) return []; const now = tk.ownersNow(list); return now.every((o) => o.id) ? now : null; };
  const owners = (list) => said(known ? store() : null, list), jobOwners = (list) => { const tk = store(); return !tk || tk.isRepairing() ? null : held() || !known ? tk.ownersListed(list) : said(tk, list); };
  return {
    begun: () => known, owners, jobOwners,
    names(list) { const now = owners(list); return now && now.map((o) => o.id); },
    first(fn) { return after.then(() => { const tk = store(); if (tk) tk.whenWhole(() => fn()); }).catch((e) => console.warn(`[tasks] what the conversations are called now could not be asked at this start (${(e && e.code) || 'an error'})`)); },
  };
}
/** row B-8e40: …and THE HUB'S ONE such list, for an engine built elsewhere (channels-wiring: whose a draft in the Outbox is now). One setter, the wiring that makes it (mounts-plugins-wiring); a hub with none
 *  says each by the id it is asked by. `whenNames(fn)`: fn when the answer may have become another one: once it is known at this start, and at each store change after (a change of an id, a hold's lift) */
let namesOne = null;
function setNames(n) { namesOne = n && typeof n.owners === 'function' ? n : null; }
const namesNow = (list) => (namesOne ? namesOne.owners(list) : list.map(({ id, at }) => ({ id, at })));
function whenNames(fn) { const off = onStoreChange(fn); if (namesOne && typeof namesOne.first === 'function') namesOne.first(fn); return off; }
module.exports = { setHeld, held, setLearning, learning, fact, onStoreChange, noteChange, setOwnerNow, ownerNow, ownersOf, ownerUnread, namesOver, setNames, namesNow, whenNames };
