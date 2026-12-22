#!/usr/bin/env node
// rate_limit_event passive quota capture (B-e5c9). ONE shared implementation
// (src/rate-limit-capture.js) drives BOTH local and remote chat sessions —
// this pins the parse + the identity-group cache discipline that the server
// wiring depends on. Real captured-sample shapes + the anti-poison fetchedAt
// rule (a resetsAt-only event must not promote a stale file to "freshest").
import { anchored, landedFile } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { parseRateLimitEvent, captureRateLimitEvent, keepOwnIdentity, lanesOf, lanesSnapshot } = require(REPO + '/src/rate-limit-capture.js');

let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? '\n    ' + e : '')); } };

// ── parse ──
// the EXACT shape captured from a real 2.1.226 buffer (5h, allowed, overage)
const real = parseRateLimitEvent({ type: 'rate_limit_event', rate_limit_info: { status: 'allowed', resetsAt: 1786332600, rateLimitType: 'five_hour', overageStatus: 'rejected', overageDisabledReason: 'org_level_disabled_until', isUsingOverage: false }, uuid: 'x', session_id: 's' });
ok(gateOf(real) && real.kind === 'fiveHour' && real.status === 'allowed' && real.resetsAt === 1786332600, 'parses a real captured 5h event');
ok(real.utilization === null, 'no utilization in that sample → null (not fabricated)');
ok(real.overage.status === 'rejected' && real.overage.inUse === false, 'overage fields carried');

const withU = parseRateLimitEvent({ type: 'rate_limit_event', rate_limit_info: { status: 'allowed', rateLimitType: 'seven_day', utilization: 63, resetsAt: 1786900000 } });
ok(withU.kind === 'sevenDay' && withU.utilization === 0.63, 'integer-percent utilization normalized to 0..1');

const rej = parseRateLimitEvent({ type: 'rate_limit_event', rate_limit_info: { status: 'rejected', rateLimitType: 'five_hour', resetsAt: 1786900000 } });
ok(rej.status === 'rejected', 'rejected status parsed (structured exhaustion signal)');

ok(parseRateLimitEvent({ type: 'assistant' }) === null, 'non-event returns null');
ok(parseRateLimitEvent({ type: 'rate_limit_event' }) === null, 'event with no info returns null');
// camelCase defensive path (2.227.6 — a future JSONL copy)
const camel = parseRateLimitEvent({ type: 'rate_limit_event', rateLimitInfo: { status: 'allowed', rate_limit_type: 'five_hour', used_percentage: 42 } });
ok(gateOf(camel) && camel.kind === 'fiveHour' && camel.utilization === 0.42, 'both key casings accepted');

// ── capture: identity-group cache discipline ──
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-rle-'));
const read = (id) => { try { return JSON.parse(fs.readFileSync(path.join(dir, id + '.json'), 'utf8')); } catch { return null; } };

// a utilization reading writes the bucket + bumps fetchedAt (becomes an anchor)
const r1 = captureRateLimitEvent({ cacheDir: dir, key: 'sub-A', identityIds: ['sub-A'], ev: withU, now: 1000 });
ok(gateOf(r1.ok) && gateOf(r1.wroteReading) && !r1.dead, 'utilization reading writes + flags a reading');
ok(read('sub-A').sevenDay.utilization === 0.63 && read('sub-A').fetchedAt === 1000, 'reading lands + fetchedAt bumped');

// a resetsAt-ONLY event (no utilization, allowed) must NOT promote the file
const noReading = parseRateLimitEvent({ type: 'rate_limit_event', rate_limit_info: { status: 'allowed', rateLimitType: 'seven_day', resetsAt: 1786999999 } });
const r2 = captureRateLimitEvent({ cacheDir: dir, key: 'sub-A', identityIds: ['sub-A'], ev: noReading, now: 5000 });
ok(gateOf(r2.ok) && !r2.wroteReading, 'resetsAt-only event is not a reading');
ok(read('sub-A').sevenDay.resetsAt === 1786999999, 'resetsAt updated in place');
ok(read('sub-A').fetchedAt === 1000, 'fetchedAt NOT bumped by a non-reading (anti-poison: no false anchor promotion)');

// rejected ⇒ dead bucket, utilization 1, self-expiring reset
const r3 = captureRateLimitEvent({ cacheDir: dir, key: 'sub-A', identityIds: ['sub-A'], ev: rej, now: 9000 });
ok(gateOf(r3.dead) && read('sub-A').fiveHour.utilization === 1 && read('sub-A').fiveHour.status === 'limited', 'rejected marks the bucket dead (utilization 1)');

// identity group: freshest file is the base; siblings marked WITHOUT gaining freshness
fs.writeFileSync(path.join(dir, 'gid-fresh.json'), JSON.stringify({ fetchedAt: 8000, fiveHour: { utilization: 0.1 } }));
fs.writeFileSync(path.join(dir, 'gid-stale.json'), JSON.stringify({ fetchedAt: 100, fiveHour: { utilization: 0.9 } }));
const deadEv = parseRateLimitEvent({ type: 'rate_limit_event', rate_limit_info: { status: 'rejected', rateLimitType: 'five_hour' } });
captureRateLimitEvent({ cacheDir: dir, key: '__global__', identityIds: ['__global__', 'gid-fresh', 'gid-stale'], ev: deadEv, now: 12000 });
ok(read('__global__').fiveHour.utilization === 1 && read('__global__').fiveHour.utilization === 1, 'primary (__global__) marked dead');
ok(read('gid-fresh').fiveHour.utilization === 1 && read('gid-fresh').fetchedAt === 8000, 'existing sibling marked dead but fetchedAt UNTOUCHED');
ok(read('gid-stale').fiveHour.utilization === 1 && read('gid-stale').fetchedAt === 100, 'stale sibling marked dead, still stale (never promoted)');
ok(read('__global__').fetchedAt === 12000, 'primary reading is dead ⇒ fetchedAt bumped (it IS a reading)');

// never CREATE a sibling that did not exist
ok(read('nonexistent') === null && !fs.existsSync(path.join(dir, 'never.json')), 'a missing sibling is never created');

// unknown bucket type surfaces, never silently drops
const scoped = parseRateLimitEvent({ type: 'rate_limit_event', rate_limit_info: { status: 'allowed', rateLimitType: 'weekly_scoped_fable' } });
const rS = captureRateLimitEvent({ cacheDir: dir, key: 'sub-A', identityIds: ['sub-A'], ev: scoped, now: 20000 });
ok(!rS.ok && rS.unknownType === 'weekly_scoped_fable', 'unknown bucket type surfaces unknownType (no silent drop)');

fs.rmSync(dir, { recursive: true, force: true });
// ── ④ scoped weekly capture (2.340.0): seven_day_<model> → scopedWeekly ─────
{
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rlc-scoped-'));
  fs.writeFileSync(path.join(dir, 'sub-s1.json'), JSON.stringify({ fetchedAt: Date.now() - 60000, sevenDay: { utilization: 0.4 } }));
  const ev = parseRateLimitEvent({ type: 'rate_limit_event', rate_limit_info: { rateLimitType: 'seven_day_opus', status: 'allowed_warning', utilization: 0.91, resetsAt: Math.floor(Date.now() / 1000) + 86400 } });
  ok(ev.kind === 'scoped' && ev.scopedName === 'opus', '④ seven_day_opus parses as a scoped reading');
  const r = captureRateLimitEvent({ cacheDir: dir, key: 'sub-s1', identityIds: ['sub-s1'], ev });
  ok(gateOf(r.ok) && verdictOf(r.wroteReading), '④ scoped reading is written (freshest-bump discipline applies)');
  const cache = JSON.parse(fs.readFileSync(path.join(dir, 'sub-s1.json'), 'utf-8'));
  const s = (cache.scopedWeekly || []).find((x) => x.name === 'opus');
  ok(gateOf(s) && Math.abs(s.utilization - 0.91) < 1e-9 && s.asOf > 0, '④ scopedWeekly entry carries utilization + asOf', JSON.stringify(s));
  const evR = parseRateLimitEvent({ type: 'rate_limit_event', rate_limit_info: { rateLimitType: 'seven_day_opus', status: 'rejected' } });
  captureRateLimitEvent({ cacheDir: dir, key: 'sub-s1', identityIds: ['sub-s1'], ev: evR });
  const cache2 = JSON.parse(fs.readFileSync(path.join(dir, 'sub-s1.json'), 'utf-8'));
  ok((cache2.scopedWeekly || []).find((x) => x.name === 'opus')?.utilization === 1, '④ scoped rejection marks the bucket dead (utilization 1)');
  const evO = parseRateLimitEvent({ type: 'rate_limit_event', rate_limit_info: { rateLimitType: 'seven_day_overage_included', status: 'allowed' } });
  ok(evO.kind === 'scoped' && evO.modelCap === true && evO.scopedName === null, '④ seven_day_overage_included is the MODEL-CAP lane: a scoped lane the type does not NAME (inc-mubu23bd-5vxi)');
  fs.rmSync(dir, { recursive: true, force: true });
}

// ── ⑤ the monthly-spend-cap reject (live incident 2026-08-20) UNDER THE LANE
//     RULE (inc-mubu23bd-5vxi): a rejected `seven_day_overage_included` is the
//     account's MODEL-CAP lane — marked dead on THAT lane with the EVENT's
//     resetsAt, the plan week untouched, the overage fields landing as before.
//     With nothing on the account naming the cap it is the placeholder
//     `model:cap` / "Model cap" — never the plan; with a cap sharing the reset
//     it is that cap. (2.361.2 wrote the plan week dead here: the pool then
//     read the account as plan-exhausted for a wall that was the bucket's.)
{
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rlc-ovg-'));
  fs.writeFileSync(path.join(dir, 'sub-m1.json'), JSON.stringify({ fetchedAt: 1000, sevenDay: { utilization: 0.53, status: 'allowed' } }));
  // shape from the REAL captured buffer record (2026-08-20)
  const ev = parseRateLimitEvent({ type: 'rate_limit_event', rate_limit_info: { status: 'rejected', resetsAt: 1787328000, rateLimitType: 'seven_day_overage_included', overageStatus: 'rejected', overageDisabledReason: 'org_level_disabled_until', isUsingOverage: false } });
  ok(ev.kind === 'scoped' && gateOf(ev.modelCap) && ev.status === 'rejected' && ev.windows === null, '⑤ the 2.361.2 record (no unifiedWindows) parses as a rejected MODEL-CAP lane that states no other window');
  const r = captureRateLimitEvent({ cacheDir: dir, key: 'sub-m1', identityIds: ['sub-m1'], ev, now: 1787194614944 });
  ok(gateOf(r.ok) && verdictOf(r.dead), '⑤ capture reports dead (caller triggers immediate pool eval)');
  const c = JSON.parse(fs.readFileSync(path.join(dir, 'sub-m1.json'), 'utf-8'));
  const ph = (c.scopedWeekly || []).find((s) => s.name === 'Model cap');
  ok(Math.abs(c.sevenDay.utilization - 0.53) < 1e-9 && c.sevenDay.status === 'allowed', '⑤ the PLAN week is untouched (2.361.2 wrote it dead — the incident)', JSON.stringify(c.sevenDay));
  ok(gateOf(ph) && ph.utilization === 1 && ph.status === 'limited' && ph.resetsAt === 1787328000, '⑤ …the un-named model cap is marked dead until the EVENT reset (not a 24h guess), under the placeholder', JSON.stringify(c.scopedWeekly));
  ok(gateOf((c.limits || []).some((l) => l.limitId === 'model:cap' && l.scope === 'model' && l.family === null)) && gateOf(r.modelCapLane) && r.modelCapLane.named === false, '⑤ …as `model:cap` (scope model, family null) — the ladder says nothing named it', JSON.stringify(r.modelCapLane));
  ok(gateOf(c.overage) && c.overage.disabledReason === 'org_level_disabled_until', '⑤ monthly-spend-cap state (overage fields) lands in the cache');
  // the warning form: the representative utilization goes to the lane its type names
  const evW = parseRateLimitEvent({ type: 'rate_limit_event', rate_limit_info: { status: 'allowed_warning', resetsAt: 1787677200, rateLimitType: 'seven_day_overage_included', utilization: 0.77, isUsingOverage: false, surpassedThreshold: 0.75 } });
  const dir2 = fs.mkdtempSync(path.join(os.tmpdir(), 'rlc-ovg2-'));
  fs.writeFileSync(path.join(dir2, 'sub-m2.json'), JSON.stringify({ fetchedAt: 1000, fiveHour: { utilization: 0.2 }, sevenDay: { utilization: 0.4, resetsAt: 1787677200 } }));
  captureRateLimitEvent({ cacheDir: dir2, key: 'sub-m2', identityIds: ['sub-m2'], ev: evW, now: 2000 });
  const c2 = JSON.parse(fs.readFileSync(path.join(dir2, 'sub-m2.json'), 'utf-8'));
  ok(Math.abs(c2.sevenDay.utilization - 0.4) < 1e-9 && c2.sevenDay.status !== 'allowed_warning', '⑤ an overage-included WARNING never touches the plan week (2.361.2 wrote its 0.77 there)', JSON.stringify(c2.sevenDay));
  const ph2 = (c2.scopedWeekly || []).find((s) => s.name === 'Model cap');
  ok(gateOf(ph2) && Math.abs(ph2.utilization - 0.77) < 1e-9 && ph2.status === 'allowed_warning', '⑤ …the warning and its utilization ride the model-cap lane', JSON.stringify(c2.scopedWeekly));
  // the same rejection on an account whose Fable cap shares the reset ⇒ THAT cap
  const dir3 = fs.mkdtempSync(path.join(os.tmpdir(), 'rlc-ovg3-'));
  fs.writeFileSync(path.join(dir3, 'sub-m3.json'), JSON.stringify({ fetchedAt: 1000, sevenDay: { utilization: 0.53, resetsAt: 1787328000 }, scopedWeekly: [{ name: 'Fable', utilization: 0.6, resetsAt: 1787328000 }] }));
  const r3 = captureRateLimitEvent({ cacheDir: dir3, key: 'sub-m3', identityIds: ['sub-m3'], ev, now: 1787194614944 });
  const c3 = JSON.parse(fs.readFileSync(path.join(dir3, 'sub-m3.json'), 'utf-8'));
  ok(gateOf(r3.modelCapLane) && gateOf(r3.modelCapLane.named) && r3.modelCapLane.limitId === 'model:fable' && (c3.scopedWeekly || []).find((s) => s.name === 'Fable')?.utilization === 1 && !(c3.scopedWeekly || []).some((s) => s.name === 'Model cap') && Math.abs(c3.sevenDay.utilization - 0.53) < 1e-9,
    '⑤ …and on an account whose FABLE cap shares the reset, the rejection marks Fable (an existing model limit with the same reset IS the lane), nothing else', JSON.stringify({ lane: r3.modelCapLane, scoped: c3.scopedWeekly, sevenDay: c3.sevenDay }));
  // r2: a model-cap rejection that states NO reset, on an account where nothing names the cap — the
  // dead mark must carry a DEADLINE (it had none: bucketRemaining never rolled it, every family read 0 %)
  const ev0 = parseRateLimitEvent({ type: 'rate_limit_event', rate_limit_info: { status: 'rejected', rateLimitType: 'seven_day_overage_included' } });
  const NOW0 = 1787194614;
  const dir4 = fs.mkdtempSync(path.join(os.tmpdir(), 'rlc-ovg4-'));
  fs.writeFileSync(path.join(dir4, 'sub-m4.json'), JSON.stringify({ fetchedAt: 1000, sevenDay: { utilization: 0.53, resetsAt: 1787328000 } }));
  const r4 = captureRateLimitEvent({ cacheDir: dir4, key: 'sub-m4', identityIds: ['sub-m4'], ev: ev0, now: NOW0 * 1000 });
  const c4 = JSON.parse(fs.readFileSync(path.join(dir4, 'sub-m4.json'), 'utf-8'));
  const ph4 = (c4.scopedWeekly || []).find((s) => s.name === 'Model cap');
  ok(gateOf(r4.dead) && gateOf(ph4) && ph4.utilization === 1 && ph4.resetsAt === NOW0 + 24 * 3600, '⑤ r2: a no-reset rejection marks the placeholder dead with the bounded 24 h guess (the plan lanes\' own ladder) — never a deadline-less 0 %', JSON.stringify(c4.scopedWeekly));
  const dir5 = fs.mkdtempSync(path.join(os.tmpdir(), 'rlc-ovg5-'));
  fs.writeFileSync(path.join(dir5, 'sub-m5.json'), JSON.stringify({ fetchedAt: 1000, sevenDay: { utilization: 0.53, resetsAt: 1787328000 }, scopedWeekly: [{ name: 'Model cap', utilization: 0.7, resetsAt: 1787300000 }] }));
  captureRateLimitEvent({ cacheDir: dir5, key: 'sub-m5', identityIds: ['sub-m5'], ev: ev0, now: NOW0 * 1000 });
  const ph5 = (JSON.parse(fs.readFileSync(path.join(dir5, 'sub-m5.json'), 'utf-8')).scopedWeekly || []).find((s) => s.name === 'Model cap');
  ok(gateOf(ph5) && ph5.utilization === 1 && ph5.resetsAt === 1787300000, '⑤ r2: …the lane\'s own stored FUTURE reset outranks the guess', JSON.stringify(ph5));
  const evW7 = parseRateLimitEvent({ type: 'rate_limit_event', rate_limit_info: { status: 'rejected', rateLimitType: 'seven_day_overage_included', unifiedWindows: { seven_day: { utilization: 0.5, resetsAt: 1787328000 } } } });
  const dir6 = fs.mkdtempSync(path.join(os.tmpdir(), 'rlc-ovg6-'));
  fs.writeFileSync(path.join(dir6, 'sub-m6.json'), JSON.stringify({ fetchedAt: 1000 }));
  captureRateLimitEvent({ cacheDir: dir6, key: 'sub-m6', identityIds: ['sub-m6'], ev: evW7, now: NOW0 * 1000 });
  const ph6 = (JSON.parse(fs.readFileSync(path.join(dir6, 'sub-m6.json'), 'utf-8')).scopedWeekly || []).find((s) => s.name === 'Model cap');
  ok(gateOf(ph6) && ph6.utilization === 1 && ph6.resetsAt === 1787328000, '⑤ r2: …and the record\'s own plan weekly reset outranks the guess (every weekly window on an account shares it)', JSON.stringify(ph6));
  {
    const { accountRemaining } = require(REPO + '/src/account-pool-auto.js');
    const { projectCacheForFamily } = require(REPO + '/src/model-family.js');
    const at = (t) => accountRemaining(projectCacheForFamily(c4, 'opus'), t).remaining;
    ok(at(NOW0) === 0 && at(NOW0 + 24 * 3600 + 61) === 47, '⑤ r2: …so every family reads 0 % now and the PLAN week (47 %) a minute after the guessed deadline — the member is not parked for good', JSON.stringify([at(NOW0), at(NOW0 + 24 * 3600 + 61)]));
  }
  for (const d of [dir, dir2, dir3, dir4, dir5, dir6]) fs.rmSync(d, { recursive: true, force: true });
}

// ── ⑥ reading attribution wiring ──
// B-b3cd's rule ("the OTel-observed org must match the link, else re-attribute
// the reading to the observed org") was REFUTED on 2026-09-07: organization.id
// is the identity the CLI cached in its config dir at SPAWN, and the credential
// file IS re-read on a re-point's mtime bump — so the rule filed a hot-switched
// session's readings under the account it STARTED on, permanently. A member
// whose login had been wiped on 09-02 kept "reporting" until 09-07.
// Now: a READING is keyed to the same thing a REJECTION is — the validated
// credential slot, resolved ONCE per turn (readingSlotFor / rejectionSlotFor);
// the observation only corroborates.
{
  const fs2 = await import('node:fs');
  const eng = fs2.readFileSync(new URL('../src/server/usage-pool-engine.js', import.meta.url), 'utf8');
  const engCode = eng.split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');
  ok(!/\borgVerifiedKey\b/.test(engCode), '⑥ REFUTED AND REMOVED: no executable line calls orgVerifiedKey — nothing may key a reading on the observed org (the comments keep the record)');
  // lane-hot-switch (2026-09-30): the org is a machine-wide LABEL (measured) — the
  // corroboration survivor is retired too: no executable engine line asks it
  ok(!/\bcorroborateReading\b|\bobservedMemberFor\b|observedOrgFor\?\.\(/.test(engCode), '⑥ RETIRED: no executable engine line asks the OTel label anything (no corroboration, no veto, no "observed on" line)');
  // 2026-09-08 (inc-mts8a8mr-ulmm): the READING half also hands its own window
  // to the resolver (the lag shadow is strictly additional evidence about which
  // credentials produced it), so the pin allows the extra arguments while still
  // requiring the two resolvers and the same rejected/allowed split.
  ok(verdictOf(/const slot = ev\.status === 'rejected' \? rejectionSlotFor\(session\) : readingSlotFor\(session[^;]*\);/.test(eng)), '⑥ rate_limit_event: rejection AND reading both resolve a credential slot (turn-pinned twins)');
  ok(gateOf(/const target = guardReadingTarget\(key, win, \{ session/.test(eng)) && verdictOf(/if \(!target\) \{[\s\S]{0,1200}?\n\s*return;\n\s*\}/.test(eng))   /* the turn-wall unit's take-back (r8298 (A)) sits first in the branch */, '⑥ …and a READING is checked against the target\'s own established window before it is written (guardReadingTarget — the VALUE half; an archived one feeds only the slot\'s witness ring, then returns)');
  // 2026-09-09 r2: a REJECTION is judged too, by its own rule. It cannot go
  // through `guardReadingTarget` (that one judges by the weekly window a
  // reading carries, and a rejection deliberately hands it no `win` at all) —
  // it goes through `wallRecordTarget`, the same two-witness rule the turn-end
  // aggregate asks, at the same moment the number is written. Round 1 guarded
  // only the aggregate and the incident's foreign window still landed.
  ok(gateOf(/writeKey = wallRecordTarget\(session, key, ev\);/.test(eng)) && gateOf(/if \(!writeKey\) \{/.test(eng))
    && verdictOf(/captureRateLimitEvent\(\{ cacheDir: USAGE_CACHE_DIR, key: writeKey,/.test(eng)),
    '⑥ …and a REJECTION is judged at the SAME write, by the wall rule (it carries no window for guardReadingTarget to read)');
  ok(verdictOf(/const pinKey = slot\.key \|\| readingSlotFor\(session\)\.key \|\| usageCacheKeyFor\(session\)/.test(eng)), '⑥ limit-banner marks land on the slot too (same physics, same resolver)');
  // 2026-09-09 r2: the banner's WRITE may follow a re-file a rejection RECORD
  // of the same turn PROVED (it states no time of its own, so leaving it on the
  // refuted member marks two members for one rejection) — but its SIGNAL keeps
  // the pin's key, because demoteWalledAccount resolves `member` (and the
  // identity group every earlier signal is filtered against) from the LAST
  // signal, and moving it drops the pinned member's own wall from the pass.
  ok(gateOf(/session\._turnWallRefile;\s*\n\s*if \(refile && refile\.from === key && refile\.to\) \{/.test(eng))
    && verdictOf(/noteWallSignal\(session, \{ bucket: hit\.kind[^}]*key: pinKey,/.test(eng)),
    '⑥ …the banner\'s WRITE follows a proven re-file while its SIGNAL keeps the pin (moving the signal drops the pinned member\'s own wall)');
  ok(verdictOf(/function resolveUsageKey\(session\)[\s\S]{0,900}const b = sessionBillingMember\(session, acct\);[\s\S]{0,120}acct = b\.id \|\| acct/.test(eng)), '⑥ VALUES follow the credential slot as well — there is no longer a "reading member" different from the billing member');
  // 2.369.164 (batch 8, B-a5c0) moved the anchor sweep — and with it the
  // same-source rule — out of the engine into usage-estimator's
  // sweepAnchorGroup; the engine now only CALLS it. The invariant is pinned
  // where it lives, and the engine is pinned to hold no inline copy.
  const est = fs2.readFileSync(new URL('../src/usage-estimator.js', import.meta.url), 'utf8');
  ok(verdictOf(/\(prev\.source \|\| 'unknown'\) === \(cache\.source \|\| 'unknown'\)/.test(est)), '⑥ calib pairs are same-source (cross-source offset is attribution, not prediction error — mirrors extractPairs 2.340.0; lives in usage-estimator.sweepAnchorGroup since 2.369.164)');
  ok(!/\(prev\.source \|\| 'unknown'\) === \(g\.cache\.source \|\| 'unknown'\)/.test(engCode) && verdictOf(/sweepAnchorGroup\(/.test(engCode)), '⑥ …and the engine holds no inline copy of the pairing rule — it calls the estimator\'s sweepAnchorGroup (ONE implementation)');
  const sv = fs2.readFileSync(new URL('../server.js', import.meta.url), 'utf8');
  void sv;
  ok(!/^\s*observedOrgFor\(sid\)/m.test(fs2.readFileSync(new URL('../src/server/otel-ingest.js', import.meta.url), 'utf8')), '⑥ the ingest no longer exposes a per-session "observed org" to ask');
  // ⑦ a DELETED account's zombie cache file must not join identity groups —
  // it poisoned org→account resolution (OTel booked live spend to the dead
  // id, atype 'unknown', outside every quota view: the org-29c4 implied-full
  // crash, 2026-08-24). A cache file with no roster record contributes
  // nothing true.
  ok(verdictOf(/if \(accountId && !acctRec\) continue;/.test(eng)), '⑦ unregistered (deleted) account cache files are excluded from identity groups');
}

// ⑧ B-2c9b: the wall machine's ground-truth demotion rides THIS write path
// with source 'wall' (one write discipline — never a twin writer); the
// default label is unchanged for readings.
{
  const dir8 = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-rle8-'));
  const rd = (id) => JSON.parse(fs.readFileSync(path.join(dir8, id + '.json'), 'utf8'));
  fs.writeFileSync(path.join(dir8, 'sub-W.json'), JSON.stringify({ fetchedAt: 1000, source: 'cli-usage', fiveHour: { utilization: 0.2, resetsAt: 2_000_000_000 } }));
  const wall = captureRateLimitEvent({ cacheDir: dir8, key: 'sub-W', identityIds: ['sub-W'], ev: { kind: 'fiveHour', status: 'rejected', utilization: null, resetsAt: null, overage: {} }, now: 5000, source: 'wall' });
  ok(gateOf(wall.ok) && gateOf(wall.dead) && gateOf(wall.wroteReading) && rd('sub-W').source === 'wall' && rd('sub-W').fetchedAt === 5000, "⑧ source:'wall' labels the demotion write (a reading: fetchedAt bumped)");
  ok(rd('sub-W').fiveHour.utilization === 1 && rd('sub-W').fiveHour.resetsAt === 2_000_000_000, '⑧ …no signal reset ⇒ the cached FUTURE reset is kept (the wall machine\'s resetsAt ladder: signal > cached > bounded guess)');
  const rd2 = captureRateLimitEvent({ cacheDir: dir8, key: 'sub-W', identityIds: ['sub-W'], ev: rej, now: 6000 });
  ok(gateOf(rd2.ok) && rd('sub-W').source === 'rate-limit-event', "⑧ the default label stays 'rate-limit-event' for real events");
  ok(verdictOf(/source: 'wall'/.test(fs.readFileSync(new URL('../src/server/usage-pool-engine.js', import.meta.url), 'utf8'))), '⑧ WIRING: the engine\'s demotion passes source wall through captureRateLimitEvent (no second writer)');
  try { fs.rmSync(dir8, { recursive: true, force: true }); } catch { }
}

// ── B-ad05: a partial overage payload keeps the fields it does not restate ──
// `{...stored, ...{status: undefined}}` wiped a 'rejected' to undefined, and a
// record with no status + inUse:false is the shape that reads as usage
// credits ALLOWED — so a disabled org could flip to "allowed" on the next
// event that happened to omit its status.
{
  const dir9 = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-rle9-'));
  const full = parseRateLimitEvent({ type: 'rate_limit_event', rate_limit_info: { status: 'allowed', rateLimitType: 'five_hour', used_percentage: 10, overageStatus: 'rejected', overageDisabledReason: 'org_level_disabled_until', isUsingOverage: false } });
  captureRateLimitEvent({ cacheDir: dir9, key: 'sub-Z', identityIds: ['sub-Z'], ev: full, now: 1000 });
  const partial = parseRateLimitEvent({ type: 'rate_limit_event', rate_limit_info: { status: 'allowed', rateLimitType: 'five_hour', used_percentage: 12, isUsingOverage: false } });
  ok(partial.overage.status === undefined && partial.overage.inUse === false, 'B-ad05 control: the partial event states inUse only');
  captureRateLimitEvent({ cacheDir: dir9, key: 'sub-Z', identityIds: ['sub-Z'], ev: partial, now: 2000 });
  const c9 = JSON.parse(fs.readFileSync(path.join(dir9, 'sub-Z.json'), 'utf8'));
  ok(c9.overage.status === 'rejected' && c9.overage.disabledReason === 'org_level_disabled_until' && c9.overage.inUse === false && c9.overage.asOf === 2000,
    'B-ad05: a partial overage payload keeps the stored status/disabledReason (an absent field is not "allowed") and re-dates the record', JSON.stringify(c9.overage));
  ok(c9.overage.statusAt === 1000, 'r5879 (1): the status keeps ITS OWN time — the event that stated «rejected» (1000), not the later status-less one that re-dated the record (asOf 2000)', JSON.stringify(c9.overage));
  // r6072 M1: «cannot bill» is what the YOUNGEST statement says — a later ALLOWING status with no reason (paid usage switched on, credits
  // bought) clears the stored reason and the stamp, so no reader of the one judgment says «does not bill» on a fact no longer true
  const allow = parseRateLimitEvent({ type: 'rate_limit_event', rate_limit_info: { status: 'allowed', rateLimitType: 'five_hour', used_percentage: 14, overageStatus: 'allowed', isUsingOverage: false } });
  captureRateLimitEvent({ cacheDir: dir9, key: 'sub-Z', identityIds: ['sub-Z'], ev: allow, now: 3000 });
  const c9b = JSON.parse(fs.readFileSync(path.join(dir9, 'sub-Z.json'), 'utf8'));
  const modeB = require(path.join(REPO, 'src/spend-authorizer.js')).overageState(c9b).mode;
  // r6104 (2): THE CLEAR REACHES THE SIBLING RECORDS of the same account (the capture writes one merged record to every sibling)
  { const dS = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-rle-s-'));
    try {
    fs.writeFileSync(path.join(dS, 'sub-S2.json'), JSON.stringify({ fetchedAt: 500, fiveHour: { utilization: 0.1 } }));   // the sibling's own record (a capture never creates one)
    captureRateLimitEvent({ cacheDir: dS, key: 'sub-S', identityIds: ['sub-S', 'sub-S2'], ev: full, now: 1000 });
    captureRateLimitEvent({ cacheDir: dS, key: 'sub-S', identityIds: ['sub-S', 'sub-S2'], ev: allow, now: 3000 });
    const rd = (k) => JSON.parse(fs.readFileSync(path.join(dS, k + '.json'), 'utf8')).overage || {};
    const a = rd('sub-S'), b2 = rd('sub-S2');
    ok(!a.disabledReason && !a.statusAt && !b2.disabledReason && !b2.statusAt && b2.status === 'allowed', 'r6104: the clear of a younger allowing status reaches the SIBLING record of the same account too', JSON.stringify({ a, b2 }));
    } finally { try { fs.rmSync(dS, { recursive: true, force: true }); } catch { } } }
  // r6104 (1): A FIELD THERE BUT EMPTY STATES NOTHING — an empty reason does not stamp, an empty status does not clear (nor overwrite)
  { const dE = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-rle-e-'));
    try {
    captureRateLimitEvent({ cacheDir: dE, key: 'sub-E', identityIds: ['sub-E'], ev: full, now: 1000 });
    const empty = parseRateLimitEvent({ type: 'rate_limit_event', rate_limit_info: { status: 'allowed', rateLimitType: 'five_hour', used_percentage: 12, isUsingOverage: false } });
    captureRateLimitEvent({ cacheDir: dE, key: 'sub-E', identityIds: ['sub-E'], ev: { ...empty, overage: { ...(empty.overage || {}), status: '', disabledReason: '' } }, now: 2000 });
    const e = JSON.parse(fs.readFileSync(path.join(dE, 'sub-E.json'), 'utf8')).overage || {};
    ok(e.status === 'rejected' && e.disabledReason === 'org_level_disabled_until' && e.statusAt === 1000, 'r6104: an EMPTY status and an EMPTY reason state nothing — no clear, no overwrite, no new stamp (the stored «rejected» and its time stand)', JSON.stringify(e));
    } finally { try { fs.rmSync(dE, { recursive: true, force: true }); } catch { } } }
  // r6104 (2): an ALLOWING status stated TOGETHER WITH a reason keeps the reason (the judgment then keeps its read: the status is not the refusing one)
  { const dR = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-rle-r-'));
    try {
    captureRateLimitEvent({ cacheDir: dR, key: 'sub-R', identityIds: ['sub-R'], ev: full, now: 1000 });
    const both = parseRateLimitEvent({ type: 'rate_limit_event', rate_limit_info: { status: 'allowed', rateLimitType: 'five_hour', used_percentage: 12, overageStatus: 'allowed', overageDisabledReason: 'out_of_credits', isUsingOverage: false } });
    captureRateLimitEvent({ cacheDir: dR, key: 'sub-R', identityIds: ['sub-R'], ev: both, now: 2000 });
    const r = JSON.parse(fs.readFileSync(path.join(dR, 'sub-R.json'), 'utf8')).overage || {};
    ok(r.status === 'allowed' && r.disabledReason === 'out_of_credits', 'r6104: an allowing status stated with a reason keeps the reason', JSON.stringify(r));
    } finally { try { fs.rmSync(dR, { recursive: true, force: true }); } catch { } } }
  ok(c9b.overage.status === 'allowed' && !c9b.overage.disabledReason && !c9b.overage.statusAt && modeB === 'allowed', `r6072 M1: a younger ALLOWING status with no reason clears the stored reason and its stamp — the record reads «${modeB}», never «disabled» (the pool's words, the press's, the pin's)`, JSON.stringify(c9b.overage));
  try { fs.rmSync(dir9, { recursive: true, force: true }); } catch { }
}


// ── ⑨ THE INCIDENT (inc-mubu23bd-5vxi, owner 2026-09-21 15:44 PDT: "刚才7d用量红了，刷新之后变成绿的了") ──
//     The owner's own session record, VERBATIM (claude 2.1.274): the representative claim is the
//     seven_day_overage_included bucket at 0.87 (allowed_warning), and `unifiedWindows` states all three
//     windows — five_hour 0.09, seven_day 0.43, seven_day_overage_included 0.87, both weekly windows on one
//     reset. The isolated /usage panel of the same account at that minute read plan 7d 43 %, 5h 6 %, scoped
//     weekly Fable 86 %. 2.361.2 mapped the type to `sevenDay` and ignored unifiedWindows, so the plan 7d
//     cache was written 86 % right after the panel wrote 43 % — the 7d donut flipped red/green between every
//     event and every panel refresh. Identities below are synthetic; the numbers are the record's.
{
  const OWNER_RECORD = { type: 'rate_limit_event', rate_limit_info: { status: 'allowed_warning', resetsAt: 1790535600, rateLimitType: 'seven_day_overage_included', utilization: 0.87, isUsingOverage: false, surpassedThreshold: 0.75, unifiedWindows: { five_hour: { utilization: 0.09, resetsAt: 1790048400 }, seven_day: { utilization: 0.43, resetsAt: 1790535600 }, seven_day_overage_included: { utilization: 0.87, resetsAt: 1790535600 } } }, uuid: 'e2e00000-0000-4000-8000-000000000001', session_id: 'e2e00000-0000-4000-8000-000000000002' };
  const ev = parseRateLimitEvent(OWNER_RECORD);
  ok(ev.kind === 'scoped' && ev.modelCap === true && ev.scopedName === null && Math.abs(ev.utilization - 0.87) < 1e-9 && ev.resetsAt === 1790535600, '⑨ the representative claim is the MODEL-CAP lane (un-named by the type), 0.87, on the weekly reset');
  ok(gateOf(ev.windows) && Math.abs(ev.windows.fiveHour.utilization - 0.09) < 1e-9 && ev.windows.fiveHour.resetsAt === 1790048400 && Math.abs(ev.windows.sevenDay.utilization - 0.43) < 1e-9 && ev.windows.sevenDay.resetsAt === 1790535600 && Math.abs(ev.windows.modelCap.utilization - 0.87) < 1e-9,
    '⑨ …and `unifiedWindows` yields the three windows: 5h 0.09, plan 7d 0.43, model cap 0.87', JSON.stringify(ev.windows));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rlc-owner-'));
  const KEY = 'sub-fixture-max';
  // the account's cache as the incident left it: the plan week holding the BUCKET's number (source
  // rate-limit-event) and the Fable cap right — the production file's shape, numbers verbatim
  fs.writeFileSync(path.join(dir, KEY + '.json'), JSON.stringify({ fiveHour: { utilization: 0.09, resetsAt: 1790048400 }, sevenDay: { utilization: 0.86, resetsAt: 1790535600, status: 'allowed_warning' }, scopedWeekly: [{ name: 'Fable', utilization: 0.87, resetsAt: 1790535600, severity: 'normal' }], fetchedAt: 1790031730410, source: 'rate-limit-event', scopedFetchedAt: 1790030899274, overage: { inUse: false, asOf: 1790031730410, status: 'rejected', disabledReason: 'org_level_disabled' }, overallStatus: 'allowed' }));
  // the account's established window, as its verified panel stamped it (the production sidecar's shape:
  // the panel is MINUTE-precise — 1790535540 — while the API's record says 1790535600; every sidecar on
  // this instance is 60 s off its account's live events, so the fixture pins that delta, not a clean match)
  fs.writeFileSync(path.join(dir, '.window-' + KEY), JSON.stringify({ sevenDay: 1790535540, fiveHour: 1790048340, scoped: { fable: 1790535540 }, at: 1790030899275, source: 'on-demand', verifiedAt: 1790030899275, verifiedBy: 'api-phase' }));
  const r = captureRateLimitEvent({ cacheDir: dir, key: KEY, identityIds: [KEY], ev, now: 1790031750000 });
  const c = JSON.parse(fs.readFileSync(path.join(dir, KEY + '.json'), 'utf-8'));
  ok(gateOf(r.ok) && gateOf(r.wroteReading) && !r.dead && gateOf(r.modelCapLane) && gateOf(r.modelCapLane.named) && r.modelCapLane.limitId === 'model:fable', "⑨ the sidecar's scoped window (fable, same reset) NAMES the lane: model:fable", JSON.stringify(r.modelCapLane));
  ok(verdictOf(/established window/.test(r.modelCapLane.why)), "⑨ r2: …through the production 60 s delta (the sidecar's minute-precise 1790535540 vs the record's 1790535600) — the jitter the ladder relies on is exercised, not assumed", r.modelCapLane.why);
  ok(Math.abs(c.sevenDay.utilization - 0.43) < 1e-9 && c.sevenDay.resetsAt === 1790535600 && c.sevenDay.status === 'allowed', "⑨ plan 7d reads 0.43 — the plan week, from unifiedWindows.seven_day, its status from its own number (not the bucket's warning)", JSON.stringify(c.sevenDay));
  ok(Math.abs(c.fiveHour.utilization - 0.09) < 1e-9 && c.fiveHour.resetsAt === 1790048400, '⑨ 5h reads 0.09 from unifiedWindows.five_hour', JSON.stringify(c.fiveHour));
  const fable = (c.scopedWeekly || []).find((s) => s.name === 'Fable');
  ok(gateOf(fable) && Math.abs(fable.utilization - 0.87) < 1e-9 && fable.status === 'allowed_warning' && fable.resetsAt === 1790535600 && !(c.scopedWeekly || []).some((s) => s.name === 'Model cap'), "⑨ Fable reads 0.87 with the representative's warning — one scoped entry, no placeholder", JSON.stringify(c.scopedWeekly));
  const plan = (c.limits || []).find((l) => l.limitId === 'plan'), fl = (c.limits || []).find((l) => l.limitId === 'model:fable');
  ok(gateOf(plan) && plan.windows.find((w) => w.kind === '7d').usedPct === 43 && plan.windows.find((w) => w.kind === '5h').usedPct === 9 && gateOf(fl) && fl.windows[0].usedPct === 87, '⑨ the typed limits agree: plan 7d 43 / 5h 9, model:fable 87', JSON.stringify((c.limits || []).map((l) => [l.limitId, l.windows.map((w) => [w.kind, w.usedPct])])));
  ok(JSON.stringify(r.lanes) === JSON.stringify(['scoped:fable', 'fiveHour', 'sevenDay']), '⑨ the capture reports every lane it wrote, the representative first', JSON.stringify(r.lanes));
  // r2 (nit): a NON-representative window keeps the stored status when its number did not move
  const evW = parseRateLimitEvent({ ...OWNER_RECORD, rate_limit_info: { ...OWNER_RECORD.rate_limit_info, rateLimitType: 'seven_day', utilization: 0.84, unifiedWindows: { five_hour: { utilization: 0.09, resetsAt: 1790048400 }, seven_day: { utilization: 0.84, resetsAt: 1790535600 }, seven_day_overage_included: { utilization: 0.87, resetsAt: 1790535600 } } } });
  captureRateLimitEvent({ cacheDir: dir, key: KEY, identityIds: [KEY], ev: evW, now: 1790031760000 });
  const ev5r = parseRateLimitEvent({ type: 'rate_limit_event', rate_limit_info: { status: 'allowed', resetsAt: 1790048400, rateLimitType: 'five_hour', unifiedWindows: { five_hour: { utilization: 0.10, resetsAt: 1790048400 }, seven_day: { utilization: 0.84, resetsAt: 1790535600 }, seven_day_overage_included: { utilization: 0.87, resetsAt: 1790535600 } } } });
  captureRateLimitEvent({ cacheDir: dir, key: KEY, identityIds: [KEY], ev: ev5r, now: 1790031770000 });
  const cK = JSON.parse(fs.readFileSync(path.join(dir, KEY + '.json'), 'utf-8'));
  ok(cK.sevenDay.status === 'allowed_warning' && Math.abs(cK.sevenDay.utilization - 0.84) < 1e-9 && (cK.scopedWeekly || []).find((s) => s.name === 'Fable')?.status === 'allowed_warning',
    '⑨ r2: a plan week WARNED at 0.84 by its own representative keeps the warning when a five_hour event restates 0.84 (a sibling window withdraws nothing; the Fable warning likewise)', JSON.stringify({ s: cK.sevenDay, sc: cK.scopedWeekly }));
  const ev5m = parseRateLimitEvent({ type: 'rate_limit_event', rate_limit_info: { status: 'allowed', resetsAt: 1790048400, rateLimitType: 'five_hour', unifiedWindows: { five_hour: { utilization: 0.11, resetsAt: 1790048400 }, seven_day: { utilization: 0.20, resetsAt: 1790535600 }, seven_day_overage_included: { utilization: 0.87, resetsAt: 1790535600 } } } });
  captureRateLimitEvent({ cacheDir: dir, key: KEY, identityIds: [KEY], ev: ev5m, now: 1790031780000 });
  const cM = JSON.parse(fs.readFileSync(path.join(dir, KEY + '.json'), 'utf-8'));
  ok(cM.sevenDay.status === 'allowed' && Math.abs(cM.sevenDay.utilization - 0.20) < 1e-9, '⑨ r2: …and when the number MOVES the status is what the new number implies', JSON.stringify(cM.sevenDay));
  // CONTROL: the same record on an account whose sidecar and cache name NO cap ⇒ the placeholder, never the plan
  const dirP = fs.mkdtempSync(path.join(os.tmpdir(), 'rlc-owner-ph-'));
  fs.writeFileSync(path.join(dirP, 'sub-fresh.json'), JSON.stringify({ fetchedAt: 1000, sevenDay: { utilization: 0.1, resetsAt: 1790535600 } }));
  const rP = captureRateLimitEvent({ cacheDir: dirP, key: 'sub-fresh', identityIds: ['sub-fresh'], ev: parseRateLimitEvent(OWNER_RECORD), now: 2000 });
  const cP = JSON.parse(fs.readFileSync(path.join(dirP, 'sub-fresh.json'), 'utf-8'));
  ok(gateOf(rP.modelCapLane) && !rP.modelCapLane.named && Math.abs(cP.sevenDay.utilization - 0.43) < 1e-9 && (cP.scopedWeekly || []).find((s) => s.name === 'Model cap')?.utilization === 0.87 && verdictOf((cP.limits || []).some((l) => l.limitId === 'model:cap')),
    '⑨ CONTROL: with nothing naming the cap, the bucket is the PLACEHOLDER (model:cap) and the plan week still reads 0.43', JSON.stringify({ lane: rP.modelCapLane, sevenDay: cP.sevenDay, scoped: cP.scopedWeekly }));
  // …and the placeholder FOLDS into the named cap the moment a panel names it with the same reset
  const usageWrite = require(REPO + '/src/usage-cache-write.js');
  const { familyOfScopedBucket } = require(REPO + '/src/model-family.js');
  usageWrite.writeCacheObject({ cacheDir: dirP, key: 'sub-fresh', obj: { fetchedAt: 3000, source: 'on-demand', fiveHour: { utilization: 0.1 }, sevenDay: { utilization: 0.43, resetsAt: 1790535600 }, scopedWeekly: [{ name: 'Fable', utilization: 0.86, resetsAt: 1790535600 }] }, measuredAt: 3000, source: 'on-demand', familyOf: familyOfScopedBucket, backend: 'claude' });
  const cF = JSON.parse(fs.readFileSync(path.join(dirP, 'sub-fresh.json'), 'utf-8'));
  ok(!(cF.limits || []).some((l) => l.limitId === 'model:cap') && (cF.limits || []).find((l) => l.limitId === 'model:fable')?.windows[0].usedPct === 86 && (cF.scopedWeekly || []).length === 1 && cF.scopedWeekly[0].name === 'Fable',
    '⑨ …a later panel naming Fable on the same reset FOLDS the placeholder into it (the newer measurement wins; one entry — never dropped, never the plan)', JSON.stringify({ limits: (cF.limits || []).map((l) => l.limitId), scoped: cF.scopedWeekly }));
  // CONTROL: a seven_day_opus record with unifiedWindows — the named model lane, plus the plan windows, no duplicate
  const evOpus = parseRateLimitEvent({ type: 'rate_limit_event', rate_limit_info: { status: 'allowed_warning', resetsAt: 1790535600, rateLimitType: 'seven_day_opus', utilization: 0.91, unifiedWindows: { five_hour: { utilization: 0.2, resetsAt: 1790048400 }, seven_day: { utilization: 0.5, resetsAt: 1790535600 }, seven_day_opus: { utilization: 0.91, resetsAt: 1790535600 } } } });
  ok(evOpus.kind === 'scoped' && evOpus.scopedName === 'opus' && !evOpus.modelCap && gateOf(evOpus.windows.scoped.opus) && Math.abs(evOpus.windows.scoped.opus.utilization - 0.91) < 1e-9, '⑨ CONTROL: seven_day_<model> still names its model; its window rides `windows.scoped`');
  const dirO = fs.mkdtempSync(path.join(os.tmpdir(), 'rlc-owner-opus-'));
  const rO = captureRateLimitEvent({ cacheDir: dirO, key: 'sub-o', identityIds: ['sub-o'], ev: evOpus, now: 5000 });
  const cO = JSON.parse(fs.readFileSync(path.join(dirO, 'sub-o.json'), 'utf-8'));
  ok(JSON.stringify(rO.lanes) === JSON.stringify(['scoped:opus', 'fiveHour', 'sevenDay']) && Math.abs(cO.sevenDay.utilization - 0.5) < 1e-9 && (cO.scopedWeekly || []).length === 1 && Math.abs(cO.scopedWeekly[0].utilization - 0.91) < 1e-9 && cO.scopedWeekly[0].status === 'allowed_warning',
    '⑨ CONTROL: …written as opus + 5h + plan 7d, the warning on opus only, no second opus entry', JSON.stringify({ lanes: rO.lanes, scoped: cO.scopedWeekly, sevenDay: cO.sevenDay }));
  // CONTROL: the measured five_hour shape — no top-level utilization, the windows carry the numbers
  const ev5 = parseRateLimitEvent({ type: 'rate_limit_event', rate_limit_info: { status: 'allowed', resetsAt: 1789653600, rateLimitType: 'five_hour', overageStatus: 'rejected', overageDisabledReason: 'org_level_disabled', isUsingOverage: false, unifiedWindows: { five_hour: { utilization: 0.74, resetsAt: 1789653600 }, seven_day: { utilization: 0.11, resetsAt: 1790240400 }, seven_day_overage_included: { utilization: 0.22, resetsAt: 1790240400 } } } });
  ok(ev5.kind === 'fiveHour' && Math.abs(ev5.utilization - 0.74) < 1e-9, "⑨ CONTROL: a five_hour record with no top-level utilization takes its own window's 0.74 (measured shape)");
  const dir5 = fs.mkdtempSync(path.join(os.tmpdir(), 'rlc-owner-5h-'));
  fs.writeFileSync(path.join(dir5, '.window-sub-5'), JSON.stringify({ sevenDay: 1790240400, scoped: { fable: 1790240400 }, source: 'on-demand', verifiedBy: 'api-phase' }));
  const r5 = captureRateLimitEvent({ cacheDir: dir5, key: 'sub-5', identityIds: ['sub-5'], ev: ev5, now: 6000 });
  const c5 = JSON.parse(fs.readFileSync(path.join(dir5, 'sub-5.json'), 'utf-8'));
  ok(JSON.stringify(r5.lanes) === JSON.stringify(['fiveHour', 'sevenDay', 'scoped:fable']) && Math.abs(c5.sevenDay.utilization - 0.11) < 1e-9 && (c5.scopedWeekly || []).find((s) => s.name === 'Fable')?.utilization === 0.22 && c5.overage.disabledReason === 'org_level_disabled',
    '⑨ CONTROL: …every window lands on its own lane (5h 0.74, plan 0.11, Fable 0.22 via the sidecar) and the overage state rides along', JSON.stringify({ lanes: r5.lanes, c5: { f: c5.fiveHour, s: c5.sevenDay, sc: c5.scopedWeekly } }));
  // CONTROL: a seven_day record whose account has NO bucket (two windows only) — nothing scoped is invented
  const ev7 = parseRateLimitEvent({ type: 'rate_limit_event', rate_limit_info: { status: 'allowed_warning', resetsAt: 1789318800, rateLimitType: 'seven_day', utilization: 0.84, isUsingOverage: false, surpassedThreshold: 0.75, unifiedWindows: { five_hour: { utilization: 0.1, resetsAt: 1789291800 }, seven_day: { utilization: 0.84, resetsAt: 1789318800 } } } });
  ok(ev7.kind === 'sevenDay' && ev7.windows.modelCap === null && JSON.stringify(lanesOf(ev7).map((l) => l.kind)) === JSON.stringify(['sevenDay', 'fiveHour']), '⑨ CONTROL: an account without the bucket states two windows and gets two lanes — no model cap is invented', JSON.stringify(lanesOf(ev7)));
  ok(JSON.stringify(lanesSnapshot(parseRateLimitEvent(OWNER_RECORD), { named: true })) === JSON.stringify({ fiveHour: { utilization: 0.09, resetsAt: 1790048400 }, sevenDay: { utilization: 0.43, resetsAt: 1790535600 } }) && lanesSnapshot(parseRateLimitEvent(OWNER_RECORD)).scopedWeekly[0].name === 'Model cap',
    '⑨ the snapshot for the window guard leaves the UN-NAMED cap out (`named:true`); the auto-resume snapshot keeps it under the placeholder name');
  for (const d of [dir, dirP, dirO, dir5]) fs.rmSync(d, { recursive: true, force: true });
}

// ── ⑨b THE STREAM-WRITTEN CAP IS AN ANCHOR THE ESTIMATOR CAN LEARN FROM (r2) ──
//     Every anchor/overlay site takes the file-level `scopedFetchedAt` as a scoped bucket's `asOf`, and
//     the stream never bumped it — so three stream-written Fable anchors shared the last panel's stamp
//     and usage-estimator discarded every pair as "the same reading" while the overlay fed the pool.
{
  const { UsageAnchors } = require(REPO + '/src/usage-anchors.js');
  const est = require(REPO + '/src/usage-estimator.js');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rlc-anchor-'));
  const KEY = 'sub-anc';
  const T0 = 1790031750000, MIN = 60000, PANEL = T0 - 3600000;
  fs.writeFileSync(path.join(dir, KEY + '.json'), JSON.stringify({ fetchedAt: PANEL, source: 'on-demand', fiveHour: { utilization: 0.09, resetsAt: 1790048400 }, sevenDay: { utilization: 0.43, resetsAt: 1790535600 }, scopedWeekly: [{ name: 'Fable', utilization: 0.80, resetsAt: 1790535600 }], scopedFetchedAt: PANEL }));
  fs.writeFileSync(path.join(dir, '.window-' + KEY), JSON.stringify({ sevenDay: 1790535540, scoped: { fable: 1790535540 }, verifiedBy: 'api-phase' }));
  const anchors = new UsageAnchors({ dataDir: path.join(dir, 'data') });
  const evAt = (u) => parseRateLimitEvent({ type: 'rate_limit_event', rate_limit_info: { status: 'allowed_warning', resetsAt: 1790535600, rateLimitType: 'seven_day_overage_included', utilization: u, unifiedWindows: { five_hour: { utilization: 0.09, resetsAt: 1790048400 }, seven_day: { utilization: 0.43, resetsAt: 1790535600 }, seven_day_overage_included: { utilization: u, resetsAt: 1790535600 } } } });
  const AT = [T0, T0 + 10 * MIN, T0 + 20 * MIN];
  const stamps = [];
  [0.84, 0.86, 0.88].forEach((u, i) => {
    captureRateLimitEvent({ cacheDir: dir, key: KEY, identityIds: [KEY], ev: evAt(u), now: AT[i] });
    const c = JSON.parse(fs.readFileSync(path.join(dir, KEY + '.json'), 'utf-8'));
    stamps.push({ scopedFetchedAt: c.scopedFetchedAt, asOf: (c.scopedWeekly || []).find((s) => s.name === 'Fable')?.asOf });
    anchors.maybeRecord({ identityKey: 'acct:' + KEY, accountId: KEY, cache: c, costSince: i ? { total: 8, byFamily: { fable: 8, opus: 0, sonnet: 0, other: 0 }, requests: 1 } : null });
  });
  ok(verdictOf(stamps.every((s, i) => s.scopedFetchedAt === AT[i] && s.asOf === AT[i])), "⑨b every stream write stamps the file-level scopedFetchedAt with the READING's clock (the panel's own rule), equal to the entry's asOf", JSON.stringify(stamps));
  const lines = fs.readFileSync(landedFile(path.join(dir, 'data', 'usage-anchors', 'anchors-acct_' + KEY + '.ndjson')), 'utf-8').trim().split('\n').map((l) => JSON.parse(l));
  ok(lines.length === 3 && verdictOf(lines.every((l, i) => (l.buckets.scopedWeekly || []).find((s) => s.name === 'Fable')?.asOf === AT[i])), '⑨b …so three anchors carry three DIFFERENT scoped asOf stamps', JSON.stringify(lines.map((l) => l.buckets.scopedWeekly)));
  const pairs = est.extractPairs(lines);
  ok(gateOf(Array.isArray(pairs['scoped:fable'])) && pairs['scoped:fable'].length === 2 && verdictOf(pairs['scoped:fable'].every((p) => Math.abs(p.du - 0.02) < 1e-9 && p.cost === 8)), '⑨b …and the estimator forms TWO scoped:fable pairs (Δu 0.02 over $8 each) — a stream-written cap movement IS rate information', JSON.stringify(pairs));
  const stale = lines.map((l) => ({ ...l, buckets: { ...l.buckets, scopedWeekly: l.buckets.scopedWeekly.map((s) => ({ ...s, asOf: PANEL })) } }));
  ok(!est.extractPairs(stale)['scoped:fable'] && est.extractPairs(stale).sevenDay?.length === 2, '⑨b CONTROL: the same anchors sharing ONE scoped asOf (the pre-r2 shape) form no scoped pair while the plan pairs still form — the guard the fix had to feed correctly');
  fs.rmSync(dir, { recursive: true, force: true });
}

// ── ⑩ THE CENSUS: every site in the tree that spells the type — a second mapping cannot drift ──
{
  const { execFileSync } = await import('node:child_process');
  // THE SCOPE IS A SOURCE LISTING, NOT A WORKTREE WALK (the quota-model census's
  // rule): tracked + untracked-but-not-ignored, so a brand-new module is visible
  // to its own census while the gitignored agentd BUNDLE (a build product that
  // carries the parse's own line) is not a second mapping.
  const ls = (args) => execFileSync('git', ['-C', REPO, 'ls-files', '-z', ...args], { encoding: 'buffer', maxBuffer: 64 * 1024 * 1024 }).toString('utf8').split('\0').filter(Boolean);
  const scope = [...new Set([...ls([]), ...ls(['--others', '--exclude-standard'])])].filter((f) => (/^src\//.test(f) || /^data\/bin\//.test(f) || f === 'server.js') && !/^scripts\/test-/.test(f));
  ok(gateOf(scope.includes('src/rate-limit-capture.js')) && gateOf(scope.includes('data/bin/vibespace-usage')) && scope.length > 50, `⑩ the census scope is a source listing and non-vacuous (${scope.length} files)`);
  const files = scope.filter((f) => { try { return fs.readFileSync(path.join(REPO, f), 'utf8').includes('seven_day_overage_included'); } catch { return false; } }).sort();
  const ALLOW = {
    'src/rate-limit-capture.js': 'THE parse — the only executable type-to-lane mapping',
    'src/record-shape.js': 'the declared schema (enum + the unifiedWindows nested shape)',
    'src/server/usage-pool-engine.js': 'the essay that says why it is NOT deferred (no executable mapping)',
    'src/auto-resume-signal.js': 'a comment naming the codex twin',
    'src/quota-model.js': 'the naming ladder\x27s essay (comment only — the PURE rule takes a reset and a map, never the type)',
  };
  ok(files.length > 0 && verdictOf(files.every((f) => ALLOW[f])), `⑩ every file that spells seven_day_overage_included is allowlisted with a reason: ${files.join(', ')}`, files.filter((f) => !ALLOW[f]).join(', '));
  const dead = Object.keys(ALLOW).filter((f) => !files.includes(f));
  ok(!dead.length, `⑩ no DEAD allowlist entry (dead: ${JSON.stringify(dead)})`);
  ok(!fs.readFileSync(path.join(REPO, 'src/weekly-lanes-unfold.js'), 'utf8').includes('seven_day_overage_included') && !fs.readFileSync(path.join(REPO, 'src/server/migrations.js'), 'utf8').includes('seven_day_overage_included'),
    '⑩ the repair migration and its registry note describe the type without spelling it (the parse stays the ONE spelling)');
  const exec = (f) => fs.readFileSync(path.join(REPO, f), 'utf8').split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).filter((l) => l.includes('seven_day_overage_included'));
  ok(exec('src/server/usage-pool-engine.js').length === 0 && exec('src/auto-resume-signal.js').length === 0 && exec('src/quota-model.js').length === 0, "⑩ …and outside the parse and the schema no EXECUTABLE line compares against the type (the engine's deferral set no longer names it)", JSON.stringify(exec('src/server/usage-pool-engine.js')));
  const cap = exec('src/rate-limit-capture.js');
  ok(cap.length === 1 && verdictOf(/MODEL_CAP_TYPE = 'seven_day_overage_included'/.test(cap[0])), '⑩ …the parse spells it ONCE, as MODEL_CAP_TYPE (the window key reuses it)', JSON.stringify(cap));
  const tool = fs.readFileSync(path.join(REPO, 'data/bin/vibespace-usage'), 'utf8');
  ok(!tool.includes('seven_day_overage_included') && verdictOf(/rl\.model_scoped/.test(tool)), '⑩ the statusline twin never sees the type (2.1.274 ships the bucket NAMED, as rate_limits.model_scoped[]) and reads that list instead');
}

// ── B-6a92 (主开发 r5302, a must): A ROW's IDENTITY IS NEVER COPIED FROM A SIBLING THAT IS NOT ITS OWN ACCOUNT — at a rebuild from such a
// sibling's base (outside `ownIds`, the engine's rowOwnAccountIds) the row's own identity fields stay as they are, present or absent; a
// sibling of its own account, a row with no file yet and a caller with no `ownIds` inherit as today ──
{
  const idWorld = (capMod) => {
    const d2 = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-rle-id-'));
    const rd = (id) => { try { return JSON.parse(fs.readFileSync(path.join(d2, id + '.json'), 'utf8')); } catch { return null; } };
    const put = (id, o) => fs.writeFileSync(path.join(d2, id + '.json'), JSON.stringify(o));
    const ev7 = parseRateLimitEvent({ type: 'rate_limit_event', rate_limit_info: { status: 'allowed', rateLimitType: 'seven_day', utilization: 0.5, resetsAt: 1786999999 } });
    const cap = (key, identityIds, ownIds, now) => capMod.captureRateLimitEvent({ cacheDir: d2, key, identityIds, ...(ownIds ? { ownIds } : {}), ev: ev7, now });
    put('row-A', { fetchedAt: 100, source: 'cli-usage', sevenDay: { utilization: 0.2, resetsAt: 1786999999 }, orgUuid: 'org-a-0001' });   // its own account on file (invented)
    put('row-B', { fetchedAt: 900, source: 'cli-usage', sevenDay: { utilization: 0.8, resetsAt: 1786999999 }, orgUuid: 'org-b-0001', email: 'mail-b-0001' });   // the FRESHER sibling, another account
    cap('row-A', ['row-A', 'row-B'], ['row-A'], 2000);
    put('row-C', { fetchedAt: 100, source: 'cli-usage', sevenDay: { utilization: 0.1, resetsAt: 1786999999 } });   // no identity of its own on its file
    put('row-D', { fetchedAt: 900, source: 'cli-usage', sevenDay: { utilization: 0.7, resetsAt: 1786999999 }, orgUuid: 'org-d-0001' });
    cap('row-C', ['row-C', 'row-D'], ['row-C'], 3000);
    cap('row-E', ['row-E', 'row-D'], ['row-E'], 4000);   // a row with NO file yet
    put('row-F', { fetchedAt: 100, source: 'cli-usage', sevenDay: { utilization: 0.1, resetsAt: 1786999999 } });   // a twin of ITS OWN account (one notion)
    put('row-G', { fetchedAt: 900, source: 'cli-usage', sevenDay: { utilization: 0.6, resetsAt: 1786999999 }, orgUuid: 'org-g-0001' });
    cap('row-F', ['row-F', 'row-G'], ['row-F', 'row-G'], 5000);
    put('row-H', { fetchedAt: 100, source: 'cli-usage', sevenDay: { utilization: 0.1, resetsAt: 1786999999 }, orgUuid: 'org-h-0001' });
    put('row-I', { fetchedAt: 900, source: 'cli-usage', sevenDay: { utilization: 0.6, resetsAt: 1786999999 }, orgUuid: 'org-i-0001' });
    cap('row-H', ['row-H', 'row-I'], null, 6000);   // a caller that hands no ownIds
    // r5326's should: a SPLIT group whose freshest file names NO organisation, inside the row's own set (a machine login: an org-less
    // member counts inside every row's own set) — the row's own organisation stays; the same base in a group that is NOT split inherits
    put('row-J', { fetchedAt: 100, source: 'cli-usage', sevenDay: { utilization: 0.1, resetsAt: 1786999999 }, orgUuid: 'org-j-0001' });
    put('row-K', { fetchedAt: 900, source: 'cli-usage', sevenDay: { utilization: 0.6, resetsAt: 1786999999 }, email: 'mail-k-0001', orgEmail: 'mail-k-0001' });   // the org-less machine login
    put('row-L', { fetchedAt: 500, source: 'cli-usage', sevenDay: { utilization: 0.6, resetsAt: 1786999999 } });   // the row the split keeps apart
    cap('row-J', ['row-J', 'row-K', 'row-L'], ['row-J', 'row-K'], 7000);
    put('row-M', { fetchedAt: 100, source: 'cli-usage', sevenDay: { utilization: 0.1, resetsAt: 1786999999 }, orgUuid: 'org-m-0001' });
    put('row-N', { fetchedAt: 900, source: 'cli-usage', sevenDay: { utilization: 0.6, resetsAt: 1786999999 }, email: 'mail-n-0001' });
    cap('row-M', ['row-M', 'row-N'], ['row-M', 'row-N'], 8000);   // not split: the release's rebuild
    const out = { a: rd('row-A'), b: rd('row-B'), c: rd('row-C'), e: rd('row-E'), f: rd('row-F'), h: rd('row-H'), j: rd('row-J'), m: rd('row-M') };
    fs.rmSync(d2, { recursive: true, force: true });
    return out;
  };
  const w = idWorld({ captureRateLimitEvent });
  ok(!!w.a && w.a.orgUuid === 'org-a-0001' && !('email' in w.a) && !!w.a.sevenDay && w.a.sevenDay.utilization === 0.5, 'B-6a92 (r5302): a row rebuilt from the FRESHER base of a sibling that is NOT its own account keeps its OWN identity (its organisation present, the address it never had absent) and takes the reading', JSON.stringify(w.a));
  ok(!!w.c && !('orgUuid' in w.c), 'B-6a92 (r5302): …a file with no identity of its own GAINS none from such a sibling (absent stays absent)', JSON.stringify(w.c));
  ok(!!w.e && w.e.orgUuid === 'org-d-0001', 'B-6a92 (r5302): …a row with NO file yet inherits its sibling\'s identity as today (BOUND 1\'s world)', JSON.stringify(w.e));
  ok(!!w.f && w.f.orgUuid === 'org-g-0001', 'B-6a92 (r5302): …a twin of its OWN account inherits as today (the machine login\'s join, OTel\'s org→account and the machine-login link read it: nothing moves for a pool that is not the r6 shape)', JSON.stringify(w.f));
  ok(!!w.h && w.h.orgUuid === 'org-i-0001', 'B-6a92 (r5302): …a caller that hands no ownIds rebuilds as today', JSON.stringify(w.h));
  ok(!!w.b && w.b.orgUuid === 'org-b-0001' && w.b.email === 'mail-b-0001', 'B-6a92 (r5302): …and the sibling\'s own identity stands', JSON.stringify(w.b));
  ok(!!w.j && w.j.orgUuid === 'org-j-0001' && !('email' in w.j) && !('orgEmail' in w.j) && !!w.j.sevenDay && w.j.sevenDay.utilization === 0.5, 'B-6a92 (r5326 should): in a SPLIT group the row whose organisation is known keeps it when the freshest base names none (an org-less machine login inside its own set) — and takes the reading', JSON.stringify(w.j));
  ok(!!w.m && !('orgUuid' in w.m) && w.m.email === 'mail-n-0001', 'B-6a92 (r5326 should): …the same base in a group that is NOT split rebuilds as the release did (a twin of its own account)', JSON.stringify(w.m));
  // THE ONE RULE, pure (r5326: one helper for both rebuild sites — this capture and the engine's limit banner)
  {
    const K = (cache, o) => { const c = { ...cache }; const r = keepOwnIdentity(c, o); return { r, c }; };
    const own = { orgUuid: 'org-x-0001', email: 'mail-x-0001' }, sib = { orgUuid: 'org-y-0001', orgName: 'y' }, bare = { email: 'mail-z-0001' };
    const k1 = K(sib, { ownFile: own, ownHad: true, base: sib, baseId: 'y', ownIds: ['x'], ids: ['x', 'y'] });
    const k2 = K(bare, { ownFile: own, ownHad: true, base: bare, baseId: 'z', ownIds: ['x', 'z'], ids: ['x', 'y', 'z'] });
    const k3 = K(bare, { ownFile: own, ownHad: true, base: bare, baseId: 'z', ownIds: ['x', 'z'], ids: ['x', 'z'] });
    const k4 = K(sib, { ownFile: own, ownHad: false, base: sib, baseId: 'y', ownIds: ['x'], ids: ['x', 'y'] });
    const k5 = K(sib, { ownFile: own, ownHad: true, base: sib, baseId: 'y', ownIds: null, ids: ['x', 'y'] });
    ok(gateOf(k1.r) && k1.c.orgUuid === 'org-x-0001' && k1.c.email === 'mail-x-0001' && !('orgName' in k1.c)
      && gateOf(k2.r) && k2.c.orgUuid === 'org-x-0001' && k2.c.email === 'mail-x-0001'
      && !k3.r && !('orgUuid' in k3.c) && !k4.r && k4.c.orgUuid === 'org-y-0001' && !k5.r && k5.c.orgUuid === 'org-y-0001',
      'B-6a92 (r5326) keepOwnIdentity, the ONE rule: kept for a base outside the own account and for an org-less base in a split group; as today when not split, with no file of its own, or with no ownIds', JSON.stringify({ k1, k2, k3, k4, k5 }));
  }
  // RED CONTROL: the capture as it was (the copy without the line): another account's identity lands on the row's file, a file with none gains one
  const M = mutantCopies('rate-limit-capture-identity', REPO);
  const SRC = fs.readFileSync(path.join(REPO, 'src/rate-limit-capture.js'), 'utf8');
  const CALL = '    keepOwnIdentity(cache, { ownFile, ownHad, base, baseId, ownIds, ids });\n';
  const Mx = require(M.write('src/rate-limit-capture.js', anchored(SRC, CALL, '', 'the identity copied from another account\'s sibling'), 'identity-copied'));
  const wr = idWorld(Mx);
  ok(!!wr.a && wr.a.orgUuid === 'org-b-0001' && wr.a.email === 'mail-b-0001' && !!wr.c && wr.c.orgUuid === 'org-d-0001', 'B-6a92 (r5302) RED CONTROL (the capture as it was at a2921f055: no rule): the row\'s file takes another account\'s organisation and address, and a file with none gains one — the legs above can fail', JSON.stringify({ a: wr.a, c: wr.c }));
  // RED CONTROL (r5326's should): the rule as it was at af6c47b07 — only a base outside the own account — the org-less machine login's
  // base takes the row's organisation off in a split group
  const BCL = '  if (!outside && !(split && !!ownFile.orgUuid && !base.orgUuid)) return false;';
  const My = require(M.write('src/rate-limit-capture.js', anchored(SRC, BCL, '  if (!outside) return false;', 'the org-less base in a split group'), 'identity-orgless-base'));
  const wy = idWorld(My);
  ok(!!wy.j && !('orgUuid' in wy.j) && wy.j.email === 'mail-k-0001' && !!wy.a && wy.a.orgUuid === 'org-a-0001', 'B-6a92 (r5326) RED CONTROL (the rule as it was at af6c47b07): the org-less base takes the row\'s organisation off in a split group (a base outside the own account still kept) — the should\'s leg can fail', JSON.stringify({ j: wy.j, a: wy.a }));
}

// ── r12999 (主开发 r12994 / r12999): THE WRITER's RETURNED WORDS NEVER REACH A JOURNAL LINE RAW ──
// refusalWords (src/usage-cache-write.js) words a refusal for a journal: the account by its code word, the refusal by its KIND and
// its code — never the returned why (record 4083 keeps the malformed refusal's why holding the raw key, and a key may hold an
// address). A key that holds one — and its file spelling, the at sign made «_» — is in none of its sentences; the capture's error,
// which the engine's lane and demotion lines (3722 / 4451) and the unfold's report print, is those words.
{
  const UW = require(REPO + '/src/usage-cache-write.js');
  const ADDR = 'someone@example.test', SEEN = /example\.test|someone[@_]/;
  // the writer's own malformed answer (usage-cache-write.js `refusing(key)`): its why holds the RAW key
  const malformed = (k) => ({ ok: false, why: `refusing to write ${k}: the producer's limit set is malformed`, errors: ['limits[0].window.kind must be a known kind'] });
  const kinds = [
    ['no answer', null, /^an account: not written \(no answer\)$/],
    ['written', { ok: true }, /^an account: written$/],
    ['write failed', { ok: false, why: `write failed: EACCES: permission denied, open '<the cache folder>/someone_example.test.json'`, code: 'EACCES', writeFailed: true }, /^an account: not written — the write failed \(EACCES\)$/],
    ['waits behind', { ok: false, why: `${ADDR}: 2 earlier reading(s) of it are not written yet`, unread: true, behind: 2 }, /^an account: not written yet — 2 earlier reading\(s\) of it wait, this one behind them$/],
    ['unread', { ok: false, why: `refusing to write ${ADDR}: its reading file could not be read (EISDIR)`, unread: true, code: 'EISDIR' }, /^an account: not written — its reading file could not be read \(EISDIR\)$/],
    ['malformed', malformed(ADDR), /^an account: not written — the producer's limit set is malformed \(limits\[0\]\.window\.kind must be a known kind\)$/],
    ['no folder', { ok: false, why: `no cacheDir/key for ${ADDR}`, noTarget: true }, /^an account: not written — no cache folder or key$/],
    // 主开发 r13216 (1): a kind the helper does not know is said as one — never named as another, never by its why
    ['a kind not known', { ok: false, why: `a refusal of a new kind for ${ADDR}`, newKind: true }, /^an account: not written — a refused kind not known here$/],
    // …and the real writer's own answer with no folder or key carries its kind by name
    ['no folder (the writer)', UW.writeCacheObject({ key: ADDR, obj: {} }), /^an account: not written — no cache folder or key$/],
  ];
  const said = kinds.map(([k, r, want]) => ({ k, words: UW.refusalWords(r, ADDR), want }));
  ok(said.every((s) => s.want.test(s.words) && !SEEN.test(s.words)), 'r12999 refusalWords: every refusal kind of the writer, its key holding an address and its why holding it too, is said by its KIND and code with the account as «an account» — the address (or its file spelling) in none',
    JSON.stringify(said.filter((s) => !s.want.test(s.words) || SEEN.test(s.words)).map((s) => [s.k, s.words])));
  ok(UW.refusalWords(malformed('sub-abcd1234'), 'sub-abcd1234').startsWith('account sub-abcd1234: not written') && UW.refusalWords({ ok: false, unread: true, code: 'EIO' }, '__global__').startsWith("the hub's own login: not written"),
    'r12999 refusalWords: an opaque row id is said as itself and the hub\'s own login by its word (accountWord, the writer\'s own)');
  // THE FILE-NAME WORD (fileKeyWordOf, beside cacheFileName): a key a migration reads from a reading file's NAME holds an address's at
  // sign as «_» — a dotted (or at-signed) key by its kind; a row id, a pool id and the hub's logins as themselves (journalWordOf's way)
  const stem = UW.cacheFileName(ADDR).slice(0, -'.json'.length), plain = ['sub-0123456789ab', '__global__', '__global_codex__', 'pool-0123456789ab'];
  ok(UW.fileKeyWordOf(stem) === 'email:…' && UW.fileKeyWordOf(ADDR) === 'email:…' && plain.every((v) => UW.fileKeyWordOf(v) === v) && UW.fileKeyWordOf('') === '?',
    'r12999 fileKeyWordOf: the file spelling of a key holding an address (and the address itself) said by its kind; a row id, a pool id and the hub\'s logins as themselves', JSON.stringify([UW.fileKeyWordOf(stem), ...plain.map(UW.fileKeyWordOf)]));
  // THE CAPTURE's ERROR: the writer refuses a key holding an address with its own malformed answer (why = the raw key) — the error is
  // the helper's words; a capture that hands the why back (the red below) carries the address into every journal line that prints it
  const capErr = (mod) => {
    const real = UW.writeCacheObject, d = fs.mkdtempSync(path.join(os.tmpdir(), 'rlc-words-'));
    UW.writeCacheObject = (a) => (a && a.key === ADDR ? malformed(a.key) : real(a));
    try {
      const ev = mod.parseRateLimitEvent({ type: 'rate_limit_event', rate_limit_info: { status: 'rejected', rateLimitType: 'five_hour', resetsAt: 1786900000 } });
      return mod.captureRateLimitEvent({ cacheDir: d, key: ADDR, identityIds: [ADDR], ev, now: 9000 });
    } finally { UW.writeCacheObject = real; fs.rmSync(d, { recursive: true, force: true }); }
  };
  const ce = capErr({ parseRateLimitEvent, captureRateLimitEvent });
  ok(!!ce && ce.ok === false && /^an account: not written — the producer's limit set is malformed/.test(String(ce.error)) && !SEEN.test(String(ce.error)),
    'r12999 the capture refused for a key holding an address: its error (engine 3722 / 4451 and the unfold print it) is the helper\'s words — the address in none', JSON.stringify(ce));
  // 主开发 r13008 (2): THE CAPTURE's CATCH — a storage error inside its try quotes the reading file's path (the key's file spelling):
  // its error is the code, else the error's name, never its message
  const capThrow = (err) => {
    const real = UW.writeCacheObject, d = fs.mkdtempSync(path.join(os.tmpdir(), 'rlc-throw-'));
    UW.writeCacheObject = (a) => { if (a && a.key === ADDR) throw err; return real(a); };
    try {
      const ev = parseRateLimitEvent({ type: 'rate_limit_event', rate_limit_info: { status: 'rejected', rateLimitType: 'five_hour', resetsAt: 1786900000 } });
      return captureRateLimitEvent({ cacheDir: d, key: ADDR, identityIds: [ADDR], ev, now: 9000 });
    } finally { UW.writeCacheObject = real; fs.rmSync(d, { recursive: true, force: true }); }
  };
  const quoted = `<the cache folder>/${UW.cacheFileName(ADDR)}`;
  const t1 = capThrow(Object.assign(new Error(`EIO: i/o error, open '${quoted}'`), { code: 'EIO' })), t2 = capThrow(new TypeError(`cannot read ${quoted}`));
  ok(!!t1 && t1.ok === false && t1.error === 'EIO' && !!t2 && t2.ok === false && t2.error === 'TypeError' && !SEEN.test(String(t1.error) + String(t2.error)),
    'r13008 (2) the capture\'s catch: a storage error quoting the reading file\'s path is its code, an error with no code its name — the file spelling in neither', JSON.stringify({ t1: t1 && t1.error, t2: t2 && t2.error }));
  const MW = mutantCopies('rate-limit-capture-words', REPO);
  const SRCW = fs.readFileSync(path.join(REPO, 'src/rate-limit-capture.js'), 'utf8');
  const Mw = require(MW.write('src/rate-limit-capture.js', anchored(SRCW, 'error: usageWrite.refusalWords(w, key) };', 'error: w.why };   /* RED r12999: the returned why */', 'the capture hands the why back'), 'words-why'));
  const cw = capErr(Mw);
  ok(!!cw && cw.ok === false && SEEN.test(String(cw.error)), 'r12999 RED CONTROL (the capture as it was at 3138bb9be: error = the returned why): the address reaches the error every journal line above prints — the leg above can fail', JSON.stringify(cw && cw.error));
  // 主开发 r13216 (2): THE CENSUS — NO JOURNAL LINE PRINTS THIS WRITER's RETURNED WHY. Every product file is read (a fixed-string read):
  // each name an answer of writeCacheObject( / writeReading( is bound to (`const|let X = … writeCacheObject(`), then each journal call of
  // that file (console.log/warn/error/info, log, say, once, warn) — a line holding «X.why» is red, by file and line. A person's own page
  // (the door's answer) and the probe log (usage-routes logProbe) are no journal call: they stay as they are (r13216, named apart)
  const DIR_W = path.join(REPO, 'src'), JOURNAL_W = /\b(?:console\.(?:log|warn|error|info)|log|say|once|warn)\s*\(/;
  const relsW = [...fs.readdirSync(DIR_W, { recursive: true }).filter((f) => /\.js$/.test(f)).map((f) => path.join('src', f)), 'server.js'];
  const textsW = relsW.map((rel) => { try { return [rel, fs.readFileSync(path.join(REPO, rel), 'utf8')]; } catch { return [rel, '']; } });
  // 主开发 r13716: A LINE MAY BIND THE SAME NAME AGAIN AS AN ARROW's OWN PARAMETER («r.waits.map((w) => w.why)», the pool's
  // removed-member journal line): inside that arrow the name is ANOTHER VALUE — the restart's own wait words, not the writer's
  // answer. The arrow (its head and its body, to the end of its argument) is taken out of the line before the line is judged;
  // what the line prints beside it is judged as before.
  const outsideArrowsOf = (line, nm) => {
    const head = new RegExp(`(?:\\(([^()]*)\\)|\\b(${nm}))\\s*=>`, 'g'), inList = new RegExp(`(?:^|[\\s,{])${nm}(?=$|[\\s,}=])`);
    let s = line;
    for (let guard = 0; guard < 20; guard++) {
      const m = [...s.matchAll(head)].find((x) => x[2] === nm || (x[1] !== undefined && inList.test(x[1])));
      if (!m) break;
      let k = m.index + m[0].length, d = 0;
      for (; k < s.length; k++) { const c = s[k]; if (c === '(' || c === '[' || c === '{') d++; else if (c === ')' || c === ']' || c === '}') { if (d === 0) break; d--; } else if (c === ',' && d === 0) break; }
      s = s.slice(0, m.index) + s.slice(k);
    }
    return s;
  };
  const whyLines = (texts) => {
    const out = []; let bound = 0;
    for (const [rel, t] of texts) {
      const names = [...new Set([...t.matchAll(/(?:const|let)\s+(\w+)\s*=\s*(?:await\s+)?[\w.()]*?\b(?:writeCacheObject|writeReading)\(/g)].map((m) => m[1]))];
      if (!names.length) continue;
      bound += names.length;
      const res = names.map((nm) => [nm, new RegExp(`\\b${nm}\\.why\\b`)]);
      t.split('\n').forEach((line, i) => { if (JOURNAL_W.test(line) && res.some(([nm, re]) => re.test(outsideArrowsOf(line, nm)))) out.push(`${rel}:${i + 1}`); });
    }
    return { out, bound };
  };
  const cen = whyLines(textsW);
  const planted = whyLines(textsW.map(([rel, t]) => [rel, rel === path.join('src', 'server', 'stream-wall.js') ? anchored(t, '`[stream-wall] the wall was not written — ${refusalWords(w, key)}`', '`[stream-wall] the wall was not written — ${w.why}`', 'r13216 (2) the wall line prints the why again') : t]));
  ok(cen.out.length === 0 && cen.bound >= 8 && planted.out.length === 1 && /^src\/server\/stream-wall\.js:\d+$/.test(planted.out[0]),
    `r13216 (2) THE CENSUS: no journal line in the files that write prints the writer's returned why (${cen.bound} answers bound, ${cen.out.length} lines) — RED (stream-wall's wall line printing the why again): ${JSON.stringify(planted.out)}`, JSON.stringify(cen.out));
  // r13716's arrow rule, kept exercised after the pool line's own rename (主开发 r13745: its arrow binds «wait» now): a copy whose
  // removed-member arrow binds «w» again («(w) => w.why», the line as pick 6 held it) reads clean; the same copy printing the
  // bound answer's why beside that arrow is red by that line
  const POOL_W = path.join('src', 'server', 'usage-pool-engine.js');
  const sameName = (t) => anchored(t, 'r.waits.map((wait) => wait.why)', 'r.waits.map((w) => w.why)', 'r13716 the arrow binding the bound name again');
  const again = whyLines(textsW.map(([rel, t]) => [rel, rel === POOL_W ? sameName(t) : t]));
  const beside = whyLines(textsW.map(([rel, t]) => [rel, rel === POOL_W ? anchored(sameName(t), '`[pool] removed-member evict ${poolId}: a person\'s edit — ', '`[pool] removed-member evict ${poolId} (${w.why}): a person\'s edit — ', 'r13716 the bound why printed beside the arrow') : t]));
  ok(again.out.length === 0 && beside.out.length === 1 && beside.out[0].startsWith(POOL_W + ':') && cen.out.every((x) => !x.startsWith(POOL_W + ':')),
    `r13716 THE ARROW's OWN NAME: the pool's removed-member line whose arrow binds «w» again (the restart's wait words) reads clean (${again.out.length} lines); RED (the same line printing the bound answer's why beside the arrow): ${JSON.stringify(beside.out)}`, JSON.stringify(again.out));
}

console.log(fail ? `FAIL (${fail})` : `ALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
