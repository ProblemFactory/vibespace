#!/usr/bin/env node
// ROW B-ee63 (lane bl-jobs; 主开发 r6546 / r6548): THE SNAP-HOME SUITE's TEARDOWN and THE REAPER's COUNT — PURE over stand-ins,
// never the real process table or the real mount table, NO MOUNT AND NO UNMOUNT (the heavy part is scripts/test-desktop-app-snap.mjs
// itself, the integrator's box row). Each law with its RED (an anchored mutant copy of the helper, or of the suite's text):
//   §1 the session ITS OWN SPAWN made, by its stat's SESSION FIELD alone (RED: by the parent link; by a name)
//   §2 the order: TERM every member by identity, a bounded wait on their end as a fact, KILL by identity only what stands (RED: KILL first)
//   §3 the KNOWN points (two a home, by construction), each asked ONCE, NEVER lazily; «not mounted» silent, «busy» said and its
//      home left (RED: a lazy unmount; a point outside the run's homes; a point chosen by reading a mount table)
//   §4 the reaper COUNTS and NAMES leftover snap-home mounts from the mount-table TEXT it is handed, and unmounts nothing (RED: any fuse mount counted)
//   §5 the suite's wiring: its cleanup in that order, no environ sweep, no bare-number signal, no mount-table read (RED: the order swapped)
//   §6 the debug copy left the tree, and nothing names it
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import './scratch.mjs';
import { checker } from './lib/check.mjs';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import * as E from './lib/ends-by-identity.mjs';
import * as T from './lib/snap-teardown.mjs';
import * as SW from './scratch-sweep.mjs';
import { HANG_KILL_MS } from './hang-report.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const MC = mutantCopies('snap-home-teardown', ROOT);
const TSRC = read('scripts/lib/snap-teardown.mjs'), SWSRC = read('scripts/scratch-sweep.mjs'), SNAP = read('scripts/test-desktop-app-snap.mjs');
const mutantOf = async (rel, src, tag) => import(pathToFileURL(MC.write(rel, src, tag)).href);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// a stand-in process table: pid → stat text (comm may hold ') ' — the field count starts after the LAST ')')
const stat = (pid, comm, ppid, pgrp, sid, start) => `${pid} (${comm}) S ${ppid} ${pgrp} ${sid} 0 -1 4194560 0 0 0 0 0 0 0 0 20 0 1 0 ${start} 0 0`;
const TABLE = {
  777: stat(777, 'dbus-run-session', 1, 777, 777, 5000),          // the session leader: the suite's own detached spawn
  778: stat(778, 'dbus-daemon', 777, 777, 777, 5001),
  779: stat(779, 'node', 777, 777, 777, 5002),
  780: stat(780, 'xdg-document-portal', 778, 777, 777, 5003),
  781: stat(781, 'gvfsd-fuse', 778, 777, 777, 5004),
  782: stat(782, 'a b) S 1 2 (x', 778, 777, 777, 5005),          // a comm holding ") ": still read by its last ')'
  790: stat(790, 'gvfsd-fuse', 778, 790, 790, 5010),              // a child that LEFT the session (its own setsid): its parent is ours
  900: stat(900, 'xdg-document-portal', 1, 900, 900, 4000),       // the desktop's own portal: the same name, another session
};
const scanOf = (table) => (judge) => Object.keys(table).map(Number).filter((pid) => judge(pid)).map((pid) => ({ pid, starttime: Number(table[pid].slice(table[pid].lastIndexOf(')') + 2).split(' ')[19]) }));
const readOf = (table) => (pid) => { if (!table[pid]) throw new Error('ENOENT'); return table[pid]; };

console.log('§1 the session its own spawn made — by its stat\'s SESSION FIELD alone');
{
  ok(T.sessionOfStat(TABLE[782]) === 777 && T.sessionOfStat(TABLE[790]) === 790 && T.sessionOfStat('garbage') === null, 'sessionOfStat reads the field after the LAST \')\' (a comm holding ") " too)');
  const m = T.sessionMembers(777, { scan: scanOf(TABLE), readStat: readOf(TABLE) }).map((x) => x.pid).sort((a, b) => a - b);
  ok(same(m, [777, 778, 779, 780, 781, 782]), `the members of session 777 are exactly its six — the child that left the session (790) and the desktop's own portal of the same name (900) are not (${m.join(' ')})`, m);
  ok(T.sessionMembers(777, { scan: scanOf(TABLE), readStat: readOf(TABLE) }).every((x) => Number.isInteger(x.starttime) && x.starttime > 0), 'each member is an IDENTITY (its pid AND its start), as the kill law signals it');
  ok(T.sessionMembers(0).length === 0 && T.sessionMembers(1).length === 0, 'no session for a pid of 0 or 1 (never the init\'s)');
  const byParent = await mutantOf('scripts/lib/snap-teardown.mjs', anchored(TSRC, "const n = Number(s.slice(i + 2).split(' ')[3]);", "const n = Number(s.slice(i + 2).split(' ')[1]);", 'the session read off the parent link'), 'red-parent');
  const mp = byParent.sessionMembers(777, { scan: scanOf(TABLE), readStat: readOf(TABLE) }).map((x) => x.pid);
  ok(mp.includes(790) || !mp.includes(777), `RED (by the parent link): the child that LEFT the session is signalled, or the leader is missed (${mp.join(' ')})`, mp);
  const byName = await mutantOf('scripts/lib/snap-teardown.mjs', anchored(TSRC, 'return sessionOfStat(st) === Number(sid);', "return /portal|gvfs|dbus/.test(st);", 'the members chosen by a name'), 'red-name');
  const mn = byName.sessionMembers(777, { scan: scanOf(TABLE), readStat: readOf(TABLE) }).map((x) => x.pid);
  ok(mn.includes(900), `RED (by a name): the desktop's own portal in another session is signalled (${mn.join(' ')})`, mn);
}


console.log('§1b (主开发 r6616 F1 / F2) — a session\'s ANCHOR is an identity too; every own session in ONE scan');
{
  ok(T.anchorVerdict({ pid: 777, starttime: 5000 }, { pid: 777, starttime: 5000 }) === 'ours' && T.anchorVerdict({ pid: 777, starttime: 5000 }, null) === 'ours' && T.anchorVerdict({ pid: 777, starttime: 5000 }, { pid: 777, starttime: 9999 }) === 'recycled' && T.anchorVerdict({ pid: 777 }, null) === 'unknown' && T.anchorVerdict(null, null) === 'unknown', 'the anchor: the same start or gone ⇒ ours; another start ⇒ recycled; no start recorded ⇒ unknown');
  // a RECYCLED leader: pid 777 now names a process of ANOTHER start (9999), and its session holds strangers
  const STRANGE = { 777: stat(777, 'someone', 1, 777, 777, 9999), 801: stat(801, 'someone-else', 777, 777, 777, 9100), 802: stat(802, 'xdg-document-portal', 801, 777, 777, 9101) };
  const sig = [], end = (m, sg) => { sig.push(`${sg}:${m.pid}`); return { ok: true, target: m.pid }; };
  const idNow = (pid) => (STRANGE[pid] ? { pid, starttime: Number(STRANGE[pid].slice(STRANGE[pid].lastIndexOf(')') + 2).split(' ')[19]) } : null);
  const r = T.endOwnSessions([{ pid: 777, starttime: 5000 }], { idNow, scan: scanOf(STRANGE), readStat: readOf(STRANGE), end, alive: () => false, sleep: () => { }, now: () => 0 });
  ok(sig.length === 0 && r.skipped.length === 1 && /another start — not ours, nothing in it signalled/.test(r.skipped[0].why), `a recycled leader whose session holds strangers: NONE signalled, one line says why («${r.skipped[0] && r.skipped[0].why}»)`, { sig, r });
  const old = []; T.endSession(T.sessionMembers(777, { scan: scanOf(STRANGE), readStat: readOf(STRANGE) }), { end: (m, sg) => { old.push(`${sg}:${m.pid}`); return { ok: true }; }, alive: () => false, sleep: () => { }, now: () => 0 });
  ok(old.some((x) => /:80[12]$/.test(x)), `RED (the release's form of this unit, the session by its id alone — a3f7ec33b): the strangers ARE signalled (${old.join(' ')})`, old);
  // the leader GONE: the members still carrying its id are ours (the kernel keeps the number while any process holds it)
  const GONE = { 778: stat(778, 'dbus-daemon', 1, 777, 777, 5001), 780: stat(780, 'xdg-document-portal', 778, 777, 777, 5003) };
  const sg2 = []; T.endOwnSessions([{ pid: 777, starttime: 5000 }], { idNow: () => null, scan: scanOf(GONE), readStat: readOf(GONE), end: (m, sg) => { sg2.push(`${sg}:${m.pid}`); return { ok: true }; }, alive: () => false, sleep: () => { }, now: () => 0 });
  ok(sg2.join(' ') === 'SIGTERM:778 SIGTERM:780', `a leader gone: its session's members are still ours, TERMed by identity (${sg2.join(' ')})`, sg2);
  ok(T.endOwnSessions([{ pid: 777 }], { idNow: () => null, scan: scanOf(GONE), readStat: readOf(GONE), end: () => ({ ok: true }), alive: () => false, sleep: () => { }, now: () => 0 }).skipped.length === 1, 'a leader with no identity recorded: its session is not signalled, said');
  // F2: the bus's session AND a recorded app's (its session id its recorded pid) in ONE scan; a recorded part that leads no
  // session joins as itself; a recorded part whose pid now names another start does not
  const TWO = { ...TABLE, 850: stat(850, 'xterm', 1, 850, 850, 6000), 851: stat(851, 'xterm-child', 850, 850, 850, 6001), 860: stat(860, 'Xvfb', 1, 860, 777, 6100) };
  let scans = 0; const scanTwo = (judge) => { scans++; return scanOf(TWO)(judge); };
  const sg3 = []; const idTwo = (pid) => (TWO[pid] ? { pid, starttime: Number(TWO[pid].slice(TWO[pid].lastIndexOf(')') + 2).split(' ')[19]) } : null);
  const r3 = T.endOwnSessions([{ pid: 777, starttime: 5000 }, { pid: 850, starttime: 6000 }], { extra: [{ pid: 860, starttime: 6100 }, { pid: 851, starttime: 1 }], idNow: idTwo, scan: scanTwo, readStat: readOf(TWO), end: (m, sg) => { sg3.push(`${sg}:${m.pid}`); return { ok: true }; }, alive: () => false, sleep: () => { }, now: () => 0 });
  const termed = r3.termed.map((m) => m.pid).sort((a, b) => a - b);
  ok(scans === 1 && JSON.stringify(termed) === JSON.stringify([777, 778, 779, 780, 781, 782, 850, 851, 860]), `the bus's session and the app's own (850 and its child 851) in ONE scan (${scans}); the recorded part 860, in the bus's session already, once; nothing twice (${termed.join(' ')})`, termed);
}

console.log('§2 the order — TERM every member by identity, a bounded wait on their end as a fact, KILL by identity only what stands');
{
  const scene = (Mod, { endsOnTerm = [777, 778, 779, 780], endsLate = { 781: 3 }, recycled = [] } = {}) => {
    const log = [], alive = new Set([777, 778, 779, 780, 781, 782]); let clock = 0, steps = 0;
    const members = [777, 778, 779, 780, 781, 782].map((pid) => ({ pid, starttime: 5000 + pid - 777 }));
    const end = (m, sig) => { if (recycled.includes(m.pid)) return { ok: false, why: 'pid-recycled' }; if (!alive.has(m.pid)) return { ok: false, why: 'gone' }; log.push(`${sig}:${m.pid}`); if (sig === 'SIGKILL' || endsOnTerm.includes(m.pid)) alive.delete(m.pid); return { ok: true, target: m.pid }; };
    const r = Mod.endSession(members, { end, alive: (m) => alive.has(m.pid) && !recycled.includes(m.pid), sleep: (ms) => { clock += ms; steps++; for (const [p, n] of Object.entries(endsLate)) if (steps >= n) alive.delete(Number(p)); }, now: () => clock, boundMs: 400, stepMs: 50 });
    return { r, log, clock, alive };
  };
  const s = scene(T);
  const firstKill = s.log.findIndex((l) => l.startsWith('SIGKILL')), lastTerm = s.log.map((l) => l.startsWith('SIGTERM')).lastIndexOf(true);
  ok(s.r.termed.length === 6 && lastTerm < firstKill && same(s.log.filter((l) => l.startsWith('SIGKILL')), ['SIGKILL:782']), `every member TERMed first; the one that ended late (781, after its third look) was waited for, never KILLed; only the one that stood (782) KILLed (${s.log.join(' ')})`, s.log);
  ok(s.clock <= 400 && s.r.stood.map((m) => m.pid).join() === '782', `the wait is BOUNDED (${s.clock} ms of the 400 ms bound) and on the fact — each identity read again`, { clock: s.clock, stood: s.r.stood });
  const rc = scene(T, { recycled: [779] });
  ok(!rc.log.some((l) => /:779$/.test(l)), 'a member whose pid now names another start is never signalled — neither TERM nor KILL (the identity read again at the signal)', rc.log);
  // F3: a member that stood at the end of TERM's bound and was then KILLed is «killed», NOT «alive after KILL»; one read alive
  // after the KILL's own wait is «survived»
  const w = (() => { const alive = new Set([1, 2]), log = []; let clock = 0; const members = [{ pid: 1, starttime: 1 }, { pid: 2, starttime: 2 }];
    const r = T.endSession(members, { end: (m, sg) => { log.push(`${sg}:${m.pid}`); if (sg === 'SIGKILL' && m.pid === 1) alive.delete(1); return { ok: true }; }, alive: (m) => alive.has(m.pid), sleep: (ms) => { clock += ms; }, now: () => clock, boundMs: 200, killWaitMs: 100, stepMs: 50 });
    return { r, clock }; })();
  ok(w.r.killed.map((m) => m.pid).join() === '1,2' && w.r.survived.map((m) => m.pid).join() === '2', `F3: both stood at the bound and were KILLed; only the one READ alive after the KILL's wait is «survived» (${w.r.survived.map((m) => m.pid).join()})`, w.r);
  const killFirst = await mutantOf('scripts/lib/snap-teardown.mjs', anchored(TSRC, "const termed = list.filter((m) => end(m, 'SIGTERM').ok);", "const termed = list.filter((m) => end(m, 'SIGKILL').ok);", 'KILL first'), 'red-killfirst');
  const kf = scene(killFirst);
  ok(kf.log.length > 0 && kf.log[0].startsWith('SIGKILL') && !kf.log.some((l) => l.startsWith('SIGTERM')), `RED (KILL first): no member had its TERM — the FUSE daemons never unmount themselves (${kf.log.slice(0, 3).join(' ')} …)`, kf.log);
}

console.log('§3 the KNOWN points — two a home by construction, each asked ONCE, NEVER lazily, its reply read');
{
  const H1 = '/tmp/vs-deskapp-snap-home-4242', H2 = '/tmp/vs-deskapp-snap-ctl-home-4242';
  ok(same(T.knownPoints(H1), [H1 + '/run/doc', H1 + '/run/gvfs']), 'a home\'s two points: <home>/run/doc (the document portal\'s) and <home>/run/gvfs (the files service\'s)');
  const replies = { [H1 + '/run/doc']: { status: 0, stderr: '' }, [H1 + '/run/gvfs']: { status: 1, stderr: `fusermount3: entry for ${H1}/run/gvfs not found in /etc/mtab` }, [H2 + '/run/doc']: { status: 1, stderr: `fusermount3: failed to unmount ${H2}/run/doc: Device or resource busy` }, [H2 + '/run/gvfs']: { status: 1, stderr: `fusermount3: failed to unmount ${H2}/run/gvfs: Invalid argument` } };
  // EVERY run below is a STAND-IN: no leg of this suite asks a real unmount program
  const asker = () => { const calls = []; return { calls, run: (prog, argv) => { calls.push([prog, ...argv]); return replies[argv[argv.length - 1]] || { status: 1, stderr: 'not found in /etc/mtab' }; } }; };
  const a1 = asker(), u = T.unmountKnown([H1, H2], { program: '/usr/bin/fusermount3', run: a1.run });
  ok(same(a1.calls.map((c) => c[c.length - 1]), [...T.knownPoints(H1), ...T.knownPoints(H2)]) && a1.calls.every((c) => c.length === 3 && c[1] === '-u'), 'each home\'s two known points asked, each ONCE, with «-u» alone (never lazy), nothing else', a1.calls);
  ok(same(u.asked.map((a) => a.verdict), ['unmounted', 'not-mounted', 'busy', 'not-mounted']) && same(u.left, [H2]) && u.lines.length === 1 && u.lines[0].includes(H2 + '/run/doc') && /busy/.test(u.lines[0]), `«not mounted» is SILENT; «busy» is said by name and its home LEFT (${u.lines.join(' | ')})`, u);
  const a0 = asker(), n0 = T.unmountKnown([H1], { program: null, run: a0.run });
  ok(n0.lines.length === 1 && a0.calls.length === 0, 'no unmount program: nothing asked, one line says so (the scratch closer leaves a home that holds a mount)', n0);
  const a5 = asker(); const u5 = T.unmountKnown(['run/home', '-z', '', '--', 'vs-deskapp-snap-home-1'], { program: '/usr/bin/fusermount3', run: a5.run });
  ok(a5.calls.length === 0 && u5.asked.length === 0, 'F5: a home that is not absolute or begins with a dash asks NOTHING (never a point the program could read as an option)', a5.calls);
  ok(T.hookWorstMs(2) <= HANG_KILL_MS && T.hookWorstMs(2) === T.TERM_BOUND_MS + T.KILL_WAIT_MS + 4 * T.UNMOUNT_BOUND_MS && /timeout: UNMOUNT_BOUND_MS/.test(TSRC), `F4: the hook's worst time for the suite's two homes — TERM ${T.TERM_BOUND_MS} + the KILL's wait ${T.KILL_WAIT_MS} + 4 × the unmount's ${T.UNMOUNT_BOUND_MS} = ${T.hookWorstMs(2)} ms — fits the gate's grace between its TERM and its KILL (${HANG_KILL_MS} ms, scripts/hang-report.mjs)`);
  ok(T.unmountVerdict({ error: Object.assign(new Error('x'), { code: 'ETIMEDOUT' }) }).verdict === 'failed' && T.unmountVerdict({ status: 1, stderr: 'odd' }).verdict === 'failed', 'a reply it cannot read is «failed», said — never silent');
  ok(!/mountinfo|\/proc\/self\/mounts|['"]-z['"]|umount -l/.test(TSRC), 'the helper reads no mount table and has no lazy unmount (its text names neither)');
  const lazy = await mutantOf('scripts/lib/snap-teardown.mjs', anchored(TSRC, "export const unmountArgv = (point) => ['-u', point];", "export const unmountArgv = (point) => ['-u', '-z', point];", 'a lazy unmount'), 'red-lazy');
  const a2 = asker(); lazy.unmountKnown([H1], { program: '/usr/bin/fusermount3', run: a2.run });
  ok(a2.calls.some((c) => c.includes('-z')), `RED (a lazy unmount): the copy asks ${JSON.stringify(a2.calls[0])}`, a2.calls);
  const outside = await mutantOf('scripts/lib/snap-teardown.mjs', anchored(TSRC, "export const knownPoints = (home) => [path.join(home, 'run', 'doc'), path.join(home, 'run', 'gvfs')];", "export const knownPoints = (home) => [path.join(home, 'run', 'doc'), path.join(home, 'run', 'gvfs'), path.join(path.dirname(home), 'run', 'doc')];", 'a point outside the run\'s homes'), 'red-outside');
  const a3 = asker(); outside.unmountKnown([H1], { program: '/usr/bin/fusermount3', run: a3.run });
  ok(a3.calls.some((c) => !c[c.length - 1].startsWith(H1 + '/')), `RED (a point outside the run's homes): ${(a3.calls.find((c) => !c[c.length - 1].startsWith(H1 + '/')) || [])[2]} is asked`, a3.calls);
  // the mutant reads a STAND-IN mount table file (never the real one) — the red is the choice of points by a table
  const tableDir = scratch('snap-teardown-table'); fs.mkdirSync(tableDir, { recursive: true });
  const tableFile = path.join(tableDir, 'mountinfo');
  fs.writeFileSync(tableFile, ['201 25 0:61 / /run/user/1000/doc rw - fuse.portal portal rw', '202 25 0:62 / /mnt/data rw - fuse.rclone remote: rw'].join('\n') + '\n');
  const fromTable = await mutantOf('scripts/lib/snap-teardown.mjs', anchored(TSRC, "export const knownPoints = (home) => [path.join(home, 'run', 'doc'), path.join(home, 'run', 'gvfs')];", `export const knownPoints = (home) => { let t = ''; try { t = fs.readFileSync(${JSON.stringify(tableFile)}, 'utf8'); } catch { } return t.split('\\n').map((l) => l.split(' ')[4]).filter((p) => p && p.startsWith('/')); };`, 'the points chosen by reading a mount table'), 'red-table');
  const a4 = asker(); fromTable.unmountKnown([H1], { program: '/usr/bin/fusermount3', run: a4.run });
  ok(a4.calls.length > 0 && a4.calls.every((c) => !c[c.length - 1].startsWith(H1 + '/')), `RED (the points read from a mount table): the table's points are asked, not the run's two (${a4.calls.map((c) => c[2]).join(', ')})`, a4.calls);
}

console.log('§4 the reaper COUNTS and NAMES leftover snap-home mounts from the mount-table TEXT it is handed — it unmounts nothing');
{
  const mi = [
    '101 25 0:51 / /tmp/vs-deskapp-snap-home-4242/run/doc rw,nosuid,nodev - fuse.portal portal rw,user_id=1000',
    '102 25 0:52 / /tmp/vs-deskapp-snap-home-4242/run/gvfs rw,nosuid,nodev - fuse.gvfsd-fuse gvfsd-fuse rw,user_id=1000',
    '103 25 0:53 / /tmp/vs-deskapp-snap-ctl-home-4242/run/doc rw - fuse.portal portal rw',
    '104 25 0:54 / /tmp/vs-deskapp-snap-ctl-home-4242/run/gvfs rw - fuse.gvfsd-fuse gvfsd-fuse rw',
    '105 25 0:55 / /run/user/1000/doc rw - fuse.portal portal rw',
    '106 25 0:56 / /tmp/vs-other-home-1/run/doc rw - fuse.portal portal rw',
    '107 25 0:57 / /mnt/data rw - fuse.rclone remote: rw',
    '108 25 0:58 / /tmp/vs-deskapp-snap-home-77/run/doc\\040x rw - fuse.portal portal rw',
  ].join('\n');
  const rows = SW.snapHomeMounts(mi, { roots: ['/tmp'] });
  ok(same(rows.map((r) => r.point), ['/tmp/vs-deskapp-snap-home-4242/run/doc', '/tmp/vs-deskapp-snap-home-4242/run/gvfs', '/tmp/vs-deskapp-snap-ctl-home-4242/run/doc', '/tmp/vs-deskapp-snap-ctl-home-4242/run/gvfs']), `exactly the four snap-home points — the desktop's own portal, another suite's home, a data mount and a point with an escaped name past run/doc are not (${rows.length})`, rows);
  ok(rows.every((r) => r.pid === 4242 && r.folder.startsWith('/tmp/vs-deskapp-snap')) && rows[1].fstype === 'fuse.gvfsd-fuse', 'each row names its run folder, the run\'s pid from the folder\'s name and the mount\'s type', rows[1]);
  const dir = scratch('snap-reaper'); fs.mkdirSync(dir, { recursive: true }); const lines = [];
  const res = SW.sweepScratchDirs({ mountinfo: mi.replace(/\/tmp\//g, dir + '/'), prefixes: [{ under: dir, prefix: 'vs-' }], production: [], liveRoots: [], dryRun: true, log: (l) => lines.push(l), readOwner: () => null });
  const named = lines.find((l) => /leftover snap-home mount/.test(l)) || '';
  ok(res.snapMounts.length === 4 && /4 leftover snap-home mount\(s\) in 2 run folder\(s\) — named, never unmounted by the sweep \(cleared by hand\)/.test(named) && named.includes(`${dir}/vs-deskapp-snap-home-4242/run/doc`), `the sweep's dry run COUNTS and NAMES them in one line: «${named.slice(0, 120)}…»`, lines);
  const none = []; SW.sweepScratchDirs({ prefixes: [{ under: dir, prefix: 'vs-' }], production: [], liveRoots: [], dryRun: true, log: (l) => none.push(l), readOwner: () => null });
  ok(!none.some((l) => /snap-home/.test(l)), 'no mount-table text handed ⇒ nothing counted, nothing said (the caller hands it)');
  ok(!/fusermount|\bumount\b|['"]mount['"]/.test(SWSRC), 'the sweep\'s own text holds no unmount (no tool of the gate changes the box\'s mount table by itself)');
  const anyFuse = await mutantOf('scripts/scratch-sweep.mjs', anchored(SWSRC, "const m = rel && /^(vs-deskapp-snap(?:-ctl)?-home-(\\d+))\\/run\\/(doc|gvfs)$/.exec(rel);", "const m = /^fuse/.test(fstype) && [point, point, '0'];", 'any fuse mount counted'), 'red-anyfuse');
  const ar = anyFuse.snapHomeMounts(mi, { roots: ['/tmp'] });
  ok(ar.length > 4, `RED (any fuse mount counted): the desktop's portal and a data mount named as leftovers (${ar.length})`, ar.map((r) => r.point));
  ok(/let mountinfo = null; try \{ mountinfo = fs\.readFileSync\('\/proc\/self\/mountinfo', 'utf8'\); \} catch \{ \}/.test(read('scripts/ci.mjs')) && /sweepScratchDirs\(\{ mountinfo, /.test(read('scripts/ci.mjs')), 'WIRING: the gate\'s sweep (scripts/ci.mjs sweepDirsNow) hands it the mount table\'s text');
}

console.log('§5 the suite\'s wiring — its exit hook in the ruled order; no environ sweep, no bare-number signal, no mount-table read');
{
  const body = (src) => { const i = src.indexOf('const cleanup = () => {'); return i < 0 ? '' : src.slice(i, src.indexOf('\n};\n', i)); };
  const KEYS = ['endOwnSessions([...servers.map((s) => s.lead || { pid: s.pid }), ...parts], { extra: parts })', 'left to the gate\'s reaper: the device agent', 'unmountKnown(homes)'];
  const order = (src) => { const b = body(src); return KEYS.map((k) => b.indexOf(k)); };
  const inOrder = (o) => o.every((x) => x > 0) && o[0] < o[1] && o[1] < o[2];
  const o = order(SNAP);
  ok(inOrder(o), `the hook ends its own sessions (the buses' and the recorded apps', anchored), says what it leaves to the reaper, then asks the known points (${o.join(' < ')})`, o);
  ok(/const s = spawn\(DBUS, [^\n]*\n {2}s\.lead = idOf\(s\.pid\);/.test(SNAP), 'F1: each server\'s session ANCHOR (its leader\'s pid AND start) is read right at its spawn');
  ok(!/environHas|markerSweep|\/environ/.test(SNAP), 'no environment-pattern sweep (it opened the environment of processes the suite did not make)');
  ok(!/mountinfo|\/proc\/self\/mounts/.test(SNAP), 'the suite reads no mount table (a suite that does is not run on the hub\'s box)');
  const sites = E.signalSites ? E.signalSites(SNAP).filter((s) => s.cls === 'number') : [];
  ok(sites.length === 0 && !('scripts/test-desktop-app-snap.mjs' in JSON.parse(read('scripts/fixtures/kill-law-debt.json'))), `no bare-number signal left (the kill law's census: ${sites.length}), and its debt row is gone`, sites);
  const swapped = anchored(SNAP, '  const ended = endOwnSessions(', '  { const um0 = unmountKnown(homes); void um0; }\n  const ended = endOwnSessions(', 'the known points asked before the sessions end');
  ok(!inOrder(order(swapped).map((x, k) => (k === 2 ? body(swapped).indexOf('unmountKnown(homes)') : x))), 'RED (the order swapped): a copy that asks the known points before its sessions end reads red through the SAME order check', order(swapped));
}

console.log('§6 the debug copy (scripts/dbg-int197-snap.mjs) left the tree, and nothing names it');
{
  ok(!fs.existsSync(path.join(ROOT, 'scripts/dbg-int197-snap.mjs')), 'scripts/dbg-int197-snap.mjs is gone');
  const named = [], self = fileURLToPath(import.meta.url);
  const look = (d, re) => { let es = []; try { es = fs.readdirSync(d, { withFileTypes: true }); } catch { return; } for (const e of es) { const p = path.join(d, e.name); if (e.isFile() && re.test(e.name) && p !== self && fs.readFileSync(p, 'utf8').includes('dbg-int197-snap')) named.push(path.relative(ROOT, p)); } };
  look(path.join(ROOT, 'scripts'), /\.(m?js|cjs|sh)$/); look(path.join(ROOT, 'scripts', 'lib'), /\.(m?js|cjs)$/); look(path.join(ROOT, 'scripts', 'fixtures'), /\.json$/); look(path.join(ROOT, '.github', 'workflows'), /\.ya?ml$/);
  ok(named.length === 0, `no file of scripts/ or .github/ names it (${named.length})`, named);
}
report();
