#!/usr/bin/env node
// 主开发 r9826 / r9829 (row B-456e U1, lane bl-vault); r11135 / r11138 — THE FACTS THE PROOF OF A RECORD STANDS ON, ON THE REAL DRIVER AND A
// REAL CHROME (heavy, handed to the driver: the box row). Read BEFORE the unit's line (r9829 (3)): until this row reads it, a record is proven
// by nothing.
//   ① THE ATTACH ROAD's WITNESS (主开发 r11138): a REAL Chrome started with the product spawner's own wiring (src/server/browser-attach-launch.js
//      spawnChrome: detached, its WORKING FOLDER the data folder's attach folder — the log's own folder —, its output the log file there; pinned
//      in the fast suite) RUNS IN that folder (/proc/<pid>/cwd by device and inode: src/hub-mark.js cwdWitness) once its DevTools port file
//      stands and still 1.5 s later, and the product's proof (recordProof) takes it as this folder's. Launched THROUGH THE DOOR
//      (scripts/cdp-page-target.mjs launchChrome + waitPortFile). The leg SAYS which Chrome it read: a launcher (a script, its first line
//      «#!») or a bare binary. ITS RED: today's wiring at the release — the OUTPUT FILE as the witness: on the vendor's launcher the browser's
//      output is a pipe the launcher made, never the file the spawner handed.
//   ①b THE SECOND ROAD (主开发 r11138 S5), the release-shaped scene on the same Chrome: the spawner's OLD wiring (its working folder the
//      profile's folder, its output the file). Its folder does not prove it; a DIRECT CHILD of it — the launcher's helper — holds THIS folder's
//      file for its output (src/hub-mark.js helperWitness) and the proof takes it (adopted, stamped); a COPY of the data folder does not;
//      with the helper ended (by its identity) it is not proven, said in a person's words. ITS RED: no second road. Read on the vendor's
//      package only: a bare binary has no launcher's helper (SKIP by name).
//   ② A DRIVER DAEMON's WITNESS: a real agent-browser daemon started under a launch config of the run's data folder carries that config's path
//      in its own environment (AGENT_BROWSER_CONFIG) — the census's own test (src/browser-orphans.js daemonMark, asked only of a process
//      whose argv[0] is the driver AND whose environment says AGENT_BROWSER_DAEMON=1); and ITS BROWSER CARRIES THE SAME (主开发 r11138 L3:
//      read on the real driver 0.38.2, box row 2949 — «the driver scrubs it» was not true): the proof of a record whose daemon is gone takes
//      the browser's own (recordProof, L2), pinned here on the real browser's environment. The line is red if the browser carries none.
// FENCES: every folder lies under this run's scratch root (its own home, runtime folder, temp and socket base — all three base inputs
// its own; the copy of its data folder too); its ids are minted at random; the run's own process table only (each pid it started, by pid
// + start: its /proc/<pid>/cwd and fd/1, /proc/<pid>/task/<pid>/children and each such child's fd/1, read by stat); the Chrome on PATH
// is read by its first bytes; what it started is ended by identity (B-1279, scripts/lib/keeper-record-ends.mjs; the launcher's helper by
// scripts/lib/ends-by-identity.mjs endId, its number and start read again). SKIP by name without the driver (scripts/scratch.mjs DRIVER)
// or with no Chrome of the attach road on PATH.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFile, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch, endRootedProcesses, DRIVER, CHROME_QUIET, CHROME_STORE } from './scratch.mjs';
import { createHeld, endHeld, holdSocketDaemons, verdict, driverEnv, nameRoad, ownEnvOf, childrenOf } from './lib/keeper-record-ends.mjs';
import { checker } from './lib/check.mjs';
import { launchChrome, waitPortFile } from './cdp-page-target.mjs';
import { idOf, endId } from './lib/ends-by-identity.mjs';

const require = createRequire(import.meta.url);
const Ff = require('../src/browser-facts.js');
const ATL = require('../src/server/browser-attach-launch.js');
const HM = require('../src/hub-mark.js');
const PI = require('../src/proc-identity.js');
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
const own = (pid, what) => { const id = Number.isInteger(pid) ? held.proc.idOf(pid) : null; if (id) { held.add(id, what, 'this run'); held.addTree(id, what, 'this run'); } return id; };   // 主开发 r11138: the tree by its IDENTITY (handed its number, addTree held none)
let judged = 0;   // the legs that formed and were judged (none ⇒ SKIP, never a green)
const ATT = path.join(DATA, 'browser-env', 'attach');
/** the Chrome on PATH, read by its own first bytes: a launcher (a script: «#!…») or a bare binary */
const shapeOf = (f) => { try { const real = fs.realpathSync(f), fd = fs.openSync(real, 'r'), b = Buffer.alloc(96); const n = fs.readSync(fd, b, 0, 96, 0); fs.closeSync(fd); const t = b.subarray(0, n).toString('latin1'); return { real, launcher: t.startsWith('#!'), head: t.startsWith('#!') ? t.split('\n')[0] : null }; } catch (e) { return { real: null, launcher: null, error: (e && e.code) || String(e) }; } };
const sameFile = (a, b) => { try { const x = fs.statSync(a), y = fs.statSync(b); return x.dev === y.dev && x.ino === y.ino; } catch { return null; } };
const link = (p) => { try { return fs.readlinkSync(p); } catch (e) { return `unreadable: ${e.code}`; } };
/** the facts the product's proof reads, from THIS run's own processes (the keeper's are read the same way, off its loop) */
const proofFacts = (dataDir, { same = null, held: hf, gone = [], cfgOf = () => null } = {}) => {
  const ce = path.join(dataDir, 'browser-env'); let real = ce; try { real = fs.realpathSync(ce); } catch { /* not there */ }
  return {
    procless: false,
    alive: (pid, starttime) => { if (gone.includes(pid)) return false; const v = PI.aliveIdentity({ pid, starttime }); return v === true ? true : v === false ? false : null; },
    configOf: cfgOf,
    configHere: (f) => { try { return fs.realpathSync(path.dirname(String(f))) === real; } catch { return null; } },
    cwdOf: (pid) => { try { return fs.readlinkSync(`/proc/${pid}/cwd`); } catch { return null; } },
    namesHere: (q) => { const t = String(q == null ? '' : q); return t.startsWith(ce + path.sep) || t.startsWith(real + path.sep); },
    sameCwd: () => same,
    ...(hf === undefined ? {} : { heldFile: () => hf }),
  };
};
const recOf = (id, pid) => { const st = PI.starttimeOf(pid); return { profileId: id, launch: 'attach', pid, starttime: st, browser: { pid, starttime: st } }; };

// ── ① THE ATTACH ROAD's WITNESS: its working folder (主开发 r11138) ──
const exe = ATL.chromeExecutable(BASE_ENV);
if (!exe) { const w = `① no Chrome of the attach road on PATH (${(BASE_ENV.PATH || '').slice(0, 200)}) — the attach witness is not read on this machine`; skips.push(w); console.log(`  · ${w}`); }
else {
  const shape = shapeOf(exe);
  console.log(`  · the Chrome on PATH: ${exe} → ${shape.real} — ${shape.launcher === true ? `A LAUNCHER (${shape.head})` : shape.launcher === false ? 'a bare binary' : `not read (${shape.error})`}`);
  const prof = path.join(ROOT, 'p-' + crypto.randomBytes(4).toString('hex')), id1 = path.basename(prof), logFile = path.join(ATT, id1 + '.log');
  fs.mkdirSync(prof, { recursive: true, mode: 0o700 });
  const argv = ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${prof}`, '--no-first-run', '--no-default-browser-check', ...CHROME_STORE, ...CHROME_QUIET, 'about:blank'];
  const fd = fs.openSync(logFile, 'w', 0o600);
  // the product spawner's wiring (spawnChrome, 主开发 r11138): detached, its working folder the data folder's attach folder (the log's own),
  // its standard output the file there (the door keeps standard error its own)
  const child = launchChrome(exe, argv, { env: { ...BASE_ENV, TMPDIR: TMP }, cwd: path.dirname(logFile), detached: true, stdio: ['ignore', fd, 'ignore'] });
  try { fs.closeSync(fd); } catch { /* the child keeps its copy */ }
  child.unref();
  own(child.pid, 'the attach witness\'s Chrome');
  let pf = null; try { pf = await waitPortFile(prof, { child }); } catch (e) { pf = { error: String((e && e.message) || e) }; }
  held.addTree(held.proc.idOf(child.pid), 'the attach witness\'s Chrome (its children, the launcher\'s helpers among them)', 'this run');
  const c1 = await HM.cwdWitness(child.pid, ATT), cwd1 = link(`/proc/${child.pid}/cwd`);
  await sleep(1500);
  const c2 = await HM.cwdWitness(child.pid, ATT), out1 = link(`/proc/${child.pid}/fd/1`), outSame = sameFile(`/proc/${child.pid}/fd/1`, logFile);
  const v1 = HM.recordProof(recOf(id1, child.pid), { myId: HM.mintHubId(), kind: 'mine', facts: proofFacts(DATA, { same: c2, held: false }) });
  console.log(`  · ① pid ${child.pid} · its port file ${pf && pf.port ? `port ${pf.port}` : JSON.stringify(pf).slice(0, 160)} · its working folder ${cwd1} (the attach folder by device and inode: ${c1}, 1.5 s later ${c2}) · its standard output ${out1} (the file: ${outSame}) · the proof: ${JSON.stringify(v1)}`);
  if (!(pf && pf.port)) ok(false, '① NOT FORMED: the Chrome wrote no DevTools port file through the door — the witness is not read', { pf, cwd1 });
  else {
    judged++;
    ok(c1 === true && c2 === true && v1.own === true && v1.stamp === true, `① THE ATTACH ROAD's WITNESS (主开发 r11138) on ${shape.launcher === true ? 'the vendor\'s LAUNCHER' : shape.launcher === false ? 'a BARE BINARY' : 'a Chrome not read'}: a real Chrome started with the product spawner's wiring RUNS IN its data folder's attach folder (device and inode) at its port file and 1.5 s later, and the product's proof takes it as this folder's`, { c1, c2, cwd1, v1 });
    if (shape.launcher === true) ok(outSame === false, `① RED (the release's witness, the OUTPUT FILE): on the vendor's launcher the browser's standard output is ${out1} — not the file the spawner handed it; that witness read «not proven» for every attach-road browser here`, { out1, logFile });
    else { const w = `① the output witness's red is read on a launcher only — this Chrome is ${shape.launcher === false ? 'a bare binary (it keeps the file the spawner hands)' : 'not read'}; its output ${out1}`; skips.push(w); console.log(`  · ${w}`); }
  }
  // ── ①b THE SECOND ROAD (主开发 r11138 S5): the release-shaped scene — the spawner's OLD wiring on the same Chrome ──
  if (shape.launcher !== true) { const w = `①b the second road is read on the vendor's launcher only — this Chrome is ${shape.launcher === false ? 'a bare binary: no launcher\'s helper' : 'not read'}`; skips.push(w); console.log(`  · ${w}`); }
  else {
    const profR = path.join(ROOT, 'r-' + crypto.randomBytes(4).toString('hex')), idR = path.basename(profR), logR = path.join(ATT, idR + '.log');
    fs.mkdirSync(profR, { recursive: true, mode: 0o700 });
    const argvR = ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profR}`, '--no-first-run', '--no-default-browser-check', ...CHROME_STORE, ...CHROME_QUIET, 'about:blank'];
    const fdR = fs.openSync(logR, 'w', 0o600);
    // THE RELEASE's spawner: its working folder the PROFILE's folder, its standard output the data folder's file
    const rel = launchChrome(exe, argvR, { env: { ...BASE_ENV, TMPDIR: TMP }, cwd: profR, detached: true, stdio: ['ignore', fdR, 'ignore'] });
    try { fs.closeSync(fdR); } catch { /* the child keeps its copy */ }
    rel.unref();
    own(rel.pid, 'the release-shaped Chrome (S5)');
    let pfR = null; try { pfR = await waitPortFile(profR, { child: rel }); } catch (e) { pfR = { error: String((e && e.message) || e) }; }
    held.addTree(held.proc.idOf(rel.pid), 'the release-shaped Chrome (its children, the launcher\'s helpers among them)', 'this run');
    const recR = recOf(idR, rel.pid);
    const cR = await HM.cwdWitness(rel.pid, ATT), hR = await HM.helperWitness(rel.pid, logR);
    const vR = HM.recordProof(recR, { myId: HM.mintHubId(), kind: 'mine', facts: proofFacts(DATA, { same: cR, held: hR }) });
    const vN = HM.recordProof(recR, { myId: HM.mintHubId(), kind: 'mine', facts: proofFacts(DATA, { same: cR }) });   // RED: no second road
    const COPY = path.join(ROOT, 'data-copy'); fs.cpSync(DATA, COPY, { recursive: true });
    const hC = await HM.helperWitness(rel.pid, path.join(COPY, 'browser-env', 'attach', idR + '.log'));
    const vC = HM.recordProof(recR, { myId: HM.mintHubId(), kind: 'copy', facts: proofFacts(COPY, { held: hC }) });
    let kids = []; try { kids = fs.readFileSync(`/proc/${rel.pid}/task/${rel.pid}/children`, 'utf8').trim().split(/\s+/).filter(Boolean).map(Number); } catch { kids = []; }
    // 主开发 r11155: each child's IDENTITY first (its number and start), then the fact of THAT identity's number (the file it holds, the identity
    // still the same after the read), then the end by that identity — a number given again between the two is never signalled
    const helpers = kids.map((k) => idOf(k)).filter(Boolean).filter((id) => sameFile(`/proc/${id.pid}/fd/1`, logR) === true && PI.aliveIdentity({ pid: id.pid, starttime: id.starttime }) === true);
    for (const id of helpers) endId(id, 'SIGKILL');
    for (let i = 0; i < 40 && helpers.some((id) => PI.aliveIdentity({ pid: id.pid, starttime: id.starttime }) === true && sameFile(`/proc/${id.pid}/fd/1`, logR) === true); i++) await sleep(50);
    const hG = await HM.helperWitness(rel.pid, logR), browserAlive = PI.aliveIdentity({ pid: rel.pid, starttime: recR.starttime }) === true;
    const vG = HM.recordProof(recR, { myId: HM.mintHubId(), kind: 'mine', facts: proofFacts(DATA, { same: cR, held: hG }) });
    console.log(`  · ①b pid ${rel.pid} · its port file ${pfR && pfR.port ? `port ${pfR.port}` : JSON.stringify(pfR).slice(0, 160)} · its working folder ${link(`/proc/${rel.pid}/cwd`)} (the attach folder: ${cR}) · its children ${JSON.stringify(kids)}, holding this folder's file: ${JSON.stringify(helpers.map((h) => h.pid))} · the second road ${hR} · a copy's ${hC} · the helper ended: ${hG} (the browser alive: ${browserAlive})`);
    if (!(pfR && pfR.port) || !helpers.length) ok(false, '①b NOT FORMED: the release-shaped Chrome wrote no port file through the door, or no child of it held the file — the second road is not read', { pfR, kids, helpers });
    else {
      judged++;
      ok(cR === false && hR === true && vR.own === true && vR.stamp === true, '①b THE SECOND ROAD (主开发 r11138 S2/S4) on the vendor\'s launcher: a browser started with the RELEASE\'s wiring (its working folder its profile\'s) is not proven by the folder; a DIRECT CHILD of it — the launcher\'s helper — holds THIS folder\'s file for its output (device and inode), and the product\'s proof takes it: adopted, stamped at that hand', { cR, hR, vR });
      ok(!vN.own && vN.whose === 'unproven', 'RED (no second road — the table\'s «not proven» for the original): the same browser a release left running reads «not proven»; a person would End it by hand after the update', vN);
      ok(hC === false && !vC.own && vC.whose === 'unproven', '①b S5 A COPY of the data folder does not prove it: the copy\'s file of that name is another inode — not proven (the row\'s own harm)', { hC, vC });
      ok(browserAlive && hG === false && !vG.own && vG.whose === 'unproven' && /started before this version/.test(String(vG.why)) && /End it here/.test(String(vG.why)), '①b S3 its helper GONE (ended by its identity), the browser alive: not proven — said in a person\'s words, with what to do', { hG, vG });
    }
  }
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
    judged++;
    const kp = (chromeEnv.find((x) => x.cfg === cfg) || {}).pid || null;
    ok(kp !== null, '② ITS BROWSER CARRIES THE SAME (主开发 r11138 L3, read on the real driver): the browser under the daemon carries its daemon\'s launch config in its own environment — what the proof of a record whose daemon is gone stands on (L2); red if it carries none', chromeEnv);
    // THE PRODUCT WITH IT: a record whose daemon is GONE (its daemon's facts withheld, as at a start after it ended) — judged by its browser's own
    const vL = kp ? HM.recordProof({ profileId: 'bp-box', pid: dpid, starttime: PI.starttimeOf(dpid), browser: { pid: kp, starttime: PI.starttimeOf(kp) } }, { myId: HM.mintHubId(), kind: 'mine', facts: proofFacts(DATA, { gone: [dpid], cfgOf: (pid) => (pid === dpid ? null : ((chromeEnv.find((x) => x.pid === pid) || {}).cfg ?? null)) }) }) : null;
    console.log(`  · ② L2 the proof of a record whose daemon is gone, by its browser ${kp}: ${JSON.stringify(vL)}`);
    ok(!!vL && vL.own === true && vL.stamp === true, '② L2 THE PRODUCT WITH IT: a record whose daemon is gone is judged by its browser\'s own environment by the same rule — this folder\'s config: proven, stamped (src/hub-mark.js recordProof)', vL);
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
if (!judged) { console.log('\nSKIP: no witness could be read here — no leg ran on this machine'); process.exit(0); }   // never a green when nothing was judged
report();
