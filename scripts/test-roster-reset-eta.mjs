#!/usr/bin/env node
// THE PER-DONUT RESET COUNTDOWN ON THE ACCOUNT ROSTER — headless chrome against
// a worktree server (2026-09-14, owner: "想办法把每个进度条的刷新时间都展示出来,
// 同时不能让画面太挤: 在每个 pie 下面加一个 15h / 3d / 65m"). The roster used to
// print ONE countdown per row (the tightest bucket's, in the age cell); now
// every donut is a column with its own compact token under it, coloured by
// that bucket's pressure from 80 % up, and the row-level line is gone.
//
// The fixture is DERIVED FROM THE CLOCK at seed time (now + 65 min / 15 h /
// 3.2 d) — never a calendar date — and carries the shapes the rule must
// refuse: an EMPTY window (`state:'empty'`, its reset slides — B-8b12; the
// boot seed hands a legacy cache file to the client verbatim, so the fixture
// states the field the write path stamps), a PASSED reset and a MISSING one.
// Verdicts are RENDERED geometry (computed style, getBoundingClientRect) at
// the owner's 1200×800 and at 375×667 in the mobile modal; the 2.245.2
// alignment invariant (every cluster's right edge equal ±1px) and the ≤340px
// pill swap are re-asserted so the new column cannot break them.
// 2026-09-15 (owner: 写成 2d21h38m 的形式, 一眼扫过去就能知道哪个账号马上要可用了, 把即将
// 刷新的两个账号 highlight 一下): §1b adds two members — D, the SOONEST reset
// (5h in 40 min) and E, BLOCKED (7d spent at 100 %, resets in 20 h; its 5h
// resets in 30 min and must NOT be the answer) — and asserts the one
// full-precision label per row, that the two soonest rows (D, A) carry
// .usage-acct-soon, the column alignment of the labels, and the 30 s tick
// driven with an injected clock (a passed countdown goes blank and drops
// out of the highlight).
// 2.369.189 (the owner, on a row reading "正在使用付费溢出额度" beside its next-usable
// column: "这啥玩意啊 不如显示个钱的图标"): §1c now reads THE CREDITS CHIP — the money
// icon + one word on the identity line, the sentence in title + aria-label — on D
// (usage credits allowed, dim) and E (paid overage IN USE, warning tone, the spend in
// the tip), proves it never sits in the usage cell nor pushes the next-usable column,
// §1d proves the 8 s poll PATCHES the chip (same node, new tip) and §5 renders the
// roster in zh (按量) and measures the chip's rect inside the row.
// VS_UI_SHOTS_DIR=<dir> saves PNGs of both viewports there.
// NETWORK SAFETY: every fabricated credential is EXPIRED — nothing here can
// contact a vendor. Worktree-isolated (own data/, a scratch HOME,
// VIBESPACE_SKIP_AGENT_HOOKS=1), free ports, per-pid names.
// Run: node scripts/test-roster-reset-eta.mjs
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, scratch, scratchHome, ONBOARDED_SOURCE, vncEnv, CHROME_STORE, CHROME_QUIET, endRootedProcesses } from './scratch.mjs';
// B-1279 / B-442c (主开发 r12768, slice K6): WHAT THE HUB STARTED, ENDED BY IDENTITY — while the hub still lives (the lineage of
// what it started holds), every process of the run rooted in the hub's roots is ended through the shared end (scratch.mjs
// endRootedProcesses: the run's lineage, the session keeper by its socket under the root, the device agent by its birth record);
// a second end finds none standing. Its red: the first end names the hub itself (a hub killed first leaves what it started with
// no lineage to the run). The exit's road ends the roots first too (a crash's or a signal's road); every end it had stays.
const endsOf = (roots) => roots.filter(Boolean).flatMap((r) => { try { return endRootedProcesses(r); } catch (e) { console.error(`  the shared end of ${r}: ${e && e.message}`); return []; } });
import { compactEta } from '../src/lib/usage-eta.js';
import { verdictOf, gateOf } from './lib/check.mjs';
import { standInsOnly, pathWithout } from './lib/standin-reach.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 hub slice E (主开发 r11409, lane bl-ci): THE ONE SCRUB of this suite's hub and browser starts
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 hub slice E (主开发 r11409, lane bl-ci): the starts' own temp folder
// B-1279 hub slice E (主开发 r11409, lane bl-ci): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR, so the hub and the browser are
// handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-roster-reset-eta'); fs.chmodSync(SCRUB_TMP, 0o700);
const VNC_ENV = await vncEnv(); // per-run singleton-Desktop display + port for every server this suite boots (never the machine-global :7/5901 — test-architecture §57)
const require = createRequire(import.meta.url);

const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const SHOTS = process.env.VS_UI_SHOTS_DIR ? path.resolve(process.env.VS_UI_SHOTS_DIR) : null;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

const [PORT, CDP_PORT] = await freePorts(2);
const wt = scratch('roster-eta');
const home = scratchHome('roster-eta-home', fs);
let failed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) console.log(`  ✓ ${n}`); else { failed++; console.error(`  ✗ ${n}${e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)) : ''}`); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 20000, step = 200) => { const t = Date.now() + ms; while (Date.now() < t) { let v = null; try { v = await fn(); } catch {} if (v) return v; await sleep(step); } return null; };

// ── THE CLI SHAPE IS THE FIXTURE'S, NEVER THE BOX'S (lane phone-roster-fold — nightly380's red, B-7671) ──
// The hub's login shell is the truth for where a CLI is (lane cli-shell-truth), and this suite used to hand the hub THIS
// machine's PATH: every lane and the runner judged the shape their box happened to have («not installed»), while the
// owner's box (claude AND codex in ~/.local/bin) drew the Codex row's Re-check · Log in · Update · Rules & checks — 362 px
// in the 352 px phone section, red only there. Now the hub's SHELL is a scratch login shell (an sh script: its PATH = the
// shape's bin + a tools dir holding printenv) and the hub's own PATH keeps no directory that holds a claude / codex:
//   INSTALLED — a claude (2.1.314) and a codex stand-in that answer --version and refuse everything else, minted in the
//               scratch HOME's ~/.local/bin (the owner's layout); the main boot draws it (§1–§6);
//   NONE      — neither; §6 re-boots the hub over the same data/ and judges it too.
const SHAPE = { installed: path.join(home, '.vs-shape', 'installed'), none: path.join(home, '.vs-shape', 'none') };
const CLI_BIN = path.join(home, '.local', 'bin'), TOOLS = path.join(home, '.vs-shape', 'tools');
for (const d of [CLI_BIN, TOOLS, SHAPE.installed, SHAPE.none]) fs.mkdirSync(d, { recursive: true });
fs.writeFileSync(path.join(CLI_BIN, 'claude'), '#!/bin/sh\n[ "$1" = --version ] && { echo "2.1.314 (Claude Code)"; exit 0; }\nexit 1\n', { mode: 0o755 });
fs.writeFileSync(path.join(CLI_BIN, 'codex'), '#!/bin/sh\n[ "$1" = --version ] && { echo "codex-cli 0.130.0"; exit 0; }\nexit 1\n', { mode: 0o755 });
fs.symlinkSync(['/usr/bin/printenv', '/bin/printenv'].find((p) => fs.existsSync(p)) || '/usr/bin/printenv', path.join(TOOLS, 'printenv')); // the ask's control word
for (const [k, dir] of Object.entries(SHAPE)) fs.writeFileSync(path.join(dir, 'login-shell'), `#!/bin/sh\nPATH='${k === 'installed' ? CLI_BIN + ':' : ''}${TOOLS}'; export PATH\nwhile [ $# -gt 0 ]; do case "$1" in -c) shift; exec /bin/sh -c "$1";; *) shift;; esac; done; exit 9\n`, { mode: 0o755 });
const hubPath = pathWithout(['claude', 'codex']);
// B-1279 hub slice E (主开发 r11409, lane bl-ci): the hub's env through THE ONE SCRUB in the train's hub form, TMPDIR this suite's own folder;
// the agent commands and the vendor keys stay deleted after it (the scrub keeps them)
const envFor = (shape) => { const e = { ...driverEnv(process.env), TMPDIR: SCRUB_TMP, ...VNC_ENV, PORT: String(PORT), HOME: home, PATH: hubPath, SHELL: path.join(SHAPE[shape], 'login-shell'), VIBESPACE_SKIP_AGENT_HOOKS: '1' }; for (const k of ['CLAUDE_CMD', 'CODEX_CMD', 'ANTHROPIC_API_KEY', 'OPENAI_API_KEY']) delete e[k]; return e; };
// no real claude or codex is in reach of the hub (r19540): asked before anything is started, the login shell's path lies in the scratch
standInsOnly({ names: ['claude', 'codex'], searchPath: [envFor('installed').PATH, envFor('none').PATH], roots: [home] });
try { execSync(`git worktree remove --force ${wt}`, { cwd: repo, stdio: 'ignore' }); } catch {}
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js']) { execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`); }
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
execSync('npm run build:bundles', { cwd: wt, stdio: 'ignore' });
// a machine login that is present but EXPIRED: rows render, no token can be used
const expiredCreds = JSON.stringify({ claudeAiOauth: { accessToken: 'expired-test-token', expiresAt: Date.now() - 1000 } });
fs.mkdirSync(path.join(home, '.claude'), { recursive: true });
fs.writeFileSync(path.join(home, '.claude', '.credentials.json'), expiredCreds);
fs.writeFileSync(path.join(home, '.claude.json'), JSON.stringify({ oauthAccount: { emailAddress: 'userA@example.com' } }));

// B-1279 hub slice E (主开发 r11409, lane bl-ci): the one name a later section reassigns is the SHAPE, never an env (the census follows no reassigned let)
let srvShape = 'installed';
let srv = null;
// B-1279 hub slice E (主开发 r11409, lane bl-ci): the env is built at the spawn, the scrubbed spread first (VNC_ENV spelled here: test-architecture §57 reads it)
const bootServer = () => { srv = spawn(process.execPath, ['server.js'], { cwd: wt, env: { ...envFor(srvShape), ...VNC_ENV }, stdio: 'ignore' }); return srv; };
// the hub answers the shape it was handed — read off /api/backend-status (the census row the roster draws)
const cliShape = async () => { const s = await api('/api/backend-status'); const row = (k) => ({ installed: !!s?.[k]?.installed, path: s?.[k]?.cmdPath || null, provenance: s?.[k]?.provenance || null }); return { claude: row('claude'), codex: row('codex') }; };
const shapeIs = (sh, want) => ['claude', 'codex'].every((k) => sh[k].installed === (want === 'installed') && (want !== 'installed' || (sh[k].provenance === 'shell' && String(sh[k].path).startsWith(CLI_BIN + path.sep))));
const chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--disable-background-timer-throttling', '--window-size=1200,800', `--user-data-dir=${scratch('roster-eta-chrome')}`, 'about:blank'], { stdio: 'ignore', env: driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }) });
const cleanup = () => {
  try { chrome.kill('SIGKILL'); } catch {}
  endsOf([wt, home]);   // B-1279 (r12768, slice K6): the roots first — what the hub started, by identity
  try { srv?.kill('SIGKILL'); } catch {}
  try { execSync(`git worktree remove --force ${wt}`, { cwd: repo, stdio: 'ignore' }); } catch {}
  try { fs.rmSync(scratch('roster-eta-chrome'), { recursive: true, force: true }); } catch {}
  try { fs.rmSync(home, { recursive: true, force: true }); } catch {}
};
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(1); });
const waitServer = async () => { for (let i = 0; i < 80; i++) { try { await fetch(`http://127.0.0.1:${PORT}/api/home`); return true; } catch { await sleep(250); } } return false; };
const api = async (p, init) => (await fetch(`http://127.0.0.1:${PORT}${p}`, init)).json();
const post = (p, body) => api(p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

bootServer();
check('worktree server boots', verdictOf(await waitServer()));
{ const sh = await until(async () => { const v = await cliShape(); return shapeIs(v, 'installed') ? v : null; }, 20000, 300);
  check(`THE FIXTURE'S SHAPE, never the box's: the hub's (scratch) login shell finds the claude + codex stand-ins in the scratch HOME's ~/.local/bin (${JSON.stringify(sh || await cliShape())})`, !!sh); }

// ── the fixture: three subscriptions, resets DERIVED from the clock ──
const S = 1000, M = 60 * S, H = 60 * M, D = 24 * H;
const seedAt = Date.now();
const sec = (ms) => Math.floor(ms / 1000);
const A = await post('/api/accounts/subscription', { name: 'Member A' });
const B = await post('/api/accounts/subscription', { name: 'Member B' });
const C = await post('/api/accounts/subscription', { name: 'Member C' });
const AD = await post('/api/accounts/subscription', { name: 'Member D' });
const AE = await post('/api/accounts/subscription', { name: 'Member E' });
const AF = await post('/api/accounts/subscription', { name: 'Member F' });
check('six subscriptions minted', !!(A?.id && B?.id && C?.id && AD?.id && AE?.id && AF?.id), { A, B, C, AD, AE, AF });
// G (§5, 2.369.212 — owner: "这个登陆过期提示会被备注抢占位置导致看不到"): a NOTE + a login session ending in 13 h.
// Access token only (no refresh token): nothing can try to refresh it. The note is 60 characters (lane oat-chip-icon r3):
// it is cut by its BOX alone — the markup's 24-character slice is gone — so a wide row shows more than 24 of them.
const NOTE_G = 'Team seat 0248 08 desk B — reserved for the night batch runs';
const AG = await post('/api/accounts/subscription', { name: 'Note Max' });
const notePatched = await api('/api/accounts/' + AG.id, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ note: NOTE_G }) });   // the PATCH runs whatever the length check says (a short-circuit once skipped it)
check('the note row is minted with its 60-character note', !!AG?.id && NOTE_G.length === 60 && notePatched?.account?.note === NOTE_G, { len: NOTE_G.length, got: notePatched?.account?.note });
fs.writeFileSync(path.join(wt, 'data', 'subs', AG.id, '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: 'expired-test-token', expiresAt: Date.now() - 1000, refreshTokenExpiresAt: Date.now() + 13 * 3600e3 } }));
for (const s of [A, B, C, AD, AE, AF]) fs.writeFileSync(path.join(wt, 'data', 'subs', s.id, '.credentials.json'), expiredCreds);
const cacheDir = path.join(wt, 'data', 'usage-cache');
fs.mkdirSync(cacheDir, { recursive: true });
const snap = (o) => ({ overallStatus: 'allowed', fetchedAt: seedAt, source: 'cli-usage', ...o });
// A: every bucket running — 65 min / 15 h / 3.2 d out; Fable at 96 % (pressure red), 7d at 87 % (yellow), 5h at 42 % (below 80 ⇒ text colour)
fs.writeFileSync(path.join(cacheDir, A.id + '.json'), JSON.stringify(snap({
  fiveHour: { utilization: 0.42, status: 'allowed', resetsAt: sec(seedAt + 65 * M), state: 'running' },
  sevenDay: { utilization: 0.87, status: 'allowed', resetsAt: sec(seedAt + 15 * H), state: 'running' },
  scopedWeekly: [{ name: 'Fable', utilization: 0.96, resetsAt: sec(seedAt + 3.2 * D), state: 'running' }], scopedFetchedAt: seedAt,
})));
// B: a brand-new account — both windows EMPTY (0 %, reset exactly one window out: it slides with the clock, B-8b12) ⇒ NO label
fs.writeFileSync(path.join(cacheDir, B.id + '.json'), JSON.stringify(snap({
  fiveHour: { utilization: 0, status: 'allowed', resetsAt: sec(seedAt + 5 * H), state: 'empty' },
  sevenDay: { utilization: 0, status: 'allowed', resetsAt: sec(seedAt + 7 * D), state: 'empty' },
  scopedWeekly: [],
})));
// C: a PASSED reset and a MISSING one ⇒ no label either (running, but nothing to count down to)
// …and an org whose extra usage is DISABLED (the shape every non-credits member carries) ⇒ no credits tag (B-ad05)
fs.writeFileSync(path.join(cacheDir, C.id + '.json'), JSON.stringify(snap({
  fiveHour: { utilization: 0.3, status: 'allowed', resetsAt: sec(seedAt - 60), state: 'running' },
  sevenDay: { utilization: 0.5, status: 'allowed', state: 'running' },
  scopedWeekly: [],
  overage: { inUse: false, status: 'rejected', disabledReason: 'org_level_disabled_until', asOf: seedAt },
})));
// D: the SOONEST reset on the roster — 5h in 40 min (20 %), 7d in 30 h (55 %) ⇒ the row label reads ≈ 40m and D is one of the two highlighted rows
// …and D's org has USAGE CREDITS enabled — overage present, not in use, with a vendor status that is
// not a rejection (B-ad05: the dim "credits" tag). POSITIVE EVIDENCE is required since the final
// verifier (2.369.110): a status-less `{inUse:false}` is also the shape of a DISABLED org whose record
// was rewritten by a status-less event, so it is 'unknown' and carries no tag (Member B below).
fs.writeFileSync(path.join(cacheDir, AD.id + '.json'), JSON.stringify(snap({
  fiveHour: { utilization: 0.2, status: 'allowed', resetsAt: sec(seedAt + 40 * M), state: 'running' },
  sevenDay: { utilization: 0.55, status: 'allowed', resetsAt: sec(seedAt + 30 * H), state: 'running' },
  scopedWeekly: [],
  overage: { inUse: false, status: 'allowed', asOf: seedAt },
})));
// E: BLOCKED — 7d SPENT (100 %, resets in 20 h) while its 5h (10 %) resets in 30 min: the row label must count to the 7d reset (that is when E is usable), so E is NOT among the two soonest
// …and E is BILLING PAID OVERAGE right now (a dated, fresh `inUse:true` + the period's spend — the
// owner's screenshot shape, 2.369.189): its credits chip is the warning-tone one, the money in its tip
fs.writeFileSync(path.join(cacheDir, AE.id + '.json'), JSON.stringify(snap({
  fiveHour: { utilization: 0.1, status: 'allowed', resetsAt: sec(seedAt + 30 * M), state: 'running' },
  sevenDay: { utilization: 1, status: 'allowed', resetsAt: sec(seedAt + 20 * H), state: 'running' },
  scopedWeekly: [],
  overage: { inUse: true, status: 'allowed', asOf: seedAt },
  spend: { used: 12.5, limit: 50 },
})));
// F: BLOCKED for DAYS — 7d spent (100 %, resets in 6 d 14 h) with a 5h that is fresh (0 %, EMPTY): the row label is the WIDEST shape
// the roster prints (`6d14h0m` — 2026-09-16, owner: 排版非常歪: a long token used to widen its own cell and shove that row's donuts left)
fs.writeFileSync(path.join(cacheDir, AF.id + '.json'), JSON.stringify(snap({
  fiveHour: { utilization: 0, status: 'allowed', resetsAt: sec(seedAt + 5 * H), state: 'empty' },
  sevenDay: { utilization: 1, status: 'allowed', resetsAt: sec(seedAt + 6 * D + 14 * H), state: 'running' },
  scopedWeekly: [],
})));
// the boot seed reads the directory ONCE; reboot so the files are the server's truth
srv.kill('SIGKILL'); await sleep(400); bootServer();
check('the server reboots over the seeded caches', verdictOf(await waitServer()));
const u = await api('/api/usage');
check('/api/usage carries the three seeded accounts with their states verbatim', u?.accounts?.[A.id]?.fiveHour?.state === 'running' && u?.accounts?.[B.id]?.fiveHour?.state === 'empty' && u?.accounts?.[C.id]?.sevenDay?.resetsAt === undefined, Object.keys(u?.accounts || {}));
// what the PURE rule says these labels must read, derived from the SAME fixture
const expectA = [compactEta(sec(seedAt + 65 * M) * 1000, seedAt), compactEta(sec(seedAt + 15 * H) * 1000, seedAt), compactEta(sec(seedAt + 3.2 * D) * 1000, seedAt)];
check('control: the pure rule reads 65m / 15h / 3d off the fixture', expectA.join(' ') === '65m 15h 3d', expectA);

// ── chrome ──
const WebSocket = require('ws');
const cdpTargets = async () => (await (await fetch(`http://127.0.0.1:${CDP_PORT}/json`)).json());
const target = await until(async () => (await cdpTargets()).find((t) => t.type === 'page'), 20000, 250);
const ws = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
await new Promise((r) => ws.on('open', r));
let seq = 0; const pend = new Map(); const jsErrors = [];
ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); return; } if (m.method === 'Runtime.exceptionThrown') jsErrors.push(m.params?.exceptionDetails?.exception?.description || 'exception'); });
const cdp = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pend.set(id, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result))); ws.send(JSON.stringify({ id, method, params })); });
const evalJs = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || JSON.stringify(r.exceptionDetails))); return r.result.value; };
await cdp('Page.enable'); await cdp('Runtime.enable');
// VS_ROSTER_FONT='DejaVu Sans' node scripts/test-roster-reset-eta.mjs — run EVERY section under a
// named font (the mirror's resolved font differs from a developer box's).
const FONT_ENV = process.env.VS_ROSTER_FONT || '';
if (FONT_ENV) await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = "*, html, body, .dialog, button, select, input { font-family: '${FONT_ENV}', sans-serif !important; }"; document.head.appendChild(st); });` });
const openPage = async () => { await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` }); await sleep(1200); await evalJs('new Promise((res, rej) => { const t0 = Date.now(); (function w() { if (window.app) return res(app.ready); if (Date.now() - t0 > 20000) return rej(new Error("no app after 20s")); setTimeout(w, 200); })(); })' /* in-page poll (2.369.118): the heavy tier went red with "no app" in two chrome lanes at once — one probe 1.5 s after navigate is a bet on load speed */); await evalJs(`localStorage.setItem('vibespace.quotaRefreshAck', '1'); 1`); };
const shot = async (name) => { if (!SHOTS) return; const r = await cdp('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(SHOTS, name), Buffer.from(r.data, 'base64')); };
// the measured facts of every roster row under `root`
const ROWS = (root) => `(() => {
  const root = ${root}; if (!root) return null;
  const R = (el) => el.getBoundingClientRect();
  const vis = (el) => !!el && getComputedStyle(el).display !== 'none' && R(el).width > 0;
  return [...root.querySelectorAll('.acct-key-row')].map((row) => {
    const age = row.querySelector('.acct-usage-age'), cluster = row.querySelector('.acct-usage'), mini = row.querySelector('.acct-usage-mini');
    return {
      id: row.dataset.id, name: row.querySelector('.acct-key-name')?.textContent || '',
      rowH: R(row).height, noted: row.classList.contains('is-noted'), clusterVisible: vis(cluster), clusterRight: vis(cluster) ? R(cluster).right : null,
      miniVisible: vis(mini), miniText: mini ? mini.textContent : null, miniTitle: mini ? mini.title : null,
      next: (() => { const n = row.querySelector('.acct-usage-next'); return n ? { present: true, text: n.textContent.trim(), ms: n.dataset.nextMs ? Number(n.dataset.nextMs) : null, blocked: n.dataset.blocked === '1', title: n.title || '', visible: vis(n), minW: getComputedStyle(n).minWidth, right: R(n).right, hasIcon: !!n.querySelector('svg'), font: getComputedStyle(n).fontSize } : null; })(),
      soon: row.classList.contains('usage-acct-soon'), rowBg: getComputedStyle(row).backgroundColor,
      credits: (() => { const c = row.querySelector('.acct-key-line > .acct-credits-slot > .credits-chip'); if (!c) return null; const nm = row.querySelector('.acct-key-name'), cell = row.querySelector('.acct-usage-cell'), mid = (el) => (R(el).top + R(el).bottom) / 2; return { word: c.querySelector('.credits-chip-word')?.textContent || '', wordVisible: vis(c.querySelector('.credits-chip-word')), text: c.textContent.trim(), title: c.title, aria: c.getAttribute('aria-label'), role: c.getAttribute('role'), state: c.dataset.credits, hasIcon: !!c.querySelector('svg'), iconW: c.querySelector('svg') ? R(c.querySelector('svg')).width : 0, visible: vis(c), color: getComputedStyle(c).color, bg: getComputedStyle(c).backgroundColor, tailLine: Math.abs(mid(c) - mid(nm)) < 4, left: R(c).left, right: R(c).right, top: R(c).top, bottom: R(c).bottom, w: R(c).width, h: R(c).height, cellLeft: cell ? R(cell).left : null, rowL: R(row).left, rowR: R(row).right, rowT: R(row).top, rowB: R(row).bottom }; })(),
      inUseChip: !!row.querySelector('.acct-usage-cell .credits-chip, .acct-usage-overage'), extraLine: !!row.querySelector('.acct-key-extra'), nameColor: getComputedStyle(row.querySelector('.acct-key-name')).color,
      resetLine: !!row.querySelector('.acct-reset-eta'), ageText: age ? age.textContent : null, ageMinW: age ? getComputedStyle(age).minWidth : null, ageLines: age ? age.children.length : null,
      donutTops: [...row.querySelectorAll('.acct-donut-col .acct-usage-donut')].map((d) => R(d).top - R(row).top), ageRight: age ? R(age).right : null, iconLeft: (() => { const i = row.querySelector('.acct-usage-next svg'); return i ? R(i).left : null; })(), nextW: (() => { const n = row.querySelector('.acct-usage-next'); return n ? R(n).width : null; })(),
      cols: [...row.querySelectorAll('.acct-donut-col')].map((col) => { const d = col.querySelector('.acct-usage-donut'), e = col.querySelector('.acct-donut-eta'), slot = col.querySelector('.acct-donut-eta-slot'); return { label: d?.querySelector('span')?.textContent, eta: e ? e.textContent : null, slotH: slot ? R(slot).height : null, etaColor: e ? e.style.color : null, etaFont: e ? getComputedStyle(e).fontSize : null, etaBelow: e ? R(e).top >= R(d).bottom - 0.5 : null, etaCentred: e ? Math.abs((R(e).left + R(e).right) / 2 - (R(d).left + R(d).right) / 2) <= 1.5 : null, colH: R(col).height, colW: R(col).width, tip: d?.title || '' }; }),
    };
  });
})()`;
const LOCAL = `document.querySelector('.agents-machine-sec[data-host=""]')`;
const byId = (rows, id) => rows.find((r) => r.id === id);
// THE PHONE ROW'S FOLD (lane phone-roster-fold): each local status row's strip — the buttons it shows, the ones folded into
// its «…», the «…» itself, the strip's right edge against the section's width
const STRIPS = (root) => `(() => {
  const sec = ${root}; if (!sec) return null;
  const R = (el) => el.getBoundingClientRect(), secL = R(sec).left, vis = (el) => getComputedStyle(el).display !== 'none' && R(el).width > 0;
  return [...sec.querySelectorAll('.ob-backend:not(.acct-section)')].map((row) => {
    const a = row.querySelector(':scope > .agent-actions'); if (!a) return null;
    const btns = [...a.children].filter((el) => el.tagName === 'BUTTON' && !el.classList.contains('row-more')), more = a.querySelector(':scope > .row-more');
    return { name: (row.querySelector('b') || {}).textContent || '', inline: btns.filter(vis).map((b) => b.textContent), folded: btns.filter((b) => !vis(b)).map((b) => b.textContent),
      classes: btns.map((b) => b.className), more: !!more && vis(more), moreName: more ? more.getAttribute('aria-label') : null, moreSvg: !!(more && more.querySelector('svg')),
      foldedClass: btns.some((b) => b.classList.contains('bar-folded')), right: Math.round(R(a).right - secL), secW: sec.clientWidth, secScrollW: sec.scrollWidth, rowScrollW: row.scrollWidth, rowClientW: row.clientWidth, h: [...a.outerHTML].reduce((x, ch) => (x * 33 + ch.charCodeAt(0)) >>> 0, 5381).toString(16) }; // h = the strip's bytes (djb2): the desktop's equals the base's
  }).filter(Boolean);
})()`;

try {
  // ── 1200×800: the Agents rail panel ──
  console.log('§1 the roster at 1200×800 — one compact countdown under every donut that may name a deadline');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1200, height: 800, deviceScaleFactor: 2, mobile: false });
  await openPage();
  await evalJs(`(() => { app.sidebar.toggle(true); const it = document.querySelector('.rail-item[data-rail="agents"]'); if (!it) throw new Error('no agents rail item'); it.click(); return 1; })()`);
  // widen the panel so the donut cluster (≥340px container) is the mode under test
  await evalJs(`(() => { app.sidebar.el.style.width = '504px'; app.sidebar._applySidebarLayoutWidth?.(); return 1; })()`);
  const rows = await until(async () => { const r = await evalJs(ROWS(LOCAL)); return r && byId(r, A.id)?.cols?.length === 3 && byId(r, C.id)?.cols?.length && byId(r, AE.id)?.cols?.length ? r : null; }, 20000, 300);
  check('the local roster renders the five members with their donut columns', !!rows, rows && rows.map((r) => [r.name, r.cols.length]));
  if (!rows) throw new Error('roster did not render');
  const a = byId(rows, A.id), b = byId(rows, B.id), c = byId(rows, C.id);
  // the roster also carries usage-LESS rows (the machine login with no cache, the pool) — the geometry claims are about rows that render a usage cell
  const usageRows = rows.filter((r) => r.cols.length > 0);
  check('control: exactly the six seeded members render a usage cell', usageRows.length === 6 && verdictOf([A.id, B.id, C.id, AD.id, AE.id, AF.id].every((id) => byId(usageRows, id))), rows.map((r) => [r.name, r.cols.length]));
  check(`Member A: the labels under the donuts read ${expectA.join(' / ')} in bucket order (5h, 7d, Fa)`, a.cols.map((x) => x.eta).join(' ') === expectA.join(' ') && a.cols.map((x) => x.label).join(' ') === '5h 7d Fa', a.cols.map((x) => [x.label, x.eta]));
  check('Member A: each label sits BELOW its donut, centred on it', verdictOf(a.cols.every((x) => x.etaBelow === true && x.etaCentred === true)), a.cols);
  check('Member A: the label is ≈ 8 px', verdictOf(a.cols.every((x) => /^(8|9)px$/.test(x.etaFont || ''))), a.cols.map((x) => x.etaFont));
  check('Member A: colour = the donut\'s pressure colour at ≥ 80 % (7d 87 % yellow, Fable 96 % red), text-secondary below (5h 42 %)', a.cols[0].etaColor === 'var(--text-secondary)' && gateOf(/var\(--yellow/.test(a.cols[1].etaColor)) && verdictOf(/var\(--red/.test(a.cols[2].etaColor)), a.cols.map((x) => x.etaColor));
  check('Member A: the donut tooltip keeps the full "resets in …" text', gateOf(/resets in 1h\dm/.test(a.cols[0].tip)) && gateOf(/resets in 14h\d+m/.test(a.cols[1].tip)) && verdictOf(/resets in 3d\d+h/.test(a.cols[2].tip)), a.cols.map((x) => x.tip));
  check('Member B (two EMPTY windows — the reset slides, B-8b12): two donuts, NO label under either', b.cols.length === 2 && verdictOf(b.cols.every((x) => x.eta === null)), b.cols);
  check('Member B: the empty window\'s tooltip does not claim a reset either', verdictOf(b.cols.every((x) => !/resets in/.test(x.tip))), b.cols.map((x) => x.tip));
  check('Member C (a passed reset + a missing one): no label under either donut', c.cols.length === 2 && verdictOf(c.cols.every((x) => x.eta === null)), c.cols);
  check('the row-level tightest-bucket countdown line (.acct-reset-eta) is GONE from every row', verdictOf(rows.every((r) => !r.resetLine)));
  check('the data-age cell is one line again and keeps its fixed min-width (6.5ch ≈ 32px; the donut columns stay right-anchored)', verdictOf(usageRows.every((r) => r.ageLines === 1 && parseFloat(r.ageMinW) >= 20)), usageRows.map((r) => [r.ageLines, r.ageMinW]));
  check('a label-less column is exactly as tall as a labelled one (the min-height belt keeps rows aligned)', Math.abs(a.cols[0].colH - b.cols[0].colH) < 0.5 && Math.abs(a.cols[0].colH - c.cols[0].colH) < 0.5, [a.cols[0].colH, b.cols[0].colH, c.cols[0].colH]);
  // (row B-6631, the owner, 2026-12-30: «这个备注没了»: a person's own note has a line of its own under the name. A row that carries one is higher by no more than that line, and every row without one is as high as it was)
  const bare = usageRows.filter((r) => !r.noted), noted = usageRows.filter((r) => r.noted);
  check(`row heights are equal across labelled and label-less rows (${bare.map((r) => r.rowH.toFixed(1)).join(' / ')}); one with a note is one small line higher (${noted.map((r) => r.rowH.toFixed(1)).join(' / ')})`, bare.length >= 6 && Math.max(...bare.map((r) => r.rowH)) - Math.min(...bare.map((r) => r.rowH)) < 0.5 && noted.length === 1 && noted[0].rowH > bare[0].rowH && noted[0].rowH <= bare[0].rowH + 14);
  check(`the row grew by at most the label's height: ≤ 45 px (donut 22 + gap 1 + label 10 + padding 8; got ${a.rowH.toFixed(1)})`, a.rowH <= 45);
  const edges = rows.filter((r) => r.clusterRight != null).map((r) => r.clusterRight);
  check(`2.245.2 invariant kept: every visible cluster's right edge is aligned ±1px (spread ${(Math.max(...edges) - Math.min(...edges)).toFixed(1)}px over ${edges.length} rows)`, edges.length >= 3 && Math.max(...edges) - Math.min(...edges) <= 1);
  check('donut mode: the narrow-width pill is hidden', verdictOf(rows.every((r) => !r.miniVisible)));
  // ── 2026-09-16 (owner: 排版非常歪) — three geometry pins over rows WITH and WITHOUT labels, short and 6-day tokens ──
  const tops = bare.flatMap((r) => r.donutTops);
  check(`every donut sits at the same y inside its row, labelled or not (spread ${(Math.max(...tops) - Math.min(...tops)).toFixed(1)}px over ${tops.length} donuts) — a label-less column carries a 10px slot`, Math.max(...tops) - Math.min(...tops) <= 1 && verdictOf(usageRows.every((r) => r.cols.every((x) => x.eta != null || x.slotH === 10))), usageRows.map((r) => [r.name, r.donutTops, r.cols.map((x) => x.slotH)]));
  const f = byId(rows, AF.id);
  check(`Member F (7d spent, resets in 6 d 14 h): the widest token the roster prints ("${f.next.text}")`, gateOf(/^6d1[34]h\d+m$/.test(f.next.text)) && f.next.blocked === true, f.next);
  const ageRights = usageRows.map((r) => r.ageRight);
  check(`the label cell is a FIXED column: the age cell's right edge is aligned ±1px across all six rows, 6-day token included (spread ${(Math.max(...ageRights) - Math.min(...ageRights)).toFixed(1)}px)`, Math.max(...ageRights) - Math.min(...ageRights) <= 1, usageRows.map((r) => [r.name, r.next.text, r.ageRight, r.nextW]));
  const iconLefts = usageRows.filter((r) => r.iconLeft != null).map((r) => r.iconLeft);
  check(`the hourglass icons form a straight column (left edges aligned ±1px over ${iconLefts.length} labelled rows)`, iconLefts.length >= 4 && Math.max(...iconLefts) - Math.min(...iconLefts) <= 1, usageRows.map((r) => [r.name, r.iconLeft]));
  await shot('roster-1200x800@2x.png');

  // ── the per-account countdown + the two-soonest highlight (2026-09-15) ──
  console.log('§1b one full-precision "next reset" label per account, the two soonest rows highlighted');
  const d = byId(rows, AD.id), e = byId(rows, AE.id);
  check('every usage row renders the label cell (empty when nothing counts) so the columns stay aligned', verdictOf(usageRows.every((r) => r.next?.present)), usageRows.map((r) => [r.name, r.next]));
  check(`Member A (free, 5h 42 % / 7d 87 % / Fable 96 %): the label = the EARLIEST reset in full form ("${a.next.text}" ≈ 1h5m), with the hourglass icon`, gateOf(/^1h[45]m$/.test(a.next.text)) && a.next.blocked === false && a.next.hasIcon === true && verdictOf(/next reset in 1h[45]m/.test(a.next.title)), a.next);
  check(`Member D (free): "${d.next.text}" ≈ 40m — minutes only below an hour`, gateOf(/^(39|40)m$/.test(d.next.text)) && d.next.blocked === false, d.next);
  check(`Member E (7d SPENT at 100 %): the label counts to the 7d reset ("${e.next.text}" ≈ 20h0m), NOT to the sooner 5h — that is when E is usable again`, gateOf(/^(20h0m|19h5\dm)$/.test(e.next.text)) && e.next.blocked === true && gateOf(/usable again in/.test(e.next.title)) && verdictOf(/7d/.test(e.next.title)), e.next);
  check('Members B (empty windows) and C (passed / missing resets) carry NO countdown', b.next.text === '' && b.next.ms == null && c.next.text === '' && c.next.ms == null, [b.next, c.next]);
  check('the two SOONEST rows (D ≈ 40m, A ≈ 65m) carry .usage-acct-soon; E (20 h), F (6 d), B and C do not', gateOf(d.soon) && gateOf(a.soon) && !e.soon && !byId(rows, AF.id).soon && !b.soon && !c.soon && rows.filter((r) => r.soon).length === 2, rows.map((r) => [r.name, r.soon]));
  check('a highlighted row\'s tooltip says why; an unhighlighted one\'s does not', gateOf(/closest to a reset/.test(a.next.title)) && gateOf(/closest to a reset/.test(d.next.title)) && !/closest to a reset/.test(e.next.title), [a.next.title, d.next.title, e.next.title]);
  check('the highlight is a RENDERED background (a highlighted row differs from a plain one)', d.rowBg !== c.rowBg, [d.rowBg, c.rowBg]);
  // ── B-ad05 (2026-09-17): USAGE CREDITS ARE VISIBLE BEFORE THEY ARE SPENT ──
  console.log('§1c THE CREDITS CHIP — the money icon + one word — on the member whose org bills pay-per-use past 100 % (dim) and the one billing it NOW (warning)');
  check('Member D (overage present, not in use, vendor status not a rejection): the chip = the money icon + "Credits", dim state, the pay-per-use sentence in title AND aria-label (role img)', !!d.credits && gateOf(d.credits.visible) && gateOf(d.credits.hasIcon) && d.credits.iconW >= 8 && d.credits.word === 'Credits' && d.credits.text === 'Credits' && d.credits.state === 'allowed' && d.credits.role === 'img' && d.credits.aria === d.credits.title && verdictOf(/Extra usage is enabled on this org: requests past 100 % are billed pay-per-use/.test(d.credits.title)), d.credits);
  check('Member E (paid overage IN USE, $12.50 of $50 spent): the chip = the money icon + "Credits", in-use state, the sentence AND the money in title + aria-label — never on its face', !!e.credits && gateOf(e.credits.visible) && gateOf(e.credits.hasIcon) && e.credits.word === 'Credits' && e.credits.state === 'in-use' && e.credits.aria === e.credits.title && gateOf(/^Using paid overage credits — /.test(e.credits.title)) && gateOf(/\$12\.50 \/ \$50\.00/.test(e.credits.title)) && !/\$/.test(e.credits.text), e.credits);
  check(`…each is INLINE on the identity line (centred on the name), adds no extra row line, and NOTHING credits-shaped sits in the usage cell (rowH ${d.rowH && d.rowH.toFixed(1)}, clusterRight ${d.clusterRight}, tailLine ${d.credits && d.credits.tailLine}/${e.credits && e.credits.tailLine}, font ${await evalJs('getComputedStyle(document.body).fontFamily')})`, !!d.credits && !!e.credits && d.credits.tailLine === true && e.credits.tailLine === true && d.extraLine === false && e.extraLine === false && verdictOf(rows.every((r) => r.inUseChip === false)), [d, e]);
  check('the chip\'s rect lies INSIDE its row and LEFT of the usage cell — it cannot push the donut / next-usable columns', verdictOf([d, e].every((r) => r.credits && r.credits.left >= r.credits.rowL - 0.5 && r.credits.right <= r.credits.rowR + 0.5 && r.credits.top >= r.credits.rowT - 0.5 && r.credits.bottom <= r.credits.rowB + 0.5 && r.credits.right <= r.credits.cellLeft + 0.5)), [d.credits, e.credits]);
  check('Member C (overage rejected / org_level_disabled) and every other row carry no chip', !c.credits && rows.filter((r) => r.credits).length === 2, rows.map((r) => [r.name, !!r.credits]));
  check('tone: the allowed chip is dim (its colour is not the name colour) and the in-use chip wears a DIFFERENT colour (the warning tone)', !!d.credits && !!e.credits && d.credits.color !== d.nameColor && e.credits.color !== d.credits.color && e.credits.bg !== d.credits.bg, [d.credits && d.credits.color, e.credits && e.credits.color, d.nameColor]);
  check('E\'s credits chip does not make it a soon row (the green highlight is the two-soonest-reset mark, a different fact)', !e.soon && verdictOf(d.soon));
  const nextRights = usageRows.map((r) => r.next.right);
  check(`the labels form a straight column: right edges aligned ±1px (spread ${(Math.max(...nextRights) - Math.min(...nextRights)).toFixed(1)}px over ${nextRights.length} rows)`, Math.max(...nextRights) - Math.min(...nextRights) <= 1);
  check('the label cell keeps a fixed min-width (≥ 30px) and the 9px roster font', verdictOf(usageRows.every((r) => parseFloat(r.next.minW) >= 30 && /^(8|9|10)px$/.test(r.next.font))), usageRows.map((r) => [r.next.minW, r.next.font]));
  check('the existing per-donut compact tokens are untouched by the new label (A still reads 65m / 15h / 3d under its donuts)', a.cols.map((x) => x.eta).join(' ') === expectA.join(' '), a.cols.map((x) => x.eta));
  check(`row heights stay equal and ≤ 45 px with the label in (${usageRows.map((r) => r.rowH.toFixed(1)).join(' / ')})`, Math.max(...usageRows.map((r) => r.rowH)) - Math.min(...usageRows.map((r) => r.rowH)) < 0.5 && a.rowH <= 45);
  check('the 30 s tick is armed on the open surface', verdictOf(await evalJs('!!app._agentsNextTick')));
  // the tick re-spells from the STAMPED instant — drive it with an injected clock instead of waiting
  const t35 = await evalJs(`(() => { app._retickNextLabels(document, Date.now() + 35 * 60 * 1000); return ${ROWS(LOCAL)}; })()`);
  const d35 = byId(t35, AD.id), a35 = byId(t35, A.id), e35 = byId(t35, AE.id);
  check(`tick +35 min: D ≈ 5m, A ≈ 30m, E ≈ 19h25m; D and A still the two soonest`, gateOf(/^[4-6]m$/.test(d35.next.text)) && gateOf(/^(29|30)m$/.test(a35.next.text)) && gateOf(/^19h2\dm$/.test(e35.next.text)) && gateOf(d35.soon) && gateOf(a35.soon) && !e35.soon, [d35.next.text, a35.next.text, e35.next.text, t35.map((r) => [r.name, r.soon])]);
  const t50 = await evalJs(`(() => { app._retickNextLabels(document, Date.now() + 50 * 60 * 1000); return ${ROWS(LOCAL)}; })()`);
  const d50 = byId(t50, AD.id), a50 = byId(t50, A.id), e50 = byId(t50, AE.id);
  check('tick +50 min: D\'s reset has PASSED — its label goes blank and it leaves the highlight; A (≈ 15m) and E (≈ 19h10m) are now the two soonest', d50.next.text === '' && d50.next.ms == null && !d50.soon && gateOf(/^1[4-5]m$/.test(a50.next.text)) && gateOf(a50.soon) && gateOf(/^19h(09|1\d)m$|^19h\dm$/.test(e50.next.text)) && gateOf(e50.soon) && t50.filter((r) => r.soon).length === 2, [d50.next, a50.next.text, e50.next.text, t50.map((r) => [r.name, r.soon])]);
  // a passed countdown stays blank until the next REPAINT (the tick only re-spells stamped instants, it never
  // re-derives one) — so the roster is repainted from its data before the later legs read it
  await evalJs(`(() => { app._agentsRefreshHook(); return 1; })()`);
  const back = await until(async () => { const r = await evalJs(ROWS(LOCAL)); const dd = r && byId(r, AD.id); return dd && /^(39|40)m$/.test(dd.next?.text || '') && dd.soon && byId(r, A.id)?.soon && !byId(r, AE.id)?.soon ? r : null; }, 20000, 300);
  check('a repaint restores D\'s label and the D/A highlight from the data (a passed countdown is blank only until the next render)', !!back, back && back.map((r) => [r.name, r.next?.text, r.soon]));

  // ── §1d LIVE UPDATE (2026-09-18, owner: "agents 侧边栏的内容不会实时更新，得重新打开一次才能看到最新的"):
  // the roster used to paint its usage cells once at render; the usage meter's 8 s poll now repaints
  // them in place (manage-agents.js _repaintRosterUsage). Proof on the RENDERED roster: A's 5h moves
  // on disk (the shape of a statusline / rate-limit write; /api/usage re-reads the directory per call)
  // and the open panel shows it without a reopen or a ⟳.
  console.log('§1d the open roster repaints from the usage poll — no reopen, no ⟳');
  {
    const before = byId(await evalJs(ROWS(LOCAL)), A.id);
    const aFile = path.join(cacheDir, A.id + '.json');
    const cur = JSON.parse(fs.readFileSync(aFile, 'utf8'));
    cur.fiveHour = { ...cur.fiveHour, utilization: 0.77 }; cur.fetchedAt = Date.now();
    fs.writeFileSync(aFile, JSON.stringify(cur));
    const live = await until(async () => { const r = await evalJs(ROWS(LOCAL)); const aa = r && byId(r, A.id); return aa && /: 77%/.test(aa.cols?.[0]?.tip || '') ? r : null; }, 25000, 500);
    check(`A's 5h donut moved 42 → 77 % on the OPEN roster within the poll interval (before: "${String(before?.cols?.[0]?.tip || '').slice(0, 24)}")`, !!live, live ? byId(live, A.id).cols.map((x) => x.tip) : 'no repaint within 25 s');
    if (live) {
      const aa = byId(live, A.id);
      check('…the repaint kept the row\'s shape: three donut columns, the cluster\'s right edge (±1px) and the label cell', aa.cols.length === 3 && Math.abs(aa.clusterRight - before.clusterRight) <= 1 && !!aa.next?.present, [aa.cols.length, aa.clusterRight, before.clusterRight]);
    }
    // restore A for the later legs and wait for the roster to show it again
    cur.fiveHour.utilization = 0.42; cur.fetchedAt = Date.now(); fs.writeFileSync(aFile, JSON.stringify(cur));
    const restored = await until(async () => { const r = await evalJs(ROWS(LOCAL)); const aa = r && byId(r, A.id); return aa && /: 42%/.test(aa.cols?.[0]?.tip || '') ? r : null; }, 25000, 500);
    check('…and moves back when the disk does (the poll is the source, not a one-shot)', !!restored);
    // THE CREDITS CHIP IS PATCHED, NEVER RE-CREATED (2.369.189): mark E's chip node, move E's spend AND
    // its 5h on disk, and read the SAME node with the new money after the poll repainted the row's cell
    const eChipSel = `document.querySelector('.agents-machine-sec[data-host=""] .acct-key-row[data-id="${AE.id}"] .acct-credits-slot > .credits-chip')`;
    const marked = await evalJs(`(() => { const c = ${eChipSel}; if (!c) return false; c.__vsMark = 'kept'; return true; })()`);
    const eFile = path.join(cacheDir, AE.id + '.json');
    const eCur = JSON.parse(fs.readFileSync(eFile, 'utf8'));
    eCur.spend = { used: 20, limit: 50 }; eCur.fiveHour = { ...eCur.fiveHour, utilization: 0.35 }; eCur.fetchedAt = Date.now();
    fs.writeFileSync(eFile, JSON.stringify(eCur));
    const patched = await until(async () => evalJs(`(() => { const c = ${eChipSel}; const cell = document.querySelector('.agents-machine-sec[data-host=""] .acct-key-row[data-id="${AE.id}"] .acct-usage-cell'); return c && /\\$20\\.00/.test(c.title) && /: 35%/.test(cell?.innerHTML || '') ? { mark: c.__vsMark || null, title: c.title, aria: c.getAttribute('aria-label') } : null; })()`), 25000, 500);
    check('the open roster PATCHES E\'s credits chip from the poll: the same node (marked before the repaint) now says $20.00 in title + aria-label, while the cell beside it repainted', gateOf(marked) && !!patched && patched.mark === 'kept' && patched.aria === patched.title, { marked, patched });
    eCur.spend = { used: 12.5, limit: 50 }; eCur.fiveHour.utilization = 0.1; eCur.fetchedAt = Date.now(); fs.writeFileSync(eFile, JSON.stringify(eCur));
    const eBack = await until(async () => evalJs(`(() => { const c = ${eChipSel}; return c && /\\$12\\.50/.test(c.title) ? 1 : 0; })()`), 25000, 500);
    check('…and back to $12.50 when the disk does', !!eBack);
  }

  // ── the ≤340px pill: the tightest bucket's percentage + ITS compact eta ──
  console.log('§2 below 340px the pill shows the tightest bucket and its countdown');
  await evalJs(`(() => { app.sidebar.el.style.width = '384px'; app.sidebar._applySidebarLayoutWidth?.(); return 1; })()`);
  await sleep(500);
  const narrow = await evalJs(ROWS(LOCAL));
  const na = byId(narrow, A.id), nb = byId(narrow, B.id);
  check('pill mode: the donut cluster is hidden and the pill shown (the swap is intact)', gateOf(narrow.every((r) => !r.clusterVisible)) && gateOf(na.miniVisible) && verdictOf(nb.miniVisible));
  check(`Member A's pill = the tightest bucket (Fa 96%) + its compact eta ("${na.miniText}")`, verdictOf(/^Fa 96% · 3d$/.test((na.miniText || '').trim())), na.miniText);
  check(`Member B's pill carries no countdown (empty windows): "${nb.miniText}"`, verdictOf(/^(5h|7d) 0%$/.test((nb.miniText || '').trim())), nb.miniText);
  const nd = byId(narrow, AD.id), ne = byId(narrow, AE.id);
  check('pill mode: the per-account label is inside the hidden cluster, but the pill\'s tooltip carries it (D: next reset ≈ 40m; E: usable again ≈ 20h)', !nd.next.visible && gateOf(/next reset in (39|40)m/.test(nd.miniTitle || '')) && verdictOf(/usable again in (20h0m|19h5\dm)/.test(ne.miniTitle || '')), [nd.miniTitle, ne.miniTitle]);
  check('pill mode: the row highlight survives the swap (D and A still marked)', gateOf(nd.soon) && gateOf(byId(narrow, A.id).soon) && !ne.soon, narrow.map((r) => [r.name, r.soon]));
  await evalJs(`(() => { app.sidebar.el.style.width = ''; app.sidebar._applySidebarLayoutWidth?.(); return 1; })()`);

  // ── 375×667: the mobile modal — under the DEFAULT font and under a WIDE one ──
  // The Actions runner has no Noto/Cantarell: `system-ui, sans-serif` there
  // resolves to DejaVu Sans, ~10 % wider, and the identity line + the 12.5ch
  // label cell overflowed a 375 px phone (red on every mirror run since
  // 2.369.75 while every developer box was green). The phone leg now runs
  // twice; the wide pass SKIPs with a reason when DejaVu Sans is not installed.
  const hasDejaVu = (() => { try { return /DejaVu Sans/.test(execSync('fc-list : family', { encoding: 'utf8' })); } catch { return false; } })();
  for (const font of [null, 'DejaVu Sans']) {
  if (font && !hasDejaVu) { console.log('  SKIP: the wide-font control needs DejaVu Sans on this machine (fc-list)'); continue; }
  console.log(`§3 at 375×667 the roster (the Agents modal on a phone) keeps its layout and the same rule${font ? ' — WIDE FONT CONTROL: ' + font : ''}`);
  const fontScript = font ? await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = "*, html, body, .dialog, button, select, input { font-family: '${font}', sans-serif !important; }"; document.head.appendChild(st); });` }) : null;
  await cdp('Emulation.setDeviceMetricsOverride', { width: 375, height: 667, deviceScaleFactor: 2, mobile: true });
  await openPage();
  if (font) check(`the wide-font control is in force (body font-family starts with "${font}")`, verdictOf(await evalJs(`getComputedStyle(document.body).fontFamily.startsWith('"${font}"') || getComputedStyle(document.body).fontFamily.startsWith("${font}")`)), await evalJs('getComputedStyle(document.body).fontFamily'));
  check('the page came up in mobile mode', verdictOf(await evalJs('app.isMobile === true')));
  await evalJs(`(() => { app._showAgentsDialog(); return 1; })()`);
  const MODAL = `document.querySelector('#agents-dialog-overlay .agents-dialog-body .agents-machine-sec[data-host=""]')`;
  const mrows = await until(async () => { const r = await evalJs(ROWS(MODAL)); return r && byId(r, A.id)?.cols?.length === 3 ? r : null; }, 20000, 300);
  check('the Agents modal renders the roster on the phone', !!mrows, mrows && mrows.map((r) => [r.name, r.cols.length]));
  if (mrows) {
    const ma = byId(mrows, A.id), mb = byId(mrows, B.id);
    const geom = await evalJs(`(() => { const dlg = document.querySelector('#agents-dialog-overlay .dialog'); const body = dlg.querySelector('.dialog-body'); const rowsEl = [...document.querySelectorAll('#agents-dialog-overlay .agents-machine-sec[data-host=""] .acct-key-row')]; const secEl = document.querySelector('#agents-dialog-overlay .agents-machine-sec[data-host=""]'); const secL = secEl ? secEl.getBoundingClientRect().left : 0; const widest = secEl ? [...secEl.querySelectorAll('*')].map((el) => { const r = el.getBoundingClientRect(); return { el, right: r.right - secL, w: r.width }; }).filter((x) => x.w > 0).sort((a, b) => b.right - a.right).slice(0, 3).map((x) => x.el.tagName.toLowerCase() + '.' + (x.el.className && x.el.className.toString().split(' ')[0] || '') + '@' + Math.round(x.right) + 'w' + Math.round(x.w) + (x.el.textContent ? ':' + x.el.textContent.trim().slice(0, 18) : '')).join(' | ') : null; const rowW = rowsEl.length ? Math.max(...rowsEl.map((r) => r.scrollWidth)) + ' (' + rowsEl.map((r) => [...r.children].map((c) => c.className.split(' ')[0] + ':' + Math.round(c.getBoundingClientRect().width)).join('+')).sort((x, y) => y.length - x.length)[0] + ')' : null; return { rowW, widest, secOverflowX: secEl && getComputedStyle(secEl).overflowX, dlgW: dlg.getBoundingClientRect().width, vw: innerWidth, dlgScrollW: dlg.scrollWidth, dlgClientW: dlg.clientWidth, bodyScrollW: body.scrollWidth, bodyClientW: body.clientWidth, sec: (() => { const s = ${MODAL}; return s ? { scrollW: s.scrollWidth, clientW: s.clientWidth } : null; })() }; })()`);
    check(`the modal fits the phone (dialog ${geom.dlgW.toFixed(0)} of ${geom.vw}) and the roster section has no sideways overflow of its own (${geom.sec && geom.sec.scrollW}/${geom.sec && geom.sec.clientW}; body ${geom.bodyScrollW}/${geom.bodyClientW}; widest row ${geom.rowW}; rightmost ${geom.widest})`, geom.dlgW <= geom.vw && !!geom.sec && geom.sec.scrollW <= geom.sec.clientW + 1, geom);
    // THE PHONE ROW'S FOLD (lane phone-roster-fold — nightly380, B-7671): the INSTALLED shape's Codex row has four actions
    // (Re-check · Log in · Update · Rules & checks: its scratch HOME has no codex login) — at most three stand inline, the
    // rest are the «…»'s; the strip ends inside the section
    const strips = await evalJs(STRIPS(MODAL)), cx = strips && strips.find((r) => r.name === 'Codex');
    check(`phone: no status row shows more than three buttons inline (${JSON.stringify(strips && strips.map((r) => [r.name, r.inline.length, r.folded.length, r.more]))})`, !!strips && strips.length >= 2 && verdictOf(strips.every((r) => r.inline.length <= 3)), strips);
    check(`phone: the Codex row's four actions fold beyond three — ${cx && cx.inline.join(' · ')} + «…» (${cx && cx.folded.join(', ')}); the strip ends inside the section (${cx && cx.right}/${cx && cx.secW})`, !!cx && cx.inline.length + cx.folded.length === 4 && cx.inline.length <= 3 && gateOf(cx.more) && gateOf(cx.moreSvg) && cx.moreName === 'More actions' && gateOf(cx.folded.includes('Rules & checks')) && gateOf(cx.inline.includes('Log in')) && cx.right <= cx.secW + 1, cx);
    if (font) {
      // CONTROL (the base's row) ON THE ROW IT NAMES — the Codex row, found by its name as §6 does (the FIRST row with a «…» was the
      // Codex row only while the modal's body stood 380 px: since B-16ab's `min(380px, 100%)` the section is the dialog's width and the
      // three-button row before Codex folds one button too). Every folded button put back inline and the «…» hidden: the harm shows
      // where it lives — the row's own scroll width past its client width, or the strip's right edge past the section's content edge
      // (§6's width control); the section's own scroll width is printed, not judged (a row absorbs its overflow)
      const ctl = await evalJs(`(() => { const sec = ${MODAL}; const row = sec && [...sec.querySelectorAll('.ob-backend:not(.acct-section)')].find((r) => (r.querySelector('b') || {}).textContent === 'Codex'); const a = row && row.querySelector(':scope > .agent-actions'); if (!a) return null; const folded = [...a.querySelectorAll(':scope > .bar-folded')], more = a.querySelector(':scope > .row-more'); folded.forEach((b) => b.classList.remove('bar-folded')); if (more) more.style.display = 'none'; const out = { inline: a.querySelectorAll(':scope > button:not(.row-more)').length, rowScrollW: row.scrollWidth, rowClientW: row.clientWidth, right: Math.round(a.getBoundingClientRect().right - sec.getBoundingClientRect().left), secW: sec.clientWidth, secScrollW: sec.scrollWidth }; folded.forEach((b) => b.classList.add('bar-folded')); if (more) more.style.display = ''; return out; })()`);
      check(`CONTROL: the Codex row with all ${ctl && ctl.inline} buttons back inline and no «…» overflows under the wide font (row ${ctl && ctl.rowScrollW}/${ctl && ctl.rowClientW}, strip ${ctl && ctl.right}/${ctl && ctl.secW}; the section ${ctl && ctl.secScrollW}/${ctl && ctl.secW}) — the fold is load-bearing`, !!ctl && ctl.inline === 4 && (ctl.rowScrollW > ctl.rowClientW + 1 || ctl.right > ctl.secW + 1), ctl);
    }
    // THE MODAL'S BODY (was this suite's «honest boundary»: `.dialog.agents-dialog .agents-dialog-body { min-width: 380px }` made the BODY wider than the 345px dialog on a 375px phone, clipped by .dialog's overflow:hidden): CURED by B-16ab (2026-11-20) — the floor is `min(380px, 100%)`, so the body never stands wider than the dialog. A dialog that scrolls sideways here is NEW — the note below says so if it happens (the drawn proof of the rule: test-fit-390-chrome ②).
    if (geom.dlgScrollW > geom.dlgClientW) console.log(`  NOTE (NEW since B-16ab's min(380px, 100%) body floor): the Agents modal's dialog scrolls sideways on a ${geom.vw}px phone (dialog ${geom.dlgW.toFixed(0)}px, scroll ${geom.dlgScrollW}/${geom.dlgClientW})`);
    const musage = mrows.filter((r) => r.cols.length > 0);
    const mode = ma.clusterVisible ? 'donut' : ma.miniVisible ? 'pill' : 'none';
    check(`the ≤768px roster shows exactly one of the two usage forms per usage row (here: ${mode})`, mode !== 'none' && musage.length === 6 && verdictOf(musage.every((r) => (r.clusterVisible ? 1 : 0) + (r.miniVisible ? 1 : 0) === 1)), mrows.map((r) => [r.name, r.clusterVisible, r.miniVisible]));
    check('phone: the two soonest rows (D, A) are highlighted here too', gateOf(byId(mrows, AD.id)?.soon) && gateOf(byId(mrows, A.id)?.soon) && mrows.filter((r) => r.soon).length === 2, mrows.map((r) => [r.name, r.soon]));
    if (mode === 'donut') {
      check('phone/donut: Member A carries the same three labels', ma.cols.map((x) => x.eta).join(' ') === expectA.join(' '), ma.cols.map((x) => x.eta));
      check('phone/donut: Member B carries none', verdictOf(mb.cols.every((x) => x.eta === null)));
      check(`phone/donut: row heights equal and ≤ 45 px (${musage.map((r) => r.rowH.toFixed(1)).join(' / ')})`, Math.max(...musage.map((r) => r.rowH)) - Math.min(...musage.map((r) => r.rowH)) < 0.5 && ma.rowH <= 45);
    } else {
      check(`phone/pill: Member A's pill = "Fa 96% · 3d" ("${ma.miniText}")`, verdictOf(/^Fa 96% · 3d$/.test((ma.miniText || '').trim())), ma.miniText);
      check('phone/pill: Member B\'s pill has no countdown', verdictOf(/^(5h|7d) 0%$/.test((mb.miniText || '').trim())), mb.miniText);
      check(`phone/pill: row heights ≤ 45 px (${musage.map((r) => r.rowH.toFixed(1)).join(' / ')})`, verdictOf(musage.every((r) => r.rowH <= 45)));
    }
    check('phone: the row-level countdown line is gone here too', verdictOf(mrows.every((r) => !r.resetLine)));
    // SHRINK PRIORITY (2.369.129, owner "完全看不到账号名称了"): under pressure the ident
    // (email) ellipsizes first and the NAME keeps its full text — .128 had it the other
    // way round and every name in the modal collapsed to one letter.
    const prio = await evalJs(`(() => { const sec = ${MODAL}; const row = sec && sec.querySelector('.acct-key-row[data-id="${AD.id}"]'); if (!row) return null; const name = row.querySelector('.acct-key-name'), tail = row.querySelector('.acct-key-tail'); if (!name || !tail) return null; const savedTail = tail.textContent; tail.textContent = 'a.very.long.identity.address.for.pressure@subdomain.example-organization.com'; const m = () => ({ nameFull: name.scrollWidth <= name.clientWidth + 1, nameW: Math.round(name.getBoundingClientRect().width), tailCut: tail.scrollWidth > tail.clientWidth + 1, tailW: Math.round(tail.getBoundingClientRect().width), lineW: Math.round(row.querySelector('.acct-key-line').getBoundingClientRect().width) }); const line = row.querySelector('.acct-key-line'); const fixed = m(); /* 2.369.131: usage rows put the ident on its OWN line (grid), so the .128 weights alone no longer crush the name — the control re-creates the .128 shape: one flex line + the .128 weights */ line.style.display = 'flex'; name.style.flexShrink = '4'; tail.style.flexShrink = '1'; const swapped = m(); line.style.display = ''; name.style.flexShrink = ''; tail.style.flexShrink = ''; tail.textContent = savedTail; return { fixed, swapped, name: name.textContent, twoLines: Math.abs(tail.getBoundingClientRect().top - name.getBoundingClientRect().top) > 6 }; })()`);
    check(`phone: under a 70-char ident the NAME "${prio && prio.name}" keeps its full text and the ident is the one that ellipsizes (${JSON.stringify(prio && prio.fixed)})`, !!prio && gateOf(prio.fixed.nameFull) && verdictOf(prio.fixed.tailCut), prio);
    check(`NEGATIVE CONTROL: the .128 shape (one flex line, name 4 / tail 1) crushes the same name (${JSON.stringify(prio && prio.swapped)})`, !!prio && !prio.swapped.nameFull, prio);
    check('a usage row shows the ident on its OWN line under the name (2.369.131, owner: "把 email 放到第二行") — the name never competes with it', !!prio && prio.twoLines === true, prio);
    // THE RUNNER'S SHAPE (2.369.128): an npm-installed claude puts the ephemeral-install warning row in this section,
    // quoting an 80+ char install PATH — one unbreakable token that made the row 357 px in a 352 px section (the last
    // mirror red since 2.369.75). Inject the product's own row shape here so every machine exercises it.
    const eph = await evalJs(`(() => { const sec = ${MODAL}; const left = sec && sec.querySelector('.ob-backend .ob-backend-id'); if (!left) return null; /* the product appends the warning row to the status row's LEFT column (manage-agents.js: left.className = 'ob-backend-id') */ const row = document.createElement('div'); row.className = 'ob-cli-ephemeral'; row.innerHTML = '<span class="usage-warn">⚠ Installed in a system location (/opt/hostedtoolcache/node/22.19.0/x64/lib/node_modules/@anthropic-ai/claude-code/cli.js) — in containerized deployments, updates to it are lost when the container is rebuilt.</span>'; const b = document.createElement('button'); b.className = 'agent-btn'; b.textContent = 'Install persistent copy'; row.appendChild(b); left.appendChild(row); const r = row.getBoundingClientRect(); const span = row.querySelector('.usage-warn'); const cs = getComputedStyle(span); const secL = sec.getBoundingClientRect().left; const rightmost = [...sec.querySelectorAll('*')].map((el) => ({ el, right: el.getBoundingClientRect().right - secL, w: el.getBoundingClientRect().width })).filter((x) => x.w > 0).sort((x, y) => y.right - x.right).slice(0, 3).map((x) => x.el.tagName.toLowerCase() + '.' + (x.el.className && x.el.className.toString().split(' ')[0] || '') + '@' + Math.round(x.right) + 'w' + Math.round(x.w)).join(' | '); return { rowW: Math.round(r.width), rowRight: Math.round(r.right - secL), leftW: Math.round(left.getBoundingClientRect().width), leftClass: left.className, spanW: Math.round(span.getBoundingClientRect().width), spanScrollW: span.scrollWidth, wrap: cs.overflowWrap + '/' + cs.wordBreak + '/' + cs.whiteSpace, secScrollW: sec.scrollWidth, secClientW: sec.clientWidth, rightmost }; })()`);
    check(`phone: the ephemeral-install warning row (an unbreakable 80+ char path) wraps inside the section — no sideways overflow (${JSON.stringify(eph)})`, !!eph && eph.secScrollW <= eph.secClientW + 1 && eph.rowRight <= eph.secClientW + 1, eph);
    const ephNeg = await evalJs(`(() => { const sec = ${MODAL}; const span = sec && sec.querySelector('.ob-cli-ephemeral .usage-warn'); if (!span) return null; const saved = span.textContent; span.textContent = '⚠ Installed in a system location (' + '/opt/hostedtoolcache/node/22.19.0/x64/lib/node_modules/@anthropic-ai/claude-code/'.repeat(3) + 'cli.js) — lost on rebuild.'; const withRule = { secScrollW: sec.scrollWidth, secClientW: sec.clientWidth }; span.style.overflowWrap = 'normal'; span.style.wordBreak = 'normal'; const out = { withRule, secScrollW: sec.scrollWidth, secClientW: sec.clientWidth }; span.style.overflowWrap = ''; span.style.wordBreak = ''; span.textContent = saved; return out; })()`);
    check(`NEGATIVE CONTROL: a 240-char unbreakable path fits WITH the wrap rule (${ephNeg && ephNeg.withRule && ephNeg.withRule.secScrollW}/${ephNeg && ephNeg.withRule && ephNeg.withRule.secClientW}) and overflows the section with it removed (${ephNeg && ephNeg.secScrollW}/${ephNeg && ephNeg.secClientW}) — the CSS is load-bearing under any font`, !!ephNeg && ephNeg.withRule.secScrollW <= ephNeg.withRule.secClientW + 1 && ephNeg.secScrollW > ephNeg.secClientW + 1, ephNeg);
    await shot(font ? 'roster-375x667@2x-wide-font.png' : 'roster-375x667@2x.png');
  }
  if (fontScript) await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier: fontScript.identifier });
  }

  // ── §4 the DESKTOP roster under the wide font (the mirror's condition) ──
  // §1c is the leg the Actions mirror failed on every run: at 1200×800 under
  // DejaVu Sans the tail dropped under the name and the "· credits" tag left
  // the identity line (reproduced locally 2026-09-21 with VS_ROSTER_FONT). The
  // identity line no longer wraps (style.css .acct-key-line); this control
  // proves it under the wide font and SKIPs with a reason where DejaVu is absent.
  if (hasDejaVu) {
    console.log('§4 the 1200×800 rail roster under DejaVu Sans — the identity line holds the credits tag inline under a wide font');
    const wide = await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = "*, html, body, .dialog, button, select, input { font-family: 'DejaVu Sans', sans-serif !important; }"; document.head.appendChild(st); });` });
    await cdp('Emulation.setDeviceMetricsOverride', { width: 1200, height: 800, deviceScaleFactor: 2, mobile: false });
    await openPage();
    check('wide font in force on the desktop pass', verdictOf(await evalJs(`/DejaVu Sans/.test(getComputedStyle(document.body).fontFamily)`)), await evalJs('getComputedStyle(document.body).fontFamily'));
    // the rail item TOGGLES its panel and §1's choice persisted across the reload — open only when the section has no geometry yet
    await evalJs(`(() => { app.sidebar.toggle(true); return 1; })()`);
    for (let i = 0; i < 4; i++) { const w = await evalJs(`(() => { const sec = ${LOCAL}; return sec ? sec.clientWidth : 0; })()`); if (w > 0) break; await evalJs(`(() => { const it = document.querySelector('.rail-item[data-rail="agents"]'); if (!it) throw new Error('no agents rail item'); it.click(); return 1; })()`); await sleep(400); }
    await evalJs(`(() => { app.sidebar.el.style.width = '504px'; app.sidebar._applySidebarLayoutWidth?.(); return 1; })()`);
    const wrows = await until(async () => { const r = await evalJs(ROWS(LOCAL)); return r && byId(r, A.id)?.cols?.length === 3 && byId(r, AD.id)?.clusterVisible ? r : null; }, 20000, 300); // the same readiness §1 waits for (A has three donuts, D two): donut mode + laid out (a credits tag exists before the panel has any geometry)
    if (!wrows) { const dbg = await evalJs(`(() => { const sec = ${LOCAL}; const r = (${ROWS(LOCAL)}); return { sec: !!sec, secW: sec && sec.clientWidth, isMobile: app.isMobile, sidebarW: app.sidebar.el.getBoundingClientRect().width, rows: r && r.map((x) => [x.name, x.cols.length, x.clusterVisible, x.miniVisible]) }; })()`); console.log('  §4 DEBUG: ' + JSON.stringify(dbg)); }
    const wd = wrows && byId(wrows, AD.id);
    const we = wrows && byId(wrows, AE.id);
    check(`wide font: Members D and E keep their credits chip INLINE with the name and left of the usage cell (rowH ${wd && wd.rowH && wd.rowH.toFixed(1)}, clusterRight ${wd && wd.clusterRight}, tailLine ${wd && wd.credits && wd.credits.tailLine})`, verdictOf([wd, we].every((r) => !!r && !!r.credits && r.credits.visible && r.credits.tailLine === true && r.extraLine === false && r.credits.right <= r.credits.cellLeft + 0.5)), [wd, we]);
    const wsec = await evalJs(`(() => { const sec = ${LOCAL}; return sec ? { scrollW: sec.scrollWidth, clientW: sec.clientWidth } : null; })()`);
    check(`wide font: the roster section has no sideways overflow (${wsec && wsec.scrollW}/${wsec && wsec.clientW})`, !!wsec && wsec.clientW > 100 && wsec.scrollW <= wsec.clientW + 1, wsec);
    await shot('roster-1200x800-wide-font.png');
    await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier: wide.identifier });
  } else console.log('  SKIP: §4 needs DejaVu Sans on this machine (fc-list)');
  // ── §5 THE CREDITS CHIP IN zh (2.369.189 — the owner's language): 按量 + the icon, the zh sentence
  // in title + aria-label, the chip's rect inside the row, the next-usable columns still straight ──
  console.log('§5 the roster in zh — the credits chip reads 按量 beside the money icon, inside the row, the columns intact');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1200, height: 800, deviceScaleFactor: 2, mobile: false });
  await openPage();
  await evalJs(`(() => { localStorage.setItem('vibespace.lang', 'zh'); return 1; })()`);
  await openPage();
  check('the page is in zh', gateOf(await evalJs(`document.querySelector('.rail-item[data-rail="agents"]') ? true : false`)) && verdictOf(await evalJs(`localStorage.getItem('vibespace.lang') === 'zh'`)));
  await evalJs(`(() => { app.sidebar.toggle(true); return 1; })()`);
  for (let i = 0; i < 4; i++) { const w = await evalJs(`(() => { const sec = ${LOCAL}; return sec ? sec.clientWidth : 0; })()`); if (w > 0) break; await evalJs(`(() => { const it = document.querySelector('.rail-item[data-rail="agents"]'); if (!it) throw new Error('no agents rail item'); it.click(); return 1; })()`); await sleep(400); }
  await evalJs(`(() => { app.sidebar.el.style.width = '504px'; app.sidebar._applySidebarLayoutWidth?.(); return 1; })()`);
  const zrows = await until(async () => { const r = await evalJs(ROWS(LOCAL)); return r && byId(r, A.id)?.cols?.length === 3 && byId(r, AE.id)?.credits && byId(r, AD.id)?.clusterVisible ? r : null; }, 20000, 300);
  const zd = zrows && byId(zrows, AD.id), ze = zrows && byId(zrows, AE.id);
  check('zh: D and E wear the chip with the money icon and the word 按量 (never the old sentence 正在使用付费溢出额度 / 按量信用额度)', !!zd && !!ze && gateOf([zd, ze].every((r) => r.credits.hasIcon && r.credits.word === '按量' && r.credits.text === '按量')) && !zrows.some((r) => /正在使用付费溢出额度|按量信用额度/.test(r.credits ? r.credits.text : '')), zrows && zrows.map((r) => [r.name, r.credits && r.credits.text]));
  check('zh: E\'s title AND aria-label = the zh sentence with the money; D\'s = the zh pay-per-use sentence', !!ze && gateOf(/^正在使用付费溢出额度——/.test(ze.credits.title)) && gateOf(/\$12\.50 \/ \$50\.00/.test(ze.credits.title)) && ze.credits.aria === ze.credits.title && !!zd && gateOf(/^此组织已启用额外用量/.test(zd.credits.title)) && zd.credits.aria === zd.credits.title, [ze && ze.credits.title, zd && zd.credits.title]);
  check('zh: each chip lies inside its row, centred on the name line and LEFT of the usage cell', verdictOf([zd, ze].every((r) => r && r.credits.left >= r.credits.rowL - 0.5 && r.credits.right <= r.credits.rowR + 0.5 && r.credits.right <= r.credits.cellLeft + 0.5 && r.credits.tailLine)), [zd && zd.credits, ze && ze.credits]);
  const zu = (zrows || []).filter((r) => r.cols.length > 0);
  const zNext = zu.map((r) => r.next.right), zAge = zu.map((r) => r.ageRight);
  check(`zh: the next-usable column is not pushed — the label cells' right edges (spread ${zNext.length ? (Math.max(...zNext) - Math.min(...zNext)).toFixed(1) : '?'}px) and the age cells' (spread ${zAge.length ? (Math.max(...zAge) - Math.min(...zAge)).toFixed(1) : '?'}px) are aligned ±1px over ${zu.length} rows, E's included`, zu.length === 6 && Math.max(...zNext) - Math.min(...zNext) <= 1 && Math.max(...zAge) - Math.min(...zAge) <= 1, zu.map((r) => [r.name, r.next.right, r.ageRight]));
  if (SHOTS && ze) { const r = await cdp('Page.captureScreenshot', { format: 'png', clip: { x: Math.max(0, ze.credits.rowL - 4), y: Math.max(0, ze.credits.rowT - 60), width: Math.min(560, ze.credits.rowR - ze.credits.rowL + 8), height: 150, scale: 1 } }); fs.writeFileSync(path.join(SHOTS, 'roster-zh-credits-rows.png'), Buffer.from(r.data, 'base64')); }
  await shot('roster-1200x800-zh.png');
  await evalJs(`(() => { localStorage.removeItem('vibespace.lang'); return 1; })()`);

  // §5 THE LOGIN CHIP IS NEVER CROWDED OUT (2.369.212, owner: "这个登陆过期提示会被备注抢占位置导致
  // 看不到" — the extras line was one nowrap ellipsis line, note first, chip LAST). Under the
  // runner's DejaVu Sans, zh / ja / en × the three rail widths + the Manage agents modal + 390 px:
  // the chip's right edge stays inside its row's content box, its text is not truncated, its
  // middle AND its end are hit-testable (an ancestor's clip would hide them), it re-logs THIS
  // account; when the line is short, the NOTE is what truncates. CONTROL: the old order + CSS.
  console.log('§5 a 24-character note + a login ending in 13 h: the chip stays whole, the note truncates (zh/ja/en × 504/384/304 + modal + 390 px, DejaVu Sans)');
  if (!hasDejaVu) console.log('  SKIP: §5 measures under the runner\'s DejaVu Sans, absent here (fc-list)');
  else {
    const dv = await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = "*, html, body, .dialog, button, select, input { font-family: 'DejaVu Sans', sans-serif !important; }"; document.head.appendChild(st); });` });
    const LC = (root) => `(() => {
      const root = ${root}; const row = root && root.querySelector('.acct-key-row[data-id="${AG.id}"]'); if (!row) return null;
      row.scrollIntoView({ block: 'center' });
      const R = (el) => el.getBoundingClientRect(), cs = getComputedStyle(row), rr = R(row);
      const chip = row.querySelector('.acct-login-chip'); if (!chip) return { err: 'no chip' };
      const cr = R(chip), note = [...row.querySelectorAll('.acct-blocked-hint')].find((n) => n.getAttribute('title') === ${JSON.stringify(NOTE_G)});
      const box = note && (note.closest('.acct-extra-soft') || note.parentElement);
      const hit = (x) => { const e = document.elementFromPoint(x, cr.top + cr.height / 2); return !!(e && e.closest('.acct-login-chip') === chip); };
      return { contentR: rr.right - parseFloat(cs.paddingRight) - parseFloat(cs.borderRightWidth), chipR: cr.right, sw: chip.scrollWidth, cw: chip.clientWidth, text: chip.textContent,
        hitMid: hit(cr.left + cr.width / 2), hitEnd: hit(cr.right - 2), font: getComputedStyle(chip).fontFamily, chipOutside: !chip.closest('.acct-extra-soft'),
        chipFirst: !!note && !!(chip.compareDocumentPosition(note) & Node.DOCUMENT_POSITION_FOLLOWING),
        clips: !!box && box.scrollWidth > box.clientWidth + 0.5, noteR: note ? R(note).right : null, boxR: box ? R(box).right : null, rowTop: rr.top,
        // lane oat-chip-icon r3: the note's whole text is in the markup; how many of its characters the BOX shows (those
        // whose glyph ends inside the box — the box's own ellipsis hides the rest)
        noteText: note ? note.textContent : null, boxW: box ? box.clientWidth : 0,
        w26: (() => { const tn = note && [...note.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim()); if (!tn) return 0; const rg = document.createRange(); rg.setStart(tn, 0); rg.setEnd(tn, Math.min(26, tn.textContent.length)); return rg.getBoundingClientRect().width; })(),
        fullW: (() => { const tn = note && [...note.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim()); if (!tn) return 0; const rg = document.createRange(); rg.selectNodeContents(tn); return rg.getBoundingClientRect().width; })(),
        noteShown: (() => { const tn = note && [...note.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim()); if (!tn || !box) return 0;
          const rg = document.createRange(), right = R(box).right; let n = 0; for (let i = 0; i < tn.textContent.length; i++) { rg.setStart(tn, i); rg.setEnd(tn, i + 1); const b = rg.getBoundingClientRect(); if (b.width > 0 && b.right <= right + 0.5) n++; } return n; })() };
    })()`;
    const whole = (m) => !!m && !m.err && m.chipR <= m.contentR + 0.5 && m.sw <= m.cw + 0.5 && m.hitMid && m.hitEnd && /13/.test(m.text) && m.chipOutside && m.chipFirst && /^"?DejaVu Sans/.test(m.font);
    // lane oat-chip-icon r3: THE NOTE IS CUT BY ITS BOX ALONE — on every surface its whole text is in the markup; where the box
    // has room for more than 24 of its characters, more than 24 show; where the note is wider than the box, the box's own
    // ellipsis ends it. The room is the ROW's, not the rail's (at 504 px the usage column stands beside the row; at 304 px the
    // row folds it under the name — the width rungs — and the line is wider). CONTROL, on the first roomy surface: the old
    // 24-character slice written into the same note shows ≤ 24 and leaves the box nothing to clip.
    let ctlDone = false, roomyAll = 0;   // a worded chip leaves zh / en no surface with that room at ≤ 504 px (the usage column beside the row); ja has one
    const byBox = async (lang, where, m, root) => {
      const shown = m && typeof m.noteShown === 'number' ? m.noteShown - 2 : -1;   // «· » leads the note after a worded chip
      const roomy = !!m && m.w26 > 0 && m.boxW >= m.w26 + 14;
      check(`${lang} ${where}: the 60-character note is whole in the markup and its BOX decides — ${shown} of its characters shown in ${m ? m.boxW : '?'} px${roomy ? ' (room for more than 24)' : ''}${m && m.fullW > m.boxW + 0.5 ? ', the box\'s own ellipsis ending it' : ', all of it'}`,
        !!m && m.noteText === '· ' + NOTE_G && (!roomy || shown > 24) && (m.fullW <= m.boxW + 0.5 ? shown >= 60 : (gateOf(m.clips) && shown < 60)), m);
      if (roomy) roomyAll++;
      if (roomy && !ctlDone) {
        ctlDone = true;
        const find = `[...${root}.querySelector('.acct-key-row[data-id="${AG.id}"]').querySelectorAll('.acct-blocked-hint')].find((x) => x.getAttribute('title') === ${JSON.stringify(NOTE_G)})`;
        const was = await evalJs(`(() => { const n = ${find}; if (!n) return null; const w = n.textContent; n.textContent = '· ' + ${JSON.stringify(NOTE_G.slice(0, 24))} + '…'; return w; })()`);
        const mc = await evalJs(LC(root));
        check(`CONTROL (${where}): with the old 24-character slice in the markup the same row shows ≤ 24 of the note's characters and the box does not clip — the count decided, not the room`, was === '· ' + NOTE_G && !!mc && mc.noteShown - 2 <= 25 && !mc.clips, mc);
        await evalJs(`(() => { const n = ${find}; if (n) n.textContent = '· ' + ${JSON.stringify(NOTE_G)}; return 1; })()`);
      }
      return roomy;
    };
    const judge = (lang, where, m) => {
      check(`${lang} ${where}: the chip is whole inside its row (right ${m && m.chipR != null ? m.chipR.toFixed(1) : '?'} ≤ content ${m && m.contentR != null ? m.contentR.toFixed(1) : '?'}, scroll ${m && m.sw}/${m && m.cw}, mid+end hit-testable, before the note, DejaVu)`, verdictOf(whole(m)), m);
      check(`${lang} ${where}: if the line is short, the NOTE is what truncates (${m && m.clips ? 'clipped: note right ' + m.noteR.toFixed(1) + ' > box ' + m.boxR.toFixed(1) : 'nothing clipped'})`, !!m && (!m.clips || m.noteR > m.boxR - 0.5), m);
      return !!(m && m.clips);
    };
    for (const lang of ['zh', 'ja', 'en']) {
      let clipped = 0, roomy = 0;
      await cdp('Emulation.setDeviceMetricsOverride', { width: 1200, height: 800, deviceScaleFactor: 2, mobile: false });
      await openPage();
      await evalJs(`(() => { localStorage.setItem('vibespace.lang', '${lang}'); return 1; })()`);
      await openPage();
      await evalJs(`(() => { app.sidebar.toggle(true); return 1; })()`);
      for (let i = 0; i < 4; i++) { const w = await evalJs(`(() => { const sec = ${LOCAL}; return sec ? sec.clientWidth : 0; })()`); if (w > 0) break; await evalJs(`(() => { const it = document.querySelector('.rail-item[data-rail="agents"]'); if (!it) throw new Error('no agents rail item'); it.click(); return 1; })()`); await sleep(400); }
      for (const sbw of [504, 384, 304]) {
        await evalJs(`(() => { app.sidebar.el.style.width = '${sbw}px'; app.sidebar._applySidebarLayoutWidth?.(); return 1; })()`);
        await sleep(300);
        const m = await until(async () => evalJs(LC(LOCAL)), 20000, 300);
        if (judge(lang, `rail ${sbw}px`, m)) clipped++;
        if (await byBox(lang, `rail ${sbw}px`, m, LOCAL)) roomy++;
        if (SHOTS && lang === 'zh' && sbw === 384 && m) { const r = await cdp('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: Math.max(0, m.rowTop - 140), width: sbw, height: 300, scale: 2 } }); fs.writeFileSync(path.join(SHOTS, 'login-chip-zh.png'), Buffer.from(r.data, 'base64')); }
      }
      const relog = await evalJs(`(() => { const chip = ${LOCAL}.querySelector('.acct-key-row[data-id="${AG.id}"] .acct-login-chip'); if (!chip) return null;
        const own = Object.getOwnPropertyDescriptor(app, '_reloginSubscription'); let got = null; app._reloginSubscription = (id) => { got = id; };
        try { chip.click(); } finally { if (own) Object.defineProperty(app, '_reloginSubscription', own); else delete app._reloginSubscription; }
        return got; })()`);
      check(`${lang}: a click on the chip opens the re-login path for THIS account (${relog})`, relog === AG.id);
      if (lang === 'en') {
        // CONTROL: the shipped-before layout — note first, chip last, one nowrap ellipsis line.
        const ctl = await evalJs(`(() => { const row = ${LOCAL}.querySelector('.acct-key-row[data-id="${AG.id}"]'); const ex = row.querySelector('.acct-key-extra'), soft = ex.querySelector('.acct-extra-soft'), chip = ex.querySelector('.acct-login-chip');
          ex.innerHTML = soft.innerHTML + ' ' + chip.outerHTML; ex.style.cssText = 'display:block;flex-basis:100%;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap';
          for (const el of ex.children) el.style.cssText += ';max-width:none;white-space:nowrap'; return 1; })()`);
        const m = await evalJs(LC(LOCAL));
        check('CONTROL: under the OLD order + CSS the same row at 304px fails the census (the note eats the chip)', ctl === 1 && !whole(m), m);
      }
      await evalJs(`(() => { app.sidebar.el.style.width = ''; app.sidebar._applySidebarLayoutWidth?.(); app._showAgentsDialog({ forceModal: true }); return 1; })()`); // desktop: without forceModal it routes to the rail panel
      const MODAL5 = `document.querySelector('#agents-dialog-overlay .agents-dialog-body .agents-machine-sec[data-host=""]')`;
      { const mm = await until(async () => evalJs(LC(MODAL5)), 20000, 300); if (judge(lang, 'Manage agents modal', mm)) clipped++; if (await byBox(lang, 'Manage agents modal', mm, MODAL5)) roomy++; }
      await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
      await openPage();
      await evalJs(`(() => { app._showAgentsDialog(); return 1; })()`);
      { const mp = await until(async () => evalJs(LC(MODAL5)), 20000, 300); if (judge(lang, '390 px (phone modal)', mp)) clipped++; if (await byBox(lang, '390 px (phone modal)', mp, MODAL5)) roomy++; }
      check(`${lang}: the fixture is under real pressure — the note truncates on at least one surface (${clipped})`, clipped > 0);

    }
    check(`some real surface gives the 60-character note room for more than 24 of its characters, and they show (${roomyAll} surface(s) over zh / ja / en); the control ran there`, roomyAll > 0 && verdictOf(ctlDone));
    await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier: dv.identifier });
    await evalJs(`(() => { localStorage.removeItem('vibespace.lang'); return 1; })()`);
  }
  // ── §6 BOTH CLI SHAPES, ON A PHONE AND ON THE DESKTOP (lane phone-roster-fold — nightly380, B-7671; the suite judges both
  // shapes it injects, never the box's). INSTALLED (the main boot): en + zh at the 375 px phone (its section is 352 px) and at
  // a 320 px section — at most three buttons inline, the rest behind ONE «…» whose menu lists them by their words (44 px
  // rows, 16 px words), «Rules & checks» opens its own menu from the «…», Esc closes the menu and leaves the dialog; the
  // desktop modal keeps every button inline (no «…», no folded class). r2 — THE FOLD FOLLOWS THE TIER: the open dialog crosses
  // phone → desktop → phone (viewport-switch re-hosts the same element) and the desktop row is a fresh desktop's, byte for
  // byte; a desktop at 150 % crossing into the phone is measured under the zoom it still wears (rect ÷ uiScale); with the
  // device's text scaled up a 320 px section folds a THREE-button row by WIDTH. Then the hub re-boots over the same data/
  // with the NONE shape: the phone rows are the base's (Install · Re-check, nothing folded) at 352 and 320. r3 — A RENDER'S
// LISTENERS DIE WITH IT: a hidden surface (the rail panel of a collapsed sidebar, a minimized Agents window) re-rendered five
// times keeps its rows' tier listeners + row observers flat, and its end lets go of every one ──
  console.log('§6 both CLI shapes — beyond three a phone row folds into «…»; the desktop row keeps every button');
  const MODAL6 = `document.querySelector('#agents-dialog-overlay .agents-dialog-body .agents-machine-sec[data-host=""]')`;
  const openAgents = async ({ phone, lang }) => {
    await cdp('Emulation.setDeviceMetricsOverride', phone ? { width: 375, height: 667, deviceScaleFactor: 2, mobile: true } : { width: 1200, height: 800, deviceScaleFactor: 2, mobile: false });
    await openPage();
    await evalJs(`(() => { ${lang === 'zh' ? "localStorage.setItem('vibespace.lang', 'zh')" : "localStorage.removeItem('vibespace.lang')"}; return 1; })()`);
    await openPage();
    await evalJs(`(() => { app._showAgentsDialog({ forceModal: true }); return 1; })()`);
    await until(async () => evalJs(`(() => { const s = ${MODAL6}; return !!s && [...s.querySelectorAll('.ob-backend:not(.acct-section) b')].some((b) => b.textContent === 'Codex'); })()`), 20000, 300);
    await sleep(400); // two frames for the row's ResizeObserver verdict
    return evalJs(STRIPS(MODAL6));
  };
  const at320 = async () => { await evalJs(`(() => { const s = ${MODAL6}; if (s) s.style.width = '320px'; return 1; })()`); await sleep(300); const v = await evalJs(STRIPS(MODAL6)); await evalJs(`(() => { const s = ${MODAL6}; if (s) s.style.width = ''; return 1; })()`); await sleep(300); return v; };
  // the section's own scroll at 352 (§3's measure); at a 320 px section the ACCOUNT rows' own minimum (≈ 322 px, not this
  // lane's) may scroll it, so there each status row is judged: its strip ends inside the section and the row scrolls nothing
  const noSideways = (st, { section = true } = {}) => !!st && st.length >= 2 && st.every((r) => (!section || r.secScrollW <= r.secW + 1) && r.right <= r.secW + 1 && r.rowScrollW <= r.rowClientW + 1);
  // the viewport crosses the tier while the dialog stays open: settled = app.isMobile is the new tier AND the form stands in its
  // new host (the phone's sheet / the desktop's window — form-window re-hosts the same root, its id kept)
  const rotate = async ({ phone }) => {
    await cdp('Emulation.setDeviceMetricsOverride', phone ? { width: 375, height: 667, deviceScaleFactor: 2, mobile: true } : { width: 1200, height: 800, deviceScaleFactor: 2, mobile: false });
    const want = phone ? 'sheet' : 'window';
    const host = await until(async () => evalJs(`(() => { const o = document.getElementById('agents-dialog-overlay'); if (!o || app.isMobile !== ${phone}) return null; const h = o.classList.contains('form-sheet') ? 'sheet' : o.classList.contains('dialog-form') ? 'window' : null; return h === '${want}' ? h : null; })()`), 8000, 100);
    await sleep(400); // two frames for the row's verdict
    return { host: host || await evalJs(`(() => { const o = document.getElementById('agents-dialog-overlay'); return o ? o.className + ' · isMobile ' + app.isMobile : 'no dialog'; })()`), strips: await evalJs(STRIPS(MODAL6)) };
  };
  const rowJs = (name) => `[...${MODAL6}.querySelectorAll('.ob-backend:not(.acct-section)')].find((r) => (r.querySelector('b') || {}).textContent === ${JSON.stringify(name)})`;
  let phoneEn = null;
  for (const lang of ['en', 'zh']) {
    const st = await openAgents({ phone: true, lang }), cx = st && st.find((r) => r.name === 'Codex');
    if (lang === 'en') phoneEn = st;
    check(`${lang} · INSTALLED · 352: at most three buttons inline per row, the Codex row ${cx && cx.inline.length} + «…» (${cx && cx.folded.length} folded), no sideways overflow (${st && st.map((r) => r.right + '/' + r.secW).join(' ')})`, gateOf(noSideways(st)) && gateOf(st.every((r) => r.inline.length <= 3)) && !!cx && gateOf(cx.more) && cx.inline.length + cx.folded.length === 4 && cx.folded.length >= 1, st);
    await evalJs(`(() => { const sec = ${MODAL6}; const row = [...sec.querySelectorAll('.ob-backend:not(.acct-section)')].find((r) => (r.querySelector('b') || {}).textContent === 'Codex'); if (row) row.scrollIntoView({ block: 'center' }); return 1; })()`); await sleep(200);
    await shot(`roster-375-fold-${lang}.png`);
    const menu = await evalJs(`(async () => { const sec = ${MODAL6}; const row = [...sec.querySelectorAll('.ob-backend:not(.acct-section)')].find((r) => (r.querySelector('b') || {}).textContent === 'Codex'); const more = row && row.querySelector(':scope > .agent-actions > .row-more'); if (!more) return null; more.scrollIntoView({ block: 'center' }); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); more.click(); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); const m = document.querySelector('.context-menu.row-more-menu'); if (!m) return { open: false }; const mr = m.getBoundingClientRect(), br = more.getBoundingClientRect(), items = [...m.querySelectorAll('.context-menu-item')]; return { open: true, menus: document.querySelectorAll('.context-menu').length, items: items.map((i) => i.textContent), itemH: Math.min(...items.map((i) => i.getBoundingClientRect().height)), fontPx: Math.min(...items.map((i) => parseFloat(getComputedStyle(i).fontSize))), inView: mr.left >= 0 && mr.right <= innerWidth && mr.bottom <= innerHeight, below: mr.top >= br.bottom - 1 }; })()`);
    check(`${lang} · «…» opens ONE menu listing the folded buttons by their own words (${JSON.stringify(menu)}) — 44 px rows, 16 px words, under the «…», inside the viewport`, !!menu && gateOf(menu.open) && menu.menus === 1 && !!cx && JSON.stringify(menu.items) === JSON.stringify(cx.folded) && menu.itemH >= 44 && menu.fontPx >= 16 && gateOf(menu.inView) && verdictOf(menu.below), menu);
    await shot(`roster-375-fold-menu-${lang}.png`);
    if (lang === 'en') {
      // «Rules & checks» from the «…»: its own menu opens where the «…» is (a folded button has no box of its own)
      const rules = await evalJs(`(async () => { const m = document.querySelector('.context-menu.row-more-menu'); const it = m && [...m.querySelectorAll('.context-menu-item')].find((i) => i.textContent === 'Rules & checks'); if (!it) return null; it.click(); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); const c = document.querySelector('.context-menu'); const sec = ${MODAL6}; const more = [...sec.querySelectorAll('.agent-actions > .row-more')].pop(); if (!c || !more) return { open: false }; const cr = c.getBoundingClientRect(), br = more.getBoundingClientRect(); return { open: true, more: !!c.classList.contains('row-more-menu'), items: [...c.querySelectorAll('.context-menu-item')].map((i) => i.textContent).slice(0, 6), dx: Math.round(cr.left - br.left), dy: Math.round(cr.top - br.bottom) }; })()`);
      check(`en · the folded «Rules & checks» opens its checks menu from the «…» (${JSON.stringify(rules)})`, !!rules && gateOf(rules.open) && !rules.more && rules.items.length >= 1 && gateOf(rules.items.some((w) => /…$/.test(w))) && Math.abs(rules.dy - 4) <= 2, rules);
      await evalJs(`(() => { document.querySelectorAll('.context-menu').forEach((m) => m.remove()); const sec = ${MODAL6}; [...sec.querySelectorAll('.agent-actions > .row-more')].pop()?.click(); return 1; })()`); // ?. — the base's row (the mutant) has no «…»: its reds stay by name, the leg runs on
    }
    const menuOpen = await evalJs(`!!document.querySelector('.context-menu.row-more-menu')`); // no «…» (the base's row) ⇒ no Esc: it would close the dialog
    if (menuOpen) for (const type of ['keyDown', 'keyUp']) await cdp('Input.dispatchKeyEvent', { type, key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27, nativeVirtualKeyCode: 27 });
    check(`${lang} · Esc closes the «…» menu and leaves the Agents dialog open`, gateOf(menuOpen) && !!(await until(async () => evalJs(`!document.querySelector('.context-menu.row-more-menu') && !!${MODAL6}`), 3000, 100)), await evalJs(`({ wasOpen: ${menuOpen}, menu: !!document.querySelector('.context-menu.row-more-menu'), dialog: !!${MODAL6} })`));
    const st320 = await at320(), cx320 = st320 && st320.find((r) => r.name === 'Codex');
    check(`${lang} · INSTALLED · 320: at a 320 px section the verdict holds — at most three inline, no sideways overflow (Codex ${cx320 && cx320.inline.length} inline + ${cx320 && cx320.folded.length} folded; ${st320 && st320.map((r) => r.right + '/' + r.secW).join(' ')} — the WIDTH step is the scaled-text leg below)`, gateOf(noSideways(st320, { section: false })) && gateOf(st320.every((r) => r.inline.length <= 3)) && !!cx320 && gateOf(cx320.more) && cx320.inline.length <= (cx ? cx.inline.length : 3), st320);
    // THE FOLD FOLLOWS THE TIER (r2): the dialog stays open while the viewport crosses phone → desktop → phone; the desktop
    // row is judged against a fresh desktop open (`desk`, below)
    const rot = await rotate({ phone: false });
    await shot(`roster-rotated-desktop-${lang}.png`);
    const back = await rotate({ phone: true }), bcx = back.strips && back.strips.find((r) => r.name === 'Codex');
    check(`${lang} · rotated back to the phone on the open dialog: the row folds again — Codex ${bcx && bcx.inline.join(' · ')} + «…» (${bcx && bcx.folded.join(', ')}), at most three inline, no sideways overflow (host ${back.host})`, back.host === 'sheet' && gateOf(noSideways(back.strips)) && gateOf(back.strips.every((r) => r.inline.length <= 3)) && !!bcx && gateOf(bcx.more) && !!cx && JSON.stringify(bcx.inline) === JSON.stringify(cx.inline) && JSON.stringify(bcx.folded) === JSON.stringify(cx.folded), back);
    await shot(`roster-rotated-back-phone-${lang}.png`);
    const desk = await openAgents({ phone: false, lang }), dcx = desk && desk.find((r) => r.name === 'Codex');
    check(`${lang} · INSTALLED · desktop: every button inline, no «…», no folded class (Codex ${dcx && dcx.inline.length}: ${dcx && dcx.classes.join(' | ')}; strip bytes #${desk && desk.map((r) => r.h).join(' #')})`, !!desk && desk.length >= 2 && gateOf(desk.every((r) => !r.more && !r.foldedClass && r.folded.length === 0)) && !!dcx && dcx.inline.length === 4 && JSON.stringify(dcx.classes) === JSON.stringify(['agent-btn cli-recheck', 'agent-btn primary', 'agent-btn', 'agent-btn']), desk);
    await shot(`roster-desktop-modal-${lang}.png`);
    const rcx = rot.strips && rot.strips.find((r) => r.name === 'Codex');
    check(`${lang} · rotated to the DESKTOP on the open dialog: the base's inline bar, byte for byte — every button inline, no «…», no folded class, the strip bytes a fresh desktop open draws (#${rot.strips && rot.strips.map((r) => r.h).join(' #')} vs #${desk && desk.map((r) => r.h).join(' #')}; host ${rot.host})`, rot.host === 'window' && !!rot.strips && !!desk && rot.strips.length === desk.length && gateOf(rot.strips.every((r, i) => !r.more && !r.foldedClass && r.folded.length === 0 && r.h === desk[i].h)) && !!rcx && rcx.inline.length === 4, { rot, desk });
  }
  // THE ZOOM CASE (r2 — the division the fold's measure makes): a desktop at 150 % (body zoom 1.5: a button's rect is 1.5× its
  // layout px, the row's clientWidth is layout px) holds the dialog open and the viewport crosses into the phone. The class
  // settles (vs-viewport-class, 120 ms) BEFORE the UI scale steps back to 1 on the phone (250 ms): the row is measured under
  // the zoom it still wears, and rect ÷ uiScale keeps the fresh phone's verdict (a measure without the division caches 1.5×
  // widths and folds Update too — for good: the cache outlives the zoom). 150 %, not 125 %: at 125 % this row's three still fit.
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1200, height: 800, deviceScaleFactor: 2, mobile: false });
  await openPage();
  await evalJs(`(() => { localStorage.removeItem('vibespace.lang'); localStorage.setItem('vibespace.uiScale', '150'); return 1; })()`);
  await openPage();
  await evalJs(`(() => { app._showAgentsDialog({ forceModal: true }); return 1; })()`);
  await until(async () => evalJs(`(() => { const s = ${MODAL6}; return !!s && [...s.querySelectorAll('.ob-backend:not(.acct-section) b')].some((b) => b.textContent === 'Codex'); })()`), 20000, 300);
  await sleep(400);
  const zoomed = await evalJs(`(() => { window.__tierAt = null; addEventListener('vs-viewport-class', () => { window.__tierAt = { zoom: document.body.style.zoom, phone: app.isMobile }; }, { once: true }); return document.body.style.zoom; })()`);
  const zr = await rotate({ phone: true });
  await until(async () => evalJs(`document.body.style.zoom === ''`), 3000, 100); await sleep(400);
  const zs = await evalJs(STRIPS(MODAL6)), zat = await evalJs('window.__tierAt');
  check(`zoom: a desktop at 150 % (body zoom ${zoomed}) crossing into the phone is measured under the zoom it still wears (at the tier's signal ${JSON.stringify(zat)}) — rect ÷ uiScale keeps the fresh phone's verdict (${JSON.stringify(zs && zs.map((r) => [r.name, r.inline.length, r.folded.length]))} = ${JSON.stringify(phoneEn && phoneEn.map((r) => [r.name, r.inline.length, r.folded.length]))}; host ${zr.host})`, zoomed === '1.5' && !!zat && zat.zoom === '1.5' && zat.phone === true && zr.host === 'sheet' && !!zs && !!phoneEn && zs.length === phoneEn.length && gateOf(zs.every((r, i) => JSON.stringify(r.inline) === JSON.stringify(phoneEn[i].inline) && JSON.stringify(r.folded) === JSON.stringify(phoneEn[i].folded))) && verdictOf(noSideways(zs)), { zoomed, zat, zs, phoneEn });
  await evalJs(`(() => { localStorage.removeItem('vibespace.uiScale'); return 1; })()`);
  // A ROW THE WIDTH FOLDS (r2 — the browser's width step, not only the count's): the device's text scaled up (the strip's
  // buttons at 16 px for 12 — Android's largest text size) at a 320 px section. The Claude Code row holds THREE buttons, so
  // the count never folds it: the WIDTH folds what the row cannot hold into its «…», whose menu carries it. CONTROL: the same
  // row with every button back inline and no «…» overflows its row
  const bigText = await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = '.agent-actions > .agent-btn { font-size: 16px !important; }'; document.head.appendChild(st); });` });
  await openAgents({ phone: true, lang: 'en' });
  await evalJs(`(() => { const s = ${MODAL6}; if (s) s.style.width = '320px'; return 1; })()`); await sleep(400);
  const sw = await evalJs(STRIPS(MODAL6)), wrow = sw && sw.find((r) => r.inline.length + r.folded.length <= 3 && r.folded.length >= 1);
  const wmenu = wrow ? await evalJs(`(async () => { const row = ${rowJs(wrow ? wrow.name : '')}; const more = row && row.querySelector(':scope > .agent-actions > .row-more'); if (!more) return null; more.scrollIntoView({ block: 'center' }); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); more.click(); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); const m = document.querySelector('.context-menu.row-more-menu'); const out = m ? [...m.querySelectorAll('.context-menu-item')].map((i) => i.textContent) : null; return out; })()`) : null;
  await shot('roster-320-width-fold-menu-en.png');
  await evalJs(`(() => { document.querySelectorAll('.context-menu').forEach((m) => m.remove()); return 1; })()`);
  check(`width: the device's text scaled up at a 320 px section — the ${wrow && wrow.name} row holds ${wrow && wrow.inline.length + wrow.folded.length} buttons (the count folds none) and the WIDTH folds ${wrow && wrow.folded.join(', ')} into its «…», whose menu carries it (${JSON.stringify(wmenu)}); every strip inside its row (${sw && sw.map((r) => r.name + ' ' + r.inline.length + '+' + r.folded.length + ' ' + r.right + '/' + r.secW).join(' · ')})`, !!wrow && gateOf(wrow.more) && JSON.stringify(wmenu) === JSON.stringify(wrow.folded) && gateOf(noSideways(sw, { section: false })) && verdictOf(sw.every((r) => r.inline.length <= 3)), sw);
  const wctl = wrow ? await evalJs(`(() => { const sec = ${MODAL6}, row = ${rowJs(wrow ? wrow.name : '')}; const a = row && row.querySelector(':scope > .agent-actions'); if (!a) return null; const folded = [...a.querySelectorAll(':scope > .bar-folded')], more = a.querySelector(':scope > .row-more'); folded.forEach((b) => b.classList.remove('bar-folded')); if (more) more.style.display = 'none'; const out = { inline: a.querySelectorAll(':scope > button:not(.row-more)').length, rowScrollW: row.scrollWidth, rowClientW: row.clientWidth, right: Math.round(a.getBoundingClientRect().right - sec.getBoundingClientRect().left), secW: sec.clientWidth }; folded.forEach((b) => b.classList.add('bar-folded')); if (more) more.style.display = ''; return out; })()`) : null;
  check(`CONTROL: the same row with all ${wctl && wctl.inline} buttons back inline and no «…» overflows (row ${wctl && wctl.rowScrollW}/${wctl && wctl.rowClientW}, strip ${wctl && wctl.right}/${wctl && wctl.secW}) — the width step is load-bearing`, !!wctl && (wctl.rowScrollW > wctl.rowClientW + 1 || wctl.right > wctl.secW + 1), wctl);
  await evalJs(`(() => { const s = ${MODAL6}; if (s) s.style.width = ''; return 1; })()`);
  await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier: bigText.identifier });
  // A RENDER'S LISTENERS DIE WITH IT (r3 — the acceptor's probe): a HIDDEN surface re-rendered five times through the
  // accounts-updated door (_agentsRefreshHook) — the rail panel of a collapsed sidebar (display:none, still connected: a row
  // removed there gets no resize callback) and a minimized Agents window. Counted by the page: the window's vs-viewport-class
  // listeners (CDP DOMDebugger.getEventListeners, less the count before the rows were drawn) and the ResizeObservers that
  // watch a status row (the page's own ResizeObserver, wrapped at load to count what watches an .ob-backend) — FLAT across the
  // re-renders; the surface's end (the rail goes to another panel; the window's ✕) ⇒ 0
  const roWatch = await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `(() => { const RO = window.ResizeObserver, live = new Set(); window.__rowObservers = live; window.ResizeObserver = class extends RO { observe(el, o) { if (el && el.classList && el.classList.contains('ob-backend')) live.add(this); return super.observe(el, o); } unobserve(el) { live.delete(this); return super.unobserve(el); } disconnect() { live.delete(this); return super.disconnect(); } }; })();` });
  const tierListeners = async () => { const w = await cdp('Runtime.evaluate', { expression: 'window', objectGroup: 'leak' }); const r = await cdp('DOMDebugger.getEventListeners', { objectId: w.result.objectId }); await cdp('Runtime.releaseObjectGroup', { objectGroup: 'leak' }); return r.listeners.filter((l) => l.type === 'vs-viewport-class').length; };
  const leakRows = (root) => evalJs(`(() => { const r = ${root}; return r ? r.querySelectorAll('.ob-backend:not(.acct-section) > .agent-actions').length : -1; })()`);
  const liveCount = async (root) => ({ win: await tierListeners(), ro: await evalJs('window.__rowObservers ? window.__rowObservers.size : -1'), rows: await leakRows(root) });
  // one re-render, settled: the old rows left, as many rows stand again, the fills done
  const rerender = (root, n) => evalJs(`(async () => { const root = () => ${root}; const old = root() && root().querySelector('.ob-backend:not(.acct-section)'); if (!old || !app._agentsRefreshHook || !app._agentsRefreshHook()) return false; const t0 = Date.now(); const rows = () => (root() ? root().querySelectorAll('.ob-backend:not(.acct-section) > .agent-actions').length : -1); while ((old.isConnected || rows() < ${n}) && Date.now() - t0 < 15000) await new Promise((r) => setTimeout(r, 50)); await app._agentsFill; await new Promise((r) => setTimeout(r, 150)); return !old.isConnected && rows() === ${n}; })()`);
  const spell = (base, list) => list.map((c) => `${c.win - base}+${c.ro}`).join(' → ');
  const PANEL = `document.querySelector('.rail-panel-agents')`, WIN = `document.querySelector('#agents-dialog-overlay .agents-dialog-body')`;
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1200, height: 800, deviceScaleFactor: 2, mobile: false });
  await openPage();
  await evalJs(`(() => { localStorage.removeItem('vibespace.lang'); localStorage.setItem('vibespace.railItem', 'folders'); return 1; })()`);
  await openPage();
  const base = await tierListeners();
  await evalJs(`(() => { app.sidebar.toggle(true); const it = document.querySelector('.rail-item[data-rail="agents"]'); if (!it) throw new Error('no agents rail item'); it.click(); return 1; })()`);
  await until(async () => evalJs(`(() => { const s = document.querySelector('.rail-panel-agents .agents-machine-sec[data-host=""]'); return !!s && [...s.querySelectorAll('.ob-backend:not(.acct-section) b')].some((b) => b.textContent === 'Codex'); })()`), 20000, 300);
  await evalJs('app._agentsFill'); await sleep(400);
  const popen = await liveCount(PANEL);
  await evalJs(`(() => { app.sidebar.toggle(false); return 1; })()`); await sleep(300);
  const phidden = await evalJs(`(() => { const p = ${PANEL}; return !!p && p.isConnected && p.getBoundingClientRect().width === 0 && app.sidebar.el.classList.contains('rail-collapsed'); })()`);
  const pruns = [];
  for (let k = 0; k < 5; k++) { const done = await rerender(PANEL, popen.rows); pruns.push({ done, ...(await liveCount(PANEL)) }); }
  check(`a render's listeners die with it — the rail panel of a COLLAPSED sidebar (hidden: ${phidden}) re-rendered five times: its ${popen.rows} rows' tier listeners + row observers stay FLAT (${spell(base, [popen, ...pruns])})`, gateOf(phidden) && popen.rows >= 2 && popen.win - base === popen.rows && popen.ro === popen.rows && verdictOf(pruns.every((c) => c.done && c.win === popen.win && c.ro === popen.ro)), { base, popen, pruns });
  await evalJs(`(() => { app.sidebar._railGo('folders'); return 1; })()`); await sleep(300);
  const pend = await liveCount(PANEL);
  check(`…and the panel's end (the rail goes to another panel) lets go of every one (${spell(base, [pend])})`, pend.win === base && pend.ro === 0, { base, pend });
  await evalJs(`(() => { app._showAgentsDialog({ forceModal: true }); return 1; })()`);
  await until(async () => evalJs(`(() => { const s = ${MODAL6}; return !!s && [...s.querySelectorAll('.ob-backend:not(.acct-section) b')].some((b) => b.textContent === 'Codex'); })()`), 20000, 300);
  await evalJs('app._agentsFill'); await sleep(400);
  const wopen = await liveCount(WIN);
  const wmin = await evalJs(`(() => { const o = document.getElementById('agents-dialog-overlay'); const w = o && [...app.wm.windows.values()].find((x) => x.element.contains(o)); if (!w) return null; app.wm.minimize(w.id); return { minimized: !!w.isMinimized, hidden: getComputedStyle(w.element).display === 'none', connected: o.isConnected }; })()`);
  const wruns = [];
  for (let k = 0; k < 5; k++) { const done = await rerender(WIN, wopen.rows); wruns.push({ done, ...(await liveCount(WIN)) }); }
  check(`…the same for a MINIMIZED Agents window (${JSON.stringify(wmin)}): five re-renders, its ${wopen.rows} rows' count FLAT (${spell(base, [wopen, ...wruns])})`, !!wmin && gateOf(wmin.minimized) && gateOf(wmin.hidden) && gateOf(wmin.connected) && wopen.rows >= 2 && wopen.win - base === wopen.rows && wopen.ro === wopen.rows && verdictOf(wruns.every((c) => c.done && c.win === wopen.win && c.ro === wopen.ro)), { base, wopen, wmin, wruns });
  await evalJs(`(() => { const o = document.getElementById('agents-dialog-overlay'); const x = o && o.querySelector('.dialog-close'); if (x) x.click(); return 1; })()`); await sleep(300);
  const wend = { ...(await liveCount(WIN)), dialog: await evalJs(`!!document.getElementById('agents-dialog-overlay')`) };
  check(`…and its ✕ lets go of every one (${spell(base, [wend])}; dialog gone: ${!wend.dialog})`, !wend.dialog && wend.win === base && wend.ro === 0, { base, wend });
  await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier: roWatch.identifier });
  // the NONE shape: the hub re-boots over the same data/ with a login shell that finds no CLI
  { const old = srv; await new Promise((r) => { const t = setTimeout(() => { try { old.kill('SIGKILL'); } catch { } r(); }, 8000); old.once('exit', () => { clearTimeout(t); r(); }); old.kill('SIGTERM'); }); }
  srvShape = 'none'; bootServer();
  check('the hub re-boots with the NONE shape', verdictOf(await waitServer()));
  { const sh = await until(async () => { const v = await cliShape(); return shapeIs(v, 'none') ? v : null; }, 20000, 300);
    check(`THE FIXTURE'S SHAPE, never the box's: the hub's (scratch) login shell now finds no claude and no codex (${JSON.stringify(sh || await cliShape())})`, !!sh); }
  for (const lang of ['en', 'zh']) {
    const st = await openAgents({ phone: true, lang });
    check(`${lang} · NONE · 352: the rows are the base's — Install · Re-check, nothing folded, no «…», no sideways overflow (${JSON.stringify(st && st.map((r) => [r.name, r.inline.length, r.folded.length, r.more]))})`, gateOf(noSideways(st)) && gateOf(st.every((r) => !r.more && r.folded.length === 0 && r.inline.length <= 3)) && verdictOf(['Claude Code', 'Codex'].every((n) => (st.find((r) => r.name === n) || {}).inline?.length === 2)), st);
    if (lang === 'en') await shot('roster-375-none-en.png');
    const st320 = await at320();
    check(`${lang} · NONE · 320: still nothing folded and no sideways overflow (${st320 && st320.map((r) => r.right + '/' + r.secW).join(' ')})`, gateOf(noSideways(st320, { section: false })) && verdictOf(st320.every((r) => !r.more && r.folded.length === 0)), st320);
  }
  await evalJs(`(() => { localStorage.removeItem('vibespace.lang'); return 1; })()`);
  const realErrors = jsErrors.filter((e) => !/favicon|net::|Failed to load resource/.test(e));
  check('no JS errors', realErrors.length === 0, realErrors.slice(0, 5));
} catch (e) {
  failed++; console.error('  ✗ threw:', e.stack || e.message);
} finally {
  try { ws.close(); } catch {}
}
{ // B-1279 / B-442c (主开发 r12768, slice K6): what the hub started, ended by identity while the hub lives, judged
  const hubPid = srv ? srv.pid : null, first = endsOf([wt, home]), again = endsOf([wt, home]);
  check(`B-1279: what the hub started is ended by identity while the hub lives — the shared end over its roots named ${first.length} (the hub ${hubPid} ${first.includes(hubPid) ? 'among them' : 'NOT among them'}), and a second end finds ${again.length} standing${again.length ? ' (' + JSON.stringify({ first, again }) + ')' : ''}`, hubPid != null && first.includes(hubPid) && again.length === 0, JSON.stringify({ first, again }));
}
console.log(failed ? `\n${failed} FAILED` : '\nroster reset-eta test passed');
process.exit(failed ? 1 : 0);
