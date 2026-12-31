#!/usr/bin/env node
// THE OWNER'S ROSTER PICTURE, DRAWN AND MEASURED (hotfix 2.369.401 — the owner 2026-11-13, a picture of the Agents roster on
// 2.369.400 in zh, four account rows, and then the word «不如还是继续用 h/d»). HEAVY (a worktree hub + headless Chrome).
// The REAL Agents panel over four subscriptions in the shape of that picture (no 5-hour window: the 7d ring and the Fable cap
// ring), their caps read hours or days before their siblings, in en, zh AND ja, in this box's face and the runner's (DejaVu first —
// SharedContext/vibespace-actions-runner-repro.md), in a wide panel and in a narrow one, where each account is a folded line.
// THE FORM IS THE OWNER'S OF 2026-12-30 (row B-6631): beside each ring stand how much is used and the time to its reset; an old figure
// is «≈62%» and nothing else (five readers took a mark with «2d» for something that ends), and how old it is stands in words at the
// head of the row's «…» and in the ring's tooltip. MEASURED:
//   ① every figure and every countdown is ONE line and crosses neither its own ring nor another ring, nor one another;
//   ② each is INSIDE the box that clips its row (the nearest scrolling ancestor) and inside the row — the first row with the list at its top;
//   ③ ONE UNIT STYLE: the counts beside the rings are MARKS — m / h / d in every language («41h», «2d»); an old figure is an estimate
//      «≈N%», one read minutes ago is not; the ring's tooltip keeps the sentence in the interface's words («…41小时前读取»);
//   ④ how old the limit is that lags behind is said, by its name and in the interface's words, at the head of the row's «…» (opened by a press) —
//      read off the FIXTURE'S clock (the page's Date starts at the seed).
// 主开发 r8606 / r8610 (the owner's five-hour report, the .430 hotfix): a FIFTH row, Echo Max, carries a five-hour figure HELD APART —
// the statusline's own shape in its reading (`heldFiveHour`: stated by a conversation that came from Alpha Max after that window
// began). MEASURED ⑤: its EMPTY dashed five-hour ring (no fill, no figure, no count, the tooltip in the interface's words) and its
// sign, whose words name Alpha Max; the owner's four rows draw neither. Its picture: <face>-<lang>-<width>-held.png.
// VS_ROSTER_BADGES_PNG=<dir> (or the kit's VS_UI_SHOTS_DIR) keeps the pictures. NETWORK SAFETY: every credential is fabricated and EXPIRED. SKIPs without chrome.
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, scratch, scratchHome, ONBOARDED_SOURCE, vncEnv, endRootedProcesses, CHROME_QUIET } from './scratch.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { standInsOnly, pathWithout } from './lib/standin-reach.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 hub slice B (主开发 r11409, lane bl-ci): THE ONE SCRUB of this suite's hub and browser starts
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 hub slice B (主开发 r11409, lane bl-ci): the starts' own temp folder
// B-1279 hub slice B (主开发 r11409, lane bl-ci): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR, so the hub and the browser are
// handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-roster-badges-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);
const VNC_ENV = await vncEnv();
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const PNG_ENV = process.env.VS_ROSTER_BADGES_PNG || process.env.VS_UI_SHOTS_DIR || '';   // the kit's --shots hands VS_UI_SHOTS_DIR
const PNG = PNG_ENV ? path.resolve(PNG_ENV) : scratch('roster-badges-shots');
fs.mkdirSync(PNG, { recursive: true });
const FACES = ['box', 'runner'], LANGS = ['zh', 'en', 'ja'];
const [PORT, ...CDP_PORTS] = await freePorts(1 + FACES.length);
const wt = scratch('roster-badges-wt');
const home = scratchHome('roster-badges-home', fs);
let failed = 0, passed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { passed++; console.log(`  ✓ ${n}`); } else { failed++; console.error(`  ✗ ${n}${e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 1500) : ''}`); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 20000, step = 200) => { const t = Date.now() + ms; while (Date.now() < t) { let v = null; try { v = await fn(); } catch { } if (v) return v; await sleep(step); } return null; };

// the CLI shape is the fixture's, never the box's (test-roster-reset-eta's scratch login shell, the INSTALLED shape)
const CLI_BIN = path.join(home, '.local', 'bin'), TOOLS = path.join(home, '.vs-shape', 'tools'), SHAPE = path.join(home, '.vs-shape', 'installed');
for (const d of [CLI_BIN, TOOLS, SHAPE]) fs.mkdirSync(d, { recursive: true });
fs.writeFileSync(path.join(CLI_BIN, 'claude'), '#!/bin/sh\n[ "$1" = --version ] && { echo "2.1.314 (Claude Code)"; exit 0; }\nexit 1\n', { mode: 0o755 });
fs.writeFileSync(path.join(CLI_BIN, 'codex'), '#!/bin/sh\n[ "$1" = --version ] && { echo "codex-cli 0.130.0"; exit 0; }\nexit 1\n', { mode: 0o755 });
fs.symlinkSync(['/usr/bin/printenv', '/bin/printenv'].find((p) => fs.existsSync(p)) || '/usr/bin/printenv', path.join(TOOLS, 'printenv'));
fs.writeFileSync(path.join(SHAPE, 'login-shell'), `#!/bin/sh\nPATH='${CLI_BIN}:${TOOLS}'; export PATH\nwhile [ $# -gt 0 ]; do case "$1" in -c) shift; exec /bin/sh -c "$1";; *) shift;; esac; done; exit 9\n`, { mode: 0o755 });
const hubPath = pathWithout(['claude', 'codex']);
// B-1279 hub slice B (主开发 r11409, lane bl-ci): the hub starts through THE ONE SCRUB (the train's hub form), TMPDIR this suite's own folder
const srvEnv = { ...driverEnv(process.env), TMPDIR: SCRUB_TMP, ...VNC_ENV, PORT: String(PORT), HOME: home, PATH: hubPath, SHELL: path.join(SHAPE, 'login-shell'), VIBESPACE_SKIP_AGENT_HOOKS: '1' };
for (const k of ['CLAUDE_CMD', 'CODEX_CMD', 'ANTHROPIC_API_KEY', 'OPENAI_API_KEY']) delete srvEnv[k];
// no real claude or codex is in reach of the hub (r19540): asked before anything is started, the login shell's path lies in the scratch
standInsOnly({ names: ['claude', 'codex'], searchPath: srvEnv.PATH, roots: [home] });
try { execSync(`git worktree remove --force ${wt}`, { cwd: repo, stdio: 'ignore' }); } catch { }
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
const expiredCreds = JSON.stringify({ claudeAiOauth: { accessToken: 'expired-test-token', expiresAt: Date.now() - 1000 } });
fs.mkdirSync(path.join(home, '.claude'), { recursive: true });
fs.writeFileSync(path.join(home, '.claude', '.credentials.json'), expiredCreds);
let srv = null;
const bootServer = () => { srv = spawn(process.execPath, ['server.js'], { cwd: wt, env: srvEnv, stdio: 'ignore' }); return srv; };
const chromes = [];
const cleanup = () => {
  for (const c of chromes) { try { c.kill('SIGKILL'); } catch { } }
  try { srv?.kill('SIGKILL'); } catch { }
  try { endRootedProcesses(wt); } catch { }
  try { execSync(`git worktree remove --force ${wt}`, { cwd: repo, stdio: 'ignore' }); } catch { }
  try { fs.rmSync(home, { recursive: true, force: true }); } catch { }
};
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(1); });
const waitServer = async () => { for (let i = 0; i < 120; i++) { try { await fetch(`http://127.0.0.1:${PORT}/api/home`); return true; } catch { await sleep(250); } } return false; };
const api = async (p, init) => (await fetch(`http://127.0.0.1:${PORT}${p}`, init)).json();
const post = (p, body) => api(p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

// the four rows of the owner's picture — every time DERIVED from the clock at the seed
const M = 60e3, H = 60 * M, D = 24 * H, seedAt = Date.now(), sec = (ms) => Math.floor(ms / 1000);
const ROWS = [
  { name: 'Alpha Max', fetched: seedAt - 97 * M, capRead: seedAt - 97 * M - 50 * H, reset: 7 * D + 2 * H, u7: 0.08, uCap: 0.12, badge: '2d', counts: '7d', age: '97m' },
  { name: 'Beta Max', fetched: seedAt - 3 * M, capRead: seedAt - 41 * H - 10 * M, reset: 4 * D + 2 * H, u7: 0.62, uCap: 0.93, badge: '41h', counts: '4d', age: '' },
  { name: 'Gamma Max', fetched: seedAt - 27 * H, capRead: seedAt - 27 * H - 25 * H, reset: 41 * H + 20 * M, u7: 0.64, uCap: 0.95, badge: '2d', counts: '41h', age: '27h' },
  { name: 'Delta Max', fetched: seedAt - 24 * H, capRead: seedAt - 24 * H - 72 * H, reset: 21 * H + 20 * M, u7: 0.96, uCap: 0.97, badge: '4d', counts: '21h', age: '24h' },
  // 主开发 r8606: the five-hour figure a conversation that came from Alpha Max stated here — held apart, never counted (the row's doubt)
  { name: 'Echo Max', fetched: seedAt - 3 * M, capRead: seedAt - 30 * H - 10 * M, reset: 3 * D + 2 * H, u7: 0.41, uCap: 0.55, badge: '30h', counts: '3d', age: '', held: true },
  // THE OWNER's RULING OF 2026-12-03 (主开发 r8794 / r8810): a refused try on Foxtrot Max (its cap still marked: the undo), a served one on Golf Max
  { name: 'Foxtrot Max', fetched: seedAt - 3 * M, capRead: seedAt - 30 * H - 10 * M, reset: 3 * D + 2 * H, u7: 0.97, uCap: 0.98, badge: '30h', counts: '3d', age: '', markTry: 'failed' },
  { name: 'Golf Max', fetched: seedAt - 3 * M, capRead: seedAt - 30 * H - 10 * M, reset: 3 * D + 2 * H, u7: 0.97, uCap: 0.55, badge: '30h', counts: '3d', age: '', markTry: 'served' },
];
const VENDOR_WORDS = 'You have reached your weekly limit.';
const MARK = /^\d+[mhd]$/;
// THE FIXTURE'S «NOW» IS THE PAGE'S (the .401 cut mirror: the runner's ja pass drew «98m» — a minute had passed between the seed
// and the read): every document starts its clock at seedAt, so an age the page computes is the fixture's, never the wall clock's
const PAGE_CLOCK = `(() => { const RD = Date, t0 = RD.now(), seed = ${seedAt}; const now = () => seed + (RD.now() - t0);
  function D(...a) { if (!new.target) return new RD(now()).toString(); return a.length ? new RD(...a) : new RD(now()); }
  D.prototype = RD.prototype; D.now = now; D.parse = RD.parse; D.UTC = RD.UTC; globalThis.Date = D; })()`;

try {
  bootServer();
  check('worktree server boots', verdictOf(await waitServer()));
  const ids = [];
  for (const r of ROWS) { const a = await post('/api/accounts/subscription', { name: r.name }); ids.push(a?.id); }
  check(`${ROWS.length} subscriptions minted`, verdictOf(ids.every(Boolean)), ids);
  const cacheDir = path.join(wt, 'data', 'usage-cache'); fs.mkdirSync(cacheDir, { recursive: true });
  ROWS.forEach((r, i) => {
    fs.writeFileSync(path.join(wt, 'data', 'subs', ids[i], '.credentials.json'), expiredCreds);
    fs.writeFileSync(path.join(cacheDir, ids[i] + '.json'), JSON.stringify({ overallStatus: 'allowed', fetchedAt: r.fetched, source: 'cli-usage', fiveHourAbsent: seedAt - 6 * D,
      sevenDay: { utilization: r.u7, status: 'allowed', resetsAt: sec(seedAt + r.reset), state: 'running' },
      scopedWeekly: [{ name: 'Fable', utilization: r.uCap, resetsAt: sec(seedAt + r.reset), state: 'running' }], scopedFetchedAt: r.capRead,
      ...(r.held ? { heldFiveHour: { u: 0.92, resetsAt: sec(seedAt + 3 * H), from: ids[0], at: seedAt - 2 * M, by: 'statusline' } } : {}) }));
  });
  { const F = ids[ROWS.findIndex((r) => r.markTry === 'failed')], G = ids[ROWS.findIndex((r) => r.markTry === 'served')];
    fs.writeFileSync(path.join(wt, 'data', 'usage-reset-claims.json'), JSON.stringify({ v: 1,
      claims: { [F]: { lanes: { 'model:fable': { at: seedAt - 10 * M, by: 'person', before: 98, name: 'Fable' } } }, [G]: { lanes: { 'plan:7d': { at: seedAt - 20 * M, by: 'person', before: 97, servedAt: seedAt - 5 * M } } } },
      outcomes: { [F]: [{ lane: 'plan:7d', state: 'contradicted', readAt: seedAt - 4 * M, usedPct: 100, claimedAt: seedAt - 10 * M, refused: true }] },
      rows: { [F]: { kind: 'failed', at: seedAt - 4 * M, words: VENDOR_WORDS, title: 'c' } }, seen: {} })); }   // 主开发 r8829: the row's ONE record (the store's), with the vendor's words
  srv.kill('SIGKILL'); await sleep(400); bootServer();
  check('the server reboots over the seeded readings', verdictOf(await waitServer()));

  const WebSocket = require('ws');
  const launch = async (face, cdpPort) => {
    const prof = scratch('roster-badges-' + face); fs.mkdirSync(prof, { recursive: true });
    // B-1279 hub slice B (主开发 r11409, lane bl-ci): the browser starts through THE ONE SCRUB, handed this suite's own temp folder (the scrub drops the session names it deleted)
    const env = { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }) };
    if (face === 'runner') {   // the hosted runner's face: dejavu + liberation + opentype/noto (+ emoji) — runner-repro's FONTCONFIG_FILE
      const emoji = path.join(prof, 'emoji'); fs.mkdirSync(emoji, { recursive: true }); try { fs.symlinkSync('/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf', path.join(emoji, 'NotoColorEmoji.ttf')); } catch { }
      const fc = path.join(prof, 'fonts.conf'); fs.writeFileSync(fc, `<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "fonts.dtd"><fontconfig><dir>/usr/share/fonts/truetype/dejavu</dir><dir>/usr/share/fonts/truetype/liberation</dir><dir>/usr/share/fonts/opentype/noto</dir><dir>${emoji}</dir><cachedir>${path.join(prof, 'fc')}</cachedir><include ignore_missing="yes">/etc/fonts/conf.d</include></fontconfig>`);
      env.FONTCONFIG_FILE = fc;
    }
    const c = spawn(CHROME, [...CHROME_QUIET, '--headless=new', `--remote-debugging-port=${cdpPort}`, '--no-first-run', '--disable-gpu', '--password-store=basic', '--disable-background-timer-throttling', '--window-size=1200,800', `--user-data-dir=${path.join(prof, 'p')}`, 'about:blank'], { stdio: 'ignore', env });
    chromes.push(c);
    const target = await until(async () => (await (await fetch(`http://127.0.0.1:${cdpPort}/json`)).json()).find((t) => t.type === 'page'), 20000, 250);
    if (!target) throw new Error(`chrome (${face}) never exposed a page`);
    const ws = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
    await new Promise((r) => ws.on('open', r));
    let seq = 0; const pend = new Map(), errors = [];
    ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); return; } if (m.method === 'Runtime.exceptionThrown') errors.push(String(m.params?.exceptionDetails?.exception?.description || 'exception').split('\n')[0]); });
    const cdp = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pend.set(id, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result))); ws.send(JSON.stringify({ id, method, params })); });
    const ev = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
    await cdp('Page.enable'); await cdp('Runtime.enable');
    await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
    await cdp('Page.addScriptToEvaluateOnNewDocument', { source: PAGE_CLOCK });
    await cdp('Emulation.setDeviceMetricsOverride', { width: 1200, height: 800, deviceScaleFactor: 2, mobile: false });
    return { face, cdp, ev, errors };
  };
  // the roster's rows as drawn: each ring with its figure and its count, the signs, the words that wait at the head of the «…», the clipping box
  const CARD = `document.querySelector('.agents-machine-sec[data-host=""] .prog-card[data-program="claude"]')`;
  const MEASURE = `(() => { const R = (e) => e.getBoundingClientRect(); const cross = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
    const vis = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden', inkOf = (e) => { const q = document.createRange(); q.selectNodeContents(e); return q.getBoundingClientRect(); }, linesOf = (e) => { const q = document.createRange(); q.selectNodeContents(e); return new Set([...q.getClientRects()].filter((b) => b.width > 0.5).map((b) => Math.round(b.top / 4))).size; };
    const card = ${CARD}, list = card && card.querySelector('.acct-list'); if (!list) return null;
    const clipOf = (e) => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { const cs = getComputedStyle(p); if (/(auto|scroll|hidden|clip)/.test(cs.overflowY + ' ' + cs.overflowX) || cs.contain.includes('paint')) return p; } return document.documentElement; };
    return { listW: Math.round(R(list).width * 10) / 10, rows: [...list.querySelectorAll('.acct-key-row')].filter((row) => row.querySelector('.acct-usage-donut')).map((row, i) => {
      const rr = R(row), cols = [...row.querySelectorAll('.acct-donut-col')], rings = cols.map((c) => c.querySelector('.acct-usage-donut')).filter(vis);
      const words = [...cols.flatMap((c) => [['figure', c.querySelector('.acct-donut-pct')], ['count', c.querySelector('.acct-donut-eta')]]), ['back', row.querySelector('.acct-back .acct-donut-eta')]].filter(([, e]) => vis(e) && e.textContent.trim()).map(([kind, e]) => ({ kind, e, r: inkOf(e) }));
      const limits = cols.map((c) => { const ring = c.querySelector('.acct-usage-donut'); return { of: c.dataset.w, label: ring ? (ring.querySelector('span')?.textContent || '').trim() : '', figure: (c.querySelector('.acct-donut-pct')?.textContent || '').trim(), count: (c.querySelector('.acct-donut-eta')?.textContent || '').trim(), tip: (ring || c).title || '', drawn: vis(ring) }; });
      const marks = words.map((x) => { const clip = clipOf(x.e), rc = R(clip); return { kind: x.kind, text: x.e.textContent.trim(), lines: linesOf(x.e), overRings: Math.round(rings.reduce((n, g) => n + cross(x.r, R(g)), 0)), overWords: words.filter((y) => y !== x && Math.min(x.r.right, y.r.right) - Math.max(x.r.left, y.r.left) > 1 && Math.min(x.r.bottom, y.r.bottom) - Math.max(x.r.top, y.r.top) > 2).length,
        cut: Math.round(Math.max(0, rc.top - x.r.top, x.r.bottom - rc.bottom, rc.left - x.r.left, x.r.right - rc.right, x.r.right - rr.right, rr.left - x.r.left) * 10) / 10, clip: (clip.className || clip.tagName).toString().slice(0, 40) }; });
      const hr = row.querySelector('.acct-donut-held'), sv = row.querySelector('.acct-donut-served'), mt = row.querySelector('.acct-words .acct-mark-try'), signs = [...row.querySelectorAll('.acct-flags .acct-flag')].map((b) => { const q = R(b); return { f: b.dataset.f, said: b.title, drawn: vis(b), inRow: q.left >= rr.left - 0.5 && q.right <= rr.right + 0.5 && q.width > 0 }; });
      return { i, id: row.dataset.id, name: (row.querySelector('.acct-key-name')?.textContent || '').replace(/\\s+/g, ' ').trim(), folded: getComputedStyle(row).getPropertyValue('--folds').trim() === '1', limits, marks, signs, old: row.querySelector('.acct-usage')?.dataset.old || '',
        held: hr ? { label: (hr.querySelector('span')?.textContent || '').trim(), tip: hr.title || '', fill: getComputedStyle(hr).backgroundImage, dashed: getComputedStyle(hr).outlineStyle, marks: [...hr.closest('.acct-donut-col').querySelectorAll('.acct-donut-pct, .acct-donut-eta')].map((e) => e.textContent.trim()).filter(Boolean).join(' ') } : null,
        markTry: mt ? { text: mt.textContent, kind: [...mt.classList].find((c) => /^acct-mark-try-/.test(c)) || '' } : null, served: sv ? { tip: sv.title || '', dashed: getComputedStyle(sv).outlineStyle, label: (sv.querySelector('span')?.textContent || '').trim() } : null };
    }) }; })()`;
  const pages = [];
  for (let i = 0; i < FACES.length; i++) pages.push(await launch(FACES[i], CDP_PORTS[i]));
  for (const P of pages) {
    for (const lang of LANGS) {
      await P.cdp('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('vibespace.lang', ${JSON.stringify(lang)}); } catch {}` });
      await P.cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
      const up = await until(() => P.ev(`!!(window.app && document.querySelector('.rail-item[data-rail="agents"]') && !document.getElementById('loading-screen'))`), 40000, 250);
      if (!up) { check(`${P.face} ${lang}: the page comes up`, false); continue; }
      // open the Agents panel (a reload may keep it open — a click on its rail item would close it)
      await P.ev(`(() => { app.sidebar.toggle(true); const sec = document.querySelector('.agents-machine-sec[data-host=""]'); if (!sec || !sec.getBoundingClientRect().width) document.querySelector('.rail-item[data-rail="agents"]').click(); return 1; })()`);
      await until(() => P.ev(`(() => { const s = document.querySelector('.agents-machine-sec[data-host=""] .acct-list'); return !!s && s.getBoundingClientRect().width > 0; })()`), 15000, 250);
      for (const [label, width] of [['wide', 504], ['narrow', 304]]) {
        await P.ev(`(() => { app.sidebar.el.style.width = '${width}px'; app.sidebar._applySidebarLayoutWidth?.(); return 1; })()`); await sleep(300);
        const m = await until(async () => { const x = await P.ev(MEASURE); return x && x.rows.length >= ROWS.length && x.rows.filter((r) => r.name).every((r) => r.limits.length >= 2) ? x : null; }, 20000, 300);
        if (!m) { check(`${P.face} ${lang} ${label}: the ${ROWS.length} rows draw their rings and figures`, false, await P.ev(MEASURE).catch((e) => e.message)); continue; }
        await P.ev(`(() => { const s = document.querySelector('.agents-machine-sec[data-host=""] .acct-list'); let p = s; while (p && p !== document.body) { if (/(auto|scroll)/.test(getComputedStyle(p).overflowY)) { p.scrollTop = 0; } p = p.parentElement; } return 1; })()`);
        await sleep(200);
        const mm = await P.ev(MEASURE);
        const its = mm.rows.filter((r) => ROWS.some((x) => x.name === r.name)), marks = its.flatMap((r) => r.marks), native = (w) => lang === 'en' || /[^\x00-\x7f]/.test(String(w).replace(/≈/g, '')), byName = (r) => its.find((x) => x.name === r.name) || { limits: [], marks: [], signs: [] };
        const said = its.map((r) => `${r.name}: ${r.limits.map((l) => `${l.label || l.of} ${l.figure || '-'} ${l.count || '-'}`).join(' · ')}`).join(' | '), limitOf = (r, of) => byName(r).limits.find((l) => l.of === of) || { figure: '', count: '', tip: '' }, bad = marks.filter((x) => x.lines !== 1 || x.overRings || x.overWords);
        check(`${P.face} ${lang} ${label} (list ${mm.listW} px${its[0].folded ? ', folded' : ''}): ① every figure and count ONE line, over no ring and over none of the others — ${said}`, its[0].folded === (label === 'narrow') && (label === 'narrow' || marks.length >= ROWS.length * 3) && its.every((r) => r.limits.filter((l) => l.drawn).length >= 2) && bad.length === 0, bad.length ? bad : { n: marks.length, folded: its[0].folded, drawn: its.map((r) => r.limits.filter((l) => l.drawn).length) });
        check(`${P.face} ${lang} ${label}: ② each INSIDE its row and the box that clips it — the first row at the list's top included`, marks.every((x) => x.cut === 0), marks.filter((x) => x.cut));
        check(`${P.face} ${lang} ${label}: ③ ONE UNIT STYLE — the counts beside the rings are m / h / d in every language; a limit read long ago is an estimate «≈N%», one read minutes ago is not, and the ring's tooltip says when it was read in the interface's words`,
          ROWS.every((r) => { const c = limitOf(r, 'cap'), w = limitOf(r, '7d'), aged = seedAt - r.fetched > 20 * H; return (r.markTry || (c.figure === `≈${Math.round(r.uCap * 100)}%` && native(c.tip) && c.count.startsWith(r.counts))) && (r.markTry || (w.figure === `${aged ? '≈' : ''}${Math.round(r.u7 * 100)}%` && w.count.startsWith(r.counts))); }) && its.every((r) => r.limits.every((l) => !l.count || /^\d+[mhd]/.test(l.count))),
          { said, tips: its.map((r) => r.limits.map((l) => l.tip.slice(-40))) });
        const olds = ROWS.map((r) => byName(r).old || '');
        check(`${P.face} ${lang} ${label}: ④ each row knows, in the interface's words, how old its lagging limit is, by its name — ${olds[1]}`, olds.every((w, i) => /Fable/.test(w) && native(w) && Math.abs(Number((/\d+/.exec(w) || [NaN])[0]) - (seedAt - ROWS[i].capRead) / D) <= 1), olds);
        if (label === 'wide') {   // …and says it at the head of its «…», a press away
          const at = `${CARD}.querySelector('.acct-key-row[data-id="${byName(ROWS[1]).id}"] .acct-menu')`; await P.ev(`(() => { const b = ${at}; b.scrollIntoView({ block: 'center' }); b.click(); return 1; })()`);
          const head = await until(() => P.ev(`(() => { const m = document.querySelector('.context-menu.row-more-menu'); return m ? [...m.querySelectorAll('.row-head-line')].map((x) => x.textContent) : null; })()`), 5000, 100); await P.ev(`(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); document.querySelectorAll('.context-menu').forEach((x) => x.remove()); return 1; })()`);
          check(`${P.face} ${lang}: ④ …at the head of its «…», opened by a press`, !!head && head.some((x) => x.includes(olds[1])), { head, want: olds[1] });
        }
        // ⑤ 主开发 r8606: THE HELD FIVE-HOUR FIGURE — Echo Max's empty dashed ring and its line naming Alpha Max; the owner's four rows draw neither
        { const ROW5 = ROWS.find((r) => r.held), e = byName(ROW5), others = its.filter((r) => r.name !== ROW5.name && (r.held || r.signs.some((x) => x.said.includes(ROWS[0].name)))), ring = e.held, sign = e.signs.find((x) => x.f === 'alert' && x.said.includes(ROWS[0].name));
          check(`${P.face} ${lang} ${label}: ⑤ the held five-hour figure — ${ROW5.name}'s EMPTY dashed ring «${ring ? ring.label : '-'}» (fill ${ring ? ring.fill : '-'}, outline ${ring ? ring.dashed : '-'}, marks «${ring ? ring.marks : '-'}»), and its sign, whose words are «${sign ? sign.said : '-'}»`,
            !!ring && ring.label === '5h' && ring.fill === 'none' && ring.dashed === 'dashed' && ring.marks === '' && native(ring.tip) && !!sign && sign.drawn && sign.inRow && native(sign.said.replace(ROWS[0].name, '')) && others.length === 0, { ring, signs: e.signs, others: others.map((r) => r.name) }); }
        // ⑥ THE OWNER's RULING OF 2026-12-03 (r8808 (6)): a REFUSED try — «the last use of Foxtrot Max failed», when, the vendor's own words — and,
        // a part of the mark still standing, ONE press: the undo (in the page's language); no other row draws a mark line
        { const RF = ROWS.find((r) => r.markTry === 'failed'), f = byName(RF), mtf = f.markTry, sign = f.signs.find((x) => x.f === 'alert' && x.said.includes(VENDOR_WORDS)), othersMt = its.filter((r) => r.name !== RF.name && r.markTry && r.markTry.text);
          check(`${P.face} ${lang} ${label}: ⑥ the refused try — ${RF.name}'s sign says «${sign ? sign.said : '-'}»`,
            !!mtf && mtf.kind === 'acct-mark-try-failed' && !!sign && sign.drawn && sign.inRow && sign.said.includes(RF.name) && (lang === 'en' ? /The last use of .* failed/.test(sign.said) : native(sign.said.replace(RF.name, '').replace(VENDOR_WORDS, ''))) && othersMt.length === 0, { mtf, signs: f.signs, others: othersMt.map((r) => r.name) });
          if (label === 'wide') {   // …a press on it opens its one press: the undo
            await P.ev(`(() => { const b = [...${CARD}.querySelectorAll('.acct-key-row[data-id="${f.id}"] .acct-flag[data-f="alert"]')].at(-1); b.scrollIntoView({ block: 'center' }); b.click(); return 1; })()`);
            const lines = await until(() => P.ev(`(() => { const m = document.querySelector('.context-menu'); return m ? [...m.querySelectorAll('.context-menu-item')].map((x) => x.textContent.trim()) : null; })()`), 5000, 100); await P.ev(`(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); document.querySelectorAll('.context-menu').forEach((x) => x.remove()); return 1; })()`);
            check(`${P.face} ${lang}: ⑥ …and leads to its one press, the undo, in the page's language`, !!lines && lines.length === 1 && (lang === 'en' ? /^Undo the reset mark/.test(lines[0]) : native(lines[0])), lines);
          } }
        // ⑦ (r8808 (10)): a part a SERVED try confirmed — Golf Max's weekly ring: nothing has read it since, so it is empty and dashed (that alone is what dashed says, row B-6631),
        // with no figure beside it, its tooltip saying that a conversation ran on it
        { const RG = ROWS.find((r) => r.markTry === 'served'), g = byName(RG), sv = g.served, w = limitOf(RG, '7d');
          check(`${P.face} ${lang} ${label}: ⑦ the served part — ${RG.name}'s ring «${sv ? sv.label : '-'}», no figure beside it («${w.figure}»), its tooltip «${sv ? sv.tip : '-'}»`,
            !!sv && w.figure === '' && !/%/.test(sv.tip) && (lang === 'en' ? /a conversation ran on it/.test(sv.tip) : native(sv.tip.replace(sv.label, ''))), { sv, w }); }
        const clip = await P.ev(`(() => { const s = ${CARD}.querySelector('.acct-list'); const r = s.getBoundingClientRect(); return { x: Math.max(0, r.right - 300), y: Math.max(0, r.top - 6), width: Math.min(300, r.width), height: Math.min(420, r.height + 12) }; })()`);
        const s = await P.cdp('Page.captureScreenshot', { format: 'png', clip: { ...clip, scale: 2 } }); fs.writeFileSync(path.join(PNG, `${P.face}-${lang}-${label}.png`), Buffer.from(s.data, 'base64'));
        { const ROW5 = ROWS.find((r) => r.held);   // ⑤'s picture: the held row whole, after the list's own picture
          const rc = await P.ev(`(() => { const row = [...document.querySelectorAll('.agents-machine-sec[data-host=""] .acct-list .acct-key-row')].find((x) => (x.querySelector('.acct-key-name')?.textContent || '').replace(/\\s+/g, ' ').trim() === ${JSON.stringify(ROW5.name)}); if (!row) return null; row.scrollIntoView({ block: 'center' }); const r = row.getBoundingClientRect(); return { x: Math.max(0, r.left - 4), y: Math.max(0, r.top - 4), width: r.width + 8, height: r.height + 8 }; })()`);
          if (rc) { const s5 = await P.cdp('Page.captureScreenshot', { format: 'png', clip: { ...rc, scale: 2 } }); fs.writeFileSync(path.join(PNG, `${P.face}-${lang}-${label}-held.png`), Buffer.from(s5.data, 'base64')); } }
        for (const [kind, tag] of [['failed', 'marktry-failed'], ['served', 'marktry-served']]) {   // ⑥ ⑦'s pictures: each row whole
          const RX = ROWS.find((r) => r.markTry === kind);
          const rc = await P.ev(`(() => { const row = [...document.querySelectorAll('.agents-machine-sec[data-host=""] .acct-list .acct-key-row')].find((x) => (x.querySelector('.acct-key-name')?.textContent || '').replace(/\\s+/g, ' ').trim() === ${JSON.stringify(RX.name)}); if (!row) return null; row.scrollIntoView({ block: 'center' }); const r = row.getBoundingClientRect(); return { x: Math.max(0, r.left - 4), y: Math.max(0, r.top - 4), width: r.width + 8, height: r.height + 8 }; })()`);
          if (rc) { const sx = await P.cdp('Page.captureScreenshot', { format: 'png', clip: { ...rc, scale: 2 } }); fs.writeFileSync(path.join(PNG, `${P.face}-${lang}-${label}-${tag}.png`), Buffer.from(sx.data, 'base64')); } }
        if (label === 'wide') {   // ⑧ (r8808 (9)): THE MARK's DIALOG, by the page's own door, before the press: it says the try, no title, no promise of a reading — then cancelled
          const AK = ids[ROWS.findIndex((r) => r.name === 'Delta Max')];
          await P.ev(`(() => { app._resetClaim(${JSON.stringify(AK)}, 'all'); return 1; })()`);
          const dlg = await until(() => P.ev(`(() => { const f = [...document.querySelectorAll('.dialog-footer')].find((x) => x.getBoundingClientRect().width > 0 && x.querySelector('.btn-cancel')); const o = f && f.parentElement; if (!o) return null; const r = o.getBoundingClientRect(); return { text: o.textContent, clip: { x: Math.max(0, r.left), y: Math.max(0, r.top), width: Math.min(r.width, 1200), height: Math.min(r.height, 800) } }; })()`), 8000, 200);
          check(`${P.face} ${lang}: ⑧ the mark's dialog says the try before the press — «${dlg ? dlg.text.slice(0, 220) : '-'}»`,
            !!dlg && (lang === 'en' ? /waited longest at a limit/.test(dlg.text) && /If none is waiting/.test(dlg.text) : /[^\x00-\x7f]{20,}/.test(dlg.text)) && !/next reading|as a test/.test(dlg.text), dlg && dlg.text);
          if (dlg) { const sd = await P.cdp('Page.captureScreenshot', { format: 'png', clip: { ...dlg.clip, scale: 1 } }); fs.writeFileSync(path.join(PNG, `${P.face}-${lang}-marktry-dialog.png`), Buffer.from(sd.data, 'base64')); }
          await P.ev(`(() => { const f = [...document.querySelectorAll('.dialog-footer')].find((x) => x.getBoundingClientRect().width > 0 && x.querySelector('.btn-cancel')); const b = f && f.querySelector('.btn-cancel'); if (b) b.click(); return b ? 1 : 0; })()`);
          await sleep(300);
        }
      }
    }
    check(`${P.face}: no page exception`, P.errors.length === 0, P.errors.slice(0, 5));
  }
} catch (e) { failed++; console.error('  ✗ ' + ((e && e.stack) || e)); }
finally { for (const c of chromes) { try { c.kill('SIGKILL'); } catch { } } try { srv?.kill('SIGKILL'); } catch { } }
console.log(`PNGs: ${PNG}`);
console.log(`\ntest-roster-badges-chrome: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
