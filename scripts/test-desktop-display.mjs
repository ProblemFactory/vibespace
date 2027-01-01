#!/usr/bin/env node
// DESKTOP DISPLAY — machine facts (docs/design-desktop-apps.zh.md §6 row 2,
// P8-1, 2026-09-13): display allocation through -displayfd never collides
// (two back-to-back servers get two numbers, neither guessed), the Xauthority
// cookie file this module WRITES is one X clients and servers READ (a client
// with no entry for the display is refused, one with it is admitted), window
// enumeration on a real display finds a real xmessage/xterm/xlogo window
// with its name, and the xpra version probe parses a fake `xpra` on PATH
// (the real one when installed). Every leg that needs a binary SKIPs with the
// reason when it is absent. No fixed display number, no fixed port, no fixed
// /tmp name (scripts/scratch.mjs). Run: node scripts/test-desktop-display.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import { execFile, execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratch } from './scratch.mjs';
import { listensOf } from './lib/listens-of.mjs';
import { markTimedOut } from './lib/timed-out.mjs'; // the flake census r2: a wait that runs out SAYS so
import { mutantCopies, copiesCensus, sweepLegacy } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { noProcessPid } from './lib/no-process.mjs';   // 主开发 r11152: a planted process number no process can hold
import { endChild, endId, idOf, holdGroup } from './lib/ends-by-identity.mjs';   // r7311 (lane bl-windows): its own X servers ended SIGTERM first, by identity
import { heldEnds } from './lib/held-ends.mjs';
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const PA = require('../src/sock-path.js');
const PL = require('../src/proc-listen.js');
// r7304 / r7311 (lane bl-windows — the dead display sockets): every X server this suite starts ends SIGTERM first (it removes its own
// socket and lock), a bounded wait, the hard end only after — then its display files judged by the number and identity recorded at
// its start (src/x-display-leftovers.js: removed only when it died without them; xpra's own Xvfb holds its lock under ITS pid: kept)
const XL = require(path.join(repo, 'src/x-display-leftovers.js'));
const aliveId = (id) => { const now = id && idOf(id.pid); return !!now && String(now.starttime) === String(id.starttime); };
async function endOwnX(id, display, { members = [] } = {}) {
  if (!id) return null;
  endId(id, 'SIGTERM', { group: true }); for (const m of members) endId(m, 'SIGTERM');
  const t = Date.now() + 3000; while (Date.now() < t && [id, ...members].some(aliveId)) await sleep(100);
  endId(id, 'SIGKILL', { group: true }); for (const m of members) endId(m, 'SIGKILL');
  return display ? XL.removeEndedDisplayFiles({ display, serverPid: id.pid, serverStart: id.starttime }) : null;
}
// §5 (f)'s pre-fix recipe is a patched copy written OUTSIDE the tree
// (scripts/mutant-copy.mjs, `require` re-bound to the real path; it used to be
// src/vs-dd-mut-<pid>-life.js); the tree census at the end measures that.
const MUTDD = mutantCopies('ddisp', repo);
sweepLegacy(repo, ['src'], /^vs-dd-mut-(\d+)-/);   // what a pre-fix run stranded (dead PIDs only)


let pass = 0, fail = 0, skipped = 0;
const ok = (c, name, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log(`  ✓ ${name}`); } else { fail++; console.error(`  ✗ ${name}${extra !== undefined ? '\n    ' + (typeof extra === 'string' ? extra : JSON.stringify(extra)) : ''}`); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const { endHeld, endOwn } = heldEnds((name, r) => ok(false, name, r));   // an end that was not sent is a red of this suite, by name (B-a2fc, r15612)
const skip = (why) => { skipped++; console.log(`  ⚠ SKIP: ${why}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** «NEVER A HANG» IS A SETTLE (the flake census r2, 主开发 r4456): the promise settles within a generous bound, whose expiry is a NAMED line
 *  — never an upper time bound read off the answer (a loaded box's forks and timers add, the verdict is the same) */
const settles = (p, ms, what) => { let t; return Promise.race([Promise.resolve(p).finally(() => clearTimeout(t)), new Promise((r) => { t = setTimeout(() => r(markTimedOut(null, ms, what)), ms); })]); };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const run = (bin, args, env) => new Promise((res) => execFile(bin, args, { env, timeout: 5000, encoding: 'utf8' }, (err, stdout, stderr) => res({ err, stdout: String(stdout || ''), stderr: String(stderr || '') })));

const D = require('../src/desktop-display.js');
const ident = require('../src/cli-identity.js');
const dir = scratch('desktop-display');
fs.mkdirSync(dir, { recursive: true });
const cleanup = () => { try { fs.rmSync(dir, { recursive: true, force: true }); } catch {} };
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(1); });

console.log('§1 no-binary facts');
{
  let threw = null;
  try { D.assertLocal('remote-box', 'test'); } catch (e) { threw = e; }
  ok(gateOf(threw) && threw.code === 'unsupported-host' && verdictOf(/local-only/.test(threw.message)), 'a non-local hostId is REFUSED BY NAME (v1), never silently served locally');
  ok(verdictOf((() => { try { D.assertLocal(null); D.assertLocal(''); D.assertLocal('local'); return true; } catch { return false; } })()), 'null / "" / "local" are this machine');
}
{
  const env = { PATH: `${dir}/binA${path.delimiter}${dir}/binB` };
  fs.mkdirSync(`${dir}/binA`); fs.mkdirSync(`${dir}/binB`);
  fs.writeFileSync(`${dir}/binB/tool-x`, '#!/bin/sh\n', { mode: 0o755 });
  fs.writeFileSync(`${dir}/binA/not-exec`, '#!/bin/sh\n', { mode: 0o644 });
  let t = 0; const now = () => t;
  D.resetBinMemo();
  ok(D.binOnPath('tool-x', { env, now }) === `${dir}/binB/tool-x`, 'binOnPath walks PATH and returns the first EXECUTABLE file');
  ok(D.binOnPath('not-exec', { env, now }) === null, 'a non-executable file is not a binary');
  ok(D.binOnPath('absent', { env, now }) === null, 'absent ⇒ null');
  fs.writeFileSync(`${dir}/binA/absent`, '#!/bin/sh\n', { mode: 0o755 });
  ok(D.binOnPath('absent', { env, now }) === null, 'a NO is memoised for the recheck window (no stat storm)');
  t = 61000;
  ok(D.binOnPath('absent', { env, now }) === `${dir}/binA/absent`, 'a NO is re-checked after 60 s — a package install is seen without a restart');
  fs.unlinkSync(`${dir}/binB/tool-x`);
  t = 200000;
  ok(D.binOnPath('tool-x', { env, now }) === `${dir}/binB/tool-x`, 'a YES is remembered for good (a platform fact; hostCanIdentify\'s rule)');
  ok(D.binOnPath('../x', { env, now }) === null && D.binOnPath('a/b', { env, now }) === null && D.binOnPath('', { env, now }) === null, 'a name with a slash or empty is never looked up');
  D.resetBinMemo();
}
{
  const env = D.x11Env({ PATH: '/x', WAYLAND_DISPLAY: 'wayland-0', XDG_SESSION_TYPE: 'wayland', HOME: '/h' }, { display: ':42', authFile: '/a' });
  ok(env.WAYLAND_DISPLAY === D.NO_WAYLAND_DISPLAY && env.XDG_SESSION_TYPE === 'x11' && env.DISPLAY === ':42' && env.XAUTHORITY === '/a' && env.GDK_BACKEND === 'x11' && env.QT_QPA_PLATFORM === 'xcb' && env.HOME === '/h' && env.PATH === '/x', 'x11Env replaces the Wayland session with a display that cannot exist (§9) and pins DISPLAY/XAUTHORITY/XDG_SESSION_TYPE/GDK_BACKEND/QT_QPA_PLATFORM, keeping the rest');
}
{
  const cookie = D.newCookie();
  ok(gateOf(/^[0-9a-f]{32}$/.test(cookie)) && D.newCookie() !== cookie, 'a cookie is 16 random bytes hex, fresh each time');
  const e = D.xauthEntry({ display: ':7', cookieHex: cookie, host: 'box' });
  // family(2) addrlen(2) 'box' numlen(2) '7' namelen(2) 'MIT-MAGIC-COOKIE-1' datalen(2) 16
  ok(e.readUInt16BE(0) === 256 && e.readUInt16BE(2) === 3 && e.slice(4, 7).toString() === 'box' && e.readUInt16BE(7) === 1 && e.slice(9, 10).toString() === '7' && e.readUInt16BE(10) === 18 && e.slice(12, 30).toString() === 'MIT-MAGIC-COOKIE-1' && e.readUInt16BE(30) === 16 && e.length === 48, 'xauthEntry is the Xauthority binary layout (FamilyLocal, address, number, name, 16-byte data; big-endian u16 lengths)');
  const f = path.join(dir, 'Xauthority');
  D.writeXauthority(f, [{ display: '0', cookieHex: cookie, host: 'box' }, { display: ':5', cookieHex: cookie, host: 'box' }]);
  const st = fs.statSync(f);
  ok((st.mode & 0o777) === 0o600 && fs.readFileSync(f).length === 48 + 48, 'writeXauthority: mode 0600, one entry per display, replaced atomically (tmp+rename)');
  ok(!fs.existsSync(`${f}.${process.pid}.tmp`), 'no tmp file left behind');
}
{
  const sample = `
xwininfo: Window id: 0x1ff (the root window) (has no name)

  Root window id: 0x1ff (the root window) (has no name)
  Parent window id: 0x0 (none)
     2 children:
     0x200020 "xmessage": ("xmessage" "Xmessage")  300x100+10+10  +10+10
     0x400001 (has no name): ()  10x10+0+0  +0+0
`;
  const rows = D.parseWininfoTree(sample);
  ok(rows.length === 2 && rows[0].id === 0x200020 && rows[0].name === 'xmessage' && rows[0].instance === 'xmessage' && rows[0].cls === 'Xmessage' && rows[0].w === 300 && rows[0].h === 100 && rows[0].x === 10 && rows[0].y === 10 && rows[1].name === null, 'parseWininfoTree reads id / name / instance / class / geometry (captured `xwininfo -root -tree` output)', rows);
}

console.log('§2 real X: -displayfd allocation + the cookie + enumeration');
const facts = await D.hostFacts({});
ok(facts.hostId === 'local' && gateOf(facts.bins) && typeof facts.at === 'number', `hostFacts answers for this machine (${Object.entries(facts.bins).filter(([, v]) => v).map(([k]) => k).join(' ') || 'no X binaries'})`);
if (!facts.bins.Xvfb) skip('Xvfb is not on PATH — the real-display legs cannot run on this machine');
else {
  const cookie = D.newCookie();
  const auth = path.join(dir, 'Xauthority-real');
  D.writeXauthority(auth, [{ display: '0', cookieHex: cookie }]);
  const base = { PATH: process.env.PATH, HOME: process.env.HOME, WAYLAND_DISPLAY: process.env.WAYLAND_DISPLAY || 'wayland-0' };
  const xenv0 = D.x11Env(base, { display: ':0', authFile: auth });
  const a = await D.startXServer({ bin: 'Xvfb', binPath: facts.bins.Xvfb, authFile: auth, geometry: '640x480', env: xenv0 });
  const b = await D.startXServer({ bin: 'Xvfb', binPath: facts.bins.Xvfb, authFile: auth, geometry: '640x480', env: xenv0 });
  const kids = [a.child, b.child];
  try {
    ok(gateOf(/^:\d+$/.test(a.display)) && gateOf(/^:\d+$/.test(b.display)) && a.display !== b.display, `two servers back to back get two DIFFERENT displays from -displayfd (${a.display}, ${b.display}) — never a guessed :N`);
    ok(gateOf(D.pidAlive(a.pid)) && gateOf(D.pidAlive(b.pid)) && D.procStart(a.pid) > 0, 'both are alive and carry a starttime (the adoption identity)');
    ok(gateOf(D.sameProcess(a.pid, D.procStart(a.pid))) && !D.sameProcess(a.pid, 12345) && !D.sameProcess(999999, 1), 'sameProcess = pid AND starttime (a recycled pid says no; a dead pid says no)');
    D.writeXauthority(auth, [{ display: '0', cookieHex: cookie }, { display: a.display, cookieHex: cookie }]);
    if (!facts.bins.xdpyinfo) skip('xdpyinfo not on PATH — the cookie admission legs cannot run');
    else {
      const withB = await run(facts.bins.xdpyinfo, ['-display', b.display], D.x11Env(base, { display: b.display, authFile: auth }));
      ok(!!withB.err, `a client with NO entry for ${b.display} in the cookie file is REFUSED (the server enforces -auth)`);
      const withA = await run(facts.bins.xdpyinfo, ['-display', a.display], D.x11Env(base, { display: a.display, authFile: auth }));
      ok(!withA.err && verdictOf(/name of display/.test(withA.stdout)), `a client WITH the ${a.display} entry is admitted — and the server loaded the cookie from a placeholder ':0' entry written BEFORE it knew its number (the server ignores the display field)`);
      const noAuth = await run(facts.bins.xdpyinfo, ['-display', a.display], { PATH: process.env.PATH, DISPLAY: a.display });
      ok(!!noAuth.err, 'a client with no XAUTHORITY at all is refused');
    }
    const appBin = ['xmessage', 'xterm', 'xlogo'].map((n) => [n, D.binOnPath(n, { env: base })]).find(([, p]) => p);
    if (!appBin) skip('none of xmessage/xterm/xlogo on PATH — the enumeration leg cannot run');
    else {
      const [name, bin] = appBin;
      const args = name === 'xmessage' ? ['-geometry', '320x120+5+5', 'vs-display-probe'] : name === 'xterm' ? ['-geometry', '80x24+5+5', '-T', 'vs-display-probe'] : ['-geometry', '100x100+5+5'];
      const app = await D.startApp({ exec: bin, args, env: D.x11Env(base, { display: a.display, authFile: auth }) });
      kids.push(app);
      let found = null;
      for (let i = 0; i < 40 && !found; i++) {
        await sleep(150);
        const e = await D.enumerateWindows({ display: a.display, authFile: auth, env: base });
        found = e.ok ? e.windows.find((w) => w.mapped !== false && (w.name || w.cls || '').toLowerCase().includes(name === 'xlogo' ? 'xlogo' : 'vs-display-probe') || (w.cls || '').toLowerCase() === name) : null;
        if (!e.ok) { ok(false, `enumerateWindows failed: ${e.why}`); break; }
      }
      ok(!!found && found.w > 0 && found.h > 0, `enumerateWindows finds the real ${name} window on ${a.display} with a name/class and geometry (two spawns per call, whatever N)`, found);
      if (found && facts.bins.xdotool) ok(found.mapped === true, 'with xdotool present the window is reported MAPPED (the P9 target shape)');
      D.writeXauthority(auth, [{ display: '0', cookieHex: cookie }, { display: a.display, cookieHex: cookie }, { display: b.display, cookieHex: cookie }]);
      const other = await D.enumerateWindows({ display: b.display, authFile: auth, env: base });
      ok(gateOf(other.ok) && !other.windows.some((w) => (w.name || '').includes('vs-display-probe')), 'the other display does not see it (per-app isolation, DA2)');
      let threw = null;
      try { await D.enumerateWindows({ hostId: 'elsewhere', display: a.display, authFile: auth, env: base }); } catch (e) { threw = e; }
      ok(gateOf(threw) && threw.code === 'unsupported-host', 'enumerateWindows refuses a non-local host by name');
    }
    let bad = null;
    try { await D.startXServer({ bin: 'Xvfb', binPath: path.join(dir, 'no-such-X'), authFile: auth, env: xenv0, deadlineMs: 2000 }); } catch (e) { bad = e; }
    ok(gateOf(bad) && verdictOf(/failed to spawn|exited/.test(bad.message)), 'a bogus X binary REJECTS with the reason instead of hanging on the displayfd');
    if (!facts.bins.x11vnc) skip('x11vnc not on PATH — the picture-server leg cannot run');
    else {
      const port = await D.freePort();
      const t0 = Date.now();
      const v = await D.startX11vnc({ binPath: facts.bins.x11vnc, display: a.display, authFile: auth, rfbPort: port, env: D.x11Env(base, { display: a.display, authFile: auth }) });
      kids.push(v);
      const w = await D.waitForRfb(port, { child: v, deadlineMs: 8000 });
      ok(gateOf(w.ok) && verdictOf(/^RFB 003\.\d{3}$/.test(w.banner)), `x11vnc answers its RFB banner on a free loopback port (${w.banner}, ${Date.now() - t0} ms) — a READ probe, nothing written`, w);
      ok(D.listenerHeldBy(port, D.sessionCensus([v.pid])) === v.pid, 'and the 127.0.0.1 LISTEN socket on that port is HELD by x11vnc itself (listenerHeldBy over its session) — the identity the banner cannot give');
      const silent = await D.rfbBanner(port, 3000);
      ok(!!silent && verdictOf(/^RFB /.test(silent)), 'a second SILENT client also gets the banner (x11vnc\'s ~320 ms websocket sniff is inside the probe\'s patience)');
      ok((await D.rfbBanner(await D.freePort(), 500)) === null, 'a port nobody listens on ⇒ null (no hang)');
      const onV = await D.openPorts(D.sessionCensus([v.pid], { fresh: true }));
      ok(same(onV, [port]), 'on the road of a port it listens at that number alone, over IPv4 and IPv6', { onV, port });
      // (it stands on while the one at a file starts beside it: a move has two of them on one display)
      // the same server on a socket FILE — how an app's picture listens (RECIPES); the display stands, so this is also the keeper's move
      const pf = await D.pictureFile({ id: 'da-x11vnc-leg', tmpBase: dir });
      ok(pf.ok === true && pf.path.startsWith(`${dir}/`), 'a file for the picture, in the folder this run names', pf);
      const beside = await D.PICTURE_BESIDE['x-then-server']({ bins: { x11vnc: facts.bins.x11vnc }, sock: pf.path, authFile: auth, x11Env: (d) => D.x11Env(base, { display: d, authFile: auth }) }, a.display);
      const f = beside.child; kids.push(f);
      const wf = await D.waitForListen('rfb', pf.path, { child: f, deadlineMs: 8000 });
      ok(gateOf(wf.ok) && verdictOf(/^RFB 003\.\d{3}$/.test(wf.banner)), `x11vnc answers its RFB banner at the file (${wf.banner})`, wf);
      ok(D.listenerHeldBy(pf.path, D.sessionCensus([f.pid], { fresh: true })) === f.pid, 'the socket that listens at the file is HELD by x11vnc itself (/proc/net/unix)');
      ok(verdictOf(/^RFB /.test((await D.rfbBanner(pf.path, 3000)) || '')), 'a second caller at the file gets the banner too');
      const lf = listensOf(D.sessionCensus([f.pid], { fresh: true }));
      ok(lf.tcp.length === 0 && lf.unix.includes(pf.path), `its processes listen on NO port, IPv4 or IPv6 (${JSON.stringify(lf)})`, lf);
      ok((await D.openPorts(D.sessionCensus([f.pid], { fresh: true }))).length === 0, '…and the question the keeper asks after each start answers the same');
      v.kill('SIGTERM'); await sleep(400);
      ok(!D.pidAlive(v.pid), 'x11vnc dies on SIGTERM');
      ok(D.pidAlive(f.pid) && verdictOf(/^RFB /.test((await D.rfbBanner(pf.path, 3000)) || '')), 'the one at the file, started on the same display while the first one ran, answers on after the first one\'s end');
      f.kill('SIGTERM'); await sleep(400);
      // CONTROL: the one switch left out, on the road of a port (that road has -localhost: this computer alone): the question must find what the
      // switch is for. Asked only where nobody holds that number: one that another program holds would read as «no second port»
      const on5900 = async () => (await PL.listenSockets()).some((s) => s.port === 5900);
      const noV6 = !fs.existsSync('/proc/net/tcp6') || (() => { try { return fs.readFileSync('/proc/sys/net/ipv6/conf/all/disable_ipv6', 'utf8').trim() === '1'; } catch { return false; } })();
      if (noV6) skip('CONTROL (the switch left out): this machine has no IPv6, so there is no second port to find');
      else if (await on5900()) skip('CONTROL (the switch left out): another program of this machine listens on 5900');
      else {
        const bare = MUTDD.load('src/desktop-display.js', editAnchor(fs.readFileSync(path.join(repo, 'src/desktop-display.js'), 'utf8'), "? ['-rfbportv6', '0'] : []", '? [] : []', 'src/desktop-display.js'), 'second-port');
        const cport = await D.freePort(), c = await bare.startX11vnc({ binPath: facts.bins.x11vnc, display: a.display, authFile: auth, rfbPort: cport, env: D.x11Env(base, { display: a.display, authFile: auth }) });
        kids.push(c);
        const cw = await D.waitForRfb(cport, { child: c, deadlineMs: 8000 }), open = await D.openPorts(D.sessionCensus([c.pid], { fresh: true })), taken = !open.includes(5900) && await on5900();
        c.kill('SIGTERM'); await sleep(400);
        if (taken) skip('CONTROL (the switch left out): another program of this machine took 5900 meanwhile');
        else ok(gateOf(cw.ok) && same(open, [5900, cport]), 'CONTROL: with that one switch left out the question finds a second port', { open, cport });
      }
    }
  } finally {
    for (const k of kids) { try { k.kill('SIGTERM'); } catch {} }
    await sleep(400);
    for (const k of kids) { if (D.pidAlive(k.pid)) { try { k.kill('SIGKILL'); } catch {} } }
    await sleep(200);
    ok(verdictOf(kids.every((k) => !D.pidAlive(k.pid))), 'every process this suite started is gone (no orphan X server)');
  }
}

console.log('§3 the xpra version probe');
{
  const fakeBin = path.join(dir, 'fakebin');
  fs.mkdirSync(fakeBin, { recursive: true });
  fs.writeFileSync(path.join(fakeBin, 'xpra'), '#!/bin/sh\necho "xpra v6.5.3"\n', { mode: 0o755 });
  const env = { PATH: `${fakeBin}${path.delimiter}${process.env.PATH}` };
  D.resetBinMemo();
  const v = await D.xpraVersion({ env });
  ok(gateOf(v) && v.version === '6.5.3' && v.error === null, 'a fake `xpra --version` on PATH parses to 6.5.3 (the probe leg the real binary will take)', v);
  const f2 = await D.hostFacts({ env });
  ok(f2.bins.xpra === path.join(fakeBin, 'xpra') && gateOf(f2.xpra) && f2.xpra.version === '6.5.3', 'hostFacts carries the xpra path AND its version');
  D.resetBinMemo();
  const real = D.binOnPath('xpra', { env: process.env });
  if (!real) skip('the real xpra is not installed on this box (apt has no candidate here) — the fake-binary leg above stands in; the fleet image adds the package');
  else { const rv = await D.xpraVersion({ binPath: real, env: process.env }); ok(gateOf(rv) && verdictOf(/^\d+\.\d+/.test(rv.version || '')), `the real xpra reports a version (${rv && rv.version})`, rv); }
  D.resetBinMemo(); // the real-binary probe above memoised the real path (a YES is remembered for good) — this leg is env-isolated
  ok((await D.xpraVersion({ env: { PATH: dir } })) === null, 'no xpra anywhere ⇒ null (a rung nobody can run)');
}

console.log('§4 r2 — spawns are awaited, a probe is not a guarantee, a socket has an owner, a session is a set');
{
  // (a) a missing binary is a NAMED rejection, never an uncaught 'error'
  let uncaught = null; const onU = (e) => { uncaught = e; }; process.on('uncaughtException', onU);
  let rejected = null;
  try { await D.startApp({ exec: path.join(dir, 'no-such-app'), args: [], env: { PATH: process.env.PATH } }); } catch (e) { rejected = e; }
  await sleep(50);
  process.off('uncaughtException', onU);
  ok(gateOf(rejected) && rejected.code === 'spawn-failed' && gateOf(/ENOENT/.test(rejected.message)) && uncaught === null, 'startApp on a missing binary REJECTS (spawn-failed, ENOENT named) — no uncaught exception', rejected && rejected.message);
  let rej2 = null;
  try { await D.startX11vnc({ binPath: path.join(dir, 'no-such-x11vnc'), display: ':999', authFile: '/dev/null', rfbPort: 1, env: { PATH: process.env.PATH } }); } catch (e) { rej2 = e; }
  ok(gateOf(rej2) && rej2.code === 'spawn-failed' && verdictOf(/x11vnc/.test(rej2.message)), 'startX11vnc on a missing binary rejects by name too', rej2 && rej2.message);
  let rej3 = null;
  try { await D.startWindowManager({ bins: { xfwm4: path.join(dir, 'no-such-wm') }, env: { PATH: process.env.PATH } }); } catch (e) { rej3 = e; }
  ok(gateOf(rej3) && rej3.code === 'exec-vanished', 'startWindowManager re-stats the WM path first and refuses a vanished one by name (exec-vanished)', rej3 && rej3.message);
  const { child, spawned } = D.spawnDetached('sleep', ['5'], { env: { PATH: process.env.PATH } });
  const c = await spawned;
  ok(c === child && child.listenerCount('error') >= 1, "a spawned child keeps a permanent 'error' listener (a later error is never an uncaught exception)");
  try { child.kill('SIGKILL'); } catch {}
  // (b) a memoised YES is a PROBE answer: assertExecutable re-stats and forgets a refuted one
  const bin = path.join(dir, 'binC'); fs.mkdirSync(bin, { recursive: true });
  fs.writeFileSync(path.join(bin, 'vanisher'), '#!/bin/sh\n', { mode: 0o755 });
  D.resetBinMemo();
  const env = { PATH: bin };
  const p = D.binOnPath('vanisher', { env });
  fs.unlinkSync(path.join(bin, 'vanisher'));
  ok(D.binOnPath('vanisher', { env }) === p, 'CONTROL: after the file is gone the memo still answers YES (a platform fact, remembered for good)');
  let threw = null;
  try { D.assertExecutable(p, 'vanisher'); } catch (e) { threw = e; }
  ok(gateOf(threw) && threw.code === 'exec-vanished' && verdictOf(/no longer an executable/.test(threw.message)), 'assertExecutable at spawn time refuses it by name', threw && threw.message);
  ok(D.binOnPath('vanisher', { env }) === null, 'and FORGOT the memo, so the next probe answers NO (a package removal is seen)');
  D.resetBinMemo();
  // (c) who holds a listening socket — on the exact address the bridge connects to
  const own = net.createServer(); await new Promise((r) => own.listen(0, '127.0.0.1', r));
  const port = own.address().port;
  ok(gateOf(Number.isInteger(D.listenerInode(port))) && D.listenerHeldBy(port, [process.pid]) === process.pid, 'listenerHeldBy finds OUR pid holding our 127.0.0.1 listener (inode from /proc/net/tcp ↔ /proc/<pid>/fd)');
  ok(D.listenerHeldBy(port, [1, 999999]) === null, 'a candidate set that does not hold it ⇒ null (a stranger listens)');
  own.close();
  // The [::1]-only port must ALSO be free on IPv4 at assertion time — under the gate's concurrency the
  // kernel happily hands a v6 ephemeral number that some other suite holds on 127.0.0.1 (2.369.156 r4:
  // one such collision made this leg red inside the fast gate while green standalone). The precondition
  // is proved INDEPENDENTLY of the function under test: a 127.0.0.1 bind on the same number must succeed.
  let v6 = null, p6 = 0;
  for (let attempt = 0; attempt < 8 && !v6; attempt++) {
    const cand = net.createServer(); await new Promise((r) => cand.listen(0, '::1', r));
    const port = cand.address().port;
    const v4free = await new Promise((r) => { const probe = net.createServer(); probe.once('error', () => r(false)); probe.listen(port, '127.0.0.1', () => probe.close(() => r(true))); });
    if (v4free) { v6 = cand; p6 = port; } else cand.close();
  }
  ok(!!v6, 'found an [::1] ephemeral port that is free on 127.0.0.1 (precondition, proved by a v4 bind)');
  ok(gateOf(v6) && D.listenerInode(p6) === null && D.listenerHeldBy(p6, [process.pid]) === null, 'an [::1]-only listener is NOT a 127.0.0.1 listener (the measured x11vnc race shape: same number, wrong family)');
  if (v6) v6.close();
  ok(D.listenerInode(await D.freePort()) === null, 'a port nobody listens on ⇒ null');
  // (c2) the same question of a socket FILE (/proc/net/unix)
  const ufile = path.join(dir, 'own.sock');
  const usrv = net.createServer((c) => c.end('RFB 003.008\n')); await new Promise((r) => usrv.listen(ufile, r));
  ok(gateOf(D.fileListenerInodes(ufile).length === 1) && D.listenerHeldBy(ufile, [process.pid]) === process.pid && D.listenerHeldBy(ufile, [1, 999999]) === null, 'listenerHeldBy finds OUR pid holding the socket that listens at a file; a candidate set without it ⇒ null');
  ok(verdictOf([ufile.slice(0, -1), `${ufile}x`, path.basename(ufile)].every((f) => D.fileListenerInodes(f).length === 0)), 'only the whole path is that file: a shorter one, a longer one and its last part alone ⇒ null');
  const caller = net.connect(ufile); await new Promise((r) => caller.once('data', r));
  ok(D.listenerHeldBy(ufile, [process.pid]) === process.pid, 'a caller\'s own end carries the same path in the table and is not taken for the listener');
  caller.destroy(); await new Promise((r) => usrv.close(r));
  ok(D.fileListenerInodes(ufile).length === 0 && (await D.rfbBanner(ufile, 300)) === null, 'nobody listens any more ⇒ null, and the banner read answers null (no hang)');
  // two listeners of one path: a server whose file was taken away listens on, and another took the name — each is found, whatever the table's order
  const two = path.join(dir, 'two.sock'), twoJs = path.join(dir, 'two.cjs'); fs.writeFileSync(twoJs, "require('net').createServer(() => { }).listen(process.argv[2], () => console.log('up')); setInterval(() => { }, 1000);\n");
  const first = spawn(process.execPath, [twoJs, two], { stdio: ['ignore', 'pipe', 'ignore'] }); await new Promise((r) => { first.stdout.once('data', r); first.once('exit', r); });
  fs.unlinkSync(two); const later = net.createServer(() => { }); await new Promise((r) => later.listen(two, r));
  ok(D.fileListenerInodes(two).length === 2 && D.listenerHeldBy(two, [process.pid]) === process.pid && D.listenerHeldBy(two, [first.pid]) === first.pid && D.listenerHeldBy(two, [1]) === null, 'two listeners of one path (the first one\'s file was taken away): each is found by its own process', { rows: D.fileListenerInodes(two).length });
  endChild(first); await new Promise((r) => later.close(r));
  // (c3) WHERE THE FILE IS PUT: made, verified, proven by a socket of our own; the next folder where one does not hold; by name where none does
  const base1 = path.join(dir, 'pf1'), base2 = path.join(dir, 'pf2'); fs.mkdirSync(base1); fs.mkdirSync(base2);
  const uid = process.getuid();
  const p1 = await D.pictureFile({ id: 'da-one', env: { TMPDIR: base2 }, tmpBase: base1 });
  ok(p1.ok === true && p1.path === path.join(base1, `.vs-pic-${uid}`, 'da-one.sock') && (fs.statSync(path.dirname(p1.path)).mode & 0o777) === 0o700 && !fs.existsSync(p1.path), 'the first folder, made 0700; the proving socket went away with its file', p1);
  fs.mkdirSync(path.join(dir, 'planted')); const base3 = path.join(dir, 'pf3'); fs.mkdirSync(base3); fs.symlinkSync(path.join(dir, 'planted'), path.join(base3, `.vs-pic-${uid}`));
  const p2 = await D.pictureFile({ id: 'da-two', env: { TMPDIR: base2 }, tmpBase: base3 });
  ok(p2.ok === true && p2.via === 'tmpdir' && p2.path.startsWith(`${base2}/`) && fs.readdirSync(path.join(dir, 'planted')).length === 0, 'a folder that is a planted link is passed over for the next one, and nothing was written through it', p2);
  const p3 = await D.pictureFile({ id: 'da-three', env: { TMPDIR: base3 }, tmpBase: base3 });
  ok(p3.ok === false && verdictOf(/^no folder for the app's picture could be used — .*SYMLINK.* — put one of them right, then open the app again$/.test(p3.why)), 'no folder that holds ⇒ refused by name: which one, why, and what to do', p3);
  const left = path.join(base1, `.vs-pic-${uid}`, 'da-four.sock'); await new Promise((r) => { const s = net.createServer(); s.listen(left, () => { const alias = `${left}.keep`; fs.linkSync(left, alias); s.close(() => { fs.renameSync(alias, left); r(); }); }); });
  const p4 = await D.pictureFile({ id: 'da-four', env: { TMPDIR: base2 }, tmpBase: base1 });
  ok(p4.ok === true && p4.path === left && !fs.existsSync(left), 'the file an earlier life of the same app left behind is taken away, and the name serves again', p4);
  // (d) the session census + marker + sample
  const marker = 'VIBESPACE_DESKTOP_APP=da-display-suite';
  const lead = spawn('sh', ['-c', 'sleep 30 & exec sleep 30'], { detached: true, stdio: 'ignore', env: { PATH: process.env.PATH, VIBESPACE_DESKTOP_APP: 'da-display-suite' } });
  const leadG = holdGroup(lead); lead.unref(); await sleep(200);   // its group by its record, in the spawn's own run
  ident.resetProcTables();
  const members = D.sessionMembers(lead.pid);
  ok(ident.readSid(lead.pid) === lead.pid && members.length === 2 && verdictOf(members.includes(lead.pid)), `a detached leader is its own session (sid == pid) and the census holds it + the child it forked (${members.join(', ')})`);
  const kid = members.find((m) => m !== lead.pid);
  ok(gateOf(D.environHas(kid, marker)) && !D.environHas(kid, 'VIBESPACE_DESKTOP_APP=other') && !D.environHas(noProcessPid(0), marker), 'the forked child INHERITED the session marker; a different id / a dead pid do not carry it');
  const ss = await D.sessionSample(members);
  ok(gateOf(ss) && ss.pids === 2 && ss.memBytes > 0 && ss.memMetric === 'pss' && ss.rssBytes >= ss.memBytes && verdictOf(Number.isFinite(ss.cpuTicks)), `sessionSample sums the members (2 pids answered, ΣPss ${ss && ss.memBytes} ≤ ΣVmRSS ${ss && ss.rssBytes} — shared pages counted once)`, ss);
  ok(await D.sessionSample([]) === null && await D.sessionSample([noProcessPid(0)]) === null, 'no member answers ⇒ null (no evidence, never zero)');
  const plain = spawn('sleep', ['30'], { stdio: 'ignore' });
  ok(D.sessionMembers(plain.pid).length === 0, 'a NON-detached child is not a session leader — its own pid names no session');
  plain.kill('SIGKILL');
  ok(D.sessionCensus([lead.pid, null, lead.pid]).length === 2, 'sessionCensus unions leaders, skips falsy, dedups');
  endHeld(leadG, 'the detached leader and the child it forked');
  const noproc = path.join(dir, 'noproc'); fs.mkdirSync(noproc, { recursive: true });
  ident.resetProcTables();
  ok(ident.readSid(process.pid, { procRoot: noproc }) === null && ident.sessionMembers(process.pid, { procRoot: noproc }).length === 0, 'BOUNDARY: a root with no procfs answers null / [] = no evidence (no `ps` rung on purpose — desktop apps are a /proc-machine feature in v1)');
  ident.resetProcTables();
  // (d′) r3 — the sample counts REAPED work, an unrecorded identity is not proven, the marker census, refreshSessions
  {
    const comm = (pid) => { try { const s = fs.readFileSync(`/proc/${pid}/stat`, 'utf8'); return s.slice(s.indexOf('(') + 1, s.lastIndexOf(')')); } catch { return null; } };
    // a parent that runs a ~0.4 s CPU burner in a CHILD, reaps it, then execs into sleep (cutime survives exec)
    const parent = spawn('sh', ['-c', 'sh -c "i=0; while [ \\$i -lt 600000 ]; do i=\\$((i+1)); done"; exec sleep 30'], { detached: true, stdio: 'ignore' }); parent.unref();
    const t0 = Date.now(); while (comm(parent.pid) !== 'sleep' && Date.now() - t0 < 15000) await sleep(50);
    const ps = D.procSample(parent.pid);
    ok(gateOf(ps) && ps.reapedTicks >= 10 && ps.cpuTicks < 5, `procSample carries reapedTicks: a parent that reaped a CPU-burning child reads own ${ps && ps.cpuTicks} / reaped ${ps && ps.reapedTicks} ticks (${Date.now() - t0} ms)`, ps);
    const ss = await D.sessionSample([parent.pid]);
    ok(gateOf(ss) && ss.cpuTicks >= (ps ? ps.reapedTicks : 1e9), `sessionSample COUNTS the reaped work (${ss && ss.cpuTicks} ticks); the round-2 live-only sum read ${ps && ps.cpuTicks}`);
    ok(D.sameProcess(parent.pid, null) === false && D.sameProcess(parent.pid, undefined) === false && D.sameProcess(parent.pid, D.procStart(parent.pid)) === true, 'sameProcess: a null/undefined recorded starttime is NOT proven (false for a LIVE pid — round 2 answered liveness); the real starttime is');
    ok(D.sameProcess(parent.pid, D.procStart(parent.pid), { procRoot: noproc }) === false, 'BOUNDARY: with no readable /proc a recorded starttime cannot be checked now ⇒ false (no evidence is not a yes)');
    // the marker census: one walk, only the ids asked
    const mk = (id) => { const c = spawn('sleep', ['30'], { detached: true, stdio: 'ignore', env: { PATH: process.env.PATH, VIBESPACE_DESKTOP_APP: id } }); c.unref(); return c; };
    const a1 = mk('da-census-a'), a2 = mk('da-census-a'), b1 = mk('da-census-b');
    await sleep(200);
    const c1 = await D.markerCensus('VIBESPACE_DESKTOP_APP', ['da-census-a']);
    ok(c1.size === 1 && [...(c1.get('da-census-a') || [])].sort((x, y) => x - y).join() === [a1.pid, a2.pid].sort((x, y) => x - y).join(), `markerCensus answers ONLY the ids it was asked: both A pids (${a1.pid}, ${a2.pid}); B — alive and marked — is not in the map`, [...c1]);
    const c2 = await D.markerCensus('VIBESPACE_DESKTOP_APP', ['da-census-a', 'da-census-b', 'da-census-none']);
    ok(c2.size === 2 && c2.get('da-census-b').length === 1 && c2.get('da-census-b')[0] === b1.pid && !c2.has('da-census-none'), 'both ids ⇒ both keys with their own pids; an id nobody carries is ABSENT (never an empty array)');
    ok((await D.markerCensus('VIBESPACE_DESKTOP_APP', [])).size === 0 && (await D.markerCensus('VIBESPACE_DESKTOP_APP', ['da-census-a'], { procRoot: noproc })).size === 0, 'no ids ⇒ nothing walked; no /proc ⇒ empty (no evidence)');
    const t1 = process.hrtime.bigint(); await D.markerCensus('VIBESPACE_DESKTOP_APP', ['da-census-a']); const censusMs = Number(process.hrtime.bigint() - t1) / 1e6;
    console.log(`  (marker census over /proc: ${censusMs.toFixed(1)} ms, in a process of its own — asked once, at boot)`);
    // refreshSessions: a leader spawned AFTER the memoised walk is visible only once the table is rebuilt
    ident.resetProcTables(); D.sessionMembers(a1.pid);
    const late = spawn('sleep', ['30'], { detached: true, stdio: 'ignore' }); late.unref(); await sleep(150);
    ok(D.sessionMembers(late.pid).length === 0, 'CONTROL: a leader spawned after the memoised walk is not in the memo');
    D.refreshSessions();
    ok(D.sessionMembers(late.pid).length === 1 && D.sessionMembers(late.pid)[0] === late.pid, 'refreshSessions rebuilds the session table: now it is (the teardown pays this ONCE for all four parts)');
    for (const c of [parent, a1, a2, b1, late]) endOwn(c, 'a process of the census legs');
    ident.resetProcTables();
  }
  // (e) the bring-up table names every recipe the PURE table can ask for
  const M = require('../src/desktop-apps.js');
  for (const b of M.DISPLAY_BACKENDS) for (const g of b.needs) { const via = g.join('+'); const name = M.recipeFor(b.id, via); ok(typeof D.RECIPES[name] === 'function', `${b.id} via ${via} ⇒ recipe ${name} is a function in desktop-display.RECIPES`); }
  ok(gateOf(Object.isFrozen(D.RECIPES)) && gateOf(Object.isFrozen(D.X_SERVER_ARGS)) && typeof D.X_SERVER_ARGS.Xvfb === 'function' && typeof D.X_SERVER_ARGS.Xvnc === 'function', 'RECIPES and X_SERVER_ARGS are frozen tables (a new X server / rung is a row, not a branch)');
  let unknown = null;
  try { await D.startXServer({ bin: 'Xnope', binPath: '/x', authFile: '/a', env: {} }); } catch (e) { unknown = e; }
  ok(gateOf(unknown) && unknown.code === 'unknown-x-server', 'an X server the table does not name is a named rejection (unknown-x-server)');
}

console.log('§5 THE XPRA RUNG (P8-2, 2026-09-21): the argv table, the HTTP listen probe, the www-dir fact, the seamless-window filter, ONE REAL BRING-UP');
{
  // (a) the argv table — every flag chosen against `xpra start --help` on 6.5.3 and pinned by name
  const args = D.XPRA_ARGS({ sock: '/tmp/.vs-pic-1/da-x.sock', dir: '/tmp/vs-app-x' });
  const onPort = D.XPRA_ARGS({ port: 4321, dir: '/tmp/vs-app-x' });
  const has = (f) => args.includes(f);
  ok(args[0] === 'start' && gateOf(has('--daemon=no')) && gateOf(has('--displayfd=3')) && gateOf(has('--use-display=no')) && gateOf(has('--html=on')) && gateOf(has(`--bind=/tmp/.vs-pic-1/da-x.sock,${D.XPRA_BIND_REFUSALS}`)) && verdictOf(!args.some((a) => /^--bind-/.test(a)) && args.filter((a) => /^--bind=/.test(a)).length === 1), 'xpra start: not daemonised (the keeper owns the pid), the display on fd 3, its OWN Xvfb, the html5 client on ONE socket file, no port of any kind');
  ok(gateOf(onPort.includes(`--bind-tcp=127.0.0.1:4321,${D.XPRA_BIND_REFUSALS}`)) && onPort.includes('--bind=none') && same(onPort.filter((a) => !/^--bind/.test(a)), args.filter((a) => !/^--bind/.test(a))), 'without a file (an older hub asked for a port): one loopback port and no file, every other argument the same');
  ok(verdictOf(['stop', 'exit', 'detach', 'run', 'info', 'screenshot', 'print'].every((r) => D.XPRA_BIND_REFUSALS.split(',').includes(`${r}=no`))), `the socket refuses every hello request that acts on (or reads out) the session: ${D.XPRA_BIND_REFUSALS}`);
  ok(gateOf(has('--socket-dir=/tmp/vs-app-x/xpra')) && gateOf(has('--sessions-dir=/tmp/vs-app-x/xpra')) && verdictOf(has('--pidfile=/tmp/vs-app-x/xpra/server.pid')), 'socket/sessions/pid files live under the app dir (never ~/.xpra or $XDG_RUNTIME_DIR/xpra)');
  ok(gateOf(has('--resize-display=yes')) && gateOf(has('--clipboard=yes')) && verdictOf(has('--clipboard-direction=both')), 'the virtual screen follows the client; clipboard both ways');
  for (const f of ['--notifications=no', '--audio=no', '--pulseaudio=no', '--speaker=disabled', '--microphone=disabled', '--printing=no', '--webcam=no', '--file-transfer=no', '--open-files=no', '--open-url=no', '--system-tray=no', '--bell=no', '--mdns=no', '--systemd-run=no', '--dbus=no', '--dbus-launch=no', '--dbus-control=no', '--input-method=none', '--start-new-commands=no', '--shell=no', '--opengl=no', '--splash=no', '--remote-logging=no', '--http-scripts=off', '--sharing=yes', '--lock=no', '--exit-with-children=no', '--terminate-children=no']) ok(verdictOf(has(f)), `${f} (off by name)`);
  ok(!args.some((a) => /^--start(-child)?=/.test(a)) && !has('--commands=no'), 'xpra starts NOTHING (the keeper spawns the app as its own leader) and --commands stays on (measured: `no` disables --start too)');
  ok(!has('--mmap=no'), 'NO --mmap=no (measured on 6.5.3: it blocks xpra.net.mmap in sys.modules and every client is then answered "connection error / error accepting new connection")');
  ok(gateOf(args.some((a) => /^--xvfb=Xvfb -screen 0 4096x2304x24 /.test(a) && /-nolisten tcp/.test(a) && /-auth \$XAUTHORITY/.test(a))) && D.XPRA_GEOMETRY_MAX === '4096x2304', 'the Xvfb framebuffer is capped at 4096x2304 (the RSS: 98 MB vs 192 MB at the 8192x4096 default) with tcp off and the cookie file');
  ok(gateOf(has('--dpi=96')) && gateOf(D.XPRA_ARGS({ port: 1, dir: '/d', dpi: 144 }).includes('--dpi=144')) && gateOf(D.XPRA_ARGS({ port: 1, dir: '/d', dpi: 'x' }).includes('--dpi=96')) && verdictOf(D.XPRA_ARGS({ port: 1, dir: '/d', dpi: 9999 }).includes('--dpi=96')), 'HiDPI: --dpi = the display\'s font dpi (96 × scale / GDK_SCALE), spelled ALWAYS (96 by default; junk ⇒ 96) — never left to a client');
  ok(verdictOf(D.PROBE_BINS.includes('xrdb')), 'xrdb is a probed binary (the keeper merges the scale\'s X resources through it)');
  ok(gateOf(Object.isFrozen(D.LISTEN_PROBES)) && typeof D.LISTEN_PROBES.rfb === 'function' && typeof D.LISTEN_PROBES.http === 'function', 'LISTEN_PROBES is a frozen table: rfb (the banner) and http (xpra) — a recipe names its kind, the keeper never spells it');
  // (b) the HTTP probe + waitForListen against a tiny server, and the unknown kind
  const httpSrv = (await import('node:http')).createServer((req, res) => { res.statusCode = 200; res.end('hi'); });
  const hp = await new Promise((r) => httpSrv.listen(0, '127.0.0.1', () => r(httpSrv.address().port)));
  ok((await D.httpProbe(hp)) === 200 && (await D.portAnswers('http', hp)) === true && (await D.waitForListen('http', hp, { deadlineMs: 2000 })).ok === true, 'httpProbe / portAnswers(http) / waitForListen(http) see a listening HTTP port');
  const closedPort = await D.freePort();
  ok((await D.httpProbe(closedPort, { timeoutMs: 300 })) === null && (await D.portAnswers('http', closedPort, 300)) === false && (await D.portAnswers('rfb', closedPort, 300)) === false && (await D.portAnswers('http', 0)) === false, 'a closed port answers null/false on both kinds; port 0 is never asked');
  const wl = await D.waitForListen('http', closedPort, { deadlineMs: 400, stepMs: 50 });
  ok(wl.ok === false && verdictOf(/did not answer HTTP on 127\.0\.0\.1:\d+ within 400 ms/.test(wl.why)), 'waitForListen(http) times out with a named reason', wl);
  const wk = await D.waitForListen('rdp', hp, { deadlineMs: 100 });
  ok(wk.ok === false && verdictOf(/unknown listen probe "rdp"/.test(wk.why)), 'an unknown probe kind is a named failure, never a hang');
  await new Promise((r) => httpSrv.close(r));
  const hfile = path.join(dir, 'http.sock'); const httpAtFile = (await import('node:http')).createServer((req, res) => { res.end('hi'); }); await new Promise((r) => httpAtFile.listen(hfile, r));
  ok((await D.httpProbe(hfile)) === 200 && (await D.portAnswers('http', hfile)) === true && (await D.waitForListen('http', hfile, { deadlineMs: 2000 })).ok === true, 'the same probes read a socket FILE');
  await new Promise((r) => httpAtFile.close(r));
  const wf = await D.waitForListen('http', hfile, { deadlineMs: 300, stepMs: 50 });
  ok(wf.ok === false && wf.why.includes(`did not answer HTTP on ${hfile} within 300 ms`) && verdictOf(/update it, then open the app again$/.test(wf.why)), 'nobody at the file ⇒ the reason names the file and what to do', wf);
  // (c) the www-dir fact: an operator override, the prefix beside the binary, the packaging spellings; nothing ⇒ null
  const fakePrefix = path.join(dir, 'xprefix'); fs.mkdirSync(path.join(fakePrefix, 'bin'), { recursive: true }); fs.mkdirSync(path.join(fakePrefix, 'share/xpra/www'), { recursive: true }); fs.writeFileSync(path.join(fakePrefix, 'share/xpra/www/index.html'), '<html>');
  ok(D.xpraWwwDir({ binPath: path.join(fakePrefix, 'bin/xpra'), env: {} }) === path.join(fakePrefix, 'share/xpra/www'), 'xpraWwwDir finds <prefix>/share/xpra/www beside the binary');
  const ovr = path.join(dir, 'ovr'); fs.mkdirSync(ovr); fs.writeFileSync(path.join(ovr, 'index.html'), '<html>');
  ok(D.xpraWwwDir({ binPath: path.join(fakePrefix, 'bin/xpra'), env: { XPRA_WWW_DIR: ovr } }) === ovr && D.xpraWwwDir({ binPath: path.join(fakePrefix, 'bin/xpra'), env: { XPRA_WWW_DIR: path.join(dir, 'nope') } }) === path.join(fakePrefix, 'share/xpra/www'), 'XPRA_WWW_DIR wins when it holds an index.html, is passed over when it does not');
  const realWww = D.xpraWwwDir({ binPath: D.binOnPath('xpra', { env: process.env }) || '/usr/bin/xpra', env: process.env });
  if (realWww) ok(gateOf(fs.existsSync(path.join(realWww, 'index.html'))) && verdictOf(fs.existsSync(path.join(realWww, 'js', 'Client.js'))), `this box ships the html5 client at ${realWww}`);
  else skip('no xpra html5 client tree on this box — the hosted-client route answers 503 xpra-ui-unavailable here');
  // (d) the seamless-window filter over the tree xpra REALLY shows (captured 2026-09-21: a Corral wrapper around the app's top-level, 1x1 leaders, xpra's own helper windows)
  const tree = `xwininfo: Window id: 0x2cf (the root window) "Xpra"
     0x200006 "Xpra-CorralWindow-0xa00005": ()  360x616+0+0  +0+0
        0xa00005 "Calculator": ("gnome-calculator" "gnome-calculator")  360x616+0+0  +0+0
     0xa00003 "gnome-calculator": ("gnome-calculator" "gnome-calculator")  1x1+0+0  +0+0
     0x200004 "Xpra": ()  1x1+-1+-1  +-1+-1
     0x200003 (has no name): ()  1x1+-1+-1  +-1+-1
     0x800001 "xdg-desktop-portal-gtk": ("xdg-desktop-portal-gtk" "Xdg-desktop-portal-gtk")  10x10+10+10  +10+10
`;
  const rows = D.parseWininfoTree(tree);
  const app = D.seamlessWindows(rows);
  ok(rows.length === 6 && app.length === 2 && app[0].name === 'Calculator' && app[0].cls === 'gnome-calculator' && app[0].w === 360 && app[1].name === 'xdg-desktop-portal-gtk', 'seamlessWindows keeps the app\'s top-level(s) and drops the Corral wrapper, the 1x1 leaders and xpra\'s own windows', app);
  ok(D.seamlessWindows(null).length === 0 && D.seamlessWindows([{ name: 'Xpra', w: 400, h: 300, cls: 'x' }, { name: null, w: 400, h: 300, cls: null, instance: null }]).length === 0, 'null-safe; "Xpra" itself and a nameless class-less window are not app windows');
  // (e) ONE REAL BRING-UP through the recipe (SKIP with evidence without xpra/xauth): display on fd 3, the port answering HTTP, the cookie in OUR file, an app mapped, every process gone after
  const bins = { xpra: D.binOnPath('xpra', { env: process.env }), xauth: D.binOnPath('xauth', { env: process.env }) };
  const appBin = ['xmessage', 'xterm', 'xlogo'].map((n) => [n, D.binOnPath(n, { env: process.env })]).find(([, p]) => p);
  if (!bins.xpra) skip('xpra is not on PATH — the real xpra bring-up cannot run on this box (apt install xpra; the fleet image adds the package)');
  else if (!bins.xauth) skip('xauth is not on PATH — the recipe refuses by name without it');
  else if (!appBin) skip('none of xmessage/xterm/xlogo on PATH — no X application to map on the xpra display');
  else {
    const adir = path.join(dir, 'xpra-app'); fs.mkdirSync(path.join(adir), { recursive: true });
    const logFd = fs.openSync(path.join(adir, 'app.log'), 'a');
    const authFile = path.join(adir, 'Xauthority');
    const base = { PATH: process.env.PATH, HOME: process.env.HOME, WAYLAND_DISPLAY: 'wayland-0', XDG_SESSION_TYPE: 'wayland', VIBESPACE_DESKTOP_APP: 'da-display-xpra' };
    const parts = []; let xpraG = null;   // xpra leads a group and a session of its own: ended by the record made when the recipe hands it over
    const homeAuth = path.join(process.env.HOME || '', '.Xauthority');
    const homeAuthBefore = fs.existsSync(homeAuth) ? fs.statSync(homeAuth).mtimeMs : null;
    const ctx = { bins, dir: adir, authFile, cookie: D.newCookie(), geometry: '1280x800', base, logFd, dpi: 144, freePort: () => { throw new Error('a port was asked for'); }, sock: (await D.pictureFile({ id: 'da-xpra-leg', tmpBase: dir })).path, x11Env: (disp) => D.x11Env(base, { display: disp, authFile }), writeAuth: () => {}, onPart: (part, child, facts) => { if (part === 'x') xpraG = holdGroup(child); parts.push({ part, pid: child.pid, facts }); }, singleton: async () => null };
    let refused = null;
    try { await D.RECIPES['xpra-seamless']({ ...ctx, bins: { xpra: bins.xpra, xauth: null } }); } catch (e) { refused = e; }
    ok(gateOf(refused) && refused.code === 'exec-not-found' && verdictOf(/xauth/.test(refused.message)), 'without xauth the recipe refuses BY NAME before anything spawns');
    const t0 = Date.now();
    let up = null, err = null;
    try { up = await D.RECIPES['xpra-seamless'](ctx); } catch (e) { err = e; }
    const tDisp = Date.now() - t0;
    ok(gateOf(up) && gateOf(/^:\d+$/.test(up.display)) && up.sock === ctx.sock && up.port === null && up.shared === false && up.wm === false && up.probe === 'http', `the recipe answers { display ${up && up.display}, sock ${up && up.sock}, wm:false, probe:'http' } — the display number arrived on fd 3 in ${tDisp} ms${err ? ' — ERROR ' + err.message : ''}`, up || err);
    const x = parts.find((p) => p.part === 'x');
    ok(parts.length === 1 && gateOf(x) && x.facts.alsoServer === true && x.facts.display === (up && up.display) && x.facts.sock === (up && up.sock) && x.facts.port === null, 'ONE part handed back: x, marked alsoServer (one pid owns the display AND the picture socket)', parts);
    const xpid = x && x.pid;
    try {
      const w = up ? await D.waitForListen('http', up.sock, { deadlineMs: 15000 }) : { ok: false };
      const tHttp = Date.now() - t0;
      ok(w.ok === true && verdictOf(/^HTTP 200$/.test(w.banner)), `the file answers HTTP 200 (the html5 client) ${tHttp} ms after spawn`, w);
      ok(D.listenerHeldBy(up.sock, D.sessionCensus([xpid], { fresh: true })) === xpid, 'the socket that listens at the file is held by the xpra pid');
      const lx = listensOf(D.sessionCensus([xpid], { fresh: true }));
      ok(lx.tcp.length === 0 && lx.unix.includes(up.sock) && (fs.statSync(up.sock).mode & 0o777) === 0o600, `xpra and its display server listen on NO port; the file is 0600 (${JSON.stringify(lx)})`, lx);
      const auth = fs.readFileSync(authFile);
      ok(auth.length > 0 && verdictOf(auth.includes(Buffer.from(String(up.display).replace(/^:/, '')))) , `xpra wrote its cookie into OUR Xauthority (${auth.length} bytes, an entry for ${up.display}) — the recipe created the file itself (this leg handed it NO file: xpra treats a missing XAUTHORITY path as none and writes ~/.Xauthority, measured)`);
      if (homeAuthBefore !== null) ok(fs.statSync(homeAuth).mtimeMs === homeAuthBefore, 'the user\'s real ~/.Xauthority was NOT touched (the pinned file existed before xpra looked)');
      const members = D.sessionMembers(xpid, { fresh: true });
      ok(members.length >= 2, `xpra's session holds its own Xvfb (${members.length} members: ${members.join(', ')})`);
      // lane fleet-image-2 (the fleet e2e read this row red on the 3.6.0-rc1 image and took it for an xpra 6.5.4 drift — this
      // box runs 6.5.4 too and reads it green): WHO rewrites the environ is `setproctitle`, the python module xpra imports
      // when it is installed (xpra/util/system.py) — python3-setproctitle, a Recommends of xpra-server that an image built
      // with --no-install-recommends lacked. Both shapes measured on xpra 6.5.4: with the module the marker is gone (this box,
      // the fleet image from 3.6.0), without it the marker stays (3.6.0-rc1); the version is not the discriminator.
      const xpraPy = (() => { try { const fd = fs.openSync(bins.xpra, 'r'); const b = Buffer.alloc(128); const n = fs.readSync(fd, b, 0, 128, 0); fs.closeSync(fd); const m = /^#!\s*(\S+)(?:\s+(\S+))?/.exec(b.subarray(0, n).toString('latin1').split('\n')[0]); return m ? (m[1].endsWith('/env') ? (m[2] || null) : m[1]) : null; } catch { return null; } })();
      const spt = xpraPy ? await new Promise((r) => execFile(xpraPy, ['-c', 'import setproctitle'], { timeout: 5000 }, (e) => r(!e))) : null;
      const markerOnXpra = D.environHas(xpid, 'VIBESPACE_DESKTOP_APP=da-display-xpra');
      if (spt === true) ok(!markerOnXpra, `MEASURED (xpra with python3-setproctitle — ${xpraPy} imports it): xpra rewrites its own environ — the session marker is NOT readable on the xpra pid (the keeper's boot belt reaps its leftovers by pid+starttime instead)`);
      else if (spt === false) ok(verdictOf(markerOnXpra), `MEASURED (xpra WITHOUT python3-setproctitle — ${xpraPy} cannot import it): xpra leaves its environ as it was spawned — the session marker IS readable on the xpra pid (the belt reaps by pid+starttime all the same)`);
      else console.log(`  - MEASURED xpra's environ: the session marker is ${markerOnXpra ? '' : 'NOT '}readable on the xpra pid — no python interpreter named on ${bins.xpra}'s first line, so no setproctitle verdict (the belt reaps by pid+starttime either way)`);
      // HiDPI (2.369.158): the recipe's ctx.dpi IS the display's font dpi (xpra writes Xft.dpi before any client) and
      // the keeper's X resources merge into THAT display's database (xterm's Xft face at a scale > 1)
      const XRDB = D.binOnPath('xrdb', { env: process.env });
      if (!XRDB) skip('xrdb not on PATH — the display\'s resource database cannot be read here (the keeper then logs that a bitmap-font terminal stays at 1x)');
      else {
        const xq = () => new Promise((r) => execFile(XRDB, ['-query'], { env: { ...ctx.x11Env(up.display) }, timeout: 5000 }, (e, out) => r(e ? '' : String(out))));
        // r2 (the verifier's race): xpra REPLACES the database ~1 s after its display is up — the keeper waits for it
        const w0 = await D.waitForXftDpi({ binPath: XRDB, env: ctx.x11Env(up.display) });
        ok(w0.ok === true && w0.dpi === 144 && w0.why === null, `waitForXftDpi resolves once xpra has written the display's font dpi (${w0.dpi} after ${w0.ms} ms of polling)`, w0);
        const wNo = await D.waitForXftDpi({ binPath: null, env: {} });
        const wDead = await settles(D.waitForXftDpi({ binPath: XRDB, env: { ...ctx.x11Env(':98765') }, deadlineMs: 400, stepMs: 100 }), 30000, 'CONTROL: waitForXftDpi against a display that never answers never settled');
        // PLACED (the census r2 — the find made red at will): the SAME dead display through the function's own `now`, stepped 3.5 s after its
        // start (a loaded box's forks and timers): the verdict is reported by name all the same, and the old «ms < 3000» reads RED
        let steps = 0; const stepped = () => Date.now() + (steps++ ? 3500 : 0);
        const wStep = await settles(D.waitForXftDpi({ binPath: XRDB, env: { ...ctx.x11Env(':98765') }, deadlineMs: 400, stepMs: 100, now: stepped }), 30000, 'PLACED: the stepped dead display never settled');
        ok(!!wStep && wStep.ok === false && gateOf(/within 400 ms/.test(wStep.why)) && !(wStep.ms < 3000), `PLACED: a stepped clock — the dead display is reported by name (${wStep && wStep.why}) after ${wStep && wStep.ms} «ms»: the old «< 3000» verdict reads RED with nothing hung`);
        // r4707 (the round's should): the deadline judged on the FUNCTION's own clock — a counting `now` that moves 100 a call: t0, one check
        // per poll, the answer's ms — 400 / 100 ⇒ four polls (six calls) and «500 ms» exactly; a deadline honoured only loosely polls on
        let calls = 0; const counting = () => 1000000 + 100 * calls++;
        const wCount = await settles(D.waitForXftDpi({ binPath: XRDB, env: { ...ctx.x11Env(':98765') }, deadlineMs: 400, stepMs: 100, now: counting }), 30000, 'the counted dead display never settled');
        ok(!!wCount && wCount.ok === false && calls === 6 && wCount.ms === 500 && verdictOf(/within 400 ms/.test(wCount.why)), `the dead display's deadline on the function's own clock: ${calls - 2} polls, ${wCount && wCount.ms} «ms» (400 / 100 ⇒ 4 polls, 500) — never polled past it`, { calls, wCount });
        ok(wNo.ok === false && wNo.why === 'xrdb not on PATH' && !!wDead && wDead.ok === false && verdictOf(/no Xft\.dpi in the display's resources within 400 ms/.test(wDead.why)), `CONTROL: no xrdb, and a display that never answers, are REPORTED by name within the deadline — never thrown, never a hang (${wDead.why})`, { wNo, wDead });
        const q0 = await xq();
        ok(verdictOf(/^Xft\.dpi:\s+144$/m.test(q0)), `xpra started with ctx.dpi 144 ⇒ the display's resource database says Xft.dpi 144 before any client (${(q0.match(/^Xft\.dpi:.*$/m) || ['none'])[0]})`);
        const merged = await D.applyXResources({ binPath: XRDB, env: ctx.x11Env(up.display), text: 'XTerm*faceName: Monospace\nXTerm*faceSize: 16\n' });
        const q1 = await xq();
        ok(merged.ok === true && gateOf(/^XTerm\*faceName:\s+Monospace$/m.test(q1)) && gateOf(/^XTerm\*faceSize:\s+16$/m.test(q1)) && verdictOf(/^Xft\.dpi:\s+144$/m.test(q1)), 'applyXResources merges into THAT display (xterm\'s Xft face) and keeps xpra\'s Xft.dpi', merged);
        const none = await D.applyXResources({ binPath: null, env: {}, text: 'XTerm*faceSize: 16\n' });
        const empty = await D.applyXResources({ binPath: XRDB, env: {}, text: '' });
        ok(none.ok === false && none.why === 'xrdb not on PATH' && empty.ok === true, 'CONTROL: without xrdb the merge is REPORTED by name (never thrown — the app still starts); nothing to merge is a no-op');
      }
      // an app on that display, admitted by the same cookie file, shows up as the ONE seamless window
      const [appName, appPath] = appBin;
      const appArgs = appName === 'xmessage' ? ['-geometry', '300x100+10+10', 'vs xpra rung'] : appName === 'xterm' ? ['-geometry', '80x24', '-T', 'vs-xpra'] : [];
      const app = await D.startApp({ exec: appPath, args: appArgs, env: ctx.x11Env(up.display), logFd });
      let wins = null;
      for (let i = 0; i < 60 && !wins; i++) { await sleep(250); const e = await D.enumerateWindows({ display: up.display, authFile, env: base }); const s = e.ok ? D.seamlessWindows(e.windows) : []; if (s.length) wins = s; }
      ok(gateOf(wins) && wins.length === 1 && (gateOf(wins[0].cls) || gateOf(wins[0].instance) || gateOf(wins[0].name)) && !/^Xpra/.test(wins[0].name || ''), `the app is the ONE seamless window on the display (${wins && JSON.stringify(wins.map((w) => [w.name, w.cls, w.w + 'x' + w.h]))}) — no root, no wrapper rows`, wins);
      const rss = await D.sessionSample([...members, app.pid]);
      console.log(`  (measured: displayfd ${tDisp} ms, HTTP ${tHttp} ms, session ${rss ? (rss.memBytes / 1048576).toFixed(0) : '?'} MB ${rss ? rss.memMetric : ''} (ΣVmRSS ${rss ? (rss.rssBytes / 1048576).toFixed(0) : '?'} MB) over ${rss ? rss.pids : 0} pids incl. ${appName})`);
      try { app.kill('SIGTERM'); } catch {}
    } finally {
      // the teardown a keeper would do: the leader's GROUP, then verify the whole session is gone
      if (xpid) endHeld(xpraG, 'the xpra session', 'SIGTERM');
      await sleep(1500);
      if (xpid) endHeld(xpraG, 'what is left of the xpra session');   // its exit is in: the members its session held at that moment, each by its identity
      await sleep(300);
      ok(!xpid || D.sessionCensus([xpid], { fresh: true }).length === 0, 'after SIGTERM to the leader\'s group nothing of the xpra session is left (no orphan Xvfb)');
      try { fs.closeSync(logFd); } catch {}
    }
    // (f) THE SERVER'S LIFECYCLE IS THE KEEPER'S (round 2 of the P8-2 verify, 2026-09-22): any client that reaches the
    // xpra socket could END the session — a hello carrying `request: stop` / `exit`, or a `shutdown-server` packet
    // (reproduced: xpra dead within ~1 s, the record exited / failed). The recipe closes both on the SERVER: the socket
    // refuses the acting hello requests (XPRA_BIND_REFUSALS) and XPRA_CLIENT_CAN_SHUTDOWN=0 makes xpra ignore
    // `shutdown-server`. (`exit-server` has no server-side switch in 6.5.3 — the bridge drops it: test-desktop-apps §8
    // + test-desktop-app-keeper §14.) Driven DIRECT to the file, the bridge out of the way; CONTROL = a patched copy of
    // this module with the pre-fix argv/env (sibling file, swept by pid) — the same packets end its session.
    const www = realWww && fs.existsSync(path.join(realWww, 'js/lib/rencode.js')) ? realWww : null;
    if (!www) skip('no rencode.js in the installed html5 client — the lifecycle legs speak rencodeplus');
    else {
      (await import('node:vm')).runInThisContext(fs.readFileSync(path.join(www, 'js/lib/rencode.js'), 'utf8'), { filename: 'rencode.js' });
      const P = await import('../src/lib/xpra-proto.js');
      const WebSocket = require('ws');
      const frame = (pk) => { const body = Buffer.from(globalThis.rencode(pk)); const h = Buffer.alloc(8); h[0] = 0x50; h[1] = 16; h.writeUInt32BE(body.length, 4); return Buffer.concat([h, body]); };
      const helloOf = (extra = {}) => ['hello', { ...P.helloCaps({ width: 320, height: 200, dpi: 96, uuid: 'vs-dd-life', layout: 'us' }), lz4: false, brotli: false, compression_level: 0, ...extra }];
      /** one fresh xpra session through `mod`'s recipe; `talk(port)` sends; answers whether xpra outlived it */
      const session = async (mod, tag, talk) => {
        const sdir = path.join(dir, `xpra-life-${tag}`); fs.mkdirSync(sdir, { recursive: true });
        const sAuth = path.join(sdir, 'Xauthority'); const sLog = fs.openSync(path.join(sdir, 'app.log'), 'a');
        const sparts = [];
        const sctx = { ...ctx, dir: sdir, authFile: sAuth, logFd: sLog, cookie: D.newCookie(), sock: (await D.pictureFile({ id: `da-life-${tag}`, tmpBase: dir })).path, x11Env: (disp) => D.x11Env(base, { display: disp, authFile: sAuth }), onPart: (part, child) => sparts.push(child.pid) };
        let pid = null, u = null, xid = null;
        try {
          u = await mod.RECIPES['xpra-seamless'](sctx);
          pid = sparts[0];
          xid = pid ? idOf(pid) : null;   // r7311: xpra's identity, recorded at its start
          const w = await D.waitForListen('http', u.sock, { deadlineMs: 15000 });
          if (!w.ok) return { error: w.why };
          const ws = new WebSocket(PA.wsUrlOf(u.sock), ['binary']);
          const back = []; ws.on('message', (m) => back.push(Buffer.from(m)));
          await new Promise((r, j) => { ws.once('open', r); ws.once('error', j); });
          await talk((pk) => ws.send(frame(pk)), back);
          let t = Date.now() + 3000; while (Date.now() < t && D.pidAlive(pid)) await sleep(100);
          const words = back.map((b) => (b[0] === 0x50 ? b.subarray(8) : b).toString('latin1').replace(/[^\x20-\x7e]+/g, ' ').trim().slice(0, 160));
          try { ws.close(); } catch {}
          return { alive: D.pidAlive(pid), words };
        } finally {
          if (xid) await endOwnX(xid, u && u.display, { members: D.sessionCensus([pid], { fresh: true }).filter((q) => q !== pid).map((q) => idOf(q)).filter(Boolean) });   // r7311: SIGTERM first, then the session's members, the hard end after
          try { fs.closeSync(sLog); } catch {}
        }
      };
      const stopReq = (send) => { send(helloOf({ request: 'stop' })); return sleep(200); };
      const exitReq = (send) => { send(helloOf({ request: 'exit' })); return sleep(200); };
      const shutdown = async (send, back) => { send(helloOf()); let t = Date.now() + 8000; while (Date.now() < t && !back.length) await sleep(50); await sleep(300); send(['shutdown-server']); await sleep(200); };
      const a = await session(D, 'stop', stopReq);
      ok(a.alive === true && verdictOf(a.words.some((w) => /'stop' requests are not enabled/.test(w))), `a hello carrying request:'stop' is REFUSED by the socket and xpra lives (${JSON.stringify(a.words[0] || a.error)})`, a);
      const b2 = await session(D, 'exit', exitReq);
      ok(b2.alive === true && verdictOf(b2.words.some((w) => /'exit' requests are not enabled/.test(w))), `a hello carrying request:'exit' is REFUSED by the socket and xpra lives (${JSON.stringify(b2.words[0] || b2.error)})`, b2);
      const c = await session(D, 'shut', shutdown);
      ok(c.alive === true, `a negotiated client's shutdown-server is IGNORED by xpra (XPRA_CLIENT_CAN_SHUTDOWN=0) — xpra lives (${c.words.length} answers)`, c);
      // CONTROL: the pre-fix argv/env on the same three
      const srcD = fs.readFileSync(path.join(repo, 'src/desktop-display.js'), 'utf8');
      const R1 = ["`--bind=${sock},${XPRA_BIND_REFUSALS}`", '`--bind=${sock}`'];
      const R2 = ["XPRA_CLIENT_CAN_SHUTDOWN: '0', XPRA_SIZEHINTS_SIZE: '0' }", "XPRA_SIZEHINTS_SIZE: '0' }"];
      ok(srcD.split(R1[0]).length === 2 && srcD.split(R2[0]).length === 2, 'the bind refusals and the shutdown switch are each spelled once (the control patches exactly them)');
      const mfile = MUTDD.write('src/desktop-display.js', editAnchor(editAnchor(srcD, R1[0], R1[1], "src/desktop-display.js"), R2[0], R2[1], "src/desktop-display.js"), 'life');
      try {
        const Dm = require(mfile);
        const ca = await session(Dm, 'c-stop', stopReq), cb = await session(Dm, 'c-exit', exitReq), cc = await session(Dm, 'c-shut', shutdown);
        ok(ca.alive === false && cb.alive === false && cc.alive === false, `CONTROL: the pre-fix recipe's xpra is ENDED by each of the three (stop ${ca.alive}, exit ${cb.alive}, shutdown-server ${cc.alive} alive) — the reproduced session kill`, { ca, cb, cc });
      } finally { /* MUTDD's scratch dir is removed at exit */ }
    }
    // (g) A WINDOW STANDS AT ITS OWN SIZE, NOT AT THE SIZE ITS HINT STATES (主开发 r15433 / r15439, lane bl-design; met as an xterm of
    // one cell in test-desktop-app-keeper §19 / §20). xpra's own issue 5074: before 6.5.6 it answers a new window's request for a size
    // twice, the second answer can come after the window's NEXT request, an X toolkit program takes it for a refusal and states one
    // cell in its hint; xpra 6.5 then sizes the window to that hint, and with no pane that drives and no pin it stays so. The client
    // scripts/fixtures/one-cell-hint-window.py makes the state the refusal leaves, so no load and no race decides this leg; it does
    // not show the late answer itself. CONTROL = a copy of this module whose xpra starts without the word: that window ends at ONE CELL.
    // Read on xpra 6.5.4. On 6.4 the word is off by default (the control would not shrink), 6.3 has no such word: kb «ONE CELL».
    {
      const py = D.binOnPath('python3', { env: process.env });
      const standing = async (mod, tag) => {
        const sdir = path.join(dir, `xpra-size-${tag}`); fs.mkdirSync(sdir, { recursive: true });
        const sAuth = path.join(sdir, 'Xauthority'), sLog = fs.openSync(path.join(sdir, 'app.log'), 'a'), sparts = [];
        const sctx = { ...ctx, dir: sdir, authFile: sAuth, logFd: sLog, cookie: D.newCookie(), dpi: 96, sock: (await D.pictureFile({ id: `da-size-${tag}`, tmpBase: dir })).path, x11Env: (disp) => D.x11Env(base, { display: disp, authFile: sAuth }), onPart: (part, child) => sparts.push(child.pid) };
        let u = null, xid = null;
        try {
          u = await mod.RECIPES['xpra-seamless'](sctx);
          xid = sparts[0] ? idOf(sparts[0]) : null;
          const w = await D.waitForListen('http', u.sock, { deadlineMs: 15000 }); // answered by xpra's own loop, which runs only once it holds the window manager's place
          if (!w.ok) return { error: w.why };
          const said = await new Promise((res) => execFile(py || 'python3', ['-I', path.join(repo, 'scripts/fixtures/one-cell-hint-window.py')], { env: sctx.x11Env(u.display), timeout: 30000, encoding: 'utf8' }, (e, out, errOut) => res({ e, out: String(out || ''), errOut: String(errOut || '') })));
          try { return JSON.parse(said.out); } catch { return { error: `the client said no line of JSON (${said.e ? said.e.message.split('\n')[0] : 'exit 0'}) ${said.errOut.trim().slice(0, 300)}` }; }
        } catch (e) { return { error: e.message }; }
        finally {
          if (xid) await endOwnX(xid, u && u.display, { members: D.sessionCensus([xid.pid], { fresh: true }).filter((q) => q !== xid.pid).map((q) => idOf(q)).filter(Boolean) });
          try { fs.closeSync(sLog); } catch {}
        }
      };
      const at = (r, name) => (r && r[name] ? r[name].after.join('x') : r && r.error ? `none: ${r.error}` : 'none');
      const formed = (r) => !!r && !r.error && !!r.grid && !!r.plain && same(r.grid.before, [484, 316]) && same(r.grid.stated, [10, 17]) && same(r.plain.before, r.plain.stated) && same(r.plain.after, r.plain.stated);
      const ver = ((await D.xpraVersion({ binPath: bins.xpra, env: process.env })) || {}).version || 'of an unknown version';
      const now = await standing(D, 'now');
      ok(formed(now), `§5 (g) the scene forms on xpra ${ver}: a window of 484x316 that states 10x17, taken by xpra, then a healthy one that keeps its own size (${at(now, 'plain')})`, now);
      ok(!!now.grid && same(now.grid.after, now.grid.before), `§5 (g) xpra ${ver} takes a window at the size it HAS, not at the 10x17 its hint states: 484x316 stands at ${at(now, 'grid')}`, now);
      const R3 = [", XPRA_SIZEHINTS_SIZE: '0' }", ' }'];
      const srcG = fs.readFileSync(path.join(repo, 'src/desktop-display.js'), 'utf8');
      const without = await standing(require(MUTDD.write('src/desktop-display.js', editAnchor(srcG, R3[0], R3[1], 'src/desktop-display.js'), 'hint-size')), 'hint');
      ok(formed(without) && same(without.grid.after, without.grid.stated), `§5 (g) CONTROL: started without the word, xpra ${ver} shrinks the same window to the ONE CELL its hint states (${at(without, 'grid')}), and leaves the healthy one alone (${at(without, 'plain')})`, without);
    }
  }
}

console.log('§6 P8-2 x4 — the display\'s size, the fit act, depth in the tree, and Xvnc FOLLOWING a client\'s SetDesktopSize (measured)');
{
  // depth from indentation, over a captured `xwininfo -root -tree` (this box, xterm on a bare Xvnc)
  const sample = '\n\nxwininfo: Window id: 0x3ab (the root window) (has no name)\n\n  Root window id: 0x3ab (the root window) (has no name)\n  Parent window id: 0x0 (none)\n     1 child:\n     0x20000c "xterm": ("xterm" "XTerm")  484x316+0+0  +0+0\n        1 child:\n        0x200011 (has no name): ()  484x316+0+0  +1+1\n           1 child:\n           0x200012 "deep": ("a" "B")  10x10+0+0  +2+2\n';
  const rows = D.parseWininfoTree(sample);
  ok(rows.length === 3 && rows[0].depth === 1 && rows[0].cls === 'XTerm' && rows[1].depth === 2 && rows[1].name === null && rows[2].depth === 3 && rows[2].cls === 'B', `depth = 1 for root\'s direct child, 2 for its child, 3 below (${rows.map((r) => r.depth).join(',')}) — the fit plan may move top-levels only`);
  ok(rows[0].x === 0 && rows[1].x === 1 && rows[1].y === 1 && rows[2].w === 10, 'the pre-x4 fields (id/name/instance/cls/x/y/w/h) are unchanged beside depth');
  // THE NAME IS PRINTED UNESCAPED OR NOT AT ALL (measured, xwininfo 1.1.6 on this box, 2026-09-22): a UTF-8 _NET_WM_NAME with
  // quotes verbatim, a COMPOUND_TEXT WM_NAME (xterm with a non-Latin-1 title) as `(name in unsupported encoding …)`, a
  // UTF-8 name under a non-UTF-8 locale as `" (failure in conversion …)"` — the pre-fix regex (kept here as the CONTROL)
  // DROPPED the first two rows, so the app's window vanished from the fit plan and from windows(id)
  const odd = [
    '     0x40000c "计算器 "x" \\ é": ("xterm" "XTerm")  484x316+0+0  +0+0',
    '     0x20000c (name in unsupported encoding COMPOUND_TEXT): ("xterm" "XTerm")  484x316+3+4  +5+6',
    '     0x40000d " (failure in conversion from UTF8_STRING to ANSI_X3.4-1968)": ("xterm" "XTerm")  484x316+0+0  +0+0',
    '        0x40000e "a: ("b" "c")": ("i" "C")  20x10+0+0  +1+1',
  ];
  const oddRows = D.parseWininfoTree(odd.join('\n'));
  ok(oddRows.length === 4 && oddRows[0].name === '计算器 "x" \\ é' && oddRows[0].cls === 'XTerm' && oddRows[1].name === null && oddRows[1].cls === 'XTerm' && oddRows[1].x === 5 && oddRows[1].y === 6 && oddRows[2].name === null && oddRows[3].name === 'a: ("b" "c")' && oddRows[3].cls === 'C' && oddRows[3].depth === 2, 'parseWininfoTree reads every measured name shape FROM THE RIGHT: an unescaped quoted UTF-8 name verbatim, an unsupported encoding / a failed conversion as name null (the row KEPT), a name containing `: ("b" "c")`', oddRows);
  const OLD_TREE_RE = /^(\s*)(0x[0-9a-fA-F]+)\s+(?:"((?:[^"\\]|\\.)*)"|\(has no name\))(?::\s*\((?:"((?:[^"\\]|\\.)*)"\s+"((?:[^"\\]|\\.)*)")?\))?\s+(\d+)x(\d+)\+(-?\d+)\+(-?\d+)\s+\+(-?\d+)\+(-?\d+)/;
  ok(!OLD_TREE_RE.test(odd[0]) && !OLD_TREE_RE.test(odd[1]), 'CONTROL: the pre-fix regex drops the quoted-UTF-8 and the COMPOUND_TEXT rows (the app window was invisible to the fit)');
  const argv = D.X_SERVER_ARGS.Xvnc({ authFile: '/a', geometry: '1280x800', depth: 24, rfbPort: 5 });
  const argvFile = D.X_SERVER_ARGS.Xvnc({ authFile: '/a', geometry: '1280x800', depth: 24, sock: '/tmp/.vs-pic-1/da-v.sock' });
  const at = (a, f) => a[a.indexOf(f) + 1];
  ok(at(argvFile, '-rfbport') === '-1' && at(argvFile, '-rfbunixpath') === '/tmp/.vs-pic-1/da-v.sock' && at(argvFile, '-rfbunixmode') === '0600' && argvFile.includes('-localhost') && at(argv, '-rfbport') === '5' && !argv.includes('-rfbunixpath'), 'Xvnc on a file: its path, mode 0600 and `-rfbport -1` (no port); with a port: that port and no file', argvFile);
  ok(gateOf(argv.includes('-AcceptSetDesktopSize')) && argv.indexOf('-AcceptSetDesktopSize') < argv.indexOf('-rfbport') && !argv.some((a) => /AcceptSetDesktopSize=0/.test(a)), 'the Xvnc row SPELLS -AcceptSetDesktopSize (the measured lever; the default is on, the invariant lives in the argv)');
  ok(verdictOf(D.X_SERVER_ARGS.Xvfb({ authFile: '/a', geometry: '1280x800', depth: 24 }).every((a) => !/AcceptSetDesktopSize/.test(a))), 'CONTROL: Xvfb knows no such flag and its row does not carry it');
  // the keeper hands the probed `bins` in (a memoised YES is a probe answer; the refusal is judged on what the caller knows)
  const noBins = await D.displaySize({ display: ':999', authFile: '/nonexistent', env: { PATH: '/nonexistent' }, bins: { xdpyinfo: null } });
  ok(noBins.ok === false && verdictOf(/xdpyinfo not on PATH/.test(noBins.why)), 'displaySize without xdpyinfo refuses BY NAME, never throws');
  const noPlan = await D.applyWindowPlan({ display: ':999', authFile: '/nonexistent', env: { PATH: '/nonexistent' }, bins: { xdotool: null }, plan: { main: { id: 1 }, resize: { id: 1, w: 1, h: 1 }, moves: [] } });
  ok(noPlan.ok === false && verdictOf(/xdotool not on PATH/.test(noPlan.why)), 'applyWindowPlan without xdotool refuses BY NAME, never throws');
  const deadDisplay = await D.displaySize({ display: ':999', authFile: '/nonexistent', env: { PATH: process.env.PATH }, bins: facts.bins });
  // MACHINE-DEPENDENT LEG, judged on the evidence (2.369.156 r3 — the Actions runner has no xdpyinfo, so the
  // probe refuses BY NAME before it can fail; both are the named failure the leg is about, never a throw or a size)
  const deadWhy = facts.bins.xdpyinfo ? /^xdpyinfo failed/ : /^xdpyinfo not on PATH/;
  ok(deadDisplay.ok === false && gateOf(deadWhy.test(String(deadDisplay.why))) && !(deadDisplay.w > 0),
    `a display that does not answer is a named failure (never a throw, never a size) — ${facts.bins.xdpyinfo ? 'xdpyinfo present: the probe failed' : 'xdpyinfo absent on this box: refused by name'}`);
  ok((await D.applyWindowPlan({ display: ':1', authFile: '/x', bins: { xdotool: '/bin/true' }, plan: { main: { id: 1 }, resize: null, moves: [] } })).acts === 0, 'a settled plan spawns nothing (acts 0)');
  let threw = null; try { await D.displaySize({ hostId: 'h2', display: ':1' }); } catch (e) { threw = e; }
  ok(gateOf(threw) && threw.code === 'unsupported-host', 'a non-local host is refused by name (v1 is local-only)');
  // THE FLEET SHAPE (2026-09-22): a REPARENTING WM. Captured verbatim on this box: the fleet image's own xfwm4 4.18
  // (run from the image against a scratch Xvfb 1280x800) managing `xterm -T xv-wm-title` — every client sits one level
  // down in an UNNAMED depth-1 frame, and xfwm4 keeps CLASSED helpers of its own at depth 1 (a MAPPED 5x5 "Xfwm4" at
  // -1000,-1000). `xdotool search --onlyvisible` of the same moment gives the viewable set.
  const XFWM4_TREE = [
    "",
    "xwininfo: Window id: 0x2cf (the root window) (has no name)",
    "",
    "  Root window id: 0x2cf (the root window) (has no name)",
    "  Parent window id: 0x0 (none)",
    "     10 children:",
    "     0x201cc5 (has no name): ()  494x350+393+225  +393+225",
    "        16 children:",
    "        0x80000c \"xv-wm-title\": (\"xterm\" \"XTerm\")  484x316+5+29  +398+254",
    "           1 child:",
    "           0x800018 (has no name): ()  484x316+0+0  +398+254",
    "        0x201cd4 (has no name): ()  21x29+468+0  +861+225",
    "        0x201cd3 (has no name): ()  21x29+445+0  +838+225",
    "        0x201cd2 (has no name): ()  21x29+422+0  +815+225",
    "        0x201cd1 (has no name): ()  21x29+399+0  +792+225",
    "        0x201cd0 (has no name): ()  1x1+0+0  +393+225",
    "        0x201ccf (has no name): ()  22x29+5+0  +398+225",
    "        0x201cce (has no name): ()  478x5+8+0  +401+225",
    "        0x201ccd (has no name): ()  478x29+8+0  +401+225",
    "        0x201ccc (has no name): ()  8x29+486+0  +879+225",
    "        0x201ccb (has no name): ()  8x29+0+0  +393+225",
    "        0x201cca (has no name): ()  16x16+478+334  +871+559",
    "        0x201cc9 (has no name): ()  16x16+0+334  +393+559",
    "        0x201cc8 (has no name): ()  462x5+16+345  +409+570",
    "        0x201cc7 (has no name): ()  5x305+489+29  +882+254",
    "        0x201cc6 (has no name): ()  5x305+0+29  +393+254",
    "     0x201a3f (has no name): ()  494x350+0+0  +0+0",
    "     0x200122 \"Xfwm4\": (\"xfwm4\" \"Xfwm4\")  5x5+-1000+-1000  +-1000+-1000",
    "        1 child:",
    "        0x200123 (has no name): ()  1x1+-1+-1  +-1001+-1001",
    "     0x200120 (has no name): ()  10x10+-100+-100  +-100+-100",
    "     0x400001 (has no name): ()  10x10+-20+-20  +-20+-20",
    "     0x200001 \"xfwm4\": (\"xfwm4\" \"Xfwm4\")  10x10+10+10  +10+10",
    "     0x200126 (has no name): ()  1x800+-1+0  +-1+0",
    "     0x200127 (has no name): ()  1x800+1280+0  +1280+0",
    "     0x200128 (has no name): ()  1280x1+0+-1  +0+-1",
    "     0x200129 (has no name): ()  1280x1+0+800  +0+800",
    "",
    "",
  ].join('\n');
  const XFWM4_VISIBLE = new Set([719, 2097449, 2097448, 2097447, 2097446, 2097442, 2104517, 2097443, 2104518, 2104519, 2104520, 2104521, 2104522, 2104523, 2104524, 2104525, 2104526, 2104527, 2104529, 2104530, 2104531, 2104532, 8388620, 8388632]);
  const wmRows = D.parseWininfoTree(XFWM4_TREE).map((r) => ({ ...r, mapped: XFWM4_VISIBLE.has(r.id) }));
  const wmFrame = wmRows.find((r) => r.id === 0x201cc5), wmClient = wmRows.find((r) => r.id === 0x80000c), wmHelper = wmRows.find((r) => r.id === 0x200122);
  ok(gateOf(wmFrame) && wmFrame.depth === 1 && !wmFrame.cls && !wmFrame.name && gateOf(wmClient) && wmClient.depth === 2 && wmClient.cls === 'XTerm' && wmClient.name === 'xv-wm-title' && gateOf(wmHelper) && wmHelper.depth === 1 && wmHelper.cls === 'Xfwm4' && verdictOf(wmHelper.mapped), 'the captured xfwm4 tree parses: the frame is depth 1 and nameless, the xterm CLIENT depth 2 inside it, the WM\'s own 5x5 "Xfwm4" helper a MAPPED classed depth-1 row');
  const oldMain = wmRows.filter((w) => w.depth === 1 && w.mapped !== false && w.w > 1 && w.h > 1).filter((w) => w.cls || w.instance || w.name).sort((a, b) => (b.w * b.h - a.w * a.h) || (a.id - b.id))[0];
  ok(gateOf(oldMain) && oldMain.id === 0x200122, 'CONTROL: the pre-fix rule (the largest classed depth-1 row) picks xfwm4\'s own 5x5 helper at -1000,-1000 as the app — and would have resized IT over the framebuffer');
  const M = require('../src/desktop-apps.js');
  const wmPlan = M.appFitPlan(wmRows, { w: 1280, h: 800 });
  ok(wmPlan.main.id === 0x80000c && gateOf(wmPlan.main.frame) && wmPlan.main.frame.id === 0x201cc5 && wmPlan.main.name === 'xv-wm-title' && M.windowTitleOf(wmPlan.main.name) === 'xv-wm-title', 'the plan\'s main is the xterm CLIENT (its own name is the title), carrying its frame — never the frame, never the WM\'s helper');
  ok(gateOf(same(wmPlan.resize, { id: 0x80000c, w: 1270, h: 766, framed: true })) && wmPlan.moves.length === 0, 'framed: the act names the CLIENT and the client size that makes the 494x350 frame (5 px sides, 29+5 px title/bottom) exactly 1280x800; the WM\'s helpers and the empty frames are never moved', wmPlan.resize);
  const maxRows = wmRows.map((r) => (r.id === 0x201cc5 ? { ...r, x: 0, y: 0, w: 1280, h: 800 } : r.id === 0x80000c ? { ...r, x: 0, y: 24, w: 1280, h: 776 } : r));
  ok(verdictOf(M.appFitPlan(maxRows, { w: 1280, h: 800 }, { applied: { wid: 0x80000c } }).settled), 'MEASURED after `wmctrl -i -r <client> -b add,maximized_*` on that xfwm4: frame 1280x800+0+0, client 1280x776+0+24 under the title ⇒ SETTLED (the frame is the picture)');
  // the act: framed + wmctrl ⇒ ONE wmctrl on the CLIENT; framed without wmctrl ⇒ xdotool on the CLIENT with the frame-sized target; bare ⇒ as before
  const recDir = fs.mkdtempSync(path.join(dir, 'act-'));
  const recLog = path.join(recDir, 'argv.log');
  const recBin = (name) => { const f = path.join(recDir, name); fs.writeFileSync(f, `#!/bin/sh\necho "${name} $*" >> '${recLog}'\n`, { mode: 0o755 }); return f; };
  const fakeBins = { xdotool: recBin('xdotool'), wmctrl: recBin('wmctrl') };
  const readActs = () => { try { const t = fs.readFileSync(recLog, 'utf8').trim().split('\n'); fs.unlinkSync(recLog); return t; } catch { return []; } };
  const a1 = await D.applyWindowPlan({ display: ':1', authFile: '/x', env: { PATH: '/usr/bin:/bin' }, bins: fakeBins, plan: wmPlan });
  ok(gateOf(a1.ok) && a1.via === 'wm' && verdictOf(same(readActs(), [`wmctrl -i -r ${0x80000c} -b add,maximized_vert,maximized_horz`])), 'a framed main with wmctrl ⇒ ONE `wmctrl -i -r <CLIENT id>` maximise, no xdotool resize (the measured act)');
  const a2 = await D.applyWindowPlan({ display: ':1', authFile: '/x', env: { PATH: '/usr/bin:/bin' }, bins: { xdotool: fakeBins.xdotool, wmctrl: null }, plan: wmPlan });
  ok(gateOf(a2.ok) && a2.via === 'xdotool' && verdictOf(same(readActs(), [`xdotool windowmove --sync ${0x80000c} 0 0 windowsize --sync ${0x80000c} 1270 766`])), 'without wmctrl ⇒ xdotool on the CLIENT: moved to 0,0 (the frame lands there, measured) and resized so the frame is the framebuffer');
  const a3 = await D.applyWindowPlan({ display: ':1', authFile: '/x', env: { PATH: '/usr/bin:/bin' }, bins: fakeBins, plan: M.appFitPlan([{ id: 5, depth: 1, mapped: true, w: 484, h: 316, x: 3, y: 4, cls: 'XTerm' }], { w: 1280, h: 800 }) });
  ok(gateOf(a3.ok) && a3.via === 'xdotool' && verdictOf(same(readActs(), ['xdotool windowmove --sync 5 0 0 windowsize --sync 5 1280 800'])), 'bare X (no frame) ⇒ xdotool as before, and never wmctrl (nobody manages the window)');
  fs.rmSync(recDir, { recursive: true, force: true });
  const appBin = ['xterm', 'xmessage', 'xlogo'].map((n) => [n, D.binOnPath(n, { env: process.env })]).find(([, p]) => p);
  const base = { PATH: process.env.PATH, HOME: process.env.HOME, WAYLAND_DISPLAY: process.env.WAYLAND_DISPLAY || 'wayland-0' };
  if (!facts.bins.Xvfb || !facts.bins.xdpyinfo || !facts.bins.xdotool || !facts.bins.xwininfo || !appBin) skip(`the real fit act needs Xvfb (${!!facts.bins.Xvfb}) + xdpyinfo (${!!facts.bins.xdpyinfo}) + xdotool (${!!facts.bins.xdotool}) + xwininfo (${!!facts.bins.xwininfo}) + an X app (${appBin ? appBin[0] : 'none'})`);
  else {
    const cookie = D.newCookie(); const auth = path.join(dir, 'Xauthority-fit'); D.writeXauthority(auth, [{ display: '0', cookieHex: cookie }]);
    const x = await D.startXServer({ bin: 'Xvfb', binPath: facts.bins.Xvfb, authFile: auth, geometry: '1024x700', env: D.x11Env(base, { display: ':0', authFile: auth }) });
    const xId = idOf(x.pid);   // r7311: recorded at its start
    let app = null;
    try {
      D.writeXauthority(auth, [{ display: '0', cookieHex: cookie }, { display: x.display, cookieHex: cookie }]);
      const env = D.x11Env(base, { display: x.display, authFile: auth });
      const size = await D.displaySize({ display: x.display, authFile: auth, env, bins: facts.bins });
      ok(gateOf(size.ok) && size.w === 1024 && size.h === 700, `displaySize reads the framebuffer the X server states (${size.w}x${size.h})`);
      const [name, bin] = appBin;
      app = spawn(bin, name === 'xterm' ? ['-geometry', '60x20', '-T', 'vs-fit'] : name === 'xmessage' ? ['-geometry', '300x120+30+40', 'fit me'] : [], { env, stdio: 'ignore', detached: true }); app.unref();
      let en = null; for (let i = 0; i < 40 && !(en && en.windows.some((w) => w.depth === 1 && w.mapped !== false && w.w > 1)); i++) { await sleep(150); en = await D.enumerateWindows({ display: x.display, authFile: auth, env, bins: facts.bins }); }
      const M = require('../src/desktop-apps.js');
      const plan = M.appFitPlan(en.windows, { w: size.w, h: size.h });
      ok(!!plan.main && !!plan.resize && plan.resize.w === 1024, `the plan names ${name}\'s top-level (${plan.main && `${plan.main.w}x${plan.main.h}+${plan.main.x}+${plan.main.y}`}) and asks for 1024x700+0+0`);
      const act = await D.applyWindowPlan({ display: x.display, authFile: auth, env, bins: facts.bins, plan });
      const after = (await D.enumerateWindows({ display: x.display, authFile: auth, env, bins: facts.bins })).windows.find((w) => w.id === plan.main.id);
      ok(gateOf(act.ok) && act.acts === 1 && gateOf(after) && after.w === 1024 && after.h === 700 && after.x === 0 && after.y === 0, `ONE xdotool act (${act.ms} ms) put the bare-X window at 1024x700+0+0 — no WM needed (got ${after && `${after.w}x${after.h}+${after.x}+${after.y}`})`);
      const again = M.appFitPlan((await D.enumerateWindows({ display: x.display, authFile: auth, env, bins: facts.bins })).windows, { w: size.w, h: size.h }, { applied: { wid: plan.main.id } });
      ok(verdictOf(again.settled), 're-planned after the act: SETTLED (the belt would touch nothing)');
      // THE TITLE ON THE REAL DISPLAY: the caller's env has NO locale (C) — enumerateWindows asks xwininfo for UTF-8 itself
      const XPROP = D.binOnPath('xprop', { env: process.env });
      if (!XPROP) skip('xprop is not on PATH — the real title-encoding leg cannot set a window name');
      else {
        const wid = String(plan.main.id);
        const u8env = { ...env, LC_ALL: 'C.UTF-8' };
        const U8 = '计算器 "x" \\ é';
        await run(XPROP, ['-id', wid, '-f', '_NET_WM_NAME', '8u', '-set', '_NET_WM_NAME', U8], u8env);
        const rowU8 = (await D.enumerateWindows({ display: x.display, authFile: auth, env, bins: facts.bins })).windows.find((w) => w.id === plan.main.id);
        ok(!!rowU8 && rowU8.name === U8, `a UTF-8 _NET_WM_NAME reads back VERBATIM through enumerateWindows under a caller with no locale (${JSON.stringify(rowU8 && rowU8.name)})`, rowU8);
        const rawC = await run(facts.bins.xwininfo, ['-root', '-tree'], env);
        ok(verdictOf(/failure in conversion from UTF8_STRING/.test(rawC.stdout)), 'CONTROL: the same xwininfo under the caller\'s own (C) locale prints "failure in conversion" — LC_ALL=C.UTF-8 is the lever');
        await run(XPROP, ['-id', wid, '-remove', '_NET_WM_NAME'], u8env);
        await run(XPROP, ['-id', wid, '-f', 'WM_NAME', '8t', '-set', 'WM_NAME', '中文 t'], u8env);
        const rawCt = await run(facts.bins.xwininfo, ['-root', '-tree'], u8env);
        const enCt = await D.enumerateWindows({ display: x.display, authFile: auth, env, bins: facts.bins });
        const rowCt = enCt.windows.find((w) => w.id === plan.main.id);
        ok(gateOf(/name in unsupported encoding COMPOUND_TEXT/.test(rawCt.stdout)) && !!rowCt && rowCt.name === null && rowCt.depth === 1 && rowCt.w === 1024, `a COMPOUND_TEXT WM_NAME (xterm's own encoding for a non-Latin-1 title) is "unsupported" to xwininfo — the window is STILL a row (name null, ${rowCt && `${rowCt.w}x${rowCt.h}`})`, rowCt);
        ok(M.appFitPlan(enCt.windows, { w: size.w, h: size.h }, { applied: { wid: plan.main.id } }).main?.id === plan.main.id && M.windowTitleOf(rowCt && rowCt.name) === null, '…so the fit still names it as the main, and its title is null (the window keeps the label)');
      }
    } finally { try { app?.kill('SIGKILL'); } catch {} await endOwnX(xId, x.display); }   // r7311: SIGTERM first, then its own display files
  }
  // THE MEASUREMENT AS A GATE: Xvnc with the keeper's exact argv follows a client's SetDesktopSize; the =0 control refuses it
  if (!facts.bins.Xvnc || !facts.bins.xdpyinfo) skip(`the SetDesktopSize follow needs Xvnc (${!!facts.bins.Xvnc}) + xdpyinfo (${!!facts.bins.xdpyinfo})`);
  else {
    const setDesktopSize = (at, w, h) => new Promise((resolve) => {
      const s = net.connect(PA.netOf(at)); let buf = Buffer.alloc(0), stage = 0, left = 0, bytes = 4; const t0 = Date.now(); let ask = 0;
      const more = Buffer.alloc(10); more[0] = 3; more[1] = 1; more.writeUInt16BE(w, 6); more.writeUInt16BE(h, 8);
      const done = (v) => { try { s.destroy(); } catch {} resolve(v); }; const tm = setTimeout(() => done({ timeout: true }), 4000);
      s.on('error', (e) => { clearTimeout(tm); done({ error: e.message }); });
      s.on('data', (d) => { buf = Buffer.concat([buf, d]); for (;;) {
        if (stage === 0) { if (buf.length < 12) return; s.write('RFB 003.008\n'); buf = buf.slice(12); stage = 1; }
        else if (stage === 1) { if (buf.length < 1) return; const n = buf[0]; if (buf.length < 1 + n) return; buf = buf.slice(1 + n); s.write(Buffer.from([1])); stage = 2; }
        else if (stage === 2) { if (buf.length < 4) return; buf = buf.slice(4); s.write(Buffer.from([1])); stage = 3; }
        else if (stage === 3) { if (buf.length < 24) return; const nl = buf.readUInt32BE(20); if (buf.length < 24 + nl) return; bytes = buf[4] / 8; buf = buf.slice(24 + nl);
          const enc = [0, -308, -223]; const se = Buffer.alloc(4 + 4 * enc.length); se[0] = 2; se.writeUInt16BE(enc.length, 2); enc.forEach((e, i) => se.writeInt32BE(e, 4 + 4 * i)); s.write(se);
          s.write(more);
          const sd = Buffer.alloc(24); sd[0] = 251; sd.writeUInt16BE(w, 2); sd.writeUInt16BE(h, 4); sd[6] = 1; sd.writeUInt16BE(w, 16); sd.writeUInt16BE(h, 18); ask = Date.now(); s.write(sd); stage = 4; }
        // the server may first say what its size IS (reason 0, by itself): the answer to THIS caller's request is the one with reason 1
        else if (stage === 4) {
          if (!left) { if (buf.length < 4) return; if (buf[0] !== 0) { clearTimeout(tm); return done({ msg: buf[0] }); } left = buf.readUInt16BE(2); buf = buf.slice(4); if (!left) s.write(more); continue; }
          if (buf.length < 12) return; const x = buf.readUInt16BE(0), y = buf.readUInt16BE(2), rw = buf.readUInt16BE(4), rh = buf.readUInt16BE(6), et = buf.readInt32BE(8);
          if (et === -308 && x !== 1) { if (buf.length < 16) return; const n = 16 + 16 * buf[12]; if (buf.length < n) return; buf = buf.slice(n); if (!--left) s.write(more); continue; }
          // a strip of the picture, or a bare word of its size, is the answer to an earlier request: on a quiet machine the server has it out before it reads this one
          if (et === 0 || et === -223) { const n = 12 + (et === 0 ? rw * rh * bytes : 0); if (buf.length < n) return; buf = buf.slice(n); if (!--left) s.write(more); continue; }
          clearTimeout(tm); return done({ enc: et, reason: x, status: et === -308 ? y : undefined, w: rw, h: rh, ms: Date.now() - ask, total: Date.now() - t0 });
        } } });
    });
    const dims = async (env) => { const r = await run(facts.bins.xdpyinfo, [], env); const m = /dimensions:\s+(\d+)x(\d+)/.exec(r.stdout); return m ? `${m[1]}x${m[2]}` : 'n/a'; };
    for (const control of [false, true]) {
      const cookie = D.newCookie(); const auth = path.join(dir, `Xauthority-vnc-${control ? 'ctl' : 'real'}`); D.writeXauthority(auth, [{ display: '0', cookieHex: cookie }]);
      const { path: sock } = await D.pictureFile({ id: `da-xvnc-${control ? 'ctl' : 'real'}`, tmpBase: dir });
      const args = D.X_SERVER_ARGS.Xvnc({ authFile: auth, geometry: '1280x800', depth: 24, sock }).concat(control ? ['-AcceptSetDesktopSize=0'] : []);
      const env0 = D.x11Env(base, { display: ':0', authFile: auth });
      const { child, spawned } = D.spawnDetached(facts.bins.Xvnc, args, { env: env0, extraStdio: 'pipe', name: 'Xvnc' });
      await spawned;
      const vncId = idOf(child.pid);   // r7311: recorded at its start
      const display = await new Promise((r) => { let b = ''; child.stdio[3].on('data', (d) => { b += d; const m = /^\s*(\d+)\s*\n/.exec(b); if (m) r(`:${m[1]}`); }); setTimeout(() => r(null), 8000); });
      try {
        ok(!!display, `Xvnc (${control ? 'CONTROL: -AcceptSetDesktopSize=0 appended' : 'the keeper\'s exact argv'}) reported ${display}`);
        D.writeXauthority(auth, [{ display: '0', cookieHex: cookie }, { display, cookieHex: cookie }]);
        const env = D.x11Env(base, { display, authFile: auth });
        const lv = listensOf(D.sessionCensus([child.pid], { fresh: true }));
        ok(lv.tcp.length === 0 && lv.unix.includes(sock) && (fs.statSync(sock).mode & 0o777) === 0o600 && D.listenerHeldBy(sock, [child.pid]) === child.pid, `it listens at its file (0600) and on NO port (${JSON.stringify(lv)})`, lv);
        const before = await dims(env);
        const r = await setDesktopSize(sock, 900, 600);
        await sleep(150);
        const after = await dims(env);
        if (!control) ok(before === '1280x800' && r.enc === -308 && r.status === 0 && r.w === 900 && r.h === 600 && after === '900x600' && r.ms < 2000, `SetDesktopSize 900x600 ⇒ an ExtendedDesktopSize rect (status 0) in ${r.ms} ms and xdpyinfo reads 900x600 (was ${before}) — the framebuffer FOLLOWS the client`, r);
        else ok(before === '1280x800' && after === '1280x800' && (r.status === 1 || verdictOf(r.timeout) || r.status === undefined), `CONTROL: with -AcceptSetDesktopSize=0 the framebuffer stays 1280x800 (reply ${JSON.stringify({ status: r.status, timeout: r.timeout })}) — that flag is the lever, nothing else in the argv`, { before, after, r });
      } finally { await endOwnX(vncId, display); }   // r7311: SIGTERM first, then its own display files
    }
  }
}

console.log('§7 B-bfe6 — the browser binaries: probed beside the rungs, the first family member on PATH, and the SNAP fact');
{
  // fakes on a scratch PATH (never the machine's own inventory — the .131 lesson): a plain google-chrome, a firefox that
  // is Ubuntu's snap shim (a script that execs /snap/bin/firefox — measured shape of this box's /usr/bin/firefox),
  // a chromium-browser symlinked to the plain one
  const bdir = path.join(dir, 'browser-bin');
  fs.mkdirSync(bdir, { recursive: true });
  fs.writeFileSync(path.join(bdir, 'google-chrome'), '#!/bin/sh\nexec /opt/google/chrome/chrome "$@"\n', { mode: 0o755 });
  fs.writeFileSync(path.join(bdir, 'firefox'), '#!/bin/sh\nif ! [ -x /snap/bin/firefox ]; then echo missing >&2; exit 1; fi\nexec /snap/bin/firefox "$@"\n', { mode: 0o755 });
  fs.symlinkSync(path.join(bdir, 'google-chrome'), path.join(bdir, 'chromium-browser'));
  fs.writeFileSync(path.join(bdir, 'firefox-esr'), Buffer.concat([Buffer.from([0x7f, 0x45, 0x4c, 0x46]), Buffer.alloc(64)]), { mode: 0o755 }); // an ELF-shaped binary — never a snap by content
  D.resetBinMemo();
  const f = await D.hostFacts({ env: { PATH: bdir } });
  D.resetBinMemo();
  ok(verdictOf(D.BROWSER_BINS.every((b) => b in f.bins)), `hostFacts probes every browser binary name beside the rung binaries (${D.BROWSER_BINS.join(', ')})`, Object.keys(f.bins));
  ok(f.bins.chromium === null && f.bins['google-chrome'] === path.join(bdir, 'google-chrome') && f.bins['chromium-browser'] === path.join(bdir, 'chromium-browser') && f.bins.firefox === path.join(bdir, 'firefox'), 'present ⇒ its path, absent ⇒ null (chromium absent here)', f.bins);
  ok(verdictOf(same(Object.keys(f.browsers).sort(), ['chromium-browser', 'firefox', 'firefox-esr', 'google-chrome'])), '`browsers` names the present ones only', f.browsers);
  ok(f.browsers.firefox.confinement === 'snap', 'a script that execs /snap/bin/firefox is a SNAP (its profile reach is the snap\'s, not ours)', f.browsers.firefox);
  ok(f.browsers['google-chrome'].confinement === null && f.browsers['chromium-browser'].confinement === null && f.browsers['firefox-esr'].confinement === null, 'a plain script, a symlink to it and an ELF are not snaps', f.browsers);
  ok(D.browserConfinement(path.join(bdir, 'nope')) === null && D.browserConfinement('') === null && D.browserConfinement(null) === null, 'a missing path / nothing ⇒ no claim (null), never a throw');
  const M = require('../src/desktop-apps.js');
  const served = M.browserRowFor(M.DEFAULT_REGISTRY.find((r) => r.id === 'chromium'), f.bins);
  ok(gateOf(served.ok) && served.row.exec === 'chromium-browser' && served.row.path === path.join(bdir, 'chromium-browser'), 'the FACTS feed the PURE pick: chromium absent ⇒ chromium-browser (the next in the family), before google-chrome', served);
  // this box, for the record (never asserted — an inventory is not a fact the suite owns)
  D.resetBinMemo();
  const real = await D.hostFacts({});
  console.log(`  (this box: ${Object.entries(real.browsers).map(([n, b]) => `${n} ${b.path}${b.confinement ? ' [' + b.confinement + ']' : ''}`).join(', ') || 'no browser on PATH'})`);
}

// ── §tree THE TREE IS NEVER WRITTEN (B-0220 generalized, batch r1) ──
// Measured HERE, while every patched copy this run made still exists (the exit
// handlers remove them — a census taken after exit passes on the pre-fix
// placement too). The copies used to be SIBLINGS inside src/ (gitignored, so
// a plain `git status` never saw them) and any suite scanning src/ beside this
// one counted them as product code; they are written to this process's scratch
// dir now (scripts/mutant-copy.mjs).
console.log('§8 (2026-09-25) memory is a FOOTPRINT: ΣPss over the set, one metric per sum, never a sum of VmRSS');
{
  // A FAKE /proc root in the incident's shape: three processes that SHARE most of their pages (one binary, its
  // libraries, a copy-on-write heap). Each maps 800 MB (VmRSS) but its proportional share is 150 MB (Pss): the
  // summed RSS (2.34 GB) crosses the 2 GiB number while the footprint (450 MB) is far below it.
  const RG = require('../src/runaway-guard.js');
  const L = require('../src/keeper-limits.js');
  const froot = path.join(dir, 'fakeproc');
  const statLine = (pid, comm, ut, st, cut, cst, start) => `${pid} (${comm}) S 1 ${pid} ${pid} 0 -1 4194560 100 0 0 0 ${ut} ${st} ${cut} ${cst} 20 0 1 0 ${start} 1000000 200 18446744073709551615 0 0 0 0 0 0 0 0 0 0 0 0 17 0 0 0 0 0 0`;
  const mkPid = (pid, { comm = 'chrome', rssKb, anonKb = null, shmKb = null, pssKb = null, noStatusMem = false, ut = 10, st = 5, cut = 0, cst = 0, start = 5000 + pid } = {}) => {
    const d = path.join(froot, String(pid)); fs.mkdirSync(d, { recursive: true });
    fs.writeFileSync(path.join(d, 'stat'), statLine(pid, comm, ut, st, cut, cst, start));
    const status = [`Name:\t${comm}`, 'State:\tS (sleeping)', `Pid:\t${pid}`];
    if (!noStatusMem) { status.push(`VmRSS:\t${rssKb} kB`); if (anonKb != null) status.push(`RssAnon:\t${anonKb} kB`); status.push('RssFile:\t1 kB'); if (shmKb != null) status.push(`RssShmem:\t${shmKb} kB`); }
    fs.writeFileSync(path.join(d, 'status'), status.join('\n') + '\n');
    if (pssKb != null) fs.writeFileSync(path.join(d, 'smaps_rollup'), `00400000-7fffffffffff ---p 00000000 00:00 0 [rollup]\nRss:\t${rssKb} kB\nPss:\t${pssKb} kB\nPss_Anon:\t${Math.round(pssKb / 2)} kB\n`);
  };
  const MB = 1024;
  mkPid(4101, { rssKb: 800 * MB, anonKb: 200 * MB, shmKb: 10 * MB, pssKb: 150 * MB });
  mkPid(4102, { rssKb: 800 * MB, anonKb: 200 * MB, shmKb: 10 * MB, pssKb: 150 * MB });
  mkPid(4103, { rssKb: 800 * MB, anonKb: 200 * MB, shmKb: 10 * MB, pssKb: 150 * MB });
  const inc = await D.sessionSample([4101, 4102, 4103], { procRoot: froot });
  ok(gateOf(inc) && inc.pids === 3 && inc.memMetric === 'pss' && inc.memBytes === 450 * MB * 1024 && inc.rssBytes === 2400 * MB * 1024, `the incident shape: ΣPss ${inc && inc.memBytes / 2 ** 20} MB is the footprint; ΣVmRSS ${inc && inc.rssBytes / 2 ** 20} MB is kept as a fact`, inc);
  ok(inc.rssBytes > L.GUARD_MEM_BYTES && inc.memBytes < L.GUARD_MEM_BYTES && RG.resourceVerdict(inc, null, 0, 1000).over === null, 'summed RSS is OVER the 2 GiB number, the footprint is not — the verdict (which reads memBytes) says nothing is over');
  const syncTwin = D.sessionSampleSync([4101, 4102, 4103], { procRoot: froot });
  ok(JSON.stringify(syncTwin) === JSON.stringify(inc), 'PARITY: the sync reader over the same fake root is the same sample (one interpretation, parseProcSample)', { syncTwin, inc });
  // the MIXED-metric rule: one member without smaps_rollup ⇒ the WHOLE set drops to the next metric every member has
  mkPid(4104, { rssKb: 800 * MB, anonKb: 200 * MB, shmKb: 10 * MB, pssKb: null });
  const mixed = await D.sessionSample([4101, 4102, 4103, 4104], { procRoot: froot });
  ok(mixed.memMetric === 'anon-sum' && mixed.memBytes === 4 * 210 * MB * 1024, `one member without smaps_rollup ⇒ the WHOLE set drops to Σ(RssAnon+RssShmem) of ALL four (${mixed.memBytes / 2 ** 20} MB) — never a PSS beside an anon+shm — and, several processes, it is 'anon-sum' (CoW + shmem per sharer: over ΣPss 450 MB of the three that answered)`, mixed);
  const mv = RG.resourceVerdict({ ...mixed, memBytes: 3 * 2 ** 30 }, null, 0, 1000);
  ok(mv.memGuard === 'unavailable' && mv.over === null, 'an anon-sum set is recorded, never judged (3 GiB of it ⇒ over null)', mv);
  const lone = await D.sessionSample([4104], { procRoot: froot });
  ok(lone.memMetric === 'anon' && lone.memBytes === 210 * MB * 1024 && RG.resourceVerdict({ ...lone, memBytes: 3 * 2 ** 30 }, null, 0, 1000).memGuard === 'anon', 'ONE process without smaps_rollup keeps \'anon\' — judged (its RssAnon+RssShmem is its own)', lone);
  // the no-smaps AND no-RssAnon fallback: 'rss' — recorded, NOT judged
  mkPid(4105, { rssKb: 3000 * MB });
  const bare = await D.sessionSample([4101, 4105], { procRoot: froot });
  const bv = RG.resourceVerdict(bare, null, 0, 1000);
  ok(bare.memMetric === 'rss' && bare.memBytes === 3800 * MB * 1024 && bv.memGuard === 'unavailable' && bv.over === null, 'neither PSS nor RssAnon readable for some member ⇒ memMetric \'rss\', and the verdict does NOT judge memory (3.7 GB summed RSS, over null)', { bare, bv });
  // a zombie member (no address space: status has no VmRSS line) holds no memory — it must not switch the set's metric off
  mkPid(4106, { comm: 'chrome', noStatusMem: true });
  const zomb = await D.sessionSample([4101, 4106], { procRoot: froot });
  ok(zomb.memMetric === 'pss' && zomb.memBytes === 150 * MB * 1024 && zomb.pids === 2, 'a zombie member (no VmRSS line) counts as an exact 0 in every metric — the set stays judged by PSS', zomb);
  // CPU: own + REAPED ticks over a set (the 2026-09-14 rule, unchanged)
  mkPid(4107, { comm: 'launcher', rssKb: 10 * MB, anonKb: 5 * MB, shmKb: 0, pssKb: 5 * MB, ut: 3, st: 2, cut: 400, cst: 100 });
  const cs = await D.sessionSample([4107], { procRoot: froot });
  ok(cs.cpuTicks === 3 + 2 + 400 + 100, `the set's cpuTicks = own + reaped (${cs.cpuTicks})`);
  // NEGATIVE CONTROL: a copy of the verdict that compares the deprecated rssBytes trips on the incident fixture
  const src = fs.readFileSync(path.join(repo, 'src/runaway-guard.js'), 'utf8');
  const needle = "memGuard !== 'unavailable' && sample.memBytes > L.GUARD_MEM_BYTES";
  ok(src.split(needle).length === 2, 'CONTROL setup: the verdict\'s memory comparison is found exactly once');
  const RGm = MUTDD.load('src/runaway-guard.js', editAnchor(src, needle, 'sample.rssBytes > L.GUARD_MEM_BYTES', "src/runaway-guard.js"), 'rss-sum');
  ok(RGm.resourceVerdict(inc, null, 0, 1000).over !== null, 'CONTROL: a verdict comparing rssBytes calls the incident fixture OVER (the Chrome incident, reproduced) — the shipped one does not');
}

console.log('\n§9 a desktop app never reaches the machine\'s own Wayland desktop (2026-10-02: the owner\'s Blender on xpra :4 opened on the physical screen)');
{
  const env = D.x11Env({ PATH: '/x', HOME: '/h', XDG_RUNTIME_DIR: '/run/user/1000', XDG_SESSION_TYPE: 'wayland', WAYLAND_DISPLAY: 'wayland-0' }, { display: ':4', authFile: '/a' });
  const name = D.NO_WAYLAND_DISPLAY;
  ok(env.WAYLAND_DISPLAY === name && typeof name === 'string' && name.length > 0 && !name.includes('/') && !/^wayland-\d+$/.test(name), `x11Env NAMES a Wayland display that cannot exist (${JSON.stringify(name)}: non-empty, relative ⇒ under XDG_RUNTIME_DIR, no compositor's wayland-N) — a deleted variable lets libwayland default to wayland-0`);
  ok(env.SDL_VIDEODRIVER === 'x11' && env.GDK_BACKEND === 'x11' && env.QT_QPA_PLATFORM === 'xcb' && env.XDG_SESSION_TYPE === 'x11', 'and pins SDL_VIDEODRIVER=x11 beside GDK_BACKEND / QT_QPA_PLATFORM / XDG_SESSION_TYPE (SDL3 prefers Wayland; SDL2 and SDL3 both read this name)');
  const unset = D.x11Env({ PATH: '/x' }, { display: ':4', authFile: '/a' }), empty = D.x11Env({ PATH: '/x', WAYLAND_DISPLAY: '' }, { display: ':4', authFile: '/a' });
  ok(unset.WAYLAND_DISPLAY === name && empty.WAYLAND_DISPLAY === name, 'a base with no WAYLAND_DISPLAY (a server started before login) or an empty one gets the same name — the default socket is exactly what this closes');
  const w = D.withoutWayland(env);
  ok(!('WAYLAND_DISPLAY' in w) && env.WAYLAND_DISPLAY === name && w.DISPLAY === ':4', 'withoutWayland drops the variable on a copy (the input keeps it)');
}
{
  // the keeper's own X parts: x11vnc 0.9.17 EXITS on any WAYLAND_DISPLAY (measured with the name above too), xpra reads any as a Wayland session
  const sdir = path.join(dir, 'wl-parts'); fs.mkdirSync(sdir, { recursive: true });
  const shim = (n, tail) => { const p = path.join(sdir, n); fs.writeFileSync(p, `#!/bin/sh\nenv > "${p}.env"\n${tail}\n`, { mode: 0o755 }); return p; };
  const envOf = async (p) => { for (let i = 0; i < 50 && !fs.existsSync(`${p}.env`); i++) await sleep(60); await sleep(60); return fs.existsSync(`${p}.env`) ? fs.readFileSync(`${p}.env`, 'utf8').split('\n') : null; };
  const xenv = D.x11Env({ PATH: process.env.PATH, HOME: process.env.HOME, WAYLAND_DISPLAY: 'wayland-0' }, { display: ':4', authFile: '/a' });
  const vnc = shim('x11vnc', 'exit 0');
  await D.startX11vnc({ binPath: vnc, display: ':4', authFile: '/a', rfbPort: 5999, env: xenv });
  const ve = await envOf(vnc);
  ok(!!ve && !ve.some((l) => l.startsWith('WAYLAND_DISPLAY=')) && verdictOf(ve.includes('DISPLAY=:4')), 'startX11vnc hands x11vnc an x11Env WITHOUT WAYLAND_DISPLAY (it would exit) — the rest of the env intact', ve && ve.filter((l) => /DISPLAY=/.test(l)));
  const xp = shim('xpra', 'echo 4 >&3\nexec sleep 1');
  const up = await D.startXpra({ binPath: xp, port: 1, dir: sdir, env: xenv, deadlineMs: 4000 }).catch((e) => ({ error: e.message }));
  const xe = await envOf(xp);
  ok(up.display === ':4' && !!xe && !xe.some((l) => l.startsWith('WAYLAND_DISPLAY=')) && verdictOf(xe.includes('XPRA_CLIENT_CAN_SHUTDOWN=0')), 'startXpra hands xpra an x11Env WITHOUT WAYLAND_DISPLAY (its env as before the fix; the shutdown switch kept)', { up: up.display || up.error, wl: xe && xe.filter((l) => /WAYLAND|XPRA_CLIENT/.test(l)) });
  // §5 (g)'s word, read where xpra reads it — its own environment — with no real xpra (主开发 r15439); CONTROL = the module without it
  ok(!!xe && verdictOf(xe.includes('XPRA_SIZEHINTS_SIZE=0')), 'startXpra tells xpra to take a window at its own size (XPRA_SIZEHINTS_SIZE=0 in the environment it is started with)', xe && xe.filter((l) => /^XPRA_/.test(l)));
  {
    const bare = shim('xpra-bare', 'echo 4 >&3\nexec sleep 1');
    const Dw = require(MUTDD.write('src/desktop-display.js', editAnchor(fs.readFileSync(path.join(repo, 'src/desktop-display.js'), 'utf8'), ", XPRA_SIZEHINTS_SIZE: '0' }", ' }', 'src/desktop-display.js'), 'no-size-word'));
    const upW = await Dw.startXpra({ binPath: bare, port: 1, dir: sdir, env: xenv, deadlineMs: 4000 }).catch((e) => ({ error: e.message }));
    const we = await envOf(bare);
    ok(upW.display === ':4' && !!we && we.includes('XPRA_CLIENT_CAN_SHUTDOWN=0') && !we.some((l) => l.startsWith('XPRA_SIZEHINTS_SIZE=')), 'CONTROL: the module without the word starts the same stand-in and its environment names no size word — the line above reads the word, not the stand-in', { up: upW.display || upW.error, env: we && we.filter((l) => /^XPRA_/.test(l)) });
  }
  // lane xpra-ime-mac (UPSTREAM bug, xpra 6.5.4): the scroll encoder loses every frame it picks, on the make_data_packet road
  // AND the video encoder's (XPRA_SCROLL_ALL=0 gates only the first — MEASURED: 93 lost frames through do_video_encode with it
  // set) — so the client advertises no `scroll` (xpra-proto ENCODINGS). The drift guard reads the INSTALLED xpra: what its
  // encode_scrolling does is a MEASURED row per version (an unmeasured version is RED, naming the check to make), and while
  // the row says broken the client must not offer `scroll`.
  {
    const XPRA_PY = '/usr/lib/python3/dist-packages/xpra/server/window';
    const XPRA_SCROLL_BROKEN = { '6.5.4': true }; // measured: queue_damage_packet() called with 3 of its 4 arguments in encode_scrolling
    const PX = await import('../src/lib/xpra-proto.js');
    const realX = D.binOnPath('xpra', { env: process.env });
    const comp = (() => { try { return fs.readFileSync(path.join(XPRA_PY, 'compress.py'), 'utf8'); } catch { return null; } })();
    const vid = (() => { try { return fs.readFileSync(path.join(XPRA_PY, 'video_compress.py'), 'utf8'); } catch { return null; } })();
    if (!realX || !comp || !vid) skip(`the installed xpra's scroll encoder (${!realX ? 'no xpra on PATH' : `no ${XPRA_PY}/{compress,video_compress}.py`})`);
    else {
      const xv = (/v?(\d+\.\d+\.\d+)/.exec(execFileSync(realX, ['--version'], { encoding: 'utf8', timeout: 10000 })) || [])[1] || null;
      const broken = /self\.queue_damage_packet\(packet, damage_time, process_damage_time\)\n/.test(vid) && /def queue_damage_packet\(self, packet: Packet, damage_time: float,\s+process_damage_time: float, options: typedict\)/.test(comp);
      ok(gateOf(Object.prototype.hasOwnProperty.call(XPRA_SCROLL_BROKEN, xv)) && XPRA_SCROLL_BROKEN[xv] === broken, `xpra ${xv}: its encode_scrolling is ${broken ? 'BROKEN (queue_damage_packet without options)' : 'fixed'} — ${Object.prototype.hasOwnProperty.call(XPRA_SCROLL_BROKEN, xv) ? 'the measured row agrees' : 'an UNMEASURED version: read video_compress.py encode_scrolling, record the row (and offer scroll again in xpra-proto ENCODINGS once fixed)'}`, { xv, broken });
      ok(!broken || !PX.ENCODINGS.includes('scroll'), `while xpra ${xv}'s scroll encoder is broken the client offers no scroll encoding (ENCODINGS: ${PX.ENCODINGS.join(', ')}) — a client without it is never scroll-encoded`, PX.ENCODINGS);
    }
  }
  const xs = shim('Xvnc', 'echo 4 >&3\nexec sleep 1');
  const xu = await D.startXServer({ bin: 'Xvnc', binPath: xs, authFile: '/a', rfbPort: 1, env: xenv, deadlineMs: 4000 }).catch((e) => ({ error: e.message }));
  const se = await envOf(xs);
  ok(xu.display === ':4' && !!se && !se.some((l) => l.startsWith('WAYLAND_DISPLAY=')) && verdictOf(se.includes('DISPLAY=:4')), 'startXServer hands the X server an x11Env WITHOUT WAYLAND_DISPLAY too (an Xvnc that is a wrapper around x11vnc would otherwise lose its picture server)', { up: xu.display || xu.error });
}
{
  // THE REAL LEG: libwayland itself, against a scratch runtime dir whose wayland-0 is a plain listening socket (connect() is all it takes)
  const py = D.binOnPath('python3', { env: process.env });
  if (!py) skip('§9 real leg: python3 is not on PATH — the libwayland client cannot run');
  else {
    const rt = path.join(dir, 'xdg-rt'); fs.mkdirSync(rt, { recursive: true, mode: 0o700 });
    let reached = 0;
    const srv = net.createServer((s) => { reached++; s.destroy(); });
    await new Promise((res, rej) => { srv.once('error', rej); srv.listen(path.join(rt, 'wayland-0'), res); });
    const client = [
      'import ctypes, sys',
      'try:',
      '    lib = ctypes.CDLL("libwayland-client.so.0")',
      'except OSError as e:',
      '    print("NOLIB", e); sys.exit(0)',
      'lib.wl_display_connect.restype = ctypes.c_void_p',
      'lib.wl_display_connect.argtypes = [ctypes.c_char_p]',
      'lib.wl_display_disconnect.argtypes = [ctypes.c_void_p]',
      'd = lib.wl_display_connect(None)',
      'print("CONNECTED" if d else "REFUSED")',
      'if d: lib.wl_display_disconnect(d)',
    ].join('\n');
    const connectUnder = async (env) => { const before = reached; const r = await run(py, ['-c', client], env); await sleep(250); return { out: r.stdout.trim(), err: r.stderr.trim().slice(0, 200), reached: reached - before }; };
    const now = D.x11Env({ PATH: process.env.PATH, HOME: process.env.HOME, XDG_RUNTIME_DIR: rt }, { display: ':4', authFile: '/a' });
    const pre = { ...now }; delete pre.WAYLAND_DISPLAY; delete pre.SDL_VIDEODRIVER;   // what x11Env handed an app before the fix
    try {
      const a = await connectUnder(pre);
      if (/^NOLIB/.test(a.out)) skip(`§9 real leg: ${a.out} — libwayland-client is not installed here`);
      else {
        ok(a.out === 'CONNECTED' && a.reached === 1, `CONTROL: under the PRE-FIX env (WAYLAND_DISPLAY deleted) wl_display_connect(NULL) reaches the runtime dir's wayland-0 — the owner's Blender, reproduced (${a.out}, ${a.reached} accepted)`, a);
        const b = await connectUnder(now);
        ok(b.out === 'REFUSED' && b.reached === 0, `under x11Env's env it does NOT — no socket by that name, the default never tried (${b.out}, ${b.reached} accepted)`, b);
        const c = await connectUnder({ ...now, WAYLAND_DISPLAY: 'wayland-0' });
        ok(c.out === 'CONNECTED' && c.reached === 1, `CONTROL: the same client with WAYLAND_DISPLAY=wayland-0 connects — the REFUSED above is the name, not a broken client (${c.out})`, c);
      }
    } finally { await new Promise((res) => srv.close(res)); }
  }
}

console.log('\n§tree the patched copies never touch the tree');
if (!MUTDD.files.length) skip('§tree: no patched copy was made this run (§5 (f) needs xpra) — nothing to measure');
else for (const r of copiesCensus(MUTDD.files, MUTDD.dir, repo, { minCopies: 1 })) ok(verdictOf(r.pass), '§tree ' + r.name + (r.pass ? '' : ' — ' + r.detail));

// lane window-dialog-member: the enumerate parse over a CAPTURED xpra 6.5.4 tree (scripts/fixtures/window-dialog/, the
// GTK fixture's Open dialog): rows TOPMOST FIRST, each client carries `frame` = its xpra corral; seamlessWindows keeps it
{
  const txt = fs.readFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), 'fixtures', 'window-dialog', 'xpra-gtk-open-unshown.tree.txt'), 'utf8');
  const rows = D.parseWininfoTree(txt);
  const dlg = rows.find((r) => r.name === 'Open'), main = rows.find((r) => r.name === 'vs dialog fixture');
  ok(gateOf(dlg) && gateOf(main) && dlg.frame === 0x20000c && main.frame === 0x200006 && dlg.depth === 2 && rows.indexOf(dlg) < rows.indexOf(main), 'dialog fixture: each client row names its corral (`frame`), the dialog listed before (above) its main window', rows.filter((r) => r.frame));
  ok(gateOf(rows.filter((r) => r.depth === 1).every((r) => r.frame === undefined)) && D.seamlessWindows(rows).find((r) => r.name === 'Open').frame === 0x20000c, 'a top-level row has no frame; seamlessWindows keeps a client\'s frame');
}

console.log(`${fail ? `\n${fail} FAILED (${pass} passed` : `\nALL PASS (${pass}`}${skipped ? `, ${skipped} skipped` : ''})`);
process.exit(fail ? 1 : 0);
