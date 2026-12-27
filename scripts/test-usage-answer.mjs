#!/usr/bin/env node
// AN ANSWER THAT DID NOT COME FROM THE VENDOR IN THIS VERY ASK IS NEVER DATED NOW (lane bl-accounts, 主开发 r18190 / r18193 / r18196).
//   ① the judge (src/server/usage-answer.js) over the replies of Claude Code 2.1.358 as 主开发 measured them, offline, every figure made
//     up: the chat's and the panel's, by their numbers there; and the cases where the settings file cannot be read
//   ② whose a stored figure is: what the hub noted at its own asks, two rows inside one minute, a store nobody noted, two asks at once
//   ③ what an old answer writes: its own time, over nothing newer, no hold ended, no claim settled; a figure of unknown time
//   ④ the refresh route over the REAL engine and the REAL panel road (a stand-in program): the press says it, the next one begins at the
//     panel, the pause of a minute, the page's own ask waits as after a true answer
//   ⑤ the sentences, three languages   ⑥ a window at 1 % is 1 %   ⑦ one login in two rows; a paired machine's late report
// Red controls: copies of the product files with one anchored edit each (scripts/mutant-copy.mjs).
// Run: node scripts/test-usage-answer.mjs
import './scratch.mjs';   // FIRST (§113): the worlds below read a home's settings file — the re-home comes before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratchDir, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const require = createRequire(import.meta.url);
let pass = 0, fail = 0;
const ok = (c, msg, detail) => {
  if (typeof msg !== 'string' || msg.length === 0) throw new TypeError(`ok(cond, name): the name is a ${typeof msg} — the arguments are swapped`);
  if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean (${msg})`);
  if (c) { pass++; console.log('  ✓ ' + msg); } else { fail++; console.log('  ✗ ' + msg + (detail === undefined ? '' : ` — ${String(typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 700)}`)); }
};
const M = mutantCopies('usage-answer', REPO);
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const A = require(path.join(REPO, 'src/server/usage-answer.js'));
const usageWrite = require(path.join(REPO, 'src/usage-cache-write.js'));
const quotaModel = require(path.join(REPO, 'src/quota-model.js'));
const { familyOfScopedBucket } = require(path.join(REPO, 'src/model-family.js'));
const { ClaudeCodeAdapter } = require(path.join(REPO, 'src/adapters/claude-code.js'));

const MIN = 60e3, H = 3600e3, DAY = 86400e3;
const T = Math.floor(Date.now() / 1000) * 1000, sec = (ms) => Math.round(ms / 1000), iso = (ms) => new Date(ms).toISOString();
const R5 = T + 3 * H, R7 = T + 3 * DAY, R7B = T + 5 * DAY;
/** the vendor's body as the program hands it on: percents, each reset an ISO text; `list` = the field `limits` */
const body = (u5, u7, { list = true, r5 = R5, r7 = R7, own = false } = {}) => ({
  five_hour: { utilization: u5, resets_at: iso(r5) }, seven_day: { utilization: u7, resets_at: iso(r7) },
  ...(own ? {} : { extra_usage: { is_enabled: false }, model_scoped: [] }), ...(list && !own ? { limits: [] } : {}) });
const parsed = (b) => ClaudeCodeAdapter.parseGetUsageResponse({ rate_limits: b });
const store = (at, u5, u7, o) => ({ at, utilization: body(u5, u7, o) });
const NONE = { at: 0, utilization: null };
const heardOf = (b, key, at) => A.heardAfter(null, parsed(b), key, at);

// ── ① the judge, by the measured cases ──────────────────────────────────────
{
  /** one ask at T whose reply comes at once: `before` / `after` = the settings file as it stands before the question and after the reply */
  const askOnce = async (mod, { before, after, b, heard = null, panel = false, dir = null }) => {
    let clock = T, asked = false;
    const asks = mod.createUsageAsks({ look: async () => (asked ? after : before), windows: () => ({ a: { sevenDay: sec(R7) } }), now: () => clock, lookMs: 0 });
    const ask = asks.begin('a', { dir }); await ask.before; asked = true; clock = T + 400;
    return asks.tell(ask, panel ? { reading: parsed(b) } : { reading: parsed(b), raw: { rate_limits: b }, heard, rows: ['a'] });
  };
  const V = [30, 40], N = [33, 41], HD = [36, 42];
  const S5 = store(T - 5 * MIN, ...V), hd = body(...HD, { own: true });
  const CASES = [
    ['chat 1 — no store, the vendor replies with the list', { before: NONE, after: store(T + 100, ...V), b: body(...V) }, 'vendor', 0],
    ['chat 2, 3 — a store of 30 s, not asked: its figures, with the list', { before: store(T - 30e3, ...V), after: store(T - 30e3, ...V), b: body(...V) }, 'vendor', T - 30e3],
    ['chat 4, 5 — a store of 5 min, refused: its figures, without the list', { before: S5, after: S5, b: body(...V, { list: false }) }, 'old', T - 5 * MIN],
    ['chat 6 to 10 — inside the vendor’s wait, a turn heard: the two windows of its headers alone', { before: S5, after: S5, b: hd, heard: heardOf(hd, 'a', T - 2 * MIN) }, 'old', T - 2 * MIN],
    ['…the same reply where the hub heard no such turn (a restart)', { before: S5, after: S5, b: hd }, 'unknown', 0],
    ['chat 11 — no store, the vendor replies WITHOUT the list: the store’s time tells it from 4', { before: NONE, after: store(T + 50, ...V, { list: false }), b: body(...V, { list: false }) }, 'vendor', 0],
    ['chat 12 — a store of 10 s, a turn heard since: new figures with the list, the store not written', { before: store(T - 10e3, ...V), after: store(T - 10e3, ...V), b: body(...N) }, 'vendor', 0],
    ['chat 13 — a store of 5 min, a turn heard, a reply', { before: S5, after: store(T + 80, ...N), b: body(...N) }, 'vendor', 0],
    ['chat 14 — a store of 5 min, the vendor fails: the store’s figures', { before: S5, after: S5, b: body(...V, { list: false }) }, 'old', T - 5 * MIN],
    ['…or the headers’', { before: S5, after: S5, b: body(...HD, { list: false }) }, 'unknown', 0],
    ['no settings file: the list with figures', { before: null, after: null, b: body(...V) }, 'vendor', 0],
    ['no settings file: no list is «not known since when», never old and never new', { before: null, after: null, b: body(...V, { list: false }) }, 'unknown', 0],
    ['…also where the hub heard those figures', { before: null, after: null, b: hd, heard: heardOf(hd, 'a', T - 2 * MIN) }, 'unknown', 0],
    ['panel b — no store, a reply', { before: NONE, after: store(T + 100, ...V), b: body(...V), panel: true }, 'vendor', 0],
    ['panel c — a store of 30 s, not asked', { before: store(T - 30e3, ...V), after: store(T - 30e3, ...V), b: body(...V), panel: true }, 'vendor', T - 30e3],
    ['panel d — a store of 10 min, a reply', { before: store(T - 10 * MIN, ...V), after: store(T + 100, ...N), b: body(...N), panel: true }, 'vendor', 0],
    ['…a reply of the very figures it had', { before: store(T - 10 * MIN, ...V), after: store(T + 100, ...V), b: body(...V), panel: true }, 'vendor', 0],
    ['panel e, f — a store of 10 min, refused: ITS figures, without a word', { before: store(T - 10 * MIN, ...V), after: store(T - 10 * MIN, ...V), b: body(...V), panel: true }, 'old', T - 10 * MIN],
    ['panel g — a store of 59 min, failed', { before: store(T - 59 * MIN, ...V), after: store(T - 59 * MIN, ...V), b: body(...V), panel: true }, 'old', T - 59 * MIN],
    ['the panel in a row’s own folder, written new: a program that keeps no store', { before: NONE, after: NONE, b: body(...V), panel: true, dir: '/a' }, 'vendor', 0],
    ['the panel where no settings file can be read', { before: null, after: null, b: body(...V), panel: true }, 'unknown', 0],
  ];
  const verdicts = async (mod) => { const out = []; for (const [name, c, kind, at] of CASES) { const r = await askOnce(mod, c); out.push({ name, good: r.kind === kind && r.at === at, r }); } return out; };
  for (const v of await verdicts(A)) ok(v.good, `① ${v.name}`, v.r);
  const src = read('src/server/usage-answer.js');
  const now = M.load('src/server/usage-answer.js', anchored(src, "kind: hit.at > ask.t0 - SNAPSHOT_MS ? 'vendor' : 'old', at: hit.at,", "kind: 'vendor', at: 0,", '① the store’s time not asked'), 'answer-now');
  const bad = (await verdicts(now)).filter((v) => !v.good).map((v) => v.name.slice(0, 9));
  ok(JSON.stringify(bad) === JSON.stringify(['chat 2, 3', 'chat 4, 5', 'chat 14 —', 'panel c —', 'panel e, ', 'panel g —']), '① RED: a judge that dates the store’s figures now is wrong in six of them', bad);

  // the store is written BESIDE the reply of a chat: looked at again until it is there
  let s = NONE; const late = A.createUsageAsks({ look: async () => s, windows: () => ({}) });
  const ask = late.begin('a'); await ask.before; setTimeout(() => { s = store(Date.now(), ...V, { list: false }); }, 200);
  const r = await late.tell(ask, { reading: parsed(body(...V, { list: false })), raw: { rate_limits: body(...V, { list: false }) } });
  ok(r.kind === 'vendor' && r.at === 0 && r.store > 0, '① a store written a moment behind the reply is waited for', r);
}

// ── ② whose a stored figure is ──────────────────────────────────────────────
{
  const V = [30, 40], b = body(...V), noList = body(...V, { list: false });
  const world = ({ windows = {} } = {}) => {
    const w = { clock: T, store: NONE };
    w.asks = A.createUsageAsks({ look: async () => w.store, windows: () => windows, ownIds: (k) => (k === 'a' || k === 'a2' ? ['a', 'a2'] : [k]), now: () => w.clock, lookMs: 0, stillOpenMs: 1 });
    /** an ask of `key` whose reply is `rl`; `then` = what the program leaves in the store */
    w.ask = async (key, rl, then = null) => { const ask = w.asks.begin(key); await ask.before; if (then) w.store = then; w.clock += 300; const told = await w.asks.tell(ask, { reading: parsed(rl), raw: { rate_limits: rl }, rows: [key] }); if (told.kind === 'vendor' && told.ours) w.asks.note(ask, told); return told; };
    return w;
  };
  const w = world();
  const a = await w.ask('a', b, store(T + 100, ...V));
  w.clock = T + 20e3; const other = await w.ask('b', b);
  ok(a.kind === 'vendor' && a.ours === true && other.ours === false, '② two rows inside one minute: the program answers the second out of the store the FIRST row’s ask left — not the second’s', { a, other });
  w.clock = T + 5 * MIN; const oldA = await w.ask('a', noList), oldA2 = await w.ask('a2', noList), oldB = await w.ask('b', noList);
  ok(oldA.kind === 'old' && oldA.at === T + 100 && oldA.ours === true && oldA2.ours === true && oldB.ours === false, '② five minutes on, refused: the noted figure is that row’s (and of the rows that are the same account), nobody else’s', { oldA, oldA2, oldB });
  const by = async (windows) => { const x = world({ windows }); x.store = store(T - 5 * MIN, ...V); return (await x.ask('a', noList)).ours; };
  const week = { sevenDay: sec(R7) }, elsewhere = { sevenDay: sec(R7B) };
  ok(await by({ a: week, b: elsewhere }) === true, '② a store no ask of the hub’s left counts where its week is this row’s own');
  ok(await by({ a: week, b: week }) === false && await by({ a: elsewhere, b: week }) === false, '② …not where another row stands on that week, or this row on another');
  ok(await by({ b: elsewhere }) === false && await by({}) === false, '② …and «cannot be compared» is a no');
  ok(await by({ a: week, a2: week }) === true, '② …a second row of the same account is no other');
  const x = world(); const first = x.asks.begin('b'), second = x.asks.begin('a'); await first.before; await second.before; x.store = store(T + 100, ...V); x.clock = T + 300;
  const both = await x.asks.tell(second, { reading: parsed(b), raw: { rate_limits: b } });
  ok(both.kind === 'vendor' && both.ours === false, '② two rows asked at once: whose answer the store holds cannot be told from the time alone', both);
  // a conversation that was moved: its program still holds the figures of the row it left
  const own = body(36, 42, { own: true }), y = world(); y.store = store(T - 5 * MIN, ...V);
  const ask = y.asks.begin('a'); const moved = await y.asks.tell(ask, { reading: parsed(own), raw: { rate_limits: own }, heard: heardOf(own, 'b', T - MIN), rows: ['a'] });
  ok(moved.kind === 'unknown' && moved.ours === false, '② the figures a conversation heard on the row it left are not the new row’s', moved);
}

// ── ③ what an old answer writes ─────────────────────────────────────────────
{
  const cacheDir = scratchDir('usage-answer-cache');
  const put = (key, at, u5, u7, extra = {}) => usageWrite.writeCacheObject({ cacheDir, key, measuredAt: at, source: 'control', familyOf: familyOfScopedBucket, backend: 'claude',
    obj: { fetchedAt: at, source: 'control', fiveHour: { utilization: u5 / 100, resetsAt: sec(R5), status: 'allowed' }, sevenDay: { utilization: u7 / 100, resetsAt: sec(R7), status: 'allowed' }, scopedWeekly: [] }, ...extra });
  const file = (key) => usageWrite.readCacheObject(cacheDir, key), pct = (b) => (b ? Math.round(b.utilization * 100) : null);
  const old = (key, u5, u7, at) => A.writeOldAnswer({ cacheDir, key, reading: parsed(body(u5, u7)), at, nowMs: T });
  put('newer', T - 2 * MIN, 50, 45);
  const a = old('newer', 30, 40, T - 40 * MIN), fa = file('newer');
  ok(pct(fa.fiveHour) === 50 && pct(fa.sevenDay) === 45 && fa.fetchedAt === T - 2 * MIN && a.kind === 'known' && a.at === T - 2 * MIN, '③ an old answer goes over nothing newer; the person is told the time of the figure that stands', { a, five: fa.fiveHour, at: fa.fetchedAt });
  put('older', T - 50 * MIN, 20, 38);
  const b = old('older', 30, 40, T - 10 * MIN), fb = file('older');
  ok(pct(fb.fiveHour) === 30 && pct(fb.sevenDay) === 40 && fb.fetchedAt === T - 10 * MIN && b.at === T - 10 * MIN && !quotaModel.isUndated(fb), '③ …it goes over an older one, with its own time, never now', { b, at: fb.fetchedAt });
  const c = old('empty', 30, 40, T - 10 * MIN); ok(c.kind === 'known' && file('empty').fetchedAt === T - 10 * MIN, '③ …and stands on a row that had none', c);
  // a refusal, its reset ahead: the old figure (told after it by the store's time) neither lowers it nor settles a claim
  put('held', T - 20 * MIN, 100, 45, { stated: ['plan:5h'], refused: ['plan:5h'] });
  const settled = []; const off = usageWrite.onLanesRead((e) => settled.push(e.key));
  old('held', 30, 40, T - 30 * MIN); old('older', 31, 41, T - 5 * MIN); A.writeOldAnswer({ cacheDir, key: 'older', reading: parsed(body(70, 60)), at: 0, nowMs: T }); off();
  const five = quotaModel.lanesOfReading(file('held')).find((l) => l.lane === 'plan:5h') || {};
  ok(pct(file('held').fiveHour) === 100 && Number(five.refusedAt) > 0, '③ a limit the vendor refused stays refused', { five });
  ok(settled.length === 0, '③ an old answer states no limit: a person’s «I reset this» is not settled by it', settled);
  // of unknown time: ahead in the same window ⇒ later than the stored one, and marked; else nothing
  put('u1', T - 50 * MIN, 20, 38);
  const u = A.writeOldAnswer({ cacheDir, key: 'u1', reading: parsed(body(26, 38)), at: 0, nowMs: T }), fu = file('u1');
  ok(u.kind === 'unknown' && u.at === 0 && pct(fu.fiveHour) === 26 && fu.fetchedAt === T - 50 * MIN + 1 && quotaModel.isUndated(fu), '③ a figure of unknown time that is ahead stands a moment after the stored one, marked «not known since when»', { u, at: fu.fetchedAt - T });
  const back = A.writeOldAnswer({ cacheDir, key: 'newer', reading: parsed(body(30, 40)), at: 0, nowMs: T });
  ok(back.kind === 'unsure' && back.at === T - 2 * MIN && pct(file('newer').fiveHour) === 50, '③ …one that is behind it writes nothing: ours stays, with its time', back);
  const none = A.writeOldAnswer({ cacheDir, key: 'nobody', reading: null, at: T - MIN, nowMs: T });
  ok(none.kind === 'unsure' && none.at === 0 && file('nobody') === null, '③ …and a figure nobody can say is this row’s is not written at all', none);
  const first = A.writeOldAnswer({ cacheDir, key: 'u2', reading: parsed(body(26, 38)), at: 0, nowMs: T }), f2 = file('u2');
  ok(first.kind === 'unknown' && quotaModel.isUndated(f2) && pct(f2.sevenDay) === 38 && quotaModel.lanesOfReading(f2).find((l) => l.lane === 'plan:7d').at === R7 - 7 * DAY, '③ …with nothing stored it takes the start of its window, the earliest it can be', { at: f2.fetchedAt });
  put('u1', T - MIN, 27, 39); ok(!quotaModel.isUndated(file('u1')), '③ the mark ends by itself with the next true figure');
  // no rate is learned from it
  const est = require(path.join(REPO, 'src/usage-estimator.js')), dark = [];
  const sweep = (cache) => { est.sweepAnchorGroup({ identityKey: 'id', group: { accountId: 'u2', accountIds: ['u2'], cache }, estimator: { accountIdsFor: () => ['u2'], ratesFor: () => ({}), invalidate() { } }, costBetween: () => ({ total: 1, byFamily: {} }), darkHosts: () => [],
    anchors: { lastAnchor: () => null, maybeRecord: (x) => { dark.push(x.dark); return true; } } }); };
  sweep(f2); sweep(file('u1'));
  ok(JSON.stringify(dark) === '[["undated"],[]]', '③ …and no rate is learned from it (its record is marked, a true one is not)', dark);
}

// ── ④ the press: the route over the real engine and the real panel road ─────
const realNow = Date.now; let skew = 0;
{
  const { AccountManager } = require(path.join(REPO, 'src/accounts.js'));
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const at = (ms) => { const d = new Date(ms); return `${MON[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCHours() % 12 || 12}:${String(d.getUTCMinutes()).padStart(2, '0')}${d.getUTCHours() < 12 ? 'am' : 'pm'} (UTC)`; };
  const world = ({ engine = 'src/server/usage-pool-engine.js', routes = 'src/usage-routes.js' } = {}) => {
    const root = scratchDir('usage-answer-world'), dataDir = path.join(root, 'data'), cacheDir = path.join(dataDir, 'usage-cache'), home = path.join(root, 'home');
    fs.mkdirSync(cacheDir, { recursive: true }); fs.mkdirSync(path.join(home, '.claude'), { recursive: true });
    process.env.HOME = home; delete process.env.CLAUDE_CONFIG_DIR;
    fs.writeFileSync(path.join(home, '.claude', '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: 'tok', refreshToken: 'r', expiresAt: realNow() + 9 * H } }));
    const am = new AccountManager({ dataDir }), app = { routes: {}, get() { }, post(p, fn) { this.routes[p] = fn; }, put() { }, delete() { }, use() { }, locals: {} }, sessions = new Map();
    const eng = require(engine.startsWith('/') ? engine : path.join(REPO, engine)).create({ app, rootDir: root, USAGE_CACHE_DIR: cacheDir, activeSessions: sessions, wss: { clients: new Set() }, WS_OPEN: 1, broadcastToSession() { }, serverNotice() { },
      serverSetting() { return undefined; }, getAccounts() { return am; }, getHosts() { return null; }, getUsageHistory() { return null; }, recordUsageAttribution() { }, adapterRegistry: { get() { return null; } }, getAutoResume: () => null, getQuotaProbe: () => null });
    const w = { root, cacheDir, am, eng, app, chats: 0, reply: null };
    w.setStore = (s) => fs.writeFileSync(path.join(home, '.claude.json'), JSON.stringify({ oauthAccount: {}, ...(s ? { cachedUsageUtilization: { fetchedAtMs: s.at, utilization: s.utilization } } : {}) }));
    w.setStore(null);
    const bin = path.join(root, 'fake-claude'), runsF = path.join(root, 'runs');
    /** the stand-in panel prints these figures (no program of the vendor's) */
    w.panel = (u5, u7) => fs.writeFileSync(bin, `#!/bin/sh\necho run >> '${runsF}'\ncat <<'EOF'\nCurrent session: ${u5}% used · resets ${at(R5)}\nCurrent week (all models): ${u7}% used · resets ${at(R7)}\nEOF\n`, { mode: 0o755 });
    w.panels = () => { try { return fs.readFileSync(runsF, 'utf8').split('\n').filter(Boolean).length; } catch { return 0; } };
    w.panel(30, 40);
    require(routes.startsWith('/') ? routes : path.join(REPO, routes)).setupUsage({ app, accounts: am, hosts: null, usageHistory: null, activeSessions: sessions, serverSetting: () => undefined, ensureDir: (d) => fs.mkdirSync(d, { recursive: true }),
      USAGE_CACHE_FILE: path.join(dataDir, 'usage-cache.json'), USAGE_CACHE_DIR: cacheDir, CODEX_SESSIONS_DIR: path.join(root, 'codex-sessions'), META_DIR: path.join(dataDir, 'session-meta'), AVAILABLE_MODELS: [], BUFFERS_DIR: path.join(dataDir, 'session-buffers'),
      probeUsageForAccountKey: eng.probeUsageForAccountKey, onMemberReadingFresh: () => ({}), CLAUDE_CMD: bin });
    /** a running chat on `acct` (null = the machine's own sign-in) that answers `w.reply` */
    w.chat = (acct) => { const s = { backend: 'claude', mode: 'chat', host: null, _webuiId: 'chat-1', _accountId: acct || undefined, pty: { write(line) {
      let req = null; try { req = JSON.parse(line); } catch { } const pend = req && eng._vsuPending.get(req.request_id); if (!pend) return;
      w.chats++; eng._vsuPending.delete(req.request_id); clearTimeout(pend.timer); pend.raw = { rate_limits: w.reply }; pend.resolve(ClaudeCodeAdapter.parseGetUsageResponse(pend.raw)); } } }; sessions.set('chat-1', s); return s; };
    w.press = (account, more = {}) => new Promise((resolve) => app.routes['/api/usage/refresh']({ body: { account, ...more }, headers: {} }, { status() { return this; }, json: (j) => resolve(j) }));
    w.file = (key) => usageWrite.readCacheObject(cacheDir, key);
    return w;
  };
  Date.now = () => realNow() + skew;
  const V = [30, 40];
  const w = world(); w.chat(null); w.setStore(store(T - 10 * MIN, ...V)); w.reply = body(...V, { list: false });
  usageWrite.writeCacheObject({ cacheDir: w.cacheDir, key: '__global__', measuredAt: T - 3 * MIN, source: 'statusline', familyOf: familyOfScopedBucket, backend: 'claude',
    obj: { fetchedAt: T - 3 * MIN, source: 'statusline', fiveHour: { utilization: 0.5, resetsAt: sec(R5), status: 'allowed' }, sevenDay: { utilization: 0.45, resetsAt: sec(R7), status: 'allowed' }, scopedWeekly: [] } });
  const j1 = await w.press('__global__'), f1 = w.file('__global__');
  ok(j1.code === 'old-answer' && !!j1.old && j1.old.at === T - 3 * MIN && !j1.success && w.chats === 1 && w.panels() === 0, '④ a press the vendor refused says so: one ask, no second program', { j1, chats: w.chats, panels: w.panels() });
  ok(Math.round(f1.fiveHour.utilization * 100) === 50 && f1.fetchedAt === T - 3 * MIN, '④ …and the newer figure stands with its own time (the release wrote 30 %, «just now»)', { five: f1.fiveHour, at: f1.fetchedAt - T });
  const j2 = await w.press('__global__'); ok(j2.throttled === true && w.chats === 1 && w.panels() === 0, '④ the pause of a minute counts an old answer as a true one', j2);
  skew = 61e3; const j3 = await w.press('__global__', { silent: true });
  ok(j3.throttled === true && j3.reason === 'old-answer' && w.chats === 1 && w.panels() === 0, '④ the page’s own ask waits half an hour after it, as after a true answer', j3);
  const j4 = await w.press('__global__');
  ok(j4.code === 'old-answer' && j4.rung === 'panel' && w.chats === 1 && w.panels() === 1 && w.file('__global__').fetchedAt === T - 3 * MIN, '④ the next press begins at the panel — which prints the stored figures too: still nothing dated now', { j4, chats: w.chats, panels: w.panels() });
  skew = 3 * MIN; w.setStore(store(T + skew + 1000, 52, 46)); w.panel(52, 46); const j5 = await w.press('__global__');
  ok(j5.success === true && w.panels() === 2 && Math.round(w.file('__global__').fiveHour.utilization * 100) === 52 && w.file('__global__').fetchedAt >= T + skew, '④ a true answer of the panel is written, now', { j5, at: w.file('__global__').fetchedAt - T });
  skew = 5 * MIN; w.reply = body(53, 46); w.setStore(store(T + skew + 1000, 53, 46)); const j6 = await w.press('__global__');
  ok(j6.success === true && j6.rung === 'control' && w.chats === 2 && w.panels() === 2, '④ …and from then on a press asks the running chat first again', { j6, chats: w.chats });

  // the reds: each road with its judge's word unread
  skew = 0;
  const red = async (o, prep) => { const r = world(o); r.setStore(store(T - 10 * MIN, ...V)); r.reply = body(...V, { list: false }); if (prep) prep(r); const j = await r.press('__global__'); const f = r.file('__global__'); return { j, age: f ? realNow() - f.fetchedAt : null }; };
  const ENG = M.write('src/server/usage-pool-engine.js', anchored(read('src/server/usage-pool-engine.js'), "      if (told.kind !== 'vendor') {   // AN OLD ANSWER", "      if (false) {   // AN OLD ANSWER", '④ the chat rung without the law'), 'eng-now');
  const RTS = M.write('src/usage-routes.js', anchored(read('src/usage-routes.js'), "  if (told.kind !== 'vendor') {\n", '  if (false) {\n', '④ the panel without the law'), 'routes-now');
  const r1 = await red({ engine: ENG }, (r) => r.chat(null)), r2 = await red({ routes: RTS }), g1 = await red({}, (r) => r.chat(null)), g2 = await red({});
  const lately = (x) => x.age !== null && x.age < 5 * MIN;
  ok(r1.j.success === true && lately(r1) && r2.j.success === true && lately(r2), '④ RED: without the law either road writes a figure ten minutes old as «just now»', { chat: r1, panel: r2 });
  ok(!g1.j.success && !lately(g1) && !g2.j.success && !lately(g2), '④ …where the product dates it by the store, or files nothing', { g1, g2 });

  // a named account: the chat's old answer is told in its record as what it is, and paces the automatic read
  const n = world(); const id = n.am.createSubscription({ name: 'Second' }).id; n.chat(id); n.setStore(store(T - 10 * MIN, ...V)); n.reply = body(36, 42, { own: true });
  const jn = await n.press(id), row = (n.am.list().accounts || []).find((a) => a.id === id) || {};
  ok(jn.code === 'old-answer' && !!row.probe && row.probe.old === true && row.probe.ok === false && /already held|unknown time|nobody can say/.test(row.probe.why), '④ the account’s record says what the read brought', { jn, probe: row.probe });
}
Date.now = realNow;

// ── ⑤ the sentences ─────────────────────────────────────────────────────────
{
  const { refreshAnswerWords, REFRESH_WORD_KEYS, REFRESH_ANSWER_CODES } = await import(path.join(REPO, 'src/lib/account-wall-words.js'));
  const say = (old) => refreshAnswerWords({ error: 'x', code: 'old-answer', old }, { name: 'Work' });
  const known = say({ kind: 'known', at: T - 10 * MIN }), unsure = say({ kind: 'unsure', at: T - 10 * MIN }), none = say({ kind: 'unsure', at: 0 }), unknown = say({ kind: 'unknown', at: 0 });
  ok(/^Work: Anthropic gave no new figure just now; the one shown is from .*\d.*\.$/.test(known.text) && /^Work: no figure that is certainly new came back; the one shown is from .*\d.*\.$/.test(unsure.text)
    && none.text === 'Work: no figure that is certainly new came back.' && unknown.text === 'Work: it is not known when the figure shown was read; it may be old.', '⑤ each kind has its sentence, with the figure’s time where one is known', { known, unsure, none, unknown });
  ok([known, unsure, none, unknown].every((x) => x.type === null && x.door === null) && REFRESH_ANSWER_CODES.includes('old-answer'), '⑤ …and none is drawn as an error');
  const zh = read('src/lib/i18n-zh.js'), ja = read('src/lib/i18n-ja.js'), keys = REFRESH_WORD_KEYS.filter((k) => /certainly new|gave no new figure|figure shown was read/.test(k));
  ok(keys.length === 4 && keys.every((k) => zh.includes(JSON.stringify(k) + ': ') && ja.includes(JSON.stringify(k) + ': ')), '⑤ …in Chinese and Japanese too', keys);
}

// ── ⑥ a window at 1 % is 1 % ────────────────────────────────────────────────
{
  const p = parsed({ ...body(1, 7), model_scoped: [{ display_name: 'Fable', utilization: 1, resets_at: iso(R7) }] });
  ok(p.fiveHour.utilization === 0.01 && p.fiveHour.status === 'allowed' && p.sevenDay.utilization === 0.07 && p.scopedWeekly[0].utilization === 0.01, '⑥ right after its reset a window at 1 % is read as 1 %, never as full', p);
  const over = ClaudeCodeAdapter.parseGetUsageResponse({ rate_limits: { five_hour: { used_percentage: 104, resets_at: sec(R5) } } }), frac = ClaudeCodeAdapter.parseGetUsageResponse({ rate_limits: { five_hour: { utilization: 0.31, resets_at: sec(R5) } } });
  ok(over.fiveHour.utilization === 1.04 && over.fiveHour.status === 'limited' && frac.fiveHour.utilization === 0.31, '⑥ …104 % used is over full, and a reply in fractions reads as before', { over: over.fiveHour, frac: frac.fiveHour });
  const guess = M.load('src/adapters/claude-code.js', anchored(read('src/adapters/claude-code.js'), 'percents || u > 1 ? u / 100 : u;', 'u > 1 ? u / 100 : u;', '⑥ the scale guessed from the number'), 'adapter-guess');
  ok(guess.ClaudeCodeAdapter.parseGetUsageResponse({ rate_limits: body(1, 7) }).fiveHour.status === 'limited', '⑥ RED: the scale guessed from the number calls it full');
}

// ── ⑦ one login in two rows; a paired machine's late report ─────────────────
{
  const CAP = require(path.join(REPO, 'src/rate-limit-capture.js'));
  const ev = CAP.parseRateLimitEvent({ type: 'rate_limit_event', rate_limit_info: { status: 'allowed', rateLimitType: 'five_hour', utilization: 0.52, resetsAt: sec(R5) } });
  const twoRows = (cap) => {
    const cacheDir = scratchDir('usage-answer-rows');
    const put = (key, at, u5, u7) => usageWrite.writeCacheObject({ cacheDir, key, measuredAt: at, source: 'control', familyOf: familyOfScopedBucket, backend: 'claude', obj: { fetchedAt: at, source: 'control', fiveHour: { utilization: u5, resetsAt: sec(R5) }, sevenDay: { utilization: u7, resetsAt: sec(R7) }, scopedWeekly: [] } });
    put('row', T - 3 * H, 0.1, 0.3); put('twin', T - H, 0.5, 0.44);
    cap.captureRateLimitEvent({ cacheDir, key: 'row', identityIds: ['row', 'twin'], ownIds: ['row', 'twin'], ev, now: T });
    const lanes = quotaModel.lanesOfReading(usageWrite.readCacheObject(cacheDir, 'row')); return (l) => lanes.find((x) => x.lane === l) || {};
  };
  const g = twoRows(CAP);
  ok(g('plan:5h').at === T && g('plan:5h').usedPct === 52 && g('plan:7d').usedPct === 44 && g('plan:7d').at === T - H, '⑦ a report that names one window dates that one alone: the week carried from the login’s other row keeps that row’s time', { five: g('plan:5h'), week: g('plan:7d') });
  const blind = M.load('src/rate-limit-capture.js', anchored(read('src/rate-limit-capture.js'), 'const spreadFrom = base && baseId !== key ? base : null;', 'const spreadFrom = null;', '⑦ the other row’s time not carried'), 'capture-blind');
  ok(twoRows(blind)('plan:7d').at === T, '⑦ RED: without it an hour-old week is dated now');

  const L = require(path.join(REPO, 'src/record-lateness.js'));
  const rec = (at) => ({ type: 'assistant', timestamp: iso(at) }), feed = (list) => list.reduce((c, [at, arrived]) => L.observe(c, rec(at), arrived, { remote: true }).clock, null);
  const slow = feed([[T - 60 * MIN - 90e3, T - 60 * MIN], [T - 12 * MIN - 90e3, T]]);   // its clock is 90 s behind; the second record waited 12 minutes on the way
  ok(L.lateBy(slow, { type: 'rate_limit_event' }, T + 5) === 12 * MIN, '⑦ a paired machine whose clock is behind: a report is as late as it is over the least the stream has shown', { late: L.lateBy(slow, {}, T + 5) });
  ok(L.lateBy(feed([[T - 90e3, T]]), {}, T) === 0 && L.lateBy(null, {}, T) === 0 && L.lateBy(feed([[T + 5 * MIN - 60e3, T - 60e3], [T + 5 * MIN, T]]), {}, T) === 0, '⑦ …one record alone, no record, a clock ahead: its arrival, never later');
  const { create } = require(path.join(REPO, 'src/server/usage-pool-engine.js'));
  const drive = (host) => {
    const root = scratchDir('usage-answer-late'), cacheDir = path.join(root, 'data', 'usage-cache'); fs.mkdirSync(cacheDir, { recursive: true });
    const acct = { id: 'sub-r', name: 'R', type: 'subscription' };
    const eng = create({ app: { get() { }, post() { }, put() { }, delete() { }, use() { }, locals: {} }, rootDir: root, USAGE_CACHE_DIR: cacheDir, activeSessions: new Map(), wss: { clients: new Set() }, WS_OPEN: 1, broadcastToSession() { }, serverNotice() { }, serverSetting() { return undefined; },
      getAccounts: () => ({ get: (k) => (k === acct.id ? acct : null), list: () => ({ accounts: [acct] }), poolCurrentFor() { return null; }, poolCurrent() { return null; }, poolMembers() { return []; }, subCredsPath: (k) => path.join(root, 'nope', k), sessionPoolLinkPath: () => path.join(root, 'nope-link') }),
      getHosts() { return null; }, getUsageHistory() { return null; }, recordUsageAttribution() { }, adapterRegistry: { get() { return null; } }, getAutoResume: () => null, getQuotaProbe: () => null });
    const s = { backend: 'claude', mode: 'chat', host, _webuiId: 'late-1', _accountId: 'sub-r', _recordClock: feed([[realNow() - 60 * MIN, realNow() - 60 * MIN], [realNow() - 12 * MIN, realNow()]]) };
    eng.recordRateLimitEvent(s, { type: 'rate_limit_event', rate_limit_info: { status: 'allowed', rateLimitType: 'five_hour', utilization: 0.52, resetsAt: sec(R5) } });
    const f = usageWrite.readCacheObject(cacheDir, 'sub-r'); return { age: f ? Math.round((realNow() - f.fetchedAt) / MIN) : null, heard: s._usageHeard || null };
  };
  const far = drive('host-1'), here = drive(null);
  ok(far.age === 12 && here.age === 0, '⑦ through the engine: the paired machine’s report that came 12 minutes late is dated 12 minutes ago; this machine’s is dated now', { far, here });
  ok(!!far.heard && !!far.heard['5h'] && far.heard['5h'].key === 'sub-r' && far.heard['5h'].u === 0.52, '⑦ …and the conversation keeps what it heard, on which row', far.heard);
}

console.log(`\n${fail === 0 ? 'ALL PASS' : 'FAILED'} — ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
