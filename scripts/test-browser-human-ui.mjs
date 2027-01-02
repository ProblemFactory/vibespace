#!/usr/bin/env node
// BROWSE YOURSELF (B-6ae8) — THE REAL LEGS (heavy). The owner (2026-09-28): "我能自己打开一个浏览器 profile 用它浏览吗" —
// and his model ("我其实也相当于是一个 agent 而已"): one profile = one Chrome shared by every conversation on it, each on
// its own tab, and the user is ONE MORE HOLDER with his OWN tab — nothing of any agent is paused when he browses. This
// suite drives the REAL stack (a scratch server with its own data/, HOME, XDG root; a fake claude; the REAL
// agent-browser 0.38.1 and its installed Chrome; a headless Chrome as the viewer) through the product's own surfaces:
//   (a) the Agent browser panel's row → Browse yourself (a real click) ⇒ his window drives at once (the badge "You are
//       browsing"), the caret in the ADDRESS field; a local page typed there and loaded (the page's own report is the
//       oracle); a real click into its textarea, keys + an IME commit of 6 CJK characters typed EXACTLY;
//   (b) the conversation already on that browser keeps working the whole time: its commands answer, its tab keeps its
//       page (his address row navigates HIS tab only — U3 on the real product), nothing is paused or interrupted;
//   (b2) lane browser-resume C (the owner's ruling 3) — TABS on the REAL 0.38.1 through the shipped CLI: the agent's `tab
//       list` names its own tab (current) and only COUNTS the rest — his page never in it; `tab close` / `tab <id>` of HIS
//       tab refused `not_your_tab` (his tab still in Chrome's own list); `tab new` + `tab close` of its own; its current
//       tab closed ⇒ its next verb `[tab_gone]` with this tool's way out; `tab <id>` back to its own; his window's tab row
//       marks his tab `you` and the agent's `other` (no control on it), his only tab has no ✕;
//   (c) Close (the bar's button, a real click) ⇒ his window closes, HIS tab is gone from Chrome's own target list, the
//       agent's stays, the browser keeps running (the SAME Chrome pid); Browse yourself again ⇒ JOIN (the same pid);
//   (d) his session is in the Sessions list (holder user, recorded, ended `released`) with his acts — the typed words
//       never stored (a length only) — and the replay window opens on it by his key;
//   (e) Quit the whole browser ⇒ the confirm NAMES the conversation that loses its tab; confirmed, the browser stops,
//       his window offers Browse again, the conversation's next command opens the browser again;
//   (f) the end bar at 360 px on a touch device in en / zh / ja: every bar item on one line inside the bar (lane I's
//       fold rule), the address field usable, the Keyboard button shown while he drives, ja never “ ”.
//   (e2) verify r2 — his Chrome dies under his page (SIGKILL) and the server's tick heals the browser: his window says his
//       browsing ended and offers Browse again (never a window driving a dead tab), the conversation is told `tab_gone`
//       naming `tab new` (lane H's rule, unchanged), Browse again drives a new tab of the healed browser;
//   verify r2 (the owner's option A, "有提醒就行"): on a profile whose tabs its agents share, ONE line at the top of his
//       window says they can also see and drive this tab — under the address row, above the page, a keyed chip patched in
//       place when the digest says "separate tabs" (hidden) and back; in en / zh / ja on the phone.
//   (a2) lane passkey-browse-yourself (the owner 2026-10-30 in «自己浏览», «还是没有 passkey 提示»): his page (his address row)
//       waits for a passkey ⇒ HIS window shows the banner a conversation's live view shows; a real click on its Cancel ends
//       HIS page's request (the page sees AbortError) and the banner goes.
//   (g) B-b56d (the owner's ruling B, 2026-11-18): a profile ONLY THE PERSON browses (their press launched it — the watch is theirs) and a
//       stand-in site on the LOOPBACK (two ports: two origins for Chrome's Basic cache — no name mapping, never a real site) that asks for
//       an HTTP sign-in ⇒ VibeSpace's form in THE PERSON'S window, naming who asks (its realm drawn as text); their Sign in commits the
//       page (the site saw their answer), their Cancel commits the site's own 401 body; a page with no challenge loses no request
//       while the hook is armed (every one reaches the site once); the typed password is in no journal line and no data file;
//       law 8 (主开发 15:42Z): the page-load numbers with the hook armed and with none, a stall placed in the hub's loop
//       (SIGSTOP of this suite's own scratch hub) while a request is paused, and the hub ENDED mid-pause (Chrome releases the
//       request by itself) — the LAST step of the suite: the hub is gone after it.
// SKIPs (with the reason) without dtach, the real agent-browser at the tree's declared floor or newer (src/browser-verbs.js
// AGENT_BROWSER_CLI.floor, r2876) + an installed Chrome, or a viewer chrome.
// Scratch only (/tmp/vs-browseself-<pid>): never ~/.agent-browser (the machine's own Chrome serves both the agent's
// browser and the viewer), never `close --all`, never the production data/.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { spawn, execFileSync, execFile } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch, freePort, ONBOARDED_SOURCE, vncEnv, endRootedProcesses, relayBroadcastJs, CHROME_QUIET, driverArgs, chromeNamesProgram } from './scratch.mjs';
import { idOf, endId } from './lib/ends-by-identity.mjs'; // 主开发 r5980: a suite signals a process only by its pid AND its start time
import { createHeld, holdBrowserRecords, holdSessionMetas, holdVncRecord, holdDesktopRecords, endHeld, holdSocketDaemons, verdict as endVerdict, withoutSession, armSignalEnd, verdictJudged, boundedStop, askDriverDaemon, driverSocketRoot, sameProcess, tiedUnder, SESSION_NAMES, driverEnv, nameRoad } from './lib/keeper-record-ends.mjs';   // B-1279 (主开发 r8217 / r8222): the run's own facts, ended by identity
import { launchChrome as doorLaunchChrome, waitPortFile } from './cdp-page-target.mjs'; import { DRIVER } from './scratch.mjs';   // the ONE sentence a driver-less skip begins with (主开发 r2095)
import { verdictOf, gateOf } from './lib/check.mjs';
import { envWriteLine, ownEnvLook, lookWords, OWN_NAMES } from './lib/stand-in-env.mjs';   // 主开发 r13186: the stand-in's environment, written whole and taken by its conversation's own names
import { zhSays } from './lib/zh-words.mjs';   // what the page says in Chinese, by its English: a name that changes everywhere at once changes here with it
// B-1279 (主开发 r9624): a temp folder of the run's OWN for every start through the one scrub — under the start's own root,
// private, removed with the suite (never the machine's shared temp folder)
const ownTmp = (r) => { const d = path.join(String(r), 'run-tmp'); fs.mkdirSync(d, { recursive: true, mode: 0o700 }); return d; };
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const F = require('../src/browser-facts.js');
const HM = require('../src/browser-human.js');
const AB_ROW = require('../src/browser-verbs.js').AGENT_BROWSER_CLI, { driverAtLeast: abAtLeast } = require('../src/browser-attach.js');   // the tree's ONE driver version row, never a version typed here (r2876)
const { WebSocket } = require('ws');

let pass = 0, fail = 0, skipped = 0;
const ok = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (extra ? '\n    ' + String(extra).slice(0, 900) : '')); } return !!c; };
const skip = (n) => { skipped++; console.log('  ⊘ SKIP ' + n); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (pred, ms, every = 50) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await pred(); if (v) return v; await sleep(every); } return pred(); };
const T0 = Date.now();
const ROOT = scratch('browseself');
try { fs.rmSync(ROOT, { recursive: true }); } catch { }
fs.mkdirSync(ROOT, { recursive: true });
const procs = new Set();
// B-1279 (主开发 r8217 / r8222): EVERY KIND this suite starts, by a fact the run holds — never a listing of the machine's processes.
// - the hub (its handle) and its own tree, read while it lives; the suite's own Chromes by their handles with their own children;
// - the hub keeper's records (its data/browser-profiles.json, tied by the socket folder under ROOT — its HOME and XDG root are
//   under it): each driver daemon with its process group, the browser it recorded, and their children read while they live (the product's own stop leaves no crash handler
//    — lane bl-vault's row one, 主开发 r8502 (a child read while the browser lives is the net));
// - the desktop keeper's records (data/desktop-apps.json: xpra and its Xvfb, each app, by their recorded pids and starts, with
//   their trees — K4/K6), the VNC keeper's (data/vnc.json, this run's display and port) and each conversation's session meta
//   (data/session-meta: wrapper, child, the session keeper as the wrapper's parent while it lives — K7).
// Held every second while the hub lives (a browser the legs or the keeper end between two commands is held while it lived), after
// every CLI command and session made, and at the end: read BEFORE the hub is ended (by its handle: nothing it runs can start
// another after), read once more, ended by identity, then the shared narrowed end over ROOT; the suite's own verdict line
// counts what still stands (r8222 (3)).
let hubSrv = null, endDone = null, holdTick = null, hubEndedBy = null;   // B-1279 (主开发 r8537 F5): a leg that ends the hub itself names itself in hubEndedBy
const hubLives = () => !!hubSrv && !hubEndedBy && hubSrv.exitCode === null && hubSrv.signalCode === null;   // B-1279 (主开发 r8677): a hub the suite still holds, alive
const saidOnce = new Set();
const held = createHeld({ say: (m) => { if (!saidOnce.has(m)) { saidOnce.add(m); console.error(`  ${m}`); } } });
const ROAD = nameRoad(held, "the hub's own stop of every browser its keeper names (hubStopAll): before section (g), and, after leg (g1) ends the hub, through a second hub on the same install");   // B-1279 (主开发 r8789): the product road that ends every browser this run starts, named before any starts
const holdKid = (c, kind) => { const id = c && c.pid && c.exitCode === null && c.signalCode === null ? idOf(c.pid) : null; if (id) { held.add(id, kind, 'its handle'); held.addTree(id, kind, 'its handle'); } };
const holdHub = () => {
  for (const p of procs) holdKid(p, p === hubSrv ? 'the hub' : 'the suite\'s own child');
  if (!hubSrv) return;
  const data = [path.join(INST, 'data')], say = (e) => console.error(`  keeper-record-ends: ${e && e.message}`);
  try { holdBrowserRecords(held, ROOT, data); } catch (e) { say(e); }
  try { holdDesktopRecords(held, ROOT, data); } catch (e) { say(e); }
  try { holdVncRecord(held, ROOT, data, { display: VNC.VIBESPACE_VNC_DISPLAY, port: VNC.VIBESPACE_VNC_PORT }); } catch (e) { say(e); }
  try { holdSessionMetas(held, ROOT, data); } catch (e) { say(e); }
};
// B-1279 (主开发 r8677): each conversation's OWN driver daemon — the shipped CLI the suite runs starts the real driver, which runs the
// conversation's own session daemon on a named profile (its session name in the profile's namespace, idle 0): in no hub tree, no
// keeper record, no session meta. Named by the DRIVER's own launch-free word (askDriverDaemon) for each lease the hub's store names on
// a browser that runs (the store through no link), after each CLI command and at the end, as the sibling test-browser-live-input does.
// A lease already held is asked again only once its daemon is gone; one that answered «none» not again within 3 s unless forced
const BPL = require('../src/browser-profiles.js'), leasesAsked = new Map();
const holdLeases = (force = false, timeoutMs = 15000) => {
  if (!REAL_AB || !hubSrv) return;
  const store = path.join(INST, 'data', 'browser-profiles.json');
  if (!fs.existsSync(store)) return;
  if (!tiedUnder(store, ROOT)) { held.leave(`the store ${store} is a link or reached through one (refused by name): its leases were not asked`); return; }
  let reg = null; try { reg = JSON.parse(fs.readFileSync(store, 'utf8')); } catch { reg = null; }
  if (!reg || !Array.isArray(reg.leases)) { held.leave(`the store ${store} has no leases list: its conversations' daemons were not asked`); return; }
  for (const l of reg.leases) {
    const rec = l && reg.browsers && reg.browsers[l.profileId];
    if (!l || !l.browserKey || !rec || !(Number(rec.pid) > 1)) continue;   // no browser of the profile runs: no conversation's daemon on it
    if (!rec.ns || !rec.socketDir) { held.leave(`the record of ${l.profileId} names no namespace or socket root: the lease of ${l.browserKey} was not asked`); continue; }
    const key = `${l.profileId}|${l.browserKey}`, was = leasesAsked.get(key);
    if (was && (was.id ? sameProcess(was.id) : (!force && Date.now() - was.at < 3000))) continue;
    try {
      const id = askDriverDaemon(held, { bin: REAL_AB, env: { ...env, AGENT_BROWSER_SOCKET_DIR: driverSocketRoot(rec.socketDir, rec.ns), AGENT_BROWSER_NAMESPACE: rec.ns, AGENT_BROWSER_SESSION: BPL.sessionNameFor(l.browserKey) }, roots: [ROOT], timeoutMs, what: `the lease of ${l.browserKey} on ${l.profileId}` });
      leasesAsked.set(key, { id, at: Date.now() });
    } catch (e) { console.error(`  keeper-record-ends: ${e && e.message}`); }
  }
};
function endAll() {
  if (holdTick) clearInterval(holdTick);
  try { holdHub(); } catch { /* best effort */ }
  try { holdLeases(true, 3000); } catch (e) { console.error(`  the leases' ask: ${e && e.message}`); }   // B-1279 (主开发 r8677): each driver ask bounded at 3 s here (the end's own budget)
  for (const p of [...procs].reverse()) { try { p.kill('SIGKILL'); } catch { } }   // the suite's Chromes and the hub by their handles, after their trees were read
  try { holdHub(); } catch { /* best effort */ }   // what the hub recorded in its last moment, read once more
  let ended = { signalled: [], hard: [] };
  try { holdSocketDaemons(held, { bin: REAL_AB, env: Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('AGENT_BROWSER_') && !k.startsWith('VIBESPACE_'))), roots: [ROOT].filter((r) => r && fs.existsSync(r)) }); } catch (e) { console.error(`  the end's ask by socket: ${e && e.message}`); }   // B-1279 (主开发 r8679 / r8693): the end asks the driver only where a daemon's own socket stands, before it ends what it holds
  try { ended = endHeld(held); } catch (e) { console.error(`  the held end: ${e && e.message}`); }
  try { endRootedProcesses(ROOT); } catch (e) { console.error(`  the shared end: ${e && e.message}`); }
  return { ended, v: endVerdict(held) };
}
function cleanup() {
  if (!endDone) endDone = endAll();
  const spin = (ms) => { const x = Date.now(); while (Date.now() - x < ms) { /* synchronous: this runs inside 'exit' */ } };
  for (let i = 0; i < 4 && fs.existsSync(ROOT); i++) { try { fs.rmSync(ROOT, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); } catch { } spin(250); try { endRootedProcesses(ROOT); } catch { } }
}
process.on('exit', cleanup);
armSignalEnd(() => { cleanup(); return endDone; });   // B-1279 (主开发 r8537): the signals run the same end under the shared road and print its verdict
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
const done = async () => {
  // B-1279 (主开发 r8502): the product's own closing road first, while the hub lives; then the held end
  // B-1279 (主开发 r8537 F5 / r8677): asked only of the hub the suite still holds alive — never of a port a hub it ended (or that died) once listened on
  if (!endDone && hubLives()) { try { await hubStopAll(api); } catch (e) { console.log(`  · the hub's stop could not be asked: ${e && e.message}`); } }
  else if (!endDone && hubSrv && !hubEndedBy) console.log(`  · the hub ended by itself (exit ${hubSrv.exitCode}, signal ${hubSrv.signalCode}): no stop is asked of its port — the identity end by its own records is the road`);
  else if (!endDone && hubEndedBy) console.log(`  · the hub was ended by ${hubEndedBy} (its own measure): no stop is asked of its port — the identity end by the hub's own records, read while it lived, is the road for what it named`);
  // B-1279 (主开发 r8222 (3)): the suite's own end and its verdict — what the run named, and what of it still stands
  if (!endDone) {
    endDone = endAll();
    console.log(`the end: ${endDone.ended.signalled.length} process(es) the run held ended by pid + start time (${endDone.ended.hard.length} by the hard signal) — ${endDone.v.line}`);
    // B-737b: a run that started no process names none — its verdict is then said, never counted (a skipped run vouches for nothing);
    // B-1279 (主开发 r8537): unless the hub ran with the real driver — a run that then named nothing is red; the road it took is said
    const vj = verdictJudged(endDone.v, { ranDriver: !!hubSrv && !!REAL_AB }), road = hubEndedBy ? ` (the hub ended by ${hubEndedBy}: the identity end by its records was the road)` : '';
    if (vj.judged) ok(vj.pass, vj.text + road, endDone.v.standing.map((x) => `${x.pid} (${x.kind}, from ${x.from})`)); else console.log(vj.text + road);
  }
  console.log(`\n(${Math.round((Date.now() - T0) / 1000)} s)`);
  console.log(fail ? `\n${fail} FAILED (${pass} passed${skipped ? ', ' + skipped + ' skipped' : ''})` : `\nALL PASS (${pass}${skipped ? ', ' + skipped + ' skipped' : ''})`);
  cleanup(); await sleep(1500); cleanup();
  process.exit(fail ? 1 : 0);
};

// ── the machine's facts ──
const REAL_AB = (() => { try { const noAbEnv = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('AGENT_BROWSER_') && !k.startsWith('VIBESPACE_'))); const r = F.binaryResolver('agent-browser', noAbEnv); return r ? r() : null; } catch { return null; } })();
let abVer = null; if (REAL_AB) { try { abVer = execFileSync(REAL_AB, ['--version'], { env: driverEnv(process.env, { tmp: ownTmp(ROOT), roots: [ROOT], home: path.join(ROOT, 'probe-home'), runnerNames: false }), encoding: 'utf8', timeout: 10000 }).trim(); } catch { } }   // B-1279 (主开发 r8939 (2)/(3)): through the one scrub, a home under the run's own folder, none of the runner's names
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p)) || null;
const dtachOk = (() => { try { execFileSync('dtach', ['--help'], { stdio: 'ignore' }); return true; } catch (e) { return e && e.status !== undefined && e.code !== 'ENOENT'; } })();
if (!CHROME) { skip('no viewer chrome (google-chrome / chromium) — the suite never downloads one'); await done(); }
if (!dtachOk) { skip('dtach is not installed — a local session cannot be created'); await done(); }
if (!REAL_AB || !abVer || !abAtLeast(abVer, AB_ROW.floor)) { skip(`${DRIVER.skip} the real agent-browser is not resolvable at the tree's floor ${AB_ROW.floor} or newer (${REAL_AB || 'none'} ${abVer || ''})`); await done(); }

/** A throwaway headless Chrome (the VIEWER) with its own profile under ROOT; → { port, close }. */
async function launchChrome(bin, { name, args = [], url = 'about:blank' } = {}) {
  const ud = path.join(ROOT, 'ud-' + name);
  const ch = doorLaunchChrome(bin, [...CHROME_QUIET, '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${ud}`, '--no-first-run', '--no-default-browser-check', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--disable-background-networking', '--disable-component-update', '--disable-sync', '--password-store=basic', ...args, url], { stdio: ['ignore', 'ignore', 'pipe'], env: { ...driverEnv(process.env, { roots: [ROOT], tmp: path.join(ROOT, 'tmp'), home: path.join(ROOT, 'viewer-home'), runnerNames: false }), NO_AT_BRIDGE: '1' } });   // B-1279 (主开发 r8537 F4): never the session's bus, displays, runtime or temp folders
  procs.add(ch);
  let port = null, buf = '';
  ch.stderr.on('data', (d) => { buf += d; const m = /DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)/.exec(buf); if (m) port = Number(m[1]); }); await waitPortFile(ud, { child: ch, polls: 60 });
  await until(() => port, 15000, 50);
  return { port, proc: ch, close: () => { try { ch.kill('SIGTERM'); } catch { } } };
}
/** One CDP connection to a page target. */
async function cdpPage(port, pick) {
  let t = null;
  for (let i = 0; i < 100 && !t; i++) { try { const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); t = list.find((x) => x.type === 'page' && pick(x)); } catch { } if (!t) await sleep(100); }
  if (!t) return null;
  const ws = new WebSocket(t.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
  await new Promise((r, e) => { ws.on('open', r); ws.on('error', e); });
  let id = 0; const pend = new Map();
  ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
  const call = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (expr) => { const r = await call('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result && r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || 'eval threw'); return r.result && r.result.result ? r.result.result.value : undefined; };
  return { ws, call, ev, target: t, close: () => { try { ws.close(); } catch { } } };
}

// ═══ THE WORLD ═══════════════════════════════════════════════════════════════
const VNC = await vncEnv();
/** The quiet test page a browser shows: an input + a textarea; it reports its state every 120 ms to the collector. */
const innerPage = (n) => `<!doctype html><meta charset=utf-8><title>page ${n}</title><style>html,body{margin:0;background:#fff;font:16px sans-serif}
#a{position:absolute;left:20px;top:20px;width:300px;height:40px;font-size:18px;box-sizing:border-box}
#b{position:absolute;left:20px;top:80px;width:420px;height:120px;font-size:16px;box-sizing:border-box}</style>
<input id=a autocomplete=off><textarea id=b></textarea>
<script>const N=${JSON.stringify(n)};const b=document.getElementById('b'),a=document.getElementById('a');setInterval(()=>fetch('/st',{method:'POST',body:JSON.stringify({n:N,a:a.value,b:b.value,act:document.activeElement&&document.activeElement.id}),keepalive:true}).catch(()=>{}),120);</script>`;

const D = path.join(ROOT, 'w'); const INST = path.join(D, 'i'), HOME = path.join(D, 'h'), XDG = path.join(D, 'x'), BIN = path.join(D, 'b'), ENVS = path.join(D, 'e'), CWD = path.join(D, 'c');
for (const d of [INST, path.join(HOME, '.agent-browser'), BIN, ENVS, CWD]) fs.mkdirSync(d, { recursive: true });
fs.mkdirSync(XDG, { recursive: true, mode: 0o700 });
for (const f of ['src', 'public', 'server.js', 'package.json', 'data/bin']) fs.cpSync(path.join(REPO, f), path.join(INST, f), { recursive: true });
fs.symlinkSync(path.join(REPO, 'node_modules'), path.join(INST, 'node_modules'));
// the agent's browser: the machine's own Chrome — agent-browser falls back to it with an empty scratch HOME (how U1 / U3
// were measured); nothing of ~/.agent-browser is read (no download, no profile, no socket)
fs.writeFileSync(path.join(HOME, '.agent-browser', 'config.json'), JSON.stringify({ headed: false, args: driverArgs('--no-sandbox', '--disable-blink-features=AutomationControlled', '--disable-gpu', '--disable-gpu-shader-disk-cache') }));
const SID = crypto.randomUUID();
const hook = JSON.stringify({ type: 'system', subtype: 'hook_started', session_id: SID, hook_name: 'SessionStart' });
const init = JSON.stringify({ type: 'system', subtype: 'init', session_id: SID, cwd: CWD, model: 'claude-fable-5', apiKeySource: 'none', tools: [], mcp_servers: [] });
fs.writeFileSync(path.join(BIN, 'claude'), `#!/bin/sh\ncase " $* " in *" --output-format "*) ${envWriteLine(ENVS)}; sleep 1; printf '%s\\n%s\\n' '${hook}' '${init}'; exec cat > "${ENVS}/$$.stdin";; esac\necho '2.1.281 (Claude Code)'\n`, { mode: 0o755 });
const reports = new Map();
// lane passkey-browse-yourself: a page that starts a passkey ceremony at load (rpId localhost — loopback only) and reports its outcome
const PK_PAGE = `<!doctype html><meta charset=utf-8><title>pk</title><p>Verifying it's you — use your passkey</p><script>let st='pending';const ch=new Uint8Array(32);crypto.getRandomValues(ch);navigator.credentials.get({publicKey:{challenge:ch,rpId:'localhost',userVerification:'preferred',timeout:120000}}).then(()=>{st='ok'},(e)=>{st=e.name});setInterval(()=>fetch('/st',{method:'POST',body:JSON.stringify({n:'pk',a:st,b:'',act:''}),keepalive:true}).catch(()=>{}),150);</script>`;
// B-b56d (g): the stand-in site — /auth asks for an HTTP Basic sign-in (realm with markup in it: a site's own text), answers the
// right one with a page that reports in, and the 401's own body reports `refused`; /plain + /img: a page with no challenge whose
// every request is counted
const PWG = ['b56d', 'Heavy', 'Pw'].join(''); // letters and digits: typed key by key
const hits = new Map();
const reportPage = (n, o) => `<!doctype html><meta charset=utf-8><title>${n}</title><p>${n}</p><script>fetch('/st',{method:'POST',body:JSON.stringify(Object.assign({n:${JSON.stringify(n)}},${JSON.stringify(o)})),keepalive:true});</script>`;
const GIF = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');
// LAW 8 (主开发 15:42Z): /gate waits on /go (released by the suite) and then starts a /chain of page loads; each chain page reports
// its own Navigation Timing (requestStart − fetchStart holds the pause before the request leaves Chrome) and loads the next by itself
const seen8 = []; // B-b56d cure (5): the ORDER of the hub's resume and the request reaching the site
const gates = new Map(); const releaseGate = (n) => { const r = gates.get(n); gates.delete(n); if (r) { r.statusCode = 204; r.end(); } else gates.set(n, 'open'); };
const chainPage = (n, i, k) => `<!doctype html><meta charset=utf-8><title>${n}-${i}</title><script>addEventListener('load',()=>{const e=performance.getEntriesByType('navigation')[0];fetch('/st',{method:'POST',body:JSON.stringify({n:${JSON.stringify(n)}+'-'+${i},wait:+(e.requestStart-e.fetchStart).toFixed(1),total:+(e.responseEnd-e.startTime).toFixed(1)}),keepalive:true}).finally(()=>{if(${i}+1<${k})location.href='/chain?n='+encodeURIComponent(${JSON.stringify(n)})+'&i='+(${i}+1)+'&k='+${k};});});</script>`;
const col = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/auth') { // B-b56d (g)
    const n = u.searchParams.get('n') || '';
    if (String(req.headers.authorization || '') === 'Basic ' + Buffer.from('ann:' + PWG).toString('base64')) { res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.end(reportPage(n, { ok: true, user: 'ann' })); return; }
    res.statusCode = 401; res.setHeader('WWW-Authenticate', 'Basic realm="Lane <b>Realm</b>"'); res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.end(reportPage(n, { refused: true })); return;
  }
  if (u.pathname === '/plain') { const n = u.searchParams.get('n') || ''; hits.set(n, (hits.get(n) || 0) + 1); res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.end(`<!doctype html><meta charset=utf-8><title>${n}</title>${Array.from({ length: 12 }, (_, i) => `<img src="/img?n=${encodeURIComponent(n)}&i=${i}" width=1 height=1>`).join('')}<script>addEventListener('load',()=>fetch('/st',{method:'POST',body:JSON.stringify({n:${JSON.stringify(n)},loaded:true,imgs:[...document.images].filter((i)=>i.complete&&i.naturalWidth===1).length}),keepalive:true}));</script>`); return; }
  if (u.pathname === '/keys') { const n = u.searchParams.get('n') || ''; res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.end(`<!doctype html><meta charset=utf-8><title>keys ${n}</title><input id=k autofocus><script>let k=0;const N=${JSON.stringify(n)};const say=()=>fetch('/st',{method:'POST',body:JSON.stringify({n:N,keys:k}),keepalive:true});addEventListener('keydown',()=>{k++;say();},true);say();</script>`); return; } // its read (M1): a page that counts every key it is sent
  if (u.pathname === '/gate') { const n = u.searchParams.get('n') || '', k = Number(u.searchParams.get('k')) || 1; res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.end(`<!doctype html><meta charset=utf-8><title>gate ${n}</title><script>fetch('/st',{method:'POST',body:JSON.stringify({n:'gate-'+${JSON.stringify(n)}}),keepalive:true});fetch('/go?n='+encodeURIComponent(${JSON.stringify(n)})).then(()=>{location.href='/chain?n='+encodeURIComponent(${JSON.stringify(n)})+'&i=0&k='+${k};});</script>`); return; }
  if (u.pathname === '/go') { const n = u.searchParams.get('n') || ''; if (gates.get(n) === 'open') { gates.delete(n); res.statusCode = 204; res.end(); } else gates.set(n, res); return; }
  if (u.pathname === '/chain') { const n = u.searchParams.get('n') || '', i = Number(u.searchParams.get('i')) || 0, k = Number(u.searchParams.get('k')) || 1; seen8.push(`chain:${n}-${i}`); res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.end(chainPage(n, i, k)); return; }
  if (u.pathname === '/img') { const n = u.searchParams.get('n') || ''; hits.set(n, (hits.get(n) || 0) + 1); res.setHeader('Content-Type', 'image/gif'); res.end(GIF); return; }
  if (u.pathname === '/q') { res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.end(innerPage(u.searchParams.get('n') || '')); return; }
  if (u.pathname === '/pk') { const n = u.searchParams.get('n'), after = Number(u.searchParams.get('after')) || 0; let page = n ? PK_PAGE.split("n:'pk'").join('n:' + JSON.stringify(n)) : PK_PAGE; if (after > 0) page = page.split("let st='pending';").join("let st='before';").split('navigator.credentials.get(').join(`setTimeout(()=>{st='pending';navigator.credentials.get(`).split("(e)=>{st=e.name});").join(`(e)=>{st=e.name});},${after});`); res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.end(page); return; } // lane passkey-browse-yourself (r9294 (3): `n` names a second page's reports; r9325: `after` = the ask comes that many ms after the load, as a person's «use a passkey» comes after the page is shown)
  if (u.pathname === '/popopen') { const n = u.searchParams.get('n') || ''; res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.end(`<!doctype html><meta charset=utf-8><title>popopen</title><button id=b style="position:fixed;left:0;top:0;width:100%;height:100%;font-size:28px">Sign in with a passkey</button><script>b.onclick=()=>{window.open('/pk?n=pk-pop&after=2000','_blank');};fetch('/st',{method:'POST',body:JSON.stringify({n:${JSON.stringify(n)},a:'ready',b:'',act:''}),keepalive:true}).catch(()=>{});</script>`); return; } // r9294 (3): the person's page that opens a sign-in popup on their click
  if (u.pathname === '/st' && req.method === 'POST') { let b = ''; req.on('data', (d) => { b += d; }); req.on('end', () => { try { const o = JSON.parse(b); o.at = Date.now(); reports.set(o.n, o); } catch { } res.statusCode = 204; res.end(); }); return; }
  res.statusCode = 404; res.end();
});
const CP = await freePort(); await new Promise((r) => col.listen(CP, '127.0.0.1', r));
// B-b56d cure 3: a SECOND loopback port with the same handler — Cancel's own origin (Chrome's Basic cache is per origin); no name mapping
const col2 = http.createServer((req, res) => col.emit('request', req, res)); const CP2 = await freePort(); await new Promise((r) => col2.listen(CP2, '127.0.0.1', r));
const innerUrl = (n) => `http://127.0.0.1:${CP}/q?n=${encodeURIComponent(n)}`;
const innerUntil = (n, pred, ms = 6000) => until(() => { const r = reports.get(n); return r && pred(r) ? r : null; }, ms, 40);
const PORT = await freePort();
const env = driverEnv(Object.fromEntries(Object.entries(process.env).filter(([k, v]) => !k.startsWith('AGENT_BROWSER_') && !k.startsWith('VIBESPACE_') && !['WAYLAND_DISPLAY', 'DISPLAY', 'XDG_RUNTIME_DIR'].includes(k))), { roots: [ROOT], tmp: path.join(ROOT, 'tmp') });
for (const k of SESSION_NAMES) delete env[k]; env.TMPDIR = path.join(ROOT, 'tmp'); fs.mkdirSync(env.TMPDIR, { recursive: true, mode: 0o700 });   // B-1279 (主开发 r8677) with B-2241: none of the session's seven names, the run's own temp folder (its runtime folder and bus word below)
fs.symlinkSync(process.execPath, path.join(BIN, 'node')); // node by itself (never the whole directory it lives in — it may hold other agent CLIs)
// B-8695 (主开发 r4685 M1): the scratch hub's keeper takes the ATTACH road here (a real Chrome on its xpra display): the harness's
// own Chrome program, written into this world's folder and FIRST on the PATH this suite builds for the hub, puts the names rule first
const NP = chromeNamesProgram(path.join(ROOT, 'chrome-bin'), { PATH: `${BIN}:${path.dirname(REAL_AB)}:/usr/bin:/bin` });
Object.assign(env, { PATH: NP ? NP.env.PATH : `${BIN}:${path.dirname(REAL_AB)}:/usr/bin:/bin`, CLAUDE_CMD: path.join(BIN, 'claude'), HOME, XDG_RUNTIME_DIR: XDG, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', NO_AT_BRIDGE: '1', MESA_SHADER_CACHE_DISABLE: 'true', DBUS_SESSION_BUS_ADDRESS: 'disabled:' });
let journal = '';
// 主开发 r12184: the keeper's ATTACH line as it prints today — the profile's id, then the words (record 4037 took the label out of it).
// ONE needle for (g2)'s positive read and (g1)'s negative one: (g2), on a machine with a display, witnesses in the same run the form (g1) refuses.
const attachSaid = (pid) => journal.split('\n').some((l) => l.includes(`[browser] ${pid} started on the ATTACH road (`));
const bootHub = (port) => spawn(process.execPath, ['server.js'], { cwd: INST, env: { ...env, ...VNC, PORT: String(port), HOST: '127.0.0.1' }, stdio: ['ignore', 'pipe', 'pipe'] });   // B-1279 (主开发 r8789): the suite's ONE boot site, the second hub after (g1) boots through it
const srv = bootHub(PORT);
procs.add(srv); hubSrv = srv;
holdTick = setInterval(() => { try { holdHub(); } catch { /* the next tick reads again */ } }, 1000); holdTick.unref();   // B-1279: the hub's records, read while what they name lives
srv.stdout.on('data', (d) => { journal += d; }); srv.stderr.on('data', (d) => { journal += d; });
const booted = await until(() => journal.includes('Ready.'), 60000, 100);
if (!ok(verdictOf(booted), 'the scratch server booted (its own data/, HOME, XDG root; the real agent-browser on its PATH)', journal.slice(-800))) await done();
const api = async (method, p, body) => { const res = await fetch(`http://127.0.0.1:${PORT}${p}`, { method, headers: body !== undefined ? { 'Content-Type': 'application/json' } : {}, body: body !== undefined ? JSON.stringify(body) : undefined }); let json = null; try { json = await res.json(); } catch { } return { status: res.status, json }; };
// B-1279 (主开发 r8677): a closing ask of the product goes only to the hub the suite still holds alive, with the suite's own bound (30 s),
// said when it runs out, fails or answers other than 200; after a leg ended the hub it is not asked, and that is said
const hubAsk = async (method, p, what) => {
  if (!hubLives()) { console.log(`  · ${what}: not asked — the hub ${hubEndedBy ? 'was ended by ' + hubEndedBy : 'no longer runs'}; the identity end by its own records is the road`); return null; }
  const r = await boundedStop(api(method, p), what);
  if (r.ok && r.value && r.value.status !== 200) console.log(`  · ${what}: answered ${r.value.status}`);
  return r;
};
const wsMain = new WebSocket(`ws://127.0.0.1:${PORT}/ws`);
const msgs = []; wsMain.on('message', (d) => { try { msgs.push(JSON.parse(d)); } catch { } });
await new Promise((r, e) => { wsMain.on('open', r); wsMain.on('error', e); });
async function createSession(sname) {
  const envBefore = new Set(fs.readdirSync(ENVS));
  const n0 = msgs.filter((m) => m.type === 'created').length;
  wsMain.send(JSON.stringify({ type: 'create', backend: 'claude', mode: 'chat', cwd: CWD, cols: 80, rows: 24, reqId: 'r-' + sname, name: sname }));
  await until(() => msgs.filter((m) => m.type === 'created').length > n0, 20000);
  const created = msgs.filter((m) => m.type === 'created').at(-1);
  // 主开发 r13186 (pick 4's box row 3300, the same stand-in): the file that holds THIS conversation's own id and names — the two
  // names alone took a half-written file (VIBESPACE_API may come last in env's order). A file without them is said, never taken.
  const ownLook = () => ownEnvLook(ENVS, created.sessionId, { before: envBefore, names: [...OWN_NAMES, 'AGENT_BROWSER_SESSION'] });
  await until(() => ownLook().file !== null, 15000, 100);
  const look = ownLook();
  if (!ok(look.file !== null, `the conversation's own environment (${sname}): written whole by its stand-in, taken by its own id and names`, lookWords(look))) return null;
  const senv = look.env;
  const pairs = Object.fromEntries(Object.entries(senv).filter(([k]) => k.startsWith('AGENT_BROWSER_')));
  const vb = (args, timeout = 120000) => new Promise((resolve) => execFile(process.execPath, [path.join(INST, 'data/bin/vibespace-browser'), ...args], { env: { ...env, ...pairs, VIBESPACE_API: senv.VIBESPACE_API, VIBESPACE_SESSION_TOKEN: senv.VIBESPACE_SESSION_TOKEN, VIBESPACE_SESSION_CWD: CWD }, cwd: CWD, timeout, encoding: 'utf8' }, (err, stdout, stderr) => { holdHub(); try { holdLeases(); } catch { /* the next command asks again */ } resolve({ ok: !err, stdout: String(stdout || ''), stderr: String(stderr || '') }); }));   // B-1279: held after every command, the conversation's own daemon with it (主开发 r8677)
  holdHub();   // B-1279: the session's wrapper and keeper, held while they live
  return { sessionId: created.sessionId, vb };
}
// the VIEWER
const outer = await launchChrome(CHROME, { name: 'outer', args: ['--window-size=1920,1080', '--lang=en-US'] });
const bver = await (await fetch(`http://127.0.0.1:${outer.port}/json/version`)).json();
const bws = new WebSocket(bver.webSocketDebuggerUrl); await new Promise((r, e) => { bws.on('open', r); bws.on('error', e); });
let bid = 0; const bpend = new Map(); bws.on('message', (d) => { const m = JSON.parse(d); if (m.id && bpend.has(m.id)) { bpend.get(m.id)(m); bpend.delete(m.id); } });
const bcall = (method, params = {}) => new Promise((r) => { const i = ++bid; bpend.set(i, r); bws.send(JSON.stringify({ id: i, method, params })); });
/** A viewer PAGE of the app in its own window: `lang`, `size`, `touch` (a phone: touch emulation + hover none). */
async function page({ lang = 'en', size = [1920, 963], touch = false } = {}) {
  const createdId = (await bcall('Target.createTarget', { url: 'about:blank', newWindow: true })).result.targetId;
  const P = await cdpPage(outer.port, (x) => x.id === createdId);
  await P.call('Page.enable'); await P.call('Runtime.enable');
  await P.call('Emulation.setFocusEmulationEnabled', { enabled: true });
  await P.call('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  await P.call('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('vibespace.lang', ${JSON.stringify(lang)}); } catch {}` });
  await P.call('Emulation.setDeviceMetricsOverride', { width: size[0], height: size[1], deviceScaleFactor: 1, mobile: !!touch });
  if (touch) { await P.call('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }); await P.call('Emulation.setEmulatedMedia', { features: [{ name: 'hover', value: 'none' }, { name: 'pointer', value: 'coarse' }] }); }
  await P.call('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
  P.ready = await until(async () => { try { return await P.ev('!!(window.app && window.app.wm && window.app.sidebar)'); } catch { return false; } }, 60000, 250);
  if (P.ready) await P.ev('window.app.ready');
  /** Run `js` with `w` = this page's browsing window (the user's own) and `L` = its controller. */
  P.h = (js) => P.ev(`(() => { const w = [...window.app.wm.windows.values()].find((x) => x.type === 'browser-live' && x._browserLive && x._browserLive.isHuman && x._browserLive.isHuman()); const L = w && w._browserLive; ${js} })()`);
  P.rectOf = (sel) => P.ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null; })()`);
  const I = (params) => P.call('Input.dispatchMouseEvent', params);
  P.clickAt = async (x, y) => { await I({ type: 'mouseMoved', x, y }); await I({ type: 'mousePressed', x, y, button: 'left', clickCount: 1 }); await I({ type: 'mouseReleased', x, y, button: 'left', clickCount: 1 }); };
  P.clickSel = async (sel) => { const p = await until(() => P.rectOf(sel), 10000, 100); if (!p) return false; await P.clickAt(p.x, p.y); return true; };
  /** Where page point (px, py) of his tab is drawn in this viewer page. */
  P.pointOf = async (px, py) => {
    const g = await P.h('const r = L.img().getBoundingClientRect(); const op = getComputedStyle(L.img()).objectPosition; const G = L.geometry(); return { left: r.left, top: r.top, width: r.width, height: r.height, natW: L.img().naturalWidth, natH: L.img().naturalHeight, op, cssW: G.cssW, cssH: G.cssH };');
    const k = Math.min(g.width / g.natW, g.height / g.natH); const dw = g.natW * k, dh = g.natH * k;
    const frac = (v, room) => (/%$/.test(v) ? parseFloat(v) / 100 : room ? parseFloat(v) / room : 0.5);
    const [opx = '50%', opy = '50%'] = String(g.op || '').split(/\s+/);
    return { x: g.left + (g.width - dw) * frac(opx, g.width - dw) + px * dw / g.cssW, y: g.top + (g.height - dh) * frac(opy, g.height - dh) + py * dh / g.cssH };
  };
  P.clickPage = async (px, py) => { const p = await P.pointOf(px, py); await P.clickAt(p.x, p.y); return p; };
  const K = (params) => P.call('Input.dispatchKeyEvent', params);
  P.key = async (key, { code, vk, text } = {}) => {
    const c = code || (key.length === 1 ? 'Key' + key.toUpperCase() : key); const v = vk || (key.length === 1 ? key.toUpperCase().charCodeAt(0) : 0);
    const down = { type: text !== undefined || key.length === 1 ? 'keyDown' : 'rawKeyDown', key, code: c, windowsVirtualKeyCode: v, modifiers: 0 };
    if (text !== undefined) { down.text = text; down.unmodifiedText = text; } else if (key.length === 1) { down.text = key; down.unmodifiedText = key; }
    await K(down); await K({ type: 'keyUp', key, code: c, windowsVirtualKeyCode: v, modifiers: 0 });
  };
  P.ime = async (commit) => {
    await K({ type: 'keyDown', key: 'Process', code: 'KeyN', windowsVirtualKeyCode: 229, modifiers: 0 });
    for (let i = 1; i <= Array.from(commit).length; i++) { const s = Array.from(commit).slice(0, i).join(''); await P.call('Input.imeSetComposition', { text: s, selectionStart: s.length, selectionEnd: s.length }); }
    await P.call('Input.insertText', { text: commit });
    await K({ type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, modifiers: 0 });
  };
  return P;
}
/** The profile's Chrome: the DevTools port Chrome wrote into its own directory, and the pid the keeper recorded for the
 *  browser it launched (the digest's `browser.pid`) — checked alive in /proc. */
async function chromeOf(dir) {
  let port = null; try { port = Number(fs.readFileSync(path.join(dir, 'DevToolsActivePort'), 'utf8').split('\n')[0]) || null; } catch { }
  const d = await api('GET', '/api/browser/profiles');
  const b = d.json && d.json.browsers && d.json.browsers[PID];
  const pid = b && b.browser && Number(b.browser.pid) > 0 && fs.existsSync(`/proc/${b.browser.pid}`) ? Number(b.browser.pid) : null;
  // its identity: the hub's own record of that Chrome — pid AND start time; a record with no start is never signalled (主开发 r6091 M3)
  const id = pid && b.browser.starttime != null ? { pid, starttime: b.browser.starttime } : null;
  return { port, pid, id, state: b ? b.state : null };
}
const targetsOf = async (port) => { try { return (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).filter((t) => t.type === 'page').map((t) => t.url); } catch { return null; } };

// ═══ (a) BROWSE YOURSELF FROM THE PANEL ROW ═══════════════════════════════════
console.log('— (a) the panel row → Browse yourself: his window drives, the address row loads a page, his typing lands');
const S1 = await createSession('agent-chat');
if (!S1) await done();
const newRes = await S1.vb(['new', 'work']); await S1.vb(['use', 'work']);
const PID = (/\((bp-[0-9a-f]{8})\)/.exec(newRes.stdout + newRes.stderr) || [])[1] || null;
await S1.vb(['open', innerUrl('agent')]);
if (!ok(gateOf(PID) && !!(await innerUntil('agent', () => true, 45000)), `the conversation "agent-chat" browses on profile "work" (${PID}) — the browser an AGENT launched`, (newRes.stdout + newRes.stderr).slice(-300))) await done();
const HK = HM.humanKeyFor(PID);
const hk = await api('GET', '/api/browser/housekeeping');
const DIR = ((hk.json && hk.json.profiles) || []).find((r) => r.id === PID)?.dir || null;
const chrome0 = DIR ? await chromeOf(DIR) : { port: null, pid: null };
ok(gateOf(DIR) && gateOf(chrome0.port) && verdictOf(chrome0.pid), `the profile's Chrome is found by its own files (pid ${chrome0.pid}, DevTools port ${chrome0.port})`, JSON.stringify({ DIR, chrome0 }));
const E = await page({ lang: 'en' });
if (!ok(verdictOf(E.ready), 'the viewer page is up')) await done();
await E.ev('window.app.openBrowserProfiles(); true');
const rowBtn = `.bprof-profile[data-profile-id="${PID}"] .bprof-browse`;
const btnText = await until(() => E.ev(`(() => { const b = document.querySelector(${JSON.stringify(rowBtn)}); return b ? b.textContent : null; })()`), 15000, 200);
ok(btnText === 'Browse yourself', `the row's first act reads "${btnText}"`);
await E.ev(`(() => { document.querySelector(${JSON.stringify(`.bprof-profile[data-profile-id="${PID}"] .bprof-more`)}).click(); return true; })()`); // design 015: the switch is the ⋯ menu's check row
const mineBox = await until(() => E.ev(`(() => { const it = document.querySelector('.context-menu .bprof-record-mine'); if (!it) return null; const r = { checked: !!it.parentElement.querySelector('.chan-menu-check-on') }; document.querySelectorAll('.context-menu').forEach((m) => m.remove()); return r; })()`), 5000, 100);
ok(gateOf(mineBox) && mineBox.checked === true, '"Also record my own actions" is on by default (the owner, 4: an opt-out)', JSON.stringify(mineBox));
ok(verdictOf(await E.clickSel(rowBtn)), 'a real click on Browse yourself');
const w1 = await until(() => E.h('if (!L) return null; const s = L.state(); return s.mode === "takeover" && s.mine && s.frames >= 1 ? { badge: s.badge, addrShown: s.addrShown, focus: document.activeElement && document.activeElement.className, close: s.closeText, quit: s.quitText, key: s.humanKey } : null;').catch(() => null), 40000, 200);
ok(gateOf(w1) && w1.badge === 'You are browsing' && w1.key === HK && verdictOf(w1.addrShown), `his window drives at once — the badge "${w1 && w1.badge}", his key, the address row shown`, JSON.stringify(w1));
ok(gateOf(w1) && verdictOf(/browser-live-address-input/.test(String(w1.focus))), 'the caret is in the ADDRESS field (a blank page: nothing to click yet)', JSON.stringify(w1));
ok(gateOf(w1) && w1.close === 'Close' && w1.quit === 'Quit the whole browser', `the two end buttons: "${w1 && w1.close}" (his tab) and "${w1 && w1.quit}" (everyone's)`);
// verify r2 — the owner's option A ("有提醒就行"): "work" shares its tabs with its conversations (not "separate tabs"), so his
// window says so in ONE line at its top — under the address row, above the page — a keyed chip (the same node) that follows
// the digest's `mediated` fact in place: hidden for a "separate tabs" profile, back for a shared one
const SHARE_EN = 'Agents on this profile can also see and drive this tab';
const shareGeom = 'const n = L.el().querySelector(".browser-live-share-line"), a = L.el().querySelector(".browser-live-address"), c = L.el().querySelector(".browser-live-canvas"); if (!n) return null; const r = n.getBoundingClientRect(), ra = a.getBoundingClientRect(), rc = c.getBoundingClientRect(); return { text: L.state().shareLine, shown: getComputedStyle(n).display !== "none", top: r.top, bottom: r.bottom, h: r.height, addrBottom: ra.bottom, canvasTop: rc.top, same: n.__r2 === 1, display: getComputedStyle(n).display, bg: getComputedStyle(n).backgroundColor, iconW: (n.querySelector(".browser-live-share-icon svg") || { getBoundingClientRect: () => ({ width: -1 }) }).getBoundingClientRect().width };';
const share = await until(() => E.h(`if (!L) return null; ${shareGeom}`).then((x) => (x && x.text ? x : null)).catch(() => null), 10000, 150);
ok(gateOf(share) && share.text === SHARE_EN && gateOf(share.shown) && share.top >= share.addrBottom - 0.5 && share.bottom <= share.canvasTop + 0.5 && share.h > 0 && share.h <= 24 && share.display === 'flex' && !/^(transparent|rgba\(0, 0, 0, 0\))$/.test(share.bg) && share.iconW > 0 && share.iconW <= 13, /* verify r3 (revert table): its OWN rule styles it — a tinted flex line, a 12 px icon (the rule removed stayed green before) */
  `option A: on a shared-tabs profile his window shows ONE line at its top, under the address row, above the page — "${share && share.text}"`, JSON.stringify(share));
const digestWith = (mediated) => `(() => { const d = window.app._browserProfiles; const msg = { ...d, type: 'browser-profiles-updated', profiles: d.profiles.map((p) => (p.id === ${JSON.stringify(PID)} ? { ...p, mediated: ${mediated} } : p)) }; window.app._onBrowserProfilesUpdated(msg); ${relayBroadcastJs(`msg`, "window.app.ws.globalHandlers")} return true; })()`;
await E.h('L.el().querySelector(".browser-live-share-line").__r2 = 1; return true;');
await E.ev(digestWith(true));
const hidden = await until(() => E.h(`if (!L) return null; ${shareGeom}`).then((x) => (x && !x.shown ? x : null)).catch(() => null), 5000, 100);
ok(gateOf(hidden) && gateOf(hidden.same) && hidden.text === null, 'option A: a digest naming the profile "separate tabs" hides the line — the SAME node, patched in place (never rebuilt, never a toast)', JSON.stringify(hidden));
await E.ev(digestWith(false));
const back = await until(() => E.h(`if (!L) return null; ${shareGeom}`).then((x) => (x && x.shown ? x : null)).catch(() => null), 5000, 100);
ok(gateOf(back) && gateOf(back.same) && back.text === SHARE_EN, 'option A: shared again ⇒ the same node shows the line again', JSON.stringify(back));
const busy = await S1.vb(['get', 'url']);
ok(gateOf(busy.ok) && gateOf(busy.stdout.includes('n=agent')) && !/browser_paused|browser_interrupted/.test(busy.stdout + busy.stderr), 'NOTHING PAUSED (the owner, 2): the conversation\'s next command answers at once, on ITS OWN page', (busy.stdout + busy.stderr).slice(-300));
// the address row: his typed URL loads in HIS tab
await E.call('Input.insertText', { text: innerUrl('mine') });
await E.key('Enter', { code: 'Enter', vk: 13, text: '\r' });
ok(!!(await innerUntil('mine', () => true, 20000)), 'the address typed + Enter: his page loads (the page itself reports in)');
const addr = await until(() => E.h('const s = L.state(); return s.url && s.url.includes("n=mine") && s.address.includes("n=mine") ? s.address : null;'), 10000, 150);
ok(!!addr, `the address row follows his page ("${addr}")`);
const agentUrl = await S1.vb(['get', 'url']);
ok(gateOf(agentUrl.ok) && gateOf(agentUrl.stdout.includes('n=agent')) && !agentUrl.stdout.includes('n=mine'), 'U3 on the real product: his address row navigated HIS tab — the conversation\'s tab keeps its page', agentUrl.stdout.slice(-200));
// a real click into his page's textarea, keys + an IME commit
await sleep(400);
await E.clickPage(200, 140);
ok(!!(await innerUntil('mine', (r) => r.act === 'b', 6000)), 'a real click into the picture focuses his page\'s textarea');
for (const ch of 'abc') await E.key(ch);
await E.ime('你好世界再见');
const typed = await innerUntil('mine', (r) => r.b === 'abc你好世界再见', 10000);
ok(!!typed, `his keys + a 6-character IME commit land EXACTLY ("${(reports.get('mine') || {}).b}")`);

// ═══ (b) THE CONVERSATION KEEPS WORKING ══════════════════════════════════════════
console.log('— (b) the conversation on the same browser kept working the whole time');
const other = await S1.vb(['open', innerUrl('agent2')]);
ok(gateOf(other.ok) && !!(await innerUntil('agent2', () => true, 20000)) && (reports.get('mine') || {}).b === 'abc你好世界再见', 'the conversation opens another page while he browses — on its own tab; his page keeps what he typed', (other.stdout + other.stderr).slice(-200));
const jl = journal.split('\n').filter((l) => /the user took over|taken over WITH|refused with browser_paused|paused from birth/.test(l));
ok(jl.length === 0, 'the journal names no takeover, pause or interruption anywhere while he browsed', jl.slice(-4).join(' | '));

// ═══ (b2) lane browser-resume C: THE AGENT'S OWN TABS on the real 0.38.1, and HIS row ═══════════════════════
console.log('— (b2) tabs on the real 0.38.1: the agent lists / opens / closes ITS OWN tabs only; his tab is never its to touch; his row');
{
  const pagesNow = async () => { try { return (await (await fetch(`http://127.0.0.1:${chrome0.port}/json/list`)).json()).filter((t) => t.type === 'page'); } catch { return []; } };
  const hisId = ((await pagesNow()).find((t) => t.url.includes('n=mine')) || {}).id || null;
  const tl = await S1.vb(['tab', 'list']);
  ok(gateOf(tl.ok) && gateOf(/n=agent2.*\[current\]/.test(tl.stdout)) && gateOf(/other tabs? in this browser (is|are) not yours/.test(tl.stdout)) && !tl.stdout.includes('n=mine') && !tl.stdout.includes(String(hisId)), 'the agent\'s `tab list` (the shipped CLI → the server, the REAL daemon): ITS tab, current — the rest only COUNTED, his page never named', (tl.stdout + tl.stderr).slice(-500));
  const c1 = await S1.vb(['tab', 'close', String(hisId)]); const c2 = await S1.vb(['tab', String(hisId)]);
  ok(gateOf(hisId) && !c1.ok && gateOf(/\[not_your_tab\]/.test(c1.stderr)) && !c2.ok && gateOf(/\[not_your_tab\]/.test(c2.stderr)) && gateOf((await pagesNow()).some((t) => t.id === hisId)) && (reports.get('mine') || {}).b === 'abc你好世界再见', 'the agent\'s `tab close <his tab>` and `tab <his tab>` are refused [not_your_tab] — his tab is still in Chrome\'s own list, his typed page untouched', (c1.stderr + ' | ' + c2.stderr).slice(-500));
  const tn = await S1.vb(['tab', 'new', innerUrl('agent3')]);
  const own2 = await S1.vb(['tab', 'list', '--json']);
  let j2 = null; try { j2 = JSON.parse(own2.stdout); } catch { j2 = null; }
  ok(gateOf(tn.ok) && !!(await innerUntil('agent3', () => true, 20000)) && gateOf(j2) && j2.data.tabs.length === 2 && verdictOf(j2.data.tabs.some((t) => t.current && t.url.includes('n=agent3'))), '`tab new <url>` opens a tab of its OWN (now its current) — its list names two', (tn.stdout + tn.stderr + own2.stdout).slice(-500));
  const cc = await S1.vb(['tab', 'close']);
  const goneA3 = await until(async () => !(await pagesNow()).some((t) => t.url.includes('n=agent3')), 8000, 150);
  ok(gateOf(cc.ok) && gateOf(/\[tab_closed_current\]/.test(cc.stderr)) && verdictOf(goneA3), '`tab close` closes ITS current tab (gone from Chrome\'s list) and says what its next verb meets', (cc.stdout + cc.stderr).slice(-400));
  const tg = await S1.vb(['get', 'url']);
  ok(!tg.ok && gateOf(/\[tab_gone\]/.test(tg.stderr)) && verdictOf(/vibespace-browser tab list/.test(tg.stderr)), 'its next page verb: the REAL binary\'s tab_gone, and this tool\'s way out by name [tab_gone]', (tg.stdout + tg.stderr).slice(-400));
  const own3 = await S1.vb(['tab', 'list', '--json']);
  let j3 = null; try { j3 = JSON.parse(own3.stdout); } catch { j3 = null; }
  const back2 = j3 && j3.data.tabs.find((t) => t.url.includes('n=agent2'));
  const sw = back2 ? await S1.vb(['tab', back2.id || back2.targetId]) : { ok: false, stderr: 'no own tab' };
  const u2 = await S1.vb(['get', 'url']);
  ok(gateOf(back2) && gateOf(sw.ok) && gateOf(u2.ok) && verdictOf(u2.stdout.includes('n=agent2')), '`tab <id>` back to its own tab: its verbs run there again', (sw.stderr + u2.stdout + u2.stderr).slice(-400));
  const hr = await until(() => E.h('if (!L) return null; const r = L.state().tabRow; return r && r.rows.length >= 2 && r.rows.some((x) => x.owner === "you") && r.rows.some((x) => x.owner === "other") ? r : null;').catch(() => null), 10000, 200);
  const hisRow = hr && hr.rows.find((x) => x.owner === 'you'), agentRows = hr ? hr.rows.filter((x) => x.owner === 'other') : [];
  ok(gateOf(hisRow) && !hisRow.canClose && agentRows.length >= 1 && verdictOf(agentRows.every((x) => !x.canClose && !x.canSwitch)), 'HIS window\'s tab row: his tab "Yours" (his only one — no ✕: Close ends his browsing), the conversation\'s "Another conversation’s" with NO control on it', JSON.stringify(hr));
}

// ═══ (a2) lane passkey-browse-yourself: HIS PAGE WAITS FOR A PASSKEY ⇒ HIS WINDOW SAYS SO ═══════════════════════
console.log('— (a2) his page waits for a passkey: his window shows the banner, its Cancel ends HIS page\'s request');
{
  const typeAddress = async (url) => { await E.h('const i = L.el().querySelector(".browser-live-address-input"); if (!i) return false; i.focus(); i.select(); return true;'); await E.call('Input.insertText', { text: url }); await E.key('Enter', { code: 'Enter', vk: 13, text: '\r' }); };
  const barText = 'const b = L.el().querySelector(".browser-live-dialog"); return b && b.style.display !== "none" && /waiting for a passkey/.test(b.textContent) ? b.textContent : null;';
  await typeAddress(`http://localhost:${CP}/pk`);
  const started = await innerUntil('pk', (r) => r.a === 'pending', 20000);
  const bar = await until(() => E.h(barText), 20000, 200);
  ok(!!started && gateOf(/This page is waiting for a passkey \(localhost\)/.test(String(bar))) && verdictOf(/Cancel passkey request/.test(String(bar))), `his page (his address row) waits for a passkey ⇒ HIS window shows the banner ("${String(bar || '').slice(0, 80)}…")`, JSON.stringify({ started, bar }));
  ok(verdictOf(await E.clickSel('.browser-live-passkey-cancel')), 'a real click on the banner\'s Cancel');
  const ended = await innerUntil('pk', (r) => r.a === 'AbortError', 10000);
  const gone = await until(() => E.h('const b = L.el().querySelector(".browser-live-dialog"); return !b || b.style.display === "none" || !/waiting for a passkey/.test(b.textContent);'), 10000, 200);
  ok(!!ended && !!gone, `…its Cancel ends HIS page's request (the page saw ${ended && ended.a}) and the banner goes`, JSON.stringify({ ended, gone }));
  // r9294 (3), the person's-tab cure's follow: THE TWO OTHER TABS THE PERSON HOLDS, read on the real driver beside (a2). On a profile a
  // conversation also holds (the watch is the agent's), a tab the person holds gets nothing of the product (src/server/browser-dialogs.js
  // personTab): its passkey sign-in reaches Chrome's own window and STAYS PENDING while the person's window shows the banner. At the cure
  // as lined (7bbd90e04) both got the agent's empty authenticator and the ask was refused at once (never «pending»)
  const onShow = () => E.h('const r = L.state().tabRow; const a = r && r.rows.find((x) => x.active); return a ? String(a.title || "") : null;');   // r9327: the view stays on the person's own tab (the window's tab row: its active row's title)
  const pagesOf = async () => { try { return (await (await fetch(`http://127.0.0.1:${chrome0.port}/json/list`)).json()).filter((t) => t.type === 'page'); } catch { return []; } };
  const closeTab = async (n) => { const t = (await pagesOf()).find((x) => String(x.url).includes(`n=${n}`)); if (t) { try { await fetch(`http://127.0.0.1:${chrome0.port}/json/close/${t.id}`); } catch { /* gone */ } } return !!t; };
  const stillPending = async (n) => { const r0 = await innerUntil(n, (r) => r.a === 'pending', 20000); if (!r0) return { started: null }; await sleep(3000); const r1 = reports.get(n) || {}; return { started: r0.a, after3s: r1.a || null, fresh: !!r1.at && r1.at > r0.at }; };
  // (a2b) A POPUP OF THE PERSON's OWN PAGE — their real click on the page's «Sign in with a passkey» (window.open, its opener their tab)
  await typeAddress(`http://localhost:${CP}/popopen?n=popopen`);
  const ready = await innerUntil('popopen', (r) => r.a === 'ready', 20000);
  if (ready) await E.clickPage(200, 150);
  const pop = await stillPending('pk-pop');
  const popBar = pop.started ? await until(() => E.h(barText), 20000, 200) : null;
  const popShow = popBar ? await onShow() : null;
  ok(gateOf(ready) && verdictOf(pop.started === 'pending' && pop.after3s === 'pending' && pop.fresh) && verdictOf(/waiting for a passkey/.test(String(popBar || ''))) && verdictOf(/popopen/.test(String(popShow || ''))), `(a2b) r9294 (3) a POPUP of the person's own page (their click: window.open; its page asks 2 s after its load) asks for a passkey — it STAYS PENDING (3 s on) while the person's window shows the banner ("${String(popBar || '').slice(0, 80)}…"), the view still on their own tab (${String(popShow || '').slice(0, 60)})`, JSON.stringify({ ready: !!ready, pop, popBar, popShow }));
  // its Cancel (r9325 (3)): a real click on the banner's Cancel in the person's window ends THAT tab's ask — the popup's page saw AbortError
  const popCancel = popBar ? await E.clickSel('.browser-live-passkey-cancel') : false;
  const popEnded = popCancel ? await innerUntil('pk-pop', (r) => r.a === 'AbortError', 10000) : null;
  const popGone = popEnded ? await until(() => E.h('const b = L.el().querySelector(".browser-live-dialog"); return !b || b.style.display === "none" || !/waiting for a passkey/.test(b.textContent);'), 10000, 200) : null;
  ok(gateOf(popBar) && verdictOf(!!popCancel && !!popEnded && !!popGone), `(a2b) r9325 (3) …a real click on the banner's Cancel ends the POPUP's ask (its page saw ${popEnded && popEnded.a}) and the banner goes`, JSON.stringify({ popCancel, popEnded: popEnded && popEnded.a, popGone: !!popGone }));
  await closeTab('pk-pop');
  // (a2c) A TAB CHROME ITSELF OPENS while the person drives their own window (Ctrl+T's road: no opener, no agent's verb — the keeper
  // stamps it the person's at its birth): its page asks for a passkey — the same
  let made = null; try { made = await (await fetch(`http://127.0.0.1:${chrome0.port}/json/new?${encodeURIComponent(`http://localhost:${CP}/pk?n=pk-new&after=2000`)}`, { method: 'PUT' })).json(); } catch { made = null; }
  const nt = await stillPending('pk-new');
  const ntBar = nt.started ? await until(() => E.h(barText), 20000, 200) : null;
  const ntShow = ntBar ? await onShow() : null;
  ok(gateOf(made && made.id) && verdictOf(nt.started === 'pending' && nt.after3s === 'pending' && nt.fresh) && verdictOf(/waiting for a passkey/.test(String(ntBar || ''))) && verdictOf(/popopen/.test(String(ntShow || ''))), `(a2c) r9294 (3) a NEW TAB opened while the person drives their own window (its page asks 2 s after its load) asks for a passkey — it STAYS PENDING (3 s on) while the person's window shows the banner ("${String(ntBar || '').slice(0, 80)}…"), the view still on their own tab (${String(ntShow || '').slice(0, 60)})`, JSON.stringify({ made: !!(made && made.id), nt, ntBar, ntShow }));
  // B-23e3's last part (主开发 r12507 / r12545): THE BANNER NAMES THE WAITING TAB. The person's window shows «popopen»; the tab Chrome
  // opened («pk») is the one that waits. The banner names it by the HUB's own watch (its title) and never says «This page…» (the RED:
  // today's words; at 1c890866f, box row 3190, «…(localhost): “localhost”» — the view's own tab list held no entry for that tab).
  // A READING beside it (主开发 r12545 (4)): the view's tabs record and its tab row, at the banner and 10 s on (`*` = active).
  const tabsNow = () => E.h('const s = L.state(); const one = (x) => String(x.targetId).slice(-6) + (x.active ? "*" : "") + " " + JSON.stringify(String(x.title || "").slice(0, 30)); return "tabs [" + (s.tabs || []).map(one).join(", ") + "] · the tab row [" + ((s.tabRow && s.tabRow.rows) || []).map(one).join(", ") + "] · watch " + (s.watch ? String(s.watch.targetId).slice(-6) : "none");');
  const madeTail = made && made.id ? String(made.id).slice(-6) : '?';
  const read0At = Date.now(), read0 = ntBar ? await tabsNow() : null;
  const namedBar = ntBar ? await until(() => E.h('const b = L.el().querySelector(".browser-live-dialog"); return b && b.style.display !== "none" && /Another tab of this browser is waiting for a passkey \\(localhost\\): “pk”/.test(b.textContent) ? b.textContent : null;'), 10000, 150) : null;
  const named = !!namedBar && !/This page is waiting/.test(String(namedBar));
  ok(gateOf(ntBar) && verdictOf(named), `(a2c) r12507 / r12545 (1) the hidden tab's request is NAMED by its title as the hub's watch holds it — «Another tab of this browser is waiting for a passkey (localhost): “pk”» — never «This page…», never the site twice (the person's window shows «${ntShow}»; its first banner «${String(ntBar || '').slice(0, 90)}»)`, String(namedBar || ntBar || '').slice(0, 400));
  // 主开发 r12513 (1), A MUST: A PAGE CANNOT MAKE THE BANNER'S BUTTONS UNPRESSABLE. The waiting tab sets its own title three times
  // while the banner stands (its page's own document.title, set over a connection of the leg's to that tab): the Cancel is the SAME
  // node throughout (held in the viewer's page). Its RED is 2828a0880: the label sat in the banner's rebuild mark, so each title the
  // page set made every button again. 主开发 r12561: no target event of Chrome's carries a title change and the hub asks the title
  // only at a telling, so the banner's name is the one of the LAST TELLING (the view's own record of it), never a later title by itself.
  const marked = named ? await E.h('const c = L.el().querySelector(".browser-live-passkey-cancel"); if (!c) return false; window.__r12513Cancel = c; return true;') : false;
  const pkTab = marked && made && made.id ? await cdpPage(chrome0.port, (x) => x.id === made.id) : null;
  const retitled = [];
  for (const name of ['pk two', 'pk three', 'pk four']) {
    if (!pkTab) break;
    let set = null; try { set = await pkTab.ev(`document.title = ${JSON.stringify(name)}; document.title`); } catch { set = null; }
    const t0 = Date.now();
    await sleep(1500);   // a while for anything that would rebuild the banner (a telling, a tabs record) to land
    const shown = await E.h('const b = L.el().querySelector(".browser-live-dialog-title"); const s = L.state(); return { title: b ? b.textContent : null, told: s.pkTabName ? s.pkTabName.name : null };');
    const sameNode = await E.h('return L.el().querySelector(".browser-live-passkey-cancel") === window.__r12513Cancel;');
    retitled.push({ name, set, sameNode, told: shown && shown.told, asTold: !!(shown && shown.told && String(shown.title || '').includes(`“${shown.told}”`)), ms: Date.now() - t0 });
  }
  if (pkTab) pkTab.close();
  ok(gateOf(marked) && gateOf(pkTab) && verdictOf(retitled.length === 3 && retitled.every((x) => x.sameNode === true)) && verdictOf(retitled.every((x) => x.asTold)), `(a2c) r12513 (1) / r12561 the waiting tab set its title three times while the banner stood: the Cancel is the SAME node throughout, and the banner names the tab as it was LAST TOLD (${retitled.map((x) => `«${x.name}» set — ${x.sameNode ? 'the same Cancel' : 'a NEW Cancel'}, the name «${x.told}»${x.asTold ? '' : ' NOT the banner\'s'}`).join('; ')})`, JSON.stringify({ marked, tab: !!pkTab, retitled }));
  const read10 = ntBar ? (await sleep(Math.max(0, read0At + 10000 - Date.now())), await tabsNow()) : null;
  console.log(`  · (a2c) THE VIEW'S TAB LIST, a reading (主开发 r12545 (4); the waiting tab is …${madeTail}): at the banner — ${read0}; 10 s on — ${read10}`);
  // 主开发 r12545 (3) / (5): THE ACT IS TRUE OR ABSENT. Where this window draws «Show that tab», its own press ⇒ «This page is waiting
  // for a passkey (localhost)». Where it draws none (the person's own window has no act onto another tab), no button stands and the note
  // is true: the tab is not shown in this window, and what this window offers (the Cancel; the desktop door where it is drawn) — never
  // «go to that tab». (At 1c890866f the leg pressed Chrome's own activation instead: the wrong act — the window still showed its own tab.)
  const hasShow = ntBar ? await E.h('return !!L.el().querySelector(".browser-live-passkey-show");') : false;
  if (hasShow) {
    await E.clickSel('.browser-live-passkey-show');
    const hereBar = await until(() => E.h('const b = L.el().querySelector(".browser-live-dialog"); return b && b.style.display !== "none" && /This page is waiting for a passkey \\(localhost\\)/.test(b.textContent) ? b.textContent : null;'), 15000, 200);
    ok(gateOf(ntBar) && verdictOf(!!hereBar && !/Another tab of this browser/.test(String(hereBar))), '(a2c) r12545 (5) this window offers «Show that tab»: its own press ⇒ the banner says «This page is waiting for a passkey (localhost)»', String(hereBar || '').slice(0, 300));
  } else {
    const note = ntBar ? await E.h('const n = L.el().querySelector(".browser-live-passkey-tab-note"); return n ? n.textContent : null;') : null;
    const NOTE = /^That tab is not shown in this window\. You can cancel its request from here(, or find it in the browser’s own window with Open in Desktop)?\.$/;
    ok(gateOf(ntBar) && verdictOf(!hasShow && NOTE.test(String(note || '')) && !/Go to that tab/.test(String(note || ''))), `(a2c) r12545 (3) this window has NO act onto that tab: no «Show that tab» is drawn, and the note is true — «${note}»`, String(note));
  }
  await closeTab('pk-new');
  await until(() => E.h('const b = L.el().querySelector(".browser-live-dialog"); return !b || b.style.display === "none" || !/waiting for a passkey/.test(b.textContent);'), 10000, 200);
  await typeAddress(innerUrl('mine')); // (c) finds his tab by its page
  ok(!!(await innerUntil('mine', (r) => r.at > ((reports.get('pk') || {}).at || 0), 20000)), 'his address row takes his tab back to his page (the legs below find his tab by it)');
}

// ═══ (c) CLOSE ⇒ HIS TAB ONLY; BROWSE YOURSELF AGAIN ⇒ JOIN ═══════════════════════
console.log('— (c) Close: his tab closes, the browser stays for the agent; Browse yourself again joins it');
const tBefore = await targetsOf(chrome0.port);
ok(gateOf(Array.isArray(tBefore)) && gateOf(tBefore.some((u) => u.includes('n=mine'))) && verdictOf(tBefore.some((u) => u.includes('n=agent2'))), 'Chrome\'s own target list: his tab and the conversation\'s', JSON.stringify(tBefore));
ok(verdictOf(await E.clickSel('.browser-live.human .browser-live-close')), 'a real click on Close');
const gone = await until(() => E.h('return L ? null : true;'), 10000, 150);
ok(!!gone, 'his window closes');
const tAfter = await until(async () => { const t = await targetsOf(chrome0.port); return t && !t.some((u) => u.includes('n=mine')) ? t : null; }, 10000, 200);
ok(gateOf(tAfter) && verdictOf(tAfter.some((u) => u.includes('n=agent2'))), 'HIS tab is gone from Chrome\'s own list; the conversation\'s tab is still there', JSON.stringify(tAfter));
const chrome1 = await chromeOf(DIR);
ok(gateOf(chrome0.pid) && chrome1.pid === chrome0.pid && chrome1.state === 'ready', `the browser stays for the agent (the SAME Chrome pid ${chrome1.pid}, state ${chrome1.state})`);
const after = await S1.vb(['get', 'url']);
ok(gateOf(after.ok) && verdictOf(after.stdout.includes('n=agent2')), 'the conversation\'s next command answers on its page', after.stdout.slice(-200));
await E.ev('window.app.openBrowserProfiles(); true');
ok(verdictOf(await E.clickSel(rowBtn)), 'Browse yourself again (the row)');
const w2 = await until(() => E.h('if (!L) return null; const s = L.state(); return s.mode === "takeover" && s.mine && s.frames >= 1 ? { badge: s.badge } : null;').catch(() => null), 40000, 200);
const chrome2 = await chromeOf(DIR);
ok(!!w2 && gateOf(chrome0.pid) && chrome2.pid === chrome0.pid, `JOIN: his window drives again on the SAME Chrome (pid ${chrome2.pid})`, JSON.stringify(w2));

// ═══ (d) HIS SESSION, RECORDED, WITH ITS REPLAY ════════════════════════════════
console.log('— (d) his session in the Sessions list, recorded like an agent\'s, and its replay');
const ss = await api('GET', `/api/browser/sessions?browserKey=${HK}`);
const first = ((ss.json && ss.json.sessions) || []).find((x) => !x.open);
ok(gateOf(first) && first.holder === 'user' && first.recorded === true && first.reason === 'released' && first.count >= 2, `his first session: holder user, recorded, ended "released" (Close), ${first && first.count} acts`, JSON.stringify(ss.json && ss.json.sessions));
const one = first ? await api('GET', `/api/browser/sessions?browserKey=${HK}&session=${first.id}`) : null;
const entries = (one && one.json && one.json.entries) || [];
ok(entries.length >= 2 && gateOf(entries.every((e) => e.holder === 'user')) && gateOf(entries.some((e) => e.action === 'mouseclick')) && verdictOf(entries.some((e) => e.action === 'type')), `his acts: ${entries.map((e) => e.action).join(', ')}`, JSON.stringify(entries).slice(0, 400));
ok(!JSON.stringify(entries).includes('abc你好') && !JSON.stringify(entries).includes('你好世界'), 'the typed words are never stored — a length only («N chars»)');
await E.ev(`window.app.openBrowserReplay({ browserKey: ${JSON.stringify(HK)}, session: ${JSON.stringify(first ? first.id : '')} }); true`);
const rp = await until(() => E.ev('(() => { const w = [...window.app.wm.windows.values()].find((x) => x.type === "browser-replay" && x._browserReplay); if (!w) return null; const s = w._browserReplay.state(); return s.n >= 2 ? s : null; })()'), 15000, 200);
ok(!!rp, `the replay window opens on his session by his key (${rp && rp.n} acts)`, JSON.stringify(rp));
await E.ev('(() => { const w = [...window.app.wm.windows.values()].find((x) => x.type === "browser-replay"); if (w) window.app.wm.closeWindow(w.id); return true; })()');

// ═══ (e) QUIT THE WHOLE BROWSER ═══════════════════════════════════════════════
console.log('— (e) Quit the whole browser: the confirm names the conversation; the browser stops; Browse again');
await E.h('window.app.wm.revealWindow?.(w.id); return true;');
ok(verdictOf(await E.clickSel('.browser-live.human .browser-live-quit')), 'a real click on Quit the whole browser');
const dlg = await until(() => E.ev('(() => { const p = [...document.querySelectorAll(".dialog-hint")].filter((e) => e.offsetParent !== null && /browser/i.test(e.textContent)).at(-1); return p ? p.textContent : null; })()'), 8000, 100);
const shown = await E.ev(`(() => { const sb = window.app.sidebar; const s = (sb._allSessions || []).find((x) => x.webuiId === ${JSON.stringify(S1.sessionId)}); return s ? ((sb.getCustomName && sb.getCustomName(s)) || s.webuiName || s.name || '') : ''; })()`);
ok(gateOf(dlg) && gateOf(shown) && gateOf(dlg.startsWith(shown + ' also uses this browser.')) && verdictOf(/their next browser command opens it again/.test(dlg)), `the confirm NAMES the conversation that loses its tab — as the sidebar shows it ("${shown}"): "${dlg}"`);
ok(verdictOf(await E.ev('(() => { const b = [...document.querySelectorAll("button")].find((x) => x.textContent === "Quit the browser"); if (!b) return false; b.click(); return true; })()')), 'confirmed ("Quit the browser")');
const stopped = await until(async () => { const d = await api('GET', '/api/browser/profiles'); const b = d.json && d.json.browsers && d.json.browsers[PID]; return !b || b.state !== 'ready' ? (b ? b.state : 'none') : null; }, 20000, 200);
ok(!!stopped, `the browser stopped for everyone (${stopped})`);
const ended = await until(() => E.h('if (!L) return null; const s = L.state(); return s.humanEnded || s.stopped ? { ended: s.humanEnded, stopped: s.stopped, badge: s.badge, again: [...L.el().querySelectorAll("button")].some((b) => b.textContent === "Browse again" && b.style.display !== "none") } : null;').catch(() => null), 15000, 200);
ok(gateOf(ended) && gateOf(ended.again) && ended.badge === 'You are not browsing it now', `his window says it and offers Browse again (${JSON.stringify(ended)})`);
const reopen = await S1.vb(['open', innerUrl('agent3')]);
ok(gateOf(reopen.ok) && !!(await innerUntil('agent3', () => true, 45000)), 'the conversation\'s next command opens the browser again', (reopen.stdout + reopen.stderr).slice(-300));
await E.h('window.app.wm.closeWindow(w.id); return true;');

// ═══ (e2) verify r2 — HIS CHROME DIES UNDER HIS PAGE; THE TICK HEALS THE BROWSER ═══════════════════════════════
// Measured before the fix (verify/repro-r2-heal): every pinned session answered `tab_gone` after the heal — his address
// row and Continue, Browse yourself only focused his window on the dead tab, the conversation's next command
console.log('— (e2) his Chrome dies (a crash) while he browses: the heal ends his browsing honestly, Browse again works');
await E.ev('window.app.openBrowserProfiles(); true');
ok(verdictOf(await E.clickSel(rowBtn)), 'Browse yourself on the re-opened browser (the row)');
const w3 = await until(() => E.h('if (!L) return null; const s = L.state(); return s.mode === "takeover" && s.mine && s.frames >= 1 ? true : null;').catch(() => null), 40000, 200);
ok(!!w3, 'his window drives');
const cr0 = await chromeOf(DIR);
ok(!cr0.pid || !!cr0.id, 'the hub\'s record of its Chrome carries a start time — a record with no start is never signalled (no identity, no signal)', cr0);
holdHub();   // B-1279: that Chrome's tree held while it lives — the leg's kill orphans what it ran
if (cr0.id) endId(cr0.id, 'SIGKILL');
const healed = await until(async () => { const c = await chromeOf(DIR); return c.pid && c.pid !== cr0.pid && c.state === 'ready' ? c : null; }, 30000, 250);
ok(!!(cr0.pid && healed), `his Chrome (pid ${cr0.pid}) killed — the tick healed the browser (a new Chrome pid ${healed && healed.pid})`);
const e2 = await until(() => E.h('if (!L) return null; const s = L.state(); return s.humanEnded ? { ended: s.humanEnded, again: [...L.el().querySelectorAll("button")].some((b) => b.textContent === "Browse again" && b.style.display !== "none"), share: s.shareLine } : null;').catch(() => null), 15000, 200);
ok(gateOf(e2) && e2.ended === 'stopped' && gateOf(e2.again) && e2.share === null, `his window says his browsing ended with the old Chrome and offers Browse again (${JSON.stringify(e2)}) — never a window driving a dead tab`);
const conv = await S1.vb(['get', 'url']);
// 2.369.200 integration: lane profile-lock-roll L2 superseded lane H r4's `tab_gone` here — the first command after a replaced
// Chrome REBINDS to the new Chrome's tab and says so ([tab_rebound], "…previous run is gone…open your page again"), never tab_gone
ok(gateOf(/\[tab_rebound\]/.test(conv.stdout + conv.stderr)) && gateOf(/previous run is gone/.test(conv.stdout + conv.stderr)) && !/tab_gone/.test(conv.stdout + conv.stderr), 'the conversation\'s next command is told its page went with the old Chrome — profile-lock-roll\'s rebind ([tab_rebound]: a new tab bound for it, open the page again), never tab_gone', (conv.stdout + conv.stderr).slice(-240));
await S1.vb(['tab', 'new', 'about:blank']); // (the agent follows the remedy — the next legs use its browser)
ok(verdictOf(await E.h('const b = [...L.el().querySelectorAll("button")].find((x) => x.textContent === "Browse again" && x.style.display !== "none"); if (!b) return false; b.click(); return true;')), 'a real press of Browse again');
const w4 = await until(() => E.h('if (!L) return null; const s = L.state(); return s.mode === "takeover" && s.mine && !s.humanEnded ? true : null;').catch(() => null), 40000, 200);
await E.call('Input.insertText', { text: innerUrl('after-heal') });
await E.key('Enter', { code: 'Enter', vk: 13, text: '\r' });
ok(!!w4 && !!(await innerUntil('after-heal', () => true, 20000)), 'Browse again drives a NEW tab of the healed browser — his typed address loads there');
await E.h('window.app.wm.closeWindow(w.id); return true;');

// ═══ (f) THE END BAR AT 360 PX ON A TOUCH DEVICE, en / zh / ja ════════════════════
console.log('— (f) the bar at 360 px on a touch device in en / zh / ja: one line each, inside the bar; the Keyboard button');
for (const lang of ['en', 'zh', 'ja']) {
  const P = await page({ lang, size: [360, 780], touch: true });
  if (!ok(verdictOf(P.ready), `${lang}: the phone page is up`)) continue;
  await P.ev(`window.app.browseYourself(${JSON.stringify(PID)}, { label: 'work' }); true`);
  const live = await until(() => P.h('if (!L) return null; const s = L.state(); return s.mode === "takeover" && s.mine && s.frames >= 1 ? true : null;').catch(() => null), 40000, 200);
  if (!ok(!!live, `${lang}: his window drives on the phone`)) { P.close(); continue; }
  await sleep(700); // the fold settles (one layout per frame)
  const m = await P.h(`const bar = L.el().querySelector('.browser-live-bar'); const br = bar.getBoundingClientRect();
    const items = [...bar.children].filter((e) => getComputedStyle(e).display !== 'none' && !e.classList.contains('bar-folded')).map((e) => { const r = e.getBoundingClientRect(); return { cls: e.className, text: e.textContent, l: r.left, r: r.right, t: r.top, b: r.bottom, h: r.height, sw: e.scrollWidth, cw: e.clientWidth }; });
    const addr = L.el().querySelector('.browser-live-address-input').getBoundingClientRect();
    const end = L.el().querySelector('.browser-live-end-line');
    return { bar: { l: br.left, r: br.right, h: br.height }, items, addrW: addr.width, kbd: L.state().kbdBtn, end: end ? end.textContent : '', words: [...L.el().querySelectorAll('.browser-live-bar button, .browser-live-mode')].map((e) => e.textContent + ' ' + (e.title || '')).join(' | ') };`);
  const outside = m.items.filter((x) => x.l < m.bar.l - 0.5 || x.r > m.bar.r + 0.5);
  const tall = m.items.filter((x) => x.h > 28);
  const clipped = m.items.filter((x) => x.cw > 0 && x.sw > x.cw + 1 && !/browser-live-url/.test(x.cls));
  const overlap = []; for (let i = 0; i < m.items.length; i++) for (let j = i + 1; j < m.items.length; j++) { const a = m.items[i], b = m.items[j]; if (a.l < b.r - 0.5 && b.l < a.r - 0.5 && a.t < b.b - 0.5 && b.t < a.b - 0.5) overlap.push(a.cls + ' × ' + b.cls); }
  ok(!outside.length && !tall.length && !clipped.length && !overlap.length, `${lang}: every bar item on ONE line inside the 360 px bar, none clipped, none overlapping (${m.items.map((x) => (x.text || '').trim().slice(0, 14)).filter(Boolean).join(' · ')})`, JSON.stringify({ outside, tall, clipped, overlap }));
  ok(m.addrW >= 120, `${lang}: the address field keeps room to type (${Math.round(m.addrW)} px)`);
  ok(m.kbd === true, `${lang}: the Keyboard button is shown while he drives on a touch device`);
  const sl = await P.h('const n = L.el().querySelector(".browser-live-share-line"); if (!n) return null; const r = n.getBoundingClientRect(); return { text: L.state().shareLine, shown: getComputedStyle(n).display !== "none", sw: n.scrollWidth, cw: n.clientWidth, h: r.height };');
  const wantShare = { en: SHARE_EN, zh: zhSays('Agents on this profile can also see and drive this tab'), ja: 'このプロファイルのエージェントもこのタブを見て操作できます' }[lang];
  ok(gateOf(sl) && gateOf(sl.shown) && sl.text === wantShare && sl.sw <= sl.cw + 1, `${lang}: option A's line in ${lang}, inside the 360 px window ("${sl && sl.text}")`, JSON.stringify(sl));
  if (lang === 'ja') ok(!/[“”]/.test(m.words + m.end), 'ja: no “ ” in the bar or the end line', m.words + ' || ' + m.end);
  if (lang !== 'en') ok(!/Close|Quit the whole browser|You are browsing/.test(m.words), `${lang}: the bar speaks ${lang} (no English left)`, m.words);
  await P.h('window.app.wm.closeWindow(w.id); return true;');
  P.close();
}
// B-1279 (主开发 r8789): THE PRODUCT's ROAD before any leg can end the hub — the hub's own stop of every browser its keeper names (each
// profile and each conversation's own browser, each bounded and said): what (a) to (f) started keeps its daemons' sockets in the
// product's short shared folder, which no identity end of the run may touch; then each named identity read again
if (hubLives()) { try { await hubStopAll(api); } catch (e) { console.log(`  · the hub's stop could not be asked: ${e && e.message}`); } holdHub(); }
// ═══ (g) B-b56d — THE OWNER'S RULING B (2026-11-18): THE PERSON BROWSES ALONE, A SITE ASKS FOR A SIGN-IN ⇒ VIBESPACE'S FORM IN THEIR WINDOW ═══
console.log('— (g) B-b56d: a profile only the person browses; a stand-in site asks for an HTTP sign-in ⇒ the form in their window, Sign in and Cancel');
if (!require('../src/server/browser-dialogs.js').PERSON_SIGNIN_HOOK) skip("(g) B-b56d, every leg: the person's sign-in hook is OUT of this release (PERSON_SIGNIN_HOOK false, the coordinator's order 2026-11-18 23:56Z) — (g) runs again when the hook is back, and proves it on the box");
else {
  // B-b56d (2.369.413, the coordinator's ruling 2026-11-19 01:42Z): (g) proves BOTH ROADS BY NAME, each started on purpose, so a box with
  // a display and a runner without one judge the same. (g2) THE DISPLAY ROAD first (the browser's own sheet, the true words, a picture);
  // (g1) THE DRIVER ROAD after it (the form — its law 8 ends by killing this suite's own hub, so it runs last)
  const SITE0 = `http://127.0.0.1:${CP}`;
  // the road is the profile's RECORD (launch + display session: pictureSourceOf's own facts), never L.x().source — the person's
  // window keeps the page's picture by design (renderPicture returns before it sets a source when H). Declared HERE, where both
  // roads — (g2) and (g1) — see it (the round w890up8gp must: (g1) called it out of scope)
  const recOf = (pid) => `(() => { const b = window.app && window.app._browserProfiles && window.app._browserProfiles.browsers; const r = b ? b[${JSON.stringify(pid)}] : null; return r ? { launch: r.launch || null, ds: r.displaySession && r.displaySession.id ? String(r.displaySession.id) : null, state: r.state || null } : null; })()`;
  console.log('— (g2) the DISPLAY road: «alone-x» started with the hub\'s default (a display here ⇒ the attach road, the X picture)');
  const mkX = await api('POST', '/api/browser/profiles', { label: 'alone-x' });
  const PIDX = mkX.json && mkX.json.profile ? mkX.json.profile.id : null;
  const AX = PIDX ? await page({ lang: 'en' }) : null;
  if (ok(!!PIDX && gateOf(AX) && verdictOf(AX.ready), `a second profile no conversation uses ("alone-x", ${PIDX}) and its viewer page`, JSON.stringify(mkX.json))) {
    await AX.ev(`window.app.browseYourself(${JSON.stringify(PIDX)}, { label: 'alone-x' }); true`);
    const liveX = await until(() => AX.h('if (!L) return null; const s = L.state(); return s.mode === "takeover" && s.mine && s.frames >= 1 ? true : null;').catch(() => null), 60000, 200);
    const onAttach = attachSaid(PIDX);
    const recX = liveX ? await until(() => AX.ev(recOf(PIDX)).then((r) => (r && r.launch ? r : null)).catch(() => null), 10000, 200) : null;
    if (!liveX) ok(false, 'the person browses "alone-x"');
    else if (!onAttach || !recX || recX.launch !== 'attach' || !recX.ds) skip(`(g2) the display road: this machine started «alone-x» on the driver road (launch ${recX ? recX.launch : 'unknown'}${recX && recX.ds ? '' : ', no display session'}${onAttach ? '' : ', no «started on the ATTACH road» line'}) — no display here; the box with xpra judges it`);
    else {
      ok(true, `(g2) «alone-x» runs on the DISPLAY road: started on the ATTACH road, its record names display session ${recX.ds}`);
      const typeX = async (url) => { await AX.h('const i = L.el().querySelector(".browser-live-address-input"); if (!i) return false; i.focus(); i.select(); return true;'); await AX.call('Input.insertText', { text: url }); await AX.key('Enter', { code: 'Enter', vk: 13, text: '\r' }); };
      const toastsNow = () => AX.ev('[...document.querySelectorAll(".global-toast")].map((n) => n.textContent).join(" | ")').catch(() => '');
      await typeX(`${SITE0}/auth?n=x1`);
      const barX = await until(() => AX.h('const b = L.el().querySelector(".browser-live-dialog"); return b && b.style.display !== "none" && /in its own window/.test(b.textContent) ? b.textContent : null;').catch(() => null), 30000, 200);
      ok(!!barX && gateOf(/Chrome asks you to sign in — in its own window, which this view does not show/.test(barX)) && gateOf(/VibeSpace never sees them/.test(barX)) && !/Take over/.test(barX) && verdictOf(barX.includes(`127.0.0.1:${CP}`)),
        `(g2) the site asks ⇒ the person's window SAYS the browser's own sheet in its window, who asks named, the person's own hint ("${String(barX || '').slice(0, 140)}")`, String(barX));
      const said = await until(() => journal.split('\n').some((l) => l.includes(`${PIDX}: the user's open asks for a sign-in — the browser shows its own sheet in its window`)), 15000, 200);
      const toasts = await toastsNow();
      ok(!!said && !journal.split('\n').some((l) => l.includes(`${PIDX}: the user's open did not go through`)) && !/Could not open it/.test(String(toasts)),
        '(g2) the open is SAID as the sheet — the keeper\'s «asks for a sign-in — the browser shows its own sheet in its window», never «did not go through»; no «Could not open it» toast', JSON.stringify({ said, toasts }));
      const doorX = await until(() => AX.h('const d = L.el().querySelector(".browser-live-deskdoor"); return d && d.style.display !== "none" && d.dataset.ds ? d.dataset.ds : null;').catch(() => null), 10000, 200);
      ok(!!doorX && doorX === recX.ds, `(g2) the door to that window: «Open in Desktop» drawn in the person's window, naming the profile's display session (${doorX} vs ${recX.ds})`);
      // (c) the picture of the person's window on the display road — read by the coordinator (int361 sets B56D_SHOT_DIR on the box)
      if (process.env.B56D_SHOT_DIR) {
        try { fs.mkdirSync(process.env.B56D_SHOT_DIR, { recursive: true }); const shot = await AX.call('Page.captureScreenshot', { format: 'png' }); const f = path.join(process.env.B56D_SHOT_DIR, 'b56d-display-road-sheet.png'); fs.writeFileSync(f, Buffer.from(shot.result.data, 'base64')); ok(fs.statSync(f).size > 0, `(c) PICTURE of the person's window: ${f}`); } catch (e) { ok(false, `(c) the picture was asked (B56D_SHOT_DIR) and not taken: ${e && e.message}`); }
      } else console.log('    PICTURE: not asked (B56D_SHOT_DIR unset)');
    }
    await hubAsk('POST', `/api/browser/browse/${HM.humanKeyFor(PIDX)}/quit`, `the hub's quit of ${HM.humanKeyFor(PIDX)}`);
  }
  try { AX && AX.close(); } catch { }
  console.log('— (g1) the DRIVER road: «alone» started HEADLESS on purpose (the hub\'s browser.headed false for its launch) ⇒ the screencast and VibeSpace\'s form');
  await api('PATCH', '/api/settings', { 'browser.headed': false });
  const mk = await api('POST', '/api/browser/profiles', { label: 'alone' });
  const PID2 = mk.json && mk.json.profile ? mk.json.profile.id : null;
  const A = await page({ lang: 'en' });
  if (ok(!!PID2 && verdictOf(A.ready), `a profile no conversation uses ("alone", ${PID2}) and a viewer page`, JSON.stringify(mk.json))) {
    await A.ev(`window.app.browseYourself(${JSON.stringify(PID2)}, { label: 'alone' }); true`);
    const liveA = await until(() => A.h('if (!L) return null; const s = L.state(); return s.mode === "takeover" && s.mine && s.frames >= 1 ? true : null;').catch(() => null), 60000, 200);
    const recA = liveA ? await until(() => A.ev(recOf(PID2)).then((r) => (r && r.launch ? r : null)).catch(() => null), 10000, 200) : null;
    ok(!!liveA && !attachSaid(PID2) && !!recA && recA.launch !== 'attach', `(g1) «alone» runs on the DRIVER road (started headless on purpose; its record's launch ${recA ? recA.launch : '?'}) — the form's road on every machine`, JSON.stringify(recA));
    if (ok(!!liveA, 'the person browses "alone" — its browser launched by their press, no conversation holds it (the watch is the person\'s)')) {
      // the close's rule (c): A RAW PRESS AT A COORDINATE checks the top element at that point FIRST — a counted step that says what
      // stands there; a press whose point another element covers is not made (and the leg goes red by name)
      const pressedAt = [];
      const pressSel = async (sel) => {
        const p = await until(() => A.rectOf(sel), 10000, 100);
        const top = p ? await A.ev(`(() => { const t = document.elementFromPoint(${p.x}, ${p.y}), want = document.querySelector(${JSON.stringify(sel)}); return t ? { ok: !!want && (t === want || want.contains(t)), at: t.tagName.toLowerCase() + (typeof t.className === 'string' && t.className ? '.' + t.className.trim().split(' ').filter(Boolean).join('.') : '') } : { ok: false, at: null }; })()`).catch(() => null) : null;
        pressedAt.push({ sel, at: top ? top.at : null, ok: !!(top && top.ok) });
        if (!p || !top || !top.ok) return false;
        await A.clickAt(p.x, p.y); return true;
      };
      const typeA = async (url) => { await A.h('const i = L.el().querySelector(".browser-live-address-input"); if (!i) return false; i.focus(); i.select(); return true;'); await A.call('Input.insertText', { text: url }); await A.key('Enter', { code: 'Enter', vk: 13, text: '\r' }); };
      const SITE = `http://127.0.0.1:${CP}`, CANCEL = `http://127.0.0.1:${CP2}`; // B-b56d cure 3: the loopback, two origins (the box run 691f34c0b reached no mapped name)
      // B-b56d cure 3: THE LEG PLACES ITSELF — a page that never reports is read where it stands: the «alone» tabs as Chrome itself
      // lists them (its own DevTools port: an error page, or the load still pending), and the hub's journal lines naming the profile
      const placeAlone = async (why) => {
        try {
          const hk2 = await api('GET', '/api/browser/housekeeping'); const d2 = ((hk2.json && hk2.json.profiles) || []).find((r) => r.id === PID2)?.dir || null;
          let port = null; try { port = d2 ? Number(fs.readFileSync(path.join(d2, 'DevToolsActivePort'), 'utf8').split('\n')[0]) || null : null; } catch { port = null; }
          let tabs = null; try { tabs = port ? (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).filter((t) => t.type === 'page').map((t) => ({ url: t.url, title: t.title })) : null; } catch { tabs = null; }
          console.log(`    PLACE (${why}): the «alone» tabs as Chrome itself lists them (port ${port}): ${JSON.stringify(tabs)}`);
          for (const l of journal.split('\n').filter((x) => x.includes(String(PID2))).slice(-15)) console.log(`    PLACE journal: ${l.slice(0, 300)}`);
        } catch (e) { console.log(`    PLACE (${why}): not read — ${e && e.message}`); }
      };
      // its read (M1): the page under the form counts every key it is sent — the person types into the FORM, never into the page
      // B-9f3d (主开发 r7682 (2)): THE SUITE'S OWN PAGE SEAM over the address act's answer (window.fetch wrapped BY THE SUITE, nothing of
      // the product changed): it counts the navigate POSTs (asked) and each answer the page has READ and acted on (landed: one turn after
      // its body is read, so the page's own .then has run); `holdNext` holds the next answer until the suite lets it go
      await A.ev(`(() => { if (window.__vsNav) return true; const of = window.fetch.bind(window); const N = window.__vsNav = { asked: 0, landed: 0, holdNext: false, held: null, release() { const r = N.held; N.held = null; if (r) r(); return !!r; } }; window.fetch = (u, o) => { const p = of(u, o); if (!/\\/api\\/browser\\/browse\\/[^/]+\\/navigate$/.test(String(u))) return p; N.asked++; const hold = N.holdNext; N.holdNext = false; return p.then((res) => { const j = res.json.bind(res); res.json = () => j().then((v) => { setTimeout(() => { N.landed++; }, 0); return v; }); return hold ? new Promise((r) => { N.held = () => r(res); }) : res; }); }; return true; })()`);
      const navNow = () => A.ev('window.__vsNav ? { asked: window.__vsNav.asked, landed: window.__vsNav.landed, held: !!window.__vsNav.held } : null').catch(() => null);
      // the scene's premise a FACT: a next typing starts only after the last address act's OWN answer landed (never the page's report alone)
      const navLanded = async (tag) => { const n = await until(async () => { const x = await navNow(); return x && x.asked > 0 && x.landed >= x.asked ? x : null; }, 30000, 50); if (!n) console.log(`    · (g1) the address act's own answer had NOT landed before ${tag} (30 s): ${JSON.stringify(await navNow())}`); return n; };
      await A.ev('window.__vsNav.holdNext = true');
      await typeA(`${SITE}/keys?n=k1`);
      const k1 = await innerUntil('k1', () => true, 20000);
      if (!k1) await placeAlone('the key-counting page never reported');
      const formNow = 'const b = L.el().querySelector(".browser-live-dialog"); return b && b.style.display !== "none" && b.querySelector(".browser-live-prompt-user") ? { text: b.textContent, bold: !!b.querySelector("b"), dialog: !!b.querySelector(".browser-live-prompt-pass") } : null;';
      // B-9f3d, THE LAW DRIVEN: the k1 act's answer is HELD in the page while the person types the next address, then let go before its
      // Enter — it lands and takes nothing: the caret and the typed address stay in the box, and that Enter opens the sign-in page
      const heldK1 = await until(async () => (((await navNow()) || {}).held === true ? true : null), 15000, 50);
      await A.h('const i = L.el().querySelector(".browser-live-address-input"); if (!i) return false; i.focus(); i.select(); return true;');
      await A.call('Input.insertText', { text: `${SITE}/auth?n=sign1` });
      await A.ev('window.__vsNav.release()');
      const landedK1 = await until(async () => { const x = await navNow(); return x && x.landed >= 1 ? x : null; }, 15000, 50);
      const kept = await A.h('const i = L.el().querySelector(".browser-live-address-input"); return i ? { caret: document.activeElement === i, value: i.value } : null;').catch(() => null);
      ok(heldK1 === true && landedK1 !== null && kept !== null && kept.caret === true && kept.value === `${SITE}/auth?n=sign1`,
        'B-9f3d: the first address\'s answer HELD in the page while the person typed the next one, then let go — it LANDED and took nothing: the caret and the typed address stayed in the address box', JSON.stringify({ heldK1, landedK1, kept }));
      await A.key('Enter', { code: 'Enter', vk: 13, text: '\r' });
      const bar1 = await until(() => A.h(formNow).catch(() => null), 30000, 200);
      if (!bar1) await placeAlone('no sign-in form came');
      ok(gateOf(bar1) && gateOf(/The page asks you to sign in/.test(bar1.text)) && gateOf(bar1.text.includes(`127.0.0.1:${CP}`)) && gateOf(bar1.text.includes('Lane <b>Realm</b>')) && !bar1.bold && verdictOf(bar1.dialog),
        `the site asks ⇒ VibeSpace's sign-in form in THE PERSON'S window, naming who asks — the host and the realm, the realm drawn as TEXT ("${String(bar1 && bar1.text).slice(0, 120)}")`, JSON.stringify(bar1));
      // a REAL click on each box and real keys (Input.dispatchKeyEvent into the app page), one by one
      const clickedU = await pressSel('.browser-live-prompt-user'); for (const ch of 'ann') await A.key(ch);
      const clickedP = await pressSel('.browser-live-prompt-pass'); const half = Math.ceil(PWG.length / 2); for (const ch of PWG.slice(0, half)) await A.key(ch);
      // 主开发 (1): a MODE RECORD arrives while the caret is in the secret's box (the real socket handler, the record the bridge sends when the input state moves)
      const modeIn = await A.h('const s = L.state(); const ws = L.ws(); if (!ws || typeof ws.onmessage !== "function") return false; ws.onmessage({ data: JSON.stringify({ type: "mode", mode: "takeover", holder: s.holder, mine: true, since: s.modeSince || 0, cause: null, human: true }) }); return document.activeElement && document.activeElement.classList.contains("browser-live-prompt-pass");').catch(() => null);
      for (const ch of PWG.slice(half)) await A.key(ch);
      const boxes = await A.h('const u = L.el().querySelector(".browser-live-prompt-user"), p = L.el().querySelector(".browser-live-prompt-pass"); return u && p ? { user: u.value, passLen: p.value.length, focus: document.activeElement === p } : null;').catch(() => null);
      ok(modeIn === true, '主开发 (1): a mode record arrived while the caret was in the secret\'s box — the caret STAYED there', String(modeIn));
      ok(!!k1 && gateOf(clickedU) && gateOf(clickedP) && gateOf(boxes) && boxes.user === 'ann' && boxes.passLen === PWG.length && gateOf(boxes.focus) && (reports.get('k1') || {}).keys === 0,
        'its read (M1): a real click on each box and real keys land IN THE FORM (the user name, every character of the password) — the page under it was sent NO key', JSON.stringify({ boxes, k1: reports.get('k1') }));
      ok(verdictOf(await pressSel('.browser-live-prompt-signin')), 'a real click on Sign in');
      const signed = await innerUntil('sign1', (r) => r.ok === true, 20000);
      const gone1 = await until(() => A.h('const b = L.el().querySelector(".browser-live-dialog"); return !b || b.style.display === "none" || !b.querySelector(".browser-live-prompt-user");').catch(() => null), 10000, 200);
      ok(!!signed && signed.user === 'ann' && !!gone1 && (reports.get('k1') || {}).keys === 0, 'their Sign in reaches the site — the page commits (the site saw the user name and password), the form goes, and the page under it never got a key', JSON.stringify({ signed, gone1, k1: reports.get('k1') }));
      // law 6, AFTER the form proved the hook armed on this tab (its read, S4): a page with no challenge loses no request
      await navLanded('plain1');
      await typeA(`${SITE}/plain?n=plain1`);
      const plain = await innerUntil('plain1', (r) => r.loaded === true, 30000);
      ok(gateOf(plain) && plain.imgs === 12 && hits.get('plain1') === 13, `law 6: a page with no challenge, the sign-in hook armed on this tab (the form just came through it) — the page and its 12 images each reach the site ONCE and the page loads (${hits.get('plain1')} requests)`, JSON.stringify({ plain, hits: hits.get('plain1') }));
      // Cancel on ANOTHER ORIGIN (its read, M2: Chrome sends the answer it just used to the same origin by itself — no challenge there): the second loopback port
      await navLanded('sign2');
      await typeA(`${CANCEL}/auth?n=sign2`);
      const bar2 = await until(() => A.h(formNow).catch(() => null), 30000, 200);
      ok(!!bar2 && verdictOf(await pressSel('.browser-live-prompt-cancel')), 'the next sign-in: the form again, and a real click on its Cancel');
      ok(pressedAt.length === 4 && verdictOf(pressedAt.every((x) => x.ok)), `the close's rule (c): each of the ${pressedAt.length} raw presses found its own element on top at its point first (${pressedAt.map((x) => x.at).join(' · ')})`, JSON.stringify(pressedAt));
      const refused = await innerUntil('sign2', (r) => r.refused === true, 20000);
      ok(!!refused, 'their Cancel ⇒ the page commits the site\'s own 401 body — the page is never left hanging', JSON.stringify(refused));
      const dataHits = []; const walk = (d, depth = 0) => { if (depth > 8) return; let es = []; try { es = fs.readdirSync(d, { withFileTypes: true }); } catch { return; } for (const e of es) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p, depth + 1); else if (e.isFile()) { try { const st = fs.statSync(p); if (st.size < 32 * 1024 * 1024 && fs.readFileSync(p).includes(PWG)) dataHits.push(p); } catch { } } } };
      walk(path.join(INST, 'data'));
      ok(!journal.includes(PWG) && dataHits.length === 0, 'law 1: the typed password is in no journal line of the hub and in no file of its data folder (it went to that browser\'s answer only)', JSON.stringify(dataHits));
      // LAW 8 (主开发 15:42Z): WHAT THE ARMED HOOK COSTS A PAGE LOAD — the same chain of loads with the hook armed (the window open) and
      // with none (the window walked away: the tab stays, the hook goes), median and worst, printed (numbers, never a bound); a stall
      // PLACED in the hub's loop (SIGSTOP of the scratch hub this suite started — no load) while a request is paused; and the hub's
      // socket to Chrome ENDING mid-pause (the hub killed): Chrome releases the request by itself
      const K8 = 12;
      const med8 = (xs) => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
      const worst8 = (xs) => [...xs].sort((a, b) => a - b)[xs.length - 1];
      const chainOf = (n) => { const xs = []; for (let i = 0; i < K8; i++) { const r = reports.get(`${n}-${i}`); if (!r) return null; xs.push(r.wait); } return xs; };
      await typeA(`${SITE}/chain?n=hk&i=0&k=${K8}`);
      const hooked = await until(() => chainOf('hk'), 90000, 150);
      await typeA(`${SITE}/gate?n=un&k=${K8}`);
      const gateUn = await innerUntil('gate-un', () => true, 20000);
      const hookSaid = (w) => journal.split('\n').filter((l) => l.includes(`${PID2}: the person's sign-in hook ${w} on tab`)).length;
      const off0 = hookSaid('off');
      await A.h('window.app.wm.closeWindow(w.id); return true;');
      const readOff = await until(() => hookSaid('off') > off0, 15000, 100); // 主开发 (5): the hook READ as off (the watch's own line), never a fixed sleep
      releaseGate('un');
      const unhooked = await until(() => chainOf('un'), 90000, 150);
      console.log(`    law 8 numbers (${K8} page loads each, requestStart − fetchStart): the hook armed — median ${hooked ? med8(hooked) : '?'} ms, worst ${hooked ? worst8(hooked) : '?'} ms; no hook — median ${unhooked ? med8(unhooked) : '?'} ms, worst ${unhooked ? worst8(unhooked) : '?'} ms`);
      ok(!!readOff, '主开发 (5): the window walked away ⇒ the journal says the person\'s sign-in hook is OFF before the no-hook loads start');
      ok(!!hooked && !!gateUn && !!unhooked, `law 8: ${K8} page loads with the sign-in hook armed and ${K8} with no hook (the window walked away, the tab kept) — every one loaded (the numbers printed above)`, JSON.stringify({ hooked, unhooked }));
      const armed0 = hookSaid('armed');
      await A.ev(`window.app.browseYourself(${JSON.stringify(PID2)}, { label: 'alone' }); true`);
      const again = await until(() => A.h('if (!L) return null; const s = L.state(); return s.mode === "takeover" && s.mine && s.frames >= 1 ? true : null;').catch(() => null), 40000, 200);
      const readArmed = again ? await until(() => hookSaid('armed') > armed0, 20000, 100) : false; // 主开发 (5): the hook READ as armed before the stall
      ok(!!readArmed, '主开发 (5): the window back ⇒ the journal says the person\'s sign-in hook is ARMED before the stall');
      await typeA(`${SITE}/gate?n=st&k=1`);
      const gateSt = again ? await innerUntil('gate-st', () => true, 20000) : null;
      const STALL_MS = 2000;
      let stalled = false;
      if (gateSt && readArmed) { srv.kill('SIGSTOP'); stalled = true; releaseGate('st'); await sleep(STALL_MS); seen8.push('SIGCONT'); srv.kill('SIGCONT'); } // its own spawn, by the handle (主开发 r5980)
      const st = stalled ? await innerUntil('st-0', () => true, 30000) : null;
      console.log(`    law 8: the hub's loop held ${STALL_MS} ms (SIGSTOP) while the page's request was paused — the page's request waited ${st ? st.wait : '?'} ms, then the page loaded`);
      const iCont = seen8.indexOf('SIGCONT'), iReq = seen8.indexOf('chain:st-0');
      ok(!!st && iCont >= 0 && iReq > iCont, `law 8: a stall PLACED in the hub's loop while the person's page load is paused — the page's request reached the site only AFTER the hub turned again (the whole ${STALL_MS} ms stall, by order — never a ms bound), then the page loaded (no error page)`, JSON.stringify({ again: !!again, gateSt: !!gateSt, st, seen: seen8.slice(-4) }));
      ok(!journal.includes(PWG), 'law 1 (again, before the hub ends below): the typed password is in no journal line');
      await typeA(`${SITE}/gate?n=rl&k=1`);
      const gateRl = await innerUntil('gate-rl', () => true, 20000);
      let before = null;
      // B-1279 (主开发 r8537 F5): the hub's records and tree read once more right before this leg ends the hub, and the leg named as its end
      if (gateRl) { holdHub(); srv.kill('SIGSTOP'); releaseGate('rl'); await sleep(1500); before = reports.has('rl-0'); srv.kill('SIGKILL'); procs.delete(srv); hubEndedBy = 'leg (g1) law 8'; }
      const rl = gateRl ? await innerUntil('rl-0', () => true, 30000) : null;
      ok(before === false && !!rl, 'law 8: the hub\'s socket to Chrome ENDS while the page\'s request is paused (the hub held, then killed) — Chrome releases the request by itself and the page loads', JSON.stringify({ before, rl }));
    }
    await hubAsk('POST', `/api/browser/browse/${HM.humanKeyFor(PID2)}/quit`, `the hub's quit of ${HM.humanKeyFor(PID2)}`);
  }
  try { A.close(); } catch { }
}
// B-1279 (主开发 r8789): a leg ended the hub, and what (g) started keeps its daemons' sockets in the product's short shared folder,
// which no identity end of the run may touch. The product's own road ends them: a SECOND hub on the same install (the same records,
// booted through the suite's one boot site),
// asked to stop every browser it names (each bounded, said), its records and tree read while it lives, then ended by its handle
if (hubEndedBy) {
  const PORT_B = await freePort(); let jB = '';
  const srvB = bootHub(PORT_B);
  procs.add(srvB); srvB.stdout.on('data', (d) => { jB += d; }); srvB.stderr.on('data', (d) => { jB += d; });
  const upB = await until(() => jB.includes('Ready.'), 60000, 100);
  holdHub();
  if (upB) { try { await hubStopAll(async (method, p) => { const res = await fetch(`http://127.0.0.1:${PORT_B}${p}`, { method }); let json = null; try { json = await res.json(); } catch { } return { status: res.status, json }; }); } catch (e) { console.log(`  · the second hub's stop could not be asked: ${e && e.message}`); } }
  else console.log(`  · a second hub on the same install did not boot in 60 s: the product's road could not run for what (g) started (${jB.slice(-160).replace(/\s+/g, ' ')})`);
  holdHub(); try { srvB.kill('SIGKILL'); } catch { } procs.delete(srvB);
}
await hubAsk('POST', `/api/browser/browse/${HK}/close`, `the hub's close of ${HK}`);
try { wsMain.close(); } catch { } try { bws.close(); } catch { } outer.close(); col.close(); col2.close();
await done();
