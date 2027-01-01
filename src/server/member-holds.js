'use strict';
// WHO IS ON HOLD (piece 3 of spending; the design's «hold», int359 2026-12-31) — ORCH: the one keeper of the holds of the teams. A member that is held starts nothing the person did not type, from the end of its turn until the hold ends;
// what comes for it is kept where it lay and goes in then.
//   · THE FACT stands on the member's row in the team's record (src/team-record.js heldOf / withHeld, one writer: src/task-groups.js writeLed). Nothing here is a second copy: who is held is read there at every question.
//   · THE GATE asks `heldNow` before every turn nobody typed (src/server/spend-guard.js onHoldFact) and refuses by the name `on-hold`; whatever it refused waits for the lift of THAT hold, by the hold's own id (`hold:<id>`), which stays
//     where the conversation's id changes.
//   · A HOLD ENDS IN ONE PLACE (`ends`), whoever ends it: its hour, a word of the lead's, the person's own words. In this order: the fact comes off and is ON THE DISK, then its program hears of it (`onEnd`), then the gate says the lift.
//     The other way round a hub that stops between the two would hold somebody again whose messages had gone in.
//   · ITS HOUR is this module's clock, one a hold, set anew at a start; one that passed while nobody ran ends at once. The fact itself holds no longer than its hour (heldOf), so a late clock lets nobody start too late and nobody be held.
// It asks no vendor, starts no turn and tells nobody: what is said of it is its callers' (src/server/team-acts.js).
const crypto = require('crypto');
const TR = require('../team-record.js');
const { sameConversation } = require('../task-membership.js');
const { saying, carry } = require('./trail.js'), WHO = require('./who-acts.js');   // the book of decisions: whose hold it was, for what, and who ended it

const LONGEST_TIMER_MS = 20 * 24 * 3600e3;   // (a clock of Node's counts 24.8 days at the most: a later hour is looked at again then)
const HEARS_MS = 5000;                       // …and nobody who hears of an end holds up what waited longer than this
const RETRY_MS = 60e3;                        // an end that could not be written is tried again
/** what waits for a hold of which nobody can say yet whether it stands: the hub is starting, or the Task Groups cannot be read. It waits on, and is told as they are read */
const unsure = new Set();
const NOT_KNOWN = 'hold-not-known';   // what a turn that nobody typed waits for where neither the store nor its copy can be read: no hold's own name
const newId = () => `hold-${crypto.randomBytes(8).toString('hex')}`;

/**
 * @param {object} o
 * @param {() => object|null} o.tasks      the Task Groups' store
 * @param {object|null} o.kept   who was on hold as that store was read last (src/server/holds-kept.js)
 * @param {(s: object) => string|null} o.keyOf   a live session's conversation, as the store writes it; null: it has none yet
 */
function create({ tasks, kept = null, keyOf = () => null, now = () => Date.now(), log = (m) => console.log(m), setTimer = (fn, ms) => { const t = setTimeout(fn, ms); if (t && t.unref) t.unref(); return t; }, clearTimer = (t) => clearTimeout(t), gateFree = (id, at) => require('./spend-guard.js').noteGateFree([id === NOT_KNOWN ? 'hold-unread' : 'on-hold'], at, [`hold:${id}`]) } = {}) {
  const timers = new Map(), ending = new Map(), hears = new Set(), sees = new Set(), changed = (T) => { for (const fn of sees) { try { fn(T); } catch (e) { log(`[hold] ${T}: who is on hold could not be shown (${(e && (e.code || e.name)) || 'an error'})`); } } }; let closed = false;   // hold id → its clock · the ones that are ending: the gate stays shut for each until its program was told, and has said what it stopped · who hears of an end
  const store = () => { const tk = tasks(); return tk && !tk.isHeldUnread() ? tk : null; };   // (null: nobody can put a hold or end one now)
  /** THE STORE CANNOT BE READ: who is on hold is not known from it. Then the copy says it, and what a program has in its own hands stays as it is (src/server/hold-wrappers.js) */
  const unread = () => { const tk = tasks(); return !!tk && tk.isHeldUnread(); }, wrote = new Set(), asides = new Map();   // …to whom the person wrote meanwhile, by every name each goes by: whatever holds it is over · what the wrappers said of a goal meanwhile: hold id → goal
  /** every hold of the living teams, its hour passed or not → [{ T, key, …the hold }] */
  const all = () => { const tk = store(); return tk ? tk.teams().flatMap((T) => TR.holds((tk.get(T) || {}).led).map((h) => ({ T, ...h }))) : []; };
  const names = (session, cid) => [cid, session && keyOf(session), session && session._webuiId ? `webui:${session._webuiId}` : null].filter(Boolean).map(String);
  /** IS THIS CONVERSATION HELD NOW, by its id or by its session → { T, key, id, until, how, by, why, at, goal? } | null */
  function heldNow(session, cid) {
    if (unread()) return keptFor(names(session, cid));
    const tk = store(), mine = tk ? names(session, cid) : []; if (!mine.length) return null;
    for (const T of new Set(mine.flatMap((k) => tk.teamsWith(k)))) { const t = tk.get(T), h = TR.heldOf(t.led, t.sessions, mine, now()); if (h) return { T, ...h }; }
    for (const h of ending.values()) if (mine.some((k) => sameConversation(k, h.key))) return h;   // (its fact is off, and what waited goes when its program has answered: nothing passes between the two)
    return null;
  }
  /** …out of the copy. One that cannot be read either says nothing of anybody: then no turn starts that nobody typed, until one of the two reads (what waits so waits as for any hold that cannot be looked up: `stands`). What a person types or presses never comes by here */
  const spokenTo = (k) => [...wrote].some((w) => sameConversation(w, k)), endingNow = (mine) => [...ending.values()].find((h) => mine.some((k) => sameConversation(k, h.key))) || null;
  const copied = () => { const rows = kept ? kept.rows() : []; return rows && rows.filter((h) => !spokenTo(h.key) && !(h.until !== null && now() >= h.until)); };
  function keptFor(mine) {
    if (!mine.length) return null; const over = endingNow(mine); if (over) return over; if (mine.some(spokenTo)) return null; const rows = copied(); if (!rows) return { T: null, key: mine[0], id: NOT_KNOWN, until: null, how: 'unread', by: null, why: '', at: now() };
    const h = rows.find((x) => mine.some((k) => sameConversation(k, x.key))); return h ? { ...h } : null;
  }
  /** whoever is held now, each by the name its team has for it: for whoever asks about many at once (the list of the groups) */
  const heldKeys = () => (unread() ? [...new Set([...(copied() || []), ...ending.values()].map((h) => h.key))] : store() ? [...all().filter((h) => !(h.until !== null && now() >= h.until)), ...ending.values()].map((h) => h.key) : []);
  /** does the hold `id` stand (its hour not passed), or is it ending still? What waits for its lift asks so, set behind its end or not */
  const stands = (id) => { if (!store() && !closed) { unsure.add(id); return true; } return standsNow(id); }, standsNow = (id) => ending.has(id) || all().some((h) => h.id === id && !(h.until !== null && now() >= h.until));

  function arm(h) {
    disarm(h.id); if (closed || h.until === null) return;
    timers.set(h.id, setTimer(() => { timers.delete(h.id); const is = all().find((x) => x.id === h.id); if (!is || is.until === null) return; if (now() < is.until) { arm(is); return; } ends(is, { by: 'clock' }).catch(() => { }); }, Math.min(LONGEST_TIMER_MS, Math.max(0, h.until - now()))));
  }
  function disarm(id) { const t = timers.get(id); if (t !== undefined) { clearTimer(t); timers.delete(id); } }

  /** PUT ON HOLD, or the hour of the one that stands changed (its id stays: what waits for it waits on) → { ok, hold, was } | { ok: false, code }. Answered once it is on the disk: whoever put it there may count on it over a stop of the hub */
  async function put(T, key, { until = null, how, by = null, why = '' } = {}) {
    const tk = store(); if (!tk) return { ok: false, code: 'not_ready' };
    const at = now(), had = TR.holds((tk.get(T) || {}).led).find((h) => sameConversation(h.key, key)) || null, stood = had && !(had.until !== null && at >= had.until) ? had : null;
    const held = TR.heldRow({ id: stood ? stood.id : newId(), until, how, by, why, at, ...(stood && stood.goal ? { goal: stood.goal } : {}) }); if (!held || (until !== null && until <= at)) return { ok: false, code: 'hour_passed' };
    if (had && !stood) await ends({ T, ...had }, { by: 'clock' });   // (one whose hour passed a moment ago: it ends first, and what waited for it goes)
    saying({ why: held.why }, () => tk.writeLed(T, 'who is on hold', (led) => TR.withHeld(led, key, held, at)));
    arm({ T, key, ...held }); const kept = await tk.persisted();
    if (!kept) { if (!stood) known.delete(held.id); WHO.as(WHO.hub('not-saved'), () => tk.writeLed(T, 'who is on hold', (led) => TR.withHeld(led, key, stood ? TR.heldRow(stood) : null, at))); disarm(held.id); if (stood) arm({ T, ...stood }); else gateFree(held.id, now()); changed(T); return { ok: false, code: 'not_written' }; }   // (whoever shows it had seen it stand for a moment)
    changed(T); return { ok: true, hold: { T, key, ...held }, was: stood };
  }
  /** THE GOAL OF ITS PROGRAM, set aside by the wrapper: its words stand with the hold (`goal` null: it is back) → was it written */
  function goalAside(id, goal) { if (unread()) { asides.set(id, goal); return true; } const h = all().find((x) => x.id === id), tk = store(); return !!h && !!tk && tk.writeLed(h.T, 'the goal of one that is on hold', (led) => { const { T: _, key: __, goal: ___, ...rest } = h; return TR.withHeld(led, h.key, goal ? { ...rest, goal } : rest, now()); }); }

  /** THE END OF A HOLD, the one place. `by`: 'clock' | 'lead' | 'person' | 'gone' (it is no member any more) → { ok, hold } | { ok: false, code }. Twice: the second one finds nothing and says so */
  async function ends(h, { by, who = null } = {}) {
    const is = all().find((x) => x.id === h.id); if (!is || ending.has(h.id)) return { ok: false, code: 'not_held' };
    const its = carry(), does = (fn) => (by === 'clock' ? WHO.as(WHO.hub('time-over'), () => saying({ under: [], why: null }, fn)) : fn());   // (whoever ends it, for the book of decisions: its hour is nobody's act, whoever asked just then; and a later try is still theirs)
    ending.set(h.id, is); disarm(h.id);
    let done = false; try {
      const tk = store(); if (tk) { does(() => tk.writeLed(is.T, 'who is on hold', (led) => TR.withHeld(led, is.key, null, now()))); done = await tk.persisted(); if (!done) WHO.as(WHO.hub('not-saved'), () => tk.writeLed(is.T, 'who is on hold', (led) => TR.withHeld(led, is.key, TR.heldRow(is), now()))); }
    } catch (e) { done = false; log(`[hold] ${is.key}: ${(e && (e.code || e.name)) || 'an error'} as its end was written`); }
    if (!done) { ending.delete(h.id); disarm(h.id); if (!closed) timers.set(h.id, setTimer(() => { timers.delete(h.id); its(() => ends(is, { by, who })).catch(() => { }); }, RETRY_MS)); log(`[hold] ${is.key}: its end could not be written, so it stands; tried again in a minute`); return { ok: false, code: 'not_written' }; }
    await over(is, by, who); return { ok: true, hold: is };
  }
  /** …what follows an end that is on the disk: its program hears first, then what waits for it is asked again */
  async function over(h, by, who = null) {
    const waits = []; ending.set(h.id, h);
    for (const fn of hears) { try { const r = fn({ ...h, endedBy: by, who }); if (r && typeof r.then === 'function') waits.push(r.catch((e) => log(`[hold] ${h.key}: somebody could not be told of its end (${(e && (e.code || e.name)) || 'an error'})`))); } catch (e) { log(`[hold] ${h.key}: somebody could not be told of its end (${(e && (e.code || e.name)) || 'an error'})`); } }
    if (waits.length) await Promise.race([Promise.all(waits), new Promise((r) => { const t = setTimeout(r, HEARS_MS); if (t.unref) t.unref(); })]);
    ending.delete(h.id); gateFree(h.id, now()); changed(h.T);
  }
  /** `key`: the member, or the hold's own name, which stays where the conversation's id changes */
  const lift = (T, key, o) => { if (unread()) return Promise.resolve({ ok: false, code: 'not_ready' }); const h = all().find((x) => x.T === T && (x.id === key || sameConversation(x.key, key))); return h ? ends(h, o) : Promise.resolve({ ok: false, code: 'not_held' }); };
  /** the person wrote to it: whoever it is, held or not → the promise of its end | null: it is not held */
  function personWrote(session, cid) { const h = heldNow(session, cid); if (unread()) { if (h && !ending.has(h.id)) for (const k of names(session, cid)) wrote.add(k); return null; } return h ? ends(h, { by: 'person' }) : null; }   // (the store cannot be read: it is over from here on, and written as the store reads again)

  /** WHO IS HELD CHANGED BY ANOTHER HAND (a member left, was put away, its team is gone; a copy of the store was put back): the clocks go by what stands, and what waited for a hold that is no more is asked again. `known`: the holds as this module last saw them */
  let known = new Map();
  function look() {
    if (closed || !store()) return; const was = known, is = new Map(all().map((h) => [h.id, h])), gone = [...was.values()].filter((h) => !is.has(h.id) && !ending.has(h.id));
    known = is; for (const h of is.values()) if (!timers.has(h.id) && !ending.has(h.id)) arm(h);
    for (const h of gone) if (!spoken.delete(h.id)) { disarm(h.id); over(h, 'gone'); }
    for (const id of [...unsure]) { unsure.delete(id); if (!standsNow(id)) gateFree(id, now()); }
    for (const h of is.values()) if (spokenTo(h.key) && !ending.has(h.id)) ends(h, { by: 'person' }).catch(() => { }); wrote.clear();
    for (const [id, goal] of [...asides]) { asides.delete(id); if (is.has(id) && !ending.has(id)) goalAside(id, goal); }
    if (kept) kept.keep(all());
    // …and whoever shows them hears where one stands now that was not seen before (its team was put away and is back), or stands under another id of its conversation
    for (const T of new Set([...is.values()].filter((h) => { const x = was.get(h.id); return !x || x.key !== h.key || x.until !== h.until; }).map((h) => h.T))) changed(T);
  }
  const spoken = new Set();   // …of those the end was said here already
  hears.add((h) => { if (h.endedBy !== 'gone') spoken.add(h.id); });
  return { unread, /** the holds as they can be shown: out of the store, or out of the copy while that cannot be read */ shown: () => (unread() ? copied() || [] : all()), /** it is ending: its fact is off, and its program is being asked */ isEnding: (id) => ending.has(id), heldNow, heldKeys, stands, all, put, lift, personWrote, goalAside, look, onEnd: (fn) => { hears.add(fn); return () => hears.delete(fn); }, onChange: (fn) => { sees.add(fn); return () => sees.delete(fn); }, start: look, stop: () => { closed = true; for (const id of [...timers.keys()]) disarm(id); } };
}

// THE HUB'S ONE KEEPER, for whoever asks without having been handed it (the gate): none yet, nobody is held
let shared = null;
const configure = (o) => { if (shared) shared.stop(); shared = create(o); return shared; };
const heldNow = (session, cid) => (shared ? shared.heldNow(session, cid) : null), heldKeys = () => (shared ? shared.heldKeys() : []), stands = (id) => { if (shared) return shared.stands(id); unsure.add(id); return true; };
/** the Task Groups changed, by whatever hand (src/server/task-groups-wiring.js) */
const looked = () => { try { if (shared) shared.look(); } catch (e) { console.warn(`[hold] a change of the Task Groups was not looked at (${(e && (e.code || e.name)) || 'an error'})`); } };

/** THE PERSON WROTE TO IT, said by each road of the hub on which that comes (a message, a line in a terminal or in the interactive form): its hold is over, and what waited goes in behind the words. Whoever is not held costs one look */
const wrote = (session, cid = null) => { try { const p = shared && shared.personWrote(session, cid); if (p) p.catch(() => { }); return !!p; } catch { return false; } };

module.exports = { create, configure, shared: () => shared, heldNow, heldKeys, stands, wrote, looked, newId, LONGEST_TIMER_MS, RETRY_MS };
