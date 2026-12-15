import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { freePorts, scratch, ONBOARDED_SOURCE, vncEnv, CHROME_STORE, CHROME_QUIET, endRootedProcesses } from './scratch.mjs';
import { waitPageTarget } from './cdp-page-target.mjs';
import { verdictOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 slice (主开发 r10965 / r10986, lane bl-jobs): THE ONE SCRUB of this suite's hub and browser starts
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 slice (主开发 r10965 / r10986, lane bl-jobs): the starts' own temp folder
// B-1279 slice (主开发 r10965 / r10986, lane bl-jobs): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR (the kit's private /tmp folder lies under no root a start
// names), so every start of this suite is handed this folder of its own (0700, removed at its exit)
const SCRUB_TMP = scrubTmpOf('stmp-sys-panel'); fs.chmodSync(SCRUB_TMP, 0o700); process.on('exit', () => { try { fs.rmSync(SCRUB_TMP, { recursive: true, force: true }); } catch { } });
const VNC_ENV = await vncEnv(); // per-run singleton-Desktop display + port for every server this suite boots (never the machine-global :7/5901 — test-architecture §57)
const require = createRequire(new URL('../server.js', import.meta.url));
const repo = process.cwd();
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
const [PORT, CDP_PORT] = await freePorts(2); // per-process (scripts/scratch.mjs) — fixed ports collided across concurrent gates
const wt = scratch('syspanel-test'), fakeHome = scratch('syspanel-home');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) console.log(`  ✓ ${n}`); else { failed++; console.error(`  ✗ ${n}${e !== undefined ? '\n    ' + e : ''}`); } };   // + the detail (the EXCLUDED package: a red names what it saw)
try { execSync(`git worktree remove --force ${wt}`, { stdio: 'ignore' }); } catch {}
execSync(`git worktree add --detach ${wt} HEAD`, { stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
execSync('npm run build:bundles', { cwd: wt, stdio: 'ignore' });
fs.mkdirSync(path.join(wt, 'data'), { recursive: true });
fs.rmSync(fakeHome, { recursive: true, force: true }); fs.mkdirSync(fakeHome, { recursive: true });
// seed 90min of fake samples so charts render immediately
const now = Date.now(), fine = [];
for (let i = 90 * 60; i >= 0; i -= 45) fine.push({ t: now - i * 1000, m: (0.5 + 0.3 * Math.sin(i / 600)) * 2 ** 30, l: 4 * 2 ** 30, c: 1.5 + Math.cos(i / 400) });
fs.writeFileSync(path.join(wt, 'data', 'sysinfo-history.json'), JSON.stringify({ fine, coarse: fine.filter((_, i) => i % 20 === 0) }));
const srv = spawn(process.execPath, ['server.js'], { cwd: wt, env: { ...driverEnv({ ...process.env, ...VNC_ENV, PORT: String(PORT), HOME: fakeHome, VIBESPACE_SKIP_AGENT_HOOKS: '1' }), TMPDIR: SCRUB_TMP }, stdio: 'ignore' });   // B-1279 slice (主开发 r10965 / r10986, lane bl-jobs): through the one scrub, its own temp folder last
const chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', `--user-data-dir=${scratch('syspanel-chrome')}`, 'about:blank'], { stdio: 'ignore', env: driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }) });   // B-1279 slice (主开发 r10965 / r10986, lane bl-jobs): through the one scrub
// B-1279 / B-442c (主开发 r12761, slice K5): WHAT THE HUB STARTED, ENDED BY IDENTITY — while the hub still lives (the lineage of
// what it started holds), every process of the run rooted in the hub's roots is ended through the shared end (scratch.mjs
// endRootedProcesses: the run's lineage, the session keeper by its socket under the root, the device agent by its birth record);
// a second end finds none standing. Its red: the first end names the hub itself (a hub killed first leaves what it started with
// no lineage to the run). The exit's cleanup ends the roots first too (a crash's or a signal's road); every end it had stays.
const endsOf = (roots) => roots.filter(Boolean).flatMap((r) => { try { return endRootedProcesses(r); } catch (e) { console.error(`  the shared end of ${r}: ${e && e.message}`); return []; } });
const ROOTS = [wt, fakeHome, scratch('syspanel-chrome')];   // the worktree, its home, Chrome's profile (each its own root)
process.on('exit', () => { endsOf(ROOTS); });   // first of the exit's ends: the roots' own
process.on('exit', () => { try { chrome.kill('SIGKILL'); } catch {}; try { srv.kill('SIGKILL'); } catch {}; try { execSync(`git worktree remove --force ${wt}`, { stdio: 'ignore' }); } catch {}; try { fs.rmSync(scratch('syspanel-chrome'), { recursive: true, force: true }); } catch {}; try { fs.rmSync(fakeHome, { recursive: true, force: true }); } catch {} });
for (let i = 0; i < 40; i++) { try { await fetch(`http://127.0.0.1:${PORT}/api/home`); break; } catch { await sleep(250); } }
const WebSocket = require('ws');
let target = null;
target = await waitPageTarget(CDP_PORT, { polls: 40, everyMs: 250, child: chrome }); // B-fcae: the one waiter (a miss always waits)
const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise((r) => ws.on('open', r));
let seq = 0; const pend = new Map();
ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const cdp = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pend.set(id, (m) => m.error ? rej(new Error(m.error.message)) : res(m.result)); ws.send(JSON.stringify({ id, method, params })); });
const evalJs = async (e) => { const r = await cdp('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'threw'); return r.result.value; };
await cdp('Page.enable'); await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
await evalJs('new Promise(r => { const t = setInterval(() => { if (window.app) { clearInterval(t); r(); } }, 100); })');
await evalJs('app.ready'); await sleep(2500);
// open the System rail panel
await evalJs(`(() => { app.sidebar.toggle(true); const it = document.querySelector('.rail-item[data-rail="system"]'); if (!it) throw new Error('no system rail item'); it.click(); return 1; })()`);
await sleep(2500);
const st1 = await evalJs(`(() => ({
  canvases: document.querySelectorAll('.sys-hist-chart').length,
  charts: (app.sidebar._railSysCharts || []).length,
  chips: document.querySelectorAll('.usage-section-title .sys-range .sys-range-chip').length,   // the History section's range chips (1h / 24h / 7d) — the process list's sort chips share the class (.prc-sorts) since it was built
  allChips: document.querySelectorAll('.sys-range-chip').length,
  bars: document.querySelectorAll('.sys-bar').length,
}))()`);
check('hist markup built (3 canvases)', st1.canvases === 3); // mem/cpu/loop-lag (2.243.0)
check('2 Chart instances live', st1.charts === 2);
check('3 range chips (1h / 24h / 7d — the History section\'s own; the process sort chips counted apart)', st1.chips === 3, JSON.stringify({ chips: st1.chips, allChips: st1.allChips }));
check('live zone rendered (bars>0)', st1.bars > 0);
// range chip click
await evalJs(`(() => { document.querySelector('.sys-range-chip[data-r="1h"]').click(); return 1; })()`);
await sleep(1200);
check('range switch keeps 2 charts', await evalJs(`(app.sidebar._railSysCharts || []).length`) === 2);
// THE regression: switch away must not throw/brick
const sw = await evalJs(`(() => { try { document.querySelector('.rail-item[data-rail="folders"]').click(); return { ok: true }; } catch (e) { return { ok: false, err: String(e) }; } })()`);
await sleep(800);
check('switch away from System does not throw', verdictOf(sw.ok));
const st2 = await evalJs(`(() => ({ charts: (app.sidebar._railSysCharts || []).length, foldersActive: !!document.querySelector('.rail-item[data-rail="folders"].active, .rail-item[data-rail="folders"].on') }))()`);
check('charts destroyed on leave', st2.charts === 0);
// switch back
await evalJs(`(() => { document.querySelector('.rail-item[data-rail="system"]').click(); return 1; })()`);
await sleep(2500);
check('re-entry renders charts again', await evalJs(`(app.sidebar._railSysCharts || []).length`) === 2);
const shot = await cdp('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: 330, height: 700, scale: 2 } });
// a picture only when one is asked for (SP_SHOT=<path>) — a fixed /tmp name breaks test-ci-gate-tiers' «no gated suite claims a
// fixed port or /tmp path» now that the suite is in a tier (the EXCLUDED package)
if (process.env.SP_SHOT) fs.writeFileSync(path.resolve(process.env.SP_SHOT), Buffer.from(shot.data, 'base64'));
{ // B-1279 / B-442c (主开发 r12761): what the hub started, ended by identity while the hub lives, judged
  const first = endsOf(ROOTS), again = endsOf(ROOTS);
  check(`B-1279: what the hub started is ended by identity while the hub lives — the shared end over its roots named ${first.length} (the hub ${srv.pid} ${first.includes(srv.pid) ? 'among them' : 'NOT among them'}), and a second end finds ${again.length} standing`, first.includes(srv.pid) && again.length === 0);
}
console.log(failed === 0 ? 'ALL PASS' : `${failed} FAILED`);
process.exit(failed ? 1 : 0);
