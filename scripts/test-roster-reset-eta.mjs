#!/usr/bin/env node
// WHEN EACH LIMIT STARTS OVER, ON THE ACCOUNT ROSTER — headless chrome against a worktree server (2026-09-14, owner: "想办法把每个
// 进度条的刷新时间都展示出来, 同时不能让画面太挤"; 2026-09-15: "一眼扫过去就能知道哪个账号马上要可用了, 把即将刷新的两个账号 highlight 一下").
// THE FORM IS THE OWNER'S OF 2026-12-30 (row B-6631): beside every ring the figure and, under it, the time to that limit's reset, coloured by
// its pressure from 80 % up; the two accounts whose limits come back soonest wear a thin green line left of the name (its reason in the
// tooltip and at the head of the «…»); a folded line keeps the time of the limit that stops the account.
//
// The fixture is DERIVED FROM THE CLOCK at seed time (now + 65 min / 15 h / 3.2 d) — never a calendar date — and carries the shapes the rule
// must refuse: an EMPTY window (`state:'empty'`, its reset slides — B-8b12; the boot seed hands a legacy cache file to the client verbatim, so
// the fixture states the field the write path stamps), a PASSED reset and a MISSING one; D the SOONEST reset, E BLOCKED (7d spent at 100 %: its
// sooner 5h is not the answer), F blocked for days. Verdicts are RENDERED geometry (computed style, getBoundingClientRect).
//   §1 the panel at 1200×800: the times, their colours, every ring of one limit at one x, rows of one height · §1b the green line, on D and A
//      alone, and the 30 s tick by an injected clock · §1c PAID OVERAGE (2.369.189, the owner on «正在使用付费溢出额度»: "这啥玩意啊 不如显示个钱的图标"):
//      in use = a sign with the money, allowed = a quiet line at the head of the «…» · §1d the 8 s poll brings the open roster up to date in place
//   §2 a narrow panel: one folded line an account, the time of what stops it kept on it
//   §3 the phone (375×667), in this box's font and in a wide one: the modal fits, a long path breaks · §4 the desktop under the wide font
//   §5 zh · §5b a NOTE of 60 characters beside a sign-in that ends in 13 h (2.369.212, owner: "这个登陆过期提示会被备注抢占位置导致看不到"):
//      both whole, in three languages and at each width; a press on the sign signs THIS account in
//   §6 a render's listeners die with it (a hidden panel, a minimized window) · with no program on this computer the cards install it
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
import { compactEta, fullEta } from '../src/lib/usage-eta.js';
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
// what the PURE rules say these times must read, derived from the SAME fixture: the five-hour one to the minute, the others as marks
const expectA = [fullEta(sec(seedAt + 65 * M) * 1000, seedAt), compactEta(sec(seedAt + 15 * H) * 1000, seedAt), compactEta(sec(seedAt + 3.2 * D) * 1000, seedAt)];
check('control: the pure rules read 1h5m / 15h / 3d off the fixture', /^1h[45]m$/.test(expectA[0]) && expectA.slice(1).join(' ') === '15h 3d', expectA);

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
  const R = (el) => el.getBoundingClientRect(), vis = (el) => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden' && R(el).width > 0;
  return [...root.querySelectorAll('.prog-card[data-program="claude"] .acct-key-row')].map((row) => {
    const rr = R(row), back = row.querySelector('.acct-back'), note = row.querySelector('.acct-note');
    return {
      id: row.dataset.id, name: (row.querySelector('.acct-key-name')?.textContent || '').replace(/\\s+/g, ' ').trim(), rowH: rr.height, noted: row.classList.contains('is-noted'), folds: getComputedStyle(row).getPropertyValue('--folds').trim() === '1',
      soon: !!row.__soon, tip: row.querySelector('.acct-key-name')?.title || '', soonWhy: row.__soon || '', back: vis(back) ? back.textContent.trim() : '',
      signs: [...row.querySelectorAll('.acct-flags .acct-flag')].filter(vis).map((b) => ({ f: b.dataset.f, text: b.textContent.trim(), tip: b.title, aria: b.getAttribute('aria-label'), icon: !!b.querySelector('svg'), color: getComputedStyle(b).color, left: R(b).left, right: R(b).right, overRings: [...row.querySelectorAll('.acct-donut-col')].filter(vis).some((c) => Math.min(R(c).right, R(b).right) - Math.max(R(c).left, R(b).left) > 1 && Math.min(R(c).bottom, R(b).bottom) - Math.max(R(c).top, R(b).top) > 1), inRow: R(b).left >= rr.left - 0.5 && R(b).right <= rr.right + 0.5 && R(b).top >= rr.top - 0.5 && R(b).bottom <= rr.bottom + 0.5 })),
      quiet: (row.__flags || []).filter((x) => x.quiet).map((x) => x.h), said: (row.__flags || []).map((x) => x.h), nameColor: getComputedStyle(row.querySelector('.acct-key-name')).color, nameMid: (R(row.querySelector('.acct-key-name')).top + R(row.querySelector('.acct-key-name')).bottom) / 2,
      cols: [...row.querySelectorAll('.acct-donut-col')].map((col) => { const d = col.querySelector('.acct-usage-donut'), e = col.querySelector('.acct-donut-eta'), p = col.querySelector('.acct-donut-pct'); return { of: col.dataset.w, label: d?.querySelector('span')?.textContent || col.querySelector('.acct-donut-name')?.textContent || '', drawn: vis(d), x: d ? (R(d).left + R(d).right) / 2 : null, mid: d ? (R(d).top + R(d).bottom) / 2 - rr.top : null, w: d ? R(d).width : 0,
        figure: p ? p.textContent.trim() : null, eta: e && e.textContent.trim() ? e.textContent.trim() : null, etaDrawn: vis(e), etaColor: e ? e.style.color : null, etaFont: e ? getComputedStyle(e).fontSize : null, beside: e && vis(e) ? R(e).left >= R(d).right - 1 && R(e).right <= rr.right + 0.5 : null, under: e && p && vis(e) ? R(e).top >= R(p).top : null, tip: d?.title || '' }; }),
    };
  });
})()`;
const LOCAL = `document.querySelector('.agents-machine-sec[data-host=""]')`, MODAL = `document.querySelector('#agents-dialog-overlay .agents-dialog-body .agents-machine-sec[data-host=""]')`;
const byId = (rows, id) => (rows || []).find((r) => r.id === id) || { cols: [], signs: [], quiet: [] }, etas = (r) => r.cols.map((x) => x.eta), SEEDED = [A.id, B.id, C.id, AD.id, AE.id, AF.id], spread = (xs) => (xs.length ? Math.max(...xs) - Math.min(...xs) : 999);
/** the panel, open and `w` px wide with its strip; its rows once they all stand */
const panel = async (w, ready = () => true) => {
  await evalJs(`(() => { app.sidebar.toggle(true); return 1; })()`);
  for (let i = 0; i < 4; i++) { if (await evalJs(`(() => { const sec = ${LOCAL}; return sec ? sec.clientWidth : 0; })()`) > 0) break; await evalJs(`(() => { const it = document.querySelector('.rail-item[data-rail="agents"]'); if (!it) throw new Error('no agents rail item'); it.click(); return 1; })()`); await sleep(400); }
  await evalJs(`(() => { app.sidebar.el.style.width = '${w}px'; app.sidebar._applySidebarLayoutWidth?.(); return 1; })()`); await sleep(300);
  return until(async () => { const r = await evalJs(ROWS(LOCAL)); return r && SEEDED.every((id) => byId(r, id).cols.length >= 2) && byId(r, A.id).cols.length === 3 && ready(r) ? r : null; }, 20000, 300);
};
const wideFont = () => cdp('Page.addScriptToEvaluateOnNewDocument', { source: `document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = "*, html, body, .dialog, button, select, input { font-family: 'DejaVu Sans', sans-serif !important; }"; document.head.appendChild(st); });` });
const sideways = (root) => evalJs(`(() => { const sec = ${root}; return sec ? { scrollW: sec.scrollWidth, clientW: sec.clientWidth } : null; })()`), noSideways = (x) => !!x && x.clientW > 100 && x.scrollW <= x.clientW + 1;

try {
  // ── 1200×800: the Agents rail panel ──
  console.log('§1 the roster at 1200×800 — beside every ring that may name a deadline, the time to it');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1200, height: 800, deviceScaleFactor: 2, mobile: false });
  await openPage();
  const rows = await panel(504);
  check('the local roster draws the six seeded members with their rings', !!rows, rows && rows.map((r) => [r.name, r.cols.length]));
  if (!rows) throw new Error('no roster');
  const [a, b, c, d, e, f] = SEEDED.map((id) => byId(rows, id)), six = [a, b, c, d, e, f];
  check(`Member A: the times read ${expectA.join(' / ')} in the order of its limits (5h, 7d, Fable)`, etas(a).join(' ') === expectA.join(' ') && a.cols.map((x) => x.label).join(' ') === '5h 7d Fable', a.cols.map((x) => [x.label, x.eta]));
  check('Member A: each stands beside its ring, under the figure, inside the row', a.cols.every((x) => x.beside === true && x.under === true), a.cols);
  check('Member A: a small mark (8 to 11 px)', a.cols.every((x) => /^(8|9|10|11)(\.\d+)?px$/.test(x.etaFont || '')), a.cols.map((x) => x.etaFont));
  check('Member A: its colour is the limit\'s pressure from 80 % up (7d 87 %, Fable 96 %), the text\'s below (5h 42 %)', a.cols[0].etaColor === 'var(--text-secondary)' && a.cols.slice(1).every((x) => !!x.etaColor && x.etaColor !== 'var(--text-secondary)'), a.cols.map((x) => x.etaColor));
  check('Member A: the ring\'s tooltip keeps the whole «resets in …»', /resets in 1h\dm/.test(a.cols[0].tip) && /resets in 1[45]h/.test(a.cols[1].tip) && /resets in 3d/.test(a.cols[2].tip), a.cols.map((x) => x.tip));
  check('Member B (two EMPTY windows — the reset slides, B-8b12): two rings, NO time beside either, and no tooltip that claims one', b.cols.filter((x) => x.drawn).length >= 2 && b.cols.every((x) => x.eta === null && !/resets in/.test(x.tip)), b.cols);
  check('Member C (a passed reset + a missing one): no time beside either ring', c.cols.every((x) => x.eta === null), c.cols);
  const ringed = (r) => !r.noted && r.cols.some((x) => x.drawn), plain = rows.filter(ringed), noted = rows.filter((r) => r.noted), bare = rows.filter((r) => !r.noted && !ringed(r));   // (`bare`: the machine's own sign-in, a row of its own whose usage was not read: one line, no figure under its name)
  check(`the rows are of one height, with times and without (${plain.map((r) => r.rowH.toFixed(1)).join(' / ')}); of those without a reading the one with a note is no lower (${noted.map((r) => r.rowH.toFixed(1)).join(' / ')} to ${bare.map((r) => r.rowH.toFixed(1)).join(' / ')})`, plain.length === 6 && spread(plain.map((r) => r.rowH)) < 0.5 && a.rowH <= 62 && noted.length === 1 && bare.length === 1 && noted[0].rowH >= bare[0].rowH, rows.map((r) => [r.name, r.rowH]));
  for (const w of ['5h', '7d']) { const at = six.flatMap((r) => r.cols.filter((x) => x.of === w && x.drawn)); check(`2.245.2 kept: the ${w} rings of all rows stand at one x (spread ${spread(at.map((x) => x.x)).toFixed(1)}px over ${at.length}) and at one height in their rows (${spread(at.map((x) => x.mid)).toFixed(1)}px)`, at.length === 6 && spread(at.map((x) => x.x)) <= 1 && spread(at.map((x) => x.mid)) <= 1, at.map((x) => [x.x, x.mid])); }
  check(`Member F (7d spent, resets in 6 d 14 h), E (7d spent, in 20 h): their weekly ring says when`, /^[67]d$/.test(f.cols.find((x) => x.of === '7d').eta || '') && /^(20|19)h$/.test(e.cols.find((x) => x.of === '7d').eta || ''), [etas(f), etas(e)]);

  console.log('§1b the two whose limits come back soonest');
  check('«its limits come back soonest here» is said of D (≈ 40m) and A (≈ 65m) alone, at the name too; E (blocked: 20 h, its sooner 5h is not the answer), F (6 d), B and C have none', d.soon && a.soon && rows.filter((r) => r.soon).length === 2 && rows.every((r) => (!!r.soonWhy && r.tip.includes(r.soonWhy)) === r.soon), rows.map((r) => [r.name, r.soon, r.tip]));
  check('…its reason is said in words, with the hour, at the head of the «…»; the others say nothing of it', [a, d].every((r) => /come back soonest/.test(r.soonWhy) && r.quiet.some((x) => /come back soonest/.test(x))) && [b, c, e, f].every((r) => !r.soonWhy), rows.map((r) => [r.name, r.soonWhy]));
  check('the 30 s tick is armed on the open surface', verdictOf(await evalJs('!!app._agentsNextTick')));
  // the tick re-spells from the STAMPED instant — drive it with an injected clock instead of waiting
  const later = (min) => evalJs(`(() => { app._retickNextLabels(document, Date.now() + ${min} * 60 * 1000); return ${ROWS(LOCAL)}; })()`), t35 = await later(35), t50 = await later(50);
  check('tick +35 min: D ≈ 5m, A ≈ 30m; D and A still the two soonest', /^[4-6]m$/.test(etas(byId(t35, AD.id))[0] || '') && /^(29|30)m$/.test(etas(byId(t35, A.id))[0] || '') && byId(t35, AD.id).soon && byId(t35, A.id).soon, t35.map((r) => [r.name, etas(r), r.soon]));
  check('tick +50 min: D\'s reset has PASSED — its time goes blank and nothing says it is the soonest; A (≈ 15m) and another are the two soonest', etas(byId(t50, AD.id))[0] === null && !byId(t50, AD.id).soon && /^1[4-5]m$/.test(etas(byId(t50, A.id))[0] || '') && byId(t50, A.id).soon && t50.filter((r) => r.soon).length <= 2, t50.map((r) => [r.name, etas(r), r.soon]));
  await evalJs(`(() => { app._agentsRefreshHook(); return 1; })()`);
  const back = await until(async () => { const r = await evalJs(ROWS(LOCAL)); return r && /^(39|40|38)m$/.test(etas(byId(r, AD.id))[0] || '') && byId(r, AD.id).soon && byId(r, A.id).soon && !byId(r, AE.id).soon ? r : null; }, 20000, 300);
  check('drawn anew, D\'s time and the two reasons are back from the data (a passed one is blank only until the next drawing)', !!back, (await evalJs(ROWS(LOCAL)) || []).map((r) => [r.name, etas(r), r.soon]));

  console.log('§1c paid overage: a sign where money is spent now, a quiet line where it may be');
  const coin = (r) => r.signs.find((x) => x.f === 'coin') || null;
  check('Member E (paid overage IN USE, $12.50 of $50 spent): a sign in a word and no sum beside it (r19869), which stands at the head of its «…»; whole sentence in title AND aria-label, inside its row and over no ring', !!coin(e) && coin(e).text === 'paying' && /billed per use now/.test(coin(e).tip) && !/\$/.test(coin(e).tip) && e.said.some((x) => /\$12\.50 \/ \$50/.test(x)) && coin(e).aria === coin(e).tip && coin(e).inRow && !coin(e).overRings && coin(e).color !== e.nameColor, e.signs);
  check('Member D (allowed, not in use): no sign, a line at the head of its «…»', !coin(d) && d.quiet.some((x) => /paid by use once it is used up/.test(x)), [d.signs, d.quiet]);
  check('Member C (rejected by its organisation) and every other row: neither', rows.filter((r) => coin(r)).length === 1 && [a, b, c, f].every((r) => !r.quiet.some((x) => /paid by use/.test(x))), rows.map((r) => [r.name, r.signs.map((x) => x.f), r.quiet]));
  await shot('roster-1200x800.png');

  // ── §1d LIVE UPDATE (2026-09-18, owner: "agents 侧边栏的内容不会实时更新，得重新打开一次才能看到最新的") ──
  console.log('§1d the open roster follows the usage poll — no reopen, no ⟳');
  {
    const aFile = path.join(cacheDir, A.id + '.json'), eFile = path.join(cacheDir, AE.id + '.json'), read = (x) => JSON.parse(fs.readFileSync(x, 'utf8')), put = (x, change) => { const o = read(x); change(o); o.fetchedAt = Date.now(); fs.writeFileSync(x, JSON.stringify(o)); };
    await evalJs(`(() => { const row = ${LOCAL}.querySelector('.acct-key-row[data-id="${A.id}"]'); row.__vsMark = 'kept'; return 1; })()`);
    const seen = (want) => until(async () => { const r = await evalJs(ROWS(LOCAL)); return r && want(r) ? r : null; }, 25000, 500);
    put(aFile, (o) => { o.fiveHour.utilization = 0.77; }); put(eFile, (o) => { o.spend = { used: 20, limit: 50 }; o.fiveHour.utilization = 0.35; });
    const live = await seen((r) => byId(r, A.id).cols[0].figure === '77%' && byId(r, AE.id).said.some((x) => /\$20(?!\d)/.test(x)) && byId(r, AE.id).cols[0].figure === '35%');
    const kept = await evalJs(`${LOCAL}.querySelector('.acct-key-row[data-id="${A.id}"]').__vsMark || null`);
    check(`A's 5h moved 42 → 77 % and E's money $12.50 → $20 on the OPEN roster within the poll's interval, in place (the same row)`, !!live && kept === 'kept', { live: live && [byId(live, A.id).cols[0], byId(live, AE.id).said], kept });
    if (live) check('…three rings still, at the same x (±1px), each with its time', byId(live, A.id).cols.length === 3 && Math.abs(byId(live, A.id).cols[0].x - a.cols[0].x) <= 1 && etas(byId(live, A.id)).every(Boolean), byId(live, A.id).cols);
    put(aFile, (o) => { o.fiveHour.utilization = 0.42; }); put(eFile, (o) => { o.spend = { used: 12.5, limit: 50 }; o.fiveHour.utilization = 0.1; });
    check('…and moves back when the disk does (the poll is the source, not a one-shot)', !!await seen((r) => byId(r, A.id).cols[0].figure === '42%' && byId(r, AE.id).said.some((x) => /12\.50/.test(x))));
  }

  console.log('§2 a narrow panel: one line an account');
  {
    const narrow = await panel(304), its = (narrow || []).filter((r) => SEEDED.includes(r.id));
    check('each account is one folded line with its rings, and no figure beside them', its.length === 6 && its.every((r) => r.folds && r.cols.filter((x) => x.drawn).length >= 2 && r.cols.every((x) => !x.etaDrawn)), its.map((r) => [r.name, r.folds, r.cols.map((x) => [x.drawn, x.etaDrawn])]));
    check(`the time of the limit that stops an account stays on its line, with what it is the time of (F «${byId(narrow, AF.id).back}»); one that goes on, paid by use, says that and no time (E); one that nothing stops has none`, byId(narrow, AE.id).back === '' && /^[67]d to reset$/.test(byId(narrow, AF.id).back) && byId(narrow, AD.id).back === '' && byId(narrow, B.id).back === '', its.map((r) => [r.name, r.back]));
    check('the same two are said to be the soonest', its.filter((r) => r.soon).map((r) => r.name).sort().join() === 'Member A,Member D', its.map((r) => [r.name, r.soon]));
    await shot('roster-304.png');
  }

  // ── 375×667: the page on a phone — under the DEFAULT font and under a WIDE one (the hosted runner's: DejaVu Sans, ~10 % wider) ──
  const hasDejaVu = (() => { try { return /DejaVu Sans/.test(execSync('fc-list : family', { encoding: 'utf8' })); } catch { return false; } })();
  for (const font of [null, 'DejaVu Sans']) {
    if (font && !hasDejaVu) { console.log('  SKIP: the wide-font control needs DejaVu Sans on this machine (fc-list)'); continue; }
    const tag = font ? 'phone, wide font' : 'phone'; console.log(`§3 at 375×667 the roster keeps its layout and the same rule${font ? ' — WIDE FONT: ' + font : ''}`);
    const fontScript = font ? await wideFont() : null;
    await cdp('Emulation.setDeviceMetricsOverride', { width: 375, height: 667, deviceScaleFactor: 2, mobile: true });
    await openPage();
    if (font) check('the wide font is in force', verdictOf(await evalJs(`/^"?DejaVu Sans/.test(getComputedStyle(document.body).fontFamily)`)));
    check(`${tag}: the page came up in mobile mode`, verdictOf(await evalJs('app.isMobile === true')));
    await evalJs(`(() => { app._showAgentsDialog(); return 1; })()`);
    const m = await until(async () => { const r = await evalJs(ROWS(MODAL)); return r && byId(r, A.id).cols.length === 3 && SEEDED.every((id) => byId(r, id).cols.length >= 2) ? r : null; }, 20000, 300);
    check(`${tag}: the roster stands`, !!m, m && m.map((r) => [r.name, r.cols.length])); if (!m) continue;
    const geom = await evalJs(`(() => { const dlg = document.querySelector('#agents-dialog-overlay .dialog').getBoundingClientRect(); return { left: dlg.left, right: dlg.right, vw: innerWidth }; })()`);
    check(`${tag}: the page fits the phone and nothing in it runs sideways`, geom.left >= 0 && geom.right <= geom.vw + 0.5 && noSideways(await sideways(MODAL)), { geom, sideways: await sideways(MODAL) });
    check(`${tag}: A's three times, B none, the reason at D and A alone, the rows of one height`, etas(byId(m, A.id)).join(' ').replace(/^1h\dm/, '1h') === '1h 15h 3d' || etas(byId(m, A.id)).filter(Boolean).length === 3 ? etas(byId(m, B.id)).every((x) => x === null) && m.filter((r) => r.soon).map((r) => r.name).sort().join() === 'Member A,Member D' && spread(m.filter((r) => !r.noted).map((r) => r.rowH)) < 0.5 : false, m.map((r) => [r.name, etas(r), r.soon, r.rowH]));
    check(`${tag}: every sign stands inside its row`, m.every((r) => r.signs.every((x) => x.inRow)), m.map((r) => [r.name, r.signs]));
    // THE RUNNER'S SHAPE (2.369.128): a line under a program's head that quotes a long path — one unbreakable token
    const eph = await evalJs(`(() => { const sec = ${MODAL}, at = sec.querySelector('.prog-card .prog-notes'); const row = document.createElement('div'); row.className = 'ob-cli-ephemeral btn-bar'; row.innerHTML = '<span class="usage-warn"></span>'; row.firstChild.textContent = '⚠ ' + '/opt/hostedtoolcache/node/22.19.0/x64/lib/node_modules/@anthropic-ai/claude-code/'.repeat(3) + 'cli.js'; at.append(row);
      const look = () => ({ scrollW: sec.scrollWidth, clientW: sec.clientWidth, right: Math.round(row.firstChild.getBoundingClientRect().right), over: row.firstChild.scrollWidth - row.firstChild.clientWidth }), on = look(); const st = document.createElement('style'); st.textContent = '.ob-cli-ephemeral .usage-warn { overflow-wrap: normal !important; word-break: normal !important; }'; document.head.append(st); const off = look(); st.remove(); row.remove(); return { on, off, vw: innerWidth }; })()`);
    check(`${tag}: a 240-character path in a line under a program's head breaks inside the page; CONTROL: with its wrap rule undone it does not`, eph.on.scrollW <= eph.on.clientW + 1 && eph.on.right <= eph.vw && eph.on.over <= 1 && (eph.off.scrollW > eph.off.clientW + 1 || eph.off.over > 1 || eph.off.right > eph.vw), eph);
    await shot(font ? 'roster-375x667@2x-wide-font.png' : 'roster-375x667@2x.png');
    if (fontScript) await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier: fontScript.identifier });
  }

  if (hasDejaVu) {
    console.log('§4 the 1200×800 panel under DejaVu Sans');
    const wide = await wideFont();
    await cdp('Emulation.setDeviceMetricsOverride', { width: 1200, height: 800, deviceScaleFactor: 2, mobile: false });
    await openPage();
    const w = await panel(504, (r) => !!coin(byId(r, AE.id))), we = byId(w, AE.id);
    check('wide font: E keeps its money sign inside the row and over no ring, the rows one height, nothing runs sideways', !!w && coin(we).inRow && !coin(we).overRings && spread(w.filter((r) => SEEDED.includes(r.id)).map((r) => r.rowH)) < 0.5 && noSideways(await sideways(LOCAL)), { signs: we.signs, sideways: await sideways(LOCAL) });
    await shot('roster-1200x800-wide-font.png');
    await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier: wide.identifier });
  } else console.log('  SKIP: §4 needs DejaVu Sans on this machine (fc-list)');

  console.log('§5 the roster in zh');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1200, height: 800, deviceScaleFactor: 2, mobile: false });
  await openPage(); await evalJs(`(() => { localStorage.setItem('vibespace.lang', 'zh'); return 1; })()`); await openPage();
  {
    const z = await panel(504, (r) => !!coin(byId(r, AE.id))), ze = byId(z, AE.id), zd = byId(z, AD.id);
    check('zh: E\'s money sign and its sentence, D\'s quiet line and the reason of the soonest, all in Chinese; the sign inside its row, over no ring', !!z && coin(ze).text === '在额外付费' && /按量收费/.test(coin(ze).tip) && coin(ze).aria === coin(ze).tip && coin(ze).inRow && !coin(ze).overRings && zd.quiet.some((x) => /按量/.test(x)) && /[\u4e00-\u9fff]/.test(zd.soonWhy), [ze.signs, zd.quiet, zd.soonWhy]);
    check('zh: every ring of one limit still at one x', ['5h', '7d'].every((k) => spread((z || []).flatMap((r) => r.cols.filter((x) => x.of === k && x.drawn).map((x) => x.x))) <= 1));
    await shot('roster-1200x800-zh.png');
  }

  console.log('§5b a note of 60 characters + a login ending in 13 h: both whole (zh / ja / en × the panel at 504 / 384 / 304, the window, a phone; DejaVu Sans)');
  if (!hasDejaVu) console.log('  SKIP: §5b measures under the runner\'s DejaVu Sans, absent here (fc-list)');
  else {
    const dv = await wideFont();
    const LC = (root) => `(() => { const root = ${root}, row = root && root.querySelector('.acct-key-row[data-id="${AG.id}"]'); if (!row) return null; row.scrollIntoView({ block: 'center' });
      const R = (el) => el.getBoundingClientRect(), rr = R(row), chip = row.querySelector('.acct-flag[data-f="signin"]'), note = row.querySelector('.acct-note'), words = note && note.querySelector('span'); if (!chip || !note) return { err: !chip ? 'no sign' : 'no note' };
      const cr = R(chip), hit = (x) => { const e = document.elementFromPoint(x, cr.top + cr.height / 2); return !!(e && e.closest('.acct-flag') === chip); }, q = document.createRange(); q.selectNodeContents(words); const lines = [...q.getClientRects()].filter((b) => b.width > 0.5);
      const what = (x) => { const e = document.elementFromPoint(x, cr.top + cr.height / 2); return e ? (e.closest('[class]')?.getAttribute('class') || e.tagName) : null; }, span = (el) => (el ? [Math.round(R(el).left - rr.left), Math.round(R(el).right - rr.left)] : null);
      return { at: { row: Math.round(rr.width), name: span(row.querySelector('.acct-key-name')), signs: span(row.querySelector('.acct-flags')), sign: span(chip), word: span(chip.querySelector('b')), icon: span(chip.querySelector('svg')), cell: span(row.querySelector('.acct-usage-cell')), menu: span(row.querySelector('.acct-menu')), under: [what(cr.left + cr.width / 2), what(cr.right - 2)], vars: chip.closest('.acct-flags').getAttribute('style') },
        text: chip.textContent.trim(), tip: chip.title, chipIn: cr.left >= rr.left - 0.5 && cr.right <= rr.right + 0.5, hits: hit(cr.left + cr.width / 2) && hit(cr.right - 2), cut: chip.scrollWidth - chip.clientWidth, note: words.textContent, noteIn: lines.length > 0 && lines.every((b) => b.left >= rr.left - 0.5 && b.right <= rr.right + 0.5 && b.top >= rr.top - 0.5 && b.bottom <= rr.bottom + 0.5), clips: Math.max(note.scrollWidth - note.clientWidth, words.scrollWidth - words.clientWidth) > 1 && getComputedStyle(words).textOverflow === 'ellipsis', font: getComputedStyle(row).fontFamily }; })()`;
    const whole = (m) => !!m && !m.err && m.chipIn && m.hits && m.cut <= 1 && (/13|12/.test(m.text) || /13|12/.test(m.tip)) && m.note === NOTE_G && m.noteIn && !m.clips && /^"?DejaVu Sans/.test(m.font);
    let ctlDone = false;
    for (const lang of ['zh', 'ja', 'en']) {
      await cdp('Emulation.setDeviceMetricsOverride', { width: 1200, height: 800, deviceScaleFactor: 2, mobile: false }); await openPage(); await evalJs(`(() => { localStorage.setItem('vibespace.lang', '${lang}'); return 1; })()`); await openPage();
      for (const w of [504, 384, 304]) { await panel(w); const m = await until(() => evalJs(LC(LOCAL)), 8000, 200); check(`${lang} panel ${w}: the sign-in's sign is whole and to be pressed («${m && m.text}»), the note whole under the name`, whole(m), m); if (w === 304) await shot(`roster-304-${lang}-dejavu.png`); }
      if (!ctlDone) { const m = await evalJs(`(() => { const st = document.createElement('style'); st.textContent = '.acct-note.acct-note > span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: inline-block; max-width: 120px; }'; document.head.append(st); const m = ${LC(LOCAL)}; st.remove(); return m; })()`); check('CONTROL: a note held to one short line fails the same measure', !!m && !whole(m), m); ctlDone = true; }
      const relog = await evalJs(`(() => { const chip = ${LOCAL}.querySelector('.acct-key-row[data-id="${AG.id}"] .acct-flag[data-f="signin"]'); const own = Object.getOwnPropertyDescriptor(app, '_reloginSubscription'); let got = null; app._reloginSubscription = (id) => { got = id; }; try { chip.click(); } finally { if (own) Object.defineProperty(app, '_reloginSubscription', own); else delete app._reloginSubscription; } return got; })()`);
      check(`${lang}: a press on the sign opens the sign-in of THIS account (${relog})`, relog === AG.id);
      await evalJs(`(() => { app._showAgentsDialog({ forceModal: true }); return 1; })()`); const win = await until(() => evalJs(LC(MODAL)), 15000, 200); check(`${lang} window: both whole`, whole(win), win);
      await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }); await openPage(); await evalJs(`(() => { app._showAgentsDialog(); return 1; })()`); const ph = await until(() => evalJs(LC(MODAL)), 15000, 200); check(`${lang} phone 390: both whole`, whole(ph), ph);
    }
    await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier: dv.identifier });
  }

  // A RENDER'S LISTENERS DIE WITH IT (r3 — the acceptor's probe; row B-6631: the page's line of machines, its marks and its rows watch too): a HIDDEN surface drawn anew five times through the
  // accounts-updated door (_agentsRefreshHook) — the panel of a collapsed sidebar and a minimized window. Counted by the page: every listener on the window and the document (CDP
  // DOMDebugger.getEventListeners) and every ResizeObserver / IntersectionObserver / MutationObserver that watches (the page's own, wrapped at load) — FLAT across the drawings; the surface's end lets go of all
  console.log('§6 a render\'s listeners die with it');
  const watch = await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `(() => { const live = window.__watchers = new Map(); for (const k of ['ResizeObserver', 'IntersectionObserver', 'MutationObserver']) { const O = window[k]; window[k] = class extends O { observe(...x) { live.set(this, k.slice(0, 1) + ' ' + (x[0].id || x[0].className || x[0].nodeName)); return super.observe(...x); } disconnect() { live.delete(this); return super.disconnect(); } }; } })();` });
  const heard = async () => { let n = 0; for (const at of ['window', 'document']) { const w = await cdp('Runtime.evaluate', { expression: at, objectGroup: 'leak' }), r = await cdp('DOMDebugger.getEventListeners', { objectId: w.result.objectId }); n += r.listeners.length; } await cdp('Runtime.releaseObjectGroup', { objectGroup: 'leak' }); const who = (await evalJs(`[...window.__watchers.values()].map(String).sort()`)).filter((x) => !/ user-todos-popup$/.test(x));   // (a notice keeps its place by two watchers of the For-you panel, src/lib/utils.js: one comes whenever a program of this computer opens a port, and is nobody's leak)
    return { on: n, watch: who.length, who, said: await evalJs(`[...document.querySelectorAll('.global-toast')].map((x) => x.textContent.slice(0, 80))`) }; };
  const anew = (root) => evalJs(`(async () => { const at = () => ${root}, old = at() && at().querySelector('.prog-card'); if (!old) return false; app._agentsRefreshHook(); const t0 = Date.now(); while ((old.isConnected || !(at() && at().querySelectorAll('.prog-card .acct-key-row').length >= 6)) && Date.now() - t0 < 15000) await new Promise((r) => setTimeout(r, 50)); await app._agentsFill; await new Promise((r) => setTimeout(r, 250)); return !old.isConnected; })()`);
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1200, height: 800, deviceScaleFactor: 2, mobile: false });
  await openPage(); await evalJs(`(() => { localStorage.removeItem('vibespace.lang'); return 1; })()`); await openPage(); await evalJs(`(() => { app.sidebar.toggle(true); app.sidebar._railGo('folders'); return 1; })()`); await sleep(500);
  const flat = (at, runs) => runs.length === 5 && runs.every((x) => x.done && x.on === at.on && x.watch === at.watch), five = async (root) => { const out = []; for (let k = 0; k < 5; k++) { const done = await anew(root); out.push({ done, ...(await heard()) }); } return out; };
  {
    const base = await heard(); await panel(504); await evalJs('app._agentsFill'); await sleep(500); const open = await heard();
    await evalJs(`(() => { app.sidebar.toggle(false); return 1; })()`); await sleep(300); const hidden = await evalJs(`(() => { const p = document.querySelector('.rail-panel-agents'); return !!p && p.isConnected && p.getBoundingClientRect().width === 0; })()`); await anew(`document.querySelector('.rail-panel-agents')`); const at = await heard(), runs = await five(`document.querySelector('.rail-panel-agents')`);
    check(`the panel of a COLLAPSED sidebar (hidden: ${hidden}), drawn anew five times: what listens and what watches stays FLAT`, hidden && flat(at, runs), { base, open, at, runs });
    await evalJs(`(() => { app.sidebar.toggle(true); app.sidebar._railGo('folders'); return 1; })()`); await sleep(500); const end = await heard();
    check('…and the panel\'s end lets go of every one', end.on <= base.on && end.watch <= base.watch, { base, end });
  }
  {
    // (the window manager makes the one watcher of its titles at the first window: a window is opened and shut before the count)
    await evalJs(`(() => { app._showAgentsDialog({ forceModal: true }); return 1; })()`); await until(() => evalJs(`!!(${MODAL})`), 15000, 200); await evalJs('app._agentsFill'); await evalJs(`(() => { document.querySelector('#agents-dialog-overlay .dialog-close')?.click(); return 1; })()`); await sleep(600);
    const base = await heard(); await evalJs(`(() => { app._showAgentsDialog({ forceModal: true }); return 1; })()`); await until(() => evalJs(`(() => { const s = ${MODAL}; return !!s && s.querySelectorAll('.prog-card .acct-key-row').length >= 6; })()`), 20000, 300); await evalJs('app._agentsFill'); await sleep(500);
    const min = await evalJs(`(() => { const o = document.getElementById('agents-dialog-overlay'); const w = o && [...app.wm.windows.values()].find((x) => x.element.contains(o)); if (!w) return null; app.wm.minimize(w.id); return { minimized: !!w.isMinimized, hidden: getComputedStyle(w.element).display === 'none', connected: o.isConnected }; })()`);
    await anew(MODAL); const at = await heard(), runs = await five(MODAL);
    check(`…the same for a MINIMIZED window (${JSON.stringify(min)})`, !!min && min.minimized && min.hidden && min.connected && flat(at, runs), { base, at, runs });
    await evalJs(`(() => { const x = document.querySelector('#agents-dialog-overlay .dialog-close'); if (x) x.click(); return 1; })()`); await sleep(500); const end = await heard();
    check('…and its ✕ lets go of every one', !await evalJs(`!!document.getElementById('agents-dialog-overlay')`) && end.on <= base.on && end.watch <= base.watch, { base, end });
  }
  await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier: watch.identifier });
  // the NONE shape: the hub re-boots over the same data/ with a login shell that finds no CLI
  { const old = srv; await new Promise((r) => { const t = setTimeout(() => { try { old.kill('SIGKILL'); } catch { } r(); }, 8000); old.once('exit', () => { clearTimeout(t); r(); }); old.kill('SIGTERM'); }); }
  srvShape = 'none'; bootServer();
  check('the hub re-boots with the NONE shape', verdictOf(await waitServer()));
  { const sh = await until(async () => { const v = await cliShape(); return shapeIs(v, 'none') ? v : null; }, 20000, 300);
    check(`THE FIXTURE'S SHAPE, never the box's: the hub's (scratch) login shell now finds no claude and no codex (${JSON.stringify(sh || await cliShape())})`, !!sh); }
  for (const lang of ['en', 'zh']) {
    await cdp('Emulation.setDeviceMetricsOverride', { width: 375, height: 667, deviceScaleFactor: 2, mobile: true }); await openPage(); await evalJs(`(() => { localStorage.setItem('vibespace.lang', '${lang}'); return 1; })()`); await openPage();
    await evalJs(`(() => { app._showAgentsDialog(); return 1; })()`);
    const st = await until(() => evalJs(`(() => { const sec = ${MODAL}, cards = sec && ['claude', 'codex'].map((k) => sec.querySelector('.prog-card[data-program="' + k + '"]')); if (!cards || cards.some((c) => !c || !c.querySelector('.prog-install'))) return null; return cards.map((c) => { const b = c.querySelector('.prog-install'), q = b.getBoundingClientRect(); return { word: b.textContent.trim(), high: q.height, inside: q.left >= 0 && q.right <= innerWidth, rows: c.querySelectorAll('.acct-key-row').length, wide: sec.scrollWidth - sec.clientWidth }; }); })()`), 20000, 300);
    check(`${lang} · NONE: neither program is on this computer ⇒ each card's one button installs it, as high as a finger needs (40 px), and Claude Code's accounts still stand under it`, !!st && st.every((c) => c.word === (lang === 'zh' ? '安装' : 'Install') && c.high >= 39.5 && c.inside && c.wide <= 1) && st[0].rows >= 6, st || await evalJs(`${MODAL}?.innerText.slice(0, 500)`));
    if (lang === 'en') await shot('roster-375-none-en.png');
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
