'use strict';
/**
 * THE LIST OF WHAT RUNS IS TOLD AGAIN AS SOON AS SOMEBODY HOLDS ANOTHER ONE (主开发 r20265). ORCH: one look at every conversation's turn, at the word of its line and at a terminal's own, each LOOK_MS; derived, never a hook at the places that write them.
 * The look compared what it saw with what it had seen the time before. Any other reason tells the whole list too (a new chat learns its id, somebody gives a name, a page comes), and the list says the turn with it: told in the middle of a turn that began and ended between two looks, it said «it runs», both looks
 * saw it at rest, and every page, every team and every other front end had it at work until something else moved, up to a minute. So what was TOLD is kept, and the look compares with that.
 *   toAll()   every page has the list as it is now (server.js broadcastActiveSessions)
 *   toOne()   somebody has it as it is now, and the others what they had (server.js activeSessionsPayload: a page that comes)
 *   look()    → tells it where anybody holds another one; whoever follows the turns themselves (`moved`) hears of each that was seen
 */
const LOOK_MS = 400;   // an end is on every page within half a second
function create({ digest, tell, moved = () => { } }) {
  let seen = null, held = new Set();
  return {
    toAll() { held = new Set([digest()]); },
    toOne() { held.add(digest()); },
    look() { const is = digest(), other = is !== seen; seen = is; if (held.size ? [...held].some((h) => h !== is) : other) tell(); if (other) moved(); },
  };
}
let one = null;
module.exports = { create, LOOK_MS, install(o) { one = create(o); setInterval(one.look, LOOK_MS).unref(); return one; }, toAll: () => { if (one) one.toAll(); }, toOne: () => { if (one) one.toOne(); } };
