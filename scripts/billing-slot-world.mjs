// billing-slot-world.mjs — A POOL OF TWO MEMBERS AND NINE HISTORIES OF ITS MOVES, in the real AccountManager and the real pool engine over a temp data folder:
// the world of scripts/test-billing-slot-differential.mjs (B-87fd (3)) and of scripts/test-billing-answer-names.mjs (B-54e3). Every account and token is
// made up; each world is a folder of its own under the suite's scratch one; nothing is spawned. Its guard was asked once already (lib/ledger-asked.mjs).
import { scratchDir, anchored } from './scratch.mjs';
import './lib/ledger-asked.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { AccountManager } = require(path.join(REPO, 'src/accounts.js'));
const { waitEverySave, waitOnce } = require('./lib/accounts-landed.cjs');   // accounts.json is the store writer's: each save waited for, a world's set-up once
waitEverySave(AccountManager);
const { ClaudeCodeAdapter } = require(path.join(REPO, 'src/adapters/claude-code.js'));
export const tick = () => new Promise((r) => setTimeout(r, 3));   // rows of one scene on distinct milliseconds (the ledger orders by `at`)
export const CREDS = (id) => JSON.stringify({ claudeAiOauth: { accessToken: ['tok', id].join('-'), refreshToken: ['r', id].join('-'), expiresAt: Date.now() + 36e5, refreshTokenExpiresAt: Date.now() + 30 * 86400e3, subscriptionType: 'max' } });
const EXPORTS_AT = '    noMemberOf: noMemberNow, sessionBillingMember, wallKeyFor';
export const withExports = (src) => anchored(src, EXPORTS_AT, '    creditAsk, liveQuotaKeyFor, poolMemberOfSessionFor, _wallScope, wallAttributionFor, resolveUsageKey, linkMemberOf, servedMemberOf, poolDefaultOf, wallSlotFor, noMemberOf: noMemberNow, sessionBillingMember, wallKeyFor', 'the engine\'s export list');
export const conv = (w, sid, extra = {}) => ({ backend: w.backend, mode: 'chat', host: null, _webuiId: sid, _accountId: w.P, pty: { write() { } }, name: sid, createdAt: Date.now(), ...extra });

/** `name`: the suite's scratch folder; `engX`: the engine a world is made with where none is handed → { world, SCENES (H1 … H8), COST_SCENES (with H9), PROVIDER } */
export function worldOf({ name, engX }) {
  // ── THE WORLD: one pool P of two members A and B (A its default), the real accounts and engine over a temp data folder ──
  let worlds = 0;
  function world({ backend = 'claude', hot = true, AMC = AccountManager, answerThrows = false, device = null, over = null } = {}) {   // device: a stand-in for this machine's agent; over: another world's folder, opened again (a hub's next start)
    const sessions = new Map();
    const root = over ? over.root : path.join(scratchDir(name), 'w' + (++worlds)), dataDir = path.join(root, 'data'), cacheDir = path.join(dataDir, 'usage-cache');   // scratchDir answers ONE folder a process: each world its own under it
    if (backend === 'codex') process.env.CODEX_HOME = path.join(root, 'shared-codex');   // the codex seeder's shared home: the scratch one, never a real ~/.codex
    fs.mkdirSync(dataDir, { recursive: true });
    const am = new AMC({ dataDir });
    const mk = (tag) => {
      if (backend === 'codex') { const { id } = am.createCodexSubscription({ name: 'cx-' + tag }); fs.writeFileSync(path.join(am.codexSubDir(id), 'auth.json'), JSON.stringify({ auth_mode: 'chatgpt', tokens: { access_token: ['tok', tag].join('-') } })); return id; }
      const id = am.createSubscription({ name: 'acct-' + tag }).id; fs.writeFileSync(path.join(am.subDir(id), '.credentials.json'), CREDS(id), { mode: 0o600 }); return id;
    };
    const { id, P } = over || waitOnce(am, () => {
      const id = { A: mk('a'), B: mk('b') }, P = am.createPool({ name: 'pool-diff', backend, members: [id.A, id.B] }).id;
      am.setPoolTarget(P, id.A); am.updatePool(P, backend === 'codex' ? { auto: true } : { auto: true, hot });   // a codex pool is cold by its harness
      return { id, P };
    });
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
      const nameOf = (x) => (x === P ? 'the pool P' : x === id.A ? 'A' : x === id.B ? 'B' : x == null ? 'nobody' : String(x));
      return { am, eng, P, id, backend, sessions, name: nameOf, root, dataDir, app };   // app: the engine's own slot record (app.locals.slotTransitions), for r12966 (2)
    };
  }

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
  // 主开发 r6511 (i): a PROVIDER member, whose key rides the process's environment: ws-create stamps it, and the record carries no provider hold
  const PROVIDER = { id: 'pv-diff-router', kind: 'openai-chat', label: 'Router', models: [{ id: 'router-1' }], modelsSource: 'manual' };
  const COST_SCENES = [...SCENES, { key: 'H9', what: 'a hot Claude pool, a spawn that landed on a PROVIDER member: linked to A as every spawn of the pool, stamped on the provider as ws-create stamps a provider spawn', make: async (W) => {
    const w = W(); w.am.setProviderLookup((acct) => (acct && acct.id === PROVIDER.id ? PROVIDER : null));
    const name0 = w.name; w.name = (x) => (x === PROVIDER.id ? 'R (the provider)' : name0(x));
    const sid = 'sess-diff-h9'; w.am.ensureSessionPoolLink(w.P, sid, w.id.A, { why: 'spawn' }); await tick();
    return { w, s: conv(w, sid, { _heldPoolMember: PROVIDER.id, _heldPoolOrigin: 'provider' }) }; }, W: (AMC) => world({ AMC }) }];
  return { world, SCENES, COST_SCENES, PROVIDER };
}
