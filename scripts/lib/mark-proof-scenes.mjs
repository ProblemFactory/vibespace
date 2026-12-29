// THE RESET MARK ON 2.369.433 — ITS SCENES MADE BY THE REAL PRODUCT, for the page to draw (主开发 r8033, r8865 (8); lane bl-accounts).
// The facts a conversation's page is handed, made by the REAL usage-pool engine over a stand-in pool and a stand-in auto-resume: Work
// (the pool's default), Home (marked reset by a person, unconfirmed), Spare — each at its weekly limit by its reading. ONE module, two
// readers: scripts/test-pool-mark-proof-chrome.mjs draws them (the pictures) and scripts/test-pool-mark-proof.mjs runs them (its second
// part, the fast twin -table: the same setup judged without a browser, so a setup that stops forming is red in the fast tier first). No hub, no network, no
// vendor program; every file in the caller's own scratch folder.
//   cards  — A WALL's PROOF: "Parser refactor" walled on Work and placed on Home by the engine's own wall road; the «tries» card the
//            engine writes into it (markProofLine → feedPeerCard: the stand-in normalizer's injectPeerCard; its notice: the stand-in's
//            serverNotice), then its continue's delivery answering no (markProofDelivered, auto-resume's noteDelivered(id, false)):
//            its «not tried» card
//   start  — A START BOUND AS THE MARK's PROOF (the chooser's reservation, markProofStartBind at the created frame): the created frame's
//            `billing` (src/ws-create.js: its `proof`, { member, name }) and the Billing row's pooled identity as server.js poolAuth
//            builds it (`proofStart`: the session's _markProofStart)
//   second — the camera's scene 9 on the same world: the start's conversation goes before its turn ran, the mark stands again; the
//            person's SECOND press (the release's press: claimPressTest → markTryPick → resumeBatch) and the member the NEXT start takes
//   riders — 主开发 r8256 (i): twenty conversations stopped at Work's limit, each pinned to Spare (used up) and riding Work; the press on
//            Home picks the one that waited longest (a pin that does not hold is no pin to the pick, r8865 (3)) and hands it through the
//            stand-in's resumeBatch
// THE AUTO-RESUME STAND-IN offers what the release's press asks of src/server/auto-resume.js: `canTry` (the pick's verb: a live
// conversation, not streaming) and `resumeBatch` with the try's own pair — its walled check reads the try's own verdict (not usable ⇒
// `ended('walled')`, nothing handed, the row skipped as the plan skips it), else ONE planned and its continue handed AFTER the call
// returns, `sending()` first (false ⇒ the try ended meanwhile, nothing handed; true ⇒ the stop cleared as a delivered continue clears
// it). `settle()` waits every hand, so no scene's write outlives this module's answer.
// `mods` takes a copy of a module in its place (a red control's copy): { engine }.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { waitEverySave } = require('./accounts-landed.cjs');   // accounts.json is the store writer's — each save waited for

export const TITLES = Object.freeze({ s: 'Parser refactor', n1: 'Release notes', rider: 'Billing export' });

export async function markProofScenes({ repo, root, mods = {} }) {
  const R = (p) => require(path.join(repo, p));
  const { ClaudeCodeAdapter } = R('src/adapters/claude-code.js');
  const { AccountManager } = R('src/accounts.js');
  waitEverySave(AccountManager);
  const ENG = mods.engine || R('src/server/usage-pool-engine.js');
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
    const sessions = new Map(), notices = [], tries = [], hands = [];
    // `armed`: id → its arm stamp (a wall's proof is armed through armIfEnabled); null: Auto-continue off
    const arStub = { armIfEnabled: (id, s0, at) => (armed ? { id, resetsAt: at } : null), enabledFor: () => !!armed, noteFireOutcome: () => false, noteRecovered() { }, noteNoPoolTarget() { }, statusFor: () => null, fireNow() { }, armedIds: () => (armed ? [...armed.keys()] : []), armStamp: (id) => (armed && armed.has(id) ? armed.get(id) : null), firesOutOn: () => [],
      canTry: (id) => { const s0 = sessions.get(String(id)); return !!s0 && !s0._isStreaming; },
      resumeBatch(o) {
        const mt = o && o.markTry, batchId = 'rb-' + tries.push(mt || null);
        if (!mt) return { ok: true, batchId, planned: 0, skipped: [], failed: [] };
        let v = null; try { v = typeof mt.verdict === 'function' ? mt.verdict() : null; } catch { v = null; }
        if (v && v.usable === false) { try { if (typeof mt.ended === 'function') mt.ended('walled'); } catch { } return { ok: true, batchId, planned: 0, skipped: [{ id: String(mt.sid), why: 'walled' }], failed: [] }; }
        hands.push(Promise.resolve().then(async () => {
          let go = false; try { go = typeof mt.sending === 'function' && (await mt.sending()) === true; } catch { go = false; }
          if (!go) return false;
          const s0 = sessions.get(String(mt.sid)); if (s0) s0._stoppedBy = null;
          return true;
        }));
        return { ok: true, batchId, planned: 1, skipped: [], failed: [] };
      },
      settle: () => Promise.all(hands) };
    const eng = ENG.create({
      app: { get() { }, post() { }, put() { }, delete() { }, use() { }, locals: {} }, rootDir: dir, USAGE_CACHE_DIR: cacheDir, activeSessions: sessions,
      wss: { clients: new Set() }, WS_OPEN: 1, broadcastToSession() { }, serverNotice: (key, text, o) => { notices.push({ key: String(key || ''), text: String(text || ''), i18n: (o && o.i18n && o.i18n.key) || null }); }, serverSetting: () => undefined, getAccounts: () => am,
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
    const nameOf = (id) => (id === X ? 'Work' : id === M ? 'Home' : id === Y ? 'Spare' : id == null ? null : String(id));
    return { am, X, M, Y, P, eng, ar: arStub, sessions, notices, tries, mk, nameOf, dir, on: (sid) => nameOf(am.poolCurrentFor(P, sid)) };
  };
  const out = { lines };

  // ── cards: a WALL's proof — its «tries» card; then its continue's delivery answers no: its «not tried» card ──
  const c = world({ armed: new Map() });
  if (!c) return { skip: 'pools are not supported on this platform', lines };
  const sc = c.mk('s'), cards = [];
  sc._normalizer = { injectPeerCard: (cd) => { cards.push(String((cd && cd.text) || '')); } }; sc._historyLoaded = true;   // the cards the conversation shows
  quietly(() => { c.eng.noteWallSignal(sc, { resetsAtMs: (nowS() + 3 * 86400) * 1000, bucket: 'sevenDay', key: c.X, slot: true }); c.eng.noteTurnEnd(sc); });   // its turn walled on Work: the wall road places it
  const placed = c.on('s');
  quietly(() => c.eng.markProofDelivered('s', false));   // the delivery's own answer, no: the proof ends unsent
  const proofCard = (rx) => cards.find((t) => /^Pool "/.test(t) && rx.test(t)) || null;
  out.cards = { on: placed, tries: proofCard(/ tries Home — /), notTried: proofCard(/ was not tried on Home — /), said: c.notices.filter((n) => n.key.startsWith('pool-mark-proof-')).length, cards: cards.length, title: TITLES.s };

  // ── start + second (the camera's scene 9): a start bound as the mark's proof; its conversation goes before its turn ran; the person
  //    presses again ──
  const b = world();
  const first = quietly(() => b.eng.poolChooserForModel(b.P, { model: 'sonnet', startProofId: 'sp-1' }));
  const n1 = b.mk('n1', first);
  const bound = quietly(() => b.eng.markProofStartBind(n1, { startProofId: 'sp-1' }));   // ws-create's created frame: its `billing.proof`
  const onId = (() => { try { return b.am.poolMemberOfSession(b.P, n1, 'n1').id || null; } catch { return b.am.poolCurrentFor(b.P, 'n1') || null; } })();
  out.start = { first: b.nameOf(first), title: TITLES.n1,
    billing: { accountId: b.P, how: n1._billingHow || null, name: 'Pool', ...(bound ? { proof: { ...bound } } : {}) },
    auth: { source: 'pooled', name: 'Pool', poolTarget: b.nameOf(onId), poolTargetId: onId, placement: 'automatic', priorityRank: null, pinned: null, pinnedId: null, poolDefault: b.nameOf(b.am.poolCurrent(b.P)), proofStart: n1._markProofStart ? { ...n1._markProofStart } : null } };
  b.sessions.delete('n1');   // its conversation is gone before its first turn ran: the mark stands again
  const reply = quietly(() => b.eng.claimPressTest(b.M, ['plan:7d'], { pressed: { at: Date.now() } }));
  const next = quietly(() => b.eng.poolChooserForModel(b.P, { model: 'sonnet' }));
  out.second = { first: b.nameOf(first), bound: !!bound, reply, next: b.nameOf(next), pool: 'Pool' };

  // ── riders (主开发 r8256 (i)): twenty stopped on Work, each pinned to Spare (used up) and riding Work; the press on Home takes the oldest ──
  const armed = new Map(), d = world({ armed });
  for (let i = 0; i < 20; i++) {
    const id = 'r' + String(i).padStart(2, '0'), s = d.mk(id);
    s.name = i === 0 ? TITLES.rider : `Task ${i + 1}`; s._stoppedBy = { kind: 'quota', memberId: d.X, at: Date.now() - (60 - i) * MIN }; s._poolPin = { memberId: d.Y, at: Date.now() - 3600e3 };
    armed.set(id, Date.now() - (40 - i) * MIN);
  }
  const pressR = quietly(() => d.eng.claimPressTest(d.M, ['plan:7d'], { pressed: { at: Date.now() } }));
  const went = [...armed.keys()].filter((id) => d.on(id) === 'Home'), stayed = [...armed.keys()].filter((id) => d.on(id) === 'Work').length;
  const handed = await quietlyA(() => d.ar.settle());   // the try's continue handed: its `sending` answered first
  out.riders = { reply: pressR, went, stayed, title: TITLES.rider, tries: d.tries.length, sent: handed.length === 1 && handed[0] === true };
  return out;
}
