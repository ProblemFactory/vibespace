'use strict';
/**
 * THE DEVICE AGENT'S WATCHES NEVER END IT (主开发 2026-11-19, found by the readers of the hub's watch hotfix). An fs.watch can
 * fail AFTER it was armed (the machine's limit of file watches), and an 'error' event with no listener ends the process.
 * Every watcher the agent arms goes through armWatch / armWatches (every root of a feature at once): the listener is on it at once. A watch LOST (an error after arming, a
 * refusal at arming for any cause but a missing folder) is closed and dropped from its feature's list, and the feature falls
 * back to a SWEEP — its own kick every sweepMs (the hub has no sweep of its own for these pushes) — said ONCE per feature for
 * the agent's PROCESS (the said-set lives as long as the process). A lost root watch is armed again only at the next link
 * (a lifted limit is noticed at the next dial); on the tree road a refused subfolder is tried again when a 'rename' in its
 * parent names it (or its parent is read whole again), while the sweep keeps running. endWatches ends a feature on purpose:
 * no word, no sweep.
 * ON LINUX THE TREE IS WALKED HERE, never by node's own recursive watch: node arms one watch per subfolder inside its own
 * code, and a subfolder refused later THROWS from node's callback past every listener (node 24: internal/fs/recursive_watch
 * #scanFolder → #watch rethrows, no try on that road; the agent has no last-resort handler) or is SWALLOWED at arming
 * (node 22: kFSWatchStart keeps only ENOENT). So on Linux: one plain watch per folder, each armed in a try with its own
 * listener; a 'rename' looks at the entry it names (a new folder armed, a folder gone dropped with every watch under it, a
 * folder made again armed again — told by its inode in its parent's event, or by its OWN event while a folder stands at its
 * path, the root included). THE WALK IS CAPPED AND BREADTH-FIRST: at most WALK_CAP watches a feature (the walk reads the
 * folders in one tick and each holds one of the user's watches — the limit the incident was about), shallow folders first;
 * past it the folders are not watched, said once a process for the feature, and the sweep stands in. A drop finds the
 * watches under a folder through its own index (kids), never by walking every watch.
 * Only macOS and Windows keep the native recursive watch (every other platform's recursive watch is node's own walker).
 * Not followed: a symbolic link (node watched its target one level deep).
 * PURE over its arguments (fs, log, the timers and the platform injected; no import): the bundle carries it as is.
 */
const SWEEP_MS = 60000;
const WALK_CAP = 2048;   // folders watched by ONE feature on the tree road, every root of it (ctx.walkCap for a suite)
const why = (e) => (e && (e.code || e.message)) || 'error';
function sweep(ctx, list, onChange) {
  if (list.ended || list.sweep) return;
  list.sweep = (ctx.setInterval || setInterval)(() => { if (!list.ended) { try { onChange(); } catch { } } }, ctx.sweepMs || SWEEP_MS);
  try { list.sweep.unref && list.sweep.unref(); } catch { }
}
function lost(ctx, list, onChange, what, text, slot = what) {   // slot: what is said once a process (the cap line has its own)
  if (list.ended) return;
  const { log, said } = ctx;
  if (said && !said.has(slot)) { said.add(slot); try { log(`${what}: ${text} — it falls back to a sweep every ${Math.round((ctx.sweepMs || SWEEP_MS) / 1000)} s`); } catch { } }
  sweep(ctx, list, onChange);
}
/** THE FEATURE'S WALK (主开发 05:35Z): ONE breadth-first queue and ONE budget for every root of the feature (the list) — the
 *  roots' own watches first (armWatches), then their folders depth by depth, so an earlier root never leaves a later one
 *  unwatched. Past the cap the folders left out are counted and the line names the first of them, said once when the walk ends. */
function walkOf(ctx, list, onChange, what) {
  if (list.walk) return list.walk;
  const w = { queue: [], qi: 0, pumping: false, cap: ctx.walkCap || WALK_CAP, left: 0, first: null };
  w.pump = () => {
    if (w.pumping) return;
    w.pumping = true;
    try { while (w.qi < w.queue.length) w.queue[w.qi++](); } finally {
      w.pumping = false; w.queue.length = 0; w.qi = 0;
      if (w.left) { const n = w.left, first = w.first; w.left = 0; w.first = null; lost(ctx, list, onChange, what, `its watches reached ${w.cap} folders, the most it keeps; at least ${n} folder(s) past it are not watched — the first: ${first}`, `${what}:cap`); }
    }
  };
  list.walk = w;
  return w;
}
/** Linux: the tree walked here — one plain watch per folder (a symbolic link is not followed), each in a try with its own
 *  listener; a 'rename' looks at the entry it names; a folder that is gone drops its watch and every watch under it. */
function armTree(ctx, list, root, onChange, what, { defer = false } = {}) {
  const { fs } = ctx;
  const walk = walkOf(ctx, list, onChange, what);   // counted over the FEATURE's list (every root of it): one budget of the user's watches
  const byDir = new Map();   // folder → { w, ino } (its inode when armed: a folder made again under the same name is another)
  const kids = new Map();    // folder → the set of its watched subfolders (a drop walks the folder's own, never the whole map)
  const parentOf = (dir) => { const i = dir.lastIndexOf('/'); return i > 0 ? dir.slice(0, i) : '/'; };
  const unhook = (dir, e) => { byDir.delete(dir); const i = list.indexOf(e.w); if (i >= 0) list.splice(i, 1); try { e.w.close(); } catch { } };
  const collect = (dir, out) => {
    const ks = kids.get(dir);
    if (ks) { kids.delete(dir); for (const k of ks) collect(k, out); }
    const e = byDir.get(dir); if (e) { byDir.delete(dir); out.add(e.w); }
  };
  const drop = (dir) => {   // the folder AND every watch under it (a folder moved or deleted takes its subfolders' watches with it)
    if (!byDir.has(dir) && !kids.has(dir)) return;   // a file, or a folder never watched: nothing to walk
    const out = new Set(); collect(dir, out);
    const s = kids.get(parentOf(dir)); if (s) s.delete(dir);   // (a folder that comes and goes leaves no name behind — its parent read off its path)
    let j = 0; for (let i = 0; i < list.length; i++) if (!out.has(list[i])) list[j++] = list[i];
    list.length = j;   // the feature's list compacted ONCE for the whole subtree
    for (const w of out) { try { w.close(); } catch { } }
  };
  const dropOne = (dir, w) => { const e = byDir.get(dir); if (e && e.w === w) unhook(dir, e); };   // one watcher's own error: that watch alone
  const gone = (e) => !!e && (e.code === 'ENOENT' || e.code === 'ENOTDIR');
  // THE WALK IS BREADTH-FIRST (the feature's queue): every shallow folder is armed before any deeper one, so the cap's slots go to
  // the folders where new transcripts appear (a project's own), never to the first project's deep session folders
  const scan = (dir) => {
    if (list.ended) return;
    let ents;
    try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) {
      if (gone(e)) drop(dir);
      else lost(ctx, list, onChange, what, `the folder ${dir} could not be read (${why(e)}); its subfolders are not watched`);
      return;
    }
    for (const d of ents) if (d.isDirectory() && !d.isSymbolicLink()) add(`${dir}/${d.name}`, dir);   // add() arms in its own try
  };
  const named = (dir, name) => {   // a 'rename' names ONE entry: look at it alone (a busy folder never pays a whole readdir per file)
    if (list.ended) return;
    if (name == null) { walk.queue.push(() => scan(dir)); walk.pump(); return; }
    const p = `${dir}/${name}`;
    let st = null;
    try { st = fs.lstatSync(p); } catch (e) {
      if (!gone(e)) return;
      drop(p);
      let dirGone = false;
      try { fs.lstatSync(dir); } catch (e2) { if (gone(e2)) { drop(dir); dirGone = true; } }   // the event may be the folder's own (its name, itself gone)
      // the folder's OWN event while a folder stands at its path again: the one that stands is another (made again — the root too,
      // which no parent watches; an inode number given out again too): the dead watch goes, the folder is armed anew (a child of
      // the folder's own name removed costs one re-walk of the folder, never a watch)
      if (!dirGone && name === dir.slice(dir.lastIndexOf('/') + 1) && byDir.has(dir)) { drop(dir); add(dir, dir === top ? null : parentOf(dir)); }
      return;
    }
    if (!st.isDirectory() || st.isSymbolicLink()) { drop(p); return; }   // a watched folder replaced by a file or a link: its watches go
    const had = byDir.get(p);
    if ((had && had.ino != null && st.ino != null && had.ino !== st.ino) || (!had && kids.has(p))) drop(p);   // made again before its event was read (or after its own watch ended): the old watches are dead
    add(p, dir, st.ino);
  };
  const add = (dir, parent = null, ino0 = null, { pump = true } = {}) => {
    if (list.ended || byDir.has(dir)) return null;
    if (list.length >= walk.cap) { walk.left++; if (!walk.first) walk.first = dir; if (!walk.pumping) walk.pump(); return null; }   // past the feature's budget: counted, the first named when the walk ends (a folder made later: at once)
    let ino = ino0;
    if (ino == null) { try { ino = fs.statSync(dir).ino; } catch { } }   // BEFORE the watch: a folder replaced between the two is re-armed at its next event, never kept
    let w;
    try { w = fs.watch(dir, (ev, name) => { try { onChange(); } catch { } if (ev === 'rename') named(dir, name); }); } catch (e) {
      if (!gone(e)) lost(ctx, list, onChange, what, `the watch on ${dir} could not be armed (${why(e)})`);
      return null;
    }
    w.on('error', (e) => { dropOne(dir, w); if (!gone(e)) lost(ctx, list, onChange, what, `the watch on ${dir} ended (${why(e)})`); });
    w.folder = dir; byDir.set(dir, { w, ino }); list.push(w);
    if (parent != null) { let s = kids.get(parent); if (!s) kids.set(parent, (s = new Set())); s.add(dir); }
    walk.queue.push(() => scan(dir)); if (pump) walk.pump();
    return w;
  };
  const top = String(root).replace(/\/+$/, '') || '/';
  let rs = null;
  try { rs = fs.statSync(top); } catch (e) { if (!gone(e)) lost(ctx, list, onChange, what, `the watch on ${top} could not be armed (${why(e)})`); return null; }
  if (!rs.isDirectory()) return null;   // the feeds watch folders; a file at the root is not one
  return add(top, null, rs.ino, { pump: !defer });
}
function armWatch(ctx, list, dir, onChange, what) {
  if (list.ended) return null;   // a feature ended on purpose arms nothing more
  const platform = ctx.platform || process.platform;
  if (platform !== 'darwin' && platform !== 'win32') return armTree(ctx, list, dir, onChange, what);
  const { fs } = ctx;
  let w = null;
  try { w = fs.watch(dir, { recursive: true }, onChange); } catch (r) {
    try { w = fs.watch(dir, onChange); } catch (e) {
      if (!(e && e.code === 'ENOENT')) lost(ctx, list, onChange, what, `the watch on ${dir} could not be armed (${why(e)})`);
      return null;
    }
    // the recursive watch refused for a cause other than «not on this platform» (the limit, a permission): the plain watch
    // sees the top folder only, its subfolders are lost — said, and swept
    if (r && r.code && r.code !== 'ERR_FEATURE_UNAVAILABLE_ON_PLATFORM' && r.code !== 'ENOENT') lost(ctx, list, onChange, what, `the recursive watch on ${dir} could not be armed (${r.code}); its subfolders are not watched`);
  }
  w.on('error', (e) => {
    try { w.close(); } catch { }
    const i = list.indexOf(w); if (i >= 0) list.splice(i, 1);
    lost(ctx, list, onChange, what, `the watch on ${dir} ended (${why(e)})`);
  });
  w.folder = dir; list.push(w);
  return w;
}
/** every root of a feature at once (主开発 05:35Z): on the tree road the roots' own watches first, then ONE breadth-first walk over all
 *  of them with the feature's budget; macOS / Windows arm each root as before. → one answer per root (a watcher or null) */
function armWatches(ctx, list, dirs, onChange, what) {
  const platform = ctx.platform || process.platform;
  if (platform === 'darwin' || platform === 'win32') return dirs.map((d) => armWatch(ctx, list, d, onChange, what));
  const out = dirs.map((d) => (list.ended ? null : armTree(ctx, list, d, onChange, what, { defer: true })));
  if (!list.ended) walkOf(ctx, list, onChange, what).pump();
  return out;
}
function endWatches(ctx, list) {
  if (!list) return;
  list.ended = true;
  if (list.sweep) { try { (ctx.clearInterval || clearInterval)(list.sweep); } catch { } list.sweep = null; }
  for (const w of list.splice(0)) { try { w.close(); } catch { } }
}
/** A BELL OVER FOLDERS THAT ARE NAMED ONE BY ONE, as somebody asks about them (row B-9a0f, step three: the folder in which a Codex keeps its locks; it is not there before the first Codex ran, and an account's home may have one of its own):
 *  `on(dir)` → since when it is watched, by this machine's clock; 0: not till now. It is armed then, where it can be: whoever asked looks once more, for what changed before that rang nobody. `ring()` comes `waitMs` behind the first change, once for all of
 *  that time, and says of no folder. A watch that is lost falls back to the sweep, as every one of this file. At most `max` folders a link; one that went (its folder was set aside) is armed anew as it is named again */
function bellOver(ctx, { ring, what, waitMs = 100, max = 8, now = Date.now, later = setTimeout, drop = clearTimeout }) {
  const list = [], since = new Map(); let timer = null;
  const changed = () => { if (timer || list.ended) return; timer = later(() => { timer = null; try { ring(); } catch { } }, waitMs); if (timer && timer.unref) timer.unref(); };
  return {
    on(dir) {
      for (const d of [...since.keys()]) if (!list.some((w) => w.folder === d)) since.delete(d);
      if (since.has(dir)) return since.get(dir);
      if (!list.ended && since.size < max && armWatches(ctx, list, [dir], changed, what)[0]) since.set(dir, now());
      return 0;
    },
    end() { drop(timer); timer = null; endWatches(ctx, list); since.clear(); },
  };
}
module.exports = { armWatch, armWatches, endWatches, bellOver, SWEEP_MS, WALK_CAP };
