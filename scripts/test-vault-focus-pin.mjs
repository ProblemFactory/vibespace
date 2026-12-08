#!/usr/bin/env node
// test-vault-focus-pin — THE VAULT's FILL UNDER THE CUSTOM KERNEL's FOCUS PIN (the owner's word 2026-12-01; 主开发 r7052 / r7070; the
// contract int359/board/kernel-focus-pin/contract.md). FAST and in-process: the REAL fillVaultElement (src/server/browser-login-fill.js)
// against the stand-in kernel (scripts/fixtures/fake-kernel.mjs: its mini DOM, the pin's answers by mode, each insert's count of
// INERT nodes), the PURE verdicts of src/browser-engines.js. Every value is made up; nothing leaves the loopback.
//   §1 the PURE verdicts: the take's ok-with-a-lease and its six refusals, an unknown method, a timeout, any other shape; the release's;
//      the probe's NESTED capability read true ONLY when exactly true — RED: a loose read makes a word «pinned»
//   §2 the pinned arming is TODAY's text with its four writes cut (each found once), its listeners and observers kept; today's arming
//      function byte for byte the release's (its source's sha256, pinned)
//   §3 (a) NO SEAM: not one new method; today's arming sent; its writes stand at the insert — RED: today's road losing its writes
//   §4 (b) PINNED (the selector road and the ref road): the take with the target, the node id and the 3 000 ms ttl; NO inert node at the
//      insert; the value typed and read back; the release by the lease — RED: the writes kept under the pin
//   §5 (c) each of the nine non-ok answers: today's road WHOLE in the same fill (its writes at the insert), ONE word said by its code —
//      RED: a fill that types under a refused pin without re-arming
//   §6 (d) focus_moved: the release's moved-focus refusal, nothing typed, the wipe, exactly ONE insert — RED: a fill that types again
//   §7 (e) every exit after the take lets the pin go (a refused guard, a throw, a failed release said by its code) — RED: no release
//   §8 (f) the stored value is in no pin call, no word said and no method but the insert's own text
//   §9 the seam's gate in the dialogs (null unless the launch recorded the word), the keeper's one boolean, the device agent's closure;
//      THE REAL SEAM driven once over a stand-in browser (r7375 (3)) — RED: the journal word unscrubbed
// r7375 (the FULL round's follow): §5b the lease's AGE at the insert (a held clock) — RED: no age check; §6b a pin this hub may have
//   left standing (a take TAKEN but never answered): its own fill lands, a later fill into another node waits its bound ONCE, then
//   today's road — RED: no wait; the moved-focus words with no lease known — RED: the lease-only branch; §2 the trip's flag kept — RED:
//   a cut that loses it; §5 ONE insert in each of the nine; §8 the value in no result or error on four more exits
// r7403 (2): §10 THE REAL-KERNEL ROW's FAST TWIN — its setup (scripts/lib/focus-pin-kernel-setup.mjs) walked on the stand-in, the page's
//   fields read from its bytes — RED: a page without a field the counts read
// r7432: §5c the lease aged on the MONOTONIC clock (performance.now held, the wall clock set back an hour) — RED: the wall clock
// 主开发 r10302 (row B-f72e): §11 THE NODE A STORED VALUE IS TYPED INTO IS THE NODE THE REF NAMES — the measured page (an unnamed editable
//   region of the generic role) refused before any socket; a planted read-back that differs and a part that lost its name refused —
//   nothing bound, nothing typed (REDS: the release's lines type into ANOTHER node); a named field and the pair of one name fill as today;
//   the sign-in word slot's own type check stands beside it
import { scratch, anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { startFakeKernel } from './fixtures/fake-kernel.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const WebSocket = require(path.join(REPO, 'node_modules/ws'));

let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof n !== 'string') throw new TypeError(`ok(cond, name): the name is a ${typeof n} — the arguments are swapped`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 700) : '')); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 5000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (fn()) return true; await sleep(5); } return !!fn(); };
const bounded = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(() => r({ timeout: true }), ms))]);

const LF_REL = 'src/server/browser-login-fill.js', ENG_REL = 'src/browser-engines.js';
const LF_SRC = fs.readFileSync(path.join(REPO, LF_REL), 'utf8'), ENG_SRC = fs.readFileSync(path.join(REPO, ENG_REL), 'utf8');
const LF = require(path.join(REPO, LF_REL));
const ENG = require(path.join(REPO, ENG_REL));
const M = mutantCopies('vfp', REPO);
scratch('vfp');
const lfMutant = (from, to, tag) => M.load(LF_REL, anchored(LF_SRC, from, to, tag), tag);

// made-up page and value only (public repository); the value is made at run time
const URL0 = 'https://shop.example.test/login', ORIGIN = 'https://shop.example.test';
const SECRET = 'Vfp#' + crypto.randomBytes(6).toString('hex');
const ELEMENTS = [{ id: 'user', tag: 'input', type: 'text', name: 'Username', backendNodeId: 701 }, { id: 'pw', tag: 'input', type: 'password', name: 'Password', backendNodeId: 702 }, { id: 'fr', tag: 'iframe', backendNodeId: 703 }];

/** ONE fill on a fresh stand-in kernel: the seam built as src/server/browser-dialogs.js builds it (the PURE verdicts over the browser-
 *  level session), or none → everything the scene saw */
async function scene({ mode = {}, seam = true, ref = false, mod = LF, guard = null, now = null, takeMs = 400, afterTake = null, second = null, elements = ELEMENTS, target = null, slot = 'current', value = SECRET } = {}) {
  const fk = await startFakeKernel({ firstUrl: URL0, mode: { ...mode } });
  const said = [], sent = [];
  try {
    const tid = fk.targets()[0].targetId;
    fk.setDom(tid, { url: URL0, elements });
    const ws = new WebSocket(fk.wsUrl);
    await new Promise((r) => ws.once('open', r));
    let idSeq = 0, sid = null;
    const pending = new Map();
    ws.on('message', (raw) => { const m = JSON.parse(String(raw)); if (m.method === 'Target.attachedToTarget') sid = m.params.sessionId; if (m.id && pending.has(m.id)) { const fn = pending.get(m.id); pending.delete(m.id); fn(m); } });
    const sendCdp = (method, params = {}, sessionId = undefined) => new Promise((resolve) => { const id = ++idSeq; pending.set(id, resolve); sent.push([method, params]); ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) })); });
    await sendCdp('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: true });
    await until(() => sid);
    const pin = seam ? {
      take: async (q) => { const a = ENG.vaultFocusPinAnswer(await bounded(sendCdp(ENG.VAULT_FOCUS_PIN_COMMAND, q), takeMs)); if (afterTake) afterTake(a); return a; },
      release: async (leaseId) => ENG.vaultFocusPinReleaseAnswer(await bounded(sendCdp(ENG.VAULT_FOCUS_PIN_COMMAND, { pinned: false, leaseId }), 400)),
      journalCode: (code) => said.push(code),
    } : null;
    let res = null, threw = null;
    try {
      res = await mod.fillVaultElement({ call: (m, p) => sendCdp(m, p, sid), browserCall: (m, p) => sendCdp(m, p), targetId: tid, trackedUrl: URL0, origin: ORIGIN,
        target: target || (ref ? '@e2' : '#pw'), refEntry: ref ? { backendNodeId: 702, spec: { role: 'textbox', name: 'Password' } } : null,   /* row B-f72e: the page's list's spec, as the lookup hands it */ slot, value, secret: true, focusPin: pin, ...(guard ? { guardBeforeInsert: guard } : {}), ...(now ? { pinNow: now } : {}) });
    } catch (e) { threw = String(e && e.message); }
    // r7375 (2): a SECOND fill on the same tab, the same kernel (its standing pin, if any)
    let res2 = null, threw2 = null;
    if (second) {
      if (second.before) second.before(fk);
      try {
        res2 = await mod.fillVaultElement({ call: (m, p) => sendCdp(m, p, sid), browserCall: (m, p) => sendCdp(m, p), targetId: tid, trackedUrl: URL0, origin: ORIGIN,
          target: second.target, slot: second.slot, value: second.value, secret: second.secret, focusPin: pin, ...(now ? { pinNow: now } : {}) });
      } catch (e) { threw2 = String(e && e.message); }
    }
    const out = { res, threw, res2, threw2, said, sent, tid, pins: fk.pinCalls(), snaps: fk.insertSnaps(), held: fk.pinHeld(), dom: fk.readDomValues(tid) };
    ws.close();
    return out;
  } finally { try { mod.clearAllFilledSecrets?.(); } catch { } try { mod.forgetPinsMayStand?.(); } catch { } await fk.close(); }
}
const lastInert = (o) => (o.snaps.length ? o.snaps[o.snaps.length - 1].inert : -1);
const methods = (o) => o.sent.map(([m]) => m);
const insertsOf = (o) => methods(o).filter((m) => m === 'Input.insertText').length;
const TODAY_WRITE = "try { if (fr.setAttribute) fr.setAttribute('inert', ''); } catch {}";

// ═══ §1 THE PURE VERDICTS ═════════════════════════════════════════════════
console.log('§1 the PURE verdicts of the pin, and the probe\'s nested capability');
{
  const A = ENG.vaultFocusPinAnswer;
  ok(A({ result: { ok: true, pinned: true, targetId: 'T', leaseId: 'L1', ttlMs: 3000 } }).ok === true && A({ result: { ok: true, pinned: true, targetId: 'T', leaseId: 'L1', ttlMs: 3000 } }).leaseId === 'L1', 'a take answered ok with a lease string is a pin');
  ok(ENG.VAULT_FOCUS_PIN_CODES.every((code) => { const v = A({ result: { ok: false, pinned: false, code } }); return v.ok === false && v.code === code; }) && ENG.VAULT_FOCUS_PIN_CODES.length === 6, 'each of the kernel\'s six refusals rides the RESULT and is said by its own name');
  const odd = { timeout: A({ timeout: true }), none: A(null), unknown: A({ error: { code: -32601, message: "'VibeSpace.setVaultFocusPin' wasn't found" } }), err: A({ error: { code: -32000, message: 'x' } }),
    noLease: A({ result: { ok: true, pinned: true } }), emptyLease: A({ result: { ok: true, pinned: true, leaseId: '' } }), numLease: A({ result: { ok: true, pinned: true, leaseId: 7 } }), word: A({ result: { ok: 'yes' } }), otherCode: A({ result: { ok: false, code: 'something_else' } }) };
  ok(odd.timeout.code === 'pin_unanswered' && odd.none.code === 'pin_unanswered' && odd.unknown.code === 'pin_unknown' && [odd.err, odd.noLease, odd.emptyLease, odd.numLease, odd.word, odd.otherCode].every((v) => v.ok === false && v.code === 'pin_failed'),
    'no answer: pin_unanswered; an unknown method: pin_unknown; any other error or shape (no lease, an empty or numeric lease, a word, another code): pin_failed', odd);
  const R = ENG.vaultFocusPinReleaseAnswer;
  ok(R({ result: { ok: true, pinned: false, leaseId: 'L1' } }).ok === true && R({ result: { ok: false, pinned: false, code: 'lease_not_found' } }).code === 'lease_not_found' && R({ result: { ok: false, code: 'missing_lease_id' } }).code === 'missing_lease_id' && R({ timeout: true }).code === 'pin_unanswered' && R({ error: { message: 'x' } }).code === 'pin_failed',
    'the release: ok, lease_not_found and missing_lease_id by name, no answer pin_unanswered, anything else pin_failed');
  ok(LF.PIN_TTL_MS === 3000 && LF.PIN_TTL_MS <= ENG.VAULT_FOCUS_PIN_TTL_MAX, 'the ttl asked is 3 000 ms: the least the fill needs from the take to its read-back, under the kernel\'s 10 000 ceiling');
  ok(LF.PIN_MARGIN_MS === 1000 && 2 * LF.PIN_MARGIN_MS < LF.PIN_TTL_MS, 'r7375 (1): the insert leaves before the lease less a 1 000 ms margin (counted from before the take was sent): 2 000 ms of the 3 000 for the take\'s answer, the guard and the send');
  const body = { installed: true, executable: true, version: '1.2.3', protocol: ENG.PROTOCOL, kinds: ['chromium'], features: [] };
  const pv = (b, mod = ENG) => mod.engineAnswerVerdict('probe', { status: 200, body: b }, { id: 'acme.engine', label: 'Acme' });
  const facts = { on: pv({ ...body, capabilities: { vaultFocusPin: true } }), off: pv({ ...body, capabilities: { vaultFocusPin: false } }), word: pv({ ...body, capabilities: { vaultFocusPin: 'true' } }), one: pv({ ...body, capabilities: { vaultFocusPin: 1 } }), top: pv({ ...body, vaultFocusPin: true }), absent: pv(body), arr: pv({ ...body, capabilities: ['vaultFocusPin'] }) };
  ok(facts.on.ok && facts.on.fact.vaultFocusPin === true && [facts.off, facts.word, facts.one, facts.top, facts.absent, facts.arr].every((x) => x.ok && !('vaultFocusPin' in x.fact)) && Object.keys(ENG.PROBE_CAPABILITIES).join() === 'vaultFocusPin' && Object.isFrozen(ENG.PROBE_CAPABILITIES),
    'the probe\'s NESTED capability (the kernel side\'s capabilities.vaultFocusPin) rides the fact ONLY when exactly true — false, a word, a number, a top-level key, an array, absent: no key, never a refusal; PROBE_CAPABILITIES is a closed set of one', Object.fromEntries(Object.entries(facts).map(([k, v]) => [k, v.fact && v.fact.vaultFocusPin])));
  const loose = M.load(ENG_REL, anchored(ENG_SRC, 'isObj(body.capabilities) && body.capabilities[k] === true', 'isObj(body.capabilities) && !!body.capabilities[k]', 'loose-capability'), 'loose-capability');
  ok(pv({ ...body, capabilities: { vaultFocusPin: 'true' } }, loose).fact.vaultFocusPin === true, 'RED control: a loose read makes a word «pinned» (the leg above bites)');
}

// ═══ §2 THE PINNED ARMING ═════════════════════════════════════════════════
console.log('§2 the pinned arming: today\'s text with its four writes cut, its listeners kept; today\'s arming byte for byte the release\'s');
{
  const combos = [['current', true, false], ['current', true, true], ['otp', true, false], ['user', false, false], ['previous', true, false], ['pending', true, true]];
  const writes = [TODAY_WRITE, "try { if (node.setAttribute) node.setAttribute('inert', ''); } catch {}", 'try { badNode.inert = true; } catch {}', "              try { el.inert = true; } catch {}\n"];
  const kept = ["window.addEventListener('focusin', onTypingFocusGuard, true);", 'new MutationObserver(', 'el.focus()', 'window.vsLoginSnap = { wm: snap, list: snapList };', 'window.vsFocusGuardCleanup = () => {', 'return { ok: true, framesArmed: savedFrames.length };',
    'const tripHijack = () => { window.vsFocusHijacked = true; };'];   // r7375 (3): the trip keeps its FLAG (the read-back after the insert reads it)
  const armBad = (mod) => {
    const bad = [];
    for (const [slot, secret, need] of combos) {
      const e = mod.pinnedPrepareTargetExpr(slot, secret, need);
      if (typeof e !== 'string') { bad.push([slot, secret, need, 'null']); continue; }
      const w = writes.filter((x) => e.includes(x)), k = kept.filter((x) => !e.includes(x));
      if (w.length || k.length) bad.push([slot, secret, need, w, k]);
    }
    return bad;
  };
  const bad = armBad(LF);
  ok(bad.length === 0, `for ${combos.length} kinds of fill the pinned arming exists, holds none of the four writes (frames, other controls, the trip, the type guard) and keeps every listener, observer, the focus, the snapshot and the trip's flag`, bad);
  const flagLost = armBad(lfMutant('const tripHijack = () => { window.vsFocusHijacked = true; };   // the focus pin: the trip keeps its flag only', 'const tripHijack = () => {};   // the focus pin: the trip keeps its flag only', 'trip-flag-lost'));
  ok(flagLost.length === combos.length, 'RED control: a cut that loses the trip\'s flag (the trip a no-op under the pin) is caught for every kind of fill (the leg above bites)', flagLost.length);
  const fnSrc = (() => { const i = LF_SRC.indexOf('function armAndPrepareTargetExpr('); return LF_SRC.slice(i, LF_SRC.indexOf('\n}\n', i) + 3); })();
  ok(crypto.createHash('sha256').update(fnSrc, 'utf8').digest('hex') === '7f256a39f84f7761e453720a8a71ac17fc0fb5060c4032e24fa2d8eb5b2e68c3',
    'today\'s arming function is byte for byte the release\'s (2.369.427, its source\'s sha256): a fill with no pin sends today\'s bytes, and a change of it re-reads the four cuts');
  const drift = lfMutant("  [\"    const savedControls = [];\\n    try {\\n      for (const node of collectControls(document)) {\\n\", ", "  [\"    const savedControlsX = [];\\n    try {\\n      for (const node of collectControls(document)) {\\n\", ", 'cut-drift');
  ok(drift.pinnedPrepareTargetExpr('current', true, false) === null, 'a cut that is no longer found once makes NO pinned arming (the fill then takes today\'s road)');
}

// ═══ §3 (a) NO SEAM ═══════════════════════════════════════════════════════
console.log('§3 (a) no seam: not one new method, today\'s arming and its writes');
{
  const run = async (mod) => scene({ seam: false, mod });
  const o = await run();
  const describedByObject = o.sent.filter(([m, p]) => m === 'DOM.describeNode' && p && p.objectId).length;
  ok(o.res && o.res.ok === true && o.dom.pw === SECRET && o.pins.length === 0 && !methods(o).includes(ENG.VAULT_FOCUS_PIN_COMMAND) && describedByObject === 0 && lastInert(o) >= 1 && o.sent.some(([m, p]) => m === 'Runtime.evaluate' && String(p.expression || '').includes(TODAY_WRITE)),
    'no seam: the fill types and reads back, no pin is asked, no node is described by its object, today\'s arming is sent and its writes stand at the insert', { ok: o.res && o.res.ok, pins: o.pins.length, inert: lastInert(o), describedByObject });
  const red = await run(lfMutant("    const prep = await evalInWorld(send, ctxId, pinnedArm ? pinExpr : armAndPrepareTargetExpr(slot, secret, frameRoad === 'tab-process'), { awaitPromise: true });", "    const prep = await evalInWorld(send, ctxId, pinnedPrepareTargetExpr(slot, secret, frameRoad === 'tab-process'), { awaitPromise: true });", 'unpinned-no-writes'));
  ok(lastInert(red) === 0, 'RED control: today\'s road without its writes (the pinned arming with no seam) leaves nothing inert at the insert (the leg above bites)', { inert: lastInert(red) });
}

// ═══ §4 (b) PINNED ════════════════════════════════════════════════════════
console.log('§4 (b) pinned: the take, no write at the insert, the value typed and read back, the release by its lease');
{
  for (const ref of [false, true]) {
    const o = await scene({ ref });
    const take = o.pins[0] || {}, rel = o.pins[1] || {};
    ok(o.res && o.res.ok === true && o.dom.pw === SECRET && take.pinned === true && take.targetId === o.tid && take.backendNodeId === 702 && take.ttlMs === 3000 && rel.pinned === false && typeof rel.leaseId === 'string' && rel.leaseId.length > 0 && o.pins.length === 2 && o.held === null && lastInert(o) === 0 && o.said.length === 0,
      `${ref ? 'the ref road' : 'the selector road (its node described by the isolated world\'s object)'}: the pin taken with the tab's target, the node id and 3 000 ms; NOTHING inert at the insert; the value typed and read back; the pin let go by its lease`, { ok: o.res && o.res.ok, code: o.res && o.res.code, pins: o.pins, inert: lastInert(o), said: o.said });
  }
  const red = await scene({ mod: lfMutant('  for (const [from, to, put] of PIN_CUTS) {', '  for (const [from, to, put] of []) {', 'writes-kept') });
  ok(red.res && red.res.ok === true && lastInert(red) >= 1, 'RED control: an arming that keeps today\'s writes under the pin leaves them standing at the insert (the leg above bites)', { inert: lastInert(red) });
}

// ═══ §5 (c) ANY ANSWER THAT IS NOT «ok with a lease» ══════════════════════
console.log('§5 (c) any answer that is not ok with a lease: today\'s road WHOLE in the same fill, one word by its code');
{
  const answers = [...ENG.VAULT_FOCUS_PIN_CODES.map((c) => [c, c]), ['unknown', 'pin_unknown'], ['timeout', 'pin_unanswered'], ['malformed', 'pin_failed']];
  const seen = [];
  for (const [fm, code] of answers) {
    const o = await scene({ mode: { focusPin: fm } });
    seen.push([fm, o.res && o.res.ok, o.dom.pw === SECRET, lastInert(o), o.said.join(), o.pins.length, insertsOf(o)]);
  }
  ok(seen.every(([, good, typed, inert, said, n, ins], i) => good === true && typed && inert >= 1 && said === answers[i][1] && n === 1 && ins === 1), `each of the ${answers.length} answers (six refusals, an unknown method, no answer, another shape): the same fill types by today's road with its writes, EXACTLY ONE insert (never two), and ONE word is said, the code only`, seen);
  const red = await scene({ mode: { focusPin: 'no_such_target' }, mod: lfMutant("      const prep2 = await evalInWorld(send, ctxId, armAndPrepareTargetExpr(slot, secret, frameRoad === 'tab-process'), { awaitPromise: true });", '      const prep2 = { ok: true };', 'no-fallback') });
  ok(red.res && red.res.ok === true && lastInert(red) === 0, 'RED control: a fill that types under a refused pin without re-arming types with nothing protecting it (the leg above bites)', { inert: lastInert(red) });
}

// ═══ §5b THE LEASE's AGE AT THE INSERT (r7375 (1)) ═══════════════════════
console.log('§5b the lease\'s age at the insert: past the lease less its margin the pin is «not ok» — let go first, today\'s road whole');
{
  const aged = async ({ jump, ttlAnswer = null, mod = LF }) => { let t = 5e6; return scene({ mod, now: () => t, afterTake: () => { t += jump; }, mode: ttlAnswer ? { pinTtlAnswer: ttlAnswer } : {} }); };   // a held clock: the stall lands between the take's answer and the insert
  const relBeforeIns = (o) => { const r = o.sent.findIndex(([m, p]) => m === ENG.VAULT_FOCUS_PIN_COMMAND && p && p.pinned === false), i = o.sent.findIndex(([m]) => m === 'Input.insertText'); return r >= 0 && i > r; };
  const old = await aged({ jump: 2000 }), young = await aged({ jump: 1999 }), short = await aged({ jump: 500, ttlAnswer: 1500 });
  ok(old.res && old.res.ok === true && old.dom.pw === SECRET && old.said.join() === 'pin_aged' && old.pins.length === 2 && relBeforeIns(old) && old.held === null && lastInert(old) >= 1 && insertsOf(old) === 1,
    'a lease 2 000 ms old at the insert (3 000 less the 1 000 margin): let go by its lease BEFORE the insert, today\'s road whole (its writes stand at the insert), said pin_aged, ONE insert, the value typed and read back', { res: old.res && old.res.ok, said: old.said, inert: lastInert(old), pins: old.pins.length, inserts: insertsOf(old) });
  ok(young.res && young.res.ok === true && young.said.length === 0 && lastInert(young) === 0 && young.pins.length === 2 && !relBeforeIns(young), '1 999 ms: still the pin — nothing inert at the insert, the release after it', { said: young.said, inert: lastInert(young) });
  ok(short.res && short.res.ok === true && short.said.join() === 'pin_aged' && lastInert(short) >= 1, 'a kernel that answers a SHORTER ttl (1 500 ms) ages the lease by its own: 500 ms is past 1 500 less the margin', { said: short.said, inert: lastInert(short) });
  const red = await aged({ jump: 2500, mod: lfMutant('    if (lease && pinNow() >= leaseEnds - PIN_MARGIN_MS) {', '    if (false) {', 'no-age-check') });
  ok(red.res && red.res.ok === true && lastInert(red) === 0 && red.said.length === 0, 'RED control: a fill that never ages its lease types under a 2 500 ms old one with nothing written to protect it (the leg above bites)', { said: red.said, inert: lastInert(red) });
}

// ═══ §5c THE LEASE's CLOCK NEVER GOES BACK (r7432) ════════════════════════
console.log('§5c the lease is aged on the clock that never goes back (a length, not an hour)');
{
  // the fill's own default clock, held through the monotonic clock it reads (performance.now) while the wall clock is SET BACK an hour
  const heldMono = async (mod) => {
    const realPerf = performance.now, realDate = Date.now; let t = 7e6;
    performance.now = () => t;
    try { return await scene({ mod, afterTake: () => { t += 2000; const back = realDate() - 3600e3; Date.now = () => back; } }); }
    finally { performance.now = realPerf; Date.now = realDate; }
  };
  const o = await heldMono(LF);
  ok(o.res && o.res.ok === true && o.said.join() === 'pin_aged' && lastInert(o) >= 1 && insertsOf(o) === 1, 'a stall of 2 000 ms on the monotonic clock while the wall clock is set back an hour: the lease is AGED (let go, today\'s road whole, pin_aged, one insert)', { said: o.said, inert: lastInert(o) });
  const red = await heldMono(lfMutant('  pinNow = () => performance.now(),', '  pinNow = () => Date.now(),', 'wall-clock-age'));
  ok(red.res && red.res.ok === true && red.said.length === 0 && lastInert(red) === 0, 'RED control: a lease aged on the wall clock looks YOUNG when that clock is set back — the insert under it with nothing written (the leg above bites)', { said: red.said, inert: lastInert(red) });
}

// ═══ §6 (d) focus_moved ═══════════════════════════════════════════════════
console.log('§6 (d) focus_moved: nothing was typed, the wipe, never a second insert');
{
  const run = async (mod) => { const o = await scene({ mode: { insertFocusMoved: true }, mod }); return { ...o, inserts: methods(o).filter((m) => m === 'Input.insertText').length }; };
  const o = await run();
  ok(o.res && o.res.ok === false && o.res.code === 'login_form_changed' && /focus moved away from the target element before anything landed — nothing was typed/.test(o.res.error) && !/wiped and refused/.test(o.res.error) && o.res.insUncertain === false && o.dom.pw === '' && o.inserts === 1 && o.held === null,
    'the insert answered focus_moved: the release\'s own moved-focus refusal, certain nothing was typed, the field wiped, exactly ONE insert, the pin let go', { res: o.res, inserts: o.inserts, pw: o.dom.pw });
  const red = await run(lfMutant("    if (ins && ins.error && String(ins.error.message || '') === 'focus_moved') {", "    if (ins && ins.error && String(ins.error.message || '') === 'focus_moved' && (await send('Input.insertText', { text: 'again' }), false)) {", 'types-again'));
  ok(red.inserts === 2, 'RED control: a fill that types again after focus_moved sends a second insert (the leg above bites)', { inserts: red.inserts });
}

// ═══ §6c THE PAGE TOOK THE INSERT's DATA, then the pin said focus_moved (B-33da, 主开发 r8457) ═══════
console.log('§6c the page took the insert\'s data in its beforeinput, then the kernel said focus_moved: the value reached the page — never «nothing typed»');
{
  // the kernel's box row 2368: the six-box widget took the code from the beforeinput, wrote its boxes and moved the focus; the pin answered
  // focus_moved and the fill wiped what the page held and refused. The WITNESS (trusted input seen) sends the fill on to the truth after
  // the insert: here the field holds the value — «filled», nothing wiped. RED: the witness's read cut — the release's moved-focus
  // refusal, the value wiped. The page's own focus thief (§6 (d): no event) keeps the release's refusal
  const run = async (mod) => { const o = await scene({ mode: { insertTakenThenMoved: true }, mod }); return { ...o, inserts: methods(o).filter((m) => m === 'Input.insertText').length }; };
  const o = await run();
  ok(o.res && o.res.ok === true && o.dom.pw === SECRET && o.inserts === 1 && o.held === null,
    'the page took the insert\'s data (a trusted beforeinput), then the pin answered focus_moved: the witness saw it — the truth after the insert: the field holds the value, «filled», nothing wiped, ONE insert, the pin let go', { res: o.res, inserts: o.inserts, pwHolds: o.dom.pw === SECRET });
  const red = await run(lfMutant('      try { saw = await evalInWorld(send, ctxId, WITNESS_SAW_EXPR); } catch { saw = null; }', '      saw = false;', 'witness-unread'));
  ok(red.res && red.res.ok === false && /focus moved away from the target element before anything landed — nothing was typed/.test(red.res.error || '') && red.dom.pw === '',
    'RED control: the witness unread on the pin\'s focus_moved — «nothing was typed» while the page held the value, and the value wiped (the leg above bites)', red.res && { error: red.res.error, pw: red.dom.pw });
}

// ═══ §6d THE MEASURED SHAPE: the page took the data AND MOVED THE FOCUS off the target (B-33da, 主开发 r8470) ═══════
console.log('§6d the page took the insert\'s data and moved the focus away: a single field ends cautious (never «filled»); the six-box group is judged «filled»');
{
  // (1) ONE field: the page writes what it took into the pinned field and moves the focus to another — the witness saw input, so the truth
  // after the insert: the field is not the focused one, so the verified refusal (wiped, its receipt) or «typed, not confirmed» — never «filled»
  const one = async (mod) => scene({ mode: { insertTakenThenMoved: { focusTo: 'user' } }, mod });
  const o1 = await one();
  ok(o1.res && o1.res.ok === false && (o1.res.code === 'login_fill_unconfirmed' || (o1.res.code === 'login_form_changed' && o1.res.wipedVerified === true)) && !/nothing was typed/.test(o1.res.error || ''),
    'ONE field, the focus moved off it after the page took the data: the verified refusal with its receipt or «typed, not confirmed» — never «filled», never «nothing was typed»', o1.res && { ok: o1.res.ok, code: o1.res.code, wipedVerified: o1.res.wipedVerified, error: o1.res.error });
  const r1 = await one(lfMutant('      try { saw = await evalInWorld(send, ctxId, WITNESS_SAW_EXPR); } catch { saw = null; }', '      saw = false;', 'witness-unread-one'));
  ok(r1.res && r1.res.ok === false && /before anything landed — nothing was typed/.test(r1.res.error || '') && !r1.res.wipedVerified,
    'RED control: the witness unread — «nothing was typed» and no receipt, while the page held the value (the leg above bites)', r1.res && { code: r1.res.code, error: r1.res.error });
  // (2) THE SIX-BOX GROUP (row 2368's page): six boxes of one character in one form, the first with the one-time-code hint; the page spreads
  // the code from the pinned first box and moves the focus to the sixth — the group's judge after the event: «filled», the boxes hold it
  const CODE6 = '482913';
  const BOXES = Array.from({ length: 6 }, (_, i) => ({ id: `b${i}`, tag: 'input', type: 'tel', name: `Digit ${i + 1}`, maxLength: 1, form: true, ...(i === 0 ? { autocomplete: 'one-time-code' } : {}), backendNodeId: 801 + i }));
  const six = async (mod) => scene({ mode: { insertTakenThenMoved: { spread: true, focusTo: 'b5' } }, mod, elements: BOXES, target: '#b0', slot: 'otp', value: CODE6 });
  const boxesOf = (o) => BOXES.map((b) => o.dom[b.id] || '').join('');
  const o2 = await six();
  ok(o2.res && o2.res.ok === true && boxesOf(o2) === CODE6 && insertsOf(o2) === 1 && o2.held === null,
    'THE SIX-BOX GROUP: the page spread the code from the pinned first box and moved the focus to the sixth — the group judged after the event: «filled», the boxes hold the code, ONE insert, the pin let go', { res: o2.res && { ok: o2.res.ok, code: o2.res.code, why: o2.res.why }, boxes: boxesOf(o2) });
  const r2 = await six(lfMutant('      try { saw = await evalInWorld(send, ctxId, WITNESS_SAW_EXPR); } catch { saw = null; }', '      saw = false;', 'witness-unread-six'));
  ok(r2.res && r2.res.ok === false && /nothing was typed/.test(r2.res.error || '') && boxesOf(r2) === '',
    'RED control: the witness unread — the six boxes wiped and «nothing was typed» while the page had the code (row 2368 as it read) (the leg above bites)', r2.res && { error: r2.res.error, boxes: boxesOf(r2) });
}

// ═══ §6b A PIN THIS HUB MAY HAVE LEFT STANDING (r7375 (2)) ════════════════
console.log('§6b a take TAKEN but never answered: its own fill lands; a later fill into another node waits the bound once, then today\'s road');
{
  // the contract: while a pin stands, an insert on that tab lands IN THAT NODE OR NOWHERE (focus_moved). The take named this fill's own
  // node, so today's insert into it lands; a LATER fill into another node is refused already_pinned — it waits out the bound once
  const late = async (mod = LF) => {
    let off = 0; const clock = () => Date.now() + off;   // the hub's and the kernel's clock, held: the second fill starts 250 ms before the kernel lets the pin go
    return scene({ mod, now: clock, takeMs: 60, mode: { focusPin: 'takenLate', pinClock: clock, lateReceiptMs: 900 },
      second: { target: '#user', slot: 'user', value: 'someone', secret: false, before: (fk) => { fk.setMode({ focusPin: 'ok' }); off = fk.pinUntil() - 250 - Date.now(); } } });
  };
  const o = await late();
  ok(o.res && o.res.ok === true && o.dom.pw === SECRET && o.said[0] === 'pin_unanswered' && o.snaps.length === 2 && o.snaps[0].inert >= 1,
    'the first fill: its take TAKEN but never answered — today\'s road whole, and its insert into the very node the pin names LANDS', { res: o.res && o.res.ok, said: o.said, snaps: o.snaps });
  ok(o.res2 && o.res2.ok === true && o.dom.user === 'someone' && o.said.join() === 'pin_unanswered,already_pinned' && o.snaps[1].inert >= 1,
    'the later fill into ANOTHER node: refused already_pinned, the bound waited out ONCE, today\'s road whole — its insert lands', { res2: o.res2 && { ok: o.res2.ok, code: o.res2.code }, said: o.said, user: o.dom.user });
  const red = await late(lfMutant('        if (wait > 0) await new Promise((r) => setTimeout(r, wait));\n', '', 'no-wait'));
  ok(red.res2 && red.res2.ok === false && /focus moved away from the target element before anything landed/.test(red.res2.error || '') && red.dom.user === '',
    'RED control: without the wait the later fill types by today\'s road into a node the standing pin does not name — focus_moved, nothing typed (the leg above bites)', { res2: red.res2 && { ok: red.res2.ok, error: red.res2.error }, user: red.dom.user });
  // the moved-focus words with NO lease known: the take got no answer, the kernel refuses today's insert by its word
  const mv = async (mod = LF) => { const x = await scene({ mod, takeMs: 60, mode: { focusPin: 'timeout', insertFocusMoved: true } }); return { ...x, inserts: insertsOf(x) }; };
  const m1 = await mv();
  ok(m1.res && m1.res.ok === false && /focus moved away from the target element before anything landed/.test(m1.res.error) && m1.res.insUncertain === false && m1.dom.pw === '' && m1.inserts === 1 && m1.said.join() === 'pin_unanswered',
    'a take that got no answer, then today\'s insert answered focus_moved: the moved-focus refusal (certain nothing was typed), the wipe, ONE insert', { res: m1.res, inserts: m1.inserts, said: m1.said });
  const m2 = await mv(lfMutant("    if (ins && ins.error && String(ins.error.message || '') === 'focus_moved') {", "    if (lease && ins && ins.error && String(ins.error.message || '') === 'focus_moved') {", 'moved-lease-only'));
  ok(m2.res && m2.res.ok === false && !/focus moved away/.test(m2.res.error || ''), 'RED control: the branch read only under a known lease says «browser rejected typing» for the kernel\'s own word (the leg above bites)', m2.res && m2.res.error);
}

// ═══ §7 (e) EVERY EXIT LETS THE PIN GO ════════════════════════════════════
console.log('§7 (e) every exit after the take lets the pin go');
{
  const refusing = (info) => (info && info.stage === 'before-insert' ? { ok: false, code: 'login_phishing', error: 'moved' } : { ok: true });
  const throwing = (info) => { if (info && info.stage === 'before-insert') throw new Error('a guard that throws'); return { ok: true }; };
  const run = async (mod) => ({ refused: await scene({ guard: refusing, mod }), thrown: await scene({ guard: throwing, mod }), relFails: await scene({ mode: { pinReleaseFails: true }, mod }) });
  const r = await run();
  ok(r.refused.res && r.refused.res.ok === false && r.refused.held === null && r.refused.pins.length === 2 && r.thrown.threw && r.thrown.held === null && r.thrown.pins.length === 2,
    'a guard refusing after the take, and a guard that throws: the pin let go by its lease in the finally', { refused: r.refused.pins, thrown: r.thrown.pins, threw: r.thrown.threw });
  ok(r.relFails.res && r.relFails.res.ok === true && r.relFails.said.join() === 'pin_failed' && r.relFails.held !== null, 'a release that fails is said by its code and nothing more (the kernel\'s own clock lets that pin go); the fill\'s answer is unchanged', { said: r.relFails.said });
  const red = await run(lfMutant('    if (lease) {   // THE PIN IS ALWAYS LET GO', '    if (lease && false) {   // THE PIN IS ALWAYS LET GO', 'no-release'));
  ok(red.refused.held !== null && red.thrown.held !== null, 'RED control: a fill that does not let the pin go leaves it standing on a refused and a thrown exit (the leg above bites)');
}

// ═══ §8 (f) THE STORED VALUE ══════════════════════════════════════════════
console.log('§8 (f) the stored value is in no pin call, no word said, no method but the insert');
{
  const throwing = (info) => { if (info && info.stage === 'before-insert') throw new Error('a guard that throws'); return { ok: true }; };
  const exits = { refused: await scene({ mode: { focusPin: 'already_pinned' } }), pinned: await scene({}), moved: await scene({ mode: { insertFocusMoved: true } }), thrown: await scene({ guard: throwing }), relFails: await scene({ mode: { pinReleaseFails: true } }) };
  { let t = 5e6; exits.aged = await scene({ now: () => t, afterTake: () => { t += 2000; } }); }
  const leak = Object.entries(exits).map(([k, x]) => ({ k, pins: JSON.stringify(x.pins).includes(SECRET), said: JSON.stringify(x.said).includes(SECRET), sent: JSON.stringify(x.sent.filter(([m]) => m !== 'Input.insertText')).includes(SECRET), answer: JSON.stringify(x.res || null).includes(SECRET) || String(x.threw || '').includes(SECRET) }));
  ok(leak.every((l) => !l.pins && !l.said && !l.sent && !l.answer) && exits.thrown.threw && exits.moved.res && exits.moved.res.ok === false,
    'on six exits (refused, pinned, focus_moved, a thrown guard, a failed release, an aged lease) the value is in no pin call, no word said, no method\'s parameters but the one insert\'s, and not in the fill\'s own answer or error', leak.filter((l) => l.pins || l.said || l.sent || l.answer));
}

// ═══ §9 THE GATE, THE RECORD, THE DEVICE AGENT ════════════════════════════
console.log('§9 the seam\'s gate in the dialogs, the keeper\'s one boolean, the device agent\'s closure');
{
  const bd = fs.readFileSync(path.join(REPO, 'src/server/browser-dialogs.js'), 'utf8'), kp = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
  ok(bd.includes("if (!rec || !rec.browserChoice || rec.browserChoice.vaultFocusPin !== true) return null;") && bd.includes('      focusPin: focusPinSeam(w, pid),') && (bd.match(/focusPinSeam\(/g) || []).length === 3,
    'the dialogs hand the fill a seam ONLY when this browser\'s launch recorded the word (rec.browserChoice.vaultFocusPin true); one call site, and the accessor the leg below drives');
  ok(kp.includes('...(engine.vaultFocusPin === true ? { vaultFocusPin: true } : {})') && kp.includes('...(be && be.engine && be.engine.vaultFocusPin === true ? { vaultFocusPin: true } : {})') && (kp.match(/vaultFocusPin/g) || []).length === 4,
    'the keeper records the one boolean at the launch, from that launch\'s probe fact only (its one hunk)');
  const agentd = fs.readFileSync(path.join(REPO, 'src/agentd/agentd.js'), 'utf8'), serve = fs.readFileSync(path.join(REPO, 'src/browser-serve.js'), 'utf8');
  ok(!/browser-login-fill|browser-dialogs/.test(agentd) && !/browser-login-fill|browser-dialogs/.test(serve), 'the device agent\'s bundle (src/agentd/agentd.js and its browser-serve) names neither the fill nor the dialogs: the pin is the hub\'s alone');
  // r7375 (3): THE REAL SEAM, driven once — the dialogs armed over a stand-in browser that answers the kernel's command as it spells it
  const BD_REL = 'src/server/browser-dialogs.js', BD_SRC = bd;
  const seamLeg = async (BDmod) => {
    const { WebSocketServer } = require(path.join(REPO, 'node_modules/ws'));
    const cmds = [], logs = []; let choice = { vaultFocusPin: true };
    const wss = new WebSocketServer({ port: 0, host: '127.0.0.1' }); await new Promise((r) => wss.once('listening', r));
    wss.on('connection', (sock) => sock.on('message', (raw) => {
      let m; try { m = JSON.parse(String(raw)); } catch { return; }
      const p = m.params || {}; const re = (result) => { try { sock.send(JSON.stringify({ id: m.id, result })); } catch { /* closed */ } };
      if (m.method === ENG.VAULT_FOCUS_PIN_COMMAND) { cmds.push({ session: m.sessionId || null, keys: Object.keys(p).sort().join(','), p }); return re(p.pinned ? { ok: true, pinned: true, targetId: p.targetId, leaseId: 'lease-seam-1', ttlMs: p.ttlMs } : { ok: true, pinned: false, leaseId: p.leaseId }); }
      if (m.method === 'Target.getTargets') return re({ targetInfos: [{ targetId: 'A'.repeat(32), type: 'page', title: '', url: 'https://shop.example.test/', attached: false }] });
      if (m.method === 'Target.attachToTarget') return re({ sessionId: 'S' + p.targetId });
      return re({});
    }));
    const PID = 'bp-0000f0c5';
    const D = BDmod.create({ keeper: { cdpEndpointFor: async () => ({ ok: true, url: `ws://127.0.0.1:${wss.address().port}/devtools/browser/stand-in` }), holdsDialogsFor: () => true, browserOf: () => ({ browserChoice: choice }) },
      log: { log() { }, info() { }, error() { }, warn: (x) => logs.push(String(x)) }, leaseCountOf: () => 1, tabsOf: () => [], callTimeoutMs: 1000 });
    try {
      await D.arm(PID, { budgetMs: 3000 });
      const opened = await until(() => !!D.paintFacts(PID), 3000);
      const seam = D.focusPinSeamFor(PID);
      const take = seam ? await seam.take({ pinned: true, targetId: 'A'.repeat(32), backendNodeId: 702, ttlMs: 3000 }) : null;
      const rel = seam ? await seam.release('lease-seam-1') : null;
      if (seam) seam.journalCode('pin_failed; Vfp#x 9');
      const gate = [];
      for (const c of [{ vaultFocusPin: 'true' }, { vaultFocusPin: 1 }, {}]) { choice = c; gate.push(D.focusPinSeamFor(PID)); }
      return { opened, seam: !!seam, take, rel, cmds, logs, gate };
    } finally { try { D.shutdown(); } catch { /* */ } for (const c of wss.clients) c.terminate(); await new Promise((r) => wss.close(() => r())); }
  };
  const BD = require(path.join(REPO, BD_REL));
  const sl = await seamLeg(BD);
  ok(sl.seam && sl.take && sl.take.ok === true && sl.take.leaseId === 'lease-seam-1' && sl.take.ttlMs === 3000 && sl.rel && sl.rel.ok === true && sl.cmds.length === 2 && sl.cmds.every((c) => c.session === null)
    && sl.cmds[0].keys === 'backendNodeId,pinned,targetId,ttlMs' && sl.cmds[1].keys === 'leaseId,pinned' && sl.cmds[1].p.leaseId === 'lease-seam-1' && sl.gate.every((g) => g === null)
    && sl.logs.some((l) => l.endsWith('the vault\'s focus pin: pin_failedfpx')) && !sl.logs.filter((l) => /focus pin/.test(l)).some((l) => /[#;]|Vfp/.test(l)),
    'THE REAL SEAM (the dialogs armed over a stand-in browser): the take and the release ride the browser\'s OWN connection with EXACTLY their keys, each answer judged; the journal word scrubbed to its letters; no seam for a word, a number or no word', { opened: sl.opened, take: sl.take, rel: sl.rel, cmds: sl.cmds.map((c) => [c.session, c.keys]), logs: sl.logs.filter((l) => /focus pin/.test(l)), gate: sl.gate.map((g) => g === null) });
  const slRed = await seamLeg(M.load(BD_REL, anchored(BD_SRC, ".replace(/[^a-z_]/g, '').slice(0, 40)}`); } catch { /* */ } },   // a code word only", ".slice(0, 40)}`); } catch { /* */ } },   // a code word only", 'journal-unscrubbed'), 'journal-unscrubbed'));
  ok(slRed.logs.some((l) => /Vfp#x/.test(l)), 'RED control: a seam that journals the word unscrubbed writes what it was handed (the leg above bites)', slRed.logs.filter((l) => /focus pin/.test(l)));
}

// ═══ §10 THE REAL-KERNEL ROW's FAST TWIN (主开发 r7403 (2)) ════════════════
console.log('§10 the real-kernel row\'s fast twin: its premises read in the page\'s bytes, its setup walked on the stand-in');
{
  const KS = await import('./lib/focus-pin-kernel-setup.mjs');
  const PAGE = fs.readFileSync(path.join(REPO, 'scripts/fixtures/vault-focus-pin-fixture.html'), 'utf8');
  const pr = KS.pagePremises(PAGE);
  ok(pr.read.length >= 4 && pr.fields.length === 0 && pr.ids.length === 0, `the row's premises in the kernel side's page: every counter its counts read (${pr.read.join(', ')}) is one the page declares, every id its legs act on is in the page`, pr);
  const prRed = KS.pagePremises(PAGE.replace('domMutations: 0', 'domMutationsX: 0').replace('id="i1"', 'id="iX"'));
  ok(prRed.fields.includes('domMutations') && prRed.ids.includes('i1'), 'RED control: a page without a field the counts read, or an id a leg acts on, is red HERE, in the lane\'s gate', prRed);
  const KORIGIN = 'https://shop.example.test';
  const walk = async ({ seamKind, mode = {}, act = null }) => {
    const fk = await startFakeKernel({ firstUrl: KORIGIN + '/', mode });
    try {
      const tid = fk.targets()[0].targetId;
      fk.setDom(tid, { url: KORIGIN + '/', elements: [{ id: 'i1', tag: 'input', type: 'text', name: 'short', backendNodeId: 801 }, { id: 'pw1', tag: 'input', type: 'password', name: 'vault-pw', backendNodeId: 802 }] });
      const ws = new WebSocket(fk.wsUrl);
      await new Promise((r) => ws.once('open', r));
      let idSeq = 0, sid = null; const pending = new Map(), order = [];
      ws.on('message', (raw) => { const m = JSON.parse(String(raw)); if (m.method === 'Target.attachedToTarget') sid = m.params.sessionId; if (m.id && pending.has(m.id)) { const fn = pending.get(m.id); pending.delete(m.id); fn(m); } });
      const send = (method, params = {}, sessionId = undefined) => new Promise((resolve) => { const id = ++idSeq; pending.set(id, resolve); order.push(method === 'Runtime.evaluate' && params && params.expression === act ? 'the page\'s act' : method); ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) })); });
      await send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: true });
      await until(() => sid);
      const said = [];
      const seam = seamKind === 'pin' ? KS.seamOver((m, p, s) => bounded(send(m, p, s), 400), ENG, said) : seamKind === 'none' ? KS.noPinSeam(said) : null;
      const r = await LF.fillVaultElement(KS.fillOptions({ send, sid, targetId: tid, origin: KORIGIN, value: SECRET, seam, guard: act ? KS.actAt(send, sid, act) : null }));
      ws.close();
      return { r, said, order, pins: fk.pinCalls(), snaps: fk.insertSnaps(), dom: fk.readDomValues(tid) };
    } finally { try { LF.clearAllFilledSecrets?.(); } catch { } try { LF.forgetPinsMayStand?.(); } catch { } await fk.close(); }
  };
  const ACT = 'document.getElementById("i1").focus()';
  const a = await walk({ seamKind: 'pin', act: ACT });
  const at = (x) => a.order.indexOf(x);
  ok(a.r && a.r.ok === true && a.dom.pw1 === SECRET && a.said.length === 0 && a.pins.length === 2 && a.pins[0].backendNodeId === 802 && a.pins[0].ttlMs === 3000 && at(ENG.VAULT_FOCUS_PIN_COMMAND) >= 0 && at(ENG.VAULT_FOCUS_PIN_COMMAND) < at('the page\'s act') && at('the page\'s act') < at('Input.insertText'),
    'the row\'s setup on the stand-in: its seam takes the pin on #pw1 (the page\'s field) with 3 000 ms, its page act is sent AFTER the take and BEFORE the insert on the page\'s session, the fill answers the fields the row reads (ok, the value read back, no word said)', { ok: a.r && a.r.ok, said: a.said, order: a.order.filter((m) => /VibeSpace|act|insertText/.test(m)) });
  const n = await walk({ seamKind: 'none' });
  ok(n.r && n.r.ok === true && n.pins.length === 0 && n.snaps.length === 1 && n.snaps[0].inert === 0, 'its red controls\' seam (ok without asking the kernel): NOT ONE pin call, and the pinned arming with nothing inert at the insert', { pins: n.pins.length, snaps: n.snaps });
  const mv = await walk({ seamKind: 'pin', mode: { insertFocusMoved: true } });
  ok(mv.r && mv.r.ok === false && mv.r.code === 'login_form_changed' && /focus moved away/.test(mv.r.error || '') && mv.r.insUncertain === false, 'the fields its moved-focus and type-switch legs read are the fill\'s answer to a kernel\'s focus_moved: ok false, login_form_changed, the moved-focus words, certain', mv.r && { ok: mv.r.ok, code: mv.r.code, error: mv.r.error, insUncertain: mv.r.insUncertain });
}

// ── §11 主开发 r10301 / r10302 (row B-f72e, lane lg-vault-file): THE NODE A STORED VALUE IS TYPED INTO IS THE NODE THE REF NAMES ──
console.log('§11 row B-f72e: the node a stored value is typed into is the node the ref names — read back before a byte is typed; an unnamed or generic part, or a read-back that differs, refused by name');
/** ONE fill by a ref on a fresh stand-in kernel: the lookup first (resolveSnapshotRef, its own short socket), then fillVaultElement with
 *  the entry it found (or the entry given) — the scene's sends, the page's values, how many inserts, whether the node was ever bound */
async function refScene({ elements, parsedRef = null, entry = null, slot = 'user', secret = false, value = 'vfp-user-' + crypto.randomBytes(3).toString('hex'), mod = LF, confirmSpec = true }) {
  const fk = await startFakeKernel({ firstUrl: URL0, mode: {} });
  const sent = [];
  try {
    const tid = fk.targets()[0].targetId;
    fk.setDom(tid, { url: URL0, elements });
    let rr = null, opened = null;
    if (parsedRef) rr = await mod.resolveSnapshotRef({ wsUrl: fk.wsUrl, WebSocketImpl: WebSocket, targetId: tid, parsedRef, confirmSpec, onClosed: (x) => { opened = !(x && x.opened === false); } });   // confirmSpec: the fill road's word (the dialogs fill hands it), the cover read's none
    const refEntry = entry || (rr && rr.ok ? rr.entry : null);
    let res = null;
    if (refEntry) {
      const ws = new WebSocket(fk.wsUrl);
      await new Promise((r) => ws.once('open', r));
      let idSeq = 0, sid = null;
      const pending = new Map();
      ws.on('message', (raw) => { const m = JSON.parse(String(raw)); if (m.method === 'Target.attachedToTarget') sid = m.params.sessionId; if (m.id && pending.has(m.id)) { const fn = pending.get(m.id); pending.delete(m.id); fn(m); } });
      const sendCdp = (method, params = {}, sessionId = undefined) => new Promise((resolve) => { const id = ++idSeq; pending.set(id, resolve); sent.push([method, params]); ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) })); });
      await sendCdp('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: true });
      await until(() => sid);
      try { res = await mod.fillVaultElement({ call: (m, p) => sendCdp(m, p, sid), browserCall: (m, p) => sendCdp(m, p), targetId: tid, trackedUrl: URL0, origin: ORIGIN, target: (parsedRef && parsedRef.ref) || '@e9', refEntry, slot, value, secret }); } catch (e) { res = { threw: String(e && e.message) }; }
      ws.close();
    }
    const inserts = sent.filter(([m]) => m === 'Input.insertText').length, bound = sent.some(([m]) => m === 'DOM.resolveNode');
    const leaked = sent.some(([m, p]) => m !== 'Input.insertText' && JSON.stringify(p || {}).includes(value));
    return { rr, opened, res, sent, value, inserts, bound, leaked, dom: fk.readDomValues(tid) };
  } finally { try { mod.clearAllFilledSecrets?.(); } catch { } await fk.close(); }
}
// THE RELEASE's LINES (314efd39f): a copy without the spec's verdict in the lookup and without the read-back in the fill — each leg's red
const RELEASE_LINES = M.load(LF_REL, anchored(anchored(LF_SRC,
  "  if (confirmSpec) { const specV = refSpecVerdict(parsedRef, key); if (!specV.ok) { unopened(); return specV; } }   // 主开发 r10302 / r10331 (row B-f72e): the FILL road only — no name, or the generic role, refused before any read\n", '', 'no spec verdict'),
  "    const rb = await readBackRef(send, refEntry.backendNodeId, refEntry.spec, targetStr);\n    if (!rb.ok) return { ok: false, code: rb.code, why: rb.why, error: rb.error };\n", '', 'no read-back'), 'release-ref-lines');
{
  // PURE: which specs may ever be confirmed
  const v = (s) => LF.refSpecVerdict(s, '@e1');
  ok(v({ role: 'generic', name: 'An editor' }).why === 'generic' && v({ role: 'textbox', name: ' ' }).why === 'unnamed' && v({ name: 'x' }).why === 'no_spec' && v(null).why === 'no_spec' && v({ role: 'textbox', name: 'Email' }).ok === true && LF.REF_UNCONFIRMED === 'login_ref_unconfirmed',
    'the spec\'s verdict: the generic role, no name (spaces only), no role at all — each refused by its why; a named part of a role passes', { g: v({ role: 'generic', name: 'x' }), u: v({ role: 'textbox', name: '' }) });
  // (4a) THE MEASURED SHAPE (unit 2e's measure (a), 71fd5e3ce): a plain block, a chat box and an editor, all of the generic role, unnamed;
  // the page's list counts its interactive parts only, so the editor is ITS second unnamed generic part (nth 1); the lookup counts all three
  const MEASURED = [{ id: 'plain', tag: 'div', role: 'generic', name: '', backendNodeId: 901 }, { id: 'chat', tag: 'div', role: 'generic', name: '', contentEditable: true, backendNodeId: 902 }, { id: 'editor', tag: 'div', role: 'generic', name: '', contentEditable: true, backendNodeId: 903 }];
  const SPEC_A = { ref: '@e2', role: 'generic', name: '', nth: 1 };
  const a = await refScene({ elements: MEASURED, parsedRef: SPEC_A });
  ok(!!a.rr && a.rr.ok === false && a.rr.code === 'login_ref_unconfirmed' && a.rr.why === 'generic' && a.opened === false && !a.res && a.inserts === 0 && a.dom.chat === '' && a.dom.editor === '' && a.dom.plain === '' && /CSS selector/.test(a.rr.error) && /nothing was typed/.test(a.rr.error),
    '(4a) the measured page — a ref to an unnamed editable region of the generic role: REFUSED by name (login_ref_unconfirmed, generic) before any socket, its recipe said (a CSS selector); NOTHING typed into any node of the page', { rr: a.rr, dom: a.dom });
  const ar = await refScene({ elements: MEASURED, parsedRef: SPEC_A, mod: RELEASE_LINES });
  ok(!!ar.rr && ar.rr.ok === true && ar.rr.entry.backendNodeId === 902 && ar.inserts === 1 && ar.dom.chat === ar.value && ar.dom.editor === '',
    '(4a) RED — the release\'s lines: the lookup hands back the CHAT box (another node) and the login name is typed THERE, standing visible; the editor the ref named is empty', { entry: ar.rr && ar.rr.entry, dom: ar.dom });
  // (4b) A READ-BACK THAT DIFFERS, planted: the list and the query read «Email», the node's own accessibility node reads another part
  const PLANTED = [{ id: 'email', tag: 'input', type: 'text', name: 'Email', backendNodeId: 911, axReadBack: { role: 'textbox', name: 'Search the site' } }];
  const SPEC_B = { ref: '@e1', role: 'textbox', name: 'Email', nth: 0 };
  const b = await refScene({ elements: PLANTED, parsedRef: SPEC_B });
  ok(!!b.rr && b.rr.ok === true && !!b.res && b.res.ok === false && b.res.code === 'login_ref_unconfirmed' && b.res.why === 'differs' && b.inserts === 0 && !b.bound && b.dom.email === '' && b.sent.some(([m]) => m === 'Accessibility.getPartialAXTree'),
    '(4b) a read-back that differs from the list (planted): REFUSED by name (differs) — the node never bound, nothing focused, nothing typed', { res: b.res });
  const br = await refScene({ elements: PLANTED, parsedRef: SPEC_B, mod: RELEASE_LINES });
  ok(!!br.res && br.res.ok === true && br.inserts === 1 && br.dom.email === br.value, '(4b) RED — the release\'s lines type into the node whatever it reads as now', { res: br.res && br.res.ok });
  // (4c) A PART THAT LOSES ITS NAME BETWEEN THE LIST AND THE FILL: the list and the lookup read «One-time code», the node's own reads none
  const RENAMED = [{ id: 'code', tag: 'input', type: 'text', name: 'One-time code', backendNodeId: 921, axReadBack: { role: 'textbox', name: '' } }];
  const SPEC_C = { ref: '@e1', role: 'textbox', name: 'One-time code', nth: 0 };
  const c = await refScene({ elements: RENAMED, parsedRef: SPEC_C, slot: 'otp', secret: true, value: '402913' });
  ok(!!c.res && c.res.ok === false && c.res.code === 'login_ref_unconfirmed' && c.res.why === 'differs' && c.inserts === 0 && !c.bound && c.dom.code === '' && !c.leaked,
    '(4c) a part that lost its name between the list and the fill: REFUSED by name — nothing typed, the code in no call', { res: c.res });
  const cr = await refScene({ elements: RENAMED, parsedRef: SPEC_C, slot: 'otp', secret: true, value: '402913', mod: RELEASE_LINES });
  ok(!!cr.res && cr.inserts === 1 && cr.dom.code === '402913', '(4c) RED — the release\'s lines type the code into the part that lost its name', { res: cr.res && cr.res.ok });
  // (3) WHAT DOES NOT CHANGE, pinned: a named field fills as today (its after-check passes); the pair of two fields of ONE name by their
  // order; an unnamed field is now refused; the sign-in word slot's own type check stands beside the read-back; no byte of the value
  // in any call but the insert's own text
  const n = await refScene({ elements: [{ id: 'user', tag: 'input', type: 'text', name: 'Username', backendNodeId: 931 }], parsedRef: { ref: '@e1', role: 'textbox', name: 'Username', nth: 0 } });
  ok(!!n.res && n.res.ok === true && n.inserts === 1 && n.dom.user === n.value && !n.leaked && n.sent.some(([m]) => m === 'Accessibility.getPartialAXTree'), '(3) a NAMED field fills as today — read back, typed once, its value only in the insert', { res: n.res && n.res.ok });
  const PAIR = [{ id: 'n1', tag: 'input', type: 'text', name: 'Name', backendNodeId: 941 }, { id: 'n2', tag: 'input', type: 'text', name: 'Name', backendNodeId: 942 }];
  const p = await refScene({ elements: PAIR, parsedRef: { ref: '@e2', role: 'textbox', name: 'Name', nth: 1 } });
  ok(!!p.res && p.res.ok === true && p.dom.n1 === '' && p.dom.n2 === p.value, '(3) the pair of two fields of ONE name: the second by its order, as today (their read-backs alike — the order decides, said in the kb)', { dom: p.dom });
  const u = await refScene({ elements: [{ id: 'q', tag: 'input', type: 'text', name: '', backendNodeId: 951 }], parsedRef: { ref: '@e1', role: 'textbox', name: '', nth: 0 } });
  ok(!!u.rr && u.rr.ok === false && u.rr.why === 'unnamed' && u.dom.q === '', '(3) an UNNAMED field is refused by name now, with the recipe (a CSS selector) — nothing typed', { rr: u.rr });
  const w = await refScene({ elements: [{ id: 'hint', tag: 'input', type: 'text', name: 'Password hint', backendNodeId: 961 }], parsedRef: { ref: '@e1', role: 'textbox', name: 'Password hint', nth: 0 }, slot: 'current', secret: true, value: SECRET });
  ok(!!w.res && w.res.ok === false && w.res.code === 'login_bad_field' && w.inserts === 0 && w.dom.hint === '' && !w.leaked, '(3) the sign-in word slot\'s own type check stands beside the read-back: a named text field reads back right and is still refused (login_bad_field)', { res: w.res });
  const fails = await LF.readBackRef(async () => ({ error: { message: 'gone' } }), 7, { role: 'textbox', name: 'Email' }, '@e1');
  const slow = await LF.readBackRef(async () => ({ timeout: true }), 7, { role: 'textbox', name: 'Email' }, '@e1');
  ok(slow.ok === false && slow.why === 'read_failed', 'r10331 (5): a read-back that times out refuses (read_failed) — never «the same»', slow);
  // r10331 (4): THE SPEC CHECK IS THE FILL ROAD's — the lookup with no fill word (the click's cover read) resolves the measured page's
  // unnamed generic part as the release did, so a click there keeps its cover verdict; the fill road refuses it by its name
  const coverRoad = await refScene({ elements: MEASURED, parsedRef: SPEC_A, confirmSpec: false });
  ok(!!coverRoad.rr && coverRoad.rr.ok === true && Number.isInteger(coverRoad.rr.entry.backendNodeId), 'r10331 (4): the lookup without the fill road\'s word (the click\'s cover read) resolves an unnamed generic ref as at the release — the spec check is the fill\'s alone', coverRoad.rr && coverRoad.rr.entry);
  // r10331 (2): THE RECIPE WORKS AS WRITTEN — its own words, fed to the REAL parser (src/browser-verbs.js parseFillVaultArgs), give the
  // selector as the target and the entry and field as the spec (the sentence and the parser cannot drift apart)
  const V = require(path.join(REPO, 'src/browser-verbs.js'));
  const cmd = String(LF.REF_RECIPE).split('vibespace-browser ')[1] || '';
  const words = (cmd.replace('<selector>', '#editor').replace('<entry>/<field>', 'shop.example.test#alice/user').match(/"[^"]*"|\S+/g) || []).map((w) => w.replace(/^"|"$/g, ''));
  const parsed = V.parseFillVaultArgs(words);
  ok(parsed.ok === true && parsed.target === '#editor' && parsed.spec === 'shop.example.test#alice/user' && a.rr && a.rr.error.includes(LF.REF_RECIPE),
    'r10331 (2): the refusal\'s recipe, fed to the real parser as written, reads the selector as the target and the entry and field as the vault spec — and the refusal says it whole', { words, parsed });
  ok(fails.ok === false && fails.why === 'read_failed', 'a read-back whose read fails refuses (not read is never «the same»)', fails);
}

for (const row of copiesCensus(M.files, M.dir, REPO, { minCopies: 13 })) ok(row.pass, row.name, row.detail);
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
