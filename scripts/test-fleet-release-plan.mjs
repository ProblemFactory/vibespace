#!/usr/bin/env node
// test-fleet-release-plan — row B-079b, unit K4 (主开发 r6839 / r6845): THE PLAN of the fleet's release service,
// src/fleet-release-plan.js (PURE; requires only the wire). FAST, in-process, an injected clock; every key made at run time.
// §1 THE RECORD: one good record, frozen; every refusal by its name (r6845 (a): empty, no namespace … release NOTHING).
// §2 THE DECISION in the memo's order (e)–(i): the time and «newer than the last», the id, paused and the end date («closed»,
//    r6845 (b)), released again, the ceiling over successful acts; a new target id empties the memory. Reds by mutant.
// §3 THE ANSWER: 200, no answer / 5xx («sent, unknown» → its resend's 422 is «maybe», never «failed»), 422, 404, 403, 401,
//    429, any other — each a closed reply the pod's own parser reads. Red by mutant.
// §4 THE ACT: from the record and its row ONLY; the three operations' exact bytes; the built-for name escaped as a JSON Pointer
//    (r6845 (e): proven with a name that has a slash).
// §5 THE RENDERER: the Role's ONE rule from ONE list, never zero names (red by mutant); the binding's subject; egressOf, both forms.
// §6 PURE: no require but the wire, no process, clock, timer or socket in the module's code.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);

let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof n !== 'string') throw new TypeError(`ok(cond, name): the name is a ${typeof n} — the arguments are swapped`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e !== undefined ? ' — ' + JSON.stringify(e).slice(0, 400) : '')); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const REL = 'src/fleet-release-plan.js';
const SRC = fs.readFileSync(path.join(REPO, REL), 'utf8');
const P = require(path.join(REPO, REL));
const W = require(path.join(REPO, 'src/pod-release-wire.js'));
const M = mutantCopies('frp', REPO);
const mutant = (from, to, tag) => M.load(REL, anchored(SRC, from, to, tag), tag);

// made-up names; the public keys made at run time
const pubOfNew = () => W.publicOfSeed(crypto.randomBytes(32).toString('base64'), crypto);
const ROWS = [{ who: 'ada', deployment: 'vibespace-ada', pub: pubOfNew() }, { who: 'bob', deployment: 'vibespace-bob', pub: pubOfNew() }];
const REC = (over = {}) => JSON.stringify({ v: 1, ns: 'fleet-users', id: '2026-12-a', paused: false, rows: ROWS, ...over });
const T0 = 1_800_000_000_000;
const parsed = (r) => W.parseReply(r.reply);

console.log('§1 THE RECORD — one good record, every refusal by its name');
{
  const r = P.recordOf(REC({ rate: { n: 5, minutes: 5 }, actUntil: T0 + 3600e3 }));
  ok(r.ok && Object.isFrozen(r.record) && Object.isFrozen(r.record.rows) && r.record.rows.length === 2 && r.record.rate.n === 5 && r.record.actUntil === T0 + 3600e3, 'a good record parses whole and FROZEN (its rows, its ceiling, its end date)', r);
  const cases = [
    ['', 'empty'], ['   ', 'empty'], ['{', 'not JSON'], ['[]', 'not an object'],
    [REC({ extra: 1 }), 'an unknown key'], [REC({ v: 2 }), 'v is not 1'], [REC({ ns: undefined }), 'no namespace'], [REC({ ns: 'Fleet_Users' }), 'no namespace'],
    [REC({ id: 'no spaces allowed' }), 'the id is not a target id'], [REC({ paused: 'yes' }), 'paused is not true or false'],
    [REC({ rate: { n: 5 } }), 'the ceiling\'s minutes are not 1 to 1440'], [REC({ rate: { n: 0, minutes: 5 } }), 'the ceiling\'s n is not 1 to 1000'], [REC({ rate: { n: 5, minutes: 5, x: 1 } }), 'the ceiling is not { n, minutes }'],
    [REC({ actUntil: -1 }), 'the end date is not a time in milliseconds'], [REC({ rows: [] }), 'no rows'],
    [REC({ rows: [{ ...ROWS[0], extra: 1 }] }), 'a row is not { who, deployment, pub }'], [REC({ rows: [{ ...ROWS[0], who: 'Ada' }] }), 'a row\'s name is not an instance name'],
    [REC({ rows: [{ ...ROWS[0], deployment: 'a/b' }] }), 'a row\'s Deployment is not a name'], [REC({ rows: [{ ...ROWS[0], pub: 'short' }] }), 'a row\'s key is not the base64 of 32 bytes'],
    [REC({ rows: [ROWS[0], { ...ROWS[1], who: 'ada' }] }), 'a name twice'], [REC({ rows: [ROWS[0], { ...ROWS[1], deployment: 'vibespace-ada' }] }), 'a Deployment twice'],
  ];
  const got = cases.map(([t, why]) => { const x = P.recordOf(t); return { want: why, got: x.ok ? 'PARSED' : x.why }; }).filter((x) => x.want !== x.got);
  ok(got.length === 0, `each of ${cases.length} bad records is refused by ITS rule (r6845 (a): empty, unreadable, no namespace — no act)`, got);
  ok(P.recordOf(null).ok === false && P.recordOf(undefined).ok === false && P.recordOf(Buffer.from(REC())).ok === false, 'a record that is not text (null, absent, bytes) is refused: the script reads it as text, fresh, at each ask');
}

console.log('§2 THE DECISION — the memo\'s order (e)–(i)');
{
  const rec = (o) => P.recordOf(REC(o)).record;
  const R = rec({ rate: { n: 2, minutes: 5 } });
  const ask = (m, r, who, t, id = r.id, now = T0) => P.decide(m, r, { ok: true, who, id, t, say: 'go' }, now);
  /** a decided act and its answer, as the script does: the act's own send time carried to the answer */
  const actAnd = (m, r, who, status, t, now = T0) => { const d = ask(m, r, who, t, r.id, now); if (!d.act) return { d }; return { d, a: P.afterAnswer(m, r, d.act, status, now, d.sentAt) }; };
  let m = P.memoryOf();
  const a = ask(m, R, 'ada', T0 - 1000);
  ok(a.act && a.act.who === 'ada' && a.act.deployment === 'vibespace-ada' && !a.reply && a.sentAt === T0, 'a fresh, proven ask for the target → THE ACT on that row, with its send time', a);
  ok(same(parsed(ask(m, R, 'ada', T0 - 1000)), { state: 'refused', code: 'clock' }), '(e) the SAME time again (a replay) → refused/clock: newer than the last accepted for the row');
  ok(same(parsed(ask(P.memoryOf(), R, 'ada', T0 - 121e3)), { state: 'refused', code: 'clock' }) && same(parsed(ask(P.memoryOf(), R, 'ada', T0 + 121e3)), { state: 'refused', code: 'clock' }), '(e) a time over 120 s either side → refused/clock');
  ok(same(parsed(ask(P.memoryOf(), R, 'ada', T0, '2026-11-z')), { state: 'refused', code: 'not-the-target' }), '(f) another id → refused/not-the-target');
  ok(same(parsed(ask(P.memoryOf(), R, 'ada', T0 - 121e3, '2026-11-z')), { state: 'refused', code: 'clock' }), 'THE ORDER: a stale time AND another id → clock (the time first)');
  ok(same(parsed(ask(P.memoryOf(), rec({ paused: true }), 'ada', T0)), { state: 'refused', code: 'paused' }) && same(parsed(ask(P.memoryOf(), rec({ paused: true }), 'ada', T0, '2026-11-z')), { state: 'refused', code: 'not-the-target' }), '(g) paused → refused/paused; THE ORDER: another id while paused → not-the-target');
  ok(same(parsed(ask(P.memoryOf(), rec({ actUntil: T0 - 1 }), 'ada', T0)), { state: 'refused', code: 'closed' }) && !!ask(P.memoryOf(), rec({ actUntil: T0 + 1 }), 'ada', T0).act, '(g) r6845 (b): past the END DATE → refused/CLOSED; before it → the act');
  ok(same(parsed(ask(P.memoryOf(), rec({ paused: true, actUntil: T0 - 1 }), 'ada', T0)), { state: 'refused', code: 'paused' }), 'r6930 F5 THE ORDER: paused AND past the end → paused (paused before closed)');
  m = P.memoryOf();
  actAnd(m, R, 'ada', 200, T0 - 5);
  ok(same(parsed(ask(m, R, 'ada', T0 + 1)), { state: 'released' }), '(h) released already for this id → «released» again, no second act');
  ok(same(parsed(ask(m, rec({ paused: true, rate: { n: 2, minutes: 5 } }), 'ada', T0 + 2)), { state: 'refused', code: 'paused' }), 'THE ORDER: paused before «released again»');
  ok(same(parsed(ask(m, rec({ actUntil: T0 - 1, rate: { n: 2, minutes: 5 } }), 'ada', T0 + 3)), { state: 'refused', code: 'closed' }), 'r6930 F5 THE ORDER: past the end AND released → closed (closed before released)');
  actAnd(m, R, 'bob', 200, T0 - 5);
  const R3 = rec({ rate: { n: 2, minutes: 5 }, rows: [...ROWS, { who: 'cy', deployment: 'vibespace-cy', pub: pubOfNew() }] });
  ok(same(parsed(ask(m, R3, 'cy', T0 + 4)), { state: 'held' }), '(i) the ceiling full (2 acts in 5 minutes) → «held»');
  ok(same(parsed(ask(m, R3, 'ada', T0 + 5)), { state: 'released' }), 'r6930 F5 THE ORDER: released AND the ceiling full → released (released before the ceiling)');
  const later = P.decide(m, R3, { ok: true, who: 'cy', id: R3.id, t: T0 + 5 * 60e3 + 1 }, T0 + 5 * 60e3 + 1);
  ok(!!later.act, '(i) past the ceiling\'s window → the act again (the count is over the service\'s own clock)', later);
  const mm = P.memoryOf();
  actAnd(mm, R, 'ada', 200, T0);
  const R2 = P.recordOf(REC({ id: '2026-12-b' })).record;
  ok(!!P.decide(mm, R2, { ok: true, who: 'ada', id: R2.id, t: T0 + 10 }, T0 + 10).act && mm.id === '2026-12-b' && mm.released.size === 0, 'a NEW target id empties the memory: the released row acts again for the new target');
  ok(same(parsed(P.decide(P.memoryOf(), R, { ok: true, who: 'zed', id: R.id, t: T0 }, T0)), { state: 'refused', code: 'not-known' }), 'a name the record no longer holds → refused/not-known');
  ok([...m.last.values()].every((v) => Number.isSafeInteger(v)), 'r6867: every last accepted time the plan keeps is a safe whole number (or absent)', [...m.last.values()]);
  // r6930 F2: THE CEILING COUNTS WHAT IS ON THE WIRE — rate 1, three rows inside ONE held round trip: one acts
  const R1 = rec({ rate: { n: 1, minutes: 5 }, rows: [...ROWS, { who: 'cy', deployment: 'vibespace-cy', pub: pubOfNew() }] });
  const w = P.memoryOf();
  const first = ask(w, R1, 'ada', T0), second = ask(w, R1, 'bob', T0 + 1), third = ask(w, R1, 'cy', T0 + 2);
  ok(!!first.act && same(parsed(second), { state: 'held' }) && same(parsed(third), { state: 'held' }), 'r6930 F2: rate 1 and three rows inside ONE round trip still on the wire → ONE acts, the other two «held»', [!!first.act, parsed(second), parsed(third)]);
  P.afterAnswer(w, R1, first.act, 404, T0 + 3, first.sentAt);
  ok(!!ask(w, R1, 'bob', T0 + 4).act, 'r6930 F2: a send the platform says did NOT land (404) leaves the count: the next row acts');
  const u = P.memoryOf(); const fu = ask(u, R1, 'ada', T0); P.afterAnswer(u, R1, fu.act, null, T0 + 1, fu.sentAt);
  ok(same(parsed(ask(u, R1, 'bob', T0 + 2)), { state: 'held' }), 'r6930 F2: a send whose outcome is UNKNOWN stays counted (it may have landed)');
  // r6930 F1: A LATE REPLY OF THE OLD TARGET NEVER TOUCHES THE NEW TARGET's MEMORY
  const RA = P.recordOf(REC({ id: '2026-12-a', rate: { n: 3, minutes: 5 } })).record, RB = P.recordOf(REC({ id: '2026-12-b', rate: { n: 3, minutes: 5 } })).record;
  const f1 = P.memoryOf();
  const oldAct = ask(f1, RA, 'ada', T0);                       // an act in flight under target A …
  const bAct = ask(f1, RB, 'bob', T0 + 1); P.afterAnswer(f1, RB, bAct.act, 200, T0 + 2, bAct.sentAt);   // … the owner moved to B; bob is released for B
  const late = P.afterAnswer(f1, RA, oldAct.act, 200, T0 + 3, oldAct.sentAt);   // A's reply lands late
  ok(f1.id === '2026-12-b' && f1.released.has('bob') && !f1.released.has('ada') && f1.last.has('bob') && f1.acts.length === 1 && same(parsed(late), { state: 'released' }),
    'r6930 F1: a LATE reply of the old target marks NOTHING — the new target\'s memory (its id, released set, last times, count) stays whole; the old pod is still told its own answer', { id: f1.id, released: [...f1.released], acts: f1.acts.length });
  ok(same(parsed(ask(f1, RB, 'bob', T0 + 4)), { state: 'released' }), 'r6930 F1: the new target\'s released pod that asks again reads «released», never not-staged');
  // r7018's MUST: AN ACT IS COUNTED WHEN IT IS SENT — an act decided but not sent takes its own place back
  const us = P.memoryOf(); const ua = ask(us, R1, 'ada', T0);
  P.unsent(us, R1, ua.act, ua.sentAt, ua.epoch);
  ok(!!ua.act && us.acts.length === 0 && !!ask(us, R1, 'bob', T0 + 1).act, 'r7018: an act decided but NOT sent (unsent) takes its own place back — under a ceiling of one the next row acts', us.acts);
  const noUnsent = mutant("  if (i >= 0) memory.acts.splice(i, 1);\n}", '}', 'unsent takes nothing back');
  const nu = noUnsent.memoryOf(); const na = noUnsent.decide(nu, R1, { ok: true, who: 'ada', id: R1.id, t: T0 }, T0);
  noUnsent.unsent(nu, R1, na.act, na.sentAt, na.epoch);
  ok(same(W.parseReply(noUnsent.decide(nu, R1, { ok: true, who: 'bob', id: R1.id, t: T0 + 1 }, T0 + 1).reply), { state: 'held' }), 'RED (r7018): a send that never left keeps its place — the next pod is told «held» with nothing on the wire');
  // r7018's should, A → B → A: an act out under the FIRST A never marks into the re-opened A (its own opening, by epoch)
  const e3 = P.memoryOf();
  const firstA = ask(e3, RA, 'ada', T0);
  ask(e3, RB, 'bob', T0 + 1);
  ask(e3, RA, 'bob', T0 + 2);   // a row the record holds: the re-opening of A
  P.afterAnswer(e3, RA, firstA.act, 200, T0 + 3, firstA.sentAt, firstA.epoch);
  ok(e3.id === '2026-12-a' && !e3.released.has('ada') && firstA.epoch !== e3.epoch, 'r7018 (should): A → B → A — the FIRST A\'s late 200 marks nothing into the re-opened A (another opening)', { epoch: e3.epoch, released: [...e3.released] });
  // reds
  const noLast = mutant("  memory.last.set(row.who, proven.t);\n", '', 'the last accepted time never kept');
  const nm = noLast.memoryOf();
  noLast.decide(nm, R, { ok: true, who: 'ada', id: R.id, t: T0 - 1000 }, T0);
  ok(!!noLast.decide(nm, R, { ok: true, who: 'ada', id: R.id, t: T0 - 1000 }, T0).act, 'RED: a plan that keeps no last accepted time lets a replay act again');
  const pausedOnly = mutant("  if (record.actUntil !== null && now > record.actUntil) return refused('closed');", "  if (record.actUntil !== null && now > record.actUntil) return refused('paused');", 'the end date worded as a pause');
  ok(!same(W.parseReply(pausedOnly.decide(pausedOnly.memoryOf(), rec({ actUntil: T0 - 1 }), { ok: true, who: 'ada', id: '2026-12-a', t: T0 }, T0).reply), { state: 'refused', code: 'closed' }), 'RED: the end date answered as «paused» fails r6845 (b)');
  const noCeil = mutant("    if (memory.acts.length >= record.rate.n) return say('held');\n", '', 'no ceiling');
  const cm = noCeil.memoryOf();
  noCeil.decide(cm, R1, { ok: true, who: 'ada', id: R1.id, t: T0 }, T0);
  ok(!!noCeil.decide(cm, R1, { ok: true, who: 'bob', id: R1.id, t: T0 + 1 }, T0 + 1).act, 'RED: a plan with no ceiling acts past it');
  const answeredOnly = mutant("  memory.acts.push({ at: now, who: row.who });   // r6930 F2: counted while it is on the wire\n", '', 'the ceiling counting only answered acts');
  const am = answeredOnly.memoryOf();
  answeredOnly.decide(am, R1, { ok: true, who: 'ada', id: R1.id, t: T0 }, T0);
  ok(!!answeredOnly.decide(am, R1, { ok: true, who: 'bob', id: R1.id, t: T0 + 1 }, T0 + 1).act, 'RED (r6930 F2): a ceiling that counts only what is answered lets a second act out inside one round trip');
  const oldMark = mutant('  const own = memory.id === record.id && (epoch === null || memory.epoch === epoch);   // its own target AND its own opening of it\n', '  forTarget(memory, record); const own = true;\n', 'the late reply marks the old target');
  const om = oldMark.memoryOf();
  const oa = oldMark.decide(om, RA, { ok: true, who: 'ada', id: RA.id, t: T0 }, T0);
  const ob = oldMark.decide(om, RB, { ok: true, who: 'bob', id: RB.id, t: T0 + 1 }, T0 + 1); oldMark.afterAnswer(om, RB, ob.act, 200, T0 + 2, ob.sentAt);
  oldMark.afterAnswer(om, RA, oa.act, 200, T0 + 3, oa.sentAt);
  ok(om.id === '2026-12-a' && !om.released.has('bob'), 'RED (r6930 F1): a late reply that resets the memory to its old target clears the new target\'s released pod (the release\'s road)', { id: om.id, released: [...om.released] });
}

console.log('§3 THE ANSWER — the platform\'s status → the closed reply');
{
  const R = P.recordOf(REC()).record;
  /** one act decided and answered (the memory in its own target, its send carried) */
  const one = (status, m = P.memoryOf(), who = 'ada', t = T0) => { const d = P.decide(m, R, { ok: true, who, id: R.id, t }, t); const a = P.afterAnswer(m, R, d.act, status, t, d.sentAt); return { r: parsed(a), log: a.log, m }; };
  const x200 = one(200);
  ok(same(x200.r, { state: 'released' }) && x200.log === 'released' && x200.m.released.has('ada') && x200.m.acts.length === 1, '200 → «released»: the row released for this id, its send counted');
  const none = one(null), five = one(503);
  ok(same(none.r, { state: 'maybe' }) && none.m.unknown.has('ada') && same(five.r, { state: 'maybe' }) && five.m.unknown.has('ada') && none.m.acts.length === 1, 'no answer and a 5xx → «maybe»: the row marked «sent, unknown», its send still counted');
  const d2 = P.decide(none.m, R, { ok: true, who: 'ada', id: R.id, t: T0 + 5 }, T0 + 5);
  const again = P.afterAnswer(none.m, R, d2.act, 422, T0 + 5, d2.sentAt);
  ok(!!d2.act && same(parsed(again), { state: 'maybe' }) && again.log === 'maybe', 'the unknown row\'s resend answered 422 → «maybe» again, NEVER «failed» (its first send may be the one that landed)');
  const d3 = P.decide(none.m, R, { ok: true, who: 'ada', id: R.id, t: T0 + 6 }, T0 + 6);
  const landed = P.afterAnswer(none.m, R, d3.act, 200, T0 + 6, d3.sentAt);
  ok(same(parsed(landed), { state: 'released' }) && !none.m.unknown.has('ada'), 'the unknown row\'s resend answered 200 → «released», the mark cleared');
  const words = [[422, { state: 'refused', code: 'not-staged' }], [404, { state: 'refused', code: 'gone' }], [403, { state: 'refused', code: 'closed' }], [401, { state: 'refused', code: 'closed' }], [429, { state: 'held' }], [400, { state: 'refused', code: 'closed' }], [409, { state: 'refused', code: 'closed' }]];
  const off = words.filter(([s, w]) => !same(one(s).r, w)).map(([s]) => s);
  ok(off.length === 0, '422 not-staged · 404 gone · 403 / 401 closed · 429 held · any other status closed — every non-200 is «not released»', off);
  ok(words.every(([s]) => one(s).m.acts.length === 0), 'r6930 F2: every answer that says the send did NOT land takes it off the count');
  ok([x200, none, ...words.map(([s]) => one(s))].every((x) => x.r !== null && P.LOG_WORDS.includes(x.log || 'released')), 'every reply is one the pod\'s own parser reads (the wire\'s closed lists), every log word one of the closed log words');
  const retried = mutant("    if (own && memory.unknown.has(who)) return Object.freeze({ ...say('maybe'), log: 'maybe' });   // its earlier send may be the one that landed\n", '', 'the unknown resend told not-staged');
  const rm = retried.memoryOf(); const r1 = retried.decide(rm, R, { ok: true, who: 'ada', id: R.id, t: T0 }, T0); retried.afterAnswer(rm, R, r1.act, null, T0, r1.sentAt);
  const r2 = retried.decide(rm, R, { ok: true, who: 'ada', id: R.id, t: T0 + 5 }, T0 + 5);
  ok(!same(W.parseReply(retried.afterAnswer(rm, R, r2.act, 422, T0 + 5, r2.sentAt).reply), { state: 'maybe' }), 'RED: an unknown row\'s 422 worded «not-staged» (a pod told «failed» whose release may have landed)');
}

console.log('§4 THE ACT — the record and its row ONLY');
{
  const R = P.recordOf(REC()).record, row = R.rows[1];
  const act = P.actOf(R, row);
  ok(act.method === 'PATCH' && act.path === '/apis/apps/v1/namespaces/fleet-users/deployments/vibespace-bob' && act.contentType === 'application/json-patch+json', 'PATCH apps/v1 deployments/<the row\'s Deployment> in <the record\'s namespace>, a JSON Patch', act);
  ok(act.body === JSON.stringify([{ op: 'test', path: '/spec/paused', value: true }, { op: 'test', path: '/spec/template/metadata/annotations/vibespace-built-for', value: '2026-12-a' }, { op: 'replace', path: '/spec/paused', value: false }]),
    'the THREE operations, byte for byte: test paused is true, test the built-for mark is the record\'s id, replace paused with false', act.body);
  ok(P.actOf.length === 2 && P.BUILT_FOR === 'vibespace-built-for', 'the act reads TWO things: the owner\'s record and its row (no request reaches it); the mark\'s name is lane bl-jobs\'s chart string');
  ok(P.pointerToken('example.test/built-for') === 'example.test~1built-for' && P.pointerToken('a~/b') === 'a~0~1b', 'r6845 (e): the mark\'s name ESCAPED as a JSON Pointer token — a name with a slash proves it («/» → «~1», «~» → «~0», in that order)');
  let threw = false; try { P.actOf({ ...R, ns: '../x' }, row); } catch { threw = true; }
  ok(threw, 'a namespace off its pattern never reaches a path (thrown)');
  const slash = mutant("const BUILT_FOR = 'vibespace-built-for';", "const BUILT_FOR = 'example.test/built-for';", 'a mark with a slash');
  ok(JSON.parse(slash.actOf(R, row).body)[1].path === '/spec/template/metadata/annotations/example.test~1built-for', 'r6930 F5: the act USES the pointer escape — a mark with a slash reaches the path as «~1»', JSON.parse(slash.actOf(R, row).body)[1]);
  const noEsc = M.load(REL, anchored(anchored(SRC, "const BUILT_FOR = 'vibespace-built-for';", "const BUILT_FOR = 'example.test/built-for';", 'a mark with a slash'), '${pointerToken(BUILT_FOR)}', '${BUILT_FOR}', 'the act without the escape'), 'noesc');
  ok(JSON.parse(noEsc.actOf(R, row).body)[1].path !== '/spec/template/metadata/annotations/example.test~1built-for', 'RED (r6930 F5): an act without the escape puts the slash raw into the path (another path than the mark\'s)');
  const noTest = mutant("      { op: 'test', path: '/spec/paused', value: true },\n", '', 'the act without its first test');
  ok(noTest.actOf(R, row).body !== act.body, 'RED: an act without its «paused is true» test');
}

console.log('§5 THE RENDERER — the Role, its binding and the record from ONE list');
{
  const names = { serviceNs: 'rollout-system', account: 'releaser' };
  const r = P.rightsOf({ id: '2026-12-a', ns: 'fleet-users', rows: [ROWS[1], ROWS[0]] }, names);
  ok(r.ok && same(r.role.rules, [{ apiGroups: ['apps'], resources: ['deployments'], verbs: ['patch'], resourceNames: ['vibespace-ada', 'vibespace-bob'] }]) && r.role.kind === 'Role' && r.role.metadata.namespace === 'fleet-users',
    'the Role: exactly ONE rule — apps / deployments / patch / the staged names (sorted) — in the users\' namespace', r.role);
  ok(r.binding.kind === 'RoleBinding' && same(r.binding.subjects, [{ kind: 'ServiceAccount', name: 'releaser', namespace: 'rollout-system' }]) && same(r.binding.roleRef, { apiGroup: 'rbac.authorization.k8s.io', kind: 'Role', name: 'fleet-release' }),
    'the binding: that Role to the ServiceAccount, the subject\'s namespace written out', r.binding);
  ok(P.recordOf(r.recordText).ok && same(r.record.rows.map((x) => x.deployment).sort(), r.role.rules[0].resourceNames), 'the record and the Role from the SAME list: the same names');
  const zero = P.rightsOf({ id: '2026-12-a', ns: 'fleet-users', rows: [] }, names);
  ok(!zero.ok && /zero names/.test(zero.why), 'ZERO names REFUSED by name: an empty resourceNames grants every Deployment of the namespace', zero);
  ok(!P.rightsOf({ id: '2026-12-a', ns: 'fleet-users', rows: [ROWS[0], ROWS[0]] }, names).ok && !P.rightsOf({ id: '2026-12-a', ns: 'fleet-users', rows: ROWS }, {}).ok, 'a name twice, and no service namespace or account: refused');
  const noZero = mutant("  if (!Array.isArray(rows) || rows.length === 0) return bad('zero names: an empty name list grants every Deployment of the namespace');\n", '', 'no zero-name refusal');
  const z2 = noZero.rightsOf({ id: '2026-12-a', ns: 'fleet-users', rows: [] }, names);
  ok(z2.ok || !/zero names/.test(z2.why), 'RED: a renderer without the zero-name refusal does not say why by name');
  const e = P.egressOf({ service: { ip: '10.0.0.1', port: 443 }, endpoints: [{ ip: '192.0.2.10', port: 6443 }, { ip: '2001:db8::a', port: 6443 }] }, { serviceNs: 'rollout-system', podLabel: { 'app.kubernetes.io/name': 'releaser' } });
  ok(e.ok && same(e.policy.spec.policyTypes, ['Egress']) && same(e.policy.spec.egress.map((x) => x.to[0].ipBlock.cidr), ['10.0.0.1/32', '192.0.2.10/32', '2001:db8::a/128']) && e.policy.spec.egress.every((x) => x.ports.length === 1 && x.ports[0].protocol === 'TCP'),
    'egressOf: BOTH forms (the Service address and each endpoint), one address and one port each, nothing else (documentation addresses)', e.policy && e.policy.spec);
  ok(['::::', '1:2:3', '12345::', '1::2::3', 'fe80::1%eth0'].every((x) => !P.ipv6Ok(x)) && ['2001:db8::a', '::1', '1:2:3:4:5:6:7:8'].every((x) => P.ipv6Ok(x)), 'r6930 F7: an IPv6 address judged WHOLE — «::::», «1:2:3», «12345::», two «::» and a zone are no address');
  ok(!P.egressOf({ service: { ip: '10.0.0.1', port: 443 }, endpoints: [] }, { serviceNs: 'rollout-system', podLabel: { a: 'b' } }).ok && !P.egressOf({ service: { ip: '10.0.0.0/8', port: 443 }, endpoints: [{ ip: '10.0.0.2', port: 443 }] }, { serviceNs: 'rollout-system', podLabel: { a: 'b' } }).ok && !P.egressOf({ service: { ip: '10.0.0.1', port: 0 }, endpoints: [{ ip: '10.0.0.2', port: 443 }] }, { serviceNs: 'rollout-system', podLabel: { a: 'b' } }).ok,
    'egressOf refuses one form alone, a range for an address, a port that is not one');
}

console.log('§6 PURE');
{
  const code = SRC.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
  const reqs = [...code.matchAll(/require\(\s*'([^']+)'\s*\)/g)].map((x) => x[1]);
  ok(same(reqs, ['./pod-release-wire.js']) && !/\bimport\b|\bprocess\.|Date\.now|setTimeout|setInterval|\bnet\b|\bhttp|\bfs\b/.test(code), 'the plan requires the wire only; no process, clock, timer, socket or file in its code', reqs);
}

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
