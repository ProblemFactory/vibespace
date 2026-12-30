'use strict';
/**
 * WINDOW-STREAM ENGINE — ORCH: which streams of a window run, and what ends each (`vibespace-window stream`, lane window-frames).
 * What may be asked, the file in memory and the one process are src/window-stream.js. WHO may have a stream is no decision of this
 * file: the window engine (src/server/window-targets-engine.js) hands in, for each one, `judge` — its own stillHeld, the look every
 * verb takes — and `look`, the windows that make the picture (the screenshot's own plan).
 *
 * A STREAM FLOWS WITH NO VERB OF ITS HOLDER, so nothing asks again by itself, as the next verb does for everything else a lease
 * gives. Four roads end one, each AT ONCE and none by a clock alone:
 *   · `cut(handle)`   the window engine's cancelActs calls it: a takeover, the vault's fill, every lease that is dropped (a revoke,
 *                     «除了», a team's end, a detach). The helper is told in the same turn, empties the file and
 *                     goes; one that does not is killed after END_MS, and what it left is emptied by another. The refusal the
 *                     command prints is the judge's, asked once the pictures are gone.
 *   · `overWith(id)`  its conversation ended (the window engine's sessionOver ← src/server/window-standing.js `ended`): the program that
 *                     reads a stream may outlive the conversation that started it, and its lease stands for a grace; the pictures do not.
 *   · `rejudge()`     every stream asked again, from memory: at each change of a share or of a Task Group (the engine's one
 *                     listener), when a window lets its conversation go (window-standing's `cut`), and at its tick. A share that cannot be
 *                     READ ends a stream as it refuses a verb (reach_unreadable): pictures never go on on a guess.
 *   · its own end     `--for`, the command gone (the connection it holds open), the program gone, the helper gone, the hub's end
 *                     (the helper's stdin closes, whatever ends the hub).
 * ONE a held window (one holder a window ⇒ one a lease), LIMITS.MACHINE on the machine. The audit has a line at the start and one
 * at the end, with how many pictures were taken.
 */
const path = require('path');
const crypto = require('crypto');
const S = require('../window-stream.js');

/** How often a window list that names no picture is read again, and how long, before the stream ends (a splash gives way to the
 *  program's window, a program is opened again) */
const LOOK_AGAIN_MS = 400, LOOK_TRIES = 5;
const named = (code, msg, extra = {}) => Object.assign(new Error(msg), { code }, extra);
/** What a stream that was CUT says: the judge's code, and where the judge's own words speak of a command that «did not run», the stream's. */
const CUT_WORDS = {
  window_paused: (h, no) => (no.fill ? `the user is typing into ${h} from the vault, and nothing sees the window meanwhile — you get one sentence when they are done; start the stream again then` : `the user took ${h} over — wait for the handback, then start the stream again`),
  not_attached: (h) => `this session's lease on ${h} ended`,
  not_live: () => 'the conversation it was started in ended',
  'not-found': (h) => `the program of ${h} ended — nothing is left to stream`,
};

/**
 * create({ dataDir, env, audit, publish, log, now, python, helper, limits, folder, start, sweep })
 *   env      — () => the base env (its XDG_RUNTIME_DIR names the folder in memory)
 *   audit    — (line) => void; publish — () => void: a window is streamed, or is no more (the live view's mark)
 *   folder / start / sweep — a suite's stand-ins for src/window-stream.js
 */
function create({ dataDir = '', env = () => ({}), audit = () => { }, publish = () => { }, log = console, now = Date.now, python = 'python3', helper = undefined, limits = S.LIMITS, folder = null, start = S.start, sweep = S.sweep } = {}) {
  const live = new Map();   // the window's handle → its stream: { who, judge, look, h, startedAt, over, done, … }
  const key = crypto.createHash('sha1').update(path.resolve(dataDir || '.')).digest('hex').slice(0, 12);
  const uid = typeof process.getuid === 'function' ? process.getuid() : null;
  const proc = () => ({ python, ...(helper !== undefined ? { helper } : {}) });
  const roots = () => S.foldersFor({ env: env() || {}, uid }), fsp = require('fs').promises;
  const folderNow = folder || (() => S.folderIn(roots(), key));
  let tidy = Promise.resolve();   // the folder goes with the last stream; a new one waits for that, then makes it again

  /** What an earlier hub over this data folder left in memory (killed together with its helpers): emptied and removed at the start. It makes
   *  no folder; one that holds nothing goes. */
  async function clean() {
    for (const dir of folder ? [(await folder()).dir].filter(Boolean) : roots().map((r) => S.folderOf(r, key))) {
      let names; try { names = await fsp.readdir(dir); } catch { continue; }
      const mine = new Set([...live.values()].flatMap((st) => st.files || [])), left = names.filter((n) => S.NAME_RE.test(n)).map((n) => path.join(dir, n)).filter((f) => !mine.has(f));
      if (left.length) { await sweep({ files: left, env: env(), ...proc() }); log.log?.(`[window] ${left.length} file(s) of streams an earlier start left in memory were removed`); }
      if (!live.size) await fsp.rmdir(dir).catch(() => { /* something else stands in it */ });
    }
  }

  /** The place of a new stream: asked and taken with no await between, so two asks at once never pass it together. (Whose the others are is not said:
   *  an agent is told of no window that is not shared with it.) */
  function room(handle, who) {
    if (live.has(handle)) throw named('stream_open', `a stream of ${handle} is running already — one at a time for a window: end it first (its command ends it), or read the same pictures from it`);
    const run = [...live.values()].filter((st) => !st.over); if (run.length < limits.MACHINE) return;
    const mine = run.filter((st) => st.who.sessionId === who.sessionId).map((st) => st.handle);
    throw named('stream_cap', `${run.length} streams run on this machine already, and ${limits.MACHINE} is the most — ${mine.length ? `end one of yours (${mine.join(', ')})` : 'none of them is yours: try again later'}, or take single pictures with \`vibespace-window screenshot\``);
  }

  /**
   * Start one. `judge()` → null, or the refusal by which the holder may not have it (now); `look()` → the windows' plan, or throws
   * a refusal by name. Answers once the first picture stands: `{ first, done, stop }`; `done` resolves with the end:
   * `{ code, error, pictures, seconds }` — code null = it ended as asked (its time, the command itself). `signal` = the command
   * went away while it was still being started.
   */
  async function open({ handle, who = {}, ask, judge, look, xenv, signal = null }) {
    for (let was; (was = live.get(handle)) && was.over;) await was.gone;   // one that is ending (its command was stopped a moment ago) gives its place back in a moment
    try { room(handle, who); } catch (e) { audit({ ...who, verb: 'stream', by: 'pixels', ok: false, code: e.code }); throw e; }
    const st = { handle, who, judge, look, h: null, startedAt: 0, over: null, files: null, planning: false, again: false, done: null, timer: null, gone: null, leaves: null };
    st.gone = new Promise((r) => { st.leaves = r; }); live.set(handle, st);
    const left = () => end(st, { asked: 'its command ended' });
    if (signal) signal.addEventListener('abort', left, { once: true });
    const cutNow = () => { if (st.over) throw refusalOf(st) || named('stream_ended', 'its command ended while it was started'); const no = judge(); if (no) throw no; };
    try {
      if (signal && signal.aborted) left();
      const plan = await look();
      const out = S.regionOutside(ask.region, plan);
      if (out) throw named('outside_window', out);
      await tidy;
      const d = await folderNow();
      if (!d.ok) throw named(d.code, d.why);
      cutNow();   // asked again right before the process that takes the pictures: no await between
      const base = path.join(d.dir, `s-${crypto.randomBytes(8).toString('hex')}`);
      st.files = [`${base}.pictures`, `${base}.bell`];
      st.h = start({ req: { file: st.files[0], bell: st.files[1], form: ask.form, fps: ask.fps, quality: ask.quality, region: ask.region, maxSide: ask.maxSide, slots: limits.SLOTS, slotBytes: limits.SLOT_BYTES, plan: planOf(plan) }, env: xenv, ...proc(), limits, on: () => { replan(st); } });
      st.done = st.h.gone.then((g) => ended(st, g));
      const first = await st.h.ready;
      if (first.ok && !st.over) { const no = judge(); if (no) end(st, { error: no }); }   // a revoke while the first picture was taken: nothing is handed over
      if (st.over || !first.ok) { end(st, st.over || { error: named(first.code, first.why) }); await st.done; cutNow(); }
      st.startedAt = now();
      audit({ ...who, verb: 'stream', by: 'pixels', ok: true, form: ask.format, w: first.w, h: first.h, fps: ask.fps, ...(first.encoder ? { encoder: first.encoder } : {}) });
      if (ask.forMs) { st.timer = setTimeout(() => end(st, { asked: 'its time is over' }), ask.forMs); st.timer.unref?.(); }
      publish();
      return { first: { file: st.files[0], bell: st.files[1], ...first }, done: st.done, stop: left };
    } catch (e) {
      if (!st.h) free(st);   // (one with a process gives its place back when that is gone)
      if (!st.startedAt) audit({ ...who, verb: 'stream', by: 'pixels', ok: false, code: e.code || 'stream_failed' });
      throw e;
    }
  }
  const planOf = (p) => ({ origin: { x: p.origin.x, y: p.origin.y }, w: p.w, h: p.h, members: p.members.map((m) => ({ id: m.id, x: m.x, y: m.y, w: m.w, h: m.h })) });

  function free(st) { if (live.get(st.handle) === st) live.delete(st.handle); st.leaves(); }
  /** The one way a running stream is told to end; the first word stands (a cut has none of its own: the judge's, said with it or asked for once
   *  the pictures are gone). `why` = { asked } | { error } | { cut }. */
  function end(st, why) {
    if (!st.over || (st.over.cut && why.error)) st.over = why;
    if (st.h) st.h.end();
  }
  function refusalOf(st) {
    const o = st.over || {};
    if (o.asked) return null;
    if (o.error) return o.error;
    let no = null; try { no = st.judge(); } catch (e) { no = e; }
    return no || named('stream_ended', `the stream of ${st.handle} was ended (${o.cut || 'its process ended'}) — start it again if you still may`);
  }
  /** Its process is gone: what a killed one left is emptied, the place is free, the audit says how many pictures there were. */
  async function ended(st, g) {
    clearTimeout(st.timer);
    let pictures = g.pictures;
    if (g.why === null) { const left = await sweep({ files: st.files, env: env(), ...proc() }).catch(() => ({})); pictures = Number(left && left[st.files[0]]) || 0; }
    if (!st.over) st.over = { error: st.h.failed ? named(st.h.failed.code, st.h.failed.why) : g.why === 'display' ? named('app_gone', `the program of ${st.handle} ended, its display with it — nothing is left to stream`) : named('stream_failed', `the process that took the pictures of ${st.handle} ended by itself — start the stream again`) };
    free(st);
    if (!live.size && st.files) tidy = fsp.rmdir(path.dirname(st.files[0])).then(() => { }, () => { /* something else stands in it */ });
    const no = refusalOf(st), seconds = st.startedAt ? Math.round((now() - st.startedAt) / 100) / 10 : 0;
    if (st.startedAt) { audit({ ...st.who, verb: 'stream-end', by: 'pixels', ok: true, pictures, seconds, ...(no ? { code: no.code || 'stream_ended' } : { why: st.over.asked }) }); publish(); }
    return { code: no ? no.code || 'stream_ended' : null, error: !no ? st.over.asked : Object.prototype.hasOwnProperty.call(CUT_WORDS, no.code) ? CUT_WORDS[no.code](st.handle, no) : no.message, ...(no && no.takenAt ? { takenAt: no.takenAt } : {}), pictures, seconds };
  }

  /** The windows changed: which ones make the picture is asked again (one ask at a time, the last change always answered). */
  async function replan(st) {
    if (st.planning) { st.again = true; return; }
    st.planning = true;
    try {
      for (let tries = 0; !st.over;) {
        st.again = false;
        let plan = null, no = null;
        try { plan = await st.look(); } catch (e) { no = e; }
        if (st.over) break;
        if (plan) { st.h.plan(planOf(plan)); if (!st.again) break; tries = 0; continue; }
        const held = st.judge();   // the lease, the share, the program: gone means now, and by its own name
        if (held || ++tries >= LOOK_TRIES) { end(st, { error: held || no }); break; }
        await new Promise((r) => { setTimeout(r, LOOK_AGAIN_MS).unref?.(); });
      }
    } finally { st.planning = false; }
  }

  /** The window's holder may see it no more (a takeover, a dropped lease): the pictures stop in this turn. */
  function cut(handle, why = '') { const st = live.get(String(handle || '')); if (st) end(st, { cut: String(why).slice(0, 200) }); return !!st; }
  /** A conversation is over: every stream it has ends in this turn → how many. */
  function overWith(sessionId) { let n = 0; for (const st of [...live.values()]) if (!st.over && st.who.sessionId === sessionId) { end(st, { error: named('not_live', 'the conversation ended') }); n++; } return n; }
  /** Every stream judged again from memory → how many it ended. */
  function rejudge() {
    let n = 0;
    for (const st of [...live.values()]) {
      if (st.over) continue;
      let no = null; try { no = st.judge(); } catch (e) { no = e; }
      if (no) { end(st, { error: no }); n++; }
    }
    return n;
  }
  /** The tick's question to each process: one that hangs (or whose display does) looks to its reader like a window where nothing happens. → how many it ended */
  function pulse() {
    let n = 0;
    for (const st of [...live.values()]) if (!st.over && st.startedAt && typeof st.h.there === 'function' && !st.h.there(now())) { end(st, { error: named('stream_failed', `the process that takes the pictures of ${st.handle}, or the program's display, does not answer any more — start the stream again`) }); n++; }
    return n;
  }
  const settled = (handle) => { const st = live.get(String(handle || '')); return st && st.over && st.done ? st.done.then(() => true, () => true) : Promise.resolve(true); };
  const since = (handle) => { const st = live.get(String(handle || '')); return st && !st.over ? st.startedAt : 0; };
  /** The hub ends: each helper hears it by its stdin, and empties its own file. */
  function shutdown() { for (const st of live.values()) end(st, { error: named('vibespace_gone', 'VibeSpace stops or restarts') }); }
  return { open, cut, overWith, rejudge, pulse, settled, since, clean, shutdown, size: () => live.size, handles: () => [...live.keys()] };
}
module.exports = { create, LOOK_AGAIN_MS, LOOK_TRIES };
