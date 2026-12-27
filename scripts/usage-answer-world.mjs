// THE WORLD OF THE USAGE PRESS (lane bl-accounts, 主开发 r18190 / r18256), for test-usage-answer, -turns and -roads: the refresh route over
// the REAL engine and the REAL panel road, with a stand-in program, made-up accounts and the vendor's body in made figures. No program of the
// vendor's; the token road's request is each suite's own to stand in for.
import './scratch.mjs';   // FIRST (§113): these worlds read a home's settings file
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratchDir } from './scratch.mjs';

const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const require = createRequire(import.meta.url);
const usageWrite = require(path.join(REPO, 'src/usage-cache-write.js'));
const { familyOfScopedBucket } = require(path.join(REPO, 'src/model-family.js'));
const { ClaudeCodeAdapter } = require(path.join(REPO, 'src/adapters/claude-code.js'));

export const MIN = 60e3, H = 3600e3, DAY = 86400e3;
export const T = Math.floor(Date.now() / 1000) * 1000, sec = (ms) => Math.round(ms / 1000), iso = (ms) => new Date(ms).toISOString();
export const R5 = T + 3 * H, R7 = T + 3 * DAY, R7B = T + 5 * DAY;
/** the vendor's body as the program hands it on: percents, each reset an ISO text; `list` = the field `limits` */
export const body = (u5, u7, { list = true, r5 = R5, r7 = R7, own = false } = {}) => ({
  five_hour: { utilization: u5, resets_at: iso(r5) }, seven_day: { utilization: u7, resets_at: iso(r7) },
  ...(own ? {} : { extra_usage: { is_enabled: false }, model_scoped: [] }), ...(list && !own ? { limits: [] } : {}) });
export const parsed = (b) => ClaudeCodeAdapter.parseGetUsageResponse({ rate_limits: b });
export const store = (at, u5, u7, o) => ({ at, utilization: body(u5, u7, o) });

const { AccountManager } = require(path.join(REPO, 'src/accounts.js'));
const realNow = Date.now;
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const at = (ms) => { const d = new Date(ms); return `${MON[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCHours() % 12 || 12}:${String(d.getUTCMinutes()).padStart(2, '0')}${d.getUTCHours() < 12 ? 'am' : 'pm'} (UTC)`; };
const realTimeout = globalThis.setTimeout, STEP_MS = 150;   // usage-answer.js LOOK_STEP_MS
/** the maker of a suite's worlds, each with a folder of its own. `name` = that folder's; `ahead(ms)` = the suite's clock
 *  goes on by so much. While a press is under way the look at the store (up to a second), a turn (up to five) and a silent chat (eight) are waited
 *  for a tenth as long, and the clock goes on by the whole of it: by nothing else, so that a slow machine costs a leg its own time alone, and
 *  never back. `stamp` = the ONE writer of a row's week, named by the suite (test-oat-identity counts its callers outside the suites) */
export const worldsOf = ({ name, ahead, stamp }) => {
  const sooner = (fn, ms, ...a) => { const due = Date.now() + ms; return realTimeout(() => { ahead(Math.max(0, due - Date.now())); fn(...a); }, ms / 10); };
  const quick = (on) => { globalThis.setTimeout = on ? (fn, ms, ...a) => (ms === STEP_MS ? sooner : realTimeout)(fn, ms, ...a) : realTimeout; };
  let worlds = 0;
  return ({ engine = 'src/server/usage-pool-engine.js', routes = 'src/usage-routes.js', before = null, deps = {}, autoResume = null } = {}) => {
    const root = scratchDir(`${name}-${++worlds}`), dataDir = path.join(root, 'data'), cacheDir = path.join(dataDir, 'usage-cache'), home = path.join(root, 'home');
    fs.mkdirSync(cacheDir, { recursive: true }); fs.mkdirSync(path.join(home, '.claude'), { recursive: true });
    process.env.HOME = home; delete process.env.CLAUDE_CONFIG_DIR;
    fs.writeFileSync(path.join(home, '.claude', '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: 'tok', refreshToken: 'r', expiresAt: realNow() + 9 * H } }));
    const am = new AccountManager({ dataDir }), app = { routes: {}, get() { }, post(p, fn) { this.routes[p] = fn; }, put() { }, delete() { }, use() { }, locals: {} }, sessions = new Map();
    const eng = require(engine.startsWith('/') ? engine : path.join(REPO, engine)).create({ app, rootDir: root, USAGE_CACHE_DIR: cacheDir, activeSessions: sessions, wss: { clients: new Set() }, WS_OPEN: 1, broadcastToSession() { }, serverNotice() { },
      serverSetting() { return undefined; }, getAccounts() { return am; }, getHosts() { return null; }, getUsageHistory() { return null; }, recordUsageAttribution() { }, adapterRegistry: { get() { return null; } }, getAutoResume: () => autoResume, getQuotaProbe: () => (autoResume ? w.usage.refreshViaCliPanel : null) });   // `autoResume` = a suite's stand-in: then the hub's own ladder of reads has its reader
    const w = { root, cacheDir, am, eng, app, sessions, chats: 0, asked: [], reply: null, waiting: [] };
    w.setStore = (s) => fs.writeFileSync(path.join(home, '.claude.json'), JSON.stringify({ oauthAccount: {}, ...(s ? { cachedUsageUtilization: { fetchedAtMs: s.at, utilization: s.utilization } } : {}) }));
    w.setStore(null);
    /** there is no settings file where the hub looks (its program runs with another home) */
    w.noStore = () => fs.rmSync(path.join(home, '.claude.json'), { force: true });
    const bin = path.join(root, 'fake-claude'), runsF = path.join(root, 'runs');
    /** the stand-in panel prints these figures (no program of the vendor's) */
    w.panel = (u5, u7, r7 = R7) => fs.writeFileSync(bin, `#!/bin/sh\necho "run $CLAUDE_SECURESTORAGE_CONFIG_DIR" >> '${runsF}'\ncat <<'EOF'\nCurrent session: ${u5}% used · resets ${at(R5)}\nCurrent week (all models): ${u7}% used · resets ${at(r7)}\nEOF\n`, { mode: 0o755 });
    /** how often it was run: at all, or for one named row */
    w.panels = (id = null) => { try { return fs.readFileSync(runsF, 'utf8').split('\n').filter((l) => l && (!id || l === 'run ' + am.subDir(id))).length; } catch { return 0; } };
    w.panel(30, 40);
    /** the stand-in panel prints no figure (what a program with an empty store does when the vendor refuses) */
    w.panelSilent = () => fs.writeFileSync(bin, `#!/bin/sh\necho "run $CLAUDE_SECURESTORAGE_CONFIG_DIR" >> '${runsF}'\necho 'Usage is not available right now'\n`, { mode: 0o755 });
    /** …that is not there (it is being replaced); that fails; that answers as one with no sign-in; that prints when `w.go()` is called */
    w.panelGone = () => fs.rmSync(bin, { force: true });
    w.panelFails = () => fs.writeFileSync(bin, `#!/bin/sh\necho "run $CLAUDE_SECURESTORAGE_CONFIG_DIR" >> '${runsF}'\necho 'made: broken' >&2\nexit 3\n`, { mode: 0o755 });
    w.panelNoLogin = () => fs.writeFileSync(bin, `#!/bin/sh\necho "run $CLAUDE_SECURESTORAGE_CONFIG_DIR" >> '${runsF}'\ncat <<'EOF'\nTotal cost:            $0.0000\nTotal duration (API):  0s\nTotal duration (wall): 1s\nTotal code changes:    0 lines added, 0 lines removed\nUsage:                 0 input, 0 output, 0 cache read, 0 cache write\nEOF\n`, { mode: 0o755 });
    const goF = path.join(root, 'go'); w.go = () => fs.writeFileSync(goF, '');
    w.panelHeld = (r7 = R7) => { w.panel(30, 40, r7); fs.writeFileSync(bin, fs.readFileSync(bin, 'utf8').replace('cat <<', `while [ ! -e '${goF}' ]; do sleep 0.02; done\ncat <<`), { mode: 0o755 }); };
    /** a named account whose folder holds a sign-in (made up), so that the panel may be asked for it; `who` = whose it says it is (two rows with
     *  the same one are one login to the hub, once its keeper has read both folders: `await w.am.signinFactsSettled(null, { withinMs: 0 })`) */
    w.named = (name, who = null) => { const id = am.createSubscription({ name }).id; if (who) fs.writeFileSync(path.join(am.subDir(id), '.claude.json'), JSON.stringify({ oauthAccount: who })); fs.writeFileSync(am.subCredsPath(id), JSON.stringify({ claudeAiOauth: { accessToken: 'tok2', refreshToken: 'r2', expiresAt: realNow() + 9 * H, subscriptionType: 'max', scopes: ['user:inference', 'user:profile'] } })); return id; };
    /** a reading as the status line files it */
    w.passive = (key, at, u5, u7, more = {}) => usageWrite.writeCacheObject({ cacheDir, key, measuredAt: at, source: 'statusline', familyOf: familyOfScopedBucket, backend: 'claude',
      obj: { fetchedAt: at, source: 'statusline', fiveHour: { utilization: u5 / 100, resetsAt: sec(R5), status: 'allowed' }, sevenDay: { utilization: u7 / 100, resetsAt: sec(R7), status: 'allowed' }, scopedWeekly: [], ...more } });
    /** the row's established week (what a signed-in panel read leaves): a stored figure on it is this row's */
    w.week = (key, reset = R7) => stamp(cacheDir, key, { sevenDay: sec(reset) }, null);
    if (before) before(w);
    w.usage = require(routes.startsWith('/') ? routes : path.join(REPO, routes)).setupUsage({ app, accounts: am, hosts: null, usageHistory: null, activeSessions: sessions, serverSetting: (k) => (w.setting ? w.setting(k) : undefined), ensureDir: (d) => fs.mkdirSync(d, { recursive: true }),
      USAGE_CACHE_FILE: path.join(dataDir, 'usage-cache.json'), USAGE_CACHE_DIR: cacheDir, CODEX_SESSIONS_DIR: path.join(root, 'codex-sessions'), META_DIR: path.join(dataDir, 'session-meta'), AVAILABLE_MODELS: [], BUFFERS_DIR: path.join(dataDir, 'session-buffers'),
      probeUsageForAccountKey: eng.probeUsageForAccountKey, onMemberReadingFresh: () => ({}), CLAUDE_CMD: bin, ...deps });
    /** a running chat on `acct` (null = the machine's own sign-in) that answers `w.reply`; a `silent` one never answers: its ask ends after eight seconds, or after so many ms */
    w.chat = (acct, { id = 'chat-1', silent = false } = {}) => { const s = { backend: 'claude', mode: 'chat', host: null, _webuiId: id, _accountId: acct || undefined, pty: { write(line) {
      let req = null; try { req = JSON.parse(line); } catch { } const pend = req && eng._vsuPending.get(req.request_id); if (!pend) return;
      w.chats++; w.asked.push(id); if (w.onAsk) w.onAsk(id); const over = () => { eng._vsuPending.delete(req.request_id); clearTimeout(pend.timer); };
      if (silent) { sooner(() => { over(); pend.expire(); }, silent === true ? 8000 : silent); return; }
      const answer = () => { over(); pend.raw = { rate_limits: w.reply }; pend.resolve(ClaudeCodeAdapter.parseGetUsageResponse(pend.raw)); };
      if (w.hold) { w.held = answer; w.waiting.push(answer); } else answer(); } } }; sessions.set(id, s); return s; };
    /** every reply held back (`w.hold`) is given now */
    w.release = () => { w.hold = false; for (const f of w.waiting.splice(0)) f(); };
    const ask = (account, more = {}) => new Promise((resolve) => { let http = 200; app.routes['/api/usage/refresh']({ body: { account, ...more }, headers: {} }, { status(n) { http = n; return this; }, json: (b) => resolve(http === 200 ? b : { ...b, http }) }); });
    w.press = async (account, more = {}, fast = true) => { process.env.HOME = home; quick(fast); try { return await ask(account, more); } finally { quick(false); } };
    /** «refresh all»: the rows pressed one and a half seconds apart (the page's own pace), and all their answers */
    w.all = async (keys) => { process.env.HOME = home; quick(true); try { return await Promise.all(keys.map(async (k, i) => { await new Promise((r) => sooner(r, i * 1500)); return ask(k); })); } finally { quick(false); } };
    w.file = (key) => usageWrite.readCacheObject(cacheDir, key);
    /** another row's chat got no reply a moment ago (the ledger's own word for it, without the eight seconds); `w.freed()` = its minute is over */
    w.lostAsk = () => { process.env.HOME = home; const l = app.locals.usageAsks, a = l.begin('a-neighbour'); l.lost(a); w.freed = () => l.ended(a); };
    return w;
  };
};
