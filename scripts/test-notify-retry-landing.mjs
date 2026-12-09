#!/usr/bin/env node
// test-notify-retry-landing — THE CONTROL BY PLACEMENT of record 3631's cure (主开发 r10614 / r10615), moved WHOLE out of
// test-notify-retry by 主开发 r10713: with it that suite read 10064 / 10202 ms QUIET (run a580f2e30-20261209130800-both), over the
// fast bound. The cure stays there (the rigs' manual clock never runs past the park's write in flight; S31's waits on facts); the
// control that proves it stands here, over the same rigs (scripts/lib/notify-retry-rigs.mjs, imported by both files — nothing copied).
// A planted writer holds the park's NEXT write in flight past the stamp's own 500 ms budget, then serves: the OLD form (the manual
// clock leaping, S31's 8 ms sleeps) reads the two reds of 2026-12-09; the CURED form reads what a fast disk reads.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { scratchDir } from './scratch.mjs';
import { rig, ownerRig, NOTIFY, OK_R4, eng, base, parkLanding, parkSettled, heldParkWriter, HOLD_MS, landingStats } from './lib/notify-retry-rigs.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const AR = require(path.join(REPO, 'src/agent-routes.js'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let pass = 0, fail = 0, seq = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + (e !== undefined ? ' — ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 900) : '')); } };

// 主开发 r10615 — THE CONTROL BY PLACEMENT for the waits above: the park's next write held in flight past the stamp's own budget by a
// planted writer (HOLD_MS) forms the stall a loaded disk made, on any machine. The OLD form (the manual clock leaping, S31's 8 ms
// sleeps) reads it as the two reds did — the ladder's attempts put back (shifted), S31's entry taken by the turn end's hand-over; the
// CURED form (the waits on the landing) reads what a fast disk reads.
{
  const MISS = async () => ({ ok: false, reason: 'timeout', phase: 'connect', transient: true, elapsedMs: 5000 });
  const ladder = async (cured) => {
    const name = `held-ladder-${cured ? 'cured' : 'old'}`, dir = path.join(scratchDir('ntr'), name), H = heldParkWriter(path.join(dir, 'msg-retry.json'));
    const R = rig(name, { dataDir: dir, writer: H.W });
    await NOTIFY(R); await parkLanding(R.deliver, path.join(dir, 'msg-retry.json'), H.W);
    const t0 = R.now(), ats = [];
    R.setAnswer(async () => { ats.push(+((R.now() - t0) / 60000).toFixed(2)); return MISS(); });
    H.stall();   // the first attempt's claim stamp: held in flight past its budget
    await R.advance(4 * 60 * 1000, { landings: cured });
    return { ats, held: H.st.held, attempts: R.events.filter((e) => e.ev === 'attempt').map((e) => (e.extra && e.extra.why) || '').join(',') };
  };
  const lo = await ladder(false), lc = await ladder(true), want = JSON.stringify([0.5, 1.5, 3.5]);
  ok(lo.held === 1 && lc.held === 1 && JSON.stringify(lo.ats) !== want && JSON.stringify(lc.ats) === want,
    `r10615 CONTROL (the ladder): one park write held ${HOLD_MS} ms past the stamp's budget — the OLD manual clock reads the attempts at ${JSON.stringify(lo.ats)} (put back: ${lo.attempts || 'none said'}), the CURED one at ${JSON.stringify(lc.ats)} as a fast disk does`, { lo, lc });
  const s31 = async (cured) => {
    const name = `held-s31-${cured ? 'cured' : 'old'}`, dir = path.join(base, `${name}-${++seq}`), H = heldParkWriter(path.join(dir, 'msg-retry.json'));
    const R = ownerRig(name, { dataDir: dir, writer: H.W });
    await R.notify('finished'); await parkLanding(R.deliver, R.parkFile, H.W);
    const id = R.parkId();
    R.answerAll(OK_R4);
    await R.deliver.deliverToConversation(R.cid, 'a direct one', { kind: 'notification', spendReason: 'peer-message' });
    AR.drainNotifsUnderCap(R.jm, R.deliver, R.cid, AR.INLINE_CAP, () => { });
    await R.advance(5000, { landings: cured });
    await R.turnEnd();
    R.session._isStreaming = true;
    H.stall();   // the park's own timer's stamp at the floor's end: held in flight past its budget
    await R.advance(25_000, { landings: cured }); if (cured) await parkSettled(R.deliver, R.parkFile, H.W); else await sleep(8);
    await R.turnEnd(); if (cured) await parkSettled(R.deliver, R.parkFile, H.W); else await sleep(8);
    return { engine: eng(R, id), held: H.st.held, ledger: R.ledger.map((x) => x.reason) };
  };
  const so = await s31(false), sc = await s31(true);
  ok(so.held === 1 && sc.held === 1 && so.engine.posts === 0 && sc.engine.posts === 1 && sc.engine.charges === 1 && JSON.stringify(sc.ledger) === JSON.stringify(['peer-message', 'job-notification']),
    `r10615 CONTROL (S31): one park write held ${HOLD_MS} ms past the stamp's budget — the OLD 8 ms sleeps read the park's own post ${so.engine.posts}, its ledger ${JSON.stringify(so.ledger)} (the turn end's hand-over took it); the CURED waits read post ${sc.engine.posts}, charge ${sc.engine.charges}, ledger ${JSON.stringify(sc.ledger)} — the table's`, { so, sc });
}

console.log(`\n  · the park landing waits (r10615): ${landingStats.waited} of ${landingStats.asked} fired timers found the park's write at the writer and waited, ${landingStats.ms} ms in all`);
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
