// Agents: accounts, their figures, and the machines, in the side panel (2.245.0; the page made anew, row B-6631) — worktree +
// headless-chrome CDP smoke. Verifies: /api/usage `hostAccounts` (boot-loaded
// from usage-cache/host-<hid>-<aid>.json) + /api/accounts `verdicts` survive;
// the Agents rail panel renders ONE page for all machines (the line of machines over the
// programs' cards, no host selector and no section a machine); the ⟳ stands in Claude's head, is
// clickable, and a target that fails says so ON ITS OWN ROW (a sign of the row, the words one press away: never
// silent); a machine that does not answer is a chip that says so, and its page fills honestly;
// the usage popup lost its Remote-hosts section and gained the
// "Full overview →" door into the Agents panel.
// 2.245.2 regression guards (real screenshot: donut clusters at different x
// per row): with FABRICATED mixed-state rows (fresh w/ scoped bucket / stale
// w/ age / no data / a refresh error + the CLI-login row) every ring of one limit
// stands at ONE x (±1px) at panel widths ~460/340/260, whole rows and folded lines alike, all of one size. Plus: the billing
// switcher renders water-level-colored quota (labelHtml) with scoped buckets,
// escHtml'd (a hostile account name must not inject).
// NETWORK SAFETY: every fabricated token is EXPIRED — loggedIn stays true
// (presence-based) but usageToken/getOAuthToken return null, so Refresh-all
// fails fast inline WITHOUT ever contacting Anthropic.
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { freePorts, scratch, ONBOARDED_SOURCE, vncEnv, CHROME_STORE, endRootedProcesses, CHROME_QUIET } from './scratch.mjs';
import { waitPageTarget } from './cdp-page-target.mjs';
import { harnessNames } from './harness-fences.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 S1 (主开发 r9296 / r9519, lane bl-ci): THE ONE SCRUB of this suite's hub and browser starts
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 S1 follow (主开发 r9608): the starts' own temp folder
// B-1279 S1 follow (主开发 r9608, lane bl-ci): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR (the kit's private
// /tmp/vt-XXXXXX lies under no root a start names), so every hub and browser start is handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-agents-overview'); fs.chmodSync(SCRUB_TMP, 0o700);
const VNC_ENV = await vncEnv(); // per-run singleton-Desktop display + port for every server this suite boots (never the machine-global :7/5901 — test-architecture §57)
const require = createRequire(new URL('../server.js', import.meta.url));
const repo = process.cwd();
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
const [PORT, CDP_PORT] = await freePorts(2); // per-process (scripts/scratch.mjs) — fixed ports collided across concurrent gates
const wt = scratch('agentsov-test'), fakeHome = scratch('agentsov-home'), chromeDir = scratch('agentsov-chrome');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) console.log(`  ✓ ${n}`); else { failed++; console.error(`  ✗ ${n}${e !== undefined ? '\n    ' + e : ''}`); } };   // + the detail (the EXCLUDED package: a red names what it saw)
// the stop is installed BEFORE the worktree add: a signal during the add, the copy or the build no longer kills the suite outright — Node
// holds it and the stop runs at the first await after them (or at exit, when the signal reached the build's child too); a SIGKILL first still wins
let srv = null, chrome = null, cleaned = false;
const cleanup = () => {
  if (cleaned) return; cleaned = true;
  try { chrome?.kill('SIGKILL'); } catch {}; try { srv?.kill('SIGKILL'); } catch {}
  for (const r of [wt, fakeHome, chromeDir]) { try { endRootedProcesses(r); } catch {} }
  try { execSync(`git worktree remove --force ${wt}`, { stdio: 'ignore' }); } catch {}
  for (const d of [chromeDir, fakeHome]) { try { fs.rmSync(d, { recursive: true, force: true }); } catch {} }
};
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { cleanup(); process.exit(1); });   // a gate's timeout ends it too
try { execSync(`git worktree remove --force ${wt}`, { stdio: 'ignore' }); } catch {}
execSync(`git worktree add --detach ${wt} HEAD`, { stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
execSync('npm run build:bundles', { cwd: wt, stdio: 'ignore' });
fs.rmSync(fakeHome, { recursive: true, force: true });
fs.mkdirSync(path.join(fakeHome, '.claude'), { recursive: true });
// Machine login present-but-EXPIRED: CLI-login row renders (with donuts from
// the seeded cache) while getOAuthToken() stays null (no Anthropic calls).
const expiredCreds = JSON.stringify({ claudeAiOauth: { accessToken: 'expired-test-token', expiresAt: Date.now() - 1000 } });
fs.writeFileSync(path.join(fakeHome, '.claude', '.credentials.json'), expiredCreds);
// the programs are this suite's own stand-ins, found by a login shell of its own: never the computer's (test-roster-badges-chrome's shape)
const CLI_BIN = path.join(fakeHome, '.local', 'bin'), TOOLS = path.join(fakeHome, '.vs-shape', 'tools'), LOGIN = path.join(fakeHome, '.vs-shape', 'login-shell');
for (const d of [CLI_BIN, TOOLS]) fs.mkdirSync(d, { recursive: true });
for (const [n, v] of [['claude', '2.1.314 (Claude Code)'], ['codex', 'codex-cli 0.130.0']]) fs.writeFileSync(path.join(CLI_BIN, n), `#!/bin/sh\n[ "$1" = --version ] && { echo "${v}"; exit 0; }\nexit 1\n`, { mode: 0o755 });
fs.symlinkSync(['/usr/bin/printenv', '/bin/printenv'].find((p) => fs.existsSync(p)) || '/usr/bin/printenv', path.join(TOOLS, 'printenv'));
fs.writeFileSync(LOGIN, `#!/bin/sh\nPATH='${CLI_BIN}:${TOOLS}'; export PATH\nwhile [ $# -gt 0 ]; do case "$1" in -c) shift; exec /bin/sh -c "$1";; *) shift;; esac; done; exit 9\n`, { mode: 0o755 });
fs.writeFileSync(path.join(fakeHome, '.claude.json'), JSON.stringify({ oauthAccount: { emailAddress: 'machine@example.com' } }));
// Seed the usage caches: a machine-login snapshot (so the popup renders its
// claude section → the overview link appears) + a host-held account snapshot
// (exercises the boot loader's host-vs-host-account filename disambiguation).
const cacheDir = path.join(wt, 'data', 'usage-cache');
fs.mkdirSync(cacheDir, { recursive: true });
const mkSnap = (o = {}) => ({ fiveHour: { utilization: 0.42, status: 'allowed', resetsAt: Math.floor(Date.now() / 1000) + 3600 }, sevenDay: { utilization: 0.87, status: 'allowed', resetsAt: Math.floor(Date.now() / 1000) + 86400 }, scopedWeekly: [], overallStatus: 'allowed', fetchedAt: Date.now(), ...o });
fs.writeFileSync(path.join(cacheDir, '__global__.json'), JSON.stringify(mkSnap()));
fs.writeFileSync(path.join(cacheDir, 'host-host-deadbeef-sub-abcdefabcdef.json'), JSON.stringify({ ...mkSnap(), name: 'HeldAcct' }));
// the hub's env: a scratch HOME, and none of the machine user's XDG stores or session bus (its children resolve them under the
// scratch home); the session's XDG_RUNTIME_DIR, display and temp names go too, by the one scrub at the start (B-1279 S1) — the tree's
// own socket rule takes its natural rung under the scratch root first (src/sock-path.js), a runtime folder only for a path too long
const { DBUS_SESSION_BUS_ADDRESS: _hb, XDG_CONFIG_HOME: _hc, XDG_DATA_HOME: _hd, XDG_CACHE_HOME: _hk, XDG_STATE_HOME: _hs, ...hubBase } = process.env;
const PROGRAMS = require(path.join(repo, 'src/harnesses')).list().map((h) => harnessNames(h).program).filter(Boolean), agentIn = (d) => PROGRAMS.some((n) => fs.existsSync(path.join(d, n)));   // (no agent program of this computer reaches the hub, whichever lies there: the registry's own names)
const hubPath = (process.env.PATH || '').split(':').filter((d) => d && !agentIn(d)).join(':');
srv = spawn(process.execPath, ['server.js'], { cwd: wt, env: { ...driverEnv(hubBase), TMPDIR: SCRUB_TMP, ...VNC_ENV, PORT: String(PORT), HOME: fakeHome, SHELL: LOGIN, PATH: hubPath, VIBESPACE_SKIP_AGENT_HOOKS: '1' }, stdio: 'ignore' });
// (the EXCLUDED package's verdict, the kill law — as test-window-menu: its Chrome asks no keyring and keeps its files under its
// profile; the login terminal the add-subscription leg opens and every other process it started end BY IDENTITY at any exit)
fs.mkdirSync(chromeDir, { recursive: true });
const { DBUS_SESSION_BUS_ADDRESS: _bus, XDG_CONFIG_HOME: _cfg, ...chromeEnv } = process.env; chromeEnv.HOME = chromeDir;
chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--password-store=basic', '--window-size=1280,1000', `--user-data-dir=${chromeDir}`, 'about:blank'], { stdio: 'ignore', env: driverEnv(chromeEnv, { runnerNames: false, tmp: SCRUB_TMP }) });
for (let i = 0; i < 40; i++) { try { await fetch(`http://127.0.0.1:${PORT}/api/home`); break; } catch { await sleep(250); } }

// ── server-side asserts ──
const usage = await (await fetch(`http://127.0.0.1:${PORT}/api/usage`)).json();
check('/api/usage has hostAccounts', gateOf(usage) && typeof usage.hostAccounts === 'object');
check('boot loader keyed the held snapshot host:acct', !!usage.hostAccounts?.['host-deadbeef:sub-abcdefabcdef']);
check('held file NOT mis-loaded as a plain host', !usage.hosts?.['host-deadbeef-sub-abcdefabcdef']);
const acc = await (await fetch(`http://127.0.0.1:${PORT}/api/accounts`)).json();
check('/api/accounts still returns verdicts', gateOf(acc) && typeof acc.verdicts === 'object');
let r = await (await fetch(`http://127.0.0.1:${PORT}/api/usage/refresh`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ host: 'host-x', account: 'BAD id!' }) })).json();
check('refresh {host,account}: bad account id rejected', verdictOf(/bad account id/.test(r?.error || '')));
r = await (await fetch(`http://127.0.0.1:${PORT}/api/usage/refresh`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ host: 'host-x', account: 'sub-abcdefabcdef' }) })).json();
check('refresh {host,account}: unknown host rejected', verdictOf(/unknown host/.test(r?.error || '')));
// Dead host record → a second machine section that must render honestly.
r = await (await fetch(`http://127.0.0.1:${PORT}/api/hosts`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'DeadHost', user: 'nobody', host: '127.0.0.1', port: 1 }) })).json();
check('dead host record added', !!r?.success);
// ── fabricate mixed-state subscription accounts (2.245.2 alignment guard) ──
const mkSub = async (name) => (await (await fetch(`http://127.0.0.1:${PORT}/api/accounts/subscription`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name }) })).json());
const A = await mkSub('Fresh Max'), B = await mkSub('Stale Max'), C = await mkSub('NoData Max'), D = await mkSub('Err Max'), E = await mkSub('Ev<il> & "Max"');
for (const s of [A, B, C, D, E]) fs.writeFileSync(path.join(wt, 'data', 'subs', s.id, '.credentials.json'), expiredCreds);
fs.writeFileSync(path.join(cacheDir, A.id + '.json'), JSON.stringify(mkSnap({ scopedWeekly: [{ name: 'Fable', utilization: 0.41, resetsAt: 0 }], scopedFetchedAt: Date.now() })));
fs.writeFileSync(path.join(cacheDir, B.id + '.json'), JSON.stringify(mkSnap({ fetchedAt: Date.now() - 2 * 3600e3 })));
fs.writeFileSync(path.join(cacheDir, D.id + '.json'), JSON.stringify(mkSnap()));

// ── UI asserts (CDP) ──
const WebSocket = require('ws');
let target = null;
target = await waitPageTarget(CDP_PORT, { polls: 40, everyMs: 250, child: chrome }); // B-fcae: the one waiter (a miss always waits)
const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise((res) => ws.on('open', res));
let seq = 0; const pend = new Map(); const jsErrors = [];
ws.on('message', (d) => {
  const m = JSON.parse(d);
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); return; }
  if (m.method === 'Runtime.exceptionThrown') jsErrors.push(m.params?.exceptionDetails?.exception?.description || 'exception');
  if (m.method === 'Runtime.consoleAPICalled' && m.params?.type === 'error') jsErrors.push((m.params.args || []).map((a) => a.value || a.description || '').join(' '));
});
const cdp = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pend.set(id, (m) => m.error ? rej(new Error(m.error.message)) : res(m.result)); ws.send(JSON.stringify({ id, method, params })); });
const evalJs = async (e) => { const rr = await cdp('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (rr.exceptionDetails) throw new Error(rr.exceptionDetails.exception?.description || 'threw'); return rr.result.value; };
await cdp('Page.enable'); await cdp('Runtime.enable');
await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
await evalJs('new Promise(r => { const t = setInterval(() => { if (window.app) { clearInterval(t); r(); } }, 100); })');
await evalJs('app.ready'); await sleep(1500);
await evalJs(`localStorage.setItem('vibespace.quotaRefreshAck', '1'); 1`);
// Open the Agents rail panel
await evalJs(`(() => { app.sidebar.toggle(true); const it = document.querySelector('.rail-item[data-rail="agents"]'); if (!it) throw new Error('no agents rail item'); it.click(); return 1; })()`);
// The cards fill fast; the dead host's ssh probe fails within seconds.
const until = async (js, ms = 20000) => { const end = Date.now() + ms; for (;;) { const v = await evalJs(js).catch(() => null); if (v) return v; if (Date.now() > end) return null; await sleep(200); } };
const CLAUDE = `document.querySelector('.agents-machine-sec .prog-card[data-program="claude"]')`;
await until(`${CLAUDE} && ${CLAUDE}.querySelectorAll('.acct-key-row').length >= 6`);
const st1 = await evalJs(`(() => ({
  secs: document.querySelectorAll('.agents-machine-sec').length, over: document.querySelector('.agents-machine-sec')?.dataset.host,
  machines: [...document.querySelectorAll('.mach-line .mach-pick')].filter((b) => b.offsetParent).map((b) => b.title || b.getAttribute('aria-label') || b.textContent),
  globalRow: !!${CLAUDE}.querySelector('.acct-key-row[data-id="__global__"]'),
  refreshAll: document.querySelectorAll('.agents-refresh-all').length, itsCard: document.querySelector('.agents-refresh-all')?.closest('.prog-card')?.dataset.program,
  oldSelector: !!document.querySelector('.agents-host-select'), tabs: document.querySelectorAll('.agents-tab').length,
}))()`);
check('ONE page for all machines, and the line of machines over it: all, this computer, DeadHost', st1.secs === 1 && st1.over === '' && st1.machines.length === 3 && st1.machines.some((x) => /^DeadHost/.test(x)), st1);
check('the computer\'s own sign-in is a row among Claude\'s accounts', verdictOf(st1.globalRow));
check('⟳ stands once, in the head of the one program that it asks', st1.refreshAll === 1 && st1.itsCard === 'claude', st1);
check('host selector is gone', !st1.oldSelector);
check('two tabs: accounts and instructions (the machines are a line, not a tab)', st1.tabs === 2, st1);
// THE MACHINE THAT DOES NOT ANSWER: its chip says so in words, a press shows its page, and that fills honestly (no spinner for good).
const DEAD = `[...document.querySelectorAll('.mach-line .mach-pick')].find((b) => /^DeadHost/.test(b.title || b.getAttribute('aria-label') || ''))`;
const deadSaid = await until(`(() => { const b = ${DEAD}; return b && b.querySelector('.mach-dot.is-off') ? { title: b.title } : null; })()`);
check('the dead host is a chip of the line, with the dot of a machine that is not there', !!deadSaid, await evalJs(`${DEAD}?.outerHTML || null`));
await evalJs(`${DEAD}.click()`);
const dead = await until(`(() => { const s = document.querySelector('.agents-machine-sec'); return s && s.dataset.host && !s.querySelector('.ob-loading') ? { text: s.textContent.replace(/\\s+/g, ' ').trim().slice(0, 600), cards: s.querySelectorAll('.prog-card').length } : null; })()`, 30000);
check('its page fills (a probe that failed does not wedge it) and says that it could not be looked at', !!dead && dead.text.length > 0, dead);
console.log('  · the dead host\'s page: ' + JSON.stringify(dead));
// Refresh: over all machines again; every target holds an EXPIRED token, so each must FAIL ON ITS ROW — and never contact Anthropic.
await evalJs(`[...document.querySelectorAll('.mach-line .mach-pick')].find((b) => b.offsetParent && !/^DeadHost/.test(b.title || '')).click()`);
await until(`document.querySelector('.agents-machine-sec')?.dataset.host === '' && ${CLAUDE} && ${CLAUDE}.querySelectorAll('.acct-key-row').length >= 6 && !!document.querySelector('.agents-refresh-all')`);
await evalJs(`document.querySelector('.agents-refresh-all').click()`);
const told = await until(`(() => { const its = [...${CLAUDE}.querySelectorAll('.acct-key-row')].filter((r) => r.querySelector('.acct-words .acct-refresh-err')); return its.length >= 5 ? its.map((r) => ({ id: r.dataset.id, words: r.querySelector('.acct-words .acct-refresh-err').textContent, signs: [...r.querySelectorAll('.acct-flags button, .acct-flags [role="img"]')].filter((x) => x.offsetParent).length })) : null; })()`, 30000);
await sleep(3000); const still = await evalJs(`[...${CLAUDE}.querySelectorAll('.acct-key-row')].filter((r) => r.querySelector('.acct-words .acct-refresh-err')).length`);
check('…and it still stands there, though each answer had the page drawn anew (it was gone within a twentieth of a second: red on the hosted runner since 2.369.412)', !!told && still >= told.length, { told: told && told.length, still });
check('a refresh that failed says so on each row it asked for (the computer\'s own sign-in among them): the words, and a sign that leads to them', !!told && told.some((x) => x.id === '__global__') && told.every((x) => /\S/.test(x.words) && x.signs >= 1), told || await evalJs(`${CLAUDE}?.innerText.slice(0, 900)`));
// ── donut-column alignment (2.245.2 regression guard, real pixels) ──
const measureRows = () => evalJs(`(() => {
  const out = [];
  for (const row of ${CLAUDE}.querySelectorAll('.acct-key-row')) {
    if (!row.offsetParent) continue;
    const vis = (el) => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
    const rings = [...row.querySelectorAll('.acct-usage-cell .acct-donut-col')].filter((c) => vis(c.querySelector('.acct-usage-donut'))).map((c) => { const r = c.querySelector('.acct-usage-donut').getBoundingClientRect(); return { of: c.dataset.w, x: r.left + r.width / 2, w: r.width, h: r.height }; });
    out.push({ name: (row.querySelector('.acct-key-name') || {}).textContent || row.dataset.id, rings, folds: getComputedStyle(row).getPropertyValue('--folds').trim() === '1', card: Math.round(row.closest('.prog-card').getBoundingClientRect().width), signs: [...row.querySelectorAll('.acct-flags button, .acct-flags [role="img"]')].filter(vis).length });
  }
  return out;
})()`);
for (const [sbw, panel, folded] of [[504, 460, false], [384, 340, null], [304, 260, true]]) {
  await evalJs(`(() => { app.sidebar.el.style.width='${sbw}px'; app.sidebar._applySidebarLayoutWidth?.(); return 1; })()`);
  await sleep(600);
  const rows = await measureRows(), all = rows.flatMap((x) => x.rings), spreadOf = (xs) => (xs.length ? Math.max(...xs) - Math.min(...xs) : 999);
  const byLimit = Object.fromEntries(['5h', '7d'].map((w) => [w, all.filter((r) => r.of === w).map((r) => r.x)]));
  check(`panel ~${panel}px (a card ${rows[0] && rows[0].card} px wide): ${rows[0] && rows[0].folds ? 'each account is one folded line' : 'the rows stand whole'}, each with its rings`, rows.length >= 6 && rows.every((x) => x.folds === (x.card < 320)) && (folded === null || rows[0].folds === folded) && byLimit['7d'].length >= 5, rows);
  for (const [w, xs] of Object.entries(byLimit)) check(`panel ~${panel}px: the ${w} rings of all rows stand at one x (${xs.length} rings, spread ${spreadOf(xs).toFixed(1)}px)`, xs.length >= 4 && spreadOf(xs) <= 1, rows);
  check(`panel ~${panel}px: every ring one size, and round (spread ${spreadOf(all.flatMap((r) => [r.w, r.h])).toFixed(1)}px)`, all.length >= 8 && spreadOf(all.flatMap((r) => [r.w, r.h])) <= 0.5);
  check(`panel ~${panel}px: the refresh that failed is a sign on each row`, rows.every((x) => x.signs >= 1), rows.map((x) => [x.name, x.signs]));
}
await evalJs(`(() => { app.sidebar.el.style.width=''; app.sidebar._applySidebarLayoutWidth?.(); return 1; })()`);
// ── billing switcher: labelHtml quota preview (2.245.2) ──
await evalJs(`(() => { app.showBillingSwitcher({ backend: 'claude', backendSessionId: null, name: 'T' }, { x: 300, y: 200 }); return 1; })()`);
await sleep(400);
const sw = await evalJs(`(() => {
  const m = document.querySelector('.context-menu');
  if (!m) return { menu: false };
  return {
    menu: true,
    coloredPcts: m.querySelectorAll('.context-menu-item span[style*="color"]').length,
    hasScoped: /Fa\\s*\\d+%/.test(m.textContent),
    evilLiteral: m.textContent.includes('Ev<il> & "Max"'),
    injected: !!m.querySelector('il, img'),
  };
})()`);
check('billing switcher menu opens', verdictOf(sw.menu));
check('switcher rows carry water-level-colored percentages', sw.coloredPcts >= 4);
check('scoped bucket (Fa) appears in the preview', verdictOf(sw.hasScoped));
check('hostile account name renders as literal text (escHtml)', gateOf(sw.evilLiteral) && !sw.injected);
await evalJs(`(() => { document.querySelector('.context-menu')?.remove(); return 1; })()`);
// Usage popup: Remote-hosts section gone, Full-overview door present.
await evalJs(`(() => { document.getElementById('taskbar-usage').click(); return 1; })()`);
await sleep(600);
const st3 = await evalJs(`(() => { const p = document.getElementById('usage-popup'); return {
  open: !p.classList.contains('hidden'),
  hostRefresh: !!p.querySelector('.usage-host-refresh'),
  overview: !!p.querySelector('.usage-overview-link'),
}; })()`);
check('usage popup opens', verdictOf(st3.open));
check('popup Remote-hosts section removed', !st3.hostRefresh);
check('popup has the Full-overview door', verdictOf(st3.overview));
await evalJs(`(() => { document.querySelector('#usage-popup .usage-overview-link').click(); return 1; })()`);
await sleep(800);
const st4 = await evalJs(`(() => ({
  popupHidden: document.getElementById('usage-popup').classList.contains('hidden'),
  agentsActive: !!document.querySelector('.rail-item[data-rail="agents"].active'),
}))()`);
check('overview door closes the popup', verdictOf(st4.popupHidden));
check('overview door lands on the Agents rail panel', verdictOf(st4.agentsActive));
// ── Add-subscription flow opens the login terminal (inc-mslfbdjv regression:
// a dialog-scope `refresh()` called from the standalone method threw a
// ReferenceError BEFORE openShellTerminal — the click was a silent no-op).
// Drive the REAL flow: method → name dialog → confirm → a terminal window.
const winsBefore = await evalJs(`app.wm.windows.size`);
await evalJs(`(() => { app._addSubscription(); return 1; })()`);
// the EXCLUDED package (2026-11-17, its runs alone on the test machine): a FORM dialog is hosted by the form host — a sheet or
// a window's root, never the old bare .dialog-overlay — and it may MOUNT LATER than a fixed pause (a form queued behind
// another, a window the host opens): the suite waits, bounded (8 s), for the dialog's own id (input-dialog-<n>, src/lib/utils.js
// _modalShell) with an input in it, and when none comes it SAYS what the page held
const dlgOk = await evalJs(`new Promise((res) => { const t0 = Date.now(); (function look() {
  const ovs = [...document.querySelectorAll('[id^="input-dialog-"]')];
  // its run alone at 6ab4d2475: «input-dialog 2» — the host's window root and the form carry the same id prefix, and the LAST
  // one holds no input: take the newest one that HOLDS the input
  const ov = ovs.slice().reverse().find((o) => o.querySelector('input, textarea'));
  const inp = ov && ov.querySelector('input, textarea');
  if (inp) {
    inp.value = 'Smoke Sub';
    inp.dispatchEvent(new Event('input', { bubbles: true }));
    // the confirm button carries the confirmText ('Continue') — click by text, never by class
    const btn = [...ov.querySelectorAll('button')].find((b) => /continue|确定|OK/i.test(b.textContent || ''));
    if (btn) btn.click();
    return res(btn ? true : 'an input dialog with no Continue button');
  }
  if (Date.now() - t0 > 8000) return res('no name dialog in 8 s — input-dialog ' + ovs.length + ' [' + ovs.map((o) => o.tagName.toLowerCase() + '.' + String(o.className || '').split(' ').join('.')).join(', ') + '] · .dialog-overlay ' + document.querySelectorAll('.dialog-overlay').length + ' · .dialog-form ' + document.querySelectorAll('.dialog-form').length + ' · windows ' + app.wm.windows.size);
  setTimeout(look, 200); })(); })`);
check('add-subscription name dialog confirmed', dlgOk === true, String(dlgOk));
await sleep(2500);
const addRes = await evalJs(`(() => ({
  wins: app.wm.windows.size,
  hasTerminal: [...app.wm.windows.values()].some((w) => w.type === 'terminal'),
}))()`);
check(`login terminal opened (windows ${winsBefore} → ${addRes.wins})`, addRes.wins > winsBefore && verdictOf(addRes.hasTerminal));

const realErrors = jsErrors.filter((e) => !/favicon|net::|Failed to load resource/.test(e));
check('no JS errors', realErrors.length === 0);
if (realErrors.length) console.error('   errors:', realErrors.slice(0, 5));
const shot = await cdp('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: 460, height: 1000, scale: 1.5 } });
// a picture only when one is asked for (AO_SHOT=<path>) — a fixed /tmp name was left behind by every run (the test machine's
// LEFTOVERS named it)
if (process.env.AO_SHOT) fs.writeFileSync(path.resolve(process.env.AO_SHOT), Buffer.from(shot.data, 'base64'));
console.log(failed === 0 ? 'ALL PASS' : `${failed} FAILED`);
process.exit(failed ? 1 : 0);
