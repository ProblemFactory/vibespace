'use strict';
// THE LIST OF THE IDS THAT CHANGED (row B-f2a0, 主开发 r17366) — PURE. A resume may bring a conversation back under another id (src/copied-from.js), and whoever keeps something by a
// conversation's id follows it: the Task Groups, the message groups, For you, the grants, the status record, who waits for a sign-in (row B-f271), what a person saved with it. Each of them has a file of its own, which may be unreadable at that moment; a
// hub that ended before it read again had forgotten the change. So each change stands in one small list (src/server/id-changes-store.js), and EACH KEEPER HAS IN ITS OWN FILE THE NUMBER
// OF THE LAST CHANGE IT FOLLOWED (`followed`), in the very write that holds the move: the two never disagree. A mark «done» in the list itself would: the move on disk, the mark not yet,
// the earlier id opened again as a conversation of its own, and the next start would take what THAT one has got.
//   · the number IS THE TIME of the change, made increasing, never a count: a keeper that is held cannot be asked for its number, and it may stand above the list's last one (its write
//     landed, the list's did not). By the time a new change is above it; by a count it would get that very number and be taken for followed
//   · a keeper that has NO number (the first start of this version; a file an older one wrote anew) stands at the END of the list as this hub's start found it, never at its begin: what
//     stands there under the earlier id may have come after the change. Where an id changed and that file has no number to stay (it could not be read, its write has not landed, or an older
//     version writes it anew without one), the list keeps where it stood then (`waits`), in the write that holds the change: the next start would take its own end, which is behind that change
//   · each of them writes its number at every change, also where nothing of its own moved: what the earlier id, opened again, gets there afterwards is behind it
//   · a number above the list's last one is «followed»
//   · the list is bounded (CHANGES_MAX, the newest): a keeper behind the bound follows what stands there, and that is said by a code
//   · one who does not keep the changes can ASK this list what a conversation is called now (`calledBy`, row B-aaf5): the jobs, while the Task Groups' file, which keeps them, is held
// No name of a conversation, no path: ids, times and facts.
const { laterMove, laterSpelled, laterCalled } = require('./task-membership.js');   // PURE: the one rule of what a conversation is called now

const CHANGES_MAX = 500;
const ID_RE = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,199}$/, PROGRAM_RE = /^[a-z][a-z0-9-]{0,39}$/;
const idOf = (x) => (typeof x === 'string' && ID_RE.test(x) ? x : null);
const numberOf = (x) => (Number.isSafeInteger(x) && x >= 0 ? x : null);

/** a fork of the earlier id that waited for its first message at the change (its window's name) and the groups its start still owed it (task-groups rekeyConversation `waiting`) */
const forkOf = (f) => { const name = f && idOf(f.name); return name ? { name, owes: (Array.isArray(f.owes) ? f.owes : []).filter((g) => typeof g === 'string' && g).slice(0, 50) } : null; };
/** what that run's note says of who pays, as its id changed: {at: until when it knew of the account that was saved, wall: `at` is the machine's clock, since: one was picked since, off: the one its start put off}, each only where it is said and can be read; none of them: null */
const notedOf = (x) => { const c = x && typeof x === 'object' ? x : {}, at = numberOf(c.at), is = { ...(at === null ? {} : { at, ...(c.wall === true ? { wall: true } : {}) }), ...(c.since === true ? { since: true } : {}), ...(idOf(c.off) ? { off: c.off } : {}) }; return Object.keys(is).length ? is : null; };
/** one change as the file or the hook gives it → { n, from, to, program | null, at, forks, forkWaits, pays?, noted? } or null: no change this can read. `program`: whose conversation it is, as the keyed stores name it (keysOf).
 *  `pays`: the account its run was started on, as it stood then ('subscription': that machine's own login); left out: not known. What a person saved goes on with who pays only where it is that one (src/stated-picks.js savedInto),
 *  or one that waits for its next start: `noted` (notedOf) is what that is judged by, whenever the change is followed (src/stated-picks.js waitsFor); left out: not known, or an older version wrote it */
function changeOf(raw) {
  const c = raw && typeof raw === 'object' ? raw : {}, from = idOf(c.from), to = idOf(c.to), n = numberOf(c.n), at = numberOf(c.at);
  if (!from || !to || from === to || !n || at === null) return null;
  return { n, from, to, program: PROGRAM_RE.test(c.program) ? c.program : null, at, forks: (Array.isArray(c.forks) ? c.forks : []).map(forkOf).filter(Boolean).slice(0, 50), forkWaits: c.forkWaits === true, ...(idOf(c.pays) ? { pays: c.pays } : {}), ...(notedOf(c.noted) ? { noted: notedOf(c.noted) } : {}) };
}
/** what a file holds → { changes: by their numbers, gone: the highest number that left at the bound (0: none), odd: what this version cannot read, kept as it stands } */
function listOf(doc) {
  const all = doc && Array.isArray(doc.changes) ? doc.changes : [];
  return bounded(all.map(changeOf).filter(Boolean), numberOf(doc && doc.gone) || 0, all.filter((c) => !changeOf(c)));
}
function bounded(changes, gone = 0, odd = []) {
  const by = new Map(changes.map((c) => [c.n, c])), sorted = [...by.values()].sort((a, b) => a.n - b.n), over = sorted.slice(0, Math.max(0, sorted.length - CHANGES_MAX));
  return { changes: sorted.slice(over.length), gone: Math.max(gone, over.length ? over[over.length - 1].n : 0), odd: odd.slice(-CHANGES_MAX) };
}
/** where those stand whose file does not say it to stay → { <its name>: the number it counts from where that file has none } */
const placesOf = (doc) => Object.fromEntries(Object.entries(doc && doc.waits && typeof doc.waits === 'object' && !Array.isArray(doc.waits) ? doc.waits : {}).filter(([, n]) => numberOf(n) !== null).slice(0, 50));
/** two lists of one hub: what its file held, and what came while that could not be read */
const joined = (a, b) => bounded([...a.changes, ...b.changes], Math.max(a.gone, b.gone), [...a.odd, ...b.odd]);
/** the number of the last change (0: none) */
const endOf = (list) => (list.changes.length ? list.changes[list.changes.length - 1].n : list.gone);
/** the number a change made at `at` takes: its time, above the list's last and above the highest any keeper has named (`named`) */
const nextNumber = (list, at, named = 0) => Math.max(numberOf(Math.floor(at)) || 1, endOf(list) + 1, named + 1);
/** → { list: with that change, change: as it stands there } or null: it is none */
function withChange(list, facts, named = 0) {
  const change = changeOf({ ...facts, n: nextNumber(list, facts && facts.at, named) });
  return change ? { change, list: bounded([...list.changes, change], list.gone, list.odd) } : null;
}
/** WHAT A KEEPER STILL HAS TO FOLLOW. `followed` = its number (undefined: none), `kept` = where the list keeps it (placesOf), which counts where it has none; `born` = where one
 *  without either stands: the list's end as this hub's start found it; `upTo` = no further than this one
 *  → { from: where it stands, changes: in their order, behind: some that it may not have followed are in the list no more } */
function owedBy(list, followed, { born = 0, kept = null, upTo = Infinity } = {}) {
  const from = numberOf(followed) ?? kept ?? born;
  return { from, changes: list.changes.filter((c) => c.n > from && c.n <= upTo), behind: from < list.gone };
}
/** A CHANGE FOLLOWED LATE, behind later ones that were followed already (`done`: their numbers; the list itself could not be read at the start and a new change came before it did): X to Y
 *  after Y to Z goes to Z, where the rest of that conversation stands by now → the change as it is to be followed, or null: it ends where it began */
function onward(list, change, done) {
  let to = change.to;
  for (const c of list.changes) if (c.n > change.n && done.has(c.n) && c.from === to) to = c.to;
  return to === change.from ? null : { ...change, to };
}
/** the two ids in the form of the keyed stores (`<program>:<id>`: the Task Groups, the status record, For you), or null: not known whose conversation it is */
const keysOf = (change) => (change.program ? [change.from, change.to].map((id) => `${change.program}:${id}`) : null);
/** row B-aaf5: WHAT CONVERSATIONS ARE CALLED NOW, BY THIS LIST ALONE → a function of [{ id, at }] (who was called `id` at the time `at`): in that order { id, at, by? } (task-membership laterCalled), or null at the
 *  place of one this list cannot say. The same rule over the same changes at the same times as the Task Groups' own (task-groups rekeyConversation): one whose program is not known is followed by nobody.
 *  IT SPEAKS OF NAMES TAKEN SINCE ITS OLDEST ENTRY ALONE (主开发 r18250), that one's own among them: a change of before stands in no line here (an earlier version heard it, or it left at the bound), and the
 *  name may be somebody else's by now. By that entry's number, which its time never passes: what an earlier version heard, or the bound took, came earlier (a change that this list could not keep at all is the gap that is left: kb-file-structure «WHILE THAT FILE IS HELD»). Nothing is said where the list is empty, where a later version wrote an entry
 *  into it that this one cannot read, or of an id of no such form */
function calledBy(list) {
  const since0 = list.changes.length && !list.odd.length ? list.changes[0].n : Infinity, map = {}; for (const c of list.changes) { const keys = keysOf(c); if (keys) laterMove(map, ...keys, c.at); }
  const named = laterSpelled(map);
  return (asks) => asks.map(({ id, at }) => { const since = Number(at) || 0; return since < since0 || !idOf(id) ? null : laterCalled(map, named(id), id, since); });
}

module.exports = { CHANGES_MAX, changeOf, listOf, placesOf, joined, endOf, nextNumber, withChange, owedBy, onward, keysOf, numberOf, calledBy };
