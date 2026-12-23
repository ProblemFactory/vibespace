#!/usr/bin/env node
// test-hub-own-stop — AN UPDATE STOPS THIS FOLDER'S OWN SERVER, AND NO OTHER PROCESS (B-55ac, 主开发 r16035 / r16078).
// scripts/update.sh, where a supervisor starts the server again, sent its signal to the number in data/server.pid, whatever process
// carried it by then. The branch is cut out of the shipped scripts/update.sh as it stands and run by bash in a scratch folder; the
// server and the strangers are small node programs of this suite's own, held by their handles, each counting the stop signals it got
// (they end by themselves when this suite does: their channel to it closes).
//   ① THE RED LEG: the number in data/server.pid is a stranger's, the file older or newer than it: the stranger gets no signal
// Run: node scripts/test-hub-own-stop.mjs
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { scratchDir } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { heldEnds } from './lib/held-ends.mjs';

if (process.platform === 'win32') { console.log('SKIP — scripts/update.sh is the hub / pod road (bash)'); process.exit(0); }
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const { endOwn } = heldEnds((name, answer) => ok(false, name, answer));
const ROOT = fs.realpathSync(scratchDir('hub-own-stop'));
const MODULE = path.join(REPO, 'scripts', 'hub-stop.mjs');
const UPDATE = fs.readFileSync(path.join(REPO, 'scripts', 'update.sh'), 'utf8');
const BRANCH = UPDATE.slice(UPDATE.indexOf('if systemctl --user is-enabled vibespace'));

// ── the programs ──
// one text for the server and for a stranger: it counts the stop signals it gets, answers how many, and ends at the first one unless
// it was told to be deaf
const PROGRAM = `let terms = 0;
process.on('SIGTERM', () => { terms++; if (process.argv[2] !== 'deaf') process.exit(0); });
process.on('message', () => process.send({ terms }));
process.on('disconnect', () => process.exit(0));
process.send({ up: true });
`;
const held = new Set();
/** start one → its handle, once it answers */
function start(cwd, file, { args = [], env = {}, detached = false } = {}) {
  const c = spawn(process.execPath, [file, ...args], { cwd, env: { PATH: process.env.PATH, ...env }, detached, stdio: ['ignore', 'ignore', 'inherit', 'ipc'] });
  held.add(c); c.on('error', () => { });
  c.over = new Promise((r) => c.once('exit', (code, signal) => { held.delete(c); r({ code, signal }); }));
  return new Promise((r, no) => { c.once('message', () => r(c)); c.over.then((e) => no(new Error(`a stand-in ended before it answered: ${JSON.stringify(e)}`))); });
}
/** how many stop signals it got, or that it ended. Asked twice: a signal sent before the first question is counted by the second */
async function got(c) {
  const once = () => new Promise((r) => { c.over.then(() => r({ ended: true })); c.once('message', (m) => r(m)); try { c.send('?', (e) => { if (e) c.over.then(() => r({ ended: true })); }); } catch { c.over.then(() => r({ ended: true })); } });
  await once(); return once();
}
const untouched = (g) => g.terms === 0;
const endAll = async () => { const all = [...held]; for (const c of all) endOwn(c, 'a stand-in'); await Promise.all(all.map((c) => c.over)); };

// ── a scratch checkout ──
let made = 0;
function world(name) {
  const w = path.join(ROOT, `${++made}-${name}`);
  for (const d of ['data', 'scripts', 'src', 'stub']) fs.mkdirSync(path.join(w, d), { recursive: true });
  fs.writeFileSync(path.join(w, 'server.js'), PROGRAM); fs.writeFileSync(path.join(w, 'other.js'), PROGRAM);
  if (fs.existsSync(MODULE)) fs.copyFileSync(MODULE, path.join(w, 'scripts', 'hub-stop.mjs'));
  fs.copyFileSync(path.join(REPO, 'src', 'proc-identity.js'), path.join(w, 'src', 'proc-identity.js'));
  fs.writeFileSync(path.join(w, 'stub', 'systemctl'), `#!/bin/sh\necho "$*" >> "${w}/systemctl.log"\n[ -e "${w}/unit" ]\n`, { mode: 0o755 });
  return w;
}
const HOUR = 3600;
/** data/server.pid; `at` = its time, in seconds from now */
const number = (w, pid, at = 0) => { const f = path.join(w, 'data', 'server.pid'); fs.writeFileSync(f, String(pid)); if (at) { const t = Date.now() / 1000 + at; fs.utimesSync(f, t, t); } };
/** the end of scripts/update.sh, as shipped, in that folder → { rc, out, unit: what systemctl was asked } */
function update(w) {
  const c = spawn('bash', ['-c', 'set -euo pipefail\n' + BRANCH], { cwd: w, stdio: ['ignore', 'pipe', 'pipe'], env: { PATH: `${path.join(w, 'stub')}:${path.dirname(process.execPath)}:/usr/bin:/bin`, LANG: 'C.UTF-8', VIBESPACE_SUPERVISED: '1' } });
  let out = ''; c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { out += d; });
  return new Promise((r) => c.once('close', (rc) => { let unit = []; try { unit = fs.readFileSync(path.join(w, 'systemctl.log'), 'utf8').trim().split('\n'); } catch { } r({ rc, out, unit }); }));
}
const LEFT = /still runs the version before/;

const reds = [];
async function section(name, run) {
  console.log(name);
  try { await run(); } catch (e) { reds.push(name); ok(false, `${name.slice(0, 40)}: the section ran to its end`, String((e && e.stack) || e)); }
  await endAll();
}

await section('① the red leg: the number in data/server.pid is a stranger\'s', async () => {
  ok(UPDATE.includes('if systemctl --user is-enabled vibespace') && /\nfi\n$/.test(BRANCH), 'the end of scripts/update.sh is found, from its first question to its last line');
  for (const [name, at] of [['the file is an hour older than it (the number was handed out again)', -HOUR], ['the file is newer than it (a data folder copied or restored)', 5]]) {
    const w = world('stranger'), b = await start(ROOT, path.join(w, 'other.js')); number(w, b.pid, at);
    const u = await update(w), g = await got(b);
    ok(untouched(g), `① ${name}: the stranger got no signal and runs on`, { got: g, out: u.out });
    ok(u.rc === 0 && LEFT.test(u.out) && !/restarting/i.test(u.out) && u.out.includes(`process ${b.pid}, which data/server.pid names, is not a server of this folder`), '…and the update ends well, says that the server was not stopped, which process it left and why', { rc: u.rc, out: u.out });
  }
});

await endAll();
report();
