// scripts/lib/picture-file-world.mjs — THE ONE WORLD of test-desktop-picture-file and test-desktop-picture-move: the check and its waits, a
// scratch folder, the REAL machine keeper over a rung whose X display and picture servers are small programs of the suite. They listen where
// they are told and answer as a VNC server does, so what a suite asks is asked of real processes, real sockets and the kernel's own tables.
// `scene.how` says what the next bring-up's server does. Each suite has its own scratch folder; `over()` ends what is left of it.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratch } from '../scratch.mjs';
import { idOf } from './ends-by-identity.mjs';
import { heldEnds } from './held-ends.mjs';
const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const D = require('../../src/desktop-display.js');
const DS = require('../../src/desktop-serve.js');
const M = require('../../src/desktop-apps.js');

let pass = 0, fail = 0;
const ok = (c, name, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log(`  ✓ ${name}`); } else { fail++; console.log(`  ✗ ${name}${extra === undefined ? '' : ` — ${JSON.stringify(extra).slice(0, 900)}`}`); } };
const { endKnown } = heldEnds((name, r) => ok(false, name, r));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 6000, step = 20) => { const t = Date.now() + ms; while (Date.now() < t) { const v = await fn(); if (v) return v; await sleep(step); } return null; };
const root = scratch('picfile'); fs.rmSync(root, { recursive: true, force: true }); fs.mkdirSync(root, { recursive: true });
const src = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
function editAnchor(text, from, to, file) {
  const n = text.split(from).length - 1;
  if (n !== 1) ok(false, `ANCHOR (${file}): ${JSON.stringify(from).slice(0, 100)} — found ${n} times, wanted once`);
  return text.replace(from, to);
}

// ── the stand-ins ──
// a picture server: listens at the file or port it is handed and says a VNC server's first words; asked to end, it first writes down
// (`scene.how.also`: it opens a port of its own beside the file, unasked — the port FIRST: a start that looks at the kernel once is not a race between the two)
// what the keeper's record names at that instant (test-desktop-picture-move reads the order from it) and leaves its file behind, as x11vnc does
// at a plain SIGTERM (`scene.how.takes`: it takes the NAME it was given along, whoever has it by then — x11vnc's other ends do)
const SERVER = path.join(root, 'picture.cjs');
fs.writeFileSync(SERVER, `const net = require('net'), fs = require('fs'); const [, , at, record, seen] = process.argv;
const serve = () => { if (at !== 'nowhere') net.createServer((c) => { c.on('error', () => { }); c.end('RFB 003.008\\n'); }).listen(/^\\d+$/.test(at) ? { port: Number(at), host: '127.0.0.1' } : { path: at }); };
if (process.env.ALSO_A_PORT) net.createServer((c) => c.destroy()).listen(0, '127.0.0.1', serve); else serve();
process.on('SIGTERM', () => { try { if (record) fs.writeFileSync(seen, fs.readFileSync(record)); } catch { } try { if (process.env.TAKES_ITS_NAME) fs.unlinkSync(at); } catch { } process.exit(0); }); setInterval(() => { }, 1000);\n`);
const born = [];   // every process of a scene, by its identity: ended at the end by it
const keep = (c) => { born.push(idOf(c.pid)); return c; };
const FAKE = ':4095';   // nothing listens there; no X call reaches it
const asked = { ports: 0 };
const scene = { how: {} };   // what the next bring-up's server does: { at } = where it really listens
const serve = (ctx, at, more = []) => D.spawnDetached(process.execPath, [SERVER, String(scene.how.at || at.sock || at.port), ...more], { env: { ...(ctx.base || ctx.x11Env(FAKE)), ...(scene.how.also ? { ALSO_A_PORT: '1' } : {}), ...(scene.how.takes ? { TAKES_ITS_NAME: '1' } : {}) }, logFd: ctx.logFd, name: 'picture' }).spawned.then(keep);
const placeOf = async (ctx) => (ctx.sock ? { sock: ctx.sock, port: null } : { sock: null, port: await ctx.freePort() });
const display = {
  ...D, xFilesRoot: root,
  pictureFile: (o) => D.pictureFile({ ...o, env: {}, tmpBase: scene.how.noFolder || root }),
  freePort: () => { asked.ports++; return D.freePort(); },
  hostFacts: async () => ({ hostId: null, bins: { one: '/bin/true', two: '/bin/true' }, xpra: null, browsers: {}, office: { exec: null, path: null, program: null, confinement: null, modules: null }, at: Date.now() }),
  RECIPES: Object.freeze({
    'is-display': async (ctx) => { const at = await placeOf(ctx); if (scene.how.breaks) { fs.writeFileSync(at.sock, ''); throw new Error('the server broke before anything of it was known'); } const c = await serve(ctx, at); ctx.onPart('x', c, { display: FAKE, ...at, alsoServer: true }); return { display: FAKE, ...at, shared: false, wm: false }; },
    'beside-display': async (ctx) => { const x = keep(await D.spawnDetached('sleep', ['600'], { env: ctx.base, logFd: ctx.logFd, name: 'x' }).spawned); ctx.onPart('x', x, { display: FAKE }); const at = await placeOf(ctx); const c = await serve(ctx, at, scene.how.more); ctx.onPart('server', c, { ...at }); return { display: FAKE, ...at, shared: false, wm: false }; },
  }),
  PICTURE_BESIDE: Object.freeze({ 'beside-display': async (ctx) => {
    const at = await placeOf(ctx), my = scene.how;
    if (my.stranger) await new Promise((r) => my.stranger.listen(ctx.sock, r));
    if (my.leaves) fs.writeFileSync(ctx.sock, '');
    if (my.gate) { my.gate.reached(); await my.gate.open; }
    const child = await serve(ctx, at); if (my.gate) my.gate.served = true;
    return { at, child };
  } }),
  waitForListen: (kind, at, o) => D.waitForListen(kind, at, { ...o, deadlineMs: scene.how.deadline || 6000, stepMs: 20 }),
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
let worlds = 0; const lives = [];   // every keeper of a scene: what its records still name is ended at the end
const install = (mod, dataDir, backends, extra = {}) => { const ds = mod.install({ dataDir, env: () => ({ PATH: '/usr/bin:/bin', HOME: root }), display, backends, registryRows: ROWS, log, tickMs: 3600e3, apps: noApps, ...extra }); lives.push(ds); return ds; };
const world = (backends, extra, mod = DS) => { const dataDir = path.join(root, `w${++worlds}`); return Object.assign(install(mod, dataDir, backends, extra), { dataDir }); };
const settled = (ds, id) => until(() => { const r = ds.get(id); return r && r.state !== 'launching' ? r : null; });
const recOf = (ds, id) => ds._store().apps[id];
/** this life of the hub is over: what its keeper still holds of a scene's children must not act on their ends any more */
const dies = (ds) => { const apps = ds._store().apps; for (const id of Object.keys(apps)) delete apps[id]; };
const pidsOf = (rec) => D.sessionCensus(Object.values(rec.pids).filter(Boolean), { fresh: true });
const folder = path.join(root, `.vs-pic-${process.getuid()}`);
/** one app opened over the op, as a hub asks for it (`picture: 'file'`, or an older hub's nothing) → its stored record */
const op = async (ds, params) => { const r = await DS.runDesktopServeOp(ds, 'launch', { body: { appId: 'app' }, ...params }); return recOf(ds, (await settled(ds, r.app.id)).id); };
/** one app as an older release left it (a port, no word about it), then the next life of the hub */
const older = async ({ backends = BESIDE, mod = DS, asked: byHub = false, before = null, next = {} } = {}) => {
  const w = world(backends, {}, mod), seen = `${w.dataDir}-seen.json`;
  scene.how = { more: [path.join(w.dataDir, DS.STORE_FILE), seen] };
  const r = await op(w, {}); scene.how = {};
  const file = path.join(w.dataDir, DS.STORE_FILE), disk = JSON.parse(fs.readFileSync(file, 'utf8')); if (!byHub) delete disk.apps[r.id].picturePort; fs.writeFileSync(file, JSON.stringify(disk));
  const was = { app: r.pids.app, x: r.pids.x, server: r.pids.server, port: r.port };
  dies(w);
  if (before) before();
  const n = install(mod, w.dataDir, backends, next); await n.adoptAll();
  return { n, id: r.id, was, seen, rec: () => recOf(n, r.id) };
};
/** a folder in which no picture's folder can be made: a file has its name */
const planted = path.join(root, 'planted'); fs.mkdirSync(planted); fs.writeFileSync(path.join(planted, `.vs-pic-${process.getuid()}`), 'a file where the folder should be');
/** the end of a suite: every process of its scenes by its identity, its folder, the count */
function over() {
  for (const ds of lives) for (const r of Object.values(ds._store().apps)) for (const k of Object.keys(r.pids)) if (r.pids[k] && r.starts[k]) born.push({ pid: r.pids[k], starttime: r.starts[k] });
  for (const id of born) if (id && D.sameProcess(id.pid, id.starttime)) endKnown(id, 'a stand-in of a scene', 'SIGKILL');
  fs.rmSync(root, { recursive: true, force: true });
  console.log(`${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
}

export { REPO, D, DS, M, ok, sleep, until, root, src, editAnchor, SERVER, born, keep, FAKE, asked, scene, serve, display, IS, BESIDE, log, said, install, world, settled, recOf, dies, pidsOf, folder, planted, op, older, endKnown, over };
