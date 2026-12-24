#!/usr/bin/env node
// test-billing-slot-differential — B-87fd (3), THE CENSUS's PART (b) FOR THE SPEND STAGE (主开发 r5792), lane bl-accounts. Tests only.
// scripts/test-billing-slot-parity.mjs (a) declares every call of a billing resolver as a ROW (resolver, file, enclosing function,
// stage). THIS suite is its (b) for the stage that spends: seeded transition histories through the REAL AccountManager and the
// REAL pool engine; at each scene's instant every resolver the spend stage's rows name is asked which member the conversation bills,
// and set against THE ONE ANSWER over the transition record — src/slot-transitions.js slotAt(conversation, now, { poolId }).
// It PRINTS every disagreement by row, with the scene that parts them: which member each side names, and what a person would be
// charged or shown wrongly. No spend file is opened (r5792 (1)); spend-guard.js's own rows are read like the others (r5792 (3)).
// A row is one of:
//   RUN      its resolver is run on the scene's live conversation (the call the row makes);
//   DERIVED  its answer IS another resolver's (a wiring line, pinned below by its own text) — it carries that resolver's verdict;
//   DEFAULT  it asks the pool's default or a NEW start (no conversation): set against slotAt with no conversation;
//   HANDED   its site hands a key or a constructed payer, never the live conversation: printed, judged where the question is the default.
// A RUN or DERIVED row that agrees in every scene is a GUARD: red the day it parts. Each KNOWN disagreement is listed by name in
// OWED below, with its scene and its words: the measured partings must EQUAL that list — a new parting is red by name, and a cured
// one is red until its line leaves the list (the cures follow one by one, worst for a person first, r5792 (2)).
// RED CONTROL: an engine copy whose sessionBillingMember answers the pool's default for every conversation parts where a
// conversation has its own link — the differential reads it as partings OWED does not list.
// Every account and token is made up; each scene is a temp folder of its own; nothing is spawned.
import { scratchDir, anchored, landedFile, placedWriter } from './scratch.mjs';   // FIRST of the lib imports (B-ba47): the suite runs on a temp home of its own
import { askedCopy } from './lib/ledger-asked.mjs';   // B-574d (r16329): a start books no turn ahead — the guards of this suite were asked once already (a red copy's too: askedCopy)
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0, fail = 0;
const ck = (n, c, detail) => { if (typeof c !== 'boolean') throw new TypeError(`ck() was handed a ${typeof c} as its condition: ${n}`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + (detail === undefined ? '' : ' — ' + String(typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 600))); } };
const quiet = async (fn) => { const o = console.log, w = console.warn, e = console.error; console.log = () => { }; console.warn = () => { }; console.error = () => { }; try { return await fn(); } finally { console.log = o; console.warn = w; console.error = e; } };
const tick = () => new Promise((r) => setTimeout(r, 3));   // rows of one scene on distinct milliseconds (the ledger orders by `at`)
/** B-574d (主开发 r15071): a move's row that is NOT WRITTEN — its line cannot be handed to the ledger's queue (a write the storage refuses is no such thing: its line stays queued and its row in the record) → fn's answer */
const notHandedOn = (st, fn) => { const q = st._st.q, was = q.append; q.append = () => { throw Object.assign(new Error('the line was not handed on'), { code: 'EIO' }); }; try { return fn(); } finally { q.append = was; } };
/** a ledger with no row in it: what was queued lands first, then the file is emptied behind it */
const noRows = (st) => { fs.writeFileSync(landedFile(st.file), ''); st._st.q.changed(); st._cache = null; };
const CREDS = (id) => JSON.stringify({ claudeAiOauth: { accessToken: ['tok', id].join('-'), refreshToken: ['r', id].join('-'), expiresAt: Date.now() + 36e5, refreshTokenExpiresAt: Date.now() + 30 * 86400e3, subscriptionType: 'max' } });
const ENG_REL = 'src/server/usage-pool-engine.js';
const engText = fs.readFileSync(path.join(REPO, ENG_REL), 'utf8');
const serverText = fs.readFileSync(path.join(REPO, 'server.js'), 'utf8');
const wakeText = fs.readFileSync(path.join(REPO, 'src/server/delivery-wake.js'), 'utf8');
const arText = fs.readFileSync(path.join(REPO, 'src/server/auto-resume.js'), 'utf8');
const parityText = fs.readFileSync(path.join(REPO, 'scripts/test-billing-slot-parity.mjs'), 'utf8');
const { AccountManager } = require(path.join(REPO, 'src/accounts.js'));
const { waitEverySave } = require('./lib/accounts-landed.cjs');   // B-574d unit 1 (a): accounts.json is the store writer's — each save waited for (the suite's thread): a second manager over a world's folder (a hub restart) reads what the first one wrote
waitEverySave(AccountManager);
const { ClaudeCodeAdapter } = require(path.join(REPO, 'src/adapters/claude-code.js'));
const M = mutantCopies('billing-slot-differential', REPO);
// THE ENGINE AS IT IS, with three of its own functions handed out (their text untouched): the resolvers its export list does not carry
const EXPORTS_AT = '    noMemberOf: noMemberNow, sessionBillingMember, wallKeyFor';
const withExports = (src) => anchored(src, EXPORTS_AT, '    liveQuotaKeyFor, poolMemberOfSessionFor, _wallScope, wallAttributionFor, resolveUsageKey, linkMemberOf, servedMemberOf, poolDefaultOf, wallSlotFor, noMemberOf: noMemberNow, sessionBillingMember, wallKeyFor', 'the engine\'s export list');
const engX = M.load(ENG_REL, withExports(engText), 'exports');

// ── THE ROWS: the spend stage of the parity census, read from its own table (never retyped here) ──
const ROWS = [];
for (const m of parityText.matchAll(/^ {2}\['([^']+)', '([^']+)', '([^']+)', '([a-z]+)', (\d+)\]/gm)) if (m[4] === 'spend') ROWS.push({ resolver: m[1], file: m[2], fn: m[3], n: Number(m[5]) });
ck(`the spend stage's rows are read from test-billing-slot-parity's ROWS (${ROWS.length})`, ROWS.length >= 40, ROWS.length);

// ── THE WORLD: one pool P of two members A and B (A its default), the real accounts and engine over a temp data folder ──
let worlds = 0;
function world({ backend = 'claude', hot = true, AMC = AccountManager, answerThrows = false, device = null, over = null } = {}) {   // device: a stand-in for this machine's agent; over: another world's folder, opened again (a hub's next start)
  const sessions = new Map();
  const root = over ? over.root : path.join(scratchDir('billing-slot-differential'), 'w' + (++worlds)), dataDir = path.join(root, 'data'), cacheDir = path.join(dataDir, 'usage-cache');   // scratchDir answers ONE folder a process: each world its own under it
  if (backend === 'codex') process.env.CODEX_HOME = path.join(root, 'shared-codex');   // the codex seeder's shared home: the scratch one, never a real ~/.codex
  fs.mkdirSync(dataDir, { recursive: true });
  const am = new AMC({ dataDir });
  const mk = (tag) => {
    if (backend === 'codex') { const { id } = am.createCodexSubscription({ name: 'cx-' + tag }); fs.writeFileSync(path.join(am.codexSubDir(id), 'auth.json'), JSON.stringify({ auth_mode: 'chatgpt', tokens: { access_token: ['tok', tag].join('-') } })); return id; }
    const id = am.createSubscription({ name: 'acct-' + tag }).id; fs.writeFileSync(path.join(am.subDir(id), '.credentials.json'), CREDS(id), { mode: 0o600 }); return id;
  };
  const id = over ? over.id : { A: mk('a'), B: mk('b') };
  const P = over ? over.P : am.createPool({ name: 'pool-diff', backend, members: [id.A, id.B] }).id;
  if (!over) { am.setPoolTarget(P, id.A); am.updatePool(P, backend === 'codex' ? { auto: true } : { auto: true, hot }); }   // a codex pool is cold by its harness
  fs.mkdirSync(cacheDir, { recursive: true });
  const app = { get() { }, post() { }, put() { }, delete() { }, use() { }, locals: {} };
  const autoResume = { armIfEnabled() { return true; }, noteFireOutcome() { }, noteRecovered() { }, noteNoPoolTarget() { }, statusFor: () => null };
  return (E = engX) => {
    const eng = E.create({
      app, rootDir: root, USAGE_CACHE_DIR: cacheDir, activeSessions: sessions, wss: { clients: new Set() }, WS_OPEN: 1, broadcastToSession() { },
      serverNotice() { }, serverSetting: () => undefined, getAccounts: () => am,
      getHosts: () => ({ device: async () => device || { poolOrders: async () => { }, ackPoolOrdersLog() { } } }),
      getUsageHistory: () => ({ _cost: () => 0, ingestRemoteEvents() { } }), recordUsageAttribution() { }, adapterRegistry: { get: () => ClaudeCodeAdapter },
      getAutoResume: () => autoResume, getQuotaProbe: () => null, getSessionMetaStore: () => null,
      // B-87fd (3) the readings stage (主开发 r9206): THE HUB's WIRING, as server.js hands it — the cost writer's one answer over this world's stores
      memberAnswerFor: answerThrows ? () => { throw new Error('a stand-in for a wire that throws'); } : (s0, o0) => require(path.join(REPO, 'src/server/usage-attribution.js')).create({ activeSessions: sessions, accounts: am, usageHistory: { recordAttribution() { } } }).memberAnswerFor(s0, o0),
    });
    const name = (x) => (x === P ? 'the pool P' : x === id.A ? 'A' : x === id.B ? 'B' : x == null ? 'nobody' : String(x));
    return { am, eng, P, id, backend, sessions, name, root, dataDir, app };   // app: the engine's own slot record (app.locals.slotTransitions), for r12966 (2)
  };
}
const conv = (w, sid, extra = {}) => ({ backend: w.backend, mode: 'chat', host: null, _webuiId: sid, _accountId: w.P, pty: { write() { } }, name: sid, createdAt: Date.now(), ...extra });

// ── THE SCENES: each a history written through the accounts' own writers (so the ledger records what they record) ──
const SCENES = [
  { key: 'H1', what: 'a hot Claude pool: the conversation\'s own link A, then moved to B', make: async (W) => { const w = W(); const sid = 'sess-diff-h1'; w.am.ensureSessionPoolLink(w.P, sid, w.id.A, { why: 'spawn' }); await tick(); w.am.ensureSessionPoolLink(w.P, sid, w.id.B, { why: 'auto-switch' }); return { w, s: conv(w, sid) }; }, W: (AMC) => world({ hot: true, AMC }) },
  { key: 'H2', what: 'a COLD Claude pool, the same moves (its process reads the link: nothing is held)', make: async (W) => { const w = W(); const sid = 'sess-diff-h2'; w.am.ensureSessionPoolLink(w.P, sid, w.id.A, { why: 'spawn' }); await tick(); w.am.ensureSessionPoolLink(w.P, sid, w.id.B, { why: 'auto-switch' }); return { w, s: conv(w, sid) }; }, W: (AMC) => world({ hot: false, AMC }) },
  { key: 'H3', what: 'a Claude conversation with no link of its own: the pool\'s default moved A → B', make: async (W) => { const w = W(); const sid = 'sess-diff-h3'; const s = conv(w, sid); await tick(); w.am.setPoolTarget(w.P, w.id.B); return { w, s }; }, W: (AMC) => world({ AMC }) },
  { key: 'H4', what: 'a Claude conversation pinned to B while the default stays A', make: async (W) => { const w = W(); const sid = 'sess-diff-h4'; await tick(); w.am.ensureSessionPoolLink(w.P, sid, w.id.B, { why: 'pin' }); return { w, s: conv(w, sid) }; }, W: (AMC) => world({ AMC }) },
  { key: 'H5', what: 'a Claude conversation moved twice, A → B → A', make: async (W) => { const w = W(); const sid = 'sess-diff-h5'; w.am.ensureSessionPoolLink(w.P, sid, w.id.A, { why: 'spawn' }); await tick(); w.am.ensureSessionPoolLink(w.P, sid, w.id.B, { why: 'auto-switch' }); await tick(); w.am.ensureSessionPoolLink(w.P, sid, w.id.A, { why: 'auto-switch' }); return { w, s: conv(w, sid) }; }, W: (AMC) => world({ AMC }) },
  { key: 'H6', what: 'a Claude conversation left UNPLACED: its link gone, then the removal\'s one writer (the mark and the ledger\'s unplaced row), the state a member removal leaves when no member of its provider can take it', make: async (W) => {
    const w = W(); const sid = 'sess-diff-h6'; w.am.ensureSessionPoolLink(w.P, sid, w.id.A, { why: 'spawn' }); await tick();
    w.am._takeLink(w.P, sid, w.am.sessionPoolLinkPath(w.P, sid)); const rec = w.am._state.accounts.find((x) => x.id === w.P); w.am._unplace(rec, sid, w.id.A, null); w.am._save();
    return { w, s: conv(w, sid) }; }, W: (AMC) => world({ AMC }) },
  { key: 'H7', what: 'a Codex pool (no per-conversation link): the process stamped on A at its spawn and its held row written by the one writer (as ws-create does), then the default moved A → B', make: async (W) => { const w = W(); const sid = 'sess-diff-h7'; const s = conv(w, sid, { _heldPoolMember: w.id.A, _heldPoolOrigin: 'stamp' }); w.am.noteHeldStart(w.P, sid, w.id.A); await tick(); w.am.setPoolTarget(w.P, w.id.B); return { w, s }; }, W: (AMC) => world({ backend: 'codex', AMC }) },
  { key: 'H8', what: 'a Codex pool, a process with no stamp started while A was the default, then the default moved A → B (the ledger names its start; the engine\'s memo writes its held row at the first answer)', make: async (W) => { const w = W(); const sid = 'sess-diff-h8'; const s = conv(w, sid); await tick(); w.am.setPoolTarget(w.P, w.id.B); return { w, s }; }, W: (AMC) => world({ backend: 'codex', AMC }) },
];

// ── THE RESOLVERS: how each is asked for the member a conversation bills (RUN), or whose answer it carries (DERIVED) ──
const ABSTAIN = Symbol('abstains');
const RUN = {
  sessionBillingMember: (w, s) => (w.eng.sessionBillingMember(s, w.P) || {}).id ?? null,
  fireIdentityFor: (w, s) => (w.eng.fireIdentityFor(s) || {}).key ?? null,
  creditIdentityFor: (w, s) => (w.eng.creditIdentityFor(s) || {}).key ?? null,
  heldPoolMemberFor: (w, s) => w.eng.heldPoolMemberFor(s, w.P) || ABSTAIN,   // it names a member only when the process holds one
  liveQuotaKeyFor: (w, s) => w.eng.liveQuotaKeyFor(s) ?? null,
  poolMemberOfSessionFor: (w, s) => (w.eng.poolMemberOfSessionFor(s, w.P) || {}).id ?? null,
  _wallScope: (w, s) => { const k = w.eng._wallScope(s); return k === w.P ? ABSTAIN : k ?? null; },   // a pool's walls are scoped to the pool's own id, by design
  'spendGuard.authorize': (w, s) => ((w.eng.spendGuard.authorize({ reason: 'auto-resume', session: s, hold: false }) || {}).identity || {}).key ?? null,
  authorizeSpendBatch: (w, s) => { const v = w.eng.spendGuard.authorizeBatch({ reason: 'auto-resume', items: [{ session: s, sessionId: s._webuiId, sessionName: s.name }] }) || {}; const it = (v.holds && v.holds[0]) || (v.skipped && v.skipped[0]) || v; return (it.identity || {}).key ?? null; },
  resetCreditOffer: (w, s) => { const o = w.eng.resetCreditOffer(s); return o ? o.accountKey ?? null : ABSTAIN; },   // it offers only where a stored credit can be spent
};
RUN.authorizeSpend = RUN['spendGuard.authorize'];                      // server.js hands the guard's own authorize as authorizeSpend (pinned below)
RUN['identityFor@src/server/spend-guard.js'] = RUN['spendGuard.authorize'];   // the guard's verdict carries identityFor's answer (no hint here)
const DERIVED = {   // the row's answer IS that resolver's: its wiring, by its own text
  'identityFor@src/server/auto-resume.js': { from: 'fireIdentityFor', pin: [arText, 'const r = fireIdentity ? fireIdentity(id, session) : null;', 'auto-resume\'s identityFor asks its fireIdentity dep'], pin2: [serverText, 'fireIdentity: (id, s) => { try { return fireIdentityFor(s); } catch { return null; } }', 'server.js wires that dep to the engine\'s fireIdentityFor'] },
  stoppedPlan: { from: 'fireIdentityFor', pin: [arText, 'plan.eligible = plan.eligible.map((e) => ({ ...e, identity: byId.get(e.id) ? byId.get(e.id).identity : null }));', 'stoppedPlan carries its rows\' identity'], pin2: [arText, 'const r = fireIdentity ? fireIdentity(id, session) : null;', 'the rows\' identity is auto-resume\'s identityFor'] },
  writeResetCredit: { from: 'creditIdentityFor', pin: [engText, '  key = key || creditIdentityFor(session).key;\n', 'writeResetCredit spends on the key it is handed, else creditIdentityFor\'s'], pin2: [engText, 'const key = creditIdentityFor(session).key; // the member this process HOLDS (r2)', 'the rung\'s offer names creditIdentityFor\'s key'] },
};
const DEFAULT = {   // no conversation: the pool's default, or where a NEW start lands
  poolCurrent: (w) => w.am.poolCurrent(w.P),
  resetCreditPreview: (w) => (w.eng.resetCreditPreview(w.P) || {}).key ?? null,
  resolveForSpawn: (w) => {   // a Claude start names its member (poolTarget); a codex pool's start names it through the folder its env points at (the pool's own link)
    const r = w.am.resolveForSpawn(w.P, w.backend, { sessionKey: 'sess-diff-new-' + w.backend }) || {};
    if (r.poolTarget || r.pinnedMember) return r.poolTarget || r.pinnedMember;
    for (const v of Object.values(r.localEnv || {})) { try { const id = path.basename(fs.realpathSync(String(v))); if (w.am.get(id)) return id; } catch { } }
    return null;
  },
};
const HANDED = {   // the row's site hands something other than the live conversation (resolver|file|fn), with what it hands
  'spendGuard.authorize|src/server/delivery-wake.js|askGuard': 'an ENDED conversation\'s reopen: the payer it builds names the account and no conversation (webuiId null) — so it is the pool\'s default',
  'spendGuard.authorize|src/server/conversation-ops.js|openConversation': 'an automation key\'s NEW conversation: no account and no conversation yet',
  'poolCurrentFor|src/server/usage-pool-engine.js|payerAnswers': 'B-b189: the place a refusal waits for (a conversation of a pool, or the pool\'s default), asked whether its link names a member again',
  // the restart form's cold restart (主开发 r6708 / r6721): its identity is WHERE THE RESTART LANDS at that moment — the move's own target, else
  // the conversation's live link (none for an unplaced conversation: nothing is handed); wallKeyFor is asked of a stand-in naming that member
  'linkMemberOf|src/server/usage-pool-engine.js|sendColdRestart': 'the restart\'s landing: the move\'s own target, else the link a cold restart reads (a restarted process reads its link)',
  'wallKeyFor|src/server/usage-pool-engine.js|sendColdRestart': 'asked of a stand-in session naming where the restart lands: the identity the guard judges the restart under',
  'linkMemberOf|src/server/usage-pool-engine.js|hubStart': 'the hub road\'s landing, as the page road\'s: the move\'s target, else the link a cold restart reads',
  'wallKeyFor|src/server/usage-pool-engine.js|hubStart': 'asked of a stand-in session naming where the hub\'s restart lands',
  'pinLands|src/server/usage-pool-engine.js|sendColdRestart': 'B-3fc9: a plain restart\'s landing where a person pinned its conversation: the pin (its own suite, test-pool-restart-pin, asks it scene by scene)',
  'besidePin|src/server/usage-pool-engine.js|sendColdRestart': 'B-3fc9: …and where the guard refuses the pin: the member the pool put the conversation on',
  'pinLands|src/server/usage-pool-engine.js|hubStart': 'the hub road\'s landing, as the page road\'s: the pin',
  'besidePin|src/server/usage-pool-engine.js|hubStart': 'the hub road\'s, as the page road\'s: the member the pool put it on',
  // B-4373 step 2 (r13915): a member-bound pool's OWN move at a limit (no link: the conversation runs on a real account) — the guard
  // counts the move on the account it LANDS on, so wallKeyFor is asked of a stand-in naming that account
  'wallKeyFor|src/server/usage-pool-engine.js|boundMoveByPool': 'asked of a stand-in session naming the account the pool\'s own move lands on (a member-bound pool has no link)',
  // B-4373 the move a hub stop cut (r14145): the start's road notes the cut move on the account its holder row says it LANDED on
  'wallKeyFor|src/server/usage-pool-engine.js|resumeCutMoves': 'asked of a stand-in session naming the account the cut move landed on (its holder row\'s `to`, no live conversation: the hub just started)',
  // r14190 (B) 2: an earlier move's note still owed, noted on the account that move LANDED on (its field's restartOn) before a later move
  'wallKeyFor|src/server/usage-pool-engine.js|notePriorField': 'asked of a stand-in session naming the account the earlier move landed on (its holder row field\'s restartOn; the session that move ended)',
  'spendGuard.authorize|src/server/usage-pool-engine.js|writeResetCreditViaHelper': 'the reset helper\'s own login, handed as the identity (no conversation)',
  'writeCodexReading|src/server/usage-pool-engine.js|writeResetCreditViaHelper': 'the reset helper\'s reading, filed under the login it ran on (no conversation)',
};
const kindOf = (r) => (HANDED[`${r.resolver}|${r.file}|${r.fn}`] ? 'HANDED' : RUN[r.resolver] ? 'RUN' : DERIVED[r.resolver] ? 'DERIVED' : DEFAULT[r.resolver] ? 'DEFAULT' : null);
for (const r of ROWS) ck(`row ${r.resolver} | ${r.file} | ${r.fn}: it has a kind here (${kindOf(r) || 'NONE'})`, kindOf(r) !== null);
for (const [n, d] of Object.entries(DERIVED)) for (const [text, line, what] of [d.pin, d.pin2]) ck(`DERIVED ${n} → ${d.from}: ${what} (its own text)`, text.includes(line));
ck('RUN authorizeSpend: server.js hands the guard\'s own authorize (its own text)', serverText.includes('authorizeSpend: (req) => spendGuard.authorize(req)'));
ck('HANDED delivery-wake: its payer names the account and no conversation (its own text)', wakeText.includes("return { _accountId: accountId, accountId, host: (meta && meta.host) || null, backend: backend || 'claude', webuiId: null, ended: true };"));

// ── THE KNOWN DISAGREEMENTS (the reading of this commit): resolver|scene → what a person is charged or shown wrongly ──
// H6 (an unplaced conversation) owes nothing since B-87fd (3) (A) (主开发 r6417 / r6434): one answer, «no member».
const OWED = {};
// H7 / H8 (a Codex process that holds its login) owe nothing since B-87fd (3) (B) (主开发 r6417 / r6418): the record carries the hold.
const HELD_PARTS = ['sessionBillingMember', 'fireIdentityFor', 'creditIdentityFor', 'heldPoolMemberFor', 'liveQuotaKeyFor', 'poolMemberOfSessionFor', 'spendGuard.authorize', 'authorizeSpend', 'identityFor@src/server/spend-guard.js', 'authorizeSpendBatch', 'identityFor@src/server/auto-resume.js', 'stoppedPlan', 'writeResetCredit'];

// ── THE MEASURE: every scene, every resolver, against the one answer ──
async function measure(E = engX, AMC = AccountManager) {
  const out = { one: {}, dflt: {}, ans: {}, rows: {} };
  for (const sc of SCENES) {
    const { w, s } = await sc.make(() => sc.W(AMC)(E));
    const ans = {};
    await quiet(async () => {
      for (const [n, f] of Object.entries(RUN)) { try { ans[n] = await f(w, s); } catch (e) { ans[n] = 'THREW ' + (e && e.message); } }
      for (const [n, d] of Object.entries(DERIVED)) ans[n] = ans[d.from];
      for (const [n, f] of Object.entries(DEFAULT)) { try { ans['DEFAULT:' + n] = await f(w); } catch (e) { ans['DEFAULT:' + n] = 'THREW ' + (e && e.message); } }
      try { ans['HANDED:payer'] = (w.eng.fireIdentityFor({ _accountId: w.P, accountId: w.P, host: null, backend: w.backend, webuiId: null, ended: true }) || {}).key ?? null; } catch (e) { ans['HANDED:payer'] = 'THREW ' + (e && e.message); }
    });
    await tick();   // the record at the instant the resolvers answered: the engine's memo writes a held row a turn after its first answer (r6418)
    const now = Date.now();
    const one = w.am.slotTransitions.slotAt(s._webuiId, now, { poolId: w.P });
    const dflt = w.am.slotTransitions.slotAt(null, now, { poolId: w.P });
    out.one[sc.key] = { id: one ? one.id : null, scope: one ? one.scope : null, name: w.name(one ? one.id : null), why: one ? one.why : null };
    out.dflt[sc.key] = { id: dflt ? dflt.id : null, name: w.name(dflt ? dflt.id : null) };
    out.ans[sc.key] = { ans, name: w.name };
  }
  for (const r of ROWS) {
    const k = kindOf(r), per = {};
    for (const sc of SCENES) {
      const { ans, name } = out.ans[sc.key], one = out.one[sc.key], dflt = out.dflt[sc.key];
      if (k === 'RUN' || k === 'DERIVED') { const a = ans[r.resolver]; per[sc.key] = a === ABSTAIN ? { v: 'abstains' } : { v: a === one.id ? 'agrees' : 'PARTS', got: name(a), one: one.name }; }
      else if (k === 'DEFAULT') { const a = ans['DEFAULT:' + r.resolver]; per[sc.key] = { v: a === dflt.id ? 'agrees' : 'PARTS', got: name(a), one: dflt.name, q: 'default' }; }
      else per[sc.key] = { v: 'handed', got: r.resolver === 'spendGuard.authorize' && /delivery-wake/.test(r.file) ? name(ans['HANDED:payer']) : null, one: one.name };
    }
    out.rows[`${r.resolver}|${r.file}|${r.fn}`] = { r, k, per };
  }
  return out;
}
const partsOf = (out) => { const s = new Set(); for (const { r, k, per } of Object.values(out.rows)) if (k === 'RUN' || k === 'DERIVED' || k === 'DEFAULT') for (const [sc, x] of Object.entries(per)) if (x.v === 'PARTS') s.add(`${k === 'DEFAULT' ? 'DEFAULT:' : ''}${r.resolver}|${sc}`); return s; };

const OUT = await measure();
console.log('THE ONE ANSWER (slotAt over the transition record) at each scene\'s instant, and the pool\'s default:');
for (const sc of SCENES) console.log(`  ${sc.key}  ${sc.what}\n        one answer → ${OUT.one[sc.key].name} (${OUT.one[sc.key].scope || 'no row'}) · default → ${OUT.dflt[sc.key].name}`);
console.log('THE READING, row by row (scenes H1…H8: = agrees · ✗ parts · – abstains · h handed):');
for (const { r, k, per } of Object.values(OUT.rows)) console.log(`  ${k.padEnd(7)} ${SCENES.map((sc) => ({ agrees: '=', PARTS: '✗', abstains: '–', handed: 'h' })[per[sc.key].v]).join('')}  ${r.resolver} | ${r.file} | ${r.fn}`);
console.log('THE DISAGREEMENTS, by row, each with its scene:');
for (const { r, k, per } of Object.values(OUT.rows)) for (const sc of SCENES) { const x = per[sc.key]; if (x.v !== 'PARTS') continue; console.log(`  ✗ ${r.resolver} | ${r.file} | ${r.fn} — ${sc.key} (${sc.what}): it names ${x.got}, the ${x.q === 'default' ? 'default' : 'one answer'} ${x.one}. ${OWED[`${r.resolver}|${sc.key}`] || 'NOT IN OWED: a new parting'}`); }
console.log('THE HANDED rows (not the live conversation — printed, not judged):');
for (const { r, k, per } of Object.values(OUT.rows)) if (k === 'HANDED') console.log(`  h ${r.resolver} | ${r.file} | ${r.fn}: ${HANDED[`${r.resolver}|${r.file}|${r.fn}`]}${per.H4.got ? ` — e.g. H4: the payer names ${per.H4.got}, the conversation's one answer ${per.H4.one}` : ''}`);

// ── THE CHECKS ──
const measured = partsOf(OUT), owed = new Set(Object.keys(OWED));
for (const p of [...measured].sort()) ck(`parting ${p}: listed in OWED (a known disagreement, its words printed above)`, owed.has(p));
for (const p of [...owed].sort()) ck(`OWED ${p}: still parts (a cured row leaves this list in its own commit)`, measured.has(p));
for (const { r, k, per } of Object.values(OUT.rows)) if (k !== 'HANDED') { const agreeAll = Object.values(per).every((x) => x.v !== 'PARTS'); if (agreeAll) ck(`GUARD ${k} ${r.resolver} | ${r.file} | ${r.fn}: agrees with the ${k === 'DEFAULT' ? 'default' : 'one answer'} (or abstains by its rule) in every scene`, true); }
const threw = Object.entries(OUT.ans).flatMap(([sc, { ans }]) => Object.entries(ans).filter(([, v]) => typeof v === 'string' && v.startsWith('THREW ')).map(([n, v]) => `${sc} ${n}: ${v}`));
ck('no resolver threw in any scene', threw.length === 0, threw);
ck('the scenes are what they say: H1/H2/H4/H5 a conversation row, H3 the default (no row of its own), H6 its UNPLACED row (no member), H7/H8 the HELD row (held-start / held-ledger)', ['H1', 'H2', 'H4', 'H5', 'H6'].every((k) => OUT.one[k].scope === 'session') && OUT.one.H6.id === null && OUT.one.H6.why === 'unplaced' && OUT.one.H3.scope === 'default' && OUT.one.H7.scope === 'session' && OUT.one.H7.why === 'held-start' && OUT.one.H8.scope === 'session' && OUT.one.H8.why === 'held-ledger', OUT.one);
ck('H7/H8: the record names A, the member the process holds — the held-aware resolver says the same (no resolver\'s answer moved: A, as before r6418)', OUT.one.H7.name === 'A' && OUT.one.H8.name === 'A' && OUT.ans.H7.ans.heldPoolMemberFor === OUT.ans.H7.ans.sessionBillingMember && OUT.ans.H7.name(OUT.ans.H7.ans.sessionBillingMember) === 'A' && OUT.ans.H8.name(OUT.ans.H8.ans.sessionBillingMember) === 'A');

// RED CONTROL: the default for every conversation — the differential reads the partings OWED does not list
{ const SBM = '  try { linkedId = accounts.poolCurrentFor(poolId, session?._webuiId || null, { told }) || null; }';
  const mut = M.load(ENG_REL, withExports(anchored(engText, SBM, '  try { linkedId = accounts.poolCurrent(poolId, { told }) || null; }', 'sessionBillingMember asks the default')), 'sbm-default');
  const red = partsOf(await measure(mut)), extra = [...red].filter((p) => !owed.has(p));
  ck(`RED CONTROL: a sessionBillingMember that answers the pool's default for every conversation parts where a conversation has its own link — partings OWED does not list (${extra.slice(0, 6).join(', ')})`, extra.includes('sessionBillingMember|H1') && extra.includes('sessionBillingMember|H4') && extra.includes('fireIdentityFor|H4') && extra.includes('spendGuard.authorize|H4'), extra); }

// ── (B) THE RECORD CARRIES THE HOLD (B-87fd (3) (B), 主开发 r6417 / r6418): its red in the census, then its legs, each with its red ──
console.log('(B) THE RECORD CARRIES THE HOLD (主开发 r6417 / r6418): the census\'s red, then the legs');
const accText = fs.readFileSync(path.join(REPO, 'src/accounts.js'), 'utf8');
const wsText = fs.readFileSync(path.join(REPO, 'src/ws-create.js'), 'utf8');
const { LEDGER_HELD } = require(path.join(REPO, 'src/slot-transitions.js'));
const amCopy = (from, to, what, tag) => waitEverySave(M.load('src/accounts.js', anchored(accText, from, to, what), tag).AccountManager);   // a copy's class is patched by its own call
ck('(B) ws-create writes the held start\'s row by the one writer, a turn after the create, at the line the conversation takes its id (its own text)',
  wsText.includes("if (session._heldPoolMember && session._accountId && accounts && typeof accounts.noteHeldStart === 'function') { const held = [session._accountId, id, session._heldPoolMember, { why: spawnAccount && spawnAccount.pinnedMember && spawnAccount.pinnedMember === session._heldPoolMember ? 'held-pin' : 'held-start' }]; setImmediate(() => { try { accounts.noteHeldStart(...held); } catch { } }); }") && wsText.indexOf('          session._webuiId = id;\n') > 0 && wsText.indexOf('          session._webuiId = id;\n') < wsText.indexOf('accounts.noteHeldStart(...held)'));
ck('(B) the engine\'s ledger memo writes held-ledger once, a turn after its first answer (its own text)', engText.includes("const heldRow = [pid, session._webuiId, r.id, { why: 'held-ledger', since: Number(session.createdAt) || 0 }];") && engText.includes('setImmediate(() => { try { accounts.noteHeldStart(...heldRow); } catch { } });'));
{ const NHS = "  noteHeldStart(poolId, sessKey, memberId, { why = 'held-start', since = 0 } = {}) {\n    try {\n";
  const AMnoWrite = amCopy(NHS, NHS.replace('    try {\n', '    return null;   // the old form: the record is told nothing\n    try {\n'), 'the held-start writer writes nothing', 'held-unwritten');
  const back = [...partsOf(await measure(engX, AMnoWrite))].filter((p) => !owed.has(p));
  ck(`RED CONTROL (B): an accounts copy whose held-start writer writes nothing — the Codex partings come back (H7 ${back.filter((p) => p.endsWith('|H7')).length}, H8 ${back.filter((p) => p.endsWith('|H8')).length} resolvers)`, HELD_PARTS.every((r) => back.includes(`${r}|H7`) && back.includes(`${r}|H8`)), back); }
const AMany = amCopy('      if (!r || r.at < start) break;\n', '      if (!r) break;\n', 'the reader takes any held row', 'held-any-row');
const AMrecWins = amCopy('    if (recId && (!stamp || stamp === recId)) return', '    if (recId) return', 'the record wins over the stamp', 'held-record-wins');
const AMthrows = amCopy('    try { rows = this.slotTransitions.all(); } catch (e) { if (isLedgerHeld(e)) return null; return null; }', '    rows = this.slotTransitions.all();', 'a held-row read that throws', 'held-read-throws');
const AMnoRead = amCopy("    const rec = session._heldPoolOrigin === 'no-start' ? null : this._heldRowOf(poolId, key, Number(session.createdAt) || 0, { row: true }), recId = rec ? rec.to : null;\n", '    const rec = null, recId = null;   // the old form: the record is not read\n', 'the reader without the record', 'held-no-read');
const cx = (AMC = AccountManager) => world({ backend: 'codex', AMC })(engX);
const now0 = (w, row) => Math.max(Date.now(), (row && Number(row.at) || 0) + 1);   // a start strictly after a row, by the row's own time
const firstRowAt = (w) => { const r = w.am.slotTransitions.all(); return r.length ? r[0].at : Date.now(); };
{ // a restart's new process after an old row; the row carries ids only
  const run = async (AMC) => { const w = cx(AMC), sid = 'sess-b-l1';
    const row = w.am.noteHeldStart(w.P, sid, w.id.A); await tick();   // process 1 held A
    w.am.setPoolTarget(w.P, w.id.B); await tick();                    // the default moved
    const s2 = conv(w, sid, { createdAt: now0(w, row) }); await tick(); // process 2 of the same conversation, no stamp, started on B — AFTER the old row by the row's own time (r6435 (3): a fact, not the clock)
    return { row, w, got: w.name(w.am.poolMemberOfSession(w.P, s2).id) }; };
  const now = await run(AccountManager), red = await run(AMany);
  ck(`(B) the row carries the member's id and nothing of an account's name or address (${now.row ? Object.keys(now.row).join(',') : 'none'})`, !!now.row && Object.keys(now.row).sort().join(',') === 'at,from,poolId,sessionId,to,why' && now.row.to === now.w.id.A && now.row.why === 'held-start' && Object.values(now.row).every((v) => v === null || typeof v === 'number' || [now.w.id.A, now.w.id.B, now.w.P, 'sess-b-l1', 'held-start'].includes(v)), now.row);
  ck(`(B) a restart's new process after an old held row: that row is not its process's (written before its start) — today's road names B, the default it started on (${now.got})`, now.got === 'B', now.got);
  ck(`(B) RED: a reader that takes any held row of the conversation names A, the old process's member (${red.got})`, red.got === 'A', red.got); }
{ // r6418 (d): two processes of one conversation started close together, the second on another member
  const run = async (AMC) => { const w = cx(AMC), sid = 'sess-b-l2';
    conv(w, sid, { _heldPoolMember: w.id.A, _heldPoolOrigin: 'stamp' }); await tick();                 // process 1, on A
    const s2 = conv(w, sid, { _heldPoolMember: w.id.B, _heldPoolOrigin: 'stamp' }); await tick();      // process 2, close after it, on B
    w.am.noteHeldStart(w.P, sid, w.id.B); await tick();
    const agree = w.name(w.am.poolMemberOfSession(w.P, s2).id);
    w.am.noteHeldStart(w.P, sid, w.id.A); await tick();                                                 // process 1's row lands LATE: after process 2's start
    return { agree, late: w.name(w.am.poolMemberOfSession(w.P, s2).id) }; };
  const now = await run(AccountManager), red = await run(AMrecWins);
  ck(`(B) r6418 (d): two processes of one conversation close together, the second on B — the reader takes ITS process's row (${now.agree}); when the first process's row lands after the second's start, the record and the stamp DISAGREE and the STAMP wins (${now.late})`, now.agree === 'B' && now.late === 'B', now);
  ck(`(B) RED: a reader where the record wins over the stamp names the late row's A (${red.late})`, red.late === 'A', red); }
{ // an OLD record without the row
  const w = cx(), s = conv(w, 'sess-b-l3', { _heldPoolMember: w.id.A, _heldPoolOrigin: 'stamp' }), s0 = conv(w, 'sess-b-l3b'); await tick();
  w.am.setPoolTarget(w.P, w.id.B); await tick();
  const a = w.am.poolMemberOfSession(w.P, s), b = w.am.poolMemberOfSession(w.P, s0);
  ck(`(B) an OLD record without the row answers exactly as today: a stamped process its stamp (${w.name(a.id)}, ${a.origin}), one with no stamp the default its start saw (${w.name(b.id)}, ${b.origin})`, w.name(a.id) === 'A' && a.origin === 'stamp' && w.name(b.id) === 'A' && b.origin === 'ledger', { a, b }); }
{ // a HELD ledger
  const mk = (AMC) => { const w = cx(AMC), s = conv(w, 'sess-b-l4', { _heldPoolMember: w.id.A, _heldPoolOrigin: 'stamp' }); w.am.noteHeldStart(w.P, 'sess-b-l4', w.id.A); w.am.slotTransitions.all = () => { throw Object.assign(new Error('the ledger is held'), { code: LEDGER_HELD }); }; return { w, s }; };
  const a = mk(AccountManager); let got = null, threw = null; try { got = a.w.name(a.w.am.poolMemberOfSession(a.w.P, a.s).id); } catch (e) { threw = (e && e.code) || String(e); }
  ck(`(B) a HELD ledger: no row is read and the stamp answers, as before (${got}${threw ? ', threw ' + threw : ''})`, got === 'A' && !threw);
  const b = mk(AMthrows); let threw2 = null; try { b.w.am.poolMemberOfSession(b.w.P, b.s); } catch (e) { threw2 = (e && e.code) || String(e); }
  ck(`(B) RED: a held-row read that does not answer the hold throws (${threw2})`, threw2 === LEDGER_HELD, threw2); }
{ // a HUB RESTART: a new manager over the same data
  const run = async (AMC) => { const w = cx(), sid = 'sess-b-l5', sidP = 'sess-b-l5p';
    const s = conv(w, sid, { _heldPoolMember: w.id.A, _heldPoolOrigin: 'stamp' }); w.am.noteHeldStart(w.P, sid, w.id.A);
    const p = conv(w, sidP, { _heldPoolMember: w.id.B, _heldPoolOrigin: 'stamp' }); w.am.noteHeldStart(w.P, sidP, w.id.B);   // a PINNED start on B; the default is A
    await tick();
    const am2 = new AMC({ dataDir: w.dataDir });
    const lost = { ...p, _heldPoolMember: null, _heldPoolOrigin: null }, nostart = { ...p, _heldPoolMember: null, _heldPoolOrigin: 'no-start', createdAt: Date.now() };
    const back = { ...s, _heldPoolMember: null, _heldPoolOrigin: null, createdAt: firstRowAt(w) - 1000 };   // r6435 (1): restored WITHOUT its stamp, its start before the ledger recorded: the default rows cannot name it
    const b = am2.poolMemberOfSession(w.P, back);
    return { back: w.name(b.id), backOrigin: b.origin, backHeld: b.held, lost: w.name(am2.poolMemberOfSession(w.P, lost).id), nostart: am2.poolMemberOfSession(w.P, nostart).origin }; };
  const now = await run(AccountManager), red = await run(AMnoRead);
  ck(`(B) r6435 (1) THE SECOND CHANGED REPLY: a process restored WITHOUT its stamp and without a pin, whose start the pool's default rows cannot name (not recording then): the base answered unknown (${red.backOrigin}: nothing may spend); the tip names its row's member (${now.back}, held ${now.backHeld}, ${now.backOrigin})`, now.back === 'A' && now.backHeld === true && red.backOrigin === 'unknown', { now, red });
  ck(`(B) a HUB RESTART (a new manager over the same data): a pinned start restored WITHOUT its stamp is named by its row (${now.lost}) — today's road named the default its start saw`, now.lost === 'B', now);
  ck(`(B) a restored conversation whose start was never recorded reads no row: today's answer (${now.nostart})`, now.nostart === 'unknown', now);
  ck(`(B) RED: the reader without the record names the default for that pinned start (${red.lost}), the member its process does not hold`, red.lost === 'A', red); }
{ // r6435 (1): the second changed reply, at the guard — an unattended turn for that process is asked under ITS row's member
  const run = async (AMC) => { const w = cx(AMC), sid = 'sess-b-l7'; const s = conv(w, sid, { createdAt: firstRowAt(w) - 1000 }); w.am.noteHeldStart(w.P, sid, w.id.A); await tick();
    const r = w.eng.poolMemberOfSessionFor(s, w.P) || {}; await tick();
    const v = w.eng.spendGuard.authorize({ reason: 'auto-resume', session: s, hold: false }) || {};
    return { origin: r.origin, held: r.held, member: w.name(r.id), guard: w.name((v.identity || {}).key) }; };
  const now = await run(AccountManager), red = await run(AMnoRead);
  ck(`(B) r6435 (1): that process's unattended turn is now asked of the guard under ITS row's member (${now.guard}; held ${now.held}, ${now.origin}) — the guard's own verdict then stands as for any conversation of that member; the base held it unknown (${red.origin}: nothing may spend)`, now.guard === 'A' && now.held === true && red.origin === 'unknown', { now, red }); }
{ // r6435 (3): what the one writer REFUSES, each; and «not written again»
  const w = cx(), ca = world({})(engX), sid = 'sess-b-l8';
  const rows = (ww) => ww.am.slotTransitions.all().filter((r) => r.sessionId === sid).length;
  const hot = ca.am.noteHeldStart(ca.P, sid, ca.id.A);
  const foreign = w.am.noteHeldStart(w.P, sid, ca.id.A);
  const provider = w.am.noteHeldStart(w.P, sid, 'pv-diff-provider');
  ck(`(B) r6435 (3): the one writer REFUSES a hot harness (a Claude pool: ${hot}), a member of another harness (a Claude member offered to a Codex pool: ${foreign}) and a provider member (${provider}) — no row for any`, hot === null && foreign === null && provider === null && rows(ca) === 0 && rows(w) === 0);
  const s = conv(w, sid, { createdAt: Date.now() - 1 }); const first = w.am.noteHeldStart(w.P, sid, w.id.A, { why: 'held-ledger', since: s.createdAt });
  w.am.slotTransitions._last.clear();   // past the ledger's own one-minute same-row rule (a hub restart, or a minute later): only the writer's rule stands
  const again = w.am.noteHeldStart(w.P, sid, w.id.A, { why: 'held-ledger', since: s.createdAt });
  const NS = "      if (since && this._heldRowOf(poolId, sessKey, since) === memberId) return null;\n";
  const AMnoSince = amCopy(NS, '', 'the writer without its «not written again» rule', 'held-no-since');
  const wr = cx(AMnoSince), s2 = conv(wr, sid, { createdAt: Date.now() - 1 });
  wr.am.noteHeldStart(wr.P, sid, wr.id.A, { why: 'held-ledger', since: s2.createdAt }); wr.am.slotTransitions._last.clear(); const again2 = wr.am.noteHeldStart(wr.P, sid, wr.id.A, { why: 'held-ledger', since: s2.createdAt });
  ck(`(B) r6435 (3): «not written again» — the process's own row already names the member: nothing written (${again}); one row (${rows(w)})`, !!first && again === null && rows(w) === 1);
  ck(`(B) RED: a writer without that rule, past the ledger's one-minute same-row rule, writes it again (${again2 ? 'written' : 'refused'})`, !!again2, { again2 }); }
{ // r6435 (3): the create's OWN turn writes nothing — ws-create's statement run as it stands (its text), with a stand-in writer
  const LINE0 = "          if (session._heldPoolMember && session._accountId && accounts && typeof accounts.noteHeldStart === 'function') {";
  const i = wsText.indexOf(LINE0), j = wsText.indexOf('   // r6435 (4)', i);
  const stmt = i > 0 && j > i ? wsText.slice(i, j) : '';
  const runIt = async (code, pinned) => { const calls = []; const fn = new Function('session', 'id', 'accounts', 'spawnAccount', code);
    fn({ _heldPoolMember: 'm-a', _accountId: 'pool-x' }, 'sess-x', { noteHeldStart: (...a) => calls.push(a) }, pinned ? { pinnedMember: 'm-a' } : { pinnedMember: null });
    const sameTurn = calls.length; await new Promise((r) => setImmediate(r)); return { sameTurn, after: calls.length, why: calls[0] && calls[0][3] && calls[0][3].why }; };
  const a = stmt ? await runIt(stmt, false) : null, p = stmt ? await runIt(stmt, true) : null;
  const sync = stmt ? await runIt(stmt.replace('setImmediate(() => { try { accounts.noteHeldStart(...held); } catch { } });', 'try { accounts.noteHeldStart(...held); } catch { }'), false) : null;
  ck(`(B) r6435 (3): the create's OWN turn writes nothing — ws-create's own statement (its text, run with a stand-in writer) calls the writer 0 times in its turn and once after it (${a && a.sameTurn}/${a && a.after}); a pinned start's row says held-pin (${p && p.why}), an unpinned one held-start (${a && a.why})`, !!a && a.sameTurn === 0 && a.after === 1 && a.why === 'held-start' && p.why === 'held-pin', { a, p });
  ck(`(B) RED: the same statement without its deferral calls the writer inside the create's turn (${sync && sync.sameTurn})`, !!sync && sync.sameTurn === 1, sync); }
{ // r6435 (2): what a wall for a held Codex conversation is filed under, on the base (no held row) and at the tip, in the census's Codex scenes
  const NHS2 = "  noteHeldStart(poolId, sessKey, memberId, { why = 'held-start', since = 0 } = {}) {\n    try {\n";
  const AMbase = amCopy(NHS2, NHS2.replace('    try {\n', '    return null;   // the base: the record is told nothing\n    try {\n'), 'the base: no held row', 'held-base-wall');
  const scene = async (AMC, key) => { const w = cx(AMC), sid = 'sess-b-w' + key;
    const s = key === 'H7' ? conv(w, sid, { _heldPoolMember: w.id.A, _heldPoolOrigin: 'stamp' }) : conv(w, sid);
    if (key === 'H7') w.am.noteHeldStart(w.P, sid, w.id.A);
    await tick(); w.am.setPoolTarget(w.P, w.id.B); await tick();
    const pin = (w.eng.poolMemberOfSessionFor(s, w.P) || {}).id; await tick();
    const d = w.eng.wallAttributionFor(s, w.P, { kind: 'sevenDay', resetsAtMs: Date.now() + 3 * 3600e3, atMs: Date.now() }, pin) || {};
    return { action: d.action || null, key: w.name(d.key), reason: String(d.reason || '').slice(0, 120) }; };
  const out = {};
  for (const k of ['H7', 'H8']) { out[k] = { base: await scene(AMbase, k), tip: await scene(AccountManager, k) }; console.log(`  (B) r6435 (2) ${k}: a wall is filed — base: ${out[k].base.action} ${out[k].base.key} («${out[k].base.reason}») · tip: ${out[k].tip.action} ${out[k].tip.key} («${out[k].tip.reason}»)`); }
  ck('(B) r6435 (2): a wall for a held Codex conversation is filed under the same member by the same action on the base and at the tip, in both Codex scenes (each printed above, its reason with it)', ['H7', 'H8'].every((k) => out[k].base.action === out[k].tip.action && out[k].base.key === out[k].tip.key), out); }
{ // r6418 (b): a row that cannot be HANDED ON changes no judgement and is said once by its code (B-574d: a write the STORAGE refuses keeps its line queued — the leg after it)
  const w = cx(), s = conv(w, 'sess-b-l6', { _heldPoolMember: w.id.A, _heldPoolOrigin: 'stamp' });
  const warns = [], ow = console.warn; console.warn = (...a) => warns.push(a.join(' '));
  let r1, r2, bill; try { [r1, r2] = notHandedOn(w.am.slotTransitions, () => [w.am.noteHeldStart(w.P, 'sess-b-l6', w.id.A), w.am.noteHeldStart(w.P, 'sess-b-l6b', w.id.A)]); bill = w.name((w.eng.sessionBillingMember(s, w.P) || {}).id); } finally { console.warn = ow; }
  const said = warns.filter((l) => /a held start's row was not written/.test(l));
  ck(`(B) r6418 (b): a held row that cannot be written changes no judgement — nothing written (${r1}, ${r2}), the stamp answers (${bill}), said ONCE in the journal by its code (${said.length}: ${String(said[0] || '').slice(0, 120)})`, r1 === null && r2 === null && bill === 'A' && said.length === 1 && /\([A-Z]{2,}\)/.test(said[0] || ''), { said, warns: warns.slice(0, 4) }); }
{ // B-574d (主开发 r15071): A ROW THE STORAGE REFUSES IS KEPT — a folder stands where the ledger's file is: both held rows are answered and in the record at once, nothing is said of a row not written; when the file can be written again each stands there once, in order
  const w = cx(), st = w.am.slotTransitions, file = landedFile(st.file), had = fs.readFileSync(file, 'utf8'); st.all();
  fs.renameSync(file, file + '.aside'); fs.mkdirSync(file);
  const warns = [], ow = console.warn; console.warn = (...a) => warns.push(a.join(' '));
  let r1, r2, refused, one; try { r1 = w.am.noteHeldStart(w.P, 'sess-b-l7', w.id.A); r2 = w.am.noteHeldStart(w.P, 'sess-b-l7b', w.id.A); refused = !st._st.q.settleNow(); one = st.latestAt('sess-b-l7', { poolId: w.P }) || {}; } finally { console.warn = ow; fs.rmdirSync(file); fs.renameSync(file + '.aside', file); }
  const landed = st._st.q.settleNow(), more = fs.readFileSync(file, 'utf8').slice(had.length).split('\n').filter(Boolean).map((l) => JSON.parse(l).sessionId);
  const said = warns.filter((l) => /a held start's row was not written/.test(l)).length;
  ck(`(B) B-574d: a held row the storage refuses (${refused ? 'refused' : 'WRITTEN'}) is kept — the record answers ${w.name(one.id)} (${one.scope}) at once, no «not written» line (${said}); the file writable again: ${more.join(', ')}`, refused && !!r1 && !!r2 && one.id === w.id.A && one.scope === 'session' && said === 0 && landed && more.join() === 'sess-b-l7,sess-b-l7b', { more, warns: warns.slice(0, 4) }); }

// ── (A) AN UNPLACED CONVERSATION ANSWERS «NO MEMBER» (B-87fd (3) (A), 主开发 r6417 / r6434): its red in the census, then its legs ──
console.log('(A) AN UNPLACED CONVERSATION ANSWERS «NO MEMBER» (主开发 r6417 / r6434): the census\'s red, then the legs');
const A = require(path.join(REPO, 'src/spend-authorizer.js'));
const UNP = "  _unplace(pool, sessKey, removedId, provider) {\n    this._markUnplaced(pool, sessKey, removedId, provider);\n";
ck('(A) the removal\'s two unplacing places call the one writer (its own text)', accText.split('this._unplace(pool, ').length - 1 === 2 && accText.includes('this._unplace(pool, null, removedId, removedProvider);') && accText.includes('this._unplace(pool, l.sessKey, removedId, removedProvider);'));
{ const AMmarkOnly = amCopy(UNP, UNP + '    return;   // the old writer: the mark only, the ledger told nothing\n', 'the removal writes the mark only', 'unplaced-mark-only');
  const back = [...partsOf(await measure(engX, AMmarkOnly))].filter((p) => !owed.has(p));
  ck(`RED CONTROL (A): the old writer (the mark only, no row) — the record names the removed member while the resolvers say no member: H6 parts again (${back.filter((p) => p.endsWith('|H6')).length} resolvers)`, back.some((p) => p === 'sessionBillingMember|H6') && back.some((p) => p === 'fireIdentityFor|H6') && back.some((p) => p === 'spendGuard.authorize|H6'), back); }
const unplacedWorld = async ({ AMC = AccountManager, E = engX, row = true } = {}) => {
  const w = world({ AMC })(E), sid = 'sess-a-' + (++worlds);
  w.am.ensureSessionPoolLink(w.P, sid, w.id.A, { why: 'spawn' }); await tick();
  w.am._takeLink(w.P, sid, w.am.sessionPoolLinkPath(w.P, sid)); const rec = w.am._state.accounts.find((x) => x.id === w.P);
  if (row) w.am._unplace(rec, sid, w.id.A, null); else w.am._markUnplaced(rec, sid, w.id.A, null);   // row false: an OLD record (an unplacing before this unit: the mark, no row)
  w.am._save(); await tick();
  return { w, s: conv(w, sid), sid };
};
const answers = (w, s) => ({ bill: (w.eng.sessionBillingMember(s, w.P) || {}).id ?? null, fire: (w.eng.fireIdentityFor(s) || {}).key ?? null, credit: (w.eng.creditIdentityFor(s) || {}).key ?? null, live: w.eng.liveQuotaKeyFor(s) ?? null });
{ // the guard: a turn nobody typed refused BY NAME, counted nowhere; RED the base's road (asked under the pool's own id)
  const { w, s } = await unplacedWorld();
  const poolCount = (ww) => { const x = ww.eng.spendGuard.authorize({ reason: 'auto-resume', session: null, identity: { key: ww.P, name: 'P' }, hold: false }) || {}; return (Number((x.counts || {}).hour) || 0) + (Number((x.inFlight || {}).identity) || 0) + (Number((x.inFlight || {}).instance) || 0); };
  const before = poolCount(w);
  const v = w.eng.spendGuard.authorize({ reason: 'auto-resume', session: s }) || {};   // a CHARGING ask (it would hold a slot)
  const after = poolCount(w);
  const words = A.refusalI18n({ ...v, reason: 'auto-resume' }, { sessionName: 'demo' }) || {};
  const doorLine = (words.detail || []).find((d) => d && d.params && d.params.pool !== undefined) || null;
  ck(`(A) a turn nobody typed for a conversation with NO member is REFUSED BY NAME (${v.why}), asked under no identity (${v.identity && v.identity.key}), its words name the pool and the door (${words.text && words.text.key && words.text.params.pool}, ${words.door})`, v.ok === false && v.why === 'no-member' && !(v.identity && v.identity.key) && !!words.text && /no account/.test(words.text.key) && words.text.params.pool === 'pool-diff' && words.door === 'place' && !!doorLine && /Members & placement/.test(doorLine.key), { v: { why: v.why, detail: v.detail }, words });
  ck(`(A) …and nothing was counted under the pool's own id by a charging ask (${before} → ${after})`, before === after, { before, after });
  const bv = w.eng.spendGuard.authorizeBatch({ reason: 'auto-resume', items: [{ session: s, sessionId: s._webuiId, sessionName: s.name }] }) || {};
  ck(`(A) the gated batch holding it is refused by the same name (${bv.why})`, bv.ok === false && bv.why === 'no-member', { why: bv.why });
  const WS = "      return { key: b.id || (b.slotReason === 'unplaced' ? null : poolId), slotOk: !!b.slotOk && !!b.id, slotReason: b.slotReason };";
  const NMO = "  noMemberOf: (session) => noMemberNow(session),";
  const engBase = M.load(ENG_REL, withExports(anchored(anchored(engText, WS, '      return { key: b.id || poolId, slotOk: !!b.slotOk && !!b.id, slotReason: b.slotReason };', 'wallSlotFor\'s old fallback'), NMO, '  noMemberOfGone: (session) => noMemberNow(session),', 'the guard told nothing')), 'unplaced-base-guard');   // stale-pins: kept — the base's own text, the red's road
  const rb = await unplacedWorld({ E: engBase });
  const vb = rb.w.eng.spendGuard.authorize({ reason: 'auto-resume', session: rb.s, hold: false }) || {};
  ck(`(A) RED: the base's road asks the guard under THE POOL's OWN ID (${vb.identity && vb.identity.key === rb.w.P ? 'the pool P' : vb.identity && vb.identity.key}) — never by name`, !!vb.identity && vb.identity.key === rb.w.P && vb.why !== 'no-member', { why: vb.why, id: vb.identity });
  const rb2 = await unplacedWorld({ E: engBase }); const b0 = poolCount(rb2.w); rb2.w.eng.spendGuard.authorize({ reason: 'auto-resume', session: rb2.s }); const b1 = poolCount(rb2.w);
  ck(`(A) RED: the base's charging ask MOVES the pool's own count (${b0} → ${b1}) — the count the leg above reads`, b1 > b0, { b0, b1 }); }
{ // every resolver «no member»; an OLD record (the mark, no row) and a HELD ledger answered by the mark — never the pool's id, never the default
  const cur = await unplacedWorld(), old = await unplacedWorld({ row: false }), hl = await unplacedWorld();
  hl.w.eng.slotTransitions.all = () => { throw Object.assign(new Error('the ledger is held'), { code: LEDGER_HELD }); };
  const nm = (x) => Object.values(x).every((v) => v === null);
  const a1 = answers(cur.w, cur.s), a2 = answers(old.w, old.s), a3 = answers(hl.w, hl.s);
  ck(`(A) the resolvers answer «no member» from the row (${JSON.stringify(a1)})`, nm(a1), a1);
  ck(`(A) r6434 (d): an OLD record (the mark, no row) answers «no member» by the mark (${JSON.stringify(a2)}); the record itself names its last member there (${old.w.name((old.w.am.slotTransitions.slotAt(old.sid, Date.now(), { poolId: old.w.P }) || {}).id)}), as before this unit`, nm(a2), a2);
  ck(`(A) r6434 (d): a HELD ledger answers «no member» by the mark (${JSON.stringify(a3)}) — never the pool's id, never the default`, nm(a3), a3); }
{ // a placement ends it
  const { w, s, sid } = await unplacedWorld();
  w.am.ensureSessionPoolLink(w.P, sid, w.id.B, { why: 'session-link' }); await tick();
  const a = answers(w, s), one = w.am.slotTransitions.slotAt(sid, Date.now(), { poolId: w.P }) || {};
  ck(`(A) a placement ends it: the owner's pick re-links the conversation, its row follows, every resolver and the one answer name B (${w.name(a.bill)}, ${w.name(one.id)})`, w.name(a.bill) === 'B' && w.name(a.fire) === 'B' && w.name(one.id) === 'B' && !one.unplaced, { a, one }); }
{ // r6434 (b): a wall and a reading for a conversation with no member — filed nowhere, ONE journal line each, never a file named for the pool or for nobody
  const { w, s } = await unplacedWorld();
  const cache = path.join(w.dataDir, 'usage-cache'), files0 = fs.readdirSync(cache).sort().join(',');
  const lines = [], ol = console.log; console.log = (...x) => lines.push(x.join(' '));
  const R7 = Math.floor(Date.now() / 1000) + 3 * 86400;
  try { for (let i = 0; i < 3; i++) w.eng.recordRateLimitEvent(s, { type: 'rate_limit_event', rate_limit_info: { status: 'allowed', rateLimitType: 'seven_day', utilization: 0.4, resets_at: R7 } });
    w.eng.recordRateLimitEvent(s, { type: 'rate_limit_event', rate_limit_info: { status: 'rejected', rateLimitType: 'seven_day', utilization: 1, resets_at: R7 } });
    w.eng.recordRateLimitEvent(s, { type: 'rate_limit_event', rate_limit_info: { status: 'rejected', rateLimitType: 'seven_day', utilization: 1, resets_at: R7 } });
    await tick(); } finally { console.log = ol; }
  const said = lines.filter((l) => /arrived for a conversation with no member \(no-member\)/.test(l));
  const files1 = fs.readdirSync(cache).sort().join(',');
  ck(`(A) r6434 (b): three readings and two walls for a conversation with no member: filed nowhere (the cache folder unchanged: ${files0 === files1}), said ONCE a kind by its code (${said.length}: ${said.map((l) => (/a (\w+) arrived/.exec(l) || [])[1]).join('+')})`, files0 === files1 && said.length === 2 && said.some((l) => /a reading arrived/.test(l)) && said.some((l) => /a wall arrived/.test(l)) && !said.some((l) => /null|undefined/.test(l)), { said, files0, files1 }); }
{ // r6435's rule for (A), pinned: an unplaced row never reads as a held row (the reader takes the conversation's own LAST row, and only a held one)
  const w = cx(), sid = 'sess-a-held';
  const s = conv(w, sid, { createdAt: Date.now() - 1 });
  w.am.noteHeldStart(w.P, sid, w.id.A); await tick();
  w.am.slotTransitions.record({ sessionId: sid, poolId: w.P, from: w.id.A, to: w.id.A, at: Date.now(), why: 'unplaced', unplaced: true }); await tick();
  const r = w.am._heldRowOf(w.P, sid, s.createdAt);
  const AMskip = amCopy("      return /^held-/.test(String(r.why || '')) && this.get(r.to) ? (row ? r : r.to) : null;   // its last own row: a held row, or none\n", "      if (!/^held-/.test(String(r.why || ''))) continue;   // the red: walks past a later row to an earlier held one\n      return this.get(r.to) ? (row ? r : r.to) : null;\n", 'the reader walks past a later row', 'held-walks-past');
  const w2 = cx(AMskip), s2 = conv(w2, sid, { createdAt: Date.now() - 1 }); w2.am.noteHeldStart(w2.P, sid, w2.id.A); await tick();
  w2.am.slotTransitions.record({ sessionId: sid, poolId: w2.P, from: w2.id.A, to: w2.id.A, at: Date.now(), why: 'unplaced', unplaced: true }); await tick();
  const r2 = w2.am._heldRowOf(w2.P, sid, s2.createdAt);
  ck(`(A) r6435: an unplaced row after a held row is the conversation's LAST row and not a held one — the held reader names no member (${r})`, r === null, r);
  ck(`(A) RED: a reader that walks past a later row to an earlier held one names the removed member (${w2.name(r2)})`, w2.name(r2) === 'A', r2); }

// ── (A) FOLLOW (主开发 r6464): the words at the doors, the batch, the held member first, «said once», the legs the round named ──
console.log('(A) FOLLOW (主开发 r6464): the doors, the batch, the held member first, «said once», and the legs the round named');
{ // 1. THE WORDS AT THE DOORS, en / zh / ja: the place sentence with its pool and door — never a raw code, never «left stopped»
  const SB = require(path.join(REPO, 'src/stopped-by.js')), SS = require(path.join(REPO, 'src/stash-summary.js'));
  const AW = await import(pathToFileURL(path.join(REPO, 'src/lib/account-wall-words.js')).href);
  const zh = await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-zh.js')).href), ja = await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-ja.js')).href);
  const dictOf = (m) => m.default || m.ZH || m.JA || m.dict || m;
  const tr = (d) => (k, p) => { let x = (d && typeof d[k] === 'string') ? d[k] : k; for (const [a, b] of Object.entries(p || {})) x = x.split('{' + a + '}').join(String(b)); return x; };
  const T = { en: tr(null), zh: tr(dictOf(zh)), ja: tr(dictOf(ja)) };
  const out = {};
  for (const [lang, t] of Object.entries(T)) {
    const skip = SB.skipWords({ why: 'no-member', pool: 'Team pool' }, t);
    const groups = SB.skipGroups([{ why: 'no-member', pool: 'Team pool' }, { why: 'no-member', pool: 'Other pool' }], t);
    const toast = (SS.handOverRefusalWords({ ok: false, code: 'spend_refused', why: 'no-member', pool: 'Team pool' }, t) || {}).text || '';
    const test = AW.claimTestWords({ code: 'refused', why: 'no-member', pool: 'Team pool' }, { t });
    out[lang] = { skip, groups: groups.length, toast, test };
  }
  const good = (x) => /Team pool/.test(x) && !/no-member|left stopped|spend ceiling/.test(x);
  ck(`(A) r6464 1.(a)(b)(d)(e): the bulk-resume skip, the race road's row, the «send now» toast and the reset test press say the place sentence with the pool, in en / zh / ja (${out.en.skip.slice(0, 60)} · ${out.zh.toast.slice(0, 30)} · ${out.ja.test.slice(0, 30)}), one group a pool (${out.en.groups})`,
    ['en', 'zh', 'ja'].every((l) => good(out[l].skip) && good(out[l].toast) && good(out[l].test)) && /Members & placement/.test(out.en.skip) && /成员与分配方式/.test(out.zh.toast) && /メンバーと割り当て/.test(out.ja.test) && out.en.groups === 2, out);
  const ssText = fs.readFileSync(path.join(REPO, 'src/stash-summary.js'), 'utf8');
  const SSold = M.load('src/stash-summary.js', anchored(ssText, "    if (why === 'no-member') return", "    if (false) return", 'the toast without its place sentence'), 'toast-base');
  const red = (SSold.handOverRefusalWords({ ok: false, code: 'spend_refused', why: 'no-member', pool: 'Team pool' }, T.en) || {}).text || '';
  ck(`(A) RED: the toast without its branch says a raw code and the wrong noun («${red.slice(0, 70)}»)`, /no-member/.test(red) && /spend ceiling/.test(red), red);
  const arText = fs.readFileSync(path.join(REPO, 'src/server/auto-resume.js'), 'utf8'), shText = fs.readFileSync(path.join(REPO, 'src/server/stash-handover.js'), 'utf8'), dwText = fs.readFileSync(path.join(REPO, 'src/server/delivery-wake.js'), 'utf8');
  ck('(A) r6464 1.(a)(b)(c)(f): the plan and the race road write the no-member row with its pool; the group hand-over says the place sentence; the wake asks the fact FIRST and answers by that name (their own text)',
    arText.includes("why: 'no-member', pool: String(nm.pool || '').slice(0, 80), until: null }") && arText.includes("x.why === 'no-member' ? { id: e.id, name: e.name, kind: e.kind, at: e.at, why: 'no-member', pool: x.pool || null, until: null }") && shText.includes("v.why === 'no-member' ? `this conversation has no account: place it") && dwText.indexOf("noMemberOf(bills)") > 0 && dwText.indexOf("noMemberOf(bills)") < dwText.indexOf('identity = typeof identityOf'));
  ck('(A) r6464 1.: server.js hands the one fact to auto-resume and to the wake through its existing lines (no new line)', serverText.includes("noMemberOf: (s) => { try { return noMemberOf(s); } catch { return null; } }, ") && serverText.includes('deliveryWakeDeps: () => ({ spendGuard, identityOf: fireIdentityFor, noMemberOf, ') && serverText.includes('fireIdentityFor, noMemberOf, payerUnknownOf, memberLoginState,')); }
{ // 2. THE BATCH ASKS THE FACT FOR EVERY ITEM: an item that arrives with an earlier identity (the removed member's) among named ones
  const sgText = fs.readFileSync(path.join(REPO, 'src/server/spend-guard.js'), 'utf8');
  const PRESS = Object.entries(A.SPEND_REASONS).find(([, x]) => x && x.attended === true)[0];
  const run = async (E) => { const { w, s } = await unplacedWorld({ E }); const s2 = conv(w, 'sess-a-named-' + (++worlds)); w.am.ensureSessionPoolLink(w.P, s2._webuiId, w.id.B, { why: 'spawn' }); await tick();
    const items = [{ session: s, sessionId: s._webuiId, sessionName: 'gone', identity: { key: w.id.A, name: 'A' } }, { session: s2, sessionId: s2._webuiId, sessionName: 'named' }];
    const gated = w.eng.spendGuard.authorizeBatch({ reason: 'auto-resume', items }) || {}, press = w.eng.spendGuard.authorizeBatch({ reason: PRESS, items }) || {};
    return { gated: { ok: gated.ok, why: gated.why }, pressOk: press.ok, skipped: (press.skipped || []).map((x) => x.why), held: (press.holds || []).length }; };
  const now = await run(engX);
  const SGold = M.write('src/server/spend-guard.js', anchored(sgText, "return { ...it, nm, pu: pu && { ...pu, waits: A.payerWaits(reason) }, identity: nm || pu ? null : identityFor(it.session || null, it.identity || null) }; });", "return { ...it, nm: it.identity ? null : nm, pu: it.identity ? null : pu, identity: it.identity ? identityFor(it.session || null, it.identity) : (nm || pu ? null : identityFor(it.session || null, null)) }; });", 'the fact asked only for the unnamed'), 'batch-base');
  askedCopy(require(SGold));
  const engOld = M.load(ENG_REL, withExports(engText.split("require('./spend-guard.js')").join(`require(${JSON.stringify(SGold)})`)), 'batch-base-eng');
  const red = await run(engOld);
  ck(`(A) r6464 2.: a batch holding an unplaced item that arrives with the removed member's identity, among a named one — gated: refused WHOLE by name (${now.gated.why}: the named one is not continued by this batch); a press batch: that item skipped by name (${now.skipped.join(',')}), the named one goes on (${now.held} hold)`, now.gated.ok === false && now.gated.why === 'no-member' && now.skipped.includes('no-member') && now.held === 1, now);
  ck(`(A) RED: the fact asked only for the unnamed — the item passes under the removed member's name (gated ${red.gated.ok === false ? red.gated.why : 'ok'}, press skipped ${red.skipped.join(',') || 'none'})`, red.gated.ok !== false && !red.skipped.includes('no-member'), red); }
{ // r6721 (3): THE NARROWNESS of the pool restart's clause — an unplaced conversation with a handed member for any OTHER reason is refused
  // «no member»; the pool's restart with NO member handed is refused «no member»; only the pool's restart WITH its landing member is judged
  // under that member. RED: a guard without the reason clause (any handed member skips the fact)
  const sgText = fs.readFileSync(path.join(REPO, 'src/server/spend-guard.js'), 'utf8');
  const run = async (E) => { const { w, s } = await unplacedWorld({ E }); const g = w.eng.spendGuard;
    const other = g.authorize({ reason: 'auto-resume', session: s, identity: { key: w.id.B, name: 'B' }, hold: false }) || {};
    const bare = g.authorize({ reason: 'pool-restart', session: s, hold: false }) || {};
    const handed = g.authorize({ reason: 'pool-restart', session: s, identity: { key: w.id.B, name: 'B' }, hold: false }) || {};
    return { other: other.ok ? 'ok' : other.why, bare: bare.ok ? 'ok' : bare.why, handed: handed.ok ? 'ok' : handed.why }; };
  const now = await run(engX);
  const SGany = M.write('src/server/spend-guard.js', anchored(sgText, "      noMember: (reason === 'pool-restart' || reason === 'pool-restart-press') && identityHint && identityHint.key ? null : noMemberFact(session),", "      noMember: identityHint && identityHint.key ? null : noMemberFact(session),", 'a guard without the reason clause'));
  askedCopy(require(SGany));
  const engAny = M.load(ENG_REL, withExports(engText.split("require('./spend-guard.js')").join(`require(${JSON.stringify(SGany)})`)), 'any-handed-base');
  const red = await run(engAny);
  ck(`(A) r6721: an unplaced conversation — another reason with a handed member is refused «${now.other}», the pool's restart with none handed «${now.bare}», the pool's restart with its landing member is judged under it (${now.handed})`, now.other === 'no-member' && now.bare === 'no-member' && now.handed !== 'no-member', now);
  ck(`(A) RED: a guard without the reason clause lets another reason's handed member through (${red.other})`, red.other !== 'no-member', red); }
{ // 3. THE HELD MEMBER ANSWERS FIRST at the guard's fact and the two drop sites
  const run = async (E) => { const w = world({ backend: 'codex' })(E), sid = 'sess-a-held-' + (++worlds);
    const s = conv(w, sid, { _heldPoolMember: w.id.A, _heldPoolOrigin: 'stamp' }); w.am.noteHeldStart(w.P, sid, w.id.A); await tick();
    w.am.setPoolTarget(w.P, w.id.B); w.am.updatePool(w.P, { members: [w.id.B] }); await tick();   // A left the pool's list (its account stays); the default is B
    const rec = w.am._state.accounts.find((x) => x.id === w.P); w.am._takeLink(w.P, null, w.am._poolLinkDir(rec)); w.am._unplace(rec, null, w.id.B, null); w.am._save(); await tick();   // then the default left unplaced
    const v = w.eng.spendGuard.authorize({ reason: 'auto-resume', session: s, hold: false }) || {};
    return { why: v.why || (v.ok ? 'ok' : '?'), on: w.name((v.identity || {}).key) }; };
  const now = await run(engX);
  const engOld = M.load(ENG_REL, withExports(anchored(engText, "    if (heldPoolMemberFor(session, pid)) return null;\n", '', 'the helper without the held member')), 'held-first-base');
  const red = await run(engOld);
  ck(`(A) r6464 3.: a Codex process that holds a member that still exists (it left the list; the default then unplaced) is asked under ITS member (${now.on}, ${now.why}) — never refused «no member»`, now.why !== 'no-member' && now.on === 'A', now);
  ck(`(A) RED: the helper without the held member refuses it by «no member» (${red.why})`, red.why === 'no-member', red); }
{ // 4. «said once» a conversation, kind and UNPLACING (r6464 4.; r6490 (c): the memory is kept on the unplacing's own mark) — said once
  // under one unplacing; placed, then unplaced again with NOTHING asked between (the scene the follow's lazy clearing missed): said again
  const run = async (E) => { const { w, s, sid } = await unplacedWorld({ E }); const lines = [], ol = console.log; console.log = (...x) => lines.push(x.join(' '));
    const R7 = Math.floor(Date.now() / 1000) + 3 * 86400, ev = { type: 'rate_limit_event', rate_limit_info: { status: 'allowed', rateLimitType: 'seven_day', utilization: 0.3, resets_at: R7 } };
    try { w.eng.recordRateLimitEvent(s, ev); await tick(); w.eng.recordRateLimitEvent(s, ev); await tick();   // one unplacing, two readings: said once
      w.am.ensureSessionPoolLink(w.P, sid, w.id.B, { why: 'session-link' }); await tick();   // placed — and nothing asked
      w.am._takeLink(w.P, sid, w.am.sessionPoolLinkPath(w.P, sid)); const rec = w.am._state.accounts.find((x) => x.id === w.P); w.am._unplace(rec, sid, w.id.B, null); w.am._save(); await tick();
      w.eng.recordRateLimitEvent(s, ev); await tick(); } finally { console.log = ol; }
    return lines.filter((l) => /a reading arrived for a conversation with no member/.test(l)).length; };
  const n = await run(engX);
  const engOld = M.load(ENG_REL, withExports(anchored(engText, "  const said = mark ? (_noMemberSaid.get(mark) || new Set()) : null;\n", "  const said = globalThis.__vsSaidByConversation || (globalThis.__vsSaidByConversation = new Set());\n", 'a memory kept by the conversation alone')), 'said-once-base');
  const nr = await run(engOld);
  ck(`(A) r6464 4. / r6490 (c): two readings under one unplacing, then placed and unplaced again with nothing asked between — said once, then again (${n} lines)`, n === 2, n);
  ck(`(A) RED: a memory kept by the conversation alone (the follow's: cleared only when the fact was next asked on a placed conversation) says the second unplacing nothing (${nr})`, nr === 1, nr); }
{ // r6505 (2): THE DROP TAKES THE MARK THE FACT FOUND — a dropped reading looks at the mark no more than the fact's own check
  // does (no second stat of the link, no write). RED: the follow's drop, which looked the mark up again
  const run = async (E) => { const { w, s } = await unplacedWorld({ E }); let looks = 0; const orig = w.am.unplacedOf; w.am.unplacedOf = function (...x) { looks++; return orig.apply(this, x); };
    const R7 = Math.floor(Date.now() / 1000) + 3 * 86400, ev = { type: 'rate_limit_event', rate_limit_info: { status: 'allowed', rateLimitType: 'seven_day', utilization: 0.3, resets_at: R7 } };
    const lines = [], ol = console.log; console.log = (...x) => lines.push(x.join(' ')); let road = 0, fact = 0;
    try { looks = 0; w.eng.recordRateLimitEvent(s, ev); await tick(); road = looks; looks = 0; w.eng.noMemberOf(s); fact = looks; } finally { console.log = ol; w.am.unplacedOf = orig; }
    return { road, fact, said: lines.filter((l) => /a reading arrived for a conversation with no member/.test(l)).length }; };
  const now = await run(engX);
  const engOld = M.load(ENG_REL, withExports(anchored(engText, "  const mark = (fact && fact.mark) || null;", "  const mark = (session._webuiId ? accounts.unplacedOf(session._accountId, session._webuiId) : null) || accounts.unplacedOf(session._accountId, null) || null;", 'the drop that looks the mark up again')), 'drop-mark-base');
  const red = await run(engOld);
  ck(`(A) r6505 (2): a reading dropped for a conversation with no member looks at its mark as often as the fact alone does (${now.road} / ${now.fact}) and is said once (${now.said})`, now.fact >= 1 && now.road === now.fact && now.said === 1, now);
  ck(`(A) RED: the drop that looks the mark up again looks more (${red.road} against the fact's ${red.fact})`, red.road > red.fact && red.said === 1, red); }
{ // r6490 (c): THE CHEAP TEST FIRST — on a pool that carries no unplaced mark the fact walks nothing (the held-member rule is not run), the same answer
  const run = async (E) => { const w = world({})(E), sid = 'sess-a-cheap-' + (++worlds); w.am.ensureSessionPoolLink(w.P, sid, w.id.B, { why: 'spawn' }); await tick(); const s = conv(w, sid);
    let walks = 0; const orig = w.am.poolMemberOfSession; w.am.poolMemberOfSession = function (...x) { walks++; return orig.apply(this, x); };
    let nm = 'threw'; try { nm = w.eng.noMemberOf(s); } finally { w.am.poolMemberOfSession = orig; }
    return { nm, walks, bill: w.name((w.eng.sessionBillingMember(s, w.P) || {}).id) }; };
  const now = await run(engX);
  const engOld = M.load(ENG_REL, withExports(anchored(engText, "    if (!a || a.type !== 'pooled' || !a.unplaced) return null;   // r6490 (c)", "    if (!a) return null;   // r6490 (c)", 'the held member before the cheap test')), 'cheap-first-base');
  const red = await run(engOld);
  ck(`(A) r6490 (c): an ordinary pool (no unplaced mark) — the fact answers «a member» (${now.nm === null ? 'null' : JSON.stringify(now.nm)}) with ${now.walks} walk of the held-member rule; the conversation still bills ${now.bill}`, now.nm === null && now.walks === 0 && now.bill === 'B', now);
  ck(`(A) RED: the held member asked before the cheap test walks it on every ask (${red.walks}), the same answer (${red.nm === null ? 'null' : JSON.stringify(red.nm)})`, red.walks >= 1 && red.nm === null, red); }
{ // 5. the banner's drop; the default left unplaced with its followers; the default rows naming no member
  const banner = async (E) => { const { w, s } = await unplacedWorld({ E }); const cache = path.join(w.dataDir, 'usage-cache'), f0 = fs.readdirSync(cache).sort().join(',');
    const lines = [], ol = console.log; console.log = (...x) => lines.push(x.join(' ')); try { w.eng.markLimitBanner(s, "You've reached your 5-hour limit"); await tick(); } finally { console.log = ol; }
    return { said: lines.filter((l) => /a wall arrived for a conversation with no member/.test(l)).length, filed: fs.readdirSync(cache).sort().join(',') !== f0, first: lines.slice(0, 3) }; };
  const bn = await banner(engX);
  ck(`(A) r6464 5.: a BANNER for a conversation with no member is dropped with one line (${bn.said}), nothing filed`, bn.said === 1 && !bn.filed, bn);
  const engNoDrop = M.load(ENG_REL, withExports(anchored(engText, "if (nmFact) { noMemberDropped(session, 'wall', nmFact); return; }", "if (false) { noMemberDropped(session, 'wall', nmFact); return; }", 'the banner without its drop')), 'banner-base');
  const bnR = await banner(engNoDrop);
  ck(`(A) RED (r6490 (f)): the banner without its drop is not said (${bnR.said} lines${bnR.filed ? ', and filed' : ''})`, bnR.said === 0 || bnR.filed, bnR);
  const run = async (AMC) => { const w2 = world({ AMC })(engX), sidF = 'sess-a-follow-' + (++worlds); const sF = conv(w2, sidF); await tick();
    const rec = w2.am._state.accounts.find((x) => x.id === w2.P); w2.am._takeLink(w2.P, null, w2.am._poolLinkDir(rec)); w2.am._unplace(rec, null, w2.id.A, null); w2.am._save(); await tick();
    const one = w2.am.slotTransitions.slotAt(sidF, Date.now(), { poolId: w2.P }) || {};
    const cx2 = world({ backend: 'codex', AMC })(engX), recC = cx2.am._state.accounts.find((x) => x.id === cx2.P);
    cx2.am._takeLink(cx2.P, null, cx2.am._poolLinkDir(recC)); cx2.am._unplace(recC, null, cx2.id.A, null); cx2.am._save(); await tick();
    const late = conv(cx2, 'sess-a-late-' + (++worlds), { createdAt: Date.now() + 1 }); await tick();
    const d = cx2.am.poolMemberOfSession(cx2.P, late);
    return { follower: answers(w2, sF), one: one.id ?? null, unplaced: !!one.unplaced, derived: cx2.name(d.id), origin: d.origin }; };
  const now = await run(AccountManager);
  ck(`(A) r6464 5.: a pool's DEFAULT left unplaced — its follower (no link of its own) answers «no member» everywhere (${JSON.stringify(now.follower)}), the one answer no member (${now.one}, unplaced ${now.unplaced}); a held process started after it is named by no default row (${now.derived}, ${now.origin})`, Object.values(now.follower).every((x) => x === null) && now.one === null && now.unplaced && now.derived === 'nobody' && now.origin === 'unknown', now);
  const AMder = amCopy("        if (before) id = before.unplaced ? null : (after && after.from && after.from !== before.to ? null : before.to);", "        if (before) id = after && after.from && after.from !== before.to ? null : before.to;", 'the derivation taking the removed member', 'derive-base');
  const red = await run(AMder);
  ck(`(A) RED: a derivation that takes an unplaced default row's member names the removed member (${red.derived})`, red.derived === 'A', red); }
{ // 5. the backfill refuses the unplaced row WHILE THE OTHER ROWS STILL MIGRATE
  const LB = require(path.join(REPO, 'src/ledger-slot-backfill.js'));
  const idx = LB.indexTransitions([{ sessionId: 's-x', poolId: 'p1', from: null, to: 'm-a', at: 100, why: 'spawn' }, { sessionId: 's-x', poolId: 'p1', from: 'm-a', to: 'm-a', at: 200, why: 'unplaced', unplaced: true }, { sessionId: 's-y', poolId: 'p1', from: null, to: 'm-b', at: 100, why: 'spawn' }]);
  const keyMap = { get: () => null }; const ctx = { keyMap: new Map([['s-x', [{ key: 's-x', from: 0 }]], ['s-y', [{ key: 's-y', from: 0 }]]]), ledIdx: idx, cleanBySid: new Map() };
  let a = null, b = null, c = null; try { a = LB.slotRecordFor({ sid: 's-x', ts: 250, pool: 'p1' }, ctx); b = LB.slotRecordFor({ sid: 's-x', ts: 150, pool: 'p1' }, ctx); c = LB.slotRecordFor({ sid: 's-y', ts: 250, pool: 'p1' }, ctx); } catch (e) { a = { threw: e.message }; }
  ck(`(A) r6464 5.: the backfill refuses a reading after the unplaced row by name (${a && (a.why || a.slot || a.threw)}) while a reading before it (${b && (b.slot || b.why)}) and another conversation's (${c && (c.slot || c.why)}) still migrate`, !!a && !a.slot && /no member/.test(String(a.why || '')) && !!b && b.slot === 'm-a' && !!c && c.slot === 'm-b', { a, b, c }); }
{ // r6490 (f): the backfill leg's RED — the migration without its refusal re-keys the reading after the unplaced row to the removed member
  const lbText = fs.readFileSync(path.join(REPO, 'src/ledger-slot-backfill.js'), 'utf8');
  const LBold = M.load('src/ledger-slot-backfill.js', anchored(lbText, '  if (led && led.unplaced) return { why:', '  if (false) return { why:', 'the backfill without its refusal'), 'backfill-base');
  const bf = (() => { const idx = LBold.indexTransitions([{ sessionId: 's-x', poolId: 'p1', from: null, to: 'm-a', at: 100, why: 'spawn' }, { sessionId: 's-x', poolId: 'p1', from: 'm-a', to: 'm-a', at: 200, why: 'unplaced', unplaced: true }]);
    const ctx = { keyMap: new Map([['s-x', [{ key: 's-x', from: 0 }]]]), ledIdx: idx, cleanBySid: new Map() };
    try { return LBold.slotRecordFor({ sid: 's-x', ts: 250, pool: 'p1' }, ctx); } catch (e2) { return { threw: e2.message }; } })();
  ck(`(A) RED (r6490 (f); r6505 (1): pinned to the slot it re-keys): the migration without its refusal files the reading after the unplaced row under the removed member («${bf && (bf.slot || bf.why || bf.threw)}»)`, !!bf && bf.slot === 'm-a', bf); }
{ // 5. the mark is written ONLY inside the one writer (a third writer of the mark alone goes red)
  const writersOf = (src) => { const out = []; let i = -1; while ((i = src.indexOf('this._markUnplaced(', i + 1)) >= 0) { const head = src.lastIndexOf('\n  _unplace(', i), next = src.lastIndexOf('\n  ', i); out.push(head > 0 && src.indexOf('\n  }\n', head) > i ? '_unplace' : 'elsewhere'); } return out; };
  const now = writersOf(accText);
  const planted = writersOf(accText.replace('  dropSessionPoolLink(poolId, sessKey, takeAway) {', '  dropSessionPoolLink(poolId, sessKey, takeAway) { this._markUnplaced(this.get(poolId), sessKey, null, null);'));
  ck(`(A) r6464 5.: the mark is written only inside the one writer (${now.join(',')})`, now.length === 1 && now[0] === '_unplace', now);
  ck(`(A) RED: a third writer of the mark alone is caught (${planted.join(',')})`, planted.includes('elsewhere'), planted); }

// ── THE COST STAGE (主开发 r5792 (4), r6461): THE READING — tests only; no cure here ──
// The five cost rows, read from the parity table, in the eight scenes and a ninth of its own (H9, a provider member: r6511): recordUsageAttribution's line (the usage history's
// «which account from now on»: `acct` null is read there as THE MACHINE's OWN LOGIN) in its two forms — the conversation's
// process found (poolMemberOfSession) and not found (poolCurrentFor) — and resolveUsageKey (the live cost estimate). Each is set
// against the one answer, and beside it WHAT THE PROCESS REALLY BILLS, read from its start's own lines (the sign-in folder its
// start hands it), never from a resolver.
console.log('THE COST STAGE (r6461): the five cost rows against the one answer, and what the process really bills');
const COST_ROWS = [];
for (const m of parityText.matchAll(/^ {2}\['([^']+)', '([^']+)', '([^']+)', '([a-z]+)', (\d+)\]/gm)) if (m[4] === 'cost') COST_ROWS.push({ resolver: m[1], file: m[2], fn: m[3] });
ck(`the cost stage's rows are read from test-billing-slot-parity's ROWS (${COST_ROWS.length}: liveCostKeyFor's three (resolveUsageKey's until r12929 (a)), and the attribution writer's one: its default-member answer where the pool's default has no row, r6570 2., judged by the line it writes)`, COST_ROWS.length === 4 && COST_ROWS.filter((r) => /usage-attribution\.js$/.test(r.file)).length === 1 && COST_ROWS.filter((r) => r.resolver === 'liveCostKeyFor').length === 3, COST_ROWS);
const UA = require(path.join(REPO, 'src/server/usage-attribution.js'));
const MACHINE = 'the machine\'s own login';
// 主开发 r6511 (i): THE SCENE THE CENSUS LACKED — a PROVIDER member (the release's r1516, row B-d578): a spawn that landed on a provider
// holds it whatever the harness (its key rides the process's environment); ws-create stamps it; the record carries no provider hold
// (unit (B)'s one writer refuses a provider member by design). THE ONE ANSWER is the one reply's own order: THE PROCESS's HOLD FIRST,
// then the record — for H1…H8 the same as the record (no hold, or the record carries it), for H9 the provider
const PROVIDER = { id: 'pv-diff-router', kind: 'openai-chat', label: 'Router', models: [{ id: 'router-1' }], modelsSource: 'manual' };
const COST_SCENES = [...SCENES, { key: 'H9', what: 'a hot Claude pool, a spawn that landed on a PROVIDER member: linked to A as every spawn of the pool, stamped on the provider as ws-create stamps a provider spawn', make: async (W) => {
  const w = W(); w.am.setProviderLookup((acct) => (acct && acct.id === PROVIDER.id ? PROVIDER : null));
  const name0 = w.name; w.name = (x) => (x === PROVIDER.id ? 'R (the provider)' : name0(x));
  const sid = 'sess-diff-h9'; w.am.ensureSessionPoolLink(w.P, sid, w.id.A, { why: 'spawn' }); await tick();
  return { w, s: conv(w, sid, { _heldPoolMember: PROVIDER.id, _heldPoolOrigin: 'provider' }) }; }, W: (AMC) => world({ AMC }) }];
const holdOfS = (w, s) => { const h = typeof s._heldPoolMember === 'string' ? s._heldPoolMember : null; if (!h) return null; const prov = !w.am.get(h) && w.am.memberProviderOf(h); if (prov && prov.known !== false) return h; return w.backend === 'codex' && w.am.get(h) ? h : null; };
const lineOf = (w, s, found, { UAm = UA, key = true } = {}) => {   // the line recordUsageAttribution writes (a stand-in history captures it; the writer is the product's)
  const got = [], act = new Map(), cs = `cs-${s._webuiId}-${found ? 'found' : 'lost'}`;
  if (found) { s.claudeSessionId = cs; act.set(s._webuiId, s); }
  const sockName = key && /^sess-/.test(s._webuiId) ? 'cw-' + s._webuiId.slice('sess-'.length) : null;   // the session-meta writer's own key (ws-create: 'cw-' + id after «sess-»)
  UAm.create({ activeSessions: act, accounts: w.am, usageHistory: { recordAttribution: (e) => got.push(e) } }).recordUsageAttribution({ claudeSessionId: cs, accountId: w.P, heldPoolMember: s._heldPoolMember || null }, { sockName });   // the session's own record, as session-stdout hands it (its held field among it)
  return got.length ? (got[0].acct == null ? MACHINE : got[0].acct) : 'no line';
};
const billsOf = (key, w, s) => {   // read from the start's own lines: the sign-in folder the start hands the process
  if (key === 'H9') return { id: s._heldPoolMember, how: 'its start\'s own stamp: a pooled spawn that landed on a provider (ws-create stamps it); the provider\'s key rides the process\'s environment, its link is never read' };
  if (w.backend === 'codex') return { id: s._heldPoolMember || ((w.am.slotTransitions.slotAt(null, Number(s.createdAt), { poolId: w.P }) || {}).id) || null, how: 'CODEX_HOME = the pool\'s own folder, made canonical at its start: the member the default named then, held for its life' };
  try { return { id: path.basename(fs.realpathSync(w.am.sessionPoolLinkPath(w.P, s._webuiId))), how: 'CLAUDE_CONFIG_DIR = its own link: the member its credential file is read from' }; } catch { }
  if (key === 'H6') return { id: w.id.A, how: 'its link and the removed member\'s folder are gone: a process running BEFORE the unplacing holds that member\'s sign-in in memory until it must read the file again (then none); a start AFTER it is placed on a listed member or refused by name' };
  try { return { id: path.basename(fs.realpathSync(w.am._poolLinkDir(w.am.get(w.P)))), how: 'CLAUDE_CONFIG_DIR = the pool\'s own link: the default\'s member' }; } catch { return { id: null, how: 'no sign-in file' }; }
};
const COST = {};
for (const sc of COST_SCENES) {
  const { w, s } = await sc.make(() => sc.W(AccountManager)(engX));
  let rk = null; await quiet(async () => { try { rk = w.eng.resolveUsageKey(s) ?? null; } catch (e) { rk = 'THREW ' + (e && e.message); } });
  await tick();   // a held process's memo row lands a turn after its first answer
  const found = await quiet(async () => lineOf(w, s, true)), lost = await quiet(async () => lineOf(w, s, false));
  let lk = null; await quiet(async () => { try { lk = w.eng.liveCostKeyFor(s) ?? null; } catch (e) { lk = 'THREW ' + (e && e.message); } });   // B-87fd's remainder (r12929 (a)): the live cost's ONE key, as its three sites ask it
  await tick();
  const one = holdOfS(w, s) || ((w.am.slotTransitions.slotAt(s._webuiId, Date.now(), { poolId: w.P }) || {}).id ?? null);   // r6511: the process's hold first, then the record
  const b = billsOf(sc.key, w, s);
  COST[sc.key] = { w, one, found, lost, rk, lk, bills: b };
}
const nameC = (w, x) => (x === MACHINE || x === 'no line' ? x : w.name(x));
const costAns = { 'poolMemberOfSession': 'found', 'poolCurrentFor': 'lost', 'resolveUsageKey': 'rk', 'liveCostKeyFor': 'lk' };   // r12929 (a): the live estimate's three rows are liveCostKeyFor's
const costParts = new Set();
console.log('  scene · one answer · the line (process found) · the line (not found) · resolveUsageKey · WHAT THE PROCESS REALLY BILLS (its start\'s own lines)');
for (const sc of COST_SCENES) { const c = COST[sc.key]; console.log(`  ${sc.key} · ${c.w.name(c.one)} · ${nameC(c.w, c.found)} · ${nameC(c.w, c.lost)} · ${c.w.name(c.rk)} · ${c.w.name(c.bills.id)} — ${c.bills.how}`); }
// the writer's row (r6570 2.) is judged by the line it writes: «no line» where there is no member
for (const r of COST_ROWS) for (const sc of COST_SCENES) { const c = COST[sc.key], a = c[costAns[r.resolver]], want = /usage-attribution\.js$/.test(r.file) && c.one === null ? 'no line' : c.one; if (a !== want) { costParts.add(`${r.resolver}|${sc.key}`); console.log(`  ✗ ${r.resolver} | ${r.file} | ${r.fn} — ${sc.key}: it names ${nameC(c.w, a)}, the one answer ${c.w.name(c.one)}; the process really bills ${c.w.name(c.bills.id)}`); } }
// THE KNOWN PARTINGS (this reading; the cure waits for the coordinator's word): row|scene → what a person is shown wrongly
// THE CURE (主开发 r6485): the writer takes the one answer — no parting is left (the reading's eight, H9's among them, are its red below)
const OWED_COST = {};
const owedC = new Set(Object.keys(OWED_COST));
for (const p of [...costParts].sort()) ck(`COST parting ${p}: listed as known (${OWED_COST[p] || 'NOT LISTED: a new parting'})`, owedC.has(p));
for (const p of [...owedC].sort()) ck(`COST known ${p}: still parts`, costParts.has(p));
ck('COST: the live estimate\'s three rows (liveCostKeyFor since r12929 (a); resolveUsageKey before it) agree with the one answer in every scene — and resolveUsageKey itself still does (since (A) and (B))', COST_SCENES.every((sc) => COST[sc.key].lk === COST[sc.key].one && COST[sc.key].rk === COST[sc.key].one), Object.fromEntries(COST_SCENES.map((sc) => [sc.key, [COST[sc.key].lk, COST[sc.key].rk, COST[sc.key].one]])));
const BILLS = { H1: 'B', H2: 'B', H3: 'B', H4: 'B', H5: 'A', H6: 'A', H7: 'A', H8: 'A', H9: 'R (the provider)' };   // read from each start's own lines (H6: the running process's sign-in in memory)
ck(`COST: what each process really bills, read from its start's own sign-in folder, is the table's column (${COST_SCENES.map((sc) => sc.key + ' ' + COST[sc.key].w.name(COST[sc.key].bills.id)).join(', ')})`, COST_SCENES.every((sc) => COST[sc.key].w.name(COST[sc.key].bills.id) === BILLS[sc.key]), Object.fromEntries(COST_SCENES.map((sc) => [sc.key, COST[sc.key].w.name(COST[sc.key].bills.id)])));
ck('COST (the cure): the line, found or not found, names what the process really bills in every scene where the record answers — and the unplaced conversation (H6) gets NO line in either form (the line in force stays: the removed member its running process still bills)',
  ['H1', 'H2', 'H3', 'H4', 'H5', 'H7', 'H8', 'H9'].every((k) => COST[k].found === COST[k].bills.id && COST[k].lost === COST[k].bills.id) && COST.H6.found === 'no line' && COST.H6.lost === 'no line', Object.fromEntries(COST_SCENES.map((sc) => [sc.key, { found: nameC(COST[sc.key].w, COST[sc.key].found), lost: nameC(COST[sc.key].w, COST[sc.key].lost), bills: COST[sc.key].w.name(COST[sc.key].bills.id) }])));
{ // THE CURE's RED and its legs (主开发 r6485): the old writer (its own resolution: poolMemberOfSession found, poolCurrentFor not found)
  const uaText = fs.readFileSync(path.join(REPO, 'src/server/usage-attribution.js'), 'utf8');
  const CURE = "      const one = oneAnswerFor(acct, sessKey);\n      if (!one.write) return;   // no line: the one in force stays (the record cannot answer, or the conversation has no member)\n      acct = one.id;\n";
  // the writer BEFORE the cure, whole: the not-found road had no key (the sockName line is the cure's too), then the old line
  const SOCK = "      // B-87fd (3), the cost stage's cure (主开发 r6485): a process not found is asked by its record's key (its sockName names it)\n      if (!sessKey && typeof sockName === 'string' && sockName.startsWith('cw-')) sessKey = 'sess-' + sockName.slice('cw-'.length);\n";
  const CURE_END = '      acct = one.id;\n', cureAt = uaText.indexOf(SOCK), CURE_ALL = cureAt >= 0 && uaText.indexOf(CURE_END, cureAt) > cureAt ? uaText.slice(cureAt, uaText.indexOf(CURE_END, cureAt) + CURE_END.length) : SOCK + CURE;   // r6511: the hold's lines sit between them
  const UAold = M.load('src/server/usage-attribution.js', anchored(uaText, CURE_ALL, "      acct = (live ? accounts.poolMemberOfSession(acct, live, sessKey).id : accounts.poolCurrentFor(acct, sessKey)) || null;\n", 'the writer before the cure'), 'attribution-base');   // stale-pins: kept (the red's own text: the writer before the cure)
  const parts = [];
  for (const sc of COST_SCENES) { const { w, s } = await sc.make(() => sc.W(AccountManager)(engX)); await quiet(async () => { try { w.eng.resolveUsageKey(s); } catch { } }); await tick();
    const one = holdOfS(w, s) || ((w.am.slotTransitions.slotAt(s._webuiId, Date.now(), { poolId: w.P }) || {}).id ?? null);
    for (const found of [true, false]) { const x = await quiet(async () => lineOf(w, s, found, { UAm: UAold })); const want = one === null ? 'no line' : one; if (x !== want) parts.push(`${sc.key}:${found ? 'found' : 'lost'}`); } }
  ck(`COST RED: the writer before the cure parts from the one answer where the reading said (${parts.join(', ')})`, ['H1:lost', 'H2:lost', 'H4:lost', 'H6:found', 'H6:lost', 'H7:lost', 'H8:lost', 'H9:lost'].every((p) => parts.includes(p)), parts);
  // no record to ask: no key (a process not found with no sockName), or a held ledger — NO line (the old writer wrote the default)
  const { w: w1, s: s1 } = await SCENES.find((x) => x.key === 'H4').make(() => world({})(engX));
  const noKey = lineOf(w1, s1, false, { key: false }), noKeyOld = lineOf(w1, s1, false, { key: false, UAm: UAold });
  const { w: w2, s: s2 } = await SCENES.find((x) => x.key === 'H4').make(() => world({})(engX));
  w2.am.slotTransitions.all = () => { throw Object.assign(new Error('the ledger is held'), { code: LEDGER_HELD }); };
  const heldL = lineOf(w2, s2, true);
  ck(`COST: where the record cannot answer — no key to ask it by (${noKey}), or the ledger held (${heldL}) — NO line is written: the line in force stays, and the next write of the live process writes it`, noKey === 'no line' && heldL === 'no line', { noKey, heldL });
  ck(`COST RED: the writer before the cure wrote the pool's DEFAULT there (${nameC(w1, noKeyOld)})`, noKeyOld === w1.id.A, noKeyOld);
  // r6511 (ii): A PROVIDER-HELD conversation, its process NOT found — written as the provider, from the held field of the session's own
  // record the writer is handed. RED: the writer that reads the hold only from a live process names the record's link member (A)
  { const H9 = COST_SCENES.find((x) => x.key === 'H9');
    const { w: w9, s: s9 } = await H9.make(() => H9.W(AccountManager)(engX));
    const UAfresh = M.load('src/server/usage-attribution.js', uaText, 'attribution-fresh', { same: true });   // a copy of its own: the table's run above already wrote this conversation's line (the writer's once-per-account memory)
    const lost9 = lineOf(w9, s9, false, { UAm: UAfresh });
    const UAlive = M.load('src/server/usage-attribution.js', anchored(uaText, "      const stamp = live ? (live._heldPoolMember || null) : ((meta && meta.heldPoolMember) || null);", "      const stamp = live ? (live._heldPoolMember || null) : null;", 'the hold read from a live process only'), 'attribution-live-hold');
    const lost9r = lineOf(w9, s9, false, { UAm: UAlive });
    ck(`COST r6511 (ii): a provider-held conversation, its process not found, is written as its provider from its own record's held field (${w9.name(lost9)})`, lost9 === PROVIDER.id, lost9);
    ck(`COST RED: the hold read from a live process only names the record's link member (${w9.name(lost9r)})`, lost9r === w9.id.A, lost9r); }
  // r6511 (iii): A HOLD THAT NAMES A MEMBER WHICH NO LONGER EXISTS (an account deleted, a provider the store no longer holds) — NO line,
  // never a deleted name; said once. RED: the hold taken without asking whether its member exists writes the deleted name
  { const H7 = SCENES.find((x) => x.key === 'H7');
    const gone = async (UAm) => { const { w, s } = await H7.make(() => H7.W(AccountManager)(engX)); const out = [];
      for (const stamp of ['cx-deleted-member', 'pv-diff-gone']) { s._heldPoolMember = stamp; out.push(lineOf(w, s, false, { UAm })); }
      return { out, w }; };
    const said = [], ol = console.log; console.log = (...x) => said.push(x.join(' '));
    let now = null; try { now = await gone(UA); await gone(UA); } finally { console.log = ol; }
    const goneLines = said.filter((l) => /a member that no longer exists — no attribution line written/.test(l));
    const UAany = M.load('src/server/usage-attribution.js', anchored(uaText, "  if (!acct && !prov) return { gone: true };", "  if (!acct && !prov) return { id: stamp };", 'a hold taken without asking whether its member exists'), 'attribution-any-hold');
    const red = await quiet(async () => gone(UAany));
    ck(`COST r6511 (iii): a hold naming a deleted account or a provider the store no longer holds writes NO line (${now.out.join(', ')}), said once each (${goneLines.length} journal lines over two writes of each)`, now.out.every((x) => x === 'no line') && goneLines.length === 2, { out: now.out, said: goneLines });
    ck(`COST RED: the hold taken without asking whether its member exists writes the deleted names (${red.out.join(', ')})`, red.out[0] === 'cx-deleted-member' && red.out[1] === 'pv-diff-gone', red.out);
    // r6570 5.: the said-once memory's RED — a writer that says it at every write says it four times over the same two runs (the premise:
    // H7's conversation name is the same fixed id in both runs, so the two runs ask the same conversation and stamp)
    const UAevery = M.load('src/server/usage-attribution.js', anchored(uaText, '  if (_holdGoneSaid.has(k)) return;', '  if (false) return;', 'a gone hold said at every write'), 'attribution-said-every');
    const said2 = []; console.log = (...x) => said2.push(x.join(' '));
    try { await gone(UAevery); await gone(UAevery); } finally { console.log = ol; }
    const every = said2.filter((l) => /a member that no longer exists — no attribution line written/.test(l)).length;
    ck(`COST RED (r6570 5.): a gone hold said at every write is said ${every} times over the same four writes`, every === 4, every);
    ck('COST (r6570 3.): the gone hold\'s one journal line says where that cost shows in the Usage window — the line in force (a removed account\'s row) or, with none, the machine\'s own login («Claude CLI login» / «Codex CLI login»)', goneLines.length > 0 && /under the line in force \(a removed account's row: «history kept»\), or, with none, under «Claude CLI login» \/ «Codex CLI login», the machine's own login/.test(goneLines[0]), goneLines[0]); }
  // r6570 1.: THE RECORD LAGS THE LINK — a move whose row did NOT land (the record's write failed): a hot process follows its link to B
  // while the record keeps A. No line (as for a record that cannot be read), said once; once a row of it lands, the line is B again.
  // RED: the writer that trusts the record past a failed write names A, the member the process no longer bills
  { const lag = async (UAm) => { const H1 = SCENES.find((x) => x.key === 'H1'); const w = H1.W(AccountManager)(engX), sid = 'sess-diff-lag'; w.am.ensureSessionPoolLink(w.P, sid, w.id.A, { why: 'spawn' }); await tick();
      const s = conv(w, sid), st = w.am.slotTransitions;
      notHandedOn(st, () => w.am.ensureSessionPoolLink(w.P, sid, w.id.B, { why: 'auto-switch' }));   // the row is not written
      await tick(); const link = path.basename(fs.realpathSync(w.am.sessionPoolLinkPath(w.P, sid)));
      const before = lineOf(w, s, true, { UAm }), before2 = lineOf(w, s, false, { UAm });
      w.am.ensureSessionPoolLink(w.P, sid, w.id.B, { why: 'auto-switch' }); await tick();   // a row of it lands
      const after = lineOf(w, Object.assign(conv(w, sid), { _webuiId: sid }), true, { UAm });
      return { w, link: w.name(link), before: nameC(w, before), before2: nameC(w, before2), after: nameC(w, after), failed: !!st.failedFor(sid, w.P) }; };
    const said = [], ol = console.log; console.log = (...x) => said.push(x.join(' '));
    let now = null; try { now = await lag(M.load('src/server/usage-attribution.js', uaText, 'attribution-lag', { same: true })); } finally { console.log = ol; }
    const lagLines = said.filter((l) => /did not land in the slot record/.test(l)).length;
    const UAtrust = M.load('src/server/usage-attribution.js', anchored(uaText, "  if (lag) { lagSaid(pool, sessKey, lag); return { write: false, why: 'record-lagging' }; }", "  if (false) { lagSaid(pool, sessKey, lag); return { write: false, why: 'record-lagging' }; }", 'the writer that trusts the record past a failed write'), 'attribution-trust');
    const red = await quiet(async () => lag(UAtrust));
    ck(`COST r6570 1.: a move whose row did not land (the link on ${now.link}) — NO line, found (${now.before}) or not (${now.before2}), said once (${lagLines}); a row of it landed: ${now.after}`, now.link === 'B' && now.before === 'no line' && now.before2 === 'no line' && lagLines === 1 && now.after === 'B' && !now.failed, now);
    ck(`COST RED: the writer that trusts the record past a failed write names ${red.before}, the member the process no longer bills`, red.before === 'A', red); }
  // r6627: A CONVERSATION's OWN MOVE THAT DID NOT LAND is never answered by the pool default's later row — the conversation follows the
  // default (no row of its own), its own move to B fails to land (its link is on B), then the default moves A → B → A and both rows land:
  // the reply writes NO line; once a row of its own lands, the line is B. RED: the follow's comparison (a failure older than the row the
  // record answers with is not lagging) names A, the default, where the process bills B
  const OLD_LAG = "  const at = one ? Number(one.at) || 0 : 0;\n  for (const f of [st.failedFor(sessKey, pool), st.failedFor(null, pool)]) if (f && Number(f.at) > at && (!f.poolId || f.poolId === pool)) return f;\n  return null;\n}";   // stale-pins: kept (the red's own text: the follow's rule by time alone)
  const NEW_LAG_AT = uaText.indexOf('  const mine = (f) => f && (!f.poolId || f.poolId === pool);'), NEW_LAG_END = uaText.indexOf('\n}', NEW_LAG_AT) + 2;
  const UAlag0 = M.load('src/server/usage-attribution.js', anchored(uaText, uaText.slice(NEW_LAG_AT, NEW_LAG_END), OLD_LAG, 'the follow\'s comparison by time alone'), 'attribution-lag-by-time');
  const failOnce = (w, fn) => notHandedOn(w.am.slotTransitions, fn);
  { const ownFails = async (UAm) => { const H1 = SCENES.find((x) => x.key === 'H1'); const w = H1.W(AccountManager)(engX), sid = 'sess-diff-own-fail';
      const s = conv(w, sid); await tick();
      failOnce(w, () => w.am.ensureSessionPoolLink(w.P, sid, w.id.B, { why: 'auto-switch' })); await tick();   // its own move does not land
      w.am.setPoolTarget(w.P, w.id.B); await tick(); w.am.setPoolTarget(w.P, w.id.A); await tick();          // the default's two moves land
      const link = path.basename(fs.realpathSync(w.am.sessionPoolLinkPath(w.P, sid)));
      const ans = w.am.slotTransitions.latestAt(sid, { poolId: w.P }) || {};
      const found = lineOf(w, s, true, { UAm }), lost = lineOf(w, s, false, { UAm });
      w.am.ensureSessionPoolLink(w.P, sid, w.id.B, { why: 'auto-switch' }); await tick();   // a row of its own lands
      const after = lineOf(w, Object.assign(conv(w, sid), { _webuiId: sid }), true, { UAm });
      return { link: w.name(link), record: `${w.name(ans.id)} (${ans.scope})`, found: nameC(w, found), lost: nameC(w, lost), after: nameC(w, after) }; };
    const now = await quiet(async () => ownFails(M.load('src/server/usage-attribution.js', uaText, 'attribution-own-fail', { same: true })));
    const red = await quiet(async () => ownFails(UAlag0));
    ck(`COST r6627: its own move did not land (the link on ${now.link}), the default's later rows did (the record answers ${now.record}) — NO line, found (${now.found}) or not (${now.lost}); a row of its own landed: ${now.after}`, now.link === 'B' && now.record === 'A (default)' && now.found === 'no line' && now.lost === 'no line' && now.after === 'B', now);
    ck(`COST RED: the follow's comparison names ${red.found} (the default) where the process bills B`, red.found === 'A', red); }
  // r6627, the narrowing: A POOL DEFAULT's FAILED WRITE stands only against an answer taken from the default — a conversation that answers
  // from its OWN landed row still gets its line. RED: the follow's wide check writes none
  { const dfltFails = async (UAm) => { const H1 = SCENES.find((x) => x.key === 'H1'); const w = H1.W(AccountManager)(engX), sid = 'sess-diff-own-landed';
      w.am.ensureSessionPoolLink(w.P, sid, w.id.B, { why: 'spawn' }); await tick();   // its own row lands (B)
      failOnce(w, () => w.am.setPoolTarget(w.P, w.id.B)); await tick();             // the default's move does not land
      const s = conv(w, sid); const found = lineOf(w, s, true, { UAm }), lost = lineOf(w, s, false, { UAm });
      return { found: nameC(w, found), lost: nameC(w, lost), failed: !!w.am.slotTransitions.failedFor(null, w.P) }; };
    const now = await quiet(async () => dfltFails(M.load('src/server/usage-attribution.js', uaText, 'attribution-dflt-fail', { same: true })));
    const red = await quiet(async () => dfltFails(UAlag0));
    ck(`COST r6627: a default's failed write leaves a conversation that answers from its own landed row its line (${now.found}, ${now.lost})`, now.failed && now.found === 'B' && now.lost === 'B', now);
    ck(`COST RED: the follow's wide check writes none for it (${red.found}, ${red.lost})`, red.found === 'no line' && red.lost === 'no line', red); }
  // r6627: A DEFAULT LINK NAMING A MEMBER THAT IS GONE, in a pool with no rows — NO line, never a gone name. RED: a fallback that reads the
  // link's name without asking whether its member exists names the gone member
  { const goneDefault = async (UAm) => { const w = world({})(engX), sid = 'sess-diff-gone-default', st = w.am.slotTransitions;
      noRows(st);   // no row of the pool at all
      w.am._state.accounts = w.am._state.accounts.filter((a) => a.id !== w.id.A);   // the default's member is gone; its link still names it
      const s = conv(w, sid); return { found: nameC(w, lineOf(w, s, true, { UAm })), lost: nameC(w, lineOf(w, s, false, { UAm })), link: path.basename(fs.readlinkSync(w.am._poolLinkDir(w.am.get(w.P)))) === w.id.A }; };
    const now = await quiet(async () => goneDefault(M.load('src/server/usage-attribution.js', uaText, 'attribution-gone-default', { same: true })));
    const UAlinkName = M.load('src/server/usage-attribution.js', anchored(uaText, '    let d = null; try { d = accounts.poolCurrentFor(pool, sessKey) || null; } catch { d = null; }', "    let d = null; try { d = require('path').basename(require('fs').readlinkSync(accounts._poolLinkDir(accounts.get(pool)))) || null; } catch { d = null; }", 'a fallback that reads the link\'s name'), 'attribution-link-name');
    const red = await quiet(async () => goneDefault(UAlinkName));
    ck(`COST r6627: a default link naming a member that is gone, in a pool with no rows — NO line (${now.found}, ${now.lost})`, now.link && now.found === 'no line' && now.lost === 'no line', now);
    ck(`COST RED: a fallback that reads the link's name names the gone member (${red.found})`, red.found === 'A' && red.lost === 'A', red); }
  // r6642 (1): A KEPT FAILURE IS NAMED BY THE CONVERSATION AND ITS POOL, and the FIRST one is kept — a row of the same conversation
  // landing in ANOTHER pool never drops it, and a second failure never moves its time. RED: kept by the conversation alone, written over
  { const stText = fs.readFileSync(path.join(REPO, 'src/slot-transitions.js'), 'utf8');
    const kept = (STm) => { const dir = path.join(scratchDir('billing-slot-differential'), 'kept-fail-' + (++worlds)); fs.mkdirSync(dir, { recursive: true });
      const st = new STm.SlotTransitions({ dataDir: dir });
      notHandedOn(st, () => { st.record({ sessionId: 'sess-kf', poolId: 'pool-1', to: 'm-a', at: 1000, why: 'auto-switch' }); st.record({ sessionId: 'sess-kf', poolId: 'pool-1', to: 'm-b', at: 2000, why: 'auto-switch' }); });
      st.record({ sessionId: 'sess-kf', poolId: 'pool-2', to: 'm-a', at: 3000, why: 'spawn' });   // the same conversation's row lands in ANOTHER pool
      const f = st.failedFor('sess-kf', 'pool-1'); return { kept: !!f, at: f ? f.at : null }; };
    const now = kept(require(path.join(REPO, 'src/slot-transitions.js')));
    const STone = M.load('src/slot-transitions.js', anchored(anchored(stText, "const failKey = (sessionId, poolId) => `${sessionId || '__default__'}\\u0000${poolId || ''}`;", "const failKey = (sessionId, poolId) => `${sessionId || '__default__'}`;", 'kept by the conversation alone'), 'if (!F.has(fk)) F.set(fk,', 'F.set(fk,', 'a second failure written over the first'), 'slot-failkey-base');
    const red = kept(STone);
    ck(`COST r6642 (1): a conversation's failed write in one pool stays kept when its row lands in another pool (${now.kept}), its FIRST failure's time kept (${now.at})`, now.kept && now.at === 1000, now);
    ck(`COST RED: kept by the conversation alone, a row in another pool drops it (${red.kept})`, red.kept === false, red); }
  // r6642 (2): THE CHECK AT A START — a hot pool's move to B (the conversation's own) and a move of the default whose rows did not land; the
  // hub restarts (its kept failures were in memory); the first beat over the links (src/server/pool-links-beat.js, B-54e3 U1c) writes the links'
  // rows, and the writer names B. RED: a beat that compares nothing leaves the record on A, and the writer names A where the process bills B
  { const restart = async (AMC) => { const H1 = SCENES.find((x) => x.key === 'H1'); const w = H1.W(AccountManager)(engX), sid = 'sess-diff-restart';
      w.am.ensureSessionPoolLink(w.P, sid, w.id.A, { why: 'spawn' }); await tick();
      failOnce(w, () => { w.am.ensureSessionPoolLink(w.P, sid, w.id.B, { why: 'auto-switch' }); w.am.setPoolTarget(w.P, w.id.B); }); await tick();
      const am2 = new AMC({ dataDir: w.dataDir }); w.am = am2; await tick();   // the restart: a new manager over the same folder, no kept failure
      const before = am2.slotTransitions.latestAt(sid, { poolId: w.P }) || {};
      am2.sweepSessionPoolLinks(new Set([sid])); await tick();
      await require(path.join(REPO, 'src/server/pool-links-beat.js')).create({ accounts: am2, door: { readlink: (p) => fs.promises.readlink(p), names: (p) => fs.promises.readdir(p), ends: () => 0 }, held: () => [{ poolId: w.P, sessKey: sid }], log() { }, warn() { }, set: () => null, clear() { } }).beat(); await tick();
      const after = am2.slotTransitions.latestAt(sid, { poolId: w.P }) || {}, dRow = am2.slotTransitions.latestAt(null, { poolId: w.P }) || {};
      const line = lineOf(w, conv(w, sid), false, { UAm: M.load('src/server/usage-attribution.js', uaText, 'attribution-restart-' + (++worlds), { same: true }) });
      return { before: w.name(before.id), after: `${w.name(after.id)} (${after.scope}, ${after.why})`, dflt: `${w.name(dRow.id)} (${dRow.why})`, line: nameC(w, line) }; };
    const now = await quiet(async () => restart(AccountManager));
    const AMnoCheck = amCopy('      if (was !== to) rowed = !!st.record({ sessionId: sessKey, poolId, from: was, to, at: Date.now(), why, seen: true });\n', '', 'the first beat without the check', 'no-start-check');
    const red = await quiet(async () => restart(AMnoCheck));
    ck(`COST r6642 (2): after a restart the record answered ${now.before}; the check of the first beat wrote the links' rows — its own ${now.after}, the default ${now.dflt} — and the writer names ${now.line}`, now.before === 'A' && now.after === 'B (session, start-check)' && now.dflt === 'B (start-check)' && now.line === 'B', now);
    ck(`COST RED: a first beat without the check leaves the record on ${red.after.split(' ')[0]}, and the writer names ${red.line} where the process bills B`, red.line === 'A', red); }
  // r6570 2.: A DEFAULT FOLLOWER IN A POOL WHOSE DEFAULT HAS NO ROW (a pool older than the record, never moved): the line names the default
  // member, as the release wrote it — never «no line», which the history reads as the machine's own login. RED: the cure before this follow
  { const follower = async (UAm) => { const w = world({})(engX), sid = 'sess-diff-old-pool'; const st = w.am.slotTransitions;
      noRows(st);   // the pool and its default are older than the record: no row of it at all
      const s = conv(w, sid); const found = lineOf(w, s, true, { UAm }), lost = lineOf(w, s, false, { UAm });
      return { found: nameC(w, found), lost: nameC(w, lost), dflt: w.name(w.am.poolCurrent(w.P)), rows: st.all().filter((r) => r.poolId === w.P).length }; };
    const now = await quiet(async () => follower(M.load('src/server/usage-attribution.js', uaText, 'attribution-old-pool', { same: true })));
    const UAnone = M.load('src/server/usage-attribution.js', anchored(uaText, "    return d ? { write: true, id: d, why: 'no-row-default' } : { write: false, why: 'no-row' };", "    return { write: false, why: 'no-row' };", 'the cure before this follow: no row, no line'), 'attribution-no-row');
    const red = await quiet(async () => follower(UAnone));
    const UH3 = require(path.join(REPO, 'src/usage-history.js')).UsageHistory, h3 = Object.create(UH3.prototype); h3._resolveAccount = () => null;
    const machine = h3._acctAt('s-old', 5_000_000, {}, 'pool-abcdef');
    ck(`COST r6570 2.: a default follower in a pool whose default has no row (${now.rows} rows of it) is written as the default member, found (${now.found}) and not found (${now.lost})`, now.rows === 0 && now.found === now.dflt && now.lost === now.dflt && now.dflt === 'A', now);
    ck(`COST RED: the cure before this follow writes no line there (${red.found}, ${red.lost}), and a conversation with no line is counted under the machine's own login (${machine === null ? 'null' : machine})`, red.found === 'no line' && red.lost === 'no line' && machine === null, { red, machine }); }
  // r6570 4.: THE RECORD's READ IS NOT A WRITE — the writer asks the latest-row index; the same answer as slotAt in every scene, and on a
  // long stand-in (20000 rows) the index is built once and kept as a row lands (no row walked a write). RED: an index not kept as a row lands
  { const STm = require(path.join(REPO, 'src/slot-transitions.js'));
    const same = [];
    for (const sc of COST_SCENES) { const { w, s } = await sc.make(() => sc.W(AccountManager)(engX)); await tick(); const st = w.am.slotTransitions;
      const a = st.latestAt(s._webuiId, { poolId: w.P }), b = st.slotAt(s._webuiId, Date.now(), { poolId: w.P }); if (JSON.stringify(a) !== JSON.stringify(b)) same.push(`${sc.key}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`); }
    ck(`COST r6570 4.: the latest-row index answers as slotAt in all nine scenes (${same.length ? same.join('; ') : 'the same'})`, same.length === 0, same);
    const long = (ST) => { const dir = path.join(scratchDir('billing-slot-differential'), 'long-ledger-' + (++worlds)); fs.mkdirSync(dir, { recursive: true }); const N = 20000, T0 = Date.now() - N * 10;
      fs.writeFileSync(path.join(dir, 'slot-transitions.jsonl'), Array.from({ length: N }, (_, i) => JSON.stringify({ sessionId: i % 4 ? `sess-long-${i % 500}` : null, poolId: 'pool-long', from: null, to: i % 2 ? 'm-a' : 'm-b', at: T0 + i * 10, why: 'spawn' })).join('\n') + '\n');
      const st = new ST({ dataDir: dir, max: 1e9 }); const ask = () => st.latestAt('sess-long-7', { poolId: 'pool-long' });
      const a1 = ask(), b0 = st._st.latestBuilds; st.record({ sessionId: 'sess-long-7', poolId: 'pool-long', from: 'm-b', to: 'm-c', at: Date.now(), why: 'auto-switch' });
      const a2 = ask(), b1 = st._st.latestBuilds, ref = st.slotAt('sess-long-7', Date.now(), { poolId: 'pool-long' });
      return { rows: st.all().length, first: a1 && a1.id, after: a2 && a2.id, builds: b1 - b0 + 1, same: JSON.stringify(a2) === JSON.stringify(ref) }; };
    const now = long(STm.SlotTransitions);
    const stText = fs.readFileSync(path.join(REPO, 'src/slot-transitions.js'), 'utf8');
    const STold = M.load('src/slot-transitions.js', anchored(stText, "        if (!sorted && st.latest && st.latestRows === prevRows) {", "        if (false) {", 'an index not kept as a row lands'), 'slot-index-base');
    const red = long(STold.SlotTransitions);
    ck(`COST r6570 4.: on a long stand-in (${now.rows} rows) the index is built ${now.builds} time over a first ask, a row landing and a second ask (${now.first} → ${now.after}), slotAt's own answer`, now.rows === 20001 && now.builds === 1 && now.after === 'm-c' && now.same, now);
    ck(`COST RED: an index not kept as a row lands is built again (${red.builds} times)`, red.builds === 2 && red.after === 'm-c', red); }
  // r6570 5.: A CONVERSATION MOVED BETWEEN TWO REPLIES — the first line on the old member, the second on the new, and the history counts each
  // request by its time. RED: a writer that remembers the conversation and not its account writes no second line
  { const moved = async (UAm) => { const H1 = SCENES.find((x) => x.key === 'H1'); const w = H1.W(AccountManager)(engX), sid = 'sess-diff-moved'; w.am.ensureSessionPoolLink(w.P, sid, w.id.A, { why: 'spawn' }); await tick();
      const got = [], s = conv(w, sid); s.claudeSessionId = 'cs-moved'; const act = new Map([[sid, s]]);
      const W = UAm.create({ activeSessions: act, accounts: w.am, usageHistory: { recordAttribution: (e) => got.push(e) } });
      W.recordUsageAttribution({ claudeSessionId: 'cs-moved', accountId: w.P }, { sockName: 'cw-diff-moved' }); await tick();
      w.am.ensureSessionPoolLink(w.P, sid, w.id.B, { why: 'auto-switch' }); await tick();
      W.recordUsageAttribution({ claudeSessionId: 'cs-moved', accountId: w.P }, { sockName: 'cw-diff-moved' });
      return { w, lines: got.map((e) => w.name(e.acct)), got }; };
    const now = await quiet(async () => moved(M.load('src/server/usage-attribution.js', uaText, 'attribution-moved', { same: true })));
    const UH4 = require(path.join(REPO, 'src/usage-history.js')).UsageHistory, h4 = Object.create(UH4.prototype); h4._resolveAccount = () => null;
    const attrib = { 'cs-moved': now.got.map((e) => ({ ts: e.ts, acct: e.acct, pool: e.pool })) };
    const t1 = now.got[0] && now.got[0].ts, t2 = now.got[1] && now.got[1].ts;
    const between = t1 ? h4._acctAt('cs-moved', t1 + Math.max(0, Math.floor((t2 - t1) / 2)), attrib, now.got[0].pool) : null, later = t2 ? h4._acctAt('cs-moved', t2 + 1000, attrib, now.got[0].pool) : null;
    const UAconv = M.load('src/server/usage-attribution.js', anchored(uaText, "  const attribKey = (acct || '') + '|' + (pool || '');", "  const attribKey = 'the conversation';", 'a writer that remembers the conversation, not its account'), 'attribution-conv-memory');
    const red = await quiet(async () => moved(UAconv));
    ck(`COST r6570 5.: a conversation moved between two replies — the first line names ${now.lines[0]}, the second ${now.lines[1]}; a request between them counts under ${now.w.name(between)}, one after under ${now.w.name(later)}`, now.lines.join() === 'A,B' && between === now.w.id.A && later === now.w.id.B, { lines: now.lines, between, later });
    ck(`COST RED: a writer that remembers the conversation and not its account writes one line (${red.lines.join(',')})`, red.lines.join() === 'A', red.lines); }
  // r6570 5.: THE CONVERSATION's OWN STDOUT ROAD hands its socket name to the writer, and the writer's rule back to the record's name is the
  // start's own rule (ws-create names the socket from the conversation's id). RED: the call without its socket name; a start that names it otherwise
  { const ssText = fs.readFileSync(path.join(REPO, 'src/server/session-stdout.js'), 'utf8'), wcText = fs.readFileSync(path.join(REPO, 'src/ws-create.js'), 'utf8');
    const hands = (txt) => /recordUsageAttribution\(meta, \{ sockName \}\)/.test(txt);
    const tie = (wc, ua) => { const m = /const sockName = '([^']+)' \+ id\.slice\('([^']+)'\.length\);/.exec(wc); return !!m && ua.includes(`'${m[2]}' + sockName.slice('${m[1]}'.length)`) && ua.includes(`sockName.startsWith('${m[1]}')`); };
    ck('COST r6570 5.: session-stdout hands the conversation\'s socket name to the writer (its own call line)', hands(ssText));
    ck('COST RED: the call without its socket name is caught (every not-found write would become «no line»)', !hands(ssText.replace('recordUsageAttribution(meta, { sockName })', 'recordUsageAttribution(meta)')));
    ck('COST r6570 5.: the writer\'s rule from a socket name back to the record\'s name is the inverse of the start\'s own rule (ws-create)', tie(wcText, uaText));
    ck('COST RED: a start that names its socket otherwise is caught', !tie(wcText.replace("const sockName = 'cw-' + id.slice('sess-'.length);", "const sockName = 'cx-' + id.slice('sess-'.length);"), uaText)); }
  // an unplaced conversation: no line; a request its still-running process makes after the unplacing stays under the removed member
  const UH2 = require(path.join(REPO, 'src/usage-history.js')).UsageHistory, h2 = Object.create(UH2.prototype); h2._resolveAccount = () => null;
  const tLine = 1_000_000, after = h2._acctAt('s6', tLine + 3_600_000, { s6: [{ ts: tLine, acct: 'm-removed', pool: 'pool-abcdef' }] }, 'pool-abcdef');
  ck(`COST: no line at the unplacing — a request its still-running process makes after it is counted under the line in force, the removed member (${after}), never the machine's own login`, after === 'm-removed' && COST.H6.found === 'no line', after); }
{ // r6461 (ii): a start AFTER the unplacing — placed on a listed member (a new link) or refused by name; never without a sign-in, never the machine's login
  const { w, s } = await SCENES.find((x) => x.key === 'H6').make(() => world({})(engX));
  let r = null, err = null; try { r = await quiet(async () => w.am.resolveForSpawn(w.P, 'claude', { sessionKey: s._webuiId })); } catch (e) { err = e; }
  const envDir = r && r.localEnv ? Object.values(r.localEnv)[0] : null;
  let to = null; try { to = envDir ? path.basename(fs.realpathSync(envDir)) : null; } catch { to = null; }
  ck(`COST (ii): a start after the unplacing is placed on a listed member, its sign-in folder its new link to that member (${w.name(to)}; the mark ${w.am.unplacedOf(w.P, s._webuiId) ? 'still set' : 'cleared'}) — or refused by name (${err ? err.message.slice(0, 60) : 'not refused'}); never started without a sign-in, never on the machine's login`, (!!to && !!w.am.get(to) && !w.am.unplacedOf(w.P, s._webuiId)) || (!!err && !r), { to, err: err && err.message }); }
{ // r6461 (item 4's fact): a request BEFORE a conversation's first line, on the release (usage-history's own reader)
  const UH = require(path.join(REPO, 'src/usage-history.js')).UsageHistory;
  const h = Object.create(UH.prototype); h._resolveAccount = () => null;
  const T = 10_000_000, attrib = { s1: [{ ts: T, acct: 'm-1', pool: 'pool-abcdef' }] };
  const inGrace = h._acctAt('s1', T - 5 * 60 * 1000, attrib, 'pool-abcdef'), older = h._acctAt('s1', T - 60 * 60 * 1000, attrib, 'pool-abcdef'), noLine = h._acctAt('s2', T, attrib, 'pool-abcdef');
  ck(`COST (item 4's fact): on the release a request before a conversation's FIRST line is counted under that line's account within 10 minutes of it (${inGrace}), else under the machine's own login (${older === null ? 'null' : older}); a conversation with no line at all is counted under the machine's own login (${noLine === null ? 'null' : noLine}) — so «no line» for a process not found moves its requests there unless a later line comes within 10 minutes`, inGrace === 'm-1' && older === null && noLine === null, { inGrace, older, noLine }); }

// ── THE READINGS STAGE (主开发 r6623): THE READING — tests only; no cure here ──
// The 47 rows of the readings stage, read from the parity table: where a usage reading, a wall or a request is FILED, and the account a
// live quota probe or a wall's verdict reads. Each row is asked for the live conversation in the nine scenes and set against the one
// answer (the one reply's own order, r6511: the process's hold first, then the record). A row whose subject is not the live conversation
// (a person's press for a pool, an ended conversation's payer, an account's probe, a helper) is HANDED: printed, not judged.
console.log('THE READINGS STAGE (r6623): the 47 rows against the one answer, scene by scene');
const READ_ROWS = [];
for (const m of parityText.matchAll(/^ {2}\['([^']+)', '([^']+)', '([^']+)', '([a-z]+)', (\d+)\]/gm)) if (m[4] === 'readings') READ_ROWS.push({ resolver: m[1], file: m[2], fn: m[3], n: Number(m[5]) });
ck(`the readings stage's rows are read from test-billing-slot-parity's ROWS (${READ_ROWS.length})`, READ_ROWS.length === 49, READ_ROWS.length);   // + U1c's one (a row's cache time: poolMemberOfSession as a list asks it, from memory)   // r9206: linkMemberOf's two rows are servedMemberOf's, and servedMemberOf's own test-world row   // + the turn wall's two (wallSlotFor@guardReadingTarget, heldPoolMemberFor@rejectionStampFor)
const RS = (s) => ({ ...s });   // each probe asks its own copy (readingSlotFor stamps the turn's reading slot on the session it is handed)
const RUN_R = {
  sessionBillingMember: RUN.sessionBillingMember, creditIdentityFor: RUN.creditIdentityFor, liveQuotaKeyFor: RUN.liveQuotaKeyFor, _wallScope: RUN._wallScope,
  readingSlotFor: (w, s) => (w.eng.readingSlotFor(RS(s)) || {}).key ?? null,
  heldPoolMemberFor: RUN.heldPoolMemberFor,   // the turn wall's L2 row (rejectionStampFor): the member the process holds, else it abstains
  rejectionSlotFor: (w, s) => (w.eng.rejectionSlotFor(RS(s)) || {}).key ?? null,
  requestSlotFor: (w, s) => (w.eng.requestSlotFor({ ...s, _lastRequestOutAt: Date.now() - 1 }) || {}).key ?? null,   // a request that left just now
  wallSlotFor: (w, s) => (w.eng.wallSlotFor(RS(s)) || {}).key ?? null,
  wallKeyFor: (w, s) => w.eng.wallKeyFor(RS(s)) ?? null,
  usageCacheKeyFor: (w, s) => w.eng.usageCacheKeyFor(RS(s)) ?? null,
  resolveUsageKey: (w, s) => w.eng.resolveUsageKey(RS(s)) ?? null,
  linkMemberOf: (w, s) => w.eng.linkMemberOf(RS(s)) ?? null,
  projectionBillingIndex: (w, s) => { w.sessions.set(s._webuiId, s); try { const m = w.eng.projectionBillingIndex(); for (const [k, list] of (m || new Map())) if ((list || []).some((x) => x === s || x === s._webuiId || (x && x._webuiId === s._webuiId))) return k; return ABSTAIN; } finally { w.sessions.delete(s._webuiId); } },
  servedMemberOf: (w, s) => w.eng.servedMemberOf(RS(s)) ?? null,   // B-87fd (3) r9206: the one answer as the engine asks it (asked last: the held memo has run)
  poolMemberOfSession: (w, s) => (w.am.poolMemberOfSession(w.P, RS(s), null, { shown: true }) || {}).id ?? null,   // B-54e3 U1c (shownCacheFactsOf): the member as a list asks it, from memory
};
const DERIVED_R = {   // the row's answer IS that resolver's, by its own text
  'demoteWalledAccount|onWalledTurn': { from: 'wallKeyFor', pin: [engText, '  const wallKey = (last && last.key) || wallKeyFor(session);', 'demoteWalledAccount demotes the wall\'s key, else wallKeyFor\'s'] },
  'writeSnap@src/server/usage-pool-engine.js|recordCodexQuotaSignal': { from: 'readingSlotFor', pin: [engText, '    const writeSnap = (snap, source) => writeCodexReading(snap, source, { session });', 'writeSnap files through writeCodexReading with no key: readingSlotFor\'s, else liveQuotaKeyFor\'s'] },
  'codexKeyOf@src/usage-routes.js|summarizeCodexRateLimits': { from: 'poolMemberOfSessionFor', pin: [fs.readFileSync(path.join(REPO, 'src/usage-routes.js'), 'utf8'), 'accounts.poolMemberOfSession(a.id, session, session._webuiId || null); return (m && m.origin !== \'unknown\' && m.id) || null;', 'codexKeyOf files a live codex reading under poolMemberOfSession\'s member'] },
  'billingIndex@src/server/auto-cli-loop.js|tick': { from: 'projectionBillingIndex', pin: [fs.readFileSync(path.join(REPO, 'src/server/auto-cli-loop.js'), 'utf8'), "const billingIndex = () => (billing === undefined ? (billing = d.projectionBillingIndex ? d.projectionBillingIndex() : null) : billing);", 'the loop\'s billingIndex is the engine\'s projectionBillingIndex, once a tick'] },
};
const RUN_FOR = { poolDefaultOf: 'DEFAULT' };   // compares the pool's default before and after a switch: its answer IS the default
const HANDED_R = {
  'poolCurrentFor|refreshCodexForPerson': 'a person\'s press for a pool (the popup\'s key, no conversation): the default chooses the carrier a live probe reads',
  'poolCurrent|refreshCodexForPerson': 'the same press: the default\'s second fallback',
  'usageCacheKeyFor|startOne': 'an ENDED conversation\'s payer (the delivery wake builds it from the kept record: the account, no conversation) — the limit scope of its gate',
  'resolveForSpawn|listOnce': 'a model-list probe spawned under an ACCOUNT id (never a pool, never a conversation)',
  'resolveForSpawn|readOnce': 'a usage probe spawned under an ACCOUNT id (the account route, a stream wall or an after-turn read hand it)',
  'writeCodexReading|onResetCreditHelperDone': 'the reset-credit helper\'s reading, filed under the login it ran on (no conversation)',
  'projectionBillingIndex|projectionRereadFor': 'an ACCOUNT\'s projection (which live conversations bill it): judged through the index row below',
  'linkMemberOf|servedMemberOf': 'an engine made WITHOUT the hub\'s wire (a test world only): the link\'s reading, never reached in the hub — server.js hands memberAnswerFor, pinned below',
};
const kindR = (r) => { const k2 = `${r.resolver}|${r.fn}`; if (HANDED_R[k2]) return 'HANDED'; if (DERIVED_R[k2]) return 'DERIVED'; if (RUN_FOR[r.resolver]) return 'DEFAULT'; if (RUN_R[r.resolver]) return 'RUN'; return null; };
for (const r of READ_ROWS) ck(`READINGS row ${r.resolver} | ${r.file} | ${r.fn}: it has a kind here (${kindR(r) || 'NONE'})`, kindR(r) !== null);
for (const [n, d] of Object.entries(DERIVED_R)) ck(`READINGS DERIVED ${n} → ${d.from}: ${d.pin[2]} (its own text)`, d.pin[0].includes(d.pin[1]));
const RD = {};
/** the member, the own link and the pool's default of a conversation: as the links say, or (`shown`) as a list shows them from memory (B-54e3 U1c) */
const linksOf = (w, s, shown) => { const o = shown ? { shown: true } : {}; return [(w.am.poolMemberOfSession(w.P, s, s._webuiId || null, o) || {}).id ?? null, w.eng.hasOwnPoolLink(w.P, s._webuiId, o), w.am.poolCurrent(w.P, o) ?? null]; };
for (const sc of COST_SCENES) {
  const { w, s } = await sc.make(() => sc.W(AccountManager)(engX));
  // …the list FIRST: whatever decides reads the links and corrects what is kept of them, so a list asked after it proves that the two rules agree, not that the kept link was right
  const first = await quiet(() => [linksOf(w, s, true), linksOf(w, s, false)]);
  const ans = {};
  await quiet(async () => { for (const [n, f] of Object.entries(RUN_R)) { try { ans[n] = await f(w, s); } catch (e) { ans[n] = 'THREW ' + (e && e.message); } }
    try { ans.poolMemberOfSessionFor = await RUN.poolMemberOfSessionFor(w, s); } catch (e) { ans.poolMemberOfSessionFor = 'THREW ' + (e && e.message); }
    try { ans['DEFAULT:poolDefaultOf'] = w.eng.poolDefaultOf(RS(s)) ?? null; } catch (e) { ans['DEFAULT:poolDefaultOf'] = 'THREW ' + (e && e.message); } });
  await tick();
  const one = holdOfS(w, s) || ((w.am.slotTransitions.slotAt(s._webuiId, Date.now(), { poolId: w.P }) || {}).id ?? null);
  RD[sc.key] = { w, s, ans, one, first, dflt: w.am.poolCurrent(w.P) };   // s kept for the pool stage's reading
}
const READ_OUT = {};
for (const r of READ_ROWS) {
  const k = kindR(r), per = {};
  for (const sc of COST_SCENES) {
    const { w, ans, one, dflt } = RD[sc.key];
    if (k === 'HANDED') { per[sc.key] = { v: 'handed' }; continue; }
    const a = k === 'DEFAULT' ? ans['DEFAULT:' + r.resolver] : ans[k === 'DERIVED' ? DERIVED_R[`${r.resolver}|${r.fn}`].from : r.resolver];
    const want = k === 'DEFAULT' ? dflt : one;
    per[sc.key] = a === ABSTAIN ? { v: 'abstains' } : (typeof a === 'string' && a.startsWith('THREW ')) ? { v: 'THREW', got: a } : { v: a === want ? 'agrees' : 'PARTS', got: w.name(a), one: w.name(want) };
  }
  READ_OUT[`${r.resolver}|${r.file}|${r.fn}`] = { r, k, per };
}
console.log('  scene: ' + COST_SCENES.map((sc) => `${sc.key} one ${RD[sc.key].w.name(RD[sc.key].one)} (default ${RD[sc.key].w.name(RD[sc.key].dflt)})`).join(' · '));
console.log('  row by row (scenes H1…H9: = agrees · ✗ parts · – abstains · h handed · ! threw):');
for (const { r, k, per } of Object.values(READ_OUT)) console.log(`  ${k.padEnd(7)} ${COST_SCENES.map((sc) => ({ agrees: '=', PARTS: '✗', abstains: '–', handed: 'h', THREW: '!' })[per[sc.key].v]).join('')}  ${r.resolver} | ${r.file} | ${r.fn}`);
const readParts = new Set();
for (const { r, per } of Object.values(READ_OUT)) for (const sc of COST_SCENES) { const x = per[sc.key]; if (x.v === 'PARTS' || x.v === 'THREW') { readParts.add(`${r.resolver}|${r.fn}|${sc.key}`); console.log(`  ✗ ${r.resolver} | ${r.file} | ${r.fn} — ${sc.key}: it names ${x.got}, the one answer ${x.one}`); } }
for (const { r, k } of Object.values(READ_OUT)) if (k === 'HANDED') console.log(`  h ${r.resolver} | ${r.file} | ${r.fn}: ${HANDED_R[`${r.resolver}|${r.fn}`]}`);
// THE KNOWN PARTINGS (this reading; the cure's order is the coordinator's): row|fn|scene → what a person or the pool then sees
const OWED_READ = {   // 主开发 r9206: THE READINGS STAGE's CURE took the six partings to nought — linkMemberOf's two places (the cache's «lost», the
  // served-by stamp) read the cost writer's one answer (servedMemberOf over usage-attribution memberAnswerFor) in H7, H8 and H9 too
};
const owedR = new Set(Object.keys(OWED_READ));
for (const p of [...readParts].sort()) ck(`READINGS parting ${p}: listed as known (${OWED_READ[p] || 'NOT LISTED: a new parting'})`, owedR.has(p));
for (const p of [...owedR].sort()) ck(`READINGS known ${p}: still parts`, readParts.has(p));
const atZero = Object.values(READ_OUT).filter(({ k, per }) => k !== 'HANDED' && Object.values(per).every((x) => x.v === 'agrees' || x.v === 'abstains'));
const handedN = Object.values(READ_OUT).filter(({ k }) => k === 'HANDED').length, partingRows = new Set([...readParts].map((p) => p.split('|').slice(0, 2).join('|')));
const abstainAll = Object.values(READ_OUT).filter(({ k, per }) => k !== 'HANDED' && Object.values(per).every((x) => x.v === 'abstains')).map(({ r }) => `${r.resolver}|${r.fn}`);
ck(`READINGS: ${atZero.length} rows stand at zero in all nine scenes, ${partingRows.size} part (${[...partingRows].join(', ')}), ${handedN} are handed (not the live conversation); every row is one of the three`, atZero.length + partingRows.size + handedN === READ_ROWS.length && partingRows.size === 0 && handedN === 8,   /* r9206: the cure took the two parting rows to nought; servedMemberOf's own test-world row is the eighth handed */ { atZero: atZero.length, parting: [...partingRows], handedN });
ck(`READINGS: the rows that abstain in every scene are the wall's scope (${abstainAll.join(', ')}): a pool's walls are judged on the pool's own id by design, so they name no member`, abstainAll.length === 2 && abstainAll.every((x) => x.startsWith('_wallScope|')), abstainAll);

// ── THE READINGS STAGE's CURE (主开发 r6701 (b), r9206): the member a conversation's last request went to and the one its next goes to are
// the cost writer's ONE ANSWER (usage-attribution memberAnswerFor, handed by the hub's wiring) — H7, H8 and H9 at nought above ──
console.log('THE READINGS STAGE\'s CURE (r9206): the served-by stamp and the cache\'s «lost» from the one answer');
{
  const SERVED_ASK = "  if (typeof memberAnswerFor === 'function') { try { return memberAnswerFor(session) || null; } catch (e) { if (!_servedWireSaid) { _servedWireSaid = true; console.warn(`[pool] the cost writer's one answer did not answer (${String((e && e.message) || e).slice(0, 160)}) — the served-by stamp and the cache's «lost» say nobody while it does not (said once)`); } return null; } }\n";
  const engLinkRead = engText.split(SERVED_ASK).length === 2 ? M.load(ENG_REL, withExports(anchored(engText, SERVED_ASK, '  /* RED: the link\'s reading, as the release read it */\n', 'served-by-the-link')), 'served-link') : null;
  const REQ = (model) => ({ type: 'assistant', message: { model, usage: { input_tokens: 12, output_tokens: 3 } }, timestamp: new Date().toISOString() });
  // RED of the table: the two places read the link — the partings come back in H7, H8 and H9, and only there
  const redParts = [];
  if (engLinkRead) for (const sc of COST_SCENES) {
    const { w, s } = await sc.make(() => sc.W(AccountManager)(engLinkRead));
    let a = null; await quiet(async () => { for (const n of ['heldPoolMemberFor', 'poolMemberOfSessionFor']) { try { await (RUN_R[n] || RUN[n])(w, s); } catch { } } a = w.eng.servedMemberOf(RS(s)) ?? null; });
    await tick();
    const one = holdOfS(w, s) || ((w.am.slotTransitions.slotAt(s._webuiId, Date.now(), { poolId: w.P }) || {}).id ?? null);
    if (a !== one) redParts.push(sc.key);
  }
  ck(`READINGS CURE RED: an engine whose two places read the link (as the release did) parts again in exactly H7, H8 and H9 (${redParts.join(', ') || 'none'})`, redParts.join() === 'H7,H8,H9', redParts);
  // (1) a held Codex process: a request it served, then the pool's default moves — the cache is not «lost», the stamp names the member it holds
  const heldCodex = async (E) => {
    const w = world({ backend: 'codex' })(E); const sid = 'sess-diff-cure-held';
    const s = conv(w, sid, { _heldPoolMember: w.id.A, _heldPoolOrigin: 'stamp' }); w.am.noteHeldStart(w.P, sid, w.id.A); w.sessions.set(sid, s); await tick();
    await quiet(async () => w.eng.noteModelRequest(s, REQ('gpt-5')));
    const stamp = s._lastRequestMember || null;
    w.am.setPoolTarget(w.P, w.id.B); await tick();   // the default moves; the process still holds A
    let f = {}; await quiet(async () => { f = w.eng.cacheFactsOf(s) || {}; });
    return { stamp: w.name(stamp), lost: f.lost === true };
  };
  const hc = await heldCodex(engX), hcR = engLinkRead ? await heldCodex(engLinkRead) : null;
  ck(`READINGS CURE (1): a held Codex conversation's request stamps the member its process holds (${hc.stamp}); the pool's default then moves A → B and its cache is NOT «lost» (lost ${hc.lost})`, hc.stamp === 'A' && hc.lost === false, hc);
  ck(`READINGS CURE RED (1): the link's reading says the cache was «lost» on the default's move though the process still speaks as A (${JSON.stringify(hcR)})`, !!hcR && hcR.lost === true, hcR);
  // (2) a provider member: its request's stamp names the provider that served it, never the link's A
  const provStamp = async (E) => { const H9 = COST_SCENES.find((x) => x.key === 'H9'); const { w, s } = await H9.make(() => H9.W(AccountManager)(E)); w.sessions.set(s._webuiId, s); await quiet(async () => w.eng.noteModelRequest(s, REQ('router-1'))); return { stamp: w.name(s._lastRequestMember || null) }; };
  const pv = await provStamp(engX), pvR = engLinkRead ? await provStamp(engLinkRead) : null;
  ck(`READINGS CURE (2): a provider conversation's request stamps the provider that served it (${pv.stamp})`, pv.stamp === 'R (the provider)', pv);
  ck(`READINGS CURE RED (2): the link's reading stamps A where the provider served (${pvR && pvR.stamp})`, !!pvR && pvR.stamp === 'A', pvR);
  // (3) WHERE THE RECORD CANNOT SAY (a move whose row did not land: the record lags) both places say nobody — no stamp, never «lost» — and the
  // warm hold that leaves ends one cache TTL after the last request (no state stands with nothing left to change it; the next request stamps again)
  const lagWorld = async (E) => {
    const w = world()(E); const sid = 'sess-diff-cure-lag';
    w.am.ensureSessionPoolLink(w.P, sid, w.id.A, { why: 'spawn' }); await tick();
    const st = w.am.slotTransitions;
    notHandedOn(st, () => w.am.ensureSessionPoolLink(w.P, sid, w.id.B, { why: 'auto-switch' }));   // its move's row does not land
    await tick();
    const s = conv(w, sid); w.sessions.set(sid, s);
    await quiet(async () => w.eng.noteModelRequest(s, REQ('claude-sonnet-5-5')));
    const now = Date.now(); let f = {}; await quiet(async () => { f = w.eng.cacheFactsOf(s, now) || {}; });
    const APA = require(path.join(REPO, 'src/account-pool-auto.js'));
    const ttl = Number(f.cacheTtlSec) || 0, last = Number(s._lastRequestAt) || 0;
    return { stamp: w.name(s._lastRequestMember ?? null), lost: f.lost === true, ttl, warmNow: APA.warmCache({ ...f, nowMs: now }).warm === true, warmAfter: APA.warmCache({ ...f, nowMs: last + ttl * 1000 + 1 }).warm === true };
  };
  { const got = await lagWorld(engX), gotR = engLinkRead ? await lagWorld(engLinkRead) : null;
    ck(`READINGS CURE (3): where the record cannot say (its move did not land), the stamp is nobody and the cache is not «lost»; the warm hold that leaves ends one cache TTL after the last request (${JSON.stringify(got)})`,
      got.stamp === 'nobody' && got.lost === false && got.ttl > 0 && got.warmNow && !got.warmAfter, got);
    ck(`READINGS CURE RED (3), r9244 (2): the link's reading stamps B there, the record lagging (${JSON.stringify(gotR)})`, !!gotR && gotR.stamp === 'B', gotR); }
  // r9244 (2): THE BRANCHES NO LEG REACHED — a hold that names a removed member, a ledger held, a ledger unread, a conversation in no pool:
  // each stamps nobody (the one answer says nobody), never a member the process does not bill
  const branch = async (how) => {
    const w = world(how === 'gone' ? { backend: 'codex' } : {})(engX); const sid = 'sess-diff-cure-' + how;
    if (how !== 'gone' && how !== 'nopool') { w.am.ensureSessionPoolLink(w.P, sid, w.id.A, { why: 'spawn' }); await tick(); }
    const s = how === 'gone' ? conv(w, sid, { _heldPoolMember: 'acct-removed-made-up', _heldPoolOrigin: 'stamp' }) : how === 'nopool' ? conv(w, sid, { _accountId: w.id.A }) : conv(w, sid);
    if (how === 'held') w.am.slotTransitions.latestAt = () => { throw Object.assign(new Error('a stand-in for a held slot ledger'), { code: 'ELEDGERHELD' }); };
    if (how === 'unread') w.am.slotTransitions.latestAt = () => { throw new Error('a stand-in for an unread slot ledger'); };
    w.sessions.set(sid, s);
    await quiet(async () => w.eng.noteModelRequest(s, REQ(how === 'gone' ? 'gpt-5' : 'claude-sonnet-5-5')));
    let f = {}; await quiet(async () => { f = w.eng.cacheFactsOf(s) || {}; });
    return { stamp: w.name(s._lastRequestMember ?? null), lost: f.lost === true };
  };
  for (const [how, words] of [['gone', 'a hold that names a member that no longer exists'], ['held', 'the slot ledger held'], ['unread', 'the slot ledger unread'], ['nopool', 'a conversation in no pool']]) {
    const g = await branch(how);
    ck(`READINGS CURE (r9244 (2)): ${words} — the stamp is nobody and the cache is not «lost» (${JSON.stringify(g)})`, g.stamp === 'nobody' && g.lost === false, g);
  }
  // r9244 (1): THE ORDER IS TYPED TWICE — the writer's live branch (recordUsageAttribution) and memberAnswerFor, compared in every cost scene,
  // so an edit to one reaches the other. RED: a memberAnswerFor that asks the record first (the hold not asked) parts from the writer
  const UA_SRC = fs.readFileSync(path.join(REPO, 'src/server/usage-attribution.js'), 'utf8');
  const HOLD_ASK = '    const hold = holdOf(pool, session._heldPoolMember || null);\n    if (hold) return hold.gone ? null : hold.id;\n';
  const UArecordFirst = UA_SRC.split(HOLD_ASK).length === 2 ? M.load('src/server/usage-attribution.js', anchored(UA_SRC, HOLD_ASK, '    /* RED: the record first, the hold not asked */\n', 'answer-record-first'), 'answer-record-first') : null;
  const sameOrder = async (UAa) => {
    const parts = [];
    for (const sc of COST_SCENES) {
      const { w, s } = await sc.make(() => sc.W(AccountManager)(engX));
      let ans = null, line = null;
      await quiet(async () => { for (const n of ['heldPoolMemberFor', 'poolMemberOfSessionFor']) { try { await (RUN_R[n] || RUN[n])(w, s); } catch { } }   // the held memo first, as the hub's own first answer
        ans = UAa.create({ activeSessions: w.sessions, accounts: w.am, usageHistory: { recordAttribution() { } } }).memberAnswerFor(s);
        line = lineOf(w, s, true); });
      if (line !== (ans === null ? 'no line' : ans)) parts.push(`${sc.key}: the writer ${w.name(line)}, the answer ${w.name(ans)}`);
    }
    return parts;
  };
  { const p = await sameOrder(UA), pR = UArecordFirst ? await sameOrder(UArecordFirst) : null;
    ck(`READINGS CURE (r9244 (1)): the writer's live branch and memberAnswerFor give the same answer in every cost scene, H1 to H9 (${p.join('; ') || 'no parting'})`, p.length === 0, p);
    ck(`READINGS CURE RED (r9244 (1)): a memberAnswerFor that asks the record first parts from the writer where a hold decides (${pR ? pR.join('; ') : 'no copy'})`, !!pR && pR.some((x) => x.startsWith('H9:')), pR); }
  // r9244 (5): A WIRE THAT THROWS IS SAID ONCE — two asks, one journal line; both say nobody
  { const w = world({ answerThrows: true })(engX); const sid = 'sess-diff-cure-wire'; w.am.ensureSessionPoolLink(w.P, sid, w.id.A, { why: 'spawn' }); await tick();
    const s = conv(w, sid); w.sessions.set(sid, s);
    const warns = [], w0 = console.warn; console.warn = (...a) => warns.push(a.join(' '));
    let a1, a2; try { a1 = w.eng.servedMemberOf(s); a2 = w.eng.servedMemberOf(s); } finally { console.warn = w0; }
    const said = warns.filter((x) => x.includes('the cost writer\'s one answer did not answer')).length;
    ck(`READINGS CURE (r9244 (5)): a wire that throws says nobody (${w.name(a1 ?? null)}, ${w.name(a2 ?? null)}) and is said ONCE in the journal (${said})`, a1 == null && a2 == null && said === 1, { a1, a2, said }); }
  // (4) THE HUB's WIRING IS PINNED: server.js hands the engine the one answer from the writer's own create(); a hub without the wire is RED
  const SV = fs.readFileSync(path.join(REPO, 'server.js'), 'utf8'), UAT = fs.readFileSync(path.join(REPO, 'src/server/usage-attribution.js'), 'utf8');
  const WIRE = '  memberAnswerFor: (s, o) => memberAnswerFor(s, o),', MADE = "const { recordUsageAttribution, memberAnswerFor } = require('./src/server/usage-attribution.js').create(";
  const wired = (sv) => { const i = sv.indexOf("require('./src/server/usage-pool-engine.js').create({"); const j = i >= 0 ? sv.indexOf('\n});', i) : -1; return i >= 0 && j > i && sv.slice(i, j).includes(WIRE) && sv.includes(MADE) && UAT.includes('  return { recordUsageAttribution, memberAnswerFor };'); };
  ck('READINGS CURE (4): the hub\'s wiring hands the engine the cost writer\'s one answer (server.js: usage-attribution\'s create() gives memberAnswerFor, the engine\'s create() takes it)', wired(SV));
  ck('READINGS CURE RED (4): a server.js that forgot the wire is red here, never quietly the link\'s reading', !wired(SV.replace(WIRE, '')));
}

// ── THE POOL STAGE (B-87fd (3), 主开发 r6701 (c), r9161 (2)): THE READING — tests only; no cure here. Its rows are read from the parity table
// and judged in the nine scenes: a row that asks the POOL's own default against the default; a row that asks where a CONVERSATION is
// against its one answer (the process's hold first, then the record); a row whose subject is the LINK itself (it reads where the link
// points to re-point it, to record a transition, or to check a move it made) and a CHOOSER (it picks a target, it reads no payer) are
// printed, not judged. The partings left are listed with what a person or the pool then meets; the cure's order is the coordinator's ──
console.log('THE POOL STAGE (r9161 (2)): the rows against the one answer, scene by scene');
{
  const POOL_ROWS = [];
  for (const m of parityText.matchAll(/^ {2}\['([^']+)', '([^']+)', '([^']+)', '([a-z]+)', (\d+)\]/gm)) if (m[4] === 'pool') POOL_ROWS.push({ resolver: m[1], file: m[2], fn: m[3], n: Number(m[5]) });
  ck(`the pool stage's rows are read from test-billing-slot-parity's ROWS (${POOL_ROWS.length})`, POOL_ROWS.length === 106, POOL_ROWS.length);   // B-3fc9 (主开发 r17311): + the five of a restart that a person's pin takes, the five that ask where it lands (pinLands), and the own link of a conversation whose process holds a member that was taken out; B-b189: − the held restart's fallback to the pool's default; B-4b27 (主开发 r17021): + the three of who asks a restart again; B-4b27: + the two asks of a restart that was not made, asked again, the two of whether its process is there already, and where its link, or a person's own choice, goes for the line; B-574d (主开发 r16801): + where a restart ahead of a press goes, for the door's words; B-574d: + the two asks of a restart held for the spend ledger, at its landing; + U1c's one (the conversation's strip in a list: poolMemberOfSession from memory); less the start's check of the default links (the first beat makes it: src/server/pool-links-beat.js); the cure (r9268): 80 − the five reads it replace; B-ca30 unit 2: + the press plan's two asks and the warned mark's oned + its three asks of the one answer; + B-ca30 unit 1's two asks; + B-0444's one ask of the pool's default (accounts.cliHomes: the home a NEW conversation of a pool would run under, never a bill — a DEFAULT row; 主开发 r12020 A2)
  const accText = fs.readFileSync(path.join(REPO, 'src/accounts.js'), 'utf8');
  const CHOOSER_P = {   // the row picks a target (a member to move to, a default to set, a way back): it reads no conversation's payer
    fallbackBackVerdict: 'the way back from a fallback: its verdict on the member to return to', fallbackBackTarget: 'the way back\'s target', fallbackDefaultTarget: 'the fallback\'s target for the default',
    poolChooserForModel: 'the pool\'s choice for a NEW conversation of a model', 'chooseMember@src/accounts.js': 'the pool\'s choice of a member (a spawn\'s, a heal\'s)', 'chooseDefault@src/accounts.js': 'the pool\'s choice of its default',
    setConversationPin: 'a person\'s pin: the member they chose',
    pinLands: 'B-3fc9: a person\'s pin, as the place a plain restart lands on',
  };
  const LINK_P = {   // resolver|fn → why the LINK is the row's subject (printed, not judged)
    'poolCurrentFor|ensureSessionPoolLink': 'the link before its own re-point: the transition the slot record writes (from → to)',
    'poolCurrentFor|setPoolTarget': 'each conversation link the default\'s move re-points: the transition rows',
    'poolCurrentFor|linkMemberOf': 'linkMemberOf IS the link\'s reader (its own body)',
    'poolCurrentFor|applyCrossMove': 'the cross move\'s own link: where it pointed, to put it back on a wait, and where it points now',
    'poolCurrentFor|go': 'the cross move\'s go: does the link still name what it named when the move was made',
    'poolCurrentFor|waited': 'the cross move\'s undo: does the link still name the move\'s member before it is put back',
    'poolCurrentFor|memberRemoved': 'a removed member\'s links, re-pointed off it',
    'poolCurrentFor|sweepNonMemberLinks': 'a link to a member no longer in the pool, swept',
    'linkMemberOf|requestHeldRestart': 'where a held restart LANDS: the new process reads the link (the held member is the one it leaves)',
    'linkMemberOf|pinLands': 'B-3fc9: the place a plain restart has without the pin, to find whose provider that is: the link the new process reads',
    'linkMemberOf|besidePin': 'B-3fc9: where the pool put a conversation whose pin the guard refuses: the link the new process reads (the member it holds is its own row)',
    'linkMemberOf|memberRemoved': 'B-3fc9: where a restart off a member that was taken out LANDS: the link the new process reads, put on the pool\'s default where it names a removed one too (the member it holds is the one it leaves)',
    'linkMemberOf|askRestartsOwed': 'B-4b27: where a restart that was not made LANDS when it is asked again: the link the new process reads (the member it holds, its own row, says whether there is still anything to restart)',
    'linkMemberOf|thereAlready': 'B-4b27: the link a Claude process reads by itself, against the place a plain restart was to take it to (one that holds a member is judged by that one, its own row)',
    'linkMemberOf|asksAgain': 'B-4b27: the place the line names, to find how long a page\'s misses of it rest: the link, where the restart carries no target of its own',
    'linkMemberOf|notMade': 'B-4b27: where the link goes when a page did not restart it: the place its line names',
    'linkMemberOf|askRestartsAtLanding': 'B-574d: where a restart held for the spend ledger LANDS once that is written: the link the new process reads (the member it holds, its own row, says whether there is still anything to restart)',
    'linkMemberOf|restartLine': 'the restart\'s line: «to» the link the new process reads (its «from» is the held member)',
    'linkMemberOf|wayNow': 'B-574d (主开发 r16801): where a plain restart ahead of a person\'s press takes the conversation — the link the new process reads (the member it holds is the one it leaves)',
    'linkMemberOf|terminalMovePlan': 'B-ca30 unit 2: where the press LANDS when its wait wanted no target — the link the new process reads (the member it stays on is the one answer; the same member is «no target», nothing moved)',
    'poolCurrentFor|notePoolAuthFailure': 'the link a sign-in failure\'s eviction re-points (its own road); the member that failed is the one answer (servedMemberOf, its own row) — the pool stage\'s cure (r9268)',
  };
  const DERIVED_P = {   // resolver|fn → the site asks sessionBillingMember first (the hold, then the link); the link only where that says nobody
    'poolCurrentFor|crossVerdictNow': 'curFor = accounts.unplacedOf(poolId, sid)?.member || sessionBillingMember(s2, poolId).id || accounts.poolCurrentFor(poolId, sid);',
    'poolCurrentFor|gatherPlan': 'onNow = sessionBillingMember(s, poolId).id || accounts.poolCurrentFor(poolId, sid);',
    'poolCurrentFor|pinAllRoadOf': 'onNow = sessionBillingMember(s, poolId).id || accounts.poolCurrentFor(poolId, sid);',
    // r9265 (1), r9268: THE AUTO PASS DECIDES FROM THE DERIVED MEMBER FIRST (the hold, then the link) — record 3277 read its link read
    // (the unplaced road's check and the move's words) as its decision and listed an H9 parting that is not one: corrected here
    'poolCurrentFor|maybePoolAutoSwitchForPool': 'const curFor = cm.id || linkCur;',
  };
  for (const [k, pin] of Object.entries(DERIVED_P)) ck(`POOL DERIVED ${k}: the site asks sessionBillingMember first (its own text)`, engText.includes(pin), pin);
  ck('POOL DERIVED poolCurrentFor|maybePoolAutoSwitchForPool: its cm IS sessionBillingMember (its own text, r9268 (1))', engText.includes('const cm = pr ? pr.cm : sessionBillingMember(s2, poolId);'));
  const { capsOf } = require(path.join(REPO, 'src/backend-caps.js'));
  const ownLink = (w, s) => { try { fs.lstatSync(w.am.sessionPoolLinkPath(w.P, s._webuiId)); return true; } catch { return false; } };
  const CUSTOM_P = {};   // the cure (r9268): no site decides on an answer of its own — the auto pass is derived, the other two ask the one answer
  ck('POOL CUSTOM maybePoolAutoSwitchForPool: its per-conversation decision skips a harness that holds its member for life (its own text)', engText.includes("if (capsOf(s2.backend || 'claude').hotSwitch === 'impossible') continue; // it holds its member for life"));
  ck('POOL CURE poolAlternativeFor: its member at the wall is the one answer, nobody ⇒ unknown (its own text, r9268)', engText.includes('    const currentId = servedMemberOf(session);\n    if (!currentId) return null;\n'));
  ck('POOL CURE setConversationPin: its «current» is the one answer (its own text, r9268)', engText.includes('  const current = servedMemberOf(s && s._webuiId === sid ? s : { ...s, _webuiId: sid });'));
  ck('POOL CURE notePoolAuthFailure: the member that failed is the one answer, nobody ⇒ its own road (its own text, r9268)', engText.includes('    const memberId = servedMemberOf(session && session._webuiId === sid ? session : { ...session, _webuiId: sid });') && engText.includes('    const fromId = memberId || linkId;   // the member a move leaves: the one that failed — at nobody the link\'s, never marked\n') && engText.includes('    if (!nobody && !lapsed && !memberAuthFailed(memberId)) {\n'));
  const PA = {};
  for (const sc of COST_SCENES) {
    const { w, s, ans } = RD[sc.key]; const a = { ...ans };
    await quiet(async () => {
      try { a.poolCurrentFor = w.am.poolCurrentFor(w.P, s._webuiId) ?? null; } catch (e) { a.poolCurrentFor = 'THREW ' + (e && e.message); }
      try { a.poolMemberOfSession = (w.am.poolMemberOfSession(w.P, s, s._webuiId) || {}).id ?? null; } catch (e) { a.poolMemberOfSession = 'THREW ' + (e && e.message); }
      try { a.fireIdentityFor = (w.eng.fireIdentityFor(RS(s)) || {}).key ?? null; } catch (e) { a.fireIdentityFor = 'THREW ' + (e && e.message); }
      try { a.servedMemberOf = w.eng.servedMemberOf(RS(s)) ?? null; } catch (e) { a.servedMemberOf = 'THREW ' + (e && e.message); }   // the cure's three asks (r9268)
    });
    PA[sc.key] = a;
  }
  const kindP = (r) => { const k2 = `${r.resolver}|${r.fn}`; if (LINK_P[k2]) return 'LINK'; if (CHOOSER_P[r.resolver] || r.resolver === 'setConversationPin') return 'CHOOSER'; if (DERIVED_P[k2]) return 'DERIVED'; if (CUSTOM_P[k2]) return 'SITE'; if (r.resolver === 'poolCurrent' || r.resolver === 'poolDefaultOf') return 'DEFAULT'; return r.resolver in PA.H1 ? 'RUN' : null; };
  for (const r of POOL_ROWS) ck(`POOL row ${r.resolver} | ${r.file} | ${r.fn}: it has a kind here (${kindP(r) || 'NONE'})`, kindP(r) !== null);
  const POOL_OUT = [];
  for (const r of POOL_ROWS) {
    const k = kindP(r), k2 = `${r.resolver}|${r.fn}`, per = {};
    for (const sc of COST_SCENES) {
      const { w, s, one, dflt } = RD[sc.key], A = PA[sc.key];
      if (k === 'LINK' || k === 'CHOOSER') { per[sc.key] = { v: 'printed' }; continue; }
      const got = k === 'DEFAULT' ? dflt : k === 'DERIVED' ? (A.sessionBillingMember || A.poolCurrentFor) : k === 'SITE' ? CUSTOM_P[k2](w, s, A, dflt) : A[r.resolver];
      const want = k === 'DEFAULT' ? dflt : one;
      per[sc.key] = got === ABSTAIN ? { v: 'abstains' } : (typeof got === 'string' && got.startsWith('THREW ')) ? { v: 'THREW', got } : { v: got === want ? 'agrees' : 'PARTS', got: w.name(got), one: w.name(want) };
    }
    POOL_OUT.push({ r, k, per });
  }
  console.log('  scene: ' + COST_SCENES.map((sc) => `${sc.key} one ${RD[sc.key].w.name(RD[sc.key].one)} (default ${RD[sc.key].w.name(RD[sc.key].dflt)})`).join(' · '));
  console.log('  row by row (scenes H1…H9: = agrees · ✗ parts · – abstains · p printed (the link\'s own row, or a chooser) · ! threw):');
  for (const { r, k, per } of POOL_OUT) console.log(`  ${String(k).padEnd(7)} ${COST_SCENES.map((sc) => ({ agrees: '=', PARTS: '✗', abstains: '–', printed: 'p', THREW: '!' })[per[sc.key].v]).join('')}  ${r.resolver} | ${r.file} | ${r.fn} ×${r.n}`);
  for (const { r, k } of POOL_OUT) if (k === 'LINK') console.log(`  p ${r.resolver} | ${r.fn}: ${LINK_P[`${r.resolver}|${r.fn}`]}`);
  const poolParts = new Set();
  for (const { r, per } of POOL_OUT) for (const sc of COST_SCENES) { const x = per[sc.key]; if (x.v === 'PARTS' || x.v === 'THREW') { poolParts.add(`${r.resolver}|${r.fn}|${sc.key}`); console.log(`  ✗ ${r.resolver} | ${r.file} | ${r.fn} — ${sc.key}: it names ${x.got} where the one answer is ${x.one}`); } }
  // THE KNOWN PARTINGS (this reading; the cure's order is the coordinator's): row|fn|scene → what a person or the pool then meets
  // THE KNOWN PARTINGS: none left (主开发 r9268) — the sign-in failure, the alternative at a wall and the pin's «current» ask the one
  // answer; the auto pass was never one (record 3277's reading corrected). A parting found now is a new one, red by name
  const OWED_POOL = {};
  const owedP = new Set(Object.keys(OWED_POOL));
  for (const p of [...poolParts].sort()) ck(`POOL parting ${p}: listed as known (${OWED_POOL[p] || 'NOT LISTED: a new parting'})`, owedP.has(p));
  for (const p of [...owedP].sort()) ck(`POOL known ${p}: still parts`, poolParts.has(p));
  const byKind = POOL_OUT.reduce((m, { k }) => ((m[k] = (m[k] || 0) + 1), m), {});
  const partingRows = new Set([...poolParts].map((p) => p.split('|').slice(0, 2).join('|')));
  const atZero = POOL_OUT.filter(({ k, per }) => k !== 'LINK' && k !== 'CHOOSER' && Object.values(per).every((x) => x.v === 'agrees' || x.v === 'abstains')).length;
  const printedN = POOL_OUT.filter(({ k }) => k === 'LINK' || k === 'CHOOSER').length;
  console.log(`  POOL STAGE: ${POOL_ROWS.length} rows — ${JSON.stringify(byKind)}; ${atZero} at zero in all nine scenes, ${partingRows.size} part (${[...partingRows].join(', ')}), ${printedN} printed`);
  ck(`POOL: every row is at zero or printed (the link's own or a chooser): ${atZero} + ${printedN} = ${POOL_ROWS.length}; no row parts (the cure, r9268)`, atZero + partingRows.size + printedN === POOL_ROWS.length && partingRows.size === 0 && poolParts.size === 0, { atZero, parting: [...partingRows], printedN });
  // r6642 (4), THE POOL STAGE's QUESTION: can a conversation go back to following its pool's default without a row of its own? The one road
  // that drops a conversation's own link writes none — its END (ws-handler's finish → dropSessionPoolLink): nothing of it runs after,
  // and its next start writes its link's row (resolveForSpawn → ensureSessionPoolLink, why spawn). So no process bills the default under
  // an own row it left: the record answers the ended conversation's last own row, and its start's row from its start on
  { const wsText = fs.readFileSync(path.join(REPO, 'src/ws-handler.js'), 'utf8');
    const dropCalls = { accounts: (accText.match(/dropSessionPoolLink\(/g) || []).length, engine: (engText.match(/dropSessionPoolLink\(/g) || []).length, wsHandler: (wsText.match(/dropSessionPoolLink\(/g) || []).length };   // its definition, and its one call
    ck('POOL QUESTION r6642 (4): the one drop of an own link is the conversation\'s end (ws-handler\'s finish), and a start writes its link\'s row (resolveForSpawn: ensureSessionPoolLink, why spawn)',
      wsText.includes('const finish = () => {\n        try { if (session._accountId && accounts?.get?.(session._accountId)?.type === \'pooled\') accounts.dropSessionPoolLink(session._accountId, data.sessionId, (f) => removeOffLoop(f, `${data.sessionId}: its pool link`)); } catch { }') && accText.includes("const link = this.ensureSessionPoolLink(id, opts.sessionKey, member, { why: 'spawn' });") && dropCalls.accounts === 1 && dropCalls.engine === 0 && dropCalls.wsHandler === 1, { dropCalls });
    const w = world()(engX); const sid = 'sess-diff-pool-q';
    w.am.ensureSessionPoolLink(w.P, sid, w.id.B, { why: 'spawn' }); await tick();   // its own link B, the pool's default A
    const before = (w.am.slotTransitions.latestAt(sid, { poolId: w.P }) || {});
    w.am.dropSessionPoolLink(w.P, sid, fs.unlinkSync); await tick();   // the conversation's end
    const afterDrop = (w.am.slotTransitions.latestAt(sid, { poolId: w.P }) || {}), followsNow = w.am.poolCurrentFor(w.P, sid);
    w.am.ensureSessionPoolLink(w.P, sid, followsNow, { why: 'spawn' }); await tick();   // its next start, as resolveForSpawn writes it
    const afterStart = (w.am.slotTransitions.latestAt(sid, { poolId: w.P }) || {});
    const got = { before: w.name(before.id), afterDrop: w.name(afterDrop.id), followsNow: w.name(followsNow), afterStart: w.name(afterStart.id), startWhy: afterStart.why || null };
    ck(`POOL QUESTION r6642 (4): at its end the link goes and no row is written (the record keeps ${got.afterDrop}, the link follows ${got.followsNow}); its next start writes ${got.afterStart} (${got.startWhy}) — nothing runs between the two (${JSON.stringify(got)})`,
      got.before === 'B' && got.afterDrop === 'B' && got.followsNow === 'A' && got.afterStart === 'A', got); }
}

// ── THE POOL STAGE's CURE (B-87fd (3), 主开发 r9265 / r9268): the sign-in failure's eviction, the alternative at a wall (the reset credit's
// verdict) and the pin's «current» ask the cost writer's one answer — each leg in the differential's own scenes, each judged against
// the RELEASE's three reads (one copy: the link's member, the link else the default, the own link else the held member or the default) ──
console.log('THE POOL STAGE\'s CURE (r9268): the eviction, the alternative and the pin read the one answer');
{
  const J = (x) => JSON.stringify(x);
  const RELEASED = [
    ['    const memberId = servedMemberOf(session && session._webuiId === sid ? session : { ...session, _webuiId: sid });   // asked for the conversation the failure is (its sid), as the link is\n', '    const memberId = linkId;   /* RED: the release — the link\'s member */\n'],
    ['    const currentId = servedMemberOf(session);\n    if (!currentId) return null;\n', '    let currentId = null; try { currentId = accounts.poolCurrentFor(poolId, sid); } catch { }\n    currentId = currentId || accounts.poolCurrent(poolId);\n    if (!currentId) return false;   /* RED: the release */\n'],
    ['  const current = servedMemberOf(s && s._webuiId === sid ? s : { ...s, _webuiId: sid });   // asked for the conversation pinned (its sid), as its own link is\n', '  const current = own ? accounts.poolCurrentFor(poolId, sid) : (heldPoolMemberFor(s, poolId) || accounts.poolCurrent(poolId));   /* RED: the release */\n'],
  ];
  let relSrc = withExports(engText); for (const [a0, b0] of RELEASED) relSrc = anchored(relSrc, a0, b0, 'pool-cure-as-released');
  const engRel = M.load(ENG_REL, relSrc, 'pool-cure-as-released');
  const sceneOf = (key) => async (E) => { const sc = COST_SCENES.find((x) => x.key === key); const r = await sc.make(() => sc.W(AccountManager)(E)); await quiet(async () => { for (const n of ['heldPoolMemberFor', 'poolMemberOfSessionFor']) { try { await (RUN_R[n] || RUN[n])(r.w, r.s); } catch { } } }); return r; };   // the held memo first, as the hub's own first answer
  const lagOwn = async (E) => {   // a hot Claude conversation whose own move's row did not land: the one answer names nobody
    const w = world()(E); const sid = 'sess-diff-poolcure-lag';
    w.am.ensureSessionPoolLink(w.P, sid, w.id.A, { why: 'spawn' }); await tick();
    const st = w.am.slotTransitions;
    notHandedOn(st, () => w.am.ensureSessionPoolLink(w.P, sid, w.id.B, { why: 'auto-switch' }));
    await tick(); const s = conv(w, sid); w.sessions.set(sid, s); return { w, s };
  };
  const lagFollower = async (E) => {   // a follower of the default (no own link) whose pool's default move A → B did not land
    const w = world()(E); const sid = 'sess-diff-poolcure-follow';
    const st = w.am.slotTransitions;
    notHandedOn(st, () => w.am.setPoolTarget(w.P, w.id.B, { why: 'auto' }));
    await tick(); const s = conv(w, sid); w.sessions.set(sid, s); return { w, s };
  };
  const codexUnread = async (E) => {   // a Codex process whose record cannot be read (the default moved A → B): the one answer names nobody
    const w = world({ backend: 'codex' })(E); const sid = 'sess-diff-poolcure-cx'; await tick(); w.am.setPoolTarget(w.P, w.id.B); await tick();
    const s = conv(w, sid); w.sessions.set(sid, s);
    w.am.slotTransitions.latestAt = () => { throw new Error('a stand-in for an unread slot ledger'); };
    return { w, s };
  };
  // (1) THE SIGN-IN FAILURE — the member marked (the engine's own event), the default and the link before → after, the journal's nobody
  const evict = async (E, mk) => {
    const { w, s } = await mk(E); const sid = s._webuiId;
    const marked = [], said = [];
    const dflt0 = w.am.poolCurrent(w.P), link0 = w.am.poolCurrentFor(w.P, sid);
    const ev0 = global.__vsEvent, o = console.log, wn = console.warn;
    global.__vsEvent = (k, d) => { if (k === 'pool-member-auth-failed') marked.push(String((d && d.detail) || '').split(':')[0]); };
    console.log = (...x) => said.push(x.join(' ')); console.warn = () => { };
    try { w.eng.notePoolAuthFailure(s, sid, { status: 403, message: 'API Error: 403 permission_error' }); await tick(); } finally { console.log = o; console.warn = wn; global.__vsEvent = ev0; }
    const got = { marked: marked.map((x) => w.name(x)), dflt: `${w.name(dflt0)}→${w.name(w.am.poolCurrent(w.P))}`, link: `${w.name(link0)}→${w.name(w.am.poolCurrentFor(w.P, sid))}`, nobody: said.some((l) => l.includes('cannot be named')), follows: said.some((l) => l.includes('it follows the pool\'s default')) };
    Object.defineProperty(got, 'line', { value: said.find((l) => l.includes('cannot be named')) || '', enumerable: false });   // B-ae8c: the nobody line itself, out of the rows' own print
    Object.defineProperty(got, 'id', { value: w.id, enumerable: false });
    return got;
  };
  for (const key of ['H7', 'H8']) {
    const g = await evict(engX, sceneOf(key)), r = await evict(engRel, sceneOf(key));
    ck(`POOL CURE (r9268) ${key}, a held Codex process on A, the default on B: a sign-in failure marks A, never B, and the default stays on B (${J(g)})`, J(g.marked) === J(['A']) && g.dflt === 'B→B', g);
    ck(`POOL CURE RED (the release) ${key}: the failure is booked on the link's B — a good member marked failing (${J(r)})`, J(r.marked) === J(['B']), r);
  }
  { const g = await evict(engX, sceneOf('H9')), r = await evict(engRel, sceneOf('H9'));
    ck(`POOL CURE (r9268) H9, a provider's spawn: the failure is booked on the provider's member R, never on the subscription A (${J(g)})`, J(g.marked) === J(['R (the provider)']), g);
    ck(`POOL CURE RED (the release) H9: the failure is booked on the link's A (${J(r)})`, J(r.marked) === J(['A']), r); }
  { const g = await evict(engX, lagOwn), r = await evict(engRel, lagOwn);
    ck(`POOL CURE (r9268 (3), ruling (b)) NOBODY, its own link: no member marked, the default not moved, its OWN link moved (a row lands), said in the journal (${J(g)})`, g.marked.length === 0 && g.nobody && g.dflt === 'A→A' && g.link === 'B→A', g);
    ck(`POOL CURE RED (the release) NOBODY: the link's member B is marked (${J(r)})`, J(r.marked) === J(['B']), r); }
  // B-ae8c (主开发 r15041): THE NOBODY LINE NAMES A MEMBER BY ITS ID, never by the name a person gave the account. The third call (the pool
  // that waits by its own setting) is held by the census alone (test-journal-names, sayNobody a seam of this file), not driven here
  { const lagAlone = async (E) => { const x = await lagOwn(E); fs.rmSync(path.join(x.w.am.subDir(x.w.id.A), '.credentials.json'), { force: true }); return x; };   // A signed out: no other member can take the conversation
    let byName = withExports(engText);
    for (const [a0, b0] of [['it stays on ${journalWordOf(linkId)}`); return; }\n      if (lapsed)', 'it stays on ${nameOf(linkId)}`); return; }\n      if (lapsed)'], ['`its own link moved ${journalWordOf(linkId)} → ${journalWordOf(to)}`', '`its own link moved ${nameOf(linkId)} → ${nameOf(to)}`']]) byName = anchored(byName, a0, b0, 'nobody-line-by-name');
    const engNamed = M.load(ENG_REL, byName, 'nobody-line-by-name'), given = (g) => /acct-[ab]\b/.test(g.line);
    for (const [what, mk, words, link] of [['its own link moved', lagOwn, (id) => `its own link moved ${id.B} → ${id.A} (`, 'B→A'], ['nobody else can take it', lagAlone, (id) => `it stays on ${id.B} (`, 'B→B']]) {
      const g = await evict(engX, mk), r = await evict(engNamed, mk);
      ck(`B-ae8c the nobody line, ${what}: each member by its row's id, no account's given name in it (link ${g.link})`, g.nobody && g.link === link && g.line.includes(words(g.id)) && !given(g), g.line);
      ck(`B-ae8c RED (the release's two calls back in a copy), ${what}: the line prints the name a person gave the account`, r.link === link && given(r), r.line);
    } }
  { const g = await evict(engX, lagFollower), r = await evict(engRel, lagFollower);
    ck(`POOL CURE (r9268 (3)) NOBODY, a follower of the default: nothing marked, nothing moved — said (its row lands at the default's next move or its next start) (${J(g)})`, g.marked.length === 0 && g.follows && g.dflt === 'B→B' && g.link === 'B→B', g);
    ck(`POOL CURE RED (the release) NOBODY, a follower: the default's member B is marked and the default moved off it (${J(r)})`, J(r.marked) === J(['B']) && r.dflt === 'B→A', r); }
  ck('POOL CURE (r9268 (i)) the nobody road IS the eviction\'s own and starts no turn: the eviction calls no continue (the pass\'s paced continue is the pass\'s own), its restart goes through the one door only where the pool is not hot, and the default moves only off the member that failed (none at nobody)',
    (() => { const i0 = engText.indexOf('function notePoolAuthFailure('), i1 = engText.indexOf('\n}\n', i0); const body = i0 > 0 ? engText.slice(i0, i1) : ''; return !!body && !engText.includes('function authFailureNobody(') && !body.includes('paceContinue') && !body.includes('offerNext') && body.includes('    if (!a.hot) {\n') && body.includes('      sendColdRestart(poolId, affected, now);\n') && body.includes('    const defaultMoved = !nobody && accounts.poolCurrent(poolId) === memberId;\n'); })());
  ck('POOL CURE (r9377) the chip asks the press\'s own-link predicate (server.js sessionAuth: poolOwnLink is hasOwnPoolLink, the one setConversationPin re-points by)', serverText.includes('poolOwnLink: hasOwnPoolLink(a.id, s._webuiId || null, { shown: true }), placement:') && engText.includes('  const own = hasOwnPoolLink(poolId, sid);\n') && !fs.readFileSync(path.join(REPO, 'src/accounts.js'), 'utf8').includes('sessionHasOwnLink('));
  { const sc6 = COST_SCENES.find((x) => x.key === 'H6'); const { w, s } = await sc6.make(() => sc6.W(AccountManager)(engX)); let own = null; await quiet(async () => { own = w.eng.hasOwnPoolLink(w.P, s._webuiId); });
    ck(`POOL CURE (r9377) the predicate counts an UNPLACED conversation as its own (H6: ${own}) — the chip now says what the press does there`, own === true, own); }
  ck('POOL CURE (r9360) the nobody road\'s said-once line and throttle are swept LAZILY, at the next such line, for conversations no longer live (its own text)', engText.includes("for (const k of _authNobodySaid.keys()) if (!activeSessions.has(k)) _authNobodySaid.delete(k);") && engText.includes("if (k.startsWith('nobody:') && !activeSessions.has(k.slice(7))) _authNoteAt.delete(k);"));
  ck('POOL CURE (r9268 (i)) the one door\'s restart is ONE \'pool-restart\', not a turn, under the guard\'s ceiling (spend-authorizer\'s own row)', fs.readFileSync(path.join(REPO, 'src/spend-authorizer.js'), 'utf8').includes("  'pool-restart': { turn: false, what: \"a pool's restart of a live conversation onto another member\" },") && engText.includes("av = spendGuard.authorize({ reason: paid.spendReason, session: s, sessionId: t.serverId, sessionName: s.name || null, identity })") && engText.includes("const paid = isPress(pressed) ? { spendReason: 'pool-restart-press' } : { spendReason: 'pool-restart' };"));
  // 主开发 r9360, NOBODY IS NEVER ANYBODY — the round's MUST, planted by the product's own road: a COLD Claude pool whose default member C
  // (the only member of its provider) is REMOVED (accounts.remove: the default UNPLACED, never moved to another provider); a conversation
  // with its own link whose record cannot name its member, and a FOLLOWER of the default with a conversation id. A sign-in failure there:
  // the default stays unplaced, no follower is restarted, the conversation's own link moves (ruling (b)). RED: the tip 24bd00de7's line
  { const PROVX = { id: 'pv-diff-other', kind: 'openai-chat', label: 'Other', models: [{ id: 'other-1' }], modelsSource: 'manual' };
    const unplacedWorld = async (E) => {
      const w = world({ hot: false })(E); const sid = 'sess-diff-unplaced', fsid = 'sess-diff-unplaced-follower';
      const C = w.am.createSubscription({ name: 'acct-c' }).id; fs.writeFileSync(path.join(w.am.subDir(C), '.credentials.json'), CREDS(C), { mode: 0o600 });
      w.am.setProviderLookup((acct) => (acct && acct.id === C ? PROVX : null));
      w.am.updatePool(w.P, { members: [w.id.A, w.id.B, C] }); w.am.setPoolTarget(w.P, C); await tick();
      w.am.ensureSessionPoolLink(w.P, sid, w.id.A, { why: 'spawn' }); await tick();
      const st = w.am.slotTransitions;
      notHandedOn(st, () => w.am.ensureSessionPoolLink(w.P, sid, w.id.B, { why: 'auto-switch' }));   // its own move's row does not land
      await tick(); await quiet(async () => { w.am.remove(C); }); await tick();   // the default's member removed: the default UNPLACED
      const s = conv(w, sid, { claudeSessionId: 'cs-unplaced' }); w.sessions.set(sid, s);
      w.sessions.set(fsid, conv(w, fsid, { claudeSessionId: 'cs-unplaced-follower' }));
      return { w, s, fsid };
    };
    const runU = async (E) => {
      const { w, s, fsid } = await unplacedWorld(E); const sid = s._webuiId;
      const said = [], marked = []; const dflt0 = w.am.poolCurrent(w.P), link0 = w.am.poolCurrentFor(w.P, sid);
      const ev0 = global.__vsEvent, o = console.log, wn = console.warn;
      global.__vsEvent = (k, d) => { if (k === 'pool-member-auth-failed') marked.push(String((d && d.detail) || '').split(':')[0]); };
      console.log = (...x) => said.push(x.join(' ')); console.warn = (...x) => said.push(x.join(' '));
      try { w.eng.notePoolAuthFailure(s, sid, { status: 403, message: 'API Error: 403 permission_error' }); await tick(); } finally { console.log = o; console.warn = wn; global.__vsEvent = ev0; }
      return { dflt: `${w.name(dflt0)}→${w.name(w.am.poolCurrent(w.P))}`, link: `${w.name(link0)}→${w.name(w.am.poolCurrentFor(w.P, sid))}`, marked: marked.map((x) => w.name(x)),
        nobody: said.some((l) => l.includes('cannot be named')), followerRestart: said.some((l) => l.includes(`/${fsid}`) && l.includes('restart')) };
    };
    let tipSrc = withExports(engText);
    tipSrc = anchored(tipSrc, '    const defaultMoved = !nobody && accounts.poolCurrent(poolId) === memberId;\n', '    const defaultMoved = accounts.poolCurrent(poolId) === memberId;   /* RED: the tip 24bd00de7 — null === null */\n', 'nobody-is-the-default');
    const engTip = M.load(ENG_REL, tipSrc, 'nobody-is-the-default');
    const g = await runU(engX), r = await runU(engTip);
    ck(`POOL CURE (r9360) NOBODY IS NEVER ANYBODY: an UNPLACED default and a failure no member is named for — the default stays unplaced, no follower is restarted, nothing marked, the conversation's own link moves (${J(g)})`,
      g.dflt === 'nobody→nobody' && !g.followerRestart && g.marked.length === 0 && g.nobody && g.link === 'B→A', g);
    ck(`POOL CURE RED (the tip 24bd00de7, null === null): the unplaced default is placed onto A and the follower is restarted (${J(r)})`, r.dflt === 'nobody→A' && r.followerRestart, r); }
  // (2) THE ALTERNATIVE AT A WALL, judged ON THE RESET CREDIT's VERDICT (r9268 (iii)): A walled, B healthy (their readings in the world)
  const RC = require(path.join(REPO, 'src/reset-credit.js'));
  ck('POOL CURE (r9268 (iii)) the wall\'s rung hands poolAlternativeFor\'s own answer to the verdict (its own text)', engText.includes('    const poolAlternative = poolAlternativeFor(session, now);') && engText.includes('inTurn: warmth.inTurn, warm: warmth.warm, poolAlternative, ladderPosition:'));
  const readings = (w) => { const now = Date.now(), ns = Math.floor(now / 1000); for (const [id, u] of [[w.id.A, 1], [w.id.B, 0.1]]) fs.writeFileSync(path.join(w.dataDir, 'usage-cache', String(id).replace(/[^\w.-]/g, '_') + '.json'), JSON.stringify({ fetchedAt: now, source: 'rate-limit-event', fiveHour: { utilization: u, resetsAt: ns + 3600 }, sevenDay: { utilization: u, resetsAt: ns + 5 * 86400 } })); };
  const verdictAt = async (E, mk) => {
    const { w, s } = await mk(E); readings(w);
    let alt = 'unasked'; await quiet(async () => { alt = w.eng.poolAlternativeFor(s); });
    const ns = Math.floor(Date.now() / 1000);
    const v = RC.resetCreditVerdict({ vendor: 'openai', wallHit: true, creditsLeft: 2, resetsAtSec: ns + 3600, nowSec: ns, periodSec: 5 * 3600, remainingPct: 0, inTurn: false, warm: false, poolAlternative: alt, ladderPosition: 'wall' });
    return { alt, use: v.use, reason: v.reason };
  };
  for (const [key, mk] of [['H7', sceneOf('H7')], ['H8', sceneOf('H8')], ['nobody (a Codex record unread)', codexUnread]]) {
    const g = await verdictAt(engX, mk), r = await verdictAt(engRel, mk);
    ck(`POOL CURE (r9268 (iii)) ${key}: NO stored credit is spent by itself — the verdict switches first (${J(g)})`, g.use === false && g.alt !== false, g);
    ck(`POOL CURE RED (the release) ${key}: the link's reading finds no alternative and the verdict SPENDS a stored credit by itself (${J(r)})`, r.use === true && r.alt === false, r);
  }
  // (3) THE PIN's «current» — a provider-served conversation (H9) pinned onto B is a cross move, never a hot re-point answering «placed»
  const pinAt = async (E, key) => {
    const { w, s } = await sceneOf(key)(E); const sid = s._webuiId; w.sessions.set(sid, s);
    const said = []; let r = null; const o = console.log, wn = console.warn; console.log = (...x) => said.push(x.join(' ')); console.warn = () => { };
    try { r = w.eng.setConversationPin(sid, w.id.B, { by: 'user', quiet: true }); await tick(); } finally { console.log = o; console.warn = wn; }
    const placed = !!(r && r.placed);
    return { placed, reason: (r && r.reason) || null, pending: !!(r && r.pending), current: w.name(r ? (r.current ?? null) : 'no answer'), link: w.name(w.am.poolCurrentFor(w.P, sid)), notKnown: said.some((l) => l.includes('not known')),
      fromA: said.some((l) => l.includes(`from ${w.id.A}`)) || (!placed && !!r && r.current === w.id.A) };   // its journal's «from», else the answer's «current» where nothing was placed
  };
  { const g = await pinAt(engX, 'H9'), r = await pinAt(engRel, 'H9');
    ck(`POOL CURE (r9268 (ii)) H9: a pin onto B is judged from R — never a hot re-point that answers «placed» while the provider serves (${J(g)})`, !(g.placed && g.reason === 'pin' && !g.pending), g);
    ck(`POOL CURE RED (the release) H9: the pin re-points the link hot onto B and answers «placed» (${J(r)})`, r.placed && r.reason === 'pin' && r.link === 'B', r); }
  // H6 WAS NEVER A PARTING OF THE PIN (a second correction of record 3277's reading, found by this leg's first gate): the release's own-link
  // test is hasOwnPoolLink, which counts an UNPLACED conversation as its own, and its link answers nobody — the release said «not known»
  // there too. Pinned as such: the cure and the release say the same
  { const g = await pinAt(engX, 'H6'), r = await pinAt(engRel, 'H6');
    ck(`POOL CURE (r9268) H6, an unplaced conversation: the pin's «current» is not known, as the release already said — never the default A (cure ${J(g)} · release ${J(r)})`, !g.fromA && g.notKnown && !r.fromA && r.notKnown, { g, r }); }
}

// ── THE ROUTES STAGE (B-87fd (3), 主开发 r6701 (c), r9161 (2), r9244): THE READING — tests only; no cure here. Its 17 rows are read from
// the parity table; each is judged by what its route names to a person or decides on, in the nine scenes. RUN: the route names the
// member a conversation bills NOW (accounts.poolMemberOfSession) — judged against the one answer. FLAG: the route reads only whether
// the process HOLDS its member — judged against whether a hold answers. HANDED: the route hands a resolver's own answer through
// unchanged — that resolver's reads are rows of their own (named with their stage). DEFAULT: the pool's own default, shown or compared
// as such. CHOOSER: a person's pin or the fallback's target (it reads no payer). UNWIRED: an optional dependency nobody hands ──
console.log('THE ROUTES STAGE (r9161 (2)): the rows against the one answer, scene by scene');
{
  const ALL_ROWS = [];
  for (const m of parityText.matchAll(/^ {2}\['([^']+)', '([^']+)', '([^']+)', '([a-z]+)', (\d+)\]/gm)) ALL_ROWS.push({ resolver: m[1], file: m[2], fn: m[3], stage: m[4], n: Number(m[5]) });
  const ROUTE_ROWS = ALL_ROWS.filter((r) => r.stage === 'routes');
  ck(`the routes stage's rows are read from test-billing-slot-parity's ROWS (${ROUTE_ROWS.length})`, ROUTE_ROWS.length === 17, ROUTE_ROWS.length);
  const TX = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
  const PM = TX('src/routes/provider-models.js'), AUR = TX('src/server/account-usage-routes.js'), CHE = TX('src/server/channels-engine.js'), CHW = TX('src/server/channels-wiring.js'),
    RCR = TX('src/routes/reset-credit.js'), SES = TX('src/routes/sessions.js'), BRR = TX('src/server/bulk-resume-routes.js');
  const RUN_T = {   // resolver|fn → [its file's text, the route's own line, what a person sees from it]
    'poolMemberOfSession|poolAuth': [serverText, 'curId = accounts.poolMemberOfSession(a.id, s, s._webuiId || null, { shown: true }).id || null;', 'the card\'s pool chip: the member it bills (poolTarget)'],
    'poolMemberOfSession|accountOfSession': [PM, 'try { m = acctGet(accounts.poolMemberOfSession(a.id, s, s._webuiId || null).id); } catch { }', 'the model menu\'s account: the member it bills, else the pool itself'],
  };
  const FLAG_T = {
    'poolMemberOfSession|(module)': [AUR, 'let held = false; try { held = !!accounts.poolMemberOfSession(id, sess, sid).held; } catch { }', 'a default move\'s restart list: a HELD process gets no attribution row at the move (it bills its member until its restart lands)'],
  };
  const HANDED_T = {   // resolver|fn → [its file's text, the route's own line, the resolver whose own reads are rows]
    'accountOfSession|cliTarget': [PM, 'return { backend, account: accountOfSession(s) || { backend }, host: s.host || null };', 'accountOfSession'],
    'accountOfSession|registerProviderModelRoutes': [PM, '...menu(backend, accountOfSession(s) || { backend }, s.host || null, hk) });', 'accountOfSession'],
    'cliTarget|cliDoor': [PM, 'const t = cliTarget(req.body || {});', 'cliTarget'],
    'refreshCodexForPerson|registerResetCreditRoutes': [RCR, 'const r = await engine.refreshCodexForPerson({ key, sessionId: sid(req.body && req.body.sessionId) });', 'refreshCodexForPerson'],
    'resetCreditPreview|registerResetCreditRoutes': [RCR, 'res.json(engine.resetCreditPreview(String(req.params.id), { preferSessionId: sid(req.query && req.query.sessionId) }));', 'resetCreditPreview'],
    'sessionAuth@server.js|activeSessionsPayload': [serverText, 'auth: sessionAuth(s),', 'sessionAuth'],
    'sessionAuth@src/routes/sessions.js|setup': [SES, 'auth: ctx.sessionAuth ? ctx.sessionAuth(s) : null,', 'sessionAuth'],
    'stoppedPlan|stopped': [BRR, 'const plan = ar.stoppedPlan(now);', 'stoppedPlan'],
  };
  const DEFAULT_T = {
    'poolCurrent|poolDefault': [serverText, 'poolDefault: (() => { try { const d = accounts.poolCurrent(a.id, { shown: true });', 'the chip\'s tooltip: the pool\'s default'],
    'poolCurrent|(module)': [AUR, 'const after = accounts.poolCurrent(id);', 'a pool\'s default before and after its own change (the answer\'s «retargeted»)'],
  };
  const CHOOSER_T = {
    'fallbackDefaultTarget|(module)': [AUR, 'engine.fallbackDefaultTarget(', 'the default\'s target when the engine decides none'],
    'setConversationPin|(module)': [AUR, "const r = engine.setConversationPin(sid, memberId, { by: 'user', pressed: press, toPage });", 'a person\'s pin: the member they chose (its «current» is the pool stage\'s row; B-ca30: its door\'s press handed down)'],
    'setConversationPin|pinRoad': [AUR, 'const r = engine.setConversationPin(sid, memberId, { by });', 'the automation verb\'s pin: the member asked for'],
  };
  const UNWIRED_T = { 'accountOfSession|pathBudgetVerdict': 'the channels engine\'s optional dependency: its one creator (channels-wiring) hands none, so a path\'s wake refusal never names an account' };
  ck('ROUTES the session list\'s sessionAuth IS server.js\'s (setupSessions is handed it)', serverText.includes('hosts, accounts, sessionAuth, serverSetting'));
  ck('ROUTES UNWIRED accountOfSession|pathBudgetVerdict: the engine reads an optional dependency its one creator never hands (channels-wiring, server.js name none)',
    CHE.includes("acct = typeof deps.accountOfSession === 'function' && last.cid ? deps.accountOfSession(String(last.cid)) : null;") && CHW.includes('const channels = createEngine({') && !CHW.includes('accountOfSession') && !serverText.includes('accountOfSession'));
  for (const [k, [t, pin]] of Object.entries({ ...RUN_T, ...FLAG_T, ...HANDED_T, ...DEFAULT_T, ...CHOOSER_T })) ck(`ROUTES ${k}: the route's own line (${pin.slice(0, 90)})`, t.includes(pin), pin);
  for (const [k, [, , via]] of Object.entries(HANDED_T)) { const own = ALL_ROWS.filter((r) => r.fn === via); ck(`ROUTES HANDED ${k}: ${via}'s own reads are rows (${own.map((r) => `${r.resolver} ${r.stage}`).join('; ') || 'NONE'})`, own.length > 0, own); }
  const kindT = (r) => { const k2 = `${r.resolver}|${r.fn}`; return RUN_T[k2] ? 'RUN' : FLAG_T[k2] ? 'FLAG' : HANDED_T[k2] ? 'HANDED' : DEFAULT_T[k2] ? 'DEFAULT' : CHOOSER_T[k2] ? 'CHOOSER' : UNWIRED_T[k2] ? 'UNWIRED' : null; };
  for (const r of ROUTE_ROWS) ck(`ROUTES row ${r.resolver} | ${r.file} | ${r.fn}: it has a kind here (${kindT(r) || 'NONE'})`, kindT(r) !== null);
  const RA = {};
  for (const sc of COST_SCENES) {
    const { w, s, first } = RD[sc.key]; const a = {};
    await quiet(async () => {
      try { const r = w.am.poolMemberOfSession(w.P, s, s._webuiId || null) || {}; a.id = r.id ?? null; a.held = !!r.held; } catch (e) { a.id = 'THREW ' + (e && e.message); a.held = null; }
      try { a.link = w.am.poolCurrentFor(w.P, s._webuiId) ?? null; } catch (e) { a.link = 'THREW ' + (e && e.message); }
      try { const v = w.am.poolMemberOfSession(w.P, s, s._webuiId || null, { shown: true }) || {}; a.shown = v.id ?? null; a.shownHeld = !!v.held; a.own = [w.eng.hasOwnPoolLink(w.P, s._webuiId), w.eng.hasOwnPoolLink(w.P, s._webuiId, { shown: true })]; a.dflt = [w.am.poolCurrent(w.P), w.am.poolCurrent(w.P, { shown: true })]; a.one = [w.eng.servedMemberOf(s), w.eng.servedMemberOf(s, { shown: true })]; } catch (e) { a.shown = 'THREW ' + (e && e.message); }
    });
    RA[sc.key] = a;
    // B-54e3 U1c: a list asks the same rule from memory — in every scene the member, the hold, the own link and the default it shows are the links'
    ck(`ROUTES ${sc.key}: what a list shows from memory is what the links say (${w.name(a.shown)}, held ${a.shownHeld}, own ${a.own}, the default ${(a.dflt || []).map((x) => w.name(x))}, the next request ${(a.one || []).map((x) => w.name(x))})`, a.shown === a.id && a.shownHeld === a.held && !!a.own && a.own[0] === a.own[1] && a.dflt[0] === a.dflt[1] && a.one[0] === a.one[1], a);
    ck(`ROUTES ${sc.key}: …and it showed that before anything had asked its links (${w.name(first[0][0])}, own ${first[0][1]}, the default ${w.name(first[0][2])})`, first[0].join() === first[1].join(), first);
  }
  {
    // WHAT THE NINE SCENES DO NOT PROVE: every link of theirs was written by this process. One that another hand moved is shown as it was kept until something that decides asks the
    // link; who asks, and that the pages are told then, is test-pool-pass-reads part 27's
    const { w, s } = await COST_SCENES[0].make(() => COST_SCENES[0].W(AccountManager)(engX)); await tick();
    require('../src/account-material.js').repointPoolSymlink(w.am.sessionPoolLinkPath(w.P, s._webuiId), w.am.subDir(w.id.A), null);
    const [kept, link, later] = await quiet(() => [linksOf(w, s, true), linksOf(w, s, false), linksOf(w, s, true)]);
    ck(`ROUTES H1, its link moved by another hand: a list shows ${w.name(kept[0])}, as kept, until a decision reads the link (${w.name(link[0])}), and ${w.name(later[0])} from then on`, kept[0] === w.id.B && link[0] === w.id.A && later[0] === w.id.A, { kept, link, later });
  }
  const OUT = ROUTE_ROWS.map((r) => {
    const k = kindT(r), per = {};
    for (const sc of COST_SCENES) {
      const { w, s, one, dflt } = RD[sc.key], A = RA[sc.key];
      if (k === 'RUN') per[sc.key] = (typeof A.id === 'string' && A.id.startsWith('THREW ')) ? { v: 'THREW', got: A.id } : { v: A.id === one ? 'agrees' : 'PARTS', got: w.name(A.id), one: w.name(one) };
      else if (k === 'FLAG') { const want = holdOfS(w, s) !== null; per[sc.key] = { v: A.held === want ? 'agrees' : 'PARTS', got: String(A.held), one: `${want} (${w.name(holdOfS(w, s))})` }; }
      else if (k === 'DEFAULT') per[sc.key] = { v: 'agrees', got: w.name(dflt), one: w.name(dflt) };
      else per[sc.key] = { v: 'printed' };
    }
    return { r, k, per };
  });
  console.log('  row by row (scenes H1…H9: = agrees · ✗ parts · p printed (handed, a chooser, unwired) · ! threw):');
  for (const { r, k, per } of OUT) console.log(`  ${String(k).padEnd(7)} ${COST_SCENES.map((sc) => ({ agrees: '=', PARTS: '✗', printed: 'p', THREW: '!' })[per[sc.key].v]).join('')}  ${r.resolver} | ${r.file} | ${r.fn} ×${r.n}`);
  for (const [k, why] of Object.entries(UNWIRED_T)) console.log(`  p ${k}: ${why}`);
  const parts = [];
  for (const { r, per } of OUT) for (const sc of COST_SCENES) if (per[sc.key].v === 'PARTS' || per[sc.key].v === 'THREW') { parts.push(`${r.resolver}|${r.fn}|${sc.key}`); console.log(`  ✗ ${r.resolver} | ${r.file} | ${r.fn} — ${sc.key}: it names ${per[sc.key].got} where the one answer is ${per[sc.key].one}`); }
  const byKind = OUT.reduce((m, { k }) => ((m[k] = (m[k] || 0) + 1), m), {});
  console.log(`  ROUTES STAGE: ${ROUTE_ROWS.length} rows — ${JSON.stringify(byKind)}; ${parts.length} row-scenes part`);
  ck(`ROUTES: no row parts from the one answer in the nine scenes (${parts.join(', ') || 'none'}); the kinds RUN 2, FLAG 1, HANDED 8, DEFAULT 2, CHOOSER 3, UNWIRED 1 (${JSON.stringify(byKind)})`,
    parts.length === 0 && byKind.RUN === 2 && byKind.FLAG === 1 && byKind.HANDED === 8 && byKind.DEFAULT === 2 && byKind.CHOOSER === 3 && byKind.UNWIRED === 1, { parts, byKind });
  // RED: the same routes reading the LINK (where the conversation's link points) — the scenes must catch it: the chip and the menu
  // would name the default's B for the process that holds A (H7, H8) and the link's A where the provider R serves (H9)
  const redParts = COST_SCENES.filter((sc) => RA[sc.key].link !== RD[sc.key].one).map((sc) => sc.key);
  ck(`ROUTES RED: a chip or a menu read from the link parts from the one answer where a hold decides (${redParts.join(', ') || 'nowhere'})`, ['H7', 'H8', 'H9'].every((x) => redParts.includes(x)), redParts);
}

// ── B-87fd's REMAINDER (主开发 r12929 (a)): THE LIVE COST IS PRICED ON THE RECORD's ONE ANSWER, as the ledger is ──────────────
// A hot Claude pool: the conversation's own link A, its request goes OUT, the pool re-points it to B, THEN its message is priced. The
// live estimate books it on A, the member that served it (liveCostKeyFor: the record's first move after the request, its `from`),
// never B, the link at pricing. A request that went out AFTER the move is B's; a conversation that is no pool's keeps its own key.
// RED: an anchored copy pricing on the link at pricing (the tip's resolveUsageKey) books the message in flight on B.
console.log('\nB-87fd\'s remainder (r12929 (a)): the live cost is priced on the record\'s one answer at the request\'s instant');
{
  const LIVE_AT = '  if (req && req.movedAt && req.key) return req.key;\n';
  const scene = async (E) => {
    const w = world()(E);
    const sid = 'sess-diff-live';
    w.am.ensureSessionPoolLink(w.P, sid, w.id.A, { why: 'spawn' }); await tick();
    const s = conv(w, sid); w.sessions.set(sid, s);
    s._lastRequestOutAt = Date.now(); await tick();                      // its request goes out on A
    w.am.ensureSessionPoolLink(w.P, sid, w.id.B, { why: 'auto-switch' }); await tick();   // the pool re-points it to B while the reply streams
    const inFlight = await quiet(() => w.eng.liveCostKeyFor(s));        // the message is priced now
    s._lastRequestOutAt = Date.now(); await tick();                      // the next request goes out on B
    const after = await quiet(() => w.eng.liveCostKeyFor(s));
    const own = { backend: 'claude', _webuiId: 'sess-diff-own', _accountId: w.id.A };   // a conversation that names A itself (no pool)
    const ownKey = await quiet(() => w.eng.liveCostKeyFor(own));
    return { inFlight: w.name(inFlight), after: w.name(after), own: w.name(ownKey) };
  };
  const cure = await scene(engX);
  ck(`a message whose request went out on A and was priced after the pool re-pointed the conversation to B is booked on A, the member that served it (${cure.inFlight}); the next request's on B (${cure.after}); a conversation that is no pool's keeps its own key (${cure.own})`,
    cure.inFlight === 'A' && cure.after === 'B' && cure.own === 'A', cure);
  const red = engText.split(LIVE_AT).length === 2 ? M.load(ENG_REL, anchored(withExports(engText), LIVE_AT, '  return resolveUsageKey(session);   /* RED r12929 (a): the tip — the link at pricing */\n', 'r12929 (a) the live cost priced on the link'), 'live-link') : null;
  ck('RED CONTROL: the patch hit the engine (the live cost priced on the link at pricing, as at the tip)', !!red);
  if (red) { const r = await scene(red); ck(`RED CONTROL (the tip): the message in flight across the re-point is booked on the NEW member's figure (${r.inFlight})`, r.inFlight === 'B', r); }
  // THE THREE PRICING SITES ask that one key (their resolveUsageKey rows moved to liveCostKeyFor in the parity census)
  const sbText = fs.readFileSync(path.join(REPO, 'src/server/session-brain.js'), 'utf8'), csjText = fs.readFileSync(path.join(REPO, 'src/server/stdout/claude-stream-json.js'), 'utf8');
  ck('the three live-cost sites price on liveCostKeyFor: the workflow tailer (its record\'s own stamp as the request\'s instant), session-brain\'s and the Claude stream reader\'s live notes',
    engText.includes('const acctKey = liveCostKeyFor(session, { requestOutAt: at });') && sbText.includes('const acctKey = liveCostKeyFor?.(session);') && csjText.includes('const acctKey = liveCostKeyFor?.(session);')
    && !/acctKey = resolveUsageKey\(/.test(engText + sbText + csjText));
  // r12937: A KEY OF NOTHING NOTES NOTHING, AT EACH SITE — it leaves BEFORE any cost is computed, never booked as the machine's own;
  // the ledger books that request by time (its own road, recordUsageAttribution, untouched).
  // (i) THE ENGINE: the record HELD at pricing (the cost writer's one answer meets ELEDGERHELD) answers no key
  const heldErr = () => Object.assign(new Error('a placed held slot ledger'), { code: 'ELEDGERHELD' });
  const held = await (async () => {
    const w = world()(engX); const sid = 'sess-diff-live-held';
    w.am.ensureSessionPoolLink(w.P, sid, w.id.A, { why: 'spawn' }); await tick();
    const s = conv(w, sid); w.sessions.set(sid, s); s._lastRequestOutAt = Date.now(); await tick();
    const st = w.am.slotTransitions, keep = { latestAt: st.latestAt, slotAt: st.slotAt };
    st.latestAt = () => { throw heldErr(); }; st.slotAt = () => { throw heldErr(); };
    try { return await quiet(() => w.eng.liveCostKeyFor(s)); } finally { Object.assign(st, keep); }
  })();
  ck(`(i) the engine: the record HELD at pricing answers NO key (${held === null ? 'null' : String(held)})`, held === null, held);
  // (ii) and (iii) THE TWO LIVE-NOTE SITES, each driven with a key of nothing and with a key (the control): no note and no price
  const { MessageManager } = require(path.join(REPO, 'src/message-manager.js'));
  const NZ = require(path.join(REPO, 'src/normalizers.js'));
  const rec = { type: 'assistant', requestId: 'req-live-1', uuid: 'u-live-1', message: { id: 'm-live-1', role: 'assistant', model: 'claude-sonnet-4-5', usage: { input_tokens: 10, output_tokens: 5 }, content: [{ type: 'text', text: 'hi' }] } };
  const stubOf = (key, notes) => new Proxy({ _vsuPending: new Map(), liveCostKeyFor: () => key, usageEstimator: { noteLive: (x) => notes.push(x) }, modelsMatch: () => false, servedDefinesModel: () => false, rerouteAnnouncedBy: () => null, recordIsLate: () => false },
    { get: (t, k) => (k in t ? t[k] : () => { }) });
  const sessOf = (id) => { const s = { mode: 'chat', backend: 'claude', name: id, cwd: '/tmp', host: null, claudeSessionId: null, backendSessionId: null, sockName: 'cw-' + id, buffer: '', createdAt: Date.now(), _webuiId: id, _taskRecords: {}, _accountId: 'pool-live' }; s._normalizer = new MessageManager(id); return s; };
  const streamSite = async (key) => {
    const notes = [], costs = [], activeSessions = new Map(), id = 'sess-live-csj-' + (key ? 'k' : 'n');
    const { attach } = require(path.join(REPO, 'src/server/stdout/claude-stream-json.js')).create({
      activeSessions, engine: stubOf(key, notes), CLAUDE_STREAM_TYPES: new Set(['system', 'assistant', 'user', 'result']), _seenStreamTypes: new Set(),
      USAGE_SCANNER_PATH: path.join(scratchDir('billing-slot-differential'), 'none'), checkClaudeGoalStatus() { }, noteModelSeen() { }, sbSeenFirst: () => true, hosts: null,
      usageHistory: { _cost: (...a) => { costs.push(a); return 0.01; } }, pagesRef: { current: null } });
    const s = sessOf(id); activeSessions.set(id, s);
    const h = { data: null, onData(cb) { h.data = cb; }, onExit() { } };
    await quiet(async () => { attach(s, id, h, { feedLive: NZ.feedLive, broadcastToSession() { }, broadcastActiveSessions() { }, readSessionMeta: () => ({}), writeSessionMeta() { }, updateSessionTodos() { }, applyTaskToolUpdate() { }, emitTaskListTodos() { } }); h.data(JSON.stringify(rec) + '\n'); await new Promise((r) => setTimeout(r, 40)); });
    return { notes: notes.length, costs: costs.length };
  };
  const brainSite = async (key) => {
    const notes = [], costs = [], id = 'sess-live-sb-' + (key ? 'k' : 'n');
    const SB = require(path.join(REPO, 'src/server/session-brain.js')).create({ engine: stubOf(key, notes), applyTaskToolUpdate() { }, updateSessionTodos() { }, getUsageHistory: () => ({ _cost: (...a) => { costs.push(a); return 0.01; } }) });
    await quiet(() => SB.claudeSideEffects(sessOf(id), id, rec));
    return { notes: notes.length, costs: costs.length };
  };
  const csN = await streamSite(null), csK = await streamSite('acct-live'), sbN = await brainSite(null), sbK = await brainSite('acct-live');
  ck(`(ii) the Claude stream reader: a key of nothing makes no live note and prices nothing (${JSON.stringify(csN)}); a key notes once (${JSON.stringify(csK)})`, csN.notes === 0 && csN.costs === 0 && csK.notes === 1 && csK.costs > 0, { csN, csK });
  ck(`(iii) session-brain: a key of nothing makes no live note and prices nothing (${JSON.stringify(sbN)}); a key notes once (${JSON.stringify(sbK)})`, sbN.notes === 0 && sbN.costs === 0 && sbK.notes === 1 && sbK.costs > 0, { sbN, sbK });
  // (iv) THE WORKFLOW TAILER (it reads a run's folder by a watcher): its key of nothing leaves before any cost, by its own text
  const onRec = engText.slice(engText.indexOf('      onRecord: (r) => {'), engText.indexOf('      onDrain: (n) => {'));
  ck('(iv) the workflow tailer: a key of nothing leaves (return) BEFORE its cost is computed or noted', onRec.length > 0 && onRec.indexOf('if (acctKey == null) return;') > 0 && onRec.indexOf('if (acctKey == null) return;') < onRec.indexOf('const cost = '), onRec.length);
  // ── r12966, THE FOLLOW: the legs the readers name, each by name (the WIRING of both engine literals is held by test-fable-cap-pool-storm
  // §10: every name a consumer destructures from `engine` — liveCostKeyFor at session-brain and the stream reader — is in the literal
  // server.js hands it, red without) ──
  let liveN = 0;
  const liveWorld = async (E = engX) => { const w = world()(E); const sid = 'sess-diff-lf-' + (++liveN); w.am.ensureSessionPoolLink(w.P, sid, w.id.A, { why: 'spawn' }); await tick(); const s = conv(w, sid); w.sessions.set(sid, s); return { w, s, sid }; };
  const capture = async (fn) => { const lines = [], o = console.log, wn = console.warn; console.log = (...a) => lines.push(a.join(' ')); console.warn = () => { }; try { return { v: await fn(), lines }; } finally { console.log = o; console.warn = wn; } };
  // (2a) THE HELD ANSWER OF requestSlotFor ITSELF: the engine's own slot record held when the request's account is read — no key,
  // the drop counted under its cause, and said ONCE a cause however many records drop
  {
    const { w, s } = await liveWorld();
    s._lastRequestOutAt = Date.now(); await tick();
    const st = w.app.locals.slotTransitions, keepAll = st.all;
    st.all = () => { throw heldErr(); };
    let r;
    try { r = await capture(async () => [w.eng.liveCostKeyFor(s), w.eng.liveCostKeyFor(s)]); } finally { st.all = keepAll; }
    const said = r.lines.filter((l) => /a live cost was not noted \(the slot record held\)/.test(l)).length, n = (w.eng.liveCostDropCounts() || {})['the slot record held'];
    ck(`(2a) requestSlotFor's own HELD answer (the engine's slot record held at the request's read): no key twice (${JSON.stringify(r.v)}), counted by its cause (${n}) and said ONCE a cause (${said} line)`, r.v[0] === null && r.v[1] === null && n === 2 && said === 1, { v: r.v, n, said });
  }
  // (2b) THE UNREAD LIST, by name: the accounts list unread at pricing — no key, counted under its own cause
  {
    const { w, s } = await liveWorld();
    s._lastRequestOutAt = Date.now(); await tick();
    w.am.held = () => ({ code: 'EIO', why: 'a placed unread list', at: 1 });
    let r; try { r = await capture(async () => w.eng.liveCostKeyFor(s)); } finally { delete w.am.held; }
    const n = (w.eng.liveCostDropCounts() || {})['the accounts list unread'];
    ck(`(2b) the accounts list UNREAD at pricing: no key (${r.v}), counted under its own cause (${n})`, r.v === null && n === 1, { v: r.v, n });
  }
  // (2c) TWO MOVES IN FLIGHT, A → B → C after the request went out on A: booked on A (the first move's «from»)
  {
    const { w, s, sid } = await liveWorld();
    const C = w.am.createSubscription({ name: 'acct-c' }).id; fs.writeFileSync(path.join(w.am.subDir(C), '.credentials.json'), CREDS(C), { mode: 0o600 });
    w.am.updatePool(w.P, { members: [w.id.A, w.id.B, C] }); await tick();
    s._lastRequestOutAt = Date.now(); await tick();
    w.am.ensureSessionPoolLink(w.P, sid, w.id.B, { why: 'auto-switch' }); await tick();
    w.am.ensureSessionPoolLink(w.P, sid, C, { why: 'auto-switch' }); await tick();
    const k = await quiet(() => w.eng.liveCostKeyFor(s));
    ck(`(2c) two moves in flight (A → B → C after the request went out on A): booked on A, the member it went out on (${w.name(k) === String(k) && k === C ? 'C' : w.name(k)})`, k === w.id.A, { k });
  }
  // (2d) AN UNKNOWN INSTANT: no request-out of this hub's life known (a restore before its first request) — the one answer as it stands
  {
    const { w, s, sid } = await liveWorld();
    w.am.ensureSessionPoolLink(w.P, sid, w.id.B, { why: 'auto-switch' }); await tick();
    const k = await quiet(() => w.eng.liveCostKeyFor(s));
    ck(`(2d) an UNKNOWN request instant: the one answer as it stands (${w.name(k)}) — no move is read without an instant`, k === w.id.B, { k: w.name(k) });
  }
  // (1) THE TAILER's MISSING STAMP (r12966 (1)): the main conversation's last request went out on A; the pool moves it to B; a WORKFLOW
  // record arrives. With its own stamp before the move it is A's, after the move B's; with NO stamp (or one that does not read) it asks
  // WITHOUT the move branch — the one answer as it stands (B), never the main conversation's earlier instant. RED: the tip (a record with
  // no stamp took the main conversation's latest request-out) books it on A
  const STAMPLESS_AT = '  const req = handed && !(Number(opts.requestOutAt) > 0) ? null : requestSlotFor(session, Date.now(), { requestOutAt: handed ? opts.requestOutAt : null });\n';
  const tailScene = async (E) => {
    const { w, s, sid } = await liveWorld(E);
    s._lastRequestOutAt = Date.now(); await tick();
    const before = Date.now(); await tick();
    w.am.ensureSessionPoolLink(w.P, sid, w.id.B, { why: 'auto-switch' }); await tick();
    const after = Date.now(); await tick();
    const ask = (o) => quiet(() => w.eng.liveCostKeyFor(s, o));
    return { before: w.name(await ask({ requestOutAt: before })), after: w.name(await ask({ requestOutAt: after })), none: w.name(await ask({ requestOutAt: null })), torn: w.name(await ask({ requestOutAt: Date.parse('not a stamp') || null })) };
  };
  const ts = await tailScene(engX);
  ck(`(1) the workflow tailer's record: its own stamp before the move is A's (${ts.before}), after it B's (${ts.after}); with NO stamp (${ts.none}) or one that does not read (${ts.torn}) the one answer as it stands — never the main conversation's earlier request`,
    ts.before === 'A' && ts.after === 'B' && ts.none === 'B' && ts.torn === 'B', ts);
  const redT = engText.split(STAMPLESS_AT).length === 2 ? M.load(ENG_REL, anchored(withExports(engText), STAMPLESS_AT, '  const req = requestSlotFor(session, Date.now(), { requestOutAt: handed ? opts.requestOutAt : null });   /* RED r12966 (1): the tip — a record with no stamp takes the main conversation\'s latest request */\n', 'r12966 (1) the stampless record asks the move branch'), 'live-stampless') : null;
  ck('RED CONTROL: the patch hit the engine (a record with no stamp asks the move branch from the main conversation\'s instant, as at the tip)', !!redT);
  if (redT) { const tr = await tailScene(redT); ck(`RED CONTROL (the tip): the workflow record with no stamp is booked on the OLD member (${tr.none}) by the main conversation's earlier request`, tr.none === 'A', tr); }
  // (2e) THE SAME MILLISECOND: a move stamped at the very millisecond its request went out reads as BEFORE it (the record's rule: a row at
  // the request's own instant is no move after it) — the request is the new member's
  {
    const { w, s, sid } = await liveWorld();
    w.am.ensureSessionPoolLink(w.P, sid, w.id.B, { why: 'auto-switch' }); await tick();
    const row = (w.app.locals.slotTransitions.all() || []).filter((x) => x.sessionId === sid).slice(-1)[0];
    s._lastRequestOutAt = row ? Number(row.at) : 0;
    const k = await quiet(() => w.eng.liveCostKeyFor(s));
    ck(`(2e) the SAME MILLISECOND (a move stamped at the request's own instant): read as before it — booked on the new member (${w.name(k)})`, !!row && k === w.id.B, { at: row && row.at, k: w.name(k) });
  }
}

// ── B-574d (主开发 r15162 (c)): A DEVICE'S REPORT IS ACKNOWLEDGED ONCE ITS ROWS ARE ON DISK ──────────────────────────────────────
// The device moved a pool's link by itself while no hub was there; the next hub records the move and acknowledges the report, and the
// device clears its log at that word. The row is only QUEUED in the report's turn, so the word waits for the ledger's write. THE SCENE: the
// write held ⇒ the move is in the record and nothing is acknowledged; a hard kill there (the folder as the disk holds it) ⇒ the device
// still has its log, tells the row again, and the next hub records it once and acknowledges it; a report told once more is no second row.
// A write the storage refused ⇒ no word either. RED: the word given in the report's turn — after the kill the move is in no record.
console.log('\nB-574d (r15162 (c)): a device\'s report is acknowledged once its rows are on disk');
{
  const SW = require(path.join(REPO, 'src/store-writer.js'));
  const agent = (log) => { const d = { log: log.slice(), acks: 0, async poolOrders(_o, tell) { if (d.log.length) tell(d.log.slice(), { n: d.log.length }); }, ackPoolOrdersLog(r) { d.acks++; d.log.splice(0, r.n); } }; return d; };
  const turns = async () => { for (let i = 0; i < 8; i++) await new Promise((r) => setImmediate(r)); };
  const scene = async (E) => {
    const dev = agent([]), w = world({ device: dev })(E), file = landedFile(w.am.slotTransitions.file), at = Date.now() + 5000;
    const onDisk = (f) => fs.readFileSync(f, 'utf8').split('\n').filter((l) => l && JSON.parse(l).at === at).length;
    const recorded = (am) => am.slotTransitions.all().filter((r) => r.at === at && r.to === w.id.B && r.sessionId === null).length;
    dev.log.push({ ts: at, poolId: w.P, sid: null, banner: 'fiveHour', from: w.am.subDir(w.id.A), to: w.id.B, link: w.am.subDir(w.P) });
    const over = { root: w.root + '-killed', id: w.id, P: w.P };
    const first = await placedWriter(async () => {
      const W = SW.storeWriter(), land = W.durable; let open; const gate = new Promise((r) => { open = r; });
      W.durable = async (f) => { await gate; return land(f); };   // the storage has not answered yet
      await quiet(() => w.eng.pushSealedOrders(w.P)); await turns();
      const held = { recorded: recorded(w.am), disk: onDisk(file), acks: dev.acks };
      fs.cpSync(w.root, over.root, { recursive: true, verbatimSymlinks: true });   // what a hard kill leaves
      const left = dev.log.slice();
      open(); await turns();
      return { held, left, landed: { disk: onDisk(file), acks: dev.acks, log: dev.log.length } };
    });
    const dev2 = agent(first.left), next = world({ device: dev2, over })(E), F2 = path.join(over.root, 'data', 'slot-transitions.jsonl');
    await quiet(() => next.eng.pushSealedOrders(next.P)); await next.am.slotTransitions.whenWritten(); await turns();
    const again = { recorded: recorded(next.am), disk: onDisk(F2), acks: dev2.acks, log: dev2.log.length };
    const dev3 = agent(first.left), third = world({ device: dev3, over })(E);
    await quiet(() => third.eng.pushSealedOrders(third.P)); await third.am.slotTransitions.whenWritten(); await turns();
    return { ...first, left: first.left.length, again, repeat: { disk: onDisk(F2), acks: dev3.acks } };
  };
  const refused = async (E) => {
    const dev = agent([]), w = world({ device: dev })(E); landedFile(w.am.slotTransitions.file);
    dev.log.push({ ts: Date.now() + 5000, poolId: w.P, sid: null, banner: 'fiveHour', from: w.am.subDir(w.id.A), to: w.id.B, link: w.am.subDir(w.P) });
    return placedWriter(async () => { SW.storeWriter().durable = async () => false; await quiet(() => w.eng.pushSealedOrders(w.P)); await turns(); return { acks: dev.acks, log: dev.log.length }; });
  };
  const c = await scene(engX), no = await refused(engX);
  ck(`the write held: the move is in the record (${c.held.recorded}), not on disk (${c.held.disk}), and nothing is acknowledged (${c.held.acks}); once it is on disk (${c.landed.disk}) the device hears it (${c.landed.acks}) and clears its log (${c.landed.log} left)`,
    c.held.recorded === 1 && c.held.disk === 0 && c.held.acks === 0 && c.left === 1 && c.landed.disk === 1 && c.landed.acks === 1 && c.landed.log === 0, c);
  ck(`a hard kill while the write is held: the device still has the row (${c.left}), tells it again, and the next hub records it once (${c.again.disk} on disk) and acknowledges it (${c.again.acks}); told once more it is no second row (${c.repeat.disk})`,
    c.again.recorded === 1 && c.again.disk === 1 && c.again.acks === 1 && c.again.log === 0 && c.repeat.disk === 1 && c.repeat.acks === 1, c);
  ck(`a write the storage refused: no word (${no.acks}), the device keeps its row (${no.log})`, no.acks === 0 && no.log === 1, no);
  const AT_ONCE = M.load(ENG_REL, anchored(withExports(engText), '    accounts.slotTransitions.whenWritten().then((kept) => { if (kept) dm.ackPoolOrdersLog(report); }).catch(() => { });\n', '    try { dm.ackPoolOrdersLog(report); } catch { }   /* RED r15162 (c): the word in the report\'s turn */\n', 'r15162 (c) the ack in the report\'s turn'), 'ack-at-once');
  const r = await scene(AT_ONCE);
  ck(`RED CONTROL (the word in the report's turn): acknowledged with nothing on disk (${r.held.acks} / ${r.held.disk}), the device's log is empty (${r.left}) and after the kill the move is in no record (${r.again.recorded})`, r.held.acks === 1 && r.held.disk === 0 && r.left === 0 && r.again.recorded === 0 && r.again.disk === 0, r);
}

for (const r of copiesCensus(M.files, M.dir, REPO, { minCopies: 21, label: 'billing-slot-differential: ' })) ck(r.name, r.pass);
console.log(`\n${fail ? 'FAILED' : 'ALL PASS'} (${pass}${fail ? `, ${fail} failed` : ''})`);
process.exit(fail ? 1 : 0);
