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
 * src/old-mail-run.js; every file through src/old-mail-files.js's doors (oldMail*: the hub's one store writer, async reads). Asks only while its switch is on (`oldMailOn`, the hub's wiring).
 */
const OMR = require('../old-mail-run.js');

const PAGE = 8;            // the store's owed mails handed for one step (never the mailbox)
const ADVANCES_MAX = 64;   // pages passed by in ONE step (all kept or ended): then the step yields (the next step goes on)
/** U3c unit B (主开发 r11120 B1): ONE DRIVER A PROCESS — two would each count their own six a minute. The module holds the one that lives;
 *  a second is refused BY NAME until the first is closed. A suite that plays a second hub loads a copy of this module (another process's). */
let liveDriver = null;
const DRIVER_EXISTS = 'old-mail-driver-exists';
/** the marks' TOP generation, as ownerVerdict reads it (the same filter, the same pick): the one mark whose verdict is asked */
const topMark = (marks) => { const list = Array.isArray(marks) ? marks.filter((m) => m && Number.isInteger(m.g) && m.g >= 1) : []; return list.length ? list.reduce((a, b) => (b.g > a.g ? b : a)) : null; };

/** `files` = src/old-mail-files.js's doors (oldMail*); `self` = this process's mark {pid, start, bootId}; `verdictOf(mark)` = that mark's
 *  verdict (src/proc-identity.js's words) — AWAITED, so the engine hands its asynchronous door (B5: never a synchronous read on the hub's
 *  loop; asked of the TOP mark alone, and only where ownerVerdict would ask it); `now` = the hub's clock (the strikes' times); `mono` = a
 *  clock that ONLY RISES (the minute's count, r11014 T3); `worstCalls` = the calls to the provider an ask may make at most (B2: an answer
 *  that does not say its `calls` is counted at this); `firstAskAfterMs` = how long after this driver's start its first ask may go (a
 *  whole minute: a hub that restarts inside the minute
 *  `firstAskAfterMs` = how long after this driver's start its first ask may go (a whole minute: a hub that restarts inside the minute
 *  of the one before it never makes more than six calls in it — the law holds for ANY state read back, the count in memory included);
 *  `liveWorstCalls` = the live read's calls at its worst (r11390 (1): Gmail's profile read and a refresh of the sign-in inside it — 2),
 *  reserved when the minute is read again just before it. */
function createOldMailRuns({ files, self, verdictOf, now = () => Date.now(), mono = () => performance.now(), worstCalls = 1, liveWorstCalls = 1, firstAskAfterMs = 60e3 } = {}) {
  if (liveDriver) throw Object.assign(new Error('the older mails\' run has its one driver in this process already: a second is refused'), { code: DRIVER_EXISTS });
  if (!(Number.isSafeInteger(worstCalls) && worstCalls >= 1 && worstCalls <= OMR.HUB_ASKS_PER_MIN - 1)) throw Object.assign(new Error(`worstCalls must be a whole number from 1 to ${OMR.HUB_ASKS_PER_MIN - 1} (the live read keeps its slot)`), { code: 'bad-worst-calls' });
  if (!(Number.isSafeInteger(liveWorstCalls) && liveWorstCalls >= 1 && liveWorstCalls <= OMR.HUB_ASKS_PER_MIN - 1)) throw Object.assign(new Error(`liveWorstCalls must be a whole number from 1 to ${OMR.HUB_ASKS_PER_MIN - 1}`), { code: 'bad-worst-calls' });
  const me = {};
  liveDriver = me;
  let closed = false;
  const tick = () => mono();       // r11014 T3: the minute is counted on a clock that only rises — a wall clock stepped forward never clears it early, one stepped back never holds the run longer than a minute
  const started = tick();
  const store = files;   // the run's files: its state and its owner's generations
  let running = null;              // L10: the account the run is on now — written in the SAME synchronous step as hubVerdict's go
  let busy = false;                // ONE step at a time a hub
  const held = new Map();          // account → why: its run is held (a held account gives up the running place, r10363 (4))
  const heldWords = new Map();     // U3c unit C (C1): account → the hold's own words (the account's refusal, another party's text) — the page's line
  const heldSince = new Map();     // 主开发 r15475: account → when its hold was met, on the clock that only rises (a hub's own hold is tried again an hour later)
  const retryUntil = new Map();    // C4: account → the instant its SELF hold is lifted (the state carries it too: a restart reads it back)
  const goneSet = new Set();       // C4: accounts whose run ended «account-gone» in this process (nothing written: no folder) — never taken again
  const done = new Set();          // accounts whose run has ended (its end line written)
  const doneAnswer = new Map();    // 主开发 r14858 (1): account → what its end answered, handed back at once by every step after it
  const owners = new Map();        // account → the generation of the run's owner this process holds
  // 主开发 r14063 (B-5ab4 round 316's read of what rides an id): A STEP WHOSE ACCOUNT WAS DROPPED WHILE IT WAS OUT (its ask in flight at a
  // removal) WRITES NOTHING AND KEEPS NO MARK — the drop removed the state; a late write would bring it back, and a new link of the same
  // id (a take-back) would find the run started, its cursor and no press. Each drop counts one; the step in flight holds the count it began at
  const dropGen = new Map();       // account → how many times it was dropped in this process
  let stepAt = null;               // the step in flight: {account, gen}
  const droppedSince = (a) => !!stepAt && stepAt.account === a && (dropGen.get(a) || 0) !== stepAt.gen;
  /** the step's ONE door to the state's write: refused (not landed) for an account dropped since the step began — the step ends there */
  const writeState = (a, st, o) => (droppedSince(a) ? Promise.resolve(false) : store.oldMailWrite(a, st, o));
  /** every mark this process keeps of an account's run, forgotten (a drop, or a step that outlived its account's drop) */
  function forget(a) { held.delete(a); heldWords.delete(a); heldSince.delete(a); retryUntil.delete(a); goneSet.delete(a); done.delete(a); doneAnswer.delete(a); owners.delete(a); if (running === a) running = null; }
  const asks = [];                 // the hub's calls of this run in the last minute (its six), each at the instant it is KNOWN SENT BY — r11839 M4 below
  /** 主开发 r11839 M4 — SIX CALLS IN ANY MINUTE OF THE INSTANTS THEY LEAVE, FOR THE RUN's OWN DOORS (the ask, the live read, the read owed
   *  before an ask): a call is counted at the instant its door ANSWERED. The adapter may send a call seconds after the door was entered (its
   *  own pace, a refresh first), never after the door answered (the wrapper awaits the adapter's whole call: no call is left in flight), and
   *  the run's doors go one at a time, awaited — so a minute of these stamps holds every call of the run a minute of SEND instants holds, and
   *  the gate keeps the stamps at six. While a door is in flight its first call stands at the instant it was entered; at its answer it moves
   *  there. Stamps are no longer in order: the minute is pruned by a whole walk.
   *  r11970 (small) — THE ONE ROAD THE CLAIM DOES NOT COVER: a PERSON's own open of a mail (noteCall) runs BESIDE the run, stamped at its
   *  entry; while it is still in flight its stamps can age out of the minute (the prune does not know a door in flight), and it moves to its
   *  answer only when it answers. So for a person's open the count is of its entry and its answer, not of its send. */
  const prune = (t) => { for (let i = asks.length - 1; i >= 0; i--) if (asks[i] <= t - 60e3) asks.splice(i, 1); };
  const stamp = (t, k) => { for (let i = 0; i < k; i++) asks.push(t); };
  const restamp = (t0, k, t1) => { let left = k; for (let i = 0; i < asks.length && left > 0; i++) if (asks[i] === t0) { asks[i] = t1; left--; } stamp(t1, left); };   // a stamp the minute already let go is put back at the answer
  let made = 0;                    // r11390 (6): the calls THIS RUN made to the provider since its start (a person's opens not among them) — the engine's tick reads it to take at most one step that reaches the provider a tick
  const hold = (account, why, words) => { held.set(account, why); heldSince.set(account, tick()); heldWords.set(account, words ? String(words) : null); return { hold: why, ...(words ? { words } : {}) }; };
  /** C4 (主开发 r11120; r10434 (iv)): A HOLD MET with the state as it stands. A SELF hold (a rate, an odd reply whose live read was refused,
   *  a refresh that failed, a pace that gave up) writes its count and the instant it is lifted INTO THE STATE (landed before anything more
   *  is asked; a restart reads both back, with the streak's first meeting), or — at a meeting of such holds, whichever they were, with no
   *  progress between (r11839 M1), that is the sixth or later AND a day or more after the streak's first (r11970 (B)) — ENDS the run for
   *  that account under the name of the hold met then (the end written once, landed). Any other hold is held as before (a person's act, or
   *  the hub's own state, lifts it) and leaves the count and its first meeting standing in the state. */
  async function heldBy(account, st, why, words = null, waitMs = null) {
    const prev = st && st.retry ? st.retry.n : 0;   // 主开发 r11839 M1: the meetings of ANY hold that lifts by itself with no progress between (two met in turn are one count: never a run that asks for ever)
    const since = st && st.retry && Number.isFinite(st.retry.since) ? st.retry.since : null;   // r11970 (B): the streak's first meeting, kept with the count (none: this meeting begins it)
    const rv = OMR.retryVerdict({ why, tries: prev, waitMs, now: now(), since });
    if (rv.none) return hold(account, why, words);
    const { retry: _r, ...rest } = st;
    if (rv.retry) retryUntil.set(account, rv.retry.until);   // r15475: BEFORE the write — a state the storage refuses holds as the storage's, tried again an hour on (hubRetryDue), and never before the wait the vendor stated
    if (rv.end) {
      if (!(await writeState(account, { ...rest, ended: why }, { land: true }))) return hold(account, 'store-error');
      held.delete(account); heldWords.delete(account); retryUntil.delete(account); done.add(account); if (running === account) running = null;
      return { ended: why, tries: prev + 1 };   // r11975: the streak's real count of meetings (the sixth or later)
    }
    if (!(await writeState(account, { ...rest, retry: rv.retry }, { land: true }))) return hold(account, 'store-error');
    return { ...hold(account, why, words), retry: rv.retry };
  }
  // r11290 Q2: THIS HUB's MARK may be handed as a door, read at the first owner check (a hub with no kernel process table lists its processes
  // only once a run is owned — never while the run is dark)
  let selfMark = typeof self === 'function' ? null : self;
  let selfTried = false;   // r11335 P5: a listing that failed is kept until the next start (each owner check never lists again)
  const selfOf = async () => { if (!selfMark && typeof self === 'function' && !selfTried) { selfTried = true; try { selfMark = await self(); } catch { selfMark = null; } } return selfMark; };

  /** the run's owner, taken once and checked before every ask → {g} | {hold} */
  async function ownerOf(account) {
    const g0 = owners.get(account);
    if (g0 !== undefined) {
      const after = await store.oldMailOwnerAfter(account, g0);
      if (after) { owners.delete(account); return { hold: after === 'unreadable' ? 'owner-unreadable' : after === 'gone' ? 'account-gone' : 'another-hub' }; }   // another process took a later generation (r11014 T1: a listing that fails is said by its own name); C4: its OWN mark gone with none later — the account's folder removed: «account-gone», never «another hub»
      return { g: g0 };
    }
    // B5 (r11120): the owner's verdict OFF the loop — the top mark's verdict awaited first (only where ownerVerdict would ask it: not a
    // mark that cannot be read, not this process's own), then the PURE verdict over the answer it awaited
    const me = await selfOf();
    if (!me || !me.start) return { hold: 'owner-unreadable' };   // this hub's own start could not be read: it never takes a run on a mark it cannot prove
    const marks0 = await store.oldMailOwners(account);
    const top = topMark(marks0);
    let tv = 'unknown';
    if (top && top.unreadable !== true && !(top.pid === me.pid && top.start === me.start && top.bootId === me.bootId)) { try { tv = await verdictOf(top); } catch { tv = 'unknown'; } }
    const v = OMR.ownerVerdict(marks0, { self: me, verdictOf: (m) => (m === top ? tv : 'unknown') });
    if (v.hold) return { hold: v.hold };
    let g = v.own;
    if (g === undefined) {
      if (droppedSince(account)) return { hold: 'account-gone' };   // r14063: no owner mark is made in a folder the removal emptied while this step was out
      const took = await store.oldMailTake(account, v.take, me);   // the exclusive create: one taker wins
      // 主开发 r14105 W6: THE MARK IN FLIGHT — the account dropped while the create was out: the mark it made is removed (the drop's own
      // listing could not see it), so a dropped run keeps no mark
      if (took === true && droppedSince(account)) { if (typeof store.oldMailUntake === 'function') { try { await store.oldMailUntake(account, v.take); } catch { } } return { hold: 'account-gone' }; }
      if (took !== true) return { hold: took === 'exists' ? 'another-hub' : 'store-error' };   // r11014 T1: a write that failed is the store's, not another hub
      g = v.take;
      // r10956 S3 — THE MARK READ BACK after the take, compared with this process before the generation is owned (where the file system has no
      // links the create is a check and then a write: two takers could both believe it); S4 — the marks below it go
      const marks = await store.oldMailOwners(account);
      if (!Array.isArray(marks) || marks.some((m) => m && m.unreadable === true)) return { hold: 'owner-unreadable' };   // r11014 T1: a mark that cannot be read back
      const back = marks.find((m) => m && m.g === g);
      if (!back || back.pid !== me.pid || back.start !== me.start || back.bootId !== me.bootId) return { hold: 'another-hub' };
      if (droppedSince(account)) return { hold: 'account-gone' };   // r14063
      await store.oldMailPrune(account, g);
    }
    owners.set(account, g);
    const after = await store.oldMailOwnerAfter(account, g);
    if (after) { owners.delete(account); return { hold: after === 'unreadable' ? 'owner-unreadable' : after === 'gone' ? 'account-gone' : 'another-hub' }; }
    return { g };
  }

  /** ONE STEP of `account`'s run. `page(cursor)` = the store's next owed mails after the cursor ({id, keptPart}, a few); `ask(id)` = the
   *  caller's ask of one mail → classify's answer; `live()` = the account's live read → true when it answered. → {asked: id, cls} | {wait:
   *  why, until?} | {hold: why, words?} | {done: true, counts, said} | {ended: why} | {notStarted: true}
   *  主开发 r15490: `opened` = the id of one mail of a conversation a PERSON opened — asked now in place of the cursor's next, the same ask at
   *  the same price behind the same gates (the state, the owner, the first minute, the hub's six, the caller's prepare, the strikes); the
   *  cursor and the hub's one place stay where they are. {wait: 'opened-over'} = nothing to ask for it (its row stands: ended or struck, or
   *  the first pass is over): the caller lets it go */
  async function step(account, { page, ask, live, prepare = null, opened = null } = {}) {
    if (closed) return { wait: 'closed' };
    if (busy) return { wait: 'busy' };
    busy = true;
    const a = String(account);
    stepAt = { account: a, gen: dropGen.get(a) || 0 };
    try {
      const out = await stepOne(a, { page, ask, live, prepare, opened });
      // r14858 (1): the end's own answer kept for the steps after it (its counts with the end said; an end under a hold's name by that name)
      if (done.has(a) && !doneAnswer.has(a) && out && !out.quiet) { if (out.done === true) doneAnswer.set(a, { done: true, counts: out.counts, said: false }); else if (typeof out.ended === 'string') doneAnswer.set(a, { ended: out.ended }); }
      // r14063: THE ACCOUNT WAS DROPPED WHILE THIS STEP WAS OUT — its writes were refused (writeState) and nothing it marked stands: a
      // new link of the same id finds no run, as the removal left it
      if (droppedSince(a)) { forget(a); return { dropped: true }; }
      return out;
    } finally { busy = false; stepAt = null; }
  }
  async function stepOne(account, { page, ask, live, prepare, opened }) {
    // a HELD run asks nothing until its hold is lifted (lift(): a person's act, or U3c's own retry of a hold that lifts by itself — r10434 (iv))
    if (held.has(account)) return { hold: held.get(account), still: true };
    if (goneSet.has(account)) return { ended: 'account-gone', quiet: true };   // C4: ended quietly — never a new owner taken on a folder its own mark left
    // 主开发 r14858 (1): a run that ENDED in this process costs nothing a step — no state read, no walk of its rows: the step answers what
    // the end answered (its counts, or the hold's name it ended under), its end never said again (a removal forgets it)
    if (done.has(account)) return { ...(doneAnswer.get(account) || { done: true }), still: true };
    // r11290 Q2: THE STATE FIRST — an account whose run never started (no state) or has ended gets nothing of the run: no owner mark,
    // no listing of its folder
    const rd = OMR.stateRead(await store.oldMailRead(account));
    if (rd.missing) return { notStarted: true };   // only THE START writes a state (U3c)
    if (rd.ended) { done.add(account); return { ended: rd.ended }; }
    if (rd.hold) return hold(account, rd.hold);
    // C4: A SELF HOLD's WAIT READ BACK (this process's, or one before a restart): nothing is asked before its instant
    { const rt = OMR.retryOf(rd.state.retry, now()); if (rt && now() < rt.until) { retryUntil.set(account, rt.until); return hold(account, rt.why); } }
    const own = await ownerOf(account);
    if (own.hold === 'account-gone') return gone(account);
    if (own.hold) return hold(account, own.hold);
    let st = rd.state;
    const e = OMR.stateEnd(st);
    if (e.write) { st = { ...st, written: true }; if (!(await writeState(account, st, { land: true }))) return hold(account, 'store-error'); }
    if (e.done) { done.add(account); if (running === account) running = null; return { done: true, counts: e.counts, said: e.write }; }
    let v;
    // 主开发 r15490: THE OPENED CONVERSATION's MAIL in place of the cursor's next (`first` never true: the cursor stays; stepNext passes it by
    // when the cursor comes there — kept, ended, or struck in this pass)
    if (opened !== null) {
      if (st.firstDone === true || st.rows[opened]) return { wait: 'opened-over' };
      v = { ask: opened, pass: st.pass };
    } else for (let n = 0; ; n++) {
      // B4 (r11120): NOT READ IS NEVER EMPTY — a page door that THROWS holds by the store's name (never a rejected step, never an end)
      let pg;
      try { pg = await page(st.cursor, PAGE); } catch { return hold(account, 'store-error'); }
      v = OMR.stepNext(st, { page: pg, now: now() });
      if (v.firstDone) {
        st = { ...st, firstDone: true };
        // r10956 M3 — THE END IS SAID AT THE STEP THAT REACHES IT: the first pass over with nothing left open (the ordinary mailbox, no
        // exception) is the run's END — judged again here, before anything else, written once and said
        const e2 = OMR.stateEnd(st);
        if (e2.done) {
          st = { ...st, written: true };
          if (!(await writeState(account, st, { land: true }))) return hold(account, 'store-error');
          done.add(account); if (running === account) running = null;
          return { done: true, counts: e2.counts, said: e2.write };
        }
        await writeState(account, st);
        continue;
      }
      if (v.advance === undefined) break;
      st = OMR.stateAfter(st, { id: v.advance, out: { skip: true }, pass: st.pass, first: true }).state;
      await writeState(account, st);   // the cursor alone: owed, not awaited
      if (n + 1 >= ADVANCES_MAX) return { wait: 'pages' };
    }
    if (v.hold) return hold(account, v.hold);
    const cl = OMR.stateClamped(st, v.clamped);
    if (cl.land) { st = cl.state; if (!(await writeState(account, st, { land: true }))) return hold(account, 'store-error'); }
    if (v.wait) return { wait: v.wait, until: v.until };
    if (v.done) return hold(account, 'store-error');   // the rows say done while the end does not: never guessed
    // the owner once more — no generation after ours — then THE HUB's ONE RUNNING PLACE: the verdict and its write in ONE synchronous step
    const own2 = await ownerOf(account);
    if (own2.hold === 'account-gone') return gone(account);
    if (own2.hold) return hold(account, own2.hold);
    const t = tick();
    if (t - started < firstAskAfterMs) return { wait: 'start-minute' };   // r11014 T3: a process's FIRST ask waits a whole minute after its driver's start
    prune(t);
    // r10956 M2 — EVERY CALL TO THE PROVIDER IS COUNTED BEFORE IT GOES, the live read as an ask: an ask goes only while the live read it may
    // need still fits in the hub's six a minute (its slot kept: at most five asks a minute when nothing answers odd, never a seventh call)
    // B2 (r11120): the ask's own calls at their WORST case (worstCalls) and the live read's slot kept: asksLastMinute = the minute's calls +
    // the ask's worst — never a seventh call when the ask makes its most and answers odd
    const hv = OMR.hubVerdict({ account, running: opened !== null ? null : running, runningHeld: running !== null && held.has(running), runningDone: running !== null && done.has(running), asksLastMinute: asks.length + worstCalls });
    if (!hv.go) return { wait: hv.wait };
    if (opened === null) running = hv.running;   // r15490: one ask for an opened conversation takes no place and gives none up
    // r11290 M2: A READ THE CALLER OWES BEFORE THIS ASK (the labels listing, once a start of the driver) goes HERE — after every gate of the
    // step (a state that stands, this hub owning the run, the first minute, the hub's place and its minute) — IN PLACE of the ask, inside
    // the ask's own reserve (worstCalls), its calls told and counted; the ask comes at the next step
    if (typeof prepare === 'function') {
      let pr = null;
      try { pr = await prepare(); } catch { pr = { made: true }; }
      let pc = 0;
      if (pr && pr.made === true) { pc = Number.isSafeInteger(pr.calls) && pr.calls >= 1 ? pr.calls : worstCalls; stamp(tick(), pc); made += pc; }   // r11839 M4: its calls at the instant the read answered
      // r11335 N2: A SCOPE THE RUN CAN ONLY HOLD is the DRIVER's hold — the account gives up the hub's one running place (hubVerdict's
      // head: a held account never makes the others wait); the caller lifts it when the scope's words change
      if (pr && typeof pr.hold === 'string' && pr.hold) return hold(account, pr.hold);
      if (pc) return { prepared: true, calls: pc };
    }
    asks.push(t); made += 1;   // the ask's first call, at the instant it was entered while it is in flight (r11839 M4: moved to its answer below)
    let answer;
    try { answer = await ask(v.ask); } catch (err) { answer = { error: String((err && err.code) || err) }; }
    // B2: ONE ASK = ONE CALL, OR THE CALLS IT MADE ARE TOLD — the minute counts what the engine is told; an answer that says nothing is
    // counted at the worst case (one call is already in the minute)
    const told = answer && Number.isSafeInteger(answer.calls) && answer.calls >= 1 ? answer.calls : worstCalls;
    { const ta = tick(); restamp(t, 1, ta); stamp(ta, told - 1); }   // r11839 M4: every call of the ask at the instant it ANSWERED — none was sent later
    made += told - 1;
    const c = OMR.classify(answer);
    let out, r = null;
    const size = answer && answer.landedBytes !== undefined ? { bytes: answer.landedBytes } : {};   // r15488: what those mails take on the disk, as the ask tells it
    if (c.cls === 'ok') out = { kept: true, n: Number.isSafeInteger(answer && answer.landed) && answer.landed >= 0 ? answer.landed : 1, ...size };   // U3c unit C (C2): every owed mail the ask landed counts
    else if (c.cls === 'end') out = { end: c.why, ...(Number.isSafeInteger(answer && answer.landed) && answer.landed > 0 ? { n: answer.landed, ...size } : {}) };   // r11839 (small): the other owed mails of its conversation that landed count
    else if (c.cls === 'hold') return heldBy(account, st, c.why, null, c.waitMs);   // the state as it stood (C4: a self hold's count and its instant added): the mail is asked again when the hold lifts
    else {
      // r11335 P1: THE COUNT IS THE LAW AT THE LIVE READ TOO — the minute read AGAIN before it (a person's open noted while the ask was in
      // flight): where the live read AT ITS WORST would not fit (r11390 (1): a refresh of the sign-in inside it — liveWorstCalls), the live
      // read is put off — the odd answer written nowhere, nothing struck, the mail asked again later
      { const t2 = tick(); prune(t2); if (asks.length + liveWorstCalls > OMR.HUB_ASKS_PER_MIN) return { wait: 'live-minute' }; }
      const tl = tick(); stamp(tl, 1); made += 1;   // the live read is one of the hub's six
      let liveOk = false;
      // B2: the live read answers true, or {ok: true, calls} — the calls it TOLD beyond its one counted in the minute (a token refresh)
      let lc = 1;
      try { const lr = await live(); liveOk = lr === true || (!!lr && lr.ok === true); lc = lr && Number.isSafeInteger(lr.calls) && lr.calls >= 1 ? lr.calls : 1; made += lc - 1; } catch { liveOk = false; }
      { const tl2 = tick(); restamp(tl, 1, tl2); stamp(tl2, lc - 1); }   // r11839 M4: the live read's calls at the instant it answered
      r = OMR.afterOdd(st.rows[v.ask] || {}, { liveOk, pass: v.pass, now: now(), id: v.ask, c, streak: OMR.streakOf(st.row, c) });
      out = { odd: r };
    }
    const a = OMR.stateAfter(st, { id: v.ask, out, pass: v.pass, first: v.first === true });
    if (a.hold) return hold(account, a.hold);   // r11014 T2: an outcome of no known kind settles nothing and holds
    // C4: «with no change» — an ask that did not end in a self hold clears the count (the next meeting is a first again)
    if (r && r.next === 'hold') {
      // a hold that lifts by itself: its state and its count in ONE landed write; any other (the account's refusal) writes its state as
      // before — the row restored, the cursor where it stands — and holds
      if (OMR.SELF_HOLDS.includes(r.why)) return heldBy(account, a.state, r.why, r.words);
      if (!(await writeState(account, a.state, { land: a.land }))) return hold(account, 'store-error');
      return hold(account, r.why, r.words);
    }
    const { retry: _r0, ...moved } = a.state;
    if (!(await writeState(account, moved, { land: a.land || a.state.retry !== undefined }))) return hold(account, 'store-error');   // an exception not on disk: nothing more is asked
    return { asked: v.ask, cls: c.cls };
  }

  /** C4: a run whose OWN mark is gone with none later (the account's folder removed — a person disconnected the mailbox) ENDS for that
   *  account QUIETLY: nothing written (there is no folder), no page line (nothing for a person to do); the caller journals it once */
  function gone(account) { goneSet.add(account); held.delete(account); heldWords.delete(account); retryUntil.delete(account); done.add(account); if (running === account) running = null; return { ended: 'account-gone', quiet: true }; }
  /** a person's act on the account (a sign-in, an edit, a Reconnect — U3c's door), or U3c's own retry of a hold that lifts by itself,
   *  lifts its hold: the next step judges again (the owner, the state) and may ask */
  function lift(account) { const a = String(account); held.delete(a); heldWords.delete(a); }
  /** C4: a SELF hold whose instant has come — the caller lifts it (the next step asks again, the state's count read back) */
  function retryDue(account) { const a = String(account), u = retryUntil.get(a); return held.has(a) && OMR.SELF_HOLDS.includes(held.get(a)) && u !== undefined && now() >= u; }   // r15475: a SELF hold's alone — the instant of one lifted before stays in the map, and lifted every later hold of another kind (the account's refusal, the store) at every tick
  /** 主开发 r15475: a hold of the HUB's OWN that can pass (its disk, its storage) met an hour ago or more, and no wait the vendor stated still to
   *  come (a rate met while the state could not be written; an instant further ahead than the longest wait there is, a day, was written before
   *  the wall clock was set back and holds nothing) — the engine's tick looks at the disk itself, and lifts or renews; the storage's is
   *  lifted, the next step being the try */
  function hubRetryDue(account) {
    const a = String(account), left = retryUntil.has(a) ? retryUntil.get(a) - now() : 0;
    if (left > 0 && left <= OMR.RETRY_MAX_WAIT_MS) return false;
    return held.has(a) && heldSince.has(a) && OMR.hubRetryDue(held.get(a), tick() - heldSince.get(a));
  }
  /** …looked at and still so: held on under the name it has now, an hour from this look (an account no longer held: nothing) */
  function renew(account, why) { const a = String(account); if (held.has(a)) hold(a, why); }
  /** 主开发 r15490: THE HUB's ONE PLACE GIVEN UP by an account the caller says cannot go, though nothing holds it here (the person switched it
   *  off, its own live pass fails, its history is being fetched): the next account's step takes it, and this one's turn comes again behind that one. Never while a step is out */
  function yieldPlace(account) { if (!busy && running === String(account)) running = null; }
  /** B6 (r11120): a PERSON's own read of the provider (an open while the run waits its turn) goes at once and is counted in the SAME minute:
   *  the engine tells the driver each such call, and the run's next ask waits for the room it took. → `landed()`: the caller calls it when
   *  that read ANSWERED — its calls move to that instant (r11839 M4: never a send later than the stamp) */
  function noteCall(account, n = 1) { if (closed) return () => {}; const k = Number.isSafeInteger(n) && n >= 1 ? n : 1; const t = tick(); prune(t); stamp(t, k); let moved = false; return () => { if (closed || moved) return; moved = true; const t1 = tick(); prune(t1); restamp(t, k, t1); }; }   // r11290 Q3: the noted calls pruned as they age (a dark hub's opens never grow it)
  /** the driver goes (the engine's stop): its slot in this process is free; a step after it asks nothing */
  function close() { closed = true; if (liveDriver === me) liveDriver = null; }
  /** the account REMOVED (line 2): its run and its state dropped at the removal — the running place freed */
  async function drop(account) {
    const a = String(account);
    dropGen.set(a, (dropGen.get(a) || 0) + 1);   // r14063: a step of this account in flight now writes nothing more and keeps no mark
    forget(a);
    return store.oldMailDrop(a);
  }
  return { step, lift, retryDue, hubRetryDue, renew, yieldPlace, drop, noteCall, close, callsMade: () => made, runningNow: () => running, heldOf: (a) => held.get(String(a)) || null,
    holdOf: (a) => (held.has(String(a)) ? { why: held.get(String(a)), words: heldWords.get(String(a)) || null } : null), doneOf: (a) => done.has(String(a)), ownerOf: (a) => owners.get(String(a)), callsLastMinute: () => { const t = tick(); return asks.filter((x) => x > t - 60e3).length; } };
}

module.exports = { createOldMailRuns, PAGE, ADVANCES_MAX, DRIVER_EXISTS };
