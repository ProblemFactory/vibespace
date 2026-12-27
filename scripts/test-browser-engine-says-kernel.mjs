#!/usr/bin/env node
// row B-e523 (主开发 r18548) — WHAT THE CUSTOM BROWSER ENGINE SAYS OF ITSELF, ON THE REAL DRIVER AND THE REAL KERNEL (heavy, two doors: the driver and the kernel; a box row on the coordinator's word, never a lane's
// list, never the kit's). A conversation's own browser is named by the version it answers to Browser.getVersion (src/server/browser-dialogs.js asks as its socket opens, keeper.noteRunning keeps it). What this kernel
// answers there nobody has noted: this suite PRINTS it, beside what its program says to --version, and reads both the way the product does.
// It judges one thing: whatever the answer is, the row stays true. Either a version is read from it, and it is the program's own, or none is read, and the row goes on with the program's.
// The kernel by its path only (VIBESPACE_FOCUS_PIN_KERNEL, absolute, a regular executable file); the driver as the runner hands it (scripts/scratch.mjs DRIVER); a scratch home, no page but about:blank, every road out
// at a closed port. What it starts is held by the driver's own word under the run's root and ended by identity (B-1279). Without either door a NAMED SKIP, never a green.
import { scratch, deadPort, driverArgs, CHROME_QUIET, endRootedProcesses } from './scratch.mjs';
import { DRIVER } from './scratch.mjs';   // the ONE sentence a driver-less skip begins with (主开发 r2095)
import fs from 'node:fs';
import path from 'node:path';
import { execFile, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { createHeld, endHeld, holdSocketDaemons, verdict, driverEnv, nameRoad } from './lib/keeper-record-ends.mjs';
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url), Ff = require('../src/browser-facts.js'), BB = require('../src/browser-builds.js'), { WebSocket } = require('ws');
const { ok, report } = checker();
const skip = (why) => { console.log(`SKIPPED: ${why} — nothing judged (what the engine says of itself is a box row with the driver and the kernel)`); process.exit(0); };
const KERNEL_ENV = 'VIBESPACE_FOCUS_PIN_KERNEL', KERNEL = String(process.env[KERNEL_ENV] || '');
if (!path.isAbsolute(KERNEL)) skip('no absolute kernel path is handed');
try { if (!fs.statSync(KERNEL).isFile()) throw new Error('no file'); fs.accessSync(KERNEL, fs.constants.X_OK); } catch { skip('the kernel path is not a regular executable file'); }

const ROOT = scratch('engine-says'); fs.rmSync(ROOT, { recursive: true, force: true });
const HOME = path.join(ROOT, 'home'), TMP = path.join(ROOT, 't'), SOCK = path.join(ROOT, 's');
for (const d of [path.join(HOME, '.agent-browser'), TMP, SOCK]) fs.mkdirSync(d, { recursive: true, mode: 0o700 });
const held = createHeld(), ROAD = nameRoad(held, "no product road: the suite asks the driver only, and the run's identity end ends what it started");
const BASE = driverEnv(Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('AGENT_BROWSER_') && !k.startsWith('VIBESPACE_'))), { roots: [ROOT], tmp: TMP, home: HOME });
const AB = (() => { try { return Ff.binaryResolver('agent-browser', BASE)(); } catch { return null; } })();
let ver = null; try { ver = AB ? execFileSync(AB, ['--version'], { encoding: 'utf8', timeout: 8000, env: BASE }).trim() : null; } catch { ver = null; }
if (!ver) skip(`${DRIVER.skip} no real agent-browser resolves on PATH`);
const program = (() => { try { return execFileSync(KERNEL, ['--version'], { encoding: 'utf8', timeout: 60000, env: BASE }).trim(); } catch (e) { return `(no answer: ${(e && e.code) || 'an error'})`; } })();
const CLOSED = await deadPort(), NS = 'vs-bk-0000e523';
const ENV = { ...BASE, AGENT_BROWSER_SOCKET_DIR: SOCK, AGENT_BROWSER_NAMESPACE: NS, AGENT_BROWSER_SESSION: NS, AGENT_BROWSER_JSON: '1', AGENT_BROWSER_EXECUTABLE_PATH: KERNEL,
  AGENT_BROWSER_ARGS: driverArgs('--no-sandbox', ...CHROME_QUIET, `--proxy-server=127.0.0.1:${CLOSED}`) };   // an unpacked build has no sandbox helper of its own: for this launch alone, over a blank page
const ask = (args, ms = 90000) => new Promise((res) => execFile(AB, args, { env: ENV, timeout: ms, encoding: 'utf8' }, (err, out, e2) => { let json = null; try { json = JSON.parse(String(out || '').trim().split('\n').filter(Boolean).pop() || ''); } catch { json = null; } res({ code: err ? (err.code || 1) : 0, data: json && json.data ? json.data : null, err: String(e2 || '').slice(-300) }); }));
const said = (url) => new Promise((res) => { const ws = new WebSocket(url), t = setTimeout(() => { ws.terminate(); res(null); }, 15000); ws.on('error', () => { clearTimeout(t); res(null); }); ws.on('open', () => ws.send(JSON.stringify({ id: 1, method: 'Browser.getVersion' }))); ws.on('message', (d) => { const m = JSON.parse(String(d)); if (m.id !== 1) return; clearTimeout(t); ws.terminate(); res(m.result || null); }); });

console.log(`  · the driver: ${ver}`);
const opened = await ask(['open', 'about:blank']), at = opened.code === 0 ? await ask(['get', 'cdp-url', '--json']) : null, url = at && at.data ? String(at.data.cdpUrl || '') : '';
const v = url ? await said(url) : null, live = v ? BB.runningBuildOf(v.product) : null, own = BB.versionIn(program), major = (x) => (x ? String(x).split('.')[0] : null);
console.log(`  · its program to --version: ${program}`);
console.log(`  · its answer to Browser.getVersion: product «${v ? v.product : '(none)'}» · userAgent «${v ? v.userAgent : '(none)'}» · revision «${v ? v.revision : '(none)'}»`);
console.log(`  · as the product reads them: the running one ${live || 'none'}, the program ${own || 'none'}`);
ok(opened.code === 0 && !!v && !!own, 'the driver opened a blank page on the kernel, and the browser answered Browser.getVersion', { opened, at, program });
ok(!!v && (live === null || major(live) === major(own)), 'whatever it answers, the row stays true: the version read from it is the program\'s own, or none is read and the row goes on with the program\'s', { live, own });

ROAD.ran();
try { holdSocketDaemons(held, { bin: AB, env: BASE, roots: [ROOT] }); } catch (e) { console.error(`  the end's ask by socket: ${e && e.message}`); }
endHeld(held);
try { endRootedProcesses(ROOT); } catch (e) { console.error(`  the shared end: ${e && e.message}`); }
const over = verdict(held); ok(over.standing.length === 0, `THE END's OWN VERDICT (B-1279): ${over.line}`, over.standing.map((x) => `${x.pid} (${x.kind}, from ${x.from})`));
try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { }
report();
