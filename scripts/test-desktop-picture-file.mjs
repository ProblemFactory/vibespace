#!/usr/bin/env node
// scripts/test-desktop-picture-file.mjs — THE PICTURE OF A DESKTOP APP LISTENS AT A FILE OF ITS OWN (src/desktop-serve.js rule 3; the
// folders: src/sock-path.js pictureRungs, its table in test-sock-path). The REAL machine keeper and the REAL bridge over small programs that
// listen where they are told (scripts/lib/picture-file-world.mjs) — no X, no xpra (those: test-desktop-display). A picture that moves onto
// its file under a running app: test-desktop-picture-move.
//   ① an app opened by the hub: its picture at a file (0700 folder), no port held by any of its processes; the view names no path;
//     a Stop takes the file along, and only a file of the app's own name in that folder
//   ② an app opened over the op: a hub that says it reaches files gets one; one that says nothing gets a port, its relaunch too
//   ③ no folder, a server that never listens, a file held by another process, a server that breaks, one that opens a port of its own beside
//     the file: failed by name, and never a port instead. ③b a table of the kernel that cannot be read is said; a program is asked for the switches it knows
//   ④ the next life of the hub adopts a file and a port side by side; a port an older hub asked for and a server that IS the display stay as
//     they are, and nobody is told to open an app again where that would not help; an old server that a move left standing is ended
//   ⑤ the bridge dials the file, both kinds; a viewer that waited while the picture moved is led to where it is now
//   ⑥ the shared Desktop (src/vnc.js): the one this hub starts listens at a file and is found there again by its next life, with its own
//     display, whatever a record says; a folder others may enter is asked nothing; a server that somebody else runs on the configured port
//     is adopted there as ever; one of ours from before says so; one whose file is gone is not ended for the next
//   ⑦ a paired machine's picture: this hub's own ends that an earlier run left are swept, nobody else's; no folder HERE is not «the machine is
//     unreachable»; a hub that gave up while the app was looked for gets no socket
// Run: node scripts/test-desktop-picture-file.mjs
import { deadPort } from './scratch.mjs';
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import { createRequire } from 'node:module';
import { mutantCopies } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { idOf } from './lib/ends-by-identity.mjs';
import { listensOf } from './lib/listens-of.mjs';
import { REPO, D, DS, M, ok, sleep, until, root, src, editAnchor, SERVER, born, keep, FAKE, asked, scene, serve, display, IS, BESIDE, log, said, install, world, settled, recOf, dies, pidsOf, folder, planted, op, older, endKnown, over } from './lib/picture-file-world.mjs';
const require = createRequire(import.meta.url);
const PA = require('../src/sock-path.js');
const WebSocket = require('ws');
const MUT = mutantCopies('picfile', REPO);

try {
  console.log('① an app opened by the hub');
  const a = world(IS);
  const A = await settled(a, (await a.launch({ appId: 'app' })).id), ra = recOf(a, A.id);
  ok(A.state === 'ready' && ra.sock === path.join(folder, `${A.id}.sock`) && ra.port === null && asked.ports === 0, 'ready with its picture at a file of its own name; no port was looked for', { state: A.state, err: A.lastError, sock: ra.sock, port: ra.port });
  ok((fs.statSync(folder).mode & 0o777) === 0o700 && fs.statSync(ra.sock).isSocket(), 'the folder is the user\'s alone (0700)');
  const la = listensOf(pidsOf(ra));
  ok(la.tcp.length === 0 && la.unix.length === 1 && la.unix[0] === ra.sock, 'none of its processes listens on a port; one listens at that file', la);
  ok(a.pictureAt(A.id) === ra.sock && a.pictureAt('da-nobody') === null && a.pictureAt('__proto__') === null && a.pictureAt({ id: A.id }) === null, 'the agent\'s own question «where is the picture of this app» is answered for an app of this record alone');
  ok(A.sock === true && !JSON.stringify(A).includes(ra.sock) && !JSON.stringify(a.listApps()).includes(ra.sock), 'the view says there is a file and never which');
  ok(JSON.stringify(a.streamTarget(A.id)) === JSON.stringify({ kind: 'rfb', sock: ra.sock, backend: 'vnc-display' }), 'the bridge\'s target names the file and no port', a.streamTarget(A.id));
  const fileA = ra.sock, other = path.join(folder, 'da-another.sock'), outside = path.join(root, `${A.id}.sock`);
  fs.writeFileSync(other, ''); fs.writeFileSync(outside, '');
  await a.stop(A.id, { why: 'user' });
  ok(a.get(A.id).state === 'exited' && !fs.existsSync(fileA) && fs.existsSync(other), 'a Stop takes its file along and leaves the one beside it');
  const wrongPath = async (mod) => { const w = world(IS, {}, mod); const r = await settled(w, (await w.launch({ appId: 'app' })).id); const real = recOf(w, r.id).sock; const away = path.join(root, `x-${r.id}.sock`); fs.writeFileSync(away, 'a person\'s'); recOf(w, r.id).sock = away; await w.stop(r.id, { why: 'user' }); fs.rmSync(real, { force: true }); return fs.existsSync(away); };
  ok(await wrongPath(DS) === true, 'a record that names a file elsewhere: that file is not touched');
  const loose = MUT.load('src/desktop-serve.js', editAnchor(src('src/desktop-serve.js'), 'if (PA.isPictureFile(rec.sock, rec.id)) { try', 'if (true) { try', 'src/desktop-serve.js'), 'anyfile');
  ok(await wrongPath(loose) === false, 'CONTROL: without that question the file a record names is removed, whatever it is');

  console.log('② an app opened over the op');
  const b = world(IS);
  const bf = await op(b, { picture: 'file' });
  ok(bf.state === 'ready' && !!bf.sock && bf.port === null && bf.picturePort === undefined, 'a hub that says it reaches files: a file', { sock: bf.sock, port: bf.port });
  const n0 = asked.ports, bp = await op(b, {});
  ok(bp.state === 'ready' && !bp.sock && bp.port > 0 && asked.ports === n0 + 1 && listensOf(pidsOf(bp)).tcp.length === 1 && b.streamTarget(bp.id).port === bp.port, 'a hub that says nothing can only dial a port: it gets one, as ever', { sock: bp.sock, port: bp.port });
  const rl = await DS.runDesktopServeOp(b, 'relaunch', { id: bp.id, body: { scale: 1 } }), next = rl.ok ? recOf(b, (await settled(b, rl.app.id)).id) : {};
  ok(rl.ok === true && next.id !== bp.id && next.state === 'ready' && !next.sock && next.port > 0, 'its relaunch gets a port as well: that hub still reaches the app', { rl: rl.error || rl.code, sock: next.sock, port: next.port });
  const deaf = MUT.load('src/desktop-serve.js', editAnchor(src('src/desktop-serve.js'), "      if (p.picture !== 'file') opts.picturePort = true;", '', 'src/desktop-serve.js'), 'deaf');
  const c = world(IS, {}, deaf), cr = await deaf.runDesktopServeOp(c, 'launch', { body: { appId: 'app' } }), cp = recOf(c, (await settled(c, cr.app.id)).id);
  ok(!!cp.sock && !cp.port, 'CONTROL: a keeper that does not listen for the word hands the older hub a file it cannot reach', { sock: !!cp.sock, port: cp.port });

  console.log('③ failed by name, never a port instead');
  const n1 = asked.ports;
  scene.how = { noFolder: planted };
  const e = world(BESIDE), E = await settled(e, (await e.launch({ appId: 'app' })).id);
  ok(E.state === 'failed' && verdictOf(/^no folder for the app's picture could be used — .*not a directory.*then open the app again$/.test(E.lastError || '')) && Object.values(E.pids).every((p) => !p), 'no folder that holds: nothing was started, and the reason says which folder and what to do', { err: E.lastError, pids: E.pids });
  scene.how = { at: 'nowhere', deadline: 500 };
  const F = await settled(e, (await e.launch({ appId: 'app' })).id);
  ok(F.state === 'failed' && verdictOf(/^picture server did not answer on \/.*\.sock within \d+ ms — .*update it, then open the app again$/.test(F.lastError || '')) && await until(() => Object.values(F.pids).filter(Boolean).every((p) => !D.pidAlive(p))) === true, 'a picture server that never listens there: the reason says so, and nothing of the app is left', { err: F.lastError });
  scene.how = {};
  const stranger = net.createServer((s) => { s.on('error', () => { }); s.end('RFB 003.008\n'); });
  const held = { ...display, RECIPES: Object.freeze({ 'is-display': async (ctx) => { await new Promise((r) => stranger.listen(ctx.sock, r)); scene.how = { at: 'nowhere' }; const c1 = await serve(ctx, { sock: ctx.sock }); scene.how = {}; ctx.onPart('x', c1, { display: FAKE, sock: ctx.sock, alsoServer: true }); return { display: FAKE, sock: ctx.sock, port: null, shared: false, wm: false }; } }) };
  const g = world(IS, { display: held }), G = await settled(g, (await g.launch({ appId: 'app' })).id);
  ok(G.state === 'failed' && verdictOf(/answered an RFB banner but the socket is not held by the picture server .* its file was taken by another process/.test(G.lastError || '')), 'another process listens at the file: never shown as this app\'s picture', { err: G.lastError });
  await new Promise((r) => stranger.close(r));
  scene.how = { breaks: true };
  const h = world(IS), Hb = await settled(h, (await h.launch({ appId: 'app' })).id);
  const unsaid = MUT.load('src/desktop-serve.js', editAnchor(src('src/desktop-serve.js'), 'sock = rec.sock = pf.path;', 'sock = pf.path;', 'src/desktop-serve.js'), 'unsaid');
  const hx = world(IS, {}, unsaid), Hx = await settled(hx, (await hx.launch({ appId: 'app' })).id); scene.how = {};
  ok(Hb.state === 'failed' && (await until(() => !fs.existsSync(path.join(folder, `${Hb.id}.sock`)), 3000)) === true, 'a server that breaks before anything of it is known leaves no file behind', { err: Hb.lastError });
  await sleep(300);
  ok(Hx.state === 'failed' && fs.existsSync(path.join(folder, `${Hx.id}.sock`)), 'CONTROL: with the file not on the record before the start, it stays');
  scene.how = { also: true };
  const Q = await settled(e, (await e.launch({ appId: 'app' })).id);
  ok(Q.state === 'failed' && verdictOf(/^the picture server also opened a network port \(\d+\), which nothing here may — a setting of its own may ask for it \(a bind line in xpra's configuration\): take that out, or update it, then open the app again$/.test(Q.lastError || '')) && await until(() => Object.values(Q.pids).filter(Boolean).every((p) => !D.pidAlive(p)) && !fs.existsSync(path.join(folder, `${Q.id}.sock`))) === true, 'a picture server that listens at its file AND on a port nobody asked for: never shown, the reason names the port, nothing of it is left', { err: Q.lastError });
  const believes = MUT.load('src/desktop-serve.js', editAnchor(src('src/desktop-serve.js'), 'if (ports.length) { await failed(display.openPortWords(ports)); return; }', '', 'src/desktop-serve.js'), 'believes');
  const qx = world(BESIDE, {}, believes), Qx = await settled(qx, (await qx.launch({ appId: 'app' })).id); scene.how = {};
  ok(Qx.state === 'ready' && listensOf(pidsOf(recOf(qx, Qx.id))).tcp.length === 1, 'CONTROL: a keeper that does not ask the kernel shows it as ready, the port open', { state: Qx.state });
  await qx.stop(Qx.id, { why: 'user' });
  ok(asked.ports === n1, 'in none of the five was a port looked for');
  scene.how = { also: true };
  const Qp = await settled(e, (await e.launch({ appId: 'app' }, { picturePort: true })).id); scene.how = {};
  ok(Qp.state === 'failed' && verdictOf(/^the picture server also opened a network port \(\d+\)/.test(Qp.lastError || '')) && !Qp.lastError.includes(`(${recOf(e, Qp.id).port})`), '…and so on the road of an older hub: the port it was given is its own, a second one is not', { err: Qp.lastError });

  console.log('③b what cannot be told is not taken for «no»');
  const readFile = fs.promises.readFile;
  const tableGives = async (code) => {
    fs.promises.readFile = (f, ...a) => (f === '/proc/net/tcp6' ? Promise.reject(Object.assign(new Error('planted'), { code })) : readFile.call(fs.promises, f, ...a));
    try { const r = await settled(e, (await e.launch({ appId: 'app' })).id), state = r.state; await e.stop(r.id, { why: 'user' }); return { state, lines: said.filter((l) => l.includes(`${r.id}: which network ports the picture server listens on is not known in full`)) }; } finally { fs.promises.readFile = readFile; }
  };
  const full = await tableGives('EMFILE'), noV6 = await tableGives('ENOENT');
  ok(full.state === 'ready' && full.lines.length === 1 && full.lines[0].endsWith('not read: /proc/net/tcp6 (EMFILE)'), 'one of the kernel\'s tables cannot be read: the start goes on, and one line of the journal says what is not known', full);
  ok(noV6.state === 'ready' && noV6.lines.length === 0, 'a kernel without IPv6 has no such table: that is an answer, and nothing is said', noV6);
  // the picture server beside a display, as a program: it writes down each call, and its help ends with its library's switches
  const prog = (name, help) => { const p = path.join(root, `prog-${name}`); fs.writeFileSync(p, `#!/bin/sh\necho "$*" >> '${p}.calls'\nif [ "$1" = -help ]; then printf '%s' '${help}'; exit 1; fi\n`, { mode: 0o755 }); return p; };
  const V4 = '-rfbport port          TCP port for RFB protocol\n', V6 = '-rfbportv6 port        TCP6 port for RFB protocol\n';
  const startsOf = async (mod, p) => { for (const n of [1, 2]) { await mod.startX11vnc({ binPath: p, display: FAKE, authFile: '/a', sock: '/none', env: { PATH: '/usr/bin:/bin' } }); await until(() => fs.readFileSync(`${p}.calls`, 'utf8').split('\n').length === n + 2); } const calls = fs.readFileSync(`${p}.calls`, 'utf8').trim().split('\n'); return { asked: calls.filter((l) => l === '-help').length, starts: calls.filter((l) => l !== '-help').map((l) => / -rfbport 0 /.test(l) && / -unixsock \/none /.test(l) && (/ -rfbportv6 0 /.test(l) ? 'with' : l.includes('v6') ? 'odd' : 'without')) }; };
  const usual = await startsOf(D, prog('usual', `help\n\n${V4}${V6}-rfbwait time`)), bare = await startsOf(D, prog('bare', `help\n\n${V4}-rfbwait time`)), silent = await startsOf(D, prog('silent', ''));
  ok(usual.asked === 1 && usual.starts.join() === 'with,with' && silent.asked === 1 && silent.starts.join() === 'with,with', 'a library that knows the second port\'s switch gets it, one that says nothing too; each program is asked once', { usual, silent });
  ok(bare.asked === 1 && bare.starts.join() === 'without,without', 'a library built without IPv6 does not know the word and would end on it: it is started without', bare);
  const unasked = MUT.load('src/desktop-display.js', editAnchor(src('src/desktop-display.js'), 'await takesPortV6(bin, withoutWayland(env)) ?', 'true ?', 'src/desktop-display.js'), 'unasked');
  const ux = prog('bare-again', `help\n\n${V4}-rfbwait time`); await unasked.startX11vnc({ binPath: ux, display: FAKE, authFile: '/a', sock: '/none', env: { PATH: '/usr/bin:/bin' } });
  ok(gateOf(await until(() => fs.existsSync(`${ux}.calls`))) && / -rfbportv6 0 /.test(fs.readFileSync(`${ux}.calls`, 'utf8')), 'CONTROL: a start that does not ask hands that program the word it ends on');

  console.log('④ the next life of the hub');
  dies(b);
  const b2 = install(DS, b.dataDir, IS); await b2.adoptAll();
  const af = b2.get(bf.id), live = recOf(b2, next.id);
  ok(af.state === 'ready' && !!af.adoptedAt && recOf(b2, bf.id).sock === bf.sock && live.state === 'ready' && live.port > 0 && !!live.adoptedAt, 'the one at a file and the one on a port are both adopted, each where it listens', { file: af.state, err: af.lastError, port: live.state, perr: live.lastError });
  for (const id of [bf.id, live.id]) await b2.stop(id, { why: 'user' });
  ok(!fs.existsSync(bf.sock), 'a Stop in this life takes the file along too');

  const m8 = await older({ backends: IS, before: () => { scene.how = { noFolder: planted }; } }); await until(() => m8.rec().pictureStays); scene.how = {};
  ok(m8.rec().state === 'ready' && m8.n.get(m8.id).pictureOnPort === undefined, 'a server that IS the display, where no folder holds: the app runs on, and nobody is told to open it again', { state: m8.rec().state });
  await m8.n.stop(m8.id, { why: 'user' });
  const m3 = await older({ asked: true }), m4 = await older({ backends: IS }); await sleep(300);
  ok(m3.rec().port === m3.was.port && !m3.rec().sock && D.pidAlive(m3.was.server) && m4.rec().port === m4.was.port && !m4.rec().sock && D.pidAlive(m4.was.server), 'a port an older hub asked for stays its port (that hub can dial nothing else), and a server that IS the display stays as it is');
  ok(m3.n.get(m3.id).pictureOnPort === true && m4.n.get(m4.id).pictureOnPort === true, 'the view of both says that opened again they would have a file');
  for (const w of [m3, m4]) await w.n.stop(w.id, { why: 'user' });
  // an old server that a hub left standing (it ended between the record's landing and the server's end; or a Stop that the app refused)
  const leftOver = async (mod) => {
    const m = await older({ mod }); await until(() => m.rec().sock && !m.rec().former);
    const old = keep(await D.spawnDetached(process.execPath, [SERVER, String(await D.freePort())], { env: { PATH: '/usr/bin:/bin' }, name: 'former' }).spawned);
    m.rec().former = { pid: old.pid, start: D.procStart(old.pid) }; await m.n.tick();
    const bound = mod === DS ? 5000 : 500, r = { gone: !!(await until(() => !D.pidAlive(old.pid), bound)), named: !(await until(() => !m.rec().former, bound)), sock: D.listenerHeldBy(m.rec().sock, [m.rec().pids.server]) !== null };
    await m.n.stop(m.id, { why: 'user' }); return r;
  };
  const f1 = await leftOver(DS); ok(f1.gone && !f1.named && f1.sock, 'a former server that still stands is ended at the next look, and the record forgets it', f1);
  const forgets = MUT.load('src/desktop-serve.js', editAnchor(src('src/desktop-serve.js'), 'if (rec.former && !inflight.has(rec.id)) endFormer(rec)', 'if (false) endFormer(rec)', 'src/desktop-serve.js'), 'forgets');
  const f2 = await leftOver(forgets); ok(!f2.gone && f2.named, 'CONTROL: without that look it listens on for as long as the app runs', f2);

  console.log('⑤ the bridge');
  const S = require('../src/server/desktop-stream.js');
  const vfile = path.join(root, 'v.sock'), xfile = path.join(root, 'x.sock');
  const vsrv = net.createServer((s) => { s.on('error', () => { }); s.write('RFB 003.008\n'); }); await new Promise((r) => vsrv.listen(vfile, r));
  const xhttp = http.createServer(), xwss = new WebSocket.Server({ server: xhttp }), heard = []; xwss.on('connection', (w) => w.on('message', (d) => { heard.push(Buffer.from(d)); w.send(Buffer.from('P\x10\0\0\0\0\0\x05hello')); })); await new Promise((r) => xhttp.listen(xfile, r));
  const targets = { v: { kind: 'rfb', sock: vfile }, x: { kind: 'xpra', sock: xfile }, none: { kind: 'rfb' } };
  const br = S.create({ auth: { requestAuthed: () => true }, resolveTarget: (id) => targets[id] || null, log });
  const hub = http.createServer(); hub.on('upgrade', (q, s, h) => br.handleUpgrade(q, s, h, S.upgradeId(new URL(q.url, 'http://x').pathname))); await new Promise((r) => hub.listen(0, '127.0.0.1', r));
  const view = (id, first) => new Promise((r) => { const w = new WebSocket(`ws://127.0.0.1:${hub.address().port}${S.streamPath(id)}?viewer=p-${id}`, ['binary']); const t = setTimeout(() => { w.terminate(); r({ timeout: true }); }, 4000); const end = (v) => { clearTimeout(t); try { w.terminate(); } catch { } r(v); }; w.on('open', () => { if (first) w.send(first); }); w.on('message', (d) => end({ got: Buffer.from(d).toString('latin1') })); w.on('unexpected-response', (q, res) => end({ status: res.statusCode })); w.on('error', () => { }); });
  const vg = await view('v'); ok(vg.got === 'RFB 003.008\n', 'a VNC picture is relayed from its file', vg);
  const hello = Buffer.concat([Buffer.from([0x50, 0x10, 0, 0, 0, 0, 0, 7]), Buffer.from([0xc3, 0x85]), Buffer.from('hello')]);
  const xg = await view('x', hello); ok(gateOf(/hello/.test(xg.got || '')) && heard.length === 1, 'an xpra picture is relayed from its file, both ways', { xg, heard: heard.length });
  ok((await view('none')).status === 404, 'a target with neither a file nor a port is no such display (404)');
  // a viewer that waits (another device has the app) while the picture moves from its port to its file
  const waits = async (mod) => {
    let blocked = true, dialled = 0; const portSrv = net.createServer((s) => { dialled++; s.on('error', () => { }); s.end('OLD PLACE\n'); }); await new Promise((r) => portSrv.listen(0, '127.0.0.1', r));
    const place = { kind: 'rfb', port: portSrv.address().port }, seats = { state: () => (blocked ? 'blocked' : 'free'), join() { }, leave() { } };
    const b2 = mod.create({ auth: { requestAuthed: () => true }, resolveTarget: () => ({ ...place }), viewerSeats: seats, log }), h2 = http.createServer();
    h2.on('upgrade', (q, s, h) => b2.handleUpgrade(q, s, h, S.upgradeId(new URL(q.url, 'http://x').pathname))); await new Promise((r) => h2.listen(0, '127.0.0.1', r));
    const w = new WebSocket(`ws://127.0.0.1:${h2.address().port}${S.streamPath('w')}?viewer=p-w`, ['binary']), got = []; w.on('message', (d) => got.push(Buffer.from(d).toString('latin1'))); w.on('error', () => { });
    await new Promise((r) => w.on('open', r)); await sleep(150); const early = got.length;
    delete place.port; place.sock = vfile; blocked = false; b2.refresh('w'); await until(() => got.length, 3000);
    w.terminate(); h2.close(); h2.closeAllConnections?.(); await new Promise((r) => portSrv.close(r));
    return { early, got: got[0], dialled };
  };
  const w1 = await waits(S); ok(w1.early === 0 && w1.got === 'RFB 003.008\n' && w1.dialled === 0, 'a viewer that waited while the picture moved is led to the file, not to the port it had', w1);
  const ep = br.streamEndpointFor(targets.v); ok(ep.local === true && ep.at === vfile && br.streamEndpointFor({ kind: 'rfb', port: 5901 }).at === 5901, 'the endpoint is the file, or the port of a picture from before', ep);

  console.log('⑥ the shared Desktop');
  const { VncManager } = require('../src/vnc.js'), SS = require('../src/server/stream-sources.js');
  // an X server that is its own picture server: names its display on fd 3, then listens where `-rfbunixpath` says (or, as an older release started it, at `-rfbport`)
  const XVNC = path.join(root, 'xvnc');
  fs.writeFileSync(XVNC, `#!${process.execPath}\nconst net = require('net'), fs = require('fs'); const a = process.argv.slice(2), v = (f) => { const i = a.indexOf(f); return i < 0 ? null : a[i + 1]; };\nconst say = () => fs.writeSync(3, '4096\\n'); const s = net.createServer((c) => { c.on('error', () => { }); c.end('RFB 003.008\\n'); }); v('-rfbunixpath') ? s.listen(v('-rfbunixpath'), say) : s.listen(Number(v('-rfbport')), '127.0.0.1', say);\nprocess.on('SIGTERM', () => process.exit(0)); setInterval(() => { }, 1000);\n`, { mode: 0o755 });
  const dd = path.join(root, 'desk'); fs.mkdirSync(dd);
  const records = {}, store = { dirty: (f, o) => { records[f] = o.produce(); fs.writeFileSync(f, records[f]); } };
  const dport = await deadPort(), desk = (extra = {}) => { const m = new VncManager({ dataDir: dd, port: dport, display: ':4096', xvncBin: XVNC, xFilesRoot: root, storeWriter: store, tmpBase: root, stopOnShutdown: true, ...extra }); m._startSession = async () => null; return m; };
  const place = (m) => SS.create({ vnc: m, keeper: { noteInput() { }, get: () => null, streamTarget: () => null }, engine: { noteUserInput() { } } })[0].target();
  const d1 = desk(), s1 = await d1.ensureRunning(); if (d1._own) born.push(idOf(d1._own.pid));
  ok(s1.running === true && s1.port === null && PA.isPictureFile(d1.at(), d1._fileId) && listensOf([d1._own.pid]).tcp.length === 0 && listensOf([d1._own.pid]).unix[0] === d1.at() && JSON.stringify(place(d1)) === JSON.stringify({ kind: 'rfb', sock: d1.at() }), 'the Desktop this hub starts listens at its file and on no port; the bridge is told the file, the page neither', { s1, at: d1.at() });
  const d2 = desk(), at0 = d2.at(), s2 = await d2.ensureRunning();
  ok(at0 === d1.at() && s2.running === true && d2._own === null && d2.at() === d1.at() && d2.singletonFacts().sock === d1.at() && d2.singletonFacts().port === null, 'the next life of the hub knows the file from the record and adopts that Desktop', { at0, s2 });
  const vfileOf = () => JSON.parse(fs.readFileSync(path.join(dd, 'vnc.json'), 'utf8'));
  fs.writeFileSync(path.join(dd, 'vnc.json'), JSON.stringify({ display: ':4090', port: dport, pid: null, start: null }) + '\n'); const d3 = desk({ display: ':4091' }), s3 = await d3.ensureRunning();
  ok(s3.running === true && d3._own === null && d3.at() === d1.at() && d3.display === ':4096' && vfileOf().display === ':4096' && vfileOf().sock === d1.at() && vfileOf().pid === d1._own.pid, 'a record that an older release wrote for a Desktop of its own: this one is found by its name, with ITS display, and both are recorded together', { s3, display: d3.display, rec: vfileOf() });
  fs.rmSync(path.join(dd, 'vnc.json')); const d5 = desk({ display: ':4091' }), s5 = await d5.ensureRunning();
  ok(s5.running === true && d5.display === ':4096' && vfileOf().sock === d1.at(), 'a record that never landed: the same', { s5, display: d5.display });
  fs.chmodSync(folder, 0o755); const open = await desk().status(); fs.chmodSync(folder, 0o700);
  ok(open.running === false && (await desk().status()).running === true, 'a folder that others may enter is asked nothing, whoever listens in it');
  if (process.getuid() === 0) console.log('  SKIP: a Desktop that takes no caller — root is refused by no file mode');
  else {
  fs.chmodSync(d1.at(), 0); const mute = desk(); const why = await mute.ensureRunning().then(() => null, (e) => e.message); fs.chmodSync(d1.at(), 0o600);
  ok(why === 'the Desktop that is running does not answer — try again in a moment' && mute._own === null && (await desk().status()).running === true, 'a Desktop that takes no caller now keeps its file: no second one is started in its place', { why });
  }
  const facts = [], stale = install(DS, path.join(root, 'shared'), M.DISPLAY_BACKENDS, { singleton: () => ({ running: true, display: ':4096', port: facts.length ? null : dport, sock: facts.length ? d1.at() : null, refresh: async () => { facts.push(1); return { running: true }; } }) });
  stale._store().apps['da-shared'] = { ...M.newRecord({ id: 'da-shared', label: 's', exec: '/bin/sleep', args: [], source: 'registry', backend: 'desktop-singleton', via: 'shared', now: Date.now() }), state: 'ready', recipe: 'shared', port: dport, pids: { x: null, server: null, wm: null, app: keep(await D.spawnDetached('sleep', ['600'], { env: { PATH: '/usr/bin:/bin' }, name: 'app' }).spawned).pid } };
  stale._store().apps['da-shared'].starts = { x: null, server: null, wm: null, app: D.procStart(stale._store().apps['da-shared'].pids.app) };
  await stale.adoptAll(); const sh = recOf(stale, 'da-shared');
  ok(sh.state === 'ready' && !!sh.adoptedAt && stale.streamTarget('da-shared').sock === d1.at(), 'an app on the shared Desktop is adopted where the Desktop answers NOW, not where its own record was made', { state: sh.state, err: sh.lastError, at: stale.streamTarget('da-shared') });
  d1.stop(); await d1.afterStop;
  ok(!fs.existsSync(d1.at()) && !fs.existsSync(d1.at().replace(/\.sock$/, '.display')), 'stopped, its file and the note beside it go with it');
  // the same with a port that nobody asked for. That port is open BEFORE the server listens at its file: opened behind it, a slow machine's start was told ready in between
  const LOUD = path.join(root, 'xvnc-loud'); fs.writeFileSync(LOUD, editAnchor(fs.readFileSync(XVNC, 'utf8'), "v('-rfbunixpath') ? s.listen(", "net.createServer((c) => c.destroy()).listen(0, '127.0.0.1', () => v('-rfbunixpath') ? s.listen(", 'the stand-in')
    .replace("'127.0.0.1', say);", "'127.0.0.1', say));"), { mode: 0o755 });
  const d6 = desk({ xvncBin: LOUD }); let loud = null, left6 = null; const why6 = await d6.ensureRunning().then(() => null, (x) => { left6 = fs.existsSync(d6.at()); return x.message; }); loud = d6._own;
  ok(verdictOf(/^the picture server also opened a network port \(\d+\)/.test(why6 || '')) && loud === null && left6 === false && (await desk().status()).running === false, 'a VNC server that opens a port beside the Desktop\'s file is gone, file and all, before the reason is told; it names the port', { why6, left6 });
  const trusts = MUT.load('src/vnc.js', editAnchor(src('src/vnc.js'), 'if (ports.length) { if (this.stop())', 'if (false) { if (this.stop())', 'src/vnc.js'), 'trusts');
  const d9 = new trusts.VncManager({ dataDir: dd, port: dport, display: ':4096', xvncBin: LOUD, xFilesRoot: root, storeWriter: store, tmpBase: root, stopOnShutdown: true }); d9._startSession = async () => null;
  const s9 = await d9.ensureRunning(), n9 = d9._own ? listensOf([d9._own.pid]).tcp.length : null; d9.stop(); await d9.afterStop;
  ok(s9.running === true && n9 === 1, 'CONTROL: a Desktop\'s start that does not ask shows it, the port open', { s9, n9 });
  // somebody deleted its file: it runs on out of reach, and a Start gives the person a Desktop again without ending it
  const d7 = desk(), warned = [], warnWas = console.warn; await d7.ensureRunning(); const first = idOf(d7._own.pid); born.push(first); fs.unlinkSync(d7.at());
  console.warn = (...a) => warned.push(a.join(' ')); let s7; try { s7 = await d7.ensureRunning(); } finally { console.warn = warnWas; }
  ok(s7.running === true && d7._own.pid !== first.pid && D.pidAlive(first.pid) && warned.filter((l) => l.includes(`(pid ${first.pid}) still runs, but nothing reaches it any more`)).length === 1, 'a Desktop whose file was deleted is not ended: another one is started beside it, and the journal names the first', { s7, warned });
  d7.stop(); await d7.afterStop; endKnown(first, 'the Desktop out of reach', 'SIGKILL');
  const own = net.createServer((c) => { c.on('error', () => { }); c.end('RFB 003.008\n'); }); await new Promise((r) => own.listen(dport, '127.0.0.1', r));
  const d4 = desk(), s4 = await d4.ensureRunning();
  ok(s4.running === true && s4.port === dport && d4._own === null && JSON.stringify(place(d4)) === JSON.stringify({ kind: 'rfb', port: dport }), 'a VNC server that somebody runs on the configured port (or a Desktop from before the file) is adopted there, and nothing is started beside it', s4);
  fs.writeFileSync(path.join(dd, 'vnc.json'), JSON.stringify({ display: ':4096', port: dport, pid: process.pid, start: String(D.procStart(process.pid)) /* vnc.js writes it as text */ }) + '\n'); const s8 = await desk().status();
  ok(s8.older === true && s4.older === undefined && s1.older === undefined, 'the one on that port that an earlier version of this hub started says so (its window tells what ends it); a server of the person\'s own does not', { s8, s4 });
  await new Promise((r) => own.close(r));

  console.log('⑦ a paired machine\'s picture');
  const ACC = require('../src/server/desktop-access.js'), far = path.join(root, 'far'); fs.mkdirSync(far);
  const hosts = { get: (h) => (h === 'dev' ? { id: h } : null), isLocal: () => false, deviceBounded: async (h) => { if (h !== 'dev') throw new Error('no answer'); return { desktopServe: async () => { throw new Error('never asked here'); }, tcpForward: async () => { throw new Error('never dialled here'); } }; } };
  const acc = (o = {}) => ACC.create({ hosts, local: () => null, install: false, log, dataDir: path.join(root, 'hub'), env: () => ({}), tmpBase: far, ...o });
  const one = acc(), road1 = await one.forwardPicture('dev', { app: 'da-one' }), mineAt = road1.at, inFolder = (n) => path.join(path.dirname(mineAt), n);
  /** a socket file nobody listens at, as a process that was killed leaves it */
  const deadFile = async (p) => { const s = net.createServer(); await new Promise((r) => s.listen(`${p}.t`, r)); fs.linkSync(`${p}.t`, p); await new Promise((r) => s.close(r)); };
  const prefix = path.basename(mineAt).replace(/-[0-9a-f]{16}\.sock$/, ''), left1 = inFolder(`${prefix}-0000000000000001.sock`), foreign = inFolder('far-000000000000-0000000000000001.sock'), app1 = inFolder('da-one.sock');
  for (const p of [left1, foreign, app1]) await deadFile(p);
  const two = acc(), road2 = await two.forwardPicture('dev', { app: 'da-two' });
  ok(/^far-[0-9a-f]{12}$/.test(prefix) && !fs.existsSync(left1) && fs.existsSync(foreign) && fs.existsSync(app1) && fs.existsSync(mineAt) && fs.existsSync(road2.at), 'a hub\'s start sweeps the ends that an earlier run of it left: its own alone, never another hub\'s, an app\'s, or one that somebody listens at', fs.readdirSync(path.dirname(mineAt)));
  one.shutdown(); two.shutdown();
  const homeless = acc({ tmpBase: planted }), br3 = S.create({ auth: { requestAuthed: () => true }, resolveTarget: (id) => ({ kind: 'rfb', app: 'da-one', sock: true, hostId: id === 'here' ? 'dev' : 'gone' }), forwardPicture: homeless.forwardPicture, log });
  const h3 = http.createServer(); h3.on('upgrade', (q, s, h) => br3.handleUpgrade(q, s, h, S.upgradeId(new URL(q.url, 'http://x').pathname))); await new Promise((r) => h3.listen(0, '127.0.0.1', r));
  const refusal = (id) => new Promise((r) => { const w = new WebSocket(`ws://127.0.0.1:${h3.address().port}${S.streamPath(id)}?viewer=p-${id}`, ['binary']); w.on('unexpected-response', (q, res) => { r({ status: res.statusCode, words: res.statusMessage, close: br3.lastCloseOf(id) }); q.destroy(); }); w.on('open', () => r({ open: true })); w.on('error', () => { }); });
  const here = await refusal('here'), away = await refusal('away'); h3.close(); h3.closeAllConnections?.();
  ok(here.status === 500 && here.close && here.close.code === 'no-picture-folder' && away.status === 502 && away.words === 'Machine unreachable' && away.close === null, 'no folder for this hub\'s own end: the page is told it is this computer, and only a machine that gives no answer is unreachable', { here, away });
  // the agent's own function, out of its file: the app is looked for while the hub gives up
  const agent = src('src/agentd/agentd.js'), body = agent.slice(agent.indexOf('async function connectPicture('), agent.indexOf('\n}\n', agent.indexOf('async function connectPicture(')) + 2);
  const gaveUp = async (text, end) => {
    let found; const looked = new Promise((r) => { found = r; }), said1 = [], dialled = [], chans = new Map(), mux = { _dead: false, control: (m) => said1.push(m) };
    const connect = new Function('net', 'SOCKP', 'desktopServe', 'tunnelSocket', `${text}\nreturn connectPicture;`)({ connect: (o) => { dialled.push(o); return { setNoDelay() { }, on() { } }; } }, PA, () => looked, () => { });
    const p = connect(mux, { id: 1, chan: 7, picture: 'da-one' }, chans); await sleep(0); end(chans.get(7), mux); found({ pictureAt: () => '/tmp/x.sock' }); await p; return { dialled: dialled.length, said: said1.length };
  };
  const g1 = await gaveUp(body, (mark) => mark._vsTunnel.left()), g2 = await gaveUp(body, (mark, mux) => { mux._dead = true; }), g3 = await gaveUp(body, () => { }), g4 = await gaveUp(editAnchor(body, 'if (left || mux._dead) return;', '', 'src/agentd/agentd.js'), (mark) => mark._vsTunnel.left());
  ok(g1.dialled === 0 && g2.dialled === 0 && g3.dialled === 1, 'a hub that gave up while the app was looked for, or a link that went, gets no socket that nobody would end', { g1, g2, g3 });
  ok(g4.dialled === 1, 'CONTROL: without that question the socket is opened for nobody', g4);
  hub.close(); hub.closeAllConnections?.(); xwss.close(); xhttp.close(); vsrv.close();
} catch (e) { ok(false, 'the suite ran to its end', { stack: e && e.stack }); }
over();
