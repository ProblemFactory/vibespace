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
import { scratchDir, anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47): the suite runs on a temp home of its own
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0, fail = 0;
const ck = (n, c, detail) => { if (typeof c !== 'boolean') throw new TypeError(`ck() was handed a ${typeof c} as its condition: ${n}`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + (detail === undefined ? '' : ' — ' + String(typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 600))); } };
const quiet = async (fn) => { const o = console.log, w = console.warn, e = console.error; console.log = () => { }; console.warn = () => { }; console.error = () => { }; try { return await fn(); } finally { console.log = o; console.warn = w; console.error = e; } };
const tick = () => new Promise((r) => setTimeout(r, 3));   // rows of one scene on distinct milliseconds (the ledger orders by `at`)
const CREDS = (id) => JSON.stringify({ claudeAiOauth: { accessToken: ['tok', id].join('-'), refreshToken: ['r', id].join('-'), expiresAt: Date.now() + 36e5, refreshTokenExpiresAt: Date.now() + 30 * 86400e3, subscriptionType: 'max' } });
const ENG_REL = 'src/server/usage-pool-engine.js';
const engText = fs.readFileSync(path.join(REPO, ENG_REL), 'utf8');
const serverText = fs.readFileSync(path.join(REPO, 'server.js'), 'utf8');
const wakeText = fs.readFileSync(path.join(REPO, 'src/server/delivery-wake.js'), 'utf8');
const arText = fs.readFileSync(path.join(REPO, 'src/server/auto-resume.js'), 'utf8');
const parityText = fs.readFileSync(path.join(REPO, 'scripts/test-billing-slot-parity.mjs'), 'utf8');
const { AccountManager } = require(path.join(REPO, 'src/accounts.js'));
const { ClaudeCodeAdapter } = require(path.join(REPO, 'src/adapters/claude-code.js'));
const M = mutantCopies('billing-slot-differential', REPO);
// THE ENGINE AS IT IS, with three of its own functions handed out (their text untouched): the resolvers its export list does not carry
const EXPORTS_AT = '    sessionBillingMember, wallKeyFor';
const withExports = (src) => anchored(src, EXPORTS_AT, '    liveQuotaKeyFor, poolMemberOfSessionFor, _wallScope, sessionBillingMember, wallKeyFor', 'the engine\'s export list');
const engX = M.load(ENG_REL, withExports(engText), 'exports');

// ── THE ROWS: the spend stage of the parity census, read from its own table (never retyped here) ──
const ROWS = [];
for (const m of parityText.matchAll(/^ {2}\['([^']+)', '([^']+)', '([^']+)', '([a-z]+)', (\d+)\]/gm)) if (m[4] === 'spend') ROWS.push({ resolver: m[1], file: m[2], fn: m[3], n: Number(m[5]) });
ck(`the spend stage's rows are read from test-billing-slot-parity's ROWS (${ROWS.length})`, ROWS.length >= 40, ROWS.length);

// ── THE WORLD: one pool P of two members A and B (A its default), the real accounts and engine over a temp data folder ──
let worlds = 0;
function world({ backend = 'claude', hot = true } = {}) {
  const sessions = new Map();
  const root = path.join(scratchDir('billing-slot-differential'), 'w' + (++worlds)), dataDir = path.join(root, 'data'), cacheDir = path.join(dataDir, 'usage-cache');   // scratchDir answers ONE folder a process: each world its own under it
  if (backend === 'codex') process.env.CODEX_HOME = path.join(root, 'shared-codex');   // the codex seeder's shared home: the scratch one, never a real ~/.codex
  fs.mkdirSync(dataDir, { recursive: true });
  const am = new AccountManager({ dataDir });
  const mk = (tag) => {
    if (backend === 'codex') { const { id } = am.createCodexSubscription({ name: 'cx-' + tag }); fs.writeFileSync(path.join(am.codexSubDir(id), 'auth.json'), JSON.stringify({ auth_mode: 'chatgpt', tokens: { access_token: ['tok', tag].join('-') } })); return id; }
    const id = am.createSubscription({ name: 'acct-' + tag }).id; fs.writeFileSync(path.join(am.subDir(id), '.credentials.json'), CREDS(id), { mode: 0o600 }); return id;
  };
  const id = { A: mk('a'), B: mk('b') };
  const P = am.createPool({ name: 'pool-diff', backend, members: [id.A, id.B] }).id;
  am.setPoolTarget(P, id.A); am.updatePool(P, backend === 'codex' ? { auto: true } : { auto: true, hot });   // a codex pool is cold by its harness
  fs.mkdirSync(cacheDir, { recursive: true });
  const app = { get() { }, post() { }, put() { }, delete() { }, use() { }, locals: {} };
  const autoResume = { armIfEnabled() { return true; }, noteFireOutcome() { }, noteRecovered() { }, noteNoPoolTarget() { }, statusFor: () => null };
  return (E = engX) => {
    const eng = E.create({
      app, rootDir: root, USAGE_CACHE_DIR: cacheDir, activeSessions: sessions, wss: { clients: new Set() }, WS_OPEN: 1, broadcastToSession() { },
      serverNotice() { }, serverSetting: () => undefined, getAccounts: () => am,
      getHosts: () => ({ device: async () => ({ poolOrders: async () => { }, ackPoolOrdersLog() { } }) }),
      getUsageHistory: () => ({ _cost: () => 0, ingestRemoteEvents() { } }), recordUsageAttribution() { }, adapterRegistry: { get: () => ClaudeCodeAdapter },
      getAutoResume: () => autoResume, getQuotaProbe: () => null, getSessionMetaStore: () => null,
    });
    const name = (x) => (x === P ? 'the pool P' : x === id.A ? 'A' : x === id.B ? 'B' : x == null ? 'nobody' : String(x));
    return { am, eng, P, id, backend, sessions, name };
  };
}
const conv = (w, sid, extra = {}) => ({ backend: w.backend, mode: 'chat', host: null, _webuiId: sid, _accountId: w.P, pty: { write() { } }, name: sid, createdAt: Date.now(), ...extra });

// ── THE SCENES: each a history written through the accounts' own writers (so the ledger records what they record) ──
const SCENES = [
  { key: 'H1', what: 'a hot Claude pool: the conversation\'s own link A, then moved to B', make: async (W) => { const w = W(); const sid = 'sess-diff-h1'; w.am.ensureSessionPoolLink(w.P, sid, w.id.A, { why: 'spawn' }); await tick(); w.am.ensureSessionPoolLink(w.P, sid, w.id.B, { why: 'auto-switch' }); return { w, s: conv(w, sid) }; }, W: () => world({ hot: true }) },
  { key: 'H2', what: 'a COLD Claude pool, the same moves (its process reads the link: nothing is held)', make: async (W) => { const w = W(); const sid = 'sess-diff-h2'; w.am.ensureSessionPoolLink(w.P, sid, w.id.A, { why: 'spawn' }); await tick(); w.am.ensureSessionPoolLink(w.P, sid, w.id.B, { why: 'auto-switch' }); return { w, s: conv(w, sid) }; }, W: () => world({ hot: false }) },
  { key: 'H3', what: 'a Claude conversation with no link of its own: the pool\'s default moved A → B', make: async (W) => { const w = W(); const sid = 'sess-diff-h3'; const s = conv(w, sid); await tick(); w.am.setPoolTarget(w.P, w.id.B); return { w, s }; }, W: () => world() },
  { key: 'H4', what: 'a Claude conversation pinned to B while the default stays A', make: async (W) => { const w = W(); const sid = 'sess-diff-h4'; await tick(); w.am.ensureSessionPoolLink(w.P, sid, w.id.B, { why: 'pin' }); return { w, s: conv(w, sid) }; }, W: () => world() },
  { key: 'H5', what: 'a Claude conversation moved twice, A → B → A', make: async (W) => { const w = W(); const sid = 'sess-diff-h5'; w.am.ensureSessionPoolLink(w.P, sid, w.id.A, { why: 'spawn' }); await tick(); w.am.ensureSessionPoolLink(w.P, sid, w.id.B, { why: 'auto-switch' }); await tick(); w.am.ensureSessionPoolLink(w.P, sid, w.id.A, { why: 'auto-switch' }); return { w, s: conv(w, sid) }; }, W: () => world() },
  { key: 'H6', what: 'a Claude conversation left UNPLACED: its link gone and the pool\'s mark set, the state a member removal leaves when no member of its provider can take it (the ledger is told nothing)', make: async (W) => {
    const w = W(); const sid = 'sess-diff-h6'; w.am.ensureSessionPoolLink(w.P, sid, w.id.A, { why: 'spawn' }); await tick();
    fs.unlinkSync(w.am.sessionPoolLinkPath(w.P, sid)); const rec = w.am._state.accounts.find((x) => x.id === w.P); w.am._markUnplaced(rec, sid, w.id.A, null); w.am._save();
    return { w, s: conv(w, sid) }; }, W: () => world() },
  { key: 'H7', what: 'a Codex pool (no per-conversation link): the process stamped on A at its spawn, then the default moved A → B', make: async (W) => { const w = W(); const sid = 'sess-diff-h7'; const s = conv(w, sid, { _heldPoolMember: w.id.A, _heldPoolOrigin: 'stamp' }); await tick(); w.am.setPoolTarget(w.P, w.id.B); return { w, s }; }, W: () => world({ backend: 'codex' }) },
  { key: 'H8', what: 'a Codex pool, a process with no stamp started while A was the default, then the default moved A → B (the ledger names its start)', make: async (W) => { const w = W(); const sid = 'sess-diff-h8'; const s = conv(w, sid); await tick(); w.am.setPoolTarget(w.P, w.id.B); return { w, s }; }, W: () => world({ backend: 'codex' }) },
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
  'spendGuard.authorize|src/server/delivery-wake.js|startOne': 'an ENDED conversation\'s reopen: the payer it builds names the account and no conversation (webuiId null) — so it is the pool\'s default',
  'spendGuard.authorize|src/server/conversation-ops.js|openConversation': 'an automation key\'s NEW conversation: no account and no conversation yet',
  'spendGuard.authorize|src/server/usage-pool-engine.js|writeResetCreditViaHelper': 'the reset helper\'s own login, handed as the identity (no conversation)',
  'writeCodexReading|src/server/usage-pool-engine.js|writeResetCreditViaHelper': 'the reset helper\'s reading, filed under the login it ran on (no conversation)',
};
const kindOf = (r) => (HANDED[`${r.resolver}|${r.file}|${r.fn}`] ? 'HANDED' : RUN[r.resolver] ? 'RUN' : DERIVED[r.resolver] ? 'DERIVED' : DEFAULT[r.resolver] ? 'DEFAULT' : null);
for (const r of ROWS) ck(`row ${r.resolver} | ${r.file} | ${r.fn}: it has a kind here (${kindOf(r) || 'NONE'})`, kindOf(r) !== null);
for (const [n, d] of Object.entries(DERIVED)) for (const [text, line, what] of [d.pin, d.pin2]) ck(`DERIVED ${n} → ${d.from}: ${what} (its own text)`, text.includes(line));
ck('RUN authorizeSpend: server.js hands the guard\'s own authorize (its own text)', serverText.includes('authorizeSpend: (req) => spendGuard.authorize(req)'));
ck('HANDED delivery-wake: its payer names the account and no conversation (its own text)', wakeText.includes("return { _accountId: accountId, accountId, host: (meta && meta.host) || null, backend: backend || 'claude', webuiId: null, ended: true };"));

// ── THE KNOWN DISAGREEMENTS (the reading of this commit): resolver|scene → what a person is charged or shown wrongly ──
const RECORD_HOLD = 'the record names the pool\'s default B, but the process HOLDS A (its harness cannot switch a login while it runs) and bills A: here the resolver is right and the record is not — for a pool whose harness holds its login, the transition record (default rows only, no per-conversation row) cannot be the one answer until it carries the hold';
const UNPLACED_ONE = 'the record still names A (its last own row: the removal writes no row for an UNPLACED conversation), while the conversation bills nobody';
const OWED = {
  'sessionBillingMember|H6': `${UNPLACED_ONE}; this resolver says nobody — the record is the wrong side`,
  'poolMemberOfSessionFor|H6': `${UNPLACED_ONE}; this resolver says nobody — the record is the wrong side`,
  'fireIdentityFor|H6': `${UNPLACED_ONE}; this resolver names THE POOL's OWN ID: a continue's ceiling and its charge would be counted under the pool's id, a name no member's count reads`,
  'creditIdentityFor|H6': `${UNPLACED_ONE}; this resolver names THE POOL's OWN ID: a reset credit would be looked for under the pool's id`,
  'spendGuard.authorize|H6': `${UNPLACED_ONE}; the guard's verdict names THE POOL's OWN ID: a refusal or a charge would be said and counted under the pool's id`,
  'authorizeSpend|H6': `${UNPLACED_ONE}; the same guard verdict (the pool's own id)`,
  'identityFor@src/server/spend-guard.js|H6': `${UNPLACED_ONE}; the same guard verdict (the pool's own id)`,
  'authorizeSpendBatch|H6': `${UNPLACED_ONE}; the batch verdict names the pool's own id for it`,
  'identityFor@src/server/auto-resume.js|H6': `${UNPLACED_ONE}; carries fireIdentityFor's answer (the pool's own id)`,
  'stoppedPlan|H6': `${UNPLACED_ONE}; carries fireIdentityFor's answer (the pool's own id): the bulk resume would count it under the pool's id`,
  'writeResetCredit|H6': `${UNPLACED_ONE}; carries creditIdentityFor's answer (the pool's own id)`,
};
for (const sc of ['H7', 'H8']) for (const r of ['sessionBillingMember', 'fireIdentityFor', 'creditIdentityFor', 'heldPoolMemberFor', 'liveQuotaKeyFor', 'poolMemberOfSessionFor', 'spendGuard.authorize', 'authorizeSpend', 'identityFor@src/server/spend-guard.js', 'authorizeSpendBatch', 'identityFor@src/server/auto-resume.js', 'stoppedPlan', 'writeResetCredit']) OWED[`${r}|${sc}`] = RECORD_HOLD;

// ── THE MEASURE: every scene, every resolver, against the one answer ──
async function measure(E = engX) {
  const out = { one: {}, dflt: {}, ans: {}, rows: {} };
  for (const sc of SCENES) {
    const { w, s } = await sc.make(() => sc.W()(E));
    const now = Date.now();
    const one = w.am.slotTransitions.slotAt(s._webuiId, now, { poolId: w.P });
    const dflt = w.am.slotTransitions.slotAt(null, now, { poolId: w.P });
    out.one[sc.key] = { id: one ? one.id : null, scope: one ? one.scope : null, name: w.name(one ? one.id : null) };
    out.dflt[sc.key] = { id: dflt ? dflt.id : null, name: w.name(dflt ? dflt.id : null) };
    const ans = {};
    await quiet(async () => {
      for (const [n, f] of Object.entries(RUN)) { try { ans[n] = await f(w, s); } catch (e) { ans[n] = 'THREW ' + (e && e.message); } }
      for (const [n, d] of Object.entries(DERIVED)) ans[n] = ans[d.from];
      for (const [n, f] of Object.entries(DEFAULT)) { try { ans['DEFAULT:' + n] = await f(w); } catch (e) { ans['DEFAULT:' + n] = 'THREW ' + (e && e.message); } }
      try { ans['HANDED:payer'] = (w.eng.fireIdentityFor({ _accountId: w.P, accountId: w.P, host: null, backend: w.backend, webuiId: null, ended: true }) || {}).key ?? null; } catch (e) { ans['HANDED:payer'] = 'THREW ' + (e && e.message); }
    });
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
ck('the scenes are what they say: H1/H2/H4/H5 a conversation row, H3/H7/H8 the default (no row of its own), H6 its last own row', ['H1', 'H2', 'H4', 'H5', 'H6'].every((k) => OUT.one[k].scope === 'session') && ['H3', 'H7', 'H8'].every((k) => OUT.one[k].scope === 'default'), OUT.one);
ck('H7/H8: the record names B, the held process A (the held-aware resolver says so)', OUT.one.H7.name === 'B' && OUT.ans.H7.ans.heldPoolMemberFor === OUT.ans.H7.ans.sessionBillingMember && OUT.ans.H7.name(OUT.ans.H7.ans.sessionBillingMember) === 'A' && OUT.ans.H8.name(OUT.ans.H8.ans.sessionBillingMember) === 'A');

// RED CONTROL: the default for every conversation — the differential reads the partings OWED does not list
{ const SBM = '  let linkedId = null;\n  try { linkedId = accounts.poolCurrentFor(poolId, session?._webuiId || null) || null; } catch { }\n';
  const mut = M.load(ENG_REL, withExports(anchored(engText, SBM, '  let linkedId = null;\n  try { linkedId = accounts.poolCurrent(poolId) || null; } catch { }\n', 'sessionBillingMember asks the default')), 'sbm-default');
  const red = partsOf(await measure(mut)), extra = [...red].filter((p) => !owed.has(p));
  ck(`RED CONTROL: a sessionBillingMember that answers the pool's default for every conversation parts where a conversation has its own link — partings OWED does not list (${extra.slice(0, 6).join(', ')})`, extra.includes('sessionBillingMember|H1') && extra.includes('sessionBillingMember|H4') && extra.includes('fireIdentityFor|H4') && extra.includes('spendGuard.authorize|H4'), extra); }

for (const r of copiesCensus(M.files, M.dir, REPO, { minCopies: 2, label: 'billing-slot-differential: ' })) ck(r.name, r.pass);
console.log(`\n${fail ? 'FAILED' : 'ALL PASS'} (${pass}${fail ? `, ${fail} failed` : ''})`);
process.exit(fail ? 1 : 0);
