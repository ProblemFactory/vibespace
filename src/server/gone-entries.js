'use strict';
/**
 * ORCH — WHAT ONLY THE HUB ADDED TO THE LISTS OF WHO MAY USE WHAT GOES AGAIN, once its conversation cannot come back (row B-2484, 主开发 r17759).
 * A terminal that is cleared, or branches, has a next conversation: it is left out of what the one before is left out of (row B-0848), and has what was ticked for its window (row B-604a). Each is one entry more
 * in a list that takes LIST_MAX, and most of those conversations are gone the next day. This file asks, and the store takes them off (grants-store.js afterLook, by the PURE rule of grant-model.js).
 *
 *  · WHICH: the ones that carry the hub's own mark, never one that a person wrote or saved (GM.laidIn). The mark names the program whose conversation it is.
 *  · CANNOT COME BACK: that program's own file of it is not there, its folder read whole (`files`: the one reader of who is still there, channels-wiring.js). A program whose files say nothing of that (every one but Claude: `FILES_OF` there) is passed over before any
 *    walk. A folder that did not answer, and one where not even a conversation that a window of this machine names has its file (the program writes somewhere else, as it may where another folder is named for it: `writesElsewhere` there) say nothing of anybody, and the
 *    journal says so, once for each cause. A file that is a link which leads nowhere now is there: its own conversation stands, and no other for it.
 *  · NOBODY RUNS OR AWAITS IT: no live window shows it, has it among those it left, or is owed something for it; no record of a window names it; the store waits to leave nobody out beside it (`awaited`). Where that cannot be told, nobody is judged.
 *  · TWICE, at least a week apart (GM.LOOKS_APART_MS): the first look writes its instant beside the entry, a later one takes the entry off, after the folders were read anew. One that is there again loses the instant.
 *  · WHEN: once a day, and at once where a list is full, for that list alone (the store's `onFullList`). There too only what had its first look a week ago goes; where nothing has, the list is full, and says so.
 *
 * create({ grants, judges, files, awaited, endGrants, log, timers, now, random }) → { start, stop, look, full }
 *   grants()                 the store
 *   judges(program)          may its files say that a conversation is gone for good: asked before they are read
 *   files()                  → a promise of (program) → { has(id) → boolean, whole, why: what keeps it from being that } | null: a program whose files nobody reads; or of null
 *   awaited()                → { names: { has(id) }: the conversations somebody still names, here: those of them that a window of this machine has or had }, or null: it cannot be told now
 *   endGrants(resources)     the engine of the keys takes these grants whole → how many
 */
const GM = require('../grant-model.js');
const DAY_MS = 24 * 3600 * 1000, FIRST_MS = 30 * 60 * 1000, WANDER_MS = 2 * 3600 * 1000, FULL_APART_MS = 10 * 60 * 1000;
const errWord = (e) => String((e && (e.code || e.name)) || 'an error');

// WHY NOBODY COULD BE JUDGED, in the journal's words
const UNTOLD = Object.freeze({
  records: 'the records of the windows are not all read yet',
  files: 'no folder of theirs was read',
  unread: 'the folder it writes them in was not read to its end',
  named: 'another folder is named for it, in VibeSpace\'s environment or by the login shell of its terminals',
  shell: 'the login shell of its terminals does not say which folder it writes them in',
  nowhere: 'not one that a window here names is in the folder that was read, so it writes them somewhere else',
});

function create({ grants, judges = () => true, files, awaited, endGrants = () => 0, log = console, timers = { set: setTimeout, clear: clearTimeout }, now = () => Date.now(), random = Math.random }) {
  let timer = null, running = null, stopped = false;
  const fullAt = new Map();   // list → when it was last looked at for being full
  const untold = new Set();   // what was said of a look that could judge nobody: each cause once in a life of the hub
  function saysUntold(why, program = null) {
    const k = `${program}:${why}`; if (stopped || untold.has(k)) return; untold.add(k);
    log.log(`[grants] who is gone for good cannot be told${program ? ` of the conversations of ${program}` : ''}: ${UNTOLD[why]}. What VibeSpace had added for them stands, and it asks again each day (this is said once)`);
  }
  /** who of `list` is gone for good → (id, program) → true · false: its file is there, or somebody names it · null: nobody can tell; or null: nobody can tell of any */
  async function judge(list) {
    if (!awaited()) { saysUntold('records'); return null; }
    const of = await files(), still = awaited(); if (!of || !still) { saysUntold(of ? 'records' : 'files'); return null; }   // (asked after the walk: a window may have taken one meanwhile)
    const word = new Map(), here = [...still.here];
    for (const program of new Set(list.map((x) => x.program))) {
      const f = of(program), known = !!f && f.whole === true && here.some((id) => f.has(id)); let open = false;
      for (const { key } of list.filter((x) => x.program === program)) { const w = still.names.has(key) || (f && f.has(key)) ? false : known ? true : null; if (w === null) open = true; word.set(`${program}:${key}`, w); }
      if (open && f) saysUntold(f.whole === true ? 'nowhere' : Object.hasOwn(UNTOLD, f.why) ? f.why : 'unread', program);
    }
    return (id, program) => { const w = word.get(`${program}:${id}`); return w === undefined ? null : w; };
  }
  const due = (x, at) => x.looked > 0 && x.looked <= at && at - x.looked >= GM.LOOKS_APART_MS;
  /** ONE LOOK, over every list or the `only` one → what it did, or null: it could not be told, and nothing was written */
  async function once(only) {
    const at = now(), list = grants().laidOnes({ only }).filter((x) => judges(x.program) && (!x.looked || x.looked > at || due(x, at))); if (!list.length) return { gone: 0, looked: 0, back: 0 };   // (one between its two looks is asked at the second)
    let say = await judge(list); if (!say) return null;
    if (list.some((x) => due(x, at) && say(x.key, x.program) === true)) {   // an entry goes by what the disk says as it goes, not by what it said a walk ago
      const first = say, second = await judge(list); if (!second) return null;
      say = (id, program) => { const b = second(id, program); return b === true && first(id, program) !== true ? null : b; };
    }
    if (stopped) return null;
    const r = grants().afterLook(say, { only }); if (!r.ok) return null;
    const went = r.gone + (r.grants.length ? endGrants(r.grants) : 0);
    if (went) { log.log(`[grants] ${went} ${went === 1 ? 'entry' : 'entries'} VibeSpace had added for conversations that are gone for good: taken off who may use what`); payWaits(); }
    return { gone: went, looked: r.looked, back: r.back };
  }
  /** …and where room was made, whoever waits to be left out is asked for again */
  function payWaits() { try { grants().payLeftOut(); } catch (e) { const cause = errWord(e); log.warn(`[grants] who waits to be left out could not be asked for again (${cause}); that comes with the next look that makes room, or as the vault is unlocked`); } }
  /** one at a time: whoever asks while one runs has the next (what was full may not have been in the one that runs) */
  function look({ only = null } = {}) {
    const mine = (running || Promise.resolve()).then(() => (stopped ? null : once(only))).catch((e) => { const cause = errWord(e); log.warn(`[grants] who is gone for good could not be asked (${cause}): nothing was taken off`); return null; });
    running = mine; mine.finally(() => { if (running === mine) running = null; }); return mine;
  }
  /** a list that takes no more: its own look now */
  function full({ door, resource }) {
    const k = GM.rowKey(door, String(resource)), at = now(); if (stopped || at - (fullAt.get(k) || -Infinity) < FULL_APART_MS) return null;
    fullAt.set(k, at); if (fullAt.size > 500) fullAt.delete(fullAt.keys().next().value);
    return look({ only: { door, resource } });
  }
  const next = (ms) => { if (stopped) return; timer = timers.set(() => { timer = null; look().then(() => next(DAY_MS + Math.floor(random() * WANDER_MS))); }, ms); if (timer && timer.unref) timer.unref(); };
  return { look, full, start() { grants().onFullList(full); next(FIRST_MS + Math.floor(random() * FIRST_MS)); }, stop() { stopped = true; if (timer) timers.clear(timer); timer = null; } };
}

/** WHO IS STILL NAMED (`awaited`): by a live window (`sessions`), by the record of one (`records()` → { rows, couldName(id): may one that cannot be read name it } | null: they are not all read yet), by the store's own list of whom it waits to leave out (`owed`: [{ to, from }]) */
function awaitedOf({ sessions = [], records = () => null, owed = () => [] }) {
  const names = new Set(), here = new Set(), add = (local, ...ids) => { for (const id of ids.flat(3)) if (typeof id === 'string' && id) { names.add(id); if (local) here.add(id); } };
  const had = (h) => ((h && h.rows) || []).map((r) => r.had || []), outs = (l) => (Array.isArray(l) ? l : []).map((o) => (o ? [o.id, o.after || []] : [])), left = (l) => (Array.isArray(l) ? l : []).map((t) => (typeof t === 'string' ? t : (t && t.id) || null));
  const may = (n) => (n ? Object.values(n) : []);   // (a window that is nobody: every conversation it may run now, or did)
  for (const s of sessions) if (s) add(!s.host, GM.conversationKeysOf(s), s.claudeSessionId, s.backendSessionId, s._begunId, left(s._letGoThreads), outs(s._outOwed), s._outDone || [], had(s._ticksHere), may(s._nobody));
  const r = records(); if (!r) return null;
  for (const m of r.rows) if (m) add(!m.host, m.claudeSessionId, m.backendSessionId, m.begunId, left(m.letGoThreads), outs(m.outOwed), m.outDone || [], had(m.ticksHere), may(m.nobody));
  for (const w of owed()) if (w) add(false, w.to, w.from || []);
  return { names: { has: (id) => names.has(id) || (typeof r.couldName === 'function' && r.couldName(id)) }, here };
}

module.exports = { create, awaitedOf, DAY_MS, FIRST_MS, FULL_APART_MS };
