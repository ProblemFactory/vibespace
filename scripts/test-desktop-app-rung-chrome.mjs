#!/usr/bin/env node
// THE DESKTOP-APP RUNG WITH A REAL CHROME (lane e2a r2, docs/design-agent-browser-v2 §E2, B-830d) — HEAVY: a scratch
// worktree server (private HOME + XDG_RUNTIME_DIR, its own dbus-run-session, the per-run singleton display — never the
// owner's), the REAL xpra rung, a stub agent (a fake claude under the real ws create) that runs the SHIPPED CLIs:
//   ① `vibespace-browser new … --backend desktop-app --url <our page>` ⇒ a REAL chromium-family browser on xpra fetches
//     our page; the record says origin agent-browser + the opener; the lease (origin agent-browser) and the opener grant
//     are in the API (the agent's targets list shows the window only because of the grant)
//   ② `vibespace-window snapshot <h>` reads the page through the accessibility tree; `vibespace-browser --profile <h>
//     get url` ⇒ no_cdp_on_this_backend; `vibespace-window open chromium` ⇒ browser_is_human naming the door
//   ③ the client SHOWING the chat (1400×900) opens the window BESIDE the chat; a 390 px phone showing it opens it as its
//   ④c lane e2c (§E2.3): the first browser launches --mode tree (the snapshot leg reads the page); the kept one --mode
//      pixels ⇒ pin 1920×1080 + a 1920×1080 screenshot; `vibespace-window mode <h> auto` ⇒ the probe's answer + why
//      lane e2-canvas: the window pinned from launch keeps its viewers — neither browser's xpra log names an invalid packet
//   ④b lane e2b (§E2.2): `vibespace-window size <h> 1600x900` ⇒ the record's pin, the X window 1600×900 (xwininfo), the
//      desktop client's ~700 px split pane scales the picture (chip "(pinned)"), screenshot = 1600×900, click --at 1500,800
//      lands at xdotool getmouselocation x:1500 y:800; `size <h> auto` unpins
//     own window — PNGs for the owner (beside.png, beside-phone.png in VIBESPACE_RUNG_PNG_DIR when set)
//   ④d B-dbb4 (r15494): the pinned browser's two popups, each found by its title in its display's own window tree: in the picture or
//      named as its place asks (scripts/lib/popup-naming.mjs), DRAWN in it at that place, its own image and its own keys by its own
//      handle, named or not; a popup left out is named, and a key it hears is said to be there
//   ④ D6: the session ends ⇒ both of its browsers stop (why opener-ended); the throwaway profile is removed, the
//     --keep-profile one is kept
import { execSync, execFileSync, spawn, execFile } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, scratch, scratchHome, fixtureSid, ONBOARDED_SOURCE, vncEnv, endRootedProcesses, CHROME_STORE, CHROME_QUIET, withoutVendorKeys, CSP_REPORTS_ENV } from './scratch.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 (主开发 r9478): THE ONE SCRUB of every hub and Chrome this suite starts
import { holdGroup, endGroup, signalGroup, endId, procIds } from './lib/ends-by-identity.mjs';   // B-a2fc slice C (主开发 r15370): a GROUP is ended by the record taken at its spawn, never by a number
import { verdictOf, gateOf } from './lib/check.mjs';
import { MAIN_TITLE, POPUP_TITLE, mainWindowOf, standsAt, placesOf, sayingOf, judgeNaming, noteFault, sameRows, popupHandle, pngPixels, drawnShares } from './lib/popup-naming.mjs';
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WebSocket = require(path.join(repo, 'node_modules', 'ws'));
const which = (b) => { try { return execFileSync('sh', ['-c', `command -v ${b}`], { encoding: 'utf8' }).trim() || null; } catch { return null; } };
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
const XPRA = which('xpra'), XAUTH = which('xauth'), DBUS = which('dbus-run-session');
const BROWSER = ['chromium', 'chromium-browser', 'google-chrome'].map(which).find((p) => p && !p.startsWith('/snap/'));
const skipWhy = !CHROME ? 'no chrome for the client' : !XPRA ? 'xpra not on PATH' : !XAUTH ? 'xauth not on PATH' : !DBUS ? 'dbus-run-session not on PATH' : !BROWSER ? 'no chromium-family browser on PATH (a snap is refused by name)' : null;
if (skipWhy) { console.log(`SKIP: ${skipWhy}`); process.exit(0); }
let failed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) console.log(`  ✓ ${n}`); else { failed++; console.error(`  ✗ ${n}${e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 1200) : ''}`); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 30000, step = 250) => { const t = Date.now() + ms; while (Date.now() < t) { let v = null; try { v = await fn(); } catch { } if (v) return v; await sleep(step); } return null; };
const PNG_DIR = process.env.VIBESPACE_RUNG_PNG_DIR || null;
const [PORT, CDP_PORT, PAGE_PORT] = await freePorts(3);
const VNC_ENV = await vncEnv();
const wt = scratch('da-rung-chrome');
const fakeHome = scratchHome('da-rung-home', fs);
function cliTmpOf(root) { const d = path.join(root, 'cli-tmp'); fs.mkdirSync(d, { recursive: true, mode: 0o700 }); return d; } // B-2241 (主开发 r5680): the shipped CLI's TMPDIR is this suite's own, so its run directory <TMPDIR>/vibespace-browser-cwd-<uid> is never the machine-shared /tmp one
const RUNTIME = path.join(fakeHome, 'run'); fs.mkdirSync(RUNTIME, { recursive: true }); fs.chmodSync(RUNTIME, 0o700);
const D = require(path.join(repo, 'src/desktop-display.js'));
const { fixtureLitter } = require(path.join(repo, 'src/fixture-guard.js'));
// THE REAL HOME IS CENSUSED (test-fixture-isolation census (c)): this suite carries a synthetic session id into a server's
// home — the real ~/.claude/projects is snapshotted now and must gain no FIXTURE entry by the end
const REAL_PROJECTS = path.join(os.homedir(), '.claude', 'projects');
const realBefore = (() => { try { return new Set(fs.readdirSync(REAL_PROJECTS)); } catch { return new Set(); } })();

// ── the tree + the server (private HOME, runtime dir, bus; the per-run display) ──
try { execSync(`git worktree remove --force ${wt}`, { cwd: repo, stdio: 'ignore' }); } catch { }
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
fs.mkdirSync(path.join(wt, 'data'), { recursive: true });
execSync('npm run build:bundles', { cwd: wt, stdio: 'ignore' });
const FAKE_BIN = path.join(fakeHome, 'fake-bin'); fs.mkdirSync(FAKE_BIN, { recursive: true });
const FAKE_CLAUDE = path.join(FAKE_BIN, 'claude');
{
  const init = JSON.stringify({ type: 'system', subtype: 'init', session_id: fixtureSid('e2'), cwd: fakeHome, model: 'claude-fable-5', apiKeySource: 'none', tools: [], mcp_servers: [] });
  fs.writeFileSync(FAKE_CLAUDE, `#!/bin/sh\ncase " $* " in *" --output-format "*) sleep 1; printf '%s\\n' '${init}';; esac\nexec sleep 600\n`, { mode: 0o755 });
}
// the agent's CLIs run page verbs only past the browser-CLI presence check: a fake that never runs (it says so if it does)
fs.writeFileSync(path.join(FAKE_BIN, 'agent-browser'), '#!/bin/sh\ncase "$1" in --version) echo "agent-browser 0.38.1";; *) echo "the fake browser CLI was run: $*" >&2; exit 9;; esac\n', { mode: 0o755 });
// B-1279 (主开发 r9475 / r9478, record 3246's form): THE HUB AND ITS CHROME THROUGH THE ONE SCRUB — keeper-record-ends driverEnv
// over the vendor-key scrub: the run's roots, its own TMPDIR and runtime folder, the session names, the vendor keys and the
// runner's own names dropped; a Chrome's HOME under the run's folder; the hub's loopback named
const RUN_TMP = path.join(fakeHome, 'tmp'); fs.mkdirSync(RUN_TMP, { recursive: true, mode: 0o700 });
const oneScrub = (own = null) => driverEnv(withoutVendorKeys(Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('AGENT_BROWSER_') && (!k.startsWith('VIBESPACE_') || k === CSP_REPORTS_ENV) && k !== 'WAYLAND_DISPLAY'))), { roots: [wt, fakeHome], tmp: RUN_TMP, xdg: RUNTIME, ...(own ? { home: own } : {}) });
const baseEnv = { ...oneScrub() };   // DISPLAY, WAYLAND_DISPLAY and the session bus never (the scrub's own seven names)
const srvEnv = { ...baseEnv, ...VNC_ENV, PORT: String(PORT), HOST: '127.0.0.1', HOME: fakeHome, XDG_RUNTIME_DIR: RUNTIME, VIBESPACE_SKIP_AGENT_HOOKS: '1', CLAUDE_CMD: FAKE_CLAUDE, PATH: FAKE_BIN + ':' + (process.env.PATH || '') };
const srvLog = [];
const srv = spawn(DBUS, ['--', process.execPath, 'server.js'], { cwd: wt, env: srvEnv, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
const srvHeld = holdGroup(srv);
srv.stdout.on('data', (d) => srvLog.push(String(d))); srv.stderr.on('data', (d) => srvLog.push(String(d)));
const client = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--window-size=1400,900', `--user-data-dir=${scratch('da-rung-client')}`, 'about:blank'], { env: oneScrub(path.join(fakeHome, 'chrome-home')), stdio: 'ignore', detached: true });
const clientHeld = holdGroup(client);
const hits = [];
// B-dbb4 unit 2's stand-in (r756 / r772): /popups is one button over the whole page — a REAL click (XTEST: a user gesture, so
// Chrome's popup blocker lets it through) opens two TOP-LEVEL windows by the page's own script, the sign-in shape: one at the
// display's origin, one far outside it; /p1 and /p2 are their pages (the server sees them load)
// the cure (round wudero5nj, M3): every page reports its OWN keydowns (/key?w=<which>&k=<key>) — a key on the popup's handle must
// arrive in the popup and none in the main; the main's own «x» closes both popups (the CONTROL key, and the leg's clean-up)
const KEYS_JS = (w) => `<script>addEventListener('keydown', (e) => { fetch('/key?w=${w}&k=' + encodeURIComponent(e.key)); if (${JSON.stringify(w)} === 'main' && e.key === 'x') { for (const p of (window.__pops || [])) { try { p.close(); } catch {} } } });</script>`;
// B-dbb4 M3's shape (r1879): a select AFTER the button in the tab order, six options so its open list is a window of 100 px or
// more drawn over the main; a pick reports itself (/pick?v=<value>). A THIRD click on the button opens nothing (the leg's aim into
// the main page)
const SELECT_HTML = '<select id="pick" style="position:fixed;left:20px;top:20px;z-index:2;font-size:20px;width:240px" onchange="fetch(\'/pick?v=\' + this.value)">' + ['one', 'two', 'three', 'four', 'five', 'six'].map((v) => `<option value="${v}">${v}</option>`).join('') + '</select>';
const POPUP_GROUND = { 1: 'rgb(176, 48, 48)', 2: 'rgb(48, 80, 176)' }; // each popup its own ground: its pixels are nobody else's (the drawn leg)
const POPUPS_HTML = `<!doctype html><title>${MAIN_TITLE}</title>` + '<button id="open" style="position:fixed;inset:0;width:100%;height:100%;font-size:40px" onclick="var n = (window.__n = (window.__n || 0) + 1); if (n > 2) return; (window.__pops = window.__pops || []).push(n === 1 ? window.open(\'/p1\', \'p1\', \'left=0,top=0,width=520,height=620\') : window.open(\'/p2\', \'p2\', \'left=3200,top=2400,width=420,height=320\'))">Open the sign-in windows</button>' + SELECT_HTML + KEYS_JS('main');
const page = http.createServer((req, res) => { hits.push({ url: req.url, ua: req.headers['user-agent'] || '' }); res.setHeader('Content-Type', 'text/html; charset=utf-8'); if (String(req.url).startsWith('/popups')) return res.end(POPUPS_HTML); if (/^\/p[12]\b/.test(String(req.url))) return res.end(`<!doctype html><title>${POPUP_TITLE(String(req.url).slice(2, 3))}</title><body style="background:${POPUP_GROUND[String(req.url).slice(2, 3)]}"><h1>Sign in</h1>${KEYS_JS('p' + String(req.url).slice(2, 3))}`); res.end('<!doctype html><title>E2A rung page</title><h1>Hello rung</h1><button>Press me</button>'); });
await new Promise((r) => page.listen(PAGE_PORT, '127.0.0.1', r));
const appsOf = () => { try { return Object.values(JSON.parse(fs.readFileSync(path.join(wt, 'data/desktop-apps.json'), 'utf8')).apps); } catch { return []; } };
let srv2 = null, srv2Held = null;   // the hub started again at the end (e2b r3)
// the end's answer is READ: an end not sent is a red by name (B-a2fc slice C)
const endHeld = (rec, what) => { const r = endGroup(rec); if (!r.ok) check(`END NOT SENT: SIGKILL to the group of ${what} — ${r.why}`, false, r); return r; };
// one process by its pid AND its start (read again at the signal), the answer READ too. One already gone is no lack
const endOne = (id, what) => { const r = endId(id); if (!r.ok && r.why !== 'gone' && r.why !== 'pid-recycled') check(`END NOT SENT: SIGKILL to ${what} — ${r.why}`, false, r); };
// the applications a hub recorded: each part by the pid and the start its record holds
const endApps = (apps) => { for (const a of apps) for (const [part, pid] of Object.entries(a.pids || {})) if (pid) endOne({ pid, starttime: (a.starts || {})[part] }, `the ${part} of the application ${a.id}`); };
let cleaned = false;
const cleanup = () => {
  if (cleaned) return; cleaned = true;
  endHeld(clientHeld, 'the browser');
  endHeld(srvHeld, "the hub (its session bus's runner leads it)");
  if (srv2) endHeld(srv2Held, 'the hub after its restart');   // started and its hold refused: a red here too, never passed over
  const apps = appsOf();
  endApps(apps);
  // by EVIDENCE only: a process carrying one of this tree's app markers (xpra's Xvfb outlives the recorded pids)
  const needles = apps.map((a) => `VIBESPACE_DESKTOP_APP=${a.id}`);
  if (needles.length) for (const id of procIds((p) => needles.some((n) => D.environHas(p, n)))) endOne(id, `${id.pid}, which carries an application's marker of this tree`);
  for (const root of [wt, fakeHome]) { try { endRootedProcesses(root); } catch { } } // every process this suite caused carries one of its roots
  try { page.close(); } catch { }
  try { execSync(`git worktree remove --force ${wt}`, { cwd: repo, stdio: 'ignore' }); } catch { }
  for (const mp of [path.join(RUNTIME, 'gvfs'), path.join(RUNTIME, 'doc')]) { try { execFileSync('fusermount3', ['-u', '-z', mp], { stdio: 'ignore' }); } catch { } }
  try { fs.rmSync(fakeHome, { recursive: true, force: true }); } catch { }
};
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(1); });

try {
  const up = await until(async () => { if (srv.exitCode !== null) return 'dead'; await fetch(`http://127.0.0.1:${PORT}/api/home`); return 'up'; }, 120000, 250);
  check('the scratch server answers (private HOME + runtime dir, its own dbus-run-session)', up === 'up', srvLog.join('').slice(-600));
  if (up !== 'up') throw new Error('no server');
  // ── the stub agent: a live chat session (fake claude) with its vsst_ token ──
  const ws = new WebSocket(`ws://127.0.0.1:${PORT}/ws`);
  const msgs = []; ws.on('message', (d) => { try { msgs.push(JSON.parse(d)); } catch { } });
  await new Promise((r, e) => { ws.on('open', r); ws.on('error', e); });
  ws.send(JSON.stringify({ type: 'create', backend: 'claude', mode: 'chat', cwd: fakeHome, cols: 80, rows: 24, reqId: 'e2a', name: 'rung-agent' }));
  const created = await until(() => msgs.find((m) => m.type === 'created' && m.reqId === 'e2a'), 20000, 100);
  const SID = created && created.sessionId;
  const token = created && await until(() => { for (const f of fs.readdirSync(path.join(wt, 'data', 'session-meta'))) { try { const j = JSON.parse(fs.readFileSync(path.join(wt, 'data', 'session-meta', f), 'utf8')); if (j.agentToken && j.webuiSessionId === SID) return j.agentToken; } catch { } } return null; }, 15000, 200);
  check('a live agent session with its vsst_ token', !!SID && verdictOf(/^vsst_/.test(String(token))), created);
  const cliEnv = { TMPDIR: cliTmpOf(fakeHome), PATH: `${FAKE_BIN}:${path.dirname(process.execPath)}:/usr/bin:/bin`, HOME: fakeHome, VIBESPACE_API: `http://127.0.0.1:${PORT}`, VIBESPACE_SESSION_TOKEN: token, VIBESPACE_SESSION_CWD: fakeHome, LANG: 'C.UTF-8' };
  const cli = (bin, args) => new Promise((resolve) => execFile(process.execPath, [path.join(repo, 'data/bin', bin), ...args], { env: cliEnv, cwd: fakeHome, timeout: 90000 }, (e, out, err) => resolve({ code: e ? (e.code ?? 1) : 0, out: String(out), err: String(err) })));

  // ── two clients SHOWING the chat: a desktop page and a 390 px phone ──
  const ver = await until(async () => (await fetch(`http://127.0.0.1:${CDP_PORT}/json/version`)).json(), 30000);
  const cdp = new WebSocket(ver.webSocketDebuggerUrl);
  await new Promise((r, e) => { cdp.on('open', r); cdp.on('error', e); });
  let seq = 0; const pend = new Map();
  cdp.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
  const send = (method, params = {}, sessionId) => new Promise((r) => { const id = ++seq; pend.set(id, r); cdp.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) })); });
  async function newPage(w, h, mobile) {
    const t = await send('Target.createTarget', { url: 'about:blank', newWindow: true }); // each client its OWN window: a background tab is hidden (placement opens nothing there, by design)
    const a = await send('Target.attachToTarget', { targetId: t.result.targetId, flatten: true });
    const s = a.result.sessionId; const S = (m, p) => send(m, p, s);
    await S('Page.enable'); await S('Runtime.enable');
    await S('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
    if (mobile) await S('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await S('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
    await S('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
    const ev = async (expr) => { const r = await S('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); return r.result && r.result.result ? r.result.result.value : undefined; };
    const ready = await until(() => ev("!!(window.app && window.app.wm) && !document.getElementById('loading-screen')"), 60000, 300);
    if (ready) await ev(`(app.attachSession(${JSON.stringify(SID)}, 'rung-agent', ${JSON.stringify(fakeHome)}, { mode: 'chat' }), true)`);
    const showing = ready && await until(() => ev(`[...app.sessions.values()].some((v) => v && v.sessionId === ${JSON.stringify(SID)})`), 20000, 250);
    return { S, ev, ready, showing };
  }
  const desk = await newPage(1400, 900, false);
  const phone = await newPage(390, 844, true);
  const vis = [await desk.ev('document.visibilityState'), await phone.ev('document.visibilityState')];
  check(`the desktop client (1400×900) and the phone (390 px) both SHOW the chat window, both pages visible (${vis.join(', ')})`, !!desk.showing && !!phone.showing && (await phone.ev('!!app.isMobile')) === true && verdictOf(vis.every((v) => v === 'visible')), { desk: desk.ready, phone: phone.ready, vis });

  // ① the door, a REAL browser on the xpra rung
  const url = `http://127.0.0.1:${PAGE_PORT}/rung`;
  const n1 = await cli('vibespace-browser', ['new', 'Rung page', '--backend', 'desktop-app', '--url', url, '--mode', 'tree']);
  const H = (/handle (\S+)/.exec(n1.out) || [])[1];
  check('e2c: --mode tree at launch ⇒ the CLI prints the verdict "mode: tree — tree mode as asked…" (the snapshot leg below reads the page)', verdictOf(/mode: tree — tree mode as asked/.test(n1.out)), n1);
  check(`vibespace-browser new --backend desktop-app answers a handle (${H})`, n1.code === 0 && !!H && gateOf(/beside your chat/.test(n1.out)) && verdictOf(/no_cdp_on_this_backend/.test(n1.out)), n1);
  const got = await until(() => hits.find((x) => x.url === '/rung'), 90000, 300);
  check(`a REAL browser fetched our page (${got ? got.ua.slice(0, 60) : 'no request'})`, !!got && verdictOf(/Chrome|Chromium/.test(got.ua)), hits);
  const rec = await until(async () => { const j = await (await fetch(`http://127.0.0.1:${PORT}/api/desktop/apps`)).json(); const a = (j.apps || []).find((x) => x.id === H); return a && a.state === 'ready' ? a : null; }, 90000, 500);
  check(`the record: origin agent-browser, by the opener (${rec && rec.by && rec.by.name}), the agent's label (${rec && rec.label}), on the xpra rung, ready`, !!rec && rec.origin === 'agent-browser' && gateOf(rec.by) && rec.by.sessionId === SID && typeof rec.by.name === 'string' && !!rec.by.name && rec.label === 'Rung page' && verdictOf(/xpra/.test(String(rec.backend))), rec && { origin: rec.origin, by: rec.by, label: rec.label, backend: rec.backend, state: rec.state });
  const ENG = require(path.join(wt, 'src/server/window-targets-engine.js'));
  const leases = JSON.parse(fs.readFileSync(path.join(wt, 'data', ENG.LEASE_FILE), 'utf8')).leases || {};
  check('the lease: the opener\'s, origin agent-browser (persisted)', gateOf(leases[H]) && leases[H].origin === 'agent-browser' && leases[H].sessionId === SID, leases[H]);
  const tg = await (await fetch(`http://127.0.0.1:${PORT}/api/agent/window/targets`, { headers: { Authorization: `Bearer ${token}` } })).json();
  const row = (tg.targets || []).find((t) => t.handle === H);
  check('the opener grant: the agent\'s own targets list shows the window (hidden from every agent unless shared)', !!row, (tg.targets || []).map((t) => t.handle));
  // int347 (lane grants-unify, .346, moved a window's share ROWS into the ONE grants store — door `window`; data/window-reach.json
  // keeps only the share's MODE): the opener's own row is read where it lives now
  const grantsFile = path.join(wt, 'data', 'grants.json');
  const gj = fs.existsSync(grantsFile) ? JSON.parse(fs.readFileSync(grantsFile, 'utf8')) : {};
  const wrows = (gj.rows || []).filter((r) => r && r.door === 'window' && String(r.resource) === String(H));
  check('the reach record: ONE row by self-open (the grants store, door window: the opener alone, origin self-open)', wrows.length === 1 && (wrows[0].to || []).length === 1 && wrows[0].to[0].origin === 'self-open', wrows);
  const reachFile = path.join(wt, 'data', ENG.REACH_FILE);
  const reach = fs.existsSync(reachFile) ? JSON.parse(fs.readFileSync(reachFile, 'utf8')) : {};
  check('…and window-reach.json keeps only its mode (no rows of its own)', !!(reach.windows || {})[H] && !('rows' in reach.windows[H]), reach.windows && reach.windows[H]);

  // ② the window verbs read it; the CDP verb is refused by name; the human row stays the user's
  const snap = await until(async () => { const r = await cli('vibespace-window', ['snapshot', H]); return r.code === 0 && /Press me|Hello rung/.test(r.out) ? r : null; }, 120000, 2000);
  check('vibespace-window snapshot <h> reads the page through the accessibility tree (the a11y env on the agent\'s Chrome)', !!snap, snap || (await cli('vibespace-window', ['snapshot', H])));
  const gu = await cli('vibespace-browser', ['--profile', H, 'get', 'url']);
  check('vibespace-browser --profile <h> get url ⇒ no_cdp_on_this_backend with the window recipe (nothing ran)', gu.code === 1 && gateOf(/no_cdp_on_this_backend/.test(gu.err)) && gateOf(/vibespace-window snapshot/.test(gu.err)) && !/fake browser CLI was run/.test(gu.err), gu);
  const oc = await cli('vibespace-window', ['open', 'chromium']);
  check('vibespace-window open chromium stays browser_is_human — and names the door', oc.code !== 0 && gateOf(/browser_is_human/.test(oc.err + oc.out)) && verdictOf(/--backend desktop-app/.test(oc.err + oc.out)), oc);

  // ③ placement: beside the chat on the desktop client, its own window on the phone
  const WHERE = (h) => `(() => { const c = [...app.sessions.entries()].find(([, v]) => v && v.sessionId === ${JSON.stringify(SID)}); const w = [...app.wm.windows.values()].find((x) => x._desktopAppId === ${JSON.stringify(h)} && !x._desktopSatelliteWid); if (!c || !w) return null; const cw = app.wm.windows.get(c[0]); const r = (e) => { const b = e.getBoundingClientRect(); return { x: Math.round(b.left), y: Math.round(b.top), w: Math.round(b.width), h: Math.round(b.height) }; }; return { chat: r(cw.element), app: r(w.element), canvas: !!w.element.querySelector('canvas'), pending: w.element.classList.contains('desktop-app-pending'), chain: !!(w._tabChain && w._tabChain.tabs && w._tabChain.tabs.includes(c[0])), split: !!(w._tabChain && w._tabChain.layout === 'split' && w._tabChain.split && w._tabChain.split.pair.includes(w.id) && w._tabChain.split.pair.includes(c[0])) }; })()`;
  let lastDesk = null; // the evidence when the leg fails: the last placement read, not null
  // lane F's split door: the app joins the chat's OWN chain as the split pair's other pane (a chained tab draws inside the
  // host window, so its own element measures 0×0 — the pair IS the evidence; the PNG shows the two panes side by side)
  const dw = await until(async () => { const v = await desk.ev(WHERE(H)); lastDesk = v; return v && !v.pending && v.chain && v.split ? v : null; }, 60000, 500);
  check(`the desktop client opened it BESIDE the chat — the split pair of the chat's own chain (${dw ? `chain ${dw.chain}, split ${dw.split}, host ${dw.chat.w}×${dw.chat.h}` : 'no split'})`, !!dw, dw || lastDesk);
  // lane agent-window-no-steal rule 4: the phone holds it as its OWN window but never shows it in place of the shown one
  const pw = await until(async () => { const v = await phone.ev(WHERE(H)); return v && !v.pending ? v : null; }, 60000, 500);
  const pShown = await phone.ev(`({ chatShown: app.wm.activeWindowId === [...app.sessions.entries()].find(([, v]) => v && v.sessionId === ${JSON.stringify(SID)})[0], badge: !!document.getElementById('mobile-nav-title')?.classList.contains('arrived') })`);
  check(`the phone holds it as its OWN window, never shown in place of the chat (the chat stays shown, the title carries the badge)`, !!pw && !pw.chain && !!pShown && gateOf(pShown.chatShown) && verdictOf(pShown.badge), { pw, pShown });
  const chip = await until(() => desk.ev(`(() => { const w = [...app.wm.windows.values()].find((x) => x._desktopAppId === ${JSON.stringify(H)}); const host = w && (w._tabChain ? app.wm.windows.get(w._tabChain.tabs[0]) : w); const el = host && host.element.querySelector('.desktop-app-chip-agent-browser'); return el ? el.textContent : null; })()`), 30000, 500);
  check(`r3 #11: the window says whose browser it is ("${chip}" — the opener's live name)`, !!rec && chip === `Agent browser (${rec.by.name})`, chip);
  await sleep(4000); // the xpra picture paints
  for (const [p, f] of [[desk, 'beside.png'], [phone, 'beside-phone.png']]) {
    const shot = await p.S('Page.captureScreenshot', { format: 'png' });
    const out = path.join(PNG_DIR || scratch('da-rung-png'), f);
    if (shot.result && shot.result.data) { fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, Buffer.from(shot.result.data, 'base64')); }
    check(`PNG ${out}`, gateOf(fs.existsSync(out)) && fs.statSync(out).size > 5000);
  }

  // ④b LANE e2b (design-agent-browser-v2 §E2.2): the agent PINS its Chrome at 1600×900 while the desktop client shows it in
  // the split pane (~700 px) — the X window IS 1600×900 (xwininfo), the picture is scaled to the pane, screenshot = the pin,
  // and `click --at 1500,800` lands on X's own pixel (xdotool getmouselocation)
  const sz = await cli('vibespace-window', ['size', H, '1600x900']);
  check('e2b: vibespace-window size <h> 1600x900 ⇒ pinned (the opener on its own browser)', sz.code === 0 && verdictOf(/pinned \S+ to 1600×900/.test(sz.out)), sz);
  const pinRec = await (await fetch(`http://127.0.0.1:${PORT}/api/desktop/apps/${H}`)).json();
  check('e2b: the record\'s fact pin {w:1600, h:900} (saved + broadcast by the keeper)', gateOf(pinRec) && gateOf(pinRec.pin) && pinRec.pin.w === 1600 && pinRec.pin.h === 900, pinRec && pinRec.pin);
  const xenv = { ...baseEnv, DISPLAY: rec.display, XAUTHORITY: path.join(wt, 'data', 'desktop-apps', H, 'Xauthority') }; // the keeper's per-app auth file (desktop-serve needlesOf)
  const xsh = (cmd, args) => new Promise((resolve) => execFile(cmd, args, { env: xenv, timeout: 10000 }, (e, out, err) => resolve({ code: e ? (e.code ?? 1) : 0, out: String(out), err: String(err) })));
  let lastTree = '';
  // r2 (the ruling): the agent HOLDS the lease (every viewer Watch) and nobody detaches — the KEEPER fits X to the pin
  const xw = await until(async () => { const t = await xsh('xwininfo', ['-root', '-children']); lastTree = t.out; const m = /^\s*(0x[0-9a-f]+) .*\s(\d+)x(\d+)\+0\+0\s/m.exec(t.out.split('\n').filter((l) => /\s1600x900\+0\+0\s/.test(l)).join('\n') + '\n'); return m ? { wid: m[1], w: +m[2], h: +m[3] } : null; }, 30000, 500);
  const xi = xw ? await xsh('xwininfo', ['-id', xw.wid]) : null;
  // r3 MEASURE: the root sampled for 8 s after the fit (r2 flapped back to a viewer's 390×769 — xpra's configure_best_screen_size)
  const firstRoot = await until(async () => { const r = await xsh('xwininfo', ['-root']); return /Width: 1600\b/.test(r.out) && /Height: 900\b/.test(r.out) ? true : null; }, 20000, 250);
  const roots = []; for (let i = 0; i < 32; i++) { const r = await xsh('xwininfo', ['-root']); const v = `${(/Width: (\d+)/.exec(r.out) || [])[1]}x${(/Height: (\d+)/.exec(r.out) || [])[1]}`; if (roots[roots.length - 1] !== v) roots.push(v); await sleep(250); }
  const mons = await xsh('xrandr', ['--listmonitors']);
  const appLog = (() => { try { return fs.readFileSync(path.join(wt, 'data', 'desktop-apps', H, 'app.log'), 'utf8').split('\n').filter((l) => /display size|screen used by|resolution|desktop size|screen size/i.test(l)).slice(-6); } catch (e) { return [`no app.log: ${e.code}`]; } })();
  console.log(`  · r3 measure: roots over 8 s ${roots.join(' → ')} · xrandr --listmonitors ${mons.out.replace(/\s+/g, ' ').trim().slice(0, 160)}`);
  for (const l of appLog) console.log(`  · xpra: ${l.trim().slice(0, 200)}`);
  for (const l of srvLog.join('').split('\n').filter((x) => x.includes(H) && /pinned|fitted|cannot fit/.test(x)).slice(-5)) console.log(`  · server: ${l.trim().slice(0, 220)}`);
  check(`e2b r3: xpra took the pin (root 1600x900) and it HOLDS for 8 s — no flap (${roots.join(' → ')})`, !!firstRoot && roots.length === 1 && roots[0] === '1600x900', roots);
  check(`e2b r2: the agent HOLDS the lease (Watch-only viewers, no detach) and the KEEPER made the X window the pin — xwininfo ${xw ? `${xw.wid} ${(/Width: (\d+)/.exec(xi.out) || [])[1]}×${(/Height: (\d+)/.exec(xi.out) || [])[1]}` : 'none at 1600×900'}`, !!xw && gateOf(/Width: 1600\b/.test(xi.out)) && verdictOf(/Height: 900\b/.test(xi.out)), lastTree.split('\n').filter((l) => /\+0\+0/.test(l)).slice(0, 6));
  const PV = `(() => { const w = [...app.wm.windows.values()].find((x) => x._desktopAppId === ${JSON.stringify(H)}); const host = w && (w._tabChain ? app.wm.windows.get(w._tabChain.tabs[0]) : w); const chip = host && host.element.querySelector('.desktop-app-chip-pin'); const st = host && host.element.querySelector('.xpra-stage'); if (!chip || !st) return null; const pr = st.parentElement.getBoundingClientRect(), sr = st.getBoundingClientRect(); return { chip: chip.textContent, transform: st.style.transform, paneW: Math.round(pr.width), paneH: Math.round(pr.height), picW: Math.round(sr.width), picH: Math.round(sr.height) }; })()`;
  let lastPv = null;
  const pv = await until(async () => { const v = await desk.ev(PV); lastPv = v; return v && v.chip && /scale\(/.test(v.transform) ? v : null; }, 30000, 500);
  check(`e2b: the desktop client's pane (${pv ? `${pv.paneW}×${pv.paneH}` : '?'}) shows the chip "${pv && pv.chip}" and SCALES the picture (${pv && pv.transform})`, !!pv && pv.chip === '1600×900 (pinned)' && pv.paneW < 1600, pv || lastPv);
  const shotFile = path.join(PNG_DIR || scratch('da-rung-png'), 'pinned-screenshot.png');
  let ss = null, dims = null;
  await until(async () => { ss = await cli('vibespace-window', ['screenshot', H, '--out', shotFile]); const png = fs.existsSync(shotFile) ? fs.readFileSync(shotFile) : null; dims = png && png.length > 24 ? [png.readUInt32BE(16), png.readUInt32BE(20)] : null; return dims && dims[0] === 1600 && dims[1] === 900 ? true : null; }, 20000, 1000);
  check(`e2b: vibespace-window screenshot = the pin (${dims ? dims.join('×') : 'no PNG'})`, ss.code === 0 && !!dims && dims[0] === 1600 && dims[1] === 900, { ss, dims });
  { const tr = await xsh('xwininfo', ['-root', '-tree']); console.log(`  · r3 measure (the screenshot): ${tr.out.split('\n').filter((l) => /\d{4}x\d{3,4}\+/.test(l)).map((l) => l.trim().replace(/\s+/g, ' ').slice(0, 110)).slice(0, 5).join(' | ')}`); }
  let lastClient = null;
  const cw = await until(async () => { const tr = await xsh('xwininfo', ['-root', '-tree']); const l = tr.out.split('\n').find((x) => /- Google Chrome"/.test(x)); const m = l && /(\d+)x(\d+)\+-?\d+\+-?\d+/.exec(l); lastClient = l ? l.trim().replace(/\s+/g, ' ').slice(0, 160) : null; return m && m[1] === '1600' && m[2] === '900' ? lastClient : null; }, 20000, 500);
  check(`e2b r3: the Chrome CLIENT inside xpra's corral is the pin too (${lastClient})`, !!cw, lastClient);
  const ck = await cli('vibespace-window', ['click', H, '--at', '1500,800']);
  const ml = await xsh('xdotool', ['getmouselocation']);
  check(`e2b: click --at 1500,800 lands on X's pixel — xdotool getmouselocation "${ml.out.trim()}"`, ck.code === 0 && verdictOf(/^x:1500 y:800 /.test(ml.out.trim())), { ck, ml });
  if (pv) { const shot = await desk.S('Page.captureScreenshot', { format: 'png' }); const out = path.join(PNG_DIR || scratch('da-rung-png'), 'pinned-pane.png'); if (shot.result && shot.result.data) fs.writeFileSync(out, Buffer.from(shot.result.data, 'base64')); }
  const rootOf = async () => { const r = await xsh('xwininfo', ['-root']); return `${(/Width: (\d+)/.exec(r.out) || [])[1]}x${(/Height: (\d+)/.exec(r.out) || [])[1]}`; };
  const mainOf = async () => { const t = await xsh('xwininfo', ['-root', '-children']); return t.out.split('\n').filter((l) => /"/.test(l) && /\d+x\d+\+-?\d+\+-?\d+\s/.test(l)).map((l) => (/(\d+x\d+)\+-?\d+\+-?\d+\s/.exec(l) || [])[1]).sort((a, b) => (+b.split('x')[0] * +b.split('x')[1]) - (+a.split('x')[0] * +a.split('x')[1]))[0] || null; };
  // r2: an ACTIVE viewer's pane resize while pinned ⇒ X unchanged (the relay drops every viewer's geometry while pinned)
  const dt = await cli('vibespace-window', ['detach', H]);
  await sleep(1500);
  await desk.S('Emulation.setDeviceMetricsOverride', { width: 1000, height: 700, deviceScaleFactor: 1, mobile: false });
  await phone.S('Emulation.setDeviceMetricsOverride', { width: 360, height: 700, deviceScaleFactor: 1, mobile: true });
  await sleep(5000);
  const afterResize = { root: await rootOf(), main: await mainOf() };
  check(`e2b r2: detached (a viewer ACTIVE), both panes resized while pinned ⇒ X unchanged (root ${afterResize.root}, main ${afterResize.main})`, dt.code === 0 && afterResize.root === '1600x900' && afterResize.main === '1600x900', { dt, afterResize });
  const un = await cli('vibespace-window', ['size', H, 'auto']);
  check('e2b: size <h> auto ⇒ unpinned (the record fact removed)', un.code === 0 && gateOf(/unpinned/.test(un.out)) && !(await (await fetch(`http://127.0.0.1:${PORT}/api/desktop/apps/${H}`)).json()).pin, un);
  // r2: auto ⇒ the ACTIVE viewer's geometry applies again (today's one-owner rule)
  let lastBack = null;
  const back = await until(async () => { const v = { root: await rootOf(), main: await mainOf() }; lastBack = v; return v.root !== '1600x900' && v.main && v.main !== '1600x900' ? v : null; }, 20000, 500);
  check(`e2b r2: auto ⇒ the active viewer's pane drives X again (root ${back ? back.root : '?'}, main ${back ? back.main : '?'})`, !!back, lastBack);
  await desk.S('Emulation.setDeviceMetricsOverride', { width: 1400, height: 900, deviceScaleFactor: 1, mobile: false });
  await phone.S('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  const at2 = await cli('vibespace-window', ['attach', H]);
  check('e2b: the agent re-attaches (the e2a legs below run as before)', at2.code === 0, at2);

  // ④ D6: a second browser kept (--keep-profile), then the session ends ⇒ both stop; only the kept profile survives
  // int243 (THE E2 CHROME RACE, measured 4 of 11 runs at 1 lane): the window a `desktop-app-opened` broadcast opens asks its
  // record over HTTP while the ws carries the keeper's ready broadcast — an answer that said `launching` landing AFTER ready
  // put the window's record back to launching, and the view's ready gate (it re-read only a MISSING record) refused every
  // retry: "Starting application…" for good, no canvas on either client ⇒ every X window unmapped ⇒ window_not_visible.
  // Made deterministic: both clients hold each `launching` answer of a record GET for 4 s, so the ready broadcast lands first.
  const HOLD = `(() => { if (window.__vsF0) return 'on'; const f0 = window.__vsF0 = window.fetch.bind(window); window.__vsHeld = 0; window.fetch = async (u, o) => { const res = await f0(u, o); try { const url = String(typeof u === 'string' ? u : (u && u.url) || '').split('?')[0]; if ((!o || !o.method || o.method === 'GET') && /\\/api\\/desktop\\/apps\\/[^/]+$/.test(url)) { const j = await res.clone().json(); if (j && j.state === 'launching') { window.__vsHeld++; await new Promise((r) => setTimeout(r, 4000)); } } } catch {} return res; }; return 'on'; })()`;
  for (const pg of [desk, phone]) await pg.ev(HOLD);
  const n2 = await cli('vibespace-browser', ['new', 'Kept', '--backend', 'desktop-app', '--keep-profile', '--mode', 'pixels', '--url', url.replace(/\/rung$/, '/popups')]); // B-dbb4 unit 2: the popup page
  const H2 = (/handle (\S+)/.exec(n2.out) || [])[1];
  const rec2 = await until(async () => { const j = await (await fetch(`http://127.0.0.1:${PORT}/api/desktop/apps`)).json(); const a = (j.apps || []).find((x) => x.id === H2); return a && a.state === 'ready' ? a : null; }, 90000, 500);
  check(`a second desktop browser with --keep-profile (${H2})`, n2.code === 0 && !!rec2 && rec2.keepProfile === true, n2);
  // lane e2c (§E2.3): `--mode pixels` at launch ⇒ E2b's default pin 1920×1080 on the record and a screenshot of exactly
  // that size; `mode <h> auto` ⇒ the probe runs now and its answer comes back with its why
  const pngDims = (f) => { const b = fs.existsSync(f) ? fs.readFileSync(f) : null; return b && b.length > 24 && b.readUInt32BE(12) === 0x49484452 ? [b.readUInt32BE(16), b.readUInt32BE(20)] : null; };
  check(`e2c: --mode pixels at launch ⇒ the record's pin is 1920×1080 and the CLI prints why (${rec2 && JSON.stringify(rec2.pin)})`, !!rec2 && !!rec2.pin && rec2.pin.w === 1920 && rec2.pin.h === 1080 && verdictOf(/mode: pixels — pixel mode as asked, pinned to 1920x1080/.test(n2.out)), { out: n2.out, pin: rec2 && rec2.pin });
  const shot2 = path.join(PNG_DIR || scratch('da-rung-png'), 'e2c-pixels-screenshot.png'); let ss2 = null, dims2 = null;
  await until(async () => { ss2 = await cli('vibespace-window', ['screenshot', H2, '--out', shot2]); dims2 = pngDims(shot2); return dims2 && dims2[0] === 1920 && dims2[1] === 1080 ? true : null; }, 90000, 3000);
  check(`e2c: vibespace-window screenshot of the --mode pixels browser is exactly 1920×1080 (${dims2 ? dims2.join('×') : 'no PNG'})`, !!dims2 && dims2[0] === 1920 && dims2[1] === 1080, { ss2, dims2 });
  // THE SECOND BROWSER'S OWN DISPLAY, READ BY THE SUITE (主开发 r15494): the app's windows as the keeper's `windows` answers them
  // (title, X id, place, mapped). The leg below once took a popup from the image's words, true only while the main window stood
  // off its display's corner; it takes each popup from this tree now, and judges the words by where the windows stand
  // (scripts/lib/popup-naming.mjs)
  const PIN2 = { w: 1920, h: 1080 };
  const xenv2 = { ...baseEnv, DISPLAY: (rec2 && rec2.display) || '', XAUTHORITY: path.join(wt, 'data', 'desktop-apps', String(H2), 'Xauthority') };
  const x2 = (args) => new Promise((resolve) => execFile('xdotool', args, { env: xenv2, timeout: 5000 }, (e, out) => resolve(e ? `unread (${e.code ?? 'error'})` : String(out).trim())));
  const rows2 = async () => { const r = await D.enumerateWindows({ display: xenv2.DISPLAY, authFile: xenv2.XAUTHORITY, env: xenv2 }); return r.ok ? D.seamlessWindows(r.windows).map(D.appWindowRow) : null; };
  const placesIn = (rows) => placesOf(rows || [], { app: H2, pin: PIN2 });
  const placesText = (ps) => ps.map((p) => `«${POPUP_TITLE(p.n)}» ${p.row ? `${p.handle} ${p.row.w}x${p.row.h}+${p.row.x}+${p.row.y}, ${p.place}` : 'not listed once'}`).join('; ');
  // an act judged by the windows' places: the tree right before it and right after it are the same, else the act is made again
  const steady = async (what, act) => {
    let made = null;
    for (let i = 0; i < 8; i++) { const before = await rows2(); made = await act(); const rows = await rows2(); if (sameRows(before, rows)) return { still: true, rows, made }; await sleep(500); }
    console.log(`    (${what}: a window moved between the two reads of the tree in each of 8 tries)`);
    return { still: false, rows: null, made };
  };
  let main2 = null;
  // three runs at one tree read this window at 10,10, 10,10 and 0,0 right after the popups opened: the keeper's look at a watched window
  // comes every 5 s, so the corner is WAITED for, and its fit lines are printed
  const stood = await until(async () => { main2 = mainWindowOf(await rows2()); return standsAt(main2, PIN2); }, 90000, 500);
  for (const l of srvLog.join('').split('\n').filter((x) => H2 && x.includes(H2) && /pinned|fitted|cannot fit/.test(x)).slice(-8)) console.log(`  · server (the browser pinned from launch): ${l.trim().slice(0, 220)}`);
  check(`B-dbb4 the main window of the browser pinned from launch stands at its display's corner at the pinned size, where the fit aims (${main2 ? `${main2.w}x${main2.h}+${main2.x}+${main2.y}` : 'not on the display'})`, stood === true, main2);
  check('CONTROL: a main window 10 px off the corner, or one pixel short of the pinned size, does not stand there', !!main2 && !standsAt({ ...main2, x: 10, y: 10 }, PIN2) && !standsAt({ ...main2, h: PIN2.h - 1 }, PIN2), main2);
  // B-dbb4 unit 2 (r772), THE STAND-IN on the REAL chromium: a click opens the page's two popups; THE LAW — every window of the
  // app is either IN the image or NAMED with its own handle (never a silent stay on the first window), and a window's own handle
  // gives THAT window's image. Printed whole (a MEASURE of where xpra puts a popup the page placed)
  {
    // the box run (int361 row 39, 5b4176f46): a real Chrome's popup blocker lets ONE window.open use a click's activation — the
    // second never opened (the server saw /p1 alone). The page opens one popup a click; the leg clicks twice, each popup waited for
    const hits0 = hits.length;
    const ckP = await cli('vibespace-window', ['click', H2, '--at', '960,540']);
    const opened1 = await until(async () => (hits.slice(hits0).some((h) => /^\/p1\b/.test(h.url)) ? true : null), 30000, 500);
    const ckP2 = await cli('vibespace-window', ['click', H2, '--at', '960,540']);
    const opened = opened1 && await until(async () => (hits.slice(hits0).some((h) => /^\/p2\b/.test(h.url)) ? true : null), 30000, 500);
    check(`B-dbb4 stand-in: two REAL clicks on the page opened its two top-level popups, one each (the server saw /p1, then /p2 load)`, ckP.code === 0 && ckP2.code === 0 && !!opened, { ckP, ckP2, hits: hits.slice(hits0).map((h) => h.url) });
    // each popup BY ITS TITLE from the display's own tree: its X id, and the handle the id makes. Every leg below runs on these two,
    // whatever the main image says of them (a popup never listed has a handle no window has: the legs go red by name, none is skipped)
    let listed = placesIn(null);
    const bothListed = await until(async () => { listed = placesIn(await rows2()); return listed.pops.every((p) => p.id !== null); }, 30000, 500);
    const pops = listed.pops;
    check(`B-dbb4 stand-in: both popups stand on the browser's own display by their titles — ${placesText(pops)}`, bothListed === true && pops[0].id !== pops[1].id, listed.faults);
    const shotP = path.join(PNG_DIR || scratch('da-rung-png'), 'dbb4-popups.png');
    const pic = await steady('the picture of the app', () => cli('vibespace-window', ['screenshot', H2, '--out', shotP]));
    const said = sayingOf(pic.made && pic.made.out);
    const seenBy = (rows, words) => judgeNaming({ rows: rows || [], app: H2, pin: PIN2, said: words });
    const naming = seenBy(pic.rows, said);
    console.log(`    MEASURE B-dbb4 (not a proof): after the clicks the display holds ${placesText(naming.pops)}; the screenshot of ${H2} says: ${JSON.stringify((pic.made && pic.made.out || '').trim().slice(0, 1600))}`);
    check(`B-dbb4 THE LAW on the real chromium: each popup, by its X id, is NAMED with its own handle or stands inside a picture that counts every window of its box — ${naming.pops.map((p) => `popup ${p.n} ${p.named ? 'named' : p.accounted ? 'inside, counted' : 'NOWHERE'}`).join(', ')} (${said.composed} composed, ${said.named.length} named)`, pic.still && pic.made.code === 0 && naming.pops.every((p) => p.accounted), { still: pic.still, faults: naming.faults, out: pic.made });
    check(`B-dbb4 the naming is the geometry's, read around the picture: a popup not wholly inside the image's box is named once, by exactly its own handle and at its place; one wholly inside is not named and is counted — ${placesText(naming.pops)}`, pic.still && pic.made.code === 0 && naming.ok, { still: pic.still, faults: naming.faults, said });
    // the reds, on this very picture: its words with popup 1 left out both ways, and with popup 1's naming turned round
    const p1 = naming.pops[0], sansP1 = said.named.filter((x) => x.handle !== p1.handle);
    const claimP1 = p1.row && naming.main && { title: POPUP_TITLE(1), handle: p1.handle, w: p1.row.w, h: p1.row.h, x: p1.row.x - naming.main.x, y: p1.row.y - naming.main.y };
    check('CONTROL: the same words with popup 1 neither counted nor named break the law', !!claimP1 && !seenBy(pic.rows, { ...said, composed: naming.shown - 1, named: sansP1 }).pops[0].accounted, naming.pops);
    check(`CONTROL: the same words with popup 1 ${p1.place === 'inside' ? 'named though it is inside' : 'not named though it is not wholly inside'} are refused`, !!claimP1 && !seenBy(pic.rows, { ...said, named: p1.place === 'inside' ? [...sansP1, claimP1] : sansP1 }).ok, naming.pops);
    // each popup's OWN picture, asked by the handle its X id makes, whether or not the main image named it
    const own = [];
    for (const p of pops) {
      const f = path.join(PNG_DIR || scratch('da-rung-png'), `dbb4-popup${p.n}.png`);
      const o = await steady(`popup ${p.n}'s own picture`, () => cli('vibespace-window', ['screenshot', p.handle, '--out', f]));
      const row = (o.rows || []).find((r) => r.id === p.id) || null;
      own.push({ n: p.n, handle: p.handle, still: o.still, code: o.made.code, dims: pngDims(f), size: row && [row.w, row.h], subject: o.made.out.includes(`this image is ONE window of the app: ${p.handle} «${POPUP_TITLE(p.n)}`), out: o.made.out.trim().slice(0, 300), err: o.made.err.trim().slice(0, 300) });
    }
    const itsOwn = (x) => x.still && x.code === 0 && x.subject && !!x.dims && !!x.size && x.dims[0] === x.size[0] && x.dims[1] === x.size[1];
    check(`B-dbb4 unit 2 on the real chromium: each popup's OWN handle gives its own image, at that window's own size — ${own.map((x) => `${x.handle} ${x.dims ? x.dims.join('×') : 'no picture'}`).join(', ')}`, own.length === 2 && own.every(itsOwn), own);
    check('CONTROL: the main window\'s picture in a popup\'s place is no popup\'s own image', own.length === 2 && own.every((x) => itsOwn(x) && !itsOwn({ ...x, dims: [PIN2.w, PIN2.h] })), own);
    // DRAWN, not only counted: the CLI's number is the plan's. Each popup's own pixels stand in the app's picture at the popup's place.
    // A popup that has its title may not have painted yet: all three pictures are taken again until each popup's own is found at its
    // place and the other's is not (two blank popups would agree with anything); no new try begins after a minute
    let drawn = [0, 0], swapped = [1, 1], lookedAt = null;
    await until(async () => {
      const files = [H2, ...pops.map((p) => p.handle)].map((h, k) => [h, path.join(PNG_DIR || scratch('da-rung-png'), `dbb4-drawn${k}.png`)]);
      const o = await steady('the three pictures', async () => { const made = []; for (const [h, f] of files) { fs.rmSync(f, { force: true }); made.push(await cli('vibespace-window', ['screenshot', h, '--out', f])); } return made; });
      const [app, ...owns] = files.map(([, f]) => pngPixels(fs.existsSync(f) ? fs.readFileSync(f) : null)), places = placesIn(o.rows);
      lookedAt = { still: o.still, codes: o.made.map((r) => [r.code, r.err.trim().slice(0, 120)]), topmostFirst: (o.rows || []).map((r) => `${r.id.toString(16)} ${r.title || r.cls} ${r.w}x${r.h}+${r.x}+${r.y}${r.mapped === false ? ' without pixels' : ''}`) };
      if (!o.still || !places.main) return null;
      drawn = drawnShares({ rows: o.rows, places, app, owns }); swapped = drawnShares({ rows: o.rows, places, app, owns: [owns[1], owns[0]] });
      return drawn.every((s) => s >= 0.9) && swapped.every((s) => s < 0.5);
    }, 60000, 1000);
    const share = (l) => l.map((s, k) => `popup ${k + 1} ${(100 * s).toFixed(1)} %`).join(', ');
    check(`B-dbb4 on the real chromium: each popup is DRAWN in the app's picture at its own place, by its own pixels (${share(drawn)} of what no window above it covers)`, drawn.every((s) => s >= 0.9), { drawn, lookedAt });
    check(`CONTROL: with the two popups' own pictures changed for each other neither is found there (${share(swapped)})`, drawn.every((s) => s >= 0.9) && swapped.every((s) => s < 0.5), swapped);
    const others = [];
    for (const h of said.named.map((x) => x.handle).filter((h) => !pops.some((p) => p.handle === h))) { const f = path.join(PNG_DIR || scratch('da-rung-png'), `dbb4-${h}.png`); const r = await cli('vibespace-window', ['screenshot', h, '--out', f]); others.push({ h, code: r.code, dims: pngDims(f), subject: /this image is ONE window of the app: /.test(r.out), out: r.out.trim().slice(0, 300), err: r.err.trim().slice(0, 300) }); }
    check(`B-dbb4 unit 2: every other window the picture named gives its own image by its handle, or is refused for having no pixels (${others.length} named)`, others.every((x) => (x.code === 0 && x.subject && !!x.dims) || /\[window_not_visible\]/.test(x.err)), others);
    const heardSince = (k0) => hits.slice(k0).filter((h) => /^\/key\?/.test(h.url)).map((h) => h.url);
    const keys0 = hits.length;
    /** `key <app> c`, whoever holds the keyboard: the one page that heard it, and the reply's note */
    const keyC = async () => {
      const c0 = hits.length;
      const kc = await cli('vibespace-window', ['key', H2, 'c']);
      await until(async () => (heardSince(c0).length ? true : null), 15000, 300);
      await sleep(800);
      const heard = heardSince(c0);
      return { kc, heard, who: heard.length === 1 ? (/^\/key\?w=(\w+)&k=c$/.exec(heard[0]) || [])[1] || null : null, note: (kc.out || '').split('\n').find((l) => /when this was sent, the keyboard was in /.test(l)) || '' };
    };
    // M3, THE SHAPE (the coordinator's r1873 / r1879): THE ENGINE FOCUSES NOTHING for a key on the APP's own handle; the display's
    // own word (X's input focus, read right before the key) says where the keyboard was. Here, the box's scene: the clicks opened
    // the popups, whichever window has the keyboard now has it, and this lease aimed at no popup.
    //   (1) THE CONTROL: `key <app> c` — the key goes where the keyboard is (one page hears it), and the reply NAMES that popup's own
    //       handle exactly when the page that heard it is a popup this image does not wholly show (never a claim about another window;
    //       with the main at its corner both popups are inside, so here no note is due: the popup left out is the leg after it);
    //   (2) M3: a key on a popup's OWN handle arrives in THAT popup alone — both popups, named by the image or not;
    //   r2220: an ENGINE click gives the keyboard to the window it lands in (the box's row 236: on xpra nothing else does);
    //   (3) after an aim INTO the main (a click on its page — the third click opens nothing), the keys stand there: the select's list
    //       opened by Tab + alt+Down (the page's own keys say it is open: Down and Return reach the list, not the page), Down then Return PICK «two» (nothing forced, the
    //       list's grab kept); `key <app> x` lands in the main page, which closes both popups (the clean-up)
    // r2220's MEASURE (judged by nothing): X's own word right before the key, on THIS browser's display — the focus window as
    // xdotool's top-level climb names it, the raw one (-f), and the popups' X ids
    const focusSane = await x2(['getwindowfocus']), focusRaw = await x2(['getwindowfocus', '-f']);
    console.log(`    MEASURE B-dbb4 r2220 (not a proof): right before \`key ${H2} c\` X's focus is ${focusSane} (getwindowfocus) / ${focusRaw} (getwindowfocus -f); the popups ${JSON.stringify(pops.map((p) => [p.handle, p.id]))}`);
    const askedC = await steady('the key on the app\'s own handle', keyC);
    const { kc, heard: heardC, who, note: noteC } = askedC.made;
    // round wd6ogrta0 (e): «unseen» is WHICHEVER popup heard the key being one the image does not wholly show — by its place now
    const placesC = placesIn(askedC.rows), partC = noteFault({ who, note: noteC, places: placesC });
    console.log(`    MEASURE B-dbb4 M3 shape (not a proof): \`key ${H2} c\` was heard by ${JSON.stringify(heardC)} (${placesText(placesC.pops)}); the reply's note: ${noteC ? JSON.stringify(noteC.trim()) : 'none'}`);
    check(`B-dbb4 M3 shape on the real chromium: \`key ${H2} c\` goes where the keyboard is (ONE page heard it: ${who || 'none'}) and the reply ${noteC ? 'NAMES the own handle of the window this image does not show that held the keyboard' : 'says nothing (the keyboard was in a window this image shows)'} — a note only for a popup the image does not wholly show, and always for that one`, askedC.still && kc.code === 0 && partC === null, { partC, kc, heardC, noteC });
    check('CONTROL: the same key with the reply turned round (a note where none is due, none where one is) is refused', !!who && noteFault({ who, note: noteC ? '' : `the keyboard was in \`${pops[0].handle}\``, places: placesC }) !== null, { who, noteC });
    // A NAMED POPUP ON THE REAL CHROMIUM (r15494 (f)): the main window is moved 10 px past popup 1's corner, as it stood in the greens
    // before, and the act is made at once: the keeper brings the window back at its next look, so an act
    // counts only when the tree shows the offset on both sides of it. Popup 1 then reaches out of the image and must be named
    let asideSaid = 'never tried';
    const aside = async (act) => {
      const now = placesIn(await rows2()), p = now.pops[0].row;
      if (!p || !now.main) { asideSaid = now.faults.join('; '); return null; }
      const want = { x: p.x + 10, y: p.y + 10 };
      const moved = await x2(['windowmove', String(now.main.frame || now.main.id), String(want.x), String(want.y)]);
      const before = await rows2(), made = await act(p), rows = await rows2(), m = mainWindowOf(rows);
      asideSaid = `xdotool windowmove ${want.x},${want.y}: ${moved || 'done'}; after the act the main window stood at ${m ? `${m.x},${m.y}` : 'no place'}${sameRows(before, rows) ? '' : ', and a window moved between the two reads'}`;
      return sameRows(before, rows) && m && m.x === want.x && m.y === want.y ? { rows, made } : null;
    };
    let shifted = null;
    for (let i = 0; i < 12 && !shifted; i++) shifted = await aside(() => cli('vibespace-window', ['screenshot', H2]));
    const saidAside = sayingOf(shifted && shifted.made.out), aside1 = seenBy(shifted && shifted.rows, saidAside);
    check(`B-dbb4 on the real chromium: with the main window 10 px past popup 1's corner the picture NAMES popup 1 by its own handle (${shifted ? placesText(aside1.pops) : 'no picture was taken while the main window stood there'})`, !!shifted && shifted.made.code === 0 && aside1.ok && aside1.pops[0].named, { asideSaid, faults: aside1.faults, out: shifted && shifted.made });
    check('CONTROL: the same words with popup 1 called by the main window\'s handle, or not named at all, are refused', !!shifted && !seenBy(shifted.rows, { ...saidAside, named: saidAside.named.map((x) => (x.handle === aside1.pops[0].handle ? { ...x, handle: popupHandle(H2, aside1.main.id) } : x)) }).ok && !seenBy(shifted.rows, { ...saidAside, named: saidAside.named.filter((x) => x.handle !== aside1.pops[0].handle) }).ok, saidAside);
    // …and a key on the APP's own handle while popup 1, left out so, holds the keyboard (the suite gives it, as Chrome may: this lease
    // aimed at no popup): popup 1 hears it and the reply NAMES popup 1. The product may stay silent when its own look at the keyboard
    // comes late (400 ms), so a silent reply asks again; a note that names another window is refused at once
    let left = null, silent = 0; const heardThere = [];
    for (let i = 0; i < 8 && !left; i++) {
      const a = await aside(async (p) => { await x2(['windowfocus', String(p.id)]); return keyC(); });
      heardThere.push(a ? a.made.heard : 'the scene did not hold');
      if (a && a.made.who === 'p1') { if (a.made.note) left = a; else silent++; }
    }
    const leftPlaces = placesIn(left && left.rows), leftFault = left ? noteFault({ who: 'p1', note: left.made.note, places: leftPlaces }) : `popup 1 never heard the key with a note in the reply (${silent} silent)`;
    check(`B-dbb4 M3 on the real chromium: \`key ${H2} c\` heard by popup 1 while the image leaves it out ⇒ the reply NAMES popup 1's own handle (${left ? left.made.note.trim().slice(0, 160) : 'no note'}; ${silent} repl${silent === 1 ? 'y' : 'ies'} before it said nothing)`, !!left && left.made.kc.code === 0 && leftFault === null, { leftFault, heardThere, asideSaid });
    check('CONTROL: that key with no note, with popup 2 named in it, or with popup 2 named beside popup 1, is refused', !!left && noteFault({ who: 'p1', note: '', places: leftPlaces }) !== null && noteFault({ who: 'p1', note: `${left.made.note} \`${leftPlaces.pops[1].handle}\``, places: leftPlaces }) !== null && noteFault({ who: 'p1', note: `the keyboard was in \`${leftPlaces.pops[1].handle}\``, places: leftPlaces }) !== null);
    if (main2) await x2(['windowmove', String(main2.frame || main2.id), '0', '0']);
    // (2), then (3), on the main window at its corner again
    const restood = await until(async () => standsAt(mainWindowOf(await rows2()), PIN2), 60000, 500);
    check('B-dbb4 stand-in: the main window stands at its corner again (the key legs below aim into it)', restood === true);
    for (const p of pops) {
      const its = `/key?w=p${p.n}&k=k`, onlyIt = (urls) => urls.length === 1 && urls[0] === its;
      const k0 = hits.length;
      const kp = await cli('vibespace-window', ['key', p.handle, 'k']);
      await until(async () => (heardSince(k0).includes(its) ? true : null), 15000, 300);
      await sleep(1500);
      const heard = heardSince(k0);
      check(`B-dbb4 M3 on the real chromium: \`key ${p.handle} k\` arrives in popup ${p.n} (its own keydown) and in no other page; CONTROL: one more keydown in the main page is refused`, kp.code === 0 && onlyIt(heard) && !onlyIt([...heard, '/key?w=main&k=k']), { kp, heard });
    }
    // the aim INTO the main page, then the select's list (its open list is drawn over the main: nothing is looked at or forced)
    const ckA = await cli('vibespace-window', ['click', H2, '--at', '960,540']);
    await sleep(800);
    const composed = async () => { const r = await cli('vibespace-window', ['screenshot', H2]); const m = /(\d+) windows? of the app composed/.exec(r.out || ''); return m ? Number(m[1]) : 1; };
    const s0 = hits.length;
    const kt = await cli('vibespace-window', ['key', H2, 'Tab']);
    const before = await composed();
    const ko = await cli('vibespace-window', ['key', H2, 'alt+Down']);
    await sleep(800);
    const after = await composed();
    const kd = await cli('vibespace-window', ['key', H2, 'Down']);
    const kr = await cli('vibespace-window', ['key', H2, 'Return']);
    const picked = await until(async () => (hits.slice(s0).some((h) => h.url === '/pick?v=two') ? true : null), 15000, 300);
    console.log(`    MEASURE B-dbb4 r1691 (not a proof): the windows composed in the main handle's image ${before} → ${after} after alt+Down (the select's list); what the page heard — ${JSON.stringify(hits.slice(s0).filter((h) => /^\/(key|pick)/.test(h.url)).map((h) => h.url))}`);
    // box row 417 (int361, at the trial 30e68023c): the list's popup is no window the composition counts (3 → 3 with the list open) —
    // «one more window drawn» was a count the product never promised. THE PAGE's OWN EVENTS say the list was open: after alt+Down
    // (its own keydown, heard once) Down and Return reached the OPEN LIST, not the page (it heard neither), and «two» was picked; a
    // list that never opened would let the page hear a second ArrowDown and the Enter
    const heardSel = hits.slice(s0).filter((h) => /^\/(key|pick)/.test(h.url)).map((h) => h.url);
    const listHeld = heardSel.filter((u) => u === '/key?w=main&k=ArrowDown').length === 1 && !heardSel.includes('/key?w=main&k=Enter');
    check(`B-dbb4 r1691 on the real chromium: after an aim into the main page, a select's list OPEN (the page's own keys: after alt+Down, Down and Return reached the open list, not the page — ${listHeld ? 'it heard neither' : 'it heard them'}; the windows composed ${before} → ${after}, measured only), Down then Return on the APP's own handle PICK the option «two» (nothing forced)`, ckA.code === 0 && kt.code === 0 && ko.code === 0 && kd.code === 0 && kr.code === 0 && gateOf(listHeld) && !!picked, { ckA: ckA.code, kt: kt.code, ko: ko.code, kd: kd.code, kr: kr.code, before, after, picked: !!picked, heardSel });
    const k1 = hits.length;
    const standing = (rows) => pops.filter((p) => p.id !== null && (rows || []).some((r) => r.id === p.id)).length;
    const rowsOpen = await rows2();
    const km = await cli('vibespace-window', ['key', H2, 'x']);
    const mainGot = await until(async () => (hits.slice(k1).some((h) => h.url === '/key?w=main&k=x') ? true : null), 15000, 300);
    const closed = await until(async () => { const rows = await rows2(); return !!rows && standing(rows) === 0; }, 30000, 500);
    console.log(`    MEASURE B-dbb4 (not a proof): the keys the pages heard — ${JSON.stringify(heardSince(keys0))}`);
    check(`B-dbb4 M3 on the real chromium: after the aim into the main page, \`key ${H2} x\` lands in the main page, and the page closes both popups (${standing(rowsOpen)} of their windows stood on the display before the key, none after)`, km.code === 0 && !!mainGot && closed === true && standing(rowsOpen) === 2, { km, mainGot: !!mainGot, closed: closed === true, open: placesText(placesIn(rowsOpen).pops) });
  }
  // lane e2-canvas (THE SECOND E2 CHROME PATH, 4/6 at 1 and 2 lanes after the first race's fix): xpra 6.5.4 closes a connection
  // whose packet beats its threaded hello answer (server/base.py handle_invalid_packet ⇒ proto.close(), no disconnect packet ⇒
  // the viewer's 1005, every retry racing again) — the bridge's pin ask right behind the hello was that packet. On the REAL xpra:
  // neither browser's log names an invalid packet (red on f1e317418 whenever one viewer connection lost the race, even when a
  // retry won it) — every viewer of the window pinned from launch kept the connection it opened
  const invalidOf = (h) => { try { return fs.readFileSync(path.join(wt, 'data', 'desktop-apps', h, 'app.log'), 'utf8').split('\n').filter((l) => /unknown or invalid packet type/i.test(l)).map((l) => l.trim().slice(0, 160)); } catch (e) { return [`no app.log: ${e.code}`]; } };
  const inv = { [H]: invalidOf(H), [H2]: invalidOf(H2) };
  check(`e2-canvas: xpra accepted every viewer connection of both browsers — no packet beat a hello answer (${inv[H].length + inv[H2].length} invalid-packet line(s) in their xpra logs)`, !inv[H].length && !inv[H2].length, { inv, closes: srvLog.join('').split('\n').filter((x) => x.includes(H2) && /closed \(/.test(x)).map((x) => x.trim().slice(0, 200)).slice(-6) });
  // …and the state rule itself. The second browser came as a tab behind the two that are shown (desk) and behind the chat (phone): nobody has looked at it there, its pane was never laid
  // out, and since B-5418 a page that can tell no size begins no stream (told 1 × 1 before, it squeezed the program). The moment it is brought forward, as a press does, it has a live view
  // on BOTH; then the windows that stood in front stand there again
  const viewsOf = (pg) => pg.ev(`(() => [...app.wm.windows.values()].filter((w) => w._desktopAppId === ${JSON.stringify(H2)}).map((w) => { const v = w._desktopAppView; return { state: v ? v.state : null, canvas: !!(v && v.pane.querySelector('canvas')), pane: v ? v.pane.clientWidth + 'x' + v.pane.clientHeight : null, behindATab: !!w.content && w.content.classList.contains('tab-hidden'), putDown: !!w.isMinimized, active: app.wm.activeWindowId === w.id, chain: w._tabChain ? w._tabChain.tabs.length : 0 }; }))()`);
  const unseen2 = { desk: await viewsOf(desk), phone: await viewsOf(phone) }, notLaidOut = (v) => v.length === 1 && v[0].pane === '0x0' && v[0].state === 'idle' && !v[0].canvas;
  check(`B-5418: behind the tabs that are shown (desk) and behind the chat (phone) it is not laid out and begins no stream — desk ${JSON.stringify(unseen2.desk)}, phone ${JSON.stringify(unseen2.phone)}`, notLaidOut(unseen2.desk) && notLaidOut(unseen2.phone), unseen2);
  const forward = (pg, h) => pg.ev(`(() => { const was = app.wm.activeWindowId, w = [...app.wm.windows.values()].find((x) => x._desktopAppId === ${JSON.stringify(h)} && !x._desktopSatelliteWid); if (w) app.wm.focusWindow(w.id); return was; })()`);
  const inFront = []; for (const pg of [desk, phone]) inFront.push([pg, await forward(pg, H2)]);
  let lastViews = null;
  const live2 = await until(async () => { const v = { desk: await viewsOf(desk), phone: await viewsOf(phone) }; lastViews = v; return [v.desk, v.phone].every((l) => l.some((x) => x.state === 'connected' && x.canvas && x.pane !== '0x0')) ? v : null; }, 20000, 500);
  check(`e2-canvas: the window pinned from launch, brought forward, is laid out and connected on BOTH clients — desk ${JSON.stringify(lastViews && lastViews.desk)}, phone ${JSON.stringify(lastViews && lastViews.phone)}`, !!live2, lastViews);
  if (PNG_DIR) { await sleep(2000); for (const [p, f] of [[desk, 'second-desk.png'], [phone, 'second-phone.png']]) { const shot = await p.S('Page.captureScreenshot', { format: 'png' }); if (shot.result && shot.result.data) fs.writeFileSync(path.join(PNG_DIR, f), Buffer.from(shot.result.data, 'base64')); } }
  for (const [pg, was] of inFront) { if (pg === desk) await forward(pg, H); await pg.ev(`app.wm.focusWindow(${JSON.stringify(was)})`); }
  const held = (await desk.ev('window.__vsHeld || 0')) + (await phone.ev('window.__vsHeld || 0'));
  for (const pg of [desk, phone]) await pg.ev('(() => { if (window.__vsF0) { window.fetch = window.__vsF0; delete window.__vsF0; } return true; })()');
  check(`int243: the race ran — ${held} record answer(s) saying launching were held 4 s past the keeper's ready broadcast, and the picture came up anyway (the screenshot above)`, held >= 1 && !!dims2 && dims2[0] === 1920, { held, dims2 });
  const ma = await cli('vibespace-window', ['mode', H2, 'auto']);
  check(`e2c: vibespace-window mode <h> auto ⇒ the probe's answer + why (${(ma.out || '').trim().slice(0, 160)})`, ma.code === 0 && verdictOf(/auto → (tree|pixels) — \S/.test(ma.out)), ma);
  const n3 = await cli('vibespace-browser', ['new', 'Third', '--backend', 'desktop-app']);
  check('r3 #5/#9: a THIRD desktop browser of this conversation is refused desktop_app_cap naming its two handles', n3.code === 1 && gateOf(/\[desktop_app_cap\]/.test(n3.err)) && gateOf(n3.err.includes(H)) && verdictOf(n3.err.includes(H2)), n3);
  // r3 #2/#6 + #0 on the REAL keeper: the agent detaches, the USER relaunches it at another scale (Scale ▸ — refused while a
  // lease exists), the successor stays the agent's; the opener re-attaches; D6 below stops the successor though it was detached
  const det = await cli('vibespace-window', ['detach', H]);
  const rl = det.code === 0 ? await (await fetch(`http://127.0.0.1:${PORT}/api/desktop/apps/${H}/relaunch`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ scale: 2, dpr: 1 }) })).json() : null;
  const S1 = rl && rl.app && rl.app.id;
  const srec = S1 && await until(async () => { const j = await (await fetch(`http://127.0.0.1:${PORT}/api/desktop/apps`)).json(); const a = (j.apps || []).find((x) => x.id === S1); return a && a.state === 'ready' ? a : null; }, 90000, 500);
  check(`r3 #2/#6: the user's Scale ▸ relaunch keeps the agent's rung — successor ${S1}: origin agent-browser, the opener, the label`, !!srec && srec.origin === 'agent-browser' && gateOf(srec.by) && srec.by.sessionId === SID && srec.label === 'Rung page', srec && { origin: srec.origin, by: srec.by, label: srec.label });
  const ra = S1 ? await cli('vibespace-window', ['attach', S1]) : null;
  const gu2 = S1 ? await cli('vibespace-browser', ['--profile', S1, 'get', 'url']) : null;
  check('r3 #2/#6: the opener re-attaches to the successor and `get url` on it is still no_cdp_on_this_backend', !!ra && ra.code === 0 && !!gu2 && verdictOf(/no_cdp_on_this_backend/.test(gu2.err)), { ra, gu2 });
  const prof1 = srec && srec.profileDir, prof2 = rec2 && rec2.profileDir;
  ws.send(JSON.stringify({ type: 'kill', sessionId: SID }));
  // r3 #3/#10: the clients have it open (viewers) ⇒ the stop waits one grace more and the showing client is told once
  const told = await until(() => desk.ev("document.body.innerText.includes('The conversation that opened this browser ended')"), 150000, 1000);
  check('r3 #3/#10: a viewer has it open ⇒ the stop waits and the showing client says so ("…ended — it closes when you leave")', !!told);
  const ended = await until(() => { const a = appsOf(); const r1 = a.find((x) => x.id === S1), r2 = a.find((x) => x.id === H2); return r1 && r2 && r1.state === 'exited' && r2.state === 'exited' ? { r1, r2 } : null; }, 240000, 1000);
  check('the session ended ⇒ BOTH of its desktop browsers stopped (why opener-ended — the detached+relaunched successor included), in words (#12)', !!ended && ended.r1.stoppedBy === 'opener-ended' && ended.r2.stoppedBy === 'opener-ended' && ended.r1.lastError === 'closed with the conversation that opened it', ended && { s1: ended.r1.stoppedBy, s2: ended.r2.stoppedBy, why: ended.r1.lastError });
  const gone = await until(() => (prof1 && !fs.existsSync(prof1) ? true : null), 30000, 500);
  check(`D6: the throwaway profile is removed (${prof1})`, !!gone && !!prof2 && verdictOf(fs.existsSync(prof2)), { prof1: prof1 && fs.existsSync(prof1), prof2: prof2 && fs.existsSync(prof2) });
  const alive = ended ? [ended.r1, ended.r2].flatMap((r) => Object.values(r.pids || {})).filter((p) => p && fs.existsSync(`/proc/${p}`)) : ['?'];
  check('nothing of either browser is left running', !alive.length, alive);
  // ⑦ LANE e2b r2: a USER's xterm (no viewer at all) pinned 1600×900 through the user route ⇒ the KEEPER fits X; X knocked
  // off-size while VibeSpace is down; a restart's adopt restores the pin to X (the record's fact, the keeper's fit)
  const xl = await (await fetch(`http://127.0.0.1:${PORT}/api/desktop/apps`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ exec: 'xterm', label: 'Pinned xterm' }) })).json();
  const XT = xl && (xl.id || (xl.app && xl.app.id));
  const xtRec = XT ? await until(async () => { const a = appsOf().find((x) => x.id === XT); return a && a.state === 'ready' ? a : null; }, 90000, 500) : null;
  const pinR = XT ? await (await fetch(`http://127.0.0.1:${PORT}/api/desktop/apps/${XT}/pin`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ size: '1600x900' }) })).json() : null;
  check(`e2b r2: a user's xterm (${XT}) pinned 1600x900 through the user route (who: user)`, !!xtRec && !!pinR && gateOf(pinR.pin) && pinR.pin.w === 1600, { xl, pinR });
  const xtEnv = xtRec ? { ...baseEnv, DISPLAY: xtRec.display, XAUTHORITY: path.join(wt, 'data', 'desktop-apps', XT, 'Xauthority') } : baseEnv;
  const xx = (cmd, args) => new Promise((resolve) => execFile(cmd, args, { env: xtEnv, timeout: 10000 }, (e, out) => resolve({ code: e ? (e.code ?? 1) : 0, out: String(out) })));
  const xtGeom = async () => { const r = await xx('xwininfo', ['-root']); const t = await xx('xwininfo', ['-root', '-children']); const big = t.out.split('\n').filter((l) => /"/.test(l)).map((l) => /^\s*(0x[0-9a-f]+) .*?(\d+)x(\d+)\+(-?\d+)\+(-?\d+)\s/.exec(l)).filter(Boolean).sort((a, b) => b[2] * b[3] - a[2] * a[3])[0]; return { root: `${(/Width: (\d+)/.exec(r.out) || [])[1]}x${(/Height: (\d+)/.exec(r.out) || [])[1]}`, wid: big ? big[1] : null, main: big ? `${big[2]}x${big[3]}+${big[4]}+${big[5]}` : null }; };
  let lastXt = null;
  const xtFit = await until(async () => { const g = await xtGeom(); lastXt = g; return g.main && /^1600x900\+0\+0$/.test(g.main) ? g : null; }, 30000, 500);
  check(`e2b r3: NO viewer — the keeper fitted the xterm to the pin (xwininfo: root ${lastXt && lastXt.root}, xterm ${lastXt && lastXt.main})`, !!xtFit, lastXt);
  { const r = signalGroup(srvHeld, 'SIGTERM'); if (!r.ok) check(`END NOT SENT: SIGTERM to the group of the hub — ${r.why}`, false, r); }   // the scene's own subject: ONE polite signal, no kill behind it
  await until(() => (srv.exitCode !== null || srv.signalCode ? true : null), 20000, 200);
  for (const l of srvLog.join('').split('\n').filter((x) => XT && x.includes(XT) && /pinned|fitted|cannot fit/.test(x)).slice(-5)) console.log(`  · server (xterm): ${l.trim().slice(0, 220)}`);
  if (xtFit) await xx('xdotool', ['windowsize', xtFit.wid, '700', '500']); // r3: the window knocked off-size while VibeSpace is down (the root is xpra's)
  const knocked = await xtGeom();
  srv2 = spawn(DBUS, ['--', process.execPath, 'server.js'], { cwd: wt, env: srvEnv, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
  srv2.stdout.on('data', (d) => srvLog.push(String(d))); srv2.stderr.on('data', (d) => srvLog.push(String(d)));
  srv2Held = holdGroup(srv2);
  await until(async () => { try { await fetch(`http://127.0.0.1:${PORT}/api/home`); return true; } catch { return null; } }, 120000, 250);
  let lastRe = null;
  const restored = await until(async () => { const g = await xtGeom(); lastRe = g; return g.main && /^1600x900\+0\+0$/.test(g.main) ? g : null; }, 60000, 500);
  check(`e2b r3: a RESTART restores the pin to X (xterm knocked to ${knocked.main} while down ⇒ xwininfo after the restart: xterm ${lastRe && lastRe.main}, root ${lastRe && lastRe.root})`, !!restored && gateOf(knocked.main) && !/^1600x900/.test(knocked.main), { knocked, lastRe });
  try { await fetch(`http://127.0.0.1:${PORT}/api/desktop/apps/${XT}/stop`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }); } catch { }
  ws.close(); cdp.close();
} catch (e) { failed++; console.error(`  ✗ the suite threw: ${e && e.stack}`); console.error(srvLog.join('').slice(-1500)); }
{
  const after = (() => { try { return fs.readdirSync(REAL_PROJECTS, { withFileTypes: true }); } catch { return []; } })();
  const added = after.filter((d) => !realBefore.has(d.name)).map((d) => ({ name: d.name, mtimeMs: (() => { try { return fs.statSync(path.join(REAL_PROJECTS, d.name)).mtimeMs; } catch { return Date.now(); } })() }));
  const lit = fixtureLitter(added);
  check(`the real ~/.claude/projects gained no fixture entry (${added.length} new from concurrent real sessions, 0 fixtures)`, lit.offenders.length === 0, JSON.stringify(lit.offenders.slice(0, 3)));
}
cleanup();   // before the verdict, so an end not sent counts in it
console.log(failed ? `\nFAIL (${failed} failed)` : '\nALL PASS');
process.exit(failed ? 1 : 0);
