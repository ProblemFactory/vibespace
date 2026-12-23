'use strict';
/**
 * HOW OLD A KEPT ANSWER IS, ON TWO CLOCKS (B-54e3, 主开发 r15972 / r16610, lane hub-loop-stalls). PURE.
 *
 * A picture kept in memory (a link's target, a listing) is asked how old it is, and money rests on the answer. One clock is not enough:
 * the wall clock is stepped by hand and by the network, and after a step back an hour-old answer reads as new; the steady clock never
 * steps and stands still while the machine sleeps, so after a night an answer reads «two seconds old». A STAMP is both, and THE AGE IS THE
 * LARGER of the two differences. Stepped forward, every answer is old until the next read lands: dear, never wrong.
 *
 * ORDER (which of two reads began first) is asked of the steady clock alone. A stamp lives in memory only: the steady clock begins anew
 * with each process.
 *
 * The one hole: a machine that was frozen whole and whose wall clock did not move either (a paused virtual machine before its time is set).
 */
const CLOCKS = Object.freeze({ steady: () => performance.now(), wall: () => Date.now() });

const stamp = (clocks = CLOCKS) => Object.freeze({ steady: clocks.steady(), wall: clocks.wall() });
/** a stamp's age in milliseconds, never below nought; no stamp: not known (null) */
const ageOf = (st, clocks = CLOCKS) => (st ? Math.max(0, clocks.steady() - st.steady, clocks.wall() - st.wall) : null);
/** the age of an answer that stands on several facts: the oldest of them; one of them not known: not known */
const oldest = (...ages) => (ages.some((a) => a == null) ? null : Math.max(0, ...ages));

module.exports = { CLOCKS, stamp, ageOf, oldest };
