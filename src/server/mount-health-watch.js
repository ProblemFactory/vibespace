'use strict';
/**
 * lane fuse-canary-notice (B-b327): the I/O half of src/mount-health.js (PURE). The threadpool canary
 * (src/server/fs-canary.js) hands every answered probe to onProbe(); MH.canaryStep decides the EPISODE.
 *   · at its start: ONE For-you item (origin `server`, lane browser-resource-care's "This machine" row) naming the
 *     mountpoint, the strikes, the processes pressing it with who started each (memory-pressure-watch's ownerIds →
 *     memory-pressure attribute(), shared — never a second attribution), and what the server paused;
 *   · while it is on: paused(kind, paths) is THE gate the server's own scans ask (usage-history scan + its walk's
 *     onBudget, the /api/sessions discovery sweep's schedule) — MH.shouldPause answers per kind; a person's read is
 *     never paused. A journal line per pause (first ask of a kind) and per resume;
 *   · at its end: the item resolves itself and the journal says "the mount <mp> answers again — N s wedged".
 *   · onHeld(entry) — lane hub-fuse-sync-guard: the sync fs witness's call that HELD the main loop ≥ 5 s on a mount path
 *     (handed over by the canary's held()) → ONE For-you item per mount while it stays open (MH.heldItem: the call — fn
 *     on path from file:line — beside the processes pressing THAT mount, read by the same child); a repeat is a line.
 * The process table is read by a CHILD (this file, --suspects): /proc reads in the server would queue behind the very
 * threadpool the canary says is wedged — spawning needs no pool thread. That child is asked of the hub's STARTER (B-323e's
 * remainder, lane nl-starts): an episode and a hold come from the canary's 10 s timer, and a start from the hub's own process
 * forks the whole hub — the starter's pipe needs no pool thread either.
 */
const fs = require('fs');
const MH = require('../mount-health.js');
// 主开发 r11467 (lane hub-loop-stalls): THE JOURNAL NAMES NO PERSON — this watch's journal lines say the canary's mount and a held
// mount by their PLACE (loop-blame placeWords) or a storage row's id, never the root a person named; the For-you items keep the root
// and the path (they are on the person's own screen)
const LB = require('./loop-blame.js');   // 主开发 r11487: loaded once, at the top (on the main thread it is loaded already)
const placeWords = (p) => LB.placeWords(p);
// 主开发 r11487: a caught failure's own words (the suspects child is started with the mount point as an argument; a filing's error)
// reach the journal with every path in them by its place — the known roots first
const failWords = (x, known = []) => LB.placeText(x && typeof x === 'object' && 'message' in x ? x.message : x, { known });
// B-ae8c (主开发 r11965): named by what it returns — the held mount's id or its place words, never a person's name
const heldPlace = (m) => (!m ? '?' : m.id ? `«${m.id}»` : (typeof m.place === 'string' ? m.place : placeWords(m.root)));

const INBOX_KEY = 'mount-health';
const SCAN_TIMEOUT_MS = 15000;
const SCAN_MAX_BUFFER = 64 * 1024 * 1024;
const FD_READS_PER_PROC = 2048;
const FD_READS_TOTAL = 200000;
const ARGV_KEEP = 12;
const KEEP_ARG_RE = /^--(vibespace-keeper=|remote-debugging|user-data-dir=|type=)/;

/** SYNC /proc walk — run ONLY in the child (`node mount-health-watch.js --suspects <mp>`). Bounded: FD_READS_PER_PROC
 *  fd links per process, FD_READS_TOTAL overall; a process we may not read keeps its pid/ppid/comm. */
function scanProc(mountpoint, { procDir = '/proc', perProc = FD_READS_PER_PROC, total = FD_READS_TOTAL } = {}) {
  const out = [];
  let budget = total;
  let pids = [];
  try { pids = fs.readdirSync(procDir).filter((n) => /^\d+$/.test(n)); } catch { return out; }
  for (const d of pids) {
    const pid = +d;
    let comm = '', ppid = 0;
    try { const st = fs.readFileSync(`${procDir}/${d}/stat`, 'utf8'); const i = st.lastIndexOf(')'); comm = st.slice(st.indexOf('(') + 1, i); ppid = +st.slice(i + 2).split(' ')[1] || 0; } catch { continue; }
    let argv = [];
    try { argv = fs.readFileSync(`${procDir}/${d}/cmdline`, 'utf8').split('\0').filter(Boolean); } catch { }
    argv = argv.filter((a, i) => i < ARGV_KEEP || KEEP_ARG_RE.test(a)).map((a) => a.slice(0, 300));
    let cwd = null;
    try { cwd = fs.readlinkSync(`${procDir}/${d}/cwd`); } catch { }
    let fdHits = 0;
    try {
      for (const fd of fs.readdirSync(`${procDir}/${d}/fd`).slice(0, perProc)) {
        if (budget-- <= 0) break;
        try { if (MH.underMount(fs.readlinkSync(`${procDir}/${d}/fd/${fd}`), mountpoint)) fdHits++; } catch { }
      }
    } catch { }
    out.push({ pid, ppid, comm, argv, cwd: cwd && MH.underMount(cwd, mountpoint) ? cwd : null, fdHits });
  }
  return out;
}

/** B-323e's remainder (lane nl-starts): the scan child through the hub's starter (src/server/child-starter.js) — the same program,
 *  argv, bound and buffer as its old execFile, the service env. A table it could not read THROWS with its reason, and its caller says
 *  it («who presses <mp>: not read — <why>»; the item says «Who has files open there could not be read.») — never an empty table in silence. */
function childScan(mountpoint) {
  return Promise.resolve().then(() => require('./child-starter').childStarter().run(process.execPath, [__filename, '--suspects', mountpoint], { timeoutMs: SCAN_TIMEOUT_MS, maxBuffer: SCAN_MAX_BUFFER, capture: true, envAdd: {} })).then((r) => {
    const why = !r ? 'no answer' : r.unknown ? 'the starter gave no answer' : r.timedOut ? `no answer in ${SCAN_TIMEOUT_MS} ms` : r.overflow ? `the table passed ${SCAN_MAX_BUFFER} bytes`
      : r.started === false ? `not started (${r.error || 'unknown'})` : r.code == null ? (r.signal ? `ended by ${r.signal}` : `ended with no exit code${r.error ? ` (${r.error})` : ''}`) : r.code !== 0 ? `exit ${r.code}` : null;   // a signal is said as one (its reader: never «exit null»)
    if (why) throw new Error(why);
    return JSON.parse(String(r.stdout || ''));   // a table that does not parse throws as well: «not read»
  });
}

function readMountinfo() { try { return fs.readFileSync('/proc/self/mountinfo', 'utf8'); } catch { return ''; } } // procfs, once at boot
function realOf(file) { try { return fs.realpathSync(file); } catch { return file; } }

function create({ file, mountpoint = null, getUserTodos = () => null, ownerIds = async () => ({}), procTable = childScan, log = console, mountinfo = readMountinfo } = {}) {
  const mp = mountpoint || MH.mountOf(mountinfo(), realOf(file)) || '/';
  let state = null;
  let itemId = null;
  let filing = null;
  const pausedNow = new Set();
  const counts = { strikes: 0, clean: 0, episodes: 0, filed: 0, resolved: 0, paused: {}, ran: {}, held: 0, heldFiled: 0, heldRepeat: 0 };
  const heldItems = new Map(); // mount root → its open hold item id

  async function open(episode) {
    let suspects = [];
    try { const procs = await procTable(mp); suspects = MH.suspectsOf(procs, mp, await ownerIds(procs)); } catch (e) { suspects = null; log.warn?.(`[mount-health] who presses ${placeWords(mp)}: not read — ${failWords(e, [mp])}`); }   // null: the item says it could not be read
    const it = MH.canaryItem({ mountpoint: mp, strikes: state.count, latencyMs: state.worstMs, suspects, pausing: MH.PAUSE_KINDS });
    if (!state.on || state.episode !== episode) return; // the episode ended while the table was read: nothing to say
    const todos = getUserTodos && getUserTodos();
    if (todos) {
      try { const r = todos.add(INBOX_KEY, { origin: 'server', kind: 'notice', urgency: 'high', by: 'agent', sessionName: 'Storage', text: it.text, detail: it.detail, i18n: it.i18n }); itemId = (r && (r.id || (r.item && r.item.id))) || null; counts.filed++; }
      catch (e) { log.warn?.(`[mount-health] ${placeWords(mp)}: the For-you item was not filed — ${failWords(e, [mp])}`); }
    }
    log.warn?.(`[mount-health] ${placeWords(mp)} wedged (episode ${episode}, ${state.count} strikes): For-you item ${itemId ? 'filed' : 'NOT filed'}, ${suspects ? `${suspects.length} process groups press it` : 'the process groups pressing it not read'}; the server's own scans pause on it`); // never the item's words (record-clear census)
  }
  function close(wedgedMs) {
    const todos = getUserTodos && getUserTodos();
    if (todos && itemId) { try { if (todos.get(itemId) && todos.get(itemId).status === 'open') { todos.setStatus(itemId, 'done', 'agent'); counts.resolved++; } } catch { /* the owner cleared it */ } }
    itemId = null;
    const skipped = [...pausedNow].map((k) => `${k} ${counts.paused[k] || 0}`).join(', ') || 'none asked';
    log.warn?.(`[mount-health] ${MH.canaryEndLine({ mountpoint: placeWords(mp), wedgedMs })} — resumed the server's own scans (skipped: ${skipped})`);
    pausedNow.clear();
  }
  /** One answered canary probe ({strike, at, ms}) → the episode step (never throws into the canary). */
  function onProbe(probe) {
    const r = MH.canaryStep(state, probe);
    state = r.state;
    if (probe && probe.strike) counts.strikes++; else counts.clean++;
    if (r.open) { counts.episodes++; filing = open(state.episode).catch((e) => log.warn?.(`[mount-health] ${failWords(e, [mp])}`)); }
    if (r.close) close(r.wedgedMs);
    return r;
  }
  /** THE gate a scan asks: true ⇒ skip this run (its own schedule tries again). `paths` = the scan's roots. */
  function paused(kind, paths = null) {
    const v = MH.shouldPause(kind, { on: !!(state && state.on), mountpoint: mp }, paths);
    if (!v) { counts.ran[kind] = (counts.ran[kind] || 0) + 1; return false; }
    counts.paused[kind] = (counts.paused[kind] || 0) + 1;
    if (!pausedNow.has(kind)) { pausedNow.add(kind); log.warn?.(`[mount-health] paused ${kind} on ${placeWords(mp)} until it answers`); }
    return true;
  }
  /** A hold on a mount path (the witness's entry: {fn, path, ms, caller, stack, mount: {root, kind}}) → ONE item per mount. */
  async function onHeld(e) {
    if (!e || !e.mount || typeof e.mount.root !== 'string') return null;
    counts.held++;
    const root = e.mount.root, todos = getUserTodos && getUserTodos();
    const prev = heldItems.get(root);
    if (prev && todos) {
      let open = false; try { const it = todos.get(prev); open = !!(it && it.status === 'open'); } catch { }
      if (open) { counts.heldRepeat++; log.warn?.(`[mount-health] ${heldPlace(e.mount)} held the main loop again (${Math.round(e.ms / 1000)} s, ${e.fn} ← ${e.caller || '?'}) — its For-you item is still open`); return prev; }
    }
    let suspects = [];
    try { const procs = await procTable(root); suspects = MH.suspectsOf(procs, root, await ownerIds(procs)); } catch (x) { suspects = null; log.warn?.(`[mount-health] who presses ${heldPlace(e.mount)}: not read — ${failWords(x, [root, e.path])}`); }   // null: the item says it could not be read
    const it = MH.heldItem({ mountpoint: root, kind: e.mount.kind, fn: e.fn, path: e.path, ms: e.ms, caller: e.caller, stack: e.stack, suspects });
    let id = null;
    if (todos) {
      try { const r = todos.add(INBOX_KEY, { origin: 'server', kind: 'notice', urgency: 'high', by: 'agent', sessionName: 'Storage', text: it.text, detail: it.detail, i18n: it.i18n }); id = (r && (r.id || (r.item && r.item.id))) || null; if (id) { heldItems.set(root, id); counts.heldFiled++; } }
      catch (x) { log.warn?.(`[mount-health] ${heldPlace(e.mount)}: the hold's For-you item was not filed — ${failWords(x, [root, e.path])}`); }
    }
    log.warn?.(`[mount-health] ${heldPlace(e.mount)} held the main loop ${Math.round(e.ms / 1000)} s (${e.fn} ← ${e.caller || '?'}): For-you item ${id ? 'filed' : 'NOT filed'}, ${suspects ? `${suspects.length} process groups press it` : 'the process groups pressing it not read'}`);
    return id;
  }
  return { onProbe, onHeld, paused, counts, mountpoint: mp, settled: () => filing || Promise.resolve(), state: () => ({ ...(state || {}), itemId }) };
}

if (require.main === module && process.argv[2] === '--suspects') process.stdout.write(JSON.stringify(scanProc(process.argv[3] || '/')));

module.exports = { create, scanProc, INBOX_KEY, SCAN_TIMEOUT_MS };
