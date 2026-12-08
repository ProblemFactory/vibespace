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

/** ONE walk through the hub's child starter → { ok: true, bytes, byTop, ms } | { ok: false, why, ms } */
let noIonice = false;
function childWalk(root, since) {
  const t0 = Date.now();
  const argvOf = () => ['-n', '19', ...(noIonice ? [] : ['ionice', '-c', '3']), process.execPath, WALKER, root, String(since)];
  const once = () => Promise.resolve().then(() => require('./child-starter').childStarter().run('nice', argvOf(), { timeoutMs: DP.WALK_TIMEOUT_MS, maxBuffer: WALK_MAX_BUFFER, capture: true, envAdd: {} }));
  return once().then((r) => (r && r.code === 127 && !noIonice ? (noIonice = true, once()) : r)).then((r) => {   // no ionice on this machine: niced only
    const why = !r ? 'no answer' : r.unknown ? 'the starter gave no answer' : r.timedOut ? `no answer in ${DP.WALK_TIMEOUT_MS / 1000} s` : r.overflow ? `its answer passed ${WALK_MAX_BUFFER} bytes`
      : r.started === false ? `not started (${r.error || 'unknown'})` : r.code == null ? (r.signal ? `ended by ${r.signal}` : 'ended with no exit code') : r.code !== 0 ? `exit ${r.code}` : null;
    if (why) return { ok: false, why, ms: Date.now() - t0 };
    try { const w = JSON.parse(String(r.stdout || '')); return Number.isFinite(w.bytes) ? { ok: true, bytes: w.bytes, byTop: w.byTop || {}, ms: Date.now() - t0 } : { ok: false, why: 'its answer held no figure', ms: Date.now() - t0 }; }
    catch { return { ok: false, why: 'its answer did not read', ms: Date.now() - t0 }; }
  }, (e) => ({ ok: false, why: (e && e.message) || 'not started', ms: Date.now() - t0 }));
}

function create({ env = process.env, getUserTodos = () => null, log = console, walk = childWalk, startMs = containerStartMs, now = Date.now, root = '/' } = {}) {
  const limit = DP.limitOf(env);
  let timer = null, inflight = null, state = null, itemId = null, last = null, since = null, stopped = false;
  const dormant = { start() { }, stop() { }, tick: () => Promise.resolve(null), state: () => ({ limit: null, walks: 0 }) };
  if (!limit) return dormant;   // LAW 1: no limit handed — no timer, no walk, no item
  let walks = 0, notRead = null;
  const arm = (ms) => { if (stopped) return; if (timer) clearTimeout(timer); timer = setTimeout(() => { timer = null; tick(); }, ms); timer.unref?.(); };
  function file(it) {
    const todos = getUserTodos && getUserTodos();
    if (!todos) return;
    try { const r = todos.add(INBOX_KEY, { origin: 'server', kind: 'notice', urgency: 'high', by: 'agent', sessionName: 'Storage', text: it.text, detail: it.detail, i18n: it.i18n }); itemId = (r && (r.id || (r.item && r.item.id))) || null; }
    catch (e) { log.warn?.(`[disk] the For-you item was not filed — ${e && e.message}`); }
  }
  function resolve() {
    const todos = getUserTodos && getUserTodos();
    if (todos && itemId) { try { if (todos.get(itemId) && todos.get(itemId).status === 'open') todos.setStatus(itemId, 'done', 'agent'); } catch { /* the owner cleared it */ } }
    itemId = null;
  }
  function tick() {
    if (inflight || stopped) return inflight || Promise.resolve(null);
    inflight = walk(root, since).then((w) => {
      walks++;
      if (!w || !w.ok) {   // LAW 2: not read — said with the last reading and its time; the episode neither opens nor closes
        notRead = { why: (w && w.why) || 'no answer', at: now() };
        log.warn?.(`[disk] ${DP.notReadLine({ why: notRead.why, last })}`);
      } else {
        notRead = null;
        last = { used: w.bytes, limit, at: now(), byTop: w.byTop };
        const r = DP.diskStep(state, { used: w.bytes, limit, at: last.at });
        state = r.state;
        if (r.open) { file(DP.diskItem({ pct: r.pct, used: w.bytes, limit, folders: Object.entries(w.byTop || {}).map(([p, bytes]) => ({ path: p, bytes })) })); log.warn?.(`[disk] the disk outside the home passed ${DP.DISK_ON_PCT}% of its limit (episode ${state.episode}) — For-you item ${itemId ? 'filed' : 'NOT filed'}`); }
        if (r.close) resolve();
      }
      arm(DP.nextWaitMs({ used: last && last.used, limit, lastWalkMs: w && w.ms }));
      return w;
    }).finally(() => { inflight = null; });
    return inflight;
  }
  return {
    start() { if (timer || stopped) return; since = startMs(); if (since === null) { log.warn?.('[disk] the container\'s start was not read (/proc/1/stat) — the disk outside the home is not walked'); return; } arm(DP.CADENCE.firstMs); },
    stop() { stopped = true; if (timer) clearTimeout(timer); timer = null; },
    tick,
    state: () => ({ limit, walks, since, last: last ? { used: last.used, at: last.at } : null, notRead, episode: state ? { ...state } : null, itemId }),
  };
}

module.exports = { create, containerStartMs, INBOX_KEY, USER_HZ };
