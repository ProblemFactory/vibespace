#!/usr/bin/env node
// M2 WIRED-CHAIN e2e: the full production pipeline with the agentd path ON —
//   chat-wrapper (remote mode) → agentd-attach bridge → standing daemon →
//   persistent pipe session (stub claude)
// exactly as ws-handler assembles it (config file + __VS_OFFSET__ + sentinel).
// Proves the wrapper's reconnect machinery works UNCHANGED over the new
// transport: bytes flow, a killed bridge auto-reconnects with the consumed
// offset (no loss/dup), and the child's real exit finalizes the wrapper.
// B-a134: what is typed at the moment the link drops arrives once over the next one, and the attach client says of a session that has ended that it has.
// Run: node scripts/test-agentd-wired.mjs
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { endDaemonsAndWait, scratchDir } from './scratch.mjs';
import { endId, PI } from './lib/ends-by-identity.mjs';
import { agentdBundle } from './agentd-bundle.mjs';   // B-ba47's class: the daemon bundled at a stamp, nothing written under src/
import { verdictOf, gateOf } from './lib/check.mjs';
const dir = path.dirname(fileURLToPath(import.meta.url));
const repo = path.join(dir, '..');
// B-a2fc slice A2 (主开发 r15040, slice A1's form): the root is minted by scratchDir under /tmp and STAMPED with this run's record; the end
// is armed BEFORE the first start — on exit and on SIGTERM, SIGINT and SIGHUP — the wrapper first, through its own handle (it would
// start its attach again), then every agent under the WHOLE root by its own birth record (endDaemonsAndWait), then the root
const tmp = scratchDir('wired');
let wrapper = null;
process.on('exit', () => { try { wrapper?.kill('SIGKILL'); } catch { } try { endDaemonsAndWait(tmp); } catch { } try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { } });
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => process.exit(1));
const AGENTD_ROOT = path.join(tmp, 'agentd');

let failed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) console.log(`  ✓ ${n}`); else { failed++; console.error(`  ✗ ${n}${e ? '\n    ' + e : ''}`); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// build bundles
const version = require('../package.json').version;
const daemonBundle = path.join(tmp, 'agentd.js');
const attachBundle = path.join(tmp, 'attach.js');
await agentdBundle({ version, outfile: daemonBundle });   // build:agentd's own bundle, the stamp answered in the build (scripts/agentd-bundle.mjs): nothing written under src/
await agentdBundle({ version, outfile: attachBundle, entry: 'src/agentd/attach-cli.js' });   // build:agentd's own bundle, the stamp answered in the build (scripts/agentd-bundle.mjs): nothing written under src/
// install into the throwaway root + provision the token
const instDir = path.join(AGENTD_ROOT, version); fs.mkdirSync(instDir, { recursive: true });
fs.copyFileSync(daemonBundle, path.join(instDir, 'agentd.js'));
fs.symlinkSync(instDir, path.join(AGENTD_ROOT, 'current'));
const stateDir = path.join(AGENTD_ROOT, 'state'); fs.mkdirSync(stateDir, { recursive: true, mode: 0o700 });
const TOKEN = 'vsht_wired' + crypto.randomBytes(6).toString('hex');
fs.writeFileSync(path.join(stateDir, 'token'), TOKEN, { mode: 0o600 });

// fake-ssh: strips --, execs the command string (the bridge doesn't care)
const fakeSsh = path.join(tmp, 'fake-ssh');
fs.writeFileSync(fakeSsh, `#!/bin/sh\nwhile [ "$1" = "--" ]; do shift; done\nexec sh -c "$1"\n`, { mode: 0o755 });

// stub "claude": stream-json-ish — emits lines, echoes input (and ENDS that turn with a `result`, as the real CLI ends
// every frame — since 2.369.354 the wrapper holds a user frame while a turn runs), exits on quit
const STUB = 'let n=0;process.stdin.setEncoding("utf8");let b="";process.stdin.on("data",d=>{b+=d;let i;while((i=b.indexOf("\\n"))!==-1){const l=b.slice(0,i);b=b.slice(i+1);if(l.includes("quit"))process.exit(7);console.log(JSON.stringify({type:"echo",line:l}));console.log(JSON.stringify({type:"result",subtype:"success"}))}});const t=setInterval(()=>{console.log(JSON.stringify({type:"tick",n}));n++;if(n>=30)clearInterval(t)},60);';

// lane vault-e2e-password-fix-r2: THE ONE ROAD — the attach config carries NO token; the attach asks the hub
// (GET /api/agent/vault/link-token, its session token as the bearer) at every (re)start. A stand-in hub answers it here,
// counting the asks (the reconnect below must ask again — the token lives in the attach's memory only).
const SESSION = 'vsst_wired' + crypto.randomBytes(8).toString('hex');
let linkAsks = 0;
const hub = require('http').createServer((req, res) => {
  if (req.url === '/api/agent/vault/link-token' && req.headers.authorization === 'Bearer ' + SESSION) { linkAsks++; res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify({ ok: true, token: TOKEN })); return; }
  res.writeHead(401, { 'content-type': 'application/json' }); res.end(JSON.stringify({ ok: false, code: 'unauthorized' }));
});
await new Promise((r) => hub.listen(0, '127.0.0.1', r));
// the ws-handler-shaped session config for agentd-attach
const cfgFile = path.join(tmp, 'session-wired.json');
fs.writeFileSync(cfgFile, JSON.stringify({
  sshBin: fakeSsh,
  sshArgs: [],
  remoteCmd: `VIBESPACE_AGENTD_ROOT=${JSON.stringify(AGENTD_ROOT)} exec node ${JSON.stringify(path.join(AGENTD_ROOT, 'current', 'agentd.js'))} --stdio`,
  hub: { port: hub.address().port },
  sid: 'wired-1',
  version,
  spawn: { cmd: process.execPath, args: ['-e', STUB], cwd: os.homedir() },
}), { mode: 0o600 });

// run the REAL chat-wrapper in remote mode with agentd-attach as its child,
// exactly as the dtach line would (buf/meta in tmp; VIBESPACE_REMOTE_SID set)
const buf = path.join(tmp, 's.buf');
const metaF = path.join(tmp, 's.meta');
console.log('— wired chain: chat-wrapper → agentd-attach → daemon → stub —');
const w = spawn(process.execPath, [
  path.join(repo, 'data/bin/chat-wrapper.js'), buf, metaF,
  process.execPath, attachBundle, '--config', cfgFile, '--offset', '__VS_OFFSET__',
], { env: { ...process.env, VIBESPACE_REMOTE_SID: 'wired-1', VIBESPACE_SESSION_TOKEN: SESSION }, stdio: ['pipe', 'pipe', 'pipe'] });
wrapper = w; w.outText = '';
w.stdout.on('data', (d) => { w.outText += d.toString(); });
w.stderr.on('data', () => {});
await sleep(3500);
check('ticks flow through the whole chain', gateOf(w.outText.includes('"type":"tick"')) && verdictOf(w.outText.includes('"n":5')), JSON.stringify(w.outText.slice(-150)));
check('wrapper reports remote connected', gateOf(w.outText.includes('"_remote_state"')) && verdictOf(w.outText.includes('"connected"')), '');

console.log('— kill the attach bridge (ssh drop): wrapper auto-reconnects by offset —');
const meta0 = JSON.parse(fs.readFileSync(metaF, 'utf8'));
// the attach bridge = the "ssh" — by the record the wrapper itself wrote at the bridge's start (its number, its birth, the boot), read again at the signal
const cut = endId(PI.identityFromToken(Number(meta0.childPid), String(meta0.childStart || ''), String(meta0.childBoot || '')), 'SIGKILL');
check('the bridge is cut by its own record (the wrapper\'s side file: its number and its birth)', verdictOf(cut.ok), JSON.stringify({ cut, childStart: meta0.childStart || null }));
for (let i = 0; i < 100 && !w.outText.includes('"reconnecting"'); i++) await sleep(20);   // the wrapper knows that it ended: no transport stands, the next one starts in a second
w.stdin.write(JSON.stringify({ type: 'user', message: { role: 'user', content: [{ type: 'text', text: 'typed-while-down' }] } }) + '\n');
await sleep(3500); // wrapper backoff #1 = 1s, respawn, reattach
const downEchoes = [...w.outText.matchAll(/"type":"echo","line":[^\n]*typed-while-down/g)].length;
check('what was typed while the link was down reached the program over the next one, once', downEchoes === 1, `${downEchoes} echoes`);
const daemonSessMeta = JSON.parse(fs.readFileSync(path.join(stateDir, 'sessions', 'wired-1.json'), 'utf8'));
let stubAlive = true; try { process.kill(daemonSessMeta.childPid, 0); } catch { stubAlive = false; }
check('stub claude SURVIVED the bridge kill (daemon-owned)', verdictOf(stubAlive), '');
// send input through the reconnected chain (wrapper stdin → attach → fifo)
w.stdin.write(JSON.stringify({ type: 'user', message: { role: 'user', content: [{ type: 'text', text: 'hello-after-drop' }] } }) + '\n');
await sleep(1200);
check('the respawned attach asked the hub for the link token again (memory only — 2 asks, the config holds none)', linkAsks >= 2 && !fs.readFileSync(cfgFile, 'utf8').includes(TOKEN), `asks: ${linkAsks}`);
check('input flows post-reconnect (echo arrives)', gateOf(w.outText.includes('hello-after-drop')) && verdictOf(w.outText.includes('"type":"echo"')), JSON.stringify(w.outText.slice(-200)));
// tick continuity: all tick numbers seen exactly once across the drop
const ticks = [...w.outText.matchAll(/"type":"tick","n":(\d+)/g)].map((m) => Number(m[1]));
const uniq = new Set(ticks);
check('no tick lost or duplicated across the drop', uniq.size === ticks.length && ticks.length >= 25, `got ${ticks.length} ticks, ${uniq.size} unique`);

console.log('— child real exit → sentinel → wrapper finalizes —');
w.stdin.write(JSON.stringify({ type: 'user', message: { role: 'user', content: [{ type: 'text', text: 'quit' }] } }) + '\n');
const wrapperExit = await new Promise((r) => { w.on('exit', r); setTimeout(() => r('timeout'), 6000); });
check('wrapper finalized with the child exit code (7)', wrapperExit === 7, String(wrapperExit));
// attached once more, by the attach client alone: its word says that this session has ended, and what it is given goes nowhere
{
  const a = spawn(process.execPath, [attachBundle, '--config', cfgFile, '--offset', '0'], { env: { ...process.env, VIBESPACE_SESSION_TOKEN: SESSION }, stdio: ['pipe', 'pipe', 'pipe'] }), ended = new Promise((r) => a.on('exit', r));
  let out = '', err = ''; a.stdout.on('data', (d) => { out += d; }); a.stderr.on('data', (d) => { err += d; }); a.stdin.on('error', () => { });
  a.stdin.write('given-to-an-ended-one\n');
  await Promise.race([ended, sleep(10000)]); a.kill('SIGKILL'); await ended;
  const word = (/attached sid=[^\n]*/.exec(err) || [''])[0];
  check('a session that has ended: the attach\'s word says so, with its code, and nothing is given to it', / exited=7$/.test(word) && !out.includes('given-to-an-ended-one'), JSON.stringify({ word, err: err.slice(-300) }));
}

hub.close();
endDaemonsAndWait(path.dirname(stateDir));
fs.rmSync(tmp, { recursive: true, force: true });
if (failed) { console.error(`\n${failed} FAILED`); process.exit(1); }
console.log('\nall agentd WIRED-CHAIN tests passed');
process.exit(0);
