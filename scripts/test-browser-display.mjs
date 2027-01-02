#!/usr/bin/env node
// HEADED IS A PREFERENCE, THE DISPLAY IS A FACT (lane headless-fallback, 2026-09-28 — the dev box at the GDM login
// screen after a reboot: every agent browser launch failed "Failed to connect to Wayland display … The platform failed
// to initialize", because ~/.agent-browser/config.json asks headed + --ozone-platform=wayland). FAST tier: the PURE rule
// (src/browser-display.js), the SHARED probe over real unix sockets in a scratch runtime dir (src/browser-facts.js
// probeDisplay), and the REAL keeper + routes + the shipped vibespace-browser over a FAKE agent-browser that behaves as
// measured on 0.38.1 + Chrome 154: a headed launch pinned to Wayland with no Wayland socket fails with the measured
// words, a headless one launches whatever the ozone arg says, and a later call whose view (headed, args, idle) differs
// from its daemon's launch RESTARTS it. Scratch dirs and an isolated $HOME only — no real browser, no display touched.
//
//   ① PURE tables: runtimeDirOf / parseX11Display / displayCandidates / displayVerdict (env × sockets: named, scanned,
//      stale, a regular file, abstract X, TCP DISPLAY, alive:null), launchPlan (wanted × display, both args shapes),
//      applyPlan, displayFact (+ recovered), the words; patched-copy controls (a verdict that counts a stale socket, a
//      plan that keeps the Wayland pin) caught by the same tables.
//   ② the probe: a listening socket counts, a killed server's socket file does not, a regular file does not, the lowest
//      live wayland-N wins, DISPLAY's X socket in an injected dir.
//   ③ the keeper: no display ⇒ a rung-N ephemeral, a rung-D ephemeral (its pairs' own config) and a named profile each
//      LAUNCH headless with the Wayland pin dropped (the user file byte-identical), the fact on the record / the digest /
//      the ephemerals row, the agent told ONCE (the launch's verb), later verbs name the same planned file (no restart);
//      the display comes back ⇒ the next launch is headed again (+ WAYLAND_DISPLAY named) and says so; Settings' route;
//      CONTROLS (patched keeper copies): the launch without the fact reproduces the incident (launch_failed, the
//      measured words); /resolve naming the base file makes the agent's verb restart the daemon into the same failure.
//   ④ the owner's surfaces: the words (src/lib/browser-display-words.js — headless / another display / the window is
//      back / Settings' line), zh + ja for every sentence (zh = the brief's words), and the wiring pins: the Agent browser
//      panel's rows, the switch dialog, the live view's note, Settings' read-only line, the CLI's note.
import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import crypto from 'node:crypto';
import { execFile, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { scratch, scratchHome, endRootedProcesses, anchored } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { suiteBirths } from './lib/suite-births.mjs';   // B-a2fc (主开发 r16016): what the stand-in below starts is held by its own birth, pid AND start, and ended by it
import { zhSays } from './lib/zh-words.mjs';   // what the page says in Chinese, by its English: a name that changes everywhere at once changes here with it
const require = createRequire(import.meta.url);
const landedU5b = () => { try { require('../src/store-writer.js').storeWriter().flushSync(); } catch { } };   // lane lg-store-writes U5b: browser-profiles.json is the store writer's — a read or a fixture write of the FILE lands what the writer owes first (the release's order)
const D = require('../src/browser-display.js');
const F = require('../src/browser-facts.js');
const B = require('../src/browser-profiles.js');
const S = require('../src/browser-stream.js');

let pass = 0, fail = 0;
const ok = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (extra !== undefined ? '\n    ' + String(typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 700) : '')); } return !!c; };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const REPO = new URL('..', import.meta.url).pathname;
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const ROOT = scratch('browser-display');
fs.rmSync(ROOT, { recursive: true, force: true });
fs.mkdirSync(ROOT, { recursive: true });
const fakeHome = scratchHome('browser-display-home', fs, ['.agent-browser', '.vibespace']);
const BORN = suiteBirths(ROOT, ok);   // the stand-in writes the birth of what it starts there; each part's end reads them all
const servers = [];
let srv = null;
function cleanup() {
  for (const d of [ROOT, fakeHome]) { try { endRootedProcesses(d); } catch { /* */ } }
  for (const s of servers) { try { s.close(); } catch { /* */ } }
  try { srv?.close(); } catch { /* */ }
  for (const d of [ROOT, fakeHome]) fs.rmSync(d, { recursive: true, force: true });
}
BORN.arm(cleanup);   // on every road out (an exit, a throw, a signal: 130): what still runs is ended by its birth first, then the folders go

const listenAt = (p) => new Promise((resolve, reject) => { const s = net.createServer((c) => c.destroy()); s.once('error', reject); s.listen(p, () => { servers.push(s); resolve(s); }); });
/** A socket FILE whose server is gone (a compositor that died): a child listens, then is SIGKILLed — the file stays. */
const staleSocketAt = (p) => new Promise((resolve) => {
  const c = spawn(process.execPath, ['-e', `require('net').createServer().listen(${JSON.stringify(p)}, () => console.log('L'))`], { stdio: ['ignore', 'pipe', 'ignore'] });
  BORN.add(c.pid, 'the server of a socket meant to be left behind');
  c.stdout.once('data', () => { c.kill('SIGKILL'); c.once('exit', () => resolve()); });
});

// ═══ ① PURE ══════════════════════════════════════════════════════════════
console.log('— ① the rule (PURE src/browser-display.js)');
const OWNER_ARGS = '--no-sandbox,--disable-blink-features=AutomationControlled,--ozone-platform=wayland';
{
  ok(D.runtimeDirOf({ XDG_RUNTIME_DIR: '/run/user/7' }) === '/run/user/7' && D.runtimeDirOf({ XDG_RUNTIME_DIR: 'rel' }) === null && D.runtimeDirOf({}) === null, 'runtimeDirOf: an absolute XDG_RUNTIME_DIR, else none (never a guessed /run/user/<uid>)');
  const x = (v) => D.parseX11Display(v, '/x');
  ok(gateOf(eq(x(':0'), { n: 0, name: ':0', path: '/x/X0', abstract: '@/x/X0' })) && x(':1.0').path === '/x/X1' && x('unix:3').path === '/x/X3' && x('host:10.0').tcp === true && x('localhost:0').tcp === true && x('') === null && x(undefined) === null, 'parseX11Display: :N / :N.S / unix:N are local sockets; a host form is TCP; unset is null');
  ok(verdictOf(eq(D.displayCandidates({ env: { XDG_RUNTIME_DIR: '/r', WAYLAND_DISPLAY: 'wayland-3', DISPLAY: ':2' }, listing: ['wayland-1', 'wayland-0', 'wayland-0.lock', 'pulse', 'wayland-x'], x11Dir: '/x' }), ['/r/wayland-3', '/r/wayland-0', '/r/wayland-1', '/x/X2', '@/x/X2'])), 'displayCandidates: the named socket, the runtime dir\'s wayland-N in order (never a .lock), DISPLAY\'s X socket + its abstract twin — nothing else');
  const V = (env, entries) => D.displayVerdict({ env, entries, x11Dir: '/x' });
  const sock = (p, alive = true) => ({ path: p, type: 'socket', alive });
  const cases = [
    ['nothing at all', {}, [], 'none', null],
    ['no XDG, no DISPLAY', { HOME: '/h' }, [], 'none', null],
    ['a live wayland-0 in the runtime dir (the owner logs in after the server started)', { XDG_RUNTIME_DIR: '/r' }, [sock('/r/wayland-0')], 'wayland', '/r/wayland-0'],
    ['WAYLAND_DISPLAY names a live socket', { XDG_RUNTIME_DIR: '/r', WAYLAND_DISPLAY: 'wayland-1' }, [sock('/r/wayland-1'), sock('/r/wayland-0')], 'wayland', '/r/wayland-1'],
    ['WAYLAND_DISPLAY names a dead one, wayland-0 lives', { XDG_RUNTIME_DIR: '/r', WAYLAND_DISPLAY: 'wayland-1' }, [sock('/r/wayland-1', false), sock('/r/wayland-0')], 'wayland', '/r/wayland-0'],
    ['a STALE wayland-0 (its compositor died)', { XDG_RUNTIME_DIR: '/r' }, [sock('/r/wayland-0', false)], 'none', null],
    ['wayland-0 is a regular file', { XDG_RUNTIME_DIR: '/r' }, [{ path: '/r/wayland-0', type: 'other', alive: false }], 'none', null],
    ['an absolute WAYLAND_DISPLAY', { WAYLAND_DISPLAY: '/s/w' }, [sock('/s/w')], 'wayland', '/s/w'],
    ['DISPLAY=:0 and a live X0', { DISPLAY: ':0' }, [sock('/x/X0')], 'x11', '/x/X0'],
    ['DISPLAY=:0, the file swept by a tmp cleaner, the abstract socket alive', { DISPLAY: ':0' }, [{ path: '/x/X0', type: 'missing', alive: false }, sock('@/x/X0')], 'x11', '@/x/X0'],
    ['DISPLAY=:0, no socket at all', { DISPLAY: ':0' }, [{ path: '/x/X0', type: 'missing', alive: false }, sock('@/x/X0', false)], 'none', null],
    ['a TCP DISPLAY (cannot be proven by a socket here)', { DISPLAY: 'host:10.0' }, [], 'none', null],
    ['both: Wayland first', { XDG_RUNTIME_DIR: '/r', DISPLAY: ':1' }, [sock('/r/wayland-0'), sock('/x/X1')], 'wayland', '/r/wayland-0'],
    ['alive:null (not connect-tested) counts on existence', { XDG_RUNTIME_DIR: '/r' }, [sock('/r/wayland-2', null)], 'wayland', '/r/wayland-2'],
    ['the lowest LIVE wayland-N wins', { XDG_RUNTIME_DIR: '/r' }, [sock('/r/wayland-0', false), sock('/r/wayland-2'), sock('/r/wayland-1')], 'wayland', '/r/wayland-1'],
  ];
  let bad = [];
  for (const [name, env, entries, kind, socket] of cases) { const v = V(env, entries); if (v.kind !== kind || v.socket !== socket) bad.push({ name, got: [v.kind, v.socket] }); }
  ok(!bad.length, `displayVerdict: ${cases.length} env × socket rows`, bad);
  const vr = V({ XDG_RUNTIME_DIR: '/r' }, [sock('/r/wayland-0')]);
  ok(gateOf(eq(vr.env, { WAYLAND_DISPLAY: 'wayland-0' })) && verdictOf(eq(V({ XDG_RUNTIME_DIR: '/r', WAYLAND_DISPLAY: 'wayland-0' }, [sock('/r/wayland-0')]).env, {})), 'a socket FOUND in the runtime dir is named for the launch (WAYLAND_DISPLAY); one the env already names adds nothing');
  const vb = V({ XDG_RUNTIME_DIR: '/r', DISPLAY: ':1' }, [sock('/r/wayland-0'), sock('/x/X1')]);
  ok(gateOf(eq(vb.available, ['wayland', 'x11'])) && vb.why.length === 0, 'available lists every kind here; nothing unexplained');
  const vn = V({ XDG_RUNTIME_DIR: '/r', DISPLAY: 'h:1' }, []);
  ok(gateOf(vn.why.some((w) => /no wayland-\* socket in \/r/.test(w))) && verdictOf(vn.why.some((w) => /not a local display/.test(w))), 'why: one short line per thing looked at and not counted (Settings\' detail)', vn.why);

  // launchPlan
  const none = V({}, []);
  const wl = V({ XDG_RUNTIME_DIR: '/r' }, [sock('/r/wayland-0')]);
  const x11 = V({ DISPLAY: ':0' }, [sock('/x/X0')]);
  const p1 = D.launchPlan({ wanted: { headed: true, args: OWNER_ARGS }, display: none });
  ok(p1.headed === false && p1.args === '--no-sandbox,--disable-blink-features=AutomationControlled' && gateOf(p1.changed) && gateOf(eq(p1.fallback, { why: 'no-display', wanted: 'headed', rung: 'headless', dropped: ['--ozone-platform=wayland'] })) && verdictOf(eq(p1.env, {})), 'THE OWNER\'S CASE: headed + the Wayland pin + no display ⇒ headless, the pin dropped, the fallback named', p1);
  const p2 = D.launchPlan({ wanted: { headed: true, args: ['--no-sandbox', '--ozone-platform=x11'] }, display: none });
  ok(gateOf(eq(p2.args, ['--no-sandbox'])) && p2.headed === false, 'a LIST of args stays a list');
  const p3 = D.launchPlan({ wanted: { headed: true, args: '--a\n--ozone-platform=wayland\n--b' }, display: none });
  ok(p3.args === '--a\n--b', 'newline-separated args stay newline-separated');
  const p4 = D.launchPlan({ wanted: { headed: true, args: '--no-sandbox' }, display: none });
  ok(p4.headed === false && p4.args === '--no-sandbox' && gateOf(p4.changed) && verdictOf(eq(p4.fallback.dropped, [])), 'no ozone arg: headless all the same (agent-browser\'s own Xvfb is not assumed)');
  const p5 = D.launchPlan({ wanted: { headed: true, args: '--ozone-platform=headless' }, display: none });
  ok(p5.args === '--ozone-platform=headless' && p5.headed === false, 'an explicit --ozone-platform=headless pins no display — kept');
  ok(!D.launchPlan({ wanted: { headed: false, args: OWNER_ARGS }, display: none }).changed && !D.launchPlan({ wanted: { headed: null, args: OWNER_ARGS }, display: none }).changed, 'a launch that wants no window is untouched (measured: headless launches with the Wayland pin)');
  const p6 = D.launchPlan({ wanted: { headed: true, args: OWNER_ARGS }, display: wl });
  ok(!p6.changed && p6.headed === true && p6.args === OWNER_ARGS && verdictOf(eq(p6.env, { WAYLAND_DISPLAY: 'wayland-0' })), 'a display here ⇒ untouched (+ the socket it found named for a Wayland launch)', p6);
  const p7 = D.launchPlan({ wanted: { headed: true, args: OWNER_ARGS }, display: x11 });
  ok(gateOf(p7.changed) && p7.headed === true && p7.args === '--no-sandbox,--disable-blink-features=AutomationControlled,--ozone-platform=x11' && gateOf(eq(p7.fallback, { why: 'ozone-unavailable', wanted: 'wayland', used: 'x11' })) && verdictOf(eq(p7.env, {})), 'the config pins Wayland, only X11 is here ⇒ the pin becomes x11, still headed', p7);
  const p8 = D.launchPlan({ wanted: { headed: true, args: '--ozone-platform=x11,--z,--ozone-platform=x11' }, display: wl });
  ok(p8.args === '--ozone-platform=wayland,--z' && p8.fallback.used === 'wayland' && verdictOf(eq(p8.env, { WAYLAND_DISPLAY: 'wayland-0' })), 'the X11 pin with only Wayland here ⇒ ONE wayland pin in the first one\'s place (every pin replaced) + the socket named', p8);
  // THE HIDDEN-WINDOW RUNG (addendum): Xvfb here + mode auto ⇒ a normal window on the CLI's own Xvfb
  const noneX = V({}, []); noneX.xvfb = true;
  const staleX = D.displayVerdict({ env: { DISPLAY: ':97', XDG_SESSION_TYPE: 'wayland' }, entries: [], x11Dir: '/x', xvfb: true });
  const h1 = D.launchPlan({ wanted: { headed: true, args: OWNER_ARGS }, display: noneX });
  ok(h1.headed === true && h1.args === '--no-sandbox,--disable-blink-features=AutomationControlled,--ozone-platform=x11,--use-angle=swiftshader,--enable-unsafe-swiftshader,--disable-gpu-compositing' && h1.fallback.rung === 'hidden-window' && gateOf(eq(h1.fallback.dropped, ['--ozone-platform=wayland'])) && verdictOf(eq(h1.env, {})), 'no display + Xvfb here (auto) ⇒ HEADED on the CLI\'s own Xvfb: the Wayland pin becomes x11 (XDG_SESSION_TYPE=wayland would pick Wayland — measured), rung hidden-window', h1);
  const h2 = D.launchPlan({ wanted: { headed: true, args: OWNER_ARGS }, display: staleX });
  ok(staleX.kind === 'none' && staleX.envNamesDisplay === true && verdictOf(eq(h2.env, { DISPLAY: '', WAYLAND_DISPLAY: '' })), 'a STALE DISPLAY in the process env ⇒ the launch clears BOTH (measured: a named display keeps the CLI from starting its Xvfb; DISPLAY=\'\' beside a set WAYLAND_DISPLAY does too)', { staleX, h2 });
  ok(D.launchPlan({ wanted: { headed: true, args: OWNER_ARGS }, display: noneX, mode: 'headless' }).fallback.rung === 'headless' && D.launchPlan({ wanted: { headed: true, args: OWNER_ARGS }, display: { ...noneX, xvfb: false } }).fallback.rung === 'headless' && D.launchPlan({ wanted: { headed: true, args: OWNER_ARGS }, display: none }).headed === false, 'browser.noDisplayMode = headless, no Xvfb, or Xvfb unknown ⇒ the headless rung');
  ok(!D.launchPlan({ wanted: { headed: false, args: OWNER_ARGS }, display: noneX }).changed && D.launchPlan({ wanted: { headed: true, args: null }, display: noneX }).args === '--ozone-platform=x11,--use-angle=swiftshader,--enable-unsafe-swiftshader,--disable-gpu-compositing', 'no window wanted ⇒ untouched even with Xvfb; no args ⇒ just the x11 pin (+ the software-WebGL pair)');
  // B-cc68 (lane browser-reliability): THE HIDDEN WINDOW DRAWS WEBGL IN SOFTWARE — measured: an Xvfb has no GL (no WebGL, GPU
  // or not), the SwiftShader pair gives it WebGL; headless has it by itself (untouched)
  { const g1 = D.launchPlan({ wanted: { headed: true, args: ['--no-sandbox'] }, display: noneX });
    const g2 = D.launchPlan({ wanted: { headed: true, args: '--use-angle=vulkan' }, display: noneX });
    const g3 = D.launchPlan({ wanted: { headed: true, args: OWNER_ARGS }, display: none });
    const gf = D.displayFact({ display: noneX, plan: h1, wanted: { headed: true, args: OWNER_ARGS }, mode: 'auto' });
    ok(gateOf(eq(h1.fallback.softwareGl, ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-compositing'])) && gateOf(eq(g1.args, ['--no-sandbox', '--ozone-platform=x11', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-compositing'])) && g2.args === '--use-angle=vulkan,--ozone-platform=x11' && gateOf(eq(g2.fallback.softwareGl, [])) && !/swiftshader/.test(String(g3.args)) && g3.fallback.softwareGl === undefined && gateOf(eq(gf.fallback.softwareGl, h1.fallback.softwareGl)) && gateOf(eq(D.planForFact({ args: OWNER_ARGS, headed: true }, gf), h1)) && verdictOf(/WebGL in software \(--use-angle=swiftshader --enable-unsafe-swiftshader/.test(D.journalLine(gf, 'launch'))), 'B-cc68: the hidden-window rung adds the SwiftShader pair (a list stays a list; a config naming its own --use-angle keeps it); headless is untouched; the fact carries it, every later call re-derives it, the launch line says WebGL in software', { g1: g1.args, g2: g2.args, line: D.journalLine(gf, 'launch') }); }
  const fh = D.displayFact({ display: noneX, plan: h1, wanted: { headed: true, args: OWNER_ARGS }, mode: 'auto' });
  ok(D.factCode(fh) === 'hidden-window' && fh.xvfb === true && fh.mode === 'auto' && gateOf(eq(D.planForFact({ args: OWNER_ARGS, headed: true }, fh), h1)) && verdictOf(eq(D.planForFact({ args: OWNER_ARGS, headed: true }, D.displayFact({ display: noneX, wanted: { headed: true, args: OWNER_ARGS }, mode: 'headless' })).fallback.rung, 'headless')), 'the fact carries Xvfb + the mode, so every later call re-derives the SAME rung');
  ok(gateOf(/runs in a hidden window/.test(D.agentNote(fh))) && gateOf(/\[browser_hidden_window\]$/.test(D.agentNote(fh))) && verdictOf(/HIDDEN WINDOW/.test(D.journalLine(fh, 'x'))), 'the agent\'s note and the journal name the rung');
  ok(!D.launchPlan({ wanted: { headed: true, args: '--ozone-platform=x11' }, display: vb }).changed && !D.launchPlan({ wanted: { headed: true, args: '--no-sandbox' }, display: x11 }).changed, 'a pin the machine has, or no pin with a display ⇒ untouched');
  ok(D.ozoneOf('--ozone-platform=x11,--ozone-platform=Wayland') === 'wayland' && D.ozoneOf(null) === null, 'the pin Chrome takes is the LAST one (case-folded)');
  const cfg = { args: OWNER_ARGS, headed: true, allowedDomains: ['a.example'] };
  const ap = D.applyPlan(cfg, p1);
  ok(ap !== cfg && ap.headed === false && ap.args === p1.args && gateOf(eq(ap.allowedDomains, ['a.example'])) && cfg.headed === true && cfg.args === OWNER_ARGS, 'applyPlan: a copy — every other key kept (the fence), the input never mutated');
  ok(D.applyPlan(cfg, p6) === cfg && !('args' in D.applyPlan({ args: '--ozone-platform=wayland', headed: true }, D.launchPlan({ wanted: { headed: true, args: '--ozone-platform=wayland' }, display: none }))), 'unchanged ⇒ the same object; an args list emptied ⇒ the key dropped');
  ok(gateOf(eq(D.wantedOf({ headed: true, args: 'x' }), { headed: true, args: 'x' })) && D.wantedOf({ headed: true }, { headedEnv: false }).headed === false && D.wantedOf({}, { headedEnv: true }).headed === true, 'wantedOf: the config\'s headed, an AGENT_BROWSER_HEADED value winning over it');
  const f1 = D.displayFact({ display: none, plan: p1, wanted: { headed: true, args: OWNER_ARGS }, at: 5 });
  ok(f1.kind === 'none' && f1.headed === false && f1.fallback.why === 'no-display' && f1.wanted.ozone === 'wayland' && f1.recovered === null && gateOf(D.planApplies(f1)) && D.factCode(f1) === 'headless', 'displayFact: what was wanted, what the plan did', f1);
  const f2 = D.displayFact({ display: wl, plan: p6, wanted: { headed: true, args: OWNER_ARGS }, prev: f1, at: 6 });
  ok(f2.recovered === 'no-display' && !D.planApplies(f2) && D.factCode(f2) === 'recovered' && verdictOf(eq(f2.env, { WAYLAND_DISPLAY: 'wayland-0' })), 'the display is back after a fallback ⇒ `recovered` (the row says the window is back)');
  ok(D.displayFact({ display: none, plan: p1, wanted: { headed: true }, prev: f1 }).recovered === null && D.factCode(D.displayFact({ display: wl, plan: p6, wanted: { headed: true } })) === null, 'still no display ⇒ not recovered; a plain headed launch ⇒ nothing to say');
  ok(gateOf(eq(D.planForFact(cfg, f1), p1)) && !D.planForFact(cfg, f2).changed, 'planForFact: a recorded fact re-derives the SAME plan for the same base config (every later call names the same file)');
  ok(gateOf(/no desktop session, so this browser runs headless/.test(D.agentNote(f1))) && gateOf(/\[browser_headless\]$/.test(D.agentNote(f1))) && gateOf(/back/.test(D.agentNote(f2))) && D.agentNote(null) === '' && !/agent-browser/.test(D.agentNote(f1)), 'the agent\'s sentence (English, a code tag, never the hidden CLI\'s name)');
  ok(gateOf(/launched headless instead of the window/.test(D.journalLine(f1, 'x'))) && gateOf(/dropped --ozone-platform=wayland/.test(D.journalLine(f1, 'x'))) && D.journalLine({ kind: 'wayland' }, 'x') === '', 'the journal line names what was dropped');

  // THE UNSET PREFERENCE (lane hooks-create H5 — the owner's decision 2026-10-01): on a machine with NO desktop session where
  // Xvfb is installed (mode auto) an unset browser.headed asks for a window ⇒ the hidden-window rung; with a desktop, or
  // without Xvfb, or Xvfb unknown, or "Always headless", unset keeps today's meaning (inherit); 'yes' / 'no' always win.
  // THE TABLE: desktop × Xvfb × preference × mode ⇒ what the launch does, over a POD's config (no headed key at all)
  const POD = { args: '--no-sandbox' };
  // 2.369.200: H5's rule ships behind a switch that is OFF (D.NO_DESKTOP_WINDOW_DEFAULT) — the table judges the RULE with the
  // switch ON (the shape it will ship in — still OFF in 2.369.202); the shipped default is judged right after the table
  const H5 = { noDesktopWindow: true };
  const launchOf = (setting, display, mode = 'auto') => { const r = D.resolveHeaded({ setting, display, mode, ...H5 }); return D.launchPlan({ wanted: D.wantedOf(POD, { headedEnv: r.why === 'no-desktop' ? true : (r.headed === null ? null : r.headed) }), display, mode }); };
  const rung = (pl) => pl.fallback ? pl.fallback.rung || pl.fallback.why : (pl.headed === true ? 'window' : 'inherit');
  const ROWS = [
    // [display, preference, mode, expected resolveHeaded.why, expected launch]
    ['no desktop + Xvfb', noneX, '', 'auto', 'no-desktop', 'hidden-window'],
    ['no desktop + Xvfb', noneX, null, 'auto', 'no-desktop', 'hidden-window'],
    ['no desktop + Xvfb (stale DISPLAY)', staleX, '', 'auto', 'no-desktop', 'hidden-window'],
    ['no desktop + Xvfb, Always headless', noneX, '', 'headless', 'inherit', 'inherit'],
    ['no desktop, no Xvfb', { ...noneX, xvfb: false }, '', 'auto', 'inherit', 'inherit'],
    ['no desktop, Xvfb unknown', none, '', 'auto', 'inherit', 'inherit'],
    ['Wayland desktop + Xvfb', { ...wl, xvfb: true }, '', 'auto', 'inherit', 'inherit'],
    ['X11 desktop + Xvfb', { ...x11, xvfb: true }, '', 'auto', 'inherit', 'inherit'],
    ['no desktop + Xvfb, setting no', noneX, 'no', 'auto', 'setting', 'inherit'],
    ['no desktop + Xvfb, setting false', noneX, false, 'auto', 'setting', 'inherit'],
    ['no desktop + Xvfb, setting yes', noneX, 'yes', 'auto', 'setting', 'hidden-window'],
    ['Wayland desktop, setting yes', wl, 'yes', 'auto', 'setting', 'window'],
    ['no display probed yet', null, '', 'auto', 'inherit', 'inherit'],
  ];
  const tableBad = ROWS.filter(([, d, pref, mode, why, want]) => D.resolveHeaded({ setting: pref, display: d, mode, ...H5 }).why !== why || (d ? rung(launchOf(pref, d, mode)) !== want : false));
  ok(tableBad.length === 0, `H5 THE TABLE (${ROWS.length} rows): unset + no desktop + Xvfb + auto ⇒ a window ⇒ the hidden-window rung; a desktop, no / unknown Xvfb, "Always headless" ⇒ inherit; yes / no win`, tableBad.map((r) => r[0]));
  // THE SHIPPED DEFAULT (2.369.200): the switch is OFF — every row the rule turns into a window reads inherit (.199's meaning);
  // an explicit 'yes' still runs the hidden-window rung (the 'setting yes' row is unchanged)
  const offBad = ROWS.filter(([, d, pref, mode, why]) => D.resolveHeaded({ setting: pref, display: d, mode }).why !== (why === 'no-desktop' ? 'inherit' : why));
  ok(D.NO_DESKTOP_WINDOW_DEFAULT === false && offBad.length === 0 && ROWS.filter((r) => r[4] === 'no-desktop').length === 3, 'H5 THE SHIPPED DEFAULT (2.369.200): the switch is OFF — unset + no desktop + Xvfb inherits (headless), exactly as .199; "yes" still asks the hidden window', offBad.map((r) => r[0]));
  const ph = launchOf('', staleX);
  ok(ph.headed === true && ph.args === ['--no-sandbox', '--ozone-platform=x11', ...D.HIDDEN_WINDOW_ARGS].join(',') && verdictOf(eq(ph.env, { DISPLAY: '', WAYLAND_DISPLAY: '' })), 'H5: the pod\'s launch is the hidden-window rung exactly (x11 pinned, a stale display cleared; + lane browser-reliability\'s software GL — composed at the 2.369.202 integration)', ph);
  const fd = D.displayFact({ display: noneX, plan: launchOf('', noneX), wanted: { headed: true, args: '--no-sandbox' }, mode: 'auto', byDefault: true });
  ok(fd.wanted.byDefault === true && D.factCode(fd) === 'hidden-window' && gateOf(eq(D.planForFact(POD, fd), launchOf('', noneX))) && D.applyPlan(POD, D.planForFact(POD, fd)).headed === true && D.planForFact({ ...POD, headed: false }, fd).headed === true, 'H5: the fact says the window was the default\'s (wanted.byDefault) and EVERY later call re-derives the same planned config — headed:true — from a base that says nothing (or false)', fd);
  ok(D.displayFact({ display: noneX, plan: h1, wanted: { headed: true } }).wanted.byDefault === undefined && !D.planForFact(POD, D.displayFact({ display: noneX, wanted: { headed: false, args: '--no-sandbox' }, mode: 'auto' })).changed, 'H5: a fact without the default\'s mark never asks a window for a base that says nothing (today\'s meaning)');

  // CONTROLS: patched copies of the PURE module, judged by the SAME rows
  // lane browser-swiftshader-cpu: THE HIDDEN WINDOW DREW A PAGE NOBODY WATCHED AT NINE CORES — software GL is for WebGL only,
  // never the compositor (HIDDEN_WINDOW_CPU_PROOF: today's rung 592 % GPU, + --disable-gpu-compositing 98 %, WebGL kept)
  const hiddenArgsRow = (DX) => {
    const p0 = DX.launchPlan({ wanted: { headed: true, args: null }, display: noneX });
    const own = DX.launchPlan({ wanted: { headed: true, args: '--enable-gpu-compositing' }, display: noneX });
    const P = DX.HIDDEN_WINDOW_CPU_PROOF || {};
    return eq(DX.HIDDEN_WINDOW_ARGS, ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-compositing'])
      && p0.args === '--ozone-platform=x11,--use-angle=swiftshader,--enable-unsafe-swiftshader,--disable-gpu-compositing'
      && !String(own.args).includes('--disable-gpu-compositing') && String(own.args).includes('--use-angle=swiftshader')
      && P.c && P.c.webgl === true && P.a && P.c.gpu * 2 <= P.a.gpu && P.e && P.e.webgl === false && !!require('../src/changelog-style.js').numberOf(P.version) && /^\d{4}-\d\d-\d\d$/.test(P.measured);
  };
  { const LE = D.HIDDEN_WINDOW_CPU_PROOF.lowEnd;
    ok(gateOf(LE) && LE.nineTabs.rpl.blockMs > 1000 && LE.nineTabs.shipped.blockMs < 100 && LE.webglAndCanvas2dKept === true && !D.HIDDEN_WINDOW_ARGS.some((a) => /low-end|process-per-site|renderer-process-limit|accelerated-2d|smooth-scrolling|device-scale|BackForwardCache/.test(a)),
      'lane browser-swiftshader-cpu-r2: the low-end flags were MEASURED and none ships (CPU ≤ 2.5 %, low-end mode 4–8 % memory; the process cap\'s 36 % memory makes one conversation\'s busy page stall another\'s same-site tab 2.8 s)', LE); }
  ok(verdictOf(hiddenArgsRow(D)), 'lane browser-swiftshader-cpu: the hidden-window rung = x11 + the SwiftShader pair + --disable-gpu-compositing (the measured minimum keeping WebGL; a config naming its own compositing keeps it; the dated proof says c ≤ a/2 with WebGL, e without)');
  { const BI = require('../src/browser-idle.js'); const V = BI.idlePaintVerdict; const T0 = 1e6;
    const idleRow = (V0) => { const VV = (o) => V0({ enabled: true, ...o }); return VV({ now: T0, lastVerbAt: T0 - 31000 }).act === 'freeze' && VV({ now: T0, lastVerbAt: T0 - 29000 }).act === null
      && VV({ now: T0, lastVerbAt: T0 - 31000, viewers: 1 }).act === null && VV({ now: T0, lastVerbAt: 0, viewers: 1, frozen: true }).act === 'thaw'
      && VV({ now: T0, lastViewerAt: T0 - 5000, frozen: true }).act === 'thaw' && VV({ now: T0, driving: true, frozen: true }).why === 'driving'
      && VV({ now: T0, busy: true }).act === null && VV({ now: T0, lastVerbAt: T0 - 60000, frozen: true }).act === null; };
    // lane browser-swiftshader-cpu-r2: the owner's switch (browser.idlePaintFreeze; ON by default since 2.369.332, lane
    // idle-paint-default-on) — off ⇒ never a freeze, a browser frozen before it went off is thawed; an absent `enabled` in
    // the verdict is off (the keeper always passes what it read)
    const offRow = (VV) => VV({ now: T0, lastVerbAt: T0 - 600000 }).act === null && VV({ enabled: false, now: T0, lastVerbAt: T0 - 600000 }).why === 'off'
      && VV({ enabled: 'yes', now: T0, lastVerbAt: T0 - 600000 }).act === null && VV({ enabled: false, now: T0, lastVerbAt: T0 - 600000, frozen: true }).act === 'thaw';
    const ssrc = fs.readFileSync(path.join(REPO, 'src/lib/settings-schema.js'), 'utf8'); const sch = (ssrc.split("  'browser.idlePaintFreeze': {")[1] || '').split('\n  },')[0];
    const ksrc0 = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8'); const sw = ksrc0.slice(ksrc0.indexOf('async function sweepIdlePaint(t)'), ksrc0.indexOf('function idleReleaseAfterMs()'));
    ok(gateOf(offRow(V)) && gateOf(/type: 'boolean', default: IDLE_PAINT_DEFAULT,/.test(sch)) && gateOf(/^import \{ IDLE_PAINT_DEFAULT \} from '\.\.\/browser-idle\.js';/m.test(ssrc)) && gateOf(/tier: 'advanced',/.test(sch)) && gateOf(/category: t\('Agent browser'\)/.test(sch)) && gateOf(/setting\('browser\.idlePaintFreeze', BIdle\.IDLE_PAINT_DEFAULT\) === true/.test(sw)) && verdictOf(/idlePaintVerdict\(\{ enabled,/.test(sw)),
      'lane browser-swiftshader-cpu-r2: browser.idlePaintFreeze (advanced; its default is IDLE_PAINT_DEFAULT at the schema row AND the keeper\'s read, never a literal of their own) — off ⇒ never a freeze (an absent `enabled` in the verdict = off), a browser frozen before it went off is thawed; the keeper reads the switch at EVERY sweep', sch);
    ok(gateOf(idleRow(V)) && BI.IDLE_PAINT_MS === 30000 && BI.IDLE_PAINT_PROOF.frozenThenFlip.gpu === 0 && BI.IDLE_PAINT_PROOF.minimized.gpu > 50,
      'lane browser-swiftshader-cpu: idlePaintVerdict — no viewer and no verb for 30 s ⇒ freeze; a viewer / a recent viewer / a verb ⇒ thaw; a dialog or a navigation ⇒ left drawing; the proof: frozen 0 %, minimized still draws');
    ok(gateOf(BI.unseenRung({ headed: true, fallback: { rung: 'hidden-window' } })) && gateOf(BI.unseenRung({ headed: false })) && !BI.unseenRung({ headed: true, fallback: null }) && !BI.unseenRung(null),
      'lane browser-swiftshader-cpu: only the hidden window and headless are frozen — a window on a real desktop never (a person may be looking at it)');
    const MI = mutantCopies('browser-idle', REPO); const isrc = fs.readFileSync(path.join(REPO, 'src/browser-idle.js'), 'utf8');
    const vline = "  else if ((Number(viewers) || 0) > 0) why = 'watched';";
    ok(gateOf(isrc.includes(vline)) && !idleRow(MI.load('src/browser-idle.js', editAnchor(isrc, vline, '', "src/browser-idle.js"), 'no-viewer-rule').idlePaintVerdict), 'CONTROL: a verdict that ignores the live view freezes a watched page (RED on the idle row)');
    const offLine = "  if (enabled !== true) why = 'off';\n  else if (driving) why = 'driving';";
    ok(gateOf(isrc.includes(offLine)) && !offRow(MI.load('src/browser-idle.js', editAnchor(isrc, offLine, "  if (driving) why = 'driving';", "src/browser-idle.js"), 'switch-blind').idlePaintVerdict), 'CONTROL: a verdict that ignores the switch freezes while it is off (RED on the off row)');
    // lane idle-paint-default-on (the owner 2026-10-20 「可以」 on IDLE_PAINT_PROOF.fleet): ON BY DEFAULT — the REAL keeper's
    // sweep over a stand-in paint watch on ONE idle hidden-window browser, the setting unset / '' / false / true. A default
    // never rewrites a stored value: explicitly false stays off.
    const NOW_I = Date.parse('2026-10-20T12:00:00Z'); let idleSeq = 0;
    const idleSweep = async (Kmod, stored, facts = {}, { viewers = 0 } = {}) => {
      const root = path.join(ROOT, `idle-default-${++idleSeq}`), dataDir = path.join(root, 'data'); fs.mkdirSync(dataDir, { recursive: true });
      (landedU5b(), fs).writeFileSync(path.join(dataDir, 'browser-profiles.json'), JSON.stringify({ version: 1, profiles: [{ id: 'bp-000000c1', label: 'IDLE', dir: path.join(root, 'prof'), createdAt: NOW_I - 3600e3 }],
        browsers: { 'bp-000000c1': { profileId: 'bp-000000c1', ns: 'vs-bp-000000c1', state: 'ready', pid: null, hostId: null, external: false, display: { headed: true, fallback: { rung: 'hidden-window' } } } } }));
      const acts = [], quiet = { log() {}, info() {}, warn() {}, error() {} };
      const kk = Kmod.create({ dataDir, homeDir: root, env: () => ({ PATH: path.join(root, 'nobin'), HOME: root }), install: false, log: quiet, now: () => NOW_I, tickMs: 3600e3,
        serverSetting: (k) => (k === 'browser.idlePaintFreeze' ? stored : undefined), daemonTable: async () => [] });
      kk.setPaintWatch({ paintFacts: () => ({ lastVerbAt: NOW_I - 600000, busy: false, frozen: false, ...facts }),
        freezePaint: async (pid) => { acts.push(`freeze ${pid}`); return { ok: true, tabs: 1 }; }, thawPaint: async (pid) => { acts.push(`thaw ${pid}`); return { ok: true }; },
        retryOwedShows: async (pid) => { acts.push(`retry ${pid}`); return { ok: true }; } });
      if (viewers) kk.noteViewers('vs-bp-000000c1', 'bp-000000c1', viewers);   // r4176 (b): a person watching
      const seen = !!kk.profile('bp-000000c1'); await kk.sweepIdlePaint(NOW_I); kk.shutdown();
      return seen ? acts.join(',') : 'no profile';
    };
    const K0 = require('../src/server/browser-keeper.js'), FZ = 'freeze bp-000000c1';
    const d = { unset: await idleSweep(K0, undefined), empty: await idleSweep(K0, ''), off: await idleSweep(K0, false), on: await idleSweep(K0, true), offFrozen: await idleSweep(K0, false, { frozen: true }) };
    ok(BI.IDLE_PAINT_DEFAULT === true && d.unset === FZ && d.empty === FZ && d.on === FZ && d.off === '' && d.offFrozen === 'thaw bp-000000c1',
      'lane idle-paint-default-on: ON BY DEFAULT — the real keeper\'s sweep stops an idle hidden-window browser drawing when the owner never set the switch (unset or empty); explicitly false ⇒ never a freeze, one frozen before is thawed; explicitly true ⇒ frozen', d);
    const n = { recent: await idleSweep(K0, undefined, { lastVerbAt: NOW_I - 5000 }), busy: await idleSweep(K0, undefined, { busy: true }), frozen: await idleSweep(K0, undefined, { frozen: true }) };
    ok(n.recent === '' && n.busy === '' && n.frozen === '', 'lane idle-paint-default-on: nothing else moves — a verb 5 s ago or a dialog / navigation pending leaves it drawing; one already frozen is not frozen again', n);
    const P = BI.IDLE_PAINT_PROOF.fleet;
    ok(gateOf(P) && P.image === 'vibespace:3.7.0' && gateOf(/^\d{4}-\d\d-\d\d$/.test(P.measured)) && P.dashboard.gpu > 50 && P.dashboard.frozenGpu === 0 && P.light.frozenGpu === 0 && P.dashboard.frozenFrames10s === 0 && P.dashboard.resumeMs < 100 && P.light.resumeMs < 100 && P.dashboard.fpsAfter === 60,
      'lane idle-paint-default-on: the default\'s reason is dated beside it — the fleet image: a dashboard\'s GPU process 99.8 % → frozen 0 %, 0 frames; back in 31–43 ms at 60 fps', P);
    // r4176 (b): while a viewer watches, the sweep asks the watch to try the failed shows again (owedShows) — never without a viewer, never
    // when nothing is owed; RED: the keeper without that branch (the person waits for the agent's next verb)
    const RETRY_LINE = "        else if (vw.n > 0 && f.owedShows > 0 && !f.busy && typeof paintWatch.retryOwedShows === 'function') { const pid = rec.profileId, pr = paintWatch.retryOwedShows(pid); if (pr && typeof pr.catch === 'function') pr.catch((e) => log.warn?.(`[browser] ${pid}: idle paint retry of a failed show failed: ${e && e.message}`)); }";
    const rtry = (x) => x.split(',').includes('retry bp-000000c1');
    const rw = { watched: await idleSweep(K0, true, { owedShows: 1 }, { viewers: 1 }), alone: await idleSweep(K0, true, { owedShows: 1, lastVerbAt: NOW_I - 5000 }), none: await idleSweep(K0, true, {}, { viewers: 1 }), busy: await idleSweep(K0, true, { owedShows: 1, busy: true }, { viewers: 1 }) };
    ok(gateOf(ksrc0.includes(RETRY_LINE)) && gateOf(rtry(rw.watched)) && !rtry(rw.alone) && !rtry(rw.none) && !rtry(rw.busy), 'r4176 (b) / r4186 (1): a viewer watching a browser with a failed show owed ⇒ the sweep asks retryOwedShows; no viewer, nothing owed, or the browser BUSY (a verb running, a dialog open) ⇒ never', rw);
    // r4186 (1)'s red: the keeper's line as it stood at 6ed465256 (no busy test) asks the retry in the middle of the agent's verb
    const BUSY_CUT = '&& f.owedShows > 0 && !f.busy &&';
    const Kbz = ksrc0.includes(BUSY_CUT) ? MI.load('src/server/browser-keeper.js', editAnchor(ksrc0, BUSY_CUT, '&& f.owedShows > 0 &&', 'src/server/browser-keeper.js'), 'r4186-retry-when-busy') : null;
    if (Kbz) { const bz = await idleSweep(Kbz, true, { owedShows: 1, busy: true }, { viewers: 1 }); ok(verdictOf(rtry(bz)), 'CONTROL (6ed465256: the sweep\'s retry blind to a running verb): asked while the agent\'s verb runs — RED', bz); }
    const Knr = ksrc0.includes(RETRY_LINE) ? MI.load('src/server/browser-keeper.js', editAnchor(ksrc0, RETRY_LINE, '', 'src/server/browser-keeper.js'), 'r4176-no-retry') : null;
    if (Knr) { const rc = await idleSweep(Knr, true, { owedShows: 1 }, { viewers: 1 }); ok(!rtry(rc), 'CONTROL (3ae970836: the sweep never retries a failed show): the person watching waits for the agent\'s next verb — RED', rc); }
    const ksrc1 = ksrc0, readLine = "setting('browser.idlePaintFreeze', BIdle.IDLE_PAINT_DEFAULT) === true";
    const Klit = MI.load('src/server/browser-keeper.js', ksrc1.replace(readLine, "setting('browser.idlePaintFreeze', false) === true"), 'literal-default');
    const c = { unset: await idleSweep(Klit, undefined), on: await idleSweep(Klit, true) };
    ok(gateOf(ksrc1.includes(readLine)) && c.unset !== FZ && c.on === FZ, 'CONTROL: a keeper whose read keeps a literal default of its own (the .331 `false`) never freezes an instance whose owner never set the switch (RED on the default row) — an explicit true still freezes', c);
    const src0 = fs.readFileSync(path.join(REPO, 'src/server/browser-dialogs.js'), 'utf8'); const rsrc = fs.readFileSync(path.join(REPO, 'src/routes/browser.js'), 'utf8');
    const thawAt = rsrc.indexOf('await D.thawPaint(t.profileId, { holder: t })');
    ok((thawAt > 0 && thawAt < rsrc.indexOf('if (arm) D.verbStarted(')) && gateOf(/Target\.activateTarget[\s\S]{0,120}Target\.createTarget[\s\S]{0,300}Target\.closeTarget[\s\S]{0,200}Target\.activateTarget/.test(src0))
      && verdictOf(/const need = \[\.\.\.\(w\.hiddenFronts \|\| \[\]\)\]\.filter\(\(tid\) => inScope\(scope, tid\)\);/.test(src0)),
      'lane browser-swiftshader-cpu: the resolve door thaws BEFORE the verb is marked running — THIS conversation\'s fronts only (r2); the thaw shows a front by its tab strip, the front activated FIRST so the blank lands in its window (measured: `active` alone leaves it hidden; a plain create lands in the last activated window)'); }
  const MP = mutantCopies('browser-display-pure', REPO);
  const src = fs.readFileSync(path.join(REPO, 'src/browser-display.js'), 'utf8');
  const liveLine = "const live = (p) => { const e = p ? byPath.get(p) : null; return !!e && e.type === 'socket' && e.alive !== false; };";
  const keepLine = "    const cut = withoutDisplayOzone(args);";
  ok(gateOf(src.includes(liveLine)) && verdictOf(src.includes(keepLine)), 'CONTROL setup: the liveness line and the drop line are found');
  const DS = MP.load('src/browser-display.js', editAnchor(src, liveLine, "const live = (p) => { const e = p ? byPath.get(p) : null; return !!e && e.type === 'socket'; };", "src/browser-display.js"), 'stale-counts');
  ok(DS.displayVerdict({ env: { XDG_RUNTIME_DIR: '/r' }, entries: [sock('/r/wayland-0', false)] }).kind === 'wayland', 'CONTROL: a verdict that ignores the connect test counts the STALE socket (the table row above would be red)');
  { const hwLine = "const HIDDEN_WINDOW_ARGS = Object.freeze([...SOFTWARE_GL_ARGS, '--disable-gpu-compositing']);";
    ok(verdictOf(src.includes(hwLine)), 'CONTROL setup: the hidden-window args line is found');
    const DH = MP.load('src/browser-display.js', editAnchor(src, hwLine, 'const HIDDEN_WINDOW_ARGS = SOFTWARE_GL_ARGS;', "src/browser-display.js"), 'pre-fix-args');
    ok(!hiddenArgsRow(DH), 'CONTROL: the pre-fix rung (the SwiftShader pair alone — every frame composited on SwiftShader) is RED on the args row'); }
  const DK = MP.load('src/browser-display.js', editAnchor(src, keepLine, '    const cut = { args, dropped: [] };', "src/browser-display.js"), 'keeps-pin');
  ok(DK.launchPlan({ wanted: { headed: true, args: OWNER_ARGS }, display: none }).args === OWNER_ARGS, 'CONTROL: a plan that keeps the Wayland pin is caught by the owner\'s-case row');
  const modeLine = "    if (noDisplayModeOf(mode) === 'auto' && d.xvfb === true) {";
  const clearLine = "env: d.envNamesDisplay ? { DISPLAY: '', WAYLAND_DISPLAY: '' } : {} };";
  ok(gateOf(src.includes(modeLine)) && verdictOf(src.includes(clearLine)), 'CONTROL setup: the rung\'s mode gate and its display clearing are found');
  const DM = MP.load('src/browser-display.js', editAnchor(src, modeLine, '    if (d.xvfb === true) {', "src/browser-display.js"), 'ignores-mode');
  const glLine = "      const gl = withSoftwareGl(withOzone(cut.args, 'x11'));";
  ok(verdictOf(src.includes(glLine)), 'B-cc68 CONTROL setup: the rung\'s software-WebGL line is found');
  const DG = MP.load('src/browser-display.js', editAnchor(src, glLine, "      const gl = { args: withOzone(cut.args, 'x11'), added: [] };", "src/browser-display.js"), 'no-software-gl');
  ok(!/swiftshader/.test(String(DG.launchPlan({ wanted: { headed: true, args: OWNER_ARGS }, display: noneX }).args)), 'B-cc68 CONTROL: a plan without the pair (the base) launches the hidden window with no WebGL — caught by the B-cc68 row');
  ok(DM.launchPlan({ wanted: { headed: true, args: OWNER_ARGS }, display: noneX, mode: 'headless' }).fallback.rung === 'hidden-window', 'CONTROL: a plan that ignores browser.noDisplayMode is caught by the "headless" row');
  const DC = MP.load('src/browser-display.js', editAnchor(src, clearLine, 'env: {} };', "src/browser-display.js"), 'keeps-stale-display');
  ok(verdictOf(eq(DC.launchPlan({ wanted: { headed: true, args: OWNER_ARGS }, display: staleX }).env, {})), 'CONTROL: a plan that keeps a stale DISPLAY is caught by the stale-display row (the fake below fails that launch)');
  // H5 CONTROL: the OLD meaning (unset ⇒ inherit everywhere) — a patched copy without the no-desktop branch — fails the table
  const h5Line = "  if (noDesktopWindow === true && noDisplayModeOf(mode) === 'auto' && isObj(display) && noDesktop(display) && display.xvfb === true) return { headed: true, why: 'no-desktop' };";
  ok(verdictOf(src.includes(h5Line)), 'CONTROL setup: resolveHeaded\'s no-desktop branch is found');
  const DI = MP.load('src/browser-display.js', editAnchor(src, h5Line, '', "src/browser-display.js"), 'keeps-inherit');
  const badOld = ROWS.filter(([, d, pref, mode, why]) => DI.resolveHeaded({ setting: pref, display: d, mode, ...H5 }).why !== why);
  const noDesk = ROWS.filter((r) => r[4] === 'no-desktop').length;
  ok(noDesk === 3 && badOld.length === noDesk && verdictOf(badOld.every((r) => r[4] === 'no-desktop')), 'CONTROL: a copy that keeps the old inherit reads every no-desktop + Xvfb row as inherit — the table goes red on exactly those 3 rows', badOld.map((r) => r[0]));
  for (const r of copiesCensus(MP.files, MP.dir, REPO, { label: 'PURE controls: ' })) ok(verdictOf(r.pass), r.name, r.detail);
}

// ═══ ② the SHARED probe ═════════════════════════════════════════════════
console.log('— ② the probe (SHARED src/browser-facts.js probeDisplay) over real sockets');
{
  const R2 = path.join(ROOT, 'probe'); fs.mkdirSync(path.join(R2, 'run'), { recursive: true }); fs.mkdirSync(path.join(R2, 'x'), { recursive: true });
  const run = path.join(R2, 'run');
  let v = await F.probeDisplay({ env: { XDG_RUNTIME_DIR: run }, x11Dir: path.join(R2, 'x') });
  ok(v.kind === 'none' && v.socket === null, 'an empty runtime dir ⇒ no display', v);
  await staleSocketAt(path.join(run, 'wayland-0'));
  fs.writeFileSync(path.join(run, 'wayland-1'), 'not a socket');
  v = await F.probeDisplay({ env: { XDG_RUNTIME_DIR: run } });
  ok(v.kind === 'none' && verdictOf(fs.statSync(path.join(run, 'wayland-0')).isSocket()), 'a socket file whose server was killed and a regular file ⇒ still no display (connected to, refused)', v);
  await listenAt(path.join(run, 'wayland-2'));
  v = await F.probeDisplay({ env: { XDG_RUNTIME_DIR: run } });
  ok(v.kind === 'wayland' && v.name === 'wayland-2' && verdictOf(eq(v.env, { WAYLAND_DISPLAY: 'wayland-2' })), 'a LISTENING wayland-2 beside them ⇒ Wayland, named for the launch', v);
  await listenAt(path.join(R2, 'x', 'X9'));
  v = await F.probeDisplay({ env: { DISPLAY: ':9' }, x11Dir: path.join(R2, 'x') });
  ok(v.kind === 'x11' && v.socket === path.join(R2, 'x', 'X9'), 'DISPLAY=:9 + a listening X9 in the (injected) X dir ⇒ X11', v);
  const xb = path.join(R2, 'xbin'); fs.mkdirSync(xb, { recursive: true }); fs.writeFileSync(path.join(xb, 'Xvfb'), '#!/bin/sh\nexit 0\n', { mode: 0o755 });
  fs.writeFileSync(path.join(R2, 'x', 'Xvfb'), 'not executable', { mode: 0o644 });
  const vx = await F.probeDisplay({ env: { PATH: `${path.join(R2, 'x')}:${xb}` } }), vn = await F.probeDisplay({ env: { PATH: path.join(R2, 'x') } });
  ok(vx.xvfb === true && vn.xvfb === false, 'the probe answers Xvfb: an EXECUTABLE Xvfb on the env\'s PATH (the one the browser launches with), a non-executable file is not one', { vx: vx.xvfb, vn: vn.xvfb });
  v = await F.probeDisplay({ env: { DISPLAY: ':8' }, x11Dir: path.join(R2, 'x') });
  ok(v.kind === 'none', 'DISPLAY names a display with no socket ⇒ none', v);
  // "bounded" is the probe's OWN connect timer (lane wall-clock-ratchet-down: `< 2000 ms` judged the machine): a socket
  // file whose server never answers (a net whose connect neither connects nor fails) is cut by connectMs — every
  // socket the probe opened is destroyed by it, and the verdict is none
  await listenAt(path.join(R2, 'x', 'X7'));
  const hung = [];
  const netHung = { createConnection: () => { const s = { destroyed: false, once() { return s; }, destroy() { s.destroyed = true; } }; hung.push(s); return s; } };
  const t0 = Date.now();
  v = await F.probeDisplay({ env: { DISPLAY: ':7' }, x11Dir: path.join(R2, 'x'), netImpl: netHung, connectMs: 60 });
  ok(v.kind === 'none' && hung.length >= 1 && verdictOf(hung.every((s) => s.destroyed)), `a display socket that never answers ⇒ none, every connect cut by the probe's own timer (${hung.length} cut, ${Date.now() - t0} ms)`, { v, hung: hung.length });
}

// ═══ ③ the keeper + routes + the shipped CLI over a fake 0.38.1 ══════════════
console.log('— ③ the real keeper, the routes and the shipped CLI (a fake agent-browser that behaves as measured)');
const DATA = path.join(ROOT, 'data'); fs.mkdirSync(DATA, { recursive: true });
const BIN = path.join(ROOT, 'bin'); fs.mkdirSync(BIN, { recursive: true });
const AB_STATE = path.join(ROOT, 'ab-state'); fs.mkdirSync(AB_STATE, { recursive: true });
const SOCK = path.join(ROOT, 'sock'); fs.mkdirSync(SOCK, { recursive: true });
const XDG = path.join(ROOT, 'xdg'); fs.mkdirSync(XDG, { recursive: true, mode: 0o700 });
// the PATH the keeper, the fake and the CLI run with holds NO system Xvfb (the hidden-window rung is chosen by what the
// suite puts there — XBIN — never by what this box has installed): the fake binary + `sleep` (its daemons)
const SYSBIN = path.join(ROOT, 'sysbin'); fs.mkdirSync(SYSBIN, { recursive: true });
for (const d of String(process.env.PATH || '/usr/bin:/bin').split(':')) { try { if (fs.statSync(path.join(d, 'sleep')).isFile()) { fs.symlinkSync(path.join(d, 'sleep'), path.join(SYSBIN, 'sleep')); break; } } catch { /* next */ } }
const XBIN = path.join(ROOT, 'xbin'); fs.mkdirSync(XBIN, { recursive: true });
fs.writeFileSync(path.join(XBIN, 'Xvfb'), '#!/bin/sh\nexit 0\n', { mode: 0o755 }); // presence is the fact; the fake never runs it
const PATH_ENV = `${BIN}:${SYSBIN}`;
// THE FAKE: state per (namespace, session); a daemon = a real `sleep`; the launch VIEW = {headed (HEADED env over the
// config), args, idle}; a headed launch pinned to a platform whose display is absent fails with the MEASURED words; a
// page command / cdp-url / stream status whose view differs from its daemon's RESTARTS it (logged), like 0.38.1
fs.writeFileSync(path.join(BIN, 'agent-browser'), `#!${process.execPath}
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
${BORN.src}
const st = process.env.FAKE_AB_STATE; const ns = process.env.AGENT_BROWSER_NAMESPACE || 'default'; const sess = process.env.AGENT_BROWSER_SESSION || ns;
const f = path.join(st, (ns + '__' + sess).replace(/[^\\w.-]/g, '_') + '.json');
const writeState = (s) => { const t = f + '.' + process.pid + '.tmp'; fs.writeFileSync(t, JSON.stringify(s)); fs.renameSync(t, f); };   // the fake's state by a temp file of its own process and a rename: no verb's read meets a torn file when two of its processes run at once (lane bl-loop-b, 主开发 r5152)
const read = () => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const out = (o) => { process.stdout.write(JSON.stringify(o) + '\\n'); };
const logTo = (n, o) => fs.appendFileSync(path.join(st, n), JSON.stringify(o) + '\\n');
const argv = process.argv.slice(2).filter((x) => x !== '--json' && x !== '--pin-tab');
const [a, b] = argv;
const cfgFile = process.env.AGENT_BROWSER_CONFIG || null;
let cfg = {}; try { cfg = JSON.parse(fs.readFileSync(cfgFile || path.join(process.env.HOME || '/nonexistent', '.agent-browser', 'config.json'), 'utf8')) || {}; } catch { cfg = {}; } // no config named ⇒ the user file, like the real CLI's search
const H = process.env.AGENT_BROWSER_HEADED;
const headed = H === '1' ? true : H === '0' ? false : cfg.headed === true;
const args = Array.isArray(cfg.args) ? cfg.args.join(',') : String(cfg.args || '');
const view = JSON.stringify({ headed, args, idle: process.env.AGENT_BROWSER_IDLE_TIMEOUT_MS || null });
const cdp = !!process.env.AGENT_BROWSER_CDP;
function launch(by) {
  const oz = ((args.match(/--ozone-platform=([a-z]+)/gi) || []).pop() || '').split('=')[1] || null;
  const wd = process.env.WAYLAND_DISPLAY || 'wayland-0';
  let wok = false; try { wok = fs.statSync(wd.startsWith('/') ? wd : path.join(process.env.XDG_RUNTIME_DIR || '/nonexistent', wd)).isSocket(); } catch { wok = false; }
  // MEASURED on 0.38.1: a headed launch starts its OWN Xvfb when one is on PATH and DISPLAY is unset (or DISPLAY and
  // WAYLAND_DISPLAY are both empty); a named DISPLAY (dead here) or DISPLAY='' beside a set WAYLAND_DISPLAY starts none
  const hasXvfb = String(process.env.PATH || '').split(':').some((d) => { try { fs.accessSync(path.join(d, 'Xvfb'), fs.constants.X_OK); return true; } catch { return false; } });
  const D0 = process.env.DISPLAY, W0 = process.env.WAYLAND_DISPLAY;
  const ownXvfb = headed && hasXvfb && (D0 === undefined || (D0 === '' && !W0));
  // Chrome's platform: the pin; none ⇒ XDG_SESSION_TYPE=wayland picks Wayland (measured), else X11
  const plat = oz || (process.env.XDG_SESSION_TYPE === 'wayland' ? 'wayland' : 'x11');
  logTo('launches.log', { ns, sess, by, headed, args, config: cfgFile, wayland: process.env.WAYLAND_DISPLAY || null, idle: process.env.AGENT_BROWSER_IDLE_TIMEOUT_MS || null, display: D0 === undefined ? null : D0, xvfb: ownXvfb });
  if (headed && plat === 'wayland' && !wok) { out({ success: false, error: 'Chrome exited early (exit code: 1) without writing DevToolsActivePort\\nChrome stderr:\\n  ERROR:ui/ozone/platform/wayland/host/wayland_connection.cc:206] Failed to connect to Wayland display: No such file or directory (2)\\n  ERROR:ui/aura/env.cc:246] The platform failed to initialize.  Exiting.' }); process.exit(1); }
  if (headed && plat === 'x11' && !ownXvfb) { out({ success: false, error: 'Chrome exited early (exit code: 1)\\n  ERROR:ui/ozone/platform/x11/ozone_platform_x11.cc:257] Missing X server or $DISPLAY' }); process.exit(1); }
  const c = spawn('sleep', ['600'], { detached: true, stdio: 'ignore' }); c.unref(); born(c.pid, 'the browser of ' + sess);
  const s = { pid: c.pid, view }; writeState(s);
  return s;
}
function ensure(by) {
  if (cdp) return { pid: null };
  let s = read();
  if (s && alive(s.pid) && s.view !== view) { logTo('restarts.log', { ns, sess, by, from: s.view, to: view }); signalBorn(s.pid, 'SIGKILL'); try { fs.unlinkSync(f); } catch { } s = null; }
  if (!(s && alive(s.pid))) s = launch(by);
  return s;
}
if (a === '--version') { console.log('agent-browser 0.38.1'); process.exit(0); }
if (a === 'session' && b === 'info') { const s = read(); const act = !!(s && alive(s.pid)); out({ success: true, data: { active: act, namespace: ns, pid: act ? s.pid : null, session: sess, socketDir: path.join(st, 'run') } }); process.exit(0); }
if (a === 'close' && b === '--all') { const s = read(); if (s && alive(s.pid)) signalBorn(s.pid, 'SIGKILL'); try { fs.unlinkSync(f); } catch { } out({ success: true, data: { closed: 1 } }); process.exit(0); }
if (a === 'get' && b === 'cdp-url') { const s = ensure('cdp-url'); out({ success: true, data: { cdpUrl: 'ws://127.0.0.1:9/devtools/browser/fake-' + ns } }); process.exit(0); }
if (a === 'stream' && b === 'status') { ensure('stream'); out({ success: true, data: { enabled: true, connected: false, port: 20001, screencasting: false } }); process.exit(0); }
if (a === 'eval') { const s = ensure('eval'); const v = JSON.parse((read() || {}).view || '{}'); out({ success: true, data: { result: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) ' + (v.headed ? 'Chrome' : 'HeadlessChrome') + '/154.0.0.0 Safari/537.36' } }); process.exit(0); }
if (['open', 'snapshot', 'click', 'fill'].includes(a)) { ensure(a); logTo('cmds.log', { verb: a, ns, sess, config: cfgFile, cdp }); out({ success: true, data: { ok: true } }); process.exit(0); }
out({ success: false, error: 'fake: unknown verb ' + process.argv.slice(2).join(' ') }); process.exit(1);
`, { mode: 0o755 });
const logOf = (name) => { try { return fs.readFileSync(path.join(AB_STATE, name), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
const launches = () => logOf('launches.log');
const restarts = () => logOf('restarts.log');
const cmds = () => logOf('cmds.log');

// the owner's config SHAPE (no profile — this suite never touches a real one); the user file must stay byte-identical
const UCFG = path.join(fakeHome, '.agent-browser', 'config.json');
fs.writeFileSync(UCFG, JSON.stringify({ args: OWNER_ARGS, headed: true }, null, 2));
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const USER_SHA = sha(UCFG);

const K = require('../src/server/browser-keeper.js');
const express = require('express');
const Rt = require('../src/routes/browser.js');
const rtEnv = { PATH: PATH_ENV, HOME: fakeHome, FAKE_AB_STATE: AB_STATE, XDG_RUNTIME_DIR: XDG };
const settings = { 'browser.idleTimeoutMs': 600000 };
const live = new Set();
const quiet = { log() { }, warn() { }, error() { } };
const journal = [];
const jlog = { log() { }, warn(m) { journal.push(String(m)); }, error() { } };
const mkKeeper = (KM, extra = {}) => KM.create({ dataDir: DATA, homeDir: fakeHome, env: () => rtEnv, broadcast: null, serverSetting: (x) => settings[x], serverNotice: () => 1, getTelemetry: () => null,
  liveKeys: () => live, runtime: F.createBrowserRuntime({ env: rtEnv }), facts: F.createBrowserFacts({ env: rtEnv }), log: jlog, install: false, ...extra });
const sessions = new Map();
const TOKEN = (n) => 'vsst_' + String(n).repeat(24).slice(0, 24);
const pairsN = (key) => [...B.browserEnvFor({ browserKey: key, variant: B.VARIANTS.N, idleMs: 600000 }), `AGENT_BROWSER_SOCKET_DIR=${SOCK}`];
const mkSession = (id, key, n, pairs, variant) => { live.add(key); const s = { agentToken: TOKEN(n), _browserKey: key, _browserVariant: variant, _browserEnv: pairs, name: `session ${id}` }; sessions.set(id, s); return s; };
const app = express(); app.use(express.json());
let k = mkKeeper(K);
Rt.setup({ keeper: k, activeSessions: sessions, browserEnv: () => null, adoptRoots: { homeDir: fakeHome, dataDir: DATA }, tasksForSession: () => [] });
app.use(Rt.router);
srv = await new Promise((r) => { const s = app.listen(0, '127.0.0.1', () => r(s)); });
const API = `http://127.0.0.1:${srv.address().port}`;
const CLI = path.join(REPO, 'data/bin/vibespace-browser');
// r5614 (the fourth candidate's once-red, PLACED at will): the shipped CLI runs the stand-in in its private run directory
// <TMPDIR>/vibespace-browser-cwd-<uid>, made BEFORE its /resolve call and used by its spawn AFTER it (the whole launch between). With
// TMPDIR dropped from this explicit env, that was the FIXED /tmp/vibespace-browser-cwd-<uid>, shared by every suite's CLI on the
// machine: gone inside that window ⇒ «spawn …/agent-browser ENOENT [binary_absent]», the first verb red and the same-file leg one
// command short. The CLI's temp folder is now the suite's own (inside ROOT, 0700): nothing outside the suite names that directory.
const CLI_TMP = path.join(ROOT, 'cli-tmp'); fs.mkdirSync(CLI_TMP, { recursive: true, mode: 0o700 });
// …and a scene that did not form is a NAMED SKIP (never a red, never a green): the CLI could not START the suite's own stand-in
// while that stand-in is there and runnable (only its run directory can have gone). A stand-in really missing is judged as before
const STAND_IN = path.join(BIN, 'agent-browser');
const sceneNotFormed = (c) => {
  const m = /could not run the browser CLI \((spawn [^)]* ENOENT)\) \[binary_absent\]/.exec(String((c && c.stderr) || ''));
  if (!m) return null;
  let there = false; try { const st = fs.statSync(STAND_IN); there = st.isFile() && (st.mode & 0o111) !== 0; } catch { there = false; }
  return there ? `the CLI could not start the suite's own stand-in, which is there and runnable (${m[1]}): its run directory went away` : null;
};
const cliEnvFor = (s) => ({ TMPDIR: CLI_TMP, PATH: PATH_ENV, HOME: fakeHome, FAKE_AB_STATE: AB_STATE, XDG_RUNTIME_DIR: XDG, VIBESPACE_API: API, VIBESPACE_SESSION_TOKEN: s.agentToken, VIBESPACE_SKIP_AGENT_HOOKS: '1', ...S.pairsToEnv(s._browserEnv) });
// (r184: the run's exit is a FACT a leg prints — a status, the signal and «killed» when the 30 s bound ended it, and how long it took)
const cli = (args, env) => { const t0 = Date.now(); return new Promise((resolve) => execFile(process.execPath, [CLI, ...args], { env, encoding: 'utf8', timeout: 30000 }, (err, stdout, stderr) => resolve({ status: err ? (typeof err.code === 'number' ? err.code : null) : 0, killed: !!(err && err.killed), signal: (err && err.signal) || null, ms: Date.now() - t0, stdout: String(stdout || ''), stderr: String(stderr || '') }))); };
const ephOf = (kk, key) => kk._reg().profiles.find((p) => B.isEphemeralProfile(p) && p.owner.id === key) || null;
const NOTE_HEADLESS = /^note: this machine has no desktop session, so this browser runs headless .*\[browser_headless\]$/m;
const cfgOfLaunch = (l) => { try { return JSON.parse(fs.readFileSync(l.config, 'utf8')); } catch { return null; } };

const KEY_N = 'bk-0000d001', KEY_D = 'bk-0000d002', KEY_W = 'bk-0000d003', KEY_C1 = 'bk-0000d0c1', KEY_C2 = 'bk-0000d0c2';
{
  // ─ rung N: the keeper's own machine-ephemeral file is the base
  const sN = mkSession('sess-n', KEY_N, 'n', pairsN(KEY_N), 'N');
  let c = await cli(['snapshot'], cliEnvFor(sN));
  const pN = ephOf(k, KEY_N);
  const recN = pN ? k.browserOf(pN.id) : null;
  let L = launches().filter((l) => l.sess === 'vs-' + KEY_N);
  const notFormedN = sceneNotFormed(c);
  if (notFormedN) console.log(`  ⊘ SKIP rung N, NO DISPLAY: the scene did not form — ${notFormedN} — the first verb and the same-file leg are not judged`);
  else ok(c.status === 0 && gateOf(recN) && recN.state === 'ready', 'rung N, NO DISPLAY: the first verb SUCCEEDS (it failed "The platform failed to initialize" before)', c.stderr);
  ok(L.length === 1 && L[0].headed === false && L[0].args === '--no-sandbox,--disable-blink-features=AutomationControlled,--disable-logging,--log-level=3,--allow-browser-signin=false,--vibespace-keeper=' + KEY_N + ',' + B.hubMarkArg(k.hubSwitch()) && gateOf(k.hubSwitch()) && !/ozone/.test(L[0].args), 'the launch ran HEADLESS with the Wayland pin dropped (its launch tail kept: B-1789 cure, the quiet log switches — the keeper\'s own file for a fresh launch — then the mark and this hub\'s switch, row B-456e U3)', L);
  ok(gateOf(L[0].config) && gateOf(L[0].config.startsWith(path.join(DATA, 'browser-env', 'display') + '/')) && cfgOfLaunch(L[0]).headed === false, 'under the PLANNED file (data/browser-env/display/…), never the base', L[0]);
  ok(gateOf(recN) && gateOf(recN.display) && recN.display.kind === 'none' && recN.display.fallback.why === 'no-display' && recN.display.wanted.headed === true && recN.display.wanted.ozone === 'wayland', 'the fact rides the record (no display, a window was wanted, Wayland pinned)', recN && recN.display);
  ok(gateOf(NOTE_HEADLESS.test(c.stderr)) && (c.stderr.match(/\[browser_headless\]/g) || []).length === 1, 'the AGENT is told once, on the verb that launched it', c.stderr);
  c = await cli(['click', '@e1'], cliEnvFor(sN));
  const cm = cmds().filter((x) => x.sess === 'vs-' + KEY_N);
  ok(c.status === 0 && !/\[browser_headless\]/.test(c.stderr) && restarts().length === 0 && launches().filter((l) => l.sess === 'vs-' + KEY_N).length === 1, 'a later verb: no note, NO restart (its view equals the launch\'s), still one launch', { stderr: c.stderr, restarts: restarts() });
  if (!notFormedN) ok(cm.length === 3 && cm[0].verb === 'open' && verdictOf(cm.every((x) => x.config === L[0].config)), 'the launch and every agent command named the SAME planned file (/resolve handed it to the CLI)', cm);
  const eRow = k.ephemerals().find((e) => e.browserKey === KEY_N);
  ok(gateOf(eRow) && gateOf(eRow.display) && eRow.display.fallback.why === 'no-display' && k.list().browsers[pN.id].display.fallback.why === 'no-display', 'the Agent browser panel\'s ephemeral row and the digest\'s browsers carry the fact');
  ok(verdictOf(journal.some((j) => /no desktop session on this machine .* launched headless instead of the window its config asks for; dropped --ozone-platform=wayland/.test(j))), 'ONE journal line names the fallback and what was dropped', journal);
  ok(sha(UCFG) === USER_SHA, 'the user\'s ~/.agent-browser/config.json is byte-identical');
  const disp = await (await fetch(API + '/api/browser/display')).json();
  ok(gateOf(disp.display) && disp.display.kind === 'none' && verdictOf(Array.isArray(disp.display.why)), 'GET /api/browser/display (Settings\' line): this machine, now — no display', disp);

  // ─ rung D: the session's OWN generated config (browser-env's) is the base — it is never rewritten either
  const genD = path.join(DATA, 'browser-env', KEY_D + '.json');
  fs.mkdirSync(path.dirname(genD), { recursive: true });
  fs.writeFileSync(genD, JSON.stringify(B.generatedConfigParts({ userConfig: { args: OWNER_ARGS, headed: true }, projectConfig: null, pinnedDir: null, headed: null, mark: KEY_D }).config, null, 2));
  const genSha = sha(genD);
  const sD = mkSession('sess-d', KEY_D, 'd', [...B.browserEnvFor({ browserKey: KEY_D, variant: B.VARIANTS.D, configPath: genD, idleMs: 600000 }), `AGENT_BROWSER_SOCKET_DIR=${SOCK}`], 'D');
  c = await cli(['open', 'https://example.test/'], cliEnvFor(sD));
  L = launches().filter((l) => l.sess === 'vs-' + KEY_D);
  ok(c.status === 0 && L.length === 1 && L[0].headed === false && !/ozone/.test(L[0].args) && L[0].config !== genD && sha(genD) === genSha, 'rung D: the launch ran headless under a planned copy of the session\'s generated config — that file untouched', { L, stderr: c.stderr });
  ok(verdictOf(NOTE_HEADLESS.test(c.stderr)), '…and the agent is told', c.stderr);
  c = await cli(['snapshot'], cliEnvFor(sD));
  const cmD = cmds().filter((x) => x.sess === 'vs-' + KEY_D);
  ok(c.status === 0 && restarts().length === 0 && cmD.length === 3 && verdictOf(cmD.every((x) => x.config === L[0].config)), 'its later verb names the same planned file (the answer\'s `config` wins over the pairs\' own) — no restart', { cmD, restarts: restarts() });

  // ─ a NAMED profile, the setting asking for a window: the launch view carries HEADED=0 and the planned file
  settings['browser.headed'] = 'yes';
  const prof = k.createProfile({ label: 'Work' }, { owner: { kind: 'instance', id: null } });
  const sW = mkSession('sess-w', KEY_W, 'w', pairsN(KEY_W), 'N');
  c = await cli(['use', 'Work'], cliEnvFor(sW));
  const Lw = launches().filter((l) => l.ns === 'vs-' + prof.id);
  const recW = k.browserOf(prof.id);
  ok(c.status === 0 && recW.state === 'ready' && Lw.length === 1 && Lw[0].headed === false && !/ozone/.test(Lw[0].args) && recW.launchEnv.AGENT_BROWSER_HEADED === '0', 'a NAMED profile (browser.headed = "Show the window"): launched headless — HEADED=0 in its launch view, the pin dropped', { Lw, env: recW.launchEnv, stderr: c.stderr });
  ok(gateOf(/\[browser_headless\]/.test(c.stderr)) && recW.display.fallback.why === 'no-display', '`use` told the agent (the launch was this use\'s)', c.stderr);
  ok(restarts().length === 0, 'the keeper\'s own cdp-url after the launch did not restart it (same view)', restarts());
  c = await cli(['snapshot'], cliEnvFor(sW));
  ok(c.status === 0 && restarts().length === 0 && !/\[browser_headless\]/.test(c.stderr) && verdictOf(cmds().some((x) => x.verb === 'snapshot' && x.cdp)), 'its commands reach the one browser over CDP (no launch, no note)', { status: c.status, stderr: c.stderr, stdout: c.stdout, cmds: cmds().slice(-3) });
  settings['browser.headed'] = '';

  // ─ THE DISPLAY COMES BACK: the owner logs in — the NEXT launch is headed again, and says so (no restart of anything)
  await k.stop(pN.id, { why: 'user' });
  await listenAt(path.join(XDG, 'wayland-0'));
  const before = launches().length;
  c = await cli(['snapshot'], cliEnvFor(sN));
  const L2 = launches().slice(before).filter((l) => l.sess === 'vs-' + KEY_N);
  const recN2 = k.browserOf(pN.id);
  ok(c.status === 0 && L2.length === 1 && L2[0].headed === true && gateOf(/--ozone-platform=wayland/.test(L2[0].args)) && L2[0].wayland === 'wayland-0', 'a Wayland socket appeared: the next launch is HEADED on it (the pin kept, WAYLAND_DISPLAY named — the server env never had it)', { L2, stderr: c.stderr });
  ok(recN2.display.kind === 'wayland' && recN2.display.fallback === null && recN2.display.recovered === 'no-display' && verdictOf(/the desktop session is back/.test(c.stderr)), 'the record says the window is back (`recovered`) and the agent is told', { d: recN2.display, stderr: c.stderr });
  ok(gateOf(L2[0].config) && !L2[0].config.includes(path.join('browser-env', 'display')), 'no plan ⇒ the base file itself');
  const disp2 = await (await fetch(API + '/api/browser/display')).json();
  ok(disp2.display.kind === 'wayland' && disp2.display.name === 'wayland-0', 'Settings\' line follows: Wayland now', disp2);
  ok(sha(UCFG) === USER_SHA, 'the user file is still byte-identical');
  try { await k.stop(pN.id, { why: 'user' }); } catch { /* */ }
  for (const s of servers.splice(0)) { await new Promise((r) => s.close(() => r())); }
  try { fs.unlinkSync(path.join(XDG, 'wayland-0')); } catch { /* gone */ }
}

// ─ THE HIDDEN-WINDOW RUNG (addendum): an Xvfb on the launch PATH, a STALE DISPLAY and XDG_SESSION_TYPE=wayland in the
//   server's env (the two measured ways the CLI's own Xvfb is missed) — a normal window, UA Chrome/154, said by name
{
  const rtEnvX = { ...rtEnv, PATH: `${BIN}:${XBIN}:${SYSBIN}`, DISPLAY: ':97', XDG_SESSION_TYPE: 'wayland' };
  const DATAX = path.join(ROOT, 'data-x'); fs.mkdirSync(DATAX, { recursive: true });
  const kx = K.create({ dataDir: DATAX, homeDir: fakeHome, env: () => rtEnvX, broadcast: null, serverSetting: (x) => settings[x], serverNotice: () => 1, getTelemetry: () => null,
    liveKeys: () => live, runtime: F.createBrowserRuntime({ env: rtEnvX }), facts: F.createBrowserFacts({ env: rtEnvX }), log: jlog, install: false });
  Rt.setup({ keeper: kx, activeSessions: sessions, browserEnv: () => null, adoptRoots: { homeDir: fakeHome, dataDir: DATAX }, tasksForSession: () => [] });
  const cliX = (s) => ({ ...cliEnvFor(s), PATH: rtEnvX.PATH });
  const sH = mkSession('sess-h', 'bk-0000d0a1', 'h', pairsN('bk-0000d0a1'), 'N');
  const b0 = launches().length, r0 = restarts().length;
  let c = await cli(['snapshot'], cliX(sH));
  const pH = ephOf(kx, 'bk-0000d0a1');
  const recH = pH ? kx.browserOf(pH.id) : null;
  const LH = launches().slice(b0).filter((l) => l.sess === 'vs-bk-0000d0a1');
  ok(c.status === 0 && LH.length === 1 && LH[0].headed === true && LH[0].xvfb === true && gateOf(/--ozone-platform=x11/.test(LH[0].args)) && !/wayland/.test(LH[0].args) && LH[0].display === '', 'Xvfb on the PATH, no desktop: launched HEADED on the CLI\'s own Xvfb — the Wayland pin became x11, the stale DISPLAY cleared', { LH, stderr: c.stderr });
  ok(gateOf(recH) && gateOf(recH.display) && recH.display.fallback.rung === 'hidden-window' && recH.display.xvfb === true && gateOf(/\[browser_hidden_window\]/.test(c.stderr)) && !/\[browser_headless\]/.test(c.stderr), 'the record says hidden-window; the agent is told which rung', { d: recH && recH.display, stderr: c.stderr });
  c = await cli(['eval', 'navigator.userAgent'], cliX(sH));
  ok(c.status === 0 && gateOf(/Chrome\/154/.test(c.stdout)) && !/HeadlessChrome/.test(c.stdout) && restarts().length === r0, 'navigator.userAgent through the keeper: Chrome/154 (not HeadlessChrome) — and no restart (the same planned file)', { stdout: c.stdout, restarts: restarts().slice(r0) });
  const eRow = kx.ephemerals().find((e) => e.browserKey === 'bk-0000d0a1');
  ok(gateOf(eRow) && D.factCode(eRow.display) === 'hidden-window', 'the Agent browser panel\'s row carries the rung');
  const dispX = await (await fetch(API + '/api/browser/display')).json();
  ok(gateOf(dispX.display) && dispX.display.kind === 'none' && dispX.display.xvfb === true && dispX.mode === 'auto', 'Settings\' route: no display, Xvfb installed, mode auto', dispX);
  // browser.noDisplayMode = headless: Xvfb present, headless all the same
  settings['browser.noDisplayMode'] = 'headless';
  const sH2 = mkSession('sess-h2', 'bk-0000d0a2', 'k', pairsN('bk-0000d0a2'), 'N');
  const b1 = launches().length;
  c = await cli(['snapshot'], cliX(sH2));
  const LH2 = launches().slice(b1).filter((l) => l.sess === 'vs-bk-0000d0a2');
  const recH2 = ephOf(kx, 'bk-0000d0a2') ? kx.browserOf(ephOf(kx, 'bk-0000d0a2').id) : null;
  // r184 (主开发): the leg PRINTS every fact it judges — the run's exit (status, killed, signal, ms), the record's rung, the tag — first,
  // so a cut print still shows them
  // (r206: the record's fallback whole, or that the record is NULL; and the stderr from the display note to its END on a line of its
  // own — the facts' print is cut at 700 characters, so the note is never read by a prefix)
  const fbH2 = !recH2 ? 'the record is null' : !recH2.display ? 'the record has no display' : (recH2.display.fallback || 'the record has no fallback');
  const rungH2 = (fbH2 && typeof fbH2 === 'object' && fbH2.rung) || null, tagH2 = /\[browser_headless\]/.test(c.stderr);
  const okH2 = ok(c.status === 0 && LH2.length === 1 && LH2[0].headed === false && LH2[0].xvfb === false && rungH2 === 'headless' && verdictOf(tagH2), 'browser.noDisplayMode = "Always headless": Xvfb present, the launch is headless', { status: c.status, signal: c.signal, killed: c.killed, ms: c.ms, fallback: fbH2, tag: tagH2, launches: LH2.length, LH2 });
  if (!okH2) { const at = c.stderr.indexOf('note: this machine has no desktop'); console.error('    the stderr from the display note to its end: ' + JSON.stringify(at >= 0 ? c.stderr.slice(at) : c.stderr)); }
  const dispH = await (await fetch(API + '/api/browser/display')).json();
  ok(dispH.mode === 'headless', 'the route says the mode', dispH);
  settings['browser.noDisplayMode'] = '';
  for (const e of kx.ephemerals()) { try { await kx.stop(e.profileId, { why: 'user' }); } catch { /* */ } }
  Rt.setup({ keeper: k, activeSessions: sessions, browserEnv: () => null, adoptRoots: { homeDir: fakeHome, dataDir: DATA }, tasksForSession: () => [] });
}

// ─ H5 (lane hooks-create, the owner's decision 2026-10-01): A FLEET POD — no desktop, Xvfb installed, NO user config,
//   browser.headed UNSET ⇒ the launch asks for a window ⇒ the hidden-window rung (UA Chrome/154: Google sign-in
//   treats it as a normal browser); 'no' still headless; a desktop keeps today's meaning
{
  const podHome = path.join(ROOT, 'pod-home'); fs.mkdirSync(podHome, { recursive: true }); // no ~/.agent-browser/config.json at all
  const rtEnvP = { PATH: `${BIN}:${XBIN}:${SYSBIN}`, HOME: podHome, FAKE_AB_STATE: AB_STATE, XDG_RUNTIME_DIR: XDG };
  const DATAP = path.join(ROOT, 'data-pod'); fs.mkdirSync(DATAP, { recursive: true });
  const podSettings = { 'browser.idleTimeoutMs': 600000 }; // browser.headed never set
  const kp = K.create({ dataDir: DATAP, homeDir: podHome, env: () => rtEnvP, broadcast: null, serverSetting: (x) => podSettings[x], serverNotice: () => 1, getTelemetry: () => null,
    liveKeys: () => live, runtime: F.createBrowserRuntime({ env: rtEnvP }), facts: F.createBrowserFacts({ env: rtEnvP }), log: jlog, install: false });
  Rt.setup({ keeper: kp, activeSessions: sessions, browserEnv: () => null, adoptRoots: { homeDir: podHome, dataDir: DATAP }, tasksForSession: () => [] });
  const cliP = (s) => ({ ...cliEnvFor(s), PATH: rtEnvP.PATH, HOME: podHome });
  const sP = mkSession('sess-pod', 'bk-0000e5a1', 'p', pairsN('bk-0000e5a1'), 'N');
  const b0 = launches().length, r0 = restarts().length;
  let c = await cli(['snapshot'], cliP(sP));
  const recP = ephOf(kp, 'bk-0000e5a1') ? kp.browserOf(ephOf(kp, 'bk-0000e5a1').id) : null;
  const LP = launches().slice(b0).filter((l) => l.sess === 'vs-bk-0000e5a1');
  let planned = null; try { planned = LP[0] && LP[0].config ? JSON.parse(fs.readFileSync(LP[0].config, 'utf8')) : null; } catch { planned = null; }
  if (D.NO_DESKTOP_WINDOW_DEFAULT) ok(c.status === 0 && LP.length === 1 && LP[0].headed === true && LP[0].xvfb === true && verdictOf(/--ozone-platform=x11/.test(LP[0].args)), 'H5 the pod, setting UNSET: the launch is HEADED on the CLI\'s own Xvfb (the hidden-window rung), not headless', { LP, stderr: c.stderr });
  // r1679 (the load row — seen red at 717191cda-20261121224429-both, UTC only: the launch WAS headless, one, no default mark, no
  // fallback — every product term held; the one term the detail never printed was the verb's own answer, c.status, and its stderr
  // was cut at its HEAD): the verb's answer is its OWN leg now (status, killed, signal, ms, stderr's TAIL), and the display law is
  // judged on the launch and the record alone — a slow or refused verb on a loaded runner is said by name, never read as the law
  else {
    ok(c.status === 0, `H5 OFF …the agent's verb answered (status ${c.status}${c.killed ? ', KILLED at the runner\'s 30 s bound' : ''}${c.signal ? ', signal ' + c.signal : ''}, ${c.ms} ms)`, { status: c.status, killed: c.killed, signal: c.signal, ms: c.ms, stderrTail: String(c.stderr || '').slice(-300) });
    ok(LP.length === 1 && LP[0].headed === false && gateOf(recP) && gateOf(recP.display) && !recP.display.wanted.byDefault && !recP.display.fallback, 'H5 OFF (2.369.200) the pod, setting UNSET: the launch is headless as in .199 — no window asked, no plan, no default mark', { LP, d: recP && recP.display });
  }
  if (D.NO_DESKTOP_WINDOW_DEFAULT) ok(gateOf(planned) && planned.headed === true && gateOf(recP) && gateOf(recP.display) && recP.display.wanted.byDefault === true && recP.display.fallback.rung === 'hidden-window', 'H5 …the LAUNCH CONFIG the keeper names carries headed:true, and the record\'s fact says the window was the default\'s (wanted.byDefault)', { planned, d: recP && recP.display });
  else ok(!planned || planned.headed !== true, 'H5 OFF …the launch config the keeper names asks no window', { planned });
  c = await cli(['eval', 'navigator.userAgent'], cliP(sP));
  if (D.NO_DESKTOP_WINDOW_DEFAULT) ok(c.status === 0 && gateOf(/Chrome\/154/.test(c.stdout)) && !/HeadlessChrome/.test(c.stdout) && restarts().length === r0, 'H5 …navigator.userAgent = Chrome/154 (never HeadlessChrome) and the agent\'s next verb restarts nothing (the same planned file)', { stdout: c.stdout, restarts: restarts().slice(r0) });
  else ok(c.status === 0 && restarts().length === r0, 'H5 OFF …the agent\'s next verb runs and restarts nothing', { stdout: c.stdout, restarts: restarts().slice(r0) });
  const dispP = await (await fetch(API + '/api/browser/display')).json();
  const W5 = await import('../src/lib/browser-display-words.js');
  if (D.NO_DESKTOP_WINDOW_DEFAULT) ok(dispP.preference === null && dispP.display.kind === 'none' && dispP.display.xvfb === true && verdictOf(/with the window setting unset, an agent's browser runs in a hidden window/.test(W5.machineDisplayText(dispP))), 'H5 Settings\' line on the pod: "with the window setting unset, an agent\'s browser runs in a hidden window" (the route answers the stored preference)', { dispP, line: W5.machineDisplayText(dispP) });
  else ok(dispP.preference === null && dispP.display.kind === 'none' && dispP.display.xvfb === true && gateOf(/a browser that asks for a window runs in a hidden window/.test(W5.machineDisplayText(dispP))) && !/with the window setting unset/.test(W5.machineDisplayText(dispP)), 'H5 OFF Settings\' line on the pod: .199\'s sentence (a browser that ASKS for a window runs in a hidden one) — never the unset rule', W5.machineDisplayText(dispP));
  // 'no' still forces headless
  podSettings['browser.headed'] = 'no';
  const sP2 = mkSession('sess-pod2', 'bk-0000e5a2', 'q', pairsN('bk-0000e5a2'), 'N');
  const b1 = launches().length;
  c = await cli(['snapshot'], cliP(sP2));
  const LP2 = launches().slice(b1).filter((l) => l.sess === 'vs-bk-0000e5a2');
  const recP2 = ephOf(kp, 'bk-0000e5a2') ? kp.browserOf(ephOf(kp, 'bk-0000e5a2').id) : null;
  const dispP2 = await (await fetch(API + '/api/browser/display')).json();
  ok(c.status === 0 && LP2.length === 1 && LP2[0].headed === false && LP2[0].xvfb === false && gateOf(recP2) && !recP2.display.wanted.byDefault && verdictOf(/says Headless/.test(W5.machineDisplayText(dispP2))), 'H5 browser.headed = "no" on the pod: still headless (and Settings\' line says the setting decided)', { LP2, d: recP2 && recP2.display, line: W5.machineDisplayText(dispP2) });
  delete podSettings['browser.headed'];
  // a DESKTOP (a live Wayland socket) + Xvfb, unset ⇒ today's meaning: nothing asks a window — headless as the pod config says
  await listenAt(path.join(XDG, 'wayland-0'));
  const sP3 = mkSession('sess-pod3', 'bk-0000e5a3', 'r', pairsN('bk-0000e5a3'), 'N');
  const b2 = launches().length;
  c = await cli(['snapshot'], cliP(sP3));
  const LP3 = launches().slice(b2).filter((l) => l.sess === 'vs-bk-0000e5a3');
  const recP3 = ephOf(kp, 'bk-0000e5a3') ? kp.browserOf(ephOf(kp, 'bk-0000e5a3').id) : null;
  ok(c.status === 0 && LP3.length === 1 && LP3[0].headed === false && gateOf(recP3) && !recP3.display.fallback && !recP3.display.wanted.byDefault, 'H5 with a desktop session, unset keeps today\'s meaning (inherit: no window asked, no plan)', { LP3, d: recP3 && recP3.display });
  for (const s0 of servers.splice(0)) { await new Promise((res) => s0.close(() => res())); }
  try { fs.unlinkSync(path.join(XDG, 'wayland-0')); } catch { /* gone */ }
  for (const e of kp.ephemerals()) { try { await kp.stop(e.profileId, { why: 'user' }); } catch { /* */ } }
  // a PAIRED machine resolves against ITS OWN display: the hub sends the preference as stored (unset ⇒ null)
  const BS5 = require('../src/browser-serve.js');
  const sHome5 = path.join(ROOT, 'serve-pod'); fs.mkdirSync(sHome5, { recursive: true }); // no config there either
  let dsp5 = { ...D.displayVerdict({}), xvfb: true };
  const bs5 = BS5.install({ env: { PATH: `${BIN}:${XBIN}:${SYSBIN}`, HOME: sHome5, FAKE_AB_STATE: AB_STATE, XDG_RUNTIME_DIR: XDG }, homeDir: sHome5, displayProbe: async () => dsp5 });
  const pid5 = 'bp-0000e5e1', ns5 = 'vs-' + pid5;
  const b3 = launches().length;
  let r5 = await BS5.runBrowserServeOp(bs5, 'start', { profileId: pid5, idleMs: 0, headed: null });
  const L5 = launches().slice(b3).filter((l) => l.ns === ns5);
  let plan5 = null; try { plan5 = JSON.parse(fs.readFileSync(BS5.planFileOf(bs5, ns5), 'utf8')); } catch { plan5 = null; }
  if (D.NO_DESKTOP_WINDOW_DEFAULT) ok(gateOf(r5.ok) && r5.display.wanted.byDefault === true && r5.display.fallback.rung === 'hidden-window' && L5.length === 1 && L5[0].headed === true && L5[0].xvfb === true && gateOf(plan5) && plan5.headed === true, 'H5 a paired machine (browser-serve start, preference unset): ITS no-desktop + Xvfb ⇒ the hidden-window rung under its planned copy (headed:true)', { r5: r5.display, L5, plan5 });
  else ok(gateOf(r5.ok) && !r5.display.fallback && !r5.display.wanted.byDefault && L5.length === 1 && L5[0].headed === false, 'H5 OFF a paired machine (browser-serve start, preference unset): headless as in .199, no plan', { r5: r5.display, L5 });
  await BS5.runBrowserServeOp(bs5, 'stop', { profileId: pid5 });
  dsp5 = { ...D.displayVerdict({}), xvfb: false };
  const b4 = launches().length;
  r5 = await BS5.runBrowserServeOp(bs5, 'start', { profileId: pid5, idleMs: 0, headed: null });
  const L6 = launches().slice(b4).filter((l) => l.ns === ns5);
  ok(gateOf(r5.ok) && !r5.display.fallback && !r5.display.wanted.byDefault && L6.length === 1 && L6[0].headed === false, 'H5 …the same machine without Xvfb: unset keeps today\'s meaning (headless, no plan)', { r5: r5.display, L6 });
  await BS5.runBrowserServeOp(bs5, 'stop', { profileId: pid5 });
  Rt.setup({ keeper: k, activeSessions: sessions, browserEnv: () => null, adoptRoots: { homeDir: fakeHome, dataDir: DATA }, tasksForSession: () => [] });
}

// ─ A PAIRED MACHINE: the `browser-serve` op (what its daemon runs) probes ITS display and plans against ITS config
{
  const BS = require('../src/browser-serve.js');
  const sHome = path.join(ROOT, 'serve-home'); fs.mkdirSync(path.join(sHome, '.agent-browser'), { recursive: true });
  const sCfg = path.join(sHome, '.agent-browser', 'config.json');
  fs.writeFileSync(sCfg, JSON.stringify({ args: OWNER_ARGS, headed: true }, null, 2));
  const sSha = sha(sCfg);
  let dsp = D.displayVerdict({});
  const bs = BS.install({ env: { PATH: PATH_ENV, HOME: sHome, FAKE_AB_STATE: AB_STATE, XDG_RUNTIME_DIR: XDG }, homeDir: sHome, displayProbe: async () => dsp });
  const pid = 'bp-0000d5e1', ns = 'vs-' + pid;
  const before = launches().length, r0 = restarts().length;
  let r = await BS.runBrowserServeOp(bs, 'start', { profileId: pid, idleMs: 0, headed: true });
  const Ls = launches().slice(before).filter((l) => l.ns === ns);
  const plan = BS.planFileOf(bs, ns);
  ok(gateOf(r.ok) && gateOf(r.display) && gateOf(r.display.fallback) && r.display.fallback.why === 'no-display' && Ls.length === 1 && Ls[0].headed === false && !/ozone/.test(Ls[0].args) && Ls[0].config === plan, 'browser-serve `start` (the hub asks headed): THAT machine\'s probe says no display ⇒ launched headless under ITS planned copy (~/.vibespace/browser-serve/<ns>.json), the fact answered', { r, Ls });
  ok(restarts().length === r0 && sha(sCfg) === sSha, '…its own cdp-url asked under the launch\'s view (no restart); the machine\'s user file untouched', restarts().slice(r0));
  const c1 = await BS.runBrowserServeOp(bs, 'cdp-url', { profileId: pid });
  ok(gateOf(c1.ok) && restarts().length === r0, 'r15261: a later `cdp-url` op starts NOTHING again (the hub asks it at a start of its own): it names the planned file (its existence IS the view — the user file would read another headed and another pin) and the idle time the running driver was started with', restarts().slice(r0));
  {
    // RED: the op of the release (no idle time named), a copy, over the same running driver
    const MS = mutantCopies('browser-display-serve', REPO), sSrc = fs.readFileSync(path.join(REPO, 'src/browser-serve.js'), 'utf8');
    const Was = MS.load('src/browser-serve.js', editAnchor(sSrc, "extraEnv: { ...(viewEnvOf(bs, ns) || {}), ...idle } });", 'extraEnv: viewEnvOf(bs, ns) });', 'src/browser-serve.js'), 'op-of-the-release');
    const bsWas = Was.install({ env: { PATH: PATH_ENV, HOME: sHome, FAKE_AB_STATE: AB_STATE, XDG_RUNTIME_DIR: XDG }, homeDir: sHome, displayProbe: async () => dsp });
    const c2 = await Was.runBrowserServeOp(bsWas, 'cdp-url', { profileId: pid });
    const rv = restarts().slice(r0).map((x) => JSON.parse(x.to));
    ok(gateOf(c2.ok) && rv.length === 1 && rv[0].idle === null && rv[0].headed === false && !/ozone/.test(rv[0].args), 'r15261 RED (the op of the release, a copy): the same ask answers well AND starts the driver again — only its idle time differed (none), the planned file named all the same: headless, no pin', restarts().slice(r0));
    for (const x of copiesCensus(MS.files, MS.dir, REPO, { minCopies: 1, label: 'browser-serve: ' })) ok(verdictOf(x.pass), x.name, x.detail);
  }
  await BS.runBrowserServeOp(bs, 'stop', { profileId: pid });
  dsp = D.displayVerdict({ env: { XDG_RUNTIME_DIR: XDG }, entries: [{ path: path.join(XDG, 'wayland-0'), type: 'socket', alive: true }] });
  const b2 = launches().length;
  await listenAt(path.join(XDG, 'wayland-0'));
  r = await BS.runBrowserServeOp(bs, 'start', { profileId: pid, idleMs: 0, headed: true });
  const L2 = launches().slice(b2).filter((l) => l.ns === ns);
  ok(gateOf(r.ok) && !r.display.fallback && L2.length === 1 && L2[0].headed === true && gateOf(/--ozone-platform=wayland/.test(L2[0].args)) && L2[0].config === null && !fs.existsSync(plan), 'its desktop is back ⇒ the next start is headed under the CLI\'s own config search (the planned copy removed)', { r: r.display, L2 });
  await BS.runBrowserServeOp(bs, 'stop', { profileId: pid });
  for (const s0 of servers.splice(0)) { await new Promise((res) => s0.close(() => res())); }
  try { fs.unlinkSync(path.join(XDG, 'wayland-0')); } catch { /* gone */ }
}

// ─ CONTROLS: patched keeper copies (scripts/mutant-copy.mjs), the SAME fake, the SAME routes
{
  const MK = mutantCopies('browser-display-keeper', REPO);
  const src = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
  const factLine = '        rec.display = await displays.factFor({ baseFile: env0[VERBS.CONFIG_KEY] || ephemeralConfigFor(env0), prev: prev && prev.display, mode: noDisplayMode(), preference: headedSetting() });';
  const envLine = '        const r = await rt.launch(null, { idleMs: launchIdle, headed: null, extraEnv: { ...env0, ...rec.display.env } });';
  const plannedLine = '    const planned = (file) => (rec && rec.display && file ? displays.fileFor(file, rec.display) : file);';
  ok(gateOf(src.includes(factLine)) && gateOf(src.includes(envLine)) && verdictOf(src.includes(plannedLine)), 'CONTROL setup: the launch\'s fact line and /resolve\'s planned-file line are found in the keeper');
  // (i) THE PRE-FIX LAUNCH: no fact ⇒ the preference decides ⇒ the incident, reproduced
  const pre = MK.load('src/server/browser-keeper.js', editAnchor(editAnchor(src, factLine, '        rec.display = null;', "src/server/browser-keeper.js"), envLine, '        const r = await rt.launch(null, { idleMs: launchIdle, headed: null, extraEnv: env0 });', "src/server/browser-keeper.js"), 'no-fact');
  const kPre = mkKeeper(pre);
  Rt.setup({ keeper: kPre, activeSessions: sessions, browserEnv: () => null, adoptRoots: { homeDir: fakeHome, dataDir: DATA }, tasksForSession: () => [] });
  const s1 = mkSession('sess-c1', KEY_C1, 'c', pairsN(KEY_C1), 'N');
  let c = await cli(['snapshot'], cliEnvFor(s1));
  const p1 = ephOf(kPre, KEY_C1);
  const Lc = launches().filter((l) => l.sess === 'vs-' + KEY_C1);
  ok(c.status !== 0 && gateOf(/launch_failed/.test(c.stderr)) && gateOf(p1) && kPre.browserOf(p1.id).state === 'failed' && Lc.length === 2 && Lc.every((l) => l.headed === true) && verdictOf(Lc.every((l) => /--ozone-platform=wayland/.test(l.args))), 'CONTROL (the pre-fix launch): the headed + Wayland-pinned launch is attempted, twice (a browser that ends as it starts is started once more, row B-a756), and the verb answers launch_failed — the incident, reproduced', { stderr: c.stderr, Lc });
  // (ii) /resolve naming the BASE file: the launch is headless, the agent's own verb then differs from it ⇒ a restart
  // into the same failure (why the planned file must reach every call)
  const pre2 = MK.load('src/server/browser-keeper.js', editAnchor(src, plannedLine, '    const planned = (file) => file;', "src/server/browser-keeper.js"), 'base-to-agent');
  const kPre2 = mkKeeper(pre2);
  Rt.setup({ keeper: kPre2, activeSessions: sessions, browserEnv: () => null, adoptRoots: { homeDir: fakeHome, dataDir: DATA }, tasksForSession: () => [] });
  const s2 = mkSession('sess-c2', KEY_C2, 'e', pairsN(KEY_C2), 'N');
  const r0 = restarts().length;
  c = await cli(['snapshot'], cliEnvFor(s2));
  const rs = restarts().slice(r0);
  ok(c.status !== 0 && rs.length >= 1 && rs.every((x) => x.sess === 'vs-' + KEY_C2) /* once more on a fresh start where the hub saw the driver empty, row B-a756 */ && verdictOf(/Failed to connect to Wayland display/.test(c.stdout + c.stderr)), 'CONTROL (the agent handed the base file): its verb RESTARTS the headless daemon into a headed Wayland launch and fails', { rs, status: c.status, stderr: c.stderr, stdout: c.stdout });
  // r13535 (4) THE EPHEMERAL ROAD BY BEHAVIOUR: an ephemeral on a folder its pairs name (rung C) gets NO sign-in switch and stamps nothing —
  // that folder is started later by doors that carry no record of the fact (its own spawn file, a resume, an adoption); RED a mutant of
  // the product's line (the folder's test cut: the switch would ride on a folder)
  const pairsC = (key, dir) => [...B.browserEnvFor({ browserKey: key, variant: B.VARIANTS.C, profileDir: dir, idleMs: 600000 }), `AGENT_BROWSER_SOCKET_DIR=${SOCK}`];
  const keptRun = async (kk, key, tag, n) => {
    const dir = path.join(DATA, `kept-folder-${tag}`); fs.mkdirSync(dir, { recursive: true });
    Rt.setup({ keeper: kk, activeSessions: sessions, browserEnv: () => null, adoptRoots: { homeDir: fakeHome, dataDir: DATA }, tasksForSession: () => [] });
    const sK = mkSession(`sess-${tag}`, key, n, pairsC(key, dir), 'C');
    const b0 = launches().length, c0 = cmds().length, j0 = journal.length;
    const cK = await cli(['snapshot'], cliEnvFor(sK));
    const pK = ephOf(kk, key), LK = launches().filter((l) => l.sess === 'vs-' + key);
    // what the scene did, said compactly when the leg is red: the key's records, the fake's launches and verbs, the keeper's warnings
    const mask = (x, n) => String(x || '').replace(/\b\d{1,3}(?:\.\d{1,3}){3}(?::\d+)?/g, '<address>').slice(0, n);
    const mine = kk._reg().profiles.filter((p) => p && p.owner && p.owner.id === key).map((p) => `${B.isEphemeralProfile(p) ? 'eph' : 'named'} ${p.dir ? path.basename(p.dir) : 'no-dir'}`);
    const seen = { launches: launches().slice(b0).map((l) => `${l.sess} ${l.by}`), cmds: cmds().slice(c0).map((x) => `${x.verb} ${x.sess}${x.cdp ? ' cdp' : ''}`), warned: journal.slice(j0, j0 + 4).map((m) => mask(m, 140)) };
    return { status: cK.status, dir: (pK && pK.dir) || null, args: LK.length ? String(LK.at(-1).args || '').slice(0, 160) : null, signinOff: !!(pK && (kk._reg().browsers[pK.id] || {}).signinOff), stamp: pK ? pK.signinOffSince : undefined, mine, seen, want: path.basename(dir), said: mask(String(cK.stderr || '').split('\n').filter((l) => !/^note: /.test(l)).join(' | '), 240) };
  };
  const KEY_K1 = 'bk-0000d0e1', KEY_K2 = 'bk-0000d0e2';
  const kept1 = await keptRun(mkKeeper(K), KEY_K1, 'kept1', 'u');   // a keeper of its own, built as its red's below; a token letter of its own (the suite's 'k' is sess-h2's — that token's CLI drove sess-h2's browser)
  ok(kept1.args !== null && kept1.dir !== null && path.basename(kept1.dir) === kept1.want && !kept1.args.includes('--allow-browser-signin') && kept1.signinOff === false && kept1.stamp === undefined,
    'r13535 (4): an ephemeral on a folder its pairs name (rung C) starts WITHOUT the sign-in switch and stamps nothing (the folder is started later by doors that carry no record of the fact)', kept1);
  const mutKept = MK.load('src/server/browser-keeper.js', editAnchor(src, "const g = !engineLaunch && !p.dir ? AT.signinGuard({ folder: 'absent' }) : null;", "const g = !engineLaunch ? AT.signinGuard({ folder: 'absent' }) : null;", 'src/server/browser-keeper.js'), 'signin-ephemeral-folder');
  const kept2 = await keptRun(mkKeeper(mutKept), KEY_K2, 'kept2', 'm');
  ok(kept2.args !== null && kept2.args.includes('--allow-browser-signin=false'), 'r13535 (4) RED — the folder\'s test cut (a mutant of the product): the switch rides on a kept folder — the leg above is red on it', kept2);
  for (const r of copiesCensus(MK.files, MK.dir, REPO, { label: 'keeper controls: ' })) ok(verdictOf(r.pass), r.name, r.detail);
  Rt.setup({ keeper: k, activeSessions: sessions, browserEnv: () => null, adoptRoots: { homeDir: fakeHome, dataDir: DATA }, tasksForSession: () => [] });
}
BORN.sceneEnd('③ the keeper, the routes and the CLI');

// ═══ ④ the owner's surfaces: the words + the wiring ═════════════════════
console.log('— ④ the words every surface says it with, and where they are drawn');
{
  const W = await import('../src/lib/browser-display-words.js');
  const noD = D.displayFact({ display: D.displayVerdict({}), wanted: { headed: true, args: OWNER_ARGS } });
  const x11Only = D.displayVerdict({ env: { DISPLAY: ':0' }, entries: [{ path: '/tmp/.X11-unix/X0', type: 'socket', alive: true }] });
  const sub = D.displayFact({ display: x11Only, wanted: { headed: true, args: OWNER_ARGS } });
  const wl = D.displayVerdict({ env: { XDG_RUNTIME_DIR: '/r' }, entries: [{ path: '/r/wayland-0', type: 'socket', alive: true }] });
  const back = D.displayFact({ display: wl, wanted: { headed: true, args: OWNER_ARGS }, prev: noD });
  ok(W.displayFactText(noD) === 'This machine has no desktop session — the browser runs headless (the live view can still take over)', 'the headless sentence (the row, the dialog, the live view)', W.displayFactText(noD));
  const noDX = { ...D.displayVerdict({}), xvfb: true };
  const hid = D.displayFact({ display: noDX, wanted: { headed: true, args: OWNER_ARGS } });
  ok(W.displayFactText(hid) === 'This machine has no desktop session — the browser runs in a hidden window (the live view can still take over)', 'the hidden-window sentence names the rung', W.displayFactText(hid));
  ok(gateOf(/runs in a hidden window .* · Xvfb: installed$/.test(W.machineDisplayText({ display: noDX, mode: 'auto' }))) && gateOf(/runs headless .* · Xvfb: installed$/.test(W.machineDisplayText({ display: noDX, mode: 'headless' }))) && verdictOf(/runs headless .* · Xvfb: not installed$/.test(W.machineDisplayText({ display: { ...D.displayVerdict({}), xvfb: false }, mode: 'auto' }))), 'Settings\' line: the rung the setting and Xvfb pick + "Xvfb: installed / not installed"');
  ok(W.displayFactText(sub) === 'The browser settings ask for Wayland, which this machine does not have right now — it runs on X11 instead', 'the substituted sentence names both displays', W.displayFactText(sub));
  ok(W.displayFactText(back) === 'The desktop session is back — the browser runs in a window again' && W.displayFactText(D.displayFact({ display: wl, wanted: { headed: true } })) === '' && W.displayFactText(null) === '', 'the window-is-back sentence; a plain launch / no fact says nothing');
  ok(W.displayFactOf({ browsers: { 'bp-1': { display: noD } } }, 'bp-1') === noD && W.displayFactOf({ browsers: {} }, 'bp-1') === null && W.displayFactOf(null, 'bp-1') === null, 'displayFactOf reads the digest\'s record');
  // B-346d (the coordinator's r1228): a browser that runs OUT OF SIGHT is a quiet MARK on the bar (a word, its tip the full sentence)
  // — a state, never a door — and its line is said once a browser run; every other fact has no mark (its line stays)
  {
    const mh = W.displayMarkOf(hid), mn = W.displayMarkOf(noD);
    ok(!!mh && mh.word === 'Hidden window' && mh.tip === W.displayFactText(hid) && !!mn && mn.word === 'No window' && mn.tip === W.displayFactText(noD),
      'B-346d r1228: the out-of-sight facts are a MARK — «Hidden window» / «No window», each with its full sentence as the tip', { mh, mn });
    ok(W.displayMarkOf(sub) === null && W.displayMarkOf(back) === null && W.displayMarkOf(null) === null, 'B-346d r1228 CONTROL: a substituted kind, a window that is back, no fact — no mark (their lines stay as they were)');
    const LW = fs.readFileSync(path.join(REPO, 'src/lib/browser-live-window.js'), 'utf8');
    const n = (x) => LW.split(x).length - 1;
    const PINS = [
      ["the mark is a SPAN (a state)", "const hiddenMark = document.createElement('span'); hiddenMark.className = 'browser-live-hidden-mark';"],
      ['…on the bar, folding first with the backend', 'kbd: kbdChip, kbdBtn, hidden: hiddenMark, echo: echoEl,'], ['…its priority', 'backend: 4, backendLabel: 4, hidden: 4,'],
      ['…folded: an info row (no act)', "else if (key === 'hidden') rows.push({ caption: hiddenMark.textContent, title: hiddenMark.title });"],
      ['the line said ONCE a browser run (keyed by the record\'s start) by the PURE rule (r1505), then the mark alone', "const said = runLineVerdict(saidRuns.get(run), Date.now());"],
      ['…its first showing kept, ONE re-render when the line ends', "if (said.first) { saidRuns.set(run, said.at); setTimeout(() => { if (!st.closed) renderDisplay(); }, said.leftMs + 50); }"], ['…the line dropped past it', "if (!said.say) line = '';"],
      ['…the run key', 'const run = `${pid}:${(rec && rec.startedAt) || \'\'}`;'], ['…the mark drawn while the fact holds', "hiddenMark.style.display = mark ? '' : 'none';"],
    ];
    const miss = PINS.filter(([, x]) => n(x) !== 1).map(([w, x]) => ({ w, n: n(x) }));
    ok(miss.length === 0 && !/hiddenMark\.(onclick|addEventListener)/.test(LW), `B-346d r1228: the live view's wiring of the mark, each line ONCE (${PINS.length} pins), and no act on it (a state, never a door)`, miss);
    // r1505 (two readers): «SAID ONCE A RUN» IS A PURE RULE — runLineVerdict(firstAt, now): the first showing says it for 20 s, then
    // not; a run shown again later is not a first showing; a first showing dated after now (the clock went back) says it, never
    // longer than 20 s. CONTROL: a copy that says the line for ever (its `say` always true) — the table is RED
    const runTable = (V) => { const a = V(undefined, 1000), b = V(1000, 20999), c = V(1000, 21000), d = V(5000, 1000), e = V(null, 7);
      return [['first showing', a.first && a.at === 1000 && a.say && a.leftMs === 20000], ['said at +19 999 ms', !b.first && b.say && b.leftMs === 1], ['not said at +20 s', !c.first && !c.say && c.leftMs === 0],
        ['a first showing after now says it, ≤ 20 s', d.say && d.leftMs === 20000], ['null is a first showing too', e.first && e.at === 7 && e.say]].filter(([, good]) => !good).map(([name]) => name); };
    const runBad = runTable(W.runLineVerdict);
    ok(runBad.length === 0, 'B-346d r1505: «said once a run» is PURE (runLineVerdict) — 20 s from the first showing, then the mark alone; a clock gone back never says it longer', runBad);
    const MR = mutantCopies('browser-display-runline', REPO), wsrcR = fs.readFileSync(path.join(REPO, 'src/lib/browser-display-words.js'), 'utf8');
    const WF = await import(pathToFileURL(MR.write('src/lib/browser-display-words.js', anchored(wsrcR, '  return { first, at, say: left > 0, leftMs: Math.max(0, left) };', '  return { first, at, say: true, leftMs: Math.max(0, left) };', 'r1505 control: said for ever'), 'said-for-ever')).href);
    const runRed = runTable(WF.runLineVerdict);
    ok(runRed.length === 1 && runRed[0] === 'not said at +20 s', `CONTROL (r1505): a line said for ever — the table is RED by name: «${runRed[0]}»`, runRed);
    for (const r of copiesCensus(MR.files, MR.dir, REPO, { label: 'B-346d r1505 control: ' })) ok(verdictOf(r.pass), r.name, r.detail);
    const zh = fs.readFileSync(path.join(REPO, 'src/lib/i18n-zh.js'), 'utf8'), ja = fs.readFileSync(path.join(REPO, 'src/lib/i18n-ja.js'), 'utf8');
    ok(verdictOf(['Hidden window', 'No window'].every((k) => zh.includes('  ' + JSON.stringify(k) + ': ') && ja.includes('  ' + JSON.stringify(k) + ': '))), 'B-346d r1228: the mark\'s words have zh and ja rows');
  }
  ok(gateOf(/Wayland desktop session \(wayland-0\)/.test(W.machineDisplayText({ display: wl }))) && gateOf(/X11 display \(:0\)/.test(W.machineDisplayText({ display: x11Only }))) && gateOf(/no desktop session now .* runs headless/.test(W.machineDisplayText({ display: D.displayVerdict({}) }))) && verdictOf(/Could not check this machine's display: boom/.test(W.machineDisplayText({ error: 'boom' }))), 'Settings\' line: Wayland / X11 / none / an error said by name');
  // B-d635 (lane browser-reliability, userW's inc-murizo36-ecri): VibeSpace's own VNC desktop (Desktop apps' Xtigervnc, :7)
  // is a desktop the user sees — beside it no surface says "no desktop session"; the words say the browser is NOT on it
  { const vncE = [{ path: '/tmp/.X11-unix/X7', type: 'socket', alive: true }];
    const vncCase = (DD) => {
      const vd = DD.displayVerdict({ entries: vncE, vncDisplay: ':7', xvfb: true });
      const vh = DD.displayFact({ display: vd, wanted: { headed: true, args: OWNER_ARGS } }), vl = DD.displayFact({ display: { ...vd, xvfb: false }, wanted: { headed: true, args: OWNER_ARGS } });
      return { vd, vh, words: [W.displayFactText(vh), W.displayFactText(vl), W.machineDisplayText({ display: vd, mode: 'auto' }), DD.agentNote(vh), DD.agentNote(vl)] };
    };
    const { vd, vh, words } = vncCase(D);
    const vdead = D.displayVerdict({ entries: [{ path: '/tmp/.X11-unix/X7', type: 'socket', alive: false }], vncDisplay: ':7', xvfb: true });
    const vsame = D.displayVerdict({ env: { DISPLAY: ':7' }, entries: vncE, vncDisplay: ':7' });
    ok(vd.kind === 'none' && gateOf(eq(vd.vnc, { name: ':7', socket: '/tmp/.X11-unix/X7' })) && vdead.vnc === null && vsame.kind === 'x11' && vsame.vnc === null && D.factCode(vh) === 'hidden-window' && gateOf(eq(vh.vnc, vd.vnc)) && gateOf(D.displayCandidates({ vncDisplay: ':7' }).includes('/tmp/.X11-unix/X7')) && gateOf(words.every((w) => !/no desktop session/i.test(w) && /VNC desktop \(:7\)/.test(w))) && gateOf(/hidden window/.test(words[0])) && gateOf(/headless/.test(words[1])) && gateOf(/\[browser_hidden_window\]$/.test(words[3])) && verdictOf(/\[browser_headless\]$/.test(words[4])), 'B-d635: VibeSpace\'s own VNC desktop (:7, a live socket) is in the fact — beside it the row, the Settings line and the agent\'s note say the browser is NOT on that desktop, never "no desktop session" (a dead socket, or the VNC display being the one DISPLAY names, adds nothing)', words);
    const dsrc = fs.readFileSync(path.join(REPO, 'src/browser-display.js'), 'utf8');
    const VL = "  const vnc = vx && !vx.tcp && !(x11 && x11.name === vx.name) && (live(vx.path) || live(vx.abstract)) ? { name: vx.name, socket: live(vx.path) ? vx.path : vx.abstract } : null;";
    ok(verdictOf(dsrc.includes(VL)), 'B-d635 control setup: the VNC-desktop line is found');
    const MV = mutantCopies('browser-display-vnc', REPO);
    const cv = vncCase(MV.load('src/browser-display.js', editAnchor(dsrc, VL, '  const vnc = null;', "src/browser-display.js"), 'no-vnc'));
    ok(gateOf(cv.words.slice(0, 3).every((w) => /no desktop session/i.test(w))) && verdictOf(/no desktop session/.test(cv.words[3])), 'B-d635 CONTROL: a probe that cannot see the VNC desktop (the base) says "This machine has no desktop session" on every surface — the row above can go red', cv.words);
    for (const r of copiesCensus(MV.files, MV.dir, REPO, { label: 'B-d635 control: ' })) ok(verdictOf(r.pass), r.name, r.detail);
    // hermetic: only the SERVER names its VNC display (the wiring) — a probe / a keeper built without it never reads the
    // machine's :7 (a test keeper on a box whose desktop singleton runs must see what the test planted, nothing else)
    const fsrc = fs.readFileSync(path.join(REPO, 'src/browser-facts.js'), 'utf8'), csrc = fs.readFileSync(path.join(REPO, 'src/server/browser-display-config.js'), 'utf8'), ksrc0 = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8'), wsrc0 = fs.readFileSync(path.join(REPO, 'src/server/mounts-plugins-wiring.js'), 'utf8');
    ok(gateOf(/netImpl = require\('net'\), vncDisplay = null \} = \{\}\) \{/.test(fsrc)) && gateOf(/probeDisplay\(\{ env: env\(\) \|\| \{\}, vncDisplay \}\)/.test(csrc)) && gateOf(/env: \(\) => rtEnv, now, vncDisplay \}\);/.test(ksrc0)) && verdictOf(/vncDisplay: process\.env\.VIBESPACE_VNC_DISPLAY \|\| ':7',/.test(wsrc0)), 'B-d635: the VNC display is named by the SERVER wiring only (src/vnc.js\'s default) — the probe\'s default is none, so a test keeper is hermetic');
  }
  const wsrc = fs.readFileSync(path.join(REPO, 'src/lib/browser-display-words.js'), 'utf8');
  const keys = [...wsrc.matchAll(/\bt\((['"])((?:(?!\1).)+)\1/g)].map((m) => m[2].replace(/\\'/g, "'"));
  const zh = fs.readFileSync(path.join(REPO, 'src/lib/i18n-zh.js'), 'utf8'), ja = fs.readFileSync(path.join(REPO, 'src/lib/i18n-ja.js'), 'utf8');
  const missing = keys.filter((k) => !zh.includes(JSON.stringify(k) + ':') || !ja.includes(JSON.stringify(k) + ':'));
  ok(keys.length >= 7 && !missing.length, `every sentence has a zh AND a ja entry (${keys.length} keys)`, missing);
  ok(verdictOf(zh.includes(`"This machine has no desktop session — the browser runs headless (the live view can still take over)": "${zhSays('This machine has no desktop session — the browser runs headless (the live view can still take over)')}"`)), 'zh says the brief\'s words exactly');
  const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
  const tv = read('src/lib/browser-trace-view.js'), sv = read('src/server/browser-trace.js'), sw = read('src/lib/browser-switcher.js'), lv = read('src/lib/browser-live-window.js'), ss = read('src/lib/settings-schema.js'), su = read('src/lib/settings-ui.js'), css = read('public/style.css');
  ok(gateOf(/r\.display = keeper && typeof keeper\.browserOf === 'function'/.test(sv)) && gateOf(/display: displayFactText,/.test(tv)) && gateOf(/\{ key: 'display', k: t\('Display'\), v: disp \}/.test(read('src/lib/browser-panel-model.js'))) /* design 015: the row's fold */ && verdictOf(/displayLine\(st, e\.display\);/.test(tv)), 'WIRING: the Agent browser panel\'s profile rows (the housekeeping row carries the record\'s fact) and ephemeral rows draw it');
  ok(gateOf(/key: 'display', kind: 'display', text: dt/.test(sw)) && verdictOf(/displayFactText\(displayFactOf\(app\._browserProfiles, profileId\)\)/.test(sw)), 'WIRING: the switch dialog says it under the now line');
  // the .197 integration: the merged line (browse-yourself's address / share / end lines, browser-stuck's dialog bar) keeps the note right after the blocked bar
  ok(gateOf(/root\.append\(strip, tabRow, watchLine, bar, addrRow, shareLine, endLine, blockedBar, displayNote, frameFillBar, resetNote, confirms, dialogBar, loopBar, body\)/.test(lv)) && gateOf(/const renderBackend = \(\) => \{\n    renderDisplay\(\);/.test(lv)) && verdictOf(/st\.rows = computeRows\(\);\n    renderBackend\(\);/.test(lv)), 'WIRING: the live view\'s note under the bar (lane site-reset\'s reset line beside it, its loop banner after the dialog card), re-drawn with the digest and the strip');
  ok(gateOf(/'browser\.noDisplayMode': \{\s*type: 'enum', default: 'auto', options: \[\s*\{ value: 'auto'[\s\S]{0,120}\{ value: 'headless'/.test(ss)) && verdictOf(/noDisplayMode: noDisplayMode\(\)/.test(fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8'))), 'WIRING: the setting browser.noDisplayMode (auto default | headless) — the keeper reads it at every launch and hands it to a paired machine');
  ok(gateOf(/'browser\.headed': \{[\s\S]{0,1600}fact: 'browser-display',/.test(ss)) && gateOf(/if \(schema\.fact === 'browser-display'\) this\._renderDisplayFact\(info\);/.test(su)) && verdictOf(/fetchJson\('\/api\/browser\/display'\)/.test(su)), 'WIRING: Settings → Agent browser: the read-only line under "Show the agent browser window"');
  ok(verdictOf(['.settings-row-fact', '.browser-live-display-note', '.brsw-display', '.bprof-display'].every((c) => css.includes(c + ' {'))), 'each line has its own rule (theme tokens only)');
  const cliSrc = read('data/bin/vibespace-browser');
  ok((cliSrc.match(/if \(r\.displayNote\) console\.error\(`note: \$\{r\.displayNote\}`\)/g) || []).length === 2, 'WIRING: the CLI prints the note on a page verb and on `use`');
}

// ═══ B-346d law 1 (the coordinator's r803): a stopped browser's view says WHY it stopped ═══
console.log('— B-346d law 1: the live view of a stopped browser says why, from the keeper\'s record');
{
  const W = await import('../src/lib/browser-display-words.js');
  const tail = 'the agent\'s next browser command starts it again, and this view reconnects then';
  const idle = W.stoppedText({ by: 'idle', idleMs: 900000, early: null });
  const early = W.stoppedText({ by: 'idle', idleMs: 900000, early: { withinMs: 69000, idleMs: 900000 } });
  const earlyNoIdle = W.stoppedText({ by: 'idle', idleMs: null, early: { withinMs: 1400 } });
  const idleNoMs = W.stoppedText({ by: 'idle', idleMs: null, early: null });
  const user = W.stoppedText({ by: 'user', idleMs: 900000, early: null }), none = W.stoppedText(null);
  ok(idle === `Stopped on its own after 15 min with no command (its idle timeout) — ${tail}` && idleNoMs === `Stopped on its own (its idle timeout) — ${tail}`,
    'its own idle timeout: «Stopped on its own after 15 min with no command (its idle timeout)» (the record\'s launched idle), and without a known idle the same without the minutes', { idle, idleNoMs });
  ok(early === `Ended on its own — found gone within 69 s of a command it served, before its 15 min idle timeout; why is not known here. ${tail}` && verdictOf(earlyNoIdle.startsWith('Ended on its own — found gone within 1 s of a command it served; why is not known here.')),
    'ended EARLY (law 2\'s bound): «found gone within 69 s of a command it served, before its 15 min idle timeout; why is not known here» — a bound, never when it ended', { early, earlyNoIdle });
  ok(user === `Stopped — ${tail}` && none === `Stopped — ${tail}`, 'CONTROL: a stop by an act (the user, a release) or no record keeps the plain sentence — never a guessed cause', { user, none });
  // the wiring: the keeper's refusal carries the record's facts, the bridge forwards them, the view says them
  const KS = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8'), BS = fs.readFileSync(path.join(REPO, 'src/server/browser-stream.js'), 'utf8'), LW = fs.readFileSync(path.join(REPO, 'src/lib/browser-live-window.js'), 'utf8');
  const pins = [[KS, "code: 'browser_stopped', state: e.state, ...(e.state === 'stopped' ? { ended: endedFactsOf(reg.browsers[e.profileId]) } : {}),"], [KS, 'return { by: rec.stoppedBy ? String(rec.stoppedBy).slice(0, 40) : null, idleMs: idle, early, at: Number(rec.endedAt) || null };'], [BS, "...(r.ended && typeof r.ended === 'object' ? { ended: r.ended } : {}) });"], [LW, 'setStatus(stoppedText(m.ended), { reconnect: true });']];
  const n = (txt, x) => txt.split(x).length - 1;
  ok(verdictOf(pins.every(([txt, x]) => n(txt, x) === 1)), 'WIRING, each line ONCE: the keeper\'s browser_stopped carries `ended` (endedFactsOf over the record: stoppedBy, the launched idle, endedEarly), the bridge forwards it, the stopped view says stoppedText(m.ended)', pins.filter(([txt, x]) => n(txt, x) !== 1).map(([, x]) => x));
  const zh = fs.readFileSync(path.join(REPO, 'src/lib/i18n-zh.js'), 'utf8'), ja = fs.readFileSync(path.join(REPO, 'src/lib/i18n-ja.js'), 'utf8');
  const keys = ["the agent's next browser command starts it again, and this view reconnects then", 'Stopped — {tail}', 'Ended on its own — found gone within {sec} s of a command it served, before its {min} min idle timeout; why is not known here. {tail}', 'Ended on its own — found gone within {sec} s of a command it served; why is not known here. {tail}', 'Stopped on its own after {min} min with no command (its idle timeout) — {tail}', 'Stopped on its own (its idle timeout) — {tail}'];
  const miss = keys.filter((k) => !zh.includes(JSON.stringify(k) + ':') || !ja.includes(JSON.stringify(k) + ':'));
  ok(miss.length === 0, `every key stoppedText asks for (${keys.length}) has a zh and a ja row`, miss);
}

// ═══ B-bcf8 (主开发 r4256): A STILL PICTURE OF THE LIVE VIEW IS TOLD TO THE PERSON — the words (PURE), the live view's wiring, and the
//     REAL keeper's digest field `paint` (codes and target ids only; pushed when it moves, never on a tick that changed nothing) ═══
console.log('— B-bcf8 (r4256): a still picture of the live view is told to the person — the words, the wiring, the keeper\'s digest field');
{
  const J = (x) => JSON.stringify(x);
  const W = await import('../src/lib/browser-display-words.js');
  const TA = '0081' + 'C'.repeat(28), TB = '0082' + 'C'.repeat(28), TC = '0083' + 'C'.repeat(28);
  const EN = {
    'thaw-unread': 'This page is not drawing: it did not answer when it was woken. VibeSpace keeps asking while you watch.',
    'show-owed': 'This page has not come back to the front yet. VibeSpace tries again shortly.',
    'show-left': 'VibeSpace could not bring this page back to the front. Take over, then click its tab above to bring it forward.',   // r4297: a person who only watches (the default): the two steps that exist
  };
  const CLICK_B = 'VibeSpace could not bring this page back to the front. Click its tab above to bring it forward.', BARE_B = 'VibeSpace could not bring this page back to the front.';
  const recOf = (paint) => ({ profileId: 'bp-1', state: 'ready', ...(paint === undefined ? {} : { paint }) });
  const wordsBad = [];
  for (const [code, line] of Object.entries(EN)) {
    if (typeof W.paintLineOf !== 'function') { wordsBad.push('no paintLineOf in src/lib/browser-display-words.js'); break; }
    const WAT = { chipDrawn: true, canTake: true };   // r4334: a watcher whose view draws the chip in the row above and Take over on the bar
    if (W.paintLineOf(recOf({ [TA]: code }), TA, WAT) !== line) wordsBad.push(code + ': the shown tab not said in its words');
    if (W.paintLineOf(recOf({ [TA]: code }), TA.toLowerCase(), WAT) !== line) wordsBad.push(code + ': a lower-case id of the shown tab not said');
    if (W.paintLineOf(recOf({ [TB]: code }), TA, WAT) !== '') wordsBad.push(code + ': ANOTHER tab\'s code said');
  }
  if (typeof W.paintLineOf === 'function') {
    for (const [name, r, id] of [['the record as it is today (no paint)', recOf(undefined), TA], ['paint null', recOf(null), TA], ['front_unread (that browser draws)', recOf({ [TA]: 'front-unread' }), TA],
      ['a code it does not know', recOf({ [TA]: 'gone' }), TA], ['no shown tab', recOf({ [TA]: 'show-left' }), null], ['no record', null, TA], ['a prototype key', recOf({}), '__proto__']]) if (W.paintLineOf(r, id) !== '') wordsBad.push(name + ': said');
  }
  if (typeof W.paintLineOf === 'function') {
    const SL = (o) => W.paintLineOf(recOf({ [TA]: 'show-left' }), TA, o);
    if (SL({ canFront: true, driving: true, chipDrawn: true }) !== CLICK_B) wordsBad.push('show-left: the chip drawn and it CAN bring the tab forward (the person drives) — not «Click its tab above»');
    if (SL({ canFront: false, driving: true, chipDrawn: true, canTake: true }) !== BARE_B) wordsBad.push('show-left: the person drives and the chip cannot (mediated) — a door named anyway');
    if (SL({ canFront: false, driving: false, chipDrawn: true, canTake: true }) !== EN['show-left']) wordsBad.push('show-left: the person only watches — not «Take over, then click its tab above»');
    // r4334: a door the view does NOT draw is never named — the chip not drawn in the row above (the row hidden, the chip folded), or
    // no Take over on the bar for a watcher (or a chip a driver could not use either) ⇒ the fact alone
    if (SL({ canFront: true, driving: true, chipDrawn: false }) !== BARE_B) wordsBad.push('show-left: «Click its tab above» with no chip drawn above');
    if (SL({ canFront: false, driving: false, chipDrawn: false, canTake: true }) !== BARE_B) wordsBad.push('show-left: «Take over, then click its tab above» with no chip drawn above');
    if (SL({ canFront: false, driving: false, chipDrawn: true, canTake: false }) !== BARE_B) wordsBad.push('show-left: «Take over…» with no Take over to press (or a chip a driver could not use)');
    if (SL({}) !== BARE_B) wordsBad.push('show-left: a caller that says nothing of the drawing — a door named anyway');
    for (const code of ['thaw-unread', 'show-owed']) for (const o of [{ canFront: true, chipDrawn: true }, { driving: true }, {}]) if (W.paintLineOf(recOf({ [TA]: code }), TA, o) !== EN[code]) wordsBad.push(code + ': its words moved with the chip\'s verdict');
  }
  ok(wordsBad.length === 0, 'B-bcf8 (r4256) (1)/(3): each of the three codes gives its line for the tab the view SHOWS — never another tab\'s, never front_unread (that browser draws), never a record without `paint` (today\'s says nothing)', wordsBad);
  {
    const MW = mutantCopies('browser-display-words-door', REPO), wsrcW = fs.readFileSync(path.join(REPO, 'src/lib/browser-display-words.js'), 'utf8');
    const GATE = "if (c === 'show-left') return chipDrawn && canFront ? t(";
    if (!wsrcW.includes(GATE)) ok(false, 'the anchor of the r4334 control «the door named as the view draws it» is not in the source (src/lib/browser-display-words.js)');
    else {
      const cut = anchored(anchored(wsrcW, GATE, "if (c === 'show-left') return canFront ? t(", 'r4334 control: the line as it stood (no drawing asked)'), ": chipDrawn && canTake && !driving ? t(", ": !driving ? t(", 'r4334 control: …its watcher form too');   // stale-pins: kept — the line as it stood at ceaff7077, planted back as this control
      const WR = await import(pathToFileURL(MW.write('src/lib/browser-display-words.js', cut)).href);
      const asStood = { click: WR.paintLineOf(recOf({ [TA]: 'show-left' }), TA, { canFront: true, driving: true, chipDrawn: false }), take: WR.paintLineOf(recOf({ [TA]: 'show-left' }), TA, { chipDrawn: false, canTake: true }) };
      ok(asStood.click === CLICK_B && asStood.take === EN['show-left'], 'CONTROL (r4334: the line as it stood at ceaff7077, no drawing asked): with no chip drawn above, it still says «Click its tab above» / «Take over, then click its tab above» — RED', asStood);
      for (const r of copiesCensus(MW.files, MW.dir, REPO, { label: 'r4334 control: ' })) ok(verdictOf(r.pass), r.name, r.detail);
    }
  }
  // r4340 law 4 (a second round of ONE class — r4297 then r4334, a door named that is not there — changes the shape): ONE builder of
  // the still line's words, paintLineOf (src/lib/browser-display-words.js), asked from ONE place (paintLineNow, src/lib/browser-live-window.js,
  // which reads the view's own drawing); no other src file calls it or writes a still line's sentence. THE CENSUS over every src file,
  // and its RED: the same census over the tree plus one planted file that words a door of its own
  {
    const STILL = [CLICK_B, EN['show-left'], BARE_B, EN['thaw-unread'], EN['show-owed']];
    const OWN = new Set(['src/lib/browser-display-words.js', 'src/lib/i18n-zh.js', 'src/lib/i18n-ja.js']);
    const srcFiles = []; const walkS = (d) => { for (const e of fs.readdirSync(path.join(REPO, d), { withFileTypes: true })) { const q = d + '/' + e.name; if (e.isDirectory()) walkS(q); else if (e.name.endsWith('.js')) srcFiles.push([q, fs.readFileSync(path.join(REPO, q), 'utf8')]); } };
    walkS('src');
    const stillCensus = (files) => {
      const out = [];
      const calls = files.flatMap(([f, txt]) => (f === 'src/lib/browser-display-words.js' ? [] : Array.from({ length: (txt.match(/\bpaintLineOf\(/g) || []).length }, () => f)));
      if (calls.length !== 1 || calls[0] !== 'src/lib/browser-live-window.js') out.push(`paintLineOf asked from ${calls.length} place(s) — ${[...new Set(calls)].join(', ') || 'none'} — never one: the live view's paintLineNow only`);
      for (const [f, txt] of files) if (!OWN.has(f)) { const hit = STILL.filter((w) => txt.includes(w)); if (hit.length) out.push(`${f} writes ${hit.length} still line sentence(s) of its own («${hit[0].slice(0, 48)}…»): only paintLineOf words them`); }   // one item a file (one sentence holds another: the bare line is the click line's head)
      return out;
    };
    const tree = stillCensus(srcFiles);
    ok(srcFiles.length > 100 && tree.length === 0, `B-bcf8 r4340 law 4: ONE builder of the still line's door words — paintLineOf, asked from ONE place (paintLineNow, which reads the view's drawing), its sentences in no other src file (${srcFiles.length} src files read)`, tree);
    const planted = stillCensus([...srcFiles, ['src/lib/planted-still.js', "export const say = () => t('" + CLICK_B + "'); paintLineOf(r, id);"]]);
    ok(planted.length === 2 && gateOf(planted.some((x) => /2 place/.test(x))) && verdictOf(planted.some((x) => x.startsWith('src/lib/planted-still.js writes'))), 'CONTROL (r4340 law 4): a planted file that words the door itself and asks the builder from a second place is RED by name, twice', planted);
  }
  const zhB = fs.readFileSync(path.join(REPO, 'src/lib/i18n-zh.js'), 'utf8'), jaB = fs.readFileSync(path.join(REPO, 'src/lib/i18n-ja.js'), 'utf8');
  const missB = [...Object.values(EN), CLICK_B, BARE_B].filter((k) => !(zhB.includes('  ' + JSON.stringify(k) + ': ') && jaB.includes('  ' + JSON.stringify(k) + ': ')));
  ok(missB.length === 0 && verdictOf(Object.values(EN).every((x) => !/[{}]|https?:/.test(x))), 'B-bcf8 (r4256) (3): the three lines have zh and ja rows, and no line has a slot (no title, no address can ride it)', missB);
  // the live view's wiring (src/lib/browser-live-window.js), each line ONCE: the shown tab (the watched one, else the agent's current tab),
  // its line from the digest's record, said AFTER the once-a-run drop (a still picture is said while it stands, not 20 s a run) and
  // before the line is drawn; renderTabRow re-renders the display when the shown tab's line moved (a tab switch, a watch)
  const LWB = fs.readFileSync(path.join(REPO, 'src/lib/browser-live-window.js'), 'utf8'); const nB = (x) => LWB.split(x).length - 1;
  const PINSB = [
    ['the words module\'s function imported', "runLineVerdict, paintLineOf /* B-bcf8 (r4256) */ } from './browser-display-words.js';"],
    ['the shown tab', "function shownTabId() { return (st.watch && st.watch.targetId) || ((st.tabs || []).find((x) => x && x.active) || {}).targetId || null; }"],
    ['its line from the shown browser\'s record, worded by the shown tab\'s chip\'s OWN verdict (r4297: one source)', "return paintLineOf(d && d.browsers && pid ? d.browsers[pid] : null, sid, { canFront: !!row && clickOf(row).act === 'front', driving: st.mode === 'takeover' && st.mine, chipDrawn, canTake: takeBtn.style.display !== 'none' && (asDriver === 'front' || asDriver === 'switch') }); }"],
    ['…and by the row\'s OWN drawing (r4334: the row shown, the chip not folded — what the row\'s fit writes)', "const chipDrawn = !!row && tabRow.style.display !== 'none' && !(st.tabFolded || []).includes(row.targetId);"],
    ['…the row\'s fit writing that fold', 'st.tabFolded = f.folded; st.tabFoldFront = f.foldFront || null;'],
    ['…the row drawn above the bar (the root\'s order)', 'root.append(strip, tabRow, watchLine, bar,'],
    ['…the chip drawn as a button by that same verdict', "const clickable = cv.act !== 'none' || r.canSwitch;"],
    ['…said while it stands (it takes the line)', 'st.paintShown = paintLineNow(); if (st.paintShown) line = st.paintShown;'],
    ['…re-rendered when the shown tab moved', "try { if (paintLineNow() !== (st.paintShown || '')) renderDisplay(); } catch { /* the view is still being built */ }"],
  ];
  const missW = PINSB.filter(([, x]) => nB(x) !== 1).map(([w, x]) => ({ w, n: nB(x) }));
  const iDrop = LWB.indexOf("if (!said.say) line = '';"), iSay = LWB.indexOf('st.paintShown = paintLineNow();'), iDraw = LWB.indexOf('if (displayNote.textContent !== line) displayNote.textContent = line;');
  ok(missW.length === 0 && iDrop > 0 && iDrop < iSay && iSay < iDraw, `B-bcf8 (r4256) (1): the live view says it on its OWN display line, for the tab it shows, after the once-a-run drop (${PINSB.length} pins, each once)`, { missW, iDrop, iSay, iDraw });
  // r4297 (the round's must) — THE PIN: the shown tab's chip answers «front» ONLY while the person drives (src/browser-windows.js
  // tabClickVerdict, the verdict clickOf asks and the line asks too); a watcher's shown tab — the agent's current one or the one
  // watched — answers no act (its chip is no button), so the line names Take over first
  const BW = require('../src/browser-windows.js');
  const vOf = (o) => BW.tabClickVerdict({ owner: 'agent', targetId: TA, ...o }).act;
  const chipB = { drivingShown: vOf({ active: true, driving: true }), watchingShown: vOf({ active: true, driving: false }), watchingWatched: vOf({ active: false, watching: TA, driving: false }), drivingMediated: vOf({ active: true, driving: true, mediated: true }) };
  ok(chipB.drivingShown === 'front' && chipB.watchingShown !== 'front' && chipB.watchingWatched !== 'front' && chipB.drivingMediated !== 'front',
    'B-bcf8 r4297 (its pin): the shown tab\'s chip brings it forward ONLY while the person drives — watching, its shown tab (the agent\'s or the one watched) answers no act; a mediated browser\'s tab none even while driving — and the line follows that one verdict', chipB);
  // r4412 (B-bcf8): ONE VERDICT for the chip and the keeper — tabClickVerdict (the chip, src/browser-windows.js) answers «front» from
  // userTabVerdict's `front` (src/browser-tabs.js), the very field the keeper acts on: over every driving / mediated / on-show case they agree,
  // and the chip's driving branch asks that function (no answer of its own). RED: the chip's driving branch as it stood (its own «front»)
  {
    const TBV = require('../src/browser-tabs.js');
    const parts = [];
    for (const driving of [true, false]) for (const mediated of [true, false]) for (const active of [true, false]) {
      const chip = BW.tabClickVerdict({ owner: 'agent', targetId: TA, driving, mediated, active }).act;
      const keep = TBV.userTabVerdict({ act: 'switch', owner: 'agent', human: false, driving, mediated, active });
      if ((chip === 'front') !== !!(keep.ok && keep.front)) parts.push({ driving, mediated, active, chip, keeper: keep.ok ? (keep.front ? 'front' : 'switch') : keep.code });
    }
    const bwSrc = fs.readFileSync(path.join(REPO, 'src/browser-windows.js'), 'utf8');
    const ASKS = "return currentTabFront({ owner: 'agent', human: false, driving, mediated, active }) ? { act: 'front'";
    const tbSrc = fs.readFileSync(path.join(REPO, 'src/browser-tabs.js'), 'utf8'), KEEPS = "front: require('./browser-windows.js').currentTabFront({ owner, human, driving, mediated, active })";
    const branchOf = (src) => { const i = src.indexOf('  if (driving) {', src.indexOf('function tabClickVerdict')); return i < 0 ? '' : src.slice(i, src.indexOf('\n  }\n', i)); };
    const oneSource = (src) => { const b = branchOf(src); return b.includes(ASKS) && (b.match(/act: 'front'/g) || []).length === 1 && tbSrc.split(KEEPS).length === 2; };
    ok(parts.length === 0 && verdictOf(oneSource(bwSrc)), 'B-bcf8 r4412: ONE verdict — currentTabFront (src/browser-windows.js, PURE): the chip\'s «front» and the keeper\'s act (userTabVerdict\'s `front`) agree over all eight driving / mediated / on-show cases, and both ask that one function', parts);
    const asStoodBranch = "  if (driving) {\n    if (mediated) return { act: 'none', why: 'mediated_tabs' };\n    return active ? { act: 'front', why: 'its-current-tab' } : { act: 'switch', why: 'another-of-its-tabs' };";   // stale-pins: kept — the chip's driving branch as it stood, planted back as this control
    const planted = bwSrc.replace(branchOf(bwSrc), asStoodBranch);
    ok(planted !== bwSrc && !oneSource(planted), 'CONTROL (r4412: the chip\'s driving branch as it stood — its own «front», the keeper\'s apart): RED by the one-source census');
  }
  // THE REAL KEEPER's digest over a stand-in paint watch: `stillTabs` is the watch's answer; the sweep's tick pushes the digest
  // (`browser-profiles-updated`) only when a browser's `paint` moved; a left tab's mark dropped by the recheck (a viewer watches) is
  // pushed at once, between ticks
  const NOW_P = Date.parse('2026-11-25T12:00:00Z'); let paintSeq = 0;
  const paintKeeper = async (Kmod, steps, { viewers = 0, lease = false } = {}) => {
    const root = path.join(ROOT, `paint-digest-${++paintSeq}`), dataDir = path.join(root, 'data'); fs.mkdirSync(dataDir, { recursive: true });
    (landedU5b(), fs).writeFileSync(path.join(dataDir, 'browser-profiles.json'), JSON.stringify({ version: 1, profiles: [{ id: 'bp-000000c2', label: 'STILL', dir: path.join(root, 'prof'), createdAt: NOW_P - 3600e3 }],
      browsers: { 'bp-000000c2': { profileId: 'bp-000000c2', ns: 'vs-bp-000000c2', state: 'ready', pid: null, hostId: null, external: false, display: { headed: true, fallback: { rung: 'hidden-window' } } } },
      ...(lease ? { leases: [{ profileId: 'bp-000000c2', browserKey: 'bk-000000c2', at: NOW_P - 60000 }] } : {}) }));   // r4297: the agent's own status answer reads its lease's browser
    const quiet = { log() {}, info() {}, warn() {}, error() {} }, sent = [];
    const kk = Kmod.create({ dataDir, homeDir: root, env: () => ({ PATH: path.join(root, 'nobin'), HOME: root }), install: false, log: quiet, now: () => NOW_P, tickMs: 3600e3,
      serverSetting: (k) => (k === 'browser.idlePaintFreeze' ? true : undefined), daemonTable: async () => [], broadcast: (m) => { if (m && m.type === 'browser-profiles-updated') sent.push(m); } });
    let still = {}, later = null, frames = {}; const asked = [];   // (B-5f2e: `frames` = what the watch says of a frame's sign-in per tab)
    kk.setPaintWatch({ paintFacts: () => ({ lastVerbAt: NOW_P - 5000, busy: false, frozen: false }), freezePaint: async () => ({ ok: false }), thawPaint: async () => ({ ok: true }),
      frameFillsOf: () => frames, stillTabs: () => still, recheckLeft: (pid) => { asked.push(pid); const l = later; later = null; return new Promise((res) => setTimeout(() => { if (l) still = l; res({ ok: true, cleared: l ? 1 : 0 }); }, 20)); } });
    const seenP = !!kk.profile('bp-000000c2');   // the registry read first, as a hub's boot has it (a keeper loads it at its first read; a sweep before that sees no browser)
    if (viewers) kk.noteViewers('vs-bp-000000c2', 'bp-000000c2', viewers);
    const rows = [];
    try {
      for (const s of steps) {
        still = s.still; later = s.later || null; frames = s.frames || {}; const n0 = sent.length;
        await kk.sweepIdlePaint(NOW_P); await new Promise((r) => setTimeout(r, 60));
        const b = kk.list().browsers['bp-000000c2'] || {};
        const ag = lease ? ((kk.statusFor('bk-000000c2') || {}).leases || [])[0] || null : null;
        rows.push({ framed: b.framed === undefined ? 'NO FIELD' : b.framed, agentFramed: lease ? !!(ag && ag.browser && 'framed' in ag.browser) : null, agent: lease ? { row: !!(ag && ag.browser), paint: !!(ag && ag.browser && 'paint' in ag.browser) } : null, pushed: sent.length - n0, paint: b.paint === undefined ? 'NO FIELD' : b.paint, pushedPaint: sent.length > n0 ? ((sent[sent.length - 1].browsers || {})['bp-000000c2'] || {}).paint || null : null });
      }
    } finally { kk.shutdown(); }
    return { rows, asked: asked.length, seen: seenP };
  };
  const STEPS = [{ still: {} }, { still: { [TA]: 'show-left' } }, { still: { [TA]: 'show-left' } }, { still: { [TA]: 'show-left', [TB]: 'thaw-unread' } }, { still: {} }, { still: {} }];
  const PRIV = [{ still: { [TA.toLowerCase()]: 'show-owed', 'https://bank.example/login': 'show-owed', [TB]: 'Inbox (3) — mail', title: 'show-left', AB12: 'show-left', [TC]: 'front-unread' } }];
  const judgeSteps = (r) => !!r && r.rows.length === 6 && r.rows.map((x) => x.pushed).join() === '0,1,0,1,1,0' && r.rows[0].paint === null && J(r.rows[1].paint) === J({ [TA]: 'show-left' }) && J(r.rows[1].pushedPaint) === J({ [TA]: 'show-left' })
    && J(r.rows[3].paint) === J({ [TA]: 'show-left', [TB]: 'thaw-unread' }) && r.rows[4].paint === null && r.rows[5].paint === null;
  const judgePriv = (r) => !!r && J(r.rows[0].paint) === J({ [TA]: 'show-owed' }) && !/example|https?:|Inbox|title|front/i.test(J(r.rows[0].paint));
  const KP = require('../src/server/browser-keeper.js');
  const [pd, pv, pw, pn] = await Promise.all([paintKeeper(KP, STEPS), paintKeeper(KP, PRIV), paintKeeper(KP, [{ still: { [TA]: 'show-left' }, later: {} }], { viewers: 1 }), paintKeeper(KP, [{ still: { [TA]: 'show-left' }, later: {} }])]);
  ok(verdictOf(judgeSteps(pd)), 'B-bcf8 (r4256) (2): the REAL keeper\'s digest carries `paint` — the still tabs by code, keyed by target id — pushed when it MOVES (a code appears, another joins, all clear: 1 push each) and NEVER on a tick that changed nothing (0)', pd.rows);
  ok(verdictOf(judgePriv(pv)), 'B-bcf8 (r4256) (2): CODES AND TARGET IDS ONLY — whatever the watch hands, an address, a page title, a key not of a target id\'s shape and a code not of the three are dropped, never carried', pv.rows);
  ok(pw.asked === 1 && pw.rows[0].pushed === 2 && pw.rows[0].paint === null && pn.asked === 0 && pn.rows[0].pushed === 1 && J(pn.rows[0].paint) === J({ [TA]: 'show-left' }),
    'B-bcf8 (r4256): a LEFT tab brought forward while a person watches — the sweep asks the recheck (reads only) and its dropped mark is pushed at once, between ticks; with nobody watching, never asked', { watched: pw, alone: pn });
  // r4297 (part 2): THE FIELD IS THE PAGE's — the agent's own status answer (statusFor: its lease's browser, agentBrowserView) carries
  // no `paint` while a code stands, the person's digest does
  const pa = await paintKeeper(KP, [{ still: { [TA]: 'show-left' } }], { lease: true });
  const judgeAgent = (r) => !!r && J(r.rows[0].paint) === J({ [TA]: 'show-left' }) && !!r.rows[0].agent && r.rows[0].agent.row === true && r.rows[0].agent.paint === false;
  ok(verdictOf(judgeAgent(pa)), 'B-bcf8 r4297 (part 2): the field is the PAGE\'s — while a code stands the person\'s digest carries it and the agent\'s own status answer (its lease\'s browser) does not (a code that comes and goes would tell an agent a person watches)', pa.rows);
  // B-5f2e (r5723 MUST 2; r5747): A FRAME's SIGN-IN LINE is the PERSON's — the person's digest carries it (web origins only, the account, the
  // ceiling; anything else the watch hands is dropped), pushed when it comes and when it goes; the agent's own status answer never carries it
  const FR1 = { [TA]: { site: 'https://idp.example.test', top: 'https://shop.example.test', user: 'u@example.test', until: NOW_P + 60000 }, [TB]: { site: 'https://bank.example/login?x=1', top: 'https://shop.example.test', user: 'u', until: 1 } };
  const FSTEPS = [{ still: {}, frames: FR1 }, { still: {}, frames: {} }];
  const judgeFramed = (r) => !!r && J(r.rows[0].framed) === J({ [TA]: FR1[TA] }) && r.rows[0].agentFramed === false && r.rows[0].pushed === 1 && r.rows[1].framed === null && r.rows[1].pushed === 1;
  const pfr = await paintKeeper(KP, FSTEPS, { lease: true });
  ok(verdictOf(judgeFramed(pfr)), 'B-5f2e (r5723 MUST 2): the person\'s digest carries a frame\'s sign-in line (its site and page as web origins, the account, the ceiling; a site that is no web origin is dropped), pushed when it comes and goes — and the agent\'s own status answer never carries it', pfr.rows.map((x) => ({ framed: x.framed, agent: x.agentFramed, pushed: x.pushed })));
  // the reds: today's record (no `paint`), a keeper that pushes at every tick, a keeper that carries the watch's map as it comes
  const MPB = mutantCopies('browser-display-paint', REPO), ksrcB = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
  const PANCH = ', paint: paintOf(rec.profileId) /* B-bcf8 (r4256): the still tabs, codes and ids only */', TANCH = '    pushPaintIfMoved(); // B-bcf8 (r4256)', RANCHB = "if (/^[0-9A-Fa-f]{16,64}$/.test(id) && (code === 'thaw-unread' || code === 'show-owed' || code === 'show-left')) out[id.toUpperCase()] = code;";
  const AANCHB = 'const { launchEnv, paint, framed, ...rest } = v;',   // (B-5f2e r5747: the agent's view drops the person's frame line too)
  VANCHB = 'if (vw.n > 0 && !f.busy && !f.frozen && typeof paintWatch.recheckLeft';
  const anchB = [[PANCH, 'the digest field'], [TANCH, 'the push when it moved'], [RANCHB, 'codes and ids only'], [AANCHB, 'the agent\'s view drops it'], [VANCHB, 'the recheck only while watched']].filter(([a]) => !ksrcB.includes(a)).map(([, n]) => n);
  ok(anchB.length === 0, 'the anchors of the B-bcf8 keeper controls are in the source (src/server/browser-keeper.js)', anchB);
  const KnoP = anchB.length ? null : MPB.load('src/server/browser-keeper.js', anchored(ksrcB, ', paint: paintOf(rec.profileId) /* B-bcf8 (r4256): the still tabs, codes and ids only */', '', 'B-bcf8 control: the record as it is today (no paint)'), 'bcf8-no-paint');
  const Ktick = anchB.length ? null : MPB.load('src/server/browser-keeper.js', anchored(ksrcB, '    pushPaintIfMoved(); // B-bcf8 (r4256)', '    notify(); // B-bcf8 control: pushed at every tick', 'B-bcf8 control: a push at every tick'), 'bcf8-every-tick');
  const Kraw = anchB.length ? null : MPB.load('src/server/browser-keeper.js', anchored(ksrcB, "if (/^[0-9A-Fa-f]{16,64}$/.test(id) && (code === 'thaw-unread' || code === 'show-owed' || code === 'show-left')) out[id.toUpperCase()] = code;", 'out[id] = code;', 'B-bcf8 control: the watch\'s map carried as it comes'), 'bcf8-raw');
  if (!anchB.length) {
  const Kagent = MPB.load('src/server/browser-keeper.js', anchored(ksrcB, AANCHB, 'const { launchEnv, ...rest } = v;', 'B-bcf8 control: the agent\'s view as it spread before r4297'), 'bcf8-agent-sees');   // stale-pins: kept — the agent view's line before r4297, planted back as this control
  const Kalone = MPB.load('src/server/browser-keeper.js', anchored(ksrcB, VANCHB, 'if (!f.busy && !f.frozen && typeof paintWatch.recheckLeft', 'B-bcf8 control: the recheck asked with nobody watching'), 'bcf8-recheck-alone');
  const [cP, cT, cR, cA, cN] = await Promise.all([paintKeeper(KnoP, STEPS), paintKeeper(Ktick, STEPS), paintKeeper(Kraw, PRIV), paintKeeper(Kagent, [{ still: { [TA]: 'show-left' } }], { lease: true }), paintKeeper(Kalone, [{ still: { [TA]: 'show-left' }, later: {} }])]);
  ok(!judgeSteps(cP) && verdictOf(cP.rows.every((x) => x.paint === 'NO FIELD')), 'CONTROL (the record as it is today): no `paint` in the digest — the live view has nothing to say for a still picture — RED', cP.rows.map((x) => x.paint));
  ok(!judgeSteps(cT) && cT.rows[2].pushed === 1 && cT.rows[5].pushed === 1, 'CONTROL (the digest pushed at every tick): a push on ticks that changed nothing — RED', cT.rows.map((x) => x.pushed));
  ok(!judgePriv(cR), 'CONTROL (the watch\'s map carried as it comes): an address and a page title ride the digest — RED', cR.rows[0].paint);
  ok(!judgeAgent(cA) && gateOf(cA.rows[0].agent) && cA.rows[0].agent.paint === true, 'CONTROL (r4297: the agent\'s view spread as before): the code rides into the agent\'s own status — RED', cA.rows[0].agent);
  ok(cN.asked === 1, 'CONTROL (the recheck asked with nobody watching): the sweep reads a left tab no person looks at — RED against the leg above (never asked alone)', { asked: cN.asked });
  const Kfr = MPB.load('src/server/browser-keeper.js', anchored(ksrcB, AANCHB, 'const { launchEnv, paint, ...rest } = v;', 'B-5f2e control: the agent\'s view with the frame line'), 'b5f2e-agent-sees-framed');   // stale-pins: kept — the agent view's line before B-5f2e, planted back as this control
  const Kfraw = MPB.load('src/server/browser-keeper.js', anchored(ksrcB, 'if (/^[0-9A-Fa-f]{16,64}$/.test(id) && f && web(f.site)) out[id.toUpperCase()] = {', 'if (f) out[id.toUpperCase()] = {', 'B-5f2e control: the watch\'s frame map carried as it comes'), 'b5f2e-framed-raw');
  const [cF, cFr] = await Promise.all([paintKeeper(Kfr, FSTEPS, { lease: true }), paintKeeper(Kfraw, FSTEPS, { lease: true })]);
  ok(!judgeFramed(cF) && cF.rows[0].agentFramed === true, 'CONTROL (B-5f2e: the agent\'s view keeps the frame line): the person\'s sites ride into the agent\'s own status — RED', cF.rows[0]);
  ok(!judgeFramed(cFr) && /bank\.example/.test(J(cFr.rows[0].framed)) === false && Object.keys(cFr.rows[0].framed || {}).length === 2, 'CONTROL (B-5f2e: the watch\'s frame map carried as it comes): a row whose site is no web origin rides the digest — RED', cFr.rows[0].framed);
  for (const r of copiesCensus(MPB.files, MPB.dir, REPO, { label: 'B-bcf8 control: ' })) ok(verdictOf(r.pass), r.name, r.detail);
  }
}
BORN.sceneEnd('④ the words and the wiring', { last: true });

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
