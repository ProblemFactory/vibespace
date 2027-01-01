'use strict';
/**
 * conversation-delete.js — ORCH (row B-333c; 主开发 r19476, r19478, r19514; lane lg-vault-file): A PERSON DELETES A CONVERSATION ⇒ kb-file-structure «A CONVERSATION IS DELETED». Nothing here knows a store: what stands where is the table of src/delete-places.js,
 * and who takes it away is handed in by name (`places`: src/server/conversation-delete-wiring.js).
 *
 * THE ACT, IN ITS ORDER. 1. Refused by name where it runs, may still run, is being started, moved or repaired, or its background work runs, on whichever machine: it is ended first, by the person. 2. The act stands on the disk (src/server/deleted-list.js). 3. The program's own
 * files, if the person left that box on: what could bring everything back goes first. Where they do not go (their machine does not answer, the disk refuses, the program does not take them away) the conversation stays in the list, and the answer says where
 * its file still lies. Nobody tries that again behind the person's back. 4. Only then is its id a deleted one. 5. Every place that VibeSpace keeps, one behind the other. One that cannot now, for its list is not read or its machine is away, is OWED: it
 * stands in the act on the disk and is asked again, at the next start and as its list reads.
 * NOTHING IS OWED OF A CONVERSATION THAT STAYS IN THE LIST (the box off, or its own file did not go): it may be begun again, get a name, a letter, and all that is new. What could not go is told at the press, and the person deletes it once more.
 * A HUB THAT WAS STOPPED BEFORE THE FILES WENT asks first whether somebody went on with the conversation since, in a terminal that may be closed again by now (`wentOn`): then the act is over, and nothing goes.
 * TWICE IS ONCE: a place that is asked again finds nothing and says so, so an act that broke off in its middle is gone through from its first place that is left.
 * NOTHING OF ANOTHER CONVERSATION: each place is handed the ids and the windows that are this one's, and takes what stands under them, never what merely names them.
 */
const { GOES } = require('../delete-places.js');
const ORDER = Object.freeze(Object.keys(GOES)), OWN = 'program-files';
const NEEDS_NO_FILE = Object.freeze(['search', 'layouts']);   // these come back by themselves while the program's own file stands, and a window of a conversation that stays in the list may stay too
const AGAIN_MS = 10 * 60000;
const codeOf = (e) => String((e && (e.code || e.name)) || 'an error').slice(0, 60);

/** `places[name](act, step)` → { went } (a count, or true/false) · { none: true }: nothing of it there · { left: code }: not now; whatever it throws is its code.
 *  `live(who)` → null, or why it cannot be deleted now: { code, …facts for the sentence } · `wentOn(act)` → was one of its files written since the act began? */
function create({ list, places, live = () => null, wentOn = () => false, told = () => { }, log = (l) => console.warn(l), now = Date.now, againMs = AGAIN_MS } = {}) {
  const going = new Map(); let timer = null, stopped = false;
  const missing = ORDER.filter((p) => typeof places[p] !== 'function');
  if (missing.length) throw new Error(`conversation-delete: nobody takes away ${missing.join(', ')}`);
  /** the places that are left of an act, one behind the other → { went: [names], left: { name: code } } */
  async function goThrough(act) {
    const went = [], left = {};
    for (const name of ORDER) {
      if (name === OWN || !act.left.includes(name)) continue;
      let r = null; try { r = await places[name](act); } catch (e) { r = { left: codeOf(e) }; }
      if (r && r.left) left[name] = String(r.left).slice(0, 60); else if (!r || !r.none) went.push(name);
    }
    return { went, left };
  }
  async function run(who, { own }) {
    const act = { key: `${who.program}:${who.conv}`, program: who.program, conv: who.conv, ids: [...new Set([who.conv, ...(who.ids || [])])], windows: [...new Set(who.windows || [])], holders: who.holders || {}, runs: who.runs || {}, hosts: [...new Set([...(who.host ? [who.host] : []), ...(who.hosts || [])])], own: own === true, at: now(), left: ORDER.filter((p) => p !== OWN || own === true) };
    const noted = await list.begin(act); if (!noted) return { ok: false, code: list.held() ? 'deleted_unread' : 'not_on_disk' };   // nothing was taken away
    return over(noted);   // (with what an earlier act of it still owes)
  }
  /** from wherever it stands to its end → what the person is told */
  async function over(act, { late = false } = {}) {
    if (late && act.own && act.left.includes(OWN)) {   // a hub that was stopped between the note and the files: nothing is gone yet, and no start of ours was let in since. Who runs it in a terminal by now has gone on with it: the act is over
      const no = await live(act); if (no && !/^(?:runs|may_run|fork_waits|work_runs|moving)$/.test(no.code)) { later(); return { ok: false, ...no }; }
      const on = no ? no.code : await wentOn(act) ? 'written_since' : null;
      if (on) { log(`[delete] a deletion of ${act.program} that a stop of the hub cut off is not done: the conversation goes on (${on})`); await list.left(act.key, []); return { ok: false, ...(no || { code: on }) }; }
    }
    let file = 'stays', why = null;   // the program's own file: 'gone' · 'none' (it keeps none that we know of) · 'stays' (the box was off, or `why`)
    if (act.own && act.left.includes(OWN)) {
      let r = null; try { r = await places[OWN](act); } catch (e) { r = { left: codeOf(e) }; }
      if (r && r.left) { why = String(r.left).slice(0, 60); act.own = false; } else { file = r && r.none ? 'none' : 'gone'; if (!await list.mark(act)) log('[delete] a deleted conversation\'s id is not on the disk yet: the store writer goes on trying'); }
    } else if (act.own) file = 'gone';   // (gone through that far before a restart)
    act.left = act.left.filter((p) => p !== OWN && (act.own || !NEEDS_NO_FILE.includes(p)));
    await list.left(act.key, act.left, '', { own: act.own });
    const { went, left } = await goThrough(act);
    await list.left(act.key, act.own ? Object.keys(left) : [], Object.entries(left).map(([p, c]) => `${p}: ${c}`).join(', ').slice(0, 400));
    log(`[delete] a conversation of ${act.program}: its own file ${file}${why ? ` (${why})` : ''}, ${went.length} place(s) had something of it${Object.keys(left).length ? `; ${act.own ? 'owed' : 'not done'}: ${Object.entries(left).map(([p, c]) => `${p} (${c})`).join(', ')}` : ''}`);
    if (!late || went.length) try { told({ program: act.program, conv: act.conv, ids: act.ids, windows: act.windows, file }); } catch (e) { log(`[delete] the pages were not told (${(e && e.code) || 'an error'})`); }
    if (act.own && Object.keys(left).length) later();
    return { ok: true, file, ...(why ? { why } : {}), ...(act.keptOn ? { keptOn: act.keptOn } : {}), left: Object.keys(left) };
  }
  /** what is owed is asked again: at the start, as a list reads that could not, and every AGAIN_MS while something is */
  async function again() {
    if (stopped || list.held()) return 0;
    let n = 0;
    for (const act of list.owed()) if (!act.own) await list.left(act.key, []);   // it stayed in the list, and a stop of the hub cut the act off: the person sees it there
    for (const act of list.owed()) if (!going.has(act.key)) { list.going(act.ids, true); const p = over(act, { late: true }); going.set(act.key, p); try { await p; n++; } catch (e) { log(`[delete] what is owed of a deletion could not be done (${(e && e.code) || 'an error'})`); } finally { going.delete(act.key); list.going(act.ids, false); } }
    if (list.owed().length) later();
    return n;
  }
  function later() { if (timer || stopped) return; timer = setTimeout(() => { timer = null; again().catch((e) => log(`[delete] not asked again (${(e && e.code) || 'an error'})`)); }, againMs); timer.unref?.(); }
  list.whenRead(() => { again().catch(() => { }); });
  return {
    /** THE PRESS: `who` = { program, conv, ids, windows, host } → { ok: true, file, why?, left } | { ok: false, code, … }: nothing was taken away */
    async remove(who, { own = true } = {}) {
      const key = `${who.program}:${who.conv}`, ids = [...new Set([who.conv, ...(who.ids || [])])]; if (going.has(key)) return { ok: false, code: 'going' };
      // first no start is let in, then it is looked whether one is in: whichever came first, one of the two is refused
      const p = (async () => { let no = null; try { no = await live(who); } catch (e) { throw Object.assign(e instanceof Error ? e : new Error(String(e)), { before: true }); } return no ? { ok: false, ...no } : run(who, { own }); })(); going.set(key, p); list.going(ids, true);
      try { return await p; } finally { going.delete(key); list.going(ids, false); }
    },
    again, owed: () => list.owed(),
    stop() { stopped = true; if (timer) clearTimeout(timer); timer = null; },
  };
}
module.exports = { create, ORDER, OWN };
