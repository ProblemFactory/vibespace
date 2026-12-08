#!/usr/bin/env node
// 主开发 r9448 / r9685 (row B-d62d) — A START THAT FAILS LEAVES NO DAEMON OF ITS OWN, ON THE REAL DRIVER (heavy, handed to the driver: the
// box row). Its FIRST leg is THE FACT the failure branch stands on, read before any code relies on it (r9685) — asked bare AND as the
// product asks (the keeper's own runtime, with the profile key: r10204 (16)): on the real driver, a
// «session info» asked where NO daemon stands STARTS NONE — judged by the run's own means before and after (the sockets under the run's
// root, the end's ask by socket and what it holds), never by the driver's word alone. CONTROL: a call the driver does start a daemon for
// («stream status», measured to launch on 0.32.0) is SEEN by the same measure — a socket under the run's root and a daemon held — so the
// leg cannot pass blind; if the control starts nothing on this driver, the leg says NOT FORMED by name, never green.
// ONLY WHAT IT STARTED: every folder lies under this run's scratch root (the home, the temp, the socket root); what the control started is
// held by the driver's own word under that root and ended by identity (B-1279, scripts/lib/keeper-record-ends.mjs). SKIP by name without
// the driver (scripts/scratch.mjs DRIVER).
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, execFile } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch, endRootedProcesses } from './scratch.mjs';
import { DRIVER } from './scratch.mjs';   // the ONE sentence a driver-less skip begins with (主开发 r2095)
import { createHeld, endHeld, holdSocketDaemons, verdict, driverEnv, nameRoad } from './lib/keeper-record-ends.mjs';
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url);
const Ff = require('../src/browser-facts.js');
const { ok, report } = checker();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const ROOT = scratch('failedlaunch');
const held = createHeld();
const ROAD = nameRoad(held, "no product road: the suite asks the driver only, and the run's identity end ends what its control started");
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true, mode: 0o700 });
const HOME = path.join(ROOT, 'home'), TMP = path.join(ROOT, 't'), SOCK = path.join(ROOT, 's');
for (const d of [path.join(HOME, '.agent-browser'), TMP, SOCK]) fs.mkdirSync(d, { recursive: true, mode: 0o700 });
const BASE_ENV = driverEnv(Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('AGENT_BROWSER_') && !k.startsWith('VIBESPACE_'))), { roots: [ROOT], tmp: TMP, home: HOME });
const skipWhole = (why) => { console.log(`\nSKIP: ${why} — no leg ran on this machine`); process.exit(0); };
const REAL_AB = (() => { try { return Ff.binaryResolver('agent-browser', BASE_ENV)(); } catch { return null; } })();
let ver = null;
try { ver = REAL_AB ? execFileSync(REAL_AB, ['--version'], { encoding: 'utf8', timeout: 8000, env: { ...BASE_ENV, TMPDIR: TMP } }).trim() : null; } catch { ver = null; }
if (!ver) skipWhole(`${DRIVER.skip} no real agent-browser resolves on PATH past the shim (src/browser-facts.js binaryResolver; PATH=${BASE_ENV.PATH || ''})`);
console.log(`agent-browser: ${REAL_AB} (${ver}) · the run's socket root ${SOCK}`);
// the driver, asked under the run's own socket root and a session no daemon holds (its own name, never a product's)
const ask = (args, session, ms = 15000) => new Promise((res) => execFile(REAL_AB, args, { env: { ...BASE_ENV, AGENT_BROWSER_SOCKET_DIR: SOCK, AGENT_BROWSER_NAMESPACE: 'vs-bp-0000d62d', AGENT_BROWSER_SESSION: session, AGENT_BROWSER_JSON: '1', TMPDIR: TMP }, timeout: ms, encoding: 'utf8' }, (err, stdout, stderr) => {
  let json = null; try { json = JSON.parse(String(stdout || '').trim().split('\n').filter(Boolean).pop() || ''); } catch { json = null; }
  res({ code: err ? (err.code || 1) : 0, signal: err && err.signal ? err.signal : null, json, out: String(stdout || '').slice(-300), err: String(stderr || '').slice(-300) });
}));
// THE RUN's OWN MEASURE: the sockets standing under its root, and what the end's ask by socket holds of them (fresh = newly held)
const sockets = () => { const out = []; const walk = (d, n) => { let es = []; try { es = fs.readdirSync(d, { withFileTypes: true }); } catch { return; } for (const e of es) { const q = path.join(d, e.name); if (e.isDirectory() && n > 0) walk(q, n - 1); else if (e.name.endsWith('.sock')) out.push(path.relative(SOCK, q)); } }; walk(SOCK, 5); return out.sort(); };
const measure = () => { const s = sockets(); let h = null; try { h = holdSocketDaemons(held, { bin: REAL_AB, env: BASE_ENV, roots: [ROOT] }); } catch (e) { h = { error: String(e && e.message) }; } return { sockets: s, held: h ? { sockets: h.sockets, fresh: (h.fresh || []).map((x) => x.session) } : null }; };

// ── ① THE FACT (r9685): «session info» where no daemon stands starts none ──
const before = measure();
const info = await ask(['session', 'info', '--json'], 'vs-bk-0000d62d');
await sleep(3000);   // a daemon the call had started would have made its socket by now (the driver makes it before it answers anything)
const after = measure();
const data = info.json && info.json.data && typeof info.json.data === 'object' ? info.json.data : null;
console.log(`  · ① the run's own measure — before: ${JSON.stringify(before)} · the driver's answer: ${JSON.stringify({ code: info.code, active: data ? data.active : null, pid: data ? data.pid : null })} · after 3 s: ${JSON.stringify(after)}`);
ok(before.sockets.length === 0 && info.code === 0 && !!data && data.active === false && after.sockets.length === 0 && !!after.held && after.held.fresh.length === 0,
  `① B-d62d (r9685, THE FACT, ${ver}): a «session info» asked where NO daemon stands STARTS NONE — no socket under the run's root after it, nothing new for the end's ask to hold, and the driver answers active:false`, { before, info: { code: info.code, json: info.json, err: info.err }, after });

// ── ① AS THE PRODUCT ASKS (主开发 r10204 (16)): the keeper's own runtime (src/browser-facts.js createBrowserRuntime) asks «session info»
// with what the failed start's ask carries — the profile (AGENT_BROWSER_PROFILE), its TMPDIR, the character type and the socket root
// its owner decided — where no daemon stands: it starts none either, by the same measure ──
const DCWD = path.join(ROOT, 'c'), PROF = path.join(ROOT, 'p-d62d');
for (const d of [DCWD, PROF]) fs.mkdirSync(d, { recursive: true, mode: 0o700 });
const rtP = Ff.createBrowserRuntime({ env: BASE_ENV, tmpDir: TMP, socketDir: SOCK, daemonCwd: () => ({ ok: true, dir: DCWD }) });
const beforeP = measure();
let infoP = null; try { infoP = await rtP.info('vs-bp-0000d62f', { dir: PROF }); } catch (e) { infoP = { error: String(e && e.message) }; }
await sleep(3000);   // a daemon the ask had started would have made its socket by now
const afterP = measure();
console.log(`  · ① as the product asks — before: ${JSON.stringify(beforeP)} · the runtime's answer: ${JSON.stringify(infoP && { ok: infoP.ok, active: infoP.active, pid: infoP.pid, error: infoP.error })} · after 3 s: ${JSON.stringify(afterP)}`);
ok(beforeP.sockets.length === 0 && !!infoP && infoP.ok === true && infoP.active === false && afterP.sockets.length === 0 && !!afterP.held && afterP.held.fresh.length === 0,
  `① B-d62d (r10204 (16), ${ver}): AS THE PRODUCT ASKS — the keeper's own runtime's «session info» with the profile, its TMPDIR and character type, where no daemon stands, STARTS NONE`, { beforeP, infoP: infoP && { ok: infoP.ok, active: infoP.active, pid: infoP.pid, error: infoP.error }, afterP });

// ── CONTROL: the same measure SEES a call that starts a daemon (the leg above cannot pass blind) ──
const ctl = await ask(['stream', 'status', '--json'], 'vs-bk-0000d62e', 60000);
await sleep(3000);
const seen = measure();
console.log(`  · CONTROL «stream status»: exit ${ctl.code} · the run's own measure after it: ${JSON.stringify(seen)}`);
if (!(seen.sockets.length > 0)) ok(false, `① NOT FORMED: the control («stream status», which launched a daemon on 0.32.0) started nothing under the run's root on ${ver} — the measure's sight is not shown, so the fact above is not read`, { ctl, seen });
else ok(seen.sockets.length > 0 && !!seen.held && seen.held.fresh.length > 0, 'CONTROL (a call that starts a daemon): the same measure SEES it — a socket under the run\'s root and a daemon the end\'s ask holds; the fact above is read by a measure that can see', { ctl: { code: ctl.code }, seen });

// ── the end: what the run HOLDS, by identity, then the shared end — stood after it, nought ──
ROAD.ran();
await sleep(1000);
try { holdSocketDaemons(held, { bin: REAL_AB, env: BASE_ENV, roots: [ROOT] }); } catch (e) { console.error(`  the end's ask by socket: ${e && e.message}`); }
const ended = endHeld(held);
try { endRootedProcesses(ROOT); } catch (e) { console.error(`  the shared end: ${e && e.message}`); }
const endV = verdict(held);
console.log(`the end: ${ended.signalled.length} process(es) the run held were still running (ended by pid + start time, ${ended.hard.length} by the hard signal) — ${endV.line}`);
ok(endV.standing.length === 0, `THE END's OWN VERDICT (B-1279): ${endV.line}`, endV.standing.map((x) => `${x.pid} (${x.kind}, from ${x.from})`));
try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { }
report();
