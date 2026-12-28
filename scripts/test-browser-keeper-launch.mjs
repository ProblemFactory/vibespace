#!/usr/bin/env node
// test-browser-keeper-launch — THE HEAVY TWIN of test-browser-keeper (B-7e49, lane login-request-card, 主开发 r2535: a leg that starts a
// real child may go to a heavy twin with its table fast). Every leg that STARTS the keeper's node stand-ins — the fake Chrome, the fake
// driver, the fake display keeper — MOVED VERBATIM with its stubs: ② the real spawn + poll (new / stale / torn / missing / exit), ④ the
// keeper on the attach road (start, calls, stop, Chrome's own exit, the shared-root control, cdp_port_missing at the keeper beside the
// others, the heal, the engine block, ⑦ the display holders, the driver road, a display that never came up, the boot, the reconcile),
// B-8b87 the WebRTC policy beside a proxy, B-9584 U2b a profile's own language and zone. The fast suite keeps the TABLE and the TEXT
// pins, and a pin that this file holds these sections. It runs node and its own stand-ins only (no X, no real browser).
// The original description follows.
// lane one-browser-b1 (design q-026 r1 §2.1 / §2.4 / §3 row B1, 2026-10-16): THE ATTACH ROAD — on a machine with xpra the
// keeper spawns Google Chrome ITSELF on a display-only session and agent-browser attaches with `--cdp <port>`. FAST: a fake
// Chrome (node), a fake driver and a fake display keeper — no X, no real browser (the real one is test-browser-live ⑱).
//   ① the argv table + the census over the argv builder (--disable-sync FORBIDDEN, the two flags required) + RED controls
//   ② the port file's three states (PURE table + the real spawn/poll over the fake Chrome: new / stale / missing / exit) + RED
//   ③ the socket dir per config (the rule, the owned-dir check, the call shape) + RED: a shared dir lets close --all cross
//   ④ the keeper: start on the attach road, every driver call `--cdp` in the config's own root, stop, Chrome's own exit, the
//     driver road without xpra (said), a display that never came up, cdp_port_missing at the keeper, the boot, the reconcile
//   ①b lane hotfix-attach-engine-args (2.369.375): an ENGINE's forbidden switch is DROPPED and SAID (never the launch refused);
//     the hub's own forbidden switch is still RED; every launch the road does not start is journaled by name (④'s engine block)
//   ⑦ lane browser-display-holders: the display record reads the conversations attached (holders); a PERSON's stop of the
//     display stamps the record, tells each holder once, and is NEVER healed (RED control: the keeper without the gate heals
//     it on the next tick); the next command starts a new record with no stamp
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratch, deadPort, anchored } from './scratch.mjs';
import { socketPlaces, createHeld, endHeld, childrenOf, armSignalEnd } from './lib/keeper-record-ends.mjs';   // 主开发 r9818 (B-1279): every keeper of this suite on the run's own short socket folder; r15897: what it starts held and ended by identity
import { endId, endChild, idOf } from './lib/ends-by-identity.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const AT = require('../src/browser-attach.js');
const ATL = require('../src/server/browser-attach-launch.js');
const B = require('../src/browser-profiles.js');
const BE = require('../src/browser-stderr.js');
const F = require('../src/browser-facts.js');
const DA = require('../src/desktop-apps.js');
let pass = 0, fail = 0;
const ok = (c, m, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + m); } else { fail++; console.log('  ✗ ' + m + (extra !== undefined ? ' — ' + JSON.stringify(extra).slice(0, 600) : '')); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** a wait that names its effect (lane fast-debt-clear): poll `f` until it holds, at most `ms` — the assert after it judges */
const until = async (f, ms = 3000) => { const end = Date.now() + ms; while (!f() && Date.now() < end) await sleep(10); return f(); };
const S = scratch('bkr'); fs.mkdirSync(S, { recursive: true });
const DP = await deadPort(); // the port the PURE rows name: one the kernel just released, never a fixed one (§81)
/** A mutant copy of a PURE module (one replace, asserted to apply) — the RED controls' instrument. */
function mutant(rel, from, to) {
  const src = fs.readFileSync(path.join(REPO, rel), 'utf8');
  if (!src.includes(from)) throw new Error(`mutant anchor missing in ${rel}: ${from}`);
  const f = path.join(S, 'mut-' + Math.random().toString(36).slice(2) + '-' + path.basename(rel));
  fs.writeFileSync(f, src.replace(from, to));
  return require(f);
}
const quiet = BE.QUIET_LOG_ARGS;   // (①'s, read by ④'s argv leg)
const SIGNIN = require('../src/browser-verbs.js').SIGNIN_OFF_ARG;   // r13289: a new stock profile's attach argv carries it (the guard's «new»)

// ═══ ② THE PORT FILE ═══
console.log('— ② the port file\'s three states (the real spawn over a fake Chrome)');
// the real spawn + poll, over a fake Chrome (node): the modes ok / stale / never / exit
const FAKE_BIN = path.join(S, 'bin'); fs.mkdirSync(FAKE_BIN, { recursive: true });
const STATE = path.join(S, 'state'); fs.mkdirSync(STATE, { recursive: true });
fs.writeFileSync(path.join(FAKE_BIN, 'google-chrome'), `#!${process.execPath}
if (process.argv.includes('--version')) { console.log('Google Chrome 154.0.8037.57'); process.exit(0); }   // row B-e523: every start asks it, over a folder that a browser wrote
const http = require('http'), fs = require('fs'), path = require('path');
const ST = process.env.FAKE_STATE; const args = process.argv.slice(2);
const udd = (args.find((a) => a.startsWith('--user-data-dir=')) || '').slice(16);
let mode = 'ok'; try { mode = fs.readFileSync(path.join(ST, 'chrome-mode'), 'utf8').trim(); } catch {}
try { mode = fs.readFileSync(path.join(ST, 'chrome-mode-' + udd.replace(/[^A-Za-z0-9]/g, '_')), 'utf8').trim(); } catch {} // one profile's own mode (the cdp_port_missing keeper leg)
// B-7e49: its port is written 15 ms after it listens; a leg that reads the WAIT itself (② new: r.ms >= 100) sets chrome-delay (120 ms)
let delay = 15; try { delay = Number(fs.readFileSync(path.join(ST, 'chrome-delay'), 'utf8').trim()) || delay; } catch {}
// r15897: ITS OWN BIRTH, its number and its start, before anything else it does: the suite ends it by this and by nothing else
fs.appendFileSync(path.join(ST, 'births.log'), JSON.stringify({ what: 'the fake Chrome of ' + path.basename(udd), dir: udd, ...(require(${JSON.stringify(path.join(REPO, 'src/proc-identity.js'))}).identityOf(process.pid) || { pid: process.pid }) }) + '\\n');
fs.appendFileSync(path.join(ST, 'chrome.log'), JSON.stringify({ pid: process.pid, args, mode, DISPLAY: process.env.DISPLAY || null, XAUTHORITY: process.env.XAUTHORITY || null, TMPDIR: process.env.TMPDIR || null, TZ: process.env.TZ || null, LC_ALL: process.env.LC_ALL || null, LC_CTYPE: process.env.LC_CTYPE || null, LANG: process.env.LANG || null, ab: Object.keys(process.env).filter((k) => k.startsWith('AGENT_BROWSER_')) }) + '\\n');
process.on('SIGTERM', () => process.exit(0));
if (mode === 'exit') { console.error('ERROR: the profile appears to be in use by another Google Chrome process'); process.exit(21); }
const pfile = path.join(udd, 'DevToolsActivePort');
const srv = http.createServer((q, r) => { r.setHeader('content-type', 'application/json'); r.end(JSON.stringify({ Browser: 'Chrome/154.0.8037.57', webSocketDebuggerUrl: 'ws://127.0.0.1:' + srv.address().port + '/devtools/browser/fake-0001' })); });
srv.listen(0, '127.0.0.1', () => setTimeout(() => {
  if (mode === 'ok') fs.writeFileSync(pfile, srv.address().port + '\\n/devtools/browser/fake-0001\\n');
  // the stale file WHOLE (lane bl-windows): written aside, backdated, renamed in — never a fresh file for a moment (the launcher reads
  // mtime and text apart: a poll between a write and its backdate took the dead port 9 — a box-zone red); a stall where the old
  // window was proves it shut. 'stale-torn' = the old order (write, then backdate) with a stall between: the control
  if (mode === 'stale') { const tmp = pfile + '.tmp'; fs.writeFileSync(tmp, '9\\n/devtools/browser/dead-0001\\n'); const t = new Date(Date.now() - 3600e3); fs.utimesSync(tmp, t, t); Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 300); fs.renameSync(tmp, pfile); }
  if (mode === 'stale-torn') { fs.writeFileSync(pfile, '9\\n/devtools/browser/dead-0001\\n'); Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1500); const t = new Date(Date.now() - 3600e3); fs.utimesSync(pfile, t, t); }
}, delay));
`, { mode: 0o755 });
// 主开发 r11172: THE VENDOR's LAUNCHER SHAPE — the packaged Chrome's own three lines before its exec (its input /dev/null, its output and
// error re-pointed through a `cat` each, then exec of the browser): the fake Chrome behind it runs with its output a pipe, a direct child
// holding the file the spawner handed. Its cats end when their input closes (the browser's end)
const LAUNCH_BIN = path.join(S, 'bin-launcher'); fs.mkdirSync(LAUNCH_BIN, { recursive: true });
fs.writeFileSync(path.join(LAUNCH_BIN, 'google-chrome'), ['#!/bin/bash', 'exec < /dev/null', 'exec > >(exec cat)', 'exec 2> >(exec cat >&2)', 'exec -a "$0" ' + JSON.stringify(path.join(FAKE_BIN, 'google-chrome')) + ' "$@"', ''].join('\n'), { mode: 0o755 });
const chromeLog = () => { try { return fs.readFileSync(path.join(STATE, 'chrome.log'), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
const setMode = (m) => fs.writeFileSync(path.join(STATE, 'chrome-mode'), m);
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
// ── WHAT THIS SUITE STARTS, AND ITS END (row B-a2fc, 主开发 r15897) ──────────────────────────────────────────────────────────────────
// A green run (row 3812: 108 passed) left one fake Chrome running: a browser its keeper has SET ASIDE is ended by no Stop (the keeper's
// own law), and the suite ended with its keepers. So each stand-in writes its own birth, pid AND start, into births.log (never cut short,
// unlike chrome.log); at each scene's end, and at the suite's, what still stands is ended by that identity, with what runs under it
// (scripts/lib/keeper-record-ends.mjs), and read again: ONE THAT STAYS IS A RED BY ITS NAME. Nothing by a pattern, nothing by a number
const HELD = createHeld(), NO_START = [];
const bornOf = (rec) => ({ pid: rec.pid, starttime: rec.starttime });
const endRec = (rec) => endId(bornOf(rec), 'SIGKILL');   // a keeper's record carries its browser's start beside its number
const births = () => { const f = path.join(STATE, 'births.log'); return fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []; };
const holdBorn = (scene, beside = null) => {   // beside = the folder of a browser another scene still runs: neither held nor ended here
  for (const b of births()) {
    if (beside !== null && b.dir === beside) continue;
    if (b.starttime == null) { if (!NO_START.some((x) => x.pid === b.pid)) NO_START.push(b); continue; }
    HELD.add(b, b.what, scene); HELD.addTree(b, b.what, scene);   // …and its children, read while it lives (the launcher's two cats)
  }
};
const sameBorn = (a, b) => a.pid === b.pid && String(a.starttime) === String(b.starttime);
const nameOf = (id) => `${id.kind}, pid ${id.pid} (${id.from})`;
const sceneEnds = (scene, { beside = null, last = false } = {}) => {
  holdBorn(scene, beside);
  if (last) for (const c of childrenOf(process.pid)) HELD.add(idOf(c), 'a child of this suite that wrote no birth', scene);
  const stood = HELD.standing(); endHeld(HELD); const left = HELD.standing();
  if (stood.length) console.log(`  · ${scene}: still running at its end, ended there by its identity: ${stood.map(nameOf).join(' · ')}`);
  ok(left.length === 0 && NO_START.length === 0, `r15897 the end of «${scene}»: nothing it started runs on (${HELD.named()} held so far, each by its pid and start)`, { left: left.map(nameOf), noStart: NO_START });
};
const endAll = () => { try { holdBorn('a run cut short'); } catch (e) { console.error(`  the births at the end: ${e && e.message}`); } endHeld(HELD); return { line: `${HELD.named()} held; running after the end: ${HELD.standing().map(nameOf).join(' · ') || 'none'}` }; };
process.on('exit', endAll); armSignalEnd(endAll);   // a throw, a process.exit, a signal: the same end
const baseEnv = { PATH: `${FAKE_BIN}:/usr/bin:/bin`, HOME: S, FAKE_STATE: STATE };
ok(ATL.chromeExecutable(baseEnv) === path.join(FAKE_BIN, 'google-chrome') && ATL.chromeExecutable({ PATH: path.join(S, 'nobin') }) === null, 'the executable: google-chrome first on the keeper\'s PATH (never process.env\'s); none ⇒ null');
const PD = path.join(S, 'profile-io'); fs.mkdirSync(PD, { recursive: true });
setMode('ok');
fs.writeFileSync(path.join(PD, 'DevToolsActivePort'), '9\n/devtools/browser/dead-0000\n'); // a killed Chrome's file — deleted BEFORE the spawn
fs.writeFileSync(path.join(STATE, 'chrome-delay'), '120');   // this leg reads the spawn's WAIT (r.ms >= 100): the port comes 120 ms after the listen
let r = await ATL.spawnChrome({ exe: path.join(FAKE_BIN, 'google-chrome'), argv: ['--remote-debugging-port=0', `--user-data-dir=${PD}`], env: baseEnv, profileDir: PD, logFile: path.join(S, 'io.log') });
ok(gateOf(r.ok) && r.port > 9 && r.wsPath === '/devtools/browser/fake-0001' && gateOf(alive(r.pid)) && r.ms >= 100, 'new: the spawn deletes the stale file, waits for the NEW one and answers its port (never the dead 9)', { ...r, child: undefined });
fs.rmSync(path.join(STATE, 'chrome-delay'), { force: true });
endChild(r.child, 'SIGTERM');   // its own handle (the launcher hands the child): never a number
setMode('stale');
let t = Date.now();
r = await ATL.spawnChrome({ exe: path.join(FAKE_BIN, 'google-chrome'), argv: [`--user-data-dir=${PD}`], env: baseEnv, profileDir: PD, logFile: path.join(S, 'io.log'), waitMs: 900 });
const stalePid = chromeLog().pop().pid; await until(() => !alive(stalePid));
ok(!r.ok && r.code === 'cdp_port_missing' && gateOf(/stale one/.test(r.error)) && Date.now() - t >= 900 && !alive(stalePid), 'stale: a port file older than the spawn is never taken — cdp_port_missing at the deadline, the Chrome it spawned ended', r);
// CONTROL (lane bl-windows — a race proven by a stall placed in its window, never by the clock): the fixture's OLD order, the
// file written fresh and backdated only after a stall ⇒ the launcher takes the dead port 9 — the box-zone red's own values
setMode('stale-torn');
r = await ATL.spawnChrome({ exe: path.join(FAKE_BIN, 'google-chrome'), argv: [`--user-data-dir=${PD}`], env: baseEnv, profileDir: PD, logFile: path.join(S, 'io.log'), waitMs: 900 });
const tornPid = chromeLog().pop().pid; endChild(r.child, 'SIGKILL'); await until(() => !alive(tornPid), 5000);   // B-7e49: its 1500 ms stall holds a SIGTERM until it ends; the launcher's answer is already read
ok(r.ok === true && r.port === 9 && r.wsPath === '/devtools/browser/dead-0001' && !alive(tornPid), 'CONTROL — the stale file written fresh and backdated after a stall (the fixture\'s old order): the launcher takes the dead port 9 — the leg above writes it whole and runs WITH a stall in that window', { ...r, child: undefined });
setMode('never');
r = await ATL.spawnChrome({ exe: path.join(FAKE_BIN, 'google-chrome'), argv: [`--user-data-dir=${PD}`], env: baseEnv, profileDir: PD, logFile: path.join(S, 'io.log'), waitMs: 600 });
const neverPid = chromeLog().pop().pid; await until(() => !alive(neverPid));
ok(!r.ok && r.code === 'cdp_port_missing' && !/stale one/.test(r.error) && !alive(neverPid), 'missing: no file at all ⇒ cdp_port_missing, the Chrome ended', r);
setMode('exit');
r = await ATL.spawnChrome({ exe: path.join(FAKE_BIN, 'google-chrome'), argv: [`--user-data-dir=${PD}`], env: baseEnv, profileDir: PD, logFile: path.join(S, 'io.log'), waitMs: 3000 });
ok(!r.ok && r.code === 'launch_failed' && gateOf(/exit code 21/.test(r.error)) && verdictOf(/in use by another Google Chrome/.test(r.error)), 'an early exit is said with its code and its last words (the log FILE, never a pipe) — launch_failed, never the deadline\'s cdp_port_missing: it was seen before the deadline', r);

sceneEnds('② the port file');

// B-fbbe (lane nl-mounts, 主开发 r7903 / r7934 — its fresh read's should: the attach road held by its EFFECT, not its spelling): the
// Chrome the launcher starts gets a UTF-8 character type when the env it is handed names none, or C / POSIX (src/browser-verbs.js, the
// ONE verdict; the name from the walk asked once a process); a person's real charset stays — RED: the launcher as released
{
  setMode('ok');
  const PL = path.join(S, 'profile-locale'); fs.mkdirSync(PL, { recursive: true });
  const ATLSRC = fs.readFileSync(path.join(REPO, 'src/server/browser-attach-launch.js'), 'utf8');
  const launchLoc = async (M, env) => {
    const x = await M.spawnChrome({ exe: path.join(FAKE_BIN, 'google-chrome'), argv: [`--user-data-dir=${PL}`], env, profileDir: PL, logFile: path.join(S, 'locale.log') });
    const e = x.ok ? (chromeLog().find((y) => y.pid === x.pid) || null) : null;
    if (x.ok) { try { x.child.kill('SIGTERM'); } catch { } await until(() => !alive(x.pid)); }   // its own handle (the launcher hands the child): never a number
    return { ok: !!x.ok, LC_ALL: e && e.LC_ALL, LC_CTYPE: e && e.LC_CTYPE, LANG: e && e.LANG };
  };
  const UTF8 = /\.utf-?8$/i;
  const none = await launchLoc(ATL, baseEnv), own = await launchLoc(ATL, { ...baseEnv, LANG: 'fr_FR.ISO-8859-1' }), all = await launchLoc(ATL, { ...baseEnv, LC_ALL: 'C' });
  ok(none.ok && UTF8.test(none.LC_CTYPE || '') && !none.LANG && !none.LC_ALL && own.ok && own.LANG === 'fr_FR.ISO-8859-1' && !own.LC_CTYPE && all.ok && all.LANG === 'C' && !all.LC_ALL && UTF8.test(all.LC_CTYPE || ''),
    `B-fbbe: the attach road's Chrome — no locale ⇒ LC_CTYPE ${none.LC_CTYPE} alone; a person's fr_FR.ISO-8859-1 untouched; LC_ALL=C ⇒ LANG=C + a UTF-8 LC_CTYPE`, { none, own, all });
  const NOB = mutantCopies('bfbbe-attach', REPO).load('src/server/browser-attach-launch.js', editAnchor(ATLSRC, '    env = BV.withUtf8Ctype(env, name, platform, { verified });', '', 'src/server/browser-attach-launch.js'), 'bfbbe-noattach');
  const red = await launchLoc(NOB, baseEnv);
  ok(red.ok && !red.LC_CTYPE && !red.LANG && !red.LC_ALL, 'RED (the launcher as released): the attach road\'s Chrome starts with no locale at all — the reported harm', red);
}

sceneEnds('B-fbbe the character type');

const SOCKBASE = socketPlaces().attachSocketBase || path.join(S, 's'); fs.mkdirSync(SOCKBASE, { recursive: true }); // production's base is /tmp (it exists); the run's own SHORT one: a start's folder carries the VibeSpace's id (row B-3f56), so a base has 18 signs at the most   // (③'s, the keeper's socket base)

// ═══ ④ THE KEEPER ═══
console.log('— ④ the keeper on the attach road');
// the fake DRIVER: logs every call; `--cdp` is taken off and recorded; `close --all` closes EVERY session under its socket
// root (the M0 worst case — the real 0.38.2 scopes it to the namespace: tools/probe1.sh e1), so only a per-config root
// keeps another config's sessions; a call WITHOUT --cdp that opens is a LAUNCH (the driver road), logged
fs.writeFileSync(path.join(FAKE_BIN, 'agent-browser'), `#!${process.execPath}
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const ST = process.env.FAKE_STATE; let argv = process.argv.slice(2); let cdp = null;
if (argv[0] === '--cdp') { cdp = argv[1]; argv = argv.slice(2); }
const E = (k) => process.env[k] || null;
const root = E('AGENT_BROWSER_SOCKET_DIR') || path.join(ST, 'default-root'); const ns = E('AGENT_BROWSER_NAMESPACE') || 'default'; const sess = E('AGENT_BROWSER_SESSION') || 'default';
const out = (o) => { console.log(JSON.stringify(o)); };
if (argv[0] === '--version') { console.log('agent-browser 0.38.2'); process.exit(0); }
fs.appendFileSync(path.join(ST, 'ab.log'), JSON.stringify({ argv, cdp, ns, sess, root: E('AGENT_BROWSER_SOCKET_DIR'), profile: E('AGENT_BROWSER_PROFILE'), config: E('AGENT_BROWSER_CONFIG'), envCdp: E('AGENT_BROWSER_CDP'), headed: E('AGENT_BROWSER_HEADED'), webmcp: E('AGENT_BROWSER_NO_WEBMCP') }) + '\\n');
const sdir = path.join(root, 'fake-sessions', ns); const sfile = path.join(sdir, sess);
const dstate = path.join(ST, 'driver-' + ns + '.json');
const readD = () => { try { return JSON.parse(fs.readFileSync(dstate, 'utf8')); } catch { return null; } };
const PI = require(${JSON.stringify(path.join(REPO, 'src/proc-identity.js'))}); const aliveD = (d) => PI.aliveIdentity(d) === true;   // r15897: the browser it started is known by its number AND its start, as its own state file wrote them
if (argv[0] === 'close' && argv[1] === '--all') { fs.rmSync(path.join(root, 'fake-sessions'), { recursive: true, force: true }); const d = readD(); if (!cdp && d && aliveD(d)) PI.signalIdentity(d, 'SIGKILL'); out({ success: true, data: { closed: 1 } }); process.exit(0); }
if (argv[0] === 'session' && argv[1] === 'info') { const d = readD(); const act = !cdp && !!(d && aliveD(d)); out({ success: true, data: { active: act, pid: act ? d.pid : null, socketDir: path.join(root, 'run'), version: '0.38.2' } }); process.exit(0); }
if (argv[0] === 'get' && argv[1] === 'cdp-url') { out({ success: true, data: { cdpUrl: 'ws://127.0.0.1:9/devtools/browser/fake-driver' } }); process.exit(0); }
if (!cdp && !E('AGENT_BROWSER_CDP') && argv[0] === 'open') { const c = spawn('sleep', ['600'], { detached: true, stdio: 'ignore' }); c.unref(); const id = PI.identityOf(c.pid) || { pid: c.pid }; fs.appendFileSync(path.join(ST, 'births.log'), JSON.stringify({ what: 'the fake driver browser of ' + ns, dir: ns, ...id }) + '\\n'); fs.writeFileSync(dstate, JSON.stringify(id)); fs.appendFileSync(path.join(ST, 'launches.log'), JSON.stringify({ ns, pid: c.pid }) + '\\n'); out({ success: true, data: { url: 'about:blank' } }); process.exit(0); }
fs.mkdirSync(sdir, { recursive: true }); fs.writeFileSync(sfile, String(cdp || E('AGENT_BROWSER_CDP')));
out({ success: true, data: { ok: true, tabs: [] } }); process.exit(0);
`, { mode: 0o755 });
const abLog = () => { try { return fs.readFileSync(path.join(STATE, 'ab.log'), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
const launches = () => { try { return fs.readFileSync(path.join(STATE, 'launches.log'), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
const sessionsUnder = (root) => { try { return fs.readdirSync(path.join(root, 'fake-sessions')).flatMap((n) => fs.readdirSync(path.join(root, 'fake-sessions', n)).map((x) => `${n}/${x}`)); } catch { return []; } };
// the fake DISPLAY KEEPER (the desktop keeper's five methods)
const dcalls = []; const dlive = new Map(); let dn = 0; let fakeXpra = true; let fakeDisplayFail = false;
const DK = {
  facts: async () => ({ bins: fakeXpra ? { xpra: '/usr/bin/xpra', xauth: '/usr/bin/xauth' } : { xpra: null, xauth: '/usr/bin/xauth' } }),
  launchDisplay: async (body) => { dcalls.push(['launch', body.forBrowser, body.label]); if (fakeDisplayFail) return { id: 'da-fail', state: 'failed', lastError: 'xpra exited (code 1)' }; const id = `da-fake-${++dn}`; const rec = { id, kind: DA.DISPLAY_FOR_BROWSER, forBrowser: body.forBrowser, state: 'ready', display: ':' + (90 + dn), label: DA.displayForBrowserLabel(body.label) }; dlive.set(id, rec); return { ...rec }; },
  x11EnvFor: (id) => (dlive.has(id) ? { DISPLAY: dlive.get(id).display, XAUTHORITY: path.join(S, 'xauth-' + id) } : null),
  stop: async (id, o) => { dcalls.push(['stop', id, o && o.why]); const r0 = dlive.get(id); dlive.delete(id); return r0 ? { ...r0, state: 'exited' } : null; },
  liveRecords: () => [...dlive.values()],
};
const K = require('../src/server/browser-keeper.js');
const DATA = path.join(S, 'data'); const HOME = path.join(S, 'home'); fs.mkdirSync(DATA, { recursive: true }); fs.mkdirSync(HOME, { recursive: true });
const rtEnv = { PATH: `${FAKE_BIN}:/usr/bin:/bin`, HOME, FAKE_STATE: STATE, XDG_RUNTIME_DIR: path.join(S, 'xdg'), AGENT_BROWSER_SESSION: 'leaked-from-the-server' };
const settings = { 'browser.idleTimeoutMs': 600000 };
const journal = [];
const jlog = { log(m) { journal.push(String(m)); }, warn(m) { journal.push(String(m)); }, error() { } };
const mk = (extra = {}) => K.create({ ...socketPlaces(), dataDir: DATA, homeDir: HOME, env: () => rtEnv, serverSetting: (x) => settings[x], serverNotice: () => 1, liveKeys: () => new Set(), runtime: F.createBrowserRuntime({ env: rtEnv }), facts: F.createBrowserFacts({ env: rtEnv }), log: jlog, install: false, tickMs: 3600e3, displaySessions: DK, attachSocketBase: SOCKBASE, ...extra });
let k = mk();
const pA = k.createProfile({ label: 'Work' }, { owner: { kind: 'instance', id: null } });
const pB = k.createProfile({ label: 'Bank' }, { owner: { kind: 'instance', id: null } });
setMode('ok'); fs.writeFileSync(path.join(STATE, 'chrome.log'), '');
let vA = await k.start(pA.id, { why: 'test' });
const recA = k._reg().browsers[pA.id];
const cl = chromeLog().pop();
ok(vA.state === 'ready' && recA.launch === 'attach' && gateOf(/own display \(xpra\)/.test(recA.launchWhy)) && gateOf(recA.displaySession) && recA.displaySession.id === 'da-fake-1' && recA.displaySession.display === ':91', 'start: the ATTACH road on a machine with xpra — the record says which road and why, and names its display session', { launch: recA.launch, why: recA.launchWhy, ds: recA.displaySession });
ok(dcalls[0][0] === 'launch' && dcalls[0][1] === pA.id && dcalls[0][2] === 'Work' && recA.pid === cl.pid && gateOf(alive(recA.pid)) && verdictOf(Number.isInteger(recA.starttime)), 'the display-only session asked for THIS profile; the record\'s process IS the spawned Chrome (pid + starttime)', { dcalls, pid: recA.pid, cl: cl.pid });
ok(JSON.stringify(cl.args) === JSON.stringify(AT.attachArgv({ profileDir: pA.dir, mark: B.keeperMarkArg(pA.id), hub: B.hubMarkArg(k.hubSwitch()), quiet, extra: [SIGNIN] }).argv) && gateOf(cl.args.includes(B.hubMarkArg(k.hubSwitch()))), 'Chrome ran with the argv table\'s argv for its profile (mark + this hub\'s own switch beside it, row B-456e U3 + quiet switches; no --disable-sync)', cl.args);
ok(cl.DISPLAY === ':91' && cl.XAUTHORITY === path.join(S, 'xauth-da-fake-1') && cl.ab.length === 0 && gateOf(cl.TMPDIR) && verdictOf(cl.TMPDIR.startsWith(DATA)), 'its env: the display session\'s DISPLAY + XAUTHORITY, the keeper\'s short TMPDIR, NO AGENT_BROWSER_* key (a leaked server one dropped)', cl);
ok(gateOf(B.isLoopbackCdpUrl(recA.cdpUrl)) && gateOf(recA.cdpUrl.endsWith('/devtools/browser/fake-0001')) && recA.cdpPort === Number(new URL(recA.cdpUrl).port) && recA.browser.pid === recA.pid && recA.cdpBrowser === 'Chrome/154.0.8037.57', 'the cdpUrl = the NEW port file\'s ws url (the endpoint asked: its build recorded)', { cdpUrl: recA.cdpUrl, port: recA.cdpPort, b: recA.cdpBrowser });
ok(gateOf(k.hubSwitch()) && recA.socketDir === path.join(SOCKBASE, `vs-ab-${process.getuid()}`, `${pA.id}-${k.hubSwitch()}`) && verdictOf(fs.statSync(recA.socketDir).isDirectory()), 'its socket dir is the config\'s own, and this VibeSpace\'s own: its id stands behind the profile\'s (row B-3f56)', recA.socketDir);
ok(launches().length === 0 && verdictOf(abLog().every((c) => c.argv[0] !== 'open')), 'the driver never launched a browser for it');
// every driver call on the attach record: --cdp first, the config's root, never a directory or the LAUNCH file
const o = await k.leaseCliOpts(pA.id, 'bk-00000001');
ok(gateOf(o) && o.extraEnv.AGENT_BROWSER_CDP === recA.cdpUrl, 'a lease\'s options carry the record\'s url (leaseCdpUrl unchanged)', o);
const rt0 = abLog().length;
// the keeper's own (configured) runtime under the LEASE's session — the shape of every agentTabAct / tab / stream call
await k._runtime.exec(k.nsOf(pA.id), ['tab', 'list', '--json'], o);
await k._runtime.streamPort(k.nsOf(pA.id), { session: o.session, extraEnv: o.extraEnv });
const viaRuntime = abLog().slice(rt0);
ok(viaRuntime.length >= 2 && verdictOf(viaRuntime.every((c) => c.cdp === recA.cdpUrl && c.cdp === o.extraEnv.AGENT_BROWSER_CDP && c.root === recA.socketDir && c.profile === null && c.envCdp === null && c.headed === null && c.ns === 'vs-' + pA.id && c.sess === o.session && path.basename(c.config || '') === 'machine.json')), 'a lease-session call (tab list, the stream\'s status) runs `--cdp <the SAME ws url the agent\'s pairs carry>` FIRST in the config\'s own root — no profile dir, no env CDP, no launch key, the lease file', viaRuntime);
// row B-4112 (主开发 r15036): THE ATTACH ROAD's launch decides the WebMCP pair ONCE and stamps the record; its attached calls and the
// agent's answer follow the stamp — and a record without one (a browser running at the hub's update) gets nothing until its next launch
{
  const forIt = [`AGENT_BROWSER_SESSION=${o.session}`, `AGENT_BROWSER_NAMESPACE=${k.nsOf(pA.id)}`], call = async () => { const n0 = abLog().length; await k._runtime.exec(k.nsOf(pA.id), ['tab', 'list', '--json'], o); return { calls: abLog().slice(n0).map((c) => c.webmcp), answer: k.webmcpPairsForAnswer({ pairs: forIt }).join() }; };
  const stamped = recA.webmcpOff; delete recA.webmcpOff; const bare = await call(); recA.webmcpOff = stamped; const withIt = await call();
  ok(stamped === true && verdictOf(viaRuntime.every((c) => c.webmcp === '1')) && verdictOf(withIt.calls.length === 1 && withIt.calls[0] === '1' && withIt.answer === 'AGENT_BROWSER_NO_WEBMCP=1'), 'B-4112 the attach road stamps its launch: every attached call and the agent\'s answer carry the pair', { stamped, viaRuntime: viaRuntime.map((c) => c.webmcp), withIt });
  ok(verdictOf(bare.calls.length === 1 && bare.calls[0] === null && bare.answer === ''), 'B-4112 …and the same browser WITHOUT the stamp (one running at the update) gets the pair on no call and in no answer', bare);
}
const rootB = path.join(SOCKBASE, `vs-ab-${process.getuid()}`, `${pB.id}-${k.hubSwitch()}`); fs.mkdirSync(rootB, { recursive: true });
// B's session lives in ITS root (another config) — must survive A's stop
fs.mkdirSync(path.join(rootB, 'fake-sessions', 'vs-' + pB.id), { recursive: true });
fs.writeFileSync(path.join(rootB, 'fake-sessions', 'vs-' + pB.id, 'vs-bk-00000002'), 'x');
fs.mkdirSync(path.join(recA.socketDir, 'fake-sessions', 'vs-' + pA.id), { recursive: true });
fs.writeFileSync(path.join(recA.socketDir, 'fake-sessions', 'vs-' + pA.id, 'vs-bk-00000001'), 'x');
const chromeA = recA.pid;
const before = abLog().length;
vA = await k.stop(pA.id, { why: 'user' });
const stopCalls = abLog().slice(before);
const closeAll = stopCalls.find((c) => c.argv[0] === 'close' && c.argv[1] === '--all');
ok(gateOf(closeAll) && closeAll.cdp === recA.cdpUrl && closeAll.root === recA.socketDir && closeAll.profile === null && closeAll.envCdp === null && closeAll.headed === null && closeAll.ns === 'vs-' + pA.id, 'stop: the driver\'s close --all ran `--cdp <its ws url>` in the config\'s own root, no profile dir, no launch key', closeAll);
ok(gateOf(closeAll) && gateOf(closeAll.config) && path.basename(closeAll.config) === 'machine.json', '…naming the LEASE file (the one the agent\'s own commands name), never the launch file machine-<id>.json', closeAll && closeAll.config);
await until(() => !alive(chromeA) && dcalls.some((c) => c[0] === 'stop' && c[1] === 'da-fake-1'));
ok(vA.state === 'stopped' && !alive(chromeA) && gateOf(dcalls.some((c) => c[0] === 'stop' && c[1] === 'da-fake-1')) && !dlive.has('da-fake-1'), 'the Chrome was ended by its identity and its display session went with it', { state: vA.state, dcalls });
ok(sessionsUnder(recA.socketDir).length === 0 && sessionsUnder(rootB).length === 1, 'close --all ended config A\'s sessions and NOT config B\'s (another root)', { a: sessionsUnder(recA.socketDir), b: sessionsUnder(rootB) });
// RED control: one shared root for both configs ⇒ the same close --all ends B's session too
{
  const shared = path.join(S, 'shared-root');
  fs.mkdirSync(path.join(shared, 'fake-sessions', 'vs-' + pB.id), { recursive: true }); fs.writeFileSync(path.join(shared, 'fake-sessions', 'vs-' + pB.id, 'vs-bk-00000002'), 'x');
  const { execFileSync } = await import('node:child_process');
  const c = AT.attachCall(['close', '--all'], { AGENT_BROWSER_NAMESPACE: 'vs-' + pA.id, AGENT_BROWSER_SESSION: 'vs-' + pA.id, FAKE_STATE: STATE, PATH: rtEnv.PATH }, { cdp: 'ws://127.0.0.1:9/devtools/browser/x', socketDir: shared });
  execFileSync(path.join(FAKE_BIN, 'agent-browser'), c.args, { env: c.env });
  ok(sessionsUnder(shared).length === 0, 'CONTROL: configs sharing one socket root ⇒ A\'s close --all ended B\'s session (the crossing the per-config root prevents)');
}
sceneEnds('④ start, calls, stop');
// cdp_port_missing AT THE KEEPER (judged below, after the heal and the two driver-road legs): a Chrome that never writes
// its port waits out the product's real 5 s PORT_WAIT_MS. Lane fast-debt-clear: it runs on its OWN keeper (its own data
// dir, its own fake display keeper, its mode in its own profile's file), so the deadline elapses BESIDE the legs between
// — they share no keeper, record, display session, display count, mode or tick with it (the heal's reconcile walks DK's
// sessions, never this one's); the stale / missing legs above keep their own (shorter) deadlines
const isolatedDisplays = (tag) => { const calls = [], live = new Map(); let n = 0; return { calls, live, DK: {
  facts: async () => ({ bins: { xpra: '/usr/bin/xpra', xauth: '/usr/bin/xauth' } }),
  launchDisplay: async (body) => { calls.push(['launch', body.forBrowser, body.label]); const id = `da-${tag}-${++n}`; const rec = { id, kind: DA.DISPLAY_FOR_BROWSER, forBrowser: body.forBrowser, state: 'ready', display: ':' + (190 + n), label: DA.displayForBrowserLabel(body.label) }; live.set(id, rec); return { ...rec }; },
  x11EnvFor: (id) => (live.has(id) ? { DISPLAY: live.get(id).display, XAUTHORITY: path.join(S, 'xauth-' + id) } : null),
  stop: async (id, o) => { calls.push(['stop', id, o && o.why]); const r0 = live.get(id); live.delete(id); return r0 ? { ...r0, state: 'exited' } : null; },
  liveRecords: () => [...live.values()],
} }; };
const DM = isolatedDisplays('mute');
const kM = mk({ dataDir: path.join(S, 'data-mute'), displaySessions: DM.DK, hubSwitchOf: () => null });   // row B-3f56: …and a VibeSpace whose own id is not certain: its folder has the name without one (read below)
const pE = kM.createProfile({ label: 'Mute' }, { owner: { kind: 'instance', id: null } });
fs.writeFileSync(path.join(STATE, 'chrome-mode-' + pE.dir.replace(/[^A-Za-z0-9]/g, '_')), 'never');
const tE = Date.now();
const muteRun = kM.start(pE.id, { why: 'test' }).then(() => null, (e) => e);
// Chrome's OWN exit (the window closed / a crash) ⇒ the tick records it, its display goes with it
setMode('ok');
let vB = await k.start(pB.id, { why: 'test' });
const recB = k._reg().browsers[pB.id];
ok(vB.state === 'ready' && recB.launch === 'attach' && recB.displaySession.id === 'da-fake-2', 'a second config starts on its own display session', recB.displaySession);
endRec(recB); await until(() => !alive(recB.pid));
await k.tick();
await until(() => k._reg().browsers[pB.id].state === 'stopped' && dcalls.some((c) => c[0] === 'stop' && c[1] === 'da-fake-2'), 1000);
const recB2 = k._reg().browsers[pB.id];
ok(recB2.state === 'stopped' && gateOf(/the browser exited/.test(recB2.lastError)) && verdictOf(dcalls.some((c) => c[0] === 'stop' && c[1] === 'da-fake-2')), 'its Chrome died ⇒ the tick records "the browser exited" and stops its display session', { state: recB2.state, err: recB2.lastError });
// THE HEAL: an attach Chrome that dies under a HOLDER is started again by the tick — bounded by the driver road's budget
{
  const liveH = new Set(['bk-0000000e']);
  const kh = mk({ dataDir: path.join(S, 'data-heal'), liveKeys: () => liveH });
  const pH = kh.createProfile({ label: 'Held' }, { owner: { kind: 'instance', id: null } });
  setMode('ok');
  let held = null; try { held = await kh.attach({ profileId: pH.id, browserKey: 'bk-0000000e', by: 'agent' }); } catch (e) { held = { error: e && e.message }; }
  const holders = () => kh.leasesOn(pH.id).length;
  ok(gateOf(kh._reg().browsers[pH.id]) && kh._reg().browsers[pH.id].launch === 'attach' && holders() === 1, 'a conversation holds an attach browser (a lease)', held && held.error);
  const born = [bornOf(kh._reg().browsers[pH.id])], lastPid = () => born[born.length - 1].pid;
  for (let i = 1; i <= 3; i++) {
    endRec(born[born.length - 1]); await until(() => !alive(lastPid()), 2000);   // B-7e49: the death landed (the tick reads it by its pid), not a fixed 250 ms
    await kh.tick();
    const back = await (async () => { for (let j = 0; j < 80; j++) { const r0 = kh._reg().browsers[pH.id]; if (r0 && r0.state === 'ready' && r0.pid !== lastPid() && alive(r0.pid)) return r0; await sleep(100); } return null; })();
    ok(gateOf(back) && back.launch === 'attach', `heal ${i}: its Chrome killed under the lease ⇒ the tick starts it again on the attach road (a new Chrome pid ${back && back.pid}, a new display session ${back && back.displaySession && back.displaySession.id})`);
    if (!back) break;
    born.push(bornOf(back));
  }
  endRec(born[born.length - 1]); await until(() => !alive(lastPid()), 2000);
  await kh.tick(); await until(() => { const r0 = kh._reg().browsers[pH.id]; return r0 && r0.state === 'stopped' && /closed 3 times in 10 min/.test(r0.lastError || ''); }, 2000);   // B-7e49: the budget's own words, or the leg below is red
  const last = kh._reg().browsers[pH.id];
  ok(last.state === 'stopped' && verdictOf(/closed 3 times in 10 min, so it is not started again by itself; the next command starts it/.test(last.lastError || '')), 'the 4th closure inside the window: NOT started again (the budget), said on the record', last.lastError);
  const pU = kh.createProfile({ label: 'Unheld' }, { owner: { kind: 'instance', id: null } });
  await kh.start(pU.id, { why: 'test' });
  const bornU = bornOf(kh._reg().browsers[pU.id]);
  endRec(bornU); await until(() => !alive(bornU.pid), 2000); await kh.tick(); await sleep(400);   // (the 400 ms stays: «no heal» is a window nothing may start in)
  ok(kh._reg().browsers[pU.id].state === 'stopped' && !kh._reg().browsers[pU.id].displaySession === false && !dlive.has(kh._reg().browsers[pU.id].displaySession.id), 'nobody holds it ⇒ no heal (stopped, its display gone; the next command starts it)');
  await kh.stop(pH.id, { why: 'user' }).catch(() => { });
}
sceneEnds('④ the own exit, the heal', { beside: pE.dir });   // the mute keeper's Chrome runs beside these scenes: its own end is below
// lane engine-plugin: a profile on a browser ENGINE takes the ATTACH road too — the engine's program is the one spawned, its own
// arguments go IN through the argv builder (the same census), the record says the engine + its version
{
  const KDIR = path.join(S, 'kernel'); fs.mkdirSync(KDIR, { recursive: true });
  const KERN = path.join(KDIR, 'chrome');
  fs.writeFileSync(KERN, `#!/bin/sh\necho "$0" >> "$FAKE_STATE/kernel-ran.log"\nexec ${path.join(FAKE_BIN, 'google-chrome')} "$@"\n`, { mode: 0o755 });
  const EID = 'vibespace.custom-browser';
  const fact = { installed: true, executable: true, binaryPath: KERN, version: 'Chromium 150.0.7871.186 fake', protocol: 1, kinds: [], features: ['surfaces'], label: 'Fake engine' };
  const asked = [];
  const REG = { rows: () => [{ id: EID, label: 'Fake engine', family: 'manifest', version: '0.0.1' }], probe: async (id) => { asked.push(['probe', id]); return { ok: true, fact: { ...fact } }; }, launchOptions: async (id, x) => { asked.push(['launchOptions', id, x.profileId, x.binaryPath, x.userDataDir]); return { ok: true, launch: { executablePath: KERN, args: ['--vibespace-engine=attach-leg'], env: {} } }; } };
  const ke = mk({ dataDir: path.join(S, 'data-engine'), engines: REG });
  const pE = ke.createProfile({ label: 'Engine', browser: { kind: 'plugin', id: EID } }, { owner: { kind: 'instance', id: null }, engine: fact });
  setMode('ok');
  const n0 = chromeLog().length;
  const vE = await ke.start(pE.id, { why: 'test' });
  const recE = ke._reg().browsers[pE.id];
  const clE = chromeLog().slice(n0).pop();
  let ran = ''; try { ran = fs.readFileSync(path.join(STATE, 'kernel-ran.log'), 'utf8'); } catch { ran = ''; }
  ok(vE.state === 'ready' && recE.launch === 'attach' && recE.executable === KERN && verdictOf(ran.includes(KERN)), 'an engine profile on the attach road: the ENGINE\'s program is the one spawned (rec.executable = its path)', { launch: recE.launch, exe: recE.executable, ran });
  ok(gateOf(clE) && JSON.stringify(clE.args) === JSON.stringify(AT.attachArgv({ profileDir: pE.dir, mark: B.keeperMarkArg(pE.id), hub: B.hubMarkArg(ke.hubSwitch()), quiet, extra: ['--vibespace-engine=attach-leg'] }).argv) && clE.ab.length === 0, 'its own arguments went in through the argv builder (mark + quiet switches kept, the same census), no AGENT_BROWSER_* in its env', clE && clE.args);
  ok(gateOf(recE.browserChoice) && recE.browserChoice.kind === 'plugin' && recE.browserChoice.version === fact.version && verdictOf(asked.some((a) => a[0] === 'launchOptions' && a[2] === pE.id && a[3] === KERN && a[4] === pE.dir)), 'the record says {kind:\'plugin\', id, version}; the engine was asked for THIS profile with the kernel VibeSpace resolved and the profile\'s directory', { bc: recE.browserChoice, asked });
  const bad = AT.attachArgv({ profileDir: pE.dir, mark: B.keeperMarkArg(pE.id), quiet, extra: ['--user-data-dir=/elsewhere'] });
  ok(!bad.ok && bad.code === 'bad_argv', 'CONTROL: an engine argument naming another --user-data-dir fails the builder\'s census (bad_argv) — never spawned', bad);
  await ke.stop(pE.id, { why: 'user' });
  // THE EXIT CHECK's HAND-OVER (the owner 2026-11-17): a profile's KEPT exit rides resolve-launch as `egress` — the names settled
  // with the plugin's conversation {publicIp, country, timezone, checkedAt, source}; absent when none is kept; the launch makes NO
  // request for it (the check's one request module counted across both launches)
  {
    const EXC = require('../src/server/browser-exit-check.js'), realRT = EXC.requestThrough;
    let rtCalls = 0;
    EXC.requestThrough = async (...a) => { rtCalls++; return realRT(...a); };
    const seenX = [];
    const REGX = { ...REG, launchOptions: async (id, x) => { seenX.push(x); return { ok: true, launch: { executablePath: KERN, args: ['--vibespace-engine=attach-leg'], env: {} } }; } };
    const kx = mk({ dataDir: path.join(S, 'data-engine-exit'), engines: REGX });
    const pX = kx.createProfile({ label: 'Engine exit', browser: { kind: 'plugin', id: EID } }, { owner: { kind: 'instance', id: null }, engine: fact });
    setMode('ok'); await kx.start(pX.id, { why: 'test' }); await kx.stop(pX.id, { why: 'user' });
    const kept = await kx.keepEgress(pX.id, { publicIp: '203.0.113.7', country: 'JP', timezone: 'Asia/Tokyo', source: 'measured' });
    setMode('ok'); await kx.start(pX.id, { why: 'test' }); await kx.stop(pX.id, { why: 'user' });
    EXC.requestThrough = realRT;
    const e = seenX[1] && seenX[1].egress;
    ok(seenX.length === 2 && !('egress' in seenX[0]) && gateOf(kept.ok) && gateOf(e) && JSON.stringify(Object.keys(e)) === '["publicIp","country","timezone","checkedAt","source"]' && e.publicIp === '203.0.113.7' && e.country === 'JP' && e.timezone === 'Asia/Tokyo' && e.source === 'measured' && e.checkedAt > 0 && rtCalls === 0,
      'the exit check\'s hand-over: resolve-launch carries `egress` {publicIp, country, timezone, checkedAt, source} when the profile keeps one, nothing when it keeps none — and the launch makes NO request for it', { first: seenX[0] && Object.keys(seenX[0]), egress: e, rtCalls });
  }
  // ①b lane hotfix-attach-engine-args: THE INCIDENT through the keeper — the engine's launch options carry --disable-sync ⇒ started on the
  // attach road WITHOUT it, ONE journal line names it, the record carries the fact the Agent browser panel's row words
  ok(!('engineDropped' in recE), 'an engine launch that dropped nothing carries no engineDropped fact', recE.engineDropped);
  {
    const REGS = { ...REG, launchOptions: async () => ({ ok: true, launch: { executablePath: KERN, args: ['--vibespace-engine=attach-leg', '--disable-sync'], env: {} } }) };
    const kS = mk({ dataDir: path.join(S, 'data-engine-sync'), engines: REGS });
    const pS = kS.createProfile({ label: 'Engine sync', browser: { kind: 'plugin', id: EID } }, { owner: { kind: 'instance', id: null }, engine: fact });
    setMode('ok');
    const nS = chromeLog().length, jS = journal.length;
    const vS = await kS.start(pS.id, { why: 'test' }).then((v) => v, (e) => ({ error: e && e.message, code: e && e.code }));
    const recS = kS._reg().browsers[pS.id] || {};
    const clS = chromeLog().slice(nS).pop();
    ok(gateOf(vS) && vS.state === 'ready' && recS.launch === 'attach' && gateOf(clS) && JSON.stringify(clS.args) === JSON.stringify(AT.attachArgv({ profileDir: pS.dir, mark: B.keeperMarkArg(pS.id), hub: B.hubMarkArg(kS.hubSwitch()), quiet, extra: ['--vibespace-engine=attach-leg'] }).argv) && !clS.args.some((a) => a.startsWith('--disable-sync')), 'an engine passing --disable-sync STARTS on the attach road: its Chrome ran with the engine\'s other switch and without the forbidden one (never refused bad_argv)', { v: vS, args: clS && clS.args });
    const said = journal.slice(jS).filter((l) => l === `[browser] ${pS.id}: engine ${EID}'s launch switch --disable-sync dropped on the attach road (driver-only; the attach road needs Chrome's sign-in entry)`);
    ok(said.length === 1 && JSON.stringify(recS.engineDropped) === JSON.stringify({ engine: EID, switches: ['--disable-sync'] }), 'SAID, never silent: ONE journal line names the engine and the switch, and the record carries {engine, switches} (the panel\'s fact)', { said, journal: journal.slice(jS), fact: recS.engineDropped });
    const PM = await import('../src/lib/browser-panel-model.js');
    const R = require('../src/server/browser-trace.js');
    const fakeDu = (cmd, args, opts, cb) => { const dirs = args.slice(args.indexOf('--') + 1); setTimeout(() => cb(null, dirs.map((d) => `4096\t${d}`).join('\n'), ''), 1); };
    const tr = R.create({ dataDir: path.join(S, 'data-engine-sync'), homeDir: HOME, keeper: kS, bridge: null, serverSetting: (x) => settings[x], broadcast: () => { }, log: jlog, now: Date.now, execFileImpl: fakeDu, sweepEveryMs: 0 });
    const hk = await tr.housekeeping().catch((e) => ({ error: e && e.message }));
    const row = ((hk && hk.profiles) || []).find((r) => r.id === pS.id) || null;
    const tw = (s, q) => String(s).replace(/\{(\w+)\}/g, (m, k) => (q && k in q ? String(q[k]) : m)); // the view's t (English: the key, interpolated)
    const lines = row ? PM.stateLines(row, { w: { t: tw, why: () => 'its browser is running' } }) : [];
    const line = lines.find((s) => s.key === 'engine-dropped');
    ok(gateOf(row) && JSON.stringify(row.engineDropped) === JSON.stringify(recS.engineDropped) && gateOf(line) && line.text === 'Left out --disable-sync, which its engine asked for: it would stop this browser signing in to Google' && line.tone === 'info' && lines[0] !== line, 'the Agent browser panel: the profile\'s housekeeping row carries the fact and its state lines SAY it (after the state\'s own sentence — the row\'s second line keeps that)', { row: row && row.engineDropped, lines, hk: hk && hk.error });
    await kS.stop(pS.id, { why: 'user' }).catch(() => { });
  }
  // ①b: EVERY launch the road does not start is journaled BY NAME — the code and the argv item(s) — BEFORE its display session is stopped.
  // (1) PLANTED CONTROL at the keeper: the HUB's own argv carrying a forbidden switch (the builder's quiet part, planted) is still bad_argv
  {
    const orig = AT.attachArgv;
    let rP = null, jl = [], nP = 0, pP = null, kP = null;
    try {
      AT.attachArgv = (o) => orig({ ...o, quiet: [...(o.quiet || []), '--disable-sync'] }); // the keeper calls AT.attachArgv by property: the plant reaches it
      kP = mk({ dataDir: path.join(S, 'data-engine-planted'), engines: REG });
      pP = kP.createProfile({ label: 'Engine planted', browser: { kind: 'plugin', id: EID } }, { owner: { kind: 'instance', id: null }, engine: fact });
      setMode('ok');
      nP = chromeLog().length; const jP = journal.length;
      rP = await kP.start(pP.id, { why: 'test' }).then((v) => ({ v }), (e) => ({ e }));
      jl = journal.slice(jP);
    } finally { AT.attachArgv = orig; }
    const iSaid = jl.findIndex((l) => l === `[browser] ${pP.id}: NOT started on the attach road [bad_argv] (--disable-sync) — the attach argv failed its census (missing -; forbidden --disable-sync)`);
    const iStop = jl.findIndex((l) => l.startsWith(`[browser] ${pP.id}: its display session `) && l.endsWith('stopped — its launch was refused'));
    // int378 seam 4 (B-52dd): the count reads ITS OWN profile's lines — the «Mute» start above (:269) is not awaited until the end and
    // fails by design at its 5 s port wait, so its refusal line can land inside this window (red on ci/int378 ×2 at load ≈ 4)
    const mine = (l) => l.startsWith(`[browser] ${pP.id} `) || l.startsWith(`[browser] ${pP.id}:`);
    const notStarted = (lines, own) => lines.filter((l) => (!own || mine(l)) && l.includes('NOT started on the attach road')).length;
    const planted = iSaid >= 0 ? [...jl.slice(0, iSaid), '[browser] bp-00000000: NOT started on the attach road [cdp_port_missing] — planted', ...jl.slice(iSaid)] : jl;
    ok(notStarted(planted, false) === notStarted(jl, false) + 1 && notStarted(planted, true) === notStarted(jl, true), 'the planted control counts ITS OWN profile\'s refusals: another profile\'s line in its window (the unawaited «Mute» start\'s 5 s refusal) — the old every-profile count moves by one, the own-profile count does not', { all: notStarted(jl, false), own: notStarted(jl, true) });
    ok(gateOf(rP.e) && rP.e.code === 'bad_argv' && chromeLog().length === nP && iSaid >= 0 && iStop > iSaid && notStarted(jl, true) === 1, 'PLANTED CONTROL through the keeper: a forbidden switch in the HUB\'s own argv is still refused bad_argv — and the refusal is journaled ONCE, with its code and the item, BEFORE its display session is stopped; nothing spawned', { code: rP.e && rP.e.code, jl });
    await kP.stop(pP.id, { why: 'user' }).catch(() => { });
  }
  // (2) a sibling on the road (the switch-only wall — the wrapper's wall stubbed away, as L1b r5 below): journaled by name too
  {
    const ENGK0 = require('../src/browser-engines.js'), wrap0 = ENGK0.engineWrapperText;
    let rU = null, jl = [], nU = 0, pU2 = null, kU = null;
    try {
      ENGK0.engineWrapperText = (spec) => wrap0({ ...spec, args: [] });
      const REGU = { ...REG, launchOptions: async () => ({ ok: true, launch: { executablePath: KERN, args: ['--no-sandbox', '--'], env: {} } }) };
      kU = mk({ dataDir: path.join(S, 'data-engine-said'), engines: REGU });
      pU2 = kU.createProfile({ label: 'Engine said', browser: { kind: 'plugin', id: EID } }, { owner: { kind: 'instance', id: null }, engine: fact });
      setMode('ok');
      nU = chromeLog().length; const jU = journal.length;
      rU = await kU.start(pU2.id, { why: 'test' }).then((v) => ({ v }), (e) => ({ e }));
      jl = journal.slice(jU);
    } finally { ENGK0.engineWrapperText = wrap0; }
    const iSaid = jl.findIndex((l) => l.startsWith(`[browser] ${pU2.id}: NOT started on the attach road [browser_engine_protocol] (--) — `));
    const iStop = jl.findIndex((l) => l.startsWith(`[browser] ${pU2.id}: its display session `) && l.endsWith('stopped — its launch was refused'));
    ok(gateOf(rU.e) && rU.e.code === 'browser_engine_protocol' && chromeLog().length === nU && iSaid >= 0 && iStop > iSaid, 'a sibling refusal on the road (an engine\'s bare --) is journaled with its code and the item BEFORE its display session is stopped; nothing spawned', { code: rU.e && rU.e.code, jl });
    await kU.stop(pU2.id, { why: 'user' }).catch(() => { });
  }
  // (3) B-0528 (2): the road's FOUR other «started nothing» branches — a profile lock held elsewhere, an unusable socket directory,
  //     a spawn that failed, a pid gone before it was recorded — each journaled ONCE, by name. CONTROL per branch: a keeper copy that
  //     drops the branch's line refuses the start as before, SILENT on the hub (the four were unpinned: a mutant kept this suite green)
  {
    const deadPid = require('node:child_process').spawnSync('true').pid; // exited already: /proc has no start time for it
    const realEnsure = ATL.ensureSocketDir, realSpawn = ATL.spawnChrome;
    const BRANCHES = [
      { label: 'lock', code: 'profile_locked', words: /locked under another machine's name \(elsewhere, pid/, plant: (pr) => { fs.mkdirSync(pr.dir, { recursive: true }); fs.symlinkSync(`elsewhere-${deadPid}`, path.join(pr.dir, 'SingletonLock')); },
        drop: ["\n    if (!lk.ok) { const e = failed(lk.code, lk.error);", "\n    if (!lk.ok) { const e = failed(lk.code, lk.error, {}, { said: true });"] }, // the ATTACH road's (4 spaces — the driver road's has 6)
      { label: 'socket-dir', code: 'socket_dir_unavailable', words: /planted: the socket directory cannot be used/, plant: () => { ATL.ensureSocketDir = () => ({ ok: false, code: 'socket_dir_unavailable', error: 'planted: the socket directory cannot be used' }); },
        drop: ['if (!so.ok) throw failed(so.code, so.error);', 'if (!so.ok) throw failed(so.code, so.error, {}, { said: true });'] },
      { label: 'spawn', code: 'launch_failed', words: /planted: Chrome could not be started/, plant: () => { ATL.spawnChrome = async () => ({ ok: false, code: 'launch_failed', error: 'planted: Chrome could not be started' }); },
        drop: ['      sayNotStarted(lr ? lr.code : r.code, lr ? (lr.tookOver ? \'a lock of a previous name of this machine reached the launch (taken over now)\' : \'the directory was taken while launching\') : r.error);   // B-ae8c (r12135): a refusal by its code, never its sentence\n', '\n'] },   // B-ae8c (r12135): the anchor follows the line (its refusal by its code)
      { label: 'unidentified', code: 'launch_failed', words: /was gone right after its launch/, plant: () => { ATL.spawnChrome = async () => ({ ok: true, pid: deadPid, port: 9, wsPath: '/devtools/browser/planted', child: { kill() { } } }); },
        drop: ["sayNotStarted('launch_failed', unrecordedLaunch(r.pid)); await endDisplay(rec, 'its browser could not be identified');", "await endDisplay(rec, 'its browser could not be identified');"] },
    ];
    const ksrc = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
    const MUTK = mutantCopies('browser-keeper-b0528', REPO);
    const realCreate = K.create;
    const runBranch = async (b, Kc, tag) => {
      let r0 = null, jl = [], k4 = null, p4 = null;
      try {
        K.create = Kc; // mk() reads K.create at the call: a keeper COPY for a control, the real one otherwise
        k4 = mk({ dataDir: path.join(S, `data-b0528-${b.label}-${tag}`), engines: REG });
        p4 = k4.createProfile({ label: `B0528 ${b.label}`, browser: { kind: 'plugin', id: EID } }, { owner: { kind: 'instance', id: null }, engine: fact });
        b.plant(p4);
        setMode('ok');
        const j0 = journal.length;
        r0 = await k4.start(p4.id, { why: 'test' }).then((v) => ({ v }), (e) => ({ e }));
        jl = journal.slice(j0);
      } finally { K.create = realCreate; ATL.ensureSocketDir = realEnsure; ATL.spawnChrome = realSpawn; }
      const said = jl.filter((l) => l.startsWith(`[browser] ${p4.id}: NOT started on the attach road [${b.code}]`) && b.words.test(l));
      try { await k4.stop(p4.id, { why: 'user' }); } catch { /* refused already */ }
      return { refused: !!(r0 && r0.e && r0.e.code === b.code), said: said.length, r: r0 && (r0.e ? { code: r0.e.code, error: String(r0.e.message).slice(0, 200) } : { v: r0.v && r0.v.state }), jl };
    };
    for (const b of BRANCHES) {
      const real = await runBranch(b, realCreate, 'real');
      ok(gateOf(real.refused) && real.said === 1, `B-0528 ${b.label}: the start is refused ${b.code} AND journaled ONCE by name`, real);
      ok(ksrc.split(b.drop[0]).length === 2, `B-0528 ${b.label} control setup: the branch's line is found once in src/server/browser-keeper.js`);
      const Km = MUTK.load('src/server/browser-keeper.js', editAnchor(ksrc, b.drop[0], b.drop[1], "src/server/browser-keeper.js"), `quiet-${b.label}`);
      const quiet = await runBranch(b, Km.create, 'quiet');
      ok(gateOf(quiet.refused) && quiet.said === 0, `CONTROL (B-0528 ${b.label}): a keeper copy without the line still refuses ${b.code} — and says NOTHING (so the pin above is what holds it)`, quiet);
    }
    for (const c of copiesCensus(MUTK.files, MUTK.dir, REPO, { label: 'B-0528 controls: ' })) ok(verdictOf(c.pass), c.name, c.detail);
  }
  // lane engine-spi-egress L1b r3: the ATTACH road's own census refuses a switch that starts ANOTHER program (the launch verdict refuses it
  // first; this registry hands it unjudged, as a stub can) — the start is refused by name and nothing is spawned
  const REGL = { ...REG, launchOptions: async () => ({ ok: true, launch: { executablePath: KERN, args: ['--browser-subprocess-path=/usr/bin/true'], env: {} } }) };
  const kl = mk({ dataDir: path.join(S, 'data-engine-launcher'), engines: REGL });
  const pL = kl.createProfile({ label: 'Engine launcher', browser: { kind: 'plugin', id: EID } }, { owner: { kind: 'instance', id: null }, engine: fact });
  let ranL0 = ''; try { ranL0 = fs.readFileSync(path.join(STATE, 'kernel-ran.log'), 'utf8'); } catch { ranL0 = ''; }
  const nL = chromeLog().length;
  const rL = await kl.start(pL.id, { why: 'test' }).then((v) => ({ v }), (e) => ({ e }));
  let ranL = ''; try { ranL = fs.readFileSync(path.join(STATE, 'kernel-ran.log'), 'utf8'); } catch { ranL = ''; }
  const recL = kl._reg().browsers[pL.id] || {};
  const wordsL = /names? another program through --browser-subprocess-path; a plugin never names the program it runs/; // the wrapper's wall (written first, on both roads) or the attach road's own
  const refusedL = (rL.e && /^(?:browser_engine_protocol|launch_failed)$/.test(String(rL.e.code)) && wordsL.test(rL.e.message)) || (rL.v && rL.v.state === 'failed' && wordsL.test(JSON.stringify(rL.v)));
  ok(gateOf(refusedL) && chromeLog().length === nL && ranL === ranL0 && recL.state !== 'ready', 'lane engine-spi-egress L1b r3: the ATTACH road refuses an engine argument that starts another program (--browser-subprocess-path) before anything is spawned — by the wrapper\'s wall (written before the road is chosen) or its own, by name', { r: rL.e ? rL.e.message : rL.v, state: recL.state });
  await kl.stop(pL.id, { why: 'user' }).catch(() => { }); // a red run (a tree without the walls) started it: never left behind
  // L1b r4: the same switch with a TAB in front (Chromium trims it, then reads the switch) ⇒ the same refusal, nothing spawned
  const REGT = { ...REG, launchOptions: async () => ({ ok: true, launch: { executablePath: KERN, args: ['\t--gpu-launcher=/usr/bin/true'], env: {} } }) };
  const kt = mk({ dataDir: path.join(S, 'data-engine-launcher-tab'), engines: REGT });
  const pT = kt.createProfile({ label: 'Engine launcher tab', browser: { kind: 'plugin', id: EID } }, { owner: { kind: 'instance', id: null }, engine: fact });
  const nT = chromeLog().length;
  const rT = await kt.start(pT.id, { why: 'test' }).then((v) => ({ v }), (e) => ({ e }));
  let ranT = ''; try { ranT = fs.readFileSync(path.join(STATE, 'kernel-ran.log'), 'utf8'); } catch { ranT = ''; }
  const wordsT = /names? another program through --gpu-launcher; a plugin never names the program it runs/;
  ok(((gateOf(rT.e) && gateOf(wordsT.test(rT.e.message))) || (gateOf(rT.v) && rT.v.state === 'failed' && gateOf(wordsT.test(JSON.stringify(rT.v))))) && chromeLog().length === nT && ranT === ranL && (kt._reg().browsers[pT.id] || {}).state !== 'ready', 'lane engine-spi-egress L1b r4: a TAB in front of the switch (Chromium trims it) ⇒ the same refusal by name on the attach road, nothing spawned', { r: rT.e ? rT.e.message : rT.v });
  await kt.stop(pT.id, { why: 'user' }).catch(() => { });
  try { kt.shutdown(); } catch { /* none */ }
  // L1b r5: the ATTACH road's OWN wall, pinned directly — the wrapper writer is stubbed to write the program bare (so its wall cannot
  // answer first), the engine answers a padded argument / a bare -- unjudged: attachStart refuses each by name, nothing spawned
  const ENGK = require('../src/browser-engines.js'), wrapOrig = ENGK.engineWrapperText;
  const atWall = [];
  try {
    ENGK.engineWrapperText = (spec) => wrapOrig({ ...spec, args: [] });
    for (const [tag, args, re] of [['padded', ['--no-sandbox', ' --x-padded=1'], /starts or ends with whitespace/], ['end-of-switches', ['--no-sandbox', '--'], /an engine launch takes switches only; «--» is not a switch/]]) {
      const REGW = { ...REG, launchOptions: async () => ({ ok: true, launch: { executablePath: KERN, args, env: {} } }) };
      const kw = mk({ dataDir: path.join(S, `data-engine-attach-wall-${tag}`), engines: REGW });
      const pW = kw.createProfile({ label: `Engine wall ${tag}`, browser: { kind: 'plugin', id: EID } }, { owner: { kind: 'instance', id: null }, engine: fact });
      const nW = chromeLog().length;
      const rW = await kw.start(pW.id, { why: 'test' }).then((v) => ({ v }), (e) => ({ e }));
      let ranW = ''; try { ranW = fs.readFileSync(path.join(STATE, 'kernel-ran.log'), 'utf8'); } catch { ranW = ''; }
      const said = rW.e ? String(rW.e.message) : JSON.stringify(rW.v || {});
      atWall.push({ tag, ok: re.test(said) && !/launch wrapper cannot be written/.test(said) && chromeLog().length === nW && ranW === ranL && (kw._reg().browsers[pW.id] || {}).state !== 'ready', said: said.slice(0, 200) });
      await kw.stop(pW.id, { why: 'user' }).catch(() => { });
      try { kw.shutdown(); } catch { /* none */ }
    }
  } finally { ENGK.engineWrapperText = wrapOrig; }
  ok(atWall.length === 2 && verdictOf(atWall.every((x) => x.ok)), 'lane engine-spi-egress L1b r5: the attach road\'s OWN wall (the wrapper\'s stubbed away) refuses a padded argument and a bare -- by name before its argv is built — nothing spawned', atWall);
  try { kl.shutdown(); } catch { /* none */ }
  // lane engine-distribution: the kernel side's plugin has no childProcess — its probe says version null + declaredVersion; the
  // KEEPER has the version measured ONCE before the first launch (the engine record's), the record + the card say «measured»
  const factN = { ...fact, version: null, declaredVersion: '150.0.7871.186-vs1' };
  const measured = { n: 0, v: null };
  const EDS = { kernelFact: () => ({ state: 'installed', measuredVersion: measured.v, measuredAt: measured.v ? 1 : null }), measure: async () => { measured.n++; measured.v = '150.0.7871.186-vs1'; return { ok: true, version: measured.v }; }, installKernel: async () => { throw new Error('not here'); } };
  const REGN = { ...REG, probe: async () => ({ ok: true, fact: { ...factN } }) };
  const kn = mk({ dataDir: path.join(S, 'data-engine-m'), engines: REGN, engineDistribution: () => EDS });
  const pN = kn.createProfile({ label: 'Measured', browser: { kind: 'plugin', id: EID } }, { owner: { kind: 'instance', id: null }, engine: factN });
  await kn.start(pN.id, { why: 'test' }); await kn.stop(pN.id, { why: 'user' }); await kn.start(pN.id, { why: 'test' });
  const BMk = await import('../src/lib/browser-build-model.js');
  const rowN = (await kn.engineRowsView()).find((e) => e.id === EID);
  const tK = (x, q) => String(x).replace(/\{(\w+)\}/g, (m, k) => (q && k in q ? String(q[k]) : m));
  ok(measured.n === 1 && kn._reg().browsers[pN.id].browserChoice.version === '150.0.7871.186-vs1' && rowN.measuredVersion === '150.0.7871.186-vs1' && verdictOf(/· measured 150\.0\.7871\.186-vs1$/.test(BMk.engineNote(rowN, tK))),
    'lane engine-distribution: the kernel\'s --version measured ONCE before its first launch (a second launch asks nothing), the record says the measured version, the card «… · measured 150.0.7871.186-vs1»', { n: measured.n, rc: kn._reg().browsers[pN.id].browserChoice, note: BMk.engineNote(rowN, tK) });
  await kn.stop(pN.id, { why: 'user' });
  const EDF = { ...EDS, kernelFact: () => ({ state: 'installed', measuredVersion: null }), measure: async () => { measured.n++; return { ok: false, error: 'it printed no version' }; } };
  const kf = mk({ dataDir: path.join(S, 'data-engine-d'), engines: REGN, engineDistribution: () => EDF });
  const pF = kf.createProfile({ label: 'Declared', browser: { kind: 'plugin', id: EID } }, { owner: { kind: 'instance', id: null }, engine: factN });
  await kf.start(pF.id, { why: 'test' });
  const rowF = (await kf.engineRowsView()).find((e) => e.id === EID);
  ok(kf._reg().browsers[pF.id].browserChoice.version === '150.0.7871.186-vs1' && verdictOf(/declared 150\.0\.7871\.186-vs1 \(not measured\)/.test(BMk.engineNote(rowF, tK))), '…a kernel that says no version still starts: the record carries the DECLARED version, the card «declared 150.0.7871.186-vs1 (not measured)»', BMk.engineNote(rowF, tK));
  await kf.stop(pF.id, { why: 'user' });
}

sceneEnds('the engine block', { beside: pE.dir });

// ═══ ⑦ LANE BROWSER-DISPLAY-HOLDERS (the owner 2026-10-25): ONE NOTION OF HELD — a person's stop is a fact, never a crash ═══
console.log('— ⑦ lane browser-display-holders: the display record carries its holders; a person\'s stop is never healed, its holders told once');
{
  const MK = mutantCopies('bkr-holders', REPO);
  /** the owner's journal, replayed: two conversations hold an attach browser; the PERSON stops its display window (the desktop
   *  keeper's hook), the display goes and Chrome dies with its X; two ticks. `Kmod` = the keeper module under test. The heal
   *  is DECIDED inside the tick (healAttach journals its verdict and calls start() before the tick returns — the control's
   *  new Chrome is up ~150 ms later), so a gated run waits only `settleMs` for a start that must not come. */
  const replay = async (Kmod, tag, { settleMs }) => {
    const DU = isolatedDisplays(tag);
    const hooks = { stop: [], holders: [], moved: 0 };
    const DKU = { ...DU.DK, onBrowserDisplayStop: (fn) => { hooks.stop.push(fn); return () => { hooks.stop = hooks.stop.filter((x) => x !== fn); }; }, setBrowserHolders: (fn) => { hooks.holders.push(fn); }, browserHoldersMoved: () => { hooks.moved++; return false; } };
    const liveU = new Set(['bk-00000021', 'bk-00000022']);
    const jr = [];
    const ku = Kmod.create({ ...socketPlaces(), dataDir: path.join(S, 'data-' + tag), homeDir: HOME, env: () => rtEnv, serverSetting: (x) => settings[x], serverNotice: () => 1, liveKeys: () => liveU, runtime: F.createBrowserRuntime({ env: rtEnv }), facts: F.createBrowserFacts({ env: rtEnv }), log: { log(m) { jr.push(String(m)); }, warn(m) { jr.push(String(m)); }, error() { } }, install: false, tickMs: 3600e3, displaySessions: DKU, attachSocketBase: SOCKBASE });
    const evs = []; ku.onLease((ev) => { if (ev && ev.kind === 'browser-user-stopped') evs.push(ev); });
    const pP = ku.createProfile({ label: 'personal-life' }, { owner: { kind: 'instance', id: null } });
    setMode('ok');
    await ku.attach({ profileId: pP.id, browserKey: 'bk-00000021', sessionId: 'sess-a', by: 'agent' });
    await ku.attach({ profileId: pP.id, browserKey: 'bk-00000022', sessionId: 'sess-b', by: 'agent' });
    const r0 = ku._reg().browsers[pP.id];
    const ds0 = r0 && r0.displaySession ? r0.displaySession.id : null;
    const before = { holders: ku.displayHoldersOf(pP.id, ds0), moved: hooks.moved };
    const sv = hooks.stop.length ? hooks.stop[0]({ profileId: pP.id, displayId: ds0, by: 'user' }) : null;
    const stamped = { rec: ku._reg().browsers[pP.id].userStopped || null, view: ku.displayHoldersOf(pP.id, ds0) };
    DU.live.delete(ds0); // the desktop keeper tears the display down…
    endRec(r0); await until(() => !alive(r0.pid)); // …and Chrome dies with its X
    const t0 = Date.now();
    await ku.tick(); await until(() => { const r = ku._reg().browsers[pP.id]; return r && r !== r0 && r.state === 'ready'; }, settleMs); await ku.tick();
    const after = ku._reg().browsers[pP.id];
    return { ku, pP, r0, ds0, DU, hooks, evs, jr, sv, before, stamped, after, launches: DU.calls.filter((c) => c[0] === 'launch').length, healMs: after !== r0 ? Date.now() - t0 : null };
  };
  const R = await replay(K, 'ustop', { settleMs: 300 });
  ok(R.hooks.stop.length === 1 && R.hooks.holders.length === 1 && R.hooks.holders[0] === R.ku.displayHoldersOf, 'a display keeper handed in at create is wired: its records read the holders (setBrowserHolders), its person\'s stop reaches the keeper (onBrowserDisplayStop)');
  ok(gateOf(R.r0) && R.r0.launch === 'attach' && R.before.holders.holders === 2 && !R.before.holders.userStopped && R.before.moved > 0, `two conversations attached ⇒ the display record reads holders 2 — the desktop keeper re-read them on every commit (${R.before.moved} calls)`, R.before);
  ok(gateOf(R.sv) && gateOf(R.stamped.rec) && R.stamped.rec.by === 'user' && R.stamped.rec.displayId === R.ds0 && gateOf(R.stamped.view.userStopped) && R.stamped.view.holders === 2 && R.ku.displayHoldersOf(R.pP.id, 'da-another').userStopped === undefined, 'the person\'s stop stamps the record userStopped {at, by: user, displayId} — that display reads it, another display of the profile does not', R.stamped);
  ok(R.evs.length === 1 && R.evs[0].holders.map((h) => h.sessionId).sort().join() === 'sess-a,sess-b' && R.evs[0].label === 'personal-life' && R.evs[0].profileId === R.pP.id, 'ONE browser-user-stopped event naming BOTH holding conversations (the wiring tells each once)', R.evs);
  ok(R.after === R.r0 && R.after.state === 'stopped' && R.after.stoppedBy === 'user' && R.after.lastError === null && gateOf(/you stopped its display window/.test(R.after.note || '')) && R.launches === 1, `the tick saw Chrome gone under two holders and did NOT start it again: the record says the person stopped it (launches ${R.launches})`, { state: R.after.state, stoppedBy: R.after.stoppedBy, note: R.after.note, err: R.after.lastError });
  ok(gateOf(R.jr.some((l) => /NOT started again \(user-stopped, never a heal\)/.test(l))) && !R.jr.some((l) => /started again on the attach road/.test(l)), 'the journal names the gate (user-stopped) — never "started again on the attach road", never a heal-budget line');
  // the next command of a holding conversation starts it — the conversation's own act: a NEW record, its verb named, no stamp
  await R.ku.attach({ profileId: R.pP.id, browserKey: 'bk-00000021', sessionId: 'sess-a', by: 'agent' });
  const r2 = R.ku._reg().browsers[R.pP.id];
  ok(r2 !== R.r0 && r2.state === 'ready' && gateOf(alive(r2.pid)) && !r2.userStopped && gateOf(/^attach bk-00000021/.test(r2.startedBy || '')) && r2.displaySession.id !== R.ds0 && R.ku.displayHoldersOf(R.pP.id, r2.displaySession.id).holders === 2 && !R.ku.displayHoldersOf(R.pP.id, R.ds0).userStopped, 'the next command starts it (startedBy "attach bk-00000021", a new display) and the stamp is gone with the old record', { startedBy: r2.startedBy, stamp: r2.userStopped });
  // a stop that is not the person's (no hook call) or of another display: no stamp
  ok(R.ku.userStoppedDisplay({ profileId: R.pP.id, displayId: R.ds0 }) === null && !R.ku._reg().browsers[R.pP.id].userStopped, 'a stop naming an old display (not the record\'s) stamps nothing');
  await R.ku.stop(R.pP.id, { why: 'user' }).catch(() => { });
  // THE NOTICE each holder hears (session-status layer ②: a browser-profile notice naming the event)
  const { SessionStatusManager } = require('../src/session-status.js');
  const nt = SessionStatusManager.renderNotice(B.userStoppedNotice({ label: 'personal-life', profileId: R.pP.id, at: 1 }));
  ok(B.userStoppedNotice({ label: 'x' }).kind === 'browser-profile' && gateOf(/^<system-reminder>\nthe person stopped the browser "personal-life" \(its display window's Stop\) — every tab of it is gone; your next `vibespace-browser` command starts it again/.test(nt)) && verdictOf(/browser profile changed/.test(SessionStatusManager.renderNotice(B.profileChangeNotice({ was: 'a', now: 'b' })))), 'the notice: «the person stopped the browser "personal-life" … your next vibespace-browser command starts it again» (a profile change renders as before)', nt);
  ok(JSON.stringify(B.attachedHolders([{ browserKey: 'bk-1', sessionId: 's1' }, { browserKey: 'bk-2', sessionId: 's1' }, { browserKey: 'hu-00000001', human: true }, { browserKey: 'bk-3', sessionId: null }, null])) === JSON.stringify([{ sessionId: 's1', browserKey: 'bk-1' }, { sessionId: null, browserKey: 'bk-3' }]), 'attachedHolders: one row per conversation (two keys of one session = one), never the person\'s own browsing row');
  // RED CONTROL — today's behaviour: the keeper without the gate heals the person's stop on the next tick (the owner's journal)
  const src = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
  const GATE = "    if (userStoppedRec(rec)) { log.log?.(`[browser] ${rec.profileId}: its Chrome exited after the person stopped its display window";
  ok(src.split(GATE).length === 2, 'CONTROL: the heal gate is spelled once in browser-keeper.js');
  const Kc = MK.load('src/server/browser-keeper.js', editAnchor(src, GATE, '    if (false) { log.log?.(`[browser] ${rec.profileId}: its Chrome exited after the person stopped its display window', "src/server/browser-keeper.js"), 'nogate');
  const C = await replay(Kc, 'ustop-ctl', { settleMs: 3000 });
  ok(C.after !== C.r0 && C.after.state === 'ready' && C.launches === 2 && verdictOf(C.jr.some((l) => /started again on the attach road \(1 in the window\)/.test(l))), `CONTROL: without the gate the person's stop is healed — a new Chrome on a new display ${C.healMs} ms after the tick (the owner's «started again on the attach road»)`, { state: C.after.state, launches: C.launches });
  await C.ku.stop(C.pP.id, { why: 'user' }).catch(() => { });
  // the wiring: the person's stop is told to each LIVE holder once (a second stop before it reads the first replaces it)
  const mpw = fs.readFileSync(path.join(REPO, 'src/server/mounts-plugins-wiring.js'), 'utf8');
  ok(gateOf(/if \(!ev \|\| ev\.kind !== 'browser-user-stopped' \|\| !Array\.isArray\(ev\.holders\)\) return null;/.test(mpw)) && verdictOf(/st\.dropNotices\(key, \(x\) => x && x\.kind === 'browser-profile' && x\.event === 'user-stopped' && x\.profileId === ev\.profileId\); st\.pushNotice\(key, n\);/.test(mpw)), 'WIRING PIN: the browser-user-stopped event pushes ONE browser-profile notice per live holding conversation (the earlier one of the same profile withdrawn)');
}
sceneEnds('⑦ the display holders', { beside: pE.dir });
// THE DRIVER ROAD: no xpra on the machine ⇒ today's launch, said on the record
fakeXpra = false;
const pC = k.createProfile({ label: 'Plain' }, { owner: { kind: 'instance', id: null } });
const nD = dcalls.length;
const vC = await k.start(pC.id, { why: 'test' });
const recC = k._reg().browsers[pC.id];
ok(vC.state === 'ready' && recC.launch === 'driver' && recC.launchWhy === AT.HIDDEN_WINDOW_WHY && gateOf(/cannot sign in to Google/.test(recC.launchWhy)) && gateOf(launches().some((l) => l.ns === 'vs-' + pC.id)) && dcalls.length === nD && !recC.displaySession, 'no xpra ⇒ the DRIVER road (the hidden window): its launch ran, no display session, the record says it cannot sign in', { launch: recC.launch, why: recC.launchWhy });
await k.stop(pC.id, { why: 'user' });
fakeXpra = true;
// the display session never came up ⇒ the driver road, said
fakeDisplayFail = true;
const pD = k.createProfile({ label: 'NoDisplay' }, { owner: { kind: 'instance', id: null } });
const vD = await k.start(pD.id, { why: 'test' });
const recD = k._reg().browsers[pD.id];
ok(vD.state === 'ready' && recD.launch === 'driver' && gateOf(/its display session did not come up \(xpra exited \(code 1\)\)/.test(recD.launchWhy)) && verdictOf(dcalls.some((c) => c[0] === 'stop' && c[1] === 'da-fail')), 'a display session that failed ⇒ stopped, the driver road runs, the record says why', recD.launchWhy);
await k.stop(pD.id, { why: 'user' });
fakeDisplayFail = false;
sceneEnds('the driver road', { beside: pE.dir });
// cdp_port_missing AT THE KEEPER (started before Chrome's own exit, on its own keeper): a Chrome that never writes its port
// ⇒ refused by name, nothing left running
const err = await muteRun;
ok(verdictOf(fs.existsSync(path.join(SOCKBASE, `vs-ab-${process.getuid()}`, pE.id))) && verdictOf(!fs.readdirSync(path.join(SOCKBASE, `vs-ab-${process.getuid()}`)).some((n) => n.startsWith(pE.id + '-'))), 'row B-3f56: a VibeSpace whose own id is not certain names its folder by the profile alone, as before');
const muteChrome = chromeLog().find((l) => l.mode === 'never' && l.args.includes(`--user-data-dir=${pE.dir}`)) || {}; await until(() => !alive(muteChrome.pid));
const recE = kM._reg().browsers[pE.id];
ok(gateOf(err) && err.code === 'cdp_port_missing' && recE.state === 'failed' && gateOf(Number.isInteger(muteChrome.pid)) && !alive(muteChrome.pid) && Date.now() - tE >= AT.PORT_WAIT_MS && !DM.live.has(recE.displaySession && recE.displaySession.id), 'a Chrome that writes no port in 5 s ⇒ cdp_port_missing by name, the record failed, the Chrome ended, its display stopped', { code: err && err.code, state: recE.state });
sceneEnds('the port that never came');
// THE BOOT: a new keeper on the same data adopts a live attach record by Chrome's identity + its CDP answer
setMode('ok');
vA = await k.start(pA.id, { why: 'test' });
const pidA = k._reg().browsers[pA.id].pid;
k.shutdown?.();
const k2 = mk();
await k2.adoptAll();
const recA2 = k2._reg().browsers[pA.id];
ok(recA2.state === 'ready' && gateOf(recA2.adoptedAt) && recA2.pid === pidA && recA2.launch === 'attach', 'boot: the attach record is ADOPTED (Chrome is ours by pid + starttime, its endpoint answers)', { state: recA2.state, pid: recA2.pid });
// THE RECONCILE: a display-only session no live record names is stopped by the next tick
dlive.set('da-orphan', { id: 'da-orphan', kind: DA.DISPLAY_FOR_BROWSER, forBrowser: pB.id, state: 'ready', display: ':99' });
await k2.tick();
await sleep(50);
ok(!dlive.has('da-orphan') && gateOf(dcalls.some((c) => c[0] === 'stop' && c[1] === 'da-orphan')) && verdictOf(dlive.has(recA2.displaySession.id)), 'the tick stops a display session whose browser record is not live (and keeps the one a live record names)');
await k2.stop(pA.id, { why: 'user' });

sceneEnds('the boot, the reconcile');

console.log('— B-8b87: the attach road carries the WebRTC policy beside a profile\'s proxy');
setMode('ok');
// B-8b87 (主开发 2026-11-17 14:25Z): a profile WITH a proxy — its ATTACH argv carries the forwarder's switch AND the WebRTC policy that
// lets UDP out only through a proxy (the forwarder carries none: a call goes over TCP through it, or does not connect); without: neither
{
  const UDP = require('../src/browser-engines.js').PROXY_UDP_ARG;
  const attachProxied = async (kk, label) => { const pp = kk.createProfile({ label, proxy: 'http://proxy.example.test:3128' }, { owner: { kind: 'instance', id: null } }); const n = chromeLog().length; await kk.start(pp.id, { why: 'test' }); const c = chromeLog().slice(n).pop() || { args: [] }; try { await kk.stop(pp.id, { why: 'user' }); } catch { } return { args: c.args || [], launch: (kk._reg().browsers[pp.id] || {}).launch }; };
  const DATA_P = path.join(S, 'data-udp'); fs.mkdirSync(DATA_P, { recursive: true });
  const kP2 = mk({ dataDir: DATA_P });
  const plain0 = await (async () => { const pp = kP2.createProfile({ label: 'No proxy attach' }, { owner: { kind: 'instance', id: null } }); const n = chromeLog().length; await kP2.start(pp.id, { why: 'test' }); const c = chromeLog().slice(n).pop() || { args: [] }; try { await kP2.stop(pp.id, { why: 'user' }); } catch { } return c.args || []; })();
  const aP = await attachProxied(kP2, 'Proxied attach');
  ok(aP.launch === 'attach' && gateOf(aP.args.some((a) => /^--proxy-server=http:\/\/127\.0\.0\.1:\d+$/.test(a))) && gateOf(aP.args.includes(UDP)) && aP.args.indexOf(UDP) === aP.args.findIndex((a) => /^--proxy-server=/.test(a)) + 1 && plain0.length > 0 && !plain0.some((a) => /^--proxy-server=/.test(a)) && !plain0.includes(UDP),
    'the attach road: a profile WITH a proxy runs Chrome with the forwarder\'s switch and, beside it, --force-webrtc-ip-handling-policy=disable_non_proxied_udp; the profile with none carries neither', aP.args.filter((a) => /proxy|webrtc/.test(a)));
  // compiled in memory under the keeper's own path (its relative requires resolve beside it; the suite's file mutant is for pure modules)
  const kSrc = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8'), kFrom = 'engineArgs.push(rec.proxyRoad.arg, ENG.PROXY_UDP_ARG);';
  if (kSrc.split(kFrom).length !== 2) throw new Error('the UDP mutant\'s anchor must occur exactly once');
  const Mod = require('node:module'), kFile = path.join(REPO, 'src/server/browser-keeper.js'), kMod = new Mod(kFile, null);
  kMod.filename = kFile; kMod.paths = Mod._nodeModulePaths(path.dirname(kFile)); kMod._compile(editAnchor(kSrc, kFrom, 'engineArgs.push(rec.proxyRoad.arg);', "src/server/browser-keeper.js", 'join'), kFile);
  const KU = kMod.exports;
  const DATA_U = path.join(S, 'data-udp-red'); fs.mkdirSync(DATA_U, { recursive: true });
  const kU = KU.create({ ...socketPlaces(), dataDir: DATA_U, homeDir: HOME, env: () => rtEnv, serverSetting: (x) => settings[x], serverNotice: () => 1, liveKeys: () => new Set(), runtime: F.createBrowserRuntime({ env: rtEnv }), facts: F.createBrowserFacts({ env: rtEnv }), log: jlog, install: false, tickMs: 3600e3, displaySessions: DK, attachSocketBase: SOCKBASE });
  const aU = await attachProxied(kU, 'Proxied attach red');
  ok(gateOf(aU.args.some((a) => /^--proxy-server=/.test(a))) && !aU.args.includes(UDP), 'RED: an attach road that pushes the switch alone — the policy is missing (the leg above goes red on it)', aU.args.filter((a) => /proxy|webrtc/.test(a)));
  kU.shutdown?.(); kP2.shutdown?.();
}

sceneEnds('B-8b87 the policy beside a proxy');

// B-9584 U2b (round wyx4vuerd 5 / 6): THE ATTACH ROAD WITH A PROFILE'S OWN LANGUAGE AND ZONE — its two switches in Chrome's argv
// (before the keeper's mark), its TZ in the spawn env; a hostile stored value judged again at use reaches neither; an untouched
// profile is the release's. REDs: copies of the keeper without the push, without the zone (anchored)
console.log('— B-9584 U2b: the attach road with a profile\'s own language and zone');
{
  const ENVm = require('../src/browser-environment.js');
  const startAttach = async (kk, label, env, before = null) => {
    const pp = kk.createProfile({ label }, { owner: { kind: 'instance', id: null } });
    if (env) kk._reg().profiles.find((x) => x && x.id === pp.id).environment = env;   // a stand-in for the store writer (U3), or a value planted raw
    if (before) before(pp);   // r13289: the profile's own folder as a person left it (its Preferences), before the launch
    const n = chromeLog().length;
    await kk.start(pp.id, { why: 'test' });
    const c = chromeLog().slice(n).pop() || { args: [] };
    const rec = kk._reg().browsers[pp.id] || {};
    const out = { launch: rec.launch, args: c.args || [], TZ: c.TZ || null, env: rec.environment || null, mark: B.keeperMarkArg(pp.id), hub: B.hubMarkArg(kk.hubSwitch()), dir: pp.dir };   // row B-456e U3: the hub's switch beside the mark
    try { await kk.stop(pp.id, { why: 'user' }); } catch { /* gone */ }
    return out;
  };
  setMode('ok');
  const DATA_E = path.join(S, 'data-env-attach'); fs.mkdirSync(DATA_E, { recursive: true });
  const kE2 = mk({ dataDir: DATA_E });
  const set = ENVm.environmentVerdict({ timezone: { mode: 'value', value: 'Asia/Tokyo' }, language: { mode: 'value', value: 'ja-JP' } }).value;
  const a1 = await startAttach(kE2, 'Env attach set', set);
  const iL = a1.args.indexOf('--lang=ja-JP'), iA = a1.args.indexOf('--accept-lang=ja-JP'), iM = a1.args.indexOf(a1.mark);
  ok(a1.launch === 'attach' && iL >= 0 && iA === iL + 1 && iM > iA && a1.TZ === 'Asia/Tokyo' && !!a1.env && a1.env.by === 'stock',
    'the attach road (round wyx4vuerd 5), a profile with a zone and a language: --lang / --accept-lang ja-JP in Chrome\'s argv before the keeper\'s mark, TZ=Asia/Tokyo in its spawn env, the record says it', { args: a1.args, TZ: a1.TZ });
  // (6) hostile stored values at use: the argv is the TABLE's own untouched argv for that profile (the leg above it: an untouched start), no TZ
  // (the leading dash rides the driver road's leg and the contract's: one start each here for the comma and the newline)
  const HOSTILE = [
    { language: { mode: 'value', value: 'ja-JP,--no-sandbox' }, timezone: { mode: 'value', value: ':/etc/localtime' } },
    { language: { mode: 'value', value: 'ja-JP\n--remote-debugging-port=1' }, timezone: { mode: 'value', value: '/etc/passwd' } },
  ];
  const hs = [];
  for (const [i, h] of HOSTILE.entries()) hs.push(await startAttach(kE2, `Env attach hostile ${i}`, h));
  ok(verdictOf(hs.every((h) => h.launch === 'attach' && JSON.stringify(h.args) === JSON.stringify(AT.attachArgv({ profileDir: h.dir, mark: h.mark, hub: h.hub, quiet, extra: [SIGNIN] }).argv) && h.TZ === null && !!h.env && h.env.unfollowed.length === 2)),
    'the attach road (round wyx4vuerd 6): a stored tag with a comma and a switch, or with a newline, and a zone that is a file path — judged again at USE: Chrome\'s argv is the table\'s untouched one, no TZ, both listed as not followed', hs.map((h) => ({ extra: h.args.filter((x) => !AT.attachArgv({ profileDir: h.dir, mark: h.mark, hub: h.hub, quiet }).argv.includes(x)), TZ: h.TZ })));
  // r13289 THE SIGN-IN GUARD on the attach road (the keeper's own bounded read of the profile's folder before the launch): a new profile
  // gets the switch in through the builder (the legs above); one that holds a browser-level sign-in gets none and the journal says it
  // by its code alone; one whose Preferences cannot be read gets none (not read is never «no sign-in»); one with no account id gets it
  const prefsAt = (dir, v) => { fs.mkdirSync(path.join(dir, 'Default'), { recursive: true }); if (v === 'a folder') fs.mkdirSync(path.join(dir, 'Default', 'Preferences'), { recursive: true }); else fs.writeFileSync(path.join(dir, 'Default', 'Preferences'), JSON.stringify(v)); };
  const jg = journal.length;
  const gS = await startAttach(kE2, 'Signin held', null, (pp) => prefsAt(pp.dir, { google: { services: { account_id: '0123456789' } } }));
  const gU = await startAttach(kE2, 'Signin unread', null, (pp) => prefsAt(pp.dir, 'a folder'));
  const gN = await startAttach(kE2, 'Signin none', null, (pp) => prefsAt(pp.dir, { signin: { allowed: true } }));
  const saidG = journal.slice(jg).filter((l) => /browser sign-in left as it is/.test(l));
  ok(gS.launch === 'attach' && !gS.args.includes(SIGNIN) && gU.launch === 'attach' && !gU.args.includes(SIGNIN)
    && JSON.stringify(gN.args) === JSON.stringify(AT.attachArgv({ profileDir: gN.dir, mark: gN.mark, hub: gN.hub, quiet, extra: [SIGNIN] }).argv)
    && saidG.length === 2 && /\(signed-in\)$/.test(saidG[0]) && /\(unread:not-a-file\)$/.test(saidG[1]) && !saidG.some((l) => l.includes('0123456789')),
    'r13289 THE GUARD on the attach road: a profile holding a browser-level sign-in starts WITHOUT the switch (said «signed-in», never the account), one whose Preferences is not a file WITHOUT it (said «unread:not-a-file»), one with no account id WITH it', { held: gS.args, unread: gU.args, none: gN.args, said: saidG });
  // r13289 THE ONE-WAY LAW (主开发 r13383): a launch that carried the switch writes the fact on the profile's own record (the registry,
  // data/browser-profiles.json, by its one writer); a STAMPED profile whose guard is unread is NOT STARTED — refused by name, nothing
  // spawned; a stamped profile a person signed in to by another hand starts WITHOUT the switch; an unstamped one keeps today's rule
  const recOf = (kk, id) => kk._reg().profiles.find((x) => x && x.id === id) || {};
  const pF = kE2.createProfile({ label: 'Signin once' }, { owner: { kind: 'instance', id: null } });
  await kE2.start(pF.id, { why: 'test' });
  const given = recOf(kE2, pF.id).signinOffSince;
  try { await kE2.stop(pF.id, { why: 'user' }); } catch { /* gone */ }
  const onDisk = (() => { try { return (JSON.parse(fs.readFileSync(path.join(DATA_E, 'browser-profiles.json'), 'utf8')).profiles || []).find((x) => x && x.id === pF.id) || {}; } catch { return {}; } })();
  fs.rmSync(path.join(pF.dir, 'Default'), { recursive: true, force: true }); prefsAt(pF.dir, 'a folder');
  const nF = chromeLog().length;
  const refusedF = await kE2.start(pF.id, { why: 'test' }).then(() => null, (err) => err);
  const spawnedF = chromeLog().length - nF;
  fs.rmSync(path.join(pF.dir, 'Default'), { recursive: true, force: true }); prefsAt(pF.dir, { google: { services: { account_id: '0123456789' } } });
  const nS = chromeLog().length;
  await kE2.start(pF.id, { why: 'test' });
  const argsS = (chromeLog().slice(nS).pop() || { args: [] }).args || [];
  try { await kE2.stop(pF.id, { why: 'user' }); } catch { /* gone */ }
  ok(typeof given === 'string' && /^\d{4}-\d\d-\d\dT/.test(given) && onDisk.signinOffSince === given
    && gateOf(refusedF) && refusedF.code === 'browser_signin_unread' && /was not started: its sign-in state could not be read \(unread:not-a-file\)/.test(String(refusedF.message)) && spawnedF === 0
    && argsS.length > 0 && !argsS.includes(SIGNIN) && verdictOf(!gU.args.includes(SIGNIN) && !recOf(kE2, gU.dir ? (kE2._reg().profiles.find((x) => x && x.dir === gU.dir) || {}).id : '').signinOffSince),
    'r13289 THE ONE-WAY LAW: the launch that carried the switch wrote signinOffSince on the record and on disk; that profile with its sign-in state unread is REFUSED by name (browser_signin_unread, the guard\'s code alone), nothing spawned; signed in by another hand, it starts WITHOUT the switch; an unstamped profile with an unread guard started without it (today\'s rule)',
    { given, onDisk: onDisk.signinOffSince, refused: refusedF && { code: refusedF.code, message: String(refusedF.message) }, spawnedF, argsS });
  // r13425 THE MUST, THE ONE CLOCK, A LINKED Default, A COPY BORN WITH ITS STAMP — each leg with a red that is a MUTANT OF THE PRODUCT'S LINE
  const SWr = require('../src/store-writer.js').storeWriter();
  const ksrcG = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
  const MUTG = mutantCopies('browser-keeper-signin-follow', REPO);
  const withKeeper = async (src, tag, fn) => { const Km = MUTG.load('src/server/browser-keeper.js', src, tag), realC = K.create; try { K.create = Km.create; return await fn(); } finally { K.create = realC; } };
  /** a writer whose durable answer is FALSE for ONE thing this start asks of its registry's file, told apart by how it is asked: the first stamp's own ask names the file alone (so does each save, which reads no
   *  answer); the launch record's hands its `answer` in (keptAnswer; `of: 'record'`, row B-10dd: a browser starts once that record is on disk, and it is asked of the same door since) */
  const unlanded = async (kk, label, { of = 'stamp' } = {}) => {
    const pp = kk.createProfile({ label }, { owner: { kind: 'instance', id: null } });
    const n = chromeLog().length, j = journal.length, realDur = SWr.durable;
    const own = path.resolve(kk.storeFile), asked = { stamp: 0, record: 0 }; let err = null;
    SWr.durable = (file, o, ...more) => { const what = path.resolve(String(file)) !== own ? null : o && typeof o.answer === 'function' ? 'record' : 'stamp'; if (what) asked[what]++; return what === of ? Promise.resolve(false) : realDur.call(SWr, file, o, ...more); };
    try { await kk.start(pp.id, { why: 'test' }); } catch (e) { err = (e && e.code) || String(e && e.message); } finally { SWr.durable = realDur; }
    const args = (chromeLog().slice(n).pop() || { args: [] }).args || [];
    const out = { err, asked, spawned: chromeLog().length - n, args, stamp: recOf(kk, pp.id).signinOffSince, said: journal.slice(j).filter((l) => /fact-not-landed/.test(l)) };
    try { await kk.stop(pp.id, { why: 'user' }); } catch { /* gone */ }
    return out;
  };
  const uW = await unlanded(kE2, 'Signin unlanded');
  ok(uW.err === null && uW.args.length > 0 && !uW.args.includes(SIGNIN) && uW.stamp === undefined && uW.said.length === 1,
    'r13425 THE MUST: a writer whose durable answer is false — the first stamp is taken back from the record and that launch runs WITHOUT the switch (one journal line, fact-not-landed)', uW);
  const DATA_RW = path.join(S, 'data-signin-red-must'); fs.mkdirSync(DATA_RW, { recursive: true });
  const rW = await withKeeper(anchored(ksrcG, '    if (landed) return true;', '    if (landed || true) return true;', 'keeper RED signin must'), 'signin-must-tip', () => unlanded(mk({ dataDir: DATA_RW }), 'Signin unlanded red'));
  ok(rW.args.includes(SIGNIN) && typeof rW.stamp === 'string', 'r13425 RED — the tip\'s form (the launch goes on WITH the switch and keeps the unlanded stamp): the leg above is red on it', rW);
  const uR = await unlanded(kE2, 'Launch unlanded', { of: 'record' });
  ok(uR.err === 'launch_not_on_disk' && uR.spawned === 0 && typeof uR.stamp === 'string' && uR.said.length === 0, 'row B-10dd: the stamp is on disk and the launch record is not — the start is refused by its name (launch_not_on_disk), nothing spawned, and the stamp that landed stands', uR);
  const DATA_RR = path.join(S, 'data-launch-red-record'); fs.mkdirSync(DATA_RR, { recursive: true });
  const rR = await withKeeper(anchored(ksrcG, "    if (!(await commitKept())) throw await refused('launch_not_on_disk', LAUNCH_NOT_ON_DISK);", '    commit();', 'keeper RED launch record'), 'launch-record-owed', () => unlanded(mk({ dataDir: DATA_RR }), 'Launch unlanded red', { of: 'record' }));
  ok(rR.err === null && rR.spawned === 1, 'RED (a copy that leaves the launch record owed): the browser is started all the same', rR);
  // THE ONE-WAY LAW's red: the refusal line cut in a copy — a stamped profile with its sign-in state unread is then SPAWNED
  const stampedUnread = async (kk, label) => {
    const pp = kk.createProfile({ label }, { owner: { kind: 'instance', id: null } });
    kk._reg().profiles.find((x) => x && x.id === pp.id).signinOffSince = '2026-12-17T00:00:00.000Z';   // a stamp read from disk at load
    prefsAt(pp.dir, 'a folder');
    const n = chromeLog().length;
    const err = await kk.start(pp.id, { why: 'test' }).then(() => null, (x) => x);
    const spawned = chromeLog().length - n;
    try { await kk.stop(pp.id, { why: 'user' }); } catch { /* gone */ }
    return { err: err && { code: err.code, message: String(err.message) }, spawned };
  };
  const DATA_RL = path.join(S, 'data-signin-red-law'); fs.mkdirSync(DATA_RL, { recursive: true });
  const rL = await withKeeper(anchored(ksrcG, "      if (signin && /^unread/.test(signin.why) && p.signinOffSince) throw namedError(", "      if (false) throw namedError(", 'keeper RED one-way law'), 'signin-law-cut', () => stampedUnread(mk({ dataDir: DATA_RL }), 'Signin law red'));
  ok(rL.err === null && rL.spawned === 1, 'r13425 RED — the one-way law\'s line cut (a mutant of the product): the stamped, unread profile is SPAWNED (without the switch) — the refusal leg above is red on it', rL);
  // THE ONE CLOCK: a folder read that never answers — unread:timeout at the clock; a stamped profile is refused, nothing spawned
  const DATA_T = path.join(S, 'data-signin-clock'); fs.mkdirSync(DATA_T, { recursive: true });
  const kT = mk({ dataDir: DATA_T, signinReads: () => new Promise(() => { /* never answers */ }), signinReadsMs: 60 });
  const cT = await stampedUnread(kT, 'Signin clock');
  ok(gateOf(cT.err) && cT.err.code === 'browser_signin_unread' && /\(unread:timeout\)/.test(cT.err.message) && cT.spawned === 0,
    'r13425 (7) THE ONE CLOCK: a read that never answers is unread:timeout at the clock — a stamped profile is refused by name, nothing spawned', cT);
  // A LINKED Default (r13425 (3)): its Preferences holds an account — read through the link: signed-in, no switch
  const gLk = await startAttach(kE2, 'Signin linked', null, (pp) => { const real = `${pp.dir}-linked-default`; fs.mkdirSync(real, { recursive: true }); fs.writeFileSync(path.join(real, 'Preferences'), JSON.stringify({ google: { services: { account_id: '0123456789' } } })); fs.mkdirSync(pp.dir, { recursive: true }); fs.symlinkSync(real, path.join(pp.dir, 'Default')); });
  ok(gLk.launch === 'attach' && !gLk.args.includes(SIGNIN), 'r13425 (3): a profile whose Default is a LINK to a directory holding an account is read through it — signed-in, no switch', gLk.args);
  // A COPY BORN WITH ITS STAMP (r13425 (2)): the clone of a stamped profile holds the stamp in its record's own write; RED: the carry cut
  const cloneOf = async (kk, srcId, label) => { const out = await kk.cloneProfile({ cloneFrom: srcId, label }); const id = out && (out.id || (out.profile && out.profile.id)); return { id, stamp: id ? recOf(kk, id).signinOffSince : undefined }; };
  const cpy = await cloneOf(kE2, pF.id, 'Signin once copy');
  ok(typeof cpy.stamp === 'string' && cpy.stamp === recOf(kE2, pF.id).signinOffSince, 'r13425 (2): the copy of a stamped profile is born with its stamp (in its record\'s own write)', cpy);
  const DATA_RC = path.join(S, 'data-signin-red-clone'); fs.mkdirSync(DATA_RC, { recursive: true });
  const rC = await withKeeper(anchored(ksrcG, ", ...(srcStamp ? { signinOffSince: srcStamp } : {}) });", " });", 'keeper RED clone stamp'), 'signin-clone-cut', async () => {
    const kk = mk({ dataDir: DATA_RC }); const pp = kk.createProfile({ label: 'Signin clone src' }, { owner: { kind: 'instance', id: null } });
    kk._reg().profiles.find((x) => x && x.id === pp.id).signinOffSince = '2026-12-17T00:00:00.000Z'; fs.mkdirSync(pp.dir, { recursive: true });
    return cloneOf(kk, pp.id, 'Signin clone red'); });
  ok(rC.stamp === undefined, 'r13425 RED — the carry cut (a mutant of the product): the copy is born WITHOUT the stamp — the leg above is red on it', rC);
  for (const c of copiesCensus(MUTG.files, MUTG.dir, REPO, { label: 'r13425 sign-in controls: ' })) ok(verdictOf(c.pass), c.name, c.detail);
  // RED: ONE copy of the keeper without the push and without the zone (anchored) — each leg above goes red on it
  const ksrcE = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
  const MUTE = mutantCopies('browser-keeper-env-attach', REPO);
  const realCreateE = K.create;
  const noEnv = anchored(anchored(ksrcE, '    if (stockEnv) engineArgs.push(...stockEnv.args);', '    if (false) engineArgs.push(...stockEnv.args);', 'keeper RED attach push'), '    if (stockEnv && stockEnv.env.TZ) env.TZ = stockEnv.env.TZ;', '    if (false) env.TZ = stockEnv.env.TZ;', 'keeper RED attach zone');
  const Km = MUTE.load('src/server/browser-keeper.js', noEnv, 'no-push-no-zone');
  let rB = null;
  try { K.create = Km.create; const DATA_R = path.join(S, 'data-env-attach-red'); fs.mkdirSync(DATA_R, { recursive: true }); rB = await startAttach(mk({ dataDir: DATA_R }), 'Env attach red', set); }
  finally { K.create = realCreateE; }
  ok(rB.launch === 'attach' && !rB.args.some((x) => /^--(?:accept-)?lang=/.test(x)) && rB.TZ === null, 'RED — the attach road without the push and the zone: a profile with a language and a zone starts with neither, its browser in the machine\'s own zone (the leg above goes red on it)', { args: rB.args, TZ: rB.TZ });
  // B-9584 U2c, r1707 (8): THE ATTACH ROAD, FAIL CLOSED — a place writes the profile's OWN stored denial before its Chrome (a site the
  // person allowed before rewritten to «block») and arms the hold before the browser is anyone's (the record still «starting»).
  // RED: one copy of the keeper without the attach road's store and arm (anchored) — both legs go red on it
  const placeA = ENVm.environmentVerdict({ location: { mode: 'value', value: { latitude: 35.6762, longitude: 139.6503 } } }).value;
  const geoAttach = async (Kmod, tag) => {
    const D = path.join(S, `data-geo-attach-${tag}`); fs.mkdirSync(D, { recursive: true });
    const arms = []; let kA = null, r = null;
    const stubA = { arm: async (pid, o) => { arms.push({ pid, after: (o && o.after) || null, state: (kA._reg().browsers[pid] || {}).state || null }); return { ok: true }; }, disarm: () => true, heldOf: () => null, factOf: () => null, rearmNow: () => false, dispose() { } };
    const realC = K.create;
    try {
      K.create = Kmod.create; kA = mk({ dataDir: D, geoHold: () => stubA });
      const pp = kA.createProfile({ label: `Geo attach ${tag}` }, { owner: { kind: 'instance', id: null } });
      const pr = kA._reg().profiles.find((x) => x && x.id === pp.id); pr.environment = placeA;
      fs.mkdirSync(path.join(pr.dir, 'Default'), { recursive: true });
      fs.writeFileSync(path.join(pr.dir, 'Default', 'Preferences'), JSON.stringify({ profile: { content_settings: { exceptions: { geolocation: { 'https://maps.example:443,*': { setting: 1 } } } } } }));
      await kA.start(pp.id, { why: 'test' });
      const rec = kA._reg().browsers[pp.id] || {};
      let maps = null; try { const pf = JSON.parse(fs.readFileSync(path.join(pr.dir, 'Default', 'Preferences'), 'utf8')); maps = ((((pf.profile || {}).content_settings || {}).exceptions || {}).geolocation || {})['https://maps.example:443,*'].setting; } catch { maps = 'unread'; }
      r = { launch: rec.launch, maps, arms: arms.slice() };
      try { await kA.stop(pp.id, { why: 'user' }); } catch { /* gone */ }
    } finally { K.create = realC; }
    return r;
  };
  const gA = await geoAttach(K, 'real');
  ok(!!gA && gA.launch === 'attach' && gA.maps === 2 && gA.arms.length === 1 && gA.arms[0].state === 'starting',
    'the attach road (r1707 (8)), a place: the profile\'s own stored denial written before its Chrome (the site allowed before now «block») and the hold armed while the record is still «starting» — fail closed on this road too', gA);
  const noGeoA = anchored(anchored(ksrcE, "\n    { const gs = await geoStoreAt(p, stockEnv && stockEnv.geolocation);", "\n    { const gs = { ok: true }; void geoStoreAt;", 'keeper RED attach store'), "\n    if (stockEnv && stockEnv.geolocation && stockEnv.geolocation.kind === 'place') await armGeo(p, rec, stockEnv.geolocation);", "\n    if (false) await armGeo(p, rec, stockEnv.geolocation);", 'keeper RED attach arm');
  const gAR = await geoAttach(MUTE.load('src/server/browser-keeper.js', noGeoA, 'geo-attach-off'), 'red');
  ok(!!gAR && gAR.launch === 'attach' && gAR.maps === 1 && gAR.arms.length === 0, 'RED — the attach road without its store and its arm: the site allowed before keeps «allow» and no place is armed (both legs go red on it)', gAR);
  for (const c of copiesCensus(MUTE.files, MUTE.dir, REPO, { label: 'B-9584 attach controls: ' })) ok(verdictOf(c.pass), c.name, c.detail);
}

sceneEnds('B-9584 U2b the language and the zone');

// ═══ 主开发 r10448 (b): THE UPDATE SCENE IN A PERSON's OWN ORDER — THE ATTACH ROAD. Start, use, restart, use under THE RELEASE itself (its own
// tree, read from git into this run's scratch — 2.369.436's, 7a58503bd, an ancestor of this unit: the hotfixes .437 and .438 change none of
// the 120 files the release's keeper loads, so it IS the keeper a person on .438 runs; its keeper launches the Chrome on its own display and writes the record, the output
// file and the config, unstamped, as it does), then THE UPDATE: this tree's keeper over the same data folder. Nothing is planted. The list
// EMPTY, nothing set aside, nothing said, the Chrome alive and answering. RED: the open file never read off the loop (never proven) ═══
console.log('— r10448 (b): the update scene on the attach road (start, use, restart, use under the release; then the update)');
{
  const REL_SHA = '7a58503bd0b512ac30e1f9b109271d56b2d579c7';   // 2.369.436: its keeper's files are .438's, byte for byte
  const RD = path.join(S, 'release-436');
  let RK = null, RF = null;
  const updReads = { markedBrowsers: 0, daemonRows: 0, readChildPids: 0, sessionIndex: 0 };   // 主开发 r10773 R6: every whole-table read of the release's keeper, counted
  try {
    const { execFileSync, spawnSync } = await import('node:child_process');
    const { gitEnvFrom } = await import('./git-env.mjs');
    const tarball = execFileSync('git', ['-C', REPO, 'archive', '--format=tar', REL_SHA, 'src', 'package.json'], { maxBuffer: 256 << 20, env: gitEnvFrom(process.env), stdio: ['ignore', 'pipe', 'ignore'] });
    fs.mkdirSync(RD, { recursive: true });
    if (spawnSync('tar', ['-x', '-C', RD], { input: tarball }).status === 0) {
      fs.symlinkSync(path.join(REPO, 'node_modules'), path.join(RD, 'node_modules'));
      RF = require(path.join(RD, 'src/browser-facts.js'));
      // 主开发 r10631, THE FENCE: the release's keeper reads its OWN facts module — its whole-table reads (the marked-browser walk, the daemon
      // census) see only this run's processes (none of the machine's), on THAT module object; its ends are recorded, never made
      // 主开发 r10773 R6: THE SAME FENCE AS test-hub-mark's — all four whole-table reads the release's keeper can reach (its facts module's
      // marked-browser walk and daemon census; cli-identity's parent index and session index), each counted and printed below
      { const relMarked = RF.markedBrowsers; RF.markedBrowsers = async (...a) => { updReads.markedBrowsers++; return (await relMarked(...a)).filter(() => false); }; RF.daemonRows = async () => { updReads.daemonRows++; return []; };
        const RCu = require(path.join(RD, 'src/cli-identity.js')); RCu.readChildPids = () => { updReads.readChildPids++; return []; }; RCu.sessionIndex = () => { updReads.sessionIndex++; return { root: '/proc', at: Date.now(), bySid: new Map() }; }; }
      RK = require(path.join(RD, 'src/server/browser-keeper.js'));
    }
  } catch { RK = null; }
  if (!RK) console.log(`  ⊘ SKIP r10448 (b) on the attach road — the release's own tree (${REL_SHA}) could not be read from this checkout's git: named, never green by absence`);
  else {
    const relFlush = () => { try { require(path.join(RD, 'src/store-writer.js')).storeWriter().flushSync(); } catch { } };
    const updScene = async (Knew, tag, { launcher = false, putBack = false } = {}) => {   // 主开发 r11172: launcher = the vendor's package's shape; putBack = the file at its place removed and put back
      const DU = path.join(S, `data-upd-${tag}`); fs.mkdirSync(DU, { recursive: true });
      const envU = launcher ? { ...rtEnv, PATH: `${LAUNCH_BIN}:${rtEnv.PATH}` } : rtEnv;
      const mkU = (Kmod, Fm) => Kmod.create({ daemonTable: async () => [], endIdentity: async () => 'unproven', dataDir: DU, homeDir: HOME, env: () => envU, serverSetting: (x) => settings[x], serverNotice: () => 1, liveKeys: () => new Set(), runtime: Fm.createBrowserRuntime({ env: rtEnv }), facts: Fm.createBrowserFacts({ env: rtEnv }), log: jlog, install: false, tickMs: 3600e3, displaySessions: DK, attachSocketBase: SOCKBASE });
      setMode('ok');
      let kR = mkU(RK, RF);
      const pU = kR.createProfile({ label: `Upd ${tag}` }, { owner: { kind: 'instance', id: null } });
      await kR.start(pU.id, { why: 'test' });                     // 1. START, under the release
      const r1 = { ...(kR._reg().browsers[pU.id] || {}) };
      holdBorn(`the update scene ${tag}`);                         // r15897: held while it lives, with what runs under it (the launcher's two cats)
      try { await kR.start(pU.id, { why: 'test' }); } catch { }    // 2. USE
      kR.shutdown?.(); relFlush();
      kR = mkU(RK, RF); await kR.boot();                           // 3. RESTART, under the release: it adopts its Chrome
      try { await kR.start(pU.id, { why: 'test' }); } catch { }    // 4. USE again
      const r3 = { ...(kR._reg().browsers[pU.id] || {}) };
      kR.shutdown?.(); relFlush();
      const outPipe = (() => { try { return fs.readlinkSync(`/proc/${r1.pid}/fd/1`); } catch (e) { return `unreadable: ${e.code}`; } })();   // the browser's OWN output (this run's own process)
      const logU = path.join(DU, 'browser-env', 'attach', `${pU.id}.log`), hadLog = fs.existsSync(logU);
      if (putBack && hadLog) { fs.unlinkSync(logU); fs.writeFileSync(logU, 'a file put back at the same place\n'); }   // removed, then the place re-occupied
      const j0 = journal.length;
      const kN = mkU(Knew, F); await kN.boot(); await kN.scanAtStart();   // 5. THE UPDATE: this tree's keeper over the same folder
      const rN = kN._reg().browsers[pU.id] || {};
      const out = { release: { launch: r1.launch || null, stamp: r1.hub || null, samePid: !!r1.pid && r3.pid === r1.pid, state3: r3.state || null }, state: rN.state || null, stamped: !!rN.hub && rN.hub === kN.hubMark().id, held: !!rN.held, listed: kN.unprovenBrowsers().length,
        said: journal.slice(j0).filter((l) => /set aside|could not prove|the start's scan/.test(l)).length, alive: !!(r1.pid && alive(r1.pid)), why: rN.held ? String(rN.held.why || '') : null, ownOutput: outPipe, hadLog };
      try { await kN.stop(pU.id, { why: 'user' }); } catch { } kN.shutdown?.();
      // r15897: read after the Stop that a person presses, then the scene's own end. A browser set aside is still running here
      out.runsAfterStop = HELD.standing().some((x) => sameBorn(x, bornOf(r1)));
      sceneEnds(`the update scene ${tag}`);
      out.runsAfterEnd = HELD.standing().some((x) => sameBorn(x, bornOf(r1)));
      return out;
    };
    const UA = await updScene(K, 'a');
    ok(UA.release.launch === 'attach' && UA.release.stamp === null && UA.release.samePid && UA.release.state3 === 'ready' && UA.state === 'ready' && UA.stamped && !UA.held && UA.listed === 0 && UA.said === 0 && UA.alive,
      '主开发 r10448 (b) THE UPDATE SCENE, THE ATTACH ROAD, in a person\'s own order: started, used, restarted and used under THE RELEASE (its record unstamped), then the update — its Chrome, a BARE binary, is this hub\'s by THE SECOND ROAD: its OWN standard output is the file at this folder\'s place (the release\'s witness, 主开发 r11172; read off the loop): adopted, stamped, the list EMPTY, nothing set aside, nothing said, alive and answering', UA);
    // 主开发 r11172: THE VENDOR's LAUNCHER — the same order through the package's own launcher shape: the browser's own output a pipe, a DIRECT
    // CHILD holding the file: adopted by the second road's child
    const UC = await updScene(K, 'c', { launcher: true });
    ok(UC.release.launch === 'attach' && UC.release.samePid && /^pipe:/.test(String(UC.ownOutput)) && UC.state === 'ready' && UC.stamped && !UC.held && UC.listed === 0 && UC.said === 0 && UC.alive,
      '主开发 r11172 THE UPDATE SCENE THROUGH THE VENDOR\'s LAUNCHER (its three re-pointing lines before the exec): the browser\'s own output a pipe, a DIRECT CHILD holding this folder\'s file — adopted, stamped, the list EMPTY, nothing said, alive', UC);
    // WHAT IS STILL NEVER PROVEN (主开发 r11172): the same bare update with the file at this folder's place removed and put back — neither the
    // browser nor a child holds THIS folder's file: set aside, said in a person's words, never ended, never listed
    const UB = await updScene(K, 'b', { putBack: true });
    ok(UB.hadLog && UB.release.samePid && UB.held && !UB.stamped && UB.state === 'stopped' && UB.alive && UB.listed === 0 && /started before this version/.test(String(UB.why)) && /End it here/.test(String(UB.why)) && !/output names/.test(String(UB.why)),
      '主开发 r11172 STILL NEVER PROVEN: the same update, the file at this folder\'s place removed and put back (neither the browser nor a child holds THIS folder\'s file) — set aside, its Chrome left running, never listed, its words the cause and what to do', UB);
    const ksU = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
    const MUU = mutantCopies('browser-keeper-update-attach', REPO);
    const noRead = MUU.load('src/server/browser-keeper.js', anchored(ksU, "    if (!readingPaths && Object.values(reg.browsers).some((r) => r && r.foreign === 'path')) pathsReady = readPaths().catch(() => { });", "    /* RED: the off-loop read never made */", 'the path reads'), 'upd-noread');
    const UAr = await updScene(noRead, 'a-red');
    ok(!UAr.stamped, 'RED (the open file never read off the loop) — the release\'s Chrome is never proven this hub\'s at the update; the attach update leg is red on it', UAr);
    // 主开发 r15897, THE CONTROL OF THE END: this is what row 3812 left on its machine
    ok(UB.held && UB.runsAfterStop && !UB.runsAfterEnd && !UA.runsAfterStop && !UC.runsAfterStop, 'r15897 CONTROL: the browser set aside (scene b) runs on after its keeper\'s Stop, read by its pid and start, and the scene\'s own end takes it; the two proven ones (a, c) were gone at their Stop', { a: UA.runsAfterStop, c: UC.runsAfterStop, b: UB.runsAfterStop, bAfterEnd: UB.runsAfterEnd });
    console.log(`  · r15897 running after the keeper's Stop, by pid and start: ${Object.entries({ a: UA, c: UC, b: UB, 'a-red': UAr }).map(([k, u]) => `scene ${k} ${u.runsAfterStop ? 'yes' : 'no'}`).join(' · ')}`);
    for (const c of copiesCensus(MUU.files, MUU.dir, REPO, { label: 'r10448 attach update controls: ' })) ok(verdictOf(c.pass), c.name, c.detail);
    console.log(`  · the release keeper's whole-table reads in the attach update scene, each fenced to this run (主开发 r10773 R6): ${Object.entries(updReads).map(([k, v]) => `${k} ${v}`).join(' · ')}`);
    ok(Object.keys(updReads).length === 4 && Object.values(updReads).every((v) => Number.isInteger(v) && v >= 0), '主开发 r11005 R6, ASSERTED: the release keeper\'s four whole-table reads (markedBrowsers, daemonRows, readChildPids, sessionIndex) are each fenced on its own modules and counted — the fence reached, its counts printed above', updReads);
  }
}

sceneEnds('the whole suite', { last: true });   // …and any child of this very process that wrote no birth
fs.rmSync(S, { recursive: true, force: true });
console.log(`\n${fail ? '✗' : '✓'} test-browser-keeper-launch: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);