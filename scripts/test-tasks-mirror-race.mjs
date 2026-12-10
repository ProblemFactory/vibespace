#!/usr/bin/env node
// THE TASK-GROUP MIRROR NEVER GOES BACKWARDS (R4 verify r1, 2026-09-27 — the
// test-channels-e2e ⑮ flake: "the Grant access… roster and the Reach roster
// were empty on 1 of 3 runs"). Heavy tier: a real worktree server + headless
// chrome.
//
// THE RACE, named. At page load TWO `GET /api/tasks` are in flight — the
// sidebar's boot fetch (`_initTasks`) and the ws-connect refetch (app.js's
// reconnect handler runs on the first connect too) — both answered by the
// server BEFORE the test (or a user on another client) creates a Task Group.
// The server broadcasts `tasks-updated` with the new group; the page applies
// it. When one of the two fetches' body then finishes parsing AFTER that
// broadcast (measured: 3–4 of 30 page loads under a 12× CPU throttle, with
// `Object.defineProperty` naming `_fetchTasks` as the last writer), its stale
// snapshot replaced the fresh list, and every roster built from the mirror
// (Grant access…, Reach & policy) was empty. FIX (src/lib/sidebar-tasks.js):
// every broadcast bumps a generation; a fetch issued before it gives up its
// answer (it still says "loaded"). The leg in test-channels-e2e also waits for
// the mirror's own loaded signal before creating the group.
// LANE TASK-GROUP-FANOUT (2.369.353): the broadcast is a DELTA numbered in the hub's order; a frame that lands while the
// mirror has not loaded yet is HELD (never applied over nothing) and replayed once the first answer lands; a fetch answer
// is dropped only when a NEWER frame is already in (fetchVerdict). The constructed trial now pins that order: both answers
// held ⇒ the group's frame held too ⇒ released ⇒ the first answer + the replayed frame put the group in, the second
// (stale) answer is dropped.
// B-360d part 1 (lines 400 / 479, the hosted red of 45405143191 — 主开发 r3639): the page's fetch SHARES a GET in flight
// (src/lib/shared-gets.js, installed by src/client.js): the two boot callers of /api/tasks now JOIN one request while the
// gate holds it — ONE arrival below the page's fetch, TWO answers to its callers. The trial counts the CALLERS above the
// shared reads (a setter on window.fetch wraps what client.js installs): both boot callers asked, the read they share held
// by the server's answer, and BOTH callers' answers land after the group's frame — the law's own interleaving, as before.
//
// Legs: ① THE CONSTRUCTED INTERLEAVING — the page's /api/tasks answers are
// GATED until the broadcast has been applied, then released: with the guard
// the group stays (N trials, 0 misses); ② the CONTROL — the scratch bundle
// rebuilt with the guard removed shows the miss on EVERY constructed trial
// (the very red this suite exists for); ③ the NATURAL race — 20 page loads at
// CPU ×12 on the shipped bundle, the group in the mirror and in the Grant
// access… roster every time. Never the machine-global :7/5901; per-pid scratch.
// Run: node scripts/test-tasks-mirror-race.mjs [--trials N] [--throttle R]   (SKIPs without chrome)
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePort, scratch, ONBOARDED_SOURCE, vncEnv, CHROME_STORE, CHROME_QUIET } from './scratch.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 slice 2 (主开发 r11064, lane bl-ci): THE ONE SCRUB of this suite's browser start
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 slice 2 (主开发 r11064, lane bl-ci): the start's own temp folder
// B-1279 slice 2 (主开发 r11064, lane bl-ci): THE START's OWN TEMP FOLDER — the scrub drops the run's TMPDIR, so the browser start is
// handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-tasks-mirror-race'); fs.chmodSync(SCRUB_TMP, 0o700);
const VNC_ENV = await vncEnv();
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const argOf = (k, d) => { const i = process.argv.indexOf(k); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
const TRIALS = Math.max(1, Number(argOf('--trials', 20)) || 20), THROTTLE = Math.max(1, Number(argOf('--throttle', 12)) || 12), CONSTRUCTED = 5;

const PORT = await freePort(), CDP_PORT = await freePort();
const root = mintRoot('tasks-mirror'), wt = path.join(root, 't');
const chromeHome = path.join(root, 'chrome-home'); fs.mkdirSync(chromeHome, { recursive: true });   // rule nine (hub-boot.mjs): the suite's own browser carries a HOME in the root, so the helper ends it before the root goes
const fakeHome = path.join(root, 'home'); for (const d of ['.claude/projects', '.claude/sessions', '.config', '.vibespace']) fs.mkdirSync(path.join(fakeHome, d), { recursive: true });
const chromeDir = scratch('tasks-mirror-chrome');
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? '\n    ' + e : '')); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ── throwaway worktree + WORKING-TREE overlay (a pre-commit run tests what is about to ship) ──
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
fs.writeFileSync(path.join(wt, 'src/lib/build-version.js'), `export const BUILD_VERSION = ${JSON.stringify(require(path.join(repo, 'package.json')).version)};\n`);
const bundle = () => execSync('npx esbuild src/client.js --bundle --outfile=public/bundle.js --format=iife --platform=browser --target=es2020 --loader:.css=css --minify', { cwd: wt, stdio: 'ignore' });
bundle();

const hub = startHub({ root, tree: wt, port: PORT, env: { ...strippedEnv(), ...VNC_ENV, HOME: fakeHome, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', VIBESPACE_CHANNELS_FAKE: '1' } });
// B-1279 slice 2 (主开发 r11064, lane bl-ci): the browser starts through THE ONE SCRUB, handed this suite's own temp folder
const chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--window-size=1400,1000', '--disable-background-timer-throttling', `--user-data-dir=${chromeDir}`, 'about:blank'], { stdio: 'ignore', env: { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: chromeHome } });
const cleanup = () => {
  try { chrome.kill('SIGKILL'); } catch {}
  for (const d of [chromeDir]) { try { fs.rmSync(d, { recursive: true, force: true }); } catch {} }
};
process.on('exit', cleanup);
const waitServer = () => hub.ready();
ok(verdictOf(await waitServer()), 'the worktree server booted');

// ── CDP ──
const WebSocket = require('ws');
for (let i = 0; i < 120; i++) { try { await (await fetch(`http://127.0.0.1:${CDP_PORT}/json`)).json(); break; } catch { await sleep(250); } }
const tgt = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/new?about:blank`, { method: 'PUT' })).json();
const ws = new WebSocket(tgt.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
await new Promise((res) => ws.on('open', res));
let seq = 0; const pend = new Map();
ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const cdp = (method, params = {}) => new Promise((res) => { const id = ++seq; pend.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
await cdp('Runtime.enable'); await cdp('Page.enable');
const evaljs = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error('page threw: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 600)); return r.result.result.value; };
// THE GATE (leg ①/②): every GET /api/tasks answer is held until `window.__releaseTasks()`; a
// timeline of the mirror's writers is kept for the report (the setter is installed after load)
const PROBE = `${ONBOARDED_SOURCE}; window.__tl = []; window.__gated = null; window.__gatedN = 0; window.__releaseTasks = () => { if (window.__gated) { window.__gated.resolve(); } };
(() => { const f = window.fetch; window.fetch = function (u, o) { const p = f.apply(this, arguments);
  if (String(u) === '/api/tasks' && (!o || !o.method || o.method === 'GET') && window.__gateTasks) {
    if (!window.__gated) { let resolve; const promise = new Promise((r) => { resolve = r; }); window.__gated = { promise, resolve }; }
    window.__gatedN++; window.__tl.push({ ev: 'gated', t: performance.now() });
    return p.then(async (res) => { window.__arrivedN = (window.__arrivedN || 0) + 1; window.__tl.push({ ev: 'arrived', t: performance.now() }); await window.__gated.promise; window.__tl.push({ ev: 'released', t: performance.now() }); return res; });
  }
  return p; };
  const isTasks = (u, o) => String(u) === '/api/tasks' && (!o || !o.method || o.method === 'GET');
  window.__askedN = 0; window.__answeredN = 0;
  let cur = window.fetch;   // ABOVE the page's own fetch: client.js assigns its shared reads here — every CALLER of /api/tasks is counted, and every answer it gets
  Object.defineProperty(window, 'fetch', { configurable: true, enumerable: true, get() { return cur; }, set(v) { cur = function (u, o) { const q = v.apply(this, arguments);
    if (isTasks(u, o) && window.__gateTasks) { window.__askedN++; return q.then((res) => { window.__answeredN++; window.__tl.push({ ev: 'answered', t: performance.now() }); return res; }); }
    return q; }; } });
})();`;
await cdp('Page.addScriptToEvaluateOnNewDocument', { source: PROBE });
const J = { 'Content-Type': 'application/json' };
const load = async ({ gate = false } = {}) => {
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
  // the gate flag must exist before the app's first fetch: set it in the very first evaluate that sees the new document
  for (let i = 0; i < 200; i++) {
    try { const r = await evaljs(`(() => { ${gate ? 'window.__gateTasks = true;' : ''} return !!(window.app && window.app.wm && window.app.sidebar); })()`); if (r) break; } catch {}
    await sleep(50);
  }
  return evaljs(`(() => { const sb = window.app.sidebar; let v = sb._tasks; Object.defineProperty(sb, '_tasks', { configurable: true, get() { return v; }, set(x) { window.__tl.push({ ev: 'set', t: performance.now(), n: (x || []).length }); v = x; } }); return true; })()`);
};
const mirrorHas = (gid) => evaljs(`(window.app.sidebar._tasks || []).some((x) => x.id === ${JSON.stringify(gid)})`);
const waitMirror = (gid) => evaljs(`(async () => { for (let i = 0; i < 80; i++) { if ((window.app.sidebar._tasks || []).some((x) => x.id === ${JSON.stringify(gid)})) return true; await new Promise((r) => setTimeout(r, 125)); } return false; })()`);
const rosterHas = (title) => evaljs(`(async () => {
  const w = window.app.openChannel('fake-poll', 'fake-poll-ops');
  for (let i = 0; i < 40; i++) { if (w.content.querySelector('[data-channel-assign]')) break; await new Promise((r) => setTimeout(r, 250)); }
  w.content.querySelector('[data-channel-assign]').click();
  // channel-polish (2026-09-27): the roster is the Grant access… PICKER's rows (the ONE principal picker)
  for (let i = 0; i < 40; i++) { if (document.querySelector('#chan-access-dialog .pp-list')) break; await new Promise((r) => setTimeout(r, 250)); }
  const opts = [...document.querySelectorAll('#chan-access-dialog .pp-row .pp-name')].map((o) => o.textContent);
  for (const o of document.querySelectorAll('.dialog-overlay, .dialog-form')) o.remove(); // (lane dialog-yield r2: the access FORM too — the next open would raise it, never replace it)
  for (const x of [...window.app.wm.windows.values()].filter((x) => x.type === 'channel')) window.app.wm.closeWindow(x.id);
  return opts.some((o) => o.includes(${JSON.stringify(title)}));
})()`);
const mkGroup = async (title) => { const r = await (await fetch(`http://127.0.0.1:${PORT}/api/tasks`, { method: 'POST', headers: J, body: JSON.stringify({ title }) })).json(); return r.task && r.task.id; };
const rmGroup = (gid) => fetch(`http://127.0.0.1:${PORT}/api/tasks/${encodeURIComponent(gid)}`, { method: 'DELETE' }).catch(() => {});

/** ONE CONSTRUCTED TRIAL: load with the answers gated → create the group → the broadcast lands
 *  → release the stale answers → is the group still in the mirror? */
async function constructed(i, tag) {
  await load({ gate: true });
  // BOTH boot GETs (the sidebar's and the ws-connect refetch) must have been ANSWERED by the server
  // (headers arrived, bodies held) BEFORE the group is created — so both bodies are the pre-group
  // snapshot by construction; the ws connect can land later than the app's first paint, so the
  // count is waited for (a request merely issued could still be served after the POST)
  // (the shared reads: both boot CALLERS asked, and the read they share — one request, or two if one asked after the other's landed — answered and held)
  const heldIn = await evaljs('(async () => { for (let i = 0; i < 200; i++) { if ((window.__askedN || 0) >= 2 && (window.__arrivedN || 0) >= 1) break; await new Promise((r) => setTimeout(r, 50)); } return { asked: window.__askedN || 0, arrived: window.__arrivedN || 0 }; })()');
  const held = heldIn.asked >= 2 && heldIn.arrived >= 1 ? heldIn.asked : 0;
  const gid = await mkGroup(`${tag} ${i}`);
  // the group's frame reached the page while the mirror had not loaded: it is HELD (never applied over nothing)
  const frameHeld = await evaljs(`(async () => { for (let i = 0; i < 80; i++) { if ((window.app.sidebar._tasksHeld || []).some((m) => (m.changed || []).some((c) => c.id === ${JSON.stringify(gid)}))) return true; await new Promise((r) => setTimeout(r, 125)); } return false; })()`);
  const early = await mirrorHas(gid);
  await evaljs('window.__releaseTasks(), 1');
  const seen = await waitMirror(gid);
  await sleep(700);
  const still = await mirrorHas(gid);
  const tl = await evaljs('window.__tl');
  await rmGroup(gid);
  return { held: held >= 2, gated: `${heldIn.asked} asked, ${heldIn.arrived} held`, frameHeld, early, seen, still, sets: tl.filter((x) => x.ev === 'set').map((x) => x.n).join('>'), released: tl.filter((x) => x.ev === 'released').length, answered: tl.filter((x) => x.ev === 'answered').length };
}

// ── ① THE CONSTRUCTED INTERLEAVING on the shipped bundle ──
console.log(`① the stale answers released AFTER the broadcast — ${CONSTRUCTED} constructed trials on the shipped bundle`);
{
  const out = [];
  for (let i = 1; i <= CONSTRUCTED; i++) out.push(await constructed(i, 'Held'));
  ok(verdictOf(out.every((r) => r.held && r.frameHeld && !r.early && r.seen && r.released >= 1 && r.answered >= 2)), `FIXTURE: every trial held BOTH boot callers' answers of /api/tasks — their shared read held (${out.map((r) => r.gated).join(' / ')}), both answers landing after the frame (${out.map((r) => r.answered).join('/')}), saw the group's frame HELD (not applied over an unloaded mirror), then released them and saw the group in (${out.map((r) => r.sets).join(' ; ')})`, JSON.stringify(out));
  ok(verdictOf(out.every((r) => r.still)), `the group stays in the mirror after the stale answers land — ${out.filter((r) => r.still).length}/${CONSTRUCTED} (a fetch issued before a broadcast never overwrites it)`, JSON.stringify(out));
  const roster = await (async () => { const gid = await mkGroup('Roster check'); await waitMirror(gid); await evaljs('window.__releaseTasks(), 1'); const r = await rosterHas('Roster check'); await rmGroup(gid); return r; })();
  ok(verdictOf(roster), 'and the Grant access… roster names it');
}

// ── ③ THE NATURAL RACE at CPU ×THROTTLE on the shipped bundle ──
console.log(`③ ${TRIALS} page loads at CPU ×${THROTTLE}: the group is in the mirror and in the roster every time`);
{
  const out = [];
  for (let i = 1; i <= TRIALS; i++) {
    await cdp('Emulation.setCPUThrottlingRate', { rate: THROTTLE });
    await load();
    const gid = await mkGroup(`Ops triage ${i}`);
    const seen = await waitMirror(gid);
    await sleep(400);   // the window in which the stale answer used to land
    const still = await mirrorHas(gid);
    const tl = await evaljs('window.__tl');
    out.push({ i, seen, still, sets: tl.filter((x) => x.ev === 'set').map((x) => x.n).join('>') });
    await rmGroup(gid);
    await cdp('Emulation.setCPUThrottlingRate', { rate: 1 });
  }
  const misses = out.filter((r) => !(r.seen && r.still));
  ok(misses.length === 0, `${TRIALS}/${TRIALS} loads keep the group in the mirror (misses: ${misses.length})`, JSON.stringify(misses));
  await cdp('Emulation.setCPUThrottlingRate', { rate: THROTTLE });
  await load();
  const gid = await mkGroup('Roster under load');
  await waitMirror(gid);
  const r = await rosterHas('Roster under load');
  await cdp('Emulation.setCPUThrottlingRate', { rate: 1 });
  await rmGroup(gid);
  ok(verdictOf(r), 'the Grant access… roster names the group under the throttle too');
}

// ── ② CONTROL: the guard removed, rebuilt into the scratch bundle ⇒ the constructed trials MISS ──
console.log('② CONTROL: the pre-fix mirror (no generation guard) rebuilt into the scratch bundle');
{
  const MOD = path.join(wt, 'src/lib/sidebar-tasks.js');
  const src = fs.readFileSync(MOD, 'utf8');
  const GUARD = "      if ((this._tasksGen || 0) !== gen && fetchVerdict(this._tasksMark, data) === 'drop') { this._tasksLoaded = true; this._tasksLoadErr = null; return; }\n";
  ok(verdictOf(src.includes(GUARD)), 'the guard is spelled where the control removes it');
  fs.writeFileSync(MOD, src.replace(GUARD, ''));
  bundle();
  const out = [];
  for (let i = 1; i <= CONSTRUCTED; i++) out.push(await constructed(i, 'Ctl'));
  ok(gateOf(out.every((r) => r.held && r.frameHeld && r.released >= 1 && r.answered >= 2)) && verdictOf(out.every((r) => !r.still)), `CONTROL: without the guard the same interleaving EMPTIES the mirror on every trial — ${out.filter((r) => !r.still).length}/${CONSTRUCTED} (${out.map((r) => r.sets).join(' ; ')}) — leg ① would go red`, JSON.stringify(out));
  fs.writeFileSync(MOD, src);
}

console.log(fail ? `FAIL (${fail})` : `ALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
