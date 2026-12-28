#!/usr/bin/env node
// test-look-reads — THE MEASURED CENSUS OF THE HUB'S LOOP, ② THE LOOKS (B-54e3, lane hub-loop-stalls, 主开发 r15970 (2) (3), r15972 (6)):
// what each look before a turn nobody typed, a conversation's start, the gates before a continue and the pools' own rounds ask of a disk ON
// THE LOOP, measured on the hub's real chain and written down (scripts/lib/record-reads-table.json «looks»). THE TABLE IS THE RUN, BOTH WAYS.
// It answers one question too: are a pool link, a usage reading and a sign-in file ALL a look asks? What is none of the three is printed.
//   ① every row · ② RED CONTROLS: a read behind a beat that stands, a read of one who listens · ③ what the looks stand on, by its kind.
// A LOOK IS COUNTED FROM ITS ASKER'S FIRST LINE where the asker names the payer itself (an owed wake, a restart, a reset credit), and what
// reads BY A TIMER or BY A LISTENER has rows of its own: the timers are those that stand in a hub with a conversation whose continue is armed,
// each by itself. That every place that asks the spend guard, every listener and every beat of the hub has its row or its reason is
// test-reads-askers (quick). The records' half and the other red controls of the judge and the watch: test-record-reads.
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { REPO, makeHub, converse, settle, quiet, quietly, measure, endHub, unseen, aPage, grow, unkept, beside, standing, comes, later as goesOn } from './lib/record-reads-world.mjs';
import { runRows, against, differs, rowOf, pictureOf, tableOf, hearAll } from './lib/record-reads-rows.mjs';
const require = createRequire(import.meta.url);

let pass = 0, fail = 0;
const ok = (c, m, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean`); if (c) { pass++; console.log('  ✓ ' + m); } else { fail++; console.error('  ✗ ' + m + (extra !== undefined && extra !== null ? ' — ' + (typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 1500) : '')); } };
const HARNESSES = require(path.join(REPO, 'src/harnesses/index.js'));
const { SPEND_REASONS, isPictureWhy } = require(path.join(REPO, 'src/spend-authorizer.js')), { capsOf } = require(path.join(REPO, 'src/backend-caps.js'));
const UW = require(path.join(REPO, 'src/usage-cache-write.js')), SG = require(path.join(REPO, 'src/server/spend-guard.js')), RL = require(path.join(REPO, 'src/resume-line.js'));
hearAll(ok);

// ── THE LOOKS ──
const HOUR = 36e5;
const none = () => [];
const asks = (c) => ({ session: c.s, sessionId: c.sid, sessionName: c.s.name });
const items = (c) => [{ id: c.sid, session: c.s }];
/** a conversation a limit stopped, its continue armed — by the one cause its harness goes on for where it names one (Antigravity: its pool moved it). A row whose
 *  continue is not armed would count a step that never happens: thrown */
const causeOf = (backend) => { const only = (HARNESSES.get(backend).resume || {}).only; return only ? { cause: { kind: only } } : {}; };
const waits = (c) => [() => { const ar = c.w.E.autoResume; ar.armIfEnabled(c.sid, c.s, Date.now() + HOUR, 'a made-up limit', causeOf(c.w.backend)); if (!ar.armedIds().includes(c.sid)) throw new Error('its continue is not armed: this row has nothing to measure'); }];
/** a start as the hub's create asks it (src/ws-create.js): the store resolves the pool, the engine's chooser places it */
const start = (c, o = {}) => { const { am, eng, backend } = c.w; return am.resolveForSpawn(c.w.P || c.s._accountId, backend, { ...(capsOf(backend).planC ? { sessionKey: 'a-new-one-' + c.sid } : {}), chooseMember: (poolId, how = {}) => eng.poolChooserForModel(poolId, { model: c.s._spawnModel, hinted: false, forDefault: !!how.forDefault, ...(how.fallbackOnly ? { fallbackOnly: true } : {}), ...o }) }); };
const guard = (reason) => ({ name: `the spend guard: ${reason}`, before: none, step: (c) => c.w.eng.spendGuard.authorize({ reason, ...asks(c), hold: false }) });
/** a wake owed to a conversation that ended, judged by the hub's own gate (src/server/delivery-wake.js) from its first line to the claim, where
 *  nothing waits any more; the rest of the hub behind it is a door */
const wake = (c) => {
  const { eng, am, backend } = c.w, W = require(path.join(REPO, 'src/server/delivery-wake.js'));
  const dw = W.create({
    resumeLine: { submit: (e) => ({ ok: true, result: e.payload.run() }) }, getStashHandover: () => ({ heldWhyOfWake: () => null, claimForWake: () => ({ ok: false, code: 'nothing_waiting' }), releaseWake() { } }),
    spendGuard: eng.spendGuard, identityOf: eng.fireIdentityFor, noMemberOf: eng.noMemberOf, payerUnknownOf: eng.payerUnknownOf, quotaVerdictFor: eng.quotaVerdictFor, quotaVerdictAhead: eng.quotaVerdictAhead, usageCacheKeyFor: eng.usageCacheKeyFor, isPoolScope: (id) => { const a = am.get(id); return !!(a && a.type === 'pooled'); },
    seams: { keyOf: () => ({ sessionKey: `${backend}:${c.cid}` }), isArchived: () => false, rowOf: (b) => RL.harnessRowOf(capsOf(b)), configAccountOf: () => null, heldAccountOf: () => null,
      factsOf: async () => ({ kept: true, stopReason: 'dead-socket-at-boot', stoppedAt: Date.now() - 6e4, accountId: c.s._accountId, hostId: null, mode: 'chat', goal: 'none', queue: 0, cwd: c.s.cwd }) },
  });
  return dw.onEndedWake(c.cid, { id: 'w-made-up', spendReason: 'peer-message', producers: ['groups'], fromName: 'a peer', metas: [] });
};
/** …and the conversation started again on another member, by the page that has it open */
const opened = (c) => [() => { c.s.clients.set(aPage(), {}); }];
const restart = (c) => c.w.eng.sendColdRestart(c.w.P, [{ serverId: c.sid, backend: c.w.backend, backendSessionId: c.cid, cwd: c.s.cwd, name: c.s.name, host: null, to: c.w.members[1] }]);
const GATES = [
  { name: 'who a turn would bill', before: none, step: (c) => c.w.eng.fireIdentityFor(c.s) },
  { name: 'a continue is armed', before: none, step: (c) => c.w.E.autoResume.armIfEnabled(c.sid, c.s, Date.now() + HOUR, 'a made-up limit') },
  { name: 'the gate before a continue', before: waits, step: (c) => c.w.eng.beforeAutoResumeFire(c.sid, c.s) },
  { name: 'the gate before a continue on a claimed reset', before: waits, step: (c) => c.w.eng.beforeClaimFire(c.sid, c.s) },
  // its own beat of 30 seconds, with one whose time has come: the road a timed continue takes in life
  { name: 'the automatic continue\'s beat, one due', before: (c) => [...waits(c), () => goesOn(HOUR + 10 * 6e4)], step: () => comes('a beat of 30 s, start [auto-resume]') },
  { name: 'the continue is sent', before: waits, step: (c) => c.w.E.autoResume.fireNow(c.sid, 'the census') },
  { name: 'the stopped ones are planned', before: waits, step: (c) => c.w.E.autoResume.stoppedPlan() },
  { name: 'the stopped ones are continued together', before: waits, step: (c) => c.w.E.autoResume.resumeBatch({ ids: [c.sid] }) },
  { name: 'an owed wake is judged', before: none, step: wake, tell: true },
  // …and the guard's own write of its record, by the store writer's thread
  { name: 'a turn is counted, its record written', before: (c) => [() => { c.look = c.w.eng.spendGuard.authorize({ reason: 'auto-resume', ...asks(c) }); c.w.eng.spendGuard.flush(); }], step: (c) => c.w.eng.spendGuard.note({ reason: 'auto-resume', session: c.s, identity: c.look.identity, hold: c.look.hold }) },
  { name: 'the spend guard: a batch looked at', before: none, step: (c) => c.w.eng.spendGuard.previewBatch({ reason: 'bulk-resume', items: items(c) }) },
  { name: 'the spend guard: a batch', before: none, step: (c) => c.w.eng.spendGuard.authorizeBatch({ reason: 'bulk-resume', items: items(c) }) },
];
const STARTS = [
  { name: 'a conversation starts', before: none, step: (c) => start(c) },
  { name: 'a conversation is resumed', before: none, step: (c) => start(c, { resumeOf: c.cid }) },
];
/** the hub's own walk over the transcripts has been where this conversation's is: the pass's own walk finds what is new since */
const walked = (c) => [() => { c.w.E.usageHistory.scan(true); }];
const ROUNDS = [
  { name: 'the pools\' pass of every 30 seconds', before: walked, step: (c) => c.w.eng._poolPass() },
  { name: 'a kick that owes its decision', before: none, step: (c) => c.w.eng.kickPoolEval({ kick: false }) },
  { name: 'the pool decided in place, nothing to move', before: none, step: (c) => c.w.eng.maybePoolAutoSwitchForPool(c.w.P, { force: true }) },
];
/** …and the one of them, once an hour, that asks for each transcript with a cursor whether it is still there */
const THE_HOUR = { ...ROUNDS[0], name: `${ROUNDS[0].name}, the one of an hour that asks for each transcript counted`, before: (c) => [...walked(c), () => goesOn(HOUR)] };
const RESTART = { name: 'a conversation is started again on another member', before: opened, step: restart, tell: true };
const PINS = [{ name: 'what a pin of every conversation would cost', before: none, step: (c) => c.w.eng.pinAllPlan(c.w.P, c.w.members[1]), tell: true }];
const FULL = { used: [1, 0.1, 0.2] }, ALL = { used: [1, 1, 1] };   // the member it stands on has no room; none has
const NEVER = { billed: 'never' };   // …and a pool that may not go on billed: the guard asks whether the member it stands on would bill
const PAYS = { overage: { status: 'allowed', inUse: false } };   // its account goes on past its limit, and pays
const file0 = (c) => path.join(c.w.dataDir, 'usage-cache', c.w.members[0] + '.json');
/** the first member's reading cannot be read for a moment, and a newer one was refused for it: it waits to be written; then the file reads again */
const waiting = (c, meanwhile = () => { }) => [() => {
  const f = file0(c), t = fs.readFileSync(f, 'utf8'); fs.rmSync(f); fs.mkdirSync(f);
  try { UW.writeCacheObject({ cacheDir: path.dirname(f), key: c.w.members[0], obj: { ...JSON.parse(t), fetchedAt: Date.now() }, backend: c.w.backend }); meanwhile(); } finally { fs.rmdirSync(f); fs.writeFileSync(f, t); }
}];
/** …its file went bad after the folder's last reply, by a hand that is not the hub's */
const bad = (step) => (c) => { unseen(() => fs.writeFileSync(file0(c), '{"fetchedAt": 1')); return step(c); };
const own = (rows, hub, why) => rows.map((r) => ({ ...r, hub, name: `${r.name} — ${why}` }));
const pick = (rows, ...names) => rows.filter((r) => names.includes(r.name));
/** the same look where the usage ledger's newest month and each member's kept readings are longer than the hub last saw them */
const grown = (rows) => rows.map((r) => ({ ...r, name: `${r.name} — the ledger and the kept readings have grown`, before: (c) => [...r.before(c), () => grow(c.w)] }));
/** …and where the hub's own sweep has just kept each member's newest reading and its line is on the disk (the writer's thread; the sweep has a row of its
 *  own): what was learned of it is learned anew from a file one line longer */
const kept = (rows) => rows.map((r) => ({ ...r, name: `${r.name} — each member's newest reading was just kept`, before: (c) => [...r.before(c), () => c.w.eng.sweepUsageAnchors()] }));

const GROUPS = [
  { name: 'claude, a pool of three', hub: { backend: 'claude' }, rows: [
    ...Object.keys(SPEND_REASONS).map(guard), ...GATES, ...STARTS, ...ROUNDS, THE_HOUR,
    ...own([guard('auto-resume'), ...pick(GATES, 'the gate before a continue', 'the continue is sent'), STARTS[0], ...pick(ROUNDS, 'the pool decided in place, nothing to move').map((r) => ({ ...r, name: 'the pool decided in place' }))], FULL, 'its member has no room'),
    ...own([guard('auto-resume'), ...pick(GATES, 'the gate before a continue', 'the continue is sent'), STARTS[0]], ALL, 'no member has room'),
    ...own([guard('auto-resume'), ...pick(GATES, 'the spend guard: a batch', 'the gate before a continue')], NEVER, 'a pool that never goes on billed'),
    ...own([guard('auto-resume'), ...pick(GATES, 'the gate before a continue')], { ...ALL, ...NEVER }, 'no member has room, and never on billed'),
    ...own([guard('auto-resume')], { ...FULL, ...NEVER, ...PAYS }, 'its member pays past its limit, and never on billed'),
    ...own([guard('auto-resume')].map((r) => ({ ...r, before: (c) => waiting(c) })), {}, 'a reading of its member waits to be written'),
    ...own([guard('auto-resume')].map((r) => ({ ...r, step: bad(r.step) })), {}, 'its member\'s reading went bad since the last reply'),
    ...grown([STARTS[0], ...pick(GATES, 'the gate before a continue'), ROUNDS[0]]), ...kept([STARTS[0], ...pick(GATES, 'the gate before a continue'), ROUNDS[0]]),
    RESTART, ...PINS,
  ] },
  { name: 'claude, one account', hub: { backend: 'claude', pooled: false }, rows: [guard('auto-resume'), ...GATES, STARTS[0]] },
  { name: 'codex, a pool of three', hub: { backend: 'codex' }, rows: [guard('auto-resume'), guard('codex-reset-credit'), ...GATES, ...STARTS, ...ROUNDS, ...own([STARTS[0]], FULL, 'its member has no room'), ...grown([STARTS[0], ...pick(GATES, 'the gate before a continue')]), ...kept([STARTS[0]]), RESTART,
    ...own([guard('auto-resume'), ...pick(GATES, 'who a turn would bill')].map((r) => ({ ...r, before: (c) => [() => { c.w.eng.slotTransitions._cache = null; }] })), {}, 'the slot record not in memory'),
    ...own([guard('auto-resume')].map((r) => ({ ...r, before: (c) => [() => { c.s._heldPoolMember = null; c.w.am._unplace(c.w.am.get(c.w.P), c.sid, c.w.members[0], null); }] })), {}, 'its conversation has no member'),
  ] },
  { name: 'codex, one account with a reset credit', hub: { backend: 'codex', pooled: false, used: [1], credits: 2, settings: { 'codex.limitResetCredit': 'auto' } }, rows: [
    { name: 'the automatic rung at a limit', before: none, step: (c) => c.w.eng.resetCreditRung(c.s, { resetsAtSec: c.w.eng.shownUsageCache(c.w.members[0]).fiveHour.resetsAt, lane: 'plan:5h', key: c.w.members[0], snap: c.w.eng.shownUsageCache(c.w.members[0]) }), tell: true },
    { name: 'what a credit would do is asked', before: none, step: (c) => c.w.eng.resetCreditPreview(c.w.members[0], { preferSessionId: c.sid }), tell: true },
    { name: 'a person uses it', before: none, step: (c) => c.w.eng.consumeResetCreditFor(c.w.members[0], { preferSessionId: c.sid }), tell: true },
  ] },
  // …which the hub never continues: it goes on after its pool's move alone (its harness's `resume.only`), so no row here arms one
  { name: 'antigravity, one account', hub: { backend: 'antigravity', pooled: false }, rows: [guard('auto-resume'), ...GATES.filter((r) => r.before !== waits && !/continue/.test(r.name)), STARTS[0]] },
  { name: 'antigravity, a pool of three', hub: { backend: 'antigravity' }, rows: [guard('auto-resume'), ...pick(GATES, 'who a turn would bill', 'the gate before a continue', 'the continue is sent', 'an owed wake is judged'), STARTS[0]] },
];

// ── BY A TIMER, BY A LISTENER ──
{
  // the second hub of the process answers for every later one: what a module arms once a process stands in its first hub alone, and is a line of ONCE with why
  const ONCE = { 'a timer of 60 s, watchTaken [store-writer]': 'the store writer is one for the whole process, and has one such look out at a time: it is armed by the first write of the first hub' }, seen = new Set();
  for (const [name, hub] of [['by a timer, claude, a pool of three', { backend: 'claude' }], ['by a timer, codex, a pool of three', { backend: 'codex' }]]) {
    const lists = [];
    for (let i = 0; i < 2; i++) { const w = await makeHub(hub), c = await converse(w); quietly(() => c.attach()); await settle(w); for (const b of waits(c)) { await quiet(async () => b()); await settle(w); } lists.push(standing()); endHub(w); }
    for (const n of lists[0]) if (!lists[1].includes(n)) seen.add(n);
    ok(lists[1].length > 0, `${name}: ${lists[1].length} timers stand`, lists[0]);
    GROUPS.push({ name, hub, rows: lists[1].map((n) => ({ name: n, before: waits, step: () => comes(n) })) });
  }
  const o = against(seen, ONCE);
  ok(!o.unlisted.length && !o.stale.length, `a timer that is armed once a process, and so has no row, is a line of ONCE with why (${seen.size} of them)`, o);
}
/** the first member's next reading, and its write by the hub */
const later = (c, o = {}) => { const v = JSON.parse(fs.readFileSync(file0(c), 'utf8')); for (const [k, x] of Object.entries(o)) v[k] = { ...v[k], ...x }; return { ...v, fetchedAt: Date.now() }; };
const write = (c) => c.w.eng.writeUsageCacheForKey(c.w.members[0], c.next);
GROUPS.push({ name: 'by a listener, claude, a pool of three', hub: { backend: 'claude' }, rows: [
  { name: 'the readings\' folder has replied', before: none, step: (c) => c.w.eng.usageFolder.refresh() },
  { name: 'a reading is written, less used than before', before: (c) => [() => { c.next = later(c, { fiveHour: { utilization: 0.1, usedPercent: 10 } }); }], step: write },
  { name: 'a reading is written, of a new window', before: (c) => [() => { c.next = later(c, { fiveHour: { utilization: 0.01, usedPercent: 1, resetsAt: Math.floor(Date.now() / 1000) + 5 * 3600 } }); }], step: write },
  { name: 'a reading is written over damaged bytes', before: (c) => [() => { c.next = later(c); fs.writeFileSync(file0(c), '{"fetchedAt": 1'); }], step: write },
  // …both asked for a press (a proposal's words: `owed: 'press'`, and `byHand`: a person pressed), of the files themselves: what nobody pressed for stands on what the hub knows, and files and ends no notice in its own look (B-54e3 c3a)
  { name: 'an account reads again, a notice of it standing', before: (c) => waiting(c, () => c.w.eng.spendGuard.authorize({ reason: 'auto-resume', owed: 'press', byHand: true, ...asks(c) })), step: (c) => c.w.eng.spendGuard.authorize({ reason: 'auto-resume', owed: 'press', byHand: true, ...asks(c), hold: false }) },
  { name: 'the spending limits are changed', before: none, step: () => SG.noteLimitsWritten({ perIdentityHour: 30 }, { perIdentityHour: 20 }) },
  { name: 'the spend guard may judge again, and nobody waits', before: none, step: () => SG.noteGateFree(['ledger-held-elsewhere']) },
  { name: 'a conversation\'s link is moved', before: none, step: (c) => c.w.am.ensureSessionPoolLink(c.w.P, c.sid, c.w.members[1], { why: 'a made-up move' }) },
  { name: 'the sign-ins are read again', before: none, step: (c) => c.w.am.signinFactsNow(c.w.members) },
] });

console.log('① WHAT EACH LOOK ASKS OF A DISK ON THE LOOP');
const { got } = await runRows({ part: 'looks', groups: GROUPS, check: ok });
{ const sent = [...got].filter(([k]) => / · the continue is sent$/.test(k)); ok(sent.length > 3 && sent.every(([, m]) => !!m && m.doors.includes('written to the program\'s input')), `a row that says a continue is sent has written one, of every harness that has one (${sent.length})`, sent.filter(([, m]) => !m || !m.doors.includes('written to the program\'s input')).map(([k, m]) => [k, m && m.doors])); }
// B-54e3 c3a: a hub whose keepers read knows who pays and what that account has left: a row whose answer is «not known recently enough» has measured a wait, not a look
const WAITS = { 'codex, a pool of three · the spend guard: auto-resume — the slot record not in memory: picture-old': 'the rows of that record are a picture like the others: let go of just now, they are read again off the loop, and the turn is asked again then' };
{ const o = against(new Set([...got].filter(([, m]) => m && m.answer && isPictureWhy(m.answer.why)).map(([k, m]) => `${k}: ${m.answer.why}`)), WAITS); ok(!o.unlisted.length && !o.stale.length, 'no look waits for what the hub does not know, but those of WAITS with why', o); }

console.log('\n② RED CONTROLS: A BEAT, A LISTENER, A BRIDGE THAT NEVER SPOKE');
{
  const step = async (f, before = () => { }) => { const w = await makeHub({ backend: 'claude' }), c = await converse(w), F = path.join(w.dataDir, 'planted.json'); fs.writeFileSync(F, '{}'); quietly(() => c.attach()); await settle(w); const off = await before(c, F); await settle(w); const m = await measure(w, c.s, () => f(c, F)); if (typeof off === 'function') off(); endHub(w); return m; };
  const beat = 'a beat of 30 s, start [auto-resume]', plain = rowOf(await step(() => comes(beat)));
  const planted = differs(await step(() => comes('a beat of 45 s, (the world)'), (c, F) => { setInterval(() => fs.readFileSync(F), 45000); }), plain).join(' · ');
  ok(/reads data\/planted\.json ×1 in its run/.test(planted), 'RED: a read behind a beat that stands is counted when the beat comes', planted);
  const reads = (c) => { c.next = later(c); }, wrote = rowOf(await step(write, reads)), heard = differs(await step(write, (c, F) => { reads(c); return UW.onWritten(() => { fs.readFileSync(F); }); }), wrote).join(' · ');
  ok(/reads data\/planted\.json ×1/.test(heard), 'RED: a read of one who listens to a written reading is counted at the write', heard);
  // where a member's readings would be read again, one line longer, if the hub did not keep them (B-f8f8: what is kept taken away): a read put beside the opening of that file
  const plainLook = kept([STARTS[0]])[0], look = { ...plainLook, before: (c) => [() => unkept(c.w), ...plainLook.before(c)] }, relearnt = async (on, of = look) => { let F0 = null, times = 0; const m = await step(of.step, async (c, F) => { F0 = F; for (const b of of.before(c)) { await quiet(async () => b()); await settle(c.w); } if (!on) return null; const r = beside(on, () => fs.readFileSync(F0)); return () => { times = r.times; beside(null); }; }); return { m, times }; };
  const learnt = await relearnt(null), put = await relearnt((name, place) => /^(?:open|read)Sync$/.test(name) && /^data\/usage-anchors\/anchors-/.test(place)), more = differs(put.m, rowOf(learnt.m)).join(' · ');
  ok(put.times > 0 && /reads data\/planted\.json ×[1-9]/.test(more), 'RED: what the hub keeps of a member\'s past readings taken away, their file is opened again after it wrote one more, and a read put beside that is counted', { times: put.times, more });
  { const none = await relearnt((name, place) => /^data\/usage-anchors\/anchors-/.test(place), plainLook); ok(none.times === 0, 'no look asks a file of past readings on the loop after the hub wrote one more: it keeps the line it queued', none.times); }
  // where the pass asks, once an hour, for each transcript the ledger has a cursor of: a read put beside it, once a transcript
  const plainHour = await relearnt(null, THE_HOUR), eachTalk = await relearnt((name, place) => name === 'statSync' && /^~\/\.(?:claude\/projects|codex\/sessions)\/.+\.jsonl$/.test(place), THE_HOUR), hour = differs(eachTalk.m, rowOf(plainHour.m)).join(' · ');
  ok(eachTalk.times > 5 && new RegExp(`reads data/planted\\.json ×${eachTalk.times} `).test(hour), `RED: a read put where the pass asks for each transcript counted (${eachTalk.times} here) is counted as often`, { times: eachTalk.times, hour });
  // a bridge that never spoke is opened anew in the continue's place: a terminal, which this world says it has not
  const sends = async (speaks) => { const w = await makeHub({ backend: 'claude' }), c = await converse(w); quietly(() => c.attach({ speaks })); await settle(w); for (const b of waits(c)) { await quiet(async () => b()); await settle(w); } await measure(w, c.s, () => w.E.autoResume.fireNow(c.sid, 'the census')); endHub(w); return { sent: c.wrote.length, lacks: [...w.missing] }; };
  const spoke = await sends(true), never = await sends(false);
  ok(spoke.sent > 0 && !spoke.lacks.length && never.sent === 0 && never.lacks.join() === 'a terminal the hub starts: dtach', 'RED: into a bridge that never spoke no continue is written, and the terminal the hub starts for it is a name the world has not', { spoke, never });
}

console.log('\n③ WHAT THE LOOKS STAND ON');
{
  const by = new Map(), other = new Map(), late = new Map();
  for (const [key, m] of got) if (m) for (const ph of ['run', 'after', 'later']) for (const [p, x] of Object.entries(m[ph].reads)) {
    const kind = pictureOf(p); const to = kind ? by : other, k = kind || p; to.set(k, (to.get(k) || 0) + x);
    if (!kind) { const r = late.get(p) || new Set(); r.add(key); late.set(p, r); }
  }
  for (const [k, x] of [...by].sort((a, b) => b[1] - a[1])) console.log(`    ${k}: ×${x}`);
  for (const [k, x] of [...other].sort((a, b) => b[1] - a[1])) console.log(`    OTHER ${k}: ×${x} in ${late.get(k).size} rows, the first «${[...late.get(k)][0]}»`);
  const writes = new Map(); for (const m of got.values()) if (m) for (const ph of ['run', 'after', 'later']) for (const [p, x] of Object.entries(m[ph].writes)) writes.set(p, (writes.get(p) || 0) + x);
  console.log(`    written on the loop: ${[...writes].map(([p, x]) => `${p} ×${x}`).join(' · ') || 'nothing'}`);
  ok(by.size === 3, 'the three pictures are each asked by a look (a link, a reading, a sign-in file)', [...by.keys()]);
  const t = tableOf('looks'); console.log(`\n    the table: ${Object.keys(t).length} looks, ${Object.values(t).filter((r) => !(r.run || {}).calls && !(r.after || {}).calls && !(r.later || {}).calls).length} of them ask no disk on the loop`);
}
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
