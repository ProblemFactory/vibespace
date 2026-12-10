'use strict';
/**
 * r9873 U3b (lane lg-providers; 主开发 r10434 lines 1 and 2, (i) and (ii)): THE OLDER MAILS' RUN's DRIVER — ORCH. One step of one account's
 * run at a time, a hub: THE OWNER (never two runs across hub processes on one data folder — a generation of marks, each a process and its
 * start, src/old-mail-run.js ownerVerdict), THE STATE read back (a missing one starts nothing; an unreadable one holds by name; a version
 * this build does not know reads as ended), THE NEXT ASK by the cursor and the exceptions (stepNext — never built from the mailbox), THE
 * HUB's ONE RUNNING PLACE (hubVerdict and its write ONE synchronous step — no await between them), the ask itself (the caller's: U3c hands
 * the adapter's conversation read and the landing; a kept answer only with the part landed WITH its fact), and THE STATE's WRITE — an
 * exception (a strike, an end, a row's restore, a clamp) ON DISK BEFORE the next ask is chosen; a write that did not land asks nothing more
 * («store-error», held). A stop between an ask and its write repeats that ONE ask, never two. Every judgement is PURE in
 * src/old-mail-run.js; every file through src/old-mail-files.js's doors (oldMail*: the hub's one store writer, async reads). Dark until U3c wires it.
 */
const OMR = require('../old-mail-run.js');

const PAGE = 8;            // the store's owed mails handed for one step (never the mailbox)
const ADVANCES_MAX = 64;   // pages passed by in ONE step (all kept or ended): then the step yields (the next step goes on)

/** `files` = src/old-mail-files.js's doors (oldMail*); `self` = this process's mark {pid, start, bootId}; `verdictOf(mark)` = src/proc-identity.js
 *  tokenVerdict of that mark; `now` = the hub's clock (the strikes' times); `mono` = a clock that ONLY RISES (the minute's count, r11014 T3);
 *  `firstAskAfterMs` = how long after this driver's start its first ask may go (a whole minute: a hub that restarts inside the minute
 *  of the one before it never makes more than six calls in it — the law holds for ANY state read back, the count in memory included). */
function createOldMailRuns({ files, self, verdictOf, now = () => Date.now(), mono = () => performance.now(), firstAskAfterMs = 60e3 } = {}) {
  const tick = () => mono();       // r11014 T3: the minute is counted on a clock that only rises — a wall clock stepped forward never clears it early, one stepped back never holds the run longer than a minute
  const started = tick();
  const store = files;   // the run's files: its state and its owner's generations
  let running = null;              // L10: the account the run is on now — written in the SAME synchronous step as hubVerdict's go
  let busy = false;                // ONE step at a time a hub
  const held = new Map();          // account → why: its run is held (a held account gives up the running place, r10363 (4))
  const done = new Set();          // accounts whose run has ended (its end line written)
  const owners = new Map();        // account → the generation of the run's owner this process holds
  const asks = [];                 // the hub's asks of this run in the last minute (its six)
  const hold = (account, why, words) => { held.set(account, why); return { hold: why, ...(words ? { words } : {}) }; };

  /** the run's owner, taken once and checked before every ask → {g} | {hold} */
  async function ownerOf(account) {
    const g0 = owners.get(account);
    if (g0 !== undefined) {
      const after = await store.oldMailOwnerAfter(account, g0);
      if (after) { owners.delete(account); return { hold: after === 'unreadable' ? 'owner-unreadable' : 'another-hub' }; }   // another process took a later generation (r11014 T1: a listing that fails is said by its own name)
      return { g: g0 };
    }
    const v = OMR.ownerVerdict(await store.oldMailOwners(account), { self, verdictOf });
    if (v.hold) return { hold: v.hold };
    let g = v.own;
    if (g === undefined) {
      const took = await store.oldMailTake(account, v.take, self);   // the exclusive create: one taker wins
      if (took !== true) return { hold: took === 'exists' ? 'another-hub' : 'store-error' };   // r11014 T1: a write that failed is the store's, not another hub
      g = v.take;
      // r10956 S3 — THE MARK READ BACK after the take, compared with this process before the generation is owned (where the file system has no
      // links the create is a check and then a write: two takers could both believe it); S4 — the marks below it go
      const marks = await store.oldMailOwners(account);
      if (!Array.isArray(marks) || marks.some((m) => m && m.unreadable === true)) return { hold: 'owner-unreadable' };   // r11014 T1: a mark that cannot be read back
      const back = marks.find((m) => m && m.g === g);
      if (!back || back.pid !== self.pid || back.start !== self.start || back.bootId !== self.bootId) return { hold: 'another-hub' };
      await store.oldMailPrune(account, g);
    }
    owners.set(account, g);
    const after = await store.oldMailOwnerAfter(account, g);
    if (after) { owners.delete(account); return { hold: after === 'unreadable' ? 'owner-unreadable' : 'another-hub' }; }
    return { g };
  }

  /** ONE STEP of `account`'s run. `page(cursor)` = the store's next owed mails after the cursor ({id, keptPart}, a few); `ask(id)` = the
   *  caller's ask of one mail → classify's answer; `live()` = the account's live read → true when it answered. → {asked: id, cls} | {wait:
   *  why, until?} | {hold: why, words?} | {done: true, counts, said} | {ended: why} | {notStarted: true} */
  async function step(account, { page, ask, live } = {}) {
    if (busy) return { wait: 'busy' };
    busy = true;
    try { return await stepOne(String(account), { page, ask, live }); } finally { busy = false; }
  }
  async function stepOne(account, { page, ask, live }) {
    // a HELD run asks nothing until its hold is lifted (lift(): a person's act, or U3c's own retry of a hold that lifts by itself — r10434 (iv))
    if (held.has(account)) return { hold: held.get(account), still: true };
    const own = await ownerOf(account);
    if (own.hold) return hold(account, own.hold);
    const rd = OMR.stateRead(await store.oldMailRead(account));
    if (rd.missing) return { notStarted: true };   // only THE START writes a state (U3c)
    if (rd.ended) { done.add(account); return { ended: rd.ended }; }
    if (rd.hold) return hold(account, rd.hold);
    let st = rd.state;
    const e = OMR.stateEnd(st);
    if (e.write) { st = { ...st, written: true }; if (!(await store.oldMailWrite(account, st, { land: true }))) return hold(account, 'store-error'); }
    if (e.done) { done.add(account); if (running === account) running = null; return { done: true, counts: e.counts, said: e.write }; }
    let v;
    for (let n = 0; ; n++) {
      v = OMR.stepNext(st, { page: await page(st.cursor, PAGE), now: now() });
      if (v.firstDone) {
        st = { ...st, firstDone: true };
        // r10956 M3 — THE END IS SAID AT THE STEP THAT REACHES IT: the first pass over with nothing left open (the ordinary mailbox, no
        // exception) is the run's END — judged again here, before anything else, written once and said
        const e2 = OMR.stateEnd(st);
        if (e2.done) {
          st = { ...st, written: true };
          if (!(await store.oldMailWrite(account, st, { land: true }))) return hold(account, 'store-error');
          done.add(account); if (running === account) running = null;
          return { done: true, counts: e2.counts, said: e2.write };
        }
        await store.oldMailWrite(account, st);
        continue;
      }
      if (v.advance === undefined) break;
      st = OMR.stateAfter(st, { id: v.advance, out: { skip: true }, pass: st.pass, first: true }).state;
      await store.oldMailWrite(account, st);   // the cursor alone: owed, not awaited
      if (n + 1 >= ADVANCES_MAX) return { wait: 'pages' };
    }
    if (v.hold) return hold(account, v.hold);
    const cl = OMR.stateClamped(st, v.clamped);
    if (cl.land) { st = cl.state; if (!(await store.oldMailWrite(account, st, { land: true }))) return hold(account, 'store-error'); }
    if (v.wait) return { wait: v.wait, until: v.until };
    if (v.done) return hold(account, 'store-error');   // the rows say done while the end does not: never guessed
    // the owner once more — no generation after ours — then THE HUB's ONE RUNNING PLACE: the verdict and its write in ONE synchronous step
    const own2 = await ownerOf(account);
    if (own2.hold) return hold(account, own2.hold);
    const t = tick();
    if (t - started < firstAskAfterMs) return { wait: 'start-minute' };   // r11014 T3: a process's FIRST ask waits a whole minute after its driver's start
    while (asks.length && asks[0] <= t - 60e3) asks.shift();
    // r10956 M2 — EVERY CALL TO THE PROVIDER IS COUNTED BEFORE IT GOES, the live read as an ask: an ask goes only while the live read it may
    // need still fits in the hub's six a minute (its slot kept: at most five asks a minute when nothing answers odd, never a seventh call)
    const hv = OMR.hubVerdict({ account, running, runningHeld: running !== null && held.has(running), runningDone: running !== null && done.has(running), asksLastMinute: asks.length + 1 });
    if (!hv.go) return { wait: hv.wait };
    running = hv.running;
    asks.push(t);
    let answer;
    try { answer = await ask(v.ask); } catch (err) { answer = { error: String((err && err.code) || err) }; }
    const c = OMR.classify(answer);
    let out, r = null;
    if (c.cls === 'ok') out = { kept: true };
    else if (c.cls === 'end') out = { end: c.why };
    else if (c.cls === 'hold') return hold(account, c.why);   // the state as it stood: the mail is asked again when the hold lifts
    else {
      asks.push(tick());   // the live read is one of the hub's six
      let liveOk = false;
      try { liveOk = (await live()) === true; } catch { liveOk = false; }
      r = OMR.afterOdd(st.rows[v.ask] || {}, { liveOk, pass: v.pass, now: now(), id: v.ask, c, streak: OMR.streakOf(st.row, c) });
      out = { odd: r };
    }
    const a = OMR.stateAfter(st, { id: v.ask, out, pass: v.pass, first: v.first === true });
    if (a.hold) return hold(account, a.hold);   // r11014 T2: an outcome of no known kind settles nothing and holds
    if (!(await store.oldMailWrite(account, a.state, { land: a.land }))) return hold(account, 'store-error');   // an exception not on disk: nothing more is asked
    if (r && r.next === 'hold') return hold(account, r.why, r.words);
    return { asked: v.ask, cls: c.cls };
  }

  /** a person's act on the account (a sign-in, an edit, a Reconnect — U3c's door), or U3c's own retry of a hold that lifts by itself,
   *  lifts its hold: the next step judges again (the owner, the state) and may ask */
  function lift(account) { held.delete(String(account)); }
  /** the account REMOVED (line 2): its run and its state dropped at the removal — the running place freed */
  async function drop(account) {
    const a = String(account);
    held.delete(a); done.delete(a); owners.delete(a);
    if (running === a) running = null;
    return store.oldMailDrop(a);
  }
  return { step, lift, drop, runningNow: () => running, heldOf: (a) => held.get(String(a)) || null, ownerOf: (a) => owners.get(String(a)) };
}

module.exports = { createOldMailRuns, PAGE, ADVANCES_MAX };
