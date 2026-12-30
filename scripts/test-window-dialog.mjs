#!/usr/bin/env node
// AN APP'S DIALOG IS PART OF ITS WINDOW (lane window-dialog-member; the owner 2026-10-11: his helper drove JASP on the xpra
// rung and "遇到了弹窗无法操作的问题" — the Open dialog was in the accessibility tree, not in the screenshot; window-audit
// said `screenshot … windows: 1`). HEAVY, on a scratch xpra 6.5.4 display of its own (private HOME / XDG_RUNTIME_DIR /
// dbus-run-session, the display number from xpra's -displayfd) with xpra's own python client as the viewer:
//   ⓪ lane window-frames (2026-12-29): the GTK fixture NOBODY HAS EVER LOOKED AT, sized anew before anybody could (as a program
//     does itself, and as a pinned size does): its corral keeps the old size. CONTROL = the corral mapped as it stands: the picture
//     is whole and a click past the corral's old edge is LOST; with corralFits the same click lands; a viewer that comes later
//     finds the window whole.
//   ⓢ lane window-frames: A WINDOW STREAMED (`vibespace-window stream`) by the real process, engine, route and command: a moving window
//     (scripts/fixtures/stream-app.py says in its pixels when it was drawn) read as bare frames (how many a second, how old, none
//     torn), cut and halved, a click beside it at a point mapped back by the line's numbers, JPEGs, the two readers of the agents'
//     manual run as they stand there, a menu past the edge, a takeover emptying a picture that is still mapped, the program's end, the hub
//     KILLED (nothing left in memory), and every slower way (no shared memory, no DAMAGE, no libyuv, no libjpeg-turbo) giving the same pixels.
//     No picture passes the hub: its loop's bytes are counted.
//   ① zenity --file-selection (its ONLY window is the dialog), viewer attached: the plan holds it, lit; the snapshot's
//     head names it.
//   ② the GTK fixture (scripts/fixtures/dialog-app.py), the viewer DETACHED (the owner's shape — the main window stays
//     mapped, a NEW top-level is not): "Save as…" opened THROUGH THE TREE ⇒ MEASURED first: the plan has 1 member, the
//     dialog's corral is unmapped (CONTROL = the pre-fix read); showWindows maps it ⇒ 2 members, the dialog composed LAST
//     (the image differs from the old top-first order's); the snapshot's head names it, its focused field;
//     `type` without a ref (typeTarget) lands in the dialog's Name entry — read back through the tree; `key Escape` into
//     the dialog's X window (windowfocus) closes it — the tree no longer holds it.
// Load rule: run at 1 lane (it owns one xpra + two Xvfb + GTK). SKIPs with the reason without xpra / Xvfb / xdotool /
// python3 gi / dbus-run-session.
// Run: node scripts/test-window-dialog.mjs
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn, spawnSync, execFile } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch, keepScratch, removeOwnTree, CHROME_STORE, CHROME_QUIET, withoutVendorKeys } from './scratch.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 (主开发 r9490): THE ONE SCRUB of every hub and Chrome this suite starts
import { markTimedOut } from './lib/timed-out.mjs';   // a wait that runs out says so: THE ONE MARK (test-ci-gate §2p)
import { verdictOf, gateOf } from './lib/check.mjs';
import { heldEnds } from './lib/held-ends.mjs';   // B-a2fc (主开发 r16009): the answer of an end is read
import { PI, endChild, idOf, endId, procIds, holdGroup, endGroup, signalGroup } from './lib/ends-by-identity.mjs';   // r7311 (lane bl-windows): its own processes ended SIGTERM first, by their handles
// B-1279 (主开发 r9624): a temp folder of the run's OWN for every start through the one scrub — under the start's own root,
// private, removed with the suite (never the machine's shared temp folder)
const ownTmp = (r) => { const d = path.join(String(r), 'run-tmp'); fs.mkdirSync(d, { recursive: true, mode: 0o700 }); return d; };
const require = createRequire(import.meta.url);
const D = require('../src/desktop-display.js'), WT = require('../src/window-targets.js'), R = require('../src/window-reach.js'), M = require('../src/desktop-apps.js');
const HERE = path.dirname(new URL(import.meta.url).pathname);
let pass = 0, fail = 0, skipped = 0;
const ok = (c, name, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log(`  ✓ ${name}`); } else { fail++; console.error(`  ✗ ${name}${extra !== undefined ? '\n    ' + (typeof extra === 'string' ? extra : JSON.stringify(extra)) : ''}`); } };
const skip = (why) => { skipped++; console.log(`  - SKIP ${why}`); };
const done = () => { console.log(`${fail ? `\n${fail} FAILED (${pass} passed` : `\nALL PASS (${pass}`}${skipped ? `, ${skipped} skipped` : ''})`); process.exit(fail ? 1 : 0); };
const bin = (n) => D.binOnPath(n, { env: process.env });
const need = ['xpra', 'Xvfb', 'xdotool', 'xwininfo', 'xauth', 'dbus-run-session', 'python3'].filter((b) => !bin(b));
if (need.length) { skip(`not on PATH: ${need.join(', ')}`); done(); }
const gi = spawnSync('python3', ['-c', "import gi; gi.require_version('Atspi','2.0'); gi.require_version('Gtk','3.0'); from gi.repository import Atspi, Gtk"], { encoding: 'utf8' });
if (gi.status !== 0) { skip(`python3 gi Atspi/Gtk not importable: ${(gi.stderr || '').trim().split('\n').pop()}`); done(); }

// ONE private bus for the whole suite: re-run ourselves under dbus-run-session with a PRIVATE runtime dir (test-architecture §76)
// r9417 (主开发, the belt): the re-run's MARK is THIS process's own number and start — the run that set it — so the re-run can prove
// its bus its own before it asks that bus anything (busProof, §3); a mark from outside proves nothing
function statOfProc(p) { try { const t = fs.readFileSync(`/proc/${p}/stat`, 'latin1'); return t.slice(t.lastIndexOf(')') + 2).split(' '); } catch { return null; } }
function nameOfProc(p) { try { return fs.readFileSync(`/proc/${p}/comm`, 'utf8').trim(); } catch { return ''; } }
function runMark() { const me = idOf(process.pid); return `${process.pid}:${me && me.starttime != null ? me.starttime : 'unread'}`; }
/** r9417: the session bus is THIS run's own only when this process's parent is a dbus-run-session (its name read from its own entry)
 *  AND that parent's parent is the very process the mark names (its number and its start, read now). → { ok, why } */
function busProof({ mark, pid, statOf, nameOf, idOf: idAt }) {
  const m = /^(\d+):(\d+)$/.exec(String(mark || ''));
  if (!m) return { ok: false, why: `the re-run mark ${JSON.stringify(String(mark || '').slice(0, 40))} is not one this suite sets (its pid:start)` };
  const st = statOf(pid), pp = st ? Number(st[1]) : 0;
  if (!(pp > 1) || !/^dbus-run-sessio/.test(nameOf(pp))) return { ok: false, why: `this process's parent (pid ${pp || '?'}, «${nameOf(pp) || 'unread'}») is not a dbus-run-session` };
  const pst = statOf(pp), gp = pst ? Number(pst[1]) : 0, gid = gp > 1 ? idAt(gp) : null;
  if (!gid || Number(gid.pid) !== Number(m[1]) || String(gid.starttime) !== m[2]) return { ok: false, why: `the dbus-run-session's parent (pid ${gp || '?'}${gid ? `, start ${gid.starttime}` : ''}) is not the run that set the mark (${m[1]}:${m[2]})` };
  return { ok: true, why: `its parent is the dbus-run-session ${pp} that this run's ${gp} (start ${m[2]}) started` };
}
const S = process.env.VS_WDLG_DIR || scratch('wdlg');
// every process whose argv names this scratch dir is ours by evidence (B-a2fc, 主开发 r16009: its start read before the judgment and after it)
const naming = () => procIds((pid) => fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8').includes(S + '/'));
if (!process.env.VS_WDLG_BUS) {
  fs.mkdirSync(path.join(S, 'run'), { recursive: true }); fs.chmodSync(path.join(S, 'run'), 0o700); fs.mkdirSync(path.join(S, 'home'), { recursive: true });
  const r = spawnSync(bin('dbus-run-session'), ['--', process.execPath, new URL(import.meta.url).pathname], { stdio: 'inherit', env: { ...process.env, HOME: path.join(S, 'home'), XDG_RUNTIME_DIR: path.join(S, 'run'), VS_WDLG_BUS: runMark(), VS_WDLG_DIR: S, GIO_USE_VFS: 'local', GVFS_DISABLE_FUSE: '1' } }); // no gvfsd (a file chooser activates it): its FUSE mount outlived the bus (measured)
  // over only when nothing names the folder any more and no mount stands in it: the bus's activated helpers and the xpra client write into run/ while they
  // wind down, and the document portal's mount helper (fusermount3, root's), which the suite's own sweep may not signal, ends with the bus. A portal that
  // was killed can leave its mount dead behind it: the machine's list of mounts is read, never the folder. Until then nothing is removed (主开发 r16581)
  const nap = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms), root = fs.realpathSync(S) + '/';
  const mountsIn = () => fs.readFileSync('/proc/self/mountinfo', 'utf8').split('\n').map((l) => l.split(' ')[4] || '').filter((m) => m.startsWith(root));
  let left = naming(), mounts = mountsIn(); for (let i = 0; i < 50 && (left.length || mounts.length); i++) { nap(100); left = naming(); mounts = mountsIn(); }
  if (left.length || mounts.length) {
    keepScratch(S);
    if (left.length) console.log(`  ✗ ${left.length} process(es) whose arguments name this run's folder still stand after its bus ended: ${left.map((id) => `${id.pid} (${endId(id).ok ? 'ended here' : 'not ours to end'})`).join(', ')}`);
    if (mounts.length) console.log(`  ✗ ${mounts.length} mount(s) of this run still stand after its bus ended: ${mounts.join(', ')}`);
    console.log(`  · ${S} is left as it stands`);
    process.exit(1);
  }
  for (let i = 0; i < 3; i++) { removeOwnTree(S); nap(700); }   // remove, wait, remove again; what is refused the scratch folder's own end says
  process.exit(r.status == null ? 1 : r.status);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const run = (b, a, env, timeout = 10000) => new Promise((res) => execFile(b, a, { env, timeout, encoding: 'utf8' }, (err, stdout, stderr) => res({ err, out: String(stdout || ''), errOut: String(stderr || '') })));
const kids = new Set();
// B-a2fc, the group end (主开发 r12477): each held child's GROUP by the record holdGroup gives where the suite takes it, never its number;
// `term` is ONE polite signal to that group through the record (no grace, no follow-up); no record (holdGroup says why): its handle
const recs = new Map();
const term = (c) => { const g = recs.get(c); if (g) signalGroup(g, 'SIGTERM'); else { try { c.kill('SIGTERM'); } catch { } } };
// xpra's own Xvfb outlives a killed xpra: what names this scratch dir (`naming` above) is ended by its number and its start, read again at the
// signal. One of another user's no signal of ours reaches: said, and read again by the outer run once this run's bus is over
const theirs = (id) => { try { process.kill(id.pid, 0); return false; } catch (e) { return e.code === 'EPERM'; } };
const { endKnown, endRest } = heldEnds((name, answer) => { ok(false, name, answer); process.exitCode = 1; });   // the exit code too: the sweep runs on the exit's road, where the count is already printed
const sweep = () => { for (const id of naming()) { if (theirs(id)) console.log(`  · pid ${id.pid} names this run's folder and is another user's: it ends with this run's bus`); else endKnown(id, 'a process whose arguments name this run\'s folder'); } };
const cleanup = () => { for (const c of kids) { const g = recs.get(c); if (g) endGroup(g, 'SIGKILL'); else { try { c.kill('SIGKILL'); } catch { } } } sweep(); };
process.on('exit', cleanup); for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { cleanup(); process.exit(1); });
fs.mkdirSync(path.join(S, 'xpra'), { recursive: true });
const authFile = path.join(S, 'Xauthority'); const cookie = D.newCookie();
D.writeXauthority(authFile, [{ display: '0', cookieHex: cookie }]);
const port = await D.freePort();
const env0 = { ...process.env, XAUTHORITY: authFile }; delete env0.DISPLAY;
const x = await D.startXpra({ binPath: bin('xpra'), port, dir: S, env: env0, logFd: fs.openSync(path.join(S, 'xpra.log'), 'a') }).catch((e) => ({ error: e.message }));
if (x.error) { skip(`xpra did not start: ${x.error}`); done(); }
kids.add(x.child); recs.set(x.child, holdGroup(x.child));
const XL = require('../src/x-display-leftovers.js');
const xStart = await XL.startOf(x.child.pid);   // r7311: xpra's identity, recorded at its start
await D.waitForListen('http', port, { deadlineMs: 15000 });
const xenv = D.x11Env(process.env, { display: x.display, authFile });
const bins = { xdotool: bin('xdotool') };
console.log(`scratch xpra ${x.display} (port ${port}) — run at 1 lane`);
let viewer = null, viewerDisplay = null, viewerAuth = null;
async function attachViewer() {
  const cauth = path.join(S, 'Xauthority-client'); D.writeXauthority(cauth, [{ display: '0', cookieHex: cookie }]);
  const xv = spawn(bin('Xvfb'), ['-displayfd', '3', '-screen', '0', '1600x1000x24', '-nolisten', 'tcp', '-auth', cauth], { stdio: ['ignore', 'ignore', 'ignore', 'pipe'], detached: true });
  kids.add(xv); recs.set(xv, holdGroup(xv));
  const cd = await new Promise((res) => { let s = ''; xv.stdio[3].on('data', (d) => { s += d; if (/\n/.test(s)) res(':' + s.trim()); }); setTimeout(() => res(null), 10000); });
  D.writeXauthority(cauth, [{ display: cd.slice(1), cookieHex: cookie }]);
  viewerDisplay = cd; viewerAuth = cauth;
  const log = fs.openSync(path.join(S, 'client.log'), 'a');
  viewer = spawn(bin('xpra'), ['attach', `tcp://127.0.0.1:${port}/`, '--opengl=no', '--splash=no', '--notifications=no', '--tray=no', '--system-tray=no', '--audio=no', '--speaker=no', '--microphone=no', '--webcam=no', '--clipboard=no', '--mdns=no', '--dbus=no', '--bell=no', '--file-transfer=no', '--printing=no', '--headerbar=no'], { env: D.x11Env(process.env, { display: cd, authFile: cauth }), stdio: ['ignore', log, log], detached: true });
  kids.add(viewer); recs.set(viewer, holdGroup(viewer));
  await sleep(2500);
}
const detachViewer = async () => { term(viewer); await sleep(2500); };
/** the keeper's windows(id) on this display (desktop-serve: enumerate → seamlessWindows → the row shape) */
async function windowsNow() {
  const r = await D.enumerateWindows({ display: x.display, authFile, env: xenv });
  return D.seamlessWindows(r.windows).map(D.appWindowRow);
}
// a window mapped a moment ago may not have drawn yet — the engine's own second look (screenshot: lit 0 ⇒ 600 ms ⇒ again)
const shot = async (plan, tag) => { let r = null; for (let i = 0; i < 6; i++) { r = await WT.windowShot({ xenv, out: path.join(S, `${tag}.png`), plan, wallMs: 20000 }); if (!r.ok || r.lit > 0) break; await sleep(600); } return r && r.ok && !(r.lit > 0) ? markTimedOut(r, 6 * 600, `shot ${tag} (a lit picture)`) : r; };   // a wait that runs out says so (r1372; test-ci-gate §2p)
const snap = async (pid) => { const s = await WT.snapshotTarget({ pids: [pid], env: process.env, wallMs: 20000 }); return s.ok ? { ...s, d: WT.dialogFirst(s.snapshot.nodes) } : s; };
const lineOf = (child, re, ms = 15000) => new Promise((res) => { let s = ''; const on = (d) => { s += d; const m = re.exec(s); if (m) { child.stdout.off('data', on); res(m); } }; child.stdout.on('data', on); setTimeout(() => res(null), ms); });
const onBus = async (pid) => { for (let i = 0; i < 40; i++) { const r = await WT.runHelper({ op: 'apps' }, { env: process.env, wallMs: 8000 }); if (r.ok && (r.apps || []).some((a) => a.pid === pid)) return true; await sleep(250); } return false; };

// ⓪ nobody has looked at this display yet: no viewer has ever been attached to it
console.log('⓪ the GTK fixture nobody has looked at, sized anew before anybody could');
{
  const a0 = spawn('python3', [path.join(HERE, 'fixtures', 'dialog-app.py')], { env: { ...xenv, VS_DLG_TITLE: 'vs never looked at' }, stdio: ['pipe', 'pipe', 'ignore'], detached: true });
  kids.add(a0); recs.set(a0, holdGroup(a0));
  const r0 = await lineOf(a0, /READY (\d+) (\d+)/), xid = r0 ? Number(r0[2]) : 0;
  if (!r0) { ok(false, '⓪ the GTK fixture never mapped'); done(); }
  await run(bin('xdotool'), ['windowsize', String(xid), '980', '640'], xenv);
  await sleep(900);
  const rowNow = async () => (await windowsNow()).find((w) => w.id === xid), w0 = await rowNow();
  const dark = await WT.windowShot({ xenv, out: path.join(S, 'never-0.png'), plan: R.pixelPlan([w0]), wallMs: 20000 });
  ok(gateOf(w0) && w0.mapped === false && w0.w === 980 && w0.frameAt.w < 980 && !(dark.lit > 0) && JSON.stringify(R.unshownFrames([w0])) === JSON.stringify([w0.frame]), `⓪ MEASURED: never looked at ⇒ black (${dark.lit} of ${dark.sampled} lit), the corral unmapped and still ${w0.frameAt.w}x${w0.frameAt.h} around a window of ${w0.w}x${w0.h}; unshownFrames names it`, { w0, dark });
  const seen0 = (await onBus(Number(r0[1]))) ? await snap(Number(r0[1])) : { ok: false };
  const b0 = seen0.ok && [...seen0.refs.values()].find((e) => /button/.test(e.role) && e.name === 'Show message');
  const at0 = b0 && b0.bounds ? { x: b0.bounds.x + b0.bounds.w - 12, y: b0.bounds.y + Math.floor(b0.bounds.h / 2) } : { x: 960, y: 120 };
  const press = async () => { const said = lineOf(a0, /DIALOG message (\d+)/, 2500); await WT.injectClick({ bins, xenv, x: at0.x, y: at0.y }); return !!(await said); };
  await WT.showWindows({ bins, xenv, frames: [w0.frame] }); await sleep(400);
  const w1 = await rowNow(), sh1 = await WT.windowShot({ xenv, out: path.join(S, 'never-1.png'), plan: R.pixelPlan([w1]), wallMs: 20000 }), lost = !(await press());
  ok(at0.x > w0.frameAt.w && w1.mapped === true && sh1.lit > 0 && lost, `⓪ CONTROL, the corral mapped as it stands: the picture is lit (${sh1.lit} of ${sh1.sampled}) and a click at ${at0.x},${at0.y}, past the corral's edge at ${w0.frameAt.w}, is LOST`, { w1, lost });
  await run(bin('xdotool'), ['windowunmap', String(w0.frame)], xenv); await sleep(300);   // back to where nobody had looked
  const w2 = await rowNow(), fits = R.corralFits([w2], R.unshownFrames([w2])), m2 = await WT.showWindows({ bins, xenv, frames: R.unshownFrames([w2]), fits }); await sleep(400);
  const w3 = await rowNow(), sh3 = await shot(R.pixelPlan([w3]), 'never-3'), landed = await press();
  ok(w2.mapped === false && fits.length === 1 && gateOf(m2.ok) && w3.mapped === true && w3.frameAt.w === w3.w && w3.frameAt.h === w3.h && gateOf(sh3.ok) && sh3.lit > 0 && sh3.w === 980 && sh3.format === 'png' && landed, `⓪ the corral put around its window first: ${w3.w}x${w3.h} in ${w3.frameAt.w}x${w3.frameAt.h}, lit (${sh3.lit} of ${sh3.sampled}), and the same click LANDS — nobody ever looked`, { fits, w3, sh3, landed });
  await attachViewer();
  const w4 = await rowNow(), sh4 = await shot(R.pixelPlan([w4]), 'never-4');
  ok(w4.mapped === true && w4.frameAt.w === w4.w && w4.frameAt.h === w4.h && gateOf(sh4.ok) && sh4.lit > 0, `⓪ the first viewer comes after the agent: the window whole on the display (${w4.w}x${w4.h} in ${w4.frameAt.w}x${w4.frameAt.h}, lit)`, { w4, sh4 });
  term(a0); await sleep(800);
}
// ⓢ a window streamed to its holder: the real process, engine, route and command (no hub of anybody's: a keeper that knows one window)
console.log('ⓢ a window streamed to the agent that holds it');
{
  const WS = require('../src/window-stream.js'), ENGINE = require('../src/server/window-targets-engine.js'), ROUTES = require('../src/routes/window-targets.js'), express = require('express');
  const memKey = Number(idOf(process.pid).starttime).toString(16).padStart(12, '0').slice(-12), memNow = () => WS.folderIn(WS.foldersFor({ env: process.env, uid: process.getuid() }), memKey), mem = await memNow(), inMem = () => { try { return fs.readdirSync(mem.dir); } catch { return []; } };   // (the folder goes with the last stream: made again at each start)
  if (!mem.ok) skip(`ⓢ ${mem.why}`);
  else {
    const start = async (title, w, h, hz) => { const c = spawn('python3', [path.join(HERE, 'fixtures', 'stream-app.py'), title, w, h, hz].map(String), { env: xenv, stdio: ['pipe', 'pipe', 'ignore'], detached: true }); kids.add(c); recs.set(c, holdGroup(c)); const r = await lineOf(c, /READY (\d+) (\d+)/); c.xid = r ? Number(r[2]) : 0; c.tell = (l) => c.stdin.write(l + '\n'); return c; };
    const live = await start('vs stream', 960, 540, 60), rec = { id: 'da-1', label: 'the stream fixture', exec: 'x', state: 'ready', display: x.display, pids: { app: live.pid }, backend: 'xpra', startedAt: 1 };
    await sleep(800);
    const keeper = { listApps: () => [rec], get: (id) => (id === rec.id && rec.state === 'ready' ? rec : null), sessionPids: () => [live.pid], x11EnvFor: () => xenv, registry: () => [], windows: async () => ({ ok: true, windows: (await windowsNow()).filter((w) => /^vs stream/.test(w.title || '') || w.id === live.xid) }) };
    const E = ENGINE.create({ keeper, dataDir: path.join(S, 'data'), env: () => env0, activeSessions: new Map([['s1', { agentToken: 'vsst_stream', name: 'one', backend: 'claude', backendSessionId: 'c1' }]]), log: { warn: (m) => console.log(`  · ${m}`), log() { } }, bins, streamParts: { folder: memNow } });
    fs.mkdirSync(path.join(S, 'data'), { recursive: true }); E.boot(); E.grantReach('da-1', { kind: 'session', id: 's1' }); E.setShareMode('da-1', 'pixels'); const F = E.factsForToken('vsst_stream'); E.attach('da-1', F);
    const webapp = express(); webapp.use(express.json()); ROUTES.setup({ engine: E }); webapp.use(ROUTES.router); let hubBytes = 0; const server = http.createServer(webapp); server.on('connection', (c) => c.on('close', () => { hubBytes += c.bytesWritten; })); await new Promise((r) => server.listen(0, '127.0.0.1', r));
    const env = { PATH: process.env.PATH, HOME: path.join(S, 'home'), TMPDIR: S, VIBESPACE_SESSION_CWD: S, VIBESPACE_API: `http://127.0.0.1:${server.address().port}`, VIBESPACE_SESSION_TOKEN: 'vsst_stream' };
    const cli = (...a) => { const c = spawn(process.execPath, [path.join(HERE, '..', 'data/bin/vibespace-window'), ...a.map(String)], { env, stdio: ['ignore', 'pipe', 'pipe'], detached: true }); kids.add(c); recs.set(c, holdGroup(c)); c.err = ''; c.stderr.on('data', (d) => { c.err += d; }); c.lines = () => c.err.split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l)); c.over = new Promise((r) => c.on('close', (code) => r({ code, at: Date.now(), err: c.err, lines: c.lines() }))); return c; };
    const begun = async (c) => { for (let i = 0; i < 200 && !/"stream"/.test(c.err) && c.exitCode === null; i++) await sleep(25); return c.lines()[0] || {}; };
    /** when the picture was drawn (µs), from its own first row; `at(px, py)` = the brightness of a point */
    const drawnAt = (at, k = 1) => { let v = 0; for (let i = 51; i >= 0; i--) v = v * 2 + (at((i + 0.5) * 16 * k, 8 * k) > 380 ? 1 : 0); return v; }, bgrAt = (b, w) => (px, py) => { const i = (Math.floor(py) * w + Math.floor(px)) * 3; return b[i] + b[i + 1] + b[i + 2]; };
    /** the frames of a bare stream, read as they come */
    const watch = async (c, size, w, k, ms) => { const seen = [], keep = Buffer.alloc(size); let n = 0, torn = 0, last = null; const t0 = Date.now(); c.stdout.on('data', (d) => { for (let i = 0; i < d.length;) { const m = Math.min(d.length - i, size - n); d.copy(keep, n, i, i + m); n += m; i += m; if (n === size) { n = 0; const v = drawnAt(bgrAt(keep, w), k), age = Date.now() - v / 1000; if (!(age > -50 && age < 60000)) torn++; else if (v !== last) seen.push(age); last = v; } } }); await sleep(ms); const s = (Date.now() - t0) / 1000; seen.sort((p, q) => p - q); return { a_second: Math.round(seen.length / s * 10) / 10, torn, ageMs: Math.round(seen[seen.length >> 1] || 0), keep }; };

    const c1 = cli('stream', 'da-1', '--format', 'bgr', '--fps', 60), l1 = await begun(c1), r1 = await watch(c1, 960 * 540 * 3, 960, 1, 3000), shot1 = cli('screenshot', 'da-1'), beside = await shot1.over; term(c1); const e1 = await c1.over;
    ok(l1.w === 960 && l1.h === 540 && l1.bytes === 960 * 540 * 3 && r1.a_second >= 12 && r1.torn === 0 && r1.ageMs < 400 && e1.code === 0 && beside.code === 0, `ⓢ bare frames of a window that moves 60 times a second: ${r1.a_second} different ones a second, each ${r1.ageMs} ms after it was drawn (the median), none torn; a screenshot beside it as ever`, { l1, r1: { ...r1, keep: undefined }, err: e1.err, beside: beside.err });
    ok(hubBytes < 20000, `ⓢ …and no picture went through the hub: ${hubBytes} bytes of answers in all that time`, hubBytes);   // (the screenshot's own connection is counted when it closes: after this line on most runs)
    const c2 = cli('stream', 'da-1', '--format', 'rgb', '--region', '200,100,400,300', '--max-side', 200), l2 = await begun(c2), want = 200 * 150 * 3, pic = await new Promise((r) => { let b = Buffer.alloc(0); c2.stdout.on('data', (d) => { if (b.length < want) { b = Buffer.concat([b, d]); if (b.length >= want) r(b.subarray(0, want)); } }); setTimeout(() => r(null), 8000); });
    let sx = 0, sy = 0, k = 0; if (pic) for (let y = 0; y < 150; y++) for (let q = 0; q < 200; q++) if (bgrAt(pic, 200)(q, y) > 740) { sx += q; sy += y; k++; }
    const at = [Math.floor(l2.x + (sx / k + 0.5) / l2.scale), Math.floor(l2.y + (sy / k + 0.5) / l2.scale)], clicked = lineOf(live, /CLICK (\d+) (\d+)/, 5000), press = await cli('click', 'da-1', '--at', at.join()).over, hit = await clicked, runs = c2.exitCode === null; term(c2); await c2.over;
    ok(l2.w === 200 && l2.h === 150 && l2.scale === 0.5 && k >= 64 && press.code === 0 && hit !== null && Math.abs(Number(hit[1]) - 310) <= 2 && Math.abs(Number(hit[2]) - 210) <= 2 && runs, `ⓢ a region at half its size: the white square found in it, its middle mapped back by the line's numbers (${at.join()}) and clicked beside the running stream: the program says ${hit && hit.slice(1).join()}`, { l2, k, at, press: press.err });
    const c3 = cli('stream', 'da-1', '--fps', 60, '--for', 1.5); let jpg = Buffer.alloc(0); c3.stdout.on('data', (d) => { jpg = Buffer.concat([jpg, d]); }); const e3 = await c3.over, heads = []; for (let i = jpg.indexOf(Buffer.from([0xff, 0xd8, 0xff])); i >= 0; i = jpg.indexOf(Buffer.from([0xff, 0xd8, 0xff]), i + 3)) heads.push(i); const sof = jpg.indexOf(Buffer.from([0xff, 0xc0])), ends = heads.every((h, i) => { const to = i + 1 < heads.length ? heads[i + 1] : jpg.length; return jpg[to - 2] === 0xff && jpg[to - 1] === 0xd9; });
    ok(e3.code === 0 && heads.length >= 15 && heads.length === e3.lines.at(-1).sent && heads[0] === 0 && ends && jpg.readUInt16BE(sof + 5) === 540 && jpg.readUInt16BE(sof + 7) === 960, `ⓢ --for 1.5: ${heads.length} whole JPEGs of 960x540 one behind the other, exit 0`, { heads: heads.length, last: e3.lines.at(-1), err: e3.err });
    // the two readers of the agents' manual, run as they stand there (each with a line that ends it and says what it saw)
    const man = fs.readFileSync(path.join(HERE, '..', 'docs/agent/window-manual.md'), 'utf8').slice(0), blocks = [...man.matchAll(/```python\n([\s\S]*?)```/g)].map((m) => m[1]), np = spawnSync('python3', ['-c', 'import numpy'], { timeout: 20000 }).status === 0;
    if (!np) skip('ⓢ no numpy here: the manual\'s two readers are not run');
    else {
      const py = (code, stdin) => { const f = path.join(S, `reader-${Math.random().toString(16).slice(2)}.py`); fs.writeFileSync(f, code); const c = spawn('python3', [f], { cwd: S, env: { PATH: process.env.PATH, HOME: path.join(S, 'home') }, stdio: [stdin, 'pipe', 'pipe'], detached: true }); kids.add(c); recs.set(c, holdGroup(c)); c.out = ''; c.stdout.on('data', (d) => { c.out += d; }); c.stderr.on('data', (d) => { c.out += d; }); c.over = new Promise((r) => c.on('close', () => r(c.out.trim()))); return c; };
      const p1 = py(blocks[0].replaceAll('/tmp/da-1.size', path.join(S, 'da-1.size')).replace('    # … decide', '    import time; time.sleep(.04); D = globals().setdefault("D", {}); D.setdefault(f"{w}x{h}", []).append(int(frame[210, 310].sum()) == 765)\n    # … decide') + '\nprint("SAW", n, *(f"{k}:{len(v) > 5 and all(v)}" for k, v in D.items()))\n', 'pipe'), s1 = cli('stream', 'da-1', '--format', 'bgr', '--info', path.join(S, 'da-1.size')); s1.stdout.pipe(p1.stdin).on('error', () => { });
      for (const [ms, to] of [[1500, '700 500'], [1500, '960 540']]) { await sleep(ms); live.tell(`size ${to}`); } await sleep(1000); s1.stdout.destroy(); p1.stdin.end(); const [o1, es] = await Promise.all([p1.over, s1.over]);
      ok(/^SAW \d+ 960x540:True 700x500:True$/.test(o1) && es.code === 0 && es.lines.length === 0, `ⓢ the manual's reader of a pipe, as it stands there, slower than the stream while the window changes its size twice: every picture whole at its own size, the white square white (${o1}); the pipe closed ⇒ exit 0`, [o1, es.err]);
      const link = path.join(S, 'da-1.live'), s2 = cli('stream', 'da-1', '--shared', link); await begun(s2); const p2 = py(blocks[1].replaceAll('/tmp/da-1.live', link) + '\nlast = n = 0\nwhile True:\n    got = newest(last)\n    if got is None: print("ENDED"); break\n    last, t, frame = got; n += 1\n    if n == 40: print("SAW", n, frame.shape, int(frame[210, 310].sum()), time.time_ns() - t < 1e9, flush=True)\n', 'ignore'); for (let i = 0; i < 200 && !/SAW/.test(p2.out) && p2.exitCode === null; i++) await sleep(25); const t2 = Date.now(); E.takeover({ handle: 'da-1', viewerId: 'v1' }); const [o2, ec] = await Promise.all([p2.over, s2.over]);
      ok(o2.replace('\n', ' ') === 'SAW 40 (540, 960, 3) 765 True ENDED' && ec.code === 4 && /\[window_paused\]/.test(ec.err) && inMem().length === 0, `ⓢ the manual's reader of the memory: the newest picture; the person takes the window over ⇒ it hears the end, the command exits 4 (${ec.at - t2} ms), nothing is left in memory`, [o2, ec.err, inMem()]); E.handback({ handle: 'da-1', viewerId: 'v1' });
    }
    const link4 = path.join(S, 'end.live'), c4 = cli('stream', 'da-1', '--shared', link4); await begun(c4); const fd = fs.openSync(link4, 'r'), page = (off, n) => { const b = Buffer.alloc(n); fs.readSync(fd, b, 0, n, off); return b; }, lit = () => [0, 1, 2].some((i) => page(4096 + WS.LIMITS.SLOT_BYTES * i + 960 * 4 * 300, 4096).some((v) => v)), wasLit = lit();
    live.tell('menu 800 400'); for (let i = 0; i < 80 && c4.lines().filter((l) => l.stream).length < 2; i++) await sleep(50); live.tell('unmenu'); for (let i = 0; i < 80 && c4.lines().filter((l) => l.stream).length < 3; i++) await sleep(50); const sizes = c4.lines().filter((l) => l.stream).map((l) => `${l.w}x${l.h}`);
    ok(sizes.join(' ') === '960x540 1100x600 960x540', `ⓢ a menu that opens past the window's edge: the picture grows for it and shrinks again, each time said (${sizes.join(' → ')})`, sizes);
    const t4 = Date.now(); E.revokeReach('da-1', { kind: 'session', id: 's1' }); let gone = null; for (let i = 0; i < 400 && gone === null; i++) { if (page(WS.HEAD.STATE, 4).readUInt32LE(0) === WS.HEAD.ENDED) gone = Date.now() - t4; else await sleep(1); } const left4 = lit(), e4 = await c4.over; fs.closeSync(fd);
    ok(wasLit && gone !== null && gone < 400 && !left4 && e4.code === 4 && /\[not_exposed\]/.test(e4.err), `ⓢ the share is taken back: ${gone} ms later the picture that a reader still has open is empty; not_exposed`, { wasLit, gone, left4, err: e4.err }); E.grantReach('da-1', { kind: 'session', id: 's1' }); E.attach('da-1', F);
    const c5 = cli('stream', 'da-1', '--shared', link4); await begun(c5); live.tell('quit'); const e5 = await c5.over; ok(e5.code === 4 && /\[window_not_visible\]/.test(e5.err) && inMem().length === 0, 'ⓢ the program closes its window: the stream ends by itself and says there is none', e5.err);
    E.shutdown(); server.close();

    // the process alone: a hub that is KILLED leaves nothing; the slower ways give the same pixels
    await memNow();
    const still = await start('vs still', 640, 360, 0); await sleep(600); const sRows = async () => (await windowsNow()).filter((w) => w.id === still.xid), r0 = await sRows(), sf = R.unshownFrames(r0); if (sf.length) await WT.showWindows({ bins, xenv, frames: sf, fits: R.corralFits(r0, sf) }); await sleep(500); const plan = R.pixelPlan(await sRows()), reqOf = (n, more = {}) => { const b = path.join(mem.dir, `s-${String(n).padStart(16, '0')}`); return { file: `${b}.pictures`, bell: `${b}.bell`, form: 'bare', fps: 30, quality: 85, region: null, maxSide: null, slots: 3, slotBytes: WS.LIMITS.SLOT_BYTES, plan, ...more }; };
    const hubCode = `const WS=require(${JSON.stringify(path.join(HERE, '..', 'src/window-stream.js'))});const h=WS.start({req:${JSON.stringify(reqOf(1))},env:process.env});h.ready.then((r)=>console.log('UP',h.pid,r.ok));setInterval(()=>{},1000);`, hub = spawn(process.execPath, ['-e', hubCode], { env: xenv, stdio: ['ignore', 'pipe', 'inherit'], detached: true }); kids.add(hub); recs.set(hub, holdGroup(hub)); const up = await lineOf(hub, /UP (\d+) (\w+)/, 15000), stood = inMem().length, helper = up ? idOf(Number(up[1])) : null; hub.kill('SIGKILL'); let over = false; for (let i = 0; i < 100 && !over; i++) { await sleep(20); over = inMem().length === 0 && !(helper && PI.aliveIdentity(helper)); }
    ok(up !== null && up[2] === 'true' && stood === 2 && over, 'ⓢ the hub is KILLED: the process that takes the pictures hears it, empties its file and ends; nothing is left in memory', { up: up && up[0], stood, left: inMem() });
    const one = async (n, more) => { const q = reqOf(n, more), h = WS.start({ req: q, env: xenv }), r = await h.ready; if (!r.ok) return { r }; still.tell('tick'); await sleep(700); const hd = Buffer.alloc(256), f = fs.openSync(q.file, 'r'); fs.readSync(f, hd, 0, 256, 0); const s = Number(hd.readBigUInt64LE(16)), at = 64 + 64 * (s % 3), size = Number(hd.readBigUInt64LE(at + 32)), b = Buffer.alloc(size); fs.readSync(f, b, 0, size, 4096 + WS.LIMITS.SLOT_BYTES * (s % 3)); fs.closeSync(f); h.end(); const g = await h.gone; const w = hd.readUInt32LE(at + 16), hh = hd.readUInt32LE(at + 20), v = more.form === 'jpeg' ? null : [[310, 210], [10, 100], [400, 300]].map(([px, py]) => { const o = (Math.floor(py * w / 640) * w + Math.floor(px * w / 640)) * 4; return [...b.subarray(o, o + 3)].join(); }).join(' '); return { r, w, h: hh, v, s, jpeg: more.form === 'jpeg' ? b[0] === 0xff && b[1] === 0xd8 && b[size - 1] === 0xd9 : null, pictures: g.pictures }; };
    const base = await one(2, {}), ways = { 'shared memory': await one(3, { not: ['shared memory'] }), damage: await one(4, { not: ['damage'] }) };
    ok(base.r.ok && base.r.grab === 'shared memory' && base.r.told === 'damage' && base.v.startsWith('255,255,255') && base.s >= 2 && base.s <= 6 && ways['shared memory'].r.grab === 'socket' && ways.damage.r.told === 'compare' && ways.damage.s >= 2 && ways.damage.s <= 6, `ⓢ a window that stands still and changes once: ${base.s} pictures, no more (${ways.damage.s} where the X server does not tell of a change and the pictures are compared)`, { base, ways });
    ok(ways['shared memory'].v.split(' ')[0] === '255,255,255' && ways['shared memory'].w === 640 && ways.damage.v.split(' ')[0] === '255,255,255', 'ⓢ …and the pixels are the same over the X socket', ways);
    const small = [await one(5, { maxSide: 320 }), await one(6, { maxSide: 320, not: ['libyuv'] })], jp = [await one(7, { form: 'jpeg' }), await one(8, { form: 'jpeg', not: ['libjpeg-turbo'] }), await one(9, { form: 'jpeg', not: ['libjpeg-turbo', 'Pillow'] })];
    ok(small.every((q) => q.r.ok === false ? q.r.code === 'stream_unavailable' : q.w === 320 && q.h === 180 && q.v.startsWith('255,255,255')) && small.some((q) => q.r.ok), `ⓢ smaller by ${small.map((q) => q.r.scaler || `none here (${q.r.code})`).join(' and by ')}: the same picture`, small);
    ok(jp.every((q) => q.r.ok === false ? q.r.code === 'stream_unavailable' : q.jpeg === true) && jp.some((q) => q.r.ok), `ⓢ a JPEG by ${jp.map((q) => q.r.encoder || `none here (${q.r.code})`).join(', by ')}: whole each time`, jp);
    // the window shrinks away from the region that is streamed: black, and its windows read again for the change, not for as long as it stands so
    { let asked = 0; const q = reqOf(10, { region: [450, 280, 150, 60] }), h = WS.start({ req: q, env: xenv, on: async () => { asked++; h.plan(R.pixelPlan(await sRows())); } }), r = await h.ready, newest = () => { const f = fs.openSync(q.file, 'r'), hd = Buffer.alloc(256); fs.readSync(f, hd, 0, 256, 0); const s = Number(hd.readBigUInt64LE(16)), b = Buffer.alloc(150 * 60 * 4); fs.readSync(f, b, 0, b.length, 4096 + WS.LIMITS.SLOT_BYTES * (s % 3)); fs.closeSync(f); return { s, lit: b.some((v) => v) }; }, was = r.ok ? newest() : null;
      still.tell('size 400 260'); await sleep(1500); const then = asked, now2 = r.ok ? newest() : null; await sleep(1500); const said = h.there(); await sleep(200); const answers = h.there(Date.now() + 60000); h.end(); await h.gone;
      ok(r.ok && was.lit && now2.s > was.s && !now2.lit && then >= 1 && asked - then <= 1, `ⓢ the window shrinks away from the streamed region: black, and the hub was asked ${then} time(s) for the change and ${asked - then} in the 1.5 s after it`, { r, was, now2, then, asked });
      ok(said && answers, 'ⓢ asked whether it is there, the process answers'); }
    term(still); fs.rmdirSync(mem.dir);
  }
}
// ① zenity: the dialog IS the app's window
console.log('① zenity --file-selection, viewer attached');
if (!bin('zenity')) skip('① zenity not on PATH');
else {
  const z = spawn(bin('zenity'), ['--file-selection', '--title=Open'], { env: xenv, stdio: ['ignore', 'pipe', 'ignore'], detached: true });
  kids.add(z); recs.set(z, holdGroup(z));
  let rows = [];
  for (let i = 0; i < 40 && !rows.some((w) => w.title === 'Open' && w.mapped); i++) { await sleep(250); rows = await windowsNow(); }
  const plan = R.pixelPlan(rows);
  const sh = plan.ok ? await shot(plan, 'zenity') : { ok: false };
  ok(gateOf(plan.ok) && plan.members.length === 1 && gateOf(sh.ok) && sh.lit > 0, `① the plan holds zenity's dialog (${plan.w}x${plan.h}), its image lit (${sh.lit}/${sh.sampled})`, { plan, sh });
  const s = (await onBus(z.pid)) ? await snap(z.pid) : { ok: false, why: 'never on the bus' };
  ok(gateOf(s.ok) && gateOf(s.d.dialog) && s.d.dialog.name === 'Open' && verdictOf(/^a dialog is up: "Open"/.test(WT.dialogHead(s.d.dialog))), '① the snapshot\'s head names it: ' + (s.ok ? WT.dialogHead(s.d.dialog) : s.why));
  term(z);
  await sleep(800);
}

// ② the GTK fixture, the viewer DETACHED after the main window mapped
console.log('② GTK "Save as…" opened through the tree with NO viewer attached (the owner\'s shape)');
const app = spawn('python3', [path.join(HERE, 'fixtures', 'dialog-app.py')], { env: { ...xenv, VS_DLG_TITLE: 'vs dialog fixture' }, stdio: ['pipe', 'pipe', 'ignore'], detached: true });
kids.add(app); recs.set(app, holdGroup(app));
const ready = await lineOf(app, /READY (\d+) (\d+)/);
if (!ready) { ok(false, '② the GTK fixture never mapped'); done(); }
const pid = Number(ready[1]);
await sleep(1000);
await detachViewer();
ok(verdictOf(await onBus(pid)), `② the fixture (pid ${pid}) is on the private bus`);
const s0 = await snap(pid);
const btn = s0.ok && [...s0.refs.values()].find((e) => /button/.test(e.role) && e.name === 'Save as…');
if (!btn) { ok(false, '② no "Save as…" button in the tree', s0.why); done(); }
const pick = WT.pickAction(btn.actions || []);
const clicked = await WT.actOnNode({ entry: btn, verb: 'do_action', action: pick && pick.index, env: process.env });
const dl = await lineOf(app, /DIALOG save (\d+)/);
ok(gateOf(clicked.ok) && verdictOf(dl), '② "Save as…" clicked THROUGH THE TREE ⇒ the dialog mapped app-side (GTK says so)', clicked);
const dxid = dl ? Number(dl[1]) : 0;
await sleep(1200);
const before = await windowsNow();
const p0 = R.pixelPlan(before);
const dRow = before.find((w) => w.id === dxid);
ok(gateOf(p0.ok) && p0.visible === true && p0.members.length === 1 && gateOf(dRow) && dRow.mapped === false && verdictOf(Number.isInteger(dRow.frame)), `② MEASURED (the pre-fix read): the main stays mapped, the dialog 0x${dxid.toString(16)} sits in an UNMAPPED corral — the plan has ${p0.members.length} member (the owner's windows: 1)`, { members: p0.members, dRow });
const sh0 = await shot(p0, 'gtk-before');
const frames = R.unshownFrames(before);
ok(frames.length === 1 && frames[0] === (dRow && dRow.frame), '② unshownFrames names exactly that corral', frames);
const m = await WT.showWindows({ bins, xenv, frames });
await sleep(800);
const after = await windowsNow();
const p1 = R.pixelPlan(after);
const sh1 = await shot(p1, 'gtk-after');
const oldOrder = { ...p1, members: [...p1.members].reverse() };
const sh1old = await shot(oldOrder, 'gtk-old-order');
ok(gateOf(m.ok) && p1.members.length === 2 && p1.members[p1.members.length - 1].id === dxid && gateOf(sh1.ok) && sh1.bytes !== sh0.bytes && verdictOf((sh1.windows || []).every((w) => w.ok)), `② showWindows maps it ⇒ 2 members, the dialog LAST (on top); the image changed (${sh0.bytes} → ${sh1.bytes} B), every member grabbed`, { m, members: p1.members, sh1 });
ok(gateOf(sh1old.ok) && sh1old.bytes !== sh1.bytes, `② the old top-first order draws the main window over its dialog — a different image (${sh1old.bytes} B vs ${sh1.bytes} B)`);
const s1 = await snap(pid);
const field = s1.ok && s1.d.dialog && s1.d.dialog.field;
ok(gateOf(s1.ok) && gateOf(s1.d.dialog) && s1.d.dialog.name === 'Save as' && gateOf(field) && s1.d.nodes[0].ref === s1.d.dialog.ref, '② the snapshot\'s head: ' + (s1.ok ? WT.dialogHead(s1.d.dialog) : s1.why));
// type WITHOUT a ref: the engine's rule (focused editable, else the dialog's field) through the real helper
const foc = await WT.focusedNode({ pids: [pid], env: process.env });
const tt = WT.typeTarget({ focused: foc.ok ? foc.node : null, dialog: s1.ok ? s1.d.dialog : null });
const entry = s1.ok ? s1.refs.get(tt.ref) : null;
const typed = entry ? await WT.actOnNode({ entry, verb: 'set_text', text: 'vs-dialog-typed.txt', env: process.env }) : { ok: false };
await sleep(400);
const s2 = await snap(pid);
const back = s2.ok ? s2.snapshot.nodes.find((n) => n.ref === tt.ref) : null;
ok(gateOf(typed.ok) && gateOf(back) && back.text === 'vs-dialog-typed.txt', `② type without a ref → ${tt.use} ${tt.ref} → the dialog's Name entry reads back "${back && back.text}"`, { tt, typed });
// key Escape into the dialog's OWN X window (windowOfNode → windowfocus), the pointer inside it
const dw = R.windowOfNode(s2.ok && s2.d.dialog, p1.members);
const answered = lineOf(app, /ANSWER save (-?\d+) (\S*)/, 5000); // listening BEFORE the key (GTK answers within the await)
const k = await WT.injectKey({ bins, xenv, chord: WT.parseChord('Escape'), focus: dw ? { x: dw.x + dw.w / 2, y: dw.y + dw.h / 2 } : null, window: dw ? dw.id : null });
const ans = await answered;
await sleep(600);
const s3 = await snap(pid);
ok(gateOf(dw) && dw.id === dxid && gateOf(k.ok) && gateOf(ans) && gateOf(s3.ok) && s3.d.dialog === null, `② key Escape into the dialog's window 0x${dw ? dw.id.toString(16) : '?'} closed it (GTK answered ${ans && ans[1]}, its Name field held "${ans && ans[2]}"); the tree no longer holds it`, { k, s3d: s3.ok && s3.d.dialog });
term(app);

// ③ lane app-display-portal: a dialog drawn by the desktop PORTAL (another process) — the owner's JASP on xpra :4 drew its
// Browse chooser on his main desktop :2 (the session bus's portal lives there). DECOY = a second Xvfb standing for that main
// desktop, with xdg-desktop-portal(-gtk) on THIS suite's session bus. Control: the fixture (FileChooserNative, GTK_USE_PORTAL=1)
// on the session bus ⇒ the chooser maps on the DECOY. Fix: the app's own bus + portal (M.portalPlan → D.startPortalBus) ⇒ it
// maps on the app's display, the plan composes it, the pane shows it (PNG), the tree names it, the path reaches the app.
console.log('③ a portal FileChooser: the session\'s portal (decoy main desktop) vs the app\'s own portal on its display');
const pb = D.portalBins({ env: process.env });
const pmiss = M.PORTAL_REQUIRED.filter((n) => !pb[n]);
if (pmiss.length) { skip(`③ ${pmiss.join(', ')} not on this machine`); done(); }
const dauth = path.join(S, 'Xauthority-decoy'); D.writeXauthority(dauth, [{ display: '0', cookieHex: cookie }]);
const dx = spawn(bin('Xvfb'), ['-displayfd', '3', '-screen', '0', '1280x800x24', '-nolisten', 'tcp', '-auth', dauth], { stdio: ['ignore', 'ignore', 'ignore', 'pipe'], detached: true });
kids.add(dx); recs.set(dx, holdGroup(dx));
const decoy = await new Promise((res) => { let s = ''; dx.stdio[3].on('data', (d) => { s += d; if (/\n/.test(s)) res(':' + s.trim()); }); setTimeout(() => res(null), 10000); });
D.writeXauthority(dauth, [{ display: decoy.slice(1), cookieHex: cookie }]);
fs.mkdirSync(path.join(S, 'decoy-config', 'xdg-desktop-portal'), { recursive: true });
fs.writeFileSync(path.join(S, 'decoy-config', 'xdg-desktop-portal', 'portals.conf'), '[preferred]\ndefault=gtk\n');
const denv = { ...D.x11Env(process.env, { display: decoy, authFile: dauth }), XDG_CONFIG_HOME: path.join(S, 'decoy-config'), XDG_CURRENT_DESKTOP: 'GNOME', GTK_USE_PORTAL: '0' };
// the suite's bus may already have ACTIVATED a portal (display-less) for an earlier leg: end it, then every activation on this bus
// starts with the decoy's display (the owner's shape: the session's portals on the main desktop)
// r9401 / r9407 (lane bl-windows): THAT PORTAL IS ONLY THE PROCESS THIS BUS ITSELF NAMES for the portal's own names — the T4 kit run
// (6be054ef9, machine 1, twice) found the controls' chooser on neither display: this bus's portal answered with no gtk backend (its
// «Failed to create … proxy», the backend «exited with status 1» ten times) and nothing said what the end before them had ended. The
// bus is asked (GetConnectionUnixProcessID), the number ended by its identity (its start read again at the signal — endId); nothing is
// found by a program's name, a folder or a parent; what was ended, or that nothing answered, is SAID; its names read as released
const GDBUS = bin('gdbus');
const PORTAL_NAME = 'org.freedesktop.portal.Desktop', GTK_NAME = 'org.freedesktop.impl.portal.desktop.gtk';
const busAsk = (method, args) => run(GDBUS, ['call', '--session', '--dest', 'org.freedesktop.DBus', '--object-path', '/org/freedesktop/DBus', '--method', `org.freedesktop.DBus.${method}`, ...args], process.env);
const ownerVia = async (ask, name) => { const m = /\(uint32 (\d+),\)/.exec(String(((await ask('GetConnectionUnixProcessID', [name])) || {}).out || '')); return m ? Number(m[1]) : null; };
const ownedVia = async (ask, name) => /\(true,\)/.test(String(((await ask('NameHasOwner', [name])) || {}).out || ''));
// r9417 (主开发, THE BELT): THE BUS IS PROVEN THE SUITE'S OWN BEFORE IT IS ASKED — a mark that arrived from outside (a runner's
// environment, a person's shell) names somebody's real desktop bus: nothing is asked of it, nothing is ended there, said by name,
// and the controls say NOT FORMED
const busProven = busProof({ mark: process.env.VS_WDLG_BUS, pid: process.pid, statOf: statOfProc, nameOf: nameOfProc, idOf });
console.log(`  · ③ the controls' bus: ${busProven.ok ? `proven this run's own — ${busProven.why}` : `NOT proven this run's own — ${busProven.why}: nothing is asked of it and nothing is ended there`}`);
// 主开发 r12669, THE LAW FOR THE BUS (why the one scrub exists): a leg is handed ONE bus by name, and only a bus the run can show is its
// own — NEVER the session bus found in the environment of whoever starts the suite (on a person's machine, that person's own desktop:
// the very thing the scrub keeps a test browser away from). The controls' bus is the one this suite STARTED and holds: its own
// dbus-run-session (the re-run above), «proven» = the belt's proof (this process's parent is a dbus-run-session whose parent is the
// run that set the mark, its number and its start read now); its address is the one that dbus-run-session hands the program it runs,
// read here at the proof. No kit variable hands this suite a bus. Not proven: no bus, and the control legs are NOT FORMED by name
const OWN_BUS = busProven.ok && /^unix:/.test(String(process.env.DBUS_SESSION_BUS_ADDRESS || '')) ? String(process.env.DBUS_SESSION_BUS_ADDRESS) : null;
async function endEarlierPortal({ proof, ask, gdbus = GDBUS }) {
  if (!proof.ok) return `the bus is NOT proven this run's own (${proof.why}) — nothing asked, nothing ended`;
  if (!gdbus) return 'gdbus is not on this machine — the bus cannot be asked, nothing was ended';
  const said = [];
  for (const name of [PORTAL_NAME, GTK_NAME]) {
    const p = await ownerVia(ask, name);
    if (!p) { said.push(`${name}: no owner on this bus`); continue; }
    const id = idOf(p);
    if (id) { endId(id, 'SIGTERM'); said.push(`${name}: pid ${p} (start ${id.starttime}) ended by its identity`); } else said.push(`${name}: pid ${p} gone before its start was read`);
  }
  const t0 = Date.now();
  while (Date.now() - t0 < 5000 && ((await ownedVia(ask, PORTAL_NAME)) || (await ownedVia(ask, GTK_NAME)))) await sleep(100);
  const still = [(await ownedVia(ask, PORTAL_NAME)) && PORTAL_NAME, (await ownedVia(ask, GTK_NAME)) && GTK_NAME].filter(Boolean);
  return `${said.join(' · ')}${still.length ? ` — STILL OWNED after 5 s: ${still.join(', ')}` : ''}`;
}
async function formPortal({ proof, ask, gdbus = GDBUS }) {
  if (!proof.ok) return { ok: false, why: `the bus is not proven this run's own (${proof.why}) — nothing was asked of it` };
  if (!gdbus) return { ok: false, why: 'gdbus is not on this machine — the bus cannot be asked whether its portal stands' };
  const st = await ask('StartServiceByName', [PORTAL_NAME, '0']);
  for (let i = 0; i < 40; i++) { if (await ownedVia(ask, GTK_NAME)) return { ok: true, portal: await ownerVia(ask, PORTAL_NAME), gtk: await ownerVia(ask, GTK_NAME) }; await sleep(250); }
  return { ok: false, why: `this bus's portal (pid ${await ownerVia(ask, PORTAL_NAME)}; its start answered ${JSON.stringify(String((st && (st.out || st.errOut)) || '').trim().slice(0, 80))}) never had its gtk backend own ${GTK_NAME} within 10 s of the decoy's display — the bus's own lines on stderr say how the backend ended` };
}
// THE BELT's LEG (r9417): the mark set, the parent another program — nothing asked (a counting asker), nothing ended, NOT FORMED;
// and a dbus-run-session whose parent is not the run the mark names — refused too; the chain as this run builds it — proven
{
  let asked = 0; const ask = async () => { asked++; return { out: '' }; };
  const statOfP = (chain) => (q) => (q in chain ? ['S', String(chain[q])] : null);
  const refused = busProof({ mark: '4242:999', pid: 9001, statOf: statOfP({ 9001: 9000 }), nameOf: (q) => (q === 9000 ? 'bash' : ''), idOf: () => null });
  const said = await endEarlierPortal({ proof: refused, ask, gdbus: '/planted/gdbus' }), f = await formPortal({ proof: refused, ask, gdbus: '/planted/gdbus' });
  ok(!refused.ok && asked === 0 && /NOT proven/.test(said) && !f.ok && /not proven/.test(f.why), `③ THE BELT (r9417): the mark set, the parent another program («bash») — the bus is not proven this run's own: nothing asked (${asked} asks), nothing ended, the controls NOT FORMED (${refused.why})`, { refused, said, f });
  const chain = statOfP({ 9001: 9000, 9000: 4242 }), dbusName = (q) => (q === 9000 ? 'dbus-run-sessio' : '');
  const other = busProof({ mark: '4242:999', pid: 9001, statOf: chain, nameOf: dbusName, idOf: (q) => (q === 4242 ? { pid: 4242, starttime: '1000' } : null) });
  const mine = busProof({ mark: '4242:999', pid: 9001, statOf: chain, nameOf: dbusName, idOf: (q) => (q === 4242 ? { pid: 4242, starttime: '999' } : null) });
  ok(!other.ok && mine.ok, `③ THE BELT: a dbus-run-session whose parent is not the run the mark names (another start) is refused (${other.why}); the chain this run builds is proven (${mine.why})`);
}
console.log(`  · ③ the controls' bus before the decoy's display: ${await endEarlierPortal({ proof: busProven, ask: busAsk })}`);
if (busProven.ok) await run(bin('dbus-update-activation-environment'), Object.entries({ DISPLAY: decoy, XAUTHORITY: dauth, XDG_CONFIG_HOME: denv.XDG_CONFIG_HOME, XDG_CURRENT_DESKTOP: 'GNOME', GTK_USE_PORTAL: '0', GIO_USE_VFS: 'local', GVFS_DISABLE_FUSE: '1' }).map(([k, v]) => `${k}=${v}`), process.env);
await attachViewer(); // the pane: xpra's client maps what the app's display shows (② left it detached)
const tree = async (disp, auth) => { const r = await run(bin('xwininfo'), ['-root', '-tree'], { ...process.env, DISPLAY: disp, XAUTHORITY: auth }); return r.out; };
const onDisp = async (disp, auth) => /"Open": \("xdg-desktop-portal-gtk"/.test(await tree(disp, auth));
const chooserOn = async (disp, auth) => (/"(?!xdg-desktop-portal-gtk")([^"]+)": \("xdg-desktop-portal-gtk"/.exec(await tree(disp, auth)) || [])[1] || null;
// r2 (owner 2026-10-12: a desktop-app Chrome on xpra :6 sent the Turnitin upload's chooser to :2 — Chromium PREFERS the portal
// FileChooser whenever one answers on its bus): a REAL google-chrome with the rung's own argv (M.browserArgv), a page with a file
// input, the input pressed THROUGH THE TREE ⇒ where does the chooser map?
const CHROME = ['/opt/google/chrome/chrome'].find((p) => fs.existsSync(p)) || bin('google-chrome');
// THE PAGE FROM THE SUITE'S OWN LOOPBACK STAND-IN (主开发 r1108 — as its kin do: test-desktop-app-rung-chrome, test-desktop-xpra-window-open):
// the rung refuses every file: address (src/desktop-browser-app.js validateBrowserUrl, since .166) — the suite asked it for one and
// spread the refusal's null argv, so the chooser legs judged nothing for releases
const UPLOAD = '<!doctype html><title>vs upload</title><input type="file" aria-label="Pick a file" style="position:fixed;inset:0;width:100%;height:100%">';
const pageSrv = http.createServer((q, r) => { const hit = q.url === '/upload.html'; r.writeHead(hit ? 200 : 404, { 'Content-Type': 'text/html; charset=utf-8' }); r.end(hit ? UPLOAD : ''); });
await new Promise((r) => pageSrv.listen(0, '127.0.0.1', r));
process.on('exit', () => { try { pageSrv.close(); } catch { } });
const pageUrl = `http://127.0.0.1:${pageSrv.address().port}/upload.html`;
async function chromeLeg(env, tag, bus = null) {
  const av = M.browserArgv({ browser: 'chromium', exec: CHROME, args: ['--disable-features=ChromeWhatsNewUI'] }, { profileDir: path.join(S, `chrome-${tag}`), url: pageUrl });
  if (!av.ok) { ok(false, `the rung refused this suite's page — ${av.code}: ${av.error}`, { url: pageUrl }); done(); }   // a refusal is READ, never spread
  // B-9dd0 unit 2: the rung's own argv (av.argv) runs after the suite's quiet switches and its store, so the argv under test is the
  // product's plus those (--no-first-run / --disable-default-apps among them: the first-run window and the Terms branch may not show)
  // B-1279 (主开发 r9490): the Chrome THROUGH THE ONE SCRUB (keeper-record-ends driverEnv over the vendor-key scrub), then the suite's
  // OWN display by name (DISPLAY / XAUTHORITY / XDG_SESSION_TYPE of x11Env over its own xpra — never the session's), then the leg's own;
  // 主开发 r12669: then the ONE bus the leg is handed by name (the scrub takes every bus out): `bus`, a bus this run can show is its own
  // (the fix leg: the plan's private bus; the control: the suite's own proven bus, OWN_BUS) — the warm-up is handed none
  const c = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, ...av.argv], { env: { ...driverEnv({ ...withoutVendorKeys(Object.fromEntries(Object.entries(env).filter(([k]) => !k.startsWith('AGENT_BROWSER_') && !k.startsWith('VIBESPACE_')))), ...(av.env || {}) }, { roots: [S], tmp: ownTmp(S) }), DISPLAY: env.DISPLAY, XAUTHORITY: env.XAUTHORITY, XDG_SESSION_TYPE: env.XDG_SESSION_TYPE, WAYLAND_DISPLAY: env.WAYLAND_DISPLAY, ...(bus ? { DBUS_SESSION_BUS_ADDRESS: bus } : {}) }, stdio: 'ignore', detached: true });
  kids.add(c); recs.set(c, holdGroup(c));
  let input = null;
  let terms = false, last = null; // a fresh Chrome-stable profile opens its "Additional Terms of Service" window first: Accept it THROUGH THE TREE, as an agent would
  for (let i = 0; i < 40 && !input; i++) {
    await sleep(250);
    const s = await WT.snapshotTarget({ pids: [c.pid], env: process.env, wallMs: 8000 });
    last = s;
    const all = s.ok ? [...s.refs.values()] : [];
    input = all.find((e) => e.name === 'Pick a file') || null;
    if (!input && !terms && (await windowsNow()).some((w) => /Additional Terms of Service/.test(w.title || '') && w.mapped)) { // its own views tree is empty to AT-SPI here (measured: 0 nodes) — its focused Accept takes Return
      terms = !(await run(bin('xdotool'), ['search', '--name', 'Additional Terms of Service', 'windowfocus', '--sync', '%1', 'key', 'Return'], { ...xenv, LC_ALL: 'C.UTF-8' })).err;
      await sleep(1500);
    }
  }
  const pick = input ? WT.pickAction(input.actions || []) : null;
  let pressed = input ? { ...(await WT.actOnNode({ entry: input, verb: 'do_action', action: pick && pick.index, env: process.env })), by: 'the tree' } : null;
  if (!pressed) { // MEASURED on this box: Chrome 154 on a scratch bus registers on the a11y bus with an EMPTY tree (0 nodes) — the press goes by pointer
    const ke = { ...xenv, LC_ALL: 'C.UTF-8' };
    let w = null;
    for (let i = 0; i < 60 && !w; i++) { w = (await windowsNow()).find((r) => /Google Chrome$/.test(r.title || '') && r.mapped); if (!w) await sleep(250); } // after Accept the browser window comes seconds later
    if (w && !/^vs upload/.test(w.title)) { // a fresh profile opens "What's New" over the URL — load the page through the address bar
      await run(bin('xdotool'), ['windowfocus', '--sync', String(w.id)], ke);
      await run(bin('xdotool'), ['key', 'ctrl+l'], ke); await sleep(300);
      await run(bin('xdotool'), ['type', '--delay', '5', pageUrl], ke); await run(bin('xdotool'), ['key', 'Return'], ke);
      for (let i = 0; i < 20 && !(w && /^vs upload/.test(w.title)); i++) { await sleep(250); w = (await windowsNow()).find((r) => /Google Chrome$/.test(r.title || '') && r.mapped); }
      await sleep(800);
    }
    const k = w && /^vs upload/.test(w.title) ? await run(bin('xdotool'), ['mousemove', '--sync', String(w.x + Math.round(w.w / 2)), String(w.y + Math.round(w.h * 0.6)), 'click', '1'], ke) : { err: 'no "vs upload" window' };
    pressed = { ok: !k.err, by: 'xdotool click (the tree had ' + (last && last.ok ? last.refs.size : 0) + ' nodes)', terms, ...(k.err ? { windows: (await windowsNow()).filter((r) => r.mapped).map((r) => r.title) } : {}) };
  }
  let onApp = null, onDecoy = null;
  for (let i = 0; i < 32 && !onApp && !onDecoy; i++) { await sleep(250); onApp = await chooserOn(x.display, authFile); onDecoy = await chooserOn(decoy, dauth); }
  await sleep(600);
  return { c, pid: c.pid, pressed, onApp, onDecoy };
}
const endChrome = async (r) => { term(r.c); await sleep(1000); };
async function fixture(env) {
  const c = spawn('python3', [path.join(HERE, 'fixtures', 'dialog-app.py')], { env: { ...env, VS_DLG_TITLE: 'vs portal fixture', VS_DLG_NATIVE: '1', GTK_USE_PORTAL: '1' }, stdio: ['pipe', 'pipe', 'ignore'], detached: true });
  kids.add(c); recs.set(c, holdGroup(c));
  const r = await lineOf(c, /READY (\d+) (\d+)/);
  await sleep(800);
  return { c, pid: r ? Number(r[1]) : 0 };
}
const pressOpen = async (f) => { const asked = lineOf(f.c, /NATIVE open/, 5000); f.c.stdin.write('open\n'); await asked; for (let i = 0; i < 24; i++) { await sleep(250); if ((await onDisp(x.display, authFile)) || (await onDisp(decoy, dauth))) break; } await sleep(600); };
// r9407 (2): the controls' portal STARTED with the decoy's display — its gtk backend's name owned on this bus within 10 s, read
// BEFORE any press; a backend that never comes up is NOT FORMED in the skipped-leg form with its evidence (PARTIAL on that machine:
// the FIX legs below are judged as before), never a red line, never a silent pass
const formed = await formPortal({ proof: busProven, ask: busAsk });
console.log(`  · ③ the controls' portal: ${formed.ok ? `pid ${formed.portal}, its gtk backend pid ${formed.gtk} — formed before any press` : `NOT FORMED — ${formed.why}`}`);
// the control: the app on the session bus (today's shape)
if (!formed.ok) skip(`③ CONTROL (today) NOT FORMED — ${formed.why} (PARTIAL on this machine: the FIX legs are judged)`);
else {
const f0 = await fixture(xenv);
await pressOpen(f0);
const c0App = await onDisp(x.display, authFile), c0Decoy = await onDisp(decoy, dauth);
ok(gateOf(f0.pid) && gateOf(c0Decoy) && !c0App, `③ CONTROL (today): the session bus's portal draws the chooser on the DECOY main desktop ${decoy} (${c0Decoy}), not on the app's ${x.display} (${c0App})`);
term(f0.c);
await run(bin('xdotool'), ['key', 'Escape'], { ...process.env, DISPLAY: decoy, XAUTHORITY: dauth });
await sleep(800);
}   // formed.ok — today's control (guarded, not re-indented)
if (CHROME) { // a warm-up launch takes Chrome's ONE-TIME first-run windows in this HOME (terms, then a bare "Google Chrome" first-run window) — the control and the fix then start alike
  const wu = await chromeLeg(xenv, 'warmup');   // r12669: handed NO bus — it only takes Chrome's one-time first-run windows
  await endChrome(wu);
  await run(bin('xdotool'), ['key', 'Escape'], { ...process.env, DISPLAY: decoy, XAUTHORITY: dauth });
  await sleep(600);
}
const ch0 = CHROME && formed.ok && OWN_BUS ? await chromeLeg(xenv, 'control', OWN_BUS) : null;   // r12669: the suite's own proven bus, by name
if (CHROME && !formed.ok) skip(`③ CONTROL (the owner's Chrome) NOT FORMED — ${formed.why} (PARTIAL on this machine: the FIX legs are judged)`);
else if (CHROME && !OWN_BUS) skip('③ CONTROL (the owner\'s Chrome) NOT FORMED — no bus this run can show is its own to hand it (r12669: never a bus found in the environment of whoever starts the suite) (PARTIAL on this machine: the FIX legs are judged)');
else if (!ch0) skip('③ no google-chrome on this machine (the browser legs)');
else {
  ok(gateOf(ch0.pressed.ok) && gateOf(ch0.onDecoy) && !ch0.onApp, `③ CONTROL (the owner's Chrome): the file input pressed (${ch0.pressed.by}) ⇒ the session's portal maps "${ch0.onDecoy}" on the DECOY main desktop, nothing on the app display`, ch0.pressed);
  await endChrome(ch0);
  await run(bin('xdotool'), ['key', 'Escape'], { ...process.env, DISPLAY: decoy, XAUTHORITY: dauth });
  await sleep(600);
}
// the fix: the app's own bus + portal on its display
const a11y = await D.a11yBusAddress({ env: process.env });
const plan = M.portalPlan({ dir: path.join(S, 'app1'), display: x.display, authFile, bins: pb, a11y, why: 'row' });
const pc = plan.ok ? await D.startPortalBus({ plan, env: xenv, logFd: fs.openSync(path.join(S, 'portal.log'), 'a') }).catch((e) => ({ error: e.message })) : { error: plan.why };
ok(gateOf(pc) && gateOf(pc.pid) && !pc.error, `③ the companion bus listens at ${plan.address} (a11y ${a11y ? 'the suite\'s' : 'unknown'})`, pc && pc.error);
if (!pc || pc.error) done();
kids.add(pc); recs.set(pc, holdGroup(pc));
const f1 = await fixture({ ...xenv, ...plan.appEnv });
await pressOpen(f1);
const c1App = await onDisp(x.display, authFile), c1Decoy = await onDisp(decoy, dauth);
ok(gateOf(c1App) && !c1Decoy, `③ FIX: the app's own portal draws the chooser ON THE APP'S DISPLAY ${x.display} (${c1App}), the decoy has none (${c1Decoy})`);
const rows = await windowsNow();
const p3 = R.pixelPlan(rows);
const chooser = rows.find((w) => w.title === 'Open' && w.mapped);
ok(gateOf(p3.ok) && gateOf(chooser) && gateOf(p3.members.some((m) => m.id === chooser.id)) && p3.members[p3.members.length - 1].id === chooser.id, `③ the screenshot plan composes the portal's chooser, on top (${p3.members.length} members)`, rows.map((w) => `${w.title}:${w.mapped}`));
const sh3 = p3.ok ? await shot(p3, 'portal-plan') : { ok: false };
ok(gateOf(sh3.ok) && sh3.lit > 0, `③ its image is lit (${sh3.lit}/${sh3.sampled})`);
if (process.env.VS_PORTAL_PNG_DIR && viewerDisplay) {
  const out = path.join(process.env.VS_PORTAL_PNG_DIR, 'pane-dialog.png');
  const g = await run('python3', ['-c', "import sys,gi; gi.require_version('Gdk','3.0'); from gi.repository import Gdk; w=Gdk.get_default_root_window(); p=Gdk.pixbuf_get_from_window(w,0,0,w.get_width(),w.get_height()); p.savev(sys.argv[1],'png',[],[])", out], { ...process.env, DISPLAY: viewerDisplay, XAUTHORITY: viewerAuth });
  console.log(`  (pane PNG: the xpra client's own display ${viewerDisplay} → ${out} ${g.err ? 'FAILED ' + g.errOut.trim().split('\n').pop() : 'written'})`);
}
const census = () => { D.refreshSessions(); return D.sessionCensus([pc.pid], { fresh: true }); };
const members = census();
// B-a2fc (主开发 r16009): each member's start is read, THEN the session is listed once more: an identity is a member's only when the later listing names it
const memberBorn = members.map((p) => idOf(p)).filter(Boolean), listedAgain = new Set(census()), memberIds = memberBorn.filter((id) => listedAgain.has(id.pid));
const comm = (p) => { try { return fs.readFileSync(`/proc/${p}/comm`, 'utf8').trim(); } catch { return '?'; } };
const portalPids = members.filter((p) => /^xdg-desktop-por/.test(comm(p)));
ok(portalPids.length >= 2, `③ the bus ACTIVATED the portal + its gtk backend IN ITS OWN SESSION: ${members.map((p) => comm(p)).join(', ')}`);
const s4 = await WT.snapshotTarget({ pids: [f1.pid, ...members], env: process.env, wallMs: 20000 });
const d3 = s4.ok ? WT.dialogFirst(s4.snapshot.nodes) : null;
ok(gateOf(s4.ok) && gateOf(d3) && gateOf(d3.dialog) && d3.dialog.name === 'Open', '③ the tree (app + companion pids, the user\'s a11y bus) names it: ' + (s4.ok ? WT.dialogHead(d3.dialog) : s4.why));
const picked = path.join(S, 'home', 'picked-by-portal.txt'); fs.writeFileSync(picked, 'x\n');
const answered3 = lineOf(f1.c, /ANSWER open (-?\d+) (\S*)/, 8000);
const kenv = { ...xenv, LC_ALL: 'C.UTF-8' };
await run(bin('xdotool'), ['search', '--name', '^Open$', 'windowfocus', '--sync'], kenv);
await run(bin('xdotool'), ['key', 'ctrl+l'], kenv); await sleep(300);
await run(bin('xdotool'), ['type', '--delay', '5', picked], kenv); await sleep(300);
await run(bin('xdotool'), ['key', 'Return'], kenv);
const ans3 = await answered3;
ok(gateOf(ans3) && Number(ans3[1]) === -3 && ans3[2] === picked, `③ the path typed into the app-display chooser reached the app (GTK answered ${ans3 && ans3[1]} "${ans3 && ans3[2]}")`);
if (CHROME) {
  // r12669: the plan's PRIVATE bus — the companion bus this suite started, its socket under the suite's own folder — by name; any other: none
  const planBus = plan.address === `unix:path=${path.join(S, 'app1', 'portal', 'bus')}` ? plan.address : null;
  const ch1 = await chromeLeg({ ...xenv, ...plan.appEnv }, 'fix', planBus);
  const crow = await windowsNow();
  const cplan = R.pixelPlan(crow);
  ok(gateOf(ch1.pressed.ok) && gateOf(ch1.onApp) && !ch1.onDecoy && gateOf(cplan.ok) && cplan.members.length >= 2, `③ FIX (Chrome on its own portal, pressed by ${ch1.pressed.by}): the chooser "${ch1.onApp}" maps ON THE APP'S DISPLAY, the decoy has none; the plan holds ${cplan.members.length} windows`, { pressed: ch1.pressed, rows: crow.map((w) => `${w.title}:${w.mapped}`) });
  const cm = census();
  const cs = await WT.snapshotTarget({ pids: [ch1.pid, ...cm], env: process.env, wallMs: 20000 });
  const cd = cs.ok ? WT.dialogFirst(cs.snapshot.nodes) : null;
  ok(gateOf(cs.ok) && gateOf(cd) && gateOf(cd.dialog) && cd.dialog.name === ch1.onApp && cd.nodes[0].ref === cd.dialog.ref, '③ the tree names Chrome\'s chooser FIRST: ' + (cs.ok && cd && cd.dialog ? WT.dialogHead(cd.dialog) : cs.why || 'no dialog'));
  if (process.env.VS_PORTAL_PNG_DIR && viewerDisplay) {
    const out = path.join(process.env.VS_PORTAL_PNG_DIR, 'pane-chrome.png');
    const g = await run('python3', ['-c', "import sys,gi; gi.require_version('Gdk','3.0'); from gi.repository import Gdk; w=Gdk.get_default_root_window(); p=Gdk.pixbuf_get_from_window(w,0,0,w.get_width(),w.get_height()); p.savev(sys.argv[1],'png',[],[])", out], { ...process.env, DISPLAY: viewerDisplay, XAUTHORITY: viewerAuth });
    console.log(`  (Chrome pane PNG → ${out} ${g.err ? 'FAILED' : 'written'})`);
  }
  await run(bin('xdotool'), ['key', 'Escape'], kenv);
  await endChrome(ch1);
}
// the keeper's teardown shape: the bus leader's session, signalled — then nothing of the companion is left
term(pc);
for (const id of memberIds) endKnown(id, `the companion's ${comm(id.pid)}`, 'SIGTERM');
await sleep(1500);
const alive = memberIds.filter((id) => PI.aliveIdentity(id)).map((id) => id.pid), portalIds = memberIds.filter((id) => portalPids.includes(id.pid));   // the list that is counted holds the portal and its backend too, or nothing was judged
const um = await D.unmountUnder(path.join(S, 'app1', 'portal'));
ok(alive.length === 0 && portalIds.length >= 2, `③ the companion dies with its session (${memberIds.length} of its ${members.length} read by number and start, the portal's ${portalIds.length} among them, ${alive.length} alive; FUSE mounts unmounted: ${um.length})`, alive.map((p) => `${p}:${comm(p)}`));
term(f1.c);
// r7304 / r7311 (lane bl-windows — the dead display sockets): its own processes end SIGTERM first (xpra ends its own Xvfb, which then
// removes its socket and lock), a bounded wait, the hard end only after — the exit hook's cleanup stays the last resort; then xpra's
// display files judged by the number and identity recorded at its start (kept while its Xvfb's own lock names a live server)
for (const c of kids) endChild(c, 'SIGTERM', { group: true });
{ const t = Date.now() + 5000; while (Date.now() < t && [...kids].some((c) => c.exitCode === null && c.signalCode === null)) await sleep(100); }
for (const c of kids) endChild(c, 'SIGKILL', { group: true });
{ const rest = await endRest([...kids].map((c) => [c, path.basename(String(c.spawnfile))])); ok(rest.ok, `B-a2fc: nothing this suite started runs on (${rest.held} of its own)`, rest); }
{ const r = await XL.removeEndedDisplayFiles({ display: x.display, serverPid: x.child.pid, serverStart: xStart }); if (r.removed && r.removed.length) console.log(`  · ${r.said}`); }
done();
