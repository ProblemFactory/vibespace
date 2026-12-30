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
// 主开发 r8863 / r8865 (the form onto 2.369.433): the release's road is the law — a wall's and a start's try is SENT at its delivery, every
// road's end is written on the store's ONE row; the train's start road (reserved at the choice, spent at its first turn, its lapses on the
// row), its pin exit through markTryPick, a person's Continue as the WALL's proof, its cards and its joins ride it (the form's block below).
// 主开发 r18795 (lane bl-ci): the row's sentences, THE TABLE and every block behind it run in the fast part twin test-pool-mark-proof-table.
import path from 'node:path';
import { createRequire } from 'node:module';
import './scratch.mjs';   // FIRST (B-ba47): handed a home outside every temp root, this script runs on a temp home of its own before any of its code
const require = createRequire(import.meta.url);
const { waitEverySave } = require('./lib/accounts-landed.cjs');   // accounts.json is the store writer's — each save waited for (the suite's thread)
let pass = 0, fail = 0;
// THE SUITE's OWN LINES NEVER GO INTO A CAPTURE: `ck` and the closing count print through the console as it stood at the start — a scene whose
// capture was still open at a loaded machine once took a failing check's name with it (exit 1 with no ✗ and no count, record 3212)
const print = console.log.bind(console);
const ck = (n, c) => { if (typeof n !== 'string') throw new TypeError(`ck(name, cond): the name is a ${typeof n} — the arguments are swapped`); if (c) { pass++; print('  ✓ ' + n); } else { fail++; print('  ✗ ' + n); } };   // the swap guard (test-ci-gate-tiers §7b)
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
  // THE TIER RULE's knob (主开发 r8865 (7), B-7e49's form), set only by the heavy twin test-pool-mark-proof-axis: the r7182 block's every red,
  // the pin riders whole, r7710 (A)'s every scene, THE TABLE's every cell, its second axis whole, the cure's every red and LAW C's ninety
  // seconds whole run there; the fast run keeps each law's own leg and red
  const POOL_MARK_PROOF_AXIS = process.env.POOL_MARK_PROOF_AXIS === '1';
  // 主开发 r11343 (lane hub-loop-stalls): THE PART KNOB, set only by the FAST part twin test-pool-mark-proof-roads — this file then runs its
  // restart cell's roads block alone (roadsBlock, below the world), then its copies' census; the main run and the heavy twin pass it
  const POOL_MARK_PROOF_ROADS = process.env.POOL_MARK_PROOF_PART === 'roads';
  // 主开发 r18795 (lane bl-ci): THE SECOND PART, set only by the FAST part twin test-pool-mark-proof-table — the four outcomes' sentences, THE
  // TABLE and every block behind it, then its copies' census; the main run stops before them, the heavy twin runs both parts
  const POOL_MARK_PROOF_TABLE = process.env.POOL_MARK_PROOF_PART === 'table';
  const runsLaws = !POOL_MARK_PROOF_TABLE, runsTable = POOL_MARK_PROOF_TABLE || POOL_MARK_PROOF_AXIS;
  const START_ASK = "    if (!memberPoolsOf(key).some((a) => startTakesTry(a.id, key))) return false;\n";   // 主开发 r8033 L3: the press's promise asks the start's own decision
  const GATES_FN = 'function markProofGates(member, poolId, model, session = null, now = Date.now(), { lanes = null, payUnknownOk = false } = {}) {\n', GATES_PASS = '  return null;   // PATCHED: every gate passes (one other clause alone stands)\n';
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
    paying: 'Pool "{pool}": conversation "{title}" was not tried on {member} — a turn there could be paid for. The pool decides its next turn as before.',
    notDelivered: 'Pool "{pool}": conversation "{title}" was not tried on {member} — its continue could not be delivered. The pool decides its next turn as before.',
    notDurable: 'Pool "{pool}": conversation "{title}" was not tried on {member} — the hub could not save that this try was used, so it did not send it. The pool decides its next turn as before.' };   // 主开发 r9062 (5)
  // A WORLD: Work (X, the pool's default), Home (M, marked reset by a person), Spare (Y) — each at its weekly limit by its reading
  /** the next turn's round has decided (B-54e3: the pool's round after a served try reads its files off the loop first) */
  const turned = async (...ws) => { await new Promise((res) => setImmediate(res)); for (const w of ws) await w.eng._poolRoundsSettled(); };
  const world = ({ E = engReal, mark = { 'plan:7d': 100 }, readM = reading({ days: 2 }), readY = reading({ days: 4 }), arOn = true, codex = false, armNull = false, firesOut = null, reuse = null, batchAnswer = null, probeAsks = null, spendWaitMs = null } = {}) => {
    if (reuse) return engineOver(reuse, { E, arOn, armNull, firesOut, batchAnswer, probeAsks, spendWaitMs });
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
    return engineOver({ root, dataDir, cacheDir, am, X, M, Y, P, put, codex, realLink, links: () => links }, { E, arOn, armNull, firesOut, batchAnswer, probeAsks, spendWaitMs });
  };
  // the engine (and its auto-resume stand-in) over a world's stores — a FRESH one over the same stores is the hub after a restart
  const engineOver = (st, { E = engReal, arOn = true, armNull = false, firesOut = null, batchAnswer = null, probeAsks = null, spendWaitMs = null } = {}) => {
    const { root, dataDir, cacheDir, am, X, M, Y, P, put, codex, realLink } = st;
    const sessions = new Map(), notices = [], arms = [], lines = [], disarms = [];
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
      getAutoResume: () => ar, getQuotaProbe: () => { if (probeAsks) probeAsks.push(Date.now()); return null; }, getSessionMetaStore: () => null,   // probeAsks: every ask of the usage door's probe
      ...(spendWaitMs ? { markProofSpendWaitMs: spendWaitMs } : {}),   // 主开发 r8941 (1): the spent fact's bound, short in the scene that holds the write for ever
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
    // the form (record 3110 on 3131): an unscoped weekly refusal with no banner states its own week used up (the vendor's record carries the
    // window, so the plan week is PROVED); `week` < 1 states it not used up (then the family's cap is a guess, a different cell)
    const capture = (s, type, { banner = null, week = type === 'seven_day' && !banner ? 1 : null } = {}) => cap(() => { const rs = nowS() + (type === 'five_hour' ? 3600 : 3 * 86400); if (type) eng.recordRateLimitEvent(s, { type: 'rate_limit_event', rate_limit_info: { status: 'rejected', rateLimitType: type, resetsAt: rs, ...(week != null ? { utilization: week, unifiedWindows: { seven_day: { utilization: week, resetsAt: rs } } } : {}) } }); if (banner) eng.markLimitBanner(s, banner); eng.noteTurnEnd(s); });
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
  // 主开发 r11343 (lane hub-loop-stalls): THE RESTART CELL's ROADS BLOCK — moved whole, its text unchanged, from THE TABLE's restart cell
  // below; it runs in the FAST part twin test-pool-mark-proof-roads (POOL_MARK_PROOF_PART=roads: this block alone, then its copies' census)
  const roadsBlock = async () => {
    // THE TABLE's own marks and reading, line for line (its MARKS, its readFor)
    const MARKS = { week: { 'plan:7d': 100 }, cap: { 'model:fable': 100 }, both: { 'plan:7d': 100, 'model:fable': 100 } };
    const readFor = (lanes, paying) => reading({ days: 2, u7: lanes === 'cap' ? 0.3 : 1, fable: lanes === 'week' ? 0.1 : 1, ...(paying ? { over: { inUse: true, status: 'allowed' } } : {}) });
    // 主开发 r11153 F5 / F7 (lane hub-loop-stalls): A TRY IS NEVER «TRYING» FOR GOOD — (i) a try recorded and never SENT is not held on its
    // conversation's open road: judged as today («not tried», the hub restarted first); (ii) a sent try held on an open road is judged at its
    // bound in true words (its conversation's machine has not answered) with «Try again»; and a held try is judged THE MOMENT its road
    // closes. Each red runs first on its store (it judges nothing), its cure after it on the same store
    {
      const pressed = async (send) => { const v = world({ mark: MARKS.week, readM: readFor('week') }); if (!v) return null; const s = v.mk('a', v.X, 'sonnet'); s._stoppedBy = { kind: 'quota', at: Date.now() - 30 * 60e3, refusedAt: Date.now() - 30 * 60e3, memberId: v.X, bucket: 'sevenDay' };
        v.cap(() => v.eng.claimPressTest(v.M, ['plan:7d'], { pressed: 'p' }));
        if (await v.capA(() => v.eng.beforeAutoResumeFire('a', s, { personAsked: true })) && send) await v.deliver('a');
        await RCS.at(v.dataDir).persisted(); return v; };
      const rowOf = (w, v) => { const r = w.eng.markTryRowFor(v.M) || {}; return r.kind ? `${r.kind}${r.why ? ':' + r.why : ''}` : null; };
      const machine = (sid) => (sid === 'a' ? 'machine' : null);
      const HOLD = "  if (roadOf && t.sid && !s) { let open = 'not known'; try { open = roadOf(t.sid); } catch { open = 'not known'; } if (open) return 'open'; }\n";
      const HOLD0 = "  if (roadOf && t.sid) { let open = 'not known'; try { open = roadOf(t.sid); } catch { open = 'not known'; } if (open) return 'open'; }\n";
      const AT = '  const s = t.sid ? activeSessions.get(t.sid) : null;\n  const inMem = t.sid ? _markProofs.get(t.sid) : null;\n';
      const f5 = {};
      const u = await pressed(false); if (u) {   // (i)
        const rec = RCS.at(u.dataDir).tryOf(u.M), unsent = !!rec && !rec.sentAt;
        const Eo = engRed('unsent-held', [[HOLD, ''], [AT, AT + HOLD0]]);
        const wr = Eo ? world({ E: Eo, reuse: u }) : null; const heldR = wr ? (wr.eng.markTryRecover({ roadOf: machine }) || []).length : null;
        const wc = world({ reuse: u }); const heldC = (wc.eng.markTryRecover({ roadOf: machine }) || []).length;
        f5.unsent = { unsent, heldR, heldC, row: rowOf(wc, u), kept: !!RCS.at(u.dataDir).tryOf(u.M) };
      }
      const b = await pressed(true); if (b) {   // (ii) the bound
        const Eb = engRed('no-bound-timer', [['  const b = timer(() => { if (!held.length) return;', '  const b = null && timer(() => { if (!held.length) return;']]);   // r11273 G7: the bound's own red — its timer taken out
        const wr = Eb ? world({ E: Eb, reuse: b }) : null; const heldR = wr ? (wr.eng.markTryRecoverOnRoads({ roadOf: machine, onRoadClosed: () => { }, timer: (fn) => { setImmediate(fn); return { unref() { } }; } }) || []).length : null;
        await new Promise((r) => setImmediate(r)); await new Promise((r) => setImmediate(r));
        const rowR = wr ? rowOf(wr, b) : null;
        const timers = []; const wc = world({ reuse: b });
        const held = (wc.eng.markTryRecoverOnRoads({ roadOf: machine, onRoadClosed: () => { }, timer: (fn, ms) => { timers.push(ms); setImmediate(fn); return { unref() { } }; } }) || []).length;
        await new Promise((r) => setImmediate(r)); await new Promise((r) => setImmediate(r));
        f5.bound = { heldR, rowR, held, boundMs: timers[0], row: rowOf(wc, b), cleared: !RCS.at(b.dataDir).tryOf(b.M) };
      }
      const c = await pressed(true); if (c) {   // the close
        let road = 'machine'; const roadOf = (sid) => (sid === 'a' ? road : null);
        const runClose = (w) => { const hears = []; const n = (w.eng.markTryRecoverOnRoads({ roadOf, onRoadClosed: (fn) => hears.push(fn), timer: () => ({ unref() { } }) }) || []).length; road = null; for (const fn of hears) fn(['a']); road = 'machine'; return n; };
        const Ec = engRed('no-close-hearer', [["  if (typeof onRoadClosed === 'function') onRoadClosed(", '  if (false) onRoadClosed(']]);
        const wr = Ec ? world({ E: Ec, reuse: c }) : null; const heldR = wr ? runClose(wr) : null, rowR = wr ? rowOf(wr, c) : null;
        const wc = world({ reuse: c }); const held = runClose(wc);
        f5.close = { heldR, rowR, held, row: rowOf(wc, c) };
      }
      const Eg = engRed('live-held', [[HOLD, HOLD0], ['    if (!open || activeSessions.has(t.sid)) { try {', '    if (!open) { try {']]);   // RED this tip: the hold and the bound blind to the live set (r11273 G1's leg; r11311 (1)'s at the bound)
      const notKnown = () => 'restore';
      const g = await pressed(true); if (g) {   // r11273 G1 (required): A CONVERSATION IN THE LIVE SET HAS COME BACK, WHATEVER THE ROADS' FACT SAYS
        const base = g.sessions.get('a');
        const wr = Eg ? world({ E: Eg, reuse: g }) : null; let heldR = null, armedR = null;
        if (wr) { wr.sessions.set('a', { ...base, _isStreaming: true }); const t2 = []; heldR = (wr.eng.markTryRecoverOnRoads({ roadOf: notKnown, onRoadClosed: () => { }, timer: (fn, ms) => { t2.push(ms); return { unref() { } }; } }) || []).length; armedR = t2[0] || null; }   // its bound armed, not fired: the store stays for the cure
        const wc = world({ reuse: g }); const sa = { ...base, _isStreaming: true }; wc.sessions.set('a', sa); const t1 = [];
        const held = (wc.eng.markTryRecoverOnRoads({ roadOf: notKnown, onRoadClosed: () => { }, timer: (fn, ms) => { t1.push(ms); setImmediate(fn); return { unref() { } }; } }) || []).length;
        await new Promise((r) => setImmediate(r));
        const during = rowOf(wc, g);
        wc.eng.noteServedModel(sa, 'sonnet'); wc.cap(() => wc.eng.noteTurnEnd(sa)); sa._isStreaming = false;
        f5.live = { heldR, armedR, held, armed: t1.length, during, after: rowOf(wc, g) };
      }
      // 主开发 r11311 (1) — r11273 G1 AT THE BOUND (the law's other half): a try HELD at the recovery (its conversation not back then), its
      // conversation live and inside its turn when the bound fires — it stays «trying» (the bound judges nothing); its turn's end judges it
      // once. RED the bound's live-set clause taken out (Eg): judged «not known» at the bound while it runs. The red judges its store: its own
      const heldThen = await pressed(true), cureThen = await pressed(true); if (heldThen && cureThen) {
        const atBound = (w, v) => { const fire = []; const held = (w.eng.markTryRecoverOnRoads({ roadOf: notKnown, onRoadClosed: () => { }, timer: (fn) => { fire.push(fn); return { unref() { } }; } }) || []).length;
          const sa = { ...v.sessions.get('a'), _isStreaming: true }; w.sessions.set('a', sa); for (const fn of fire) fn();
          return { held, armed: fire.length, sa, row: rowOf(w, v), kept: !!(RCS.at(v.dataDir).tryOf(v.M) || {}).sentAt }; };
        const wr = Eg ? world({ E: Eg, reuse: heldThen }) : null; const r = wr ? atBound(wr, heldThen) : null;
        const wc = world({ reuse: cureThen }); const c = atBound(wc, cureThen);
        wc.eng.noteServedModel(c.sa, 'sonnet'); wc.cap(() => wc.eng.noteTurnEnd(c.sa)); c.sa._isStreaming = false;
        const after = rowOf(wc, cureThen); wc.eng.markTryHeldEnd({ roadOf: notKnown, only: [cureThen.M] });   // a bound heard after its turn's end judges nothing more
        f5.atBound = { held: c.held, armed: c.armed, atBound: c.row, kept: c.kept, after, again: rowOf(wc, cureThen), heldR: r ? r.held : null, atBoundR: r ? r.row : null };
      }
      ck(`mark try r11273 G1: the roads NOT KNOWN, the try's conversation LIVE and inside its turn — not held, no bound armed (${f5.live && f5.live.armed}), «${f5.live && f5.live.during}» while it runs; its own turn judges it once at its end («${f5.live && f5.live.after}») ${J(f5.live)}`, !!f5.live && f5.live.held === 0 && f5.live.armed === 0 && f5.live.during === 'trying' && !!f5.live.after && f5.live.after !== 'trying' && !/^no-answer:(not-known|machine|listed)$/.test(f5.live.after));
      ck(`mark try r11273 G1 RED (this tip: the hold and the bound blind to the live set): the live conversation's try HELD and its bound armed (${f5.live && f5.live.armedR} ms) — at five minutes it would be judged «could not tell whether its conversation came back» while it runs ${J(f5.live)}`, !!f5.live && f5.live.heldR === 1 && f5.live.armedR === 5 * 60 * 1000);
      ck(`mark try r11311 (1) — r11273 G1 AT THE BOUND: a try HELD at the recovery (its conversation not back then: held ${f5.atBound && f5.atBound.held}, its bound armed), live and inside its turn when the bound fires — «${f5.atBound && f5.atBound.atBound}», its record kept: the bound judges nothing; its turn's end judges it ONCE («${f5.atBound && f5.atBound.after}»; a bound heard after it: «${f5.atBound && f5.atBound.again}») ${J(f5.atBound)}`, !!f5.atBound && f5.atBound.held === 1 && f5.atBound.armed === 1 && f5.atBound.atBound === 'trying' && f5.atBound.kept && !!f5.atBound.after && f5.atBound.after !== 'trying' && !/^no-answer:(not-known|machine|listed)$/.test(f5.atBound.after) && f5.atBound.again === f5.atBound.after);
      ck(`mark try r11311 (1) RED (the bound's live-set clause taken out): held at the recovery, then judged «${f5.atBound && f5.atBound.atBoundR}» at the bound while its conversation runs ${J(f5.atBound)}`, !!f5.atBound && f5.atBound.heldR === 1 && f5.atBound.atBoundR === 'no-answer:not-known');
      const said = AW.markTryRowWords({ kind: 'no-answer', why: 'machine' }, { name: 'Home' });
      ck(`mark try r11153 F5 (i): a try recorded and NEVER SENT is not held on its conversation's open road — judged as today («${f5.unsent && f5.unsent.row}»: not tried, the hub restarted first) ${J(f5.unsent)}`, !!f5.unsent && f5.unsent.unsent && f5.unsent.heldC === 0 && f5.unsent.row === 'not-run:restart' && !f5.unsent.kept);
      ck(`mark try r11153 F5 (i) RED (this tip's order: the hold before the unsent branch): the unsent try held — «trying» about a try never sent ${J(f5.unsent)}`, !!f5.unsent && f5.unsent.heldR === 1);
      ck(`mark try r11153 F5 (ii): a SENT try held on an open road is judged at its bound (${f5.bound && f5.bound.boundMs} ms) in true words — «${f5.bound && f5.bound.row}»: «${said.text}» with «Try again» ${J(f5.bound)}`, !!f5.bound && f5.bound.held === 1 && f5.bound.boundMs === 5 * 60 * 1000 && f5.bound.row === 'no-answer:machine' && f5.bound.cleared && said.presses.length === 1 && /machine has not been reached/.test(said.text) && !!ZH["its conversation's machine has not been reached since the hub restarted"] && !!JA["its conversation's machine has not been reached since the hub restarted"]);
      ck(`mark try r11153 F5 (ii) RED (r11273 G7: the bound's timer taken out): held, and nothing judges it while its road stays open — «trying» for good ${J(f5.bound)}`, !!f5.bound && f5.bound.heldR === 1 && f5.bound.rowR === 'trying');
      ck(`mark try r11153 F7: a held try is judged THE MOMENT its road closes («${f5.close && f5.close.row}»: its conversation not back) ${J(f5.close)}`, !!f5.close && f5.close.held === 1 && f5.close.row === 'no-answer:restart');
      ck(`mark try r11153 F7 RED (no hearer at the road's close): the try stays held when its road closes ${J(f5.close)}`, !!f5.close && f5.close.heldR === 1 && f5.close.rowR === 'trying');
    }
  };
  if (POOL_MARK_PROOF_ROADS) {
    await roadsBlock();
    for (const r of copiesCensus(MPM.files, MPM.dir, path.resolve('.'), { minCopies: 4, label: 'mark proof roads: ' })) ck(r.name, r.pass);
    console.log(fail ? `${fail} FAILED (${pass} passed)` : `ALL PASS (${pass})`);
    process.exit(fail ? 1 : 0);
  }
  if (runsLaws) {   // ══ THE FIRST PART: the laws, the form ══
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
    // THE GATE: the proof's own (no pool pass, no probe) — its continue may go to the marked member; it is SENT when its delivery answers
    // (主开发 r7378 (1) + r8865: the gate stamps no wall's proof — auto-resume's delivery answer, markProofDelivered, does)
    const g1 = await w.capA(() => w.eng.beforeAutoResumeFire('s', s));
    ck(`mark proof gate: at the fire the proof's own gate lets ITS continue go onto Home — no pass moved it — and says it is SENT only when its delivery answers (gate ${g1}, on ${w.on('s')}, journal ${J(w.lines.filter((l) => /reset mark's proof — its own continue/.test(l)).length)})`,
      g1 === true && w.on('s') === 'M' && w.lines.some((l) => /\[auto-resume\] s: the reset mark's proof — its own continue may go to .*; it is SENT when its delivery answers/.test(l)));
    w.cap(() => w.eng.markProofDelivered('s', g1 === true));   // auto-resume's own delivery answer: the proof is SENT now
    // ⑦ REFUSED: the proof's turn walls ON Home, on the marked week — said once; its end on the store's ONE row («failed», r8865); the
    // wall's own wait follows; the mark asks no more
    w.capture(s, 'seven_day');   // r8874: through the real capture (the rate-limit event, the turn's end)
    const refusedN = w.said('refused') + w.said('refusedKept');
    const row7 = w.eng.markTryRowFor(w.M) || {};
    ck(`mark proof ⑦: the proof's turn refused ON Home is said ONCE in it (refused ${w.said('refused')}, kept ${w.said('refusedKept')}), its journal line names the refusal, the row says it (${J(row7.kind || null)}), and "s" is armed for the wall's own wait — no second proof arm (proof arms ${w.proofArms('s').length})`,
      refusedN === 1 && w.lines.some((l) => /\[pool\] s: the reset mark on .* was REFUSED at its one try/.test(l)) && row7.kind === 'failed' && w.proofArms('s').length === 1 && w.arms.filter((a) => a.id === 's').length === 2);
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
    const red = engRed('spend-dropped', [['  _markProofs.set(id, mp); markProofSpend(mp.keys);\n', '  _markProofs.set(id, mp);   // PATCHED: the mark is never spent\n'], ["  let stamped = false; try { stamped = !!(st && typeof st.noteSpent === 'function' && st.noteSpent(mp.member, mp.parts || {}, now)); } catch { stamped = false; }", '  let stamped = true;   /* RED: the gate lays no spent fact either */']]);   // r8941 (1): the gate's spent fact on disk taken out too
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
    const red = engRed('owed-dropped', [["  if (!attended && (!ar || typeof ar.armIfEnabled !== 'function' || (typeof ar.enabledFor === 'function' && !ar.enabledFor(session)))) return false;", "  if (!attended && (!ar || typeof ar.armIfEnabled !== 'function')) return false;   // PATCHED"], ["  if (!armed) return false;\n", ""]]);   // r7182 (c): the arm's answer is a second clause of this law — both dropped
    const b = red ? offScene(red) : null;
    ck(`mark proof ⑤ RED: without that test (and without the arm's answer, r7182 (c), its second clause) the conversation is moved onto Home with no continue owed — the person's next turn would land on a guess (on ${b})`, b === 'M');
  }
  // ⑥ A PIN IS NEVER WRITTEN OVER (a pin that HOLDS: on its own pin — a used-up pin it rides off counts for the try, r8256 (i))
  {
    const pinScene = (E) => { const v = world({ E }); if (!v) return null; const s = v.mk('s'); s._poolPin = { memberId: v.X, at: Date.now() - 1000 }; v.wall(s, v.X); return v.on('s'); };
    const r = pinScene(engReal);
    ck(`mark proof ⑥: a conversation pinned to Work is never moved for a proof (on ${r})`, r === 'X');
    const red = engRed('pin-dropped', [['  if (!sid || !poolId || session.host || pinHolds(session)) return null;', '  if (!sid || !poolId || session.host) return null;   /* PATCHED */']]);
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
        first === v.M && second === v.X && v.lines.some((l) => l.includes(`placed on ${v.M} — a person marked it reset, unconfirmed: this spawn is that mark's one proof`)));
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
        /The first conversation of its pool that has to change account will check it/.test(wd) && w0 === 'No stopped conversation is waiting on this account right now.' && /2 it stopped are parked on other accounts/.test(w2));
    }
  }

  // THE TIER RULE (主开发 r8865 (7)) for the r7182 block below: the fast run keeps every law's leg and ONE red for the block (leg 1's,
  // lands-dropped); its other eight reds run in the heavy twin
  if (!POOL_MARK_PROOF_AXIS) console.log('  · r7182: every law leg runs here, with ONE red for the block (leg 1, lands-dropped); its other eight reds (leg 2, leg 3, (a), (b) twice, (c), (e), (f)) run in the heavy twin test-pool-mark-proof-axis');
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
    const red = engRed('lands-dropped', [["    if (lands !== mp.member) { why = 'the conversation no longer lands on it'; code = 'moved'; }", "    if (false) { why = 'the conversation no longer lands on it'; code = 'moved'; }"],
      ["  return lands !== mp.member ? { why: 'the conversation no longer lands on it', code: 'moved' } : null;", '  return null;   /* RED: the landing not asked after the write either (主开发 r9062 (2)) */']]);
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
      v.capture(s, bucket === 'fiveHour' ? 'five_hour' : 'seven_day');   // r8874: through the real capture
      return { v, refused: v.said('refused'), kept: v.said('refusedKept') };
    };
    const a = await refuseScene(engReal, 'sevenDay'), b = await refuseScene(engReal, 'fiveHour');
    const rows = typeof ZH[KEYS.refused] === 'string' && /已清除/.test(ZH[KEYS.refused]) && typeof ZH[KEYS.refusedKept] === 'string' && /不会再试/.test(ZH[KEYS.refusedKept])
      && typeof JA[KEYS.refused] === 'string' && /消しました/.test(JA[KEYS.refused]) && typeof JA[KEYS.refusedKept] === 'string' && /これ以上は試しません/.test(JA[KEYS.refusedKept]);
    ck(`mark proof (r7182 leg 2) the MARKED lane refused says «cleared» alone (${J(a && { refused: a.refused, kept: a.kept })}); ANOTHER lane refused says «not confirmed … asks no more tries» alone (${J(b && { refused: b.refused, kept: b.kept })}); each by its own dictionary row (zh, ja: ${rows})`,
      !!a && a.refused === 1 && a.kept === 0 && !!b && b.refused === 0 && b.kept === 1 && rows);
    if (POOL_MARK_PROOF_AXIS) {
    const sw = engRed('sentences-swapped', [["markProofLine(session, mp, kept0 ? 'refusedKept' : 'refused');", "markProofLine(session, mp, kept0 ? 'refused' : 'refusedKept');"]]);   // r8865: the line said beside the row's answer (markProofRefused)
    const as = sw ? await refuseScene(sw, 'sevenDay') : null;
    ck(`mark proof RED (leg 2): the two sentences swapped — the marked lane's refusal says «not confirmed» (${J(as && { refused: as.refused, kept: as.kept })})`, !!as && as.refused === 0 && as.kept === 1);
    }
    const restart = (E) => { if (!b) return null; const f = world({ reuse: b.v, E }); const u = f.mk('u'); f.wall(u, f.X); return { on: f.on('u'), arms: f.proofArms('u').length }; };
    const r3 = restart(engReal);
    ck(`mark proof (r7182 leg 3) after a refusal through ANOTHER lane, a FRESH engine over the same stores (the hub restarted: the in-memory spend forgotten) places NO further proof — that lane's demotion stands on disk (${J(r3)})`, !!r3 && r3.on === 'X' && r3.arms === 0);
    if (POOL_MARK_PROOF_AXIS) {
    const nv = engRed('verdict-dropped', [["  return v && v.usable === true ? null : 'other-limit';\n", "  return null;   // PATCHED: the verdict with the mark laid on dropped\n"], ["  let stamped = false; try { stamped = !!(st && typeof st.noteSpent === 'function' && st.noteSpent(mp.member, mp.parts || {}, now)); } catch { stamped = false; }", '  let stamped = true;   /* RED: the gate lays no spent fact either */']]);   // r8941 (1): the gate's spent fact taken out too, so the scene judges the lane's demotion alone
    // r8941 (1): the red builds its OWN refusal with its copy — the real scene's gate lays the spent fact on disk, a second guard the
    // restart of «b» would read whatever copy restarts
    const r3r = nv ? await (async () => { const bn = await refuseScene(nv, 'fiveHour'); if (!bn) return null; const f = world({ reuse: bn.v, E: nv }); const u = f.mk('u'); f.wall(u, f.X); return { on: f.on('u'), arms: f.proofArms('u').length }; })() : null;
    ck(`mark proof RED (leg 3): the placing's «other limit» dropped — the restarted hub sends a SECOND conversation onto the member that just refused (${J(r3r)})`, !!r3r && r3r.on === 'M' && r3r.arms === 1);
    }
  }
  // (a) A PROOF WHOSE CONVERSATION IS GONE gives its mark back (as the gate's own branch does): a later wall takes the proof
  {
    const goneScene = (E) => { const v = world({ E }); if (!v) return null; const s = v.mk('s'), t = v.mk('t'); v.wall(s, v.X); v.sessions.delete('s'); v.wall(t, v.X); return { t: v.on('t'), arms: v.proofArms('t').length, said: v.lines.some((l) => /\[pool\] s: the reset mark's proof on .* ended unsent \(its conversation is gone\)/.test(l)) }; };
    const r = goneScene(engReal);
    ck(`mark proof (r7182 (a)) the proof's conversation closed before its fire: the proof ends unsent, said in the journal, and its mark is given back — the next wall ("t") takes it (${J(r)})`, !!r && r.t === 'M' && r.arms === 1 && r.said);
    if (POOL_MARK_PROOF_AXIS) {
    const red = engRed('hold-keeps-spent', [['  markProofSpend(p.keys, false);\n', '']]);
    const b = red ? goneScene(red) : null;
    ck(`mark proof RED ((a)): an end that keeps the mark spent leaves the mark asking nothing — "t" stays (${J(b)})`, !!b && b.t === 'X' && b.arms === 0);
    }
  }
  // (b) the press's own test still OUT on the member counts as one out — at the placing and at a start
  {
    const outScene = (E) => { const v = world({ E, firesOut: 'M-PLACEHOLDER' }); return v; };
    const fo = (E) => { const v0 = world({ E }); if (!v0) return null; const v = world({ reuse: v0, E, firesOut: v0.M }); const s = v.mk('s'); v.wall(s, v.X); const st = v.cap(() => v.eng.poolChooserForModel(v.P, { model: 'sonnet' })); return { on: v.on('s'), arms: v.proofArms('s').length, start: st === v.M ? 'M' : st === v.X ? 'X' : st }; };
    void outScene;
    const r = fo(engReal);
    ck(`mark proof (r7182 (b)) a press's own test still out on Home counts as one out: no wall proof, no start's guess there (${J(r)})`, !!r && r.on === 'X' && r.arms === 0 && r.start === 'X');
    if (POOL_MARK_PROOF_AXIS) {
    const red = engRed('fires-out-dropped', [["    if (markProofFiresOut(m.id, now)) continue;   // 主开发 r7182 (b): the press's own test still out on it\n", ""]]);
    const b = red ? fo(red) : null;
    ck(`mark proof RED ((b)): without it the wall's proof goes onto a member whose press's test is still out — two tests of one member (${J(b && { on: b.on })})`, !!b && b.on === 'M');
    const red2 = engRed('fires-out-start-dropped', [["      const keys = !m || flying.has(m.id) || markProofOutFor(m.id, now) || markProofFiresOut(m.id, now) ? null : standingPlanMark(m.id, fam);", "      const keys = !m || flying.has(m.id) || markProofOutFor(m.id, now) ? null : standingPlanMark(m.id, fam);"]]);   // stale-pins: kept — the RED plants back the start's line without its one-out clause
    const b2 = red2 ? fo(red2) : null;
    ck(`mark proof RED ((b), r7270 (2): the START's own clause): without it a new conversation starts on a member whose press's test is still out (${J(b2 && { start: b2.start })})`, !!b2 && b2.start === 'M');
    }
  }
  // (c) THE ARM's ANSWER FIRST: an arm that answers nothing moves nothing, says nothing, spends nothing
  {
    const nullScene = (E) => { const v = world({ E, armNull: true }); if (!v) return null; const s = v.mk('s'); v.wall(s, v.X); return { on: v.on('s'), tries: v.said('tries'), placed: v.lines.some((l) => /takes this conversation as its one proof/.test(l)) }; };
    const r = nullScene(engReal);
    ck(`mark proof (r7182 (c)) an arm that answers nothing: no move, no «tries» line, no proof placed (${J(r)})`, !!r && r.on === 'X' && r.tries === 0 && !r.placed);
    if (POOL_MARK_PROOF_AXIS) {
    const red = engRed('arm-ignored', [["  if (!armed) return false;\n", ""]]);
    const b = red ? nullScene(red) : null;
    ck(`mark proof RED ((c)): a placing that ignores the arm's answer moves the conversation with no continue owed (${J(b)})`, !!b && b.on === 'M');
    }
  }
  // (e) + (f): the press's «will check it» only where the placing would place it today (the start's own decision, START_ASK, holds the
  // same gates: each red drops it with them)
  {
    const PROMISE = "capsOf(a.backend || 'claude').planC && !markProofGates(key, a.id, null, null, Date.now(), { lanes: lanesIn }) && (() =>";
    const pressScene = (E, opts) => { const v = world({ E, ...opts }); if (!v) return null; const n = v.cap(() => v.eng.claimPressTest(v.M, ['plan:7d'])); return n; };
    const e1 = pressScene(engReal, { readM: reading({ days: 2, u5: 1 }) });
    ck(`mark proof (r7182 (e)) the press's sentence is not said for a member still spent on ANOTHER lane with the mark laid on (${J(e1)})`, !!e1 && e1.code === 'nobody' && !e1.proof);
    if (POOL_MARK_PROOF_AXIS) {
    const re = engRed('press-gates-dropped', [[PROMISE, "capsOf(a.backend || 'claude').planC && (() =>"], [START_ASK, '']]);
    const e1r = re ? pressScene(re, { readM: reading({ days: 2, u5: 1 }) }) : null;
    ck(`mark proof RED ((e)): without the placing's gates the press promises a check nobody will place (${J(e1r)})`, !!e1r && e1r.code === 'waiting');
    }
    const f1 = pressScene(engReal, { codex: true });
    ck(`mark proof (r7182 (f)) in a pool whose processes hold their member (Codex) the press's sentence is not said (${J(f1)})`, !!f1 && f1.code === 'nobody' && !f1.proof);
    if (POOL_MARK_PROOF_AXIS) {
    const rf = engRed('press-harness-dropped', [[PROMISE, "!markProofGates(key, a.id, null, null, Date.now(), { lanes: lanesIn }) && (() =>"], [GATES_FN, GATES_FN + GATES_PASS], [START_ASK, '']]);
    const f1r = rf ? pressScene(rf, { codex: true }) : null;
    ck(`mark proof RED ((f)): without the harness clause (every gate passing in the copy) the press promises a wall's check a Codex pool never makes (${J(f1r)})`, !!f1r && f1r.code === 'waiting');
    }
  }

  // ══ 主开发 r7270: THE LAW — what a person is told is true in every branch that can say it: only a proof ended UNSENT says «not tried» and
  // gives its mark back. A proof SENT (r7378 (1) + r8865: at its DELIVERY) is held until its turn tells (ran / refused); its bound counts from
  // the SENDING and ends it SILENTLY (the journal only), its mark kept spent ══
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
    const red = engRed('sent-unstamped', [["  if (ok) { p.sentAt = now; markProofSpentOnDisk(p, now); console.log(", "  if (ok) { console.log("]]);   // the RED: the delivery's stamp dropped (r7378 (1): a wall's proof is stamped there, never at its gate)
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
    const red = engRed('near-arm-kept', [["      if (step && !attended) { try { ar.noteRecovered(id, 'the proof of a reset mark was not placed', { worked: false }); } catch { } }\n", ""]]);
    const b = red ? failScene(red) : null;
    ck(`mark proof RED (r7270 (1)): without the take-back the near arm stands for a proof never placed (${J(b && { taken: b.taken })})`, !!b && !b.taken);
  }
  // ══ THE FORM (主开发 r8863 / r8865): THE TRAIN's KEPT LEGS ON THE RELEASE's ROAD, AND THE FORM's NEW CELLS — the pick and a pin (markTryPick
  // skips a pin only when it HOLDS on another member), the start road (reserved at the choice, spent at its first turn, its lapses on the
  // ROW), the wall's proof SENT at its delivery, a person's Continue as the WALL's proof (attended), a served wall proof that confirms, the
  // promise only where a start would take it, the joins in Chinese. The press is the release's: claimPressTest → markTryPick → its batch for
  // one id (the stand-in's resumeBatch, the try's own pair). Each leg with its red on a patched copy of the real engine (or the real words) ══
  {
    const MIN = 60e3;
    const stop = (s, member, ago = 30) => { s._stoppedBy = { kind: 'quota', at: Date.now() - ago * MIN, refusedAt: Date.now() - ago * MIN, memberId: member, bucket: 'sevenDay' }; return s; };
    const rowOf = (v) => { const r = v.eng.markTryRowFor(v.M) || null; return r ? { kind: r.kind || null, why: r.why || null, ...(r.rests === true ? { rests: true } : {}) } : null; };
    const servedOf = (v) => { const c = RCS.at(v.dataDir).get(v.M); return c ? Object.keys(c.lanes || {}).filter((l) => c.lanes[l] && c.lanes[l].servedAt).sort() : []; };
    const press = (v) => v.cap(() => v.eng.claimPressTest(v.M, ['plan:7d'], { pressed: 'p' })) || {};
    const read = (rel) => fs.readFileSync(path.resolve(rel), 'utf8');
    const tZhL = (k, p) => (ZH[k] !== undefined ? ZH[k] : k).replace(/\{(\w+)\}/g, (m, x) => (p && p[x] !== undefined ? String(p[x]) : m));
    // ── r8865 (3) THE PICK AND A PIN. The release's pick skipped EVERY pinned conversation (`poolPinOf(s)`: the owner's scene X again); the
    // form's skips one only when its pin HOLDS on ANOTHER member. RED for (i) and the riders: the release's pick line (one copy, two readers)
    const pickAnyPin = engRed('pick-any-pin', [['!pools.has(s._accountId) || (pin && pin.memberId !== key && pinHolds(s)) || _markProofs.has(sid)', '!pools.has(s._accountId) || poolPinOf(s) || _markProofs.has(sid)   /* RED: the release — every pinned conversation skipped */']]);
    // (i) THE ONLY CONVERSATION STOPPED AT A LIMIT is pinned to Home itself and sits on it (its pin holds there, stopped at Home's limit): the
    // press picks it, its try goes on Home through the try's own gate, and its served turn confirms the mark
    const onOwnPin = async (E) => {
      const v = world({ E }); if (!v) return null;
      const x = stop(v.mk('a', v.M), v.M); x._poolPin = { memberId: v.M, at: Date.now() - 3600e3 };
      const r = press(v), sid = v.batches[0] ? v.batches[0].sid : null;
      let g = null; if (sid) { g = await v.capA(() => v.eng.beforeAutoResumeFire(sid, x, { personAsked: true })); if (g) await v.deliver(sid); }
      if (g) { v.eng.noteServedModel(x, 'sonnet'); v.cap(() => v.eng.noteTurnEnd(x)); await turned(v); }
      return { code: r.code || null, pick: sid, gate: g, on: v.on('a'), row: (rowOf(v) || {}).kind || null, confirmed: servedOf(v), pin: !!x._poolPin && x._poolPin.memberId === v.M };
    };
    const pi = await onOwnPin(engReal), piR = pickAnyPin ? await onOwnPin(pickAnyPin) : null;
    ck(`mark try (r8865 (3) (i)) THE ONLY conversation stopped at a limit is pinned to Home itself, its pin holding there: the press picks it, its try goes on Home through the try's gate, served — the mark confirmed, the pin untouched (${J(pi)})`,
      !!pi && pi.code === 'moved' && pi.pick === 'a' && pi.gate === true && pi.on === 'M' && pi.row === 'served' && J(pi.confirmed) === J(['plan:7d']) && pi.pin);
    ck(`mark try RED (r8865 (3) (i), the release's pick: every pin skipped): the conversation pinned to Home is never tried (${J(piR && { code: piR.code, pick: piR.pick })})`, !!piR && piR.code !== 'moved' && piR.pick === null);
    // (ii) A PIN THAT HOLDS ON ANOTHER MEMBER: the only stopped conversation sits on its own pin, Spare (used up), stopped there — never picked,
    // never moved, nothing sent. RED: a pick with no pin clause takes it onto Home
    const heldElsewhere = (E) => {
      const v = world({ E }); if (!v) return null;
      const x = stop(v.mk('p', v.Y), v.Y); x._poolPin = { memberId: v.Y, at: Date.now() - 3600e3 };
      const r = press(v);
      return { code: r.code || null, batches: v.batches.length, on: v.on('p'), pin: !!x._poolPin && x._poolPin.memberId === v.Y };
    };
    const ph = heldElsewhere(engReal);
    const noPinClause = engRed('pick-no-pin-clause', [['(pin && pin.memberId !== key && pinHolds(s)) || ', '/* RED: no pin clause */ ']]);
    const phR = noPinClause ? heldElsewhere(noPinClause) : null;
    ck(`mark try (r8865 (3) (ii)) a conversation whose pin HOLDS on another member (on its own pin, Spare) is never picked: the press sends nothing and it stays (${J(ph)})`, !!ph && ph.code !== 'moved' && ph.batches === 0 && ph.on === 'Y' && ph.pin);
    ck(`mark try RED (r8865 (3) (ii), a pick with no pin clause): the person's pin is passed over — the conversation is taken onto Home (${J(phR)})`, !!phR && phR.code === 'moved' && phR.on === 'M');
    // THE TIER RULE (主开发 r8865 (7)): the fast run keeps the pin cells (i) / (ii) above and the r8283 MUST leg below, each with its red; the
    // owner's scene of twenty, THE MARK WRONG, r8283 (a) and the working pin, with their reds, run in the heavy twin
    if (!POOL_MARK_PROOF_AXIS) console.log('  · THE PIN RIDERS: the pin cells (i) / (ii) and the r8283 MUST leg (a rider pinned to the marked member itself) run here, each with its red; the owner scene of twenty conversations, THE MARK WRONG, r8283 (a) and the working pin, with their reds, run in the heavy twin test-pool-mark-proof-axis');
    if (POOL_MARK_PROOF_AXIS) {
    // 主开发 r8256 (i) / r8268: A PIN THAT IS USED UP COUNTS FOR THE MARK's ONE TRY — the owner's scene: twenty conversations stopped on Work's
    // limit, every one PINNED to Spare (used up) and riding Work. The press on Home takes the one that waited longest to Home (its pin record
    // untouched), through the try's own gate; the nineteen stay. RED: the release's pick (any pin skipped) takes none
    const riders = async (E, { wrong = false } = {}) => {
      const v = world({ E }); if (!v) return null;
      const ids = Array.from({ length: 20 }, (_, i) => 'c' + String(i).padStart(2, '0'));
      const ss = ids.map((id, i) => { const x = stop(v.mk(id), v.X, 60 - i); x._poolPin = { memberId: v.Y, at: Date.now() - 3600e3 }; return x; });
      const r = press(v), sid = v.batches[0] ? v.batches[0].sid : null;
      const moved = ids.filter((id) => v.on(id) === 'M');
      let gate = null, after = null;
      if (sid) { gate = await v.capA(() => v.eng.beforeAutoResumeFire(sid, v.sessions.get(sid), { personAsked: true })); if (gate) await v.deliver(sid); }
      if (wrong && sid) {   // the mark was wrong: Home refuses the rider's turn on the marked week
        v.capture(v.sessions.get(sid), 'seven_day');   // r8874: through the real capture
        after = { row: (rowOf(v) || {}).kind || null, others: ids.filter((id) => id !== sid && v.on(id) === 'M').length, record: !!RCS.at(v.dataDir).tryOf(v.M) };
      }
      return { code: r.code || null, sid, gate, moved, onX: ids.filter((id) => v.on(id) === 'X').length, pins: ss.every((x) => !!x._poolPin && x._poolPin.memberId === v.Y), batches: v.batches.length, after };
    };
    const rd = await riders(engReal), rdR = pickAnyPin ? await riders(pickAnyPin) : null;
    ck(`mark proof (r8256 (i)) THE OWNER's SCENE: twenty conversations stopped on Work, each pinned to Spare (used up) and riding Work — the press on Home takes the one that waited longest to Home through the try's gate, the nineteen stay, the pins untouched (${J(rd && { code: rd.code, sid: rd.sid, gate: rd.gate, moved: rd.moved, onX: rd.onX, pins: rd.pins, batches: rd.batches })})`,
      !!rd && rd.code === 'moved' && rd.sid === 'c00' && rd.gate === true && J(rd.moved) === J(['c00']) && rd.onX === 19 && rd.pins && rd.batches === 1);
    ck(`mark proof RED (r8256 (i)): the release's pick (any pin skipped) takes none of the twenty (${J(rdR && { code: rdR.code, moved: rdR.moved })})`, !!rdR && rdR.moved.length === 0 && rdR.code !== 'moved');
    // the mark WRONG: the rider's try is refused on Home — the row says it, its record cleared, nobody else moved. RED: a press that takes
    // every rider leaves the others on the refused Home
    const rw = await riders(engReal, { wrong: true });
    const everyRider = engRed('pick-every-rider', [["  const end = moveLink(pick.poolId, sid, key, { why: 'mark-try',\n", "  for (const [sid2, s2] of activeSessions) if (sid2 !== sid && s2 && s2._stoppedBy && s2._accountId === pick.poolId) moveLink(pick.poolId, sid2, key, { why: 'mark-try' });   /* RED: every rider taken */\n  const end = moveLink(pick.poolId, sid, key, { why: 'mark-try',\n"]]);
    const rwR = everyRider ? await riders(everyRider, { wrong: true }) : null;
    ck(`mark proof (r8256 (i)) THE MARK WRONG: the rider's try is refused on Home — the row says it (${J(rw && rw.after && rw.after.row)}), its record cleared, nobody else on Home (${J(rw && rw.after && rw.after.others)})`, !!rw && !!rw.after && rw.after.row === 'failed' && rw.after.others === 0 && rw.after.record === false);
    ck(`mark proof RED (r8256 (i)): a press that takes every rider leaves the others on the refused Home (${J(rwR && rwR.after && rwR.after.others)})`, !!rwR && !!rwR.after && rwR.after.others > 0);
    }
    // 主开发 r8283 MUST: A RIDER PINNED TO THE VERY MEMBER THAT WAS MARKED (pinned to Home, Home used up, riding Work) — the press places it on
    // Home, its OWN pin, and the REAL fire gate (markProofGate) sends it there. RED: the gate as at a72a0bc8a ends it «pinned since», link back
    const ownPin = async (E) => {
      const v = world({ E }); if (!v) return null;
      const x = stop(v.mk('o'), v.X); x._poolPin = { memberId: v.M, at: Date.now() - 3600e3 };
      const r = press(v), placed = v.on('o');
      const g = await v.capA(() => v.eng.beforeAutoResumeFire('o', x, { personAsked: true }));
      const sent = g ? await v.deliver('o') : false;
      return { code: r.code || null, placed, gate: g === true, sent, on: v.on('o'), pinnedLine: v.lines.some((l) => /not sent \(pinned since\)/.test(l)), pin: !!x._poolPin && x._poolPin.memberId === v.M };
    };
    const op = await ownPin(engReal);
    const gateRed = engRed('gate-pin-as-it-stood', [["  if (pinNow && pinNow.memberId !== mp.member && pinHolds(session)) { why = 'pinned since'; code = 'pinned'; }", "  if (pinHolds(session)) { why = 'pinned since'; code = 'pinned'; }   /* RED: the gate as at a72a0bc8a */"]]);
    const opR = gateRed ? await ownPin(gateRed) : null;
    ck(`mark proof (r8283 MUST) a rider pinned to the MARKED member itself: the press places it on Home, its own pin, and the REAL fire gate sends it there (${J(op)})`,
      !!op && op.code === 'moved' && op.placed === 'M' && op.gate && op.sent && op.on === 'M' && !op.pinnedLine && op.pin);
    ck(`mark proof RED (r8283 MUST): the gate as at a72a0bc8a ends that try «pinned since» and puts it back on Work (${J(opR)})`, !!opR && !opR.gate && opR.pinnedLine && opR.on === 'X');
    if (POOL_MARK_PROOF_AXIS) {
    // 主开发 r8283 (a): A PIN THAT SERVES AGAIN while its return is still owed (pinned to Spare, Spare usable, still on Work) is NO rider: never
    // taken by the press. RED: «the link is not the pin» alone (pinRides as at a72a0bc8a) takes it to Home
    const owed = (E) => {
      const v = world({ E, readY: reading({ u7: 0.2 }) }); if (!v) return null;
      const x = stop(v.mk('q'), v.X); x._poolPin = { memberId: v.Y, at: Date.now() - 3600e3 };
      const r = press(v);
      return { code: r.code || null, on: v.on('q'), batches: v.batches.length };
    };
    const ow = owed(engReal);
    const ridesRed = engRed('rides-by-link-alone', [["    return !memberCanServe(pid, p.memberId, null, null, Date.now(), familyOfModel(sessionModelFor(session)));", "    return true;   // PATCHED: «the link is not the pin» alone, as at a72a0bc8a"]]);
    const owR = ridesRed ? owed(ridesRed) : null;
    ck(`mark proof (r8283 (a)) a pin that serves again while its return is owed is no rider: the press leaves it where it is (${J(ow)}); red: the link-not-pin test alone takes it to Home (${J(owR)})`,
      !!ow && ow.on === 'X' && ow.batches === 0 && ow.code !== 'moved' && !!owR && owR.on === 'M' && owR.code === 'moved');
    // A PINNED CONVERSATION ON ITS WORKING PIN (Spare usable; a stop of its own on record there) is never taken. RED: «any pin counts»
    const working = (E) => {
      const v = world({ E, readY: reading({ u7: 0.2 }) }); if (!v) return null;
      const x = stop(v.mk('w', v.Y), v.Y); x._poolPin = { memberId: v.Y, at: Date.now() - 3600e3 };
      const r = press(v);
      return { code: r.code || null, on: v.on('w'), batches: v.batches.length };
    };
    const wk = working(engReal);
    const anyPin = engRed('any-pin-counts', [["const pinHolds = (session, poolId = null) => !!poolPinOf(session, poolId) && !pinRides(session, poolId);", "const pinHolds = (session, poolId = null) => false;   // PATCHED: any pin counts"]]);
    const wkR = anyPin ? working(anyPin) : null;
    ck(`mark proof (r8256 (i)) a pinned conversation ON ITS WORKING PIN is never taken by the press (${J(wk)}); red: «any pin counts» takes it to Home (${J(wkR)})`,
      !!wk && wk.on === 'Y' && wk.batches === 0 && wk.code !== 'moved' && !!wkR && wkR.on === 'M');
    }
    // ── r7397 (3) THE START ROAD (r8865 (4): a CHANGE to 2.369.432 — the spend moves from the choice to the first turn's sending): the mark
    // RESERVED at the spawn, bound to its conversation by ITS OWN create (the created frame's `proof`), spent when a turn runs; a bound start
    // that sends no turn lapses — «not tried» in it, «not tried» on the ROW, the mark given back (the next wall takes it)
    const startScene = async (E, { runs = false, died = false, other = false, taken = false } = {}) => {
      const v = world({ E }); if (!v) return null;
      const nm = (x) => (x === v.M ? 'M' : x === v.X ? 'X' : x === v.Y ? 'Y' : x);
      const first = v.cap(() => v.eng.poolChooserForModel(v.P, { model: 'sonnet', startProofId: 'sp-1' }));
      const n1 = v.mk('n1', first || v.X);
      const bound = v.cap(() => v.eng.markProofStartBind(n1, { startProofId: other ? 'sp-other' : 'sp-1' }));   // r7633 (2): only the start that made it
      const rowBound = (rowOf(v) || {}).kind || null;
      const second = v.cap(() => v.eng.poolChooserForModel(v.P, { model: 'sonnet' }));
      const real = Date.now; let out = null;
      try {
        if (runs) { Date.now = () => real() + 3 * MIN; n1._isStreaming = true; v.wall(v.mk('probe'), v.X); }
        if (taken) { Date.now = () => real() + 3 * MIN; Object.assign(n1, { _isStreaming: true, _bridgeHeldInputs: { replaying: true } }); v.wall(v.mk('probe'), v.X); Object.assign(n1, { _isStreaming: false, _bridgeHeldInputs: null }); }   // row B-b4bf: its first message waits in the hub, the sweep looks, then a Stop takes it back
        if (died) { Date.now = () => real() + 3 * MIN; n1._turnStartedAt = Date.now(); v.sessions.delete('n1'); }   // r7633 (3): its first turn ran, then its process died before any look
        Date.now = () => real() + 11 * MIN;
        if (runs) n1._isStreaming = true;
        v.cap(() => v.eng.markTryRowFor(v.M));   // the row's own read asks whether the try is out: a start past its hold lapses there
        const rowLapsed = v.cap(() => rowOf(v));
        const t = v.mk('t'); v.wall(t, v.X);
        out = { first: nm(first), second: nm(second), bound: bound && { member: nm(bound.member), name: bound.name }, rowBound, rowLapsed, billing: n1._markProofStart, notTried: v.said('expired'), tTakes: v.proofArms('t').length };
      } finally { Date.now = real; }
      return out;
    };
    const st = await startScene(engReal);
    ck(`mark proof (r7397 (3)) the start road: the new conversation on Home is BOUND as the proof (its created frame says it; the row «trying»), a second start goes to Work; with no turn run within ten minutes it says «not tried», the ROW says «not tried» (its hold), and the mark is given back — the next wall takes it (${J(st)})`,
      !!st && st.first === 'M' && st.second === 'X' && !!st.bound && st.bound.member === 'M' && st.bound.name === 'Home' && st.rowBound === 'trying' && !!st.rowLapsed && st.rowLapsed.kind === 'not-run' && st.rowLapsed.why === 'hold' && !st.rowLapsed.rests && st.notTried === 1 && st.tTakes === 1);
    if (POOL_MARK_PROOF_AXIS) {   // the round's lens three (主开发 r8899, the page's should): markedForProof's guard — Work and Spare carry no mark, Home does; its leg is st.first === 'M' above
      const dryOrder = engRed('marked-dry-order', [["      if (!keys) continue;\n      { const k0 = standingPlanMark(m.id); if (k0 && (_markProofLapses.get(k0.join(',')) || 0) >= 2) continue; }", "      if ((_markProofLapses.get(standingPlanMark(m.id).join(',')) || 0) >= 2) continue;   /* RED: the dry's order — a member with no mark read before the guard */\n      if (!keys) continue;"]]);
      const stD = dryOrder ? await startScene(dryOrder) : null;
      ck(`mark proof RED (the round's lens three: markedForProof in the dry's order, the lapse read before its guard): a member with no mark throws, the catch swallows it — the start road reserves nothing, the first start is not Home and binds no proof (${J(stD && { first: stD.first, bound: stD.bound })})`, !!stD && stD.first !== 'M' && !stD.bound);
    }
    const stRun = await startScene(engReal, { runs: true });
    ck(`mark proof (r7397 (3)) a start's first turn that RUNS spends the mark: no «not tried», and no wall takes a second proof (${J(stRun && { notTried: stRun.notTried, tTakes: stRun.tTakes })})`, !!stRun && stRun.notTried === 0 && stRun.tTakes === 0);
    if (POOL_MARK_PROOF_AXIS) {   // row B-b4bf (主开发 r18080 (4)): the tier rule, in the twin
      const stT = await startScene(engReal, { taken: true }), redWaits = engRed('spent-while-it-waits', [['live._isStreaming === true && !live._bridgeHeldInputs?.replaying', 'live._isStreaming === true']]), stTR = redWaits ? await startScene(redWaits, { taken: true }) : null;
      ck(`mark proof (B-b4bf) a start's first message that waits in the hub and is taken back by a Stop spends nothing: the mark is given back at its hold, and the next wall takes it (${J(stT && { row: stT.rowLapsed, tTakes: stT.tTakes })}); RED, a message that waits read as a turn that runs: the mark is spent and nobody proves it (${J(stTR && { tTakes: stTR.tTakes })})`,
        !!stT && !!stT.rowLapsed && stT.rowLapsed.kind === 'not-run' && stT.rowLapsed.why === 'hold' && stT.tTakes === 1 && !!stTR && stTR.tTakes === 0);
    }
    const redSpawn = engRed('spent-at-spawn', [["      if (d.proving && d.proving.state === 'marked') { _markProofStartRes.set(d.to,", "      if (d.proving && d.proving.state === 'marked') { markProofSpend(standingPlanMark(d.to)); _markProofStartRes.set(d.to,"]]);
    const stR = redSpawn ? await startScene(redSpawn) : null;
    ck(`mark proof RED (r7397 (3), 2.369.432's start: spent AT THE CHOICE): a new conversation that never runs a turn leaves the mark spent, and the next wall takes no try (${J(stR && { tTakes: stR.tTakes })})`, !!stR && stR.tTakes === 0);
    // r7633 (2): the reservation binds only to the start that made it
    const wrongBind = await startScene(engReal, { other: true });
    ck(`mark proof (r7633 (2)) the start's reservation binds ONLY to the start that made it — another create of that member (a resume, a pinned start) binds nothing (${J(wrongBind && wrongBind.bound)})`, !!wrongBind && !wrongBind.bound);
    const redBind = engRed('bind-any', [['    if (!r.startProofId || r.startProofId !== startProofId) return null;', '    if (false) return null;']]);
    const wbR = redBind ? await startScene(redBind, { other: true }) : null;
    ck(`mark proof RED (r7633 (2)): a bind that takes any create binds another create of that member (${J(wbR && wbR.bound)})`, !!wbR && !!wbR.bound);
    // r7633 (3): a start proof whose first turn RAN is spent though its process died before any look
    const died = await startScene(engReal, { died: true });
    ck(`mark proof (r7633 (3)) a start proof whose first turn ran, its process dead before any look: the turn spent the mark — no «not tried», no second proof (${J(died && { notTried: died.notTried, tTakes: died.tTakes })})`, !!died && died.notTried === 0 && died.tTakes === 0);
    const redDied = engRed('died-unsent', [["  if (gone && p.cause === 'start' && !p.sentAt && p.sess && (p.sess._isStreaming === true || Number(p.sess._turnStartedAt) >= p.at)) markProofStartRuns(sid, p, p.sess, now, true);", '']]);
    const diedR = redDied ? await startScene(redDied, { died: true }) : null;
    ck(`mark proof RED (r7633 (3)): without it the dead start's proof ends unsent — its mark given back though a turn ran there (${J(diedR && { tTakes: diedR.tTakes })})`, !!diedR && diedR.tTakes === 1);
    // r7633 (5): the Billing line's sentence is cleared at the start proof's end
    ck(`mark proof (r7633 (5)) the Billing line's sentence is cleared at the start proof's end (${J(st && st.billing)})`, !!st && st.billing === null);
    const redBill = engRed('billing-kept', [["  if (p && p.sess && p.cause === 'start') p.sess._markProofStart = null;\n", '']]);
    const stBR = redBill ? await startScene(redBill) : null;
    ck(`mark proof RED (r7633 (5)): a proof's end that keeps the Billing line draws a proof that is over (${J(stBR && stBR.billing)})`, !!stBR && stBR.billing !== null);
    // r8865 (4) NEW CELL — A START CHOSEN FOR THE MARK THAT NEVER SENDS A TURN leaves the mark UNSPENT: its reservation lapses unbound, the ROW
    // says «not tried» (its hold), the next start takes the mark again; at the SECOND lapse the start road asks it no more and the ROW says it
    // rests (the store's ONE row — r7710's rule, no second source), in en and zh. RED: the lapse without its rests flag; the words without it
    const lapses = async (E) => {
      const v = world({ E }); if (!v) return null;
      const nm = (x) => (x === v.M ? 'M' : x === v.X ? 'X' : x === v.Y ? 'Y' : x);
      const real = Date.now; const out = {};
      try {
        out.first = nm(v.cap(() => v.eng.poolChooserForModel(v.P, { model: 'sonnet', startProofId: 'sp-1' })));   // reserved — its conversation never created
        Date.now = () => real() + 11 * MIN;
        out.second = nm(v.cap(() => v.eng.poolChooserForModel(v.P, { model: 'sonnet', startProofId: 'sp-2' })));   // the first lapsed unbound: the mark UNSPENT, this start takes it again
        out.row1 = v.cap(() => rowOf(v));
        Date.now = () => real() + 22 * MIN;
        out.third = nm(v.cap(() => v.eng.poolChooserForModel(v.P, { model: 'sonnet', startProofId: 'sp-3' })));   // the second lapsed: the start road asks this mark no more
        out.row2 = v.cap(() => rowOf(v));
        const r2 = v.cap(() => v.eng.markTryRowFor(v.M)) || null;
        out.words = r2 ? { en: AW.markTryRowWords(r2, { name: 'Home' }).text, zh: AW.markTryRowWords(r2, { t: tZhL, name: 'Home' }).text } : null;
        out.lapsedLines = v.lines.filter((l) => /reservation lapsed unbound/.test(l)).length;
      } finally { Date.now = real; }
      return out;
    };
    const lp = await lapses(engReal);
    const RESTS = AW.MARK_TRY_WORDS.rests;
    ck(`mark try (r8865 (4)) A START THAT NEVER SENDS A TURN leaves the mark UNSPENT — its reservation lapsed, the row «not tried» (its hold), the next start takes the mark again; the SECOND lapse: the start road asks it no more and the ROW says it rests, in en and zh (${J(lp)})`,
      !!lp && lp.first === 'M' && lp.second === 'M' && !!lp.row1 && lp.row1.kind === 'not-run' && lp.row1.why === 'hold' && !lp.row1.rests && lp.third === 'X'
      && !!lp.row2 && lp.row2.kind === 'not-run' && lp.row2.why === 'hold' && lp.row2.rests === true && lp.lapsedLines === 2
      && !!lp.words && lp.words.en.includes(RESTS) && typeof ZH[RESTS] === 'string' && lp.words.zh.includes(ZH[RESTS]) && typeof JA[RESTS] === 'string' && !!JA[RESTS]);
    const noRests = engRed('lapse-no-rests', [["  markTryRow(member, { kind: 'not-run', why: MARK_PROOF_ROW_WHY[why] || 'hold', ...(n >= 2 ? { rests: true } : {}) });", "  markTryRow(member, { kind: 'not-run', why: MARK_PROOF_ROW_WHY[why] || 'hold' });   /* RED: the lapse without its rests flag */"]]);
    const lpR = noRests ? await lapses(noRests) : null;
    ck(`mark try RED (r8865 (4), the lapse without its rests flag): after two lapses the row says nothing of it — the person is left to believe new conversations still try the mark (${J(lpR && lpR.row2)})`, !!lpR && !!lpR.row2 && lpR.row2.kind === 'not-run' && !lpR.row2.rests);
    { const AWR0 = read('src/lib/account-wall-words.js');
      const RESTS_LINE = '      return { text: state.rests === true ? joinSaid(head, t(W.rests)) : head, presses: retry() }; }';
      const awNoRests = AWR0.split(RESTS_LINE).length === 2 ? await import(pathToFileURL(MPM.write('src/lib/account-wall-words.js', anchored(AWR0, RESTS_LINE, '      return { text: head, presses: retry() }; }   /* RED: the rests sentence gone */', 'the row without its rests sentence'), 'words-no-rests')).href) : null;
      const rr = awNoRests ? awNoRests.markTryRowWords({ kind: 'not-run', why: 'hold', rests: true }, { name: 'Home' }).text : null;
      ck(`mark try RED (r8865 (4), the row's words without the rests sentence): «${rr}»`, !!awNoRests && typeof rr === 'string' && !rr.includes(RESTS)); }
    // ── r7378 (1): THE DELIVERY STAMPS — a gate that answers true and a delivery that declines leaves no proof held as sent
    const delScene = async (E) => {
      const v = world({ E }); if (!v) return null;
      const s = v.mk('s'), t = v.mk('t');
      v.wall(s, v.X); const g = await v.capA(() => v.eng.beforeAutoResumeFire('s', s));
      v.cap(() => v.eng.markProofDelivered('s', false));
      const row = rowOf(v);
      v.wall(t, v.X);
      return { gate: g, notDelivered: v.said('notDelivered'), row, tTakes: v.proofArms('t').length };
    };
    const d1 = await delScene(engReal);
    ck(`mark proof (r7378 (1)) the gate answers true and the DELIVERY declines: the proof ends unsent — «not tried: its continue could not be delivered» said once, on the row too, the mark given back (the next wall takes it) (${J(d1)})`, !!d1 && d1.gate === true && d1.notDelivered === 1 && !!d1.row && d1.row.kind === 'not-run' && d1.row.why === 'not-delivered' && d1.tTakes === 1);
    const redGate = engRed('stamp-at-gate', [["  if (!why) { if (mp.cause === 'press') mp.gatedAt = now; console.log(", "  if (!why) { if (mp.cause === 'press') mp.gatedAt = now; else mp.sentAt = now; console.log("]]);   // the RED plants back 2.369.433's stamp at the gate
    const d1r = redGate ? await delScene(redGate) : null;
    ck(`mark proof RED (r7378 (1), the release's stamp at the gate): a proof never delivered is held as SENT — nothing said, the mark kept from every other conversation (${J(d1r)})`, !!d1r && d1r.notDelivered === 0 && d1r.tTakes === 0);
    // r7378 (2): a SENT proof whose process is replaced under the same id ends then (the journal, the row «no answer»), not two hours later
    const endScene = async (E) => {
      const v = world({ E }); if (!v) return null;
      const s = v.mk('s'), t = v.mk('t');
      v.wall(s, v.X); const g = await v.capA(() => v.eng.beforeAutoResumeFire('s', s));
      v.cap(() => v.eng.markProofDelivered('s', g === true));
      v.sessions.set('s', { ...s });   // a respawn: the hub holds another session under that id
      v.wall(t, v.X);
      return { ended: v.lines.some((l) => /\[pool\] s: the reset mark's proof on .* was sent and ended \(its conversation is gone\) — the mark keeps its one proof/.test(l)), row: rowOf(v), notTried: v.said('expired'), tTakes: v.proofArms('t').length };
    };
    const e1 = await endScene(engReal);
    ck(`mark proof (r7378 (2)) a SENT proof whose process was replaced ends at once in the journal, its mark spent (no «not tried», no second proof), the row «no answer» (${J(e1)})`, !!e1 && e1.ended && e1.notTried === 0 && e1.tTakes === 0 && !!e1.row && e1.row.kind === 'no-answer');
    const redEnd = engRed('replaced-not-gone', [["  const live = activeSessions.get(sid), gone = !live || (p.sess && live !== p.sess);", "  const live = activeSessions.get(sid), gone = !live;"]]);
    const e1r = redEnd ? await endScene(redEnd) : null;
    ck(`mark proof RED (r7378 (2)): without the replaced-process clause the dead turn's proof is still held (${J(e1r)})`, !!e1r && !e1r.ended);
    // ── r8865 (5) NEW CELL — A PERSON's CONTINUE WITH NO TRY OUT IS THE WALL's PROOF: beforeAutoResumeFire({ personAsked: true }) on a walled
    // conversation, no member usable, a mark standing — placed on Home as ONE try (no arm: the press is the fire; the row «trying»), through
    // the proof's own gate; its delivery stamps it SENT; refused on a marked part ⇒ «failed», said once in it as the wall's refusal is (r7633
    // (5)); passed over by the batch ⇒ its link back where it stood and «not tried». RED: the attended branch removed (the Continue held)
    const contScene = async (E, then = null) => {
      const v = world({ E, arOn: false }); if (!v) return null;
      const x = stop(v.mk('s'), v.X, 1);
      const g = await v.capA(() => v.eng.beforeAutoResumeFire('s', x, { personAsked: true }));
      const out = { gate: g, placed: v.on('s'), row: rowOf(v), tries: v.said('tries'), arms: v.arms.filter((a) => a.id === 's').length, gateLine: v.lines.some((l) => /\[auto-resume\] s: the reset mark's proof — its own continue may go to /.test(l)) };
      if (then === 'refused') {
        v.cap(() => v.eng.markProofDelivered('s', true));
        out.sent = v.lines.some((l) => /\[pool\] s: the reset mark's proof — its continue was delivered on /.test(l));
        v.capture(x, 'seven_day');   // r8874: through the real capture
        out.end = rowOf(v); out.refused = v.said('refused') + v.said('refusedKept');
      }
      if (then === 'unsent') {
        v.cap(() => v.eng.markProofDelivered('s', false, 'running'));
        out.end = rowOf(v); out.on = v.on('s'); out.notDelivered = v.said('notDelivered');
        out.passed = v.lines.some((l) => /\[pool\] s: the reset mark's proof on .* — its continue was passed over \(running\): ended now/.test(l));
      }
      return out;
    };
    const c0 = await contScene(engReal), cRef = await contScene(engReal, 'refused'), cUn = await contScene(engReal, 'unsent');
    ck(`mark try (r8865 (5)) A PERSON's CONTINUE that finds no member usable, a mark standing with no try out, is the WALL's proof: placed on Home as ONE try (no arm; the row «trying»; its «tries» line), through the proof's own gate (${J(c0)})`,
      !!c0 && c0.gate === true && c0.placed === 'M' && !!c0.row && c0.row.kind === 'trying' && c0.tries === 1 && c0.arms === 0 && c0.gateLine);
    ck(`mark try (r8865 (5) + r7633 (5)) its delivery stamps it SENT; its turn refused on Home on the marked week ⇒ the row «failed», said once in it as the wall's refusal is (${J(cRef && { sent: cRef.sent, end: cRef.end, refused: cRef.refused })})`,
      !!cRef && cRef.sent && !!cRef.end && cRef.end.kind === 'failed' && cRef.refused === 1);
    ck(`mark try (r8865 (5) + r7633 (1)) passed over by the batch after its gate («running»): ended at once with its reason — its link back on Work, «not tried» in it and on the row (${J(cUn && { end: cUn.end, on: cUn.on, notDelivered: cUn.notDelivered, passed: cUn.passed })})`,
      !!cUn && !!cUn.end && cUn.end.kind === 'not-run' && cUn.end.why === 'not-delivered' && cUn.on === 'X' && cUn.notDelivered === 1 && cUn.passed);
    if (POOL_MARK_PROOF_AXIS) {   // the round's lens three (主开发 r8899, the page's should): the attended link-back's own planted red — its leg is cUn.on === 'X' above
      const noBack = engRed('attended-no-link-back', [["(p.attended || p.rider) && p.prev", "(p.rider) && p.prev"]]);
      const cUnR = noBack ? await contScene(noBack, 'unsent') : null;
      ck(`mark try RED (the round's lens three: markProofEnded's link back without its attended case): the passed-over Continue stays on Home — its link not put back (${J(cUnR && { end: cUnR.end, on: cUnR.on })})`, !!cUnR && !!cUnR.end && cUnR.end.kind === 'not-run' && cUnR.on === 'M');
    }
    const noAttended = engRed('attended-branch-removed', [["      if (personAsked && pooled && markProofPlace(id, session, null, at, { attended: true })) { await settled(); const mpA = _markProofs.get(id); return !!mpA && markProofGate(id, session, mpA, at) && await markProofSpentFirst(id, mpA); }", '      /* RED: the attended branch removed */']]);
    const c0R = noAttended ? await contScene(noAttended) : null;
    ck(`mark try RED (r8865 (5), the attended branch removed): the person's Continue is held on Work's wait — nothing tried, no row (${J(c0R)})`, !!c0R && c0R.gate === false && c0R.placed === 'X' && c0R.tries === 0 && c0R.row === null);
    const refUnsaid = engRed('refused-unsaid', [["markProofLine(session, mp, kept0 ? 'refusedKept' : 'refused');", '/* RED: the refusal said in the journal alone */']]);
    const cRefR = refUnsaid ? await contScene(refUnsaid, 'refused') : null;
    ck(`mark proof RED (r7633 (5)): a refusal said on the row and in the journal alone leaves the person's Continue proof unsaid in its conversation (${J(cRefR && { refused: cRefR.refused })})`, !!cRefR && cRefR.refused === 0);
    // ── r8865 (4) NEW CELL — A SERVED WALL PROOF CONFIRMS: a wall's proof delivered, its turn ran on Home with the try's family ⇒ the store's
    // claim carries servedAt on the part, the row «served» (ONE answer for every road's try: markTryAnswered). RED: markProofRan without it
    const servedWall = async (E) => {
      const v = world({ E }); if (!v) return null;
      const s = v.mk('s'); v.wall(s, v.X);
      const g = await v.capA(() => v.eng.beforeAutoResumeFire('s', s));
      v.cap(() => v.eng.markProofDelivered('s', g === true));
      v.eng.noteServedModel(s, 'sonnet'); v.cap(() => v.eng.noteTurnEnd(s));
      await turned(v);
      return { gate: g, row: rowOf(v), confirmed: servedOf(v) };
    };
    const sw = await servedWall(engReal);
    const unanswered = engRed('wall-try-unanswered', [['  if (mp.sentAt) { markTryAnswered(id, session, mp, { sigs, slot, said }); return; }', '  /* RED: a wall\'s or a start\'s sent try answers nothing */']]);
    const swR = unanswered ? await servedWall(unanswered) : null;
    ck(`mark try (r8865 (4)) A WALL's PROOF SERVED CONFIRMS: delivered, its turn ran on Home with the try's family — the part confirmed on the store's claim (servedAt), the row «served» (${J(sw)})`, !!sw && sw.gate === true && !!sw.row && sw.row.kind === 'served' && J(sw.confirmed) === J(['plan:7d']));
    ck(`mark try RED (r8865 (4), markProofRan without the press's answer): the served wall proof confirms nothing (${J(swR)})`, !!swR && (!swR.row || swR.row.kind !== 'served') && swR.confirmed.length === 0);
    // ── 主开发 r7710 (A) THROUGH THE REAL BULK RESUME's PASS-OVER (src/server/auto-resume.js, its noteDelivered wired as server.js wires it): a
    // WALL's proof whose own continue is in flight («running») STANDS, so does a PRESS's try (its batch's own pair answers for it); a PERSON's
    // Continue placed as the wall's proof (attended) and then passed over ENDS at once, with its reason
    const AR = require(path.resolve('src/server/auto-resume.js'));
    const passOver = async (E, by) => {
      const v = world({ E, arOn: by !== 'continue' }); if (!v) return null;
      const x = stop(v.mk('s'), v.X, 5);
      let r = null;
      if (by === 'wall') v.wall(x, v.X);   // the wall's proof placed, its own continue armed
      else if (by === 'press') r = press(v);   // the press's try: its link on Home, its batch for one id
      else await v.capA(() => v.eng.beforeAutoResumeFire('s', x, { personAsked: true }));   // a person's Continue placed as the wall's proof (attended)
      const placed = v.on('s'), s0 = v.sessions.get('s'); s0._arFiring = true;   // its continue in flight when the batch reaches it
      const ar = AR.create({ dataDir: fs.mkdtempSync(path.join(scr, 'ar-')), activeSessions: v.sessions, serverSetting: () => false, sendToSession: () => true,
        fireIdentity: () => ({ key: v.M, name: 'Home' }), beforeFire: () => true,
        authorizeSpendBatch: (items) => ({ ok: true, holds: items.map((it, i) => ({ sessionId: it.id, identity: it.identity, hold: 'h' + i })) }),
        renewSpend() { }, releaseSpend() { }, noteBatchSpend() { }, wallVerdict: () => ({ usable: true, blockedUntil: 0 }),
        noteDelivered: (id, ok, why) => { try { v.eng.markProofDelivered(id, ok, why); } catch { } }, bulkPaceMs: 5, bulkGateWaitMs: 20, bulkGateHoldMs: 40 });
      let stt = null;
      await v.capA(async () => { const r0 = ar.resumeBatch({ ids: ['s'] }); const until = Date.now() + 3000; while (Date.now() < until && !(ar.batchStatus(r0.batchId) || {}).done) await new Promise((res) => setTimeout(res, 5)); stt = ar.batchStatus(r0.batchId); });
      return { press: r && r.code, placed, skipped: ((stt && stt.skipped) || []).filter((y) => y && y.id === 's').map((y) => y.why), passed: v.lines.filter((l) => /\[pool\] s: the reset mark's proof on .* its continue was passed over/.test(l)).length, notDelivered: v.said('notDelivered'), on: v.on('s'), row: (rowOf(v) || {}).kind || null };
    };
    // THE TIER RULE (主开发 r8865 (7)): the fast run keeps the attended proof's scene (a person's Continue passed over ends it) and its red
    // (skip-ends-none); the wall's and the press's scenes and the wall's red run in the heavy twin
    if (!POOL_MARK_PROOF_AXIS) console.log('  · r7710 (A) THROUGH THE BATCH: the attended proof (a person Continue passed over ends at once) runs here, with its red; the wall proof and the press try scenes and the red skip-ends-any run in the heavy twin test-pool-mark-proof-axis');
    if (!POOL_MARK_PROOF_AXIS) { const pc = await passOver(engReal, 'continue');
      ck(`mark proof (r7710 (A)) THROUGH THE BATCH's PASS-OVER, the attended proof: a person's Continue placed as the wall's proof ENDS at once with its reason, its link back (${J(pc)})`,
        !!pc && pc.placed === 'M' && pc.skipped.includes('running') && pc.passed === 1 && pc.notDelivered === 1 && pc.on === 'X' && pc.row === 'not-run'); }
    if (POOL_MARK_PROOF_AXIS) {
    const pw = await passOver(engReal, 'wall'), pp = await passOver(engReal, 'press'), pc = await passOver(engReal, 'continue');
    ck(`mark proof (r7710 (A)) THROUGH THE BATCH's PASS-OVER: a wall's proof whose own continue is in flight STANDS (${J(pw)}); a press's try STANDS (${J(pp)}); a person's Continue placed as the wall's proof ENDS at once with its reason, its link back (${J(pc)})`,
      !!pw && pw.placed === 'M' && pw.skipped.includes('running') && pw.passed === 0 && pw.notDelivered === 0 && pw.on === 'M' && pw.row === 'trying'
      && !!pp && pp.press === 'moved' && pp.skipped.includes('running') && pp.passed === 0 && pp.on === 'M' && pp.row === 'trying'
      && !!pc && pc.placed === 'M' && pc.skipped.includes('running') && pc.passed === 1 && pc.notDelivered === 1 && pc.on === 'X' && pc.row === 'not-run');
    const redSkipAll = engRed('skip-ends-any', [['  if (why && !p.attended) return;', '  /* RED: a skip ends any unsent proof */']]);
    const pwR = redSkipAll ? await passOver(redSkipAll, 'wall') : null;
    ck(`mark proof RED (r7710 (A)): a skip that ends ANY unsent proof ends the wall's — «not tried» said while its own continue still lands there (${J(pwR)})`, !!pwR && pwR.passed === 1 && pwR.notDelivered === 1);
    }
    const redSkipNone = engRed('skip-ends-none', [['  if (why && !p.attended) return;', '  if (why) return;   /* RED: a skip ends nothing */']]);
    const pcR = redSkipNone ? await passOver(redSkipNone, 'continue') : null;
    ck(`mark proof RED (r7633 (1) through the batch): a skip that ends nothing leaves the person's passed-over Continue proof standing till its hold (${J(pcR)})`, !!pcR && pcR.passed === 0 && pcR.notDelivered === 0);
    // 主开发 r7710 (B): A USABLE THIRD MEMBER — a person's Continue takes the ordinary road (Spare), no proof, no row. RED: every person's
    // Continue taken as the proof
    const freeScene = async (E) => {
      const v = world({ E, arOn: false, readY: reading({ u7: 0.2, days: 4 }) }); if (!v) return null;
      const x = stop(v.mk('s'), v.X, 1);
      const g = await v.capA(() => v.eng.beforeAutoResumeFire('s', x, { personAsked: true }));
      return { gate: g, on: v.on('s'), tries: v.said('tries'), row: (rowOf(v) || {}).kind || null };
    };
    const fr = await freeScene(engReal);
    const alwaysAtt = engRed('continue-always-attended', [['    if (v.usable === false || (v.held && v.usable !== true)) {', '    if (personAsked || v.usable === false || (v.held && v.usable !== true)) {   /* RED: every person\'s Continue taken as the proof */']]);
    const frR = alwaysAtt ? await freeScene(alwaysAtt) : null;
    ck(`mark proof (r7710 (B)) with a usable third member a person's Continue goes there — the ordinary road, no proof, no row (${J(fr)})`, !!fr && fr.on === 'Y' && fr.tries === 0 && fr.row === null);
    ck(`mark proof RED (r7710 (B)): a Continue taken as the proof whatever the verdict tries Home while Spare could serve (${J(frR)})`, !!frR && frR.on === 'M' && frR.tries === 1);
    // ── r7633 (4) THE DELIVERY WIRE (money): auto-resume's two delivery sites and the batch's skip hand the answer; the server wires it
    const ARS = read('src/server/auto-resume.js'), SVS = read('server.js');
    const wire = (ars, sv) => (ars.match(/if \(noteDelivered\) \{ try \{ noteDelivered\((?:e\.id|id), !!ok\); \} catch \{ \} \}/g) || []).length === 2 && /if \(noteDelivered\) \{ try \{ noteDelivered\(e\.id, false, why\); \} catch \{ \} \}/.test(ars) && /noteDelivered: \(id, ok, why\) => \{ try \{ markProofDelivered\(id, ok, why\); \} catch \{ \} \},/.test(sv);
    ck('mark proof (r7633 (4)) the delivery wire is pinned: auto-resume\'s two delivery answers, the batch\'s passed-over answer, and the server\'s hook to the engine', wire(ARS, SVS));
    ck('mark proof RED (r7633 (4)): a delivery site that no longer answers fails the pin', !wire(ARS.replace(/if \(noteDelivered\) \{ try \{ noteDelivered\(id, !!ok\); \} catch \{ \} \}/, ''), SVS) && !wire(ARS, SVS.replace('noteDelivered: (id, ok, why) => { try { markProofDelivered(id, ok, why); } catch { } },', '')));
    // r7633 (5): a person's Continue is the PERSON's turn — the attended batch alone hands personAsked; the engine places the wall's proof
    // attended only under it (r8865 (5))
    const PERSON = /beforeFire\(e\.id, session, v && v\.attended \? \{ personAsked: true \} : undefined\)/;
    ck('mark proof (r7633 (5)) a person\'s Continue is the PERSON\'s turn: only the attended batch hands personAsked, and the engine places the wall\'s proof attended only under it',
      PERSON.test(ARS) && /if \(personAsked && pooled && markProofPlace\(id, session, null, at, \{ attended: true \}\)\)/.test(ENG_SRC));
    ck('mark proof RED (r7633 (5)): a batch that hands personAsked to every fire fails the person\'s-turn pin',
      (() => { try { return !PERSON.test(anchored(ARS, 'v && v.attended ? { personAsked: true } : undefined', '{ personAsked: true }', 'every fire handed personAsked')); } catch { return false; } })());
    // ── 主开发 r8899: THE ROUND's CURE, FIVE CELLS, each with its red on a copy — (1) a start's first record stamps it SENT before its served
    // family is noted; (2) a Stop in the gate's wait ends a person's Continue proof at once; (3) a create that ended unbound drops its
    // reservation, no lapse; (4) the spent fact ON DISK at a wall's delivery and at a start's first turn; (5) a lapse says its own reason
    // (a) A BOUND START SERVED WITH NO LOOK WHILE IT STREAMS: its first record is its turn running — served, the part confirmed, Home usable
    {
      const startServed = async (E) => {
        const v = world({ E }); if (!v) return null;
        const first = v.cap(() => v.eng.poolChooserForModel(v.P, { model: 'sonnet', startProofId: 'sp-1' }));
        const n1 = v.mk('n1', first || v.X);
        const bound = v.cap(() => v.eng.markProofStartBind(n1, { startProofId: 'sp-1' }));
        n1._isStreaming = true;   // its first turn streams; nothing looks at the proof (no markProofHeld, no markProofOutFor) before its end
        v.cap(() => v.eng.noteServedModel(n1, 'sonnet'));
        n1._isStreaming = false; v.cap(() => v.eng.noteTurnEnd(n1)); await turned(v);
        return { first: first === v.M ? 'M' : first === v.X ? 'X' : first, bound: !!bound && bound.member === v.M, row: (rowOf(v) || {}).kind || null, confirmed: servedOf(v), usable: v.eng.quotaVerdictFor(v.P, { model: 'sonnet', only: v.M }).usable === true };
      };
      const ss = await startServed(engReal);
      const noStamp = engRed('start-unstamped-at-its-record', [["if (mp && mp.cause === 'start' && !mp.sentAt) markProofStartRuns(session._webuiId, mp, session, Date.now(), true); /* r8899 (1): the start's first record IS its turn running */", '/* RED: no stamp at the first record */'], ["if (mp && mp.cause === 'start' && !mp.sentAt) markProofStartRuns(session._webuiId, mp, session, Date.now(), true); if (mp && mp.sentAt) mp.fallback = true;", 'if (mp && mp.sentAt) mp.fallback = true;   /* RED: no stamp at the first record */']]);
      const ssR = noStamp ? await startServed(noStamp) : null;
      ck(`mark try (r8899 (a)) a bound start whose first turn is SERVED with no look while it streams: its first record stamps it sent — the row «served», the part confirmed, the pool reads Home usable (${J(ss)})`,
        !!ss && ss.first === 'M' && ss.bound && ss.row === 'served' && J(ss.confirmed) === J(['plan:7d']) && ss.usable);
      ck(`mark try RED (r8899 (a), the stamps at the first record removed): the served family is never noted — the row is not «served», nothing confirmed (${J(ssR)})`, !!ssR && ssR.bound && ssR.row !== 'served' && ssR.confirmed.length === 0);
    }
    // (b) A STOP ASKED IN THE GATE's WAIT, through the REAL batch (auto-resume's resumeBatch, attended — a person's press —, the engine's gate
    // and noteDelivered wired as server.js wires them: r7710 (A)'s road), on a person's Continue placed as the wall's proof: its end at once
    {
      const stopInGate = async (AM, early = false) => {   // early: the Stop comes while the gate's probe is still out, BEFORE it places
        const v = world({ arOn: false }); if (!v) return null;
        stop(v.mk('s'), v.X, 5);
        let seen = null; const gateSeen = new Promise((res) => { seen = res; });
        let placed = null; const gatePlaced = new Promise((res) => { placed = res; });
        const ar = AM.create({ dataDir: fs.mkdtempSync(path.join(scr, 'ars-')), activeSessions: v.sessions, serverSetting: () => false, sendToSession: () => true,
          fireIdentity: () => ({ key: v.M, name: 'Home' }),
          beforeFire: async (id, s0, o) => {
            if (early) { seen({ early: true, on: v.on(id), row: (rowOf(v) || {}).kind || null }); await new Promise((res) => setTimeout(res, 40)); }   // the probe still out: the Stop comes now
            const g = await v.eng.beforeAutoResumeFire(id, s0, o); const at = { gate: g, attended: !!(o && o.personAsked), on: v.on(id), row: (rowOf(v) || {}).kind || null };
            if (early) { placed(at); return g; }
            seen(at); await new Promise((res) => setTimeout(res, 50)); return g;
          },
          authorizeSpendBatch: (items) => ({ ok: true, attended: true, holds: items.map((it, i) => ({ sessionId: it.id, identity: it.identity, hold: 'h' + i })) }),
          renewSpend() { }, releaseSpend() { }, noteBatchSpend() { }, wallVerdict: () => ({ usable: true, blockedUntil: 0 }),
          noteDelivered: (id, ok, why) => { try { v.eng.markProofDelivered(id, ok, why); } catch { } }, bulkPaceMs: 5, bulkGateWaitMs: 3000, bulkGateHoldMs: early ? 3000 : 100 });
        let stt = null, atGate = null, late = null;
        await v.capA(async () => {
          const r0 = ar.resumeBatch({ ids: ['s'] });
          atGate = await Promise.race([gateSeen, new Promise((res) => setTimeout(() => res(null), 3000))]);
          ar.stopBatch(r0.batchId);   // the person's Stop, while the gate has not answered
          const until = Date.now() + 3000; while (Date.now() < until && !(ar.batchStatus(r0.batchId) || {}).done) await new Promise((res) => setTimeout(res, 5));
          stt = ar.batchStatus(r0.batchId);
          if (early) { late = await Promise.race([gatePlaced, new Promise((res) => setTimeout(() => res(null), 3000))]); await new Promise((res) => setTimeout(res, 20)); }   // the gate settles after the batch stopped
        });
        return { atGate, late, stopped: ((stt && stt.stopped) || []).map((y) => y.id), on: v.on('s'), row: (rowOf(v) || {}).kind || null };
      };
      const sg = await stopInGate(AR);
      const STOP_TELL = "        if (noteDelivered) { try { noteDelivered(x.id, false, 'stopped'); } catch { } }";
      const arUntold = ARS.split(STOP_TELL).length === 2 ? MPM.load('src/server/auto-resume.js', anchored(ARS, STOP_TELL, '        /* RED: the stop not told */', 'stop-untold'), 'stop-untold') : null;
      const sgR = arUntold ? await stopInGate(arUntold) : null;
      ck(`mark proof (r8899 (b)) a Stop asked in the gate's wait through the real batch, on a person's Continue placed as the wall's proof: its end is said at once — the row «not tried», the link back on Work, never «trying» (${J(sg)})`,
        !!sg && !!sg.atGate && sg.atGate.attended && sg.atGate.on === 'M' && sg.atGate.row === 'trying' && sg.stopped.includes('s') && sg.row === 'not-run' && sg.on === 'X');
      ck(`mark proof RED (r8899 (b), stopRest without its noteDelivered): the stopped Continue's proof stays out — the row «trying», the link on Home (${J(sgR)})`, !!sgR && !!sgR.atGate && sgR.atGate.on === 'M' && sgR.row === 'trying' && sgR.on === 'M');
      // …and the Stop asked while the gate's PROBE IS STILL OUT (the round's lens two): the batch says the end before anything is placed;
      // the gate then places the person's Continue on the marked member — its late settle says the end again, and the proof ends then
      const se = await stopInGate(AR, true);
      const LATE_TELL = 'gateP.then(() => { if (free() && noteDelivered) { try { noteDelivered(e.id, false, gate); } catch { } } }, free); }';
      const arLate = ARS.split(LATE_TELL).length === 2 ? MPM.load('src/server/auto-resume.js', anchored(ARS, LATE_TELL, 'gateP.then(free, free); }   /* RED: the late settle says nothing */', 'late-untold'), 'late-untold') : null;
      const seR = arLate ? await stopInGate(arLate, true) : null;
      ck(`mark proof (r8899 (b), the Stop in the gate's PROBE) nothing was placed at the Stop; the gate placed the person's Continue on Home after the batch stopped — its late settle ends it: the row «not tried», the link back on Work (${J(se)})`,
        !!se && !!se.atGate && se.atGate.early && se.atGate.on === 'X' && se.atGate.row !== 'trying' && !!se.late && se.late.attended && se.late.on === 'M' && se.late.row === 'trying' && se.stopped.includes('s') && se.row === 'not-run' && se.on === 'X');
      ck(`mark proof RED (r8899 (b), the late settle untold): the Continue the gate placed after the Stop stays out — the row «trying», the link on Home (${J(seR)})`, !!seR && !!seR.late && seR.late.on === 'M' && seR.row === 'trying' && seR.on === 'M');
    }
    // (c) A START's RESERVATION ITS CREATE NEVER BOUND: the create's end (ws-create's finally) drops it at once — no proof of the mark is out
    // (the next start's own «why not» reads it), and past the hold no lapse is counted (the row unchanged, the start road still asks the mark)
    {
      const endDrop = (E) => {
        const v = world({ E }); if (!v) return null;
        const nm = (x) => (x === v.M ? 'M' : x === v.X ? 'X' : x === v.Y ? 'Y' : x);
        const real = Date.now; const out = {};
        try {
          out.first = nm(v.cap(() => v.eng.poolChooserForModel(v.P, { model: 'sonnet', startProofId: 'sp-1' })));   // Home reserved for create sp-1
          out.bind = v.cap(() => v.eng.markProofStartBind(null, { startProofId: 'sp-1', end: true }));   // that create ended, its conversation never made
          out.dropped = v.lines.filter((l) => /its reservation for a new conversation is dropped/.test(l)).length;
          const n0 = v.lines.length;
          out.second = nm(v.cap(() => v.eng.poolChooserForModel(v.P, { model: 'sonnet' })));   // at once: Home still in flight as a start, its «why not» said
          const why = v.lines.slice(n0).filter((l) => /a new conversation takes no proof of .*'s reset mark — /.test(l));
          out.whyNot = why.length; out.outSaid = why.filter((l) => /its one proof is out/.test(l)).length;
          out.rowBefore = v.cap(() => rowOf(v));
          Date.now = () => real() + 11 * MIN;
          out.third = nm(v.cap(() => v.eng.poolChooserForModel(v.P, { model: 'sonnet', startProofId: 'sp-3' })));   // past the hold: a reservation still standing would lapse here
          out.rowAfter = v.cap(() => rowOf(v));
          out.lapsed = v.lines.filter((l) => /reservation lapsed unbound/.test(l)).length;
        } finally { Date.now = real; }
        return out;
      };
      const ed = endDrop(engReal);
      const noEnd = engRed('create-end-unheard', [["    if (end) {   // 主开发 r8899 (3): the create ENDED (ws-create's finally)", "    if (false) {   /* RED: the create's end unheard */   // 主开发 r8899 (3): the create ENDED (ws-create's finally)"]]);
      const edR = noEnd ? endDrop(noEnd) : null;
      ck(`mark proof (r8899 (c)) a reservation whose create ended unbound is dropped at once — no proof of the mark is out, and past the hold no lapse is counted: the row unchanged, the next start takes the mark (${J(ed)})`,
        !!ed && ed.first === 'M' && ed.bind === null && ed.dropped === 1 && ed.whyNot === 1 && ed.outSaid === 0 && ed.lapsed === 0 && J(ed.rowAfter) === J(ed.rowBefore) && ed.third === 'M');
      ck(`mark proof RED (r8899 (c), the end branch removed): the unbound reservation stands — its proof out, then a lapse counted past the hold (${J(edR)})`, !!edR && edR.first === 'M' && edR.dropped === 0 && (edR.outSaid === 1 || edR.lapsed === 1));
    }
    // (d) THE SPENT FACT ON DISK: a wall's proof delivered, and a start's first turn, write triedAt on the store's claim — a fresh engine over
    // the same stores (the hub restarted, its memory of the spend gone) then places NO second proof of that mark by itself
    {
      const spentOnDisk = async (E) => {
        const triedOf = (v) => { const c = RCS.at(v.dataDir).get(v.M); return !!(c && c.lanes && c.lanes['plan:7d'] && Number(c.lanes['plan:7d'].triedAt) > 0); };
        const out = {};
        { const v = world({ E }); if (!v) return null;
          const s = v.mk('s'); v.wall(s, v.X);
          const g = await v.capA(() => v.eng.beforeAutoResumeFire('s', s));
          v.cap(() => v.eng.markProofDelivered('s', g === true));   // auto-resume's delivery answer: the proof is SENT
          const tried = triedOf(v); await RCS.at(v.dataDir).persisted();
          const f = world({ E, reuse: v }); const t = f.mk('t'); f.wall(t, f.X);
          out.wall = { placed: v.on('s'), gate: g, tried, tOn: f.on('t'), second: f.proofArms('t').length }; }
        { const v = world({ E }); if (!v) return null;
          const first = v.cap(() => v.eng.poolChooserForModel(v.P, { model: 'sonnet', startProofId: 'sp-1' }));
          const n1 = v.mk('n1', first || v.X); const bound = v.cap(() => v.eng.markProofStartBind(n1, { startProofId: 'sp-1' }));
          n1._isStreaming = true; v.cap(() => v.eng.noteServedModel(n1, 'sonnet'));   // the first record of its turn
          const tried = triedOf(v); await RCS.at(v.dataDir).persisted();
          const f = world({ E, reuse: v }); const t = f.mk('t'); f.wall(t, f.X);
          out.start = { bound: !!bound && bound.member === v.M, tried, tOn: f.on('t'), second: f.proofArms('t').length }; }
        return out;
      };
      const sd = await spentOnDisk(engReal);
      const noDisk = engRed('spent-not-on-disk', [["if (st && typeof st.noteSpent === 'function') st.noteSpent(p.member, p.parts || {}, at);", '/* RED: the spent fact never written */'], ["  let stamped = false; try { stamped = !!(st && typeof st.noteSpent === 'function' && st.noteSpent(mp.member, mp.parts || {}, now)); } catch { stamped = false; }", '  let stamped = true;   /* RED: the gate lays no spent fact either */']]);   // r8941 (1): the gate's stamp too
      const sdR = noDisk ? await spentOnDisk(noDisk) : null;
      ck(`mark proof (r8899 (d)) the spent fact on disk: a wall's proof delivered and a start's first turn each write triedAt on the store's claim, and a restarted engine places NO second proof of that mark by itself (${J(sd)})`,
        !!sd && !!sd.wall && sd.wall.placed === 'M' && sd.wall.gate === true && sd.wall.tried && sd.wall.second === 0 && sd.wall.tOn === 'X'
        && !!sd.start && sd.start.bound && sd.start.tried && sd.start.second === 0 && sd.start.tOn === 'X');
      ck(`mark proof RED (r8899 (d), markProofSpentOnDisk's body emptied): no triedAt — the restarted engine places a second try (${J(sdR)})`,
        !!sdR && !!sdR.wall && !sdR.wall.tried && sdR.wall.second === 1 && !!sdR.start && !sdR.start.tried && sdR.start.second === 1);
    }
    // (e) A BOUND START WHOSE CONVERSATION IS GONE BEFORE ITS FIRST TURN: the lapse says its own reason — the row «not tried», why «gone»
    {
      const startGone = (E) => {
        const v = world({ E }); if (!v) return null;
        const first = v.cap(() => v.eng.poolChooserForModel(v.P, { model: 'sonnet', startProofId: 'sp-1' }));
        const n1 = v.mk('n1', first || v.X);
        const bound = v.cap(() => v.eng.markProofStartBind(n1, { startProofId: 'sp-1' }));
        v.sessions.delete('n1');   // its process gone before any turn ran
        v.cap(() => v.eng.markTryRowFor(v.M));   // the row's own read asks whether the try is out: the start whose conversation is gone ends there
        return { bound: !!bound && bound.member === v.M, row: v.cap(() => rowOf(v)) };
      };
      const sgo = startGone(engReal);
      const holdAlways = engRed('lapse-why-hold', [["why: MARK_PROOF_ROW_WHY[why] || 'hold', ...(n >= 2", "why: 'hold', ...(n >= 2"]]);
      const sgoR = holdAlways ? startGone(holdAlways) : null;
      ck(`mark try (r8899 (e)) a bound start whose conversation is gone before its first turn: the row says «not tried» for its own reason, gone (${J(sgo)})`, !!sgo && sgo.bound && !!sgo.row && sgo.row.kind === 'not-run' && sgo.row.why === 'gone');
      ck(`mark try RED (r8899 (e), the lapse's row reason fixed to «hold»): the gone start reads as its hold (${J(sgoR && sgoR.row)})`, !!sgoR && !!sgoR.row && sgoR.row.kind === 'not-run' && sgoR.row.why === 'hold');
    }
    // ── 主开发 r8941 (1): LAW A WHOLE on the three roads the cure gave a disk fact. The gate of a wall's and of an attended try answers yes
    // only once the spent fact is ON DISK (the store's write awaited, bounded): a restart placed in the gap (the gate answered, nothing handed
    // yet) reads it from the FILE and places no second try; a write that does not land, or one past its bound, hands nothing — «not tried»,
    // the parts fresh again. One held write (the store's persisted() held, then let go), no load. A start's is laid at its first message's
    // sending: the REAL user-input send, before any record of its turn
    {
      const fileLane = (v) => { try { const j = JSON.parse(fs.readFileSync(RCS.at(v.dataDir).file, 'utf8')); const c = j && j.claims && j.claims[v.M]; return (c && c.lanes && c.lanes['plan:7d']) || null; } catch { return null; } };
      const memLane = (v) => { const c = RCS.at(v.dataDir).get(v.M); return (c && c.lanes && c.lanes['plan:7d']) || null; };
      // hold: 'land' (held, then let go), 'fail' (the write answers false), 'hang' (it never answers: the bound decides)
      // THE GATE's OWN ANSWER is waited for, with a bound no loaded machine meets (record 3212: 1.5 s ran out at load 41 with the write let go
      // and not back yet, and the scene went on beside a gate still under way); only the red that must never answer names a short one. A
      // scene ends when its gate's capture has: `settled` in each finally
      const answerOf = (gp, ms = 30000) => { let t = null; return Promise.race([gp, new Promise((res) => { t = setTimeout(() => res('no-answer'), ms); })]).finally(() => clearTimeout(t)); };
      const settled = (gp) => (gp ? answerOf(gp.catch(() => null)) : null);
      const lawA = async (E, { road = 'wall', hold = 'land', answerMs = 30000 } = {}) => {
        const v = world({ E, ...(hold === 'hang' ? { spendWaitMs: 60 } : {}) }); if (!v) return null;
        const st = RCS.at(v.dataDir), realP = st.persisted;
        let letGo = null, gp = null; const held = new Promise((res) => { letGo = res; });
        st.persisted = () => held.then((ok) => (ok ? realP() : false));
        try {
          let s = v.mk('s'), opts;
          if (road === 'wall') v.wall(s, v.X); else { s = stop(s, v.X, 1); opts = { personAsked: true }; }
          let answered = false;
          gp = v.capA(() => v.eng.beforeAutoResumeFire('s', s, opts)).then((g) => { answered = true; return g; });
          for (let k = 0; k < 6; k++) await new Promise((res) => setImmediate(res));
          const inHold = { answered, on: v.on('s'), row: (rowOf(v) || {}).kind || null };
          if (hold === 'land') letGo(true); else if (hold === 'fail') letGo(false);
          const g = await answerOf(gp, answerMs);
          await realP();   // the gap: the gate answered, nothing handed yet — what a restart reads now is the FILE
          const f = fileLane(v), m = memLane(v);
          const out = { inHold, gate: g, fileTried: !!(f && Number(f.triedAt) > 0), memTried: !!(m && Number(m.triedAt) > 0), row: rowOf(v), on: v.on('s'), notDurable: v.said('notDurable') };
          if (g === true) { const fresh = world({ E, reuse: v }); const t = fresh.mk('t'); fresh.wall(t, fresh.X); out.second = fresh.proofArms('t').length; }
          return out;
        } finally { st.persisted = realP; letGo(false); await settled(gp); }
      };
      // THE RED: the cure's order (8/n) — the gate answers at once, the spent fact laid only at the delivery
      const handFirst = engRed('hand-before-the-disk', [
        ['      if (mp && markProofGate(id, session, mp)) return await markProofSpentFirst(id, mp); }', '      if (mp && markProofGate(id, session, mp)) return true; }   /* RED: the gate answers before the disk */'],
        ['return !!mpA && markProofGate(id, session, mpA, at) && await markProofSpentFirst(id, mpA); }', 'return !!mpA && markProofGate(id, session, mpA, at); }   /* RED: the gate answers before the disk */'],
      ]);
      const wl = await lawA(engReal), wlR = handFirst ? await lawA(handFirst) : null;
      ck(`mark proof (r8941 (1)) the wall's try: its gate waits for the spent fact's write (not answered while held), answers once it lands, and the FILE holds triedAt before anything is handed — a restart in that gap places no second try (${J(wl)})`,
        !!wl && wl.inHold.answered === false && wl.gate === true && wl.fileTried && wl.memTried && wl.second === 0);
      ck(`mark proof RED (r8941 (1), the gate answering before the disk): answered while the write is held, nothing on the file at the gap — the restart places a second try (${J(wlR)})`,
        !!wlR && wlR.inHold.answered === true && wlR.gate === true && !wlR.fileTried && wlR.second === 1);
      if (!POOL_MARK_PROOF_AXIS) console.log('  · r8941 (1): the wall\'s held write and the start\'s real send run here, each with its red; the attended road, the failed and the hung writes (the bound\'s red) and the bind\'s leg with its red run in the heavy twin test-pool-mark-proof-axis');
      if (POOL_MARK_PROOF_AXIS) {   // the tier rule (the table read 10085 ms alone at b8b0c0b29, b8b0c0b29-20261205151121-box): these roads' legs run in the twin
      const al = await lawA(engReal, { road: 'attended' }), alR = handFirst ? await lawA(handFirst, { road: 'attended' }) : null;
      ck(`mark proof (r8941 (1)) a person's Continue placed as the wall's try: placed on Home, its gate waits for the write, and the FILE holds triedAt at the gap — no second try (${J(al)})`,
        !!al && al.inHold.answered === false && al.inHold.on === 'M' && al.gate === true && al.fileTried && al.second === 0);
      ck(`mark proof RED (r8941 (1), the attended gate answering before the disk): nothing on the file at the gap — a second try (${J(alR)})`,
        !!alR && alR.inHold.answered === true && !alR.fileTried && alR.second === 1);
      const wf = await lawA(engReal, { hold: 'fail' }), af = await lawA(engReal, { road: 'attended', hold: 'fail' });
      const wfR = handFirst ? await lawA(handFirst, { hold: 'fail' }) : null;
      ck(`mark proof (r8941 (1)) a spent fact that does not land hands nothing: the gate says no, the row «not tried» (not-durable), triedAt cleared — and a person's Continue goes back to Work (${J({ wf, af })})`,
        !!wf && wf.gate === false && !!wf.row && wf.row.kind === 'not-run' && wf.row.why === 'not-durable' && !wf.memTried
        && !!af && af.gate === false && !!af.row && af.row.kind === 'not-run' && af.row.why === 'not-durable' && !af.memTried && af.on === 'X');
      ck(`mark proof RED (r8941 (1), the gate answering before the disk): a write that fails still lets the continue go (${J(wfR)})`, !!wfR && wfR.gate === true);
      const wh = await lawA(engReal, { hold: 'hang' });
      ck(`mark proof (r8941 (1)) a write that never answers: the gate says no at its bound (a short one handed here), «not tried» (not-durable), nothing handed (${J(wh)})`,
        !!wh && wh.gate === false && !!wh.row && wh.row.kind === 'not-run' && wh.row.why === 'not-durable' && !wh.memTried);
      if (POOL_MARK_PROOF_AXIS) {   // the bound's own red: the write awaited with no bound — the gate never answers (1.5 s of the twin's time)
        const noBound = engRed('spent-fact-unbounded', [['const r = await Promise.race([Promise.resolve(st.persisted()), bound]);', 'const r = await Promise.resolve(st.persisted());   /* RED: no bound */']]);
        const whR = noBound ? await lawA(noBound, { hold: 'hang', answerMs: 1500 }) : null;
        ck(`mark proof RED (r8941 (1), the write awaited with no bound): a write that never answers leaves the gate unanswered (${J(whR)})`, !!whR && whR.gate === 'no-answer');
      }
      }
      // THE START: its first message's sending through the REAL user-input send lays the spent fact on the FILE, before any record of its turn
      const ADAPTERS = require(path.resolve('src/adapters/index.js')).createAdapterRegistry({});
      const startSend = async (E, UIM) => {
        const v = world({ E }); if (!v) return null;
        const first = v.cap(() => v.eng.poolChooserForModel(v.P, { model: 'sonnet', startProofId: 'sp-1' }));
        const n1 = v.mk('n1', first || v.X); const bound = v.cap(() => v.eng.markProofStartBind(n1, { startProofId: 'sp-1' }));
        Object.assign(n1, { backend: 'claude', mode: 'chat', pty: { write: () => { } }, socketPath: null, _isStreaming: false, _turnState: null });
        const BUF = fs.mkdtempSync(path.join(scr, 'ui-'));
        const sender = UIM.createUserInputSender({ activeSessions: v.sessions, adapterRegistry: ADAPTERS, BUFFERS_DIR: BUF, broadcastToSession() { }, feedLive() { }, autoResume: null, reattachLocalPty() { }, ptyQuietSince: () => 0, log: () => { }, noteTurnSending: (x) => v.eng.noteTurnSending(x) });
        const before = { fileTried: !!(fileLane(v) && Number(fileLane(v).triedAt) > 0) };
        const r = v.cap(() => sender.send('n1', 'Start here.', { msgId: 'm-1', origin: 'ws' }));
        await RCS.at(v.dataDir).persisted();
        const f = fileLane(v);
        return { bound: !!bound && bound.member === v.M, sent: !!r && r.ok !== false, before, fileTried: !!(f && Number(f.triedAt) > 0) };
      };
      const UI_SRC = fs.readFileSync('src/server/user-input.js', 'utf8');
      const UI_TELL = '    if (!wasInFlight && noteTurnSending && !session._lastSendLocal) { const tell = () => { try { noteTurnSending(session); } catch { } }; if (held) begins = tell; else tell(); }';
      const ss = await startSend(engReal, require(path.resolve('src/server/user-input.js')));
      const uiUntold = UI_SRC.split(UI_TELL).length === 2 ? MPM.load('src/server/user-input.js', anchored(UI_SRC, UI_TELL, '    /* RED: the send tells nothing */', 'send-untold'), 'send-untold') : null;
      const ssR = uiUntold ? await startSend(engReal, uiUntold) : null;
      ck(`mark proof (r8941 (1)) a start's first message sent through the real user-input send: the spent fact is on the FILE at that sending, before any record of its turn (${J(ss)})`,
        !!ss && ss.bound && ss.sent && !ss.before.fileTried && ss.fileTried);
      ck(`mark proof RED (r8941 (1), the send telling the engine nothing): no spent fact until a record of its turn comes (${J(ssR)})`, !!ssR && ssR.bound && ssR.sent && !ssR.fileTried);
      if (POOL_MARK_PROOF_AXIS) {   // the tier rule: the bind's leg and its red run in the twin
      // …and a create that carried its first message (an initial prompt rides the CLI's start): spent at its bind
      const bindSent = async (E, backend = 'opencode') => {   // r9062 (4): opencode's row takes an initial prompt (backend-caps initialPrompt); claude's does not
        const v = world({ E }); if (!v) return null;
        const first = v.cap(() => v.eng.poolChooserForModel(v.P, { model: 'sonnet', startProofId: 'sp-1' }));
        const n1 = v.mk('n1', first || v.X); n1.backend = backend; const bound = v.cap(() => v.eng.markProofStartBind(n1, { startProofId: 'sp-1', sent: true }));
        await RCS.at(v.dataDir).persisted();
        const f = fileLane(v);
        return { bound: !!bound && bound.member === v.M, fileTried: !!(f && Number(f.triedAt) > 0) };
      };
      const bs = await bindSent(engReal);
      const bindQuiet = engRed('bind-sent-unheard', [["    if (sent) markProofStartRuns(sid, _markProofs.get(sid), session, now, true);", '    /* RED: the bind hears nothing of its first message */']]);
      const bsR = bindQuiet ? await bindSent(bindQuiet) : null;
      ck(`mark proof (r8941 (1)) a create whose first message went with its start (an initial prompt): its bind lays the spent fact on the FILE (${J(bs)}); RED, the bind hearing nothing: none (${J(bsR)})`,
        !!bs && bs.bound && bs.fileTried && !!bsR && bsR.bound && !bsR.fileTried);
      // 主开发 r9062 (4): THE BIND counts an initial prompt as sent only where the harness takes one (its capability row, never an adapter's
      // id) — a Claude conversation's create that carried one is NOT spent at its bind. RED: every harness's initial prompt counted sent
      const bc = await bindSent(engReal, 'claude');
      const anyHarness = engRed('initial-prompt-any-harness', [["function initialPromptTaken(session) { try { return capsOf(session && session.backend).initialPrompt === 'argv'; } catch { return false; } }", 'function initialPromptTaken() { return true; }   /* RED: any harness\'s initial prompt counted sent */']]);
      const bcR = anyHarness ? await bindSent(anyHarness, 'claude') : null;
      ck(`mark proof (r9062 (4)) a Claude conversation's create that carried an initial prompt: bound, NOT spent at its bind — Claude's row takes none (${J(bc)}); RED, any harness's prompt counted sent: spent (${J(bcR)})`,
        !!bc && bc.bound && !bc.fileTried && !!bcR && bcR.bound && bcR.fileTried);
      }
      // ══ 主开发 r9062 (1) THE MONEY POINT: A LANE PRESSED AGAIN WHILE A TRY ON IT IS OUT STAYS SPENT ON DISK for as long as that try is out —
      // the second press during the gate's held write, and after the hand-off; the restart reads the claims FILE and places no second try.
      // RED: the store hearing no try out (its claim rewrites the lane fresh, as at the base) ══
      const rePress = async (E, when) => {
        const v = world({ E }); if (!v) return null;
        const st = RCS.at(v.dataDir), realP = st.persisted;
        let letGo = null, gp = null; const held = new Promise((res) => { letGo = res; });
        st.persisted = () => held.then((ok) => (ok ? realP() : false));
        try {
          const s = v.mk('s'); v.wall(s, v.X);
          gp = v.capA(() => v.eng.beforeAutoResumeFire('s', s));
          for (let k = 0; k < 6; k++) await new Promise((res) => setImmediate(res));
          const again = async () => { const raw = JSON.parse(fs.readFileSync(path.join(v.cacheDir, v.M + '.json'), 'utf8')); await new Promise((res) => setTimeout(res, 2)); const c2 = st.claim(v.M, ['plan:7d'], raw); return c2.ok ? ((v.cap(() => v.eng.claimPressTest(v.M, c2.lanes, { pressed: 'p2' })) || {}).code || null) : 'claim:' + c2.code; };
          let answer = when === 'held' ? await again() : null;
          letGo(true);
          const g = await answerOf(gp);
          if (g === true) v.cap(() => v.eng.markProofDelivered('s', true));   // auto-resume's delivery answer: the continue was handed
          if (when === 'handed') answer = await again();
          await realP();
          const f = fileLane(v);
          const out = { when, answer, gate: g, fileTried: !!(f && Number(f.triedAt) > 0) };
          const fresh = world({ E, reuse: v }); const t = fresh.mk('t'); fresh.wall(t, fresh.X); out.second = fresh.proofArms('t').length;
          return out;
        } finally { st.persisted = realP; letGo(false); await settled(gp); }
      };
      const outUnheard = engRed('spend-out-unheard', [['try { resetClaimsStore().setSpendOut((key) => markProofSpendOutLanes(key)); } catch { }', '/* RED: the store hears no try out */']]);
      const rpH = await rePress(engReal, 'held'), rpHR = outUnheard ? await rePress(outUnheard, 'held') : null;
      ck(`mark proof (r9062 (1)) THE MONEY POINT, the lane pressed again DURING the gate's held write: answered «checking», the gate's write carries it STILL SPENT — the FILE holds triedAt, a restart places no second try (${J(rpH)})`,
        !!rpH && rpH.answer === 'checking' && rpH.gate === true && rpH.fileTried && rpH.second === 0);
      ck(`mark proof RED (r9062 (1), the store hearing no try out): the second press rewrites the lane fresh and the gate still says yes — nothing on the file, the restart places a second try (${J(rpHR)})`,
        !!rpHR && rpHR.gate === true && !rpHR.fileTried && rpHR.second === 1);
      // 主开发 r9123: THE READER THAT CANNOT ANSWER — the store asks the engine which lanes a try holds and that reader THROWS at a second press:
      // the earlier spent fact is kept (the money law's side), never a fresh lane. RED: the reader's error read as «no try out»
      const RC_SRC = fs.readFileSync(path.resolve('src/usage-reset-claim.js'), 'utf8');
      const readerThrows = (RCM) => {
        const d = fs.mkdtempSync(path.join(scr, 'rt-')); const st = RCM.at(d);
        const raw = { fetchedAt: Date.now(), sevenDay: { utilization: 1, resetsAt: nowS() + 86400 } };
        const c1 = st.claim('acct-x', ['plan:7d'], raw); st.noteSpent('acct-x', { 'plan:7d': c1.at }, Date.now() - 1000);
        st.setSpendOut(() => { throw new Error('a stand-in for a reader that cannot answer'); });
        const c2 = st.claim('acct-x', ['plan:7d'], raw); const e = ((st.get('acct-x') || {}).lanes || {})['plan:7d'] || {};
        return { again: !!c2.ok, tried: Number(e.triedAt) > 0 };
      };
      const errorFresh = copyOf('src/usage-reset-claim.js', RC_SRC, 'reader-error-fresh', [['catch { outUnknown = true; return null; } })();', 'catch { return null; } })();   /* RED: the reader\'s error read as no try out */']]);
      const rt = readerThrows(RCS), rtR = errorFresh ? readerThrows(errorFresh) : null;
      ck(`mark proof (r9123) the store's reader of the tries out THROWS at a second press: the lane keeps its earlier spent fact (${J(rt)}); RED, the error read as «no try out»: the lane written fresh (${J(rtR)})`,
        !!rt && rt.again && rt.tried && !!rtR && rtR.again && !rtR.tried);
      if (!POOL_MARK_PROOF_AXIS) console.log('  · r9062: the money point\'s held write runs here, with its red; the press after the hand-off, the gate asked again, the start\'s two sends, the bind\'s harness row, the unwritten fact\'s words and the hand-off\'s early exit run in the heavy twin test-pool-mark-proof-axis, each with its red');
      if (POOL_MARK_PROOF_AXIS) {   // the tier rule: the follow's other roads run in the twin
      const rpA = await rePress(engReal, 'handed'), rpAR = outUnheard ? await rePress(outUnheard, 'handed') : null;
      ck(`mark proof (r9062 (1)) the lane pressed again AFTER the hand-off, its try still out: «checking», the FILE still holds triedAt — a restart places no second try (${J(rpA)})`,
        !!rpA && rpA.gate === true && rpA.answer === 'checking' && rpA.fileTried && rpA.second === 0);
      ck(`mark proof RED (r9062 (1), the store hearing no try out, the form the base had): the press after the hand-off leaves the lane fresh on the file — a second try (${J(rpAR)})`,
        !!rpAR && rpAR.gate === true && !rpAR.fileTried && rpAR.second === 1);
      // ══ 主开发 r9062 (2) THE GATE IS ASKED AGAIN AFTER ITS WAIT: the person pins the conversation to Work while the write is held — the
      // continue is never handed under Home's name: the gate says no, the spent fact given back, the row «not tried» (pinned) ══
      const pinWait = async (E) => {
        const v = world({ E }); if (!v) return null;
        const st = RCS.at(v.dataDir), realP = st.persisted;
        let letGo = null, gp = null; const held = new Promise((res) => { letGo = res; });
        st.persisted = () => held.then((ok) => (ok ? realP() : false));
        try {
          const s = v.mk('s'); v.wall(s, v.X);
          const placed = v.on('s');
          gp = v.capA(() => v.eng.beforeAutoResumeFire('s', s));
          for (let k = 0; k < 6; k++) await new Promise((res) => setImmediate(res));
          s._poolPin = { memberId: v.X, at: Date.now() }; v.realLink(v.P, 's', v.X);   // the person pins it to Work in the wait, its link with it
          letGo(true);
          const g = await answerOf(gp);
          await realP();
          const m = memLane(v);
          return { placed, gate: g, memTried: !!(m && Number(m.triedAt) > 0), row: rowOf(v), on: v.on('s') };
        } finally { st.persisted = realP; letGo(false); await settled(gp); }
      };
      const notAgain = engRed('gate-not-asked-again', [['  { const s2 = activeSessions.get(id) || mp.sess || null, again = s2 ? markProofLandsStill(s2, mp) : null;', '  { const s2 = null, again = null;   /* RED: the gate not asked again after its wait */']]);
      const pw2 = await pinWait(engReal), pw2R = notAgain ? await pinWait(notAgain) : null;
      ck(`mark proof (r9062 (2)) pinned to Work while the spent fact's write was held: the gate, asked again, says no — the fact given back, the row «not tried» (pinned), nothing handed under Home's name (${J(pw2)})`,
        !!pw2 && pw2.placed === 'M' && pw2.gate === false && !pw2.memTried && !!pw2.row && pw2.row.kind === 'not-run' && pw2.row.why === 'pinned' && pw2.on === 'X');
      ck(`mark proof RED (r9062 (2), the gate not asked again): it says yes for a conversation pinned to Work — Home's try spent on a turn that would run elsewhere (${J(pw2R)})`,
        !!pw2R && pw2R.gate === true && pw2R.memTried);
      // ══ 主开发 r9062 (3) A START IS SPENT ONLY BY A SENDING THAT WENT: a first message whose write to the conversation fails, and a first
      // message that is a local command (no turn), leave the mark unspent. RED: the tell as it stood — before the write, for any message ══
      const startSend2 = async (UIM, { text = 'Start here.', writeFails = false } = {}) => {
        const v = world({ E: engReal }); if (!v) return null;
        const first = v.cap(() => v.eng.poolChooserForModel(v.P, { model: 'sonnet', startProofId: 'sp-1' }));
        const n1 = v.mk('n1', first || v.X); const bound = v.cap(() => v.eng.markProofStartBind(n1, { startProofId: 'sp-1' }));
        Object.assign(n1, { backend: 'claude', mode: 'chat', pty: { write: () => { } }, socketPath: null, _isStreaming: false, _turnState: null });
        const BUF = fs.mkdtempSync(path.join(scr, 'ui2-'));
        const sender = UIM.createUserInputSender({ activeSessions: v.sessions, adapterRegistry: ADAPTERS, BUFFERS_DIR: BUF, broadcastToSession() { }, feedLive() { }, autoResume: null, reattachLocalPty() { }, ptyQuietSince: () => 0, log: () => { }, noteTurnSending: (x) => v.eng.noteTurnSending(x),
          ...(writeFails ? { writeSessionInput: () => { throw new Error('EPIPE — a stand-in for a write that failed'); } } : {}) });
        const r = v.cap(() => sender.send('n1', text, { msgId: 'm-1', origin: 'ws' }));
        await RCS.at(v.dataDir).persisted();
        const f = fileLane(v), m = memLane(v);
        return { bound: !!bound && bound.member === v.M, code: (r && r.code) || (r && r.ok === false ? 'refused' : 'sent'), fileTried: !!(f && Number(f.triedAt) > 0), memTried: !!(m && Number(m.triedAt) > 0) };
      };
      const UI_REAL = require(path.resolve('src/server/user-input.js'));
      const WRITE = '    try { held = writeSessionInput(session, payloadLine, {';   // the tell as it stood: AHEAD of the write (主开发 r11325 G1 moved the flight line, the old anchor, after it)
      const tellEarly = copyOf('src/server/user-input.js', UI_SRC, 'tell-before-the-write', [[UI_TELL, ''], [WRITE, '    if (!wasInFlight && noteTurnSending) { try { noteTurnSending(session); } catch { } }   /* RED: the tell as it stood */\n' + WRITE]]);
      const sf = await startSend2(UI_REAL, { writeFails: true }), sl = await startSend2(UI_REAL, { text: '/cost' });
      const sfR = tellEarly ? await startSend2(tellEarly, { writeFails: true }) : null, slR = tellEarly ? await startSend2(tellEarly, { text: '/cost' }) : null;
      ck(`mark proof (r9062 (3)) a start's first message whose write to the conversation FAILS (send_failed) leaves the mark unspent (${J(sf)}); a first message that is a LOCAL command (/cost, no turn) leaves it unspent too (${J(sl)})`,
        !!sf && sf.bound && sf.code === 'send_failed' && !sf.memTried && !sf.fileTried && !!sl && sl.bound && !sl.memTried && !sl.fileTried);
      ck(`mark proof RED (r9062 (3), the tell before the write, for any message): the failed write and the local command each spend the start's one try (${J({ sfR, slR })})`,
        !!sfR && sfR.memTried && !!slR && slR.memTried);
      // ══ 主开发 r9062 (5) THE WORDS: a try ended because its fact could not be written says ONE line in its conversation (never silence after
      // «tries on»); a store held unread ends it «not tried» (not-durable), never «a reading settled the mark first» ══
      const wf5 = await lawA(engReal, { hold: 'fail' });
      const unsaid = engRed('not-durable-unsaid', [["const MARK_PROOF_NOT_TRIED = Object.freeze({ 'not-delivered': 'notDelivered', 'not-durable': 'notDurable',", "const MARK_PROOF_NOT_TRIED = Object.freeze({ 'not-delivered': 'notDelivered',   /* RED: the unwritten fact says nothing */"]]);
      const wf5R = unsaid ? await lawA(unsaid, { hold: 'fail' }) : null;
      ck(`mark proof (r9062 (5)) a try whose spent fact could not be written says one line in its conversation, «the hub could not save that this try was used» (${J(wf5)}); RED, no words for it: silence after «tries on» (${J(wf5R)})`,
        !!wf5 && wf5.gate === false && wf5.notDurable === 1 && !!wf5R && wf5R.gate === false && wf5R.notDurable === 0);
      const heldStore = async (E) => {
        const v = world({ E }); if (!v) return null;
        const st = RCS.at(v.dataDir), keep = { noteSpent: st.noteSpent, unreadWords: st.unreadWords, get: st.get };
        let heldNow = false;
        try {
          const s = v.mk('s'); v.wall(s, v.X);
          // the store held unread at the spent fact's write: nothing written, its claims read empty from then on (the gate's own reads before it stand)
          st.noteSpent = () => { heldNow = true; return false; }; st.unreadWords = () => (heldNow ? 'the reset claims could not be read' : null); st.get = (k) => (heldNow ? null : keep.get(k));
          const g = await v.capA(() => v.eng.beforeAutoResumeFire('s', s));
          Object.assign(st, keep);
          return { gate: g, row: rowOf(v) };
        } finally { Object.assign(st, keep); }
      };
      const heldSettled = engRed('held-as-settled', [["    if (_markProofs.get(id) === mp) markProofEnded(id, mp, open || held ? 'not-durable' : 'settled');", "    if (_markProofs.get(id) === mp) markProofEnded(id, mp, open ? 'not-durable' : 'settled');   /* RED: a held store read as settled */"]]);
      const hs5 = await heldStore(engReal), hs5R = heldSettled ? await heldStore(heldSettled) : null;
      ck(`mark proof (r9062 (5)) a store held unread at the spent fact's write: «not tried» (not-durable), never «a reading settled the mark first» (${J(hs5)}); RED, the held store read as settled (${J(hs5R)})`,
        !!hs5 && hs5.gate === false && !!hs5.row && hs5.row.kind === 'not-run' && hs5.row.why === 'not-durable' && !!hs5R && !!hs5R.row && hs5R.row.why === 'settled');
      // ══ 主开发 r9062 (6) THE HAND-OFF's EARLY EXIT through auto-resume's own single fire (the real module): its gate let go, the person typed
      // before the delivery — the try ends AT ONCE «not tried», its fact given back, said; never at its hold's end. RED: the exit as it stood ══
      const AR_SRC0 = fs.readFileSync(path.resolve('src/server/auto-resume.js'), 'utf8');
      const typedFirst = async (ARM) => {
        const v = world({ E: engReal }); if (!v) return null;
        const st = RCS.at(v.dataDir), realP = st.persisted;
        let letGo = null; const held = new Promise((res) => { letGo = res; });
        st.persisted = () => held.then((ok) => (ok ? realP() : false));
        const s = v.mk('s'); v.wall(s, v.X); s._autoResume = true;
        const ar1 = ARM.create({ dataDir: fs.mkdtempSync(path.join(scr, 'ar1-')), activeSessions: v.sessions, serverSetting: () => undefined, sendToSession: () => true, notify() { }, broadcast() { },
          fireIdentity: () => ({ key: v.M, name: 'Home' }), beforeFire: (id, s0, o) => v.eng.beforeAutoResumeFire(id, s0, o), noteDelivered: (id, ok, why) => { try { v.eng.markProofDelivered(id, ok, why); } catch { } } });
        try {
          const armed = !!ar1.armIfEnabled('s', s, Date.now() + 60e3, 'weekly');
          const fired = ar1.fireNow('s', 'the reset mark\'s try');
          for (let k = 0; k < 6; k++) await new Promise((res) => setImmediate(res));
          s._isStreaming = true;   // the person typed while the gate waited on the write
          letGo(true);
          await realP(); for (let k = 0; k < 10; k++) await new Promise((res) => setImmediate(res));
          const m = memLane(v);
          return { armed, fired, row: rowOf(v), memTried: !!(m && Number(m.triedAt) > 0), notDelivered: v.said('notDelivered') };
        } finally { st.persisted = realP; letGo(false); try { ar1.stop(); } catch { } }
      };
      const exitUntold = copyOf('src/server/auto-resume.js', AR_SRC0, 'typed-exit-untold', [['its continue was not sent (${other})`); return declined(); }', 'its continue was not sent (${other})`); return false;   /* RED: the exit as it stood */ }']]);
      const tf = await typedFirst(AR), tfR = exitUntold ? await typedFirst(exitUntold) : null;
      ck(`mark proof (r9062 (6)) auto-resume's single fire, its gate let go, then the person typed before the delivery: the try ends AT ONCE «not tried», its fact given back, said once (${J(tf)})`,
        !!tf && tf.armed && tf.fired === true && !!tf.row && tf.row.kind === 'not-run' && tf.row.why === 'not-delivered' && !tf.memTried && tf.notDelivered === 1);
      ck(`mark proof RED (r9062 (6), the exit as it stood): the try stays out and spent, nothing said, until its hold ends (${J(tfR)})`,
        !!tfR && tfR.fired === true && !!tfR.row && tfR.row.kind === 'trying' && tfR.memTried && tfR.notDelivered === 0);
      }
    }
    // ── r7877 (2): THE START's PROMISE — «waiting» is said only where a new conversation would start on the mark: a pool whose own verdict
    // has a member usable (its default serves the start) promises none. RED: the release's promise (the placing's gates alone)
    const pr2 = (() => { const v = world({ readY: reading({ u7: 0.2 }) }); if (!v) return null; return press(v); })();
    const pr2Red = (() => { const E = engRed('waits-no-start-rule', [[" && (() => { try { const v = quotaVerdictFor(a.id, {}); return !(v && v.usable === true); } catch { return false; } })());", ');   /* RED: the release — the placing\'s gates alone */'], [START_ASK, '']]); if (!E) return null; const v = world({ E, readY: reading({ u7: 0.2 }) }); if (!v) return null; return press(v); })();
    ck(`mark proof (r7877 (2)) a pool whose own verdict has a member usable (Spare) promises no start on the mark — the start road's own rule (${J(pr2)}: ${J(pr2 ? AW.claimTestWords(pr2) : '')})`,
      !!pr2 && pr2.code === 'nobody' && !/next new conversation of its pool/.test(AW.claimTestWords(pr2)));
    ck(`mark proof RED (r7877 (2)): the release's promise says «waiting» — «the next new conversation … tries it» — while the pool's default serves (${J(pr2Red)})`, !!pr2Red && pr2Red.code === 'waiting');
    // 主开发 r8033 L3: THE SECOND PRESS (the camera's scene 9) — a start took the mark, its conversation went before its turn ran, the mark
    // stands again; the start road still holds the member in flight, so the next start goes to the default. The press's promise asks that
    // same decision (startTakesTry): none said. RED: the pool's own verdict alone promised it
    const secondPress = (E) => {
      const v = world({ E }); if (!v) return null; const nm = (x) => (x === v.M ? 'M' : x === v.X ? 'X' : x === v.Y ? 'Y' : x);
      const first = v.cap(() => v.eng.poolChooserForModel(v.P, { model: 'sonnet', startProofId: 'sp-1' }));
      const n1 = v.mk('n1', first || v.X); const bound = v.cap(() => v.eng.markProofStartBind(n1, { startProofId: 'sp-1' })); v.sessions.delete('n1');
      const r = press(v);
      const next = v.cap(() => v.eng.poolChooserForModel(v.P, { model: 'sonnet' })), nextNoModel = v.cap(() => v.eng.poolChooserForModel(v.P, {}));
      return { first: nm(first), bound: !!bound, code: r.code || null, next: nm(next), nextNoModel: nm(nextNoModel), words: r.code ? AW.claimTestWords(r) : null };
    };
    const sp2 = secondPress(engReal), sp2Red = (() => { const E = engRed('promise-pool-verdict-alone', [[START_ASK, '']]); return E ? secondPress(E) : null; })();
    ck(`mark proof (r8033 L3) the second press after a start held the mark: the next start goes to the default (the start road's own decision), and the press promises none (${J(sp2)})`,
      !!sp2 && sp2.first === 'M' && sp2.bound && sp2.next !== 'M' && sp2.nextNoModel !== 'M' && sp2.code === 'nobody' && !/next new conversation/.test(sp2.words || ''));
    ck(`mark proof RED (r8033 L3, the 18/n promise): the pool's own verdict alone says «waiting» while that start goes elsewhere (${J(sp2Red)})`,
      !!sp2Red && sp2Red.first === 'M' && sp2Red.next !== 'M' && sp2Red.code === 'waiting');
    // r7877 (4) a sentence a person must read wraps; (5) the proof's cards are never folded to a preview cut with «…»
    { const sp = read('src/lib/session-props.js'), cr = read('src/lib/chat-renderers.js'), ns = read('src/notification-senders.js');
      const kept = AW.markProofCardFacts('Pool "Team": Home refused the turn of "Search index" — it is still at a limit. Your reset mark is not confirmed and asks no more tries; the conversation waits for its reset.');
      const NS = require(path.resolve('src/notification-senders.js'));
      const view = NS.noticeCardView('VibeSpace', 'x', { facts: () => kept });
      ck(`mark proof (r7877 (4)(5)) Billing's «Started on …» row wraps; a proof card is read WHOLE (${J(kept && { whole: kept.whole, folded: kept.folded })}, the view ${J(view && { whole: view.whole, folded: view.folded })})`,
        /row\(bilSec, '', escHtml\(t\('Started on \{name\}: you marked it reset, not yet confirmed — its first turn tells\.'[^\n]*\{ wrap: true \}\);/.test(sp)
        && !!kept && kept.whole === true && kept.folded === false && !!view && view.whole === true && view.folded === false && /view\.whole \? \{ html:/.test(cr) && /f\.whole === true \? \{ whole: true \}/.test(ns)); }
    // 主开发 r8162 / r8165: THE PRESS's WORDS IN CHINESE (the release's answers: moved, waiting, not sent, joined, confirmed) — no space after
    // «。», one space only where a Latin name meets a Chinese character; English unchanged. Its two reds: the join as 24/n had it (a space
    // after every sentence) and no Latin-gap rule (r8033's «已把Home»)
    { const tZ = (k, p) => String(ZH[k] || k).replace(/\{(\w+)\}/g, (m, x) => (p && p[x] !== undefined ? String(p[x]) : m));
      const TESTS = { moved: { code: 'moved', title: 'Billing export' }, waiting: { code: 'waiting' }, notSent: { code: 'not-sent', why: 'breaker' }, joined: { code: 'joined', title: 'Billing export' }, confirmed: { code: 'confirmed' } };
      const said3 = (A) => {
        const zhOf = (test, what) => A.claimAnsweredWords({ ok: true, test }, { t: tZ, what, name: 'Home' }).text;
        const week = A.laneWords('plan:7d', { t: tZ }), all = tZ('every limit of {name}', { name: 'Home' });
        return { ...Object.fromEntries(Object.entries(TESTS).map(([k, test]) => [k, zhOf(test, week)])), name: zhOf(TESTS.waiting, all), en: A.claimAnsweredWords({ ok: true, test: TESTS.waiting }, { what: 'the weekly limit', name: 'Home' }).text };
      };
      const zw = said3(AW);
      for (const [k, x] of Object.entries(zw)) console.log(`    r8162 ${k}: «${x}»`);
      const zhRight = (z) => Object.entries(z).filter(([k]) => k !== 'en').every(([, x]) => !/[。！？] /.test(x)) && /^已把每周上限标记/.test(z.moved) && /^已把 Home 的全部上限标记/.test(z.name);
      ck(`mark proof (r8162) the press's words in Chinese — the release's answers — set no space after «。» and one space only between a Latin name and a Chinese character (${J(zw)}); English keeps its spaces`,
        zhRight(zw) && /^Marked the weekly limit as reset — unconfirmed\. No conversation of its pool is stopped now/.test(zw.en));
      const AWC = read('src/lib/account-wall-words.js');
      const JOIN = "export function joinSaid(...parts) { return parts.filter(Boolean).map(String).reduce((a, b) => (!a ? b : /[。！？]$/.test(a) ? a + b : `${a} ${b}`), ''); }";
      const GAPS = "export function latinGaps(s) { return String(s == null ? '' : s).replace(CJK_THEN_LATIN, '$1 $2').replace(LATIN_THEN_CJK, '$1 $2'); }";
      const awJoin = AWC.split(JOIN).length === 2 ? await import(pathToFileURL(MPM.write('src/lib/account-wall-words.js', anchored(AWC, JOIN, "export function joinSaid(...parts) { return parts.filter(Boolean).map(String).join(' '); }", 'the join as 24/n had it'), 'join-spaced')).href) : null;
      const awGap = AWC.split(GAPS).length === 2 ? await import(pathToFileURL(MPM.write('src/lib/account-wall-words.js', anchored(AWC, GAPS, "export function latinGaps(s) { return String(s == null ? '' : s); }", 'no Latin-gap rule'), 'no-latin-gap')).href) : null;
      const zj = awJoin ? said3(awJoin) : null, zg = awGap ? said3(awGap) : null;
      ck(`mark proof RED (r8162, the join as 24/n had it): a space after «。» (${J(zj && zj.moved)})`, !!zj && /。 /.test(zj.moved) && !zhRight(zj));
      ck(`mark proof RED (r8162, no Latin-gap rule): «已把Home» (${J(zg && zg.name)})`, !!zg && /^已把Home/.test(zg.name) && !zhRight(zg)); }
    // THE PAGE (r7397 (3)): the created frame's `proof` is said where the conversation starts and in Billing › This run (desktop and phone)
    { const SL = read('src/lib/session-lifecycle.js'), SP = read('src/lib/session-props.js'), WC = read('src/ws-create.js');
      const START = "t('Started on {name}: you marked it reset, not yet confirmed — its first turn tells.'";
      ck('mark proof (r7397 (3)) the page says the start proof: the created frame binds it (ws-create), the created branch toasts it, Billing › This run draws it from the pooled identity (server.js proofStart)',
        /\.\.\.\(\(\) => \{ try \{ const pf = markProofStartBind\?\.\(session, \{ startProofId: data\._startProofId \|\| null, sent: !!data\.initialPrompt \}\); return pf \? \{ proof: pf \} : \{\}; \} catch \{ return \{\}; \} \}\)\(\),/.test(WC) && SL.includes('if (msg.billing && msg.billing.proof) { try { showToast(' + START) && SP.includes('if (a && a.proofStart && a.proofStart.name) row(bilSec, \'\', escHtml(' + START) && /proofStart: s\._markProofStart \|\| null \}\); \};/.test(SVS)); }
  }
  }
  if (runsTable) {   // ══ THE SECOND PART: the row's sentences, THE TABLE, the camera's finds, the refresh words, the pictures' setup ══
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
      { kind: 'not-run', why: 'hold', rests: true },   // 主开发 r8865 (4): a start chosen for the mark twice sent no turn — the row says it rests
      ...['fallback', 'moved', 'unproven', 'lost', 'restart', 'gone', 'unknown'].map((why) => ({ kind: 'no-answer', why })),   // + r9033 (b)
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
    const aRed = "    case 'not-run': { const why = MARK_TRY_NOT_RUN[String(state.why || '')]; const head = why ? t(W.notRun, { name: nm, why: t(why) }) : t(W.notRunOther, { name: nm });\n";
    const redFile = AWS.split(aRed).length === 2 ? MPM.write('src/lib/account-wall-words.js', anchored(AWS, aRed, "    case 'not-run': { const head = t(W.failed, { name: nm, when: at(), words: String(state.why || '') });   // RED: a try that did not go said as failed\n", 'words-not-run-failed'), 'words-not-run-failed') : null;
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
        // r8865 (3): a pinned one sits on its own pin (Spare), stopped there — a pin that HOLDS on another member; one riding off a used-up
        // pin is picked (the pin cells and the riders, the form's block)
        const s = v.mk(c.id, c.pin ? v.Y : v.X, MODEL[c.family]);
        s._stoppedBy = { kind: 'quota', at: Date.now() - c.agoMin * 60e3, refusedAt: Date.now() - c.agoMin * 60e3, memberId: c.pin ? v.Y : v.X, bucket: 'sevenDay' };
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
      await turned(v);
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
    // THE TIER RULE (主开发 r8865 (7)): the fast run keeps ONE cell for each end the law gives (lawOf's six: served, no answer, failed, not
    // sent, a member known to bill, nobody to try), each the cell its red below reads; every cell (39) runs in the heavy twin
    const TABLE_FAST = ['week · one Fable, Auto-continue off · served', 'cap · one Fable, armed · fallback', 'week · one Fable, armed · refused', 'week · one Fable, armed · breaker', 'week · one Fable, armed · served · paying', 'week · none · served'];
    if (!POOL_MARK_PROOF_AXIS) console.log('  · THE TABLE: one cell for each end the law gives (served, no answer, failed, not sent, a member known to bill, nobody to try) runs here, each with its red; its other cells (every world × every outcome × every lanes marked) run in the heavy twin test-pool-mark-proof-axis');
    for (const cell of CELLS) {
      if (!POOL_MARK_PROOF_AXIS && !TABLE_FAST.includes(`${cell.lanes} · ${cell.world} · ${cell.outcome}${cell.paying ? ' · paying' : ''}`)) continue;   // the heavy twin's cells (the tier rule)
      const law = lawOf({ ...cell, stopped: STOPPED[cell.world] }), got = await cellRun(cell);
      const okCell = !!got && got.code === law.code && got.pick === law.pick && got.row === law.row && J(got.confirmed) === J([...law.confirmed].sort()) && (!law.back || got.back === true);
      results.push({ cell, law, got, ok: okCell });
      if (!okCell) wrong.push({ cell: `${cell.lanes} · ${cell.world} · ${cell.outcome}${cell.paying ? ' · paying' : ''}`, law, got });
    }
    console.log(`  THE TABLE (主开发 r8808 (11)): lanes marked × what stands stopped × the try's outcome — the press's answer · the conversation tried · the row · the parts confirmed («≠» the law where it differs):`);
    for (const x of results) console.log(`    ${(x.cell.lanes + ' · ' + x.cell.world + ' · ' + x.cell.outcome + (x.cell.paying ? ' · paying' : '')).padEnd(62)} ${String(x.got && x.got.code).padEnd(15)} ${String(x.got && x.got.pick).padEnd(5)} ${String(x.got && x.got.row).padEnd(10)} ${J(x.got && x.got.confirmed)}${x.ok ? '' : '  ≠ ' + J({ code: x.law.code, pick: x.law.pick, row: x.law.row, confirmed: x.law.confirmed })}`);
    ck(`mark try THE TABLE (r8808 (11)): every cell (${results.length}) equals the law — one try or none, the longest waiting stopped conversation (armed or not, of a marked cap's model, never on a pin that holds or on another machine), its link back when not sent, «served» confirms every marked part, «failed» only for a refusal (${wrong.length} differ: ${J(wrong.slice(0, 3))})`, wrong.length === 0 && results.length === (POOL_MARK_PROOF_AXIS ? 39 : 6));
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
        await turned(v);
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
        // 主开发 r10918 (lane hub-loop-stalls): ITS CONVERSATION's ROAD INTO THE LIVE SET STILL OPEN (listed under its socket's name while its
        // files are read; a paired machine's before its machine answered) — the try is NOT judged: its record kept, its row «trying»; the
        // boot's recovery hands it back to be judged when that road closes. RED this tip's recovery (no road): «no answer» at once — the
        // world below, the conversation not back, judged with no road
        const open = world({ reuse: v }); const held = open.eng.markTryRecover({ roadOf: (sid) => (sid === 'a' ? 'files' : null) }) || [];
        const roadOpen = { held: J(held), owed: J([v.M]), row: (open.eng.markTryRowFor(v.M) || {}).kind || null, kept: !!(RCS.at(v.dataDir).tryOf(v.M) || {}).sentAt };
        const gone = world({ reuse: v }); gone.eng.markTryRecover();
        extra.restart = { tried, back: backRow, roadOpen, gone: (gone.eng.markTryRowFor(v.M) || {}).kind || null };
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
    // 主开发 r11343: THE RESTART CELL's ROADS BLOCK (r11153 F5 / F7, r11273 G1 and G7, r11311 (1)) moved WHOLE, its text unchanged, into
    // roadsBlock above — it runs in the FAST part twin test-pool-mark-proof-roads; every leg stays in the fast tier
    console.log('  · THE RESTART CELL\'s ROADS (r11153 F5 / F7, r11273 G1 and G7, r11311 (1)): five laws, each leg with its red, run in the fast part twin test-pool-mark-proof-roads (主开发 r11343)');
    ck(`mark try THE NAMED CELLS (r8808 (11), r8810 (b)): both marked, only the cap refused ⇒ «failed» with the undo (the week stands); a part not marked refused ⇒ said as that, the try not spent (its record cleared: a person's press tries again); «all limits» with the stored five-hour used up ⇒ served confirms the five-hour too and the pool reads M usable; a restart mid-try whose conversation's road into the live set is still open ⇒ not judged, its record kept and its row «trying» (主开发 r10918; red: this tip's recovery ⇒ «no answer» at once); a restart mid-try ⇒ awaited again / «no answer»; an undo mid-try ⇒ no claim, nothing confirmed; no undo once served (${J(extra)})`,
      !!extra.capRefused && extra.capRefused.row === 'failed' && extra.capRefused.partsStand === true && J(extra.capRefused.pressed) === J(['undo'])
      && !!extra.otherPart && extra.otherPart.row === 'refused-other' && extra.otherPart.record === null
      && !!extra.fiveHour && extra.fiveHour.before === false && extra.fiveHour.after === true && J(extra.fiveHour.confirmed) === J(['plan:5h', 'plan:7d'])
      && !!extra.restart && extra.restart.tried && extra.restart.back === 'trying' && extra.restart.gone === 'no-answer'
      && extra.restart.roadOpen.held === extra.restart.roadOpen.owed && extra.restart.roadOpen.row === 'trying' && extra.restart.roadOpen.kept
      && !!extra.undo && extra.undo.claim === null && extra.undo.row === null && extra.undo.servedPresses === 0);
    // THE REDS (r8808 (11)): each a patched copy of the real engine; the table (or its named cell) reads each one
    const redCell = async (tag, swaps, cell, judge) => { const E = engRed(tag, swaps); const got = E ? await cellRun(cell, E) : null; return { tag, got, red: !!got && judge(got) }; };
    const reds = [
      await redCell('release-no-pick', [['  const pick = markTryPick(key, marked);', '  const pick = null;   // RED: the release — a stopped conversation that is not armed on M is never sent']], { lanes: 'week', world: 'one Fable, Auto-continue off', outcome: 'served' }, (g) => g.code !== 'moved'),
      await redCell('fallback-served', [['  if (mp.fallback || !famOk) {', '  if (false) { /* RED: another model counted as served */']], { lanes: 'cap', world: 'one Fable, armed', outcome: 'fallback' }, (g) => g.row === 'served' || g.confirmed.length > 0),
      await redCell('paying-tried', [["  if (pay && pay.code !== 'paying-unknown') {", "  if (false) { /* RED: a member KNOWN to bill is tried */"]], { lanes: 'week', world: 'one Fable, armed', outcome: 'served', paying: true }, (g) => g.code === 'moved'),
      await redCell('not-sent-as-failed', [['  markTryRow(mp.member, { ...row, title: mp.title || null });', "  markTryRow(mp.member, { kind: 'failed', words: '', title: mp.title || null });   // RED: a try that never went said as failed"]], { lanes: 'week', world: 'one Fable, armed', outcome: 'breaker' }, (g) => g.row === 'failed'),
      await redCell('no-link-back', [["  if (!mp.sentAt && mp.prev && mp.prev !== mp.member) moveLink(mp.poolId, sid, mp.prev, { why: 'mark-try-back', failed: (e) => console.warn(`[pool] ${sid}: the mark's try could not", "  if (false) moveLink(mp.poolId, sid, mp.prev, { why: 'mark-try-back', failed: (e) => console.warn(`[pool] ${sid}: the mark's try could not"]], { lanes: 'week', world: 'one Fable, armed', outcome: 'breaker' }, (g) => g.back === false),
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
      await turned(v);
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
          v.eng.noteServedModel(s, 'sonnet'); v.cap(() => v.eng.noteTurnEnd(s)); await turned(v);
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
      await turned(v, w);
      const after = observe(w, st, x);
      return { before, after: { ...after, answer, auto: autoOf(v) - auto0 + (w !== v ? autoOf(w) : 0) } };
    };
    const judgeAxis = (law, got) => !!got && Object.entries(law).every(([k, want]) => {
      if (k === 'answerIn') return want.includes(got.after.answer);
      if (k === 'afterServed') return !!got.after.afterServed && Object.entries(want).every(([k2, w2]) => J(got.after.afterServed[k2]) === J(w2));
      return J(got.after[k]) === J(want);
    });
    const axis = [], axisWrong = [];
    // THE TIER RULE (主开发 r8865 (7)): the grid's cells beyond each outcome's own (the outcome, then a restart) and the re-press chains beyond
    // «the same parts» run in the heavy twin test-pool-mark-proof-axis (POOL_MARK_PROOF_AXIS=1), guarded in place; each law keeps its own
    // leg here: A and C (every outcome, then a restart: spent on disk, the record is the try), B (pressed again for the same parts: one
    // record), D (the Undo and the Stop in the sending's wait, below), each with its red
    if (!POOL_MARK_PROOF_AXIS) console.log('  · THE SECOND AXIS: each outcome, then a restart, runs here; its other cells (Dismiss, Undo, Try again, pressed again, another conversation walls, the two chains) and the re-press chains fewer / more / another part run in the heavy twin test-pool-mark-proof-axis');
    for (const o of Object.keys(OUTS)) {
      const base = await axisRun(o, 'a restart');   // the outcome itself, before anything follows, judged once
      const B = OUTS[o].base;
      if (!base || !Object.entries(B).every(([k, want]) => J(base.before[k]) === J(want))) axisWrong.push({ cell: `${o} · (the outcome itself)`, law: B, got: base && base.before });
      for (const n of NEXTS) {
        if (!POOL_MARK_PROOF_AXIS && n !== 'a restart') continue;   // the heavy twin's cells (the tier rule)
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
      v.eng.noteServedModel(s, 'fable'); v.cap(() => v.eng.noteTurnEnd(s)); await turned(v);
      const w = world({ E, reuse: v }); w.eng.markTryRecover();
      const c3 = st.get(v.M), want = [...new Set([...first, ...again])].sort();
      return { answer, confirmed: c3 ? Object.keys(c3.lanes).filter((l) => c3.lanes[l].servedAt).sort() : [], want, row: (w.eng.markTryRowFor(v.M) || {}).kind || null, link: w.on('a'), try: !!st.tryOf(v.M) };
    };
    const remarks = [];
    for (const kind of Object.keys(REMARKS)) { if (!POOL_MARK_PROOF_AXIS && kind !== 'the same parts') continue; const g = await remarkRun(kind); const okR = !!g && g.answer === 'joined' && J(g.confirmed) === J(g.want) && g.row === 'served' && g.link === 'M' && g.try === false; remarks.push({ kind, g, ok: okR }); if (!okR) axisWrong.push({ cell: `still trying · pressed again for ${kind}, served, a restart`, got: g }); }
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
      axisWrong.length === 0 && axis.length === (POOL_MARK_PROOF_AXIS ? 56 : 7) && remarks.length === (POOL_MARK_PROOF_AXIS ? 4 : 1));
    // THE NAMED CELLS OF THE CURE ROUND (r8829 (5) (6) (8))
    const named = {};
    const pressTo = async (v, sid, s) => { v.cap(() => v.eng.claimPressTest(v.M, ['plan:7d'], { pressed: 'p' })); return v.capA(() => v.eng.beforeAutoResumeFire(sid, s, { personAsked: true })); };
    const noFamily = async (E = engReal) => {   // (5): a conversation started on the default model, waiting across a restart — no family known before its try
      const v = world({ E, mark: MARKS.week, readM: readFor('week') }); if (!v) return null;
      const s = v.mk('a', v.X, null); s._stoppedBy = { kind: 'quota', at: Date.now() - 30 * 60e3, refusedAt: Date.now() - 30 * 60e3, memberId: v.X, bucket: 'sevenDay' };
      const g = await pressTo(v, 'a', s); if (g) await v.deliver('a');
      v.eng.noteServedModel(s, 'sonnet'); v.cap(() => v.eng.noteTurnEnd(s)); await turned(v);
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
    // THE TIER RULE (主开发 r8865 (7)): the fast run keeps ONE red a law — A's (spent-not-at-the-sending) and B's (a-record-left-behind);
    // the cure's other ten reds run in the heavy twin
    if (!POOL_MARK_PROOF_AXIS) console.log('  · THE CURE REDS: LAW A (spent-not-at-the-sending) and LAW B (a-record-left-behind) run here; the other ten (dismiss, undo, restart, re-mark, confirmed-over-nothing, spent inside the ninety seconds, family, drop, pick, one stamp) run in the heavy twin test-pool-mark-proof-axis');
    const cureReds = [
      ...(POOL_MARK_PROOF_AXIS ? [
      await axisRed('dismiss-keeps-the-line', () => withStore('dismiss-keeps-the-line', [['    if (hadRow) delete state.rows[k];', '    /* RED: the row\'s record kept */']]), 'failed, every part ended', 'Dismiss', (g) => g.row === 'failed'),
      await axisRed('undo-keeps-the-failure', () => withStore('undo-keeps-the-failure', [['    delete state.claims[k]; delete state.outcomes[k]; delete state.rows[k];', '    delete state.claims[k];   /* RED: the release — the notes and the row kept */']]), 'failed, a part standing', 'Undo', (g) => g.row === 'failed'),
      await axisRed('restart-rewrites-a-refusal', () => ({ E: engRed('restart-rewrites-a-refusal', [["  try { resetClaimsStore().clearTry(mp.member, sid); } catch { }   // r8829 (2) / r8830 B", "  /* RED: the try's record kept */   // r8829 (2) / r8830 B"], ["  if (r0 && ['failed', 'served', 'refused-other'].includes(r0.kind) && (Number(r0.at) || 0) >= Number(t.sentAt)) { st.clearTry(key, t.sid); return; }", '  /* RED: no answer on record is read */']]) }), 'failed, a part standing', 'a restart', (g) => g.row === 'no-answer'),
      await axisRed('re-mark-strands-the-try', () => withStore('re-mark-strands-the-try', [['      if (!e || !(Number(e.at) >= Number(stamp))) continue;', '      if (!e || Number(e.at) !== Number(stamp)) continue;   /* RED: the release — a re-mark is another claim */']], [["    if (mp0 && mp0.cause === 'press') return markTryJoin(key, out, mp0, marked);", "    /* RED: the release — a second press is another claim */"]]), 'still trying', 'the mark pressed again', (g) => !!g.afterServed && g.afterServed.served === 0),
      await axisRed('confirmed-over-nothing', () => withStore('confirmed-over-nothing', [['      if (!e || !(Number(e.at) >= Number(stamp))) continue;', '      if (!e || Number(e.at) !== Number(stamp)) continue;   /* RED: a re-mark is another claim */']], [["    if (mp0 && mp0.cause === 'press') return markTryJoin(key, out, mp0, marked);", "    /* RED: the release — a second press is another claim */"], ["  markTryRow(mp.member, { kind: 'served', title: mp.title || null, at, ...(done.length ? {} : { none: true }) });", "  markTryRow(mp.member, { kind: 'served', title: mp.title || null, at });   /* RED: «confirmed» whatever was */"]]), 'still trying', 'the mark pressed again', (g) => !!g.afterServed && g.afterServed.served === 0 && g.afterServed.none === false),
      ] : []),
      // r8830 A's RED, the release of this cure: the sending marks nothing spent (the live end alone did) — a restart then gives the proof back
      await axisRed('spent-not-at-the-sending', () => withStore('spent-not-at-the-sending', [['    for (const l of Object.keys(c.try.parts)) { const e = c.lanes[l]; if (e && !e.servedAt && !e.triedAt) e.triedAt = Number(sentAt); }   // r8836: an earlier sending\'s spent fact is never overwritten (its own unsend could not then take it)', '    /* RED: the release of this cure — the sending marks nothing spent */']]), 'no answer', CHAIN_A, (g) => g.proofs === 1),
      ...(POOL_MARK_PROOF_AXIS ? [
      await axisRed('spent-not-at-the-sending (inside the ninety seconds)', () => withStore('spent-not-at-the-sending-90', [['    for (const l of Object.keys(c.try.parts)) { const e = c.lanes[l]; if (e && !e.servedAt && !e.triedAt) e.triedAt = Number(sentAt); }   // r8836: an earlier sending\'s spent fact is never overwritten (its own unsend could not then take it)', '    /* RED: the release of this cure — the sending marks nothing spent */']]), 'still trying', CHAIN_B, (g) => g.proofs === 1),
      ] : []),
    ];
    if (POOL_MARK_PROOF_AXIS) {
    const noFamRed = await (async () => { const E = engRed('family-known-first', [['  const fam0 = mp.family || fams[0] || null;', '  const fam0 = mp.family || null;   /* RED: a family known before the try only */']]); return E ? noFamily(E) : null; })();
    cureReds.push({ tag: 'family-known-first', got: noFamRed, red: !!noFamRed && noFamRed.row === 'no-answer' });
    const dropRed = await (async () => { const E = engRed('trying-after-a-drop', [["  if (_markProofs.get(sid) !== mp) return;   // already ended (its gate, an undo)\n  try { resetClaimsStore().unsend(", '  return;   /* RED: the batch\'s drop not heard */\n  try { resetClaimsStore().unsend(']]); return E ? batchDrop(E) : null; })();
    cureReds.push({ tag: 'trying-after-a-drop', got: dropRed && { row: dropRed.row, on: dropRed.on }, red: !!dropRed && dropRed.row === 'trying' });
    const pickRed = await (async () => { const E = engRed('pick-cannot-go', [[' || _markProofs.has(sid) || !canGo(sid)) continue;', ' || _markProofs.has(sid)) continue;   /* RED: any stopped one */']]); return E ? pickGo(E) : null; })();
    cureReds.push({ tag: 'pick-cannot-go', got: pickRed, red: !!pickRed && pickRed.sid === 'o' });
    }
    // r8830 B's REDS, the release of this cure: one stamp for every part (the newest — the release's markAt) leaves the older part unconfirmed;
    // a record no end clears (and no answer read at the boot) turns a served try into «no answer» at the restart
    const remarkRed = async (tag, mk, kind, judge) => { const m = mk(); const g = m && m.E ? await remarkRun(kind, m) : null; return { tag, got: g, red: !!g && judge(g) }; };
    if (POOL_MARK_PROOF_AXIS) {
    cureReds.push(await remarkRed('one-stamp-for-every-part', () => ({ E: engRed('one-stamp-for-every-part', [['done = st.confirmLanes(mp.member, mp.parts, at);', "done = st.confirmLanes(mp.member, Object.fromEntries(Object.keys(mp.parts).map((l) => [l, Math.max(0, ...markLanesOf(mp.member, '*').map((k) => Number(k.split('|')[2]) || 0))])), at);   /* RED: one stamp for every part (the release's newest) */"]]) }), 'fewer', (g) => g.confirmed.length < g.want.length));
    }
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
        w.eng.noteServedModel(sa, 'fable'); w.cap(() => w.eng.noteTurnEnd(sa)); await turned(w);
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
        w.eng.noteServedModel(sa, 'sonnet'); w.cap(() => w.eng.noteTurnEnd(sa)); await turned(w);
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
    // THE TIER RULE (主开发 r8865 (7)): the fast run keeps the try's turn REFUSED inside the ninety seconds and its red; SERVED, the mark
    // pressed again and their three reds run in the heavy twin
    if (!POOL_MARK_PROOF_AXIS) console.log('  · LAW C: the try refused inside the ninety seconds runs here, with its red; served, the mark pressed again and their three reds run in the heavy twin test-pool-mark-proof-axis');
    const nine = POOL_MARK_PROOF_AXIS ? { served: await ninety('served'), refused: await ninety('refused'), again: await ninety('again') } : { refused: await ninety('refused') };
    const nineOk = (!POOL_MARK_PROOF_AXIS || (!!nine.served && nine.served.row === 'served' && nine.served.confirmed === 1 && nine.served.usable === true))
      && !!nine.refused && nine.refused.row === 'failed' && nine.refused.presses.length === 1
      && (!POOL_MARK_PROOF_AXIS || (!!nine.again && nine.again.answer === 'joined' && nine.again.record === 'a' && nine.again.sent === 0 && nine.again.later === 'b' && nine.again.proofs === 0));
    console.log(`  THE THIRD CURE's CELLS (r8836 C): still trying · a restart, then inside the ninety seconds —`);
    for (const [k, g] of Object.entries(nine)) console.log(`    ${k.padEnd(9)} ${J(g)}`);
    if (POOL_MARK_PROOF_AXIS) {
    ck(`mark try (r8836 C) THE RECORD IS THE TRY: inside the boot's ninety seconds the try's turn SERVED is heard (row served, its part confirmed, the pool reads Home usable), REFUSED is heard (failed with its press), and the mark pressed again JOINS it (one record, nothing sent) — then, the try silent at the timer and a later pick stamped but not handed, another conversation's wall sends nothing by itself (${J(nine)})`, nineOk);
    } else ck(`mark try (r8836 C) THE RECORD IS THE TRY, its refusal: inside the boot's ninety seconds the try's turn REFUSED is heard (failed with its press) (${J(nine)})`, nineOk);
    const RECORD_RED_ENG = [['  if (inMem) return inMem.cause === \'press\' ? inMem : null;\n', '  if (inMem) return inMem.cause === \'press\' ? inMem : null;\n  return null;   /* RED: the tip before r8836 — memory only */\n'], ['  { let t = null; try { t = resetClaimsStore().tryOf(key); } catch { t = null; }', '  { let t = null;   /* RED: the record not read at the press */']];
    const RECORD_RED_STORE = [['    if (c.try && c.try.sentAt && c.try.sid !== String(sid)) return false;   // 主开发 r8836 C: a record that was SENT is never replaced by another try', '    /* RED: a sent record replaced */']];
    const nineRed = async (tag, act, judge, mk) => { const m = mk(); const g = m && m.E ? await ninety(act, m) : null; return { tag, got: g, red: !!g && judge(g) }; };
    const reds3 = [
      ...(POOL_MARK_PROOF_AXIS ? [
      await nineRed('record-not-the-try (served)', 'served', (g) => g.row !== 'served', () => ({ E: engRed('record-not-the-try-s', RECORD_RED_ENG) })),
      ] : []),
      await nineRed('record-not-the-try (refused)', 'refused', (g) => g.row !== 'failed', () => ({ E: engRed('record-not-the-try-r', RECORD_RED_ENG) })),
      ...(POOL_MARK_PROOF_AXIS ? [
      await nineRed('record-not-the-try (pressed again)', 'again', (g) => g.answer !== 'joined' || g.sent > 0, () => withStore('record-not-the-try-a', RECORD_RED_STORE, RECORD_RED_ENG)),
      await nineRed('a-later-sending-takes-the-spent-fact', 'again', (g) => g.proofs === 1, () => withStore('later-sending-overwrites', [['    for (const l of Object.keys(c.try.parts)) { const e = c.lanes[l]; if (e && !e.servedAt && !e.triedAt) e.triedAt = Number(sentAt); }', '    for (const l of Object.keys(c.try.parts)) { const e = c.lanes[l]; if (e && !e.servedAt) e.triedAt = Number(sentAt); }   /* RED: the tip — a later sending overwrites */'], ...RECORD_RED_STORE], RECORD_RED_ENG)),
      ] : []),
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
        const SW_FROM = "          if (rec.stopAsked) { await putBackNow(); skip('stopped'); continue; }   // 主开发 r8836 D: a Stop (or auto-continue off for all) in the wait — nothing handed, its parts fresh\n";   // r11645: the put-back awaited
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
      const realTry = async (how, E = engReal, { bumpFails = false } = {}) => {   // bumpFails (r9033): the try's switch onto Home may not reach the program
        const v = world({ E, mark: MARKS.week, readM: readFor('week') }); if (!v) return null;
        const s = v.mk('a', v.X, 'sonnet'); s._stoppedBy = { kind: 'quota', at: Date.now() - 30 * 60e3, refusedAt: Date.now() - 30 * 60e3, memberId: v.X, bucket: 'sevenDay' };
        const ut0 = fs.utimesSync; if (bumpFails) fs.utimesSync = () => { throw Object.assign(new Error('EPERM — a stand-in for a bump that failed'), { code: 'EPERM' }); };   // the turn wall's own stand-in (test-reading-truth (f))
        let r0 = {}; try { r0 = v.cap(() => v.eng.claimPressTest(v.M, ['plan:7d'], { pressed: 'p' })) || {}; } finally { fs.utimesSync = ut0; }
        const unconfirmed = !!(v.am.linkUnconfirmed && v.am.linkUnconfirmed(v.P, 'a'));
        const g = r0.code === 'moved' ? await v.capA(() => v.eng.beforeAutoResumeFire('a', s, { personAsked: true })) : false;
        const sent = g ? await v.deliver('a') : false;
        // r9033 (b): the turn's held mark is cleared at its end — the leg reads whether the turn ever HELD its refusal as unknown, while it held it
        let heldSeen = false; { let hv = s._turnLedgerHeld; heldSeen = !!(hv && hv.unknown); Object.defineProperty(s, '_turnLedgerHeld', { configurable: true, enumerable: true, get: () => hv, set: (x) => { hv = x; if (x && x.unknown) heldSeen = true; } }); }
        if (how === 'known-marked') v.capture(s, 'seven_day');
        else if (how === 'known-other') v.capture(s, 'five_hour');
        else if (how === 'named-and-general') v.capture(s, 'five_hour', { banner: "You've reached your usage limit" });   // r8871 (1): ONE turn, the event names the five-hour limit, the banner names none
        else if (how === 'went-on') v.cap(() => { v.eng.markLimitBanner(s, "You've reached your usage limit"); v.eng.noteSessionProduced(s); v.eng.noteSessionProduced(s); v.eng.noteServedModel(s, 'sonnet'); v.eng.noteTurnEnd(s); });   // r8871 (2): a banner-shaped sentence, then the turn worked on to its end
        else v.capture(s, null, { banner: "You've reached your usage limit" });   // not known: the wording names no limit (the adapter's guess)
        await turned(v);
        const row = v.eng.markTryRowFor(v.M) || {}, st = RCS.at(v.dataDir), c = st.get(v.M);
        return { code: r0.code || null, gate: g, sent, unconfirmed, held: heldSeen, why: (st.tryRowOf(v.M) || {}).why || null, row: row.kind || null, rec: (st.tryRowOf(v.M) || {}).kind || null, confirmed: !!(c && c.lanes && c.lanes['plan:7d'] && c.lanes['plan:7d'].servedAt), limit: row.limit || null, words: !!row.words, presses: row.kind ? ((AW.markTryRowWords(row, { name: 'Home' }) || { presses: [] }).presses.map((p) => p.act)) : [], record: !!st.tryOf(v.M), tried: !!(c && c.lanes && c.lanes['plan:7d'] && c.lanes['plan:7d'].triedAt) || !c || !c.lanes || !c.lanes['plan:7d'] };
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
      // ══ 主开发 r9033: THE TRY's VERDICT READS WHAT THE TURN WALL KNOWS — the try's switch onto Home could not be bumped (the turn wall keeps
      // it as link unconfirmed: the program may still be on Work). (a) its turn served: no answer (moved), never «served», nothing confirmed;
      // (b) its turn refused, booked by the turn wall on no account: no answer (unknown), never «failed». RED: the verdict as it stands ══
      const ua = await realTry('went-on', engReal, { bumpFails: true }), ub = await realTry('known-marked', engReal, { bumpFails: true });
      console.log(`  THE TURN WALL's KNOWLEDGE (r9033): served on an unconfirmed switch ${J(ua)} · refused, booked on no account ${J(ub)}`);
      ck(`mark try (r9033 (a)) a turn SERVED while the try's switch onto Home was never confirmed: no answer (moved) — never «served», nothing confirmed, the pool not moved (${J(ua)})`,
        !!ua && ua.unconfirmed && ua.sent === true && ua.rec === 'no-answer' && ua.why === 'moved' && ua.confirmed === false);
      ck(`mark try (r9033 (b)) a refusal the turn wall booked on NO account (the switch unconfirmed): no answer, «the hub could not tell which sign-in the refused request used» — never «failed», no undo of a correct mark (${J(ub)})`,
        !!ub && ub.unconfirmed && ub.held && ub.sent === true && ub.rec === 'no-answer' && ub.why === 'unknown' && J(ub.presses) === J(['retry']));
      const asIs = engRed('verdict-blind-to-the-wall', [
        ["  if (session && session._turnLedgerHeld && session._turnLedgerHeld.unknown) { markTryEnded(sid, mp, { kind: 'no-answer', why: 'unknown' }); return; }\n", '  /* RED: the verdict as it stood — the turn\'s unknown refusal not read */\n'],
        ["    if (un && un.member === mp.member) { markTryEnded(sid, mp, { kind: 'no-answer', why: 'moved' }); return; } }\n", '    /* RED: the unconfirmed switch not read */ }\n'],
      ]);
      const uaR = asIs ? await realTry('went-on', asIs, { bumpFails: true }) : null, ubR = asIs ? await realTry('known-marked', asIs, { bumpFails: true }) : null;
      ck(`mark try RED (r9033 (a), the verdict as it stood): the unconfirmed switch's served turn reads «served» and confirms Home's week — the pool would move onto it (${J(uaR)})`, !!uaR && uaR.unconfirmed && uaR.rec === 'served' && uaR.confirmed === true);
      ck(`mark try RED (r9033 (b), the verdict as it stood): the refusal booked on no account reads «failed» on Home, its press the undo that would end a correct mark (${J(ubR)})`, !!ubR && ubR.held && ubR.rec === 'failed' && J(ubR.presses) === J(['undo']));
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
    // ══ THE FORM's NEW CELL (主开发 r8865; the ten lines' 3110 × 432): AN UNSCOPED REFUSAL IN A TRY — the try's turn refused with an unscoped
    // `seven_day` record (no banner), through the REAL capture (recordRateLimitEvent) and the turn's end (the ONE decision, unscopedLaneVerdict,
    // record 3110's law): the plan week only when PROVED (the record's own week reads used up) ⇒ the marked week refused, «failed»; else the
    // family's cap, GUESSED — a part no signal names for sure: the use of the account failed, «failed» with no part named (records 3131 /
    // 3132: refusedPartOf; a lane decided by a guess names none), the week the mark named standing (its undo) ══
    {
      const unscopedTry = async (week, E = engReal) => {
        const v = world({ E, mark: MARKS.week, readM: readFor('week') }); if (!v) return null;
        const s = v.mk('a', v.X, 'fable'); s._stoppedBy = { kind: 'quota', at: Date.now() - 30 * 60e3, refusedAt: Date.now() - 30 * 60e3, memberId: v.X, bucket: 'sevenDay' };
        const r0 = v.cap(() => v.eng.claimPressTest(v.M, ['plan:7d'], { pressed: 'p' })) || {};
        const g = r0.code === 'moved' ? await v.capA(() => v.eng.beforeAutoResumeFire('a', s, { personAsked: true })) : false;
        const sent = g ? await v.deliver('a') : false;
        const RESET = Number((JSON.parse(fs.readFileSync(path.join(v.cacheDir, v.M + '.json'), 'utf8')).sevenDay || {}).resetsAt) || nowS() + 2 * 86400;
        const n0 = v.lines.length;
        v.cap(() => { v.eng.recordRateLimitEvent(s, { type: 'rate_limit_event', rate_limit_info: { status: 'rejected', rateLimitType: 'seven_day', resetsAt: RESET, resets_at: RESET, overageStatus: 'rejected', isUsingOverage: false, unifiedWindows: { five_hour: { utilization: 0.03, resetsAt: nowS() + 3600 }, seven_day: { utilization: week, resetsAt: RESET } } } }); v.eng.noteTurnEnd(s); });
        await turned(v);
        const said = v.lines.slice(n0), row = v.eng.markTryRowFor(v.M) || {};
        return { code: r0.code || null, gate: g, sent, booked: said.some((l) => /unscoped weekly rejection on .* → the Fable model cap/.test(l)) ? 'fable-cap' : said.some((l) => /unscoped weekly rejection on .* → the plan weekly lane/.test(l)) ? 'plan-week' : null,
          row: row.kind || null, limit: row.limit || null, presses: row.kind ? ((AW.markTryRowWords(row, { name: 'Home' }) || { presses: [] }).presses.map((p) => p.act)) : [], record: !!RCS.at(v.dataDir).tryOf(v.M) };
      };
      const guessed = await unscopedTry(0.65), proved = await unscopedTry(1);
      console.log(`  THE FORM's UNSCOPED CELL (3110 × 432): the record's own week 65 % ${J(guessed)} · 100 % ${J(proved)}`);
      ck(`mark try (r8865, 3110 × 3131) AN UNSCOPED REFUSAL IN A TRY whose plan week is NOT proved (the record's own week 65 %): booked as the Fable cap, GUESSED — no part named for sure: «the last use failed», no limit named, the week standing (its undo), the try's record cleared (${J(guessed)})`,
        !!guessed && guessed.code === 'moved' && guessed.gate === true && guessed.sent === true && guessed.booked === 'fable-cap' && guessed.row === 'failed' && guessed.limit === null && J(guessed.presses) === J(['undo']) && guessed.record === false);
      ck(`mark try (r8865, 3110 × 432) AN UNSCOPED REFUSAL IN A TRY whose plan week IS proved (the record's own week 100 %): booked on the plan week — the row «failed» (${J(proved)})`,
        !!proved && proved.code === 'moved' && proved.gate === true && proved.booked === 'plan-week' && proved.row === 'failed');
      const planAlways = engRed('unscoped-booked-plan', [["  if (week != null) return (cap.name ? guess : unnamed)(`${weekWords} — not the plan week`);", "  if (week != null) return plan(`${weekWords} — booked on the plan week whatever it reads`);   /* RED: the law before 3110 */"]]);
      const gR = planAlways ? await unscopedTry(0.65, planAlways) : null;
      ck(`mark try RED (r8865, 3110 × 432, the law before 3110: an unscoped refusal is the plan week whatever its record reads): the try's refusal at 65 % books the plan week (${J(gR)})`, !!gR && gR.booked === 'plan-week');
      if (POOL_MARK_PROOF_AXIS) {   // the round's lens three (主开发 r8899, the page's should): the form's guessed line's own planted red — its leg is «guessed» above
        const guessNamed = engRed('guessed-names-a-part', [["  if (s2.decided && s2.decided.guessed) return null;", "  /* RED: a lane decided by a guess names its part */"]]);
        const gN = guessNamed ? await unscopedTry(0.65, guessNamed) : null;
        ck(`mark try RED (the round's lens three, 3110 × 3131, the form's guessed line removed): the guessed Fable cap reads as a known part the mark did not name — not «failed» with no limit (${J(gN)})`, !!gN && gN.booked === 'fable-cap' && !(gN.row === 'failed' && gN.limit === null));
      }
    }
  }
  // ══ 主开发 r7418: THE CAMERA's FINDS — (3) a start with no model family takes the proof, and a start that takes none says why; (4) the
  // near arm states its firing tick; (1) (2) (5) the proof's cards read back in the page's language, a head of their own words, the time ══
  {
    // (3) the walk's scene 6: a create with the model «Default» (no family)
    const nfScene = (E, { readM = reading({ days: 2 }) } = {}) => { const v = world({ E, readM }); if (!v) return null; const c = v.cap(() => v.eng.poolChooserForModel(v.P, {})); return { on: c === v.M ? 'M' : c === v.X ? 'X' : c, placed: v.lines.some((l) => l.includes(`placed on ${v.M} — a person marked it reset, unconfirmed: this spawn is that mark's one proof`)), why: v.lines.filter((l) => /a new conversation takes no proof of .*'s reset mark — /.test(l)) }; };
    const nf = nfScene(engReal);
    ck(`mark proof (r7418 (3)) a start with NO model family (the model «Default») takes the mark's proof when the default cannot serve — the walk's scene 6 (${J(nf)})`, !!nf && nf.on === 'M' && nf.placed && nf.why.length === 0);
    const redNf = engRed('no-family-start', [["    if (!d && !fam && !staleDefault && !forDefault && !verdictOnly && cur) {\n", "    if (false) {   // PATCHED: the release's no-family road\n"]]);
    const nfr = redNf ? nfScene(redNf) : null;
    ck(`mark proof RED (r7418 (3)): without it the no-family start lands on the spent default — the walk's scene 6 (${J(nfr && nfr.on)})`, !!nfr && nfr.on === 'X');
    const nfPaid = nfScene(engReal, { readM: reading({ days: 2, over: null }) });
    ck(`mark proof (r7418 (3)) a start that takes no proof SAYS WHY in the journal, once: a test there could be paid for (${J(nfPaid && nfPaid.why)})`, !!nfPaid && nfPaid.on === 'X' && nfPaid.why.length === 1 && /its proof's gate refuses \(/.test(nfPaid.why[0]));
    // (4) the near arm is stated at the tick that fires it
    const tickScene = () => { const v = world(); if (!v) return null; const real = v.ar.tickAt; const want = Date.now() + 61000; v.ar.tickAt = (after) => (after <= want ? want : null); const s = v.mk('s'); v.wall(s, v.X); v.ar.tickAt = real; const a = v.proofArms('s'); return { at: a.length ? a[0].at : null, want }; };
    const tk = tickScene();
    ck(`mark proof (r7418 (4)) the proof's near arm is stated AT the tick that fires it (auto-resume's tickAt): the chip's minute is the minute it goes (${J(tk)})`, !!tk && tk.at === tk.want);
    // (1) (2) (5) the cards: the engine's sentences equal the parser's templates; a short head; the whole sentence; the time; zh / ja
    const engKeys = Object.values(AW.MARK_PROOF_CARD_SENTENCES).every((tpl) => ENG_SRC.includes(`i18nKey('${tpl.replace(/'/g, "\\'")}')`));
    const tries = 'Pool "Team": conversation "Parser refactor" tries Home — you marked it reset; one turn tells.\nIts continue goes at 2026-12-02T03:02:15.000Z.';
    const fEn = AW.markProofCardFacts(tries, { when: () => '7:02 PM' });
    const tZh = (k, p) => String(ZH[k] || k).replace(/\{(\w+)\}/g, (m, x) => (p && p[x] !== undefined ? String(p[x]) : m));
    const fZh = AW.markProofCardFacts(tries, { t: tZh, when: () => '19:02' });
    const notTried = AW.markProofCardFacts('Pool "Team": conversation "Docs pass" was not tried on Home — a turn there could be paid for. The pool decides its next turn as before.');
    const refused = AW.markProofCardFacts('Pool "Team": Home refused the turn of "Parser refactor" — it is still at its limit, and your reset mark on it is cleared. The conversation waits for its reset.');
    const heads = ['Tries {member}: your reset mark', '{member} refused: your reset mark is cleared', '{member} refused: your reset mark is not confirmed', 'Not tried on {member}', 'Its continue goes at {time}.'];
    ck(`mark proof (r7418 (1) (2) (5)) the proof's cards read back: the engine's sentences ARE the parser's templates (${engKeys}); a short head of its own words, the whole sentence shown (not folded), the continue's time (${J(fEn)}); in Chinese (${J(fZh && fZh.title)}); «not tried» keeps its last sentence (${J(notTried && notTried.body)}); the heads have zh / ja rows`,
      engKeys && !!fEn && fEn.title.text === 'Tries Home: your reset mark' && fEn.folded === false && /one turn tells\. Its continue goes at 7:02 PM\.$/.test(fEn.body)
      && !!fZh && fZh.title.text === tZh('Tries {member}: your reset mark', { member: 'Home' }) && fZh.title.text !== fEn.title.text && /19:02/.test(fZh.body)
      && !!notTried && notTried.title.text === 'Not tried on Home' && /The pool decides its next turn as before\.$/.test(notTried.body) && !!refused && refused.title.text === 'Home refused: your reset mark is cleared' && !/…/.test(refused.title.text)
      && heads.every((k) => typeof ZH[k] === 'string' && ZH[k] && typeof JA[k] === 'string' && JA[k]));
    { // 30/n (101e63799) — a find in the pin-rides line's own picture (marktry-rider-moved-zh-1200): the try card's time line joins its sentence
      // by the ONE join (29/n's joinSaid), so Chinese sets no space after «。»; English keeps «tells. Its continue…». Red: the join with a space
      const zhCard = (f) => !!f && !/[。！？] /.test(f.body) && /跑一轮就知道。它的继续在 19:02 发出。$/.test(f.body);
      ck(`mark proof (30/n) the try card in Chinese sets no space after «。» before its time line (${J(fZh && fZh.body)}); English keeps its space (${J(fEn && fEn.body)})`,
        zhCard(fZh) && !!fEn && /one turn tells\. Its continue goes at 7:02 PM\.$/.test(fEn.body));
      const AWS3 = fs.readFileSync(path.resolve('src/lib/account-wall-words.js'), 'utf8');
      const JOINED = "    const whole = joinSaid(t(MARK_PROOF_CARD_SENTENCES[k], params), Number.isFinite(atMs) ? t(MARK_PROOF_CARD_TIME_LINE, { time: when(atMs) }) : '');";
      const awCard = AWS3.split(JOINED).length === 2 ? await import(pathToFileURL(MPM.write('src/lib/account-wall-words.js', anchored(AWS3, JOINED, "    const whole = t(MARK_PROOF_CARD_SENTENCES[k], params) + (Number.isFinite(atMs) ? ' ' + t(MARK_PROOF_CARD_TIME_LINE, { time: when(atMs) }) : '');   /* RED: the join as it stood */", 'the card join as it stood'), 'card-join-spaced')).href) : null;
      const fZhRed = awCard ? awCard.markProofCardFacts(tries, { t: tZh, when: () => '19:02' }) : null;
      ck(`mark proof RED (30/n, the card's join as it stood): a space after «。» (${J(fZhRed && fZhRed.body)})`, !!fZhRed && /。 /.test(fZhRed.body) && !zhCard(fZhRed)); }
    const NS = await import(pathToFileURL(path.resolve('src/notification-senders.js')).href).catch(() => null);
    const NSm = NS && (NS.noticeCardView || (NS.default && NS.default.noticeCardView));
    const view = NSm ? NSm('VibeSpace', tries, { facts: (b) => AW.markProofCardFacts(b) }) : null;
    const CR = fs.readFileSync(path.resolve('src/lib/chat-renderers.js'), 'utf8');
    ck(`mark proof (r7418 (2)) the notice card shows the proof's whole sentence (noticeCardView keeps a producer's folded:false) and the renderer's facts chain reads the proof's cards (${J(view && { title: view.title, folded: view.folded })})`,
      !!view && view.folded === false && view.title.text === 'Tries Home: your reset mark' && /\|\| markProofCardFacts\(body, \{ t \}\);/.test(CR));
  }
  // 主开发 r8244 (3): WHAT A REFRESH THAT READ NOTHING SAYS TO A PERSON — the route answers every refusal with a CLOSED code, the page says
  // each code by its own sentence in the page's language (account-wall-words refreshAnswerWords), never the route's words or a code word; a
  // state that is no failure is not drawn in the error colour; an unknown code falls to one plain sentence
  { const RT = fs.readFileSync(path.resolve('src/usage-routes.js'), 'utf8');
    const handlerOf = (src) => { const a = src.indexOf("app.post('/api/usage/refresh'"); const b = a < 0 ? -1 : src.indexOf('\napp.', a + 10); return a < 0 ? '' : src.slice(a, b < 0 ? undefined : b); };
    // every refusal OBJECT of the handler (refusalAnswer's ternary too: not-probed, re-login, sign-in-unknown), not only a json({ error: literal
    const census = (src) => { const h = handlerOf(src), uncoded = [], codes = new Set();
      for (const m of h.matchAll(/\{ error:/g)) { let d = 0, end = -1; for (let k = m.index; k < Math.min(h.length, m.index + 900); k++) { const ch = h[k]; if (ch === '{') d++; else if (ch === '}') { d--; if (d === 0) { end = k; break; } } }
        const body = h.slice(m.index, end < 0 ? m.index + 900 : end + 1); const line = h.slice(0, m.index).split('\n').length;
        if (!/\bcode:/.test(body)) uncoded.push(line);
        const cm = body.match(/\bcode: ([^,}]+)/); if (cm) for (const q of cm[1].matchAll(/'([\w-]+)'/g)) codes.add(q[1]); }
      return { answers: (h.match(/\{ error:/g) || []).length, uncoded, codes: [...codes].sort() }; };
    const rc = census(RT);
    const unknownCodes = rc.codes.filter((c) => !AW.REFRESH_ANSWER_CODES.includes(c));
    ck(`refresh words (r8244 (3)) THE ROUTE: every refusal of POST /api/usage/refresh carries a closed code (${rc.answers} answers, uncoded at handler lines ${J(rc.uncoded)}); each code it names is the page's (${J(rc.codes)}; not the page's: ${J(unknownCodes)})`,
      rc.answers >= 20 && rc.uncoded.length === 0 && unknownCodes.length === 0);
    const rcRed = census(RT.replace("code: 'not-probed', el: r.el || null, ", ''));
    ck(`refresh words RED (r8244 (3)): the not-probed answer as 2.369.430 sent it (no code) is named by line (${J(rcRed.uncoded)})`, rcRed.uncoded.length === 1);
    const tZ = (D) => (k, p) => String((D && D[k]) || k).replace(/\{(\w+)\}/g, (m, x) => (p && p[x] !== undefined ? String(p[x]) : m));
    const doorStub = (c) => `DOOR ${c === 'refresh-held' ? 'held' : 'no-reader'}`;
    const RAW = 'not refreshed — not probed (unprobeable:oat-folder-no-panel: long-lived token in the account\'s folder: claude 2.1.332 prints no quota lines)';
    const said = {}; const bad = [];
    for (const code of [...AW.REFRESH_ANSWER_CODES, 'some-future-code']) for (const [lg, D] of [['en', null], ['zh', ZH], ['ja', JA]]) {
      const wd = AW.refreshAnswerWords({ error: RAW, code, ...(code === 'not-probed' ? { el: 'unprobeable:oat-folder-no-panel' } : {}) }, { t: tZ(D), name: 'Home', doorWords: doorStub });
      said[`${code}|${lg}`] = wd;
      if (!wd || !wd.text || wd.text.includes('not refreshed') || /unprobeable|oat-folder|claude 2\.1|\b(human_only|accounts_unread|not-probed|read-failed|sign-in-unknown|host-no-login|no-token|long-lived|refused-window|not-recorded|account-removed|unknown-account|unknown-host|hosts-unread|host-unreachable|host-failed|refresh-off)\b(?! token)/.test(wd.text)) bad.push(`${code}|${lg}: ${wd && wd.text}`);
      if (lg !== 'en' && !/^DOOR /.test(wd.text) && wd.text === said[`${code}|en`].text) bad.push(`${code}|${lg}: not translated`);
    }
    for (const lg of ['en', 'zh']) console.log(`    r8244 (3) ${lg}: not-probed «${said[`not-probed|${lg}`].text}» · read-failed «${said[`read-failed|${lg}`].text}» · unknown «${said[`some-future-code|${lg}`].text}»`);
    ck(`refresh words (r8244 (3)) THE PAGE: every code is said by its own sentence in en, zh and ja — no route word, no code word, an unknown code a plain sentence (${bad.length ? J(bad.slice(0, 4)) : 'none raw'}); every sentence has its zh and ja rows`,
      bad.length === 0 && said['some-future-code|en'].text === 'Home was not read now.' && AW.REFRESH_WORD_KEYS.every((k) => typeof ZH[k] === 'string' && ZH[k] && typeof JA[k] === 'string' && JA[k]));
    const checking = AW.refreshAnswerWords({ error: RAW, code: 'not-probed', el: 'unprobeable:cli-unmeasured', wall: { code: 'cli-unmeasured', cli: '2.1.335', local: { state: 'checking', typicalMin: 5 } } }, { name: 'Home' });
    const folder = said['not-probed|en'], longLived = said['long-lived|en'], failed = said['read-failed|en'], relogin = said['relogin|en'];
    ck(`refresh words (r8244 (3)) NO FAILURE, NO ERROR COLOUR: a sign-in with no reading on demand (${J(folder)}) and a new Claude Code being checked (${J(checking)}) are drawn plain; a read that failed (${J(failed && failed.type)}) and a sign-in needed (${J(relogin && relogin.door)}) in the error colour`,
      folder.type === null && longLived.type === null && !!checking && checking.type === null && /2\.1\.335/.test(checking.text) && failed.type === 'error' && relogin.type === 'error' && relogin.door === 'relogin');
    // the callers: no refresh answer's English reaches a toast; each goes through the one wording (usage-meter's read after a mark: the
    // release's rule — none after any press — and none promised where none can be asked)
    const UM = fs.readFileSync(path.resolve('src/lib/usage-meter.js'), 'utf8'), MA = fs.readFileSync(path.resolve('src/lib/manage-agents.js'), 'utf8');
    const refreshBlocks = (s) => [...s.matchAll(/\/api\/usage\/refresh/g)].map((m) => s.slice(m.index, m.index + 900)).join('\n');   // each refresh call's own block (the pool's PATCH answers keep their raw toast)
    const rawLeft = [[UM, 'usage-meter', /showToast\((?:r|rr)\.error\b|String\((?:r|rr)\.error\)|\{why\}', \{ name, why: String\(rr\.error/], [refreshBlocks(MA), 'manage-agents', /showToast\(r\.error\b|showToast\(String\(r\.error\)|r\?\.error \? String\(r\.error\)/]].filter(([s, , rx]) => rx.test(s)).map(([, n]) => n);
    ck(`refresh words (r8244 (3)) THE FIVE CALLERS (usage-meter's two, manage-agents' three) say the answer through refreshAnswerWords — no route English left in a toast (${J(rawLeft)})`,
      rawLeft.length === 0 && (UM.match(/refreshAnswerWords\(/g) || []).length >= 2 && (MA.match(/refreshAnswerWords\(/g) || []).length >= 3 && /const onDemand = !\/\^unprobeable:\//.test(UM) && /if \(claimAnswerAsksRead\(r\) && onDemand\)/.test(UM)); }
  // 主开发 r8033: THE PICTURES' OWN SETUP, run here too (its fast twin, r7403): scripts/lib/mark-proof-scenes.mjs makes the scenes
  // test-pool-mark-proof-chrome draws, from the same real modules — a setup that stops forming is red here first. The button, the dialog's
  // try row and the typed card are superseded (r8865: the press itself continues every stopped conversation); the second press and the
  // riders stay
  { let SC = null;
    try { const { markProofScenes } = await import('./lib/mark-proof-scenes.mjs'); SC = await markProofScenes({ repo: path.resolve('.'), root: path.join(scr, 'scenes') }); } catch (e) { SC = { error: String((e && e.message) || e).slice(0, 200) }; }
    if (!SC || !SC.skip) ck(`mark proof (r8033, the pictures' setup — test-pool-mark-proof-chrome's fast twin): the second press after a start held the mark promises nothing (${J(SC && SC.second && SC.second.reply)}) and the next start goes to ${J(SC && SC.second && SC.second.next)}; the riders' press (${J(SC && SC.riders && SC.riders.reply)}) moved ${J(SC && SC.riders && SC.riders.went)}${SC && SC.error ? ` — the setup threw: ${SC.error}` : ''}`,
      !!SC && !SC.error && !!SC.second && SC.second.first === 'Home' && SC.second.bound && !!SC.second.reply && SC.second.reply.code === 'nobody' && SC.second.next !== 'Home'
      && !!SC.riders && !!SC.riders.reply && SC.riders.reply.code === 'moved' && Array.isArray(SC.riders.went) && SC.riders.went.length === 1 && SC.riders.stayed === 19); }
  }
  if (!runsTable) console.log('  · the row\'s sentences, THE TABLE and every block behind it run in the fast part twin test-pool-mark-proof-table');
  for (const r of copiesCensus(MPM.files, MPM.dir, path.resolve('.'), { minCopies: POOL_MARK_PROOF_AXIS ? 109 : POOL_MARK_PROOF_TABLE ? 22 : 42, label: 'mark proof: ' })) ck(r.name, r.pass);
}

print(fail ? `${fail} FAILED (${pass} passed)` : `ALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
