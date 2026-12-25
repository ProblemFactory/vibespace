// pool-never-bill-world.mjs — THE ONE WORLD of test-pool-never-bill-engine, test-pool-never-bill-engine-restarts and test-pool-restart-beside-a-fork (B-7e49, 主开发
// r11415; lane bl-tests-a, 2026-12-12). Every line below is test-pool-never-bill-engine's own, moved word for word: the top-level
// helpers and the resume line block's head that both halves read (the block's lines at the top level here), with the capture of the
// hub's restart lines that fills roadSaid. The counts are live bindings: each suite's last line reads them.
import { scratchDir } from './scratch.mjs';   // FIRST of the lib imports (B-ba47): the suite runs on a temp home of its own
import { mutantCopies } from './mutant-copy.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0, fail = 0;
const ck = (n, c, detail) => { if (typeof c !== 'boolean') throw new TypeError(`ck() was handed a ${typeof c} as its condition: ${n}`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + (detail === undefined ? '' : ' — ' + String(typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 600))); } };
const quietSync = (fn) => { const o = console.log, w = console.warn; console.log = () => { }; console.warn = () => { }; try { return fn(); } finally { console.log = o; console.warn = w; } };   // ㉔: a sync door, its journal lines kept out of the leg's output
const quiet = async (fn) => { const o = console.log, w = console.warn, e = console.error; console.log = () => { }; console.warn = () => { }; console.error = () => { }; try { return await fn(); } finally { console.log = o; console.warn = w; console.error = e; } };
const NOW = Date.now(), S = Math.floor(NOW / 1000);
const CREDS = (id) => JSON.stringify({ claudeAiOauth: { accessToken: ['tok', id].join('-'), refreshToken: ['r', id].join('-'), expiresAt: Date.now() + 36e5, refreshTokenExpiresAt: Date.now() + 30 * 86400e3, subscriptionType: 'max' } });
// a reading: 5h and 7d utilization; `paying` = the producer's stated paid overage IN USE, dated now; `credits` = extra usage allowed, not in use
const reading = ({ u5 = 0.1, u7 = 0.4, paying = false, credits = false, fable = null, refused = false } = {}) => ({
  fetchedAt: NOW - 60e3, source: 'on-demand',
  fiveHour: { utilization: u5, resetsAt: S + 2 * 3600 }, sevenDay: { utilization: u7, resetsAt: S + 4 * 86400 }, scopedWeekly: fable == null ? [] : [{ name: 'Fable', utilization: fable, resetsAt: S + 3 * 86400 }],
  ...(paying ? { overage: { inUse: true, asOf: NOW - 60e3, status: 'allowed' } } : credits ? { overage: { inUse: false, status: 'allowed' } } : refused ? { overage: { inUse: false, status: 'rejected', disabledReason: 'org_level_disabled' } } : {}),
});
const PAYING = { paying: true, u5: 0.1, u7: 0.4 }, WALLED = { u5: 0, u7: 0.99 }, LIVE = { u5: 0.1, u7: 0.4 };
const ENG_REL = 'src/server/usage-pool-engine.js';
const engMod = require(path.join(REPO, ENG_REL));
const { AccountManager } = require(path.join(REPO, 'src/accounts.js'));
const { ClaudeCodeAdapter } = require(path.join(REPO, 'src/adapters/claude-code.js'));
// THE WORLD: members D (the pool's default) and others, their readings; `billing` set on the pool record (absent = the field absent)
let worldN = 0;
function world(scene, billing, E = engMod, AMC = AccountManager, extra = {}) {
  const sessions = new Map();   // r5525 (3): the conversations the REAL pass walks
  // B-574d: a folder of its own each world — the spend guards of the worlds before it would count what they left open in ONE ledger
  const root = path.join(scratchDir('pool-never-bill-engine'), `world-${++worldN}`), dataDir = path.join(root, 'data'), cacheDir = path.join(dataDir, 'usage-cache');
  fs.mkdirSync(cacheDir, { recursive: true });
  const am = new AMC({ dataDir });
  const id = {};
  for (const tag of Object.keys(scene)) { id[tag] = am.createSubscription({ name: 'acct-' + tag.toLowerCase() }).id; fs.writeFileSync(path.join(am.subDir(id[tag]), '.credentials.json'), CREDS(id[tag]), { mode: 0o600 }); }
  const P = am.createPool({ name: 'pool-never', members: Object.values(id) }).id;
  am.setPoolTarget(P, id.D); am.updatePool(P, { auto: true, hot: true });
  if (billing !== undefined) { const rec = am._state.accounts.find((x) => x.id === P); rec.billedLastResort = billing; }
  for (const tag of Object.keys(scene)) fs.writeFileSync(path.join(cacheDir, id[tag] + '.json'), JSON.stringify(reading(scene[tag])));
  const notices = [], clients = new Set();
  const app = { get() { }, post() { }, put() { }, delete() { }, use() { }, locals: {} };
  const autoResume = { armIfEnabled() { return true; }, noteFireOutcome() { }, noteRecovered() { }, noteNoPoolTarget() { }, statusFor: () => null };
  const eng = E.create({
    app, rootDir: root, USAGE_CACHE_DIR: cacheDir, activeSessions: sessions, wss: { clients }, WS_OPEN: 1, broadcastToSession() { },
    serverNotice: (key, text) => notices.push({ key, text }), serverSetting: () => undefined, getAccounts: () => am,
    getHosts: () => ({ device: async () => ({ poolOrders: async () => { }, ackPoolOrdersLog() { } }) }),
    getUsageHistory: () => ({ _cost: () => 0, ingestRemoteEvents() { } }), recordUsageAttribution() { }, adapterRegistry: { get: () => ClaudeCodeAdapter },
    getAutoResume: () => autoResume, getQuotaProbe: () => null, getSessionMetaStore: () => null, ...extra,
  });
  if (app.locals.usageEstimator) app.locals.usageEstimator.predictVerdict = () => ({ state: 'off', n: 0 });   // the raw readings: no estimate in the way
  const tagOf = (x) => (x && typeof x === 'object' ? x : Object.keys(id).find((k) => id[k] === x) || x);
  return { am, eng, P, id, tagOf, notices, sessions, clients, cacheDir, autoResume };
}
const OPUS = 'claude-opus-4-1';
// ④c THE CONVERSATION's PASS ITSELF (r5525 (3)): one conversation through the REAL maybePoolAutoSwitchForPool — on a paying member beside
// a walled ordinary one, under «never» the hold's act parks it on the walled member, with the wait's words; RED: the field absent, it stays
const M = mutantCopies('pool-never-bill-engine', REPO);
const onLink = async (scene, billing, { pin = null, E = engMod } = {}) => {
  const w = world(scene, billing, E), sid = 'sess-pass-1';
  const s = { _webuiId: sid, name: 'work', backend: 'claude', _accountId: w.P, claudeSessionId: 'c-pass-1', _isStreaming: false, _turnState: 'idle', ...(pin ? { _poolPin: { memberId: w.id[pin], at: Date.now() } } : {}) };
  w.am.ensureSessionPoolLink(w.P, sid, w.id.D, { why: 'test' }); w.sessions.set(sid, s);
  const start = await quiet(() => w.eng.poolChooserForModel(w.P, { model: OPUS, ...(pin ? { pin: w.id[pin] } : {}) }));   // asked first: the pass may park the default
  await quiet(() => w.eng.maybePoolAutoSwitchForPool(w.P, { force: true }));
  return { w, at: w.tagOf(w.am.poolCurrentFor(w.P, sid)), start: start && typeof start === 'object' ? (start.refuse ? 'refused' : 'object') : w.tagOf(start), said: (w.notices.find((x) => /waits by its own setting/.test(x.text)) || {}).text || null };
};
// ⑨ A PERSON's PIN IS A PERSON's ACT — AND NOTHING MORE (r5525 (1), r5570 N4). Under «never», a conversation a person pinned onto a member
// that bills — past its quota, so the pin «cannot serve» by the bars — keeps the release's OWN pin answer: it STAYS there through the REAL pass,
// and a start pinned there starts there, as at the release. A pin that cannot serve and whose release answer is ANOTHER member falls back under
// the pool's real field: the pool never moves or starts it on a member that bills which the person did not choose.
// RED (the first): today's pure rule before the cure (no pin's block), which parks the pinned conversation on the walled member.
// RED (the second, N4): the cure's first form (the pin's «allow» handed to the whole placement), which lands on the second member that bills.
const SRC_P = 'src/account-pool-auto.js', srcP = fs.readFileSync(path.join(REPO, SRC_P), 'utf8'), engText = fs.readFileSync(path.join(REPO, ENG_REL), 'utf8');
const onBill = (w, sid) => { const s = { _webuiId: sid, name: 'work', backend: 'claude', _accountId: w.P, claudeSessionId: 'c-' + sid, _isStreaming: false, _turnState: 'idle' }; w.am.ensureSessionPoolLink(w.P, sid, w.id.D, { why: 'test' }); w.sessions.set(sid, s); return s; };
const RL = require(path.join(REPO, 'src/server/resume-line.js'));
const holder = { road: null };
const mkRoad = (w, { endOk = true, resumeOk = true, maxStarts = 2, perAskerMax = 20 } = {}) => {
  const r = { ended: [], reopened: [], bys: [] };
  r.end = async (target, by) => { r.ended.push(target.sessionId); r.bys.push(by || null); if (endOk) w.sessions.delete(target.sessionId); return { ok: endOk }; };
  r.reopen = async (item, o) => { r.reopened.push({ key: item.sessionKey, model: item.model || null, by: o && o.by }); return resumeOk ? { ok: true } : { ok: false, code: 'resume-refused' }; };
  r.line = RL.createResumeLine({ start: (e) => (e.payload && typeof e.payload.run === 'function' ? e.payload.run(e) : Promise.resolve({ ok: false })), maxStarts, perAskerMax, log: () => { } });
  return r; };
const cold = (E = engMod, { scene = { D: LIVE, Q: LIVE }, road = {}, extra = {} } = {}) => { const w = world(scene, undefined, E, AccountManager, { getRestartRoad: () => holder.road, restartExitWaitMs: 300, restartSettleMs: 0, ...extra }); w.am.updatePool(w.P, { hot: false }); holder.road = mkRoad(w, road); return w; };
const conv = (w, sid, { page = null, mode = 'chat' } = {}) => { const s = onBill(w, sid); s.claudeSessionId = 'c-' + sid; s.mode = mode; if (page) s.clients = new Map([[page, {}]]); return s; };
const target = (sid, more = {}) => [{ serverId: sid, backend: 'claude', backendSessionId: 'c-' + sid, cwd: '/tmp/restart-door', name: 'work', host: null, ...more }];
const countOfKey = (w, key) => { const v = w.eng.spendGuard.authorize({ reason: 'pool-restart', session: null, identity: { key, name: key }, hold: false }); return v && v.counts ? v.counts.hour : -1; };
const countOf = (w, sid) => countOfKey(w, w.am.poolCurrentFor(w.P, sid));
const until = async (fn, ms = 3000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (fn()) return true; await new Promise((r) => setTimeout(r, 25)); } return fn(); };
// B-7e49 (主开发 r8972, lane bl-ci — THE MONEY SUITE APART): an absence here is NO BILLED TURN STARTED. Its wait ends on the ENGINE's
// OWN DECISION SAID — the hub restart road's journal line for that conversation («its move was not made …», «restarted by the hub
// on …», «… ended as that person's end», «the hub's restart … did not end it») — then a quiet window never shorter than that road's
// longest deferral: restartExitWaitMs (300 ms in this world; restartSettleMs 0; the resume line has no idle clock — the next place
// starts when the one before it ended). The old bound stays the ceiling; a red whose effect IS made sees it inside the same wait
// 主开发 r9030: the window is TWICE the road's longest deferral, both read from the world's own values (never typed as one of
// them, no margin); these scenes' world takes a shorter exit wait (100 ms; its settle 0) so the row stays under ten seconds — the
// ends here confirm at once (the end road deletes the conversation in its own call), so the exit wait is only the road's ceiling
const SCENE_EXIT_WAIT_MS = 100, SCENE_SETTLE_MS = 0;
const sceneWorld = Object.freeze({ restartExitWaitMs: SCENE_EXIT_WAIT_MS, restartSettleMs: SCENE_SETTLE_MS });
const ROAD_QUIET_MS = 2 * Math.max(sceneWorld.restartExitWaitMs, sceneWorld.restartSettleMs);
const roadSaid = [];
{ const log0 = console.log; console.log = (...a) => { if (typeof a[0] === 'string' && a[0].startsWith('[pool] restart ')) roadSaid.push(a[0]); return log0(...a); }; }   // SUITE-WIDE from here (the round's should, wf_88c690b2-418): the engine's own one-string lines only, never String() of an argument
const roadDecided = async (n0, sid, effect, ceilingMs) => {
  const line = () => roadSaid.slice(n0).find((l) => l.includes(`/${sid}: `)) || null;
  await until(() => effect() || !!line(), ceilingMs);
  const said = line();
  if (said && !effect()) await until(effect, ROAD_QUIET_MS);
  return { fact: said ? said.replace(/^\[pool\] restart [^ ]*?: /, '') : null, effect: effect() };
};
// the decision NAMED from a fixed set (the line itself carries the world's ids: a check's name stays the same run to run)
const DECISIONS = [[/its move was not made/, 'its move was not made'], [/restarted by the hub/, 'restarted by the hub'], [/ended as that person's end/, 'ended as that person\'s end'], [/did not end it|ended it but its resume did not answer/, 'the hub\'s restart did not finish']];
const factWords = (d) => { const name = d && d.fact ? (DECISIONS.find(([re]) => re.test(d.fact)) || [null, 'another line of its road'])[1] : null; return name ? `its wait ended on the engine's own line «${name}», then ${ROAD_QUIET_MS} ms quiet (twice the road's longest deferral: its exit wait ${sceneWorld.restartExitWaitMs} ms in this world, its settle ${sceneWorld.restartSettleMs} ms)` : 'NO line of the engine said for it: the old bound ended its wait'; };
const page = () => ({ readyState: 1, sent: [], send(x) { this.sent.push(String(x)); } });
/** B-4b27: that page asks, as the real one does before it ends the conversation, whether its restart is still wanted — the hub's yes counts it → that answer; false: it was asked nothing */
const pageSaysYes = (w, pg) => { const m = pg.sent.map((x) => JSON.parse(x)).find((x) => x.type === 'pool-auto-switched'), t = m && m.affected[0]; return !!t && w.eng.takeRestartAsk(t.serverId, t.asked); };
const restartedSaid = (w) => w.notices.some((n) => /^pool-restart-.*-restarted-\d+$/.test(n.key));

export { require, REPO, fail, pass, ck, quietSync, quiet, NOW, S, CREDS, reading, LIVE, WALLED, PAYING, ENG_REL, engMod, AccountManager, ClaudeCodeAdapter, world, OPUS, M, onLink, srcP, SRC_P, engText, onBill, holder, mkRoad, cold, conv, target, countOfKey, countOf, until, SCENE_SETTLE_MS, SCENE_EXIT_WAIT_MS, sceneWorld, ROAD_QUIET_MS, roadSaid, roadDecided, DECISIONS, factWords, page, pageSaysYes, restartedSaid };
