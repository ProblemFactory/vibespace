#!/usr/bin/env node
// THE PORT GAP in the suites' one hub boot (scripts/hub-boot.mjs startHub — 主开发 r7330 / r7331, lane bl-tests-a; the class of
// record line 2859; the hosted proofs of 2.369.427 and 2.369.428 read test-channel-threads-ui crash on it). A caller takes its port by
// binding 0 and closing it; the hub binds it seconds later; in that gap any other process can take it — the hub then ends on its own
// naming «address in use», while the other answers on the port. Three legs over stand-in hubs (a few lines of server.js in a minted
// root; no server, no checkout), each with its red — a copy of hub-boot.mjs with ONE named edit (scripts/mutant-copy.mjs):
//  ① READY IS THE HUB's OWN LINE: a decoy of this suite answers on the port while the stand-in hub never says its listening line —
//     NOT ready, named. RED (the release's ready: any answer on the port) — «ready» on the stranger's word.
//  ② A TAKEN PORT IS BOOTED AGAIN, ON THE SAME PORT: a holder of this suite takes the port before the start; the stand-in hub ends on
//     its own with Node's own «listen EADDRINUSE: address already in use» (the real hub's road: server.js prints it and exits 1); the
//     holder lets go at that end (a fact, never a clock); the boot starts the hub again on the same port, said with the seconds waited
//     — READY after one re-boot, and the hub that answers is the new one. RED (no re-boot): NOT ready.
//  ③ NEVER A HANG, NEVER A SILENT PASS: a holder that never lets go — NOT ready at the wait's bound, named; no re-boot left — NOT
//     ready, named.
//  ④ THE LOOPBACK BY DEFAULT (B-5139, 主开发 r8533, lane bl-ci): a stand-in hub booted through the door with an env that names no
//     host answers on the loopback and REFUSES a connect on each of the machine's own non-loopback IPv4 addresses (read at run
//     time, never printed; a machine with none: NOT FORMED, said). RED (the door's default removed): the same stand-in listens on
//     every interface — each of those connects is answered.
//  ⑤ ONE READING OF THE HUB'S LOG FOR ITS TWO LINES (主开发 r10069): a hub that refuses its socket folder says so, and then its listening
//     line. Both come behind the first reading of a look: NOT ready, the refusal named. RED (each question reads the log for itself): ready.
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { freePort } from './scratch.mjs';   // THE ORDER (r1857): scratch.mjs is the first import after node's own
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import * as HB from './hub-boot.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HB_SRC = fs.readFileSync(path.join(REPO, 'scripts/hub-boot.mjs'), 'utf8');
const { ok, report } = checker();

// the stand-in hubs, each alive until its root goes: SAYS listens on PORT / HOST and says the real hub's own listening line (a taken
// port ends it by Node's own uncaught «listen EADDRINUSE: address already in use», as the real hub's uncaughtException prints and
// exits 1); MUTE never listens and never says its line
const ALIVE = "setInterval(() => { if (!require('fs').existsSync(process.env.HB_ROOT)) process.exit(0); }, 200);";
const SAYS = `'use strict'; ${ALIVE}
require('http').createServer((q, s) => s.end('{}')).listen(Number(process.env.PORT), process.env.HOST || '0.0.0.0', () => console.log('  VibeSpace vstand-in running at http://localhost:' + process.env.PORT));
`;
const MUTE = `'use strict'; ${ALIVE}\n`;
const REFUSES = SAYS.replace(ALIVE, `${ALIVE} console.log('[browser] VIBESPACE_BROWSER_SOCKET_BASE is not used — a folder that this stand-in refuses');`);
// freePort is scratch.mjs's — 主开发 r13959: the helper's pick (scratch.mjs: the band, claimed for this process's life)
/** a holder of this suite on `port`, bound as the hub binds (0.0.0.0): it refuses every connection it gets */
const holdPort = (port) => new Promise((res, rej) => { const s = net.createServer((c) => c.destroy()); s.once('error', rej); s.listen({ port, host: '0.0.0.0', exclusive: true }, () => res(s)); });
const plantRoot = (H, name, body) => { const root = H.mintRoot(name); for (const d of ['t', 'home']) fs.mkdirSync(path.join(root, d), { recursive: true }); fs.writeFileSync(path.join(root, 't', 'server.js'), body); return root; };
const envFor = (root) => ({ PATH: process.env.PATH, HOME: path.join(root, 'home'), VIBESPACE_VNC_DISPLAY: 'stand-in', VIBESPACE_VNC_PORT: 'stand-in', HB_ROOT: root });
const startIn = (H, root, port, extra = {}) => H.startHub({ root, tree: path.join(root, 't'), port, env: envFor(root), ...extra });
const answerOf = (port) => fetch(`http://127.0.0.1:${port}/api/home`).then((x) => x.status).catch(() => null);

const M = mutantCopies('hbport', REPO);
const patch = (a, b) => { if (!HB_SRC.includes(a)) throw new Error('control patch no longer applies: ' + a.slice(0, 80)); return HB_SRC.replace(a, b); };
const mutant = async (tag, src) => import(pathToFileURL(M.write('scripts/hub-boot.mjs', src, tag, { esm: true })).href);

console.log("① READY is the hub's own listening line, never any answer on the port");
{
  const port = await freePort();
  const decoy = await new Promise((res) => { const s = http.createServer((q, r) => r.end('{}')); s.listen(port, '127.0.0.1', () => res(s)); });
  const root = plantRoot(HB, 'hbport-mute', MUTE);
  const hub = startIn(HB, root, port);
  const t0 = Date.now(), r = await hub.ready({ ms: 700 }), ms = Date.now() - t0, ans = await answerOf(port);
  ok(r === false && ans === 200 && /no listening line of its own/.test(String(hub.notReady)), `① a stranger answers on the port (${ans}) while the hub has not said its line: NOT READY, named — «${String(hub.notReady).slice(0, 110)}» (${ms} ms)`, { r, notReady: hub.notReady });
  const REL = await mutant('ready-any-answer', patch('if (up) { try { await fetch(hub.url(p)); return true; } catch { /* its line said, its answer not yet */ } }', 'try { await fetch(hub.url(p)); return true; } catch { /* the release: any answer */ }'));
  const root2 = plantRoot(REL, 'hbport-mute-red', MUTE);
  const hub2 = startIn(REL, root2, port);
  ok((await hub2.ready({ ms: 700 })) === true, "① RED (the release's ready: any answer on the port) — «ready» on the stranger's word, the hub never having said its line");
  hub.stop(); hub2.stop(); HB.endRooted(root); REL.endRooted(root2); decoy.close();
}

console.log('② a port taken in the gap: the hub that ends on its own naming «address in use» is booted again, on the SAME port');
{
  const port = await freePort(), holder = await holdPort(port);
  const root = plantRoot(HB, 'hbport-taken', SAYS);
  const hub = startIn(HB, root, port), firstPid = hub.pid;
  hub.child.once('exit', () => holder.close());   // the taker lets go at the first hub's own end — a fact, never a clock
  const r = await hub.ready({ ms: 20000 }), log = hub.log();
  const said = log.split('\n').find((l) => /^\[hub-boot\] .*booting it again on the same port \(re-boot 1 of 3\)$/.test(l)) || '';
  ok(r === true && hub.reboots === 1 && hub.pid !== firstPid && /listen EADDRINUSE: address already in use/.test(log) && /the taker let go after \d+\.\d s/.test(said),
    `② READY on the same port after ONE re-boot: the first hub ended with Node's own «address already in use», and the boot said «${said.slice(0, 170)}»`, { r, reboots: hub.reboots, notReady: hub.notReady });
  ok((await answerOf(port)) === 200 && hub.port === port, `② …and the hub that answers on port ${port} is the one booted again (pid ${hub.pid}, the first ${firstPid})`);
  hub.stop(); HB.endRooted(root);
  const port2 = await freePort(), holder2 = await holdPort(port2);
  const REL = await mutant('no-reboot', patch('    if (!PORT_TAKEN.test(childLog())) return false;\n', '    return false;   // the release: no re-boot\n'));
  const root2 = plantRoot(REL, 'hbport-taken-red', SAYS);
  const hub2 = startIn(REL, root2, port2);
  hub2.child.once('exit', () => holder2.close());
  const r2 = await hub2.ready({ ms: 20000 });
  ok(r2 === false && /address already in use/.test(hub2.log()) && /ended before it was ready/.test(String(hub2.notReady)), "② RED (the release's boot: no re-boot) — the hub that met a taken port stays ended: NOT READY", { r2, notReady: hub2.notReady });
  REL.endRooted(root2);
}

console.log('③ never a hang, never a silent pass');
{
  const port = await freePort(), holder = await holdPort(port);
  const root = plantRoot(HB, 'hbport-held', SAYS);
  const hub = startIn(HB, root, port, { takenWaitMs: 500 });
  const t0 = Date.now(), r = await hub.ready({ ms: 20000 }), ms = Date.now() - t0;
  ok(r === false && /held the port past/.test(String(hub.notReady)), `③ a taker that never lets go: NOT READY at the wait's bound (500 ms), named — the ready came back with a reason, never a hang — «${String(hub.notReady).slice(0, 130)}» (${ms} ms)`, { r, notReady: hub.notReady });
  holder.close(); HB.endRooted(root);
  const port2 = await freePort(), holder2 = await holdPort(port2);
  const root2 = plantRoot(HB, 'hbport-spent', SAYS);
  const hub2 = startIn(HB, root2, port2, { takenTries: 0 });
  hub2.child.once('exit', () => holder2.close());
  const r2 = await hub2.ready({ ms: 20000 });
  ok(r2 === false && /re-boots spent/.test(String(hub2.notReady)), `③ no re-boot left: NOT READY, named — «${String(hub2.notReady).slice(0, 130)}»`, { r2, notReady: hub2.notReady });
  HB.endRooted(root2);
}

console.log('④ THE LOOPBACK BY DEFAULT (B-5139): a hub booted through the door listens on the loopback unless its env names a host');
{
  // the machine's own non-loopback IPv4 addresses, read at run time — NEVER printed (only their count): the stand-in binds as server.js
  // does (`process.env.HOST || '0.0.0.0'`), and IPv4's every-interface bind is what the default replaces
  const outer = Object.values(os.networkInterfaces()).flat().filter((a) => a && !a.internal && (a.family === 'IPv4' || a.family === 4)).map((a) => a.address);
  const reach = (host, port) => new Promise((res) => { const c = net.connect({ host, port }); const done = (v) => { c.destroy(); res(v); }; c.once('connect', () => done('open')); c.once('error', (e) => done(e.code || 'error')); c.setTimeout(1500, () => done('no answer')); });
  ok(fs.readFileSync(path.join(REPO, 'server.js'), 'utf8').includes("const HOST = process.env.HOST || '0.0.0.0';"), '④ the stand-in binds as server.js does: its HOST line is the product\'s own (`process.env.HOST || \'0.0.0.0\'`), pinned');
  if (!outer.length) console.log("  ④ NOT FORMED: this machine has no non-loopback IPv4 address — the door's default is not judged here");
  else {
    const port = await freePort(), root = plantRoot(HB, 'hbport-loop', SAYS), hub = startIn(HB, root, port);
    const r = await hub.ready({ ms: 5000 }), lo = await reach('127.0.0.1', port), out = await Promise.all(outer.map((a) => reach(a, port)));
    ok(r === true && lo === 'open' && out.every((x) => x === 'ECONNREFUSED'), `④ a stand-in hub booted through the door (its env names no host) answers on the loopback (${lo}) and REFUSES a connect on each of the machine's own ${outer.length} non-loopback address(es) (${out.join(', ')})`);
    hub.stop(); HB.endRooted(root);
    const NODEF = await mutant('no-loopback-default', patch('HOST: hubEnv.HOST || HUB_HOST, ', ''));
    const port2 = await freePort(), root2 = plantRoot(NODEF, 'hbport-loop-red', SAYS), hub2 = startIn(NODEF, root2, port2);
    const r2 = await hub2.ready({ ms: 5000 }), out2 = await Promise.all(outer.map((a) => reach(a, port2)));
    ok(r2 === true && out2.every((x) => x === 'open'), `④ RED (the door's loopback default removed): the same stand-in listens on every interface — a connect on each of the machine's own ${outer.length} non-loopback address(es) is ANSWERED (${out2.join(', ')})`);
    hub2.stop(); NODEF.endRooted(root2);
  }
}

console.log("⑤ one reading of the hub's log for its two lines");
{
  // a copy whose first reading waits until both lines are written and answers with the log of before them: what a slow machine does by itself
  const LOG = "  const childLog = () => { try { const b = fs.readFileSync(logFile); return b.subarray(Math.min(childFrom, b.length)).toString('utf8'); } catch { return ''; } };\n";
  const LATE = LOG.replace('childLog = ', 'logNow = ') + '  let early = true; const childLog = () => { if (!early) return logNow(); early = false; for (let i = 0; i < 1000 && !ownLine(port).test(logNow()); i++) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 10); return \'\'; };\n';
  const late = (src) => { if (src.split(LOG).length !== 2) throw new Error('control patch no longer applies: the reading of the log'); return src.replace(LOG, () => LATE); };
  const two = patch('const text = childLog(), up = own.test(text), refusedLine = up ? socketBaseRefusedLine(text) : null;', 'const refusedLine = own.test(childLog()) ? socketBaseRefusedLine(childLog()) : null, up = own.test(childLog());');
  const look = async (tag, src) => { const H = await mutant(tag, late(src)), root = plantRoot(H, `hbport-${tag}`, REFUSES), hub = startIn(H, root, await freePort()), r = await hub.ready({ ms: 15000 }), says = String(hub.notReady), line = H.socketBaseRefusedLine(hub.log()) !== null; hub.stop(); H.endRooted(root); return { r, says: says.slice(0, 260), line }; };
  const one = await look('late', HB_SRC), red = await look('late-red', two);
  ok(one.r === false && one.line && /REFUSED the socket folder it was handed/.test(one.says), '⑤ both lines come behind the first reading of a look: NOT READY, and the refusal is named', one);
  ok(red.r === true && red.line, '⑤ RED (each question reads the log for itself): the refusal is written between the two, and the hub is READY', red);
}

report();
