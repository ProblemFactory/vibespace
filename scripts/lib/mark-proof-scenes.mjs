// THE RESET MARK's ONE TRY — FOUR SCENES MADE BY THE REAL PRODUCT, for the page to draw (主开发 r8033, lane bl-accounts). The facts a
// conversation's page is handed, made by the REAL usage-pool engine, the REAL auto-resume, the REAL stopped-list route and the REAL
// typing path over a stand-in pool: Work (the pool's default), Home (marked reset by a person, unconfirmed), Spare — each at its weekly
// limit by its reading. ONE module, two readers: scripts/test-pool-mark-proof-chrome.mjs draws them (the pictures) and
// scripts/test-pool-mark-proof.mjs runs them (its fast twin: the same setup judged without a browser, so a setup that stops forming is
// red in the fast tier first). No hub, no network, no vendor program; every file in the caller's own scratch folder.
//   button — auto-resume statusFor of a conversation a limit stopped (Auto-continue off), after the person's press on Home: its `markTry`
//   route  — GET /api/sessions/stopped through the route's OWN handler (src/server/bulk-resume-routes.js), live: the dialog's source
//   second — the camera's scene 9: a start took the mark, its conversation went before its turn ran, the mark stands again; the person's
//            SECOND press (its reply: the toast's words) and the member the NEXT start is placed on (the strip's billing pill)
//   typed  — a message typed into the stopped conversation through the real typing path (src/server/user-input.js): the card it shows
//   riders — 主开发 r8256 (i): twenty conversations armed on Work's limit, each pinned to Spare (used up) and riding Work; the press on Home:
//            its reply (the toast names the conversation that went) and that conversation's «tries» card
// `mods` takes a copy of a module in its place (a red control's copy): { engine, autoResume, routes, userInput }.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { waitEverySave } = require('./accounts-landed.cjs');   // accounts.json is the store writer's — each save waited for

export const TITLES = Object.freeze({ s: 'Parser refactor', t: 'Search index', n1: 'Release notes', typed: 'Docs pass', rider: 'Billing export' });
export const TYPED_WORDS = 'carry on please';

export async function markProofScenes({ repo, root, mods = {} }) {
  const R = (p) => require(path.join(repo, p));
  const { ClaudeCodeAdapter } = R('src/adapters/claude-code.js');
  const { AccountManager } = R('src/accounts.js');
  waitEverySave(AccountManager);
  const ENG = mods.engine || R('src/server/usage-pool-engine.js'), AR = mods.autoResume || R('src/server/auto-resume.js');
  const BR = mods.routes || R('src/server/bulk-resume-routes.js'), UI = mods.userInput || R('src/server/user-input.js');
  fs.mkdirSync(root, { recursive: true });
  const MIN = 60e3, nowS = () => Math.floor(Date.now() / 1000);
  const CREDS = (id) => JSON.stringify({ claudeAiOauth: { accessToken: 'tok-' + id, refreshToken: 'r-' + id, expiresAt: Date.now() + 36e5, refreshTokenExpiresAt: Date.now() + 30 * 86400e3, subscriptionType: 'max' } });
  const OFF = { inUse: false, status: 'rejected', disabledReason: 'org_level_disabled' };   // the vendor's own record: paid overage rejected — a try cannot bill
  const reading = ({ u7 = 1, u5 = 0.1, days = 3 } = {}) => ({ fetchedAt: Date.now() - 60000, source: 'cli-usage', fiveHour: { utilization: u5, resetsAt: nowS() + 7200 }, sevenDay: { utilization: u7, resetsAt: nowS() + days * 86400 }, overage: { ...OFF, asOf: Date.now() } });
  const lines = [];
  const quietly = (f) => { const o = console.log, w = console.warn; console.log = (...a) => lines.push(a.join(' ')); console.warn = (...a) => lines.push(a.join(' ')); try { return f(); } finally { console.log = o; console.warn = w; } };
  const quietlyA = async (f) => { const o = console.log, w = console.warn; console.log = (...a) => lines.push(a.join(' ')); console.warn = (...a) => lines.push(a.join(' ')); try { return await f(); } finally { console.log = o; console.warn = w; } };
  const world = ({ armed = null } = {}) => {
    const dir = fs.mkdtempSync(path.join(root, 'w-')), dataDir = path.join(dir, 'data');
    const am = new AccountManager({ dataDir });
    if (!am.poolSupported()) return null;
    const [X, M, Y] = ['Work', 'Home', 'Spare'].map((name) => { const id = am.createSubscription({ name }).id; fs.writeFileSync(path.join(am.subDir(id), '.credentials.json'), CREDS(id), { mode: 0o600 }); return id; });
    const P = am.createPool({ name: 'Pool' }).id;
    am.setPoolTarget(P, X); am.updatePool(P, { auto: true, hot: true });
    const cacheDir = path.join(dataDir, 'usage-cache'); fs.mkdirSync(cacheDir, { recursive: true });
    const put = (id, c) => fs.writeFileSync(path.join(cacheDir, id + '.json'), JSON.stringify(c));
    put(X, reading({ days: 3 })); put(M, reading({ days: 2 })); put(Y, reading({ days: 4 }));
    // the person's mark, as the claim route stores it (src/usage-reset-claim.js), a minute old
    fs.writeFileSync(path.join(dataDir, 'usage-reset-claims.json'), JSON.stringify({ v: 1, claims: { [M]: { lanes: { 'plan:7d': { at: Date.now() - 60000, by: 'person', before: 100 } } } }, outcomes: {}, seen: {} }));
    const sessions = new Map();
    const arStub = { armIfEnabled: (id, s0, at) => (armed ? { id, resetsAt: at } : null), enabledFor: () => !!armed, noteFireOutcome: () => false, noteRecovered() { }, noteNoPoolTarget() { }, statusFor: () => null, fireNow() { }, armedIds: () => (armed ? [...armed.keys()] : []), armStamp: (id) => (armed && armed.has(id) ? armed.get(id) : null), fireNowOnClaim: () => ({ sent: true }), firesOutOn: () => [] };   // `armed`: id → its arm stamp (the press's pick reads them)
    const eng = ENG.create({
      app: { get() { }, post() { }, put() { }, delete() { }, use() { }, locals: {} }, rootDir: dir, USAGE_CACHE_DIR: cacheDir, activeSessions: sessions,
      wss: { clients: new Set() }, WS_OPEN: 1, broadcastToSession() { }, serverNotice() { }, serverSetting: () => undefined, getAccounts: () => am,
      getHosts: () => ({ device: async () => ({ poolOrders: async () => { }, ackPoolOrdersLog() { } }) }), getUsageHistory: () => ({ _cost: () => 0, ingestRemoteEvents() { } }), recordUsageAttribution() { }, adapterRegistry: { get: () => ClaudeCodeAdapter },
      getAutoResume: () => arStub, getQuotaProbe: () => null, getSessionMetaStore: () => null,
    });
    eng.usageEstimator.burnFor = () => ({});
    eng.usageEstimator.predictVerdict = () => ({ state: 'on', n: 99 });
    const mk = (sid, member = X, model = 'sonnet') => {
      const s = { backend: 'claude', mode: 'chat', host: null, _webuiId: sid, claudeSessionId: 'cid-' + sid, backendSessionId: null, _accountId: P, name: TITLES[sid] || ('conv ' + sid), cwd: dir, sockName: 'mp-' + sid, buffer: '', createdAt: Date.now(), pty: { write() { } },
        _spawnModel: model, _pickedModel: model, _pickedModelAt: Date.now(), _lastPtyDataAt: Date.now() - 20 * 60e3, _isStreaming: false, _turnState: 'idle', _autoResume: true };
      sessions.set(sid, s); am.ensureSessionPoolLink(P, sid, member, { why: 'spawn' }); return s;
    };
    const stop = (s, at) => { s._autoResume = false; s._stoppedBy = { kind: 'quota', memberId: X, at }; return s; };
    const nameOf = (id) => (id === X ? 'Work' : id === M ? 'Home' : id === Y ? 'Spare' : id == null ? null : String(id));
    return { am, X, M, Y, P, eng, sessions, mk, stop, nameOf, dir, on: (sid) => nameOf(am.poolCurrentFor(P, sid)) };
  };
  const out = { lines };

  // ── button + route: Auto-continue off, two conversations stopped on Work; the person's press on Home ──
  const a = world();
  if (!a) return { skip: 'pools are not supported on this platform', lines };
  a.stop(a.mk('s'), Date.now() - 3 * MIN); a.stop(a.mk('t'), Date.now() - 2 * MIN);
  const ar = AR.create({ dataDir: fs.mkdtempSync(path.join(root, 'ar-')), activeSessions: a.sessions, serverSetting: () => false, sendToSession: () => true,
    fireIdentity: () => ({ key: a.X, name: 'Work' }), beforeFire: (id, x, o) => a.eng.beforeAutoResumeFire(id, x, o),
    authorizeSpendBatch: (items) => ({ ok: true, attended: true, holds: items.map((x, i) => ({ sessionId: x.id, identity: x.identity, hold: 'h' + i })) }),
    renewSpend() { }, releaseSpend() { }, noteBatchSpend() { }, wallVerdict: () => ({ usable: false, blockedUntil: Date.now() + 2 * 86400e3 }),
    markTryOf: (x) => a.eng.markProofTryOf(x), noteDelivered: (id, ok, why) => { try { a.eng.markProofDelivered(id, ok, why); } catch { } }, bulkPaceMs: 5, bulkGateWaitMs: 20000, bulkGateHoldMs: 21000 });
  const press = quietly(() => a.eng.claimPressTest(a.M, ['plan:7d'], { pressed: { at: Date.now() } }));
  out.button = { press, status: quietly(() => ar.statusFor('s')), title: TITLES.s };
  const routes = {};
  BR.create({ activeSessions: a.sessions, getAutoResume: () => ar }).register({ get: (u, f) => { routes['GET ' + u] = f; }, post: (u, f) => { routes['POST ' + u] = f; }, put() { }, delete() { }, use() { } });
  const handler = routes['GET /api/sessions/stopped'] || null;
  const res = { code: 0, body: null, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; } };
  if (handler) quietly(() => handler({ headers: {}, query: {} }, res));
  out.route = { handler, code: res.code, body: res.body };

  // ── second: the camera's scene 9 — a start took the mark; its conversation went before its turn ran; the person presses again ──
  const b = world();
  const first = quietly(() => b.eng.poolChooserForModel(b.P, { model: 'sonnet', startProofId: 'sp-1' }));
  const n1 = b.mk('n1', first);
  const bound = quietly(() => b.eng.markProofStartBind(n1, { startProofId: 'sp-1' }));
  b.sessions.delete('n1');   // its conversation is gone before its first turn ran: the mark stands again (the start road still holds Home in flight)
  const reply = quietly(() => b.eng.claimPressTest(b.M, ['plan:7d'], { pressed: { at: Date.now() } }));
  const next = quietly(() => b.eng.poolChooserForModel(b.P, { model: 'sonnet' }));
  out.second = { first: b.nameOf(first), bound: !!bound, reply, next: b.nameOf(next), pool: 'Pool' };

  // ── typed: a message the person types into the stopped conversation, through the real typing path ──
  const c = world();
  const x = c.stop(c.mk('typed'), Date.now() - MIN);
  const cards = []; x._normalizer = { injectPeerCard: (cd) => { cards.push(String((cd && cd.text) || '')); } }; x._historyLoaded = true;   // the card the conversation shows
  let onAtWrite = null; const written = [];
  const send = UI.createUserInputSender({ activeSessions: c.sessions, adapterRegistry: { get: () => ({ formatChatInput: (text) => ({ stdinPayload: JSON.stringify({ type: 'user', message: { role: 'user', content: text } }), userMsg: null }) }) },
    BUFFERS_DIR: fs.mkdtempSync(path.join(root, 'ui-bufs-')), broadcastToSession() { }, feedLive() { }, autoResume: null, reattachLocalPty() { }, ptyQuietSince: () => 0,
    writeSessionInput: (s0, line) => { onAtWrite = c.on('typed'); written.push(line); }, onPersonTurn: (id, s0) => c.eng.markProofOnTyped(id, s0), log() { } }).send;
  const r = await quietlyA(async () => send('typed', TYPED_WORDS, { origin: 'ws', steer: true, personPage: true }));   // the frame the page's own box sends
  out.typed = { ok: !!(r && r.ok), written: written.length, onAtWrite, card: cards.find((t) => /^Pool "/.test(t)) || null, cards: cards.length, title: TITLES.typed, words: TYPED_WORDS };

  // ── riders (主开发 r8256 (i)): twenty armed on Work, each pinned to Spare (used up) and riding Work; the press on Home moves the oldest ──
  const armed = new Map(), d = world({ armed });
  const rcards = new Map();
  for (let i = 0; i < 20; i++) {
    const id = 'r' + String(i).padStart(2, '0'), s = d.mk(id);
    s.name = i === 0 ? TITLES.rider : `Task ${i + 1}`; s._stoppedBy = { kind: 'quota', memberId: d.X, at: Date.now() - (60 - i) * MIN }; s._poolPin = { memberId: d.Y, at: Date.now() - 3600e3 };
    s._normalizer = { injectPeerCard: (cd) => { if (!rcards.has(id)) rcards.set(id, []); rcards.get(id).push(String((cd && cd.text) || '')); } }; s._historyLoaded = true;
    armed.set(id, Date.now() - (40 - i) * MIN);
  }
  const pressR = quietly(() => d.eng.claimPressTest(d.M, ['plan:7d'], { pressed: { at: Date.now() } }));
  const went = [...armed.keys()].filter((id) => d.on(id) === 'Home');
  out.riders = { reply: pressR, went, stayed: [...armed.keys()].filter((id) => d.on(id) === 'Work').length, card: (rcards.get(went[0] || '') || []).find((t) => /^Pool "/.test(t)) || null, title: TITLES.rider };
  return out;
}
