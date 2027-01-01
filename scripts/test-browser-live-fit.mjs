#!/usr/bin/env node
// LANE S4 — THE LIVE VIEW FITS ITS PANE, ON THE REAL RUNG (heavy). Naive-user
// study 2 (2026-09-26, all three testers): "实况画面只占窗格上面一截" (the picture
// used the top 40–60 % of the pane, black below), "手机上的实况窗口" (390 wide: the
// page at desktop width in a ~260 px strip, a 20 px "Pricing" link, no pinch, no
// auto-open, the only entrance an off-screen chip at x≈403) and a live view that
// "stays blank white while the URL bar shows the new page".
//
// A worktree server (fake claude, its own data/ and HOME), the REAL agent-browser
// 0.38.1 HEADLESS reached only through the keeper (`vibespace-browser` →
// ensureEphemeral), a headless-chrome client as a DESKTOP (1920×1080) and as a
// PHONE (390×844, DPR 3, touch). ZERO vendor calls.
//   ① desktop (1920×1080): the session's chat window open, the first browse ⇒ the live view
//      born beside it (a split, its pane ~700×900); the split pane's picture IS the pane (the frame
//      and the page's own viewport = the canvas ±2 px; a pixel census of the pane:
//      no band). CONTROL: the view stops voting (a hidden report) ⇒ after the
//      grace the page is back at its own 1280×577 and the census measures the
//      band the study saw. A resize re-fits. Verify r1: a DESKTOP SWITCH
//      (visibility:hidden on the window element) makes the view report itself hidden — the page goes
//      back after the grace and is fitted again when the desktop returns.
//   ② the blank picture: frames withheld from the view after a navigation ⇒
//      "Waiting for a picture of the new page…" (dimmed) at 2 s, "No picture…" +
//      Reconnect at 10 s, Reconnect brings the picture back; a hash navigation
//      (no repaint) gets a fresh frame from the bridge and the view never waits.
//   ③ two viewers: a second viewer's larger pane rules (the desktop view
//      letterboxes by the page's aspect — never stretched — and its chip says
//      "Sized for another window"); the desktop view TAKES OVER ⇒ its pane rules;
//      the agent's own `set viewport 800 600` is letterboxed ("Agent's size") and
//      survives a resize until "Fit the page to the window".
//   ④ phone: the conversation's chat on screen, the first browse ⇒ the live view
//      opens FULL SCREEN by itself ("Back to the chat" offered); the page renders
//      at the phone's width; the Pricing link is drawn at its own size and a click
//      on it lands on it; a two-finger pinch zooms the picture in watch mode and a
//      click in takeover maps through the zoom onto the link; a second finger in
//      takeover is refused with a hint; the "Agent browser" chip sits inside the
//      visible status bar at rest and swiped to both ends — CONTROL: the chip
//      unpinned (the pre-fix CSS) is outside the bar at one of them. Verify r1: the same census
//      under zh and ja with DejaVu Sans forced (the Actions runner's fallback font).
// SKIPs with evidence: no chrome / no dtach / no real agent-browser ≥ 0.32 / no
// installed browser. The leg reaps every daemon and browser it started.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { spawn, execFileSync, execFile } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch, scratchHome, freePort, ONBOARDED_SOURCE, vncEnv, endRootedProcesses, CHROME_STORE, CHROME_QUIET, driverArgs, CSP_REPORTS_ENV } from './scratch.mjs';
import { idOf } from './lib/ends-by-identity.mjs'; // 主开发 r5980: a suite signals a process only by its pid AND its start time
import { createHeld, holdBrowserRecords, holdSessionMetas, holdVncRecord, holdDesktopRecords, endHeld, holdSocketDaemons, withoutSession, verdict, driverEnv, nameRoad } from './lib/keeper-record-ends.mjs';   // B-1279 (主开发 r8217 / r8222): the run's own facts, ended by identity
import { DRIVER } from './scratch.mjs';   // the ONE sentence a driver-less skip begins with (主开发 r2095)
import { gitEnvFrom } from './git-env.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { envWriteLine, ownEnvLook, lookWords, OWN_NAMES } from './lib/stand-in-env.mjs';   // 主开发 r13186: the stand-in's environment, written whole and taken by its conversation's own names
// B-1279 (主开发 r9624): a temp folder of the run's OWN for every start through the one scrub — under the start's own root,
// private, removed with the suite (never the machine's shared temp folder)
const ownTmp = (r) => { const d = path.join(String(r), 'run-tmp'); fs.mkdirSync(d, { recursive: true, mode: 0o700 }); return d; };
const VNC_ENV = await vncEnv(); // per-run singleton-Desktop display + port (never :7/5901 — test-architecture §57)
const require = createRequire(import.meta.url);
const S = require('../src/browser-stream.js');
const FIT = require('../src/browser-fit.js');
const F = require('../src/browser-facts.js');
const { WebSocket } = require('ws');

let pass = 0, fail = 0, skipped = 0;
// r1100 (1): A WAIT THAT NEVER SAW ITS STATE SAYS SO BY NAME — `until` keeps every wait of the current group that timed out (a
// group = the waits since the last judge), and a RED judge after them says «the state never came in N s»: the read a wait fell
// through to is never read as the product's verdict (the 2.369.414 mirror's red in test-browser-resume-ui §9 was one)
const waits = { missed: [], judged: false };
const missNote = () => waits.missed.length ? ` — THE STATE NEVER CAME: the wait before this judge timed out (${waits.missed.map((ms) => `${ms / 1000} s`).join(', ')}), so this red is that, not a verdict on the product` : '';
const ok = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); const note = c ? '' : missNote(); waits.judged = true; if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + note + (extra ? '\n    ' + String(extra).slice(0, 900) : '')); } return !!c; };
const skip = (n) => { skipped++; console.log('  ⊘ SKIP ' + n); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (pred, ms, every = 100) => { if (waits.judged) { waits.missed = []; waits.judged = false; } const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await pred()) return true; } catch { } await sleep(every); } let r = false; try { r = !!(await pred()); } catch { } if (!r) waits.missed.push(ms); return r; };
const done = () => { console.log(fail ? `\n${fail} FAILED (${pass} passed${skipped ? ', ' + skipped + ' skipped' : ''})` : `\nALL PASS (${pass}${skipped ? ', ' + skipped + ' skipped' : ''})`); process.exit(fail ? 1 : 0); };
const repo = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
// B-1279 (主开发 r8789): the held set, and the product road named, BEFORE the driver's first start (its version probe below); what the
// held set holds and when is told where its readers stand
const saidOnce = new Set();
const held = createHeld({ say: (m) => { if (!saidOnce.has(m)) { saidOnce.add(m); console.error(`  ${m}`); } } });
const ROAD = nameRoad(held, "the hub's own stop of every browser its keeper names (hubStopAll), before the hub is ended");   // B-1279 (主开发 r8789): the product road that ends every browser this run starts, named before any starts
const REAL_AB = (() => { try { const r = F.binaryResolver('agent-browser', process.env); return r ? r() : null; } catch { return null; } })();
let abVer = null; if (REAL_AB) { try { abVer = execFileSync(REAL_AB, ['--version'], { env: (() => { const r = scratch('browser-live-fit'); fs.mkdirSync(r, { recursive: true, mode: 0o700 }); return driverEnv(process.env, { tmp: ownTmp(r), roots: [r], home: path.join(r, 'probe-home'), runnerNames: false }); })(), encoding: 'utf8', timeout: 10000 }).trim(); } catch { } }   // B-1279 (主开发 r8939 (2)/(3)): through the one scrub, a home under the run's own folder, none of the runner's names (ROOT's own path, made before ROOT is set)
const realBrowsers = path.join(os.homedir(), '.agent-browser', 'browsers');
let dtachOk = false; try { execFileSync('which', ['dtach'], { stdio: 'ignore' }); dtachOk = true; } catch { }
if (!CHROME) { skip('no chrome/chromium for the client'); done(); }
if (!dtachOk) { skip('dtach is not installed — a local session cannot be created here'); done(); }
if (!REAL_AB || !abVer) { skip(`${DRIVER.skip} the real agent-browser is not resolvable here (${REAL_AB || 'only the VibeSpace shim / nothing on PATH'})`); done(); }
if (!/\b0\.(3[2-9]|[4-9]\d)\.|\b[1-9]\d*\./.test(abVer)) { skip(`agent-browser ${abVer} is below 0.32 — no stream server`); done(); }
if (!fs.existsSync(realBrowsers)) { skip(`the real agent-browser has no installed browser under ${realBrowsers} (the leg never downloads one)`); done(); }
{ // r1100 CONTROL: the mark can be read — a wait that times out is named by the next red judge
  await until(() => false, 30, 10); const note = missNote(); waits.missed = []; waits.judged = false;
  ok(gateOf(/THE STATE NEVER CAME/.test(note)) && verdictOf(note.includes('0.03 s')), 'r1100 CONTROL: a wait that times out is NAMED by the next red judge («the state never came in N s»), never read as the product\'s verdict', note);
}

const ROOT = scratch('browser-live-fit');
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true });
const HOME = scratchHome('browser-live-fit-home', fs, ['.claude/projects', '.claude/sessions', '.config', '.vibespace', '.agent-browser']);
fs.symlinkSync(realBrowsers, path.join(HOME, '.agent-browser', 'browsers')); // the INSTALLED browser, read-only use; never a download, never the owner's profiles
fs.writeFileSync(path.join(HOME, '.agent-browser', 'config.json'), JSON.stringify({ headed: false, args: driverArgs('--no-sandbox', '--disable-blink-features=AutomationControlled') }));
// B-1279 (主开发 r8222): the hub's runtime folder is the run's own SHORT root — its keeper's daemon sockets then lie under a root of
// this run (the socket folder is the record's own tie); a HOME this long would put them in the product's shared short fallback
const XDG = scratch('blf'); fs.mkdirSync(XDG, { recursive: true, mode: 0o700 });
const RUN_TMP = path.join(ROOT, 'tmp'); fs.mkdirSync(RUN_TMP, { recursive: true, mode: 0o700 });   // B-1279 (主开发 r8722) with B-2241: the TMPDIR every program of the run is handed is the run's own
const procs = new Set();
let wt = null, hubSrv = null, clientChrome = null, holdTick = null, hubStop = null;
// B-1279 (主开发 r8217 / r8222): EVERY KIND this suite starts, by a fact the run holds — never a listing of the machine's processes.
// - the hub (its handle) and its own tree, read while it lives (the drivers and helpers it runs, its desktop session if any);
// - the hub keeper's records (the worktree's data/browser-profiles.json, tied by the socket folder under a root of this run): each
//   conversation's driver daemon with its process group, the browser it recorded, and their children read while they live (the product's own stop leaves no crash handler
//    — lane bl-vault's row one, 主开发 r8502 (a child read while the browser lives is the net));
// - each conversation's session meta (data/session-meta: the wrapper and its child by their start tokens, the session keeper as
//   the wrapper's parent while it lives), the VNC keeper's record (data/vnc.json, the run's own display and port) and the desktop
//   keeper's (data/desktop-apps.json) when the hub took one;
// - the client Chrome by its handle with its own children.
// Held every second while the hub lives (a browser the hub or a leg ends between two commands is held while it lived), after
// every CLI command of the legs, and at the end: everything read BEFORE the hub is
// ended (its handle, SIGKILL: nothing it runs can start another driver after), read once more, then ended by identity, then the
// shared narrowed end over ROOT, HOME and XDG; the suite's own verdict line counts what still stands (r8222 (3)).
const holdKid = (c, kind) => { const id = c && c.pid && c.exitCode === null && c.signalCode === null ? idOf(c.pid) : null; if (id) { held.add(id, kind, 'its handle'); held.addTree(id, kind, 'its handle'); } };
const holdHub = () => {
  holdKid(hubSrv, 'the hub'); holdKid(clientChrome, 'the client Chrome');
  if (!wt) return;
  const roots = [ROOT, HOME, XDG], data = [path.join(wt, 'data')], say = (e) => console.error(`  keeper-record-ends: ${e && e.message}`);
  try { holdBrowserRecords(held, roots, data); } catch (e) { say(e); }
  try { holdSessionMetas(held, roots, data); } catch (e) { say(e); }
  try { holdVncRecord(held, roots, data, { display: VNC_ENV.VIBESPACE_VNC_DISPLAY, port: VNC_ENV.VIBESPACE_VNC_PORT }); } catch (e) { say(e); }
  try { holdDesktopRecords(held, roots, data); } catch (e) { say(e); }
};
let endDone = null;
function endAll() {
  if (holdTick) clearInterval(holdTick);
  try { holdHub(); } catch { /* best effort */ }
  for (const p of procs) { try { p.kill('SIGKILL'); } catch { } }   // the hub and the client by their handles, after their trees were read
  try { holdHub(); } catch { /* best effort */ }   // what the hub recorded in its last moment, read once more
  let ended = { signalled: [], hard: [] };
  try { holdSocketDaemons(held, { bin: REAL_AB, env: withoutSession(Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('AGENT_BROWSER_') && !k.startsWith('VIBESPACE_')))), roots: [ROOT, XDG].filter((r) => r && fs.existsSync(r)) }); } catch (e) { console.error(`  the end's ask by socket: ${e && e.message}`); }   // B-1279 (主开发 r8679 / r8693): the end asks the driver only where a daemon's own socket stands, before it ends what it holds
  try { ended = endHeld(held); } catch (e) { console.error(`  the held end: ${e && e.message}`); }
  for (const r of [ROOT, HOME, XDG]) { try { endRootedProcesses(r); } catch (e) { console.error(`  the shared end: ${e && e.message}`); } }
  return { ended, v: verdict(held) };
}
function cleanup() {
  if (!endDone) endDone = endAll();
  if (wt) { try { execFileSync('git', ['-C', repo, 'worktree', 'remove', '--force', wt], { stdio: 'ignore', env: gitEnvFrom(process.env) }); } catch { } }
  try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { }
  try { fs.rmSync(HOME, { recursive: true, force: true }); } catch { }
  try { fs.rmSync(XDG, { recursive: true, force: true }); } catch { }
}
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(130); });
// r1100 (the 2.369.414 box rows: this leg left a driver and its headless Chrome behind, nine processes started in the suite's
// last second): THE LEG ENDS WHAT IT STARTED, on every road out of it (an early return too) — B-1279: by what the run holds (above),
// the hub's tree and records read before the hub is ended; what it ended is printed, one still standing is RED
/** B-1279 (主开发 r8502): THE PRODUCT's OWN CLOSING ROAD, while the hub lives — the hub's stop for every browser its keeper names (each
 *  profile and each conversation's own browser: its list, then POST …/profiles/<id>/stop — the keeper's stop, why «user»), each
 *  bounded; what did not stop is said. The held end by identity after it is the net. `call(method, path)` → { status, json }. */
const hubStopAll = async (call) => {
  ROAD.ran();   // B-1279 (主开发 r8789): the road named at start
  const bounded = (p, ms) => Promise.race([Promise.resolve(p).catch((e) => ({ status: 0, json: null, err: String(e && e.message) })), new Promise((r) => setTimeout(() => r({ status: 0, json: null, late: true }), ms))]);
  const L = await bounded(call('GET', '/api/browser/profiles'), 10000), j = L && L.json;
  if (!j) { console.log(`  · the hub's list of its browsers did not answer (${L && L.late ? 'no answer in 10 s' : (L && (L.err || `HTTP ${L.status}`))}): nothing stopped through it`); return 0; }
  const ids = [...new Set([...(j.profiles || []).map((p) => p && p.id), ...(j.ephemerals || []).map((e) => e && e.profileId)])].filter((x) => /^bp-[0-9a-f]{8}$/.test(String(x || '')));
  for (const id of ids) { const r = await bounded(call('POST', `/api/browser/profiles/${id}/stop`), 30000); if (!r || r.status !== 200) console.log(`  · the hub's stop of ${id}: ${r && r.late ? 'no answer in 30 s' : (r && (r.err || `HTTP ${r.status}`))}`); }
  console.log(`  · the hub's own stop asked for ${ids.length} browser(s)`);
  return ids.length;
};
async function endLeg() {
  // B-1279 (主开发 r8502): the product's own closing road first, while the hub lives; then the held end
  if (hubStop) { try { await hubStop(); } catch (e) { console.log(`  · the hub's stop could not be asked: ${e && e.message}`); } }
  endDone = endAll();
  const names = (xs) => { const n = {}; for (const c of xs) n[c] = (n[c] || 0) + 1; return Object.entries(n).map(([c, k]) => `${c} ×${k}`).join(', ') || 'none'; };
  console.log(`    the leg's end: ${endDone.ended.signalled.length} process(es) the run held ended by pid + start time (${names(endDone.ended.signalled.map((x) => x.kind))}; ${endDone.ended.hard.length} by the hard signal) — ${endDone.v.line}`);
  ok(endDone.v.standing.length === 0, `r1100: the leg ENDS WHAT IT STARTED — THE END's OWN VERDICT (B-1279, 主开发 r8222): ${endDone.v.line}`, JSON.stringify(endDone.v.standing.map((x) => `${x.pid} (${x.kind}, from ${x.from})`)));
}

// the collector: a white grid page with a "Pricing" link that reports its own viewport, the link's box and every press
const vps = new Map(), clicks = [];
const page = (n) => `<!doctype html><meta name=viewport content="width=device-width,initial-scale=1"><title>fit ${n}</title><style>html,body{margin:0;height:100%;overflow:hidden;background:#fff}body{background-image:linear-gradient(#bbb 1px,transparent 1px),linear-gradient(90deg,#bbb 1px,transparent 1px);background-size:50px 50px}#pr{position:absolute;left:20px;top:80px;font:18px sans-serif;padding:6px 10px;background:#eef;color:#224}</style><a id=pr href="#pricing">Pricing</a><script>const N=${JSON.stringify(n)};const rep=(p)=>fetch(p,{cache:'no-store'}).catch(()=>{});const vp=()=>{const r=document.getElementById('pr').getBoundingClientRect();rep('/vp?n='+N+'&w='+innerWidth+'&h='+innerHeight+'&dpr='+devicePixelRatio+'&lx='+r.left+'&ly='+r.top+'&lw='+r.width+'&lh='+r.height);};addEventListener('load',vp);addEventListener('resize',vp);setInterval(vp,1000);addEventListener('mousedown',(e)=>rep('/click?n='+N+'&x='+e.clientX+'&y='+e.clientY+'&t='+(e.target&&e.target.id||'')));</script>`;
const col = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/page') { res.setHeader('Content-Type', 'text/html'); res.end(page(u.searchParams.get('n') || '')); return; }
  const q = (k) => Number(u.searchParams.get(k));
  if (u.pathname === '/vp') vps.set(u.searchParams.get('n'), { w: q('w'), h: q('h'), dpr: q('dpr'), link: { x: q('lx'), y: q('ly'), w: q('lw'), h: q('lh') }, at: Date.now() });
  if (u.pathname === '/click') clicks.push({ n: u.searchParams.get('n'), x: q('x'), y: q('y'), t: u.searchParams.get('t'), at: Date.now() });
  res.statusCode = 204; res.end();
});
const CP = await freePort(); await new Promise((r) => col.listen(CP, '127.0.0.1', r));
process.on('exit', () => { try { col.close(); } catch { } });
const PAGE = (n) => `http://127.0.0.1:${CP}/page?n=${n}`;

const D = path.join(ROOT, 'd'); const BIN = path.join(D, 'bin'); const ENVS = path.join(D, 'envs'); fs.mkdirSync(BIN, { recursive: true }); fs.mkdirSync(ENVS, { recursive: true });
const SID = crypto.randomUUID();
const init = JSON.stringify({ type: 'system', subtype: 'init', session_id: SID, cwd: D, model: 'claude-fable-5', apiKeySource: 'none', tools: [], mcp_servers: [] });
fs.writeFileSync(path.join(BIN, 'claude'), `#!/bin/sh\ncase " $* " in *" --output-format "*) ${envWriteLine(ENVS)}; sleep 1; printf '%s\\n' '${init}'; exec cat > "${ENVS}/$$.stdin";; esac\necho '2.1.281 (Claude Code)'\n`, { mode: 0o755 });

await (async () => {
  wt = path.join(ROOT, 'wt');
  execFileSync('git', ['-C', repo, 'worktree', 'add', '--detach', wt, 'HEAD'], { stdio: 'ignore', env: gitEnvFrom(process.env) });
  for (const f of ['src', 'public', 'server.js', 'package.json', 'data/bin']) { execFileSync('rm', ['-rf', path.join(wt, f)]); execFileSync('cp', ['-r', path.join(repo, f), path.join(wt, f)]); }
  fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
  const PATHX = `${BIN}:${path.dirname(REAL_AB)}:${path.dirname(process.execPath)}:/usr/bin:/bin`;
  const baseEnv = driverEnv(Object.fromEntries(Object.entries(process.env).filter(([k, v]) => !k.startsWith('AGENT_BROWSER_') && (!k.startsWith('VIBESPACE_') || k === CSP_REPORTS_ENV) && k !== 'WAYLAND_DISPLAY' && k !== 'DISPLAY')), { roots: [ROOT, XDG], tmp: RUN_TMP });
  Object.assign(baseEnv, { PATH: PATHX, CLAUDE_CMD: path.join(BIN, 'claude'), HOME, XDG_RUNTIME_DIR: XDG, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '' });   // B-1279: the run's own runtime folder
  const PORT = await freePort(), CDP = await freePort();
  hubStop = () => hubStopAll(async (method, p) => { const res = await fetch(`http://127.0.0.1:${PORT}${p}`, { method }); let json = null; try { json = await res.json(); } catch { } return { status: res.status, json }; });   // B-1279: its own hub's stop
  let journal = '';
  const srv = spawn('node', ['server.js'], { cwd: wt, env: { ...baseEnv, ...VNC_ENV, PORT: String(PORT), HOST: '127.0.0.1' }, stdio: ['ignore', 'pipe', 'pipe'] });
  procs.add(srv); hubSrv = srv;
  holdTick = setInterval(() => { try { holdHub(); } catch { /* the next tick reads again */ } }, 1000); holdTick.unref();   // B-1279: the hub's records, read while what they name lives
  srv.stdout.on('data', (d) => { journal += d; }); srv.stderr.on('data', (d) => { journal += d; });
  if (!ok(verdictOf(await until(() => journal.includes('Ready.'), 60000)), 'the worktree server booted (the real agent-browser on its PATH, headless config)', journal.slice(-600))) return;
  const wsMain = new WebSocket(`ws://127.0.0.1:${PORT}/ws`);
  const msgs = []; wsMain.on('message', (d) => { try { msgs.push(JSON.parse(d)); } catch { } });
  await new Promise((r, e) => { wsMain.on('open', r); wsMain.on('error', e); });
  const created = [];
  process.on('exit', () => { try { for (const id of created) wsMain.send(JSON.stringify({ type: 'kill', sessionId: id })); } catch { } });
  async function newSession(tag, name) {
    const envBefore = new Set(fs.readdirSync(ENVS));
    const n0 = msgs.filter((m) => m.type === 'created').length;
    wsMain.send(JSON.stringify({ type: 'create', backend: 'claude', mode: 'chat', cwd: D, cols: 80, rows: 24, reqId: 'fit-' + tag, name }));
    await until(() => msgs.filter((m) => m.type === 'created').length > n0, 20000);
    const c = msgs.filter((m) => m.type === 'created').at(-1);
    created.push(c.sessionId);
    // 主开发 r13186 (pick 4's box row 3300): the file that holds THIS conversation's own id and names, never the first new file the
    // moment it exists (the stand-in wrote by a redirection: the file stood EMPTY before env filled it). A file without them is said.
    const ownLook = () => ownEnvLook(ENVS, c.sessionId, { before: envBefore, names: [...OWN_NAMES, 'AGENT_BROWSER_SESSION'] });
    await until(() => ownLook().file !== null, 15000);
    const look = ownLook();
    if (!ok(look.file !== null, `the conversation's own environment (${tag}): written whole by its stand-in, taken by its own id and names`, lookWords(look))) return null;
    const senv = look.env;
    const pairs = Object.fromEntries(Object.entries(senv).filter(([k]) => k.startsWith('AGENT_BROWSER_')));
    const vb = (args, timeout = 120000) => new Promise((resolve) => { execFile(process.execPath, [path.join(wt, 'data/bin/vibespace-browser'), ...args], { env: { ...baseEnv, ...pairs, VIBESPACE_API: senv.VIBESPACE_API, VIBESPACE_SESSION_TOKEN: senv.VIBESPACE_SESSION_TOKEN }, timeout, encoding: 'utf8' }, (err, stdout, stderr) => { holdHub(); resolve({ ok: !err, stdout: String(stdout || ''), stderr: String(stderr || '') }); }); });   // B-1279: held after every command
    return { sessionId: c.sessionId, name, pairs, vb };
  }
  // ── the client chrome: one browser, a DESKTOP page and (later) a PHONE page ──
  const chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', `--user-data-dir=${path.join(ROOT, 'client')}`, '--window-size=1920,1080', 'about:blank'], { stdio: 'ignore', env: { ...driverEnv({ ...baseEnv, NO_AT_BRIDGE: '1' }, { roots: [ROOT, XDG], tmp: RUN_TMP, home: path.join(ROOT, 'client-home') }), DBUS_SESSION_BUS_ADDRESS: 'disabled:' } });
  procs.add(chrome); clientChrome = chrome;
  let first = null;
  for (let i = 0; i < 120 && !first; i++) { try { first = (await (await fetch(`http://127.0.0.1:${CDP}/json`)).json()).find((t) => t.type === 'page'); } catch { } if (!first) await sleep(250); }
  if (!ok(!!first, 'the client chrome exposed a page target')) return;
  holdHub();   // B-1279: the client Chrome's own children, read while it lives
  async function attachCdp(target) {
    const cdp = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 256 * 1024 * 1024 });
    await new Promise((r) => cdp.on('open', r));
    let seq = 0; const pend = new Map();
    cdp.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
    const send = (method, params = {}) => new Promise((r) => { const id = ++seq; pend.set(id, r); cdp.send(JSON.stringify({ id, method, params })); });
    const evaluate = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || 'eval threw'); return r.result?.result?.value; };
    return { cdp, send, evaluate, close: () => { try { cdp.close(); } catch { } } };
  }
  async function bootApp(C, { width, height, dsf, mobile = false }) {
    await C.send('Page.enable'); await C.send('Runtime.enable');
    await C.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: dsf, mobile });
    if (mobile) await C.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await C.send('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
    await C.send('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
    const up = await until(() => C.evaluate('!!(window.app && window.app.wm && window.app.sidebar)'), 40000, 250);
    if (up) await C.evaluate('window.app.ready');
    return up;
  }
  /** Pixel census of an element's box: the fraction of DARK pixels (the pane's own background; the page is a white grid). */
  const census = async (C, sel, tag = '') => {
    const r = await C.evaluate(`(() => { const c = ${sel}; const b = c.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; })()`);
    const shot = await C.send('Page.captureScreenshot', { format: 'png', clip: { x: r.x, y: r.y, width: r.w, height: r.h, scale: 1 } });
    if (process.env.VS_FIT_SHOTS && shot.result && shot.result.data) { try { fs.mkdirSync(process.env.VS_FIT_SHOTS, { recursive: true }); fs.writeFileSync(path.join(process.env.VS_FIT_SHOTS, `census-${tag || Date.now()}.png`), Buffer.from(shot.result.data, 'base64')); } catch { } }
    return C.evaluate(`(async () => { const img = new Image(); img.src = 'data:image/png;base64,' + ${JSON.stringify(shot.result && shot.result.data || '')}; await img.decode(); const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight; const x = c.getContext('2d'); x.drawImage(img, 0, 0); const W = c.width, H = c.height; const d = x.getImageData(0, 0, W, H).data; let dark = 0, n = 0, lastLight = -1; for (let yy = 0; yy < H; yy += 2) { let rowLight = 0; for (let xx = 0; xx < W; xx += 2) { const i = (yy * W + xx) * 4; const l = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; n++; if (l < 90) dark++; else rowLight++; } if (rowLight > (W / 2) * 0.9) lastLight = yy; } return { W, H, dark: dark / n, lastLightRow: lastLight }; })()`);
  };
  const liveQ = (C, sid) => (js) => C.evaluate(`(() => { const w = [...window.app.wm.windows.values()].filter((x) => x.type === 'browser-live' && x._browserLive && x._browserLive.state().sessionId === ${JSON.stringify(sid)})[0]; const L = w && w._browserLive; ${js} })()`);
  const canvasSel = (sid) => `[...window.app.wm.windows.values()].filter((x) => x.type === 'browser-live' && x._browserLive && x._browserLive.state().sessionId === ${JSON.stringify(sid)})[0]._browserLive.el().querySelector('.browser-live-canvas')`;

  // ═══ ① DESKTOP: the split pane's picture IS the pane ═══
  console.log('— ① desktop: the first browse opens the live view beside the chat; the split pane\'s picture IS the pane');
  const Dk = await attachCdp(first);
  if (!ok(verdictOf(await bootApp(Dk, { width: 1920, height: 1080, dsf: 1 })), 'the desktop client booted (1920×1080)')) return;
  const s1 = await newSession('d', 'fit-desktop');
  if (!s1) return;
  await Dk.evaluate(`(() => { window.app.attachSession(${JSON.stringify(s1.sessionId)}, 'fit-desktop', ${JSON.stringify(D)}, { mode: 'chat', backend: 'claude' }); return true; })()`);
  ok(verdictOf(await until(() => Dk.evaluate(`[...window.app.wm.windows.values()].some((x) => x.type === 'chat' && window.app.sessions.get(x.id) && window.app.sessions.get(x.id).sessionId === ${JSON.stringify(s1.sessionId)})`), 15000)), 'the conversation\'s chat window is open on the desktop');
  // the chat window 1406×962 inside the workspace (so the split's live pane — its canvas — is ~700×900)
  const sizeHost = async (w, h) => Dk.evaluate(`(() => { const cw = [...window.app.wm.windows.values()].find((x) => x.type === 'chat' && window.app.sessions.get(x.id) && window.app.sessions.get(x.id).sessionId === ${JSON.stringify(s1.sessionId)}); const host = cw._tabChain ? window.app.wm.windows.get(cw._tabChain.tabs[0]) : cw; const el = host.element; host.gridBounds = null; el.style.left = '20px'; el.style.top = '10px'; el.style.width = '${w}px'; el.style.height = '${h}px'; for (const id of (cw._tabChain ? cw._tabChain.tabs : [cw.id])) { const x = window.app.wm.windows.get(id); x && x.onResize && x.onResize(); } return true; })()`);
  await sizeHost(1406, 962);
  const o1 = await s1.vb(['open', PAGE('d1')]);
  if (!o1.ok && /exited early|DevToolsActivePort|crash|exit code|Missing X server/i.test(o1.stderr + o1.stdout)) { skip(`the real chromium did not launch here: ${(o1.stderr || o1.stdout).replace(/\s+/g, ' ').slice(0, 200)}`); return; }
  if (!ok(gateOf(o1.ok) && verdictOf(await until(() => vps.has('d1'), 20000)), '`vibespace-browser open` started the conversation\'s own (headless) browser on the grid page', (o1.stderr || o1.stdout).slice(0, 300))) return;
  const L1 = liveQ(Dk, s1.sessionId);
  ok(verdictOf(await until(() => L1('return !!L && L.isBound()'), 8000)), 'the live view was BORN beside the chat (a split) — the desktop auto-bind');
  await sizeHost(1406, 962);
  /** Wait until the view's picture equals its canvas (the page is the pane) and return the facts. */
  const fitted = async (L, n, ms = 15000) => {
    let last = null;
    const good = await until(async () => {
      last = await L(`const c = L.el().querySelector('.browser-live-canvas').getBoundingClientRect(); const g = L.geometry(); const s = L.state(); return { cw: Math.round(c.width), ch: Math.round(c.height), picW: g && g.picW, picH: g && g.picH, cssW: g && g.cssW, cssH: g && g.cssH, src: g && g.source, fit: s.fit, chip: s.fitChip };`);
      const v = vps.get(n);
      return last && last.picW && Math.abs(last.picW - last.cw) <= 2 && Math.abs(last.picH - last.ch) <= 2 && v && Math.abs(v.w - last.cw) <= 2 && Math.abs(v.h - last.ch) <= 2;
    }, ms, 150);
    return { good, last, page: vps.get(n) };
  };
  const f1 = await fitted(L1, 'd1');
  // lane browser-resume C: the TAB ROW (between the strip and the bar) shows whenever the browser has tabs — its height comes off
  // the pane's (2.369.199 integration: 856 px measured beside the ~29 px row); the bound is on the pane plus that row
  const TAB_ROW_H = `const r = L.el().querySelector('.browser-live-tabrow'); return r && getComputedStyle(r).display !== 'none' ? Math.round(r.getBoundingClientRect().height) : 0;`;
  const tabRowH = await L1(TAB_ROW_H);
  ok(gateOf(f1.good) && f1.last.cw >= 690 && f1.last.cw <= 710 && f1.last.ch + tabRowH >= 880 && f1.last.ch + tabRowH <= 920, `the split pane is ${f1.last && f1.last.cw}×${f1.last && f1.last.ch} (+ the tab row's ${tabRowH} px): the frame is ${f1.last && f1.last.picW}×${f1.last && f1.last.picH} and the page's own viewport ${f1.page && f1.page.w}×${f1.page && f1.page.h} (±2 px) — the picture IS the pane`, JSON.stringify(f1));
  ok(gateOf(f1.last) && gateOf(f1.last.fit) && f1.last.fit.state === 'fitted' && !f1.last.chip, 'the bridge says "fitted" for THIS pane — and a fitted page needs no chip', JSON.stringify(f1.last && f1.last.fit));
  const c1 = await census(Dk, canvasSel(s1.sessionId), 'desktop-fitted');
  ok(c1.dark < 0.01, `PIXEL CENSUS of the ${c1.W}×${c1.H} pane: ${(c1.dark * 100).toFixed(2)} % dark — no band under the page`, JSON.stringify(c1));
  // CONTROL: the view stops voting (a hidden report, its own reports held) ⇒ nobody visible ⇒ after the grace the page is back at its own size — the pre-fix picture
  await L1(`const ws = L.ws(); if (!ws.__s4) { const o = ws.send.bind(ws); ws.send = (d) => { if (window.__s4NoFit && /"type":"fit"/.test(String(d))) return; o(d); }; ws.__s4 = true; } const p = L.state().pane; L.send({ type: 'fit', width: p.width, height: p.height, dpr: 1, visible: false }); window.__s4NoFit = true; return true;`);
  const restored = await until(() => vps.get('d1') && vps.get('d1').w === 1280, FIT.RESTORE_AFTER_MS + 8000, 200);
  await until(() => L1('const g = L.geometry(); return g && g.picW === 1280'), 5000, 150);
  await sleep(500);
  const c0 = await census(Dk, canvasSel(s1.sessionId), 'desktop-control');
  ok(gateOf(restored) && c0.dark > 0.25, `CONTROL: nobody votes ⇒ after the ${FIT.RESTORE_AFTER_MS} ms grace the page is back at its own ${vps.get('d1') && vps.get('d1').w}×${vps.get('d1') && vps.get('d1').h} and the same census measures ${(c0.dark * 100).toFixed(1)} % dark — the band the study saw ("只占窗格上面一截")`, JSON.stringify({ restored, c0, page: vps.get('d1') }));
  await L1('window.__s4NoFit = false; const p = L.state().pane; L.send({ type: "fit", width: p.width, height: p.height, dpr: 1, visible: true }); return true;'); // the view's own report is deduped (it last said "visible" itself) — say it again through its socket
  const f1b = await fitted(L1, 'd1');
  ok(verdictOf(f1b.good), `…the view votes again ⇒ fitted back to ${f1b.last && f1b.last.cw}×${f1b.last && f1b.last.ch}`, JSON.stringify(f1b));
  // a resize re-fits
  await sizeHost(1206, 760);
  const f1c = await fitted(L1, 'd1');
  ok(gateOf(f1c.good) && Math.abs(f1c.last.cw - f1b.last.cw) > 50, `a RESIZE re-fits: the pane is now ${f1c.last && f1c.last.cw}×${f1c.last && f1c.last.ch} and so are the frame and the page (${f1c.page && f1c.page.w}×${f1c.page && f1c.page.h})`, JSON.stringify(f1c));

  // ═══ verify r1: a DESKTOP SWITCH hides the view (visibility:hidden on the window element — no resize, no visibilitychange) ⇒ it stops voting (it kept voting before: the page stayed the hidden pane's size, no restore) ═══
  console.log('— verify r1 (A): a desktop switch hides the view');
  const deskA = await Dk.evaluate('window.app.desktopManager.activeDesktopId');
  const deskB = await Dk.evaluate(`window.app.desktopManager.createDesktop('verify second')`);
  await Dk.evaluate(`window.app.desktopManager.switchTo(${JSON.stringify(deskB)})`);
  const hid = await until(() => L1('const s = L.state(); return !!(s.fitSent && s.fitSent.visible === false);'), 3000, 100);
  const visA = await L1('return { fitSent: L.state().fitSent, onScreen: L.el().querySelector(".browser-live-canvas").checkVisibility({ visibilityProperty: true }), hiddenByDesktop: !![...window.app.wm.windows.values()].find((x) => x._browserLive === L)._hiddenByDesktop };');
  ok(verdictOf(hid), `after a desktop switch the view reports visible:false (${JSON.stringify(visA)})`, JSON.stringify(visA));
  const restoredB = await until(() => vps.get('d1') && vps.get('d1').w === 1280, FIT.RESTORE_AFTER_MS + 8000, 200);
  ok(verdictOf(restoredB), `…and with nobody voting the page is back at its own size after the grace (page ${JSON.stringify(vps.get('d1') && [vps.get('d1').w, vps.get('d1').h])})`);
  await Dk.evaluate(`window.app.desktopManager.switchTo(${JSON.stringify(deskA)})`);
  const f1d = await fitted(L1, 'd1');
  ok(verdictOf(f1d.good), `switching back ⇒ fitted again (${f1d.last && f1d.last.cw}×${f1d.last && f1d.last.ch}, page ${f1d.page && f1d.page.w})`, JSON.stringify(f1d));
  // CONTROL (the pre-fix client): the same view rebuilt WITHOUT the hider observer — MutationObserver absent while it is created,
  // so the guard's false branch IS the pre-fix code — keeps voting from the other desktop: visible stays true, no restore
  const reopenView = (noMO) => Dk.evaluate(`(() => { const sid = ${JSON.stringify(s1.sessionId)}; const L0 = [...window.app.wm.windows.values()].find((x) => x.type === 'browser-live' && x._browserLive && x._browserLive.state().sessionId === sid); const cw = [...window.app.wm.windows.values()].find((x) => x.type === 'chat' && window.app.sessions.get(x.id) && window.app.sessions.get(x.id).sessionId === sid); const syncId = L0 ? L0.id : 'win-blive-' + sid; if (L0) window.app.wm.closeWindow(L0.id); const hostId = cw._tabChain ? cw._tabChain.tabs[0] : cw.id; const MO = window.MutationObserver; if (${noMO}) window.MutationObserver = undefined; try { window.app.openBrowserLive({ sessionId: sid, syncId, intoChain: { hostId, split: true, side: 'right' } }); } finally { window.MutationObserver = MO; } return true; })()`);
  await reopenView(true);
  // the rebuilt view has SAID the size that it stands at before it is left. Its tab row comes a moment behind it and takes 41 px of the pane, and
  // its word of that waits FIT_REPORT_MS; the page still has the size of the view before, so `fitted` alone is content at once. Left in between, the
  // pre-fix client sends that waiting word from the other desktop, hidden, and the control has lost its scene (2.369.468: 695 said, 654 stood)
  const rowC = await until(async () => (await L1(TAB_ROW_H)) > 0, 10000, 100);
  const fc = await fitted(L1, 'd1');
  const saidC = await until(() => L1(`const f = L.state().fitSent, c = L.el().querySelector('.browser-live-canvas').getBoundingClientRect(); return !!f && f.visible === true && Math.abs(f.width - c.width) <= 1 && Math.abs(f.height - c.height) <= 1;`), 10000, 50);
  await Dk.evaluate(`window.app.desktopManager.switchTo(${JSON.stringify(deskB)})`);
  await sleep(3000);
  const visC = await L1('return { fitSent: L.state().fitSent, onScreen: L.el().querySelector(".browser-live-canvas").checkVisibility({ visibilityProperty: true }) };');
  await sleep(FIT.RESTORE_AFTER_MS + 2500);
  const pageC = vps.get('d1') && [vps.get('d1').w, vps.get('d1').h];
  ok(gateOf(rowC) && gateOf(fc.good) && gateOf(saidC) && gateOf(visC) && gateOf(visC.fitSent) && visC.fitSent.visible === true && visC.onScreen === false && gateOf(pageC) && pageC[0] !== 1280, `CONTROL: the view built without the hider observer (the pre-fix client) keeps reporting visible:true from the other desktop (${JSON.stringify(visC)}) and the page is never restored (still ${JSON.stringify(pageC)} after ${FIT.RESTORE_AFTER_MS + 2500} ms)`, JSON.stringify({ rowC, saidC, fc: fc.good, last: fc.last && [fc.last.cw, fc.last.ch], visC, pageC }));
  await Dk.evaluate(`window.app.desktopManager.switchTo(${JSON.stringify(deskA)})`);
  await reopenView(false);
  const f1e = await fitted(L1, 'd1');
  ok(gateOf(f1e.good) && verdictOf(await L1('return !!L && L.isBound()')), `…the real view back in its split, fitted (${f1e.last && f1e.last.cw}×${f1e.last && f1e.last.ch})`, JSON.stringify(f1e));

  // ═══ ② THE BLANK PICTURE ═══
  console.log('— ② the blank picture: frames withheld after a navigation are said, never shown as the new page');
  await L1(`const ws = L.ws(); const orig = ws.onmessage; ws.onmessage = (ev) => { if (window.__s4Drop && /"type":"frame"/.test(String(ev.data))) return; orig.call(ws, ev); }; return true;`);
  await L1('window.__s4Drop = true; return true;');
  const tNav = Date.now();
  await s1.vb(['open', PAGE('d2')]);
  await until(() => vps.has('d2'), 15000);
  const w1 = await until(() => L1('const s = L.state(); return s.picture === "waiting" && s.pictureStale'), 6000, 100);
  const s2a = await L1('const s = L.state(); return { picture: s.picture, stale: s.pictureStale, text: s.statusText, dim: L.el().classList.contains("picture-stale"), url: s.url };');
  ok(gateOf(w1) && gateOf(/Waiting for a picture of the new page/.test(s2a.text)) && gateOf(s2a.dim) && verdictOf(/d2/.test(s2a.url)), `frames withheld after the agent's navigation: at ~2 s the view says "${s2a.text}" and dims the old picture (the URL says ${s2a.url})`, JSON.stringify(s2a));
  const n1 = await until(() => L1('return L.state().picture === "none"'), FIT.NO_PICTURE_MS + 4000, 200);
  const s2b = await L1('const s = L.state(); const re = L.el().querySelector(".browser-live-reconnect"); return { picture: s.picture, text: s.statusText, reconnect: re && re.style.display !== "none", folded: s.folded };');
  ok(gateOf(n1) && Date.now() - tNav >= FIT.NO_PICTURE_MS && gateOf(/No picture of the new page came in 10 s/.test(s2b.text)) && verdictOf(s2b.reconnect), `at 10 s: "${s2b.text}" with a Reconnect`, JSON.stringify(s2b));
  await L1('window.__s4Drop = false; L.el().querySelector(".browser-live-reconnect").click(); return true;');
  const back = await until(() => L1('const s = L.state(); return s.connected && s.frames >= 1 && s.picture === "ok" && !L.el().classList.contains("picture-stale")'), 10000, 150);
  ok(verdictOf(back), 'Reconnect ⇒ the picture of the new page, the words gone');
  // a hash navigation (no repaint — measured 0 frames on 0.38.1): the bridge asks for a fresh picture, the view never waits
  const fr0 = await L1('return L.state().frames');
  const tH = Date.now();
  let waited = false;
  await s1.vb(['eval', 'location.hash = "s4-' + Date.now() + '"; 1']);
  const gotFresh = await until(async () => { const s = await L1('const s = L.state(); return { f: s.frames, p: s.picture };'); if (s.p !== 'ok') waited = true; return s.f > fr0; }, 4000, 100);
  ok(gateOf(gotFresh) && !waited, `a hash navigation (no repaint): a fresh frame reached the view within ${Date.now() - tH} ms (the bridge asked the page) — it never said it was waiting`);

  // ═══ ③ TWO VIEWERS, THE HOLDER, THE AGENT'S OWN SIZE ═══
  console.log('— ③ two viewers at different sizes (the largest rules), the holder rules while driving, the agent\'s own size');
  const pane1 = (await fitted(L1, 'd2')).last;
  const nv = new WebSocket(`ws://127.0.0.1:${PORT}${S.STREAM_PATH}?session=${encodeURIComponent(s1.sessionId)}&profile=${encodeURIComponent(S.EPHEMERAL_REF)}`);
  const nvMsgs = []; nv.on('message', (d) => { try { const m = JSON.parse(d); if (m.type !== 'frame') nvMsgs.push(m); } catch { } });
  await new Promise((r) => nv.on('open', r));
  await until(() => nvMsgs.some((m) => m.type === 'hello'), 5000);
  const BIG = { width: 1300, height: 850 };
  nv.send(JSON.stringify({ type: 'fit', ...BIG, dpr: 1, visible: true }));
  const big = await until(() => vps.get('d2') && vps.get('d2').w === BIG.width && vps.get('d2').h === BIG.height, 12000, 150);
  await until(() => L1('const s = L.state(); return s.fitChip && s.fitChip.kind === "other" && L.geometry() && L.geometry().picW === 1300'), 6000, 150);
  const sB = await L1(`const s = L.state(); const d = L.drawn(); return { chip: s.fitChip, drawn: { w: d.width, h: d.height }, fit: s.fit, you: s.you };`);
  ok(gateOf(big) && gateOf(sB.chip) && sB.chip.kind === 'other' && verdictOf(/Sized for another window/.test(sB.chip.text)), `a second viewer's LARGER pane (${BIG.width}×${BIG.height}) rules: the page is ${vps.get('d2') && vps.get('d2').w}×${vps.get('d2') && vps.get('d2').h}; this view's chip says "${sB.chip && sB.chip.text}"`, JSON.stringify(sB));
  ok(sB.drawn.w > 0 && Math.abs(sB.drawn.w / sB.drawn.h - BIG.width / BIG.height) < 0.01, `…and this view LETTERBOXES it by the page's own aspect (drawn ${Math.round(sB.drawn.w)}×${Math.round(sB.drawn.h)}) — never stretched`, JSON.stringify(sB.drawn));
  await L1('L.send({ type: "takeover" }); return true;');
  await until(() => L1('return L.state().mode === "takeover" && L.state().mine'), 5000);
  const hold = await until(() => vps.get('d2') && Math.abs(vps.get('d2').w - pane1.cw) <= 2, 12000, 150);
  await until(() => L1('return !L.state().fitChip'), 4000, 150);
  ok(gateOf(hold) && !(await L1('return L.state().fitChip')), `this view TAKES OVER ⇒ the page follows the HOLDER's pane (${vps.get('d2') && vps.get('d2').w}×${vps.get('d2') && vps.get('d2').h}) though the other pane is larger; its chip is gone`, JSON.stringify(vps.get('d2')));
  await L1('L.send({ type: "handback" }); return true;');
  await until(() => vps.get('d2') && vps.get('d2').w === BIG.width, 12000, 150);
  nv.close();
  const alone = await until(() => vps.get('d2') && Math.abs(vps.get('d2').w - pane1.cw) <= 2, 12000, 150);
  ok(verdictOf(alone), 'handed back, the larger viewer leaves ⇒ the page is this pane\'s size again');
  // the agent's own viewport
  await s1.vb(['set', 'viewport', '800', '600']);
  await until(() => vps.get('d2') && vps.get('d2').w === 800, 10000, 150);
  const ag = await until(() => L1('const s = L.state(); return s.fitChip && s.fitChip.kind === "agent"'), 6000, 150);
  const sA = await L1('return L.state().fitChip');
  ok(gateOf(ag) && verdictOf(/800×600/.test(sA.text)), `the agent's own \`set viewport 800 600\` is respected: the chip says "${sA && sA.text}"`, JSON.stringify(sA));
  await sizeHost(1306, 820); await sleep(2000);
  ok(vps.get('d2').w === 800 && vps.get('d2').h === 600, `a resize while the agent owns the size changes nothing (the page stays ${vps.get('d2').w}×${vps.get('d2').h}; the view letterboxes)`);
  await L1('L.el().querySelector(".browser-live-fit").click(); return true;');
  const f3 = await fitted(L1, 'd2');
  ok(gateOf(f3.good) && !f3.last.chip, `"Fit the page to the window" (the chip) takes it back: the page is the pane again (${f3.page && f3.page.w}×${f3.page && f3.page.h})`, JSON.stringify(f3));
  // the desktop leaves (its viewers go) before the phone — a visible desktop view would out-vote the phone (the rule, by design)
  await Dk.send('Page.navigate', { url: 'about:blank' });
  await sleep(500);

  // ═══ ④ PHONE ═══
  console.log('— ④ the phone (390×844, DPR 3, touch): auto-open full screen, the page at the phone\'s width, the link, the pinch, the chip');
  const newT = await (await fetch(`http://127.0.0.1:${CDP}/json/new?about:blank`, { method: 'PUT' })).json();
  const Ph = await attachCdp(newT);
  if (!ok(verdictOf(await bootApp(Ph, { width: 390, height: 844, dsf: 3, mobile: true })), 'the phone client booted (390×844, DPR 3, touch)')) return;
  ok(verdictOf(await Ph.evaluate('window.app.isMobile === true')), 'the phone client is the ≤768 px layout (app.isMobile)');
  const s2 = await newSession('p', 'fit-phone a conversation with a long enough name to crowd the bar');
  if (!s2) return;
  await Ph.evaluate(`(() => { window.app.attachSession(${JSON.stringify(s2.sessionId)}, ${JSON.stringify(s2.name)}, ${JSON.stringify(D)}, { mode: 'chat', backend: 'claude' }); return true; })()`);
  const chatUp = await until(() => Ph.evaluate(`(() => { const cw = [...window.app.wm.windows.values()].find((x) => x.type === 'chat' && window.app.sessions.get(x.id) && window.app.sessions.get(x.id).sessionId === ${JSON.stringify(s2.sessionId)}); return !!cw && window.app.wm.activeWindowId === cw.id; })()`), 15000);
  ok(verdictOf(chatUp), 'the conversation\'s chat is the window on the phone\'s screen');
  const L2 = liveQ(Ph, s2.sessionId);
  const o2 = await s2.vb(['open', PAGE('p1')]);
  ok(gateOf(o2.ok) && verdictOf(await until(() => vps.has('p1'), 20000)), 'the agent\'s first browse (the real binary)', (o2.stderr || o2.stdout).slice(0, 300));
  let toast = '', shown = null, tb = null;
  // the live view's own canvas is ON SCREEN and fills the phone's width (in a split chain the pane lives in the host's element)
  const auto = await until(async () => {
    const t = await Ph.evaluate(`[...document.querySelectorAll('.global-toast')].map((x) => x.textContent).join(' | ')`); if (/The agent opened its browser/.test(t)) toast = t;
    if (toast && !tb) tb = await Ph.evaluate(`(() => { const t = [...document.querySelectorAll('.global-toast')].find((x) => /The agent opened its browser/.test(x.textContent)); if (!t) return null; const b = t.querySelector('.global-toast-body').getBoundingClientRect(); return { w: Math.round(b.width), h: Math.round(b.height), toast: Math.round(t.getBoundingClientRect().width) }; })()`);
    shown = await Ph.evaluate(`(() => { const w = [...window.app.wm.windows.values()].find((x) => x.type === 'browser-live' && x._browserLive && x._browserLive.state().sessionId === ${JSON.stringify(s2.sessionId)}); if (!w) return null; const c = w._browserLive.el().querySelector('.browser-live-canvas'); const r = c.getBoundingClientRect(); return { vis: c.checkVisibility({ visibilityProperty: true }), w: Math.round(r.width), h: Math.round(r.height), chatVis: (() => { const cw = [...window.app.wm.windows.values()].find((x) => x.type === 'chat' && window.app.sessions.get(x.id) && window.app.sessions.get(x.id).sessionId === ${JSON.stringify(s2.sessionId)}); const m = cw && cw.element.querySelector('.chat-message-list'); return !!(m && m.checkVisibility({ visibilityProperty: true })); })() }; })()`);
    return !!(shown && shown.vis && shown.w >= 380 && !shown.chatVis && toast);
  }, 10000, 100);
  // verify r1: ANOTHER conversation's split host (the desktop leg's chat + live view) is on this phone too — it is not displayed
  // (only the active window is), so the active host sits at the workspace top, never pushed below the screen by a sibling
  const stack = await Ph.evaluate(`(() => { const ws = document.getElementById('workspace').getBoundingClientRect(); const wins = [...document.querySelectorAll('#workspace .window')].map((el) => ({ split: el.classList.contains('tab-split'), active: el.classList.contains('window-active'), disp: getComputedStyle(el).display, top: Math.round(el.getBoundingClientRect().top) })); return { wsTop: Math.round(ws.top), wins, shown: wins.filter((w) => w.disp !== 'none').length, splitHosts: wins.filter((w) => w.split).length, activeTop: (wins.find((w) => w.active) || {}).top }; })()`);
  ok(stack.splitHosts >= 2 && stack.shown === 1 && stack.activeTop === stack.wsTop, `two split hosts on the phone (this conversation's and the desktop leg's): only the ACTIVE one is displayed and it sits at the workspace top (${stack.activeTop} = ${stack.wsTop}; ${stack.shown} shown of ${stack.wins.length}) — an inactive split host no longer pushes the active window off the screen`, JSON.stringify(stack));
  // CONTROL: the pre-fix rule (every split host displayed) put back on the phone for one measurement ⇒ more than one host shown and
  // the active one pushed below the workspace top
  const stackCtl = await Ph.evaluate(`(() => { const st = document.createElement('style'); st.id = 's4-presplit'; st.textContent = '@media (max-width: 768px) { .window.tab-split { display: flex !important; } }'; document.head.appendChild(st); const ws = document.getElementById('workspace').getBoundingClientRect(); const wins = [...document.querySelectorAll('#workspace .window')].map((el) => ({ active: el.classList.contains('window-active'), disp: getComputedStyle(el).display, top: Math.round(el.getBoundingClientRect().top) })); st.remove(); return { wsTop: Math.round(ws.top), shown: wins.filter((w) => w.disp !== 'none').length, activeTop: (wins.find((w) => w.active) || {}).top }; })()`);
  ok(stackCtl.shown >= 2 && stackCtl.activeTop > stackCtl.wsTop, `CONTROL: the pre-fix rule displays ${stackCtl.shown} windows and pushes the active one to y = ${stackCtl.activeTop} (the workspace top is ${stackCtl.wsTop}) — the second conversation's live view off the screen`, JSON.stringify(stackCtl));
  ok(gateOf(auto) && verdictOf(/Back to the chat/.test(toast)), `the live view OPENED BY ITSELF on the first browse, full screen (${shown && shown.w}×${shown && shown.h}, the chat behind it) — the toast: "${toast.slice(0, 110)}"`, JSON.stringify({ auto, toast, shown }));
  const f4 = await fitted(L2, 'p1', 20000);
  // 2.369.198: on a failure the bridge's own fit lines ride the evidence (the .197 heavy red said `why: headed-floor` on a headless browser and nothing else)
  const fitLines = () => journal.split('\n').filter((l) => /\[browser-live\].*(fit|floor|picture|viewport)/i.test(l)).slice(-12).join('\n');
  ok(gateOf(f4.good) && f4.last.cw >= 380 && f4.last.cw <= 390, `the page renders at the PHONE's width: the pane ${f4.last && f4.last.cw}×${f4.last && f4.last.ch}, the page ${f4.page && f4.page.w}×${f4.page && f4.page.h} (the study: 1280 wide in a 260 px strip)`, JSON.stringify(f4) + '\n    bridge: ' + fitLines().replace(/\n/g, '\n    bridge: '));
  ok(gateOf(tb) && tb.w >= 150, `the auto-open toast is legible on the phone (its words ${tb ? tb.w + '×' + tb.h : 'never measured'} px in a ${tb && tb.toast} px toast — a left:50% stack squeezed them into one word per line)`, JSON.stringify(tb));
  // the toast is transient chrome over the picture, not the picture: cleared before the census
  await Ph.evaluate(`(() => { for (const t of document.querySelectorAll('.global-toast')) t.remove(); return true; })()`);
  const c4 = await census(Ph, canvasSel(s2.sessionId), 'phone');
  ok(c4.dark < 0.01, `pixel census of the phone's pane: ${(c4.dark * 100).toFixed(2)} % dark — the picture fills it`, JSON.stringify(c4));
  // the link, drawn at its own size
  const link = vps.get('p1').link;
  const dr = await L2('const d = L.drawn(); const g = L.geometry(); return { left: d.left, top: d.top, width: d.width, height: d.height, cssW: g.cssW, cssH: g.cssH };');
  const k = dr.width / dr.cssW;
  const lw = link.w * k;
  ok(lw >= 40 && Math.abs(k - 1) < 0.02, `the "Pricing" link is drawn ${lw.toFixed(0)} px wide on the phone (the page ${link.w.toFixed(0)} px × ${k.toFixed(3)}) — the study measured 20 px`, JSON.stringify({ link, dr }));
  const clickAt = async (C, x, y) => { await C.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y }); await C.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 }); await C.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 }); };
  await L2('L.send({ type: "takeover" }); return true;');
  await until(() => L2('return L.state().mode === "takeover" && L.state().mine'), 5000);
  const before = clicks.length;
  await clickAt(Ph, dr.left + (link.x + link.w / 2) * k, dr.top + (link.y + link.h / 2) * k);
  await until(() => clicks.length > before, 4000, 50);
  const cl = clicks.slice(before).find((c) => c.n === 'p1');
  ok(gateOf(cl) && cl.t === 'pr', `a click on the drawn link reaches the LINK on the page (${cl ? `(${cl.x},${cl.y}) on "${cl.t}"` : 'nothing'})`, JSON.stringify(clicks.slice(before)));
  // a second finger while driving is refused with a hint
  const pt = (x, y, id) => ({ x, y, id, radiusX: 2, radiusY: 2, force: 1 });
  await Ph.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [pt(150, 400, 1)] });
  await Ph.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [pt(150, 400, 1), pt(250, 400, 2)] });
  await Ph.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await sleep(300);
  const hint = await Ph.evaluate(`[...document.querySelectorAll('.global-toast')].map((x) => x.textContent).join(' | ')`);
  ok(gateOf(/Pinch-zoom works while you watch/.test(hint)) && (await L2('return L.state().zoom.s')) === 1, 'in takeover a second finger is refused with a hint (no zoom)', hint.slice(0, 200));
  await L2('L.send({ type: "handback" }); return true;');
  await until(() => L2('return L.state().mode === "watch"'), 5000);
  // the pinch in watch mode
  const cr = await L2('const c = L.el().querySelector(".browser-live-canvas").getBoundingClientRect(); return { left: c.left, top: c.top, width: c.width, height: c.height };');
  // a VERTICAL pinch just below the link (the content under the fingers' midpoint stays under it — the link stays in view)
  const cx = dr.left + (link.x + link.w / 2) * k, cy = dr.top + (link.y + link.h / 2) * k + 30;
  await Ph.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [pt(cx, cy - 30, 1)] });
  await Ph.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [pt(cx, cy - 30, 1), pt(cx, cy + 30, 2)] });
  for (let i = 1; i <= 5; i++) { await Ph.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [pt(cx, cy - 30 - 6 * i, 1), pt(cx, cy + 30 + 6 * i, 2)] }); await sleep(30); }
  await Ph.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await sleep(300);
  const z = await L2('const d = L.drawn(); return { zoom: L.state().zoom, drawnW: d.width };');
  ok(z.zoom.s > 1.8 && z.zoom.s < 2.2 && z.drawnW > dr.width * 1.8, `a two-finger PINCH in watch mode zooms the picture ×${z.zoom.s.toFixed(2)} (drawn ${Math.round(z.drawnW)} px wide)`, JSON.stringify(z));
  // a click in takeover maps THROUGH the zoom onto the link
  await L2('L.send({ type: "takeover" }); return true;');
  await until(() => L2('return L.state().mode === "takeover" && L.state().mine'), 5000);
  const dz = await L2('const d = L.drawn(); const g = L.geometry(); return { left: d.left, top: d.top, width: d.width, cssW: g.cssW };');
  const kz = dz.width / dz.cssW;
  const lx = dz.left + (link.x + link.w / 2) * kz, ly = dz.top + (link.y + link.h / 2) * kz;
  const inView = lx > cr.left && lx < cr.left + cr.width && ly > cr.top && ly < cr.top + cr.height;
  const b2 = clicks.length;
  if (inView) await clickAt(Ph, lx, ly);
  await until(() => clicks.length > b2, 4000, 50);
  const cl2 = clicks.slice(b2).find((c) => c.n === 'p1');
  ok(gateOf(inView) && gateOf(cl2) && cl2.t === 'pr' && Math.abs(cl2.x - (link.x + link.w / 2)) <= 3, `under the ×${kz.toFixed(2)} zoom a click where the link is DRAWN lands on the link (${cl2 ? `(${cl2.x},${cl2.y})` : 'nothing'} vs its centre ${(link.x + link.w / 2).toFixed(0)},${(link.y + link.h / 2).toFixed(0)}) — taps map through the transform`, JSON.stringify({ inView, lx, ly, cr, cl2 }));
  await L2('L.send({ type: "handback" }); L.setZoom({ s: 1, tx: 0, ty: 0 }); return true;');
  // the chip, inside the visible bar
  await Ph.evaluate(`(() => { const cw = [...window.app.wm.windows.values()].find((x) => x.type === 'chat' && window.app.sessions.get(x.id) && window.app.sessions.get(x.id).sessionId === ${JSON.stringify(s2.sessionId)}); window.app.goToWinId(cw.id); return true; })()`);
  const barQ = `const cw = [...window.app.wm.windows.values()].find((x) => x.type === 'chat' && window.app.sessions.get(x.id) && window.app.sessions.get(x.id).sessionId === ${JSON.stringify(s2.sessionId)}); const bar = cw && cw.element.querySelector('.chat-status-bar'); const chip = bar && bar.querySelector('.chat-status-browser');`;
  // B-737b (2026-11-20): THE PHONE'S BAR FOLDS since 2.369.263 (src/lib/title-chips.js phoneBarFold: search · model · a waiting
  // turn · health · billing never fold; every other chip in bar order while it fits, the rest behind ⋯). The S4 legs measured the
  // older SCROLLING bar (the chip sticky inside it, swiped to both ends) and were red from then on (int348; the box run of 2.369.413:
  // «the phone's chat status bar carries the chip» ✗ ×3), hidden by the suite's own skip wherever the real driver is absent.
  // THE LAW NOW (lane mask-value-shape, the strip's step two — it supersedes the fold): the phone bar is the strip's TWO rows and
  // folds NOTHING (no ⋯), so the "Agent browser" chip is in its row, INSIDE the visible bar (never off-screen: the study's x≈403
  // of 390), and the bar never overflows sideways. Every fact judged is printed, green or red.
  const chipFacts = () => Ph.evaluate(`(() => { ${barQ} if (!bar) return { bar: false }; const more = bar.querySelector(':scope > [data-chip="more"]'); const b = bar.getBoundingClientRect(); const box = (el) => { if (!el) return null; const q = el.getBoundingClientRect(); return { l: Math.round(q.left), r: Math.round(q.right), w: Math.round(q.width), top: Math.round(q.top), h: Math.round(q.height) }; }; const c = chip ? chip.getBoundingClientRect() : null; return { bar: true, vw: window.innerWidth, barBox: [Math.round(b.left), Math.round(b.right)], chip: !!chip, folded: !!chip && chip.classList.contains('chat-status-folded'), open: bar.classList.contains('chat-status-open'), shown: !!c && c.width > 0, inside: !!c && c.width > 0 && c.left >= b.left - 1 && c.right <= b.right + 1 && c.right <= window.innerWidth + 1, chipBox: box(chip), more: !!more && more.getBoundingClientRect().width > 0, moreInside: !!more && (() => { const q = more.getBoundingClientRect(); return q.width > 0 && q.left >= b.left - 1 && q.right <= b.right + 1 && q.right <= window.innerWidth + 1; })(), moreBox: box(more), overflow: Math.round(bar.scrollWidth - bar.clientWidth), text: chip ? chip.textContent.trim().slice(0, 60) : null, font: chip ? getComputedStyle(chip).fontFamily.slice(0, 40) : null }; })()`);
  const findable = (f) => !!f && !!f.chip && f.shown && f.inside && !f.more && !f.folded && f.overflow <= 0;
  const phoneChip = async (lang) => {
    const ready = await until(async () => findable(await chipFacts()), 20000, 200);
    const rest = await chipFacts();
    console.log(`    ${lang} — the chip at rest: ${JSON.stringify(rest)}`);
    ok(gateOf(ready) && verdictOf(findable(rest)), `${lang}: the phone's chat status bar carries the "Agent browser" chip in its row, INSIDE the bar ${JSON.stringify(rest.chipBox)} (the bar ${JSON.stringify(rest.barBox)}, the screen ${rest.vw}) — nothing behind ⋯ (${rest.more ? 'a ⋯ is drawn' : 'no ⋯'}), no sideways overflow (${rest.overflow} px) — "${rest.text}" (${rest.font})`, rest);
    return findable(rest) ? rest : null;
  };
  {
    const seen = await phoneChip('en');
    if (seen) {
      // CONTROL: the chip drawn past the bar's edge (the S4 study's off-screen chip) — the inside check reads it and goes RED
      await Ph.evaluate(`(() => { const s = document.createElement('style'); s.id = 'b737b-off'; s.textContent = '.chat-status-bar > .chat-status-browser { position: relative !important; left: 420px !important; }'; document.head.appendChild(s); return true; })()`);
      const ctl = await chipFacts();
      await Ph.evaluate(`(() => { document.getElementById('b737b-off').remove(); return true; })()`);
      console.log(`    CONTROL — the chip pushed past the bar: ${JSON.stringify(ctl)}`);
      ok(gateOf(ctl.shown) && !ctl.inside, `CONTROL: the chip drawn 420 px past its place is OUTSIDE the visible bar ${JSON.stringify(ctl.chipBox)} (the bar ${JSON.stringify(ctl.barBox)}) — the inside check goes RED`, ctl);
    }
  }
  // ═══ verify r1: the chip census under zh / ja with DejaVu Sans forced (the .185 pattern — the runner's fallback font) ═══
  console.log('— verify r1 (D): the chip under zh / ja, DejaVu Sans forced');
  await Ph.send('Page.addScriptToEvaluateOnNewDocument', { source: `document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = 'body, .chat-status-bar, .chat-status-bar * { font-family: "DejaVu Sans" !important; }'; document.head.appendChild(st); });` });
  for (const lang of ['zh', 'ja']) {
    await Ph.evaluate(`(() => { localStorage.setItem('vibespace.lang', ${JSON.stringify(lang)}); return 1; })()`);
    if (!ok(verdictOf(await bootApp(Ph, { width: 390, height: 844, dsf: 3, mobile: true })), `${lang}: the phone client rebooted`)) continue;
    await Ph.evaluate(`(() => { window.app.attachSession(${JSON.stringify(s2.sessionId)}, ${JSON.stringify(s2.name)}, ${JSON.stringify(D)}, { mode: 'chat', backend: 'claude' }); return true; })()`);
    await until(() => Ph.evaluate(`(() => !![...window.app.wm.windows.values()].find((x) => x.type === 'chat' && window.app.sessions.get(x.id) && window.app.sessions.get(x.id).sessionId === ${JSON.stringify(s2.sessionId)}))()`), 10000, 100);
    await Ph.evaluate(`(() => { const cw = [...window.app.wm.windows.values()].find((x) => x.type === 'chat' && window.app.sessions.get(x.id) && window.app.sessions.get(x.id).sessionId === ${JSON.stringify(s2.sessionId)}); if (cw) window.app.goToWinId(cw.id); return true; })()`);
    await phoneChip(lang);
  }
  // cleanup of this leg's browsers: the sessions' own `close`, then the reaper by evidence (endLeg, below the leg)
  // r1100: DON'T START WHAT IT WON'T USE — a `close` goes to the real driver only for a browser the hub says is RUNNING (its own
  // answer, no driver call): a driver command to a stopped browser spawns a daemon to answer it (0.38.1 — kb-bugfix «A LIVE VIEW
  // STARTED BROWSERS»), and an ephemeral browser can be stopped by its idle time before the leg's end
  for (const s of [s1, s2]) {
    let st = null; try { st = await (await fetch(`http://127.0.0.1:${PORT}/api/browser/session/${s.sessionId}`)).json(); } catch { }
    const eph = st && st.ephemeral, live = !!(eph && eph.live);
    console.log(`    the leg's end: ${s.name}'s own browser ${eph ? eph.state + (live ? ' — closed by its own `close`' : ' — not running: no `close` is sent (it would start a driver to answer)') : 'unread — no `close` is sent (the reaper ends what is left)'}`);
    if (live) await s.vb(['close'], 30000).catch(() => { });
  }
  Dk.close(); Ph.close();
  try { for (const id of created) wsMain.send(JSON.stringify({ type: 'kill', sessionId: id })); } catch { }
  await sleep(1200);
  try { wsMain.close(); } catch { }
})().catch((e) => ok(false, 'the real-rung leg threw', e && (e.stack || e.message)));
await endLeg();

done();
