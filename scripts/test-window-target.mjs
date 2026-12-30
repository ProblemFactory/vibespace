#!/usr/bin/env node
// WINDOW TARGET — agent browser P9 second half: leases + the three modes on
// a window (docs/design-agent-browser-v2 §4.3 / §4.9 / §5.1.1 / §6.6, the §9
// `test-window-target` row; 2026-09-21).
//   §1 PURE: the RFB sieve's `strip` (a refused KeyEvent / PointerEvent is cut
//      OUT of the chunk and the FramebufferUpdateRequest beside it still
//      relays; allowed ⇒ byte-identical; a message split across chunks; an
//      opaque stream is all-or-nothing; `feed` unchanged), the window NOUN in
//      the shared takeover model (window_paused, no URL line, the browser
//      strings byte-identical), the window-live mode arithmetic, the ENGINE
//      over a fake keeper (the lease PERSISTS across an engine rebuild, an
//      orphaned holder is freed at attach, reconcile grace with an injected
//      clock, dropSession, takeover / handback / inputPolicy / viewerLeft /
//      the idle sweep, the audit lines carry `origin`, the broadcast fires),
//      the ONE announcer taking a window handback (delivered under
//      'browser-handback' with the window text; idle ⇒ inbox item, nothing
//      delivered).
//   §2 THE BRIDGE over a fake RFB tcp server + real ws, policy = the engine:
//      in Watch a KeyEvent never reaches the server while the update request
//      does; after viewer A takes over A's input relays and B's is `held`;
//      A's socket closing hands back (viewer-left) and B is refused again.
//   §3 REAL (SKIP with evidence without python3-gi / Xvfb / x11vnc / a
//      session bus): the desktop-app keeper launches the GTK fixture on ITS
//      Xvfb + x11vnc, the WIRING module composes the engine + bridge + both
//      route families on an express app, and `data/bin/vibespace-window` is
//      driven AS A CHILD PROCESS by two fake sessions: open → snapshot →
//      click @ref (count read back from the app's own tree); the second
//      session's attach is `window_leased` and its click `not_attached`; a
//      viewer on the REAL bridge in Watch sends 'a' and the fixture's key
//      witness stays "key none"; the user's takeover through the desktop
//      route ⇒ the agent's click is `window_paused` (exit 1, "do NOT retry")
//      and the same 'a' now lands ("key a"); the explicit handback is
//      announced with the window text; a new engine over the same data dir
//      (a restart) still holds the lease and the CLI snapshots without
//      re-attaching; the audit has takeover/handback lines with origin.
//   §4 lane E on the REAL xpra rung (its own comment below). Lane window-frames (2026-12-29): the calculator NOBODY HAS LOOKED AT —
//      control (no map: a black picture, a key lost), then the shipped CLI's screenshot whole and lit and a key that lands, and a
//      viewer that comes after the agent draws it whole.
// Registered heavy (boots Xvfb + x11vnc + a GTK app). Per-pid scratch.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import net from 'node:net';
import { spawn, execFile, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch, freePort, gtkRow, CHROME_STORE, CHROME_QUIET, chromeNames, withoutVendorKeys } from './scratch.mjs';
import './lib/door-budget.mjs';   // r15177: the deliverer's doors read a landing inside 500 ms — room on a loaded machine
import './lib/ledger-asked.mjs';   // B-574d (r16329): a start books no turn ahead — the guards of this suite were asked once already
import { driverEnv, createHeld, holdDesktopRecords, endHeld } from './lib/keeper-record-ends.mjs';   // B-1279 (主开发 r9490): THE ONE SCRUB of every hub and Chrome this suite starts
import { windowLiveMode, windowModeBadge, leaseTransition, newViewerId } from '../src/lib/window-live-mode.js';
import { endChild } from './lib/ends-by-identity.mjs';   // r7311 (lane bl-windows): its own kids ended by their handles, SIGTERM first
import { verdictOf, gateOf } from './lib/check.mjs';
// B-1279 (主开发 r9624): a temp folder of the run's OWN for every start through the one scrub — under the start's own root,
// private, removed with the suite (never the machine's shared temp folder)
const ownTmp = (r) => { const d = path.join(String(r), 'run-tmp'); fs.mkdirSync(d, { recursive: true, mode: 0o700 }); return d; };
const require = createRequire(import.meta.url);
/** The accessibility env a shell may carry into a launch — Chromium reads the first three at start-up (any set ⇒ its
 *  application registers on the AT-SPI bus), GTK3 loads the bridge from the fourth. The lane-E child runs without them
 *  (2.369.198): the product's own switch is then the ONLY a11y input a launch carries. */
const A11Y_ENV = Object.freeze(['ACCESSIBILITY_ENABLED', 'GNOME_ACCESSIBILITY', 'QT_ACCESSIBILITY', 'GTK_MODULES']);
let pass = 0, fail = 0, skipped = 0;
const ok = (c, name, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log(`  ✓ ${name}`); } else { fail++; console.error(`  ✗ ${name}${extra !== undefined ? '\n    ' + (typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 900) : ''}`); } };
const skip = (why) => { skipped++; console.log(`  ⚠ SKIP: ${why}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 15000, step = 100) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn()) return true; await sleep(step); } return false; };
const run = (bin, args, env = process.env, timeout = 8000) => new Promise((res) => execFile(bin, args, { env, timeout, encoding: 'utf8' }, (err, stdout, stderr) => res({ err, stdout: String(stdout || ''), stderr: String(stderr || '') })));

const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const S = { ...require('../src/server/desktop-stream.js'), ...require('../src/server/stream-relay-rfb.js'), ...require('../src/server/stream-relay-xpra.js') } /* F-B4: the relays' classifiers live in their own modules */;
const T = require('../src/browser-takeover.js');
// lane owner-press-attended r2: an explicit handback / a wake-now request is ATTENDED only with the PRESS its door minted
const PRESS = require('../src/write-origin.js').pressOf({ headers: { 'sec-fetch-site': 'same-origin' } });
const WT = require('../src/window-targets.js');
const D = require('../src/desktop-display.js');
const ENGINE = require('../src/server/window-targets-engine.js');
const HB = require('../src/server/browser-handback.js');
const WIRING = require('../src/server/window-live-wiring.js');
const AROUTES = require('../src/routes/window-targets.js');
const dir = scratch('window-target');
fs.mkdirSync(dir, { recursive: true });
const children = new Set();
const keepers = [];
const cleanup = () => { for (const k of keepers) { try { k.shutdown(); } catch { } } for (const c of children) { try { c.kill('SIGKILL'); } catch { } } };
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(1); });

// 主开发 r12733 (w4): THE KEEPER's DISPLAYS AND APPS ENDED ON EVERY ROAD — once a child has ended (its own end, a throw, the timeout's
// kill of its group), whatever its keeper's records still name under this run's folder is ended by those records (keeper-record-ends:
// each part by its pid AND its start, judged now; a part born before this run, or with no start, is left and said)
const endKeeperLeft = async (dataDir, tag) => {
  const held = createHeld(); holdDesktopRecords(held, [dir], [dataDir]);
  const n = held.named(); if (!n) return;
  await endHeld(held);
  console.log(`  · (r12733 w4) the ${tag} child's keeper left ${n} process(es) standing: ended by its records`);
};

// RFB client message shapes (the noVNC we ship): FramebufferUpdateRequest,
// KeyEvent (keysym 'a' down / up), PointerEvent (move to x,y).
const FBUR = Buffer.from([3, 1, 0, 0, 0, 0, 0x04, 0x00, 0x03, 0x00]);
const KEY_DOWN = Buffer.from([4, 1, 0, 0, 0, 0, 0, 0x61]);
const KEY_UP = Buffer.from([4, 0, 0, 0, 0, 0, 0, 0x61]);
const PTR = (x, y) => Buffer.from([5, 0, (x >> 8) & 255, x & 255, (y >> 8) & 255, y & 255]);
const HS = [Buffer.from('RFB 003.008\n'), Buffer.from([1]), Buffer.from([1])];

// ─────────────────────────────────────────────────────────────────────────────
let a11yLauncher = null;   // r2305: the accessibility bus this child started (its group ended at the child's end)
const SEC3_CHILD = process.argv.includes('--sec3-child');
if (SEC3_CHILD) {
  console.log('§3 REAL (child, a private session bus + the accessibility bus on it, HOME ' + process.env.HOME + ')');
  try { await section3(); }
  finally {
    // r2334: this child made the launcher's group, so this child ends it — in a finally, a throw inside section 3 too; never left to the bus going away
    if (a11yLauncher) endChild(a11yLauncher, 'SIGTERM', { group: true });   // 主开发 r12733 (w2): the group through the held handle — only while its leader is unreaped
    try { fs.rmSync(dir, { recursive: true, force: true }); } catch { }
  }
  console.log(`\n${pass} passed, ${fail} failed, ${skipped} skipped`);
  cleanup();
  process.exit(fail ? 1 : 0);
}
const LANE_E_CHILD = process.argv.includes('--lane-e-child');
if (LANE_E_CHILD) {
  console.log('§4 LANE E (child, private session bus, HOME ' + process.env.HOME + ')');
  await laneE();
  try { fs.rmSync(dir, { recursive: true, force: true }); } catch { } // the child's own scratch (never used — its HOME is the parent's)
  console.log(`\n${pass} passed, ${fail} failed, ${skipped} skipped`);
  process.exit(fail ? 1 : 0);
}
console.log('§1 PURE: the sieve\'s strip, the window noun, the mode arithmetic, the engine, the announcer');
{
  // strip: watch cuts the input out and relays the rest
  const s = S.rfbInputSieve();
  const relayed = [];
  for (const b of HS) { const r = s.strip(b, false); if (r.relay) relayed.push(r.relay); }
  ok(verdictOf(Buffer.concat(relayed).equals(Buffer.concat(HS))), 'the handshake relays whole in strip mode (it is not input)');
  const r1 = s.strip(Buffer.concat([FBUR, KEY_DOWN, PTR(1, 2), KEY_UP]), false);
  ok(r1.inputs === 3 && r1.dropped === 3 && gateOf(r1.relay) && verdictOf(r1.relay.equals(FBUR)), 'a frame carrying an update request + KeyEvent + PointerEvent + KeyEvent in Watch: the three inputs are cut out, the update request alone relays (the picture never freezes on a refused click)');
  const s2 = S.rfbInputSieve();
  for (const b of HS) s2.strip(b, true);
  const mix = Buffer.concat([FBUR, KEY_DOWN, PTR(3, 4), Buffer.from([2, 0, 0, 1, 0, 0, 0, 7]), KEY_UP, FBUR]);
  const r2 = s2.strip(mix, true);
  ok(r2.inputs === 3 && r2.dropped === 0 && verdictOf(r2.relay.equals(mix)), 'allowed ⇒ byte-identical relay (SetEncodings, update requests and inputs in their order)');
  ok(s2.feed(KEY_DOWN) === 1 && s2.feed(FBUR) === 0, '`feed` still answers the idle clock\'s count on the same parser');
  // a message split across chunks: nothing relays until it completes, then the verdict applies to the whole message
  const s3 = S.rfbInputSieve();
  for (const b of HS) s3.strip(b, true);
  const a = s3.strip(KEY_DOWN.subarray(0, 3), false);
  const b = s3.strip(Buffer.concat([KEY_DOWN.subarray(3), FBUR]), false);
  ok(a.inputs === 0 && a.relay === null && b.inputs === 1 && b.dropped === 1 && verdictOf(b.relay.equals(FBUR)), 'a KeyEvent split across two chunks is judged once it is complete — dropped whole, the update request behind it relays');
  const s3b = S.rfbInputSieve();
  for (const b2 of HS) s3b.strip(b2, true);
  const c1 = s3b.strip(FBUR.subarray(0, 4), true), c2 = s3b.strip(FBUR.subarray(4), true);
  ok(c1.relay === null && gateOf(c2.relay) && verdictOf(c2.relay.equals(FBUR)), 'a NON-input message split across chunks relays once complete, whole (the server never sees half a message)');
  // opaque: all-or-nothing
  const s4 = S.rfbInputSieve();
  const o1 = s4.strip(Buffer.from('GET / HTTP/1.1\r\n'), false);
  const o2 = s4.strip(Buffer.from('more'), true);
  ok(o1.inputs === 1 && o1.dropped === 1 && o1.relay === null && gateOf(s4.state().opaque) && gateOf(o2.relay) && o2.relay.toString() === 'more', 'a stream the sieve cannot follow is opaque: a refused chunk is dropped WHOLE, an allowed one relays raw');
  ok(S.viewerOf('/api/desktop/da-1/stream?viewer=wl-abc.1') === 'wl-abc.1' && S.viewerOf('/api/desktop/da-1/stream') === null && S.viewerOf('/x?viewer=bad%20id') === null && S.viewerOf('/x?viewer=' + 'a'.repeat(65)) === null, 'viewerOf: the ?viewer= id, validated (charset + length), else null');

  // the window noun in the shared model — the browser strings byte-identical
  const browserPaused = T.browserPausedRefusal({ state: { takenAt: 1000, lastUserInputAt: 1000 }, label: 'work', now: 31000 });
  const windowPaused = T.browserPausedRefusal({ state: { takenAt: 1000, lastUserInputAt: 1000 }, label: 'Notes', now: 31000, target: 'window' });
  ok(browserPaused.code === 'browser_paused' && browserPaused.error === 'the user took over your window of the "work" browser 30 s ago — your command did NOT run. Wait for the handback (the live view hands back explicitly, or by itself after 10 min without input); it names the page they left you on. Do not retry in a loop.', 'the browser refusal is byte-identical to P3\'s');
  ok(windowPaused.code === 'window_paused' && gateOf(/the "Notes" window 30 s ago/.test(windowPaused.error)) && gateOf(/snapshot the window again/.test(windowPaused.error)) && !/page/.test(windowPaused.error) && windowPaused.target === 'window', 'the window refusal: window_paused, the window noun, "snapshot again" instead of a page — and never a URL');
  const bt = T.handbackText({ cause: 'explicit', label: 'work', url: 'https://a.example/x', heldMs: 65000 });
  ok(bt === 'The user handed your window of the "work" browser back to you after 65 s of driving it. Current URL: https://a.example/x. Re-orient before continuing — the page may have changed (a login, a captcha, a navigation).', 'the browser handback text is byte-identical to P3\'s');
  const wtx = T.handbackText({ cause: 'explicit', label: 'Notes', heldMs: 65000, target: 'window', handle: 'da-9' });
  ok(gateOf(/^The user handed the "Notes" window back to you after 65 s of driving it\. Snapshot it before continuing \(`vibespace-window snapshot da-9`\)/.test(wtx)) && !/URL/.test(wtx) && verdictOf(/refs from before the takeover are stale/.test(wtx)), 'the window handback text names the handle to snapshot and says the refs are stale — no URL line');
  ok(gateOf(/lapsed \(no input for 10 min\)/.test(T.handbackText({ cause: 'idle', label: 'Notes', target: 'window' }))) && verdictOf(/closed the live view that held the "Notes" window/.test(T.handbackText({ cause: 'viewer-left', label: 'Notes', target: 'window' }))), 'idle / viewer-left causes keep their heads with the window noun');
  const wn = T.handbackNotice({ cause: 'idle', label: 'Notes', target: 'window', handle: 'da-9', at: 5 });
  ok(wn.kind === 'browser-handback' && wn.target === 'window' && wn.handle === 'da-9' && gateOf(/the "Notes" window/.test(T.renderHandbackNotice(wn))) && !('target' in T.handbackNotice({ cause: 'idle' })), 'the zero-spend notice carries target+handle for a window (and nothing new for a browser) and renders with the window noun');
  const wi = T.idleInboxItem({ label: 'Notes', target: 'window', sessionName: 'alpha' });
  ok(gateOf(/the "Notes" window \(alpha\)/.test(wi.text)) && gateOf(/next window command/.test(wi.detail)) && verdictOf(/the "x" browser/.test(T.idleInboxItem({ label: 'x' }).text)), 'the idle inbox item says window / browser by target');
  ok(T.TARGETS.length === 2 && verdictOf(T.handbackText({ cause: 'explicit', label: 'z', target: 'bogus' }).includes('the "z" browser')), 'an unknown target falls to the browser noun (the closed set holds)');

  // the mode arithmetic
  ok(windowLiveMode({}).leased === false && windowLiveMode({}).viewOnly === false, 'no lease ⇒ not leased, never view-only (the user\'s own app, as before)');
  ok(windowLiveMode({ lease: { input: 'agent' }, viewerTag: 't1' }).mode === 'watch' && windowLiveMode({ lease: { input: 'agent' }, viewerTag: 't1' }).viewOnly === true, 'an agent lease ⇒ Watch, view-only');
  const mineM = windowLiveMode({ lease: { input: 'user', takenBy: { tag: 't1' } }, viewerTag: 't1' });
  const otherM = windowLiveMode({ lease: { input: 'user', takenBy: { tag: 't2' } }, viewerTag: 't1' });
  ok(mineM.mode === 'takeover' && gateOf(mineM.mine) && !mineM.viewOnly && otherM.mode === 'takeover' && !otherM.mine && gateOf(otherM.viewOnly) && otherM.holder === 't2', 'taken over: mine ⇒ input flows; somebody else\'s ⇒ view-only for me, the holder named by its OPAQUE tag');
  ok(windowModeBadge(mineM) === 'You are driving — agent asked to pause' && windowModeBadge(otherM) === 'Another viewer is driving — agent asked to pause' && windowModeBadge(windowLiveMode({ lease: { input: 'agent' } })) === 'Agent is driving' && windowModeBadge(windowLiveMode({})) === null, 'the badge uses the browser live view\'s exact three phrases (T.modeBadge\'s words), none without a lease');
  ok(leaseTransition({ input: 'agent' }, { input: 'user', takenBy: { tag: 't1' } }, 't1') === 'took-over' && leaseTransition({ input: 'user', takenBy: { tag: 't1' } }, { input: 'agent', handbackCause: 'explicit' }, 't1') === 'handed-back' && leaseTransition({ input: 'user', takenBy: { tag: 't1' } }, { input: 'agent', handbackCause: 'idle' }, 't1') === 'lapsed' && leaseTransition({ input: 'user', takenBy: { tag: 't1' } }, { input: 'agent', handbackCause: 'viewer-left' }, 't1') === 'lapsed' && leaseTransition({ input: 'agent' }, { input: 'user', takenBy: { tag: 't2' } }, 't1') === 'other-took' && leaseTransition(null, { input: 'agent' }, 't1') === 'agent-attached' && leaseTransition({ input: 'agent' }, null, 't1') === 'agent-left' && leaseTransition({ input: 'agent' }, { input: 'agent' }, 't1') === null, 'leaseTransition names every change the person looking at the pane must hear about, and nothing else');
  ok(gateOf(/^wl-[a-z0-9]+$/.test(newViewerId())) && gateOf(S.VIEWER_RE.test(newViewerId())) && newViewerId() !== newViewerId(), 'a viewer id fits the bridge\'s charset and differs per pane');

  // the engine over a fake keeper (no display): persistence, orphans, reconcile, the input side, the policy
  const edir = path.join(dir, 'engine'); fs.mkdirSync(edir, { recursive: true });
  const records = new Map();
  const mk = (id, extra = {}) => ({ id, label: `App ${id}`, exec: 'x', state: 'ready', display: ':77', pids: { app: 4242 }, starts: {}, backend: 'vnc-display', startedAt: 1, ...extra });
  records.set('da-one', mk('da-one')); records.set('da-two', mk('da-two'));
  const keeper = { listApps: () => [...records.values()], get: (id) => records.get(id) || null, sessionPids: (rec) => Object.values(rec.pids).filter(Boolean), x11EnvFor: () => null, launch: async () => { throw new Error('not here'); } };
  const sessions = new Map([['s1', { agentToken: 'vsst_aaaa', _browserKey: 'bk-11111111', name: 'alpha', backendSessionId: 'conv-1' }], ['s2', { agentToken: 'vsst_bbbb', _browserKey: 'bk-22222222', name: 'beta', backendSessionId: 'conv-2' }]]);
  let clock = 1_000_000;
  const now = () => clock;
  const bcasts = [];
  const settings = { 'browser.takeoverIdleMs': 60000 };
  const mkEngine = () => ENGINE.create({ keeper, dataDir: edir, env: () => process.env, activeSessions: sessions, now, broadcast: (m) => bcasts.push(m), serverSetting: (k) => settings[k], log: { warn() { }, log() { } } });
  const e1 = mkEngine();
  const f1 = e1.factsForToken('vsst_aaaa'), f2 = e1.factsForToken('vsst_bbbb');
  // lane E (D1): a window is hidden until the user shares it — share both windows with both sessions (persisted in
  // edir: every later engine over it — the "restart" — reads the same share)
  { let hid = null; try { e1.attach('da-one', f1); } catch (e) { hid = e; } ok(gateOf(hid) && hid.code === 'not_exposed', 'lane E: before any share the window is hidden (attach ⇒ not_exposed)'); }
  for (const h of ['da-one', 'da-two']) for (const sid of ['s1', 's2']) e1.grantReach(h, { kind: 'session', id: sid });
  const a1 = e1.attach('da-one', f1);
  ok(a1.lease.origin === 'vibespace' && a1.lease.input === 'agent' && a1.lease.sessionName === 'alpha' && a1.lease.orphaned === false, 'a lease view carries origin (§6.6\'s class marker), input, the holder\'s name, orphaned');
  ok(gateOf(e1.storesLanded()) && gateOf(fs.existsSync(e1.leaseFile)) && JSON.parse(fs.readFileSync(e1.leaseFile, 'utf8')).leases['da-one'].sessionId === 's1', 'the lease is written to data/window-leases.json (handed to the store writer at once, on disk once it landed — B-574d browser-stores)');
  ok(bcasts.length >= 1 && bcasts[bcasts.length - 1].type === 'window-leases-updated' && bcasts[bcasts.length - 1].leases[0].handle === 'da-one', 'window-leases-updated is broadcast with the views');
  const e2 = mkEngine();
  ok(e2.leaseOf('da-one').sessionId === 's1' && e2.leaseOf('da-one').input === 'agent', 'a second engine over the same data dir (a restart) still says s1 holds da-one — with a FRESH input side (a restart is a handback by construction)');
  let err = null; try { e2.attach('da-one', f2); } catch (e) { err = e; }
  ok(gateOf(err) && err.code === 'window_leased' && err.holder === 's1', 'and refuses s2 window_leased after the restart');
  // an orphaned holder: s1 vanishes ⇒ s2 may attach, the audit names the previous holder
  sessions.delete('s1');
  ok(e2.leaseOf('da-one').orphaned === true, 'a lease whose session is gone reads orphaned');
  const a2 = e2.attach('da-one', f2);
  ok(a2.orphanedFrom === 's1' && a2.lease.sessionId === 's2' && a2.resumed === false, 'the next session takes an orphaned lease (orphanedFrom names the previous holder)');
  sessions.set('s1', { agentToken: 'vsst_aaaa', _browserKey: 'bk-11111111', name: 'alpha', backendSessionId: 'conv-1' });
  // reconcile: grace at the tick, at once at boot; a gone window drops at once
  e2.attach('da-two', f1);
  sessions.delete('s1');
  let r = e2.reconcile({ graceMs: 60000 });
  ok(gateOf(r.stamped.includes('da-two')) && r.dropped.length === 0 && verdictOf(e2.leaseOf('da-two')), 'a holder that just vanished is STAMPED, not dropped (the grace)');
  clock += 61000;
  r = e2.reconcile({ graceMs: 60000 });
  ok(gateOf(r.dropped.some((d) => d.handle === 'da-two')) && e2.leaseOf('da-two') === null, 'past the grace it is dropped');
  sessions.set('s1', { agentToken: 'vsst_aaaa', _browserKey: 'bk-11111111', name: 'alpha', backendSessionId: 'conv-1' });
  e2.attach('da-two', f1);
  records.get('da-two').state = 'exited';
  r = e2.reconcile({ graceMs: 60000 });
  ok(gateOf(r.dropped.some((d) => d.handle === 'da-two' && d.why === 'window gone')) && e2.leaseOf('da-two') === null, 'a window that is gone loses its lease at once, grace or not');
  records.get('da-two').state = 'ready';
  ok(e2.dropSession('s2') === 1 && e2.leaseOf('da-one') === null, 'dropSession (the kill path) drops the session\'s leases');
  // the input side + the policy
  const events = [];
  e2.onInput((ev) => events.push(ev));
  e2.attach('da-one', f1);
  ok(e2.inputPolicy('da-two', 'v1').relay === true, 'no lease ⇒ the bridge relays (a human\'s own app)');
  ok(e2.inputPolicy('da-one', 'v1').relay === false && e2.inputPolicy('da-one', 'v1').code === 'watch-mode', 'an agent lease ⇒ watch-mode: the viewer\'s input is refused');
  ok(e2.takeover({ handle: 'da-two', viewerId: 'v1' }).code === 'no_lease', 'takeover on a window no agent holds ⇒ no_lease (nothing to take)');
  ok(e2.takeover({ handle: 'da-one', viewerId: '' }).code === 'bad-request', 'a takeover needs a viewer');
  const tk = e2.takeover({ handle: 'da-one', viewerId: 'v1' });
  ok(gateOf(tk.ok) && tk.lease.input === 'user' && gateOf(/^tk-[0-9a-f]{16}$/.test(tk.lease.takenBy.tag)) && !('viewerId' in tk.lease.takenBy) && !JSON.stringify(tk.lease).includes('"v1"') && events.at(-1).kind === 'takeover' && events.at(-1).target === 'window' && events.at(-1).handle === 'da-one', 'the user takes over: input user, the takeover named by an OPAQUE tag (the viewer id is in no lease view), an input event with target window');
  ok(e2.takeover({ handle: 'da-one', viewerId: 'v1' }).already === true, 'the same viewer again is idempotent');
  ok(e2.inputPolicy('da-one', 'v1').relay === true && e2.inputPolicy('da-one', 'v2').code === 'held', 'taken over: the holder relays, another viewer is held');
  ok(e2.takeover({ handle: 'da-one', viewerId: 'v2' }).code === 'held', 'a second viewer cannot take over while the holder\'s socket is alive (no probe ⇒ alive)');
  e2.setViewerProbe(() => false);
  ok(e2.takeover({ handle: 'da-one', viewerId: 'v2' }).ok === true && e2.inputPolicy('da-one', 'v2').relay === true && e2.inputPolicy('da-one', 'v1').code === 'held', 'when the bridge says the holder\'s socket is gone, another viewer may take over');
  e2.setViewerProbe(null);
  let paused = null; try { await e2.snapshot('da-one', f1); } catch (e) { paused = e; }
  ok(gateOf(paused) && paused.code === 'window_paused' && gateOf(/the "App da-one" window/.test(paused.message)) && gateOf(/snapshot the window again/.test(paused.message)) && gateOf(/^tk-[0-9a-f]{16}$/.test(paused.viewer)) && paused.viewer !== 'v2', 'every agent verb is refused window_paused with the shared wording while the user drives (§6.6: nothing is injected) — the refusal names the takeover by its opaque tag, never the viewer id');
  ok(e2.noteUserInput('da-one', clock + 5) === true && e2.inputStateFor('da-one').lastUserInputAt === clock + 5, 'the bridge\'s input note restarts the idle clock');
  ok(e2.viewerLeft('da-one', 'v9') === false && e2.inputStateFor('da-one').input === 'user', 'a non-holder viewer leaving changes nothing');
  ok(e2.viewerLeft('da-one', 'v2') === true && e2.inputStateFor('da-one').input === 'agent' && events.at(-1).kind === 'handback' && events.at(-1).cause === 'viewer-left', 'the holder\'s socket closing hands back (viewer-left)');
  e2.takeover({ handle: 'da-one', viewerId: 'v1' });
  clock += 30000;
  ok(e2.sweepIdleTakeovers(clock) === 0 && e2.inputStateFor('da-one').input === 'user', 'within the idle window (browser.takeoverIdleMs — the same setting as a tab) nothing lapses');
  clock += 31000;
  ok(e2.sweepIdleTakeovers(clock) === 1 && e2.inputStateFor('da-one').input === 'agent' && events.at(-1).cause === 'idle', 'past it the takeover lapses (idle)');
  ok(e2.handback({ handle: 'da-one', cause: 'explicit' }).code === 'not_taken', 'a handback when nobody drives ⇒ not_taken');
  e2.takeover({ handle: 'da-one', viewerId: 'v1' });
  const hb = e2.handback({ handle: 'da-one', viewerId: 'v1', cause: 'explicit' });
  ok(gateOf(hb.ok) && hb.cause === 'explicit' && hb.byHolder === true && hb.lease.input === 'agent' && hb.lease.handbackCause === 'explicit', 'an explicit handback flips it back and says by whom');
  e2.takeover({ handle: 'da-one', viewerId: 'v1' });
  e2.detach('da-one', f1);
  ok(e2.inputStateFor('da-one').input === 'agent' && events.at(-1).kind === 'handback' && events.at(-1).cause === 'detach', 'detaching a taken-over window hands back first (detach — a state change, never a delivery)');
  await e2.auditWritten();   // B-574d U1: the verbs' audit lines are queued for the store writer — landed before the read
  const audit = fs.readFileSync(e2.auditFile, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  ok(verdictOf(audit.every((l) => l.origin === 'vibespace')), `every audit line carries origin:'vibespace' (${audit.length} lines)`);
  ok(gateOf(audit.some((l) => l.verb === 'takeover' && l.by === 'user' && l.viewer === 'v1')) && gateOf(audit.some((l) => l.verb === 'handback' && l.by === 'user' && l.cause === 'idle')) && gateOf(audit.some((l) => l.verb === 'attach' && l.orphanedFrom === 's1')) && verdictOf(audit.some((l) => l.verb === 'lease-dropped')), 'the audit names takeover (viewer), handback (cause), the orphaned attach and the dropped lease');
  ok(e2.inputSummaryFor('s1') === null && (e2.attach('da-one', f1), e2.inputSummaryFor('s1').input === 'agent') && (e2.takeover({ handle: 'da-one', viewerId: 'v1' }), e2.inputSummaryFor('s1').input === 'user'), 'inputSummaryFor: null / agent / user for one session');
  e2.detach('da-one', f1);
  ok(e2.boot().leases === 0 && typeof e2.tick().idle === 'number', 'boot and tick answer their counts');
  e2.storesLanded();   // a restart in one process: the last life's owed window writes land first (the store writer's own door — r5361)
  e2.shutdown();

  // the ONE announcer taking a window handback
  const delivered = [];
  const notices = [];
  const inbox = [];
  const ann = HB.create({ keeper: null, deliver: { deliverToConversation: async (cid, text, opts) => { delivered.push({ cid, text, opts }); return { ok: true, via: 'test' }; }, stashFor: () => { } }, serverSetting: () => undefined, activeSessions: sessions,
    userTodos: { add: (k, item) => inbox.push({ k, item }) }, sessionKeyFor: (s, id) => id, notice: (id, s, n) => notices.push(n), log: { log() { }, warn() { } } });
  const e3 = mkEngine();
  ok(ann.installWindow(e3) === true && ann.installWindow(e3) === false, 'installWindow hangs once on the engine\'s input seam');
  e3.attach('da-one', f1);
  e3.takeover({ handle: 'da-one', viewerId: 'v1' });
  e3.handback({ handle: 'da-one', viewerId: 'v1', cause: 'explicit', pressed: PRESS });
  await sleep(20);
  ok(delivered.length === 1 && delivered[0].cid === 'conv-1' && delivered[0].opts.spendReason === 'browser-handback' && delivered[0].opts.kind === 'notification' && gateOf(/the "App da-one" window back to you/.test(delivered[0].text)) && verdictOf(/vibespace-window snapshot da-one/.test(delivered[0].text)), 'an explicit window handback is delivered through the ONE ladder under the ONE reason (browser-handback) with the window text');
  e3.takeover({ handle: 'da-one', viewerId: 'v1' });
  clock += 61000;
  e3.sweepIdleTakeovers(clock);
  await sleep(20);
  ok(delivered.length === 1 && notices.length === 1 && notices[0].target === 'window' && notices[0].handle === 'da-one' && inbox.length === 1 && verdictOf(/the "App da-one" window/.test(inbox[0].item.text)), 'an idle window handback delivers NOTHING (zero-spend): the notice with target window rides the next message, one inbox item names the window');
  ann.shutdown(); e3.shutdown();
}

// ─────────────────────────────────────────────────────────────────────────────
console.log('§2 THE BRIDGE over a fake RFB server, policy = the engine');
{
  // a fake RFB server: sends the banner, records every byte it receives
  const got = [];
  const rfbSrv = net.createServer((sock) => { sock.write('RFB 003.008\n'); sock.on('data', (d) => got.push(Buffer.from(d))); });
  const rfbPort = await freePort();
  await new Promise((r) => rfbSrv.listen(rfbPort, '127.0.0.1', r));
  const edir = path.join(dir, 'bridge'); fs.mkdirSync(edir, { recursive: true });
  const keeper = { listApps: () => [{ id: 'da-b', label: 'B', exec: 'x', state: 'ready', display: ':78', pids: { app: 1 }, starts: {}, backend: 'vnc-display', startedAt: 1 }], get: (id) => (id === 'da-b' ? { id: 'da-b', label: 'B', state: 'ready', display: ':78', pids: { app: 1 } } : null), sessionPids: () => [1], x11EnvFor: () => null, launch: async () => { throw new Error('no'); } };
  const sessions = new Map([['s1', { agentToken: 'vsst_aaaa', _browserKey: 'bk-1', name: 'alpha' }]]);
  const engine = ENGINE.create({ keeper, dataDir: edir, env: () => process.env, activeSessions: sessions, log: { warn() { }, log() { } } });
  const inputs = [];
  const stream = S.create({ auth: { requestAuthed: () => true }, resolveTarget: (id) => (id === 'da-b' ? { kind: 'rfb', port: rfbPort } : null), onInput: (id, v) => { inputs.push(v); engine.noteUserInput(id); }, inputPolicy: (id, v) => engine.inputPolicy(id, v), onViewerLeft: (id, v) => engine.viewerLeft(id, v), log: { log() { }, warn() { } } });
  engine.setViewerProbe((id, v) => stream.viewerAlive(id, v));
  const srv = http.createServer((req, res) => { res.statusCode = 404; res.end(); });
  srv.on('upgrade', (req, socket, head) => { const id = S.upgradeId(req.url.split('?')[0]); if (!id) { socket.destroy(); return; } stream.handleUpgrade(req, socket, head, id); });
  const port = await freePort();
  await new Promise((r) => srv.listen(port, '127.0.0.1', r));
  const WebSocket = require('ws');
  const open = (viewer) => new Promise((resolve, reject) => { const ws = new WebSocket(`ws://127.0.0.1:${port}/api/desktop/da-b/stream?viewer=${viewer}`); ws.on('open', () => resolve(ws)); ws.on('error', reject); });
  const seen = () => Buffer.concat(got);
  const reset = () => { got.length = 0; };
  const f1 = engine.factsForToken('vsst_aaaa');
  engine.grantReach('da-b', { kind: 'session', id: 's1' }); // lane E: shared before the agent may attach
  const A = await open('vA'), B = await open('vB');
  ok(stream.viewersOf('da-b').sort().join(',') === 'vA,vB' && gateOf(stream.viewerAlive('da-b', 'vA')) && !stream.viewerAlive('da-b', 'vZ'), 'the bridge knows its viewers by id');
  // 2026-09-21 (the verifier's finding): a second socket claiming a LIVE id used to REPLACE the holder's socket in the map
  const dup = await open('vA').then(() => 'opened', (e) => String(e && e.message));
  ok(gateOf(/409/.test(dup)) && stream.viewersOf('da-b').sort().join(',') === 'vA,vB' && gateOf(stream.viewerAlive('da-b', 'vA')) && stream.stats().held === 1, `a SECOND socket claiming a LIVE viewer id is refused 409 (bound to its socket; the holder keeps it; stats.held counts it) — got ${dup}`);
  for (const ws of [A, B]) for (const b of HS) ws.send(b);
  await until(() => seen().length >= 2 * 14, 3000);
  // no lease yet: a human's own app — input relays
  reset(); A.send(Buffer.concat([FBUR, KEY_DOWN])); await sleep(150);
  ok(gateOf(seen().equals(Buffer.concat([FBUR, KEY_DOWN]))) && verdictOf(inputs.includes('vA')), 'no agent lease: a viewer\'s KeyEvent relays (the desktop-app window behaves as before) and is reported as input');
  engine.attach('da-b', f1);
  reset(); A.send(Buffer.concat([FBUR, KEY_DOWN, KEY_UP])); await sleep(150);
  ok(verdictOf(seen().equals(FBUR)), 'an agent holds it: in Watch the KeyEvents never reach the server, the update request beside them does');
  const n0 = inputs.length;
  reset(); A.send(PTR(5, 5)); await sleep(150);
  ok(seen().length === 0 && inputs.length === n0 && stream.stats().dropped >= 3, 'a PointerEvent in Watch is dropped and NOT reported as input (a refused click is nobody at the keyboard); stats count the drops');
  const tk = engine.takeover({ handle: 'da-b', viewerId: 'vA' });
  ok(gateOf(tk.ok) && tk.lease.input === 'user', 'viewer A takes over (the bridge says its socket is alive)');
  await sleep(2100); // the bridge reports input to onInput at most once per 2 s per socket (INPUT_REPORT_MS) — A reported at the no-lease step above
  reset(); A.send(Buffer.concat([KEY_DOWN, KEY_UP])); await sleep(150);
  ok(verdictOf(seen().equals(Buffer.concat([KEY_DOWN, KEY_UP]))), 'the holder\'s KeyEvents now relay');
  ok(inputs.length > n0 && inputs.at(-1) === 'vA', 'and are reported as input (the idle clock restarts; the refused ones above never were)');
  reset(); B.send(Buffer.concat([FBUR, KEY_DOWN])); await sleep(150);
  ok(gateOf(seen().equals(FBUR)) && engine.takeover({ handle: 'da-b', viewerId: 'vB' }).code === 'held', 'viewer B is held: its KeyEvent is dropped, its update request relays, its takeover is refused held');
  A.close();
  await until(() => engine.inputStateFor('da-b').input === 'agent', 3000);
  ok(engine.inputStateFor('da-b').input === 'agent' && engine.inputStateFor('da-b').handbackCause === 'viewer-left' && !stream.viewerAlive('da-b', 'vA'), 'A\'s socket closing hands back (viewer-left) through the bridge\'s onViewerLeft');
  reset(); B.send(KEY_DOWN); await sleep(150);
  ok(seen().length === 0, 'and B is back in Watch: its KeyEvent is dropped again');
  ok(engine.takeover({ handle: 'da-b', viewerId: 'vB' }).ok === true, 'B may now take over (the holder is gone)');
  const A2 = await open('vA').then((ws) => ws, () => null);
  ok(gateOf(A2) && verdictOf(stream.viewerAlive('da-b', 'vA')), 'once the holder\'s socket is gone its id may be claimed again (a reconnect after a drop)');
  if (A2) A2.close();
  B.close();
  await sleep(100);
  await new Promise((r) => srv.close(r)); rfbSrv.close();
  engine.shutdown();
}

// ─────────────────────────────────────────────────────────────────────────────
console.log('§3 REAL: the keeper\'s Xvfb + x11vnc + the GTK fixture, the wiring, the CLI as a child process — under a PRIVATE session bus and the accessibility bus on it');
// r2305 — A SUITE THAT NEEDS A BUS BRINGS ITS OWN: §3 runs as a child under dbus-run-session (a private session bus) with the
// accessibility bus started on it by the child itself (at-spi-bus-launcher), in its own runtime folder (0700, removed at its end) and
// a scratch HOME — never the machine's session bus, never a bus name from the caller's environment. Where the bus programs are
// absent the skip says which by name (a runner reads it as partial).
await privateBusChild('--sec3-child', 'sec3', 300000);

// ─────────────────────────────────────────────────────────────────────────────
console.log('§4 LANE E REAL: reach + the share mode + the pixel road on the xpra rung (a child under a PRIVATE session bus)');
{
  const base = { ...process.env };
  const need = ['xpra', 'Xvfb', 'xdpyinfo', 'dbus-run-session', 'gnome-calculator', 'xterm', 'xdotool'].filter((b) => !D.binOnPath(b, { env: base }));
  const py = await run('python3', ['-c', "import gi; gi.require_version('Atspi','2.0'); gi.require_version('Gdk','3.0'); gi.require_version('GdkX11','3.0'); from gi.repository import Atspi, Gdk, GdkX11; print('ok')"], base, 20000);
  if (need.length) skip(`the lane-E real legs need ${need.join(', ')} — not on PATH here`);
  else if (py.err) skip(`python3 gi Atspi/Gdk/GdkX11 not importable: ${(py.stderr || py.err.message).trim().split('\n').pop()}`);
  else {
    const home = path.join(dir, 'lane-e', 'home'), rt = path.join(dir, 'lane-e', 'run');
    fs.mkdirSync(home, { recursive: true }); fs.mkdirSync(rt, { recursive: true }); fs.chmodSync(rt, 0o700);
    const env = { ...base, HOME: home, XDG_RUNTIME_DIR: rt }; delete env.WAYLAND_DISPLAY; delete env.DISPLAY; delete env.DBUS_SESSION_BUS_ADDRESS; delete env.AT_SPI_BUS_ADDRESS;
    // 2.369.198 (the .197 heavy red): the owner's shell carries an accessibility env (this box: QT_ACCESSIBILITY=1 and
    // GTK_MODULES=gail:atk-bridge) and it reached the child's keeper, so the switch-less control Chrome 154 REGISTERED
    // a closed 4-node tree ("closed") where the integrator's `env -i` run saw none ("no accessibility tree") — measured
    // by the integrator: any of these set ⇒ 154 is on the bus, none ⇒ never. The child runs WITHOUT them: the product's
    // switch (--force-renderer-accessibility + ACCESSIBILITY_ENABLED=1, desktop-apps CHROMIUM_A11Y_ENV) is then the
    // only a11y input any launch carries, and the control's reason is decided by the code, not by whose shell ran it.
    for (const k of A11Y_ENV) delete env[k];
    const child = spawn('dbus-run-session', ['--', process.execPath, new URL(import.meta.url).pathname, '--lane-e-child'], { env, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
    children.add(child);
    let buf = '', summary = null;
    child.stdout.on('data', (d) => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const line = buf.slice(0, i); buf = buf.slice(i + 1); const m = /^(\d+) passed, (\d+) failed, (\d+) skipped$/.exec(line.trim()); if (m) summary = m.slice(1).map(Number); else if (/^\s+[✓✗⚠]|^§4|^\s{4}/.test(line)) console.log(line); } });
    let errTail = '';
    let ebuf = '';
    child.stderr.on('data', (d) => { errTail = (errTail + d).slice(-3000); ebuf += d; let i; while ((i = ebuf.indexOf('\n')) >= 0) { const line = ebuf.slice(0, i); ebuf = ebuf.slice(i + 1); if (/^\s+✗|^\s{4}\S/.test(line)) console.error(line); } }); // the child's ✗ lines go to its stderr
    const code = await new Promise((r) => { const t = setTimeout(() => { endChild(child, 'SIGKILL', { group: true }); r('timeout'); }, 420000); child.on('close', (c) => { clearTimeout(t); r(c); }); });
    if (!summary) ok(false, `the lane-E child answered no summary (exit ${code})`, errTail.split('\n').filter((l) => !/dbus-daemon|WARNING|Message:|SpiRegistry|discover_other/.test(l)).slice(-12).join('\n'));
    else { pass += summary[0]; fail += summary[1]; skipped += summary[2]; ok(code === 0 || summary[1] > 0, `the lane-E child ran to its end (${summary[0]} passed, ${summary[1]} failed, ${summary[2]} skipped, exit ${code})`); }
    await endKeeperLeft(path.join(dir, 'lane-e', 'home', 'data'), 'lane-E');   // r12733 (w4): whatever road the child took
    try { fs.rmSync(path.join(dir, 'lane-e'), { recursive: true, force: true }); } catch { }
  }
}
console.log(`\n${pass} passed, ${fail} failed, ${skipped} skipped`);
cleanup();
process.exit(fail ? 1 : 0);

// ─────────────────────────────────────────────────────────────────────────────
// §4 LANE E REAL (docs/design-desktop-apps-seamless §3.6, the owner's D1–D7) — on the DEFAULT xpra rung, in a
// child process under a PRIVATE session bus (dbus-run-session) with a scratch HOME / XDG_RUNTIME_DIR: the apps
// (GNOME Calculator is a GApplication — on the owner's bus a second launch would hand off to THEIR instance) never
// touch the owner's bus, dconf or keyring. A headless `xpra attach` on a scratch Xvfb stands in for the user's pane
// (with no client the xpra main window is UNMAPPED: black pixels, lost input). The child prints its own ✓/✗ lines
// and a summary the parent adds to its counts.
async function laneE() {
  const HOME = process.env.HOME;
  const dataDir = path.join(HOME, 'data'); fs.mkdirSync(dataDir, { recursive: true });
  const base = { ...process.env }; delete base.WAYLAND_DISPLAY; delete base.DISPLAY;
  const kids = [];
  const kill = () => { for (const k of kids) endChild(k, 'SIGKILL', { group: true }); };   // the exit hook's last resort (synchronous)
  process.on('exit', kill);
  // r7304 / r7311 (lane bl-windows — the dead display sockets): the lane's OWN end — SIGTERM to every kid's group first (an X server
  // ended so removes its socket and lock), a bounded wait that ends when all are gone, the hard end only after; then the viewer's
  // display files by the number and identity it recorded at its start (src/x-display-leftovers.js — only if it died without them)
  const XL = require('../src/x-display-leftovers.js');
  let viewerId = null;   // { pid, start, display } of the viewer's X server, recorded at its start
  const endKids = async () => {
    for (const k of kids) endChild(k, 'SIGTERM', { group: true });
    await until(() => kids.every((k) => k.exitCode !== null || k.signalCode !== null), 3000, 50);
    for (const k of kids) endChild(k, 'SIGKILL', { group: true });
    if (viewerId) { const r = await XL.removeEndedDisplayFiles({ display: viewerId.display, serverPid: viewerId.pid, serverStart: viewerId.start }); if (r.removed && r.removed.length) console.log(`  · the viewer's ${r.said}`); }
  };
  const K = require('../src/server/desktop-app-keeper.js');
  const RE = require('../src/window-reach.js');
  const chromeBin = D.binOnPath('google-chrome', { env: base });
  const outFile = path.join(HOME, 'xterm-typed.txt');
  // B-8695: the catalog's args are a LIST the product's desktop-app road hands to Chrome one argv word each (src/desktop-browser-app.js
  // browserArgv: no cut; the resolver switch is not among its forbidden ones), so they carry scratch.mjs's names rule whole
  const NET = ['--disable-background-networking', '--disable-component-update', '--disable-sync', '--disable-default-apps', '--no-pings', '--disable-features=Translate,OptimizationHints,MediaRouter', chromeNames()];
  const registryRows = [
    { id: 'vs-calc', label: 'Calculator', exec: 'gnome-calculator', args: [], env: { GSETTINGS_BACKEND: 'memory' }, category: 'utility' },
    { id: 'vs-xterm', label: 'xterm', exec: 'xterm', args: ['-e', 'sh', '-c', `cat > ${outFile}`], category: 'terminal' },
    ...(chromeBin ? [{ id: 'vs-chrome', label: 'Chrome', exec: 'google-chrome', execs: ['google-chrome'], args: NET, category: 'browser', browser: 'chromium' }] : []),
  ];
  const keeper = K.create({ dataDir, env: () => ({ ...base }), broadcast: () => { }, serverSetting: () => undefined, registryRows, log: { log() { }, warn() { }, error() { } } });
  await keeper.adoptAll(); keeper.start();
  const groups = { s1: [], s2: [] };
  const sessions = new Map([['s1', { agentToken: 'vsst_aaaa', _browserKey: 'bk-11111111', name: 'alpha', backend: 'claude', backendSessionId: 'conv-a' }], ['s2', { agentToken: 'vsst_bbbb', _browserKey: 'bk-22222222', name: 'beta', backend: 'codex', backendSessionId: 'conv-b' }]]);
  // THE LADDER, real, with the REAL spend guard at an owner's cap of 0 unattended turns an hour: a wake must be refused
  // (fail closed) and fall to the free next-turn stash
  const guard = require('../src/server/spend-guard.js').create({ dataDir, serverSetting: (k) => (k === 'spend.unattendedPerIdentityHour' ? 0 : undefined), identityOf: () => ({ key: 'acct-lane-e', name: 'the test account' }) });
  const deliver = require('../src/server/conversation-deliver.js').create({ dataDir, peerMsg: { findPeer: () => null, postToPeer: async () => ({ ok: false }) }, getHosts: () => null, getConvIndex: () => null, serverSetting: () => undefined, activeSessions: sessions, emitPeerCard: () => { }, authorizeSpend: (r) => guard.authorize(r), noteSpend: (r) => guard.note(r), releaseSpend: (r) => guard.release(r) });
  const express = require('express');
  const app = express();
  app.use(express.json());
  const wired = WIRING.install({ app, auth: { requestAuthed: () => true }, vnc: { port: 0 }, keeper, DESKTOP_SINGLETON_ID: 'desktop-singleton', dataDir, env: () => ({ ...base }), activeSessions: () => sessions, serverSetting: () => undefined, broadcast: () => { }, deliver, groupsOf: (s, id) => groups[id] || [], log: { log() { }, warn() { } } });
  const srv = http.createServer(app);
  srv.on('upgrade', (req, socket, head) => { const id = wired.desktopStream.upgradeId(req.url.split('?')[0]); if (!id) { socket.destroy(); return; } wired.desktopStream.handleUpgrade(req, socket, head, id); });
  const port = await freePort();
  await new Promise((r) => srv.listen(port, '127.0.0.1', r));
  const API = `http://127.0.0.1:${port}`;
  const cli = (token, ...args) => new Promise((res) => { const c = spawn(process.execPath, [path.join(REPO, 'data', 'bin', 'vibespace-window'), ...args], { env: { ...base, VIBESPACE_API: API, VIBESPACE_SESSION_TOKEN: token }, stdio: ['ignore', 'pipe', 'pipe'] }); let out = '', err = ''; c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { err += d; }); c.on('close', (code) => res({ code, out, err })); });
  const api = async (method, p, body) => { const r = await fetch(API + p, { method, headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), 'Sec-Fetch-Site': 'same-origin' }, body: body ? JSON.stringify(body) : undefined }); let j = null; try { j = await r.json(); } catch { } return { status: r.status, j }; };   // r2: the person's own page (the door mints the PRESS)
  const engine = wired.windowEngine;
  const launch = async (body) => { const r = await api('POST', '/api/desktop/apps', body); if (r.status !== 200) return { err: r.j }; const ready = await until(() => { const x = keeper.get(r.j.id); return x && x.state === 'ready'; }, 45000, 250); return { id: r.j.id, ready, rec: keeper.get(r.j.id), reach: r.j.reach || null }; };
  // the stand-in for the user's pane: ONE scratch Xvfb, one `xpra attach` per app
  let cdisp = null;
  const viewer = async (id) => {
    if (!cdisp) {
      // 主开发 r12733 (w1): the viewer's X server PICKS ITS OWN NUMBER (-displayfd), as the keeper's do — never a guessed number, at
      // which another server may already answer (the clients would then be drawn on a display that is not the run's)
      const vx = spawn('Xvfb', ['-displayfd', '3', '-screen', '0', '1920x1200x24', '-nolisten', 'tcp'], { detached: true, stdio: ['ignore', 'ignore', 'ignore', 'pipe'] });
      kids.push(vx);
      const num = await new Promise((res) => { let got = ''; const t = setTimeout(() => res(null), 10000); vx.stdio[3].on('data', (d) => { got += d; if (/\n/.test(got)) { clearTimeout(t); res(got.trim()); } }); vx.once('exit', () => { clearTimeout(t); res(null); }); });
      if (!/^\d+$/.test(String(num || ''))) return false;   // the server named no number: no viewer (the leg reads the false)
      cdisp = ':' + num;
      viewerId = { pid: vx.pid, start: await XL.startOf(vx.pid), display: cdisp };   // r7311: recorded at its start
      await until(async () => !(await run('xdpyinfo', ['-display', cdisp], base, 3000)).err, 10000, 200);
    }
    const cenv = { ...base, DISPLAY: cdisp, GDK_BACKEND: 'x11', XDG_SESSION_TYPE: 'x11' }; delete cenv.XAUTHORITY;
    // lane window-frames: a window may be mapped before the first viewer comes (an agent looked first), so what is waited for is the
    // viewer's OWN picture: one more window on the viewer's display, and the app's mapped (xpra unmaps and maps it as a viewer comes)
    const drawn = async () => { const r = await D.enumerateWindows({ display: cdisp, env: cenv }); return (r.windows || []).filter((w) => w.mapped && w.depth === 1 && w.w > 60 && w.h > 60).length; };
    const was = await drawn();
    kids.push(spawn('xpra', ['attach', `socket://${keeper.streamTarget(id).sock}`, '--opengl=no', '--notifications=no', '--tray=no', '--audio=no', '--speaker=no', '--microphone=no', '--webcam=no', '--splash=no', '--mdns=no', '--dbus=no', '--system-tray=no', '--clipboard=no', '--printing=no', '--file-transfer=no', '--desktop-scaling=off', '--bell=no', '--cursors=no', '--xsettings=no', '--socket-dir=' + process.env.XDG_RUNTIME_DIR, '--sessions-dir=' + process.env.XDG_RUNTIME_DIR], { env: cenv, detached: true, stdio: 'ignore' }));
    return until(async () => { const w = await keeper.windows(id); return w.ok && w.windows.some((x) => x.mapped) && (await drawn()) > was; }, 25000, 300);
  };
  const tree = async (id) => { const r = await WT.snapshotTarget({ pids: keeper.sessionPids(keeper.get(id)), env: base, budget: 3000 }); return r.ok ? r.snapshot.nodes : []; };
  const textOf = (nodes, re) => (nodes.find((n) => re.test(String(n.text != null ? n.text : '')) || re.test(String(n.name || ''))) || null);
  /** The calculator's display, digits only (GNOME Calculator groups thousands: "77,551"). */
  const displayHas = (nodes, digits) => nodes.some((n) => String(n.text != null ? n.text : '').replace(/[^0-9]/g, '') === digits && /\d/.test(String(n.text || '')));
  const audit = async () => { await engine.auditWritten(); return fs.readFileSync(path.join(dataDir, 'window-audit.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l)); };   // B-574d U1: the verbs' audit lines are queued for the store writer — landed before the read
  try {
    // ── the calculator on the xpra rung, launched by the USER (no share) ──
    const calc = await launch({ appId: 'vs-calc', dpr: 2, uiScale: 1 });
    ok(gateOf(calc.ready) && calc.rec.stream === 'xpra', `the user launches GNOME Calculator on the xpra rung (${calc.rec && calc.rec.backend}, scale ${calc.rec && calc.rec.scale})`, calc.err);
    if (!calc.ready || calc.rec.stream !== 'xpra') throw new Error('no xpra calculator — the lane-E legs need it');
    const C = calc.id;
    // D1 hidden by default
    const l0 = await cli('vsst_aaaa', 'list');
    const a0 = await cli('vsst_aaaa', 'attach', C);
    ok(l0.code === 0 && !l0.out.includes(C) && gateOf(/no window is shared with you/.test(l0.out)) && a0.code === 1 && gateOf(/\[not_exposed\]/.test(a0.err)) && verdictOf(a0.err.includes(RE.NOT_EXPOSED_SENTENCE)), 'D1 HIDDEN BY DEFAULT: `list` shows nothing, `attach` answers [not_exposed] with "ask them (they can share it from the window\'s ⋯ menu)"');
    // D2 after launch: share with the session
    ok((await api('POST', `/api/desktop/apps/${C}/reach`, { principal: { kind: 'session', id: 's1' } })).status === 200, 'D2: the user shares it with alpha (POST …/reach, the Share with agent… dialog\'s write)');
    const l1 = await cli('vsst_aaaa', 'list');
    const a1 = await cli('vsst_aaaa', 'attach', C);
    ok(gateOf(l1.out.includes(C)) && gateOf(/mode: auto/.test(l1.out)) && a1.code === 0 && verdictOf(/mode: auto → tree — its accessibility tree answers/.test(a1.out)), `shared: listed with its mode, and attach RESOLVES auto → tree (the calculator exports a tree) — "${(a1.out.match(/mode: .*/) || [''])[0]}"`);
    // D7 pixels: the tree is refused by name; with nobody viewing, pixels are refused too (never a silent no-op)
    ok((await api('PUT', `/api/desktop/apps/${C}/reach/mode`, { mode: 'pixels' })).status === 200, 'D7: the user switches the share to PIXELS (PUT …/reach/mode)');
    const s0 = await cli('vsst_aaaa', 'snapshot', C);
    ok(s0.code === 1 && gateOf(/\[mode_pixels\]/.test(s0.err)) && verdictOf(s0.err.includes(RE.PIXELS_SENTENCE)), 'pixels: `snapshot` is refused [mode_pixels] with the owner\'s sentence');
    // lane window-frames (2026-12-29; an agent's report the owner asked about): NOBODY HAS LOOKED AT THIS WINDOW YET. First what the
    // display itself does without the engine's map (the control of the legs below): an unmapped corral, a black picture, a key lost
    const G = gtkRow(), sizeOf = (b) => (b.length > 24 && b.slice(0, 8).toString('hex') === '89504e470d0a1a0a' ? [b.readUInt32BE(16), b.readUInt32BE(20)] : [0, 0]);
    const rowOf = async () => { const w = await keeper.windows(C); return (w.windows || []).filter((x) => x.frame).sort((a, b) => b.w * b.h - a.w * a.h)[0] || null; };
    const w0 = await rowOf(), xenvC = keeper.x11EnvFor(C), xdo = { xdotool: D.binOnPath('xdotool', { env: xenvC }) };
    const black = await WT.windowShot({ xenv: xenvC, out: path.join(HOME, 'unmapped.png'), plan: RE.pixelPlan([w0]) });
    for (const k of ['9', '4']) await WT.injectKey({ bins: xdo, xenv: xenvC, chord: WT.parseChord(k), focus: { x: w0.x + 20, y: w0.y + 20 } }); // two digits: a button of the calculator reads "9"
    await sleep(700);
    const lost = !displayHas(await tree(C), '94');
    ok(w0.mapped === false && RE.unshownFrames((await keeper.windows(C)).windows)[0] === w0.frame && !(black.lit > 0) && lost, `CONTROL, nobody has looked and nothing maps it: the window stands in an unmapped corral, its picture is black (${black.ok ? `${black.lit} of ${black.sampled} lit` : black.code}) and its keys are LOST`, { w0, black });
    const seenFile = path.join(HOME, 'never-looked.png');
    const sh0 = await cli('vsst_aaaa', 'screenshot', C, '--out', seenFile);
    const png0 = fs.existsSync(seenFile) ? fs.readFileSync(seenFile) : Buffer.alloc(0), w1 = await rowOf();
    ok(sh0.code === 0 && JSON.stringify(sizeOf(png0)) === JSON.stringify(G.calcSize2x) && !/BLANK/.test(sh0.out) && w1.mapped === true, `NEVER LOOKED AT: \`screenshot\` gives the window's whole picture, lit, ${sizeOf(png0).join('x')} — no viewer has ever come`, sh0.out + sh0.err);
    const k0 = await cli('vsst_aaaa', 'key', C, '9'), k1 = await cli('vsst_aaaa', 'key', C, '4');
    const landed = await until(async () => displayHas(await tree(C), '94'), 5000, 250);
    const kE = await cli('vsst_aaaa', 'key', C, 'Escape');
    const cleared = await until(async () => !displayHas(await tree(C), '94'), 5000, 250);
    ok(k0.code === 0 && k1.code === 0 && landed && kE.code === 0 && cleared, 'NEVER LOOKED AT: keys land (the calculator reads "94"), and Escape clears it', k0.err + k1.err + kE.err);
    ok((await audit()).filter((l) => l.verb === 'show-window' && l.handle === C && l.ok === true).length === 1, 'the map is ONE audit line, by window — the verbs after it had nothing to map');
    ok(verdictOf(await viewer(C)), 'the user opens the window (a headless xpra client stands in for the pane): it is drawn on the viewer\'s display, whole, after an agent was there first');
    const shotFile = path.join(HOME, 'calc.png');
    const sh1 = await cli('vsst_aaaa', 'screenshot', C, '--out', shotFile);
    const png = fs.existsSync(shotFile) ? fs.readFileSync(shotFile) : Buffer.alloc(0);
    const pw = png.length > 24 ? png.readUInt32BE(16) : 0, ph = png.length > 24 ? png.readUInt32BE(20) : 0;
    // the calculator's window at 2× is THIS box's measured row (B-4260 — scripts/fixtures/gtk-rows.json calcSize2x:
    // 720×1232 on the hub's GTK 4.22, 720×1004 on AIDev's 4.14), never the hub's pixels
    ok(sh1.code === 0 && png.slice(0, 8).toString('hex') === '89504e470d0a1a0a' && pw === G.calcSize2x[0] && ph === G.calcSize2x[1] && gateOf(/the window's own pixels \(origin 0,0 on its display, scale 2×\)/.test(sh1.out)) && !/BLANK/.test(sh1.out), `pixels: \`screenshot\` = the window's OWN image ${pw}x${ph} (scale 2), window coordinates named — "${sh1.out.trim().slice(0, 160)}"`);
    // where is "7"? the tree's WINDOW-relative extents (GTK4's screen extents are all 0,0 — measured) × the scale, read test-side
    const py = await run('python3', ['-c', `import gi\ngi.require_version('Atspi','2.0')\nfrom gi.repository import Atspi\npids=set(${JSON.stringify(keeper.sessionPids(keeper.get(C)))})\nd=Atspi.get_desktop(0)\ndef walk(a):\n  if a.get_role_name()==${JSON.stringify(G.pushButtonRole)} and a.get_name()=='7':\n    e=a.get_component_iface().get_extents(Atspi.CoordType.WINDOW); print(e.x,e.y,e.width,e.height); raise SystemExit\n  for i in range(a.get_child_count()): walk(a.get_child_at_index(i))\nfor i in range(d.get_child_count()):\n  app=d.get_child_at_index(i)\n  if app.get_process_id() in pids: walk(app)`], base, 20000);
    const b7 = py.stdout.trim().split(/\s+/).map(Number);
    const at7 = b7.length === 4 ? `${Math.round((b7[0] + b7[2] / 2) * 2)},${Math.round((b7[1] + b7[3] / 2) * 2)}` : '86,876';
    const c7 = await cli('vsst_aaaa', 'click', C, '--at', at7);
    const c7b = await cli('vsst_aaaa', 'click', C, '--at', at7);
    let disp = null;
    await until(async () => { disp = displayHas(await tree(C), '77'); return !!disp; }, 5000, 250);
    ok(c7.code === 0 && c7b.code === 0 && gateOf(/of the window image/.test(c7.out)) && !!disp, `pixels: \`click --at ${at7}\` (a pixel of the screenshot) pressed "7" — TWICE on the same point (M9: the old --sync move hung and failed the second) — the display reads "77"`, c7.err + c7b.err);
    const k5 = await cli('vsst_aaaa', 'key', C, '5');
    const k5b = await cli('vsst_aaaa', 'key', C, '5');
    await until(async () => displayHas(await tree(C), '7755'), 5000, 250);
    ok(k5.code === 0 && k5b.code === 0 && verdictOf(displayHas(await tree(C), '7755')), 'pixels: `key 5` twice in a row lands both (the display reads "7755")');
    // switched to tree: snapshot has refs; the switch is audited at the holder's next verb
    ok((await api('PUT', `/api/desktop/apps/${C}/reach/mode`, { mode: 'tree' })).status === 200, 'the user switches the same window to TREE');
    const s1 = await cli('vsst_aaaa', 'snapshot', C, '--json');
    let sj = null; try { sj = JSON.parse(s1.out); } catch { }
    const btn1 = sj && sj.nodes.find((n) => /button/.test(n.role) && n.name === '1');
    ok(s1.code === 0 && gateOf(sj) && sj.nodes.length > 50 && gateOf(btn1) && gateOf(btn1.actions) && verdictOf(btn1.actions.length), `tree: \`snapshot\` answers the calculator's tree with refs (${sj && sj.nodes.length} nodes; button "1" = ${btn1 && btn1.ref})`);
    ok(verdictOf((await audit()).some((l) => l.verb === 'mode-changed' && l.from === 'pixels' && l.to === 'tree' && l.by === 'user' && l.handle === C)), 'the switch took effect at the holder\'s NEXT verb — audited mode-changed pixels → tree');
    // ── xterm: a Task Group joined later; auto resolves to pixels ──
    const xt = await launch({ appId: 'vs-xterm', dpr: 1, uiScale: 1 });
    ok(verdictOf(xt.ready), 'the user launches xterm (its shell is `cat > file`, the injection witness)');
    const X = xt.id;
    ok((await api('POST', `/api/desktop/apps/${X}/reach`, { principal: { kind: 'group', id: 'task-ops', name: 'Ops' } })).status === 200, 'D2: the user shares xterm with the Task Group Ops');
    const lb0 = await cli('vsst_bbbb', 'list');
    groups.s2 = ['task-ops'];
    const lb1 = await cli('vsst_bbbb', 'list');
    ok(!lb0.out.includes(X) && gateOf(lb1.out.includes(X)) && verdictOf(/through a Task Group/.test(lb1.out)), 'a session that JOINS the group later sees it (membership asked at the verb) — listed "through a Task Group"');
    const ax = await cli('vsst_bbbb', 'attach', X);
    ok(ax.code === 0 && verdictOf(/mode: auto → pixels — no accessibility tree — pixel mode/.test(ax.out)), `auto on xterm resolves to PIXELS and says why — "${(ax.out.match(/mode: .*/) || [''])[0]}"`);
    ok(verdictOf(await viewer(X)), 'the user opens xterm too');
    // ── D6: two agents, two windows, acting at the same time ──
    const [pa, pb] = await Promise.all([cli('vsst_aaaa', 'click', C, btn1 ? btn1.ref : '@e1'), cli('vsst_bbbb', 'type', X, 'lane-e-typed')]);
    const kr = await cli('vsst_bbbb', 'key', X, 'Return');
    let typed = '';
    await until(() => { try { typed = fs.readFileSync(outFile, 'utf8'); } catch { typed = ''; } return /lane-e-typed/.test(typed); }, 6000, 200);
    let d551 = false;
    await until(async () => { d551 = displayHas(await tree(C), '77551'); return d551; }, 5000, 250);
    ok(pa.code === 0 && pb.code === 0 && kr.code === 0 && gateOf(/lane-e-typed/.test(typed)) && verdictOf(d551), 'D6: alpha clicks @ref on the calculator WHILE beta types into xterm (pixels: keys into its focus) — both land (display "77551", the file reads "lane-e-typed")', { pa: pa.err, pb: pb.err, typed });
    ok((await api('POST', `/api/desktop/apps/${C}/reach`, { principal: { kind: 'group', id: 'task-ops' } })).status === 200, 'the calculator is shared with Ops too — beta now reaches it');
    const cross = await cli('vsst_bbbb', 'click', C, '--at', '10,10');
    ok(cross.code === 1 && verdictOf(/\[not_attached\]/.test(cross.err)), 'D6: beta acting on alpha\'s window is refused [not_attached] — one holder per window');
    // ── revoke mid-lease: alpha loses the calculator at once ──
    ok((await api('DELETE', `/api/desktop/apps/${C}/reach`, { principal: { kind: 'session', id: 'claude:conv-a' } })).status === 200, 'the user REVOKES alpha while it holds the calculator');
    ok(!engine.leaseOf(C) && verdictOf((await audit()).some((l) => l.verb === 'lease-dropped' && l.handle === C && l.by === 'user' && /revoked/.test(l.why))), 'the lease is gone at once (audited by:user)');
    const afterRv = await cli('vsst_aaaa', 'snapshot', C);
    ok(afterRv.code === 1 && verdictOf(/\[not_exposed\]/.test(afterRv.err)), 'alpha\'s next verb: [not_exposed]');
    // ── the opener exception ──
    const op = await cli('vsst_aaaa', 'open', 'vs-xterm', '--json');
    let opened = null; try { opened = JSON.parse(op.out); } catch { }
    const lo = await cli('vsst_aaaa', 'list');
    const bo = opened ? await cli('vsst_bbbb', 'attach', opened.handle) : { code: -1, err: op.err };
    ok(gateOf(opened) && gateOf(opened.attached) && gateOf(lo.out.includes(opened.handle)) && gateOf(/because you opened it/.test(lo.out)) && bo.code === 1 && verdictOf(/not_exposed/.test(bo.err)), 'D1\'s exception: the xterm alpha OPENED is shared with alpha ("because you opened it") and with nobody else (beta: not_exposed)', op.err);
    // ── D3: the request — free next turn; a wake refused by the spend guard (cap 0) falls to the next turn, said ──
    const rq = await api('POST', `/api/desktop/apps/${C}/reach/request`, { sessionId: 's1', note: 'please press 5' });
    ok(rq.status === 200 && rq.j.delivered === 'next-turn' && rq.j.granted === true, 'D3: "Ask alpha to take control" GRANTS the calculator back to alpha (by:request) and rides its next turn (free)');
    const rw = await api('POST', `/api/desktop/apps/${C}/reach/request`, { sessionId: 's1', wake: true });
    ok(rw.status === 200 && rw.j.delivered === 'next-turn' && rw.j.whyCode === 'no_lane' && !/budget|hour-cap/.test(rw.j.why), `D3 "wake it now" at an owner cap of 0 (lane owner-press-attended): the press is ATTENDED — the cap does not refuse it (r1 left this heavy leg asserting the refusal); with no live inbox the request falls to the next turn, said — "${rw.j && rw.j.why}"`);
    deliver.flush();
    const st = JSON.parse(fs.readFileSync(path.join(dataDir, 'msg-stash.json'), 'utf8'));
    ok(gateOf(Array.isArray(st['conv-a'])) && st['conv-a'].length === 2 && gateOf(st['conv-a'].every((e) => e.source === 'window-request' && e.fromName === 'The user (Desktop apps)' && e.text.includes(`handle ${C}`))) && verdictOf(/please press 5/.test(st['conv-a'][0].text)), 'both ride alpha\'s next turn on the ladder\'s stash (source window-request, the handle, the user\'s line)');
    const ar = require('../src/agent-routes.js').renderMsgStash(st['conv-a']);
    ok(gateOf(/a window request is answered by acting on the window/.test(ar.text)) && !/vibespace-msg send/.test(ar.text) && verdictOf(ar.text.includes('please press 5')), 'the next injection renders them as a block with the window hint (never the agent-message hint)');
    // ── D4: Chrome shared at LAUNCH in tree mode: the page's tree, click @ref, type, scroll ──
    if (!chromeBin) skip('google-chrome is not installed — the D4 browser legs need it');
    else {
      const PAGE = '<!doctype html><title>lane e</title><body style="height:3000px"><button onclick="n=(window.n||0)+1;window.n=n;document.getElementById(\'o\').textContent=\'pressed \'+n">Press me</button><p id=o>none</p><label for=t>Your name</label><input id=t oninput="document.getElementById(\'o2\').textContent=\'typed \'+this.value"><p id=o2>untyped</p><p id=o3>unscrolled</p><script>addEventListener(\'scroll\',()=>{document.getElementById(\'o3\').textContent=\'scrolled \'+Math.round(scrollY)})</script></body>';
      const pageSrv = http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(PAGE); });
      await new Promise((r) => pageSrv.listen(0, '127.0.0.1', r));
      const URL0 = `http://127.0.0.1:${pageSrv.address().port}/`;
      const ch = await launch({ appId: 'vs-chrome', dpr: 1, uiScale: 1, url: URL0, share: { principals: [{ kind: 'session', id: 's2', name: 'beta' }], mode: 'tree' } });
      // int346: lane grants-unify — a conversation is named by its conversation id in the ONE grants store (no harness prefix;
      // its test-desktop-app-window says so) — the share row reads back `conv-b`
      ok(gateOf(ch.ready) && gateOf(ch.reach) && ch.reach.mode === 'tree' && gateOf(ch.reach.rows.some((r) => r.principal.id === 'conv-b')) && verdictOf(ch.rec.args.includes('--force-renderer-accessibility')), 'D2 before launch + D4: the user launches Chrome SHARED with beta in tree mode — its argv carries --force-renderer-accessibility', ch.err);
      const H = ch.id;
      const ac = await cli('vsst_bbbb', 'attach', H);
      ok(ac.code === 0 && gateOf(/\[the user's browser\]|the user's own browser/.test(ac.out + (await cli('vsst_bbbb', 'list')).out)) && verdictOf(/mode: tree/.test(ac.out)), 'beta attaches the user\'s browser like any app (marked as the user\'s browser), mode tree');
      let pj = null;
      const t0 = Date.now();
      await until(async () => { const r = await cli('vsst_bbbb', 'snapshot', H, '--json', '--budget', '3000'); try { pj = JSON.parse(r.out); } catch { pj = null; } return !!(pj && pj.nodes.some((n) => n.name === 'Press me')); }, 25000, 700);
      const press = pj && pj.nodes.find((n) => n.name === 'Press me');
      ok(!!press && verdictOf(press.actions.includes('press')), `THE MEASUREMENT: a snapshot of the Chrome desktop app reaches the PAGE — ${pj && pj.nodes.length} nodes (census Action ${pj && pj.census.action}, EditableText ${pj && pj.census.editableText}), the button "Press me" [${press && press.actions.join(' ')}] ${Date.now() - t0} ms after attach`);
      const cp = press ? await cli('vsst_bbbb', 'click', H, press.ref) : { code: -1 };
      let pressed = null;
      await until(async () => { pressed = textOf(await tree(H), /^pressed 1$/); return !!pressed; }, 5000, 250);
      ok(cp.code === 0 && !!pressed, 'click @ref on the page button runs its own `press` — the page reads "pressed 1" (read back from its tree)');
      ok(verdictOf(await viewer(H)), 'the user opens the browser window');
      const snapE = await cli('vsst_bbbb', 'snapshot', H, '--json', '--budget', '3000');
      let ej = null; try { ej = JSON.parse(snapE.out); } catch { }
      const entry = ej && ej.nodes.find((n) => n.role === 'entry' && n.name === 'Your name');
      const tp = entry ? await cli('vsst_bbbb', 'type', H, 'xyz', entry.ref) : { code: -1, err: 'no entry' };
      let typedP = null;
      await until(async () => { typedP = textOf(await tree(H), /^typed xyz$/); return !!typedP; }, 6000, 250);
      ok(gateOf(entry) && !entry.editable && tp.code === 0 && gateOf(/as keys into @e\d+ \(focused through the tree\)/.test(tp.out)) && !!typedP, 'type @ref into the page field (editable, no EditableText — Chromium) focuses it through the tree and types keys — the page reads "typed xyz"', tp.err);
      const sc = await cli('vsst_bbbb', 'scroll', H, 'down', '--by', '5');
      let scrolled = null;
      await until(async () => { scrolled = textOf(await tree(H), /^scrolled \d+$/); return !!scrolled; }, 5000, 250);
      ok(sc.code === 0 && gateOf(scrolled) && Number(String(scrolled.text || scrolled.name).split(' ')[1]) >= 500, `\`scroll down --by 5\` scrolls the page (${scrolled && (scrolled.text || scrolled.name)})`);
      // THE CONTROL: the same browser launched WITHOUT the switch (an ad-hoc command — no browser row, so no a11y flag)
      const ctl = await launch({ exec: chromeBin, args: [`--user-data-dir=${path.join(HOME, 'chrome-ctl')}`, '--no-first-run', '--no-default-browser-check', '--password-store=basic', ...NET, URL0], dpr: 1, uiScale: 1, share: { principals: [{ kind: 'session', id: 's2' }], mode: 'auto' } });
      const acl = ctl.ready ? await cli('vsst_bbbb', 'attach', ctl.id) : { code: -1, out: '', err: JSON.stringify(ctl.err) };
      let cj = null;
      await sleep(3000);
      const sn = ctl.ready ? await cli('vsst_bbbb', 'snapshot', ctl.id) : { code: -1, err: '' };
      // WHY auto says pixels without the switch is a fact of the Chrome major AND of the launch env (the .197 integration +
      // the .197 heavy red, MEASURED): ≤ 153 puts its application on the bus with a CLOSED tree either way; 154
      // (154.0.8037.57) is not on the bus at all without an accessibility env, and registers a CLOSED 4-node tree when
      // the shell's a11y env reaches the launch (QT_ACCESSIBILITY=1 / GTK_MODULES on this box — the .197 gate's two runs
      // read "closed", the integrator's `env -i` runs "no accessibility tree"). EVERY reason observed per major is a row;
      // the assertion accepts any row (the substance: PIXELS, no page) and SAYS which one was seen; the child scrubs
      // A11Y_ENV so the first row is the one expected here. An unmeasured major is RED, naming the measurement to take.
      const CLOSED = /mode: auto → pixels — its accessibility tree is closed/, ABSENT = /mode: auto → pixels — no accessibility tree/;
      const CTL_WHY = {
        153: [{ re: CLOSED, when: 'a closed tree (153 registers with or without an a11y env)' }],
        154: [{ re: ABSENT, when: 'not on the bus (no a11y env in the launch — the scrubbed child)' }, { re: CLOSED, when: 'a closed 4-node tree (an a11y env reached the launch)' }],
        // 158 (158.0.8127.36, the first test machine's Chrome since 2026-11-25): OBSERVED 2026-11-26 in the candidate of 2.369.420's
        // desktop read, the scrubbed child — «mode: auto → pixels — no accessibility tree — pixel mode» (主开发 r4769, lane bl-windows)
        158: [{ re: ABSENT, when: 'not on the bus (no a11y env in the launch — the scrubbed child; observed on 158.0.8127.36)' }],
        // 159 (159.0.8154.58, the first test machine's Chrome on 2026-12-15): OBSERVED 2026-12-15 in the kit's read of this suite at its
        // blob 8f56be68ed7b (run caccc97df-20261215223216-box), the scrubbed child — «mode: auto → pixels — no accessibility tree — pixel
        // mode» (主开发 r12751, lane bl-tests-a)
        159: [{ re: ABSENT, when: 'not on the bus (no a11y env in the launch — the scrubbed child; observed on 159.0.8154.58)' }],
      };
      let chromeMajor = null; try { chromeMajor = Number((/(\d+)\./.exec(execFileSync(chromeBin, [...CHROME_QUIET, ...CHROME_STORE, '--version'], { env: driverEnv(withoutVendorKeys(Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('AGENT_BROWSER_') && !k.startsWith('VIBESPACE_') && k !== 'WAYLAND_DISPLAY'))), { roots: [dir], tmp: ownTmp(dir) }), encoding: 'utf8', timeout: 10000 })) || [])[1]) || null; } catch { chromeMajor = null; }
      const rows = CTL_WHY[chromeMajor] || [];
      const seen = rows.find((r) => r.re.test(acl.out)) || null;
      const modeLine = (acl.out.match(/mode: .*/) || [''])[0];
      const a11yCarried = A11Y_ENV.filter((k) => process.env[k] !== undefined);
      ok(rows.length > 0, `Chrome ${chromeMajor}: why a switch-less launch reads as pixels is a MEASURED row (${rows.length ? rows.length + ' observed reason(s)' : 'none — launch it without the switch and record the mode line'})`);
      ok(a11yCarried.length === 0, `the control's launch carries no accessibility env of the shell's (${A11Y_ENV.join(' / ')} all unset in the child) — the reason is the code's, not the caller's shell`, a11yCarried.join(', '));
      ok(gateOf(ctl.ready) && !ctl.rec.args.includes('--force-renderer-accessibility') && !(ctl.rec.env && ctl.rec.env.ACCESSIBILITY_ENABLED) && !!seen && sn.code === 1 && verdictOf(/mode_pixels/.test(sn.err)), `NEGATIVE CONTROL: Chrome launched WITHOUT the switch exposes no page — auto resolves to pixels and a snapshot is refused; Chrome ${chromeMajor}'s reason seen: ${seen ? seen.when : `NOT A MEASURED ROW — "${modeLine}"`}`, JSON.stringify({ modeLine, rows: rows.map((r) => r.when), snapshot: (sn.err || '').slice(0, 200) }));
      void cj;
      pageSrv.close();
    }
  } catch (e) { ok(false, `lane E threw: ${e && e.stack}`); }
  finally {
    await endKids();   // r7311: SIGTERM first, then the viewer's own display files
    for (const r of keeper.listApps()) { try { await keeper.stop(r.id); } catch { } }
    try { wired.shutdown(); } catch { }
    keeper.shutdown();
    await new Promise((r) => srv.close(r));
  }
}


// ─────────────────────────────────────────────────────────────────────────────
/** §3 itself — run ONLY in its child (`--sec3-child`), on the private session bus its parent started */
async function section3() {
  // the accessibility bus ON THE PRIVATE SESSION BUS, started by this child (the parent named the launcher it found)
  if (process.env.VS_A11Y_LAUNCHER) { const l = spawn(process.env.VS_A11Y_LAUNCHER, ['--launch-immediately'], { env: process.env, stdio: 'ignore', detached: true }); children.add(l); a11yLauncher = l; }
  {
  const base = { ...process.env };
  const py = await run('python3', ['-c', "import gi; gi.require_version('Atspi','2.0'); gi.require_version('Gtk','3.0'); from gi.repository import Atspi, Gtk; print('ok')"], base, 20000);
  const facts = await D.hostFacts({});
  const a11y = py.err ? null : await WT.probeA11y({ env: base, wallMs: 10000 });
  const python = D.binOnPath('python3', { env: base });
  const fixture = path.join(REPO, 'scripts', 'fixtures', 'window-target-app.py');
  if (py.err) skip(`python3 gi Atspi/Gtk not importable: ${(py.stderr || py.err.message).trim().split('\n').pop()}`);
  else if (!facts.bins.Xvfb || !facts.bins.x11vnc) skip(`Xvfb (${!!facts.bins.Xvfb}) and x11vnc (${!!facts.bins.x11vnc}) are both needed for the keeper's vnc-display rung`);
  else if (!base.DBUS_SESSION_BUS_ADDRESS && !base.XDG_RUNTIME_DIR) skip('no session bus in this environment — the a11y bus is unreachable');
  else if (!a11y || !a11y.ok) skip(`the accessibility bus did not answer: ${a11y && a11y.why}`);
  else {
    console.log(`  a11y probe: ${a11y.apps} apps on the bus in ${a11y.ms} ms; backends: Xvfb ${facts.bins.Xvfb}, x11vnc ${facts.bins.x11vnc}`);
    const dataDir = path.join(process.env.HOME, 'real'); fs.mkdirSync(dataDir, { recursive: true });   // r12733 (w4): under the parent's run folder (its HOME), where the parent reads the keeper's records after this child
    const K = require('../src/server/desktop-app-keeper.js');
    const bcasts = [];
    // AN EXEC IS A HUMAN'S (design-desktop-apps §5, engine 2026-09-21): an agent opens a
    // REGISTRY app by id, so the fixture is a registry ROW of this keeper — `open --exec`
    // is the refusal test-window-targets pins, not the way in.
    const registryRows = [{ id: 'vs-window-fixture', label: 'vs window fixture', exec: python, args: [fixture], category: 'test' }];
    // P8-2: xpra wins the default ladder when installed; this leg drives the RFB bridge (Watch drops a KeyEvent), so it pins vnc-display through the instance preference
    const keeper = K.create({ dataDir, env: () => ({ ...base }), broadcast: (m) => bcasts.push(m), serverSetting: (key) => (key === 'desktop.backendPrefs' ? 'vnc-display, xpra, desktop-singleton' : undefined), registryRows, log: { log() { }, warn() { }, error() { } } });
    keepers.push(keeper);
    try {   // r12733 (w4): the keeper's apps ended on every road of this child — a throw too
    await keeper.adoptAll(); keeper.start();
    const sessions = new Map([['s1', { agentToken: 'vsst_aaaa', _browserKey: 'bk-11111111', name: 'alpha', backendSessionId: 'conv-1' }], ['s2', { agentToken: 'vsst_bbbb', _browserKey: 'bk-22222222', name: 'beta', backendSessionId: 'conv-2' }]]);
    const delivered = [];
    const announcer = HB.create({ keeper: null, deliver: { deliverToConversation: async (cid, text, opts) => { delivered.push({ cid, text, opts }); return { ok: true }; } }, serverSetting: () => undefined, activeSessions: sessions, log: { log() { }, warn() { } } });
    const express = require('express');
    const app = express();
    app.use(express.json());
    // B-47aa U1 (r6256 M6 (b)): a stand-in vault holding ONE made-up value (long: it types for seconds), handed to the wiring as the
    // hub hands its own — the window fill exists only with a vault
    // (148 characters: typed for seconds at the 12 ms pace, AND read back whole — the snapshot cuts a node's name at 200, and the
    // fixture's echo label is «entry '» + the value + «'»: 156 here; r6361 — 204 characters made the read itself cut, 212 > 200)
    const FILL = { entry: 'secret:fixture-licence', value: 'LIC-' + 'Q7x2Mz9K'.repeat(18), stash: [] };
    FILL.vault = { secretGet: (name) => (name === FILL.entry ? { ok: true, value: Buffer.from(FILL.value, 'utf8') } : { ok: true, value: null }), noteUse: () => ({ receipt: null }) };
    FILL.totp = { view: () => ({ ok: false, code: 'not_found' }) };
    FILL.todos = { add: () => ({ id: 'fx1' }), get: () => ({ status: 'open' }), setStatus() { }, onStatus() { return () => { }; } };
    const wired = WIRING.install({ app, auth: { requestAuthed: () => true }, vnc: { port: 0 }, keeper, DESKTOP_SINGLETON_ID: 'desktop-singleton', dataDir, env: () => ({ ...base }), activeSessions: () => sessions, serverSetting: () => undefined, broadcast: (m) => bcasts.push(m), browserHandback: announcer, deliver: { stashFor: (cid, env) => { FILL.stash.push({ cid, text: env.text }); return { stored: true }; } }, vault: FILL.vault, vaultTotp: FILL.totp, userTodos: FILL.todos, sessionStatusKey: () => 'key-s1', log: { log() { }, warn() { } } });
    ok(wired.announced === true && gateOf(wired.windowEngine) && verdictOf(wired.desktopStream), 'the wiring composes the engine, the bridge and the announcer\'s window seam');
    const srv = http.createServer(app);
    srv.on('upgrade', (req, socket, head) => { const id = wired.desktopStream.upgradeId(req.url.split('?')[0]); if (!id) { socket.destroy(); return; } wired.desktopStream.handleUpgrade(req, socket, head, id); });
    const port = await freePort();
    await new Promise((r) => srv.listen(port, '127.0.0.1', r));
    const API = `http://127.0.0.1:${port}`;
    const cli = (token, ...args) => new Promise((res) => { const c = spawn(process.execPath, [path.join(REPO, 'data', 'bin', 'vibespace-window'), ...args], { env: { ...base, VIBESPACE_API: API, VIBESPACE_SESSION_TOKEN: token }, stdio: ['ignore', 'pipe', 'pipe'] }); let out = '', err = ''; c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { err += d; }); c.on('close', (code) => res({ code, out, err })); });
    const api = async (method, p, body) => { const r = await fetch(API + p, { method, headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), 'Sec-Fetch-Site': 'same-origin' }, body: body ? JSON.stringify(body) : undefined }); let j = null; try { j = await r.json(); } catch { } return { status: r.status, j }; };   // r2: the person's own page (the door mints the PRESS)
    const engine = wired.windowEngine;
    const f1 = engine.factsForToken('vsst_aaaa');
    // the agent (session 1) opens the fixture through the CLI
    const refused = await cli('vsst_aaaa', 'open', '--exec', python, '--args', fixture, '--json');
    ok(refused.code !== 0 && verdictOf(/exec_is_human/.test(refused.err)), `open --exec is refused by the CLI itself, exec_is_human (${refused.err.trim().split('\n').pop().slice(0, 80)})`);
    const opened = await cli('vsst_aaaa', 'open', 'vs-window-fixture', '--title', 'vs window fixture', '--json');
    let handle = null; try { handle = JSON.parse(opened.out).handle; } catch { }
    ok(opened.code === 0 && gateOf(handle) && verdictOf(/^da-/.test(handle)), `vibespace-window open (as a child process) starts the fixture through the keeper and answers a handle (${handle}) — ${opened.err.trim().split('\n').pop() || 'no stderr'}`);
    if (!handle) { console.log(opened.out, opened.err); }
    else {
      const ready = await until(() => { const r = keeper.get(handle); return r && r.state === 'ready'; }, 30000, 200);
      const rec = keeper.get(handle);
      ok(gateOf(ready) && rec.backend === 'vnc-display', `the keeper brings it up on ${rec && rec.display} via ${rec && rec.via} (state ${rec && rec.state})`);
      // wait for the app on the a11y bus, then snapshot through the CLI
      let snap = null;
      const onBus = await until(async () => { const r = await cli('vsst_aaaa', 'snapshot', handle, '--json'); if (r.code === 0) { try { const j = JSON.parse(r.out); if (j.nodes && j.nodes.length) { snap = j; return true; } } catch { } } return false; }, 30000, 500);
      ok(gateOf(onBus) && gateOf(snap) && snap.census.nodes > 5, `snapshot through the CLI: ${snap && snap.census.nodes} nodes from the real tree (Action ${snap && snap.census.action}, EditableText ${snap && snap.census.editableText})`);
      // r2305 (line 392's own word on the REAL helper): a walk the traversal deadline cuts says «deadline» — the real helper on the
      // real (private) bus over the real fixture, a 1 ms wall (the desktop's application list alone takes longer), its words naming it
      if (onBus && snap && Array.isArray(snap.apps) && snap.apps.length) {
        const dl = await WT.runHelper({ op: 'snapshot', pids: snap.apps.map((a) => a.pid), budget: 600, wallMs: 1 }, { env: base });
        const dlSays = WT.truncationSays(dl);
        ok(!!dl && dl.ok === true && dl.truncated === true && JSON.stringify(dl.truncatedBy) === JSON.stringify(['deadline']) && gateOf(/traversal deadline/.test(dlSays || '')) && !/budget/.test(dlSays || ''),
          `line 392 on the REAL helper: a walk the traversal deadline cuts (a 1 ms wall) says «deadline», never the budget — ${dlSays}`, dl && dl.ok ? { by: dl.truncatedBy, nodes: (dl.nodes || []).length } : dl);
      }
      const listed = await cli('vsst_aaaa', 'list');
      ok(listed.code === 0 && gateOf(listed.out.includes(`* ${handle}`)) && gateOf(/held by me/.test(listed.out)) && gateOf(/only windows the user shared with you \(or you opened\)/.test(listed.out)) && verdictOf(/because you opened it/.test(listed.out)), 'list marks the window as held by me, says it reaches me because I opened it, and states the scope');
      const countBtn = snap && snap.nodes.find((n) => n.role === 'push button' || n.role === 'button') && snap.nodes.find((n) => (n.role === 'push button' || n.role === 'button') && n.name === 'Count');
      const countLabel = () => snap && snap.nodes.find((n) => n.role === 'label' && /^count \d+/.test(n.name || ''));
      ok(!!countBtn && gateOf(countBtn.actions) && countBtn.actions.length > 0 && gateOf(countLabel()) && countLabel().name === 'count 0', 'the Count button (with Action) and the count label are in the snapshot');
      if (countBtn) {
        const clicked = await cli('vsst_aaaa', 'click', handle, countBtn.ref);
        const again = await cli('vsst_aaaa', 'snapshot', handle, '--json');
        try { snap = JSON.parse(again.out); } catch { }
        ok(clicked.code === 0 && gateOf(/click/.test(clicked.out)) && gateOf(countLabel()) && countLabel().name === 'count 1', `click @ref through the CLI changed the app's state, read back from ITS OWN tree (${countLabel() && countLabel().name})`);
      }
      // lane E (D1): the window the agent OPENED is shared with IT only — the second session does not even see it
      const hid2 = await cli('vsst_bbbb', 'attach', handle);
      const hidList = await cli('vsst_bbbb', 'list');
      ok(hid2.code === 1 && gateOf(/not_exposed/.test(hid2.err)) && hidList.code === 0 && !hidList.out.includes(handle) && verdictOf(/no window is shared with you/.test(hidList.out)), 'lane E: a SECOND session cannot see the window the first one opened (not listed, attach ⇒ not_exposed) — the opener\'s self-open share reaches only itself');
      ok((await api('POST', `/api/desktop/apps/${handle}/reach`, { principal: { kind: 'session', id: 's2' } })).status === 200, 'the user shares it with the second session (POST …/reach)');
      // the second session is refused by the lease — attach and act alike, typed, exit 1
      const at2 = await cli('vsst_bbbb', 'attach', handle);
      ok(at2.code === 1 && gateOf(/window_leased/.test(at2.err)) && gateOf(/alpha/.test(at2.err)) && verdictOf(/one holder per window/.test(at2.err)), 'a SECOND session\'s attach is refused window_leased naming the holder (exit 1)');
      const act2 = await cli('vsst_bbbb', 'click', handle, countBtn ? countBtn.ref : '@e1');
      ok(act2.code === 1 && verdictOf(/not_attached/.test(act2.err)), 'and its click is refused not_attached — two agents never fight one pointer');
      const snap2 = await cli('vsst_bbbb', 'snapshot', handle);
      ok(snap2.code === 1 && verdictOf(/not_attached/.test(snap2.err)), 'nor may it read the tree');
      // the user's live view on the REAL bridge: a viewer in Watch sends 'a' — the key witness stays "key none"
      const WebSocket = require('ws');
      const keyLabel = async () => { const r = await cli('vsst_aaaa', 'snapshot', handle, '--json'); try { const j = JSON.parse(r.out); const n = j.nodes.find((x) => x.role === 'label' && /^key /.test(x.name || '')); return n ? n.name : null; } catch { return null; } };
      const viewerId = 'wl-user1';
      const rfb = await new Promise((resolve, reject) => {
        const ws = new WebSocket(`ws://127.0.0.1:${port}/api/desktop/${handle}/stream?viewer=${viewerId}`);
        let buf = Buffer.alloc(0), phase = 'version';
        const st = { ws, ready: false };
        ws.on('error', reject);
        ws.on('message', (m) => {
          buf = Buffer.concat([buf, Buffer.from(m)]);
          for (;;) {
            if (phase === 'version') { if (buf.length < 12) return; buf = buf.subarray(12); ws.send(Buffer.from('RFB 003.008\n')); phase = 'security'; }
            else if (phase === 'security') { if (buf.length < 1) return; const n = buf[0]; if (n === 0) { reject(new Error('server refused: ' + buf.subarray(5).toString())); return; } if (buf.length < 1 + n) return; const types = [...buf.subarray(1, 1 + n)]; buf = buf.subarray(1 + n); if (!types.includes(1)) { reject(new Error('no None security type: ' + types)); return; } ws.send(Buffer.from([1])); phase = 'result'; }
            else if (phase === 'result') { if (buf.length < 4) return; const r = buf.readUInt32BE(0); buf = buf.subarray(4); if (r !== 0) { reject(new Error('security result ' + r)); return; } ws.send(Buffer.from([1])); phase = 'serverinit'; }
            else if (phase === 'serverinit') { if (buf.length < 24) return; const nl = buf.readUInt32BE(20); if (buf.length < 24 + nl) return; buf = buf.subarray(24 + nl); phase = 'done'; st.ready = true; resolve(st); }
            else { buf = Buffer.alloc(0); return; }
          }
        });
        setTimeout(() => reject(new Error('RFB handshake did not finish in 8 s')), 8000);
      }).catch((e) => ({ error: e.message }));
      ok(gateOf(rfb) && !rfb.error, `a viewer completes the RFB handshake with the keeper's x11vnc through the bridge${rfb && rfb.error ? ' — ' + rfb.error : ''}`);
      if (rfb && !rfb.error) {
        const pressA = () => { rfb.ws.send(Buffer.concat([PTR(60, 60), KEY_DOWN, KEY_UP])); };
        ok((await keyLabel()) === 'key none', 'before anything: the fixture\'s key witness reads "key none"');
        pressA(); await sleep(600);
        ok((await keyLabel()) === 'key none', 'in Watch the viewer\'s pointer move + KeyEvent \'a\' are dropped by the bridge: the witness still reads "key none" (the agent is driving)');
        // the user takes over through the desktop route (the live view's Take over)
        const lease0 = await api('GET', `/api/desktop/apps/${handle}/lease`);
        ok(lease0.status === 200 && gateOf(lease0.j.lease) && lease0.j.lease.sessionId === 's1' && lease0.j.lease.input === 'agent' && lease0.j.origin === 'vibespace', 'GET …/lease says the agent holds it (input agent, origin vibespace)');
        const tk = await api('POST', `/api/desktop/apps/${handle}/takeover`, { viewerId });
        ok(tk.status === 200 && gateOf(tk.j.ok) && tk.j.lease.input === 'user' && gateOf(/^tk-[0-9a-f]{16}$/.test(tk.j.lease.takenBy.tag)) && !JSON.stringify(tk.j.lease).includes(viewerId), 'POST …/takeover flips the lease to the user and answers the taker its OPAQUE tag — the viewer id is not in the lease');
        ok(verdictOf(bcasts.some((m) => m.type === 'window-leases-updated' && m.leases.some((l) => l.handle === handle && l.input === 'user'))), 'window-leases-updated was broadcast with input user');
        ok(!bcasts.some((m) => m.type === 'window-leases-updated' && JSON.stringify(m).includes(viewerId)) && verdictOf(bcasts.some((m) => m.type === 'window-leases-updated' && m.leases.some((l) => l.handle === handle && l.takenBy && /^tk-/.test(l.takenBy.tag)))), 'the broadcast names the takeover by its tag and carries the viewer id (the socket\'s secret) NOWHERE — another client cannot drive or hand back with it');
        const pausedClick = await cli('vsst_aaaa', 'click', handle, countBtn ? countBtn.ref : '@e1');
        ok(pausedClick.code === 1 && gateOf(/window_paused/.test(pausedClick.err)) && verdictOf(/do NOT retry/.test(pausedClick.err)), 'the agent\'s click is refused window_paused (exit 1, "do NOT retry") — nothing was injected');
        const pausedKey = await cli('vsst_aaaa', 'key', handle, 'ctrl+s');
        ok(pausedKey.code === 1 && verdictOf(/window_paused/.test(pausedKey.err)), 'a chord too: §6.6 — a takeover stops injection of every kind');
        ok((await api('POST', `/api/desktop/apps/${handle}/takeover`, { viewerId: 'wl-other' })).j.code === 'held', 'another viewer is refused held (409) while this one drives');
        pressA(); await sleep(800);
        const afterKey = await (async () => { const r = await fetch(API + '/api/agent/window/snapshot', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer vsst_aaaa' }, body: JSON.stringify({ handle }) }); return r.status; })();
        ok(afterKey === 409, 'the agent cannot even snapshot while the user drives (409 window_paused)');
        const hb = await api('POST', `/api/desktop/apps/${handle}/handback`, { viewerId });
        ok(hb.status === 200 && gateOf(hb.j.ok) && hb.j.cause === 'explicit' && hb.j.byHolder === true && hb.j.lease.input === 'agent', 'POST …/handback returns it to the agent (explicit, by the holder)');
        ok((await keyLabel()) === 'key a', 'the \'a\' the user sent WHILE driving landed: the witness reads "key a" (their input relayed only while they held the window)');
        await sleep(50);
        ok(delivered.length === 1 && delivered[0].cid === 'conv-1' && delivered[0].opts.spendReason === 'browser-handback' && gateOf(/the "vs window fixture" window back to you/.test(delivered[0].text)) && verdictOf(delivered[0].text.includes(`vibespace-window snapshot ${handle}`)), 'the explicit handback was announced into the holder\'s conversation through the ONE ladder, with the window text');
        const snapHb = await cli('vsst_aaaa', 'snapshot', handle, '--json');
        let btn2 = null; try { snap = JSON.parse(snapHb.out); btn2 = snap.nodes.find((n) => (n.role === 'push button' || n.role === 'button') && n.name === 'Count'); } catch { }
        const afterHb = btn2 ? await cli('vsst_aaaa', 'click', handle, btn2.ref) : { code: -1, err: 'no Count button after the handback snapshot' };
        const snapHb2 = await cli('vsst_aaaa', 'snapshot', handle, '--json');
        try { snap = JSON.parse(snapHb2.out); } catch { }
        ok(snapHb.code === 0 && afterHb.code === 0 && gateOf(countLabel()) && countLabel().name === 'count 2', `after the handback the agent snapshots and clicks again (${countLabel() && countLabel().name}) — the window is theirs once more`);
        const w = await cli('vsst_aaaa', 'watch', handle);
        ok(w.code === 0 && gateOf(/window-live/.test(w.out)) && gateOf(/origin vibespace/.test(w.out)) && verdictOf(/Take over/.test(w.out)), 'watch names the window-live form, the origin and the three moves');
        rfb.ws.close();
      }
      // B-47aa U1 (主开发 r6256 M6 (b); r6361: AFTER the key-witness legs — its typing reaches the fixture's key witness): ONE REAL FILL on the real display — a made-up value from the stand-in vault, typed by the
      // PERSON's press (the panel's own door, the page's press) into the fixture's entry; the typer's ARGUMENT LIST and ENVIRONMENT
      // read WHILE it runs (the value types for seconds); the box's text read back from the app's own tree after Done
      {
        const entryNode = snap && snap.nodes.find((n) => n.role === 'entry' || n.role === 'text');
        const echo = () => snap && snap.nodes.find((n) => n.role === 'label' && /^entry /.test(n.name || ''));
        // the person's click into the box, stood in for test-side: the entry's own keyboard focus taken through the accessibility
        // bus (Component.grab_focus on the fixture's text field — the window itself holds the display's focus, maximised by the keeper)
        const pidsF = JSON.stringify(keeper.sessionPids(keeper.get(handle)));
        const grab = `import gi\ngi.require_version('Atspi','2.0')\nfrom gi.repository import Atspi\npids=set(${pidsF})\ndef walk(a,d):\n  if a is None or d>40: return None\n  try:\n    if a.get_role_name() in ('text','entry') and a.get_process_id() in pids: return a\n  except Exception: return None\n  for i in range(a.get_child_count()):\n    r=walk(a.get_child_at_index(i),d+1)\n    if r is not None: return r\n  return None\nfound=None\ndt=Atspi.get_desktop(0)\nfor i in range(dt.get_child_count()):\n  ap=dt.get_child_at_index(i)\n  if ap is not None and ap.get_process_id() in pids:\n    found=walk(ap,0)\n    if found is not None: break\nprint('none' if found is None else ('ok' if Atspi.Component.grab_focus(found.get_component_iface()) else 'refused'))\n`;
        const fpy = entryNode ? await run('python3', ['-c', grab], base, 20000) : { err: new Error('no entry in the snapshot'), stdout: '', stderr: '' };
        const focus = { code: !fpy.err && fpy.stdout.trim() === 'ok' ? 0 : 1, err: fpy.err ? String(fpy.stderr || fpy.err.message) : fpy.stdout };
        // GTK moves the focus on its own main loop: waited for by the entry's own state in the tree (never a sleep)
        const focused = focus.code === 0 && await until(async () => { const r = await cli('vsst_aaaa', 'snapshot', handle, '--json'); try { const j = JSON.parse(r.out); const n = j.nodes.find((x) => x.ref === entryNode.ref || (x.role === entryNode.role && x.path && entryNode.path && x.path.join() === entryNode.path.join())); return !!n && Array.isArray(n.states) && n.states.includes('focused'); } catch { return false; } }, 10000, 200);
        const asked = await cli('vsst_aaaa', 'fill-ask', handle, '--row', `${FILL.entry}/value`, '--why', 'the fixture asks for a licence', '--json');
        let purpose = null; try { purpose = JSON.parse(asked.out).purpose; } catch { }
        // r6473: the eighth's own red on the real road — the same press WITHOUT the fill id (a page that sends none) is refused by its
        // own name and types nothing (its answer comes after any typing would have ended: the row still waiting proves none ran)
        const bareP = await api('POST', `/api/desktop/apps/${handle}/fill/press`, { row: 'r1' });
        const bareView = await api('GET', `/api/desktop/apps/${handle}/fill`);
        const bareRow = bareView.j && bareView.j.fill && Array.isArray(bareView.j.fill.rows) ? bareView.j.fill.rows[0] : null;
        ok(asked.code === 0 && !!purpose && bareP.status === 409 && !!bareP.j && bareP.j.code === 'fill_changed' && !!bareRow && bareRow.state === 'waiting',
          'r6462 on the real road: a press naming no fill is refused by its own name (409 fill_changed) and nothing is typed — the row still waiting; the box\'s whole read-back below holds the value once',
          { asked: asked.code, purpose, status: bareP.status, code: bareP.j && bareP.j.code, row: bareRow && bareRow.state });
        const pressP = api('POST', `/api/desktop/apps/${handle}/fill/press`, { row: 'r1', fill: purpose });   // r6462: the press names the fill the page shows — the purpose the ask returned
        let seen = null;
        const running = await until(() => {
          // 主开发 r12733 (w3): this process's OWN children, by the kernel's list of each of its threads' children — never a walk of the
          // machine's process table
          const mine = []; try { for (const t of fs.readdirSync(`/proc/${process.pid}/task`)) { try { mine.push(...fs.readFileSync(`/proc/${process.pid}/task/${t}/children`, 'utf8').trim().split(/\s+/).filter(Boolean)); } catch { } } } catch { return false; }
          for (const c of mine) {
            let argv = []; try { argv = fs.readFileSync(`/proc/${c}/cmdline`, 'utf8').split('\0'); } catch { continue; }
            if (!/xdotool/.test(argv.join(' ')) || !argv.includes('type')) continue;
            try { seen = { argv, env: fs.readFileSync(`/proc/${c}/environ`, 'utf8') }; } catch { seen = null; }
            return !!seen;
          }
          return false;
        }, 10000, 20);
        const pr = await pressP;
        const paused = await cli('vsst_aaaa', 'snapshot', handle);   // the row typed, the fill not ended: the span still stands
        const done = await api('POST', `/api/desktop/apps/${handle}/fill/done`, { how: 'done', fill: purpose });
        const back = await cli('vsst_aaaa', 'snapshot', handle, '--json');
        try { snap = JSON.parse(back.out); } catch { }
        const status = purpose ? await cli('vsst_aaaa', 'fill-status', purpose) : { code: -1, out: '' };
        const row = pr.j && pr.j.result;
        // r6361: the box's text read back WHOLE — the fixture's echo «entry '<text>'» as the tree names it (a name is cut at 200: a
        // read at that bound is named as cut, never compared as whole); both lengths and the first place they differ are printed
        const read = echo() ? echo().name : null;
        const got = read && read.startsWith("entry '") && read.endsWith("'") ? read.slice(7, -1) : null;
        const firstDiff = got == null ? null : (() => { const n = Math.max(got.length, FILL.value.length); for (let i = 0; i < n; i++) if (got[i] !== FILL.value[i]) return { at: i, want: FILL.value[i] ?? null, got: got[i] ?? null }; return null; })();
        const readBack = { want: FILL.value.length, got: got == null ? null : got.length, readLen: read == null ? null : read.length, cutByTheRead: !!read && read.length >= 200, firstDiff };
        ok(focus.code === 0 && gateOf(focused) && asked.code === 0 && !!purpose && gateOf(running) && !!seen && gateOf(seen.argv.includes('--file')) && seen.argv[seen.argv.indexOf('--file') + 1] === '-' && !seen.argv.some((a) => a.includes(FILL.value)) && !seen.env.includes(FILL.value) && pr.status === 200 && !!row && row.state === 'typed' && paused.code === 1 && gateOf(/window_paused/.test(paused.err)) && done.status === 200 && back.code === 0 && got === FILL.value && !readBack.cutByTheRead && gateOf(/typed 1 row/.test(status.out)) && FILL.stash.length === 1,
          `r6256 M6 (b): ONE REAL FILL — the person's press typed a made-up value into the fixture's entry on its own Xvfb: the typer ran \`type … --file -\` with NO value in its argument list or environment (read while it ran), the agent paused until Done, the box's text read back whole from the app's tree, ONE sentence (1 row)`,
          { focus: [focus.code, (focus.err || '').trim().split('\n').pop()], focused, asked: asked.code, purpose, running, argv: seen && seen.argv, row, paused: [paused.code, (paused.err || '').slice(0, 80)], done: done.status, readBack, env: !seen || !seen.env.includes(FILL.value), stash: FILL.stash.length, back: back.code, status: (status.out || '').slice(0, 120) });
      }
      // a RESTART: a new engine over the same data dir + keeper still holds the lease; the CLI snapshots without re-attaching
      ENGINE.landedIn(dataDir);   // B-574d browser-stores: the first engine's writes on disk before the next one reads them (a restart)
      const engine2 = ENGINE.create({ keeper, dataDir, env: () => ({ ...base }), activeSessions: sessions, log: { log() { }, warn() { } } });
      const boot = engine2.boot();
      ok(boot.leases === 1 && engine2.leaseOf(handle).sessionId === 's1' && engine2.leaseOf(handle).input === 'agent', 'a new engine over the same data dir (a restart) boots with the lease kept and the input side fresh');
      AROUTES.setup({ engine: engine2 });
      const snapAfter = await cli('vsst_aaaa', 'snapshot', handle, '--json');
      ok(snapAfter.code === 0 && JSON.parse(snapAfter.out).nodes.length > 5, 'after the restart the CLI snapshots without re-attaching (the persisted lease)');
      const at2b = await cli('vsst_bbbb', 'attach', handle);
      ok(at2b.code === 1 && verdictOf(/window_leased/.test(at2b.err)), 'and the second session is still refused');
      await engine2.auditWritten();
      const audit = fs.readFileSync(engine2.auditFile, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
      ok(gateOf(audit.some((l) => l.verb === 'takeover' && l.by === 'user' && l.viewer === 'wl-user1' && l.origin === 'vibespace')) && gateOf(audit.some((l) => l.verb === 'handback' && l.cause === 'explicit' && l.origin === 'vibespace')) && gateOf(audit.some((l) => l.verb === 'click' && l.by === 'node' && l.node && l.node.action)) && !audit.some((l) => 'text' in l), 'the audit carries the takeover (viewer) and handback (cause) lines with origin, the node click with its action, and never typed text');
      engine2.shutdown();
      const det = await cli('vsst_aaaa', 'detach', handle);
      ok(det.code === 0 && verdictOf(/detached/.test(det.out)), 'detach through the CLI');
      await keeper.stop(handle);
    }
    await new Promise((r) => srv.close(r));
    wired.shutdown(); announcer.shutdown();
    } finally {
      for (const r of keeper.listApps()) { try { await keeper.stop(r.id); } catch { } }
      keeper.shutdown();
    }
  }
  }
}

/** run this file's `flag` section as a child under a PRIVATE session bus (dbus-run-session): a scratch HOME, its own runtime folder
 *  (0700, removed at its end), no display or bus name of the caller's; the accessibility bus is started on it by the child */
async function privateBusChild(flag, tag, timeoutMs) {
  const base = { ...process.env };
  const launcher = ['/usr/libexec/at-spi-bus-launcher', '/usr/lib/at-spi2-core/at-spi-bus-launcher'].find((p) => fs.existsSync(p)) || null;
  const missing = [...(D.binOnPath('dbus-run-session', { env: base }) ? [] : ['dbus-run-session']), ...(launcher ? [] : ['at-spi-bus-launcher'])];
  if (missing.length) { skip(`${tag}: a private session bus and its accessibility bus need ${missing.join(' and ')} — not on this machine (the section is PARTIAL here)`); return; }
  const home = path.join(dir, tag, 'home'), rt = path.join(dir, tag, 'run');
  fs.mkdirSync(home, { recursive: true }); fs.mkdirSync(rt, { recursive: true }); fs.chmodSync(rt, 0o700);
  const env = { ...base, HOME: home, XDG_RUNTIME_DIR: rt, VS_A11Y_LAUNCHER: launcher };
  for (const k of ['WAYLAND_DISPLAY', 'DISPLAY', 'DBUS_SESSION_BUS_ADDRESS', 'AT_SPI_BUS_ADDRESS']) delete env[k];
  const child = spawn('dbus-run-session', ['--', process.execPath, new URL(import.meta.url).pathname, flag], { env, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
  children.add(child);
  let buf = '', summary = null, errTail = '', ebuf = '';
  child.stdout.on('data', (d) => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const line = buf.slice(0, i); buf = buf.slice(i + 1); const m = /^(\d+) passed, (\d+) failed, (\d+) skipped$/.exec(line.trim()); if (m) summary = m.slice(1).map(Number); else console.log(line); } });
  child.stderr.on('data', (d) => { errTail = (errTail + d).slice(-3000); ebuf += d; let i; while ((i = ebuf.indexOf('\n')) >= 0) { const line = ebuf.slice(0, i); ebuf = ebuf.slice(i + 1); if (/^\s+✗|^\s{4}\S/.test(line)) console.error(line); } });
  const code = await new Promise((r) => { const t = setTimeout(() => { endChild(child, 'SIGKILL', { group: true }); r('timeout'); }, timeoutMs); child.on('close', (c) => { clearTimeout(t); r(c); }); });
  if (!summary) ok(false, `the ${tag} child answered no summary (exit ${code})`, errTail.split('\n').filter((l) => !/dbus-daemon|WARNING|Message:|SpiRegistry|discover_other/.test(l)).slice(-12).join('\n'));
  else { pass += summary[0]; fail += summary[1]; skipped += summary[2]; ok(code === 0 || summary[1] > 0, `the ${tag} child ran to its end on its private bus (${summary[0]} passed, ${summary[1]} failed, ${summary[2]} skipped, exit ${code})`); }
  await endKeeperLeft(path.join(dir, tag, 'home', 'real'), tag);   // r12733 (w4): whatever road the child took
  try { fs.rmSync(path.join(dir, tag), { recursive: true, force: true }); } catch { }
}