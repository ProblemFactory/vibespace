'use strict';
/**
 * MEMORY PRESSURE REACHES THE OWNER (lane browser-resource-care, B-afeb; the owner 2026-10-02 after a 16:23 OOM:
 * "无头 chrome 如果是用 vibespace-browser 启动的，那 vibespace 应该负责进行维护和限制/提示吧"). Before this the sysinfo
 * watch only LOGGED "[sysinfo] memory pressure: 95 %" while 298 headless-Chrome profile dirs (37 GB) sat on the RAM-backed
 * /tmp — nobody was told and nothing named the conversation that started them.
 *
 * PURE (imports nothing): the sysinfo loop (src/sysinfo.js startWatch) drives it, the server hands the process table and
 * who-is-who; this module decides and words.
 *   · pressureStep(state, sample) — THE EPISODE: on at ≥ ON_PCT of the limit on the gauge (memInfo().used = what the kernel
 *     cannot give back, B-6ae9: no file cache counts — the gauge-must-fall lesson), off below OFF_PCT. ONE For-you item
 *     per episode (`open`), resolved by itself when the episode ends (`close`) — never one per sample.
 *   · attribute(procs, ids) — the top process GROUPS by ΣPss with WHO started each: a keeper browser (its
 *     `--vibespace-keeper=<mark>` ⇒ profile + holders), a conversation's process tree (its wrapper pid), a Background Work
 *     job (its pid), a desktop app (its pid), a Chrome with a debugging port but no keeper mark under a conversation (that
 *     conversation's OWN Chrome, outside vibespace-browser), else "a process VibeSpace did not start".
 *   · pressureItem(...) — the words (text ≤ 500, detail ≤ 8000: user-todos' bounds) + their i18n keys.
 *   · ownChromeNotice(...) — the one line a conversation is told about its own Chrome processes; goneNotice(...) — the one a
 *     conversation is told when a large program of its own is gone after the system ended programs for memory (B-0bb2).
 *   · THE SAYING HALF (row B-0bb2, 主开发 r15135): countStep / bigOf / seenRows / goneOf / endedJoin / endedItem — when the system
 *     ended programs for memory, the episode's one item says how many at least, between which two reads, and which large program was
 *     seen earlier and is gone now; keptFacts / keptRecord: that record over a restart, in the item's own facts. A COUNT AND AN ABSENCE are read, never the kernel's act: no word here says WHO was ended.
 * ORIGIN RULE (one): the item is origin `server` ("This machine") — memory is the machine's, whoever holds it.
 * THE STRANGER (lane ledger-dedup-law F5): an unknown group names its LARGEST process by pid and command-line head (the
 * watch reads it through src/sysinfo.js cmdlineHead — `topCmd`, and its tree root's `rootCmd`) and says whether VibeSpace
 * started it: a tree whose root has no parent in this pid namespace (ppid 0, not pid 1) is «an exec from outside the
 * container» (`kubectl exec` / `docker exec`) — the fleet probe that filled a 32 Gi pod was named only "node".
 */
const ON_PCT = 90;
const OFF_PCT = 80;
const TOP_GROUPS = 5;
const TEXT_MAX = 500;
const DETAIL_MAX = 8000;
const ROWS_MAX = 12;               // user-todos keeps twelve lines of an item's words: what does not fit is left out HERE, never the last sentence
const SEEN_MIN_PCT = 5;            // a look remembers a program at or over 5 % of the limit …
const SEEN_MIN_BYTES = 2 ** 30;    // … or 1 GB, whichever is less: the system ends the largest, a small one's normal end is no news
const SEEN_MAX = 12;               // … and the twelve largest at most
const GONE_SHOWN = 3;              // the item's rows: programs gone, and the groups as the episode began
const ENDED_GROUPS = 3;
const GONE_KEPT = 50;
const FACTS_ROWS_MAX = 12000;      // user-todos drops an item's facts past 24 000 characters whole, `memoryKept` with them: long names cost rows here
const KEEPER_MARK = '--vibespace-keeper=';
const NOTICE_KIND = 'browser-own-chrome';
const GONE_NOTICE_KIND = 'memory-program-gone';
const i18nKey = (s) => s;

const gb = (b) => (Math.max(0, Number(b) || 0) / 2 ** 30).toFixed(1);
const pctOf = (s) => (s && Number(s.limit) > 0 && Number.isFinite(Number(s.used)) ? (Number(s.used) / Number(s.limit)) * 100 : null);

/** → { state, open, close, pct }. `state` = { on, episode, since, peak }; a sample without a limit changes nothing. */
function pressureStep(state, sample) {
  const s = { on: !!(state && state.on), episode: (state && Number(state.episode)) || 0, since: state && Number.isFinite(state.since) ? state.since : null, peak: (state && Number(state.peak)) || 0 };
  const pct = pctOf(sample);
  if (pct === null) return { state: s, open: false, close: false, pct: null };
  const at = sample && Number.isFinite(sample.at) ? sample.at : null;
  if (!s.on && pct >= ON_PCT) return { state: { on: true, episode: s.episode + 1, since: at, peak: pct }, open: true, close: false, pct };
  if (s.on && pct < OFF_PCT) return { state: { ...s, on: false, since: null, peak: 0 }, open: false, close: true, pct };
  if (s.on) s.peak = Math.max(s.peak, pct);
  return { state: s, open: false, close: false, pct };
}

const argvOf = (p) => (Array.isArray(p && p.argv) ? p.argv.map(String) : String((p && p.args) || '').split(/\s+/).filter(Boolean));
/** a keeper's browser by its mark — looked for in the whole line first: nearly no process carries one, and a look reads the whole table (B-0bb2) */
const markOf = (p) => { if (!(p && Array.isArray(p.argv)) && !String((p && p.args) || '').includes(KEEPER_MARK)) return null; for (const a of argvOf(p)) if (a.startsWith(KEEPER_MARK)) return a.slice(KEEPER_MARK.length); return null; };
const isChromeComm = (p) => /chrom(e|ium)|headless_shell/i.test(String((p && p.comm) || '')) || /(^|\/)(google-chrome|chrome|chromium(-browser)?|headless_shell)$/.test(argvOf(p)[0] || '');
/** A Chrome BROWSER process (not a renderer / GPU child) with a debugging port and no keeper mark. */
const isOwnChromeRoot = (p) => isChromeComm(p) && !markOf(p) && argvOf(p).some((a) => a.startsWith('--remote-debugging-port') || a === '--remote-debugging-pipe') && !argvOf(p).some((a) => a.startsWith('--type='));
const userDataDirOf = (p) => { for (const a of argvOf(p)) if (a.startsWith('--user-data-dir=')) return a.slice('--user-data-dir='.length); return null; };

/**
 * → groups sorted by ΣPss (desc): { kind: keeper|own-chrome|session|job|app|unknown, key, who, name, pss, n, pids,
 * profile?, holders?, chromes?, dirs? }. `procs` = [{ pid, ppid, pss, comm, args|argv }] (pss in bytes; a process
 * whose PSS was unreadable carries its rss as `pss` with `approx: true`). `ids` = { sessions: [{pid, name, id}],
 * jobs: [{pid, name}], apps: [{pid, name}], keepers: { [mark]: { label, holders: [names] } } } — a session's `id` keys its group
 * (B-0bb2: two conversations may carry one name; without an id, its name); every pid list is
 * the ROOT of that owner's tree (a wrapper, a job's child, an app's launcher). `only(p)` (lane fuse-canary-notice) counts
 * just the processes it accepts — the others still carry the ancestry (src/mount-health.js suspectsOf).
 */
function attribute(procs, ids = {}, { only = null } = {}) {
  const byPid = new Map();
  for (const p of Array.isArray(procs) ? procs : []) if (p && Number.isInteger(p.pid)) byPid.set(p.pid, p);
  const rootOf = (list) => { const m = new Map(); for (const x of Array.isArray(list) ? list : []) if (x && Number.isInteger(x.pid)) m.set(x.pid, String(x.name || x.pid)); return m; };
  const sessions = rootOf(ids.sessions), jobs = rootOf(ids.jobs), apps = rootOf(ids.apps);
  const idOf = new Map((Array.isArray(ids.sessions) ? ids.sessions : []).filter((x) => x && Number.isInteger(x.pid) && x.id != null).map((x) => [x.pid, String(x.id)]));
  const keepers = ids.keepers && typeof ids.keepers === 'object' ? ids.keepers : {};
  const groups = new Map();
  const add = (key, base, p) => {
    let g = groups.get(key);
    if (!g) { g = { ...base, key, pss: 0, n: 0, pids: [], approx: false, topPid: p.pid, topPss: -1 }; groups.set(key, g); }
    g.pss += Math.max(0, Number(p.pss) || 0); g.n++; if (g.pids.length < 20) g.pids.push(p.pid); if (p.approx) g.approx = true;
    if ((Number(p.pss) || 0) > g.topPss) { g.topPss = Number(p.pss) || 0; g.topPid = p.pid; } // the group's largest process (F5)
    return g;
  };
  for (const p of byPid.values()) {
    if (only && !only(p)) continue; // lane fuse-canary-notice: count only the processes pressing a mount (their parents still attribute)
    let cur = p, chromeRoot = null, owner = null, root = p;
    for (let hops = 0; cur && hops < 64; hops++) {
      const mark = markOf(cur);
      if (mark) { const k = keepers[mark] || {}; owner = { kind: 'keeper', key: 'keeper:' + mark, name: String(k.label || mark), profile: String(k.label || mark), holders: (Array.isArray(k.holders) ? k.holders : []).map(String) }; break; }
      if (!chromeRoot && isOwnChromeRoot(cur)) chromeRoot = cur;
      if (sessions.has(cur.pid)) { const name = sessions.get(cur.pid), id = idOf.get(cur.pid) || null; owner = chromeRoot ? { kind: 'own-chrome', key: 'own:' + (id || name), name, id } : { kind: 'session', key: 'session:' + (id || name), name, id }; break; }
      if (jobs.has(cur.pid)) { owner = { kind: 'job', key: 'job:' + jobs.get(cur.pid), name: jobs.get(cur.pid) }; break; }
      if (apps.has(cur.pid)) { owner = { kind: 'app', key: 'app:' + apps.get(cur.pid), name: apps.get(cur.pid) }; break; }
      root = cur;
      if (!(cur.ppid > 1)) break; // an unknown tree's root is the ancestor just below init — never init itself
      cur = byPid.get(cur.ppid);
    }
    // an unknown tree: its root is the ancestor just below init; with ppid 0 (and not pid 1) it has NO parent in this pid
    // namespace — a process exec'd into the container from outside (F5)
    if (!owner) owner = { kind: 'unknown', key: 'unknown:' + root.pid, name: String(root.comm || argvOf(root)[0] || 'process').split('/').pop().slice(0, 60), rootPid: root.pid, outside: root.ppid === 0 && root.pid !== 1 };
    const g = add(owner.key, owner, p);
    if (owner.kind === 'own-chrome' && chromeRoot) {
      g.chromes = g.chromes || []; g.dirs = g.dirs || [];
      if (!g.chromes.includes(chromeRoot.pid)) { g.chromes.push(chromeRoot.pid); const d = userDataDirOf(chromeRoot); if (d && !g.dirs.includes(d)) g.dirs.push(d); }
    }
  }
  return [...groups.values()].sort((a, b) => b.pss - a.pss || String(a.key).localeCompare(String(b.key)));
}

/** WHO, in the owner's words (English; the i18n row carries the same key + params). */
function whoOf(g) {
  if (!g) return { text: '', key: '', params: {} };
  if (g.kind === 'keeper') {
    const holders = (g.holders || []).slice(0, 3).join(', ');
    return holders
      ? { text: `the agent browser "${g.profile}" (used by ${holders})`, key: i18nKey('the agent browser "{profile}" (used by {holders})'), params: { profile: g.profile, holders } }
      : { text: `the agent browser "${g.profile}"`, key: i18nKey('the agent browser "{profile}"'), params: { profile: g.profile } };
  }
  if (g.kind === 'own-chrome') return { text: `Chrome started by ${g.name} outside vibespace-browser`, key: i18nKey('Chrome started by {name} outside vibespace-browser'), params: { name: g.name } };
  if (g.kind === 'session') return { text: `the conversation ${g.name}`, key: i18nKey('the conversation {name}'), params: { name: g.name } };
  if (g.kind === 'job') return { text: `the Background Work job ${g.name}`, key: i18nKey('the Background Work job {name}'), params: { name: g.name } };
  if (g.kind === 'app') return { text: `the desktop app ${g.name}`, key: i18nKey('the desktop app {name}'), params: { name: g.name } };
  if (g.topCmd) { // F5: the largest process by pid + its own command line, and whether it came from outside the container
    const params = { pid: g.topPid, cmd: g.topCmd };
    return g.outside
      ? { text: `pid ${g.topPid} (${g.topCmd}) — not started by VibeSpace, an exec from outside the container`, key: i18nKey('pid {pid} ({cmd}) — not started by VibeSpace, an exec from outside the container'), params }
      : { text: `pid ${g.topPid} (${g.topCmd}) — not started by VibeSpace`, key: i18nKey('pid {pid} ({cmd}) — not started by VibeSpace'), params };
  }
  if (g.outside) return { text: `a process VibeSpace did not start: ${g.name} (${g.rootPid}) — an exec from outside the container`, key: i18nKey('a process VibeSpace did not start: {comm} ({pid}) — an exec from outside the container'), params: { comm: g.name, pid: g.rootPid } };
  return { text: `a process VibeSpace did not start: ${g.name} (${g.rootPid})`, key: i18nKey('a process VibeSpace did not start: {comm} ({pid})'), params: { comm: g.name, pid: g.rootPid } };
}

/** F5's extra line: a stranger whose tree's root is another process, both named by their command lines */
const strangerRow = (g) => g.kind === 'unknown' && !!g.topCmd && !!g.rootCmd && g.rootPid !== g.topPid;

/**
 * The For-you item. `tmpfs` = { mount, used, size } | null (the RAM-backed /tmp); `roots` = [{ path, bytes }] (the
 * largest /tmp/vs-* / cdp-prof-* / agent-browser-chrome-* roots). → { text, detail, i18n }.
 */
function pressureItem({ pct, used, limit, groups = [], tmpfs = null, roots = [], notRead = null, back = null, facts = null } = {}) {
  const all = (Array.isArray(groups) ? groups : []).slice(0, TOP_GROUPS), has = (c) => (c ? 1 : 0);
  // B-0bb2: the lines that are no group and no /tmp root; what is left of ROWS_MAX is those two's, so the item's last sentence is never the one cut
  const fixed = 2 + has(all.some(strangerRow)) + has(tmpfs && Number(tmpfs.size) > 0) + has(all.some((g) => g.kind === 'own-chrome')) + has(Number(back) > 0) + has(facts && Number.isFinite(facts.stallPct10)) + has(facts && Number.isFinite(facts.kills));
  const top = all.slice(0, ROWS_MAX - fixed), rootsShown = Math.min(5, ROWS_MAX - fixed - top.length);
  const P = Math.round(Number(pct) || 0);
  const first = top.length ? whoOf(top[0]) : null;
  const head = { text: `Memory is ${P}% full (${gb(used)} of ${gb(limit)} GB)` + (first ? ` — the most is held by ${first.text}` : ''), key: first ? i18nKey('Memory is {pct}% full ({used} of {limit} GB) — the most is held by {who}') : i18nKey('Memory is {pct}% full ({used} of {limit} GB)'), params: { pct: P, used: gb(used), limit: gb(limit), ...(first ? { who: first.text } : {}) } };
  const lines = [], rows = [];
  if (notRead) {   // B-323e follow (r2030 (3c)): the table was not read — said, never an empty list of groups
    lines.push(`The process table was not read (${notRead}): which processes hold the memory is not known this time.`);
    rows.push({ key: i18nKey('The process table was not read ({why}): which processes hold the memory is not known this time.'), params: { why: String(notRead) } });
  } else { lines.push('The largest process groups (PSS, each page counted once):'); rows.push({ key: i18nKey('The largest process groups (PSS, each page counted once):') }); }
  for (const g of top) {
    const w = whoOf(g);
    const size = `${gb(g.pss)} GB${g.approx ? ' (RSS)' : ''}`;
    lines.push(`- ${size} · ${w.text} · ${g.n} process${g.n === 1 ? '' : 'es'}`);
    rows.push({ key: i18nKey('- {size} · {who} · {n} processes'), params: { size, who: w.text, n: g.n } });
  }
  const st = top.find(strangerRow);
  if (st) { // F5: who started the stranger — its tree's root, by pid and command line
    lines.push('', `pid ${st.topPid} was started under pid ${st.rootPid}: ${st.rootCmd}${st.outside ? ' — which has no parent inside the container (an exec from outside)' : ''}`);
    rows.push({ key: st.outside ? i18nKey('pid {pid} was started under pid {root}: {cmd} — which has no parent inside the container (an exec from outside)') : i18nKey('pid {pid} was started under pid {root}: {cmd}'), params: { pid: st.topPid, root: st.rootPid, cmd: st.rootCmd } });
  }
  if (tmpfs && Number(tmpfs.size) > 0) {
    lines.push('', `${tmpfs.mount || '/tmp'} is in RAM: ${gb(tmpfs.used)} of ${gb(tmpfs.size)} GB used — files there count as memory.`);
    rows.push({ key: i18nKey('{mount} is in RAM: {used} of {size} GB used — files there count as memory.'), params: { mount: tmpfs.mount || '/tmp', used: gb(tmpfs.used), size: gb(tmpfs.size) } });
    for (const r of (Array.isArray(roots) ? roots : []).slice(0, rootsShown)) { lines.push(`- ${gb(r.bytes)} GB · ${r.path}`); rows.push({ key: '- {size} GB · {path}', params: { size: gb(r.bytes), path: r.path } }); }
  }
  if (top.some((g) => g.kind === 'own-chrome')) {
    lines.push('', 'A conversation that started its own Chrome was told to use vibespace-browser, which keeps profiles off RAM and reports their size.');
    rows.push({ key: i18nKey('A conversation that started its own Chrome was told to use vibespace-browser, which keeps profiles off RAM and reports their size.') });
  }
  // B-6ae9 (r10202 (5), (6)): the cache the system takes back is not counted (its size now; r10277 (3): «cache» — the total beyond the
  // figure holds kernel memory the system takes back too, not only file cache), and the group's own two facts
  // beside the one trigger — each ONLY when it was read (a fact not read is left out, never said as nought)
  if (Number(back) > 0) {
    lines.push('', `Cache the system takes back is not counted (${gb(back)} GB now).`);
    rows.push({ key: i18nKey('Cache the system takes back is not counted ({size} GB now).'), params: { size: gb(back) } });
  }
  if (facts && Number.isFinite(facts.stallPct10)) {
    lines.push(`Memory pressure now: some work waited for memory ${facts.stallPct10}% of the last 10 seconds.`);
    rows.push({ key: i18nKey('Memory pressure now: some work waited for memory {pct}% of the last 10 seconds.'), params: { pct: facts.stallPct10 } });
  }
  if (facts && Number.isFinite(facts.kills)) {
    lines.push(`Processes the kernel killed for memory since the container started: ${facts.kills}.`);
    rows.push({ key: i18nKey('Processes the kernel killed for memory since the container started: {n}.'), params: { n: facts.kills } });
  }
  lines.push('', 'VibeSpace stopped nothing. This item resolves itself when memory falls below 80%.');
  rows.push({ key: i18nKey('VibeSpace stopped nothing. This item resolves itself when memory falls below 80%.') });
  return { text: head.text.slice(0, TEXT_MAX), detail: lines.join('\n').slice(0, DETAIL_MAX), i18n: { text: { key: head.key, params: head.params }, detail: rows } };
}

// ── THE SAYING HALF (row B-0bb2, 主开发 r15135) ──
// What is READ: the count of programs the system ended for memory in VibeSpace's own group, on every sample (it only grows), and a
// last look at the large programs while memory stands at OFF_PCT or more. What is SAID follows from those two alone.

/** THE COUNT's step: `n` = the count now, or null (not read: nothing moves — never a nought) → { state, rose, from, to }. The first
 *  read, and a count lower than the last (another group's), is a base: it says nothing. */
function countStep(state, n, at) {
  if (!Number.isInteger(n) || n < 0) return { state: state || null, rose: 0, from: null, to: null };
  const next = { n, at };
  if (!state || n < state.n) return { state: next, rose: 0, from: null, to: null };
  return { state: next, rose: n - state.n, from: state.at, to: at };
}

const bySize = (a, b) => b.size - a.size || a.pid - b.pid;
/** the programs a look remembers: the largest by resident size, at or over SEEN_MIN_PCT of the limit or SEEN_MIN_BYTES */
function bigOf(procs, limit) {
  const min = Math.min(SEEN_MIN_BYTES, (Math.max(0, Number(limit) || 0) * SEEN_MIN_PCT) / 100);
  if (!(min > 0)) return [];
  return (Array.isArray(procs) ? procs : []).filter((p) => p && p.pid > 1 && Number(p.rss) >= min).sort((a, b) => b.rss - a.rss || a.pid - b.pid).slice(0, SEEN_MAX);
}

/** a process no owner's tree holds: a program a conversation left behind lands here too, so nothing is said about who started it */
const NOT_KNOWN = Object.freeze({ text: 'which conversation: not known', key: i18nKey('which conversation: not known'), params: {} });
/** ONE LOOK's rows (largest first): { pid, start, size, program, at, kind, id, owner, who } — `start` is the watch's to fill (the
 *  process's start time: a pid is never an identity); `owner` the attribution's group key, `who` its words */
function seenRows(procs, ids, big, at) {
  const want = new Map((Array.isArray(big) ? big : []).map((p) => [p.pid, p])), rows = [];
  for (const g of attribute(procs, ids, { only: (p) => want.has(p.pid) })) {
    for (const pid of g.pids) {
      const p = want.get(pid);
      rows.push({ pid, start: null, size: Number(p.rss), program: String(p.comm || argvOf(p)[0] || 'process').split('/').pop().slice(0, 60), at, kind: g.kind, id: g.id || null, owner: g.key, who: g.kind === 'unknown' ? NOT_KNOWN : whoOf(g) });
    }
  }
  return rows.sort(bySize);
}
/** the rows of two looks as one: each process once, as it was last seen */
function lastSeen(rows) {
  const last = new Map();
  for (const r of Array.isArray(rows) ? rows : []) { const k = `${r.pid}:${r.start}`, was = last.get(k); if (!was || r.at > was.at) last.set(k, r); }
  return [...last.values()].sort(bySize);
}
/** which of the rows are GONE. `stands(row)` → true | false | null (could not be told: never «gone») */
const goneOf = (rows, stands) => lastSeen(rows).filter((r) => stands(r) === false);
/** what one item says, over every rise it holds: { n, from, to, gone, goneN } */
function endedJoin(prev, step, gone) {
  const had = prev ? prev.gone : [], fresh = (gone || []).filter((r) => !had.some((x) => x.pid === r.pid && x.start === r.start));
  return { n: (prev ? prev.n : 0) + step.rose, from: prev ? prev.from : step.from, to: step.to, gone: [...had, ...fresh].sort(bySize).slice(0, GONE_KEPT), goneN: (prev ? prev.goneN : 0) + fresh.length };
}
const FIGURES = ['pct', 'used', 'limit', 'at', 'n', 'from', 'to', 'goneN'];
/** WHAT AN ITEM THAT STAYS CARRIES FOR A LATER START (its `facts`: `memoryKept` = it stays; a clear drops them with its words): the
 *  figures and the largest rows, so a further rise can be told in it beside them (its lines of process groups are not carried) … */
function keptFacts({ pct, used, limit, at, ended }) {
  const { n, from, to, goneN, gone } = ended, row = ({ pid, start, size, program, at: seenAt, kind, id, owner, who }) => ({ pid, start, size, program, at: seenAt, kind, id, owner, who: { text: who.text, key: who.key, params: who.params } });
  const rows = gone.slice(0, SEEN_MAX).map(row);
  while (rows.length && JSON.stringify(rows).length > FACTS_ROWS_MAX) rows.pop();
  return { memoryKept: true, pct, used, limit, at, n, from, to, goneN, gone: rows };
}
/** … and the record they make — null when a figure, an instant or a row does not read: nothing is made up */
function keptRecord(facts) {
  const word = (v) => typeof v === 'string' && v !== '', instant = (v) => Number.isFinite(v) && Math.abs(v) < 8e15;
  const reads = (g) => !!(g && g.who && word(g.who.key) && word(g.who.text) && word(g.program) && word(g.owner) && Number.isFinite(g.size) && instant(g.at));
  if (!facts || !facts.memoryKept || !FIGURES.every((k) => Number.isFinite(facts[k])) || ![facts.at, facts.from, facts.to].every(instant) || !Array.isArray(facts.gone) || !facts.gone.every(reads)) return null;
  const { pct, used, limit, at, n, from, to, goneN, gone } = facts;
  return { pct, used, limit, at, ended: { n, from, to, goneN, gone } };
}

const MIN_MS = 60 * 1000;
const utc = (ms) => `${new Date(ms).toISOString().slice(0, 16).replace('T', ' ')} UTC`;
/** the two reads the count rose between, in whole minutes OUTWARD (the page words a clock to the minute): never one minute said twice */
const spanOf = (e) => ({ from: Math.floor(e.from / MIN_MS) * MIN_MS, to: (Math.floor(e.to / MIN_MS) + 1) * MIN_MS });

/**
 * THE EPISODE's ONE ITEM ONCE THE COUNT ROSE (with no episode open: one item of that same kind): it stays until its person marks it
 * done. `ended` = endedJoin's; the rest = memory as the item's own sample read it, and its groups when they were read. «At least»: the
 * count is the hub's own group's, what ended in another is not in it. «Seen earlier»: an item holds several rises, a program may be seen
 * after the first. A clock is handed as an instant ({at}): the page says it in the viewer's zone. → { text, detail, i18n }.
 */
function endedItem({ ended, pct, used, limit, at, groups = null, notRead = null } = {}) {
  const { from, to } = spanOf(ended), n = ended.n, gone = ended.gone || [];
  const inst = (ms) => ({ at: ms }), keyed = (w) => ({ key: w.key, params: w.params });
  const span = { from: inst(from), to: inst(to) }, between = `between ${utc(from)} and ${utc(to)}`, count = n === 1 ? 'at least one program' : `at least ${n} programs`;
  // the headline names a program only when every one that is gone has ONE known owner — and every one is at hand (a kept record holds the largest alone)
  const one = gone.length && gone.length >= (Number(ended.goneN) || 0) && gone[0].kind !== 'unknown' && gone.every((g) => g.owner === gone[0].owner) ? gone[0] : null;
  const head = one
    ? { text: `The system ended ${count} to free memory, ${between} — seen earlier, now gone: ${one.program} (${one.who.text})`, key: n === 1 ? i18nKey('The system ended at least one program to free memory, between {from} and {to} — seen earlier, now gone: {program} ({who})') : i18nKey('The system ended at least {n} programs to free memory, between {from} and {to} — seen earlier, now gone: {program} ({who})'), params: { n, ...span, program: one.program, who: keyed(one.who) } }
    : { text: `The system ended ${count} to free memory, ${between}`, key: n === 1 ? i18nKey('The system ended at least one program to free memory, between {from} and {to}') : i18nKey('The system ended at least {n} programs to free memory, between {from} and {to}'), params: { n, ...span } };
  const lines = [], rows = [];
  const add = (text, key, params) => { lines.push(text); rows.push(params ? { key, params } : { key }); };
  if (gone.length) {
    add('Seen earlier, now gone:', i18nKey('Seen earlier, now gone:'));
    for (const g of gone.slice(0, GONE_SHOWN)) add(`- ${g.program}, ${gb(g.size)} GB · ${g.who.text} · last seen at ${utc(g.at)}`, i18nKey('- {program}, {size} GB · {who} · last seen at {time}'), { program: g.program, size: gb(g.size), who: keyed(g.who), time: inst(g.at) });
    const more = Math.max(gone.length, Number(ended.goneN) || 0) - GONE_SHOWN;
    if (more > 0) add(`- and ${more} more`, i18nKey('- and {n} more'), { n: more });
    add('VibeSpace reads how many programs the system ended, not which: a program listed here may also have ended by itself.', i18nKey('VibeSpace reads how many programs the system ended, not which: a program listed here may also have ended by itself.'));
  } else add('Which conversation: not known. VibeSpace reads how many programs the system ended, not which.', i18nKey('Which conversation: not known. VibeSpace reads how many programs the system ended, not which.'));
  lines.push('');
  const P = Math.round(Number(pct) || 0);
  add(`Memory was ${P}% full (${gb(used)} of ${gb(limit)} GB) at ${utc(at)}.`, i18nKey('Memory was {pct}% full ({used} of {limit} GB) at {time}.'), { pct: P, used: gb(used), limit: gb(limit), time: inst(at) });
  const top = (Array.isArray(groups) ? groups : []).slice(0, ENDED_GROUPS);
  if (notRead) add(`The process table was not read (${notRead}): which processes hold the memory is not known this time.`, i18nKey('The process table was not read ({why}): which processes hold the memory is not known this time.'), { why: String(notRead) });
  else if (top.length) {
    add('The largest process groups (PSS, each page counted once):', i18nKey('The largest process groups (PSS, each page counted once):'));
    for (const g of top) {
      const w = whoOf(g), size = `${gb(g.pss)} GB${g.approx ? ' (RSS)' : ''}`;
      add(`- ${size} · ${w.text} · ${g.n} process${g.n === 1 ? '' : 'es'}`, i18nKey('- {size} · {who} · {n} processes'), { size, who: keyed(w), n: g.n });
    }
  }
  lines.push('');
  add('VibeSpace stopped nothing. This item stays until you mark it done.', i18nKey('VibeSpace stopped nothing. This item stays until you mark it done.'));
  return { text: head.text.slice(0, TEXT_MAX), detail: lines.join('\n').slice(0, DETAIL_MAX), i18n: { text: { key: head.key, params: head.params }, detail: rows } };
}

/** What ONE conversation is told of it (free, at its next message; English: an agent reads it). `gone` = the ended record's rows of that
 *  conversation alone. The same two facts as the item — a count and an absence —, so what it should do hangs on an «if». A program's
 *  name is what the process calls itself: letters, digits and . _ + : - alone pass; no command line is ever shown. */
function goneNotice({ n, from, to, gone = [] } = {}) {
  const span = spanOf({ from, to }), rows = gone.slice(0, GONE_SHOWN), more = gone.length - rows.length, one = gone.length === 1;
  const said = rows.map((g) => `${String(g.program).replace(/[^\w.+:-]/g, '?')} (pid ${g.pid}, ${gb(g.size)} GB when last seen at ${utc(g.at)})`).join(', ') + (more > 0 ? ` and ${more} more` : '');
  return `Between ${utc(span.from)} and ${utc(span.to)} the system ended at least ${n === 1 ? 'one program' : `${n} programs`} on this machine to free memory. ${one ? 'This program' : 'These programs'} of your conversation ${one ? 'was seen running and is' : 'were seen running and are'} gone now: ${said}. VibeSpace reads how many programs the system ended, not which. If ${one ? 'it did not end by itself' : 'one of them did not end by itself'}, do not run the same command again unchanged: make it use less memory first.`;
}

/** session-status's renderer for GONE_NOTICE_KIND. */
function renderGoneNotice(n) {
  return '<system-reminder>\n' + String((n && n.text) || '').slice(0, 1000) + '\n</system-reminder>';
}

/** The ONE line a conversation is told (free, next turn) about Chrome it started outside vibespace-browser. */
function ownChromeNotice({ count, dirs = [], bytes = null, tmpfsDirs = null } = {}) {
  const n = Math.max(1, Math.floor(Number(count) || 1));
  const onTmp = (Array.isArray(tmpfsDirs) ? tmpfsDirs : dirs).filter(Boolean);
  const where = onTmp.length ? ` (profile dirs on tmpfs: ${onTmp.slice(0, 3).join(', ')}${onTmp.length > 3 ? ` +${onTmp.length - 3}` : ''}${Number.isFinite(bytes) ? `, ${gb(bytes)} GB` : ''})` : '';
  return `You started ${n} Chrome process${n === 1 ? '' : 'es'} outside vibespace-browser${where}. Use vibespace-browser (it keeps profiles off RAM and reports their size); if you must run your own, give it --user-data-dir under your cwd.`;
}

/** session-status's renderer for NOTICE_KIND. */
function renderOwnChromeNotice(n) {
  return '<system-reminder>\n' + String((n && n.text) || ownChromeNotice(n || {})).slice(0, 600) + '\n</system-reminder>';
}

module.exports = { pressureStep, attribute, whoOf, pressureItem, countStep, bigOf, seenRows, lastSeen, goneOf, endedJoin, keptFacts, keptRecord, endedItem, goneNotice, renderGoneNotice, ownChromeNotice, renderOwnChromeNotice, isOwnChromeRoot, markOf, ON_PCT, OFF_PCT, TOP_GROUPS, TEXT_MAX, DETAIL_MAX, ROWS_MAX, SEEN_MIN_PCT, SEEN_MIN_BYTES, SEEN_MAX, NOTICE_KIND, GONE_NOTICE_KIND };
