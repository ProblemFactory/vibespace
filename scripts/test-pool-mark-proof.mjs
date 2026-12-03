#!/usr/bin/env node
// test-pool-mark-proof — THE RESET MARK's PROOF (主开发 r6973 / r6978 / r7182, lane bl-accounts; moved out of test-pool-auto, which the
// round measured at 13.6 s on the test machine against FAST_MAX_MS 10 s). A person's standing, unconfirmed mark on a PLAN lane is a
// standing ask for ONE proof: at the first wall of a conversation of a pool that lists the member with nobody usable (that conversation's
// OWN continue, armed as the usable road arms; its gate the press's own), and at the first start that needs it (the proving spawn, one more
// guess). The ten lines' §8 laws, each a leg with its red on a patched copy of the real engine (or the real decision): ① one conversation is
// the proof, the pool at large stays; ② a cap-only mark asks none; ③ a proof that could bill is not placed or sent; ④ one proof a member
// while one is out, and ONE proof a mark; ⑤ a conversation no continue is owed to is never moved for a proof; ⑥ a pin is never written
// over; ⑦ a refused proof is said once and asks no more. r6547 (standing): a Codex pool's conversation never reaches the per-conversation
// link for a proof. r7182: the fire's veto, the two refusal sentences, the restart, a proof ended unsent, a press's test out, the arm first,
// the press's sentence only where the placing would place it.
import path from 'node:path';
import { createRequire } from 'node:module';
import './scratch.mjs';   // FIRST (B-ba47): handed a home outside every temp root, this script runs on a temp home of its own before any of its code
const require = createRequire(import.meta.url);
const { waitEverySave } = require('./lib/accounts-landed.cjs');   // accounts.json is the store writer's — each save waited for (the suite's thread)
let pass = 0, fail = 0;
const ck = (n, c) => { if (typeof n !== 'string') throw new TypeError(`ck(name, cond): the name is a ${typeof n} — the arguments are swapped`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n); } };   // the swap guard (test-ci-gate-tiers §7b)
// A person's standing, unconfirmed mark on a PLAN lane is a standing ask for ONE proof: at the first wall of a conversation of a pool
// that lists the member with nobody usable (that conversation's OWN continue, armed as the usable road arms; its gate the press's own),
// and at the first start that needs it (the proving spawn, one more guess). The ten lines' §8 laws, each a leg here with its red on a
// patched copy of the real engine (or the real decision): ① one conversation is the proof, the pool at large stays; ② a cap-only mark
// asks none; ③ a proof that could bill is not placed; ④ one proof a member while one is out, and ONE proof a mark; ⑤ a conversation
// no continue is owed to is never moved for a proof; ⑥ a pin is never written over; ⑦ a refused proof is said once and asks no more.
// r6547 (standing): a Codex pool's conversation never reaches the per-conversation link for a proof.
{
  const fs = require('node:fs');
  const { scratch, anchored } = await import('./scratch.mjs');
  const { pathToFileURL } = await import('node:url');
  const { ClaudeCodeAdapter } = require(path.resolve('src/adapters/claude-code.js'));
  const { AccountManager } = require(path.resolve('src/accounts.js'));
  waitEverySave(AccountManager);
  const ZH = (await import(pathToFileURL(path.resolve('src/lib/i18n-zh.js')).href)).default, JA = (await import(pathToFileURL(path.resolve('src/lib/i18n-ja.js')).href)).default;
  const RCS = require(path.resolve('src/usage-reset-claim.js'));
  const AW = await import(pathToFileURL(path.resolve('src/lib/account-wall-words.js')).href);
  const { mutantCopies, copiesCensus } = await import('./mutant-copy.mjs');
  const MPM = mutantCopies('mark-proof', path.resolve('.'));
  const ENG_SRC = fs.readFileSync(path.resolve('src/server/usage-pool-engine.js'), 'utf8');
  const DEC_SRC = fs.readFileSync(path.resolve('src/account-pool-auto.js'), 'utf8');
  const copyOf = (file, text, tag, swaps) => { let x = text; for (const [a, b] of swaps) { const n = x.split(a).length - 1; if (n !== 1) { ck(`mark proof RED (${tag}): its anchor hits once — found ${n}: ${JSON.stringify(a.slice(0, 90))}`, false); return null; } x = x.replace(a, b); } return MPM.load(file, x, tag); };
  const engRed = (tag, swaps) => copyOf('src/server/usage-pool-engine.js', ENG_SRC, tag, swaps);
  const engReal = require(path.resolve('src/server/usage-pool-engine.js'));
  const GATES_FN = 'function markProofGates(member, poolId, model, session = null, now = Date.now(), { lanes = null, payUnknownOk = false } = {}) {\n', GATES_PASS = '  return null;   // PATCHED: every gate passes (one other clause alone stands)\n';
  const scr = scratch('mark-proof'); fs.rmSync(scr, { recursive: true, force: true }); fs.mkdirSync(scr, { recursive: true });
  const CREDS = (id) => JSON.stringify({ claudeAiOauth: { accessToken: 'tok-' + id, refreshToken: 'r-' + id, expiresAt: Date.now() + 36e5, refreshTokenExpiresAt: Date.now() + 30 * 86400e3, subscriptionType: 'max' } });
  const nowS = () => Math.floor(Date.now() / 1000);
  const OFF = { inUse: false, status: 'rejected', disabledReason: 'org_level_disabled' };   // the vendor's own record: paid overage rejected here — a test cannot bill
  const reading = ({ u7 = 1, u5 = 0.1, days = 3, over = OFF, fable = null } = {}) => ({ fetchedAt: Date.now() - 60000, source: 'cli-usage', fiveHour: { utilization: u5, resetsAt: nowS() + 7200 }, sevenDay: { utilization: u7, resetsAt: nowS() + days * 86400 },
    ...(fable != null ? { scopedWeekly: [{ name: 'Fable', utilization: fable, resetsAt: nowS() + days * 86400 }] } : {}), ...(over ? { overage: { ...over, asOf: Date.now() } } : {}) });
  const KEYS = { tries: 'Pool "{pool}": conversation "{title}" tries {member} — you marked it reset; one turn tells.',
    triesTyped: 'Pool "{pool}": your message in "{title}" goes to {member} as your reset mark\'s one try — no continue is sent for it; one turn tells.',   // 主开发 r8033 L4
    refused: 'Pool "{pool}": {member} refused the turn of "{title}" — it is still at its limit, and your reset mark on it is cleared. The conversation waits for its reset.',
    refusedKept: 'Pool "{pool}": {member} refused the turn of "{title}" — it is still at a limit. Your reset mark is not confirmed and asks no more tries; the conversation waits for its reset.',
    moved: 'Pool "{pool}": conversation "{title}" was not tried on {member} — it moved to another account first. The pool decides its next turn as before.',
    expired: 'Pool "{pool}": conversation "{title}" was not tried on {member} — its turn did not start in time. The pool decides its next turn as before.',
    paying: 'Pool "{pool}": conversation "{title}" was not tried on {member} — a turn there could be paid for. The pool decides its next turn as before.',
    notDelivered: 'Pool "{pool}": conversation "{title}" was not tried on {member} — its continue could not be delivered. The pool decides its next turn as before.' };
  // A WORLD: Work (X, the pool's default), Home (M, marked reset by a person), Spare (Y) — each at its weekly limit by its reading
  const world = ({ E = engReal, mark = { 'plan:7d': 100 }, readM = reading({ days: 2 }), arOn = true, codex = false, armNull = false, firesOut = null, reuse = null, batchAnswer = null } = {}) => {
    if (reuse) return engineOver(reuse, { E, arOn, armNull, firesOut, batchAnswer });
    const root = fs.mkdtempSync(path.join(scr, 'w-')), dataDir = path.join(root, 'data');
    const am = new AccountManager({ dataDir });
    if (!am.poolSupported()) return null;
    const ids = ['Work', 'Home', 'Spare'].map((name) => {
      if (!codex) { const id = am.createSubscription({ name }).id; fs.writeFileSync(path.join(am.subDir(id), '.credentials.json'), CREDS(id), { mode: 0o600 }); return id; }
      const id = am.createCodexSubscription({ name }).id; fs.writeFileSync(path.join(am.codexSubDir(id), 'auth.json'), JSON.stringify({ auth_mode: 'chatgpt', tokens: { access_token: 'tok-' + name } })); return id;
    });
    const [X, M, Y] = ids;
    const P = am.createPool({ name: 'Pool', ...(codex ? { backend: 'codex', members: ids } : {}) }).id;
    am.setPoolTarget(P, X); am.updatePool(P, { auto: true, hot: !codex });
    const cacheDir = path.join(dataDir, 'usage-cache'); fs.mkdirSync(cacheDir, { recursive: true });
    const put = (id, c) => fs.writeFileSync(path.join(cacheDir, id + '.json'), JSON.stringify(c));
    put(X, reading({ days: 3 })); put(M, readM); put(Y, readY);
    // the person's mark, as the claim route stores it (src/usage-reset-claim.js), a minute old
    if (mark) fs.writeFileSync(path.join(dataDir, 'usage-reset-claims.json'), JSON.stringify({ v: 1, claims: { [M]: { lanes: Object.fromEntries(Object.entries(mark).map(([l, b]) => [l, { at: Date.now() - 60000, by: 'person', before: b, ...(l.startsWith('model:') ? { name: l.slice(6).replace(/^./, (c) => c.toUpperCase()) } : {}) }])) } }, outcomes: {}, seen: {} }));
    let links = 0; const realLink = am.ensureSessionPoolLink.bind(am); am.ensureSessionPoolLink = (...a) => { links++; return realLink(...a); };
    return engineOver({ root, dataDir, cacheDir, am, X, M, Y, P, put, codex, realLink, links: () => links }, { E, arOn, armNull, firesOut, batchAnswer });
  };
  // the engine (and its auto-resume stand-in) over a world's stores — a FRESH one over the same stores is the hub after a restart
  const engineOver = (st, { E = engReal, arOn = true, armNull = false, firesOut = null, batchAnswer = null } = {}) => {
    const { root, dataDir, cacheDir, am, X, M, Y, P, put, codex, realLink } = st;
    const sessions = new Map(), notices = [], arms = [], lines = [], disarms = [], stamps = new Map(), claims = [];   // stamps/claims: 主开发 r7397's pick
    let claimAns = null;
    let on_ = arOn;
    const batches = [], tries = [], noGo = new Set();   // tries: the batch's hooks for a mark's try (主开发 r8829 (6)); noGo: conversations auto-resume says cannot go (r8829 (8))
    const ar = { resumeBatch(o) { const mt = o && o.markTry; let v = null; try { v = mt && typeof mt.verdict === 'function' ? mt.verdict() : null; } catch { v = null; } if (mt) tries.push(mt); batches.push({ ids: (o && o.ids) || null, pressed: (o && o.pressed) || null, sid: mt ? mt.sid : null, member: mt ? mt.member : null, usable: v ? v.usable : null });
        if (batchAnswer) return batchAnswer(o, v); return v && v.usable === false ? { ok: true, planned: 0, skipped: [{ id: mt && mt.sid, why: 'walled' }] } : { ok: true, planned: 1 }; },
      armIfEnabled(id, s, at, why, opts) { if (!on_ || armNull) return null; arms.push({ id, at, why, cause: (opts && opts.cause) || null }); return { id, resetsAt: at }; }, enabledFor: () => on_,
      canTry: (sid) => !noGo.has(String(sid)),
      noteFireOutcome: () => false, noteRecovered(id, why, o) { disarms.push({ id, why: String(why || ''), worked: !(o && o.worked === false) }); }, noteNoPoolTarget() { }, statusFor: () => null, fireNow() { }, armedIds: () => [], fireNowOnClaim: () => null, firesOutOn: (m) => (firesOut && m === firesOut ? [{ id: 'z', at: Date.now(), until: Date.now() + 60000 }] : []) };
    const eng = E.create({
      app: { get() { }, post() { }, put() { }, delete() { }, use() { }, locals: {} }, rootDir: root, USAGE_CACHE_DIR: cacheDir, activeSessions: sessions,
      wss: { clients: new Set() }, WS_OPEN: 1, broadcastToSession() { }, serverNotice: (k, t, o) => notices.push({ t, key: (o && o.i18n && o.i18n.key) || null }), serverSetting: () => undefined, getAccounts: () => am,
      getHosts: () => ({ device: async () => ({ poolOrders: async () => { }, ackPoolOrdersLog() { } }) }), getUsageHistory: () => ({ _cost: () => 0, ingestRemoteEvents() { } }), recordUsageAttribution() { }, adapterRegistry: { get: () => ClaudeCodeAdapter },
      getAutoResume: () => ar, getQuotaProbe: () => { if (probeAsks) probeAsks.push(Date.now()); return null; }, getSessionMetaStore: () => null,   // probeAsks: every ask of the usage door's probe (r7990 (1))
    });
    eng.usageEstimator.burnFor = () => ({});
    eng.usageEstimator.predictVerdict = () => ({ state: 'on', n: 99 });
    const mk = (sid, member = X, model = 'sonnet') => {
      const s = { backend: codex ? 'codex' : 'claude', mode: 'chat', host: null, _webuiId: sid, claudeSessionId: codex ? null : 'cid-' + sid, backendSessionId: codex ? 'th-' + sid : null, _accountId: P, name: 'conv ' + sid, cwd: root, sockName: 'mp-' + sid, buffer: '', createdAt: Date.now(), pty: { write() { } },
        _spawnModel: model, _pickedModel: model, _pickedModelAt: model ? Date.now() : null, _lastPtyDataAt: Date.now() - 20 * 60e3, _isStreaming: false, _turnState: 'idle', _autoResume: true };
      sessions.set(sid, s); if (!codex) realLink(P, sid, member, { why: 'spawn' }); return s;
    };
    const cap = (f) => { const o = console.log, w2 = console.warn; console.log = (...a) => lines.push(a.join(' ')); console.warn = (...a) => lines.push(a.join(' ')); try { return f(); } finally { console.log = o; console.warn = w2; } };
    const capA = async (f) => { const o = console.log, w2 = console.warn; console.log = (...a) => lines.push(a.join(' ')); console.warn = (...a) => lines.push(a.join(' ')); try { return await f(); } finally { console.log = o; console.warn = w2; } };
    const wall = (s, key, bucket = 'sevenDay') => cap(() => { eng.noteWallSignal(s, { resetsAtMs: (nowS() + 3 * 86400) * 1000, bucket, key, slot: true }); eng.noteTurnEnd(s); });
    // 主开发 r8868 (3): A TRY's REFUSAL FORMS THROUGH THE REAL CAPTURE — Claude's rate-limit event (its own type) and the turn's end, the
    // banner where the banner is the source (a cap's name; an unknown wording); never a field the capture does not write (no `lane`)
    const capture = (s, type, { banner = null } = {}) => cap(() => { if (type) eng.recordRateLimitEvent(s, { type: 'rate_limit_event', rate_limit_info: { status: 'rejected', rateLimitType: type, resetsAt: nowS() + (type === 'five_hour' ? 3600 : 3 * 86400) } }); if (banner) eng.markLimitBanner(s, banner); eng.noteTurnEnd(s); });
    const on = (sid) => { const id = am.poolCurrentFor(P, sid); return id === X ? 'X' : id === M ? 'M' : id === Y ? 'Y' : String(id); };
    const proofArms = (sid) => arms.filter((a) => a.id === sid && a.cause && a.cause.kind === 'mark-proof');
    const said = (k) => notices.filter((n) => n.key === KEYS[k]).length;
    // THE BATCH's HAND (as src/server/auto-resume.js does it, r8829 (6)): `sending` just before the continue goes (the try is SENT then), the
    // conversation's stop cleared as a delivered continue clears it; `batchEnd` = a road of the batch that hands nothing
    const lastTry = (sid) => [...tries].reverse().find((x) => x && String(x.sid) === String(sid)) || null;
    const deliver = async (sid) => { const mt = lastTry(sid); const go = mt && typeof mt.sending === 'function' ? (await mt.sending()) === true : true; if (go) { const s0 = sessions.get(sid); if (s0) s0._stoppedBy = null; } return go; };   // r8830 A: the sending is awaited on disk
    const sendThenDrop = async (sid) => { const mt = lastTry(sid); if (!mt) return false; const go = typeof mt.sending === 'function' ? await mt.sending() : true; if (typeof mt.ended === 'function') mt.ended('running'); return go; };   // r8836: stamped, then the batch hands nothing
    const batchEnd = (sid, why) => { const mt = lastTry(sid); if (mt && typeof mt.ended === 'function') mt.ended(why); };
    return { ...st, eng, ar, sessions, notices, arms, lines, disarms, batches, tries, noGo, deliver, sendThenDrop, batchEnd, mk, wall, capture, on, cap, capA, proofArms, said, arOn: (v) => { on_ = v; } };
  };
  const J = JSON.stringify;
  const w = world();
  if (!w) ck('the reset mark\'s proof SKIP — pools unsupported on this platform', true);
  else {
    // ① AT A WALL, nobody usable: ONE conversation is the proof — placed on the marked member and armed as the usable road arms
    const s = w.mk('s'), t = w.mk('t'), u = w.mk('u');
    w.wall(s, w.X);
    const a1 = w.proofArms('s');
    ck(`mark proof ①: at the wall of "s" (Work and Spare at their limit, Home marked reset by a person, unconfirmed), "s" alone is placed on Home and armed for its OWN continue at the usable road's 45 s — said once in it, the pool's default left on Work (on ${w.on('s')}, arms ${J(a1.map((a) => Math.round((a.at - Date.now()) / 1000)))}, tries said ${w.said('tries')})`,
      w.on('s') === 'M' && a1.length === 1 && a1[0].at - Date.now() <= 46000 && a1[0].cause.member === w.M && w.said('tries') === 1 && w.am.poolCurrent(w.P) === w.X && w.on('t') === 'X' && w.on('u') === 'X');
    // ④ one proof a member while one is out (and the mark has had its one): a second wall takes none
    w.wall(t, w.X);
    ck(`mark proof ④: a second wall ("t") while the proof is out takes no proof: "t" stays on Work with the wall's own wait (on ${w.on('t')}, proof arms ${w.proofArms('t').length}, arms ${w.arms.filter((a) => a.id === 't').length})`,
      w.on('t') === 'X' && w.proofArms('t').length === 0 && w.arms.filter((a) => a.id === 't').length === 1);
    // ① the pool's pass leaves the proof where it was placed (its turn tells, not the OLD reading the mark contests)
    w.cap(() => { w.eng._poolAutoLast.clear(); w.eng._poolSwitchAt.clear(); w.eng.maybePoolAutoSwitchForPool(w.P, { force: true }); });
    ck(`mark proof ①: the pool's own pass after the placing leaves "s" on Home and every other conversation where it was (s ${w.on('s')}, t ${w.on('t')}, u ${w.on('u')})`, w.on('s') === 'M' && w.on('t') === 'X' && w.on('u') === 'X');
    // THE GATE: the proof's own (no pool pass, no probe) — its continue goes to the marked member
    const g1 = await w.capA(() => w.eng.beforeAutoResumeFire('s', s));
    ck(`mark proof gate: at the fire the proof's own gate sends ITS continue onto Home — no pass moved it (gate ${g1}, on ${w.on('s')}, journal ${J(w.lines.filter((l) => /reset mark's proof — its own continue/.test(l)).length)})`,
      g1 === true && w.on('s') === 'M' && w.lines.some((l) => /\[auto-resume\] s: the reset mark's proof — its own continue may go to /.test(l)));
    // ⑦ REFUSED: the proof's turn walls ON Home — said once; the wall's own wait follows; the mark asks no more
    w.wall(s, w.M);
    const refusedN = w.said('refused') + w.said('refusedKept');
    ck(`mark proof ⑦: the proof's turn refused ON Home is said ONCE in it (refused ${w.said('refused')}, kept ${w.said('refusedKept')}), its journal line names the refusal, and "s" is armed for the wall's own wait — no second proof arm (proof arms ${w.proofArms('s').length})`,
      refusedN === 1 && w.lines.some((l) => /\[pool\] s: the reset mark on .* is not confirmed — its one proof turn was refused/.test(l)) && w.proofArms('s').length === 1 && w.arms.filter((a) => a.id === 's').length === 2);
    w.wall(u, w.X);
    ck(`mark proof ⑦: after the refusal a third conversation's wall ("u") takes no proof on Home (on ${w.on('u')}, proof arms ${w.proofArms('u').length}); said once overall (${w.said('refused') + w.said('refusedKept')})`,
      w.on('u') === 'X' && w.proofArms('u').length === 0 && w.said('refused') + w.said('refusedKept') === 1);
  }
  // ④ ONE PROOF A MARK: a proof whose turn RAN asks no second (its reading settles the mark) — and its red
  const ranScene = async (E) => {
    const v = world({ E }); if (!v) return null;
    const s = v.mk('s'), t = v.mk('t');
    v.wall(s, v.X); await v.capA(() => v.eng.beforeAutoResumeFire('s', s));
    v.cap(() => v.eng.noteTurnEnd(s));   // the proof's turn completed (no wall)
    v.wall(t, v.X);
    return { s: v.on('s'), t: v.on('t'), ran: v.lines.some((l) => /\[pool\] s: the reset mark's proof turn ran on /.test(l)), tArms: v.proofArms('t').length };
  };
  {
    const r = await ranScene(engReal);
    if (r) ck(`mark proof ④: the proof's turn RAN (a turn end, no wall) — the proof is over, said in the journal, and a later wall ("t") asks no second proof of that mark (${J(r)})`, r.ran && r.t === 'X' && r.tArms === 0);
    const red = engRed('spend-dropped', [['  _markProofs.set(id, mp); markProofSpend(mp.keys);\n', '  _markProofs.set(id, mp);   // PATCHED: the mark is never spent\n']]);
    const rr = red ? await ranScene(red) : null;
    if (r) ck(`mark proof ④ RED: a placing that never spends the mark sends a SECOND conversation ("t") onto Home for the same mark after the first proof's turn ran (${J(rr)})`, !!rr && rr.t === 'M' && rr.tArms === 1);
  }
  // ④ ONE PROOF A MEMBER WHILE ONE IS OUT: a NEW press of the same lane while the proof is out asks no second — and its red
  {
    const outScene = async (E) => {
      const v = world({ E }); if (!v) return null;
      const s = v.mk('s'), t = v.mk('t'); v.wall(s, v.X);
      const rc = RCS.at(v.dataDir).claim(v.M, ['plan:7d'], JSON.parse(fs.readFileSync(path.join(v.dataDir, 'usage-cache', v.M + '.json'), 'utf8')));
      v.wall(t, v.X);
      const g = await v.capA(() => v.eng.beforeAutoResumeFire('s', s));
      return { claim: !!rc && rc.ok === true, s: v.on('s'), t: v.on('t'), gate: g };
    };
    const r = await outScene(engReal);
    ck(`mark proof ④: the person presses the same lane AGAIN while the proof is out — a second wall ("t") takes no proof, and the proof out still goes at its fire (the lane is still marked) (${J(r)})`, !!r && r.claim && r.s === 'M' && r.t === 'X' && r.gate === true);
    const red = engRed('out-dropped', [["    if (!m || m.id === on || flying.has(m.id) || markProofOutFor(m.id, now)) continue;\n", "    if (!m || m.id === on || flying.has(m.id)) continue;   // PATCHED: no out check\n"]]);
    const b = red ? await outScene(red) : null;
    ck(`mark proof ④ RED: without the out check that re-press sends "t" onto Home too — two proofs of one member at once (${J(b)})`, !!b && b.s === 'M' && b.t === 'M');
  }
  // ① RED: the pass's skip dropped — a reading that frees Spare moves the proof's conversation before its turn tells
  {
    const passScene = (E) => { const v = world({ E }); if (!v) return null; const s = v.mk('s'); v.wall(s, v.X); v.put(v.Y, reading({ u7: 0.2, days: 4 })); v.cap(() => { v.eng._poolAutoLast.clear(); v.eng._poolSwitchAt.clear(); v.eng.maybePoolAutoSwitchForPool(v.P, { force: true }); }); return v.on('s'); };
    const good = passScene(engReal);
    ck(`mark proof ①: a reading that frees Spare after the placing does not take the proof's conversation from Home before its turn tells — the pass leaves a proof out where it was placed (on ${good})`, good === 'M');
    const red = engRed('pass-skip-dropped', [["      if (markProofHeld(sid)) continue;", "      if (false) continue;   // PATCHED"]]);
    const bad = red ? passScene(red) : null;
    ck(`mark proof ① RED: without the pass's skip the proof's conversation is moved to Spare by the pass before its own continue (on ${bad})`, bad === 'Y');
  }
  // ② THE LAW OF 2026-11-18 IS REPEALED (the owner's ruling of 2026-12-03, 主开发 r8794 (5)): a mark of a model's cap is tried by ONE
  // conversation OF THAT MODEL — Home blocked for a Fable conversation only by its Fable cap, marked reset; the cap is laid on in that
  // conversation's own gate alone (r8808 (4)), so a Sonnet conversation's wall takes no proof of it and the pool at large stays
  {
    const capScene = (E, model) => { const v = world({ E, mark: { 'model:fable': 100 }, readM: reading({ days: 2, u7: 0.3, fable: 1 }) }); if (!v) return null; const s = v.mk('s', v.X, model); v.wall(s, v.X); return { on: v.on('s'), arms: v.proofArms('s').length, pool: v.am.poolCurrent(v.P) === v.X ? 'X' : 'moved' }; };
    const r = capScene(engReal, 'fable'), o = capScene(engReal, 'sonnet');
    ck(`mark proof ② (r8794 (5)): a mark naming only Home's Fable cap is tried by a Fable conversation at its wall — placed on Home and armed, the pool's default left; a Sonnet conversation's wall takes no proof of it (${J({ fable: r, sonnet: o })})`,
      !!r && r.on === 'M' && r.arms === 1 && r.pool === 'X' && !!o && o.arms === 0);
    const red = engRed('cap-door-stripped', [["filter(([l, e]) => !String(l).startsWith('model:') || (e && Number(e.servedAt) > 0) || (_claimDoorLanes && _claimDoorLanes.has(String(l))))", "filter(([l]) => !String(l).startsWith('model:'))   /* RED: the release's door — every cap stripped, the proving conversation's own call too */"]]);
    const b = red ? capScene(red, 'fable') : null;
    ck(`mark proof ② RED: the release's door strips the cap even in the proving conversation's own gate — the Fable conversation is never placed (${J(b)})`, !!b && b.on === 'X' && b.arms === 0);
  }
  // ③ A PROOF THAT COULD BILL IS NOT PLACED — Home's record does not say paid overage is off (whether a test would be paid: unknown)
  {
    const payScene = (E) => { const v = world({ E, readM: reading({ days: 2, over: null }) }); if (!v) return null; const s = v.mk('s'); v.wall(s, v.X); return { on: v.on('s'), arms: v.proofArms('s').length }; };
    const r = payScene(engReal);
    ck(`mark proof ③: a marked member whose record cannot say a test is unpaid takes no proof (${J(r)})`, !!r && r.on === 'X' && r.arms === 0);
    const red = engRed('pay-dropped', [["  if (pay && !(payUnknownOk && pay.code === 'paying-unknown')) return pay.code;", '  if (false) return pay.code;   // PATCHED']]);
    const b = red ? payScene(red) : null;
    ck(`mark proof ③ RED: without the paying gate the conversation is placed on Home where its proof could be paid for (${J(b)})`, !!b && b.on === 'M' && b.arms === 1);
    // …and at the fire: a member that became one that may bill since the placing — the proof is not sent; the pool's own gate decides
    const v = world();
    if (v) {
      const s = v.mk('s'); v.wall(s, v.X);
      v.put(v.M, reading({ days: 2, over: null }));
      const g = await v.capA(() => v.eng.beforeAutoResumeFire('s', s));
      ck(`mark proof ③ at the fire: Home's record no longer says a test is unpaid — the proof is NOT sent, said by its reason in the journal and ONCE in the conversation (r7182 (d)), and the pool's own gate decides (gate ${g}, said ${v.said('paying')})`,
        g === false && v.lines.some((l) => /\[auto-resume\] s: the reset mark's proof on .* is not sent \(paying-unknown\)/.test(l)) && v.said('paying') === 1);   // r7182 (d): its «tries» gets its close, once
    }
  }
  // ⑤ NO CONTINUE OWED, NO PROOF — a conversation auto-resume does not continue is never moved onto a guess
  {
    const offScene = (E) => { const v = world({ E, arOn: false }); if (!v) return null; const s = v.mk('s'); v.wall(s, v.X); return v.on('s'); };
    const r = offScene(engReal);
    ck(`mark proof ⑤: with no continue owed (auto-resume not on for it) the walled conversation stays on Work — a proof is its OWN continue, never a move a person's next turn would land on (on ${r})`, r === 'X');
    const red = engRed('owed-dropped', [["  if (!ar || typeof ar.armIfEnabled !== 'function' || (typeof ar.enabledFor === 'function' && !ar.enabledFor(session))) return false;", "  if (!ar || typeof ar.armIfEnabled !== 'function') return false;   // PATCHED"], ["  if (!armed) return false;\n", ""]]);   // r7182 (c): the arm's answer is a second clause of this law — both dropped
    const b = red ? offScene(red) : null;
    ck(`mark proof ⑤ RED: without that test (and without the arm's answer, r7182 (c), its second clause) the conversation is moved onto Home with no continue owed — the person's next turn would land on a guess (on ${b})`, b === 'M');
  }
  // ⑥ A PIN IS NEVER WRITTEN OVER
  {
    const pinScene = (E) => { const v = world({ E }); if (!v) return null; const s = v.mk('s'); s._poolPin = { memberId: v.X, at: Date.now() - 1000 }; v.wall(s, v.X); return v.on('s'); };
    const r = pinScene(engReal);
    ck(`mark proof ⑥: a conversation pinned to Work is never moved for a proof (on ${r})`, r === 'X');
    const red = engRed('pin-dropped', [['  if (!sid || !poolId || session.host || poolPinOf(session)) return null;', '  if (!sid || !poolId || session.host) return null;   /* PATCHED */']]);
    const b = red ? pinScene(red) : null;
    ck(`mark proof ⑥ RED: without the pin clause the person's pin is written over by a proof (on ${b})`, b === 'M');
  }
  // r6547 (standing): A CODEX POOL's conversation never reaches the per-conversation link for a proof (its process holds its member)
  {
    const cxScene = (E) => { const v = world({ E, codex: true }); if (!v) return null; const s = v.mk('s'); const n0 = v.links(); v.wall(s, v.X); v.wall(v.mk('t'), v.X); return { links: v.links() - n0, said: v.lines.filter((l) => /a member marked reset is proven here by a reading only/.test(l)).length, lines: v.lines.filter((l) => /mark|proof|\[wall\]/.test(l)).map((l) => l.slice(0, 160)).slice(0, 6) }; };
    const r = cxScene(engReal);
    ck(`mark proof r6547: a Codex pool's walled conversations never reach the per-conversation link for a proof, said once in the journal (${J(r && { links: r.links, said: r.said })})`, !!r && r.links === 0 && r.said === 1);
    const red = engRed('codex-dropped', [['  if (!capsOf(a.backend || \'claude\').planC) {', '  if (false) {   // PATCHED'], [GATES_FN, GATES_FN + GATES_PASS]]);
    const b = red ? cxScene(red) : null;
    ck(`mark proof r6547 RED: without the harness clause (every gate passing in the copy) a Codex conversation's wall reaches the per-conversation link writer (${J(b)})`, !!b && b.links >= 1);
  }
  // AT A START: the proving spawn takes the marked member as ONE more guess — the real chooser, then the pure decision and its red
  {
    const v = world();
    if (v) {
      const first = v.cap(() => v.eng.poolChooserForModel(v.P, { model: 'sonnet' }));
      const second = v.cap(() => v.eng.poolChooserForModel(v.P, { model: 'sonnet' }));
      ck(`mark proof at a start: the first new conversation of the pool starts on Home — that mark's one proof, said in the journal — and the next starts on the default as before (${J([first === v.M ? 'M' : first === v.X ? 'X' : first, second === v.M ? 'M' : second === v.X ? 'X' : second])})`,
        first === v.M && second === v.X && v.lines.some((l) => /placed on Home — a person marked it reset, unconfirmed: this spawn is that mark's one proof/.test(l)));
    }
    const dec = require(path.resolve('src/account-pool-auto.js'));
    const R = (u7) => ({ fetchedAt: Date.now() - 60000, source: 'cli-usage', fiveHour: { utilization: 0.1, resetsAt: nowS() + 7200 }, sevenDay: { utilization: u7, resetsAt: nowS() + 2 * 86400 } });
    const base = { currentId: 'x', members: [{ id: 'x', name: 'Work' }, { id: 'm', name: 'Home' }, { id: 'y', name: 'Spare' }], nowSec: nowS(), placing: true, proving: new Map(), reserveFloorPct: 10 };
    const spentM = (D, marked) => D.decidePoolSwitch({ ...base, readCache: (id) => R(1), marked });
    const floorM = (D, marked) => D.decidePoolSwitch({ ...base, readCache: (id) => (id === 'm' ? R(0.93) : R(1)), marked });
    const a = spentM(dec, new Set(['m'])), b = floorM(dec, new Set(['m'])), c = spentM(dec, null);
    const tp = (d) => (d ? { to: d.to, reason: d.reason, state: d.proving ? d.proving.state : null } : null);   // a decision that holds answers null
    ck(`mark proof at a start (the decision): a marked member that its old reading calls spent (${J(tp(a))}) or holds by the reserve floor — the owner's scene (${J(tp(b))}) — is the spawn's one guess; unmarked, nobody is (${J(tp(c))})`,
      !!a && a.to === 'm' && a.reason === 'proving' && a.proving.state === 'marked' && !!b && b.to === 'm' && b.reason === 'proving' && (!c || c.reason !== 'proving'));
    const redD = copyOf('src/account-pool-auto.js', DEC_SRC, 'marked-rows-dropped', [[', ...ranked, ...markedRows.map((r) => ({ ...r, marked: true }))];', ', ...ranked];   // PATCHED']]);
    const rd = redD ? floorM(redD, new Set(['m'])) : null;
    ck(`mark proof at a start RED: a decision that never offers the marked rows leaves the owner's scene held by the floor — no proof (${J(tp(rd))})`, !!redD && (!rd || rd.reason !== 'proving'));
    const pinned = dec.decidePoolSwitch({ ...base, readCache: () => R(1), marked: new Set(['m']), pinned: true });
    ck(`mark proof at a start: a pinned conversation's start takes no guess (${J(tp(pinned))})`, !pinned || pinned.reason !== 'proving');
  }
  // THE PRESS's «nobody»: the words say who takes the proof — only for a plan lane of an account a pool lists, unpaid
  {
    const v = world();
    if (v) {
      const n1 = v.cap(() => v.eng.claimPressTest(v.M, ['plan:7d']));
      const v2 = world({ readM: reading({ days: 2, over: null }) });
      const n3 = v2 ? v2.cap(() => v2.eng.claimPressTest(v2.M, ['plan:7d'])) : null;
      ck(`mark proof, the press with NONE stopped (r8801 (1)): «waiting» — the next start or the next wall takes the try — where that placing would place it (${J(n1)}); a test a wall or a start could pay for promises nothing (${J(n3)}), and no batch is asked`,
        !!n1 && n1.code === 'waiting' && !!n3 && n3.code === 'nobody' && v.batches.length === 0 && (!v2 || v2.batches.length === 0));
      const wd = AW.claimTestWords({ code: 'nobody', m: 0, proof: true }), w0 = AW.claimTestWords({ code: 'nobody', m: 0 }), w2 = AW.claimTestWords({ code: 'nobody', m: 2, proof: true });
      ck(`mark proof, the press's words: the proof's sentence (${J(wd)}); without it, today's (${J(w0)}); with stopped ones parked elsewhere, today's (${J(w2)})`,
        /The next new conversation of its pool starts on it, and with Auto-continue on, the next one that stops at a limit moves there/.test(wd) && w0 === 'No stopped conversation is waiting on this account right now.' && /2 it stopped are parked on other accounts/.test(w2));
    }
  }

  // ══ 主开发 r7182: THE ROUND's THREE LEGS AND ITS (a)–(f), each with its red ══
  // (1) THE FIRE's VETO «no longer lands on the member»: linked elsewhere between the placing and the fire — not sent as a proof, its close
  // said once, its mark given back (a later wall takes it)
  {
    const vetoScene = async (E) => {
      const v = world({ E }); if (!v) return null;
      const s = v.mk('s'), t = v.mk('t'); v.wall(s, v.X);
      v.am.ensureSessionPoolLink(v.P, 's', v.Y, { why: 'per-session-switch' });   // the pool's own writer moved it meanwhile
      const g = await v.capA(() => v.eng.beforeAutoResumeFire('s', s));
      v.wall(t, v.X);
      return { gate: g, said: v.said('moved'), veto: v.lines.some((l) => /\[auto-resume\] s: the reset mark's proof on .* is not sent \(the conversation no longer lands on it\)/.test(l)), t: v.on('t') };
    };
    const r = await vetoScene(engReal);
    ck(`mark proof (r7182 leg 1) the fire's veto: a conversation linked elsewhere between the placing and the fire is NOT sent as a proof — said in the journal and once in it, its mark given back (a later wall's "t" takes it) (${J(r)})`, !!r && r.gate === false && r.veto && r.said === 1 && r.t === 'M');
    const red = engRed('lands-dropped', [["    if (lands !== mp.member) { why = 'the conversation no longer lands on it'; code = 'moved'; }", "    if (false) { why = 'the conversation no longer lands on it'; code = 'moved'; }"]]);
    const b = red ? await vetoScene(red) : null;
    ck(`mark proof RED (leg 1): without the clause the proof's continue goes out on an account nobody checked for it (${J(b && { gate: b.gate })})`, !!b && b.gate === true);
  }
  // (2) THE TWO REFUSAL SENTENCES, each its own dictionary row: the marked lane refused ⇒ «cleared»; another lane refused ⇒ «not confirmed …
  // asks no more tries» — and (3) THE RESTART after a refusal through another lane: a fresh engine over the same stores places NO further
  // proof while that lane's demotion stands (the demotion is ON DISK: demoteWalledAccount writes the refused lane through
  // captureRateLimitEvent into the member's own reading file)
  {
    const refuseScene = async (E, bucket) => {
      const v = world({ E }); if (!v) return null;
      const s = v.mk('s'); v.wall(s, v.X); await v.capA(() => v.eng.beforeAutoResumeFire('s', s));
      v.wall(s, v.M, bucket);
      return { v, refused: v.said('refused'), kept: v.said('refusedKept') };
    };
    const a = await refuseScene(engReal, 'sevenDay'), b = await refuseScene(engReal, 'fiveHour');
    const rows = typeof ZH[KEYS.refused] === 'string' && /已清除/.test(ZH[KEYS.refused]) && typeof ZH[KEYS.refusedKept] === 'string' && /不会再试/.test(ZH[KEYS.refusedKept])
      && typeof JA[KEYS.refused] === 'string' && /消しました/.test(JA[KEYS.refused]) && typeof JA[KEYS.refusedKept] === 'string' && /これ以上は試しません/.test(JA[KEYS.refusedKept]);
    ck(`mark proof (r7182 leg 2) the MARKED lane refused says «cleared» alone (${J(a && { refused: a.refused, kept: a.kept })}); ANOTHER lane refused says «not confirmed … asks no more tries» alone (${J(b && { refused: b.refused, kept: b.kept })}); each by its own dictionary row (zh, ja: ${rows})`,
      !!a && a.refused === 1 && a.kept === 0 && !!b && b.refused === 0 && b.kept === 1 && rows);
    const sw = engRed('sentences-swapped', [["  markProofLine(session, mp, kept ? 'refusedKept' : 'refused');", "  markProofLine(session, mp, kept ? 'refused' : 'refusedKept');"]]);
    const as = sw ? await refuseScene(sw, 'sevenDay') : null;
    ck(`mark proof RED (leg 2): the two sentences swapped — the marked lane's refusal says «not confirmed» (${J(as && { refused: as.refused, kept: as.kept })})`, !!as && as.refused === 0 && as.kept === 1);
    const restart = (E) => { if (!b) return null; const f = world({ reuse: b.v, E }); const u = f.mk('u'); f.wall(u, f.X); return { on: f.on('u'), arms: f.proofArms('u').length }; };
    const r3 = restart(engReal);
    ck(`mark proof (r7182 leg 3) after a refusal through ANOTHER lane, a FRESH engine over the same stores (the hub restarted: the in-memory spend forgotten) places NO further proof — that lane's demotion stands on disk (${J(r3)})`, !!r3 && r3.on === 'X' && r3.arms === 0);
    const nv = engRed('verdict-dropped', [["  return v && v.usable === true ? null : 'other-limit';\n", "  return null;   // PATCHED: the verdict with the mark laid on dropped\n"]]);
    const r3r = nv ? restart(nv) : null;
    ck(`mark proof RED (leg 3): the placing's «other limit» dropped — the restarted hub sends a SECOND conversation onto the member that just refused (${J(r3r)})`, !!r3r && r3r.on === 'M' && r3r.arms === 1);
  }
  // (a) A PROOF WHOSE CONVERSATION IS GONE gives its mark back (as the gate's own branch does): a later wall takes the proof
  {
    const goneScene = (E) => { const v = world({ E }); if (!v) return null; const s = v.mk('s'), t = v.mk('t'); v.wall(s, v.X); v.sessions.delete('s'); v.wall(t, v.X); return { t: v.on('t'), arms: v.proofArms('t').length, said: v.lines.some((l) => /\[pool\] s: the reset mark's proof on .* ended unsent \(its conversation is gone\)/.test(l)) }; };
    const r = goneScene(engReal);
    ck(`mark proof (r7182 (a)) the proof's conversation closed before its fire: the proof ends unsent, said in the journal, and its mark is given back — the next wall ("t") takes it (${J(r)})`, !!r && r.t === 'M' && r.arms === 1 && r.said);
    const red = engRed('hold-keeps-spent', [["  markProofSpend(p.keys, false);\n  console.log(`[pool] ${sid}: the reset mark's proof on ${p.member} ended unsent", "  console.log(`[pool] ${sid}: the reset mark's proof on ${p.member} ended unsent"]]);
    const b = red ? goneScene(red) : null;
    ck(`mark proof RED ((a)): an end that keeps the mark spent leaves the mark asking nothing — "t" stays (${J(b)})`, !!b && b.t === 'X' && b.arms === 0);
  }
  // (b) the press's own test still OUT on the member counts as one out — at the placing and at a start
  {
    const outScene = (E) => { const v = world({ E, firesOut: 'M-PLACEHOLDER' }); return v; };
    const fo = (E) => { const v0 = world({ E }); if (!v0) return null; const v = world({ reuse: v0, E, firesOut: v0.M }); const s = v.mk('s'); v.wall(s, v.X); const st = v.cap(() => v.eng.poolChooserForModel(v.P, { model: 'sonnet' })); return { on: v.on('s'), arms: v.proofArms('s').length, start: st === v.M ? 'M' : st === v.X ? 'X' : st }; };
    void outScene;
    const r = fo(engReal);
    ck(`mark proof (r7182 (b)) a press's own test still out on Home counts as one out: no wall proof, no start's guess there (${J(r)})`, !!r && r.on === 'X' && r.arms === 0 && r.start === 'X');
    const red = engRed('fires-out-dropped', [["    if (markProofFiresOut(m.id, now)) continue;   // 主开发 r7182 (b): the press's own test still out on it\n", ""]]);
    const b = red ? fo(red) : null;
    ck(`mark proof RED ((b)): without it the wall's proof goes onto a member whose press's test is still out — two tests of one member (${J(b && { on: b.on })})`, !!b && b.on === 'M');
    const red2 = engRed('fires-out-start-dropped', [["      const keys = !m || flying.has(m.id) || markProofOutFor(m.id, now) || markProofFiresOut(m.id, now) ? null : standingPlanMark(m.id, fam);", "      const keys = !m || flying.has(m.id) || markProofOutFor(m.id, now) ? null : standingPlanMark(m.id, fam);"]]);   // stale-pins: kept — the RED plants back the start's line without its one-out clause
    const b2 = red2 ? fo(red2) : null;
    ck(`mark proof RED ((b), r7270 (2): the START's own clause): without it a new conversation starts on a member whose press's test is still out (${J(b2 && { start: b2.start })})`, !!b2 && b2.start === 'M');
  }
  // (c) THE ARM's ANSWER FIRST: an arm that answers nothing moves nothing, says nothing, spends nothing
  {
    const nullScene = (E) => { const v = world({ E, armNull: true }); if (!v) return null; const s = v.mk('s'); v.wall(s, v.X); return { on: v.on('s'), tries: v.said('tries'), placed: v.lines.some((l) => /takes this conversation as its one proof/.test(l)) }; };
    const r = nullScene(engReal);
    ck(`mark proof (r7182 (c)) an arm that answers nothing: no move, no «tries» line, no proof placed (${J(r)})`, !!r && r.on === 'X' && r.tries === 0 && !r.placed);
    const red = engRed('arm-ignored', [["  if (!armed) return false;\n", ""]]);
    const b = red ? nullScene(red) : null;
    ck(`mark proof RED ((c)): a placing that ignores the arm's answer moves the conversation with no continue owed (${J(b)})`, !!b && b.on === 'M');
  }
  // (e) + (f): the press's «will check it» only where the placing would place it today
  {
    const pressScene = (E, opts) => { const v = world({ E, ...opts }); if (!v) return null; const n = v.cap(() => v.eng.claimPressTest(v.M, ['plan:7d'])); return n; };
    const e1 = pressScene(engReal, { readM: reading({ days: 2, u5: 1 }) });
    ck(`mark proof (r7182 (e)) the press's sentence is not said for a member still spent on ANOTHER lane with the mark laid on (${J(e1)})`, !!e1 && e1.code === 'nobody' && !e1.proof);
    const re = engRed('press-gates-dropped', [["    return memberPoolsOf(key).some((a) => capsOf(a.backend || 'claude').planC && !markProofGates(key, a.id, null, null, Date.now(), { lanes: lanesIn }));", "    return memberPoolsOf(key).some((a) => capsOf(a.backend || 'claude').planC);   // PATCHED"]]);
    const e1r = re ? pressScene(re, { readM: reading({ days: 2, u5: 1 }) }) : null;
    ck(`mark proof RED ((e)): without the placing's gates the press promises a check nobody will place (${J(e1r)})`, !!e1r && e1r.code === 'waiting');
    const f1 = pressScene(engReal, { codex: true });
    ck(`mark proof (r7182 (f)) in a pool whose processes hold their member (Codex) the press's sentence is not said (${J(f1)})`, !!f1 && f1.code === 'nobody' && !f1.proof);
    const rf = engRed('press-harness-dropped', [["    return memberPoolsOf(key).some((a) => capsOf(a.backend || 'claude').planC && !markProofGates(key, a.id, null, null, Date.now(), { lanes: lanesIn }));", "    return memberPoolsOf(key).some((a) => !markProofGates(key, a.id, null));   // PATCHED"], [GATES_FN, GATES_FN + GATES_PASS]]);
    const f1r = rf ? pressScene(rf, { codex: true }) : null;
    ck(`mark proof RED ((f)): without the harness clause (every gate passing in the copy) the press promises a wall's check a Codex pool never makes (${J(f1r)})`, !!f1r && f1r.code === 'waiting');
  }

  // ══ 主开发 r7270: THE LAW — what a person is told is true in every branch that can say it: only a proof ended UNSENT says «not tried» and
  // gives its mark back. A proof the gate SENT is held until its turn tells (ran / refused); its bound counts from the SENDING and ends it
  // SILENTLY (the journal only), its mark kept spent ══
  {
    const sentScene = async (E) => {
      const v = world({ E }); if (!v) return null;
      const s = v.mk('s'), t = v.mk('t'), u = v.mk('u');
      v.wall(s, v.X); const g = await v.capA(() => v.eng.beforeAutoResumeFire('s', s));
      v.cap(() => v.eng.markProofDelivered('s', g === true));   // auto-resume's own delivery answer (主开发 r7378 (1))
      const real = Date.now; let out = null;
      try {
        Date.now = () => real() + 11 * 60e3;   // the placing + ten minutes: the proof's turn runs on (no turn end)
        v.cap(() => { v.eng._poolAutoLast.clear(); v.eng._poolSwitchAt.clear(); v.eng.maybePoolAutoSwitchForPool(v.P, { force: true }); });
        v.wall(t, v.X);
        const at10 = { s: v.on('s'), notTried: v.said('expired'), tArms: v.proofArms('t').length };
        Date.now = () => real() + 3 * 3600e3;   // past the bound counted from the sending
        v.wall(u, v.X);
        out = { gate: g, at10, uArms: v.proofArms('u').length, silent: v.lines.some((l) => /\[pool\] s: the reset mark's proof on .* was sent and ended \(its turn did not tell within two hours of its sending\)/.test(l)), notTried: v.said('expired') };
      } finally { Date.now = real; }
      return out;
    };
    const r = await sentScene(engReal);
    ck(`mark proof (r7270 THE MUST) a proof SENT whose turn runs past the placing's ten minutes: no «not tried» line, the conversation left on Home, still counted as out (a later wall takes none); past its bound from the sending it ends in the journal ONLY, its mark kept spent (a wall after it takes none) (${J(r)})`,
      !!r && r.gate === true && r.at10.s === 'M' && r.at10.notTried === 0 && r.at10.tArms === 0 && r.uArms === 0 && r.silent && r.notTried === 0);
    const red = engRed('sent-unstamped', [["  if (!why) { if (mp.cause !== 'press') mp.sentAt = now; else mp.gatedAt = now;", "  if (!why) { if (mp.cause !== 'press') { } else mp.gatedAt = now;   /* RED: no SENT stamp */"]]);   // the RED: the gate's line without the SENT stamp (a wall's proof; a press's try is stamped at the batch's hand, r8829 (6))
    const b = red ? await sentScene(red) : null;
    ck(`mark proof RED (r7270): a delivery that does not stamp the proof SENT — ten minutes into its turn the conversation is told «not tried» while that turn runs on Home, and its mark is given back (another conversation takes a second proof) (${J(b && b.at10)})`, !!b && b.at10.notTried === 1 && b.at10.tArms === 1);
  }
  // r7270 (1): the near arm landed and the link's write failed — the near arm is taken back (no «continues at» for a proof never placed),
  // and the wall's own wait is armed over it
  {
    const failScene = (E) => {
      const v = world({ E }); if (!v) return null;
      const s = v.mk('s');
      const real = v.am.ensureSessionPoolLink; v.am.ensureSessionPoolLink = (p, sid, m, o) => { if (o && o.why === 'mark-proof') throw new Error('planted: the link was not written'); return real(p, sid, m, o); };
      v.wall(s, v.X);
      const arms = v.arms.filter((a) => a.id === 's');
      return { on: v.on('s'), taken: v.disarms.some((d) => d.id === 's' && !d.worked && /the proof of a reset mark was not placed/.test(d.why)), last: arms.length ? (arms[arms.length - 1].cause && arms[arms.length - 1].cause.kind) || 'wall' : null, tries: v.said('tries') };
    };
    const r = failScene(engReal);
    ck(`mark proof (r7270 (1)) the link's write fails after the near arm: the near arm is taken back, the wall's own wait armed after it, no «tries» said, the conversation still on Work (${J(r)})`, !!r && r.taken && r.last !== 'mark-proof' && r.tries === 0 && r.on === 'X');
    const red = engRed('near-arm-kept', [["    try { ar.noteRecovered(id, 'the proof of a reset mark was not placed', { worked: false }); } catch { }\n", ""]]);
    const b = red ? failScene(red) : null;
    ck(`mark proof RED (r7270 (1)): without the take-back the near arm stands for a proof never placed (${J(b && { taken: b.taken })})`, !!b && !b.taken);
  }
  // ══ THE OWNER's RULING OF 2026-12-03 (主开发 r8794 / r8801 / r8808 (6)): THE ROW SAYS WHAT THE MARK's TRY DID, AT ONCE — FOUR OUTCOMES,
  // FOUR SENTENCES, in en, zh and ja. «The last use failed» only for a request REALLY refused on a marked part (its press: the undo while a
  // part stands, else Dismiss); a part the mark did not name, a try that did not go, and one that proves nothing each say their own, with ONE
  // «Try again»; the undo's own words are true (r8801 (3)) ══
  {
    const tZh = (k, p) => (ZH[k] !== undefined ? ZH[k] : k).replace(/\{(\w+)\}/g, (m, x) => (p && p[x] !== undefined ? String(p[x]) : m));
    const tJa = (k, p) => (JA[k] !== undefined ? JA[k] : k).replace(/\{(\w+)\}/g, (m, x) => (p && p[x] !== undefined ? String(p[x]) : m));
    const when = () => '10:15', VW = 'You have reached your weekly limit for this model.';
    const STATES = [
      { kind: 'trying', title: 'Billing export' }, { kind: 'waiting' }, { kind: 'served', title: 'Billing export', at: 1 }, { kind: 'served', title: 'Billing export', at: 1, none: true },
      { kind: 'failed', at: 1, words: VW, partsStand: true }, { kind: 'failed', at: 1, words: VW, partsStand: false },
      { kind: 'refused-other', at: 1, limit: 'plan:5h', words: VW }, { kind: 'refused-other', at: 1, words: VW },
      ...['breaker', 'spend', 'hold', 'gone', 'other-limit', 'paying', 'not-pressed', 'settled', 'moved', 'pinned', 'not-durable', 'restart', 'typed', 'not-delivered', 'an-unknown-code'].map((why) => ({ kind: 'not-run', why })),
      ...['fallback', 'moved', 'unproven', 'lost', 'restart', 'gone'].map((why) => ({ kind: 'no-answer', why })),
    ];
    const rows = STATES.map((st) => ({ st, en: AW.markTryRowWords(st, { name: 'Home', when }), zh: AW.markTryRowWords(st, { t: tZh, name: 'Home', when }), ja: AW.markTryRowWords(st, { t: tJa, name: 'Home', when }) }));
    const EN_LEFT = (x) => /[A-Za-z]{4,}/.test(String(x).replace(/Home|Billing export|You have reached your weekly limit for this model\./g, ''));
    const bad = rows.filter((r) => !r.en || !r.zh || !r.ja || EN_LEFT(r.zh.text) || EN_LEFT(r.ja.text) || r.zh.text === r.en.text || r.ja.text === r.en.text || [...r.zh.presses, ...r.ja.presses].some((p) => EN_LEFT(p.label) || EN_LEFT(p.title))).map((r) => r.st);
    ck(`mark try (r8808 (6)) THE ROW's WORDS: every state of the four outcomes is said in en, zh and ja — no English left in zh or ja but the names and the vendor's quoted words, its presses too (${bad.length} not: ${J(bad)})`, bad.length === 0);
    const acts = (r) => J(r.en.presses.map((x) => x.act));
    const by = (k, f = () => true) => rows.filter((r) => r.st.kind === k && f(r.st));
    const servedNone = by('served', (x) => x.none)[0].en.text;   // r8829 (3): «confirmed» only when a part was
    const pressesOk = /a reading had already answered your reset mark/.test(servedNone) && !/is confirmed/.test(servedNone) && acts(by('failed', (x) => x.partsStand)[0]) === J(['undo']) && acts(by('failed', (x) => !x.partsStand)[0]) === J(['dismiss'])
      && ['refused-other', 'not-run', 'no-answer'].every((k) => by(k).every((r) => acts(r) === J(['retry']))) && ['trying', 'waiting', 'served'].every((k) => by(k).every((r) => r.en.presses.length === 0));
    ck(`mark try (r8808 (5) (6)): a refusal of a marked part gives the undo while a part stands, else Dismiss (never a button that does nothing); a part not marked, a try not sent and one that proves nothing give ONE «Try again»; trying, waiting and served give none`, pressesOk);
    const failedEn = by('failed')[0].en.text, others = rows.filter((r) => ['refused-other', 'not-run', 'no-answer'].includes(r.st.kind));
    ck(`mark try (r8808 (6)) «FAILED» ONLY FOR A REFUSED MARKED PART: «${failedEn}» carries the vendor's words and the time; no other outcome says «failed» in any language, and each says its own reason`,
      /^The last use of Home failed \(10:15\): «You have reached your weekly limit for this model\.»$/.test(failedEn)
      && others.every((r) => !/fail/i.test(r.en.text) && !r.zh.text.includes('失败') && !r.ja.text.includes('失敗'))
      && new Set(by('not-run').map((r) => r.en.text)).size === by('not-run').length && new Set(by('no-answer').map((r) => r.en.text)).size === by('no-answer').length
      && /refused on the 5-hour limit/.test(by('refused-other')[0].en.text) && /did not name/.test(by('refused-other')[1].en.text));
    const undo = by('failed', (x) => x.partsStand)[0].en.presses[0].title;
    ck(`mark try (r8801 (3), r8808 (5)) THE UNDO's WORDS ARE TRUE: it removes the mark off the parts not yet confirmed and the account shows its latest reading; a part a reading settled stays as read («${undo}»)`, /not yet confirmed/.test(undo) && /latest reading/.test(undo) && /already settled stays as that reading states/.test(undo) && !/as before|before the mark/i.test(undo));
    const longWords = AW.markTryRowWords({ kind: 'failed', at: 1, words: 'x'.repeat(5000) + '\n\n', partsStand: true }, { name: 'Home', when }).text;
    ck('mark try: the vendor\'s words are bounded (200 characters) and one line', longWords.length < 300 && !/\n/.test(longWords));
    const dl = [AW.markTryDialogWords({ name: 'Home' }), AW.markTryDialogWords({ name: 'Home', model: 'Opus' })];
    ck(`mark try (r8808 (9)) THE DIALOG SAYS THE TRY BEFORE THE PRESS, WITHOUT A TITLE: the conversation that has waited longest continues on it now (a cap's model named), and if none waits, the next start or wall tries it (${J(dl)})`,
      dl.every((x) => /waited longest at a limit on Home now/.test(x) && /If none is waiting, the next new conversation of its pool, or the next one stopped at a limit, tries it\./.test(x)) && /one of Opus, for its Opus cap/.test(dl[1]) && !/"/.test(dl[0]));
    const cw = AW.claimConfirmWords({ name: 'Home' }).message;
    ck(`mark try (r8808 (9)) the press's confirm words carry the try and no longer promise a reading or a test (${J(cw)})`, /waited longest/.test(cw) && !/next reading|as a test|refresh of this account/.test(cw));   // stale-pins: kept — an absence check (the old promise gone)
    const tw = [AW.claimTestWords({ code: 'moved', title: 'Billing export', payingUnknown: true }), AW.claimTestWords({ code: 'waiting' }), AW.claimTestWords({ code: 'not-sent', why: 'breaker' }), AW.claimTestWords({ code: 'joined', title: 'Billing export' })];
    ck(`mark try (r8808 (8) (9)): the press's answer names the conversation that went (and says an unknown payer is not known), says none waiting, or says why not sent (${J(tw)})`,
      /^"Billing export" continues on it now — one turn tells\. Whether a turn there could be billed past its quota is not known\.$/.test(tw[0]) && /next new conversation of its pool/.test(tw[1]) && /^Your reset mark was not tried: the conversation was tried on it in the last minutes\.$/.test(tw[2]) && /^"Billing export" is already trying it: your mark joins that try — one turn tells\.$/.test(tw[3]));   // r8829 (3): the same claim
    // RED: a copy of the words whose «not sent» borrows the refusal's sentence — the law above reads it
    const AWS = fs.readFileSync(path.resolve('src/lib/account-wall-words.js'), 'utf8');
    const aRed = "    case 'not-run': { const why = MARK_TRY_NOT_RUN[String(state.why || '')]; return { text: why ? t(W.notRun, { name: nm, why: t(why) }) : t(W.notRunOther, { name: nm }), presses: retry() }; }\n";
    const redFile = AWS.split(aRed).length === 2 ? MPM.write('src/lib/account-wall-words.js', anchored(AWS, aRed, "    case 'not-run': return { text: t(W.failed, { name: nm, when: at(), words: String(state.why || '') }), presses: retry() };   // RED: a try that did not go said as failed\n", 'words-not-run-failed'), 'words-not-run-failed') : null;
    const AWR = redFile ? await import(pathToFileURL(redFile).href) : null;
    const redText = AWR ? AWR.markTryRowWords({ kind: 'not-run', why: 'hold' }, { name: 'Home', when }).text : '';
    ck(`mark try RED (r8808 (6)): a copy that says a try that did not go as «failed» — the law above reads it (${J(redText)})`, !!AWR && /fail/i.test(redText));
  }
  // ══ THE TABLE — the judge (the owner's ruling of 2026-12-03, 主开发 r8808 (11) / r8810): lanes marked × what stands stopped × the try's
  // outcome, through the REAL engine on the press's one road (its batch for one id, the fire's proof gate, the turn's end). Each cell is
  // judged against the law (lawOf, PURE: the ruling's words), and printed as a table. ══
  {
    const MARKS = { week: { 'plan:7d': 100 }, cap: { 'model:fable': 100 }, both: { 'plan:7d': 100, 'model:fable': 100 } };
    const FABLE_BANNER = "You've reached your Fable limit. Switch to another model, or manage usage credits at claude.ai/settings/usage?from=cc_cli_limit_message, to continue.";   // the vendor's own wording (test-fable-cap-pool-storm)
    const MODEL = { fable: 'fable', sonnet: 'sonnet' };
    const STOPPED = {
      'none': [],
      'one Fable, armed': [{ id: 'a', family: 'fable', agoMin: 30 }],
      'one Fable, Auto-continue off': [{ id: 'a', family: 'fable', agoMin: 30, off: true }],
      'only a Sonnet': [{ id: 'b', family: 'sonnet', agoMin: 30 }],
      'two Fable, the older first': [{ id: 'n', family: 'fable', agoMin: 5 }, { id: 'o', family: 'fable', agoMin: 90 }],
      'one pinned, one not': [{ id: 'p', family: 'fable', agoMin: 90, pin: true }, { id: 'r', family: 'fable', agoMin: 10 }],
      'on another machine only': [{ id: 'h', family: 'fable', agoMin: 30, remote: true }],
    };
    const OUTCOMES = ['served', 'fallback', 'moved', 'refused', 'breaker', 'spend'];
    // THE LAW, in the ruling's words → what MUST happen
    const lawOf = ({ lanes, stopped, outcome, paying }) => {
      const capMarked = lanes !== 'week', marked = Object.keys(MARKS[lanes]);
      const cands = stopped.filter((c) => !c.remote && !c.pin && (!capMarked || c.family === 'fable')).sort((a, b) => b.agoMin - a.agoMin);
      if (paying) return { pick: null, code: 'overage-in-use', row: 'not-run', confirmed: [] };
      if (!cands.length) return { pick: null, code: 'waiting', row: 'waiting', confirmed: [] };
      const pick = cands[0].id;
      if (outcome === 'breaker' || outcome === 'spend') return { pick, code: 'not-sent', row: 'not-run', confirmed: [], back: true };
      const fam = cands[0].family;
      if (outcome === 'served') return { pick, code: 'moved', row: 'served', confirmed: marked.filter((l) => !l.startsWith('model:') || fam === 'fable') };
      if (outcome === 'fallback' || outcome === 'moved') return { pick, code: 'moved', row: 'no-answer', confirmed: [] };
      return { pick, code: 'moved', row: 'failed', confirmed: [] };
    };
    const readFor = (lanes, paying) => reading({ days: 2, u7: lanes === 'cap' ? 0.3 : 1, fable: lanes === 'week' ? 0.1 : 1, ...(paying ? { over: { inUse: true, status: 'allowed' } } : {}) });   // the marked parts are the member's ONLY bars
    const cellRun = async ({ lanes, world: wname, outcome, paying = false }, E = engReal) => {
      const stopped = STOPPED[wname];
      const batch = outcome === 'breaker' ? (o) => ({ ok: true, planned: 0, skipped: [{ id: o.markTry && o.markTry.sid, why: 'quarantined' }] })
        : outcome === 'spend' ? () => ({ ok: true, planned: 1, refused: { why: 'spend-control-reached' } }) : null;
      const v = world({ E, mark: MARKS[lanes], readM: readFor(lanes, paying), batchAnswer: batch });
      if (!v) return null;
      const ss = {};
      for (const c of stopped) {
        const s = v.mk(c.id, v.X, MODEL[c.family]);
        s._stoppedBy = { kind: 'quota', at: Date.now() - c.agoMin * 60e3, refusedAt: Date.now() - c.agoMin * 60e3, memberId: v.X, bucket: 'sevenDay' };
        if (c.off) s._autoResume = false;
        if (c.pin) s._poolPin = { memberId: v.Y, at: Date.now() };
        if (c.remote) s.host = 'h1';
        ss[c.id] = s;
      }
      const marked = Object.keys(MARKS[lanes]);
      const r = v.cap(() => v.eng.claimPressTest(v.M, marked, { pressed: 'press-1' })) || {};
      const sid = v.batches[0] ? v.batches[0].sid : null;
      const out = { code: r.code || null, pick: sid, batches: v.batches.length, onAtPress: sid ? v.on(sid) : null };
      if (r.code === 'moved' && sid) {
        const s = ss[sid];
        const g = await v.capA(() => v.eng.beforeAutoResumeFire(sid, s, { personAsked: true }));
        out.gate = g;
        if (g) {
          await v.deliver(sid);   // the batch hands the continue (r8829 (6): the try is SENT now)
          if (outcome === 'refused') v.capture(s, 'seven_day', marked.includes('plan:7d') ? {} : { banner: FABLE_BANNER });   // r8868 (3): the real capture
          else {
            v.eng.noteServedModel(s, outcome === 'fallback' ? 'sonnet-4' : s._pickedModel);
            if (outcome === 'fallback' && s._pickedModel === 'sonnet') v.eng.noteModelFallback(s, 'sonnet', 'haiku');
            if (outcome === 'moved') { v.realLink(v.P, sid, v.Y, { why: 'test: the link moved mid-turn' }); }
            v.cap(() => v.eng.noteTurnEnd(s));
          }
        }
      }
      await new Promise((res) => setImmediate(res));
      const store = RCS.at(v.dataDir), c = store.get(v.M);
      out.confirmed = c ? Object.entries(c.lanes || {}).filter(([, e]) => e && e.servedAt).map(([l]) => l).sort() : [];
      out.row = (v.eng.markTryRowFor(v.M) || {}).kind || null;
      out.back = sid ? v.on(sid) === 'X' : null;
      return out;
    };
    const CELLS = [];
    for (const lanes of ['week', 'cap', 'both']) {
      for (const w of Object.keys(STOPPED)) for (const outcome of (w === 'one Fable, armed' ? OUTCOMES : ['served'])) CELLS.push({ lanes, world: w, outcome });   // every outcome on one world; the pick on every world
      CELLS.push({ lanes, world: 'one Fable, armed', outcome: 'served', paying: true });
    }
    const results = [], wrong = [];
    for (const cell of CELLS) {
      const law = lawOf({ ...cell, stopped: STOPPED[cell.world] }), got = await cellRun(cell);
      const okCell = !!got && got.code === law.code && got.pick === law.pick && got.row === law.row && J(got.confirmed) === J([...law.confirmed].sort()) && (!law.back || got.back === true);
      results.push({ cell, law, got, ok: okCell });
      if (!okCell) wrong.push({ cell: `${cell.lanes} · ${cell.world} · ${cell.outcome}${cell.paying ? ' · paying' : ''}`, law, got });
    }
    console.log(`  THE TABLE (主开发 r8808 (11)): lanes marked × what stands stopped × the try's outcome — the press's answer · the conversation tried · the row · the parts confirmed («≠» the law where it differs):`);
    for (const x of results) console.log(`    ${(x.cell.lanes + ' · ' + x.cell.world + ' · ' + x.cell.outcome + (x.cell.paying ? ' · paying' : '')).padEnd(62)} ${String(x.got && x.got.code).padEnd(15)} ${String(x.got && x.got.pick).padEnd(5)} ${String(x.got && x.got.row).padEnd(10)} ${J(x.got && x.got.confirmed)}${x.ok ? '' : '  ≠ ' + J({ code: x.law.code, pick: x.law.pick, row: x.law.row, confirmed: x.law.confirmed })}`);
    ck(`mark try THE TABLE (r8808 (11)): every cell (${results.length}) equals the law — one try or none, the longest waiting stopped conversation (armed or not, of a marked cap's model, never pinned or on another machine), its link back when not sent, «served» confirms every marked part, «failed» only for a refusal (${wrong.length} differ: ${J(wrong.slice(0, 3))})`, wrong.length === 0 && results.length >= 36);
    // THE NAMED CELLS (r8808 (11), r8810 (b))
    const extra = {};
    { // both marked, only the cap refused: «failed»; the week stands, so the row's press is the undo
      const v = world({ mark: MARKS.both, readM: readFor('both') }); if (v) {
        const s = v.mk('a', v.X, 'fable'); s._stoppedBy = { kind: 'quota', at: Date.now() - 30 * 60e3, refusedAt: Date.now() - 30 * 60e3, memberId: v.X, bucket: 'sevenDay' };
        v.cap(() => v.eng.claimPressTest(v.M, ['plan:7d', 'model:fable'], { pressed: 'p' }));
        if (await v.capA(() => v.eng.beforeAutoResumeFire('a', s, { personAsked: true }))) await v.deliver('a');
        v.capture(s, 'seven_day', { banner: FABLE_BANNER });   // r8868 (3): the real capture — the Fable banner names the cap
        const row = v.eng.markTryRowFor(v.M) || {};
        extra.capRefused = { row: row.kind, partsStand: row.partsStand, pressed: (AW.markTryRowWords(row, { name: 'Home' }) || { presses: [] }).presses.map((p) => p.act) };
      }
    }
    { // a refusal on a part the mark did NOT name (the five-hour window): said as that, «Try again», the try not spent
      const v = world({ mark: MARKS.week, readM: readFor('week') }); if (v) {
        const s = v.mk('a', v.X, 'sonnet'); s._stoppedBy = { kind: 'quota', at: Date.now() - 30 * 60e3, refusedAt: Date.now() - 30 * 60e3, memberId: v.X, bucket: 'sevenDay' };
        v.cap(() => v.eng.claimPressTest(v.M, ['plan:7d'], { pressed: 'p' }));
        if (await v.capA(() => v.eng.beforeAutoResumeFire('a', s, { personAsked: true }))) await v.deliver('a');
        v.capture(s, 'five_hour');   // r8868 (3): the real capture
        extra.otherPart = { row: (v.eng.markTryRowFor(v.M) || {}).kind, record: RCS.at(v.dataDir).tryOf(v.M), back: v.on('a') };   // not spent: its record cleared, a person's press tries again
      }
    }
    { // r8810 (b): «all limits» marked, the stored five-hour used up: a served try confirms the five-hour part too, and the pool moves
      const v = world({ mark: { 'plan:5h': 100, 'plan:7d': 100 }, readM: reading({ days: 2, u7: 1, u5: 1 }) }); if (v) {
        const s = v.mk('a', v.X, 'sonnet'); s._stoppedBy = { kind: 'quota', at: Date.now() - 30 * 60e3, refusedAt: Date.now() - 30 * 60e3, memberId: v.X, bucket: 'sevenDay' };
        const u = v.mk('u', v.X, 'sonnet');
        const before = v.eng.quotaVerdictFor(v.P, { model: 'sonnet', only: v.M }).usable;
        v.cap(() => v.eng.claimPressTest(v.M, ['plan:5h', 'plan:7d'], { pressed: 'p' }));
        if (await v.capA(() => v.eng.beforeAutoResumeFire('a', s, { personAsked: true }))) await v.deliver('a');
        v.eng.noteServedModel(s, 'sonnet'); v.cap(() => v.eng.noteTurnEnd(s));
        await new Promise((res) => setImmediate(res));
        const c = RCS.at(v.dataDir).get(v.M);
        extra.fiveHour = { before, after: v.eng.quotaVerdictFor(v.P, { model: 'sonnet', only: v.M }).usable, confirmed: c ? Object.keys(c.lanes).filter((l) => c.lanes[l].servedAt).sort() : [] };
      }
    }
    { // a restart mid-try: the try's record survives; its conversation back and running ⇒ awaited again; not back ⇒ «no answer», one press
      const v = world({ mark: MARKS.week, readM: readFor('week') }); if (v) {
        const s = v.mk('a', v.X, 'sonnet'); s._stoppedBy = { kind: 'quota', at: Date.now() - 30 * 60e3, refusedAt: Date.now() - 30 * 60e3, memberId: v.X, bucket: 'sevenDay' };
        v.cap(() => v.eng.claimPressTest(v.M, ['plan:7d'], { pressed: 'p' }));
        if (await v.capA(() => v.eng.beforeAutoResumeFire('a', s, { personAsked: true }))) await v.deliver('a');
        await RCS.at(v.dataDir).persisted();
        const tried = !!(RCS.at(v.dataDir).tryOf(v.M) || {}).sentAt;   // the try's record, sent, read before any start reads it
        const back = world({ reuse: v }); back.sessions.set('a', { ...s, _isStreaming: true });
        back.eng.markTryRecover();
        const backRow = (back.eng.markTryRowFor(v.M) || {}).kind || null;   // read now: the row's ONE record is the store's (r8829), the next world writes it
        const gone = world({ reuse: v }); gone.eng.markTryRecover();
        extra.restart = { tried, back: backRow, gone: (gone.eng.markTryRowFor(v.M) || {}).kind || null };
      }
    }
    { // the undo while the try is out: the store's withdraw ends it — its answer confirms nothing and moves nothing; no undo once served
      const v = world({ mark: MARKS.week, readM: readFor('week') }); if (v) {
        const s = v.mk('a', v.X, 'sonnet'); s._stoppedBy = { kind: 'quota', at: Date.now() - 30 * 60e3, refusedAt: Date.now() - 30 * 60e3, memberId: v.X, bucket: 'sevenDay' };
        v.cap(() => v.eng.claimPressTest(v.M, ['plan:7d'], { pressed: 'p' }));
        await v.capA(() => v.eng.beforeAutoResumeFire('a', s, { personAsked: true }));
        const st = RCS.at(v.dataDir); st.withdraw(v.M); v.eng.markTryWithdrawn(v.M);
        v.eng.noteServedModel(s, 'sonnet'); v.cap(() => v.eng.noteTurnEnd(s));
        extra.undo = { claim: st.get(v.M), row: (v.eng.markTryRowFor(v.M) || {}).kind || null, servedPresses: AW.markTryRowWords({ kind: 'served', title: 'x', at: 1 }, { name: 'Home' }).presses.length };
      }
    }
    ck(`mark try THE NAMED CELLS (r8808 (11), r8810 (b)): both marked, only the cap refused ⇒ «failed» with the undo (the week stands); a part not marked refused ⇒ said as that, the try not spent (its record cleared: a person's press tries again); «all limits» with the stored five-hour used up ⇒ served confirms the five-hour too and the pool reads M usable; a restart mid-try ⇒ awaited again / «no answer»; an undo mid-try ⇒ no claim, nothing confirmed; no undo once served (${J(extra)})`,
      !!extra.capRefused && extra.capRefused.row === 'failed' && extra.capRefused.partsStand === true && J(extra.capRefused.pressed) === J(['undo'])
      && !!extra.otherPart && extra.otherPart.row === 'refused-other' && extra.otherPart.record === null
      && !!extra.fiveHour && extra.fiveHour.before === false && extra.fiveHour.after === true && J(extra.fiveHour.confirmed) === J(['plan:5h', 'plan:7d'])
      && !!extra.restart && extra.restart.tried && extra.restart.back === 'trying' && extra.restart.gone === 'no-answer'
      && !!extra.undo && extra.undo.claim === null && extra.undo.row === null && extra.undo.servedPresses === 0);
    // THE REDS (r8808 (11)): each a patched copy of the real engine; the table (or its named cell) reads each one
    const redCell = async (tag, swaps, cell, judge) => { const E = engRed(tag, swaps); const got = E ? await cellRun(cell, E) : null; return { tag, got, red: !!got && judge(got) }; };
    const reds = [
      await redCell('release-no-pick', [['  const pick = markTryPick(key, marked);', '  const pick = null;   // RED: the release — a stopped conversation that is not armed on M is never sent']], { lanes: 'week', world: 'one Fable, Auto-continue off', outcome: 'served' }, (g) => g.code !== 'moved'),
      await redCell('fallback-served', [['  if (mp.fallback || !famOk) {', '  if (false) { /* RED: another model counted as served */']], { lanes: 'cap', world: 'one Fable, armed', outcome: 'fallback' }, (g) => g.row === 'served' || g.confirmed.length > 0),
      await redCell('paying-tried', [["  if (pay && pay.code !== 'paying-unknown') {", "  if (false) { /* RED: a member KNOWN to bill is tried */"]], { lanes: 'week', world: 'one Fable, armed', outcome: 'served', paying: true }, (g) => g.code === 'moved'),
      await redCell('not-sent-as-failed', [['  markTryRow(mp.member, { ...row, title: mp.title || null });', "  markTryRow(mp.member, { kind: 'failed', words: '', title: mp.title || null });   // RED: a try that never went said as failed"]], { lanes: 'week', world: 'one Fable, armed', outcome: 'breaker' }, (g) => g.row === 'failed'),
      await redCell('no-link-back', [["  if (!mp.sentAt && mp.prev && mp.prev !== mp.member) { try { accounts.ensureSessionPoolLink(mp.poolId, sid, mp.prev, { why: 'mark-try-back' }); } catch (e) { console.warn(`[pool] ${sid}: the mark's try could not", "  if (false) { try { accounts.ensureSessionPoolLink(mp.poolId, sid, mp.prev, { why: 'mark-try-back' }); } catch (e) { console.warn(`[pool] ${sid}: the mark's try could not"]], { lanes: 'week', world: 'one Fable, armed', outcome: 'breaker' }, (g) => g.back === false),
    ];
    for (const r of reds) ck(`mark try RED (${r.tag}): the table reads the copy (${J(r.got && { code: r.got.code, row: r.got.row, confirmed: r.got.confirmed, back: r.got.back })})`, r.red);
    // ══ THE CURE ROUND (主开发 r8829, wf_8b216a57-bdf): THE TABLE's SECOND AXIS — each outcome of a try × what comes next, through the REAL
    // engine and the REAL claims store (the routes' own calls). Each cell prints the row (its kind and presses), the store (the parts standing,
    // the parts a served try confirmed, the try's record, the outcome notes, the row's ONE record), and whether any turn goes by itself; each
    // judged against the laws (lawAxis, PURE: r8829's words). ══
    const OUTS = {
      'served': { mark: 'week', model: 'sonnet', end: 'served', base: { row: 'served', presses: [], parts: 1, served: 1, try: false, rec: 'served' } },
      'failed, every part ended': { mark: 'week', model: 'sonnet', end: 'refused-week', base: { row: 'failed', presses: ['dismiss'], parts: 0, served: 0, try: false, rec: 'failed' } },
      'failed, a part standing': { mark: 'both', model: 'fable', end: 'refused-cap', base: { row: 'failed', presses: ['undo'], parts: 1, served: 0, try: false, rec: 'failed' } },
      'a part not marked refused': { mark: 'week', model: 'sonnet', end: 'refused-5h', base: { row: 'refused-other', presses: ['retry'], parts: 1, served: 0, try: false, rec: 'refused-other' } },
      'not sent': { mark: 'week', model: 'sonnet', end: 'breaker', base: { row: 'not-run', presses: ['retry'], parts: 1, served: 0, try: false, rec: 'not-run' } },
      'no answer': { mark: 'week', model: 'sonnet', end: 'fallback', base: { row: 'no-answer', presses: ['retry'], parts: 1, served: 0, try: false, rec: 'no-answer' } },
      'still trying': { mark: 'week', model: 'sonnet', end: null, base: { row: 'trying', presses: [], parts: 1, served: 0, try: true, rec: 'trying' } },
    };
    const CHAIN_A = 'a restart, then a wall, then a new start', CHAIN_B = 'a restart inside the ninety seconds, then a wall';   // r8830: chains of two acts
    const NEXTS = ['Dismiss', 'Undo', 'Try again', 'the mark pressed again', 'a restart', 'another conversation walls', CHAIN_A, CHAIN_B];
    const PRESS_ANSWERS = ['moved', 'waiting', 'nobody', 'not-sent'];
    // THE LAWS, in r8829's words → what each cell must show (only the keys named are judged)
    const lawAxis = (o, n) => {
      const B = OUTS[o].base;
      if (n === 'Dismiss') return { answer: 'done', row: null, rec: null, notes: 0, parts: B.parts, try: B.try, auto: 0 };   // (1): no line, no button, no note, no record
      if (n === 'Undo') return { answer: 'done', row: null, rec: null, notes: 0, parts: 0, served: 0, try: false, auto: 0 };   // (1): nothing of the mark remains anywhere
      if (n === 'Try again') return o === 'still trying' ? { answer: 'joined', row: 'trying', try: true, auto: 0 } : B.parts - B.served === 0 ? { answer: 'no-mark', row: B.row, presses: B.presses, auto: 0 } : { answerIn: PRESS_ANSWERS, auto: 0 };
      if (n === 'the mark pressed again') return o === 'still trying' ? { answer: 'joined', afterServed: { served: 1, row: 'served', none: false }, auto: 0 } : o === 'served' ? { answer: 'confirmed', row: 'served', served: 1, auto: 0 } : { answerIn: PRESS_ANSWERS, auto: 0 };   // (3): the same claim · r8830 (b): a confirmed part stays confirmed
      if (n === 'a restart') return o === 'still trying' ? { row: 'no-answer', rec: 'no-answer', try: false, auto: 0 } : { row: B.row, presses: B.presses, rec: B.rec, try: false, auto: 0 };   // (2): no sentence changes
      if (n === CHAIN_A || n === CHAIN_B) return o === 'not sent' ? { proofs: 1, ...(n === CHAIN_A ? { start: 0 } : {}) } : o === 'served' ? { proofs: 0, usable: 1, ...(n === CHAIN_A ? { start: 0 } : {}) } : { proofs: 0, usable: 0, tOn: 'X', ...(n === CHAIN_A ? { start: 0 } : {}) };   // r8830 A: nought by itself after any SENT try, whatever restart came between
      return o === 'served' ? { usable: 1, proofs: 0 } : o === 'not sent' ? { proofs: 1 } : { usable: 0, tOn: 'X', proofs: 0 };   // (4): no turn by itself after a SENT try (served: the pool's own road — t armed «switched to a usable account», its gate moves it)
    };
    const observe = (v, st, x = {}) => {
      const row = v.eng.markTryRowFor(v.M) || null, wd = row ? AW.markTryRowWords(row, { name: 'Home' }) : null, c = st.get(v.M);
      return { row: row ? row.kind : null, presses: wd ? wd.presses.map((p) => p.act) : [], parts: c ? Object.keys(c.lanes).length : 0, served: c ? Object.values(c.lanes).filter((e) => e && e.servedAt).length : 0,
        try: !!st.tryOf(v.M), notes: st.outcomesOf(v.M).length, rec: (st.tryRowOf(v.M) || {}).kind || null, ...x };
    };
    const autoOf = (v) => v.batches.filter((b) => !b.pressed).length + v.arms.filter((a) => a.cause && a.cause.kind === 'mark-proof').length;
    const axisRun = async (o, n, { E = engReal, S = null } = {}) => {
      const O = OUTS[o], lanes0 = Object.keys(MARKS[O.mark]);
      const v = world({ E, mark: MARKS[O.mark], readM: readFor(O.mark), batchAnswer: O.end === 'breaker' ? (oo) => ({ ok: true, planned: 0, skipped: [{ id: oo.markTry && oo.markTry.sid, why: 'quarantined' }] }) : null });
      if (!v) return null;
      const st = (S || RCS).at(v.dataDir);
      const s = v.mk('a', v.X, O.model); s._stoppedBy = { kind: 'quota', at: Date.now() - 30 * 60e3, refusedAt: Date.now() - 30 * 60e3, memberId: v.X, bucket: 'sevenDay' };
      const r0 = v.cap(() => v.eng.claimPressTest(v.M, lanes0, { pressed: 'press-1' })) || {};
      if (r0.code === 'moved') {
        const g = await v.capA(() => v.eng.beforeAutoResumeFire('a', s, { personAsked: true }));
        if (g) await v.deliver('a');
        const refuse = (type, banner = null) => v.capture(s, type, banner ? { banner } : {});   // r8868 (3): the real capture (the rate-limit event, the banner where it is the source, the turn's end)
        if (O.end === 'served') { v.eng.noteServedModel(s, 'sonnet'); v.cap(() => v.eng.noteTurnEnd(s)); }
        else if (O.end === 'refused-week') { refuse('seven_day'); st.noteLanesRead(v.M, [{ lane: 'plan:7d', at: Date.now(), refused: true, usedPct: 100 }]); }   // the capture states the refused lane (rate-limit-capture's write)
        else if (O.end === 'refused-cap') { refuse('seven_day', FABLE_BANNER); st.noteLanesRead(v.M, [{ lane: 'model:fable', at: Date.now(), refused: true, usedPct: 100 }]); }
        else if (O.end === 'refused-5h') refuse('five_hour');
        else if (O.end === 'fallback') { v.eng.noteServedModel(s, 'sonnet-4'); v.eng.noteModelFallback(s, 'sonnet', 'haiku'); v.cap(() => v.eng.noteTurnEnd(s)); }
      }
      await new Promise((res) => setImmediate(res));
      const before = observe(v, st), auto0 = autoOf(v);
      let answer = null, w = v, x = {};
      if (n === 'Dismiss') { const d = st.dismiss(v.M, null); answer = d ? 'done' : 'nothing'; }   // the route's own call: the row's Dismiss carries no lane
      else if (n === 'Undo') { const u = st.withdraw(v.M); v.eng.markTryWithdrawn(v.M); answer = u ? 'done' : 'nothing'; }   // the route's two calls
      else if (n === 'Try again') {   // the route: the parts still marked and not confirmed, then the same road
        const c = st.get(v.M), left = Object.entries((c && c.lanes) || {}).filter(([, e]) => !(e && e.servedAt)).map(([l]) => l);
        answer = left.length ? ((v.cap(() => v.eng.claimPressTest(v.M, left, { pressed: 'press-2' })) || {}).code || null) : 'no-mark';
      } else if (n === 'the mark pressed again') {   // the mark route: the store's claim, then the press
        const raw = JSON.parse(fs.readFileSync(path.join(v.cacheDir, v.M + '.json'), 'utf8'));
        const c2 = st.claim(v.M, lanes0, raw);
        answer = c2.ok ? ((v.cap(() => v.eng.claimPressTest(v.M, c2.lanes, { pressed: 'press-2' })) || {}).code || null) : 'claim:' + c2.code;
        if (o === 'still trying') {   // the try's turn now ends, served on M
          v.eng.noteServedModel(s, 'sonnet'); v.cap(() => v.eng.noteTurnEnd(s)); await new Promise((res) => setImmediate(res));
          const c3 = st.get(v.M), rr = v.eng.markTryRowFor(v.M) || {};
          x.afterServed = { served: c3 ? Object.values(c3.lanes).filter((e) => e && e.servedAt).length : 0, row: rr.kind || null, none: !!rr.none };
        }
      } else if (n === 'a restart') { w = world({ E, reuse: v }); w.eng.markTryRecover(); }   // a fresh engine over the same stores; the conversation not back
      else if (n === CHAIN_A || n === CHAIN_B) {   // r8830: a fresh hub over the same stores — its recovery run (A) or not yet (B: inside the ninety seconds) — then a wall, then a start
        w = world({ E, reuse: v }); if (n === CHAIN_A) w.eng.markTryRecover();
        const t = w.mk('t', w.X, 'sonnet'); w.wall(t, w.X); x.tOn = w.on('t'); x.proofs = w.proofArms('t').length; x.usable = w.arms.filter((a) => a.id === 't' && /usable account/.test(String(a.why || ''))).length;
        if (n === CHAIN_A) { const n0 = w.lines.length; w.cap(() => w.eng.poolChooserForModel(w.P, { model: 'sonnet' })); x.start = w.lines.slice(n0).filter((l) => /this spawn is that mark's one proof/.test(l)).length; }
      }
      else { const t = v.mk('t', v.X, 'sonnet'); v.wall(t, v.X); x.tOn = v.on('t'); x.proofs = v.proofArms('t').length; x.usable = v.arms.filter((a) => a.id === 't' && /usable account/.test(String(a.why || ''))).length; }
      await new Promise((res) => setImmediate(res));
      const after = observe(w, st, x);
      return { before, after: { ...after, answer, auto: autoOf(v) - auto0 + (w !== v ? autoOf(w) : 0) } };
    };
    const judgeAxis = (law, got) => !!got && Object.entries(law).every(([k, want]) => {
      if (k === 'answerIn') return want.includes(got.after.answer);
      if (k === 'afterServed') return !!got.after.afterServed && Object.entries(want).every(([k2, w2]) => J(got.after.afterServed[k2]) === J(w2));
      return J(got.after[k]) === J(want);
    });
    const axis = [], axisWrong = [];
    for (const o of Object.keys(OUTS)) {
      const base = await axisRun(o, 'a restart');   // the outcome itself, before anything follows, judged once
      const B = OUTS[o].base;
      if (!base || !Object.entries(B).every(([k, want]) => J(base.before[k]) === J(want))) axisWrong.push({ cell: `${o} · (the outcome itself)`, law: B, got: base && base.before });
      for (const n of NEXTS) {
        const law = lawAxis(o, n), got = n === 'a restart' ? base : await axisRun(o, n);
        const okC = judgeAxis(law, got);
        axis.push({ o, n, got, ok: okC, law });
        if (!okC) axisWrong.push({ cell: `${o} · ${n}`, law, got: got && got.after });
      }
    }
    // r8830 B: STILL TRYING × the mark pressed again for the same parts, for fewer, for more, for another part — each then served, then a restart:
    // every part the try carries confirmed; the row and the conversation's link unchanged by the restart; no record of the try left
    const REMARKS = { 'the same parts': [['plan:7d', 'model:fable'], ['plan:7d', 'model:fable']], 'fewer': [['plan:7d', 'model:fable'], ['plan:7d']], 'more': [['plan:7d'], ['plan:7d', 'model:fable']], 'another part': [['plan:7d'], ['model:fable']] };
    const remarkRun = async (kind, { E = engReal, S = null } = {}) => {
      const [first, again] = REMARKS[kind];
      // the member's ONLY bars are the parts marked first (a part marked only later reads 10 % — markable, never a bar to the first try)
      const v = world({ E, mark: Object.fromEntries(first.map((l) => [l, 100])), readM: first.includes('model:fable') ? readFor('both') : reading({ days: 2, u7: 1, fable: 0.1 }) }); if (!v) return null;
      const st = (S || RCS).at(v.dataDir);
      const s = v.mk('a', v.X, 'fable'); s._stoppedBy = { kind: 'quota', at: Date.now() - 30 * 60e3, refusedAt: Date.now() - 30 * 60e3, memberId: v.X, bucket: 'sevenDay' };
      const r0 = v.cap(() => v.eng.claimPressTest(v.M, first, { pressed: 'press-1' })) || {};
      if (r0.code !== 'moved') return { press: r0.code || null };
      if (await v.capA(() => v.eng.beforeAutoResumeFire('a', s, { personAsked: true }))) await v.deliver('a');
      await new Promise((res) => setTimeout(res, 2));   // the second press comes later than the first (its own stamp)
      const raw = JSON.parse(fs.readFileSync(path.join(v.cacheDir, v.M + '.json'), 'utf8'));
      const c2 = st.claim(v.M, again, raw);
      const answer = c2.ok ? ((v.cap(() => v.eng.claimPressTest(v.M, c2.lanes, { pressed: 'press-2' })) || {}).code || null) : 'claim:' + c2.code;
      v.eng.noteServedModel(s, 'fable'); v.cap(() => v.eng.noteTurnEnd(s)); await new Promise((res) => setImmediate(res));
      const w = world({ E, reuse: v }); w.eng.markTryRecover();
      const c3 = st.get(v.M), want = [...new Set([...first, ...again])].sort();
      return { answer, confirmed: c3 ? Object.keys(c3.lanes).filter((l) => c3.lanes[l].servedAt).sort() : [], want, row: (w.eng.markTryRowFor(v.M) || {}).kind || null, link: w.on('a'), try: !!st.tryOf(v.M) };
    };
    const remarks = [];
    for (const kind of Object.keys(REMARKS)) { const g = await remarkRun(kind); const okR = !!g && g.answer === 'joined' && J(g.confirmed) === J(g.want) && g.row === 'served' && g.link === 'M' && g.try === false; remarks.push({ kind, g, ok: okR }); if (!okR) axisWrong.push({ cell: `still trying · pressed again for ${kind}, served, a restart`, got: g }); }
    const fmt = (a) => `${String(a.row)}${a.presses && a.presses.length ? '[' + a.presses.join(',') + ']' : ''} · parts ${a.parts} (served ${a.served}) · try ${a.try ? 'on record' : '—'} · notes ${a.notes} · record ${a.rec || '—'} · by itself ${a.auto}${a.tOn ? ` · t on ${a.tOn}, proofs ${a.proofs}, a usable arm ${a.usable}` : ''}${a.start !== undefined ? ` · a new start proving on it ${a.start}` : ''}${a.afterServed ? ` · then served: confirmed ${a.afterServed.served}, row ${a.afterServed.row}${a.afterServed.none ? ' (none)' : ''}` : ''}`;
    console.log(`  THE TABLE's SECOND AXIS (主开发 r8829): the try's outcome × what comes next — the act's answer · the row [its presses] · the store · whether any turn goes by itself («≠» the law where it differs):`);
    const fmtR = (g) => (g ? `${String(g.answer).padEnd(9)} confirmed ${J(g.confirmed)} of ${J(g.want)} · after the restart: row ${g.row}, link on ${g.link}, try ${g.try ? 'on record' : '—'}` : 'null');
    for (const o of Object.keys(OUTS)) {
      const b = (axis.find((x) => x.o === o) || {}).got;
      console.log(`    ${(o + ' · (the outcome itself)').padEnd(58)} ${''.padEnd(9)} ${b ? fmt({ ...b.before, auto: 0 }) : 'null'}`);
      for (const x of axis.filter((y) => y.o === o)) console.log(`    ${(o + ' · ' + x.n).padEnd(58)} ${String(x.got && x.got.after.answer).padEnd(9)} ${x.got ? fmt(x.got.after) : 'null'}${x.ok ? '' : '  ≠ ' + J(x.law)}`);
      if (o === 'still trying') for (const r of remarks) console.log(`    ${('still trying · pressed again for ' + r.kind + ', served, a restart').padEnd(58)} ${fmtR(r.g)}${r.ok ? '' : '  ≠ every part confirmed, row served, link on M, no record'}`);
    }
    ck(`mark try THE SECOND AXIS (r8829): every cell (${axis.length} + ${Object.keys(OUTS).length} outcomes) equals the laws — after one Dismiss or Undo nothing of the mark remains (no line, no button, no note, no record); a restart changes no sentence (only a try whose turn truly gave nothing says «no answer»); the mark pressed again while its try is out is the same claim (its served turn confirms it); no turn goes by itself after a SENT try (only a try not sent gives the mark's one proof back) (${axisWrong.length} differ: ${J(axisWrong.slice(0, 3))})`,
      axisWrong.length === 0 && axis.length === 56 && remarks.length === 4);
    // THE NAMED CELLS OF THE CURE ROUND (r8829 (5) (6) (8))
    const named = {};
    const pressTo = async (v, sid, s) => { v.cap(() => v.eng.claimPressTest(v.M, ['plan:7d'], { pressed: 'p' })); return v.capA(() => v.eng.beforeAutoResumeFire(sid, s, { personAsked: true })); };
    const noFamily = async (E = engReal) => {   // (5): a conversation started on the default model, waiting across a restart — no family known before its try
      const v = world({ E, mark: MARKS.week, readM: readFor('week') }); if (!v) return null;
      const s = v.mk('a', v.X, null); s._stoppedBy = { kind: 'quota', at: Date.now() - 30 * 60e3, refusedAt: Date.now() - 30 * 60e3, memberId: v.X, bucket: 'sevenDay' };
      const g = await pressTo(v, 'a', s); if (g) await v.deliver('a');
      v.eng.noteServedModel(s, 'sonnet'); v.cap(() => v.eng.noteTurnEnd(s)); await new Promise((res) => setImmediate(res));
      const c = RCS.at(v.dataDir).get(v.M);
      return { gate: g, row: (v.eng.markTryRowFor(v.M) || {}).kind || null, confirmed: c ? Object.keys(c.lanes).filter((l) => c.lanes[l].servedAt) : [] };
    };
    named.noFamily = await noFamily();
    const batchDrop = async (E = engReal) => {   // (6): the gate passed, the batch then handed nothing (the person typed in the gap) — and an undo before the hand
      const v = world({ E, mark: MARKS.week, readM: readFor('week') }); if (!v) return null;
      const s = v.mk('a', v.X, 'sonnet'); s._stoppedBy = { kind: 'quota', at: Date.now() - 30 * 60e3, refusedAt: Date.now() - 30 * 60e3, memberId: v.X, bucket: 'sevenDay' };
      const g = await pressTo(v, 'a', s); v.batchEnd('a', 'running');
      const out = { gate: g, row: (v.eng.markTryRowFor(v.M) || {}).kind || null, why: (v.eng.markTryRowFor(v.M) || {}).why || null, on: v.on('a'), record: RCS.at(v.dataDir).tryOf(v.M) };
      const v2 = world({ E, mark: MARKS.week, readM: readFor('week') });
      const s2 = v2.mk('a', v2.X, 'sonnet'); s2._stoppedBy = { kind: 'quota', at: Date.now() - 30 * 60e3, refusedAt: Date.now() - 30 * 60e3, memberId: v2.X, bucket: 'sevenDay' };
      await pressTo(v2, 'a', s2); RCS.at(v2.dataDir).withdraw(v2.M); v2.eng.markTryWithdrawn(v2.M);
      out.undo = { handed: await v2.deliver('a'), on: v2.on('a'), row: (v2.eng.markTryRowFor(v2.M) || {}).kind || null };
      return out;
    };
    named.batchDrop = await batchDrop();
    const pickGo = async (E = engReal) => {   // (8): the conversation that waited longest cannot go (no verb / its breaker): the next is picked
      const v = world({ E, mark: MARKS.week, readM: readFor('week') }); if (!v) return null;
      for (const [id, ago] of [['o', 90], ['n', 5]]) { const s = v.mk(id, v.X, 'sonnet'); s._stoppedBy = { kind: 'quota', at: Date.now() - ago * 60e3, refusedAt: Date.now() - ago * 60e3, memberId: v.X, bucket: 'sevenDay' }; }
      v.noGo.add('o');
      const r = v.cap(() => v.eng.claimPressTest(v.M, ['plan:7d'], { pressed: 'p' })) || {};
      return { code: r.code || null, sid: v.batches[0] ? v.batches[0].sid : null };
    };
    named.pick = await pickGo();
    ck(`mark try THE CURE's NAMED CELLS (r8829 (5) (6) (8)): a conversation with no model known before its try, served by Home, counts as served (the turn's own family); a try whose batch handed nothing after its gate says «not tried» with its link back and no record — and an undo before the hand hands nothing; the pick passes over a conversation that cannot go (${J(named)})`,
      !!named.noFamily && named.noFamily.row === 'served' && J(named.noFamily.confirmed) === J(['plan:7d'])
      && !!named.batchDrop && named.batchDrop.gate === true && named.batchDrop.row === 'not-run' && named.batchDrop.why === 'typed' && named.batchDrop.on === 'X' && named.batchDrop.record === null
      && named.batchDrop.undo.handed === false && named.batchDrop.undo.on === 'X' && named.batchDrop.undo.row === null
      && !!named.pick && named.pick.code === 'moved' && named.pick.sid === 'n');
    // THE CURE's REDS (r8829): each a patched copy of the real engine or of the real store (the engine's own require pointed at it); the
    // second axis — or its named cell — reads each one
    const STORE_SRC = fs.readFileSync(path.resolve('src/usage-reset-claim.js'), 'utf8');
    const STORE_REQ = "require('../usage-reset-claim.js').at(path.dirname(USAGE_CACHE_DIR))";
    const withStore = (tag, storeSwaps, engSwaps = []) => {
      let x = STORE_SRC;
      for (const [a, b] of storeSwaps) { const nn = x.split(a).length - 1; if (nn !== 1) { ck(`mark try RED (${tag}): its store anchor hits once — found ${nn}: ${J(a.slice(0, 90))}`, false); return null; } x = x.replace(a, b); }
      const file = MPM.write('src/usage-reset-claim.js', x, tag + '-store');
      const E = engRed(tag, [[STORE_REQ, `require(${J(file)}).at(path.dirname(USAGE_CACHE_DIR))`], ...engSwaps]);
      return E ? { E, S: require(file) } : null;
    };
    const axisRed = async (tag, mk, o, n, judge) => { const m = mk(); const got = m && m.E ? await axisRun(o, n, m) : null; return { tag, got: got && got.after, red: !!got && judge(got.after) }; };
    const cureReds = [
      await axisRed('dismiss-keeps-the-line', () => withStore('dismiss-keeps-the-line', [['    if (hadRow) delete state.rows[k];', '    /* RED: the row\'s record kept */']]), 'failed, every part ended', 'Dismiss', (g) => g.row === 'failed'),
      await axisRed('undo-keeps-the-failure', () => withStore('undo-keeps-the-failure', [['    delete state.claims[k]; delete state.outcomes[k]; delete state.rows[k];', '    delete state.claims[k];   /* RED: the release — the notes and the row kept */']]), 'failed, a part standing', 'Undo', (g) => g.row === 'failed'),
      await axisRed('restart-rewrites-a-refusal', () => ({ E: engRed('restart-rewrites-a-refusal', [["  try { resetClaimsStore().clearTry(mp.member, sid); } catch { }   // r8829 (2) / r8830 B", "  /* RED: the try's record kept */   // r8829 (2) / r8830 B"], ["  if (r0 && ['failed', 'served', 'refused-other'].includes(r0.kind) && (Number(r0.at) || 0) >= Number(t.sentAt)) { st.clearTry(key, t.sid); return; }", '  /* RED: no answer on record is read */']]) }), 'failed, a part standing', 'a restart', (g) => g.row === 'no-answer'),
      await axisRed('re-mark-strands-the-try', () => withStore('re-mark-strands-the-try', [['      if (!e || !(Number(e.at) >= Number(stamp))) continue;', '      if (!e || Number(e.at) !== Number(stamp)) continue;   /* RED: the release — a re-mark is another claim */']], [["    if (mp0 && mp0.cause === 'press') return markTryJoin(key, out, mp0, marked);", "    /* RED: the release — a second press is another claim */"]]), 'still trying', 'the mark pressed again', (g) => !!g.afterServed && g.afterServed.served === 0),
      await axisRed('confirmed-over-nothing', () => withStore('confirmed-over-nothing', [['      if (!e || !(Number(e.at) >= Number(stamp))) continue;', '      if (!e || Number(e.at) !== Number(stamp)) continue;   /* RED: a re-mark is another claim */']], [["    if (mp0 && mp0.cause === 'press') return markTryJoin(key, out, mp0, marked);", "    /* RED: the release — a second press is another claim */"], ["  markTryRow(mp.member, { kind: 'served', title: mp.title || null, at, ...(done.length ? {} : { none: true }) });", "  markTryRow(mp.member, { kind: 'served', title: mp.title || null, at });   /* RED: «confirmed» whatever was */"]]), 'still trying', 'the mark pressed again', (g) => !!g.afterServed && g.afterServed.served === 0 && g.afterServed.none === false),
      // r8830 A's RED, the release of this cure: the sending marks nothing spent (the live end alone did) — a restart then gives the proof back
      await axisRed('spent-not-at-the-sending', () => withStore('spent-not-at-the-sending', [['    for (const l of Object.keys(c.try.parts)) { const e = c.lanes[l]; if (e && !e.servedAt && !e.triedAt) e.triedAt = Number(sentAt); }   // r8836: an earlier sending\'s spent fact is never overwritten (its own unsend could not then take it)', '    /* RED: the release of this cure — the sending marks nothing spent */']]), 'no answer', CHAIN_A, (g) => g.proofs === 1),
      await axisRed('spent-not-at-the-sending (inside the ninety seconds)', () => withStore('spent-not-at-the-sending-90', [['    for (const l of Object.keys(c.try.parts)) { const e = c.lanes[l]; if (e && !e.servedAt && !e.triedAt) e.triedAt = Number(sentAt); }   // r8836: an earlier sending\'s spent fact is never overwritten (its own unsend could not then take it)', '    /* RED: the release of this cure — the sending marks nothing spent */']]), 'still trying', CHAIN_B, (g) => g.proofs === 1),
    ];
    const noFamRed = await (async () => { const E = engRed('family-known-first', [['  const fam0 = mp.family || fams[0] || null;', '  const fam0 = mp.family || null;   /* RED: a family known before the try only */']]); return E ? noFamily(E) : null; })();
    cureReds.push({ tag: 'family-known-first', got: noFamRed, red: !!noFamRed && noFamRed.row === 'no-answer' });
    const dropRed = await (async () => { const E = engRed('trying-after-a-drop', [["  if (_markProofs.get(sid) !== mp) return;   // already ended (its gate, an undo)\n  try { resetClaimsStore().unsend(", '  return;   /* RED: the batch\'s drop not heard */\n  try { resetClaimsStore().unsend(']]); return E ? batchDrop(E) : null; })();
    cureReds.push({ tag: 'trying-after-a-drop', got: dropRed && { row: dropRed.row, on: dropRed.on }, red: !!dropRed && dropRed.row === 'trying' });
    const pickRed = await (async () => { const E = engRed('pick-cannot-go', [[' || _markProofs.has(sid) || !canGo(sid)) continue;', ' || _markProofs.has(sid)) continue;   /* RED: any stopped one */']]); return E ? pickGo(E) : null; })();
    cureReds.push({ tag: 'pick-cannot-go', got: pickRed, red: !!pickRed && pickRed.sid === 'o' });
    // r8830 B's REDS, the release of this cure: one stamp for every part (the newest — the release's markAt) leaves the older part unconfirmed;
    // a record no end clears (and no answer read at the boot) turns a served try into «no answer» at the restart
    const remarkRed = async (tag, mk, kind, judge) => { const m = mk(); const g = m && m.E ? await remarkRun(kind, m) : null; return { tag, got: g, red: !!g && judge(g) }; };
    cureReds.push(await remarkRed('one-stamp-for-every-part', () => ({ E: engRed('one-stamp-for-every-part', [['done = st.confirmLanes(mp.member, mp.parts, at);', "done = st.confirmLanes(mp.member, Object.fromEntries(Object.keys(mp.parts).map((l) => [l, Math.max(0, ...markLanesOf(mp.member, '*').map((k) => Number(k.split('|')[2]) || 0))])), at);   /* RED: one stamp for every part (the release's newest) */"]]) }), 'fewer', (g) => g.confirmed.length < g.want.length));
    cureReds.push(await remarkRed('a-record-left-behind', () => withStore('a-record-left-behind', [['    delete c.try;\n', '    /* RED: the try\'s record kept */\n']], [["  if (r0 && ['failed', 'served', 'refused-other'].includes(r0.kind) && (Number(r0.at) || 0) >= Number(t.sentAt)) { st.clearTry(key, t.sid); return; }", '  /* RED: no answer on record is read */']]), 'the same parts', (g) => g.row !== 'served'));
    for (const r of cureReds) ck(`mark try RED (r8829 / r8830, ${r.tag}): the table reads the copy (${J(r.got)})`, r.red);
    // r8830 (c): a join by a conversation whose model is no longer known (a restart, the default model) keeps the cap part the try carried
    {
      const v = world({ mark: MARKS.both, readM: readFor('both') });
      if (v) {
        const st = RCS.at(v.dataDir), s = v.mk('a', v.X, 'fable'); s._stoppedBy = { kind: 'quota', at: Date.now() - 30 * 60e3, refusedAt: Date.now() - 30 * 60e3, memberId: v.X, bucket: 'sevenDay' };
        v.cap(() => v.eng.claimPressTest(v.M, ['plan:7d', 'model:fable'], { pressed: 'p' }));
        if (await v.capA(() => v.eng.beforeAutoResumeFire('a', s, { personAsked: true }))) await v.deliver('a');
        const w = world({ reuse: v }); const sa = { ...s, _isStreaming: true, _spawnModel: null, _pickedModel: null }; w.sessions.set('a', sa); w.eng.markTryRecover();
        const raw = JSON.parse(fs.readFileSync(path.join(v.cacheDir, v.M + '.json'), 'utf8'));
        await new Promise((res) => setTimeout(res, 2));
        const c2 = st.claim(v.M, ['plan:7d', 'model:fable'], raw);
        const answer = c2.ok ? ((w.cap(() => w.eng.claimPressTest(v.M, c2.lanes, { pressed: 'p2' })) || {}).code || null) : null;
        w.eng.noteServedModel(sa, 'fable'); w.cap(() => w.eng.noteTurnEnd(sa)); await new Promise((res) => setImmediate(res));
        const c3 = st.get(v.M), conf = c3 ? Object.keys(c3.lanes).filter((l) => c3.lanes[l].servedAt).sort() : [];
        ck(`mark try (r8830 (c)): after a restart its conversation's model is not known; a press joins the try and its served turn confirms the cap part it carried too (${J({ answer, conf })})`, answer === 'joined' && J(conf) === J(['model:fable', 'plan:7d']));
      }
    }
    // ══ THE THIRD CURE (主开发 r8836): LAW C — THE STORE's RECORD OF A TRY IS THE TRY. Still trying, a restart, then INSIDE the boot's ninety
    // seconds (the timer not run): the try's turn served, refused, or the mark pressed again (then the try silent at the timer and a later pick
    // the batch does not hand — and another conversation's wall). Each red: the tip before it ══
    const ninety = async (act, { E = engReal, S = null } = {}) => {
      const v = world({ E, mark: MARKS.week, readM: readFor('week') }); if (!v) return null;
      const st = (S || RCS).at(v.dataDir);
      const s = v.mk('a', v.X, 'sonnet'); s._stoppedBy = { kind: 'quota', at: Date.now() - 30 * 60e3, refusedAt: Date.now() - 30 * 60e3, memberId: v.X, bucket: 'sevenDay' };
      const b = v.mk('b', v.X, 'sonnet'); b._stoppedBy = { kind: 'quota', at: Date.now() - 10 * 60e3, refusedAt: Date.now() - 10 * 60e3, memberId: v.X, bucket: 'sevenDay' };
      v.cap(() => v.eng.claimPressTest(v.M, ['plan:7d'], { pressed: 'p' }));
      if (await v.capA(() => v.eng.beforeAutoResumeFire('a', s, { personAsked: true }))) await v.deliver('a');
      const w = world({ E, reuse: v }); const sa = { ...s, _isStreaming: true }; w.sessions.set('a', sa); w.sessions.set('b', { ...b });   // the hub restarted, its conversations back; its timer not run
      const out = {};
      if (act === 'served') {
        w.eng.noteServedModel(sa, 'sonnet'); w.cap(() => w.eng.noteTurnEnd(sa)); await new Promise((res) => setImmediate(res));
        const c = st.get(v.M); out.row = (w.eng.markTryRowFor(v.M) || {}).kind || null; out.confirmed = c ? Object.keys(c.lanes).filter((l) => c.lanes[l].servedAt).length : 0;
        out.usable = w.eng.quotaVerdictFor(w.P, { model: 'sonnet', only: v.M }).usable === true;
      } else if (act === 'refused') {
        w.capture(sa, 'seven_day');   // r8868 (3): the real capture
        const r = w.eng.markTryRowFor(v.M) || {}; out.row = r.kind || null; out.presses = r.kind ? (AW.markTryRowWords(r, { name: 'Home' }) || { presses: [] }).presses.map((p) => p.act) : [];
      } else {
        const raw = JSON.parse(fs.readFileSync(path.join(v.cacheDir, v.M + '.json'), 'utf8'));
        await new Promise((res) => setTimeout(res, 2));
        const c2 = st.claim(v.M, ['plan:7d'], raw);
        out.answer = c2.ok ? ((w.cap(() => w.eng.claimPressTest(v.M, c2.lanes, { pressed: 'p2' })) || {}).code || null) : 'claim:' + c2.code;
        out.record = (st.tryOf(v.M) || {}).sid || null; out.sent = w.batches.length;
        sa._isStreaming = false; w.eng.markTryRecover();   // the try's conversation silent at the boot's timer: «no answer» (its parts stay spent)
        w.cap(() => w.eng.claimPressTest(v.M, ['plan:7d'], { pressed: 'p3' }));   // a later press picks another conversation…
        out.later = w.batches.length ? w.batches[w.batches.length - 1].sid : null;
        if (out.later) { if (await w.capA(() => w.eng.beforeAutoResumeFire(out.later, w.sessions.get(out.later), { personAsked: true }))) await w.sendThenDrop(out.later); }   // …stamped, then not handed
        const t = w.mk('t', w.X, 'sonnet'); w.wall(t, w.X); out.proofs = w.proofArms('t').length;
      }
      return out;
    };
    const nine = { served: await ninety('served'), refused: await ninety('refused'), again: await ninety('again') };
    const nineOk = !!nine.served && nine.served.row === 'served' && nine.served.confirmed === 1 && nine.served.usable === true
      && !!nine.refused && nine.refused.row === 'failed' && nine.refused.presses.length === 1
      && !!nine.again && nine.again.answer === 'joined' && nine.again.record === 'a' && nine.again.sent === 0 && nine.again.later === 'b' && nine.again.proofs === 0;
    console.log(`  THE THIRD CURE's CELLS (r8836 C): still trying · a restart, then inside the ninety seconds —`);
    for (const [k, g] of Object.entries(nine)) console.log(`    ${k.padEnd(9)} ${J(g)}`);
    ck(`mark try (r8836 C) THE RECORD IS THE TRY: inside the boot's ninety seconds the try's turn SERVED is heard (row served, its part confirmed, the pool reads Home usable), REFUSED is heard (failed with its press), and the mark pressed again JOINS it (one record, nothing sent) — then, the try silent at the timer and a later pick stamped but not handed, another conversation's wall sends nothing by itself (${J(nine)})`, nineOk);
    const RECORD_RED_ENG = [['  if (inMem) return inMem.cause === \'press\' ? inMem : null;\n', '  if (inMem) return inMem.cause === \'press\' ? inMem : null;\n  return null;   /* RED: the tip before r8836 — memory only */\n'], ['  { let t = null; try { t = resetClaimsStore().tryOf(key); } catch { t = null; }', '  { let t = null;   /* RED: the record not read at the press */']];
    const RECORD_RED_STORE = [['    if (c.try && c.try.sentAt && c.try.sid !== String(sid)) return false;   // 主开发 r8836 C: a record that was SENT is never replaced by another try', '    /* RED: a sent record replaced */']];
    const nineRed = async (tag, act, judge, mk) => { const m = mk(); const g = m && m.E ? await ninety(act, m) : null; return { tag, got: g, red: !!g && judge(g) }; };
    const reds3 = [
      await nineRed('record-not-the-try (served)', 'served', (g) => g.row !== 'served', () => ({ E: engRed('record-not-the-try-s', RECORD_RED_ENG) })),
      await nineRed('record-not-the-try (refused)', 'refused', (g) => g.row !== 'failed', () => ({ E: engRed('record-not-the-try-r', RECORD_RED_ENG) })),
      await nineRed('record-not-the-try (pressed again)', 'again', (g) => g.answer !== 'joined' || g.sent > 0, () => withStore('record-not-the-try-a', RECORD_RED_STORE, RECORD_RED_ENG)),
      await nineRed('a-later-sending-takes-the-spent-fact', 'again', (g) => g.proofs === 1, () => withStore('later-sending-overwrites', [['    for (const l of Object.keys(c.try.parts)) { const e = c.lanes[l]; if (e && !e.servedAt && !e.triedAt) e.triedAt = Number(sentAt); }', '    for (const l of Object.keys(c.try.parts)) { const e = c.lanes[l]; if (e && !e.servedAt) e.triedAt = Number(sentAt); }   /* RED: the tip — a later sending overwrites */'], ...RECORD_RED_STORE], RECORD_RED_ENG)),
    ];
    for (const r of reds3) ck(`mark try RED (r8836, ${r.tag}): the cell reads the copy (${J(r.got)})`, r.red);
    // r8836 D (the engine): an Undo inside the sending's durable wait puts the link back — the try is SENT in memory only once on disk
    const undoInWait = async (E = engReal) => {
      const v = world({ E, mark: MARKS.week, readM: readFor('week') }); if (!v) return null;
      const s = v.mk('a', v.X, 'sonnet'); s._stoppedBy = { kind: 'quota', at: Date.now() - 30 * 60e3, refusedAt: Date.now() - 30 * 60e3, memberId: v.X, bucket: 'sevenDay' };
      v.cap(() => v.eng.claimPressTest(v.M, ['plan:7d'], { pressed: 'p' }));
      const g = await v.capA(() => v.eng.beforeAutoResumeFire('a', s, { personAsked: true }));
      const mt = v.tries[v.tries.length - 1]; const p = mt.sending();   // the sending's durable wait begins…
      RCS.at(v.dataDir).withdraw(v.M); v.eng.markTryWithdrawn(v.M);   // …and the person's Undo lands inside it
      const go = await p;
      return { gate: g, handed: go, on: v.on('a') };
    };
    const uw = await undoInWait();
    const uwRed = await (async () => { const E = engRed('sent-before-the-disk', [['  let durable = false; try { durable = (await st.persisted()) !== false; } catch { durable = false; }\n  if (_markProofs.get(sid) !== mp) return false;', '  mp.sentAt = at;   /* RED: the tip — SENT in memory before the disk */\n  let durable = false; try { durable = (await st.persisted()) !== false; } catch { durable = false; }\n  if (_markProofs.get(sid) !== mp) return false;']]); return E ? undoInWait(E) : null; })();
    ck(`mark try (r8836 D): an Undo inside the sending's wait hands nothing and puts the link back (${J(uw)}); its RED, SENT in memory before the disk, leaves the link on Home (${J(uwRed)})`, !!uw && uw.handed === false && uw.on === 'X' && !!uwRed && uwRed.on === 'M');
    // r8836 should: a reading that answered every part before the sending says so — never «its record could not be written»
    {
      const v = world({ mark: MARKS.week, readM: readFor('week') });
      if (v) {
        const s = v.mk('a', v.X, 'sonnet'); s._stoppedBy = { kind: 'quota', at: Date.now() - 30 * 60e3, refusedAt: Date.now() - 30 * 60e3, memberId: v.X, bucket: 'sevenDay' };
        v.cap(() => v.eng.claimPressTest(v.M, ['plan:7d'], { pressed: 'p' }));
        await v.capA(() => v.eng.beforeAutoResumeFire('a', s, { personAsked: true }));
        RCS.at(v.dataDir).noteLanesRead(v.M, [{ lane: 'plan:7d', at: Date.now() + 1000, usedPct: 1 }]);   // a reading shows the reset: the mark is answered first
        const handed = await v.deliver('a');
        const rr = RCS.at(v.dataDir).tryRowOf(v.M) || {};
        ck(`mark try (r8836 should): a reading answered every part before the sending — the try says «a reading answered your reset mark first», not that its record could not be written (${J({ handed, row: rr.kind, why: rr.why })})`, handed === false && rr.kind === 'not-run' && rr.why === 'settled');
      }
    }
    // r8830 (d): a row aged out (a day) is said at the boot as aged out — never «malformed»
    {
      const d = fs.mkdtempSync(path.join(scr, 'aged-')), file = path.join(d, 'usage-reset-claims.json'), said = [];
      fs.writeFileSync(file, JSON.stringify({ v: 1, claims: {}, outcomes: {}, seen: {}, rows: { 'acct-old': { kind: 'failed', at: Date.now() - 2 * 86400e3, words: 'w' } } }));
      const st1 = RCS.create({ file, log: (l) => said.push(String(l)) }); await st1.persisted();
      const said2 = []; RCS.create({ file, log: (l) => said2.push(String(l)) });   // r8836 should: rewritten away ONCE — the next boot says nothing
      ck(`mark try (r8830 (d) / r8836): a row a day old is said as aged out at the boot, not as a malformed entry, and rewritten away once — the next boot says nothing (${J({ said, said2 })})`, said.some((l) => /aged out/.test(l)) && !said.some((l) => /malformed/.test(l)) && !said2.some((l) => /aged out/.test(l)));
    }
    // (6) THE REAL BATCH (src/server/auto-resume.js): the try is told `sending` just before its continue is handed and `ended` for a road that
    // hands nothing — a skip after its gate (the person typed in the gap), a refusal at the spend asked again, a try ended meanwhile
    {
      const AR_SRC = fs.readFileSync(path.resolve('src/server/auto-resume.js'), 'utf8');
      const batchScene = async (mod, { typed = false, reask = true, stopTry = false, stopInWait = false } = {}) => {
        const dir = fs.mkdtempSync(path.join(scr, 'arb-'));
        const active = new Map([['a', { backend: 'claude', mode: 'chat', pty: {}, name: 'A1', _slot: 'M', _stoppedBy: { kind: 'quota', at: Date.now() - 60000, resetsAt: Date.now() - 1000 } }]]);
        const log = [];
        let seq = 0;
        const ar = mod.create({ dataDir: dir, activeSessions: active, serverSetting: () => false,
          sendToSession: (id) => { log.push('sent:' + id); return true; }, fireIdentity: (id, s2) => ({ key: s2._slot, name: s2._slot }),
          beforeFire: (id, s2) => { if (typed) s2._isStreaming = true; return true; },
          authorizeSpendBatch: (items) => (items.length === 1 && !reask && log.some((l) => l === 'gate') ? { ok: false, why: 'spend-control-reached' } : { ok: true, holds: items.map((x) => ({ sessionId: x.id, identity: x.identity, hold: 'h' + (++seq) })) }),
          renewSpend() { }, releaseSpend() { }, noteBatchSpend() { }, wallVerdict: () => ({ usable: true, blockedUntil: 0 }), bulkPaceMs: 5, bulkGateWaitMs: 2000 });
        let r0 = null;
        r0 = ar.resumeBatch({ ids: ['a'], pressed: null, markTry: { sid: 'a', member: 'M', verdict: () => ({ usable: true }), sending: async () => { log.push('sending'); if (stopInWait) ar.stopBatch(r0.batchId); return !stopTry; }, ended: (why) => log.push('ended:' + why) } });   // r8836 D: a Stop asked inside the sending's wait
        log.push('gate');
        const until = Date.now() + 4000;
        while (Date.now() < until && !(ar.batchStatus(r0.batchId) || {}).done) await new Promise((res) => setTimeout(res, 10));
        return log.filter((l) => l !== 'gate');
      };
      const AR_MOD = require(path.resolve('src/server/auto-resume.js'));
      const sc = { handed: await batchScene(AR_MOD), typed: await batchScene(AR_MOD, { typed: true }), refused: await batchScene(AR_MOD, { reask: false }), undone: await batchScene(AR_MOD, { stopTry: true }) };
      ck(`mark try (r8829 (6)) THE REAL BATCH tells the try: handed ⇒ «sending» then the continue (${J(sc.handed)}); the person typed after its gate ⇒ «ended: running», nothing sent (${J(sc.typed)}); the spend asked again refuses ⇒ «ended» (${J(sc.refused)}); the try ended meanwhile ⇒ nothing handed (${J(sc.undone)})`,
        J(sc.handed) === J(['sending', 'sent:a']) && J(sc.typed) === J(['ended:running']) && sc.refused.length === 1 && /^ended:/.test(sc.refused[0]) && J(sc.undone) === J(['sending']));
      { const sw = await batchScene(AR_MOD, { stopInWait: true });
        const SW_FROM = "          if (rec.stopAsked) { putBack(); skip('stopped'); continue; }   // 主开发 r8836 D: a Stop (or auto-continue off for all) in the wait — nothing handed, its parts fresh\n";
        const SWR = AR_SRC.split(SW_FROM).length === 2 ? MPM.load('src/server/auto-resume.js', anchored(AR_SRC, SW_FROM, '', 'stop-in-the-wait'), 'stop-in-the-wait') : null;
        const swr = SWR ? await batchScene(SWR, { stopInWait: true }) : null;
        ck(`mark try (r8836 D): a Stop asked in the sending's wait hands nothing — the try told «ended: stopped» (${J(sw)}); its RED, the tip before it, hands the continue anyway (${J(swr)})`, J(sw) === J(['sending', 'ended:stopped']) && !!swr && swr.includes('sent:a')); }
      const HANDED = "        if (e.id === tryId) tryHanded = true;   // r8830 (a): a handed fact — whatever throws below, the try went\n", THROW = "        if (e.id === tryId) throw new Error('PLANT: a throw after the hand');\n";
      const PL = AR_SRC.split(HANDED).length === 2 ? MPM.load('src/server/auto-resume.js', anchored(AR_SRC, HANDED, HANDED + THROW, 'throw-after-hand'), 'throw-after-hand') : null;
      const PLR = AR_SRC.split(HANDED).length === 2 ? MPM.load('src/server/auto-resume.js', anchored(anchored(AR_SRC, HANDED, HANDED + THROW, 'throw-after-hand-red'), '        if (tryId && !settled.has(tryId) && !tryHanded) tryEnded(', '        if (tryId && !settled.has(tryId)) tryEnded(', 'throw-after-hand-red-guard'), 'throw-after-hand-red') : null;   // stale-pins: kept — the red's own text (the finally without the handed fact), never a pin of the product
      const tA = PL ? await batchScene(PL) : null, tR = PLR ? await batchScene(PLR) : null;
      ck(`mark try (r8830 (a)): a throw after the continue was handed never tells the try «not tried» — the turn went (${J(tA)}); its RED, without the handed fact, says it was lost (${J(tR)})`, !!tA && tA.includes('sent:a') && !tA.some((l) => /^ended:/.test(l)) && !!tR && tR.some((l) => /^ended:/.test(l)));
      const ARR = AR_SRC.split("if (e.id === tryId) tryEnded(why); };").length === 2 ? MPM.load('src/server/auto-resume.js', anchored(AR_SRC, "if (e.id === tryId) tryEnded(why); };", '};   /* RED: a skip not told */', 'batch-skip-untold'), 'batch-skip-untold') : null;
      const red = ARR ? await batchScene(ARR, { typed: true }) : null;
      ck(`mark try RED (r8829 (6), batch-skip-untold): a batch whose skip is not told leaves the try waiting — read (${J(red)})`, !!red && !red.some((l) => /^ended:running/.test(l)));
    }
    const AWS2 = fs.readFileSync(path.resolve('src/lib/account-wall-words.js'), 'utf8');
    // (7) NO USAGE READ FOLLOWS A MARK's PRESS, whatever its answer — the page's one rule (src/lib/account-wall-words.js claimAnswerAsksRead)
    {
      const codes = ['moved', 'joined', 'waiting', 'nobody', 'not-sent', 'checking', 'overage-in-use', 'paying-unknown', 'not-pressed'];
      const asks = codes.map((c) => AW.claimAnswerAsksRead({ ok: true, refresh: true, test: { code: c } }));
      const plain = AW.claimAnswerAsksRead({ ok: true, refresh: true });
      const RED7 = AWS2.split('export function claimAnswerAsksRead(r) { return !!(r && r.refresh === true && !r.test); }').length === 2 ? await import(pathToFileURL(MPM.write('src/lib/account-wall-words.js', anchored(AWS2, 'export function claimAnswerAsksRead(r) { return !!(r && r.refresh === true && !r.test); }', "export function claimAnswerAsksRead(r) { return !!(r && r.refresh === true && !(r.test && r.test.code === 'moved')); }   /* RED: the release's — a read after every answer but «moved» */", 'asks-read-after-press'), 'asks-read-after-press')).href) : null;
      const redAsks = RED7 ? codes.map((c) => RED7.claimAnswerAsksRead({ ok: true, refresh: true, test: { code: c } })) : null;
      ck(`mark try (r8829 (7)): no usage read follows a mark's press for any of its ${codes.length} answers (${J(asks)}); a claim no press tried keeps its read (${plain}) — and its RED, the release's rule, asks one after ${redAsks ? redAsks.filter(Boolean).length : '?'} of them`,
        asks.every((a) => a === false) && plain === true && !!redAsks && redAsks.filter(Boolean).length === codes.length - 1);
    }
    // THE UNDO's VERB (r8808 (5)): withdraw takes the mark and its try off (the store's own file read back); the release's dismiss never did
    {
      const d = fs.mkdtempSync(path.join(scr, 'wd-')); const st = RCS.at(d);
      const raw = { fetchedAt: Date.now(), sevenDay: { utilization: 1, resetsAt: nowS() + 86400 } };
      const c1 = st.claim('acct-x', ['plan:7d'], raw); st.noteTry('acct-x', { sid: 'a', parts: { 'plan:7d': c1.at } });
      const dismissed = st.dismiss('acct-x'), afterDismiss = !!st.get('acct-x');
      const w1 = st.withdraw('acct-x'); await st.persisted();
      const back = RCS.at(d).get('acct-x');
      ck(`mark try (r8808 (5)): the store's withdraw takes the mark's parts and its try off, on disk — the release's dismiss left the mark standing (dismiss ${dismissed}, the mark still there after it: ${afterDismiss}; withdraw ${w1}, read back: ${J(back)})`, afterDismiss === true && w1 === true && back === null);
    }

    // ══ 主开发 r8868 (2): THE TRY's REFUSAL READ AS THE REAL CAPTURE GIVES IT — three cases, each through the rate-limit event (or the banner
    // where the banner is the source) and the turn's end; the try spent by its sending in all three (LAW A). RED: the release's reader (the
    // signal's lane field alone, which no capture writes) says the known marked refusal «a limit your reset mark did not name» ══
    {
      const realTry = async (how, E = engReal) => {
        const v = world({ E, mark: MARKS.week, readM: readFor('week') }); if (!v) return null;
        const s = v.mk('a', v.X, 'sonnet'); s._stoppedBy = { kind: 'quota', at: Date.now() - 30 * 60e3, refusedAt: Date.now() - 30 * 60e3, memberId: v.X, bucket: 'sevenDay' };
        const r0 = v.cap(() => v.eng.claimPressTest(v.M, ['plan:7d'], { pressed: 'p' })) || {};
        const g = r0.code === 'moved' ? await v.capA(() => v.eng.beforeAutoResumeFire('a', s, { personAsked: true })) : false;
        const sent = g ? await v.deliver('a') : false;
        if (how === 'known-marked') v.capture(s, 'seven_day');
        else if (how === 'known-other') v.capture(s, 'five_hour');
        else if (how === 'named-and-general') v.capture(s, 'five_hour', { banner: "You've reached your usage limit" });   // r8871 (1): ONE turn, the event names the five-hour limit, the banner names none
        else if (how === 'went-on') v.cap(() => { v.eng.markLimitBanner(s, "You've reached your usage limit"); v.eng.noteSessionProduced(s); v.eng.noteSessionProduced(s); v.eng.noteServedModel(s, 'sonnet'); v.eng.noteTurnEnd(s); });   // r8871 (2): a banner-shaped sentence, then the turn worked on to its end
        else v.capture(s, null, { banner: "You've reached your usage limit" });   // not known: the wording names no limit (the adapter's guess)
        await new Promise((res) => setImmediate(res));
        const row = v.eng.markTryRowFor(v.M) || {}, st = RCS.at(v.dataDir), c = st.get(v.M);
        return { code: r0.code || null, gate: g, sent, row: row.kind || null, rec: (st.tryRowOf(v.M) || {}).kind || null, confirmed: !!(c && c.lanes && c.lanes['plan:7d'] && c.lanes['plan:7d'].servedAt), limit: row.limit || null, words: !!row.words, presses: row.kind ? ((AW.markTryRowWords(row, { name: 'Home' }) || { presses: [] }).presses.map((p) => p.act)) : [], record: !!st.tryOf(v.M), tried: !!(c && c.lanes && c.lanes['plan:7d'] && c.lanes['plan:7d'].triedAt) || !c || !c.lanes || !c.lanes['plan:7d'] };
      };
      const km = await realTry('known-marked'), ko = await realTry('known-other'), nk = await realTry('not-known');
      console.log(`  THE REAL CAPTURE (r8868): known and marked ${J(km)} · known, not marked ${J(ko)} · not known ${J(nk)}`);
      ck(`mark try (r8868 (2)) a refusal of the MARKED week through the real capture (the rate-limit event, the turn's end): «the last use failed», the vendor's words, its press; spent (${J(km)})`,
        !!km && km.sent === true && km.row === 'failed' && km.rec === 'failed' && km.presses.length === 1 && km.record === false && km.tried === true);
      ck(`mark try (r8868 (2)) a refusal of a part NOT marked (the five-hour limit) through the real capture: said as that, its limit named, «Try again»; spent by its sending (${J(ko)})`,
        !!ko && ko.sent === true && ko.row === 'refused-other' && ko.limit === 'plan:5h' && J(ko.presses) === J(['retry']) && ko.record === false);
      ck(`mark try (r8868 (2)) a refusal whose part NO signal names (a banner of unknown wording, the adapter's guess): the use of the account failed — «the last use failed», no part named, never «a limit your mark did not name» (${J(nk)})`,
        !!nk && nk.sent === true && nk.row === 'failed' && nk.limit === null && nk.record === false);
      const lfo = (() => { const E = engRed('lane-field-only', [["  const parts = onM.map(refusedPartOf), refusedLanes = [...new Set(parts.filter(Boolean))];", "  const parts = onM.map((s2) => (s2.lane ? String(s2.lane) : null)), refusedLanes = [...new Set(parts.filter(Boolean))];"], ["  const unknown = !refusedLanes.length;   // r8871 (1): «not known» only when NO signal of it on the member names a part — the named parts decide", "  const unknown = false;   // RED: the release's reader — the lane field alone"]]); return E; })();
      const kmR = lfo ? await realTry('known-marked', lfo) : null;
      ck(`mark try RED (r8868, the release's reader: the signal's lane field alone): the real capture's refusal of the marked week reads «a limit your reset mark did not name» (${J(kmR)})`,
        !!kmR && kmR.rec === 'refused-other');   // the store's ONE row record (the page hides a «refused-other» row once the refusal ended the mark)
      // ══ 主开发 r8871 (the follow of record 3131): (1) a NAMED part outranks one that is not; (2) a turn that went on is a refusal only by a
      // KNOWN, MARKED part — each through the real capture, each with its red (the a90c11b86 rule) ══
      const ng = await realTry('named-and-general'), wo = await realTry('went-on');
      console.log(`  THE REAL CAPTURE (r8871): a named event beside a general banner ${J(ng)} · a banner-shaped sentence, then work to a served end ${J(wo)}`);
      ck(`mark try (r8871 (1)) ONE turn: the event names the five-hour limit, a general banner names none — the named part decides: said as the five-hour limit, «Try again»; never «failed» with an undo of the correct week (${J(ng)})`,
        !!ng && ng.sent === true && ng.rec === 'refused-other' && ng.limit === 'plan:5h' && J(ng.presses) === J(['retry']));
      ck(`mark try (r8871 (2)) a banner-shaped sentence (no part named) and the turn worked on to its served end: SERVED, the week confirmed, the pool free to move (${J(wo)})`,
        !!wo && wo.sent === true && wo.rec === 'served' && wo.confirmed === true);
      const unknownWins = engRed('unknown-wins', [["  const unknown = !refusedLanes.length;   // r8871 (1): «not known» only when NO signal of it on the member names a part — the named parts decide", "  const unknown = !onM.length || parts.some((l) => !l);   // RED: a90c11b86 — any signal that names no part makes the refusal «not known»"]]);
      const ngR = unknownWins ? await realTry('named-and-general', unknownWins) : null;
      ck(`mark try RED (r8871 (1), a90c11b86's rule: any unnamed signal wins): the named five-hour refusal beside a general banner reads «failed» (${J(ngR)})`, !!ngR && ngR.rec === 'failed');
      const unknownRefuses = engRed('went-on-unknown', [["return !!l && (mp.lanes || []).includes(l); });   // r8871 (2)", "return !l || (mp.lanes || []).includes(l); });   // RED: a90c11b86 — r8871 (2)"]]);
      const woR = unknownRefuses ? await realTry('went-on', unknownRefuses) : null;
      ck(`mark try RED (r8871 (2), a90c11b86's went-on rule: a part not known refuses): the served turn reads «failed» and the week is never confirmed (${J(woR)})`, !!woR && woR.rec === 'failed' && woR.confirmed === false);
    }
  }
  for (const r of copiesCensus(MPM.files, MPM.dir, path.resolve('.'), { minCopies: 23, label: 'mark proof: ' })) ck(r.name, r.pass);
}

console.log(fail ? `${fail} FAILED (${pass} passed)` : `ALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
