// scripts/lib/park-landing.mjs — THE PARK's LANDING LAW, ONE TEXT (主开发 r10825). Moved WHOLE out of scripts/lib/notify-retry-rigs.mjs
// (record 3631's cure, r10614 / r10615; the rigs module imports it from here and hands it on): every suite that fires the deliverer's
// retry timers on a manual clock, or settles its retries, takes the park's landing through THIS file — never a copy of the law. The
// class (r10825): test-notify-retry and test-notify-retry-landing (through the rigs), test-delivery-wake-line, test-park-step (r10838:
// its posting setup), test-spend-held-lift, the three paced suites (through scripts/lib/paced-wake-rig.mjs), test-msg-retry-held. The
// census of the class stands in test-notify-retry-landing: a suite that settles the deliverer's retries without this file is NAMED.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import './door-budget.mjs';   // 主开发 r15177: the doors that answer at once get ROOM on a loaded machine (the process's one writer), for every suite of this class
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

// 主开发 r10614 / r10615 — THE MANUAL CLOCK NEVER RUNS PAST THE PARK's WRITE IN FLIGHT. A post whose claim stamp did not land within
// its own bound (500 ms on the loop then; three seconds off it since r15177) is put back, never posted, and the writer's LANDING sends it at the same instant (主开发 r9100 (a)
// / r9153). Twice in one hour on machine 1 (b1ed254a0-20261209071020-both, leg (d); d43379c2a-20261209070931-both, S31) the park's
// writes took 3 to 10 s, and the rigs' manual clock leapt past a stamp still in flight: the ladder shifted, and S31's turn end
// handed over what the park's own timer had put back. So, after each fired timer, WHILE the park's write is at the writer: its
// landing (the deliverer's own word, whenRetryOnDisk), then the landing's own turns (the spell ends and re-arms its frames at that
// same instant) — under a NAMED bound that says what it saw at it. A fast disk waits for nothing. Where a leg needs the posts too
// (S31's two waits), the posts in flight settled after it (the deliverer's settleRetries), under the same bound.
export const PARK_LANDING_MS = 30000;
export const SWG = () => require(path.join(REPO, 'src/store-writer.js')).storeWriter();
/** 主开发 r10713: the landing waits' own tally — how many fired timers asked, how many found the park's write still at the writer and
 *  waited, and their milliseconds in all (said by each file at its end: what the cure costs, measured, never inferred from silence) */
export const landingStats = { asked: 0, waited: 0, ms: 0 };
/** B-574d (主开发 r15177) — A STAMP IS WAITED FOR OFF THE LOOP: a fired timer's post is handed a landing later, never inside the timer's own
 *  call, and a sweep stamps its conversations one after the other. THE SWEEP HANDED: while an attempt is in flight AND the park's write is at the
 *  writer, its landing. It ends when no attempt is in flight, or when nothing of the park is at the writer (the post is on the wire, where a
 *  leg may hold it) — over two turns of the loop. `placed`: the leg's own hold stands, never waited. → false at the bound, or at a hold */
export async function stampsHanded(deliver, parkFile, writer = null, { placed = null } = {}) {
  if (typeof deliver.retryInFlightCount !== 'function' || typeof deliver.whenRetryOnDisk !== 'function') return true;
  const end = Date.now() + PARK_LANDING_MS;
  for (let still = 0; still < 2;) {
    await new Promise((r) => setImmediate(r));
    if (!deliver.retryInFlightCount() || !(writer || SWG()).pending(parkFile)) { still++; continue; }
    if ((typeof placed === 'function' && placed()) || Date.now() >= end) return false;
    if (await deliver.whenRetryOnDisk({ timeoutMs: Math.max(1, end - Date.now()) })) still = 0; else still++;   // a write that failed, a park held unread: nothing to wait for
  }
  return true;
}
export async function parkLanding(deliver, parkFile, writer = null) {
  await stampsHanded(deliver, parkFile, writer);
  landingStats.asked++;
  if (!(writer || SWG()).pending(parkFile)) return true;
  landingStats.waited++;
  const t0 = Date.now(), landed = await deliver.whenRetryOnDisk({ timeoutMs: PARK_LANDING_MS });
  for (let i = 0; i < 3; i++) await new Promise((r) => setImmediate(r));   // the landing's own turn: setImmediate(endStampSpell) runs
  landingStats.ms += Date.now() - t0;
  if (!landed) console.log(`  · the park's write was still in flight at the ${PARK_LANDING_MS / 1000} s bound (${Date.now() - t0} ms after the fired timer): the clock goes on`);
  return landed;
}
export async function parkSettled(deliver, parkFile, writer = null) {
  const landed = await parkLanding(deliver, parkFile, writer), n = await deliver.settleRetries(PARK_LANDING_MS);
  if (n < 0) console.log(`  · ${-n} post(s) of the park still in flight at the ${PARK_LANDING_MS / 1000} s bound`);
  return landed && n >= 0;
}
/** THE CONTROL's PLANTED STALL (主开发 r10615): a writer whose NEXT write of the PARK, once armed (stall()), is held in flight for
 *  `holdMs` — past the stamp's own bound, by placement — and then lands by itself; every other write of the park lands at once (a disk that
 *  stalls, then serves), every other store through the real writer. The stall a loaded disk made, PLACED, never loaded. */
export const HOLD_MS = 600;
export function heldParkWriter(parkFile, holdMs = HOLD_MS) {
  const real = SWG(), st = { owed: null, armed: false, stalling: false, soon: false, stamp: false, waiters: [], steps: [], held: 0, landed: 0 };
  const land = () => {
    const o = st.owed; if (!o) return; st.owed = null;
    try { fs.writeFileSync(parkFile, o.produce(), { mode: 0o600 }); st.landed++; if (o.onWritten) o.onWritten(true); } catch (e) { if (o.onWritten) o.onWritten(false, e); }
    for (const w of st.waiters.splice(0)) w(true);
    for (const s of st.steps.splice(0)) { try { s(); } catch { } }
  };
  const W = {
    dirty(file, opts) {
      if (file !== parkFile) return real.dirty(file, opts);
      st.owed = opts;
      if (st.armed && !st.stalling) { st.armed = false; st.stalling = true; st.held++; setTimeout(() => { st.stalling = false; land(); }, holdMs); }
      else if (!st.stalling && !st.soon) { st.soon = true; setImmediate(() => { st.soon = false; if (!st.stalling) land(); }); }
    },
    pending(file) { return file === parkFile ? !!st.owed : real.pending(file); },
    durable(file, o = {}) {
      if (file !== parkFile) return real.durable(file, o);
      const stamp = st.stamp; st.stamp = false;
      if (!st.owed) return Promise.resolve(true);
      if (stamp && st.stalling) return Promise.resolve(false);   // B-574d (主开发 r15177): the stall IS past the stamp's bound (3 s off the loop), by placement: answered at once, never waited out
      return new Promise((res) => { const t = setTimeout(() => res(false), Number(o.timeoutMs) || 3000); st.waiters.push((v) => { clearTimeout(t); res(v); }); });
    },
    flushSync(names, o) {
      const rest = (names || []).filter((f) => f !== parkFile), r = rest.length ? real.flushSync(rest, o) : { written: [], left: [], ms: 0 };
      if ((names || []).includes(parkFile) && st.owed && !st.stalling) land();   // a disk that serves: the flush lands it now
      const mine = (names || []).includes(parkFile) && st.owed ? [{ file: parkFile, name: 'msg-retry.write', why: 'held in flight by the control (a planted stall)' }] : [];
      return { ...r, left: [...((r && r.left) || []), ...mine] };
    },
    afterLanding(file, step, o) {
      if (file !== parkFile) return real.afterLanding(file, step, o);
      if (/stamp|posting mark/.test(String(o && o.what))) st.stamp = true;   // a stamp by its own words: the wait it asks next is its bound
      if (!st.owed) return Promise.resolve({ landed: true, value: step() });
      return new Promise((res) => st.steps.push(() => res({ landed: true, value: step() })));
    },
  };
  return { W, st, stall: () => { st.armed = true; } };
}

// ── 主开发 r10947 — THE NARROWER FORM. A settle waits for the park's landing ONLY WHILE A STAMP SPELL STANDS OPEN: the law never asked more
// (every other write at the writer changes nothing the clock reads; in the paced suites, waiting on each of them cost three seconds and
// bought nothing). The deliverer SAYS when a spell opens (stampNotLanded) and when it ends (endStampSpell): THE TWO PHRASES STAND HERE ONCE,
// and test-notify-retry-landing reads the deliverer's own source for them — a moved word is red BY NAME there, never a quiet pass; and a
// copy of this watcher blind to the opening phrase lets the clock leap past a put-back there (the law's own red). The wait has ONE named
// bound (PARK_LANDING_MS); past it the landing is NOT FORMED, said by name, counted in the closing line of the suite (unformedTail /
// closingLog).
export const SPELL_OPENS = 'is NOT posted — its stamp did not land on disk';
export const SPELL_ENDS = 'put back in this spell';
/** over a suite's own log lines (the array its deliverer logs into) → () => a spell open NOW, read from where it last read */
export function spellWatch(logs, { opens = SPELL_OPENS, ends = SPELL_ENDS } = {}) {
  let i = 0, open = false;
  return () => { for (; i < logs.length; i++) { const l = String(logs[i]); if (l.includes(opens)) open = true; else if (l.includes(ends)) open = false; } return open; };
}
export const spellStats = { asked: 0, waited: 0, ms: 0, held: 0 };
const unformed = [];
export const unformedTail = () => (unformed.length ? `, ${unformed.length} NOT FORMED: ${unformed.join('; ')}` : '');
/** a checker's log (scripts/lib/check.mjs checker({ log })): its closing line carries the NOT FORMED count */
export const closingLog = (l) => console.log(unformed.length && /^\n(?:ALL PASS \(\d+|\d+ FAILED \(\d+ passed)\)$/.test(l) ? `${l.slice(0, -1)}${unformedTail()})` : l);
/** the settle's landing, narrowed → 'none' (no spell open: nothing to wait for) | 'landed' | 'bound' (NOT FORMED, said here by name)
 *  | 'held' (主开发 r11072: `placed` = the leg's OWN hold of the park, true while it stands — a scene that holds the park's writes ON
 *  PURPOSE to judge the put-back road, test-delivery-wake-line's sections 26 to 28: the spell it opens IS the scene, never waited and
 *  never NOT FORMED; counted in spellStats.held. Once the leg lifts it, the same spell is waited as every other) */
export async function spellLanding(deliver, parkFile, writer, spellOpen, { what = 'a settle', placed = null } = {}) {
  spellStats.asked++;
  await stampsHanded(deliver, parkFile, writer, { placed });
  if (!spellOpen()) return 'none';
  if (typeof placed === 'function' && placed()) { spellStats.held++; return 'held'; }
  spellStats.waited++; const t0 = Date.now();
  landingStats.asked++; landingStats.waited++;
  const landed = typeof deliver.whenRetryOnDisk === 'function' ? await deliver.whenRetryOnDisk({ timeoutMs: PARK_LANDING_MS }) : await parkLanding(deliver, parkFile, writer);   // r11068: the DELIVERER's own writer (a suite may hand it one of its own)
  for (let i = 0; i < 3; i++) await new Promise((r) => setImmediate(r));   // the landing's own turns even when nothing was pending: the spell's end re-arms its frames
  spellStats.ms += Date.now() - t0;
  if (landed && !spellOpen()) return 'landed';
  const tag = `the park's landing (${what})`;
  unformed.push(tag);
  console.log(`  - SKIP — NOT FORMED: ${tag}: a stamp spell still stood open at PARK_LANDING_MS (${PARK_LANDING_MS / 1000} s) — the clock goes on; the legs still judge`);   // r11068 T6
  return 'bound';
}

/** 主开发 r11068 T1 — THE SWEEP AWAITED FIRST: the deliverer's timer runs its sweep conversation by conversation and hands no promise back,
 *  so a landing looked for right after the timer's call can miss a later conversation's stamp line (its spell opens AFTER the watcher has
 *  looked). The posts in flight are settled first (the deliverer's settleRetries, as the paced rig does), then the landing, narrowed */
export async function sweepLanding(deliver, parkFile, spellOpen, { what = 'a clock', settleMs = 2000 } = {}) {
  if (typeof deliver.settleRetries === 'function') await deliver.settleRetries(settleMs);
  return spellLanding(deliver, parkFile, null, spellOpen, { what });
}
