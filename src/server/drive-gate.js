'use strict';
/**
 * THE GATE IN FRONT OF A DRIVE (row B-e5ba, 主开发 r19076 / r19080, lane hub-loop-stalls). A call beside the loop is not free: it stands in one of the hub's 32 file threads
 * until the drive answers. A network drive that stops answering keeps each call it has, and each asker of the hub may have one there (the law of one look out, r18912):
 * with enough askers all 32 stand at that drive, and with the last of them every other disk, the names of machines and the packing of the hub's own answers stop too.
 *   · AT MOST `ONE` CALLS STAND AT ONE DRIVE, at most `ALL` at all drives that are not this computer's own disk; but `KEPT` of each drive go also beyond that, up to `MOST` in all: two
 *     drives that hang starve none that is well, the one with VibeSpace's data least of all. What is over waits here, in memory, in its order, and takes no thread; when a call comes back
 *     the next one goes, one drive's after the other's. So at least four threads are always free for this computer's own disk, and twelve while one drive hangs. THE NUMBERS ARE FIXED: a hub that
 *     is started with sixteen file threads or fewer (UV_THREADPOOL_SIZE from its surroundings) has no such protection.
 *   · WHOSE CALL: by the drive its path lies on, told by the table of mounts as text (/proc/self/mountinfo, read anew every `TABLE_MS`; src/mount-path-class.js), never by
 *     asking a drive. The install, the data folder, the home and its two folders of the agent programs are followed once at the start as far as this computer's own disk goes (landedPathOf). A
 *     link deeper inside that leads to another drive counts for the drive its written path lies on, a copy between two drives for the one it reads from. What the computer runs from (`/`) and a
 *     view of its own disk (bindfs) are no drives. No drive is mounted: every call goes straight through.
 *   · AN OPEN FILE is noted at its open, by handle and by number, and each read, write, sync of it is a call of that drive; a stream uses the same functions of fs. ITS
 *     CLOSE stands first in the line, but behind what that same file still has there, is never refused and never taken out of it: nothing stays open for good.
 *   · NO KNOT: a place is held for one call. Where node makes one call of several (writing by callback, a real path), the inner ones go on the outer one's place
 *     (`onAPlace`); one that starts many at once (`rm`) has no place of its own, each of its parts asks for one.
 *   · WHAT WAITS SAYS NOTHING: no «not there», no error; it waits as it would have waited in a thread. Past `LINE_MOST` at a drive that has given no answer for `SILENT_MS` a new call is
 *     refused by a name of its own (`LINE_CODE`): not known, never «no such file». A drive that answers has no such bound: the removal of a large folder asks for all of it at once.
 *   · A CALL THAT WAITED LOOKS WHERE IT GOES: its path was asked of the drive that lay there. Was that one taken off meanwhile and no other of its name laid there, it is refused as the drive's
 *     own fault (ENOTCONN) and never begun: it would find, make or write its file in the empty folder beneath. A table that changed has the lines looked at again: a drive that was laid there anew
 *     has a line of its own, and who waited behind calls that never come back goes over to it.
 *   · A WAIT THAT ENDS IS NOT A WAIT GIVEN UP: many doors answer a person in time and let the work go on, so nothing is ever taken out of the line because its asker's
 *     bound is over. Of the waits that a clock, a page's load or a start reaches not one says that nothing was done while a write of it is out (read place by place, 2026-12-29).
 *   · THE STOP: from `closing()` on nothing in the line is begun, and what the hub asks from then on goes past it (the exit's own order stands: the store writer has a
 *     thread and synchronous calls of its own and never comes here).
 * NOT COUNTED: the calls of the hub's other threads (nearly all of theirs are synchronous, in the thread itself), a file opened by a synchronous call, `exists` (it has
 * no way to say «not known»), an open of a named pipe on a drive (it waits for its other end; the hub makes none there).
 * Gate: scripts/test-drive-gate.mjs (each function of fs under a cap of ONE), test-drive-gate-reads (who takes a refusal for «not there»), test-quiet-hub ③, test-data-drive-page.
 */
const path = require('path');
const { AsyncLocalStorage } = require('async_hooks');
const MPC = require('../mount-path-class.js');
const { landedPathOf } = require('../local-index.js');

const ONE = 14, ALL = 20, KEPT = 2, MOST = 28, LINE_MOST = 2000, SILENT_MS = 10e3, QUIET_MS = 1000, TABLE_MS = 30e3, SAY_AFTER_MS = 10e3, MEMO_MOST = 4096;
const LINE_CODE = 'EDRIVELINE';
/** drives by their kind beside those of src/mount-path-class.js (the product mounts the first one itself); for this gate alone */
const MORE_NET = /^(?:ceph|9p|virtiofs|lustre)$/;
const takenOff = () => Object.assign(new Error('not asked: the drive of that path was taken off while the call waited for it'), { code: 'ENOTCONN', status: 503, driveGone: true });
const lineFull = () => Object.assign(new Error('not asked: that drive does not answer, and too many calls to it wait already'), { code: LINE_CODE, status: 503, driveLine: true });

/** which argument names the file: both of a rename or a copy, the second of a symlink (its first is a link's text) */
const FILES = (name) => (/^(?:rename|link|copyFile|cp)$/.test(name) ? [0, 1] : name === 'symlink' ? [1] : [0]);
/** one that starts many calls at once: its parts ask for a place each, it has none */
const PARTS = new Set(['rm']);
const SKIP = new Set(['watch', 'watchFile', 'unwatchFile', 'exists', 'openAsBlob', 'glob', 'constants']);
const HANDLE_FNS = ['read', 'write', 'readv', 'writev', 'stat', 'sync', 'datasync', 'truncate', 'chmod', 'chown', 'utimes', 'readFile', 'writeFile', 'appendFile', 'close'];

/** THE TABLE: every mount, the longest place first, and what lies under the hub's own folders where a link leads them elsewhere. PURE over what is handed in
 *  → { drives: is there one that is not this computer's own disk, of(p) → { key, at, fstype } | null, on(p) → the mount a path lies on, the own disk's too, by the number the kernel gave it } */
function tableOf(text, { folders = [], lstat = null, readlink = null } = {}) {
  const raw = String(text).split('\n').flatMap((ln) => MPC.parseMountinfo(ln).map((m) => ({ ...m, id: ln.slice(0, ln.indexOf(' ')) }))), views = new Set(MPC.rootsOf({ mounts: raw }).filter((r) => r.kind === 'disk').map((r) => r.root));   // (a view of this computer's own disk)
  const mounts = raw.map((m) => ({ id: m.id, at: m.mountpoint, src: m.source, key: m.dev || m.mountpoint, fstype: m.fstype, net: (MPC.NET_FSTYPE.test(m.fstype) || MORE_NET.test(m.fstype)) && m.mountpoint !== '/' && !views.has(m.mountpoint) }));
  const byPlace = new Map(); for (const m of mounts) byPlace.set(m.at, m);   // (two on one place: the later one lies on top)
  const list = [...byPlace.values()].sort((a, b) => b.at.length - a.at.length), under = (p, at) => at === '/' || p === at || p.startsWith(at + '/');
  const mountAt = (p) => list.find((x) => under(p, x.at)) || null, driveAt = (p) => { const m = mountAt(p); return m && m.net ? m : null; };
  const led = [], its = typeof lstat === 'function' ? (p) => (driveAt(p) ? null : lstat(p)) : null;   // (nothing of a drive is asked, whatever its kind)
  for (const f of folders) {
    if (typeof f !== 'string' || f[0] !== '/') continue;
    const l = landedPathOf(f, { lstat: its, readlink, mountinfo: text });
    if (l.blocked) { const d = driveAt(l.blocked.at); if (d && driveAt(f) !== d) led.push({ from: f, drive: d }); } else if (l.path && l.path !== f) led.push({ from: f, to: l.path });
  }
  led.sort((a, b) => b.from.length - a.from.length);
  const on = (p) => { for (const l of led) if (under(p, l.from)) return l.drive || mountAt(l.to + p.slice(l.from.length)); return mountAt(p); }, of = (p) => { const m = on(p); return m && m.net ? m : null; };
  return { drives: list.some((m) => m.net), of, on };
}

function create({ fs = require('fs'), one = ONE, all = ALL, kept = KEPT, most = MOST, lineMost = LINE_MOST, silentMs = SILENT_MS, tableMs = TABLE_MS, sayAfterMs = SAY_AFTER_MS, folders = [], log = console, steady = () => performance.now(), wall = Date.now,
  readTable = () => fs.readFileSync('/proc/self/mountinfo', 'utf8') } = {}) {
  const onAPlace = new AsyncLocalStorage();   // true: asked by a call of node's that has its place already
  const NONE = { drives: false, of: () => null, on: () => null };
  let table = NONE, text = null, readAt = 0, memo = new Map(), out = 0, stopped = false, serving = false, timer = null, sayT = null, said = false;
  const drives = new Map();   // key → { key, at, fstype, in, last: when it gave its last answer, or was asked with nothing out, answered: the last answer alone, quiet, line: [{ go, no, own, lay, first, at, wall }] }, whoever was served last at the end
  const handles = new WeakMap(), fds = new Map();   // an open file → its drive's row
  const heard = new Set();
  // where the hub's own folders lead is looked up once, as it starts: a table that changes while a drive is away (any mount that comes or goes) asks no disk about them on the hub's thread
  const looked = new Map(), once = (what, p, look) => { const k = `${what} ${p}`; if (!looked.has(k)) looked.set(k, look()); return looked.get(k); };
  const lstat = (p) => once('is', p, () => { try { return { symlink: fs.lstatSync(p).isSymbolicLink() }; } catch { return null; } }), readlink = (p) => once('to', p, () => fs.readlinkSync(p));

  function refresh() {
    readAt = steady(); let now = ''; try { now = readTable(); } catch { return; }   // (no table, as on a Mac: nothing is gated)
    if (!now || now === text) return;   // (an empty one says nothing)
    text = now; memo = new Map(); try { table = tableOf(now, { folders, lstat, readlink }); } catch (e) { table = NONE; log.warn?.(`[drive-gate] the table of mounts was not understood (${(e && e.code) || 'error'}): no drive is gated until it changes`); }
    relaid(); next();
  }
  /** the table is another one: whoever waits by a path stands in the line of the drive that lies there now, or is refused where none does (as at its turn: `start`) */
  function relaid() {
    for (const d of [...drives.values()]) {
      if (!d.line.some((e) => e.lay)) continue;
      const line = d.line; d.line = [];
      for (const e of line) {
        if (!e.lay) { d.line.push(e); continue; }   // (of an open file: its calls are that drive's for good)
        if (layOf(e.lay.name, e.lay.args) !== e.lay.was) { e.no(takenOff()); continue; }
        e.lay.text = text; (driveOf(e.lay.name, e.lay.args) || d).line.push(e);
      }
    }
  }
  const rowOf = (d) => { let r = drives.get(d.key); if (!r) drives.set(d.key, r = { key: d.key, at: d.at, fstype: d.fstype, in: 0, last: 0, answered: null, quiet: false, line: [] }); return r; };
  const pathOf = (p) => (typeof p === 'string' ? p : Buffer.isBuffer(p) ? p.toString() : p instanceof URL && p.protocol === 'file:' ? decodeURIComponent(p.pathname) : null);
  /** what lies at the paths of a call: the drive's place and name for each, null for this computer's own disk and for a call by an open file */
  const layOf = (name, args) => FILES(name).map((i) => { const p = pathOf(args[i]); if (p === null || p.includes('\0')) return null; const m = table.on(path.resolve(p)); return m && m.net ? `${m.at} ${m.src}` : null; }).join('\n');
  function driveOfPath(p) {
    p = pathOf(p); if (p === null) return null;
    let d = memo.get(p); if (d !== undefined) return d;
    d = p.includes('\0') ? null : table.of(path.resolve(p)); d = d ? rowOf(d) : null;
    if (p.length <= MEMO_MOST) { if (memo.size >= MEMO_MOST) memo.delete(memo.keys().next().value); memo.set(p, d); }
    return d;
  }
  /** the drive a call goes to, or null: this computer's own disk */
  function driveOf(name, args) {
    for (const i of FILES(name)) {
      const a = args[i]; let d = null;
      if (typeof a === 'number') d = fds.get(a) || null; else if (a && typeof a === 'object' && handles.has(a)) d = handles.get(a); else if (table.drives) d = driveOfPath(a);
      if (d) return d;
    }
    return null;
  }

  // ── the places and the lines ──
  function ended(d) { const at = steady(); if (at - d.last >= QUIET_MS) d.quiet = true; d.last = d.answered = at; d.in--; out--; next(); }
  function begin(d, e) { if (!d.in) d.last = steady(); d.in++; out++; e.go(d); }
  const room = (d) => d.in < one && (out < all || (d.in < kept && out < most));
  /** it has calls out and has given no answer for so long */
  const silent = (d, ms = silentMs) => d.in > 0 && steady() - d.last >= ms;
  /** one out of the line: begun, or refused where its drive is not the one any more that it was asked of. The table is read again for it where the drive gave no answer for a moment (a mount
   *  that hangs is taken off, and only then its calls come back), and where the call stood long */
  function start(d, e, last = false) {   // `last`: the hub ends, and it begins where it stands
    const at = steady(); if (d.quiet || (at - e.at >= QUIET_MS && at - readAt >= 100)) { d.quiet = false; refresh(); }
    if (e.lay && e.lay.text !== text) {
      if (layOf(e.lay.name, e.lay.args) !== e.lay.was) { e.no(takenOff()); return; }
      e.lay.text = text; const to = driveOf(e.lay.name, e.lay.args); if (to && to !== d && !last) { to.line.unshift(e); return; }
    }
    begin(d, e);
  }
  /** the lines in turn: who was served stands at the end */
  function next() {
    if (stopped || serving) return;
    serving = true;
    try { for (let d; (d = [...drives.values()].find((x) => x.line.length && room(x)));) { drives.delete(d.key); drives.set(d.key, d); start(d, d.line.shift()); } } finally { serving = false; }
    if (said && !stuck()) { tell(); arm(); }   // (what still waits may meet the next silence)
  }
  /** `go` now or later, `no(e)` where it is refused; `own`: the open file it is of, `call`: its name and its arguments */
  function enter(d, { go, no, first, own = null, call = null }) {
    const behind = first && own !== null ? d.line.findLastIndex((x) => x.own === own) : -1;   // (a file's close goes behind what that file has in the line)
    if (stopped || (room(d) && (first ? behind < 0 : !d.line.length))) { begin(d, { go }); return; }
    if (!first && d.line.length >= lineMost && silent(d)) { no(lineFull()); return; }
    const e = { go, no, own, lay: call && own === null ? { ...call, text, was: layOf(call.name, call.args) } : null, first: !!first, at: steady(), wall: wall() };
    if (first) { let i = behind + 1; while (i < d.line.length && d.line[i].first) i++; d.line.splice(i, 0, e); } else d.line.push(e);
    arm();
  }
  const arm = () => { if (!sayT && !said) { sayT = setTimeout(sayLater, sayAfterMs); sayT.unref?.(); } };
  /** how many wait at a drive that gives no answer (one that is only busy is nobody's word) */
  const stuck = () => { let n = 0; for (const d of drives.values()) if (d.line.length && silent(d, sayAfterMs)) n += d.line.length; return n; };
  function sayLater() {
    sayT = null; const at = steady(), lines = [...drives.values()].filter((d) => d.line.length); if (!lines.length) return;
    if (!stuck()) { sayT = setTimeout(sayLater, Math.max(sayAfterMs / 4, Math.min(...lines.map((d) => sayAfterMs - (at - d.last))))); sayT.unref?.(); return; }
    said = true; tell();
  }
  /** the journal once at its begin and once at its end, and whoever shows it */
  function tell() {
    const f = facts(), n = stuck();
    if (n) log.warn?.(`[drive-gate] ${n} call${n === 1 ? ' waits' : 's wait'} in memory for a drive that does not answer (${f.drives.filter((d) => d.silent).map((d) => `${d.fstype}: ${d.standing} stand there`).join(', ')}); the other disks go on`);
    else { said = false; log.warn?.('[drive-gate] no call waits for a drive that does not answer any more'); }
    for (const fn of [...heard]) { try { fn(f); } catch (e) { log.warn?.(`[drive-gate] a listener threw (${(e && e.code) || 'an error without a code'})`); } }
  }
  function facts() {
    const list = [...drives.values()].filter((d) => d.in || d.line.length).map((d) => ({ at: d.at, fstype: d.fstype, standing: d.in, waiting: d.line.length, silent: silent(d, sayAfterMs), since: d.line.length ? Math.min(...d.line.map((e) => e.wall)) : null }));
    const since = list.map((d) => d.since).filter((x) => x !== null); return { standing: out, waiting: list.reduce((n, d) => n + d.waiting, 0), since: since.length ? Math.min(...since) : null, drives: list };
  }

  // ── fs ──
  const carry = (w, f) => { for (const k of Reflect.ownKeys(f)) if (!Object.prototype.hasOwnProperty.call(w, k)) Object.defineProperty(w, k, Object.getOwnPropertyDescriptor(f, k)); return w; };
  const noted = (name, args, v) => { if (name === 'open' && v && typeof v === 'object') { const d = driveOf('open', args); if (d) { handles.set(v, d); wrapHandles(Object.getPrototypeOf(v)); if (Object.prototype.hasOwnProperty.call(v, 'close')) v.close = promised('close', v.close, true); } } return v; };   // (node gives each open file a close of its own, beside its class)
  const promised = (name, f, ofHandle = false) => carry(function (...args) {   // `ofHandle`: a method of an open file, which names no path (its first argument may be the bytes)
    if (!table.drives || onAPlace.getStore() === true || PARTS.has(name)) return f.apply(this, args);
    const d = ofHandle ? handles.get(this) || null : driveOf(name, args); if (!d) return f.apply(this, args);
    return new Promise((res, rej) => enter(d, { first: name === 'close', own: ofHandle ? this : null, call: { name, args }, no: rej, go: (at) => {   // `at`: the drive in whose line it stood in the end
      let p; try { p = onAPlace.run(true, () => f.apply(this, args)); } catch (e) { ended(at); rej(e); return; }
      Promise.resolve(p).then((v) => { try { noted(name, args, v); } finally { ended(at); } res(v); }, (e) => { ended(at); rej(e); });
    } }));
  }, f);
  const called = (name, f) => carry(function (...args) {
    const at = args.length - 1, cb = args[at]; if (typeof cb !== 'function' || onAPlace.getStore() === true || PARTS.has(name)) return f.apply(this, args);
    const d = driveOf(name, args);
    if (!d) { if (name === 'open' && fds.size) args[at] = (...r) => { if (!r[0]) fds.delete(r[1]); cb.apply(this, r); }; return f.apply(this, args); }   // (a number that a file of a drive had, now another's)
    const here = AsyncLocalStorage.snapshot(), back = (r) => here(() => cb.apply(this, r)), fd = args[0];   // (`here`: whoever asked, with what it carries, also where another call's end lets this one go)
    let now = true, thrown = null;
    enter(d, { first: name === 'close', own: typeof fd === 'number' ? fd : null, call: { name, args }, no: (e) => process.nextTick(back, [e]), go: (its) => {
      args[at] = (...r) => { if (name === 'open' && !r[0]) fds.set(r[1], its); if (name === 'close') fds.delete(fd); ended(its); back(r); };
      try { onAPlace.run(true, () => f.apply(this, args)); } catch (e) { ended(its); if (now) thrown = { e }; else process.nextTick(back, [e]); }
    } });
    now = false; if (thrown) throw thrown.e;   // (an argument node refuses is refused where it was asked)
    return undefined;
  }, f);
  let handlesDone = null;
  function wrapHandles(proto) { if (handlesDone === proto) return; handlesDone = proto; for (const k of HANDLE_FNS) if (typeof proto[k] === 'function') proto[k] = promised(k, proto[k], true); }
  function install() {
    for (const k of Object.keys(fs.promises)) if (typeof fs.promises[k] === 'function' && !SKIP.has(k)) fs.promises[k] = promised(k, fs.promises[k]);
    for (const k of Object.keys(fs)) {
      if (typeof fs[k] !== 'function' || !/^[a-z]/.test(k) || SKIP.has(k) || k === 'promises' || /Sync$|^create/.test(k) || typeof fs[k + 'Sync'] !== 'function') continue;
      const f = fs[k], w = called(k, f); if (typeof f.native === 'function') w.native = called(k, f.native); fs[k] = w;
    }
    refresh(); timer = setInterval(refresh, tableMs); timer.unref?.(); return it;
  }
  const it = {
    install, refresh, facts, driveOf: (p) => { const d = table.drives ? driveOfPath(p) : null; return d ? { at: d.at, fstype: d.fstype } : null; },
    /** where a path lies now → { mount: the kernel's number for it (a drive taken off and laid there anew has another one), answered: when that drive last gave an answer to anybody, by the steady
     *  clock; null: not known, `own`: this computer's own disk, of which nobody counts an answer } · null: no table of mounts (macOS) */
    standsAt: (p) => { refresh(); const m = table.on(path.resolve(p)); return m ? { mount: m.id, answered: (m.net && drives.get(m.key)?.answered) || null, ...(m.net ? {} : { own: true }) } : null; },
    /** one look of the hub's own at whether a drive answers, past the line (its asker has one out at a time): it asks the drive, not the line in front of it */
    past: (ask) => onAPlace.run(true, ask),
    on(fn) { heard.add(fn); return () => heard.delete(fn); },
    /** the hub ends: what waits for a drive that answers goes to it now, all of it, as it had without the line; what waits for one that does not is not begun → how many those are */
    closing() {
      const dead = [...drives.values()].filter((d) => silent(d, QUIET_MS)); for (const d of drives.values()) if (!dead.includes(d)) for (const e of d.line.splice(0)) start(d, e, true);
      stopped = true; if (sayT) clearTimeout(sayT); if (timer) clearInterval(timer); sayT = timer = null; const n = dead.reduce((a, d) => a + d.line.length, 0);
      if (n) log.warn?.(`[drive-gate] the hub ends: ${n} call${n === 1 ? '' : 's'} waited for a drive that does not answer and ${n === 1 ? 'is' : 'are'} not begun`); return n;
    },
  };
  return it;
}

let current = null;
/** the hub's one, before the first call beside the loop (server.js) */
function install(opts) { if (!current) { current = create(opts).install(); } return current; }
module.exports = { create, install, current: () => current, tableOf, ONE, ALL, MOST, LINE_MOST, LINE_CODE };
