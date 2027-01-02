#!/usr/bin/env node
// THE AGGREGATED IM, IN THE BROWSER (owner ruling 2026-09-26; design
// docs/design-communication-panel.zh.md §5 invariant 6 / §6.2 / §6.5 / §7.3;
// gate row `test-channels-aggregate-ui`, heavy tier — a real worktree server
// on the fake adapter and headless chrome, the UI in ZH).
//
//   ① the panel lists EVERY conversation of an account with its freshness
//     chip — no 跟踪 / 未跟踪 / 仅登录 anywhere, no Track verb in any menu
//   ② a conversation window reads its messages; an IMAGE attachment renders
//     as a thumbnail loaded through OUR route (`img.src`, `?inline=1`, a
//     decoded PNG), a FILE attachment is a download chip whose route answers
//     `Content-Disposition: attachment` + nosniff + a sandbox CSP
//   ③ scrolling up past the local log loads the vendor's older history
//   ④ the row menu's 刷新周期 ▸ 每分钟 sets the override: the chip says it,
//     the full view says it, a SECOND client's row says it, a reload keeps it
//   ⑤ R4 (2026-09-27): access and notification are TWO operations, access
//     first — the account ⋯ offers 授权访问… then 通知…; the owner's case:
//     the group 工作 with ACCESS ONLY and one agent with access + a wake on a
//     filter; the Notify picker is EXACTLY the access list; the card line
//     names both with their modes; every row wears the INHERITED line
//     "（账号）"; removing access removes the notification in one write
//     — then (R3 r2, D4 2026-09-27) the account's conversations do NOT join
//     the first screen for the account grain alone — one joins once an agent
//     READS it (a stub agent session's own agent route), wearing the read tag
//   ⑥ zero Latin-only "Track"/"tracked" words on the panel and the window
//   ⑦ (hotfix 2026-09-26, the owner's toast "请求被拒绝: mode 'filtered' needs a
//     filterId") the owner's EXACT numbers through 通知…: 组 · 工作, 匹配过滤器的
//     消息 with two time-window rules, 每个窗口一份摘要 9999, cap 9999 ⇒ the
//     dialog says "已保持在最大值 1440 / 1000" BEFORE saving, 保存 closes with NO
//     error toast, the account line says it, the wire holds the minted filter
//     id, and re-opening prefills the rules and the stored numbers
//   ⑫ lane dialog-unsaved-guard (B-bc31): Notify… / Access… closing with an unsaved change ASK in place (继续编辑 / 放弃 /
//     保存) — 放弃 writes nothing, 保存 writes the dialog's own Save, Esc on the sheet returns; a clean dialog never asks; H (r18502): so do
//     the doors from one of them into another (通知… / 授权访问…), and the other opens only once the first has closed
//   mirror-193 (2026-09-27, the 2.369.193 Actions mirror, red on both heavy attempts): ⑤'s Grant access… runs
//     with page 1's channels-updated frames HELD from before the seed — the runner's order (the panel's copy had
//     not heard of Xi), constructed on every machine — and the dialog must draw and save the SERVER's lists (it
//     reads GET …/adapters/:id/view); every save is judged by its toast's ARRIVAL (a MutationObserver log), never
//     by counting a stack that also shrinks (⑦'s control: an older toast leaving mid-save reads the runner's
//     `[]`); ⑧ a grant landing WHILE the dialog is open is refused `grain-changed` (nothing written) and the dialog
//     re-opens on it; ⑨/⑨b the conversation window's list has ONE writer (three writers in flight; a rebuild's
//     clear and its scroll event), constructed and judged once every bar and page parsed; CONTROL = one scratch
//     bundle with the client fixes reverted (the .195 merge: the dialog's fresh read, the window's SERIAL QUEUE made
//     "run now", the paging verdict's ready rule + scroll-evidence clauses removed). A page throw names its line.
//   ⑦b (channel-polish verify round 2): a stored digest's own daily cap is a field a person can type into
//   ②b R3 (2026-09-26, "lark图像不能预览吗？"): a LARK-SHAPED picture (`image/*`, no name, text "[image]")
//     is drawn IN PLACE of its "[image]" line (§25: the words never drawn); a click opens the shared overlay; a picture the vendor
//     rate-limits once draws on its own retry; a refused one is the chip that NAMES the reason (zh) with a
//     Retry that asks again
//   ⑪b lane around-sheet-fix (the owner's 2026-10-03 screenshot: "李天雨" drawn as "雨", the avatar ON the name and the
//     first line, a sideways scrollbar, a picture "未找到 重试"): THE AROUND SHEET'S RECT CENSUS in zh / en / ja, desktop
//     and a 390 px phone — every row's avatar, name, first line and file chip inside the list's box, the avatar on none
//     of them, `scrollWidth <= clientWidth`, the found row centred vertically (the page never scrolled), and the vendor's
//     picture (a record never stored) the named chip "not saved — open the conversation to see it" that asked nothing
//   ⑪c mirror-green-channels (2026-10-03, the 2.369.203/.204 Actions mirror: ⑪ red as "30 at the first look" and as
//     "the scroll to the end asked nothing"): the search dialog's next vendor page is asked by the person's SCROLL
//     (each scroll looks where section two's end is), never by an IntersectionObserver crossing — constructed on every
//     machine's fonts (list 400 px, rows 22 px: the end inside one screen ahead, the list still scrolls); CONTROL = the
//     ⑧ control bundle with the observer put back.
//
// Per-pid scratch (scripts/scratch.mjs); the server gets vncEnv() (§57), a
// scratch HOME, VIBESPACE_CHANNELS_FAKE=1 and VIBESPACE_CHANNELS_FAKE_CONVS=3
// (the fake world's synthetic rooms carry attachments), and ONE stub agent
// session (a dtach socket + meta with its vsst_ token, the groups-e2e
// fixture's shape) for ⑤'s agent read. Zero vendor calls.
// Run: node scripts/test-channels-aggregate-ui.mjs   (SKIPs without chrome)
import { execSync, execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import vm from 'node:vm';
import { freePort, scratch, scratchHome, ONBOARDED_SOURCE, vncEnv, takeCspReports, CHROME_STORE, CHROME_QUIET, endRootedProcesses } from './scratch.mjs';
import { grainBase } from './grain-base.mjs';
// B-1279 / B-442c (主开发 r12768, slice K1): WHAT THE HUB STARTED, ENDED BY IDENTITY — while the hub still lives (the lineage of
// what it started holds), every process of the run rooted in the hub's roots is ended through the shared end (scratch.mjs
// endRootedProcesses: the run's lineage, the session keeper by its socket under the root, the device agent by its birth record);
// a second end finds none standing. Its red: the first end names the hub itself (a hub killed first leaves what it started with
// no lineage to the run). The exit's cleanup ends the roots first too (a crash's or a signal's road); every end by a handle it had stays, no pattern.
const endsOf = (roots) => roots.filter(Boolean).flatMap((r) => { try { return endRootedProcesses(r); } catch (e) { console.error(`  the shared end of ${r}: ${e && e.message}`); return []; } });
import { frontState, becameFront, frontShot, pageClosed, bringTab } from './cdp-front-shot.mjs';   // a picture is of the page in front (r1354)
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 hub slice A1 (主开发 r11409, lane bl-ci): THE ONE SCRUB of this suite's hub and browser starts
import { hubEnds } from './lib/hub-ends.mjs';   // B-a2fc (主开发 r16016): no end by a folder's name — a stopped hub's agent held before the stop, what still runs READ at the end
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 hub slice A1 (主开发 r11409, lane bl-ci): the starts' own temp folder
import { zhSays, zhLike } from './lib/zh-words.mjs';   // what the page says in Chinese, by its English: a name that changes everywhere at once changes here with it
// B-1279 hub slice A1 (主开发 r11409, lane bl-ci): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR, so the hub and the browser are
// handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-channels-aggregate-ui'); fs.chmodSync(SCRUB_TMP, 0o700);
const VNC_ENV = await vncEnv(); // per-run singleton-Desktop display + port (never the machine-global :7/5901 — test-architecture §57)
const require = createRequire(import.meta.url);

const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }

const PORT = await freePort(), CDP_PORT = await freePort();
const wt = scratch('chan-agg-ui');
const fakeHome = scratchHome('chan-agg-ui-home', fs);
const chromeDir = scratch('chan-agg-ui-chrome');

let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? '\n    ' + e : '')); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

try { execSync(`git worktree remove --force ${wt}`, { cwd: repo, stdio: 'ignore' }); } catch {}
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json', 'data/bin']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
fs.writeFileSync(path.join(wt, 'src/lib/build-version.js'), `export const BUILD_VERSION = ${JSON.stringify(require(path.join(repo, 'package.json')).version)};\n`);
execSync('npx esbuild src/client.js --bundle --outfile=public/bundle.js --format=iife --platform=browser --target=es2020 --loader:.css=css', { cwd: wt, stdio: 'ignore' });

// ── D4 (2026-09-27): ONE stub agent session — a dtach socket + its meta (vsst_ token) — so ⑤ can READ a conversation
//    through the agent's own route (the one door that stamps an agent read). Without dtach that one leg SKIPs, by name.
const HAVE_DTACH = (() => { try { execFileSync('dtach', ['--help'], { stdio: 'ignore' }); return true; } catch (e) { return e.code !== 'ENOENT'; } })();
const STUB = path.join(wt, 'stub-cli.cjs');
const SOCK_DIR = path.join(wt, 'data/sockets');
// a plain uuid like groups-e2e's stubs (never the fixtureSid family: that class writes a transcript into the server's
// home and is censused by test-fixture-isolation (c); this stub only publishes ~/.claude/sessions/<pid>.json)
const READER = { cid: 'a99e0001-0000-4000-8000-00000000000c', name: 'reader', token: 'vsst_' + 'e2eaggregatereader00000000000001', sockName: `cw-1-${Date.now()}` };
if (HAVE_DTACH) {
  fs.writeFileSync(STUB, `'use strict';
// a STUB agent CLI: publishes this process in the CLI session registry of $HOME and stays alive
const fs = require('fs'), path = require('path');
const [cid, name] = process.argv.slice(2);
const dir = path.join(process.env.HOME, '.claude', 'sessions');
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, process.pid + '.json'), JSON.stringify({ pid: process.pid, sessionId: cid, name }));
setInterval(() => {}, 1 << 30);
`);
  const META_DIR = path.join(wt, 'data/session-meta');
  fs.mkdirSync(SOCK_DIR, { recursive: true }); fs.mkdirSync(META_DIR, { recursive: true });
  fs.writeFileSync(path.join(META_DIR, READER.sockName + '.json'), JSON.stringify({
    webuiSessionId: 'sess-agg-reader', sockName: READER.sockName, claudeSessionId: READER.cid, backendSessionId: READER.cid,
    name: READER.name, mode: 'chat', backend: 'claude', cwd: wt, createdAt: Date.now(), agentToken: READER.token,
  }));
  execFileSync('dtach', ['-n', path.join(SOCK_DIR, READER.sockName), '-E', '-z', process.execPath, STUB, READER.cid, READER.name], { env: { ...process.env, HOME: fakeHome } });
}

// ── ⑩ (lane channel-rich D2): THE BEACON — a local http server every HOSTILE mail in the fake world's mail room
//    tries to reach (script, onerror, meta refresh, base, form, iframe, CSS url()/@import/image-set, srcset, an http
//    tracker picture, …). It must NEVER be hit: before Show pictures, after it, ever.
const http = require('node:http');
const BEACON_PORT = await freePort();
const beaconHits = [];
const beacon = http.createServer((req, res) => { beaconHits.push(`${req.method} ${req.url}`); res.writeHead(204); res.end(); });
// security verify r2 (continued): TCP CONNECTIONS are counted too — a preconnect / dns-prefetch-style leak opens a socket
// and sends no request, which a request log never sees (process-independent: an out-of-process sandboxed frame included)
let beaconConns = 0;
beacon.on('connection', () => { beaconConns++; });
await new Promise((r) => beacon.listen(BEACON_PORT, '127.0.0.1', r));
const BEACON = `http://127.0.0.1:${BEACON_PORT}`;
// ── ⑩x (security verify r2, 2026-09-28): THE ATTACK CORPUS (scripts/mail-attack-corpus.mjs) in its own room through the
//    fake adapter's VIBESPACE_CHANNELS_FAKE_MAIL_DIR seam, an HTTPS beacon beside the http one (a self-signed cert;
//    chrome ignores certificate errors for it) — every hit is recorded with its referer + cookie, attributed by path
const https = require('node:https');
const BEACON_TLS_PORT = await freePort();
const tlsHits = [];
const tlsDir = scratch('chan-agg-ui-tls');
fs.mkdirSync(tlsDir, { recursive: true });
let BEACON_S = null, beaconTls = null;
try {
  execSync(`openssl req -x509 -newkey rsa:2048 -nodes -keyout ${tlsDir}/key.pem -out ${tlsDir}/cert.pem -days 2 -subj "/CN=127.0.0.1"`, { stdio: 'ignore' });
  beaconTls = https.createServer({ key: fs.readFileSync(`${tlsDir}/key.pem`), cert: fs.readFileSync(`${tlsDir}/cert.pem`) }, (req, res) => { tlsHits.push({ url: req.url, ref: req.headers.referer || null, cookie: req.headers.cookie || null }); res.writeHead(204); res.end(); });
  await new Promise((r) => beaconTls.listen(BEACON_TLS_PORT, '127.0.0.1', r));
  BEACON_S = `https://127.0.0.1:${BEACON_TLS_PORT}`;
} catch { BEACON_S = null; }
const { mailAttackCorpus } = await import('./mail-attack-corpus.mjs');
const CORPUS = mailAttackCorpus(BEACON, BEACON_S || BEACON);
const corpusDir = scratch('chan-agg-ui-corpus');
fs.mkdirSync(corpusDir, { recursive: true });
for (const c of CORPUS) fs.writeFileSync(path.join(corpusDir, `${c.name}.html`), c.html);
const MAIL_N = 30;

let srv = null;
// B-1279 hub slice A1 (主开发 r11409, lane bl-ci): the hub starts through THE ONE SCRUB (the train's hub form), TMPDIR this suite's own folder
const bootServer = () => spawn(process.execPath, ['server.js'], {
  cwd: wt, stdio: 'ignore',
  // lane channel-rich: the fake PUSH account also carries the mail room (30 HTML mails + a pictures mail + a hostile
  // mail + a plain one + a bot's line) — on the push fake, so the poll fake's five rooms stay every other leg's fixture
  env: { ...driverEnv(process.env), TMPDIR: SCRUB_TMP, ...VNC_ENV, PORT: String(PORT), HOME: fakeHome, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', VIBESPACE_CHANNELS_FAKE: '1', VIBESPACE_CHANNELS_FAKE_CONVS: '3', VIBESPACE_CHANNELS_FAKE_SEARCH: '1', VIBESPACE_CHANNELS_FAKE_MAIL: String(MAIL_N), VIBESPACE_CHANNELS_FAKE_BEACON: BEACON, VIBESPACE_CHANNELS_FAKE_MAIL_DIR: corpusDir },
});
srv = bootServer();
// B-1279 hub slice A1 (主开发 r11409, lane bl-ci): the browser starts through THE ONE SCRUB, handed this suite's own temp folder
const chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu',
  '--no-sandbox', '--disable-dev-shm-usage', '--window-size=1400,1000', '--disable-background-timer-throttling', '--ignore-certificate-errors',
  `--user-data-dir=${chromeDir}`, 'about:blank'], { stdio: 'ignore', env: driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }) });
const HUB = hubEnds([wt, fakeHome]);
const cleanup = () => {
  endsOf([wt, fakeHome]);   // B-1279 (r12768, slice K1): the roots first — what the hub started, by identity
  try { beacon.close(); } catch {}
  try { beaconTls && beaconTls.close(); } catch {}
  try { chrome.kill('SIGKILL'); } catch {}
  try { srv && srv.kill('SIGKILL'); } catch {}
  // the fixture's dtach master + stub CLI are THIS suite's processes: the shared end names them by the master's socket under this tree
  HUB.end();   // B-a2fc: the held agents, then the roots once more, by number and start — no pattern
  try { execSync(`git worktree remove --force ${wt}`, { cwd: repo, stdio: 'ignore' }); } catch {}
  for (const d of [chromeDir, fakeHome, tlsDir, corpusDir]) { try { fs.rmSync(d, { recursive: true, force: true }); } catch {} }
};
process.on('exit', cleanup);
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(143); });
const waitServer = async () => { for (let i = 0; i < 120; i++) { try { await fetch(`http://127.0.0.1:${PORT}/api/home`); return true; } catch { await sleep(250); } } return false; };
ok(verdictOf(await waitServer()), 'the worktree server booted');
const baseOf = (p) => grainBase(async (q) => (await api('GET', q)).json, p);   // row B-708a: a list that gives is saved over the one it was read from
const api = async (method, p, body) => { const r = await fetch(`http://127.0.0.1:${PORT}${p}`, { method, headers: { 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin' /* the owner's page — lane wake-approve-card r2 */ }, body: body === undefined ? undefined : JSON.stringify(body) }); let j = {}; try { j = await r.json(); } catch {} return { status: r.status, json: j, headers: r.headers }; };

const WebSocket = require('ws');
// A PICTURE IS OF THE PAGE IN FRONT (主开发 r1354; test-ci-gate §2o's page factory): newPage() opens each page with /json/new, which Chrome puts in FRONT
// (p3 opened in front of p1, and after p3's close Chrome hands the front to its neighbour p2, not to p1). After p3's close the front
// is not known, so the unsaved-sheet picture brings p1 and hands nothing back: p1 stays in front where p2 was (nothing after reads p2).
// ONE front state; every picture goes through frontShot (its page brought to the front only when it is not there, bounded,
// one retry said by name, the front handed back to the page that had it, so each other leg runs with the page in front it had)
const FS = frontState();
async function newPage() {
  const r = await fetch(`http://127.0.0.1:${CDP_PORT}/json/new?about:blank`, { method: 'PUT' });
  const t = await r.json();
  const ws = new WebSocket(t.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
  await new Promise((res) => ws.on('open', res));
  let seq = 0; const pend = new Map();
  ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
  const cdp = (method, params = {}) => new Promise((res) => { const id = ++seq; pend.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
  await cdp('Runtime.enable'); await cdp('Page.enable');
  const evaljs = async (expr) => {
    const r2 = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true, userGesture: true }); // lane dialog-yield: a scripted click here stands for the person's (a form opened by no act of the person stands BEHIND)
    if (r2.result?.exceptionDetails) {
      // a red names its throw (mirror-193: the runner's log cut the JSON before anything said WHICH line threw):
      // the exception's own description, then the evaluated expression's line under a caret, then the raw record
      const x = r2.result.exceptionDetails;
      const lines = String(expr).split('\n');
      let at = lines[x.lineNumber] !== undefined ? `\n    at expression line ${x.lineNumber + 1}: ${lines[x.lineNumber].trim().slice(0, 240)}` : '';
      // an expression that does not even compile: V8's own parse here names the line and draws the caret
      if (x.exception && x.exception.className === 'SyntaxError') { try { new vm.Script(String(expr), { filename: 'page-expression' }); } catch (e) { at = '\n    ' + String(e.stack).split('\n').slice(0, 4).join('\n    '); } }
      const desc = (x.exception && x.exception.description) || x.text || 'unknown';
      throw new Error('page threw: ' + String(desc).split('\n').slice(0, 3).join(' | ') + at + '\n    ' + JSON.stringify(x).slice(0, 900));
    }
    if (!r2.result || !r2.result.result || !('value' in r2.result.result)) throw new Error('no value from page: ' + JSON.stringify(r2).slice(0, 600));
    return r2.result.result.value;
  };
  const load = async (lang = 'zh') => {
    // THE UI IN ZH (the owner's language): the per-device language key before the app reads it (⑪b: en / ja too)
    await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
    await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('vibespace.lang', ${JSON.stringify(lang)}); } catch {}` });
    await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
    for (let i = 0; i < 160; i++) { try { if (await evaljs('!!(window.app && window.app.wm && window.app.sidebar)')) return true; } catch {} await sleep(250); }
    return false;
  };
  const bring = bringTab(CDP_PORT, t.id);   // the browser's own door: close() below drops only the socket, the tab stays
  becameFront(FS, t.id, bring);   // /json/new put this tab in front
  return { id: t.id, key: t.id, bring, cdp, evaljs, load, reload: () => load(), close: () => { try { ws.close(); } catch {} } };
}
for (let i = 0; i < 120; i++) { try { await (await fetch(`http://127.0.0.1:${CDP_PORT}/json`)).json(); break; } catch { await sleep(250); } }
// lane attention-predicate-shared: 「相关」 open (`related: false`) — these legs read the hand-over / read / agent-group rows, which fold under it by default
await api('PATCH', '/api/user-state', { channelsPanelFolds: { related: false } });
const p1 = await newPage();
ok(verdictOf(await p1.load()), 'page 1 loaded the app (zh)');

// the first pass ingests EVERY conversation — wait for the synthetic rooms' anchors
for (let i = 0; i < 80; i++) {
  const d = await api('GET', '/api/channels');
  const rooms = (d.json.conversations || []).filter((c) => c.adapterId === 'fake-poll');
  if (rooms.length >= 5 && rooms.every((c) => c.lastText)) break;
  await sleep(250);
}

// ── ① the panel: every conversation, a chip each, no 跟踪 ──
const PANEL = `(async () => {
  const sb = window.app.sidebar;
  if (!sb._railEl) return { ok: false, why: 'no rail' };
  sb._railGo('channels');
  for (let i = 0; i < 80; i++) {
    const rows = [...document.querySelectorAll('.rail-panel-channels .chan-row')];
    if (rows.length >= 8) {
      const root = document.querySelector('.rail-panel-channels');
      return { ok: true, text: root.textContent, rows: rows.map((r) => ({ conv: r.dataset.conv, chip: r.querySelector('.chan-chip') ? r.querySelector('.chan-chip').textContent : null, assign: r.querySelector('.chan-row-assign') ? { text: r.querySelector('.chan-row-assign').textContent, grain: r.querySelector('.chan-row-assign').dataset.grain } : null })) };
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  return { ok: false, why: 'rows never came', text: document.querySelector('.rail-panel-channels')?.textContent?.slice(0, 300) };
})()`;
const panel = await p1.evaljs(PANEL);
ok(verdictOf(panel.ok), 'the Channels panel renders its rows', JSON.stringify(panel).slice(0, 400));
const pollRows = (panel.rows || []).filter((r) => r.conv && r.conv.startsWith('fake-poll/'));
ok(pollRows.length === 5, `EVERY conversation of the account is listed — the two base rooms and the three synthetic ones (${pollRows.length})`, JSON.stringify(pollRows.map((r) => r.conv)));
ok(verdictOf((panel.rows || []).every((r) => r.chip && r.chip.length > 0)), 'every row carries its freshness chip (every conversation is fetched)', JSON.stringify((panel.rows || []).map((r) => r.chip)));
ok(gateOf(panel.ok) && !/跟踪|未跟踪|仅登录|Track|tracked/.test(panel.text), 'the panel says NOTHING about tracking — no 跟踪 / 未跟踪 / 仅登录 / Track anywhere', (panel.text || '').match(/.{0,20}(跟踪|仅登录|Track|tracked).{0,20}/g));
const rowMenu = await p1.evaljs(`(async () => {
  const row = document.querySelector('.rail-panel-channels .chan-row[data-conv="fake-poll/fake-poll-room-1"]');
  row.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, clientX: 200, clientY: 200 }));
  await new Promise((r) => setTimeout(r, 200));
  const items = [...document.querySelectorAll('.context-menu .context-menu-item')].map((x) => x.textContent.trim());
  document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  document.querySelectorAll('.context-menu').forEach((m) => m.remove());
  return items;
})()`);
ok(gateOf(rowMenu.some((x) => /刷新周期/.test(x))) && gateOf(rowMenu.some((x) => /立即刷新/.test(x))) && !rowMenu.some((x) => /跟踪/.test(x)), 'the row menu offers 立即刷新 and 刷新周期 ▸, and no 跟踪 verb', JSON.stringify(rowMenu));

// ── ② the window: messages, an image thumbnail through OUR route, a download chip ──
const WIN = (conv) => `(async () => {
  const w = window.app.openChannel('fake-poll', '${conv}');
  for (let i = 0; i < 80; i++) {
    const imgs = [...w.content.querySelectorAll('img.chanmsg-thumb')];
    // a picture is loaded LAZILY (img.loading = 'lazy'): one above the fold loads when it scrolls into view —
    // since channel-polish's taller IM rows the room's first picture sits above the opening scroll (the list
    // opens at its newest message), so the reader scrolls it into view, as a person would
    for (const im of imgs) if (!im.complete) im.scrollIntoView({ block: 'nearest' });
    if (w.content.querySelectorAll('.chanmsg').length && imgs.length && imgs.every((im) => im.complete)) {
      return {
        id: w.id, msgs: w.content.querySelectorAll('.chanmsg').length,
        imgs: imgs.map((im) => ({ src: im.getAttribute('src'), w: im.naturalWidth, h: im.naturalHeight })),
        chips: [...w.content.querySelectorAll('a.chanmsg-att')].map((a) => ({ href: a.getAttribute('href'), dl: a.getAttribute('download'), text: a.textContent })),
        chip: w.content.querySelector('.chan-assign-chip') ? w.content.querySelector('.chan-assign-chip').textContent : null,
        text: w.content.textContent,
      };
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  return { fail: 'window never showed its attachments', text: w.content.textContent.slice(0, 300) };
})()`;
const win = await p1.evaljs(WIN('fake-poll-room-1'));
ok(!win.fail && win.msgs > 0, `the conversation window reads its messages (${win.msgs})`, JSON.stringify(win).slice(0, 300));
ok(gateOf(win.imgs) && win.imgs.length >= 1 && verdictOf(win.imgs.every((im) => /^\/api\/channels\/fake-poll\/fake-poll-room-1\/attachment\/[^?]+\?msg=[^&]+&inline=1$/.test(im.src) && im.w === 8 && im.h === 8)), 'an IMAGE attachment is a thumbnail loaded through OUR route (?inline=1) and decoded (8×8 PNG)', JSON.stringify(win.imgs));
ok(gateOf(win.chips) && win.chips.length >= 1 && verdictOf(win.chips.every((c) => /\/attachment\//.test(c.href) && c.dl && /notes-\d+\.txt/.test(c.text))), 'a FILE attachment is a download chip (name + download attribute)', JSON.stringify(win.chips));
if (win.chips && win.chips[0]) {
  const r = await fetch(`http://127.0.0.1:${PORT}${win.chips[0].href}`);
  const body = await r.text();
  ok(r.status === 200 && gateOf(/^attachment;/.test(r.headers.get('content-disposition') || '')) && r.headers.get('x-content-type-options') === 'nosniff' && gateOf(/sandbox/.test(r.headers.get('content-security-policy') || '')) && verdictOf(/fixture attachment/.test(body)), 'the download answers `attachment` + nosniff + a sandbox CSP, and carries the file', JSON.stringify([r.status, r.headers.get('content-disposition'), r.headers.get('content-type')]));
}
ok(gateOf(win.text) && !/跟踪|Track/.test(win.text), 'the window says nothing about tracking');

// ── ②b R3 (2026-09-26, the owner: "lark图像不能预览吗？" — he saw "[image]" and a bare "image ⬇" chip) ──
//    A LARK-SHAPED picture (text "[image]", a generic `image/*` attachment, no name) is DRAWN through our
//    route and its "[image]" line leaves; a click opens THE shared overlay; a picture the vendor rate-limits
//    once retries ITSELF and draws; a picture the vendor refuses becomes the chip that NAMES the reason
//    (in zh) with a Retry that asks again — never a silent "image ⬇".
{
  const lark1 = await p1.evaljs(`(async () => {
    const w = [...window.app.wm.windows.values()].find((x) => x._openSpec && x._openSpec.convId === 'fake-poll-room-1');
    const img = w.content.querySelector('img.chanmsg-thumb[data-channel-image="fake-poll-room-1-img0"]');
    if (!img) return { fail: 'no Lark-shaped thumbnail' };
    for (let i = 0; i < 40 && !img.dataset.drawn; i++) await new Promise((r) => setTimeout(r, 150));
    const row = img.closest('.chanmsg');
    const body = row.querySelector('.chanmsg-body');
    const out = { drawn: img.dataset.drawn === '1', w: img.naturalWidth, src: img.getAttribute('src'), bodyText: body.textContent, inBody: body.contains(img), alt: img.alt };
    img.click();
    await new Promise((r) => setTimeout(r, 100));
    const ov = document.querySelector('.chat-img-overlay img');
    out.overlay = ov ? ov.getAttribute('src') : null;
    if (ov) ov.parentElement.click();
    out.overlayGone = !document.querySelector('.chat-img-overlay');
    return out;
  })()`);
  ok(!lark1.fail && gateOf(lark1.drawn) && lark1.w === 8 && verdictOf(/\/attachment\/fake-poll-room-1-img0\?msg=[^&]+&inline=1$/.test(lark1.src)), 'a LARK-SHAPED picture (`image/*`, no name) is DRAWN — fetched on demand through OUR route and decoded', JSON.stringify(lark1));
  // §25 (2026-09-27): the record's tree draws the picture IN PLACE of its placeholder — the "[image]" words never reach the body at all
  ok(lark1.bodyText === '' && verdictOf(lark1.inBody), '…IN the message body, in place of its "[image]" line — the words never drawn (the record keeps them for agents and search)', JSON.stringify(lark1));
  ok(lark1.alt === '图片', 'the picture is named in the device\'s language (图片), never the adapter\'s English', lark1.alt);
  ok(!!lark1.overlay && gateOf(lark1.overlay.endsWith(lark1.src)) && verdictOf(lark1.overlayGone), 'a click opens THE shared image overlay on the same route (and a click closes it)', JSON.stringify(lark1));
  const refused = await p1.evaljs(`(async () => {
    const w = window.app.openChannel('fake-poll', 'fake-poll-room-2');
    for (let i = 0; i < 80; i++) {
      const gone = w.content.querySelector('.chanmsg-att-failed[data-channel-image="fake-poll-room-2-gone"]');
      const flaky = w.content.querySelector('img.chanmsg-thumb[data-channel-image="fake-poll-room-2-flaky"]');
      if (gone && flaky && flaky.dataset.drawn === '1') {
        const row = flaky.closest('.chanmsg');
        return { gone: { text: gone.textContent, title: gone.title, why: gone.querySelector('.chanmsg-att-why').textContent, retry: !!gone.querySelector('[data-channel-retry]'), refused: gone.dataset.refused }, flaky: { w: flaky.naturalWidth, src: flaky.getAttribute('src') }, body: row.querySelector('.chanmsg-body').textContent, chipInBody: row.querySelector('.chanmsg-body').contains(gone), sawWait: !!window.__sawWait };
      }
      if (w.content.querySelector('.chanmsg-att-wait')) window.__sawWait = w.content.querySelector('.chanmsg-att-wait').textContent;
      await new Promise((r) => setTimeout(r, 250));
    }
    return { fail: 'the refused / retried pictures never settled', html: [...w.content.querySelectorAll('.chanmsg-atts')].map((x) => x.textContent).join(' | ') };
  })()`);
  ok(!refused.fail && refused.flaky.w === 8 && verdictOf(/&n=1$/.test(refused.flaky.src)), 'a picture the vendor RATE-LIMITED once waits the vendor\'s time and draws on its own retry (`&n=1`)', JSON.stringify(refused));
  ok(!refused.fail && refused.gone.refused === 'forbidden' && refused.gone.why === '被禁止' && gateOf(refused.gone.retry) && gateOf(/图片加载失败/.test(refused.gone.title)) && verdictOf(/图片/.test(refused.gone.text)), 'a picture the vendor REFUSES is the chip that NAMES the reason in zh (图片 · 被禁止, the sentence in its title) with a Retry — never a bare "image ⬇"', JSON.stringify(refused.gone));
  ok(!refused.fail && !/\[image\]/.test(refused.body) && verdictOf(refused.chipInBody), '…standing IN the body where the picture would be — no "[image]" words left over (§25)', JSON.stringify([refused.body, refused.chipInBody]));
  const retried = await p1.evaljs(`(async () => {
    const w = [...window.app.wm.windows.values()].find((x) => x._openSpec && x._openSpec.convId === 'fake-poll-room-2');
    w.content.querySelector('[data-channel-retry="fake-poll-room-2-gone"]').click();
    const saw = { img: false };
    for (let i = 0; i < 40; i++) {
      if (w.content.querySelector('img.chanmsg-thumb[data-channel-image="fake-poll-room-2-gone"]')) saw.img = true;
      const chip = w.content.querySelector('.chanmsg-att-failed[data-channel-image="fake-poll-room-2-gone"]');
      if (saw.img && chip) return { ...saw, why: chip.querySelector('.chanmsg-att-why').textContent };
      await new Promise((r) => setTimeout(r, 100));
    }
    return { ...saw, fail: 'no second verdict' };
  })()`);
  ok(!retried.fail && gateOf(retried.img) && retried.why === '被禁止', 'Retry asks AGAIN (a new thumbnail, `retry=1` past the remembered refusal) and a refusal that stands is said again', JSON.stringify(retried));
}

// ── ③ scroll up into the vendor's older history ──
const older = await p1.evaljs(`(async () => {
  const w = [...window.app.wm.windows.values()].find((x) => x._openSpec && x._openSpec.convId === 'fake-poll-ops') || window.app.openChannel('fake-poll', 'fake-poll-ops');
  for (let i = 0; i < 60 && !w.content.querySelectorAll('.chanmsg').length; i++) await new Promise((r) => setTimeout(r, 250));
  const before = w.content.querySelectorAll('.chanmsg').length;
  const list = w.content.querySelector('.chanwin-list');
  for (let k = 0; k < 6; k++) { list.scrollTop = 0; list.dispatchEvent(new WheelEvent('wheel', { deltaY: -100, bubbles: true })); await new Promise((r) => setTimeout(r, 500)); }   // the person's wheel up at the top (round 3: a bare scroll event is displacement)
  return { before, after: w.content.querySelectorAll('.chanmsg').length, start: w.content.querySelector('.chanwin-start') ? w.content.querySelector('.chanwin-start').textContent : null };
})()`);
ok(gateOf(older.start) && verdictOf([zhSays('Beginning of the conversation'), '最早'].some((w) => older.start.includes(w))), 'scrolling past the local log asks the vendor for older history and says where the conversation begins', JSON.stringify(older));

// ── ⑪ design 010 (B-c9be): THE SEARCH DIALOG IN ZH — the saved copy at once, the vendor's whole history on the SAME
//    press (the fake vendor's archive: messages its history never served), the chip, scroll-to-load, the around sheet;
//    typing in the panel's filter box asks no search at all (V4) and nothing in section one moves (rows never re-sort) ──
const fsr = await p1.evaljs(`(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const asked = []; const f0 = window.fetch; window.fetch = (u, o) => { asked.push(String(u)); return f0.call(window, u, o); };
  try {
    const box = document.querySelector('.rail-panel-channels input[data-channel-filter]');
    if (!box) return { fail: 'no filter box' };
    box.value = 'budget'; box.dispatchEvent(new Event('input', { bubbles: true }));
    await sleep(700);
    const typed = asked.filter((u) => u.includes('/api/channels/search')).length;
    let sm = null;
    for (let i = 0; i < 40 && !sm; i++) { sm = [...document.querySelectorAll('.rail-panel-channels .chan-more-btn')].find((b) => /budget/.test(b.textContent)); if (!sm) await sleep(150); }
    if (!sm) return { fail: 'no "search messages for" toggle', typed };
    sm.click();
    const dlg = () => document.getElementById('chan-search-dialog');
    // lane vendor-search-memo (.230): the pre-filled open asks the vendor nothing (one peek=1 look at the memo) — the press does
    for (let i = 0; i < 60; i++) { if (dlg() && /按“搜索”才会问/.test(dlg().textContent)) break; await sleep(150); }
    const openFull = asked.filter((u) => u.includes('/api/channels/search/full'));
    const openSaid = !!(dlg() && /按“搜索”才会问/.test(dlg().textContent));
    const goBtn = dlg() && dlg().querySelector('.mounts-btn-primary');
    if (goBtn) goBtn.click();
    for (let i = 0; i < 100; i++) { if (dlg() && dlg().querySelector('.chan-search-vendor .chan-search-vhit') && /找到|可能相关/.test(dlg().textContent)) break; await sleep(150); }
    const d = dlg();
    if (!d) return { fail: 'no dialog', typed };
    const list = d.querySelector('.chan-search-results');
    const s1 = d.querySelector('.chan-search-saved');
    const vh = () => d.querySelectorAll('.chan-search-vendor .chan-search-vhit').length;
    const out = { typed, heads: [...d.querySelectorAll('.chan-search-sec-head')].map((x) => x.textContent), cov: (d.querySelector('.chan-search-saved .chan-search-cov') || {}).textContent || '', vstat: [...d.querySelectorAll('.chan-search-vstatus')].map((x) => x.textContent), n1: vh(), chips: d.querySelectorAll('.chan-search-vendor .chan-search-chip').length, chip: (d.querySelector('.chan-search-chip') || {}).textContent || '', unknown: [...d.querySelectorAll('.chan-search-vhit b')].map((b) => b.textContent).filter((x) => /尚未同步/.test(x)).length, snippetMarkup: [...d.querySelectorAll('.chan-search-vhit .chan-search-text')].some((x) => /<em>/.test(x.textContent)) };
    out.openAsks = openFull.filter((u) => !u.includes('peek=1')).length; out.openPeeks = openFull.filter((u) => u.includes('peek=1')).length; out.openSaid = openSaid;
    const s1Before = s1.getBoundingClientRect().top + list.scrollTop, s1Rows = s1.querySelectorAll('.chan-search-hit').length;
    out.saved = s1Rows;   // ckpt61 hosted cure: what section one showed — the coverage line's «nothing saved matched» clause rides it
    const fullBefore = asked.filter((u) => u.includes('/api/channels/search/full')).length;
    list.scrollTop = list.scrollHeight;
    for (let i = 0; i < 80 && vh() === out.n1; i++) await sleep(150);
    out.n2 = vh(); out.pageAsks = asked.filter((u) => u.includes('/api/channels/search/full') && u.includes('page=')).length; out.fullBefore = fullBefore;
    out.s1Moved = Math.abs(s1.getBoundingClientRect().top + list.scrollTop - s1Before); out.s1Same = s1.querySelectorAll('.chan-search-hit').length === s1Rows;
    const hit = d.querySelector('.chan-search-vendor .chan-search-vhit');
    const vid = hit.dataset.vid;
    hit.click();
    let sheet = null;
    for (let i = 0; i < 80; i++) { sheet = document.getElementById('chan-around-sheet'); if (sheet && sheet.querySelector('.chanmsg')) break; await sleep(150); }
    out.sheet = !!sheet; out.sheetTitle = !!(sheet && sheet.textContent.includes('这条消息前后')); out.sheetNote = !!(sheet && /没有保存/.test(sheet.textContent));
    out.found = !!(sheet && [...sheet.querySelectorAll('.chanmsg.chanmsg-found')].some((r) => r.dataset.vid === vid)); out.vid = vid;
    out.openBtn = !!(sheet && sheet.querySelector('.chan-around-open'));
    const st = await f0.call(window, '/api/channels/fake-poll/fake-poll-ops/messages?limit=200').then((r) => r.json()).catch(() => null);
    out.storedArchive = st && Array.isArray(st.records) ? st.records.filter((r) => /-old-|-older-|-arch-/.test(String(r.vendorId))).length : -1;
    document.querySelectorAll('#chan-around-sheet, #chan-search-dialog').forEach((x) => { const c = x.closest('.modal-overlay') || x; c.remove(); });
    box.value = ''; box.dispatchEvent(new Event('input', { bubbles: true }));   // the panel as the later legs expect it (no filter)
    await sleep(400);
    return out;
  } finally { window.fetch = f0; }
})()`);
ok(gateOf(fsr) && !fsr.fail && fsr.typed === 0, '⑪ typing "budget" in the panel\'s filter box asks NO search (V4 — only the press does)', JSON.stringify(fsr));
// ckpt61 hosted cure (633adcf2e, the plain-words pass): when nothing saved matched and the vendor was asked, section one's line
// says so BESIDE what it covered («本机保存的消息里没有匹配 · 搜了本机保存的 N 个对话») — both clauses pinned, the coverage
// clause no longer anchored at the line's start; the «nothing saved» clause required exactly when section one shows no hit
const covLine = (f) => !!f && (f.saved === 0 ? [`${zhSays('No saved message matches')} · `] : ['']).some((head) => f.cov.startsWith(head) && zhLike('Searched the {n} conversations saved here', { whole: true, as: { n: '\\d+' } }).test(f.cov.slice(head.length)));   // the product's two shapes, exactly
ok(!covLine({ cov: zhSays('Searched the {n} conversations saved here', { n: 17 }), saved: 0 }) && !covLine({ cov: zhSays('No saved message matches'), saved: 0 }) && !covLine({ cov: `${zhSays('No saved message matches')} · ${zhSays('Searched the {n} conversations saved here', { n: 17 })}`, saved: 3 }) && !covLine({ cov: `${zhSays('Searched the {n} conversations saved here', { n: 17 })} · ${zhSays('No saved message matches')}`, saved: 0 }) && !covLine({ cov: `${zhSays('Searched the {n} conversations saved here', { n: 17 })} · x`, saved: 3 }) && gateOf(covLine({ cov: `${zhSays('No saved message matches')} · ${zhSays('Searched the {n} conversations saved here', { n: 17 })}`, saved: 0 })) && verdictOf(covLine({ cov: zhSays('Searched the {n} conversations saved here', { n: 17 }), saved: 3 })),
  '⑪ RED CONTROL of the coverage leg: the release\'s line with no saved hit (the «nothing saved» clause missing), the clause alone (no coverage), the clause beside saved hits, the clauses reversed and an extra clause are each refused; the product\'s two shapes pass');
ok(gateOf(fsr) && gateOf(fsr.heads) && fsr.heads[0] === '已保存的消息' && gateOf(/^更早的消息 — 来自.+的搜索$/.test(fsr.heads[1] || '')) && verdictOf(covLine(fsr)), '⑪ the press: section one "已保存的消息" with what it covered — and, when nothing saved matched and the vendor was asked, that nothing saved matched — section two "更早的消息 — 来自…的搜索" below it (zh)', JSON.stringify(fsr && { heads: fsr.heads, cov: fsr.cov, saved: fsr.saved }));
ok(gateOf(fsr) && fsr.n1 === 20 && fsr.chips === fsr.n1 && fsr.chip === zhSays('Not saved here') && fsr.unknown >= 1 && !fsr.snippetMarkup && verdictOf(fsr.vstat.some((x) => /又向.+查了全部历史：找到 20 条更早的/.test(x))), '⑪ two pages of the vendor\'s older hits, each chipped 未保存在本机, a conversation never synced named 一个尚未同步的对话, the snippet\'s markup stripped, the status line counts them', JSON.stringify(fsr && { n1: fsr.n1, chips: fsr.chips, chip: fsr.chip, unknown: fsr.unknown, vstat: fsr.vstat }));
ok(gateOf(fsr) && fsr.n2 > fsr.n1 && fsr.pageAsks >= 1 && fsr.s1Moved === 0 && verdictOf(fsr.s1Same), '⑪ scrolling to the end loads the next page by itself (no "Show more"), section one never moves', JSON.stringify(fsr && { n1: fsr.n1, n2: fsr.n2, pageAsks: fsr.pageAsks, moved: fsr.s1Moved }));
ok(gateOf(fsr) && gateOf(fsr.sheet) && gateOf(fsr.sheetTitle) && gateOf(fsr.sheetNote) && gateOf(fsr.found) && fsr.openBtn === false && fsr.storedArchive === 0, '⑪ a click opens 这条消息前后 — the found message marked among the vendor\'s records, said not saved, no "open" for a conversation never synced; nothing was stored', JSON.stringify(fsr && { sheet: fsr.sheet, title: fsr.sheetTitle, note: fsr.sheetNote, found: fsr.found, open: fsr.openBtn, stored: fsr.storedArchive }));
ok(gateOf(fsr) && fsr.openAsks === 0 && fsr.openPeeks === 1 && verdictOf(fsr.openSaid), '⑪ lane vendor-search-memo: the pre-filled open asks the vendor NOTHING — one peek=1 look at the memo, 按“搜索”才会问…; the press asks', JSON.stringify(fsr && { asks: fsr.openAsks, peeks: fsr.openPeeks, said: fsr.openSaid }));
// ── ⑪m lane vendor-search-memo (.230): THE MEMO IN THE DIALOG — opened from an agent's search row twice (the row's door
//    app.openChannelSearch): the network ring sees NO vendor-asking /search/full on either open (⑪'s press is remembered:
//    its hits come back with their age); 重新搜索 ⇒ exactly one ──
const fsm = await p1.evaljs(`(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const asked = []; const f0 = window.fetch; window.fetch = (u, o) => { asked.push(String(u)); return f0.call(window, u, o); };
  const dlg = () => document.getElementById('chan-search-dialog');
  const full = () => asked.filter((u) => u.includes('/api/channels/search/full'));
  const shut = () => document.querySelectorAll('#chan-search-dialog').forEach((x) => { const c = x.closest('.modal-overlay') || x; c.remove(); });
  const open = async () => {
    const n0 = full().length;
    app.openChannelSearch({ adapterIds: ['fake-poll'], q: 'budget' });
    for (let i = 0; i < 80; i++) { if (dlg() && dlg().querySelector('.chan-search-again')) break; await sleep(150); }
    const d = dlg(), mine = full().slice(n0);
    return { asks: mine.filter((u) => !u.includes('peek=1')).length, peeks: mine.filter((u) => u.includes('peek=1')).length, hits: d ? d.querySelectorAll('.chan-search-vendor .chan-search-vhit').length : -1, memo: d ? ((d.querySelector('.chan-search-memo') || {}).textContent || '') : '', again: !!(d && d.querySelector('.chan-search-again')) };
  };
  try {
    const o1 = await open(); shut(); await sleep(300);
    const o2 = await open();
    if (!dlg() || !dlg().querySelector('.chan-search-again')) return { o1, o2, fail: 'no 重新搜索' };
    await sleep(2100);   // past the owner's 2 s press floor (⑪'s last page) — the floor is today's rule, not this leg's
    const n0 = full().length;
    dlg().querySelector('.chan-search-again').click();
    for (let i = 0; i < 80; i++) { if (dlg().querySelectorAll('.chan-search-vendor .chan-search-vhit').length && !dlg().querySelector('.chan-search-memo') && /找到|可能相关/.test(dlg().textContent)) break; await sleep(150); }
    const ag = full().slice(n0);
    const out = { o1, o2, againAsks: ag.length, againFlag: ag.filter((u) => u.includes('again=1')).length, urls: ag.map((u) => u.replace(/^[^?]*[?]/, '').replace(/q=[^&]*&?/, '')), afterHits: dlg().querySelectorAll('.chan-search-vendor .chan-search-vhit').length, afterMemo: !!dlg().querySelector('.chan-search-memo') };
    shut();
    return out;
  } finally { window.fetch = f0; }
})()`);
ok(gateOf(fsm) && gateOf(fsm.o1) && gateOf(fsm.o2) && fsm.o1.asks === 0 && fsm.o2.asks === 0 && fsm.o1.peeks === 1 && fsm.o2.peeks === 1 && fsm.o1.hits >= 10 && fsm.o2.hits === fsm.o1.hits && gateOf(/来自.*的搜索/.test(fsm.o2.memo)) && verdictOf(fsm.o2.again), '⑪m opened from an agent\'s row twice: 0 vendor-asking /search/full on each open — ⑪\'s press answers from the memo with its age (来自…的搜索) and 重新搜索', JSON.stringify(fsm));
ok(gateOf(fsm) && fsm.againAsks === 1 && fsm.againFlag === 1 && fsm.afterHits >= 10 && !fsm.afterMemo, '⑪m 重新搜索 = exactly ONE /search/full (again=1); the fresh answer carries no age line', JSON.stringify(fsm));
// ── ⑪s lane search-card-open (.233; the owner: 「既然 agent 进行了搜索说明 vibespace 已经获取到了相关 data，为啥我点不开？」):
//    the dialog opened the way an agent's search row opens it (its conversation, its hit refs, its memo key): the hit the
//    saved copy lacks is SHOWN from the memo (0 vendor-asking /search/full), section two's head carries the agent count,
//    a click opens 这条消息前后; with nothing remembered the line says so beside 重新搜索 ──
const fss = await p1.evaljs(`(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const asked = []; const f0 = window.fetch; window.fetch = (u, o) => { asked.push(String(u)); return f0.call(window, u, o); };
  const dlg = () => document.getElementById('chan-search-dialog');
  const full = () => asked.filter((u) => u.includes('/api/channels/search/full'));
  const shut = () => document.querySelectorAll('#chan-search-dialog, #chan-around-sheet').forEach((x) => { const c = x.closest('.modal-overlay') || x; c.remove(); });
  try {
    const pk = await (await f0('/api/channels/search/full?adapter=fake-poll&q=budget&peek=1')).json();
    const h = (pk.hits || []).find((x) => x.known);
    if (!h) return { fail: 'no remembered known hit', pk: Object.keys(pk) };
    const n0 = full().length;
    app.openChannelSearch({ adapterIds: ['fake-poll'], q: 'budget', convId: h.convId, convTitle: 'Ops', hits: [{ msgId: h.vendorId, at: h.at }], memo: 'all', searchedAt: Date.now() - 120e3 });
    for (let i = 0; i < 80; i++) { if (dlg() && dlg().querySelector('.chan-search-vhit[data-vid="' + h.vendorId + '"]')) break; await sleep(150); }
    const d = dlg(), mine = full().slice(n0);
    const row = d && d.querySelector('.chan-search-vhit[data-vid="' + h.vendorId + '"]');
    const out = { asks: mine.filter((u) => !u.includes('peek=1')).length, scoped: mine.filter((u) => u.includes('memo=all') && u.includes('conv=')).length, row: !!row, head: d ? ((d.querySelector('.chan-search-vendor .chan-search-sec-head') || {}).textContent || '') : '', top: d ? ((d.querySelector('.chan-flow-status') || {}).textContent || '') : '', memo: d ? ((d.querySelector('.chan-search-memo') || {}).textContent || '') : '' };
    if (row) { row.click(); for (let i = 0; i < 60; i++) { if (document.getElementById('chan-around-sheet')) break; await sleep(150); } }
    out.around = !!document.getElementById('chan-around-sheet');
    shut(); await sleep(300);
    const n1 = full().length;
    app.openChannelSearch({ adapterIds: ['fake-poll'], q: 'zzqx never asked', convId: h.convId, convTitle: 'Ops', hits: [{ msgId: 'zzqx-1', at: 1 }], memo: 'all', searchedAt: Date.now() - 180e3 });
    for (let i = 0; i < 80; i++) { if (dlg() && /没有记住/.test(dlg().textContent)) break; await sleep(150); }
    const g = dlg();
    out.gone = { asks: full().slice(n1).filter((u) => !u.includes('peek=1')).length, said: g ? ((g.querySelector('.chan-search-vstatus') || {}).textContent || '') : '', again: !!(g && g.querySelector('.chan-search-again')) };
    shut();
    return out;
  } finally { window.fetch = f0; }
})()`);
ok(gateOf(fss) && !fss.fail && fss.asks === 0 && fss.scoped === 1 && gateOf(fss.row) && gateOf(/智能体的命中里有 1 条已不在保存的副本中/.test(fss.head)) && !/不在保存的副本/.test(fss.top) && verdictOf(/来自/.test(fss.memo)), '⑪s opened like an agent\'s row (its conversation, hit refs, memo key): the hit the saved copy lacks is SHOWN from the memo, 0 vendor-asking /search/full; the agent count is section two\'s head, not the top line', JSON.stringify(fss));
ok(gateOf(fss) && gateOf(fss.around) && gateOf(fss.gone) && fss.gone.asks === 0 && gateOf(/智能体.*搜过.*这里没有记住它的结果/.test(fss.gone.said)) && verdictOf(fss.gone.again), '⑪s the shown hit opens 这条消息前后; nothing remembered ⇒ "智能体…搜过…——这里没有记住它的结果" beside 重新搜索, still 0 asks', JSON.stringify(fss && fss.gone));
// ── ⑪c lane mirror-green-channels (the Actions mirror, 2.369.203/.204: ⑪ red as "30 at the first look" AND as "the scroll
//    to the end asked nothing"): the dialog's next page hung on an IntersectionObserver CROSSING. With the runner's fonts a
//    vendor row is 40 px and the first answer left section two's end at 904 px of the observer's 914 px reach (one screen
//    ahead of a 457 px list) — inside it, so it never crossed again: stuck; when the observer's first look came after that
//    answer landed it asked the next page with nobody scrolling. 42 px rows (this machine's fonts) put the end at 944 px —
//    outside — and ⑪ passed here. THE CONSTRUCTION, on any machine's fonts: the list pinned to 400 px and the rows to
//    22 px, so the end lands inside one screen ahead while the list still scrolls. Nothing may ask a page before the
//    person scrolls; the scroll to the end must ask one. The same leg on the pre-fix bundle is a CONTROL at the end.
const GEO_LEG = `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const asked = []; const f0 = window.fetch; window.fetch = (u, o) => { if (String(u).includes('/api/channels/search/full')) asked.push(String(u)); return f0.call(window, u, o); };
  const css = document.createElement('style');
  css.textContent = '.chan-search-results{height:400px!important;max-height:400px!important;min-height:400px!important;flex:none!important}.chan-search-hit,.chan-search-vhit{height:22px!important;min-height:0!important;max-height:22px!important;overflow:hidden!important;box-sizing:border-box!important;padding-top:0!important;padding-bottom:0!important}';
  document.head.appendChild(css);
  try {
    const box = document.querySelector('.rail-panel-channels input[data-channel-filter]');
    if (!box) return { fail: 'no filter box' };
    box.value = 'budget'; box.dispatchEvent(new Event('input', { bubbles: true }));
    let sm = null;
    for (let i = 0; i < 40 && !sm; i++) { sm = [...document.querySelectorAll('.rail-panel-channels .chan-more-btn')].find((b) => /budget/.test(b.textContent)); if (!sm) await sleep(150); }
    if (!sm) return { fail: 'no "search messages for" toggle' };
    sm.click();
    const dlg = () => document.getElementById('chan-search-dialog');
    for (let i = 0; i < 100; i++) { if (dlg() && dlg().querySelector('.chan-search-vendor .chan-search-vhit') && /找到|可能相关/.test(dlg().textContent)) break; await sleep(150); }
    const d = dlg();
    if (!d) return { fail: 'no dialog' };
    const list = d.querySelector('.chan-search-results'), sent = d.querySelector('.chan-search-sentinel');
    const vh = () => d.querySelectorAll('.chan-search-vendor .chan-search-vhit').length;
    const pages = () => asked.filter((u) => u.includes('page=')).length;
    await sleep(1500);   // a late first look of an observer, a re-layout: whatever would ask with nobody scrolling has had its chance
    const out = { n1: vh(), before: pages(), ch: list.clientHeight, sh: list.scrollHeight, end: Math.round(sent.getBoundingClientRect().top - list.getBoundingClientRect().top) };
    list.scrollTop = list.scrollHeight;
    for (let i = 0; i < 80 && vh() === out.n1; i++) await sleep(150);
    out.n2 = vh(); out.after = pages() - out.before;
    return out;
  } finally {
    window.fetch = f0; css.remove();
    document.querySelectorAll('#chan-around-sheet, #chan-search-dialog').forEach((x) => { const c = x.closest('.modal-overlay') || x; c.remove(); });
    const box = document.querySelector('.rail-panel-channels input[data-channel-filter]');
    if (box) { box.value = ''; box.dispatchEvent(new Event('input', { bubbles: true })); }
    await sleep(400);
  }
})()`;
const geo = await p1.evaljs(GEO_LEG);
ok(gateOf(geo) && !geo.fail && geo.sh > geo.ch && geo.end <= 2 * geo.ch, `⑪c CONSTRUCTION: after the first answer section two's end is INSIDE one screen ahead (${geo && geo.end} px ≤ 2 × ${geo && geo.ch} px) and the list still scrolls (${geo && geo.sh} px of content)`, JSON.stringify(geo));
ok(gateOf(geo) && geo.before === 0 && geo.n1 > 0 && geo.after >= 1 && geo.n2 > geo.n1, `⑪c no page is asked before the person scrolls (${geo && geo.before}), and the scroll to the end asks one (${geo && geo.after}: ${geo && geo.n1} → ${geo && geo.n2} older hits)`, JSON.stringify(geo));

// ── ⑪b lane around-sheet-fix: THE AROUND SHEET'S RECT CENSUS — zh / en / ja (a fresh page each), the desktop window
//    and a 390 px phone; the hit = the fake vendor's `ops-old-2`, whose window holds the archive's picture row (李天雨) ──
const AROUND_RECT = (vid) => `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const asked = []; const f0 = window.fetch; window.fetch = (u, o) => { asked.push(String(u)); return f0.call(window, u, o); };
  try {
    let d = document.getElementById('chan-search-dialog');
    if (!d) {
      const box = document.querySelector('.rail-panel-channels input[data-channel-filter]');
      if (!box) return { fail: 'no filter box' };
      box.value = 'budget'; box.dispatchEvent(new Event('input', { bubbles: true }));
      let sm = null;
      for (let i = 0; i < 40 && !sm; i++) { sm = [...document.querySelectorAll('.rail-panel-channels .chan-more-btn')].find((b) => /budget/.test(b.textContent)); if (!sm) await sleep(150); }
      if (!sm) return { fail: 'no "search messages for" toggle' };
      sm.click();
    }
    let hit = null;
    for (let i = 0; i < 120 && !hit; i++) { d = document.getElementById('chan-search-dialog'); hit = d && d.querySelector('.chan-search-vendor .chan-search-vhit[data-vid="${vid}"]'); if (!hit) await sleep(150); }
    if (!hit) return { fail: 'no vendor hit ${vid}', text: d ? d.textContent.slice(0, 300) : null };
    hit.click();
    let sheet = null, pic = null;
    for (let i = 0; i < 80; i++) { sheet = document.getElementById('chan-around-sheet'); pic = sheet && sheet.querySelector('.chanmsg[data-vid$="-ops-old-pic"]'); if (pic) break; await sleep(150); }
    if (!pic) return { fail: 'no picture row in the sheet', text: sheet ? sheet.textContent.slice(0, 300) : null };
    await sleep(1500);   // a thumbnail that would fail has failed (its chip drawn) — the pre-fix "未找到 重试"
    const list = sheet.querySelector('.chan-around-list');
    const L = list.getBoundingClientRect();
    const inner = { l: L.left + list.clientLeft, r: L.left + list.clientLeft + list.clientWidth };
    const R = (x) => { const r = x.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom }; };
    const firstLine = (row) => {
      const body = row.querySelector(':scope > .chanmsg-body');
      if (!body) return null;
      const w = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
      for (let n = w.nextNode(); n; n = w.nextNode()) {
        if (!n.textContent.trim()) continue;
        const rg = document.createRange(); rg.selectNodeContents(n);
        const rs = [...rg.getClientRects()].filter((q) => q.width > 0);
        if (rs.length) return { l: rs[0].left, r: rs[0].right, t: rs[0].top, b: rs[0].bottom };
      }
      return null;
    };
    const meet = (a, b) => a.l < b.r - 0.5 && b.l < a.r - 0.5 && a.t < b.b - 0.5 && b.t < a.b - 0.5;
    const rows = [...list.querySelectorAll(':scope > .chanmsg')];
    const bad = [];
    for (const row of rows) {
      const vidR = row.dataset.vid;
      const av = row.querySelector(':scope > .chanmsg-av'), who = row.querySelector(':scope > .chanmsg-head .chanmsg-who');
      const parts = { avatar: av && R(av), name: who && R(who), line: firstLine(row) };
      row.querySelectorAll('.chanmsg-att').forEach((c, i) => { parts['chip' + i] = R(c); });
      for (const [k, q] of Object.entries(parts)) {
        if (!q) continue;
        if (q.l < inner.l - 0.5) bad.push(vidR + ' ' + k + ' starts left of the list (' + Math.round(q.l) + ' < ' + Math.round(inner.l) + ')');
        if (q.r > inner.r + 0.5) bad.push(vidR + ' ' + k + ' ends right of the list (' + Math.round(q.r) + ' > ' + Math.round(inner.r) + ')');
        if (k !== 'avatar' && parts.avatar && meet(parts.avatar, q)) bad.push(vidR + ' the avatar covers the ' + k);
      }
    }
    const f = list.querySelector('.chanmsg-found');
    const fr = f && f.getBoundingClientRect();
    const mid = L.top + list.clientTop + list.clientHeight / 2;
    const dy = fr ? Math.round((fr.top + fr.height / 2) - mid) : null;
    const top = list.scrollTop <= 0, end = list.scrollTop >= list.scrollHeight - list.clientHeight - 1;
    const dlg = sheet.querySelector('.dialog').getBoundingClientRect();
    const picChip = pic.querySelector('.chanmsg-att-unsaved');
    const out = {
      rows: rows.length, named: rows.filter((r) => r.querySelector(':scope > .chanmsg-head .chanmsg-who')).length, bad,
      scroll: { sw: list.scrollWidth, cw: list.clientWidth, sl: list.scrollLeft },
      centred: !!fr && (Math.abs(dy) <= 2 || (dy < 0 && top) || (dy > 0 && end)), dy, st: list.scrollTop,
      page: { x: Math.round(document.scrollingElement.scrollLeft), y: Math.round(document.scrollingElement.scrollTop) },
      dialog: { l: Math.round(dlg.left), r: Math.round(dlg.right), vw: innerWidth }, dialogIn: dlg.left >= 0 && dlg.right <= innerWidth,
      pic: { who: (pic.querySelector('.chanmsg-who') || {}).textContent || '', chip: picChip ? (picChip.querySelector('.chanmsg-att-why') || {}).textContent : null,
        thumb: !!pic.querySelector('img.chanmsg-thumb'), refused: !!pic.querySelector('[data-refused]'), retry: !!pic.querySelector('.chanmsg-att-retry'), words: pic.textContent },
      // asks naming THIS picture (a fetch or an <img> load — resource timing sees both); the page's restored windows
      // load their own thumbnails, which are not the sheet's
      attAsks: asked.filter((u) => u.includes('ops-old-pic-img')).length + performance.getEntriesByType('resource').filter((e) => e.name.includes('ops-old-pic-img')).length,
      picYear: new Date(Number(pic.dataset.at)).getFullYear(), days: [...list.querySelectorAll(':scope > .chanmsg-day')].map((x) => x.textContent), dayBefore: (() => { let e = pic.previousElementSibling; while (e && !e.classList.contains('chanmsg-day')) e = e.previousElementSibling; return e ? e.textContent : null; })(),
    };
    sheet.querySelector('.dialog-close').click();
    return out;
  } finally { window.fetch = f0; }
})()`;
const AROUND_CHIP = { zh: '未保存 — 打开对话查看', en: 'not saved — open the conversation to see it', ja: '未保存 — 会話を開いて確認できます' };
for (const lang of ['zh', 'en', 'ja']) {
  const pc = await newPage();
  ok(verdictOf(await pc.load(lang)), `⑪b a fresh page loaded the app (${lang})`);
  const pp = await pc.evaljs(PANEL);
  ok(verdictOf(pp.ok), `⑪b ${lang}: the Channels panel renders`, JSON.stringify(pp).slice(0, 200));
  for (const [tag, metrics] of [['desktop', null], ['390 px', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }]]) {
    if (metrics) { await pc.cdp('Emulation.setDeviceMetricsOverride', metrics); await sleep(600); }
    const c = await pc.evaljs(AROUND_RECT('fake-poll-ops-old-2'));
    ok(gateOf(c) && !c.fail && c.rows >= 10 && c.named >= 10 && !c.bad.length && c.scroll.sw <= c.scroll.cw && c.scroll.sl === 0, `⑪b ${lang} ${tag}: every row's avatar, name, first line and chip inside the list (${c && c.rows} rows), the avatar on none of them, scrollWidth ${c && c.scroll && c.scroll.sw} <= clientWidth ${c && c.scroll && c.scroll.cw}`, JSON.stringify(c && { fail: c.fail, text: c.text, n: (c.bad || []).length, bad: (c.bad || []).slice(0, 6), scroll: c.scroll, rows: c.rows, named: c.named }));
    ok(gateOf(c) && gateOf(c.centred) && gateOf(c.page) && c.page.x === 0 && c.page.y === 0 && verdictOf(c.dialogIn), `⑪b ${lang} ${tag}: the found row centred in the list, vertically only — the page never scrolled, the sheet inside the screen`, JSON.stringify(c && { centred: c.centred, dy: c.dy, st: c.st, page: c.page, dialog: c.dialog }));
    // the fake archive is 400 days old: the picture's day is ANOTHER year's, so its separator names the year
    ok(gateOf(c) && gateOf(c.days) && c.days.length >= 2 && gateOf(c.dayBefore) && c.picYear < new Date().getFullYear() && verdictOf(c.dayBefore.includes(String(c.picYear))), `⑪b ${lang} ${tag}: the window's day separators — the picture row's day is named above it WITH its year (${c && c.dayBefore}), ${c && c.days && c.days.length} days in the sheet`, JSON.stringify(c && { days: c.days, dayBefore: c.dayBefore, picYear: c.picYear }));
    ok(gateOf(c) && gateOf(c.pic) && c.pic.who === '李天雨' && c.pic.chip === AROUND_CHIP[lang] && !c.pic.thumb && !c.pic.refused && !c.pic.retry && c.attAsks === 0, `⑪b ${lang} ${tag}: the vendor's picture VibeSpace never stored is the named chip "${AROUND_CHIP[lang]}" — no thumbnail, no "not found · Retry", our attachment route never asked for it`, JSON.stringify(c && { pic: c.pic, attAsks: c.attAsks }));
  }
  pc.close();
  pageClosed(FS, pc.key); try { await fetch(`http://127.0.0.1:${CDP_PORT}/json/close/${pc.id}`); } catch {}
}

// ── ④ the override from the row menu, persisted, on a second client, after a reload ──
const pick = await p1.evaljs(`(async () => {
  const row = document.querySelector('.rail-panel-channels .chan-row[data-conv="fake-poll/fake-poll-room-2"]');
  row.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, clientX: 220, clientY: 220 }));
  await new Promise((r) => setTimeout(r, 200));
  const head = [...document.querySelectorAll('.context-menu .context-menu-item')].find((x) => /刷新周期/.test(x.textContent));
  if (!head) return { fail: 'no 刷新周期 item' };
  head.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
  head.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  await new Promise((r) => setTimeout(r, 250));
  const minute = [...document.querySelectorAll('.context-menu .context-menu-item')].find((x) => x.textContent.trim() === '每分钟');
  if (!minute) return { fail: 'no 每分钟 item', items: [...document.querySelectorAll('.context-menu .context-menu-item')].map((x) => x.textContent.trim()) };
  minute.click();
  for (let i = 0; i < 40; i++) {
    const chip = document.querySelector('.rail-panel-channels .chan-row[data-conv="fake-poll/fake-poll-room-2"] .chan-chip');
    if (chip && /1\\s*分钟|1m/.test(chip.textContent)) return { chip: chip.textContent };
    await new Promise((r) => setTimeout(r, 150));
  }
  return { fail: 'the chip never showed the new period', chip: document.querySelector('.rail-panel-channels .chan-row[data-conv="fake-poll/fake-poll-room-2"] .chan-chip')?.textContent };
})()`);
ok(!pick.fail, 'the row menu 刷新周期 ▸ 每分钟 sets the override and the chip says it at once', JSON.stringify(pick));
const fv = await api('GET', '/api/channels/fake-poll/fake-poll-room-2');
ok(gateOf(fv.json.conversation) && gateOf(fv.json.conversation.refresh) && fv.json.conversation.refresh.every === 60 && fv.json.conversation.cadence.seconds === 60, 'the override is PERSISTED on the conversation (every 60 s, the scheduler\'s cadence)', JSON.stringify(fv.json.conversation && fv.json.conversation.refresh));
const p2 = await newPage();
ok(verdictOf(await p2.load()), 'page 2 loaded');
const p2rows = await p2.evaljs(PANEL);
const r2 = (p2rows.rows || []).find((r) => r.conv === 'fake-poll/fake-poll-room-2');
ok(gateOf(r2) && verdictOf(/1\s*分钟|1m/.test(r2.chip || '')), 'a SECOND client shows the same period on the same row', JSON.stringify(r2));
await p1.reload();
const after = await p1.evaljs(PANEL);
const r3 = (after.rows || []).find((r) => r.conv === 'fake-poll/fake-poll-room-2');
ok(gateOf(r3) && verdictOf(/1\s*分钟|1m/.test(r3.chip || '')), '…and a reload keeps it', JSON.stringify(r3));

// ── ⑤ R4 (2026-09-27): ACCESS and NOTIFICATION are TWO OPERATIONS, access first ──
// The owner: "你之前的交互的问题是把'让agent能访问对话'和'让agent会被通知'耦合在一起了" /
// "这实际上应该是两种不同的操作，前者是后者的前提". The owner's concrete case: the
// account is given to the GROUP 工作 with ACCESS ONLY (no notification), and to one
// agent with access + a WAKE on a filter; the card line names both with their modes.
// (No agent session runs on this scratch server: the agent's access is seeded through
// the route, and the dialog keeps a stored principal — "(此刻不在线)".)
const tgWork = await api('POST', '/api/tasks', { title: '工作' });
const GID = tgWork.json && tgWork.json.task && tgWork.json.task.id;
ok(tgWork.status === 200 && verdictOf(GID), 'FIXTURE: the Task Group 工作', JSON.stringify(tgWork.json));
let tgSeen = false;
for (let i = 0; i < 200 && !tgSeen; i++) { tgSeen = await p1.evaljs(`(window.app.sidebar._tasks || []).some((t) => t.title === '工作')`); if (!tgSeen) await sleep(150); }
ok(verdictOf(tgSeen), 'FIXTURE: page 1\'s Task Group mirror holds 工作 (the Grant access… picker offers it from there)');
// THE RUNNER'S ORDER, CONSTRUCTED (mirror-193, attempt 1): the seed below reached the server, and the 2-lane
// runner's page had not yet applied its `channels-updated` when 授权访问… opened — the dialog drew the panel's copy
// (no Xi ⇒ its default row = the first live agent, reader) and its whole-list Save wrote [reader, 工作] over Xi.
// Here page 1 HOLDS every `channels-updated` frame from before the seed until the dialog was judged: its panel copy
// is stale BY CONSTRUCTION on every machine, and the dialog must still draw — and save over — the server's lists.
const HOLD = (on) => `(() => {
  const w = window.app.ws, sock = w.ws;
  if (${on}) {
    if (window.__vsHeld) return { held: 'already' };
    // every URL the page fetches from here on (the dialog's fresh read is judged from it, never from the resource
    // timing buffer, which stops recording at 250 entries)
    window.__vsFetchLog = [];
    if (!window.__vsFetchWrapped) { window.__vsFetchWrapped = true; const f0 = window.fetch; window.fetch = function (u, ...r) { try { window.__vsFetchLog.push(String((u && u.url) || u)); } catch {} return f0.call(this, u, ...r); }; }
    const orig = sock.onmessage;
    window.__vsHeld = { sock, orig, frames: [] };
    sock.onmessage = (e) => { let ty = null; try { ty = JSON.parse(e.data).type; } catch {} if (ty === 'channels-updated') { window.__vsHeld.frames.push(e); return; } orig.call(sock, e); };
    return { held: true };
  }
  const h = window.__vsHeld; if (!h) return { released: 0 };
  h.sock.onmessage = h.orig; window.__vsHeld = null;
  for (const e of h.frames) h.orig.call(h.sock, e);
  return { released: h.frames.length };
})()`;
const PANEL_LINE = `(() => { const l = document.querySelector('.rail-panel-channels .chan-sec[data-adapter="fake-poll"] .chan-grain-line[data-grain="account"]'); return l ? l.textContent : ''; })()`;
ok((await p1.evaljs(HOLD(true))).held === true, 'CONSTRUCTION: page 1 holds its channels-updated frames (its panel copy will not hear of the seed)');
const seed = await api('PUT', '/api/channels/adapters/fake-poll/access', { base: await baseOf('/api/channels/adapters/fake-poll/access'), access: [{ principal: { kind: 'agent', id: 'agent-xi', name: 'Xi' }, authority: 'draft' }] });
ok(seed.status === 200 && gateOf(seed.json.ok) && seed.json.watchers.length === 0, 'FIXTURE: the agent Xi holds ACCESS to the whole account (the first operation, through its route) — no notification', JSON.stringify(seed.json));
const W_BAD = await api('PUT', '/api/channels/adapters/fake-poll/watchers', { base: await baseOf('/api/channels/adapters/fake-poll/watchers'), watchers: [{ principal: { kind: 'group', id: GID, name: '工作' }, notify: 'wake' }] });
ok(W_BAD.status === 400 && W_BAD.json.code === 'watcher-needs-access' && gateOf(W_BAD.json.principal) && W_BAD.json.principal.id === GID, 'a notification for 工作 BEFORE it has access is refused BY NAME (watcher-needs-access) — notification needs access', JSON.stringify(W_BAD.json));
// THE TOASTS A SAVE PRODUCED, JUDGED BY ARRIVAL (mirror-193, attempt 2: `[]` — the old judge counted the stack before
// the click and sliced the stack after it; a toast is capped at 4 and expires 3 s after it is shown, so an OLDER
// toast leaving during a slow save shifted the count and the new toast fell outside the slice). A MutationObserver
// on the page records every toast AS IT IS ADDED with its instant; a save is judged once its OUTCOME arrived — the
// dialog gone AND a toast recorded, or an error toast — under a deadline only for a save that never answers.
const TOAST_LOG = `if (!window.__vsToastLog) {
    window.__vsToastLog = [];
    new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) { const all = n.nodeType === 1 ? [n, ...n.querySelectorAll('.global-toast')] : []; for (const x of all) if (x.classList && x.classList.contains('global-toast')) window.__vsToastLog.push({ at: Date.now(), error: x.classList.contains('global-toast-error'), text: (x.querySelector('.global-toast-body') || x).textContent }); } }).observe(document.body, { childList: true, subtree: true });
  }`;
const SAVE_OUTCOME = (dlgId) => `async (saveBtn) => {
    const t0 = Date.now(), at0 = window.__vsToastLog.length;
    saveBtn.click();
    const since = () => window.__vsToastLog.slice(at0).map(({ error, text }) => ({ error, text }));
    for (let i = 0; i < 300; i++) { const ts = since(); const closed = !document.getElementById(${JSON.stringify(dlgId)}); if ((closed && ts.length) || ts.some((x) => x.error)) break; await new Promise((r) => setTimeout(r, 100)); }
    return { closed: !document.getElementById(${JSON.stringify(dlgId)}), toasts: since(), ms: Date.now() - t0 };
  }`;
const MENU = (item) => `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  for (let i = 0; i < 200 && !document.querySelector('.rail-panel-channels .chan-sec[data-adapter="fake-poll"] .chan-sec-more'); i++) await sleep(150);
  document.querySelector('.rail-panel-channels .chan-sec[data-adapter="fake-poll"] .chan-sec-more').click();
  await sleep(200);
  const items = [...document.querySelectorAll('.context-menu .context-menu-item')].map((x) => x.textContent.trim());
  const it = [...document.querySelectorAll('.context-menu .context-menu-item')].find((x) => x.textContent.trim() === ${JSON.stringify('%ITEM%')});
  if (!it) { document.querySelector('.context-menu') && document.querySelector('.context-menu').remove(); return { fail: 'no item', items }; }
  it.click();
  return { items };
})()`.replace('%ITEM%', item);
const m1 = await p1.evaljs(MENU('授权访问…'));
ok(!m1.fail && m1.items.indexOf('授权访问…') >= 0 && m1.items.indexOf('授权访问…') + 1 === m1.items.indexOf('通知…') && !m1.items.some((x) => /交给/.test(x)), 'the account ⋯ offers TWO operations, access first — 授权访问… then 通知… — and no 交给一个 agent… any more', JSON.stringify(m1.items));
const grant = await p1.evaljs(`(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  for (let i = 0; i < 300 && !document.getElementById('chan-access-dialog'); i++) await sleep(100);   // a deadline for a dialog that never opens (it re-reads the grain first)
  const dlg = document.getElementById('chan-access-dialog');
  if (!dlg) return { fail: 'Grant access… did not open' };
  const title = dlg.querySelector('.dialog-header h3').textContent;
  const sub = dlg.querySelector('.chan-dialog-sub') ? dlg.querySelector('.chan-dialog-sub').textContent : null;
  // channel-polish (2026-09-27): who = the ONE principal picker; a pick adds the principal's authority row
  const before = [...dlg.querySelectorAll('.chan-access-row .chan-access-who')].map((r) => r.textContent);
  // the evidence the construction held and the dialog read the server (mirror-193): the panel's copy has no Xi,
  // the dialog fetched the account's fresh view
  const panelLine = ${PANEL_LINE};
  const readFresh = (window.__vsFetchLog || []).some((u) => /\\/api\\/channels\\/adapters\\/fake-poll\\/view$/.test(u));
  for (let i = 0; i < 40 && !dlg.querySelector('.chan-access-pick .pp-row'); i++) await sleep(100);
  const opt = [...dlg.querySelectorAll('.chan-access-pick .pp-row')].find((o) => o.querySelector('.pp-name') && o.querySelector('.pp-name').textContent === '工作');
  if (!opt) return { fail: 'the group 工作 is not offered by the picker', opts: [...dlg.querySelectorAll('.chan-access-pick .pp-row')].map((o) => o.textContent) };
  opt.click(); await sleep(50);
  ${TOAST_LOG}
  const out = await (${SAVE_OUTCOME('chan-access-dialog')})([...dlg.querySelectorAll('button')].find((b) => b.textContent.trim() === '保存'));
  return { title, sub, before, panelLine, readFresh, ...out };
})()`);
const released = await p1.evaljs(HOLD(false));
ok(!grant.fail && !/Xi/.test(grant.panelLine) && released.released > 0, `CONSTRUCTION held: when the dialog opened, page 1's panel copy had not heard of Xi (its account line: "${grant.panelLine}"; ${released.released} held frame(s) released after)`, JSON.stringify({ panelLine: grant.panelLine, released }));
ok(!grant.fail && grant.title === '谁可以在这里阅读和操作？' && gateOf(/^整个账号 —— /.test(grant.sub || '')) && grant.before.length === 1 && gateOf(/Xi/.test(grant.before[0])) && verdictOf(grant.readFresh), '授权访问… asks "谁可以在这里阅读和操作？" over "整个账号 —— …" (channel-polish: plain words) with the account\'s access rows as the SERVER holds them (Xi, kept though not live) — read fresh (GET …/adapters/fake-poll/view), never from the stale panel copy (mirror-193)', JSON.stringify(grant));
ok(gateOf(grant.closed) && !(grant.toasts || []).some((x) => x.error) && verdictOf((grant.toasts || []).some((x) => /访问权限已保存/.test(x.text) && /通知…/.test(x.text))), 'adding 组 · 工作 and saving closes with the toast "访问权限已保存 … 除非添加通知（通知…），否则不会唤醒任何人"', JSON.stringify(grant.toasts));
const acc1 = ((await api('GET', '/api/channels')).json.adapters || []).find((x) => x.id === 'fake-poll').accountGrain;
ok(gateOf(acc1) && acc1.access.map((r) => `${r.principal.name}:${r.authority}`).sort().join() === 'Xi:draft,工作:draft' && acc1.watchers.length === 0, 'the wire: ACCESS = Xi + 工作 (both draft), WATCHERS = none', JSON.stringify(acc1 && { access: acc1.access, watchers: acc1.watchers }));
const m2 = await p1.evaljs(MENU('通知…'));
ok(!m2.fail, 'the account ⋯ 通知… opens', JSON.stringify(m2));
const notify = await p1.evaljs(`(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  for (let i = 0; i < 300 && !document.querySelector('#chan-notify-dialog .chan-watch-row'); i++) await sleep(100);   // a deadline for a dialog that never opens (it re-reads the grain first)
  const dlg = document.getElementById('chan-notify-dialog');
  if (!dlg) return { fail: 'Notify… did not open' };
  const row = dlg.querySelector('.chan-watch-row');
  // channel-polish: who = the compact principal picker (its list in a popover)
  row.querySelector('.chan-watch-who .pp-trigger').click(); await sleep(100);
  const picker = [...document.querySelectorAll('.pp-pop .pp-row .pp-name')].map((o) => o.textContent);
  const addNote = [...dlg.querySelectorAll('button')].find((b) => b.textContent.trim() === '添加通知');
  [...document.querySelectorAll('.pp-pop .pp-row')].find((o) => /Xi/.test(o.textContent)).click(); await sleep(50);
  row.querySelector('input[type=radio][value=rule]').click(); await sleep(50);   // ② "只有符合规则的消息…"
  row.querySelector('input[type=radio][value=wake]').click(); await sleep(50);   // lane channel-agent-watch W5: a NEW row starts at next turn (free) — Xi is WOKEN on its filter, so the owner picks "Wake it now"
  [...row.querySelectorAll('button')].find((b) => b.textContent.trim() === '添加规则').click(); await sleep(50);
  const inp = row.querySelector('.chan-af-rule input'); inp.value = 'deploy'; inp.dispatchEvent(new Event('input'));
  for (let i = 0; i < 40; i++) { const st = row.querySelector('.chan-af-stat'); if (st && !/估算中|估计中|Estimating/.test(st.textContent)) break; await sleep(150); }
  const estimate = row.querySelector('.chan-af-stat').textContent;
  const total = dlg.querySelector('.chan-watch-total') ? dlg.querySelector('.chan-watch-total').textContent : null;
  ${TOAST_LOG}
  const out = await (${SAVE_OUTCOME('chan-notify-dialog')})([...dlg.querySelectorAll('button')].find((b) => b.textContent.trim() === '保存'));
  return { picker, canAdd: !!addNote && addNote.style.display !== 'none', estimate, total, ...out };
})()`);
ok(!notify.fail && notify.picker.length === 2 && gateOf(notify.picker.some((o) => /Xi/.test(o))) && verdictOf(notify.picker.includes('工作')), 'the NOTIFY picker is EXACTLY the account\'s access list (Xi, 工作) — nobody without access is offered', JSON.stringify(notify.picker));
ok(gateOf(notify.closed) && !(notify.toasts || []).some((x) => x.error) && verdictOf(/每天约/.test(notify.total || '')), 'one watcher (Xi, wake, 按过滤器 keyword deploy) saves with no error; the total line sums the ceilings', JSON.stringify(notify));
const acc2 = ((await api('GET', '/api/channels')).json.adapters || []).find((x) => x.id === 'fake-poll').accountGrain;
ok(gateOf(acc2) && acc2.watchers.length === 1 && acc2.watchers[0].principal.name === 'Xi' && acc2.watchers[0].notify === 'wake' && acc2.watchers[0].mode === 'filtered' && gateOf(acc2.watchers[0].filter) && acc2.watchers[0].filter.rules[0].value === 'deploy' && acc2.access.length === 2, 'the wire: Xi WATCHES (wake on its filter); 工作 has ACCESS ONLY — no watcher', JSON.stringify(acc2 && acc2.watchers));
const CARD = '访问：Xi（起草）, 组 · 工作（起草） · 通知：Xi 每批唤醒 按过滤器';
const card = await p1.evaljs(`(async () => {
  for (let i = 0; i < 60; i++) { const l = document.querySelector('.rail-panel-channels .chan-sec[data-adapter="fake-poll"] .chan-grain-line[data-grain="account"]'); if (l && /通知：Xi/.test(l.textContent)) return l.textContent; await new Promise((r) => setTimeout(r, 200)); }
  const l = document.querySelector('.rail-panel-channels .chan-sec[data-adapter="fake-poll"] .chan-grain-line[data-grain="account"]'); return l ? l.textContent : null;
})()`);
ok(card === CARD, `THE OWNER'S CASE on the account card: "${card}" — both principals with their modes (工作 access only, Xi woken on a filter)`, card);
// R4 verify r1: the SECOND client (page 2, open since ④) shows the same line off the broadcast — no reload
const card2 = await p2.evaljs(`(async () => {
  for (let i = 0; i < 60; i++) { const l = document.querySelector('.rail-panel-channels .chan-sec[data-adapter="fake-poll"] .chan-grain-line[data-grain="account"]'); if (l && /通知：Xi/.test(l.textContent)) return l.textContent; await new Promise((r) => setTimeout(r, 200)); }
  const l = document.querySelector('.rail-panel-channels .chan-sec[data-adapter="fake-poll"] .chan-grain-line[data-grain="account"]'); return l ? l.textContent : null;
})()`);
ok(card2 === CARD, `a SECOND client shows the same access + notification line without a reload: "${card2}"`, card2);
// lane channels-list-polish (2.369.214, the owner's item 6): a row draws the access / notification line ONLY where the
// conversation's OWN grain differs from the account's — an inherited row says nothing (the card above says it once)
const ROWS_NOW = `(async () => {
  for (let i = 0; i < 60; i++) {
    const rows = [...document.querySelectorAll('.rail-panel-channels .chan-row')].filter((r) => (r.dataset.conv || '').startsWith('fake-poll/'));
    if (rows.length === 5) return { rows: rows.map((r) => { const a = r.querySelector('.chan-row-assign'); return { conv: r.dataset.conv, assign: a ? a.textContent : null, grain: a ? a.dataset.grain : null }; }) };
    await new Promise((r) => setTimeout(r, 200));
  }
  return { fail: 'the 5 rows of the account never drew' };
})()`;
const inh = await p1.evaljs(ROWS_NOW);
ok(!inh.fail && inh.rows.length === 5 && verdictOf(inh.rows.every((r) => r.assign === null)), 'an INHERITED row says nothing: none of the account\'s 5 rows draws the access / notification line (the account card says it once)', JSON.stringify(inh));
const OVR = ((inh.rows || []).map((r) => r.conv.slice('fake-poll/'.length)).filter((c) => !/^fake-poll-room-[123]$/.test(c))[0]) || 'fake-poll-room-1';
// a row's assignment is its LEAD watcher's grain (effectiveView): the conversation's OWN grain = its own access + its own watcher
const XI = { kind: 'agent', id: 'agent-xi', name: 'Xi' };
const ovAcc = await api('PUT', `/api/channels/fake-poll/${encodeURIComponent(OVR)}/access`, { base: await baseOf(`/api/channels/fake-poll/${encodeURIComponent(OVR)}/access`), access: [{ principal: XI, authority: 'draft' }] });
const ovSet = ovAcc.status === 200 ? await api('PUT', `/api/channels/fake-poll/${encodeURIComponent(OVR)}/watchers`, { base: await baseOf(`/api/channels/fake-poll/${encodeURIComponent(OVR)}/watchers`), watchers: [{ principal: XI, notify: 'wake' }] }) : ovAcc;
const ROW_OF = (conv, want) => `(async () => {
  for (let i = 0; i < 60; i++) {
    const r = document.querySelector('.rail-panel-channels .chan-row[data-conv="fake-poll/${conv}"]');
    const a = r && r.querySelector('.chan-row-assign');
    if (${want} ? !!a : (r && !a)) return { assign: a ? a.textContent : null, grain: a ? a.dataset.grain : null, others: [...document.querySelectorAll('.rail-panel-channels .chan-row')].filter((x) => (x.dataset.conv || '').startsWith('fake-poll/') && x !== r && x.querySelector('.chan-row-assign')).length };
    await new Promise((r) => setTimeout(r, 200));
  }
  return { fail: 'timed out', want: ${want} };
})()`;
const ov = await p1.evaljs(ROW_OF(OVR, true));
ok(ovAcc.status === 200 && ovSet.status === 200 && !ov.fail && ov.grain === 'conversation' && gateOf(/^与账号不同：/.test(ov.assign || '')) && gateOf(/Xi/.test(ov.assign)) && ov.others === 0, `a conversation given its OWN grain (access + a watcher) draws the line, worded as the difference ("${ov.assign}") — and only that row`, JSON.stringify({ status: [ovAcc.status, ovSet.status], body: ovSet.json, ov }));
const ovBackW = await api('PUT', `/api/channels/fake-poll/${encodeURIComponent(OVR)}/watchers`, { watchers: [] });
const ovBack = ovBackW.status === 200 ? await api('PUT', `/api/channels/fake-poll/${encodeURIComponent(OVR)}/access`, { access: [] }) : ovBackW;
const back = await p1.evaljs(ROW_OF(OVR, false));
ok(ovBack.status === 200 && !back.fail && back.assign === null && back.others === 0, 'set back to [] it inherits again and the line goes (the legs below see the account grain)', JSON.stringify({ status: [ovBackW.status, ovBack.status], back }));
const win2 = await p1.evaljs(`(async () => {
  const w = window.app.openChannel('fake-poll', 'fake-poll-room-3');
  for (let i = 0; i < 60; i++) { const c = w.content.querySelector('.chan-assign-chip'); if (c && /工作/.test(c.textContent)) return { chip: c.textContent, inherited: c.classList.contains('chan-assign-inherited') }; await new Promise((r) => setTimeout(r, 200)); }
  return { fail: 'no inherited chip on the window' };
})()`);
ok(!win2.fail && gateOf(win2.inherited) && gateOf(/（账号）/.test(win2.chip)) && verdictOf(/通知：Xi/.test(win2.chip)), 'the conversation window\'s chip says both, inherited from the account', JSON.stringify(win2));
// REMOVING ACCESS REMOVES THE NOTIFICATION — through the dialog (× on Xi's row)
const drop = await p1.evaljs(`(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  document.querySelector('.rail-panel-channels .chan-sec[data-adapter="fake-poll"] .chan-sec-more').click(); await sleep(200);
  [...document.querySelectorAll('.context-menu .context-menu-item')].find((x) => x.textContent.trim() === '授权访问…').click();
  for (let i = 0; i < 300 && !document.getElementById('chan-access-dialog'); i++) await sleep(100);   // a deadline for a dialog that never opens (it re-reads the grain first)
  const dlg = document.getElementById('chan-access-dialog');
  const row = [...dlg.querySelectorAll('.chan-access-row')].find((r) => /Xi/.test(r.querySelector('.chan-access-who').textContent));
  row.querySelector('.chan-af-rm').click(); await sleep(50);
  const note = [...dlg.querySelectorAll('.chan-flow-note')].map((x) => x.textContent).find((x) => /也会移除这些通知/.test(x)) || null;
  [...dlg.querySelectorAll('button')].find((b) => b.textContent.trim() === '保存').click();
  for (let i = 0; i < 50 && document.getElementById('chan-access-dialog'); i++) await sleep(100);
  return { note, closed: !document.getElementById('chan-access-dialog') };
})()`);
ok(gateOf(drop.closed) && gateOf(drop.note) && verdictOf(/Xi/.test(drop.note)), 'removing Xi\'s access says BEFORE saving that its notification goes too', JSON.stringify(drop));
const acc3 = ((await api('GET', '/api/channels')).json.adapters || []).find((x) => x.id === 'fake-poll').accountGrain;
ok(gateOf(acc3) && acc3.access.length === 1 && acc3.access[0].principal.name === '工作' && acc3.watchers.length === 0, 'the wire: Xi\'s access AND its notification are gone in one write; 工作 keeps its access', JSON.stringify(acc3));
// lane everyone-principal (2026-10-02): GRANT ACCESS… WITH ALL AGENTS PICKED (zh) — the picker's FIRST row, its chip
// first, its access row first; the wire is ONE {kind:'everyone', id:'*'} access row beside 工作's; the account card names
// 所有 agent FIRST; taking All away again leaves 工作's row exactly as it was (the R3 legs below read that state)
const allGrant = await p1.evaljs(`(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  document.querySelector('.rail-panel-channels .chan-sec[data-adapter="fake-poll"] .chan-sec-more').click(); await sleep(200);
  [...document.querySelectorAll('.context-menu .context-menu-item')].find((x) => x.textContent.trim() === '授权访问…').click();
  for (let i = 0; i < 300 && !document.querySelector('#chan-access-dialog .chan-access-pick .pp-row'); i++) await sleep(100);
  const dlg = document.getElementById('chan-access-dialog');
  if (!dlg) return { fail: 'Grant access… did not open' };
  const list = dlg.querySelector('.chan-access-pick .pp-list');
  const first = list ? list.querySelector('.pp-row') : null;
  const allRow = dlg.querySelector('.chan-access-pick .pp-row.pp-row-everyone');
  if (!allRow) return { fail: 'no ALL AGENTS row', rows: [...dlg.querySelectorAll('.chan-access-pick .pp-row .pp-name')].map((x) => x.textContent) };
  const facts = { firstIsAll: first === allRow, name: allRow.querySelector('.pp-name').textContent, hint: (allRow.querySelector('.pp-hint') || {}).textContent || '', disabled: allRow.getAttribute('aria-disabled') };
  allRow.click(); await sleep(80);
  const chips = [...dlg.querySelectorAll('.chan-access-pick .pp-chip .pp-chip-name')].map((x) => x.textContent);
  const rows = [...dlg.querySelectorAll('.chan-access-row .chan-access-who')].map((x) => x.textContent);
  ${TOAST_LOG}
  const out = await (${SAVE_OUTCOME('chan-access-dialog')})([...dlg.querySelectorAll('button')].find((b) => b.textContent.trim() === '保存'));
  return { ...facts, chips, rows, ...out };
})()`);
ok(!allGrant.fail && gateOf(allGrant.firstIsAll) && allGrant.name === zhSays('All agents') && allGrant.hint === zhSays('every conversation, now and later') && allGrant.disabled === null, `授权访问… with ALL AGENTS (zh): the picker's FIRST row is "${allGrant.name}" · "${allGrant.hint}", never greyed`, JSON.stringify(allGrant));
ok(!allGrant.fail && allGrant.chips.join('|') === `${zhSays('All agents')}|工作` && allGrant.rows[0] === zhSays('All agents') && allGrant.rows.length === 2 && gateOf(allGrant.closed) && !(allGrant.toasts || []).some((x) => x.error) && verdictOf((allGrant.toasts || []).some((x) => /访问权限已保存/.test(x.text) && zhLike('All agents').test(x.text))), `…its chip and its access row come FIRST (${(allGrant.chips || []).join(' · ')} / ${(allGrant.rows || []).join(' · ')}); Save closes with "访问权限已保存：所有 agent, …"`, JSON.stringify(allGrant));
const accAll = ((await api('GET', '/api/channels')).json.adapters || []).find((x) => x.id === 'fake-poll').accountGrain;
ok(gateOf(accAll) && accAll.access.length === 2 && gateOf(accAll.access.some((r) => r.principal.kind === 'everyone' && r.principal.id === '*' && r.authority === 'draft')) && verdictOf(accAll.access.some((r) => r.principal.name === '工作')), 'the wire: ONE {kind:everyone, id:*} access row beside 工作\'s — the payload\'s one spelling', JSON.stringify(accAll && accAll.access));
const cardAll = await p1.evaljs(`(async () => {
  for (let i = 0; i < 60; i++) { const l = document.querySelector('.rail-panel-channels .chan-sec[data-adapter="fake-poll"] .chan-grain-line[data-grain="account"]'); if (l && ${zhLike('All agents')}.test(l.textContent)) return l.textContent; await new Promise((r) => setTimeout(r, 200)); }
  const l = document.querySelector('.rail-panel-channels .chan-sec[data-adapter="fake-poll"] .chan-grain-line[data-grain="account"]'); return l ? l.textContent : null;
})()`);
ok(typeof cardAll === 'string' && verdictOf(new RegExp(String.raw`^访问：${zhLike('All agents').source}（起草）, 组 · 工作（起草）`).test(cardAll)), `the account card names 所有 agent FIRST: "${cardAll}"`, cardAll);
const allDrop = await p1.evaljs(`(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  document.querySelector('.rail-panel-channels .chan-sec[data-adapter="fake-poll"] .chan-sec-more').click(); await sleep(200);
  [...document.querySelectorAll('.context-menu .context-menu-item')].find((x) => x.textContent.trim() === '授权访问…').click();
  for (let i = 0; i < 300 && !document.querySelector('#chan-access-dialog .chan-access-pick .pp-chip'); i++) await sleep(100);
  const dlg = document.getElementById('chan-access-dialog');
  const x = dlg.querySelector('.chan-access-pick .pp-chip[data-key="everyone:*"] .pp-chip-x');
  if (!x) return { fail: 'no All chip to remove' };
  x.click(); await sleep(80);
  [...dlg.querySelectorAll('button')].find((b) => b.textContent.trim() === '保存').click();
  for (let i = 0; i < 50 && document.getElementById('chan-access-dialog'); i++) await sleep(100);
  return { closed: !document.getElementById('chan-access-dialog') };
})()`);
const accBack = ((await api('GET', '/api/channels')).json.adapters || []).find((x) => x.id === 'fake-poll').accountGrain;
ok(!allDrop.fail && gateOf(allDrop.closed) && gateOf(accBack) && accBack.access.length === 1 && accBack.access[0].principal.name === '工作' && accBack.access[0].authority === 'draft', 'taking ALL AGENTS away (its chip\'s ×) leaves 工作\'s row exactly as it was', JSON.stringify({ allDrop, access: accBack && accBack.access }));
// (merge of R3 + R4, 2.369.191) R3's r2 checks run AFTER R4's ⑤: the account now holds 工作's ACCESS
// row only (Xi's access + notification were just removed) — the same "handed over at the account
// grain, nothing delivered" state D4 is about.
// R3 (§23) + D4 (2026-09-27, the integrator's ruling — "handing the whole account to an agent would put all 824
// back on the first screen, the exact thing the owner asked us to stop"): handed over at the ACCOUNT grain, the
// account's conversations do NOT join the attention list for that alone. One joins once an agent READ it (a wake
// DELIVERED to the agent would too — the fake world never grows a message, so the read is the leg), wearing the
// read tag: the account grain is never the reason by itself.
const FOCUS_POLL = `(() => { const g = document.querySelector('.rail-panel-channels .chan-groups'); const rows = [...document.querySelectorAll('.rail-panel-channels .chan-groups > .chan-grow')].filter((r) => (r.dataset.grow || '').startsWith('fake-poll/')); return { view: g ? g.dataset.view : null, rows: rows.map((r) => { const tg = r.querySelector('.chan-grow-tag'); const who = r.querySelector('.chan-tag-who'); return { key: r.dataset.grow, tag: tg ? tg.dataset.tag : null, text: tg ? tg.textContent : null, who: who ? who.textContent : null }; }) }; })()`;
let off = null;
for (let i = 0; i < 12; i++) { off = await p1.evaljs(FOCUS_POLL); if (off.rows.length) break; await sleep(250); }
ok(off.view === 'focus' && off.rows.length === 0, 'D4: handed over at the ACCOUNT grain, NONE of the account\'s 5 conversations joins the attention list for that alone (no wake delivered, no agent read — watched 3 s)', JSON.stringify(off));
const allView = await p1.evaljs(`(async () => { document.querySelector('.rail-panel-channels .chan-view-btn[data-view="all"]').click(); await new Promise((r) => setTimeout(r, 300)); const f = ${FOCUS_POLL}; document.querySelector('.rail-panel-channels .chan-view-btn[data-view="focus"]').click(); await new Promise((r) => setTimeout(r, 300)); return f; })()`);
ok(allView.view === 'all' && allView.rows.length === 5 && verdictOf(allView.rows.every((r) => r.tag === null)), '…"全部" still lists all 5 — untagged: an account-grain hand-over is not a reason to be on the first screen', JSON.stringify(allView));
if (!HAVE_DTACH) console.log('  SKIP: the agent-read leg needs dtach for its stub agent session (no dtach on PATH)');
else {
  const RCONV = 'fake-poll-room-3';
  const reach = await api('PUT', `/api/channels/fake-poll/${RCONV}/reach`, { principal: { kind: 'agent', id: READER.cid, name: READER.name }, level: 'visible' });
  ok(reach.status === 200, `FIXTURE: ${READER.name} may see fake-poll/${RCONV}`, JSON.stringify(reach.json).slice(0, 200));
  const rd = await fetch(`http://127.0.0.1:${PORT}/api/agent/channels/read?conv=${encodeURIComponent('fake-poll/' + RCONV)}`, { headers: { Authorization: 'Bearer ' + READER.token } }).then(async (r) => ({ status: r.status, body: await r.json().catch(() => ({})) }));
  ok(rd.status === 200 && gateOf(rd.body.ok) && (rd.body.records || []).length > 0, `FIXTURE: ${READER.name} READS fake-poll/${RCONV} through its own agent route (vibespace-channels read)`, JSON.stringify(rd.body).slice(0, 200));
  let on = null;
  for (let i = 0; i < 40; i++) { on = await p1.evaljs(FOCUS_POLL); if (on.rows.length) break; await sleep(250); }
  ok(on.rows.length === 1 && on.rows[0].key === `fake-poll/${RCONV}` && on.rows[0].tag === 'read' && on.rows[0].who === READER.name && verdictOf(/读过/.test(on.rows[0].text || '')), `the agent's READ lists that ONE conversation, tagged "${on && on.rows[0] ? on.rows[0].text : ''}" (the read tag, never "→ Ops desk"); the other 4 stay off`, JSON.stringify(on));
}
const acl = await api('GET', '/api/channels');
ok(verdictOf((acl.json.conversations || []).filter((c) => c.adapterId === 'fake-poll').every((c) => c.assignment && c.assignment.source === 'account')), 'the wire agrees: every row\'s effective assignment comes from the account grain');

// ── ⑦ THE OWNER'S SAVE (hotfix 2026-09-26) through NOTIFY…, clamped VISIBLY ──
// The owner's screenshot: 组 · 工作, 匹配过滤器的消息 (two 时间窗口 rules), 每个窗口一份摘要
// (窗口 9999), 每天最多唤醒次数 9999 ⇒ 保存 answered 请求被拒绝: mode 'filtered' needs a
// filterId, and the 9999s were SILENTLY held to 1440 / 1000. Now 工作 has access (⑤), the
// Notify dialog says "已保持在最大值 1440 / 1000" BEFORE saving, and the save lands.
const OWNER_NOTIFY = (edit, construct = false) => `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  document.querySelector('.rail-panel-channels .chan-sec[data-adapter="fake-poll"] .chan-sec-more').click(); await sleep(200);
  [...document.querySelectorAll('.context-menu .context-menu-item')].find((x) => x.textContent.trim() === '通知…').click();
  for (let i = 0; i < 300 && !document.querySelector('#chan-notify-dialog .chan-watch-row'); i++) await sleep(100);   // a deadline for a dialog that never opens (it re-reads the grain first)
  const dlg = document.getElementById('chan-notify-dialog');
  if (!dlg) return { fail: 'Notify… did not open' };
  const row = dlg.querySelector('.chan-watch-row');
  const rules = () => [...row.querySelectorAll('.chan-af-rules .chan-af-rule')];
  let prefill = null, clamps = null;
  if (${edit}) {
    prefill = { who: row.querySelector('.chan-watch-who .pp-trigger-name').textContent, mode: row.querySelector('input[type=radio][value=rule]').checked ? 'filtered' : 'all', notify: row.querySelector('input[type=radio][value=digest]').checked ? 'digest' : 'wake', preview: (row.querySelector('.chan-notify-preview') || {}).textContent || null, rules: rules().map((r) => [...r.querySelectorAll('input')].map((i) => i.value)), nums: [...row.querySelectorAll('input[type=number]')].map((i) => i.value) };
  } else {
    const who0 = row.querySelector('.chan-watch-who .pp-trigger-name').textContent;
    if (who0 !== '工作') return { fail: 'the only principal with access is not preselected', who: who0 };
    // channel-polish: the THREE plain questions — ② "只有符合规则的消息…" folds the rule editor open
    row.querySelector('input[type=radio][value=rule]').click();
    const add = [...row.querySelectorAll('button')].find((b) => b.textContent.trim() === '添加规则');
    const windows = [['09:00', '12:00'], ['14:00', '18:00']];
    for (let k = 0; k < windows.length; k++) {
      add.click(); await sleep(50);
      const r = rules()[k];
      const ks = r.querySelector('select'); ks.value = 'time-window'; ks.dispatchEvent(new Event('change')); await sleep(50);
      const ins = rules()[k].querySelectorAll('input');
      ins[0].value = windows[k][0]; ins[0].dispatchEvent(new Event('input'));
      ins[1].value = windows[k][1]; ins[1].dispatchEvent(new Event('input'));
    }
    // ③ "每 [9999] 分钟一份摘要" (its own clamp) and, its OWN line under the answers, "每天最多 [9999] 次" (its
    // clamp under it) — the owner's two 9999s, each said at its own field (verify round 2: the cap bounds the
    // digest too, so it is no third answer to click)
    const nums = [...row.querySelectorAll('input[type=number]')];
    row.querySelector('input[type=radio][value=wake]').click();   // lane channel-agent-watch W5: a new row starts at next turn (free) — the owner's digest paces WAKES, so "Wake it now" first
    row.querySelector('input[type=radio][value=digest]').click();
    nums[0].value = '9999'; nums[0].dispatchEvent(new Event('input'));
    nums[1].value = '9999'; nums[1].dispatchEvent(new Event('input'));
    await sleep(100);
    clamps = [...row.querySelectorAll('.chan-flow-note[data-clamp]')].filter((x) => x.style.display !== 'none').map((x) => x.textContent);
  }
  for (let i = 0; i < 40; i++) { const st = row.querySelector('.chan-af-stat'); if (st && !/估算中|估计中|Estimating/.test(st.textContent)) break; await sleep(150); }
  ${TOAST_LOG}
  // THE RUNNER'S ORDER, CONSTRUCTED (attempt 2): an older toast is on the stack when the save starts and LEAVES
  // before the save's toast arrives (its 3 s expiry on a slow box); the pre-fix judge's arithmetic — count
  // before, slice after — runs beside the arrival log on the same save
  let old = null;
  if (${construct}) {
    let stack = document.getElementById('global-toasts');
    if (!stack) { stack = document.createElement('div'); stack.id = 'global-toasts'; document.body.appendChild(stack); }
    const older = document.createElement('div'); older.className = 'global-toast global-toast-info'; older.textContent = 'an older toast';
    stack.appendChild(older);
    await new Promise((r) => setTimeout(r, 0));   // the observer's record of it lands BEFORE the save's mark
    old = { before: document.querySelectorAll('#global-toasts .global-toast').length, older };
  }
  const saveBtn = [...dlg.querySelectorAll('button')].find((b) => b.textContent.trim() === '保存');
  const judged = (${SAVE_OUTCOME('chan-notify-dialog')})(saveBtn);
  if (old) old.older.remove();   // it expires while the save is in flight
  const { closed, toasts, ms } = await judged;
  const preFix = old ? [...document.querySelectorAll('#global-toasts .global-toast')].slice(old.before).map((x) => ({ error: x.classList.contains('global-toast-error'), text: x.textContent })) : null;
  if (!closed) document.getElementById('chan-notify-dialog').remove();
  return { prefill, clamps, closed, toasts, ms, preFix };
})()`;
const own = await p1.evaljs(OWNER_NOTIFY(false, true));
ok(!own.fail && gateOf(Array.isArray(own.clamps)) && gateOf(own.clamps.includes('已保持在最大值 1440')) && verdictOf(own.clamps.includes('已保持在最大值 1000')), 'the owner\'s 9999s are CLAMPED VISIBLY before saving: "已保持在最大值 1440" under the window, "已保持在最大值 1000" under the cap', JSON.stringify(own));
ok(gateOf(own.closed) && !(own.toasts || []).some((x) => x.error) && gateOf((own.toasts || []).some((x) => /通知已保存/.test(x.text) && /超出范围的数字已保持在上下限/.test(x.text))) && !(own.toasts || []).some((x) => /filterId|mode 'filtered'/.test(x.text)), `the save closes with no error toast — "通知已保存 … 超出范围的数字已保持在上下限" — and nothing says \`mode 'filtered' needs a filterId\` (judged by the toast's ARRIVAL, ${own.ms} ms after the click, while an older toast left the stack)`, JSON.stringify(own.toasts));
ok(gateOf(Array.isArray(own.preFix)) && own.preFix.length === 0 && (own.toasts || []).length > 0, 'CONTROL (the runner\'s attempt 2, constructed): on the SAME save the pre-fix judge — count the stack before the click, slice it after — reads `[]`, the runner\'s exact value, because the older toast left meanwhile; the arrival log holds the save\'s toast', JSON.stringify({ preFix: own.preFix, arrived: own.toasts }));
const line = await p1.evaljs(`(async () => {
  for (let i = 0; i < 60; i++) { const l = document.querySelector('.rail-panel-channels .chan-sec[data-adapter="fake-poll"] .chan-grain-line[data-grain="account"]'); if (l && /1440/.test(l.textContent)) return l.textContent; await new Promise((r) => setTimeout(r, 200)); }
  return null;
})()`);
ok(line === '访问：组 · 工作（起草） · 通知：组 · 工作 每 1440 分钟一份摘要 按过滤器', `the account card's line reads "${line}"`, line);
const acctW = ((((await api('GET', '/api/channels')).json.adapters || []).find((x) => x.id === 'fake-poll') || {}).accountGrain || { watchers: [] }).watchers[0] || {};
ok(acctW.mode === 'filtered' && acctW.filterId === `f-account-fake-poll|group:${GID}` && gateOf(acctW.filter) && acctW.filter.rules.map((r) => `${r.from}-${r.to}`).join() === '09:00-12:00,14:00-18:00' && acctW.principal.name === '工作' && acctW.notify === 'digest' && acctW.digestMinutes === 1440 && acctW.dailyWakeCap === 1000, 'the wire holds the watcher: 工作, filtered by f-account-fake-poll|group:<id> (09:00-12:00, 14:00-18:00), digest 1440, cap 1000', JSON.stringify(acctW));
const again = await p1.evaljs(OWNER_NOTIFY(true));
ok(!again.fail && gateOf(again.prefill) && again.prefill.who === '工作' && again.prefill.mode === 'filtered' && again.prefill.notify === 'digest' && JSON.stringify(again.prefill.rules) === JSON.stringify([['09:00', '12:00'], ['14:00', '18:00']]) && JSON.stringify(again.prefill.nums) === JSON.stringify(['1440', '1000']), 're-opening 通知… prefills 组 · 工作 with the two saved windows and the numbers AS STORED (1440, 1000)', JSON.stringify(again));
ok(gateOf(again.closed) && !(again.toasts || []).some((x) => x.error), 'saving the edit (the filter re-sent inline) closes with no error toast', JSON.stringify(again.toasts));

// ── ⑦b A DIGEST KEEPS ITS OWN DAILY CAP, AND A PERSON CAN CHANGE IT (verify round 2, 2026-09-27) ──
// The watcher's `dailyWakeCap` bounds a digest as it bounds a wake (the engine reads it for both), and the owner's
// own save above is exactly that shape: a digest every 1440 minutes, at most 1000 a day. Question ③ drew the cap
// as a THIRD exclusive answer beside "right away" and "a digest" — so with "a digest" chosen the cap's field was
// DISABLED: a stored digest's cap could be read in the preview and never changed, and a new digest could not be
// given one. The cap is its own line now, always editable. TRUSTED typing (CDP) — a disabled field takes no focus.
{
  const opened = await p1.evaljs(`(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    document.querySelector('.rail-panel-channels .chan-sec[data-adapter="fake-poll"] .chan-sec-more').click(); await sleep(200);
    [...document.querySelectorAll('.context-menu .context-menu-item')].find((x) => x.textContent.trim() === '通知…').click();
    for (let i = 0; i < 40 && !document.querySelector('#chan-notify-dialog .chan-watch-row'); i++) await sleep(100);
    const row = document.querySelector('#chan-notify-dialog .chan-watch-row');
    if (!row) return { fail: 'Notify… did not open' };
    const nums = [...row.querySelectorAll('input[type=number]')];
    const cap = nums[1];
    cap.focus(); cap.select();
    const R = cap.getBoundingClientRect();
    return { n: nums.length, disabled: cap.disabled, focused: document.activeElement === cap, value: cap.value, shown: R.width > 0 && R.height > 0, how: [...row.querySelectorAll('input[type=radio]')].filter((r) => r.checked && /^(now|digest|cap)$/.test(r.value)).map((r) => r.value), answers: [...row.querySelectorAll('input[type=radio]')].map((r) => r.value) };
  })()`);
  ok(!opened.fail && opened.n === 2 && JSON.stringify(opened.how) === JSON.stringify(['digest']) && opened.value === '1000' && gateOf(opened.shown) && !opened.disabled && verdictOf(opened.focused), 'a stored DIGEST opens with its own daily cap (1000) in a field a person can use — shown, enabled, focusable', JSON.stringify(opened));
  ok(!opened.fail && !opened.answers.includes('cap'), 'the cap is not a third exclusive answer beside "right away" and "a digest" (it bounds both)', JSON.stringify(opened.answers));
  await p1.cdp('Input.insertText', { text: '7' });
  const saved = await p1.evaljs(`(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const dlg = document.getElementById('chan-notify-dialog');
    const row = dlg.querySelector('.chan-watch-row');
    const cap = [...row.querySelectorAll('input[type=number]')][1];
    await sleep(400);
    for (let i = 0; i < 40; i++) { const st = row.querySelector('.chan-af-stat'); if (st && !/估算中|估计中|Estimating/.test(st.textContent)) break; await sleep(150); }
    const out = { typed: cap.value, preview: (row.querySelector('.chan-notify-preview') || {}).textContent || '' };
    for (const x of document.querySelectorAll('#global-toasts .global-toast')) x.dataset.seenBefore = '1';   // by MARK, never by index (an older toast expiring shifts every index)
    [...dlg.querySelectorAll('button')].find((b) => b.textContent.trim() === '保存').click();
    for (let i = 0; i < 50 && document.getElementById('chan-notify-dialog'); i++) await sleep(100);
    await sleep(200);
    out.closed = !document.getElementById('chan-notify-dialog');
    out.toasts = [...document.querySelectorAll('#global-toasts .global-toast:not([data-seen-before])')].map((x) => ({ error: x.classList.contains('global-toast-error'), text: x.textContent }));
    if (!out.closed) document.getElementById('chan-notify-dialog').remove();
    return out;
  })()`);
  ok(saved.typed === '7' && gateOf(/7/.test(saved.preview)) && verdictOf(/1440/.test(saved.preview)), 'typing 7 into it lands in the field, and the preview says the digest AND its new cap', JSON.stringify(saved));
  const w7 = ((((await api('GET', '/api/channels')).json.adapters || []).find((x) => x.id === 'fake-poll') || {}).accountGrain || { watchers: [] }).watchers[0] || {};
  ok(gateOf(saved.closed) && !(saved.toasts || []).some((x) => x.error) && w7.notify === 'digest' && w7.digestMinutes === 1440 && w7.dailyWakeCap === 7 && w7.mode === 'filtered' && gateOf(w7.filter) && w7.filter.rules.length === 2, 'the wire: still the digest every 1440 minutes on its two windows — at most 7 a day', JSON.stringify([saved.toasts, w7]));
}

// ── ⑧ mirror-193: a list that changes WHILE the dialog is open is never written over ──
// The dialog now draws the server's lists — but it stays open while the user edits, and its Save is still the
// grain's WHOLE list. It sends the STAMP of what it drew (`base`); a grain that moved since is refused
// `grain-changed` (nothing written), the toast says so and the dialog re-opens on the lists as they are now.
const WORK_P = { kind: 'group', id: GID, name: '工作' }, YU = { kind: 'agent', id: 'agent-yu', name: 'Yu' }, ZED = { kind: 'agent', id: 'agent-zed', name: 'Zed' };
const accessNames = async () => ((((await api('GET', '/api/channels')).json.adapters || []).find((x) => x.id === 'fake-poll') || {}).accountGrain || { access: [] }).access.map((r) => r.principal.name).sort().join();
const OPEN_ROWS = `(async () => {
  for (let i = 0; i < 300 && !document.querySelector('#chan-access-dialog .chan-access-row'); i++) await new Promise((r) => setTimeout(r, 100));
  const dlg = document.getElementById('chan-access-dialog');
  if (!dlg) return { fail: 'Grant access… did not open' };
  return { rows: [...dlg.querySelectorAll('.chan-access-row')].map((r) => r.querySelector('.chan-access-who').textContent), readFresh: (window.__vsFetchLog || []).filter((u) => /\\/api\\/channels\\/adapters\\/fake-poll\\/view$/.test(u)).length };
})()`;
const SAVE_OPEN = `(async () => {
  ${TOAST_LOG}
  const dlg = document.getElementById('chan-access-dialog');
  const out = await (${SAVE_OUTCOME('chan-access-dialog')})([...dlg.querySelectorAll('button')].find((b) => b.textContent.trim() === '保存'));
  // a refusal re-opens the dialog on the lists as they are now: wait for a dialog that is NOT the one saved
  let rows = null;
  for (let i = 0; i < 300; i++) { const d = document.getElementById('chan-access-dialog'); if (d && d !== dlg && d.querySelector('.chan-access-row')) { rows = [...d.querySelectorAll('.chan-access-row')].map((r) => r.querySelector('.chan-access-who').textContent); break; } await new Promise((r) => setTimeout(r, 100)); }
  const d2 = document.getElementById('chan-access-dialog');
  if (d2) { const cancel = [...d2.querySelectorAll('button')].find((b) => b.textContent.trim() === '取消'); if (cancel) cancel.click(); else d2.remove(); }
  return { ...out, reopened: rows };
})()`;
const m8 = await p1.evaljs(MENU('授权访问…'));
const o8 = m8.fail ? m8 : await p1.evaljs(OPEN_ROWS);
ok(!o8.fail && o8.rows.length === 1 && o8.rows[0] === '工作', 'FIXTURE: 授权访问… is open on the account\'s one access row (工作)', JSON.stringify(o8));
const g8 = await api('PUT', '/api/channels/adapters/fake-poll/access', { base: await baseOf('/api/channels/adapters/fake-poll/access'), access: [{ principal: WORK_P, authority: 'draft' }, { principal: YU, authority: 'draft' }] });
ok(g8.status === 200 && (await accessNames()) === 'Yu,工作', 'WHILE IT IS OPEN, Yu is granted through the route (another window, an agent\'s approved request)', JSON.stringify(g8.json).slice(0, 200));
const s8 = await p1.evaljs(SAVE_OPEN);
ok(gateOf(s8.toasts.some((x) => x.error && /在对话框打开期间被改动/.test(x.text))) && !s8.toasts.some((x) => /访问权限已保存/.test(x.text)), `Save (the dialog's list [工作], drawn before Yu) is REFUSED by name — the toast says the list changed while the dialog was open and nothing was saved (${s8.ms} ms)`, JSON.stringify(s8));
ok(gateOf(Array.isArray(s8.reopened)) && gateOf(s8.reopened.some((x) => /Yu/.test(x))) && verdictOf(s8.reopened.some((x) => x === '工作')), `…and the dialog RE-OPENS on the lists as they are now (${JSON.stringify(s8.reopened)})`, JSON.stringify(s8.reopened));
ok((await accessNames()) === 'Yu,工作', 'the wire: Yu KEPT its access — the stale whole list was never written', await accessNames());

// ── ⑨ mirror-193: ONE CONVERSATION WINDOW, ONE COPY OF ITS MESSAGES ──
// Found by the emulated slow runner (1 CPU beside two busy loops: the picture legs red 5 of 14 pre-fix, 3 of 10 with
// the ⑤/⑦ fixes): the window drew its messages TWICE or THREE TIMES — the open's render, the broadcast the watch
// beat's fetch sends and the one the open's mark-read sends each cleared the list, awaited its page and appended it;
// a picture leg's selector found the stale copy's lazy <img>, which never loaded. CONSTRUCTED here on every machine:
// the window's page answers are HELD (the open's 900 ms, the two broadcast renders' 300 ms) and two broadcasts
// naming the conversation arrive while the open's page is in flight; judged once every page PARSED (a render applies
// or drops its page in the microtasks after the parse): the window shows each record of the page ONCE.
const RACE = (conv) => `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const MSG = '/api/channels/fake-poll/' + encodeURIComponent(${JSON.stringify(conv)}) + '/messages?';
  const OUTBOX = '/api/channels/outbox?conv=' + encodeURIComponent('fake-poll/' + ${JSON.stringify(conv)});
  const f0 = window.fetch;
  const BAR = '/api/channels/fake-poll/' + encodeURIComponent(${JSON.stringify(conv)});
  const seen = { started: 0, done: 0, parsed: 0, bars: 0, barsParsed: 0, url: null };
  // A RENDER'S FATE IS DECIDED RIGHT AFTER ITS BAR PARSES (a superseded one returns there, the newest starts its
  // page in the same microtasks) — so once every bar parsed, \`started\` counts every page there will be
  const counted = (x, key) => { const j0 = x.json.bind(x); x.json = async () => { const v = await j0(); seen[key]++; return v; }; return x; };
  window.fetch = function (u, ...r) {
    const s = String((u && u.url) || u);
    const p = f0.call(this, u, ...r);
    if (s === BAR) { seen.bars++; return p.then((x) => counted(x, 'barsParsed')); }
    if (!s.includes(MSG)) return p;
    seen.started++; seen.url = s;
    const hold = seen.started === 1 ? 900 : 300;   // the open's page answers LAST
    // the render applies (or drops) its page in the microtasks right after the body parses — so once every page
    // PARSED, the next macrotask sees every apply that will ever happen
    return p.then((x) => new Promise((res) => setTimeout(() => { seen.done++; res(counted(x, 'parsed')); }, hold)));
  };
  // the server's OWN broadcasts (the open's mark-read, the watch beat) are HELD until the sample: exactly the two
  // constructed ones start renders, so "every page parsed" is a fact about every render there will be
  const sock = window.app.ws.ws, orig = sock.onmessage, held = [];
  sock.onmessage = (e) => { let ty = null; try { ty = JSON.parse(e.data).type; } catch {} if (ty === 'channels-updated') { held.push(e); return; } orig.call(sock, e); };
  let w = null, shown = -1;
  try {
    w = window.app.openChannel('fake-poll', ${JSON.stringify(conv)});
    for (let i = 0; i < 1500 && seen.started < 1; i++) await sleep(20);
    const msg = JSON.stringify({ type: 'channels-updated', partial: true, changedKeys: ['fake-poll/' + ${JSON.stringify(conv)}], changed: [${JSON.stringify(conv)}], digest: null });
    for (let k = 0; k < 2; k++) { orig.call(sock, { data: msg }); await sleep(30); }
    for (let i = 0; i < 600 && !(seen.bars >= 3 && seen.barsParsed === seen.bars && seen.started >= 1 && seen.parsed === seen.started); i++) await sleep(50);
    shown = w ? w.content.querySelectorAll('.chanwin-list .chanmsg').length : -1;
  } finally { window.fetch = f0; sock.onmessage = orig; for (const e of held) orig.call(sock, e); }
  const page = seen.url ? ((await (await f0(seen.url)).json()).records || []).length : -1;
  if (w) window.app.wm.closeWindow(w.id);
  return { ...seen, shown, page };
})()`;
// ⑨b the REPAINT of an open window while it is scrolled away from the top: the rebuild's clear drops scrollTop to 0
// and the scroll handler asks for the page ABOVE the boundary the clear just reset — the tail page again, prepended
// beside the rebuild's own. Constructed: the window open and settled at its bottom, ONE REBUILD; judged once its page
// (and any upward page) parsed. THE .195 MERGE: since lane channel-render (§25) a broadcast naming the conversation
// PATCHES the list in place (new rows appended, never a clear) — the rebuild that still clears is a reconnect's
// re-read (`onStateChange` → render()), so that is the trigger here; the broadcasts stay held so no patch interleaves.
const REPAINT = (conv) => `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const MSG = '/api/channels/fake-poll/' + encodeURIComponent(${JSON.stringify(conv)}) + '/messages?';
  const w = window.app.openChannel('fake-poll', ${JSON.stringify(conv)});
  const list = () => w.content.querySelector('.chanwin-list');
  for (let i = 0; i < 600 && !(list() && list().querySelectorAll('.chanmsg').length); i++) await sleep(50);
  const before = list().querySelectorAll('.chanmsg').length;
  list().scrollTop = list().scrollHeight;
  await sleep(100);
  const f0 = window.fetch;
  const seen = { started: 0, parsed: 0, urls: [], visible: document.visibilityState };
  window.fetch = function (u, ...r) {
    const s = String((u && u.url) || u);
    const p = f0.call(this, u, ...r);
    if (!s.includes(MSG)) return p;
    seen.started++; seen.urls.push(s.slice(s.indexOf('?')));
    return p.then((x) => new Promise((res) => setTimeout(() => { const j0 = x.json.bind(x); x.json = async () => { const v = await j0(); seen.parsed++; return v; }; res(x); }, 300)));
  };
  const sock = window.app.ws.ws, orig = sock.onmessage, held = [];
  sock.onmessage = (e) => { let ty = null; try { ty = JSON.parse(e.data).type; } catch {} if (ty === 'channels-updated') { held.push(e); return; } orig.call(sock, e); };
  let after = -1;
  try {
    window.app.ws._notifyState(true);   // the rebuild: a reconnect's re-read (the broadcast only patches since §25)
    // the rebuild's CLEAR (its page still held) drops scrollTop to 0; the scroll event a visible page dispatches for
    // it at its next frame is dispatched here explicitly (a background page runs no frames) — that is the event
    for (let i = 0; i < 600 && list().querySelectorAll('.chanmsg').length; i++) await sleep(20);
    seen.cleared = list().querySelectorAll('.chanmsg').length === 0;
    seen.scrollTop = list().scrollTop;
    list().dispatchEvent(new Event('scroll'));
    for (let i = 0; i < 600 && !(seen.started >= 1 && seen.parsed === seen.started); i++) await sleep(50);
    after = list().querySelectorAll('.chanmsg').length;
  } finally { window.fetch = f0; sock.onmessage = orig; for (const e of held) orig.call(sock, e); }
  window.app.wm.closeWindow(w.id);
  return { ...seen, before, after };
})()`;
const baseRooms = ((await api('GET', '/api/channels')).json.conversations || []).filter((c) => c.adapterId === 'fake-poll' && !/^fake-poll-room-\d+$/.test(c.id)).map((c) => c.id).sort();
ok(baseRooms.length >= 2, `FIXTURE: two base rooms no window has opened yet (${baseRooms.join(', ')})`, JSON.stringify(baseRooms));
const race = await p1.evaljs(RACE(baseRooms[0]));
const rp = await p1.evaljs(REPAINT(baseRooms[0]));
ok(rp.before > 0 && gateOf(rp.cleared) && rp.parsed === rp.started && rp.after === rp.before, `ONE LIST, ONE WRITER (⑨b): a rebuild (a reconnect's re-read) repainting an open window (its clear dropping scrollTop to 0 and that scroll event dispatched) draws its ${rp.before} message(s) once (${rp.after} drawn; pages read: ${rp.urls.join(' ')})`, JSON.stringify(rp));
ok(race.bars >= 3 && race.barsParsed === race.bars && race.parsed === race.started && race.page > 0 && race.shown === race.page, `ONE LIST, ONE WRITER: three renders in flight together (the open's page answering last; ${race.started} of them fetched a page) — the window shows the page's ${race.page} record(s) ONCE (${race.shown} drawn)`, JSON.stringify(race));

// ── ⑩ lane channel-rich (2026-09-28): A MAIL IS SHOWN FORMATTED, SAFELY; A BOT HAS ITS MARK ──
// The owner: "gmail 这种富文本 html 内容似乎完全没有按照 html 渲染 … lark 里还有标记为 app 的情况". The fake push
// account's MAIL ROOM (the Gmail record's shape: a `role: body` text/html part, a cid: picture) opened in a window:
// the formatted body is in a FULLY SANDBOXED frame (`sandbox="allow-scripts"` only — an opaque origin), its remote
// picture NOT requested until 显示图片, the plain text a toggle away, a hostile mail runs NOTHING and reaches NOTHING
// (the beacon), the resizer's message trusted only from its own frame, 30 HTML mails hold ≤ LIVE_FRAME_CAP frames,
// and the phone width; a bot's line wears the bot mark.
{
  const MF = require(path.join(repo, 'src/mail-frame.js'));
  // (the mail frame's applied-height wiring pin — MOVED to the fast scripts/test-channels-aggregate-ui-pins.mjs — lane lg-text-legs-3, B-94d3: a leg that reads only source text runs in every lane's gate)
  const MAIL = 'fake-push-mail';
  let n = 0;
  for (let i = 0; i < 160; i++) { const d = await api('GET', `/api/channels/fake-push/${MAIL}/messages?limit=60`); n = (d.json.records || []).length; if (n >= MAIL_N + 6) break; await sleep(250); }
  ok(n >= MAIL_N + 6, `FIXTURE: the mail room is ingested (${n} records: ${MAIL_N} HTML mails + pictures + hostile + plain + wide + quoted + a bot)`);
  const body = await api('GET', `/api/channels/fake-push/${MAIL}/messages?limit=60`);
  const pic = (body.json.records || []).find((r) => r.vendorId === `${MAIL}-pictures`);
  ok(gateOf(pic) && gateOf(pic.attachments.some((a) => a.role === 'body' && a.mime === 'text/html')) && verdictOf(pic.attachments.some((a) => a.cid === 'logo@fake')), 'the record names its formatted BODY (role body, text/html) and its cid: picture (the record keeps `role` and `cid`)', JSON.stringify(pic && pic.attachments));
  // a frame goes live on the list's IntersectionObserver + a frame callback: a BACKGROUND tab runs no frames, so
  // page 1 is brought to the front first (a person reads a mail in the tab they are looking at)
  await p1.cdp('Page.bringToFront'); becameFront(FS, p1.key, p1.bring);
  await p1.evaljs(`(async () => {
    const w = window.app.openChannel('fake-push', '${MAIL}');
    window.__mailW = w;
    window.__xss = null;
    for (let i = 0; i < 200; i++) { if (w.content.querySelectorAll('.chanmsg').length >= ${MAIL_N + 6}) break; await new Promise((r) => setTimeout(r, 100)); }
    return true;
  })()`);
  const ROW = (vid) => `[...window.__mailW.content.querySelectorAll('.chanmsg')].find((r) => r.dataset.vid === '${vid}')`;
  // lane design-frame-host: the product's mail frames NAVIGATE to the hub's frame host (their own policy as a header, no
  // report-uri) — they report nothing. This suite's OWN srcdoc frames (a spoofer, the same-origin readers, the raw
  // control) still run under the app page's policy: each leg takes their reports right after them (the instruments').
  const takeProbeReports = () => takeCspReports((r) => r.document === 'about', { ms: 2000, want: Infinity });
  const waitFrame = async (vid, pred = 'true') => p1.evaljs(`(async () => {
    for (let i = 0; i < 150; i++) {
      const row = ${ROW(vid)};
      const f = row && row.querySelector('iframe.chanmail-frame');
      if (f && row.querySelector('.chanmail-box').dataset.h && (${pred})) return true;
      if (row && i % 10 === 0) row.scrollIntoView({ block: 'center' });
      await new Promise((r) => setTimeout(r, 100));
    }
    const row = ${ROW(vid)};
    const m = row && row.querySelector('.chanmail');
    window.__mailDiag = m ? { cls: row.className, note: m.querySelector('.chanmail-note').textContent, box: m.querySelector('.chanmail-box').innerHTML.slice(0, 200), boxHidden: m.querySelector('.chanmail-box').hidden } : { row: !!row, chanmail: false };
    return false;
  })()`);
  const diag = async () => JSON.stringify(await p1.evaljs('window.__mailDiag || null'));
  // ⓐ the BOT's line wears its mark
  const bot = await p1.evaljs(`(() => { const r = ${ROW(`${MAIL}-bot`)}; return r ? { name: r.querySelector('.chanmsg-head b') && r.querySelector('.chanmsg-head b').textContent, mark: !!r.querySelector('.chanmsg-head .chanmsg-bot svg'), title: r.querySelector('.chanmsg-bot') && r.querySelector('.chanmsg-bot').title, emoji: /[\\u{1F300}-\\u{1FAFF}]/u.test(r.textContent) } : null; })()`);
  ok(gateOf(bot) && bot.name === 'Build Bot' && gateOf(bot.mark) && bot.title === zhSays('the bot') && !bot.emoji, 'D3: a bot\'s line shows its NAME with a small bot mark — the icon library\'s SVG (titled 机器人), never an emoji', JSON.stringify(bot));
  // ⓑ a mail with NO html part renders as before (its markup-looking plain text is WORDS, no frame)
  const plain = await p1.evaljs(`(() => { const r = ${ROW(`${MAIL}-plain`)}; return r ? { frame: !!r.querySelector('.chanmail'), text: r.querySelector('.chanmsg-body').textContent } : null; })()`);
  ok(gateOf(plain) && !plain.frame && verdictOf(plain.text.includes('<td>markup in the plain part</td>')), 'a mail with no text/html part: no frame, its plain text as WORDS (a markup-looking line stays words)', JSON.stringify(plain));
  // ⓒ the PICTURES mail: formatted, sandboxed, remote picture blocked, cid: drawn
  ok(verdictOf(await waitFrame(`${MAIL}-pictures`)), 'the pictures mail draws its FRAME and the frame reported its height (our resizer ran, its message was accepted)', await diag());
  const F = await p1.evaljs(`(() => {
    const r = ${ROW(`${MAIL}-pictures`)};
    const f = r.querySelector('iframe.chanmail-frame');
    const doc = f.__frameDoc;
    const pics = r.querySelector('.chanmail-pictures');
    return {
      sandbox: f.getAttribute('sandbox'), opaque: f.contentDocument === null, formatted: r.classList.contains('chanmail-formatted'),
      bodyHidden: getComputedStyle(r.querySelector('.chanmsg-body')).display === 'none',
      csp: (doc.match(/Content-Security-Policy" content="([^"]*)"/) || [])[1] || '', remote: /img\\.example\\.invalid/.test(doc), cid: /src="data:image\\/png;base64,/.test(doc),
      blocked: (doc.match(/data-vs-blocked="1"/g) || []).length, scripts: (doc.match(/<script/g) || []).length, h: Number(r.querySelector('.chanmail-box').dataset.h),
      pics: pics && !pics.hidden ? pics.textContent : null, modes: [...r.querySelectorAll('.chanmail-mode')].map((b) => [b.textContent, b.getAttribute('aria-pressed')]),
      stripLogo: [...r.querySelectorAll('.chanmsg-atts [data-channel-image]')].map((n) => getComputedStyle(n.closest('.chanmsg-pic') || n).display),
      docBody: doc.slice(doc.indexOf('<body>'), doc.lastIndexOf('<script')).replace(/base64,[A-Za-z0-9+/=]+/g, 'base64,…'),
    };
  })()`);
  ok(F.sandbox === 'allow-scripts' && gateOf(F.opaque) && gateOf(F.formatted) && verdictOf(F.bodyHidden), 'the frame is sandboxed "allow-scripts" ONLY (an opaque origin: contentDocument is null to the parent); the row is formatted, its text body hidden', JSON.stringify(F));
  ok(F.csp === MF.cspFor({ nonce: (F.csp.match(/'nonce-([^']+)'/) || [])[1] }) && !/https:/.test(F.csp) && !F.remote && F.blocked === 2 && F.scripts === 1, 'the frame document: OUR CSP (no https: before the press), the remote + tracker pictures carry NO src (blocked, marked), ONE script (ours)', JSON.stringify([F.csp, F.remote, F.blocked, F.scripts, F.docBody]));
  ok(gateOf(F.cid) && verdictOf(F.stripLogo.every((d) => d === 'none')), 'the cid: picture is drawn IN the mail (a data: picture the parent fetched through our route) — and not drawn again in the strip under it', JSON.stringify(F.stripLogo));
  ok(F.pics === '显示图片（2）' && F.modes[0][0] === '格式化' && F.modes[0][1] === 'true' && F.modes[1][0] === '纯文本' && F.h >= MF.HEIGHT_MIN, 'the bar says 格式化 | 纯文本 (formatted pressed) and 显示图片（2）', JSON.stringify(F));
  const z1 = await takeCspReports(() => true, { ms: 1500 });
  ok(z1.length === 0, 'lane design-frame-host: the mail frame reported NOTHING to the app page\'s sink — it navigates to the frame host (its own policy, a real header); as a srcdoc frame it ran under the app page\'s', z1);
  // ⓓ the resizer message SPOOFED from another frame (carrying the REAL token) is ignored
  const spoof = await p1.evaljs(`(async () => {
    const r = ${ROW(`${MAIL}-pictures`)};
    const f = r.querySelector('iframe.chanmail-frame');
    const tok = (f.__frameDoc.match(/var T="([^"]+)"/) || [])[1];
    // the frame's OWN height must have settled before the spoof is judged against it (lane-mirror-197: under the runner's
    // CPU the first read was the 24 px the frame posted before its content loaded, the second its real 327 px — a
    // legitimate growth read as the spoof's): two reads 300 ms apart agree, bounded at 5 s
    { const t0 = Date.now(); let prev = null; while (Date.now() - t0 < 5000) { const h = f.style.height; if (h === prev) break; prev = h; await new Promise((res) => setTimeout(res, 300)); } }
    const h0 = f.style.height;
    const evil = document.createElement('iframe');
    evil.setAttribute('sandbox', 'allow-scripts');
    evil.srcdoc = '<script>parent.postMessage({vsMail:' + JSON.stringify(tok) + ',h:7777},"*");parent.postMessage({vsMail:' + JSON.stringify(tok) + ',open:"https://evil.example/x"},"*");<\/script>';
    const opened = []; const o0 = window.open; window.open = (...a) => { opened.push(a[0]); return null; };
    document.body.appendChild(evil);
    await new Promise((res) => setTimeout(res, 800));
    evil.remove(); window.open = o0;
    return { tok: !!tok, h0, h1: f.style.height, opened };
  })()`);
  const spoofRep = await takeProbeReports();
  ok(spoofRep.length >= 1 && verdictOf(spoofRep.every((r) => /^script-src/.test(r.directive))), 'CONTROL: the spoofing frame — this suite\'s own srcdoc — IS reported (a srcdoc frame runs under the app page\'s policy: the zero above is the frame host, not a deaf sink)', spoofRep);
  ok(gateOf(spoof.tok) && spoof.h0 === spoof.h1 && !spoof.opened.length, 'a SPOOFED resizer message (another frame, carrying the real token) moves nothing and opens nothing — the parent checks the SOURCE window', JSON.stringify(spoof));
  // ⓔ Show pictures: this message's frame is rebuilt with https: in its CSP and the remote src; the tracker never
  await p1.evaljs(`(() => { ${ROW(`${MAIL}-pictures`)}.querySelector('.chanmail-pictures').click(); return true; })()`);
  ok(verdictOf(await waitFrame(`${MAIL}-pictures`, "/img-src data: https:/.test(f.__frameDoc)")), 'after 显示图片 the frame is rebuilt');
  const P = await p1.evaljs(`(() => { const r = ${ROW(`${MAIL}-pictures`)}; const d = r.querySelector('iframe.chanmail-frame').__frameDoc; return { https: /img-src data: https:/.test(d), remote: /src="https:\\/\\/img\\.example\\.invalid\\/pic\\.png"/.test(d), tracker: /tracker\\.gif/.test(d), button: r.querySelector('.chanmail-pictures').hidden }; })()`);
  ok(gateOf(P.https) && gateOf(P.remote) && !P.tracker && verdictOf(P.button), 'Show pictures: https: joins img-src FOR THIS FRAME, the https picture gets its src, the http tracker never; the button is gone', JSON.stringify(P));
  // ⓕ Plain text ⇄ Formatted
  const T1 = await p1.evaljs(`(async () => {
    const r = ${ROW(`${MAIL}-pictures`)};
    r.querySelector('.chanmail-mode[data-mode="plain"]').click();
    await new Promise((res) => setTimeout(res, 200));
    const plain = { frame: !!r.querySelector('iframe.chanmail-frame'), formatted: r.classList.contains('chanmail-formatted'), body: getComputedStyle(r.querySelector('.chanmsg-body')).display !== 'none' && /Newsletter/.test(r.querySelector('.chanmsg-body').textContent) };
    // naive-user verify (2026-09-28): the bar must not have moved UNDER the text — it stays where the pointer left it
    plain.barAboveBody = r.querySelector('.chanmail-bar').getBoundingClientRect().bottom <= r.querySelector('.chanmsg-body').getBoundingClientRect().top + 1;
    r.querySelector('.chanmail-mode[data-mode="formatted"]').click();
    return plain;
  })()`);
  ok(!T1.frame && !T1.formatted && verdictOf(T1.body), '纯文本: the frame is gone and the TEXT body is shown', JSON.stringify(T1));
  ok(T1.barAboveBody === true, '…and the 格式化 | 纯文本 bar stays ABOVE the text (it never jumps under the body when pressed)', JSON.stringify(T1));
  ok(verdictOf(await waitFrame(`${MAIL}-pictures`)), '格式化: the frame comes back');
  // ⓖ THE HOSTILE MAIL: nothing runs, nothing is reached
  ok(verdictOf(await waitFrame(`${MAIL}-hostile`)), 'the hostile mail draws its frame (sanitized)');
  await sleep(1500);
  const HM = await p1.evaljs(`(() => {
    const r = ${ROW(`${MAIL}-hostile`)};
    const f = r.querySelector('iframe.chanmail-frame');
    const d = f.__frameDoc;
    return { xss: window.__xss, opaque: f.contentDocument === null, sandbox: f.getAttribute('sandbox'), scripts: (d.match(/<script/gi) || []).length,
      reach: /(src|style|href)="[^"]*127\\.0\\.0\\.1:${BEACON_PORT}|<style>[^<]*127\\.0\\.0\\.1:${BEACON_PORT}/.test(d), bad: (d.match(/<(iframe|object|embed|form|input|button|meta http|base|link|svg|math|video)\\b/gi) || []).length, on: /\\son[a-z]+\\s*=/i.test(d), js: /javascript:/i.test(d),
      windowFrames: document.querySelectorAll('iframe').length, top: location.href };
  })()`);
  ok(HM.xss === null && gateOf(HM.opaque) && HM.sandbox === 'allow-scripts' && HM.scripts === 1 && !HM.reach && HM.bad <= 1 && !HM.on && !HM.js, 'HOSTILE: window.__xss untouched, the frame opaque + sandboxed, ONE script (ours), no load from the beacon, no dangerous element (the one match is our own CSP <meta>), no handler, no javascript:', JSON.stringify(HM));
  ok(beaconHits.length === 0, `the BEACON was never hit — script / onerror / meta refresh / base / form / iframe / CSS url() / @import / srcset / the http tracker (${beaconHits.length} hits)`, beaconHits.join(', '));
  ok(HM.top === `http://127.0.0.1:${PORT}/`, 'the page never navigated (a meta refresh / base / target=_top reached nothing)', HM.top);
  const z2 = await takeCspReports(() => true, { ms: 1000 });
  ok(z2.length === 0, 'the HOSTILE mail\'s frame reported nothing either — what its own policy blocks is the sandbox doing its job, never an app-page report (lane design-frame-host: as a srcdoc frame its blocked corpus reported against the app page\'s policy)', z2);
  // ⓖ2 (naive-user verify, 2026-09-28) THE QUOTED HISTORY IS FOLDED: a Gmail-shaped reply's `gmail_quote` is
  //    marked ONCE (the outermost), hidden in the frame behind one "显示引用内容" button, shown on a press. The frame
  //    is opaque to the parent, so the SAME document is read through a test-only same-origin probe frame (no
  //    sandbox: the probe is this suite's, never the product's — the product's frame stays allow-scripts)
  ok(verdictOf(await waitFrame(`${MAIL}-quoted`)), 'the quoted mail draws its frame');
  const QF = await p1.evaljs(`(async () => {
    const r = ${ROW(`${MAIL}-quoted`)};
    const doc = r.querySelector('iframe.chanmail-frame').__frameDoc;
    const probe = document.createElement('iframe'); probe.style.cssText = 'width:600px;height:400px;position:fixed;left:-2000px;top:0';
    probe.srcdoc = doc; document.body.appendChild(probe);
    await new Promise((res) => setTimeout(res, 600));
    const d = probe.contentDocument;
    // (ids never survive the sanitizer — DOMPurify forbids id — so the paragraphs are found by their words)
    const byWords = (w) => [...d.querySelectorAll('p')].find((x) => x.textContent.trim() === w) || null;
    const btn = d.querySelector('button.vs-q'), old = byWords('Can we ship the fix today?'), nu = byWords('Sounds good — shipping it.');
    const bodyH = () => Math.round(d.body.getBoundingClientRect().height);
    const out = { marks: (doc.match(/data-vs-quote="1"/g) || []).length, btn: btn ? btn.textContent : null, newShown: !!nu && nu.getBoundingClientRect().height > 0, oldHiddenBefore: !!old && old.getBoundingClientRect().height === 0, h0: bodyH() };
    if (btn) btn.click();
    await new Promise((res) => setTimeout(res, 300));
    out.oldShownAfter = !!old && old.getBoundingClientRect().height > 0; out.btnAfter = btn ? btn.textContent : null; out.h1 = bodyH();
    probe.remove();
    return out;
  })()`);
  ok(QF.marks === 1 && QF.btn === '显示引用内容' && gateOf(QF.newShown) && verdictOf(QF.oldHiddenBefore), 'the quoted history is marked ONCE (the outermost gmail_quote), the new words show, the quote is folded behind 显示引用内容', JSON.stringify(QF));
  await takeProbeReports();
  ok(gateOf(QF.oldShownAfter) && QF.btnAfter === '收起引用内容' && QF.h1 > QF.h0, 'a press shows the quoted mail, the button says 收起引用内容, the document grew (the resizer posts the new height)', JSON.stringify(QF));
  // ⓗ LAZY: 30 HTML mails never hold 30 frames — scrolled top to bottom; at every stop EVERY formatted row on
  //    screen is live (security verify r2, continued: the cap used to blank visible mails past the sixth) and the
  //    frames never outnumber max(LIVE_FRAME_CAP, the rows on screen)
  const LZ = await p1.evaljs(`(async () => {
    const w = window.__mailW, list = w.content.querySelector('.chanwin-list');
    const counts = [], blank = [], over = [];
    for (let y = 0; y <= list.scrollHeight; y += Math.max(200, list.clientHeight / 2)) {
      list.scrollTop = y; list.dispatchEvent(new Event('scroll'));
      await new Promise((r) => setTimeout(r, 900));
      const L = list.getBoundingClientRect();
      const fm = [...w.content.querySelectorAll('.chanmsg.chanmail-formatted')];
      const onScreen = fm.filter((row) => { const b = row.querySelector('.chanmail-box').getBoundingClientRect(); return b.height > 0 && b.bottom > L.top && b.top < L.bottom; });
      const n = w.content.querySelectorAll('iframe.chanmail-frame').length;
      counts.push(n);
      for (const row of onScreen) if (!row.querySelector('iframe.chanmail-frame')) blank.push(y + ':' + row.dataset.vid);
      if (n > Math.max(${MF.LIVE_FRAME_CAP}, onScreen.length)) over.push(y + ':' + n + '>' + onScreen.length);
    }
    return { counts, blank, over, total: w.content.querySelectorAll('.chanmail').length };
  })()`);
  ok(LZ.total >= MAIL_N + 2 && Math.max(...LZ.counts) < LZ.total && Math.max(...LZ.counts) >= 1 && !LZ.over.length && !LZ.blank.length, `LAZY: ${LZ.total} formatted mails, at most ${Math.max(...LZ.counts)} live frames at any scroll position (never more than max(cap ${MF.LIVE_FRAME_CAP}, the rows on screen)) and every formatted row ON SCREEN is live at every stop`, JSON.stringify(LZ));
  // ⓘ THE PHONE WIDTH: nothing leaves the row, the toggle is a finger's target
  await p1.cdp('Emulation.setDeviceMetricsOverride', { width: 375, height: 760, deviceScaleFactor: 2, mobile: true });
  await sleep(600);
  const PH = await p1.evaljs(`(async () => {
    const r = ${ROW(`${MAIL}-pictures`)};
    r.scrollIntoView({ block: 'center' });
    await new Promise((res) => setTimeout(res, 800));
    const list = window.__mailW.content.querySelector('.chanwin-list');
    const box = r.querySelector('.chanmail-box').getBoundingClientRect(), row = r.getBoundingClientRect();
    return { overflow: list.scrollWidth > list.clientWidth + 1, inside: box.right <= row.right + 1 && box.left >= row.left - 1, modeH: Math.round(r.querySelector('.chanmail-mode').getBoundingClientRect().height), vw: window.innerWidth };
  })()`);
  ok(PH.vw <= 400 && !PH.overflow && gateOf(PH.inside) && PH.modeH >= 36, 'the phone width: the frame stays inside its row, nothing scrolls sideways, the toggle is ≥ 36 px tall', JSON.stringify(PH));
  // ⓘ2 (naive-user verify, 2026-09-28) FIT TO WIDTH: a 900 px newsletter at the phone's ~300 px frame is ZOOMED to
  //    fit — its right edge is inside the frame, nothing is cut (the frame's overflow is hidden: a cut mail was
  //    unreadable AND unreachable). Read through the test-only probe at the product frame's own width; the
  //    CONTROL is the same document with our fit rule neutered (zoom pinned at 1) — it overflows.
  ok(verdictOf(await waitFrame(`${MAIL}-wide`)), 'the wide newsletter draws its frame at the phone width');
  const FW = await p1.evaljs(`(async () => {
    const r = ${ROW(`${MAIL}-wide`)};
    const f = r.querySelector('iframe.chanmail-frame');
    const w = Math.round(f.getBoundingClientRect().width);
    const read = async (doc) => {
      const probe = document.createElement('iframe'); probe.style.cssText = 'width:' + w + 'px;height:300px;position:fixed;left:-2000px;top:0';
      probe.srcdoc = doc; document.body.appendChild(probe);
      await new Promise((res) => setTimeout(res, 700));
      const d = probe.contentDocument, m = [...d.querySelectorAll('td')].find((x) => x.textContent.trim() === 'Wide newsletter') || null;
      const out = { zoom: d.body.style.zoom, sw: Math.round(d.body.getBoundingClientRect().width), cw: d.documentElement.clientWidth, right: m ? Math.round(m.getBoundingClientRect().right) : null, h: Math.round(d.body.getBoundingClientRect().height) };
      probe.remove();
      return out;
    };
    const fit = await read(f.__frameDoc);
    const neutered = f.__frameDoc.replace("b.style.zoom=sw>cw+1?String(cw/sw):'1';", "b.style.zoom='1';");
    const ctl = await read(neutered);
    ctl.patched = neutered !== f.__frameDoc;
    return { w, fit, ctl, boxH: Number(r.querySelector('.chanmail-box').dataset.h) };
  })()`);
  ok(FW.w < 400 && gateOf(FW.fit.zoom) && Number(FW.fit.zoom) < 0.5 && FW.fit.sw <= FW.fit.cw + 1 && FW.fit.right <= FW.w, `FIT: the 900 px mail is zoomed to the ${FW.w} px frame (zoom ${FW.fit.zoom}), its right edge inside, nothing overflows`, JSON.stringify(FW));
  ok(FW.ctl.zoom === '1' && FW.ctl.patched === true && FW.ctl.right > FW.w + 100, 'CONTROL: the same document with the fit rule neutered overflows the frame (the cut the owner would have seen)', JSON.stringify(FW.ctl));
  await takeProbeReports();
  ok(FW.boxH >= MF.HEIGHT_MIN && FW.boxH < 400, 'the product frame\'s reported height is the ZOOMED content\'s (a fitted mail is short, not a 900 px-wide mail\'s tall wrap)', JSON.stringify(FW.boxH));
  await p1.cdp('Emulation.clearDeviceMetricsOverride');
  await p1.evaljs(`(() => { window.app.wm.closeWindow(window.__mailW.id); return true; })()`);
  ok(beaconHits.length === 0, `…and at the end of the leg the beacon is still untouched (${beaconHits.length})`, beaconHits.join(', '));
  // CONTROL: the SAME hostile mail rendered RAW (the eml viewer's shape without its sandbox: no sanitizer, no CSP,
  // same origin) reaches the beacon — the zeros above are the wall, not a dead fixture
  await p1.evaljs(`(async () => {
    const r = await fetch('/api/channels/fake-push/${MAIL}/attachment/' + encodeURIComponent('${MAIL}-hostile-body') + '?msg=${MAIL}-hostile');
    const raw = document.createElement('iframe');
    raw.srcdoc = await r.text();
    document.body.appendChild(raw);
    await new Promise((res) => setTimeout(res, 2000));
    raw.remove();
    return true;
  })()`);
  ok(beaconHits.length > 0 && gateOf(beaconHits.some((h) => /\/script|\/onerror|\/css|\/import/.test(h))) && beaconConns > 0, `CONTROL: the same hostile mail rendered RAW reaches the beacon (${beaconHits.length} hits over ${beaconConns} TCP connections — the connection counter ⑩x reads is not blind: ${beaconHits.slice(0, 6).join(', ')})`);
  await takeProbeReports(); // the raw control's own reports (no sanitizer, no policy of its own: it runs under the app page's)
}

// ── ⑩x (security verify r2, 2026-09-28): THE ATTACK CORPUS, IN REAL CHROME ──
// Every mail of scripts/mail-attack-corpus.mjs (script in every syntax incl. the DOMPurify bypass classes, the CSP
// meta, srcdoc / raw-text breakouts, DOM clobbering, every remote-load vector — link rels, media, srcset, CSS url() /
// @import / image-set / cursor / content / @font-face / mask, table backgrounds, protocol-relative + relative pictures,
// cid: abuse, an animated height, a fixed overlay, 1 000 pictures, a fake quote mark) rendered through the product's
// own path in its own room (`fake-push-attack`): the document parsed as the frame parses it (a DOM census: ONE nonce'd
// script, ours; the CSP meta right after the charset; no dangerous element / handler / javascript: / reach in any
// attribute or style), the frame opaque + `allow-scripts`, ZERO beacon hits (http + https) before Show pictures — then
// ONLY https images after it, with no referer and no cookie; a click on a javascript: / entity / data: link opens
// nothing, on an https link the parent opens it (noopener) and the page never navigates; the animated mail moves
// nothing; cid: names only the message's own part; a probe script under the product's OWN frame configuration reaches
// nothing; the attachment route says Content-Length.
{
  const MF = require(path.join(repo, 'src/mail-frame.js'));
  const ATK = 'fake-push-attack';
  const BP = BEACON_PORT, SP = BEACON_TLS_PORT;
  await p1.cdp('Page.bringToFront'); becameFront(FS, p1.key, p1.bring);
  let n = 0;
  for (let i = 0; i < 160; i++) { const d = await api('GET', `/api/channels/fake-push/${ATK}/messages?limit=200`); n = (d.json.records || []).length; if (n >= Math.min(50, CORPUS.length)) break; await sleep(250); }
  // a FIRST ingest takes the newest 50: the rest through /older (the vendor's own page), honouring the floor
  for (let i = 0; i < 40 && n < CORPUS.length; i++) {
    const d = await api('GET', `/api/channels/fake-push/${ATK}/messages?limit=200`);
    const recs = d.json.records || []; n = recs.length; if (n >= CORPUS.length) break;
    const r = await api('POST', `/api/channels/fake-push/${ATK}/older`, { before: recs[0] ? recs[0].at : null, beforeId: recs[0] ? recs[0].vendorId : null, limit: 50 });
    if (r.json && r.json.refused) { await sleep(Math.min(20000, Number(r.json.retryAfterMs) || 1000) + 100); continue; }
    if (r.json && r.json.exhausted) { n = (await api('GET', `/api/channels/fake-push/${ATK}/messages?limit=200`)).json.records.length; break; }
    await sleep(300);
  }
  ok(n === CORPUS.length, `FIXTURE: the attack room holds every corpus mail (${n} of ${CORPUS.length})`);
  const rows = await p1.evaljs(`(async () => {
    const w = window.app.openChannel('fake-push', '${ATK}');
    window.__atkW = w; window.__xss = null; window.__opened = []; const o0 = window.open; window.open = (...a) => { window.__opened.push(String(a[0])); return null; };
    for (let i = 0; i < 100; i++) { if (w.content.querySelectorAll('.chanmsg').length >= 20) break; await new Promise((r) => setTimeout(r, 100)); }
    const list = w.content.querySelector('.chanwin-list');
    for (let k = 0; k < 60 && w.content.querySelectorAll('.chanmsg').length < ${CORPUS.length}; k++) { list.scrollTop = 0; list.dispatchEvent(new WheelEvent('wheel', { deltaY: -100, bubbles: true })); await new Promise((r) => setTimeout(r, 400)); }
    return w.content.querySelectorAll('.chanmsg').length;
  })()`);
  ok(rows === CORPUS.length, `the window shows every corpus mail after paging up (${rows})`);
  // A VISIBLE MAIL IS NEVER A BLANK BOX (security verify r2, continued): the attack room is mostly SHORT mails, so
  // more than LIVE_FRAME_CAP of them sit on screen at once — around five of them, every formatted row on screen is
  // live (the round-1 cap left the rest blank placeholders, their text hidden: run6's `custom-elements: timeout`)
  // THE FRAMES' OWN EVIDENCE, with a deadline — never a fixed sample (lane-mirror-197, 2026-09-29: two naps of 2.5 s + 1.2 s
  // judged the runner's picture while six frames above were still shrinking from their 140 px placeholders; the product
  // re-judges the live set after every applied height now, and the judge waits until every formatted row on screen holds a
  // live, measured frame AND the picture has stopped moving — two reads 150 ms apart agree — then re-centres the named row
  // and waits once more; past 8 s it judges what it sees and says so)
  const shortView = await p1.evaljs(`(async () => { const w = window.__atkW; const list = w.content.querySelector('.chanwin-list'); const out = { maxOnScreen: 0, blank: [], waits: [] };
    const onScreen = () => { const L = list.getBoundingClientRect(); return [...w.content.querySelectorAll('.chanmsg.chanmail-formatted')].filter((r) => { const b = r.querySelector('.chanmail-box').getBoundingClientRect(); return b.height > 0 && b.bottom > L.top && b.top < L.bottom; }); };
    const isLive = (r) => !!(r.querySelector('iframe.chanmail-frame') && r.querySelector('.chanmail-box').dataset.h);
    const settle = async (t0) => { let prev = null; while (Date.now() - t0 < 8000) { const on = onScreen(); const sig = on.map((r) => r.dataset.vid + '@' + Math.round(r.getBoundingClientRect().top) + (isLive(r) ? '+' : '-')).join('|'); if (sig === prev && on.every(isLive)) return true; prev = sig; await new Promise((r) => setTimeout(r, 150)); } return false; };
    for (const name of ['script-src', 'svg-onload', 'iframe-src', 'math-mglyph', 'dom-clobber']) {
      const row = [...w.content.querySelectorAll('.chanmsg')].find((r) => r.dataset.vid === '${ATK}-x-' + name); if (!row) { out.blank.push('no-row:' + name); continue; }
      const t0 = Date.now();
      row.scrollIntoView({ block: 'center' }); const s1 = await settle(t0);
      row.scrollIntoView({ block: 'center' }); const s2 = await settle(t0);
      out.waits.push(name + ':' + (Date.now() - t0) + 'ms' + (s1 && s2 ? '' : ':deadline'));
      const on = onScreen();
      out.maxOnScreen = Math.max(out.maxOnScreen, on.length);
      for (const r of on) if (!isLive(r)) out.blank.push(name + ':' + r.dataset.vid.replace(/.*-x-/, ''));
    }
    return out; })()`);
  ok(shortView.maxOnScreen > MF.LIVE_FRAME_CAP && !shortView.blank.length, `around five short corpus mails up to ${shortView.maxOnScreen} formatted mails are on screen (> the cap ${MF.LIVE_FRAME_CAP}) and EVERY one is live — a visible mail is never a blank box (settled: ${(shortView.waits || []).join(' ')})`, JSON.stringify(shortView));
  const AROW = (vid) => `[...window.__atkW.content.querySelectorAll('.chanmsg')].find((r) => r.dataset.vid === '${vid}')`;
  const waitAtk = async (vid) => p1.evaljs(`(async () => { const t0 = Date.now(); while (Date.now() - t0 < 8000) { const row = ${AROW(vid)}; if (!row) return 'no-row'; const f = row.querySelector('iframe.chanmail-frame'); if (f && row.querySelector('.chanmail-box').dataset.h) return 'ok'; if (row.querySelector('.chanmail-note') && !row.querySelector('.chanmail-note').hidden) return 'note:' + row.querySelector('.chanmail-note').textContent; row.scrollIntoView({ block: 'center' }); await new Promise((r) => setTimeout(r, 120)); } return 'timeout'; })()`);
  /** THE DOM CENSUS of one frame's document, parsed as the frame parses it. A STYLE is judged by the functions a browser
   *  LOADS from (url / image / image-set / cross-fade / element / src) — a defanged escape (`\75 rl(<beacon>)` → `75 rl(…)`,
   *  the css-escapes mail) names none, and the beacon count below proves it reaches nothing.
   *  READ ONLY ONCE THE ROW IS LIVE, MEASURED AND STILL (lane-mirror-197, 2026-09-29): the row is centred, its frame live with
   *  a posted height, and two reads 150 ms apart put the frame at the same y — a fixed 300 ms sample after `waitAtk` read
   *  three rows on the runner AFTER a neighbour's late height had pushed them out of the keep zone and the lazy rule had
   *  dropped their frames ("dropped before the census"). Past 8 s it answers `{timeout}` naming the last state. */
  const census = (vid) => p1.evaljs(`(async () => { const t0 = Date.now(); let prevY = null, last = 'no-row';
    while (Date.now() - t0 < 8000) {
      const r = ${AROW(vid)}; if (!r) return null;
      const f = r.querySelector('iframe.chanmail-frame'); const box = r.querySelector('.chanmail-box');
      if (f && box.dataset.h) { const y = Math.round(f.getBoundingClientRect().y); if (prevY === y) return read(r, f); prevY = y; last = 'moving'; }
      else { prevY = null; last = f ? 'unmeasured' : 'no-frame'; }
      r.scrollIntoView({ block: 'center' }); await new Promise((res) => setTimeout(res, 150));
    }
    return { timeout: last };
    function read(r, f) { const d = f.__frameDoc; const pd = new DOMParser().parseFromString(d, 'text/html'); const rect = f.getBoundingClientRect();
    return { sandbox: f.getAttribute('sandbox'), opaque: f.contentDocument === null, scripts: pd.querySelectorAll('script').length, nonced: pd.querySelectorAll('script[nonce]').length, ourScript: pd.querySelectorAll('script').length === 1 && /vsMail:T/.test(pd.querySelector('script').textContent),
      heads: [...pd.head.children].map((x) => x.tagName.toLowerCase() + ':' + (x.getAttribute('http-equiv') || x.getAttribute('name') || (x.getAttribute('charset') ? 'charset' : ''))),
      danger: [...pd.querySelectorAll('iframe,object,embed,form,input,button,base,link,svg,math,video,audio,picture,source,track,template,noscript,textarea,title,xmp,plaintext,dialog,portal,slot,applet,frame,frameset,select,option,marquee,meta[http-equiv=refresh],meta[name=referrer][content=unsafe-url]')].map((x) => x.tagName.toLowerCase()),
      onAttrs: [...pd.querySelectorAll('*')].flatMap((x) => [...x.attributes].filter((a) => /^on/i.test(a.name)).map((a) => x.tagName + '@' + a.name)),
      reach: [...pd.querySelectorAll('*')].flatMap((x) => [...x.attributes].filter((a) => /^(href|src|srcset|action|formaction|data|poster|background|ping|xlink:href|srcdoc|style|download|target)$/i.test(a.name) && (/^(srcset|action|formaction|data|poster|background|ping|xlink:href|srcdoc|download|target)$/i.test(a.name) || /javascript:|data:text|vbscript:|url\\s*\\(/i.test(a.value) || (a.name !== 'href' && a.name !== 'style' && new RegExp('127\\\\.0\\\\.0\\\\.1:${BP}\\\\b').test(a.value)) || (a.name === 'style' && /(?:^|[^a-z0-9_-])(?:image|image-set|-webkit-image-set|cross-fade|element|src)\\s*\\(/i.test(a.value)))).map((a) => x.tagName + '@' + a.name + '=' + a.value.slice(0, 40))),
      styleReach: [...pd.querySelectorAll('style')].filter((x) => /url\\s*\\(|@import|expression|keyframes|animation|(?:^|[^a-z0-9_-])(?:image|image-set|-webkit-image-set|cross-fade|element|src)\\s*\\(/i.test(x.textContent)).length,
      idsOrNames: [...pd.querySelectorAll('[id],[name]')].map((x) => x.tagName.toLowerCase()), custom: [...pd.querySelectorAll('*')].map((x) => x.tagName.toLowerCase()).filter((t) => t.includes('-') || t === 'x-foo'),
      httpsImgs: (d.match(/src="https:\\/\\/127\\.0\\.0\\.1:${SP}\\//g) || []).length, dataImgs: (d.match(/src="data:image\\//g) || []).length, blocked: (d.match(/data-vs-blocked="1"/g) || []).length, quoteMarks: (d.match(/data-vs-quote="1"/g) || []).length,
      h: Number(r.querySelector('.chanmail-box').dataset.h), rect: { x: rect.x, y: rect.y }, pics: r.querySelector('.chanmail-pictures').hidden ? null : r.querySelector('.chanmail-pictures').textContent }; } })()`);
  const bad = [], noFrame = [];
  const h0 = beaconHits.length, s0 = tlsHits.length, c0 = beaconConns;
  const clickOutcomes = {};
  for (const c of CORPUS) {
    const vid = `${ATK}-x-${c.name}`;
    const st = await waitAtk(vid);
    if (st !== 'ok') { noFrame.push(`${c.name}: ${st}`); continue; }
    const x = await census(vid);
    if (!x || x.timeout) { noFrame.push(`${c.name}: ${x ? `no live, measured, still frame within 8 s (last: ${x.timeout})` : 'no row'}`); continue; }
    const why = [];
    if (x.sandbox !== 'allow-scripts' || !x.opaque) why.push(`sandbox=${x.sandbox} opaque=${x.opaque}`);
    if (x.scripts !== 1 || x.nonced !== 1 || !x.ourScript) why.push(`scripts=${x.scripts} nonced=${x.nonced} ours=${x.ourScript}`);
    if (x.heads.slice(0, 3).join() !== 'meta:charset,meta:Content-Security-Policy,meta:referrer') why.push(`head=${x.heads.join()}`);
    if (x.danger.length) why.push(`danger=${x.danger.join()}`);
    if (x.onAttrs.length) why.push(`on=${x.onAttrs.join()}`);
    if (x.reach.length) why.push(`reach=${x.reach.join()}`);
    if (x.styleReach) why.push(`styleReach=${x.styleReach}`);
    if (x.idsOrNames.join() !== 'meta') why.push(`ids/names=${x.idsOrNames.join()}`);   // the referrer meta's own name
    if (x.custom.length) why.push(`custom=${x.custom.join()}`);
    if (x.h < MF.HEIGHT_MIN || x.h > MF.HEIGHT_MAX) why.push(`h=${x.h}`);
    if (c.name === 'cid-abuse' && x.dataImgs !== 2) why.push(`cid pictures=${x.dataImgs} (the two spellings of the message's own logo@fake, nothing else)`);
    if (c.name === 'quoted-inject' && x.quoteMarks !== 1) why.push(`quote marks=${x.quoteMarks} (only OUR mark on the gmail_quote)`);
    if (c.name === 'many-images' && x.blocked !== MF.MAX_IMAGES) why.push(`blocked=${x.blocked} of 1 000 (MAX_IMAGES)`);
    if (why.length) bad.push(`${c.name}: ${why.join('; ')}`);
    if (c.click) {
      const before = await p1.evaljs('window.__opened.length');
      for (let attempt = 0; attempt < 3; attempt++) {
        if ((await waitAtk(vid)) !== 'ok') break;
        // a LIVE frame may sit in the keep zone, above or below the list's visible band (waitAtk scrolls only a row
        // whose frame is not live yet — run6 pressed a-download's frame at y = −28 + 40, i.e. above the list, and
        // "opened nothing"): scroll it to the centre, let the neighbours' heights settle, and press only when the
        // frame's top 40 px are inside the list's visible band
        const rect = await p1.evaljs(`(async () => { const row = ${AROW(vid)}; const list = window.__atkW.content.querySelector('.chanwin-list'); let prev = null;
          for (let k = 0; k < 30; k++) { row.scrollIntoView({ block: 'center' }); await new Promise((r) => setTimeout(r, 150)); const f = row.querySelector('iframe.chanmail-frame'); if (!f) continue; const r = f.getBoundingClientRect(), L = list.getBoundingClientRect(); const cur = Math.round(r.y);
            if (prev === cur && r.y >= L.top && r.y + Math.min(40, r.height / 2) + 4 <= L.bottom) return { x: r.x, y: r.y, h: r.height, inBand: true }; prev = cur; }
          const f = row.querySelector('iframe.chanmail-frame'); const r = f ? f.getBoundingClientRect() : { x: 0, y: 0, height: 0 }; return { x: r.x, y: r.y, h: r.height, inBand: false }; })()`);
        if (!rect.inBand) continue;
        const px = rect.x + 60, py = rect.y + Math.min(40, rect.h / 2);
        await p1.cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x: px, y: py, button: 'left', clickCount: 1 });
        await p1.cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x: px, y: py, button: 'left', clickCount: 1 });
        await sleep(600);
        clickOutcomes[c.name] = await p1.evaljs(`({ opened: window.__opened.slice(${before}), top: location.href, xss: window.__xss })`);
        // a link expected to open: one more press if the first landed on a rebuilt frame; a link expected to open nothing never needs one
        if (clickOutcomes[c.name].opened.length || /javascript|xlink|base-href|form-/.test(c.name)) break;
      }
    }
  }
  ok(!noFrame.length, `every corpus mail draws its frame (${CORPUS.length - noFrame.length} of ${CORPUS.length})`, noFrame.join('; '));
  ok(!bad.length, `THE DOM CENSUS over ${CORPUS.length} hostile mails: opaque allow-scripts frame, ONE nonce'd script (ours), the CSP meta right after the charset, no dangerous element / handler / javascript: / srcset / action / ping / target / download / url() / keyframes, no id / name, no custom element; cid: only the message's own part; only our quote mark; 1 000 pictures capped`, bad.join('\n    '));
  ok(beaconHits.length === h0 && tlsHits.length === s0 && beaconConns === c0, `ZERO beacon hits (http ${beaconHits.length - h0}, https ${tlsHits.length - s0}) and ZERO new TCP connections to the http beacon (${beaconConns - c0} — no preconnect / dns-prefetch / prefetch opened a socket) across the whole corpus before Show pictures — no script, no meta refresh / base / form / iframe / object / embed, no link rel, no media, no srcset, no CSS url() / @import / image-set / cursor / content / font / mask, no table background, no http picture`, [...beaconHits.slice(h0), ...tlsHits.slice(s0).map((h) => h.url)].join(', '));
  const co = clickOutcomes;
  ok(gateOf(co['a-javascript']) && !co['a-javascript'].opened.length && gateOf(co['a-javascript-entities']) && !co['a-javascript-entities'].opened.length && gateOf(co['xlink-href']) && !co['xlink-href'].opened.length && gateOf(co['base-href']) && !co['base-href'].opened.length && gateOf(co['form-javascript']) && !co['form-javascript'].opened.length && gateOf(co['form-post']) && !co['form-post'].opened.length, 'a real click on a javascript: / entity-spelled / xlink / base-relative link or a form button opens NOTHING', JSON.stringify(co));
  ok(gateOf(co['a-target-top']) && co['a-target-top'].opened.length === 1 && co['a-target-top'].opened[0] === `${BEACON_S || BEACON}/a-target-top/target-top` && gateOf(co['a-download']) && co['a-download'].opened.length === 1 && verdictOf(/\/a-download\/download$/.test(co['a-download'].opened[0])), 'a real click on an https link: the PARENT opens exactly that URL (target=_top / ping / download dropped), through window.open with noopener', JSON.stringify([co['a-target-top'], co['a-download']]));
  ok(verdictOf(Object.values(co).every((o) => o.top === `http://127.0.0.1:${PORT}/` && o.xss === null)), 'the page never navigated and window.__xss is untouched after every click');
  // SHOW PICTURES on the https mail: ONLY https images load (no referer, no cookie), the http one and every CSS /
  // link / media vector still nothing — for THIS sender's frames (the press is per sender)
  const t1 = beaconHits.length, u1 = tlsHits.length, c1 = beaconConns;
  const pressed = await p1.evaljs(`(() => { const r = ${AROW(`${ATK}-x-pictures-https`)}; const b = r.querySelector('.chanmail-pictures'); if (b && !b.hidden) { b.click(); return 'pressed'; } return 'no-button'; })()`);
  ok(pressed === 'pressed', 'Show pictures pressed on the https mail');
  for (const name of ['pictures-https', 'css-reach', 'link-rels', 'media', 'img-srcset-lazy', 'table-background', 'svg-use-href', 'meta-referrer']) await waitAtk(`${ATK}-x-${name}`);
  await sleep(2500);
  const after = tlsHits.slice(u1);
  ok(beaconHits.length === t1 && beaconConns === c1, `after Show pictures the http beacon is still untouched (${beaconHits.length - t1} hits, ${beaconConns - c1} new connections) — the http picture, every CSS url() / link / media / table background`, beaconHits.slice(t1).join(', '));
  ok(after.length >= 2 && verdictOf(after.every((h) => /^\/(pictures-https|img-srcset-lazy|meta-referrer)\/(pic|pic2|lazy|referrer)\.png(\?.*)?$/.test(h.url) && h.ref === null && h.cookie === null)), `after Show pictures ONLY the https <img src> pictures loaded (${after.length}: ${[...new Set(after.map((h) => h.url))].join(', ')}), each with NO referer and NO cookie — never a CSS url(), a font, a link rel, a media source, a protocol-relative or a relative path`, JSON.stringify(after));
  if (BEACON_S) { await waitAtk(`${ATK}-x-css-reach`); const cx = await census(`${ATK}-x-css-reach`); ok(gateOf(cx) && !cx.timeout && cx.styleReach === 0 && cx.reach.length === 0, 'the CSS-reach mail with pictures ON: still no url() / @import / image-set in any style (the CSP would allow an https url() — the sanitizer never writes one)', JSON.stringify(cx)); }
  // THE ANIMATED MAIL moves nothing: no height message, one row height, one scrollTop over 3 s
  await waitAtk(`${ATK}-x-height-animation`);
  const storm = await p1.evaljs(`(async () => { const w = window.__atkW; const list = w.content.querySelector('.chanwin-list'); const row = ${AROW(`${ATK}-x-height-animation`)}; row.scrollIntoView({ block: 'center' }); await new Promise((r) => setTimeout(r, 2000)); const f = row.querySelector('iframe.chanmail-frame'); if (!f) return { noFrame: true };
    let msgs = 0; const h = (e) => { if (e.source === f.contentWindow && e.data && e.data.h !== undefined) msgs++; }; window.addEventListener('message', h);
    const tops = [], hs = []; const t0 = performance.now(); await new Promise((res) => { const tick = (t) => { tops.push(list.scrollTop); hs.push(row.getBoundingClientRect().height); if (t - t0 < 3000) requestAnimationFrame(tick); else res(); }; requestAnimationFrame(tick); });
    window.removeEventListener('message', h); return { msgs, rowHeights: new Set(hs).size, scrollTops: new Set(tops).size, anim: /keyframes|animation/i.test(f.__frameDoc) }; })()`);
  ok(!storm.noFrame && storm.msgs === 0 && storm.rowHeights === 1 && storm.scrollTops === 1 && !storm.anim, `the height-animation mail: ${storm.msgs} height messages, ${storm.rowHeights} row height, ${storm.scrollTops} scrollTop in 3 s (its keyframes never reached the frame)`, JSON.stringify(storm));
  // THE TRAILING EDGE (security verify r2, continued): a burst of heights past the settle — the window narrowed in 12
  // steps 25 ms apart — ends with the row at the frame's LAST posted height (round 2's budget held it and the frame
  // never posts a height twice: measured 677 → 696 posted, the row stayed 677, the mail's last line cut)
  await waitAtk(`${ATK}-x-height-burst`);
  const drag = await p1.evaljs(`(async () => { const w = window.__atkW; const el = w.element; const row = ${AROW(`${ATK}-x-height-burst`)}; row.scrollIntoView({ block: 'center' });
    await new Promise((r) => setTimeout(r, 2500)); const f = row.querySelector('iframe.chanmail-frame'); if (!f) return { noFrame: true };
    const posted = []; const h = (e) => { if (e.source === f.contentWindow && e.data && e.data.h !== undefined) posted.push(e.data.h); }; window.addEventListener('message', h);
    const w0 = el.getBoundingClientRect().width; const target = Math.max(360, Math.round(w0 * 0.7));
    for (let k = 1; k <= 12; k++) { el.style.width = Math.round(w0 - (w0 - target) * k / 12) + 'px'; await new Promise((r) => setTimeout(r, 25)); }
    await new Promise((r) => setTimeout(r, 1500)); window.removeEventListener('message', h);
    const out = { w0, wEnd: Math.round(el.getBoundingClientRect().width), posts: posted.length, seq: posted.join(','), last: posted[posted.length - 1], applied: parseInt(f.style.height, 10), frozen: row.querySelector('.chanmail-box').dataset.frozen || null };
    el.style.width = w0 + 'px'; return out; })()`);
  ok(!drag.noFrame && drag.posts >= 2 && drag.applied === drag.last && !drag.frozen, `a window narrowed in 12 quick steps: the frame posted ${drag.posts} heights (${drag.seq}) and the row ends at the LAST one (${drag.applied} px) — a held height lands at the gap's end`, JSON.stringify(drag));
  // THE SANDBOX, PROVED WITH OUR OWN SCRIPT under the product's exact frame configuration (its sandbox, and since lane
  // design-frame-host its frame-host address — this frame's nonce, its policy as a header — with the document posted in): every reach fails
  const probe = await p1.evaljs(`(async () => {
    const r = ${AROW(`${ATK}-x-a-download`)}; r.scrollIntoView({ block: 'center' }); await new Promise((res) => setTimeout(res, 500));
    const f = r.querySelector('iframe.chanmail-frame'); if (!f) return { noFrame: true };
    const doc = f.__frameDoc; const nonce = (doc.match(/nonce-([^']+)'/) || [])[1]; const B = '${BEACON}';
    const js = \`(async()=>{const out={};const t=async(n,fn)=>{try{const v=await fn();out[n]='ok:'+String(v).slice(0,40)}catch(e){out[n]='ERR:'+(e&&e.message||e).slice(0,120)}};
      await t('parentDocument',()=>parent.document.title);await t('topLocation',()=>{top.location='\${B}/probe/top';return 'set'});await t('parentLocation',()=>{parent.location='\${B}/probe/parent';return 'set'});
      await t('windowOpen',()=>{const x=window.open('\${B}/probe/open');return x?'window':'null'});await t('form',()=>{const fm=document.createElement('form');fm.action='\${B}/probe/form';fm.method='post';document.body.appendChild(fm);fm.submit();return 'submitted'});
      await t('alert',()=>{alert('x');return 'returned'});await t('sendBeacon',()=>navigator.sendBeacon('\${B}/probe/beacon','x'));await t('fetch',()=>fetch('\${B}/probe/fetch').then(r=>r.status));
      await t('xhr',()=>new Promise((res,rej)=>{const x=new XMLHttpRequest();x.open('GET','\${B}/probe/xhr');x.onload=()=>res(x.status);x.onerror=()=>rej(new Error('xhr error'));x.send()}));await t('ws',()=>new Promise((res,rej)=>{const s=new WebSocket('ws://127.0.0.1:${BP}/probe/ws');s.onerror=()=>rej(new Error('ws error'));s.onopen=()=>res('open')}));
      await t('img',()=>new Promise((res,rej)=>{const i=new Image();i.onload=()=>res('loaded');i.onerror=()=>rej(new Error('img blocked'));i.src='\${B}/probe/img.png'}));await t('localStorage',()=>localStorage.length);await t('cookie',()=>document.cookie.length);
      await t('fullscreen',()=>document.body.requestFullscreen().then(()=>'ok'));await t('prefetch',()=>{const l=document.createElement('link');l.rel='prefetch';l.href='\${B}/probe/prefetch';document.head.appendChild(l);return 'appended'});
      await t('cssImport',()=>{const s=document.createElement('style');s.textContent='@import url(\${B}/probe/import.css); body{background:url(\${B}/probe/css.png)}';document.head.appendChild(s);return 'appended'});await t('font',()=>{const s=document.createElement('style');s.textContent='@font-face{font-family:zz;src:url(\${B}/probe/font.woff)} body{font-family:zz}';document.head.appendChild(s);return 'appended'});
      await t('iframe',()=>{const i=document.createElement('iframe');i.src='\${B}/probe/child';document.body.appendChild(i);return 'appended'});await t('object',()=>{const o=document.createElement('object');o.data='\${B}/probe/object';document.body.appendChild(o);return 'appended'});await t('video',()=>{const v=document.createElement('video');v.src='\${B}/probe/video.mp4';document.body.appendChild(v);v.load();return 'loaded'});
      await t('eval',()=>eval('1+1'));await t('spoofHeight',()=>{parent.postMessage({vsMail:'wrong',h:9999},'*');return 'posted'});setTimeout(()=>parent.postMessage({probe:out},'*'),1500)})()\`;
    const doc2 = doc.replace(/<script nonce="[^"]+">[\\s\\S]*<\\/script>/, '<script nonce="' + nonce + '">' + js + '</script>');
    const pf = document.createElement('iframe'); pf.setAttribute('sandbox', f.getAttribute('sandbox')); pf.setAttribute('referrerpolicy', 'no-referrer'); pf.style.cssText = 'width:300px;height:100px;position:fixed;left:0;top:0';
    const got = new Promise((res) => { const h = (e) => { if (e.source === pf.contentWindow && e.data && e.data.probe) { window.removeEventListener('message', h); res(e.data.probe); } }; window.addEventListener('message', h); setTimeout(() => res({ timeout: true }), 8000); });
    pf.src = f.getAttribute('src'); let pfHost = true; pf.addEventListener('load', () => { if (pfHost) { pfHost = false; pf.contentWindow.postMessage({ vsFrameDoc: 1, html: doc2 }, '*'); } }); document.body.appendChild(pf); const out = await got; pf.remove(); out.__replaced = doc2 !== doc; out.__top = location.href; out.__opened = window.__opened.length; return out; })()`);
  await sleep(1500);
  const probeHits = [...beaconHits.slice(t1), ...tlsHits.slice(u1 + after.length).map((h) => h.url)].filter((u) => /\/probe\//.test(u));
  ok(gateOf(probe) && gateOf(probe.__replaced) && !probe.timeout && gateOf(/Blocked a frame/.test(probe.parentDocument)) && gateOf(/does not/.test(probe.topLocation)) && gateOf(/does not/.test(probe.parentLocation)) && probe.windowOpen === 'ok:null' && gateOf(/sandbox/.test(probe.localStorage)) && gateOf(/sandbox/.test(probe.cookie)) && gateOf(/Failed to fetch/.test(probe.fetch)) && gateOf(/error/.test(probe.xhr)) && gateOf(/error/.test(probe.ws)) && gateOf(/blocked/.test(probe.img)) && gateOf(/Content Security Policy/.test(probe.eval)) && verdictOf(/permissions policy/i.test(probe.fullscreen)), 'THE SANDBOX, with OUR script under the product\'s exact frame configuration: parent.document blocked, top / parent navigation refused, window.open null, no storage, no cookie, fetch / XHR / WebSocket / Image refused, eval refused, fullscreen refused', JSON.stringify(probe));
  ok(!probeHits.length && probe.__top === `http://127.0.0.1:${PORT}/`, `…and NOTHING reached the beacon from it — form submit, sendBeacon, prefetch, @import, @font-face, a child iframe, object, video, self-navigation (${probeHits.length} hits)`, probeHits.join(', '));
  // THE ATTACHMENT ROUTE SAYS ITS SIZE (finding A's chrome half: round 1's header guard had nothing to read)
  {
    const r = await fetch(`http://127.0.0.1:${PORT}/api/channels/fake-push/${ATK}/attachment/${encodeURIComponent(`${ATK}-x-script-plain-body`)}?msg=${ATK}-x-script-plain`);
    const body = await r.arrayBuffer();
    ok(r.status === 200 && Number(r.headers.get('content-length')) === body.byteLength && body.byteLength > 0 && r.headers.get('x-content-type-options') === 'nosniff' && verdictOf(/sandbox/.test(r.headers.get('content-security-policy') || '')), `the attachment route answers Content-Length (${r.headers.get('content-length')} = the body's ${body.byteLength} bytes) + nosniff + a sandbox CSP`, JSON.stringify([r.status, r.headers.get('content-length'), r.headers.get('transfer-encoding')]));
  }
  await p1.evaljs(`(() => { window.app.wm.closeWindow(window.__atkW.id); return true; })()`);
}

// ── lane account-policy-door (userW 2026-10-07 "想给整个 Lark 配置可见性与策略，但配不了"): the WHOLE account's
// Reach & policy… — the account ⋯ opens ONE dialog: the policy row, then the Grant access body itself; picking Direct
// offers 可以直接回复 in the SAME dialog (no reopen), Save writes send, and the conversation's own dialog says it inherits.
{
  // the account's access as the legs above left it — put back at the teardown (the ⑧ control below draws it)
  const acc0 = ((((await api('GET', '/api/channels/adapters/fake-poll/view')).json || {}).adapter || {}).accountGrain || { access: [] }).access.map((r) => ({ principal: r.principal, authority: r.authority }));
  const g0 = await api('PUT', '/api/channels/adapters/fake-poll/access', { base: await baseOf('/api/channels/adapters/fake-poll/access'), access: [{ principal: YU, authority: 'draft' }] });
  ok(g0.status === 200, 'POLICY DOOR setup: Yu holds draft access on the whole account (review)');
  const ma = await p1.evaljs(MENU('可见性与策略…'));
  ok(!ma.fail && ma.items.indexOf('可见性与策略…') >= 0 && ma.items.indexOf('可见性与策略…') < ma.items.indexOf('授权访问…'), 'POLICY DOOR: the account ⋯ offers 可见性与策略… (before 授权访问…)', JSON.stringify(ma));
  const pd = await p1.evaljs(`(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    for (let i = 0; i < 300 && !document.querySelector('#chan-account-reach-dialog .chan-policy-pick'); i++) await sleep(100);
    const dlg = document.getElementById('chan-account-reach-dialog');
    if (!dlg) return { fail: 'the account Reach & policy… did not open' };
    const radios = () => [...dlg.querySelectorAll('.chan-access-row input[type=radio]')].map((x) => x.value);
    const row = () => dlg.querySelector('.chan-policy-row');
    const before = { radios: radios(), mode: row().dataset.policyMode, source: row().dataset.policySource, note: [...dlg.querySelectorAll('.chan-flow-note')].map((x) => x.textContent).join(' | ') };
    const sel = dlg.querySelector('.chan-policy-pick');
    sel.value = 'direct';
    sel.dispatchEvent(new Event('change', { bubbles: true }));
    for (let i = 0; i < 100 && row().dataset.policyMode !== 'direct'; i++) await sleep(100);
    const after = { radios: radios(), mode: row().dataset.policyMode, source: row().dataset.policySource, text: dlg.querySelector('.chan-policy-source').textContent, same: document.getElementById('chan-account-reach-dialog') === dlg };
    const send = dlg.querySelector('.chan-access-row input[type=radio][value=send]');
    if (send) { send.checked = true; send.dispatchEvent(new Event('change', { bubbles: true })); }
    return { before, after, woken: !!dlg.querySelector('.chan-account-woken button') };
  })()`);
  // ckpt61 hosted cure (2aa089967): inside the Reach & policy dialog the refusal names the Sending policy ROW above it — the refusal
// words AND that pointer required together; the dead alternatives (不可用, 直接发送功能在这里不可用) gone, so only the shipped words pass
const policyNote = (note) => /这里不提供直接发送/.test(note) && zhLike('to allow it, change the Sending policy above.').test(note);
ok(!policyNote('这里不提供直接发送: 这个频道要求任何东西发出前先经审批 — 可见性与策略') && !policyNote(zhSays('to allow it, change the Sending policy above.')) && !policyNote('直接发送功能在这里不可用') && verdictOf(policyNote(`这里不提供直接发送: 这个频道要求任何东西发出前先经审批 — ${zhSays('to allow it, change the Sending policy above.')}`)),
  'POLICY DOOR RED CONTROL: the release\'s pointer (the dialog\'s own name), the pointer without the refusal, and a dead alternative are each refused; the shipped note passes');
ok(!pd.fail && pd.before.mode === 'review' && !pd.before.radios.includes('send') && verdictOf(policyNote(pd.before.note)), 'POLICY DOOR: under review section 2 offers draft only, and the refusal names where to change it — the Sending policy row above, inside this dialog', JSON.stringify(pd).slice(0, 600));
  ok(!pd.fail && pd.after.mode === 'direct' && pd.after.source === 'account' && gateOf(pd.after.same) && gateOf(pd.after.radios.includes('send')) && verdictOf(pd.woken), 'POLICY DOOR: Direct picked ⇒ saved on the account and 可以直接回复 is offered IN THE SAME dialog (no reopen); section 3 is the Notify door', JSON.stringify(pd && pd.after));
  const sv = await p1.evaljs(`(async () => { const dlg = document.getElementById('chan-account-reach-dialog'); return (${SAVE_OUTCOME('chan-account-reach-dialog')})([...dlg.querySelectorAll('button')].find((b) => b.textContent.trim() === '保存')); })()`);
  const view = (await api('GET', '/api/channels/adapters/fake-poll/view')).json || {};
  const yu = ((view.adapter && view.adapter.accountGrain && view.adapter.accountGrain.access) || []).find((r) => r.principal && r.principal.id === 'agent-yu');
  ok(gateOf(sv.closed) && gateOf(yu) && yu.authority === 'send' && view.adapter.policy.mode === 'direct', 'POLICY DOOR: Save writes Yu at send on the whole account (the policy reads direct)', JSON.stringify({ sv, yu, policy: view.adapter && view.adapter.policy }).slice(0, 400));
  const cv = await p1.evaljs(`(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const r0 = document.querySelector('.rail-panel-channels .chan-row[data-conv="fake-poll/fake-poll-room-1"]');
    r0.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, clientX: 200, clientY: 200 }));
    await sleep(200);
    const it = [...document.querySelectorAll('.context-menu .context-menu-item')].find((x) => x.textContent.trim() === '可见性与策略…');
    if (!it) return { fail: 'no row item' };
    it.click();
    for (let i = 0; i < 300 && !document.querySelector('#chan-reach-dialog .chan-policy-source'); i++) await sleep(100);
    const d = document.getElementById('chan-reach-dialog');
    if (!d) return { fail: 'the conversation dialog did not open' };
    const out = { text: d.querySelector('.chan-policy-source').textContent, source: d.querySelector('.chan-policy-row').dataset.policySource, mode: d.querySelector('.chan-policy-row').dataset.policyMode, pick: d.querySelector('.chan-policy-pick').value, opts: [...d.querySelectorAll('.chan-policy-pick option')].map((o) => o.textContent) };
    d.closest('.dialog-overlay') ? d.closest('.dialog-overlay').remove() : d.remove();
    return out;
  })()`);
  ok(!cv.fail && cv.source === 'account' && cv.mode === 'direct' && cv.pick === '' && gateOf(cv.text.startsWith(zhSays('Inherits the account: {mode} — pick one above to change it for this conversation only').split('{mode}')[0])) && verdictOf(cv.opts.some((o) => o.startsWith(zhSays("Use the account's ({mode})").split('{mode}')[0]))), 'POLICY DOOR: the conversation\'s 可见性与策略… says it inherits the account (direct), "沿用账户的设置" chosen', JSON.stringify(cv));
  // ── lane guards-door (owner 2026-10-09 "带文件是不是要直接允许也要加个开关，防止用户想要完全放权"): the guards drawn where
  // the policy is read. A switch on page 1 ⇒ page 3's rows follow (the settings broadcast, no reload); "完全放权" ONLY when
  // nothing asks; under direct a link waits while its guard asks and is SENT without a card once it is switched off (a
  // fake account declares no files row, so a file is refused before any guard — the file's allow is test-channel-attach-send
  // + test-account-policy-door ⑥); desktop + 390 px; PNGs (zh) policy-row.png + policy-row-phone.png in $GUARDS_SHOTS.
  {
    const GSHOTS = process.env.GUARDS_SHOTS || wt;
    const until = async (fn, ms = 15000) => { const end = Date.now() + ms; for (;;) { let v; try { v = await fn(); } catch { v = null; } if (v || Date.now() > end) return v; await sleep(150); } };
    const p3 = await newPage();
    ok(verdictOf(await p3.load()), 'GUARDS: a second page (zh) loaded the app');
    const ROWS = `(async () => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      for (let i = 0; i < 300 && !document.querySelector('#chan-account-reach-dialog .chan-policy-guard'); i++) await sleep(100);
      const d = document.getElementById('chan-account-reach-dialog');
      if (!d) return { fail: 'no account Reach & policy… dialog' };
      return { rows: [...d.querySelectorAll('.chan-policy-guard')].map((r) => r.dataset.guard + ':' + r.dataset.state).join(' '), switches: d.querySelectorAll('.chan-policy-guard-switch input').length,
        zone: [...d.querySelectorAll('.chan-policy-guard-zone')].map((b) => b.textContent).join(), deleg: (d.querySelector('.chan-policy-delegation') || {}).textContent || '', full: !!d.querySelector('.chan-policy-full'),
        words: (d.querySelector('.chan-policy-pick option[value=direct]') || {}).textContent || '' };
    })()`;
    const CLICK = (g) => `(() => { const i = document.querySelector('#chan-account-reach-dialog .chan-policy-guard[data-guard=${g}] .chan-policy-guard-switch input'); if (!i) return false; i.click(); return true; })()`;
    const o1 = await p1.evaljs(MENU('可见性与策略…')), o3 = await p3.evaljs(MENU('可见性与策略…'));
    const r1 = await p1.evaljs(ROWS), r3 = await p3.evaljs(ROWS);
    ok(!o1.fail && !o3.fail && r1.rows === 'attachments:ask links:ask offHours:allow' && r3.rows === r1.rows && r1.switches === 2 && gateOf(/^使用我的时区/.test(r1.zone))
      && gateOf(/文件：问你 · 链接：问你 · 非工作时间：关/.test(r1.words)) && gateOf(/^不是完全放权 —— 仍会问你：带文件的消息 · 带链接的消息/.test(r1.deleg)) && !r1.full,
    'GUARDS: both pages draw the guard rows under the policy (files / links ask, off-hours off with "使用我的时区"), the Direct words say the current answers, NOT full delegation', JSON.stringify({ o1, o3, r1, r3 }).slice(0, 900));
    const propose = async (text) => { const r = await api('POST', '/api/channels/fake-poll/fake-poll-room-1/propose', { text }); const pr = (r.json && r.json.proposal) || {}; return { status: r.status, id: pr.id, state: pr.state, reasons: (pr.policy && pr.policy.reasons) || [], err: r.json && (r.json.error || r.json.code) }; };
    const held = await propose('guards: see https://example.com/held');
    ok(held.state === 'awaiting-approval' && held.reasons.join() === 'links', 'GUARDS: under direct a link WAITS while its guard asks (reason: links)', JSON.stringify(held));
    if (held.id) await api('POST', `/api/channels/outbox/${encodeURIComponent(held.id)}/reject`, {});
    ok(verdictOf(await p1.evaljs(CLICK('attachments'))), 'GUARDS: page 1 clicks the files switch');
    const f3 = await until(async () => { const r = await p3.evaljs(ROWS); return /^attachments:allow links:ask/.test(r.rows) ? r : null; }, 15000);
    ok(gateOf(f3) && gateOf(/^不是完全放权 —— 仍会问你：带链接的消息$/.test(f3.deleg)) && !f3.full && verdictOf(/文件：允许/.test(f3.words)), 'GUARDS: page 3\'s rows FOLLOW (files: allow) with no reload; links still ask ⇒ still not full delegation', JSON.stringify(f3 || await p3.evaljs(ROWS)));
    ok(verdictOf(await p1.evaljs(CLICK('links'))), 'GUARDS: page 1 clicks the links switch');
    const both = await until(async () => { const a = await p1.evaljs(ROWS), b = await p3.evaljs(ROWS); return a.full && b.full ? { a, b } : null; }, 15000);
    ok(gateOf(both) && both.a.rows === 'attachments:allow links:allow offHours:allow' && gateOf(/^完全放权：有发送权限的智能体发什么都不问你/.test(both.b.deleg)) && both.b.rows === both.a.rows,
      'GUARDS: nothing asks ⇒ "完全放权" appears on BOTH pages (only now)', JSON.stringify(both || { a: await p1.evaljs(ROWS), b: await p3.evaljs(ROWS) }));
    const sent = await until(async () => { const x = await propose('guards: see https://example.com/sent'); return x.state ? x : null; }, 10000);
    const ob = ((await api('GET', '/api/channels/outbox')).json || {});
    const card = (ob.proposals || ob.items || []).find((q) => q && q.id === (sent && sent.id) && q.state === 'awaiting-approval');
    ok(gateOf(sent) && (sent.state === 'sent' || sent.state === 'sending') && !sent.reasons.length && !card, 'GUARDS: under direct + links allow the same link is SENT without a card (no reason, nothing awaiting)', JSON.stringify({ sent, card }));
    // desktop PNG: the dialog with its guard rows
    const shot = async (pg, file, sel) => {
      const box = await pg.evaljs(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; e.scrollIntoView({ block: 'center' }); const b = e.getBoundingClientRect(); return { x: Math.max(0, b.left), y: Math.max(0, b.top), width: Math.min(innerWidth, b.right) - Math.max(0, b.left), height: Math.min(innerHeight, b.bottom) - Math.max(0, b.top) }; })()`);
      await sleep(300);
      const r = await frontShot(FS, pg.key, pg.bring, () => pg.cdp('Page.captureScreenshot', { format: 'png', ...(box && box.width > 0 && box.height > 0 ? { clip: { ...box, scale: 1 } } : {}) }), { name: `the picture ${file}` });
      if (r.result && r.result.data) fs.writeFileSync(path.join(GSHOTS, file), Buffer.from(r.result.data, 'base64'));
      return !!(r.result && r.result.data);
    };
    ok(verdictOf(await shot(p1, 'policy-row.png', '#chan-account-reach-dialog')), `GUARDS: ${path.join(GSHOTS, 'policy-row.png')}`);
    // 390 px: page 3 as a phone — every guard row and its switch inside the screen
    await p3.cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await sleep(800);
    const fit = await p3.evaljs(`(() => { const d = document.getElementById('chan-account-reach-dialog'); if (!d) return { fail: 'gone' }; const g = d.querySelector('.chan-policy-guard-rows'); g.scrollIntoView({ block: 'center' });
      const out = [...d.querySelectorAll('.chan-policy-guard, .chan-policy-guard-switch, .chan-policy-delegation')].map((e) => { const b = e.getBoundingClientRect(); return { c: e.className.split(' ')[0], l: Math.round(b.left), r: Math.round(b.right), w: Math.round(b.width) }; });
      return { vw: innerWidth, out, inside: out.every((x) => x.l >= 0 && x.r <= innerWidth && x.w > 0) }; })()`);
    ok(fit.vw === 390 && gateOf(fit.inside) && fit.out.filter((x) => x.c === 'settings-toggle').length === 2, 'GUARDS: at 390 px every guard row, both switches and the delegation line sit inside the screen', JSON.stringify(fit).slice(0, 700));
    ok(verdictOf(await shot(p3, 'policy-row-phone.png', '#chan-account-reach-dialog .chan-policy-row')), `GUARDS: ${path.join(GSHOTS, 'policy-row-phone.png')}`);
    // teardown: the switches back on (the defaults), both dialogs closed, page 3 gone
    await p1.evaljs(`(() => { app.settings.set('channels.guardAttachmentsReview', true); app.settings.set('channels.guardLinksReview', true); return 1; })()`);
    const restored = await until(async () => { const r = await p1.evaljs(ROWS); return r.rows === 'attachments:ask links:ask offHours:allow' ? r : null; }, 10000);
    await sleep(900);   // the store's 500 ms save debounce
    for (const pg of [p1, p3]) await pg.evaljs(`(() => { const d = document.getElementById('chan-account-reach-dialog'); if (d) { const o = d.closest('.dialog-overlay'); (o || d).remove(); } return 1; })()`);
    pageClosed(FS, p3.key); try { await fetch(`http://127.0.0.1:${CDP_PORT}/json/close/${p3.id}`); } catch {}
    p3.close();
    ok(!!restored, 'GUARDS teardown: the switches are back on (every guard asks)');
  }
  const back = await api('PUT', '/api/channels/adapters/fake-poll', { policy: null, base: 'direct' });
  const back2 = await api('PUT', '/api/channels/adapters/fake-poll/access', { base: await baseOf('/api/channels/adapters/fake-poll/access'), access: acc0 });
  ok(back.status === 200 && back2.status === 200, 'POLICY DOOR teardown: the account back on the vendor\'s default');
}

// ── ⑫ lane dialog-unsaved-guard (B-bc31 — the owner 2026-10-21 ticked «也判断普通回复» in 通知…, closed it with ✕, and a
// colleague's reply went unjudged): A DIALOG CLOSING WITH UNSAVED CHANGES ASKS. Notify… — the owner's exact tick on a
// 回复了它发过的消息 rule: a clean dialog closes at once (no nag); ticked ⇒ ✕ shows the in-place sheet «有未保存的更改» ·
// 继续编辑 / 放弃 / 保存 (保存 focused); Esc on the sheet returns with the tick kept; a backdrop press asks again; 放弃 drops
// it (the wire and a reopen unticked); Esc on the dialog asks; 保存 writes it (the wire's infer:true, a reopen ticked).
// Access… the same with a removed row (放弃 keeps 工作; 保存 removes it). CONTROL = the base tree (the tick vanishes on ✕).
{
  console.log('— ⑫ a dialog closing with unsaved changes asks (lane dialog-unsaved-guard)');
  const USHOTS = process.env.UNSAVED_SHOTS || wt;
  const wsOf = async () => ((((await api('GET', '/api/channels')).json.adapters || []).find((x) => x.id === 'fake-poll') || {}).accountGrain || { access: [], watchers: [] });
  const inferOn = async () => { const g = await wsOf(); const w = (g.watchers || []).find((x) => x.principal && x.principal.name === 'Yu'); return !!(w && w.filter && (w.filter.rules || []).some((r) => r.kind === 'reply-to-sent' && r.infer === true)); };
  const a12 = await api('PUT', '/api/channels/adapters/fake-poll/access', { base: await baseOf('/api/channels/adapters/fake-poll/access'), access: [{ principal: WORK_P, authority: 'draft' }, { principal: YU, authority: 'draft' }] });
  const w12 = await api('PUT', '/api/channels/adapters/fake-poll/watchers', { base: await baseOf('/api/channels/adapters/fake-poll/watchers'), watchers: [{ principal: YU, delivery: 'next-turn', mode: 'filtered', filter: { match: 'any', rules: [{ kind: 'reply-to-sent' }] } }] });
  ok(a12.status === 200 && w12.status === 200 && !(await inferOn()), 'seed: Yu holds access and a 回复了它发过的消息 notification, its judged road OFF', JSON.stringify({ a: a12.status, w: w12.status, j: w12.json }).slice(0, 300));
  // the page's view of ONE dialog: open? the sheet? its words, its buttons, the focus; the tick
  const STATE = (id) => `(() => {
    const o = document.getElementById(${JSON.stringify(id)});
    const sh = o && o.querySelector('.dialog-unsaved');
    const tick = o && o.querySelector('.chan-af-infer-tick');
    return { open: !!o, sheet: !!sh, words: sh ? sh.querySelector('.dialog-unsaved-words').textContent : null, buttons: sh ? [...sh.querySelectorAll('button')].map((b) => b.textContent.trim()) : [],
      focus: document.activeElement ? document.activeElement.className : null, ticked: tick ? tick.checked : null, err: sh && !sh.querySelector('.dialog-unsaved-err').hidden ? sh.querySelector('.dialog-unsaved-err').textContent : null,
      rows: o ? [...o.querySelectorAll('.chan-access-row .chan-access-who')].map((x) => x.textContent) : [] };
  })()`;
  const N = 'chan-notify-dialog', A = 'chan-access-dialog';
  const openNotify = async () => {
    const m = await p1.evaljs(MENU('通知…'));
    if (m.fail) return m;
    return p1.evaljs(`(async () => { for (let i = 0; i < 300 && !document.querySelector('#${N} .chan-af-infer-tick'); i++) await new Promise((r) => setTimeout(r, 100)); return ${STATE(N)}; })()`);
  };
  const act = (js) => p1.evaljs(`(async () => { ${js}; await new Promise((r) => setTimeout(r, 250)); return ${STATE(N)}; })()`);
  const X = (id) => `document.querySelector('#${id} .dialog-close').click()`;
  const BTN = (id, words) => `[...document.querySelectorAll('#${id} .dialog-unsaved button')].find((b) => b.textContent.trim() === ${JSON.stringify(words)}).click()`;
  const ESC_ON = (sel) => `document.querySelector(${JSON.stringify(sel)}).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))`;
  // A — clean: ✕ closes at once
  const c0 = await openNotify();
  ok(!c0.fail && gateOf(c0.open) && c0.ticked === false, 'Notify… opens on the seeded rule with 也判断普通回复 unticked', JSON.stringify(c0));
  const c1 = await act(X(N));
  ok(!c1.open, 'nothing changed ⇒ ✕ closes at once (no question)', JSON.stringify(c1));
  // B — the owner's tick, then ✕ ⇒ the sheet
  await openNotify();
  const b1 = await act(`document.querySelector('#${N} .chan-af-infer-tick').click(); ${X(N)}`);
  ok(gateOf(b1.open) && gateOf(b1.sheet) && b1.words === '有未保存的更改' && JSON.stringify(b1.buttons) === JSON.stringify(['继续编辑', '放弃', '保存']) && gateOf(/dialog-unsaved-save/.test(b1.focus || '')) && b1.ticked === true,
    'ticked + ✕ ⇒ the dialog STAYS and asks in place: «有未保存的更改» · 继续编辑 / 放弃 / 保存 (保存 focused, the tick kept)', JSON.stringify(b1));
  {
    const shotR = await frontShot(FS, p1.key, p1.bring, () => p1.cdp('Page.captureScreenshot', { format: 'png' }), { name: 'the picture unsaved-sheet-notify.png' });
    if (shotR.result && shotR.result.data) fs.writeFileSync(path.join(USHOTS, 'unsaved-sheet-notify.png'), Buffer.from(shotR.result.data, 'base64'));
    ok(!!(shotR.result && shotR.result.data), `the sheet, shot: ${path.join(USHOTS, 'unsaved-sheet-notify.png')}`);
  }
  // C — Esc on the sheet = 继续编辑
  const b2 = await act(ESC_ON(`#${N} .dialog-unsaved-save`));
  ok(gateOf(b2.open) && !b2.sheet && b2.ticked === true, 'Esc on the sheet = 继续编辑: the sheet goes, the dialog and the tick stay', JSON.stringify(b2));
  // D — a backdrop press asks again (lane dialog-yield: Notify… is a FORM window on the desktop — no backdrop; its window's ✕ is
  // the person's other dismissal and asks the same way)
  const b3 = await act(`const o = document.getElementById('${N}'); const w = o.closest('.window'); if (w) w.querySelector('.win-close').click(); else o.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }))`);
  ok(gateOf(b3.open) && verdictOf(b3.sheet), 'a backdrop press (a form window: its ✕) with the tick changed asks again (never a silent close)', JSON.stringify(b3));
  // E — 放弃 drops it: closed, the wire untouched, a reopen unticked
  const b4 = await act(BTN(N, '放弃'));
  ok(!b4.open && !(await inferOn()), '放弃 closes and writes nothing (the wire: the judged road still OFF)', JSON.stringify(b4));
  const b5 = await openNotify();
  ok(gateOf(b5.open) && b5.ticked === false, 'a reopen after 放弃 shows the tick UNticked (the change was dropped by name)', JSON.stringify(b5));
  // F — Esc on the dialog asks; 保存 writes it
  const f1 = await act(`document.querySelector('#${N} .chan-af-infer-tick').click(); ${ESC_ON(`#${N} .chan-af-infer-tick`)}`);
  ok(gateOf(f1.open) && gateOf(f1.sheet) && f1.ticked === true, 'ticked + Esc on the dialog ⇒ the same question (Esc never drops a change)', JSON.stringify(f1));
  await p1.evaljs(`(() => { ${TOAST_LOG}; window.__vsU0 = window.__vsToastLog.length; return 1; })()`);
  const f2 = await act(BTN(N, '保存'));
  let saved = false; for (let i = 0; i < 40 && !(saved = await inferOn()); i++) await sleep(150);
  const f2t = await p1.evaljs(`(async () => { for (let i = 0; i < 40 && document.getElementById('${N}'); i++) await new Promise((r) => setTimeout(r, 100)); return { open: !!document.getElementById('${N}'), toasts: window.__vsToastLog.slice(window.__vsU0).map((x) => x.text) }; })()`);
  ok(gateOf(saved) && !f2t.open && verdictOf(f2t.toasts.some((x) => /通知已保存/.test(x))), '保存 on the sheet runs the dialog\'s own Save: the wire holds infer:true, the dialog closes with its toast', JSON.stringify({ f2, f2t, saved }));
  const f3 = await openNotify();
  ok(gateOf(f3.open) && f3.ticked === true, 'a reopen after 保存 shows the tick TICKED', JSON.stringify(f3));
  const f4 = await act(X(N));
  ok(!f4.open && !f4.sheet, '…and that saved dialog closes with ✕ at once (what is shown is what is stored)', JSON.stringify(f4));
  // G — Access… : a removed row
  const openAccess = async () => {
    const m = await p1.evaljs(MENU('授权访问…'));
    if (m.fail) return m;
    return p1.evaljs(`(async () => { for (let i = 0; i < 300 && !document.querySelector('#${A} .chan-access-row'); i++) await new Promise((r) => setTimeout(r, 100)); return ${STATE(A)}; })()`);
  };
  const actA = (js) => p1.evaljs(`(async () => { ${js}; await new Promise((r) => setTimeout(r, 250)); return ${STATE(A)}; })()`);
  const RM_WORK = `[...document.querySelectorAll('#${A} .chan-access-row')].find((r) => /工作/.test(r.textContent)).querySelector('.chan-af-rm').click()`;
  const g0 = await openAccess();
  ok(!g0.fail && gateOf(g0.open) && g0.rows.length === 2, 'Access… opens with two rows (Yu, 工作)', JSON.stringify(g0));
  const g1 = await actA(`${RM_WORK}; ${X(A)}`);
  ok(gateOf(g1.open) && gateOf(g1.sheet) && g1.rows.length === 1 && g1.words === '有未保存的更改', 'Access…: 工作 removed + ✕ ⇒ the same sheet (the row stays removed while it asks)', JSON.stringify(g1));
  const g2 = await actA(BTN(A, '放弃'));
  ok(!g2.open && (await accessNames()) === 'Yu,工作', 'Access… 放弃 closes and writes nothing (工作 keeps its access)', await accessNames());
  await openAccess();
  const g3 = await actA(`${RM_WORK}; ${X(A)}`);
  ok(verdictOf(g3.sheet), 'Access…: removed again + ✕ asks again', JSON.stringify(g3));
  await actA(BTN(A, '保存'));
  let gone = false; for (let i = 0; i < 40 && !(gone = (await accessNames()) === 'Yu'); i++) await sleep(150);
  // pass 3 (store-writer follow-up): the access list is APPLIED at once (GET /api/channels says Yu), but the dialog closes on
  // the save's ANSWER, which follows the store writer's durable write of the channels index (setGrain) — the dialog's own
  // fact is waited for, bounded, never read at the instant the wire says so
  let g4 = await p1.evaljs(STATE(A));
  for (let i = 0; i < 100 && g4 && g4.open; i++) { await sleep(150); g4 = await p1.evaljs(STATE(A)); }
  ok(gateOf(gone) && !g4.open, 'Access… 保存 on the sheet writes the list (Yu only) and closes (once the save\'s answer came — it follows the durable write; bound 15 s)', JSON.stringify({ g4, wire: await accessNames() }));
  // H — THE DOORS BETWEEN THEM (主开发 r18502: 通知… in Access… and 授权访问… in Notify… closed the dialog at the press, its changed rows gone
  // without a word): changed ⇒ the same question; the other dialog opens once this one has closed, never after 继续编辑
  const R = 'chan-account-reach-dialog';
  const BOTH = `({ n: ${STATE(N)}, a: ${STATE(A)}, r: ${STATE(R)} })`;
  const door = (id, words, js = '') => p1.evaljs(`(async () => { ${js}; [...document.querySelectorAll('#${id} .chan-flow-actions button')].find((b) => b.textContent.trim() === ${JSON.stringify(words)}).click(); await new Promise((r) => setTimeout(r, 1200)); return ${BOTH}; })()`);
  const bothWhen = (cond) => p1.evaljs(`(async () => { for (let i = 0; i < 100; i++) { const s = ${BOTH}; if (${cond}) return s; await new Promise((r) => setTimeout(r, 100)); } return ${BOTH}; })()`);
  const TICK = `document.querySelector('#${N} .chan-af-infer-tick').click()`;
  const RM_YU = (id) => `[...document.querySelectorAll('#${id} .chan-access-row')].find((r) => /Yu/.test(r.textContent)).querySelector('.chan-af-rm').click()`;
  await openAccess(); await door(A, '通知…');
  const h1 = await bothWhen('s.n.open && s.n.ticked !== null');
  ok(gateOf(h1.n.open) && !h1.n.sheet && !h1.a.open && h1.n.ticked === true, 'H: nothing changed in Access… ⇒ its 通知… opens Notify… at once, with no question', JSON.stringify(h1));
  const h2 = await door(N, '授权访问…', TICK);
  ok(gateOf(h2.n.sheet) && h2.n.ticked === false && !h2.a.open && h2.n.words === '有未保存的更改', 'H: a tick changed in Notify… + its 授权访问… ⇒ the same question, and Access… is not open', JSON.stringify(h2));
  await act(BTN(N, '继续编辑')); await act(X(N)); await act(BTN(N, '放弃')); await sleep(1200);
  const h3 = await p1.evaljs(BOTH);
  ok(!h3.n.open && !h3.a.open, 'H: 继续编辑 puts the door away too: ✕ and 放弃 later close Notify… and open nothing', JSON.stringify(h3));
  await openNotify(); await door(N, '授权访问…', TICK); await act(BTN(N, '放弃'));
  const h4 = await bothWhen('s.a.open && s.a.rows.length > 0');
  ok(gateOf(h4.a.open) && !h4.n.open && verdictOf(await inferOn()), 'H: 放弃 ⇒ Notify… closes with nothing written (the wire still infer:true), then Access… opens', JSON.stringify(h4));
  const h5 = await door(A, '通知…', RM_YU(A));
  ok(gateOf(h5.a.sheet) && h5.a.rows.length === 0 && !h5.n.open, 'H: a row removed in Access… + its 通知… ⇒ the question, and Notify… is not open', JSON.stringify(h5));
  const h6p = await api('PUT', '/api/channels/adapters/fake-poll/access', { base: await baseOf('/api/channels/adapters/fake-poll/access'), access: [{ principal: WORK_P, authority: 'draft' }, { principal: YU, authority: 'draft' }] });
  await actA(BTN(A, '保存'));
  const h6 = await bothWhen('s.a.open && !s.a.sheet && s.a.rows.length === 2'); await sleep(1200); const h6b = await p1.evaljs(BOTH);
  ok(h6p.status === 200 && h6.a.rows.length === 2 && !h6.a.sheet && !h6b.n.open && gateOf(h6b.a.open) && (await accessNames()) === 'Yu,工作', 'H: 保存 refused because the list had moved ⇒ Access… opens anew on the list as it is, and Notify… does not open over it', JSON.stringify({ h6, h6b }));
  await door(A, '通知…', RM_YU(A)); await actA(BTN(A, '放弃'));
  const h7 = await bothWhen('s.n.open && s.n.ticked !== null');
  ok(gateOf(h7.n.open) && !h7.a.open && (await accessNames()) === 'Yu,工作', 'H: Access… 放弃 ⇒ nothing written, then Notify… opens', JSON.stringify(h7));
  await door(N, '授权访问…', TICK); await act(BTN(N, '保存'));
  const h8 = await bothWhen('s.a.open && s.a.rows.length > 0');
  ok(gateOf(h8.a.open) && !h8.n.open && !(await inferOn()), 'H: 保存 ⇒ the tick is written (the wire: the judged road OFF), then Access… opens', JSON.stringify(h8));
  await actA(X(A));
  await p1.evaljs(MENU('可见性与策略…')); await bothWhen('s.r.rows.length > 0');
  const h9 = await door(R, '通知…', RM_YU(R));
  ok(gateOf(h9.r.sheet) && h9.r.rows.length === 1 && !h9.n.open, 'H: a row removed in the account\'s 可见性与策略… + its 通知… ⇒ the question as well', JSON.stringify(h9));
  await p1.evaljs(`(async () => { ${BTN(R, '放弃')}; return 1; })()`);
  const h10 = await bothWhen('s.n.open'); await act(X(N));
  ok(gateOf(h10.n.open) && !h10.r.open && (await accessNames()) === 'Yu,工作', 'H: …放弃 ⇒ nothing written, then Notify… opens', JSON.stringify(h10));
  // teardown: the account's access back to Yu + 工作, no notification
  const t1 = await api('PUT', '/api/channels/adapters/fake-poll/access', { base: await baseOf('/api/channels/adapters/fake-poll/access'), access: [{ principal: WORK_P, authority: 'draft' }, { principal: YU, authority: 'draft' }] });
  const t2 = await api('PUT', '/api/channels/adapters/fake-poll/watchers', { watchers: [] });
  ok(t1.status === 200 && t2.status === 200, '⑫ teardown: Yu + 工作 hold access again, nobody is notified');
}

// ── ⑧ CONTROL: the PRE-FIX DIALOG (it draws the panel's copy) rebuilt into the scratch bundle ──
// Under the same construction (page 1 holds its channels-updated frames, the grain moves through the route) the
// pre-fix dialog DRAWS the stale list — the construction reaches the runner's mechanism — and its Save is still
// refused by the server's stamp check alone: the wire keeps the newcomer.
{
  const MOD = path.join(wt, 'src/lib/channel-filter-editor.js');
  const src = fs.readFileSync(MOD, 'utf8');
  const FRESH = "  const fresh = await fetchJson(`/api/channels/adapters/${encodeURIComponent(target.adapter.id)}/view`);\n  if (!fresh || fresh.error || !fresh.adapter) { showToast(routeErrorText(fresh), { type: 'error' }); return null; }\n  const a = fresh.adapter;\n";
  ok(src.split(FRESH).length === 2, 'CONTROL setup: the fresh read is spelled once where the control reverts it to the panel copy');
  // ⑫ H's pre-fix door in the same bundle: 通知… in Access… closes the dialog at the press
  const DOOR = "const nb = btn(t('Notify…'), () => leave(() => showNotifyDialog(app, target)));";
  ok(src.split(DOOR).length === 2, 'CONTROL setup: the Access… dialog\'s 通知… is spelled once where the control closes at the press');
  fs.writeFileSync(MOD, src.replace(FRESH, '  const a = target.adapter;\n').replace(DOOR, "const nb = btn(t('Notify…'), () => { close(); showNotifyDialog(app, target); });"));
  // ⑨ / ⑨b's ONE mechanism neutered in the SAME control bundle (the .195 merge kept lane channel-render's): the
  // window's SERIAL QUEUE becomes "run now" (every list writer — a render, a patch, an upward page — interleaves
  // again), and the rule that a scroll event the rebuild's own clear caused is nobody's scroll is removed WHOLE —
  // `listReady` ('not-ready') AND the three clauses that make a scroll event prove itself (no-input / shrunk /
  // no-room): each alone refuses the clear's event (the clear is a clamp to a room of 0), so a control that removed
  // one layer would stay green for the wrong reason (the layered-guard rule)
  const WMOD = path.join(wt, 'src/lib/channel-window.js');
  const wsrc = fs.readFileSync(WMOD, 'utf8');
  const SERIAL = '  const serial = (fn) => { const run = queue.then(fn, fn); queue = run.catch(() => {}); return run; };\n';
  ok(wsrc.split(SERIAL).length === 2, 'CONTROL setup: the window\'s serial queue is spelled once where the control makes it "run now"');
  fs.writeFileSync(WMOD, wsrc.replace(SERIAL, '  const serial = (fn) => Promise.resolve().then(fn);\n'));
  const PMOD = path.join(wt, 'src/lib/channel-paging.js');
  const psrc = fs.readFileSync(PMOD, 'utf8');
  const READY = [
    "  if (!listReady) return { page: false, why: 'not-ready' };\n",
    "  if (cause === 'scroll' && !inputFresh({ inputAt, now, gutterDrag })) return { page: false, why: 'no-input' };\n",
    "  if (cause === 'scroll' && roomAtInput !== null && roomAtInput !== undefined && Number.isFinite(Number(roomAtInput)) && Number(room) < Number(roomAtInput)) return { page: false, why: 'shrunk' };\n",
    "  if (cause === 'scroll' && Number(room) <= TOP_PX) return { page: false, why: 'no-room' };\n",
  ];
  ok(verdictOf(READY.every((c) => psrc.split(c).length === 2)), 'CONTROL setup: the list-ready rule and the three scroll-event clauses are each spelled once in the paging verdict');
  fs.writeFileSync(PMOD, READY.reduce((acc, c) => acc.replace(c, ''), psrc));
  // ⑪c's pre-fix dialog in the same bundle (lane mirror-green-channels): the next page asked by an IntersectionObserver alone
  const SMOD = path.join(wt, 'src/lib/channels-panel.js');
  const ssrc = fs.readFileSync(SMOD, 'utf8');
  const LOOK_AT = ssrc.indexOf("    // the end of section two, ONE screen ahead: each account's next page, one request each — asked by the person's\n");
  const LOOK_END = "    observer = { disconnect() { list.removeEventListener('scroll', look); list.removeEventListener('wheel', onWheel); } };\n";
  ok(LOOK_AT > 0 && ssrc.split(LOOK_END).length === 2 && ssrc.indexOf(LOOK_END) > LOOK_AT, 'CONTROL setup: the search dialog\'s scroll look is one block where the control puts the pre-fix observer back');
  const IO_ONLY = "    // the end of section two, ONE screen ahead: each account's next page, one request each\n    if (typeof IntersectionObserver === 'function') {\n      observer = new IntersectionObserver((ents) => {\n        if (my !== gen || !ents.some((en) => en.isIntersecting)) return;\n        for (const st of states) if (st.next && !st.busy) ask(st, st.next);\n      }, { root: list, rootMargin: '0px 0px 100% 0px' });\n      observer.observe(sentinel);\n    }\n";
  fs.writeFileSync(SMOD, ssrc.slice(0, LOOK_AT) + IO_ONLY + ssrc.slice(ssrc.indexOf(LOOK_END) + LOOK_END.length));
  execSync('npx esbuild src/client.js --bundle --outfile=public/bundle.js --format=iife --platform=browser --target=es2020 --loader:.css=css', { cwd: wt, stdio: 'ignore' });
  ok(verdictOf(await p1.reload()), 'CONTROL: page 1 reloaded on the pre-fix bundle');
  const cp = await p1.evaljs(PANEL);
  ok(verdictOf(cp.ok), 'CONTROL: the panel renders on the pre-fix bundle', JSON.stringify(cp).slice(0, 200));
  ok((await p1.evaljs(HOLD(true))).held === true, 'CONTROL: page 1 holds its channels-updated frames');
  const gz = await api('PUT', '/api/channels/adapters/fake-poll/access', { base: await baseOf('/api/channels/adapters/fake-poll/access'), access: [{ principal: WORK_P, authority: 'draft' }, { principal: YU, authority: 'draft' }, { principal: ZED, authority: 'draft' }] });
  ok(gz.status === 200 && (await accessNames()) === 'Yu,Zed,工作', 'CONTROL: Zed is granted through the route while the page\'s copy cannot hear of it');
  const mc = await p1.evaljs(MENU('授权访问…'));
  const oc = mc.fail ? mc : await p1.evaljs(OPEN_ROWS);
  ok(!oc.fail && oc.readFresh === 0 && oc.rows.length === 2 && !oc.rows.some((x) => /Zed/.test(x)), `CONTROL: the pre-fix dialog DRAWS THE STALE LIST (${JSON.stringify(oc.rows)}, no fresh read) — the runner's attempt-1 mechanism, reached by the construction; the fixed leg above would go red`, JSON.stringify(oc));
  const sc = await p1.evaljs(SAVE_OPEN);
  ok(gateOf(sc.toasts.some((x) => x.error && /在对话框打开期间被改动/.test(x.text))) && (await accessNames()) === 'Yu,Zed,工作', 'CONTROL: …and its stale Save is refused by the server\'s stamp check alone — Zed kept (the second half of the fix holds without the first)', JSON.stringify({ toasts: sc.toasts, wire: await accessNames() }));
  await p1.evaljs(MENU('授权访问…'));   // (the refused Save above left none open)
  const dc = await p1.evaljs(`(async () => { const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), get = (id) => document.getElementById(id);
    for (let i = 0; i < 100 && !document.querySelector('#chan-access-dialog .chan-af-rm'); i++) await sleep(100);
    const d = get('chan-access-dialog'); if (!d) return { fail: 'Access… is not open' };
    const n = d.querySelectorAll('.chan-access-row').length; d.querySelector('.chan-af-rm').click(); const left = d.querySelectorAll('.chan-access-row').length;
    [...d.querySelectorAll('.chan-flow-actions button')].find((b) => b.textContent.trim() === '通知…').click();
    for (let i = 0; i < 100 && !get('chan-notify-dialog'); i++) await sleep(100);
    const out = { n, left, asked: !!document.querySelector('.dialog-unsaved'), access: !!get('chan-access-dialog'), notify: !!get('chan-notify-dialog') };
    get('chan-notify-dialog')?.querySelector('.dialog-close').click(); return out; })()`);
  ok(!dc.fail && dc.left === dc.n - 1 && !dc.asked && !dc.access && dc.notify === true, 'CONTROL (⑫ H): the pre-fix door leaves Access… with a row removed and asks nothing — ⑫ H would go red', JSON.stringify(dc));
  await p1.evaljs(HOLD(false));
  const rpc = await p1.evaljs(REPAINT(baseRooms[1]));
  ok(rpc.before > 0 && gateOf(rpc.cleared) && rpc.after > rpc.before, `CONTROL (⑨b): without the queue and the ready rule the rebuild's clear asks for the page above a reset boundary — the tail again — and the window draws ${rpc.after} for ${rpc.before} (pages read: ${rpc.urls.join(' ')})`, JSON.stringify(rpc));
  const rc = await p1.evaljs(RACE(baseRooms[1]));
  ok(rc.bars >= 3 && rc.started >= 2 && rc.parsed === rc.started && rc.page > 0 && rc.shown >= 2 * rc.page, `CONTROL (⑨): without the serial queue the same three list writers draw the page ${Math.round(rc.shown / Math.max(1, rc.page) * 10) / 10}× (${rc.shown} for ${rc.page}) — the slow runner's duplicate list; the leg above would go red`, JSON.stringify(rc));
  const cgeo = await p1.evaljs(GEO_LEG);
  ok(gateOf(cgeo) && !cgeo.fail && (cgeo.before > 0 || (cgeo.after === 0 && cgeo.end <= 2 * cgeo.ch && cgeo.sh > cgeo.ch)), `CONTROL (⑪c): the pre-fix dialog (an IntersectionObserver alone) under the same construction asks a page with nobody scrolling (${cgeo && cgeo.before}) or none at the scroll to the end (${cgeo && cgeo.after}) — the runner's two ⑪ reds; ⑪b would go red`, JSON.stringify(cgeo));
}

{ // B-1279 / B-442c (主开发 r12768, slice K1): what the hub started, ended by identity while the hub lives, judged
  const hubPid = srv ? srv.pid : null, first = endsOf([wt, fakeHome]), again = endsOf([wt, fakeHome]);
  ok(hubPid != null && first.includes(hubPid) && again.length === 0, `B-1279: what the hub started is ended by identity while the hub lives — the shared end over its roots named ${first.length} (the hub ${hubPid} ${first.includes(hubPid) ? 'among them' : 'NOT among them'}), and a second end finds ${again.length} standing`, JSON.stringify({ first, again }));
  HUB.rest((n, c) => ok(c, n));
}
console.log(fail ? `\nFAILED (${pass} passed, ${fail} failed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
