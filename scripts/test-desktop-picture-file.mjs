#!/usr/bin/env node
// scripts/test-desktop-picture-file.mjs — THE PICTURE OF A DESKTOP APP LISTENS AT A FILE OF ITS OWN (src/desktop-serve.js rule 3; the
// folders: src/sock-path.js pictureRungs, its table in test-sock-path). The REAL machine keeper and the REAL bridge; the X display and
// the picture servers are small programs of this suite that listen where they are told and answer as a VNC server does, so what is
// asked here is asked of real processes, real sockets and the kernel's own tables — no X, no xpra (those: test-desktop-display).
//   ① an app opened by the hub: its picture at a file (0700 folder), no port held by any of its processes; the view names no path;
//     a Stop takes the file along, and only a file of the app's own name in that folder
//   ② an app opened over the op: a hub that says it reaches files gets one; one that says nothing gets a port, its relaunch too
//   ③ no folder, a server that never listens, a file held by another process: failed by name, and never a port instead
//   ④ the next life of the hub adopts a file and a port side by side
//   ⑤ a picture on a port is moved onto its file under the running app: the new server first, the record on disk, then the old one ended;
//     a move that fails, a stranger at the file, a port an older hub asked for, a server that IS the display: nothing changes, and nobody
//     is told to open an app again where that would not help; an app that ends in the middle; an old server a hub left standing
//   ⑥ the bridge dials the file, both kinds; a viewer that waited while the picture moved is led to where it is now
//   ⑦ the shared Desktop (src/vnc.js): the one this hub starts listens at a file, is found there again by its next life (its record or no
//     record), and a server that somebody else runs on the configured port is adopted there as ever
// Run: node scripts/test-desktop-picture-file.mjs
import { scratch } from './scratch.mjs';
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mutantCopies } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { idOf } from './lib/ends-by-identity.mjs';
import { heldEnds } from './lib/held-ends.mjs';
import { listensOf } from './lib/listens-of.mjs';
const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const D = require('../src/desktop-display.js');
const DS = require('../src/desktop-serve.js');
const M = require('../src/desktop-apps.js');
const PA = require('../src/sock-path.js');
const WebSocket = require('ws');

let pass = 0, fail = 0;
const ok = (c, name, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log(`  ✓ ${name}`); } else { fail++; console.log(`  ✗ ${name}${extra === undefined ? '' : ` — ${JSON.stringify(extra).slice(0, 900)}`}`); } };
const { endKnown } = heldEnds((name, r) => ok(false, name, r));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 6000, step = 20) => { const t = Date.now() + ms; while (Date.now() < t) { const v = await fn(); if (v) return v; await sleep(step); } return null; };
const root = scratch('picfile'); fs.rmSync(root, { recursive: true, force: true }); fs.mkdirSync(root, { recursive: true });
const MUT = mutantCopies('picfile', REPO);
const src = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
function editAnchor(text, from, to, file) {
  const n = text.split(from).length - 1;
  if (n !== 1) ok(false, `ANCHOR (${file}): ${JSON.stringify(from).slice(0, 100)} — found ${n} times, wanted once`);
  return text.replace(from, to);
}

// ── the stand-ins ──
// a picture server: listens at the file or port it is handed and says a VNC server's first words; asked to end, it first writes down
// what the keeper's record names at that instant (⑤ reads the order from it) and leaves its file behind, as x11vnc does
const SERVER = path.join(root, 'picture.cjs');
fs.writeFileSync(SERVER, `const net = require('net'), fs = require('fs'); const [, , at, record, seen] = process.argv;
if (at !== 'nowhere') net.createServer((c) => { c.on('error', () => { }); c.end('RFB 003.008\\n'); }).listen(/^\\d+$/.test(at) ? { port: Number(at), host: '127.0.0.1' } : { path: at });
process.on('SIGTERM', () => { try { if (record) fs.writeFileSync(seen, fs.readFileSync(record)); } catch { } process.exit(0); }); setInterval(() => { }, 1000);\n`);
const born = [];   // every process of a scene, by its identity: ended at the end by it
const keep = (c) => { born.push(idOf(c.pid)); return c; };
const FAKE = ':4095';   // nothing listens there; no X call reaches it
const asked = { ports: 0 };
let how = {};           // what the next bring-up's server does: { at } = where it really listens
const serve = (ctx, at, more = []) => D.spawnDetached(process.execPath, [SERVER, String(how.at || at.sock || at.port), ...more], { env: ctx.base || ctx.x11Env(FAKE), logFd: ctx.logFd, name: 'picture' }).spawned.then(keep);
const placeOf = async (ctx) => (ctx.sock ? { sock: ctx.sock, port: null } : { sock: null, port: await ctx.freePort() });
const display = {
  ...D, xFilesRoot: root,
  pictureFile: (o) => D.pictureFile({ ...o, env: {}, tmpBase: how.noFolder || root }),
  freePort: () => { asked.ports++; return D.freePort(); },
  hostFacts: async () => ({ hostId: null, bins: { one: '/bin/true', two: '/bin/true' }, xpra: null, browsers: {}, office: { exec: null, path: null, program: null, confinement: null, modules: null }, at: Date.now() }),
  RECIPES: Object.freeze({
    'is-display': async (ctx) => { const at = await placeOf(ctx); if (how.breaks) { fs.writeFileSync(at.sock, ''); throw new Error('the server broke before anything of it was known'); } const c = await serve(ctx, at); ctx.onPart('x', c, { display: FAKE, ...at, alsoServer: true }); return { display: FAKE, ...at, shared: false, wm: false }; },
    'beside-display': async (ctx) => { const x = keep(await D.spawnDetached('sleep', ['600'], { env: ctx.base, logFd: ctx.logFd, name: 'x' }).spawned); ctx.onPart('x', x, { display: FAKE }); const at = await placeOf(ctx); const c = await serve(ctx, at, how.more); ctx.onPart('server', c, { ...at }); return { display: FAKE, ...at, shared: false, wm: false }; },
  }),
  PICTURE_BESIDE: Object.freeze({ 'beside-display': async (ctx) => {
    const at = await placeOf(ctx), my = how;
    if (my.stranger) await new Promise((r) => my.stranger.listen(ctx.sock, r));
    if (my.leaves) fs.writeFileSync(ctx.sock, '');
    if (my.gate) { my.gate.reached(); await my.gate.open; }
    return { at, child: await serve(ctx, at) };
  } }),
  waitForListen: (kind, at, o) => D.waitForListen(kind, at, { ...o, deadlineMs: 1500, stepMs: 20 }),
  enumerateWindows: async () => ({ ok: true, why: null, windows: [] }), displaySize: async () => ({ ok: true, width: 1280, height: 800 }), applyWindowPlan: async () => ({ ok: true }),
  waitForXftDpi: async () => ({ ok: true }), applyXResources: async () => ({ ok: true }),
};
const vnc = M.DISPLAY_BACKENDS.find((b) => b.id === 'vnc-display');
const rung = (need, recipe) => Object.freeze([Object.freeze({ ...vnc, needs: Object.freeze([Object.freeze([need])]), recipes: Object.freeze({ [need]: recipe }), scales: true /* so an app can be relaunched */ })]);
const IS = rung('one', 'is-display'), BESIDE = rung('two', 'beside-display');
const ROWS = [{ id: 'app', label: 'An app', exec: '/bin/sleep', args: ['600'], category: 'app' }];
const noApps = { catalogRows: () => [], refreshCatalog: async () => { }, witnessRows: () => [] };
const said = [];
const log = { log: (s) => said.push(String(s)), warn: (s) => said.push(String(s)), error: (s) => said.push(String(s)) };
let worlds = 0;
const install = (mod, dataDir, backends, extra = {}) => mod.install({ dataDir, env: () => ({ PATH: '/usr/bin:/bin', HOME: root }), display, backends, registryRows: ROWS, log, tickMs: 3600e3, apps: noApps, ...extra });
const world = (backends, extra, mod = DS) => { const dataDir = path.join(root, `w${++worlds}`); return Object.assign(install(mod, dataDir, backends, extra), { dataDir }); };
const settled = (ds, id) => until(() => { const r = ds.get(id); return r && r.state !== 'launching' ? r : null; });
const recOf = (ds, id) => ds._store().apps[id];
/** this life of the hub is over: what its keeper still holds of a scene's children must not act on their ends any more */
const dies = (ds) => { const apps = ds._store().apps; for (const id of Object.keys(apps)) delete apps[id]; };
const pidsOf = (rec) => D.sessionCensus(Object.values(rec.pids).filter(Boolean), { fresh: true });
const folder = path.join(root, `vs-pic-${process.getuid()}`);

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
  const op = async (ds, params) => { const r = await DS.runDesktopServeOp(ds, 'launch', { body: { appId: 'app' }, ...params }); return recOf(ds, (await settled(ds, r.app.id)).id); };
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
  const n1 = asked.ports, planted = path.join(root, 'planted'); fs.mkdirSync(planted); fs.writeFileSync(path.join(planted, `vs-pic-${process.getuid()}`), 'a file where the folder should be');
  how = { noFolder: planted };
  const e = world(BESIDE), E = await settled(e, (await e.launch({ appId: 'app' })).id);
  ok(E.state === 'failed' && verdictOf(/^no folder for the app's picture could be used — .*not a directory.*then open the app again$/.test(E.lastError || '')) && Object.values(E.pids).every((p) => !p), 'no folder that holds: nothing was started, and the reason says which folder and what to do', { err: E.lastError, pids: E.pids });
  how = { at: 'nowhere' };
  const F = await settled(e, (await e.launch({ appId: 'app' })).id);
  ok(F.state === 'failed' && verdictOf(/^picture server did not answer on \/.*\.sock within \d+ ms — .*update it, then open the app again$/.test(F.lastError || '')) && await until(() => Object.values(F.pids).filter(Boolean).every((p) => !D.pidAlive(p))) === true, 'a picture server that never listens there: the reason says so, and nothing of the app is left', { err: F.lastError });
  how = {};
  const stranger = net.createServer((s) => { s.on('error', () => { }); s.end('RFB 003.008\n'); });
  const held = { ...display, RECIPES: Object.freeze({ 'is-display': async (ctx) => { await new Promise((r) => stranger.listen(ctx.sock, r)); how = { at: 'nowhere' }; const c1 = await serve(ctx, { sock: ctx.sock }); how = {}; ctx.onPart('x', c1, { display: FAKE, sock: ctx.sock, alsoServer: true }); return { display: FAKE, sock: ctx.sock, port: null, shared: false, wm: false }; } }) };
  const g = world(IS, { display: held }), G = await settled(g, (await g.launch({ appId: 'app' })).id);
  ok(G.state === 'failed' && verdictOf(/answered an RFB banner but the socket is not held by the picture server .* its file was taken by another process/.test(G.lastError || '')), 'another process listens at the file: never shown as this app\'s picture', { err: G.lastError });
  await new Promise((r) => stranger.close(r));
  how = { breaks: true };
  const h = world(IS), Hb = await settled(h, (await h.launch({ appId: 'app' })).id);
  const unsaid = MUT.load('src/desktop-serve.js', editAnchor(src('src/desktop-serve.js'), 'sock = rec.sock = pf.path;', 'sock = pf.path;', 'src/desktop-serve.js'), 'unsaid');
  const hx = world(IS, {}, unsaid), Hx = await settled(hx, (await hx.launch({ appId: 'app' })).id); how = {};
  ok(Hb.state === 'failed' && !fs.existsSync(path.join(folder, `${Hb.id}.sock`)), 'a server that breaks before anything of it is known leaves no file behind', { err: Hb.lastError });
  ok(Hx.state === 'failed' && fs.existsSync(path.join(folder, `${Hx.id}.sock`)), 'CONTROL: with the file not on the record before the start, it stays');
  ok(asked.ports === n1, 'in none of the four was a port looked for');

  console.log('④ the next life of the hub');
  dies(b);
  const b2 = install(DS, b.dataDir, IS); await b2.adoptAll();
  const af = b2.get(bf.id), live = recOf(b2, next.id);
  ok(af.state === 'ready' && !!af.adoptedAt && recOf(b2, bf.id).sock === bf.sock && live.state === 'ready' && live.port > 0 && !!live.adoptedAt, 'the one at a file and the one on a port are both adopted, each where it listens', { file: af.state, err: af.lastError, port: live.state, perr: live.lastError });
  for (const id of [bf.id, live.id]) await b2.stop(id, { why: 'user' });
  ok(!fs.existsSync(bf.sock), 'a Stop in this life takes the file along too');

  console.log('⑤ a picture on a port moves onto its file');
  /** one app as an older release left it (a port, no word about it), then the next life of the hub */
  const older = async ({ backends = BESIDE, mod = DS, asked: byHub = false, before = null, next = {} } = {}) => {
    const seen = path.join(root, `seen-${worlds}.json`), w = world(backends, {}, mod);
    how = { more: [path.join(w.dataDir, DS.STORE_FILE), seen] };
    const r = await op(w, {}); how = {};
    const file = path.join(w.dataDir, DS.STORE_FILE), disk = JSON.parse(fs.readFileSync(file, 'utf8')); if (!byHub) delete disk.apps[r.id].picturePort; fs.writeFileSync(file, JSON.stringify(disk));
    const was = { app: r.pids.app, x: r.pids.x, server: r.pids.server, port: r.port };
    dies(w);
    if (before) before();
    const n = install(mod, w.dataDir, backends, next); await n.adoptAll();
    return { n, id: r.id, was, seen, rec: () => recOf(n, r.id) };
  };
  /** the hub's store writer on a slow disk: what is handed to it lands a moment later, never at the call */
  const lateWriter = () => { const owed = new Map(); return { dirty: (f, o) => { owed.set(f, o.produce); }, durable: async (f) => { await sleep(150); if (owed.has(f)) { fs.writeFileSync(f, owed.get(f)()); owed.delete(f); } return true; }, flushSync: () => ({ written: [], left: [] }), pending: (f) => owed.has(f) }; };
  const m1 = await older({ next: { writer: lateWriter() } }), r1 = m1.rec();
  await until(() => r1.sock && !r1.former && !D.pidAlive(m1.was.server));
  ok(r1.state === 'ready' && r1.sock === path.join(folder, `${m1.id}.sock`) && r1.port === null && r1.pids.server !== m1.was.server && D.listenerHeldBy(r1.sock, [r1.pids.server]) === r1.pids.server, 'moved: the record names the file and the new server, which holds it', { sock: r1.sock, port: r1.port, pids: r1.pids, was: m1.was });
  ok(D.pidAlive(m1.was.app) && D.pidAlive(m1.was.x) && r1.pids.app === m1.was.app && r1.pids.x === m1.was.x && !D.pidAlive(m1.was.server) && listensOf(pidsOf(r1)).tcp.length === 0, 'the app and its display went on, the old server is gone, and no port is left', { app: D.pidAlive(m1.was.app), x: D.pidAlive(m1.was.x), old: D.pidAlive(m1.was.server), pids: r1.pids, was: m1.was, listens: listensOf(pidsOf(r1)) });
  const atEnd = fs.existsSync(m1.seen) ? JSON.parse(fs.readFileSync(m1.seen, 'utf8')).apps[m1.id] : null;
  ok(!!atEnd && atEnd.sock === r1.sock && atEnd.port === null && atEnd.pids.server === r1.pids.server, 'as the old server was asked to end, the record ON DISK named the new one already: a hub that dies in between loses no picture', atEnd && { sock: atEnd.sock, port: atEnd.port });
  const hasty = MUT.load('src/desktop-serve.js', editAnchor(src('src/desktop-serve.js'), 'if (!(await landedForReady(rec.id)) || rec.former !== o) return;', 'if (rec.former !== o) return;', 'src/desktop-serve.js'), 'hasty');
  const m7 = await older({ mod: hasty, next: { writer: lateWriter() } }); await until(() => m7.rec().sock && !m7.rec().former);
  const unread = fs.existsSync(m7.seen) ? JSON.parse(fs.readFileSync(m7.seen, 'utf8')).apps[m7.id] : null;
  ok(!!unread && !unread.sock && unread.port === m7.was.port, 'CONTROL: a move that does not wait for the disk ends the old server while the record there still names it', unread && { sock: unread.sock, port: unread.port });
  await m7.n.stop(m7.id, { why: 'user' });
  endKnown(idOf(r1.pids.server), 'the moved server', 'SIGKILL');
  ok((await until(() => r1.state !== 'ready')) === true && verdictOf(/^picture server exited/.test(r1.lastError || '')), 'the moved server is watched like any other: its end is the app\'s failure, by name', { state: r1.state, err: r1.lastError });
  const m2 = await older({ before: () => { how = { at: 'nowhere', leaves: true }; } }), r2 = m2.rec();
  await until(() => said.some((l) => l.includes(`${m2.id}: its picture stays on 127.0.0.1:${m2.was.port}`))); how = {};
  ok(r2.state === 'ready' && r2.port === m2.was.port && !r2.sock && r2.pids.server === m2.was.server && [m2.was.app, m2.was.x, m2.was.server].every((p) => D.pidAlive(p)) && !fs.existsSync(path.join(folder, `${m2.id}.sock`)), 'a new server that never listens: the app keeps the picture it had, it is said, and the file it left is gone', { port: r2.port, sock: r2.sock });
  ok(m2.n.get(m2.id).pictureOnPort === undefined && r2.pictureStays === true, 'and the view does not say that opening the app again would help: it would meet the same fault');
  await m2.n.stop(m2.id, { why: 'user' });
  const taken = async (mod) => {
    const s = net.createServer((c) => { c.on('error', () => { }); c.end('RFB 003.008\n'); });
    const m = await older({ mod, before: () => { how = { at: 'nowhere', stranger: s }; } }); await until(() => m.rec().pictureStays || m.rec().sock); how = {};
    const r = { sock: !!m.rec().sock, port: m.rec().port === m.was.port, old: D.pidAlive(m.was.server) };
    await m.n.stop(m.id, { why: 'user' }); await new Promise((res) => s.close(res));
    return r;
  };
  const t1 = await taken(DS); ok(!t1.sock && t1.port && t1.old, 'another process listens at the new file: not taken for this app\'s picture, the old server stays', t1);
  const trusting = MUT.load('src/desktop-serve.js', editAnchor(src('src/desktop-serve.js'), 'const ours = w.ok && !!display.listenerHeldBy(pf.path, display.sessionCensus([child.pid], { fresh: true }));', 'const ours = w.ok;', 'src/desktop-serve.js'), 'trusting');
  const t2 = await taken(trusting); ok(t2.sock, 'CONTROL: a move that only asks whether somebody answers records the stranger', t2);
  const endsInside = async (mod) => {
    const gate = {}; gate.at = new Promise((r) => { gate.reached = r; }); gate.open = new Promise((r) => { gate.go = r; });
    const m = await older({ mod, before: () => { how = { gate }; } }); await gate.at; how = {};
    endKnown(idOf(m.was.app), 'the app, in the middle of its picture\'s move', 'SIGKILL'); await until(() => !D.pidAlive(m.was.app));
    await m.n.tick(); await until(() => !D.pidAlive(m.was.server)); gate.go(); await sleep(700);
    const left = born.filter((x) => x && D.sameProcess(x.pid, x.starttime) && D.environHas(x.pid, `${DS.SESSION_ENV}=${m.id}`));
    for (const x of left) endKnown(x, 'a server left over', 'SIGKILL');
    return { state: m.rec().state, left: left.length };
  };
  const i1 = await endsInside(DS); ok(i1.state === 'exited' && i1.left === 0, 'an app that ends in the middle of its picture\'s move: the new server goes too', i1);
  const blind = MUT.load('src/desktop-serve.js', editAnchor(src('src/desktop-serve.js'), "const lost = () => rec.state !== 'ready' || stopping.has(id);\n    const pf", 'const lost = () => false;\n    const pf', 'src/desktop-serve.js'), 'blind');
  const i2 = await endsInside(blind); ok(i2.left === 1, 'CONTROL: a move that does not look whether the app still runs leaves a picture server of nobody', i2);
  // an old server that a hub left standing (it ended between the record's landing and the server's end; or a Stop that the app refused)
  const leftOver = async (mod) => {
    const m = await older({ mod }); await until(() => m.rec().sock && !m.rec().former);
    const old = keep(await D.spawnDetached(process.execPath, [SERVER, String(await D.freePort())], { env: { PATH: '/usr/bin:/bin' }, name: 'former' }).spawned);
    m.rec().former = { pid: old.pid, start: D.procStart(old.pid) }; await m.n.tick();
    const r = { gone: !!(await until(() => !D.pidAlive(old.pid), 1500)), named: !!m.rec().former, sock: D.listenerHeldBy(m.rec().sock, [m.rec().pids.server]) !== null };
    await m.n.stop(m.id, { why: 'user' }); return r;
  };
  const f1 = await leftOver(DS); ok(f1.gone && !f1.named && f1.sock, 'a former server that still stands is ended at the next look, and the record forgets it', f1);
  const forgets = MUT.load('src/desktop-serve.js', editAnchor(src('src/desktop-serve.js'), 'if (rec.former && !inflight.has(rec.id)) endFormer(rec)', 'if (false) endFormer(rec)', 'src/desktop-serve.js'), 'forgets');
  const f2 = await leftOver(forgets); ok(!f2.gone && f2.named, 'CONTROL: without that look it listens on for as long as the app runs', f2);
  const m8 = await older({ backends: IS, before: () => { how = { noFolder: planted }; } }); await until(() => m8.rec().pictureStays); how = {};
  ok(m8.rec().state === 'ready' && m8.n.get(m8.id).pictureOnPort === undefined, 'a server that IS the display, where no folder holds: the app runs on, and nobody is told to open it again', { state: m8.rec().state });
  await m8.n.stop(m8.id, { why: 'user' });
  const m3 = await older({ asked: true }), m4 = await older({ backends: IS }); await sleep(300);
  ok(m3.rec().port === m3.was.port && !m3.rec().sock && D.pidAlive(m3.was.server) && m4.rec().port === m4.was.port && !m4.rec().sock && D.pidAlive(m4.was.server), 'a port an older hub asked for stays its port (that hub can dial nothing else), and a server that IS the display stays as it is');
  ok(m3.n.get(m3.id).pictureOnPort === true && m4.n.get(m4.id).pictureOnPort === true && r1.sock && m1.n.get(m1.id).pictureOnPort === undefined, 'the view of both says that opened again they would have a file; the moved one\'s does not');
  for (const w of [m3, m4]) await w.n.stop(w.id, { why: 'user' });
  const m5 = await older(); const stopped = m5.n.stop(m5.id, { why: 'user' }); await stopped;   // pressed while the move is on its way
  ok(m5.rec().state === 'exited' && (await until(() => !born.some((x) => x && D.sameProcess(x.pid, x.starttime) && D.environHas(x.pid, `${DS.SESSION_ENV}=${m5.id}`)))) === true, 'a Stop in the middle of a move: no server of either kind is left');
  const early = MUT.load('src/desktop-serve.js', editAnchor(src('src/desktop-serve.js'), "    const w = await display.waitForListen(rec.probe || 'rfb', pf.path,", "    await signalVerified(rec, 'the old one first', [old.pid], null);\n    const w = await display.waitForListen(rec.probe || 'rfb', pf.path,", 'src/desktop-serve.js'), 'early');
  const m6 = await older({ mod: early }); await until(() => m6.rec().sock);
  const tooSoon = fs.existsSync(m6.seen) ? JSON.parse(fs.readFileSync(m6.seen, 'utf8')).apps[m6.id] : null;
  ok(!!tooSoon && !tooSoon.sock && tooSoon.port === m6.was.port, 'CONTROL: with the old server ended first, the record on disk still names the port nobody holds any more', tooSoon && { sock: tooSoon.sock, port: tooSoon.port });
  await m6.n.stop(m6.id, { why: 'user' });

  console.log('⑥ the bridge');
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

  console.log('⑦ the shared Desktop');
  const { VncManager } = require('../src/vnc.js'), SS = require('../src/server/stream-sources.js');
  // an X server that is its own picture server: names its display on fd 3, then listens where `-rfbunixpath` says (or, as an older release started it, at `-rfbport`)
  const XVNC = path.join(root, 'xvnc');
  fs.writeFileSync(XVNC, `#!${process.execPath}\nconst net = require('net'), fs = require('fs'); const a = process.argv.slice(2), v = (f) => { const i = a.indexOf(f); return i < 0 ? null : a[i + 1]; };\nconst say = () => fs.writeSync(3, '4096\\n'); const s = net.createServer((c) => { c.on('error', () => { }); c.end('RFB 003.008\\n'); }); v('-rfbunixpath') ? s.listen(v('-rfbunixpath'), say) : s.listen(Number(v('-rfbport')), '127.0.0.1', say);\nprocess.on('SIGTERM', () => process.exit(0)); setInterval(() => { }, 1000);\n`, { mode: 0o755 });
  const dd = path.join(root, 'desk'); fs.mkdirSync(dd);
  const records = {}, store = { dirty: (f, o) => { records[f] = o.produce(); fs.writeFileSync(f, records[f]); } };
  const dport = await D.freePort(), desk = (extra = {}) => { const m = new VncManager({ dataDir: dd, port: dport, display: ':4096', xvncBin: XVNC, xFilesRoot: root, storeWriter: store, tmpBase: root, stopOnShutdown: true, ...extra }); m._startSession = async () => null; return m; };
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
  fs.chmodSync(d1.at(), 0); const mute = desk(); const why = await mute.ensureRunning().then(() => null, (e) => e.message); fs.chmodSync(d1.at(), 0o600);
  ok(why === 'the Desktop that is running does not answer — try again in a moment' && mute._own === null && (await desk().status()).running === true, 'a Desktop that takes no caller now keeps its file: no second one is started in its place', { why });
  const facts = [], stale = install(DS, path.join(root, 'shared'), IS, { singleton: () => ({ running: true, display: ':4096', port: facts.length ? null : dport, sock: facts.length ? d1.at() : null, refresh: async () => { facts.push(1); return { running: true }; } }) });
  stale._store().apps['da-shared'] = { ...M.newRecord({ id: 'da-shared', label: 's', exec: '/bin/sleep', args: [], source: 'registry', backend: 'desktop-singleton', via: 'shared', now: Date.now() }), state: 'ready', recipe: 'shared', port: dport, pids: { x: null, server: null, wm: null, app: keep(await D.spawnDetached('sleep', ['600'], { env: { PATH: '/usr/bin:/bin' }, name: 'app' }).spawned).pid } };
  stale._store().apps['da-shared'].starts = { x: null, server: null, wm: null, app: D.procStart(stale._store().apps['da-shared'].pids.app) };
  await stale.adoptAll(); const sh = recOf(stale, 'da-shared');
  ok(sh.state === 'ready' && !!sh.adoptedAt && stale.streamTarget('da-shared').sock === d1.at(), 'an app on the shared Desktop is adopted where the Desktop answers NOW, not where its own record was made', { state: sh.state, err: sh.lastError, at: stale.streamTarget('da-shared') });
  d1.stop(); await d1.afterStop;
  ok(!fs.existsSync(d1.at()) && !fs.existsSync(d1.at().replace(/\.sock$/, '.display')), 'stopped, its file and the note beside it go with it');
  const own = net.createServer((c) => { c.on('error', () => { }); c.end('RFB 003.008\n'); }); await new Promise((r) => own.listen(dport, '127.0.0.1', r));
  const d4 = desk(), s4 = await d4.ensureRunning();
  ok(s4.running === true && s4.port === dport && d4._own === null && JSON.stringify(place(d4)) === JSON.stringify({ kind: 'rfb', port: dport }), 'a VNC server that somebody runs on the configured port (or a Desktop from before the file) is adopted there, and nothing is started beside it', s4);
  await new Promise((r) => own.close(r));
  hub.close(); hub.closeAllConnections?.(); xwss.close(); xhttp.close(); vsrv.close();
} catch (e) { ok(false, 'the suite ran to its end', { stack: e && e.stack }); }
finally {
  for (const id of born) if (id && D.sameProcess(id.pid, id.starttime)) endKnown(id, 'a stand-in of a scene', 'SIGKILL');
  fs.rmSync(root, { recursive: true, force: true });
}
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
