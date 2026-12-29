#!/usr/bin/env node
// «Off (never contact Anthropic)» REFUSES EVERY START OF THE CLAUDE USAGE READ (B-5279, 主开发 r4883 / r4896). The row
// accounts.onDemandQuotaRefresh — the Claude descriptor's quota.readsRow — at off: the ONE door every start of the panel program
// passes (src/usage-routes.js spawnPanelProbe) refuses BY NAME before the program starts; the read (refreshViaCliPanel) records
// it as NOT PROBED and books nothing; the pool engine's roads read the refusal as «no reading» (src/server/usage-pool-engine.js).
// The program is a STAND-IN (a shell script that counts its starts — never a vendor program, never a vendor call); every road's
// ask of the read is counted too, so a road that never reached the read can never pass as «no start».
//   ① THE DOOR: off refuses by name (refresh-off), no start; manual / auto-cli / nothing stored / a reader that throws start it
//      once (the row's meaning unchanged); a door handed no reader refuses (refresh-no-reader) — fail closed.
//   ② THE READ under Off: no start, NOT PROBED with the door's code, and NONE of the bookings the release makes on a failed read —
//      a serve failure against the account, a failed-probe verdict (spawn-failed / no-buckets-parsed / login-needed, the «re-login»
//      word), a probe-log line.
//   ③ THE FIVE ROADS through the REAL engine with the REAL read wired: the wall ladder, the gate before an automatic continue, the
//      reset-credit hold, its re-read after a superseded credit, the check after a login — Off: each ASKS, 0 starts; the ladder
//      asks no more (a known reset still arms; none ⇒ the conversation's word, once); the hold lifts at once; the gate's verdict
//      is the one a read that did not answer gives. On: each starts the program ONCE, never more.
//   ③d THE LIFT AND THE WORDS (B-d7c4, 主开发 r5393): the lift asks the door once — the settings mended to manual, the held word goes;
//      mended to Off, it BECOMES the Off word; the ⟳ refusal answers the door's CODE with no sentence and the page words it (en / zh /
//      ja) at ONE place, utils.js refusalWords; a reset claim's answer carries the code and its toast names why no read follows.
//   ④ THE WIRING: the mint's door with the row's reader; auto-resume's status carries the word only while stopped and unarmed;
//      the chip and its door; the strip's row; the door census's row.
//   ③b WHILE THE SETTINGS ARE HELD (主开发 r4932 M2): the held view (its marker + the strict «manual») — every road, a direct press and
//      the person's ⟳ route: refused BY NAME (refresh-held), 0 starts, nothing booked; the ladder's word names THAT reason.
//   ③c THE REAL SETTINGS ROUTER (主开发 r4942): src/routes/persistence.js over a torn settings.json, read as server.js reads it — a
//      road and a press refused (refresh-held), 0 starts; the reset claim's answer promises no read; the settings mended, the
//      hold's own ladder lifts them and the conversation's held word goes (an Off word stays). Its red: the door reading the held
//      view's value starts the program through the real router.
//   ⑤ RED CONTROLS (scripts/mutant-copy.mjs, anchored edits): the door without the fence starts the program under Off on every
//      road; a refusal booked as a failure makes ②'s booking leg red; the recorder without the door's codes books the account's
//      failed-probe note (r4932 M1); the door reading the held view's value starts the program while held (M2).
//   ⑥ ⑥b ⑦ THE AUTOMATIC READ's LADDER (r5806 laws A–C and its follows) and THE CONTINUE WHERE AN ACCOUNT CANNOT BILL (r5879): EACH
//      LAW's OWN LEG, with its red, runs in the fast part twin test-usage-reads-off-laws (this file, USAGE_READS_OFF_PART=laws). THE WORLD-LEVEL PROOFS (the counts a law makes over time and scale: L1's
//      hour, L1d's day (a) and (b), L2's fifty conversations, each with its red) and ⑦ (m) and (n) (a stored record read by its
//      kind, r6104 — the fast test-rate-limit-capture judges it) run in the heavy row test-usage-reads-off-ladder:
//      this file with USAGE_READS_OFF_LADDER=1, sections ⑥, ⑥b and ⑦ whole. Moved VERBATIM by the tier rule (B-7e49, 主开发 r8156,
//      lane bl-ci): their lines are unchanged, only guarded by LADDER.
// Run: node scripts/test-usage-reads-off.mjs   (the fast part twin: node scripts/test-usage-reads-off-laws.mjs; the heavy twin: node scripts/test-usage-reads-off-ladder.mjs)
import './scratch.mjs';   // FIRST (§113 THE ROW): the worlds below write homes and data dirs — the re-home comes before any of this suite's code
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratchDir, anchored, landedFile } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const require = createRequire(import.meta.url);
let pass = 0, fail = 0;
const ok = (c, msg, detail) => {
  if (typeof msg !== 'string' || msg.length === 0) throw new TypeError(`ok(cond, name): the name is a ${typeof msg} — the arguments are swapped`);
  if (c === true) { pass++; console.log(`  ✓ ${msg}`); } else { fail++; console.log(`  ✗ ${msg}${detail !== undefined ? ' — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 700) : ''}`); }
};
// r5135 law 1: a control whose plant was never read is a NAMED SKIP — counted and said in the closing line, never a red, never a green
let skipped = 0;
const skip = (m) => { skipped++; console.log(`  ⚠ SKIP: ${m}`); };
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const ROW = 'accounts.onDemandQuotaRefresh';
const UR = require(path.join(REPO, 'src/usage-routes.js'));
const engMod = require(path.join(REPO, 'src/server/usage-pool-engine.js'));
const { AccountManager } = require(path.join(REPO, 'src/accounts.js'));
const { ClaudeCodeAdapter } = require(path.join(REPO, 'src/adapters/claude-code.js'));
const ROOT = scratchDir('usage-reads-off');
// B-7e49 (主开发 r8156): set by the heavy row test-usage-reads-off-ladder — ⑥, ⑥b and ⑦ whole, with the world-level proofs; the fast row
// runs ①–⑤ and each law's own leg of ⑥–⑦
const LADDER = process.env.USAGE_READS_OFF_LADDER === '1';
// 主开发 r18795 (lane bl-ci): ⑥, ⑥b and ⑦ run in the FAST part twin scripts/test-usage-reads-off-laws.mjs (USAGE_READS_OFF_PART=laws); the main run
// stops before them, said in place; the heavy twin runs them whole. Guarded in place, never re-indented
const LAWS = process.env.USAGE_READS_OFF_PART === 'laws', MAIN = !LADDER && !LAWS;
// THE WAIT IS ON THE FACT (law 1 of r4340), bounded; its expiry is a NAMED line, never a quiet false
const until = async (fact, what, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (fact()) return true; await new Promise((r) => setTimeout(r, 10)); } console.log(`    (the wait for ${what} ran out after ${ms} ms)`); return false; };
const quiet = () => { const o = console.log, w = console.warn; console.log = () => { }; console.warn = () => { }; return { done() { console.log = o; console.warn = w; } }; };

// THE STAND-IN PROGRAM: every start appends one line to its count file, then prints a usage panel
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const at = (ms) => { const d = new Date(Date.now() + ms); return MON[d.getUTCMonth()] + ' ' + d.getUTCDate() + ', ' + (d.getUTCHours() % 12 || 12) + (d.getUTCHours() < 12 ? 'am' : 'pm') + ' (UTC)'; };
const PANEL = 'Current session: 3% used · resets ' + at(2 * 3600e3) + '\n' + 'Current week (all models): 20% used · resets ' + at(44 * 3600e3) + '\n';
let seq = 0;
function standIn(dir) {
  const count = path.join(dir, 'starts.log'), bin = path.join(dir, 'claude');
  fs.writeFileSync(bin, `#!/bin/sh\necho start >> '${count}'\ncat <<'EOF'\n${PANEL}EOF\n`, { mode: 0o755 });
  return { bin, starts: () => { try { return fs.readFileSync(count, 'utf8').split('\n').filter(Boolean).length; } catch { return 0; } } };
}
const CREDS = (id) => JSON.stringify({ claudeAiOauth: { accessToken: 'tok-' + id, refreshToken: 'r-' + id, expiresAt: Date.now() + 36e5, refreshTokenExpiresAt: Date.now() + 30 * 86400e3, subscriptionType: 'max' } });
/** ONE WORLD: the real accounts store (a pool of one member), the REAL engine, the REAL usage routes with the stand-in program on
 *  CLAUDE_CMD, the read wired as the engine's probe (counted asks); `row` = the usage-refresh row's value; `cache` = the member's
 *  reading; `usage` = a usage-routes module (a red control's copy); `probe` = another probe in place of the read */
const SETTINGS_HELD = Symbol.for('vibespace.settings-held');
function world({ row, cache = 'unknown-reset', usage = UR, probe = null, held = false, setting = null, engine = engMod, realAr = false, arDeps = null, arMod = null, noReader = false } = {}) {
  const dir = path.join(ROOT, 'w' + (++seq)); fs.mkdirSync(dir, { recursive: true });
  const dataDir = path.join(dir, 'data');
  const am = new AccountManager({ dataDir });
  if (!am.poolSupported()) return null;
  const M = am.createSubscription({ name: 'Member One' }).id;
  fs.writeFileSync(path.join(am.subDir(M), '.credentials.json'), CREDS(M), { mode: 0o600 });
  const P = am.createPool({ name: 'Pool' }).id;
  am.setPoolTarget(P, M); am.updatePool(P, { auto: true, hot: true });
  const cacheDir = path.join(dataDir, 'usage-cache'); fs.mkdirSync(cacheDir, { recursive: true });
  const nowSec = Math.floor(Date.now() / 1000);
  // the member's reading: spent with NO reset time anywhere (the ladder's data gap), or spent with a KNOWN reset
  const spent = cache === 'far-week'   // r6072 (2): the five-hour window spent, and ANOTHER window (the week) blocked days later
    ? { fetchedAt: Date.now() - 60000, source: 'on-demand', fiveHour: { utilization: 1, resetsAt: nowSec + 2 * 3600 }, sevenDay: { utilization: 1, resetsAt: nowSec + 2 * 86400 } }
    : cache === 'known-reset'
    ? { fetchedAt: Date.now() - 60000, source: 'on-demand', fiveHour: { utilization: 1, resetsAt: nowSec + 2 * 3600 }, sevenDay: { utilization: 0.4, resetsAt: nowSec + 3 * 86400 } }
    : { fetchedAt: Date.now() - 60000, source: 'on-demand', fiveHour: { utilization: 1 }, sevenDay: { utilization: 1 } };
  fs.writeFileSync(path.join(cacheDir, M + '.json'), JSON.stringify(spent));
  const store = row === undefined ? {} : { [ROW]: row };
  // the HELD view as src/routes/persistence.js hands it: its marker answers, the row reads the strict side (src/settings-held-strict.js)
  const strict = require(path.join(REPO, 'src/settings-held-strict.js'));
  const serverSetting = setting || ((k) => (held ? (k === SETTINGS_HELD ? { code: 'settings-unreadable' } : (k === ROW ? strict.STRICT_WHILE_HELD[ROW].strict : store[k])) : store[k]));
  const sessions = new Map(), arms = [], statusAsks = [], asks = [], serveFails = [];
  const routes = {};
  const app = { get() { }, post(p, ...h) { routes[p] = h[h.length - 1]; }, put() { }, delete() { }, use() { }, locals: {} };
  const autoResume = {
    armIfEnabled: (sid, s, until2, why) => arms.push({ sid, until: until2, why }), noteFireOutcome() { }, noteRecovered() { }, noteNoPoolTarget() { },
    statusFor: () => null, enabledFor: () => true, fireNow() { }, armedIds: () => arms.map((a) => a.sid), refreshStatus: (id) => statusAsks.push(id),
    askUnpressedRead: () => ({ ok: true }),   // r5863 (3): a stand-in door (no floor) — the engine refuses a read where none is wired
  };
  const prog = standIn(dir);
  let u = null;
  let liveAr = null;   // r5806: the REAL auto-resume (its on-disk door) when asked for
  const eng = engine.create({
    app, rootDir: dir, USAGE_CACHE_DIR: cacheDir, activeSessions: sessions, wss: { clients: new Set() }, WS_OPEN: 1, broadcastToSession() { },
    serverNotice: () => 1, serverSetting, getAccounts: () => am,
    getHosts: () => ({ device: async () => ({ poolOrders: async () => { }, ackPoolOrdersLog() { } }) }),
    getUsageHistory: () => ({ _cost: () => 0, ingestRemoteEvents() { } }), recordUsageAttribution() { }, adapterRegistry: { get: () => ClaudeCodeAdapter },
    getAutoResume: () => liveAr || autoResume,
    // the read, wired as server.js wires it — each ASK counted (a road that never reached the read cannot pass as «no start»)
    usageDoor: () => usage.panelDoorRefusal(serverSetting),   // B-d7c4: the door handed in, as server.js hands it (the engine never requires usage-routes)
    getQuotaProbe: () => { if (noReader) return null; const real = probe || (u && u.refreshViaCliPanel); if (!real) return null; const f = (k) => { asks.push(k); return real(k); }; if (typeof real.refusal === 'function') f.refusal = real.refusal; return f; },
    getSessionMetaStore: () => null,
  });
  const realServeFail = app.locals.noteMemberServeFailure;
  app.locals.noteMemberServeFailure = (...a) => { serveFails.push(a[0]); return realServeFail?.(...a); };
  u = usage.setupUsage({
    app, accounts: am, hosts: null, usageHistory: null, activeSessions: sessions, serverSetting, ensureDir: (d) => fs.mkdirSync(d, { recursive: true }),
    USAGE_CACHE_FILE: path.join(dataDir, 'usage-cache.json'), USAGE_CACHE_DIR: cacheDir, CODEX_SESSIONS_DIR: path.join(dir, 'codex-sessions'),
    META_DIR: path.join(dataDir, 'session-meta'), AVAILABLE_MODELS: [], BUFFERS_DIR: path.join(dataDir, 'session-buffers'),
    probeUsageForAccountKey: async () => false, onMemberReadingFresh: () => ({}), CLAUDE_CMD: prog.bin,
  });
  const mkSession = (sid, fields = {}) => {
    const s = { backend: 'claude', mode: 'chat', host: null, _webuiId: sid, claudeSessionId: 'cid-' + sid, _accountId: P, name: sid, cwd: dir, sockName: 'cw-' + sid, buffer: '', createdAt: Date.now(), pty: { write() { } }, ...fields };
    sessions.set(sid, s); am.ensureSessionPoolLink(P, sid, M, { why: 'spawn' });
    return s;
  };
  const probeLog = path.join(dataDir, 'usage-probe-log.ndjson');
  const press = (key) => new Promise((resolve) => { const res = { code: 200, status(c) { this.code = c; return this; }, json(b) { resolve({ code: this.code, body: b }); return this; } }; Promise.resolve(routes['/api/usage/refresh']({ headers: {}, body: { account: key } }, res)).catch((e) => resolve({ code: 'threw', body: String(e && e.message) })); });
  const claim = (key) => new Promise((resolve) => { const res = { code: 200, status(c) { this.code = c; return this; }, json(b) { resolve({ code: this.code, body: b }); return this; } }; const t = setTimeout(() => resolve({ code: 'no answer in 4 s' }), 4000); t.unref?.(); try { routes['/api/accounts/:id/reset-claim']({ headers: {}, params: { id: key }, body: { lanes: 'all' } }, res); } catch (e) { resolve({ code: 'threw', body: String(e && e.message) }); } });
  // the gate wired as server.js wires it (its third argument: a person's press, r5863 (1)); `arDeps` adds the bulk resume's doors
  const mkAr = () => { liveAr = (arMod || require(path.join(REPO, 'src/server/auto-resume.js'))).create({ dataDir, activeSessions: sessions, serverSetting, log: () => { }, sendToSession: () => true,
    fireIdentity: (id, s0) => { try { return eng.fireIdentityFor(s0); } catch { return null; } }, beforeFire: (id, s0, o) => eng.beforeAutoResumeFire(id, s0, o), authorizeSpend: () => ({ ok: true }), noteSpend() { }, ...(arDeps || {}) }); return liveAr; };
  if (realAr) mkAr();
  return { dir, dataDir, am, eng, u, M, P, sessions, arms, statusAsks, asks, serveFails, starts: prog.starts, mkSession, probeLog, press, claim, ar: () => liveAr, restartAr: mkAr, setRow: (v) => { if (v === undefined) delete store[ROW]; else store[ROW] = v; } };
}
/** B-d7c4: a refused ⟳ answer is the door's CODE and nothing else — no sentence of the hub's (the page words the code) */
const codeOnly = (b, code) => !!b && b.code === code && b.error === code && Object.keys(b).sort().join() === 'code,error';
/** a held view the leg can MEND: held until `state.held` goes false, then the row reads `state.row` (the lift's two outcomes) */
const mendable = () => { const state = { held: true, row: 'manual' }; return { state, setting: (k) => (state.held ? (k === SETTINGS_HELD ? { code: 'settings-unreadable' } : (k === ROW ? 'manual' : undefined)) : (k === ROW ? state.row : undefined)) }; };
const stopTimers = (w) => { for (const s of w.sessions.values()) { try { clearTimeout(s._wallProbeTimer); } catch { } s._wallProbeTimer = null; } const p = w.eng._resetCreditPending; if (p && typeof p.forEach === 'function') { p.forEach((x) => { try { clearTimeout(x.timer); } catch { } }); p.clear?.(); } };

// the witness: every planted text carries this line (or this expression) — the product passing the plant bumps its counter
const PLANT = (n) => `globalThis.__vsPlant${n} = (globalThis.__vsPlant${n} || 0) + 1;`;
const plantRead = (n) => globalThis['__vsPlant' + n] || 0;
const plantReset = (n) => { globalThis['__vsPlant' + n] = 0; };
if (MAIN) {   // B-7e49: ①–⑤ are the fast row's alone (its heavy twin runs ⑥, ⑥b and ⑦)
console.log('— ① THE DOOR (spawnPanelProbe): off refuses by name, before the program starts');
{
  const dir = path.join(ROOT, 'door'); fs.mkdirSync(dir, { recursive: true });
  const prog = standIn(dir);
  const run = (setting) => new Promise((resolve) => { const r = UR.spawnPanelProbe(prog.bin, { root: null, env: { PATH: process.env.PATH }, setting }, (err, stdout) => resolve({ err, stdout: String(stdout || ''), child: r })); });
  const off = await run((k) => (k === ROW ? 'off' : undefined));
  ok(!!off.err && off.err.code === 'refresh-off' && off.err.refusedByRow === true && off.child === null && prog.starts() === 0 && /off in Settings/.test(off.err.message), 'off: refused BY NAME (refresh-off), no child, the stand-in never started', { code: off.err && off.err.code, starts: prog.starts() });
  const none = await run(undefined);
  ok(!!none.err && none.err.code === 'refresh-no-reader' && prog.starts() === 0, 'a door handed NO reader refuses (refresh-no-reader) — fail closed: a new caller cannot start the program unasked');
  let n = 0;
  for (const [what, setting] of [['manual', (k) => (k === ROW ? 'manual' : undefined)], ['auto-cli', (k) => (k === ROW ? 'auto-cli' : undefined)], ['nothing stored (the default)', () => undefined], ['a reader that throws (unreadable = the default, as the route reads it)', () => { throw new Error('unreadable'); }]]) {
    const r = await run(setting); n++;
    ok(!r.err && /Current session/.test(r.stdout) && prog.starts() === n, `${what}: the program starts ONCE (the row's meaning unchanged)`, { err: r.err && r.err.code, starts: prog.starts() });
  }
  const heldR = await run((k) => (k === SETTINGS_HELD ? { code: 'settings-unreadable' } : (k === ROW ? 'manual' : undefined)));
  ok(!!heldR.err && heldR.err.code === 'refresh-held' && /settings could not be read/.test(heldR.err.message) && prog.starts() === n, 'WHILE THE SETTINGS ARE HELD the door refuses BY NAME (refresh-held) — even though the held view reads «manual» (r4932 M2)', { code: heldR.err && heldR.err.code, starts: prog.starts() });
  ok(UR.panelDoorRefusal((k) => (k === ROW ? 'off' : undefined)).code === UR.PANEL_OFF && UR.panelDoorRefusal((k) => (k === ROW ? 'manual' : undefined)) === null && UR.panelDoorRefusal(null).code === UR.PANEL_NO_READER && UR.PANEL_HELD === 'refresh-held'
    && require(path.join(REPO, 'src/harnesses/claude-quota.js')).readsRow === ROW, 'panelDoorRefusal reads the Claude descriptor\'s own row (quota.readsRow), its three codes exported');
  const O = require(path.join(REPO, 'src/server/oat-mint.js'));
  const pp = O.panelProbeVia((o, done) => UR.spawnPanelProbe(prog.bin, { ...o, setting: (k) => (k === ROW ? 'off' : undefined) }, done), UR.parseCliUsageText);
  const before = prog.starts(), pr = await pp({ root: null, env: { PATH: process.env.PATH } });
  ok(!!pr && pr.refused === 'refresh-off' && prog.starts() === before, 'the mint\'s production probe (panelProbeVia over the door) answers {refused} under Off — no start (the mint then asks the person: test-oat-mint)', pr);
}

console.log('— ② THE READ under Off: no start, NOT PROBED, nothing booked');
const BOOKINGS = ['a serve failure against the account (noteMemberServeFailure)', 'a failed-probe verdict (spawn-failed / no-buckets-parsed / login-needed — the «re-login» word)', 'the account\'s failed-probe note (accounts.noteProbe — «Last probe failed» in Manage agents)', 'a probe-log line'];
const bookingsOf = (w, key) => { const pv = w.u.panelVerdictFor ? w.u.panelVerdictFor(key) : null; return { serveFails: w.serveFails.length, probeNote: w.am.probeOf(key) || null, verdict: pv ? { outcome: pv.outcome, code: pv.code, why: String(pv.why || '') } : null, probeLog: fs.existsSync(landedFile(w.probeLog)) ? fs.readFileSync(w.probeLog, 'utf8').split('\n').filter(Boolean).length : 0 }; };
const nothingBooked = (b, code = 'refresh-off') => b.serveFails === 0 && b.probeNote === null && !!b.verdict && b.verdict.outcome === 'not-probed' && b.verdict.code === code && !/login/i.test(b.verdict.why) && b.probeLog === 0;
{
  const w = world({ row: 'off' });
  if (!w) ok(false, 'pools are supported on this machine (the worlds need one)');
  else {
    const q = quiet(); const r = await w.u.refreshViaCliPanel(w.M); q.done();
    const b = bookingsOf(w, w.M);
    ok(r === false && w.starts() === 0, 'refreshViaCliPanel under Off answers false and starts NOTHING');
    ok(nothingBooked(b), `NOTHING BOOKED — of the release's bookings on a failed read (${BOOKINGS.join('; ')}) none is made: the read is NOT PROBED with the door's code`, b);
    ok(typeof w.u.refreshViaCliPanel.refusal === 'function' && (w.u.refreshViaCliPanel.refusal(w.M) || {}).code === 'refresh-off', 'the read lets its callers ask the refusal IT met for that account (refreshViaCliPanel.refusal(key)) — never a second rule');
    w.setRow('manual');
    const q2 = quiet(); const r2 = await w.u.refreshViaCliPanel(w.M); q2.done();
    ok(w.starts() === 1 && w.u.refreshViaCliPanel.refusal(w.M) === null, 'the same world with the row back on manual: the read starts the program once (the read itself is unchanged)', { r2, starts: w.starts() });
    stopTimers(w);
  }
}

console.log('— ③ THE FIVE ROADS through the real engine, the real read wired: Off ⇒ asks, 0 starts; On ⇒ once, never more');
const ROADS = [
  ['the wall ladder (no reset known)', async (w) => { const s = w.mkSession('s-ladder'); w.eng._scheduleWallProbe(s, w.P, null, 0); return { s }; },
    (w, x) => w.asks.length >= 1 && (w.statusAsks.includes('s-ladder') || w.arms.length > 0 || w.starts() >= 1)],
  ['the gate before an automatic continue', async (w) => { const s = w.mkSession('s-gate'); const v = await w.eng.beforeAutoResumeFire('s-gate', s); return { s, v }; }, (w) => w.asks.length >= 1],
  ['the reset-credit hold', async (w) => { w.mkSession('s-hold'); w.eng._holdForResetReading(w.M, 's-hold'); return {}; },
    (w) => w.asks.length >= 1 && (!w.eng._resetCreditPending.has(w.M) || w.starts() >= 1)],
  ['the re-read after a superseded reset credit', async (w) => { const s = w.mkSession('s-credit', { _resetCreditKey: w.M }); const q = quiet(); try { w.eng.recordCodexQuotaSignal(s, { type: 'reset_credit_result', outcome: 'alreadyRedeemed' }, null); } finally { q.done(); } return { s }; }, (w) => w.asks.length >= 1],
  ['the check after a login', async (w) => { const r = await w.eng.onMemberLoginSuccess(w.M, 'login'); return { r }; }, (w) => w.asks.length >= 1],
];
const offOutcomes = {};
for (const [what, drive, settled] of ROADS) {
  const w = world({ row: 'off' });
  if (!w) { ok(false, `${what}: a world (pools supported)`); continue; }
  const q = quiet(); let x = null; try { x = await drive(w); await until(() => settled(w, x), `${what} to settle`); await new Promise((r) => setTimeout(r, 120)); } finally { q.done(); }
  offOutcomes[what] = { w, x };
  ok(w.asks.length >= 1 && w.starts() === 0, `Off — ${what}: the road ASKS the read (${w.asks.length}) and the program starts 0 times`, { asks: w.asks.length, starts: w.starts() });
  ok(w.serveFails.length === 0 && (w.am.probeOf(w.M) || null) === null, `Off — ${what}: nothing booked against the account (no serve failure, no failed-probe note)`, { serveFails: w.serveFails, note: w.am.probeOf(w.M) });
  stopTimers(w);
}
{
  const L = offOutcomes['the wall ladder (no reset known)'];
  if (L) {
    const s = L.x.s;
    ok(!!s._readsOffWall && s._readsOffWall.code === 'refresh-off' && L.w.statusAsks.includes('s-ladder') && L.w.arms.length === 0 && !s._wallProbeTimer,
      'Off — the ladder asks NO MORE (no next try armed) and, no reset being known, the conversation is TOLD once in its own view (the status re-said; nothing armed, nothing typed)', { fact: s._readsOffWall, arms: L.w.arms, timer: !!s._wallProbeTimer });
    const again = L.w.statusAsks.length; L.w.eng._scheduleWallProbe(s, L.w.P, null, 0);   // the same wall asked again at once
    await until(() => L.w.asks.length >= 2, 'the second try to ask');
    await new Promise((r) => setTimeout(r, 60));
    ok(L.w.statusAsks.length === again && L.w.starts() === 0, '…said ONCE a wall: a later try of the same wall says nothing again (and starts nothing)', { said: L.w.statusAsks.length - again });
    L.w.eng.clearStoppedBy(s, 'ran again');
    ok(s._readsOffWall === null, '…and the word goes when the conversation runs again (clearStoppedBy)');
    stopTimers(L.w);
  }
  const H = offOutcomes['the reset-credit hold'];
  if (H) ok(!H.w.eng._resetCreditPending.has(H.w.M), 'Off — the reset-credit hold lifts AT ONCE (no ten-minute wait for a reading that cannot come)');
  const G = offOutcomes['the check after a login'];
  if (G) ok(!!G.x.r && G.x.r.ok === false && !!G.x.r.probe && G.x.r.probe.refused === 'refresh-off', 'Off — the check after a login reads the refusal by its code and re-decides without a reading (no continue)', G.x.r && G.x.r.probe);
}
{
  // a KNOWN reset still arms the continue as today — no start, no word
  const w = world({ row: 'off', cache: 'known-reset' });
  if (w) {
    const s = w.mkSession('s-known');
    const q = quiet(); w.eng._scheduleWallProbe(s, w.P, null, 0); await until(() => w.asks.length >= 1 && w.arms.length >= 1, 'the known reset to arm'); q.done();
    ok(w.arms.length === 1 && w.arms[0].until > Date.now() && w.starts() === 0 && !s._readsOffWall, 'Off with a KNOWN reset: the continue is armed at that reset as today, the program not started, no word said', { arms: w.arms, starts: w.starts() });
    stopTimers(w);
  }
}
{
  // THE GATE'S VERDICT IS NOT CHANGED: under Off it is the verdict a read that did NOT answer gives (the release's road) — B-9a24 rebuilds that gate
  const wOff = world({ row: 'off' }), wNone = world({ row: 'manual', probe: async () => false });
  if (wOff && wNone) {
    const sO = wOff.mkSession('s-g'), sN = wNone.mkSession('s-g');
    const q = quiet(); const vO = await wOff.eng.beforeAutoResumeFire('s-g', sO); const vN = await wNone.eng.beforeAutoResumeFire('s-g', sN); q.done();
    ok(JSON.stringify(vO) === JSON.stringify(vN) && JSON.stringify(wOff.arms.map((a) => a.why)) === JSON.stringify(wNone.arms.map((a) => a.why)) && wOff.starts() === 0,
      'Off — the gate before an automatic continue reads the refusal as «no fresh reading»: its verdict and its arms are a read that did not answer\'s, byte for byte', { off: vO, none: vN, arms: [wOff.arms, wNone.arms] });
    stopTimers(wOff); stopTimers(wNone);
  }
}
for (const [what, drive, settled] of ROADS) {
  const w = world({ row: 'manual' });
  if (!w) continue;
  const q = quiet(); let x = null; try { x = await drive(w); await until(() => w.starts() >= 1 && settled(w, x), `${what} to start the program`); await new Promise((r) => setTimeout(r, 200)); } finally { q.done(); }
  ok(w.starts() === 1, `On (manual) — ${what}: the program starts ONCE, never more (this unit only removes starts)`, { asks: w.asks.length, starts: w.starts() });
  stopTimers(w);
}

console.log('— ③b WHILE THE SETTINGS ARE HELD: every road and a press refused by name, 0 starts, nothing booked');
for (const [what, drive, settled] of ROADS) {
  const w = world({ held: true });
  if (!w) continue;
  const q = quiet(); let x = null; try { x = await drive(w); await until(() => settled(w, x), `${what} (held) to settle`); await new Promise((r) => setTimeout(r, 120)); } finally { q.done(); }
  const b = bookingsOf(w, w.M);
  ok(w.asks.length >= 1 && w.starts() === 0 && b.serveFails === 0 && b.probeNote === null, `held — ${what}: asks the read, 0 starts, nothing booked`, { asks: w.asks.length, starts: w.starts(), b });
  if (what.startsWith('the wall ladder')) ok(!!x.s._readsOffWall && x.s._readsOffWall.code === 'refresh-held', 'held — the ladder\'s word names the TRUE reason: the settings could not be read (refresh-held)', x.s._readsOffWall);
  stopTimers(w);
}
{
  const w = world({ held: true });
  if (w) {
    const q = quiet(); const r = await w.u.refreshViaCliPanel(w.M); const pr = await w.press(w.M); q.done();
    ok(r === false && w.starts() === 0 && nothingBooked(bookingsOf(w, w.M), 'refresh-held'), 'held — a direct press of the read: refused by name (refresh-held), 0 starts, nothing booked', bookingsOf(w, w.M));
    ok(pr.code === 503 && codeOnly(pr.body, 'refresh-held') && w.starts() === 0,
      'held — the person\'s ⟳ route refuses by the DOOR\'s CODE, no sentence (B-d7c4: the page words it), before its token ladder and remote roads (no contact against a stored Off nobody can read)', pr);
    stopTimers(w);
  }
  const wo = world({ row: 'off' });
  if (wo) { const q = quiet(); const pr = await wo.press(wo.M); q.done(); ok(pr.code === 403 && /disabled in Settings/.test(String(pr.body && pr.body.error)) && wo.starts() === 0, 'Off — the ⟳ route answers its release 403, as ever, and starts nothing', pr); stopTimers(wo); }
  const strict = require(path.join(REPO, 'src/settings-held-strict.js')).STRICT_WHILE_HELD[ROW];
  ok(strict.strict === 'manual' && /a person's press included/.test(strict.why) && !/still reads/.test(strict.why), 'the held view\'s sentence for the row says what is now true (no read, a person\'s press included) — its strict value unchanged', strict);
}

console.log('— ③c THE REAL SETTINGS ROUTER (src/routes/persistence.js over a torn settings.json, read as server.js reads it)');
const PERSIST = path.join(REPO, 'src/routes/persistence.js');
/** a fresh persistence router over a data dir whose settings.json is TORN (a stored Off nobody can read); its reader is server.js's
 *  serverSetting, word for word; `onLift` = the router's lift hooks (as server.js registers the engine's) */
function realRouter(tag) {
  const D = path.join(ROOT, 'router-' + tag); fs.mkdirSync(D, { recursive: true });
  const file = path.join(D, 'settings.json');
  fs.writeFileSync(file, '{"accounts.onDemandQuotaRefresh": "off", "ui.th');
  delete require.cache[PERSIST];
  const Pmod = require(PERSIST);
  const q = quiet();
  try { Pmod.setup({ dataDir: D, wss: { clients: new Set() }, WS_OPEN: 1, getSyncStore: () => null, activeSessions: new Map(), auth: null, getHosts: () => null, getMounts: () => [], getTasks: () => null, getAccounts: () => null, getUsageHistory: () => null, onSettingsWrite: () => { } }); } finally { q.done(); }
  const R = Pmod.router, readSettings = R.readSettings, onLift = R.onSettingsLift;
  function serverSetting(key) { try { return readSettings ? readSettings()[key] : undefined; } catch { return undefined; } }   // server.js's, word for word
  return { file, serverSetting, onLift, held: () => !!serverSetting(SETTINGS_HELD) };
}
{
  const RR = realRouter('a');
  const q0 = quiet(); const heldAtStart = RR.held(); q0.done();
  ok(heldAtStart && RR.serverSetting(ROW) === 'manual', 'the real router HOLDS the torn settings: its view carries the hold\'s marker and reads the row on its strict side («manual» — no stored Off can be read)', { held: heldAtStart, row: RR.serverSetting(ROW) });
  const w = world({ setting: RR.serverSetting });
  if (w) {
    RR.onLift(() => w.eng.heldWordsLifted());   // the engine's hook, as server.js registers it at the lift
    const s = w.mkSession('s-real'), s2 = w.mkSession('s-real-off');
    const q = quiet(); let pr = null, cl = null;
    try { w.eng._scheduleWallProbe(s, w.P, null, 0); await until(() => w.asks.length >= 1 && !!s._readsOffWall, 'the ladder (real router) to settle'); pr = await w.press(w.M); cl = await w.claim(w.M); } finally { q.done(); }
    ok(w.asks.length >= 1 && w.starts() === 0 && !!s._readsOffWall && s._readsOffWall.code === 'refresh-held', 'real router, held — the ladder ASKS the read, the door refuses BY NAME (refresh-held), 0 starts, the conversation told the true reason', { asks: w.asks.length, starts: w.starts(), word: s._readsOffWall });
    ok(!!pr && pr.code === 503 && codeOnly(pr.body, 'refresh-held') && w.starts() === 0, 'real router, held — the person\'s ⟳ press is refused by the door\'s code, no sentence, before its token ladder, 0 starts', pr);
    ok(!!cl && cl.code === 200 && cl.body && cl.body.ok === true && cl.body.refresh === false && cl.body.refreshRefused === 'refresh-held', 'real router, held — the reset claim stands (a person\'s word, kept), its answer promises NO read (refresh false: the page presses no ⟳ that would be refused) and carries the door\'s code (B-d7c4: its toast names why)', cl);
    ok(nothingBooked(bookingsOf(w, w.M), 'refresh-held'), 'real router, held — nothing booked against the account', bookingsOf(w, w.M));
    // the settings MENDED: the hold's own ladder reads them again (its first silent rung, ~1 s), the lift's hooks run
    s2._readsOffWall = { at: Date.now(), scope: null, code: 'refresh-off' };
    const said = w.statusAsks.filter((x) => x === 's-real').length;
    fs.writeFileSync(RR.file, JSON.stringify({ [ROW]: 'off' }));
    const q2 = quiet(); let lifted = false; try { lifted = await until(() => !RR.held(), 'the hold\'s own ladder to read the mended settings', 16000); } finally { q2.done(); }
    ok(lifted && RR.serverSetting(ROW) === 'off', 'the settings mended: the real router reads them again by its own ladder (the stored Off now reads)', { lifted, row: RR.serverSetting(ROW) });
    ok(!!s._readsOffWall && s._readsOffWall.code === 'refresh-off' && w.statusAsks.filter((x) => x === 's-real').length === said + 1, 'THE HELD WORD BECOMES THE OFF WORD WHEN THE SETTINGS READ AGAIN AND SAY OFF — never left saying the settings could not be read (r4942 (2)), now the true reason (B-d7c4, r5393); the status said again', { word: s._readsOffWall, said: w.statusAsks.filter((x) => x === 's-real').length - said });
    ok(!!s2._readsOffWall && s2._readsOffWall.code === 'refresh-off' && w.starts() === 0, '…an Off word stays (Off still stands), and the lift starts nothing', { off: s2._readsOffWall, starts: w.starts() });
    stopTimers(w);
  }
  const wm = world({ row: 'manual' }), wo = world({ row: 'off' });
  if (wm && wo) { const q = quiet(); const cm = await wm.claim(wm.M), co = await wo.claim(wo.M); q.done(); ok(cm.code === 200 && cm.body.refresh === true && co.code === 200 && co.body.refresh === false && !('refreshRefused' in cm.body) && !('refreshRefused' in co.body) && wm.starts() === 0 && wo.starts() === 0, 'the reset claim\'s flag otherwise as ever: manual promises the read (true), Off does not (false, the person\'s own choice: no door code); the claim itself starts nothing', { manual: cm, off: co }); stopTimers(wm); stopTimers(wo); }
}

console.log('— ③d THE LIFT AND THE WORDS (B-d7c4, 主开发 r5393)');
/** the lift, driven: a held word on a stopped conversation, the settings mended to `to`, the lift asked → {held, now, told, said} */
async function liftTo(to, engine = engMod) {
  const F = mendable(), w = world({ setting: F.setting, engine }); if (!w) return null;
  const s = w.mkSession('s-lift-' + to);
  const q = quiet(); try { w.eng._scheduleWallProbe(s, w.P, null, 0); await until(() => !!s._readsOffWall, `the held word before the lift (${to})`); } finally { q.done(); }
  const held = s._readsOffWall && s._readsOffWall.code, before = w.statusAsks.length;
  F.state.held = false; F.state.row = to;
  const q2 = quiet(); let told = null; try { told = w.eng.heldWordsLifted(); } finally { q2.done(); }
  const out = { held, now: s._readsOffWall, told, said: w.statusAsks.length - before, starts: w.starts() };
  stopTimers(w); return out;
}
{
  for (const [to, want] of [['manual', null], ['off', 'refresh-off']]) {
    const L = await liftTo(to);
    if (L) ok(L.held === 'refresh-held' && (want ? !!L.now && L.now.code === want : L.now === null) && Array.isArray(L.told) && L.told.includes('s-lift-' + to) && L.said === 1 && L.starts === 0,
      `the lift with the settings mended to ${to}: the held word ${want ? 'BECOMES the Off word (the door, asked once, now says Off)' : 'goes (the door now lets a read start)'}, the status said again, nothing started`, L);
  }
  // the page's words of the door's codes (src/lib/utils.js usageDoorWords — inside the worded slice the held-words census compiles
  // with t alone), compiled from the file's own text the same way: en through t, each in zh and ja
  const UT0 = read('src/lib/utils.js'), wi = UT0.indexOf('export function usageDoorWords(code) {'), wj = UT0.indexOf('\n}\n', wi);
  const usageDoorWords = wi >= 0 && wj > wi ? new Function('t', UT0.slice(wi, wj + 2).replace('export function', 'function') + '\nreturn usageDoorWords;')((k) => k) : () => undefined;   // eslint-disable-line no-new-func
  const enHeld = usageDoorWords('refresh-held'), enNo = usageDoorWords('refresh-no-reader');
  const ZH = read('src/lib/i18n-zh.js'), JA = read('src/lib/i18n-ja.js');
  ok(typeof enHeld === 'string' && /settings/.test(enHeld) && typeof enNo === 'string' && usageDoorWords('refresh-off') === null && usageDoorWords('x') === null
    && [enHeld, enNo].every((k) => ZH.includes('  ' + JSON.stringify(k) + ': ') && JA.includes('  ' + JSON.stringify(k) + ': ')),
    'the door\'s codes have the page\'s words (refresh-held, refresh-no-reader), each in zh and ja; any other code has none (its caller keeps its own)', { enHeld, enNo });
  const UT = read('src/lib/utils.js'), UM = read('src/lib/usage-meter.js');
  ok(UT.includes("const dw = body && typeof body === 'object' && (body.error || body.ok === false) ? usageDoorWords(body.code) : null;") && UT.includes('  if (dw) return { ...body, said: body.error, error: dw };\n')
    && UT.indexOf('export function usageDoorWords(code) {') > UT.indexOf('export function hostsHeldWords() {') && UT.indexOf('export function usageDoorWords(code) {') < UT.indexOf('function refusalWords(body) {')
    && UM.includes("if (!r.refresh && r.refreshRefused) { const why = usageDoorWords(r.refreshRefused); if (why) showToast(why, { duration: 9000 }); }"),
    'the page words the code at ONE place for every ⟳ answer (utils.js refusalWords — every fetchJson answer: the usage meter\'s press and Manage agents\' presses; the words inside the slice the held-words census compiles), and the claim\'s toast names why no read follows (usage-meter)');
  ok(read('server.js').includes("usageDoor: () => require('./src/usage-routes').panelDoorRefusal(serverSetting)") && !/require\('\.\.\/usage-routes\.js'\)/.test(read('src/server/usage-pool-engine.js')),
    'the lift\'s door is HANDED to the engine by server.js (usage-routes panelDoorRefusal over serverSetting) — the engine itself never requires usage-routes');
}

console.log('— ④ THE WIRING');
{
  const AU = read('src/server/account-usage-routes.js'), AR = read('src/server/auto-resume.js'), CSB = read('src/lib/chat-status-bar.js'), ST = read('src/lib/strip-table.js'), UN = read('src/ui-needs.js');
  ok(/usageRoutesMod\.spawnPanelProbe\(claudeBin\(\), \{ \.\.\.o, setting: serverSetting \}, done\)/.test(AU), 'the mint\'s identity proof passes the door WITH the row\'s reader (the mint asks the person when it refuses)');
  ok(/\.\.\.\(!a && session && session\._readsOffWall && \(normalizeStoppedBy\(session\._stoppedBy\) \|\| \{\}\)\.kind === 'quota' \? \{ readsOff: session\._readsOffWall\.code \|\| 'refresh-off' \} : \{\}\),/.test(AR), 'auto-resume\'s status carries the door\'s code only while nothing is armed and the conversation stands stopped by a limit');
  ok(/if \(a\.readsOff && !a\.armed\) \{ const held = a\.readsOff === 'refresh-held'; chip\('readsoff', /.test(CSB) && /\{ attrs: \{ 'data-reads-off-door': '1' \} \}\); \}/.test(CSB) && /const roDoor = e\.target\.closest\('\[data-reads-off-door\]'\);\n\s*if \(roDoor\) \{ e\.stopPropagation\(\); const d = settingsDoor\(this\._app, 'accounts\.onDemandQuotaRefresh'\); if \(d\) d\.run\(\); return; \}/.test(CSB),
    'the conversation\'s own status bar says it beside the wall\'s chip, and its press opens the setting\'s row (need-line settingsDoor)');
  ok(/row\('readsoff', 'I', 'row1', 31, \{ exists: true \}\)/.test(ST) && /id: 'usage-reads-off-wait'/.test(UN), 'the strip places the mark (row 1, while it exists) and the door census claims its two sentences');
  const ZH = read('src/lib/i18n-zh.js'), JA = read('src/lib/i18n-ja.js');
  const keys = ['Usage reads are off', 'Usage reads are off, so this conversation continues when you resume it — press to open the setting.', 'Settings could not be read', 'The settings could not be read, so usage is not read and this conversation continues when you resume it — press to open Settings.'];
  ok(keys.every((k) => ZH.includes('  ' + JSON.stringify(k) + ': ') && JA.includes('  ' + JSON.stringify(k) + ': ')), 'zh and ja hold the four sentences (off, held)');
  const SJ = read('server.js'), US2 = read('src/usage-routes.js');
  ok(SJ.includes("if (typeof persistenceRouter.onSettingsLift === 'function') persistenceRouter.onSettingsLift(() => { try { heldWordsLifted(); }") && /estOverlayCache, predictCalib, heldWordsLifted,\n\} = require\('\.\/src\/server\/usage-pool-engine\.js'\)\.create\(/.test(SJ),
    'server.js hooks the engine\'s heldWordsLifted on the settings\' lift (③c drives that hook through the real router)');
  ok(US2.includes("const claimDoor = odMode !== 'off' ? panelDoorRefusal(serverSetting) : null;") && US2.includes("refresh: odMode !== 'off' && !claimDoor, ...(claimDoor ? { refreshRefused: claimDoor.code } : {}) };"),
    'the reset claim\'s answer asks the door before it promises a read, and carries the door\'s code when the DOOR refuses (B-d7c4; never under Off, the person\'s own choice)');
  const S = read('src/lib/settings-schema.js');
  ok(/\{ value: 'off', label: t\('Off \(never contact Anthropic\)'\) \}/.test(S), 'the row\'s meaning and its words in Settings stay as they are (no default, meaning or sentence changes)');
}

console.log('— ⑤ RED CONTROLS (主开发 r5135 law 1: each judged on a WITNESS that the product read its plant — a counter the planted text itself bumps; a plant never read is named and counted, never a red, never a green)');
/** the roads under a plant: each road's world driven, its plant's witness read; a road whose plant was never read is named, not judged */
async function roadsUnder(usage, n, worldOf, what0) {
  const started = [], unread = [];
  for (const [what, drive] of ROADS) {
    const w = worldOf(usage); if (!w) continue;
    plantReset(n);
    const q = quiet(); try { await drive(w); await until(() => w.starts() >= 1 || plantRead(n) >= 1, `${what} to read its plant (${what0})`, 4000); await until(() => w.starts() >= 1, `${what} to start (${what0})`, 4000); } finally { q.done(); }
    if (!plantRead(n)) unread.push(what); else if (w.starts() >= 1) started.push(what);
    stopTimers(w);
  }
  return { started, unread };
}
{
  const M = mutantCopies('usage-reads-off', REPO);
  const US = read('src/usage-routes.js');
  const noFence = anchored(anchored(US, "  const no = panelDoorRefusal(setting);\n  if (no) { setImmediate(() => done(no, '', '')); return null; }\n", `  ${PLANT('R1')}   // RED CONTROL: the door without its fence\n`, 'the door without its fence'),
    "  { const no = panelDoorRefusal(serverSetting); if (no) { panelSays(key, { at: Date.now(), outcome: 'not-probed', code: no.code, identityVerified: false, why: no.message, rung: 'panel' }); return false; } }\n", `  ${PLANT('R1')}   // RED CONTROL: the read without its ask\n`, 'the read without its ask');
  const R1 = M.load('src/usage-routes.js', noFence, 'no-fence');
  const r1 = await roadsUnder(R1, 'R1', (usage) => world({ row: 'off', usage }), 'the no-fence control');
  for (const what of r1.unread) skip(`RED CONTROL (the door without the fence) on ${what}: its plant was never read — not judged`);
  const judged1 = ROADS.length - r1.unread.length;
  if (judged1) ok(r1.started.length === judged1, `RED: the door without the fence starts the program under Off on every road whose plant was read (${r1.started.length}/${judged1}; witness: the planted text passed) — ③'s 0-starts legs go red`, r1);
  const booked = anchored(US, "  { const no = panelDoorRefusal(serverSetting); if (no) { panelSays(key, { at: Date.now(), outcome: 'not-probed', code: no.code, identityVerified: false, why: no.message, rung: 'panel' }); return false; } }\n",
    `  { const no = panelDoorRefusal(serverSetting); if (no) { ${PLANT('R2')} try { app.locals.noteMemberServeFailure?.(key, { message: no.message }); } catch { } panelSays(key, { at: Date.now(), outcome: 'spawn-failed', code: 'exit', identityVerified: false, why: no.message, rung: 'panel' }); return false; } }\n`, 'a refusal booked as a failure');
  const R2 = M.load('src/usage-routes.js', booked, 'booked');
  const w = world({ row: 'off', usage: R2 });
  if (w) {
    plantReset('R2');
    const q = quiet(); await w.u.refreshViaCliPanel(w.M); q.done();
    const b = bookingsOf(w, w.M);
    if (!plantRead('R2')) skip('RED CONTROL (a refusal booked as a failure): its plant was never read — not judged');
    else ok(!nothingBooked(b) && b.serveFails === 1 && w.starts() === 0, 'RED: a refusal booked as a failure (a serve failure + a spawn-failed verdict; witness: the planted branch ran) ⇒ ②\'s nothing-booked leg goes red', b);
    stopTimers(w);
  }
}

{
  // r4932 M1's red: the recorder without the door's codes in its early return books the account's failed-probe note
  const M = mutantCopies('usage-reads-off-m1', REPO);
  const US = read('src/usage-routes.js');
  const R3 = M.load('src/usage-routes.js', anchored(US, " || DOOR_CODES.includes(v.code)) return v;", ` || (${PLANT('R3').slice(0, -1)}, false)) return v;`, 'the recorder without the door codes'), 'recorder');
  const w = world({ row: 'off', usage: R3 });
  if (w) {
    plantReset('R3');
    const q = quiet(); await w.u.refreshViaCliPanel(w.M); q.done(); const b = bookingsOf(w, w.M);
    if (!plantRead('R3')) skip('RED CONTROL (the recorder without the door\'s codes): its plant was never read — not judged');
    else ok(!nothingBooked(b) && b.probeNote && b.probeNote.ok === false && w.starts() === 0, 'RED: the recorder without the door\'s codes (witness: the recorder reached the planted place) ⇒ the account\'s failed-probe note is booked («Last probe failed») — ②\'s leg goes red (M1)', b);
    stopTimers(w);
  }
  // r4932 M2's red: the door reading the held view's value (no held check) starts the program while the settings are held
  const R4 = M.load('src/usage-routes.js', anchored(US, "  if (held) return Object.assign(new Error('the settings could not be read — nothing was started'), { code: PANEL_HELD, refusedByRow: true });\n", `  ${PLANT('R4')}   // RED CONTROL: the door without its held check\n`, 'the door without its held check'), 'no-held');
  const r4 = await roadsUnder(R4, 'R4', (usage) => world({ held: true, usage }), 'the held control');
  for (const what of r4.unread) skip(`RED CONTROL (the door without its held check) on ${what}: its plant was never read — not judged`);
  const judged4 = ROADS.length - r4.unread.length;
  if (judged4) ok(r4.started.length === judged4, `RED: the door reading the held view's «manual» starts the program while held on every road whose plant was read (${r4.started.length}/${judged4}) — ③b's legs go red (M2)`, r4);
  const RR = realRouter('red'), wr = world({ setting: RR.serverSetting, usage: R4 });
  if (wr) {
    const s = wr.mkSession('s-real-red');
    plantReset('R4');
    const q = quiet(); try { wr.eng._scheduleWallProbe(s, wr.P, null, 0); await until(() => wr.starts() >= 1, 'the ladder to start (the real-router control)', 4000); } finally { q.done(); }
    if (!plantRead('R4')) skip('RED CONTROL (the real router, no held check): its plant was never read — not judged');
    else ok(wr.starts() >= 1 && RR.held(), 'RED: through the REAL router, the door reading the held view\'s value (no held check; witness: the door passed the planted place) starts the program while the settings are held — ③c\'s 0-starts leg goes red', { starts: wr.starts(), held: RR.held(), read: plantRead('R4') });
    stopTimers(wr);
  }
  // B-d7c4's reds: the release's route (the door's English sentence in the answer) and the lift without its Off word
  const R5 = M.load('src/usage-routes.js', anchored(US, "if (no) return res.status(503).json({ error: no.code, code: no.code }); }", `if (no) { ${PLANT('R5')} return res.status(503).json({ error: no.message, code: no.code }); } }`, 'the route answering the door\'s sentence'), 'route-words');
  const w5 = world({ held: true, usage: R5 });
  if (w5) {
    plantReset('R5');
    const q = quiet(); const pr5 = await w5.press(w5.M); q.done();
    if (!plantRead('R5')) skip('RED CONTROL (the route answering the door\'s sentence): its plant was never read — not judged');
    else ok(pr5.code === 503 && !codeOnly(pr5.body, 'refresh-held') && /settings could not be read/.test(String(pr5.body && pr5.body.error)), 'RED: the release\'s route (the door\'s English sentence in the answer; witness: the planted line answered) ⇒ ③b\'s code-only leg goes red', pr5);
    stopTimers(w5);
  }
  const ENG = read('src/server/usage-pool-engine.js');
  const E6 = M.load('src/server/usage-pool-engine.js', anchored(ENG, "  const toOff = !!now && now.code === 'refresh-off';\n", `  const toOff = (${PLANT('R6').slice(0, -1)}, false);   // RED CONTROL: the lift without its Off word\n`, 'the lift without its Off word'), 'lift-no-off');
  plantReset('R6');
  const L6 = await liftTo('off', E6);
  if (!L6 || !plantRead('R6')) skip('RED CONTROL (the lift without its Off word): its plant was never read — not judged');
  else ok(L6.held === 'refresh-held' && L6.now === null, 'RED: the lift without its Off word (witness: the planted line was passed) leaves a conversation whose settings now say Off with NO word — ③c / ③d\'s Off-word legs go red', L6);
}
} else console.log(`— ①–⑤ run in the fast row test-usage-reads-off (this is its ${LAWS ? 'fast part twin, test-usage-reads-off-laws: each law of ⑥, ⑥b and ⑦' : 'heavy twin, test-usage-reads-off-ladder: ⑥, ⑥b and ⑦ whole'})`);

if (MAIN) console.log('— ⑥, ⑥b and ⑦ run in the fast part twin test-usage-reads-off-laws');
else {
// ── ⑥ r5806 THE RELEASE's OWN READS, BOUNDED (the hotfix): each leg counts the stand-in program's STARTS; each RED is an anchored copy
// of this engine that puts the release's shape back (witnessed by its plant) ──────────────────────────────────────────────────────────
console.log('— ⑥ r5806: a read nobody pressed — one ladder an account, a hold with a time, one floor on disk');
if (!LADDER) console.log('  · B-7e49 (主开发 r8156): the world-level proofs — L1\'s hour, L1d\'s day (a) and (b), L2\'s fifty conversations, each with its red — run in the heavy row test-usage-reads-off-ladder; each law keeps its own leg here');
{
  const EN = read('src/server/usage-pool-engine.js'), MC = mutantCopies('usage-reads-off-r5806', REPO);
  const settle = (ms = 40) => new Promise((r) => setTimeout(r, ms));
  /** THE END OF WHAT A STEP BEGAN (row B-802b): the scene's clock goes on by minutes, the machine's by milliseconds; a gate or a rung that is still out when the next step is made sees its hours pass in the middle of its
   *  read (4 to 41 reads for 2, on one core). The marks are the product's own: a conversation's gate, a ladder's read. Counted in turns, for the clock of these scenes stands */
  const over = async (w, s, began = () => true) => { for (let i = 0; i < 4000; i++) { const L = w.eng._ladderOf ? w.eng._ladderOf(w.M) : null; if (began() && !s._arFiring && !(L && L.reading)) return; await settle(5); } };
  // a read that answers nothing new: the account stays spent with NO reset stated (the scene the hole needs) — its asks are the reads started
  const deadProbe = Object.assign(async () => false, { refusal: () => null });
  // L1 — A DUE ARM REFUSED WITH NO RESET KNOWN, AN HOUR OF TICKS (a fake clock, 4-min steps; the ladder's rung run when its instant comes)
  const hour = async (engine, { steps = 15, stepMs = 4 * 60e3, wait = 40 } = {}) => {
    const w = world({ realAr: true, engine, probe: deadProbe }); if (!w) return null;
    const realNow = Date.now; let t = realNow(); Date.now = () => t;
    try {
      const q = quiet();
      try {
        const s = w.mkSession('s-due', { _autoResume: true, _stoppedBy: { kind: 'quota', at: t - 60e3, memberId: w.M, bucket: 'fiveHour' } });   // stopped by this account's 5-hour wall
        w.ar().armIfEnabled('s-due', s, t + 60e3, '5h limit', { bucket: 'fiveHour' });   // its reset a minute ahead: the first step passes it (due)
        for (let i = 0; i < steps; i++) {
          t += stepMs;
          const L = w.eng._ladderOf ? w.eng._ladderOf(w.M) : null;
          if (L && L.timer && L.nextAt <= t) { clearTimeout(L.timer); L.timer = null; await w.eng._ladderRung(w.M); await settle(wait); await over(w, s); }
          w.ar().tick(t); await settle(wait); await over(w, s);
        }
        await settle(100);   // the last gate's read, if one is out, is counted
      } finally { q.done(); }
      return { starts: w.asks.length, w };   // the reads STARTED (each asked of the usage door)
    } finally { Date.now = realNow; }
  };
  if (LADDER) {   // B-7e49: L1's HOUR, the heavy row's (law A's own leg is the one-step leg below)
  const h = await hour(engMod);
  if (h) { ok(h.starts === 2, `L1: a due arm the gate refuses with no reset known, an hour of ticks ⇒ ${h.starts} read(s): the first gate's and the ladder's 30-min rung, no more (the hold is a decision with a time)`, h.starts); stopTimers(h.w); }
  }
  const m1 = MC.load('src/server/usage-pool-engine.js', anchored(anchored(EN, "      else holdToLadder(id, session, scope, model, v.reason, withChecking(armCauseFor(v, null, null, 0), session));   // r5806 law A: never re-gated at the next tick",
    `      else { ${PLANT('H1')} scheduleWallProbe(session, scope, model, 1); }   // RED CONTROL: the release's veto — no re-arm`, 'the release veto'),
    "  if (road === 'gate' && own && (L0.reading || L0.readAt)) return { ok: false, why: 'ladder-reads' };", "  if (false) return { ok: false, why: 'ladder-reads' };   /* RED CONTROL: the release's gate reads beside a standing ladder */", 'the gate reads beside the ladder'), 'h1');
  if (LADDER) {   // B-7e49: RED L1, L1d's day (b) with its red and (a) — the heavy row's
  plantReset('H1'); const h1 = await hour(m1);
  if (!h1 || !plantRead('H1')) skip('RED CONTROL L1 (the release\'s veto, no re-arm, its gate reading beside the ladder): its plant was never read — not judged');
  else { ok(h1.starts >= 8, `RED L1: the release's veto (no re-arm) with its gate reading beside the ladder — the due arm is gated at every tick and reads at every step past the floor: ${h1.starts} reads in the hour`, h1.starts); stopTimers(h1.w); }
  // L1d — r5923: THE MOST READS OF ONE ACCOUNT IN A DAY, the gate's road and the ladder's TOGETHER. (b) a wall that states NO reset: a day
  // of 15-min ticks ⇒ 4 (the first gate's, then rungs 1–3; the give-up after them reads nothing — every later gate is refused by name)
  const dB = await hour(engMod, { steps: 96, stepMs: 15 * 60e3, wait: 10 });
  if (dB) { ok(dB.starts === 4, `L1d (b): a wall that states no reset, a DAY of ticks ⇒ ${dB.starts} reads of the account by the gate and the ladder together (the first gate's, then the rungs at 30 min, 1 h 30 and 3 h 30; none after the give-up)`, dB.starts); stopTimers(dB.w); }
  plantReset('H1'); const dBr = await hour(m1, { steps: 96, stepMs: 15 * 60e3, wait: 10 });
  if (!dBr || !plantRead('H1')) skip('RED CONTROL L1d (the release\'s veto and its gate beside the ladder, a day): its plant was never read — not judged');
  else { ok(dBr.starts >= 8, `RED L1d: the release's veto and its gate beside the ladder read at every tick past the floor until the give-up: ${dBr.starts} reads in the day (the bound is 4)`, dBr.starts); stopTimers(dBr.w); }
  // (a) a wall that STATES its reset: the entry check's one read (its rung 0 files the reset, the ladder ends) and the gate's one read at the
  // reset (the confirming read before the continue) ⇒ 2 in the day
  const dayA = async (engine) => {
    const w = world({ realAr: true, engine, probe: deadProbe, cache: 'known-reset' }); if (!w) return null;
    const realNow = Date.now; let t = realNow(); Date.now = () => t;
    try {
      const q = quiet();
      try {
        const s = w.mkSession('s-a', { _autoResume: true, _stoppedBy: { kind: 'quota', at: t - 60e3, memberId: w.M, bucket: 'fiveHour' } });
        w.eng._scheduleWallProbe(s, w.P, null, 0); await settle(60); await over(w, s, () => w.asks.length >= 1);   // the entry check (onWalledTurn :3900): rung 0
        for (let i = 0; i < 96; i++) {
          t += 15 * 60e3;
          const L = w.eng._ladderOf ? w.eng._ladderOf(w.M) : null;
          if (L && L.timer && L.nextAt <= t) { clearTimeout(L.timer); L.timer = null; await w.eng._ladderRung(w.M); await settle(10); await over(w, s); }
          w.ar().tick(t); await settle(10); await over(w, s);
        }
        await settle(100);
      } finally { q.done(); }
      return { starts: w.asks.length, armedAtReset: !w.eng._ladderOf(w.M), w };
    } finally { Date.now = realNow; }
  };
  const dA = await dayA(engMod);
  if (dA) { ok(dA.starts === 2, `L1d (a): a wall that states its reset, a DAY of ticks ⇒ ${dA.starts} reads of the account by the gate and the ladder together (the entry check's rung 0, the gate's one read at the reset)`, { starts: dA.starts }); stopTimers(dA.w); }
  }
  // B-7e49 (主开发 r8156): LAW A's OWN LEG, kept in the fast row — ONE due tick of L1's scene: the gate refuses the due arm with no reset
  // known, and the hold is A DECISION WITH A TIME: the arm is held to after the account's next rung (holdToLadder: the rung's instant +
  // its result's 90 s), never left due for the next tick. Its RED is L1's copy (the release's veto: a probe scheduled, no re-arm).
  const holdOf = (x) => { const st = x.w.ar().statusFor('s-due') || {}, L = x.w.eng._ladderOf ? x.w.eng._ladderOf(x.w.M) : null; return { reads: x.starts, armed: st.armed === true, resetsAt: st.resetsAt || null, nextAt: L ? L.nextAt : null }; };
  const heldAt = (v) => v.armed && v.nextAt !== null && v.resetsAt >= v.nextAt + 89e3;
  const lawA = await hour(engMod, { steps: 1 });
  if (lawA) { const v = holdOf(lawA); ok(v.reads === 1 && heldAt(v), `LAW A (one due tick of L1's scene): the gate refuses with no reset known and HOLDS the arm to after the account's next rung — ${v.reads} read, armed ${v.armed}, ${v.resetsAt && v.nextAt ? Math.round((v.resetsAt - v.nextAt) / 1e3) + ' s after the rung' : 'no rung'}`, v); stopTimers(lawA.w); }
  plantReset('H1'); const lawAr = await hour(m1, { steps: 1 });
  if (!lawAr || !plantRead('H1')) skip('RED CONTROL LAW A (the release\'s veto, one due tick): its plant was never read — not judged');
  else { const v = holdOf(lawAr); ok(v.reads === 1 && v.nextAt !== null && !heldAt(v), `RED LAW A: the release's veto schedules the rung (${v.nextAt !== null ? 'a rung' : 'no rung'}, ${v.reads} read) and holds nothing — the arm is not held to after it (armed ${v.armed})`, v); stopTimers(lawAr.w); }
  // L9 — r5957: THE LADDER SILENCES ONLY ITS OWN CONVERSATIONS. Two conversations on one account: A held by the ladder (its rung has
  // read), B armed to a reset its own limit stated (not on the ladder): B's gate at its reset reads EXACTLY ONCE (its confirming read)
  const two = async (engine) => {
    const w = world({ realAr: true, engine, probe: deadProbe }); if (!w) return null;
    const realNow = Date.now; let t = realNow(); Date.now = () => t;
    try {
      const q = quiet();
      try {
        const A = w.mkSession('s-A', { _autoResume: true }), B = w.mkSession('s-B', { _autoResume: true });
        w.eng._scheduleWallProbe(A, w.P, null, 1);
        const L = w.eng._ladderOf(w.M); clearTimeout(L.timer); L.timer = null; await w.eng._ladderRung(w.M); await settle();   // A's rung reads
        const afterRung = w.asks.length, onLadder = { A: L.ids.has('s-A'), B: L.ids.has('s-B') };
        t += 2 * 60e3;   // B's stated reset, past the floor on disk
        await w.eng.beforeAutoResumeFire('s-B', B); await settle();
        return { afterRung, gateB: w.asks.length - afterRung, onLadder, w };
      } finally { q.done(); }
    } finally { Date.now = realNow; }
  };
  const l9 = await two(engMod);
  if (l9) { ok(l9.afterRung === 1 && l9.onLadder.A && !l9.onLadder.B && l9.gateB === 1, `L9: A on the account's ladder (its rung read once), B armed to its own stated reset: B's gate at the reset reads exactly once (${l9.gateB}) — the ladder silences only its own conversations`, { afterRung: l9.afterRung, gateB: l9.gateB, onLadder: l9.onLadder }); stopTimers(l9.w); }
  const m9 = MC.load('src/server/usage-pool-engine.js', anchored(EN, "  if (road === 'gate' && own && (L0.reading || L0.readAt)) return { ok: false, why: 'ladder-reads' };",
    `  ${PLANT('H10')} if (road === 'gate' && L0 && (L0.reading || L0.readAt)) return { ok: false, why: 'ladder-reads' };   // RED CONTROL: keyed by the account alone (6c8984078)`, 'the account alone'), 'h9');
  plantReset('H10'); const l9r = await two(m9);
  if (!l9r || !plantRead('H10')) skip('RED CONTROL L9 (the ladder keyed by the account alone): its plant was never read — not judged');
  else { ok(l9r.gateB === 0, `RED L9: at 6c8984078 the ladder keyed by the account alone refuses B's gate — B would continue with no confirming read (${l9r.gateB})`, l9r.gateB); stopTimers(l9r.w); }
  // L10 — r5966: THE GIVE-UP BINDS THE LADDER's OWN CONVERSATIONS, not the gate of one that is not on it. A's ladder has given up; B is
  // armed to a reset its own limit stated (not on the ladder): B's gate at its reset reads EXACTLY ONCE; A's two-hour re-check reads nothing
  const gaveUpTwo = async (engine) => {
    const w = world({ realAr: true, engine, probe: deadProbe }); if (!w) return null;
    const realNow = Date.now; let t = realNow(); Date.now = () => t;
    try {
      const q = quiet();
      try {
        const A = w.mkSession('s-A', { _autoResume: true }), B = w.mkSession('s-B', { _autoResume: true });
        w.eng._scheduleWallProbe(A, w.P, null, 4);   // past its rungs: A's ladder gives up at once
        const given = !!(w.eng._ladderOf(w.M) || {}).gaveUp, bOn = (w.eng._ladderOf(w.M) || { ids: new Map() }).ids.has('s-B');
        t += 2 * 60e3; await w.eng.beforeAutoResumeFire('s-B', B); await settle();   // B's stated reset
        const gateB = w.asks.length;
        t += 2 * 3600e3; await w.eng.beforeAutoResumeFire('s-A', A); await settle();   // A's two-hour re-check of the filed reading
        return { given, bOn, gateB, gateA: w.asks.length - gateB, w };
      } finally { q.done(); }
    } finally { Date.now = realNow; }
  };
  const l10 = await gaveUpTwo(engMod);
  if (l10) { ok(l10.given && !l10.bOn && l10.gateB === 1 && l10.gateA === 0, `L10: A's ladder given up, B armed to its own stated reset (not on it): B's gate reads exactly once (${l10.gateB}); A's two-hour re-check reads nothing (${l10.gateA})`, { given: l10.given, bOn: l10.bOn, gateB: l10.gateB, gateA: l10.gateA }); stopTimers(l10.w); }
  const m10 = MC.load('src/server/usage-pool-engine.js', anchored(EN, "  if (own && L0.gaveUp) return { ok: false, why: 'gave-up' };", `  ${PLANT('H11')} if (L0 && L0.gaveUp) return { ok: false, why: 'gave-up' };   // RED CONTROL: the give-up keyed by the account alone (c200ae6b0)`, 'give-up by account'), 'h10');
  plantReset('H11'); const l10r = await gaveUpTwo(m10);
  if (!l10r || !plantRead('H11')) skip('RED CONTROL L10 (the give-up keyed by the account alone): its plant was never read — not judged');
  else { ok(l10r.gateB === 0, `RED L10: at c200ae6b0 one conversation's give-up refuses B's confirming read at its own stated reset (${l10r.gateB})`, l10r.gateB); stopTimers(l10r.w); }
  // L2 — FIFTY CONVERSATIONS AT ONE WALL ⇒ ONE READ A RUNG
  const fifty = async (engine) => {
    const w = world({ engine }); if (!w) return null;
    const q = quiet();
    try { for (let i = 0; i < 50; i++) w.eng._scheduleWallProbe(w.mkSession('s50-' + i), w.P, null, 0); await until(() => w.starts() >= 1, 'the rung'); await settle(300); } finally { q.done(); }
    return { starts: w.starts(), w };
  };
  if (LADDER) {   // B-7e49: L2's FIFTY CONVERSATIONS and its red, the heavy row's (law B's own legs: L4, L5)
  const f = await fifty(engMod);
  if (f) { ok(f.starts === 1, `L2: fifty conversations stopped at one wall with no reset known ⇒ ${f.starts} read for the account's first rung (one ladder an account)`, f.starts); stopTimers(f.w); }
  const m2 = MC.load('src/server/usage-pool-engine.js', anchored(anchored(EN, "  let L = ladderOf(target);\n  if (L && (L.timer || L.gaveUp || L.reading)) {", `  ${PLANT('H2')} let L = null;   // RED CONTROL: a ladder a conversation (the release)\n  if (L && (L.timer || L.gaveUp || L.reading)) {`, 'one ladder a conversation'),
    "  if (!L || L.gaveUp || L.reading) return;", "  if (!L || L.gaveUp) return;   /* RED CONTROL: each conversation's rung reads */", 'each rung reads'), 'h2');
  plantReset('H2'); const f2 = await fifty(m2);
  if (!f2 || !plantRead('H2')) skip('RED CONTROL L2 (a ladder a conversation): its plant was never read — not judged');
  else { ok(f2.starts >= 10, `RED L2: a ladder a conversation — fifty walled conversations start ${f2.starts} reads at once`, f2.starts); stopTimers(f2.w); }
  }
  // L3 — A RESTART INSIDE THE FLOOR ⇒ NO READ (the stamp is on disk; the restart = a new auto-resume from the data folder + the engine's memory cleared)
  const restart = async (engine) => {
    const w = world({ realAr: true, engine }); if (!w) return null;
    const q = quiet();
    try {
      const s = w.mkSession('s-r', { _autoResume: true });
      await w.eng.beforeAutoResumeFire('s-r', s); await settle(100);
      const before = w.starts();
      w.restartAr(); w.eng._forgetPreFireFloor?.();   // no hand flush: the stamp must be on disk BEFORE the read (r5863 (4))
      await w.eng.beforeAutoResumeFire('s-r', s); await settle(100);
      return { before, after: w.starts(), w };
    } finally { q.done(); }
  };
  const r3 = await restart(engMod);
  if (r3) { ok(r3.before === 1 && r3.after === 1, `L3: a restart inside the floor (its stamp on disk) ⇒ no read (${r3.before} before, ${r3.after} after)`, [r3.before, r3.after]); stopTimers(r3.w); }
  const m3 = MC.load('src/server/usage-pool-engine.js', anchored(EN, "  const door = personAsked ? { ok: true } : unpressedReadDoor(target, { road: 'gate', id: session && session._webuiId, session, tick });", `  const door = { ok: true }; ${PLANT('H3')}   // RED CONTROL: the floor in memory only (the release)`, 'the floor in memory'), 'h3');
  plantReset('H3'); const r3r = await restart(m3);
  if (!r3r || !plantRead('H3')) skip('RED CONTROL L3 (the floor in memory only): its plant was never read — not judged');
  else { ok(r3r.after === r3r.before + 1, `RED L3: the floor in memory only — a restart adds a read (${r3r.before} → ${r3r.after})`, [r3r.before, r3r.after]); stopTimers(r3r.w); }
  // L4 — A GATE WHILE A LADDER STANDS ⇒ THE RUNG DOES NOT MOVE
  const stands = async (engine) => {
    const w = world({ engine, probe: deadProbe }); if (!w) return null;
    const q = quiet();
    try {
      const s = w.mkSession('s-l', { _autoResume: true });
      w.eng._scheduleWallProbe(s, w.P, null, 1); const T1 = s._wallProbeTimer;
      await w.eng.beforeAutoResumeFire('s-l', s); await settle(100);
      return { same: !!T1 && s._wallProbeTimer === T1, w };
    } finally { q.done(); }
  };
  const l4 = await stands(engMod);
  if (l4) { ok(l4.same, 'L4: a gate refusing while the account\'s ladder stands joins it — the pending rung is the same timer (never reset)', l4.same); stopTimers(l4.w); }
  const m4 = MC.load('src/server/usage-pool-engine.js', anchored(EN, "  if (L && (L.timer || L.gaveUp || L.reading)) {", `  if ((${PLANT('H4').replace(/;$/, '')}) && false) {   /* RED CONTROL: every gate resets the rung (the release) */`, 'a gate resets the rung'), 'h4');
  plantReset('H4'); const l4r = await stands(m4);
  if (!l4r || !plantRead('H4')) skip('RED CONTROL L4 (a gate resets the rung): its plant was never read — not judged');
  else { ok(!l4r.same, 'RED L4: a gate that resets the ladder moves the pending rung (a new timer)', l4r.same); stopTimers(l4r.w); }
  // L5 — r5863 MUST: A RUNG THAT IS READING IS A STANDING LADDER. Rung 1 answers at once; rung 2's read is SLOW and a gate lands while it
  // is out: the rung number does not fall back (3 after it), and the give-up comes after its rungs, said once
  const slow = async (engine) => {
    let release = null;
    const slowProbe = Object.assign(() => new Promise((res) => { release = () => res(false); }), { refusal: () => null });
    const w = world({ engine, probe: slowProbe }); if (!w) return null;
    const lines = [], o = console.log, ow = console.warn; console.log = (...a) => lines.push(a.join(' ')); console.warn = () => { };
    try {
      const s = w.mkSession('s-slow', { _autoResume: true });
      const rungOf = () => { const L = w.eng._ladderOf(w.M); return L ? L.rung : null; };
      const run = async (gateInside) => { const L = w.eng._ladderOf(w.M); if (!L) return; clearTimeout(L.timer); L.timer = null; const p = w.eng._ladderRung(w.M); await settle(10); if (gateInside) { await w.eng.beforeAutoResumeFire('s-slow', s); await settle(10); } if (release) release(); await p; await settle(10); };
      w.eng._scheduleWallProbe(s, w.P, null, 1);
      await run(false); const rungBefore = rungOf();
      await run(true); const rungAfter = rungOf();
      await run(false);
      const gaveUp = lines.filter((l) => /s-slow: no reset time after \d+ probes — giving up/.test(l)).length;
      return { rungBefore, rungAfter, gaveUp, w };
    } finally { console.log = o; console.warn = ow; }
  };
  const l5 = await slow(engMod);
  if (l5) { ok(l5.rungBefore === 2 && l5.rungAfter === 3 && l5.gaveUp === 1, `L5: a gate landing while a rung's read is out joins the standing ladder — the rung goes 2 → ${l5.rungAfter} (never back), and the give-up after its rungs is said ${l5.gaveUp}×`, l5); stopTimers(l5.w); }
  const m5 = MC.load('src/server/usage-pool-engine.js', anchored(anchored(EN, "  if (L && (L.timer || L.gaveUp || L.reading)) {", `  ${PLANT('H5')} if (L && (L.timer || L.gaveUp)) {   // RED CONTROL: a reading rung is no standing ladder (b7876fbd3)`, 'a reading rung not standing'),
    "  L.nextAt = Date.now() + WALL_PROBE_BACKOFF[attempt];\n  if (L.timer) clearTimeout(L.timer);   // r5863: every write of the ladder's timer clears the one before\n", "  L.nextAt = Date.now() + WALL_PROBE_BACKOFF[attempt];\n", 'the timer written over'), 'h5');
  plantReset('H5'); const l5r = await slow(m5);
  if (!l5r || !plantRead('H5')) skip('RED CONTROL L5 (a reading rung is no standing ladder): its plant was never read — not judged');
  else { ok(l5r.rungAfter !== 3, `RED L5: at b7876fbd3 the gate inside a slow read sets the ladder back to rung 1 — after it the rung is ${l5r.rungAfter}, not 3`, l5r); stopTimers(l5r.w); }
  // L6 — A STAMP THAT DOES NOT LAND STARTS NO READ (the data folder refuses the write; the real auto-resume's door). Its control: the
  // same scene with the folder writable starts ONE read (the leg can fail)
  const noLand = async (refuse) => {
    const w = world({ realAr: true, probe: deadProbe }); if (!w) return null;
    const q = quiet();
    try { const s = w.mkSession('s-nd', { _autoResume: true }); if (refuse) fs.chmodSync(w.dataDir, 0o500); try { await w.eng.beforeAutoResumeFire('s-nd', s); await settle(100); } finally { if (refuse) fs.chmodSync(w.dataDir, 0o700); } return { asks: w.asks.length, w }; } finally { q.done(); }
  };
  if (typeof process.getuid === 'function' && process.getuid() === 0) skip('L6 (a stamp that does not land starts no read): run as root, a chmod cannot refuse the write — not judged');
  else {
    const l6 = await noLand(true), l6c = await noLand(false);
    if (l6 && l6c) { ok(l6.asks === 0 && l6c.asks === 1, `L6: a stamp that does not reach the disk (the data folder refuses it) starts no read (${l6.asks} asked); the same gate with the folder writable reads once (${l6c.asks})`, { refused: l6.asks, writable: l6c.asks }); stopTimers(l6.w); stopTimers(l6c.w); }
  }
  // L7 — A FILED READING WAKES A GIVEN-UP LADDER (r5811): the give-up holds until a filed reading changes the verdict
  const wake = async (engine) => {
    const w = world({ engine, probe: deadProbe }); if (!w) return null;
    const q = quiet();
    try {
      const s = w.mkSession('s-g', { _autoResume: true });
      w.eng._scheduleWallProbe(s, w.P, null, 4);   // past its rungs: given up at once
      const given = !!(w.eng._ladderOf(w.M) || {}).gaveUp;
      const W = require(path.join(REPO, 'src/usage-cache-write.js')), now = Date.now(), ns = Math.floor(now / 1000);
      W.writeCacheObject({ cacheDir: path.join(w.dataDir, 'usage-cache'), key: w.M, obj: { fetchedAt: now, source: 'on-demand', fiveHour: { utilization: 0.1, resetsAt: ns + 3600 }, sevenDay: { utilization: 0.2, resetsAt: ns + 3 * 86400 } }, measuredAt: now, source: 'on-demand', backend: 'claude' });
      await settle(30);
      return { given, armed: w.arms.some((a) => a.sid === 's-g' && /usable again/.test(a.why || '')), gone: !w.eng._ladderOf(w.M), w };
    } finally { q.done(); }
  };
  const l7 = await wake(engMod);
  if (l7) { ok(l7.given && l7.armed && l7.gone, 'L7: a given-up ladder is woken by a filed reading that makes the account usable — the wait armed («account usable again»), the ladder gone', l7); stopTimers(l7.w); }
  const m7 = MC.load('src/server/usage-pool-engine.js', anchored(EN, "usageWrite.onLanesRead(ladderHearsFiled);", `${PLANT('H7')} /* RED CONTROL: no wake after the give-up */`, 'no wake'), 'h7');
  plantReset('H7'); const l7r = await wake(m7);
  if (!l7r || !plantRead('H7')) skip('RED CONTROL L7 (no wake after the give-up): its plant was never read — not judged');
  else { ok(l7r.given && !l7r.armed, 'RED L7: without the wake the give-up stands through a reading that says the account is usable — nothing armed', l7r); stopTimers(l7r.w); }
  // L8 — THE LINK'S HOLD IS A TIME TOO (r5863 (4)): the pool's verdict names another member while the conversation's link stays on the
  // spent one, no reset known. The scene's copy takes the switch and the re-decision out so the link stays (as test-auto-resume-loop §4i
  // reaches this branch); the branch itself is the product's: the arm re-armed ONCE, to after the account's next rung, and said
  const cutSwitch = (src) => anchored(anchored(src, "() => { maybePoolAutoSwitch(session, { now }); }, whose", "() => { /* the scene: the switch out (the link stays) */ }, whose", 'the switch out'),
    "        maybePoolAutoSwitch(session, { now: at, force: true });\n", "        /* the scene: the re-decision out */\n", 'the re-decision out');
  const linkScene = async (engine) => {
    const w = world({ engine, probe: deadProbe }); if (!w) return null;
    const M2 = w.am.createSubscription({ name: 'Member Two' }).id;
    fs.writeFileSync(path.join(w.am.subDir(M2), '.credentials.json'), CREDS(M2), { mode: 0o600 });
    w.am.updatePool(w.P, { members: [w.M, M2] });
    const W = require(path.join(REPO, 'src/usage-cache-write.js')), now = Date.now(), ns = Math.floor(now / 1000);
    W.writeCacheObject({ cacheDir: path.join(w.dataDir, 'usage-cache'), key: M2, obj: { fetchedAt: now, source: 'on-demand', fiveHour: { utilization: 0.1, resetsAt: ns + 3600 }, sevenDay: { utilization: 0.2, resetsAt: ns + 3 * 86400 } }, measuredAt: now, source: 'on-demand', backend: 'claude' });
    const lines = [], o = console.log, ow = console.warn; console.log = (...a) => lines.push(a.join(' ')); console.warn = () => { };
    try {
      const s = w.mkSession('s-link', { _autoResume: true });
      const sent = await w.eng.beforeAutoResumeFire('s-link', s);
      const L = w.eng._ladderOf(w.M), arm = w.arms.find((x) => x.sid === 's-link') || null;
      return { sent, held: lines.some((l) => /s-link: continue held at the fire — .*the member its link names, cannot serve/.test(l)), arm, nextAt: L ? L.nextAt : null, w };
    } finally { console.log = o; console.warn = ow; }
  };
  const ENL = cutSwitch(EN);
  const l8 = await linkScene(MC.load('src/server/usage-pool-engine.js', ENL, 'h8scene'));
  if (l8) { ok(l8.sent === false && l8.held && !!l8.arm && l8.nextAt !== null && l8.arm.until >= l8.nextAt + 89e3 && /checked again after the account's next probe/.test(l8.arm.why || ''), `L8: the link's hold with no reset known re-arms the arm ONCE, to after the account's next rung (${l8.arm ? Math.round((l8.arm.until - Date.now()) / 60e3) + ' min' : 'not armed'}), and says so`, { sent: l8.sent, held: l8.held, arm: l8.arm, nextAt: l8.nextAt }); stopTimers(l8.w); }
  const m8 = MC.load('src/server/usage-pool-engine.js', anchored(ENL, "      else holdToLadder(id, session, scope, model, lv.reason, withChecking(armCauseFor(lv, null, null, 0), session));   // r5806 law A: the link's hold, a time too",
    `      else { ${PLANT('H9')} scheduleWallProbe(session, scope, model, 1, { once: true }); }   // RED CONTROL: the release's link hold — no re-arm`, 'the release link hold'), 'h8');
  plantReset('H9'); const l8r = await linkScene(m8);
  if (!l8r || !plantRead('H9')) skip('RED CONTROL L8 (the release\'s link hold, no re-arm): its plant was never read — not judged');
  else { ok(l8r.held && !l8r.arm, 'RED L8: the release\'s link hold arms nothing — the due arm stays due and is gated again at every tick', { held: l8r.held, arm: l8r.arm }); stopTimers(l8r.w); }
  // (1) A PERSON's PRESS IS COUNTED AGAINST NOTHING: «Resume all» pressed (a press its door minted, attended) through the REAL auto-resume
  // and the REAL gate — the gate's read is the press's own (asked), and no unpressed stamp moves (auto-resume.json carries none)
  const PRESS = require(path.join(REPO, 'src/write-origin.js')).pressOf({ headers: { 'sec-fetch-site': 'same-origin' } });
  const pressAll = async (arMod) => {
    const w = world({ realAr: true, probe: deadProbe, arMod, arDeps: { authorizeSpendBatch: (items) => ({ ok: true, attended: true, holds: items.map((x) => ({ sessionId: x.id, identity: x.identity, hold: null })) }), noteBatchSpend() { }, renewSpend() { }, releaseSpend() { }, wallVerdict: () => ({ usable: true, blockedUntil: 0 }), bulkPaceMs: 5 } });
    if (!w) return null;
    const q = quiet();
    try {
      w.mkSession('s-press', { _autoResume: true, _stoppedBy: { kind: 'overload', at: Date.now() - 3600e3 } });
      const r0 = w.ar().resumeBatch({ pressed: PRESS });
      const until2 = Date.now() + 4000;
      while (Date.now() < until2 && r0 && r0.batchId && !(w.ar().batchStatus(r0.batchId) || {}).done) await settle(10);
      await settle(50);
      let stamp = null; try { const raw = JSON.parse(fs.readFileSync(path.join(w.dataDir, 'auto-resume.json'), 'utf8')); stamp = raw && raw.reads ? raw.reads[w.M] || null : null; } catch { }
      return { batch: r0 && r0.batchId ? w.ar().batchStatus(r0.batchId) : r0, asks: w.asks.length, stamp, w };
    } finally { q.done(); }
  };
  const p1 = await pressAll(null);
  if (p1) { ok(p1.asks >= 1 && p1.stamp === null, `(1) «Resume all» pressed: the gate reads as the person's press (${p1.asks} asked) and moves no unpressed stamp (auto-resume.json: ${p1.stamp === null ? 'none' : p1.stamp})`, { asks: p1.asks, stamp: p1.stamp, refused: p1.batch && p1.batch.refused }); stopTimers(p1.w); }
  const AR0 = read('src/server/auto-resume.js'), MA = mutantCopies('usage-reads-off-r5863-ar', REPO);
  const a1 = MA.load('src/server/auto-resume.js', anchored(AR0, "beforeFire(e.id, session, v && v.attended ? { personAsked: true } : undefined)", `(${PLANT('H8').slice(0, -1)}, beforeFire(e.id, session))`, 'the press as an unpressed read'), 'a1');
  plantReset('H8'); const p1r = await pressAll(a1);
  if (!p1r || !plantRead('H8')) skip('RED CONTROL (1) (the press gated as nobody\'s): its plant was never read — not judged');
  else { ok(p1r.stamp !== null, `RED (1): at b7876fbd3 the bulk resume gates the press as nobody's — its read stamps the account's unpressed floor (${p1r.stamp})`, { stamp: p1r.stamp }); stopTimers(p1r.w); }
}


// ── ⑥b THE LADDER-STATE FOLLOW (r5957 / r6022 / r6130): a stamp the tick's bound refuses, no reader no stamp, the read's bound, the
// give-up's count, and the ladder resumed after a restart — each leg counts the usage door's asks; each RED an anchored copy on its plant
console.log('— ⑥b the ladder-state follow: one bound a tick, no reader no stamp, a read that never answers, the ladder across a restart');
{
  const EN = read('src/server/usage-pool-engine.js'), MC = mutantCopies('usage-reads-off-ladder-state', REPO);
  const settle = (ms = 40) => new Promise((r) => setTimeout(r, ms));
  const deadProbe = Object.assign(async () => false, { refusal: () => null });
  const SWr = require(path.join(REPO, 'src/store-writer.js')).storeWriter();
  const stampOf = (w) => { try { const raw = JSON.parse(fs.readFileSync(path.join(w.dataDir, 'auto-resume.json'), 'utf8')); return raw && raw.reads ? raw.reads[w.M] || null : null; } catch { return null; } };
  // (a) r6130: A STAMP THE TICK's BOUND REFUSES ⇒ NO READ, and the gate asks again next tick (no veto, no re-arm)
  { const w = world({ realAr: true, probe: deadProbe }); if (w) { const q = quiet(); let v = null, asks = null, arms0 = null, arms1 = null;
      try { const s = w.mkSession('s-dl', { _autoResume: true }); arms0 = w.arms.length; v = await w.eng.beforeAutoResumeFire('s-dl', s, { tick: { bound: 1000, held: 1000, left: { stamp: 0, record: 0 } } }); await settle(); asks = w.asks.length; arms1 = w.arms.length; } finally { q.done(); }
      ok(v === false && asks === 0 && stampOf(w) === null && arms1 === arms0, `(a) r6130 / r6226: a stamp asked when the tick's fires have held its whole bound lands nothing and starts no read (${asks} asked, no stamp); the gate answers «not now» with no re-arm (the next tick asks again)`, { v, asks, stamp: stampOf(w), arms: arms1 - arms0 }); stopTimers(w); } }
  // (b) r6130: NO READER, NO STAMP — no reader wired for the account's road: the gate stamps nothing and reads nothing
  const noReaderRun = async (engine) => { const w = world({ realAr: true, engine, noReader: true }); if (!w) return null; const q = quiet();
    try { const s = w.mkSession('s-nr', { _autoResume: true }); await w.eng.beforeAutoResumeFire('s-nr', s); await settle(); return { stamp: stampOf(w), w }; } finally { q.done(); } };
  const nr = await noReaderRun(engMod);
  if (nr) { ok(nr.stamp === null, '(b) r6130: no reader wired for the account\'s road — the gate\'s door stamps NOTHING (auto-resume.json carries no stamp: no floor taken for a read that cannot start)', nr.stamp); stopTimers(nr.w); }
  const mNR = MC.load('src/server/usage-pool-engine.js', anchored(EN, "  if (!quotaReaderWired(target, session)) return { ok: false, why: 'no-reader' };", `  ${PLANT('LS1')}   // RED CONTROL: the door stamps before it knows a reader`, 'no reader check'), 'ls1');
  plantReset('LS1'); const nrr = await noReaderRun(mNR);
  if (!nrr || !plantRead('LS1')) skip('RED CONTROL (b) (the door stamps before it knows a reader): its plant was never read — not judged');
  else { ok(nrr.stamp !== null, `RED (b): a door that stamps before it knows a reader takes the account's floor for a read that never starts (${nrr.stamp})`, nrr.stamp); stopTimers(nrr.w); }
  // (c) THE READ's BOUND (the page's V2): a rung whose read never answers is let go after its bound — the mark clears, the ladder moves on
  const neverRun = async (engine) => { const never = Object.assign(() => new Promise(() => { }), { refusal: () => null }); const w = world({ engine, probe: never }); if (!w) return null; const q = quiet();
    try { const s = w.mkSession('s-nv', { _autoResume: true }); w.eng._ladderReadBound && w.eng._ladderReadBound(60); w.eng._scheduleWallProbe(s, w.P, null, 1); const L = w.eng._ladderOf(w.M); clearTimeout(L.timer); L.timer = null;
      const p = w.eng._ladderRung(w.M); await Promise.race([p, settle(400)]); const L2 = w.eng._ladderOf(w.M); return { reading: !!(L2 && L2.reading), rung: L2 ? L2.rung : null, w }; } finally { w.eng._ladderReadBound && w.eng._ladderReadBound(0); q.done(); } };
  const nv = await neverRun(engMod);
  if (nv) { ok(!nv.reading && nv.rung === 2, `(c) a rung whose read never answers is let go after its bound: the reading mark cleared, the ladder at its next rung (${nv.rung})`, { reading: nv.reading, rung: nv.rung }); stopTimers(nv.w); }
  // (d) THE GIVE-UP COUNTS READS, never rungs (the page's V6): a ladder started at rung 1 by a gate reads 3 times, says «after 3 probes»
  { const w = world({ probe: deadProbe }); if (w) { const lines = [], o = console.log, ow = console.warn; console.log = (...a) => lines.push(a.join(' ')); console.warn = () => { };
      try { const s = w.mkSession('s-gw', { _autoResume: true }); w.eng._scheduleWallProbe(s, w.P, null, 1);
        for (let i = 0; i < 3; i++) { const L = w.eng._ladderOf(w.M); if (!L || L.gaveUp) break; clearTimeout(L.timer); L.timer = null; await w.eng._ladderRung(w.M); await settle(); }
      } finally { console.log = o; console.warn = ow; }
      const said = lines.find((l) => /s-gw: no reset time after \d+ probes/.test(l)) || '';
      ok(/after 3 probes/.test(said), `(d) the give-up counts the reads asked: a ladder from rung 1 read 3 times says «${(said.match(/after \d+ probes/) || [''])[0]}»`, said); stopTimers(w); } }
  // (e) THE LADDER ACROSS A RESTART (r5957): rung 1 read; the hub restarts (its memory gone, auto-resume read again from disk); the gate
  // of the ladder's own conversation reads NOTHING and the ladder is RESUMED at rung 2 (never rung 1 again)
  const restartRun = async (engine) => { const w = world({ realAr: true, engine, probe: deadProbe }); if (!w) return null; const q = quiet();
    const realNow = Date.now; let t = realNow(); Date.now = () => t;   // the gate comes after the read's floor (60 s): only the ladder can hold it
    try { const s = w.mkSession('s-rs', { _autoResume: true }); w.eng._scheduleWallProbe(s, w.P, null, 1); const L = w.eng._ladderOf(w.M); clearTimeout(L.timer); L.timer = null; await w.eng._ladderRung(w.M); await settle();
      const before = w.asks.length; require(path.join(REPO, 'src/store-writer.js')).storeWriter().flushSync([path.join(w.dataDir, 'auto-resume.json')]);
      w.eng._forgetLadders(); w.restartAr(); w.eng._forgetPreFireFloor?.(); t += 2 * 60e3;
      await w.eng.beforeAutoResumeFire('s-rs', s); await settle();
      const L2 = w.eng._ladderOf(w.M); return { gateReads: w.asks.length - before, resumed: !!(L2 && L2.resumed), rung: L2 ? L2.rung : null, w }; } finally { Date.now = realNow; q.done(); } };
  const rs = await restartRun(engMod);
  if (rs) { ok(rs.gateReads === 0 && rs.resumed && rs.rung === 2, `(e) across a restart the ladder resumes at its rung (${rs.rung}), and its own conversation's gate reads nothing (${rs.gateReads}) — never rung 1 again`, { gateReads: rs.gateReads, resumed: rs.resumed, rung: rs.rung }); stopTimers(rs.w); }
  const mRS = MC.load('src/server/usage-pool-engine.js', anchored(EN, "  if (!st || !Array.isArray(st.ids)) return null;", `  ${PLANT('LS2')} return null;   // RED CONTROL: the ladder in memory only (the release)`, 'memory only'), 'ls2');
  plantReset('LS2'); const rsr = await restartRun(mRS);
  if (!rsr || !plantRead('LS2')) skip('RED CONTROL (e) (the ladder in memory only): its plant was never read — not judged');
  else { ok(rsr.gateReads === 1 && !rsr.resumed, `RED (e): with the ladder in memory only a restart reads again (${rsr.gateReads}) and starts a new ladder — about one read every 32 min for a hub restarted that often`, { gateReads: rsr.gateReads, rung: rsr.rung }); stopTimers(rsr.w); }
  // (f) AFTER THE GIVE-UP, ACROSS A RESTART: the given-up ladder resumes given up — its conversation's gate reads nothing
  { const w = world({ realAr: true, probe: deadProbe }); if (w) { const q = quiet(); let reads = null;
      try { const s = w.mkSession('s-rg', { _autoResume: true }); w.eng._scheduleWallProbe(s, w.P, null, 4); require(path.join(REPO, 'src/store-writer.js')).storeWriter().flushSync([path.join(w.dataDir, 'auto-resume.json')]);
        w.eng._forgetLadders(); w.restartAr(); w.eng._forgetPreFireFloor?.(); const b = w.asks.length; await w.eng.beforeAutoResumeFire('s-rg', s); await settle(); reads = w.asks.length - b; } finally { q.done(); }
      ok(reads === 0, `(f) a given-up ladder resumes given up after a restart: its own conversation's gate reads nothing (${reads})`, reads); stopTimers(w); } }
  // (g) r6279 (1): A RESTART WHILE A RUNG's READ IS OUT — at the read's start the ladder is saved as it WILL stand if the read changes
  // nothing (the next rung at its time): the resumed ladder reads no sooner than that rung would have; its conversation's gate reads nothing
  const midReadRun = async (engine) => { const never = Object.assign(() => new Promise(() => { }), { refusal: () => null }); const w = world({ realAr: true, engine, probe: never }); if (!w) return null; const q = quiet();
    const realNow = Date.now; let t = realNow(); Date.now = () => t;
    try { const s = w.mkSession('s-mr', { _autoResume: true }); w.eng._scheduleWallProbe(s, w.P, null, 1); const L = w.eng._ladderOf(w.M); clearTimeout(L.timer); L.timer = null;
      t = L.nextAt || t; const t0 = t, a0 = w.asks.length; w.eng._ladderRung(w.M); for (let i = 0; i < 200 && w.asks.length === a0; i++) await settle(10); await settle(); const started = w.asks.length - a0;   // rung 1 at its own time; its read never answers (on a loaded machine it begins later than one settle)
      require(path.join(REPO, 'src/store-writer.js')).storeWriter().flushSync([path.join(w.dataDir, 'auto-resume.json')]);
      w.eng._forgetLadders(); w.restartAr(); w.eng._forgetPreFireFloor?.(); t += 61e3;   // the hub restarts while the read is out
      const before = w.asks.length; await w.eng.beforeAutoResumeFire('s-mr', s); await settle();
      const L2 = w.eng._ladderOf(w.M); return { started, gateReads: w.asks.length - before, resumed: !!(L2 && L2.resumed), rung: L2 ? L2.rung : null, readIn: L2 ? L2.nextAt - t : null, sinceRead: L2 ? L2.nextAt - t0 : null, w }; } finally { Date.now = realNow; q.done(); } };
  const mr = await midReadRun(engMod);
  if (mr) { ok(mr.started === 1 && mr.gateReads === 0 && mr.resumed && mr.rung === 2 && mr.sinceRead >= 3600e3, `(g) r6279: a restart while rung 1's read is out resumes the ladder at rung 2, its read ${Math.round(mr.sinceRead / 60e3)} min after the one that was out (never sooner than rung 2 would have), and its own conversation's gate reads nothing (${mr.gateReads})`, { started: mr.started, gateReads: mr.gateReads, rung: mr.rung, readIn: mr.readIn, sinceRead: mr.sinceRead }); stopTimers(mr.w); }
  const mMR = MC.load('src/server/usage-pool-engine.js', anchored(EN, "  { const nx = L.rung + 1; L.after = nx < WALL_PROBE_BACKOFF.length ? { rung: nx, nextAt: L.readAt + ladderReadBoundMs + WALL_PROBE_BACKOFF[nx] } : { gaveUp: true }; }", `  ${PLANT('LS3')}   // RED CONTROL: the rung's own past time saved at the read's start (the tip b1efb2c31)`, 'the read start saves the current rung'), 'ls3');
  plantReset('LS3'); const mrr = await midReadRun(mMR);
  if (!mrr || !plantRead('LS3')) skip('RED CONTROL (g) (the read start saves the current rung): its plant was never read — not judged');
  else { ok(mrr.rung === 1 && mrr.readIn <= 60e3, `RED (g): saved with the rung's own past time, a restart while its read is out reads the SAME rung again ${Math.round(mrr.readIn / 1e3)} s after the boot`, { rung: mrr.rung, readIn: mrr.readIn }); stopTimers(mrr.w); }
}


// ── ⑦ r5819 / r5879 THE CONTINUE IS THE TEST where an account cannot bill: each scene is the REAL road (a limit event through the engine's
// recordRateLimitEvent and the turn's end — it files the overage record, the stop with its refusal time and the arm), each leg counts the
// usage door's asks at the wall and at the continue's gate; each RED an anchored copy, judged on its plant ────────────────────────────────
console.log('— ⑦ r5879: no read before a continue onto an account that cannot bill (a fact as young as the wall)');
if (!LADDER) console.log('  · B-7e49 (主开发 r8156): (m) and (n) — a stored record read by its kind, r6104, judged fast by test-rate-limit-capture — run in the heavy row test-usage-reads-off-ladder');
{
  const EN = read('src/server/usage-pool-engine.js'), MC = mutantCopies('usage-reads-off-r5879', REPO);
  const deadProbe = Object.assign(async () => false, { refusal: () => null });
  const DISABLED = { overageStatus: 'rejected', overageDisabledReason: 'org_level_disabled', isUsingOverage: false };
  // r6072 (3): every wait of ⑦ waits FOR its fact, bounded (no fixed sleep)
  const factIn = async (pred, ms = 5000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (pred()) return true; await new Promise((r) => setTimeout(r, 5)); } return !!pred(); };
  const SA = require(path.join(REPO, 'src/spend-authorizer.js')), W7 = require(path.join(REPO, 'src/usage-cache-write.js')), SB7 = require(path.join(REPO, 'src/stopped-by.js'));
  const tryScene = async (engine, { wallOverage = null, earlierOverage = null, afterWall = null, cache = 'known-reset', plantOverage = null, oldStop = false } = {}) => {
    const sent = []; let auth = 0, holds = 0;
    const w = world({ realAr: true, engine, probe: deadProbe, cache, arDeps: { sendToSession: (id) => { sent.push(id); return true; }, authorizeSpend: (id, s0, ident, o) => { auth++; if (o && o.hold) holds++; return { ok: true }; } } }); if (!w) return null;
    const realNow = Date.now; let t = realNow(); Date.now = () => t;
    try {
      const q = quiet();
      try {
        const s = w.mkSession('s-t', { _autoResume: true });
        if (plantOverage) W7.writeCacheObject({ cacheDir: path.join(w.dataDir, 'usage-cache'), key: w.M, obj: { fetchedAt: t - 3600e3, source: 'on-demand', overage: plantOverage }, measuredAt: t - 3600e3, source: 'on-demand', backend: 'claude' });   // a record an older hub wrote (no statusAt), through the write path
        if (earlierOverage) { t -= 3600e3; w.eng.recordRateLimitEvent(s, { type: 'rate_limit_event', rate_limit_info: { status: 'allowed', rateLimitType: 'seven_day', used_percentage: 30, ...earlierOverage } }); t += 3600e3; }
        const ns = Math.floor(t / 1000);
        w.eng.recordRateLimitEvent(s, { type: 'rate_limit_event', rate_limit_info: { status: 'rejected', rateLimitType: 'five_hour', resetsAt: ns + 600, ...(wallOverage || {}) } });
        w.eng.noteTurnEnd(s);
        await factIn(() => { const L = w.eng._ladderOf(w.M); return !!s._stoppedBy && !!(w.ar().statusFor('s-t') || {}).armed && (!L || (!L.reading && (!L.timer || !!L.readAt))); });   // the stop, the arm, an entry read done
        if (oldStop) s._stoppedBy = SB7.normalizeStoppedBy({ ...s._stoppedBy, refusedAt: undefined });   // a stop an older hub kept (its meta restored: no refusal time)
        const atWall = w.asks.length, stop = s._stoppedBy || null, armAt = (w.ar().statusFor('s-t') || {}).resetsAt || null, wallReset = (ns + 600) * 1000;
        if (afterWall) { t += 60e3; w.eng.recordRateLimitEvent(s, { type: 'rate_limit_event', rate_limit_info: { status: 'allowed', rateLimitType: 'seven_day', used_percentage: 30, ...afterWall } }); }
        for (let i = 0; i < 4; i++) { t += 5 * 60e3; w.ar().tick(t); await factIn(() => !s._arFiring); }
        await factIn(() => !s._arFiring);
        let mode = null; try { mode = SA.overageState(JSON.parse(fs.readFileSync(path.join(w.dataDir, 'usage-cache', w.M + '.json'), 'utf8'))).mode; } catch { }
        return { atWall, atGate: w.asks.length - atWall, sent: sent.length, refusedAt: stop && stop.refusedAt, mode, armAt, wallReset, auth, holds, w };
      } finally { q.done(); }
    } finally { Date.now = realNow; }
  };
  // (a) + (c): the wall's own refusal states «overage disabled» — no entry read at the wall, no read before the continue, the continue sent
  const A = await tryScene(engMod, { wallOverage: DISABLED });
  if (A) { ok(A.holds === 1 && A.auth === 2, `(a) the money gate is asked for the blind continue as for every continue — its probe before the gate and ONE charge (${A.holds} hold of ${A.auth} asks): a turn nobody typed, counted as one`, { asks: A.auth, holds: A.holds }); }
  if (A) { ok(A.atWall === 0 && A.atGate === 0 && A.sent === 1 && A.refusedAt > 0, `(a)(c) an account that cannot bill, stated by the wall itself: ${A.atWall} read at the wall (the entry check reads nothing), ${A.atGate} before the continue, the continue sent ${A.sent}× — the continue is the test`, { atWall: A.atWall, atGate: A.atGate, sent: A.sent, refusedAt: A.refusedAt }); stopTimers(A.w); }
  const mA = MC.load('src/server/usage-pool-engine.js', anchored(EN, "  if (!personAsked && cannotBillSinceWall(target, session) && quotaVerdictFor(target, { model: sessionModelFor(session), session }).usable === true) {", `  if ((${PLANT('T1').slice(0, -1)}, false)) { /* RED CONTROL: the read before every continue */`, 'no skip'), 't1');
  plantReset('T1'); const Ar = await tryScene(mA, { wallOverage: DISABLED });
  if (!Ar || !plantRead('T1')) skip('RED CONTROL (a) (the read before every continue): its plant was never read — not judged');
  else { ok(Ar.atGate === 1, `RED (a): without the skip the gate reads before the continue (${Ar.atGate})`, Ar.atGate); stopTimers(Ar.w); }
  const mC = MC.load('src/server/usage-pool-engine.js', anchored(EN, "      if (!tryTest && Date.now() - (_wallVerifyAt.get(scope) || 0) > 10 * 60e3) {", `      if ((${PLANT('T2').slice(0, -1)}, true) && Date.now() - (_wallVerifyAt.get(scope) || 0) > 10 * 60e3) {   // RED CONTROL: the entry check kept`, 'entry check kept'), 't2');
  plantReset('T2'); const Cr = await tryScene(mC, { wallOverage: DISABLED });
  if (!Cr || !plantRead('T2')) skip('RED CONTROL (c) (the entry check kept): its plant was never read — not judged');
  else { ok(Cr.atWall === 1, `RED (c): with the entry check kept the wall reads (${Cr.atWall})`, Cr.atWall); stopTimers(Cr.w); }
  // (d): A WALL THAT KEEPS REFUSING — every try refused again, each refusal stating a new reset 30 min on: two hours ⇒ one try a stated
  // reset (never a try a tick), no read at all, and the arm after a refused try carries the chip's facet «tried»
  const keepsRefusing = async (engine) => {
    const sent = []; let owed = false, stated = 0, early = 0;
    const w = world({ realAr: true, engine, probe: deadProbe, cache: 'known-reset', arDeps: { sendToSession: (id) => { sent.push(id); if (Date.now() < stated) early++; owed = true; return true; } } }); if (!w) return null;
    const realNow = Date.now; let t = realNow(); Date.now = () => t;
    const refuse = (s, inMin) => { stated = (Math.floor(t / 1000) + inMin * 60) * 1000; w.eng.recordRateLimitEvent(s, { type: 'rate_limit_event', rate_limit_info: { status: 'rejected', rateLimitType: 'five_hour', resetsAt: Math.floor(t / 1000) + inMin * 60, ...DISABLED } }); w.eng.noteTurnEnd(s); };
    try {
      const q = quiet();
      let tried = false, resets = 1;
      try {
        const s = w.mkSession('s-k', { _autoResume: true });
        refuse(s, 10); await factIn(() => !!(w.ar().statusFor('s-k') || {}).armed);
        for (let i = 0; i < 24; i++) {
          t += 5 * 60e3; w.ar().tick(t); await factIn(() => !s._arFiring);
          if (owed) { owed = false; s._isStreaming = false; refuse(s, 30); resets++; await factIn(() => !!(w.ar().statusFor('s-k') || {}).armed); const st = w.ar().statusFor('s-k'); if (st && st.cause && st.cause.tried) tried = true; }
        }
        await factIn(() => !s._arFiring);
      } finally { q.done(); }
      return { tries: sent.length, resets, early, reads: w.asks.length, tried, w };
    } finally { Date.now = realNow; }
  };
  const D = await keepsRefusing(engMod);
  if (D) { ok(D.reads === 0 && D.early === 0 && D.tries >= 3 && D.tries <= 5 && D.tried, `(d) a wall that keeps refusing for two hours: ${D.tries} tries, each at or after the reset its refusal stated (${D.early} early: one a reset, never one a tick), ${D.reads} reads, the chip's «tried» facet on the arm`, { tries: D.tries, resets: D.resets, early: D.early, reads: D.reads, tried: D.tried }); stopTimers(D.w); }
  // (d)'s count is the breaker's and the shot per wall's (auto-resume, unchanged): a copy that arms the try at once still tries none early
  // (measured at 7b88f823e: 0 of 4) — so its RED is the chip's facet, the one thing this unit adds to a refused try
  const mD = MC.load('src/server/usage-pool-engine.js', anchored(EN, "      if (tryTest && ourFire) armOpts.cause = { ...(armOpts.cause || {}), tried: true };", `      ${PLANT('T5')}   // RED CONTROL: a refused try without its «tried» facet`, 'no tried facet'), 't5');
  plantReset('T5'); const Dr = await keepsRefusing(mD);
  if (!Dr || !plantRead('T5')) skip('RED CONTROL (d) (a refused try without its «tried» facet): its plant was never read — not judged');
  else { ok(!Dr.tried, `RED (d): without the facet the chip of a refused try cannot say «tried at the reset» (tried: ${Dr.tried})`, { tried: Dr.tried }); stopTimers(Dr.w); }
  // (b): overage ALLOWED (it can be charged), and a record that states nothing (unknown) — each keeps its one read before the continue
  const B1 = await tryScene(engMod, { wallOverage: { overageStatus: 'allowed', isUsingOverage: false } });
  const B2 = await tryScene(engMod, {});
  if (B1 && B2) { ok(B1.atGate === 1 && B2.atGate === 1, `(b) an account that can be charged (${B1.atGate} read) and one whose paying state is unknown (${B2.atGate} read) keep the one read before the continue`, { allowed: B1.atGate, unknown: B2.atGate }); stopTimers(B1.w); stopTimers(B2.w); }
  const mB = MC.load('src/server/usage-pool-engine.js', anchored(EN, "    if (!key || pressPayingRefusal(key) !== null) return false;", `    if (!key) return false; return (${PLANT('T3').slice(0, -1)}, true);   // RED CONTROL: the skip by default — every account read as «cannot bill»`, 'skip by default'), 't3');
  plantReset('T3'); const Br = await tryScene(mB, { wallOverage: { overageStatus: 'allowed', isUsingOverage: false } });
  if (!Br || !plantRead('T3')) skip('RED CONTROL (b) (the skip by default): its plant was never read — not judged');
  else { ok(Br.atGate === 0, `RED (b): the skip by default takes the read away from an account that can be charged (${Br.atGate})`, Br.atGate); stopTimers(Br.w); }
  // (f) r5879 (1): an OLD «disabled» record (stated an hour before the wall; the wall's own event states no overage status) is unknown
  const F = await tryScene(engMod, { earlierOverage: DISABLED, wallOverage: { isUsingOverage: false } });
  if (F) { ok(F.atGate === 1, `(f) a «disabled» record older than the wall counts as unknown — one read before the continue (${F.atGate})`, F.atGate); stopTimers(F.w); }
  const mF = MC.load('src/server/usage-pool-engine.js', anchored(EN, "    return statedAt > 0 && wallAt > 0 && statedAt >= wallAt - CANNOT_BILL_SLACK_MS;", `    return (${PLANT('T4').slice(0, -1)}, true);   // RED CONTROL: the skip taken on an old record`, 'old record'), 't4');
  plantReset('T4'); const Fr = await tryScene(mF, { earlierOverage: DISABLED, wallOverage: { isUsingOverage: false } });
  if (!Fr || !plantRead('T4')) skip('RED CONTROL (f) (the skip taken on an old record): its plant was never read — not judged');
  else { ok(Fr.atGate === 0, `RED (f): the skip taken on an old «disabled» record reads nothing before the continue (${Fr.atGate})`, Fr.atGate); stopTimers(Fr.w); }
  // (h) r6072 (2): ARMED TO THE RESET THIS REFUSAL STATED, a cached later block of another window beside it (the week, two days on); the
  // gate at that reset keeps its one read (the wall's own window does not hold the verdict alone: r6072 (1))
  const H = await tryScene(engMod, { wallOverage: DISABLED, cache: 'far-week' });
  if (H) { ok(H.armAt === H.wallReset && H.atGate === 1, `(h) the refused try is armed to the reset its own refusal stated (${H.armAt === H.wallReset ? 'that reset' : new Date(H.armAt || 0).toISOString()}), not the week's cached block two days on; at it the gate keeps its one read (${H.atGate})`, { armAt: H.armAt, wallReset: H.wallReset, atGate: H.atGate }); stopTimers(H.w); }
  const mH = MC.load('src/server/usage-pool-engine.js', anchored(EN, "    const target = tryTest ? evReset : (v.blockedUntil || evReset);", `    const target = (${PLANT('T7').slice(0, -1)}, v.blockedUntil || evReset);   /* RED CONTROL: armed to the cached block */`, 'cached block'), 't7');
  plantReset('T7'); const Hr = await tryScene(mH, { wallOverage: DISABLED, cache: 'far-week' });
  if (!Hr || !plantRead('T7')) skip('RED CONTROL (h) (armed to the cached block): its plant was never read — not judged');
  else { ok(Hr.armAt !== Hr.wallReset, `RED (h): armed to the cached later block, the try waits for the week (${new Date(Hr.armAt || 0).toISOString()})`, { armAt: Hr.armAt, wallReset: Hr.wallReset }); stopTimers(Hr.w); }
  // (i) a «disabled» record with NO time (an older hub wrote it), the wall stating no overage: ONE read; (j) a stop with NO refusal time: ONE read
  const I = await tryScene(engMod, { plantOverage: { status: 'rejected', disabledReason: 'org_level_disabled', inUse: false } });
  const J = await tryScene(engMod, { wallOverage: DISABLED, oldStop: true });
  if (I && J) { ok(I.atGate === 1 && J.atGate === 1, `(i) a «disabled» record with no time ⇒ ${I.atGate} read; (j) a stop with no refusal time ⇒ ${J.atGate} read — «unknown» keeps the one read`, { i: I.atGate, j: J.atGate }); stopTimers(I.w); stopTimers(J.w); }
  // r6072 (2): THE CHIP's WORDS OF A REFUSED TRY ARE DRAWN ONCE — one sentence in the status bar, one row in each of zh / ja, from the
  // server's facet (cause.tried); no second drawing of them anywhere
  { const CSB = read('src/lib/chat-status-bar.js'), ZH = read('src/lib/i18n-zh.js'), JA = read('src/lib/i18n-ja.js'), K = 'Tried at the reset; the account is still limited. Next try at {t}, the time its limit states.';
    const n = (x) => x.split(K).length - 1;
    ok(n(CSB) === 1 && n(ZH) === 1 && n(JA) === 1 && /a\.cause && a\.cause\.tried/.test(CSB), `the chip's words of a refused try are drawn ONCE (the status bar ${n(CSB)}, zh ${n(ZH)}, ja ${n(JA)}), from the server's facet`, { csb: n(CSB), zh: n(ZH), ja: n(JA) }); }
  // (l) r6072 (2): A POOL OF TWO — the member a continue LANDS on is the one judged, never the member before the switch. M walls and
  // cannot bill (its own refusal says so); M2 can serve and CAN be charged (overage allowed): the continue lands on M2 ⇒ ONE read
  const twoPool = async (engine) => {
    const sent = [];
    const w = world({ realAr: true, engine, probe: deadProbe, cache: 'known-reset', arDeps: { sendToSession: (id) => { sent.push(id); return true; } } }); if (!w) return null;
    const M2 = w.am.createSubscription({ name: 'Member Two' }).id;
    fs.writeFileSync(path.join(w.am.subDir(M2), '.credentials.json'), CREDS(M2), { mode: 0o600 });
    w.am.updatePool(w.P, { members: [w.M, M2] });
    const realNow = Date.now; let t = realNow(); Date.now = () => t;
    try {
      const q = quiet();
      try {
        const ns = Math.floor(t / 1000);
        W7.writeCacheObject({ cacheDir: path.join(w.dataDir, 'usage-cache'), key: M2, obj: { fetchedAt: t, source: 'on-demand', fiveHour: { utilization: 0.1, resetsAt: ns + 3600 }, sevenDay: { utilization: 0.2, resetsAt: ns + 3 * 86400 }, overage: { status: 'allowed', inUse: false } }, measuredAt: t, source: 'on-demand', backend: 'claude' });
        const s = w.mkSession('s-2', { _autoResume: true });
        w.eng.recordRateLimitEvent(s, { type: 'rate_limit_event', rate_limit_info: { status: 'rejected', rateLimitType: 'five_hour', resetsAt: ns + 600, ...DISABLED } });
        w.eng.noteTurnEnd(s);
        await factIn(() => !!s._stoppedBy && !!(w.ar().statusFor('s-2') || {}).armed);
        const atWall = w.asks.length;
        for (let i = 0; i < 4; i++) { t += 5 * 60e3; w.ar().tick(t); await factIn(() => !s._arFiring); }
        await factIn(() => !s._arFiring);
        return { atGate: w.asks.length - atWall, asked: w.asks.slice(atWall), M2, sent: sent.length, w };
      } finally { q.done(); }
    } finally { Date.now = realNow; }
  };
  const Lp = await twoPool(engMod);
  if (Lp) { ok(Lp.atGate === 1 && Lp.asked[0] === Lp.M2, `(l) a pool of two: the continue lands on the member that CAN be charged — it is the one judged, and its one read is kept (${Lp.atGate}, of ${Lp.asked[0] === Lp.M2 ? 'that member' : Lp.asked[0]})`, { atGate: Lp.atGate, asked: Lp.asked }); stopTimers(Lp.w); }
  const mL = MC.load('src/server/usage-pool-engine.js', anchored(EN, "  if (!personAsked && cannotBillSinceWall(target, session) && quotaVerdictFor(target, { model: sessionModelFor(session), session }).usable === true) {",
    `  if (!personAsked && cannotBillSinceWall(((${PLANT('T8').slice(0, -1)}, stoppedBy.normalizeStoppedBy(session._stoppedBy)) || {}).memberId || target, session)) { /* RED CONTROL: the member before the switch judged */`, 'member before switch'), 't8');
  plantReset('T8'); const Lr = await twoPool(mL);
  if (!Lr || !plantRead('T8')) skip('RED CONTROL (l) (the member before the switch judged): its plant was never read — not judged');
  else { ok(Lr.atGate === 0, `RED (l): judging the member before the switch, the continue onto a member that can be charged goes with no read (${Lr.atGate})`, Lr.atGate); stopTimers(Lr.w); }
  // (m) r6104 (2): a hub start loads a record with a stored EMPTY reason and a stamp — it reads as nothing: no skip (one read), never «disabled»
  if (LADDER) {   // B-7e49: ⑦ (m) and (n), the heavy row's (a stored record read by its kind, r6104: the fast test-rate-limit-capture judges it)
  const Mx = await tryScene(engMod, { plantOverage: { disabledReason: '', statusAt: Date.now(), inUse: false } });
  if (Mx) { ok(Mx.atGate === 1 && Mx.mode !== 'disabled', `(m) a stored EMPTY reason with a stamp reads as nothing: ${Mx.atGate} read before the continue, the record «${Mx.mode}» (never «disabled»)`, { atGate: Mx.atGate, mode: Mx.mode }); stopTimers(Mx.w); }
  // (n) r6104 (2): an event stating an ALLOWING status TOGETHER WITH a reason keeps the reason — and the read (the stated status is not the refusing one)
  const Nx = await tryScene(engMod, { wallOverage: DISABLED, afterWall: { overageStatus: 'allowed', overageDisabledReason: 'org_level_disabled', isUsingOverage: false } });
  if (Nx) { ok(Nx.atGate === 1, `(n) an allowing status stated with a reason keeps the reason and keeps the read (${Nx.atGate})`, { atGate: Nx.atGate, mode: Nx.mode }); stopTimers(Nx.w); }
  }
  // (g) r6072 M1: «CANNOT BILL» IS WHAT THE YOUNGEST STATEMENT SAYS — the wall states «disabled»; after it the person switches paid usage on
  // (an event states an ALLOWING status, no reason): ONE read before the continue, and the record reads «allowed», never «disabled»
  const G = await tryScene(engMod, { wallOverage: DISABLED, afterWall: { overageStatus: 'allowed', isUsingOverage: false } });
  if (G) { ok(G.atGate === 1 && G.mode === 'allowed', `(g) r6072 M1: a younger ALLOWING status after the wall's «disabled» ⇒ ${G.atGate} read before the continue, and the record reads «${G.mode}» for every reader of the one judgment (never «does not bill»)`, { atGate: G.atGate, mode: G.mode }); stopTimers(G.w); }
  // its RED is f05ad846b: the capture that stamped any status and kept a stored reason, and the gate with no status check — a CLOSED WORLD
  // of two copies (the engine requires the old capture by its path)
  const RL = read('src/rate-limit-capture.js');
  const rlcOld = MC.write('src/rate-limit-capture.js', anchored(RL, "      if (says(stSt) && stSt !== 'rejected') { if (!says(stRe)) o.disabledReason = null; o.statusAt = null; }\n      else if (stSt === 'rejected' || says(stRe)) o.statusAt = now;",
    `      ${PLANT('T6')} if (ev.overage.status !== undefined || ev.overage.disabledReason !== undefined) o.statusAt = now;   /* RED CONTROL: f05ad846b's merge */`, 'old merge'), 'rlc-old', { name: 'rlc-old' });
  const mG = MC.load('src/server/usage-pool-engine.js', anchored(anchored(EN, "require('../rate-limit-capture.js')", `require(${JSON.stringify(rlcOld)})`, 'the old capture'),
    "    if (ov && ov.status != null && ov.status !== 'rejected') return false;", "    /* RED CONTROL: f05ad846b's gate — no status check */", 'no status check'), 't6');
  plantReset('T6'); const Gr = await tryScene(mG, { wallOverage: DISABLED, afterWall: { overageStatus: 'allowed', isUsingOverage: false } });
  if (!Gr || !plantRead('T6')) skip('RED CONTROL (g) (f05ad846b: a stored reason outlives an allowing status): its plant was never read — not judged');
  else { ok(Gr.atGate === 0, `RED (g): at f05ad846b the old «disabled» looks young after the allowing event — the continue goes blind onto an account that bills (${Gr.atGate} reads)`, Gr.atGate); stopTimers(Gr.w); }
}
}
console.log(fail ? `${fail} FAILED (${pass} passed${skipped ? `, ${skipped} SKIPPED` : ''})` : skipped ? `${pass} passed, ${skipped} SKIPPED (named above) — not ALL PASS` : `ALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
