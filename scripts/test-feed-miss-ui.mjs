#!/usr/bin/env node
// THE SEARCH FEED SAYS ITS STATE ONCE, IN THE BROWSER (lane lark-search-miss, owner 2026-10-11 「老有这个提示是咋回事
// 能根治吗？」 — the row said "搜索漏掉了 200 条中的 7 条 (3.5%) — 已恢复为每个会话单独检查" + a topic-check line, every
// cycle). Gate row `test-feed-miss-ui`, heavy tier — a real worktree server on the fake adapter WITH its change feed
// (VIBESPACE_CHANNELS_FAKE_FEED=1), the owner's measured state SEEDED into the feed row + its miss memo (6 `system`
// records + 1 `post` the search had not indexed yet), headless chrome, the UI in ZH:
//   ① the card's feed line is ONE quiet status line (no warning style) — the measurement restarted under the classified
//     rule says "（核实中）"; no separate topic-check line; the FACTS are its tooltip (the live numbers, the learned
//     overlap, the classes not counted, the last misses with their class, the topic checks 检查新话题 …)
//   ② GET /api/channels/adapters/fake-poll/view hands the last ≤ 20 misses, each with its class
//   ③ a carrying feed (re-seeded, restarted) says "（已核实无漏）"
// PNG (the line + its tooltip drawn below it): $FEED_MISS_SHOTS/after.png (default: a scratch dir).
// FEED_MISS_BASE=<sha> draws the SAME seeded state on that commit as before.png (the lane's before/after — no gate leg).
import fs from 'node:fs';
import path from 'node:path';
import { execSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePort, scratch, scratchHome, ONBOARDED_SOURCE, vncEnv, endRootedProcesses, CHROME_STORE, CHROME_QUIET } from './scratch.mjs';
import { markTimedOut } from './lib/timed-out.mjs';   // a wait that runs out says so: THE ONE MARK (test-ci-gate §2p)
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 hub slice A1 (主开发 r11409, lane bl-ci): THE ONE SCRUB of this suite's hub and browser starts
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 hub slice A1 (主开发 r11409, lane bl-ci): the starts' own temp folder
import { zhSays } from './lib/zh-words.mjs';   // what the page says in Chinese, by its English: a name that changes everywhere at once changes here with it
// B-1279 hub slice A1 (主开发 r11409, lane bl-ci): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR, so the hub and the browser are
// handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-feed-miss-ui'); fs.chmodSync(SCRUB_TMP, 0o700);
const VNC_ENV = await vncEnv();
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }

let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? '\n    ' + e : '')); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SHOTS = process.env.FEED_MISS_SHOTS || scratch('feed-miss-shots');
fs.mkdirSync(SHOTS, { recursive: true });
const roots = [];
const procs = [];
const cleanup = () => {
  for (const p of procs) { try { p.kill('SIGKILL'); } catch {} }
  for (const r of roots) { try { endRootedProcesses(r); } catch {} try { execSync(`git worktree remove --force ${r}`, { cwd: repo, stdio: 'ignore' }); } catch {} try { fs.rmSync(r, { recursive: true, force: true }); } catch {} }
};
process.on('exit', cleanup);
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(143); });

/** A scratch tree: the working tree's code (or `sha`'s), its own bundle, its own HOME. */
function tree(tag, sha = null) {
  const wt = scratch(`feed-miss-${tag}`);
  const home = scratchHome(`feed-miss-${tag}-home`, fs);
  roots.push(wt, home);
  execSync(`git worktree add --detach ${wt} ${sha || 'HEAD'}`, { cwd: repo, stdio: 'ignore' });
  if (!sha) for (const f of ['src', 'public', 'server.js', 'package.json', 'data/bin']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
  fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
  fs.writeFileSync(path.join(wt, 'src/lib/build-version.js'), `export const BUILD_VERSION = ${JSON.stringify(require(path.join(wt, 'package.json')).version)};\n`);
  execSync('npx esbuild src/client.js --bundle --outfile=public/bundle.js --format=iife --platform=browser --target=es2020 --loader:.css=css', { cwd: wt, stdio: 'ignore' });
  return { wt, home };
}
async function boot(t, port) {
  // B-1279 hub slice A1 (主开发 r11409, lane bl-ci): the hub starts through THE ONE SCRUB (the train's hub form), TMPDIR this suite's own folder
  const srv = spawn(process.execPath, ['server.js'], { cwd: t.wt, stdio: 'ignore', env: { ...driverEnv(process.env), TMPDIR: SCRUB_TMP, ...VNC_ENV, PORT: String(port), HOME: t.home, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', VIBESPACE_CHANNELS_FAKE: '1', VIBESPACE_CHANNELS_FAKE_CONVS: '3', VIBESPACE_CHANNELS_FAKE_FEED: '1', VIBESPACE_INTEGRATION_FAKE_APIKEY: 'fake_feed_miss' } });
  procs.push(srv); srv.startedAt = Date.now();   // r10444: a pass of THIS server is one written after its start
  for (let i = 0; i < 160; i++) { try { await fetch(`http://127.0.0.1:${port}/api/home`); return srv; } catch { await sleep(250); } }
  return null;
}
const adaptersFile = (t) => path.join(t.wt, 'data/channels/adapters.json');
/** Wait for the fake account's row to exist (the first boot writes it), stop the server, seed `feed`, write the memo. */
async function seed(t, port, srv, feedOf, memoRows) {
  let seeded = false, rowsSeen = null;
  for (let i = 0; i < 120; i++) { try { const d = JSON.parse(fs.readFileSync(adaptersFile(t), 'utf-8')); const rows = Array.isArray(d) ? d : d.adapters; rowsSeen = rows; if (rows.some((r) => r.id === 'fake-poll' && Number(r.lastOkAt) >= (srv.startedAt || 0) && r.feed && Number(r.feed.lastOkAt) >= (srv.startedAt || 0) && r.feed.lastOkAt)) { seeded = true; break; } } catch {} await sleep(250); }
  if (!seeded) markTimedOut(rowsSeen, 120 * 250, "seed (the fake poll's rows persisted)");   // a wait that runs out says so: what follows reads an unseeded state (r1372; test-ci-gate §2p)
  // r10444: the account's pass of THIS server persisted is the fact waited on above (its lastOkAt and its feed's, written after this
  // server's start: a second seed reads no stale row the first wrote) — no 1500 ms; the kill waits on the process's own exit
  const exited = await new Promise((res) => { if (srv.exitCode !== null || srv.signalCode) return res(true); const t = setTimeout(() => res(false), 10000); srv.once('exit', () => { clearTimeout(t); res(true); }); srv.kill('SIGKILL'); });
  if (!exited) markTimedOut(null, 10000, 'the seeded server\'s exit after its kill');
  try { endRootedProcesses(t.wt); } catch {}
  const d = JSON.parse(fs.readFileSync(adaptersFile(t), 'utf-8'));
  const rows = Array.isArray(d) ? d : d.adapters;
  const row = rows.find((r) => r.id === 'fake-poll');
  row.feed = feedOf(row.feed || {});
  row.auth = { ...(row.auth || {}), scopes: ['fake'] };   // a signed-in account's evidence (channel-caps authState) — the feed line is a connected account's
  fs.writeFileSync(adaptersFile(t), JSON.stringify(d, null, 2));
  if (memoRows) { const dir = path.join(t.wt, 'data/channels/fake-poll'); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'feed-misses.json'), JSON.stringify({ v: 1, rows: memoRows }), { mode: 0o600 }); }
  return boot(t, port);
}

// THE OWNER'S MEASURED STATE (adapters.json, read-only, 2026-10-11): demoted at 5 of 200, the window holding 7 of 200, the
// topic checks 7 872 / 159, the threads named by 250 hits; the 7 misses: 6 `system` + 1 `post` (fetched 223 s in)
const NOW = Date.now();
const samples = (n, p) => Array.from({ length: n }, (_, i) => ({ at: NOW - (n - i) * 60e3, n: 1, p: i >= n - p ? 1 : 0 }));
const counters = (c) => ({ ...(c || {}), threadHits: 250, rechecks: 7872, recheckWidened: 159, missedTypes: { system: 6, post: 1 }, pages: 51936 });
const OLD = (f) => ({ ...f, mode: 'demoted', demotedAt: NOW - 3600e3, promotedAt: NOW - 13 * 3600e3, lastFlip: { at: NOW - 3600e3, from: 'carrying', to: 'demoted', total: 200, missed: 5, rate: 0.025 }, samples: samples(200, 7), counters: counters(f.counters) });
const MEMO = [...Array.from({ length: 6 }, (_, i) => ({ id: `om_sys${i}`, convId: 'fake-poll-room-1', chatType: 'group', msgType: 'system', createdAt: NOW - (7 - i) * 900e3, firstSeenAt: NOW - (7 - i) * 900e3 + 90e3, ageAtFirstSeen: 90, searchWindow: { from: NOW - (7 - i) * 900e3 - 60e3, to: NOW - (7 - i) * 900e3 + 80e3 }, inThread: false, fromBot: false, hadSearchHit: true, cls: 'excluded-type' })),
  { id: 'om_post1', convId: 'fake-poll-room-2', chatType: 'group', msgType: 'post', createdAt: NOW - 1800e3, firstSeenAt: NOW - 1800e3 + 223e3, ageAtFirstSeen: 223, searchWindow: { from: NOW - 1860e3, to: NOW - 1800e3 + 90e3 }, inThread: false, fromBot: false, hadSearchHit: false, cls: 'lag' }];
// after the upgrade the measurement restarts ONCE under the classified rule (measuring); only the post counts
const NEW = (f) => ({ ...OLD(f), mode: 'measuring', lastFlip: null, measureRev: 2, samples: samples(194, 1), lagMargin: { sec: 223, n: 1, at: NOW - 1577e3 } });

const CDP_PORT = await freePort();
const chromeDir = scratch('feed-miss-chrome');
roots.push(chromeDir);
// B-1279 hub slice A1 (主开发 r11409, lane bl-ci): the browser starts through THE ONE SCRUB, handed this suite's own temp folder
const chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--window-size=1400,1000', `--user-data-dir=${chromeDir}`, 'about:blank'], { stdio: 'ignore', env: driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }) });
procs.push(chrome);
const WebSocket = require('ws');
let chromeUp = false;
for (let i = 0; i < 120; i++) { try { await (await fetch(`http://127.0.0.1:${CDP_PORT}/json`)).json(); chromeUp = true; break; } catch { await sleep(250); } }
if (!chromeUp) markTimedOut(null, 120 * 250, 'Chrome (its CDP /json)');   // r10444: a fall-through named
/** The account reads as signed in once its first pass after a (re)start learned it — the page opens after that. */
async function connected(port) {
  for (let i = 0; i < 240; i++) { try { const j = await (await fetch(`http://127.0.0.1:${port}/api/channels/adapters/fake-poll/view`)).json(); if (j.adapter && j.adapter.auth && j.adapter.auth.state === 'connected' && j.adapter.feed) return true; } catch {} await sleep(250); }
  return false;
}
async function page(port) {
  if (!(await connected(port))) markTimedOut(null, 240 * 250, 'the account read connected (its view)');   // r10444: a fall-through named
  const t = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/new?about:blank`, { method: 'PUT' })).json();
  const ws = new WebSocket(t.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
  await new Promise((res) => ws.on('open', res));
  let seq = 0; const pend = new Map();
  const cdp = (method, params = {}) => new Promise((res) => { const id = ++seq; pend.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
  // THE ACCOUNT CARD is drawn for a VENDOR account (adapterView `connectable` — Lark, Gmail, Slack); the fake is a source.
  // Zero vendor calls: the SERVER's own fake-poll row (its feed view computed from the seeded row + memo) reaches the REAL
  // client marked as a Lark account — the one field the harness changes, on every /api/channels* answer
  // 主开发 r10438 / r10444 (the train's hosted first try: «no feed line» after 90 s, the server connected and measuring): THE DEBUG FIRST —
  // the interception counts what it paused and answered and KEEPS its own failures (it swallowed them), and the «no feed line» print
  // carries them with the account's `connectable` and `vendor` as the page read them: the next red tells the product from the suite
  const icpt = { paused: 0, fulfilled: 0, fails: [] };
  const asLark = async (p) => {
    icpt.paused++;
    const b = await cdp('Fetch.getResponseBody', { requestId: p.requestId });
    let body = b.result ? (b.result.base64Encoded ? Buffer.from(b.result.body, 'base64').toString('utf-8') : b.result.body) : '';
    try { const j = JSON.parse(body); const fix = (a) => { if (a && a.id === 'fake-poll') { a.connectable = true; a.vendor = 'Lark'; } }; (j.adapters || []).forEach(fix); if (j.adapter) fix(j.adapter); body = JSON.stringify(j); } catch (e) { icpt.fails.push(`a body that is not JSON (${p.request && p.request.url ? String(p.request.url).slice(-60) : '?'}): ${String((e && e.message) || e).slice(0, 60)}`); }
    await cdp('Fetch.fulfillRequest', { requestId: p.requestId, responseCode: p.responseStatusCode || 200, responseHeaders: (p.responseHeaders || []).filter((h) => !/^(content-length|content-encoding)$/i.test(h.name)), body: Buffer.from(body, 'utf-8').toString('base64') });
  };
  ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } else if (m.method === 'Fetch.requestPaused') asLark(m.params).then(() => { icpt.fulfilled++; }, (e) => { if (icpt.fails.length < 20) icpt.fails.push(String((e && e.message) || e).slice(0, 120)); }); });
  // 主开发 r12399 (a): THE SOCKET ROAD TOO. A channels-updated digest that arrives over the page's socket after its first read REPLACES
  // the adapters list (src/lib/channel-rows.js applyBroadcast / applyFirst) — the server's own row says the fake is a source, so the
  // card was drawn again as a source and the feed line never came back (the hosted red: «no feed line» after 90 s). The page's own
  // socket is wrapped BEFORE the app's code runs: each channels-updated message has the fake marked an account exactly as asLark marks
  // the HTTP replies, before the app reads it. (b) THE READING: every such message is kept in window.__chanDigests (its time since the
  // page's start, partial or whole, the engine's own «changed» count, the digest's difference from the one before it, and what the
  // server said of the fake) — read at the end of section one.
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: SOCKET_AS_LARK });
  await cdp('Fetch.enable', { patterns: [{ urlPattern: '*/api/channels*', requestStage: 'Response' }] });
  const evaljs = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error('page threw: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 600)); return r.result.result.value; };
  await cdp('Runtime.enable'); await cdp('Page.enable');
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: "try { localStorage.setItem('vibespace.lang', 'zh'); } catch {}" });
  await cdp('Page.navigate', { url: `http://127.0.0.1:${port}/` });
  let appUp = false;
  for (let i = 0; i < 160; i++) { try { if (await evaljs('!!(window.app && window.app.wm && window.app.sidebar)')) { appUp = true; break; } } catch {} await sleep(250); }
  if (!appUp) markTimedOut(null, 160 * 250, 'the page\'s app ready');   // r10444: a fall-through named
  return { icpt, cdp, evaljs, close: () => { try { ws.close(); } catch {} fetch(`http://127.0.0.1:${CDP_PORT}/json/close/${t.id}`).catch(() => {}); } };
}
// 主开发 r12399: the page's socket, wrapped before the app's code runs (see page()). Binary frames and every other message pass as they came.
const SOCKET_AS_LARK = `(() => {
  const Native = window.WebSocket, log = window.__chanDigests = [], socks = [];
  window.__chanAsLark = true;   // 主开发 r12448: the CONTROL turns the rewrite off for its red, and on again
  let prev = null;
  const keysDiff = (a, b) => { const out = []; for (const k of new Set([...Object.keys(a || {}), ...Object.keys(b || {})])) if (JSON.stringify(a ? a[k] : undefined) !== JSON.stringify(b ? b[k] : undefined)) out.push(k); return out; };
  const diffOf = (p, c) => { if (!p) return ['(the first)']; const out = []; for (const k of keysDiff(p, c)) { if (k !== 'adapters') { out.push(k); continue; } const pa = new Map((p.adapters || []).map((x) => [x.id, x])), ca = new Map((c.adapters || []).map((x) => [x.id, x])); for (const id of new Set([...pa.keys(), ...ca.keys()])) for (const f of keysDiff(pa.get(id), ca.get(id))) out.push(id + '.' + f); } return out; };
  /** ONE road for a message the page's socket hands the app: a channels-updated one is logged and (the rewrite on) its fake marked an account. */
  const handle = (ws, e, data, user, injected) => {
    if (typeof data === 'string' && data.indexOf('"channels-updated"') >= 0) {
      try {
        const m = JSON.parse(data);
        if (m && m.type === 'channels-updated') {
          const d = m.digest || null, fake = d && Array.isArray(d.adapters) ? d.adapters.find((a) => a && a.id === 'fake-poll') : null;
          const diff = d ? diffOf(prev, d) : ['(no digest)'];
          log.push({ t: Math.round(performance.now()), injected, partial: !!m.partial, changed: Array.isArray(m.changed) ? m.changed.length : null, same: !!prev && diff.length === 0, diff: diff.slice(0, 8), more: Math.max(0, diff.length - 8), fake: fake ? { connectable: fake.connectable === true, vendor: fake.vendor || null } : null, asLark: window.__chanAsLark !== false });
          if (d) prev = JSON.parse(JSON.stringify(d));
          if (fake && window.__chanAsLark !== false) { fake.connectable = true; fake.vendor = 'Lark'; }
          data = JSON.stringify(m);
        }
      } catch { }
    }
    if (user) user.call(ws, e && data === e.data ? e : new MessageEvent('message', { data, origin: e ? e.origin : location.origin }));
  };
  function Wrapped(url, protocols) {
    const ws = protocols === undefined ? new Native(url) : new Native(url, protocols);
    let user = null;
    Object.defineProperty(ws, 'onmessage', { configurable: true, get: () => user, set: (f) => { user = f; } });
    socks.push({ ws, user: () => user });
    ws.addEventListener('message', (e) => handle(ws, e, e.data, user, false));
    return ws;
  }
  Wrapped.prototype = Native.prototype;
  for (const k of ['CONNECTING', 'OPEN', 'CLOSING', 'CLOSED']) Wrapped[k] = Native[k];
  window.WebSocket = Wrapped;
  /** 主开发 r12448: THE CONTROL's door — a message handed to the app's own socket handler (the page's /ws), by the same road. */
  window.__chanInject = (text) => { const s = socks.filter((x) => x.user() && /\\/ws$/.test(String(x.ws.url))).pop(); if (!s) return false; handle(s.ws, null, text, s.user(), true); return true; };
})()`;
/** 主开发 r12399 (b): the channels-updated messages the page received, as one line. */
const digestWords = (log) => !Array.isArray(log) ? `not read (${JSON.stringify(log).slice(0, 120)})` : `${log.length} message(s)${log.length ? ' — ' + log.map((x) => `+${x.t} ms ${x.partial ? 'partial' : 'whole'} changed:${x.changed} ${x.same ? 'SAME as the one before' : 'diff[' + x.diff.join(', ') + (x.more ? ` +${x.more}` : '') + ']'} the fake said ${x.fake ? `connectable ${x.fake.connectable}, vendor ${x.fake.vendor}` : 'nothing'}`).join(' · ') : ''}`;
/** The fake account's card: its notes, the feed line's text / warn / title, and a PNG of the line with its tooltip drawn. */
async function card(p, png) {
  const r = await p.evaljs(`(async () => {
    const sb = window.app.sidebar; if (!sb.isOpen) sb.toggle(true); sb._railGo('channels');
    // the account's sign-in state is learned at its first pass after a (re)start — the feed line is a connected account's
    for (let i = 0; i < 360; i++) {
      const sec = document.querySelector('.rail-panel-channels .chan-sec[data-adapter="fake-poll"]');
      const line = sec && sec.querySelector('[data-chan-feed="fake-poll"]');
      if (line) {
        const notes = [...sec.querySelectorAll('.chan-sec-note')];
        // the PNG: the REAL nodes (the head, every note line) cloned into a 640 px box at the page's corner — the rail is
        // 188 px and scrolled — with the feed line's tooltip drawn below it (a tooltip is never in a screenshot)
        const box = document.createElement('div'); box.className = 'rail-panel-channels';
        box.style.cssText = 'position:fixed;left:0;top:0;width:640px;z-index:2147483647;padding:8px 10px;background:var(--bg-secondary, #161b22)';
        const sc = document.createElement('div'); sc.className = sec.className.replace('chan-collapsed', ''); box.appendChild(sc);
        const head = sec.querySelector('.chan-sec-head'); if (head) sc.appendChild(head.cloneNode(true));
        for (const n of notes) sc.appendChild(n.cloneNode(true));
        const tip = document.createElement('pre'); tip.textContent = line.title || '';
        tip.style.cssText = 'margin:6px 0 0 0;padding:6px 8px;font:12px/1.45 system-ui,sans-serif;white-space:pre-wrap;background:#1f2328;color:#e6edf3;border-radius:6px;border:1px solid #30363d';
        if (line.title) sc.appendChild(tip);
        document.body.appendChild(box);
        const b = box.getBoundingClientRect();
        return { text: line.textContent.trim(), warn: line.classList.contains('chan-warn'), title: line.title || '', notes: notes.map((n) => n.textContent.trim()), threadsLine: !!sec.querySelector('[data-chan-feed-threads]'), clip: { x: 0, y: 0, width: Math.ceil(b.width), height: Math.ceil(b.height) } };
      }
      await new Promise((r) => setTimeout(r, 250));
    }
    const sec = document.querySelector('.rail-panel-channels .chan-sec[data-adapter="fake-poll"]');
    let dg = null; try { const j = await (await fetch('/api/channels')).json(); const a = (j.adapters || []).find((x) => x.id === 'fake-poll'); dg = a ? { auth: a.auth, feed: a.feed ? { state: a.feed.state } : null, connectable: a.connectable === true, vendor: a.vendor || null, txt: sec ? sec.textContent.slice(0, 400) : null, kids: sec ? [...sec.children].map((c) => c.className).slice(0, 12) : null } : Object.keys(j); } catch (e) { dg = String(e); }
    // 主开发 r12399 (a): the failing words say how the section was DRAWN — an account (chan-account) or a plain source
    const drawnAs = sec ? (sec.classList.contains('chan-account') ? 'an ACCOUNT (chan-account)' : 'a SOURCE (no chan-account)') : 'no section';
    return { dg, missing: true, drawnAs, digests: Array.isArray(window.__chanDigests) ? window.__chanDigests.length : null, secs: [...document.querySelectorAll('.rail-panel-channels .chan-sec[data-adapter]')].map((x) => x.dataset.adapter), notes: sec ? [...sec.querySelectorAll('.chan-sec-note')].map((n) => n.textContent.trim()) : null };
  })()`);
  if (r && r.missing) { console.log(`  · no feed line — the section was drawn as ${r.drawnAs}: ` + JSON.stringify({ ...r, intercept: p.icpt || null })); return null; }
  if (r && png) {
    await p.cdp('Page.bringToFront');
    const s = await p.cdp('Page.captureScreenshot', { format: 'png', clip: { ...r.clip, scale: 1 } });
    if (s.result && s.result.data) fs.writeFileSync(path.join(SHOTS, png), Buffer.from(s.result.data, 'base64')); else console.log('  · no screenshot: ' + JSON.stringify(s).slice(0, 300));
  }
  return r;
}

// ── BEFORE (lane-only): the same seeded state on the base commit — the warning line + the topic-check line
if (process.env.FEED_MISS_BASE) {
  const tb = tree('base', process.env.FEED_MISS_BASE);
  const port = await freePort();
  const s0 = await boot(tb, port);
  await seed(tb, port, s0, OLD, null);
  const p = await page(port);
  const r = await card(p, 'before.png');
  console.log(`  · BEFORE (${process.env.FEED_MISS_BASE}): ${JSON.stringify(r && { text: r.text, warn: r.warn, notes: r.notes })}`);
  p.close();
}

// ── AFTER: the working tree
const ta = tree('after');
const port = await freePort();
const s1 = await boot(ta, port);
ok(!!s1, 'the worktree server booted (the fake adapter with its change feed)');
const s2 = await seed(ta, port, s1, NEW, MEMO);
ok(!!s2, 'the owner\'s measured state is seeded (a feed row + its miss memo) and the server restarted');
const p1 = await page(port);
const r1 = await card(p1, 'after.png');
ok(gateOf(r1) && r1.text === zhSays('New messages: a search every {s} s + each chat checked (confirming)', { s: 30 }) && r1.warn === false, `① ONE quiet status line, no warning style: ${JSON.stringify(r1 && r1.text)}`, JSON.stringify(r1));
ok(gateOf(r1) && !r1.threadsLine && !r1.notes.some((n) => /检查新话题|搜索漏掉了/.test(n)), '① the topic-check line left the row; no note says the old warning', JSON.stringify(r1 && r1.notes));
const tipWant = ['实测：搜索漏掉 194 条中的 1 条（0.5%）', '搜索窗口重叠 223 秒', '不计入（搜索不返回这些）：搜索不返回的消息类型 ×6', '搜索最近没找到的消息：', 'post — 索引尚未收录（写入后 90 秒内）', 'system — 搜索不返回的消息类型（system）', '检查新话题 7872 次，发现 159 个'];
ok(gateOf(r1) && verdictOf(tipWant.every((x) => r1.title.includes(x))), '① the FACTS are the tooltip: the live numbers, the learned overlap, the classes not counted, the named misses, the topic checks', JSON.stringify(r1 && r1.title));
const api = await (await fetch(`http://127.0.0.1:${port}/api/channels/adapters/fake-poll/view`)).json();
const fv = (api && (api.feed || (api.adapter && api.adapter.feed))) || null;
ok(gateOf(fv) && gateOf(Array.isArray(fv.misses)) && fv.misses.length === 7 && fv.misses.length <= 20 && gateOf(fv.misses.every((x) => x.cls && x.id)) && fv.misses.filter((x) => x.cls === 'excluded-type').length === 6 && verdictOf(fv.misses.some((x) => x.id === 'om_post1' && x.cls === 'lag' && x.searchAgeSec === 90)),
  '② GET /api/channels/adapters/fake-poll/view hands the last ≤ 20 misses, each with its class', JSON.stringify(fv ? fv.misses : Object.keys(api || {})));
// 主开发 r12399 (b): THE READING — every channels-updated message the page received from its open to the end of section one
const dig1 = await p1.evaljs('Array.isArray(window.__chanDigests) ? window.__chanDigests : null').catch((e) => String((e && e.message) || e));
console.log(`  · THE CHANNELS DIGESTS on the page, its open to the end of section one: ${digestWords(dig1)}`);
ok(Array.isArray(dig1), `the page's channels-updated messages were read (${Array.isArray(dig1) ? dig1.length : 'not read'})`, JSON.stringify(dig1).slice(0, 300));
// 主开发 r12448: THE CONTROL, held by the leg's own hand (never a timer): the server's OWN digest — GET /api/channels read from here,
// unrewritten, the fake a source in it — handed to the page's socket as one whole channels-updated message, by the wrapper's own road.
// The rewrite OFF: the card falls to a SOURCE and its feed line goes (THE HOSTED SHAPE, red); ON: the same digest leaves it an ACCOUNT
// with its feed line. Each state waited on as a fact (≤ 10 s), the time it took said.
const ownDigest = await fetch(`http://127.0.0.1:${port}/api/channels`).then((r) => r.json()).catch(() => null);
const ownFake = ownDigest && Array.isArray(ownDigest.adapters) ? ownDigest.adapters.find((a) => a && a.id === 'fake-poll') : null;
ok(gateOf(ownFake) && ownFake.connectable !== true, `CONTROL: the server's own digest says the fake is a SOURCE (connectable ${ownFake ? ownFake.connectable : '?'}, vendor ${ownFake ? ownFake.vendor || null : '?'})`, JSON.stringify(ownFake).slice(0, 200));
const ctlText = JSON.stringify({ type: 'channels-updated', changed: [], changedKeys: [], partial: false, digest: ownDigest });
const SECTION_NOW = `(() => { const sec = document.querySelector('.rail-panel-channels .chan-sec[data-adapter="fake-poll"]'); return sec ? { account: sec.classList.contains('chan-account'), line: !!sec.querySelector('[data-chan-feed="fake-poll"]') } : { account: null, line: false }; })()`;
const handed = async (asLark, want) => {
  await p1.evaljs(`(window.__chanAsLark = ${asLark}, true)`);
  const sent = await p1.evaljs(`window.__chanInject(${JSON.stringify(ctlText)})`);
  const t0 = Date.now(); let st = null;
  for (let i = 0; i < 100; i++) { st = await p1.evaljs(SECTION_NOW); if (st && want(st)) break; await sleep(100); }
  return { sent, st, ms: Date.now() - t0 };
};
const ctlRed = await handed(false, (x) => x.account === false && x.line === false);
ok(ctlRed.sent === true && gateOf(ctlRed.st) && ctlRed.st.account === false && ctlRed.st.line === false, `CONTROL (RED, the hosted shape): the server's own digest on the page's socket, the rewrite OFF — the card falls to a SOURCE, its feed line gone (${ctlRed.ms} ms)`, JSON.stringify(ctlRed));
const ctlCure = await handed(true, (x) => x.account === true && x.line === true);
ok(ctlCure.sent === true && gateOf(ctlCure.st) && ctlCure.st.account === true && ctlCure.st.line === true, `CONTROL (the cure): the same digest, the rewrite ON — the card stands an ACCOUNT, its feed line there again (${ctlCure.ms} ms)`, JSON.stringify(ctlCure));
p1.close();
// ── ③ carrying
const s3 = await seed(ta, port, s2, (f) => ({ ...f, mode: 'carrying', promotedAt: Date.now() - 600e3, samples: samples(300, 0) }), null);
const p2 = await page(port);
const r3 = s3 ? await card(p2, null) : null;
ok(gateOf(r3) && r3.text === '新消息：搜索每 30 秒（已核实无漏）' && r3.warn === false, `③ a carrying feed says it once: ${JSON.stringify(r3 && r3.text)}`, JSON.stringify(r3));
p2.close();
console.log(`  PNGs: ${SHOTS}`);
console.log(`\n${fail ? '✗' : '✓'} test-feed-miss-ui: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
