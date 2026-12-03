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
  const { scratch } = await import('./scratch.mjs');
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
  const GATES_FN = 'function markProofGates(member, poolId, model, session = null, now = Date.now()) {\n', GATES_PASS = '  return null;   // PATCHED: every gate passes (one other clause alone stands)\n';
  const scr = scratch('mark-proof'); fs.rmSync(scr, { recursive: true, force: true }); fs.mkdirSync(scr, { recursive: true });
  const CREDS = (id) => JSON.stringify({ claudeAiOauth: { accessToken: 'tok-' + id, refreshToken: 'r-' + id, expiresAt: Date.now() + 36e5, refreshTokenExpiresAt: Date.now() + 30 * 86400e3, subscriptionType: 'max' } });
  const nowS = () => Math.floor(Date.now() / 1000);
  const OFF = { inUse: false, status: 'rejected', disabledReason: 'org_level_disabled' };   // the vendor's own record: paid overage rejected here — a test cannot bill
  const reading = ({ u7 = 1, u5 = 0.1, days = 3, over = OFF, fable = null } = {}) => ({ fetchedAt: Date.now() - 60000, source: 'cli-usage', fiveHour: { utilization: u5, resetsAt: nowS() + 7200 }, sevenDay: { utilization: u7, resetsAt: nowS() + days * 86400 },
    ...(fable != null ? { scopedWeekly: [{ name: 'Fable', utilization: fable, resetsAt: nowS() + days * 86400 }] } : {}), ...(over ? { overage: { ...over, asOf: Date.now() } } : {}) });
  const KEYS = { tries: 'Pool "{pool}": conversation "{title}" tries {member} — you marked it reset; one turn tells.',
    refused: 'Pool "{pool}": {member} refused the turn of "{title}" — it is still at its limit, and your reset mark on it is cleared. The conversation waits for its reset.',
    refusedKept: 'Pool "{pool}": {member} refused the turn of "{title}" — it is still at a limit. Your reset mark is not confirmed and asks no more tries; the conversation waits for its reset.',
    moved: 'Pool "{pool}": conversation "{title}" was not tried on {member} — it moved to another account first. The pool decides its next turn as before.',
    expired: 'Pool "{pool}": conversation "{title}" was not tried on {member} — its turn did not start in time. The pool decides its next turn as before.',
    paying: 'Pool "{pool}": conversation "{title}" was not tried on {member} — a turn there could be paid for. The pool decides its next turn as before.' };
  // A WORLD: Work (X, the pool's default), Home (M, marked reset by a person), Spare (Y) — each at its weekly limit by its reading
  const world = ({ E = engReal, mark = { 'plan:7d': 100 }, readM = reading({ days: 2 }), arOn = true, codex = false, armNull = false, firesOut = null, reuse = null } = {}) => {
    if (reuse) return engineOver(reuse, { E, arOn, armNull, firesOut });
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
    put(X, reading({ days: 3 })); put(M, readM); put(Y, reading({ days: 4 }));
    // the person's mark, as the claim route stores it (src/usage-reset-claim.js), a minute old
    if (mark) fs.writeFileSync(path.join(dataDir, 'usage-reset-claims.json'), JSON.stringify({ v: 1, claims: { [M]: { lanes: Object.fromEntries(Object.entries(mark).map(([l, b]) => [l, { at: Date.now() - 60000, by: 'person', before: b }])) } }, outcomes: {}, seen: {} }));
    let links = 0; const realLink = am.ensureSessionPoolLink.bind(am); am.ensureSessionPoolLink = (...a) => { links++; return realLink(...a); };
    return engineOver({ root, dataDir, cacheDir, am, X, M, Y, P, put, codex, realLink, links: () => links }, { E, arOn, armNull, firesOut });
  };
  // the engine (and its auto-resume stand-in) over a world's stores — a FRESH one over the same stores is the hub after a restart
  const engineOver = (st, { E = engReal, arOn = true, armNull = false, firesOut = null } = {}) => {
    const { root, dataDir, cacheDir, am, X, M, Y, P, put, codex, realLink } = st;
    const sessions = new Map(), notices = [], arms = [], lines = [], disarms = [];
    let on_ = arOn;
    const ar = { armIfEnabled(id, s, at, why, opts) { if (!on_ || armNull) return null; arms.push({ id, at, why, cause: (opts && opts.cause) || null }); return { id, resetsAt: at }; }, enabledFor: () => on_,
      noteFireOutcome: () => false, noteRecovered(id, why, o) { disarms.push({ id, why: String(why || ''), worked: !(o && o.worked === false) }); }, noteNoPoolTarget() { }, statusFor: () => null, fireNow() { }, armedIds: () => [], fireNowOnClaim: () => null, firesOutOn: (m) => (firesOut && m === firesOut ? [{ id: 'z', at: Date.now(), until: Date.now() + 60000 }] : []) };
    const eng = E.create({
      app: { get() { }, post() { }, put() { }, delete() { }, use() { }, locals: {} }, rootDir: root, USAGE_CACHE_DIR: cacheDir, activeSessions: sessions,
      wss: { clients: new Set() }, WS_OPEN: 1, broadcastToSession() { }, serverNotice: (k, t, o) => notices.push({ t, key: (o && o.i18n && o.i18n.key) || null }), serverSetting: () => undefined, getAccounts: () => am,
      getHosts: () => ({ device: async () => ({ poolOrders: async () => { }, ackPoolOrdersLog() { } }) }), getUsageHistory: () => ({ _cost: () => 0, ingestRemoteEvents() { } }), recordUsageAttribution() { }, adapterRegistry: { get: () => ClaudeCodeAdapter },
      getAutoResume: () => ar, getQuotaProbe: () => null, getSessionMetaStore: () => null,
    });
    eng.usageEstimator.burnFor = () => ({});
    eng.usageEstimator.predictVerdict = () => ({ state: 'on', n: 99 });
    const mk = (sid, member = X, model = 'sonnet') => {
      const s = { backend: codex ? 'codex' : 'claude', mode: 'chat', host: null, _webuiId: sid, claudeSessionId: codex ? null : 'cid-' + sid, backendSessionId: codex ? 'th-' + sid : null, _accountId: P, name: 'conv ' + sid, cwd: root, sockName: 'mp-' + sid, buffer: '', createdAt: Date.now(), pty: { write() { } },
        _spawnModel: model, _pickedModel: model, _pickedModelAt: Date.now(), _lastPtyDataAt: Date.now() - 20 * 60e3, _isStreaming: false, _turnState: 'idle', _autoResume: true };
      sessions.set(sid, s); if (!codex) realLink(P, sid, member, { why: 'spawn' }); return s;
    };
    const cap = (f) => { const o = console.log, w2 = console.warn; console.log = (...a) => lines.push(a.join(' ')); console.warn = (...a) => lines.push(a.join(' ')); try { return f(); } finally { console.log = o; console.warn = w2; } };
    const capA = async (f) => { const o = console.log, w2 = console.warn; console.log = (...a) => lines.push(a.join(' ')); console.warn = (...a) => lines.push(a.join(' ')); try { return await f(); } finally { console.log = o; console.warn = w2; } };
    const wall = (s, key, bucket = 'sevenDay') => cap(() => { eng.noteWallSignal(s, { resetsAtMs: (nowS() + 3 * 86400) * 1000, bucket, key, slot: true }); eng.noteTurnEnd(s); });
    const on = (sid) => { const id = am.poolCurrentFor(P, sid); return id === X ? 'X' : id === M ? 'M' : id === Y ? 'Y' : String(id); };
    const proofArms = (sid) => arms.filter((a) => a.id === sid && a.cause && a.cause.kind === 'mark-proof');
    const said = (k) => notices.filter((n) => n.key === KEYS[k]).length;
    return { ...st, eng, ar, sessions, notices, arms, lines, disarms, mk, wall, on, cap, capA, proofArms, said, arOn: (v) => { on_ = v; } };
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
      g1 === true && w.on('s') === 'M' && w.lines.some((l) => /\[auto-resume\] s: the reset mark's proof — its own continue goes to /.test(l)));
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
  // ② A CAP-ONLY MARK ASKS NO PROOF (the law of 2026-11-18) — Home blocked for this Fable conversation only by its Fable cap, marked reset
  {
    const capScene = (E) => { const v = world({ E, mark: { 'model:fable': 100 } }); if (!v) return null; const s = v.mk('s'); v.wall(s, v.X); return { on: v.on('s'), arms: v.proofArms('s').length }; };
    const r = capScene(engReal);
    ck(`mark proof ②: a mark that names only a model's cap asks no proof — "s" stays on Work with the wall's own wait (${J(r)})`, !!r && r.on === 'X' && r.arms === 0);
    const red = engRed('cap-filter-dropped', [["  return Object.entries((c && c.lanes) || {}).filter(([l]) => !String(l).startsWith('model:')).map(", "  return Object.entries((c && c.lanes) || {}).map(   /* PATCHED: caps too */"], [GATES_FN, GATES_FN + GATES_PASS]]);
    const b = red ? capScene(red) : null;
    ck(`mark proof ② RED: a copy that reads a cap's mark as a plan lane's (every gate passing in it, so the filter alone stands) sends the conversation onto Home for a proof (${J(b)})`, !!b && b.on === 'M' && b.arms === 1);
  }
  // ③ A PROOF THAT COULD BILL IS NOT PLACED — Home's record does not say paid overage is off (whether a test would be paid: unknown)
  {
    const payScene = (E) => { const v = world({ E, readM: reading({ days: 2, over: null }) }); if (!v) return null; const s = v.mk('s'); v.wall(s, v.X); return { on: v.on('s'), arms: v.proofArms('s').length }; };
    const r = payScene(engReal);
    ck(`mark proof ③: a marked member whose record cannot say a test is unpaid takes no proof (${J(r)})`, !!r && r.on === 'X' && r.arms === 0);
    const red = engRed('pay-dropped', [['  if (pay) return pay.code;\n', '  if (false) return pay.code;   // PATCHED\n']]);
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
      const n1 = v.cap(() => v.eng.claimPressTest(v.M, ['plan:7d'])), n2 = v.cap(() => v.eng.claimPressTest(v.M, ['model:fable']));
      const v2 = world({ readM: reading({ days: 2, over: null }) });
      const n3 = v2 ? v2.cap(() => v2.eng.claimPressTest(v2.M, ['plan:7d'])) : null;
      ck(`mark proof, the press: «nobody» on a plan lane says the first conversation that needs it takes the proof (${J(n1)}); a cap's mark (${J(n2)}) and a test that could be paid for (${J(n3)}) do not`,
        !!n1 && n1.code === 'nobody' && n1.proof === true && !!n2 && n2.code === 'nobody' && !n2.proof && !!n3 && n3.code === 'nobody' && !n3.proof);
      const wd = AW.claimTestWords({ code: 'nobody', m: 0, proof: true }), w0 = AW.claimTestWords({ code: 'nobody', m: 0 }), w2 = AW.claimTestWords({ code: 'nobody', m: 2, proof: true });
      ck(`mark proof, the press's words: the proof's sentence (${J(wd)}); without it, today's (${J(w0)}); with stopped ones parked elsewhere, today's (${J(w2)})`,
        /The first conversation of its pool that has to change account will check it/.test(wd) && w0 === 'No stopped conversation is waiting on this account right now.' && /2 it stopped are parked on other accounts/.test(w2));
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
    const red2 = engRed('fires-out-start-dropped', [["      if (!m || flying.has(m.id) || markProofOutFor(m.id, now) || markProofFiresOut(m.id, now) || !standingPlanMark(m.id)) continue;", "      if (!m || flying.has(m.id) || markProofOutFor(m.id, now) || !standingPlanMark(m.id)) continue;"]]);   // stale-pins: kept — the RED plants back the start's line without its one-out clause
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
    const re = engRed('press-gates-dropped', [["    return memberPoolsOf(key).some((a) => capsOf(a.backend || 'claude').planC && !markProofGates(key, a.id, null));", "    return memberPoolsOf(key).some((a) => capsOf(a.backend || 'claude').planC);   // PATCHED"]]);
    const e1r = re ? pressScene(re, { readM: reading({ days: 2, u5: 1 }) }) : null;
    ck(`mark proof RED ((e)): without the placing's gates the press promises a check nobody will place (${J(e1r)})`, !!e1r && e1r.proof === true);
    const f1 = pressScene(engReal, { codex: true });
    ck(`mark proof (r7182 (f)) in a pool whose processes hold their member (Codex) the press's sentence is not said (${J(f1)})`, !!f1 && f1.code === 'nobody' && !f1.proof);
    const rf = engRed('press-harness-dropped', [["    return memberPoolsOf(key).some((a) => capsOf(a.backend || 'claude').planC && !markProofGates(key, a.id, null));", "    return memberPoolsOf(key).some((a) => !markProofGates(key, a.id, null));   // PATCHED"], [GATES_FN, GATES_FN + GATES_PASS]]);
    const f1r = rf ? pressScene(rf, { codex: true }) : null;
    ck(`mark proof RED ((f)): without the harness clause (every gate passing in the copy) the press promises a wall's check a Codex pool never makes (${J(f1r)})`, !!f1r && f1r.proof === true);
  }

  // ══ 主开发 r7270: THE LAW — what a person is told is true in every branch that can say it: only a proof ended UNSENT says «not tried» and
  // gives its mark back. A proof the gate SENT is held until its turn tells (ran / refused); its bound counts from the SENDING and ends it
  // SILENTLY (the journal only), its mark kept spent ══
  {
    const sentScene = async (E) => {
      const v = world({ E }); if (!v) return null;
      const s = v.mk('s'), t = v.mk('t'), u = v.mk('u');
      v.wall(s, v.X); const g = await v.capA(() => v.eng.beforeAutoResumeFire('s', s));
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
    const red = engRed('sent-unstamped', [["  if (!why) { mp.sentAt = now; console.log(", "  if (!why) { console.log("]]);   // stale-pins: kept — the RED plants back the gate's line without the SENT stamp
    const b = red ? await sentScene(red) : null;
    ck(`mark proof RED (r7270): a gate that does not stamp the proof SENT — ten minutes into its turn the conversation is told «not tried» while that turn runs on Home, and its mark is given back (another conversation takes a second proof) (${J(b && b.at10)})`, !!b && b.at10.notTried === 1 && b.at10.tArms === 1);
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
  // ══ THE OWNER's RULING OF 2026-12-03 (主开发 r8794 / r8801): THE ROW SAYS WHAT THE MARK's TRY DID, AT ONCE — the words (PURE), in en, zh and ja.
  // «The last use of this account failed» only where a request was REALLY refused there; a try that did not go says THAT, with its reason;
  // both carry the two presses (Try again · Undo the reset mark); the undo's own words are true (r8801 (3)) ══
  {
    const tZh = (k, p) => (ZH[k] !== undefined ? ZH[k] : k).replace(/\{(\w+)\}/g, (m, x) => (p && p[x] !== undefined ? String(p[x]) : m));
    const tJa = (k, p) => (JA[k] !== undefined ? JA[k] : k).replace(/\{(\w+)\}/g, (m, x) => (p && p[x] !== undefined ? String(p[x]) : m));
    const when = () => '10:15';
    const STATES = [
      { kind: 'trying', title: 'Billing export' }, { kind: 'waiting' }, { kind: 'served', title: 'Billing export', at: 1 },
      { kind: 'failed', at: 1, words: 'You have reached your weekly limit for this model.' },
      ...['breaker', 'spend', 'hold', 'gone', 'other-limit', 'paying', 'not-pressed', 'an-unknown-code'].map((why) => ({ kind: 'not-run', why })),
      ...['fallback', 'moved'].map((why) => ({ kind: 'not-proven', why })),
    ];
    const rows = STATES.map((st) => ({ st, en: AW.markTryRowWords(st, { name: 'Home', when }), zh: AW.markTryRowWords(st, { t: tZh, name: 'Home', when }), ja: AW.markTryRowWords(st, { t: tJa, name: 'Home', when }) }));
    const EN_LEFT = (x) => /[A-Za-z]{4,}/.test(String(x).replace(/Home|Billing export|You have reached your weekly limit for this model\./g, ''));
    const bad = rows.filter((r) => !r.en || !r.zh || !r.ja || EN_LEFT(r.zh.text) || EN_LEFT(r.ja.text) || r.zh.text === r.en.text || r.ja.text === r.en.text).map((r) => r.st);
    ck(`mark try (r8794) THE ROW's WORDS: every state is said in en, zh and ja — no English left in zh or ja but the names and the vendor's quoted words (${bad.length} not: ${J(bad)})`, bad.length === 0);
    const withPresses = rows.filter((r) => ['failed', 'not-run', 'not-proven'].includes(r.st.kind));
    const pressesOk = withPresses.every((r) => J(r.en.presses.map((x) => x.act)) === J(['retry', 'undo']) && r.zh.presses[0].label === tZh('Try again') && r.zh.presses[1].label === tZh('Undo the reset mark'))
      && rows.filter((r) => !withPresses.includes(r)).every((r) => r.en.presses.length === 0);
    ck(`mark try (r8801 (2)): a try that failed, did not run, or proved nothing gives TWO presses — Try again, Undo the reset mark — in the page's language; trying, waiting and served give none`, pressesOk);
    const failedEn = rows.find((r) => r.st.kind === 'failed').en.text;
    const notRun = rows.filter((r) => r.st.kind === 'not-run' || r.st.kind === 'not-proven');
    ck(`mark try (r8801 (2)) «FAILED» ONLY FOR A REFUSAL: «${failedEn}» carries the vendor's own words and the time; no try that did not go, and none that proved nothing, says «failed» (in any language) — each says its own reason, and an unknown code says «it could not be sent»`,
      /^The last use of Home failed \(10:15\): «You have reached your weekly limit for this model\.»$/.test(failedEn)
      && notRun.every((r) => !/fail/i.test(r.en.text) && !r.zh.text.includes('失败') && !r.ja.text.includes('失敗'))
      && new Set(notRun.map((r) => r.en.text)).size === notRun.length && /could not be sent/.test(rows.find((r) => r.st.why === 'an-unknown-code').en.text));
    const undo = rows.find((r) => r.st.kind === 'failed').en.presses[1].title;
    ck(`mark try (r8801 (3)) THE UNDO's WORDS ARE TRUE: it takes the mark off what is not yet confirmed, and a limit a reading has settled stays as that reading states («${undo}»)`, /not yet confirmed/.test(undo) && /already settled stays as that reading states/.test(undo));
    const longWords = AW.markTryRowWords({ kind: 'failed', at: 1, words: 'x'.repeat(5000) + '\n\n' }, { name: 'Home', when }).text;
    ck('mark try: the vendor\'s words are bounded (200 characters) and one line', longWords.length < 300 && !/\n/.test(longWords));
    const dl = [AW.markTryDialogWords({ title: 'Billing export' }), AW.markTryDialogWords({ title: 'Billing export', model: 'Opus' }), AW.markTryDialogWords({})];
    ck(`mark try (r8794 (1), r8801 (1)) THE DIALOG SAYS IT BEFORE THE PRESS: a conversation it continues now (by its title; a cap's model named), or none stopped — the next start or the next wall tries it (${J(dl)})`,
      /^Marking it reset continues "Billing export" on it now/.test(dl[0]) && /\(Opus\)/.test(dl[1]) && /next new conversation of its pool, or the next one stopped at a limit/.test(dl[2])
      && [dl[0], dl[2]].every((x, i) => tZh(i ? AW.MARK_TRY_DIALOG.none : AW.MARK_TRY_DIALOG.now, { title: 'Billing export' }) !== x));
    // RED: a copy of the words whose «not run» borrows the refusal's sentence — the leg above names it
    const AWS = fs.readFileSync(path.resolve('src/lib/account-wall-words.js'), 'utf8');
    const aRed = "    case 'not-run': { const why = MARK_TRY_NOT_RUN[String(state.why || '')]; return { text: why ? t(W.notRun, { name: nm, why: t(why) }) : t(W.notRunOther, { name: nm }), presses: presses() }; }\n";
    const redFile = AWS.split(aRed).length === 2 ? MPM.write('src/lib/account-wall-words.js', AWS.replace(aRed, "    case 'not-run': return { text: t(W.failed, { name: nm, when: when(Date.now()), words: String(state.why || '') }), presses: presses() };   // RED: a try that did not go said as failed\n"), 'words-not-run-failed') : null;
    const AWR = redFile ? await import(pathToFileURL(redFile).href) : null;
    const redText = AWR ? AWR.markTryRowWords({ kind: 'not-run', why: 'hold' }, { name: 'Home', when }).text : '';
    ck(`mark try RED (r8801 (2)): a copy that says a try that did not go as «failed» — the law above reads it (${J(redText)})`, !!AWR && /fail/i.test(redText));
  }
  for (const r of copiesCensus(MPM.files, MPM.dir, path.resolve('.'), { minCopies: 20, label: 'mark proof: ' })) ck(r.name, r.pass);
}

console.log(fail ? `${fail} FAILED (${pass} passed)` : `ALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
