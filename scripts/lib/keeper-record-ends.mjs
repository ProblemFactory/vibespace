// B-1279 (主开发 r8061 / r8213 / r8222, lane bl-tests-a): THE RUN's OWN RECORDS, FACTS THE RUN HOLDS. A process a suite's hub or keeper
// started may leave every tree the run holds (a driver daemon whose CLI exited, a browser whose daemon was ended, a crash handler, a
// display server whose hub was ended, a session's terminal under dtach): the shared narrowed end (scratch.mjs endRootedProcesses)
// cannot show it as the run's and leaves it, said. The suite's OWN hub recorded most of them; this helper reads those records, holds
// each named process by its pid AND its start, holds the children of what it holds while their parents live, and ends what it holds
// by identity — and nothing else. Its conditions (r8061, with r8213's follow and r8222's readers):
//  (1) a file of its own, calling the shared identity end (ends-by-identity.mjs endId); scratch.mjs and hub-boot.mjs are untouched.
//  (2) it is handed the suite's own root(s): each must be THIS run's own scratch folder (<tmp>/vs-<name>-<pid>, src/fixture-guard.js),
//      looked at itself — EVERY folder from <tmp> down to the root is lstat'd: a link is refused by name, as is any other root —
//      and every data folder it reads, every store file and every meta folder and file, must lie under one of them by path segments
//      through no link, else it is refused by name and said (r8285 (b)).
//  (3) identity at every signal, the hard one too: SIGTERM, a bounded synchronous grace INSIDE the shared end's road budget
//      (graceOnRoad), then SIGKILL — each only while the process is still the one held (endId: one act, one read of a verdict). A
//      record with no start is never held. EVERY refusal is said through the same «left» line (r8285 (c)): a store not read, or
//      read with no map of its kind; a record, a browser or a part with no start; a meta whose start is of an older form or unread;
//      a folder that cannot be listed for another reason than «not there»; a parent older than the run.
//  (4) a tie in the record itself: the browser keeper's record by its socket folder under the root; the desktop keeper's by its own
//      app folder under the root; the VNC keeper's by its display and port being the run's own; a conversation's meta by being the
//      run's own file and, when it names one, this machine's boot. A record of ANOTHER MACHINE (its hostId) is not judged, said.
//  (5) each record's shape is its writer's: KEEPER_RECORD, DESKTOP_RECORD, VNC_RECORD and META_RECORD name what is read, and
//      test-pid-identity pins each to its own writer both ways (a field the writer drops or renames is red).
//  (6) a suite holds what it can while the parents live — the hub's own children, a browser's own children (its crash handler is
//      one) the moment the run first holds it — and ends what it holds BEFORE the shared end; what neither shows is left and named.
//  (7) the suite's own verdict line: «the run named N; standing after its end: M» (verdict) — M above nought is the suite's red.
//  (8) the driver is ASKED only `session info --json` (askDriverDaemon): the driver's one launch-free call — a session with no daemon
//      answers active:false and none is started; a driver that does not answer leaves its daemon, said.
//  (9) THE SESSION's KEEPER is a kind of its own (r8285 (d)): the dtach master of a conversation, named by ONE fact — the parent
//      read from the WRAPPER's own stat, while that wrapper stands with the start its meta recorded (never a walk of the table, never
//      a command line); a parent older than this run is left and said (a reparented wrapper's subreaper, init).
//  (10) THE RAW DOORS (r8285 (e)): a held set's add(id) and addTree(id) take ONLY an identity of the run's own — a record this
//      helper read, or a child's own handle (a ChildProcess) read while node reports it running — never a number found elsewhere.
//      addTree reads a parent's children only while that parent is still the identity handed, and holds a listed number only where ONE
//      reading of it gives that parent and its start, the parent's own start read again after it (主开发 r16278).
//  (11) THE PROCESS TABLE is a seam (r8285 (a)): REAL_PROC (this machine's /proc) by default; a suite's fast legs hand a stand-in
//      table ({ idOf, kin, state, ppid, children, runStart, bootId, self }) and judge every law above in-process.
//  (12) THE FENCE's FAMILIES (主开发 r8537), one line here for every suite: withoutSession (the seven session names a program is
//      never handed), boundedStop (an awaited product stop with the suite's own 30 s, said when it runs out), ownProcesses (THE ONE
//      READ-ONLY READER of a leg's measure: command lines and stat only, the run's own paths or lineage, no start in its rows, paced),
//      armSignalEnd (the signals run the same end under the road's deadline and print the verdict) and verdictJudged (a run that
//      named nothing while a real driver ran is red, not said).
//  (13) THE ROAD NAMED AT START (主开发 r8789): nameRoad — a suite names, before the driver's first start, the product's own closing
//      road for every browser it starts (a daemon whose socket lies in the product's short shared folder is ended by that road alone:
//      never signalled or removed by its path); a daemon left with its socket outside the run's roots stands while the road never ran.
//  (14) NOTHING BORN BEFORE THE RUN IS JUDGED, whatever folder names it (round wf_192948de-8d7, line 3's should): a record of the browser,
//      desktop or VNC keeper naming a process whose start precedes this run's (a root of the same name and pid an earlier run left) is
//      left and said, never held — as the driver's answer and the session keeper already were.
//  (15) THE RUN's OWN TABLE (主开发 r8939 (4)): heldTable — a keeper's daemonTable and a leg's census rows, never the machine's
//      listing: a row for each process the held set holds that is still that identity, and the named environment entries of a
//      held driver's own process only (through ownEnvOf). The product's daemon listing opens every driver's environment on the box.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { endId, idOf, graceOnRoad, signalRoad } from './ends-by-identity.mjs';
import { stampScratchRun, SOCKET_BASE_PREFIX } from '../scratch-run.mjs';   // 主开发 r9818: the run's socket folder is the run's own (its record), its prefix the gate's

const require = createRequire(import.meta.url);
const { FIXTURE_CWD_PREFIX, TMP_ROOTS } = require('../../src/fixture-guard.js');

/** the browser keeper's names (src/server/browser-keeper.js): its store, its map, a record's daemon, its tie, its machine, its browser */
export const KEEPER_RECORD = Object.freeze({ file: 'browser-profiles.json', key: 'browsers', pid: 'pid', start: 'starttime', socket: 'socketDir', host: 'hostId', browser: 'browser', ns: 'ns' });   // 主开发 r11195: + the record's namespace (src/server/browser-keeper.js's record keeps it; its daemon's session is the namespace)
/** the desktop keeper's names (src/desktop-serve.js, src/desktop-apps.js newRecord): its store, its map, a record's parts and their
 *  starts, its machine ('local' = the machine holding the record), its per-app folder */
export const DESKTOP_RECORD = Object.freeze({ file: 'desktop-apps.json', key: 'apps', pids: 'pids', starts: 'starts', host: 'hostId', local: 'local', logDir: 'desktop-apps' });
/** the VNC keeper's names (src/vnc.js): its state file and the display it took, its port, its Xvnc's pid and start */
export const VNC_RECORD = Object.freeze({ file: 'vnc.json', display: 'display', port: 'port', pid: 'pid', start: 'start' });
/** a conversation's meta (data/bin/pty-wrapper.js, data/bin/chat-wrapper.js): its folder, the wrapper's pid and start token, its
 *  child's, the boot it was written on (a start token is 'l' + /proc stat field 22) */
export const META_RECORD = Object.freeze({ dir: 'session-meta', pid: 'pid', start: 'pidStart', child: 'childPid', childStart: 'childStart', boot: 'pidBoot' });

const sayDefault = (m) => { try { process.stderr.write(m + '\n'); } catch { } };
const notOwn = (msg) => Object.assign(new Error(msg), { code: 'not-own-root' });

/** is `root` THIS run's own scratch folder, or inside it? `<tmp>/vs-<name>-<pid>` (a leftover-aside suffix allowed) — by its name */
export function ownScratchRoot(root, { pid = process.pid, tmp = TMP_ROOTS[0] } = {}) {
  const rel = path.relative(path.resolve(String(tmp)), path.resolve(String(root || '')));
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) return false;
  const first = rel.split(path.sep)[0];
  return first.startsWith(FIXTURE_CWD_PREFIX) && new RegExp(`-${Number(pid)}(?:-[A-Za-z0-9]{6})?$`).test(first);
}

/** does `p` lie under `root` by its path segments, through no symbolic link on the way down? (a part not there is no tie) */
export function tiedUnder(p, root, { lstat = fs.lstatSync } = {}) {
  if (typeof p !== 'string' || !p) return false;
  const r = path.resolve(String(root)), rel = path.relative(r, path.resolve(p));
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) return false;
  let cur = r;
  for (const seg of rel.split(path.sep)) {
    cur = path.join(cur, seg);
    let st = null; try { st = lstat(cur); } catch { return false; }
    if (st.isSymbolicLink()) return false;
  }
  return true;
}

/** the run's own roots, each LOOKED AT: its name this run's own scratch folder, and no folder from <tmp> down to it a link.
 *  THROWS by name (code not-own-root) otherwise */
export function runRoots(roots, { pid = process.pid, tmp = TMP_ROOTS[0], lstat = fs.lstatSync, runBase } = {}) {
  const all = [].concat(roots || []).map((x) => path.resolve(String(x || '')));
  if (!all.length) throw notOwn('keeper-record-ends: no root handed');
  // a list this function ANSWERED may be handed back (holdSocketDaemons hands it to askDriverDaemon, which reads it again): the run's own
  // socket folder in it is judged by its own look below, never as a scratch folder (gate fdfadf1d3: it was refused as one)
  const rb = runBase === undefined ? runSocketBaseDir : runBase, rbR = rb ? path.resolve(String(rb)) : null;
  const rs = all.filter((r) => r !== rbR);
  for (const r of rs) {
    if (!ownScratchRoot(r, { pid, tmp })) throw notOwn(`keeper-record-ends: refusing root ${JSON.stringify(r)} — not this run's own scratch folder (${tmp}/${FIXTURE_CWD_PREFIX}<name>-${pid})`);
    let p = path.resolve(String(tmp));
    for (const seg of path.relative(p, r).split(path.sep)) {   // EVERY segment from <tmp> down to the root (r8285 (b))
      p = path.join(p, seg);
      let st = null; try { st = lstat(p); } catch { st = null; }
      if (st && st.isSymbolicLink()) throw notOwn(`keeper-record-ends: refusing root ${JSON.stringify(r)} — ${p} is a link (through no link, all the way up)`);
    }
  }
  // 主开发 r9983 (b): THE RUN's OWN SOCKET FOLDER is one more root of the end — this process made it (an exclusive make), so a daemon whose
  // record puts its socket there is held and ended by identity, never left (the class r9806 found); a link there is never followed
  if (rbR) { let st = null; try { st = lstat(rbR); } catch { st = null; } if (st && st.isDirectory() && !st.isSymbolicLink()) rs.push(rbR); }
  return rs;
}

const statFields = (pid) => { try { const t = fs.readFileSync(`/proc/${Number(pid)}/stat`, 'latin1'); return t.slice(t.lastIndexOf(')') + 2).split(' '); } catch { return null; } };
/** THE PROCESS TABLE (law 11): this machine's own /proc — each read of ONE process's own entries, never a walk of the table */
export const REAL_PROC = Object.freeze({
  idOf: (pid) => idOf(pid),
  state: (pid) => { const f = statFields(pid); return f ? f[0] : null; },
  ppid: (pid) => { const f = statFields(pid); return f ? Number(f[1]) || 0 : 0; },
  /** its parent and its start, from ONE reading of its own stat → { ppid, id } | null */
  kin: (pid) => { const f = statFields(pid); return f && f[19] ? { ppid: Number(f[1]) || 0, id: { pid: Number(pid), starttime: f[19] } } : null; },
  children: (pid) => childrenOf(pid),
  runStart: () => RUN_START,
  bootId: () => BOOT_ID,
  self: () => process.pid,
});
const sameIn = (P, id) => { const now = id && P.idOf(id.pid); if (!now || String(now.starttime) !== String(id.starttime)) return false; const st = P.state(id.pid); return !!st && st !== 'Z'; };
/** still THAT process: the same start, and not a zombie (a child of this process nothing reaps inside an exit hook) */
export function sameProcess(id, P = REAL_PROC) { return sameIn(P, id); }
/** a process's OWN children, from every thread's children file of that one process — no walk of the table, no command line */
export function childrenOf(pid) {
  const out = new Set(); let ts = [];
  try { ts = fs.readdirSync(`/proc/${Number(pid)}/task`); } catch { return []; }
  for (const t of ts) { try { for (const c of fs.readFileSync(`/proc/${Number(pid)}/task/${t}/children`, 'utf8').trim().split(/\s+/).filter(Boolean)) out.add(Number(c)); } catch { } }
  return [...out];
}
const RUN_START = (() => { const me = idOf(process.pid); return me ? Number(me.starttime) : null; })();
const bornIn = (P, id) => { const rs = P.runStart(); return !!id && rs != null && Number(id.starttime) >= Number(rs); };
// 主开发 r9806 / r9809 (B-1279): THE MACHINE's SHARED SHORT SOCKET FOLDER — `${SHARED_SOCKET_BASE}/vs-ab-<uid>`, where the product puts a
// driver socket whose own root would pass the driver's 103 bytes and where the attach road keeps every config's sockets (src/browser-
// profiles.js socketDirDecision, src/browser-attach.js attachSocketDir; SOCKET_DIR_BASE is the literal /tmp — test-pid-identity pins the
// spelling). The machine's own hub keeps its live browsers there. A hub or a keeper a suite starts never falls back to it: each start is
// handed a short place of the run's own. The end's verdict READS it — the folder's names, and only the run's own entries looked at;
// nothing removed, nothing signalled — and counts as a CROSS every entry named by a profile id THE RUN made (the records the end read,
// the daemons it left): never by time alone, since the owner may start a browser of theirs while a row runs.
export const SHARED_SOCKET_BASE = '/tmp';
export const sharedSocketDir = (uid = (typeof process.getuid === 'function' ? process.getuid() : null)) => `${SHARED_SOCKET_BASE}/vs-ab-${Number.isInteger(uid) && uid >= 0 ? uid : 'u'}`;
/** the run's own entries in the shared folder: its children and its `namespaces/` children (the driver road's), each THE RUN's when its
 *  name is a profile id the run made, that id's namespace (`vs-<id>`), or that id and a VibeSpace's own (`<id>-<hub>`, the attach road's folder since row B-3f56) → { dir, read, own: [name], ids } */
export function sharedSocketEntries({ dir = sharedSocketDir(), own = new Set(), lstat = fs.lstatSync, readdir = fs.readdirSync } = {}) {
  const ids = new Set([...own].map(String).filter(Boolean)), mine = (n) => ids.has(n) || (n.startsWith('vs-') && ids.has(n.slice(3))) || ids.has(n.replace(/-h[a-z2-7]{10}$/, ''));
  const out = { dir, read: 'read', own: [], ids: ids.size };
  try { lstat(dir); } catch (e) { out.read = e && e.code === 'ENOENT' ? 'absent' : `not read (${(e && e.code) || 'unreadable'})`; return out; }
  const look = (d, prefix) => { let names = []; try { names = readdir(d).map(String); } catch { return; } for (const n of names) if (mine(n)) out.own.push(prefix + n); };
  look(dir, ''); look(path.join(dir, 'namespaces'), 'namespaces/');
  return out;
}
const tokenStart = (t) => (typeof t === 'string' && /^l\d+$/.test(t) ? t.slice(1) : null);
const BOOT_ID = (() => { try { return fs.readFileSync('/proc/sys/kernel/random/boot_id', 'utf8').trim(); } catch { return null; } })();

/** THE HELD SET: every process the run names by a fact, with its pid and start; children held while their parents live */
export function createHeld({ say = sayDefault, proc = REAL_PROC, shared } = {}) {
  const ids = new Map(), left = [], own = new Set();
  const ownName = (n) => { if (n != null && String(n)) own.add(String(n)); };   // 主开发 r9809 (3): a profile id the run made
  const leave = (why, more = {}) => { left.push({ why, ...more }); say(`keeper-record-ends: left${more.pid ? ` pid ${more.pid}` : ''} — ${why}`); };
  const add = (id, kind, from, { group = false } = {}) => {
    if (!id || !(Number(id.pid) > 1) || id.starttime == null || Number(id.pid) === Number(proc.self())) return false;
    const k = ids.get(Number(id.pid)); if (k && String(k.starttime) === String(id.starttime)) return false;
    ids.set(Number(id.pid), { pid: Number(id.pid), starttime: String(id.starttime), kind, from, group: !!group }); return true;
  };
  /** the parent's own children (recursively), each read NOW with its start, while the parent lives → how many newly held. A child its parent
   *  reaped between the listing and the reading leaves a number that may be handed out again (主开发 r16278): held only where the reading that
   *  gives its start gives this parent too, and the parent is still itself after it; only a held child's own children are walked */
  const addTree = (parent, kind, from) => {
    if (!sameIn(proc, parent) || Number(parent.pid) === Number(proc.self())) return 0;   // never this process's own tree
    let n = 0; const q = [{ pid: Number(parent.pid), starttime: parent.starttime }], seen = new Set();
    while (q.length) {
      const x = q.shift(); if (seen.has(x.pid)) continue; seen.add(x.pid);
      for (const c of proc.children(x.pid)) {
        const k = proc.kin(c); if (!k || k.ppid !== x.pid || !sameIn(proc, x)) continue;
        if (add(k.id, `${kind}'s child`, from)) n++;
        const h = ids.get(k.id.pid); if (h && h.starttime === String(k.id.starttime)) q.push(k.id);
      }
    }
    return n;
  };
  // 主开发 r9806 (2): the shared folder is read for the REAL process table (the machine's own folder); a stand-in table reads only a
  // folder its leg hands in (`shared: { dir, … }`), never the machine's
  // 主开发 r11195: THE EVIDENCE OF A CLEAN END — what the record reader read and judged, and what the driver answered for each daemon it
  // judged gone (askGoneRecords): «named nothing» is green only on it (verdictJudged)
  const ev = { read: 0, daemons: 0, unjudged: 0, gone: [], answeredNone: 0, answeredSome: 0, unanswered: 0 };
  return { ids, left, leave, add, addTree, proc, own, ownName, ev, shared: shared !== undefined ? shared : (proc === REAL_PROC ? {} : null), named: () => ids.size, standing: () => [...ids.values()].filter((id) => sameIn(proc, id)) };
}

const readJson = (file, read) => { try { return { ok: true, v: JSON.parse(read(file)) }; } catch (e) { return { ok: false, code: (e && e.code) || 'unreadable' }; } };
const dataUnder = (held, rs, d, lstat) => { const dir = path.resolve(String(d || '')); if (rs.some((r) => tiedUnder(dir, r, { lstat }))) return dir; held.leave(`the data folder ${dir} is not under ${rs.join(' or ')} by its own path (refused by name: nothing of it is read)`); return null; };
const mapOf = (held, j, file, dir, key) => {
  if (!j.ok) { held.leave(`${file} in ${dir} was not read (${j.code}): nothing it names is ended`); return null; }
  const m = j.v && typeof j.v === 'object' ? j.v[key] : null;
  if (!m || typeof m !== 'object' || Array.isArray(m)) { held.leave(`${file} in ${dir} has no ${key} map (not taken for empty): nothing it names is ended`); return null; }
  return m;
};
const optsOf = (o = {}) => ({ runBase: o.runBase, read: o.read || ((f) => fs.readFileSync(f, 'utf8')), readdir: o.readdir || ((d) => fs.readdirSync(d)), lstat: o.lstat || fs.lstatSync, pid: o.pid == null ? process.pid : o.pid, tmp: o.tmp || TMP_ROOTS[0], proc: o.proc || REAL_PROC });
/** 主开发 r10087: WHERE A RECORD's FOLDER STANDS, said truly — 'under' (a root's, by its own path through no link: tiedUnder), 'gone'
 *  (under a root, or under one of THIS run's own scratch folders by its name, by its TEXT — and a part of it is not there, no link on the
 *  way: nothing stands there to judge), or 'outside' (under none by its text, or reached through a link: «not under») */
export function placeOf(p, rs, { lstat = fs.lstatSync, pid = process.pid, tmp = TMP_ROOTS[0] } = {}) {
  if (typeof p !== 'string' || !p) return 'outside';
  const walk = (root) => {   // → 'under' | 'gone' | 'outside', or null when p is not under it by its text
    const r = path.resolve(String(root)), rel = path.relative(r, path.resolve(p));
    if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) return null;
    let cur = r;
    for (const seg of rel.split(path.sep)) {
      cur = path.join(cur, seg);
      let st = null; try { st = lstat(cur); } catch (e) { return e && e.code === 'ENOENT' ? 'gone' : 'outside'; }
      if (st.isSymbolicLink()) return 'outside';
    }
    return 'under';
  };
  const seen = [].concat(rs || []).map(walk);
  if (seen.includes('under')) return 'under';
  if (seen.includes('gone')) return 'gone';
  if (ownScratchRoot(p, { pid, tmp }) && walk(tmp) === 'gone') return 'gone';   // a root of the run the suite no longer hands: it is gone
  return 'outside';
}

/** a file or folder a reader is about to read, LOOKED AT (r8285 (b)): absent → 'absent'; under a root by its own path through no link →
 *  true; else (a link, or reached through one) refused by name and said → false */
const throughNoLink = (held, p, rs, o, what) => {
  try { o.lstat(p); } catch (e) { if (e && e.code === 'ENOENT') return 'absent'; held.leave(`${what} ${p} could not be looked at (${(e && e.code) || 'unreadable'}): nothing it names is ended`); return false; }
  if (rs.some((r) => tiedUnder(p, r, { lstat: o.lstat }))) return true;
  held.leave(`${what} ${p} is a link or reached through one (refused by name): nothing it names is ended`); return false;
};

/** K1 + K2: the BROWSER KEEPER's records — each daemon (its socket folder under a root), its process group, and the browser it
 *  launched (rec.browser: pid + start), each with its children read now */
export function holdBrowserRecords(held, roots, dataDirs, opts = {}) {
  const o = optsOf(opts), rs = runRoots(roots, o), R = KEEPER_RECORD;
  const under = (p) => rs.some((r) => tiedUnder(p, r, { lstat: o.lstat }));
  // 主开发 r11195: the evidence — the stores read, the daemons recorded, each judged no longer its recorded process (gone, with its socket
  // folder and namespace); every OTHER «left» line this reader says (a store not read, a record it could not judge) is counted un-judged
  const ev = held.ev || (held.ev = { read: 0, daemons: 0, unjudged: 0, gone: [], answeredNone: 0, answeredSome: 0, unanswered: 0 });
  const left0 = held.left.length, gone0 = ev.gone.length;
  for (const d of [].concat(dataDirs || [])) {
    const dir = dataUnder(held, rs, d, o.lstat); if (!dir) continue;
    if (!throughNoLink(held, path.join(dir, R.file), rs, o, 'the browser store')) continue;
    const map = mapOf(held, readJson(path.join(dir, R.file), o.read), R.file, dir, R.key); if (!map) continue;
    ev.read++;
    for (const [profileId, rec] of Object.entries(map)) {
      if (typeof held.ownName === 'function') held.ownName(profileId);   // 主开发 r9809 (3): every profile the run's records name is the run's
      if (!rec || typeof rec !== 'object') continue;
      const n = Number(rec[R.pid]), st = rec[R.start];
      if (!(Number.isInteger(n) && n > 1)) continue;   // no daemon recorded (a profile never started, or its end recorded)
      ev.daemons++;
      if (rec[R.host]) { held.leave(`another machine's (${rec[R.host]}): not judged`, { pid: n, profileId }); continue; }
      if (st == null || String(st) === '') { held.leave('its record has no start: never signalled', { pid: n, profileId }); continue; }
      const sPlace = placeOf(rec[R.socket], rs, o);   // 主开发 r10087: what the end found, said
      if (sPlace === 'gone') { held.leave(`its socket folder ${JSON.stringify(String(rec[R.socket]))} is gone — under the run's own folders by its text: nothing stands there to judge`, { pid: n, starttime: String(st), profileId }); continue; }
      if (sPlace !== 'under') { held.leave(`its socket folder ${JSON.stringify(rec[R.socket] == null ? null : String(rec[R.socket]))} is not under ${rs.join(' or ')} by its own path`, { pid: n, starttime: String(st), profileId }); continue; }   // r9727: its record's start, read again at the verdict
      const id = { pid: n, starttime: String(st) };
      if (!sameIn(o.proc, id)) { ev.gone.push({ profileId, pid: n, socketDir: rec[R.socket] == null ? null : String(rec[R.socket]), ns: typeof rec[R.ns] === 'string' && rec[R.ns] ? rec[R.ns] : null }); held.leave('not held: its pid is no longer the recorded process (gone, or another start)', { pid: n, profileId }); continue; }
      if (!bornIn(o.proc, id)) { held.leave(`its recorded process was born before this run (start ${st}): not judged`, { pid: n, profileId }); continue; }   // round wf_192948de-8d7 (line 3): a root of the same name and pid an earlier run left
      held.add(id, 'driver daemon', `${R.file} ${profileId}`, { group: true }); held.addTree(id, 'driver daemon', `${R.file} ${profileId}`);
      const b = rec[R.browser];
      if (b && typeof b === 'object' && Number.isInteger(Number(b.pid)) && Number(b.pid) > 1) {
        if (b.starttime == null || String(b.starttime) === '') { held.leave('its browser has no start: never signalled', { pid: Number(b.pid), profileId }); continue; }
        const bid = { pid: Number(b.pid), starttime: String(b.starttime) };
        if (sameIn(o.proc, bid) && !bornIn(o.proc, bid)) held.leave(`its recorded browser was born before this run (start ${bid.starttime}): not judged`, { pid: bid.pid, profileId });
        else if (sameIn(o.proc, bid)) { held.add(bid, 'browser', `${R.file} ${profileId}`, { group: true }); held.addTree(bid, 'browser', `${R.file} ${profileId}`); }
      }
    }
  }
  ev.unjudged += (held.left.length - left0) - (ev.gone.length - gone0);
  return held;
}

/** K4 + K6: the DESKTOP KEEPER's records — each part (x, server, app, wm) of a record of this machine whose own app folder lies under
 *  a root, with its children read now */
export function holdDesktopRecords(held, roots, dataDirs, opts = {}) {
  const o = optsOf(opts), rs = runRoots(roots, o), R = DESKTOP_RECORD;
  for (const d of [].concat(dataDirs || [])) {
    const dir = dataUnder(held, rs, d, o.lstat); if (!dir) continue;
    if (!throughNoLink(held, path.join(dir, R.file), rs, o, 'the desktop store')) continue;
    const map = mapOf(held, readJson(path.join(dir, R.file), o.read), R.file, dir, R.key); if (!map) continue;
    for (const [id, rec] of Object.entries(map)) {
      if (!rec || typeof rec !== 'object' || !rec[R.pids] || typeof rec[R.pids] !== 'object') continue;
      if (rec[R.host] && rec[R.host] !== R.local) { held.leave(`another machine's (${rec[R.host]}): not judged`, { record: id }); continue; }
      const appDir = path.join(dir, R.logDir, id);
      const aPlace = placeOf(appDir, rs, o);   // 主开发 r10087
      if (aPlace === 'gone') { held.leave(`its own app folder ${appDir} is gone — under the run's own folders by its text: nothing stands there to judge`, { record: id }); continue; }
      if (aPlace !== 'under') { held.leave(`its own app folder ${appDir} is not under ${rs.join(' or ')} by its own path`, { record: id }); continue; }
      for (const part of Object.keys(rec[R.pids])) {
        const n = Number(rec[R.pids][part]), st = rec[R.starts] && rec[R.starts][part];
        if (!(Number.isInteger(n) && n > 1)) continue;
        if (st == null || String(st) === '') { held.leave(`its ${part} has no start: never signalled`, { pid: n, record: id }); continue; }
        const pid = { pid: n, starttime: String(st) };
        if (!sameIn(o.proc, pid)) continue;   // gone, or another start: nothing of it to end
        if (!bornIn(o.proc, pid)) { held.leave(`its ${part} was born before this run (start ${st}): not judged`, { pid: n, record: id }); continue; }   // round wf_192948de-8d7 (line 3)
        held.add(pid, `desktop ${part}`, `${R.file} ${id}`, { group: true }); held.addTree(pid, `desktop ${part}`, `${R.file} ${id}`);
      }
    }
  }
  return held;
}

/** K4: the VNC KEEPER's record — the Xvnc of the display and port the run named (its own per-run names), with its children read now */
export function holdVncRecord(held, roots, dataDirs, { display, port, ...opts } = {}) {
  const o = optsOf(opts), rs = runRoots(roots, o), R = VNC_RECORD;
  for (const d of [].concat(dataDirs || [])) {
    const dir = dataUnder(held, rs, d, o.lstat); if (!dir) continue;
    const seen = throughNoLink(held, path.join(dir, R.file), rs, o, 'the VNC record');
    if (seen !== true) continue;   // absent: the hub took no display; a link: refused and said
    const j = readJson(path.join(dir, R.file), o.read);
    if (!j.ok) { if (j.code !== 'ENOENT') held.leave(`${R.file} in ${dir} was not read (${j.code}): nothing it names is ended`); continue; }   // no file: the hub took no display
    const rec = j.v && typeof j.v === 'object' ? j.v : {};
    if (String(rec[R.display]) !== String(display) || String(rec[R.port]) !== String(port)) { held.leave(`${R.file} in ${dir} names display ${rec[R.display]} port ${rec[R.port]}, not this run's own (${display}, ${port}): not judged`); continue; }
    const n = Number(rec[R.pid]), st = rec[R.start];
    if (!(Number.isInteger(n) && n > 1)) continue;
    if (st == null || String(st) === '') { held.leave('its Xvnc has no start: never signalled', { pid: n }); continue; }
    const id = { pid: n, starttime: String(st) };
    if (!sameIn(o.proc, id)) continue;
    if (!bornIn(o.proc, id)) { held.leave(`its Xvnc was born before this run (start ${st}): not judged`, { pid: n }); continue; }   // round wf_192948de-8d7 (line 3)
    held.add(id, 'Xvnc', `${R.file}`, { group: true }); held.addTree(id, 'Xvnc', R.file);
  }
  return held;
}

/** K7: each CONVERSATION's meta in the hub's own folder (the folder and each file through no link) — the wrapper and its child by their
 *  start tokens (this machine's boot when it names one); K7b THE SESSION's KEEPER (law 9): the parent read from the wrapper's own stat
 *  while the wrapper stands with its recorded start, held only when born since the run (else left and said); each with its children
 *  read now */
export function holdSessionMetas(held, roots, dataDirs, opts = {}) {
  const o = optsOf(opts), rs = runRoots(roots, o), R = META_RECORD;
  for (const d of [].concat(dataDirs || [])) {
    const dir = dataUnder(held, rs, d, o.lstat); if (!dir) continue;
    const mdir = path.join(dir, R.dir);
    const seen = throughNoLink(held, mdir, rs, o, 'the meta folder');
    if (seen !== true) continue;   // absent: no conversation; a link: refused and said
    let files = []; try { files = o.readdir(mdir).filter((f) => f.endsWith('.json')); } catch (e) { held.leave(`${R.dir} in ${dir} could not be listed (${(e && e.code) || 'unreadable'}): nothing it names is ended`); continue; }
    for (const f of files) {
      if (throughNoLink(held, path.join(mdir, f), rs, o, 'the meta file') !== true) continue;
      const j = readJson(path.join(mdir, f), o.read);
      if (!j.ok || !j.v || typeof j.v !== 'object') { held.leave(`${R.dir}/${f} in ${dir} was not read (${j.ok ? 'not an object' : j.code}): nothing it names is ended`); continue; }
      const m = j.v;
      const boot = o.proc.bootId();
      if (m[R.boot] && boot && String(m[R.boot]) !== boot) { held.leave(`${R.dir}/${f}: written on another boot — not judged`); continue; }
      // a start of an older form (a 'p' token) or unread is never signalled — said (r8285 (c))
      const startOf = (pidKey, startKey, what) => {
        const n = Number(m[pidKey]); if (!(n > 1)) return null;
        const st = tokenStart(m[startKey]);
        if (!st) { held.leave(`${R.dir}/${f}: its ${what}'s start ${JSON.stringify(m[startKey] == null ? null : m[startKey])} is of an older form or unread: never signalled`, { pid: n }); return null; }
        return { pid: n, starttime: st };
      };
      const w = startOf(R.pid, R.start, 'wrapper'), c = startOf(R.child, R.childStart, 'child');
      if (w && sameIn(o.proc, w)) {
        const pp = o.proc.ppid(w.pid), keeper = pp > 1 ? o.proc.idOf(pp) : null;   // law 9: the parent from the wrapper's OWN stat, while it stands
        if (keeper && Number(keeper.pid) !== Number(o.proc.self())) {
          if (bornIn(o.proc, keeper)) { held.add(keeper, 'session keeper', `${R.dir}/${f}`); held.addTree(keeper, 'session keeper', `${R.dir}/${f}`); }
          else held.leave(`${R.dir}/${f}: the wrapper's parent is older than this run (a reparented wrapper's subreaper, or init): left`, { pid: keeper.pid });
        }
        held.add(w, 'session wrapper', `${R.dir}/${f}`); held.addTree(w, 'session wrapper', `${R.dir}/${f}`);
      }
      if (c && sameIn(o.proc, c)) { held.add(c, 'session child', `${R.dir}/${f}`); held.addTree(c, 'session child', `${R.dir}/${f}`); }
    }
  }
  return held;
}

/** THE DRIVER's SOCKET ROOT of a session a keeper recorded (B-1279, 主开发 r9004 (2) / r9008 (2)): the record's socketDir is the
 *  driver's own answer, the session's run folder itself (<root>/namespaces/<ns>/run), and the driver adds namespaces/<ns>/run under
 *  the AGENT_BROWSER_SOCKET_DIR it is handed, so an ask handed the record's folder looks one level too deep and answers active:false
 *  (it named no daemon). → the folder above namespaces; a folder that is no <x>/namespaces/<ns>/run (a root already: an attach
 *  record's) as handed, resolved; null for none */
/** r9693 (主开发, the held ends' follow): THE DEVICE AGENT's ROOT by the agent's own rule (src/agentd/agentd.js; its twin
 *  src/agentd/lock-holder.js rootOfEnviron, pinned equal by test-pid-identity): VIBESPACE_DEVICE_ROOT, else VIBESPACE_AGENTD_ROOT, else
 *  <HOME>/.vibespace/agentd — from an environment object. → the root, or null (no name and no home) */
export function agentRootOf(env = {}) {
  const e = env && typeof env === 'object' ? env : {};
  if (e.VIBESPACE_DEVICE_ROOT) return String(e.VIBESPACE_DEVICE_ROOT);
  if (e.VIBESPACE_AGENTD_ROOT) return String(e.VIBESPACE_AGENTD_ROOT);
  return e.HOME ? path.join(String(e.HOME), '.vibespace', 'agentd') : null;
}
/** r9693: A HUB's DEVICE AGENT by its OWN birth record (`<root>/state/agentd.birth`: {pid, start, boot}, written by the agent at its
 *  start), the root by the agent's own rule over the environment the hub ran with (agentRootOf). Held ONLY when that root lies under
 *  one of the run's own roots by its own path (tiedUnder: through no link) — a name in that environment that sends the root elsewhere
 *  names ANOTHER agent: nothing of it is read or held, said. Its start a Linux birth token (`l<starttime>`) and no earlier than the
 *  run's; the agent's children read now. → the identity held, or null */
export function holdAgentBirth(held, { env = {}, roots, what = 'the hub\'s device agent', ...opts } = {}) {
  const o = optsOf(opts), rs = runRoots(roots, o);
  const root = agentRootOf(env);
  if (!root) { held.leave(`${what}: its environment names no root and no home — nothing read`); return null; }
  if (!rs.some((r) => tiedUnder(root, r, { lstat: o.lstat }))) { held.leave(`${what}: its root ${JSON.stringify(root)} is not under ${rs.join(' or ')} by its own path — another agent's: nothing of it is read or held`); return null; }
  const bf = path.join(root, 'state', 'agentd.birth');
  if (throughNoLink(held, bf, rs, o, `${what}'s birth record`) !== true) return null;   // absent (never started), or a link: nothing held
  const j = readJson(bf, o.read);
  if (!j.ok) { held.leave(`${what}: its birth record ${bf} was not read (${j.code}) — nothing held`); return null; }
  const b = j.v && typeof j.v === 'object' ? j.v : {}, t = String(b.start || '');
  const id = Number(b.pid) > 1 && t[0] === 'l' && /^\d+$/.test(t.slice(1)) ? { pid: Number(b.pid), starttime: t.slice(1) } : null;
  if (!id) { held.leave(`${what}: its birth record names no Linux birth — nothing held`); return null; }
  if (!bornIn(o.proc, id)) { held.leave(`${what}: the pid its birth names was not born since this run: not judged`, { pid: id.pid }); return null; }
  if (held.add(id, what, 'its birth record')) held.addTree(id, what, 'its birth record');
  return id;
}

export function driverSocketRoot(socketDir, ns) {
  if (!socketDir) return null;
  const p = path.resolve(String(socketDir)), tail = path.sep + path.join('namespaces', String(ns || ''), 'run');
  return ns && p.endsWith(tail) && p.length > tail.length ? p.slice(0, p.length - tail.length) : p;
}

/** K1b: the daemon of a session the run itself named, by the DRIVER's own answer to its one launch-free question (`session info
 *  --json`: a session with no daemon answers active:false and none is started), taken only when the socket folder it answers lies
 *  under a root and its start is no earlier than the run's. A driver that does not answer leaves its daemon, said. `saw` (主开发 r9008
 *  (2)): an object the ask fills with what the driver said (its exit, signal or error, its answer, the tail of its words), for a
 *  caller's NOT FORMED line. → the identity, or null */
export function askDriverDaemon(held, { bin, env = {}, roots, timeoutMs = 15000, what = 'a session', saw = null, ...opts } = {}) {
  const o = optsOf(opts), rs = runRoots(roots, o);
  if (!bin) { held.leave(`${what}: no driver binary to ask — its daemon, if any, is left`); return null; }
  const run = opts.run || ((b, args, x) => spawnSync(b, args, x));   // the leg's seam: a stand-in answer, in-process
  // 主开发 r8939 (3): the ask runs with a HOME under the run's own roots (the caller's when it is one, else <first root>/driver-ask-home),
  // none of the runner's VIBESPACE_* names, and of the AGENT_BROWSER_* names only the three the ask itself sets (socket folder, namespace, session)
  const ASK_OWN = ['AGENT_BROWSER_SOCKET_DIR', 'AGENT_BROWSER_NAMESPACE', 'AGENT_BROWSER_SESSION'];
  const base = Object.fromEntries(Object.entries(env || {}).filter(([k]) => !k.startsWith('VIBESPACE_') && (!k.startsWith('AGENT_BROWSER_') || ASK_OWN.includes(k))));
  const homeOwn = !!base.HOME && rs.some((x) => { try { return path.resolve(String(base.HOME)) === x || tiedUnder(String(base.HOME), x, { lstat: o.lstat }); } catch { return false; } });
  const askEnv = { ...driverEnv(base, { roots: rs, home: homeOwn ? null : path.join(rs[0], 'driver-ask-home'), ask: true }), AGENT_BROWSER_JSON: '1' };   // r10069: a question, never refused
  const r = run(bin, ['session', 'info', '--json'], { env: askEnv, encoding: 'utf8', timeout: timeoutMs, stdio: ['ignore', 'pipe', 'ignore'] });   // 主开发 r8722: the one scrub
  let d = null; try { d = JSON.parse(String(r.stdout || '').trim().split('\n').pop()).data; } catch { d = null; }
  if (saw && typeof saw === 'object') Object.assign(saw, { answered: !r.error && !!d && typeof d === 'object', exit: r.status == null ? null : r.status, signal: r.signal || null, error: r.error ? String(r.error.code || r.error.message) : null, active: !!(d && typeof d === 'object' && d.active), pid: d && Number(d.pid) > 1 ? Number(d.pid) : null, socketDir: d && d.socketDir ? String(d.socketDir) : null, words: String(r.stdout || '').trim().slice(-240) });
  if (r.error || !d || typeof d !== 'object') { held.leave(`${what}: the driver did not answer (${(r.error && (r.error.code || r.error.message)) || `exit ${r.status}`}) — its daemon, if any, is left`); return null; }
  if (!d.active || !(Number(d.pid) > 1)) return null;   // no daemon: the ask started none
  const sd = String(d.socketDir || '');
  const sdPlace = placeOf(sd, rs, o);   // 主开发 r10087
  if (sdPlace !== 'under') { const id0 = o.proc.idOf(Number(d.pid)); held.leave(`${what}: its daemon's socket folder ${JSON.stringify(sd)} ${sdPlace === 'gone' ? "is gone — under the run's own folders by its text" : `is not under ${rs.join(' or ')}`}: not judged`, { pid: Number(d.pid), starttime: id0 ? String(id0.starttime) : null }); return null; }   // r9727: its start read now, read again at the verdict
  const id = o.proc.idOf(Number(d.pid));
  if (!bornIn(o.proc, id)) { held.leave(`${what}: the pid the driver named was not born since this run: not judged`, { pid: Number(d.pid) }); return null; }
  held.add(id, 'driver daemon (asked)', what, { group: true }); held.addTree(id, 'driver daemon (asked)', what);
  return id;
}

/** THE END's ASK, BY SOCKET (主开发 r8679 / r8685): every driver daemon whose OWN session socket stands under the run's roots
 *  (<socket root>/namespaces/<ns>/run/<session>.sock, a socket, reached through no link) — whether or not a record or a lease names
 *  it — asked by the driver's own launch-free answer (askDriverDaemon) for THAT session: the end asks only where a daemon's socket
 *  stands, never about a session it has no socket of. The sockets are read again after the asks; a socket that appeared during them,
 *  and a session that answered «none», are asked once more and held, so whatever the end's own asks bore is held and ends with the
 *  rest. Each ask is bounded (timeoutMs, 3 s: inside the end's budget). The caller reads its verdict after this, its last ask.
 *  `fresh` names each session whose daemon it held that the held set did not hold before it (主开发 r8700: the end says it).
 *  `onlyNew` (主开发 r8988: a suite that asks after every command): a socket whose daemon this held set already holds, still that process
 *  (its pid and start read now), is not asked again; a new socket, and one whose daemon is another start, are.
 *  `isSocket` and `run` are the legs' seams. → { sockets, asked, again, skipped, fresh: [{ session, pid }] } */
export function holdSocketDaemons(held, { bin, env = {}, roots, timeoutMs = 3000, depth = 6, isSocket = (e) => e.isSocket(), onlyNew = false, ...opts } = {}) {
  const o = optsOf(opts), rs = runRoots(roots, o);
  const scan = () => {
    const out = new Map();
    const walk = (d, n) => {
      let es = []; try { es = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
      for (const e of es) {
        if (!e.isDirectory()) continue;   // a link is no directory here: never followed
        const q = path.join(d, e.name);
        if (e.name === 'namespaces') {
          let nss = []; try { nss = fs.readdirSync(q, { withFileTypes: true }); } catch { nss = []; }
          for (const ns of nss) {
            if (!ns.isDirectory()) continue;
            const rd = path.join(q, ns.name, 'run'); let ss = []; try { ss = fs.readdirSync(rd, { withFileTypes: true }); } catch { ss = []; }
            for (const x of ss) if (x.name.endsWith('.sock') && isSocket(x)) out.set(path.join(rd, x.name), { socketDir: d, ns: ns.name, session: x.name.slice(0, -5) });
          }
        } else if (n > 0) walk(q, n - 1);
      }
    };
    for (const r of rs) walk(r, depth);
    return out;
  };
  const had = new Set(held.ids.keys()), fresh = [];
  const known = held.bySocket || (held.bySocket = new Map());   // a socket → the identity an ask held for it
  const kept = (k) => { const id = onlyNew ? known.get(k) : null; return !!id && sameIn(o.proc, id); };
  const ask = (x, k) => { const id = askDriverDaemon(held, { ...opts, bin, env: { ...env, AGENT_BROWSER_SOCKET_DIR: x.socketDir, AGENT_BROWSER_NAMESPACE: x.ns, AGENT_BROWSER_SESSION: x.session }, roots: rs, timeoutMs, what: `the session ${x.ns}/${x.session} whose own socket stands under the run` }); if (id && !had.has(Number(id.pid)) && !fresh.some((y) => y.pid === Number(id.pid))) fresh.push({ session: `${x.ns}/${x.session}`, pid: Number(id.pid) }); if (id && k) known.set(k, id); return id; };
  const first = scan(), none = [];
  let skipped = 0;
  for (const [k, x] of first) { if (kept(k)) { skipped++; continue; } if (!ask(x, k)) none.push(k); }
  const second = scan(), again = [...new Set([...none, ...[...second.keys()].filter((k) => !first.has(k))])].filter((k) => second.has(k));
  for (const k of again) ask(second.get(k), k);
  return { sockets: first.size, asked: first.size - skipped + again.length, again: again.length, skipped, fresh };
}

/** END WHAT IS HELD, by identity: SIGTERM (a daemon or a display part with its group), a bounded synchronous grace inside the road's
 *  budget, then SIGKILL to what is still the process held — identity read again at each signal — and a bounded wait (inside the
 *  road's budget) until each one given the hard signal is gone, so the verdict read next never counts a process still dying of it. `same(id, phase)` and `signal` are
 *  seams for the legs. → { signalled, hard, left } */
export function endHeld(held, { graceMs = 1500, same = (id) => sameIn(held.proc || REAL_PROC, id), signal = (id, sig, o) => endId({ pid: id.pid, starttime: id.starttime }, sig, o) } = {}) {
  const termed = [], hard = [];
  for (const id of held.ids.values()) {
    if (!same(id, 'term')) continue;   // already gone: nothing to end
    if (signal(id, 'SIGTERM', { group: id.group }).ok) termed.push(id);
    else held.leave('not signalled: no longer the process held at the soft signal', { pid: id.pid });
  }
  const until = Date.now() + graceOnRoad(graceMs);
  while (termed.some((id) => same(id, 'grace')) && Date.now() < until) { try { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 25); } catch { break; } }
  for (const id of termed) {
    if (!same(id, 'grace')) continue;   // ended on the soft one
    if (same(id, 'hard') && signal(id, 'SIGKILL', { group: id.group }).ok) hard.push(id);
    else held.leave('not given the hard signal: no longer the process held at that moment', { pid: id.pid });
  }
  // the hard signal lands when the process next runs: wait (bounded) until each one given it is gone — a zombie is gone
  const untilGone = Date.now() + graceOnRoad(1000);
  while (hard.some((id) => sameIn(held.proc || REAL_PROC, id)) && Date.now() < untilGone) { try { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 10); } catch { break; } }
  return { signalled: termed, hard, left: held.left };
}

/** THE SEVEN NAMES (主开发 r8537 F4): what a program a suite starts is never handed from the session the suite runs in — its bus,
 *  its displays, its runtime and temp folders (the siblings' hand-written scrub, ONE line here). → a copy of `env` without them */
export const SESSION_NAMES = Object.freeze(['DISPLAY', 'WAYLAND_DISPLAY', 'XDG_SESSION_TYPE', 'DBUS_SESSION_BUS_ADDRESS', 'XAUTHORITY', 'TMPDIR', 'XDG_RUNTIME_DIR']);
export function withoutSession(env = {}) { const o = { ...env }; for (const k of SESSION_NAMES) delete o[k]; return o; }
/** THE ONE SCRUB of an environment the run hands the driver — directly, or through a CLI, a hub or an in-process runtime that starts
 *  it (主开发 r8722): DISPLAY, WAYLAND_DISPLAY, XDG_SESSION_TYPE, DBUS_SESSION_BUS_ADDRESS and XAUTHORITY never; TMPDIR and
 *  XDG_RUNTIME_DIR only when they are, or lie under, one of the run's own `roots` (by path segments through no link); `tmp` and `xdg`,
 *  the run's own folders, set when given. test-pid-identity's census reads every start of the driver in the box suites through it.
 *  主开发 r8939 (2)/(3), ONE HOME: `home` — a folder under one of the `roots`, made if missing — is the HOME every program started
 *  with this environment gets (a home outside the run's own roots is refused by name: not-own-home); `runnerNames: false` drops the
 *  runner's own VIBESPACE_* and AGENT_BROWSER_* names (a probe, a browser: none of them is the run's to hand) */
/** THE SUITE's OWN NAMES SURVIVE THE SCRUB (主开发 r9676, lane bl-ci — this file granted for this ONE change): the scrub drops the
 *  runner's names and the session's; it KEEPS what the suite's own harness set for its hubs at import — today one name, the file its
 *  hubs post their content-policy reports to (scripts/scratch.mjs CSP_REPORTS_ENV; a hub without it tells the suite nothing: the policy
 *  guard blind, and green). driverEnv hands each of these back FROM THIS PROCESS whenever the harness set it, unless the caller names
 *  its own value: after runnerNames: false, after a base filtered of the prefix before it came here — no start through the scrub
 *  escapes it, and no suite file needs a line for it. test-start-scrub-debt holds the list to scratch.mjs's own name. */
// 主开发 r9806 / r9809 / r9818 (B-1279): THE RUN's OWN SHORT SOCKET FOLDER — the one place every hub and in-process keeper this suite starts is
// handed for its browser sockets, never the machine's shared one: a hub reads it as VIBESPACE_BROWSER_SOCKET_BASE (src/server/mounts-
// plugins-wiring.js browserSocketBaseOf), a keeper takes it as socketDirBase and attachSocketBase (socketPlaces). (1) MADE BY THE RUN,
// NEVER FOUND: an exclusive make (mkdtemp — a random part in its name: a fresh folder or none; a stale or planted one of a name that comes
// round again is never taken), 0700, looked at through no link and owned by this user before it is handed; stamped with this run's
// record (the reaper's attribution). (2) LAZILY: made at the first start that asks for it — the scrub's hand-back (driverEnv), the shared
// starter (hub-boot startHub), a keeper's places — never at import: a suite that starts nothing makes nothing. (3) Its prefix is the
// gate's own (scratch-run.mjs SOCKET_BASE_PREFIX). (4) REMOVED ONLY BY THE RUN THAT MADE IT, at this process's exit — after its end's
// verdict — and only when no socket of the run still stands under it: one standing there is the end verdict's cross (verdict, below), and
// the folder is then LEFT and named. A make that fails is said once and nothing is handed (the hub keeps the machine's place, the judge
// of the shared folder reads what it does).
export const SOCKET_BASE_ENV = 'VIBESPACE_BROWSER_SOCKET_BASE';
let runSocketBaseDir = null, runSocketBaseSaid = false, runExiting = false;
// 主开发 r9983 (c): a folder first made DURING the process's exit would never be removed (a listener added inside the 'exit' emit is not
// called): it is NEVER made then — a first ask inside the exit gets nothing (the end's own ask by socket needs no base)
process.on('exit', () => { runExiting = true; });
// 主开发 r10069 (B-1279): A SUITE HANDED THE REAL DRIVER never starts without the run's own socket folder. The driver's door is the name
// scripts/scratch.mjs DRIVER.env (test-pid-identity holds the two equal). Where the folder could not be made, every place that hands it —
// socketPlaces, driverEnv, the shared starter's hubSocketBase — REFUSES BY NAME before anything starts (code no-run-socket-folder: the
// suite ends red, nothing spawned), never a start beside a person's live browsers. A suite handed no driver keeps its road (the
// machine's place, said once); the end's own question to a daemon (driverEnv's `ask`) starts nothing and is never refused; nor the exit.
export const DRIVER_HANDED_ENV = 'VS_AGENT_BROWSER_BIN';
let runSocketBaseWhy = null;
export function runSocketBaseOrRefuse(where, { env = process.env } = {}) {
  const d = runSocketBase();
  if (d || !(env && env[DRIVER_HANDED_ENV]) || runExiting || process._exiting === true) return d;
  throw Object.assign(new Error(`keeper-record-ends: REFUSED (主开发 r10069) — ${where}: this suite is handed the real driver (${DRIVER_HANDED_ENV} names one) and the run's own socket folder could not be made${runSocketBaseWhy ? ` (${runSocketBaseWhy})` : ''} — nothing is started beside the machine's shared socket folder`), { code: 'no-run-socket-folder' });
}
/** the sockets standing under `dir` — lstat only, no link followed, one device, a bounded walk → [path] */
export function socketsUnder(dir, { lstat = fs.lstatSync, readdir = fs.readdirSync, depth = 8, max = 200 } = {}) {
  const out = []; let dev = null;
  try { const s = lstat(dir); if (!s.isDirectory()) return out; dev = s.dev; } catch { return out; }
  const walk = (d, n) => {
    if (n > depth || out.length >= max) return;
    let names = []; try { names = readdir(d); } catch { return; }
    for (const x of names) { const p = path.join(d, String(x)); let s; try { s = lstat(p); } catch { continue; } if (s.isSocket()) out.push(p); else if (s.isDirectory() && s.dev === dev) walk(p, n + 1); if (out.length >= max) return; }
  };
  walk(dir, 0);
  return out;
}
/** THE RUN's socket folder, made at the first ask (null when it could not be made — said once) */
export function runSocketBase() {
  if (runSocketBaseDir) return runSocketBaseDir;
  if (runExiting || process._exiting === true) return null;   // r9983 (c)
  try {
    const d = fs.mkdtempSync(SOCKET_BASE_PREFIX);
    const st = fs.lstatSync(d), uid = typeof process.getuid === 'function' ? process.getuid() : null;
    if (st.isSymbolicLink() || !st.isDirectory() || (uid != null && st.uid !== uid)) throw new Error('not a real folder of this user');
    if ((st.mode & 0o777) !== 0o700) fs.chmodSync(d, 0o700);
    stampScratchRun(d);
    runSocketBaseDir = d;
    process.on('exit', () => {
      const left = socketsUnder(d);
      if (left.length) { try { process.stderr.write(`keeper-record-ends: the run's own socket folder ${d} is LEFT — ${left.length} socket file(s) of the run still stand under it (a file's presence, not a listener: a daemon ended hard leaves its file): ${left.slice(0, 5).join(', ')}\n`); } catch { } return; }
      try { fs.rmSync(d, { recursive: true, force: true }); } catch { }
    });
    return d;
  } catch (e) {
    runSocketBaseWhy = String((e && (e.code || e.message)) || e);   // r10069: the refusal names it
    if (!runSocketBaseSaid) { runSocketBaseSaid = true; try { process.stderr.write(`keeper-record-ends: the run's own socket folder could not be made under ${SOCKET_BASE_PREFIX} (${(e && (e.code || e.message)) || e}): no hub or keeper is handed one\n`); } catch { } }
    return null;
  }
}
/** the run's folder ONLY if this process made it (never made by a look) → path | null */
export const runSocketBaseMade = () => runSocketBaseDir;
/** A KEEPER's two places (r9818 (5): the one export every in-process keeper of a heavy suite spreads into its create) */
export function socketPlaces() { const d = runSocketBaseOrRefuse("a keeper's places (socketPlaces)"); return d ? { socketDirBase: d, attachSocketBase: d } : {}; }
export const HARNESS_OWN = Object.freeze(['VIBESPACE_CSP_REPORTS_FILE']);
export function driverEnv(env = {}, { roots = [], tmp = null, xdg = null, home = null, runnerNames = true, ask = false } = {}) {
  const o = { ...env };
  const own = (v) => !!v && [].concat(roots || []).some((r) => { try { return path.resolve(String(v)) === path.resolve(String(r)) || tiedUnder(String(v), String(r)); } catch { return false; } });
  for (const k of SESSION_NAMES) if (!((k === 'TMPDIR' || k === 'XDG_RUNTIME_DIR') && own(o[k]))) delete o[k];
  if (!runnerNames) for (const k of Object.keys(o)) if (k.startsWith('VIBESPACE_') || k.startsWith('AGENT_BROWSER_')) delete o[k];
  for (const k of HARNESS_OWN) if (process.env[k] && o[k] == null) o[k] = process.env[k];   // r9676: the suite's own, handed back
  if (o[SOCKET_BASE_ENV] == null) { const sb = ask ? runSocketBase() : runSocketBaseOrRefuse('a start through the one scrub (driverEnv)'); if (sb) o[SOCKET_BASE_ENV] = sb; }   // r9818: the run's own socket folder, made at this first ask
  if (tmp) o.TMPDIR = tmp;
  if (xdg) o.XDG_RUNTIME_DIR = xdg;
  if (home) {
    // 主开发 r8939 / r8964 (C): a home is given with roots (none: refused), set resolved; under a root by its path; the part of it that
    // exists read under a root through no link BEFORE anything is made; made; then the whole of it read under the root through no link
    const rs = [].concat(roots || []), want = path.resolve(String(home));
    const refuse = () => Object.assign(new Error(`keeper-record-ends: driverEnv refuses the home ${JSON.stringify(want)} — not under ${rs.length ? rs.join(' or ') : 'any root (none handed)'} (主开发 r8939 / r8964: one home rule, under the run's own folder)`), { code: 'not-own-home' });
    if (!rs.length) throw refuse();
    const written = rs.some((r) => { const rel = path.relative(path.resolve(String(r)), want); return rel === '' || (!!rel && !rel.startsWith('..') && !path.isAbsolute(rel)); });
    if (!written) throw refuse();
    let ex = want; while (!fs.existsSync(ex) && path.dirname(ex) !== ex) ex = path.dirname(ex);
    if (!own(ex)) throw refuse();
    try { fs.mkdirSync(want, { recursive: true, mode: 0o700 }); } catch { /* the program says what it could not do */ }
    if (!own(want)) throw refuse();
    o.HOME = want;
  }
  return o;
}

/** A PRODUCT STOP THE SUITE AWAITS, with the suite's OWN bound (主开发 r8537 F3: the model end's 30 s): its outcome, and a bound that
 *  ran out or a stop that failed SAID by name — the identity end follows either way. → { ok, value } | { ok: false, late } | { ok: false, error } */
export async function boundedStop(promise, what, { ms = 30000, say = sayDefault } = {}) {
  let t = null;
  const late = new Promise((r) => { t = setTimeout(() => r({ ok: false, late: true }), ms); });
  const out = await Promise.race([Promise.resolve(promise).then((value) => ({ ok: true, value }), (e) => ({ ok: false, error: String((e && e.message) || e) })), late]);
  clearTimeout(t);
  if (out.late) say(`keeper-record-ends: ${what} did not answer within ${Math.round(ms / 1000)} s — the identity end follows`);
  else if (!out.ok) say(`keeper-record-ends: ${what} failed (${out.error}) — the identity end follows`);
  return out;
}

/** THE ONE READ-ONLY READER (主开发 r8537 F2): a leg's own MEASURE of the run's own processes — never an end. (i) command lines and
 *  stat only, NEVER an environment; (ii) a process counts only when its command line holds `needle` — a string that names a path under
 *  one of the run's own roots (refused by name otherwise), or when it descends (children lists) from a pid the caller hands as its
 *  own (`under`) — either way never one whose command line holds `without`; (iii) no stranger's arguments leave it: a row is { pid, comm }; (iv) a row carries NO start, so
 *  nothing it returns can feed a signal (endId refuses an identity with no start); (v) paced: the same question again inside 200 ms
 *  first waits out the fifth of a second (a synchronous wait), then reads afresh — never faster than five reads a second of one
 *  question, and never an answer older than the question. → [{ pid, comm }] */
const PACE_MS = 200, paced = new Map(), PACE_CELL = new Int32Array(new SharedArrayBuffer(4));
export function ownProcesses({ roots, needle = null, without = null, under = null, procRoot = '/proc', ...opts } = {}) {
  const o = optsOf(opts), rs = runRoots(roots, o);
  if (needle != null && !rs.some((r) => String(needle).includes(r + '/') || String(needle).trim().endsWith(r))) throw notOwn(`keeper-record-ends: ownProcesses refuses ${JSON.stringify(String(needle).slice(0, 120))} — it names no path under ${rs.join(' or ')}`);
  if (needle == null && !(Array.isArray(under) && under.length)) throw notOwn('keeper-record-ends: ownProcesses needs a needle under a root, or pids of the run\'s own (under)');
  const key = JSON.stringify([rs, needle, without, under, procRoot]), last = paced.get(key), wait = last == null ? 0 : PACE_MS - (Date.now() - last);
  if (wait > 0) Atomics.wait(PACE_CELL, 0, 0, Math.min(wait, PACE_MS));
  const st = (pid) => { try { const t = fs.readFileSync(path.join(procRoot, String(pid), 'stat'), 'latin1'); return { comm: t.slice(t.indexOf('(') + 1, t.lastIndexOf(')')), state: t.slice(t.lastIndexOf(')') + 2).split(' ')[0] }; } catch { return null; } };
  const rows = [];
  if (needle != null) {
    let ds = []; try { ds = fs.readdirSync(procRoot).filter((d) => /^\d+$/.test(d)); } catch { ds = []; }
    for (const d of ds) {
      let c = ''; try { c = ' ' + fs.readFileSync(path.join(procRoot, d, 'cmdline'), 'utf8').replace(/\0/g, ' ') + ' '; } catch { continue; }
      if (!c.includes(needle) || (without != null && c.includes(without))) continue;
      const x = st(d); if (x && x.state !== 'Z') rows.push({ pid: Number(d), comm: x.comm });
    }
  } else {
    const kidsOf = (pid) => { const out = new Set(); let ts = []; try { ts = fs.readdirSync(path.join(procRoot, String(pid), 'task')); } catch { return []; } for (const t of ts) { try { for (const c of fs.readFileSync(path.join(procRoot, String(pid), 'task', t, 'children'), 'utf8').trim().split(/\s+/).filter(Boolean)) out.add(Number(c)); } catch { } } return [...out]; };
    const q = under.map(Number), seen = new Set();
    const kept = (pid) => { if (without == null) return true; try { return !(' ' + fs.readFileSync(path.join(procRoot, String(pid), 'cmdline'), 'utf8').replace(/\0/g, ' ') + ' ').includes(without); } catch { return false; } };
    while (q.length) { const x = q.shift(); if (seen.has(x)) continue; seen.add(x); const y = st(x); if (y && y.state !== 'Z' && kept(x)) rows.push({ pid: x, comm: y.comm }); for (const c of kidsOf(x)) q.push(c); }
  }
  paced.set(key, Date.now());
  return rows;
}

/** THE ONE SINGLE-IDENTITY ENVIRONMENT READ (主开发 r8647 / r8655): a leg's measure of ONE process of the run's own — a process the
 *  caller holds by a record or by the driver's own word under the run's root, handed as its pid AND start — and only the NAMED parts
 *  of its environment: `values` (those keys' values), `has` (whether those keys stand) and `prefix` (the NAMES of the keys that begin
 *  with it, never their values). Its start is read before AND after the read: a process gone or of another start between the two
 *  answers nothing. Nothing else of the environment leaves it, and nothing it returns carries a start (it feeds no signal). `what`
 *  names the measure: test-pid-identity's census counts every call by that name against the ruled ones. → { ok: true, values, has,
 *  prefixed } | { ok: false, why } */
export function ownEnvOf(id, { what, values = [], has = [], prefix = null, procRoot = '/proc', ...opts } = {}) {
  if (!what || typeof what !== 'string') { const e = new Error('keeper-record-ends: ownEnvOf needs the name of the measure (what)'); e.code = 'unnamed-measure'; throw e; }
  const o = optsOf(opts);
  if (!id || !(Number(id.pid) > 1) || id.starttime == null || String(id.starttime) === '') return { ok: false, why: `${what}: no identity with its start — nothing read` };
  if (!sameIn(o.proc, id)) return { ok: false, why: `${what}: not that process before the read (gone, or another start)` };
  let raw = null; try { raw = o.read(path.join(procRoot, String(id.pid), 'environ')); } catch (e) { return { ok: false, why: `${what}: unreadable (${(e && e.code) || 'error'})` }; }
  if (!sameIn(o.proc, id)) return { ok: false, why: `${what}: not that process after the read (gone, or another start)` };
  const kv = String(raw).split('\0').filter(Boolean), at = (k) => kv.find((x) => x.startsWith(k + '='));
  const out = { ok: true, values: {}, has: {}, prefixed: [] };
  for (const k of values) { const x = at(k); out.values[k] = x == null ? null : x.slice(k.length + 1); }
  for (const k of has) out.has[k] = at(k) != null;
  if (prefix) out.prefixed = kv.filter((x) => x.startsWith(prefix)).map((x) => x.split('=')[0]).sort();
  return out;
}

/** THE SIGNAL ROAD (主开发 r8537): SIGINT, SIGTERM and SIGHUP run the suite's SAME end (`endAll`, synchronous) once, under the shared
 *  signal deadline (signalRoad: every grace inside it), print its verdict line, and exit 130 */
export function armSignalEnd(endAll, { exitCode = 130, say = (m) => { try { process.stdout.write(m + '\n'); } catch { } } } = {}) {
  let ran = false;
  const on = (sig) => {
    if (ran) return; ran = true;
    try { signalRoad(); } catch { /* the road is the shared module's */ }
    let r = null; try { r = endAll(); } catch (e) { say(`the end on ${sig}: ${e && e.message}`); }
    const line = r && (r.line || (r.v && r.v.line));
    if (line) say(`the end on ${sig}: ${line}`);
    process.exit(exitCode);
  };
  for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => on(sig));
}

/** 主开发 r11195: THE DRIVER's OWN ANSWER for each daemon the record reader judged gone — its one launch-free question (askDriverDaemon)
 *  in THAT record's own socket folder, under its namespace (the record's; its daemon's session is the namespace). An answer read that
 *  names no daemon is counted; one that names a daemon under the run's roots is HELD (and ended with the rest), one elsewhere is counted
 *  as naming one; no answer is counted as not answered. A record with no folder or no namespace cannot be asked: not answered.
 *  Call it after holdBrowserRecords, before endHeld. → held.ev */
export function askGoneRecords(held, { bin, env = {}, roots, timeoutMs = 3000, ...opts } = {}) {
  const ev = held.ev || (held.ev = { read: 0, daemons: 0, unjudged: 0, gone: [], answeredNone: 0, answeredSome: 0, unanswered: 0 });
  for (const g of ev.gone) {
    const root = g.socketDir && g.ns ? driverSocketRoot(g.socketDir, g.ns) : null;
    if (!root) { ev.unanswered++; held.leave(`the recorded session of ${g.profileId}: no socket folder or namespace in its record — the driver could not be asked`, { pid: g.pid, profileId: g.profileId }); continue; }
    const saw = {}, before = held.ids.size;
    askDriverDaemon(held, { ...opts, bin, env: { ...env, AGENT_BROWSER_SOCKET_DIR: root, AGENT_BROWSER_NAMESPACE: g.ns, AGENT_BROWSER_SESSION: g.ns }, roots, timeoutMs, what: `the recorded session ${g.ns} of ${g.profileId}`, saw });
    if (!saw.answered) ev.unanswered++;
    else if (saw.active || held.ids.size > before) ev.answeredSome++;
    else ev.answeredNone++;
  }
  return ev;
}
/** 主开发 r11195: is the evidence a CLEAN END — the records read and holding at least one daemon with its start, every one judged no
 *  longer its recorded process, and the driver's own answer read for each, naming no daemon? → { clean, why } */
export function cleanEndOf(e) {
  const x = e && typeof e === 'object' ? e : {};
  if (!(x.read > 0)) return { clean: false, why: 'no record of the run was read' };
  if (x.unjudged > 0) return { clean: false, why: `${x.unjudged} record(s) could not be judged` };
  if (!(Array.isArray(x.gone) && x.gone.length > 0)) return { clean: false, why: 'the records held no daemon with its start' };
  if (x.unanswered > 0) return { clean: false, why: `the driver did not answer for ${x.unanswered} recorded session(s)` };
  if (x.answeredSome > 0) return { clean: false, why: `the driver's answer named a daemon for ${x.answeredSome} recorded session(s)` };
  return { clean: true, why: '' };
}
/** THE VERDICT's COUNT (主开发 r8537): what the run named is judged (M above nought red); a run that named NOTHING while a real driver
 *  ran is red too (a hold that failed is no green) — UNLESS (主开发 r11195) it hands the end's evidence of a CLEAN END (cleanEndOf: the
 *  product ended what the run started, said with its counts); one that ran no driver says it. → { judged, pass, text } */
export function verdictJudged(v, { ranDriver = false, evidence = null } = {}) {
  const sh = Number(v.shared) || 0;   // 主开发 r9806 (2): an entry the run made under the machine's shared short socket folder is a CROSS
  if (v.named > 0 || v.left > 0 || sh > 0) return { judged: true, pass: v.standing.length === 0 && !(v.left > 0) && sh === 0, text: `THE END's OWN VERDICT (B-1279, 主开发 r8222${v.left > 0 ? ' / r9727: a daemon it named and LEFT still stands' : ''}${sh > 0 ? ' / r9806 / r9818: the run made an entry under the machine\'s shared short socket folder, or a socket file of it still stands under its own' : ''}): ${v.line}` };
  if (ranDriver) {
    const c = evidence ? cleanEndOf(evidence) : null;
    if (c && c.clean) return { judged: true, pass: true, text: `THE END's OWN VERDICT (B-1279, 主开发 r8537 / r11195): ${v.line} — the product ended what the run started: ${evidence.gone.length} recorded daemon(s) read, each no longer its recorded process, and the driver's own answer for each of their sessions names no daemon (${evidence.answeredNone} answered)` };
    return { judged: true, pass: false, text: `THE END's OWN VERDICT (B-1279, 主开发 r8537${c ? ' / r11195' : ''}): ${v.line} — it named NOTHING while a real driver ran${c ? ` (${c.why})` : ''}` };
  }
  return { judged: false, pass: true, text: 'the end: the run named no process (no real driver ran), so its verdict is said and not counted' };
}

/** The keeper census's own environment names (src/browser-facts.js DAEMON_ENV; test-pid-identity pins the two equal) */
export const DAEMON_ENV_NAMES = Object.freeze(['AGENT_BROWSER_DAEMON', 'AGENT_BROWSER_CONFIG', 'AGENT_BROWSER_SESSION', 'AGENT_BROWSER_NAMESPACE', 'AGENT_BROWSER_CDP', 'XAUTHORITY']);   // B-346d r9766 (a): the namespace with the session, as the product's
/** THE RUN's OWN PROCESS TABLE (主开发 r8939 (4)): handed as a keeper's daemonTable seam, or read as a leg's census rows — never the
 *  machine's listing. One row for each process the held set holds that is still that identity (its start read before and after its
 *  command line): its argv, its parent and start, when it started; and, for a driver's own process only, the named entries of its
 *  environment, read through the one single-identity reader. A stranger's command line and environment are never opened.
 *  → async () => [{ pid, ppid, starttime, startedAt, argv, env? }] (the shape of the product's daemon rows) */
export function heldTable(held, { names = DAEMON_ENV_NAMES, procRoot = '/proc', ...opts } = {}) {
  const o = optsOf(opts);
  return async () => {
    let up = 0; try { up = Number(String(o.read(path.join(procRoot, 'uptime'))).split(' ')[0]) || 0; } catch { up = 0; }
    const at = Date.now(), rows = [];
    for (const id of [...held.ids.values()]) {
      if (!sameIn(o.proc, id)) continue;
      let argv = null; try { argv = String(o.read(path.join(procRoot, String(id.pid), 'cmdline'))).replace(/\0+$/, '').split('\0'); } catch { argv = null; }
      if (!argv || !sameIn(o.proc, id)) continue;
      const st = Number(id.starttime);
      const row = { pid: Number(id.pid), ppid: Number(o.proc.ppid(id.pid)) || 0, starttime: Number.isFinite(st) ? st : null, startedAt: Number.isFinite(st) && up ? at - Math.max(0, up - st / 100) * 1000 : 0, argv };
      if (/agent-browser/.test(String(argv[0] || '').split('/').pop())) {
        const e = ownEnvOf(id, { what: "the run's own table: a held driver's row", values: names, procRoot, ...opts });
        row.env = e.ok ? Object.fromEntries(Object.entries(e.values).filter(([, v]) => v != null)) : {};
      }
      rows.push(row);
    }
    return rows;
  };
}

/** THE ROAD NAMED AT START (主开发 r8789): a suite names, BEFORE any browser starts, the PRODUCT's own closing road that ends every
 *  browser it starts — above all one whose daemon keeps its socket OUTSIDE the run's roots (the product's short shared folder under
 *  the temp folder), which no identity end of the run may signal and nothing may remove by its path. No words: it throws, so the
 *  suite is red before any browser starts. `ran()` marks the road run (its stops awaited, each under its bound); the verdict then
 *  counts as standing every daemon left with its socket outside the run's roots while the named road never ran. → { name, ran, runs } */
export function nameRoad(held, road) {
  if (!road || typeof road !== 'string' || !road.trim()) { const e = new Error('keeper-record-ends: a suite starts with no product road named to end the browsers it will start'); e.code = 'no-road'; throw e; }
  held.road = { name: road, runs: 0 };
  return { name: road, ran() { held.road.runs++; }, get runs() { return held.road.runs; } };
}

/** r9727 (主开发, row 2783): a daemon the end named and LEFT, looked at again at the verdict's read — its number and its start, read only (a
 *  left entry with no start: a live process of its number counts, since nothing proves it gone) */
const leftStands = (P, x) => { const pid = Number(x.pid); if (!(pid > 1)) return false; if (x.starttime != null && String(x.starttime) !== '') return sameIn(P, { pid, starttime: String(x.starttime) }); return !!P.idOf(pid); };
/** THE SUITE's OWN VERDICT of its end: what the run named, what of it still stands, and (r9727) each daemon the end named and left —
 *  gone (said) or still standing (counted, red) — the product road named at start said beside it */
export function verdict(held) {
  const P = held.proc || REAL_PROC, st = held.standing();
  // r9727 (主开发): THE VERDICT COUNTS WHAT STANDS, WHOEVER WAS MEANT TO END IT. A daemon the end named and left (its socket folder outside
  // the run's roots) is looked at again here: STILL STANDING ⇒ counted, and the verdict is red by its name — also where the product's road
  // ran (the road did not end it: a stop that says stopped while a daemon stands is the row's find); GONE ⇒ said as ended (by the road or
  // by itself), not counted. Two counts in the line; only the second makes it red. (r8789's road stays the end's law of who SIGNALS.)
  const outside = (held.left || []).filter((x) => /socket folder .* (?:is not under |is gone )/.test(String(x.why || '')));   // r10087: a gone folder's daemon is looked at again too
  const leftNow = outside.map((x) => ({ ...x, stands: leftStands(P, x) }));
  const leftStanding = leftNow.filter((x) => x.stands), leftGone = leftNow.filter((x) => !x.stands);
  const road = held.road ? `; the product road named at start: ${held.road.name} (run ${held.road.runs} time(s))` : '';
  // 主开发 r9806 (2): THE SHARED SHORT SOCKET FOLDER, judged by the run's OWN profile ids (r9809 (3)) — each entry of theirs there is a CROSS
  const ownIds = new Set([...(held.own || []), ...(held.left || []).map((x) => x && x.profileId).filter(Boolean)]);
  const sh = held.shared ? sharedSocketEntries({ ...held.shared, own: ownIds }) : null;
  // 主开发 r9818 (4): a socket of the run still standing under the run's OWN socket folder is a cross (the folder is then left, named)
  const rb = held.shared ? (held.shared.runBase !== undefined ? held.shared.runBase : runSocketBaseMade()) : null, rbs = rb ? socketsUnder(rb) : [];
  // r9806 (2): it NAMES what it counts — a run with nothing of its own there leaves its line as it was (only a folder it could not read is said)
  const sharedWords = !sh || (!sh.own.length && (sh.read === 'read' || sh.read === 'absent')) ? '' : sh.own.length ? `; MADE UNDER THE MACHINE's SHARED SHORT SOCKET FOLDER ${sh.dir} (主开发 r9806: a start of the run fell back to it): ${sh.own.length} — ${sh.own.join(', ')}`
    : `; the machine's shared short socket folder ${sh.dir}: none of the run's ${sh.ids} profile id(s) there${sh.read === 'read' ? '' : ` (${sh.read})`}`;
  const baseWords = !rb ? '' : rbs.length ? `; A SOCKET FILE STANDS UNDER THE RUN's OWN SOCKET FOLDER ${rb} (主开发 r9818 / r9983 (d): a file's presence, not a listener — the folder is left): ${rbs.length} — ${rbs.slice(0, 5).map((x) => path.relative(rb, x)).join(', ')}` : '';
  const leftWords = leftNow.length ? `; named and LEFT by the end (its socket folder outside the run's roots): ${leftNow.length} — gone since: ${leftGone.length}; STILL STANDING: ${leftStanding.length}${leftStanding.length ? ' — ' + leftStanding.map((x) => String(x.pid)).join(', ') : ''}` : '';
  return { named: held.ids.size, standing: st, outside: outside.length, left: leftStanding.length, leftGone: leftGone.length, shared: (sh ? sh.own.length : 0) + rbs.length, sharedDir: sh ? sh.dir : null, runBase: rb, runBaseSockets: rbs.length, line: `the run named ${held.ids.size}; standing after its end: ${st.length}${st.length ? ' — ' + st.map((i) => `${i.pid} (${i.kind})`).join(', ') : ''}${road}${leftWords}${sharedWords}${baseWords}` };
}

/** the first reader alone, ended: what the suite's own browser keeper recorded under `roots` → { signalled, hard, left } */
export function endKeeperRecords(roots, dataDirs, opts = {}) {
  const held = createHeld(opts); holdBrowserRecords(held, roots, dataDirs, opts);
  const r = endHeld(held, opts); return { signalled: r.signalled, hard: r.hard, left: held.left };
}
