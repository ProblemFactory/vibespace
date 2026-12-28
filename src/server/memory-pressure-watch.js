'use strict';
/**
 * lane browser-resource-care (B-afeb): the I/O half of src/memory-pressure.js (PURE). Three duties, all report-only —
 * nothing here ever stops a process:
 *   · onSample(mem) — every sysinfo watch sample (45 s): MP.pressureStep decides the EPISODE; at its start ONE For-you
 *     item (origin `server`) names the top process groups by ΣPss with who started each, the RAM-backed /tmp's usage and
 *     its largest roots; at its end the item resolves itself.
 *   · THE SAYING HALF (row B-0bb2, 主开发 r15135), on the same sample: the COUNT of programs the system ended for memory in the
 *     hub's OWN group (memory.events `oom_kill`), and — only while memory stands at 80 % or more — ONE last look at the large
 *     programs. The count rose ⇒ the episode's one item is filed again in place, says so and STAYS (with no episode open: one item
 *     of that same kind); a program is named only as last seen then and gone now. A read or a look that did not come home is none.
 *     A conversation whose own large program is gone then is told so (notice kind `memory-program-gone`, free, at its next turn).
 *   · scanOwnChrome() — every OWN_CHROME_SCAN_MS: a Chrome with a debugging port and no `--vibespace-keeper` mark under a
 *     conversation's process tree is that conversation's OWN Chrome; the conversation is TOLD once per launch burst
 *     (session-status notice kind `browser-own-chrome`, free, at its next turn).
 * Every read is async (ps, /proc/<pid>/smaps_rollup, du, statfs) — the server loop never waits on a process table. Read in place:
 * one line of the kernel's for each large program a look remembers (/proc/<pid>/stat, twelve programs at most — B-0bb2).
 */
const fs = require('fs');
const path = require('path');
// B-323e (lane bl-keys-misc, 主开发 r1351 (3)): the 5-min scan's `ps` and its `du` ride the hub's starter — never a fork of the
// hub on its own timer (the scan runs from boot, with no condition)
const via = (cmd, args, o) => require('./child-starter').execFileVia(require('./child-starter').childStarter())(cmd, args, o);
const MP = require('../memory-pressure.js');
const SI = require('../sysinfo.js'); // lane ledger-dedup-law F5: THE command-line reader (cmdlineHead) — the shared module, never a second one here
const GR = require('../browser-gone-record.js'); // B-0bb2: THE readers of the group's kill count (its path from /proc/self/cgroup, `oom_kill`) — the browser keeper's own two
const PI = require('../proc-identity.js'); // B-0bb2: a process is its pid AND its start time

const INBOX_KEY = 'memory-pressure';
const COUNT_BOUND_MS = 5000;       // B-0bb2: a count not home by then was not read (a wedged thread pool holds the read, never the watch)
const LOOK_BOUND_MS = 30 * 1000;   // … and a look not home by then is not a look
const GOING_MS = 3000;             // a program the system ended takes a moment to go: the count is ahead of it
const JOIN_MS = 30 * 60 * 1000;    // with no episode open, a rise within this of the last one is told in the same item
const KEPT_OPEN_MAX = 5;           // that many items that stay are open: a further rise is told in the last of them (For you holds twenty open of one producer, then refuses)
const OWN_CHROME_SCAN_MS = 5 * 60 * 1000;
const OWN_CHROME_RETELL_MS = 30 * 60 * 1000;
const PSS_READS = 300;            // PSS for the largest processes by RSS; the rest count their RSS (said: "(RSS)")
const TMP_ROOT_RE = /^(vs-|cdp-prof-|agent-browser-chrome-)/;
const TMPFS_MAGIC = 0x01021994;
const PS_MAX_BUFFER = 8 * 1024 * 1024;   // r1381 (8): the starter's answer is ONE line the loop parses — 8 MB is ~10× the owner's 2 400-process table

/** a suite's planted tree (sysinfo's own seam): every /proc and /sys file here is read under it — '' is the kernel's */
const sysRoot = () => String(process.env.VIBESPACE_SYSINFO_ROOT || '');
const textOf = (f) => fs.promises.readFile(f, 'utf8').then((t) => t, () => null);
/** a promise's answer, or undefined when it did not come home within `ms` */
function within(p, ms) {
  let t = null;
  return Promise.race([p, new Promise((r) => { t = setTimeout(r, ms); t.unref?.(); })]).finally(() => clearTimeout(t));
}
const groupPathOf = (cgroupText) => { const f = cgroupText ? GR.memoryEventsPathFrom(cgroupText, '') : null; return f === null ? null : f.slice(0, -'/memory.events'.length); };
/** B-0bb2: THE COUNT'S READER — programs the system ended for memory in the hub's OWN group. Which file: the group /proc/self/cgroup
 *  names; one not there ⇒ the root's (a container's own, and v1's). The first that reads stays the one: two files are two counts.
 *  → { read(): Promise<n | null>, holds(cgroupText): is a process of that group one this count sees (null: not told) } */
function groupKills() {
  let from = null;
  const nOf = async (file) => GR.oomKillsFrom(await textOf(file));
  return {
    async read() {
      if (from) return nOf(from.file);
      const root = sysRoot(), own = groupPathOf(await textOf(root + '/proc/self/cgroup'));
      const files = [...(own === null ? [] : [{ file: `${root}/sys/fs/cgroup${own}/memory.events`, group: own }]), { file: `${root}/sys/fs/cgroup/memory.events`, group: null }, { file: `${root}/sys/fs/cgroup/memory/memory.oom_control`, group: null }];
      for (const f of files) { const n = await nOf(f.file); if (n !== null) { from = f; return n; } }
      return null;
    },
    holds(cgroupText) {
      if (!from || from.group === null) return true;
      const g = groupPathOf(cgroupText);
      return g === null ? null : g === from.group || g.startsWith(from.group + '/');
    },
  };
}

const NOT_READ_MAX = 200;   // r2262: the reason goes into a For-you item whole — bounded
/** → { rows, notRead } — B-323e follow (r2030 (3c)): a read that failed, ran past its bound or got no reply is `notRead` (its why),
 *  never an empty table: the pressure item then says the table was not read, never «nothing holds the memory» */
function psTable() {
  return new Promise((resolve) => {
    via('ps', ['axo', 'pid=,ppid=,rss=,comm=,args='], { timeout: 15000, maxBuffer: PS_MAX_BUFFER }).then(({ err, stdout: out }) => {
      if (err) return resolve({ rows: [], notRead: String((err && err.message) || err || 'not read').slice(0, NOT_READ_MAX) });   // r2262: it goes into a For-you item whole — bounded
      const rows = [];
      for (const ln of String(out).split('\n')) {
        const m = /^\s*(\d+)\s+(\d+)\s+(\d+)\s+(\S+)\s*(.*)$/.exec(ln);
        if (m) rows.push({ pid: +m[1], ppid: +m[2], rss: +m[3] * 1024, pss: +m[3] * 1024, approx: true, comm: m[4], args: m[5].slice(0, 4000) });
      }
      resolve({ rows, notRead: null });
    });
  });
}
async function withPss(rows, n = PSS_READS) {
  const top = [...rows].sort((a, b) => b.rss - a.rss).slice(0, n);
  await Promise.all(top.map(async (p) => {
    try { const t = await fs.promises.readFile(`${sysRoot()}/proc/${p.pid}/smaps_rollup`, 'utf8'); const m = /^Pss:\s+(\d+)\s+kB/m.exec(t); if (m) { p.pss = +m[1] * 1024; p.approx = false; } } catch { /* gone or unreadable: RSS stands */ }
  }));
  return rows;
}
function du(paths, timeout = 20000) {
  if (!paths.length) return Promise.resolve([]);
  return new Promise((resolve) => {
    via('du', ['-s', '-B1', '--', ...paths], { timeout, maxBuffer: 1024 * 1024 }).then(({ stdout: out }) => {
      resolve(String(out || '').split('\n').map((l) => /^(\d+)\s+(.+)$/.exec(l)).filter(Boolean).map((m) => ({ path: m[2], bytes: +m[1] })));
    });
  });
}
async function tmpfsOf(dir = '/tmp') {
  try { const s = await fs.promises.statfs(dir); if (s.type !== TMPFS_MAGIC) return null; return { mount: dir, size: s.blocks * s.bsize, used: (s.blocks - s.bfree) * s.bsize }; } catch { return null; }
}
/** The largest /tmp roots by family (`vs-ar-*` → one row): the 400 newest matching entries, summed per family. */
async function tmpRoots(dir = '/tmp') {
  let names = [];
  try { names = (await fs.promises.readdir(dir)).filter((n) => TMP_ROOT_RE.test(n)); } catch { return []; }
  const sized = await du(names.slice(-400).map((n) => path.join(dir, n)));
  const fam = new Map();
  for (const r of sized) { const f = path.join(dir, path.basename(r.path).replace(/[-_.][0-9a-zA-Z]{4,}(-[0-9a-f]{4,})*$/, '') + '*'); fam.set(f, (fam.get(f) || 0) + r.bytes); }
  return [...fam.entries()].map(([p, bytes]) => ({ path: p, bytes })).sort((a, b) => b.bytes - a.bytes).slice(0, 5);
}

function create({ activeSessions, BUFFERS_DIR, getUserTodos, getSessionStatus, sessionStatusKey, jobsWiringOf = () => null, getKeeper = () => null, getApps = () => [], log = console, now = Date.now, goingMs = GOING_MS } = {}) {
  // 主开发 2026-11-19: the watch limit is a system resource like memory — this module hands the one watch door its For-you store
  try { require('../watch-door.js').configure({ getUserTodos, log: (line) => { try { (log.warn || log.log).call(log, line); } catch { } } }); } catch { }
  let state = { on: false, episode: 0, since: null, peak: 0 };
  // B-0bb2: AN ITEM'S RECORD = { key, id, at, pct, used, limit, back, read, over, ended, waits }: `key` its identity in For you — the
  // moment it began, never a number that starts again with the hub (a new start would write over an older item) —, `read` what open()
  // read, `ended` what the count said since (MP.endedJoin): an item with one STAYS; `waits`: to be filed once For you's list is read
  let episode = null;   // the open episode's record
  let kept = null;      // the last record that says programs were ended
  let earlier = true;   // an earlier start's open item is still to be looked for
  const kills = groupKills();
  let count = null, counting = null;   // the count's last read { n, at } · its read in flight
  let seen = null, looking = null;     // the last look's rows still standing at the last count · the look in flight
  let table = null;                    // the one process table in flight: who asks meanwhile shares it
  let queue = Promise.resolve();       // the samples' second halves, one after another
  const told = new Map(); // conversation id → { pids:Set, at }
  const tableNow = () => table || (table = psTable().finally(() => { table = null; }));

  async function sessionRoots({ files = true } = {}) {
    const out = [];
    for (const [id, s] of activeSessions || []) {
      if (!s || s.host || s._dialDeviceId) continue;
      const name = s.name || s.webuiName || id;
      if (Number.isInteger(s._childPid)) out.push({ pid: s._childPid, name, id });
      if (files) try { const m = JSON.parse(await fs.promises.readFile(path.join(BUFFERS_DIR, id + '.json'), 'utf8')); if (Number.isInteger(m.pid)) out.push({ pid: m.pid, name, id }); } catch { /* no meta */ }
    }
    return out;
  }
  function jobRoots() {
    const jw = jobsWiringOf(); const jm = jw && typeof jw.getJobs === 'function' ? jw.getJobs() : null; const out = [];
    const nameOf = require('../job-model.js').labelVia(jm);   // the NAME through the engine's ONE accessor (lane job-notify-user r5)
    try { for (const j of (jm && jm.jobs ? jm.jobs.values() : [])) if (j && j.proc && Number.isInteger(j.proc.pid)) out.push({ pid: j.proc.pid, name: nameOf(j) || j.id }); } catch { /* none */ }
    return out;
  }
  function keeperMarks(procs) {
    const k = getKeeper(); const marks = {};
    for (const p of procs) {
      const m = MP.markOf(p); if (!m || marks[m]) continue;
      let label = m, holders = [];
      try { const pr = k && k.profile ? k.profile(m) : null; if (pr && pr.label) label = pr.label; } catch { /* label = mark */ }
      try { holders = (k && k.leasesOn ? k.leasesOn(m) : []).map((l) => { const s = activeSessions && activeSessions.get(l.sessionId); return (s && (s.name || s.webuiName)) || l.sessionId; }).filter(Boolean); } catch { holders = []; }
      marks[m] = { label, holders };
    }
    return marks;
  }
  /** F5: an unknown group among the largest names its largest process and its tree's root by command line (≤ 120 chars,
   *  secrets redacted — sysinfo's reader). */
  async function nameStrangers(groups) {
    for (const g of groups.slice(0, MP.TOP_GROUPS)) {
      if (g.kind !== 'unknown') continue;
      try { g.topCmd = await SI.cmdlineHead(g.topPid); } catch { g.topCmd = null; }
      try { g.rootCmd = g.rootPid !== g.topPid ? await SI.cmdlineHead(g.rootPid) : null; } catch { g.rootCmd = null; }
    }
    return groups;
  }
  async function groupsNow({ pss = true } = {}) {
    const got = await tableNow();
    let procs = got.rows;
    if (pss) procs = await withPss(procs);
    const ids = await ownerIds(procs, { files: true });
    return { procs, sessions: ids.sessions, groups: MP.attribute(procs, ids), notRead: got.notRead };
  }
  /** WHO started what — attribute()'s owner roots. `files: false` (lane fuse-canary-notice) reads no session meta file:
   *  a wedged mount's episode must not queue behind the pool it is reporting. */
  async function ownerIds(procs, { files = false } = {}) {
    return { sessions: await sessionRoots({ files }), jobs: jobRoots(), apps: (() => { try { return getApps() || []; } catch { return []; } })(), keepers: keeperMarks(procs) };
  }

  const store = () => (getUserTodos && getUserTodos()) || null;
  const heldUnread = (todos) => typeof todos.isHeldUnread === 'function' && todos.isHeldUnread();
  const stays = (i) => !!(i.facts && i.facts.memoryKept);
  /** B-0bb2: this producer's open items — null while there is no list to ask (no store, or its file not read yet) */
  function openOnes() {
    const todos = store();
    return todos && typeof todos.openItems === 'function' && !heldUnread(todos) ? todos.openItems().filter((i) => i.sessionKey === INBOX_KEY) : null;
  }
  /** B-0bb2: a record's item as it stands: its status, 'cleared' (its person cleared its words), or null (none filed) */
  function standing(ep) {
    const todos = ep.id ? store() : null, it = todos && todos.get(ep.id);
    return !it ? null : it.clearedAt ? 'cleared' : it.status;
  }
  /** B-0bb2: may it be written again: it is open, or none is filed yet. One its person ended or cleared is over, and stays so */
  const writable = (ep) => [null, 'open'].includes(standing(ep));
  /** THE ONE FILING: a record's item under its own key — filed, or filed again in place (a rise while open() still reads files at once).
   *  B-0bb2: while For you's list is not read, once at its read (one wait a record), unless it is over by then and nothing was ended */
  function file(ep) {
    const { ended, pct, used, limit, back, at } = ep, todos = store();
    if (!todos) return;
    if (heldUnread(todos)) {
      if (!ep.waits) { ep.waits = true; todos.whenRead(() => { ep.waits = false; if (!ep.over || ep.ended) file(ep); }, 'the memory notice'); }
      return;
    }
    endLoose();   // a filing comes after what is over: an earlier start's, and cleared ones (For you holds twenty open of one producer)
    try {
      const it = ended ? MP.endedItem({ ...ep.read, ended, pct, used, limit, at }) : MP.pressureItem({ ...ep.read, pct, used, limit, back });
      const r = todos.add(INBOX_KEY, { itemKey: ep.key, origin: 'server', kind: 'notice', urgency: 'high', by: 'agent', sessionName: 'Memory', text: it.text, detail: it.detail, i18n: it.i18n, facts: ended ? MP.keptFacts(ep) : null });
      ep.id = (r && (r.id || (r.item && r.item.id))) || null;
    } catch (e) { log.warn?.(`[sysinfo] memory pressure: the For-you item was not filed — ${e && e.message}`); }
  }
  /** its episode is over and nothing was ended: the item resolves itself. One that says programs were ended stays, its person's to close */
  function settle(ep) {
    const todos = store();
    if (!todos || !ep.over || ep.ended || !ep.id) return;
    try { if (standing(ep) === 'open') todos.setStatus(ep.id, 'done', 'agent'); } catch { /* the owner cleared it */ }
  }
  const filedWord = (ep) => (ep.id ? 'filed' : ep.waits ? 'waits for its list to be read' : 'NOT filed');
  async function open(ep) {
    const [{ groups, notRead }, tmpfs, roots] = await Promise.all([groupsNow(), tmpfsOf('/tmp'), tmpRoots('/tmp')]);
    await nameStrangers(groups);
    let facts = null; try { facts = SI.groupFacts(); } catch { facts = null; }   // B-6ae9 (r10202 (6)): the group's own two facts, each only when read
    ep.read = { groups, tmpfs, roots, notRead, facts };
    if (writable(ep)) file(ep);   // B-0bb2: a rise may have filed it while this was read, and its person ended or cleared it since
    settle(ep);   // B-0bb2: memory may have fallen while this was read — the item it files then is over already
    for (const g of groups) if (g.kind === 'own-chrome') await tell(g); // the item says they were told
    log.warn?.(`[sysinfo] memory pressure episode ${state.episode}: ${Math.round(ep.pct)}% — For-you item ${filedWord(ep)}, ${groups.length} process groups`); // never the item's words (record-clear census)
  }
  function close() {
    const ep = episode;
    episode = null;
    if (ep) { ep.over = true; settle(ep); }
  }
  /** B-0bb2: AN OPEN ITEM NO RECORD ANSWERS FOR is over once memory stands under 80 %, and at each filing: one whose words its person CLEARED
   *  (whichever: of an episode, of none, of a rise long past), and — once — what an earlier start left open that does not stay. One that
   *  has its words and that its person opened again by hand is left to its person */
  function endLoose() {
    const todos = store(), mine = openOnes(), first = earlier;
    if (!mine) return;   // no store, or its list not read yet: looked for at a later sample
    earlier = false;
    for (const i of mine) {
      if (!i.clearedAt && (!first || stays(i))) continue;
      try { todos.setStatus(i.id, 'done', 'agent'); } catch (e) { log.warn?.(`[sysinfo] memory pressure: an earlier item was not resolved — ${(e && (e.code || e.name)) || 'an error'}`); }
    }
  }

  /** B-0bb2: the count now → countStep's answer + `read` (false: it did not come home, or this machine keeps none) */
  async function countNow() {
    if (counting) return { rose: 0, read: false };
    const p = counting = kills.read().finally(() => { counting = null; });
    const n = await within(p, COUNT_BOUND_MS), c = MP.countStep(count, n, now());
    count = c.state;
    return { ...c, read: Number.isInteger(n) };
  }
  /** does a look's row still stand: its pid AND its start time (a zombie ended; null = /proc did not say) */
  function stands(row) {
    const st = PI.statOf(row.pid, { procRoot: sysRoot() + '/proc' });
    return st === undefined ? null : st !== null && st[1] === row.start && !/^[ZX]/.test(st[0]);
  }
  async function lookAt(limit) {
    const got = await tableNow();
    if (got.notRead) return null;
    const big = MP.bigOf(got.rows, limit), at = now(), rows = [];
    if (!big.length) return rows;
    for (const row of MP.seenRows(got.rows, await ownerIds(got.rows, { files: true }), big, at)) {
      const st = PI.statOf(row.pid, { procRoot: sysRoot() + '/proc' });
      if (!st || /^[ZX]/.test(st[0]) || kills.holds(await textOf(`${sysRoot()}/proc/${row.pid}/cgroup`)) !== true) continue;   // gone already, or of a group this count does not see (a job in its own scope)
      rows.push({ ...row, start: st[1], tellKey: tellKeyOf(row.id) });
    }
    return rows;
  }
  /** ONE LAST LOOK, one at a time; the count is read again after it, so a program ended meanwhile is judged by this look and the one before */
  async function look(here) {
    if (looking) return;
    const p = looking = lookAt(here.limit).catch(() => null).finally(() => { looking = null; });
    const rows = await within(p, LOOK_BOUND_MS);
    if (!Array.isArray(rows)) return;   // not home, or the table was not read: not a look
    const both = MP.lastSeen([...(seen || []), ...rows]), c = await countNow();
    seen = c.read ? rows : both;   // a count that did not come home says nothing of what went meanwhile: the next rise may be its own
    if (c.rose) { await rise(c, both, here); seen = rows.filter((row) => stands(row) !== false); }   // what this rise said is no part of the next
  }
  /** the newest of these items as a record, made of its own facts alone (null: they do not read) */
  function recordOf(items) {
    const i = [...items].sort((a, b) => b.createdAt - a.createdAt)[0], was = MP.keptRecord(i.facts);
    return was && { key: i.itemKey, id: i.id, ...was, back: 0, read: null, over: true };
  }
  /** WHICH RECORD A RISE IS SAID IN: the open episode's — with none open the last one that says programs were ended, half an hour long, or
   *  one of its own (null). With KEPT_OPEN_MAX such items open, the last of them takes it. A record whose item its person ended or cleared
   *  is OVER: the rise is said without it, in an item of its own or in the last of those five */
  function recordFor(at) {
    const open = (openOnes() || []).filter(stays), full = open.length >= KEPT_OPEN_MAX;
    const last = kept && writable(kept) ? kept : full ? recordOf(open) : null;
    if (episode && writable(episode) && (episode.ended || !(full && last))) return episode;
    return last && (full || at - last.ended.to < JOIN_MS) ? last : null;
  }
  /** THE COUNT ROSE. `rows` = the large programs seen before it, each once. One that still stands is looked at once more: the count runs
   *  ahead of the end, and one that ended by itself at that moment would stand there alone */
  async function rise(c, rows, here) {
    let gone = MP.goneOf(rows, stands);
    if (gone.length < rows.length) { await new Promise((r) => { const w = setTimeout(r, goingMs); w.unref?.(); }); gone = MP.goneOf(rows, stands); }
    const ep = recordFor(c.to) || { key: `ended:${c.to}`, id: null, ...here, back: 0, read: null, over: true, ended: null };
    ep.ended = MP.endedJoin(ep.ended, c, gone);
    kept = ep;
    file(ep);
    tellGone(gone, ep.ended);
    log.warn?.(`[sysinfo] the system ended ${c.rose} program(s) for memory between ${new Date(c.from).toISOString()} and ${new Date(c.to).toISOString()} (its count is ${c.state.n} now); ${gone.length} large program(s) seen before are gone — For-you item ${filedWord(ep)}`);   // numbers only: no name, no pid
  }
  /** a sample's second half: THE COUNT FIRST, so a rise is said before the episode it belongs to may end */
  async function sampled(r, mem, at) {
    const high = r.pct >= MP.OFF_PCT, here = { pct: r.pct, used: mem.used, limit: mem.limit, at };
    if (r.open) episode = { key: `episode:${at}`, id: null, ...here, back: Math.max(0, (Number(mem.raw) || 0) - (Number(mem.used) || 0)), read: null, over: false, ended: null };
    const c = await countNow();
    if (c.rose) await rise(c, seen || [], here);
    if (c.read) seen = high && seen ? seen.filter((row) => stands(row) !== false) : null;   // what went before this read is no part of the next rise
    if (r.open) open(episode).catch((e) => log.warn?.(`[sysinfo] memory pressure: ${e && e.message}`));
    if (r.close) close();
    if (!high) endLoose();   // after the settle
    if (c.read && high) await look(here);   // a machine that keeps no count is never looked at
  }
  /** One sysinfo sample → the episode step (never throws into the watch). */
  function onSample(mem) {
    const at = now(), r = MP.pressureStep(state, { used: mem && mem.used, limit: mem && mem.limit, at });
    state = r.state;
    if (r.pct !== null) queue = queue.then(() => sampled(r, mem, at)).catch((e) => log.warn?.(`[sysinfo] memory pressure: ${(e && (e.code || e.name)) || 'an error'}`));
    return r;
  }

  /** under which key a conversation's notes wait for its next message (null: it does not run now) */
  function tellKeyOf(id) {
    const s = id && activeSessions ? activeSessions.get(id) : null;
    return s ? sessionStatusKey(s, id) : null;
  }
  /** A conversation is told ONE thing of a kind, free, at its next message — no turn is started. BY ITS ID (B-0bb2): two may carry one
   *  name, and the first of that name was told of the other's program. `was` = its key as a look read it, for one that ended since (its
   *  agent's own program was the large one): told when it comes back — a `webui:` key never comes back */
  function tellSession(id, kind, text, was = null) {
    const key = tellKeyOf(id) || (was && !was.startsWith('webui:') ? was : null), st = getSessionStatus && getSessionStatus();
    if (!key) return false;
    try { if (st.pushNotice(key, { kind, text, at: Date.now() }, { replaceKind: true })) return true; throw new Error('its status file is not read yet'); }
    catch (e) { log.warn?.(`[sysinfo] ${id}: a note (${kind}) was not queued — ${e && e.message}`); return false; }
  }
  /** B-0bb2: the conversations whose own large programs went in THIS rise — each told once: of these first, then of its others in the item
   *  (one note of the kind stands, and the one before it may not be read yet) */
  function tellGone(gone, ended) {
    for (const id of new Set(gone.map((r) => r.id).filter(Boolean))) {
      const mine = gone.filter((r) => r.id === id), before = ended.gone.filter((r) => r.id === id && !mine.some((x) => x.pid === r.pid && x.start === r.start));
      tellSession(id, MP.GONE_NOTICE_KIND, MP.goneNotice({ ...ended, gone: [...mine, ...before] }), mine[0]?.tellKey);
    }
  }
  async function tell(g) {
    const id = g.id;
    if (!id || !activeSessions || !activeSessions.has(id)) return false;
    const pids = new Set(g.chromes || []);
    const prev = told.get(id);
    const fresh = [...pids].filter((p) => !prev || !prev.pids.has(p));
    if (!fresh.length || (prev && Date.now() - prev.at < OWN_CHROME_RETELL_MS)) { if (prev) for (const p of pids) prev.pids.add(p); return false; }
    const onTmp = [];
    for (const d of g.dirs || []) { if (await tmpfsOf(d)) onTmp.push(d); }
    const sized = await du(onTmp.slice(0, 5), 10000);
    const bytes = sized.length ? sized.reduce((a, b) => a + b.bytes, 0) : null;
    const text = MP.ownChromeNotice({ count: pids.size, dirs: g.dirs || [], tmpfsDirs: onTmp, bytes });
    if (!tellSession(id, MP.NOTICE_KIND, text)) return false;
    told.set(id, { pids: new Set([...(prev ? prev.pids : []), ...pids]), at: Date.now() });
    return true;
  }
  /** ONE SCAN AT A TIME (row B-e5ba): it reads each conversation's side file, and a drive that does not answer held one more of the hub's threads at every scan */
  let scanning = null;
  function scanOwnChrome() { return scanning || (scanning = scanOnce().finally(() => { scanning = null; })); }
  async function scanOnce() {
    const { groups, notRead } = await groupsNow({ pss: false });
    if (notRead) log.warn?.(`[sysinfo] the own-Chrome scan read no process table (${notRead}) — no one told this round`);
    let n = 0;
    for (const g of groups) if (g.kind === 'own-chrome' && await tell(g)) n++;
    return n;
  }
  const t = setInterval(() => { scanOwnChrome().catch(() => {}); }, OWN_CHROME_SCAN_MS);
  t.unref?.();
  return { onSample, scanOwnChrome, ownerIds, stop: () => clearInterval(t), idle: () => queue /* a suite's: every sample so far is through */, state: () => ({ ...state, itemId: episode ? episode.id : null }) };
}

module.exports = { create, INBOX_KEY, OWN_CHROME_SCAN_MS, OWN_CHROME_RETELL_MS, tmpRoots, tmpfsOf };
