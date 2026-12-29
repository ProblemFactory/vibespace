#!/usr/bin/env node
// THE PICTURE SWITCH — THE REAL LEGS (heavy; lane browser-x-in-window, design q-026 r1 §2.1 / §3 row B2, 2026-10-23 — the
// owner: 「目前 chrome 还是没有被放进 browser 窗口里面」). B1 put the agent's Google Chrome on an xpra display of its own and the live
// view still drew the CDP screencast — Chrome's own sign-in sheet, file windows and PIN prompts were never in the Browser
// window. This suite drives the REAL stack (a scratch server with its own data/, HOME and XDG root; a fake claude; the REAL
// agent-browser and the machine's Google Chrome on the ATTACH road — the keeper's own Chrome on a display-for-browser xpra
// session; a headless Chrome as the VIEWER running the real bundle) through the product's own surfaces:
//   ① the live view of that browser shows the X PICTURE (the display session's xpra stream through the ONE desktop bridge,
//      the desktop app window's view): the source verdict is 'x' and the badge's tooltip says "the browser's own window";
//      ONE window drawn (this conversation's); the PIXEL at a page element's centre in the X picture equals the CDP
//      screenshot's pixel there (visual verification is pixel-compare, never eyeball); the screencast canvas is hidden;
//   ② a NATIVE DIALOG — HTTP Basic from a local server — is Chrome's own sheet on this road: the agent's `open` answers
//      `[dialog_open]` with "Chrome's own sign-in sheet ("Sign in", …)", its NEXT verb too (by name, nothing ran), `dialog
//      status` names it; the sheet is VISIBLE in the X picture (near-white sheet pixels over a dark page) — and the RED
//      control: the screencast source on the same scene (the CDP screenshot) has NONE; the bar says so, no product form;
//   ③ THE INPUT SIDE: keys a Watch viewer forces down its xpra socket are CUT by the bridge (the sign-in below would fail
//      with them); Take over (a real click) ⇒ the X view is active and the person's keys (u, Tab, p, Enter — the viewer
//      page's own keyboard) answer the sheet: the page signs in; input latency measured (a click through the X picture to
//      the page's own pointerdown clock);
//   ④ Hand back (a real click) ⇒ Watch again, the agent's next verb runs (the signed-in page's title) and is told the sheet
//      closed in Chrome's window;
//   ⑥ (lane desktop-x-seat-browser) ONE PERSON, ONE SEAT: the desktop window on the browser's display says Watch (who + the way),
//      a Watch viewer held VIBESPACE_XSEAT_HOLD_MS (5 min) is never dropped by xpra, its door «Browse yourself» opens his own tab ⇒
//      an INPUT seat (r2): every Chrome window already on the display keeps its geometry, and his click + Escape answer Chrome's
//      OWN passkey dialog over his page (CDP's own clicks never do — measured beside it); r3: his click on a <select> of his page
//      opens Chrome's popup (an override-redirect window: no name, no class, no transient-for) and his click there picks an option;
//      r5: an agent's window mapped over his resting pointer (on top in X, drawn under his) — his press, no move, is raised in X
//      first and lands in HIS page (the X stack read before and after, by xwininfo: the raise read off X, never assumed).
//   ⑨ r7593 (the owner's incident 2026-12-02): a person's watch of a tab HIDDEN in its window on the X view draws that tab's own polled
//      picture with its words and HOLDS it — the X stream never closes and opens again; pictures en + zh (the plants said in the scene).
//      B-4de8 (主开发 r7688): the same watch in Chinese in a SECOND page BESIDE the first page's own watch of that tab — each draws the
//      tab's own picture (the capture count is the tab's); the first page then follows the agent and the second page's watch, alone,
//      keeps it. Its red: the .430 release (the second page drew the agent's window and said nothing — the placing row 9021bf6ef).
// SKIPs (with the reason) without dtach, the real agent-browser at the attach road's own minimum (src/browser-attach.js
// ATTACH_MIN_DRIVER, r2876), Google Chrome, xpra / xauth, or when the server
// took the driver road. Scratch only (/tmp/vs-xpicture-<pid>): never ~/.agent-browser, never the owner's display or bus,
// never `close --all`, never the production data/. PNGs: VIBESPACE_XPIC_PNG_DIR (optional) receives the viewer's picture.
// Run: npm run build && node scripts/test-browser-x-picture.mjs
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { spawn, execFileSync, execFile } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch, freePort, ONBOARDED_SOURCE, vncEnv, endRootedProcesses, CHROME_STORE, CHROME_QUIET, chromeNamesProgram, driverHome, anchored } from './scratch.mjs';
import { coverScenes, coverMatrixPage } from './fixtures/cover-matrix.mjs'; // row B-8b15 (主开发 r8212 (b)): the generated cover matrix (after the scratch import: §113)
import { launchChrome as doorLaunchChrome, waitPortFile } from './cdp-page-target.mjs'; import { DRIVER } from './scratch.mjs';   // the ONE sentence a driver-less skip begins with (主开发 r2095)
import { idOf } from './lib/ends-by-identity.mjs'; // 主开发 r5980: a process by its pid AND its start time
import { createHeld, holdBrowserRecords, holdSessionMetas, holdVncRecord, holdDesktopRecords, endHeld, holdSocketDaemons, verdict as endVerdict, driverEnv, nameRoad } from './lib/keeper-record-ends.mjs';   // B-1279 (主开发 r8217 / r8222): the run's own facts, ended by identity
import { verdictOf, gateOf } from './lib/check.mjs';
import { envWriteLine, ownEnvLook, lookWords, OWN_NAMES } from './lib/stand-in-env.mjs';   // 主开发 r13186: the stand-in's environment, written whole and taken by its conversation's own names
import { handedBrowser, handOn, asChrome, whoAnswered } from './lib/browser-handed.mjs';   // 主开发 r19255: a browser named from outside, and which one answered
const require = createRequire(import.meta.url);
// the suite's own copy of its WHOLE output (VIBESPACE_XPIC_LOG=<file>): ci.mjs keeps a GREEN suite's output nowhere, and the hotfix's
// step seven is READ by its lines at the cut — every console line is also appended there
if (process.env.VIBESPACE_XPIC_LOG) { const f = process.env.VIBESPACE_XPIC_LOG; const tee = (orig) => (...a) => { try { fs.appendFileSync(f, a.map(String).join(' ') + '\n'); } catch { } return orig(...a); }; console.log = tee(console.log.bind(console)); console.error = tee(console.error.bind(console)); }
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const F = require('../src/browser-facts.js');
const { driverAtLeast: abAtLeast, ATTACH_MIN_DRIVER } = require('../src/browser-attach.js');   // the attach road's own minimum, never a version typed here (r2876)
const PIC = require('../src/browser-picture.js');
const PIC_W = require('../src/browser-windows.js'); // B-4de8 (r7762): the capture claim's window, said beside its measure
const DD = require('../src/desktop-display.js');
const { WebSocket } = require('ws');

let pass = 0, fail = 0, skipped = 0;
const ok = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (extra ? '\n    ' + String(extra).slice(0, 1200) : '')); } return !!c; };
const skip = (n) => { skipped++; console.log('  ⊘ SKIP ' + n); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (pred, ms, every = 50) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { let v = null; try { v = await pred(); } catch { v = null; } if (v) return v; await sleep(every); } try { return await pred(); } catch { return null; } };
const T0 = Date.now();
const ROOT = scratch('xpicture');
try { fs.rmSync(ROOT, { recursive: true }); } catch { }
fs.mkdirSync(ROOT, { recursive: true });
const RUN_TMP = path.join(ROOT, 'tmp'); fs.mkdirSync(RUN_TMP, { recursive: true, mode: 0o700 });   // B-1279 (主开发 r8722) with B-2241: the TMPDIR every program of the run is handed is the run's own
const procs = new Set();
// B-1279 (主开发 r8217 / r8222): EVERY KIND this suite starts, by a fact the run holds — never a listing of the machine's processes.
// - the hub (its handle) and its own tree, read while it lives; the viewer Chromes by their handles with their own children;
// - the hub keeper's records (its data/browser-profiles.json, tied by the socket folder under ROOT — its HOME and XDG root are
//   under it): each conversation's driver daemon with its process group, the browser it recorded, and their children read while
//   they live (the product's own stop leaves no crash handler — lane bl-vault's row one, 主开发 r8502 (a child read while the browser lives is the net));
// - the desktop keeper's records (data/desktop-apps.json: xpra and its Xvfb, by their recorded pids and starts, with their
//   trees — K4), the VNC keeper's (data/vnc.json, this run's display and port) and each conversation's session meta
//   (data/session-meta: wrapper, child, the session keeper as the wrapper's parent while it lives — K7).
// Held every second while the hub lives (a browser the legs or the keeper end between two commands is held while it lived), after
// every CLI command of the legs and every session made, and at the end: read BEFORE the hub is ended (by its handle:
// nothing it runs can start another after), read once more, ended by identity, then the shared narrowed end over ROOT; the
// suite's own verdict line counts what still stands (r8222 (3)).
const HANDED = handedBrowser(), WHO = whoAnswered(HANDED);   // null, and to the letter as before, where none is named
let hubSrv = null, endDone = null, holdTick = null;
const saidOnce = new Set();
const held = createHeld({ say: (m) => { if (!saidOnce.has(m)) { saidOnce.add(m); console.error(`  ${m}`); } } });
const ROAD = nameRoad(held, "the hub's own stop of every browser its keeper names (hubStopAll), before the hub is ended");   // B-1279 (主开发 r8789): the product road that ends every browser this run starts, named before any starts
const holdKid = (c, kind) => { const id = c && c.pid && c.exitCode === null && c.signalCode === null ? idOf(c.pid) : null; if (id) { held.add(id, kind, 'its handle'); held.addTree(id, kind, 'its handle'); } };
const holdHub = () => {
  for (const p of procs) holdKid(p, p === hubSrv ? 'the hub' : 'the suite\'s own child');
  if (!hubSrv) return;
  const data = [path.join(INST, 'data')], say = (e) => console.error(`  keeper-record-ends: ${e && e.message}`);
  try { holdBrowserRecords(held, ROOT, data); } catch (e) { say(e); }
  try { holdDesktopRecords(held, ROOT, data); } catch (e) { say(e); }
  try { holdVncRecord(held, ROOT, data, { display: VNC.VIBESPACE_VNC_DISPLAY, port: VNC.VIBESPACE_VNC_PORT }); } catch (e) { say(e); }
  try { holdSessionMetas(held, ROOT, data); } catch (e) { say(e); }
  WHO.look(held, { but: /^the suite's own child/ });   // …the viewers: this machine's Chrome, always
};
function endAll() {
  if (holdTick) clearInterval(holdTick);
  try { holdHub(); } catch { /* best effort */ }
  for (const p of [...procs].reverse()) { try { p.kill('SIGKILL'); } catch { } }   // the viewers and the hub by their handles, after their trees were read
  try { holdHub(); } catch { /* best effort */ }   // what the hub recorded in its last moment, read once more
  let ended = { signalled: [], hard: [] };
  try { holdSocketDaemons(held, { bin: REAL_AB, env: envNoAb, roots: [ROOT].filter((r) => r && fs.existsSync(r)) }); } catch (e) { console.error(`  the end's ask by socket: ${e && e.message}`); }   // B-1279 (主开发 r8679 / r8693): the end asks the driver only where a daemon's own socket stands, before it ends what it holds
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
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(130); });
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
  if (!endDone && hubSrv) { try { await hubStopAll(api); } catch (e) { console.log(`  · the hub's stop could not be asked: ${e && e.message}`); } }
  // B-1279 (主开发 r8222 (3)): the suite's own end and its verdict — what the run named, and what of it still stands
  if (!endDone) {
    endDone = endAll();
    console.log(`the end: ${endDone.ended.signalled.length} process(es) the run held ended by pid + start time (${endDone.ended.hard.length} by the hard signal) — ${endDone.v.line}`);
    // B-737b: a run that started no process names none — its verdict is then said, never counted (a skipped run vouches for nothing)
    if (endDone.v.named > 0) ok(endDone.v.standing.length === 0, `THE END's OWN VERDICT (B-1279, 主开发 r8222): ${endDone.v.line}`, endDone.v.standing.map((x) => `${x.pid} (${x.kind}, from ${x.from})`));
    else console.log('the end: the run named no process, so its verdict is said and not counted');
  }
  console.log(`\n(${Math.round((Date.now() - T0) / 1000)} s)`);
  console.log(fail ? `\n${fail} FAILED (${pass} passed${skipped ? ', ' + skipped + ' skipped' : ''})` : `\nALL PASS (${pass}${skipped ? ', ' + skipped + ' skipped' : ''})`);
  cleanup(); await sleep(1500); cleanup();
  process.exit(fail ? 1 : 0);
};
if (!fs.existsSync(path.join(REPO, 'public', 'bundle.js'))) { ok(false, 'public/bundle.js missing — run `npm run build` first'); await done(); }

// ── the machine's facts ──
const envNoAb = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('AGENT_BROWSER_')));
const REAL_AB = (() => { try { const r = F.binaryResolver('agent-browser', envNoAb); return r ? r() : null; } catch { return null; } })();
const PROBE_ENV = driverEnv(envNoAb, { roots: [ROOT], tmp: RUN_TMP, home: path.join(ROOT, 'probe-home'), runnerNames: false });   // B-1279 (主开发 r8939 (2)/(3)): through the one scrub, a home under the run's own folder, none of the runner's names
let abVer = null; if (REAL_AB) { try { abVer = execFileSync(REAL_AB, ['--version'], { env: PROBE_ENV, encoding: 'utf8', timeout: 10000 }).trim(); } catch { } }
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable'].find((p) => fs.existsSync(p)) || null;
const binOf = (n) => DD.binOnPath(n, { env: envNoAb });
const dtachOk = (() => { try { execFileSync('dtach', ['--help'], { stdio: 'ignore' }); return true; } catch (e) { return e && e.status !== undefined && e.code !== 'ENOENT'; } })();
if (!CHROME) { skip('no Google Chrome — the attach road and the viewer both need it'); await done(); }
if (!dtachOk) { skip('dtach is not installed — a local session cannot be created'); await done(); }
if (!binOf('xpra') || !binOf('xauth')) { skip('xpra / xauth not on PATH — no display session, no X picture (the screencast stays, as before)'); await done(); }
if (!REAL_AB || !abAtLeast(abVer, ATTACH_MIN_DRIVER)) { skip(`${DRIVER.skip} the real agent-browser is not resolvable at ${ATTACH_MIN_DRIVER} or newer (the attach road's own minimum) (${REAL_AB || 'none'} ${abVer || ''}) — the attach road needs it`); await done(); }
console.log(`box: ${abVer}, ${execFileSync(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--version'], { encoding: 'utf8', env: PROBE_ENV }).trim()}, ${execFileSync(binOf('xpra'), ['--version'], { encoding: 'utf8', env: PROBE_ENV }).trim()}`);

/** A throwaway headless Chrome (the VIEWER) with its own profile under ROOT; → { port, close }. */
async function launchChrome(bin, { name, args = [], url = 'about:blank' } = {}) {
  const ud = path.join(ROOT, 'ud-' + name);
  const ch = doorLaunchChrome(bin, [...CHROME_QUIET, '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${ud}`, '--no-first-run', '--no-default-browser-check', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--disable-background-networking', '--disable-component-update', '--disable-sync', '--password-store=basic', '--use-mock-keychain', ...args, url], { stdio: ['ignore', 'ignore', 'pipe'], env: { ...driverEnv({ ...envNoAb, NO_AT_BRIDGE: '1' }, { roots: [ROOT], tmp: RUN_TMP, runnerNames: false }), HOME: path.join(ROOT, 'vh'), DBUS_SESSION_BUS_ADDRESS: 'disabled:' } });
  procs.add(ch);
  let port = null, buf = '';
  ch.stderr.on('data', (d) => { buf += d; const m = /DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)/.exec(buf); if (m) port = Number(m[1]); }); await waitPortFile(ud, { child: ch, polls: 60 });
  await until(() => port, 15000, 50);
  return { port, proc: ch, close: () => { try { ch.kill('SIGTERM'); } catch { } } };
}
/** One CDP connection to a page target (`pick` over /json/list). */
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
/** The RGB of pixel (0,0) of a PNG (a 1×1 clip): IHDR + the inflated IDAT; a 1-pixel row reads the same under every filter. */
function pngPixel(buf) {
  let off = 8, ihdr = null; const idat = [];
  while (off < buf.length) { const len = buf.readUInt32BE(off); const type = buf.toString('ascii', off + 4, off + 8); const data = buf.subarray(off + 8, off + 8 + len); if (type === 'IHDR') ihdr = { w: data.readUInt32BE(0), h: data.readUInt32BE(4), depth: data[8], color: data[9] }; else if (type === 'IDAT') idat.push(data); off += 12 + len; }
  const raw = zlib.inflateSync(Buffer.concat(idat));
  return ihdr && ihdr.depth === 8 && (ihdr.color === 2 || ihdr.color === 6) ? [raw[1], raw[2], raw[3]] : null;
}
/** in-page counter (white = all ≥ 235; blue = Chrome's #0B57D0 family: r ≤ 70, 60 ≤ g ≤ 140, b ≥ 170) */
const SIG_JS = 'const sig = (d) => { let white = 0, blue = 0; for (let i = 0; i < d.length; i += 4) { if (d[i] >= 235 && d[i + 1] >= 235 && d[i + 2] >= 235) white++; else if (d[i] <= 70 && d[i + 1] >= 60 && d[i + 1] <= 140 && d[i + 2] >= 170) blue++; } return { white, blue }; };';
const near = (a, b, tol = 18) => !!a && !!b && a.length >= 3 && [0, 1, 2].every((i) => Math.abs(a[i] - b[i]) <= tol);

// ═══ THE WORLD ═══════════════════════════════════════════════════════════════
const VNC = await vncEnv();
const PNG0 = process.env.VIBESPACE_XPIC_PNG_DIR || null; if (PNG0) fs.mkdirSync(PNG0, { recursive: true });
const BLOCK = [30, 150, 90];
const RED = [190, 40, 40]; // ⑦: the second tab's block
const BLU = [40, 60, 200]; // ⑦: the tab in ANOTHER window // the page element whose colour is compared (a green block on a DARK page — the sheet's white stands out)
const DARK = [40, 40, 48];
const pageHtml = (title, body = '') => `<!doctype html><meta charset=utf-8><title>${title}</title><style>html,body{margin:0;height:100%;background:rgb(${DARK.join(',')});font:16px sans-serif;color:#ddd}
#blk{position:absolute;left:60px;top:60px;width:360px;height:240px;background:rgb(${BLOCK.join(',')})}
#hit{position:absolute;left:60px;top:340px;width:600px;height:300px;background:rgb(70,70,90)}</style><div id=blk></div><div id=hit></div>${body}
<script>window.__hits=[];document.getElementById('hit').addEventListener('pointerdown',(e)=>{if(e.isTrusted){const at=Date.now();window.__hits.push(at);fetch('/hit',{method:'POST',body:String(at),keepalive:true}).catch(()=>{});}});</script>`;
const hits = [];
// B-8b15 (主开发 r7946 / r7948 / r8038; the measure's pages, now the unit's real-driver leg ⑩): pages of this suite's own on the loopback — a target button and,
// per scene, what stands over it; each page reports every pointerdown / mousedown / click it sees, by the element it reached
const covHits = [];
const covEsc = (h) => h.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
const covPage = (n) => {
  const rep = `['pointerdown','mousedown','click'].forEach((k)=>document.addEventListener(k,(e)=>{fetch('/covhit?n=${n}&ev='+k+'&id='+encodeURIComponent((e.target&&(e.target.id||e.target.tagName))||''),{cache:'no-store'}).catch(()=>{});},true));`;
  const target = '<button id=t style="position:absolute;left:100px;top:100px;width:120px;height:50px;font-size:16px">Target</button>';
  const covers = {
    full: '<div id=cov role=dialog aria-modal=true style="position:fixed;left:0;top:0;right:0;bottom:0;background:#fff;z-index:10">Consent</div>',
    centreFree: '<div id=cov role=dialog style="position:absolute;left:100px;top:100px;width:40px;height:50px;background:#fff;z-index:10"></div>',
    centreCovered: '<div id=cov role=dialog style="position:absolute;left:140px;top:100px;width:40px;height:50px;background:#fff;z-index:10"></div>',
    peNone: '<div id=cov style="position:absolute;left:90px;top:90px;width:140px;height:70px;background:rgba(255,255,255,.5);z-index:10;pointer-events:none"></div>',
  };
  // r7978: a cover inside a SHADOW ROOT (open / closed) whose host is no ancestor of the target; an IFRAME of ANOTHER ORIGIN (this server
  // on another port) laid over the target; the target inside another origin's iframe under the top page's dialog; an ancestor's
  // pseudo-element backdrop (body::after) over the target — the last two read from the driver's own rule (its frame walk stops at another
  // origin; an ancestor of the target is never a blocker)
  const XO = `http://127.0.0.1:${CP2}`; // another origin (another port of the loopback) — the SAME site: one process (row 2314's log)
  // r7995 (2): ANOTHER SITE (idp.localhost: Chrome runs its frame in a process of its own, as test-vault-login-chrome's B-5f2e frame).
  // The frame stands off the corner with a border and a padding, so a placement that forgets either misses the target's centre
  const XS = `http://idp.localhost:${CP2}`;
  const oopFrame = `<iframe id=f src="${XS}/covt?n=${n}" style="position:absolute;left:37px;top:53px;width:400px;height:300px;border:5px solid #ccc;padding:3px"></iframe>`;
  if (n === 'oopFree') return `<!doctype html><title>cov ${n}</title><body style="margin:0;background:#fff">${oopFrame}<script>${rep}fetch('/covhit?n=${n}&ev=load&id=-',{cache:'no-store'});</` + 'script>';
  if (n === 'oopUnder') return `<!doctype html><title>cov ${n}</title><body style="margin:0;background:#fff">${oopFrame}${covers.full}<script>${rep}fetch('/covhit?n=${n}&ev=load&id=-',{cache:'no-store'});</` + 'script>';
  if (n === 'oopCover') return `<!doctype html><title>cov ${n}</title><body style="margin:0;background:#fff">${target}<iframe id=xcov src="${XS}/covx?n=${n}" style="position:fixed;left:0;top:0;width:100%;height:100%;border:0;z-index:10;background:#fff"></iframe><script>${rep}fetch('/covhit?n=${n}&ev=load&id=-',{cache:'no-store'});</` + 'script>';
  if (n === 'shadowOpen' || n === 'shadowClosed') {
    const mode = n === 'shadowOpen' ? 'open' : 'closed';
    return `<!doctype html><title>cov ${n}</title><body style="margin:0;background:#fff">${target}<div id=shost></div><script>const r=document.getElementById('shost').attachShadow({mode:'${mode}'});r.innerHTML='<div id=scov role=dialog style="position:fixed;left:0;top:0;right:0;bottom:0;background:#fff;z-index:10">Consent</div>';${rep}fetch('/covhit?n=${n}&ev=load&id=-',{cache:'no-store'});</` + 'script>';
  }
  if (n === 'xframeCover') return `<!doctype html><title>cov ${n}</title><body style="margin:0;background:#fff">${target}<iframe id=xcov src="${XO}/covx?n=${n}" style="position:fixed;left:0;top:0;width:100%;height:100%;border:0;z-index:10;background:#fff"></iframe><script>${rep}fetch('/covhit?n=${n}&ev=load&id=-',{cache:'no-store'});</` + 'script>';
  if (n === 'xframeTarget') return `<!doctype html><title>cov ${n}</title><body style="margin:0;background:#fff"><iframe id=f src="${XO}/covt?n=${n}" style="position:absolute;left:0;top:0;width:400px;height:300px;border:0"></iframe>${covers.full}<script>${rep}fetch('/covhit?n=${n}&ev=load&id=-',{cache:'no-store'});</` + 'script>';
  // r8201 (1): THE SCROLLED PAGES — the page scrolls ITSELF on load (its own act), down and sideways; the target clear, or covered by a
  // fixed dialog; the top page scrolled over a frame's target (the same site, another site) under its dialog; a page zoomed by CSS
  const tall = '<div style="position:absolute;left:0;top:0;width:2400px;height:3000px"></div>', far = '<button id=t style="position:absolute;left:700px;top:1300px;width:120px;height:50px;font-size:16px">Target</button>';
  const sc = (x, y) => `addEventListener('load',()=>{scrollTo(${x},${y});fetch('/covhit?n=${n}&ev=load&id=-',{cache:'no-store'});});`;
  if (n === 'scrollDown') return `<!doctype html><title>cov ${n}</title><body style="margin:0;background:#fff">${tall}${far}<script>${rep}${sc(600, 1200)}</` + 'script>';
  if (n === 'scrollDownCovered') return `<!doctype html><title>cov ${n}</title><body style="margin:0;background:#fff">${tall}${far}${covers.full}<script>${rep}${sc(600, 1200)}</` + 'script>';
  if (n === 'scrollFrameSame' || n === 'scrollFrameOop') { const src = n === 'scrollFrameSame' ? `${XO}/covt?n=${n}` : `${XS}/covt?n=${n}`; return `<!doctype html><title>cov ${n}</title><body style="margin:0;background:#fff">${tall}<iframe id=f src="${src}" style="position:absolute;left:640px;top:1250px;width:400px;height:300px;border:0"></iframe>${covers.full}<script>${rep}${sc(600, 1200)}</` + 'script>'; }
  if (n === 'zoomed') return `<!doctype html><title>cov ${n}</title><body style="margin:0;background:#fff;zoom:1.5">${target}<script>${rep}fetch('/covhit?n=${n}&ev=load&id=-',{cache:'no-store'});</` + 'script>';
  // r8201 (2): A COMPONENT's BUTTON WHOSE WORDS ARE SLOTTED — <x-btn>Target</x-btn>, its shadow root <button><slot></slot></button>: inside
  // the site's OWN dialog panel (clear: the press lands), and under a cover (covered)
  const xbtn = `<script>customElements.define('x-btn',class extends HTMLElement{constructor(){super();const r=this.attachShadow({mode:'open'});r.innerHTML='<button id=t part=b style="width:120px;height:50px;font-size:16px"><slot></slot></button>';}});</` + 'script>';
  if (n === 'slotFree') return `<!doctype html><title>cov ${n}</title>${xbtn}<body style="margin:0;background:#fff"><div role=dialog style="position:absolute;left:60px;top:60px;width:300px;height:200px;padding:40px;border:1px solid #888"><x-btn id=xb>Target</x-btn></div><script>${rep}fetch('/covhit?n=${n}&ev=load&id=-',{cache:'no-store'});</` + 'script>';
  if (n === 'slotCovered') return `<!doctype html><title>cov ${n}</title>${xbtn}<body style="margin:0;background:#fff"><div style="position:absolute;left:100px;top:100px"><x-btn id=xb>Target</x-btn></div>${covers.full}<script>${rep}fetch('/covhit?n=${n}&ev=load&id=-',{cache:'no-store'});</` + 'script>';
  // r8201 (3): A TARGET HALF BELOW THE FOLD under a fixed bottom bar — the measure of whether the driver scrolls before it presses
  if (n === 'halfFold') return `<!doctype html><title>cov ${n}</title><body style="margin:0;background:#fff;height:200vh"><button id=t style="position:absolute;left:100px;top:calc(100vh - 25px);width:120px;height:50px;font-size:16px">Target</button><div id=cov style="position:fixed;left:0;right:0;bottom:0;height:60px;background:#eee;z-index:10">bar</div><script>${rep}fetch('/covhit?n=${n}&ev=load&id=-',{cache:'no-store'});</` + 'script>';
  if (n === 'pseudoCover') return `<!doctype html><title>cov ${n}</title><style>body.modal::after{content:'';position:fixed;left:0;top:0;right:0;bottom:0;background:rgba(0,0,0,.4);z-index:10}</style><body class=modal style="margin:0;background:#fff">${target}<script>${rep}fetch('/covhit?n=${n}&ev=load&id=-',{cache:'no-store'});</` + 'script>';
  if (n === 'frame') {
    const inner = `<!doctype html><body style="margin:0">${target}<script>['pointerdown','mousedown','click'].forEach((k)=>document.addEventListener(k,(e)=>{parent.fetch('/covhit?n=frame&ev='+k+'&id='+encodeURIComponent((e.target&&(e.target.id||e.target.tagName))||''),{cache:'no-store'}).catch(()=>{});},true));</` + 'script>';
    return `<!doctype html><title>cov frame</title><body style="margin:0;background:#fff"><iframe id=f style="position:absolute;left:0;top:0;width:400px;height:300px;border:0" srcdoc="${covEsc(inner)}"></iframe>${covers.full}<script>${rep}fetch('/covhit?n=frame&ev=load&id=-',{cache:'no-store'});</` + 'script>';
  }
  return `<!doctype html><title>cov ${n}</title><body style="margin:0;background:#fff">${target}${covers[n] || ''}<script>${rep}fetch('/covhit?n=${n}&ev=load&id=-',{cache:'no-store'});</` + 'script>';
};
const col = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/cov') { res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.end(covPage(u.searchParams.get('n') || '')); return; }
  if (u.pathname === '/covm') { const sc = coverScenes().find((x) => x.name === u.searchParams.get('n')); res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.end(sc ? coverMatrixPage(sc) : '<!doctype html><title>no such scene</title>'); return; } // r8212: the matrix's pages
  if (u.pathname === '/covx' || u.pathname === '/covt') { const n = (u.searchParams.get('n') || '').replace(/[^A-Za-z]/g, ''); const body = u.pathname === '/covx' ? '<div id=xdlg role=dialog style="position:fixed;left:0;top:0;right:0;bottom:0;background:#fff">Consent</div>' : '<button id=t style="position:absolute;left:100px;top:100px;width:120px;height:50px;font-size:16px">Target</button>'; res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.end(`<!doctype html><meta name=vs-scene content="${u.pathname.slice(1)}:${n}"><body style="margin:0;background:#fff">${body}<script>['pointerdown','mousedown','click'].forEach((k)=>document.addEventListener(k,(e)=>{fetch('/covhit?n=${n}&ev='+k+'&id=x:'+encodeURIComponent((e.target&&(e.target.id||e.target.tagName))||''),{cache:'no-store'}).catch(()=>{});},true));${/^(oop|scrollFrame)/.test(n) ? `fetch('/covhit?n=${n}&ev=load&id=x:frame',{cache:'no-store'});` : ''}</` + 'script>'); return; }
  if (u.pathname === '/covhit') { covHits.push({ n: u.searchParams.get('n'), ev: u.searchParams.get('ev'), id: u.searchParams.get('id'), at: Date.now() }); res.statusCode = 204; res.end(); return; }
  if (u.pathname === '/hit' && req.method === 'POST') { let b = ''; req.on('data', (d) => { b += d; }); req.on('end', () => { hits.push({ pageAt: Number(b), seenAt: Date.now() }); res.statusCode = 204; res.end(); }); return; }
  if (u.pathname.startsWith('/auth')) {
    if (req.headers.authorization === 'Basic ' + Buffer.from('u:p').toString('base64')) { res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.end(pageHtml('bxw signed in', '<p style="position:absolute;left:60px;top:20px">signed in</p>')); return; }
    res.writeHead(401, { 'WWW-Authenticate': 'Basic realm="bxw realm"', 'Content-Type': 'text/html' }); res.end(pageHtml('401 needs a sign-in')); return; // DARK like the page: the RED control's region must have no white of its own
  }
  if (u.pathname === '/blk') { res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.end(pageHtml('bxw page')); return; }
  if (u.pathname === '/blu') { res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.end(pageHtml('bxw blu').replace(`background:rgb(${BLOCK.join(',')})`, `background:rgb(${BLU.join(',')})`)); return; } // ⑦: a tab in a window of its own
  if (u.pathname === '/red') { res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.end(pageHtml('bxw red', `<a id=pop href="#" style="position:absolute;left:60px;top:20px;color:#ddd" onclick="window.open('/blu?n=7','vsblu','popup,width=900,height=640');return false">pop</a>`).replace(`background:rgb(${BLOCK.join(',')})`, `background:rgb(${RED.join(',')})`)); return; } // ⑦ (hotfix 2026-11-17): the agent's SECOND tab, told apart by its block's colour
  if (u.pathname === '/ag') { res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.end(pageHtml('bxw ag')); return; } // lane desktop-x-seat-browser r5: an agent's window over his
  // lane desktop-x-seat-browser: a page in a passkey ceremony (Chrome's OWN WebAuthn dialog — drawn by Chrome, not the page); its outcome on window.__pk
  if (u.pathname === '/pk') { res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.end(pageHtml('bxw pk', `<button id=pkb style="position:absolute;left:60px;top:20px">passkey</button><select id=sel style="position:absolute;left:60px;top:140px;font-size:28px;width:320px"><option>alpha<option>beta<option>gamma<option>delta</select><script>window.__pk='idle';document.getElementById('pkb').addEventListener('click',()=>{window.__pk='pending';const ch=new Uint8Array(32);crypto.getRandomValues(ch);navigator.credentials.get({publicKey:{challenge:ch,rpId:location.hostname,userVerification:'preferred',timeout:600000}}).then((c)=>{window.__pk='got '+(c&&c.type);},(e)=>{window.__pk='rejected '+(e&&e.name);});});</script>`)); return; }
  res.statusCode = 404; res.end();
});
const CP = await freePort(); await new Promise((r) => col.listen(CP, '127.0.0.1', r));
// B-8b15 MEASURE (r7978): ANOTHER ORIGIN of the same pages — another port of the loopback, each request handed to the same server
const CP2 = await freePort(); await new Promise((r) => http.createServer((req, res) => col.emit('request', req, res)).listen(CP2, '127.0.0.1', r));
const ORIGIN = `http://127.0.0.1:${CP}`;

const D = path.join(ROOT, 'w'); const INST = path.join(D, 'i'), HOME = path.join(D, 'h'), XDG = path.join(D, 'x'), BIN = path.join(D, 'b'), ENVS = path.join(D, 'e'), CWD = path.join(D, 'c');
for (const d of [INST, HOME, BIN, ENVS, CWD]) fs.mkdirSync(d, { recursive: true });
handOn(driverHome(HOME), HANDED);   // B-8695 follow (r4974 (1)): the driver's line in this home from its first launch (the scratch hub's keeper builds its launch config from it)
fs.mkdirSync(XDG, { recursive: true, mode: 0o700 });
for (const f of ['src', 'public', 'server.js', 'package.json', 'data/bin']) fs.cpSync(path.join(REPO, f), path.join(INST, f), { recursive: true });
fs.symlinkSync(path.join(REPO, 'node_modules'), path.join(INST, 'node_modules'));
const SID = crypto.randomUUID();
const hook = JSON.stringify({ type: 'system', subtype: 'hook_started', session_id: SID, hook_name: 'SessionStart' });
const init = JSON.stringify({ type: 'system', subtype: 'init', session_id: SID, cwd: CWD, model: 'claude-fable-5', apiKeySource: 'none', tools: [], mcp_servers: [] });
fs.writeFileSync(path.join(BIN, 'claude'), `#!/bin/sh\ncase " $* " in *" --output-format "*) ${envWriteLine(ENVS)}; sleep 1; printf '%s\\n%s\\n' '${hook}' '${init}'; exec cat > "${ENVS}/$$.stdin";; esac\necho '2.1.281 (Claude Code)'\n`, { mode: 0o755 });
const PORT = await freePort();
const env = driverEnv(Object.fromEntries(Object.entries(process.env).filter(([k, v]) => !k.startsWith('AGENT_BROWSER_') && !k.startsWith('VIBESPACE_') && !['WAYLAND_DISPLAY', 'DISPLAY', 'XDG_RUNTIME_DIR', 'XAUTHORITY'].includes(k))), { roots: [ROOT], tmp: RUN_TMP });
fs.symlinkSync(process.execPath, path.join(BIN, 'node'));
// B-8695 (主开发 r4685 M1): the scratch hub's keeper takes the ATTACH road here (a real Chrome on its xpra display): the harness's
// own Chrome program, written into this world's folder and FIRST on the PATH this suite builds for the hub, puts the names rule first
// B-8b15 ⑪ (主开发 r8024 (1)): row 2319's frame of idp.localhost held the browser's own error page — this names rule answers every
// name but the loopback's «not found» (MAP * ^NOTFOUND; EXCLUDE localhost covers that one name only), so ⑪'s other site is MAPPED to
// the loopback, ahead of the catch-all (the first matching MAP wins); nothing else of the rule changes
const NP = chromeNamesProgram(path.join(ROOT, 'chrome-bin'), { PATH: `${asChrome(path.join(ROOT, 'handed-bin'), HANDED)}${BIN}:${path.dirname(REAL_AB)}:/usr/bin:/bin` }, { map: { 'idp.localhost': '127.0.0.1' } });
Object.assign(env, { PATH: NP ? NP.env.PATH : `${BIN}:${path.dirname(REAL_AB)}:/usr/bin:/bin`, CLAUDE_CMD: path.join(BIN, 'claude'), HOME, XDG_RUNTIME_DIR: XDG, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', NO_AT_BRIDGE: '1', MESA_SHADER_CACHE_DISABLE: 'true', DBUS_SESSION_BUS_ADDRESS: 'disabled:' });
let journal = '';
const srv = spawn(process.execPath, ['server.js'], { cwd: INST, env: { ...env, ...VNC, PORT: String(PORT), HOST: '127.0.0.1' }, stdio: ['ignore', 'pipe', 'pipe'] });
procs.add(srv); hubSrv = srv;
holdTick = setInterval(() => { try { holdHub(); } catch { /* the next tick reads again */ } }, 1000); holdTick.unref();   // B-1279: the hub's records, read while what they name lives
srv.stdout.on('data', (d) => { journal += d; }); srv.stderr.on('data', (d) => { journal += d; });
const booted = await until(() => journal.includes('Ready.'), 60000, 100);
if (!ok(verdictOf(booted), 'the scratch server booted (its own data/, HOME, XDG root; the real driver on its PATH; xpra on this machine)', journal.slice(-800))) await done();
const api = async (method, p, body) => { const res = await fetch(`http://127.0.0.1:${PORT}${p}`, { method, headers: body !== undefined ? { 'Content-Type': 'application/json' } : {}, body: body !== undefined ? JSON.stringify(body) : undefined }); let json = null; try { json = await res.json(); } catch { } return { status: res.status, json }; };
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
  await until(() => ownLook().file !== null, 20000, 100);
  const look = ownLook();
  if (!ok(look.file !== null, `the conversation's own environment (${sname}): written whole by its stand-in, taken by its own id and names`, lookWords(look))) await done();
  const senv = look.env;
  const pairs = Object.fromEntries(Object.entries(senv).filter(([k]) => k.startsWith('AGENT_BROWSER_')));
  const vb = (args, timeout = 120000, cli = path.join(INST, 'data/bin/vibespace-browser')) => new Promise((resolve) => execFile(process.execPath, [cli, ...args], { env: { ...env, ...pairs, VIBESPACE_API: senv.VIBESPACE_API, VIBESPACE_SESSION_TOKEN: senv.VIBESPACE_SESSION_TOKEN, VIBESPACE_SESSION_CWD: CWD }, cwd: CWD, timeout, encoding: 'utf8' }, (err, stdout, stderr) => { holdHub(); resolve({ ok: !err, code: err ? err.code : 0, stdout: String(stdout || ''), stderr: String(stderr || '') }); }));   // B-1279: held after every command
  holdHub();   // B-1279: the session's wrapper and keeper, held while they live
  return { sessionId: created.sessionId, vb };
}
// the VIEWER
const outer = await launchChrome(CHROME, { name: 'viewer', args: ['--window-size=1600,1000', '--lang=en-US'] });
const bver = await (await fetch(`http://127.0.0.1:${outer.port}/json/version`)).json();
const bws = new WebSocket(bver.webSocketDebuggerUrl); await new Promise((r, e) => { bws.on('open', r); bws.on('error', e); });
let bid = 0; const bpend = new Map(); bws.on('message', (d) => { const m = JSON.parse(d); if (m.id && bpend.has(m.id)) { bpend.get(m.id)(m); bpend.delete(m.id); } });
const bcall = (method, params = {}) => new Promise((r) => { const i = ++bid; bpend.set(i, r); bws.send(JSON.stringify({ id: i, method, params })); });
async function viewerPage({ size = [1600, 960], lang = 'en' } = {}) {   // r7593 ⑨: a second viewer in Chinese for its pictures
  const createdId = (await bcall('Target.createTarget', { url: 'about:blank', newWindow: true })).result.targetId;
  const P = await cdpPage(outer.port, (x) => x.id === createdId);
  await P.call('Page.enable'); await P.call('Runtime.enable');
  await P.call('Emulation.setFocusEmulationEnabled', { enabled: true });
  await P.call('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  await P.call('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('vibespace.lang', ${JSON.stringify(lang)}); } catch {}` });
  await P.call('Emulation.setDeviceMetricsOverride', { width: size[0], height: size[1], deviceScaleFactor: 1, mobile: false });
  await P.call('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
  P.ready = await until(async () => { try { return await P.ev('!!(window.app && window.app.wm && window.app.sidebar)'); } catch { return false; } }, 60000, 250);
  if (P.ready) await P.ev('window.app.ready');
  /** Run `js` with `w` = the agent's live view window and `L` = its controller. */
  P.l = (js) => P.ev(`(() => { const w = [...window.app.wm.windows.values()].find((x) => x.type === 'browser-live' && x._browserLive && !x._browserLive.isHuman()); const L = w && w._browserLive; if (!L) return null; ${js} })()`);
  P.rectOf = (sel) => P.ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).display !== 'none' ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null; })()`);
  const I = (params) => P.call('Input.dispatchMouseEvent', params);
  P.clickAt = async (x, y) => { await I({ type: 'mouseMoved', x, y }); await I({ type: 'mousePressed', x, y, button: 'left', clickCount: 1 }); await I({ type: 'mouseReleased', x, y, button: 'left', clickCount: 1 }); };
  P.pressAt = async (x, y) => { await I({ type: 'mouseMoved', x, y }); await I({ type: 'mousePressed', x, y, button: 'left', clickCount: 1 }); };
  P.releaseAt = (x, y) => I({ type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  P.clickSel = async (sel) => { const p = await until(() => P.rectOf(sel), 10000, 100); if (!p) return false; await P.clickAt(p.x, p.y); return true; };
  const K = (params) => P.call('Input.dispatchKeyEvent', params);
  P.key = async (key, { code, vk, text } = {}) => {
    const c = code || (key.length === 1 ? 'Key' + key.toUpperCase() : key); const v = vk || (key.length === 1 ? key.toUpperCase().charCodeAt(0) : 0);
    const down = { type: text !== undefined || key.length === 1 ? 'keyDown' : 'rawKeyDown', key, code: c, windowsVirtualKeyCode: v, modifiers: 0 };
    if (text !== undefined) { down.text = text; down.unmodifiedText = text; } else if (key.length === 1) { down.text = key; down.unmodifiedText = key; }
    await K(down); await K({ type: 'keyUp', key, code: c, windowsVirtualKeyCode: v, modifiers: 0 });
  };
  /** The X picture's canvas for one window: its backing pixels (window px) — RGB at (x, y), and the near-white count of a rect. */
  P.xPixel = (wid, x, y) => P.ev(`(() => { const c = document.querySelector('.xpra-win[data-wid="${Number(wid)}"] canvas'); if (!c || !c.width) return null; const d = c.getContext('2d').getImageData(${Math.round(x)}, ${Math.round(y)}, 1, 1).data; return [d[0], d[1], d[2]]; })()`);
  /** The sheet's signature in a rect of the X picture's backing: near-white px and Chrome's own BLUE (the "Sign in" button). */
  P.xSheet = (wid, r) => P.ev(`(() => { const c = document.querySelector('.xpra-win[data-wid="${Number(wid)}"] canvas'); if (!c || !c.width) return null; const x0 = Math.max(0, ${Math.round(r.x)}), y0 = Math.max(0, ${Math.round(r.y)}); const w = Math.min(c.width - x0, ${Math.round(r.w)}), h = Math.min(c.height - y0, ${Math.round(r.h)}); if (w <= 0 || h <= 0) return { white: 0, blue: 0, of: 0 }; const d = c.getContext('2d').getImageData(x0, y0, w, h).data; ${SIG_JS} return { ...sig(d), of: w * h, size: [c.width, c.height] }; })()`);
  P.xCanvasRect = (wid) => P.ev(`(() => { const c = document.querySelector('.xpra-win[data-wid="${Number(wid)}"] canvas'); if (!c) return null; const r = c.getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height, bw: c.width, bh: c.height }; })()`);
  return P;
}
/** The agent's page in the profile's own Chrome (its DevToolsActivePort) — read through CDP like any test oracle. */
async function agentPage(dir, urlPart) {
  let port = null; try { port = Number(fs.readFileSync(path.join(dir, 'DevToolsActivePort'), 'utf8').split('\n')[0]) || null; } catch { }
  return port ? cdpPage(port, (x) => String(x.url || '').includes(urlPart)) : null;
}

// ═══ ① THE X PICTURE ═══════════════════════════════════════════════════════════
console.log('— ① the attach road\'s live view shows the browser\'s OWN WINDOW (the X picture), pixel-compared with CDP');
const S1 = await createSession('x-agent');
const newRes = await S1.vb(['new', 'xwork']); await S1.vb(['use', 'xwork']);
const PID = (/\((bp-[0-9a-f]{8})\)/.exec(newRes.stdout + newRes.stderr) || [])[1] || null;
const o1 = await S1.vb(['open', `${ORIGIN}/blk?n=1`]);
if (!ok(gateOf(PID) && verdictOf(o1.ok), `the conversation "x-agent" browses on its named profile "xwork" (${PID})`, JSON.stringify({ newRes, o1 }).slice(0, 600))) await done();
const prof = await api('GET', '/api/browser/profiles');
const rec = prof.json && prof.json.browsers ? prof.json.browsers[PID] : null;
const verdict = PIC.pictureSourceOf(rec);
if (!(rec && rec.launch === 'attach')) { skip(`the server took the ${rec && rec.launch} road (${rec && rec.launchWhy}) — no X picture to show on this machine`); await done(); }
ok(verdict.source === 'x' && verdict.why === 'attach' && gateOf(rec.displaySession) && verdict.displaySession === rec.displaySession.id, `the record says the ATTACH road on display session ${rec.displaySession && rec.displaySession.id} (${rec.displaySession && rec.displaySession.display}) ⇒ the picture source is 'x' (PURE pictureSourceOf over the digest's record)`, JSON.stringify({ launch: rec.launch, ds: rec.displaySession, verdict }));
const hk = await api('GET', '/api/browser/housekeeping');
const DIR = ((hk.json && hk.json.profiles) || []).find((r) => r.id === PID)?.dir || null;
const A = DIR ? await agentPage(DIR, '/blk') : null;
if (!ok(!!A, `the agent's page in the profile's own Chrome answers CDP (the oracle) — ${DIR}`)) await done();
const P = await viewerPage();
if (!ok(verdictOf(P.ready), 'the viewer page runs the real bundle')) await done();
await P.ev(`window.app.openBrowserLive({ sessionId: ${JSON.stringify(S1.sessionId)}, profileId: ${JSON.stringify(PID)} })`);
const tOpen = Date.now();
await until(() => P.l('app.wm.focusWindow(w.id); w.element.style.left = "20px"; w.element.style.top = "10px"; w.element.style.width = "1300px"; w.element.style.height = "920px"; if (w.onResize) w.onResize(); return true;'), 15000, 200); // a desktop-sized live view (its pane sizes Chrome's window)
const xs = await until(async () => { const x = await P.l('return L.x();'); return x && x.mounted && x.status === 'connected' ? x : null; }, 45000, 200);
ok(!!xs && gateOf(xs.source) && xs.source.source === 'x' && xs.seat === 'size' && verdictOf(xs.viewOnly), `the live view MOUNTS the X picture (display session ${xs && xs.ds}, window ${xs && xs.wid}, ${Date.now() - tOpen} ms) — the agent drives, this lone pane RULES the window's size (seat ${xs && xs.seat}) and sends no input (view-only)`, JSON.stringify(xs || (await P.l('return L.x();'))));
const drawn = await until(async () => { const w = await P.l('const v = L.xView(); return v ? v.windows() : null;'); return w && w.some((x) => x.wid === (xs && xs.wid)) ? w : null; }, 20000, 200);
ok(!!drawn && drawn.filter((x) => x.kind === 'main').length === 1 && drawn.find((x) => x.wid === xs.wid).kind === 'main', `ONE window drawn — this conversation's Chrome window ${xs && xs.wid} (${drawn && drawn.map((x) => `${x.wid}:${x.kind} ${x.w}×${x.h}`).join(', ')})`, JSON.stringify(drawn));
const fitted = await until(async () => { const w = await P.l('const v = L.xView(); return v ? v.windows() : null;'); const m = w && w.find((x) => x.wid === xs.wid); return m && m.w >= 1000 && m.h >= 700 && m.x === 0 && m.y === 0 ? m : null; }, 20000, 250);
ok(!!fitted && fitted.x === 0 && fitted.y === 0, `the ruling pane sizes Chrome's window through xpra's own configure-window (the desktop app window's fit — never \`set viewport\`, never a CDP resize): ${fitted && `${fitted.w}×${fitted.h}+${fitted.x}+${fitted.y}`}`, JSON.stringify(await P.l('const v = L.xView(); return v ? v.windows() : null;')));
const words = await P.l('return L.x();');
ok(gateOf(words) && verdictOf(/the browser's own window/.test(words.badgeTitle || '')), `the badge's tooltip names the source: "${words && words.badgeTitle}"`);
const hidden = await P.l(`return L.el().querySelector('.browser-live-canvas').style.display;`);
ok(hidden === 'none', `the screencast canvas is hidden while the X picture shows (display: ${hidden})`);
// THE PIXEL: the block's centre in the X picture's backing (window px: the page offset is Chrome's top chrome) vs the CDP screenshot's pixel there
const geom = await A.ev(`(() => { const b = document.getElementById('blk').getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, top: outerHeight - innerHeight, left: Math.max(0, Math.round((outerWidth - innerWidth) / 2)), dpr: devicePixelRatio, innerW: innerWidth, innerH: innerHeight, outerW: outerWidth, outerH: outerHeight }; })()`);
const shot = await A.call('Page.captureScreenshot', { format: 'png', clip: { x: geom.x, y: geom.y, width: 1, height: 1, scale: 1 } });
const cdpPx = shot.result && shot.result.data ? pngPixel(Buffer.from(shot.result.data, 'base64')) : null;
const xPx = await until(async () => { const v = await P.xPixel(xs.wid, geom.left + geom.x, geom.top + geom.y); return v && near(v, BLOCK, 40) ? v : null; }, 15000, 250) || (await P.xPixel(xs.wid, geom.left + geom.x, geom.top + geom.y));
ok(gateOf(near(xPx, cdpPx)) && verdictOf(near(cdpPx, BLOCK)), `PIXEL-COMPARE: the block's centre in the X picture ${JSON.stringify(xPx)} = the CDP screenshot's ${JSON.stringify(cdpPx)} (the block is rgb(${BLOCK.join(',')}); window ${geom.outerW}×${geom.outerH}, page at +${geom.left}+${geom.top})`, JSON.stringify({ geom }));
const PNG = PNG0;
if (PNG) { fs.mkdirSync(PNG, { recursive: true }); const s = await P.call('Page.captureScreenshot', { format: 'png' }); if (s.result) fs.writeFileSync(path.join(PNG, 'x1-viewer.png'), Buffer.from(s.result.data, 'base64')); }

// ═══ ② THE NATIVE SHEET ═════════════════════════════════════════════════════════
console.log('— ② HTTP Basic is CHROME\'S OWN SHEET on this road: visible in the X picture, said to the agent by name');
const tAuth = Date.now();
const o2 = await S1.vb(['open', `${ORIGIN}/auth?n=1`], 60000);
const authMs = Date.now() - tAuth;
const sheetText = /Chrome's own sign-in sheet \("Sign in", "http:\/\/127\.0\.0\.1:\d+", realm "bxw realm"\)/;
ok(!o2.ok && gateOf(/\[dialog_open\]/.test(o2.stderr)) && verdictOf(sheetText.test(o2.stdout)), `the agent's \`open\` of the sign-in page answers [dialog_open] BY NAME at once (${authMs} ms): "${(o2.stdout.match(sheetText) || [''])[0]}"`, JSON.stringify(o2).slice(0, 900));
const o3 = await S1.vb(['get', 'title'], 60000);
ok(!o3.ok && gateOf(/\[dialog_open\]/.test(o3.stderr)) && verdictOf(sheetText.test(o3.stdout)), 'its NEXT verb (`get title`) is answered [dialog_open] with the same sentence — nothing ran behind the sheet', JSON.stringify(o3).slice(0, 900));
const o4 = await S1.vb(['dialog', 'status'], 60000);
ok(gateOf(o4.ok) && verdictOf(sheetText.test(o4.stdout)), '`dialog status` names it (exit 0)', JSON.stringify(o4).slice(0, 600));
const o5 = await S1.vb(['dialog', 'accept'], 60000);
ok(!o5.ok && verdictOf(/\[native_dialog\]/.test(o5.stderr)), '`dialog accept` cannot answer it — only a person can ([native_dialog])', JSON.stringify(o5).slice(0, 600));
// VISIBLE: near-white sheet pixels below Chrome's top chrome, centred, in the X picture — over a DARK page
// MEASURED: Chrome draws its sheet (white, a BLUE "Sign in" button) hanging from the toolbar, centred, over a commit of
// chrome-error://chromewebdata/ (itself white) — the sheet's signature is its blue; the page under it has none
const sheetRect = { x: geom.left + geom.innerW / 2 - 200, y: Math.max(0, geom.top - 10), w: 400, h: 340 };
const xw = await until(async () => { const v = await P.xSheet(xs.wid, sheetRect); return v && v.blue >= 600 && v.white >= 8000 ? v : null; }, 20000, 300) || (await P.xSheet(xs.wid, sheetRect));
const shot2 = await A.call('Page.captureScreenshot', { format: 'png', clip: { x: geom.innerW / 2 - 200, y: 0, width: 400, height: 330, scale: 1 } });
let cdpSig = null;
if (shot2.result && shot2.result.data) { if (PNG0) fs.writeFileSync(path.join(PNG0, 'x2-cdp-same-scene.png'), Buffer.from(shot2.result.data, 'base64')); cdpSig = await P.ev(`(async () => { const im = new Image(); im.src = 'data:image/png;base64,${shot2.result.data}'; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data; ${SIG_JS} return { ...sig(d), of: c.width * c.height }; })()`); }
ok(!!xw && xw.blue >= 600 && xw.white >= 8000, `the sheet is VISIBLE in the X picture: ${xw && xw.blue} px of its blue "Sign in" button and ${xw && xw.white} near-white px of ${xw && xw.of} where it hangs`, JSON.stringify(xw));
ok(!!cdpSig && cdpSig.blue <= 20, `RED CONTROL — the screencast source on the SAME scene (a CDP screenshot of the page, the page's picture): ${cdpSig && cdpSig.blue} blue px — no dialog pixels: the page's frames cannot show Chrome's sheet`, JSON.stringify(cdpSig));
console.log(`  [measure] sheet_pixels x_blue=${xw && xw.blue} x_white=${xw && xw.white} screencast_blue=${cdpSig && cdpSig.blue} screencast_white=${cdpSig && cdpSig.white} of=${xw && xw.of}`);
const bar = await until(async () => { const b = await P.l(`const e = L.el().querySelector('.browser-live-dialog'); return e && e.style.display !== 'none' ? { text: e.textContent, inputs: e.querySelectorAll('input').length } : null;`); return b && /Chrome asks you to sign in/.test(b.text) ? b : null; }, 15000, 200);
ok(!!bar && bar.inputs === 0, `the live view's bar says "Chrome asks you to sign in — in its window below" with NO form of ours (${bar && bar.inputs} inputs)`, JSON.stringify({ bar, dlg: await P.l(`const e = L.el().querySelector('.browser-live-dialog'); return e ? { display: e.style.display, text: e.textContent.slice(0, 200) } : null;`), fact: await P.l('return L.state().fact;'), published: (() => { const m = msgs.filter((x) => x.type === 'active-sessions').at(-1); const all = m ? (m.sessions || m.list || m.data || []) : []; const me = (Array.isArray(all) ? all : Object.values(all)).find((x) => x && (x.id === S1.sessionId || x.sessionId === S1.sessionId || x.webuiId === S1.sessionId)); return me ? { stuck: me.browserFact && me.browserFact.stuck, keys: Object.keys(me) } : { n: msgs.filter((x) => x.type === 'active-sessions').length, keys: m ? Object.keys(m) : null }; })() }));
if (PNG) { const s = await P.call('Page.captureScreenshot', { format: 'png' }); if (s.result) fs.writeFileSync(path.join(PNG, 'x2-viewer-sheet.png'), Buffer.from(s.result.data, 'base64')); }

// ═══ ③ THE INPUT SIDE ═══════════════════════════════════════════════════════════
console.log('— ③ the input side rides the X window: refused while the agent drives, the person\'s own keys after Take over');
// a WATCH viewer forcing keys down its socket (its client told it may type): the bridge's seat is 'watch' ⇒ every key cut
const forced = await P.l(`const v = L.xView(); const c = v && v.client; if (!c) return null; c.viewOnly = false; let n = 0; for (const ch of 'zzz') { if (c.keyDown({ key: ch, code: 'Key' + ch.toUpperCase(), keyCode: ch.toUpperCase().charCodeAt(0), mods: {} }) !== false) n++; c.keyUp({ key: ch, code: 'Key' + ch.toUpperCase(), keyCode: ch.toUpperCase().charCodeAt(0), mods: {} }); } c.viewOnly = true; return n;`);
await sleep(800);
const takeAt = await until(() => P.rectOf('.browser-live-mode-btn'), 10000, 100);
let took = null;
if (takeAt) { await P.clickAt(takeAt.x, takeAt.y); took = await until(async () => { const s = await P.l('return { mode: L.state().mode, mine: L.state().mine, x: L.x() };'); return s && s.mode === 'takeover' && s.mine && s.x && s.x.mode === 'active' ? s : null; }, 15000, 100); }
ok(!!took, `Take over (a real click) ⇒ this view drives and the X picture is ACTIVE (${took && took.x.mode})`, JSON.stringify(took || (await P.l('return { mode: L.state().mode, mine: L.state().mine, x: L.x() };'))));
await sleep(600);
const tType = Date.now();
await P.key('u'); await P.key('Tab', { code: 'Tab', vk: 9 }); await P.key('p'); await P.key('Enter', { code: 'Enter', vk: 13, text: '\r' });
const signed = await until(async () => { const t = await A.ev('document.title'); return /bxw signed in/.test(String(t || '')) ? t : null; }, 20000, 100);
ok(!!signed, `the person's keys (u, Tab, p, Enter on the viewer page) answer Chrome's sheet THROUGH THE X WINDOW ⇒ the page signs in ("${signed}", ${Date.now() - tType} ms)`);
ok(forced !== null && !!signed, `RED CONTROL — the ${forced} keys a WATCH viewer forced down its xpra socket before the takeover were CUT by the bridge (they would have made the username "zzzu" and the sign-in fail)`, JSON.stringify({ forced, signed }));
// INPUT LATENCY: a press through the X picture → the page's own pointerdown clock (the same machine's clock)
const lat = [];
const A2 = DIR ? await agentPage(DIR, '/auth') : null;
const hitG = A2 ? await A2.ev(`(() => { const b = document.getElementById('hit').getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, top: outerHeight - innerHeight }; })()`) : null;
if (hitG) {
  for (let i = 0; i < 7; i++) {
    const cr = await P.xCanvasRect(xs.wid);
    if (!cr) break;
    const k = cr.width / cr.bw; // the stage's CSS px per window px
    const vx = cr.left + (geom.left + hitG.x + (i - 3) * 20) * k, vy = cr.top + (hitG.top + hitG.y) * k;
    const n0 = hits.length; const t0 = Date.now();
    await P.pressAt(vx, vy);
    const h = await until(() => (hits.length > n0 ? hits[hits.length - 1] : null), 5000, 5);
    await P.releaseAt(vx, vy);
    if (h) lat.push(h.pageAt - t0);
    await sleep(150);
  }
}
const med = lat.length ? [...lat].sort((a, b) => a - b)[Math.floor(lat.length / 2)] : null;
ok(lat.length >= 5, `INPUT LATENCY through the X window: ${lat.length} presses reached the page — median ${med} ms (${lat.join(', ')} ms; the viewer's press → the page's own pointerdown, one clock)`, JSON.stringify({ hitG, lat }));
console.log(`  [measure] x_input_latency_ms median=${med} samples=${JSON.stringify(lat)}`);

// ═══ ④ HAND BACK ════════════════════════════════════════════════════════════════
console.log('— ④ Hand back resumes the agent; it is told the sheet closed in Chrome\'s window');
const backAt = await until(() => P.rectOf('.browser-live-handback'), 5000, 100);
let back = null;
if (backAt) { await P.clickAt(backAt.x, backAt.y); back = await until(async () => { const s = await P.l('return { mode: L.state().mode, x: L.x() };'); return s && s.mode === 'watch' && s.x && s.x.viewOnly && s.x.seat === 'size' ? s : null; }, 15000, 100); }
ok(!!back, 'Hand back (a real click) ⇒ the agent drives again, the X picture view-only (this pane keeps sizing the window)', JSON.stringify(back || (await P.l('return { mode: L.state().mode, x: L.x() };'))));
await sleep(1200);
const o6 = await S1.vb(['get', 'title'], 60000);
ok(gateOf(o6.ok) && verdictOf(/bxw signed in/.test(o6.stdout)), `the agent's next verb runs again: \`get title\` ⇒ "${o6.stdout.trim().split('\n').pop()}"`, JSON.stringify(o6).slice(0, 900));
ok(verdictOf(/closed in its window/.test(o6.stderr)) || verdictOf(/closed in its window/.test(o6.stdout)), 'and it is told ONCE that the sign-in sheet closed in Chrome\'s window (the page moved on)', JSON.stringify(o6).slice(0, 900));

// ═══ ⑤ THE SAME SCENE ON THE SCREENCAST ROAD (the RED control's source, measured beside the X road) ═══
// A headless browser (Settings: browser.headed off ⇒ the driver's own launch, no display session) keeps the page's frames: the
// source verdict says so, the sign-in is the product's own form under the bar (the request held for it — unchanged), the
// PICTURE has no sheet in it, and a takeover's press goes through CDP — its latency measured beside ③'s.
console.log('— ⑤ the same scene on the screencast road: the page\'s frames, no Chrome sheet in the picture, CDP input latency');
await api('PATCH', '/api/settings', { 'browser.headed': false });
const S2 = await createSession('sc-agent');
const new2 = await S2.vb(['new', 'xhead']); await S2.vb(['use', 'xhead']);
const PID2 = (/\((bp-[0-9a-f]{8})\)/.exec(new2.stdout + new2.stderr) || [])[1] || null;
const o21 = await S2.vb(['open', `${ORIGIN}/blk?n=2`]);
const rec2 = ((await api('GET', '/api/browser/profiles')).json || {}).browsers?.[PID2] || null;
const v2 = PIC.pictureSourceOf(rec2);
ok(gateOf(o21.ok) && gateOf(rec2) && rec2.launch === 'driver' && v2.source === 'screencast' && v2.why === 'driver', `a HEADLESS browser (the driver's own launch) ⇒ the screencast (${v2.why}: "${v2.words}")`, JSON.stringify({ o21: o21.ok, launch: rec2 && rec2.launch, why: rec2 && rec2.launchWhy, v2 }));
const P2 = await viewerPage();
P2.l2 = (js) => P2.ev(`(() => { const w = [...window.app.wm.windows.values()].find((x) => x.type === 'browser-live' && x._browserLive && !x._browserLive.isHuman() && x._browserLive.state().sessionId === ${JSON.stringify(S2.sessionId)}); const L = w && w._browserLive; if (!L) return null; ${js} })()`); // THIS conversation's view (a new page replays the layout: ①'s view comes back too)
await P2.ev(`window.app.openBrowserLive({ sessionId: ${JSON.stringify(S2.sessionId)}, profileId: ${JSON.stringify(PID2)} })`);
await until(() => P2.l2('app.wm.focusWindow(w.id); w.element.style.left = "20px"; w.element.style.top = "10px"; w.element.style.width = "1300px"; w.element.style.height = "920px"; if (w.onResize) w.onResize(); return true;'), 15000, 200);
const sc = await until(async () => { const r = await P2.l2('return { x: L.x(), frames: L.state().frames, nat: L.img().naturalWidth };'); return r && r.frames >= 1 && r.nat > 0 ? r : null; }, 45000, 250);
ok(!!sc && sc.x.source.source === 'screencast' && !sc.x.mounted && verdictOf(/the page's picture/.test(sc.x.badgeTitle || '')), `its live view draws the page's frames (no X view; the badge: "${sc && sc.x.words}")`, JSON.stringify(sc));
const o22 = await S2.vb(['open', `${ORIGIN}/auth?n=2`], 60000);
ok(!o22.ok && gateOf(/\[page_prompt\]/.test(o22.stderr)) && verdictOf(/only the user can answer it/.test(o22.stdout)), "the screencast road's sign-in is held for the product's own form, said as before ([page_prompt])", JSON.stringify(o22).slice(0, 600));
const form = await until(async () => { const b = await P2.l2(`const e = L.el().querySelector('.browser-live-dialog'); return e && e.style.display !== 'none' ? { text: e.textContent, inputs: e.querySelectorAll('input').length } : null;`); return b && b.inputs === 2 ? b : null; }, 15000, 200);
ok(!!form, `the product's own form is under the bar (${form && form.inputs} boxes) — the fact now carries the prompt (it never reached the bar before this lane)`, JSON.stringify(form));
await sleep(800);
const scSig = await P2.l2(`const im = L.img(); const G = L.geometry(); if (!im || !im.naturalWidth || !G) return null; const k = im.naturalWidth / G.cssW; const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext('2d'); x.drawImage(im, 0, 0); const x0 = Math.max(0, Math.round((G.cssW / 2 - 200) * k)), rw = Math.min(c.width - x0, Math.round(400 * k)), rh = Math.min(c.height, Math.round(330 * k)); const d = x.getImageData(x0, 0, rw, rh).data; ${SIG_JS} return { ...sig(d), of: rw * rh, k };`);
ok(!!scSig && scSig.blue <= 20, `RED CONTROL, THE PICTURE ITSELF: the screencast frame of a page asking for a sign-in has ${scSig && scSig.blue} px of a sheet's blue (of ${scSig && scSig.of}) — no Chrome sheet is ever in the page's picture`, JSON.stringify(scSig));
console.log(`  [measure] screencast_sheet_blue=${scSig && scSig.blue} of=${scSig && scSig.of}`);
// the product's form answers it (unchanged road), then a takeover's presses through the screencast (CDP input)
await P2.l2(`const e = L.el().querySelector('.browser-live-dialog'); const u = e.querySelector('.browser-live-prompt-user'), pw = e.querySelector('.browser-live-prompt-pass'); u.value = 'u'; pw.value = 'p'; e.querySelector('.browser-live-prompt-signin').click(); return true;`);
const signed2 = await until(async () => { const r = await S2.vb(['get', 'title'], 30000); return r.ok && /bxw signed in/.test(r.stdout) ? r : null; }, 30000, 500);
ok(!!signed2, 'the form signs the page in on the screencast road (its own road, unchanged)');
const take2 = await until(() => P2.rectOf('.browser-live-mode-btn'), 10000, 100);
if (take2) { await P2.clickAt(take2.x, take2.y); await until(async () => { const s0 = await P2.l2('return L.state().mode === "takeover" && L.state().mine;'); return s0 || null; }, 15000, 100); }
const hitPage = { x: 360, y: 490 };
const lat2 = [];
for (let i = 0; i < 7; i++) {
  const g = await P2.l2('const d = L.drawn(); const G = L.geometry(); return d && G ? { left: d.left, top: d.top, width: d.width, cssW: G.cssW } : null;');
  if (!g) break;
  const k = g.width / g.cssW;
  const vx = g.left + (hitPage.x + (i - 3) * 20) * k, vy = g.top + hitPage.y * k;
  const n0 = hits.length; const t0 = Date.now();
  await P2.pressAt(vx, vy);
  const h = await until(() => (hits.length > n0 ? hits[hits.length - 1] : null), 5000, 5);
  await P2.releaseAt(vx, vy);
  if (h) lat2.push(h.pageAt - t0);
  await sleep(150);
}
const med2 = lat2.length ? [...lat2].sort((a, b) => a - b)[Math.floor(lat2.length / 2)] : null;
ok(lat2.length >= 5, `INPUT LATENCY through the SCREENCAST (CDP): ${lat2.length} presses reached the page — median ${med2} ms (${lat2.join(', ')} ms; the same clock as ③)`, JSON.stringify(lat2));
console.log(`  [measure] screencast_input_latency_ms median=${med2} samples=${JSON.stringify(lat2)}`);
await api('PATCH', '/api/settings', { 'browser.headed': null });

// ═══ ⑥ ONE PERSON, ONE SEAT (lane desktop-x-seat-browser, 2026-10-30 — the owner, browsing his browser himself: «桌面打开虽然能看到
// passkey 弹窗但无法点击» / «桌面模式打开从一开始就无法交互»). The desktop window on the browser's display (桌面 → it): Watch is SAID
// while only the agent uses the browser — who, and the way — and a Watch viewer is HELD (VIBESPACE_XSEAT_HOLD_MS, 5 min by
// default: the bridge cuts its input packets, xpra must never drop it for that — its own close is the event watched); its button
// IS its act (r2): «Browse yourself» — his own tab, browse-yourself's road — and the window's seat becomes an INPUT seat that sizes
// nothing (every Chrome window already on the display keeps its geometry: only the live view's ruling pane sizes one); then HIS
// click and Escape in that window reach Chrome's OWN passkey dialog over his page — which CDP's own clicks never reach (MEASURED
// here too: the RED control of the raw fallback).
console.log('— ⑥ one person, one seat: the desktop window on the browser display says Watch, holds, takes the seat, answers Chrome\'s own dialog');
{
  const DS = rec.displaySession.id;
  const HOLD_MS = Number(process.env.VIBESPACE_XSEAT_HOLD_MS || 300000);
  await P.ev(`window.app.openDesktopApp(${JSON.stringify(DS)})`);
  const DWQ = `[...window.app.wm.windows.values()].find((x) => x._desktopAppId === ${JSON.stringify(DS)} && !x._desktopSatelliteWid)`;
  const dv = await until(async () => { const x = await P.ev(`(() => { const w = ${DWQ}; const v = w && w._desktopAppView; return v && v.state === 'connected' && w._desktopBrowserSeat ? { seat: w._desktopBrowserSeat, viewer: w._windowViewerId } : null; })()`); return x; }, 45000, 250);
  ok(!!dv && dv.seat === 'watch', `the desktop window on display session ${DS} asks ITS seat: watch (the agent drives; nobody browses it himself) — never the silent 'active' it believed before`, JSON.stringify(dv));
  const door = await until(async () => P.ev(`(() => { const w = ${DWQ}; const d = w && w.element.querySelector('.desktop-app-xseat'); const b = d && d.querySelector('.desktop-app-xseat-take'); return d && d.style.display !== 'none' ? { text: d.querySelector('.desktop-app-xseat-text').textContent, btn: !!b && b.style.display !== 'none', act: b && b.dataset.act, label: b && b.textContent } : null; })()`), 10000, 200);
  ok(!!door && gateOf(/^View only — (this browser is used by (the agent of «[^»]+»|the agents of \d+ conversations); browse it yourself|browse this browser yourself) to act in your own window here/.test(door.text)) && gateOf(door.btn) && door.act === 'browse' && door.label === 'Browse yourself', `Watch is SAID over the picture — who uses it and the way, the button's label its act: "${door && door.text}"`, JSON.stringify(door));
  // THE HOLD: pointer motion + a click every ~30 s, all cut by the bridge; xpra's own close of this socket is the event watched
  const pane = await P.ev(`(() => { const w = ${DWQ}; window.app.wm.focusWindow(w.id); const r = w._desktopAppView.pane.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; })()`);
  const closeRe = new RegExp(`\\[desktop-stream\\] ${DS}: closed \\([^\\n]*viewer ${dv ? dv.viewer : 'none'}[^\\n]*`);
  const tHold = Date.now(); let moves = 0;
  while (Date.now() - tHold < HOLD_MS && !closeRe.test(journal)) {
    const t = (Date.now() - tHold) / 1000;
    await P.call('Input.dispatchMouseEvent', { type: 'mouseMoved', x: pane.x + pane.w * (0.3 + 0.4 * Math.abs(Math.sin(t))), y: pane.y + pane.h * (0.3 + 0.4 * Math.abs(Math.cos(t))) }); moves++;
    if (moves % 150 === 0) await P.clickAt(pane.x + pane.w / 2, pane.y + pane.h / 2);
    await sleep(200);
  }
  const heldS = Math.round((Date.now() - tHold) / 1000);
  const dropped = closeRe.exec(journal);
  const still = await P.ev(`(() => { const w = ${DWQ}; return w && w._desktopAppView ? w._desktopAppView.state : null; })()`);
  ok(!dropped && still === 'connected', `a WATCH viewer is held ${heldS} s (${moves} pointer moves + clicks, every one cut by the bridge): xpra never closed its socket`, dropped ? dropped[0] : still);
  // THE DOOR: its button IS its act — Browse yourself: his own tab (browse-yourself's road), nothing of any agent touched
  const geomQ = `(() => { const w = ${DWQ}; return (w._desktopAppView.windows() || []).filter((x) => x.kind !== 'popup').map((x) => ({ wid: x.wid, x: x.x, y: x.y, w: x.w, h: x.h, title: x.title })); })()`;
  const before = await P.ev(geomQ);
  const btn = await P.ev(`(() => { const w = ${DWQ}; window.app.wm.focusWindow(w.id); const b = w.element.querySelector('.desktop-app-xseat-take'); const r = b && b.getBoundingClientRect(); return r && r.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null; })()`);
  if (btn) await P.clickAt(btn.x, btn.y);
  const held = await until(async () => P.ev(`(() => { const w = ${DWQ}; const d = w.element.querySelector('.desktop-app-xseat'); const c = w.element.querySelector('.desktop-app-chip-xseat'); return w._desktopBrowserSeat === 'input' && d.style.display === 'none' && c && c.style.display !== 'none' ? { chip: c.textContent, mode: w._desktopAppView.mode } : null; })()`), 30000, 250);
  const human = ((await api('GET', '/api/browser/profiles')).json || {}).leases?.find((l) => l && l.human && l.profileId === PID) || null;
  const why = held ? null : await P.ev(`(() => { const w = ${DWQ}; const d = w.element.querySelector('.desktop-app-xseat'); return { seat: w._desktopBrowserSeat, why: w._desktopBrowserSeatWhy, door: d && d.style.display !== 'none' ? d.textContent : null, mode: w._desktopAppView && w._desktopAppView.mode }; })()`);
  ok(!!btn && !!held && held.mode === 'input' && !!human, `Browse yourself (a real click) ⇒ he browses it himself (${human && human.browserKey}) and THIS picture takes his input — an INPUT seat in THIS pane though ⑤'s viewer page holds a synced copy of the window (the view's mode ${held && held.mode}): the door gone, the bar says "${held && held.chip}"`, JSON.stringify({ btn, held, human, why, journal: (journal.match(/\[(window|browser-live)\][^\n]*(seat|reach)[^\n]*/g) || []).slice(-6) }));
  // MAJOR A (acceptance r1 — measured then: the 'active' desktop socket replayed its display size + geometry and fitted, slotted
  // and belted the agents' windows): his seat sizes NOTHING — every Chrome window that was on the display keeps its geometry
  await sleep(3000);
  const afterG = await P.ev(geomQ);
  const moved = (before || []).map((b) => ({ b, a: (afterG || []).find((x) => x.wid === b.wid) })).filter(({ b, a }) => a && (a.x !== b.x || a.y !== b.y || a.w !== b.w || a.h !== b.h));
  ok(gateOf(Array.isArray(before)) && before.length >= 1 && moved.length === 0, `his INPUT seat sizes nothing: the ${before ? before.length : 0} Chrome window(s) already on the display keep their geometry (${JSON.stringify((before || []).map((x) => [x.wid, x.x, x.y, x.w, x.h]))})`, JSON.stringify(moved));
  // THE RAW FALLBACK: Chrome's own passkey dialog over HIS page — CDP never reaches it; his click + Escape in the desktop window do
  if (human) await api('POST', `/api/browser/browse/${human.browserKey}/navigate`, { url: `http://localhost:${CP}/pk` });
  const H = DIR ? await agentPage(DIR, '/pk') : null;
  let pk0 = null, pkCdp = null, pkDesk = null;
  if (H) {
    const b = await until(() => H.ev(`(() => { const e = document.getElementById('pkb'); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`), 10000, 200);
    const I = (q) => H.call('Input.dispatchMouseEvent', q);
    if (b) { await I({ type: 'mouseMoved', x: b.x, y: b.y }); await I({ type: 'mousePressed', x: b.x, y: b.y, button: 'left', clickCount: 1 }); await I({ type: 'mouseReleased', x: b.x, y: b.y, button: 'left', clickCount: 1 }); }
    pk0 = await until(async () => { const v = await H.ev('window.__pk'); return v === 'pending' ? v : null; }, 5000, 100);
    await sleep(1500); // Chrome's dialog draws
    // CDP's own pointer over the page — where Chrome draws its dialog, the page's centre, around it: the dialog is not the page's
    // (MEASURED besides: CDP's Escape reaches it only while Chrome's window holds the X focus — a fact of the display, not a road)
    const vp = await H.ev('({ w: innerWidth, h: innerHeight })');
    for (const [fx, fy] of [[0.5, 0.15], [0.5, 0.3], [0.5, 0.5], [0.62, 0.62], [0.38, 0.62]]) { const x = vp.w * fx, y = vp.h * fy; await I({ type: 'mouseMoved', x, y }); await I({ type: 'mousePressed', x, y, button: 'left', clickCount: 1 }); await I({ type: 'mouseReleased', x, y, button: 'left', clickCount: 1 }); await sleep(300); }
    await sleep(1200);
    pkCdp = await H.ev('window.__pk');
    // HIS window in the desktop picture (r2: the input seat draws every window in the display's own pane, where the server has it) —
    // a click on a visible point of it, then Escape from the viewer's keyboard
    const his = await until(async () => { const ws = await P.ev(`(() => { const w = ${DWQ}; return w._desktopAppView.windows(); })()`); return (ws || []).find((x) => /bxw pk/.test(String(x.title || ''))) || null; }, 15000, 250);
    if (his) await P.ev(`(() => { const s = [...window.app.wm.windows.values()].find((x) => x._desktopSatelliteWid === ${his ? his.wid : 0}); window.app.wm.focusWindow(s ? s.id : (${DWQ}).id); return true; })()`);
    await sleep(800);
    const at = his ? await P.ev(`(() => { for (const c of document.querySelectorAll('.xpra-win[data-wid="${his ? his.wid : 0}"] canvas')) { const r = c.getBoundingClientRect(); if (r.width < 20 || r.height < 20) continue; for (const fy of [0.6, 0.45, 0.75, 0.3, 0.9]) for (const fx of [0.5, 0.3, 0.7, 0.15, 0.85]) { const x = Math.min(innerWidth - 5, Math.max(5, r.left + r.width * fx)), y = Math.min(innerHeight - 5, Math.max(5, r.top + r.height * fy)); const hit = document.elementFromPoint(x, y); if (hit && (hit === c || c.parentElement.contains(hit))) return { x, y }; } } return null; })()`) : null;
    if (at) { await P.clickAt(at.x, at.y); await sleep(500); await P.key('Escape', { code: 'Escape', vk: 27 }); }
    pkDesk = await until(async () => { const v = await H.ev('window.__pk'); return /rejected/.test(String(v)) ? v : null; }, 8000, 100) || (await H.ev('window.__pk'));
    ok(!!his && !!at, `his Chrome window (${his && his.wid}) is in the desktop picture and takes a real click there`, JSON.stringify({ his, at }));
    // r3 (acceptance r2 MAJOR 1 — his OWN menus): the <select> on his page, clicked in the desktop window, opens Chrome's popup — an
    // override-redirect window with no name, no class, no transient-for (MEASURED) that the bridge knows is his because it OPENED
    // right after his own press on his window — and his click on an option there picks it
    const me = await until(async () => { const ws = await P.ev(`(() => { const w = ${DWQ}; return w._desktopAppView.windows(); })()`); return (ws || []).find((x) => his && x.wid === his.wid) || null; }, 5000, 200);
    const geo = await H.ev(`(() => { const s = document.getElementById('sel'); if (!s) return null; const r = s.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, dx: (outerWidth - innerWidth) / 2, dy: outerHeight - innerHeight, dpr: devicePixelRatio, v: s.value }; })()`);
    // (the DESKTOP window's own canvases — his browse window draws his window and its popups too, with the same data-wid)
    const selAt = me && geo ? await P.ev(`(() => { const w = ${DWQ}; const c = [...w.element.querySelectorAll('.xpra-win[data-wid="${me.wid}"] canvas')].find((e) => e.getBoundingClientRect().width > 20); if (!c) return null; const r = c.getBoundingClientRect(), k = r.width / ${me.w}; return { x: r.left + (${geo.dx} + ${geo.x}) * ${geo.dpr} * k, y: r.top + (${geo.dy} + ${geo.y}) * ${geo.dpr} * k }; })()`) : null;
    if (selAt) await P.clickAt(selAt.x, selAt.y);
    const pop = await until(async () => { const ws = await P.ev(`(() => { const w = ${DWQ}; return w._desktopAppView.windows(); })()`); return (ws || []).find((x) => x.kind === 'popup' && x.w > 20 && x.h > 20) || null; }, 8000, 200);
    const opt = pop ? await until(() => P.ev(`(() => { const w = ${DWQ}; const c = [...w.element.querySelectorAll('.xpra-win[data-wid="${pop.wid}"] canvas')].find((e) => e.getBoundingClientRect().width > 10); if (!c) return null; const r = c.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height * 0.8, hit = document.elementFromPoint(x, y); return hit && (hit === c || c.parentElement.contains(hit)) ? { x, y, top: r.top, h: r.height } : null; })()`), 3000, 100) : null;
    if (opt) await P.clickAt(opt.x, opt.y);
    const pick = await until(async () => { const v = await H.ev(`document.getElementById('sel') && document.getElementById('sel').value`); return v && v !== 'alpha' ? v : null; }, 6000, 150);
    ok(!!pop && !!pick, `r3 MAJOR 1 — HIS <select> in the desktop window: his click opens Chrome's popup (window ${pop && pop.wid}, override-redirect — no name, no class, no transient-for) and his click on an option there picks it (alpha → ${pick})`, JSON.stringify({ geo, selAt, pop, opt, seat: (journal.match(/\[desktop-stream\][^\n]*popup[^\n]*/g) || []).slice(-3) }));
    // r5 (acceptance r4 MAJOR A — «a real raise, measured»): xpra 6.5.4 raises a window for a focus it does not hold or a pointer MOVE
    // (x11/server/seamless.py `_focus` / `_move_pointer`); a press where the pointer already rests moves nothing. His pointer rests on
    // his page in the desktop window; an AGENT's window (the same Chrome, a new window — CDP) is mapped over that point: on top in X,
    // drawn under his window (his reach). His press there, no move: the client raises HIS in X first (focus 0, then HIS), and the press
    // lands in HIS page — the X stack read before and after (xwininfo -root -tree: xpra's corrals, topmost first), never assumed.
    const xauth = path.join(INST, 'data', 'desktop-apps', DS, 'Xauthority');
    const DDm = require(path.join(INST, 'src/desktop-display.js'));
    const xstack = async () => { const t = await DDm.windowTree({ display: rec.displaySession.display, authFile: fs.existsSync(xauth) ? xauth : undefined, env }); return t.ok ? t.rows.filter((r) => r.depth === 1).map((r) => { const m = /^Xpra-CorralWindow-(0x[0-9a-fA-F]+)$/.exec(r.name || ''); return m ? parseInt(m[1], 16) : r.id; }) : null; };
    const viewWins = () => P.ev(`(() => { const w = ${DWQ}; return (w._desktopAppView.windows() || []).map((x) => ({ wid: x.wid, kind: x.kind, title: x.title, x: x.x, y: x.y, w: x.w, h: x.h })); })()`);
    const me2 = me ? (await viewWins() || []).find((x) => x.wid === me.wid) : null;
    const g2 = await H.ev('({ dx: (outerWidth - innerWidth) / 2, dy: outerHeight - innerHeight, dpr: devicePixelRatio, w: innerWidth, h: innerHeight })');
    const page = g2 ? { x: Math.round(Math.max(g2.w * 0.8, g2.w - 120)), y: Math.round(g2.h * 0.5) } : null; // his page's own dark area, right of his <select>
    const restAt = me2 && page ? await P.ev(`(() => { const w = ${DWQ}; const c = [...w.element.querySelectorAll('.xpra-win[data-wid="${me2.wid}"] canvas')].find((e) => e.getBoundingClientRect().width > 20); if (!c) return null; const r = c.getBoundingClientRect(), k = r.width / ${me2.w}; const x = r.left + (${g2.dx} + ${page.x}) * ${g2.dpr} * k, y = r.top + (${g2.dy} + ${page.y}) * ${g2.dpr} * k, hit = document.elementFromPoint(x, y); return hit && (hit === c || c.parentElement.contains(hit)) ? { x, y } : null; })()`) : null;
    let raise = { me2, page, restAt };
    if (restAt) {
      await P.call('Input.dispatchMouseEvent', { type: 'mouseMoved', x: restAt.x, y: restAt.y }); // his pointer comes to rest on his page
      await sleep(600);
      const port = Number(fs.readFileSync(path.join(DIR, 'DevToolsActivePort'), 'utf8').split('\n')[0]) || 0;
      const bv = port ? await (await fetch(`http://127.0.0.1:${port}/json/version`)).json() : null;
      const aws = bv ? new WebSocket(bv.webSocketDebuggerUrl) : null;
      if (aws) await new Promise((r, e) => { aws.on('open', r); aws.on('error', e); });
      let aid = 0; const apend = new Map(); if (aws) aws.on('message', (d) => { const m = JSON.parse(d); if (m.id && apend.has(m.id)) { apend.get(m.id)(m); apend.delete(m.id); } });
      const acall = (method, params = {}) => new Promise((r) => { const i = ++aid; apend.set(i, r); aws.send(JSON.stringify({ id: i, method, params })); });
      const known = new Set((await viewWins() || []).map((x) => x.wid));
      const tid = aws ? (await acall('Target.createTarget', { url: `http://localhost:${CP}/ag`, newWindow: true })).result?.targetId : null;
      const win = tid ? (await acall('Browser.getWindowForTarget', { targetId: tid })).result : null;
      // over his resting point, never his window's own bounds (his CDP bounds name HIS window: an identical rect would be ambiguous)
      if (win) await acall('Browser.setWindowBounds', { windowId: win.windowId, bounds: { left: me2.x + 40, top: me2.y + 40, width: Math.max(400, me2.w - 40), height: Math.max(300, me2.h - 40), windowState: 'normal' } });
      let agw = await until(async () => { const ws = await viewWins(); return (ws || []).find((x) => !known.has(x.wid) && x.kind !== 'popup' && /bxw ag/.test(String(x.title || ''))) || null; }, 15000, 200);
      await sleep(1500); // moved over his, drawn, the bridge's re-read done (a new top-level that is not his)
      if (agw) agw = (await viewWins() || []).find((x) => x.wid === agw.wid) || agw;
      // 主开发 r8605 (row 2385): the view's own list never named the agent's window within the bound ⇒ the scene did NOT FORM — said by
      // name with the view's list and the X stack read at the bound; nothing is judged on a null
      const viewAtBound = agw ? null : await viewWins(), stackAtBound = agw ? null : await xstack();
      const A = await agentPage(DIR, '/ag');
      const arm = `(() => { window.__downs = 0; addEventListener('mousedown', (e) => { if (e.isTrusted) window.__downs++; }, true); return 1; })()`;
      await H.ev(arm); if (A) await A.ev(arm);
      const before = await xstack();
      const at0 = await P.ev(`(() => { const e = document.elementFromPoint(${restAt.x}, ${restAt.y}); const x = e && e.closest('.xpra-win'); return x ? x.dataset.wid : null; })()`); // what the pane DRAWS at his point
      await P.call('Input.dispatchMouseEvent', { type: 'mousePressed', x: restAt.x, y: restAt.y, button: 'left', clickCount: 1 }); // NO move: the pointer is where it rested
      await P.call('Input.dispatchMouseEvent', { type: 'mouseReleased', x: restAt.x, y: restAt.y, button: 'left', clickCount: 1 });
      await sleep(1000);
      const after = await xstack();
      const hisDowns = await H.ev('window.__downs'), agDowns = A ? await A.ev('window.__downs') : null;
      const ix = (st, wid) => (st && agw ? st.indexOf(wid) : -1);
      raise = { his: me2.wid, ag: agw && agw.wid, hisRect: [me2.x, me2.y, me2.w, me2.h], agRect: agw && [agw.x, agw.y, agw.w, agw.h], page, drawnAt: at0, before: before && agw ? { his: ix(before, me2.wid), ag: ix(before, agw.wid) } : null, after: after && agw ? { his: ix(after, me2.wid), ag: ix(after, agw.wid) } : null, hisDowns, agDowns, stackBefore: before && before.slice(0, 6).map((x) => '0x' + x.toString(16)), stackAfter: after && after.slice(0, 6).map((x) => '0x' + x.toString(16)) };
      if (!agw) Object.assign(raise, { notFormed: true, viewAtBound, stackAtBound });
      if (A) A.close();
      if (tid) await acall('Target.closeTarget', { targetId: tid });
      if (aws) aws.close();
      await until(async () => !((await viewWins()) || []).some((x) => agw && x.wid === agw.wid), 8000, 200);
    }
    const r = raise, B = r.before, Af = r.after;
    if (r.notFormed) ok(false, 'r5 MAJOR A — NOT FORMED: the view\'s own list named no agent window within the leg\'s bound (15 s), so no raise is judged; the view\'s list and the X stack at the bound follow', JSON.stringify({ view: r.viewAtBound, xStack: r.stackAtBound })); else
    ok(!!B && !!Af && B.ag >= 0 && B.his >= 0 && B.ag < B.his && Af.his >= 0 && Af.his < Af.ag && r.hisDowns === 1 && r.agDowns === 0 && String(r.drawnAt) === String(r.his), `r5 MAJOR A — A REAL RAISE, READ OFF X: an agent's window (${r.ag}) mapped over his resting pointer is ON TOP in X (xwininfo, topmost first: ${JSON.stringify(r.stackBefore)}) and drawn UNDER his (the pane's hit: ${r.drawnAt}); his press there with no move raises HIS in X first (after: ${JSON.stringify(r.stackAfter)}) and lands in HIS page (his mousedowns ${r.hisDowns}, the agent page's ${r.agDowns})`, JSON.stringify(r));
  }
  ok(pk0 === 'pending' && pkCdp === 'pending', `MEASURED (the RED control of the raw fallback): the page waits in navigator.credentials.get and five of CDP's own clicks never reach Chrome's dialog (${pk0} → ${pkCdp})`);
  ok(verdictOf(/rejected NotAllowedError/.test(String(pkDesk))), `THE RAW FALLBACK: his click + Escape in the desktop window answer Chrome's OWN passkey dialog (__pk = ${pkDesk})`);
  // the scene ends: his browsing closed, the display's windows closed — the layout syncs to every client, ⑤'s viewer page included
  // (its own Take over would otherwise find the desktop window's button first: the same class)
  if (human) await api('POST', `/api/browser/browse/${human.browserKey}/close`);
  await P.ev(`(() => { for (const w of [...window.app.wm.windows.values()]) if (w._desktopAppId === ${JSON.stringify(DS)} || (w._browserLive && w._browserLive.isHuman && w._browserLive.isHuman())) window.app.wm.closeWindow(w.id); return true; })()`);
  await until(async () => P.ev(`![...window.app.wm.windows.values()].some((w) => w._desktopAppId === ${JSON.stringify(DS)} || (w._browserLive && w._browserLive.isHuman && w._browserLive.isHuman()))`), 10000, 200);
}
// ═══ ⑦ THE PICTURE SHOWS THE TAB THE VIEW SAYS IT SHOWS (HOTFIX 2.369.408, 2026-11-17, the owner's inc-mwl4yeom: «我那个 agent 现在操作
//     两个标签页我却只能看到一个，上面显示有俩，但我切换去 form 那边还是只显示 gmail 页面») ═══
// MEASURED here first (the hotfix's first run on real xpra): this lease's own `tab new` lands IN its window (one window per lease at
// attach — only a MEDIATED lease's tabs get windows of their own), so ⑦ walks BOTH roads, each judged on the PAGE'S OWN STATE:
//   A — THE SAME WINDOW: the agent's tab new — the picture stays on that window and draws the new page there;
//   B — ANOTHER WINDOW (the owner's road): a real second Chrome window, the agent switched to its tab — the picture moves to that
//       window, or SAYS it waits (its own picture of the tab meanwhile), and after a 1.5 s grace it is NEVER «connected» on the old one;
//   then a person's chip back to the first tab, and following the agent again.
console.log('— ⑦ the X picture shows the tab the view says it shows: a tab in the SAME window, a tab in ANOTHER window, a chip back, following again');
{
  const state = async () => { const x = await P.l('return L.x();'); const words = await P.l("const e = L.el().querySelector('.browser-live-status'); return e && e.style.display !== 'none' ? e.textContent : '';"); return { mounted: !!(x && x.mounted), wid: x && x.wid, status: x && x.status, words: String(words || '').slice(0, 90) }; };
  const pageGeom = (Q) => Q.ev(`(() => { const b = document.getElementById('blk').getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, top: outerHeight - innerHeight, left: Math.max(0, Math.round((outerWidth - innerWidth) / 2)) }; })()`);
  const serverLines = (j0) => journal.slice(j0).split('\n').filter((l) => /\[browser-live\].*(waits for the window|follows the tab on show|could not be told|X picture)/.test(l)).slice(-10).join(' | ');
  const before = await P.l('return L.x();');
  const wid1 = before && before.wid;
  // A — the agent's tab new: the SAME window (this lease's)
  const jA = journal.length;
  const tn = await S1.vb(['tab', 'new', `${ORIGIN}/red?n=7`], 60000);
  const RA = DIR ? await agentPage(DIR, '/red') : null;
  const gA = RA ? await pageGeom(RA) : null;
  const winA = RA ? await RA.call('Browser.getWindowForTarget', { targetId: String(RA.target.id) }) : null;
  const winA0 = A ? await A.call('Browser.getWindowForTarget', { targetId: String(A.target.id) }) : null;
  const sameCdp = !!(winA && winA.result && winA0 && winA0.result && winA.result.windowId === winA0.result.windowId);
  const pxA = gA ? await until(async () => { const v = await P.xPixel(wid1, gA.left + gA.x, gA.top + gA.y); return v && near(v, RED, 40) ? v : null; }, 15000, 250) : null;
  const stA = await state();
  ok(!!tn.ok && gateOf(sameCdp) && gateOf(stA.mounted) && stA.wid === wid1 && !!pxA, `A — the agent's tab new lands in its own lease's window (the same CDP window: ${sameCdp}): the X picture stays on window ${stA.wid} and DRAWS the new page there — its block ${JSON.stringify(pxA)} is rgb(${RED.join(',')})`, JSON.stringify({ tn: tn && { ok: tn.ok, out: String(tn.stdout || '').slice(0, 160) }, winA: winA && winA.result, winA0: winA0 && winA0.result, stA, server: serverLines(jA) }).slice(0, 1100));
  const redId = RA && RA.target ? String(RA.target.id) : null;
  if (RA) RA.close();
  // B — a tab in ANOTHER window: the agent's page opens a POPUP (window.open with features — a Chrome window of its own; the lease's
  //     own page opened it, so the lease's session knows it), the agent clicks it open with its own verb and switches to it
  const jB = journal.length;
  const pop = await S1.vb(['click', '#pop'], 60000);
  let tabRef = null, list = null, bluId = null;
  for (let i = 0; i < 20 && !tabRef; i++) { list = await S1.vb(['tab'], 60000); const line = String(list.stdout || '').split('\n').find((l) => /\/blu\?n=7/.test(l)) || ''; tabRef = (line.match(/^\s*(t\d+)\b/) || [])[1] || null; if (!tabRef) await sleep(500); }
  const sw = tabRef ? await S1.vb(['tab', tabRef], 60000) : { ok: false, stdout: `the agent's tab list never showed the popup (${String(list && list.stdout || '').replace(/\s+/g, ' ').slice(0, 200)})` };
  { const RBq = DIR ? await agentPage(DIR, '/blu') : null; bluId = RBq && RBq.target ? String(RBq.target.id) : null; if (RBq) { const wB = await RBq.call('Browser.getWindowForTarget', { targetId: bluId }); const wA0 = A ? await A.call('Browser.getWindowForTarget', { targetId: String(A.target.id) }) : null; console.log(`  [measure] popup ${String(bluId || '?').slice(0, 8)} CDP window ${wB && wB.result && wB.result.windowId} (the first tab's ${wA0 && wA0.result && wA0.result.windowId}); the agent's click ${pop.ok ? 'ok' : 'failed'}, its tab ${tabRef}`); RBq.close(); } }
  const t0 = Date.now();
  const samples = []; let moved = null;
  while (Date.now() - t0 < 15000) { const q = await state(); samples.push({ at: Date.now() - t0, ...q }); if (q.mounted && q.status === 'connected' && q.wid != null && q.wid !== wid1) { moved = q; break; } await sleep(100); }
  const lies = sw.ok ? samples.filter((q) => q.at > 1500 && q.mounted && q.status === 'connected' && q.wid === wid1) : samples; // no switch ⇒ the road was not walked (red by name below)
  const waited = samples.find((q) => /Waiting for this tab’s window/.test(q.words || ''));
  const RB = DIR ? await agentPage(DIR, '/blu') : null;
  const gB = RB ? await pageGeom(RB) : null;
  const pxB = moved && gB ? await until(async () => { const v = await P.xPixel(moved.wid, gB.left + gB.x, gB.top + gB.y); return v && near(v, BLU, 40) ? v : null; }, 15000, 250) : null;
  if (RB) RB.close();
  ok(!!sw.ok && !lies.length, `B — after the agent's tab moved to ANOTHER window the page is NEVER «connected» on the old window ${wid1} (1.5 s grace; ${samples.length} samples, ${sw.ok ? lies.length : 'no switch: '} that lie${waited ? `; the wait SAID at +${waited.at} ms: «${waited.words}»` : ''})`, JSON.stringify({ lies: lies.slice(0, 3), first: samples.slice(0, 5), server: serverLines(jB) }).slice(0, 1100));
  ok(!!bluId && !!sw.ok && !!moved && !!pxB, `B — the agent's tab in ANOTHER window (${bluId && bluId.slice(0, 8)}, the agent's «tab ${tabRef}»): the X picture moves to window ${moved && moved.wid} (was ${wid1}) at +${moved ? samples[samples.length - 1].at : '–'} ms and draws its page — its block ${JSON.stringify(pxB)} is rgb(${BLU.join(',')}) — no new viewer, no strip switch`, JSON.stringify({ bluId, tabRef, sw: sw && { ok: sw.ok, out: String(sw.stdout || '').slice(0, 160), err: String(sw.stderr || '').slice(0, 160) }, last: samples.slice(-3), server: serverLines(jB) }).slice(0, 1100));
  // a PERSON's chip on the first tab (the view watches it) ⇒ that tab's window; then the chip of the agent's tab ⇒ following again
  const firstId = A && A.target ? String(A.target.id) : null;
  const chip = (id) => P.l(`const c = L.el().querySelector('.browser-live-tabchip[data-target="${id}"]'); if (c) c.click(); return !!c;`);
  const c1 = firstId ? await chip(firstId) : false;
  const back = c1 ? await until(async () => { const q = await state(); return q.mounted && q.wid === wid1 && q.status === 'connected' ? q : null; }, 15000, 250) : null;
  ok(!!back, `a person's chip on the first tab ⇒ the X picture shows its window ${wid1} again (chip found: ${c1})`, JSON.stringify(await state()));
  const c2 = bluId && moved ? await chip(bluId) : false;
  const again = c2 ? await until(async () => { const q = await state(); return q.mounted && q.wid === moved.wid && q.status === 'connected' ? q : null; }, 15000, 250) : null;
  ok(!!again, `the chip of the agent's tab ⇒ following the agent again: the X picture shows that tab's window ${moved && moved.wid} (chip found: ${c2})`, JSON.stringify(await state()));
  void redId;
}

// ═══ ⑧ ONE WINDOW (the owner's report 2026-11-19, the second of its kind: «这个标签栏的页面和实际画面里的页面又不匹配了»): the tab
//     on show pushed BEHIND another tab of its own window — the hub says it is a background tab (its own picture polled every
//     half second) — the view draws THAT tab's own picture (red), never the window's front tab (green) under the red tab's name
//     and address; brought to the front again ⇒ the X picture comes back. WRITTEN BY READING: its first run is int361's (a box row).
console.log('— ⑧ one window: the tab on show behind another tab of its window ⇒ the view draws ITS picture, never the front tab');
{
  const geomOf = (Q) => Q.ev(`(() => { const b = document.getElementById('blk').getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; })()`).then((r) => (r && r.result && r.result.result ? r.result.result.value : r));
  const imgPx = (cx, cy) => P.l(`const im = L.img(); const G = L.geometry(); if (!im || !im.naturalWidth || !G || !G.cssW) return null; const k = im.naturalWidth / G.cssW; const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(Math.round(${cx} * k), Math.round(${cy} * k), 1, 1).data; return [d[0], d[1], d[2]];`);
  const view = async () => { const x = await P.l('return L.x();'); const url = await P.l("const e = L.el().querySelector('.browser-live-url'); return e ? e.textContent : '';"); const tip = await P.l("const e = L.el().querySelector('.browser-live-mode'); return e ? e.title : '';"); const chip = await P.l("const c = L.el().querySelector('.browser-live-tabchip.active'); return c ? c.dataset.target : '';"); return { mounted: !!(x && x.mounted), why: x && x.source && x.source.why, wid: x && x.wid, url: String(url || ''), tip: String(tip || ''), chip: String(chip || '') }; };
  // the agent back on its red tab (⑦'s tab new, in the first window) — the tab on show, in front
  const list = await S1.vb(['tab'], 60000);
  const ref = ((String(list.stdout || '').split('\n').find((l) => /\/red\?n=7/.test(l)) || '').match(/^\s*(t\d+)\b/) || [])[1] || null;
  const sw = ref ? await S1.vb(['tab', ref], 60000) : { ok: false };
  const R = DIR ? await agentPage(DIR, '/red') : null;
  const g = R ? await geomOf(R) : null;
  const front0 = R ? await until(async () => { const q = await view(); return q.mounted && /\/red\?n=7/.test(q.url) ? q : null; }, 15000, 250) : null;
  // ANOTHER tab of the same window to its front — the first tab (its GREEN block), brought forward over CDP, never by the agent
  const bf = A ? await A.call('Page.bringToFront', {}) : null;
  const t0 = Date.now(); let own = null, pxOwn = null;
  while (Date.now() - t0 < 20000) { const q = await view(); if (!q.mounted && q.why === 'background-tab' && g) { const px = await imgPx(g.x, g.y); if (px && near(px, RED, 40)) { own = q; pxOwn = px; break; } } await sleep(250); }
  const redTid = R && R.target ? String(R.target.id).toUpperCase() : '';
  ok(!!sw.ok && !!front0 && !!bf && !bf.error && !!own && gateOf(/\/red\?n=7/.test(own.url)) && gateOf(/its window shows another tab in front/.test(own.tip)) && own.chip.toUpperCase() === redTid,
    `the red tab on show, pushed behind the green tab of its own window: the view leaves the X window and draws the red tab's OWN picture (${JSON.stringify(pxOwn)} at its block), under its own address (${own && own.url}), the row's active chip the same tab (${own && own.chip.slice(0, 8)}), and the badge's words (${own && own.tip.slice(-80)})`, JSON.stringify({ sw: !!sw.ok, front0: !!front0, bf: !!bf, now: await view() }));
  // its read (S2): the HALF-SECOND picture proven live — the hidden tab's block recoloured (its stream is silent: only the hub's
  // poll carries it) reaches the view's picture within about two polls
  const PURPLE = [140, 60, 200];
  const rc = R ? await R.ev(`(() => { const b = document.getElementById('blk'); b.style.background = 'rgb(${PURPLE.join(',')})'; return true; })()`) : null;
  const pxPoll = rc && g ? await until(async () => { const px = await imgPx(g.x, g.y); return px && near(px, PURPLE, 40) ? px : null; }, 5000, 200) : null;
  ok(!!pxPoll, `the hidden tab recoloured: its own half-second picture carries the new colour to the view (${JSON.stringify(pxPoll)})`);
  // THE LAW where the old renderPicture failed (主开发 21:4xZ): a ticket that lands while the verdict says hidden — sent by hand here,
  // as a hub follow or a late look would — mounts NOTHING: the window would draw its front tab (green) under the red tab's address
  await P.l("L.send({ type: 'x-ticket' }); return true;");
  await sleep(3000);
  const afterTicket = await view();
  const pxStill = g ? await imgPx(g.x, g.y) : null;
  ok(!afterTicket.mounted && afterTicket.why === 'background-tab' && gateOf(/\/red\?n=7/.test(afterTicket.url)) && !!pxStill && !near(pxStill, BLOCK, 40), `a ticket sent while the verdict says hidden mounts nothing: still the tab's own picture (${afterTicket.why}), never the window's green front tab under the red tab's address`, JSON.stringify(afterTicket));
  // the red tab brought to the front again (CDP): it paints again ⇒ the X picture returns only once the clear has held its settle
  const tBack = Date.now(), back = R ? await R.call('Page.bringToFront', {}) : null;
  let settleAt = null;
  const xBack = back && !back.error ? await until(async () => { const q = await view(); if (settleAt == null && !q.mounted && q.why === 'background-settle') settleAt = Date.now(); return q.mounted && q.why === 'attach' ? q : null; }, 20000, 250) : null;
  const settled = xBack && settleAt != null ? Date.now() - settleAt : null;
  ok(!!xBack && settleAt != null && settled >= PIC.BG_SETTLE_MS - 300, `brought to the front again: the settle shown (${settleAt != null}), then the X picture is the view's again ${settled} ms after it (its settle ${PIC.BG_SETTLE_MS} ms — no flap between the two pictures)`, JSON.stringify(await view()));
  if (R) R.close();
}

// ═══ ⑨ r7593 (the owner's incident inc-mx5ydf35, 2026-12-02: the live view flickered while the owner watched a tab the agent was not on): a
//     PERSON's watch of a tab HIDDEN in its window — ⑧'s first tab (its GREEN block) behind the agent's red tab — on the X view: the view
//     draws THAT tab's own polled picture with its words and HOLDS it: the X stream never closes and opens again (the hub reads no frame of
//     its own capture as «paints again»; a flip back takes the background settle). PICTURES en + zh (VS_UI_SHOTS_DIR/test-browser-x-picture,
//     else VIBESPACE_XPIC_PNG_DIR). THE PLANTS, said: the green and red pages are this suite's own local pages, the agent's tab set by its
//     own `tab` verb, the watched tab's colour this suite's. WRITTEN BY READING (主开发 r7596): its first run is the box row's.
console.log('— ⑨ r7593: a person watches a tab hidden in its window on the X view ⇒ its own polled picture, held — the X stream never re-opens');
{
  const geomOf = (Q) => Q.ev(`(() => { const b = document.getElementById('blk').getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; })()`).then((r) => (r && r.result && r.result.result ? r.result.result.value : r));
  const imgPx = (V, cx, cy) => V.l(`const im = L.img(); const G = L.geometry(); if (!im || !im.naturalWidth || !G || !G.cssW) return null; const k = im.naturalWidth / G.cssW; const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(Math.round(${cx} * k), Math.round(${cy} * k), 1, 1).data; return [d[0], d[1], d[2]];`);
  const view = async (V) => { const x = await V.l('return L.x();'); const url = await V.l("const e = L.el().querySelector('.browser-live-url'); return e ? e.textContent : '';"); const tip = await V.l("const e = L.el().querySelector('.browser-live-mode'); return e ? e.title : '';"); const chip = await V.l("const c = L.el().querySelector('.browser-live-tabchip.active'); return c ? c.dataset.target : '';"); return { mounted: !!(x && x.mounted), why: x && x.source && x.source.why, wid: x && x.wid, url: String(url || ''), tip: String(tip || ''), chip: String(chip || '') }; };
  // r7637 (the first box row: the handed folder held no file): the pictures go INTO the folder the row hands (no subfolder of their own),
  // each one said with its path — or said not written, and why
  const SHOTS9 = process.env.VS_UI_SHOTS_DIR || PNG0 || null;
  if (SHOTS9) fs.mkdirSync(SHOTS9, { recursive: true });
  console.log(`  · ⑨ the pictures go to ${SHOTS9 || 'NOWHERE — neither VS_UI_SHOTS_DIR nor VIBESPACE_XPIC_PNG_DIR was handed'}`);
  const shot9 = async (V, name) => {
    if (!SHOTS9) return;
    const s9 = await V.call('Page.captureScreenshot', { format: 'png' });
    if (s9 && s9.result) { const f9 = path.join(SHOTS9, name + '.png'); fs.writeFileSync(f9, Buffer.from(s9.result.data, 'base64')); console.log(`  · ⑨ picture written: ${f9} (${fs.statSync(f9).size} B)`); }
    else console.log(`  · ⑨ picture NOT written (${name}): ${JSON.stringify((s9 && s9.error) || null)}`);
  };
  const EN9 = "the tab's own picture, a new one every half second — its window shows another tab in front";
  const zhRow = (() => { try { const z = fs.readFileSync(path.join(REPO, 'src/lib/i18n-zh.js'), 'utf8'); const i = z.indexOf(JSON.stringify(EN9) + ': "'); if (i < 0) return null; const a = i + JSON.stringify(EN9).length + 3; return z.slice(a, z.indexOf('"', a)); } catch { return null; } })();
  const greenId = A && A.target ? String(A.target.id) : null;
  const gG = A ? await geomOf(A) : null;
  const chipOn = (V, id) => V.l(`const c = L.el().querySelector('.browser-live-tabchip[data-target="${id}"]'); if (c) c.click(); return !!c;`);
  // the watch, then its HOLD: 8 s sampled every 100 ms (the hub's flip was 1.1–1.4 s) — every X mount counted
  const toastsOf = (V) => V.ev(`[...document.querySelectorAll('#global-toasts .global-toast')].map((e) => e.textContent.trim().slice(0, 160))`).then((r) => (r && r.result && r.result.result ? r.result.result.value : r)).catch(() => null);
  // B-4de8 THE MEASURE (主开发 r7762), said as facts before any watch: is a capture of a VISIBLE, still tab (the agent's red tab, in
  // front) answered by a screencast frame, and how soon after its answer does a HIDDEN tab's (the green one's) frame come — the window a
  // capture's claim on one frame stands (src/browser-windows.js CAPTURE_FRAME_MS) rests on it. Over this suite's own CDP socket to each
  // tab (an oracle beside the hub's): a screencast started, the tab quiet for 1 s (bounded 8 s), ONE capture, its frames counted 2 s.
  // r7790: the tab is found BY ITS ID where the suite holds one (the green tab's address moved in ⑧ — the first form looked it up by
  // «/blk» and found none); a half that did not form says so by name, apart from YES and NO
  const captureFrameOf = async (pick, what) => {
    let port = null; try { port = DIR ? Number(fs.readFileSync(path.join(DIR, 'DevToolsActivePort'), 'utf8').split('\n')[0]) || null : null; } catch { port = null; }
    const Q = port ? await cdpPage(port, pick) : null;
    if (!Q) return { formed: false, why: `no tab of the agent's Chrome was found for ${what} (port ${port})` };
    const frames = []; let acks = 900000;
    Q.ws.on('message', (d) => { let m9 = null; try { m9 = JSON.parse(String(d)); } catch { return; } if (m9 && m9.method === 'Page.screencastFrame' && m9.params) { frames.push(Date.now()); try { Q.ws.send(JSON.stringify({ id: ++acks, method: 'Page.screencastFrameAck', params: { sessionId: m9.params.sessionId } })); } catch { /* closed */ } } });
    await Q.call('Page.enable');
    await Q.call('Page.startScreencast', { format: 'jpeg', quality: 70, maxWidth: 1600, maxHeight: 1600, everyNthFrame: 1 });
    const q0 = Date.now(); let quiet = false;
    while (Date.now() - q0 < 8000) { const last = frames.length ? frames[frames.length - 1] : q0; if (Date.now() - last >= 1000) { quiet = true; break; } await sleep(100); }
    const before = frames.length, sentAt = Date.now();
    const r = await Q.call('Page.captureScreenshot', { format: 'jpeg', quality: 70, fromSurface: true, captureBeyondViewport: false });
    const answeredAt = Date.now();
    await sleep(2000);
    const after = frames.slice(before);
    await Q.call('Page.stopScreencast'); Q.close();
    const answered = !!(r && r.result && typeof r.result.data === 'string');
    const m9 = { tab: String(Q.target.id || '').slice(0, 8), url: String(Q.target.url || '').replace(/^https?:\/\/[^/]+/, ''), quiet, answered, answerMs: answeredAt - sentAt, frames: after.length, firstAfterAnswerMs: after.length ? after[0] - answeredAt : null };
    return { ...m9, formed: quiet && answered, ...(quiet ? {} : { why: 'the tab never went quiet for 1 s within 8 s' }), ...(answered ? {} : { why: 'the capture was not answered' }) };
  };
  const visible9 = await captureFrameOf((x) => String(x.url || '').includes('/red'), 'the visible red tab («/red»)');
  const hidden9 = greenId ? await captureFrameOf((x) => String(x.id || '') === greenId, `the hidden green tab (id ${greenId.slice(0, 8)})`) : { formed: false, why: 'the suite holds no id of the green tab' };
  const yes = (m) => (!m || !m.formed ? `NOT FORMED (${(m && m.why) || 'no reading'})` : m.frames > 0 ? 'YES' : 'NO');
  console.log(`  · ⑨ MEASURE (r7762): a capture of a VISIBLE, still tab answered by a frame: ${yes(visible9)} ${JSON.stringify(visible9)}; of a HIDDEN tab: ${yes(hidden9)} ${JSON.stringify(hidden9)} (CAPTURE_FRAME_MS ${PIC_W.CAPTURE_FRAME_MS})`);
  ok(visible9.formed === true && hidden9.formed === true,
    `⑨ THE MEASURE is read (r7762): a capture of a visible still tab answered by a frame — ${yes(visible9)}; of a hidden tab — ${yes(hidden9)}${hidden9.formed === true && hidden9.firstAfterAnswerMs != null ? `, its frame ${hidden9.firstAfterAnswerMs} ms after the capture's answer (a claim stands ${PIC_W.CAPTURE_FRAME_MS} ms)` : ''}`, JSON.stringify({ visible9, hidden9 }));
  const watchAndHold = async (V, holdMs) => {
    // r7637: the chip is WAITED FOR (the second viewer's row draws after its own hello and the replayed owners) — never a press before it stands
    const clicked = greenId ? !!(await until(() => chipOn(V, greenId), 15000, 200)) : false;
    const own = clicked && gG ? await until(async () => { const q = await view(V); if (q.mounted || q.why !== 'background-tab') return null; const px = await imgPx(V, gG.x, gG.y); return px && near(px, BLOCK, 40) ? { ...q, px } : null; }, 20000, 200) : null;
    let mounts = 0, wasOn = false, samples = 0, whys = new Set(), off = 0;
    const t0 = Date.now();
    while (own && Date.now() - t0 < holdMs) { const q = await view(V); samples++; whys.add(q.why); if (q.mounted && !wasOn) mounts++; if (!q.mounted) off++; wasOn = q.mounted; await sleep(100); }
    const pxEnd = own && gG ? await imgPx(V, gG.x, gG.y) : null;
    const seen = own ? null : { view: await view(V), toasts: await toastsOf(V) }; // r7637: a watch that never formed says what the view held
    return { clicked, own, mounts, samples, off, whys: [...whys], pxEnd, seen };
  };
  const en = await watchAndHold(P, 8000);
  await shot9(P, 'en-x9-watched-hidden-tab');
  ok(!!en.own && en.mounts === 0 && en.off === en.samples && !!en.pxEnd && near(en.pxEnd, BLOCK, 40) && gateOf(en.own.tip.includes(EN9)),
    `⑨ en — the person's chip on the GREEN tab hidden behind the agent's red one: the view draws the green tab's OWN polled picture (${JSON.stringify(en.own && en.own.px)}) with its words, and HOLDS it 8 s: ${en.mounts} X mounts in ${en.samples} samples (the incident: one every 1.1–1.4 s), still green at the end (${JSON.stringify(en.pxEnd)})`, JSON.stringify({ ...en, own: en.own && { why: en.own.why, tip: en.own.tip, chip: en.own.chip } }));
  // B-4de8 (主开发 r7688): THE SAME WATCH IN CHINESE, BESIDE — a SECOND page in zh watches the green tab WHILE the first page still
  // watches it (a person with two pages open). Each draws the tab's OWN polled picture and holds it: every capture's frame is a capture's
  // for both watches (the capture count is the TAB's). Its red is the .430 release (each watch its own count: the second page drew the
  // agent's window and said nothing — the placing row 9021bf6ef). Every wait checked and said (r7637).
  const ownNow = async (V) => { const q = await view(V); const px = gG ? await imgPx(V, gG.x, gG.y) : null; return { own: !q.mounted && q.why === 'background-tab' && !!px && near(px, BLOCK, 40), why: q.why, mounted: q.mounted, px }; };
  const holdNow = async (V, ms) => { let mounts = 0, wasOn = false, samples = 0, off = 0; const t0 = Date.now(); while (Date.now() - t0 < ms) { const q = await view(V); samples++; if (q.mounted && !wasOn) mounts++; if (!q.mounted) off++; wasOn = q.mounted; await sleep(100); } const pxEnd = gG ? await imgPx(V, gG.x, gG.y) : null; return { mounts, samples, off, pxEnd }; };
  const P2 = await viewerPage({ lang: 'zh' });
  let zh = null, x2 = null, firstBeside = null;
  if (P2.ready) {
    await P2.ev(`window.app.openBrowserLive({ sessionId: ${JSON.stringify(S1.sessionId)}, profileId: ${JSON.stringify(PID)} })`);
    await until(() => P2.l('app.wm.focusWindow(w.id); w.element.style.left = "20px"; w.element.style.top = "10px"; w.element.style.width = "1300px"; w.element.style.height = "920px"; if (w.onResize) w.onResize(); return true;'), 15000, 200);
    x2 = await until(async () => { const x = await P2.l('return L.x();'); return x && x.mounted && x.status === 'connected' ? x : null; }, 45000, 200);
    // 主开发 r14367 (the box row 3520 at 2.369.451's candidate: red, its twin 3535 green at the same tip): the FIRST page was read ONCE
    // right after the second page's hold and stood in «background-settle» — the view's own settle (src/browser-picture.js BG_SETTLE_MS),
    // which a watch enters only when the hub's record of that watch flips from «polling» to «screencast» for the same tab
    // (src/lib/browser-live-window.js watchSettleStep, r7593). THE MOVER, NAMED: the first page's watch record and its picture are
    // sampled through the second page's whole hold; a settle found after it is WAITED OUT ON ITS OWN CLOCK (at most two settles and a
    // second), never by a margin — and the first page must be back on the tab's OWN picture with the X window never mounted meanwhile.
    // A watch the hub keeps on «screencast» for a tab still hidden ends red, the flips said
    const firstLog = [], f0 = Date.now(); let sampling = true;
    const watchMode = (V) => V.l('const s = L.state(); return s.tabRow && s.tabRow.watch ? s.tabRow.watch.mode : null;');
    const firstSampler = (async () => { while (sampling) { const q = await view(P); firstLog.push({ ms: Date.now() - f0, mode: await watchMode(P), why: q.why, mounted: !!q.mounted }); await sleep(100); } })();
    zh = await watchAndHold(P2, 6000);
    sampling = false; await firstSampler;
    firstBeside = await ownNow(P);
    let settleWait = null;
    if (firstBeside && !firstBeside.own && firstBeside.why === 'background-settle') {
      const s0 = Date.now(); let back = null;
      while (!back && Date.now() - s0 < 2 * PIC.BG_SETTLE_MS + 1000) { const q = await view(P); firstLog.push({ ms: Date.now() - f0, mode: await watchMode(P), why: q.why, mounted: !!q.mounted }); const o = await ownNow(P); if (o.own) back = o; else await sleep(100); }
      settleWait = { ms: Date.now() - s0, boundMs: 2 * PIC.BG_SETTLE_MS + 1000, back: !!back };
      if (back) firstBeside = { ...back, settled: settleWait };
    }
    const flips = firstLog.filter((e, i) => i > 0 && e.mode !== firstLog[i - 1].mode).map((e) => ({ ms: e.ms, to: e.mode }));
    const firstMounts = firstLog.filter((e) => e.mounted).length;
    if (flips.length || settleWait) console.log(`  · ⑨ zh — THE FIRST PAGE's watch beside the second: ${firstLog.length} samples, its watch record's flips ${JSON.stringify(flips)} (a flip to «screencast» starts the view's settle, ${PIC.BG_SETTLE_MS} ms), whys ${JSON.stringify([...new Set(firstLog.map((e) => e.why))])}, X mounted in ${firstMounts} samples; the settle waited out: ${JSON.stringify(settleWait)}`);
    firstBeside = { ...firstBeside, firstMounts, flips };
    if (zh.own) await shot9(P2, 'zh-x9-watched-hidden-tab');
  }
  ok(!!P2.ready && !!x2 && !!zh && !!zh.own && zh.mounts === 0 && zh.off === zh.samples && !!zhRow && gateOf(zh.own.tip.includes(zhRow)) && !!firstBeside && firstBeside.own === true && firstBeside.firstMounts === 0,
    `⑨ zh — the same watch in Chinese, in a SECOND page BESIDE the first page's own watch of that tab (B-4de8): the tab's own picture held (${zh ? zh.mounts : '–'} X mounts in ${zh ? zh.samples : '–'} samples), its words the zh row («${zhRow}»); the first page meanwhile still draws its own picture of the tab (${JSON.stringify(firstBeside && firstBeside.px)})`,
    JSON.stringify({ x2: !!x2, clicked: zh && zh.clicked, mounts: zh && zh.mounts, samples: zh && zh.samples, tip: zh && zh.own && zh.own.tip, seen: zh && zh.seen, firstBeside }));
  // back on the agent's tab — the FIRST page (its chip): the X picture returns to ITS window; the second page's watch stands alone and
  // keeps the tab's picture (B-4de8: a watch that ends takes nothing the other reads)
  const redChip = await P.l("const c = [...L.el().querySelectorAll('.browser-live-tabchip')].find((x) => x.dataset.target && x.dataset.target !== " + JSON.stringify(greenId || '') + "); if (c) c.click(); return c ? c.dataset.target : null;");
  const xAgain = redChip ? await until(async () => { const q = await view(P); return q.mounted ? q : null; }, 20000, 250) : null;
  ok(!!xAgain, `⑨ following the agent's tab again (its chip ${String(redChip || '').slice(0, 8)}): the X picture is the view's again`, JSON.stringify(await view(P)));
  const zhAfter = zh && zh.own ? await holdNow(P2, 3000) : null;
  ok(!!zhAfter && zhAfter.mounts === 0 && zhAfter.off === zhAfter.samples && !!zhAfter.pxEnd && near(zhAfter.pxEnd, BLOCK, 40),
    `⑨ the first page followed the agent: the SECOND page's watch, alone now, still draws the tab's own picture (${zhAfter ? zhAfter.mounts : '–'} X mounts in ${zhAfter ? zhAfter.samples : '–'} samples, ${JSON.stringify(zhAfter && zhAfter.pxEnd)} at the end) — the first watch's end took nothing from it (B-4de8)`,
    JSON.stringify(zhAfter));
}


// ═══ ⑩ ROW B-8b15 (主开发 r7994 / r7995 / r8038): A PRESS ON A COVERED TARGET IS REFUSED BY NAME BEFORE THE DRIVER RUNS — THE REAL DRIVER ═══
// The measure's thirteen scenes (rows 2314 / 2321: the same pages), on a conversation of its own on its own named profile (the X road,
// as the measure's). Each: `snapshot -i`, then `click @ref`; what the page saw, by facts (the first report within 3 s, then until a
// click or 600 ms quiet — r7957 (a)); the hub's own journal line of the read (its state and its time, closed words). THE LAW: every
// covered scene refused BY NAME by the hub before the driver runs — the three holes the driver said «Done» over included — and
// nothing pressed; the free target and the pointer-events:none layer pressed; another site's frame holding the target not judged and
// pressed. THE COST (r7995 (6)): the read's time over the scenes, the middle and the slow end, against its bound. Then the steps
// window: a covered step beside a press that landed, en and zh (pictures).
console.log('— ⑩ B-8b15: the measured scenes on the real driver — covered ones refused by the hub before the driver runs; the rest pressed');
{
  const S10 = await createSession('x-cover');
  const n10 = await S10.vb(['new', 'xcover']); await S10.vb(['use', 'xcover']);
  // the scene's own profile's CDP (an oracle that only reads) for r8201 (1)'s measure: what the node-at-a-location call names at the
  // viewport point and at the document point of a scrolled page
  const PID10 = (/\((bp-[0-9a-f]{8})\)/.exec(String(n10.stdout || '') + String(n10.stderr || '')) || [])[1] || null;
  const hk10 = await api('GET', '/api/browser/housekeeping');
  const DIR10 = ((hk10.json && hk10.json.profiles) || []).find((r) => r.id === PID10)?.dir || null;
  const WANT = { full: 'covered', centreFree: 'pressed', centreCovered: 'covered', frame: 'covered', peNone: 'pressed', shadowOpen: 'covered', shadowClosed: 'covered', xframeCover: 'covered', xframeTarget: 'covered', pseudoCover: 'covered', oopFree: 'pressed', oopUnder: 'covered', oopCover: 'covered',
    // r8201: the scrolled pages are NOT JUDGED until measured (the driver's own outcome is recorded, never refused by the hub); a CSS-zoomed
    // page is never refused; a slotted component button pressed (inside the site's own dialog) or refused (under a cover); a target half
    // below the fold not judged (the driver's own behaviour recorded)
    scrollDown: 'not_judged', scrollDownCovered: 'not_judged', scrollFrameSame: 'not_judged', scrollFrameOop: 'not_judged', zoomed: 'pressed', slotFree: 'pressed', slotCovered: 'covered', halfFold: 'not_judged' };
  const rows10 = [];
  for (const scene of Object.keys(WANT)) {
    const row = { scene, want: WANT[scene] };
    const o = await S10.vb(['open', `${ORIGIN}/cov?n=${scene}`]);
    const loaded = await until(() => covHits.some((h) => h.n === scene && h.ev === 'load'), 15000, 100);
    const frameLoaded = !/^(oop|scrollFrame)/.test(scene) || await until(() => covHits.some((h) => h.n === scene && h.ev === 'load' && h.id === 'x:frame'), 15000, 100);
    if (!o.ok || !loaded || !frameLoaded) { row.why = `the page${frameLoaded ? '' : '\'s frame of another site'} did not load (${String(o.stderr || o.stdout || '').slice(0, 160)})`; rows10.push(row); console.log(`  · ⑩ ${scene}: NOT FORMED — ${row.why}`); continue; }
    const sn = await S10.vb(['snapshot', '-i']);
    const m = /button "Target"[^\n]*\[ref=(e\d+)\]/.exec(String(sn.stdout || ''));
    if (!m) { row.why = `no ref of the target in the snapshot (${String(sn.stdout || sn.stderr || '').replace(/\s+/g, ' ').slice(0, 200)})`; rows10.push(row); console.log(`  · ⑩ ${scene}: NOT FORMED — ${row.why}`); continue; }
    const h0 = covHits.length, j0 = journal.length;
    const c = await S10.vb(['click', '@' + m[1]]);
    const mine = () => covHits.slice(h0).filter((h) => h.n === scene && h.ev !== 'load');
    const first = await until(() => mine().length > 0, 3000, 25);
    if (first) { let last = mine().length, quietSince = Date.now(); const capAt = Date.now() + 5000; while (!mine().some((h) => h.ev === 'click') && Date.now() - quietSince < 600 && Date.now() < capAt) { await sleep(25); if (mine().length !== last) { last = mine().length; quietSince = Date.now(); } } }
    const line = (journal.slice(j0).match(/\[browser-cover\] [^\n]*/g) || []).filter((l) => / — read in \d+ ms/.test(l)).pop() || null;
    // r8527 (row 2375): a read that could not judge says first what it asked — every ask, where it went, its answer's time or NO ANSWER
    const asksLine = (journal.slice(j0).match(/\[browser-cover\] [^\n]*the read's asks — [^\n]*/g) || []).pop() || null;
    row.cli = { code: c.code === undefined ? null : c.code, refused: /\[target_covered\]/.test(String(c.stderr || '')), out: String(c.stdout || '').replace(/\s+/g, ' ').trim().slice(0, 200) };
    row.landed = first ? mine().map((h) => `${h.ev}:${h.id}`) : [];
    row.read = line ? { state: (/: (clear|covered|not_judged)/.exec(line) || [])[1] || null, ms: Number((/read in (\d+) ms/.exec(line) || [])[1]), bound: /: not_judged \(bound\)/.test(line), line: line.slice(0, 160) } : null;
    row.asks = asksLine ? asksLine.replace(/^.*the read's asks — /, '').slice(0, 2400) : null;
    const pressedT = row.landed.some((h) => /^click:(x:)?(t|xb)$/.test(h));
    row.outcome = row.cli.refused && row.landed.length === 0 ? 'refused by the hub' : pressedT ? 'pressed the target' : row.landed.length ? `landed elsewhere (${row.landed.join(' ')})` : row.cli.code !== 0 ? `the driver refused (${row.cli.out || 'exit ' + row.cli.code})` : 'nothing landed';
    row.got = WANT[scene] === 'not_judged' ? (row.read && row.read.state === 'not_judged' && !row.cli.refused ? 'not_judged' : 'judged') : row.cli.refused && row.landed.length === 0 ? 'covered' : pressedT ? 'pressed' : 'other';
    // r8201 (1): THE MEASURE on a scrolled or zoomed page — the target's centre in the viewport, the page's scroll, and what the call names at
    // the viewport point and at the document point (on the scene's own profile's CDP, read only)
    if (/^scroll|^zoomed$/.test(scene) && DIR10) {
      const Q = await agentPage(DIR10, `/cov?n=${scene}`);
      if (Q) {
        try {
          const g = await Q.ev(`(() => { const f = document.getElementById('f'); const el = f || document.getElementById('t'); if (!el) return null; const r = el.getBoundingClientRect(); const cx = f ? r.x + f.clientLeft + 160 : r.x + r.width / 2, cy = f ? r.y + f.clientTop + 125 : r.y + r.height / 2; return { vx: Math.round(cx), vy: Math.round(cy), sx: Math.round(scrollX), sy: Math.round(scrollY), dpr: devicePixelRatio, vv: window.visualViewport ? visualViewport.scale : null }; })()`);
          await Q.call('DOM.getDocument', { depth: 0 });
          const nameAt = async (x, y) => { const loc = await Q.call('DOM.getNodeForLocation', { x, y, includeUserAgentShadowDOM: true, ignorePointerEventsNone: false }); const bid = loc && loc.result ? loc.result.backendNodeId : null; const dn = bid ? await Q.call('DOM.describeNode', { backendNodeId: bid }) : null; const nd = dn && dn.result ? dn.result.node : null; const at = nd && Array.isArray(nd.attributes) ? nd.attributes : []; const id = at.indexOf('id') >= 0 ? at[at.indexOf('id') + 1] : ''; return nd ? `${String(nd.nodeName || '').toLowerCase()}${id ? '#' + id : ''}` : (loc && loc.error ? 'error: ' + String(loc.error.message || '').slice(0, 80) : null); };
          if (g) row.measure = { viewport: [g.vx, g.vy], scroll: [g.sx, g.sy], atViewportPoint: await nameAt(g.vx, g.vy), atDocumentPoint: await nameAt(g.vx + g.sx, g.vy + g.sy), dpr: g.dpr, visualScale: g.vv };
        } catch (e) { row.measure = { error: String(e && e.message).slice(0, 120) }; }
        Q.close();
      }
    }
    rows10.push(row);
    console.log(`  · ⑩ ${scene}: ${JSON.stringify(row)}`);
  }
  const NS10 = Object.keys(WANT).length;
  // r8576 (3): the two scenes whose target sits in ANOTHER SITE's frame are named by the coordinator «cannot always be judged in time»:
  // each accepts its judged verdict OR «not judged (bound)» (the press then runs: the law's own fallback); any other scene ending on its
  // bound stays a red of its own (below)
  const IN_TIME_NOT = ['oopUnder', 'scrollFrameOop'];
  const inTimeOk = (r) => r.got === r.want || (IN_TIME_NOT.includes(r.scene) && !!r.read && r.read.bound === true && r.read.state === 'not_judged' && !r.cli.refused);
  ok(gateOf(n10.ok) && rows10.length === NS10 && rows10.every(inTimeOk), `⑩ the ${NS10} scenes on the real driver: every covered one refused BY NAME by the hub before the driver ran (nothing pressed); the free target, the pointer-events:none layer, a CSS-zoomed page and a slotted component button inside the site's own dialog pressed; another site's frame holding the target pressed; the scrolled pages and a target half below the fold NOT JUDGED (r8201: until measured); another site's frame under the top dialog refused WHEN its frame replies in time (r8576) (${rows10.filter(inTimeOk).length} of ${NS10})`, rows10.filter((r) => !inTimeOk(r)));
  const meas10 = rows10.filter((r) => r.measure).map((r) => ({ scene: r.scene, outcome: r.outcome, ...r.measure }));
  console.log(`  · ⑩ r8201 (1) THE MEASURE of the node-at-a-location call on scrolled / zoomed pages: ${JSON.stringify(meas10)}`);
  console.log(`  · ⑩ r8201 (3) THE MEASURE of a target half below the fold under a bottom bar: ${JSON.stringify(rows10.filter((r) => r.scene === 'halfFold').map((r) => ({ outcome: r.outcome, landed: r.landed, cli: r.cli })))}`);
  ok(meas10.length >= 4 && meas10.every((m) => m.atViewportPoint && m.atDocumentPoint), `⑩ r8201 (1): the scrolled and zoomed scenes measured both points (${meas10.length}) — the line quotes which one names the target`, meas10);
  const holes10 = rows10.filter((r) => ['xframeTarget', 'pseudoCover', 'oopUnder'].includes(r.scene));
  ok(holes10.length === 3 && holes10.every((r) => (r.got === 'covered' && r.cli.refused && r.read && r.read.state === 'covered') || (r.scene === 'oopUnder' && inTimeOk(r))), '⑩ THE THREE HOLES the driver said «Done» over (a same-site frame\'s target under the top dialog: landed on the dialog; another site\'s: through the dialog; a body::after backdrop: on the body) are refused BY NAME, nothing pressed — the hole of another site\'s frame under the top dialog WHEN its frame replies in time (r8576: else «not judged (bound)», the press runs)', holes10);
  const oop10 = rows10.find((r) => r.scene === 'oopFree');
  ok(!!oop10 && !!oop10.read && oop10.read.state === 'not_judged' && oop10.got === 'pressed', '⑩ another site\'s frame holding the target, nothing over it: «not judged» (the top page cannot see inside), the driver runs and the press lands', oop10);
  // r8527: a read that ENDED ON ITS BOUND is said as that, apart — never the slow end of a healthy read; each with the asks it made
  const bound10 = rows10.filter((r) => r.read && r.read.bound).map((r) => r.scene);
  console.log(`  · ⑩ r8527 THE ASKS of each read that could not judge (NO ANSWER = an ask that did not come back): ${JSON.stringify(rows10.filter((r) => r.asks).map((r) => ({ scene: r.scene, read: r.read && r.read.line, asks: r.asks })))}`);
  const ms10 = rows10.filter((r) => !(r.read && r.read.bound)).map((r) => r.read && r.read.ms).filter((x) => Number.isFinite(x)).sort((a, b) => a - b);
  const mid10 = ms10.length ? ms10[Math.floor(ms10.length / 2)] : null, slow10 = ms10.length ? ms10[ms10.length - 1] : null;
  ok(ms10.length + bound10.length >= rows10.length - 1 && slow10 !== null && slow10 <= 600, `⑩ r7995 (6) THE COST: the read over the ${ms10.length} scenes it ended by a fact — the middle ${mid10} ms, the slow end ${slow10} ms, its bound 600 ms; ended ON the bound (said apart): ${bound10.length ? bound10.join(', ') : 'none'}`, { ms10, bound10 });
  // r8535 (2): a read that ends ON its bound is said apart AND is a red line of its own — unless the coordinator has named that scene
  // (r8576: the two scenes of another site's frame, IN_TIME_NOT above): each of those says which it was THIS run, with its milliseconds
  for (const sc10 of IN_TIME_NOT) {
    const r = rows10.find((x) => x.scene === sc10);
    ok(!!r && !!r.read && inTimeOk(r), `⑩ r8576 (3): ${sc10} (named «cannot always be judged in time»): ${r && r.read ? (r.read.bound ? 'NOT JUDGED (bound) — the press ran' : `judged ${r.read.state} — ${r.outcome}`) + ` in ${r.read.ms} ms this run` : 'no read'}`, r);
  }
  const boundOther10 = bound10.filter((x) => !IN_TIME_NOT.includes(x));
  if (!boundOther10.length) ok(true, '⑩ r8535 (2): no other scene ended ON its bound');
  for (const sc10 of boundOther10) ok(false, `⑩ r8535 (2): ${sc10} ended ON its bound (its read not judged in time) — a red of its own (not named «cannot always be judged in time»)`, rows10.find((r) => r.scene === sc10));
  // r8212 (a) + (b): THE MATRIX, the judge as a MEASURE — every generated scene pressed TWICE: through the hub's door, and by a CLI copy
  // with NO guard (the driver's own press; the inner button reports its own click from inside its root: the ground truth). THE LAW: the
  // hub refuses ONLY where the unguarded press does NOT land on the target. RED: any scene where it landed and the hub refused. PRINTED,
  // not red: the scenes where it did not land and the hub said «not judged» — the holes left, by name. The browser's own hit at the
  // target's centre is read too (a pierced document walk on the scene's profile: the node, or a pseudo-element's owner) for the fast twin
  {
    const CLI0 = fs.readFileSync(path.join(INST, 'data/bin/vibespace-browser'), 'utf8');
    const DOOR = "  if (coverStand && coverStand.state === 'covered') {";
    const NOGUARD = path.join(INST, 'data/bin/vibespace-browser-noguard');
    const doorOnce = CLI0.split(DOOR).length === 2;
    if (doorOnce) fs.writeFileSync(NOGUARD, anchored(CLI0, DOOR, '  if (false) {', 'the CLI with no guard (the driver\'s own press)'), { mode: 0o755 });
    const pressOnce = async (sc, ref, cli) => {
      const h0 = covHits.length, j0 = journal.length;
      const c = cli ? await S10.vb(['click', '@' + ref], 120000, cli) : await S10.vb(['click', '@' + ref]);
      const mine = () => covHits.slice(h0).filter((h) => h.n === sc.name && h.ev !== 'load');
      const first = await until(() => mine().length > 0, 3000, 25);
      if (first) { let last = mine().length, quietSince = Date.now(); const capAt = Date.now() + 5000; while (!mine().some((h) => h.ev === 'click') && Date.now() - quietSince < 600 && Date.now() < capAt) { await sleep(25); if (mine().length !== last) { last = mine().length; quietSince = Date.now(); } } }
      const line = (journal.slice(j0).match(/\[browser-cover\] [^\n]*/g) || []).pop() || '';
      return { code: c.code === undefined ? null : c.code, refused: /\[target_covered\]/.test(String(c.stderr || '')), onTarget: mine().some((h) => h.ev === 'click' && h.id === 't'), landed: mine().map((h) => `${h.ev}:${h.id}`), state: (/: (clear|covered|not_judged)(?: by \w+)?(?: \((\w+)\))?/.exec(line) || []).slice(1, 3).filter(Boolean).join(':') || null };
    };
    const hitOf = async (sc) => { // the browser's own node at the target's centre: id, a text's parent, a pseudo-element's owner
      const Q = DIR10 ? await agentPage(DIR10, `/covm?n=${sc.name}`) : null;
      if (!Q) return null;
      try {
        const d = await Q.call('DOM.getDocument', { depth: -1, pierce: true });
        const idOf = (nd) => { const a = nd && Array.isArray(nd.attributes) ? nd.attributes : []; const i = a.indexOf('id'); return i >= 0 && i % 2 === 0 ? a[i + 1] : (nd ? String(nd.nodeName || '').toLowerCase() : null); };
        const parentOf = new Map(), byB = new Map();
        const walk = (nd, parent) => { if (!nd) return; byB.set(nd.backendNodeId, nd); if (parent) parentOf.set(nd.backendNodeId, parent); for (const k of nd.children || []) walk(k, nd); for (const k of nd.shadowRoots || []) walk(k, nd); for (const k of nd.pseudoElements || []) walk(k, nd); if (nd.contentDocument) walk(nd.contentDocument, nd); };
        walk(d.result && d.result.root, null);
        const loc = await Q.call('DOM.getNodeForLocation', { x: 160, y: 125, includeUserAgentShadowDOM: true, ignorePointerEventsNone: false });
        const nd = loc && loc.result ? byB.get(loc.result.backendNodeId) : null;
        if (!nd) return { none: true };
        const par = parentOf.get(nd.backendNodeId);
        return nd.pseudoType ? { pseudo: nd.pseudoType, owner: idOf(par) } : nd.nodeType === 3 ? { text: true, parent: idOf(par) } : { id: idOf(nd) };
      } catch (e) { return { error: String(e && e.message).slice(0, 80) }; } finally { Q.close(); }
    };
    const MX = coverScenes(), mrows = [];
    for (const sc of MX) {
      const row = { scene: sc.name };
      const o = await S10.vb(['open', `${ORIGIN}/covm?n=${sc.name}`]);
      const loaded = await until(() => covHits.some((h) => h.n === sc.name && h.ev === 'load'), 15000, 100);
      const sn = loaded ? await S10.vb(['snapshot', '-i']) : null;
      const m = sn ? /button "Target"[^\n]*\[ref=(e\d+)\]/.exec(String(sn.stdout || '')) : null;
      if (!o.ok || !loaded || !m || !doorOnce) { row.why = !doorOnce ? 'the CLI copy with no guard was not formed (its door not found once)' : !m ? `no ref of the target (${String((sn && (sn.stdout || sn.stderr)) || '').replace(/\s+/g, ' ').slice(0, 160)})` : 'the page did not load'; mrows.push(row); console.log(`  · ⑩m ${sc.name}: NOT FORMED — ${row.why}`); continue; }
      row.hit = await hitOf(sc);
      row.hub = await pressOnce(sc, m[1], null);
      row.unguarded = await pressOnce(sc, m[1], NOGUARD);
      row.red = row.unguarded.onTarget && row.hub.refused;
      row.hole = !row.unguarded.onTarget && /^not_judged/.test(String(row.hub.state || ''));
      mrows.push(row);
      console.log(`  · ⑩m ${sc.name}: ${JSON.stringify(row)}`);
    }
    const formedM = mrows.filter((r) => r.hub), reds = formedM.filter((r) => r.red), holes = formedM.filter((r) => r.hole);
    console.log(`  · ⑩m THE HOLES LEFT (the unguarded press did not land, the hub said «not judged»): ${holes.map((r) => r.scene + ' ' + r.hub.state).join(', ') || 'none'}`);
    console.log(`  · ⑩m TRUTH ${JSON.stringify(formedM.map((r) => ({ name: r.scene, onTarget: r.unguarded.onTarget, hub: r.hub.state, refused: r.hub.refused, hit: r.hit })))}`);
    ok(formedM.length === MX.length && reds.length === 0, `⑩m r8212 THE LAW over the generated matrix (${formedM.length} of ${MX.length} formed): the hub refused NO press that, unguarded, landed on the target${reds.length ? ' — RED: ' + reds.map((r) => r.scene).join(', ') : ''}; ${holes.length} hole(s) left, said by name above`, { reds, notFormed: mrows.filter((r) => !r.hub) });
  }
  // THE STEPS WINDOW: a covered step beside a press that landed (the free target, pressed last above), en and zh
  const SHOTS10 = process.env.VS_UI_SHOTS_DIR || PNG0 || null;
  if (SHOTS10) fs.mkdirSync(SHOTS10, { recursive: true });
  await S10.vb(['open', `${ORIGIN}/cov?n=full`]); await until(() => covHits.filter((h) => h.n === 'full' && h.ev === 'load').length >= 2, 15000, 100);
  { const sn = await S10.vb(['snapshot', '-i']); const m = /button "Target"[^\n]*\[ref=(e\d+)\]/.exec(String(sn.stdout || '')); if (m) await S10.vb(['click', '@' + m[1]]); }
  await S10.vb(['open', `${ORIGIN}/cov?n=centreFree`]); await until(() => covHits.filter((h) => h.n === 'centreFree' && h.ev === 'load').length >= 2, 15000, 100);
  { const sn = await S10.vb(['snapshot', '-i']); const m = /button "Target"[^\n]*\[ref=(e\d+)\]/.exec(String(sn.stdout || '')); if (m) await S10.vb(['click', '@' + m[1]]); }
  for (const lang of ['en', 'zh']) {
    const V = await viewerPage({ lang });
    const LQ = (js) => V.ev(`(() => { const w = [...window.app.wm.windows.values()].find((x) => x.type === 'browser-live' && x._browserLive && x._browserLive.state().sessionId === ${JSON.stringify(S10.sessionId)}); const L = w && w._browserLive; if (!L) return null; ${js} })()`);
    await V.ev(`window.app.openBrowserLive({ sessionId: ${JSON.stringify(S10.sessionId)} })`);
    await until(() => LQ('return true;'), 15000, 200);
    await LQ(`window.app.wm.focusWindow?.(w.id); w.element.style.left = '20px'; w.element.style.top = '10px'; w.element.style.width = '1400px'; w.element.style.height = '900px'; if (w.onResize) w.onResize(); const b = L.el().querySelector('.browser-live-side-btn[data-pane="trace"]'); if (b) b.click(); return !!b;`);
    // r8201 (7): «beside a press that landed» judged on the CLICK's own row (a click step, neither covered nor failed) — never on an open or a snapshot
    const seen = await until(async () => { const r = await LQ(`const rows = [...L.el().querySelectorAll('.browser-live-trace-row')]; return { covered: rows.filter((x) => x.classList.contains('covered')).map((x) => x.textContent.slice(0, 160)), landed: rows.filter((x) => /click @e\\d+/.test(x.textContent) && !x.classList.contains('covered') && !x.classList.contains('failed')).map((x) => x.textContent.slice(0, 160)) };`); return r && r.covered.length && r.landed.length ? r : null; }, 20000, 250);
    // …and the pane beside those rows has drawn its own picture before it is taken: the browser's window painted over its whole canvas, not in one colour (what no draw has reached is
    // clear there; a twentieth at each edge is left out, for the window's round corners), or, where the view shows the page's frames, one of them decoded (主开发 r16720: a pane that stayed
    // empty beside the right rows was red nowhere)
    const pane = await until(() => LQ(`const x = L.x(), im = L.img();
      if (!x.mounted) return x.source && x.source.source !== 'x' && L.state().frames >= 1 && im.complete && im.naturalWidth > 0 ? { source: x.source.source, w: im.naturalWidth, h: im.naturalHeight } : null;
      const v = L.xView(), m = v && v.windows().find((y) => y.wid === x.wid), c = m && w.element.querySelector('.xpra-win[data-wid="' + x.wid + '"] canvas');
      if (!c || m.w < 100 || m.h < 100 || c.width < m.w || c.height < m.h) return null;
      const d = c.getContext('2d').getImageData(0, 0, m.w, m.h).data, colours = new Set();
      for (let py = Math.ceil(m.h / 20); py < m.h * 19 / 20; py += 5) for (let px = Math.ceil(m.w / 20); px < m.w * 19 / 20; px += 5) { const i = (py * m.w + px) * 4; if (d[i + 3] === 0) return null; colours.add(d[i] << 16 | d[i + 1] << 8 | d[i + 2]); }
      return colours.size > 1 ? { source: 'x', w: m.w, h: m.h, colours: colours.size } : null;`), 45000, 250);
    ok(!!pane, `⑩ the steps window (${lang}): the live pane beside the steps has drawn its picture${pane ? ` (${pane.source === 'x' ? "the browser's own window" : "the page's frames"}, ${pane.w}×${pane.h})` : ''}, before the picture of both is taken`, pane ? '' : JSON.stringify(await LQ('return { x: L.x(), frames: L.state().frames, windows: L.xView() ? L.xView().windows() : null };')));
    const box = await LQ('const r = w.element.getBoundingClientRect(); return { x: Math.max(0, Math.round(r.left)), y: Math.max(0, Math.round(r.top)), width: Math.round(r.width), height: Math.round(r.height) };');
    if (SHOTS10 && box) { const shot = await V.call('Page.captureScreenshot', { format: 'png', clip: { ...box, scale: 1 } }); if (shot.result) { const f = path.join(SHOTS10, `${lang}-b8b15-a-covered-step-beside-a-landed-press.png`); fs.writeFileSync(f, Buffer.from(shot.result.data, 'base64')); console.log(`  · ⑩ picture written: ${f} (the live view's window alone, ${box.width}×${box.height})`); } }
    const want = lang === 'zh' ? /被对话框挡住——未点击/ : /Covered by a dialog — not pressed/;
    ok(!!seen && seen.covered.some((x) => want.test(x)) && seen.landed.length >= 1, `⑩ the steps window (${lang}): the covered press is a step of its own, drawn apart and said «${lang === 'zh' ? '被对话框挡住——未点击' : 'Covered by a dialog — not pressed'}», beside a press that landed`, seen);
    try { V.close(); } catch { /* the page goes with the outer browser */ }
  }
}

WHO.say(ok);
await done();
