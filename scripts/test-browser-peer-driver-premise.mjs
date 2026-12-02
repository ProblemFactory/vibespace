#!/usr/bin/env node
// THE MEASUREMENT SUITE's PREMISE, FAST (row B-98ea commit 2's cure, 主开发 r7358). scripts/test-browser-peer-driver.mjs (heavy, the REAL
// driver) stands on what the keeper hands it before its first real command; box row 2033 fell in 1.4 s on a field of the keeper's record
// that does not exist (envPairs) — a premise no run had witnessed. This suite builds the SAME keeper over a FAKE agent-browser and reads
// the SAME premise through the SAME function (scripts/lib/peer-driver-premise.mjs keeperLaunch): the launch's reply, the record's fields
// the heavy suite uses, the pairs — so a wrong field name is red at the gate, never on a box row.
//   ① the launch answers ready; the record carries a loopback cdpUrl and its launch road
//   ② the pairs are the keeper's own road (attachedEnvFor): its session, its namespace, the record's cdp url, the keeper's config — and
//      a driver call with them reaches THAT browser (the driver answers the record's own cdp url under the pairs' namespace)
//   ③ the heavy suite reads its premise through this one function (a source pin), never a field of the record
//   RED: the release's read (a field of the record) finds no pairs on the same record — box row 2033's red, here at the gate
// Run: node scripts/test-browser-peer-driver-premise.mjs
import { scratch } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { execFile } from 'node:child_process';
import { createRequire } from 'node:module';
import { keeperLaunch } from './lib/peer-driver-premise.mjs';
import { endIds } from './lib/ends-by-identity.mjs';   // THE KILL LAW: a stand-in's browser is ended by its identity (pid + start time), read again at the signal
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const Kk = require(path.join(REPO, 'src/server/browser-keeper.js'));
const Ff = require(path.join(REPO, 'src/browser-facts.js'));
const S = require(path.join(REPO, 'src/browser-stream.js'));
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof n !== 'string' || !n) throw new TypeError('ok(condition, name): the name is a non-empty string — a swapped leg is a crash, never a green'); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 1200) : '')); } };
const ROOT = scratch('peer-driver-premise');
fs.rmSync(ROOT, { recursive: true, force: true });
const KD = path.join(ROOT, 'data'), KH = path.join(ROOT, 'home'), KXD = path.join(ROOT, 'run'), BIN = path.join(ROOT, 'bin'), ST = path.join(ROOT, 'ab-state');
for (const d of [KD, KH, KXD, BIN, ST]) fs.mkdirSync(d, { recursive: true, mode: 0o700 });
const deadPort = () => new Promise((res) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); });
const DEAD_CDP = await deadPort();   // the fake's cdp url: a port the kernel just released, never a fixed one (§81)
// THE FAKE agent-browser (test-browser-handles' own, trimmed to the verbs a launch and one driver call use)
fs.writeFileSync(path.join(BIN, 'agent-browser'), `#!${process.execPath}
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const st = process.env.FAKE_AB_STATE; const ns = process.env.AGENT_BROWSER_NAMESPACE || 'default';
const f = path.join(st, ns + '.json');
const PI = require(${JSON.stringify(path.join(REPO, 'src/proc-identity.js'))});   // its child's identity recorded at its birth: ended by it, never by a bare pid
const writeState = (s) => { const t = f + '.' + process.pid + '.tmp'; fs.writeFileSync(t, JSON.stringify(s)); fs.renameSync(t, f); };
const read = () => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const out = (o) => { process.stdout.write(JSON.stringify(o) + '\\n'); };
const [a, b] = process.argv.slice(2).filter((x) => x !== '--pin-tab');
if (a === '--version') { console.log('agent-browser 0.38.0'); process.exit(0); }
if (a === 'session' && b === 'info') { const s = read(); const act = !!(s && alive(s.pid)); out({ success: true, data: { active: act, namespace: ns, pid: act ? s.pid : null, session: process.env.AGENT_BROWSER_SESSION || null, socketDir: path.join(st, ns, 'run'), version: act ? '0.38.0' : null } }); process.exit(0); }
if (a === 'open') { let s = read(); if (!(s && alive(s.pid))) { const c = spawn('sleep', ['600'], { detached: true, stdio: 'ignore' }); c.unref(); s = { pid: c.pid, id: PI.identityOf(c.pid) }; writeState(s); } out({ success: true, data: { url: process.argv[3] || 'about:blank' } }); process.exit(0); }
if (a === 'get' && b === 'cdp-url') { const s = read(); if (!(s && alive(s.pid))) { out({ success: false, error: 'fake: no browser' }); process.exit(1); } out({ success: true, data: { cdpUrl: 'ws://127.0.0.1:${DEAD_CDP}/devtools/browser/fake-' + ns } }); process.exit(0); }
if (a === 'close' && b === '--all') { const s = read(); let closed = 0; if (s && s.id) { try { closed = PI.signalIdentity(s.id, 'SIGKILL').ok ? 1 : 0; } catch { } } try { fs.unlinkSync(f); } catch { } out({ success: true, data: { closed, failed: [], sessions: [] } }); process.exit(0); }
out({ success: false, error: 'fake agent-browser: unknown verb ' + process.argv.slice(2).join(' ') }); process.exit(1);
`, { mode: 0o755 });
// THE SAME KEEPER the heavy suite builds (its own folders; the driver found on its PATH — here the fake)
const kenv = { PATH: BIN + ':' + process.env.PATH, HOME: KH, XDG_RUNTIME_DIR: KXD, FAKE_AB_STATE: ST };
const quiet = { log() { }, warn() { }, error() { } };
const KEY = 'bk-0000be99';
const kk = Kk.create({ dataDir: KD, homeDir: KH, env: () => kenv, serverSetting: () => undefined, liveKeys: () => new Set([KEY]),
  runtime: Ff.createBrowserRuntime({ env: kenv }), facts: Ff.createBrowserFacts({ env: kenv }), log: quiet, install: false, tickMs: 3600e3 });
const prof = kk.createProfile({ label: 'Peer premise' }, { owner: { kind: 'instance', id: null } });
const fake = (args, env) => new Promise((res) => execFile(path.join(BIN, 'agent-browser'), args, { env: { ...kenv, ...env }, encoding: 'utf8', timeout: 15000 }, (err, out) => { let j = null; try { j = JSON.parse(String(out || '').trim().split('\n').filter(Boolean).pop()); } catch { } res({ err, j }); }));
try {
  const L = await keeperLaunch({ kk, profileId: prof.id, browserKey: KEY });
  console.log('① the launch and the record');
  ok(!!L.v && L.v.state === 'ready', 'the keeper launches the scratch profile over the driver — its reply says ready', L.why || L.v);
  const rec = L.rec;
  ok(!!rec && /^wss?:\/\/127\.0\.0\.1:\d+\//.test(String(rec.cdpUrl || '')) && typeof rec.launch === 'string', 'its record carries what the measurement suite reads: a loopback cdpUrl and its launch road (its socketDir is read on the attach road only)', rec ? { cdpUrl: rec.cdpUrl, launch: rec.launch, socketDir: rec.socketDir } : L.why);
  console.log('② the pairs — the keeper\'s own road');
  const env = L.pairs ? S.pairsToEnv(L.pairs) : {};
  ok(!!L.penv && !!rec && env.AGENT_BROWSER_CDP === rec.cdpUrl && !!env.AGENT_BROWSER_NAMESPACE && !!env.AGENT_BROWSER_SESSION && typeof L.penv.AGENT_BROWSER_CONFIG === 'string' && L.penv.AGENT_BROWSER_JSON === '1',
    'the pairs: its session, its namespace and the record\'s own cdp url (attachedEnvFor — the keeper\'s lease answer), the keeper\'s config and the JSON switch', L.penv || L.why);
  const got = L.penv ? await fake(['get', 'cdp-url'], L.penv) : null;
  ok(!!got && !!got.j && got.j.success === true && !!got.j.data && !!rec && got.j.data.cdpUrl === rec.cdpUrl, 'a driver call with those pairs reaches THAT browser: the driver answers the record\'s own cdp url under the pairs\' namespace', got && got.j);
  console.log('③ one premise, read by the heavy suite');
  const heavy = fs.readFileSync(path.join(REPO, 'scripts/test-browser-peer-driver.mjs'), 'utf8');
  ok(heavy.includes("import { keeperLaunch } from './lib/peer-driver-premise.mjs';") && heavy.includes('keeperLaunch({ kk, profileId: prof.id, browserKey: KEY })') && !heavy.includes('envPairs'), 'scripts/test-browser-peer-driver.mjs reads its premise through this ONE function — never a field of the record');
  const releasePenv = rec && Array.isArray(rec.envPairs) ? S.pairsToEnv(rec.envPairs) : null;
  ok(!!rec && releasePenv === null, 'RED (box row 2033 — the release\'s read): a field of the record holds no pairs — the heavy suite fell there in 1.4 s; here it is red at the gate', rec ? Object.keys(rec) : null);
} catch (e) { ok(false, 'the run did not throw', String((e && e.stack) || e).slice(0, 800)); }
finally {
  // the fake's browser stand-ins (a `sleep` each, this suite's own children through its fake) end here, whatever happened
  try { kk.shutdown(); } catch { }
  const ids = (() => { try { return fs.readdirSync(ST).filter((x) => x.endsWith('.json')).map((n) => { try { return JSON.parse(fs.readFileSync(path.join(ST, n), 'utf8')).id || null; } catch { return null; } }).filter(Boolean); } catch { return []; } })();
  endIds(ids, 'SIGKILL');   // each by its pid AND its start time, read again at the signal (a recycled pid is never signalled)
  try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { }
}
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
