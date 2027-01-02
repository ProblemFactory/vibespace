#!/usr/bin/env node
// AGENT BROWSER P7 — WINDOW BINDING, the chrome half (docs/design-agent-browser-v2.md
// §4.6 / §3.7, D19 / D24; §9's `test-window-binding` row, "heavy"). The fast
// half (the PURE model + the wiring pins) is test-window-binding-model.mjs.
//
// A worktree server (a fake claude on CLAUDE_CMD, a fake agent-browser whose
// `stream status` names a fake upstream so the live view draws frames), one
// headless chrome at 1280×900 + a SECOND page at 390×844 with a phone UA:
//   ① a chat window is open and the session attaches a profile ⇒ AUTO-BIND:
//      the live view is BORN inside the chat's chain as a split — ONE window,
//      two panes side by side (measured rects), the deterministic syncId,
//      frames drawn in the bound pane, the ownership badge on the browser tab
//      with the session's own colour, the bar's Unbind / Snap beside round trip;
//   ② the divider drag under a NON-1 UI scale (body zoom 1.25) lands where the
//      pointer is (ratio ≈ 0.3 and the divider's centre within 4 px of the
//      pointer); double-click evens it out;
//   ③ move (a real title-bar drag), minimise / restore and a desktop switch
//      keep the two panes together (one window; the split survives each);
//   ④ closing the browser pane collapses to tabs WITHOUT moving the chat
//      window (the chat rect before == after); the three-tab case: a third tab
//      joins the right side and is shown (split tabs v2; D19 a retired), and
//      closing the CHAT (the host — the only tab of its side) leaves
//      `layout === 'tabs'` with no dangling id;
//   ⑤ layouts persistence carries layout + split; a PHONE client boots on
//      that state, renders tabs (one pane displayed, no divider) with the
//      split still in its model, and its own save leaves the split in
//      data/layouts.json and on the desktop client (never flattened);
//   ⑥ a second session attaching the SAME profile grows the badge to two
//      dots; a second profile grows the strip with per-pane owner dots.
//   ⑦ THE SIDE-BY-SIDE DOOR (lane live-bind-door): VISIBLE (hit-tested) in every state its act applies to and a REAL
//      press does the act — born beside in a ~346-px pane (on its TAB + the bar's icon; the press unbinds), a
//      non-host tab after Unbind (its TAB; the press splits the same group, never the refusal), a 420-px group
//      (the tab door), a free view at 420 / 330 px (title bar + the bar's icon, not under ⋯), the live view as the
//      group's HOST (no door while the chat is shown, its tab door when it is), no window of its session (the
//      refusal names it + Open {name}), CONTROL: Browse yourself has none. RED on the base (2.369.341).
// SKIPs with evidence without a chrome / dtach. Free ports, scratch dirs only.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch, scratchHome, freePort, ONBOARDED_SOURCE, vncEnv, deadPort, CHROME_STORE, CHROME_QUIET, endRootedProcesses, withoutVendorKeys, CSP_REPORTS_ENV } from './scratch.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // 主开发 r9160 (1): THE ONE SCRUB of every hub and Chrome this suite starts
import { markTimedOut } from './lib/timed-out.mjs';   // a wait that runs out says so: THE ONE MARK (test-ci-gate §2p)
import { verdictOf, gateOf } from './lib/check.mjs';
import { launchChrome, waitPageTarget } from './cdp-page-target.mjs';   // 主开发 r13965: THE DOOR — the browser's start keeps the END of its output
import { suiteBirths } from './lib/suite-births.mjs';   // B-a2fc (主开发 r16016): what the stand-in below starts is held by its own birth, pid AND start, and ended by it
const DEAD_CDP = await deadPort(); // the fake's cdp-url: a port the kernel just released, never a fixed one (§81)
const VNC_ENV = await vncEnv(); // per-run singleton-Desktop display + port for every server this suite boots (never the machine-global :7/5901 — test-architecture §57)
const require = createRequire(import.meta.url);
const { WebSocket, WebSocketServer } = require('ws');
const C = require('../src/lib/chain-layout.js');

let pass = 0, fail = 0, skipped = 0;
const ok = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (extra ? '\n    ' + String(extra).slice(0, 700) : '')); } return !!c; };
const skip = (n) => { skipped++; console.log('  ⊘ SKIP ' + n); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (pred, ms, every = 50) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pred()) return true; await sleep(every); } return !!(await pred()); };
const repo = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const FIX = JSON.parse(fs.readFileSync(path.join(repo, 'scripts/fixtures/browser-stream/session-0.32.0.json'), 'utf8'));
const FRAME = FIX.server_to_client.frame;
const ROOT = scratch('window-binding');
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true });
const BORN = suiteBirths(ROOT, (c, n, d) => ok(c, n, d && JSON.stringify(d)));   // the stand-in writes the birth of what it starts there; the end of the suite reads them all
const procs = new Set();
const worktrees = new Set();
let fakeHome = null;
// B-1279 / B-442c (主开发 r9074): WHAT THE HUB STARTED, ENDED BY IDENTITY — while the hub still lives (the lineage of what it started
// holds), every process of the run rooted in the hub's roots is ended through the shared end (scratch.mjs endRootedProcesses: the
// run's lineage, the session keeper by its socket under the root, the device daemon by its birth record); a second end finds none
// standing. Its red: the first end names the hub itself (a hub killed first leaves what it started with no lineage to the run)
const endsOf = (roots) => roots.filter(Boolean).flatMap((r) => { try { return endRootedProcesses(r); } catch (e) { console.error(`  the shared end of ${r}: ${e && e.message}`); return []; } });
function cleanup() {
  endsOf([ROOT, fakeHome]);   // on a road cut short BORN.arm has ended the hub and what ran under it by now: what is left is found by its socket and its record (on the plain road the judged end below has run)
  for (const p of procs) { try { p.kill('SIGKILL'); } catch { } }
  for (const wt of worktrees) { try { execFileSync('git', ['-C', repo, 'worktree', 'remove', '--force', wt], { stdio: 'ignore' }); } catch { } }
  try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { }
  if (fakeHome) { try { fs.rmSync(fakeHome, { recursive: true, force: true }); } catch { } }
}
BORN.arm(cleanup);   // every road out (an exit, a throw, a signal: 130): the stand-in's own and this suite's children (the hub, its Chrome, what runs under them) are ended first, by number and start; the ends above run after it, over what is left

/** The fake upstream stream server (the real 0.32.0 shapes at `fps`). */
async function fakeUpstream({ fps = 4 } = {}) {
  const port = await freePort();
  const clients = new Set();
  const wss = new WebSocketServer({ port, host: '127.0.0.1' });
  await new Promise((r) => wss.on('listening', r));
  const frameMsg = () => JSON.stringify({ ...FRAME, metadata: { ...FRAME.metadata, timestamp: Date.now() } });
  let timer = null;
  wss.on('connection', (ws) => {
    clients.add(ws);
    ws.send(JSON.stringify(FIX.server_to_client.status)); ws.send(JSON.stringify(FIX.server_to_client.tabs));
    ws.send(JSON.stringify({ type: 'url', url: 'https://example.com/first', timestamp: Date.now() }));
    ws.on('close', () => clients.delete(ws));
  });
  if (fps) timer = setInterval(() => { for (const c of clients) if (c.readyState === 1) c.send(frameMsg()); }, 1000 / fps);
  return { port, clients, close() { if (timer) clearInterval(timer); for (const c of clients) { try { c.terminate(); } catch { } } return new Promise((r) => wss.close(() => r())); } };
}

/** THE CDP CLIENT, BOUNDED (主开发 r8962, lane bl-windows — the train's hosted run hung its FIRST try 900 s at ⑤'s Target.createTarget:
 *  chrome had exited, its socket had closed, and the ask waited for an answer that could not come — the suite's main idle, no chrome
 *  among its children). Every ask is answered or ends BY NAME: no answer in `sendMs` («<label>: CDP <method> got no answer in N ms»),
 *  the socket closing with asks pending («the CDP socket of <label> closed with N ask(s) pending: <methods>»), the socket not open in
 *  `openMs` — each with `who()`: the browser's state (exited by code / signal, or still running) and its last words.
 *  `bounded: false` is the release's client, for ⓪'s red control only. */
const cdpClient = async (wsUrl, { label = 'a page', sendMs = 30000, openMs = 10000, who = () => '', bounded = true } = {}) => {
  const cdp = new WebSocket(wsUrl, { maxPayload: 64 * 1024 * 1024 });
  await new Promise((r, e) => { const t = bounded ? setTimeout(() => e(new Error(`${label}: its CDP socket did not open in ${openMs} ms — ${who()}`)), openMs) : null; cdp.on('open', () => { if (t) clearTimeout(t); r(); }); cdp.on('error', (x) => { if (t) clearTimeout(t); e(x); }); });
  let seq = 0; const pend = new Map();
  cdp.on('message', (d) => { const m = JSON.parse(d); const q = m.id ? pend.get(m.id) : null; if (q) { pend.delete(m.id); if (q.t) clearTimeout(q.t); q.r(m); } });
  if (bounded) cdp.on('close', () => { const left = [...pend.values()]; pend.clear(); for (const q of left) { if (q.t) clearTimeout(q.t); q.e(new Error(`the CDP socket of ${label} closed with ${left.length} ask(s) pending: ${left.map((x) => x.method).join(', ')} — ${who()}`)); } });
  const send = (method, params = {}) => new Promise((r, e) => { const id = ++seq; const q = { r, e, method, t: null }; if (bounded) q.t = setTimeout(() => { pend.delete(id); e(new Error(`${label}: CDP ${method} got no answer in ${sendMs} ms — ${who()}`)); }, sendMs); pend.set(id, q); cdp.send(JSON.stringify({ id, method, params })); });
  const evaluate = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || 'eval threw'); return r.result?.result?.value; };
  return { cdp, send, evaluate, close: () => { try { cdp.close(); } catch { } } };
};
// ── ⓪ THE CDP CLIENT IS BOUNDED (主开发 r8962): a page that never answers, and a socket that closes with an ask pending — each ends
// the ask BY NAME, inside its bound; RED: the release's client (unbounded) leaves the same ask pending after the browser has gone
{
  console.log('— ⓪ the CDP client: every ask is answered or ends by name');
  const wss0 = new WebSocketServer({ host: '127.0.0.1', port: 0 }); await new Promise((r) => wss0.on('listening', r));
  const socks = []; wss0.on('connection', (k) => socks.push(k));   // a stand-in browser that never answers
  const url0 = `ws://127.0.0.1:${wss0.address().port}/`, gone = () => { for (const k of socks) { try { k.terminate(); } catch { } } };
  const settle = (p, ms) => Promise.race([p.then(() => 'answered', (e) => `rejected: ${e.message}`), sleep(ms).then(() => 'still pending')]);
  const X = await cdpClient(url0, { label: 'a stand-in page', sendMs: 300, who: () => 'the stand-in browser' });
  const slow = await settle(X.send('Target.createTarget', { url: 'about:blank' }), 3000);
  const Y = await cdpClient(url0, { label: 'a stand-in page', sendMs: 60000, who: () => 'the stand-in browser' });
  const pendY = Y.send('Target.createTarget', { url: 'about:blank' }); await sleep(50); gone();   // the browser goes away with the ask pending
  const closed = await settle(pendY, 3000);
  const R = await cdpClient(url0, { label: 'a stand-in page', bounded: false });
  const pendR = R.send('Target.createTarget', { url: 'about:blank' }); await sleep(50); gone();
  const red = await settle(pendR, 1500);
  ok(/^rejected: a stand-in page: CDP Target\.createTarget got no answer in 300 ms — the stand-in browser$/.test(slow), `⓪ r8962: an ask with no answer ends BY NAME in its bound — «${slow}»`);
  ok(/^rejected: the CDP socket of a stand-in page closed with 1 ask\(s\) pending: Target\.createTarget — the stand-in browser$/.test(closed), `⓪ r8962: the socket closing with an ask pending ends it BY NAME at once (not after the bound) — «${closed}»`);
  ok(red === 'still pending', `RED (the release's client — no bound, no close): the same ask is still pending after the browser has gone (${red}) — the hosted first try's 900 s hang at ⑤`);
  for (const c of [X, Y, R]) c.close(); await new Promise((r) => wss0.close(() => r()));
}

const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
let dtachOk = false; try { execFileSync('/usr/bin/which', ['dtach'], { stdio: 'ignore' }); dtachOk = true; } catch { }
if (!CHROME) skip('no chrome/chromium on this box — every leg needs one');
else if (!dtachOk) skip('dtach is not installed — a local session cannot be created here');
else await (async () => {
  const upA = await fakeUpstream(), upB = await fakeUpstream();
  fakeHome = scratchHome('window-binding-home', fs);
  const wt = path.join(ROOT, 'wt'); const BIN = path.join(ROOT, 'bin'); fs.mkdirSync(BIN, { recursive: true });
  const AB_STATE = path.join(ROOT, 'ab-state'); fs.mkdirSync(AB_STATE, { recursive: true });
  const SID = crypto.randomUUID();
  const hookLine = JSON.stringify({ type: 'system', subtype: 'hook_started', session_id: SID, hook_name: 'SessionStart' });
  const initLine = JSON.stringify({ type: 'system', subtype: 'init', session_id: SID, cwd: ROOT, model: 'claude-fable-5', apiKeySource: 'none', tools: [], mcp_servers: [] });
  fs.writeFileSync(path.join(BIN, 'claude'), `#!/bin/sh\ncase " $* " in *" --output-format "*) sleep 1; printf '%s\\n%s\\n' '${hookLine}' '${initLine}';; esac\nexec sleep 600\n`, { mode: 0o755 });
  fs.writeFileSync(path.join(BIN, 'agent-browser'), `#!${process.execPath}
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
${BORN.src}
const st = process.env.FAKE_AB_STATE; const ns = process.env.AGENT_BROWSER_NAMESPACE || 'default';
const f = path.join(st, ns + '.json');
const writeState = (s) => { const t = f + '.' + process.pid + '.tmp'; fs.writeFileSync(t, JSON.stringify(s)); fs.renameSync(t, f); };   // the fake's state by a temp file of its own process and a rename: no verb's read meets a torn file when two of its processes run at once (lane bl-loop-b, 主开发 r5152)
const read = () => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const out = (o) => { process.stdout.write(JSON.stringify(o) + '\\n'); };
const argv = process.argv.slice(2).filter((x) => x !== '--pin-tab');
const [a, b] = argv;
if (a === '--version') { console.log('agent-browser 0.38.0'); process.exit(0); } // B-7a30 unit 1': a binary's version is a fact of its FILE — a real driver answers it whatever its state (the keeper remembers a silent answer for 10 s, so a fake silent before ports.json existed refused the launch browser_cli_gone)
const ports = JSON.parse(fs.readFileSync(path.join(st, 'ports.json'), 'utf8'));
if (a === 'session' && b === 'info') { const s = read(); const act = !!(s && alive(s.pid)); out({ success: true, data: { active: act, namespace: ns, pid: act ? s.pid : null, session: process.env.AGENT_BROWSER_SESSION || null, socketDir: path.join(st, ns, 'run'), version: act ? '0.38.0' : null } }); process.exit(0); }
if (a === 'open') { let s = read(); if (!(s && alive(s.pid))) { const c = spawn('sleep', ['600'], { detached: true, stdio: 'ignore' }); c.unref(); born(c.pid, 'the browser of ' + ns); s = { pid: c.pid }; writeState(s); } out({ success: true, data: { url: b } }); process.exit(0); }
if (a === 'get' && b === 'cdp-url') { out({ success: true, data: { cdpUrl: 'ws://127.0.0.1:${DEAD_CDP}/devtools/browser/fake-' + ns } }); process.exit(0); }
if (a === 'stream' && b === 'status') { const port = ports[ns] || null; if (!port) { out({ success: false, data: null, error: 'fake: no stream for ' + ns }); process.exit(1); } out({ success: true, data: { connected: true, enabled: true, port, screencasting: false } }); process.exit(0); }
if (a === 'stream' && b === 'enable') { out({ success: false, data: null, error: 'Streaming is already enabled for this session' }); process.exit(1); }
if (a === 'close' && b === '--all') { const s = read(); if (s && alive(s.pid)) signalBorn(s.pid, 'SIGKILL'); try { fs.unlinkSync(f); } catch { } out({ success: true, data: { closed: 1, failed: [], sessions: [] } }); process.exit(0); }
if (a === 'set' && b === 'viewport') { out({ success: true, data: {} }); process.exit(0); } // lane S4: the live view sizes the page to its pane (\`set viewport W H\`) — the fake answers it; its frames keep their size (the view letterboxes, as before)
out({ success: false, error: 'fake agent-browser: unknown verb ' + process.argv.slice(2).join(' ') }); process.exit(1);
`, { mode: 0o755 });
  const PORT = await freePort(), CDP = await freePort();
  execFileSync('git', ['-C', repo, 'worktree', 'add', '--detach', wt, 'HEAD'], { stdio: 'ignore' }); worktrees.add(wt);
  for (const f of ['src', 'public', 'server.js', 'package.json']) { execFileSync('rm', ['-rf', path.join(wt, f)]); execFileSync('cp', ['-r', path.join(repo, f), path.join(wt, f)]); }
  fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
  // 主开发 r9160 (1): THE HUB AND ITS CHROME THROUGH THE ONE SCRUB (keeper-record-ends driverEnv: the run's roots, its own TMPDIR and
  // runtime folder, the session names, the vendor keys and the runner's own names dropped; a Chrome's HOME under the run's folder;
  // the hub's loopback named): no hub of this suite names the user's own runtime folder, no Chrome starts with the process's whole env
  const RUN_TMP = path.join(ROOT, 'tmp'), RUN_XDG = path.join(ROOT, 'xr'); for (const d of [RUN_TMP, RUN_XDG]) fs.mkdirSync(d, { recursive: true, mode: 0o700 });
  const oneScrub = (home = null) => driverEnv(withoutVendorKeys(Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('AGENT_BROWSER_') && (!k.startsWith('VIBESPACE_') || k === CSP_REPORTS_ENV) && k !== 'WAYLAND_DISPLAY'))), { roots: [ROOT, fakeHome], tmp: RUN_TMP, xdg: RUN_XDG, ...(home ? { home } : {}) });
  const baseEnv = { ...oneScrub(), PATH: BIN + ':' + (process.env.PATH || ''), CLAUDE_CMD: path.join(BIN, 'claude'), FAKE_AB_STATE: AB_STATE };
  let journal = '';
  const srv = spawn('node', ['server.js'], { cwd: wt, env: { ...baseEnv, ...VNC_ENV, PORT: String(PORT), HOST: '127.0.0.1', HOME: fakeHome, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '' }, stdio: ['ignore', 'pipe', 'pipe'] });
  procs.add(srv);
  srv.stdout.on('data', (d) => { journal += d; }); srv.stderr.on('data', (d) => { journal += d; });
  const booted = await until(() => journal.includes('Ready.'), 40000, 100);
  if (!ok(verdictOf(booted), 'the worktree server booted', journal.slice(-800))) return;
  const j = async (method, p, body) => { const res = await fetch(`http://127.0.0.1:${PORT}${p}`, { method, headers: body !== undefined ? { 'Content-Type': 'application/json' } : {}, body: body !== undefined ? JSON.stringify(body) : undefined }); let json = null; try { json = await res.json(); } catch { } return { status: res.status, json }; };
  // «Ready.» is the open port. A new data folder's list of who may use what is set up once the hub has read its channels, and until then a create is refused by name (store_owed: one hosted first try of 2027-01-02 met that moment): asked again until it
  // is taken, and any other answer is told as it came
  const made = async (label) => { let r = null; await until(async () => { r = await j('POST', '/api/browser/profiles', { label }); return !(r.json && r.json.code === 'store_owed'); }, 20000); return r; };
  const madeW = await made('Work'), madeP = await made('Personal'), work = madeW.json && madeW.json.profile, pers = madeP.json && madeP.json.profile;
  if (!ok(!!work && !!pers, 'the two browser profiles are made', [madeW, madeP].map((r) => `${r.status} ${JSON.stringify(r.json).slice(0, 300)}`))) return;
  fs.writeFileSync(path.join(AB_STATE, 'ports.json'), JSON.stringify({ ['vs-' + work.id]: upA.port, ['vs-' + pers.id]: upB.port }));
  // two live chat sessions through the real ws create (the fake claude's stdout is parsed)
  const wsMain = new WebSocket(`ws://127.0.0.1:${PORT}/ws`);
  const msgs = []; wsMain.on('message', (d) => { try { msgs.push(JSON.parse(d)); } catch { } });
  await new Promise((r, e) => { wsMain.on('open', r); wsMain.on('error', e); });
  wsMain.send(JSON.stringify({ type: 'create', backend: 'claude', mode: 'chat', cwd: ROOT, cols: 80, rows: 24, reqId: 'r1', name: 'bind-one' }));
  await until(() => msgs.some((m) => m.type === 'created' && m.reqId === 'r1'), 15000);
  const created = msgs.find((m) => m.type === 'created' && m.reqId === 'r1');
  if (!ok(gateOf(created) && verdictOf(created.sessionId), 'a chat session was created', journal.slice(-600))) return;
  const sessionId = created.sessionId;
  wsMain.send(JSON.stringify({ type: 'create', backend: 'claude', mode: 'chat', cwd: ROOT, cols: 80, rows: 24, reqId: 'r2', name: 'bind-two' }));
  await until(() => msgs.some((m) => m.type === 'created' && m.reqId === 'r2'), 15000);
  const created2 = msgs.find((m) => m.type === 'created' && m.reqId === 'r2');
  ok(gateOf(created2) && verdictOf(created2.sessionId), 'a second chat session was created');
  const session2 = created2 ? created2.sessionId : null;
  await sleep(1500);

  // ── headless chrome, page A (the desktop) ──
  // 主开发 r13965 (the train's hosted first try of 12-12: «chrome exposed a CDP page target» red after 44.5 s, its detail the
  // browser's FIRST 800 characters — dbus lines only, so its cause could not be read): the browser starts through THE DOOR
  // (scripts/cdp-page-target.mjs) — its launcher keeps the END of the browser's output (its last 4000 characters), its waiter is
  // handed the child (an exit ends the wait at once; a miss says what the endpoint last answered, and the browser's exit, signal or
  // /proc state) — and the red's detail holds the browser's first lines AND its last, every address but the loopback masked
  const chromeHead = [];
  const maskAddr = (t) => String(t).replace(/\b(?!127\.0\.0\.1\b)(?:\d{1,3}\.){3}\d{1,3}\b/g, '«an address»').replace(/\b(?:[0-9a-f]{1,4}:){3,7}[0-9a-f]{1,4}\b/gi, '«an address»');
  // CONTROL (主开发 r13965): the door keeps the END of a browser's output — a stand-in writes 60 numbered lines to its stderr and
  // exits; the kept tail holds its last line, where the release's keep (the first 800 characters) never reached its last ten
  const stand = launchChrome(process.execPath, ['-e', "for (let i = 1; i <= 60; i++) process.stderr.write('stand-in line ' + i + ' ' + 'x'.repeat(40) + '\\n')"], { env: oneScrub(), stdio: ['ignore', 'ignore', 'pipe'] });
  const standHead = []; stand.stderr.on('data', (d) => { if (standHead.length < 40) standHead.push(d.toString()); });
  await new Promise((r) => stand.on('close', r));
  const keptLast = stand.lastLines(2), oldReach = Math.max(0, ...[...standHead.join('').slice(0, 800).matchAll(/stand-in line (\d+) /g)].map((m) => Number(m[1])));
  ok(keptLast.some((l) => l.startsWith('stand-in line 60 ')) && oldReach < 51, `CONTROL: the door keeps the END of a browser's output — of a stand-in's 60 lines the kept tail ends at line ${(/stand-in line (\d+)/.exec(keptLast[keptLast.length - 1] || '') || [])[1]}, the release's first 800 characters reach line ${oldReach}`, { keptLast, oldReach });
  const chrome = launchChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', `--user-data-dir=${path.join(ROOT, 'chrome')}`, '--window-size=1280,900', 'about:blank'], { env: oneScrub(path.join(ROOT, 'chrome-home')), stdio: ['ignore', 'ignore', 'pipe'] });
  procs.add(chrome);
  chrome.stderr.on('data', (d) => { if (chromeHead.length < 40) chromeHead.push(d.toString()); });
  const target = await waitPageTarget(CDP, { child: chrome, polls: 120, everyMs: 250, askMs: 5000 });
  const chromeState = () => (chrome.exitCode !== null || chrome.signalCode ? `EXITED (code ${chrome.exitCode}, signal ${chrome.signalCode})` : 'still running');
  if (!ok(!!target, 'chrome exposed a CDP page target', { seen: waitPageTarget.lastSeen, chrome: chromeState(), head: maskAddr(chromeHead.join('').slice(0, 400)), last: chrome.lastLines(12).map(maskAddr) })) return;
  // r8962: the browser's state, said with every ask that ends unanswered (exited by code / signal, or still running, and its last words —
  // the END of its output, the door's kept tail)
  const who = () => { const last = chrome.lastLines(4).map(maskAddr).join(' ⏎ '); return `chrome ${chromeState()}${last ? ` — its last words: ${last.slice(-300)}` : ''}`; };
  /** A CDP client for a page target — bounded (cdpClient, ⓪). */
  const client = async (wsUrl, label = 'a page') => { const X = await cdpClient(wsUrl, { label, who }); await X.send('Page.enable'); await X.send('Runtime.enable'); return X; };
  const A = await client(target.webSocketDebuggerUrl, 'the desktop page');
  await A.send('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); // §47: the first-run wizard would cover the chrome on an empty runner
  await A.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await A.send('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
  const bootOk = async (X) => { for (let i = 0; i < 120; i++) { try { if (await X.evaluate('(async () => { if (!window.app || !window.app.ready) return false; return await Promise.race([window.app.ready.then(() => true), new Promise((r) => setTimeout(() => r(false), 100))]); })()')) return true; } catch { } await sleep(250); } return false; };
  if (!ok(verdictOf(await bootOk(A)), 'the app booted in headless chrome (desktop, 1280×900)')) return;
  // THE RUNNER, LOCALLY (2.369.155): VS_CPU_THROTTLE=8 slows page A's main thread the way a loaded 4-vCPU Actions
  // runner does (two heavy lanes, each a server + chrome) — at 8 the pre-fix ③ reproduced the mirror's (18, 20) exactly
  const THROTTLE = Number(process.env.VS_CPU_THROTTLE) || 0;
  if (THROTTLE > 1) { await A.send('Emulation.setCPUThrottlingRate', { rate: THROTTLE }); console.log(`  (page A's CPU throttled ×${THROTTLE} — VS_CPU_THROTTLE)`); }
  await A.evaluate('window.app.refreshBrowserProfiles()');
  /** GEOMETRY SETTLE (2.369.155, the mirror's standing red): a CSS change that resizes the workspace (② puts the
   *  body zoom back) reaches the windows ASYNCHRONOUSLY — the workspace ResizeObserver fires after the next layout and
   *  `_scheduleReflowWindows` applies every gridBounds-tracked window one animation frame later. A leg that probes
   *  geometry and then presses on it must wait for that reflow, or the press lands wherever the window WAS: on a
   *  loaded runner the reflow landed between ③'s probe and its press, moved the title bar 20 px down from under the
   *  pointer (the press hit empty workspace — no drag at all) and the host "moved by (18, 20)" = the reflow itself.
   *  Each sample is taken after two frames + a task (past the ResizeObserver's own reflow frame); settled = the
   *  host rect unchanged across three consecutive samples with no reflow pending. */
  const settledGeometry = async (X, budgetMs = 8000) => {
    const t0 = Date.now(); let prev = null, same = 0, n = 0, last = null;
    while (Date.now() - t0 < budgetMs) {
      last = await X.evaluate(`new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => { const wm = window.app.wm; const c = [...wm.windows.values()].find((w) => w.type === 'chat'); const host = c && c._tabChain ? wm.windows.get(c._tabChain.tabs[0]) : c; const r = host.element.getBoundingClientRect(); res({ rect: [r.left, r.top, r.width, r.height].map((v) => Math.round(v * 4) / 4).join(','), pending: !!wm._reflowScheduled, workspace: wm.workspace.offsetWidth + 'x' + wm.workspace.offsetHeight }); }, 0))))`);
      n++;
      if (!last.pending && prev && last.rect === prev.rect) { if (++same >= 2) return { ok: true, samples: n, ms: Date.now() - t0, ...last }; } else same = 0;
      prev = last;
    }
    return { ok: false, samples: n, ms: Date.now() - t0, ...last };
  };
  const ev = (X, js) => X.evaluate(`(() => { const app = window.app, wm = app.wm; const byType = (t) => [...wm.windows.values()].filter((w) => w.type === t); const live = () => byType('browser-live')[0] || null; const chat = () => byType('chat')[0] || null; const rect = (el) => { const r = el.getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height, right: r.right, bottom: r.bottom }; }; const disp = (el) => getComputedStyle(el).display; ${js} })()`);

  // ── ① auto-bind: the chat window is open, the session attaches a profile ──
  console.log('— ① auto-bind: the live view is BORN inside the chat window\'s chain');
  await A.evaluate(`window.app.attachSession(${JSON.stringify(sessionId)}, 'bind-one', ${JSON.stringify(ROOT)}, { mode: 'chat', backend: 'claude' })`);
  const chatUp = await until(() => ev(A, `const c = chat(); return !!(c && app.sessions.get(c.id) && app.sessions.get(c.id).sessionId === ${JSON.stringify(sessionId)});`), 15000);
  if (!ok(verdictOf(chatUp), 'the chat window is open and attached (app.sessions names its session)')) return;
  const chatId = await ev(A, 'return chat().id;');
  let att = await j('POST', '/api/browser/attach', { sessionId, profile: 'Work' });
  ok(att.status === 200 && verdictOf(att.json.lease), 'the session attached Work (a NEW lease in the digest)', JSON.stringify(att.json).slice(0, 200));
  const bound = await until(() => ev(A, `const l = live(); return !!(l && l._tabChain && l._tabChain.layout === 'split');`), 15000);
  ok(verdictOf(bound), 'a browser-live window appeared in the chat\'s chain with layout split (auto-bind, default ON)');
  let liveId = await ev(A, 'const l = live(); return l ? l.id : null;');
  ok(liveId === 'win-blive-' + sessionId, `the live window carries the deterministic syncId (${liveId})`);
  const s1 = await ev(A, `const l = live(), c = chat(); const ch = c._tabChain; const host = wm.windows.get(ch.tabs[0]); return { sameChain: l._tabChain === ch, host: ch.tabs[0], pair: ch.split.pair, ratio: ch.split.ratio, active: ch.tabs[ch.active], liveDisplay: disp(l.element), hostGrid: host.element.classList.contains('tab-split'), hostDisp: disp(host.element), visibleWindows: [...wm.windows.values()].filter((w) => disp(w.element) !== 'none').length, chatRect: rect(c.content), liveRect: rect(l.content), hostRect: rect(host.element), divider: !!host.element.querySelector(':scope > .tab-split-divider'), chatHidden: c.content.classList.contains('tab-hidden'), liveHidden: l.content.classList.contains('tab-hidden') };`);
  ok(gateOf(s1.sameChain) && s1.host === chatId && s1.pair[0] === chatId && s1.pair[1] === liveId && s1.active === chatId, 'ONE chain: the chat is the host + the anchor, the pair is [chat, live], and the person\'s chat keeps the focus (an agent\'s auto-bind PLACES the live pane, never focuses it — lane agent-window-no-steal)', JSON.stringify(s1).slice(0, 300));
  ok(s1.liveDisplay === 'none' && gateOf(s1.hostGrid) && s1.hostDisp === 'grid' && s1.visibleWindows === 1 && verdictOf(s1.divider), 'ONE visible window: the guest element is hidden, the host renders as the split grid with a divider');
  const sideBySide = s1.chatRect.width > 100 && s1.liveRect.width > 100 && Math.abs(s1.chatRect.top - s1.liveRect.top) < 2 && s1.chatRect.right <= s1.liveRect.left + 1 && s1.liveRect.left - s1.chatRect.right <= 8 && Math.abs((s1.chatRect.width + s1.liveRect.width) - s1.hostRect.width) < 12;
  ok(gateOf(sideBySide) && !s1.chatHidden && !s1.liveHidden, `two panes side by side inside the host: chat ${Math.round(s1.chatRect.width)}px | live ${Math.round(s1.liveRect.width)}px of ${Math.round(s1.hostRect.width)}px, same top, no overlap`, JSON.stringify([s1.chatRect, s1.liveRect, s1.hostRect]));
  ok(Math.abs(s1.ratio - 0.5) < 0.001 && Math.abs(s1.chatRect.width - s1.liveRect.width) < 10, 'the default ratio is 0.5 and the panes measure equal');
  const drawn = await until(() => ev(A, 'const l = live(); return !!(l && l._browserLive && l._browserLive.state().frames >= 1 && l._browserLive.img().naturalWidth === 1280);'), 15000);
  ok(verdictOf(drawn), 'frames are DRAWN in the bound pane (the fake upstream through the bridge)');
  // the ownership badge on the browser TAB, in the session's own colour
  const wantColor = C.ownerColor(sessionId);
  // Chrome serializes an hsl() background as rgb(): compare COMPUTED colours (a probe element painted with the expected colour)
  const badge = await ev(A, `const c = chat(); const host = wm.windows.get(c._tabChain.tabs[0]); const tab = host.titleBar.querySelector('.tab-item[data-win-id="' + live().id + '"]'); const b = tab && tab.querySelector('.win-owner-badge'); const dots = b ? [...b.querySelectorAll('.win-owner-dot')].map((d) => getComputedStyle(d).backgroundColor) : []; const p = document.createElement('i'); p.style.background = ${JSON.stringify(wantColor)}; document.body.appendChild(p); const want = getComputedStyle(p).backgroundColor; p.remove(); const row = (app.sidebar._allSessions || []).find((x) => x.webuiId === ${JSON.stringify(sessionId)}); return { tab: !!tab, member: !!(tab && tab.classList.contains('split-member')), dots, want, title: b ? b.title : '', owners: live()._browserLive.state().owners, rowName: row ? (row.webuiName || row.name || '') : '' };`);
  ok(gateOf(badge.tab) && gateOf(badge.member) && badge.dots.length === 1 && badge.dots[0] === badge.want && badge.owners.length === 1 && badge.owners[0].sessionId === sessionId, `the browser tab carries the OWNERSHIP badge in the session's own colour (${wantColor} = ${badge.want}) and is marked a split member`, JSON.stringify(badge));
  ok(gateOf(badge.rowName) && badge.title === badge.rowName, `the badge names the owner by the sidebar row's own name (${JSON.stringify(badge.title)})`);
  // the bar's Unbind / Snap beside round trip
  const ub = await ev(A, `const l = live(); const btn = l._browserLive.el().querySelector('.browser-live-bind'); const before = btn.getAttribute('aria-label'); btn.click(); const ch = l._tabChain; return { before, after: btn.getAttribute('aria-label'), layout: ch.layout, tabs: ch.tabs.length, split: 'split' in ch, hostGrid: wm.windows.get(ch.tabs[0]).element.classList.contains('tab-split'), divider: !!wm.windows.get(ch.tabs[0]).element.querySelector(':scope > .tab-split-divider'), chatHidden: chat().content.classList.contains('tab-hidden'), liveHidden: l.content.classList.contains('tab-hidden') };`);
  ok(ub.before === 'Unbind' && ub.layout === 'tabs' && ub.tabs === 2 && !ub.split && !ub.hostGrid && !ub.divider && gateOf(ub.chatHidden) && !ub.liveHidden && verdictOf(/Snap beside/.test(ub.after)), 'Unbind ⇒ back to tabs in the SAME chain (two tabs; the PERSON\'s Unbind is a person\'s action, so the live view comes to the FRONT — int254 R1; an agent\'s bind still never takes the focus, lane agent-window-no-steal; no grid, no divider); the button now offers "Snap beside" (its accessible name — the button is icon-only since lane I: the label carries the session name)', JSON.stringify(ub));
  const rb = await ev(A, `const l = live(); l._browserLive.el().querySelector('.browser-live-bind').click(); const ch = l._tabChain; return { layout: ch.layout, pair: ch.split && ch.split.pair, text: l._browserLive.el().querySelector('.browser-live-bind').getAttribute('aria-label'), titleBtn: !!l.titleBar.querySelector('.win-bind') };`);
  ok(rb.layout === 'split' && gateOf(rb.pair) && rb.pair[0] === chatId && rb.pair[1] === liveId && rb.text === 'Unbind' && verdictOf(rb.titleBtn), 'Snap beside ⇒ split again [chat, live]; the title bar carries its own bind button', JSON.stringify(rb));

  // ── ② the divider under a NON-1 UI scale ──
  console.log('— ② the divider drag under body zoom 1.25 lands where the pointer is');
  {
    await ev(A, "document.documentElement.style.setProperty('--ui-scale', '1.25'); document.body.style.zoom = '1.25'; return true;");
    await sleep(100);
    const g = await ev(A, `const host = wm.windows.get(chat()._tabChain.tabs[0]); const d = host.element.querySelector(':scope > .tab-split-divider'); return { d: rect(d), h: rect(host.element) };`);
    const x0 = g.d.left + g.d.width / 2, y0 = g.d.top + g.d.height / 2;
    const xTarget = g.h.left + 0.3 * g.h.width;
    await A.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x0, y: y0 });
    await A.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: x0, y: y0, button: 'left', clickCount: 1 });
    for (let i = 1; i <= 6; i++) { await A.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x0 + (xTarget - x0) * (i / 6), y: y0, button: 'left' }); await sleep(30); }
    await A.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: xTarget, y: y0, button: 'left', clickCount: 1 });
    await sleep(150);
    const after = await ev(A, `const c = chat(); const host = wm.windows.get(c._tabChain.tabs[0]); const d = host.element.querySelector(':scope > .tab-split-divider'); return { ratio: c._tabChain.split.ratio, d: rect(d), h: rect(host.element), chatW: rect(c.content).width, liveW: rect(live().content).width, resizing: host.element.classList.contains('split-resizing') };`);
    const centre = after.d.left + after.d.width / 2;
    ok(Math.abs(after.ratio - 0.3) < 0.02, `the ratio landed at ${after.ratio.toFixed(3)} (pointer at 30 % of the host)`);
    ok(Math.abs(centre - xTarget) <= 4, `the divider's centre (${centre.toFixed(1)} viewport px) is within 4 px of the pointer (${xTarget.toFixed(1)}) under zoom 1.25`);
    ok(after.chatW < after.liveW && Math.abs(after.chatW / (after.chatW + after.liveW) - 0.3) < 0.03 && !after.resizing, `the panes follow: chat ${Math.round(after.chatW)} | live ${Math.round(after.liveW)}; the drag's controller released`);
    // persisted through captureState (the autosave path) — the ratio rides the chain record
    const cap = await ev(A, `const st = app.layoutManager.captureState(); const w = st.windows.find((x) => x.winId === chat().id); return w && w.tabChain;`);
    ok(gateOf(cap) && cap.layout === 'split' && gateOf(cap.split) && Math.abs(cap.split.ratio - 0.3) < 0.02 && cap.split.pair[0] === chatId, 'captureState carries layout: split + the pair + the dragged ratio', JSON.stringify(cap));
    const dbl = await ev(A, `const host = wm.windows.get(chat()._tabChain.tabs[0]); const d = host.element.querySelector(':scope > .tab-split-divider'); d.dispatchEvent(new MouseEvent('dblclick', { bubbles: true })); return chat()._tabChain.split.ratio;`);
    ok(dbl === 0.5, 'double-clicking the divider evens the panes out (ratio 0.5)');
    const g0 = await ev(A, `const r = rect(wm.windows.get(chat()._tabChain.tabs[0]).element); return [r.left, r.top, r.width, r.height].map(Math.round).join(',');`);
    await ev(A, "document.body.style.zoom = ''; document.documentElement.style.removeProperty('--ui-scale'); return true;");
    // the reset resizes the workspace; the captureState above recorded gridBounds UNDER the zoom, so the reflow
    // rescales the host — ③ probes and presses on geometry, so it starts only once that reflow has landed
    const st = await settledGeometry(A);
    ok(verdictOf(st.ok), `the zoom reset SETTLED before ③ (workspace ${st.workspace}; host ${g0} → ${st.rect} after the ResizeObserver's reflow; ${st.samples} samples, ${st.ms} ms)`, JSON.stringify(st));
  }

  // ── ③ move / minimise / desktop switch keep them together ──
  console.log('— ③ move, minimise / restore and a desktop switch keep the two panes together');
  {
    const before = await ev(A, `const c = chat(); const host = wm.windows.get(c._tabChain.tabs[0]); const tb = host.titleBar; const r = rect(tb); const tabs = [...tb.querySelectorAll('.tab-item')]; const last = tabs[tabs.length - 1]; const lr = rect(last); const probe = document.elementFromPoint(lr.right + 30, r.top + r.height / 2); return { tb: r, lastTab: lr, probeIsTab: !!(probe && probe.closest('.tab-item')), probeInBar: !!(probe && probe.closest('.window-titlebar') === tb), chat: rect(c.content), live: rect(live().content), h: rect(host.element) };`);
    // a REAL title-bar drag (Alt held ⇒ no snap) on the EMPTY tab-bar area past the last tab — a press ON a tab is the
    // tab drag-out (the designed "drag either pane out"), which is a different path — landing on empty workspace
    ok(gateOf(before.probeInBar) && !before.probeIsTab, 'the press point is on the title bar, outside every tab (a tab press would be the drag-out path)');
    const sx = before.lastTab.right + 30, sy = before.tb.top + before.tb.height / 2;
    // WHERE THE PRESS LANDED, recorded by the page (capture phase, before any handler): a drag that "did not move"
    // is first a press that never reached the title bar — say so by name instead of printing a small delta
    await ev(A, `const host = wm.windows.get(chat()._tabChain.tabs[0]); window.__press = null; document.addEventListener('mousedown', (e) => { const t = e.target; const r = rect(host.element); window.__press = { x: e.clientX, y: e.clientY, onBar: !!(t && t.closest && t.closest('.window-titlebar') === host.titleBar), onTab: !!(t && t.closest && t.closest('.tab-item')), target: t ? (t.tagName.toLowerCase() + (typeof t.className === 'string' && t.className ? '.' + t.className.split(/\\s+/).slice(0, 2).join('.') : '')) : null, host: [r.left, r.top, r.width, r.height].map(Math.round).join(',') }; }, { capture: true, once: true }); return true;`);
    await A.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: sx, y: sy });
    await A.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: sx, y: sy, button: 'left', clickCount: 1 });
    for (let i = 1; i <= 8; i++) { await A.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: sx + 15 * i, y: sy + 8 * i, button: 'left' }); await sleep(25); }
    await A.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: sx + 120, y: sy + 64, button: 'left', clickCount: 1 });
    await sleep(450);
    const moved = await ev(A, `const c = chat(); const host = wm.windows.get(c._tabChain.tabs[0]); return { chat: rect(c.content), live: rect(live().content), h: rect(host.element), layout: c._tabChain.layout, sameChain: live()._tabChain === c._tabChain, snapped: !!host._isSnapped, maximized: !!host.isMaximized, grid: !!wm.grid, styleW: host.element.style.width, styleH: host.element.style.height, gridBounds: host.gridBounds, snapSetting: app.settings.get('layout.enableDragSnap') };`);
    const dx = moved.h.left - before.h.left, dy = moved.h.top - before.h.top;
    const press = await ev(A, 'return window.__press;');
    ok(gateOf(press) && gateOf(press.onBar) && !press.onTab, `the press reached the host's title bar outside every tab (${press ? press.target + ' at ' + press.x + ',' + press.y + ', host ' + press.host : 'no mousedown seen'})`, JSON.stringify({ press, hostBefore: before.h }));
    ok(dx > 60 && dy > 30, `a real title-bar drag moved the host by (${Math.round(dx)}, ${Math.round(dy)})`, JSON.stringify({ press, hBefore: before.h, hAfter: moved.h }));
    // one window: the panes are INSIDE the host wherever it went (a workspace reflow may rescale a gridBounds-tracked window — both panes with it)
    const inside = Math.abs(moved.chat.left - moved.h.left) <= 2 && Math.abs(moved.live.right - moved.h.right) <= 2 && Math.abs(moved.chat.top - moved.live.top) < 2 && moved.chat.width > 100 && moved.live.width > 100 && Math.abs(moved.chat.width - moved.live.width) < 10;
    ok(gateOf(inside) && moved.layout === 'split' && gateOf(moved.sameChain) && !moved.snapped && !moved.maximized, 'both panes travelled with the host — side by side inside it, equal at 0.5, the split intact, no snap (no drop-zone code exists — split UX R1: a drag never splits)', JSON.stringify({ dx, dy, hBefore: before.h, hAfter: moved.h, chatAfter: moved.chat, liveAfter: moved.live, snapped: moved.snapped, maximized: moved.maximized, grid: moved.grid, gridBounds: moved.gridBounds }));
    const min = await ev(A, `wm.minimize(live().id); const c = chat(); const host = wm.windows.get(c._tabChain.tabs[0]); return { hostMin: host.isMinimized, hostDisp: disp(host.element), layout: c._tabChain.layout };`);
    ok(gateOf(min.hostMin) && min.hostDisp === 'none' && min.layout === 'split', 'minimising the browser pane minimises the ONE window (both panes gone), the split kept');
    const res = await ev(A, `wm.restore(live().id); const c = chat(); const host = wm.windows.get(c._tabChain.tabs[0]); return { hostMin: host.isMinimized, hostDisp: disp(host.element), grid: host.element.classList.contains('tab-split'), chatW: rect(c.content).width, liveW: rect(live().content).width };`);
    ok(!res.hostMin && res.hostDisp === 'grid' && gateOf(res.grid) && res.chatW > 100 && res.liveW > 100, 'restore brings both panes back side by side');
    const homeId = await ev(A, 'return app.desktopManager ? app.desktopManager.activeDesktopId : null;');
    const twoId = await ev(A, `const dm = app.desktopManager; if (!dm) return null; const d = dm.createDesktop('two'); return d && (d.id || d);`);
    if (!homeId || !twoId) skip('no desktop manager on this client — the desktop-switch leg');
    else {
      const settled = (X, target, wantHidden) => until(() => X.evaluate(`(() => { const dm = window.app.desktopManager, wm = window.app.wm; const c = [...wm.windows.values()].find((w) => w.type === 'chat'); const host = c && c._tabChain && wm.windows.get(c._tabChain.tabs[0]); return dm.activeDesktopId === ${JSON.stringify(target)} && !dm._restoring && !!host && !!host._hiddenByDesktop === ${wantHidden}; })()`), 8000, 100);
      await A.evaluate(`window.app.desktopManager.switchTo(${JSON.stringify(twoId)})`);
      ok(verdictOf(await settled(A, twoId, true)), 'the switch to the other desktop settled (active, not restoring, the host hidden by the desktop)');
      const away = await A.evaluate(`(async () => { const dm = window.app.desktopManager; const wm = window.app.wm; const c = [...wm.windows.values()].find((w) => w.type === 'chat'); const l = [...wm.windows.values()].find((w) => w.type === 'browser-live'); const host = c && wm.windows.get(c._tabChain.tabs[0]); const disp = (el) => getComputedStyle(el).display; return { active: dm.activeDesktopId, chatThere: !!c, liveThere: !!l, hostHidden: host ? (host._hiddenByDesktop || disp(host.element) === 'none' || getComputedStyle(host.element).visibility === 'hidden') : null, liveHidden: l ? (l._hiddenByDesktop || disp(l.element) === 'none') : null, sameDesk: c && l ? c._desktopId === l._desktopId : null, desk: c && c._desktopId }; })()`);
      ok(away.active === twoId && gateOf(away.chatThere) && gateOf(away.liveThere) && gateOf(away.hostHidden) && gateOf(away.liveHidden) && gateOf(away.sameDesk) && away.desk === homeId, 'switching to another desktop hides the ONE window (both panes), and both members carry the same (home) desktop', JSON.stringify(away));
      await A.evaluate(`window.app.desktopManager.switchTo(${JSON.stringify(homeId)})`);
      ok(verdictOf(await settled(A, homeId, false)), 'the switch back to the home desktop settled (active, not restoring, the host shown again)');
      const back = await A.evaluate(`(async () => { const dm = window.app.desktopManager; const wm = window.app.wm; const c = [...wm.windows.values()].find((w) => w.type === 'chat'); const l = [...wm.windows.values()].find((w) => w.type === 'browser-live'); const host = wm.windows.get(c._tabChain.tabs[0]); const rect = (el) => { const r = el.getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height }; }; return { active: dm.activeDesktopId, hidden: !!host._hiddenByDesktop, vis: getComputedStyle(host.element).visibility, layout: c._tabChain.layout, sameChain: l._tabChain === c._tabChain, grid: host.element.classList.contains('tab-split'), chat: rect(c.content), live: rect(l.content), hostDisp: getComputedStyle(host.element).display }; })()`);
      ok(back.active === homeId && !back.hidden && back.vis === 'visible' && back.layout === 'split' && gateOf(back.sameChain) && gateOf(back.grid) && back.hostDisp === 'grid' && back.chat.width > 100 && back.live.width > 100 && Math.abs(back.chat.top - back.live.top) < 2, 'switching back to the home desktop shows both panes side by side again (visible, not hidden by a desktop), still one split chain', JSON.stringify(back));
    }
  }

  // ── ④ the collapse that moves nothing; the three-tab case ──
  console.log('— ④ closing the browser pane collapses to tabs without moving the chat window; the three-tab chain');
  {
    await ev(A, `window.__opens = []; const orig = wm.createWindow.bind(wm); wm.createWindow = (o) => { if (o && o.type === 'browser-live') window.__opens.push({ syncId: o.syncId || null, intoChain: o.intoChain || null, at: Date.now(), stack: String(new Error().stack).split('\\n').slice(1, 7).join(' | ') }); return orig(o); }; return true;`);
    const before = await ev(A, `const c = chat(); return { h: rect(wm.windows.get(c._tabChain.tabs[0]).element), zi: wm.windows.get(c._tabChain.tabs[0]).element.style.zIndex };`);
    const closed = await ev(A, `wm.closeWindow(live().id); const c = chat(); return { live: !!live(), chain: c._tabChain, grid: c.element.classList.contains('tab-split'), divider: !!c.element.querySelector(':scope > .tab-split-divider'), h: rect(c.element), disp: disp(c.element), contentDisp: disp(c.content), tabBar: !!c.titleBar.querySelector('.tab-bar-tabs'), paneMarks: c.content.classList.contains('tab-split-pane') };`);
    ok(!closed.live && closed.chain === null && !closed.grid && !closed.divider && !closed.tabBar && !closed.paneMarks && closed.disp === 'flex' && closed.contentDisp === 'flex', 'closing the browser pane leaves the chat a free window (no chain, no grid, no divider, no marks; flex again)', JSON.stringify(closed).slice(0, 300));
    ok(Math.abs(closed.h.left - before.h.left) < 1 && Math.abs(closed.h.top - before.h.top) < 1 && Math.abs(closed.h.width - before.h.width) < 1 && Math.abs(closed.h.height - before.h.height) < 1, `…and the chat window did NOT move (${Math.round(before.h.left)},${Math.round(before.h.top)} ${Math.round(before.h.width)}×${Math.round(before.h.height)} before and after)`);
    // the three-tab chain: chat (host) + live (bound) + a third window
    await A.evaluate(`window.app.openBrowserLive({ sessionId: ${JSON.stringify(sessionId)}, profileId: ${JSON.stringify(work.id)}, intoChain: { hostId: ${JSON.stringify(chatId)}, split: true, side: 'right' } })`);
    const rebound = await until(() => ev(A, "const l = live(); return !!(l && l._tabChain && l._tabChain.layout === 'split');"), 5000);
    ok(verdictOf(rebound), 'openBrowserLive({intoChain}) re-binds a live view straight into the chat\'s chain');
    await sleep(1500);
    const opens = await ev(A, `return { opens: window.__opens, lives: byType('browser-live').map((w) => w.id) };`);
    ok(opens.lives.length === 1 && opens.opens.length === 1, 'exactly ONE browser-live window exists after the close + re-open (no unasked re-creation)', JSON.stringify(opens));
    liveId = await ev(A, 'return live().id;'); // a fresh window, a fresh id
    const third = await ev(A, `const w = app.openBrowser('about:blank'); const c = chat(); wm.addToTabChain(c._tabChain, w); const ch = c._tabChain; return { id: w.id, tabs: ch.tabs.length, pair: ch.split && ch.split.pair, active: ch.tabs[ch.active], layout: ch.layout, chatShown: !c.content.classList.contains('tab-hidden'), liveShown: !live().content.classList.contains('tab-hidden'), thirdShown: !w.content.classList.contains('tab-hidden') };`);
    ok(third.tabs === 3 && third.layout === 'split' && third.pair[0] === chatId && third.pair[1] === third.id && third.active === third.id && gateOf(third.chatShown) && gateOf(third.thirdShown) && !third.liveShown, 'a THIRD tab dropped in joins the RIGHT side and is shown there (split tabs v2 — D19 (a) retired, the same outcome here) — the chat stays put, the split is [chat, third], the live view waits in the right half', JSON.stringify(third));
    const backToLive = await ev(A, `const c = chat(); const ch = c._tabChain; wm.switchTab(ch, ch.tabs.indexOf(live().id)); return { pair: ch.split.pair, active: ch.tabs[ch.active], liveShown: !live().content.classList.contains('tab-hidden') };`);
    ok(backToLive.pair[1] === liveId && backToLive.active === liveId && verdictOf(backToLive.liveShown), 'clicking the live tab swaps it back into the pane', JSON.stringify(backToLive));
    // close the CHAT — the host — of the three-tab split chain
    const promoted = await ev(A, `const c = chat(); const ch = c._tabChain; const survivors = ch.tabs.filter((id) => id !== c.id); wm.closeWindow(c.id); const l = live(); const chainNow = l._tabChain; const host = chainNow && wm.windows.get(chainNow.tabs[0]); return { chatGone: !chat(), chain: chainNow ? { tabs: chainNow.tabs, layout: chainNow.layout, hasSplit: 'split' in chainNow } : null, survivors, hostGrid: host ? host.element.classList.contains('tab-split') : null, divider: host ? !!host.element.querySelector(':scope > .tab-split-divider') : null, hostDisp: host ? disp(host.element) : null, dangling: chainNow && chainNow.split ? chainNow.split.pair.some((id) => !chainNow.tabs.includes(id)) : false };`);
    ok(gateOf(promoted.chatGone) && gateOf(promoted.chain) && promoted.chain.layout === 'tabs' && !promoted.chain.hasSplit && promoted.chain.tabs.length === 2 && promoted.chain.tabs.join() === promoted.survivors.join() && !promoted.dangling, 'closing the CHAT (the host) of a three-tab split chain ⇒ host promotion, layout tabs, NO dangling id, the other two stay grouped', JSON.stringify(promoted));
    ok(promoted.hostGrid === false && promoted.divider === false && promoted.hostDisp === 'flex', 'the promoted host carries no split marks (no grid, no divider)');
    ok(verdictOf(await ev(A, `return app.sessions.size >= 0 && !!live();`)), 'the live window survived as an ordinary tab');
    // put the desktop back for ⑤: the chat window again, bound
    await A.evaluate(`window.app.attachSession(${JSON.stringify(sessionId)}, 'bind-one', ${JSON.stringify(ROOT)}, { mode: 'chat', backend: 'claude' })`);
    await until(() => ev(A, `const c = chat(); return !!(c && app.sessions.get(c.id));`), 15000);
    await ev(A, `const l = live(); if (l._tabChain) wm._detachFromChain(l._tabChain, l.id); wm.bindSplit(chat(), l, { side: 'right' }); return true;`);
    ok(verdictOf(await ev(A, "const c = chat(); return c._tabChain && c._tabChain.layout === 'split' && c._tabChain.split.pair[1] === live().id;")), 'the chat is back, the live view bound beside it (wm.bindSplit)');
  }

  // ── ⑤ persistence + the phone ──
  console.log('— ⑤ layouts.json carries the split; a PHONE renders tabs and never flattens it');
  const layoutsPath = path.join(wt, 'data', 'layouts.json');
  // a client's save lands in desktops[<its active desktop>].autoSave (ws-handler's layout-sync case); the top-level slot is the legacy one
  const deskId = await ev(A, 'return app.desktopManager ? app.desktopManager.activeDesktopId : null;');
  const chainFromDisk = () => { try { const d = JSON.parse(fs.readFileSync(layoutsPath, 'utf8')); const st = (deskId && d.desktops && d.desktops[deskId] && d.desktops[deskId].autoSave) || d.autoSave; const w = ((st && st.windows) || []).find((x) => x.tabChain && !x.isTabGuest); return w ? w.tabChain : null; } catch { } return null; };
  {
    const chatIdNow = await ev(A, 'return chat().id;');
    liveId = await ev(A, 'return live().id;');
    await ev(A, `const lm = app.layoutManager; lm._userDirty = true; lm._lastUserInputAt = Date.now(); lm._lastSentJson = null; return lm._doAutoSave();`);
    // wait for THIS save to land (an older split record from ①–③ is already on disk — the pair must name the current windows)
    const saved = await until(() => { const c = chainFromDisk(); return !!(c && c.layout === 'split' && c.split && c.split.pair[0] === chatIdNow && c.split.pair[1] === liveId); }, 8000);
    const disk = chainFromDisk();
    ok(gateOf(saved) && gateOf(disk) && disk.layout === 'split' && gateOf(disk.split) && disk.split.pair[0] === chatIdNow && disk.split.pair[1] === liveId && typeof disk.split.ratio === 'number', 'data/layouts.json carries the chain with layout: split, the pair and the ratio (through writeLayouts)', JSON.stringify(disk));
    // the phone: a second page, 390×844, iPhone UA, touch
    const created = await A.send('Target.createTarget', { url: 'about:blank' });
    let pt = null; for (let i = 0; i < 40 && !pt; i++) { try { pt = (await (await fetch(`http://127.0.0.1:${CDP}/json`, { signal: AbortSignal.timeout(5000) })).json()).find((t) => t.type === 'page' && t.id === created.result.targetId); } catch { } if (!pt) await sleep(150); }
    if (!ok(!!pt, 'a second page target for the phone')) return;
    const P = await client(pt.webSocketDebuggerUrl, 'the phone page');
    await P.send('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); // §47
    await P.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await P.send('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1', platform: 'iPhone' });
    await P.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await P.send('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
    if (!ok(verdictOf(await bootOk(P)), 'the app booted on the phone page (390×844)')) return;
    if (deskId) await P.evaluate(`(async () => { const dm = window.app.desktopManager; if (dm && dm.activeDesktopId !== ${JSON.stringify(deskId)}) await dm.switchTo(${JSON.stringify(deskId)}); return true; })()`);
    const phoneChain = await until(() => ev(P, "const c = chat(); return !!(c && c._tabChain && c._tabChain.layout === 'split' && live());"), 15000);
    ok(verdictOf(phoneChain), 'the phone restored the chain WITH the split in its model (layouts.json → restoreTabChain)');
    const ph = await ev(P, `const c = chat(); const l = live(); const ch = c._tabChain; const host = wm.windows.get(ch.tabs[0]); const shown = [c, l].filter((w) => disp(w.content) !== 'none').map((w) => w.id); const divider = host.element.querySelector(':scope > .tab-split-divider'); return { layout: ch.layout, pair: ch.split && ch.split.pair, shown, dividerDisp: divider ? disp(divider) : 'absent', hostDisp: disp(host.element), narrow: wm._mobileLayout(), isMobile: app.isMobile, hostW: rect(host.element).width, shownW: shown.length === 1 ? rect(wm.windows.get(shown[0]).content).width : null };`);
    ok(ph.layout === 'split' && gateOf(ph.pair) && ph.pair.length === 2 && gateOf(ph.isMobile) && verdictOf(ph.narrow), 'the phone\'s model says split (narrow layout, isMobile) — nothing flattened', JSON.stringify(ph));
    ok(ph.shown.length === 1 && ph.dividerDisp === 'none' && ph.hostDisp === 'flex' && ph.shownW !== null && Math.abs(ph.shownW - ph.hostW) < 4, `the phone DISPLAYS tabs only: one pane (${ph.shown[0] === liveId ? 'the live view' : 'the chat'}) at the full ${Math.round(ph.hostW)}px, the divider hidden`, JSON.stringify(ph));
    // a real tap somewhere neutral makes the phone "dirty", then it saves
    await P.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 200, y: 400 }] });
    await P.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await sleep(100);
    const dirty = await ev(P, 'return app.layoutManager._userDirty === true;');
    ok(verdictOf(dirty), 'a real tap set the phone\'s user-dirty gate (its save is a user-caused save)');
    const phoneDump = await ev(P, `const lm = app.layoutManager; const dm = app.desktopManager; const st = lm.captureState(); return { restoring: lm._restoring, dmRestoring: dm && dm._restoring, active: dm && dm.activeDesktopId, wanted: ${JSON.stringify(deskId)}, windows: st.windows.map((w) => ({ id: w.winId, type: w.type, tabChain: w.tabChain, guest: !!w.isTabGuest })), wm: [...wm.windows.values()].map((w) => ({ id: w.id, type: w.type, chain: w._tabChain ? { tabs: w._tabChain.tabs, layout: w._tabChain.layout } : null, hiddenByDesk: !!w._hiddenByDesktop, desk: w._desktopId })) };`);
    const savedPhone = await ev(P, `const lm = app.layoutManager; lm._lastSentJson = null; const st = lm.captureState(); const w = st.windows.find((x) => x.tabChain && !x.isTabGuest); return lm._doAutoSave().then(() => w && w.tabChain);`);
    ok(gateOf(savedPhone) && savedPhone.layout === 'split' && gateOf(savedPhone.split) && savedPhone.split.pair[1] === liveId, 'the phone\'s captureState carries the split VERBATIM (a client that cannot display a state still carries it)', JSON.stringify({ savedPhone, phoneDump }));
    await sleep(1200);
    const disk2 = chainFromDisk();
    ok(gateOf(disk2) && disk2.layout === 'split' && gateOf(disk2.split) && disk2.split.pair[1] === liveId, 'after the phone\'s save, data/layouts.json still says split with the same pair (never flattened)', JSON.stringify(disk2));
    const deskStill = await ev(A, "const c = chat(); return { layout: c._tabChain && c._tabChain.layout, grid: wm.windows.get(c._tabChain.tabs[0]).element.classList.contains('tab-split'), liveW: rect(live().content).width, chatW: rect(c.content).width };");
    ok(deskStill.layout === 'split' && gateOf(deskStill.grid) && deskStill.liveW > 100 && deskStill.chatW > 100, 'the DESKTOP client still shows the two panes after the phone\'s broadcast (the sync key matched, nothing was rebuilt)', JSON.stringify(deskStill));
    // NEGATIVE CONTROL for the sync key: a remote state with the SAME tabs but layout tabs is a different key ⇒ the desktop applies it (the pre-fix key would have ignored it)
    // 2.369.199 integration: the desktop's own bind is a HELD chain act for a minute (lane stage-blank r5 ⑦ `_heldChainActs`, lane
    // desktop-move r5 ② `_chainAt`) — a record arriving inside it never breaks the group BY DESIGN (test-window-binding-model ⑦
    // judges that); this control is about the sync key, so the act is made old first
    await A.evaluate(`(() => { const lm = window.app.layoutManager; lm._heldChainActs?.clear?.(); for (const w of window.app.wm.windows.values()) w._chainAt = 0; return true; })()`);
    const flipped = await A.evaluate(`(() => { const lm = window.app.layoutManager; const st = lm.captureState(); for (const w of st.windows) if (w.tabChain) { w.tabChain = { tabs: w.tabChain.tabs, active: w.tabChain.active, layout: 'tabs' }; } lm._applyRemoteState(st); const wm = window.app.wm; const c = [...wm.windows.values()].find((w) => w.type === 'chat'); if (!c || !c._tabChain) return { layout: null, why: 'no chain after apply', windows: [...wm.windows.values()].map((w) => ({ id: w.id, type: w.type, chain: !!w._tabChain })), sent: st.windows.map((w) => ({ id: w.winId, tabChain: w.tabChain, guest: !!w.isTabGuest })) }; return { layout: c._tabChain.layout, tabs: c._tabChain.tabs.length, grid: wm.windows.get(c._tabChain.tabs[0]).element.classList.contains('tab-split') }; })()`);
    ok(flipped.layout === 'tabs' && flipped.tabs === 2 && !flipped.grid, 'a remote state with the SAME tabs but layout tabs is applied (the key carries the layout — the pre-fix key read it as unchanged)', JSON.stringify(flipped));
    const reSplit = await A.evaluate(`(() => { const lm = window.app.layoutManager; const wm = window.app.wm; const c = [...wm.windows.values()].find((w) => w.type === 'chat'); const l = [...wm.windows.values()].find((w) => w.type === 'browser-live'); const st = lm.captureState(); for (const w of st.windows) if (w.tabChain) { w.tabChain = { tabs: w.tabChain.tabs, active: w.tabChain.active, layout: 'split', split: { pair: [c.id, l.id], ratio: 0.35, dir: 'row' } }; } lm._applyRemoteState(st); return { layout: c._tabChain && c._tabChain.layout, ratio: c._tabChain && c._tabChain.split && c._tabChain.split.ratio, grid: wm.windows.get(c._tabChain.tabs[0]).element.classList.contains('tab-split') }; })()`);
    ok(reSplit.layout === 'split' && Math.abs(reSplit.ratio - 0.35) < 0.001 && verdictOf(reSplit.grid), 'a remote tabs→split flip with a ratio is applied (0.35)', JSON.stringify(reSplit));
    const ratioOnly = await A.evaluate(`(() => { const lm = window.app.layoutManager; const wm = window.app.wm; const c = [...wm.windows.values()].find((w) => w.type === 'chat'); const chainBefore = c._tabChain; const st = lm.captureState(); for (const w of st.windows) if (w.tabChain && w.tabChain.split) w.tabChain.split.ratio = 0.6; lm._applyRemoteState(st); return { same: c._tabChain === chainBefore, ratio: c._tabChain.split.ratio, cols: wm.windows.get(c._tabChain.tabs[0]).element.style.gridTemplateColumns }; })()`);
    ok(gateOf(ratioOnly.same) && Math.abs(ratioOnly.ratio - 0.6) < 0.001 && verdictOf(/0\.6fr/.test(ratioOnly.cols)), 'a remote RATIO-only change is applied IN PLACE (the same chain object, the host columns updated, no rebuild)', JSON.stringify(ratioOnly));
    P.close();
  }

  // ── ⑥ a shared profile: two dots; two profiles: the strip's per-pane dots ──
  console.log('— ⑥ a profile shared by two sessions shows two owner dots; the strip carries per-pane dots');
  if (session2) {
    att = await j('POST', '/api/browser/attach', { sessionId: session2, profile: 'Work' });
    ok(att.status === 200 && verdictOf(att.json.lease), 'the second session attached Work (the profile is now shared)');
    const two = await until(() => ev(A, 'const l = live(); return !!(l && l._browserLive.state().owners.length === 2);'), 10000);
    const dots = await ev(A, `const l = live(); const c = chat(); const host = wm.windows.get(c._tabChain.tabs[0]); const tab = host.titleBar.querySelector('.tab-item[data-win-id="' + l.id + '"]'); const b = tab && tab.querySelector('.win-owner-badge'); return { owners: l._browserLive.state().owners.map((o) => o.sessionId), dots: b ? b.querySelectorAll('.win-owner-dot').length : 0, title: b ? b.title : '' };`);
    ok(gateOf(two) && dots.owners[0] === sessionId && dots.owners[1] === session2 && dots.dots === 2 && dots.title.split('\n').length === 2, 'the badge grew to TWO dots — the viewer first, the other owner second, names one per line', JSON.stringify(dots));
    ok(verdictOf(await ev(A, "return !live()._tabChain.split || live()._tabChain.layout === 'split';")), 'the binding is untouched by the badge change');
    // a second profile on the first session ⇒ the strip with per-pane owner dots
    att = await j('POST', '/api/browser/attach', { sessionId, profile: 'Personal' });
    ok(att.status === 200 && gateOf(att.json.attachments) && att.json.attachments.length === 2, 'the first session attached Personal too (two attachments)');
    const strip = await until(() => ev(A, "const l = live(); return l._browserLive.el().querySelectorAll('.browser-live-strip-tab').length === 2;"), 10000);
    const st = await ev(A, `const tabs = [...live()._browserLive.el().querySelectorAll('.browser-live-strip-tab')]; return tabs.map((t) => ({ label: t.textContent.trim().slice(0, 12), dots: t.querySelectorAll('.browser-live-strip-owners .win-owner-dot').length }));`);
    ok(gateOf(strip) && st.length === 2 && st.find((x) => /^Work/.test(x.label))?.dots === 2 && st.find((x) => /^Personal/.test(x.label))?.dots === 1, 'the strip has two tabs, each with ITS profile\'s owner dots: Work = 2 (shared), Personal = 1', JSON.stringify(st));
    ok(verdictOf(await ev(A, "return [...wm.windows.values()].filter((w) => w.type === 'browser-live').length === 1;")), 'a second profile grew the strip, not a second window (D24)');
  } else skip('no second session — the shared-profile leg');

  // ── ⑦ THE SIDE-BY-SIDE DOOR in every state (lane live-bind-door) ──
  console.log('— ⑦ the side-by-side door is VISIBLE in every state its act applies to, and a real press does the act');
  {
    // VISIBLE = a box, inside the viewport, and the hit test at its centre lands on it (never under ⋯, never in a hidden title bar)
    const SEEN = `const seen = (el) => { if (!el || !el.isConnected) return false; const r = el.getBoundingClientRect(); if (!(r.width > 0 && r.height > 0)) return false; const x = r.left + r.width / 2, y = r.top + r.height / 2; if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return false; const hit = document.elementFromPoint(x, y); return !!hit && (hit === el || el.contains(hit)); };`;
    const doors = (who = 'live()') => ev(A, SEEN + ` const l = ${who}; const ch = l._tabChain; const host = ch ? wm.windows.get(ch.tabs[0]) : l; const tabDoor = ch ? host.titleBar.querySelector('.tab-item[data-win-id="' + l.id + '"] .tab-door') : null; const bar = l._browserLive.el().querySelector('.browser-live-bind'); return { layout: ch ? ch.layout : 'free', hostIsLive: !!ch && ch.tabs[0] === l.id, barW: l._browserLive.el().querySelector('.browser-live-bar').clientWidth, bar: seen(bar), barFolded: bar.classList.contains('bar-folded'), title: seen(l.titleBar.querySelector('.win-bind')), tab: seen(tabDoor), tabLabel: tabDoor ? tabDoor.getAttribute('aria-label') : null };`);
    // the fold lands a frame after a resize: read until two reads agree (bounded)
    const settled = async (who) => { let prev = null; for (let i = 0; i < 40; i++) { await sleep(120); const d = await doors(who); const k = JSON.stringify(d); if (k === prev) return d; prev = k; } return markTimedOut(await doors(who), 40 * 120, 'settled (the doors)'); };
    // a REAL press at the door's centre — only once the hit test there lands on the door itself (never a neighbour's ✕)
    const press = async (sel) => { const r = await ev(A, `const el = ${sel}; if (!el) return null; const b = el.getBoundingClientRect(); const x = b.left + b.width / 2, y = b.top + b.height / 2; const hit = document.elementFromPoint(x, y); return hit && (hit === el || el.contains(hit)) ? { x, y } : null;`); if (!r) return false; for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await A.send('Input.dispatchMouseEvent', { type, x: r.x, y: r.y, button: type === 'mouseMoved' ? 'none' : 'left', clickCount: type === 'mouseMoved' ? 0 : 1 }); return true; };
    const setW = (w) => ev(A, `const c = chat(); const win = c._tabChain ? wm.windows.get(c._tabChain.tabs[0]) : c; win.element.style.width = ${w} + 'px'; if (win._tabChain) requestAnimationFrame(() => wm._resizePanes(win._tabChain)); return 1;`);
    const TAB_DOOR = (id) => `(() => { const l = wm.windows.get(${JSON.stringify(id)}); const ch = l._tabChain; return ch ? wm.windows.get(ch.tabs[0]).titleBar.querySelector('.tab-item[data-win-id="' + l.id + '"] .tab-door') : null; })()`;
    const toastText = () => ev(A, `return [...document.querySelectorAll('#global-toasts > *')].map((x) => x.textContent).join(' | ');`);
    // ONE client from here: ⑤'s phone page saves its own (older) group — a record re-applied mid-leg moves the strip under the press
    for (const tg of (await (await fetch(`http://127.0.0.1:${CDP}/json`, { signal: AbortSignal.timeout(5000) })).json()).filter((x) => x.type === 'page' && x.id !== target.id)) await A.send('Target.closeTarget', { targetId: tg.id });
    // the auto-bind's shape again: the chat hosts, the live view its split pane (wherever ①–⑥ left them)
    await ev(A, `const l = live(), c = chat(); if (l._tabChain !== c._tabChain || !c._tabChain || c._tabChain.layout !== 'split' || c._tabChain.tabs[0] !== c.id) { if (l._tabChain) wm._detachFromChain(l._tabChain, l.id); wm.bindSplit(c, l, { side: 'right' }); } return 1;`);
    liveId = await ev(A, 'return live().id;');
    // ⑦a born beside, a 700-px group ⇒ a ~346-px pane — the measured red: the base folded the bar's bind (rank 3) there and its title-bar button lives in the guest's hidden title bar
    await setW(700);
    let d = await settled();
    ok(d.layout === 'split' && !d.hostIsLive && gateOf(d.tab) && d.tabLabel === 'Unbind', `⑦a born beside, a ${d.barW}-px pane: the door is VISIBLE on the live view's TAB in the group's title bar ("${d.tabLabel}")`, JSON.stringify(d));
    ok(gateOf(d.bar) && !d.barFolded, '⑦a …and the bar keeps its icon — bind folds only after every other act (the badge\'s rank)', JSON.stringify(d));
    await ev(A, `document.querySelectorAll('#global-toasts > *').forEach((x) => x.remove()); return 1;`);
    const pa = await press(TAB_DOOR(liveId));
    const un = pa && await until(() => ev(A, `const l = live(); const ch = l._tabChain; return !!(ch && ch.layout === 'tabs' && ch.tabs.includes(chat().id) && ch.tabs[ch.active] === l.id);`), 5000);
    ok(verdictOf(un), '⑦a a real press on the tab door UNBINDS: back to tabs in the same group, the live view in front');
    // ⑦b the live view a NON-HOST tab — the state after «Unbind — the group stays»
    d = await settled();
    ok(d.layout === 'tabs' && !d.hostIsLive && gateOf(d.tab) && !d.title && verdictOf(/^Snap beside /.test(String(d.tabLabel))), `⑦b a non-host tab (its own title bar hidden): the door rides its TAB ("${d.tabLabel}")`, JSON.stringify(d));
    const pb = await press(TAB_DOOR(liveId));
    const sp = pb && await until(() => ev(A, `const l = live(), c = chat(); const ch = l._tabChain; return !!(ch && ch.layout === 'split' && ch.split.pair[0] === c.id && ch.split.pair[1] === l.id);`), 5000);
    const said = await toastText();
    ok(gateOf(sp) && !/no window open here|Open the session/.test(said), '⑦b a real press SPLITS the same group [chat | live] (bindSplit on the chain — never the "open it first" refusal)', said.slice(0, 300));
    // ⑦c a 420-px group (a ~206-px pane bar): the bar folds bind at last — the tab door stays
    await setW(420);
    d = await settled();
    ok(d.layout === 'split' && verdictOf(d.tab), `⑦c a 420-px group (${d.barW}-px pane bar): the tab door is VISIBLE (the bar ${d.bar ? 'keeps' : 'folded'} its icon)`, JSON.stringify(d));
    // ⑦d a FREE view at 420 / 330 px: the title-bar button AND the bar's icon (not under ⋯ — at rank 3 it folded at 330)
    await setW(900);
    await ev(A, 'const l = live(); wm._detachFromChain(l._tabChain, l.id); return 1;');
    for (const w of [420, 330]) {
      await ev(A, `wm.resizeWindowTo(live().id, { w: ${w}, h: 600 }); wm.focusWindow(live().id); return 1;`); // on top: VISIBLE is a hit test
      d = await settled();
      ok(d.layout === 'free' && gateOf(d.title) && gateOf(d.bar) && !d.barFolded && !d.tab, `⑦d a free view at ${w} px (${d.barW}-px bar): the title-bar button AND the bar's icon are VISIBLE — not under ⋯`, JSON.stringify(d));
    }
    const pd = await press(`live()._browserLive.el().querySelector('.browser-live-bind')`);
    ok(gateOf(pd) && verdictOf(await until(() => ev(A, `const l = live(); return !!(l._tabChain && l._tabChain.layout === 'split' && l._tabChain.split.pair.includes(chat().id));`), 5000)), '⑦d a real press on the bar\'s icon binds it beside its chat');
    // ⑦e the live view HOSTS the group (the chat merged into it): no door of the live view while the chat is shown (the
    // group's title bar is the live view's own — its button stays hidden there), its TAB door while it is
    await ev(A, `const l = live(); if (l._tabChain) wm._detachFromChain(l._tabChain, l.id); return 1;`); await sleep(300);
    await ev(A, `wm.createTabChain(live(), chat()); const c = chat(); const ch = c._tabChain; wm.switchTab(ch, ch.tabs.indexOf(c.id)); return 1;`);
    d = await settled();
    ok(gateOf(d.hostIsLive) && !d.title && !d.tab && !d.bar, '⑦e the live view HOSTS the group, the chat shown: no door of the hidden live view anywhere (the base showed its title-bar button on the group\'s bar)', JSON.stringify(d));
    await ev(A, `const l = live(); const ch = l._tabChain; wm.switchTab(ch, ch.tabs.indexOf(l.id)); return 1;`);
    d = await settled();
    ok(gateOf(d.hostIsLive) && !d.title && gateOf(d.tab) && verdictOf(/^Snap beside /.test(String(d.tabLabel))), '⑦e …the live view shown: exactly its TAB door', JSON.stringify(d));
    const pe = await press(TAB_DOOR(liveId));
    ok(gateOf(pe) && verdictOf(await until(() => ev(A, `const l = live(); return !!(l._tabChain && l._tabChain.layout === 'split');`), 5000)), '⑦e a press splits the group it hosts');
    // ⑦f NO WINDOW of the session here: the refusal names the session and its door (Open {name}); then the press binds
    if (session2) {
      const v2 = await ev(A, `const w = app.openBrowserLive({ sessionId: ${JSON.stringify(session2)} }); return w ? w.id : null;`);
      d = await settled(`wm.windows.get(${JSON.stringify(v2)})`);
      ok(d.layout === 'free' && verdictOf(d.title), '⑦f a live view of a session with no window here: its door is shown', JSON.stringify(d));
      await ev(A, `document.querySelectorAll('#global-toasts > *').forEach((x) => x.remove()); return 1;`);
      const pf = await press(`wm.windows.get(${JSON.stringify(v2)}).titleBar.querySelector('.win-bind')`);
      const name2 = await ev(A, `const r = (app.sidebar._allSessions || []).find((x) => x.webuiId === ${JSON.stringify(session2)}); return r ? (r.webuiName || r.name) : '';`);
      const t2 = pf && await until(async () => /has no window open here/.test(await toastText()), 4000);
      const tt = await toastText();
      ok(gateOf(t2) && gateOf(name2) && gateOf(tt.includes(name2 + ' has no window open here')) && verdictOf(tt.includes('Open ' + name2)), `⑦f a press NAMES the session and offers its door: "${tt.slice(0, 160)}"`, tt);
      await ev(A, `const b = [...document.querySelectorAll('#global-toasts button')].find((x) => /^Open /.test(x.textContent)); if (b) b.click(); return !!b;`);
      ok(verdictOf(await until(() => ev(A, `return [...app.sessions.values()].some((v) => v.sessionId === ${JSON.stringify(session2)});`), 15000)), '⑦f the toast\'s Open opens the session\'s window (the sidebar card\'s own attach)');
      await ev(A, `wm.windows.get(${JSON.stringify(v2)})._browserLive.toggleBind(); return 1;`);
      ok(verdictOf(await until(() => ev(A, `const w = wm.windows.get(${JSON.stringify(v2)}); return !!(w._tabChain && w._tabChain.layout === 'split');`), 5000)), '⑦f …and the door now binds the view beside it');
    } else skip('no second session — ⑦f');
    // ⑦g CONTROL — Browse yourself: no session, no door (by design), free or grouped
    const hw = await ev(A, `const w = app.openBrowserHuman({ profileId: ${JSON.stringify(work.id)} }); return w ? w.id : null;`);
    if (hw) {
      await sleep(400);
      const hd = await ev(A, SEEN + ` const w = wm.windows.get(${JSON.stringify(hw)}); return { human: w._browserLive.isHuman(), title: seen(w.titleBar.querySelector('.win-bind')), bar: seen(w._browserLive.el().querySelector('.browser-live-bind')) };`);
      await ev(A, `const w = wm.windows.get(${JSON.stringify(hw)}); wm.addToTabChain(chat()._tabChain, w); const ch = w._tabChain; wm.switchTab(ch, ch.tabs.indexOf(w.id)); return 1;`);
      await sleep(400);
      const hg = await ev(A, SEEN + ` const w = wm.windows.get(${JSON.stringify(hw)}); const host = wm.windows.get(w._tabChain.tabs[0]); return { tab: !!host.titleBar.querySelector('.tab-item[data-win-id="' + w.id + '"] .tab-door'), shown: [...host.titleBar.querySelectorAll('.tab-door')].filter(seen).length, title: seen(w.titleBar.querySelector('.win-bind')) };`);
      ok(gateOf(hd.human) && !hd.title && !hd.bar && !hg.tab && hg.shown === 0 && !hg.title, '⑦g CONTROL: a Browse-yourself window shows no side-by-side door — free or grouped', JSON.stringify({ hd, hg }));
    } else skip('⑦g no Browse-yourself window opened');
  }

  A.close();
  try { chrome.kill('SIGKILL'); } catch { }
  await j('POST', `/api/browser/profiles/${work.id}/stop`); await j('POST', `/api/browser/profiles/${pers.id}/stop`);
  // the suite ends what it started: the two fake-claude sessions live under dtach and would outlive the server
  for (const sid of [sessionId, session2].filter(Boolean)) wsMain.send(JSON.stringify({ type: 'kill', sessionId: sid }));
  await until(() => [sessionId, session2].filter(Boolean).every((sid) => msgs.some((m) => (m.type === 'killed' || m.type === 'exited') && m.sessionId === sid)), 8000);
  try { wsMain.close(); } catch { }
  await upA.close(); await upB.close();
  { // B-1279 / B-442c (主开发 r9074): the hub's own ended by identity, judged
    const first = endsOf([ROOT, fakeHome]), again = endsOf([ROOT, fakeHome]);
    ok(first.includes(srv.pid) && again.length === 0, `B-1279: what the hub started is ended by identity — the shared end over its roots named ${first.length} (the hub ${srv.pid} among them); a second end found none standing (${again.length})`, { first, again });
  }
  srv.kill('SIGKILL');
  BORN.sceneEnd('the chrome leg');
})().catch((e) => ok(false, 'the chrome leg threw', e && (e.stack || e.message)));

console.log(`\n${fail ? 'FAIL' : 'ALL PASS'} (${pass} passed, ${fail} failed${skipped ? `, ${skipped} skipped` : ''})`);
process.exit(fail ? 1 : 0);
