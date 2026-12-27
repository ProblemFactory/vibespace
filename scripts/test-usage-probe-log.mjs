// THE RAW /usage PROBE LOG (2.369.109, owner 2026-09-17: "把最近一段时间的所有的
// /usage的raw返回结果和对应的parse结果保存起来方便debug"). Every probe that asks the
// vendor for a quota panel — the `claude -p /usage` panel rung and the live
// session's control:get_usage rung — leaves ONE line in
// data/usage-probe-log.ndjson with what was sent, what came back verbatim, what
// the parser made of it and what the write did. This suite: §1 the PURE ring
// (clip, rotate, read back, the machine-wide oauthAccount reader); §2 the
// PANEL rung driven through the REAL setupUsage with a fake `claude`
// (written / spawn-failed / no-buckets); §3 the CONTROL rung driven through
// the REAL engine with a fake chat session answering the way the stdout
// consumer does (written / timeout / unparsed); §4 wiring pins; §5 a failed
// probe's reason on the door's verdict and the account record (lane
// auto-cli-oat-unprobeable).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { anchored, landedFile } from './scratch.mjs';   // B-5e0d: the host rungs' RED control
import { mutantCopies } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const { waitEverySave } = require('./lib/accounts-landed.cjs');   // B-574d unit 1 (a): accounts.json is the store writer's — each save waited for (the suite's thread)
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
let pass = 0, fail = 0;
const ok = (n, c, d) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + (d ? '\n      ' + d : '')); } };
const tmp = [];
const mkd = (p) => { const d = fs.mkdtempSync(path.join(os.tmpdir(), p)); tmp.push(d); return d; };
process.on('exit', () => { for (const d of tmp) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { } } });

const L = require(path.join(REPO, 'src/server/usage-probe-log.js'));

// ── §1 the PURE ring ─────────────────────────────────────────────────────────
{
  ok('clip: short strings pass through, long ones are cut with a visible marker', L.clip('abc', 5) === 'abc' && gateOf(/^aaaaa\n…\[\+5 chars clipped\]$/.test(L.clip('a'.repeat(10), 5))) && L.clip(null, 5) === '');
  const dir = mkd('vs-probelog-');
  for (let i = 0; i < 5; i++) ok(`append #${i + 1} returns true`, L.appendProbeLog(dir, { rung: 'panel', key: 'sub-a', i }) === true);
  const rows = L.readProbeLog(dir);
  ok('readProbeLog returns them oldest-first with `at` stamped', rows.length === 5 && verdictOf(rows.every((r, i) => r.i === i && typeof r.at === 'number')), JSON.stringify(rows.map((r) => r.i)));
  ok('…limit keeps the NEWEST n', JSON.stringify(L.readProbeLog(dir, { limit: 2 }).map((r) => r.i)) === '[3,4]');
  L.appendProbeLog(dir, { rung: 'control', key: 'sub-b', i: 9 });
  ok('…key and rung filter', L.readProbeLog(dir, { key: 'sub-b' }).length === 1 && L.readProbeLog(dir, { rung: 'panel' }).length === 5 && L.readProbeLog(dir, { key: 'sub-a', rung: 'control' }).length === 0);
  // rotation: a tiny maxBytes forces the roll; the rolled file is still read
  const d2 = mkd('vs-probelog-rot-');
  for (let i = 0; i < 6; i++) L.appendProbeLog(d2, { rung: 'panel', key: 'k', i, rawStdout: 'x'.repeat(200) }, { maxBytes: 600 });
  const queued = L.readProbeLog(d2, { limit: 100 }).map((r) => r.i);   // nothing on disk yet: the reader takes the queue
  ok('B-574d a record is read back the moment it is appended — queued for the store writer, no file yet', JSON.stringify(queued) === '[0,1,2,3,4,5]' && fs.readdirSync(d2).length === 0, JSON.stringify(queued));
  landedFile(path.join(d2, L.FILE));
  const files = fs.readdirSync(d2).sort();
  ok('rotation: the live file rolled to .1 at maxBytes (two files, never more)', files.length === 2 && gateOf(files.includes(L.FILE)) && verdictOf(files.includes(L.FILE + '.1')), JSON.stringify(files));
  const all = L.readProbeLog(d2, { limit: 100 });
  ok('…and the reader stitches .1 + live in order (nothing lost inside the ring)', all.length >= 4 && gateOf(all.every((r, j) => j === 0 || r.i > all[j - 1].i)) && all[all.length - 1].i === 5, JSON.stringify(all.map((r) => r.i)));
  ok('rawStdout/rawStderr are clipped at the caps on the way in', verdictOf((() => { const d3 = mkd('vs-probelog-cap-'); L.appendProbeLog(d3, { rung: 'panel', key: 'k', rawStdout: 'y'.repeat(L.RAW_CAP + 10), rawStderr: 'z'.repeat(L.ERR_CAP + 10) }); const r = L.readProbeLog(d3)[0]; return r.rawStdout.length < L.RAW_CAP + 40 && /clipped/.test(r.rawStdout) && r.rawStderr.length < L.ERR_CAP + 40; })()));
  ok('appendProbeLog never throws: no dataDir ⇒ false', L.appendProbeLog(null, { rung: 'panel' }) === false && L.readProbeLog(mkd('vs-probelog-empty-')).length === 0);
  const home = mkd('vs-probelog-home-');
  ok('machineOauthAccount: no ~/.claude.json ⇒ null', L.machineOauthAccount(home) === null);
  fs.writeFileSync(path.join(home, '.claude.json'), JSON.stringify({ oauthAccount: { emailAddress: 'userA@example.com', organizationUuid: '11111111-2222-4333-8444-555555555555', organizationName: 'Org A' }, projects: {} }));
  const m = L.machineOauthAccount(home);
  ok('…present ⇒ {email, orgUuid, orgName} and nothing else (no tokens ever)', gateOf(m) && m.email === 'userA@example.com' && m.orgUuid === '11111111-2222-4333-8444-555555555555' && m.orgName === 'Org A' && Object.keys(m).length === 3, JSON.stringify(m));
}

// ── §2 the PANEL rung through the REAL setupUsage with a fake `claude` ───────
{
  const { AccountManager } = require(path.join(REPO, 'src/accounts.js'));
  waitEverySave(AccountManager);
  const usageMod = require(path.join(REPO, 'src/usage-routes.js'));
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const at = (ms) => { const d = new Date(Date.now() + ms); return `${MON[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCHours() % 12 || 12}${d.getUTCHours() < 12 ? 'am' : 'pm'} (UTC)`; };
  const panelText = `Current session: 20% used · resets ${at(3 * 3600e3)}\nCurrent week (all models): 40% used · resets ${at(3 * 86400e3)}\nCurrent week (Fable): 10% used · resets ${at(3 * 86400e3)}\n`;
  const mkWorld = () => {
    const root = mkd(`vs-probelog-panel-${process.pid}-`);
    const dataDir = path.join(root, 'data');
    const am = new AccountManager({ dataDir });
    const id = am.createSubscription({ name: 'Panel Acct' }).id;
    fs.writeFileSync(path.join(am.subDir(id), '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: 'tok', refreshToken: 'r', expiresAt: Date.now() + 36e5, refreshTokenExpiresAt: Date.now() + 29 * 86400e3, subscriptionType: 'max' } }), { mode: 0o600 });
    const cacheDir = path.join(dataDir, 'usage-cache'); fs.mkdirSync(cacheDir, { recursive: true });
    const bin = path.join(root, 'fake-claude');
    const say = (script) => fs.writeFileSync(bin, script, { mode: 0o755 });
    const u = usageMod.setupUsage({
      app: { get() { }, post() { }, put() { }, delete() { }, use() { }, locals: {} },
      accounts: am, hosts: null, usageHistory: null, activeSessions: new Map(),
      serverSetting: () => undefined, ensureDir: (d) => fs.mkdirSync(d, { recursive: true }),
      USAGE_CACHE_FILE: path.join(dataDir, 'usage-cache.json'), USAGE_CACHE_DIR: cacheDir,
      CODEX_SESSIONS_DIR: path.join(root, 'codex-sessions'), META_DIR: path.join(dataDir, 'session-meta'),
      AVAILABLE_MODELS: [], BUFFERS_DIR: path.join(dataDir, 'session-buffers'),
      probeUsageForAccountKey: async () => false, onMemberReadingFresh: () => ({}), CLAUDE_CMD: bin,
    });
    return { root, dataDir, am, id, cacheDir, u, say, bin, log: () => L.readProbeLog(dataDir) };
  };
  const w = mkWorld();
  const argvFile = path.join(w.root, 'argv.txt');
  w.say(`#!/bin/sh\nprintf '%s\\n' "$@" > '${argvFile}'\ncat <<'EOF'\n${panelText}EOF\n`);
  const ok1 = await w.u.refreshViaCliPanel(w.id);
  let rows = w.log();
  const r = rows[0];
  ok('a written panel leaves ONE record: rung panel, the account key + name, outcome written', ok1 === true && rows.length === 1 && r.rung === 'panel' && r.key === w.id && r.name === 'Panel Acct' && r.outcome === 'written', JSON.stringify(r));
  ok('…what was SENT: argv[0] is the binary, the creds dir is the account\'s own, the machine-wide oauthAccount was read before and after', gateOf(r) && gateOf(Array.isArray(r.argv)) && r.argv[0] === w.bin && r.argv[1] === '-p' && r.argv[2] === '/usage' && r.credsDir === w.am.subDir(w.id) && 'machineOrgBefore' in r && 'machineOrgAfter' in r, JSON.stringify(r && { argv: r.argv, credsDir: r.credsDir }));
  // B-9b40: what the BINARY received — claude 2.1.288 print mode loads the account's claude.ai connectors
  // (one mcp-proxy connect each) unless the MCP config is strict; the probe loads none
  const got = (() => { try { return fs.readFileSync(argvFile, 'utf-8').split('\n').filter(Boolean); } catch { return null; } })();
  ok('B-9b40: the spawned CLI got -p /usage --strict-mcp-config (no MCP server loaded, no --mcp-config) and the log names that same argv',
    JSON.stringify(got) === JSON.stringify(['-p', '/usage', '--strict-mcp-config']) && gateOf(r) && JSON.stringify(r.argv.slice(1)) === JSON.stringify(got), JSON.stringify({ got, logged: r && r.argv }));
  ok('…what came BACK verbatim: the panel text, exit 0, a duration', gateOf(r) && r.rawStdout === panelText && r.exitCode === 0 && typeof r.ms === 'number' && r.rawStderr === '', JSON.stringify(r && { raw: r.rawStdout, exit: r.exitCode }));
  ok('…what the parser MADE of it: 5h 20 %, 7d 40 %, Fable 10 %', gateOf(r) && gateOf(r.parsed) && Math.round(r.parsed.fiveHour.utilization * 100) === 20 && Math.round(r.parsed.sevenDay.utilization * 100) === 40 && verdictOf(r.parsed.scopedWeekly.some((s) => /fable/i.test(s.name) && Math.round(s.utilization * 100) === 10)), JSON.stringify(r && r.parsed));
  ok('…what the write DID: the window it filed the reading under (7d reset = the parse\'s)', gateOf(r) && gateOf(r.window) && r.window.sevenDay === r.parsed.sevenDay.resetsAt && r.why === null, JSON.stringify(r && r.window));
  // a failing binary: exit code + stderr are kept, outcome spawn-failed, nothing written
  w.say('#!/bin/sh\necho "boom: not logged in" >&2\nexit 1\n');
  const ok2 = await w.u.refreshViaCliPanel(w.id);
  rows = w.log();
  const r2 = rows[rows.length - 1];
  ok('a failing probe: returns false, records exitCode 1 + the stderr verbatim + outcome spawn-failed', ok2 === false && rows.length === 2 && r2.outcome === 'spawn-failed' && r2.exitCode === 1 && gateOf(/boom: not logged in/.test(r2.rawStderr)) && r2.parsed === null, JSON.stringify(r2 && { outcome: r2.outcome, exit: r2.exitCode, err: r2.rawStderr }));
  // garbage stdout: exit 0 but no buckets ⇒ no-buckets-parsed, raw kept for the debugger
  w.say('#!/bin/sh\necho "Usage unavailable right now"\n');
  const ok3 = await w.u.refreshViaCliPanel(w.id);
  rows = w.log();
  const r3 = rows[rows.length - 1];
  ok('an unparseable panel: returns false, outcome no-buckets-parsed, the raw text is what the debugger reads', ok3 === false && rows.length === 3 && r3.outcome === 'no-buckets-parsed' && r3.exitCode === 0 && verdictOf(/Usage unavailable/.test(r3.rawStdout)), JSON.stringify(r3 && { outcome: r3.outcome, raw: r3.rawStdout }));
  ok('the ring lives beside usage-cache/ in data/ (data/usage-probe-log.ndjson)', verdictOf(fs.existsSync(landedFile(path.join(w.dataDir, L.FILE)))));
}

// ── §3 the CONTROL rung through the REAL engine ──────────────────────────────
{
  const dir = mkd(`vs-probelog-ctl-${process.pid}-`);
  const cacheDir = path.join(dir, 'data', 'usage-cache'); fs.mkdirSync(cacheDir, { recursive: true });
  const sessions = new Map();
  const ROSTER = { 'sub-1': { id: 'sub-1', name: 'Personal', type: 'subscription' } };
  const accounts = {
    get(id) { return ROSTER[id] || null; }, list() { return { accounts: Object.values(ROSTER) }; },
    poolCurrentFor() { return null; }, poolCurrent() { return null; }, poolMembers() { return []; },
    subCredsPath(id) { return path.join(dir, 'nope', id); }, sessionPoolLinkPath() { return path.join(dir, 'nope-link'); },
  };
  const engMod = require(path.join(REPO, 'src/server/usage-pool-engine.js'));
  const { ClaudeCodeAdapter } = require(path.join(REPO, 'src/adapters/claude-code.js'));
  const eng = engMod.create({
    app: { get() { }, post() { }, put() { }, delete() { }, use() { }, locals: {} }, rootDir: dir, USAGE_CACHE_DIR: cacheDir, activeSessions: sessions,
    wss: { clients: new Set() }, WS_OPEN: 1, broadcastToSession() { }, serverNotice() { },
    serverSetting() { return undefined; }, getAccounts() { return accounts; }, getHosts() { return null; },
    getUsageHistory() { return null; }, recordUsageAttribution() { }, adapterRegistry: { get() { return null; } },
    getAutoResume: () => null, getQuotaProbe: () => null,
  });
  const nowSec = Math.floor(Date.now() / 1000);
  const payload = { rate_limits: { five_hour: { utilization: 0.31, resets_at: nowSec + 3600 }, seven_day: { utilization: 0.52, resets_at: nowSec + 3 * 86400 }, limits: [] } };   // `limits`: a reply of the vendor's (without it: src/server/usage-answer.js)
  // the session answers exactly the way src/server/stdout/claude-stream-json.js does: raw first, then the parse
  const s = { backend: 'claude', mode: 'chat', host: null, _webuiId: 'sess-ctl', _accountId: 'sub-1', pty: { write(line) {
    let req = null; try { req = JSON.parse(line); } catch { } if (!req) return;
    const pend = eng._vsuPending.get(req.request_id); if (!pend) return;
    eng._vsuPending.delete(req.request_id); clearTimeout(pend.timer);
    pend.raw = payload; pend.resolve(ClaudeCodeAdapter.parseGetUsageResponse(payload));
  } } };
  sessions.set('sess-ctl', s);
  const parsed = await eng.probeUsageForAccountKey('sub-1');
  const rows = L.readProbeLog(path.join(dir, 'data'));
  const r = rows[0];
  ok('a control probe leaves ONE record: rung control, the asked key, the answering session, the VERBATIM payload and its parse', gateOf(parsed) && rows.length === 1 && r.rung === 'control' && r.key === 'sub-1' && r.sessionId === 'sess-ctl' && JSON.stringify(r.raw) === JSON.stringify(payload) && Math.round(r.parsed.sevenDay.utilization * 100) === 52, JSON.stringify(r));
  ok('…and the write verdict: written for the asked key with the window it was filed under', gateOf(r) && r.outcome === 'written' && r.target === 'sub-1' && gateOf(r.window) && r.window.sevenDay === nowSec + 3 * 86400, JSON.stringify(r && { outcome: r.outcome, target: r.target, window: r.window }));
  // a session that never answers ⇒ timeout, recorded with the timeout it waited
  const mute = { backend: 'claude', mode: 'chat', host: null, _webuiId: 'sess-mute', _accountId: 'sub-1', pty: { write() { } } };
  const t = await eng.probeUsageViaSession(mute, 40);
  const rows2 = L.readProbeLog(path.join(dir, 'data'));
  const r2 = rows2[rows2.length - 1];
  ok('a silent session ⇒ null + a timeout record naming the session and the wait', t === null && rows2.length === 2 && r2.rung === 'control' && r2.outcome === 'timeout' && r2.sessionId === 'sess-mute' && r2.timeoutMs === 40, JSON.stringify(r2));
  // an unparseable reply ⇒ 'unparsed' with the raw kept
  const junk = { backend: 'claude', mode: 'chat', host: null, _webuiId: 'sess-junk', _accountId: 'sub-1', pty: { write(line) {
    let req = null; try { req = JSON.parse(line); } catch { } const pend = req && eng._vsuPending.get(req.request_id); if (!pend) return;
    eng._vsuPending.delete(req.request_id); clearTimeout(pend.timer); pend.raw = { error: 'nope' }; pend.resolve(null);
  } } };
  const j = await eng.probeUsageViaSession(junk, 500);
  const rows3 = L.readProbeLog(path.join(dir, 'data'));
  const r3 = rows3[rows3.length - 1];
  ok('an unparseable reply ⇒ null + an unparsed record carrying the raw reply', j === null && rows3.length === 3 && r3.outcome === 'unparsed' && gateOf(r3.raw) && r3.raw.error === 'nope', JSON.stringify(r3));
}

// ── §4 wiring pins (a pure module nobody calls is the 2.355.0 class) ─────────
{
  const ur = fs.readFileSync(path.join(REPO, 'src/usage-routes.js'), 'utf8');
  const eng = fs.readFileSync(path.join(REPO, 'src/server/usage-pool-engine.js'), 'utf8');
  const con = fs.readFileSync(path.join(REPO, 'src/server/stdout/claude-stream-json.js'), 'utf8');
  ok('usage-routes: the panel rung appends through the ONE module, beside usage-cache/, at the written/refused site', gateOf(/probeLog\.appendProbeLog\(path\.dirname\(USAGE_CACHE_DIR\)/.test(ur)) && gateOf(/logProbe\(wrote\.ok \? 'written' : 'write-refused'/.test(ur)) && verdictOf(/logProbe\(probeRec\.exitCode === 0 \? 'no-buckets-parsed' : 'spawn-failed'\)/.test(ur)));
  ok('usage-routes: the reader route exists', verdictOf(/app\.get\('\/api\/usage\/probe-log'/.test(ur)));
  ok('engine: the control rung logs with the raw reply looked up from the parse', gateOf(/logControlProbe\(s, key, parsed, _vsuRawOf\.get\(parsed\) \|\| null, target \? 'written' : 'refused-by-window-guard'/.test(eng)) && verdictOf(/'timeout', \{ timeoutMs \}/.test(eng)));
  ok('stdout consumer: the verbatim control reply is stashed on the pending entry BEFORE it resolves', verdictOf(/pend\.raw = msg\.response\.response;[\s\S]{0,80}pend\.resolve\(parsed\)/.test(con)));
  ok('§ban-safety: the log module makes no vendor call (no http/https/fetch/child_process)', !/require\(['"](https?|child_process|net)['"]\)|fetch\(/.test(fs.readFileSync(path.join(REPO, 'src/server/usage-probe-log.js'), 'utf8')));
}

// ── §5 A FAILED PROBE NAMES ITS REASON WHERE THE OWNER LOOKS (lane auto-cli-oat-unprobeable) ──────────────────────
// The REAL door (setupUsage's refreshViaCliPanel) with a fake `claude` and the REAL AccountManager: a probeable account's
// failure leaves its reason — the class + the CLI's first line, bounded and secret-shapes-redacted — on the door's verdict
// AND on the account RECORD (`probe: {at, ok: false, why}`, accounts.json through the one atomic writer), the roster row
// carries it, a written answer drops it; an oat-only row is PROBED through the token in its folder when its token carries
// user:profile on a measured CLI (the addendum), else refused by name with NO spawn and no failure recorded (the row says
// which fact failed) — RED controls: the verdict with its profile / measured check cut spawns that row. A planted token-shaped line (built at runtime) never reaches the verdict, the record or the file.
{
  const { AccountManager } = require(path.join(REPO, 'src/accounts.js'));
  waitEverySave(AccountManager);
  const usageMod = require(path.join(REPO, 'src/usage-routes.js'));
  const OAT = ['sk-ant-', 'oat01-', 'Wd4Kp8'.repeat(14)].join('');
  const root = mkd(`vs-probelog-why-${process.pid}-`), dataDir = path.join(root, 'data');
  const am = new AccountManager({ dataDir });
  // B-360d: the ⟳ door decides on the DECISION road's row (decisionRowOf); this world stubs a row's facts through am.list, so its
  // decision row is read through that same (stubbed) list, on the decision road — the REAL accessor (decisionRowOf, _decideSinceOf,
  // signinFacts / signinFactsSettled / signinFactsNow) is judged by scripts/test-accounts-list-reads.mjs ⑤ ⑦ ⑧, not here
  am.decisionRowOf = (rid, o = {}) => { const was = am._decideSince; am._decideSince = am._decideSinceOf(o); try { return (am.list().accounts || []).find((x) => x.id === rid) || null; } finally { am._decideSince = was; } };
  const id = am.createSubscription({ name: 'Why Acct' }).id;
  fs.writeFileSync(path.join(am.subDir(id), '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: 'tok', refreshToken: 'r', expiresAt: Date.now() + 36e5, refreshTokenExpiresAt: Date.now() + 29 * 86400e3, subscriptionType: 'max' } }), { mode: 0o600 });
  const cacheDir = path.join(dataDir, 'usage-cache'); fs.mkdirSync(cacheDir, { recursive: true });
  const bin = path.join(root, 'fake-claude'), ran = path.join(root, 'ran.txt');
  const say = (script) => fs.writeFileSync(bin, `#!/bin/sh\necho run >> '${ran}'\n${script}`, { mode: 0o755 });
  const runs = () => { try { return fs.readFileSync(ran, 'utf8').split('\n').filter(Boolean).length; } catch { return 0; } };
  const u = usageMod.setupUsage({
    app: { get() { }, post() { }, put() { }, delete() { }, use() { }, locals: {} },
    accounts: am, hosts: null, usageHistory: null, activeSessions: new Map(),
    serverSetting: () => undefined, ensureDir: (d) => fs.mkdirSync(d, { recursive: true }),
    USAGE_CACHE_FILE: path.join(dataDir, 'usage-cache.json'), USAGE_CACHE_DIR: cacheDir,
    CODEX_SESSIONS_DIR: path.join(root, 'codex-sessions'), META_DIR: path.join(dataDir, 'session-meta'),
    AVAILABLE_MODELS: [], BUFFERS_DIR: path.join(dataDir, 'session-buffers'),
    probeUsageForAccountKey: async () => false, onMemberReadingFresh: () => ({}), CLAUDE_CMD: bin,
  });
  await am.displayRefresh(id);   // B-360d: THE ONE SEAM — this world wrote the sign-in file itself
  const rowOf = () => (am.list().accounts || []).find((a) => a.id === id);
  ok('§5 a logged-in row is probeable (the roster row carries the verdict the loop reads) and holds no failure yet', rowOf().probeEligibility === 'probeable' && rowOf().probe === undefined, JSON.stringify(rowOf()));
  // ① the CLI fails with the stdin warning first and a token-shaped error line after it
  say(`printf 'Warning: no stdin data received in 3s, proceeding without it.\\n' >&2\nprintf 'Error: token ${OAT} was rejected\\n' >&2\nexit 1\n`);
  const t1 = Date.now();
  const r1 = await u.refreshViaCliPanel(id);
  const pv1 = u.panelVerdictFor(id), rec1 = rowOf().probe;
  ok('§5 ① a failing CLI: false, the door\'s verdict names the class (exit) and the CLI\'s first line — the Warning skipped, the token «redacted»',
    r1 === false && gateOf(pv1) && pv1.code === 'exit' && pv1.outcome === 'spawn-failed' && pv1.at >= t1 && pv1.why === 'exit 1: Error: token sk-«redacted» was rejected', JSON.stringify(pv1));
  ok('§5 ① …the account RECORD keeps it: probe {at, ok: false, why} on the roster row', gateOf(rec1) && rec1.ok === false && rec1.at === pv1.at && rec1.why === pv1.why && Object.keys(rec1).join() === 'at,ok,why', JSON.stringify(rec1));
  const disk = fs.readFileSync(path.join(dataDir, 'accounts.json'), 'utf8');
  ok('§5 ① …written through accounts.json (the one atomic writer), and the planted token is in NEITHER the verdict, the row nor the file',
    JSON.parse(disk).accounts.find((a) => a.id === id).probe.why === pv1.why && !disk.includes(OAT.slice(14)) && !JSON.stringify(pv1).includes(OAT.slice(14)) && !JSON.stringify(rowOf()).includes(OAT.slice(14)));
  ok('§5 ① …while the raw probe ring keeps the CLI\'s bytes verbatim (2.369.109: the owner\'s debugger log, data/ only — never a row, a line or a broadcast)', verdictOf(L.readProbeLog(dataDir).slice(-1)[0].rawStderr.includes('was rejected')));
  // ② an answer with no quota line (the measured 152-row shape)
  say(`printf 'You are currently using your subscription to power your Claude Code usage\\n'\n`);
  const r2 = await u.refreshViaCliPanel(id);
  ok('§5 ② an answer with no quota line: the class parse and its first line', r2 === false && u.panelVerdictFor(id).code === 'parse' && rowOf().probe.why === 'no quota lines in its answer: You are currently using your subscription to power your Claude Code usage', JSON.stringify(rowOf().probe));
  // ③ a written answer drops the failure
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const at = (ms) => { const d = new Date(Date.now() + ms); return `${MON[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCHours() % 12 || 12}${d.getUTCHours() < 12 ? 'am' : 'pm'} (UTC)`; };
  say(`cat <<'EOF'\nCurrent session: 20% used · resets ${at(3 * 3600e3)}\nCurrent week (all models): 40% used · resets ${at(3 * 86400e3)}\nEOF\n`);
  const r3 = await u.refreshViaCliPanel(id);
  ok('§5 ③ the next WRITTEN answer drops the record\'s failure (the row says nothing about a probe that works)', r3 === true && rowOf().probe === undefined && !('probe' in JSON.parse(fs.readFileSync(path.join(dataDir, 'accounts.json'), 'utf8')).accounts.find((a) => a.id === id)), JSON.stringify(rowOf().probe));
  // ④ THE ADDENDUM at the door: an oat-only row is probed through the token in its folder when the token carries
  // user:profile, the hub's CLI is measured with it, and it is written there — else refused by name, NO spawn, no failure
  // recorded. The facts ride the row (accounts.list); the door asks probeEligibility on them before the spawn.
  const SCOPES = ['user:file_upload', 'user:inference', 'user:mcp_servers', 'user:plugins', 'user:profile', 'user:sessions:claude_code'];
  const OAT_LS = { state: 'oat-only', login: 'none', oatFile: true, msLeft: 300 * 86400e3, refreshExpiresAt: Date.now() - 86400e3, oatValidUntil: Date.now() + 300 * 86400e3 };
  const PROBEABLE_FACTS = { oat: true, loginState: OAT_LS, oatScopes: SCOPES, oatCli: { cli: '2.1.306', measured: true }, oatFile: { state: 'written', cli: '2.1.306' } };
  const realList = am.list.bind(am);
  const { probeEligibility } = require(path.join(REPO, 'src/auto-cli-model.js'));
  // the row with these facts, its verdict recomputed exactly as accounts.list() computes it from its own facts
  const withFacts = (acc, facts) => { acc.list = () => { const l = realList(); l.accounts = l.accounts.map((r) => { if (r.id !== id) return r; const x = { ...r, ...facts }; x.probeEligibility = probeEligibility(x); return x; }); return l; }; };
  const envFile = path.join(root, 'env.txt');
  const PANEL = `cat <<'EOF'\nCurrent session: 20% used · resets ${at(3 * 3600e3)}\nCurrent week (all models): 40% used · resets ${at(3 * 86400e3)}\nEOF\n`;
  say(`printf '%s\\n' "$CLAUDE_SECURESTORAGE_CONFIG_DIR" > '${envFile}'\n${PANEL}`);
  const tries = [
    ['④a a token WITHOUT user:profile', { ...PROBEABLE_FACTS, oatScopes: SCOPES.filter((x) => x !== 'user:profile') }, 'unprobeable:oat-no-profile', /without the user:profile scope/],
    ['④b the hub\'s claude unmeasured with a token in the folder', { ...PROBEABLE_FACTS, oatCli: { cli: '2.1.308', measured: false }, oatFile: { state: 'held', reason: 'cli-unmeasured', cli: '2.1.308' } }, 'unprobeable:cli-unmeasured', /Claude Code 2\.1\.308 isn't cleared for it on this machine yet/],
    ['④b\' the token not in its folder (a write that failed)', { ...PROBEABLE_FACTS, loginState: { ...OAT_LS, oatFile: undefined, login: 'expired' }, oatFile: { state: 'refused', reason: 'write-failed' } }, 'unprobeable:oat-not-in-folder', /not written to the account's folder \(write-failed\)/],
  ];
  for (const [label, facts, el, re] of tries) {
    withFacts(am, facts);
    const before = runs();
    const r = await u.refreshViaCliPanel(id), pv = u.panelVerdictFor(id);
    ok(`§5 ${label}: refused by name (code unprobeable, «${el}»), NO spawn, NO failure on its record; the row says ${el}`,
      r === false && runs() === before && pv.code === 'unprobeable' && pv.el === el && gateOf(pv.why.includes(el)) && gateOf(re.test(pv.why)) && rowOf().probe === undefined && rowOf().probeEligibility === el, JSON.stringify({ runs: runs() - before, why: pv.why, el: rowOf().probeEligibility }));
  }
  withFacts(am, PROBEABLE_FACTS);
  const b4 = runs();
  const r4 = await u.refreshViaCliPanel(id), pv4 = u.panelVerdictFor(id);
  // R3 (lane pool-silent-members, inc-mvsjhna7): THE ADDENDUM'S PREMISE DOES NOT HOLD — every probe of a token-in-folder row
  // in the owner's log since 10-26 (on 2.1.308 too) answered the subscription header with no quota line. The panel serves
  // live logins only; such a row is read passively (a session on it) or by the owner's own session.
  ok('§5 ④c R3: an oat-only row whose token (user:profile, a measured CLI) IS written in its folder is NOT probed — the panel prints no quota line for a folder-token login — refused by name (unprobeable:oat-folder-no-panel), NO spawn, no failure on its record',
    r4 === false && runs() === b4 && pv4.code === 'unprobeable' && pv4.outcome === 'not-probed' && !/re-login/.test(pv4.why) && gateOf(pv4.why.includes('unprobeable:oat-folder-no-panel')) && gateOf(/prints no quota lines for a folder-token login/.test(pv4.why)) && rowOf().probeEligibility === 'unprobeable:oat-folder-no-panel' && rowOf().probe === undefined, JSON.stringify({ r4, runs: runs() - b4, why: pv4.why, el: rowOf().probeEligibility }));
  am.list = realList;
  // ④d THE ⟳ DOOR AT 12:58:18 PT (R3): a row the loop calls `unprobeable:no-login` (its folder EMPTY — the take-back's shape)
  // is refused by the SAME predicate — 90c995a3 refused only oat-only rows, spawned it, and booked the CLI's non-subscriber
  // cost summary as «no quota lines in its answer: Total cost: $0.0000»
  const COST = `printf 'Total cost:            $0.0000\\nTotal duration (API):  0s\\nTotal duration (wall): 1s\\nTotal code changes:    0 lines added, 0 lines removed\\nUsage:                 0 input, 0 output, 0 cache read, 0 cache write\\n'\n`;
  const NOLOGIN_FACTS = { loggedIn: false, loginState: { state: 'unknown' } };
  say(COST);
  withFacts(am, NOLOGIN_FACTS);
  const b5 = runs();
  const r5 = await u.refreshViaCliPanel(id), pv5 = u.panelVerdictFor(id);
  ok('§5 ④d R3: the ⟳ door refuses a no-login row by the loop\'s own predicate (unprobeable:no-login) — NO spawn, no parse failure booked on its record',
    r5 === false && runs() === b5 && pv5.code === 'unprobeable' && gateOf(pv5.why.includes('unprobeable:no-login')) && gateOf(/not logged in/.test(pv5.why)) && rowOf().probe === undefined, JSON.stringify({ r5, runs: runs() - b5, why: pv5.why }));
  am.list = realList;
  // ④e THE ROUTE'S LADDER FIRST (acceptance r2): the door's refusal skips only the panel's spawn — the ⟳ route tries its
  // same-account fallback (2.181.0: the machine's own login is the same Anthropic account) BEFORE it refuses by name, as
  // 90c995a3 did for both rows (9d53db09 answered «needs re-login» with no fallback tried). The vendor call is answered
  // IN-PROCESS (https.request stubbed: no socket, no vendor request); HOME is a scratch dir holding a FAKE login.
  {
    const https = require('node:https'); const { EventEmitter } = require('node:events');
    const routes = {}, LOC = {}; // (r3 ④g) the engine's lapsed reader rides app.locals
    usageMod.setupUsage({
      app: { get() { }, post(p, fn) { routes[p] = fn; }, put() { }, delete() { }, use() { }, locals: LOC },
      accounts: am, hosts: null, usageHistory: null, activeSessions: new Map(),
      serverSetting: () => undefined, ensureDir: (d) => fs.mkdirSync(d, { recursive: true }),
      USAGE_CACHE_FILE: path.join(dataDir, 'usage-cache.json'), USAGE_CACHE_DIR: cacheDir,
      CODEX_SESSIONS_DIR: path.join(root, 'codex-sessions'), META_DIR: path.join(dataDir, 'session-meta'),
      AVAILABLE_MODELS: [], BUFFERS_DIR: path.join(dataDir, 'session-buffers'),
      probeUsageForAccountKey: async () => false, onMemberReadingFresh: () => ({}), CLAUDE_CMD: bin,
    });
    const EMAIL = 'fold' + '@example.invalid'; // built at runtime: no address-shaped literal in the tree
    const GTOK = ['sk', 'ant', 'oat01'].join('-') + '-GLOBAL-fake-login'; // the machine login's FAKE token, built at runtime — in the CLI's own shape (acceptance r4: an sk-ant-oat01- access token beside its sk-ant-ort01- refresh token is a LOGIN)
    const home = mkd(`vs-probelog-home-${process.pid}-`); fs.mkdirSync(path.join(home, '.claude'), { recursive: true });
    const globalLogin = (on) => { const f = path.join(home, '.claude', '.credentials.json'); if (on) fs.writeFileSync(f, JSON.stringify({ claudeAiOauth: { accessToken: GTOK, refreshToken: ['sk', 'ant', 'ort01'].join('-') + '-GLOBAL-fake-refresh', expiresAt: Date.now() + 36e5 } })); else fs.rmSync(f, { force: true }); };
    fs.writeFileSync(path.join(home, '.claude.json'), JSON.stringify({ oauthAccount: { emailAddress: EMAIL } }));
    const calls = [], realReq = https.request, realHome = process.env.HOME;
    https.request = (url, opts, cb) => {
      calls.push({ url: String(url), bearer: String((opts && opts.headers && opts.headers.authorization) || '').replace(/^Bearer /, '') });
      const res = new EventEmitter(); res.statusCode = 200; res.headers = {};
      const req = new EventEmitter(); req.setTimeout = () => req; req.destroy = () => { };
      req.end = () => setImmediate(() => { cb(res); res.emit('data', JSON.stringify({ five_hour: { utilization: 12, resets_at: new Date(Date.now() + 3 * 3600e3).toISOString() }, seven_day: { utilization: 40, resets_at: new Date(Date.now() + 3 * 86400e3).toISOString() } })); res.emit('end'); });
      return req;
    };
    process.env.HOME = home;
    const call = (account) => new Promise((resolve) => routes['/api/usage/refresh']({ body: { account }, headers: {} }, { status() { return this; }, json: (j) => resolve(j) }));
    try {
      // the folder-token row (our token written in its folder, a measured CLI), the same account as the machine's login
      say(`printf 'You are currently using your subscription to power your Claude Code usage\\n'\n`);
      const idF = am.createSubscription({ name: 'Fold One' }).id; // no login file of its own: only the fallback can serve it
      const realL0 = am.list.bind(am);
      am.list = () => { const l = realL0(); l.accounts = l.accounts.map((r) => { if (r.id !== idF) return r; const x = { ...r, ...PROBEABLE_FACTS, email: EMAIL }; x.probeEligibility = probeEligibility(x); return x; }); return l; };
      globalLogin(true);
      const b = runs(); const j1 = await call(idF);
      am.list = realL0;
      ok('§5 ④e (acceptance r2): ⟳ on a folder-token member that is the SAME account as the machine\'s login is REFRESHED through the route\'s same-account fallback — the ladder first, no panel spawn, the machine login\'s token (a stubbed fetch, in-process)',
        gateOf(j1) && j1.success === true && runs() === b && calls.length >= 1 && calls[0].bearer === GTOK && verdictOf(/\/api\/oauth\/usage$/.test(calls[0].url)), JSON.stringify({ j1, calls: calls.length, spawns: runs() - b }));
      // nothing serves it: refused BY NAME, the row's own remedy — a folder-token row is never told to re-login
      const id2 = am.createSubscription({ name: 'Fold Two' }).id, id3 = am.createSubscription({ name: 'Bare Three' }).id;
      globalLogin(false);
      const realL = am.list.bind(am);
      am.list = () => { const l = realL(); l.accounts = l.accounts.map((r) => { const f = r.id === id2 ? { ...PROBEABLE_FACTS, email: 'other' + '@example.invalid' } : r.id === id3 ? NOLOGIN_FACTS : null; if (!f) return r; const x = { ...r, ...f }; x.probeEligibility = probeEligibility(x); return x; }); return l; };
      // lane account-reset-door r2: ⟳'s answer is the POOL's cause where its door is not the row's — this world stubs the row
      // only, so the pool is handed the fact the row states: a measured CLI with its token in the folder is placeable (no wall)
      const realW2 = am.placeWallOf.bind(am); am.placeWallOf = (k) => (k === id2 ? null : realW2(k));
      const n0 = calls.length, b2 = runs();
      const j2 = await call(id2), j3 = await call(id3);
      ok('§5 ④e: …with no fallback token, the folder-token row is refused BY NAME — «not refreshed — not probed (unprobeable:oat-folder-no-panel …)», never «re-login», no loginNeeded',
        gateOf(j2) && !j2.success && gateOf(/^not refreshed — not probed \(unprobeable:oat-folder-no-panel: /.test(j2.error)) && !/re-login/.test(j2.error) && !j2.loginNeeded, JSON.stringify(j2));
      ok('§5 ④e: …and the empty folder (no login) is refused by name with loginNeeded — «needs re-login to refresh usage — not probed (unprobeable:no-login …)»; neither spawned the panel nor made a fetch',
        gateOf(j3) && j3.loginNeeded === true && gateOf(/^needs re-login to refresh usage — not probed \(unprobeable:no-login: /.test(j3.error)) && runs() === b2 && calls.length === n0, JSON.stringify({ j3, fetches: calls.length - n0 }));
      // ── acceptance r3 ──
      // ④f THE ⟳ DOOR IS HUMAN-GATED (§ban-safety, claim 1 F1): an agent's session / job bearer is refused 403 human_only
      // BEFORE anything is read — b552c972 (and master) answered 200 and made the ladder's vendor requests
      const callAs = (account, auth) => new Promise((resolve) => { let st = 200; routes['/api/usage/refresh']({ body: { account }, headers: { authorization: auth } }, { status(c) { st = c; return this; }, json: (j) => resolve({ st, ...j }) }); });
      globalLogin(true);
      const n4 = calls.length, b4 = runs();
      const jv = await callAs(idF, 'Bearer ' + ['vsst', 'fakeagent0000'].join('_')), jj = await callAs(idF, 'Bearer ' + ['jbt', 'fakejob00000'].join('_'));
      ok('§5 ④f (acceptance r3): ⟳ with an agent\'s vsst_ / jbt_ bearer ⇒ 403 human_only, the bearer never echoed — 0 vendor requests, 0 panel spawns (b552c972: 200 + 2 requests through the ladder)',
        jv.st === 403 && jv.code === 'human_only' && jj.st === 403 && jj.code === 'human_only' && calls.length === n4 && runs() === b4 && !JSON.stringify([jv, jj]).includes('fakeagent'), JSON.stringify({ jv, jj, fetches: calls.length - n4 }));
      globalLogin(false);
      // ④g A REFUSAL BY NAME BEFORE THE LAPSED SENTENCE (confirmed 1): a lapsed row the door refused asked nothing — it is
      // told what was refused and its remedy; «the subscription still does not answer» only when a panel RAN
      LOC.memberServeLapsed = (k) => k === id2 || k === id3;
      const j2l = await call(id2), j3l = await call(id3);
      LOC.memberServeLapsed = undefined;
      ok('§5 ④g (acceptance r3): ⟳ on a LAPSED row the door refused ⇒ the refusal by name with its remedy (the empty folder: «needs re-login …», loginNeeded; the folder token: «not refreshed — not probed …») — never «the subscription still does not answer» (b552c972: that, with no loginNeeded, 0 panels)',
        j3l.loginNeeded === true && gateOf(/^needs re-login to refresh usage — not probed \(unprobeable:no-login: /.test(j3l.error)) && !j3l.lapsed && gateOf(/^not refreshed — not probed \(unprobeable:oat-folder-no-panel: /.test(j2l.error)) && !j2l.lapsed && !j2l.loginNeeded, JSON.stringify({ j2l, j3l }));
      // ④h ONE FACT, ONE SENTENCE (F2): a token the LOCKED vault keeps is told as the roster and the gather tell it
      const id4 = am.createSubscription({ name: 'Locked Four' }).id;
      const realL4 = am.list.bind(am);
      am.list = () => { const l = realL4(); l.accounts = l.accounts.map((r) => { if (r.id !== id4) return r; const x = { ...r, oat: true, loginState: OAT_LS, oatScopes: SCOPES, oatCli: { cli: '2.1.306', measured: true }, oatFile: { state: 'refused', reason: 'key-unreadable', cli: '2.1.306', code: 'vault_locked' } }; x.probeEligibility = probeEligibility(x); return x; }); return l; };
      // lane account-reset-door: ⟳ says the POOL's own cause (accounts.placeWallOf — both read the sweep's facts in the hub); this
      // world stubs the row only, so the pool is handed the same fact the row states
      const realW4 = am.placeWallOf.bind(am); am.placeWallOf = (k) => (k === id4 ? { code: 'vault-locked' } : realW4(k));
      const j4 = await call(id4);
      am.list = realL4; am.placeWallOf = realW4;
      ok('§5 ④h (acceptance r3): ⟳ on a member whose token the LOCKED vault keeps ⇒ «not refreshed — the vault is locked — … (Unlock… …; For you names what is waiting on it)», no loginNeeded, never «re-login» — the roster\'s own sentence (b552c972: «needs re-login …»)',
        gateOf(/^not refreshed — the vault is locked — /.test(j4.error)) && gateOf(/Unlock…/.test(j4.error)) && !/re-login/.test(j4.error) && !j4.loginNeeded, JSON.stringify(j4));
      // ④i THE USAGE BEARER LAW (F4): an oat-shaped token planted in a member's folder WITHOUT our mark is never a Bearer —
      // refused by name, 0 vendor requests (b552c972 sent it to /api/oauth/usage and /roles)
      const id5 = am.createSubscription({ name: 'Planted Five' }).id;
      const PLANTED = ['sk', '-ant-oat01-'].join('') + 'PLANTEDfake_' + 'q7'.repeat(24);
      fs.writeFileSync(path.join(am.subDir(id5), '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: PLANTED, expiresAt: Date.now() + 300 * 86400e3, subscriptionType: 'max' } }), { mode: 0o600 });
      const n5 = calls.length;
      const j5 = await call(id5);
      ok('§5 ④i (acceptance r3): an oat-shaped token in the folder without our mark ⇒ never sent as a usage bearer — «not refreshed — the account\'s folder holds a long-lived token …», 0 vendor requests, usageToken() null',
        gateOf(/^not refreshed — the account's folder holds a long-lived token, and a long-lived token is never sent as a usage bearer/.test(j5.error)) && calls.length === n5 && !calls.some((c) => c.bearer === PLANTED) && am.usageToken(id5) === null && am.usageTokenRefusal(id5) === 'long-lived', JSON.stringify({ j5, fetches: calls.length - n5 }));
    } finally { https.request = realReq; process.env.HOME = realHome; am.list = realList; }
  }
  // ④j B-5e0d: THE HOST RUNGS FOLLOW THE USAGE BEARER LAW (kb-design-lessons §9) — ⟳ for a paired machine's own login and for an
  // account the machine HOLDS: the device leg fails (an older daemon: no quota-refresh), the REAL token peeks (HostManager's
  // readRemoteOAuth / readRemoteSubOAuth over a stand-in shell answering a made-up login file) — a long-lived token there is
  // refused BY NAME and nothing is sent; the CLI's own login (a refresh token beside it) is the one Bearer. The vendor is
  // answered IN-PROCESS (https.request stubbed: no socket, no vendor request).
  {
    const https = require('node:https'); const { EventEmitter } = require('node:events');
    const HSRC = fs.readFileSync(path.join(REPO, 'src/hosts.js'), 'utf8');
    const M = mutantCopies('probelog-hosts', REPO);
    const LONG = ['sk', '-ant-oat01-'].join('') + 'HOSTLONGfake_' + 'h5'.repeat(20);
    const LOGIN = ['sk', 'ant', 'oat01'].join('-') + '-HOSTLOGIN-fake', LOGIN_REF = ['sk', 'ant', 'ort01'].join('-') + '-HOSTLOGIN-fake-ref';
    const credsOf = (o) => JSON.stringify({ claudeAiOauth: { expiresAt: Date.now() + 3600e3, subscriptionType: 'max', ...o } });
    const world = (HM, tag, device = null, { shell = null, UM = usageMod } = {}) => {   // ④k: `shell` answers a script of its own; `UM` a usage module
      let file = ''; const looks = [];
      const proto = HM.HostManager.prototype;
      const hosts = { get: (id) => ({ id, name: 'Box ' + tag }), list: () => [{ id: 'box-' + tag, name: 'Box ' + tag }], device: async () => { if (device) return device; throw new Error('daemon lacks quota-refresh (capabilities gate)'); }, _hostShell: async (h, script) => { looks.push(String(script)); return shell ? shell(String(script), file) : file; } };
      hosts.readRemoteOAuth = proto.readRemoteOAuth.bind(hosts); hosts.readRemoteSubOAuth = proto.readRemoteSubOAuth.bind(hosts); if (proto.readRemotePassiveUsage) hosts.readRemotePassiveUsage = proto.readRemotePassiveUsage.bind(hosts);
      const routes = {};
      UM.setupUsage({
        app: { get(p, fn) { routes['GET ' + p] = fn; }, post(p, fn) { routes[p] = fn; }, put() { }, delete() { }, use() { }, locals: {} },
        accounts: am, hosts, usageHistory: null, activeSessions: new Map(),
        serverSetting: () => undefined, ensureDir: (d) => fs.mkdirSync(d, { recursive: true }),
        USAGE_CACHE_FILE: path.join(dataDir, 'usage-cache.json'), USAGE_CACHE_DIR: cacheDir,
        CODEX_SESSIONS_DIR: path.join(root, 'codex-sessions'), META_DIR: path.join(dataDir, 'session-meta'),
        AVAILABLE_MODELS: [], BUFFERS_DIR: path.join(dataDir, 'session-buffers'),
        probeUsageForAccountKey: async () => false, onMemberReadingFresh: () => ({}), CLAUDE_CMD: bin,
      });
      const call = (body) => new Promise((resolve) => routes['/api/usage/refresh']({ body, headers: {} }, { status() { return this; }, json: (j) => resolve(j) }));
      const view = () => new Promise((resolve) => routes['GET /api/usage']({ query: {}, headers: {} }, { status() { return this; }, set() { return this; }, setHeader() { }, json: (j) => resolve(j) }));   // ④k: the popup's map
      return { setFile: (t) => { file = t; }, call, looks, view };
    };
    const held = am.createSubscription({ name: 'Held Six' }).id;
    const calls = [], realReq = https.request;
    https.request = (url, opts, cb) => {
      calls.push({ url: String(url), bearer: String((opts && opts.headers && opts.headers.authorization) || '').replace(/^Bearer /, '') });
      const res = new EventEmitter(); res.statusCode = 200; res.headers = {};
      const req = new EventEmitter(); req.setTimeout = () => req; req.destroy = () => { };
      req.end = () => setImmediate(() => { cb(res); res.emit('data', JSON.stringify({ five_hour: { utilization: 12, resets_at: new Date(Date.now() + 3 * 3600e3).toISOString() }, seven_day: { utilization: 40, resets_at: new Date(Date.now() + 3 * 86400e3).toISOString() } })); res.emit('end'); });
      return req;
    };
    try {
      const HMreal = require(path.join(REPO, 'src/hosts.js'));
      const w = world(HMreal, 'one');
      w.setFile(credsOf({ accessToken: LONG }));
      const n0 = calls.length;
      const jm = await w.call({ host: 'box-one' }), jh = await w.call({ host: 'box-one', account: held });
      ok('§5 ④j B-5e0d: ⟳ on a paired machine whose login file (the machine\'s own, and the account it holds) carries a LONG-LIVED token ⇒ refused BY NAME — «not refreshed — … holds a long-lived token, never sent as a usage bearer …» — 0 vendor requests (the token peek handed it to the usage read)',
        gateOf(/^not refreshed — the host's login holds a long-lived token, never sent as a usage bearer/.test(String(jm.error))) && gateOf(/^not refreshed — the account's folder on the host holds a long-lived token/.test(String(jh.error))) && calls.length === n0, JSON.stringify({ jm, jh, sent: calls.length - n0 }));
      const w2 = world(HMreal, 'two');
      w2.setFile(credsOf({ accessToken: LOGIN, refreshToken: LOGIN_REF }));
      const n1 = calls.length;
      const jg = await w2.call({ host: 'box-two', account: held });
      ok('§5 ④j B-5e0d: …the CLI\'s own login (a refresh token beside it) is read as before — the one Bearer, the refresh token never sent',
        gateOf(jg) && jg.success === true && calls.length > n1 && verdictOf(calls.slice(n1).every((c) => c.bearer === LOGIN)), JSON.stringify({ jg, bearers: calls.slice(n1).map((c) => c.bearer.slice(0, 12)) }));
      const blind = M.load('src/hosts.js', anchored(HSRC, "  if (!usageBearerOk(o)) throw usageBearerRefusal(whose);", "  if (false) throw usageBearerRefusal(whose);", 'B-5e0d: the host rungs without the bearer law'), 'hosts-blind');
      const w3 = world(blind, 'three');
      w3.setFile(credsOf({ accessToken: LONG }));
      const n2 = calls.length;
      await w3.call({ host: 'box-three' });
      ok('RED control: the host rung without the law hands the long-lived token to the usage read — it is the Bearer of a vendor request (the parent)', verdictOf(calls.slice(n2).some((c) => c.bearer === LONG)), JSON.stringify({ sent: calls.length - n2 }));
      // the device leg (the first rung): an agent OLDER than the law (its hello lacks 'quota-refresh-bearer-law') would send the
      // long-lived token itself — the REAL agent client (src/agentd/client.js DeviceManager.quotaRefresh over a stand-in
      // connection) runs the route's lawFirst (the hub's own peek) before asking it: refused by name, the agent never asked; an
      // agent WITH the law is asked directly (it refuses on its own and returns its passive cache)
      const CSRC = fs.readFileSync(path.join(REPO, 'src/agentd/client.js'), 'utf8');
      const agentOf = (CL, caps, asked) => { const dm = Object.create(CL.DeviceManager.prototype); dm.connect = async () => ({ info: { capabilities: caps } }); dm._request = async (m) => { asked.push(m.op); return { usage: null, roles: null, passive: {} }; }; return dm; };
      const viaAgent = async (CL, caps, tag) => {
        const asked = [], wa = world(HMreal, tag, agentOf(CL, caps, asked));
        wa.setFile(credsOf({ accessToken: LONG }));
        const n = calls.length, j = await wa.call({ host: 'box-' + tag });
        return { asked: asked.length, error: String(j.error || ''), sent: calls.length - n };
      };
      const CLreal = require(path.join(REPO, 'src/agentd/client.js'));
      const older = await viaAgent(CLreal, ['quota-refresh'], 'older'), lawful = await viaAgent(CLreal, ['quota-refresh', 'quota-refresh-bearer-law'], 'lawful');
      ok('§5 ④j B-5e0d: an agent OLDER than the law is never asked — the hub\'s own peek refuses the long-lived token by name first; an agent WITH the law is asked (it makes no vendor request itself); 0 requests either way',
        older.asked === 0 && gateOf(/^not refreshed — the host's login holds a long-lived token/.test(older.error)) && older.sent === 0 && lawful.asked === 1 && gateOf(/long-lived token/.test(lawful.error)) && lawful.sent === 0, JSON.stringify({ older, lawful }));
      const blindAgent = M.load('src/agentd/client.js', anchored(CSRC, "    if (!conn.info.capabilities.includes('quota-refresh-bearer-law') && typeof lawFirst === 'function') await lawFirst();\n", '', 'B-5e0d: an older agent asked without the law'), 'client-blind');
      const olderR = await viaAgent(blindAgent, ['quota-refresh'], 'older-red');
      ok('RED control: without the client\'s gate an older agent IS asked — it would send the long-lived token as the Bearer itself', olderR.asked === 1, JSON.stringify(olderR));
      // ④k B-5e0d's SMALLS (主开发's record of the line, 19:21Z): (3) a login both EXPIRED and without its refresh token is «no valid
      // login», never «long-lived»; (2) an agent WITH the law answers by its OWN REASON (`refused` in its reply: 'long-lived' /
      // 'no-valid-login') — the page's words come from it, with NO look through the shell; (1) an agent OLDER than the law, refused
      // by the hub's first look, keeps the person's PASSIVE reading: the same cache files read through the shell (the REAL peek
      // script, run by sh over a made-up home: file reads only), merged as the agent's reply is merged
      const NOVALID_G = /^no currently-valid login token on the host/, NOVALID_H = /^no currently-valid login for this account on the host/;
      const USRC0 = fs.readFileSync(path.join(REPO, 'src/usage-routes.js'), 'utf8');
      {
        const w = world(HMreal, 'k3');
        w.setFile(credsOf({ accessToken: LONG, expiresAt: Date.now() - 1000 }));   // expired AND no refresh token beside it
        const n = calls.length, jg = await w.call({ host: 'box-k3' }), jh = await w.call({ host: 'box-k3', account: held });
        ok('§5 ④k B-5e0d small 3: a login both EXPIRED and without its refresh token says «no valid login» (the machine\'s own, and the account it holds) — never «long-lived»; 0 vendor requests',
          gateOf(NOVALID_G.test(String(jg.error))) && gateOf(NOVALID_H.test(String(jh.error))) && calls.length === n, JSON.stringify({ jg, jh, sent: calls.length - n }));
        const order = M.load('src/hosts.js', anchored(HSRC, "  if (o.expiresAt && o.expiresAt <= Date.now() + 60000) return null;\n  if (!usageBearerOk(o)) throw usageBearerRefusal(whose);\n  return o.accessToken;\n", "  if (!usageBearerOk(o)) throw usageBearerRefusal(whose);\n  return !o.expiresAt || o.expiresAt > Date.now() + 60000 ? o.accessToken : null;\n", 'B-5e0d small 3: the law asked before the expiry (the recorded order)'), 'hosts-order');
        const wr = world(order, 'k3r');
        wr.setFile(credsOf({ accessToken: LONG, expiresAt: Date.now() - 1000 }));
        const jr = await wr.call({ host: 'box-k3r' });
        ok('RED control: the law asked before the expiry (the recorded order) names the expired login «long-lived»', verdictOf(/long-lived token/.test(String(jr.error))), JSON.stringify(jr));
      }
      // the agent's answer as the REAL client takes it: an error reply REJECTS through the client's own replyError (`_request`)
      const agentSays = (CL, caps, reply, asked) => { const dm = Object.create(CL.DeviceManager.prototype); dm.connect = async () => ({ info: { capabilities: caps } }); dm._request = async (m) => { asked.push(m.op); const a = JSON.parse(JSON.stringify(reply)); if (a.error) throw CL.replyError(a); return a; }; return dm; };
      const LAW = ['quota-refresh', 'quota-refresh-bearer-law'];
      const reasoned = async (CL, reply, tag, account = null) => {
        const asked = [], w = world(HMreal, tag, agentSays(CL, LAW, reply, asked));
        w.setFile(credsOf({ accessToken: LONG }));
        const n = calls.length, j = await w.call(account ? { host: 'box-' + tag, account } : { host: 'box-' + tag });
        return { asked: asked.length, error: String(j.error || ''), looks: w.looks.length, sent: calls.length - n };
      };
      {
        const LONGR = { usage: null, roles: null, passive: {}, refused: 'long-lived' }, NOVR = { error: 'no valid token (expired tokens are never refreshed here)', refused: 'no-valid-login' };
        const a = await reasoned(CLreal, LONGR, 'k2a'), b = await reasoned(CLreal, LONGR, 'k2b', held), c = await reasoned(CLreal, NOVR, 'k2c'), d = await reasoned(CLreal, NOVR, 'k2d', held);
        ok('§5 ④k B-5e0d small 2: an agent WITH the law answers by its OWN reason — «long-lived» (its reply\'s `refused`) and «no valid login» (its error\'s) are the page\'s words for the machine\'s login and the account it holds, with NO look through the shell; 0 vendor requests',
          gateOf([a, b, c, d].every((x) => x.asked === 1 && x.looks === 0 && x.sent === 0)) && gateOf(/^not refreshed — the host's login holds a long-lived token/.test(a.error)) && gateOf(/^not refreshed — the account's folder on the host holds a long-lived token/.test(b.error)) && gateOf(NOVALID_G.test(c.error)) && verdictOf(NOVALID_H.test(d.error)), JSON.stringify({ a, b, c, d }));
        const deaf = M.load('src/agentd/client.js', anchored(CSRC, "const quotaReasonOf = (x) => (x && (x.refused === 'long-lived' || x.refused === 'no-valid-login') ? x.refused : null);", 'const quotaReasonOf = () => null;', 'B-5e0d small 2: the reason left behind'), 'client-deaf');
        const cr = await reasoned(deaf, NOVR, 'k2r'), crl = await reasoned(deaf, LONGR, 'k2rl');
        ok('RED control: the client that leaves the agent\'s reason behind sends the page to a look through the shell (the no-login error and the long-lived reply alike)', cr.looks >= 1 && crl.looks >= 1, JSON.stringify({ cr, crl }));
        const dropped = M.load('src/agentd/client.js', anchored(CSRC, ", typeof m.refused === 'string' ? { refused: m.refused } : {});", ');', 'B-5e0d small 2: the error reply\'s reason dropped (the read\'s must)'), 'client-dropped');
        const cd = await reasoned(dropped, NOVR, 'k2rd');
        ok('RED control: an error reply whose reason the client\'s rejection drops (528c09615\'s shape — the read\'s must) sends the no-login page to a look through the shell', cd.looks >= 1, JSON.stringify(cd));
        // the stand-in above rejects through the client's replyError: the REAL `_request` must too (the real op + client run in the
        // heavy test-device-secret-quota) — its one rejection line, pinned; RED: the inline builder before this commit
        const rejectsThrough = (src) => src.includes('        return m.error ? reject(replyError(m)) : resolve(m);');
        ok('§5 ④k B-5e0d small 2: the client\'s `_request` rejects an error reply through replyError (the reason kept)', verdictOf(rejectsThrough(CSRC)));
        ok('RED control: the inline rejection (566b9aab8\'s line, no reason kept) is red', !rejectsThrough(anchored(CSRC, '        return m.error ? reject(replyError(m)) : resolve(m);', "        return m.error ? reject(Object.assign(new Error(m.error), m.linkLost ? { code: 'link_lost' } : {})) : resolve(m);", 'B-5e0d: the inline rejection')));
      }
      {
        // the hub's own first look THREW (an older agent asked after it; the host's shell unreachable): never made twice — ONE look
        // at the login file, the words «isn't responding», on both roads; RED: `_deviceSaid` without the first-look rule looks again
        const unreach = (UM, tag) => {
          const asked = [], w = world(HMreal, tag, agentSays(CLreal, ['quota-refresh'], { usage: null, roles: null, passive: {} }, asked), { UM, shell: (script, file) => { if (script.includes('.credentials.json')) throw new Error('ssh: connect to host timed out'); return file; } });
          return { w, asked };
        };
        const once = async (UM, tag, account) => {
          const { w, asked } = unreach(UM, tag);
          const j = await w.call(account ? { host: 'box-' + tag, account } : { host: 'box-' + tag });
          return { asked: asked.length, error: String(j.error || ''), credLooks: w.looks.filter((x) => x.includes('.credentials.json')).length };
        };
        const g = await once(usageMod, 'k4g'), h = await once(usageMod, 'k4h', held);
        ok('§5 ④k B-5e0d: a first look of the hub\'s own that THREW (the host unreachable, an older agent) is never made twice — ONE look at the login file, «isn\'t responding», the agent never asked (the machine\'s login and the account it holds)',
          verdictOf([g, h].every((x) => x.asked === 0 && x.credLooks === 1 && /isn’t responding/.test(x.error))), JSON.stringify({ g, h }));
        const twice = M.load('src/usage-routes.js', anchored(USRC0, "  if (e && (e.code === 'long-lived' || e.firstLook)) return Promise.reject(e);", "  if (e && e.code === 'long-lived') return Promise.reject(e);", 'B-5e0d: the first look made twice'), 'routes-twice');
        const gr = await once(twice, 'k4r');
        ok('RED control: without the first-look rule the unreachable host is looked at twice (two 10 s waits)', gr.credLooks === 2, JSON.stringify(gr));
      }
      {
        const pHome = mkd(`vs-probelog-passive-${process.pid}-`), pDir = path.join(pHome, '.vibespace', 'usage-cache');
        fs.mkdirSync(pDir, { recursive: true });
        const S = Math.floor(Date.now() / 1000), PAT = Date.now() - 90e3;
        const reading = { fetchedAt: PAT, source: 'statusline', fiveHour: { utilization: 0.27, status: 'allowed', resetsAt: S + 2 * 3600, asOf: PAT }, sevenDay: { utilization: 0.08, status: 'allowed', resetsAt: S + 3 * 86400, asOf: PAT } };
        fs.writeFileSync(path.join(pDir, '__global__.json'), JSON.stringify(reading, null, 2));   // a reading spread over lines, as a hook may write it
        fs.writeFileSync(path.join(pDir, '__models__claude.json'), JSON.stringify({ fetchedAt: PAT, models: [] }));   // never a reading
        const { execFileSync } = require('node:child_process');   // the peek's script run by a real sh (a made-up home; file reads only)
        const USRC = fs.readFileSync(path.join(REPO, 'src/usage-routes.js'), 'utf8');
        const realShell = (script, file) => (script.includes('usage-cache') ? execFileSync('sh', ['-c', script], { env: { HOME: pHome, PATH: '/usr/bin:/bin' }, encoding: 'utf8' }) : file);
        const olderPassive = async (UM, tag) => {
          const asked = [], w = world(HMreal, tag, agentSays(CLreal, ['quota-refresh'], { usage: null, roles: null, passive: {} }, asked), { shell: realShell, UM });
          w.setFile(credsOf({ accessToken: LONG }));
          const f = path.join(cacheDir, `host-box-${tag}.json`), had = fs.existsSync(f);
          const n = calls.length, j = await w.call({ host: 'box-' + tag });
          let got = null; try { got = JSON.parse(fs.readFileSync(f, 'utf8')); } catch { got = null; }
          const pop = await w.view().then((v) => ((v && v.hosts) || {})['box-' + tag] || null, (e) => ({ viewThrew: String((e && e.message) || e) }));   // the ⟳ popup's map (no restart)
          return { asked: asked.length, error: String(j.error || ''), sent: calls.length - n, had, got, popup: !!(pop && pop.fiveHour && pop.fiveHour.utilization === 0.27), viewThrew: (pop && pop.viewThrew) || null, peeks: w.looks.filter((x) => x.includes('usage-cache')).length, credLooks: w.looks.filter((x) => x.includes('.credentials.json')).length };
        };
        const o = await olderPassive(usageMod, 'k1');
        ok('§5 ④k B-5e0d small 1: an agent OLDER than the law, refused by the hub\'s first look (never asked), keeps the person\'s PASSIVE reading — the cache read through the shell (one peek, file reads only) is merged as the agent\'s reply is (the machine\'s own bucket, «remote-statusline») and the ⟳ popup shows it at once, the refusal still by name, ONE look at the login file, 0 vendor requests',
          o.asked === 0 && o.sent === 0 && gateOf(/^not refreshed — the host's login holds a long-lived token/.test(o.error)) && !o.had && !!o.got && o.got.source === 'remote-statusline' && gateOf(o.got.fiveHour) && o.got.fiveHour.utilization === 0.27 && gateOf(o.popup) && o.peeks === 1 && o.credLooks === 1, JSON.stringify({ ...o, got: o.got && { source: o.got.source, fiveHour: o.got.fiveHour } }));
        const lost = M.load('src/usage-routes.js', anchored(USRC, "return { ...(await hosts.readRemotePassiveUsage(hid, { by: pressOfReq(req) }).catch(() => null)), refused: 'long-lived' };", "return { passive: null, refused: 'long-lived' };", 'B-5e0d small 1: the older agent\'s reading lost'), 'routes-lost');
        const or = await olderPassive(lost, 'k1r');
        ok('RED control: without the shell\'s passive read the older agent\'s refusal leaves the person no reading (the recorded line)', or.asked === 0 && !or.got && or.peeks === 0, JSON.stringify({ ...or, got: !!or.got }));
        const stale = M.load('src/usage-routes.js', anchored(USRC, "            if (kept) { if (k === '__global__') _hostUsage[hid] = kept; else _hostAcctUsage[hid + ':' + k] = heldSource(kept); }\n", '', 'B-5e0d: the popup not told of a merged reading'), 'routes-stale');
        const os2 = await olderPassive(stale, 'k1s');
        ok('RED control: a merged reading the popup is not told of shows only after a restart (the file has it, the popup\'s map not)', !!os2.got && !os2.popup, JSON.stringify({ got: !!os2.got, popup: os2.popup }));
        // B-168d: that machine's file holds windows heard at DIFFERENT times (its tool stamps each when it was heard) and the hub's own row has a
        // week heard between them: the five hours go over the hub's, the older week does not, and each keeps its time
        const OLD = PAT - 2 * 3600e3, MID = PAT - 3600e3, week = (u, at) => ({ utilization: u, status: 'allowed', resetsAt: S + 3 * 86400, asOf: at });
        const mixed = async (UM, tag) => {
          fs.writeFileSync(path.join(pDir, '__global__.json'), JSON.stringify({ ...reading, sevenDay: week(0.08, OLD), scopedFetchedAt: OLD, scopedWeekly: [{ name: 'Made', utilization: 0.33, status: 'allowed', resetsAt: S + 3 * 86400 }] }));
          fs.writeFileSync(path.join(cacheDir, `host-box-${tag}.json`), JSON.stringify({ fetchedAt: MID, source: 'remote-statusline', fiveHour: { utilization: 0.2, status: 'allowed', resetsAt: S + 2 * 3600, asOf: MID }, sevenDay: week(0.12, MID), scopedWeekly: [] }));
          const { got } = await olderPassive(UM, tag), at = (b) => (b ? `${Math.round(b.utilization * 100)}@${Math.round(((b.measuredAt || b.asOf || 0) - PAT) / 60e3)}` : '-');
          return got ? `${at(got.fiveHour)} ${at(got.sevenDay)} ${(got.scopedWeekly || []).map(at).join(' ')} | ${Math.round((got.fetchedAt - PAT) / 60e3)}` : 'none';
        };
        const mx = await mixed(usageMod, 'k1m');
        ok('§5 ④k B-168d: a paired machine\'s file with windows heard at different times — each goes over the hub\'s row only where it is newer, with its own time (the five hours in, the older week not, the model\'s cap with the file\'s stamp of the caps)', mx === '27@0 12@-60 33@-120 | 0', mx);
        // that machine says «no 5h limit»: the hub's older five hours go, and are not told again as heard now
        const gone = async (UM, tag) => {
          fs.writeFileSync(path.join(pDir, '__global__.json'), JSON.stringify({ fetchedAt: PAT, source: 'passive', fiveHourAbsent: PAT, sevenDay: week(0.08, PAT), scopedWeekly: [] }));
          fs.writeFileSync(path.join(cacheDir, `host-box-${tag}.json`), JSON.stringify({ fetchedAt: MID, source: 'remote-statusline', fiveHour: { utilization: 0.88, status: 'allowed', resetsAt: S + 2 * 3600, asOf: MID }, sevenDay: week(0.07, MID), scopedWeekly: [] }));
          const { got } = await olderPassive(UM, tag); return got ? `${got.fiveHour ? Math.round(got.fiveHour.utilization * 100) : '-'} ${got.fiveHourAbsent ? 'no 5h limit' : 'said nothing'}` : 'none';
        };
        const told = M.load('src/usage-routes.js', anchored(USRC, 'if (!j[w] || heardAt(j[w]) !== at) delete merged[w];', 'if (j[w] && heardAt(j[w]) !== at) delete merged[w];', 'B-168d: a window the file does not state told again'), 'routes-told-again');
        const [none, again] = [await gone(usageMod, 'k1o'), await gone(told, 'k1p')];
        ok('§5 ④k B-168d: a paired machine\'s «no 5h limit» reaches the hub\'s row that still holds older five hours', none === '- no 5h limit', none);
        ok('RED control: the hub\'s own older window written back as heard now undoes it (the release)', again === '88 said nothing', again);
        const oneWrite = M.load('src/usage-routes.js', anchored(USRC, 'ownAt = (b) => quotaModel.bucketInstant(b, { scopedAt: caps.includes(b) ? j.scopedFetchedAt : null, fileAt: j.fetchedAt });', 'ownAt = () => j.fetchedAt;', 'B-168d: one write at the file\'s own time'), 'routes-one-write');
        const mr = await mixed(oneWrite, 'k1n');
        ok('RED control: the whole file written at its own time (the release) puts the older week over the newer one, as new', mr.includes(' 8@0 '), mr);
        // a file of many times (a damaged one): at most eight writes of the hub's row, a window over that never dated later than it was heard
        const many = async (UM, tag) => {
          fs.writeFileSync(path.join(pDir, '__global__.json'), JSON.stringify({ fetchedAt: PAT, source: 'passive', sevenDay: week(0.08, PAT), scopedWeekly: Array.from({ length: 11 }, (_, i) => ({ name: `Made ${i}`, ...week(0.3, PAT - (12 - i) * 60e3) })) }));
          const { got } = await olderPassive(UM, tag); return ((got && got.scopedWeekly) || []).map((b) => Math.round(((b.measuredAt || b.asOf || 0) - PAT) / 60e3)).sort((x, y) => x - y).join(' ');
        };
        const unbound = M.load('src/usage-routes.js', anchored(USRC, 'times = [...all.slice(0, 7), ...all.slice(7).slice(-1)];', 'times = all;', 'B-168d: as many writes as the file has times'), 'routes-unbound');
        const [eight, twelve] = [await many(usageMod, 'k1u'), await many(unbound, 'k1v')];
        ok('§5 ④k B-168d: a paired machine\'s file with twelve times is written in eight', eight === '-12 -11 -10 -9 -8 -7 -6 -6 -6 -6 -6', eight);
        ok('RED control: without the bound each time is a write of its own', twelve === '-12 -11 -10 -9 -8 -7 -6 -5 -4 -3 -2', twelve);
        // B-8119: THE MACHINE'S CLOCK RUNS TWO HOURS AHEAD, and its files are stamped by it. PAT = when a figure was heard, by the hub's clock
        const LEAD = 2 * 3600e3, stamped = (at, u5 = 0.27, u7 = 0.08) => ({ fetchedAt: at, source: 'statusline', fiveHour: { utilization: u5, status: 'allowed', resetsAt: S + 2 * 3600, asOf: at }, sevenDay: week(u7, at) });
        // steps: {file} = the machine's own file, {row} = the hub's row, each written before a press; `agent`: its agent's reply brings the files
        // (else its shell, asked for an agent older than the bearer law); `says` = its time comes with them
        const clocked = async (UM, tag, steps, { lead = LEAD, says = true, agent = false } = {}) => {
          const said = [], warn = console.warn, own = path.join(pDir, '__global__.json'), rowF = path.join(cacheDir, `host-box-${tag}.json`), theirs = () => Date.now() + lead;
          const dm = Object.create(CLreal.DeviceManager.prototype);
          dm.connect = async () => ({ info: { capabilities: agent ? LAW : ['quota-refresh'] } });
          dm._request = async () => ({ usage: null, roles: null, refused: 'long-lived', passive: { __global__: JSON.parse(fs.readFileSync(own, 'utf8')) }, ...(says ? { ts: theirs() } : {}) });
          const w = world(HMreal, tag, dm, { UM, shell: (script, file) => realShell(script.replace('$(date +%s 2>/dev/null)', says ? String(Math.floor(theirs() / 1000)) : ''), file) });
          w.setFile(credsOf({ accessToken: LONG }));
          const at = (b) => (b ? `${Math.round(b.utilization * 100)}@${Math.round(((b.measuredAt || b.asOf || 0) - PAT) / 60e3)}` : '-'), rows = [];
          console.warn = (...a) => { said.push(a.join(' ')); };
          try {
            for (const step of steps) {
              if (step.file) fs.writeFileSync(own, JSON.stringify(step.file));
              if (step.row) fs.writeFileSync(rowF, JSON.stringify(step.row));
              await w.call({ host: 'box-' + tag });
              let o = null; try { o = JSON.parse(fs.readFileSync(rowF, 'utf8')); } catch { o = null; }
              rows.push(o ? [o.fiveHour, o.sevenDay, ...(o.scopedWeekly || [])].map(at).join(' ') : 'none');
            }
          } finally { console.warn = warn; fs.rmSync(own, { force: true }); }
          return { rows: rows.join(' | '), said: said.filter((x) => x.includes('dated ahead of this clock')).length };
        };
        const routes = (from, to, why, name) => M.load('src/usage-routes.js', anchored(USRC, from, to, 'B-8119: ' + why), 'routes-' + name), ON = 'quotaModel.onThisClock(raw, { lead, now });';
        // the vendor's own answer, a minute after that machine heard its figure, stands in the hub's row when the row is pressed again
        const AHEAD = [{ file: stamped(PAT + LEAD) }, { row: { ...stamped(PAT + 60e3, 0.41), source: 'on-demand-remote' } }];
        const [byShell, byAgent] = [await clocked(usageMod, 'k5a', AHEAD), await clocked(usageMod, 'k5c', AHEAD, { agent: true })];
        ok('§5 ④k B-8119: a paired machine whose clock runs two hours ahead — its figure stands in the row with the time it was heard by the hub\'s clock (the machine\'s time comes with its files, by its agent and by its shell), and pressing again does not lay it over a reading heard since',
          [byShell, byAgent].every((x) => x.rows === '27@0 8@0 | 41@1 8@1' && x.said === 0), JSON.stringify({ byShell, byAgent }));
        const toNow = routes(ON, 'quotaModel.reclocked(raw, { over: now });', 'a time ahead held to now, the machine\'s lead not taken off', 'held-to-now');
        const heldNow = await clocked(toNow, 'k5b', AHEAD);
        ok('RED control: held to now alone, the same old figure is new at each press and goes over the later reading', /^27@[1-9] 8@[1-9] \| 27@[1-9] 8@[1-9]$/.test(heldNow.rows), JSON.stringify(heldNow));
        const mute = M.load('src/agentd/client.js', anchored(CSRC, 'ts: Number(r.ts) || 0', 'ts: 0', 'B-8119: the agent\'s time left behind'), 'client-no-time');
        const dmM = Object.create(mute.DeviceManager.prototype); dmM.connect = async () => ({ info: { capabilities: LAW } }); dmM._request = async () => ({ usage: null, roles: null, passive: {}, ts: 5 });
        const dmG = Object.create(CLreal.DeviceManager.prototype); dmG.connect = dmM.connect; dmG._request = dmM._request;
        const [tsG, tsM] = [(await dmG.quotaRefresh({ humanGated: true })).ts, (await dmM.quotaRefresh({ humanGated: true })).ts];
        ok('§5 ④k B-8119: the agent\'s client hands its time on with the files; RED: a client that drops it', tsG === 5 && tsM === 0, JSON.stringify({ tsG, tsM }));
        // a figure heard three hours ago by such a clock is dated an hour ago: nothing in it lies ahead of now
        const OLDER = [{ file: stamped(PAT - 3 * 3600e3 + LEAD) }], older = await clocked(usageMod, 'k5d', OLDER);
        ok('§5 ④k B-8119: a file whose time does not lie ahead of now is moved all the same', older.rows === '27@-180 8@-180', JSON.stringify(older));
        const oe = await clocked(routes(ON, 'quotaModel.onThisClock(raw, { lead: raw.fetchedAt > now ? lead : 0, now });', 'moved only where its time lies ahead', 'only-ahead'), 'k5e', OLDER);
        ok('RED control: moved only where a time lies ahead, it counts as heard two hours later than it was', oe.rows === '27@-60 8@-60', JSON.stringify(oe));
        // its time did not come (an older agent), or does not explain the file (the clock was set right behind it): nobody knows when it was heard
        const TWICE = [{ file: stamped(PAT + LEAD) }, {}];
        const [unsaid, right] = [await clocked(usageMod, 'k5f', TWICE, { agent: true, says: false }), await clocked(usageMod, 'k5g', TWICE, { lead: 0 })];
        ok('§5 ④k B-8119: a file dated ahead that the machine\'s own time does not explain is left out, said once in the journal', [unsaid, right].every((x) => x.rows === 'none | none' && x.said === 1), JSON.stringify({ unsaid, right }));
        const tk = await clocked(toNow, 'k5h', TWICE, { lead: 0 });
        ok('RED control: taken all the same it reads «just now»', /^27@[1-9] 8@[1-9] \| /.test(tk.rows), JSON.stringify(tk));
        // the clock was set right and the machine heard on: what it states now is true, what was left beside it is dated ahead
        const MIXED = { ...stamped(PAT), scopedFetchedAt: PAT + LEAD, scopedWeekly: [{ name: 'Made', utilization: 0.33, status: 'allowed', resetsAt: S + 3 * 86400 }], fiveHourAbsentWitnesses: { 'sl:made': { n: 1, at: PAT + LEAD, sig: 'made' } } };
        const mixedNow = await clocked(usageMod, 'k5n', [{ file: MIXED }], { lead: 0 });
        ok('§5 ④k B-8119: a file with true windows and a leftover dated ahead is taken for what is true in it (the model\'s cap dated ahead is left out)', mixedNow.rows === '27@0 8@0' && mixedNow.said === 0, JSON.stringify(mixedNow));
        const whole = routes(ON, 'quotaModel.reclocked(raw, { over: now, to: 0 }).scopedFetchedAt === 0 ? null : quotaModel.onThisClock(raw, { lead, now });', 'one leftover ahead refuses the file', 'whole');
        const wh = await clocked(whole, 'k5o', [{ file: MIXED }], { lead: 0 });
        ok('RED control: refused for one leftover, a true reading is lost', wh.rows === 'none', JSON.stringify(wh));
        // a clock that runs behind: what is heard there now would lose to an older reading of the hub's
        const BEHIND = [{ row: { ...stamped(PAT - 3600e3, 0.12, 0.05), source: 'on-demand-remote' }, file: stamped(PAT - LEAD) }], behind = await clocked(usageMod, 'k5m', BEHIND, { lead: -LEAD });
        ok('§5 ④k B-8119: …and a machine whose clock runs two hours behind: its newer figure goes over the hub\'s older one', behind.rows === '27@0 8@0', JSON.stringify(behind));
        const bh = await clocked(routes('lead = quotaModel.clockLead(r.ts, { asked, now });', 'lead = Math.max(0, quotaModel.clockLead(r.ts, { asked, now }));', 'only a clock ahead', 'only-fast'), 'k5p', BEHIND, { lead: -LEAD });
        ok('RED control: with only a clock ahead moved, the older one stays', bh.rows === '12@-60 5@-60', JSON.stringify(bh));
        // a row written before this rule holds that machine's own time, two hours ahead: it is no word against a true reading
        const STORED = [{ row: { ...stamped(PAT + LEAD, 0.88), source: 'remote-statusline' }, file: stamped(PAT) }], gaveWay = await clocked(usageMod, 'k5i', STORED, { lead: 0 });
        ok('§5 ④k B-8119: a row stored with a time ahead gives way to the machine\'s next reading', gaveWay.rows === '27@0 8@0', JSON.stringify(gaveWay));
        const bl = await clocked(routes('let prev = quotaModel.reclocked(usageWrite.readCacheObject(USAGE_CACHE_DIR, hkey), { over: now, to: j.fetchedAt - 1 }), kept = null;', 'let prev = usageWrite.readCacheObject(USAGE_CACHE_DIR, hkey), kept = null;', 'the row\'s own time ahead believed', 'believed'), 'k5j', STORED, { lead: 0 });
        ok('RED control: believed, it keeps every true reading out till its time has come', bl.rows === '88@120 8@120', JSON.stringify(bl));
        const UWR = path.join(REPO, 'src/usage-cache-write.js'), overStored = (UW, tag) => {   // the writer's half: a producer that spreads such a row and states the five hours alone
          const f = path.join(cacheDir, `host-box-${tag}.json`), row = { ...STORED[0].row, scopedFetchedAt: PAT + LEAD }; fs.writeFileSync(f, JSON.stringify(row));
          UW.writeCacheObject({ cacheDir, key: `host-box-${tag}`, obj: { ...row, fetchedAt: PAT, fiveHour: stamped(PAT).fiveHour }, measuredAt: PAT, source: 'on-demand-remote', backend: 'claude' });
          const o = JSON.parse(fs.readFileSync(f, 'utf8')); return `${Math.round(o.fiveHour.utilization * 100)} ${o.scopedFetchedAt > Date.now() ? 'ahead' : 'not ahead'}`;
        };
        const unheld = M.load('src/usage-cache-write.js', anchored(fs.readFileSync(UWR, 'utf8'), "if (String(key).startsWith('host-')) { const held =", 'if (false) { const held =', 'B-8119: the writer believes a time ahead'), 'write-unheld');
        const [wr, wrRed] = [overStored(require(UWR), 'k5k'), overStored(unheld, 'k5l')];
        ok('§5 ④k B-8119: the writer lays a true reading over a paired machine\'s row stored with a time ahead, and takes no time ahead from a producer that spread it', wr === '27 not ahead', wr);
        ok('RED control: without that rule the stored figure and its time stay', wrRed === '88 ahead', wrRed);
        // the pure rules
        const QM = require(path.join(REPO, 'src/quota-model.js')), T = PAT + LEAD, NOW = PAT + 90e3, file = { ...stamped(T), scopedFetchedAt: T, fiveHourAbsent: T, heldFiveHour: { utilization: 0.1, resetsAt: S, at: T - 5e3 }, reset_at_ms: T + 9e8, scopedWeekly: [{ name: 'Made', utilization: 0.5, resetsAt: S + 9, measuredAt: T + 1 }] };
        const mv = QM.reclocked(file, { by: -LEAD, over: PAT });
        ok('§5 ④k B-8119: every time in such a file is moved, whatever its name and however deep; a reset and a share are not; one still past the bound stands at the bound',
          mv.fetchedAt === PAT && mv.scopedFetchedAt === PAT && mv.fiveHourAbsent === PAT && mv.fiveHour.asOf === PAT && mv.heldFiveHour.at === PAT - 5e3 && Array.isArray(mv.scopedWeekly) && mv.scopedWeekly[0].measuredAt === PAT && mv.reset_at_ms === T + 9e8 && mv.fiveHour.resetsAt === S + 2 * 3600 && mv.fiveHour.utilization === 0.27 && file.fetchedAt === T, JSON.stringify(mv));
        const left = QM.onThisClock({ ...file, fetchedAt: PAT, sevenDay: week(0.08, PAT) }, { now: NOW });
        ok('§5 ④k B-8119: in a true file each part dated ahead is left out by itself — a window, a cap, the caps\' time, the «no 5h limit» — and what is told beside them is held to now',
          QM.onThisClock(file, { now: NOW }) === null && !left.fiveHour && left.sevenDay.utilization === 0.08 && left.scopedWeekly.length === 0 && left.scopedFetchedAt === undefined && left.fiveHourAbsent === undefined && left.heldFiveHour.at === NOW, JSON.stringify(left));
        const lead = (off, back = 0, there = 3e3) => QM.clockLead(NOW + there + off, { asked: NOW, now: NOW + there + back });   // read there `there` ms after the ask, `back` ms on its way here
        ok('§5 ④k B-8119: how far another clock is ahead or behind, its answer\'s way counted for nothing: a slow answer of an ordinary machine is no other clock; not said ⇒ 0',
          lead(LEAD, 500) === LEAD - 500 && lead(-LEAD, 500) === -LEAD - 500 && lead(0, 9e3) === 0 && lead(1500) === 0 && lead(-4e3) === 0 && QM.clockLead(0, { asked: NOW, now: NOW }) === 0 && QM.clockLead(undefined, { asked: NOW, now: NOW }) === 0, JSON.stringify([lead(LEAD, 500), lead(-LEAD, 500), lead(0, 9e3), lead(1500), lead(-4e3)]));
      }
    } finally { https.request = realReq; }
  }
  // RED CONTROLS at the door: the same door over the verdict with ONE check cut — the profile-less token / the unmeasured
  // CLI (the boot shape: no version known yet, the folder door still «written») is SPAWNED
  {
    const SRC = path.join(REPO, 'src'), scratch = mkd('vs-probelog-mut-');
    const modelTxt = fs.readFileSync(path.join(SRC, 'auto-cli-model.js'), 'utf8').replace(/require\('\.\/([\w.-]+)'\)/g, (_, f) => `require(${JSON.stringify(path.join(SRC, f))})`);
    const routesTxt = fs.readFileSync(path.join(SRC, 'usage-routes.js'), 'utf8');
    const doorWith = (name, cut) => {
      if (!modelTxt.includes(cut)) throw new Error('mutant anchor missing: ' + cut.slice(0, 60));
      const m = path.join(scratch, name + '-model.js'); fs.writeFileSync(m, modelTxt.replace(cut, '    // CUT\n'));
      const r = path.join(scratch, name + '-routes.js');
      fs.writeFileSync(r, routesTxt.replace(/require\('\.\/([\w./-]+)'\)/g, (_, f) => `require(${JSON.stringify(f === 'auto-cli-model.js' ? m : path.join(SRC, f))})`));
      return require(r);
    };
    // (R3: the profile / measured checks keep their refusals — ④a/④b — but no single cut of them spawns any more: the row
    // still ends at oat-folder-no-panel. The control is the 2.369.342 premise itself, restored)
    const MUT = [
      ['the 2.369.342 premise restored — a folder token probed', "    return OAT_FOLDER_NO_PANEL; // the folder holds the token the CLI spends — but the panel prints no quota line for it (R3)\n", PROBEABLE_FACTS],
    ];
    for (const [label, cut, facts] of MUT) {
      const mod = doorWith(label.replace(/\W+/g, '-'), cut);
      const um = mod.setupUsage({
        app: { get() { }, post() { }, put() { }, delete() { }, use() { }, locals: {} },
        accounts: am, hosts: null, usageHistory: null, activeSessions: new Map(),
        serverSetting: () => undefined, ensureDir: (d) => fs.mkdirSync(d, { recursive: true }),
        USAGE_CACHE_FILE: path.join(dataDir, 'usage-cache.json'), USAGE_CACHE_DIR: cacheDir,
        CODEX_SESSIONS_DIR: path.join(root, 'codex-sessions'), META_DIR: path.join(dataDir, 'session-meta'),
        AVAILABLE_MODELS: [], BUFFERS_DIR: path.join(dataDir, 'session-buffers'),
        probeUsageForAccountKey: async () => false, onMemberReadingFresh: () => ({}), CLAUDE_CMD: bin,
      });
      withFacts(am, facts);
      const b0 = runs(); await u.refreshViaCliPanel(id); const realRuns = runs() - b0;
      const b1 = runs(); await um.refreshViaCliPanel(id); const mutRuns = runs() - b1;
      ok(`§5 RED CONTROL (${label}): the real door spawns NOTHING for that row, the same door over the cut verdict SPAWNS it`, realRuns === 0 && mutRuns === 1, JSON.stringify({ realRuns, mutRuns }));
      // …and what such a spawn answered on the owner's hub (the bare subscription header) is CLASSED, never «parse» (R3)
      say(`printf 'You are currently using your subscription to power your Claude Code usage\\n'\n`);
      am.noteCliVersion('2.1.312 (Claude Code)');
      await um.refreshViaCliPanel(id);
      const pvF = um.panelVerdictFor(id);
      ok('§5 R3: …the folder-token row\'s header-only answer is classed by name — «the CLI prints no quota lines for a folder-token login on 2.1.312» (code folder-token), never a parse failure', pvF.code === 'folder-token' && gateOf(/^the CLI prints no quota lines for a folder-token login on 2\.1\.312: You are currently using your subscription/.test(pvF.why)) && L.readProbeLog(dataDir).slice(-1)[0].why === pvF.why, JSON.stringify(pvF));
      am.list = realList;
    }
    // RED CONTROL for ④d: the 90c995a3 door (it refused ONLY an oat-only row) spawns the no-login row — and even then the
    // answer is CLASSED: «no login in the folder — the CLI answered as a non-subscriber», code login, no failure booked
    {
      const oldDoor = 'if (acctMeta.loginState && acctMeta.loginState.state === \'oat-only\' && isUnprobeable(el)) {';
      if (!routesTxt.includes('    if (isUnprobeable(el)) {\n')) throw new Error('mutant anchor missing: the door\'s refusal');
      const r = path.join(scratch, 'door-360-routes.js');
      fs.writeFileSync(r, routesTxt.replace('    if (isUnprobeable(el)) {\n', '    ' + oldDoor + '\n').replace(/require\('\.\/([\w./-]+)'\)/g, (_, f) => `require(${JSON.stringify(path.join(SRC, f))})`));
      const um = require(r).setupUsage({
        app: { get() { }, post() { }, put() { }, delete() { }, use() { }, locals: {} },
        accounts: am, hosts: null, usageHistory: null, activeSessions: new Map(),
        serverSetting: () => undefined, ensureDir: (d) => fs.mkdirSync(d, { recursive: true }),
        USAGE_CACHE_FILE: path.join(dataDir, 'usage-cache.json'), USAGE_CACHE_DIR: cacheDir,
        CODEX_SESSIONS_DIR: path.join(root, 'codex-sessions'), META_DIR: path.join(dataDir, 'session-meta'),
        AVAILABLE_MODELS: [], BUFFERS_DIR: path.join(dataDir, 'session-buffers'),
        probeUsageForAccountKey: async () => false, onMemberReadingFresh: () => ({}), CLAUDE_CMD: bin,
      });
      say(COST);
      withFacts(am, NOLOGIN_FACTS);
      const probeBefore = JSON.stringify(rowOf().probe ?? null);
      const b6 = runs(); await um.refreshViaCliPanel(id); const pv6 = um.panelVerdictFor(id);
      ok('§5 RED CONTROL (④d, the 90c995a3 door: only oat-only refused): the no-login row IS spawned — the 12:58:18 probe', runs() === b6 + 1, JSON.stringify({ runs: runs() - b6 }));
      ok('§5 R3: …its non-subscriber cost summary is classed — «no login in the folder — the CLI answered as a non-subscriber: Total cost: $0.0000» (code login, nothing booked on the record), never «no quota lines in its answer»', pv6.code === 'login' && pv6.why === 'no login in the folder — the CLI answered as a non-subscriber: Total cost: $0.0000' && JSON.stringify(rowOf().probe ?? null) === probeBefore, JSON.stringify({ pv6, probe: rowOf().probe }));
      am.list = realList;
    }
  }
  // ⑤ the FACTS come from accounts.list itself (no wrapper): the recorded shape's scopes, the hub's CLI verdict (oatFileCaps)
  {
    const a = am._state.accounts.find((x) => x.id === id);
    fs.writeFileSync(path.join(am.subDir(id), '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: 'tok', refreshToken: 'r', expiresAt: Date.now() - 36e5, refreshTokenExpiresAt: Date.now() - 86400e3, subscriptionType: 'max' } }), { mode: 0o600 });
    a.oatEnc = 'not-a-real-ciphertext'; a.oatMintedAt = Date.now() - 86400e3; a.oatShape = { scopes: SCOPES, subscriptionType: 'max' };
    am.noteCliVersion('2.1.306 (Claude Code)'); await am.oatFileSettled(); await am.displayRefresh(id);   // B-360d: the seam (this world wrote the file itself)
    const r1 = rowOf();
    ok('§5 ⑤ list(): an expired login + a token on record ⇒ oat-only; oatScopes = the recorded shape\'s; oatCli = {cli, measured} from oatFileCaps; not in its folder (the token does not even decrypt here) ⇒ oat-not-in-folder',
      r1.loginState.state === 'oat-only' && JSON.stringify(r1.oatScopes) === JSON.stringify(SCOPES) && r1.oatCli.cli === '2.1.306' && r1.oatCli.measured === true && r1.probeEligibility === 'unprobeable:oat-not-in-folder', JSON.stringify({ ls: r1.loginState.state, scopes: r1.oatScopes, cli: r1.oatCli, file: r1.oatFile, el: r1.probeEligibility }));
    am.noteCliVersion('2.1.999'); await am.oatFileSettled();
    ok('§5 ⑤ …the hub\'s CLI moves to a version the fixture never measured ⇒ cli-unmeasured, the version named', rowOf().oatCli.measured === false && rowOf().oatCli.cli === '2.1.999' && rowOf().probeEligibility === 'unprobeable:cli-unmeasured', JSON.stringify(rowOf().oatCli));
    a.oatShape = { scopes: ['user:inference'], subscriptionType: 'max' };
    ok('§5 ⑤ …a recorded shape without user:profile ⇒ oat-no-profile (named first)', rowOf().probeEligibility === 'unprobeable:oat-no-profile');
    delete a.oatEnc; delete a.oatMintedAt; delete a.oatShape;
    ok('§5 ⑤ …the token gone, the expired login is a login again (probeable; its own probe says why it fails)', rowOf().probeEligibility === 'probeable' && rowOf().oatScopes === undefined);
  }
  ok('§5 accounts.noteProbe refuses a fact with no instant or no reason, and an unknown account', verdictOf((() => { try { am.noteProbe(id, { at: 0, why: 'x' }); return false; } catch { } try { am.noteProbe(id, { at: 1, why: '' }); return false; } catch { } try { am.noteProbe('nope', null); return false; } catch { return true; } })()));
  ok('§5 the export bundle never carries the probe fact (a reason is this hub\'s, not the account\'s)', verdictOf((() => { am.noteProbe(id, { at: Date.now(), why: 'exit 1: x' }); const b = am.exportBundle(); return !JSON.stringify(b.accounts.find((a) => a.id === id)).includes('"probe"'); })()));
}

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
