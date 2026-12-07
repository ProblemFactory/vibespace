#!/usr/bin/env node
// test-cache-warmth-chrome — THE PROMPT-CACHE WARMTH, DRAWN (lane cache-warmth-band, q-059 r1b — the owner's ruling on the
// design of record: «按照这个实现吧»). Headless Chrome over a COPY of this tree (src, public, server.js, data/bin; the bundle
// built by esbuild here) with `desktop.cacheWarmth` ON in its data/settings.json, a stub stream-json claude (its assistant
// record carries `message.usage` — the stamp's one writer reads it) and ≤ 14 conversations created over the hub's own ws.
// Facts reach the page two lawful ways: (a) the REAL road — a stub turn stamps the conversation and the hub's own answer
// carries `warmth[<id>]` + `serverNow`; (b) the TIER MATRIX — a CDP response rewrite of /api/sessions that moves each
// EXISTING entry's last request back (never adds a `warmth` / `serverNow` key the hub did not send; deletes an entry to make
// a window unknown). (b) proves the client, (a) the road; test-cache-warmth ④⑦ prove the hub's facts. Every measure is
// through the page (computed styles of the pseudo-elements, rects, attributes); every tick is the page's own 5 s poll.
//   ① the real road: the unrewritten answer names the conversation; its bar is fresh and the band ≈ bar × frac; the chip is up
//   ② the tier matrix: fresh / mid / late / critical / expired + a 5-min credits mid + an account move (expired) + an unknown
//      — the tier attribute, the band ∝ frac (±2 px), NO band for expired / moved / unknown, the hover words en then zh
//   ③ the blink over a critical band: ::after still blinks (blink-fade) and ::before keeps its width and colour
//   ④ a tab group: each tab its own band (∝ the TAB's width), none for the expired tab, no frame band; the label's words
//      survive a switch; a strip rebuild brings the bands back with no tick; the group tile = critical, then expired; the
//      chooser's rows each carry a ring; a split
//   ⑤ desktops: the squares' tiers (r5: expired = the ONE quiet --warmth-expired, on every expired ring, square and dot;
//      waiting = its OWN tier — lane desktop-blink-colour), three adjacent preview rings (none for an
//      all-fresh desktop), the switcher form and «+N» with warmth on at 1100 / 1280, 8 desktops ⇒ the folded button's ring;
//      a reload: the held windows and which rung of the ladder resolved each
//   ⑤b (lane desktop-blink-colour — userW inc-mw2oamb4-vain, the owner: «闪烁和颜色互不干扰») the strip's waiting blink in the
//      window's OWN colour: a red, a green and a no-state square wait; each blink paused at mid-animation, its centre pixel
//      read from a ×4 shot — red's hue = --warmth-critical's, green's = --warmth-fresh's, the no-state one yellow (dark and
//      light); the cadence (computed animation, effect timing, opacity at 8 instants, a live rAF period of ~700 ms) the same
//      for all three and before / after; RED: the base's rule planted back through the CSSOM ⇒ red and green blink yellow
//   ⑥ «+N»: «+N · k critical» with the critical dot, stable across two ticks and a focus click, at 951 / 1024 / 1100 / 1280;
//      r2 (H3): at the 90-px floor a tile shows the SAME title characters with warmth on and off (the ring rides the icon;
//      RED: the r1 DOM re-planted — the ring a flex child before the icon — counts fewer)
//   ⑥b r3 (J1): the warm «+N» chip and the strip never refit each other — 12 tiles (the tail: one EXPIRED, before it one
//      LATE, the rest fresh), the strip's room swept 1040 → 1220 px (31 widths): after a 500-ms settle a MutationObserver
//      over 1 s on the chip sees NO change of its words or its box at any width, warmth on and off; the words still name
//      the hidden set (an expired-only and a critical tail too); RED: the constant box taken away ⇒ the 60 Hz flip returns
//   ⑦ the summary chip: its counts = the rewrite's ground truth; its list ascending, expired last, unknown absent; r5: a live
//      row's words = its tier's 50 % mix toward --text, its band the raw hue, «Expired» --text-dim (dark and light); a press
//      groups by desktop; a row on another desktop switches there and raises it; a tick moves the bands, never the rows
//   ⑧ the window list: a band per row, «By time left» pressed and ascending; a press = creation order; r2 (H1): a «name —
//      /path» title never pushes the words past the row (RED: the shrink rule undone); (H2) an «Other desktops» row of a
//      group = the group's worst, built and held, and so are the group's squares
//   ⑧b r2 (H4): the switcher's «+N» room at its boundary — ≥ STRIP_MIN_TILES whole tiles with warmth on and off; the warm
//      chip's longest form (en / zh / ja) fits taskbar-fit.js OVERFLOW_CHIP_WARM_PX (RED: a chip planted wider breaks it);
//      r3: the warm chip's box there IS the constant box (OVERFLOW_CHIP_WARM_BOX_PX) and every form fits inside it
//   ⑨ the phone: session rows and switcher rows carry the band and the words; an expired row says «Expired», no band
//   ⑩ off and on, live: off ⇒ zero marks, «+N» exactly «+N», ZERO warmth mutations over two ticks, a failed poll draws
//      nothing; the window list as before; on ⇒ the marks return with no reload
//   ⑬ (lane cache-warmth-compact, amendment 1) the REAL road: a stub /compact (the real capture's order) ⇒ the hub sends a
//      REASONED unknown (`compacted`), a never-asked conversation `no-request`, a resumed one `unseen` (r2: never «no request
//      yet» on a conversation with history), a '#cache' response its provenance — nothing
//      drawn for the reasoned unknowns (no band, tier, ring or count), the bar's hover says why, en / zh / ja; the provenance
//      sentence for the stated cache; the next request after the compaction brings the band back
//   ⑪ scale and cost: passMs over 3 ticks in the heaviest state (+ the ×150 extrapolation, said as one); NO timer / rAF
//      from a warmth function over three ticks (a PLANTED control proves the census sees one)
//   ⑫ Settings → Window draws the row; the theme editor's «Cache warmth» rows (r5: seeded with the raw-hue derivations)
//   RED controls: the band hidden by a planted style ⇒ the ① / ④ probes say ABSENT; one window rewritten to expired ⇒ its
//   probe reports no band where it reported one a tick before.
// Shots: CACHE_WARMTH_SHOTS (default: the scratch root), <leg>-<theme>.png. Requires google-chrome (SKIP without).
// Run: node scripts/test-cache-warmth-chrome.mjs
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, scratch, scratchHome, ONBOARDED_SOURCE, vncEnv, endRootedProcesses, CHROME_QUIET } from './scratch.mjs';
import { armWatchdog } from './suite-watchdog.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 S1 (主开发 r9296 / r9519, lane bl-ci): THE ONE SCRUB of this suite's hub and browser starts
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 S1 follow (主开发 r9608): the starts' own temp folder
// B-1279 S1 follow (主开发 r9608, lane bl-ci): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR (the kit's private
// /tmp/vt-XXXXXX lies under no root a start names), so every hub and browser start is handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-cache-warmth-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
let pass = 0, fail = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log(`  ✓ ${n}`); } else { fail++; console.log(`  ✗ ${n}${e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 1400) : ''}`); } return !!c; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const J = JSON.stringify;

const VNC_ENV = await vncEnv(); // §57: a per-run display/port for anything the hub would start
const ROOT = scratch('cache-warmth-chrome');
const SHOTS = process.env.CACHE_WARMTH_SHOTS ? path.resolve(process.env.CACHE_WARMTH_SHOTS) : path.join(ROOT, 'shots');
const BIN = path.join(ROOT, 'bin'), CWD = path.join(ROOT, 'work');
for (const d of [BIN, SHOTS, CWD]) fs.mkdirSync(d, { recursive: true });
// the run's own words beside its shots (a green ci.mjs run keeps no output): every printed line → <SHOTS>/run.log at exit
const TRANSCRIPT = [];
{ const log0 = console.log.bind(console); console.log = (...a) => { TRANSCRIPT.push(a.join(' ')); log0(...a); }; }
process.on('exit', () => { try { fs.writeFileSync(path.join(SHOTS, 'run.log'), TRANSCRIPT.join('\n') + '\n'); } catch { } });
const chromeHome = fs.mkdtempSync(path.join(os.tmpdir(), 'cache-warmth-h-')), chromeRun = fs.mkdtempSync(path.join(os.tmpdir(), 'cache-warmth-run-'));
fs.chmodSync(chromeRun, 0o700);
const homes = [];
let chrome = null, srv = null;
const cleanup = () => {
  try { chrome && chrome.kill('SIGKILL'); } catch { }
  try { srv && srv.kill('SIGKILL'); } catch { }
  for (const r of [ROOT, chromeHome, chromeRun, ...homes]) { try { endRootedProcesses(r); } catch { } }
  for (const d of [ROOT, chromeHome, chromeRun, ...homes]) { if (d === SHOTS) continue; try { fs.rmSync(d, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); } catch { } }
};
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { cleanup(); process.exit(1); });
const PENDS = new Map();
armWatchdog({ capMs: 600e3, /* lane cache-warmth-compact: ⑬ adds ~40 s (two reloads); ci.mjs's chrome budget is 900 s */ exit: (code) => process.exit(code), pending: () => [...PENDS.values()].map((x) => `CDP ${x.method} (${((Date.now() - x.at) / 1000).toFixed(1)} s)`) });

// ── the stub CLI (test-desktop-small-chrome's, as it is): one assistant turn per user line, its record carrying
//    `message.usage` — the request stamp's writer (usage-pool-engine noteModelRequest) reads it; no old `timestamp` ──
fs.writeFileSync(path.join(BIN, 'claude'), `#!${process.execPath}
const args = process.argv.slice(2);
if (args.includes('--version')) { console.log('2.1.308 (Claude Code) stub'); process.exit(0); }
const SID = 'cwarm-' + process.pid;
const out = (o) => process.stdout.write(JSON.stringify(o) + '\\n');
out({ type: 'system', subtype: 'init', session_id: SID, model: 'claude-fable-5-1', cwd: process.cwd(), tools: ['Read'], permissionMode: 'default', claude_code_version: '2.1.308' });
let n = 0, buf = '';
process.stdin.on('data', (d) => { buf += d; let i; while ((i = buf.indexOf('\\n')) >= 0) { const line = buf.slice(0, i); buf = buf.slice(i + 1); let m = null; try { m = JSON.parse(line); } catch {} if (!m || m.type !== 'user') continue; const k = n++;
  setTimeout(() => {
    const said = JSON.stringify(m.message || m);
    if (said.includes('"/compact')) { for (const o of [{ type: 'system', subtype: 'status', status: 'compacting' }, { type: 'system', subtype: 'status', status: null, compact_result: 'success' }, { type: 'system', subtype: 'compact_boundary', compact_metadata: { trigger: 'manual', pre_tokens: 270743, post_tokens: 16740, duration_ms: 78444 } }, { type: 'user', message: { role: 'user', content: 'This session is being continued from a previous conversation that ran out of context.' } }, { type: 'user', message: { role: 'user', content: '<local-command-stdout>Compacted </local-command-stdout>' } }]) out({ ...o, session_id: SID, uuid: 'c-' + k + '-' + o.subtype }); out({ type: 'result', subtype: 'success', is_error: false, duration_ms: 300, num_turns: 0, result: '', session_id: SID }); return; } // lane cache-warmth-compact: the real capture's order
    out({ type: 'assistant', session_id: SID, uuid: 'a-' + k, message: { id: 'm' + k, type: 'message', role: 'assistant', model: 'claude-fable-5-1', content: [{ type: 'text', text: 'The weekly numbers are in: three sources agree, one is late by a day.' }], stop_reason: 'end_turn', usage: said.includes('#cache') ? { input_tokens: 10, output_tokens: 40, cache_read_input_tokens: 0, cache_creation_input_tokens: 17000, cache_creation: { ephemeral_1h_input_tokens: 17000, ephemeral_5m_input_tokens: 0 } } : { input_tokens: 10, output_tokens: 40 } } });
    out({ type: 'result', subtype: 'success', is_error: false, duration_ms: 300, num_turns: 1, result: 'done', session_id: SID, total_cost_usd: 0.001, usage: { input_tokens: 10, output_tokens: 40 } });
  }, 150); } });
process.stdin.on('end', () => process.exit(0));
`, { mode: 0o755 });

// ── THE TREE: a plain copy of this checkout (no git), its bundle built here; the switch ON before boot ──
const wt = path.join(ROOT, 'tree');
for (const f of ['src', 'public', 'server.js', 'package.json', 'data/bin']) fs.cpSync(path.join(repo, f), path.join(wt, f), { recursive: true });
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
fs.writeFileSync(path.join(wt, 'src/lib/build-version.js'), `export const BUILD_VERSION = ${J(require(path.join(repo, 'package.json')).version)};\n`);
execSync('npx esbuild src/client.js --bundle --outfile=public/bundle.js --format=iife --platform=browser --target=es2020 --loader:.css=css', { cwd: wt, stdio: 'ignore' });
fs.writeFileSync(path.join(wt, 'data/settings.json'), J({ 'desktop.cacheWarmth': true }));

const [PORT, CDP_PORT] = await freePorts(2);
const home = scratchHome('cache-warmth-home', fs); homes.push(home);
srv = spawn(process.execPath, ['server.js'], { cwd: wt, stdio: 'ignore',
  env: { ...driverEnv(process.env), TMPDIR: SCRUB_TMP, ...VNC_ENV, PORT: String(PORT), HOME: home, PATH: `${BIN}:${path.join(wt, 'data/bin')}:${process.env.PATH}`, CLAUDE_CMD: path.join(BIN, 'claude'), VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', NO_AUTO_UPDATE: '1' } });
const origin = `http://127.0.0.1:${PORT}`;
let up = false;
for (let i = 0; i < 200 && !up; i++) { try { await fetch(`${origin}/api/home`); up = true; } catch { await sleep(250); } }
check('the tree\'s hub answers', verdictOf(up));
if (!up) process.exit(1);

// ── THE CONVERSATIONS: created over the hub's own ws, each one stub turn (the stamp) ──
const NAMES = ['研究', '运维', 'ops bot', '数据清洗'];
const N = 14;
const nameOf = (k) => `${NAMES[k % 4]} ${k + 1}`;
const WebSocket = require('ws');
const SIDS = await (async () => {
  const ws = new WebSocket(`ws://127.0.0.1:${PORT}/ws`); const frames = [];
  await new Promise((r) => ws.on('open', r)); ws.on('message', (d) => { try { frames.push(JSON.parse(String(d))); } catch { } });
  const ids = [];
  for (let k = 0; k < N; k++) {
    ws.send(J({ type: 'create', backend: 'claude', mode: 'chat', cwd: CWD, reqId: 'cw' + k, sessionName: nameOf(k) }));
    let sid = null; for (let i = 0; i < 100 && !sid; i++) { const f = frames.find((m) => m?.type === 'created' && m.reqId === 'cw' + k); if (f) sid = f.sessionId; else await sleep(100); }
    if (sid) { ids.push(sid); await sleep(300); ws.send(J({ type: 'chat-input', sessionId: sid, text: 'Pull this week\'s numbers together' })); await sleep(400); }
  }
  await sleep(1500); ws.close(); return ids;
})();
check(`${N} stub conversations created over the hub's ws, each with one turn`, SIDS.length === N, SIDS.length);
if (SIDS.length < N) process.exit(1);

// ── CHROME + CDP: the /api/sessions answer passes through the Fetch domain (the rewrite of (b) — off until a leg plans) ──
chrome = spawn(CHROME, [...CHROME_QUIET, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars',
  '--password-store=basic', '--disable-background-timer-throttling', `--user-data-dir=${path.join(ROOT, 'chrome')}`, 'about:blank'],
{ stdio: 'ignore', env: { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: chromeHome, XDG_RUNTIME_DIR: chromeRun, DISPLAY: '' } });
let target = null;
for (let i = 0; i < 120 && !target; i++) { try { target = (await (await fetch(`http://127.0.0.1:${CDP_PORT}/json`)).json()).find((x) => x.type === 'page'); } catch { } if (!target) await sleep(250); }
if (!target) { console.log('✗ chrome never exposed a CDP page target'); process.exit(1); }
const sock = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
await new Promise((r) => sock.on('open', r));
let seq = 0; const pend = new Map(); const pageErrors = [];
const cdp = (method, params = {}) => new Promise((res, rej) => {
  const id = ++seq; PENDS.set(id, { method, at: Date.now() }); pend.set(id, (m) => (m.error ? rej(new Error(method + ': ' + m.error.message)) : res(m.result)));
  sock.send(J({ id, method, params }));
});
/** THE REWRITE (b): PLAN = { <webui id>: { agoMs, ttl, lost, del } } over the hub's EXISTING entries; each plan is anchored on the
 *  first answer after it was set (so time then runs as it does: a later tick is later); `failNext` fails that many polls */
const RW = { plan: {}, anchor: null, failNext: 0, lastRaw: null, polls: 0, keysAdded: 0 };
const setPlan = (plan) => { RW.plan = plan; RW.anchor = null; };
const onPaused = async (p) => {
  const { requestId, request } = p;
  let u = null; try { u = new URL(request.url); } catch { }
  if (!u || u.pathname !== '/api/sessions') { cdp('Fetch.continueRequest', { requestId }).catch(() => { }); return; }
  RW.polls++;
  if (RW.failNext > 0) { RW.failNext--; cdp('Fetch.failRequest', { requestId, errorReason: 'Failed' }).catch(() => { }); return; }
  let body = null;
  try { const r = await cdp('Fetch.getResponseBody', { requestId }); body = r.base64Encoded ? Buffer.from(r.body, 'base64').toString('utf8') : r.body; } catch { cdp('Fetch.continueRequest', { requestId }).catch(() => { }); return; }
  let data = null; try { data = JSON.parse(body); } catch { }
  if (data && data.warmth && typeof data.warmth === 'object' && data.serverNow > 0) {
    RW.lastRaw = { warmth: JSON.parse(J(data.warmth)), serverNow: data.serverNow, keys: Object.keys(data) };
    const ids = Object.keys(RW.plan);
    if (ids.length) {
      if (RW.anchor == null) RW.anchor = data.serverNow;
      for (const id of ids) {
        if (!(id in data.warmth)) continue; // never ADD an entry the hub did not send
        const pl = RW.plan[id];
        if (pl.del) { delete data.warmth[id]; continue; }
        const last = RW.anchor - pl.agoMs;
        data.warmth[id] = { lastRequestAt: last, cacheTtlSec: pl.ttl || 3600, lost: !!pl.lost, inFlight: false, turnStartedAt: null }; // r3's fields
      }
      body = J(data);
    }
  }
  const headers = (p.responseHeaders || []).filter((h) => !/^(content-length|content-encoding|etag)$/i.test(h.name));
  cdp('Fetch.fulfillRequest', { requestId, responseCode: p.responseStatusCode || 200, responseHeaders: headers, body: Buffer.from(body).toString('base64') }).catch(() => { });
};
sock.on('message', (d) => {
  const m = JSON.parse(d);
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); PENDS.delete(m.id); }
  if (m.method === 'Fetch.requestPaused') onPaused(m.params);
  if (m.method === 'Runtime.exceptionThrown') pageErrors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || 'unknown');
});
const evalJs = async (expr) => {
  const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true, userGesture: true });
  if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
  return r.result.value;
};
const waitFor = async (expr, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await evalJs(expr)) return true; } catch { } await sleep(150); } try { return !!(await evalJs(expr)); } catch { return false; } };
const click = async (sel) => { const at = await evalJs(`(() => { const e = document.querySelector(${J(sel)}); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`); if (!at) return false; for (const type of ['mousePressed', 'mouseReleased']) await cdp('Input.dispatchMouseEvent', { type, x: at.x, y: at.y, button: 'left', clickCount: 1 }); await sleep(250); return true; };
const SHOT_LIST = [];
const shot = async (name, clip) => { try { const { data } = await cdp('Page.captureScreenshot', { format: 'png', ...(clip ? { clip: { ...clip, scale: 1 } } : {}) }); const f = path.join(SHOTS, `${name}.png`); fs.writeFileSync(f, Buffer.from(data, 'base64')); SHOT_LIST.push(f); console.log(`  (shot: ${f})`); } catch (e) { console.log(`  (shot ${name} failed: ${e.message})`); } };
const theme = (name) => evalJs(`(app.themeManager.apply(${J(name)}), document.documentElement.getAttribute('data-theme'))`);
const bothThemes = async (name, clip) => { await theme('dark'); await sleep(120); await shot(`${name}-dark`, clip); await theme('light'); await sleep(120); await shot(`${name}-light`, clip); await theme('dark'); };
/** one leg: a throw is a NAMED ✗ with where it threw, and the walk goes on */
const step = async (name, fn) => { console.log(`— ${name}`); try { await fn(); } catch (e) { check(`${name}: the leg ran to its end`, false, String((e && e.stack) || e).split('\n').slice(0, 4).join(' | ')); } };
/** the next real poll tick that brought an answer (the page's own 5 s chain; never shortened) */
const nextTick = async (n = 1) => { const want = RW.polls + n; const t0 = Date.now(); while (RW.polls < want && Date.now() - t0 < 6500 * n) await sleep(100); await sleep(250); return RW.polls >= want; };

// THE TIMER CENSUS (⑪): every setTimeout / setInterval / requestAnimationFrame whose stack names a warmth-chrome.js FUNCTION
// (never the file: the bundle has no sourcemap, every frame reads bundle.js:L:C) — counted only while `on`
const WARMTH_FN = String.raw`\bat (?:\S+\.)?(noteWarmthAnswer\w*|paintAll\d*|paintFrame\d*|paintTab\d*|paintTile\d*|paintPreviews\d*|paintOverflowChip\d*|paintSummary\d*|placeWarmthChip\d*|paintListRow\d*|paintSessionCard\d*|paintSwitcherRow\d*|paintRowPair\d*|warmthRows\d*|seatChip\d*) \(`;
const CENSUS = `(() => { Error.stackTraceLimit = 50; const RE = new RegExp(${J(WARMTH_FN)}); window.__wc = { on: false, hits: [] };
  for (const n of ['setTimeout', 'setInterval', 'requestAnimationFrame']) { const o = window[n]; window[n] = function (...a) { if (window.__wc.on) { const s = String(new Error().stack || ''); const l = s.split('\\n').find((x) => RE.test(x)); if (l) window.__wc.hits.push(n + ' ' + l.trim()); } return o.apply(this, a); }; } })();`;

await cdp('Runtime.enable'); await cdp('Page.enable');
await cdp('Fetch.enable', { patterns: [{ urlPattern: '*/api/sessions*', requestStage: 'Response' }] });
await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); // §47: a returning user — no first-run wizard
await cdp('Page.addScriptToEvaluateOnNewDocument', { source: "try { localStorage.setItem('vibespace.lang', 'en'); localStorage.setItem('vibespace.uiScale', '100'); localStorage.setItem('theme', 'dark'); } catch {}" });
await cdp('Page.addScriptToEvaluateOnNewDocument', { source: CENSUS });
const device = async (w, h, phone = false) => {
  await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: phone ? 2 : 1, mobile: phone });
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: phone, maxTouchPoints: phone ? 5 : 1 });
};
const load = async (w, h, phone = false) => {
  await device(w, h, phone);
  await cdp('Page.navigate', { url: origin + '/' });
  await evalJs('new Promise((res, rej) => { const t0 = Date.now(); (function w() { if (window.app && app.ready) return res(app.ready.then(() => true)); if (Date.now() - t0 > 40000) return rej(new Error("no app after 40s")); setTimeout(w, 200); })(); })');
  await waitFor(`!document.getElementById('loading-screen')`, 30000);
  await sleep(900);
};
await load(1280, 800);
check('the page booted (desktop class, 1280 × 800)', verdictOf(await evalJs('!!window.app && !app.isMobile')));

// ── the windows: one per conversation, found by its webui id ──
const winOf = (k) => `[...app.wm.windows.values()].find((w) => app.sessions.get(w.id)?.sessionId === ${J(SIDS[k])})`;
const attach = async (ks) => {
  for (const k of ks) {
    const has = await evalJs(`!!${winOf(k)}`);
    if (!has) await evalJs(`(app.attachSession(${J(SIDS[k])}, ${J(nameOf(k))}, ${J(CWD)}, { mode: 'chat', backend: 'claude' }), 1)`);
  }
  await waitFor(`${J(ks)}.every((k) => !![...app.wm.windows.values()].find((w) => app.sessions.get(w.id)?.sessionId === ${J(SIDS)}[k]))`, 20000);
  await sleep(400);
};
const WID = async (k) => evalJs(`${winOf(k)}?.id || null`);
/** THE PROBE of one window's frame band (through the page's computed ::before) */
const BAR = (k) => `(() => { const w = ${winOf(k)}; if (!w) return null; const bar = w.titleBar, cs = getComputedStyle(bar, '::before'), af = getComputedStyle(bar, '::after');
  const width = cs.content === 'none' || cs.display === 'none' ? 0 : (parseFloat(cs.width) || 0);
  return { id: w.id, tier: bar.getAttribute('data-warmth-tier'), frac: parseFloat(bar.style.getPropertyValue('--warmth-frac')), width, barW: bar.clientWidth, bg: cs.backgroundColor, content: cs.content,
    band: width > 0.5, title: bar.getAttribute('title'), tip: bar.hasAttribute('data-warmth-tip'), blink: af.animationName, waiting: w.element.classList.contains('window-waiting') }; })()`;
const near = (a, b, tol = 2) => Math.abs(a - b) <= tol;
/** r5: a computed colour as [r, g, b, a] in 0–255 (Chrome writes a color-mix result as «color(srgb r g b / a)», a plain one rgb()) */
const inkOf = (s) => { const n = (String(s || '').match(/-?\d*\.?\d+(?:e-?\d+)?/g) || []).map(Number); const k = /^color\(srgb/.test(String(s)) ? 255 : 1; return n.length >= 3 ? [n[0] * k, n[1] * k, n[2] * k, n.length > 3 ? n[3] : 1] : []; };
const sameInk = (a, b) => { const x = inkOf(a), y = inkOf(b); return x.length === 4 && y.length === 4 && x.every((v, i) => Math.abs(v - y[i]) <= (i === 3 ? 0.02 : 1.5)); };
const EXP_INK = `(() => { const pr = document.createElement('div'); pr.style.cssText = 'position:absolute;background:var(--warmth-expired);color:var(--text-dim)'; document.body.appendChild(pr); const cs = getComputedStyle(pr), v = { exp: cs.backgroundColor, dim: cs.color }; pr.remove(); return v; })()`;

// the tier matrix (TTL 1 h unless said): the plan for k → its expected tier
const M = (min) => min * 60e3;
const MATRIX = { 0: { agoMs: M(5) }, 1: { agoMs: M(25) }, 2: { agoMs: M(45) }, 3: { agoMs: M(55) }, 4: { agoMs: M(65) }, 5: { agoMs: 120e3, ttl: 300 }, 6: { agoMs: M(2), lost: true }, 7: { del: true } };
const WANT = { 0: 'fresh', 1: 'mid', 2: 'late', 3: 'critical', 4: 'expired', 5: 'mid', 6: 'expired', 7: 'unknown' };
const planOf = (byK) => Object.fromEntries(Object.entries(byK).map(([k, v]) => [SIDS[k], v]));
const fracOf = (pl) => { const ttl = (pl.ttl || 3600) * 1000; return pl.lost ? 0 : Math.max(0, (ttl - pl.agoMs) / ttl); };
let PLAN_K = {};
const plan = (byK) => { PLAN_K = byK; setPlan(planOf(byK)); };

await step('① the real road (no rewrite): a stub turn stamps the conversation; the hub\'s own answer carries it', async () => {
  await attach([0]);
  await nextTick(1);
  const raw = RW.lastRaw;
  check('the UNREWRITTEN answer carries `warmth[<the conversation>]` and `serverNow` (TTL 3600: a scratch hub, no account ⇒ the subscription TTL)',
    !!raw && raw.serverNow > 0 && !!raw.warmth[SIDS[0]] && raw.warmth[SIDS[0]].cacheTtlSec === 3600 && raw.warmth[SIDS[0]].lastRequestAt > 0, raw && { serverNow: raw.serverNow, entry: raw.warmth[SIDS[0]], n: Object.keys(raw.warmth).length });
  check('…every one of the 14 stamped conversations is in it (each ran one stub turn)', !!raw && verdictOf(SIDS.every((s) => !!raw.warmth[s])), raw && SIDS.filter((s) => !raw.warmth[s]));
  const b = await evalJs(BAR(0));
  check('its title bar is FRESH and the band ≈ the bar\'s width × frac (±2 px)', gateOf(b) && b.tier === 'fresh' && gateOf(b.band) && gateOf(near(b.width, b.barW * b.frac)) && b.frac > 0.9, b);
  check('…the bar\'s hover words are warmthTitle\'s («Cache: about N min left · last request HH:MM»)', gateOf(b) && gateOf(/^Cache: about \d+ min left · last request \d\d:\d\d$/.test(b.title || '')) && verdictOf(b.tip), b && b.title);
  check('the summary chip beside For-you is up', verdictOf(await evalJs(`!!document.getElementById('taskbar-warmth')`)));
});

await step('② the tier matrix (the CDP rewrite of EXISTING entries)', async () => {
  await attach([0, 1, 2, 3, 4, 5, 6, 7]);
  await evalJs(`app.wm.applyLayout('grid-2-4')`); await sleep(500);
  plan(MATRIX);
  await nextTick(2);
  const bars = {};
  for (const k of Object.keys(WANT)) bars[k] = await evalJs(BAR(+k));
  for (const [k, want] of Object.entries(WANT)) {
    const b = bars[k], live = ['fresh', 'mid', 'late', 'critical'].includes(want), pl = MATRIX[k];
    if (live) check(`${nameOf(+k)} (${pl.ttl === 300 ? '5-min credits, 3 min left' : `${pl.agoMs / 60e3} min ago`}): tier ${want}; the band ≈ bar × frac (±2 px), frac ≈ the plan's`,
      gateOf(b) && b.tier === want && gateOf(b.band) && gateOf(near(b.width, b.barW * b.frac)) && b.frac <= fracOf(pl) + 0.01 && b.frac >= fracOf(pl) - (pl.ttl === 300 ? 0.08 : 0.01), { b, planFrac: fracOf(pl) });
    else check(`${nameOf(+k)} (${want === 'unknown' ? 'entry deleted ⇒ unknown' : pl.lost ? 'an account move after the last request' : '65 min ago'}): NO band, no tier attribute`, gateOf(b) && !b.band && !b.tier, b);
  }
  check('hover words (en): live «Cache: about N min left · last request HH:MM» (critical 55 min ago ⇒ «about 5 min»), expired «Cache expired · last request HH:MM», the move its own sentence, unknown none',
    gateOf(/^Cache: about 5 min left · last request \d\d:\d\d$/.test(bars[3].title || '')) && gateOf(/^Cache: about 35 min left/.test(bars[1].title || '')) && gateOf(/^Cache expired · last request \d\d:\d\d$/.test(bars[4].title || '')) && gateOf(bars[4].tip)
    && gateOf(/^Cache expired — the conversation moved to another account · last request \d\d:\d\d$/.test(bars[6].title || '')) && !bars[7].title && !bars[7].tip, [3, 1, 4, 6, 7].map((k) => bars[k].title));
  // the taskbar ring's arc: stroke-dasharray: calc(var(--warmth-frac) * 100) 100 over pathLength 100 (UNVERIFIED in the brief — measured here)
  const rings = await evalJs(`[1, 2, 4].map((k) => { const w = [...app.wm.windows.values()].find((x) => app.sessions.get(x.id)?.sessionId === ${J(SIDS)}[k]); const r = document.querySelector('#taskbar-items .taskbar-item[data-win-id="' + w.id + '"] > .taskbar-icon > .warmth-ring'); const c = r && r.querySelector('circle');
    return r ? { tier: r.getAttribute('data-warmth-tier'), frac: parseFloat(r.style.getPropertyValue('--warmth-frac')), dash: getComputedStyle(c).strokeDasharray, stroke: getComputedStyle(c).stroke } : null; })`);
  const dash0 = (x) => parseFloat((String(x && x.dash).match(/-?\d+(?:\.\d+)?/) || [NaN])[0]); // Chrome serialises it «calc(58.2px), 100px»
  check('the tile rings: Chrome honours calc() in stroke-dasharray — the arc = frac × 100 of the circle (mid / late partial), the expired tile a FULL ring in --warmth-expired',
    rings[0]?.tier === 'mid' && gateOf(near(dash0(rings[0]), rings[0].frac * 100, 1)) && rings[1]?.tier === 'late' && gateOf(near(dash0(rings[1]), rings[1].frac * 100, 1)) && rings[1].frac < 0.3 && rings[2]?.tier === 'expired' && verdictOf(near(dash0(rings[2]), 100, 1)), rings);
  const ink2 = await evalJs(EXP_INK);
  check('r5: the expired tile\'s full ring IS the one quiet value — --warmth-expired (the dim text\'s hue at 45 %), a hairline, never the invisible border',
    rings[2]?.tier === 'expired' && gateOf(sameInk(rings[2].stroke, ink2.exp)) && inkOf(ink2.exp)[3] < 0.6 && verdictOf(sameInk(inkOf(ink2.exp).slice(0, 3).concat(1).join(' '), inkOf(ink2.dim).join(' '))), { ring: rings[2], ink2 });
  await bothThemes('A-desktop-10-matrix');
  // zh: the dictionary is chosen once at module load ⇒ the language set before a reload
  const { identifier } = await cdp('Page.addScriptToEvaluateOnNewDocument', { source: "try { localStorage.setItem('vibespace.lang', 'zh'); } catch {}" });
  await load(1280, 800); await attach([0, 1, 2, 3, 4, 5, 6, 7]); await evalJs(`app.wm.applyLayout('grid-2-4')`); await nextTick(1);
  const z = {}; for (const k of [3, 4, 6, 7]) z[k] = await evalJs(BAR(k));
  check('hover words (zh, after a reload in zh): «缓存还剩约 5 分钟 · 上次请求 HH:MM», «缓存已过期 · 上次请求 HH:MM», «缓存已过期 — 对话已换到另一个账号 · 上次请求 HH:MM», unknown none',
    gateOf(/^缓存还剩约 [45] 分钟 · 上次请求 \d\d:\d\d$/.test(z[3].title || '')) && gateOf(/^缓存已过期 · 上次请求 \d\d:\d\d$/.test(z[4].title || '')) && gateOf(/^缓存已过期 — 对话已换到另一个账号 · 上次请求 \d\d:\d\d$/.test(z[6].title || '')) && !z[7].title, [3, 4, 6, 7].map((k) => z[k].title));
  await shot('A-desktop-10-matrix-zh-dark');
  await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier });
  await load(1280, 800); await attach([0, 1, 2, 3, 4, 5, 6, 7]); await evalJs(`app.wm.applyLayout('grid-2-4')`); await nextTick(1);
  check('…back in en after the next reload', verdictOf(/^Cache: about/.test((await evalJs(BAR(3)))?.title || '')));
});

await step('③ the blink over a critical band (the blink is untouched)', async () => {
  const before = await evalJs(BAR(3));
  await evalJs(`${winOf(3)}.element.classList.add('window-waiting'), 1`); await sleep(300);
  const b = await evalJs(BAR(3));
  check('a critical window that also waits: ::after still runs the blink (blink-fade) AND ::before keeps its width and colour',
    gateOf(b) && b.blink === 'blink-fade' && gateOf(b.band) && gateOf(near(b.width, before.width, 1)) && b.bg === before.bg && b.tier === 'critical', { before: before && [before.width, before.bg], after: b && [b.width, b.bg, b.blink] });
  const r = await evalJs(`(() => { const r = ${winOf(3)}.titleBar.getBoundingClientRect(); return { x: Math.max(0, r.left - 8), y: Math.max(0, r.top - 8), width: r.width + 16, height: r.height + 16 }; })()`);
  await bothThemes('A-desktop-10-blink-critical-closeup', r);
  await evalJs(`${winOf(3)}.element.classList.remove('window-waiting'), 1`);
});

// ⑤b (lane desktop-blink-colour — userW inc-mw2oamb4-vain: «a window that turned red blinks yellow»; the owner's ruling
// «闪烁和颜色互不干扰»): the strip's waiting blink in the window's OWN colour. A red (critical) square, a green (fresh) one and
// one with no state colour (an unknown) wait at once; each blink is PAUSED at mid-animation (0.35 s into the reversed 0.7 s =
// keyframe 50 %, opacity 1) and its centre pixel read from a ×4 shot of the strip: its hue = its own tier's (± 20°), the
// unknown's = yellow's. The cadence read back — the computed animation, the effect's timing, the opacity at eight instants,
// a live rAF trace's period — equal for all three and equal under the base's rule. BEFORE = the base's rule planted back
// through the CSSOM (`:not(.desktop-preview-win-waiting)`): red and green blink yellow there (the RED control, by name).
// Shots: A-desktop-15-blink-{after,before}-{dark,light}.png.
const PNG_PX = (buf) => {
  let o = 8, w = 0, h = 0, bd = 0, ct = 0; const idat = [];
  while (o + 8 <= buf.length) { const n = buf.readUInt32BE(o), ty = buf.toString('latin1', o + 4, o + 8), d = buf.subarray(o + 8, o + 8 + n); if (ty === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); bd = d[8]; ct = d[9]; } else if (ty === 'IDAT') idat.push(d); else if (ty === 'IEND') break; o += 12 + n; }
  const bpp = ct === 6 ? 4 : ct === 2 ? 3 : 0; if (bd !== 8 || !bpp) return null;
  const raw = require('node:zlib').inflateSync(Buffer.concat(idat)), stride = w * bpp, px = Buffer.alloc(h * stride); let prev = Buffer.alloc(stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)), cur = px.subarray(y * stride, (y + 1) * stride);
    for (let x = 0; x < stride; x++) { const a = x >= bpp ? cur[x - bpp] : 0, b = prev[x], c = x >= bpp ? prev[x - bpp] : 0; let v = line[x];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1; else if (f === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      cur[x] = v & 255; }
    prev = cur;
  }
  return { w, h, at: (x, y) => { let r = 0, g = 0, b = 0, n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = Math.round(x) + dx, Y = Math.round(y) + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const i = (Y * w + X) * bpp; r += px[i]; g += px[i + 1]; b += px[i + 2]; n++; } return n ? [r / n, g / n, b / n] : null; } };
};
const hueOf = (c) => { if (!c) return null; const [r, g, b] = c.map((v) => v / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (d < 0.08) return null; const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return ((h * 60) + 360) % 360; };
const hueGap = (a, b) => (a == null || b == null ? 999 : Math.min(Math.abs(a - b) % 360, 360 - (Math.abs(a - b) % 360)));
const FIX_SEL = '.desktop-preview-win[data-warmth-tier]:not(.desktop-preview-find-flash)';
const BASE_SEL = '.desktop-preview-win[data-warmth-tier]:not(.desktop-preview-win-waiting):not(.desktop-preview-find-flash)';
/** the tier rule's selector swapped in the page's own sheet (the BEFORE state = the base's rule) → the count swapped */
const swapRule = (from, to) => evalJs(`(() => { let n = 0; for (const sh of document.styleSheets) { let rs; try { rs = sh.cssRules; } catch { continue; } for (const r of rs) if (r.selectorText === ${J(from)}) { r.selectorText = ${J(to)}; n++; } } return n; })()`);
const TIMES = [0, 87.5, 175, 262.5, 350, 437.5, 525, 612.5];
/** each square: its classes, tier, fill and computed animation; the blink's effect timing; the opacity at TIMES; left PAUSED at 350 ms */
const BLINKS = (ids) => `(() => { const out = {}; for (const id of ${J(ids)}) {
  const q = document.querySelector('#desktop-previews .desktop-preview-win[data-win-id="' + id + '"]'); if (!q) { out[id] = null; continue; }
  const cs = getComputedStyle(q), an = q.getAnimations().find((a) => a.animationName === 'blink-fade') || null, t = an && an.effect.getTiming();
  const op = []; if (an) { an.pause(); for (const at of ${J(TIMES)}) { an.currentTime = at; op.push(Math.round(parseFloat(getComputedStyle(q).opacity) * 1000) / 1000); } an.currentTime = 350; }
  const r = q.getBoundingClientRect();
  out[id] = { cls: q.className, tier: q.getAttribute('data-warmth-tier'), bg: cs.backgroundColor, anim: [cs.animationName, cs.animationDuration, cs.animationTimingFunction, cs.animationIterationCount, cs.animationDirection].join(' '),
    timing: t ? [t.duration, String(t.iterations), t.direction].join(' ') : null, op, x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; } return out; })()`;
/** a live trace (the blinks running, rAF for ms): each square's opacity minima → the period between them */
const TRACE = (ids, ms) => `new Promise((res) => { const qs = ${J(ids)}.map((id) => document.querySelector('#desktop-previews .desktop-preview-win[data-win-id="' + id + '"]'));
  for (const q of qs) for (const a of (q ? q.getAnimations() : [])) a.play();
  const rec = qs.map(() => []), t0 = performance.now();
  (function f() { const t = performance.now() - t0; qs.forEach((q, i) => q && rec[i].push([t, parseFloat(getComputedStyle(q).opacity)])); if (t < ${ms}) requestAnimationFrame(f); else res(rec.map((r) => {
    const lows = []; for (let i = 1; i < r.length - 1; i++) if (r[i][1] <= r[i - 1][1] && r[i][1] < r[i + 1][1] && r[i][1] < 0.15) lows.push(Math.round(r[i][0]));
    const gaps = lows.slice(1).map((x, i) => x - lows[i]); return { frames: r.length, lows, gaps }; })); })(); })`;
const INKS = `(() => { const pr = document.createElement('div'); document.body.appendChild(pr); const ink = (v) => { pr.style.background = v; return getComputedStyle(pr).backgroundColor; };
  const v = { red: ink('var(--warmth-critical)'), green: ink('var(--warmth-fresh)'), yellow: ink('var(--yellow)') }; pr.remove(); return v; })()`;

await step('⑤b the strip\'s waiting blink in the window\'s OWN colour — red blinks red, green blinks green, no state colour yellow; the blink unchanged', async () => {
  const ids = { red: await WID(3), green: await WID(0), none: await WID(7) };
  const all = [ids.red, ids.green, ids.none];
  await evalJs(`(() => { for (const w of [${winOf(3)}, ${winOf(0)}, ${winOf(7)}]) w.element.classList.add('window-waiting'); app.desktopManager._renderSwitcher(); return 1; })()`);
  await sleep(400);
  const clip = await evalJs(`(() => { const r = document.getElementById('desktop-previews').getBoundingClientRect(); return { x: Math.max(0, Math.floor(r.left) - 4), y: Math.max(0, Math.floor(r.top) - 4), width: Math.ceil(r.width) + 8, height: Math.ceil(r.height) + 8 }; })()`);
  const SCALE = 4;
  const shotPx = async (name) => { const { data } = await cdp('Page.captureScreenshot', { format: 'png', clip: { ...clip, scale: SCALE } }); const buf = Buffer.from(data, 'base64'); const f = path.join(SHOTS, `${name}.png`); fs.writeFileSync(f, buf); SHOT_LIST.push(f); console.log(`  (shot: ${f})`); return PNG_PX(buf); };
  const read = async (label) => {
    const b = await evalJs(BLINKS(all)); await sleep(80);
    const img = await shotPx(label), inks = await evalJs(INKS);
    const px = Object.fromEntries(Object.entries(ids).map(([k, id]) => { const s = b[id]; const c = s && img ? img.at((s.x - clip.x) * SCALE, (s.y - clip.y) * SCALE) : null; return [k, { tier: s && s.tier, waiting: !!s && /desktop-preview-win-waiting/.test(s.cls), bg: s && s.bg, rgb: c && c.map(Math.round), hue: hueOf(c) }]; }));
    const hues = { red: hueOf(inkOf(inks.red)), green: hueOf(inkOf(inks.green)), yellow: hueOf(inkOf(inks.yellow)) };
    return { b, px, hues, inks };
  };
  const at = {};
  for (const th of ['dark', 'light']) {
    await theme(th); await sleep(200);
    at[th] = await read(`A-desktop-15-blink-after-${th}`);
    const { px, hues } = at[th];
    console.log(`    after (${th}): ` + J({ px, hues }));
    check(`THE LAW (${th}): the waiting RED square's blink, read at mid-animation from the shot, is red (hue within 20° of --warmth-critical's) — not yellow`,
      gateOf(px.red.waiting) && px.red.tier === 'critical' && hueGap(px.red.hue, hues.red) <= 20 && hueGap(px.red.hue, hues.yellow) > 20, { red: px.red, hues });
    check(`…the waiting GREEN square blinks green (${th})`, gateOf(px.green.waiting) && px.green.tier === 'fresh' && hueGap(px.green.hue, hues.green) <= 20, { green: px.green, hues });
    check(`…a waiting square with NO state colour (an unknown) still blinks yellow (${th})`, gateOf(px.none.waiting) && !px.none.tier && hueGap(px.none.hue, hues.yellow) <= 20, { none: px.none, hues });
  }
  await theme('dark'); await sleep(150);
  const A = at.dark.b;
  const CAD = 'blink-fade 0.7s ease-in-out infinite reverse', TIM = '700 Infinity reverse'; // (a CSS animation's ease lives on its keyframes — the computed timing function is in CAD)
  check(`THE BLINK UNCHANGED: all three squares compute «${CAD}», their effect «${TIM}», and the SAME opacity at ${TIMES.length} instants (keyframe 50 % = 1 at 350 ms)`,
    gateOf(all.every((id) => A[id] && A[id].anim === CAD && A[id].timing === TIM && J(A[id].op) === J(A[ids.none].op))) && A[ids.none].op[4] === 1 && A[ids.none].op[0] === 0,
    all.map((id) => A[id] && [A[id].tier, A[id].anim, A[id].timing, A[id].op]));
  const live = await evalJs(TRACE(all, 2300));
  console.log('    live trace (rAF, 2.3 s): ' + J(live.map((x) => ({ frames: x.frames, lows: x.lows, gaps: x.gaps }))));
  check('…and live: each square\'s opacity bottoms out every ~700 ms (rAF trace over 2.3 s, every gap 700 ± 60 ms)', verdictOf(live.every((x) => x.gaps.length >= 1 && x.gaps.every((g) => Math.abs(g - 700) <= 60))), live);
  // BEFORE: the base's rule planted back — the shot pair and the RED control
  const swapped = await swapRule(FIX_SEL, BASE_SEL);
  await sleep(150);
  const before = await read('A-desktop-15-blink-before-dark');
  console.log('    before (the base\'s rule, dark): ' + J({ px: before.px, hues: before.hues }));
  check('RED (the base\'s rule planted back through the CSSOM): the red AND the green square blink YELLOW there — the hue test that passes above fails on them',
    swapped >= 1 && hueGap(before.px.red.hue, before.hues.red) > 20 && hueGap(before.px.red.hue, before.hues.yellow) <= 20 && hueGap(before.px.green.hue, before.hues.green) > 20 && hueGap(before.px.green.hue, before.hues.yellow) <= 20, { swapped, px: before.px, hues: before.hues });
  const B = before.b;
  check('…the cadence is the SAME before and after (the computed animation, the effect, the opacity at every instant): only the colour moved',
    verdictOf(all.every((id) => B[id] && A[id] && B[id].anim === A[id].anim && B[id].timing === A[id].timing && J(B[id].op) === J(A[id].op))), all.map((id) => B[id] && [B[id].anim, B[id].op]));
  const back = await swapRule(BASE_SEL, FIX_SEL); await sleep(150);
  const again = await evalJs(BLINKS([ids.red]));
  check('…the rule restored: the red square computes its tier colour again', back === swapped && verdictOf(sameInk(again[ids.red]?.bg, at.dark.inks.red)), { back, bg: again[ids.red]?.bg, red: at.dark.inks.red });
  await evalJs(`(() => { for (const w of [${winOf(3)}, ${winOf(0)}, ${winOf(7)}]) w.element.classList.remove('window-waiting'); app.desktopManager._renderSwitcher(); return 1; })()`);
  await sleep(300);
});

await step('⑥ the «+N» chip: the worst tier it hides, in words, stable across ticks and a focus click', async () => {
  await attach([8, 9]);
  plan({ ...MATRIX, 8: { agoMs: M(56) }, 9: { agoMs: M(57) } });
  const CHIP = `(() => { const c = document.getElementById('taskbar-overflow'); if (!c) return null; const ids = c._hiddenIds || []; const tierOf = (id) => { const w = app.wm.windows.get(id); return w ? (w.titleBar.getAttribute('data-warmth-tier') || null) : null; };
    return { shown: !c.hidden, text: c.textContent, n: ids.length, dot: c.querySelector('.wsum-dot')?.getAttribute('data-warmth-tier') || null, crit: ids.filter((id) => tierOf(id) === 'critical').length, ids }; })()`;
  const per = [];
  for (const [w, h] of [[1100, 700], [951, 585], [1024, 600], [1280, 640]]) {
    await device(w, h); await sleep(700); await nextTick(1);
    const a = await evalJs(CHIP);
    await nextTick(1);
    const b = await evalJs(CHIP);
    let c = b;
    if (w === 1100) { // a focus click on a visible (not the active) tile between the ticks: the words survive the refit
      const at = await evalJs(`(() => { const s = document.getElementById('taskbar-items').getBoundingClientRect(); const t = [...document.querySelectorAll('#taskbar-items .taskbar-item')].find((e) => { const r = e.getBoundingClientRect(); return r.right <= s.right && !e.classList.contains('active'); }); if (!t) return null; const r = t.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
      if (at) { for (const type of ['mousePressed', 'mouseReleased']) await cdp('Input.dispatchMouseEvent', { type, x: at.x, y: at.y, button: 'left', clickCount: 1 }); }
      await sleep(400); await nextTick(1); c = await evalJs(CHIP);
      check(`1100 px, 10 conversations: «+N · k critical» with the critical dot (k = the hidden critical tiles) — «${a && a.text}»`,
        gateOf(a) && gateOf(a.shown) && a.dot === 'critical' && a.text === `+${a.n} · ${a.crit} critical` && a.crit >= 1, a);
      check('…the same words across two ticks and a focus click on a visible tile between them (the refit settles)', gateOf(a) && gateOf(b) && gateOf(c) && a.text === b.text && b.text === c.text && !!at, { a: a && a.text, b: b && b.text, c: c && c.text, clicked: !!at });
      await shot('A-desktop-12-plusN-1100-dark', { x: 0, y: h - 60, width: w, height: 60 });
    }
    per.push({ vp: `${w}x${h}`, shown: a && a.shown, a: a && a.text, b: b && b.text, c: c && c.text });
  }
  console.log('    «+N» per viewport: ' + J(per));
  check('…at desktop-small\'s four viewports (951 / 1024 / 1100 / 1280) the chip\'s words hold across ticks (a shown chip names the dot\'s tier)', verdictOf(per.every((p) => p.a === p.b && p.b === p.c && (!p.shown || /^\+\d+( · \d+ (critical|expired))?$/.test(p.a)))), per);
  // r2 (H3): the floor exists so a tile keeps «an icon and a readable word» (taskbar-fit.js) — the title characters a 90-px
  // tile shows, warmth on vs off (the same window): the probe counts the characters left of the ellipsis
  const FLOOR = `(() => { const out = {}, s = document.getElementById('taskbar-items').getBoundingClientRect(), cv = document.createElement('canvas').getContext('2d');
    for (const tile of document.querySelectorAll('#taskbar-items > .taskbar-item[data-win-id]')) { const r = tile.getBoundingClientRect(); if (r.width > 91.5 || r.left < s.left - 0.5 || r.right > s.right + 0.5) continue;
      const el = tile.querySelector('.taskbar-title'), tn = el && el.firstChild; if (!tn || tn.nodeType !== 3) continue;
      const box = el.getBoundingClientRect(); cv.font = getComputedStyle(el).font; const over = el.scrollWidth > el.clientWidth + 0.5;
      const edge = box.left + el.clientWidth - (over ? cv.measureText('\\u2026').width : 0) + 0.5, rg = document.createRange(); let n = 0;
      for (let i = 0; i < tn.data.length; i++) { rg.setStart(tn, i); rg.setEnd(tn, i + 1); if (rg.getBoundingClientRect().right <= edge) n++; else break; }
      out[tile.dataset.winId] = { n, shown: tn.data.slice(0, n), tileW: Math.round(r.width * 10) / 10, titleW: el.clientWidth, ring: !!tile.querySelector('.warmth-ring') }; }
    return out; })()`;
  const floor = { on: {}, off: {} };
  for (const w of [951, 1024, 1100]) { await device(w, 640); await sleep(700); floor.on[w] = await evalJs(FLOOR); }
  await evalJs(`app.settings.set('desktop.cacheWarmth', false), 1`); await sleep(1300); await nextTick(1);
  for (const w of [951, 1024, 1100]) { await device(w, 640); await sleep(700); floor.off[w] = await evalJs(FLOOR); }
  await evalJs(`app.settings.set('desktop.cacheWarmth', true), 1`); await sleep(1300); await nextTick(1);
  const cmp = [951, 1024, 1100].map((w) => { const ids = Object.keys(floor.on[w]).filter((id) => floor.off[w][id]);
    return { w, tiles: ids.length, rings: ids.filter((id) => floor.on[w][id].ring).length, titleW: ids.map((id) => [floor.on[w][id].titleW, floor.off[w][id].titleW]), on: ids.map((id) => floor.on[w][id].shown), off: ids.map((id) => floor.off[w][id].shown), same: ids.every((id) => floor.on[w][id].n === floor.off[w][id].n) }; });
  console.log('    the 90-px floor — title characters shown per tile, warmth ON vs OFF (the same windows): ' + J(cmp));
  check(`H3: at the 90-px floor (951 / 1024 / 1100, 10 windows) every tile shows the SAME title characters with warmth on and off — the ring rides the icon's corner (${cmp.map((c) => c.rings).join(' / ')} ringed floor tiles)`,
    verdictOf(cmp.every((c) => c.tiles > 0 && c.rings > 0 && c.same)), cmp);
  await device(951, 640); await sleep(700); await nextTick(1);
  await bothThemes('A-desktop-12-floor-951', { x: 0, y: 640 - 60, width: 951, height: 60 });
  // RED: the r1 DOM re-planted — each ring moved back to its tile's first flex child (12 px + the 6-px gap) ⇒ fewer characters
  const red = await evalJs(`(() => { for (const r of document.querySelectorAll('#taskbar-items .taskbar-icon > .warmth-ring')) r.closest('.taskbar-item').prepend(r); return ${FLOOR}; })()`);
  await evalJs(`(() => { for (const r of document.querySelectorAll('#taskbar-items > .taskbar-item > .warmth-ring')) r.parentElement.querySelector(':scope > .taskbar-icon, :scope > .taskbar-icon-stack')?.prepend(r); return 1; })()`);
  const rid = Object.keys(red).filter((id) => red[id].ring && floor.off[951][id]);
  console.log('    RED (the r1 ring in the flow) at 951 — shown OFF vs r1-ON: ' + J(rid.map((id) => [floor.off[951][id].shown, red[id].shown])));
  check('RED: the r1 DOM re-planted (the ring a flex child before the icon) ⇒ the probe counts FEWER characters on a ringed floor tile', rid.length > 0 && verdictOf(rid.some((id) => red[id].n < floor.off[951][id].n)), rid.map((id) => [floor.off[951][id].n, red[id].n]));
  await device(1280, 800); await sleep(600);
  await evalJs(`app.wm.applyLayout('grid-2-4')`);
});

// r3 (J1): the chip's words follow the hidden set — an expired-only tail says «+N · k expired», one more LIVE tile hidden and
// worstOf ranks it above expired ⇒ «+N». Were the chip's box to follow its words, the flex:1 strip beside it would refit
// (its ResizeObserver), hide one tile fewer, and the words flip back — every frame. The fit reads a constant, never the words.
await step('⑥b the warm «+N» chip and the strip never refit each other (r3 J1): the strip\'s room swept, warmth on, off, RED', async () => {
  const TF = await import(path.join(repo, 'src/lib/taskbar-fit.js'));
  const BOX = TF.OVERFLOW_CHIP_WARM_BOX_PX;
  await attach([10, 11]);
  await device(1280, 800); await sleep(400);
  await evalJs(`(document.getElementById('taskbar-items').scrollLeft = 0, 1)`);
  // the 12 tiles in the strip's order: tile 11 EXPIRED, tile 10 LATE, the rest FRESH (the acceptance's set)
  const order = await evalJs(`[...document.querySelectorAll('#taskbar-items > .taskbar-item[data-win-id]')].map((e) => app.sessions.get(e.dataset.winId)?.sessionId || null)`);
  const ks = order.map((s) => SIDS.indexOf(s));
  check(`the strip holds twelve tiles, one per conversation (${ks.join(' ')})`, ks.length === 12 && verdictOf(ks.every((k) => k >= 0)), order);
  const tail = (t10, t11) => Object.fromEntries(ks.map((k, i) => [k, { agoMs: i === 11 ? t11 : i === 10 ? t10 : M(5) }]));
  const TIER = (ms) => (ms >= M(60) ? 'expired' : ms >= M(50) ? 'critical' : ms >= M(40) ? 'late' : ms >= M(20) ? 'mid' : 'fresh');
  const RANK = { critical: 4, late: 3, mid: 2, fresh: 1 };
  /** the words the hidden set must say (the plan's tiers: the worst LIVE tier outranks expired; only critical / expired speak) */
  const wordsOf = (sids) => { const ts = sids.map((s) => TIER(PLAN_K[SIDS.indexOf(s)]?.agoMs ?? M(5))), n = ts.length; if (!n) return '';
    const live = ts.filter((x) => RANK[x]).sort((a, b) => RANK[b] - RANK[a]), w = live[0] || (ts.includes('expired') ? 'expired' : null), k = ts.filter((x) => x === w).length;
    return w === 'critical' ? `+${n} · ${k} critical` : w === 'expired' ? `+${n} · ${k} expired` : `+${n}`; };
  plan(tail(M(45), M(65))); await nextTick(2);
  // the strip's ROOM (its left edge to the chip's right edge, or to its own right edge while no chip shows): the viewport
  // minus everything else on the bar — calibrated once, each width then checked by the probe itself
  const ROOM = `(() => { const s = document.getElementById('taskbar-items'), c = document.getElementById('taskbar-overflow'), sr = s.getBoundingClientRect(), cr = c && !c.hidden ? c.getBoundingClientRect() : null;
    return { vw: innerWidth, room: Math.round(((cr ? cr.right : sr.right) - sr.left) * 10) / 10, strip: Math.round(sr.width * 10) / 10, chipW: cr ? Math.round(cr.width * 10) / 10 : 0, box: !!c && c.classList.contains('warmth-box'),
      hidden: ((c && !c.hidden && c._hiddenIds) || []).map((id) => app.sessions.get(id)?.sessionId || id), text: c && !c.hidden ? c.textContent : '', dot: (c && c.querySelector('.wsum-dot')?.getAttribute('data-warmth-tier')) || null, mobile: !!app.isMobile }; })()`;
  // after the settle: a MutationObserver over 1 s on the chip — its records, its words' changes, its box's changes
  const WATCH = `new Promise((res) => { const c = document.getElementById('taskbar-overflow'); const bw = () => (c.hidden ? 0 : Math.round(c.getBoundingClientRect().width * 10) / 10);
    let calls = 0, flips = 0, boxes = 0, last = c.textContent, lastW = bw(); const words = [last];
    const mo = new MutationObserver(() => { calls++; const now = c.textContent, w = bw(); if (now !== last) { flips++; last = now; if (words.length < 4 && !words.includes(now)) words.push(now); } if (Math.abs(w - lastW) > 0.5) { boxes++; lastW = w; } });
    mo.observe(c, { childList: true, subtree: true, characterData: true, attributes: true }); setTimeout(() => { mo.disconnect(); res({ calls, flips, boxes, words }); }, 1000); })`;
  await device(1600, 700); await sleep(600);
  const cal = await evalJs(ROOM), rest = cal.vw - cal.room;
  const ROOMS = Array.from({ length: 31 }, (_, i) => 1040 + 6 * i); // 1040 … 1220
  const sweep = async (rest) => { const out = []; for (const room of ROOMS) { await device(Math.round(room + rest), 700); await sleep(500); const m = await evalJs(WATCH); const p = await evalJs(ROOM); out.push({ want: room, ...p, ...m }); } return out; };
  const brief = (xs) => xs.map((x) => `${x.room}:${x.hidden.length}${x.text ? '«' + x.text + '»' : ''}/${x.chipW}px${x.flips || x.boxes ? ` ✗${x.flips}f${x.boxes}b` : ''}`).join(' ');
  const sidAt = (i) => SIDS[ks[i]];
  const on = await sweep(rest);
  console.log(`    ON — the strip's room swept (the bar's rest ${Math.round(rest)} px), per width «room:hidden«words»/chip px»: ${brief(on)}`);
  console.log(`    ON — MutationObserver calls per second at each width: ${on.map((x) => x.calls).join(' ')} (a refit by the page's own poll writes the same words and box)`);
  check(`J1: warmth ON, ${on.length} widths of the strip's room (${on[0]?.room} → ${on[on.length - 1]?.room} px): after a 500-ms settle the chip's words and its box change ZERO times in 1 s at EVERY width (≤ 4 observer calls — the loop's own threshold; most 0)`,
    on.length >= 20 && on[0].room <= 1046 && on[on.length - 1].room >= 1214 && verdictOf(on.every((x) => !x.mobile && x.flips === 0 && x.boxes === 0 && x.calls <= 4)), on.filter((x) => x.flips || x.boxes || x.calls > 4 || x.mobile).slice(0, 4));
  const alone = on.filter((x) => x.hidden.length === 1 && x.hidden[0] === sidAt(11)).length, both = on.filter((x) => x.hidden.includes(sidAt(10)) && x.hidden.includes(sidAt(11))).length;
  check(`…the loop's two hidden sets are both in the sweep: the expired tile alone (${alone} widths, «+1 · 1 expired») and the late one with it (${both} widths, «+N»)`, alone > 0 && both > 0, brief(on));
  check(`…the shown chip's box is the CONSTANT box (OVERFLOW_CHIP_WARM_BOX_PX ${BOX} px) at every width, whatever it says`, on.filter((x) => x.text).length > 0 && verdictOf(on.every((x) => !x.text || (x.box && Math.abs(x.chipW - BOX) <= 0.5))), on.filter((x) => x.text).map((x) => [x.room, x.chipW, x.box]).slice(0, 6));
  check('…and its words still name the hidden set at every width (the tail expired + late ⇒ «+N», the late dot)', verdictOf(on.every((x) => x.text === wordsOf(x.hidden) && (!x.text || x.hidden.length < 2 || x.dot === 'late'))), on.filter((x) => x.text !== wordsOf(x.hidden)).map((x) => [x.room, x.text, wordsOf(x.hidden)]));
  for (const room of [1072, 1100, 1132]) { await device(Math.round(room + rest), 700); await sleep(600); const fb = await evalJs(`(() => { const r = document.getElementById('taskbar').getBoundingClientRect(); return { x: 0, y: r.top - 4, width: innerWidth, height: r.height + 4 }; })()`); await shot(`A-desktop-12-plusN-room-${room}-dark`, fb); }
  // RED: the constant box taken away (the chip's box follows its words again, as on 6550a3a51) ⇒ the flip returns
  await evalJs(`(() => { const s = document.createElement('style'); s.id = '__j1'; s.textContent = '#taskbar-overflow.warmth-box { width: auto !important; }'; document.head.appendChild(s); return 1; })()`);
  const red = await sweep(rest);
  await evalJs(`document.getElementById('__j1').remove(), 1`);
  const loops = red.filter((x) => x.flips > 4);
  console.log(`    RED (the box follows the words): ${loops.length} of ${red.length} widths flip > 4 times a second — ${loops.map((x) => `${x.room}:${x.flips}/s «${x.words.join('» ⇄ «')}»`).join(' ')}`);
  check(`RED: the constant box taken away ⇒ the chip and the strip flip each other (> 4 rewrites a second) at ${loops.length} of ${red.length} widths`, loops.length > 0, brief(red));
  if (loops.length) { await device(Math.round(loops[0].room + rest), 700); await sleep(500); const m = await evalJs(WATCH); check(`…the box back: the first looping width (${loops[0].room} px) settles again (${m.flips} flips)`, m.flips === 0 && m.boxes === 0, m); }
  // the other words, in the same box: an expired-only tail and a critical one (two widths each, the same 1-s watch)
  const other = [];
  for (const [t10, name] of [[M(65), 'expired'], [M(55), 'critical']]) {
    plan(tail(t10, M(65))); await nextTick(2);
    for (const room of [1046, 1064, 1100]) { await device(Math.round(room + rest), 700); await sleep(500); const m = await evalJs(WATCH); const p = await evalJs(ROOM); other.push({ name, want: room, ...p, ...m, says: wordsOf(p.hidden) }); }
  }
  console.log(`    the tail EXPIRED + EXPIRED, then CRITICAL + EXPIRED: ${other.map((x) => `${x.name} ${x.room}:«${x.text}»/${x.chipW}px ${x.flips}f${x.boxes}b`).join(' · ')}`);
  check(`…an expired-only tail says «+N · k expired», a critical one «+N · k critical» — in the same box, no change in 1 s (${[...new Set(other.map((x) => x.text))].join(' / ')})`,
    gateOf(other.every((x) => x.text === x.says && x.flips === 0 && x.boxes === 0 && Math.abs(x.chipW - BOX) <= 0.5)) && gateOf(other.some((x) => / expired$/.test(x.text))) && verdictOf(other.some((x) => / critical$/.test(x.text))), other.map((x) => [x.name, x.room, x.text, x.says, x.chipW, x.flips]));
  // OFF: the plain chip (its box its words' again), the same sweep
  plan(tail(M(45), M(65)));
  await evalJs(`app.settings.set('desktop.cacheWarmth', false), 1`); await sleep(1300); await nextTick(1);
  await device(1600, 700); await sleep(600);
  const calOff = await evalJs(ROOM), restOff = calOff.vw - calOff.room; // no summary chip beside For-you now: the bar's rest is shorter
  const off = await sweep(restOff);
  console.log(`    OFF — the same rooms (the bar's rest ${Math.round(restOff)} px): ${brief(off)}; observer calls per second: ${off.map((x) => x.calls).join(' ')}`);
  check(`J1: warmth OFF, the same ${off.length} widths (${off[0]?.room} → ${off[off.length - 1]?.room} px): ZERO changes of the words or the box in 1 s at every width; the plain «+N», no constant box`,
    off[0].room <= 1046 && off[off.length - 1].room >= 1214 && gateOf(off.some((x) => x.text)) && verdictOf(off.every((x) => !x.mobile && x.flips === 0 && x.boxes === 0 && x.calls <= 4 && !x.box && (!x.text || x.text === '+' + x.hidden.length))), off.filter((x) => x.flips || x.boxes || x.calls > 4 || x.box).slice(0, 4));
  await evalJs(`app.settings.set('desktop.cacheWarmth', true), 1`); await sleep(1300); await nextTick(1);
  await waitFor(`!!app._warmth?.drawn && !!document.getElementById('taskbar-warmth')`, 12000);
  await device(1280, 800); await sleep(600);
  await evalJs(`app.wm.applyLayout('grid-2-4')`);
});

/** a tab group's strip as the page draws it: per tab its band (computed), the tab's width, its label's words */
const TABS = `(() => { const host = [...app.wm.windows.values()].find((w) => w._tabChain && w._tabChain.tabs[0] === w.id && w._tabChain.tabs.length >= 4); if (!host) return null;
  const sid = (id) => app.sessions.get(id)?.sessionId; const hb = getComputedStyle(host.titleBar, '::before');
  return { hostId: host.id, hostBefore: hb.content, hostTier: host.titleBar.getAttribute('data-warmth-tier'), hostTitle: host.titleBar.getAttribute('title'),
    tabs: [...host.titleBar.querySelectorAll('.tab-item[data-win-id]')].map((t) => { const b = t.querySelector(':scope > .tab-warmth'); const cs = b ? getComputedStyle(b) : null;
      return { sid: sid(t.dataset.winId), tier: b?.getAttribute('data-warmth-tier') || null, frac: b ? parseFloat(b.style.getPropertyValue('--warmth-frac')) : null, band: !!b && cs.display !== 'none' && parseFloat(cs.width) > 0.5, width: b ? parseFloat(cs.width) || 0 : 0, first: t.firstElementChild === b, tabW: t.clientWidth,
        name: app.wm.windows.get(t.dataset.winId)?.title || '', tip: t.getAttribute('title') || '', marks: t.getAttribute('data-mark-words') || '', labelOwn: !!t.querySelector('.tab-label')?.hasAttribute('title'), waiting: t.classList.contains('waiting'), active: t.classList.contains('active') }; }) }; })()`;
// r13284: a tab's ONE hover text — its WHOLE title first, warmth's words on the line under it (tab-group.js _titleTab); the label
// carries no title of its own (an inner title would hide the tab's). `words(x)` = that second line.
const tipLines = (x) => String((x && x.tip) || '').split('\n');
const titleFirst = (x) => !!x && tipLines(x)[0] === x.name && x.name.length > 0 && !x.labelOwn;
// r13404 (c): a conversation's icon words (the harness and the mode) ride the line under the whole title, the warmth words after them
const wordsOfTip = (x) => tipLines(x)[x && x.marks ? 2 : 1] || '';
const marksSecond = (x) => !!x && (!x.marks || tipLines(x)[1] === x.marks);
const kOfSid = (sid) => SIDS.indexOf(sid);

await step('④ a tab group: each tab its own band, no frame band', async () => {
  plan(MATRIX);
  await evalJs(`(() => { const w = (k) => [...app.wm.windows.values()].find((x) => app.sessions.get(x.id)?.sessionId === ${J(SIDS)}[k]);
    app.wm.createTabChain(w(0), w(3)); const ch = w(0)._tabChain; app.wm.addToTabChain(ch, w(4)); app.wm.addToTabChain(ch, w(2)); app.wm.switchTab(ch, ch.tabs.indexOf(w(0).id));
    w(2).element.classList.add('window-waiting'); app.updateTaskbar(); return ch.tabs.length; })()`);
  await nextTick(1);
  const g = await evalJs(TABS);
  const by = Object.fromEntries((g?.tabs || []).map((x) => [kOfSid(x.sid), x]));
  check('four tabs: active fresh (研究 1), hidden critical, hidden expired, hidden late + waiting', gateOf(g) && g.tabs.length === 4 && gateOf(by[0]?.active) && verdictOf(by[2]?.waiting), g);
  check('each live tab carries ITS OWN band, the tab\'s first child, its length ∝ the TAB\'s width × its frac (±2 px), in its own tier',
    verdictOf([0, 3, 2].every((k) => by[k] && by[k].band && by[k].first && by[k].tier === WANT[k] && near(by[k].width, by[k].tabW * by[k].frac))), [0, 3, 2].map((k) => by[k]));
  check('…the expired tab has NO band node', gateOf(by[4]) && by[4].tier === null && !by[4].band, by[4]);
  check('…and the frame draws none: the host bar\'s ::before computes content none (the :has guard), it carries no tier and no words', gateOf(g) && g.hostBefore === 'none' && !g.hostTier && !g.hostTitle, g && [g.hostBefore, g.hostTier, g.hostTitle]);
  check('each tab\'s hover text is its WHOLE title, then the warmth words on their own line (the expired one «Cache expired · …»); the label carries no title of its own (r13284)', gateOf([0, 3, 2, 4].every((k) => titleFirst(by[k]) && marksSecond(by[k]))) && gateOf([0, 3, 2].every((k) => /^Cache: about \d+ min left/.test(wordsOfTip(by[k])))) && verdictOf(/^Cache expired · last request/.test(wordsOfTip(by[4]))), [0, 3, 2, 4].map((k) => by[k] && [by[k].tip, by[k].labelOwn]));
  // r13284 THE LEG: where a person rests the pointer to read a name — the LABEL — the hover text begins with the whole title and holds
  // warmth's words (the browser shows the title of the nearest element under the pointer that has one). Read with the group's
  // frame at full size: in the 2×4 grid a 320-px frame squeezes four labels to nothing, and the point fell on the tab's own
  // padding (the first read, run 92fb1015b-20261217061446h-box: it read the tab, never the label, and the control caught it).
  // Every row proves its point IS the label (`at`).
  await evalJs(`(app.wm.revealWindow(${winOf(0)}.id), app.wm.applyLayout('maximize'), 1)`); await sleep(500);
  const LABEL_HOVER = `(() => { const host = [...app.wm.windows.values()].find((w) => w._tabChain && w._tabChain.tabs[0] === w.id && w._tabChain.tabs.length >= 4); if (!host) return null;
    return [...host.titleBar.querySelectorAll('.tab-item[data-win-id]')].map((t) => { const lab = t.querySelector(':scope > .tab-label'); const r = lab.getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); const h = e && e.closest('[title]');
      return { name: app.wm.windows.get(t.dataset.winId)?.title || '', words: t.getAttribute('data-warmth-words') || '', hover: h ? h.getAttribute('title') : null, on: !!e && t.contains(e), at: !!e && lab.contains(e), labW: Math.round(r.width) }; }); })()`;
  const readsWhole = (rows) => Array.isArray(rows) && rows.filter((r) => r.words).length >= 3 && rows.filter((r) => r.words).every((r) => r.on && r.at && typeof r.hover === 'string' && r.hover.startsWith(r.name + '\n') && r.hover.split('\n').includes(r.words));
  const lh = await evalJs(LABEL_HOVER);
  check('r13284: resting the pointer on a tab\'s LABEL (the point IS the label) shows its WHOLE title first and warmth\'s words under it (every tab with words)', verdictOf(readsWhole(lh)), lh);
  await evalJs(`([...document.querySelectorAll('.tab-item[data-warmth-words] > .tab-label')].forEach((l) => { l.title = l.parentElement.getAttribute('data-warmth-words'); l.setAttribute('data-r13284-plant', ''); }), 1)`);
  const lhOld = await evalJs(LABEL_HOVER);
  const planted = Array.isArray(lhOld) && lhOld.filter((r) => r.words).length >= 3 && lhOld.filter((r) => r.words).every((r) => r.at && r.hover === r.words);
  check('RED CONTROL (r13284): the label\'s own title as before (warmth\'s words planted on it, and shown at the label\'s point) hides the whole title — the leg reads it red', gateOf(planted) && !readsWhole(lhOld), lhOld);
  await evalJs(`([...document.querySelectorAll('[data-r13284-plant]')].forEach((l) => { l.removeAttribute('title'); l.removeAttribute('data-r13284-plant'); }), 1)`);
  await evalJs(`app.wm.applyLayout('grid-2-4')`); await sleep(400);
  await evalJs(`(() => { const ch = ${winOf(0)}._tabChain; app.wm.switchTab(ch, 1); return 1; })()`); await sleep(200);
  const g2 = await evalJs(TABS);
  check('…after a switch (_markStrip composes tab.title) every tab\'s hover text keeps its whole title first and its words under it', gateOf(g2) && verdictOf(g2.tabs.every((x) => titleFirst(x) && marksSecond(x) && wordsOfTip(x).length > 0)), g2 && g2.tabs.map((x) => x.tip));
  const polls = RW.polls, wrap0 = await evalJs(`!!app.settings.get('window.tabWrap')`);
  await evalJs(`app.settings.set('window.tabWrap', ${!wrap0}), 1`); await sleep(400);
  const g3 = await evalJs(TABS);
  check('a strip REBUILD (window.tabWrap toggled) brings every band back with NO tick (makeTab re-applies from the map)',
    RW.polls === polls && gateOf(g3) && verdictOf([0, 3, 2].every((k) => g3.tabs.find((x) => kOfSid(x.sid) === k)?.band)), { pollsBetween: RW.polls - polls, tabs: g3 && g3.tabs.map((x) => [kOfSid(x.sid), x.band]) });
  await evalJs(`app.settings.set('window.tabWrap', ${wrap0}), 1`); await sleep(300);
  const RING = `(document.querySelector('#taskbar-items .taskbar-group .warmth-ring')?.getAttribute('data-warmth-tier') || null)`;
  check('the group tile\'s ring = the worst LIVE tier over its tabs: critical (the expired tab never outranks it)', (await evalJs(RING)) === 'critical', await evalJs(RING));
  plan({ ...MATRIX, 0: { agoMs: M(70) }, 2: { agoMs: M(70) }, 3: { agoMs: M(70) } });
  await nextTick(2);
  check('…every tab expired ⇒ the ring is the expired ring', (await evalJs(RING)) === 'expired', await evalJs(RING));
  plan(MATRIX); await nextTick(2);
  // the chooser: a press on the group's tile while the group is in front (headless Chrome has no hovering pen / mouse intent)
  for (let i = 0; i < 2 && !(await evalJs(`!!document.querySelector('.taskbar-group-chooser')`)); i++) { await click('#taskbar-items .taskbar-group'); await sleep(400); }
  await waitFor(`document.querySelectorAll('.taskbar-group-chooser .overlap-switcher-item').length === 4`, 4000);
  const rows = await evalJs(`[...document.querySelectorAll('.taskbar-group-chooser .overlap-switcher-item')].map((r) => ({ sid: app.sessions.get(r.dataset.winId)?.sessionId, ring: r.firstElementChild?.matches('.warmth-ring') ? r.firstElementChild.getAttribute('data-warmth-tier') : null }))`);
  check('the hover chooser: each row carries its own tab\'s ring (fresh / critical / expired / late)', rows.length === 4 && verdictOf(rows.every((r) => r.ring === WANT[kOfSid(r.sid)])), rows);
  await evalJs(`(app.wm.revealWindow(${winOf(0)}.id), app.wm.applyLayout('maximize'), 1)`); await sleep(500); // the group's frame at full size for the shots
  if (!(await evalJs(`!!document.querySelector('.taskbar-group-chooser')`))) { for (let i = 0; i < 2 && !(await evalJs(`!!document.querySelector('.taskbar-group-chooser')`)); i++) { await click('#taskbar-items .taskbar-group'); await sleep(400); } }
  await bothThemes('A-desktop-14-tabs-chooser');
  await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 640, y: 300 }); await sleep(900);
  await evalJs(`document.querySelectorAll('[data-popover]').forEach((p) => p.remove()), 1`);
  await evalJs(`(() => { const ch = ${winOf(0)}._tabChain; app.wm.switchTab(ch, ch.tabs.indexOf(${winOf(0)}.id)); return 1; })()`); await sleep(300);
  await bothThemes('A-desktop-14-tabs');
  await evalJs(`(app.wm.bindSplit(${winOf(0)}, ${winOf(3)}), 1)`); await sleep(500);
  const sp = await evalJs(`[...document.querySelectorAll('.tab-item.tab-pane')].map((t) => ({ pane: getComputedStyle(t, '::before').backgroundColor, paneH: getComputedStyle(t, '::before').height, band: !!t.querySelector(':scope > .tab-warmth'), bandW: t.querySelector(':scope > .tab-warmth') ? parseFloat(getComputedStyle(t.querySelector(':scope > .tab-warmth')).width) : 0, tabW: t.clientWidth }))`);
  console.log('    split panes (the 2 px pane underline vs the band over it): ' + J(sp));
  check('a split: both panes still carry their own band over the pane underline', sp.length === 2 && verdictOf(sp.every((p) => p.band)), sp);
  await bothThemes('A-desktop-14-tabs-split');
  await evalJs(`app.wm.applyLayout('grid-2-4')`); await sleep(400);
});

await step('RED controls — the probes can see ABSENCE', async () => {
  const b0 = await evalJs(BAR(1)), t0 = await evalJs(TABS);
  await evalJs(`(() => { const s = document.createElement('style'); s.id = '__red'; s.textContent = '.window-titlebar::before{display:none!important}.tab-warmth{display:none!important}'; document.head.appendChild(s); return 1; })()`);
  const b1 = await evalJs(BAR(1)), t1 = await evalJs(TABS);
  check('RED: with the band hidden by a planted style the ① frame probe reports it ABSENT (it reported it present a moment before)', gateOf(b0?.band) && gateOf(b1) && !b1.band, [b0?.band, b1?.band]);
  check('RED: …and the ④ tab probes report every tab band ABSENT', gateOf(t0) && gateOf(t0.tabs.some((x) => x.band)) && gateOf(t1) && verdictOf(t1.tabs.every((x) => !x.band)), t1 && t1.tabs.map((x) => x.band));
  await evalJs(`document.getElementById('__red').remove(), 1`);
  check('…the style removed: present again', (await evalJs(BAR(1)))?.band === true);
  plan({ ...MATRIX, 1: { agoMs: M(65) } }); await nextTick(2);
  const b2 = await evalJs(BAR(1));
  check('RED: one window rewritten to expired ⇒ its probe reports NO band where it reported one a tick before', gateOf(b0?.band) && gateOf(b2) && !b2.band && !b2.tier, [b0?.tier, b2?.tier, b2?.band]);
  plan(MATRIX); await nextTick(2);
});

const DESKS = {};
const PREVIEWS = `(() => { const dm = app.desktopManager; const root = document.getElementById('desktop-previews'); const sid = (id) => app.sessions.get(id)?.sessionId || (app._warmth?.held.get(id)?.id) || null;
  const probe = document.createElement('div'); probe.style.cssText = 'position:absolute;background:var(--text-dim);color:var(--yellow)'; document.body.appendChild(probe); const dim = getComputedStyle(probe).backgroundColor; probe.style.background = 'var(--yellow)'; const yellow = getComputedStyle(probe).backgroundColor; probe.remove();
  return { form: root.classList.contains('desktop-previews-compact') ? 'compact' : 'full', dim, yellow, active: dm.activeDesktopId,
    previews: [...root.querySelectorAll('.desktop-preview[data-desktop-id]')].map((p) => ({ desk: p.dataset.desktopId, tier: p.getAttribute('data-warmth-tier'), outline: getComputedStyle(p).outlineStyle, outlineColor: getComputedStyle(p).outlineColor,
      squares: [...p.querySelectorAll('.desktop-preview-win[data-win-id]')].map((q) => ({ id: q.dataset.winId, sid: sid(q.dataset.winId), tier: q.getAttribute('data-warmth-tier'), bg: getComputedStyle(q).backgroundColor, waiting: q.classList.contains('desktop-preview-win-waiting') })) })),
    button: (() => { const r = root.querySelector('.desktop-switch-compact > .warmth-ring'); return r ? r.getAttribute('data-warmth-tier') : null; })(),
    chip: (() => { const c = document.getElementById('taskbar-overflow'); return c ? { shown: !c.hidden, text: c.textContent } : null; })(),
    summary: document.getElementById('taskbar-warmth')?.textContent || null }; })()`;
const FORMS = {};

await step('⑤ desktops: the squares, three adjacent preview rings, the folded button, a reload', async () => {
  await attach([10, 11, 12, 13]);
  plan({ ...MATRIX, 8: { agoMs: M(45) }, 9: { agoMs: M(5) }, 10: { agoMs: M(25) }, 11: { agoMs: M(5) }, 12: { agoMs: M(5) }, 13: { agoMs: M(5) } });
  const ids = await evalJs(`(() => { const dm = app.desktopManager; const d1 = dm.activeDesktopId; const d2 = dm.createDesktop(), d3 = dm.createDesktop(), d4 = dm.createDesktop(); return { d1, d2, d3, d4 }; })()`);
  Object.assign(DESKS, ids);
  for (const [k, d] of [[8, 'd2'], [9, 'd2'], [10, 'd3'], [11, 'd3'], [12, 'd4'], [13, 'd4']]) await evalJs(`(app.desktopManager.moveWindowToDesktop(${winOf(k)}.id, ${J(DESKS[d])}), 1)`);
  await evalJs(`app.desktopManager.switchTo(${J(DESKS.d1)})`); await sleep(500);
  await evalJs(`app.wm.applyLayout('grid-2-4')`);
  await nextTick(2);
  const p = await evalJs(PREVIEWS);
  const pv = Object.fromEntries((p.previews || []).map((x) => [x.desk, x]));
  check('each preview\'s ring = its desktop\'s WORST LIVE tier: critical (the group) · late · mid · none for the all-fresh desktop',
    pv[DESKS.d1]?.tier === 'critical' && pv[DESKS.d2]?.tier === 'late' && pv[DESKS.d3]?.tier === 'mid' && !pv[DESKS.d4]?.tier && pv[DESKS.d1]?.outline === 'solid' && pv[DESKS.d4]?.outline !== 'solid', p.previews?.map((x) => [x.desk, x.tier, x.outline]));
  const sq = (k) => (p.previews || []).flatMap((x) => x.squares).find((s) => s.sid === SIDS[k]);
  check('the squares carry their tier (another desktop\'s too: late / fresh / mid)', sq(8)?.tier === 'late' && sq(9)?.tier === 'fresh' && sq(10)?.tier === 'mid' && sq(1)?.tier === 'mid', [8, 9, 10, 1].map((k) => sq(k)?.tier));
  const ink5 = await evalJs(EXP_INK);
  check('r5: an EXPIRED square computes the ONE quiet --warmth-expired (the dim text at 45 %) — no longer --text-dim itself, never the faint border',
    sq(6)?.tier === 'expired' && gateOf(sameInk(sq(6)?.bg, ink5.exp)) && !sameInk(sq(6)?.bg, p.dim) && inkOf(ink5.exp)[3] < 0.6, { sq: sq(6), ink5, dim: p.dim });
  const one = await evalJs(`(() => ({ rings: [...document.querySelectorAll('.warmth-ring[data-warmth-tier="expired"] circle')].map((c) => getComputedStyle(c).stroke),
    dots: [...document.querySelectorAll('.wsum-dot[data-warmth-tier="expired"]')].map((d) => getComputedStyle(d).backgroundColor),
    squares: [...document.querySelectorAll('.desktop-preview-win[data-warmth-tier="expired"]:not(.desktop-preview-win-waiting):not(.desktop-preview-find-flash)')].map((q) => getComputedStyle(q).backgroundColor) }))()`);
  check(`r5: ONE expired value — every expired ring (${one.rings.length}), summary / «+N» dot (${one.dots.length}) and square (${one.squares.length}) on the page computes it (the special cases are gone)`,
    one.dots.length >= 1 && one.squares.length >= 1 && verdictOf([...one.rings, ...one.dots, ...one.squares].every((c) => sameInk(c, ink5.exp))), { one, exp: ink5.exp });
  const twin = sq(2) && (p.previews || []).flatMap((x) => x.squares).find((s) => s.tier === sq(2).tier && !s.waiting);
  check('a WAITING square computes its OWN tier colour — a group member waits in the group\'s worst, the same fill as its group\'s resting squares (lane desktop-blink-colour; never the yellow)',
    gateOf(sq(2)?.waiting) && gateOf(['critical', 'fresh', 'mid', 'expired'].includes(sq(2)?.tier)) && !!twin && gateOf(sameInk(sq(2)?.bg, twin.bg)) && !sameInk(sq(2)?.bg, p.yellow), { sq: sq(2), twin, yellow: p.yellow });
  for (const [w, h] of [[1280, 800], [1100, 700]]) { await device(w, h); await sleep(700); await nextTick(1); const q = await evalJs(PREVIEWS); FORMS[`on-${w}`] = { form: q.form, chip: q.chip, summary: q.summary }; }
  // the same state with warmth OFF (the live flip): does the summary chip fold the previews / cut a tile?
  await evalJs(`app.settings.set('desktop.cacheWarmth', false), 1`); await sleep(1300); await nextTick(1);
  for (const [w, h] of [[1280, 800], [1100, 700]]) { await device(w, h); await sleep(700); const q = await evalJs(PREVIEWS); FORMS[`off-${w}`] = { form: q.form, chip: q.chip, summary: q.summary }; }
  await evalJs(`app.settings.set('desktop.cacheWarmth', true), 1`); await sleep(1300); await nextTick(1);
  console.log('    the switcher form and «+N», 4 desktops, 10 windows on this one — warmth ON vs OFF: ' + J(FORMS));
  // r2 (H4): while warmth is drawn the verdict budgets the warm «+N» chip's longest form (OVERFLOW_CHIP_WARM_PX) — at 1100 px
  // with 4 desktops that folds the previews (r1's 48-px budget kept them full and left the strip 3 whole tiles: ⑧b)
  check(`the previews: full at 1280 on and off and at 1100 off; at 1100 on the warm chip's budget decides — ${FORMS['on-1100']?.form}`, gateOf(['on-1280', 'off-1280', 'off-1100'].every((k) => FORMS[k]?.form === 'full')) && verdictOf(['full', 'compact'].includes(FORMS['on-1100']?.form)), FORMS);
  await device(1280, 800); await sleep(600); await nextTick(1);
  const r = await evalJs(`(() => { const r = document.getElementById('desktop-previews').getBoundingClientRect(); return { x: Math.max(0, r.left - 6), y: Math.max(0, r.top - 6), width: r.width + 12, height: r.height + 12 }; })()`);
  await bothThemes('A-desktop-11-previews-rings', r);
  await bothThemes('A-desktop-11-desktops');
  // a reload: the other desktops come back held (unbuilt) or built — their squares and counts resolve either way
  const before = await evalJs(`document.getElementById('taskbar-warmth')?.textContent || null`);
  // each desktop visited once (its record captured), then back; the records reach the hub (the layout's own save)
  for (const d of ['d2', 'd3', 'd4', 'd1']) {
    await evalJs(`app.desktopManager.switchTo(${J(DESKS[d])})`); await sleep(900);
    // r2 (H2): a tab group on d2 and on d3 — its host the FRESH conversation, its guest the worse one (the host's own tier ≠
    // the group's worst); d2's is built again when ⑦ goes there, d3's stays held
    if (d === 'd2' || d === 'd3') { const [h, g] = d === 'd2' ? [9, 8] : [11, 10]; await evalJs(`(app.wm.createTabChain(${winOf(h)}, ${winOf(g)}), 1)`); await sleep(500); }
  }
  await sleep(4000);
  await load(1280, 800); await nextTick(2);
  const held = await evalJs(`[...(app._warmth?.held || new Map())].map(([id, h]) => ({ id, desk: h.deskId, conv: h.id, rung: h.rung }))`);
  const built = await evalJs(`[8, 9, 10, 11, 12, 13].map((k) => !![...app.wm.windows.values()].find((w) => app.sessions.get(w.id)?.sessionId === ${J(SIDS)}[k]))`);
  console.log(`    after the reload: other desktops' windows built here: ${J(built)}; held records: ${J(held)}`);
  const q = await evalJs(PREVIEWS);
  const after = q.summary;
  const pv2 = Object.fromEntries((q.previews || []).map((x) => [x.desk, x]));
  check(`after a reload the other desktops' conversations still resolve (${held.length} held, rung ${[...new Set(held.map((h) => h.rung))].join('/') || '—'}; ${built.filter(Boolean).length} built): rings late / mid, every square there carries a tier, the summary's counts unchanged`,
    pv2[DESKS.d2]?.tier === 'late' && pv2[DESKS.d3]?.tier === 'mid' && gateOf([DESKS.d2, DESKS.d3, DESKS.d4].every((d) => (pv2[d]?.squares || []).length > 0 && pv2[d].squares.every((s) => !!s.tier))) && gateOf(held.every((h) => h.rung !== 'none')) && after === before,
    { before, after, rings: q.previews?.map((x) => [x.desk, x.tier, x.squares.map((s) => s.tier)]) });
  await attach([0, 1, 2, 3, 4, 5, 6, 7]);
});

const ROWS = (sel) => `[...document.querySelectorAll(${J(sel)})].map((r) => ({ id: r.dataset.winId || null, desk: r.dataset.desktopId || null, sid: app.sessions.get(r.dataset.winId)?.sessionId || app._warmth?.held.get(r.dataset.winId)?.id || null,
  tabs: (app.wm.windows.get(r.dataset.winId)?._tabChain?.tabs || []).map((t) => app.sessions.get(t)?.sessionId || null), band: !!r.querySelector(':scope > .wl-band'), tier: r.querySelector(':scope > .wl-band')?.getAttribute('data-warmth-tier') || null, frac: r.querySelector(':scope > .wl-band')?.style.getPropertyValue('--warmth-frac') || '', left: r.querySelector(':scope > .wl-left')?.textContent || '' }))`;
/** the plan's time left for conversation k now (live), or a rank for expired / unknown */
const leftOfK = (k) => { const pl = PLAN_K[k]; if (!pl) return 3600e3 - 60e3; if (pl.del) return Infinity; if (pl.lost) return 1e12; const ttl = (pl.ttl || 3600) * 1000; return pl.agoMs >= ttl ? 1e12 : ttl - pl.agoMs; };

await step('⑦ the summary chip and its list (every desktop, by time left)', async () => {
  plan(PLAN_K); await nextTick(2); // re-anchored: the 5-min credits conversation reads the plan's tier, not one ⑤'s minutes aged
  const tiers = SIDS.map((s, k) => (PLAN_K[k] ? WANT[k] || (PLAN_K[k].agoMs >= M(50) ? 'critical' : PLAN_K[k].agoMs >= M(40) ? 'late' : PLAN_K[k].agoMs >= M(20) ? 'mid' : 'fresh') : 'fresh'));
  const truth = { critical: tiers.filter((x) => x === 'critical').length, late: tiers.filter((x) => x === 'late').length, expired: tiers.filter((x) => x === 'expired').length, known: tiers.filter((x) => x !== 'unknown').length };
  const chip = await evalJs(`(() => { const c = document.getElementById('taskbar-warmth'); if (!c) return null; const r = c.getBoundingClientRect(); return { text: c.textContent, h: r.height, segs: [...c.querySelectorAll('.wsum-seg')].map((s) => s.textContent), dots: [...c.querySelectorAll('.wsum-dot')].map((d) => d.getAttribute('data-warmth-tier')), nextIsForYou: c.nextElementSibling?.id === 'taskbar-user-todos', title: c.title }; })()`);
  check(`the chip's counts = the rewrite's ground truth (critical ${truth.critical} · late ${truth.late} · expired ${truth.expired} / ${truth.known}; the unknown one is not counted) — «${chip && chip.text}»`,
    gateOf(chip) && chip.segs.join('|') === `Going cold ${truth.critical}|Late ${truth.late}|Expired ${truth.expired}` && gateOf(chip.text.endsWith(`/ ${truth.known}`)) && chip.dots.join(',') === 'critical,late,expired', { chip, truth });
  check('…it sits beside For-you, ≥ 24 px tall, with its words in the title', gateOf(chip) && gateOf(chip.nextIsForYou) && chip.h >= 24 && verdictOf(/^Prompt-cache warmth on every desktop/.test(chip.title)), chip);
  await click('#taskbar-warmth');
  await waitFor(`!!document.querySelector('.warmth-list .overlap-switcher-item')`, 3000);
  const L = '.warmth-list .overlap-switcher-item';
  const rows = await evalJs(ROWS(L));
  const ks = rows.map((r) => kOfSid(r.sid));
  const lefts = ks.map(leftOfK);
  check(`the list: one row per known conversation (${rows.length}), «By time left» pressed, ascending, expired last, the unknown one absent`,
    rows.length === truth.known && (await evalJs(`document.querySelector('.warmth-list .wl-sort')?.getAttribute('aria-pressed')`)) === 'true' && !ks.includes(7) && gateOf(lefts.every((x, i) => i === 0 || x >= lefts[i - 1])) && verdictOf(rows.every((r) => r.band)), { ks, lefts: lefts.map((x) => (x > 1e11 ? 'expired' : Math.round(x / 1000))) });
  check('…each row says its time («N min left» / «Expired»)', verdictOf(rows.every((r) => /^\d+ min left$|^Expired$/.test(r.left))), rows.map((r) => r.left));
  // r5: the hue on the marks, legibility on the words — a live row's words = its tier's 50 % mix toward --text, its band the raw hue
  const INK = `(() => { const pr = document.createElement('span'); document.body.appendChild(pr); const at = (v) => { pr.style.color = v; return getComputedStyle(pr).color; };
    const out = [...document.querySelectorAll('.warmth-list .overlap-switcher-item')].map((it) => { const l = it.querySelector(':scope > .wl-left'), b = it.querySelector(':scope > .wl-band'); const t = l && l.getAttribute('data-warmth-tier');
      return { tier: t, words: l ? getComputedStyle(l).color : null, band: b && b.getAttribute('data-warmth-tier') ? getComputedStyle(b, '::before').backgroundColor : null,
        want: t ? at('color-mix(in srgb, var(--warmth-' + t + ') 50%, var(--text))') : at('var(--text-dim)'), raw: t ? at('var(--warmth-' + t + ')') : null }; });
    pr.remove(); return out; })()`;
  for (const th of ['dark', 'light']) {
    await theme(th); await sleep(120);
    const ink = await evalJs(INK), live = ink.filter((r) => r.tier), dead = ink.filter((r) => !r.tier);
    check(`r5 (${th}): a live row's words compute its tier's 50 % mix toward --text — never the raw hue its band wears; an «Expired» row's words stay --text-dim`,
      live.length >= 3 && new Set(live.map((r) => r.tier)).size >= 2 && gateOf(live.every((r) => sameInk(r.words, r.want) && !sameInk(r.words, r.raw) && sameInk(r.band, r.raw))) && dead.length >= 1 && verdictOf(dead.every((r) => sameInk(r.words, r.want))), ink);
  }
  await theme('dark');
  await bothThemes('A-desktop-12-summary-list');
  await click('.warmth-list .wl-sort');
  const g = await evalJs(ROWS(L));
  const order = await evalJs(`app.desktopManager.desktops.map((d) => d.id)`);
  const di = g.map((r) => order.indexOf(r.desk));
  check('one press groups the rows by desktop, in the desktops\' order', (await evalJs(`document.querySelector('.warmth-list .wl-sort')?.getAttribute('aria-pressed')`)) === 'false' && verdictOf(di.every((x, i) => x >= 0 && (i === 0 || x >= di[i - 1]))), di);
  await click('.warmth-list .wl-sort');
  const other = (await evalJs(ROWS(L))).find((r) => kOfSid(r.sid) === 8);
  const ok8 = await click(`.warmth-list .overlap-switcher-item[data-win-id="${other?.id}"]`);
  await waitFor(`app.desktopManager.activeDesktopId === ${J(DESKS.d2)} && app.sessions.get(app.wm.activeWindowId)?.sessionId === ${J(SIDS[8])}`, 8000);
  const went = await evalJs(`({ desk: app.desktopManager.activeDesktopId, active: app.sessions.get(app.wm.activeWindowId)?.sessionId || null })`);
  check('a row of a conversation on ANOTHER desktop switches there and raises it (the window list\'s own jump)', gateOf(ok8) && went.desk === DESKS.d2 && went.active === SIDS[8], { went, want: [DESKS.d2, SIDS[8]] });
  await evalJs(`app.desktopManager.switchTo(${J(DESKS.d1)})`); await sleep(600);
  await click('#taskbar-warmth'); await waitFor(`!!document.querySelector('.warmth-list .overlap-switcher-item')`, 3000);
  const a = await evalJs(ROWS(L)); await nextTick(1); const b = await evalJs(ROWS(L));
  check('reopened, one tick later: the band lengths moved, the row ORDER did not', gateOf(a.length) && a.map((r) => r.id).join() === b.map((r) => r.id).join() && verdictOf(a.some((r, i) => r.frac !== b[i].frac)), { a: a.map((r) => r.frac), b: b.map((r) => r.frac) });
  await evalJs(`document.querySelectorAll('[data-popover]').forEach((p) => p.remove()), 1`);
});

await step('⑧ the window list: a band per row, «By time left»', async () => {
  await click('#taskbar-status');
  await waitFor(`!!document.querySelector('.overlap-switcher .wl-head')`, 3000);
  const S = '.overlap-switcher:not(.warmth-list) > .overlap-switcher-item:not(.overlap-switcher-group):not(.overlap-switcher-other)';
  const rows = await evalJs(ROWS(S));
  // a group's host row sorts by its tabs' worst (the tile's rule): the least time left among its live tabs
  const keyOf = (r) => { const ks = (r.tabs && r.tabs.length > 1 ? r.tabs : [r.sid]).map(kOfSid).filter((k) => k >= 0); if (!ks.length) return Infinity; const l = ks.map(leftOfK).filter((x) => x < 1e11); return l.length ? Math.min(...l) : Math.min(...ks.map(leftOfK)); };
  const lefts = rows.map(keyOf);
  check(`every active-desktop row carries a band and its id; «By time left» pressed; ascending (expired, then unknown last) — ${rows.length} rows`,
    rows.length > 0 && gateOf(rows.every((r) => r.band && r.id)) && (await evalJs(`document.querySelector('.overlap-switcher .wl-sort')?.getAttribute('aria-pressed')`)) === 'true' && verdictOf(lefts.every((x, i) => i === 0 || x >= lefts[i - 1])), { lefts: lefts.map((x) => (x === Infinity ? 'unknown' : x > 1e11 ? 'expired' : Math.round(x / 1000))) });
  await bothThemes('A-desktop-10-window-list');
  await click('.overlap-switcher .wl-sort');
  const plain = await evalJs(ROWS(S));
  const creation = await evalJs(`(() => { const a = app.desktopManager.activeDesktopId; return [...app.wm.windows].filter(([id, w]) => !(w._tabChain && w._tabChain.tabs[0] !== id) && !(a && w._desktopId && w._desktopId !== a)).map(([id]) => id); })()`);
  check('one press returns the rows to the creation order', plain.map((r) => r.id).join() === creation.join(), { plain: plain.map((r) => r.id), creation });
  await click('.overlap-switcher .wl-sort');
  // r2 (H1): a «name — /path» title (≥ 40 characters) never pushes a row's words past its edge — the label shrinks
  if (!(await evalJs(`!!document.querySelector('.overlap-switcher-group.open')`))) await click('.overlap-switcher-group');
  await waitFor(`!!document.querySelector('.overlap-switcher-other .wl-left')`, 3000);
  const EDGE = `[...document.querySelectorAll('.overlap-switcher:not(.warmth-list) > .overlap-switcher-item:not(.overlap-switcher-group)')].map((r) => { const l = r.querySelector(':scope > .wl-left'), lab = r.querySelector(':scope > .wl-name'), rr = r.getBoundingClientRect(), lr = l ? l.getBoundingClientRect() : null;
    return { id: r.dataset.winId, other: r.classList.contains('overlap-switcher-other'), sid: app.sessions.get(r.dataset.winId)?.sessionId || app._warmth?.held.get(r.dataset.winId)?.id || null, title: lab ? lab.textContent : null, words: l ? l.textContent : null, wordsW: lr ? Math.round(lr.width) : 0, past: lr ? Math.round((lr.right - (rr.left + r.clientLeft + r.clientWidth)) * 10) / 10 : null, cut: lab ? lab.scrollWidth > lab.clientWidth : null }; })`;
  const long = (rows) => rows.filter((r) => r.title && r.title.length >= 40 && r.title.includes('/') && kOfSid(r.sid) >= 0 && WANT[kOfSid(r.sid)] !== 'unknown');
  const e1 = long(await evalJs(EDGE));
  check(`H1: every row whose title is a «name — /path» (≥ 40 characters; ${e1.length} rows, ${e1.filter((r) => r.other).length} under «Other desktops») keeps its words whole inside the row — the label ends in an ellipsis`,
    e1.length >= 6 && gateOf(e1.some((r) => r.other)) && verdictOf(e1.every((r) => r.words && r.wordsW > 0 && r.past <= 0.5 && r.cut)), e1.map((r) => [r.title.length, r.words, r.past, r.cut]));
  await bothThemes('A-desktop-10-window-list-others');
  await evalJs(`(() => { const s = document.createElement('style'); s.id = '__red'; s.textContent = '.overlap-switcher-item > .wl-name { flex: 0 0 auto !important; min-width: auto !important; }'; document.head.appendChild(s); return 1; })()`);
  const e2 = long(await evalJs(EDGE));
  await evalJs(`document.getElementById('__red').remove(), 1`);
  check('RED: the shrink rule undone by a planted style ⇒ the probe sees the words pushed past the row\'s edge', e2.length > 0 && verdictOf(e2.some((r) => r.past > 0.5)), e2.map((r) => r.past));
  // r2 (H2): an «Other desktops» row of a tab GROUP = the group's worst, never its host's alone (r1 painted the host)
  const grp = await evalJs(`[${J(SIDS[9])}, ${J(SIDS[11])}].map((sid) => { const r = [...document.querySelectorAll('.overlap-switcher-other')].find((x) => (app.sessions.get(x.dataset.winId)?.sessionId || app._warmth?.held.get(x.dataset.winId)?.id) === sid); if (!r) return { sid, row: false };
    const id = r.dataset.winId, built = app.wm.windows.has(id), tabs = built ? (app.wm.windows.get(id)._tabChain?.tabs || []) : (app._warmth.heldChains.get(id) || []);
    return { row: true, built, tabs: tabs.length, tier: r.querySelector(':scope > .wl-band')?.getAttribute('data-warmth-tier') || null, words: r.querySelector(':scope > .wl-left')?.textContent || '', own: app._warmth.byId.get(sid)?.tier || null }; })`);
  check('H2: an «Other desktops» row of a tab GROUP = its group\'s worst — d2\'s group BUILT: late, d3\'s HELD: mid (each host alone is fresh: what r1 painted)',
    gateOf(grp[0]?.row) && gateOf(grp[0].built) && grp[0].tabs === 2 && grp[0].tier === 'late' && grp[0].own === 'fresh' && gateOf(grp[1]?.row) && !grp[1].built && grp[1].tabs === 2 && grp[1].tier === 'mid' && grp[1].own === 'fresh', grp);
  const pq = await evalJs(PREVIEWS);
  const sqOf = (k) => (pq.previews || []).flatMap((x) => x.squares).find((q) => q.sid === SIDS[k]);
  const drawn = (ks) => ks.map(sqOf).filter(Boolean);
  check('…and the groups\' squares take the group\'s worst: d2 (built) late, d3 (held) mid — the host\'s square too (its own tier fresh)',
    !!sqOf(9) && !!sqOf(11) && gateOf(drawn([8, 9]).every((q) => q.tier === 'late')) && verdictOf(drawn([10, 11]).every((q) => q.tier === 'mid')), [8, 9, 10, 11].map((k) => sqOf(k)?.tier || 'no square'));
  await click('.overlap-switcher-group'); // folded again, as the list opens by default
  await evalJs(`document.querySelectorAll('[data-popover]').forEach((p) => p.remove()), 1`);
});

await step('⑧b the switcher\'s «+N» room at its boundary (r2 H4): whole tiles with warmth on and off', async () => {
  const TF = await import(path.join(repo, 'src/lib/taskbar-fit.js'));
  const keep = PLAN_K; // plan() makes its argument THE plan — the matrix is put back by name at the end
  plan({ ...keep, 5: { agoMs: M(55) }, 6: { agoMs: M(56) }, 7: { agoMs: M(57) } }); await nextTick(2); // the strip's tail critical ⇒ the chip's long form
  // a sixth tile (a Files window, no warmth) at the strip's end: at the warm budget's boundary the five tiles alone fit whole and
  // no chip shows — with six, a critical tile is hidden there and the chip says so (the case the budget is for)
  const before = await evalJs(`[...app.wm.windows.keys()]`);
  await evalJs(`(app.openFileExplorer(${J(CWD)}), 1)`); await sleep(900);
  const extra = (await evalJs(`[...app.wm.windows.keys()]`)).filter((id) => !before.includes(id));
  const FIT = `(() => { const root = document.getElementById('desktop-previews'), c = document.getElementById('taskbar-overflow'), s = document.getElementById('taskbar-items');
    const tiles = [...s.children].filter((e) => e.classList.contains('taskbar-item')), ids = (c && !c.hidden && c._hiddenIds) || [];
    return { form: root.classList.contains('desktop-previews-compact') ? 'compact' : 'full', tiles: tiles.length, whole: tiles.length - ids.length, chip: c && !c.hidden ? { text: c.textContent, w: Math.round(c.getBoundingClientRect().width * 10) / 10, box: c.classList.contains('warmth-box') } : null, strip: Math.round(s.getBoundingClientRect().width), bar: document.getElementById('taskbar').clientWidth, mobile: !!app.isMobile }; })()`;
  const at = async (w) => { await device(w, 700); await sleep(450); return evalJs(FIT); };
  // the narrowest DESKTOP-class viewport judged 'full' (a phone-class page has no taskbar: it counts as not full here)
  const full = (f) => !f.mobile && f.bar > 0 && f.form === 'full';
  const boundary = async () => { let lo = 600, hi = 2400; if (!full(await at(hi))) return { w: null }; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (full(await at(mid))) hi = mid; else lo = mid; } await at(hi); await sleep(500); return { w: hi, ...(await evalJs(FIT)) }; };
  // the chip's longest forms: the dot + «+88 · 88 …» in en / zh / ja (the dictionaries' own words), measured as the chip draws them
  const word = (lang, key) => { if (lang === 'en') return key; const l = fs.readFileSync(path.join(repo, `src/lib/i18n-${lang}.js`), 'utf8').split('\n').find((x) => x.trim().startsWith(J(key) + ':')); return l ? JSON.parse(l.trim().slice(J(key).length + 1).trim().replace(/,$/, '')) : null; };
  const LONG = ['en', 'zh', 'ja'].flatMap((lang) => ['+{n} · {k} critical', '+{n} · {k} expired'].map((key) => ({ lang, s: String(word(lang, key)).replace('{n}', '88').replace('{k}', '88') })));
  const forms = await evalJs(`(() => { const c = document.getElementById('taskbar-overflow'); const m = (html) => { const x = c.cloneNode(false); x.removeAttribute('id'); x.classList.remove('warmth-box'); x.hidden = false; x.innerHTML = html; c.parentNode.appendChild(x); const w = Math.round(x.getBoundingClientRect().width * 10) / 10; x.remove(); return w; };
    const dot = '<span class="wsum-dot" data-warmth-tier="critical" aria-hidden="true"></span>'; return { plain88: m('+88'), forms: ${J(LONG)}.map((f) => ({ ...f, w: m(dot + f.s) })) }; })()`);
  const longest = Math.max(...forms.forms.map((f) => f.w));
  const on = await boundary();
  await evalJs(`app.settings.set('desktop.cacheWarmth', false), 1`); await sleep(1300); await nextTick(1);
  const off = await boundary();
  await evalJs(`app.settings.set('desktop.cacheWarmth', true), 1`); await sleep(1300); await nextTick(1);
  await waitFor(`!!app._warmth?.drawn && !!document.getElementById('taskbar-warmth')`, 12000); // drawn again before the RED below
  console.log(`    the switcher's boundary (the narrowest viewport judged 'full', 4 desktops): ON ${J(on)} · OFF ${J(off)}`);
  console.log(`    the «+N» chip's forms (px, the natural box): plain «+88» ${forms.plain88}; ${forms.forms.map((f) => `${f.lang} «${f.s}» ${f.w}`).join('; ')} — the longest ${longest}; the constant box OVERFLOW_CHIP_WARM_BOX_PX = ${TF.OVERFLOW_CHIP_WARM_BOX_PX}; its room OVERFLOW_CHIP_WARM_PX = ${TF.OVERFLOW_CHIP_WARM_PX}`);
  check(`H4: at the switcher's boundary the strip keeps ≥ STRIP_MIN_TILES (${TF.STRIP_MIN_TILES}) whole tiles — warmth ON (${on.w} px: ${on.whole} whole, the chip «${on.chip && on.chip.text}» ${on.chip && on.chip.w} px) and OFF (${off.w} px: ${off.whole} whole, «${off.chip && off.chip.text}»)`,
    extra.length === 1 && gateOf(on.w) && gateOf(off.w) && on.form === 'full' && off.form === 'full' && on.whole >= TF.STRIP_MIN_TILES && off.whole >= TF.STRIP_MIN_TILES && !!on.chip && !!off.chip, { on, off, extra });
  check(`…every warm form fits the constant box whole (the longest ${longest} ≤ OVERFLOW_CHIP_WARM_BOX_PX ${TF.OVERFLOW_CHIP_WARM_BOX_PX} ≤ it + 2), and the room the verdict budgets is that box + its gaps (OVERFLOW_CHIP_WARM_PX ${TF.OVERFLOW_CHIP_WARM_PX})`,
    longest <= TF.OVERFLOW_CHIP_WARM_BOX_PX && TF.OVERFLOW_CHIP_WARM_BOX_PX <= longest + 2 && TF.OVERFLOW_CHIP_WARM_PX >= TF.OVERFLOW_CHIP_WARM_BOX_PX + 3 + (TF.STRIP_MIN_TILES - 1) * 2, forms);
  // r3: THE WORST CASE IS THE CASE — at the ON boundary the chip's box is the constant box, whatever it says there; RED: a
  // chip planted wider than the budget ⇒ the probe counts fewer whole tiles
  if (on.w) {
    check(`…at the ON boundary the shown chip's box IS the constant box (${on.chip && on.chip.w} px = ${TF.OVERFLOW_CHIP_WARM_BOX_PX}) and the strip keeps ${on.whole} ≥ ${TF.STRIP_MIN_TILES} whole tiles (the strip ${on.strip} px)`,
      !!on.chip && gateOf(on.chip.box) && Math.abs(on.chip.w - TF.OVERFLOW_CHIP_WARM_BOX_PX) <= 0.5 && on.whole >= TF.STRIP_MIN_TILES, on);
    await device(on.w, 700); await sleep(500);
    await evalJs(`(() => { const s = document.createElement('style'); s.id = '__red'; s.textContent = '#taskbar-overflow { min-width: ${TF.OVERFLOW_CHIP_WARM_PX + 120}px !important; }'; document.head.appendChild(s); return 1; })()`);
    await sleep(500); const r = await evalJs(FIT);
    await evalJs(`document.getElementById('__red').remove(), 1`);
    check(`RED: a chip planted ${TF.OVERFLOW_CHIP_WARM_PX + 120} px wide at the ON boundary ⇒ the probe counts fewer than ${TF.STRIP_MIN_TILES} whole tiles (${r.whole})`, r.whole < TF.STRIP_MIN_TILES, r);
    await sleep(400);
    const fb = await evalJs(`(() => { const r = document.getElementById('taskbar').getBoundingClientRect(); return { x: 0, y: r.top - 4, width: innerWidth, height: r.height + 4 }; })()`);
    await bothThemes('A-desktop-12-plusN-boundary', fb);
  }
  await evalJs(`(() => { for (const id of ${J(extra)}) app.wm.closeWindow(id); return 1; })()`); await sleep(400);
  plan(keep); await device(1280, 800); await sleep(600); await nextTick(2);
});

await step('⑤ (cont.) eight desktops at 1100 × 700 fold the previews: the button\'s ring = the worst across all', async () => {
  await evalJs(`(() => { const dm = app.desktopManager; for (let i = 0; i < 4; i++) dm.createDesktop(); dm.switchTo(${J(DESKS.d1)}); return dm.desktops.length; })()`);
  await device(1100, 700); await sleep(800); await nextTick(1);
  const p = await evalJs(PREVIEWS);
  check(`8 desktops at 1100 px ⇒ the compact button; its ring = the worst live tier on every desktop (critical) — form ${p.form}`, p.form === 'compact' && p.button === 'critical', { form: p.form, button: p.button });
  const r = await evalJs(`(() => { const r = document.getElementById('taskbar').getBoundingClientRect(); return { x: 0, y: r.top - 4, width: innerWidth, height: r.height + 4 }; })()`);
  await bothThemes('A-desktop-12-compact-1100', r);
});

await step('⑪ scale and cost: the pass time, and no timer from a warmth function', async () => {
  await evalJs(`document.querySelectorAll('[data-popover]').forEach((p) => p.remove()), 1`);
  const state = await evalJs(`({ wins: app.wm.windows.size, desks: app.desktopManager.desktops.length, group: [...app.wm.windows.values()].some((w) => w._tabChain && w._tabChain.tabs.length >= 4), compact: document.getElementById('desktop-previews').classList.contains('desktop-previews-compact'), known: app._warmth.byId.size })`);
  await evalJs(`(window.__wc.hits = [], window.__wc.on = true, 1)`);
  const ms = [];
  for (let i = 0; i < 3; i++) { await nextTick(1); ms.push(await evalJs(`app._warmth.passMs`)); }
  const hits = await evalJs(`(window.__wc.on = false, window.__wc.hits.slice())`);
  const per = Math.max(...ms) / Math.max(1, state.known);
  console.log(`    the heaviest state ${J(state)}: passMs over 3 ticks = ${ms.map((x) => x.toFixed(2)).join(' / ')} ms — EXTRAPOLATION ×150 conversations (linear in the conversations, userW's scale): ≈ ${(per * 150).toFixed(1)} ms per 5 s tick`);
  check(`the heaviest state (14 conversations, 8 desktops, a group, the compact form): one pass ≤ 50 ms on every tick (${ms.map((x) => x.toFixed(2)).join(' / ')} ms)`, state.desks === 8 && gateOf(state.group) && gateOf(state.compact) && ms.length === 3 && verdictOf(ms.every((x) => typeof x === 'number' && x < 50)), { state, ms });
  check('over three ticks (no popover open) NO setTimeout / setInterval / requestAnimationFrame came from a warmth-chrome.js function', hits.length === 0, hits);
  await evalJs(`(window.__wc.hits = [], window.__wc.on = true, 1)`);
  const c = await evalJs(`(() => { function noteWarmthAnswerControl() { requestAnimationFrame(() => {}); } noteWarmthAnswerControl(); window.__wc.on = false; return window.__wc.hits.slice(); })()`);
  check('…CONTROL: a planted noteWarmthAnswerControl() calling requestAnimationFrame once raises the census by exactly 1 (subtracted: 0)', c.length === 1 && gateOf(/noteWarmthAnswerControl/.test(c[0])) && c.length - 1 === 0, c);
  await bothThemes('A-desktop-12-heavy');
});

await step('⑩ off and on, live (the hub\'s answer is the switch)', async () => {
  await device(1100, 700); await sleep(500);
  await evalJs(`(window.__offMut = { n: 0, on: false, recs: [] }, new MutationObserver((rs) => { if (!window.__offMut.on) return; for (const r of rs) { const t = r.target;
    const hit = (r.type === 'attributes' && (/^data-warmth/.test(r.attributeName) || (r.attributeName === 'style' && String(t.getAttribute?.('style') || '').includes('--warmth')) || (r.attributeName === 'title' && t.hasAttribute?.('data-warmth-tip'))))
      || (r.type === 'childList' && [...r.addedNodes, ...r.removedNodes].some((n) => n.nodeType === 1 && (n.matches('.tab-warmth, .warmth-ring, .wl-band, .wl-left, .sess-warmth, .sess-warmth-left, .wsum-dot, #taskbar-warmth') || !!n.querySelector?.('.tab-warmth, .warmth-ring, .wsum-dot'))));
    if (hit) { window.__offMut.n++; if (window.__offMut.recs.length < 5) window.__offMut.recs.push(r.type + ':' + (r.attributeName || '') + ':' + (t.className?.baseVal ?? t.className)); } } }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeOldValue: false }), 1)`);
  const MARKS = `document.querySelectorAll('[data-warmth-tier], .tab-warmth, .warmth-ring, .sess-warmth, .wl-band, #taskbar-warmth, [data-warmth-tip], [data-warmth-words]').length`;   // r13284: a tab's words (data-warmth-words) are warmth's mark too
  check('on: marks are drawn', (await evalJs(MARKS)) > 0, await evalJs(MARKS));
  await evalJs(`app.settings.set('desktop.cacheWarmth', false), 1`);
  await sleep(1300); await nextTick(1);
  check('OFF (app.settings.set, no reload): zero marks — no tier, band, ring, phone band, summary chip or warmth title left', (await evalJs(MARKS)) === 0, await evalJs(`[...document.querySelectorAll('[data-warmth-tier], .tab-warmth, .warmth-ring, #taskbar-warmth, [data-warmth-tip]')].slice(0, 5).map((e) => e.className?.baseVal ?? e.className)`));
  const chip = await evalJs(`(() => { const c = document.getElementById('taskbar-overflow'); return c ? { text: c.textContent, n: (c._hiddenIds || []).length, dot: !!c.querySelector('.wsum-dot'), shown: !c.hidden, box: c.classList.contains('warmth-box') } : null; })()`);
  check(`…the «+N» chip reads exactly «+N» («${chip && chip.text}») in its own box again (no constant box)`, gateOf(chip) && chip.text === '+' + chip.n && !chip.dot && !chip.box, chip);
  await evalJs(`(window.__offMut.on = true, 1)`);
  await nextTick(2);
  const mut = await evalJs(`(window.__offMut.on = false, window.__offMut)`);
  check('…a MutationObserver over the next two ticks records ZERO warmth mutations (off = nothing computed, nothing drawn)', mut.n === 0, mut);
  RW.failNext = 1; await nextTick(1); await sleep(300);
  check('…a FAILED poll draws nothing (it never re-derives from the forgotten ON answer)', (await evalJs(MARKS)) === 0 && RW.failNext === 0, await evalJs(MARKS));
  await click('#taskbar-status');
  await waitFor(`!!document.querySelector('.overlap-switcher .overlap-switcher-item')`, 3000);
  const wl = await evalJs(`(() => { const p = document.querySelector('.overlap-switcher'); return { head: !!p.querySelector('.wl-head'), band: !!p.querySelector('.wl-band, .wl-left'), name: !!p.querySelector('.wl-name'), ids: [...p.querySelectorAll(':scope > .overlap-switcher-item:not(.overlap-switcher-group):not(.overlap-switcher-other)')].filter((r) => r.dataset.winId).length }; })()`);
  check('…the window list is as before: no head row, no band, no shrinking label, no data-win-id on the active-desktop rows', !wl.head && !wl.band && !wl.name && wl.ids === 0, wl);
  await evalJs(`document.querySelectorAll('[data-popover]').forEach((p) => p.remove()), 1`);
  const off8 = {}; for (const [w, h] of [[1280, 800], [1100, 700]]) { await device(w, h); await sleep(700); const q = await evalJs(PREVIEWS); off8[`off-${w}`] = { form: q.form, chip: q.chip }; }
  console.log('    warmth OFF — the switcher form and «+N» (8 desktops now): ' + J(off8));
  // ⑫ the settings row, drawn: Settings → Window shows it, OFF now (the person's flip a moment ago — the default is off)
  await device(1280, 800); await sleep(500);
  await evalJs(`(app._settingsUI.open({ category: 'Window' }), 1)`);
  await waitFor(`[...document.querySelectorAll('.settings-window *')].some((e) => e.childElementCount === 0 && e.textContent.trim() === 'Prompt-cache warmth on conversation boxes')`, 5000);
  const row = await evalJs(`(() => { const lab = [...document.querySelectorAll('.settings-window *')].find((e) => e.childElementCount === 0 && e.textContent.trim() === 'Prompt-cache warmth on conversation boxes'); if (!lab) return null; let r = lab; for (let i = 0; i < 5 && r && !r.querySelector('input[type=checkbox]'); i++) r = r.parentElement; const cb = r?.querySelector('input[type=checkbox]'); lab.scrollIntoView({ block: 'center' }); return { found: true, on: cb ? cb.checked : null, desc: /no request and no timer/.test(r?.textContent || '') }; })()`);
  check('⑫ Settings → Window draws the row «Prompt-cache warmth on conversation boxes» with its description; it reads OFF now', gateOf(row) && gateOf(row.found) && row.on === false && verdictOf(row.desc), row);
  await bothThemes('A-desktop-11-settings-row');
  await evalJs(`(() => { for (const w of [...app.wm.windows.values()]) if (w.type === 'settings') app.wm.closeWindow(w.id); return 1; })()`);
  await evalJs(`app.settings.set('desktop.cacheWarmth', true), 1`);
  await sleep(1300); await nextTick(1);
  check('ON again: the marks return on the next tick, with no reload', (await evalJs(MARKS)) > 0 && (verdictOf(await evalJs(`!!document.getElementById('taskbar-warmth')`))), await evalJs(MARKS));
});

await step('⑫ the theme editor\'s «Cache warmth» rows (opened through the product\'s door: ⚙ → Appearance → ✎)', async () => {
  await click('#btn-global-settings');
  await waitFor(`!!document.querySelector('.global-settings-popover')`, 3000);
  const head = await evalJs(`(() => { const e = [...document.querySelectorAll('.global-settings-popover *')].find((x) => x.childElementCount <= 2 && /^Appearance/.test(x.textContent.trim()) && x.closest('[role=menuitem], button, .gear-row, .menu-item, div')); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  if (head) { await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: head.x, y: head.y }); for (const type of ['mousePressed', 'mouseReleased']) await cdp('Input.dispatchMouseEvent', { type, x: head.x, y: head.y, button: 'left', clickCount: 1 }); }
  await waitFor(`!!document.querySelector('button[title="Theme Editor"]')`, 3000);
  await click('button[title="Theme Editor"]');
  const opened = await waitFor(`!!document.querySelector('.theme-editor-name')`, 5000);
  const rows = opened ? await evalJs(`[...document.querySelectorAll('*')].filter((e) => e.childElementCount === 0 && /^--warmth-(fresh|mid|late|critical|expired)$|^(Fresh|Mid|Late|Critical|Expired)/.test(e.textContent.trim()) && e.closest('.theme-editor, [class*=theme-editor]')).map((e) => e.textContent.trim()).slice(0, 12)`) : [];
  const group = opened ? await evalJs(`[...document.querySelectorAll('*')].some((e) => e.childElementCount === 0 && e.textContent.trim() === 'Cache warmth')`) : false;
  check('the theme editor opens through ⚙ → Appearance → ✎, and lists the «Cache warmth» group', gateOf(opened) && verdictOf(group), { head, opened, group, rows });
  const seeded = opened ? await evalJs(`(() => { const g = [...document.querySelectorAll('.theme-editor-group-label')].find((l) => l.textContent.trim() === 'Cache warmth'); return g ? [...g.parentElement.querySelectorAll('.theme-editor-row')].map((r) => r.querySelector('.theme-editor-text')?.value ?? null) : null; })()`) : null;
  check('r5: its five rows start as the raw-hue derivations (var(--green) · var(--blue, #3b82f6) · var(--yellow) · var(--red) · the dim text at 45 %)',
    JSON.stringify(seeded) === JSON.stringify(['var(--green)', 'var(--blue, #3b82f6)', 'var(--yellow)', 'var(--red)', 'color-mix(in srgb, var(--text-dim) 45%, transparent)']), seeded);
  // the shot: the ⚙ menu closed, the «Cache warmth» group scrolled into the editor's view
  await evalJs(`(() => { document.querySelectorAll('.global-settings-popover').forEach((p) => p.remove()); const h = [...document.querySelectorAll('*')].find((e) => e.childElementCount === 0 && e.textContent.trim() === 'Cache warmth'); h?.scrollIntoView({ block: 'start' }); return !!h; })()`);
  await sleep(300);
  await bothThemes('A-desktop-11-theme-editor');
  await evalJs(`(() => { document.querySelectorAll('[data-popover]').forEach((p) => p.remove()); for (const w of [...app.wm.windows.values()]) if (w.type === 'theme-editor' || /theme/i.test(w.type)) app.wm.closeWindow(w.id); document.querySelector('.theme-editor-close, .theme-editor .close')?.click(); return 1; })()`);
});

await step('⑬ the reasoned unknown and the provenance, through the REAL road (lane cache-warmth-compact, amendment 1): a /compact, a conversation with no request, a response that states its cache', async () => {
  // three conversations of their own (never in SIDS: the earlier legs' geometry and the phone's census stay as they were)
  const ws = new WebSocket(`ws://127.0.0.1:${PORT}/ws`); const frames = [];
  await new Promise((r) => ws.on('open', r)); ws.on('message', (d) => { try { frames.push(JSON.parse(String(d))); } catch { } });
  const mk = async (tag, name, extra = {}) => { ws.send(J({ type: 'create', backend: 'claude', mode: 'chat', cwd: CWD, reqId: tag, sessionName: name, ...extra })); for (let i = 0; i < 100; i++) { const f = frames.find((m) => m?.type === 'created' && m.reqId === tag); if (f) return f.sessionId; await sleep(100); } return null; };
  const say = async (sid, text) => { ws.send(J({ type: 'chat-input', sessionId: sid, text })); await sleep(700); };
  const X = await mk('cw-x', 'compacted 15'), Y = await mk('cw-y', 'no request 16'), Z = await mk('cw-z', 'cache facts 17');
  // round 2 (C): a RESUMED conversation (history before this hub saw it) that runs no turn here
  const R = await mk('cw-r', 'resumed 18', { resume: true, resumeId: 'cwarm-history-18', ignoreNoConvo: true });
  check('⑬ setup: four more stub conversations over the hub\'s ws (one of them a resume)', !!(X && Y && Z && R), [X, Y, Z, R]);
  await sleep(300);
  await say(X, 'Pull this week\'s numbers together'); await say(Z, 'Pull this week\'s numbers together #cache');
  await say(X, '/compact'); // the stub answers with the real capture's compaction (status compacting → success → compact_boundary → the summary's user record → «Compacted» → result)
  const winS = (sid) => `[...app.wm.windows.values()].find((w) => app.sessions.get(w.id)?.sessionId === ${J(sid)})`;
  const barS = (sid) => `(() => { const w = ${winS(sid)}; if (!w) return null; const bar = w.titleBar, cs = getComputedStyle(bar, '::before'); const width = cs.content === 'none' || cs.display === 'none' ? 0 : (parseFloat(cs.width) || 0);
    const ring = document.querySelector('#taskbar-items .taskbar-item[data-win-id="' + w.id + '"] .warmth-ring');
    return { tier: bar.getAttribute('data-warmth-tier'), band: width > 0.5, title: bar.getAttribute('title'), tip: bar.hasAttribute('data-warmth-tip'), ring: !!ring }; })()`;
  const attachS = async () => { for (const [sid, name] of [[X, 'compacted 15'], [Y, 'no request 16'], [Z, 'cache facts 17'], [R, 'resumed 18']]) if (!(await evalJs(`!!${winS(sid)}`))) await evalJs(`(app.attachSession(${J(sid)}, ${J(name)}, ${J(CWD)}, { mode: 'chat', backend: 'claude' }), 1)`);
    await waitFor(`${J([X, Y, Z, R])}.every((s) => !![...app.wm.windows.values()].find((w) => app.sessions.get(w.id)?.sessionId === s))`, 20000); await sleep(300); };
  await attachS(); await nextTick(2);
  const raw = RW.lastRaw && RW.lastRaw.warmth;
  check('⑬ THE ROAD: the hub\'s own answer sends the compacted conversation as a REASONED unknown (`unknown: compacted`, no instant), the never-asked one as `no-request`, and the cache-stating one with its provenance (`ttlSource: record`, created 17000) — RED on 749aa7bf9',
    !!raw && gateOf(raw[X]) && raw[X].unknown === 'compacted' && raw[X].lastRequestAt === null && gateOf(raw[Y]) && raw[Y].unknown === 'no-request' && gateOf(raw[Z]) && raw[Z].ttlSource === 'record' && raw[Z].cacheObserved === 'created' && raw[Z].cacheCreatedTokens === 17000,
    raw && { X: raw[X], Y: raw[Y], Z: raw[Z] });
  const e = { X: await evalJs(barS(X)), Y: await evalJs(barS(Y)), Z: await evalJs(barS(Z)), R: await evalJs(barS(R)) };
  check('⑬ THE PIN (en): the reasoned unknowns draw NOTHING — no band, no tier, no ring — and the bar\'s hover says why: «Cache reset — the conversation was compacted», «Cache: unknown — no request yet»',
    gateOf(e.X) && !e.X.band && !e.X.tier && !e.X.ring && e.X.title === 'Cache reset — the conversation was compacted' && gateOf(e.X.tip) && gateOf(e.Y) && !e.Y.band && !e.Y.tier && !e.Y.ring && e.Y.title === 'Cache: unknown — no request yet', e);
  check('⑬ THE PIN (en): a response that stated its cache is a projection that says so — «Cache: about 60 min left — projected from the 1-hour cache of the last request (wrote 17k tokens at HH:MM)», the band drawn',
    gateOf(e.Z) && gateOf(e.Z.band) && e.Z.tier === 'fresh' && verdictOf(/^Cache: about (59|60) min left — projected from the 1-hour cache of the last request \(wrote 17k tokens at \d\d:\d\d\)$/.test(e.Z.title || '')), e.Z);
  check('⑬ THE PIN (round 2, C — words that are true): a RESUMED conversation that ran no turn here is sent `unseen` and says «Cache: unknown — the time of its last request is not known» — never «no request yet» (only the conversation this hub started says that); nothing drawn',
    !!raw && gateOf(raw[R]) && raw[R].unknown === 'unseen' && gateOf(e.R) && !e.R.band && !e.R.tier && !e.R.ring && e.R.title === 'Cache: unknown — the time of its last request is not known' && gateOf(e.Y) && e.Y.title === 'Cache: unknown — no request yet', { raw: raw && raw[R], R: e.R });
  const chip = await evalJs(`(() => { const c = document.getElementById('taskbar-warmth'); return c ? c.textContent.trim() : null; })()`);
  const rowsS = await evalJs(`(() => { const ids = ${J([X, Y])}.map((s) => { const w = ${'[...app.wm.windows.values()]'}.find((x) => app.sessions.get(x.id)?.sessionId === s); return w && w.id; }); return ids.filter(Boolean); })()`);
  await shot('A-desktop-13-reasoned-unknown-dark');
  for (const [lang, wantX, wantY, reZ, wantR] of [['zh', '缓存已重置 — 对话已压缩', '缓存：未知 — 还没有请求', /^缓存还剩约 (59|60) 分钟 — 按上次请求的1 小时缓存推算（\d\d:\d\d 写入 17k tokens）$/, '缓存：未知 — 不知道上次请求的时间'],
    ['ja', 'キャッシュはリセット — 会話が圧縮されました', 'キャッシュ: 不明 — まだリクエストなし', /^キャッシュ残り約 (59|60) 分 — 前回リクエストの1 時間キャッシュから推定（\d\d:\d\d に 17k トークン書き込み）$/, 'キャッシュ: 不明 — 前回のリクエストの時刻が分かりません']]) {
    const { identifier } = await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('vibespace.lang', ${J(lang)}); } catch {}` });
    await load(1280, 800); await attachS(); await nextTick(1);
    const b = { X: await evalJs(barS(X)), Y: await evalJs(barS(Y)), Z: await evalJs(barS(Z)), R: await evalJs(barS(R)) };
    check(`⑬ (${lang}, after a reload): «${wantX}», «${wantY}», the resumed one «${wantR}» — nothing drawn; the provenance sentence translated`, gateOf(b.X) && !b.X.band && b.X.title === wantX && gateOf(b.Y) && !b.Y.band && b.Y.title === wantY && gateOf(b.Z) && gateOf(b.Z.band) && gateOf(reZ.test(b.Z.title || '')) && gateOf(b.R) && !b.R.band && b.R.title === wantR, b);
    if (lang === 'ja') {
      // the new context's first request ends the reset — through the same real road
      await say(X, 'Go on from the summary #cache'); await nextTick(2);
      const a = await evalJs(barS(X)), rawA = RW.lastRaw && RW.lastRaw.warmth && RW.lastRaw.warmth[X];
      check('⑬ THE PIN (ja): the next request after the compaction ⇒ the band is back (fresh), the hover the projection from its record — the reset is over',
        gateOf(a) && gateOf(a.band) && a.tier === 'fresh' && gateOf(/^キャッシュ残り約 (59|60) 分 — 前回リクエストの1 時間キャッシュから推定（\d\d:\d\d に 17k トークン書き込み）$/.test(a.title || '')) && gateOf(rawA) && !rawA.unknown && rawA.lastRequestAt > 0, { a, rawA });
    }
    await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier });
  }
  check('⑬ …none of them is counted: the summary chip and the reasoned rows stay out of every count (the chip read before the reloads)', chip === null || !/\b17\b/.test(chip), { chip, rowsS });
  ws.close();
});

await step('⑨ the phone (390 × 844, touch): session rows and switcher rows', async () => {
  plan(PLAN_K);
  await load(390, 844, true);
  check('the phone class', verdictOf(await evalJs('app.isMobile')));
  await nextTick(2);
  await evalJs(`(app.sidebar.toggle?.(true), 1)`); await sleep(600);
  const cards = await evalJs(`[...document.querySelectorAll('.session-item-card')].filter((c) => c._webuiId && c.offsetParent).map((c) => { const b = c.querySelector(':scope > .sess-warmth'); const l = c.querySelector('.sess-warmth-left');
    return { sid: c._webuiId, band: !!b && parseFloat(getComputedStyle(b).width) > 0.5, w: b ? parseFloat(getComputedStyle(b).width) : 0, cw: c.clientWidth, frac: b ? parseFloat(b.style.getPropertyValue('--warmth-frac')) : null, tier: b?.getAttribute('data-warmth-tier') || null, words: l?.textContent || null, first: c.firstElementChild === b }; })`);
  const live = cards.filter((c) => c.band), exp = cards.find((c) => c.sid === SIDS[4]);
  check(`phone session rows: a live row carries the band (its first child, width ∝ frac ±2 px) and «N min left» (${live.length} live of ${cards.length} shown)`,
    live.length >= 3 && verdictOf(live.every((c) => c.first && near(c.w, c.cw * c.frac) && /^\d+ min left$/.test(c.words || ''))), cards.slice(0, 6));
  check('…an expired row says «Expired» with no band; the unknown row neither', gateOf(exp) && !exp.band && exp.words === 'Expired' && verdictOf((() => { const u = cards.find((c) => c.sid === SIDS[7]); return !u || (!u.band && !u.words); })()), { exp, unk: cards.find((c) => c.sid === SIDS[7]) });
  await bothThemes('A-phone-6-sessions');
  await evalJs(`(app.sidebar.toggle?.(false), 1)`); await sleep(400);
  await evalJs(`(app._mobileNav._showWindowSwitcher(), 1)`);
  await waitFor(`document.querySelectorAll('.mobile-win-switcher .mobile-win-row').length > 0`, 4000);
  const sw = await evalJs(`[...document.querySelectorAll('.mobile-win-switcher .mobile-win-row')].map((r) => { const b = r.querySelector(':scope > .sess-warmth'); return { sid: app.sessions.get(r.dataset.winId)?.sessionId || null, band: !!b && parseFloat(getComputedStyle(b).width) > 0.5, words: r.querySelector('.sess-warmth-left')?.textContent || null }; })`);
  const swk = sw.map((r) => kOfSid(r.sid));
  const wantOf = (k) => (WANT[k] !== undefined ? WANT[k] : 'live');
  const badRows = sw.filter((r) => { const k = kOfSid(r.sid); if (k < 0) return false; const want = wantOf(k);
    return want === 'unknown' ? (r.band || !!r.words) : want === 'expired' ? (r.band || r.words !== 'Expired') : !(r.band && /^\d+ min left$/.test(r.words || '')); });
  check(`the window switcher: one row per tab (the group's four are listed), each live row its band + words, an expired row «Expired» and no band, the unknown one neither`,
    gateOf([0, 2, 3, 4].every((k) => swk.includes(k))) && badRows.length === 0, { badRows, swk });
  await bothThemes('A-phone-6-switcher');
});

console.log(`\n  shots (${SHOT_LIST.length}): ${SHOT_LIST.map((f) => path.basename(f)).join(', ')}`);
check('no page error thrown during the walk', pageErrors.length === 0, pageErrors.slice(0, 4));
console.log(`\n${fail ? fail + ' FAILED (' + pass + ' passed)' : 'ALL PASS (' + pass + ')'}`);
process.exit(fail ? 1 : 0);
