#!/usr/bin/env node
// AGENT BROWSER P4 first half — provider rows + capability gating, the
// §7.2.1 egress precondition as a RECORDED result, the cloakserve egress
// allowlist (opt-in), the remote `cdp` provider over tcpForward and the
// `browser-serve` device op under the THREE-TOUCH RULE
// (docs/design-agent-browser-v2.md §7.1–§7.3, §7.2.1, §3.6 row 3, D5/D34).
//
//   ① PURE (src/browser-profiles.js): the rows' cells, the two tables'
//      consistency, `providerControl`'s exact refusals (a disabled control
//      names its reason), `capabilityRefusal` per cell, the local-oracles
//      discipline over the egress proof — since lane-cloak (2026-09-28) the
//      shipped record IS a measurement: cloak's `wired` derived from it, every
//      reached host named + phase-tagged, a control per rule (no counts, a
//      missing run, an unnamed address, a phaseless host, no Chromium named,
//      the pre-measurement refusal against the wired row) — the create validator
//      with host/cdpPort, the cdp env pair, url re-pointing, the cloakserve
//      plan's typed refusals + docker argv, the egress verdict table; ⑦ the
//      record's install and run allowlists through a real proxy (lane-cloak).
//   ② SHARED (src/browser-serve.js): the op runner over a FAKE agent-browser
//      on PATH — the machine composes its own directory.
//   ③ DEVICE: a REAL agentd daemon answers `browser-serve` (capability in
//      the hello-ack, reply routed by op); an OLD daemon is never asked
//      (the gate throws before a single frame is sent).
//   ④ ORCH: the access layer forwards a paired machine's CDP port over a fake
//      tcpForward (bytes round-trip), the keeper records remote chromium /
//      remote cdp / local cdp browsers (never pid-signalled, stop closes the
//      forward, the tick leaves them alone, boot re-adopts them by asking).
//   ④b r15261: a start of the hub over a paired machine's running browser —
//      the same browser is there after it (a stand-in driver that keeps the
//      real one's rule: another idle time ⇒ it starts itself again), the
//      release's two halves as the red copies, the update itself, a machine with
//      no /proc, a Stop pressed while the hub looks; and a start over a browser
//      that runs joins it, no page opened over the person's (r15288).
//   ⑤ Routes + the shipped CLI: providers, create with host/cdpPort, the
//      refusals by name, `use` printing no env and no CDP url.
//   ⑥ The allowlisting egress proxy over real loopback sockets.
//
// No real browser, no vendor call, port 0 everywhere, scratch dirs only; the
// fake binary's shebang is THIS node (the r7 lesson) and every `sleep` it
// starts is reaped on exit and on a signal.
import fs from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import http from 'node:http';
import path from 'node:path';
import { spawn, execFile } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratchDir, deadPort, endDaemonsAndWait } from './scratch.mjs';
import { endId, endChild } from './lib/ends-by-identity.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const DEAD_CDP = await deadPort(); // the fake's cdp-url: a port the kernel just released, never a fixed one (§81)
const require = createRequire(import.meta.url);
const REPO = new URL('..', import.meta.url).pathname;
const B = require('../src/browser-profiles.js');
const S = require('../src/browser-serve.js');
const A = require('../src/server/browser-access.js');
const E = require('../src/server/egress-proxy.js');
const K = require('../src/server/browser-keeper.js');
const LIMITS = require('../src/keeper-limits.js');

let pass = 0, fail = 0;
const ok = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (extra ? '\n    ' + extra : '')); } return !!c; };
const threw = async (fn) => { try { await fn(); return null; } catch (e) { return e; } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}

// ── scratch world ──
const ROOT = scratchDir('browser-providers');   // B-a2fc slice C (主开发 r11642 (6)): minted AND stamped with this run's record — a root with no record is never read by the gate's reaper
const HOME = path.join(ROOT, 'home'); fs.mkdirSync(path.join(HOME, '.agent-browser'), { recursive: true });
const REMOTE_HOME = path.join(ROOT, 'remote-home'); fs.mkdirSync(path.join(REMOTE_HOME, '.agent-browser'), { recursive: true });
const DATA = path.join(ROOT, 'data'); fs.mkdirSync(DATA, { recursive: true });
const BIN = path.join(ROOT, 'bin'); fs.mkdirSync(BIN, { recursive: true });
const AB_STATE = path.join(ROOT, 'ab-state'); fs.mkdirSync(AB_STATE, { recursive: true });
const NODE_DIR = path.dirname(process.execPath);
const PATH_ENV = `${BIN}:${NODE_DIR}:${process.env.PATH || '/usr/bin:/bin'}`;
process.env.PATH = PATH_ENV;
process.env.HOME = HOME;
process.env.FAKE_AB_STATE = AB_STATE;
process.env.VIBESPACE_AGENTD_ROOT = path.join(HOME, 'agentd-root');

// The FAKE agent-browser (the test-browser-pin fixture + a configurable cdp
// port so a "device" can serve the port its browser names).
fs.writeFileSync(path.join(BIN, 'agent-browser'), `#!${process.execPath}
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const st = process.env.FAKE_AB_STATE; const ns = process.env.AGENT_BROWSER_NAMESPACE || 'default';
const f = path.join(st, ns + '.json');
const writeState = (s) => { const t = f + '.' + process.pid + '.tmp'; fs.writeFileSync(t, JSON.stringify(s)); fs.renameSync(t, f); };   // the fake's state by a temp file of its own process and a rename: no verb's read meets a torn file when two of its processes run at once (lane bl-loop-b, 主开发 r5152)
const read = () => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const startOf = (p) => { try { const t = fs.readFileSync('/proc/' + p + '/stat', 'utf8'); return Number(t.slice(t.lastIndexOf(')') + 2).split(' ')[19]) || null; } catch { return null; } };   // its start, read by the one that started it (B-a2fc slice C)
const out = (o) => { process.stdout.write(JSON.stringify(o) + '\\n'); };
const argv = process.argv.slice(2).filter((x) => x !== '--pin-tab');
const [a, b] = argv;
if (a === '--version') { console.log('agent-browser 0.38.0'); process.exit(0); }
if (a === 'session' && b === 'info') { const s = read(); const act = !!(s && alive(s.pid)); out({ success: true, data: { active: act, namespace: ns, pid: act ? s.pid : null, session: process.env.AGENT_BROWSER_SESSION || null, socketDir: path.join(st, ns, 'run'), version: act ? '0.38.0' : null } }); process.exit(0); }
if (a === 'open') { let s = read(); if (!(s && alive(s.pid))) { const c = spawn('sleep', ['600'], { detached: true, stdio: 'ignore' }); c.unref(); s = { pid: c.pid, start: startOf(c.pid), profile: process.env.AGENT_BROWSER_PROFILE || null, idle: process.env.AGENT_BROWSER_IDLE_TIMEOUT_MS || null, cdp: process.env.AGENT_BROWSER_CDP || null }; writeState(s); fs.appendFileSync(path.join(st, 'launches.log'), JSON.stringify({ ns, ...s, session: process.env.AGENT_BROWSER_SESSION || null }) + '\\n'); } out({ success: true, data: { url: b } }); process.exit(0); }
if (a === 'get' && b === 'cdp-url') { const s = read(); if (!(s && alive(s.pid))) { out({ success: false, error: 'fake: no browser' }); process.exit(1); } out({ success: true, data: { cdpUrl: 'ws://127.0.0.1:' + (process.env.FAKE_AB_CDP_PORT || '${DEAD_CDP}') + '/devtools/browser/fake-' + ns } }); process.exit(0); }
if (a === 'close' && b === '--all') { const s = read(); let closed = 0; if (s && alive(s.pid)) { try { process.kill(s.pid, 'SIGKILL'); closed = 1; } catch { } } try { fs.unlinkSync(f); } catch { } fs.appendFileSync(path.join(st, 'closes.log'), JSON.stringify({ ns, session: process.env.AGENT_BROWSER_SESSION || null, closed }) + '\\n'); out({ success: true, data: { closed, failed: [], sessions: [] } }); process.exit(0); }
out({ success: false, error: 'fake agent-browser: unknown verb ' + process.argv.slice(2).join(' ') }); process.exit(1);
`, { mode: 0o755 });
const launches = () => { try { return fs.readFileSync(path.join(AB_STATE, 'launches.log'), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
const closes = () => { try { return fs.readFileSync(path.join(AB_STATE, 'closes.log'), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
const servers = new Set();
let dmReal = null;
let daemonEnded = false;   // B-b403: ③'s daemon is ended ONCE — by the leg at the end, else by cleanup (a red, a throw, a signal)
// …by the IDENTITY of this run's own unique root (endDaemonsAndWait: VIBESPACE_AGENTD_ROOT under ROOT), never a pid by name; the
// ender takes a /tmp scratch root only (scratch.mjs endDaemonsOf), and the leg follows that rule (a TMPDIR elsewhere is said)
const enderTakes = () => path.resolve(String(process.env.VIBESPACE_AGENTD_ROOT || '')).startsWith('/tmp/');
function cleanup() {
  // B-a2fc slice C (主开发 r11859): the fake's sleep is ended by its IDENTITY — the start the fake recorded beside its number at the moment it
  // started it — through endId (pid and start read again at the signal). One whose start is missing or no longer matches is left alone and
  // SAID, never ended
  for (const l of launches()) if (l.pid) {
    if (l.start == null) { console.log(`  · the fake browser's sleep (pid ${l.pid}) is left alone, never ended: no start was recorded beside its number`); continue; }
    const r = endId({ pid: Number(l.pid), starttime: Number(l.start) }, 'SIGKILL');
    if (!r.ok && r.why !== 'gone') console.log(`  · the fake browser's sleep (pid ${l.pid}) is left alone, never ended: ${r.why}`);
  }
  for (const s of servers) { try { s.close(); } catch { /* gone */ } }
  try { dmReal?.stop?.(); } catch { /* gone */ }
  if (!daemonEnded && enderTakes()) try { daemonEnded = true; endDaemonsAndWait(process.env.VIBESPACE_AGENTD_ROOT); } catch { /* gone */ }   // B-b403: stop() drops the link only; the daemon is setsid-detached by design
  fs.rmSync(ROOT, { recursive: true, force: true });
}
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(130); });   // B-a2fc slice C (主开发 r11469): all three

// ═══ ① PURE ════════════════════════════════════════════════════════════════
console.log('— ① the provider rows, their refusals, the egress record, the cdp pair, the cloakserve plan');
{
  const ids = B.providerIds();
  ok(gateOf(ids.includes('chromium')) && !ids.includes('cloak') && gateOf(ids.includes('cdp')) && gateOf(ids.includes('desktop-app')) && gateOf(ids.includes('local-window')) && gateOf(ids.includes('cloud:browserbase')) && ids.length === 4 + B.CLOUD_PROVIDERS.length, // lane e2a: + desktop-app (§E2); lane engine-spi-egress L3: − the anti-bot backend (it left the core)
     `every §7.1 row exists (${ids.join(', ')})`);
  const cells = ['tier', 'wired', 'label', 'keyScope', 'canSwitchTo', 'ownsDir', 'leaseKind', 'remote', 'starts', 'headed', 'binary'];
  ok(verdictOf(ids.every((id) => cells.every((c) => c in B.providerRow(id)))), 'every row carries every capability cell (a row, not an if chain)');
  const cdp = B.providerRow('cdp'), lw = B.providerRow('local-window'), chromium = B.providerRow('chromium'), cloud = B.providerRow('cloud:kernel');
  ok(cdp.canSwitchTo === 'no' && cdp.ownsDir === false && cdp.leaseKind === 'tab' && cdp.keyScope === 'none' && cdp.starts === false && cdp.remote === 'tcp-forward' && cdp.tier === 1, '`cdp`: tier 1, no key, switch "no", owns no dir, starts nothing, reached over tcp-forward');
  ok(lw.canSwitchTo === 'no' && lw.ownsDir === false && lw.leaseKind === 'window-target' && lw.tier === 3 && lw.wired === true && lw.consent === 'window.realDesktopTargets' && lw.cdp === false, '`local-window`: the three "no"s (§7.6 rule 3), the window-target lease kind, WIRED since P10 behind its named consent setting, no CDP');
  ok(B.providerRow('cloak') === null && !Object.values(B.PROVIDERS).some((r) => r.seeded || r.egressProxy || r.executable || r.antiBot || r.install), 'no anti-bot row, and no row carries the cells only it had (a seed, its own binary, the egress proxy, an install) — lane engine-spi-egress L3');
  ok(gateOf(chromium.wired) && chromium.remote === 'browser-serve' && chromium.keyScope === 'none' && verdictOf(chromium.ownsDir), '`chromium`: wired, runs on a paired machine through browser-serve');
  ok(gateOf(cloud) && cloud.cloud === 'kernel' && cloud.keyScope === 'local-only' && cloud.canSwitchTo === 'export-only' && cloud.ownsDir === false && gateOf(cloud.wired) && gateOf(cloud.starts) && B.providerRow('cloud:agentcore').wired === false && verdictOf(/unverified/.test(B.providerRow('cloud:agentcore').unwiredWhy)), '`cloud:<name>`: a FAMILY of rows — local-only key, export-only switch, no dir; wired since the key half landed (P4 second half), except agentcore whose field set is unverified — unwired BY NAME');
  ok(B.providerRow('cloud:nope') === null && B.providerRow('nope') === null, 'an unknown provider / cloud name is not a row');
  // the exact refusal a disabled control shows
  const c1 = B.providerControl('nope');
  ok(!c1.ok && c1.code === 'provider_unknown' && verdictOf(/one of chromium/.test(c1.error)), 'unknown ⇒ provider_unknown listing the rows');
  const c2 = B.providerControl('cloak');
  ok(!c2.ok && c2.code === 'provider_unknown' && verdictOf(/unknown provider "cloak"/.test(c2.error)), 'a record still naming the removed backend is refused BY NAME (provider_unknown) — no shim');
  const c3 = B.providerControl('cloud:browserbase', { host: 'dev-1' });
  ok(!c3.ok && c3.code === 'provider_needs_local_key' && gateOf(/D34/.test(c3.error)) && verdictOf(/dev-1/.test(c3.error)), 'a key-bearing row on host != null ⇒ provider_needs_local_key (D34)');
  ok(B.providerControl('cloud:browserbase', { host: 'dev-1' }).code === 'provider_needs_local_key', 'cloud:* on host != null ⇒ provider_needs_local_key too');
  const c4 = B.providerControl('local-window', { host: 'dev-1' });
  ok(!c4.ok && c4.code === 'provider_local_only', 'a row with no remote transport on a host ⇒ provider_local_only');
  ok(gateOf(B.providerControl('chromium', { host: 'dev-1' }).ok) && gateOf(B.providerControl('cdp', { host: 'dev-1' }).ok) && gateOf(B.providerControl('').ok) && B.providerControl(undefined).row === chromium, 'chromium/cdp are admitted on a host; empty/undefined = chromium');
  const r1 = B.capabilityRefusal('cdp', 'start');
  ok(gateOf(r1) && r1.code === 'provider_lacks_capability' && r1.capability === 'start' && verdictOf(/somebody else/.test(r1.error)), 'capabilityRefusal(cdp, start) names the cell\'s reason');
  ok(B.capabilityRefusal('chromium', 'start') === null && B.capabilityRefusal('cdp', 'switch').code === 'provider_lacks_capability' && B.capabilityRefusal('local-window', 'sweep').code === 'provider_lacks_capability' && B.capabilityRefusal('chromium', 'headed') === null && B.capabilityRefusal('local-window', 'remote').code === 'provider_lacks_capability', 'a control the row HAS answers null; one it lacks is typed per cell (switch / sweep / remote)');
  ok(B.capabilityRefusal('chromium', 'fly').code === 'bad-request' && B.capabilityRefusal('nope', 'start').code === 'provider_unknown', 'an unknown capability / provider is refused, never silently "has it"');
  const rows = B.providerRows({ host: 'dev-1' });
  const rc = rows.find((r) => r.id === 'cloud:browserbase');
  ok(rows.length === ids.length && rc.control.ok === true && rc.onHost.code === 'provider_needs_local_key' && rc.onHost.host === 'dev-1' && !('proof' in rc) && rows.find((r) => r.id === 'chromium').onHost.ok === true, 'providerRows carries the local verdict and the per-host verdict (no proof field: no row carries a §7.2.1 record any more)');

  // lane engine-spi-egress L3: the §7.2.1 record discipline (proofVerdict / egressHostsOf / blockedCell / the two allowlists)
  // left with the one backend that carried a record; a wrapped engine's list is its plugin's row (src/browser-engines.js)
  ok(gateOf(['CLOAK_EGRESS_PROOF', 'CLOAK_EGRESS_RUNS', 'proofVerdict', 'egressHostsOf', 'blockedCell', 'cloakRunAllowlist', 'cloakInstallAllowlist', 'CLOAK_WIRED'].every((k) => !(k in B))) && typeof B.egressVerdict === 'function' && typeof B.parseEgressAllowlist === 'function', 'the record discipline is gone; the generic allowlist verdict (the proxy\'s rule) stays');

  // the create validator with host / cdpPort
  const v = B.validateProfileInput({ label: 'Ext', provider: 'cdp', host: 'dev-1', cdpPort: '9222' });
  ok(gateOf(v.ok) && v.value.host === 'dev-1' && v.value.cdpPort === 9222 && v.value.ownsDir === false, 'a cdp profile on a paired machine: host + numeric cdpPort, owns no dir');
  ok(B.validateProfileInput({ label: 'Ext', provider: 'cdp' }).code === 'cdp_port_required', 'a cdp profile without a port is refused cdp_port_required');
  ok(B.validateProfileInput({ label: 'Ext', provider: 'cdp', cdpPort: 70000 }).code === 'cdp_port_required' && B.validateProfileInput({ label: 'Ext', provider: 'cdp', cdpPort: 0 }).code === 'cdp_port_required', 'an out-of-range port is refused');
  ok(B.validateProfileInput({ label: 'C', cdpPort: 9222 }).code === 'bad-request', 'cdpPort on a non-cdp provider is refused (never silently dropped)');
  ok(B.validateProfileInput({ label: 'C', provider: 'cloak' }).code === 'provider_unknown' && B.validateProfileInput({ label: 'C', provider: 'cloud:browserbase', host: 'dev-1' }).code === 'provider_needs_local_key' && B.validateProfileInput({ label: 'C', provider: 'local-window', host: 'dev-1' }).code === 'provider_local_only' && B.validateProfileInput({ label: 'C', provider: 'cloud:agentcore' }).code === 'provider_unavailable', 'the validator speaks the control\'s codes (the removed backend unknown by name; a key row on a host; agentcore still unwired by name)');
  const rec = B.newProfileRecord({ id: 'bp-0000000a', label: 'Ext', dir: null, provider: 'cdp', host: 'dev-1', cdpPort: 9222 });
  ok(rec.dir === null && rec.host === 'dev-1' && rec.cdpPort === 9222 && B.publicProfileView(rec).cdpPort === 9222, 'the record carries host + cdpPort and a null dir; the public view keeps both (a port is not a secret)');
  ok(B.newProfileRecord({ id: 'bp-0000000b', label: 'L', dir: '/x' }).host === null && B.newProfileRecord({ id: 'bp-0000000b', label: 'L', dir: '/x' }).cdpPort === null, 'a local chromium record: host null, cdpPort null');

  // the cdp env pair
  const e1 = B.attachedEnvFor({ browserKey: 'bk-0123abcd', profileId: 'bp-0123abcd', profileDir: '/p', cdpUrl: 'ws://127.0.0.1:4444/devtools/browser/x' });
  ok(gateOf(e1.includes('AGENT_BROWSER_CDP=ws://127.0.0.1:4444/devtools/browser/x')) && !e1.some((kv) => kv.startsWith('AGENT_BROWSER_PROFILE=')) && verdictOf(e1.includes('AGENT_BROWSER_NAMESPACE=vs-bp-0123abcd')), 'a reached browser: the env names the loopback CDP url and NO profile directory');
  const e2 = B.attachedEnvFor({ browserKey: 'bk-0123abcd', profileId: 'bp-0123abcd', profileDir: '/p', cdpUrl: 'ws://10.0.0.5:4444/x' });
  ok(e2 === null, 'a NON-loopback CDP url is never handed to a session (§6.1: only through the forward) — and no directory instead (naive study 2: the keeper is the only launcher; the caller refuses `browser_no_cdp`)');
  ok(B.forwardedCdpUrl('ws://127.0.0.1:9222/devtools/browser/abc', 5555) === 'ws://127.0.0.1:5555/devtools/browser/abc' && B.forwardedCdpUrl(9222, 5555) === 'http://127.0.0.1:5555' && B.forwardedCdpUrl('', 5555) === 'http://127.0.0.1:5555' && B.forwardedCdpUrl('ftp://x', 5555) === null && B.forwardedCdpUrl('9222', 0) === null, 'forwardedCdpUrl keeps scheme + path and re-points host:port; a bare port becomes an http endpoint');
  ok(B.cdpPortOf('ws://127.0.0.1:19222/devtools/browser/x') === 19222 && B.cdpPortOf('http://localhost:9222') === 9222 && B.cdpPortOf('ws://10.0.0.1:9222/') === null, 'cdpPortOf reads a LOOPBACK url\'s port only');

  // the egress verdicts (lane dc-browser-providers: the cloakserve CONTAINER plan they once fed is deleted — its docker argv never ran)
  // (`bad host` would split on the space into two VALID labels — junk has to be junk)
  const L = B.parseEgressAllowlist('Portal.Example, .docs.example https://x.test/path, bad_host!, ,');
  ok(L.join() === 'portal.example,.docs.example,x.test', 'parseEgressAllowlist: lowercased, scheme/path stripped, junk dropped, deduped');
  const T = [
    ['portal.example', true], ['sub.portal.example', false], ['docs.example', true], ['a.docs.example', true], ['a.b.docs.example', true], ['xdocs.example', false],
    ['localhost', false], ['127.0.0.1', false], ['127.9.9.9', false], ['::1', false], ['169.254.1.1', false], ['host.docker.internal', false], ['x.localhost', false], ['', false],
  ];
  ok(verdictOf(T.every(([h, want]) => B.egressVerdict(h, L).allow === want)), 'the egress verdict table: exact / dotted-suffix admit, loopback + link-local NEVER, everything else refused', JSON.stringify(T.map(([h]) => [h, B.egressVerdict(h, L).allow])));
  ok(!B.egressVerdict('portal.example', '').allow && gateOf(/empty/.test(B.egressVerdict('portal.example', '').why)) && gateOf(/loopback/.test(B.egressVerdict('localhost', L).why)) && verdictOf(/not in the egress allowlist/.test(B.egressVerdict('evil.test', L).why)), 'every refusal carries its sentence (empty list / loopback / not listed)');
}

// ═══ ② SHARED: the op runner over the fake binary ═══════════════════════════
console.log('— ② the browser-serve runner (SHARED): the machine composes its own directory');
const localEnv = { PATH: PATH_ENV, HOME, FAKE_AB_STATE: AB_STATE };
{
  const bs = S.install({ env: localEnv, homeDir: HOME });
  const v = await S.runBrowserServeOp(bs, 'version');
  ok(gateOf(v.ok) && v.version === '0.38.0' && gateOf(v.floor) && v.floor.sharedProfiles === true, `version op probes the binary (${v.version}) and answers the floor verdict`);
  const bad = await S.runBrowserServeOp(bs, 'start', { profileId: '../../etc' });
  ok(!bad.ok && bad.code === 'bad-request' && verdictOf(/profile id/.test(bad.error)), 'a profileId that is not bp-<8 hex> is refused — the hub cannot point a machine at an arbitrary directory');
  ok((await S.runBrowserServeOp(bs, 'bogus', {})).code === 'bad-request', 'an unknown op is refused by name');
  const id = 'bp-0a0a0a0a';
  const st0 = await S.runBrowserServeOp(bs, 'status', { profileId: id });
  ok(gateOf(st0.ok) && st0.active === false && st0.exists === false && st0.dir === path.join(HOME, '.agent-browser', 'vs-' + id), 'status before start: inactive, the directory named but not yet made');
  const s1 = await S.runBrowserServeOp(bs, 'start', { profileId: id, idleMs: 0 });
  ok(gateOf(s1.ok) && gateOf(s1.active) && gateOf(Number.isInteger(s1.pid)) && s1.starttime != null && s1.cdpUrl === `ws://127.0.0.1:${DEAD_CDP}/devtools/browser/fake-vs-${id}` && s1.cdpPort === DEAD_CDP && s1.dir === st0.dir, `start: pid ${s1.pid} + starttime, the machine's own loopback cdp url + its port, the dir it composed`);
  ok((fs.statSync(s1.dir).mode & 0o777) === 0o700 && verdictOf(launches().some((l) => l.ns === 'vs-' + id && l.profile === s1.dir && l.idle === '0')), 'the directory is 0700 and the launch used it with the CLI timeout OFF');
  const s2 = await S.runBrowserServeOp(bs, 'start', { profileId: id });
  ok(gateOf(s2.ok) && s2.pid === s1.pid && launches().filter((l) => l.ns === 'vs-' + id).length === 1, 'a second start reuses the live daemon (one launch)');
  const cu = await S.runBrowserServeOp(bs, 'cdp-url', { profileId: id });
  ok(gateOf(cu.ok) && cu.port === DEAD_CDP && cu.url === s1.cdpUrl, 'cdp-url answers the same url + port');
  const st1 = await S.runBrowserServeOp(bs, 'status', { profileId: id });
  ok(gateOf(st1.ok) && gateOf(st1.active) && st1.pid === s1.pid && st1.starttime === s1.starttime, 'status after start: active with the same identity');
  const sp = await S.runBrowserServeOp(bs, 'stop', { profileId: id });
  ok(gateOf(sp.ok) && sp.closed === 1 && sp.left === null && verdictOf(closes().some((c) => c.ns === 'vs-' + id)), 'stop: the CLI\'s own close --all, the daemon gone within the grace');
  ok((await S.runBrowserServeOp(bs, 'status', { profileId: id })).active === false && (await S.runBrowserServeOp(bs, 'cdp-url', { profileId: id })).code === 'no_cdp', 'after stop: inactive, no cdp url (typed)');
}

// ═══ ③ DEVICE: a REAL daemon, the capability gate ══════════════════════════
console.log('— ③ a real agentd answers browser-serve; an old daemon is never asked');
{
  const { DeviceManager } = require('../src/agentd/client.js');
  const dataDir = path.join(ROOT, 'dm-data'); fs.mkdirSync(dataDir, { recursive: true });
  dmReal = new DeviceManager({ dataDir, bundlePath: path.join(REPO, 'data/bin/vibespace-agentd.js'), version: '0.0.0-t', nodeModules: path.join(REPO, 'node_modules'), log: () => { } });
  const conn = await dmReal.connect();
  ok(verdictOf(conn.info?.capabilities?.includes?.('browser-serve')), 'the daemon advertises the browser-serve capability in its hello-ack');
  const v = await dmReal.browserServe('version', undefined, { by: 'system:test' });
  ok(gateOf(v.ok) && v.version === '0.38.0', `the op answers over the mux (version ${v.version}) — reply routed by its own op`);
  const id = 'bp-0b0b0b0b';
  const s1 = await dmReal.browserServe('start', { profileId: id }, { by: 'system:test' });
  ok(gateOf(s1.ok) && gateOf(s1.active) && gateOf(Number.isInteger(s1.pid)) && s1.cdpPort === DEAD_CDP && s1.dir === path.join(HOME, '.agent-browser', 'vs-' + id), `start through the daemon: pid ${s1.pid}, the daemon composed the dir under ITS home`);
  const st = await dmReal.browserServe('status', { profileId: id }, { by: 'system:test' });
  ok(gateOf(st.ok) && gateOf(st.active) && st.pid === s1.pid, 'status through the daemon agrees');
  const cu = await dmReal.browserServe('cdp-url', { profileId: id }, { by: 'system:test' });
  ok(gateOf(cu.ok) && cu.port === DEAD_CDP, 'cdp-url through the daemon');
  const sp = await dmReal.browserServe('stop', { profileId: id }, { by: 'system:test' });
  ok(gateOf(sp.ok) && sp.closed === 1, 'stop through the daemon');
  // the op never throws across the wire (the daemon relays the runner's own
  // {ok:false, code, error}); the ACCESS layer is where it becomes a coded throw (④)
  const bad = await dmReal.browserServe('start', { profileId: 'nope' }, { by: 'system:test' });
  ok(gateOf(bad) && bad.ok === false && bad.code === 'bad-request' && verdictOf(/profile id/.test(bad.error)), 'a machine-side refusal arrives as the machine\'s own {ok:false, code, error} object — never a throw across the wire');
  // THE GATE: an OLD daemon (no capability) is never sent a frame
  const c2 = await dmReal.connect();
  const saved = c2.info.capabilities;
  c2.info.capabilities = saved.filter((x) => x !== 'browser-serve');
  let sent = 0; const origControl = c2.mux.control.bind(c2.mux);
  c2.mux.control = (m) => { if (m && m.op === 'browser-serve') sent++; return origControl(m); };
  const g = await threw(() => dmReal.browserServe('version', undefined, { by: 'system:test' }));
  ok(gateOf(g) && gateOf(/lacks browser-serve \(capabilities gate\)/.test(g.message)) && g.code === 'host_needs_daemon' && sent === 0, 'an old daemon is refused by the capability gate BEFORE any frame is sent (unknown ops hang)');
  c2.info.capabilities = saved; c2.mux.control = origControl;
  ok((await dmReal.browserServe('version', undefined, { by: 'system:test' })).version === '0.38.0', 'with the capability back, the op answers again');
  // drift guards over the three touches
  const cli = fs.readFileSync(path.join(REPO, 'src/agentd/client.js'), 'utf8');
  const daemon = fs.readFileSync(path.join(REPO, 'src/agentd/agentd.js'), 'utf8');
  const bundle = fs.readFileSync(path.join(REPO, 'data/bin/vibespace-agentd.js'), 'utf8');
  ok(gateOf(/m\.op === 'browser-serve-result'/.test(cli)) && verdictOf(/daemon lacks browser-serve \(capabilities gate\)/.test(cli)), 'client: the reply op is in the id-keyed routing set and the method is gated');
  ok(gateOf(/capabilities: \[[^\]]*'browser-serve'[^\]]*\]/.test(daemon)) && gateOf(/msg\.op === 'browser-serve'/.test(daemon)) && gateOf(/op: 'browser-serve-result'/.test(daemon)) && verdictOf(/^let bsFacts = null;/m.test(daemon)), 'daemon: capability in the hello-ack, the handler, the reply op, ONE facts singleton per process');
  ok(verdictOf(/\/\/ src\/browser-serve\.js/.test(bundle)), 'the daemon bundle carries src/browser-serve.js (the SHARED module, one implementation)');
  try { await dmReal.stop?.(); } catch { /* gone */ }
  dmReal = null;
}

// ═══ ④ ORCH: the access layer, the forward, the keeper's remote records ═════
console.log('— ④ the access layer + the keeper: remote chromium / remote cdp / local cdp');
// a fake "device loopback": the CDP endpoint a remote browser would serve
const cdpTarget = http.createServer((req, res) => {
  if (req.url === '/json/version') { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ Browser: 'Fake/1.0', 'User-Agent': 'fake' })); return; }
  res.writeHead(200, { 'Content-Type': 'text/plain' }); res.end('echo ' + req.url);
});
servers.add(cdpTarget);
const CDP_PORT = await new Promise((r) => cdpTarget.listen(0, '127.0.0.1', () => r(cdpTarget.address().port)));
const remoteEnv = { PATH: PATH_ENV, HOME: REMOTE_HOME, FAKE_AB_STATE: AB_STATE, FAKE_AB_CDP_PORT: String(CDP_PORT) };
const bsRemote = S.install({ env: remoteEnv, homeDir: REMOTE_HOME });
let forwardOpens = 0;
const fakeDm = {
  browserServe: (action, params) => S.runBrowserServeOp(bsRemote, action, params),
  tcpForward: async (port) => {
    forwardOpens++;
    const up = net.connect({ host: '127.0.0.1', port });
    const handle = { onData: null, onClose: null, write: (b) => { try { up.write(b); } catch { /* gone */ } }, close: () => { try { up.destroy(); } catch { /* gone */ } } };
    await new Promise((resolve, reject) => { up.once('connect', resolve); up.once('error', reject); });
    up.on('data', (b) => handle.onData?.(b)); up.on('close', () => handle.onClose?.()); up.on('error', () => handle.onClose?.());
    return handle;
  },
};
const oldDm = { tcpForward: fakeDm.tcpForward }; // a daemon that predates browser-serve
const fakeHosts = {
  isLocal: (id) => !id || id === 'local',
  get: (id) => { if (id === 'dev-1' || id === 'dev-old' || id === 'dev-down') return { id }; throw new Error('host not found'); },
  deviceBounded: async (id) => { if (id === 'dev-1') return fakeDm; if (id === 'dev-old') return oldDm; throw new Error('device link not responding'); },
};
const access = A.create({ hosts: fakeHosts, env: () => localEnv, homeDir: HOME, install: false, log: { log: () => { }, warn: () => { } } });
const getJson = (url) => new Promise((resolve) => { const req = http.get(url, (res) => { let b = ''; res.on('data', (c) => { b += c; }); res.on('end', () => { let j = null; try { j = JSON.parse(b); } catch { j = null; } resolve({ status: res.statusCode, body: b, json: j }); }); }); req.on('error', (e) => resolve({ status: 0, error: e.message })); });
{
  ok(gateOf(access.hostKnown('dev-1')) && gateOf(access.hostKnown('')) && gateOf(access.hostKnown('local')) && !access.hostKnown('nope'), 'hostKnown: paired machines + this one; an unknown id is not known');
  const f1 = await access.forwardCdp('dev-1', CDP_PORT);
  ok(f1.localPort !== CDP_PORT && f1.url === `http://127.0.0.1:${f1.localPort}`, `a paired machine's port ${CDP_PORT} becomes a hub-side loopback port ${f1.localPort}`);
  const r = await getJson(f1.url + '/json/version');
  ok(r.status === 200 && gateOf(r.json) && r.json.Browser === 'Fake/1.0' && forwardOpens === 1, 'bytes round-trip through tcpForward (the device was asked once per connection)');
  const f2 = await access.forwardCdp('dev-1', CDP_PORT, { remoteUrl: `ws://127.0.0.1:${CDP_PORT}/devtools/browser/abc` });
  ok(f2.localPort === f1.localPort && f2.url === `ws://127.0.0.1:${f1.localPort}/devtools/browser/abc`, 'idempotent per (host, port); a ws url keeps its scheme + path');
  ok(access.forwards().length === 1 && access.forwards()[0].hostId === 'dev-1' && access.forwards()[0].refs === 2 && f2.close() === false && access.forwards().length === 1 && (await getJson(f1.url + '/json/version')).status === 200, 'two holders of one (host, port) share ONE listener (refs 2); releasing one keeps it up for the other');
  ok(f1.close() === true && access.forwards().length === 0 && (await getJson(f1.url + '/json/version')).status === 0, 'the last release tears the listener down (a connect afterwards fails)');
  const fl = await access.forwardCdp(null, CDP_PORT);
  ok(fl.local === true && fl.localPort === CDP_PORT && fl.url === `http://127.0.0.1:${CDP_PORT}` && access.forwards().length === 0, 'the LOCAL machine needs no forward: the port is already ours');
  ok((await threw(() => access.forwardCdp('nope', CDP_PORT))).code === 'unsupported-host' && (await threw(() => access.forwardCdp('dev-down', CDP_PORT))).code === 'host_unavailable' && (await threw(() => access.forwardCdp('dev-1', 0))).code === 'bad-request', 'forward refusals: unknown host / device down / bad port, each by name');
  const v = await access.call('dev-1', 'version');
  ok(gateOf(v.ok) && v.version === '0.38.0', 'call(dev-1, version) runs the SHARED runner at the far end');
  ok((await access.call(null, 'version')).version === '0.38.0' && (await access.call('local', 'version')).version === '0.38.0', 'call(null|local, …) runs it in-process — the same code, zero hops');
  ok((await threw(() => access.call('nope', 'version'))).code === 'unsupported-host' && (await threw(() => access.call('dev-1', 'bogus'))).code === 'bad-request' && (await threw(() => access.call('dev-old', 'version'))).code === 'host_needs_daemon' && (await threw(() => access.call('dev-down', 'version'))).code === 'host_unavailable', 'call refusals: unknown host / unknown op / a daemon without the op / device down');
  const e = await threw(() => access.call('dev-1', 'start', { profileId: 'nope' }));
  ok(gateOf(e) && e.code === 'bad-request' && verdictOf(/profile id/.test(e.message)), 'a machine-side {ok:false} is thrown with ITS code and sentence (one shape for callers)');
  const unwired = A.access();
  ok((await threw(() => unwired.call('dev-1', 'version'))).code === 'host_unavailable' && unwired.hostKnown('dev-1') === false, 'an unwired process refuses LOUDLY, never a no-op');
}

// the keeper over the access layer
const lines = [];
const log = { log: (...a) => lines.push(a.join(' ')), warn: (...a) => lines.push('WARN ' + a.join(' ')), error: (...a) => lines.push('ERROR ' + a.join(' ')) };
const KEY_A = 'bk-aaaa0001', KEY_B = 'bk-bbbb0002';
const settings = { 'browser.idleTimeoutMs': 60000 };
const mkKeeper = (live, extra = {}) => K.create({
  dataDir: DATA, homeDir: HOME, env: () => localEnv, broadcast: () => { }, serverSetting: (k) => settings[k], serverNotice: () => { },
  getTelemetry: () => null, liveKeys: () => live, limits: { ...LIMITS, CONCURRENT_CAP: 4 }, log, tickMs: 3600e3, install: false,
  access, hostKnown: (h) => access.hostKnown(h), ...extra,
});
let remoteId, extId, localCdpId;
{
  const k = mkKeeper(new Set([KEY_A, KEY_B]));
  const rp = k.createProfile({ label: 'On the laptop', host: 'dev-1' }, { owner: { kind: 'session', id: KEY_A } });
  remoteId = rp.id;
  ok(rp.host === 'dev-1' && rp.dir === null && rp.provider === 'chromium' && !fs.existsSync(path.join(HOME, '.agent-browser', 'vs-' + rp.id)), 'a chromium profile on a paired machine: host set, NO directory here (the machine owns its own)');
  const e1 = await threw(() => k.createProfile({ label: 'X', host: 'nope' }));
  ok(gateOf(e1) && e1.code === 'unsupported-host' && verdictOf(/not a paired machine/.test(e1.message)), 'an unpaired host is refused BY NAME by the keeper');
  ok((await threw(() => k.createProfile({ label: 'C1', provider: 'cloud:agentcore' }))).code === 'provider_unavailable' && (await threw(() => k.createProfile({ label: 'C2', provider: 'cloud:browserbase', host: 'dev-1' }))).code === 'provider_needs_local_key' && (await threw(() => k.createProfile({ label: 'C3', provider: 'cdp' }))).code === 'cdp_port_required' && (await threw(() => k.createProfile({ label: 'C4', provider: 'cloak' }))).code === 'provider_unknown', 'the keeper speaks the PURE refusals (an unwired row / a key row on a host / cdp without a port / the removed backend by name)');
  const ep = k.createProfile({ label: 'Their Chrome', provider: 'cdp', host: 'dev-1', cdpPort: CDP_PORT }, { owner: { kind: 'session', id: KEY_A } });
  extId = ep.id;
  ok(ep.provider === 'cdp' && ep.cdpPort === CDP_PORT && ep.dir === null, 'a cdp profile on a paired machine: the port, no dir');
  const lp = k.createProfile({ label: 'My Chrome here', provider: 'cdp', cdpPort: CDP_PORT }, { owner: { kind: 'session', id: KEY_B } });
  localCdpId = lp.id;
  ok(lp.host === null && lp.cdpPort === CDP_PORT, 'a cdp profile on THIS machine: no host');
  ok(k.list().providers.length === B.providerIds().length && !k.list().providers.some((r) => r.id === 'cloak') && k.list().providers.find((r) => r.id === 'cloud:agentcore').control.code === 'provider_unavailable', 'the digest carries the provider rows with their local verdicts (no removed backend, agentcore unwired)');

  // remote chromium: start on the device, forward its port, env names the forward
  const launchesBefore = launches().length;
  const a1 = await k.attach({ profileId: remoteId, browserKey: KEY_A, sessionId: 'sess-a' });
  const rec1 = k.browserOf(remoteId);
  ok(a1.browser.state === 'ready' && rec1.hostId === 'dev-1' && gateOf(Number.isInteger(rec1.pid)) && gateOf(rec1.forward) && rec1.forward.remotePort === CDP_PORT && rec1.forward.localPort !== CDP_PORT && rec1.dir === path.join(REMOTE_HOME, '.agent-browser', 'vs-' + remoteId), `attach: the device started it (pid ${rec1.pid} THERE, dir under the device's home), the hub forwarded ${CDP_PORT} → ${rec1.forward.localPort}`);
  ok(launches().length === launchesBefore + 1 && launches().slice(-1)[0].profile === rec1.dir, 'exactly one launch, on the device-composed directory');
  const cdpPair = a1.env.find(B.isCdpPair);
  ok(cdpPair === `AGENT_BROWSER_CDP=ws://127.0.0.1:${rec1.forward.localPort}/devtools/browser/fake-vs-${remoteId}` && !a1.env.some((kv) => kv.startsWith('AGENT_BROWSER_PROFILE=')) && a1.cdpUrl === cdpPair.slice('AGENT_BROWSER_CDP='.length), 'the session\'s env names the hub-side forward (scheme + path kept) and no directory; the wrapper\'s cdpUrl is the same');
  const view = k.list().browsers[remoteId];
  ok(view.cdpUrl === undefined && view.remoteCdpUrl === undefined && view.hostId === 'dev-1' && view.forward.localPort === rec1.forward.localPort, 'the UI view strips both CDP urls and keeps the forward + host');
  ok(verdictOf(access.forwards().some((f) => f.hostId === 'dev-1' && f.remotePort === CDP_PORT)), 'the forward is live in the access layer');
  // the tick never pid-judges or samples a remote record
  await k.tick();
  ok(k.browserOf(remoteId).state === 'ready' && !k.list().browsers[remoteId].live, 'the tick leaves a remote record alone: still ready, never sampled (the pid is not local)');
  ok(verdictOf(k.setFor(KEY_A).attachments.some((a) => a.profileId === remoteId)), 'the lease is an ordinary lease');
  // stop: the device's own stop, the forward closed, nothing signalled here
  const closesBefore = closes().length;
  const sp = await k.stop(remoteId, { why: 'user' });
  ok(sp.state === 'stopped' && closes().length === closesBefore + 1 && closes().slice(-1)[0].ns === 'vs-' + remoteId && !access.forwards().some((f) => f.remotePort === CDP_PORT && f.hostId === 'dev-1'), 'stop: the device ran its own close --all, the hub closed the forward');
  ok(verdictOf(lines.some((l) => /stopped on dev-1 \(user\)/.test(l))), 'the log says WHERE it stopped');

  // remote cdp (external): reached, probed, never launched
  const a2 = await k.attach({ profileId: extId, browserKey: KEY_A, sessionId: 'sess-a' });
  const rec2 = k.browserOf(extId);
  ok(rec2.external === true && rec2.pid === null && rec2.state === 'ready' && rec2.cdpBrowser === 'Fake/1.0' && rec2.forward.remotePort === CDP_PORT && launches().length === launchesBefore + 1, 'an external browser over CDP: reached (probed /json/version through the forward), NOTHING launched, no pid');
  ok(a2.env.find(B.isCdpPair) === `AGENT_BROWSER_CDP=http://127.0.0.1:${rec2.forward.localPort}`, 'its env names the forward as an http endpoint');
  const sp2 = await k.stop(extId, { why: 'user' });
  ok(sp2.state === 'stopped' && gateOf(/released/.test(lines.slice(-1)[0])) && (await getJson(`http://127.0.0.1:${CDP_PORT}/json/version`)).status === 200 && access.forwards().length === 0, 'stop releases it: the forward is closed and the external browser is LEFT RUNNING (never signalled)');

  // local cdp: no forward, the port is ours
  const a3 = await k.attach({ profileId: localCdpId, browserKey: KEY_B, sessionId: 'sess-b' });
  ok(a3.env.find(B.isCdpPair) === `AGENT_BROWSER_CDP=http://127.0.0.1:${CDP_PORT}` && k.browserOf(localCdpId).forward === null && gateOf(k.browserOf(localCdpId).external) && access.forwards().length === 0, 'a local cdp profile: the env names the port directly, no forward');
  ok((await k.streamPortFor({ ok: true, kind: 'attachment', profileId: localCdpId, ns: 'x', sessionName: 'y' })).code === 'stream_unavailable', 'the live view of a reached browser is refused by name (not bridged in this release)');
  await k.stop(localCdpId, { why: 'user' });

  // a dead cdp port is a named refusal, never a local launch
  const dead = k.createProfile({ label: 'Dead', provider: 'cdp', cdpPort: 1 }, { owner: { kind: 'instance', id: null } });
  const e2 = await threw(() => k.attach({ profileId: dead.id, browserKey: KEY_B, sessionId: 'sess-b' }));
  ok(gateOf(e2) && e2.code === 'cdp_unreachable' && gateOf(/remote-debugging-port=1/.test(e2.message)) && gateOf(/NON-default --user-data-dir/.test(e2.message)) && k.browserOf(dead.id).state === 'failed' && launches().length === launchesBefore + 1, 'a port nobody answers ⇒ cdp_unreachable with the remedy (Chrome ≥ 136 needs a non-default user-data-dir) and NO launch');
  // a device without the op / a device down: the keeper refuses by name
  const kd = mkKeeper(new Set([KEY_A]));
  const onOld = kd.createProfile({ label: 'Old box', host: 'dev-old' }, { owner: { kind: 'instance', id: null } });
  const e3 = await threw(() => kd.attach({ profileId: onOld.id, browserKey: KEY_A, sessionId: 'sess-a' }));
  ok(gateOf(e3) && e3.code === 'host_needs_daemon' && gateOf(/upgrade the agent/.test(e3.message)) && kd.browserOf(onOld.id).state === 'failed', 'a machine whose daemon predates browser-serve ⇒ host_needs_daemon (upgrade the agent), the record failed WITH the reason');
  const onDown = kd.createProfile({ label: 'Down box', host: 'dev-down' }, { owner: { kind: 'instance', id: null } });
  const e4 = await threw(() => kd.attach({ profileId: onDown.id, browserKey: KEY_A, sessionId: 'sess-a' }));
  ok(gateOf(e4) && e4.code === 'host_unavailable' && verdictOf(/device link not responding/.test(e4.message)), 'a machine that cannot be reached ⇒ host_unavailable with the link\'s sentence');
  k.shutdown(); kd.shutdown();
}
// boot adoption of remote records: ask, never signal
{
  const k = mkKeeper(new Set([KEY_A, KEY_B]));
  await k.attach({ profileId: remoteId, browserKey: KEY_A, sessionId: 'sess-a' });
  await k.attach({ profileId: extId, browserKey: KEY_A, sessionId: 'sess-a' });
  const pidThere = k.browserOf(remoteId).pid;
  k.shutdown();
  access.shutdown(); // the "old process" is gone with its forwards (the layer's own forced teardown)
  ok(access.forwards().length === 0, 'shutdown() tears every forward down whatever its reference count');
  const k2 = mkKeeper(new Set([KEY_A]));
  const b = await k2.boot();
  const r1 = k2.browserOf(remoteId), r2 = k2.browserOf(extId);
  ok(b.browsers === 2 && r1.state === 'ready' && gateOf(r1.adoptedAt) && r1.pid === pidThere && gateOf(r1.forward) && r1.forward.remotePort === CDP_PORT, 'boot re-adopts the remote chromium record by ASKING the device (status + cdp-url) and re-forwards its port');
  // both records name dev-1:CDP_PORT (the fake device's browser reports the same port the cdp profile points at) ⇒ ONE shared listener, two holders
  ok(r2.state === 'ready' && gateOf(r2.adoptedAt) && gateOf(r2.forward) && access.forwards().length === 1 && access.forwards()[0].refs === 2, 'boot re-adopts the external record by re-probing through a forward it SHARES with the chromium record (one listener, refs 2)');
  ok(gateOf(lines.some((l) => /adopted .* on dev-1 \(daemon pid \d+ there\)/.test(l))) && verdictOf(lines.some((l) => /adopted .*external browser over CDP/.test(l))), 'both adoptions are logged with where the process is');
  await k2.stop(remoteId, { why: 'user' });
  ok(access.forwards().length === 1 && access.forwards()[0].refs === 1 && (await getJson(`http://127.0.0.1:${r2.forward.localPort}/json/version`)).status === 200, 'stopping the chromium record releases ITS reference only — the external record\'s forward still answers (never torn down under the other record\'s feet)');
  // the external browser goes away: the next boot records it stopped WITH the reason
  await new Promise((r) => cdpTarget.close(() => r())); servers.delete(cdpTarget);
  k2.shutdown();
  access.shutdown();
  const k3 = mkKeeper(new Set([KEY_A]));
  await k3.boot();
  ok(k3.browserOf(extId).state === 'stopped' && gateOf(/no browser answers CDP at dev-1:/.test(k3.browserOf(extId).lastError)) && access.forwards().length === 0, 'an external browser that vanished: recorded stopped naming the machine + port, its forward closed');
  k3.shutdown();
}

// ═══ ④b r15261: A START OF VIBESPACE LEAVES A PAIRED MACHINE's BROWSER AS IT IS ═══
// The fault (in the release through 2.369.453): the driver compares the idle time of an ask with the one its own process was started
// with, «none» against a number included; another one ⇒ it starts itself again, its Chrome is closed, a new one opened, and the ask is
// answered WELL with the new browser's address (published source of 0.38.1 and 0.38.2, cli/src/connection.rs
// daemon_config_fingerprint). The hub started a paired machine's browser with 0 and asked its address with none at each of its own
// starts: the first one after the browser was opened closed it (the driver it left runs with none; the next such ask agrees with it).
// THE STAND-IN DRIVER keeps that one rule and nothing else. Its daemon = a `sleep` this suite starts with the environment the driver
// would give its own (so the number, the start time and the idle time are READ as on a machine); its Chrome = one loopback endpoint
// that states the browser's id of the moment. Everything between is the product's: the keeper, the access layer with its forward, the
// machine's op table, the runtime. No browser, no driver; no process of anybody else is read (the table is empty in this section).
console.log('— ④b r15261: a start of VibeSpace leaves a paired machine\'s browser as it is (the driver is asked only where the browser cannot be proven)');
{
  const MA = mutantCopies('browser-paired-adopt', REPO);
  const KF = 'src/server/browser-keeper.js', SF = 'src/browser-serve.js';
  const kText = fs.readFileSync(path.join(REPO, KF), 'utf8'), sText = fs.readFileSync(path.join(REPO, SF), 'utf8');
  const IDLE = 'AGENT_BROWSER_IDLE_TIMEOUT_MS', KEY_P = 'bk-0000a0b1', HOST = 'dev-9';
  const kids = []; process.on('exit', () => { for (const c of kids) endChild(c); });   // a signal's road ends in an exit too
  const HMK = require('../src/hub-mark.js'), F = require('../src/browser-facts.js'), tableOf = F.daemonRows; F.daemonRows = async () => [];   // read at call time by the keeper and the op table, copies included; given back below
  let seq = 0;
  // one machine: its driver, its Chrome's endpoint, its agent (a module of the op table)
  const machine = async (agent) => {
    const m = { daemon: null, asks: [], restarts: 0, closes: 0, answer: 'own', say: null, fail: null, deaf: null, mute: false, shut: false, onLook: null, stop: null };
    const chrome = http.createServer(async (req, res) => {
      if (m.onLook) { const f = m.onLook; m.onLook = null; await f().catch(() => { }); }   // its own error is the scene's to tell (m.stop)
      const own = `ws://${req.headers.host}/devtools/browser/${m.daemon ? m.daemon.id : 'none'}`;
      if (m.answer === 'silent') return;
      if (m.answer === 'cut') { res.writeHead(200, { 'Content-Length': 4000 }); res.write('{"Browser":'); setTimeout(() => res.destroy(), 20); return; }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ Browser: 'Fake/9.0', ...(m.answer === 'unnamed' ? {} : { webSocketDebuggerUrl: m.answer === 'another' ? own.replace(/[^/]+$/, 'somebody-elses') : own }) }));
    });
    servers.add(chrome);
    m.port = await new Promise((r) => chrome.listen(0, '127.0.0.1', () => r(chrome.address().port)));
    const start = (env) => { const child = spawn('sleep', ['600'], { stdio: 'ignore', env }); kids.push(child); m.daemon = { child, idle: typeof env[IDLE] === 'string' ? env[IDLE] : null, id: `browser-${++seq}` }; };
    const end = () => { if (m.daemon) endChild(m.daemon.child); m.daemon = null; };
    const driver = (bin, args, opts, cb) => {
      const idle = typeof opts.env[IDLE] === 'string' ? opts.env[IDLE] : null, verb = args.slice(0, 2).join(' ');
      const say = (data) => setImmediate(() => cb(null, JSON.stringify({ success: true, data }), ''));
      const quiet = () => setImmediate(() => cb(Object.assign(new Error('Command failed'), { killed: true, signal: 'SIGTERM' }), '', ''));   // no answer in the bound
      if (verb === 'session info') return m.mute ? quiet() : say({ active: m.daemon !== null, pid: m.daemon ? m.daemon.child.pid : null, socketDir: ROOT, version: '0.38.2' });   // starts nothing, compares nothing
      if (verb === 'close --all') { if (m.shut) return quiet(); m.closes++; end(); return say({ closed: true }); }   // nor does this
      m.asks.push({ verb, idle });
      if (verb === 'get cdp-url' && m.daemon && m.deaf === m.daemon.id) return quiet();   // this browser never states its address
      if (m.fail && verb === 'get cdp-url') { const how = m.fail; m.fail = null; return setImmediate(() => cb(Object.assign(new Error('Command failed'), how === 'silent' ? { killed: true, signal: 'SIGTERM' } : { code: 1 }), '', how === 'silent' ? '' : 'Chrome not found')); }
      if (m.daemon && m.daemon.idle !== idle) { end(); m.restarts++; }
      if (!m.daemon) start(opts.env);
      return say(verb === 'get cdp-url' ? { cdpUrl: `ws://127.0.0.1:${m.port}/devtools/browser/${m.daemon.id}` } : { url: args[1] });
    };
    const home = path.join(ROOT, `ah${++seq}`); fs.mkdirSync(home, { recursive: true });
    m.runs = (Mod) => { const bs = Mod.install({ env: { PATH: PATH_ENV, HOME: home }, homeDir: home, execFileImpl: driver }); m.agent = async (action, params) => { const r = await Mod.runBrowserServeOp(bs, action, params); return m.say ? m.say(action, r) : r; }; };
    m.runs(agent);
    m.hosts = { isLocal: (id) => !id || id === 'local', get: (id) => ({ id }), deviceBounded: async () => ({ browserServe: (action, params) => m.agent(action, params), tcpForward: fakeDm.tcpForward }) };
    return m;
  };
  // one life of the hub over that machine (`data` is kept from one life to the next); on the hub's own machine no driver answers.
  // The bound of a browser's own answer is wide (a busy machine is no fault of the product) but in the scene that waits for it
  const noDriver = (bin, args, opts, cb) => setImmediate(() => (args[0] === '--version' ? cb(null, 'agent-browser 0.38.2\n', '') : cb(Object.assign(new Error('no driver on the hub here'), { code: 1 }), '', '')));
  const hubLife = (Mod, m, data, extra = {}) => {
    const acc = A.create({ hosts: m.hosts, env: () => localEnv, homeDir: HOME, install: false, log: { log: () => { }, warn: () => { } } });
    const k = Mod.create({ dataDir: data, homeDir: HOME, env: () => localEnv, broadcast: () => { }, serverSetting: (x) => settings[x], serverNotice: () => { }, getTelemetry: () => null,
      runtime: F.createBrowserRuntime({ env: localEnv, execFileImpl: noDriver }), facts: F.createBrowserFacts({ env: localEnv, execFileImpl: noDriver }),
      liveKeys: () => new Set([KEY_P]), limits: { ...LIMITS, CONCURRENT_CAP: 4 }, log: { log: () => { }, warn: () => { }, error: () => { } }, tickMs: 3600e3, install: false, access: acc, hostKnown: () => true, answerAskMs: 8000, ...extra });
    return { k, acc, end: () => { k.shutdown(); acc.shutdown(); } };
  };
  // THE SCENE: a hub starts the browser on the machine and ends; each next life is a START of VibeSpace over it.
  // `lives` = [[the hub's module, the agent's module], …]; `before` = what is changed before the last start, `after` = what is done after it
  const scene = async (lives, before = null, extra = {}, after = null) => {
    const m = await machine(lives[0][1]), data = path.join(ROOT, `ad${++seq}`); fs.mkdirSync(data, { recursive: true });
    let h = hubLife(lives[0][0], m, data, extra);
    const p = h.k.createProfile({ label: 'On the other machine', host: HOST }, { owner: { kind: 'session', id: KEY_P } });
    await h.k.attach({ profileId: p.id, browserKey: KEY_P, sessionId: 'sess-p' });
    const first = { ...h.k.browserOf(p.id) }, firstId = m.daemon.id, points = [];
    for (const [i, [hubMod, agentMod]] of lives.slice(1).entries()) {
      h.end();
      m.runs(agentMod); m.asks.length = 0; points.length = 0;
      h = hubLife(hubMod, m, data, { mediator: { available: () => true, port: () => null, list: () => [], repoint: (id, url) => points.push({ id, url }) }, ...extra });
      h.k.list();   // the registry read
      if (before && i === lives.length - 2) before(m, h.k._reg().browsers[p.id], h.k, p.id);
      await h.k.boot();
    }
    if (m.stop) await m.stop;
    const did = after ? await after(m, h.k, p.id) : null;
    const rec = { ...h.k.browserOf(p.id) }, d = m.daemon;
    const out = { restarts: m.restarts, closes: m.closes, asks: m.asks.map((a) => a.idle), verbs: m.asks.map((a) => a.verb).join(' · '), after: did, same: d !== null && d.id === firstId, state: rec.state, first, rec, forwards: h.acc.forwards().map((f) => f.refs), points: [...points], id: p.id, now: { id: d ? d.id : null, pid: d ? d.child.pid : null } };
    h.end();
    return out;
  };
  const seen = (o) => JSON.stringify({ restarts: o.restarts, closes: o.closes, asks: o.asks, verbs: o.verbs, same: o.same, state: o.state, forwards: o.forwards, recorded: o.rec.pid === o.now.pid, error: o.rec.lastError || null });
  const edits = (text, file, pairs) => pairs.reduce((t, [from, to, mode]) => editAnchor(t, from, to, file, mode), text);

  // THE RELEASE's TWO HALVES, put back in copies: the op names no idle time and says none; the hub always asks the driver, says
  // nothing of the idle time, keeps none, and records the driver's number as it read it BEFORE the ask
  const wasText = edits(sText, SF, [
    ["  const idle = idleEnvOf(pid, hubs), said = idle[IDLE_ENV];\n  const cdp = await bs.runtime.cdpUrl(ns, { dir, extraEnv: { ...(viewEnvOf(bs, ns) || {}), ...idle } });", '  const cdp = await bs.runtime.cdpUrl(ns, { dir, extraEnv: viewEnvOf(bs, ns) });'],
    [", idleMs: /^\\d+$/.test(said || '') ? Number(said) : null };", ' };']]);
  const agentWas = MA.load(SF, wasText, 'agent-of-the-release');
  const AFTER = "        try { const after = await machineCall(rec.hostId, 'status', { profileId: rec.profileId }); if (after.active) st = after; } catch { /* the number before it stands */ }\n";
  const hubWas = MA.load(KF, edits(kText, KF, [['      let fwd = await keptForward(rec, st);', '      let fwd = null;'], ['profileId: rec.profileId, idleMs: idle });', 'profileId: rec.profileId });'], [AFTER, ''], [' rec.driverIdle = idle;', '']]), 'hub-of-the-release');

  const cured = await scene([[K, S], [K, S]]);
  ok(cured.restarts === 0 && cured.same === true && cured.asks.length === 0 && cured.state === 'ready', 'r15261 (1): VibeSpace starts again over a paired machine\'s running browser: the SAME browser is there and its driver was asked nothing (the browser itself states the kept address, its id included)', seen(cured));
  ok(cured.rec.pid === cured.first.pid && cured.rec.starttime === cured.first.starttime && cured.rec.remoteCdpUrl === cured.first.remoteCdpUrl && cured.rec.cdpUrl === `ws://127.0.0.1:${cured.rec.forward.localPort}/devtools/browser/${cured.now.id}` && cured.forwards.length === 1 && cured.forwards[0] === 1, '…its record as it was, over ONE new forward held once', JSON.stringify({ forward: cured.rec.forward, forwards: cured.forwards }));
  ok(cured.points.length === 1 && cured.points[0].id === cured.id && cured.points[0].url === cured.rec.cdpUrl, '…and the mediator is pointed at the new forward on this road as on the other', JSON.stringify(cured.points.length));
  const was = await scene([[hubWas, agentWas], [hubWas, agentWas]]);
  ok(was.restarts === 1 && was.same === false && was.asks.length === 1 && was.asks[0] === null && was.state === 'ready' && was.rec.remoteCdpUrl === `${was.first.remoteCdpUrl.replace(/[^/]+$/, '')}${was.now.id}`, 'r15261 RED (the release\'s two halves, copies): the same start asks the address with NO idle time, the driver starts itself again, the person\'s browser is closed and another stands in its place — and the record reads ready, nobody is told', seen(was));

  const oldAgent = await scene([[K, agentWas], [K, agentWas]]);
  ok(oldAgent.restarts === 0 && oldAgent.same === true && oldAgent.asks.length === 0 && oldAgent.state === 'ready', 'r15261 (4): the hub\'s half ALONE is enough where the browser is proven: an agent of the release on the machine, its op as it was — no restart', seen(oldAgent));
  const oldHub = await scene([[hubWas, S], [hubWas, S]]);
  ok(oldHub.restarts === 0 && oldHub.same === true && oldHub.asks.length === 1 && oldHub.asks[0] === '0' && oldHub.state === 'ready', 'r15261 (2): the agent\'s half ALONE is enough: a hub of the release, which always asks the driver, is answered under the idle time that driver was started with (0) — no restart', seen(oldHub));

  // THE BROWSER'S OWN ID IS THE PROOF, whatever the record knows of its driver — over an agent of the release here, whose ask would close it.
  // The record names the driver that runs from then on; what an unknown one runs with is not known
  const KEPT_RULE = '    if (st.pid !== rec.pid && st.daemon && st.daemon.chrome === false) return null;   // the browser that answers there would not be its own';
  const compared = MA.load(KF, editAnchor(kText, KEPT_RULE, '    if (!Number.isInteger(st.pid) || st.pid !== rec.pid || st.starttime == null || st.starttime !== rec.starttime) return null;', KF), 'number-and-start-compared');
  const DRIVER = {
    'another number in the record (what a release wrote that read it before its ask)': (m, rec) => { rec.pid += 1; },
    'another start time in the record': (m, rec) => { rec.starttime += 1; },
    'no start time on either side (a machine with no /proc)': (m, rec) => { rec.starttime = null; m.say = (action, r) => (action === 'status' ? { ...r, starttime: null } : r); },
  };
  for (const [name, change] of Object.entries(DRIVER)) {
    const o = await scene([[K, agentWas], [K, agentWas]], change), red = await scene([[K, agentWas], [compared, agentWas]], change);
    ok(o.asks.length === 0 && o.same === true && o.state === 'ready' && o.forwards.length === 1 && o.forwards[0] === 1 && o.rec.pid === o.now.pid && o.rec.driverIdle === (/another number/.test(name) ? null : 0), `r15261 (1): ${name}: the browser states the kept address, its id included ⇒ it is the recorded one, its driver is asked nothing`, seen(o));
    ok(red.asks.length === 1 && red.asks[0] === null && red.restarts === 1 && red.same === false, '…RED (the driver\'s number and start time asked to agree, a copy): not proven, the driver is asked, the person\'s browser is closed', seen(red));
  }

  // WHERE THE BROWSER IS NOT PROVEN THE RECORDED ONE THE DRIVER IS ASKED — once, under its own idle time; the look's forward is let go
  const CHANGED = {
    noAddress: (m, rec) => { rec.remoteCdpUrl = null; },
    noId: (m, rec) => { rec.remoteCdpUrl = `ws://127.0.0.1:${m.port}/`; },
    another: (m) => { m.answer = 'another'; }, unnamed: (m) => { m.answer = 'unnamed'; }, cut: (m) => { m.answer = 'cut'; }, silent: (m) => { m.answer = 'silent'; },
    empty: (m, rec) => { rec.pid += 1; m.say = (action, r) => (action === 'status' ? { ...r, daemon: { pid: r.pid, starttime: r.starttime, startedAt: null, chrome: false } } : r); },
  };
  const NAMES = { noAddress: 'no kept address', noId: 'a kept address with no browser id', another: 'another browser answers on that port', unnamed: 'a browser that states no address', cut: 'an answer cut mid-way', silent: 'no answer in the bound', empty: 'another driver, with no Chrome under it' };
  for (const key of Object.keys(CHANGED)) {
    const o = await scene([[K, S], [K, S]], CHANGED[key], key === 'silent' ? { answerAskMs: 400 } : {});
    ok(o.asks.length === 1 && o.asks[0] === '0' && o.restarts === 0 && o.state === 'ready' && o.forwards.length === 1 && o.forwards[0] === 1 && o.points.length === 1, `r15261 (1): ${NAMES[key]} ⇒ the driver is asked, once, and nothing starts again; ONE forward is left, held once`, seen(o));
  }
  // THE THREE RULES CUT, in one copy; each scene below meets one of them alone (the two others hold in it whether cut or not)
  const loose = MA.load(KF, edits(kText, KF, [[KEPT_RULE + '\n', ''],
    ['      same = said.ok && (said.url === fwd.url || said.url === kept);', '      same = said.ok;'],
    ['    if (!same && fwd) { try { fwd.close(); } catch { /* none */ } }\n', '']]), 'three-rules-cut');
  const redEmpty = await scene([[K, S], [loose, S]], CHANGED.empty);
  ok(redEmpty.asks.length === 0 && redEmpty.state === 'ready', 'r15261 RED (whether that driver holds a browser is not looked at, a copy): a browser that is not its own is recorded as its', seen(redEmpty));
  const redId = await scene([[K, S], [loose, S]], CHANGED.another);
  ok(redId.asks.length === 0 && redId.state === 'ready', 'r15261 RED (any answer on the port taken, the same copy): another browser is taken for the recorded one', seen(redId));
  const redLook = await scene([[K, S], [loose, S]], CHANGED.cut);
  ok(redLook.asks.length === 1 && redLook.forwards.length === 1 && redLook.forwards[0] === 2, 'r15261 RED (the look\'s forward never let go, the same copy): the machine\'s port is held twice, and one Stop would not close it', seen(redLook));

  // THE ASK ITSELF MAY START THE DRIVER AGAIN (an agent of the release, a browser that could not be proven: the limit that stays): the
  // record names the driver that runs NOW, never the one before the ask. A STOP PRESSED WHILE THE HUB LOOKS: nothing more is asked — the
  // ask would open the browser the person has just closed
  const bare = MA.load(KF, edits(kText, KF, [[AFTER, ''], ['    const stopped = () => stopping.has(rec.profileId) || !B.isLiveBrowser(rec) || reg.browsers[rec.profileId] !== rec;', '    const stopped = () => false;']]), 'no-second-look');
  const again = await scene([[K, S], [K, agentWas]], CHANGED.another), redAgain = await scene([[K, S], [bare, agentWas]], CHANGED.another);
  ok(again.restarts === 1 && again.asks.length === 1 && again.asks[0] === null && again.state === 'ready' && again.rec.pid === again.now.pid && again.rec.driverIdle === null, 'r15261: a browser that cannot be proven, over an agent of the release: its ask names no idle time and the driver starts again (that agent\'s fault, not cured from here) — the record names the driver that runs now, and that it runs with none', seen(again));
  ok(redAgain.restarts === 1 && redAgain.rec.pid !== redAgain.now.pid, 'r15261 RED (the number as it was read before the ask, a copy): the record names a driver that is gone', seen(redAgain));
  const pressed = (m, rec, k, id) => { m.answer = 'another'; m.onLook = () => (m.stop = k.stop(id)); };
  const stop = await scene([[K, S], [K, S]], pressed), redStop = await scene([[K, S], [bare, S]], pressed);
  ok(stop.asks.length === 0 && stop.now.id === null && stop.state === 'stopped' && !stop.rec.lastError && stop.points.every((x) => x.url === null), 'r15261: a Stop pressed while the hub looks at the browser: it is stopped, the driver is asked nothing after it, no browser stands there', seen(stop));
  ok(redStop.asks.length === 1 && redStop.now.id !== null, 'r15261 RED (no look at the record after a wait, the same copy): the ask opens a new browser on the machine after the Stop', seen(redStop));

  // THE UPDATE THAT BRINGS THE CURE: the machine's agent is updated before the new hub's first ask (src/agentd/client.js: the push goes
  // before the hello's ok). A browser that lived through ONE start of the release was opened again by its ask: its driver runs with no
  // idle time; the record names the driver BEFORE it, beside the address of the browser that runs — so it is proven, and asked nothing.
  // Where it cannot be proven its driver is asked, and 0 named to it would close the browser once more
  const ONCE = [[hubWas, agentWas], [hubWas, agentWas]];
  const update = await scene([...ONCE, [K, S]]);
  ok(update.restarts === 1 && update.asks.length === 0 && update.state === 'ready' && update.first.pid !== update.now.pid && update.rec.pid === update.now.pid && update.rec.driverIdle === null, 'r15261: the update itself — a browser the release opened again at an earlier start (that one restart) is NOT closed at this one: it is proven by its id, and the record names its driver from here on', seen(update));
  const updateAsked = await scene([...ONCE, [K, S]], CHANGED.another);
  ok(updateAsked.restarts === 1 && updateAsked.asks.length === 1 && updateAsked.asks[0] === null && updateAsked.state === 'ready' && updateAsked.rec.pid === updateAsked.now.pid, '…nor where it cannot be proven: its driver is asked under what IT was started with, none', seen(updateAsked));

  // r15288 (3): THE RECORD READS «stopped» OVER A BROWSER THAT RUNS — its machine was silent at a start of VibeSpace. The next use of the
  // profile JOINS it as it stands: nothing is opened over the person's active tab, whatever its driver was started with
  const silent = (m) => { m.say = () => { throw new Error('the machine did not answer'); }; };
  const used = async (m, k, id) => { const at = k.browserOf(id).state; m.say = null; m.asks.length = 0; await k.attach({ profileId: id, browserKey: KEY_P, sessionId: 'sess-p' }); return at; };
  const Opens = MA.load(SF, editAnchor(sText, '    if (on.active && (!held || held.chrome)) {', '    if (false) {', SF), 'a-start-always-opens');
  const joined = await scene([[K, S], [K, S]], silent, {}, used), redJoin = await scene([[K, S], [K, Opens]], silent, {}, used);
  ok(joined.after === 'stopped' && joined.verbs === 'get cdp-url' && joined.asks[0] === '0' && joined.restarts === 0 && joined.same === true && joined.state === 'ready' && joined.forwards.length === 1 && joined.forwards[0] === 1, 'r15288 (3): a machine silent at a start of VibeSpace, its browser running: the next use joins that browser — its address is read, no page is opened', seen(joined));
  ok(joined.rec.display !== null && JSON.stringify(joined.rec.display) === JSON.stringify(joined.first.display) && joined.rec.driverIdle === 0, '…and the record keeps how that browser was launched', JSON.stringify({ display: joined.rec.display, first: joined.first.display, idle: joined.rec.driverIdle }));
  ok(redJoin.verbs === 'open about:blank · get cdp-url' && redJoin.same === true, 'r15288 RED (a start that always opens, a copy): the same browser, an empty page opened over the person\'s active tab', seen(redJoin));
  const joinedOnce = await scene([...ONCE, [K, S]], silent, {}, used), redOnce = await scene([...ONCE, [K, Opens]], silent, {}, used);
  ok(joinedOnce.verbs === 'get cdp-url' && joinedOnce.asks[0] === null && joinedOnce.restarts === 1 && joinedOnce.state === 'ready' && joinedOnce.rec.driverIdle === null, '…one the release had opened again at an earlier start (that one restart) is joined too, its driver asked under what IT was started with, none', seen(joinedOnce));
  ok(redOnce.restarts === 2, '…RED (the same copy): the start names its own idle time, and that browser is closed once more', seen(redOnce));
  // r15305: A PERSON's RESTART OVER A RECORD THAT IS NOT LIVE HERE ends the browser that runs there first. A browser that does not state its
  // address refuses every start, and its record reads «failed»; one whose machine was silent at a start of VibeSpace reads «stopped». The
  // red is the keeper before it: the stop of such a record asked its machine nothing. (`restart` = the two steps of the route)
  const restart = async (k, id) => { try { await k.stop(id, { why: 'user' }); return (await k.start(id, { why: 'restarted by the user' })).state; } catch (e) { return e.code; } };
  const tryStart = (k, id) => k.start(id, { why: 'attach' }).then((b) => b.state, (e) => e.code);
  const unasked = MA.load(KF, editAnchor(kText, "        if (why === 'user' && p0 && rec.hostId && !rec.external && !keepsFolderOf(profileId)) {", '        if (false) {', KF), 'a-stop-not-live-asks-nothing');
  const refusedThen = async (m, k, id) => { m.say = null; m.deaf = m.daemon.id; const code = await tryStart(k, id), b = { ...k.browserOf(id) }; m.asks.length = 0; return { code, state: b.state, mark: b.joinRefused || null, said: b.lastError, then: await restart(k, id) }; };
  const wayOut = await scene([[K, S], [K, S]], silent, {}, refusedThen), redWayOut = await scene([[K, S], [unasked, S]], silent, {}, refusedThen);
  ok(wayOut.after.code === 'no_cdp' && wayOut.after.state === 'failed' && wayOut.after.mark === 'no_cdp' && /did not state its address — no page was opened .*the user presses Restart on its row/.test(wayOut.after.said), 'r15305: a start over a browser that does not state its address is refused, no page opened; the record keeps that refusal for its row, whose sentence names Restart', wayOut.after);
  ok(wayOut.after.then === 'ready' && wayOut.closes === 1 && wayOut.same === false && wayOut.verbs === 'open about:blank · get cdp-url' && wayOut.state === 'ready' && !wayOut.rec.joinRefused && !wayOut.rec.lastError && wayOut.forwards.length === 1, '…Restart asks its machine\'s stop, once, and a fresh browser runs there', seen(wayOut));
  ok(redWayOut.after.then === 'no_cdp' && redWayOut.closes === 0 && redWayOut.same === true && redWayOut.state === 'failed', 'r15305 RED (that stop asks nothing, a copy): Restart is refused as the start was — the person has no way out', seen(redWayOut));
  const pressedOn = async (m, k, id) => { const at = k.browserOf(id).state; m.say = null; m.asks.length = 0; return { at, then: await restart(k, id) }; };
  const fresh = await scene([[K, S], [K, S]], silent, {}, pressedOn), redFresh = await scene([[K, S], [unasked, S]], silent, {}, pressedOn);
  ok(fresh.after.at === 'stopped' && fresh.after.then === 'ready' && fresh.closes === 1 && fresh.same === false && fresh.verbs === 'open about:blank · get cdp-url', 'r15305: a machine silent at a start of VibeSpace, its record «stopped»: Restart is a fresh browser there too', seen(fresh));
  ok(redFresh.after.then === 'ready' && redFresh.closes === 0 && redFresh.same === true && redFresh.verbs === 'get cdp-url', 'r15305 RED (the same copy): the person pressed Restart for a fresh browser, and the old one is joined', seen(redFresh));
  // …asked by a person's press alone; a machine that cannot be asked is said on the record, once however often it is pressed
  const away = (m) => { const real = m.agent; m.agent = async () => { throw new Error('the machine did not answer'); }; return () => { m.agent = real; }; };
  const unreached = async (m, k, id) => { const back = away(m); await k.stop(id, { why: 'user' }); await k.stop(id, { why: 'user' }); back(); m.say = null; await k.stop(id, { why: 'idle' }); return String(k.browserOf(id).lastError).split('could not be asked to stop it').length - 1; };
  const said1 = await scene([[K, S], [K, S]], silent, {}, unreached);
  ok(said1.after === 1 && said1.closes === 0 && said1.same === true && said1.state === 'stopped', 'r15305: a machine that cannot be asked: the record says that the browser may still run there; the idle clock\'s own stop asks nothing', seen(said1));
  // …and never where that machine's folder is not proven this VibeSpace's (keepsFolderOf): a folder known a copy, its record another one's.
  // The record is set by hand after the look at the folder: here such a record is held, and a held one is answered before
  const othersBrowser = async (Mod) => {
    const m = await machine(S), data = path.join(ROOT, `ad${++seq}`); fs.mkdirSync(data, { recursive: true });
    let h = hubLife(K, m, data);
    const p = h.k.createProfile({ label: 'On the other machine', host: HOST }, { owner: { kind: 'session', id: KEY_P } });
    await h.k.start(p.id, { why: 'attach' }); h.end();
    const mark = path.join(data, 'browser-env', HMK.ID_FILE), prior = HMK.mintHubId(); fs.writeFileSync(mark, JSON.stringify({ ...JSON.parse(fs.readFileSync(mark, 'utf8')), prior }));
    h = hubLife(Mod, m, data); h.k.list();
    const rec = h.k._reg().browsers[p.id], held = !!rec.held; Object.assign(rec, { hub: prior, state: 'stopped' });
    const view = await h.k.stop(p.id, { why: 'user' }); h.end();
    return { held, closes: m.closes, runs: m.daemon !== null, state: view.state };
  };
  const others = await othersBrowser(K), redOthers = await othersBrowser(MA.load(KF, editAnchor(kText, " && !rec.external && !keepsFolderOf(profileId)) {", ' && !rec.external) {', KF), 'a-folder-not-proven-asked'));
  ok(!others.held && others.closes === 0 && others.runs && others.state === 'stopped' && !redOthers.held && redOthers.closes === 1 && !redOthers.runs, 'r15328: a record that may stand for another VibeSpace\'s browser: nothing is asked of its machine, and that browser runs on (RED, a copy without the condition: it is closed)', { others, redOthers });

  // r15305: SILENCE IS NOT «NOTHING RUNS» — `session info` that ran out its bound (a page's dialog can hold the driver), in the three places
  const took = MA.load(SF, edits(sText, SF, [[', ...(info.ok === false ? { unread: true } : {}) };', ' };'], ['    if (noAnswer(on)) return ', '    if (false) return '], ['!(before.active || noAnswer(before))', '!before.active']]), 'silence-taken-for-nothing-runs');
  const mute = (m) => { m.mute = true; }, spoken = async (m, k, id) => { const b = k.browserOf(id), at = `${b.state}: ${b.lastError}`, code = await tryStart(k, id), verbs = m.asks.map((a) => a.verb).join(' · '); m.mute = false; return { at, code, verbs, then: await used(m, k, id) }; };
  const heard = await scene([[K, S], [K, S]], mute, {}, spoken), redHeard = await scene([[K, S], [K, took]], mute, {}, spoken);
  ok(/^stopped: dev-9 could not read whether its browser runs/.test(heard.after.at) && heard.after.code === 'browser_unread' && heard.after.verbs === '' && heard.after.then === 'failed' && heard.verbs === 'get cdp-url' && heard.same === true && heard.state === 'ready', 'r15305: a driver that does not answer: the adoption says that it could not be read, the start is refused by name and opens nothing, and the browser is joined once it answers', { ...heard.after, seen: seen(heard) });
  ok(/reports the browser daemon gone/.test(redHeard.after.at) && /^open about:blank/.test(redHeard.after.verbs), 'r15305 RED (silence taken for «nothing runs», a copy): recorded as gone, and an empty page opened over the person\'s active tab', redHeard.after);
  const shutUp = async (agentMod) => { const m = await machine(agentMod); await m.agent('start', { profileId: 'bp-0000a0b7', idleMs: 0 }); m.mute = true; m.shut = true; return { code: (await m.agent('stop', { profileId: 'bp-0000a0b7' })).code || 'ok', runs: m.daemon !== null }; };
  const shut = await shutUp(S), redShut = await shutUp(took);
  ok(shut.code === 'stop_failed' && shut.runs && redShut.code === 'ok' && redShut.runs, 'r15305: a stop its driver answers nothing to failed, by name (RED, the same copy: «nothing ran», and the browser runs on)', { shut, redShut });

  // WHAT COUNTS AS A BROWSER THAT RUNS: the driver and a Chrome under it; where no table names the driver, its own answer decides
  const m5 = await machine(S), said5 = {};
  const start5 = async (k, { rows = 0, fail = null, mute = false } = {}) => {
    const pid = m5.daemon ? m5.daemon.child.pid : 0;   // the table as the scene has it: nobody's process is read
    F.daemonRows = async () => (rows ? [{ pid, ppid: 1, starttime: null, argv: ['agent-browser'], env: { AGENT_BROWSER_DAEMON: '1' } }, ...(rows > 1 ? [{ pid: pid + 1, ppid: pid, starttime: null, argv: ['chrome'] }] : [])] : []);
    m5.asks.length = 0; m5.fail = fail; m5.mute = mute;
    const r = await m5.agent('start', { profileId: 'bp-0000a0b5', idleMs: 0 }); F.daemonRows = async () => [];
    said5[k] = `${r.ok ? (r.joined ? 'joined' : 'launched') : r.code}: ${m5.asks.map((a) => a.verb).join(' · ')}`; return r;
  };
  await start5('nothing runs'); await start5('a Chrome under it', { rows: 2 }); await start5('no Chrome under it', { rows: 1 }); await start5('no table, it answers');
  await start5('no table, it refuses', { fail: 'refuses' }); const mute5 = await start5('no table, it is silent', { fail: 'silent' }), deaf5 = await start5('a Chrome under it, it refuses', { rows: 2, fail: 'refuses' }), dumb5 = await start5('its driver does not answer', { rows: 2, mute: true });
  const OPENED = 'launched: open about:blank · get cdp-url';
  ok(JSON.stringify(said5) === JSON.stringify({ 'nothing runs': OPENED, 'a Chrome under it': 'joined: get cdp-url', 'no Chrome under it': OPENED, 'no table, it answers': 'joined: get cdp-url', 'no table, it refuses': 'launched: get cdp-url · open about:blank · get cdp-url', 'no table, it is silent': 'no_cdp: get cdp-url', 'a Chrome under it, it refuses': 'no_cdp: get cdp-url', 'its driver does not answer': 'browser_unread: ' }) && [mute5, deaf5, dumb5].every((r) => /no page was opened.*presses Restart on its row/.test(r.error)),
    'r15288 (3): what a start joins: a driver with a Chrome under it, or one no table names that states an address; a driver alone is launched into; a browser that does not state its address, or a driver that does not answer, is refused by name, no page opened over it', said5);

  // A MACHINE WHOSE PROCESSES CANNOT BE READ (no /proc, a Mac): the browser is proven by its id there too. Where it is not, the driver's
  // environment cannot be read, so WHAT THE HUB KEEPS of it (driverIdle) is what the ask names. (`another` = not proven at the last start)
  const OWN = '  const own = pid ? F.procEnvOf(pid, [IDLE_ENV]) : null;', NO_START = ['F.procStart(info.pid)', 'null', 'all'];
  const macText = edits(sText, SF, [[OWN, '  const own = null;'], NO_START]);
  const agentMac = MA.load(SF, macText, 'no-proc'), agentWasMac = MA.load(SF, edits(wasText, SF, [NO_START]), 'agent-of-the-release-no-proc');
  const macLate = await scene([[K, agentWasMac], [K, agentWasMac]]), redLate = await scene([[K, agentWasMac], [compared, agentWasMac]]);
  ok(macLate.restarts === 0 && macLate.same === true && macLate.asks.length === 0 && macLate.state === 'ready' && macLate.rec.starttime === null, 'r15261 (no /proc): over an agent of the release too the browser is left as it is, its driver asked nothing', seen(macLate));
  ok(redLate.restarts === 1 && redLate.same === false, '…RED (the start time asked to agree, the same copy): no start time there, so nothing is ever proven — the first start after the browser was opened closes it', seen(redLate));
  const macNew = await scene([[K, agentMac], [K, agentMac], [K, agentMac]], CHANGED.another);
  ok(macNew.restarts === 0 && macNew.same === true && macNew.asks.length === 1 && macNew.asks[0] === '0' && macNew.state === 'ready' && macNew.rec.driverIdle === 0, 'r15261 (no /proc): a browser this hub opened there, not proven at a later start: its driver is asked under 0, what it was started with — the same browser', seen(macNew));
  const macUpdate = await scene([...ONCE, [K, agentMac], [K, agentMac]], CHANGED.another);
  ok(macUpdate.restarts === 1 && macUpdate.asks.length === 1 && macUpdate.asks[0] === null && macUpdate.state === 'ready' && macUpdate.rec.pid === macUpdate.now.pid && macUpdate.rec.driverIdle === null, 'r15261 (no /proc): the update, then one start more where it is not proven: what a driver under another number ran with was not known to this hub, that is kept, and none is named — nothing starts again after the release\'s one restart', seen(macUpdate));
  const macOlder = await scene([...ONCE, [hubWas, agentWas], [K, agentMac]], CHANGED.another);
  ok(macOlder.restarts === 1 && macOlder.asks.length === 1 && macOlder.asks[0] === null && macOlder.state === 'ready', '…and a record the release adopted twice names the right driver, not what it runs with: an adopted record without that word reads none, what the release\'s ask left', seen(macOlder));
  const macSame = await scene([[hubWas, agentMac], [hubWas, agentMac]]);
  ok(macSame.restarts === 0 && macSame.asks.length === 1 && macSame.asks[0] === '0' && macSame.state === 'ready', '…and there a hub of the release, which says nothing, is answered under the 0 every hub starts with', seen(macSame));
  const keptZero = MA.load(KF, editAnchor(kText, '  const driverIdleOf = (rec) => (rec.driverIdle !== undefined ? rec.driverIdle : rec.adoptedAt ? null : 0);', '  const driverIdleOf = () => 0;', KF), 'zero-for-every-record');
  const redKept = await scene([...ONCE, [keptZero, agentMac], [keptZero, agentMac]], CHANGED.another);
  ok(redKept.restarts === 2 && redKept.asks.length === 1 && redKept.asks[0] === '0', 'r15261 RED (0 taken for every record, a copy): the start after the update closes the browser once more', seen(redKept));
  const agentZero = MA.load(SF, editAnchor(macText, '  return hubs === null ? {} : ', '  return ', SF), 'zero-whatever');
  const redUpdate = await scene([...ONCE, [K, agentZero]], CHANGED.another);
  ok(redUpdate.restarts === 2 && redUpdate.asks.length === 1 && redUpdate.asks[0] === '0', 'r15261 RED (0 named whatever the driver was started with, a copy): the update that brings the cure closes the browser once more', seen(redUpdate));
  // r15305: WHAT THE HUB KNOWS OF THAT DRIVER rides the start that may join it, and a start that failed in between loses nothing of it
  const between = async (m, k, id) => { const back = away(m); await tryStart(k, id); back(); return used(m, k, id); };
  const kept = await scene([...ONCE, [K, agentMac]], silent, {}, between);
  ok(kept.after === 'failed' && kept.verbs === 'get cdp-url' && kept.asks[0] === null && kept.restarts === 1 && kept.state === 'ready' && kept.rec.driverIdle === null && kept.rec.adoptedAt > 0 && kept.rec.display !== null && JSON.stringify(kept.rec.display) === JSON.stringify(kept.first.display), 'r15305 (no /proc): a start its machine did not answer, then the next use: the join\'s ask names what the hub knew before it (none) — the same browser, and its record keeps how it was launched', seen(kept));
  // NOT KNOWN IS NEVER 0 (r15328; the real driver's reading: either word closes a browser that runs with the other): a driver that runs with 0
  // is named 0 after a failed start, one that runs with none is named none, and so is one this hub has no record of
  const zero = await scene([[K, agentMac], [K, agentMac]], silent, {}, between);
  ok(zero.after === 'failed' && zero.verbs === 'get cdp-url' && zero.asks[0] === '0' && zero.restarts === 0 && zero.same === true && zero.rec.driverIdle === 0, 'r15305 (no /proc): …and a driver this hub started is named the 0 it runs with, over a start that failed in between', seen(zero));
  const unknown = async (m, k, id) => { delete k._reg().browsers[id]; m.say = null; m.asks.length = 0; return tryStart(k, id); };
  const blank = await scene([...ONCE, [K, agentMac]], silent, {}, unknown);
  ok(blank.after === 'ready' && blank.verbs === 'get cdp-url' && blank.asks[0] === null && blank.restarts === 1 && blank.rec.driverIdle === null, 'r15328 (no /proc): a browser this hub has no record of: the start says that it does not know, the ask names none, and nothing starts again', seen(blank));
  const NOTHING_CARRIED = MA.load(KF, editAnchor(kText, 'rec.driverIdle = idleKnownOf(was); }', 'rec.driverIdle = idleKnownOf(null); }', KF), 'nothing-carried'), OWN_ALONE = MA.load(KF, editAnchor(kText, ' runsIdle: rec.driverIdle,', '', KF), 'its-own-idle-time-alone'), UNKNOWN_ZERO = MA.load(KF, editAnchor(kText, 'rec.remoteCdpUrl) ? driverIdleOf(rec) : null);', 'rec.remoteCdpUrl) ? driverIdleOf(rec) : 0);', KF), 'not-known-is-zero');
  const redZero = await scene([[K, agentMac], [NOTHING_CARRIED, agentMac]], silent, {}, between), redKeptNone = await scene([...ONCE, [OWN_ALONE, agentMac]], silent, {}, between), redBlank = await scene([...ONCE, [UNKNOWN_ZERO, agentMac]], silent, {}, unknown);
  ok(redZero.asks[0] === null && redZero.restarts === 1 && redKeptNone.asks[0] === '0' && redKeptNone.restarts === 2 && redBlank.asks[0] === '0' && redBlank.restarts === 2, 'r15305 / r15328 RED (three copies: nothing carried to the new record; the start names its own idle time alone; not known written as 0): each closes the person\'s browser once more', [redZero, redKeptNone, redBlank].map(seen));
  // …and the driver a join names is the one that runs AFTER its ask, which may have started it again
  const joinTwice = async (agentMod) => { const m = await machine(agentMod), id = 'bp-0000a0b6'; await m.agent('start', { profileId: id, idleMs: 0 }); const r = await m.agent('start', { profileId: id, idleMs: 0, runsIdle: null }); return { joined: r.joined === true, restarts: m.restarts, named: r.pid === m.daemon.child.pid, idle: r.idleMs }; };
  const late = await joinTwice(agentMac), redLateJoin = await joinTwice(MA.load(SF, editAnchor(macText, 'runs = after.active ? after : on;', 'runs = on;', SF), 'the-number-before-the-ask'));
  ok(late.joined && late.restarts === 1 && late.named && late.idle === null && redLateJoin.restarts === 1 && !redLateJoin.named, 'r15305 (no /proc): a join whose ask started the driver again names the driver that runs now (RED, a copy: the one before the ask, gone)', { late, redLateJoin });
  for (const r of copiesCensus(MA.files, MA.dir, REPO, { minCopies: 10, label: '④b ' })) ok(verdictOf(r.pass), r.name, r.detail);
  F.daemonRows = tableOf;
}

// ═══ ⑤ routes + the shipped CLI ═════════════════════════════════════════════
console.log('— ⑤ the routes and the CLI: providers, create with host/cdpPort, refusals by name, --print withholds the CDP pair');
let srv = null;
{
  // a fresh CDP target for the route/CLI leg
  const cdp2 = http.createServer((req, res) => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ Browser: 'Fake/2.0' })); });
  servers.add(cdp2);
  const CDP2 = await new Promise((r) => cdp2.listen(0, '127.0.0.1', () => r(cdp2.address().port)));
  const express = require('express');
  const R = require('../src/routes/browser.js');
  const kR = mkKeeper(new Set([KEY_A]));
  const TOKEN_A = 'vsst_' + 'a'.repeat(24);
  const active = new Map([['sess-1', { agentToken: TOKEN_A, _browserKey: KEY_A }]]);
  const app = express(); app.use(express.json());
  R.setup({ keeper: kR, activeSessions: active, browserEnv: () => null, forwards: () => access.forwards() });
  app.use(R.router);
  srv = await new Promise((r) => { const s = app.listen(0, '127.0.0.1', () => r(s)); });
  servers.add(srv);
  const API = `http://127.0.0.1:${srv.address().port}`;
  const j = async (method, p, body, headers = {}) => {
    const res = await fetch(API + p, { method, headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...headers }, body: body !== undefined ? JSON.stringify(body) : undefined });
    let json = null; try { json = await res.json(); } catch { /* none */ }
    return { status: res.status, json };
  };
  const bearer = (t) => ({ Authorization: 'Bearer ' + t });
  let r = await j('GET', '/api/browser/providers');
  ok(r.status === 200 && r.json.providers.length === B.providerIds().length && !('proof' in r.json) && !('egress' in r.json) && !('cloakSites' in r.json) && !('cloak' in r.json) && r.json.host === null && r.json.hostKnown === true && verdictOf(Array.isArray(r.json.forwards)), 'GET /api/browser/providers: the rows and the forwards — no §7.2.1 record, allowlist or site list any more (lane engine-spi-egress L3)');
  r = await j('GET', '/api/browser/providers?host=dev-1');
  ok(r.status === 200 && r.json.hostKnown === true && r.json.providers.find((x) => x.id === 'cloud:browserbase').onHost.code === 'provider_needs_local_key' && r.json.providers.find((x) => x.id === 'chromium').onHost.ok === true, '?host=dev-1: the verdict FOR that machine per row (a host the route answers ABOUT is not refused)');
  r = await j('GET', '/api/browser/providers?host=nope');
  ok(r.status === 200 && r.json.hostKnown === false, '?host=nope: answered, with hostKnown false');
  r = await j('GET', '/api/browser/profiles?host=other-box');
  ok(r.status === 400 && r.json.code === 'unsupported-host', 'the registry routes still refuse a non-local host by name (the registry is the hub\'s)');
  r = await j('POST', '/api/browser/profiles', { label: 'Their Chrome (route)', provider: 'cdp', host: 'dev-1', cdpPort: CDP2 });
  ok(r.status === 200 && r.json.profile.host === 'dev-1' && r.json.profile.cdpPort === CDP2 && r.json.profile.dir === null, 'POST /api/browser/profiles with host + cdpPort creates the remote cdp profile', JSON.stringify(r.json));
  const extRoute = r.json.profile.id;
  r = await j('POST', '/api/browser/profiles', { label: 'Cloaked', provider: 'cloud:agentcore' });
  ok(r.status === 400 && r.json.code === 'provider_unavailable' && verdictOf(/unverified/.test(r.json.error)), 'an unwired row (agentcore) ⇒ 400 provider_unavailable naming why');
  r = await j('POST', '/api/browser/profiles', { label: 'Cloaked', provider: 'cloak' });
  ok(r.status === 400 && r.json.code === 'provider_unknown' && verdictOf(/unknown provider "cloak"/.test(r.json.error)), 'the removed backend ⇒ 400 provider_unknown by name (no shim)', JSON.stringify(r.json).slice(0, 300));
  r = await j('POST', '/api/browser/profiles', { label: 'Elsewhere', host: 'nope' });
  ok(r.status === 400 && r.json.code === 'unsupported-host' && verdictOf(/not a paired machine/.test(r.json.error)), 'an unpaired host ⇒ 400 unsupported-host by name');
  r = await j('POST', '/api/browser/profiles', { label: 'Portless', provider: 'cdp' });
  ok(r.status === 400 && r.json.code === 'cdp_port_required', 'cdp without a port ⇒ 400 cdp_port_required');
  r = await j('GET', '/api/browser/profiles');
  ok(r.status === 200 && gateOf(Array.isArray(r.json.providers)) && r.json.providers.length === B.providerIds().length, 'the digest carries the provider rows');
  r = await j('POST', '/api/browser/attach', { sessionId: 'sess-1', profile: extRoute });
  ok(r.status === 200 && !('cdpUrl' in r.json) && gateOf(r.json.env.some(B.isCdpPair)) && r.json.browser.hostId === 'dev-1' && r.json.browser.cdpUrl === undefined, 'attach over the route: the env carries the pair, the UI answer no top-level cdpUrl and the browser view none either');
  r = await j('GET', '/api/agent/browser/providers?host=dev-1', undefined, bearer(TOKEN_A));
  ok(r.status === 200 && r.json.providers.find((x) => x.id === 'cdp').onHost.ok === true, 'the agent-side providers route answers the same rows');
  // the shipped CLI
  const cliEnv = { PATH: PATH_ENV, HOME, FAKE_AB_STATE: AB_STATE, VIBESPACE_API: API, VIBESPACE_SESSION_TOKEN: TOKEN_A };
  // run the shipped CLI under THIS node (the r7 lesson) and ASYNC: the route server it talks to
  // runs in THIS process, so a spawnSync would block the very loop that has to answer it
  const cli = (args) => new Promise((resolve) => execFile(process.execPath, [path.join(REPO, 'data/bin/vibespace-browser'), ...args], { env: cliEnv, encoding: 'utf8', timeout: 20000 }, (err, stdout, stderr) => resolve({ status: err ? (typeof err.code === 'number' ? err.code : null) : 0, stdout: String(stdout || ''), stderr: String(stderr || '') + (err && typeof err.code !== 'number' ? `\n[spawn error] ${err.message}` : '') })));
  const pv = await cli(['providers', '--host', 'dev-1']);
  ok(pv.status === 0 && gateOf(/✗ cloud:browserbase/.test(pv.stdout)) && gateOf(/provider_needs_local_key|needs a key/.test(pv.stdout)) && gateOf(/✓ chromium/.test(pv.stdout)) && !/cloak|egress measurement/i.test(pv.stdout), 'vibespace-browser providers --host dev-1 prints each row with its verdict (no egress record line any more)', pv.stdout + pv.stderr);
  const nw = await cli(['new', 'Laptop Chrome', '--provider', 'cdp', '--host', 'dev-1', '--cdp-port', String(CDP2)]);
  ok(nw.status === 0 && verdictOf(/reaching an existing browser over CDP \(dev-1:\d+; nothing is started\)/.test(nw.stdout)), 'vibespace-browser new --provider cdp --host --cdp-port says what it made', nw.stdout + nw.stderr);
  const newId = /\((bp-[0-9a-f]{8})\)/.exec(nw.stdout)?.[1];
  const up = await cli(['use', newId]);
  ok(up.status === 0 && !/AGENT_BROWSER_CDP=|ws:\/\/|devtools/i.test(up.stdout + up.stderr) && !/export /.test(up.stdout) && verdictOf(/attached — run `vibespace-browser <verb>`/.test(up.stdout)), '`use` of a reached browser prints no env and no CDP url (§5.1; takeover C2: there is nothing to export)', up.stdout + up.stderr);
  const cl = await cli(['new', 'Agentcore box', '--provider', 'cloud:agentcore']);
  ok(cl.status !== 0 && verdictOf(/provider_unavailable/.test(cl.stdout + cl.stderr)), 'the CLI prints the typed refusal for an unwired row (agentcore)', cl.stdout + cl.stderr);
  const pf = await cli(['profiles']);
  ok(pf.status === 0 && verdictOf(/cdp on dev-1 cdp:\d+/.test(pf.stdout)), '`profiles` shows host + cdp port on the row', pf.stdout);
  await kR.stop(extRoute, { why: 'user' }).catch(() => { });
  await kR.stop(newId, { why: 'user' }).catch(() => { });
  kR.shutdown();
  await new Promise((r) => srv.close(() => r())); servers.delete(srv);
  await new Promise((r) => cdp2.close(() => r())); servers.delete(cdp2);
}

// ═══ ⑥ the egress proxy over real loopback sockets ═════════════════════════
console.log('— ⑥ the allowlisting egress proxy (§7.2.1: enforcing, not observed)');
{
  const target = http.createServer((req, res) => { res.writeHead(200, { 'Content-Type': 'text/plain' }); res.end('hi ' + req.url); });
  servers.add(target);
  const TP = await new Promise((r) => target.listen(0, '127.0.0.1', () => r(target.address().port)));
  let list = 'allowed.test, .sub.test';
  let told1 = 0;   // 主开发 r12523 (a): its hearer is told at each refusal kept
  const jlines = [];   // row B-ae8c (主开发 r12154 (2)): the proxy's journal, read — the keeper hands its profile's id as `who`
  const proxy = E.create({ allowlist: () => list, resolve: (h) => (h === 'allowed.test' || h.endsWith('.sub.test') ? '127.0.0.1' : h), log: { log: (l) => jlines.push(String(l)) }, who: 'bp-0000abcd', onRefused: () => { told1++; } });
  const PP = await proxy.listen();
  ok(gateOf(Number.isInteger(PP)) && PP > 0 && proxy.url() === `http://127.0.0.1:${PP}`, `the proxy listens on loopback:${PP}`);
  const raw = (lines2) => new Promise((resolve) => {
    const s = net.connect({ host: '127.0.0.1', port: PP }); let buf = '';
    s.on('data', (d) => { buf += d; }); s.on('close', () => resolve(buf)); s.on('error', () => resolve(buf));
    s.once('connect', () => s.write(lines2));
    setTimeout(() => { try { s.destroy(); } catch { /* gone */ } }, 3000);
  });
  const tunnel = (host) => new Promise((resolve) => {
    const s = net.connect({ host: '127.0.0.1', port: PP }); let buf = '', stage = 0;
    s.on('data', (d) => { buf += d; if (stage === 0 && /\r\n\r\n/.test(buf)) { if (/ 200 /.test(buf)) { stage = 1; buf = ''; s.write(`GET /through HTTP/1.1\r\nHost: ${host}\r\nConnection: close\r\n\r\n`); } else { s.end(); } } });
    s.on('close', () => resolve({ stage, buf })); s.on('error', () => resolve({ stage, buf }));
    s.once('connect', () => s.write(`CONNECT ${host}:${TP} HTTP/1.1\r\nHost: ${host}:${TP}\r\n\r\n`));
    setTimeout(() => { try { s.destroy(); } catch { /* gone */ } }, 3000);
  });
  const t1 = await tunnel('allowed.test');
  ok(t1.stage === 1 && verdictOf(/hi \/through/.test(t1.buf)), 'CONNECT to an allowlisted host: 200 Connection Established, bytes tunnelled both ways');
  const t2 = await tunnel('a.sub.test');
  ok(t2.stage === 1 && verdictOf(/hi \/through/.test(t2.buf)), 'a dotted-suffix rule admits a sub-domain');
  const t3 = await tunnel('blocked.test');
  ok(t3.stage === 0 && gateOf(/HTTP\/1\.1 403/.test(t3.buf)) && verdictOf(/egress refused: blocked.test is not in the egress allowlist/.test(t3.buf)), 'CONNECT to a host not listed: 403 with the verdict\'s own sentence, socket closed');
  const t4 = await tunnel('localhost');
  ok(t4.stage === 0 && gateOf(/403/.test(t4.buf)) && verdictOf(/loopback/.test(t4.buf)), 'CONNECT to loopback is refused even though 127.0.0.1 is where the target lives (never a way back into the hub)');
  const g1 = await raw(`GET http://allowed.test:${TP}/plain HTTP/1.1\r\nHost: allowed.test\r\nConnection: close\r\n\r\n`);
  ok(gateOf(/HTTP\/1\.1 200/.test(g1)) && verdictOf(/hi \/plain/.test(g1)), 'plain http through the proxy for an allowlisted host');
  const g2 = await raw(`GET http://blocked.test:${TP}/plain HTTP/1.1\r\nHost: blocked.test\r\nConnection: close\r\n\r\n`);
  ok(gateOf(/HTTP\/1\.1 403/.test(g2)) && verdictOf(/egress refused/.test(g2)), 'plain http to a host not listed: 403');
  const g3 = await raw('GET /relative HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n');
  ok(verdictOf(/HTTP\/1\.1 400/.test(g3)), 'a non-proxy (origin-form) request is refused 400 — it is a proxy, not a server');
  list = '';
  const t5 = await tunnel('allowed.test');
  ok(t5.stage === 0 && gateOf(/403/.test(t5.buf)) && verdictOf(/empty/.test(t5.buf)), 'the allowlist is re-read per request: emptied ⇒ the same host is now refused (deny by default)');
  // allowed: t1, t2, g1 · refused: t3, t4, g2, t5 (g3's 400 is a malformed request, not a verdict)
  ok(proxy.stats.allowed === 3 && proxy.stats.refused === 4, `stats count what happened (${proxy.stats.allowed} allowed / ${proxy.stats.refused} refused)`);
  // row B-ae8c (主开发 r12154 (2)): each refusal is kept with its CODE (the row's words read it), and the journal says the profile's
  // id, the code and the count of that code — never the site (the site stays in the bounded list and the page's 403)
  const rec = proxy.recent().map((r) => `${r.host}=${r.code}`);
  ok(rec.join(' ') === 'blocked.test=not_listed localhost=local_address blocked.test=not_listed allowed.test=list_empty',
    'B-ae8c: the list keeps each refusal with its code — not on the list, a local address, the list empty', rec);
  const refusedLines = jlines.filter((l) => /refused/.test(l));
  ok(refusedLines.length === 4 && refusedLines.every((l) => /^\[bp-0000abcd\] refused a (CONNECT|request) \((not_listed|local_address|list_empty)\) — \d+ of this reason since \d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(l)) && !refusedLines.some((l) => /blocked\.test|localhost|allowed\.test|sub\.test/.test(l))
    && /\(not_listed\) — 2 of this reason/.test(refusedLines[2] || ''),
    'B-ae8c: the journal\'s refusal lines say the profile\'s id, the reason\'s code and its count since when (r12523 (d)) — no site in any (the second «not on its list» counts 2)', refusedLines);
  ok(told1 === 4, `r12523 (a): its hearer was told once a refusal (${told1} for 4)`);
  // r12828 u3: a wall clock stepped back must not silence a kind for hours — a mark in the future does not pace
  { const realNow = Date.now, back = realNow() - 3600e3, before = jlines.length; let mid = before; Date.now = () => back;
    try { await tunnel('blocked.test'); mid = jlines.length; Date.now = () => back + 1000; await tunnel('blocked.test'); } finally { Date.now = realNow; }   // r12862 W5: and a second one right after
    ok(jlines.slice(before, mid).some((l) => /refused a CONNECT \(list_empty\)/.test(l)), 'r12828 u3: with the clock stepped back an hour, the same kind is said again (its mark lies in the future and does not pace)', jlines.slice(before, mid));
    ok(!jlines.slice(mid).some((l) => /refused a CONNECT \(list_empty\)/.test(l)), 'r12862 W5: right after that saying, a second refusal of the same kind is paced again (its mark was set at the saying)', jlines.slice(mid)); }
  // r12523 (b): THE PROFILE'S OWN PROXY's refusal joins the list with its own code, marked upstream; its line names no site
  { let told2 = 0; const jl2 = [];
    const up = E.create({ allowlist: () => 'allowed.test', upstream: () => ({ refused: { code: 'proxy_credential_unreadable', sentence: 'the vault is locked' } }), log: { log: (l) => jl2.push(String(l)) }, who: 'bp-0000abce', onRefused: () => { told2++; } });
    const UP = await up.listen();
    const r502 = await new Promise((resolve) => { const s0 = net.connect({ host: '127.0.0.1', port: UP }); let b = ''; s0.on('data', (d) => { b += d; }); s0.on('close', () => resolve(b)); s0.on('error', () => resolve(b)); s0.once('connect', () => s0.write('CONNECT allowed.test:443 HTTP/1.1\r\nHost: allowed.test:443\r\n\r\n')); setTimeout(() => { try { s0.destroy(); } catch { /* gone */ } }, 3000); });
    const ur = up.recent();
    ok(/ 502 /.test(r502) && ur.length === 1 && ur[0].code === 'proxy_credential_unreadable' && ur[0].by === 'upstream' && ur[0].host === 'allowed.test' && told2 === 1
      && jl2.some((l) => /^\[bp-0000abce\] the profile's proxy could not be used for a CONNECT \(proxy_credential_unreadable\) — 1 of this reason since /.test(l)) && !jl2.some((l) => /allowed\.test/.test(l)),
      'r12523 (b): the profile\'s own proxy refusing (its password unread) — 502, kept in the list with its own code, marked upstream (the agent\'s note reads the list\'s own only); the journal names no site', { ur, jl2, told2 });
    await up.close(); }
  await proxy.close();
  await new Promise((r) => target.close(() => r())); servers.delete(target);
}

// B-b403 (lane bl-scratch, 2026-11-17): ③'s real daemon is setsid-detached by design (it outlives a hub), and dmReal.stop() drops
// the link only — so it outlived every run, adopted by the user manager. The suite ends the daemon of its own root, and waits.
{
  try { dmReal?.stop?.(); } catch { /* gone */ }
  if (!enderTakes()) console.log(`  ○ SKIP B-b403's daemon end: the daemon root ${process.env.VIBESPACE_AGENTD_ROOT} lies outside /tmp, and endDaemonsOf refuses such a root by its rule (a /tmp scratch root only): the daemon is left to its own exit and the gate's reaper`);
  else {
    let e = null; daemonEnded = true; try { e = endDaemonsAndWait(process.env.VIBESPACE_AGENTD_ROOT); } catch (err) { e = { error: err.message }; }
    ok(!!e && e.pids?.length >= 1 && e.gone === true, `B-b403: the suite ends ③'s device daemon (by its own root's identity) before it ends (${JSON.stringify(e)})`);
  }
}

// B-19a9 (the coordinator's r2669 (3)): the road a NEW profile takes, FOR EACH PROVIDER — the real keeper with a stand-in proxy (the
// mediator's grantFor present ⇒ the proxy road is on), asked as the new-profile dialog's route asks it
{
  const med = { available: () => true, grantFor() { return null; }, repoint() { }, revoke() { }, admitTarget() { }, adopt: async () => { }, onTold: () => () => { }, onFolder: () => () => { }, port: () => 0, list: () => [] };
  const kr = mkKeeper(new Set(), { mediator: med });
  const r = (o) => kr.agentRoadFor(null, o);
  const law = {
    local: { chromium: r({ provider: 'chromium' }), cdp: r({ provider: 'cdp' }), cloud: r({ provider: 'cloud:browserbase' }), none: r({}) },
    paired: { chromium: r({ host: 'dev-1', provider: 'chromium' }), cdp: r({ host: 'dev-1', provider: 'cdp' }), none: r({ host: 'dev-1' }) },
  };
  ok(law.local.chromium.why === 'shared' && !law.local.chromium.paired && law.local.cdp.why === 'external' && law.local.cloud.why === 'shared' && law.local.none.why === 'shared' && !law.local.none.paired
    && law.paired.chromium.why === 'shared' && law.paired.chromium.paired === true && law.paired.cdp.why === 'external' && !law.paired.cdp.paired && law.paired.none.why === 'shared' && law.paired.none.paired === true,
    'r2669 (3): a NEW profile\'s road is its PROVIDER\'s — chromium the scope road here and on a paired machine, a `cdp` row the OUTSIDE endpoint on both, a cloud row the scope road; no provider = the default row\'s, as before', law);
  const k0 = mkKeeper(new Set());
  ok(k0.agentRoadFor(null, { provider: 'cdp' }).why === 'no-proxy' && k0.agentRoadFor(null, { host: 'dev-1', provider: 'chromium' }).why === 'no-proxy', 'and with no proxy every provider is the raw road, said as today');
  kr.shutdown(); k0.shutdown();
}

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
