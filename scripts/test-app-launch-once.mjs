#!/usr/bin/env node
// test-app-launch-once — ONE PROGRAM, ONE INSTANCE (lane app-launch-singleton, fleet inc-mv7hxc2n-2cvr, .268). An agent's
// Chrome kept running on :2 after its viewer left; the person's three presses of the Chrome card each started a second
// Chrome on the SAME default profile, which Chrome's singleton handed to :2 and exited code 0 within a second — a window
// that blinked shut, nothing said, and no card said Chrome was running. Fast, in-process, no X, no browser: the REAL keeper
// (src/server/desktop-app-keeper.js over src/desktop-serve.js) with a FAKE display (its "X server" is a sleeping child on a
// display number nothing listens on) and FAKE apps (shell scripts in a scratch dir; one is a singleton like Chrome: a second
// start hands over to the first through a lock file and exits 0), a private HOME:
//   ① the singleton's handover reproduced: a second launch of the running app (no ifRunning — the agent door, a typed
//      command) ends at once ⇒ `quickExit` on the record {afterMs < QUICK_EXIT_MS, code 0, running: the first one}, the
//      journal line carries the timing ("… exited: application exited (code 0) — 0.x s after ready"), ONE server notice
//      naming where the app runs and who started it, and the window's verdict KEEPS it open with the sentence
//      (exitCloseVerdict 'quick-exit'). CONTROL: an app that runs past QUICK_EXIT_MS (the keeper's clock moved) and exits
//      has no quickExit and no notice, and its window closes ('exited').
//   ② the card's press (`ifRunning: 'attach'`) on a running app answers the RUNNING record (`attached: true`): no second
//      record, no second process; a document launch / an unknown ifRunning are not attached / refused by name.
//   ②b two pages press the same app at the same moment: both wait for the disk, one record, one program, the second led to the
//      first one's; two different apps under the ceiling's last place: one is refused by its name. RED: judged once, in a copy.
//   ③ who started it: `launchedBy` rides the record (an agent session's name; the person).
//   ④ DEFECT #0: an INSTALLED browser (an app row whose exec is google-chrome-stable, category browser) is served with
//      browser 'chromium' (browserBy 'exec') + runsTwice, and its launch argv carries --user-data-dir=<the session's own
//      profile under the keeper's data dir> — never the user's default one. CONTROL: a browser run through `flatpak run`
//      stays as typed (no family, runsTwice false).
//   ⑥ int267 seam (the guard-programmatic-not-the-press law): the PERSON's own close inside QUICK_EXIT_MS — the record
//      stamped `closeAskedAt` (keeper.closeAsked, the outer ✕'s door, BEFORE close-window) — exits with NO quickExit, no
//      notice, and its window closes ('exited'). RED CONTROL: the same exit with no ask still reads quick-exit (kept + ONE
//      notice). The client's door stamps before it sends (source order) and the route reaches the keeper.
//   ⑤ the lock fact: display.profileLockFact over the private HOME — a SingletonLock to a live pid of THIS host ⇒ live + its
//      session id; a dead pid ⇒ live false; another host's ⇒ null; no lock ⇒ null — and list() names the record whose app
//      process holds a browser row's default profile (row.lock.recordId), which the card's verdict then attaches to.
//   ⑦ lane exit-close-cadence (B-8778): an app whose session keeps a member that outlives SIGTERM (the stand-in for the
//      `dbus-launch --autolaunch` babysitter GLib starts when the env names no session bus: it dies 3.0 s after a SIGTERM)
//      ⇒ the exited record (windowsAtExit 0) is COMMITTED — the broadcast every client closes its window on — within
//      EXIT_CENSUS_MS of the exit while that member still runs; the teardown then reaps it (SIGKILL after STOP_GRACE_MS, the
//      keeper's clock moved) and commits again, clean. RED CONTROL: the pre-lane order (an in-memory copy of desktop-serve
//      committing only after the teardown) holds the verdict behind the member until the grace runs out.
//   ⑧ lane launch-picture-size: a launch with a PICTURE SIZE (the Apps dialog's select / `vibespace-window open --size`, the
//      body's `pin`) — the record is BORN pinned through the one stamp; a keeper-fixed rung (Xvfb+x11vnc's fit cell) starts
//      its X server AT the pin; a bad size is refused in parsePin's words; a rung that cannot hold a pin (this suite's own
//      rung has no fit cell; a 'shared' one; Xvnc's 'follows') refuses `pin_unsupported` BY NAME — no record, nothing run.
//   ⑫ B-34bc (主开发 r2362 / r2375 / r2425): a hub env that names NO locale ⇒ the application, its display server and a helper
//      (a real child started from ctx.x11Env, the window manager's and the portal bus's road) start with a UTF-8 character type (LC_CTYPE only,
//      display.appStartEnv); a person's own locale (here a non-UTF-8 LANG) is never replaced. RED CONTROL: bringUp without its
//      start environment (a copy) ⇒ all three start in the C locale.
//   ⑭ B-f633's follow (r15054): THE FIRST FIT WAITS FOR THE APP'S OWN WINDOW — over a fake window list, no tick: the window
//      manager's 5x5 helper alone, or a nameless window as large as the display, is not the app (nothing named after it, the
//      quick asks go on, the late app is fitted); a display whose only window stays small ends its asks by the 15 s bound.
//      RED CONTROLS: the release's size rule, a keeper whose asks end at any main, one with no bound.
// ~7 s.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';   // mutant-copy imports scratch.mjs already: no new side effect
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const D = require(path.join(repo, 'src/desktop-display.js'));
const DS = require(path.join(repo, 'src/desktop-serve.js'));
const K = require(path.join(repo, 'src/server/desktop-app-keeper.js'));
const M = require(path.join(repo, 'src/desktop-apps.js'));

let pass = 0, fail = 0;
const ok = (c, name, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log(`  ✓ ${name}`); } else { fail++; console.error(`  ✗ ${name}${extra !== undefined ? '\n    ' + (typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 1500) : ''}`); } return !!c; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 8000, step = 25) => { const t = Date.now() + ms; while (Date.now() < t) { const v = await fn(); if (v) return v; await sleep(step); } return null; };
const T0 = Date.now();

const root = scratch('launch-once');
fs.rmSync(root, { recursive: true, force: true });
const home = path.join(root, 'home'), bin = path.join(root, 'bin');
for (const d of [home, bin]) fs.mkdirSync(d, { recursive: true });
const script = (name, body) => { const p = path.join(bin, name); fs.writeFileSync(p, `#!/bin/sh\n${body}\n`, { mode: 0o755 }); return p; };
// a SINGLETON like Chrome's: the first start holds the lock (its own pid — `exec sleep` keeps it); a second start while that
// pid lives hands over to it and exits 0 at once
const SINGLE = script('single-app', 'L="$HOME/.single.lock"\nif [ -f "$L" ] && kill -0 "$(cat "$L")" 2>/dev/null; then echo "handed over to $(cat "$L")"; exit 0; fi\necho $$ > "$L"\nexec sleep 600');
const GATE = script('gate-app', `while [ ! -e "${root}/gate-open" ]; do sleep 0.05; done\nexit 0`);
const GATE_ASKED = script('gate-asked-app', `while [ ! -e "${root}/gate-asked-open" ]; do sleep 0.05; done\nexit 0`); // ⑥
const GATE_UNASKED = script('gate-unasked-app', `while [ ! -e "${root}/gate-unasked-open" ]; do sleep 0.05; done\nexit 0`); // ⑥ RED CONTROL
const HELPER = script('helper-app', `(trap '' TERM; exec sleep 600) &\necho $! > "${root}/helper-member"\nwhile [ ! -e "${root}/helper-open" ]; do sleep 0.05; done\nexit 0`); // ⑦
const CHROME = script('google-chrome-stable', `printf '%s\\n' "$@" > "${root}/chrome-argv"\nexec sleep 600`);
const FAKE_DISPLAY = ':4093'; // nothing listens there; no X call reaches it (the fakes below answer for X)
const kids = [];
/** the fake display with a count of its own: what ONE keeper started, so keepers run side by side (row B-7e49) */
const counted = () => { const mine = []; return { mine, display: { ...fakeDisplay, RECIPES: Object.freeze({ 'fake-x': (ctx) => fakeDisplay.RECIPES['fake-x'](ctx, mine) }) } }; };
const fakeDisplay = {
  ...D,
  xFilesRoot: root,   // r7369 (lane bl-windows): the teardown's display-files judgement looks in this suite's scratch, never the shared /tmp
  hostFacts: async () => ({ hostId: null, bins: { fakex: '/bin/true' }, xpra: null, browsers: {}, office: { exec: null, path: null, program: null, confinement: null, modules: null }, at: Date.now() }),
  RECIPES: Object.freeze({
    'fake-x': async (ctx, mine = null) => {
      const c = await D.spawnDetached('sleep', ['600'], { env: ctx.base, logFd: ctx.logFd, name: 'fake-x' }).spawned;
      kids.push(c.pid); if (mine) mine.push(c.pid);
      ctx.onPart('x', c, { display: FAKE_DISPLAY, port: 1, alsoServer: true });
      return { display: FAKE_DISPLAY, port: 1, shared: false, wm: false };
    },
  }),
  waitForListen: async () => ({ ok: true }),
  listenerHeldBy: () => true,
  enumerateWindows: async () => ({ ok: true, why: null, windows: [] }),
  displaySize: async () => ({ ok: true, width: 1280, height: 800 }),
  applyWindowPlan: async () => ({ ok: true }),
};
const vnc = M.DISPLAY_BACKENDS.find((b) => b.id === 'vnc-display');
const BACKENDS = Object.freeze([Object.freeze({ ...vnc, needs: Object.freeze([Object.freeze(['fakex'])]), recipes: Object.freeze({ fakex: 'fake-x' }) })]);
const ROWS = Object.freeze([
  Object.freeze({ id: 'single', label: 'Single App', exec: SINGLE, args: Object.freeze([]), category: 'app' }),
  Object.freeze({ id: 'gate', label: 'Gate App', exec: GATE, args: Object.freeze([]), category: 'app' }),
  Object.freeze({ id: 'gate-asked', label: 'Asked App', exec: GATE_ASKED, args: Object.freeze([]), category: 'app' }),
  Object.freeze({ id: 'gate-unasked', label: 'Unasked App', exec: GATE_UNASKED, args: Object.freeze([]), category: 'app' }),
]);
let skew = 0;
const now = () => Date.now() + skew;
const lines = [];
const log = { log: (s) => lines.push(String(s)), warn: (s) => lines.push(String(s)), error: (s) => lines.push(String(s)) };
const notices = [];
const env = () => ({ PATH: `${bin}:${process.env.PATH}`, HOME: home });
const keeper = K.create({ dataDir: path.join(root, 'k'), env, broadcast: () => {}, display: fakeDisplay, backends: BACKENDS, registryRows: ROWS, log, now, tickMs: 3600e3, serverNotice: (key, text, opts) => { notices.push({ key, text, opts }); return 1; } });
const settle = (id) => until(() => { const r = keeper.get(id); return r && r.state !== 'launching' ? r : null; });
const ended = (id) => until(() => { const r = keeper.get(id); return r && (r.state === 'exited' || r.state === 'failed') && r.endedAt ? r : null; });
const appPid = (id) => { const r = keeper.get(id); return r && r.pids && r.pids.app; };
/** Each group of legs runs to its own end: a throw in one (a pre-fix tree has no verdicts to call) never hides the next. */
const leg = async (name, fn) => { try { await fn(); } catch (e) { ok(false, `${name} ran to its end`, e && e.stack); } };

try {
await leg('①②③', async () => {
  console.log('① a second start the singleton hands over ⇒ quickExit, the timed journal line, ONE notice, the window keeps its sentence');
  const first = await keeper.launch({ appId: 'single' }, { launchedBy: { kind: 'agent', sessionId: 'sess-a', name: 'Install app chrome' } });
  const r1 = await settle(first.id);
  ok(gateOf(r1) && r1.state === 'ready' && r1.display === FAKE_DISPLAY, 'the first instance is ready on its display', r1 && { state: r1.state, err: r1.lastError });
  await until(() => fs.existsSync(path.join(home, '.single.lock')));
  ok(Number(fs.readFileSync(path.join(home, '.single.lock'), 'utf8')) === appPid(first.id), 'it holds the singleton lock with its own pid (the app part)');
  ok(gateOf(r1) && gateOf(r1.launchedBy) && r1.launchedBy.kind === 'agent' && r1.launchedBy.name === 'Install app chrome', '③ the record says who started it: the agent session, by name', r1 && r1.launchedBy);
  const second = await keeper.launch({ appId: 'single' }); // the pre-fix card / an agent's open: no ifRunning
  const r2 = await ended(second.id);
  ok(gateOf(r2) && r2.state === 'exited' && r2.exitCode === 0, 'the second start ended at once with code 0 (handed over)', r2 && { state: r2.state, code: r2.exitCode });
  const q = r2 && r2.quickExit;
  ok(gateOf(q) && q.afterMs < M.QUICK_EXIT_MS && q.code === 0 && q.signal === null, `quickExit on the record: ${q && q.afterMs} ms < ${M.QUICK_EXIT_MS}, code 0`, q);
  ok(gateOf(q) && q.running === first.id && q.runningDisplay === FAKE_DISPLAY, 'quickExit names the instance that still runs and where (the attach door)', q);
  const jl = lines.find((l) => l.startsWith(`[desktop] ${second.id} exited: application exited (code 0) — `));
  ok(gateOf(jl) && verdictOf(/— (?:(?:under 0\.1|\d+\.\d) s after ready|before ready, (?:under 0\.1|\d+\.\d) s after it started)$/.test(jl)), 'the journal line carries WHEN it exited', jl || lines.filter((l) => l.includes(second.id)));
  await until(() => notices.length);
  ok(notices.length === 1 && notices[0].key === `desktop-app-quick-exit:${second.id}` && gateOf(notices[0].opts) && notices[0].opts.level === 'warn', 'ONE server notice under the record\'s own key', notices);
  ok(gateOf(notices[0]) && verdictOf(/Single App exited right after it started \(code 0, (?:under 0\.1|\d+\.\d) s after it started\) — the same program is already running on :4093 \(started by agent session Install app chrome\): open it from Apps\./.test(notices[0].text)), 'the notice says where it runs and who started it', notices[0] && notices[0].text);
  const v2 = M.exitCloseVerdict(r2, { leased: false });
  ok(v2.close === false && v2.why === 'quick-exit', 'the window is NOT closed: it keeps the sentence (exitCloseVerdict quick-exit)', v2);
  ok(keeper.get(first.id).state === 'ready', 'the first instance is untouched');

  console.log('② the card\'s press on a running app ATTACHES — no second record, no second process');
  const before = keeper.listApps().length;
  const at = await keeper.launch({ appId: 'single', ifRunning: 'attach' });
  ok(gateOf(at) && at.attached === true && at.id === first.id && at.state === 'ready', 'ifRunning attach answers the RUNNING record (attached: true)', at && { id: at.id, attached: at.attached });
  ok(keeper.listApps().length === before, 'no new record was made', keeper.listApps().map((r) => r.id));
  ok(verdictOf(lines.some((l) => l === `[desktop] launch of single attached to ${first.id} (running on ${FAKE_DISPLAY}) — no second instance started`)), 'the attach is journalled');
  let bad = null; try { await keeper.launch({ appId: 'single', ifRunning: 'again' }); } catch (e) { bad = e; }
  ok(gateOf(bad) && bad.code === 'bad-request' && verdictOf(/ifRunning must be "attach"/.test(bad.message)), 'an unknown ifRunning is refused by name', bad && bad.message);
  const lv = M.launchVerdict({ row: { id: 'single', runsTwice: false }, apps: keeper.listApps(), host: 'local' });
  ok(lv.act === 'attach' && lv.target.id === first.id && lv.again === false && lv.running.length === 1, 'the card\'s verdict over the live list: attach, no "Open another" for a single-instance app', { act: lv.act, again: lv.again, n: lv.running.length });

});
await leg('① CONTROL', async () => {
  console.log('① CONTROL — an app that ran past QUICK_EXIT_MS: no quickExit, no notice, the window closes');
  const n0 = notices.length;
  const g = await keeper.launch({ appId: 'gate' }, { launchedBy: { kind: 'person' } });
  await settle(g.id);
  ok(gateOf(keeper.get(g.id).launchedBy) && keeper.get(g.id).launchedBy.kind === 'person', '③ a person\'s launch says so (launchedBy person)', keeper.get(g.id).launchedBy);
  await until(() => appPid(g.id));
  skew += 3000 + 1000; // the keeper's clock: the app has run past the quick window (QUICK_EXIT_MS = 3 s, pinned in test-desktop-apps)
  fs.writeFileSync(path.join(root, 'gate-open'), '1');
  const rg = await ended(g.id);
  ok(gateOf(rg) && rg.state === 'exited' && rg.exitCode === 0 && !rg.quickExit, 'it exited code 0 WITHOUT quickExit', rg && { state: rg.state, quickExit: rg.quickExit });
  await sleep(150);
  ok(notices.length === n0, 'no notice for it', notices.map((n) => n.key));
  const vg = M.exitCloseVerdict(rg, { leased: false });
  ok(vg.close === true && vg.why === 'exited', 'its window closes as before (exited)', vg);
  const jg = lines.find((l) => l.startsWith(`[desktop] ${g.id} exited: application exited (code 0) — `));
  ok(gateOf(jg) && verdictOf(/— (?:under 0\.1|\d+\.\d) s after ready$/.test(jg)), 'its journal line carries the timing too', jg);

});
await leg('⑥', async () => {
  console.log('⑥ int267 seam — the person\'s own close inside QUICK_EXIT_MS is an exit, never a failed launch');
  const n0 = notices.length;
  const a = await keeper.launch({ appId: 'gate-asked' }, { launchedBy: { kind: 'person' } });
  await settle(a.id);
  await until(() => appPid(a.id));
  const st = await keeper.closeAsked(a.id); // the outer ✕'s door: stamped BEFORE close-window is sent
  ok(gateOf(st) && gateOf(Number.isFinite(st.closeAskedAt)) && st.closeAskedBy === 'window' && st.state === 'ready', 'closeAsked stamps the live record (closeAskedAt, closeAskedBy window) and leaves it running', st && { state: st.state, at: st.closeAskedAt, by: st.closeAskedBy });
  fs.writeFileSync(path.join(root, 'gate-asked-open'), '1'); // the app answers the ask at once
  const ra = await ended(a.id);
  ok(gateOf(ra) && ra.state === 'exited' && ra.exitCode === 0 && !ra.quickExit, 'its exit carries NO quickExit', ra && { state: ra.state, quickExit: ra.quickExit });
  ok(gateOf(ra) && ra.endedAt - (ra.appAt || ra.startedAt) < M.QUICK_EXIT_MS, `…though it ended inside the quick window (${ra && ra.endedAt - (ra.appAt || ra.startedAt)} ms < ${M.QUICK_EXIT_MS})`);
  await sleep(150);
  ok(notices.length === n0, 'no notice for it', notices.slice(n0).map((n) => n.key));
  const va = M.exitCloseVerdict(ra, { leased: false });
  ok(va.close === true && va.why === 'exited', 'its window closes (exited) — the person closed it', va);

  console.log('⑥ RED CONTROL — the same exit with no ask still reads quick-exit: kept + ONE notice');
  const u = await keeper.launch({ appId: 'gate-unasked' }, { launchedBy: { kind: 'person' } });
  await settle(u.id);
  await until(() => appPid(u.id));
  fs.writeFileSync(path.join(root, 'gate-unasked-open'), '1');
  const ru = await ended(u.id);
  ok(gateOf(ru) && gateOf(ru.quickExit) && ru.quickExit.afterMs < M.QUICK_EXIT_MS && !ru.closeAskedAt, 'quickExit on the unasked record', ru && { quickExit: ru.quickExit, asked: ru.closeAskedAt });
  await until(() => notices.length > n0);
  ok(notices.length === n0 + 1 && notices[n0].key === `desktop-app-quick-exit:${u.id}`, 'ONE notice, under its own key', notices.slice(n0).map((n) => n.key));
  const vu = M.exitCloseVerdict(ru, { leased: false });
  ok(vu.close === false && vu.why === 'quick-exit', 'its window is KEPT with the sentence (quick-exit)', vu);

  console.log('⑥ the doors: the client stamps BEFORE it sends close-window; the route reaches the keeper');
  const W = fs.readFileSync(path.join(repo, 'src/lib/desktop-app-window.js'), 'utf8');
  const i0 = W.indexOf('winInfo.onCloseRequest = () => {'), door = i0 >= 0 ? W.slice(i0, W.indexOf('\n  };', i0)) : '';
  const iStamp = door.indexOf('/close-asked`'), iRace = door.indexOf('Promise.race([stamped, '), iSend = door.indexOf('view.closeApp()');
  ok(iStamp > 0 && iRace > iStamp && iSend > iRace, 'the outer ✕ POSTs close-asked, waits (bounded) for it, THEN sends close-window', { iStamp, iRace, iSend });
  const R = fs.readFileSync(path.join(repo, 'src/routes/desktop-apps.js'), 'utf8');
  ok(gateOf(/router\.post\('\/api\/desktop\/apps\/:id\/close-asked',[\s\S]{0,400}?ctx\.keeper\.closeAsked\(req\.params\.id\)/.test(R)) && verdictOf(DS.DESKTOP_SERVE_OPS.includes('close-asked')), 'POST /api/desktop/apps/:id/close-asked → keeper.closeAsked; a paired machine answers the close-asked op');
});
await leg('④⑤', async () => {
  console.log('④ DEFECT #0 — an installed browser launches on its OWN profile');
  const dataDir = path.join(root, 'ds');
  const CATALOG = [
    { id: 'app.chrome', label: 'Google Chrome', exec: CHROME, args: [], category: 'browser', app: 'chrome' },
    { id: 'app.chromefp', label: 'Chrome (flatpak)', exec: 'flatpak', args: ['run', 'com.google.Chrome'], category: 'browser', app: 'chromefp' },
  ];
  const apps = { catalogRows: () => CATALOG.map((r) => ({ ...r, args: [...r.args] })), refreshCatalog: async () => {}, witnessRows: () => [] };
  const ds = DS.install({ dataDir, env, display: fakeDisplay, backends: BACKENDS, registryRows: [], log, now, tickMs: 3600e3, apps });
  const L0 = await ds.list();
  const cr = L0.registry.find((r) => r.id === 'app.chrome'), fr = L0.registry.find((r) => r.id === 'app.chromefp');
  ok(gateOf(cr) && cr.browser === 'chromium' && cr.browserBy === 'exec' && cr.runsTwice === true, 'the installed Chrome row is served as a chromium-family browser that runs twice', cr && { browser: cr.browser, by: cr.browserBy, twice: cr.runsTwice });
  ok(gateOf(fr) && !fr.browser && fr.runsTwice === false, 'CONTROL: a browser through `flatpak run` stays as typed (no family, one instance)', fr && { browser: fr.browser, twice: fr.runsTwice });
  const c1 = await ds.launch({ appId: 'app.chrome' }, {});
  await until(() => fs.existsSync(path.join(root, 'chrome-argv')));
  const argv = fs.existsSync(path.join(root, 'chrome-argv')) ? fs.readFileSync(path.join(root, 'chrome-argv'), 'utf8').trim().split('\n') : [];
  const prof = ds.get(c1.id).profileDir;
  ok(gateOf(prof) && gateOf(prof.startsWith(path.join(dataDir, 'desktop-apps') + '/')) && verdictOf(argv.includes(`--user-data-dir=${prof}`)), 'its argv carries --user-data-dir=<the session\'s own profile under the keeper\'s data dir>', { prof, argv });
  ok(!argv.some((a) => a.includes(path.join(home, '.config/google-chrome'))) && ds.get(c1.id).browser === 'chromium', 'never the user\'s default ~/.config/google-chrome', argv);

  console.log('⑤ the lock fact — who holds a browser\'s default profile');
  const lockDir = path.join(home, '.config/google-chrome');
  fs.mkdirSync(lockDir, { recursive: true });
  const lockAt = (target) => { try { fs.unlinkSync(path.join(lockDir, 'SingletonLock')); } catch {} if (target) fs.symlinkSync(target, path.join(lockDir, 'SingletonLock')); };
  const live = spawn('sleep', ['30'], { detached: true, stdio: 'ignore' }); kids.push(live.pid);
  lockAt(`${os.hostname()}-${live.pid}`);
  const f1 = await D.profileLockFact({ home, dir: '.config/google-chrome' });
  ok(gateOf(f1) && f1.live === true && f1.pid === live.pid && f1.sid === live.pid, 'a lock to a live pid of THIS host ⇒ live, with its session id (a setsid leader names itself)', f1);
  const dead = spawn('true'); await new Promise((r) => dead.once('exit', r));
  lockAt(`${os.hostname()}-${dead.pid}`);
  const f2 = await D.profileLockFact({ home, dir: '.config/google-chrome' });
  ok(gateOf(f2) && f2.live === false && f2.pid === dead.pid, 'a dead pid ⇒ live false', f2);
  lockAt(`another-host-${live.pid}`);
  ok((await D.profileLockFact({ home, dir: '.config/google-chrome' })) === null, 'another host\'s lock ⇒ null (its pid says nothing here)');
  lockAt(null);
  ok((await D.profileLockFact({ home, dir: '.config/google-chrome' })) === null, 'no lock ⇒ null');
  await until(() => ds.get(c1.id) && ds.get(c1.id).state === 'ready');
  lockAt(`${os.hostname()}-${ds.get(c1.id).pids.app}`); // as an OLDER launch on the default profile would hold it
  const L1 = await ds.list();
  const cr1 = L1.registry.find((r) => r.id === 'app.chrome');
  ok(gateOf(cr1) && gateOf(cr1.lock) && cr1.lock.live === true && cr1.lock.recordId === c1.id, 'list() names the record whose app process holds the default profile', cr1 && cr1.lock);
  const lv2 = M.launchVerdict({ row: { ...cr1, id: 'seen.other' }, apps: L1.apps, host: 'local' });
  ok(lv2.act === 'attach' && lv2.target.id === c1.id && lv2.again === true, 'the card\'s verdict attaches to it — even from another row of the same browser (a typed command, an older launch)', { act: lv2.act, target: lv2.target && lv2.target.id });
  lockAt(`${os.hostname()}-${live.pid}`);
  const cr2 = (await ds.list()).registry.find((r) => r.id === 'app.chrome');
  ok(gateOf(cr2) && gateOf(cr2.lock) && gateOf(cr2.lock.live) && cr2.lock.recordId === null, 'a holder outside every record is named without a record', cr2 && cr2.lock);
  await ds.stop(c1.id, { why: 'user' });
  ds.shutdown?.();
});
await leg('⑦', async () => {
  console.log('⑦ lane exit-close-cadence — the exit + its census are the verdict: committed at the exit, never behind a session member that outlives SIGTERM');
  const ROW = { id: 'helper', label: 'Helper App', exec: HELPER, args: [], category: 'app' };
  const noApps = { catalogRows: () => [], refreshCatalog: async () => {}, witnessRows: () => [] };
  /** one app exit on `mod` (desktop-serve or its pre-lane copy): the casts (onCommit: state + windowsAtExit + the
   *  keeper's clock + is the TERM-proof member alive at that instant), the record, the member pid */
  const run = async (mod, tag, between) => {
    const casts = [];
    let ds = null, id = null;
    ds = mod.install({ dataDir: path.join(root, `ds-${tag}`), env, display: fakeDisplay, backends: BACKENDS, registryRows: [ROW], log, now, tickMs: 3600e3, apps: noApps,
      hooks: { onCommit: () => { const r = id && ds.get(id); if (r) casts.push({ state: r.state, windowsAtExit: r.windowsAtExit, at: now(), memberAlive: member ? D.pidAlive(member) : null }); } } });
    let member = null;
    for (const f of ['helper-open', 'helper-member']) fs.rmSync(path.join(root, f), { force: true });
    id = (await ds.launch({ appId: 'helper' }, {})).id;
    await until(() => ds.get(id) && ds.get(id).state === 'ready');
    member = Number(await until(() => { try { return fs.readFileSync(path.join(root, 'helper-member'), 'utf8').trim(); } catch { return null; } }));
    fs.writeFileSync(path.join(root, 'helper-open'), '1');
    const rec = await until(() => { const r = ds.get(id); return r && r.state === 'exited' && r.endedAt ? r : null; });
    await between({ ds, id, casts, member, rec });
    skew += DS.STOP_GRACE_MS; // the grace runs out on the keeper's clock ⇒ SIGKILL
    const gone = await until(() => !D.pidAlive(member), 5000);
    const last = await until(() => { const c = casts.filter((x) => x.state === 'exited'); return c.length && !casts[casts.length - 1].memberAlive ? c : null; }, 5000);
    ds.shutdown?.();
    return { ds, id, casts, member, rec: ds.get(id), gone, last };
  };
  const a = await run(DS, 'fixed', async ({ casts, rec, member }) => {
    const first = await until(() => casts.find((c) => c.state === 'exited'), 3000);
    console.log(`  the exit at ${rec.endedAt}; the exited commit ${first ? first.at - rec.endedAt : '?'} ms later, member ${member} alive then: ${first && first.memberAlive}`);
    ok(gateOf(first) && first.at - rec.endedAt <= DS.EXIT_CENSUS_MS, `the exited record is committed (broadcast) ${first && first.at - rec.endedAt} ms after the exit — within EXIT_CENSUS_MS (${DS.EXIT_CENSUS_MS}), the census its only wait`, first);
    ok(gateOf(first) && first.memberAlive === true && first.windowsAtExit === 0, 'it carries windowsAtExit 0 and lands while the TERM-proof member still runs (the teardown has not ended)', first);
    ok(gateOf(first) && M.exitCloseVerdict(first, { leased: false }).close === true, 'every client closes its window on it (exitCloseVerdict close)', first && M.exitCloseVerdict(first, { leased: false }));
  });
  ok(gateOf(a.gone) && gateOf(a.last) && a.rec.state === 'exited' && !/survived/.test(a.rec.lastError || ''), 'the teardown still reaps the member (SIGKILL after STOP_GRACE_MS) and commits again — clean, still exited', { gone: !!a.gone, state: a.rec.state, lastError: a.rec.lastError, casts: a.casts.length });

  console.log('⑦ RED CONTROL — the pre-lane order (commit only after the teardown) holds the verdict behind the member');
  const file = path.join(repo, 'src/desktop-serve.js');
  const src = fs.readFileSync(file, 'utf8'), from = '        commit();\n        await teardown(rec, handles);\n        commit();';
  if (src.split(from).length !== 2) throw new Error('⑦ control anchor gone in src/desktop-serve.js');
  const Mod = require('module'), fn = file.replace(/\.js$/, '.pre-lane.js'), m = new Mod(fn, null);
  m.filename = fn; m.paths = Mod._nodeModulePaths(path.dirname(file)); m._compile(src.replace(from, '        await teardown(rec, handles);\n        commit();'), fn);
  const b = await run(m.exports, 'pre', async ({ casts, member }) => {
    await sleep(400);
    ok(!casts.some((c) => c.state === 'exited') && verdictOf(D.pidAlive(member)), 'CONTROL: 400 ms after the exit no exited commit has been sent — the member still holds the teardown', casts);
  });
  const bFirst = b.casts.find((c) => c.state === 'exited');
  ok(gateOf(bFirst) && bFirst.at - b.rec.endedAt >= DS.STOP_GRACE_MS && bFirst.memberAlive === false, `CONTROL: its exited commit came only after the grace ran out (${bFirst && bFirst.at - b.rec.endedAt} ms on the keeper's clock ≥ STOP_GRACE_MS) — the window closed that late`, bFirst);
});
await leg('⑨', async () => {
  console.log('⑨ lane lg-store-writes (主开发 2026-11-20 03:10Z) — on the hub the record file is the store writer\'s: a launch\'s record LANDS before its parts spawn');
  // the next start's marker census looks for the ids the FILE names: a part started for a record the disk never held is an orphan
  // nothing reaps (the release wrote the record at the call, before the spawn). A writer that does not land (a held storage): the
  // launch is refused by name, its record removed, NOTHING spawned. RED (anchored, in a copy): the wait cut — the part spawns.
  const DSRC = fs.readFileSync(path.join(repo, 'src/desktop-serve.js'), 'utf8');
  const LAND_A = "    if (!(await landedBeforeSpawn())) refuseUnlanded(id, 'opening an app');\n";
  ok(DSRC.split(LAND_A).length === 2, 'control setup: the launch\'s wait for its record\'s landing is found once in desktop-serve.js');
  const noApps = { catalogRows: () => [], refreshCatalog: async () => {}, witnessRows: () => [] };
  const run = async (mod, tag, { stopDuringWait = false } = {}) => {
    const named = [];
    let release = null;
    const W = { dirty: (f, o) => { named.push(o && o.name); }, durable: stopDuringWait ? () => new Promise((r) => { release = r; }) : async () => false, flushSync: () => ({ written: [], left: [] }), pending: () => true };
    const { mine, display } = counted();
    const ds = mod.install({ dataDir: path.join(root, `ds-${tag}`), env, display, backends: BACKENDS, registryRows: [ROWS[0]], log, now, tickMs: 3600e3, apps: noApps, writer: W });
    let err = null, id = null, state = null;
    const p = ds.launch({ appId: 'single' }, {}).then((v) => { id = v && v.id; state = v && v.state; }, (e) => { err = e && e.code; });
    if (stopDuringWait) {   // a Stop pressed while the record lands: the record is listed, its launch waits on the writer
      await until(() => release && Object.keys(ds._store().apps).length === 1, 5000);
      const sid = Object.keys(ds._store().apps)[0];
      try { await ds.stop(sid, { why: 'user' }); } catch { /* said below */ }
      release(true);
    }
    await p;
    // a spawn comes from the bring-up after the launch's answer: waited for (bounded), never a bare sleep
    await until(() => mine.length > 0, 1500);
    const out = { err, state, spawned: mine.length, records: Object.keys(ds._store().apps).length, named: [...new Set(named)] };
    if (id) { try { await ds.stop(id, { why: 'user', force: true }); } catch { /* the finally kills the kids */ } }
    ds.shutdown();
    return out;
  };
  const MX = mutantCopies('alo-land', repo).load('src/desktop-serve.js', anchored(DSRC, LAND_A, '    /* MUTANT: the parts spawn before the record lands */\n', 'alo-no-land'), 'alo-no-land');
  // 主开发's read wf_3c7fc92a-819: a Stop pressed WHILE the record lands — the launch never starts the parts of an ended record
  const ENDED_A = "    if (!(await landedBeforeSpawn())) refuseUnlanded(id, 'opening an app');\n    if (!M.isLiveState(rec.state) || stopping.has(id)) return view(rec);";
  ok(DSRC.split(ENDED_A).length === 2, 'control setup: the launch tests its record\'s state after the wait (found once)');
  // B-34bc: bringUp's first await (the window's start environment) asks the same question before anything starts — the copy
  // cuts BOTH, so this control still says what the launch's own check stops
  const START_A = '      const start = await (display.appStartEnv || displayFacts.appStartEnv)(base, { bins: f.bins });\n      if (gone()) return;\n';
  const MS = mutantCopies('alo-ended', repo).load('src/desktop-serve.js', anchored(anchored(DSRC, ENDED_A, "    if (!(await landedBeforeSpawn())) refuseUnlanded(id, 'opening an app');\n    /* MUTANT: the state is not tested after the wait */", 'alo-no-ended-check'), START_A, '      const start = await (display.appStartEnv || displayFacts.appStartEnv)(base, { bins: f.bins });\n      /* MUTANT: nor after the start environment */\n', 'alo-no-ended-check'), 'alo-no-ended-check');
  // each keeper its own record file, writer and count: side by side, so what must start nothing is watched for once (row B-7e49)
  const [r, x, sw, swx] = await Promise.all([run(DS, 'land-refused'), run(MX, 'land-cut'), run(DS, 'stop-during-wait', { stopDuringWait: true }), run(MS, 'stop-during-wait-red', { stopDuringWait: true })]);
  ok(r.err === 'desktop_apps_not_on_disk' && r.spawned === 0 && r.records === 0 && verdictOf(r.named.includes('desktop-apps.write')), '⑨ a launch whose record the writer has NOT landed is refused BY NAME — nothing spawned, the record removed (it went to the store writer, never written at the call)', r);
  ok(!x.err && x.spawned >= 1, 'CONTROL (the wait cut, in a copy): the part SPAWNS for a record the disk does not hold — an orphan at a crash (red)', x);
  ok(!sw.err && sw.spawned === 0 && sw.state !== 'starting', '⑨ a Stop pressed while the launch waits for its record to land: NOTHING is spawned for the ended record', sw);
  ok(swx.spawned >= 1, 'CONTROL (the state check cut, in a copy): the parts of an ENDED record are spawned (then reaped) — red', swx);
  // the two other launch roads hold the same line BETWEEN their record's commit and their bring-up (a RemoteApp, a browser's display)
  const roadPinned = (src, fn, label) => {
    const at = src.indexOf(`  async function ${fn}(`); if (at < 0) return false;
    const body = src.slice(at, src.indexOf('\n  async function ', at + 10) > 0 ? src.indexOf('\n  async function ', at + 10) : undefined);
    const line = `    commit(ACT);\n    if (!(await landedBeforeSpawn())) refuseUnlanded(id, '${label}');\n    if (!M.isLiveState(rec.state) || stopping.has(id)) return view(rec);`;
    const i = body.indexOf(line), b = body.indexOf('bringUp(rec, f)');
    return i > 0 && b > i && body.split(line).length === 2;
  };
  ok(gateOf(roadPinned(DSRC, 'launchRemoteApp', 'opening a RemoteApp')) && verdictOf(roadPinned(DSRC, 'launchDisplay', "starting a browser\\'s display")), '⑨ the RemoteApp and the browser display roads each land their record — committed as a person\'s act, urgent (主开发 r5776) —, and test its state, BEFORE their bring-up (pinned)');
  const RA_A = "    if (!(await landedBeforeSpawn())) refuseUnlanded(id, 'opening a RemoteApp');\n", BD_A = "    if (!(await landedBeforeSpawn())) refuseUnlanded(id, 'starting a browser\\'s display');\n";
  ok(!roadPinned(anchored(DSRC, RA_A, '', 'alo-ra-cut'), 'launchRemoteApp', 'opening a RemoteApp') && !roadPinned(anchored(DSRC, BD_A, '', 'alo-bd-cut'), 'launchDisplay', "starting a browser\\'s display"), 'CONTROL (each road\'s line cut, in a copy of the text): its pin goes red');
});
await leg('②b', async () => {
  console.log('②b row B-e5ba — TWO PAGES PRESS THE SAME APP AT THE SAME MOMENT: both wait for the disk before anything is written, and one program is started');
  const SRC = fs.readFileSync(path.join(repo, 'src/desktop-serve.js'), 'utf8'), AGAIN = '    const meanwhile = attachTo(); if (meanwhile) return meanwhile;\n    roomLeft();\n', quiet = { catalogRows: () => [], refreshCatalog: async () => {}, witnessRows: () => [] };
  const W = { dirty() { }, durable: async () => true, flushSync: () => ({ written: [], left: [] }), pending: () => false };
  const both = async (mod, tag, one, two, more = {}) => {
    const { mine, display } = counted(), ds = mod.install({ dataDir: path.join(root, `ds-${tag}`), env, display, backends: BACKENDS, registryRows: [ROWS[0], ROWS[1]], log, now, tickMs: 3600e3, apps: quiet, writer: W, ...more });
    const r = await Promise.all([one, two].map((appId) => ds.launch({ appId, ifRunning: 'attach' }, {}).then((v) => ({ id: v.id, attached: v.attached === true }), (e) => ({ refused: e.code })))), records = Object.keys(ds._store().apps).length;
    await until(() => mine.length >= records, 5000); const started = mine.length;
    for (const id of Object.keys(ds._store().apps)) { try { await ds.stop(id, { why: 'user', force: true }); } catch { /* the finally ends the kids */ } } ds.shutdown();
    return { r, records, started };
  };
  const RED = mutantCopies('alo-both', repo).load('src/desktop-serve.js', anchored(SRC, AGAIN, '', 'alo-judged-once'), 'alo-judged-once'), CAP = { ...require(path.join(repo, 'src/keeper-limits')), CONCURRENT_CAP: 1 };
  const [a, x, c, cx] = await Promise.all([both(DS, 'both', 'single', 'single'), both(RED, 'both-red', 'single', 'single'), both(DS, 'both-cap', 'single', 'gate', { limits: CAP }), both(RED, 'both-cap-red', 'single', 'gate', { limits: CAP })]);
  ok(a.records === 1 && a.started === 1 && a.r.filter((o) => o.attached).length === 1 && a.r[0].id === a.r[1].id, 'one record, one program, and the second page is led to the first one\'s', a);
  ok(x.records === 2, 'RED CONTROL (judged once, before the wait, in a copy): two records of the same app', x);
  ok(c.records === 1 && c.r.filter((o) => o.refused === 'cap').length === 1 && cx.records === 2, 'two different apps pressed so where one more may run: one starts, the other is refused by the ceiling\'s own name (RED: the copy starts both)', { c, cx });
});
await leg('⑩', async () => {
  console.log('⑩ lane lg-store-writes (主开发 2026-11-20 04:33Z) — the adoption judges only what the PREVIOUS life left: a launch made after a lift is never a leftover');
  // the scene: the record file held at the start, then read again — the hold lifts and the adoption starts, parked at its first await
  // (the fresh facts); a person presses Open in that window. Its record is THIS life's: it is neither torn down nor marked failed, it
  // starts. RED (anchored, in a copy): the adoption's own list cut — it judges the new record a dead hub's leftover.
  const DSRC = fs.readFileSync(path.join(repo, 'src/desktop-serve.js'), 'utf8');
  const PRIOR_A = "      if (!prior.has(rec.id)) continue;   // made after the adoption took its list: this life's, judged by its own bring-up\n";
  ok(DSRC.split(PRIOR_A).length === 2, 'control setup: the adoption skips a record it did not list (found once)');
  const noApps = { catalogRows: () => [], refreshCatalog: async () => {}, witnessRows: () => [] };
  // an app that simply STAYS (the singleton of ①–③ hands over to a copy still running and exits 0 — its own exit, not this leg's verdict)
  const STAY_ROW = { id: 'stay', label: 'Stay App', exec: script('stay-app', 'exec sleep 600'), args: [], category: 'app' };
  const run = async (mod, tag) => {
    const dataDir = path.join(root, `ds-${tag}`); fs.mkdirSync(dataDir, { recursive: true });
    const F = path.join(dataDir, 'desktop-apps.json'); fs.writeFileSync(F, JSON.stringify({ apps: {} }));
    let openGate = null; const parked = new Promise((r) => { openGate = r; });
    let adoptionAsked = false; const { mine, display } = counted();
    const disp = { ...display, hostFacts: async (o) => { if (o && o.fresh) { adoptionAsked = true; await parked; } return fakeDisplay.hostFacts(o); } };   // only the adoption asks fresh
    const W = { dirty() { }, durable: async () => true, flushSync: () => ({ written: [], left: [] }), pending: () => false };
    const rf = fs.readFileSync;
    fs.readFileSync = function (f, ...a) { if (String(f) === F) throw Object.assign(new Error('EIO: a stand-in i/o error'), { code: 'EIO' }); return rf.call(this, f, ...a); };
    let ds; try { ds = mod.install({ dataDir, env, display: disp, backends: BACKENDS, registryRows: [STAY_ROW], log, now, tickMs: 3600e3, apps: noApps, writer: W, unreadRetry: { firstMs: 15, maxMs: 30 } }); } finally { fs.readFileSync = rf; }
    const held0 = ds.held();
    await until(() => !ds.held() && adoptionAsked, 5000);   // lifted; the adoption parked at its first await
    let v = null, err = null;
    try { v = await ds.launch({ appId: 'stay' }, {}); } catch (e) { err = e && e.code; }
    await until(() => mine.length > 0, 3000);
    openGate();   // the adoption goes on and looks at its list
    await sleep(400);
    const rec = (v && ds._store().apps[v.id]) || {};
    const out = { held0, lifted: !ds.held(), err, state: rec.state || null, spawned: mine.length, lastError: rec.lastError || null };
    if (v) { try { await ds.stop(v.id, { why: 'user', force: true }); } catch { /* the finally kills the kids */ } }
    ds.shutdown();
    return out;
  };
  const MX = mutantCopies('alo-prior', repo).load('src/desktop-serve.js', anchored(DSRC, PRIOR_A, '      /* MUTANT: the adoption judges every live record */\n', 'alo-no-prior'), 'alo-no-prior');
  const [r, x] = await Promise.all([run(DS, 'lift-launch'), run(MX, 'lift-launch-red')]);   // nothing shared: the placed read is put back before either waits
  ok(gateOf(r.held0) && gateOf(r.lifted) && !r.err && r.spawned >= 1 && (r.state === 'launching' || r.state === 'ready'), '⑩ a launch made between the lift and the adoption\'s first look is THIS life\'s: neither torn down nor marked failed — it starts', r);
  ok(gateOf(x.lifted) && (x.state === 'failed' || x.state === 'exited'), 'CONTROL (the adoption\'s own list cut, in a copy): the person\'s new launch is judged a dead hub\'s leftover and ended (red)', x);
});
await leg('⑪', async () => {
  console.log('⑪ lane lg-store-writes (主开发 2026-11-20 04:59Z, list line 117\'s must) — a launch is told READY only once its adoptable record is ON DISK');
  // what the next life needs to adopt a running app (its parts' pids and start times, its display, its port) lands BEFORE «ready»:
  // a hub killed hard right after «ready» always adopts it (test-desktop-app-keeper §3 is the product's own crash proof). Here the
  // writer lands the launch's first record at once and HOLDS the landing the bring-up waits for: the record stays «launching»
  // with its parts recorded, and turns ready at the landing. RED (anchored, in a copy): the wait cut — «ready» over a record in the air.
  const DSRC = fs.readFileSync(path.join(repo, 'src/desktop-serve.js'), 'utf8');
  const READY_A = "      if (!(await landedForReady(id))) return;\n";
  ok(DSRC.split(READY_A).length === 2, 'control setup: the bring-up waits for its record\'s landing before «ready» (found once)');
  ok(DSRC.split("      commit();\n" + READY_A).length === 2, '⑪ the record is COMMITTED right before that wait (主开发 05:21Z): the record whose landing is awaited is the record as it stands then, by construction (a pin)');
  const noApps = { catalogRows: () => [], refreshCatalog: async () => {}, witnessRows: () => [] };
  const STAY2 = { id: 'stay2', label: 'Stay App 2', exec: script('stay-app-2', 'exec sleep 600'), args: [], category: 'app' };
  const run = async (mod, tag) => {
    let calls = 0, release = null;
    const W = { dirty() { }, durable: () => { calls++; return calls === 1 ? Promise.resolve(true) : new Promise((r) => { release = r; }); }, flushSync: () => ({ written: [], left: [] }), pending: () => true };
    const ds = mod.install({ dataDir: path.join(root, `ds-${tag}`), env, display: fakeDisplay, backends: BACKENDS, registryRows: [STAY2], log, now, tickMs: 3600e3, apps: noApps, writer: W });
    const v = await ds.launch({ appId: 'stay2' }, {});
    await until(() => release || ds._store().apps[v.id]?.state === 'ready', 8000);
    const held = { ...(ds._store().apps[v.id] || {}) };
    const out = { waitAsked: !!release, stateWhileInAir: held.state, partsRecorded: !!(held.pids && held.pids.x) };
    if (release) release(true);
    await until(() => ds._store().apps[v.id]?.state === 'ready', 5000);
    out.stateAtLanding = ds._store().apps[v.id]?.state;
    try { await ds.stop(v.id, { why: 'user', force: true }); } catch { /* the finally kills the kids */ }
    ds.shutdown();
    return out;
  };
  const r = await run(DS, 'ready-landed');
  ok(gateOf(r.waitAsked) && r.stateWhileInAir === 'launching' && gateOf(r.partsRecorded) && r.stateAtLanding === 'ready', '⑪ while its adoptable record is in the air the launch stays «launching» (its parts recorded); at the landing it is READY', r);
  const MX = mutantCopies('alo-ready', repo).load('src/desktop-serve.js', anchored(DSRC, READY_A, '      /* MUTANT: ready before the record lands */\n', 'alo-ready-early'), 'alo-ready-early');
  const x = await run(MX, 'ready-early');
  ok(!x.waitAsked && x.stateWhileInAir === 'ready', 'CONTROL (the wait cut, in a copy): «ready» while the record the next life needs is still in the air — a hard end then loses the app (red)', x);
});
await leg('⑧', async () => {
  console.log('⑧ lane launch-picture-size — a launch with a PICTURE SIZE: born pinned, a keeper-fixed rung started AT the pin, an unpinnable rung refused by name');
  const PINAPP = script('pin-app', 'exec sleep 600');
  const ROW = { id: 'pin-app', label: 'Pin App', exec: PINAPP, args: [], category: 'app' };
  const noApps = { catalogRows: () => [], refreshCatalog: async () => {}, witnessRows: () => [] };
  const geoms = [];
  const disp = { ...fakeDisplay, RECIPES: Object.freeze({ 'fake-x': async (ctx) => { geoms.push(ctx.geometry); return fakeDisplay.RECIPES['fake-x'](ctx); } }) };
  const withFit = (cell) => Object.freeze([Object.freeze({ ...BACKENDS[0], fit: Object.freeze({ fakex: cell }) })]);
  const ds = DS.install({ dataDir: path.join(root, 'ds-pin'), env, display: disp, backends: withFit('fixed'), registryRows: [ROW], log, now, tickMs: 3600e3, apps: noApps });
  const a = await ds.launch({ appId: 'pin-app', pin: '1280x720' }, {});
  ok(gateOf(a.pin) && a.pin.w === 1280 && a.pin.h === 720, 'pin 1280x720 ⇒ the record is BORN pinned (the launch\'s own answer carries it)', a.pin);
  const ra = await until(() => { const r = ds.get(a.id); return r && r.state === 'ready' ? r : null; });
  ok(gateOf(ra) && gateOf(ra.pin) && ra.pin.w === 1280 && geoms[0] === '1280x720', 'a keeper-fixed rung (fit \'fixed\' — Xvfb+x11vnc) starts its X server AT the pin', { geoms, pin: ra && ra.pin, err: ra && ra.lastError });
  const b = await ds.launch({ appId: 'pin-app', pin: null }, {});
  await until(() => { const r = ds.get(b.id); return r && r.state === 'ready' ? r : null; });
  ok(!('pin' in ds.get(b.id)) && geoms[1] === '1280x800', 'no pin ⇒ unpinned, and the X server takes the keeper\'s own geometry', { geoms, rec: ds.get(b.id).pin });
  let e1 = null; try { await ds.launch({ appId: 'pin-app', pin: '100x100' }, {}); } catch (x) { e1 = x; }
  ok(gateOf(e1) && e1.code === 'size_out_of_bounds' && gateOf(/width 100 is outside 320–7680 pixels/.test(e1.message)) && geoms.length === 2, 'a bad size ⇒ refused in parsePin\'s own words before anything starts', e1 && e1.message);
  for (const id of [a.id, b.id]) { try { await ds.stop(id, { why: 'user' }); } catch { } }
  ds.shutdown?.();
  for (const [cell, name] of [[null, 'no fit cell (this suite\'s rung)'], ['shared', 'the shared desktop\'s \'shared\''], ['follows', 'Xvnc\'s \'follows\'']]) {
    const d2 = DS.install({ dataDir: path.join(root, `ds-pin-${cell}`), env, display: disp, backends: cell ? withFit(cell) : BACKENDS, registryRows: [ROW], log, now, tickMs: 3600e3, apps: noApps });
    const n0 = d2.listApps().length, g0 = geoms.length;
    let e2 = null; try { await d2.launch({ appId: 'pin-app', pin: '1920x1080' }, {}); } catch (x) { e2 = x; }
    ok(gateOf(e2) && e2.code === 'pin_unsupported' && gateOf(/vnc-display \(fakex\)/.test(e2.message)) && gateOf(/the picture follows the pane/.test(e2.message)) && gateOf(/Follow the pane/.test(e2.message)) && d2.listApps().length === n0 && geoms.length === g0,
      `${name}: pin_unsupported BY NAME (the backend named, the picture follows the pane there, where to change it) — no record, no X server`, e2 && e2.message);
    d2.shutdown?.();
  }
});
await leg('⑭', async () => {
  console.log('⑭ B-f633\'s follow (r15054) — THE FIRST FIT WAITS FOR THE APP\'S OWN WINDOW: the window manager\'s helper, alone on the display before a slow app maps, neither is fitted nor ends the quick asks; and they end by their bound');
  const SLOW = script('slow-app', 'exec sleep 600');
  const ROW = { id: 'slow-app', label: 'Slow App', exec: SLOW, args: [], category: 'app' };
  const noApps = { catalogRows: () => [], refreshCatalog: async () => {}, witnessRows: () => [] };
  const FITTED = Object.freeze([Object.freeze({ ...BACKENDS[0], fit: Object.freeze({ fakex: 'fixed' }) })]);
  // the rows xwininfo gives: the manager's 5×5 helper (measured on xfwm4), a nameless window as large as the root (a compositing
  // manager's — its shape is taken from the X server's code, not measured), and the app in its frame
  const helper = { id: 33, depth: 1, w: 5, h: 5, x: -1000, y: -1000, cls: 'Xfwm4', instance: 'xfwm4', name: 'Xfwm4' };
  const overlay = { id: 34, depth: 1, w: 1280, h: 800, x: 0, y: 0, cls: null, instance: null, name: null };
  const app = [{ id: 30, depth: 1, w: 494, h: 350, x: 393, y: 225, cls: null, instance: null, name: null }, { id: 31, depth: 2, w: 484, h: 316, x: 398, y: 254, cls: 'XTerm', instance: 'xterm', name: 'the slow app' }];
  const PAST = 15000 + 1; // the keeper's own budget for the quick asks (FIT_FIRST_WINDOW_MS), moved by the leg's clock, never waited
  /** one slow app on `mod`: `rowsAt(look)` is what the display holds at the keeper's n-th look; `past` ⇒ the budget runs out during the first */
  const scene = async (mod, tag, rowsAt, { past = false } = {}) => {
    let ahead = 0; const s = { looks: 0, acts: [] };
    const display = { ...fakeDisplay, displaySize: async () => ({ ok: true, w: 1280, h: 800 }), viewableWindows: async () => new Set([30, 31, 33, 34]),
      windowTree: async () => { const rows = rowsAt(++s.looks); if (past) ahead = PAST; return { ok: true, why: null, rows, text: JSON.stringify(rows) }; },
      applyWindowPlan: async ({ plan }) => { s.acts.push(plan.main.id); return { ok: true, ms: 0, via: 'wm' }; } };
    const ds = mod.install({ dataDir: path.join(root, `ds-first-${tag}`), env, display, backends: FITTED, registryRows: [ROW], log, now: () => Date.now() + ahead, tickMs: 3600e3, apps: noApps }); // no tick: the quick asks alone can fit it
    const { id } = await ds.launch({ appId: 'slow-app' }, {});
    s.read = () => { const r = ds.get(id); return { looks: s.looks, acts: [...s.acts], fit: r.fit && r.fit.ok ? `${r.fit.wid} ${r.fit.why}` : null, title: r.appTitle || null, state: r.state }; };
    s.end = async () => { try { await ds.stop(id, { why: 'user' }); } catch { } ds.shutdown?.(); };
    return s;
  };
  const DSRC = fs.readFileSync(path.join(repo, 'src/desktop-serve.js'), 'utf8'), ASRC = fs.readFileSync(path.join(repo, 'src/desktop-apps.js'), 'utf8'), FSRC = fs.readFileSync(path.join(repo, 'src/desktop-fit.js'), 'utf8');
  const MF = mutantCopies('alo-first', repo);
  const fitFile = MF.write('src/desktop-fit.js', anchored(FSRC, 'const shown = (w) => w.mapped !== false && windowSized(w);', 'const shown = (w) => w.mapped !== false && w.w > 1 && w.h > 1;', 'the release size rule'), 'fit');
  const appsFile = MF.write('src/desktop-apps.js', anchored(ASRC, "require('./desktop-fit.js')", `require(${JSON.stringify(fitFile)})`, 'the model over that rule'), 'apps');
  const SMALL = MF.load('src/desktop-serve.js', anchored(DSRC, "const M = require('./desktop-apps');", `const M = require(${JSON.stringify(appsFile)});`, 'the keeper over that model'), 'small');
  const ENDS = 'if (plan.main.cls || plan.main.name || !(f.firstUntil && t < f.firstUntil)) f.firstUntil = 0;';
  const ANY = MF.load('src/desktop-serve.js', anchored(DSRC, ENDS, 'if (true) f.firstUntil = 0; // the release: any main ends them', 'any main ends the asks'), 'any');
  const NOBOUND = MF.load('src/desktop-serve.js', anchored(anchored(DSRC, 'if (f.firstUntil && t < f.firstUntil && !stopping.has(id)) scheduleFit(', 'if (f.firstUntil && !stopping.has(id)) scheduleFit(', 'the bound with no window'), ENDS, 'if (plan.main.cls || plan.main.name) f.firstUntil = 0;', 'the bound with a nameless one'), 'nobound');
  const late = (first) => (look) => (look < 2 ? first : [...first, ...app]);
  const all = await Promise.all([
    scene(DS, 'late', late([helper])), scene(SMALL, 'late-small', late([helper])),
    scene(DS, 'overlay', late([overlay, helper])), scene(ANY, 'overlay-any', late([overlay, helper])),
    scene(DS, 'never', () => [helper], { past: true }), scene(NOBOUND, 'never-nobound', () => [helper], { past: true }),
    scene(DS, 'bare', () => [overlay, helper], { past: true }), scene(NOBOUND, 'bare-nobound', () => [overlay, helper], { past: true }),
  ]);
  try {
    const [lateOk, lateRed, overOk, overRed, neverOk, neverRed, bareOk, bareRed] = all;
    // every «no more» below is read at one moment: both copies with no bound have asked four times, twice what the keeper itself may
    await until(() => neverRed.looks >= 4 && bareRed.looks >= 4 && overOk.acts.length > 0 && lateOk.acts.length > 0);
    const r = Object.fromEntries(Object.entries({ lateOk, lateRed, overOk, overRed, neverOk, neverRed, bareOk, bareRed }).map(([k, s]) => [k, s.read()]));
    ok(r.lateOk.looks === 2 && r.lateOk.acts.length === 1 && r.lateOk.fit === '31 ready' && r.lateOk.title === 'the slow app', 'the helper alone at the first look, the app at the second: ONE fit, the app\'s own window, by the first asks (\'ready\', no tick in this keeper), and the title is the app\'s', r.lateOk);
    ok(r.lateRed.looks === 1 && r.lateRed.fit === '33 ready' && r.lateRed.title === 'Xfwm4', 'RED CONTROL (the release\'s size rule, «larger than 1×1»): the helper is fitted at the first look, the window is titled after it, and nobody looks again', r.lateRed);
    ok(r.overOk.fit === '31 ready' && r.overOk.acts.length === 1 && r.overOk.title === 'the slow app', 'a NAMELESS window as large as the display beside the helper is not the app either: asked again, and the app\'s own window is the one fitted', r.overOk);
    ok(r.overRed.looks === 1 && r.overRed.acts.length === 0 && r.overRed.fit === null, 'RED CONTROL (any main ends the quick asks): the nameless one reads as settled at the first look and the app that maps after it is not fitted', r.overRed);
    ok(r.neverOk.looks === 2 && r.neverOk.acts.length === 0 && r.neverOk.fit === null && r.neverOk.title === null && r.neverOk.state === 'ready', `a display whose ONLY window stays 5×5 for ever ends its quick asks by the bound: the look in which the 15 s ran out had asked for one more, and that one is the last (${r.neverOk.looks} looks, nothing fitted, nothing named)`, r.neverOk);
    ok(r.bareOk.looks === 2 && r.bareOk.acts.length === 0, `so does one whose main stays the nameless window (${r.bareOk.looks} looks)`, r.bareOk);
    ok(r.neverRed.looks >= 4 && r.bareRed.looks >= 4, `RED CONTROL (both asks without the bound): the two went on asking, ${r.neverRed.looks} and ${r.bareRed.looks} looks in the same time`, { neverRed: r.neverRed, bareRed: r.bareRed });
  } finally { await Promise.all(all.map((s) => s.end())); }
});
await leg('⑫', async () => {
  console.log('⑫ B-34bc — every child of an app window starts with a UTF-8 character type when the hub names no locale; a person\'s own locale is never replaced');
  const LOC = script('locale-app', 'printf \'LC_ALL=%s\\nLC_CTYPE=%s\\nLANG=%s\\n\' "$LC_ALL" "$LC_CTYPE" "$LANG" > "$1"\nexec sleep 600');
  const noApps = { catalogRows: () => [], refreshCatalog: async () => {}, witnessRows: () => [] };
  const DSRC = fs.readFileSync(path.join(repo, 'src/desktop-serve.js'), 'utf8');
  const UTF8 = /\.utf-?8(@|$)/i;
  const pairs = (text, sep) => Object.fromEntries(text.split(sep).filter(Boolean).map((kv) => [kv.slice(0, kv.indexOf('=')), kv.slice(kv.indexOf('=') + 1)]));
  const environOf = (pid) => { try { return pairs(fs.readFileSync(`/proc/${pid}/environ`, 'utf8'), '\0'); } catch { return null; } };
  const three = (e) => e && { LC_ALL: e.LC_ALL || '', LC_CTYPE: e.LC_CTYPE || '', LANG: e.LANG || '' };
  // the HELPERS' road: the window manager and the portal bus start from ctx.x11Env(...) — the leg's own recipe starts a REAL helper
  // child from it (the locale app itself: it writes the three names it was born with to its file at once, then sleeps), so what
  // it started with is read whatever the keeper does with an unrecorded member of the session afterwards
  let helperOut = null;
  const disp = { ...fakeDisplay, RECIPES: Object.freeze({ 'fake-x': async (ctx) => {
    if (helperOut) { const h = await D.spawnDetached(LOC, [helperOut], { env: ctx.x11Env(FAKE_DISPLAY), logFd: ctx.logFd, name: 'fake-helper' }).spawned; kids.push(h.pid); }
    return fakeDisplay.RECIPES['fake-x'](ctx);
  } }) };
  /** one launch of the locale app on `mod` under the hub env `envFn` ⇒ what the APPLICATION, the DISPLAY SERVER and the HELPERS' road started with */
  const run = async (mod, tag, envFn) => {
    const out = path.join(root, `locale-${tag}`); fs.rmSync(out, { force: true });
    const ROW = { id: 'locale', label: 'Locale App', exec: LOC, args: [out], category: 'app' };
    const ds = mod.install({ dataDir: path.join(root, `ds-loc-${tag}`), env: envFn, display: disp, backends: BACKENDS, registryRows: [ROW], log, now, tickMs: 3600e3, apps: noApps });
    helperOut = `${out}-helper`; fs.rmSync(helperOut, { force: true });
    try {
      const id = (await ds.launch({ appId: 'locale' }, {})).id;
      const r = await until(() => { const x = ds.get(id); return x && x.state !== 'launching' ? x : null; });
      await until(() => fs.existsSync(out) && fs.readFileSync(out, 'utf8').includes('LANG='));
      const app = fs.existsSync(out) ? three(pairs(fs.readFileSync(out, 'utf8').trim(), '\n')) : null;
      const server = r && r.pids && r.pids.x ? three(environOf(r.pids.x)) : null;
      try { await ds.stop(id, { why: 'user' }); } catch { }
      await until(() => fs.existsSync(helperOut) && fs.readFileSync(helperOut, 'utf8').includes('LANG='));
      const helpers = fs.existsSync(helperOut) ? three(pairs(fs.readFileSync(helperOut, 'utf8').trim(), '\n')) : null;
      return { state: r && r.state, app, server, helpers };
    } finally { ds.shutdown?.(); }
  };
  const bare = await run(DS, 'bare', env);   // this suite's hub env: PATH and HOME, no locale
  ok(bare.state === 'ready' && !!bare.app && gateOf(UTF8.test(bare.app.LC_CTYPE)) && !bare.app.LC_ALL && !bare.app.LANG && !!bare.server && bare.server.LC_CTYPE === bare.app.LC_CTYPE && !!bare.helpers && bare.helpers.LC_CTYPE === bare.app.LC_CTYPE,
    `⑫ a hub env that names no locale ⇒ the APPLICATION, its DISPLAY SERVER and a HELPER (a real child started from ctx.x11Env) all start with LC_CTYPE ${bare.app && bare.app.LC_CTYPE} (a UTF-8 character type), and no other locale name`, bare);
  const cee = await run(DS, 'cee', () => ({ ...env(), LANG: 'C' }));   // B-fbbe (r7934 (c)): «none named» widened to «none, C or POSIX»
  ok(cee.state === 'ready' && !!cee.app && cee.app.LANG === 'C' && gateOf(UTF8.test(cee.app.LC_CTYPE)) && !cee.app.LC_ALL && !!cee.server && cee.server.LC_CTYPE === cee.app.LC_CTYPE,
    `⑫ B-fbbe: a hub env that names LANG=C ⇒ the application and its display server start with LC_CTYPE ${cee.app && cee.app.LC_CTYPE} beside LANG=C (the character type alone)`, cee);
  const own = await run(DS, 'own', () => ({ ...env(), LANG: 'fr_FR.ISO-8859-1' }));
  ok(own.state === 'ready' && !!own.app && own.app.LANG === 'fr_FR.ISO-8859-1' && !own.app.LC_CTYPE && !own.app.LC_ALL && !!own.server && own.server.LANG === 'fr_FR.ISO-8859-1' && !own.server.LC_CTYPE && !!own.helpers && own.helpers.LANG === 'fr_FR.ISO-8859-1' && !own.helpers.LC_CTYPE,
    '⑫ a person\'s OWN locale (LANG=fr_FR.ISO-8859-1, not UTF-8) is never replaced: the app, its display server and the helper start with it, no LC_CTYPE added', own);
  const MX = mutantCopies('alo-locale', repo).load('src/desktop-serve.js', anchored(DSRC, '      base = start.env;\n', '', 'alo-no-locale'), 'alo-no-locale');
  const red = await run(MX, 'red', env);
  ok(red.state === 'ready' && !!red.app && !red.app.LC_CTYPE && !red.app.LC_ALL && !red.app.LANG && !!red.server && !red.server.LC_CTYPE && !!red.helpers && !red.helpers.LC_CTYPE,
    '⑫ RED CONTROL: bringUp without its start environment (a copy of desktop-serve) ⇒ the app, its display server and the helper start with NO locale at all — the C locale', red);
});
  console.log('⑬ B-93e7\'s last site (lane bl-machines-b, 主开发 r5680) — on a paired machine (no writer handed) the desktop apps\' store takes its name only after ONE sync of its temp, through the device\'s one door');
  {
    const DF = require(path.join(repo, 'src/agentd/durable-file.js'));
    const noApps13 = { catalogRows: () => [], refreshCatalog: async () => {}, witnessRows: () => [] };
    const DSRC13 = fs.readFileSync(path.join(repo, 'src/desktop-serve.js'), 'utf8');
    // THE PLACER — the calls of a file under this section's own folder, in order; a code placed at its sync or at its rename
    const D13 = path.join(root, 'ds-door'); fs.mkdirSync(D13, { recursive: true });
    const real = { openSync: fs.openSync, writeSync: fs.writeSync, fsyncSync: fs.fsyncSync, closeSync: fs.closeSync, renameSync: fs.renameSync, writeFileSync: fs.writeFileSync };
    const calls = [], fdp = new Map(); let refuseSync = null, refuseRename = null;
    const under = (p) => typeof p === 'string' && path.resolve(p).startsWith(D13 + path.sep);
    fs.openSync = function (p, ...a) { const fd = real.openSync.call(this, p, ...a); if (under(p)) { fdp.set(fd, path.resolve(p)); calls.push(['open', path.resolve(p)]); } return fd; };
    fs.writeSync = function (fd, ...a) { if (fdp.has(fd)) calls.push(['write', fdp.get(fd)]); return real.writeSync.call(this, fd, ...a); };
    fs.fsyncSync = function (fd) { if (fdp.has(fd)) { calls.push(['fsync', fdp.get(fd)]); if (refuseSync) throw Object.assign(new Error(`${refuseSync}: placed by the suite`), { code: refuseSync }); } return real.fsyncSync.call(this, fd); };
    fs.closeSync = function (fd) { if (fdp.has(fd)) { calls.push(['close', fdp.get(fd)]); fdp.delete(fd); } return real.closeSync.call(this, fd); };
    fs.renameSync = function (a, b) { if (under(a)) { calls.push(['rename', path.resolve(a), path.resolve(b)]); if (refuseRename) throw Object.assign(new Error(`${refuseRename}: placed by the suite at the rename`), { code: refuseRename }); } return real.renameSync.call(this, a, b); };
    fs.writeFileSync = function (p, ...a) { if (under(p)) calls.push(['writeFile', path.resolve(p)]); return real.writeFileSync.call(this, p, ...a); };
    try {
      /** the order of the write that took `file`'s name after calls[from]: its temp written, synced ONCE, then renamed onto it */
      const orderOn = (file, from) => {
        const cs = calls.slice(from), F = path.resolve(file);
        const ren = cs.findIndex((c) => c[0] === 'rename' && c[2] === F), tmp = ren >= 0 ? cs[ren][1] : null;
        const w = tmp ? cs.reduce((n, c, i) => (i < ren && (c[0] === 'write' || c[0] === 'writeFile') && c[1] === tmp ? i : n), -1) : -1;
        const s = tmp ? cs.findIndex((c, i) => i < ren && c[0] === 'fsync' && c[1] === tmp) : -1;
        return { ok: ren >= 0 && w >= 0 && s > w && cs.filter((c) => c[0] === 'fsync' && c[1] === tmp).length === 1, ren, w, s };
      };
      const temps = (file) => fs.readdirSync(path.dirname(file)).filter((n) => n.startsWith(path.basename(file) + '.') && n.endsWith('.tmp'));
      /** one paired machine's keeper (no writer handed: the device agent's road) and ONE write of its store by a reshape (a migration's own road) */
      const scene = (mod, tag) => {
        const said = [], dataDir = path.join(D13, tag);
        const ds = mod.install({ dataDir, env, display: fakeDisplay, backends: BACKENDS, registryRows: [], log: { log: () => { }, warn: (s) => said.push(String(s)), error: () => { } }, now, tickMs: 3600e3, apps: noApps13 });
        const file = path.join(dataDir, DS.STORE_FILE);
        const write = () => { const mark = calls.length; let threw = null; try { ds.reshapeStore(() => { }); } catch (e) { threw = e; } return { o: orderOn(file, mark), threw }; };
        return { ds, said, file, write };
      };
      const a = scene(DS, 'door'); const a1 = a.write();
      const read = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
      ok(gateOf(a1.o.ok) && !a1.threw && !!read(a.file) && !a.said.some((l) => /synced|could not write/.test(l)) && temps(a.file).length === 0,
        '⑬ THE STORE (the desktop apps\' records on a paired machine) takes its name only after ONE sync of its temp — written, synced, renamed; read back whole; nothing said', a1.o);
      refuseSync = 'EIO'; const a2 = a.write(); const a3 = a.write(); refuseSync = null;
      const w = `[desktop] ${DF.refusedSyncWords('the desktop apps\' store', 'EIO')}`;
      ok(a2.o.s >= 0 && a2.o.ren >= 0 && a3.o.ren >= 0 && !!read(a.file) && a.said.filter((l) => l === w).length === 1 && temps(a.file).length === 0,
        '⑬ THE RECORD LAW (line 1054): a REFUSED sync (EIO, placed) is SAID once in the agent\'s [desktop] words and the store still lands (a second write says nothing)', a.said.slice(0, 3));
      const before = fs.readFileSync(a.file); refuseRename = 'EIO'; const a4 = a.write(); refuseRename = null;
      ok(gateOf(fs.readFileSync(a.file).equals(before)) && temps(a.file).length === 0 && verdictOf(a.said.some((l) => /could not write desktop-apps\.json: EIO: placed by the suite at the rename/.test(l))),
        '⑬ a write that FAILS at the rename (EIO, placed) is said by writeAtCall\'s own words — the store before it WHOLE (the same bytes), no temp left', a.said.slice(-2));
      try { a.ds.shutdown(); } catch { }
      const REL = anchored(DSRC13, /function writeJsonAtomic\(file, obj, say = null\) \{\n  DFILE\.writeDurable\([^\n]*\n\}\n/, () => 'function writeJsonAtomic(file, obj) {\n  const tmp = `${file}.${process.pid}.tmp`;\n  fs.writeFileSync(tmp, JSON.stringify(obj, null, 2));\n  fs.renameSync(tmp, file);\n}\n', 'the release store write');   // stale-pins: kept — the release's form, the red control's text
      const MXD = mutantCopies('alo-door', repo).load('src/desktop-serve.js', REL, 'alo-release-store');
      const x = scene(MXD, 'release'); const x1 = x.write();
      ok(!x1.o.ok && x1.o.s < 0 && x1.o.ren >= 0 && !!read(x.file), 'RED CONTROL (the release\'s write: a temp written and renamed, no sync; its witness: the rename onto the store was seen): the store takes its name with no sync — red', x1.o);
      try { x.ds.shutdown(); } catch { }
    } finally { Object.assign(fs, real); }
  }

} catch (e) {
  ok(false, 'the suite ran to its end', e && e.stack);
} finally {
  try { keeper.shutdown(); } catch {}
  for (const id of keeper.listApps().filter((r) => M.isLiveState(r.state)).map((r) => r.id)) { try { await keeper.stop(id, { why: 'user' }); } catch {} }
  for (const p of kids) { try { process.kill(p, 'SIGKILL'); } catch {} }
  fs.rmSync(root, { recursive: true, force: true });
}
// r7308 (主开发 r7297 / r7308 / r7322, lane card-door-in-chat — THE SHORT-READ LAW): an app's notifications journal read SHORT (the
// first read answers its first line only, then 0) moves the cursor by the bytes READ — the unread notice is read at the next drain,
// never skipped for good. RED CONTROL: the release's cursor (to the file's size)
{
  const noApps0 = { catalogRows: () => [], refreshCatalog: async () => {}, witnessRows: () => [] };
  const notesLeg = async (mod, tag) => {
    const ds = mod.install({ dataDir: path.join(root, `ds-notes-${tag}`), env, display: fakeDisplay, backends: BACKENDS, registryRows: [], log, now, tickMs: 3600e3, apps: noApps0 });
    try {
      const id = 'app-notes-' + tag; ds._store().apps[id] = { id, notify: 'on' };
      const dir = path.join(ds.logRoot, id, 'portal'); fs.mkdirSync(dir, { recursive: true });
      const l1 = JSON.stringify({ nid: 1, app: 'Made-up', summary: 'the first notice', at: 1 }) + '\n', l2 = JSON.stringify({ nid: 2, app: 'Made-up', summary: 'the second notice', at: 2 }) + '\n';
      const noteFile = path.join(dir, 'notify.jsonl'); fs.writeFileSync(noteFile, l1 + l2);
      const ro = fs.promises.open; let k = 0;   // the look is off the loop since row B-e5ba: the descriptor's own read answers short
      fs.promises.open = async function (f, ...a) {
        const fh = await ro.call(this, f, ...a); if (String(f) !== noteFile) return fh;
        const rr = fh.read.bind(fh); fh.read = async (b, off, len, pos) => { if (k >= 2) return rr(b, off, len, pos); const c = k++ === 0 ? Math.min(Buffer.byteLength(l1), len) : 0; return c > 0 ? rr(b, off, c, pos) : { bytesRead: 0, buffer: b }; };
        return fh;
      };
      let first; try { first = (await ds.notifications(id)).notes.map((x) => x.nid); } finally { fs.promises.open = ro; }
      return { first, second: (await ds.notifications(id)).notes.map((x) => x.nid) };
    } finally { try { ds.shutdown(); } catch { } }
  };
  const g = await notesLeg(DS, 'tree');
  ok(JSON.stringify(g.first) === '[1]' && JSON.stringify(g.second) === '[1,2]', `r7308 the journal read short: the first drain takes the notice it READ (${JSON.stringify(g.first)}), the next drain the one it had not (${JSON.stringify(g.second)}) — none skipped`, g);
  const DSRC = fs.readFileSync(path.join(repo, 'src/desktop-serve.js'), 'utf8');
  const Rel = mutantCopies('launch-once-short-read', repo).load('src/desktop-serve.js', anchored(DSRC, '    n.off = from + got;\n', '    n.off = size;\n', 'r7308 the release cursor'), 'release-notes-cursor');
  const r = await notesLeg(Rel, 'release');
  ok(!r.second.includes(2), `r7308 RED CONTROL (the release's cursor, to the size): the second notice is skipped for good (${JSON.stringify(r.second)})`, r);
}

console.log(`\n${fail ? `${fail} FAILED` : 'ALL PASS'} (${pass}) in ${((Date.now() - T0) / 1000).toFixed(1)} s`);
process.exit(fail ? 1 : 0);
