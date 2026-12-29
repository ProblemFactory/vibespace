// scripts/lib/launch-once-world.mjs — THE ONE WORLD of test-app-launch-once and test-app-launch-once-ends (lane bl-ci, 主开发 r18795): the first suite's own lines, moved word
// for word — its check and its waits, its scratch folder and home, the fake apps, the fake display and the rung over it, the keeper's clock that can be moved on, the REAL keeper.
// Each suite has its own scratch root and its own keeper.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { scratch } from '../scratch.mjs';
import { idOf } from './ends-by-identity.mjs';
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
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
const kids = [];   // what a scene started, each by its identity: ended by it (endIds), never by a bare number
/** the fake display with a count of its own: what ONE keeper started, so keepers run side by side (row B-7e49) */
const counted = () => { const mine = []; return { mine, display: { ...fakeDisplay, RECIPES: Object.freeze({ 'fake-x': (ctx) => fakeDisplay.RECIPES['fake-x'](ctx, mine) }) } }; };
const fakeDisplay = {
  ...D,
  xFilesRoot: root,   // r7369 (lane bl-windows): the teardown's display-files judgement looks in this suite's scratch, never the shared /tmp
  hostFacts: async () => ({ hostId: null, bins: { fakex: '/bin/true' }, xpra: null, browsers: {}, office: { exec: null, path: null, program: null, confinement: null, modules: null }, at: Date.now() }),
  RECIPES: Object.freeze({
    'fake-x': async (ctx, mine = null) => {
      const c = await D.spawnDetached('sleep', ['600'], { env: ctx.base, logFd: ctx.logFd, name: 'fake-x' }).spawned;
      kids.push(idOf(c.pid)); if (mine) mine.push(c.pid);
      ctx.onPart('x', c, { display: FAKE_DISPLAY, port: 1, alsoServer: true });
      return { display: FAKE_DISPLAY, port: 1, shared: false, wm: false };
    },
  }),
  pictureFile: (o) => D.pictureFile({ ...o, env: { TMPDIR: root } }),   // its own folder for a picture's file, never the shared /tmp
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
const moveOn = (ms) => { skew += ms; };   // the keeper's clock goes on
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

export { require, repo, D, DS, M, pass, fail, ok, sleep, until, T0, root, home, bin, script, HELPER, CHROME, FAKE_DISPLAY, kids, counted, fakeDisplay, BACKENDS, ROWS, moveOn, now, lines, log, notices, env, keeper, settle, ended, appPid, leg };
