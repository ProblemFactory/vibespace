#!/usr/bin/env node
// deviceAgentSetup primitives over a REAL dialed-in daemon (graduation B.3):
// the ws-handler dial branch ships agent tools + the 0600 token via fsWrite,
// registers the hook via runCmd, and back-tunnels VIBESPACE_API via
// reverseForward. This proves each primitive on the device link end-to-end
// (fsMkdir/fsWrite/read-back + runCmd $HOME/chmod + reverseForward reaching a
// local server). B-1bdf unit 2a (lane card-door-in-chat, 主开发 r9179): 4. THE REGISTER over the device link as the dial road runs
// it — the plan a paired machine is sent (VIBESPACE_CLI_CONFIG) and the shipped register, into a SCRATCH home (HOME in the run's env):
// our PreToolUse group lands there and the run's stdout reads «on» (src/server/sign-in-notice.js thereOf); RED: unit 1's paired plan.
// Run: node scripts/test-device-agent-setup.mjs
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { endDaemonsAndWait, scratchDir } from './scratch.mjs';
import { agentdBundle } from './agentd-bundle.mjs';   // B-ba47's class: the daemon bundled at a stamp, nothing written under src/
import { verdictOf, gateOf } from './lib/check.mjs';
const dir = path.dirname(fileURLToPath(import.meta.url));
const repo = path.join(dir, '..');
// B-a2fc slice A1 (主开发 r14380 / r14385, record 4084's form): the root is minted by scratchDir under /tmp and STAMPED with this
// run's record; the end is armed BEFORE the first start — on exit and on SIGTERM, SIGINT and SIGHUP — and ends every agent under
// that root by its own birth record (endDaemonsAndWait), then the root; the suite's own end at its last lines still ends its agents first
const tmp = scratchDir('das');
process.on('exit', () => { try { endDaemonsAndWait(tmp); } catch { } try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { } });
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => process.exit(1));
process.env.VIBESPACE_AGENTD_ROOT = path.join(tmp, 'agentd');
const dataDir = path.join(tmp, 'data'); fs.mkdirSync(dataDir, { recursive: true });

let failed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) console.log(`  ✓ ${n}`); else { failed++; console.error(`  ✗ ${n}${e ? '\n    ' + e : ''}`); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const version = require('../package.json').version;
const bundle = path.join(tmp, 'agentd.js');
await agentdBundle({ version, outfile: bundle });   // build:agentd's own bundle, the stamp answered in the build (scripts/agentd-bundle.mjs): nothing written under src/

const { DeviceManager } = require('../src/agentd/client.js');
const dm = new DeviceManager({ dataDir, bundlePath: bundle, version, log: () => {} });
dm.installLocal();
dm._ensureLocalToken();
const daemon = spawn(process.execPath, [path.join(process.env.VIBESPACE_AGENTD_ROOT, 'current', 'agentd.js')], { detached: true, stdio: 'ignore', env: { ...process.env } });
daemon.unref();
await sleep(700);
await dm.connect();

// a fake "server" the reverse tunnel should reach
const srv = http.createServer((req, res) => { res.end('VIBESPACE-API-OK ' + req.url); });
const srvPort = await new Promise((r) => srv.listen(0, '127.0.0.1', () => r(srv.address().port)));

try {
  // 1. runCmd: device $HOME
  const home = String((await dm.runCmd('sh', ['-c', 'printf %s "$HOME"'], { by: 'system:test', timeoutMs: 8000 }))?.stdout || '').trim();
  check('runCmd returns the device $HOME', verdictOf(home.startsWith('/')), JSON.stringify(home));
  const bin = `${home}/.vibespace/bin`;

  // 2. fsMkdir + fsWrite a tool + a 0600 token, chmod via runCmd, read back
  await dm.fsMkdir(bin, { by: 'system:test' });
  const toolBody = '#!/usr/bin/env node\nconsole.log("tool");\n';
  await dm.fsWrite(`${bin}/vibespace-status`, Buffer.from(toolBody), { by: 'system:test' });
  await dm.fsWrite(`${bin}/.tok-xyz`, Buffer.from('vsst_smoketoken'), { by: 'system:test' });
  await dm.runCmd('sh', ['-c', `chmod +x "${bin}"/vibespace-* 2>/dev/null; chmod 600 "${bin}/.tok-xyz"`], { by: 'system:test', timeoutMs: 8000 });
  const st = (await dm.fsStat(`${bin}/vibespace-status`)).stat;
  check('fsWrite landed the tool (size matches)', st.size === Buffer.byteLength(toolBody), JSON.stringify(st));
  check('tool is executable (mode bit)', (st.mode & 0o100) !== 0, (st.mode & 0o777).toString(8));
  const tokSt = (await dm.fsStat(`${bin}/.tok-xyz`)).stat;
  check('token is 0600', (tokSt.mode & 0o777) === 0o600, (tokSt.mode & 0o777).toString(8));
  const listing = await dm.fsList(bin);
  // fsList returns {op,id,entries}
  check('fsList shows both files', gateOf(listing.entries.some((e) => e.name === 'vibespace-status')) && verdictOf(listing.entries.some((e) => e.name === '.tok-xyz')));

  // 3. reverseForward: a device-side loopback port that tunnels to our server.
  // Consume it the way the device's agent tools would: connect FROM inside the
  // device's process space via runStream(curl) to 127.0.0.1:<devicePort>.
  const rf = await dm.reverseForward({ port: 0, connectLocal: () => net.connect(srvPort, '127.0.0.1') });
  check('reverseForward bound a device port', rf.port > 0, JSON.stringify(rf));
  let out = '';
  const rc = await dm.runStream('sh', ['-c', `command -v curl >/dev/null && curl -s http://127.0.0.1:${rf.port}/ping || (command -v wget >/dev/null && wget -qO- http://127.0.0.1:${rf.port}/ping) || echo NO-HTTP-CLIENT`], { by: 'system:test', onData: (b) => { out += b.toString(); } });
  check('VIBESPACE_API back-tunnel reaches our server from the device',
    verdictOf(out.includes('VIBESPACE-API-OK /ping')) || verdictOf(out.includes('NO-HTTP-CLIENT')),
    JSON.stringify(out.slice(0, 120)));
  if (out.includes('NO-HTTP-CLIENT')) console.log('    (no curl/wget on this box — tunnel bind verified, HTTP round-trip skipped)');
  await dm.reverseUnforward(rf.port);

  // 4. B-1bdf unit 2a: THE REGISTER as the dial road runs it (run-cmd, the plan in its env) — into a scratch home, never the box's
  const SYNCM = require('../src/server/harness-config-sync.js'), HCm = require('../src/harness-config.js'), harnesses = require('../src/harnesses');
  const SIN = require('../src/server/sign-in-notice.js');
  const sync = SYNCM.create({ serverSetting: () => undefined, harnesses, log: () => { }, warn: () => { } });
  const REG = path.join(repo, 'data/bin/vibespace-hook-register.mjs');
  const register = async (name, planB64) => {
    const h = path.join(tmp, name); fs.mkdirSync(path.join(h, '.claude'), { recursive: true }); fs.writeFileSync(path.join(h, '.claude', 'settings.json'), '{}');
    const r = await dm.runCmd(process.execPath, [REG], { env: { VIBESPACE_CLI_CONFIG: planB64, HOME: h }, by: 'system:test', timeoutMs: 20000 });
    let w = {}; try { w = JSON.parse(fs.readFileSync(path.join(h, '.claude', 'settings.json'), 'utf8')); } catch { w = {}; }
    const group = ((w.hooks || {}).PreToolUse || []).find((g) => g && Array.isArray(g.hooks) && g.hooks.some((x) => String((x && x.command) || '').includes('vibespace-hook.mjs')));
    return { group, there: SIN.thereOf(r && r.stdout), code: r && r.code };
  };
  const paired = await register('reg-home', sync.cliConfigPlanB64());
  check('4. the register over the device link, with the plan a paired machine is sent: our PreToolUse group lands in that home\'s Claude settings and the run\'s receipt reads «on»',
    gateOf(!!paired.group) && gateOf(/Bash/.test((paired.group && paired.group.matcher) || '')) && verdictOf(paired.there.on === true), JSON.stringify({ matcher: paired.group && paired.group.matcher, there: paired.there, code: paired.code }));
  const unit1 = await register('reg-home-unit1', HCm.encodePlan(require('../src/harness-settings.js').buildConfigPlan(SYNCM.configPlanSpecs(harnesses.list(), { valueOf: () => undefined }))));
  check('4. RED (unit 1\'s paired plan — no local hooks): no PreToolUse group lands — the leg above can fail', unit1.group === undefined, JSON.stringify({ there: unit1.there }));
} catch (e) {
  failed++; console.error('  ✗ threw:', e.message);
} finally {
  try { srv.close(); } catch {}
  endDaemonsAndWait(process.env.VIBESPACE_AGENTD_ROOT);
  dm.stop();
  fs.rmSync(tmp, { recursive: true, force: true });
}
if (failed) { console.error(`\n${failed} FAILED`); process.exit(1); }
console.log('\ndevice-agent-setup primitives all work over the dial link');
process.exit(0);
