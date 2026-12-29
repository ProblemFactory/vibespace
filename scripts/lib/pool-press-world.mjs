// pool-press-world.mjs — ONE HUB WHOSE POOL HAS A FALLBACK PROVIDER, AND A PERSON WHO PRESSES «Move to» OR «Move back», for the six suites that ask what
// becomes of that press, and for test-pool-restart-gaps.mjs, -asks.mjs, -page.mjs and -rest.mjs (B-4b27) (B-574d, 主开发 r16801, lane lg-store-writes: one suite stood over ten seconds): scripts/test-pool-fallback-press.mjs (the fact, the
// two doors, the push), test-pool-fallback-press-held.mjs and -lands.mjs (held for the spend ledger's write, and at its landing), test-pool-fallback-press-ahead.mjs (a move or a restart ahead of
// it), test-pool-fallback-press-plain.mjs (the pool's plain restart ahead of it) and test-pool-fallback-press-ends.mjs (how it ends). All in one process, nothing spawned: the REAL engine, AccountManager, provider store, vault, resume
// line and spend guard on a scratch dir; stood in: the pages' sockets, the hub's end and reopen, the session list's notify. NOT a test-*.mjs: the tier census
// would demand a tier.
import { scratchDir } from '../scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { ledgerHold } from './ledger-hold.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
export const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
export const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// a press's move is MADE after its awaited refusal check (the managed settings read): the moves are read once the queue is empty
// and every move in flight has sent its restart — the fact itself, at most 3 s (a fixed settle raced the load on the box: line
// 893's lesson). A person's slot stays «in flight» until its restart LANDS (r3041 — never seen in this world), so the in-flight map
// alone is no fact here: it would wait the whole bound every time
export const made = (w) => !w.eng._fbQueue.size && [...w.eng._fbInFlight.keys()].every((sid) => w.restarts().some((t) => t.serverId === sid));
export const landed = async (w, ms = 3000) => { for (let t = 0; t < ms && !made(w); t += 25) await w.settle(); await w.settle(); };

const VE = require(path.join(REPO, 'src/server/vault-engine.js'));
const PS = require(path.join(REPO, 'src/server/provider-store.js'));
export const PSP = require(path.join(REPO, 'src/server/provider-spawn.js'));
export const MP = require(path.join(REPO, 'src/model-providers.js'));
const { AccountManager } = require(path.join(REPO, 'src/accounts.js'));

const DATA = scratchDir('pool-fallback-press');
export const vault = VE.create({ dataDir: DATA, kdf: { N: 1024, r: 8, p: 1 }, log: { log() {}, warn() {}, error() {} }, idleTimer: false, register: false });
await vault.setup('correct horse battery staple', {});
export const store = PS.create({ dataDir: DATA, vault: () => vault, log: () => {} });
const KEY = ['sk-', 'pool', '-fall', 'back-', 'b7d2e9'].join('');   // built at runtime (never a token-shaped literal)
export const ds = (await store.add({ preset: 'deepseek', key: KEY })).provider;
const wireAm = (AM, dir = DATA) => {
  const am = new AM({ dataDir: dir });
  am.setProviderLookup((a) => store.forAccount(a));
  am.setProviderSpawn(PSP.create({ providers: store, dataDir: dir }), (id, be, model) => PSP.modelFor(store, id, model, be));
  return am;
};
const login = (am, id) => fs.writeFileSync(path.join(am.subDir(id), '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: 'x', refreshToken: 'r', expiresAt: Date.now() + 36e5, refreshTokenExpiresAt: Date.now() + 20 * 864e5, subscriptionType: 'max' } }), { mode: 0o600 });

const { ClaudeCodeAdapter } = require(path.join(REPO, 'src/adapters/claude-code.js'));
const nowS = () => Math.floor(Date.now() / 1000);
export const cacheOf = (u5) => JSON.stringify({ fetchedAt: Date.now() - 60e3, source: 'on-demand', fiveHour: { utilization: u5, resetsAt: nowS() + 7200 }, sevenDay: { utilization: 0.4, resetsAt: nowS() + 3 * 86400 } });
const EMPTY_MANAGED = path.join(scratchDir('pool-fallback-press-managed-none'), 'none');   // the machine's managed Claude settings folder, stood in EMPTY (never the test machine's own)
export const world = ({ engM = null, cross = null, aHealthy = false, bHealthy = false, pools = 1, managedDir = EMPTY_MANAGED, landingMs = 90e3, fb = null, road = null } = {}) => {
  const dir = scratchDir('pool-fallback-press-eng'), root = fs.mkdtempSync(path.join(dir, 'w-')), dataDir = path.join(root, 'data');
  const wam = wireAm(AccountManager, dataDir);
  wam.setProviderRows(() => MP.rosterRowsOf(store.thirdParty(), { usable: (p) => vault.state() === 'unlocked' && store.hasKey(p.id) }));
  const WA = wam.createSubscription({ name: 'Member A' }).id, WB = wam.createSubscription({ name: 'Member B' }).id;
  login(wam, WA); login(wam, WB);
  const poolIds = [];
  for (let i = 0; i < pools; i++) {
    const id = wam.createPool({ name: i ? 'Team ' + (i + 1) : 'Team', members: [WA, WB] }).id;
    wam.setPoolTarget(id, WA); wam.updatePool(id, { hot: true, fallbackProviders: fb || [ds.id], ...(cross ? { crossProvider: cross } : {}) });
    poolIds.push(id);
  }
  const cacheDir = path.join(dataDir, 'usage-cache'); fs.mkdirSync(cacheDir, { recursive: true });
  fs.writeFileSync(path.join(cacheDir, WA + '.json'), aHealthy ? JSON.stringify({ ...JSON.parse(cacheOf(0.1)), fetchedAt: Date.now() - 30e3 }) : cacheOf(1)); fs.writeFileSync(path.join(cacheDir, WB + '.json'), cacheOf(bHealthy ? 0.1 : 1));   // aHealthy: A serves from its FIRST reading — never a walled reading turned healthy mid-scene (an unproven reset to the engine)
  const sessions = new Map(), notices = [], sent = [], items = [], cards = [], metas = new Map(), clients = new Set(), statusFns = [];
  const meta = { mode: 'ok', held: [] }, lists = { n: 0 };   // lists: the session list's ONE notify point, asked (r3918 (e))
  const metaStore = {
    readSessionMeta: (k) => metas.get(k) || null,
    writeSessionMeta: (k, m, o = {}) => {
      if (o.durable && meta.mode === 'fail') return Promise.resolve(false);
      if (o.durable && meta.mode === 'hold') return new Promise((res) => meta.held.push(() => { metas.set(k, m); res(true); }));
      metas.set(k, m); return Promise.resolve(true);
    },
  };
  const todos = {
    add(key, it) { const id = 'ut-' + (items.length + 1); items.push({ ...it, id, key, status: 'open' }); return { id }; },
    setStatus(id, status, by) { const it = items.find((x) => x.id === id); if (it) { it.status = status; it.by = by; } return it; },
    redrawItem(pred, { text, detail, i18n } = {}) { const it = items.find((x) => x.status === 'open' && pred(x)); if (!it) return { ok: false }; if (text) it.text = text; if (detail) it.detail = detail; if (i18n) it.i18n = i18n; it.redrawn = (it.redrawn || 0) + 1; return { ok: true }; },
    openItems() { return items.filter((x) => x.status === 'open'); }, onStatus(fn) { statusFns.push(fn); },
    dismiss(id) { const it = items.find((x) => x.id === id); if (!it) return; it.status = 'done'; it.by = 'tray'; for (const f of statusFns) f(it, { status: 'done' }); },
  };
  const eng = (engM || require(path.join(REPO, 'src/server/usage-pool-engine.js'))).create({
    app: { get() { }, post() { }, put() { }, delete() { }, use() { }, locals: {} }, rootDir: root, USAGE_CACHE_DIR: cacheDir, activeSessions: sessions,
    wss: { clients }, WS_OPEN: 1, broadcastToSession() { }, serverNotice: (k, t, o) => notices.push({ k, t, o }), serverSetting: () => undefined, getAccounts: () => wam,
    getHosts: () => ({ device: async () => ({ poolOrders: async () => { }, ackPoolOrdersLog() { } }) }),
    getUsageHistory: () => ({ _cost: () => 0, ingestRemoteEvents() { } }), recordUsageAttribution() { }, adapterRegistry: { get: () => ClaudeCodeAdapter },
    getAutoResume: () => ({ armIfEnabled() { }, noteFireOutcome() { }, noteRecovered() { }, noteNoPoolTarget() { }, statusFor: () => null, enabledFor: () => false, fireNow() { sent.push({ type: 'FIRE' }); } }),
    getQuotaProbe: () => null, getSessionMetaStore: () => metaStore, getUserTodos: () => todos, managedClaudeDir: managedDir, vaultState: () => vault.state(), fallbackLandingMs: landingMs,
    onSessionListChange: () => { lists.n++; }, ...(road ? { getRestartRoad: () => road, restartExitWaitMs: 300, restartSettleMs: 0 } : {}),
  });
  eng.usageEstimator.burnFor = () => ({});
  eng.usageEstimator.predictVerdict = () => ({ state: 'on', n: 99 });
  const mk = (sid, pool = poolIds[0], extra = {}) => {
    const s = { backend: 'claude', mode: 'chat', host: null, _webuiId: sid, claudeSessionId: 'cid-' + sid, _accountId: pool, name: sid, cwd: root, sockName: 'cw-' + sid, buffer: '', createdAt: Date.now(), pty: { write() { } },
      _spawnModel: 'sonnet', _pickedModel: 'sonnet', _pickedModelAt: Date.now(), _lastPtyDataAt: Date.now() - 20 * 60e3, _isStreaming: false, _turnState: 'idle', _historyLoaded: true,
      _normalizer: { injectPeerCard: (c) => cards.push({ sid, ...c }) }, ...extra };
    sessions.set(sid, s); metas.set(s.sockName, { backend: 'claude', name: sid });
    if (!extra._heldPoolMember) wam.ensureSessionPoolLink(pool, sid, WA, { why: 'spawn' });
    return s;
  };
  const mute = (f) => { const o = console.log, w = console.warn; console.log = () => { }; console.warn = () => { }; try { return f(); } finally { console.log = o; console.warn = w; } };
  const settle = () => new Promise((r) => setTimeout(r, 25));
  // the members' sign-in DISPLAY LANDINGS settle first and after (B-87fd unit 4: a member's reading is read through its identity group,
  // judged from those landings — before them two rows can share one group and the other's walled reading can stand for A)
  // (row B-f8f8) the hub keeps the past readings it wrote and reads each file of them ONCE, off the loop: until then a member is «not known yet» and its pool decides
  // on the raw readings, then once more. These scenes begin after a start's first seconds
  const keptRead = async () => { const e = eng.usageEstimator; mute(() => e.basisRaw([WA, WB])); for (let t = 0; t < 400 && e._keptAsked && e._keptAsked.size; t++) await new Promise((r) => setTimeout(r, 5)); };
  const pass = async (pool = poolIds[0]) => { await wam.displaySettled(); await keptRead(); mute(() => { eng._poolAutoLast.clear(); eng._poolSwitchAt.clear(); eng.maybePoolAutoSwitchForPool(pool, { force: true }); }); await settle(); await wam.displaySettled(); };
  const restarts = () => sent.filter((m) => m.type === 'pool-auto-switched').flatMap((m) => m.affected);
  const client = () => clients.add({ readyState: 1, send: (p) => sent.push(JSON.parse(p)) });
  return { am: wam, eng, A: WA, B: WB, P: poolIds[0], P2: poolIds[1], pools: poolIds, cacheDir, sessions, notices, sent, items, cards, metas, meta, mk, pass, settle, mute, restarts, client, todos, lists, dataDir };
};
export const fbItems = (w) => w.items.filter((x) => x.action && x.action.type === 'pool-cross-provider' && x.action.fallback === true);
export const wall = (w) => fs.writeFileSync(path.join(w.cacheDir, w.A + '.json'), JSON.stringify({ ...JSON.parse(cacheOf(1)), fetchedAt: Date.now() - 10e3 }));   // A walls AGAIN: a reading FRESHER than every one before it (the engine keeps the newest)
export const onFbRec = (w, sid, rec) => w.mk(sid, w.P, { claudeSessionId: 'cid-' + sid, _heldPoolMember: ds.id, _lastPtyDataAt: Date.now(), _poolFallback: { poolId: w.P, provider: ds.id, fromMember: w.A, toModel: 'deepseek-chat', at: Date.now() - 16 * 60e3, by: 'pool', ...rec } });
export const ENG = read('src/server/usage-pool-engine.js');

// ── A PRESS HELD FOR THE SPEND LEDGER's OWN WRITE (主开发 r15568 (1)) ─────────────────────────────────────────────────────────────────
const RL = require(path.join(REPO, 'src/server/resume-line.js'));
export const SG = require(path.join(REPO, 'src/server/spend-guard.js'));
export const SAID = (to) => `Could not move to ${to}: VibeSpace could not save its record of turns nobody typed — nothing moved; press again in a moment`;
export const STOPPED = (to) => `Could not move to ${to}: VibeSpace was stopping — nothing moved; press again`;
export const NOT_MADE = (to) => `Could not move to ${to}: when it came to your press, the move could not be made — nothing moved`;
export const hubRoad = () => { const r = { ended: [], reopened: [], own: [], w: null, gate: null }; r.shut = () => { let go = null; r.gate = new Promise((res) => { go = res; }); return () => { r.gate = null; go(); }; };   // shut: what is handed to the hub's line waits there
  r.end = async (t) => { r.ended.push(t.sessionId); r.w.sessions.delete(t.sessionId); return { ok: true }; }; r.reopen = async (item) => { r.reopened.push(item.sessionKey); r.own.push(item.own === true); return { ok: true }; };
  r.line = RL.createResumeLine({ start: (e) => (r.gate ? r.gate.then(() => e.payload.run(e)) : e.payload.run(e)), log: () => { } }); return r; };   // the product's own bounds: two run, ten of one asker wait
let n = 0;
export const nextSid = () => 'cw' + (++n);
export const pressHeld = async ({ engM = null, back = false, hub = false, none = false, landingMs = 90e3, end = (H) => H.land() } = {}) => {   // none: nothing is expected at the end — a few turns are given, no bound is waited out
  const road = hub ? hubRoad() : null, sid = nextSid(), w = world({ ...(engM ? { engM } : {}), aHealthy: back, road, landingMs }); if (road) road.w = w; else w.client();
  const s = back ? onFbRec(w, sid, { fromModel: 'sonnet' }) : w.mk(sid), first = back ? { ...s._poolFallback } : null;
  if (hub) s.clients = new Map();   // no page has it open
  await w.pass();
  const H = ledgerHold(fs.mkdtempSync(path.join(scratchDir('pool-fallback-press-ledger'), 'l-'))), G = w.eng.spendGuard, asked = [], bounds = [], wait = SG.whenLedgerHasRoom, clock = Date.now, later = (ms) => { const was = Date.now; Date.now = () => was() + ms; };   // later: that much time has gone by, as a fact and not a wait
  G.authorize = (o) => { asked.push(o.reason); return H.guard.authorize(o); }; G.note = (o) => H.guard.note(o); G.release = (o) => H.guard.release(o);
  SG.whenLedgerHasRoom = (ms) => { bounds.push(ms); return wait(ms); };   // the longest each wait may take, as the engine names it
  try {
    const used = H.useUp(), gone = () => w.restarts().length + (road ? road.reopened.length : 0), said = (W = SAID) => w.cards.filter((c) => c.sid === sid && c.text === W(back ? 'Member A' : 'DeepSeek')).length;
    const until = async (f, ms = 3000) => { for (let t = 0; t < ms && !f(); t += 25) await w.settle(); return f(); };
    const p = w.mute(() => (back ? w.eng.fallbackMoveBack(w.P, [sid]) : w.eng.answerCrossProviderAsk(((fbItems(w)[0] || { action: {} }).action.askId), { answer: 'once', sid })));
    await until(() => asked.length); await w.settle(); await w.settle();
    const recNow = () => (back ? s._poolFallback : (w.metas.get(s.sockName) || {}).poolFallback) || null, rec = recNow(), before = { used, queued: p && p.queued, asked: asked.length, gone: gone(), ended: road ? road.ended.length : 0, said: said(), record: back ? eq(rec, first) : rec === null, way: w.eng.fallbackMoveOf(sid, Date.now(), { made: false }) === (back ? w.A : ds.id) };
    await end(H, { w, s, sid, asked, until, bounds, gone, later, road }); if (none) for (let i = 0; i < 5; i++) await w.settle(); else await until(() => gone() || said() || said(STOPPED) || said(NOT_MADE)); await w.settle();
    return { before, asked: asked.length, gone: gone(), own: road ? road.own : w.restarts().map((t) => t.own === true), ended: road ? road.ended.length : 0, said: said(), stopped: said(STOPPED), notMade: said(NOT_MADE), quiet: !w.cards.some((c) => c.sid === sid && /^Could not move to /.test(c.text)),   // no word of a move not made, whatever place it names
      bounds, record: w.sessions.has(sid) && !gone() ? (back ? eq(recNow(), first) : !recNow()) : null };
  } finally { SG.whenLedgerHasRoom = wait; Date.now = clock; }
};
export const heldStill = (b) => b.used > 0 && b.queued === 1 && b.asked === 1 && b.gone === 0 && b.ended === 0 && b.said === 0 && b.record && b.way;
export const WHOLE = SG.LEDGER_WAIT_MS, LEFT = WHOLE - 3000;   // three of its seconds are gone when the first landing comes
export const kept = (r) => r.bounds.length === 2 && r.bounds[0] === WHOLE && r.bounds[1] > 0 && r.bounds[1] <= LEFT;
// `write` holds the next record's write back, so a move is ON ITS WAY for as long as a leg needs; what it answers lets it land
export const write = (w) => { w.meta.mode = 'hold'; return () => { w.meta.mode = 'ok'; for (const f of w.meta.held.splice(0)) f(); }; };
// the strip's press on ONE conversation, to `pv`, whatever its pool asks now: the door's whole answer
export const pressAt = (w, sid, pv = ds.id) => w.mute(() => w.eng.answerFallbackAsk({ askId: 'ask-other', key: w.P + ':' + pv, poolId: w.P, pv, sids: new Map([[sid, Date.now()]]), todoId: null, n: 1 }, 'once', Date.now(), { sid }));
export const pressOther = (w, sid) => pressAt(w, sid, 'pv-other');
export const waiting = (w) => [...w.eng._fbQueue.values()].map((e) => e.to);
// the first press is over, with its word: what comes after it is judged alone («Move back»)
export const failed = async (H, w, sid, until) => { H.refuse('ENOSPC'); if (!(await until(() => w.cards.some((c) => c.sid === sid && c.text === SAID('Member A'))))) throw new Error('NOT FORMED: the first press ended with its word'); };
// a door that finds a move or a restart of the conversation on its way: never «queued», and the place it really goes to (主开发 r16801)
export const alreadyTo = (r, to, label) => !!r && r.queued === 0 && r.already === 1 && r.to === to && r.toLabel === label;
export const placeUnsaid = (r) => !!r && r.ok !== false && r.queued === 0 && r.already === 1 && !('to' in r) && !('toLabel' in r);   // …and where its link does not say which: no place at all (B-b189)
export const NOBODY = ["  pressFallbackMove(poolId, sid, p.to, { again: p });\n  pumpFallbackMoves();\n}", '}'];   // a copy whose restart answers for no press behind it (restartOver)
