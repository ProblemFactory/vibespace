#!/usr/bin/env node
// 主开发 r9826 / r9829 (row B-456e U1, lane bl-vault) — THE FACTS THE PROOF OF A RECORD STANDS ON, ON THE REAL DRIVER AND A REAL CHROME (heavy,
// handed to the driver: the box row). Read BEFORE the unit's line (r9829 (3)): until this row reads it, a record is proven by nothing.
//   ① THE ATTACH ROAD's WITNESS: a REAL Chrome started with the product spawner's own wiring (src/server/browser-attach-launch.js
//      spawnChrome: detached, its standard output a file of the data folder — pinned in the fast suite) names that file as its standard
//      output (/proc/<pid>/fd/1) once its DevTools port file stands and still 1.5 s later. It is launched THROUGH THE DOOR
//      (scripts/cdp-page-target.mjs launchChrome + waitPortFile: the suites' one road for a Chrome with a port). CONTROL: a Chrome
//      started with its output ignored names no such file — the measure can tell the two apart.
//   ② A DRIVER DAEMON's WITNESS: a real agent-browser daemon started under a launch config of the run's data folder carries that
//      config's path in its own environment (AGENT_BROWSER_CONFIG) — the census's own test (src/browser-orphans.js daemonMark);
//      and its Chrome does NOT (the driver scrubs it): the record whose daemon is gone has no fact of its hub — said, never guessed.
// FENCES: every folder lies under this run's scratch root (its own home, runtime folder, temp and socket base — all three base inputs
// its own); its ids are minted at random; the run's own process table only (each pid it started, by pid + start); what it started is
// ended by identity (B-1279, scripts/lib/keeper-record-ends.mjs). SKIP by name without the driver (scripts/scratch.mjs DRIVER) or with
// no Chrome of the attach road on PATH.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFile, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch, endRootedProcesses, DRIVER, CHROME_QUIET, CHROME_STORE } from './scratch.mjs';
import { createHeld, endHeld, holdSocketDaemons, verdict, driverEnv, nameRoad, ownEnvOf, childrenOf } from './lib/keeper-record-ends.mjs';
import { checker } from './lib/check.mjs';
import { launchChrome, waitPortFile } from './cdp-page-target.mjs';

const require = createRequire(import.meta.url);
const Ff = require('../src/browser-facts.js');
const ATL = require('../src/server/browser-attach-launch.js');
const { ok, report } = checker();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const ROOT = scratch('hubmarkbox');
const held = createHeld();
const ROAD = nameRoad(held, 'no product road: the suite starts a Chrome through the product\'s own spawner and asks the driver directly; the run\'s identity end ends what it started');
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true, mode: 0o700 });
const HOME = path.join(ROOT, 'home'), XDG = path.join(ROOT, 'xdg'), TMP = path.join(ROOT, 't'), SOCK = path.join(ROOT, 's'), DATA = path.join(ROOT, 'data');
for (const d of [path.join(HOME, '.agent-browser'), XDG, TMP, SOCK, path.join(DATA, 'browser-env', 'attach')]) fs.mkdirSync(d, { recursive: true, mode: 0o700 });
const BASE_ENV = driverEnv(Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('AGENT_BROWSER_') && !k.startsWith('VIBESPACE_'))), { roots: [ROOT], tmp: TMP, home: HOME });
BASE_ENV.XDG_RUNTIME_DIR = XDG;
/** a process this run started, HELD by its identity (pid + start) with its tree — the end ends it by that identity, never by a number */
const skips = [];   // 主开发 r10133 (h): a leg not read is SAID in the verdict («SKIP: …»), never a green
const own = (pid, what) => { const id = Number.isInteger(pid) ? held.proc.idOf(pid) : null; if (id) { held.add(id, what, 'this run'); held.addTree(pid, what, 'this run'); } return id; };

// ── ① THE ATTACH ROAD's WITNESS ──
const exe = ATL.chromeExecutable(BASE_ENV);
if (!exe) { const w = `① no Chrome of the attach road on PATH (${(BASE_ENV.PATH || '').slice(0, 200)}) — the attach witness is not read on this machine`; skips.push(w); console.log(`  · ${w}`); }
else {
  const prof = path.join(ROOT, 'p-' + crypto.randomBytes(4).toString('hex')), logFile = path.join(DATA, 'browser-env', 'attach', path.basename(prof) + '.log');
  fs.mkdirSync(prof, { recursive: true, mode: 0o700 });
  const argv = ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${prof}`, '--no-first-run', '--no-default-browser-check', ...CHROME_STORE, ...CHROME_QUIET, 'about:blank'];
  const fd = fs.openSync(logFile, 'w', 0o600);
  // the product spawner's wiring (spawnChrome): detached, standard output the data folder's file (the door keeps standard error its own)
  const child = launchChrome(exe, argv, { env: { ...BASE_ENV, TMPDIR: TMP }, cwd: prof, detached: true, stdio: ['ignore', fd, 'ignore'] });
  try { fs.closeSync(fd); } catch { /* the child keeps its copy */ }
  child.unref();
  own(child.pid, 'the attach witness\'s Chrome');
  let pf = null; try { pf = await waitPortFile(prof, { child }); } catch (e) { pf = { error: String((e && e.message) || e) }; }
  let link = null; try { link = fs.readlinkSync(`/proc/${child.pid}/fd/1`); } catch (e) { link = `unreadable: ${e.code}`; }
  await sleep(1500);
  let later = null; try { later = fs.readlinkSync(`/proc/${child.pid}/fd/1`); } catch (e) { later = `unreadable: ${e.code}`; }
  console.log(`  · ① ${exe}: pid ${child.pid} · its port file ${pf && pf.port ? `port ${pf.port}` : JSON.stringify(pf).slice(0, 160)} · its stdout ${link} · 1.5 s later ${later}`);
  if (!(pf && pf.port)) ok(false, '① NOT FORMED: the Chrome wrote no DevTools port file through the door — the witness is not read', { pf, link });
  else ok(link === logFile && later === logFile, `① THE ATTACH ROAD's WITNESS (r9829 (3)): a real Chrome started with the product spawner's wiring names its data folder's output file as its standard output, and keeps it`, { link, later, logFile });
  // CONTROL: a Chrome with its output ignored names no such file
  const prof2 = path.join(ROOT, 'q-' + crypto.randomBytes(4).toString('hex')); fs.mkdirSync(prof2, { recursive: true, mode: 0o700 });
  const c = spawn(exe, ['--headless=new', `--user-data-dir=${prof2}`, '--no-first-run', ...CHROME_STORE, ...CHROME_QUIET, 'about:blank'],   /* no DevTools port: the control is read by its output only */ { env: { ...BASE_ENV, TMPDIR: TMP }, detached: true, stdio: 'ignore' });
  c.unref(); await sleep(800); own(c.pid, 'the control\'s Chrome');
  let l2 = null; try { l2 = fs.readlinkSync(`/proc/${c.pid}/fd/1`); } catch (e) { l2 = `unreadable: ${e.code}`; }
  ok(typeof l2 === 'string' && !l2.startsWith(path.join(DATA, 'browser-env')), 'CONTROL: a Chrome started with its output ignored names no output file of the data folder — the witness tells the two apart', { l2 });
}

// ── ② A DRIVER DAEMON's WITNESS ──
const REAL_AB = (() => { try { return Ff.binaryResolver('agent-browser', BASE_ENV)(); } catch { return null; } })();
if (!REAL_AB) { const w = `② ${DRIVER.skip} no real agent-browser resolves on PATH past the shim — the daemon's witness is not read on this machine`; skips.push(w); console.log(`  · ${w}`); }
else {
  const ns = 'vs-bp-' + crypto.randomBytes(4).toString('hex'), cfg = path.join(DATA, 'browser-env', `machine-${ns.slice(3)}.json`);
  fs.writeFileSync(cfg, JSON.stringify({}));
  const ask = (args, ms = 60000) => new Promise((res) => execFile(REAL_AB, args, { env: { ...BASE_ENV, AGENT_BROWSER_SOCKET_DIR: SOCK, AGENT_BROWSER_NAMESPACE: ns, AGENT_BROWSER_SESSION: ns, AGENT_BROWSER_CONFIG: cfg, AGENT_BROWSER_JSON: '1', TMPDIR: TMP }, timeout: ms, encoding: 'utf8' }, (err, stdout) => {
    let json = null; try { json = JSON.parse(String(stdout || '').trim().split('\n').filter(Boolean).pop() || ''); } catch { json = null; } res({ code: err ? (err.code || 1) : 0, json });
  }));
  const opened = await ask(['open', 'about:blank', '--json']);
  const info = await ask(['session', 'info', '--json'], 15000);
  const dpid = info.json && info.json.data && Number.isInteger(info.json.data.pid) ? info.json.data.pid : null;
  try { holdSocketDaemons(held, { bin: REAL_AB, env: BASE_ENV, roots: [ROOT] }); } catch { }
  const did = dpid ? own(dpid, 'the daemon the driver started') : null;
  const de = did ? ownEnvOf(did, { what: 'the hub mark\'s daemon witness (r9829 (3))', values: ['AGENT_BROWSER_CONFIG'] }) : null;
  const denv = de && de.ok ? de.values : null;
  const kids = dpid ? childrenOf(dpid) : [];
  const chromeEnv = kids.map((k) => { const kid = held.proc.idOf(k); const e = kid ? ownEnvOf(kid, { what: 'the hub mark\'s Chrome witness (r9829 (3))', values: ['AGENT_BROWSER_CONFIG'] }) : null; return { pid: k, cfg: e && e.ok ? e.values.AGENT_BROWSER_CONFIG : null }; });
  console.log(`  · ② open exit ${opened.code} · the daemon pid ${dpid} · its AGENT_BROWSER_CONFIG ${denv ? denv.AGENT_BROWSER_CONFIG : 'unread'} · its children ${JSON.stringify(chromeEnv)}`);
  if (!dpid) ok(false, '② NOT FORMED: no daemon answered its session info after the open — the daemon\'s witness is not read', { opened, info });
  else {
    ok(!!denv && denv.AGENT_BROWSER_CONFIG === cfg, '② A DRIVER DAEMON\'s WITNESS: the daemon started under a launch config of this data folder carries that config\'s path in its own environment (the census\'s test)', { denv, cfg });
    ok(chromeEnv.length > 0 && chromeEnv.every((x) => x.cfg !== cfg), '② ITS CHROME DOES NOT: the browser under the daemon carries no launch config — a record whose daemon is gone has no fact of its hub (unproven, said)', chromeEnv);
  }
}

// ── the end: what the run started and HOLDS, by identity, then the shared end — stood after it, nought ──
ROAD.ran();
try { holdSocketDaemons(held, { bin: REAL_AB || 'agent-browser', env: BASE_ENV, roots: [ROOT] }); } catch (e) { console.error(`  the end's ask by socket: ${e && e.message}`); }
const ended = endHeld(held);
try { endRootedProcesses(ROOT); } catch (e) { console.error(`  the shared end: ${e && e.message}`); }
const endV = verdict(held);
console.log(`the end: ${ended.signalled.length} process(es) the run held were still running (ended by pid + start time, ${ended.hard.length} by the hard signal) — ${endV.line}`);
ok(endV.standing.length === 0, `THE END's OWN VERDICT (B-1279): ${endV.line}`, endV.standing.map((x) => `${x.pid} (${x.kind}, from ${x.from})`));
try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { }
for (const w of skips) console.log(`SKIP: ${w}`);
if (skips.length === 2) { console.log('\nSKIP: neither witness could be read here — no leg ran on this machine'); process.exit(0); }   // never a green when nothing was judged
report();
