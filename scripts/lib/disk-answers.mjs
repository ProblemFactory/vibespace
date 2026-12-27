// scripts/lib/disk-answers.mjs — A SUITE WAITS FOR THE DISK'S ANSWER, NEVER FOR A COUNT (lane hub-loop-stalls, 主开发 r18391; hosted run 52115947592, test-known-picture red twice).
// A number of turns of the loop, or a few milliseconds, says nothing of a read that is out: where the loop goes round faster than the disk answers, the wait was over first and a right
// product was read as a wrong one. Two waits, each ended by the fact, 30 s at the longest and then by name: `untilFact` for a thing the product shows (its rows stand, a post is out),
// `diskAnswered` for a scene that says nothing by itself — also one where nothing is to happen, which may be said only once every call to the disk has its answer.
// The clock and the timer are this module's own: a leg may hand the product others.
const later = globalThis.setTimeout, steady = performance.now.bind(performance), MOST_MS = 30e3;
const turn = () => new Promise((r) => setImmediate(r)), short = (ms) => new Promise((r) => later(r, ms));
/** the calls this process has sent to a disk off the loop that have no answer yet, by kind (a call that a scene holds in its own hand is no call yet: it is not here) */
export const diskOut = () => process.getActiveResourcesInfo().filter((kind) => /^(?:FSReq|CloseReq|DirHandle)/.test(kind));
/** every call that is out has its answer, and what follows an answer has run: `calm` turns of the loop in a row with none out */
export async function diskAnswered({ calm = 8, mostMs = MOST_MS } = {}) {
  for (let still = 0, t0 = steady(); still < calm;) {
    await turn(); const out = diskOut(); if (!out.length) { still++; continue; }
    still = 0; if (steady() - t0 > mostMs) throw new Error(`the disk did not answer in ${mostMs / 1000} s: ${out.join(', ')} still out`);
    await short(1);
  }
}
/** `fact()` holds → what it said. `what`: its name, for the wait that fails; `step`: what the scene does between two looks (its own clock runs on) */
export async function untilFact(fact, what, { mostMs = MOST_MS, step = () => short(1) } = {}) {
  for (const t0 = steady(); ;) { const is = fact(); if (is) return is; if (steady() - t0 > mostMs) throw new Error(`waited ${mostMs / 1000} s for ${what}: it never came`); await step(); }
}
