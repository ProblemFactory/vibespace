#!/usr/bin/env node
// test-dial-token-sinks — THE DIAL-TOKEN DOOR CENSUS, at runtime (lane-pairing verify-r3, 2026-09-28). A pairing is
// two secrets: the DIAL token (vsdt_ — gates the hub's dial endpoint; whoever holds it can dial in AS the device) and
// the HOST token (vsht_ — what the hub presents in the mux hello; the device's key). Two rounds retired a leaked
// command's holder (B8, B8-r2); this suite plants SENTINELS — the tokens the real routes mint — and looks for them in
// every sink a token could leak into:
//   · the argv of EVERY process on this machine while the tokens are minted, pushed, installed and dialed
//     (/proc/*/cmdline sampled every 40 ms — the hub's children, the fake ssh the graduation spawns, the device's
//     own children and the daemon itself);
//   · the hub's journal (its stdout/stderr), every ws broadcast a client receives, every file under the hub's data/
//     (hosts.json holds HASHES; the host-token store data/agentd/host-*.token is the one legitimate holder, 0600);
//   · lane vault-e2e-password-fix-r2 ⑤: the vault set up ⇒ NO file under data/ holds a host token (vault entries), the
//     device stays online, and a LOCKED vault refuses a pairing by name before anything is minted or rotated;
//   · the device's own files (state/dial.json + state/token are the legitimate holders, 0600; the log, the dial
//     history, the socket witness hold none) and the hub's answers about the device (the dial-status route, the
//     refusal frame of a knock carrying a real token under the wrong name).
// The flows are the REAL ones: POST /api/device/dial-pair (the pairing dialog's button), a device started the way
// the installer starts it (dial.json + an argless daemon from this tree's bundle), "Generate a new command" with
// the in-place push (B8), and POST /api/hosts/:id/graduate-dial ("Upgrade to dial-out") over a FAKE `ssh` on the
// server's PATH that plays the machine: it runs the installer's own argument parsing on what it received, writes
// the device's state the way the installer does and starts a real daemon — no ssh host, no systemd, zero vendor
// calls. Heavy (a worktree server + real daemons). Run: node scripts/test-dial-token-sinks.mjs
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { bootWorld, REPO, sleep } from './pairing-ui-harness.mjs';
import { scratchDir, endRootedProcesses, endDaemonsAndWait } from './scratch.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const T0 = Date.now();

let pass = 0, fail = 0;
const ok = (c, n, d) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (d !== undefined ? '\n    ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 1500) : '')); } };
const waitFor = async (fn, ms = 20000, step = 150) => { const end = Date.now() + ms; while (Date.now() < end) { try { const v = await fn(); if (v) return v; } catch { } await sleep(step); } return null; };

// ── the fake `ssh`: the machine the graduation installs onto ──
// B-a2fc slice A3 (主开发 r15040, slice A1's form): the root is minted by scratchDir under /tmp and STAMPED with this run's record; the end
// is armed BEFORE the first start — on exit and on SIGTERM, SIGINT and SIGHUP — the agent the fake machine's installer started first, by
// its own birth record, waited for (endDaemonsAndWait), then whatever else runs under the root, then the root. The first device's agent
// lies under the pairing harness's device folder, and the harness's own end takes it (scripts/pairing-ui-harness.mjs)
const FAKE = scratchDir('sinks-ssh');
const DEV2 = path.join(FAKE, 'gradroot');
process.on('exit', () => { try { endDaemonsAndWait(FAKE); } catch { } try { endRootedProcesses(FAKE); } catch { } try { fs.rmSync(FAKE, { recursive: true, force: true }); } catch { } });
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => process.exit(1));
const FAKE_SSH = path.join(FAKE, 'bin', 'ssh');
fs.mkdirSync(path.dirname(FAKE_SSH), { recursive: true });
// 主开发 r14523 (the hosted proof of the train 2.369.452's candidate C): THE FAKE PLAYS THE MACHINE, never matches a command's text.
// B-3972 S0 sends the reach probe and the install through the one builder (sh -c, its argv script, each value one encoded argument),
// and a fake that told the two apart by their old words answered neither. Now the remote command runs through the machine's shell as
// sshd runs it, its stdin the channel's; what must not really run is a STAND-IN on the machine's own PATH, recording what it was
// handed: curl (the reach probe: answers 200) and bash (the installer run: its ARGUMENT PARSING on exactly what arrived, its argv and
// its stdin, then the installer's persistence tail and an ARGLESS daemon from the bundle). The legs judge what ARRIVED, decoded.
// 主开发 r14534 (round 356): A CLOSED WORLD — a far script of the product is written for a far machine (it removes files; some signal a
// process by a number read from a far record): played on the machine the suite runs on, it would act on THAT machine. So the fake plays
// ONLY the builder's argv form (the command begins with what the tree's own src/remote-command.js makes for its argv script with no
// arguments, and the whole is the builder's form); anything else is recorded and answered nothing. The played command's PATH holds ONLY
// the stand-ins and a sh, so the decoded program can be nothing but curl or bash; its HOME and its working folder are the suite's own.
const MBIN = path.join(FAKE, 'machine-bin'), MCALLS = path.join(FAKE, 'machine-calls.ndjson'), BUNDLE_AT = path.join(FAKE, 'bundle-path'), MHOME = path.join(FAKE, 'machine-home');
fs.mkdirSync(MBIN, { recursive: true }); fs.mkdirSync(MHOME, { recursive: true });
const whereIs = (p) => String(spawnSync('sh', ['-c', `command -v ${p}`], { encoding: 'utf8' }).stdout || '').trim();
const REAL_BASH = whereIs('bash') || '/bin/bash', REAL_SH = whereIs('sh') || '/bin/sh', ORDINARY_PATH = process.env.PATH || '/usr/bin:/bin';
try { fs.rmSync(path.join(MBIN, 'sh'), { force: true }); } catch { } fs.symlinkSync(REAL_SH, path.join(MBIN, 'sh'));   // a run cut short may have left it
const RCB = require(path.join(REPO, 'src/remote-command.js')), PLAYED = RCB.remoteCommand(RCB.ARGV_SCRIPT, []);   // moves with the product, never a typed text
fs.writeFileSync(path.join(MBIN, 'curl'), `#!${process.execPath}
// the reach probe's program on the fake machine: records the argv it was handed (decoded by the builder's script), answers 200
require('fs').appendFileSync(${JSON.stringify(MCALLS)}, JSON.stringify({ prog: 'curl', pid: process.pid, argv: process.argv.slice(2) }) + '\\n');
process.stdout.write('200');
`, { mode: 0o755 });
fs.writeFileSync(path.join(MBIN, 'bash'), `#!${process.execPath}
// bash on the fake machine plays ONLY the installer run (invoked -s): it records its argv and its stdin, then runs the REAL bash -s with
// that argv on the installer's own head (its argument parsing) and the persistence tail — on the suite's ordinary path (the daemon the
// tail starts gets it, never the stand-ins'). Any other call is recorded and REFUSED (r14534 (2)); an installer without its marker line
// is refused BY NAME, never run whole on this machine (r14534 (3))
const fs = require('fs'), { spawnSync } = require('child_process'), args = process.argv.slice(2);
if (args[0] !== '-s') { fs.appendFileSync(${JSON.stringify(MCALLS)}, JSON.stringify({ prog: 'bash', pid: process.pid, argv: args, refused: true }) + '\\n'); process.stderr.write('the fake machine plays only the installer run (bash -s): this bash is refused\\n'); process.exit(126); }
const input = fs.readFileSync(0, 'utf8');
fs.appendFileSync(${JSON.stringify(MCALLS)}, JSON.stringify({ prog: 'bash', pid: process.pid, argv: args, input }) + '\\n');
const cut = input.indexOf('\\n# THE DIAL ADDRESS IS CHECKED BEFORE ANYTHING IS WRITTEN');
if (cut < 0) { process.stderr.write('the fake machine: the installer\\'s marker line («# THE DIAL ADDRESS IS CHECKED BEFORE ANYTHING IS WRITTEN») is not in what arrived — refused: the whole installer would run on this machine\\n'); process.exit(3); }
const head = input.slice(0, cut);
  const tail = [
    '',
    'D="$VS_FAKE_ROOT"; mkdir -p "$D/state"; chmod 700 "$D" "$D/state"',
    '( umask 077; printf "%s" "$HOST_TOKEN" > "$D/state/token"; printf "{\\\\"url\\\\":\\\\"%s\\\\",\\\\"token\\\\":\\\\"%s\\\\"}" "$DIAL_URL" "$DIAL_TOKEN" > "$D/state/dial.json" )',
    'printf "%s\\\\n%s\\\\n%s\\\\n" "$DIAL_URL" "$DIAL_TOKEN" "$HOST_TOKEN" > "$D/parsed"',
    'VIBESPACE_DEVICE_ROOT="$D" VIBESPACE_AGENTD_ROOT="$D" nohup "$VS_FAKE_NODE" "$VS_FAKE_BUNDLE" </dev/null >>"$D/state/agentd.out" 2>&1 &',
    'exit 0', '',
  ].join('\\n');
const env = { ...process.env, PATH: ${JSON.stringify(ORDINARY_PATH)}, VS_FAKE_BUNDLE: fs.readFileSync(${JSON.stringify(BUNDLE_AT)}, 'utf8') };
const r = spawnSync(${JSON.stringify(REAL_BASH)}, args, { input: head + tail, stdio: ['pipe', 'inherit', 'inherit'], env });
process.exit(r.status == null ? 1 : r.status);
`, { mode: 0o755 });
fs.writeFileSync(FAKE_SSH, `#!${process.execPath}
// the fake ssh: records its OWN argv (what /proc/<pid>/cmdline shows every local user), its remote command and the env the hub handed
// it, then PLAYS THE MACHINE: the remote command through the machine's shell, the channel's stdin passed through
const fs = require('fs'), { spawnSync } = require('child_process');
const argv = process.argv.slice(2), cmd = argv[argv.length - 1] || '';
Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 250); // live long enough for the /proc sampler to see this argv (its own control)
fs.appendFileSync(${JSON.stringify(path.join(FAKE, 'calls.ndjson'))}, JSON.stringify({ pid: process.pid, argv, cmd, env: process.env }) + '\\n');
// r14534 (1) THE CLOSED WORLD: only the builder's argv form is played; anything else is recorded (above) and answered nothing
if (!(cmd.startsWith(${JSON.stringify(PLAYED)} + ' ') && require(${JSON.stringify(path.join(REPO, 'src/remote-command.js'))}).isBuilt(cmd))) process.exit(0);
// the MACHINE's own world is baked in here (lane mirror-331-reds-security), never read from the env the hub hands ssh: .331 gives every
// ssh road hosts.sshEnv() (an allowlist), and a fake that took its root from the hub's env failed the graduation it plays; its PATH is
// the stand-ins and a sh ONLY, its HOME and working folder the suite's own
const machine = { ...process.env, PATH: ${JSON.stringify(MBIN)}, HOME: ${JSON.stringify(MHOME)}, VS_FAKE_ROOT: ${JSON.stringify(DEV2)}, VS_FAKE_NODE: ${JSON.stringify(process.execPath)} };
const r = spawnSync('/bin/sh', ['-c', cmd], { stdio: 'inherit', env: machine, cwd: ${JSON.stringify(MHOME)} });
process.exit(r.status == null ? 1 : r.status);
`, { mode: 0o755 });

// ── the /proc sampler: every token-shaped argument any process on this machine shows, with its pid ──
const TOKEN_RE = /vs[dh]t_[0-9a-f]{16,}/g;
const seenArgv = new Map(); // token → [{pid, argv0}]
let sampling = true;
const sample = () => {
  let pids = [];
  try { pids = fs.readdirSync('/proc').filter((x) => /^\d+$/.test(x)); } catch { return; }
  for (const p of pids) {
    let c = '';
    try { c = fs.readFileSync(`/proc/${p}/cmdline`, 'latin1'); } catch { continue; }
    if (!c.includes('vs')) continue;
    for (const m of c.match(TOKEN_RE) || []) { const l = seenArgv.get(m) || []; if (l.length < 5) l.push({ pid: Number(p), argv: c.split('\0').slice(0, 3).join(' ').slice(0, 160) }); seenArgv.set(m, l); }
  }
};
(async () => { while (sampling) { sample(); await sleep(40); } })();

// a name + value only the HUB's env carries (lane mirror-331-reds-security): no ssh the hub spawns may receive either
const HUB_CANARY = 'hub-env-' + process.pid + '-' + Date.now().toString(36);
const W = await bootWorld('sinks', { chrome: false, env: { PATH: `${path.dirname(FAKE_SSH)}:${process.env.PATH}`, VIBESPACE_SINKS_CANARY: HUB_CANARY } });
// the bundle path is only known after the boot built it — the fake reads it from a file the suite writes now
const { BASE, api, bundle, devDir, serverLog, wt } = W;
fs.writeFileSync(BUNDLE_AT, bundle);   // the machine's bash reads it (r14523: the fake plays the machine)
const WebSocket = require(path.join(REPO, 'node_modules/ws'));
const frames = [];
const ws = new WebSocket(`${BASE.replace('http', 'ws')}/ws`);
await new Promise((r) => ws.on('open', r));
ws.on('message', (d) => frames.push(String(d)));

const secrets = new Set();
const note = (...t) => { for (const x of t) if (x) secrets.add(String(x)); };
try {
  // ── ① the pairing dialog's button + a device started the way the installer starts it ──
  console.log('① pairing via the route, the device started the installer\'s way (dial.json + an argless daemon)');
  const p1 = (await api('POST', '/api/device/dial-pair', { deviceId: 'sink1', base: BASE })).j;
  note(p1.dialToken, p1.hostToken);
  ok(gateOf(/^vsdt_[0-9a-f]{36}$/.test(p1.dialToken || '')) && verdictOf(/^vsht_[0-9a-f]{48}$/.test(p1.hostToken || '')), 'the route minted a dial token + a host token (the sentinels)', { d: p1.dialToken, h: p1.hostToken });
  const D1 = path.join(devDir, 'sink1');
  fs.mkdirSync(path.join(D1, 'state'), { recursive: true, mode: 0o700 });
  fs.writeFileSync(path.join(D1, 'state', 'token'), p1.hostToken, { mode: 0o600 });
  fs.writeFileSync(path.join(D1, 'state', 'dial.json'), JSON.stringify({ url: p1.dialUrl, token: p1.dialToken }), { mode: 0o600 });
  const d1 = spawn(process.execPath, [bundle], { detached: true, stdio: 'ignore', env: { ...process.env, HOME: devDir, VIBESPACE_DEVICE_ROOT: D1, VIBESPACE_AGENTD_ROOT: D1 } }); // the root inside its HOME, as an install puts it (place-secret's own fence)
  d1.unref();
  const row1 = await waitFor(async () => { const h = await W.hostRow('sink1'); return h && h.online ? h : null; }, 20000);
  ok(!!row1, 'the device dialed in (the row reads online)');
  const st = await api('GET', `/api/hosts/${row1 && row1.id}/dial-status`);
  ok(st.status === 200 && gateOf(st.j.status) && gateOf(st.j.status.last) && st.j.status.last.outcome === 'connected', 'the dial-status route answers the device\'s own record', st);
  // a knock carrying the REAL dial token under a name that is not its pairing: the refusal frame echoes nothing
  const wsMin = require(path.join(REPO, 'src/agentd/ws-min.js'));
  const knock = await new Promise((resolve) => { const c = wsMin.connect(`${BASE.replace('http', 'ws')}/api/device-dial?device=not-sink1`, { headers: { 'x-vibespace-dial-token': p1.dialToken } }); c.on('error', (e) => resolve({ status: e.status, refusal: e.refusal, body: String(e.body || '') })); c.on('open', () => { c.close?.(); resolve({ opened: true }); }); setTimeout(() => resolve({ timeout: true }), 5000); });
  ok(knock.status === 401 && gateOf(knock.body) && !knock.body.includes(p1.dialToken.slice(5)), 'a knock with the real token under another name: 401, the frame carries no token', knock);

  // ── ② "Generate a new command" with the in-place push (B8's opt-in) ──
  console.log('② "Generate a new command" + the in-place push');
  const p2 = (await api('POST', '/api/device/dial-pair', { deviceId: 'sink1', base: BASE, updateInPlace: true })).j;
  note(p2.dialToken, p2.hostToken);
  ok(p2.updatedInPlace === true, 'the rotated dial config was pushed to the connected device', { updatedInPlace: p2.updatedInPlace, inPlace: p2.inPlace });
  const pushed = await waitFor(() => { try { return JSON.parse(fs.readFileSync(path.join(D1, 'state', 'dial.json'), 'utf8')).token === p2.dialToken; } catch { return false; } }, 5000);
  const mode1 = fs.statSync(path.join(D1, 'state', 'dial.json')).mode & 0o777;
  ok(gateOf(pushed) && mode1 === 0o600, `the device's dial.json holds the new token, mode ${mode1.toString(8)} (0600)`);
  ok(verdictOf(serverLog.join('').includes("[device] 'sink1': the rotated dial config pushed in place (place-secret)")), 'verify-r3 (the door census): the push went through the device\'s place-secret op (0600 at open, atomic) — never fsWrite-then-chmod', serverLog.join('').split('\n').filter((l) => /pushed in place/.test(l)));
  const back = await waitFor(async () => { const h = await W.hostRow('sink1'); return h && h.online && h.dial && h.dial.lastAccept ? h : null; }, 45000);
  ok(!!back, 'the device dialed back in on the pushed token');

  // ── ③ "Upgrade to dial-out" (graduate-dial) over the fake ssh ──
  console.log('③ graduate-dial over a fake ssh on the server\'s PATH');
  const add = await api('POST', '/api/hosts', { name: 'gbox', user: 'u', host: 'gbox.invalid' });
  ok(add.status === 200 && verdictOf(add.j.id), 'an ssh machine row', add);
  const gr = await api('POST', `/api/hosts/${add.j.id}/graduate-dial`, { base: BASE });
  ok(gr.status === 200 && gr.j.success === true && gr.j.dialedIn === true, 'the graduation installed the device (the fake machine) and it dialed in', gr);
  const calls = fs.readFileSync(path.join(FAKE, 'calls.ndjson'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  // r14523: what ARRIVED on the machine — its stand-ins' own records (the reach probe's program, the installer's bash)
  const mcalls = fs.existsSync(MCALLS) ? fs.readFileSync(MCALLS, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [];
  const probe = mcalls.find((c) => c.prog === 'curl'), inst = mcalls.find((c) => c.prog === 'bash' && !c.refused);
  // r14534 (5): the dial address the hub MUST send — the scheme and authority from BASE, the device id of the graduated row
  const gRow = ((await api('GET', '/api/hosts')).j.hosts || []).find((x) => x.id === add.j.id), B0 = BASE.replace(/\/$/, '');
  const wantDial = gRow && gRow.deviceId ? `${B0.replace(/^http/, 'ws')}/api/device-dial?device=${gRow.deviceId}` : null;
  const parsed = fs.existsSync(path.join(DEV2, 'parsed')) ? fs.readFileSync(path.join(DEV2, 'parsed'), 'utf8').split('\n') : [];
  note(parsed[1], parsed[2]);
  ok(gateOf(/^vsdt_/.test(parsed[1] || '')) && gateOf(/^vsht_/.test(parsed[2] || '')) && verdictOf(/\/api\/device-dial\?device=grad-/.test(parsed[0] || '')), 'the installer\'s own argument parsing received the dial url + both tokens', parsed);
  ok(gateOf(probe) && JSON.stringify(probe.argv) === JSON.stringify(['-s', '-o', '/dev/null', '-w', '%{http_code}', '--max-time', '10', `${BASE.replace(/\/$/, '')}/api/home`]), 'r14523: the reach probe ran ON THE MACHINE, its base the last argument as the hub sent it (decoded by the builder\'s argv script, never text)', probe);
  ok(gateOf(inst) && gateOf(wantDial) && JSON.stringify(inst.argv) === JSON.stringify(['-s', '--', '--bundle-url', `${B0}/vibespace-device.js`, '--dial', wantDial]) && parsed[0] === wantDial, 'r14523 / r14534 (5): the installer ran ON THE MACHINE as bash -s, the bundle address and the dial address its arguments (decoded) — the dial address the one the hub must send (the scheme and authority of BASE, the graduated row\'s device id), and the one its own parsing read', { argv: inst && inst.argv, wantDial, parsed0: parsed[0] });
  // r14534 (4): the filter's pattern WITHOUT its global flag (a /g pattern's position carried from one record to the next), and its CONTROL
  const TOKEN_ONE = new RegExp(TOKEN_RE.source), argvLeaks = (recs) => recs.filter((c) => TOKEN_ONE.test(c.argv.join(' ')));
  const planted = { argv: ['-s', '--', '--dial-token', `vsdt_${require('crypto').randomBytes(12).toString('hex')}`], cmd: 'the machine\'s bash (a planted record)' };
  ok(argvLeaks([planted, planted]).length === 2, 'CONTROL (r14534 (4)): a record in the stand-ins\' shape holding a value in the shape of a hub-made token (built at runtime), twice — the same filter catches both');
  const leakedArgv = argvLeaks([...calls, ...mcalls.map((c) => ({ argv: c.argv, cmd: `the machine's ${c.prog}` }))]).map((c) => c.cmd.slice(0, 200));
  TOKEN_RE.lastIndex = 0;
  ok(gateOf(inst) && leakedArgv.length === 0, 'verify-r3 B-grad: NO ssh invocation the hub made carries a token in its argv (the local ssh\'s argv and the remote shell\'s command line are readable by every user of each machine) — nor the machine\'s probe or installer (r14523)', leakedArgv);
  ok(gateOf(inst) && gateOf(/^set -- /.test(inst.input)) && gateOf(inst.input.includes(parsed[1])) && verdictOf(inst.input.includes(parsed[2])), 'verify-r3 B-grad: the tokens rode the ssh STDIN (a `set --` line bash reads before the installer)', inst && inst.input.slice(0, 200));
  // lane mirror-331-reds-security: THE SSH ROAD'S ENV, at runtime — every ssh the hub spawned through these flows got
  // hosts.sshEnv() (src/agent-env.js serviceEnv + SSH_ENV_KEEP: judged by that helper itself) and nothing of the hub's
  // own (the planted VIBESPACE_SINKS_CANARY), no token in a value: a multiplexed call's ssh forks the ControlMaster,
  // which keeps the env it was given for ten minutes — so the tokens ride STDIN only
  const AE = require(path.join(REPO, 'src/agent-env.js'));
  const envBad = calls.map((c) => {
    const env = c.env || {}, kept = AE.serviceEnv(env, { keep: AE.SSH_ENV_KEEP }), text = JSON.stringify(env);
    return { cmd: String(c.cmd).slice(0, 60), extra: Object.keys(env).filter((k) => !(k in kept)), canary: text.includes(HUB_CANARY) || 'VIBESPACE_SINKS_CANARY' in env, token: /vs[dh]t_[0-9a-f]{16,}/.test(text) };
  }).filter((x) => x.extra.length || x.canary || x.token);
  ok(gateOf(inst) && calls.length >= 2 && gateOf(calls.every((c) => c.env && typeof c.env === 'object' && c.env.PATH)) && envBad.length === 0, `the ssh road's env: every ssh the hub spawned (${calls.length}) got the ssh allowlist only — no hub name (the planted canary), no token in a value (the tokens ride stdin; a ControlMaster keeps its env 10 min)`, envBad);

  // ── ④ the sinks ──
  console.log('④ the sinks');
  await sleep(500);
  sampling = false; sample();
  const S = [...secrets].filter(Boolean);
  // a rotation mints a new DIAL token and keeps the machine's HOST token ("Generate a new command" retires the dial side;
  // the host token authenticates the hub TO the device — judged LOW in verify-r3, see the kb)
  ok(S.length === 5 && p1.hostToken === p2.hostToken && p1.dialToken !== p2.dialToken, `${S.length} sentinels planted (three dial tokens, two host tokens — a rotation keeps the host token)`);
  const argvHits = S.filter((t) => seenArgv.has(t)).map((t) => ({ t: t.slice(0, 9), where: seenArgv.get(t) }));
  ok(argvHits.length === 0, 'no process on this machine showed a sentinel in its argv (sampled every 40 ms through every flow)', argvHits);
  const log = serverLog.join('');
  ok(verdictOf(S.every((t) => !log.includes(t))), 'the hub\'s journal (stdout + stderr) names no sentinel', S.filter((t) => log.includes(t)).map((t) => t.slice(0, 9)));
  const fr = frames.join('\n');
  ok(frames.length > 0 && verdictOf(S.every((t) => !fr.includes(t))), `no ws broadcast carries a sentinel (${frames.length} frames)`, S.filter((t) => fr.includes(t)).map((t) => t.slice(0, 9)));
  // every file under the hub's data/: hashes only, except the host-token store
  const walk = (d, out = []) => { let es = []; try { es = fs.readdirSync(d, { withFileTypes: true }); } catch { return out; } for (const e of es) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p, out); else if (e.isFile()) out.push(p); } return out; };
  const hubFiles = walk(path.join(wt, 'data'));
  const holders = [], leaks = [];
  for (const f of hubFiles) {
    let b = ''; try { b = fs.readFileSync(f, 'latin1'); } catch { continue; }
    for (const t of S) if (b.includes(t)) (/\/data\/agentd\/host-[\w-]+\.token$/.test(f) && t.startsWith('vsht_') ? holders : leaks).push({ f: path.relative(wt, f), t: t.slice(0, 9), mode: (fs.statSync(f).mode & 0o777).toString(8) });
  }
  ok(leaks.length === 0, `no file under the hub's data/ holds a sentinel but the host-token store (${hubFiles.length} files)`, leaks);
  ok(holders.length >= 1 && verdictOf(holders.every((h) => h.mode === '600')), 'the host-token store holds the host tokens at 0600', holders);
  const hostsJson = fs.readFileSync(path.join(wt, 'data', 'hosts.json'), 'utf8');
  const hashOf = (t) => require('crypto').createHash('sha256').update(t).digest('hex');
  ok(gateOf(hostsJson.includes(hashOf(p2.dialToken))) && !hostsJson.includes(hashOf(p1.dialToken)), 'hosts.json holds the CURRENT dial token\'s hash (the rotated one is gone)');
  // the device's files: dial.json + state/token are the holders (0600); nothing else
  const devLeaks = [], devHolders = [];
  for (const root of [D1, DEV2]) for (const f of walk(root)) {
    let b = ''; try { b = fs.readFileSync(f, 'latin1'); } catch { continue; }
    const rel = path.relative(root, f);
    if (rel === 'parsed') continue; // the fake machine's own record of what it parsed
    for (const t of S) if (b.includes(t)) (/^state\/(dial\.json|token)$/.test(rel) ? devHolders : devLeaks).push({ f: rel, t: t.slice(0, 9), mode: (fs.statSync(f).mode & 0o777).toString(8) });
  }
  ok(devLeaks.length === 0, 'the device\'s own files (its log, its dial history, its socket witness, its sessions) hold no token', devLeaks);
  ok(devHolders.length >= 4 && verdictOf(devHolders.every((h) => h.mode === '600')), 'state/dial.json + state/token hold them at 0600', devHolders);
  const st2 = await api('GET', `/api/hosts/${row1 && row1.id}/dial-status`);
  ok(verdictOf(S.every((t) => !JSON.stringify(st2.j).includes(t))), 'the dial-status answers name no token');

  // ── ⑤ THE VAULT (lane vault-e2e-password-fix-r2, design q-042 D1): the host tokens become its entries ──
  console.log('⑤ the vault set up: the host-token store is sealed; LOCKED ⇒ a pairing is refused by name');
  const SO = { 'sec-fetch-site': 'same-origin' };   // a person on this page (the vault's doors are the page's only)
  const su = await api('POST', '/api/vault/setup', { password: 'sinks second password 1' }, SO);
  ok(su.status === 200 && verdictOf(su.j.ok), 'the second password set (the setup + its open sweep)', { status: su.status, code: su.j && su.j.code });
  const leaks2 = [];
  for (const f of walk(path.join(wt, 'data'))) {
    let b = ''; try { b = fs.readFileSync(f, 'latin1'); } catch { continue; }
    for (const t of S) if (b.includes(t)) leaks2.push({ f: path.relative(wt, f), t: t.slice(0, 9) });
  }
  ok(leaks2.length === 0 && !fs.readdirSync(path.join(wt, 'data', 'agentd')).some((n) => /^host-.+\.token$/.test(n)), 'no file under the hub\'s data/ holds a sentinel any more — the host tokens are vault entries (vault.json holds ciphertext), the host-*.token files gone', leaks2);
  const still = await waitFor(async () => { const h = await W.hostRow('sink1'); return h && h.online ? h : null; }, 15000);
  ok(!!still, 'the paired device stays online across the seal (its live link was authed; the hub reads its token from the vault)');
  const hashBefore = fs.readFileSync(path.join(wt, 'data', 'hosts.json'), 'utf8');
  const lk = await api('POST', '/api/vault/lock', {}, SO);
  const pr = await api('POST', '/api/device/dial-pair', { deviceId: 'sink1', base: BASE });
  ok(lk.status === 200 && pr.status === 423 && pr.j.code === 'vault_locked' && gateOf(/the vault is locked/.test(pr.j.error || '')) && fs.readFileSync(path.join(wt, 'data', 'hosts.json'), 'utf8') === hashBefore,
    'LOCKED: "Generate a new command" is refused BY NAME (423 vault_locked) before a dial token is minted or the pairing rotated', { lock: lk.status, pair: pr.status, code: pr.j && pr.j.code });
  const log2 = serverLog.join('');
  ok(verdictOf(S.every((t) => !log2.includes(t))), 'the hub\'s journal still names no sentinel after the seal and the lock');
} catch (e) {
  fail++; console.error('  ✗ threw:', e.stack || e.message);
} finally {
  sampling = false;
  try { ws.close(); } catch { }
  for (const root of [path.join(devDir, 'sink1'), DEV2]) { try { endRootedProcesses(root); } catch { } }
  W.cleanup();
}
console.log(`\n${fail ? `${fail} FAILED (${pass} passed)` : `ALL PASS (${pass})`} — ${((Date.now() - T0) / 1000).toFixed(1)} s`);
process.exit(fail ? 1 : 0);
