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
//   §9 the seam's gate in the dialogs (null unless the launch recorded the word), the keeper's one boolean, the device agent's closure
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
async function scene({ mode = {}, seam = true, ref = false, mod = LF, guard = null } = {}) {
  const fk = await startFakeKernel({ firstUrl: URL0, mode: { ...mode } });
  const said = [], sent = [];
  try {
    const tid = fk.targets()[0].targetId;
    fk.setDom(tid, { url: URL0, elements: ELEMENTS });
    const ws = new WebSocket(fk.wsUrl);
    await new Promise((r) => ws.once('open', r));
    let idSeq = 0, sid = null;
    const pending = new Map();
    ws.on('message', (raw) => { const m = JSON.parse(String(raw)); if (m.method === 'Target.attachedToTarget') sid = m.params.sessionId; if (m.id && pending.has(m.id)) { const fn = pending.get(m.id); pending.delete(m.id); fn(m); } });
    const sendCdp = (method, params = {}, sessionId = undefined) => new Promise((resolve) => { const id = ++idSeq; pending.set(id, resolve); sent.push([method, params]); ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) })); });
    await sendCdp('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: true });
    await until(() => sid);
    const pin = seam ? {
      take: async (q) => ENG.vaultFocusPinAnswer(await bounded(sendCdp(ENG.VAULT_FOCUS_PIN_COMMAND, q), 400)),
      release: async (leaseId) => ENG.vaultFocusPinReleaseAnswer(await bounded(sendCdp(ENG.VAULT_FOCUS_PIN_COMMAND, { pinned: false, leaseId }), 400)),
      journalCode: (code) => said.push(code),
    } : null;
    let res = null, threw = null;
    try {
      res = await mod.fillVaultElement({ call: (m, p) => sendCdp(m, p, sid), browserCall: (m, p) => sendCdp(m, p), targetId: tid, trackedUrl: URL0, origin: ORIGIN,
        target: ref ? '@e2' : '#pw', refEntry: ref ? { backendNodeId: 702 } : null, slot: 'current', value: SECRET, secret: true, focusPin: pin, ...(guard ? { guardBeforeInsert: guard } : {}) });
    } catch (e) { threw = String(e && e.message); }
    const out = { res, threw, said, sent, tid, pins: fk.pinCalls(), snaps: fk.insertSnaps(), held: fk.pinHeld(), dom: fk.readDomValues(tid) };
    ws.close();
    return out;
  } finally { try { mod.clearAllFilledSecrets?.(); } catch { } await fk.close(); }
}
const lastInert = (o) => (o.snaps.length ? o.snaps[o.snaps.length - 1].inert : -1);
const methods = (o) => o.sent.map(([m]) => m);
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
  const kept = ["window.addEventListener('focusin', onTypingFocusGuard, true);", 'new MutationObserver(', 'el.focus()', 'window.vsLoginSnap = { wm: snap, list: snapList };', 'window.vsFocusGuardCleanup = () => {', 'return { ok: true, framesArmed: savedFrames.length };'];
  const bad = [];
  for (const [slot, secret, need] of combos) {
    const e = LF.pinnedPrepareTargetExpr(slot, secret, need);
    if (typeof e !== 'string') { bad.push([slot, secret, need, 'null']); continue; }
    const w = writes.filter((x) => e.includes(x)), k = kept.filter((x) => !e.includes(x));
    if (w.length || k.length) bad.push([slot, secret, need, w, k]);
  }
  ok(bad.length === 0, `for ${combos.length} kinds of fill the pinned arming exists, holds none of the four writes (frames, other controls, the trip, the type guard) and keeps every listener, observer, the focus and the snapshot`, bad);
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
    seen.push([fm, o.res && o.res.ok, o.dom.pw === SECRET, lastInert(o), o.said.join(), o.pins.length]);
  }
  ok(seen.every(([, good, typed, inert, said, n], i) => good === true && typed && inert >= 1 && said === answers[i][1] && n === 1), `each of the ${answers.length} answers (six refusals, an unknown method, no answer, another shape): the same fill types by today's road with its writes, and ONE word is said, the code only`, seen);
  const red = await scene({ mode: { focusPin: 'no_such_target' }, mod: lfMutant("        const prep2 = await evalInWorld(send, ctxId, armAndPrepareTargetExpr(slot, secret, frameRoad === 'tab-process'), { awaitPromise: true });", '        const prep2 = { ok: true };', 'no-fallback') });
  ok(red.res && red.res.ok === true && lastInert(red) === 0, 'RED control: a fill that types under a refused pin without re-arming types with nothing protecting it (the leg above bites)', { inert: lastInert(red) });
}

// ═══ §6 (d) focus_moved ═══════════════════════════════════════════════════
console.log('§6 (d) focus_moved: nothing was typed, the wipe, never a second insert');
{
  const run = async (mod) => { const o = await scene({ mode: { insertFocusMoved: true }, mod }); return { ...o, inserts: methods(o).filter((m) => m === 'Input.insertText').length }; };
  const o = await run();
  ok(o.res && o.res.ok === false && o.res.code === 'login_form_changed' && /focus moved away from the target element during typing/.test(o.res.error) && o.res.insUncertain === false && o.dom.pw === '' && o.inserts === 1 && o.held === null,
    'the insert answered focus_moved: the release\'s own moved-focus refusal, certain nothing was typed, the field wiped, exactly ONE insert, the pin let go', { res: o.res, inserts: o.inserts, pw: o.dom.pw });
  const red = await run(lfMutant("    if (lease && ins && ins.error && String(ins.error.message || '') === 'focus_moved') {", "    if (lease && ins && ins.error && String(ins.error.message || '') === 'focus_moved' && (await send('Input.insertText', { text: 'again' }), false)) {", 'types-again'));
  ok(red.inserts === 2, 'RED control: a fill that types again after focus_moved sends a second insert (the leg above bites)', { inserts: red.inserts });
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
  const o = await scene({ mode: { focusPin: 'already_pinned' } });
  const p = await scene({});
  const leak = [o, p].map((x) => ({ pins: JSON.stringify(x.pins).includes(SECRET), said: JSON.stringify(x.said).includes(SECRET), sent: JSON.stringify(x.sent.filter(([m]) => m !== 'Input.insertText')).includes(SECRET) }));
  ok(leak.every((l) => !l.pins && !l.said && !l.sent), 'pinned and refused alike: the value is in no pin call, no word said, and no method\'s parameters but the one insert\'s', leak);
}

// ═══ §9 THE GATE, THE RECORD, THE DEVICE AGENT ════════════════════════════
console.log('§9 the seam\'s gate in the dialogs, the keeper\'s one boolean, the device agent\'s closure');
{
  const bd = fs.readFileSync(path.join(REPO, 'src/server/browser-dialogs.js'), 'utf8'), kp = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
  ok(bd.includes("if (!rec || !rec.browserChoice || rec.browserChoice.vaultFocusPin !== true) return null;") && bd.includes('      focusPin: focusPinSeam(w, pid),') && (bd.match(/focusPinSeam\(/g) || []).length === 2,
    'the dialogs hand the fill a seam ONLY when this browser\'s launch recorded the word (rec.browserChoice.vaultFocusPin true); one call site');
  ok(kp.includes('...(engine.vaultFocusPin === true ? { vaultFocusPin: true } : {})') && kp.includes('...(be && be.engine && be.engine.vaultFocusPin === true ? { vaultFocusPin: true } : {})') && (kp.match(/vaultFocusPin/g) || []).length === 4,
    'the keeper records the one boolean at the launch, from that launch\'s probe fact only (its one hunk)');
  const agentd = fs.readFileSync(path.join(REPO, 'src/agentd/agentd.js'), 'utf8'), serve = fs.readFileSync(path.join(REPO, 'src/browser-serve.js'), 'utf8');
  ok(!/browser-login-fill|browser-dialogs/.test(agentd) && !/browser-login-fill|browser-dialogs/.test(serve), 'the device agent\'s bundle (src/agentd/agentd.js and its browser-serve) names neither the fill nor the dialogs: the pin is the hub\'s alone');
}

for (const row of copiesCensus(M.files, M.dir, REPO, { minCopies: 7 })) ok(row.pass, row.name, row.detail);
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
