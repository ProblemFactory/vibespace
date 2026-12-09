'use strict';
/**
 * B-0a39 «NO SILENT EVICTION» (主开发 r10351 (B)) — the ORCH half of src/disk-pressure.js: a pod's local disk outside its home, read the
 * way its cluster counts it (the container's writable layer: what was written since the container started), told to its person in
 * ONE For-you item an episode before the cluster's limit ends the pod and every conversation in it.
 *   · DORMANT WITHOUT A LIMIT: `create` reads the limit the chart hands (VIBESPACE_DISK_LIMIT); none ⇒ no timer, no walk, no item.
 *   · THE WALK is a CHILD (src/server/disk-walk-child.js `<root> <since>`, its own process: it throws when required), started
 *     through the hub's child starter: `nice -n 19 ionice -c 3 node`
 *     (niced only on a machine without ionice), ONE in flight, bounded at WALK_TIMEOUT_MS. It lstats every entry of the root
 *     filesystem on that file system only (the home volume, /proc and every mount are other file systems: met, never entered) and sums
 *     the blocks of each entry whose change time is at or after the container's start (the image's own files, in the read-only layers,
 *     are older), in total and by top folder — the item's largest folders from the same pass. Never on the loop, never a short timer.
 *   · THE STAMP: the container's start, PID 1's start time (/proc/1/stat's starttime in the kernel's USER_HZ ticks after /proc/stat's
 *     btime), read once at the watch's start; not read ⇒ no walk (said once).
 *   · A WALK NOT READ (a bound passed, a start refused, an answer that does not parse): said in the log with the last reading and its
 *     time, never a nought; the episode neither opens nor closes on it.
 * The figure is this hub's own count, never the cluster's: it can read lower (a deleted file a process still holds open, the
 * container's log) or higher (a whole file copied up for a small change) — the words say ABOUT, never safe, never how much is left.
 */
const fs = require('fs');
const path = require('path');
const DP = require('../disk-pressure.js');

const INBOX_KEY = 'disk-pressure';
const WALK_MAX_BUFFER = 256 * 1024;
const WALKER = path.join(__dirname, 'disk-walk-child.js');   // the walk's own process (never the hub's)
const USER_HZ = 100;   // /proc/<pid>/stat's clock ticks: the kernel's USER_HZ, 100 on every Linux ABI a pod runs

/** the container's start (ms since the epoch): PID 1's start, or null (not read) — procfs, once at the watch's start */
function containerStartMs(read = (f) => fs.readFileSync(f, 'utf8')) {
  try {
    const stat = read('/proc/1/stat'), rest = stat.slice(stat.lastIndexOf(')') + 2).split(' '), ticks = Number(rest[19]);   // field 22: starttime
    const btime = Number((/^btime (\d+)$/m.exec(read('/proc/stat')) || [])[1]);
    return Number.isFinite(ticks) && btime > 0 ? btime * 1000 + Math.round((ticks / USER_HZ) * 1000) : null;
  } catch { return null; }
}

/** ONE walk through the hub's child starter → { ok: true, bytes, byTop, unread, unreadTops, ms } | { ok: false, why, ms }. `makeChildWalk(run)`
 *  takes the starter's run (a suite hands its own — r10492's legs of the child road); its niced-only fallback is its own */
const starterRun = (cmd, argv, opts) => require('./child-starter').childStarter().run(cmd, argv, opts);
function makeChildWalk(run = starterRun) {
  let noIonice = false;
  return function childWalk(root, since) {
    const t0 = Date.now();
    const argvOf = () => ['-n', '19', ...(noIonice ? [] : ['ionice', '-c', '3']), process.execPath, WALKER, root, String(since)];
    const once = () => Promise.resolve().then(() => run('nice', argvOf(), { timeoutMs: DP.WALK_TIMEOUT_MS, maxBuffer: WALK_MAX_BUFFER, capture: true, envAdd: {} }));
    return once().then((r) => (r && r.code === 127 && !noIonice ? (noIonice = true, once()) : r)).then((r) => {   // no ionice on this machine: niced only
      const why = !r ? 'no answer' : r.unknown ? 'the starter gave no answer' : r.timedOut ? `no answer in ${DP.WALK_TIMEOUT_MS / 1000} s` : r.overflow ? `its answer passed ${WALK_MAX_BUFFER} bytes`
        : r.started === false ? `not started (${r.error || 'unknown'})` : r.code == null ? (r.signal ? `ended by ${r.signal}` : 'ended with no exit code') : r.code !== 0 ? `exit ${r.code}` : null;
      if (why) return { ok: false, why, ms: Date.now() - t0 };
      try {
        const w = JSON.parse(String(r.stdout || ''));
        return Number.isFinite(w.bytes) ? { ok: true, bytes: w.bytes, byTop: w.byTop && typeof w.byTop === 'object' ? w.byTop : {}, unread: Number(w.unread) || 0, unreadTops: Array.isArray(w.unreadTops) ? w.unreadTops : [], ms: Date.now() - t0 }
          : { ok: false, why: 'its answer held no figure', ms: Date.now() - t0 };
      } catch { return { ok: false, why: 'its answer did not read', ms: Date.now() - t0 }; }
    }, (e) => ({ ok: false, why: (e && e.message) || 'not started', ms: Date.now() - t0 }));
  };
}
const childWalk = makeChildWalk();

function create({ env = process.env, getUserTodos = () => null, log = console, walk = childWalk, startMs = containerStartMs, now = Date.now, root = '/' } = {}) {
  const limit = DP.limitOf(env);
  let timer = null, inflight = null, itemId = null, last = null, since = null, stopped = false;
  const todosOf = () => { try { return (getUserTodos && getUserTodos()) || null; } catch { return null; } };
  // M1 (主开发 r10492): THE EPISODE IS THE STORE's — this watch's items are found by their OWN keys, never by their words
  function found(key) {
    const todos = todosOf();
    if (!todos || typeof todos.itemsWithKeyPrefix !== 'function') return null;
    try { return todos.itemsWithKeyPrefix(key).filter((i) => i.sessionKey === INBOX_KEY && i.itemKey === key && !i.clearedAt).sort((x, y) => (y.createdAt || 0) - (x.createdAt || 0))[0] || null; } catch { return null; }
  }
  function itemNow(id) { const todos = todosOf(); if (!todos || !id) return null; try { return todos.get(id) || null; } catch { return null; } }
  // ONE filing road: every item of this watch by its own key — a re-file IS that item, whatever its figure says (M1)
  function fileKeyed(key, it) {
    const todos = todosOf();
    if (!todos) return null;
    try { const r = todos.add(INBOX_KEY, { itemKey: key, origin: 'server', kind: 'notice', urgency: 'high', by: 'agent', sessionName: 'Storage', text: it.text, detail: it.detail, i18n: it.i18n }); return (r && (r.id || (r.item && r.item.id))) || null; }
    catch (e) { log.warn?.(`[disk] the For-you item was not filed — ${e && e.message}`); return null; }
  }
  // ONE closing road: an item's episode (or blind spell) ENDS — an open one resolved (in `words` when given); one its person ended is
  // marked ended by the watch, so a later start never takes it for a live episode
  function endItem(one, it = null) {   // `it` — the words to resolve an open one with (a leftover's)
    const cur = one && itemNow(one.id), todos = todosOf();
    if (!cur || !todos || (cur.status === 'done' && cur.resolvedBy === 'agent')) return false;
    try {
      if (cur.status === 'open' && it) todos.redrawItem((x) => x.id === cur.id, { text: it.text, detail: it.detail, i18n: it.i18n });
      todos.setStatus(cur.id, 'done', 'agent'); return true;
    } catch (e) { log.warn?.(`[disk] an item was not resolved — ${e && e.message}`); return false; }
  }
  // r10552 R1: A STORE NOT READ IS NOT AN EMPTY STORE — none yet, or held unread (B-44f3): nothing is adopted, filed or resolved
  // against it; the decision waits for a store that answers
  const storeAnswers = () => { const todos = todosOf(); try { return !!todos && !(typeof todos.isHeldUnread === 'function' && todos.isHeldUnread()); } catch { return false; } };
  if (!limit) {   // LAW 1: no limit handed — no walk, no item; M1: an item an earlier start left is resolved ONCE, in true words
    let t = null;
    const settle = () => {
      if (t) clearTimeout(t); t = null;
      if (!storeAnswers()) { if (!stopped) { t = setTimeout(settle, DP.CADENCE.firstMs); t.unref?.(); } return 0; }   // R1: it waits for a store that answers
      let n = 0; for (const key of [DP.ITEM_KEY, DP.UNREAD_KEY]) if (endItem(found(key), DP.leftoverWords())) n++;
      if (n) log.warn?.(`[disk] no limit is handed: ${n} item(s) of an earlier start resolved`); return n;
    };
    return { start() { if (!t && !stopped) { t = setTimeout(settle, DP.CADENCE.firstMs); t.unref?.(); } }, stop() { stopped = true; if (t) clearTimeout(t); t = null; }, settle, tick: () => Promise.resolve(null), state: () => ({ limit: null, walks: 0 }) };
  }
  // what this process holds between walks: the episode (unknown until its first read walk against a store that answers), the blind
  // and read runs, whether this blind spell was told, the figure the item was drawn at and whether it carries the not-read sentence
  let walks = 0, notRead = null, ep = 'unknown', run = 0, readRun = 0, told = false, drawnPct = null, drawnBlind = false;
  const arm = (ms) => { if (stopped) return; if (timer) clearTimeout(timer); timer = setTimeout(() => { timer = null; tick(); }, ms); timer.unref?.(); };
  const folders = (byTop) => Object.entries(byTop || {}).map(([path, bytes]) => ({ path, bytes }));
  const unreadOf = (r) => (r && r.unread > 0 ? { count: r.unread, tops: (r.unreadTops || []).map((x) => x[0]) } : null);
  const itemOf = (pct, extra = {}) => DP.diskItem({ pct, used: last.used, limit, folders: folders(last.byTop), at: last.at, unread: unreadOf(last), ...extra });
  // the store's words for the table: the episode's item (by this process's id, else by its key — an item of this episode its person
  // cleared reads as ended) and the blind spell's item
  function itemState() {
    const it = itemId ? itemNow(itemId) : found(DP.ITEM_KEY);
    if (!it) return { state: itemId ? 'ended' : 'none', it: null };
    if (it.status === 'open' && !it.clearedAt) return { state: drawnBlind || /The walks after it could not be read/.test(String(it.detail || '')) ? 'open-blind' : 'open', it };
    if (it.status === 'done' && it.resolvedBy === 'agent') return { state: 'none', it };
    return { state: 'ended', it };
  }
  function unreadState() {
    const u = found(DP.UNREAD_KEY);
    return !u ? { state: 'none', it: null } : u.status === 'open' ? { state: 'open', it: u } : u.status === 'done' && u.resolvedBy === 'agent' ? { state: 'none', it: u } : { state: 'ended', it: u };
  }
  // ONE WALK's answer → THE TABLE (DP.diskDecide) → the store: the watch decides nothing beside it
  function act(w) {
    const read = !!(w && w.ok), pct = read ? (w.bytes / limit) * 100 : null;
    if (read) {
      if (unreadOf(w) && (!last || last.unread !== w.unread)) log.warn?.(`[disk] ${w.unread} folder(s) outside the home could not be read — the figure leaves them out`);   // R1 (r10492)
      run = 0; readRun++; notRead = null;
      last = { used: w.bytes, limit, at: now(), byTop: w.byTop, unread: w.unread || 0, unreadTops: w.unreadTops || [] };
    } else {   // LAW 2: a walk not read — said with the last reading and its time
      readRun = 0; run++; notRead = { why: (w && w.why) || 'no answer', at: now() };
      log.warn?.(`[disk] ${DP.notReadLine({ why: notRead.why, last })}`);
    }
    const store = storeAnswers() ? 'answers' : 'held';
    const ist = store === 'answers' ? itemState() : { state: 'none', it: null }, ust = store === 'answers' ? unreadState() : { state: 'none', it: null };
    const d = DP.diskDecide({ walk: DP.walkKind(read, pct), ep, item: ist.state, store, runAt: !read && run >= DP.NOT_READ_TELL && !told, unread: ust.state,
      readEnough: read && readRun >= DP.READ_RUN_RESOLVE, moved: drawnPct === null || (read && Math.abs(pct - drawnPct) >= DP.REDRAW_STEP_PCT) });
    if (store !== 'answers') return d;
    const was = ep; ep = d.ep;
    if (ist.it && ep === 'on' && !itemId) itemId = ist.it.id;   // the item found at the start is this episode's (adopted, or left as its person left it)
    if (d.episode === 'file' || d.episode === 'redraw') { const id = fileKeyed(DP.ITEM_KEY, itemOf(pct)); if (id) { itemId = id; drawnPct = pct; drawnBlind = false; } }
    else if (d.episode === 'redraw-blind') { if (fileKeyed(DP.ITEM_KEY, itemOf((last.used / limit) * 100, { notRead }))) drawnBlind = true; }
    else if (d.episode === 'resolve') { if (endItem(ist.it)) { itemId = null; drawnPct = null; drawnBlind = false; } }   // a refused close is tried again at the next read walk
    else if (d.episode === 'end-quiet') { endItem(ist.it); itemId = null; drawnPct = null; drawnBlind = false; }
    if (d.episode === 'file') log.warn?.(`[disk] the disk outside the home passed ${DP.DISK_ON_PCT}% of its limit — For-you item ${itemId ? 'filed' : 'NOT filed'}`);
    if (was === 'unknown' && ep !== 'unknown' && ist.it) log.warn?.(`[disk] the episode's item of an earlier start: ${d.episode === 'resolve' || d.episode === 'end-quiet' ? 'ended (the figure is under the off line)' : d.episode === 'redraw' ? 'adopted' : 'left as its person left it'}`);
    if (d.unread === 'file') { if (fileKeyed(DP.UNREAD_KEY, DP.unreadItem({ why: notRead.why, walks: run, last }))) told = true; }
    else if (d.unread === 'resolve' || d.unread === 'end-quiet') endItem(ust.it);
    if (read && readRun >= DP.READ_RUN_RESOLVE) told = false;   // the blind spell is over: a later one is told again
    return d;
  }
  function tick() {
    if (inflight || stopped) return inflight || Promise.resolve(null);
    inflight = walk(root, since).then((w) => {
      walks++;
      const read = !!(w && w.ok);
      act(w);
      arm(DP.nextWaitMs({ used: last && last.used, limit, lastWalkMs: w && w.ms, read }));
      return w;
    }).finally(() => { inflight = null; });
    return inflight;
  }
  return {
    start() { if (timer || stopped) return; since = startMs(); if (since === null) { log.warn?.('[disk] the container\'s start was not read (/proc/1/stat) — the disk outside the home is not walked'); return; } arm(DP.CADENCE.firstMs); },
    stop() { stopped = true; if (timer) clearTimeout(timer); timer = null; },
    tick,
    state: () => ({ limit, walks, since, last: last ? { used: last.used, at: last.at, unread: last.unread } : null, notRead, run, readRun, told, ep, itemId, drawnPct, drawnBlind }),
  };
}

module.exports = { create, containerStartMs, makeChildWalk, INBOX_KEY, USER_HZ };
