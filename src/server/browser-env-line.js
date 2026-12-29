'use strict';
/**
 * THE LINE OF THE BROWSER FILES' STEPS (row B-f36a, 主开发 r18177 / r18180) — ORCH, used by src/server/browser-env.js, and by the kept
 * store's removal of a folder (src/server/browser-kept.js).
 *
 * A conversation's browser files (its generated config, its kept folder, its link) are written at its start, at the late start
 * of a browser, at a pin and for a helper's copy. They were written ON the hub's loop: one write held it 3.4 s while eighty
 * conversations were resumed on a slow disk. They are awaited calls now, and three things a held loop gave for nothing are
 * written down here. All of it is one for the PROCESS: the hub has two instances of browser-env (ws-create's and the routes').
 *
 * 1. ONE LINE A CONVERSATION (`inLine`): a start, a late start, a pin and a helper's copy of one conversation go one after the
 *    other, whole: never a start's rename over a pin just set. `taken` is what the removals of old entries ask.
 * 2. AT MOST `STEPS_OUT` STEPS OUT OVER THE HUB (`step`), one disk call at a time each: an awaited call holds a thread of the pool that all
 *    file work of the hub shares. A step has ONE BOUND, counted from ITS OWN BEGINNING, never from its place in the line of steps:
 *    past it the step ends in ETIMEDOUT, the answer of a disk that refuses. A call still out then is LATE, and while one is late no
 *    new step asks that disk: every step waiting is told so and waits for that call by a bound of its own. Not home by then: it ends as
 *    the first did. Home: the disk answers again, so it goes back to its place in the line and its bound is counted anew from its turn
 *    (a wait in the line is never counted against a start). So a disk that never answers holds the calls of two steps and no more, and
 *    every start ends; a write that comes home late is a whole file, and the next start of its conversation has waited for it.
 *    WHO RUNS ALREADY GOES FIRST (`first`, r18236): a command of a running conversation (its helper's copy, its late browser, its pin's file)
 *    stands before the starts in this line: its agent waits for the answer, and gives up after half a minute. So its ONE BOUND counts from its
 *    ASKING (r18282): the wait in this line is in it, and a late call's too, never anew. Behind two silent starts it waited for their end first,
 *    then for its own, near 40 s; what it is told at the end of the bound is «ask again in a moment», and nothing is lost by it.
 * 3. ONE LOOK A FILE OF THE PROJECT'S FOLDER (`look`): that folder may be a network storage gone silent. Whoever asks while a look is
 *    out joins it; at most `LOOKS_OUT` looks are out, in the order they were asked, and a look's ONE BOUND counts from its own beginning too.
 *    A read still out past it is late: whoever asks for that file then hears so at once, and its place goes to the next look. Never more
 *    than `LOOKS_LATE` reads stand there, the late ones and those still inside their bound together (each may hold a thread of that same
 *    pool); with that many late nothing new is read until one is home: who waits then was NOT ASKED (`notAsked`), and is told that.
 *    A read the hub's file door ended by a bound of its own is not home (`stillOut`: its worker's thread may hang in that folder yet): it
 *    counts as late for `LOOK_REST_MS`. THE PERSON's OWN CONFIG lies on a third disk, the home's: a shelf of its own (`lookHome`), so no
 *    project's folder keeps it from being read, nor it a project's, nor a home that does not answer the steps on the data folder.
 */
const STEP_MS = 20000;
const STEPS_OUT = 2;
const LOOK_MS = 5000;
const LOOKS_OUT = 2;
const LOOKS_LATE = 4;
const LOOK_REST_MS = 60000;

/** the end of a bound: a disk's own code (what the ladder says), and `pastBound`, by which it is told from an ETIMEDOUT of the disk's */
const pastBound = () => Object.assign(new Error('the disk did not answer in time'), { code: 'ETIMEDOUT', pastBound: true });

// ── 1. one line a conversation ──
const LINES = new Map();   // `<data folder>\0<conversation's browser key>` → { tail, n }
const lineId = (folder, key) => `${folder}\0${key}`;
/** → what `work` answers (or throws), once every earlier holder of this conversation's line has ended */
function inLine(folder, key, work) {
  const id = lineId(folder, key), row = LINES.get(id) || { tail: Promise.resolve(), n: 0 };
  LINES.set(id, row); row.n++;
  const mine = row.tail.then(() => work()), done = () => { if (--row.n === 0) LINES.delete(id); };
  row.tail = mine.then(done, done);
  return mine;
}
/** does anybody hold or wait for this conversation's line? `mine`: how many of them are the asker's own (asked INSIDE the line: 1) */
const taken = (folder, key, mine = 0) => (LINES.get(lineId(folder, key)) || { n: 0 }).n > mine;

// ── 2. the steps ──
const DISKS = new Map();   // data folder → { out, first, waiting, late, home } (a hub has one)
const diskOf = (folder) => { let d = DISKS.get(folder); if (!d) DISKS.set(folder, d = { out: 0, first: [], waiting: [], late: new Set(), home: [] }); return d; };
/** hand out what there is: a place, or (while a call is late) the word that the disk does not answer */
function next(d) {
  while ((d.first.length || d.waiting.length) && (d.late.size || d.out < STEPS_OUT)) {
    const tell = (d.first.length ? d.first : d.waiting).shift();
    if (d.late.size) tell(false); else { d.out++; tell(true); }
  }
}
/**
 * One step on the data folder's disk: `work(ask)` → what it answers. `ask(() => call())` begins one call, `ask(promise)` takes one
 * already begun (src/fd-close.js's `step`); past the bound every ask rejects ETIMEDOUT (`pastBound`): a call to begin is not begun, one begun is late. `ask.over()`: is it past?
 * `first`: a running conversation's, before the starts that wait, and its bound from its asking.
 */
async function step(folder, work, { ms = STEP_MS, first = false } = {}) {
  const d = diskOf(folder), calls = new Set();
  let over = false, timer = null, stop = null;
  const end = new Promise((_, no) => { stop = no; }); end.catch(() => { });
  const begin = () => { if (!timer) timer = setTimeout(() => { over = true; for (const p of calls) d.late.add(p); stop(pastBound()); next(d); }, ms); };
  const ask = (call) => {
    if (typeof call === 'function') { if (over) return Promise.reject(pastBound()); try { call = Promise.resolve(call()); } catch (e) { return Promise.reject(e); } }
    const home = () => { calls.delete(call); if (d.late.delete(call) && !d.late.size) { for (const r of d.home.splice(0)) r(); next(d); } };
    calls.add(call); if (over) d.late.add(call);
    call.then(home, home);
    return Promise.race([call, end]);
  };
  ask.over = () => over;
  let mine = false;
  try {
    if (first) begin();   // somebody waits for it with a clock of its own
    while (!(mine = await new Promise((tell) => { (first ? d.first : d.waiting).push(tell); next(d); }))) {
      begin(); if (d.late.size) await Promise.race([new Promise((r) => { d.home.push(r); }), end]);
      if (over) throw pastBound();
      if (!first) { clearTimeout(timer); timer = null; }   // home again: back into the line, its bound counted anew from its turn
    }
    begin();
    return await work(ask);
  } finally { clearTimeout(timer); if (mine) { d.out--; next(d); } }
}

// ── 3. the looks ──
/** one shelf of looks, its count its own (`looks` is handed out too: WHOEVER ASKS A FILE BY A CLOCK HAS ONE LOOK OUT, 主开发 r18912, for a bound ends the wait and never the call:
 *  wrapper-files.js, terminal-cards.js, cli-model-catalog.js) → `look(file, read, { ms })`: what `read(file)` answers, or its error, or ETIMEDOUT (`pastBound`) `ms` after the
 *  look began (at once, where a read of that file is late already; `notAsked` where it was never begun). `rest`: how long a `stillOut` read counts as late */
function looks({ out = LOOKS_OUT } = {}) {
  const LOOKS = new Map();   // file → { file, go, ms, rest, answer, no }: asked, out, or late
  const lookLine = []; let looksOut = 0, looksLate = 0;
  function nextLook() {
    while (lookLine.length && (looksLate >= LOOKS_LATE || (looksOut < out && looksOut + looksLate < LOOKS_LATE))) {
      const l = lookLine.shift();
      if (looksLate >= LOOKS_LATE) { LOOKS.delete(l.file); l.no(Object.assign(pastBound(), { notAsked: true })); continue; }
      looksOut++;
      let late = false;
      const goesLate = () => { if (late) return; late = true; looksOut--; looksLate++; l.no(pastBound()); nextLook(); };
      const timer = setTimeout(goesLate, l.ms);
      const home = () => { clearTimeout(timer); LOOKS.delete(l.file); if (late) looksLate--; else looksOut--; nextLook(); };
      l.go().then(home, (e) => { if (!(e && e.stillOut)) return home(); clearTimeout(timer); goesLate(); setTimeout(home, l.rest).unref?.(); });
    }
  }
  return (file, read, { ms = LOOK_MS, rest = LOOK_REST_MS } = {}) => {
    let l = LOOKS.get(file);
    if (!l) {
      l = { file, ms, rest };
      l.answer = new Promise((ok, no) => { l.no = no; l.go = () => { const r = Promise.resolve().then(() => read(file)); r.then(ok, no); return r; }; }); l.answer.catch(() => { });
      LOOKS.set(file, l); lookLine.push(l); nextLook();
    }
    return l.answer;
  };
}
const look = looks(), lookHome = looks();

module.exports = { inLine, taken, step, looks, look, lookHome, pastBound, STEP_MS, STEPS_OUT, LOOK_MS, LOOKS_OUT, LOOKS_LATE, LOOK_REST_MS };
