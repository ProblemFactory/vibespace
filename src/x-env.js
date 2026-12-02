'use strict';
// THE X DISPLAY PROBE, NEVER ON THE HUB's LOOP (主开发 r7294 / r7303, lane hub-loop-stalls; docs/architecture-map.md names this
// file). Linux only. The inherited DISPLAY is unreliable: the hub is often (re)started from a shell with a stale value (:99 with no
// server behind it), and under XWayland the display also needs the compositor's XAUTHORITY cookie. So the hub probes the
// candidates and keeps the first {DISPLAY, XAUTHORITY} pair that answers. That pair is used for the hub's own xclip calls (the
// paste route) and handed to every local agent CLI it starts (the CLI reads the clipboard itself on Ctrl+V).
// Until 2.369.428 the probe ran SYNCHRONOUS children (xset q per display × sign-in candidate, 1500 ms each; xauth merge 3000 ms;
// xset q 1500 ms) at the hub's start and at every refresh: a display that accepts and never answers held the loop 1.5 s a pair,
// and every dead socket a desktop suite left cost a child. THE LAWS NOW:
//  · NEVER ON THE LOOP: no synchronous child. The folders are read with fs.promises; the tools' paths come from the async lookup;
//    every child goes through the hub's STARTER (src/server/child-starter.js — a small process forks it, never the hub) with the
//    starter's service env plus DISPLAY / XAUTHORITY (envAdd), never the hub's whole env.
//  · NO CHILD FROM THE HUB, EVER: a starter that cannot be reached (on its old direct road, or down after a fault, or answering
//    «unknown») is never asked; the probe answers the fallback pair, says so ONCE in the journal, and the next refresh tries again.
//  · ONE DEADLINE for the whole probe (DEADLINE_MS from its start): each child's bound is today's bound or the time left,
//    whichever is smaller; at the deadline the probe answers what it has.
//  · A SOCKET NOBODY LISTENS ON COSTS NO CHILD: each LISTED display is first tried by a connect on its socket (CONNECT_MS,
//    CONNECT_AT_ONCE together); only a display that accepts is asked. The INHERITED display is asked directly, as the release asked
//    it (its socket file may be gone while its server answers on the abstract socket; a host form has none here), under the deadline.
//  · THE ORDER AND THE WINNER AS BEFORE: the inherited display first, then the listeners in the folder's order; each display with
//    each sign-in candidate (none, the inherited XAUTHORITY, /run/user/<uid>/*auth*, ~/.Xauthority); the first pair that replies
//    wins, then the merge into ~/.Xauthority as before. ONE CHANGE: a pair whose xset reaches its bound marks its display HUNG for
//    that probe (its other candidates are skipped — a server that does not answer answers no cookie).
//  · ONE PROBE AT A TIME: refresh() while a probe runs returns that same promise.
//  · X_ENV is the ONE mutable object (consumers hold the object, never a copy). It holds the inherited pair (probed: false) until
//    the first probe lands, then Object.assign. Its two NON-enumerable methods: ready() — the FIRST probe's promise (a local
//    conversation's start awaits it, src/ws-create.js) — and landed().
// Test: scripts/test-x-env.mjs (stand-in xset / xauth, sockets of its own, no real display).
const fs = require('fs');
const net = require('net');
const os = require('os');
const path = require('path');
const { performance } = require('perf_hooks');

const DEADLINE_MS = 4000;      // the WHOLE probe's one deadline (主开发 r7303)
const CONNECT_MS = 250;        // one socket's connect test
const CONNECT_AT_ONCE = 16;    // connect tests in flight together
const ACCESS_MS = 300;         // one sign-in candidate's existence check (a home on a slow share), cut to the time left (r7352 (4))
const XSET_MS = 1500;          // xset q, as before (each cut to the time left)
const MERGE_MS = 3000;         // xauth merge, as before
const SOCKET_DIR = '/tmp/.X11-unix';

/** the socket a display of the form :N (or :N.S) listens on in `dir`, else null (a host form: no socket here) */
function socketOf(display, dir) { const m = /^:(\d+)(?:\.\d+)?$/.exec(String(display || '')); return m ? path.join(dir, 'X' + m[1]) : null; }

/** one connect test: true = the socket accepts; false = refused, missing, or no answer within `ms` (off the loop: node's net) */
function accepts(sock, ms) {
  return new Promise((resolve) => {
    let done = false;
    const end = (v) => { if (done) return; done = true; clearTimeout(t); try { c.destroy(); } catch { } resolve(v); };
    const c = net.connect({ path: sock });
    const t = setTimeout(() => end(false), Math.max(1, ms));
    c.on('connect', () => end(true));
    c.on('error', () => end(false));
  });
}

/**
 * @param platform   process.platform (not linux: the inherited pair, no probe — as before)
 * @param inherited  {DISPLAY, XAUTHORITY} the hub started with
 * @param socketDir  the X sockets' folder
 * @param authDirs   () → folders whose *auth* files are sign-in candidates (/run/user/<uid>)
 * @param home       () → the home whose .Xauthority is the stable sign-in file
 * @param resolveTool (name) → Promise<path> — the tool's path, never a synchronous lookup
 * @param starter    () → the hub's starter ({ run, stats })
 * @param deadlineMs the whole probe's one deadline (xsetMs / mergeMs: each child's own bound before the cut to the time left)
 */
function createXEnv({ platform = process.platform, inherited = { DISPLAY: process.env.DISPLAY || '', XAUTHORITY: process.env.XAUTHORITY || '' },
  socketDir = SOCKET_DIR, authDirs = () => (typeof process.getuid === 'function' ? [`/run/user/${process.getuid()}`] : []), home = () => os.homedir(),
  resolveTool = (name) => require('./server/cli-cmd.js').resolveCmdAsync(name), starter = () => require('./server/child-starter.js').childStarter(),
  deadlineMs = DEADLINE_MS, connectMs = CONNECT_MS, xsetMs = XSET_MS, mergeMs = MERGE_MS, log = console } = {}) {
  const inh = { DISPLAY: String((inherited && inherited.DISPLAY) || ''), XAUTHORITY: String((inherited && inherited.XAUTHORITY) || '') };
  const linux = platform === 'linux';
  const fallback = () => (linux ? { DISPLAY: inh.DISPLAY, XAUTHORITY: inh.XAUTHORITY, probed: false } : { DISPLAY: inh.DISPLAY, XAUTHORITY: inh.XAUTHORITY });
  const X_ENV = fallback();
  let inflight = null, landedOnce = false, unreachSaid = false, lastLine = '', merging = false;
  /** the starter is asked only while it can be reached on ITS road: never on the old direct road (a child from the hub), never
   *  down after a fault (its next start could fall to that road) — a starter not yet started is started by its first ask */
  const reach = () => {
    let s = null; try { s = starter(); } catch (e) { return { ok: false, why: `the starter could not be had (${(e && e.message) || e})` }; }
    if (!s || typeof s.run !== 'function') return { ok: false, why: 'no starter' };
    let st = null; try { st = typeof s.stats === 'function' ? s.stats() : null; } catch { st = null; }
    if (st && st.direct) return { ok: false, why: 'the starter is on its old road (a start from the hub)' };
    if (st && st.restarted && !st.pid) return { ok: false, why: 'the starter is down after a fault' };
    return { ok: true, s };
  };
  /** ONE child through the starter → { ok, timedOut } | { unreachable } */
  async function ask(cmd, args, names, boundMs) {
    const r0 = reach();
    if (!r0.ok) return { unreachable: r0.why };
    let r = null;
    try { r = await r0.s.run(cmd, args, { timeoutMs: Math.max(1, Math.round(boundMs)), envAdd: names }); } catch (e) { return { unreachable: `the starter threw (${(e && e.message) || e})` }; }
    if (!r || r.unknown) return { unreachable: (r && r.why) || 'the starter gave no answer' };
    return { ok: r.code === 0 && !r.timedOut && !r.overflow && !r.error, timedOut: !!r.timedOut };
  }
  /** a tool's path within the time left (no answer in time ⇒ null: nothing is asked). The lookup is a child too (the starter's
   *  which): asked only while the starter can be reached ON ITS ROAD (r7352 (2)) — never a lookup started from the hub */
  const toolIn = (name, ms, ctx = null) => new Promise((resolve) => {
    const r0 = reach();
    if (!r0.ok) { if (ctx) ctx.unreachable = r0.why; return resolve(null); }
    const t = setTimeout(() => resolve(null), Math.max(1, ms));
    Promise.resolve().then(() => resolveTool(name)).then((p) => { clearTimeout(t); resolve(p || name); }, () => { clearTimeout(t); resolve(name); });
  });
  /** the merge into the stable sign-in file, as before: xauth merge, then xset q on it; either failing keeps the found pair */
  async function stabilize(found, left = () => deadlineMs, ctx = { cut: false }) {
    if (!found || !found.probed || !found.XAUTHORITY) return found;
    const stable = path.join(home(), '.Xauthority');
    // ONE MERGE AT A TIME (r7352 (3)): a probe cut at its deadline may still have its merge's last child running — a refresh then
    // keeps the found pair as it is and merges at the next refresh, never a second merge into the same file beside the first
    if (found.XAUTHORITY === stable || ctx.cut || left() <= 0 || merging) return found;
    merging = true;
    try {
      const xauth = await toolIn('xauth', left(), ctx);
      if (!xauth || ctx.cut || left() <= 0) return found;
      const m = await ask(xauth, ['merge', found.XAUTHORITY], { XAUTHORITY: stable }, Math.min(mergeMs, left()));
      if (!m.ok || ctx.cut || left() <= 0) return found;
      const xset = await toolIn('xset', left(), ctx);
      if (!xset || ctx.cut || left() <= 0) return found;
      const q = await ask(xset, ['q'], { DISPLAY: found.DISPLAY, XAUTHORITY: stable }, Math.min(xsetMs, left()));
      return q.ok ? { ...found, XAUTHORITY: stable } : found;
    } finally { merging = false; }
  }
  /** THE PROBE (it assigns nothing) → { DISPLAY, XAUTHORITY, probed } plus the facts its journal line says */
  async function detect(ctx = { cut: false, best: null, notReached: [], unreachable: null }) {
    if (!linux) return fallback();
    const t0 = performance.now(), left = () => deadlineMs - (performance.now() - t0);
    const r0 = reach();
    if (!r0.ok) { ctx.unreachable = r0.why; return fallback(); }
    const displays = [];
    if (inh.DISPLAY) displays.push(inh.DISPLAY);
    let names = []; try { names = await fs.promises.readdir(socketDir); } catch { names = []; }
    for (const f of names) if (/^X\d+$/.test(f)) { const d = ':' + f.slice(1); if (!displays.includes(d)) displays.push(d); }
    const auths = [];
    if (inh.XAUTHORITY) auths.push(inh.XAUTHORITY);
    for (const rd of authDirs()) {
      let fs1 = []; try { fs1 = await fs.promises.readdir(rd); } catch { fs1 = []; }
      // .mutter-Xwaylandauth.XXXXXX, Xauthority, xauth_XXXXXX (sddm), … — «Xwaylandauth» does not hold «xauth»: match «auth»
      for (const f of fs1) if (/auth/i.test(f)) auths.push(path.join(rd, f));
    }
    auths.push(path.join(home(), '.Xauthority'));
    const uniq = auths.filter((p, i, a) => p && a.indexOf(p) === i);
    // each candidate's existence asked off the loop and BOUNDED (r7352 (4): a home on a share that stalls answers «not there» in time)
    const accessIn = (p, ms) => new Promise((resolve) => { const t = setTimeout(() => resolve(false), Math.max(1, ms)); fs.promises.access(p).then(() => { clearTimeout(t); resolve(true); }, () => { clearTimeout(t); resolve(false); }); });
    const there = await Promise.all(uniq.map((p) => accessIn(p, Math.min(ACCESS_MS, left()))));
    const candidates = ['', ...uniq.filter((_, i) => there[i])];
    // THE CONNECT TESTS (a dead socket costs no child): CONNECT_AT_ONCE at a time, each bounded — the LISTED displays only. The
    // INHERITED display is asked directly as the release asked it (r7352 (1)): its file may be gone (a cleaner of the temp folder)
    // while its server still answers on the abstract socket — one child, under the one deadline
    const verdict = new Map();
    const queue = displays.filter((d) => d !== inh.DISPLAY && socketOf(d, socketDir));
    await Promise.all(Array.from({ length: Math.min(CONNECT_AT_ONCE, queue.length) }, async () => {
      for (let d = queue.shift(); d !== undefined; d = queue.shift()) verdict.set(d, left() > 0 ? await accepts(socketOf(d, socketDir), Math.min(connectMs, left())) : false);
    }));
    const asked = displays.filter((d) => d === inh.DISPLAY || !socketOf(d, socketDir) || verdict.get(d));
    if (!asked.length) return fallback();
    const xset = await toolIn('xset', left(), ctx);
    if (ctx.unreachable) return fallback();
    if (!xset) { ctx.notReached.push(...asked); return fallback(); }
    for (let i = 0; i < asked.length; i++) {
      const d = asked[i];
      if (ctx.cut || left() <= 0) { ctx.notReached.push(...asked.slice(i)); break; }
      for (const xa of candidates) {
        if (ctx.cut || left() <= 0) break;
        // the none candidate is the inherited cookie, as before (the old child inherited the hub's XAUTHORITY)
        const auth = xa || inh.XAUTHORITY;
        const r = await ask(xset, ['q'], { DISPLAY: d, ...(auth ? { XAUTHORITY: auth } : {}) }, Math.min(xsetMs, left()));
        if (r.unreachable) { ctx.unreachable = r.unreachable; return fallback(); }
        if (r.ok) { const found = { DISPLAY: d, XAUTHORITY: xa, probed: true }; ctx.best = found; return stabilize(found, left, ctx); }
        if (r.timedOut) { ctx.notReached.push(d); break; }   // HUNG for this probe: its other candidates are skipped
      }
    }
    return fallback();
  }
  /** what today's start line said, and no more: the display's name, the sign-in file's path (never its bytes), the displays not reached */
  const lineOf = (x, notReached) => `[x-env] X display: ${x.DISPLAY || '(none)'}${x.XAUTHORITY ? ' (xauth: ' + x.XAUTHORITY + ')' : ''} — clipboard image paste ${x.probed ? 'ready' : 'UNAVAILABLE (no working X display found)'}${notReached.length ? ` — not reached within the probe's ${deadlineMs / 1000} s: ${[...new Set(notReached)].join(', ')}` : ''}`;
  /** ONE probe at a time: a refresh while one runs is that same probe */
  function refresh() {
    if (inflight) return inflight;
    const ctx = { cut: false, best: null, notReached: [], unreachable: null };
    let timer = null;
    const cut = new Promise((resolve) => { timer = setTimeout(() => { ctx.cut = true; resolve(ctx.best || fallback()); }, deadlineMs + 50); if (timer.unref) timer.unref(); });
    inflight = Promise.race([detect(ctx), cut]).then((r) => r, (e) => { try { log.warn?.(`[x-env] the display probe failed (${(e && e.message) || e}) — the inherited display stands`); } catch { } return fallback(); }).then((r) => {
      clearTimeout(timer);
      Object.assign(X_ENV, r);
      if (ctx.unreachable) { if (!unreachSaid) { unreachSaid = true; try { log.warn?.(`[x-env] the display probe did not reach the hub's starter (${ctx.unreachable}) — the inherited display stands; the next refresh tries again`); } catch { } } }
      else unreachSaid = false;
      if (linux) { const line = lineOf(X_ENV, ctx.notReached); if (!landedOnce || line !== lastLine) { lastLine = line; try { log.log?.(line); } catch { } } }
      landedOnce = true;
      return X_ENV;
    }).finally(() => { inflight = null; });
    return inflight;
  }
  const first = refresh();
  Object.defineProperty(X_ENV, 'ready', { value: () => first, enumerable: false });
  Object.defineProperty(X_ENV, 'landed', { value: () => landedOnce, enumerable: false });
  return { X_ENV, refresh, detect: () => detect(), stabilize: (found) => stabilize(found) };
}

module.exports = { createXEnv, socketOf, accepts, DEADLINE_MS, CONNECT_MS, CONNECT_AT_ONCE, XSET_MS, MERGE_MS, SOCKET_DIR };
