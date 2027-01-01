'use strict';
// ON HOLD: WHAT A PROGRAM STARTS BY ITSELF WAITS (the wrappers' half). SHARED: the chat wrappers of Claude and of Codex (data/bin/chat-wrapper.js,
// data/bin/codex-chat-wrapper.js); the hub reads its words. PURE: imports nothing, its clock and its file are its caller's.
//
// A team's lead puts a member on hold until an hour. The hub's gate keeps what WE would send; what the program begins by itself (a timer, a loop, a
// helper's end, a goal) never comes by that gate, so the wrapper stops it, turn by turn, and says at the end what it cost.
//
//   hub → wrapper    {"type":"hold","on":true,"until":<ms|null>,"id":"<this hold>"}      {"type":"hold","on":false,"id":"<this hold>"}
//   at a start       VIBESPACE_HOLD = the first of the two, with `goal` where one is aside: a wrapper that starts anew has a new side file, and a program may go on before a frame can come
//   wrapper → hub    {"type":"webui_hold","on":…,"id":…,"until":…,"by":"hub"|"start"|"clock"|"person","cut":{"timer":n,"helper":n,"message":n,"goal":n,"other":n},"paid":n,"kept":[…],"goal":null|{"state":"aside"|"back"|"kept"|"dropped",…}}
//   the side file    `caps.hold` = HOLD_VERSION, and `hold` = what stands, or (`over`) what ended and the hub has not answered yet: a hub that starts again reads it there
//
// THE LAWS. The turn that runs is never cut. What the person writes ends the hold; a press of theirs does not. The hold's own hour ends the CUTTING, though the hub says nothing, and no more than that: what would begin a turn
// (the goal, a row of ours that waits) goes at the hub's word, for a paid turn is asked about there, or behind the person's. A cut turn whose request had left already is PAID, and said as that. Of what a cut turn was about only a
// timer's words are lost with it (a helper's end and another agent's message stay in the conversation), so they are written down as the timer is set: no line of the program names them later.
const HOLD_VERSION = 1, KEPT_MAX = 30, WORDS_MAX = 4000, GOAL_MAX = 10000, TIMERS_MAX = 60, FAR_MS = 2 ** 31 - 1;
const KINDS = ['timer', 'helper', 'message', 'goal', 'other'];

const words = (t) => (typeof t === 'string' ? t.slice(0, WORDS_MAX) : '');
const none = () => Object.fromEntries(KINDS.map((k) => [k, 0]));
const goalOf = (g) => (g && typeof g === 'object' && g.state === 'aside' && typeof g.words === 'string' && g.words && g.words.length <= GOAL_MAX ? { words: g.words, at: Number.isFinite(g.at) ? g.at : null } : null);

/** a frame, or the word a wrapper is started with (a string) → { on, id, until, goal } | null: not one of ours, or not whole. Nothing is guessed: an hour that is no number is no hold */
function holdOf(raw) {
  let o = raw;
  if (typeof raw === 'string') { try { o = JSON.parse(raw); } catch { return null; } }
  if (!o || typeof o !== 'object' || typeof o.on !== 'boolean' || typeof o.id !== 'string' || !o.id || o.id.length > 80) return null;
  if (!o.on) return { on: false, id: o.id };
  if (!(o.until === null || (Number.isFinite(o.until) && o.until > 0))) return null;
  return { on: true, id: o.id, until: o.until, goal: goalOf(o.goal) };
}

/** THE HOLD OF ONE WRAPPER. `say(fields)`: a `webui_hold` line · `keep(file | null)`: what the side file says; it is written before the line is said · `over(by)`: called once the hold has ended and that is said */
function createHold({ say, keep, over = () => { }, now = Date.now, later = setTimeout, never = clearTimeout }) {
  let h = null, last = null, goal = null, timer = null;   // `last`: it ended by its hour or by the person, and the hub has not answered · `goal`: one that is set aside outlives the hold until it is given back
  const goalSaid = () => (goal ? { state: 'aside', words: goal.words, at: goal.at } : null);
  const all = (of) => ({ id: of.id, until: of.until, cut: { ...of.cut }, paid: of.paid, kept: of.kept.slice(), ...(of.more ? { more: of.more } : {}), goal: goalSaid() });
  const file = () => (h ? { at: h.at, ...all(h) } : last ? { over: true, by: last.by, ...all(last) } : goal ? { over: true, id: goal.id, goal: goalSaid() } : null);
  const line = (on, by, of) => { keep(file()); say({ on, by, ...all(of) }); };
  function arm() {
    never(timer); timer = null;
    if (!h || h.until === null) return;
    const left = h.until - now();
    if (left <= 0) { end('clock'); return; }
    timer = later(arm, Math.min(left, FAR_MS));   // (a clock takes no wait longer than FAR_MS: it would ring at once)
    if (timer && timer.unref) timer.unref();
  }
  function end(by) {
    if (!h) return false;
    const was = h; h = null; never(timer); timer = null;
    last = by === 'hub' ? null : { ...was, by };
    line(false, by, was); over(by);
    return true;
  }
  return {
    /** does it cut now? */
    stands: () => !!h,
    /** does what is ours wait: under a hold, and behind one that its hour ended, until the hub's word or the person's */
    waits: () => !!h || !!(last && last.by === 'clock'),
    id: () => (h ? h.id : null),
    /** it begins, or another hour is set for it. One that takes the place of another carries on what that one counted and kept: nobody was told of it yet */
    begin({ id, until, goal: aside = null }, by) {
      const had = h || last;
      h = had ? { ...had, id, until } : { id, until, at: now(), cut: none(), paid: 0, kept: [] };
      last = null; delete h.by;
      if (goal) goal = { ...goal, id }; else if (aside) goal = { ...aside, id };
      line(true, by, h); arm();
    },
    /** the hub's word that it is over → is the goal to come back now? One about an older hold than the one that stands is no word about this one. It is answered in any case, so nobody waits for what is over already */
    lift(id) {
      if (h && h.id !== id) return false;
      if (h) end('hub'); else { const was = last && last.id === id ? last : { id, until: null, cut: none(), paid: 0, kept: [] }; last = null; line(false, was.by || 'hub', was); over('hub'); }
      return !!goal;
    },
    /** the person writes to it: that ends it, and what its hour had ended already waits for nobody's word any longer */
    person() { if (h) return end('person'); if (last) last.by = 'person'; return false; },
    /** a turn that the program began was cut: `what` (KINDS), and each timer that began it (createTimers `fired`) */
    cut(what, timers = []) {
      if (!h) return;
      h.cut[KINDS.includes(what) ? what : 'other']++;
      for (const t of timers) {
        const same = t.how === 'schedule' ? h.kept.find((k) => k.how === 'schedule' && k.text === t.text) : t.among ? h.kept.find((k) => k.among && JSON.stringify(k.among) === JSON.stringify(t.among)) : null;   // one that fires again by itself is written down once, also where nobody can say which of several it was
        if (same) same.times++;
        else if (h.kept.length < KEPT_MAX) h.kept.push({ kind: 'timer', ...t, at: now(), times: 1 });
        else h.more = (h.more || 0) + 1;   // (counted, so nobody takes the list for whole)
      }
      keep(file());
    },
    /** a row of VibeSpace's own that waited in the program's line and was taken out of it: its words go to the hub with the sum (another agent's go back by their own road) */
    keepRow(text, from = '') { if (!h || !text) return; if (h.kept.length < KEPT_MAX) h.kept.push({ kind: 'row', text: words(text), from: String(from || ''), at: now() }); else h.more = (h.more || 0) + 1; keep(file()); },
    /** …and its request had left before the cut. It is told of the hold it was cut under, which may be over by then */
    paid() { const of = h || last; if (of) { of.paid++; keep(file()); } },
    /** A GOAL THAT KEEPS ONE TURN GOING is set aside: from now on its words stand here alone → did it? One longer than GOAL_MAX is not: the hub keeps no more, and a goal cut short is another goal. It runs on, and that is said once */
    aside(text) {
      const t = typeof text === 'string' ? text : '';
      if (!h || !t) return false;
      if (goal) return true;
      if (t.length > GOAL_MAX) { this.runsOn({ long: t.length }); return false; }
      goal = { words: t, at: now(), id: h.id }; line(true, 'hub', h);
      return true;
    },
    /** …it runs on under the hold, whatever the reason: said once a hold, so that nobody believes that it rests */
    runsOn(why = {}) { if (!h || h.ran) return; h.ran = true; say({ on: true, id: h.id, goal: { state: 'kept', ...why } }); },
    goal: () => (goal ? goal.words : null),
    /** it is set again in the program → said, once */
    back() { if (!goal) return; const g = goal; goal = null; keep(file()); say({ on: !!h, id: g.id, goal: { state: 'back', words: g.words, at: g.at } }); },
    /** somebody set another one meanwhile, or cleared it: the newer word stands, and that ours is dropped is said */
    drop() { if (!goal) return; const g = goal; goal = null; keep(file()); say({ on: !!h, id: g.id, goal: { state: 'dropped', words: g.words, at: g.at } }); },
    file,
  };
}

/** THE NOTEBOOK OF TIMERS (Claude's own: a wake it asks for, a schedule). Each is written down from the call that sets it and its answer, for a turn that a timer begins says THAT one fired and never which words it brings:
 *  `command_lifecycle` started with `wakeup_source` (loop_wakeup, and the time it was set for; schedule_wakeup). By the program's own description of its tools a wake and a one-shot fire once and are gone, a schedule fires on, and all
 *  of them end with the program. `see(record)`: each record of the program · `fired(record)` → { how: 'once' | 'loop' | 'schedule' | 'one of these', text, among? } | null (no timer began it) · `clear()`: the program is another one now */
function createTimers() {
  const TOOLS = ['CronCreate', 'CronDelete', 'ScheduleWakeup'], asked = new Map();   // tool_use id → what its answer makes true
  let set = [];   // { how, text, id, at }
  const add = (t) => { set.push(t); if (set.length > TIMERS_MAX) set.shift(); };
  const idIn = (r, text) => (r && typeof r === 'object' && typeof r.id === 'string' && r.id) || (/\b(?:job|task)\s+([A-Za-z0-9_-]{4,})/.exec(text) || [])[1] || null;
  function answered(b, result) {
    const a = asked.get(b.tool_use_id); if (!a) return;
    asked.delete(b.tool_use_id);
    if (b.is_error) return;
    const text = typeof b.content === 'string' ? b.content : (Array.isArray(b.content) ? b.content.map((x) => (x && x.text) || '').join(' ') : '');
    if (a.name === 'CronDelete') set = set.filter((t) => t.id !== a.input.id);
    else if (a.name === 'CronCreate') add({ how: a.input.recurring === false ? 'once' : 'schedule', text: words(a.input.prompt), id: idIn(result, text), at: null });
    else { set = set.filter((t) => t.how !== 'loop'); if (a.input.stop !== true) add({ how: 'loop', text: words(a.input.prompt), id: null, at: result && Number.isFinite(result.scheduledFor) ? result.scheduledFor : null }); }   // the next wake takes the place of the one before it
  }
  return {
    see(msg) {
      const c = msg && msg.message && Array.isArray(msg.message.content) ? msg.message.content : null;
      if (!c) return;
      for (const b of c) {
        if (!b) continue;
        if (msg.type === 'assistant' && b.type === 'tool_use' && TOOLS.includes(b.name) && b.input && typeof b.input === 'object') { asked.set(b.id, { name: b.name, input: b.input }); while (asked.size > TIMERS_MAX) asked.delete(asked.keys().next().value); }
        else if (msg.type === 'user' && b.type === 'tool_result') answered(b, msg.tool_use_result);
      }
    },
    fired(msg) {
      const src = msg && msg.type === 'command_lifecycle' && msg.state === 'started' ? msg.wakeup_source : null;
      if (typeof src !== 'string' || !src) return null;
      if (src === 'loop_wakeup') {
        const loops = set.filter((t) => t.how === 'loop'), it = loops.find((t) => t.at !== null && t.at === msg.scheduled_for) || loops.at(-1);
        set = set.filter((t) => t !== it);
        return { how: 'loop', text: it ? it.text : '' };
      }
      const may = set.filter((t) => t.how !== 'loop');
      if (may.length === 1) { if (may[0].how === 'once') set = set.filter((t) => t !== may[0]); return { how: may[0].how, text: may[0].text }; }
      return may.length ? { how: 'one of these', text: '', among: may.slice(-10).map((t) => ({ how: t.how, text: t.text })) } : { how: 'once', text: '' };
    },
    clear() { set = []; asked.clear(); },
  };
}

module.exports = { HOLD_VERSION, KINDS, KEPT_MAX, GOAL_MAX, holdOf, createHold, createTimers };
