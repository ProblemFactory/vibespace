'use strict';
/**
 * WINDOW TARGETS — the machine FACTS and ACTS behind `vibespace-window`
 * (docs/design-agent-browser-v2 §4.9 / §5.1.1 / §6.6; phase P9, first half,
 * 2026-09-21). SHARED tier: node builtins + src/desktop-display.js, so the
 * daemon can bundle it; `hostId` stays a PARAMETER (every entry point that
 * touches a display goes through desktop-display's `assertLocal` — v1 is
 * local-only and REFUSES another host by name, never a silent fallback).
 *
 * THE ONE DESIGN RULE THIS FILE ENCODES: an agent talks to the TREE, and to
 * pixels only when the tree cannot answer (D28). AT-SPI2 is the native
 * window's DOM: `snapshot` mints `@eN` refs from it exactly as agent-browser
 * mints `@e3`, `click @ref` is `Action.do_action` on THAT node — never a
 * coordinate click in disguise (a node without `Action` is REFUSED by name,
 * `node_has_no_action`, whatever injection backend exists — that degrade
 * would let the refused channel back in while the agent believes it is on
 * the tree) — and the two verbs that only exist as INJECTION (`key`, `click
 * --at`) are gated per verb by a RUNTIME probe of the backends, never by a
 * platform name (§5.1.1's table: the box this was measured on is a Wayland
 * session where XTEST works on Xwayland clients, the portal is present and
 * uinput is not).
 *
 * THE TRAVERSAL NEVER RUNS ON THIS PROCESS'S EVENT LOOP. Every AT-SPI call is
 * one D-Bus round trip and an application that stops answering its a11y bus
 * hangs each call to libdbus's default 25 s — the exact shape of the
 * incidents behind "never block the event loop". `runHelper` spawns
 * src/window-targets-helper.py (python3 + GObject introspection = libatspi)
 * with the request on stdin, a WALL deadline enforced here with SIGKILL, and
 * inside it a PER-CALL timeout (`Atspi.set_timeout`) + a NODE BUDGET; a node
 * that does not answer is reported as an unreadable subtree, not a stall.
 *
 * WHY THIS BINDING (§12.33, measured 2026-09-21 on this box — Ubuntu, GNOME
 * Shell 50.1, at-spi2 2.60.4, python 3.14, node 24): no maintained node
 * AT-SPI binding exists (npm: `@girs/atspi-2.0` / `@gi-types/atspi*` are
 * GJS typings, `@girs/node-atspi-2.0` typings for the native node-gtk,
 * `dbus-next` untouched since 2022-04); the per-node cost is NOT what decides
 * it — a cold walk costs the same order both ways (libatspi via GI: 600
 * gnome-shell nodes in 111–248 ms = 2,400–5,400 nodes/s, an Electron tree of
 * 357 nodes in 78–81 ms; raw D-Bus with no cache, up to 6 calls per node
 * through Gio: 0.34–0.51 ms/node = 1,970–2,900 nodes/s) — what decides it is that the
 * subprocess boundary is REQUIRED anyway, so the helper's fork tax is paid
 * once per traversal (62–70 ms spawn→reply from a 47 MB node, plus the
 * parent's RSS-proportional fork cost, §1.6), never per node.
 *
 * Refusals are TYPED `{ok:false, code, why}` from a closed set (REFUSALS).
 *
 * Lane E verify r2 (2026-09-25, L5): every injection is a child the caller can CANCEL (`signal`) — killed by its own
 * handle, never by name — and a killed injection (cancel or timeout) RELEASES the keys / buttons it may hold before it
 * answers (`releaseHeld`: measured, a bare SIGKILL mid-key leaves the key autorepeating on the display).
 * Lane E verify r3 (2026-09-26, F3): a typed text holding a non-ASCII character runs under desktop-display's UTF-8 rule
 * (xdotool decodes its argv through the C locale) or is refused `no_utf8_locale` before anything is typed.
 */
const fs = require('fs');
const path = require('path');
const { spawn, execFile } = require('child_process');
const display = require('./desktop-display');
const typist = require('./window-typist');   // B-7baf: the keys a text borrows

const HELPER_FILE = 'window-targets-helper.py';
const HELPER_PATH = path.join(__dirname, HELPER_FILE);

/** The traversal's numbers — ONE home. `NODE_BUDGET` is the per-snapshot
 *  ceiling an agent gets by default (§4.9 measured 600 nodes ≈ 0.1–0.33 s),
 *  `SNAPSHOT_MAX_BUDGET` the most it may ask for, `CALL_TIMEOUT_MS` libatspi's
 *  per-method-call timeout inside the helper, `WALL_MS` the parent's SIGKILL
 *  deadline for a snapshot (an unresponsive app costs CALL_TIMEOUT_MS per node
 *  it owns — 600 × 0.8 s would be 8 minutes, so the wall is what bounds it),
 *  `ACT_WALL_MS` the same for one action, `PROBE_MEMO_MS` how long a YES from
 *  the a11y / input-backend probes is remembered. */
const TRAVERSAL_LIMITS = Object.freeze({
  NODE_BUDGET: 600, SNAPSHOT_MAX_BUDGET: 3000, CALL_TIMEOUT_MS: 800, WALL_MS: 20000, ACT_WALL_MS: 8000, PROBE_MEMO_MS: 60000,
  HELPER_STDOUT_MAX: 16 * 1024 * 1024, MAX_DEPTH: 40,
  // B-4be3: ONE node's whole text (`vibespace-window text`) — bounded by UTF-8 bytes: the default, and the most it may ask for
  TEXT_MAX_BYTES: 64 * 1024, TEXT_MAX_BYTES_CAP: 256 * 1024,
});

/** Every code this module can answer with (routes map them to statuses; the
 *  CLI spells them). A code outside this set is a bug the suite catches. */
const REFUSALS = Object.freeze([
  'helper_missing', 'python3_missing', 'helper_timeout', 'helper_error', 'a11y_unavailable',
  'node_has_no_action', 'node_not_editable', 'action_unknown', 'action_failed', 'action_refused', 'ref_stale', 'ref_unreadable', 'ref_unknown', 'app_gone',
  'no_injection_backend', 'bad_chord', 'bad-request', 'screenshot_unavailable', 'screenshot_failed', 'inject_failed',
  'no_utf8_locale', // lane E verify r3 (F3): a non-ASCII text typed as keys, and no UTF-8 locale loads for xdotool here
  'text_hidden', // B-4be3: the tree's hidden-text role (a password field) — its text is never read through the tree
]);
const refuse = (code, why, extra = {}) => {
  if (!REFUSALS.includes(code)) throw new Error(`window-targets: unknown refusal code ${code}`);
  return { ok: false, code, why, ...extra };
};
/** The refusals that mean THIS MACHINE CANNOT READ AN ACCESSIBILITY TREE RIGHT NOW — no interpreter
 *  (python3_missing), no helper file (helper_missing), no GObject binding or a11y bus (a11y_unavailable: the helper's
 *  own import refusal), a helper that died or answered garbage (helper_error — e.g. libatspi's dbind SIGABRT with no
 *  bus) or never answered (helper_timeout). Which one a box answers is a fact about the BOX (the Actions runner has no
 *  gi, this one has the fixture's bus): an `auto` share folds every one of them into ONE verdict — pixel mode,
 *  `mode_pixels`, the reason riding beside it (mirror red on 2.369.181). test-window-targets derives this set's
 *  coverage from runHelper's own refusals + the helper's import refusal (a new failure road must join it). */
const TREE_UNREACHABLE = Object.freeze(['helper_missing', 'python3_missing', 'helper_timeout', 'helper_error', 'a11y_unavailable']);
const treeUnreachable = (r) => !!(r && r.ok === false && TREE_UNREACHABLE.includes(r.code));

// ── the bounded subprocess ───────────────────────────────────────────────────
/**
 * Run ONE helper request in a child process. Resolves to the helper's reply
 * (always an object with `ok`), or a typed refusal when the child could not be
 * run, answered nothing parseable, or outlived `wallMs` (SIGKILLed — the reply
 * says how long it ran). `env` is the caller's sanitised env (never
 * process.env by default in production: the engine hands agentEnv + x11Env);
 * `python` and `helper` are injectable for the suite.
 */
function runHelper(req, { env = process.env, wallMs = TRAVERSAL_LIMITS.WALL_MS, python = 'python3', helper = HELPER_PATH, now = Date.now } = {}) {
  return new Promise((resolve) => {
    if (!helper || !fs.existsSync(helper)) return resolve(refuse('helper_missing', `${helper || HELPER_FILE} is not on disk — window targets are local to a checkout that ships it`));
    const t0 = now();
    let child;
    try { child = spawn(python, [helper], { env, stdio: ['pipe', 'pipe', 'pipe'] }); }
    catch (e) { return resolve(refuse('python3_missing', `${python} could not be spawned: ${e.message}`)); }
    let out = '', err = '', done = false, killed = false;
    const finish = (v) => { if (done) return; done = true; clearTimeout(timer); resolve(v); };
    const timer = setTimeout(() => { killed = true; try { child.kill('SIGKILL'); } catch { /* gone */ } }, wallMs);
    child.on('error', (e) => { // for LIFE (desktop-display's r2 rule): a later error is a refusal or a log line, never a crash
      if (e && e.code === 'ENOENT') finish(refuse('python3_missing', `${python} is not on PATH — the AT-SPI helper needs python3 with GObject introspection (python3-gi + gir1.2-atspi-2.0)`));
      else finish(refuse('helper_error', `helper process error: ${e && e.message}`));
    });
    child.stdout.on('data', (d) => { if (out.length < TRAVERSAL_LIMITS.HELPER_STDOUT_MAX) out += d; });
    child.stderr.on('data', (d) => { err = (err + d).slice(-4000); });
    child.on('close', (code, signal) => {
      const ms = now() - t0;
      if (killed) return finish(refuse('helper_timeout', `the traversal did not finish within ${wallMs} ms (killed after ${ms} ms) — an application on this display is not answering its accessibility bus`, { ms }));
      const line = out.trim().split('\n').filter(Boolean).pop() || '';
      let reply = null;
      try { reply = JSON.parse(line); } catch { reply = null; }
      if (!reply || typeof reply !== 'object' || typeof reply.ok !== 'boolean') {
        return finish(refuse('helper_error', `the helper answered nothing parseable (exit ${signal || code})${err ? ': ' + err.trim().split('\n').slice(-3).join(' | ') : ''}`, { ms }));
      }
      if (reply.ok === false && reply.code && !REFUSALS.includes(reply.code)) reply = { ...reply, code: 'helper_error', helperCode: reply.code };
      finish({ ...reply, ms: reply.ms ?? ms, wallMs: ms });
    });
    child.stdin.on('error', () => { /* the child exited before reading — its close handler answers */ });
    child.stdin.end(JSON.stringify(req));
  });
}

// ── probes (runtime, memoised YES) ───────────────────────────────────────────
const _memo = new Map();
function memoGet(key, now) { const m = _memo.get(key); return m && m.until > now() ? m.value : null; }
function memoSet(key, value, ms, now) { _memo.set(key, { value, until: now() + ms }); return value; }
function resetProbeMemo() { _memo.clear(); }
/** A remembered YES belongs to the ENVIRONMENT it was asked in (mirror red on 2.369.181): the facts a probe's answer
 *  depends on — the PATH the interpreter is found on, the session / a11y bus, the display, the runtime dir. One
 *  process asking from two environments (the suite's constructed runner shape beside this box's real bus) never
 *  hears the other's answer. */
const envKeyOf = (env) => ['PATH', 'DBUS_SESSION_BUS_ADDRESS', 'AT_SPI_BUS_ADDRESS', 'DISPLAY', 'WAYLAND_DISPLAY', 'XDG_RUNTIME_DIR'].map((k) => (env && env[k]) || '').join('\u0001');

/** lane app-display-a11y-bus (B-4a59 piece 3): the env a tree read of `rec` runs in — the app's OWN a11y bus when its
 *  display has one (`rec.a11yBus`, desktop-serve's fact: an app's private session where the user has no a11y bus), else
 *  `base` (the user's). Every tree call of the engine goes through this — never a global bus for an app with its own. */
const treeEnvOf = (rec, base) => (rec && typeof rec.a11yBus === 'string' && /^unix:/.test(rec.a11yBus) ? { ...base, AT_SPI_BUS_ADDRESS: rec.a11yBus } : base);
/** The distinct own a11y buses of `recs` (the listing reads each once). */
const a11yBusesOf = (recs) => [...new Set((recs || []).map((r) => r && r.a11yBus).filter((b) => typeof b === 'string' && /^unix:/.test(b)))];
/** Is AT-SPI reachable from here (the helper + its binding + the a11y bus)?
 *  `{ok, apps, why}`; a YES is remembered PROBE_MEMO_MS, a NO is re-asked. */
async function probeA11y({ env = process.env, now = Date.now, ...rest } = {}) {
  const key = `a11y\u0000${envKeyOf(env)}\u0000${rest.python || 'python3'}\u0000${rest.helper || HELPER_PATH}`;
  const hit = memoGet(key, now);
  if (hit) return hit;
  const r = await runHelper({ op: 'probe' }, { env, wallMs: 8000, now, ...rest });
  if (!r.ok) return { ok: false, apps: 0, why: `${r.code}: ${r.why}`, code: r.code };
  return memoSet(key, { ok: true, apps: r.apps, why: null, sessionBus: r.sessionBus, ms: r.ms }, TRAVERSAL_LIMITS.PROBE_MEMO_MS, now);
}

/** B-dbb4 M3 (the coordinator's r1879): THE DISPLAY's OWN WORD for where the keyboard is — X's input focus, bounded by `timeout`
 *  in all; { ok: true, id, chain } or { ok: false, why } — never a guess. Read just before a key or a text with no aim on an app's
 *  own handle; its caller says nothing when it is not ok. r2220: the RAW focus (`xdotool getwindowfocus -f`) and the chain of the
 *  windows that hold it (itself, its parent, … up to the top-level: ONE `xwininfo -root -tree` within what is left of the bound),
 *  so the caller names the window of ITS plan whose subtree holds the focus — a toolkit's own focus child is its top-level's. No
 *  tree within the bound ⇒ the chain is the focus window alone. */
async function keyboardWindow({ bins, xenv, timeout = 400 } = {}) {
  if (!bins || !bins.xdotool) return { ok: false, why: 'xdotool not on PATH' };
  const t0 = Date.now();
  const r = await run(bins.xdotool, ['getwindowfocus', '-f'], { env: xenv, timeout });
  const id = !r.err && /^\s*(\d+)\s*$/.test(r.stdout) ? Number(r.stdout.trim()) : null;
  if (!(Number.isInteger(id) && id > 0)) return { ok: false, why: r.err ? String(r.err.message || r.err).split('\n')[0].slice(0, 120) : 'no focus window read' };
  const left = timeout - (Date.now() - t0), xw = bins.xwininfo || display.binOnPath('xwininfo', { env: xenv || process.env });
  if (!xw || left < 20) return { ok: true, id, chain: [id] };
  const t = await run(xw, ['-root', '-tree'], { env: xenv, timeout: left });
  return { ok: true, id, chain: t.err ? [id] : focusChain(display.parseWininfoTree(t.stdout), id) };
}
/** …the chain of a window id over parsed `xwininfo -root -tree` rows (desktop-display parseWininfoTree: printed parent first, each
 *  level one `depth` deeper): the id, then each ancestor up to its top-level (depth 1) — PURE. An id the tree does not hold ⇒ [id]. */
function focusChain(rows, id) {
  const list = Array.isArray(rows) ? rows : [];
  const at = list.findIndex((w) => w && w.id === id);
  if (at < 0) return [id];
  const chain = [id]; let depth = list[at].depth;
  for (let i = at - 1; i >= 0 && depth > 1; i--) if (list[i] && list[i].depth === depth - 1) { chain.push(list[i].id); depth = list[i].depth; }
  return chain;
}
function run(bin, args, { env, timeout = 3000 } = {}) {
  return new Promise((resolve) => execFile(bin, args, { env, timeout, maxBuffer: 4 * 1024 * 1024, encoding: 'utf8' }, (err, stdout) => resolve({ err, stdout: String(stdout || '') })));
}

/**
 * The INPUT-BACKEND ladder, probed at runtime (§4.9 conclusion 2: availability
 * is never inferred from a platform name). Rows: xtest (xdotool on OUR
 * display — the only rung wired in this version), portal (the RemoteDesktop
 * portal on the session bus: present ⇒ `available:'consent'` — the user's
 * click, D29 (a), NOT wired yet), uinput (/dev/uinput writable — D29 (b),
 * explicitly not recommended, not wired). `injection` is the first row that is
 * both available AND wired, or null. `ours` says whether the display is one
 * VibeSpace started (D27 (a)); a foreign display gets no injection at all.
 */
async function probeInputBackends({ env = process.env, bins = null, ours = true, now = Date.now, procRoot = '', hostId = null } = {}) {
  display.assertLocal(hostId, 'probeInputBackends');
  const b = bins || { xdotool: display.binOnPath('xdotool', { env, now }), gdbus: display.binOnPath('gdbus', { env, now }) };
  const rows = [];
  rows.push(!b.xdotool ? { backend: 'xtest', available: false, wired: true, why: 'xdotool not on PATH' }
    : !ours ? { backend: 'xtest', available: false, wired: true, why: 'the display is not one VibeSpace started — only our own windows are addressable (D27 (a))' }
      : { backend: 'xtest', available: true, wired: true, why: null, bin: b.xdotool });
  // portal: present on the session bus?
  const portalKey = `portal\u0000${envKeyOf(env)}\u0000${b.gdbus || ''}`;
  let portal = memoGet(portalKey, now);
  if (!portal) {
    if (!env.DBUS_SESSION_BUS_ADDRESS) portal = { backend: 'portal', available: false, wired: false, why: 'no session bus in the environment (DBUS_SESSION_BUS_ADDRESS unset)' };
    else if (!b.gdbus) portal = { backend: 'portal', available: false, wired: false, why: 'gdbus not on PATH (cannot ask the session bus for org.freedesktop.portal.Desktop)' };
    else {
      const r = await run(b.gdbus, ['introspect', '--session', '--dest', 'org.freedesktop.portal.Desktop', '--object-path', '/org/freedesktop/portal/desktop'], { env, timeout: 4000 });
      portal = r.err ? { backend: 'portal', available: false, wired: false, why: `the desktop portal did not answer: ${r.err.message.split('\n')[0]}` }
        : !/org\.freedesktop\.portal\.RemoteDesktop/.test(r.stdout) ? { backend: 'portal', available: false, wired: false, why: 'the desktop portal has no RemoteDesktop interface' }
          : { backend: 'portal', available: 'consent', wired: false, why: 'RemoteDesktop portal present — every session needs the user\'s consent click (persist_mode=2 + restore_token remembers it); not wired in this version (D29 (a))' };
    }
    if (portal.available) memoSet(portalKey, portal, TRAVERSAL_LIMITS.PROBE_MEMO_MS, now);
  }
  rows.push(portal);
  // uinput: a writable device node
  let uinput;
  try { fs.accessSync(`${procRoot}/dev/uinput`, fs.constants.W_OK); uinput = { backend: 'uinput', available: true, wired: false, why: '/dev/uinput is writable but ydotool/uinput is not wired (D29 (b): a device that synthesises global input is a larger grant than this feature)' }; }
  catch (e) { uinput = { backend: 'uinput', available: false, wired: false, why: e && e.code === 'ENOENT' ? '/dev/uinput absent (module not loaded)' : '/dev/uinput not writable by this user' }; }
  rows.push(uinput);
  const injection = rows.find((r) => r.available === true && r.wired) || null;
  return { rows, injection, ours };
}

/** P10 (§4.9 column 2): is the ScreenCast portal on the session bus, and does
 *  it offer WINDOW sources? Read-only (two property Gets); a YES is memoised
 *  PROBE_MEMO_MS. `{screenCast, version, windowSources, why}`. Nothing here
 *  starts a session or raises the consent dialog — that is the user's click. */
async function probeScreenCastPortal({ env = process.env, bins = null, now = Date.now } = {}) {
  const gdbus = bins && bins.gdbus !== undefined ? bins.gdbus : display.binOnPath('gdbus', { env, now });
  const scKey = `screencast\u0000${envKeyOf(env)}\u0000${gdbus || ''}`;
  const hit = memoGet(scKey, now);
  if (hit) return hit;
  if (!env.DBUS_SESSION_BUS_ADDRESS) return { screenCast: false, version: null, windowSources: false, why: 'no session bus in the environment (DBUS_SESSION_BUS_ADDRESS unset)' };
  if (!gdbus) return { screenCast: false, version: null, windowSources: false, why: 'gdbus not on PATH' };
  const get = (prop) => run(gdbus, ['call', '--session', '--dest', 'org.freedesktop.portal.Desktop', '--object-path', '/org/freedesktop/portal/desktop', '--method', 'org.freedesktop.DBus.Properties.Get', 'org.freedesktop.portal.ScreenCast', prop], { env, timeout: 4000 });
  const v = await get('version');
  if (v.err) return { screenCast: false, version: null, windowSources: false, why: `the desktop portal has no ScreenCast interface: ${v.err.message.split('\n')[0]}` };
  const st = await get('AvailableSourceTypes');
  const version = Number((/uint32 (\d+)/.exec(v.stdout) || [])[1]) || null;
  const types = Number((/uint32 (\d+)/.exec(st.stdout) || [])[1]) || 0;
  return memoSet(scKey, { screenCast: true, version, windowSources: !!(types & 2), types, why: null }, TRAVERSAL_LIMITS.PROBE_MEMO_MS, now);
}

// ── PURE verdicts ────────────────────────────────────────────────────────────
/** §5.1.1's capability table, per VERB. `click`/`type` ride the tree and are
 *  decided per NODE at act time (never here); `key` and `click-at` exist only
 *  as injection and are refused with the probe when no wired backend is
 *  available; `snapshot` needs the a11y probe, `screenshot` our display. */
function verbVerdicts({ a11y = { ok: true }, backends = { rows: [], injection: null, ours: true } } = {}) {
  const inj = backends.injection;
  const probeText = (backends.rows || []).map((r) => `${r.backend}: ${r.available === true ? (r.wired ? 'available' : 'present, not wired') : r.available === 'consent' ? 'needs the user\'s consent, not wired' : 'unavailable'}${r.why ? ' — ' + r.why : ''}`).join('; ');
  const injectWhy = inj ? null : `no injection backend on this display (${probeText || 'no rows'})`;
  return {
    snapshot: { via: 'tree', ok: !!a11y.ok, why: a11y.ok ? null : `accessibility tree unreachable: ${a11y.why}` },
    screenshot: { via: 'pixels', ok: !!backends.ours, why: backends.ours ? null : 'pixels are read only from a display VibeSpace started (D27 (a))' },
    stream: { via: 'pixels', ok: !!backends.ours, why: backends.ours ? null : 'pixels are read only from a display VibeSpace started (D27 (a))', note: 'the screenshot live, up to 60 a second, for a program of yours; never screenshots in a loop' },
    click: { via: 'tree', ok: !!a11y.ok, why: a11y.ok ? null : `accessibility tree unreachable: ${a11y.why}`, note: 'per node — only a node that exports Action; a node without one is refused, never degraded to a coordinate click' },
    type: { via: 'tree', ok: !!a11y.ok, why: a11y.ok ? null : `accessibility tree unreachable: ${a11y.why}`, note: 'per node — only a node that exports EditableText' },
    key: { via: 'inject', ok: !!inj, backend: inj ? inj.backend : null, why: injectWhy, note: 'a chord has no road on the tree (AT-SPI names no chord); injection only' },
    'click-at': { via: 'inject', ok: !!inj, backend: inj ? inj.backend : null, why: injectWhy, note: 'a point is injection by definition; audited by:point — x,y is a pixel of `vibespace-window screenshot` (the window\'s own image)' },
    scroll: { via: 'inject', ok: !!inj, backend: inj ? inj.backend : null, why: injectWhy, note: 'the wheel (lane E): up|down|left|right, --by notches, --at a pixel of the screenshot' },
    probe: probeText,
  };
}

/** The chord vocabulary is CLOSED: modifiers + one key, spelled for xdotool.
 *  Anything else is `bad_chord` (the string reaches an argv, so it is never
 *  passed through). */
const MODS = Object.freeze({ ctrl: 'ctrl', control: 'ctrl', alt: 'alt', shift: 'shift', super: 'super', meta: 'meta', cmd: 'super', win: 'super' });
const NAMED_KEYS = Object.freeze({
  return: 'Return', enter: 'Return', tab: 'Tab', escape: 'Escape', esc: 'Escape', space: 'space', backspace: 'BackSpace', delete: 'Delete', del: 'Delete',
  up: 'Up', down: 'Down', left: 'Left', right: 'Right', home: 'Home', end: 'End', pageup: 'Page_Up', page_up: 'Page_Up', pagedown: 'Page_Down', page_down: 'Page_Down',
  insert: 'Insert', minus: 'minus', plus: 'plus', equal: 'equal', comma: 'comma', period: 'period', slash: 'slash', f1: 'F1', f2: 'F2', f3: 'F3', f4: 'F4', f5: 'F5', f6: 'F6', f7: 'F7', f8: 'F8', f9: 'F9', f10: 'F10', f11: 'F11', f12: 'F12',
});
function parseChord(input) {
  const s = String(input || '').trim();
  if (!s || s.length > 40) return refuse('bad_chord', 'a chord is `[mod+…]key`, e.g. ctrl+s, alt+F4, Return');
  // "ctrl++" = ctrl and the plus key; a trailing single '+' ("ctrl+") is an empty key and refused
  const parts = (s.endsWith('++') ? [...s.slice(0, -2).split('+'), 'plus'] : s.split('+')).map((p) => p.trim());
  if (parts.some((p) => !p)) return refuse('bad_chord', `${JSON.stringify(s)}: an empty token — a chord is \`[mod+…]key\``);
  if (!parts.length || parts.length > 4) return refuse('bad_chord', `${JSON.stringify(s)}: one key with up to three modifiers`);
  const mods = [];
  for (const m of parts.slice(0, -1)) {
    const k = MODS[m.toLowerCase()];
    if (!k) return refuse('bad_chord', `${JSON.stringify(m)} is not a modifier (ctrl, alt, shift, super, meta)`);
    if (!mods.includes(k)) mods.push(k);
  }
  const last = parts[parts.length - 1];
  let key = null;
  if (/^[a-zA-Z0-9]$/.test(last)) key = last.toLowerCase();
  else if (NAMED_KEYS[last.toLowerCase()]) key = NAMED_KEYS[last.toLowerCase()];
  if (!key) return refuse('bad_chord', `${JSON.stringify(last)} is not a key: a letter, a digit or one of ${Object.keys(NAMED_KEYS).join(' ')}`);
  return { ok: true, xdotool: [...mods, key].join('+'), mods, key, hasModifier: mods.length > 0 };
}

/** Which of a node's self-declared actions a bare `click` means. The order is
 *  a preference over the names measured on GTK / Chromium / gnome-shell
 *  (`click`, `press`, `activate`, `doDefault`, …); `showContextMenu` and
 *  `clickAncestor` (Chromium puts both on EVERY node) are never picked unless
 *  named. Returns `{index, name}` or a `action_unknown` refusal. */
const ACTION_PREFERENCE = Object.freeze(['click', 'press', 'activate', 'doDefault', 'jump', 'open', 'toggle', 'check', 'uncheck', 'expand or contract', 'expand', 'collapse', 'select', 'menu', 'edit']);
const NEVER_BY_DEFAULT = new Set(['showContextMenu', 'clickAncestor', 'scrollBackward', 'scrollForward', 'scrollUp', 'scrollDown', 'scrollLeft', 'scrollRight']);
function pickAction(actions, want = null) {
  const list = Array.isArray(actions) ? actions.map((a) => String(a ?? '')) : [];
  if (!list.length) return refuse('node_has_no_action', 'the node declares no actions');
  if (want != null && want !== '') {
    if (/^\d+$/.test(String(want))) { const i = Number(want); return i < list.length ? { ok: true, index: i, name: list[i] } : refuse('action_unknown', `the node has ${list.length} action(s) — index ${i} does not exist`); }
    const i = list.indexOf(String(want));
    return i >= 0 ? { ok: true, index: i, name: list[i] } : refuse('action_unknown', `the node has actions ${JSON.stringify(list)}, not ${JSON.stringify(String(want))}`);
  }
  for (const pref of ACTION_PREFERENCE) { const i = list.indexOf(pref); if (i >= 0) return { ok: true, index: i, name: pref }; }
  const i = list.findIndex((a) => a && !NEVER_BY_DEFAULT.has(a));
  if (i >= 0) return { ok: true, index: i, name: list[i] };
  return refuse('action_unknown', `the node's only actions are ${JSON.stringify(list)} — name one with --action`);
}

/** `@ref` → the node's identity as the helper needs it back. */
function refTableOf(snapshot) {
  const t = new Map();
  for (const n of (snapshot && snapshot.nodes) || []) t.set(n.ref, { ref: n.ref, pid: n.pid, path: n.path, role: n.role, name: n.name, bounds: n.bounds || null, actions: n.actions || null, editable: !!n.editable, iface: n.iface || [], states: Array.isArray(n.states) ? n.states.filter((x) => x === 'editable' || x === 'focusable' || x === 'focused') : [] });
  return t;
}
function resolveRef(table, ref) {
  const r = String(ref || '').trim();
  if (!/^@e\d+$/.test(r)) return refuse('ref_unknown', `${JSON.stringify(r)} is not a ref — refs look like @e7 and come from the last snapshot`);
  const e = table && table.get(r);
  return e ? { ok: true, entry: e } : refuse('ref_unknown', `${r} is not in the last snapshot of this window — take a new snapshot`);
}

/** The rows `list` shows (D27 (a): VibeSpace-launched windows only — the
 *  keeper's live records ARE the set; nothing on the user's desktop is
 *  enumerated). `a11yPids` = the pids on the a11y bus, so a row can say
 *  whether its tree is readable before anybody attaches. */
function targetRows(apps, { a11yApps = [], sessionPids = null } = {}) {
  const byPid = new Map((a11yApps || []).filter((a) => a && a.pid != null).map((a) => [a.pid, a]));
  const rows = [];
  for (const rec of apps || []) {
    if (!rec || !['launching', 'ready'].includes(rec.state)) continue;
    const pids = sessionPids ? sessionPids(rec) : Object.values(rec.pids || {}).filter(Boolean);
    const a11y = pids.map((p) => byPid.get(p)).find(Boolean) || null;
    rows.push({ handle: rec.id, label: rec.label, appId: rec.appId || null, exec: rec.exec, state: rec.state, display: rec.display, backend: rec.backend, origin: 'vibespace', startedAt: rec.startedAt,
      pids, a11y: a11y ? { pid: a11y.pid, name: a11y.name, children: a11y.children } : null });
  }
  return rows;
}

// ── acts (each bounded, each typed) ──────────────────────────────────────────
/** THE snapshot: the a11y tree of the applications whose pid ∈ `pids`, with
 *  `@eN` refs minted in visit order, the interface CENSUS the design asks every
 *  snapshot to report (§12.30: 66/503 and 6/43 are one desktop's numbers),
 *  the unreadable subtrees and the timing. */
async function snapshotTarget({ pids, budget = TRAVERSAL_LIMITS.NODE_BUDGET, callTimeoutMs = TRAVERSAL_LIMITS.CALL_TIMEOUT_MS, wallMs = TRAVERSAL_LIMITS.WALL_MS, text = true, maxDepth = TRAVERSAL_LIMITS.MAX_DEPTH, root = null, refBase = 0, env = process.env, ...rest } = {}) {
  const b = Math.max(1, Math.min(TRAVERSAL_LIMITS.SNAPSHOT_MAX_BUDGET, Number(budget) || TRAVERSAL_LIMITS.NODE_BUDGET));
  // B-4be3: `root` = ONE subtree (a ref entry of the last snapshot: its pid, path, role and name) — the same budget spent below it
  const rootReq = root && Number.isInteger(root.pid) && Array.isArray(root.path) ? { pid: root.pid, path: root.path, expect: { role: root.role, name: root.name } } : null;
  const r = await runHelper({ op: 'snapshot', pids: (pids || []).map(Number), budget: b, callTimeoutMs, wallMs: Math.max(1000, wallMs - 500), maxDepth, text: !!text, ...(rootReq ? { root: rootReq } : {}) }, { env, wallMs, ...rest });
  if (!r.ok) return r;
  // B-4be3: a SUBTREE's refs continue ABOVE the previous table's highest (`refBase`), so no older ref can name one of its
  // nodes — an older ref is simply gone (ref_unknown by name), never silently a different node
  if (Number.isInteger(refBase) && refBase > 0) {
    const shift = (ref) => (typeof ref === 'string' && /^@e\d+$/.test(ref) ? '@e' + (Number(ref.slice(2)) + refBase) : ref);
    for (const n of r.nodes || []) { n.ref = shift(n.ref); if (n.parent) n.parent = shift(n.parent); }
    for (const u of r.unreadable || []) if (u && u.ref) u.ref = shift(u.ref);
  }
  return { ok: true, snapshot: r, refs: refTableOf(r) };
}

/** Act on ONE node the last snapshot named. `verb` ∈ do_action | set_text |
 *  insert_text | read; the helper re-resolves the recorded path and refuses
 *  `ref_stale` when the node there is no longer the one the ref named. */
async function actOnNode({ entry, verb, action = null, text = '', maxBytes = null, callTimeoutMs = TRAVERSAL_LIMITS.CALL_TIMEOUT_MS, wallMs = TRAVERSAL_LIMITS.ACT_WALL_MS, env = process.env, ...rest } = {}) {
  if (!entry || !Number.isInteger(entry.pid) || !Array.isArray(entry.path)) return refuse('bad-request', 'actOnNode needs a ref entry (pid + path)');
  const req = { op: 'act', pid: entry.pid, path: entry.path, expect: { role: entry.role, name: entry.name }, verb, callTimeoutMs };
  if (verb === 'do_action') req.action = action == null ? 0 : action;
  if (verb === 'set_text' || verb === 'insert_text') req.text = String(text);
  if (verb === 'text') req.maxBytes = textBoundOf(maxBytes);   // B-4be3: ONE node's whole text, bounded
  return runHelper(req, { env, wallMs, ...rest });
}
/** B-4be3: the whole-text read's byte bound — the asked one within [1, TEXT_MAX_BYTES_CAP], else the default. */
function textBoundOf(maxBytes) {
  const n = Math.floor(Number(maxBytes));
  return Number.isFinite(n) && n > 0 ? Math.min(TRAVERSAL_LIMITS.TEXT_MAX_BYTES_CAP, n) : TRAVERSAL_LIMITS.TEXT_MAX_BYTES;
}

/** The node holding keyboard focus in `pids` (the `type` verb's target when no
 *  ref was named) — `{ok, node|null}`. */
async function focusedNode({ pids, env = process.env, wallMs = TRAVERSAL_LIMITS.WALL_MS, ...rest } = {}) {
  return runHelper({ op: 'focused', pids: (pids || []).map(Number), budget: TRAVERSAL_LIMITS.NODE_BUDGET, callTimeoutMs: TRAVERSAL_LIMITS.CALL_TIMEOUT_MS, wallMs: Math.max(1000, wallMs - 500) }, { env, wallMs, ...rest });
}

/** Pixels of `bounds` (or the whole display) on the display named by `xenv`
 *  (desktop-display.x11Env) — the FALLBACK read. Writes `out` (a PNG, or a JPEG for a very large picture: `format` in the
 *  answer — never with `pngOnly`; the helper's PICTURE_MAX). */
async function screenshotDisplay({ xenv, out, bounds = null, pngOnly = false, wallMs = TRAVERSAL_LIMITS.ACT_WALL_MS, ...rest } = {}) {
  if (!xenv || !xenv.DISPLAY) return refuse('bad-request', 'screenshotDisplay needs an x11 env naming the display');
  return runHelper({ op: 'screenshot', out, bounds, ...(pngOnly ? { pngOnly: true } : {}) }, { env: xenv, wallMs, ...rest });
}

// ── lane E verify r2 (L5): an injection the lease can CANCEL, and the keys it leaves held ────────────────────────
/**
 * ONE injection child, killable by ITS OWN handle. `signal` (an AbortSignal the engine keeps on the lease while the verb
 * injects) aborts it: node kills exactly this ChildProcess (SIGKILL — `child.kill`, never a name, never a group), and so
 * does the `timeout`. Resolves only once the child is GONE (its 'close'), so the release pass that follows cannot race
 * a keystroke the dying child still had in flight. → `{err, stdout, cancelled, killed, outside, signal}`.
 * B-f18a ①: a child killed by a signal NOBODY here sent (`kill <pid>`, the OOM killer, a crash) is `killed` too —
 * `err.killed` is node's own kill only, so such a death used to skip the release pass and leave a key autorepeating.
 */
function runInject(bin, args, { env, timeout = 5000, signal = null, stdinText = null } = {}) {
  return new Promise((resolve) => {
    let child = null, res = null, closed = false, settled = false;
    const finish = () => { if (settled || !res || !(closed || res.spawnFailed)) return; settled = true; resolve(res); };
    try {
      child = execFile(bin, args, { env, timeout, killSignal: 'SIGKILL', maxBuffer: 1024 * 1024, encoding: 'utf8', ...(signal ? { signal } : {}) }, (err, stdout, stderr) => {
        const cancelled = !!(err && (err.name === 'AbortError' || err.code === 'ABORT_ERR'));
        const outside = !!(err && !cancelled && !err.killed && err.signal);
        res = { err, stdout: String(stdout || ''), stderr: String(stderr || ''), cancelled, killed: cancelled || !!(err && err.killed) || outside, outside, signal: outside ? String(err.signal) : null, spawnFailed: !!(err && typeof err.code === 'string' && err.code !== 'ABORT_ERR' && !err.killed) };
        finish();
        if (!settled) setTimeout(() => { closed = true; finish(); }, 1000).unref?.(); // a child whose 'close' never comes cannot hold the verb
      });
    } catch (e) { resolve({ err: e, stdout: '', stderr: '', cancelled: !!(e && e.name === 'AbortError'), killed: false, spawnFailed: true }); return; }
    // B-47aa U1 (主开发 r6159 (A)): a value reaches the typing program by ITS OWN stdin — written once, then closed; never an
    // argv item, never an env name (`ps` and /proc/<pid>/cmdline show no value)
    if (stdinText != null && child.stdin) { child.stdin.on('error', () => { /* the child died before reading — its close answers */ }); child.stdin.end(String(stdinText)); }
    child.once('close', () => { closed = true; finish(); });
  });
}
/** How many distinct keysyms a release pass names at most (TYPE_MAX distinct characters + the modifiers). */
const RELEASE_MAX = 2048;
/**
 * THE RELEASE PASS (measured 2026-09-25 on this box's Xvfb with an xev witness): SIGKILLing a running `xdotool` between
 * a key's press and its release leaves that key HELD on the X server, and the server AUTOREPEATS it — 37 presses in
 * 1.5 s of one letter; a CJK character typed through xdotool's scratch keycode stays held the same way. A cancel that
 * only kills would type into the window the user just took over. So every killed injection (a cancel or its timeout)
 * releases what it may have held: each keysym it could have pressed is mapped to its keycode ON THE DISPLAY NOW and a
 * release is faked through XTEST (python3 + ctypes over libX11 / libXtst — no remapping: a keysym the keymap does not
 * map cannot be held and is skipped for free, while a scratch-bound character IS mapped at that moment and is released;
 * measured: 302 keysyms in 32 ms, the stuck key's autorepeat stopped). A release of a key or button that is not down is
 * dropped by the server (measured: no event). Without python3 / the X libraries: `xdotool keyup` / `mouseup` of the
 * keysyms every keymap maps (printable ASCII + the named keys) — never a remap per character.
 */
const RELEASE_PY = [
  'import ctypes, ctypes.util, json, sys',
  'req = json.loads(sys.stdin.read() or "{}")',
  'def lib(n, so):',
  '    return ctypes.CDLL(ctypes.util.find_library(n) or so)',
  'try:',
  '    x11, xtst = lib("X11", "libX11.so.6"), lib("Xtst", "libXtst.so.6")',
  'except OSError as e:',
  '    print(json.dumps({"ok": False, "why": "libX11/libXtst not loadable: %s" % e})); sys.exit(0)',
  'x11.XOpenDisplay.restype = ctypes.c_void_p; x11.XOpenDisplay.argtypes = [ctypes.c_char_p]',
  'x11.XStringToKeysym.restype = ctypes.c_ulong; x11.XStringToKeysym.argtypes = [ctypes.c_char_p]',
  'x11.XKeysymToKeycode.restype = ctypes.c_ubyte; x11.XKeysymToKeycode.argtypes = [ctypes.c_void_p, ctypes.c_ulong]',
  'x11.XSync.argtypes = [ctypes.c_void_p, ctypes.c_int]; x11.XCloseDisplay.argtypes = [ctypes.c_void_p]',
  'xtst.XTestFakeKeyEvent.argtypes = [ctypes.c_void_p, ctypes.c_uint, ctypes.c_int, ctypes.c_ulong]',
  'xtst.XTestFakeButtonEvent.argtypes = [ctypes.c_void_p, ctypes.c_uint, ctypes.c_int, ctypes.c_ulong]',
  'd = x11.XOpenDisplay(None)',
  'if not d:',
  '    print(json.dumps({"ok": False, "why": "no X display reachable"})); sys.exit(0)',
  'codes = set()',
  'for name in req.get("keysyms") or []:',
  '    ks = x11.XStringToKeysym(str(name).encode())',
  '    kc = x11.XKeysymToKeycode(d, ks) if ks else 0',
  '    if kc: codes.add(int(kc))',
  'for kc in sorted(codes): xtst.XTestFakeKeyEvent(d, kc, 0, 0)',
  'btns = sorted(set(int(b) for b in (req.get("buttons") or []) if 1 <= int(b) <= 7))',
  'for b in btns: xtst.XTestFakeButtonEvent(d, b, 0, 0)',
  'x11.XSync(d, 0); x11.XCloseDisplay(d)',
  'print(json.dumps({"ok": True, "keycodes": len(codes), "buttons": btns}))',
].join('\n');
/** The keysyms a typed text may hold down: one per distinct character (`U<hex>` — XStringToKeysym's Unicode spelling,
 *  Latin-1 folds to its own keysym), Return / Tab for the control characters xdotool types, the shift levels it uses
 *  for capitals and AltGr characters, and ctrl + a for `--replace`. */
function keysymsOfText(text, { replace = false } = {}) {
  const out = new Set(['Shift_L', 'Shift_R', 'ISO_Level3_Shift', 'Mode_switch']);
  for (const ch of String(text ?? '')) {
    if (out.size >= RELEASE_MAX) break;
    const cp = ch.codePointAt(0);
    if (ch === '\n' || ch === '\r') out.add('Return');
    else if (ch === '\t') out.add('Tab');
    else if (cp >= 0x20 && cp !== 0x7f) out.add('U' + cp.toString(16).toUpperCase().padStart(4, '0'));
  }
  if (replace) for (const k of ['Control_L', 'Control_R', 'U0061']) out.add(k);
  return [...out];
}
const MOD_KEYSYMS = Object.freeze({ ctrl: ['Control_L', 'Control_R'], shift: ['Shift_L', 'Shift_R'], alt: ['Alt_L', 'Alt_R'], super: ['Super_L', 'Super_R'], meta: ['Meta_L', 'Meta_R'] });
/** B-47aa U1: the modifiers a release may name in an argument list — a FIXED list, never a value's character. */
const MOD_ONLY_KEYSYMS = new Set([...Object.values(MOD_KEYSYMS).flat(), 'ISO_Level3_Shift', 'Mode_switch']);
/** The keysyms a parsed chord presses (its modifiers — both sides — and its key). */
function keysymsOfChord(chord) {
  if (!chord || !chord.ok) return [];
  const out = [];
  for (const m of chord.mods || []) out.push(...(MOD_KEYSYMS[m] || []));
  if (chord.key) out.push(chord.key);
  return out;
}
/** A keysym every keymap maps without a remap (the fallback's filter): printable ASCII in its U spelling, or a name. */
const cheapKeysym = (k) => { const m = /^U([0-9A-F]{4,6})$/.exec(k); if (!m) return true; const cp = parseInt(m[1], 16); return cp >= 0x20 && cp <= 0x7e; };
/**
 * Release what a killed injection may hold (see RELEASE_PY). Never throws; `{ok, via: 'xtest'|'xdotool'|null,
 * keycodes?, buttons?, why?}`. `python` is the same interpreter the AT-SPI helper uses.
 */
function releaseHeld({ bins = null, xenv, keysyms = [], buttons = [], python = 'python3', timeout = 3000, argvModsOnly = false } = {}) {
  const ks = [...new Set((keysyms || []).map(String))].slice(0, RELEASE_MAX);
  const bs = [...new Set((buttons || []).map(Number).filter((b) => Number.isInteger(b) && b >= 1 && b <= 7))];
  if (!ks.length && !bs.length) return Promise.resolve({ ok: true, via: null, keycodes: 0, buttons: [] });
  const fallback = async (why) => {
    if (!bins || !bins.xdotool) return { ok: false, via: null, why };
    // B-47aa U1 (r6159 (A)): a value's own characters never reach an argument list — on the vault road the argv fallback
    // releases the MODIFIERS only (a fixed list, never derived from the value); the XTEST pass above takes them on its stdin
    const keys = ks.filter(cheapKeysym).filter((k) => !argvModsOnly || MOD_ONLY_KEYSYMS.has(k));
    const args = [...(keys.length ? ['keyup', ...keys] : []), ...bs.flatMap((b) => ['mouseup', String(b)])];
    if (!args.length) return { ok: false, via: null, why };
    const r = await runInject(bins.xdotool, args, { env: xenv, timeout });
    return r.err ? { ok: false, via: 'xdotool', why: `${why}; xdotool keyup failed: ${String(r.err.message || r.err).split('\n')[0]}` } : { ok: true, via: 'xdotool', keys: keys.length, buttons: bs, partial: keys.length < ks.length, why };
  };
  return new Promise((resolve) => {
    let child, out = '', done = false, fell = false;
    const finish = (v) => { if (done) return; done = true; clearTimeout(timer); resolve(v); };
    // ONE fallback a release: a program that cannot be started says «error» AND «close», and one over its time is killed and closes too. A second pass is waited for by nobody: it let go of the modifiers
    // of the text that was typed next
    const fall = (why) => { if (fell) return; fell = true; fallback(why).then(finish); };
    const timer = setTimeout(() => { try { child.kill('SIGKILL'); } catch { /* gone */ } fall(`the XTEST release did not answer within ${timeout} ms`); }, timeout);
    try { child = spawn(python, ['-c', RELEASE_PY], { env: xenv, stdio: ['pipe', 'pipe', 'ignore'] }); }
    catch (e) { clearTimeout(timer); fall(`${python} could not be spawned: ${e.message}`); return; }
    child.on('error', (e) => { if (!done) fall(`${python}: ${e && e.message}`); });
    child.stdout.on('data', (d) => { if (out.length < 65536) out += d; });
    child.on('close', () => {
      if (done) return;
      let j = null; try { j = JSON.parse(out.trim().split('\n').pop() || 'null'); } catch { j = null; }
      if (j && j.ok) finish({ ok: true, via: 'xtest', keycodes: j.keycodes, buttons: j.buttons || [] });
      else fall((j && j.why) || 'the XTEST release answered nothing');
    });
    child.stdin.on('error', () => { /* it exited first — 'close' answers */ });
    child.stdin.end(JSON.stringify({ keysyms: ks, buttons: bs }));
  });
}
/** A killed injection → `{released}` after the release pass; the refusal says whether it was a cancel or a timeout. */
async function afterKill(r, { what, timeout, bins, xenv, keysyms = [], buttons = [], python, argvModsOnly = false }) {
  const released = await releaseHeld({ bins, xenv, keysyms, buttons, python, argvModsOnly });
  if (r.cancelled) return refuse('inject_failed', `${what} was cancelled part-way (the lease's holder lost the window) — whatever it had pressed was released`, { cancelled: true, partial: true, released });
  if (r.outside) return refuse('inject_failed', `${what} was killed part-way by ${r.signal} (not by VibeSpace) — whatever it had pressed was released`, { partial: true, released });
  return refuse('inject_failed', `${what} did not finish within ${timeout} ms and was killed — whatever it had pressed was released`, { partial: true, released });
}

/** XTEST through xdotool on OUR display: the pointer is first moved to
 *  `focus` (a point inside the target window — a bare Xvfb has PointerRoot
 *  focus, so the key lands on the window under the pointer), then the chord.
 *  `chord` must come from parseChord (its argv is never the agent's string).
 *  Lane E (M9, reproduced): NO `--sync` on the move — `mousemove --sync` to the
 *  pointer's CURRENT position waits for a motion that never comes (7 s, then
 *  the second key in a row failed `inject_failed`); one xdotool connection
 *  orders the motion before the key anyway. */
async function injectKey({ bins, xenv, chord, focus = null, window = null, timeout = 5000, signal = null, python = 'python3' } = {}) {
  if (!bins || !bins.xdotool) return refuse('no_injection_backend', 'xdotool not on PATH');
  if (!chord || !chord.ok) return refuse('bad_chord', 'injectKey needs a parsed chord');
  const args = [];
  if (focus && Number.isFinite(focus.x) && Number.isFinite(focus.y)) args.push('mousemove', String(Math.round(focus.x)), String(Math.round(focus.y)));
  args.push(...focusArgs(window), 'key', '--clearmodifiers', chord.xdotool);
  const r = await runInject(bins.xdotool, args, { env: xenv, timeout, signal });
  if (r.killed) return afterKill(r, { what: `the chord ${chord.xdotool}`, timeout, bins, xenv, keysyms: keysymsOfChord(chord), python });
  return r.err ? refuse('inject_failed', `xdotool key failed: ${r.err.message.split('\n')[0]}`) : { ok: true, did: { verb: 'key', chord: chord.xdotool, backend: 'xtest' } };
}
/** The buttons a point click may press — anything else is refused by name (lane E M8: a coerced
 *  wheel button became a LEFT click); the wheel is `injectScroll`. */
const CLICK_BUTTONS = Object.freeze([1, 2, 3]);
/** A coordinate click on OUR display (audited `by:'point'` by the caller). No `--sync` (M9). B-dbb4 M3 (r2220): `window` = the X
 *  window the click lands in, given the keyboard IN THE SAME xdotool call, after the pointer moved and before the button (as a
 *  person's click through a viewer focuses its window); null ⇒ the click alone, as before. */
async function injectClick({ bins, xenv, x, y, button = 1, window = null, timeout = 5000, signal = null, python = 'python3' } = {}) {
  if (!bins || !bins.xdotool) return refuse('no_injection_backend', 'xdotool not on PATH');
  if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || y < 0) return refuse('bad-request', '--at needs two non-negative integers x,y');
  const b = button == null || button === '' ? 1 : Number(button);
  if (!CLICK_BUTTONS.includes(b)) return refuse('bad-request', `--button is 1 (left), 2 (middle) or 3 (right) — not ${JSON.stringify(button)}; the wheel is \`vibespace-window scroll\``);
  const r = await runInject(bins.xdotool, ['mousemove', String(Math.round(x)), String(Math.round(y)), ...focusArgs(window), 'click', String(b)], { env: xenv, timeout, signal });
  if (r.killed) return afterKill(r, { what: `the click (button ${b})`, timeout, bins, xenv, buttons: [b], python });
  return r.err ? refuse('inject_failed', `xdotool click failed: ${r.err.message.split('\n')[0]}`) : { ok: true, did: { verb: 'click', by: 'point', x: Math.round(x), y: Math.round(y), button: b, backend: 'xtest', ...(focusArgs(window).length ? { focused: window } : {}) } };
}
/** Lane E (D7): the WHEEL — X buttons 4/5/6/7 = up/down/left/right, `by` notches (1..20; Chrome scrolls 120 px a
 *  notch, measured) at a display point (null = where the pointer is). */
const SCROLL_BUTTONS = Object.freeze({ up: 4, down: 5, left: 6, right: 7 });
const SCROLL_MAX = 20;
async function injectScroll({ bins, xenv, x = null, y = null, direction, by = 3, timeout = 5000, signal = null, python = 'python3' } = {}) {
  if (!bins || !bins.xdotool) return refuse('no_injection_backend', 'xdotool not on PATH');
  const btn = SCROLL_BUTTONS[String(direction || '').toLowerCase()];
  if (!btn) return refuse('bad-request', `scroll needs a direction: ${Object.keys(SCROLL_BUTTONS).join(' | ')}`);
  const n = Number(by);
  if (!Number.isInteger(n) || n < 1 || n > SCROLL_MAX) return refuse('bad-request', `--by is a whole number of wheel notches, 1..${SCROLL_MAX}`);
  const args = [];
  if (x != null && y != null) {
    if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || y < 0) return refuse('bad-request', '--at needs two non-negative integers x,y');
    args.push('mousemove', String(Math.round(x)), String(Math.round(y)));
  }
  args.push('click', '--repeat', String(n), '--delay', '20', String(btn));
  const r = await runInject(bins.xdotool, args, { env: xenv, timeout, signal });
  if (r.killed) return afterKill(r, { what: `the scroll (${n} notch${n === 1 ? '' : 'es'})`, timeout, bins, xenv, buttons: [btn], python });
  return r.err ? refuse('inject_failed', `xdotool scroll failed: ${r.err.message.split('\n')[0]}`) : { ok: true, did: { verb: 'scroll', direction: String(direction).toLowerCase(), by: n, ...(x != null ? { x: Math.round(x), y: Math.round(y) } : {}), backend: 'xtest' } };
}
/** Lane E (D7): TYPED text as key events into whatever holds focus on OUR display (pixel mode's `type`, and a
 *  tree node that is editable without EditableText — Chrome's entries). The text is ONE argv item after `--`
 *  (never parsed as an option); the caller audits its length, never the text.
 *  Lane E verify r2 (L5): xdotool types one character per `TYPE_DELAY_MS` (measured 12.5 ms), so `TYPE_MAX` 4000 could
 *  never finish inside the old fixed 20 s timeout (killed after ~1,600 characters and answered inject_failed). Now
 *  `TYPE_MAX` = 1500 and the timeout SCALES with the text (`typeTimeoutMs` — twice the nominal typing time + 5 s), and
 *  the run is the lease's to cancel (`signal`): a takeover or a lost share kills it and releases the held key. */
const TYPE_DELAY_MS = 12;
const TYPE_MAX = 1500;
/** Lane E verify r3 (F3): the first character xdotool can only type through a UTF-8 locale — `{ch, cp, n}` (n = its
 *  1-based position in characters) or null for an all-ASCII text. */
function firstNonAscii(text) {
  let n = 0;
  for (const ch of String(text ?? '')) { n++; const cp = ch.codePointAt(0); if (cp > 0x7f) return { ch, cp, n }; }
  return null;
}
const typeTimeoutMs = (n) => 5000 + 2 * TYPE_DELAY_MS * Math.max(0, Number(n) || 0);
/** One text's whole time when it goes in batches, its wait for its turn included (each batch costs 150 ms, a display may have few
 *  empty keys, another text may be typed there): the tool waits 60 s for its answer (src/cli-call.js), so a text that would go
 *  past it stops here and says how far it came. */
const TEXT_WITHIN_MS = 50000, TEXT_SLACK_MS = 5000;
/**
 * B-7baf (主开发 r16076): ONE text → key presses, whatever the display's keyboard map lacks. A plain ASCII text is ONE xdotool
 * run, as before. Any other text is typed AFTER the characters the map lacks were bound to empty keys (src/window-typist.js:
 * xdotool's own way binds and blanks one key per character within 3 ms, and a window that is later loses it). A vault value (`secret`)
 * asks the helper whatever it holds: `t.bare` (nothing can be bound on this machine) is then the same for every value.
 * `aim()` = the caller's last look and the focus of the field, run ONCE, when the text's turn has come and its first characters are
 * bound, right before the first key (r16355 (2)): a text may stand up to TEXT_WITHIN_MS behind another one on that display, and a
 * focus set before that wait is anybody's when it ends. What it throws is thrown here, nothing typed, the keys given back.
 * `run(part, first, most)` = one xdotool run over a part of the text, `most` ms at the longest. `done(t)` answers the verb, and
 * this gives THE BORROWED KEYS BACK ONLY AFTER IT: a killed run's release pass is in it, and that finds a held key by its
 * character. `t` = `r` (the last run's result; `idle` = a cancel while nothing ran) · `keys` = null (plain, or nothing bound) |
 * 'bound-first' | 'one-by-one' (this machine cannot bind first, `why` says what it lacks: xdotool's own way) · `of` characters in
 * all, `at` of them typed by runs that ended well, `sure` of them with their keys seen unchanged after, `upto` = where the last run
 * that was started would have come, `units` = how many characters it was given · `broke` = the text did
 * not land as typed though its runs ended well: the helper's own answer (`moved`: the map was changed meanwhile; `gone`: the
 * helper died; else no empty key for a later batch), or the text would pass TEXT_WITHIN_MS.
 */
async function typeOut({ s, xenv, python, delay, secret = false, signal = null, aim = null, run }, done) {
  const CANCELLED = { err: new Error('cancelled'), cancelled: true, killed: true, idle: true };
  if (!secret && !firstNonAscii(s)) {
    if (aim) await aim();
    return done({ r: signal && signal.aborted ? CANCELLED : await run(s, true), at: 0, keys: null });
  }
  const t0 = performance.now(), left = () => TEXT_WITHIN_MS - (performance.now() - t0);
  const chars = [...s], out = { r: {}, at: 0, sure: 0, of: chars.length, keys: null, broke: null };
  const LATE = { ok: false, why: `it would take more than the ${TEXT_WITHIN_MS / 1000} s one text may take, its wait for its turn included` };
  const job = await typist.open({ text: s, xenv, python, secret, signal, within: left() });
  if (job.cancelled) return done({ ...out, r: CANCELLED });
  if (job.late) return done({ ...out, broke: LATE });
  try {
    out.keys = job.ok ? 'bound-first' : 'one-by-one';
    if (!job.ok) out.why = job.why;
    out.bare = job.bare;
    for (let b = job.ok ? job : { ok: true, upto: chars.length }; b.ok;) {
      if (aim && !out.at) await aim();
      if (signal && signal.aborted) { out.r = CANCELLED; break; }
      const part = chars.slice(out.at, b.upto).join('');
      if (left() < (b.upto - out.at) * delay) { out.broke = LATE; break; }
      out.upto = b.upto; out.units = b.upto - out.at;
      out.r = await run(part, out.at === 0, left() + TEXT_SLACK_MS);
      if (out.r.err) break;
      out.sure = out.at;
      out.at = b.upto;
      const last = out.at >= chars.length;
      b = await (!job.ok ? { ok: true } : last ? job.end() : job.next());
      if (!b.ok) out.broke = b;
      else if (last) { out.sure = out.at; break; }
    }
    return await done(out);
  } finally { await job.end(); }
}
/** What of a text is in the window, in characters (r16084 (2)): an agent completes or clears it, it never types all of it again
 *  blind. For an agent's own text only: a vault value's answer names no length. */
const span = (a, b, what) => (b < a ? [] : [`${a === b ? `character ${a}` : `characters ${a} to ${b}`} ${what}`]);
const parts = (sure, sent, of) => [...span(1, sure, 'went in before that'), ...span(sure + 1, sent, 'may be missing or wrong'), ...span(sent + 1, of, 'not sent')].join('; ');
/** …when its keys went away under it, or its time was over */
function brokeWords({ broke, sure, at, of }) {
  const kept = broke.moved || broke.gone ? sure : at;   // no empty key for a later batch, or no time: what was typed before that is in no doubt
  const why = broke.moved ? 'the display\'s keyboard map was changed while the text was typed (a viewer opened, or somebody composed text there)' : `the text could not be typed to its end: ${broke.why}`;
  return `${why} — ${parts(kept, at, of)}${at ? '. Read the field before you type any of it again' : '.'}`;
}
/** …when one run of a text that goes in several was cancelled, killed or failed (`sent` = how far it can have come) */
const cutWords = ({ at, upto = 0, of }, sent = upto) => (sent && (at || sent < of) ? `; ${parts(at, sent, of)}` : '');
/** B-f18a ③: the stderr lines a refusal may quote — xdotool's own messages, measured 2026-10-03 on xdotool 3 (no display,
 *  a C locale under a multi-byte text). Anything else is withheld and counted: a tracing wrapper (`set -x`) or a binary
 *  posing as xdotool on PATH can print its argv — the typed text — back, and the refusal is not where the text goes. */
const XDO_STDERR_KNOWN = Object.freeze([/^Invalid multi-byte sequence encountered$/, /^xdo_enter_text_window reported an error$/, /^Failed creating new xdo instance$/, /^Error: Can't open display: (\(null\)|:\d{1,5}(\.\d{1,3})?)$/]);
function xdoStderr(stderr) {
  const lines = [...new Set(String(stderr || '').split('\n').map((l) => l.trim()).filter(Boolean))];
  const known = lines.filter((l) => XDO_STDERR_KNOWN.some((re) => re.test(l)));
  const other = lines.length - known.length;
  return [...known, ...(other ? [`${other} other line${other === 1 ? '' : 's'} withheld`] : [])].join('; ') || 'no message';
}
/** Lane window-dialog-member: X focus to ONE window (a dialog's top-level, `window` = its xid) in the same xdotool
 *  connection, before the keys — measured on xpra: with a viewer the main window holds X focus and a modal dialog's keys
 *  went to it; with none, focus is PointerRoot. */
const focusArgs = (window) => (Number.isInteger(window) && window > 0 ? ['windowfocus', String(window)] : []);
async function injectType({ bins, xenv, text, replace = false, focus = null, window = null, timeout = null, signal = null, aim = null, python = 'python3', delay = TYPE_DELAY_MS } = {}) {
  if (!bins || !bins.xdotool) return refuse('no_injection_backend', 'xdotool not on PATH');
  const s = String(text ?? '');
  if (!s) return refuse('bad-request', 'type needs some text');
  if (s.length > TYPE_MAX) return refuse('bad-request', `typed text is at most ${TYPE_MAX} characters a call (about ${Math.ceil(TYPE_MAX * TYPE_DELAY_MS / 1000)} s of keystrokes) — split a longer text over several calls`);
  if (/[\u0000]/.test(s)) return refuse('bad-request', 'typed text may not contain a NUL');
  // `replace` selects what the field holds first (ctrl+a — a chord in the same connection, ordered before the text)
  // `focus` = a point inside the window (the key verb's rule): on a display whose X focus follows the pointer, keys
  // typed with the pointer elsewhere are lost (measured on xterm under xpra: the Return after it landed, the text did not)
  const move = focus && Number.isFinite(focus.x) && Number.isFinite(focus.y) ? ['mousemove', String(Math.round(focus.x)), String(Math.round(focus.y))] : [];
  const d = Number.isInteger(delay) && delay >= 1 && delay <= 5000 ? delay : TYPE_DELAY_MS; // `delay` exists for the suite's real-display cancel leg
  const tmo = Number(timeout) > 0 ? Number(timeout) : typeTimeoutMs(s.length) + (d - TYPE_DELAY_MS) * 2 * s.length;
  // lane E verify r3 (F3): xdotool decodes the text through the C locale — a non-ASCII text runs under desktop-display's
  // UTF-8 rule (LC_ALL=C.UTF-8, else the env's own UTF-8 locale), and when no UTF-8 locale loads it is refused BY NAME
  // here, before anything is typed (measured without one: the ASCII before the first multi-byte character LANDED, then
  // xdotool failed — a half-typed text answered as a plain failure)
  const wide = firstNonAscii(s);
  const loc = wide ? await display.utf8LocaleEnv(xenv, { bins }) : { ok: true, env: xenv };
  if (!loc.ok) return refuse('no_utf8_locale', `the text holds ${JSON.stringify(wide.ch)} (U+${wide.cp.toString(16).toUpperCase().padStart(4, '0')}, character ${wide.n}), and xdotool can type a non-ASCII character only through a UTF-8 locale — none loads on this machine (tried ${loc.tried.join(', ')}: ${loc.why}); nothing was typed`);
  const lead = [...move, ...focusArgs(window), ...(replace ? ['key', '--clearmodifiers', 'ctrl+a'] : [])];
  let bound = tmo;
  const run = (part, first, most = tmo) => runInject(bins.xdotool, [...(first ? lead : []), 'type', '--clearmodifiers', '--delay', String(d), '--', part], { env: loc.env, timeout: (bound = Math.min(tmo, Math.ceil(most))), signal });
  return typeOut({ s, xenv, python, delay: d, signal, aim, run }, async (t) => {
    const r = t.r;
    // a cancel while nothing ran: nothing is held, and a release pass could let go of a key another text presses on that display
    if (r.idle) return refuse('inject_failed', t.at ? `the typing was cancelled${cutWords(t)}` : 'the typing was cancelled before it began — nothing was typed', { cancelled: true, partial: t.at > 0 });
    if (r.killed) { const k = await afterKill(r, { what: `typing ${t.units || s.length} character(s)`, timeout: bound, bins, xenv, keysyms: keysymsOfText(s, { replace }), python }); return { ...k, why: k.why + cutWords(t) }; }
    // a type xdotool gave up on AFTER it started may have typed what came before the failure (`partial`); its own message
    // is the why — never the command line, which holds the text (the audit records a length, never the text)
    if (r.err) return refuse('inject_failed', `xdotool type failed${r.spawnFailed ? ` to start: ${String(r.err.code || r.err.message).split('\n')[0]}` : ` (exit ${r.err.code}): ${xdoStderr(r.stderr).slice(0, 200)} — what it typed before the failure may already be in the window`}${cutWords(t, r.spawnFailed ? t.at : t.upto)}`, r.spawnFailed && !t.at ? {} : { partial: true });
    // cancelled while the helper was asked: the holder lost the window, and the engine says that first
    if (t.broke) return refuse('inject_failed', brokeWords(t), signal && signal.aborted ? { cancelled: true, partial: t.at > 0 } : t.at ? { partial: true } : {});
    return { ok: true, did: { verb: 'type', by: 'inject', chars: s.length, backend: 'xtest', ...(t.keys ? { keys: t.keys } : {}) }, ...(t.keys === 'one-by-one' ? { note: `characters this keyboard map lacks were typed one key at a time (${t.why}): a slow window can lose one of them — read the field back` } : {}) };
  });
}
/** B-47aa U1 (主开发 r6159 (A), (B), (D)) — A VAULT VALUE TYPED AS KEYS into whatever holds the focus on OUR display: the person's
 *  own press on the window's fill panel. The text goes to xdotool on ITS STDIN (`type --file -`), never in its argument list
 *  and never in an environment that outlives it; no clipboard and no selection on any road (xdotool types key events); the
 *  same UTF-8 locale rule, the same cancel signal (a revoke, the window gone) and the same release pass as injectType. ONE
 *  typing a call — the caller never repeats it by itself: a run killed or failed part-way answers `partial` (unknown). The
 *  answer carries NO length: the caller says how many ROWS were typed, never a value's size. */
async function injectTypeStdin({ bins, xenv, text, focus = null, window = null, timeout = null, signal = null, python = 'python3', delay = TYPE_DELAY_MS } = {}) {
  if (!bins || !bins.xdotool) return refuse('no_injection_backend', 'xdotool not on PATH');
  const s = String(text ?? '');
  if (!s) return refuse('bad-request', 'nothing to type');
  if (s.length > TYPE_MAX) return refuse('bad-request', `the value is longer than one typing takes (${TYPE_MAX} characters as keys) — nothing was typed`);
  if (/[\u0000]/.test(s)) return refuse('bad-request', 'a value with a NUL cannot be typed as keys — nothing was typed');
  const move = focus && Number.isFinite(focus.x) && Number.isFinite(focus.y) ? ['mousemove', String(Math.round(focus.x)), String(Math.round(focus.y))] : [];
  const d = Number.isInteger(delay) && delay >= 1 && delay <= 5000 ? delay : TYPE_DELAY_MS;
  const tmo = Number(timeout) > 0 ? Number(timeout) : typeTimeoutMs(s.length) + (d - TYPE_DELAY_MS) * 2 * s.length;
  const wide = firstNonAscii(s);
  const loc = wide ? await display.utf8LocaleEnv(xenv, { bins }) : { ok: true, env: xenv };
  if (!loc.ok) return refuse('no_utf8_locale', 'the value holds a character xdotool can type only through a UTF-8 locale, and none loads on this machine — nothing was typed');
  let bound = tmo;
  const run = (part, first, most = tmo) => runInject(bins.xdotool, [...(first ? [...move, ...focusArgs(window)] : []), 'type', '--clearmodifiers', '--delay', String(d), '--file', '-'], { env: loc.env, timeout: (bound = Math.min(tmo, Math.ceil(most))), signal, stdinText: part });
  const answer = async (t) => {
    const r = t.r;
    // a cancel while nothing ran: no release pass (it could let go of a key another text presses), and the same words all the same:
    // where it stood (before it began, between two batches) can say how many batches the value takes, so how much of it is off the map
    if (r.idle || (t.broke && signal && signal.aborted)) return { ...refuse('inject_failed', 'the typing was cancelled part-way — whatever it had pressed was released'), partial: true, cancelled: true };
    if (r.killed) {
      await afterKill(r, { what: 'typing a value', timeout: bound, bins, xenv, keysyms: keysymsOfText(s, { replace: false }), python, argvModsOnly: true });   // the release pass SETTLES before the answer
      // r6256 (3): a killed typing's answer carries NOTHING derived from the value — not its bound (it grows with the length), not
      // the release's count (the value's own keys), not afterKill's words: one fixed refusal, the same however long the value
      return { ...refuse('inject_failed', r.cancelled ? 'the typing was cancelled part-way — whatever it had pressed was released' : 'the typing was stopped part-way — whatever it had pressed was released'), partial: true, ...(r.cancelled ? { cancelled: true } : {}) };
    }
    // B-7baf, the same law: a value whose keys went away under it, whose time was over, or a LATER run of which failed (it would say that
    // the value went in several: it holds more than a few characters off the map), answers the same fixed words, wherever it
    // stood, and `keys` (which road) is not told at all
    if (t.broke || (r.err && t.at)) return { ...refuse('inject_failed', 'the typing was stopped part-way — whatever it had pressed was released'), partial: true };
    if (r.err) return { ...refuse('inject_failed', `xdotool type failed${r.spawnFailed ? ' to start' : ` (exit ${r.err.code}): ${xdoStderr(r.stderr).slice(0, 200)}`}`), partial: !r.spawnFailed };
    return { ok: true, did: { verb: 'type', by: 'inject', backend: 'xtest', road: 'stdin' } };
  };
  // r16355 (3): what this MACHINE cannot do is told, the same words for every value (each one asks, a plain one too); by which road
  // this value went is not
  return typeOut({ s, xenv, python, delay: d, secret: true, signal, run }, async (t) => ({ ...(await answer(t)), ...(t.bare ? { unprepared: true } : {}) }));
}
/** The display's size as X states it (`xdotool getdisplaygeometry`) — `{ok, w, h}`; a point beyond it cannot be clicked. */
async function displayGeometry({ bins, xenv, timeout = 3000 } = {}) {
  if (!bins || !bins.xdotool) return { ok: false, w: 0, h: 0 };
  const r = await run(bins.xdotool, ['getdisplaygeometry'], { env: xenv, timeout });
  const m = /^(\d+)\s+(\d+)/.exec(r.stdout.trim());
  return !r.err && m ? { ok: true, w: Number(m[1]), h: Number(m[2]) } : { ok: false, w: 0, h: 0 };
}
/** Lane E (D7): the pixel road's READ — the app's own windows (window-reach `pixelPlan`) grabbed as themselves and
 *  composed onto the plan's canvas (helper op `windowshot`); writes `out` (`format` says as what, as above). */
async function windowShot({ xenv, out, plan, pngOnly = false, wallMs = TRAVERSAL_LIMITS.ACT_WALL_MS, ...rest } = {}) {
  if (!xenv || !xenv.DISPLAY) return refuse('bad-request', 'windowShot needs an x11 env naming the display');
  if (!plan || !plan.ok) return refuse('bad-request', 'windowShot needs a window plan');
  return runHelper({ op: 'windowshot', out, origin: plan.origin, w: plan.w, h: plan.h, windows: plan.members, ...(pngOnly ? { pngOnly: true } : {}) }, { env: xenv, wallMs, ...rest });
}
/** Lane E: keyboard focus to ONE node through the tree (Component.grab_focus) — the first half of an injected type. */
async function focusNode({ entry, callTimeoutMs = TRAVERSAL_LIMITS.CALL_TIMEOUT_MS, wallMs = TRAVERSAL_LIMITS.ACT_WALL_MS, env = process.env, ...rest } = {}) {
  if (!entry || !Number.isInteger(entry.pid) || !Array.isArray(entry.path)) return refuse('bad-request', 'focusNode needs a ref entry (pid + path)');
  return runHelper({ op: 'act', pid: entry.pid, path: entry.path, expect: { role: entry.role, name: entry.name }, verb: 'focus', callTimeoutMs }, { env, wallMs, ...rest });
}

/** Lane window-dialog-member: map the xpra corrals of the app's top-levels no viewer has shown (window-reach
 *  `unshownFrames`) — what an attaching viewer's map-window does; ONE xdotool, bounded. `fits` (window-reach `corralFits`):
 *  the corrals that do not stand around their window are put around it first (its window at the corral's own corner, the
 *  corral the window's size) — else a click past the corral's old edge is lost while the picture shows the whole window. */
async function showWindows({ bins, xenv, frames = [], fits = [], timeout = 3000 } = {}) {
  if (!bins || !bins.xdotool) return refuse('no_injection_backend', 'xdotool not on PATH');
  const ids = (Array.isArray(frames) ? frames : []).filter((f) => Number.isInteger(f) && f > 0).slice(0, 16);
  if (!ids.length) return { ok: true, mapped: [] };
  const fitOf = (f) => (Array.isArray(fits) ? fits : []).find((x) => x && x.frame === f && [x.id, x.w, x.h].every((n) => Number.isInteger(n) && n > 0)) || null;
  const r = await runInject(bins.xdotool, ids.flatMap((f) => { const t = fitOf(f); return [...(t && t.inset ? ['windowmove', String(t.id), '0', '0'] : []), ...(t ? ['windowsize', String(f), String(t.w), String(t.h)] : []), 'windowmap', String(f)]; }), { env: xenv, timeout });
  return r.err ? refuse('inject_failed', `xdotool windowmap failed: ${String(r.err.message).split('\n')[0]}`) : { ok: true, mapped: ids };
}

// ── an app's DIALOG is part of its window (lane window-dialog-member, owner 2026-10-11) ──────────
const DIALOG_ROLES = Object.freeze(['dialog', 'alert', 'file chooser', 'color chooser', 'font chooser']);
const sane = (b) => !!b && Number(b.w) > 1 && Number(b.h) > 1 && Math.abs(Number(b.x)) < 1e6 && Math.abs(Number(b.y)) < 1e6;
/** PURE: a snapshot's nodes → `{ nodes, dialog }`. When the tree holds a SHOWING dialog (the shallowest, last-listed one:
 *  a dialog opened over another wins), its subtree comes FIRST (refs unchanged) and `dialog` = `{ ref, role, name,
 *  bounds, path, field }` — `field` = its focused editable, else its first showing editable (null when none). */
function dialogFirst(nodes) {
  const list = Array.isArray(nodes) ? nodes : [];
  const shown = list.filter((n) => n && DIALOG_ROLES.includes(n.role) && Array.isArray(n.states) && n.states.includes('showing'));
  if (!shown.length) return { nodes: list, dialog: null };
  const minDepth = Math.min(...shown.map((n) => Number(n.depth) || 0));
  const d = shown.filter((n) => (Number(n.depth) || 0) === minDepth).pop();
  const byRef = new Map(list.map((n) => [n.ref, n]));
  const inside = (n) => { for (let c = n, hops = 0; c && hops < 200; c = byRef.get(c.parent), hops++) if (c === d) return true; return false; };
  const mine = list.filter(inside), rest = list.filter((n) => !inside(n));
  const ed = mine.filter((n) => n !== d && (n.editable || (Array.isArray(n.states) && n.states.includes('editable'))) && sane(n.bounds));
  const f = ed.find((n) => n.states.includes('focused')) || ed.find((n) => (n.states || []).includes('showing')) || ed[0] || null;
  return { nodes: [...mine, ...rest], dialog: { ref: d.ref, role: d.role, name: d.name || '', bounds: d.bounds || null, path: d.path || null, field: f ? { ref: f.ref, role: f.role, name: f.name || '' } : null } };
}
/** PURE: the snapshot's head line when a dialog is up (null otherwise). */
function dialogHead(dialog) {
  if (!dialog) return null;
  return `a dialog is up: ${JSON.stringify(dialog.name || dialog.role)} (${dialog.ref}) — act on it first; ${dialog.field ? `its text field: ${dialog.field.ref}` : 'it has no text field'} (its subtree is listed first; to dismiss it, click its button by ref or key Escape)`;
}
/** PURE: `type` WITHOUT a ref while the last snapshot showed a dialog — the focused node when it is an editable (the
 *  dialog's own field holds focus, or the dialog was closed since), else the dialog's text field; never a non-editable
 *  focus such as the frame's document (JASP's `document web` ⇒ node_not_editable, owner 2026-10-11). */
function typeTarget({ focused = null, dialog = null } = {}) {
  const editable = !!(focused && (focused.editable || (Array.isArray(focused.states) && focused.states.includes('editable'))));
  if (!dialog || !dialog.field || editable) return { use: 'focused', ref: focused ? focused.ref : null };
  return { use: 'dialog-field', ref: dialog.field.ref };
}

/** A snapshot's node list trimmed to what an agent reads (the path stays
 *  server-side with the ref table). */
function nodeView(n) {
  const v = { ref: n.ref, role: n.role, name: n.name, depth: n.depth };
  if (n.parent) v.parent = n.parent;
  if (n.bounds) v.bounds = n.bounds;
  if (n.actions) v.actions = n.actions;
  if (n.editable) v.editable = true;
  if (n.text != null && n.text !== '' && n.text !== n.name) v.text = n.text;
  if (n.textHidden) v.textHidden = true;   // B-4be3: the tree's hidden-text role — no text, said
  const st = (n.states || []).filter((s) => ['focused', 'checked', 'selected', 'expanded', 'pressed', 'editable', 'focusable', 'visible', 'showing'].includes(s));
  if (st.length) v.states = st;
  return v;
}

/** PURE (fb-4d25432476): the summary's words for a snapshot cut short — it names the bound that cut it: the TRAVERSAL DEADLINE
 *  (the helper's wall time; a busy machine answers slowly — read one part with --under) and/or the NODE BUDGET (--budget). A reply
 *  that names no cause (an older helper) is the budget's, as its words always said; not truncated ⇒ null */
function truncationSays(s) {
  if (!s || !s.truncated) return null;
  const by = Array.isArray(s.truncatedBy) && s.truncatedBy.length ? s.truncatedBy : ['budget'];
  const parts = [];
  if (by.includes('deadline')) parts.push(`at the traversal deadline (${Math.round((Number(s.wallMs) || TRAVERSAL_LIMITS.WALL_MS) / 1000)} s: the machine answered slowly — read one part at a time with --under @ref)`);
  if (by.includes('budget')) parts.push(`at the ${s.budget}-node budget — --budget N up to ${TRAVERSAL_LIMITS.SNAPSHOT_MAX_BUDGET}`);
  return 'TRUNCATED ' + parts.join('; and ');
}

module.exports = {
  truncationSays, // fb-4d25432476: the summary names the bound that cut a snapshot
  treeEnvOf, a11yBusesOf, // lane app-display-a11y-bus
  HELPER_PATH, HELPER_FILE, TRAVERSAL_LIMITS, REFUSALS, refuse,
  // mirror red on 2.369.181: the failures that mean "no tree here" (an auto share folds them into mode_pixels)
  TREE_UNREACHABLE, treeUnreachable,
  runHelper, probeA11y, probeInputBackends, keyboardWindow /* B-dbb4 M3, r1879 */, probeScreenCastPortal, resetProbeMemo, envKeyOf,
  verbVerdicts, parseChord, pickAction, ACTION_PREFERENCE, NEVER_BY_DEFAULT, NAMED_KEYS, refTableOf, resolveRef, targetRows, nodeView, textBoundOf,
  snapshotTarget, actOnNode, focusedNode, screenshotDisplay, injectKey, injectClick, focusChain,
  // lane E (D7): the pixel road
  CLICK_BUTTONS, SCROLL_BUTTONS, SCROLL_MAX, TYPE_MAX, injectScroll, injectType, injectTypeStdin, xdoStderr, XDO_STDERR_KNOWN, displayGeometry, windowShot, focusNode,
  // lane E verify r2 (L5): the cancellable injection + the release pass
  TYPE_DELAY_MS, TEXT_WITHIN_MS, TEXT_SLACK_MS, typeTimeoutMs, runInject, releaseHeld, keysymsOfText, keysymsOfChord, RELEASE_PY, RELEASE_MAX,
  // lane E verify r3 (F3): the text's first non-ASCII character (the no_utf8_locale refusal names it)
  firstNonAscii,
  // lane window-dialog-member: an app's dialog is part of its window
  DIALOG_ROLES, dialogFirst, dialogHead, typeTarget, showWindows,
};
