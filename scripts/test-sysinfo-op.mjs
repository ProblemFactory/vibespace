#!/usr/bin/env node
// The sysinfo device op (2.314.0, CS separation): local and remote machine
// snapshots share ONE implementation (src/sysinfo.js) — the daemon bundles it
// and runs it where the facts live. This was a missed twin-set: the local
// panel and the ssh script each interpreted "used memory" separately, and the
// interpretations DRIFTED (the false-100% incident: raw memory.current vs
// working set). Pins: (1) the op returns the module's own shape byte-
// compatible with the local read; (2) the capability gates an old daemon;
// (3) the ssh-script fallback's parse still yields the same field names. (4c) B-460d's remainder: a paired machine's
// conversation starts below its machine's agent — this real agent, the started process's niceness read from /proc.
import { endDaemonsAndWait, scratchDir, birthRecordsUnder } from './scratch.mjs';
import { idOf, endId } from './lib/ends-by-identity.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const siSrcNow = () => fs.readFileSync(path.join(REPO, 'src/sysinfo.js'), 'utf-8');   // B-6ae9: the module's text, read when a copy is made
// B-69a7 (主开发 r1056 3): the left-behind legs' DETACHED GRANDCHILDREN (a stand-in for what a tool leaves behind) are HELD by the
// identity their own parent read while it still held them (pid + start time from /proc, the boot's id), and ended at the leg's end
// through src/proc-identity.js signalIdentity — judged again at the signal — never by a pid and a name read back
const PI = require(REPO + '/src/proc-identity.js');
const HELD_KIDS = [];
const detachedHeld = (sid) => {
  const [pid, starttime] = String(execFileSync(process.execPath, ['-e', "const c = require('child_process').spawn(process.execPath, ['-e', 'setTimeout(() => {}, 30000)'], { detached: true, stdio: 'ignore', env: process.env }); c.unref(); const s = require('fs').readFileSync('/proc/' + c.pid + '/stat', 'utf8'); console.log(c.pid + ' ' + s.slice(s.lastIndexOf(')') + 2).split(' ')[19]);"], { env: { PATH: process.env.PATH, CLAUDE_WEBUI_SESSION_ID: sid } })).trim().split(' ').map(Number);
  HELD_KIDS.push({ pid, starttime, bootId: PI.bootIdOf() });
  return pid;
};
const endHeldKids = () => { for (const id of HELD_KIDS.splice(0)) PI.signalIdentity(id, 'SIGKILL'); };

let pass = 0, fail = 0;
const ok = (c, n) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}

// B-a2fc slice C (主开发 r11642 (6) / r11709 (A)): ONE root for everything this suite mints, by scratchDir under /tmp and STAMPED with this
// run's record (a root with no record is never read by the gate's reaper): the agent's HOME (its agent root inside it), the manager's
// data, and every planted tree and fake program folder below (mint: a fresh folder in it)
const SCR = scratchDir('sysop');
const mint = (tag) => fs.mkdtempSync(path.join(SCR, `${tag}-`));
const home = mint('home');
process.env.HOME = home;
const AGENT_ROOT = path.join(home, 'agentd-root');
process.env.VIBESPACE_AGENTD_ROOT = AGENT_ROOT;
const dataDir = mint('data');

// B-6ae9 (主开发 r10199 / r10202): THE PLANTED GROUP — this suite's real agent and its own module read the SAME planted cgroup v2 tree,
// handed through VIBESPACE_SYSINFO_ROOT before the agent starts: a file cache mostly ACTIVE (the case 2.312.0's working set missed)
const G = 2 ** 30, B = (gb) => Math.round(gb * G);
const plantV2 = (stat, { current, max = B(10), pressure = null, events = null } = {}) => {
  const root = mint('cgroup-v2'), d = path.join(root, 'sys/fs/cgroup');
  process.on('exit', () => { try { fs.rmSync(root, { recursive: true, force: true }); } catch { } });   // B-6ae9: the planted tree ends with the suite (a folder in the suite's stamped root, which goes at exit too)
  fs.mkdirSync(d, { recursive: true });
  fs.writeFileSync(path.join(d, 'memory.current'), String(current) + '\n'); fs.writeFileSync(path.join(d, 'memory.max'), String(max) + '\n');
  fs.writeFileSync(path.join(d, 'memory.stat'), Object.entries(stat).map(([k, v]) => `${k} ${v}`).join('\n') + '\n');
  if (pressure != null) fs.writeFileSync(path.join(d, 'memory.pressure'), pressure);
  if (events != null) fs.writeFileSync(path.join(d, 'memory.events'), events);
  return root;
};
// r10277: a planted cgroup v1 group (its usage, its limit, its memory.stat)
const plantV1 = (stat, usage, limit = B(10)) => {
  const root = mint('cgroup-v1g'), d = path.join(root, 'sys/fs/cgroup/memory');
  process.on('exit', () => { try { fs.rmSync(root, { recursive: true, force: true }); } catch { } });   // r10277: the planted tree ends with the suite (a folder in the suite's stamped root, which goes at exit too)
  fs.mkdirSync(d, { recursive: true });
  fs.writeFileSync(path.join(d, 'memory.usage_in_bytes'), String(usage) + '\n'); fs.writeFileSync(path.join(d, 'memory.limit_in_bytes'), String(limit) + '\n');
  fs.writeFileSync(path.join(d, 'memory.stat'), Object.entries(stat).map(([k, v]) => `${k} ${v}`).join('\n') + '\n');
  return root;
};
const ACTIVE = { anon: B(2), file: B(7), active_file: B(6), inactive_file: B(1), shmem: 0, kernel: B(0.2), slab_reclaimable: B(0.1), sock: 0 };
const ACTIVE_ROOT = plantV2(ACTIVE, { current: B(9.2) });
process.env.VIBESPACE_SYSINFO_ROOT = ACTIVE_ROOT;
const { DeviceManager } = require(REPO + '/src/agentd/client.js');
const dm = new DeviceManager({ dataDir, bundlePath: path.join(REPO, 'data/bin/vibespace-agentd.js'), version: '0.0.0-t', nodeModules: path.join(REPO, 'node_modules'), log: () => { } });
// B-b403: the daemon is ended ONCE — by the leg after the ops, else at exit or on a signal (a red, a throw, a stop) — by its OWN
// BIRTH RECORD under this run's stamped root (scratch.mjs endDaemonsAndWait: the identities that record names, signalled and waited
// for), never a pid by name. B-a2fc slice C (主开发 r11709 (A)): the root is a scratchDir, always under /tmp, so the ender always takes
// it — the pid-file road this suite kept for a root off /tmp (its pid file, an environment check, a kill by that number) is gone
let daemonEnded = false;
process.on('exit', () => { if (!daemonEnded) try { daemonEnded = true; endDaemonsAndWait(AGENT_ROOT); } catch { } });
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => process.exit(1));   // the exit hooks end the agent, then the root
process.on('exit', () => { try { fs.rmSync(SCR, { recursive: true, force: true }); } catch { } });   // AFTER the agent's own end (registered after it)
await dm.connect();   // after the exit hook: a throw here no longer leaks the daemon (cure 2, the reader's note)

// 1. capability advertised + op works against a REAL daemon
const conn = await dm.connect();
ok(verdictOf(conn.info?.capabilities?.includes?.('sysinfo')), 'daemon advertises the sysinfo capability');
const r = await dm.sysinfo();
ok(gateOf(r) && gateOf(r.mem) && gateOf(Number.isFinite(r.mem.used)) && verdictOf(Number.isFinite(r.mem.limit)), `op returns mem used/limit (${Math.round((r?.mem?.used || 0) / 1048576)}M / ${Math.round((r?.mem?.limit || 0) / 1073741824)}Gi)`);
ok(verdictOf(Number.isFinite(r.mem.pct)), 'mem.pct computed');
ok(gateOf(Array.isArray(r.load)) && r.load.length === 3, 'loadavg triple');
ok(gateOf(Number.isFinite(r.cpus)) && r.cpus > 0, 'cpu count');
ok(gateOf(Array.isArray(r.procs)) && r.procs.length > 0 && verdictOf(r.procs.every((p) => p.pid && Number.isFinite(p.rss))), 'top procs with pid+rss');

// 2. SAME implementation: the op's numbers come from the module the server
// itself runs — mem.limit must agree exactly (same cgroup/host source).
const sysinfo = require(REPO + '/src/sysinfo.js');
const local = await sysinfo.read(process.cwd());
ok(r.mem.limit === local.mem.limit, `op limit === local module limit (one source: ${r.mem.source})`);
ok(r.mem.source === local.mem.source, `same source tag both sides (${r.mem.source})`);
// B-6ae9: THE SAME FIGURE BOTH SIDES over the planted group — what the kernel cannot give back: anon 2 + shmem 0 + (kernel 0.2 −
// slab_reclaimable 0.1) + sock 0 = 2.1 GiB of a 9.2 GiB total whose file cache is mostly ACTIVE (21 %, never the tip's 82 %)
const EXPECT_ACTIVE = B(2) + (B(0.2) - B(0.1));
ok(r.mem.source === 'cgroup2' && r.mem.kind === 2 && local.mem.kind === 2 && r.mem.used === local.mem.used && r.mem.used === EXPECT_ACTIVE && r.mem.pct === 21, `B-6ae9 PARITY: the agent's op and the module read ONE figure over the planted group — what the kernel cannot give back (${Math.round(r.mem.used / 1048576)} MiB, ${r.mem.pct} %), its kind 2 on both`);
const siCopy = mutantCopies('sysinfo-op-b6ae9', REPO);
const tipFigure = siCopy.load('src/sysinfo.js', editAnchor(siSrcNow(), '  return { used: Math.max(0, Math.min(raw, anon + shmem + kernel + sock)), cache: file, anon, shmem, kernel, sock, kind: 2 };', "  return { used: Math.max(0, raw - (st.get('inactive_file') || 0)), cache: file, anon, shmem, kernel, sock, kind: 2 };", 'src/sysinfo.js'), 'tip-figure');
const tipSays = tipFigure.memInfo({ root: ACTIVE_ROOT });
ok(tipSays.used !== r.mem.used && Math.round(tipSays.used / tipSays.limit * 100) === 82, `CONTROL (a one-sided edit — the module keeping the tip's figure, current − inactive_file): it reads ${Math.round(tipSays.used / tipSays.limit * 100)} % where the agent reads ${r.mem.pct} % — red by name`);

// 3. drift guard: the ssh fallback script must keep producing the SAME field
// names the route serves, or a daemon-less host silently changes shape.
const srv = fs.readFileSync(path.join(REPO, 'src/server/sysinfo-wiring.js'), 'utf-8'); // moved in decomposition #3
ok(verdictOf(/REMOTE_SYSINFO_SCRIPT[\s\S]{0,200}FALLBACK RUNG/i.test(srv)) || verdictOf(/fallback rung/i.test(srv.slice(srv.indexOf('REMOTE_SYSINFO_SCRIPT') - 800, srv.indexOf('REMOTE_SYSINFO_SCRIPT')))), 'script is documented as the fallback rung');
ok(verdictOf(/dm\.sysinfo\(\)/.test(srv)), 'remoteSysinfo tries the device op first');
const cli = fs.readFileSync(path.join(REPO, 'src/agentd/client.js'), 'utf-8');
ok(verdictOf(/daemon lacks sysinfo \(capabilities gate\)/.test(cli)), 'client refuses old daemons via the capability gate');

// 4. proc-list op (2.354.0, the process manager): capability + full-table
// shape + the same-module parity that keeps local and remote in one truth.
ok(verdictOf(conn.info?.capabilities?.includes?.('proc-list')), 'daemon advertises the proc-list capability');
const pl = await dm.procList();
ok(gateOf(Array.isArray(pl.procs)) && pl.procs.length > 5, `proc-list returns a real table (${pl.procs?.length} rows of ${pl.total})`);
ok(verdictOf(pl.procs.every((p) => Number.isFinite(p.pid) && typeof p.user === 'string' && Number.isFinite(p.rss) && typeof p.cmd === 'string' && typeof p.state === 'string')), 'rows carry pid/user/rss/cmd/state');
ok(gateOf(Number.isFinite(pl.total)) && pl.total >= pl.procs.length, 'total count >= transported rows');
const localPl = await sysinfo.listProcs();
const localKeys = Object.keys(localPl.procs[0] || {}).filter((k) => k !== 'pcpuNow').sort().join(',');
const opKeys = Object.keys(pl.procs[0] || {}).filter((k) => k !== 'pcpuNow').sort().join(',');
ok(localKeys === opKeys && localKeys.length > 0, `op row shape === local module row shape (${opKeys})`);
// second call gives sampleProcCpu its delta baseline → live CPU% appears
const pl2 = await dm.procList();
ok(pl2.sampled === true && verdictOf(pl2.procs.some((p) => p.pcpuNow != null)), 'second call carries live-sampled CPU% (linux delta)');
ok(verdictOf(/daemon lacks proc-list \(capabilities gate\)/.test(cli)), 'proc-list client method is capability-gated');

// 4b. B-69a7 (round wz421di05, MUST 1): the left-behind op's reply is ROUTED back to its request — the client's id-routed reply
// list must name left-behind-result, or every read on a paired machine times out after 15 s. Driven through the hub's own
// DeviceManager against the REAL daemon; the conversation's chain known by the keeper's record in the daemon's own HOME
{
  ok(verdictOf(conn.info?.capabilities?.includes?.('left-behind')), 'daemon advertises the left-behind capability');
  const lbSid = `lb-op-${process.pid}`, lbMark = `CLAUDE_WEBUI_SESSION_ID=${lbSid}`;
  const detachedMarked = () => detachedHeld(lbSid);
  try {
    const keeper = detachedMarked();
    const leftover = detachedMarked();
    const attach = detachedMarked();   // a reconnect's attach client: known by the keeper's `.attach` record only
    fs.mkdirSync(path.join(home, '.vibespace', 'run'), { recursive: true });
    fs.writeFileSync(path.join(home, '.vibespace', 'run', lbSid + '.json'), JSON.stringify({ keeperPid: keeper }));
    fs.writeFileSync(path.join(home, '.vibespace', 'run', lbSid + '.attach'), JSON.stringify({ pid: attach }));
    const t = await dm.leftBehind({ mark: lbMark, ageMs: 5000, sid: lbSid });
    ok(gateOf(Array.isArray(t.left)) && gateOf(t.left.some((x) => x.pid === leftover)) && !t.left.some((x) => x.pid === keeper || x.pid === attach) && !t.unread, `left-behind answers through the hub's DeviceManager (its reply routed by id, never a 15 s time-out): the leftover named, the keeper's recorded processes (its meta, its attach client's record) not (${JSON.stringify(t.left.map((x) => x.pid))} · ${t.unread || 'read'})`);
    ok(verdictOf(t.left.every((x) => JSON.stringify(Object.keys(x).sort()) === '["comm","pid","start","startedAt"]')), 'the op\'s rows carry pid, command name and start time only');
    const u = await dm.leftBehind({ mark: lbMark, ageMs: 5000 });
    ok(u.unread === 'own-unknown' && gateOf(Array.isArray(u.left)) && u.left.length === 0, 'with no keeper sid the device knows no chain of the conversation: own-unknown, nothing named');
  } finally { endHeldKids(); }
}

// 4e. B-69a7 (b): THE END DOOR ON A PAIRED MACHINE — a person's press is the agent's own act (op left-behind-end), driven through the
// hub's DeviceManager against the REAL agent: the leftover its read named is ended THERE (its pid alone, after its start time and
// the conversation's mark are read again); a row whose start is not the process's own (a reused pid) is never signalled; the
// keeper's recorded process is held even when a row names it; no keeper sid = the chain not known: nothing ended. It reads process
// facts (Linux /proc).
{
  ok(verdictOf(conn.info?.capabilities?.includes?.('left-behind-end')), 'daemon advertises the left-behind-end capability');
  const sid = `lb-end-${process.pid}`, mark = `CLAUDE_WEBUI_SESSION_ID=${sid}`;
  const spawnMarked = () => detachedHeld(sid);
  const statOf = (p) => { try { return fs.readFileSync(`/proc/${p}/stat`, 'utf8').split(') ').pop().split(' '); } catch { return null; } };
  const alive = (p) => { const s = statOf(p); return !!s && s[0] !== 'Z'; };
  try {
    const keeper = spawnMarked();
    const leftover = spawnMarked();
    const reused = spawnMarked();
    fs.mkdirSync(path.join(home, '.vibespace', 'run'), { recursive: true });
    fs.writeFileSync(path.join(home, '.vibespace', 'run', sid + '.json'), JSON.stringify({ keeperPid: keeper }));
    const t = await dm.leftBehind({ mark, ageMs: 5000, sid });
    const named = (p) => (Array.isArray(t.left) ? t.left : []).find((x) => x.pid === p);
    ok(t.canEnd === true && !!named(leftover) && !!named(reused) && !named(keeper), `the read says this agent ends a press's rows (canEnd) and names both leftovers, never the keeper (${JSON.stringify((t.left || []).map((x) => x.pid))})`);
    const rows = [named(leftover) || { pid: leftover, start: 0 }, { ...(named(reused) || { pid: reused, start: 0 }), start: Number((named(reused) || {}).start) + 1 }, { pid: keeper, start: Number((statOf(keeper) || [])[19]), comm: 'node' }].map(({ pid, start, comm }) => ({ pid, start, comm }));
    const e = await dm.leftBehindEnd({ mark, rows, sid, by: 'human:test' });
    console.log(`    (the press there: ${JSON.stringify(e)} · leftover ${alive(leftover) ? 'RUNS' : 'gone'} · reused ${alive(reused) ? 'runs' : 'GONE'} · keeper ${alive(keeper) ? 'runs' : 'GONE'})`);
    ok(e.ok === true && e.ended.length === 1 && e.gone === 1 && e.held === 1 && !alive(leftover) && gateOf(alive(reused)) && verdictOf(alive(keeper)), 'left-behind-end ends the listed leftover ON the machine (its reply routed by id); a reused pid (another start) is never signalled; the keeper\'s recorded process is held');
    const nm = await dm.leftBehindEnd({ mark: 'PATH=/usr/bin', rows: [rows[1]], sid, by: 'human:test' });
    const blind = await dm.leftBehindEnd({ mark, rows: [{ ...rows[1], start: Number((statOf(reused) || [])[19]) }], by: 'human:test' });
    ok(nm.ok === false && nm.reason === 'no-mark' && blind.ok === false && blind.reason === 'own-unknown' && gateOf(alive(reused)) && verdictOf(alive(keeper)), 'the op refuses any variable but a conversation\'s mark, and with no keeper sid (the chain not known) it ends nothing — even a row whose start is right');
  } finally { endHeldKids(); }
}

// 4c. B-460d's remainder (主开发 r486 / r494): A PAIRED MACHINE'S CONVERSATION STARTS BELOW ITS MACHINE'S AGENT — this REAL agent
// (the built bundle) is the stand-in paired machine. Its hello names its own nice program (the shared look, src/nice-program.js);
// the dial road's spec (src/spawn/line.js withPriority + src/server/spawn-priority.js devicePriorityFor — the SAME verdict the
// hub's own starts take) is opened as a pipe session, and the started process and its child are read from THEIR OWN process
// entries (/proc/<pid>/stat, the niceness field): the agent's own + 5. The setting off and an older agent's hello (no nicePath)
// = the release's spec byte for byte, at the agent's own; the same judge on the spec with the prefix dropped is RED (the
// control). It reads process facts (Linux /proc). nice and sleep run by their own names, never a copy under another name (a
// multi-call program decides what it is by its file name). The leg ends its own sleep child, by pid, after its parent is
// proven the session's shell; the shell then exits by itself.
{
  const SPRI = require(REPO + '/src/server/spawn-priority.js'), NP = require(REPO + '/src/nice-program.js'), { withPriority } = require(REPO + '/src/spawn/line.js');
  const hello = (() => { try { return dm.helloInfo(); } catch { return null; } })() || conn.info || {};
  const own = NP.niceProgram();
  ok(typeof own === 'string' && hello.nicePath === own && verdictOf(NP.NICE_DIRS.includes(path.dirname(own))), `the REAL agent's hello names its own nice program — the shared look's answer on this machine (${hello.nicePath})`);
  const statOf = (pid) => { try { const s = fs.readFileSync(`/proc/${pid}/stat`, 'utf8'); return s.slice(s.lastIndexOf(')') + 2).split(' '); } catch { return null; } };
  const niceOf = (pid) => { const f = statOf(pid); return f ? Number(f[16]) : NaN; };
  const ppidOf = (pid) => { const f = statOf(pid); return f ? Number(f[1]) : NaN; };
  const gone = (pid) => { const f = statOf(pid); return !f || f[0] === 'Z' || f[0] === 'X'; };
  // the agent's pid by its OWN BIRTH RECORD, the identity checked (scratch.mjs birthRecordsUnder: pid:start of the process the record
  // still names) — read only, for its nice; never a pid file's bare number (B-a2fc slice C)
  const agentPid = Number(String([...birthRecordsUnder(AGENT_ROOT)][0] || '').split(':')[0]);
  const agentNice = niceOf(agentPid), want = Math.min(19, agentNice + 5);
  const tag = `vs460-${process.pid}`, started = [];
  const scriptOf = () => `: ${tag}; sleep 30 & echo $! > "$VS460_PID"; wait`;   // the pid file's path rides the session's env (any TMPDIR spelling)
  const openRead = async (pri, n) => {   // the spec the dial road builds, opened on the real agent → its words + [the started process's niceness, its child's]
    const spec = withPriority({ cmd: 'sh', args: ['-lc', scriptOf(n)] }, pri.priority), pidFile = path.join(home, `${tag}-${n}.pid`);
    const h = await dm.openPipeSession({ sid: `${tag}-${n}`, ...spec, cwd: home, env: { VS460_PID: pidFile } });
    const r = await h.ready;
    let child = 0;
    { const end = Date.now() + 10000; while (!(child = Number((() => { try { return fs.readFileSync(pidFile, 'utf8').trim(); } catch { return ''; } })())) && Date.now() < end) await new Promise((res) => setTimeout(res, 20)); }   // the child's pid written: the condition, not a clock
    started.push({ sh: r.pid, child, h });
    return { spec, nice: [niceOf(r.pid), child && ppidOf(child) === r.pid ? niceOf(child) : NaN] };
  };
  try {
    const lowP = SPRI.devicePriorityFor({ hello }), low = await openRead(lowP, 'low');
    const offP = SPRI.devicePriorityFor({ serverSetting: (k) => (k === SPRI.SETTING ? false : undefined), hello }), off = await openRead(offP, 'off');
    const oldP = SPRI.devicePriorityFor({ hello: { ...hello, nicePath: undefined } }), old = await openRead(oldP, 'old');
    const release = (n) => JSON.stringify({ cmd: 'sh', args: ['-lc', scriptOf(n)] });   // the spec the release sends
    const lowered = (x) => x.nice.length === 2 && x.nice.every((v) => v === want);
    // r598: judged at ANY niceness — min(19, the agent's + 5); at 19 itself no step can be shown: a judged PREMISE row, said by name
    const premise = agentNice >= 19;
    ok(gateOf(lowP.priority) && lowP.fact.by === 5 && low.spec.cmd === own && JSON.stringify(low.spec.args.slice(0, 4)) === JSON.stringify(['-n', '5', 'sh', '-lc']) && (premise ? low.nice.length === 2 && verdictOf(low.nice.every((v) => v === 19)) : verdictOf(lowered(low))),
      premise ? `PREMISE (judged): the agent runs at niceness 19, the cap — the dial road's spec still starts with ITS nice (${low.spec.cmd} -n 5 sh -lc …), and no step below 19 can be shown (read ${JSON.stringify(low.nice)})`
        : `REAL agent: the dial road's spec starts with ITS nice (${low.spec.cmd} -n 5 sh -lc …); the started process and its child, each read from its own /proc entry, run at niceness ${want} — the agent's ${agentNice} + 5, at most 19 (read ${JSON.stringify(low.nice)})`);
    ok(offP.priority === null && offP.fact.why === 'off' && JSON.stringify(off.spec) === release('off') && verdictOf(off.nice.every((v) => v === agentNice)),
      `the setting off: the release's spec byte for byte, both at the agent's own niceness ${agentNice} (read ${JSON.stringify(off.nice)}), the fact «off in Settings» (r705 (1))`);
    ok(oldP.priority === null && oldP.fact.why === 'remote' && JSON.stringify(old.spec) === release('old') && verdictOf(old.nice.every((v) => v === agentNice)),
      `an OLDER agent (a hello with no nicePath): the release's spec byte for byte, never asked anything new, at its own niceness (read ${JSON.stringify(old.nice)})`);
    if (!premise) ok(!lowered(off) && !lowered(old), 'RED CONTROL: the same judge on the spec with the prefix dropped (the release\'s) reads NOT lowered — this leg can go red');
    // r6142: at the cap the control does not form — said by name, never a smaller «all pass» alone (the step-A compare reads it as the run's form)
    else console.log(`  ⊘ SKIP (the run's niceness ${agentNice}): 1 leg not formed — the RED CONTROL (the spec with the prefix dropped reads NOT lowered): at 19 no step below it can be shown, the leg above is a judged PREMISE (the niceness is the agent's, which starts at the run's own)`);
  } finally {
    for (const s of started) {
      // B-a2fc slice C (主开发 r11859, superseding r11714's standing row): the leg's own sleep (the session's shell's child; no handle holds it)
      // is ended by its IDENTITY, in this order — (1) its identity taken (number and start), (2) the parent check, (3) its identity read again
      // and the same; only then is it this leg's own, ended by endId. A check that fails, or an identity that moved between (1) and (3), is
      // left alone and SAID, never ended
      if (s.child) {
        const id1 = idOf(s.child), parentOk = ppidOf(s.child) === s.sh, id2 = idOf(s.child);
        const why = !id1 ? 'no such process' : !parentOk ? 'its parent is not the session\'s shell' : !id2 || String(id2.starttime) !== String(id1.starttime) ? 'its identity moved during the check' : null;
        if (why) console.log(`    the leg's sleep (pid ${s.child}) is left alone, never ended: ${why}`); else endId(id1, 'SIGKILL');
      }
      try { s.h.kill(); } catch { }
    }
    const end = Date.now() + 5000;
    while (started.some((s) => !gone(s.sh) || (s.child && !gone(s.child))) && Date.now() < end) await new Promise((res) => setTimeout(res, 20));   // gone: the condition
    ok(verdictOf(started.every((s) => gone(s.sh) && (!s.child || gone(s.child)))), `the leg's own processes are gone (${started.length} shells and their children)`);
  }
}

// 4d. B-e7c0 (r723): a subscription pick's merge of the person's own settings file, made ON the device by its agent — driven through
// the hub's own DeviceManager against the REAL daemon (a scratch HOME stands in for the paired machine)
{
  ok(verdictOf(conn.info?.capabilities?.includes?.('settings-merge')), 'daemon advertises the settings-merge capability');
  const proj = path.join(home, 'proj'); fs.mkdirSync(proj, { recursive: true });
  const KEY = ['sk', 'ant', 'api03', 'stand-in'].join('-');   // built at run time
  fs.writeFileSync(path.join(proj, 'my-settings.json'), JSON.stringify({ hooks: { PreToolUse: [{ matcher: 'Bash', hooks: [{ type: 'command', command: 'echo checked' }] }] }, permissions: { deny: ['Bash(rm -rf:*)'] }, env: { ANTHROPIC_BASE_URL: 'https://elsewhere.example', ANTHROPIC_API_KEY: KEY, MINE: 'yes' } }));
  const layer = { apiKeyHelper: '', outputStyle: 'Concise' }, sid = `sm-${process.pid}`;
  const r = await dm.settingsMerge({ sid, cwd: proj, ownFile: 'my-settings.json', layer, by: 'system:test' });
  let merged = {}, mode = 0;
  try { merged = JSON.parse(fs.readFileSync(r.path, 'utf8')); mode = fs.statSync(r.path).mode & 0o777; } catch { }
  console.log(`    (the device wrote ${r.path || r.reason} · mode ${mode.toString(8)} · keys ${Object.keys(merged).join(', ')} · env ${Object.keys(merged.env || {}).join(', ')} · dropped ${(r.dropped || []).join(', ')})`);
  ok(r.ok === true && r.path === path.join(process.env.VIBESPACE_AGENTD_ROOT, 'state', 'settings', `${sid}.settings`) && mode === 0o600,
    'settings-merge answers through the hub\'s DeviceManager (its reply routed by id): the device wrote <its state>/settings/<sid>.settings, 0600 — a path it made itself');
  ok(gateOf(merged.hooks) && JSON.stringify(merged.permissions) === JSON.stringify({ deny: ['Bash(rm -rf:*)'] }) && merged.env.MINE === 'yes' && !('ANTHROPIC_BASE_URL' in merged.env) && !('ANTHROPIC_API_KEY' in merged.env) && merged.apiKeyHelper === '' && merged.outputStyle === 'Concise'
    && gateOf(r.dropped.includes('ANTHROPIC_BASE_URL')) && gateOf(r.dropped.includes('ANTHROPIC_API_KEY')) && !JSON.stringify(r).includes(KEY),
    'the device\'s merge: the person\'s hooks and deny rules KEPT, the route and the credential DROPPED (their names said, never a value), the start\'s layer LAST — the file\'s text never in the answer');
  const bad = await dm.settingsMerge({ sid: '../escape', cwd: proj, ownFile: 'my-settings.json', layer, by: 'system:test' });
  const big = await dm.settingsMerge({ sid, cwd: proj, ownFile: 'my-settings.json', layer: { k: 'x'.repeat(70000) }, by: 'system:test' });
  const unplaced = await dm.settingsMerge({ sid, cwd: proj, ownFile: '~bob/x.json', layer, by: 'system:test' });
  ok(bad.ok === false && bad.reason === 'bad-sid' && !fs.existsSync(path.join(process.env.VIBESPACE_AGENTD_ROOT, 'state', 'escape.settings')) && big.reason === 'layer-too-large' && unplaced.reason === 'own-file-unplaced',
    'the device refuses BY NAME: an id outside its closed alphabet (nothing written), a layer over its bound, a file its own placement rule cannot place', { bad, big, unplaced });
  const { DeviceManager: DMC } = require(REPO + '/src/agentd/client.js');
  let asked = false, oldErr = null;
  try { await DMC.prototype.settingsMerge.call({ connect: async () => ({ info: { capabilities: ['probe', 'sysinfo'] } }), _request: async () => { asked = true; return {}; } }, { sid, layer, by: 'system:test' }); } catch (e) { oldErr = e; }
  ok(!!oldErr && oldErr.code === 'host_needs_daemon' && asked === false, 'an OLD agent (no settings-merge in its hello) is NEVER asked: the client refuses before any request (an unknown op would hang)', oldErr && oldErr.message);
}

// 5. the shared parser + cap (the ssh fallback rung's interpretation)
// the probe must never list ITSELF (owner report: a 200% `ps` topped the CPU
// sort forever — ps computes %CPU over its own ~10ms lifetime and its pid is
// new every poll, so the live-delta correction never applies)
const withProbe = sysinfo.parsePsProcs(`me 50 1 200 0.0 6000 R+ 00:00 ps axo ${sysinfo.PS_COLUMNS}\nme 51 1 150 0.0 2000 S+ 00:00 sh -c ps axo ${sysinfo.PS_COLUMNS}\nme 52 1 1.0 0.0 3000 S+ 05:00 ps aux\n`);
ok(withProbe.length === 1 && withProbe[0].pid === 52, 'own probe rows (incl. sh -c wrapper) are dropped; a user ps aux stays');
const livePl = await sysinfo.listProcs();
ok(!livePl.procs.some((p) => p.cmd.includes(sysinfo.PS_COLUMNS)), 'live table carries no self-probe row');
const parsed = sysinfo.parsePsProcs('root     1     0  0.1  0.2  1234 Ss   10:33 /sbin/init splash\nme   22 1 99.5 1.0 2048 R+ 1-02:03:04 node server.js --flag\n\nbadline\n');
ok(parsed.length === 2 && parsed[0].pid === 1 && parsed[0].user === 'root' && parsed[0].rss === 1234 * 1024, 'parsePsProcs: fields land (pid/user/rss)');
ok(parsed[1].pcpu === 99.5 && parsed[1].etime === '1-02:03:04' && parsed[1].cmd === 'node server.js --flag', 'parsePsProcs: cpu/etime/multi-word cmd');
const many = Array.from({ length: 500 }, (_, i) => ({ pid: i + 1, rss: i, pcpu: i === 3 ? 99 : 0 }));
const capped = sysinfo.capProcs(many, 100);
ok(capped.length === 100 && verdictOf(capped.some((p) => p.pid === 4)), 'capProcs keeps the CPU-hot row even when RSS-cold');
// review pins (2.354.0): a LIVE-hot process must survive the cap even when
// its lifetime pcpu is flatlined at 0 — pcpuNow participates in the rank
const live = Array.from({ length: 500 }, (_, i) => ({ pid: i + 1, rss: i, pcpu: 0, pcpuNow: i === 7 ? 98 : 0 }));
ok(verdictOf(sysinfo.capProcs(live, 100).some((p) => p.pid === 8)), 'capProcs ranks by live pcpuNow, not just the flatlined lifetime average');
ok(sysinfo.capProcs(many, -5).length > 0 && sysinfo.capProcs(many, 3.7).length >= 20, 'capProcs clamps a hostile max');
const siSrc = fs.readFileSync(path.join(REPO, 'src/sysinfo.js'), 'utf-8');
ok(siSrc.indexOf('const seen = await seenBefore();') !== -1 && siSrc.indexOf('const seen = await seenBefore();') < siSrc.indexOf('capProcs(all, max)') && verdictOf(/const sampled = await sampleProcCpu\(rows\);/.test(siSrc)), 'listProcs samples the WHOLE table before capping (cap-by-flatlined-pcpu bug)');
// THE `ps` READ IS BOUNDED BY A THING THAT ONLY GROWS (2026-09-07). node's
// `maxBuffer` overflow is an ERROR, not a truncation, and `topProcs` reads that
// error as "no --sort, this must be BSD ps" — so on a busy machine the primary
// read overflowed, the fallback overflowed on the SAME bytes, and it resolved
// `[]`. The daemon op then reported NO processes, which is indistinguishable
// from a machine with nothing running. Measured on this host: 2574 processes =
// 4.64 MB, over the old 4 MiB cap; the op assert above is what caught it.
{
  const cap = /const PS_MAX_BUFFER = (\d+) \* 1024 \* 1024;/.exec(siSrc);
  ok(!!cap && Number(cap[1]) >= 32, `the ps reads declare ONE bound, and it is not the 4 MiB a busy machine passes (${cap ? cap[1] : '?'} MiB)`);
  // BOTH reads of the same table share it: one being able to answer while the
  // other cannot is a difference with no meaning.
  ok((siSrc.match(/maxBuffer: PS_MAX_BUFFER/g) || []).length === 4
    && !/maxBuffer: \d+ \* 1024 \* 1024/.test(siSrc.replace(/const PS_MAX_BUFFER[^\n]*\n/, '')),
    'every ps read uses that ONE bound — no per-call number left to drift');
  // …and the failure MODE is the reason the number matters: prove that an
  // overflow really does surface as an error the BSD fallback cannot tell from
  // a missing `--sort`, so a future reader cannot decide the cap is cosmetic.
  const { execFile } = await import('node:child_process');
  const overflow = await new Promise((res) => {
    execFile('ps', ['aux'], { timeout: 5000, maxBuffer: 4096 }, (e, out) => res({ code: e && e.code, killed: e && e.killed, bytes: (out || '').length }));
  });
  ok(overflow.code === 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER' && !overflow.killed,
    'an over-cap `ps` FAILS (it does not truncate) — which is why the fallback rung cannot tell it apart from a BSD `ps`, and why the bound must fit the table',
    JSON.stringify(overflow));
  // POSITIVE CONTROL, against the real machine: the shipped read answers here.
  const live = await sysinfo.read(process.cwd());
  ok(gateOf(Array.isArray(live.procs)) && live.procs.length > 0 && verdictOf(live.procs.every((x) => x.pid && Number.isFinite(x.rss))),
    `the local read really answers on THIS machine's process table (${live.procs.length} rows)`,
    JSON.stringify((live.procs || []).slice(0, 1)));
}
// THE SIGNAL VERDICT'S EXISTENCE PROBE (B-3185 r6). It used to be spelled
// `ps -p ${pid}` at BOTH sites, pinned here as "never kill -0" — and that pin
// was half a truth: a BARE `kill -0` really would report every
// permission-denied kill as "no such process" (kill(2) with sig 0 runs the
// same permission check), but `ps -p` has no `-p` under busybox at all, so on
// such a host the post-signal aliveness check answered OK-GONE for a LIVE
// process and signalProc returned `{ok:true, gone:true}` — a manufactured
// success, not a mislabel. Both sites now call the SHARED `vs_alive` ladder
// (src/cli-identity.js), in which a `kill -0` FAILURE is handed to
// `[ -d /proc/N ]` and then `ps -p N` rather than believed. The functional
// legs (busybox, live pids, negative controls) are test-writer-sweep §17;
// these are the structural pins that keep this file's copy honest.
const { signalVerdictScript } = require(REPO + '/src/server/sysinfo-wiring.js');
const sigText = signalVerdictScript(4242, 'TERM', 'l1');
ok(!/else if kill -0 \d/.test(sigText) && !/if kill -0 \d/.test(sigText),
  'signal verdict never uses a BARE kill -0 as the EPERM/ESRCH split (its failure is ambiguous)');
ok(!/ps -p \d+/.test(sigText) && !/ps -p \$\{pid\}/.test(srv),
  'signal verdict carries no bare `ps -p <pid>` existence test (busybox `ps` has no -p)');
ok(verdictOf(sigText.includes(require(REPO + '/src/cli-identity.js').pidAliveShellFn())),
  'signal verdict embeds the SHARED vs_alive ladder verbatim — one probe, one author, no per-site reason to get wrong');

// ── A BUSY MACHINE MUST NOT PRODUCE AN EMPTY PROCESS LIST (2026-09-07) ────
// Found by this very suite going red on the dev box: `ps aux` output is ~1.8 KB
// per process once command lines are long, and at 2,404 processes it measured
// 4,258,412 bytes — past topProcs()'s old 4 MiB maxBuffer. execFile then kills
// `ps`, both legs error, and the old code `resolve([])`d SILENTLY, so
// `read().procs` was empty exactly on the machines whose process list matters
// (it also feeds the memory-pressure alert's "top: …" line, which is printed
// *because* the box is under pressure). Proven here with a fake `ps` on PATH
// that emits more than the old buffer, in a child process so PATH never leaks
// into the rest of the suite — plus the pre-fix buffer as the NEGATIVE
// CONTROL, because an assert that cannot fail is not an assert.
{
  const bin = mint('fakeps');
  // ~6 MiB of plausible `ps aux` / `ps axo` output: over the old 4 MiB
  // topProcs cap, under the new 64 MiB one.
  fs.writeFileSync(path.join(bin, 'ps'), `#!/usr/bin/env node
const n = 3000, pad = 'x'.repeat(2000);
const rows = [];
for (let i = 0; i < n; i++) rows.push(\`me \${1000 + i} 0.1 0.2 123456 \${5000 + i} ?  Sl  09:00 0:01 /usr/bin/thing-\${i} --flag \${pad}\`);
process.stdout.write('USER PID %CPU %MEM VSZ RSS TTY STAT START TIME COMMAND\\n' + rows.join('\\n') + '\\n');
`);
  fs.chmodSync(path.join(bin, 'ps'), 0o755);
  const probe = path.join(bin, 'probe.mjs');
  fs.writeFileSync(probe, `import { createRequire } from 'node:module';
const require = createRequire(${JSON.stringify(REPO + '/x.js')});
const s = require(${JSON.stringify(REPO + '/src/sysinfo.js')});
const r = await s.read(process.cwd());
console.log(JSON.stringify({ procs: (r.procs || []).length, ok: (r.procs || []).every((p) => p.pid && Number.isFinite(p.rss)) }));
`);
  const run = (env) => {
    const r = spawnSync(process.execPath, [probe], { encoding: 'utf-8', timeout: 60000, env });
    try { return JSON.parse((r.stdout || '').trim().split('\n').pop()); } catch { return { procs: -1, ok: false, raw: (r.stdout || '') + (r.stderr || '') }; }
  };
  const withFake = { ...process.env, PATH: bin + ':' + process.env.PATH };
  const got = run(withFake);
  ok(got.procs > 0 && verdictOf(got.ok), `a ps table BIGGER than the pre-fix 4 MiB buffer still yields processes (${got.procs} rows)`);
  // NEGATIVE CONTROL: the same fake `ps` against a copy of sysinfo.js with the
  // pre-fix buffer spliced back in must produce the empty list this fixes.
  const src = fs.readFileSync(path.join(REPO, 'src/sysinfo.js'), 'utf-8');
  const before = editAnchor(src, /const PS_MAX_BUFFER = [^;]+;/, 'const PS_MAX_BUFFER = 4 * 1024 * 1024;', "src/sysinfo.js");
  ok(before !== src, 'NEGATIVE CONTROL patch applied (the buffer constant is where the fix lives)');
  // THE COPY THROUGH scripts/mutant-copy.mjs (B-f276 slice resource-history, lane nl-paired): its require bound to the real
  // file's place, so the module's relative requires resolve (./store-read.js since that slice) — a copy written bare into the
  // temp folder failed to load, and the probe read «-1 rows»
  const patched = mutantCopies('sysinfo-op-prefix', REPO).write('src/sysinfo.js', before, 'prefix-buffer');
  fs.writeFileSync(probe, fs.readFileSync(probe, 'utf-8').replace(JSON.stringify(REPO + '/src/sysinfo.js'), JSON.stringify(patched)));
  const ctl = run(withFake);
  ok(ctl.procs === 0, `NEGATIVE CONTROL: with the pre-fix 4 MiB buffer the SAME table yields an EMPTY list (${ctl.procs} rows${ctl.procs < 0 ? ` — the copy did not run: ${String(ctl.raw || '').trim().split('\n').slice(-3).join(' | ').slice(0, 300)}` : ''}) — silently, which is what this fixes`);
  try { fs.rmSync(bin, { recursive: true, force: true }); } catch {}
}

// lane lg-providers (主开发 r6246 (H)): THE NEW DEVICE OP ON A REAL DAEMON, as the routing table asks of every new op — `probe-sandbox`
// answered by this real agent with the hub's OWN shape. The daemon runs on this suite's temp home, so its check is unarmed (never a
// real namespace under a suite): «not checked», word for word what the hub's own function answers in this process. An agent whose
// hello does not advertise the op is never asked: the same link, its hello read without the word, answers null at once.
{
  const MP = require(REPO + '/src/machine-probes.js');
  const own = await MP.nestedProcFact({ platform: process.platform, env: process.env });
  const sb = await Promise.race([dm.probeSandbox(), new Promise((res) => setTimeout(() => res('no answer'), 9500))]);
  const f = sb && sb.facts;
  const notRun = (x) => !!x && ((x.state === 'unknown' && /^not checked/.test(String(x.why))) || x.state === 'n/a');   // the daemon's env is its own (daemonEnv): either «not checked» reason
  ok(!!f && f.state === own.state && gateOf(notRun(f)) && gateOf(notRun(own)) && typeof f.at === 'number' && Object.keys(f).sort().join() === Object.keys(own).sort().join(),
    `r6246 (H): the real agent answers probe-sandbox with the hub's own shape and state — unarmed on a suite's home, nothing run (${JSON.stringify({ agent: f || sb, hub: own })})`);
  const real = dm.helloInfo(), hello0 = dm.helloInfo, req0 = dm._request;
  let asked = 0;
  const without = { ...real, capabilities: (real.capabilities || []).filter((c) => c !== 'probe-sandbox') };
  dm.helloInfo = () => without;
  dm._request = function (m) { if (m && m.op === 'probe-sandbox') asked++; return req0.call(this, m); };
  const none = await Promise.race([dm.probeSandbox(), new Promise((res) => setTimeout(() => res('hung'), 1000))]);
  const nowRead = dm.sandboxFactNow();
  dm.helloInfo = hello0; dm._request = req0;
  ok(none === null && !!nowRead && nowRead.state === 'no-check' && asked === 0 && verdictOf((real.capabilities || []).includes('probe-sandbox')), `r6246 (H): an agent whose hello lacks the word is never asked — null at once, no request; a create reads that no check is possible there (r6325) (${JSON.stringify({ none, nowRead, asked })})`);
}

// 4f. B-7e2d (主开发 r14696 / r14710): THE THREAD A TERMINAL's OWN CLI HOLDS, END TO END ON THE REAL AGENT, THROUGH THE DIAL BRIDGE — the
// one road a paired machine's terminal takes (src/dial-session-bridge.js: the attach speaks to the bridge's loopback port, the bridge
// opens the terminal on the agent under ITS OWN id). Each terminal a stand-in codex (this node under that name — never a real codex)
// holding a planted rollout under the agent's own home. EVERY WAIT IS A FACT under one ceiling (CEIL_MS): the bridge's hello-ack and
// session-open, the stand-in holding its rollout (its own /proc fd links), the terminal's session-exit — then its answer is judged («unread» is «not yet», and asked again: askRead). The two
// conversations asked together: each its own thread by its id alone; an id with no terminal: not-held; after the end: not-held. RED (the
// bridge without the id — the unit's first tip): its terminal is held by nothing the op can name. An agent whose hello lacks the word is
// NEVER asked; RED (the client's gate taken out): the op goes out and hangs — caught by THIS LEG's OWN BOUND, RED_HANG_MS.
{
  const conn7 = await dm.connect();
  const net7 = require('node:net');
  const { Mux: Mux7, PROTO_VERSION: PV7 } = require(path.join(REPO, 'src/agentd/mux.js'));
  const BR7 = require(path.join(REPO, 'src/dial-session-bridge.js'));
  const bin7 = mint('b7e2d-bin'), codex7 = path.join(bin7, 'codex'); fs.symlinkSync(process.execPath, codex7);
  const day7 = path.join(home, '.codex', 'sessions', '2026', '12', '21'); fs.mkdirSync(day7, { recursive: true });
  const tid7 = (n) => `7e2d0000-0000-4000-8000-${String(n).padStart(12, '0')}`;   // the thread id's form in a rollout's own name
  const roll7 = (n) => { const f = path.join(day7, `rollout-2026-12-21T09-00-0${n}-${tid7(n)}.jsonl`); fs.writeFileSync(f, JSON.stringify({ type: 'session_meta', payload: { id: tid7(n), cwd: home, timestamp: '2026-12-21T09:00:00Z', source: 'cli' } }) + '\n'); return f; };
  const HOLD = "require('fs').openSync(process.argv[1], 'r'); setInterval(() => {}, 60000)";
  const CEIL_MS = 10000, RED_HANG_MS = 300;   // the ceiling of every wait for a fact; the red's own bound (an unknown op never answers)
  const factWithin = async (fn, ms = CEIL_MS) => { const end = Date.now() + ms; let v = fn(); while (!v && Date.now() < end) { await new Promise((res) => setTimeout(res, 20)); v = fn(); } return v; };
  // AN «UNREAD» IS «NOT YET» (主开发 r18302): the product's own caller goes on asking after one (src/codex-session-store.js deviceOwnThreadAsk: at NOT_YET_ASKS in a row it starts the release's road beside its asks); this leg asks so many times, then judges. The agent's one walk goes over
  // every process of this machine: ONE of that name, another suite's, whose open files are refused to its own user as it ends makes the whole walk «not known», never «none». That answer is kept (discovery-facts ownWalkKeeper, keepMs), so the
  // next ask goes out once it is over. Any other state is judged at once
  const NOT_YET7 = require(path.join(REPO, 'src/codex-session-store.js')).NOT_YET_ASKS, WALK_KEPT_MS = 50 + Number((/function ownWalkKeeper\(\{ [^}]*\bkeepMs = (\d+)/.exec(fs.readFileSync(path.join(REPO, 'src/discovery-facts.js'), 'utf-8')) || [])[1]);
  const askRead = async (ask, restMs = WALK_KEPT_MS) => { for (let n = 1; ; n++) { const a = await ask(); if (n >= NOT_YET7 || !a.some((x) => x && x.state === 'unread')) return { a, asks: n }; await new Promise((res) => setTimeout(res, restMs)); } };
  const holdsFile = (pid, f) => { try { return fs.readdirSync(`/proc/${pid}/fd`).some((n) => { try { return fs.readlinkSync(`/proc/${pid}/fd/${n}`) === f; } catch { return false; } }); } catch { return false; } };
  const gone7 = (pid) => { try { const s = fs.readFileSync(`/proc/${pid}/stat`, 'utf8'); const st = s.slice(s.lastIndexOf(')') + 2)[0]; return st === 'Z' || st === 'X'; } catch { return true; } };
  const TOK7 = `b7e2d-attach-${process.pid}`;
  const bridgeOf = (Lib) => new Lib.DialSessionBridge({ deviceForDial: async () => dm, hostTokenFor: () => TOK7, log: () => { } });
  const opened = [];
  // a terminal THROUGH a bridge, by the attach's own words (hello, open-session) on the bridge's port → { sid, pid, file, ctl, A, sock, bridge }
  const termVia = async (bridge, sid, n, claude = null) => {   // `claude` (row B-8656): a stand-in for that program in place of codex's → its command
    const port = await bridge.ensure({ sid, deviceId: 'b7e2d-device' });
    const sock = net7.connect(port, '127.0.0.1'); await new Promise((r) => sock.once('connect', r));
    const ctl = []; const A = new Mux7(sock, { heartbeat: false, onControl: (m) => ctl.push(m), onData: (c, b) => A.credit(c, b.length) });
    const t = { sid, pid: 0, file: claude ? null : roll7(n), ctl, A, sock, bridge };
    opened.push(t);
    A.control({ op: 'hello', protoVersion: PV7, hostToken: TOK7 });
    await factWithin(() => ctl.some((m) => m.op === 'hello-ack'));
    A.control({ op: 'open-session', chan: 1, ...(claude || { cmd: codex7, args: ['-e', HOLD, t.file] }), cols: 80, rows: 24, cwd: home, env: {} });
    const open = await factWithin(() => ctl.find((m) => m.op === 'session-open'));
    t.pid = open ? open.pid : 0;
    return t;
  };
  const bare = (a) => a && Object.fromEntries(Object.entries(a).filter(([k]) => k !== 'op' && k !== 'id'));
  try {
    const caps7 = conn7.info?.capabilities || [];
    ok(caps7.includes('codex-own-thread') && caps7.indexOf('codex-own-thread') === caps7.indexOf('remoteapp-facts') + 1 && caps7.indexOf('run-stream-end') === caps7.indexOf('codex-own-thread') + 1 && caps7[caps7.length - 1] === 'stream-audio',
      'B-7e2d r14710: the REAL agent advertises codex-own-thread in its hello — after remoteapp-facts, before run-stream-end; the list still ends at stream-audio');
    const asked7 = Date.now(), sidA = `b7e2d-a-${process.pid}`, sidB = `b7e2d-b-${process.pid}`, bridge = bridgeOf(BR7);
    const tA = await termVia(bridge, sidA, 1), tB = await termVia(bridge, sidB, 2);
    const held = await factWithin(() => tA.pid > 1 && tB.pid > 1 && holdsFile(tA.pid, tA.file) && holdsFile(tB.pid, tB.file));
    const { a: [aA, aB], asks: asks7 } = await askRead(() => Promise.all([dm.codexOwnThread(sidA), dm.codexOwnThread(sidB)]));   // asked together: one walk on the agent
    const aX = await dm.codexOwnThread(`b7e2d-none-${process.pid}`);
    ok(held && !!aA && aA.threadId === tid7(1) && aA.kind === 'primary' && !!aB && aB.threadId === tid7(2) && !!aX && aX.state === 'not-held'
       && JSON.stringify(Object.keys(bare(aA)).sort()) === JSON.stringify(['kind', 'openedAt', 'state', 'threadId']) && [aA, aB].every((a) => Number.isInteger(a.openedAt) && a.openedAt >= asked7 && a.openedAt <= Date.now()) && !JSON.stringify([aA, aB]).includes(home),
      held ? `B-7e2d r14710 (MUST 1): END TO END THROUGH THE DIAL BRIDGE on the REAL agent — once each stand-in holds its rollout (a fact), the two asked together answer each its own thread by the conversation's id alone, the id, the kind and when that terminal's program was started, and nothing else; an id with no terminal: not-held (${JSON.stringify({ aA: bare(aA), aB: bare(aB), aX: bare(aX), asks: asks7 })})`
        : `B-7e2d r14710 (MUST 1) NOT FORMED — the two terminals' stand-ins did not hold their rollouts inside CEIL_MS ${CEIL_MS} ms (${JSON.stringify({ pids: [tA.pid, tB.pid] })})`);
    // …and what asking again may hide: nothing. A walk that is never known is asked NOT_YET_ASKS times and stays «unread», for the leg above to be red by; one not known twice is read at the third; a «none» is no «not yet»
    const says = (states) => { let k = 0; return askRead(async () => [{ state: 'own' }, { state: states[Math.min(k++, states.length - 1)] }], 1); }, never7 = await says(['unread']), third7 = await says(['unread', 'unread', 'own']), none7 = await says(['none', 'own']);
    ok(NOT_YET7 > 1 && WALK_KEPT_MS > 50 && never7.asks === NOT_YET7 && never7.a[1].state === 'unread' && third7.asks === 3 && third7.a[1].state === 'own' && none7.asks === 1 && none7.a[1].state === 'none', `r18302: the leg asks again on «unread» alone, as many times as the product counts before it starts the release's road too, each time once the kept walk is over (${WALK_KEPT_MS} ms): never known, ${never7.asks} asks and still «${never7.a[1].state}»; known at the third, ${third7.asks}; «none», ${none7.asks}`);
    // ROW B-9a0f, STEP THREE: WHO STANDS IN FRONT, from the real agent. A stand-in that keeps a lock for each conversation it has open, as a Codex does (this node under that name); a line typed into it begins another one, in which nobody has spoken. The first question makes the watch of
    // that folder; the change is heard as the machine's own push, and the next answer names the new one
    const LOCKS7 = "const fs = require('fs'), p = require('path'), [locks, day] = process.argv.slice(1); fs.mkdirSync(locks, { recursive: true }); let n = 0; const id = () => { const h = Date.now().toString(16).padStart(12, '0'); return h.slice(0, 8) + '-' + h.slice(8) + '-7000-8000-' + String(++n).padStart(12, '0'); }, begin = (spoken) => { const t = id(); fs.openSync(p.join(locks, t + '.lock'), 'w'); if (spoken) { const f = p.join(day, 'rollout-2026-12-31T09-00-0' + n + '-' + t + '.jsonl'); fs.writeFileSync(f, JSON.stringify({ type: 'session_meta', payload: { id: t, cwd: '/', timestamp: '2026-12-31T09:00:00Z', source: 'cli' } }) + String.fromCharCode(10)); fs.openSync(f, 'r'); } }; begin(true); process.stdin.on('data', () => begin(false)); setInterval(() => { }, 60000);";
    const locks7 = path.join(home, '.codex', 'thread-writer-locks'), sidF = `b9a0f-${process.pid}`, idsF = () => { try { return fs.readdirSync(locks7).filter((f) => f.endsWith('.lock')).map((f) => f.slice(0, -5)).sort((a, b) => a.slice(-4).localeCompare(b.slice(-4))); } catch { return []; } };
    let rangF = 0; dm.onCodexLocks(() => { rangF++; }); const tF = await termVia(bridge, sidF, 0, { cmd: codex7, args: ['-e', LOCKS7, locks7, day7] });
    const frontF = async (want) => { let a = null; const end = Date.now() + CEIL_MS; do { a = await dm.codexOwnThread(sidF, { front: true }); if (a && a.front && a.front.state === 'own' && a.front.cid === want()) return a; await new Promise((res) => setTimeout(res, 50)); } while (Date.now() < end); return a; };
    const oneF = await frontF(() => idsF()[0]), againF = await dm.codexOwnThread(sidF, { front: true }), plainF = await dm.codexOwnThread(sidF); tF.A.data(1, Buffer.from('n\n')); const heardF = await factWithin(() => rangF > 0), twoF = await frontF(() => idsF()[1]), [firstF, nextF] = idsF();
    ok(!!firstF && !!nextF && oneF.front.cid === firstF && oneF.front.made === 'now' && oneF.front.answered === true && againF.front.told === true && !('front' in plainF) && plainF.threadId === firstF && heardF === true && twoF.front.cid === nextF && twoF.front.answered === false && twoF.front.made === 'now' && JSON.stringify(twoF.front.spoke) === JSON.stringify([firstF]) && twoF.front.readAt >= twoF.front.since && twoF.state === 'none' && !JSON.stringify([oneF, twoF]).includes(home),
      `row B-9a0f, step three: the REAL agent says which conversation stands in front, that it was begun there and whether somebody has spoken in it; it rings as another one is begun, and names that one, with the first one still open; an older hub's question has the answer of before (${JSON.stringify({ one: oneF && oneF.front, told: againF.front && againF.front.told, rang: rangF, two: twoF && twoF.front })})`);
    tF.A.control({ op: 'kill-session', chan: 1 }); dm.onCodexLocks(null);
    // RED: the bridge without the id (the unit's first tip) — the terminal opened, held, and the op names nothing under its id
    const noIdSrc = editAnchor(fs.readFileSync(path.join(REPO, 'src/dial-session-bridge.js'), 'utf-8'), 'manualCredit: true, sid });', 'manualCredit: true });', 'src/dial-session-bridge.js');
    const NoId = mutantCopies('sysinfo-op-b7e2d-bridge', REPO).load('src/dial-session-bridge.js', noIdSrc, 'b7e2d-bridge-no-id');
    const sidR = `b7e2d-r-${process.pid}`, tR = await termVia(bridgeOf(NoId), sidR, 3);
    const heldR = await factWithin(() => tR.pid > 1 && holdsFile(tR.pid, tR.file));
    const aR = await dm.codexOwnThread(sidR);
    ok(heldR && !!aR && aR.state === 'not-held', heldR
      ? `B-7e2d r14710 (MUST 1) RED — the bridge without the id: its terminal holds its rollout, and the op answers not-held (${JSON.stringify({ aR: bare(aR) })})`
      : `B-7e2d r14710 (MUST 1) RED NOT FORMED — the red's terminal (the bridge without the id) did not hold its rollout inside CEIL_MS ${CEIL_MS} ms: the red proves nothing (r14722 (c))`);
    // the end — the attach's own kill-session; its session-exit (a fact); then ONE ask: the agent holds nothing under that id
    tA.A.control({ op: 'kill-session', chan: 1 });
    const exitA = await factWithin(() => tA.ctl.some((m) => m.op === 'session-exit'));
    const afterA = await dm.codexOwnThread(sidA);
    ok(exitA && !!afterA && afterA.state === 'not-held', `B-7e2d r14710: the terminal ended (its session-exit, a fact) — the agent holds nothing under its id any more (${JSON.stringify(bare(afterA))})`);
    // an agent whose hello lacks the word: never asked — and the RED, the client's gate taken out, caught by RED_HANG_MS
    const withoutWord = caps7.filter((c) => c !== 'codex-own-thread');
    const standOf = () => { const s = { asked: 0 }; s.connect = async () => ({ info: { capabilities: withoutWord } }); s._request = () => { s.asked++; return new Promise(() => { }); }; return s; };
    const old = standOf(); let oldErr = null; try { await DeviceManager.prototype.codexOwnThread.call(old, sidB); } catch (e) { oldErr = e; }
    const clientSrc7 = fs.readFileSync(path.join(REPO, 'src/agentd/client.js'), 'utf-8');
    const noGate = mutantCopies('sysinfo-op-b7e2d', REPO).load('src/agentd/client.js', editAnchor(clientSrc7, "    if (!conn.info?.capabilities?.includes?.('codex-own-thread')) { const e = new Error('daemon lacks codex-own-thread (capabilities gate)'); e.code = 'host_needs_daemon'; throw e; }\n", '', 'src/agentd/client.js'), 'b7e2d-nogate').DeviceManager;
    const red = standOf(); const redOut = await Promise.race([noGate.prototype.codexOwnThread.call(red, sidB).then(() => 'answered', () => 'refused'), new Promise((res) => setTimeout(() => res('hung'), RED_HANG_MS))]);
    ok(!!oldErr && oldErr.code === 'host_needs_daemon' && old.asked === 0 && redOut === 'hung' && red.asked === 1,
      `B-7e2d r14710: an agent whose hello lacks codex-own-thread is NEVER asked (host_needs_daemon, nothing sent). RED (the gate taken out): the op goes out and is still unanswered at this leg's own bound, RED_HANG_MS ${RED_HANG_MS} ms (${JSON.stringify({ old: old.asked, redOut, red: red.asked })})`);
    // 4f″. Row B-8656 (主开发 r17851): THE SAME FOR CLAUDE's PROGRAM, whose lock file under the agent's own home names its conversation — each terminal a stand-in `claude` (this node under that name, never the real one) that writes such
    // a file for itself. Asked together: each its own id, whether it began there, and when that terminal was opened; one whose file was there before the terminal is an older one; after the end nothing is held; an agent without the word is never asked
    const claude7 = path.join(bin7, 'claude'); fs.symlinkSync(process.execPath, claude7);
    const cid7 = (n) => `8656beef-0000-4000-8000-${String(n).padStart(12, '0')}`, sess7 = path.join(home, '.claude', 'sessions'), lockOf = (n) => { try { return fs.readdirSync(sess7).filter((f) => f.endsWith('.json')).map((f) => path.join(sess7, f)).find((f) => fs.readFileSync(f, 'utf8').includes(cid7(n))) || null; } catch { return null; } }, proj7 = path.join(home, '.claude', 'projects', require(path.join(REPO, 'src/session-store.js')).cwdToProjectDir(home));
    const LOCKS = "const fs=require('fs'),d=process.argv[1]+'/.claude/sessions',s=fs.readFileSync('/proc/self/stat','utf8');fs.mkdirSync(d,{recursive:true});fs.writeFileSync(d+'/'+process.pid+'.t',JSON.stringify({pid:process.pid,sessionId:process.argv[2],cwd:process.argv[1],startedAt:Date.now(),procStart:s.slice(s.lastIndexOf(')')+2).split(' ')[19]}));fs.renameSync(d+'/'+process.pid+'.t',d+'/'+process.pid+'.json');setInterval(()=>{},60000)";
    const oldFile = path.join(proj7, `${cid7(3)}.jsonl`); fs.mkdirSync(proj7, { recursive: true }); fs.writeFileSync(oldFile, '{}\n'); await new Promise((r) => setTimeout(r, 20)); fs.appendFileSync(oldFile, '{}\n'); const os7 = fs.statSync(oldFile), keeps7 = os7.birthtimeMs > 0 && os7.birthtimeMs < os7.ctimeMs;
    const from7 = Date.now(), cl = []; for (const n of [1, 2, 3]) cl.push(await termVia(bridge, `b8656-${n}-${process.pid}`, 0, n === 2 ? { cmd: '/bin/sh', args: ['-c', '"$0" "$@"; :', claude7, '-e', LOCKS, home, cid7(n)] } : { cmd: claude7, args: ['-e', LOCKS, home, cid7(n)] }));   // (the second one's program stands below the terminal's root, a shell that waits for it)
    const wrote7 = await factWithin(() => cl.every((t, i) => t.pid > 1 && !!lockOf(i + 1))) && path.basename(lockOf(1)) === `${cl[0].pid}.json` && path.basename(lockOf(2)) !== `${cl[1].pid}.json`, [c1, c2, c3] = await Promise.all(cl.map((t) => dm.claudeOwnConversation(t.sid))), cx = await dm.claudeOwnConversation(`b8656-none-${process.pid}`);
    ok(wrote7 && [c1, c2, c3].every((a, i) => a.state === 'own' && a.cid === cid7(i + 1) && a.openedAt >= from7 && a.openedAt <= Date.now()) && c1.began === true && c2.began === true && cx.state === 'not-held' && JSON.stringify(Object.keys(bare(c1)).sort()) === JSON.stringify(['answered', 'began', 'cid', 'openedAt', 'readAt', 'since', 'state']) && c1.answered === false && c1.readAt >= from7 && c1.readAt <= Date.now() && !JSON.stringify([c1, c2, c3]).includes(home),
      `row B-8656: END TO END THROUGH THE DIAL BRIDGE on the REAL agent — three terminals asked together answer each the conversation of its own program, begun there while nothing is written of it, and when that terminal was opened; no folder, and an id with no terminal: not-held (${JSON.stringify({ wrote7, c1: bare(c1), c2: bare(c2), cx: bare(cx) })})`);
    ok(keeps7 ? c3.began === false && c3.bornAt === Math.floor(os7.birthtimeMs) : c3.began === null && ['no-birth', 'birth-moves'].includes(c3.why), `row B-8656: …and one whose file was there before its terminal is an older conversation${keeps7 ? '' : ' (this file system keeps no birth time: not known, by name)'} (${JSON.stringify(bare(c3))})`);
    // row B-1c52: …AND WHAT ITS PROGRAM SAYS OF ITSELF in that same file, asked once for all of them: the first waits for a permission, the second (below its shell) works, the third's record has no such word. A word, a kind, a time: nothing else crosses
    { const at = Date.now() - 1000, words = (n, more) => { const f = lockOf(n), was = JSON.parse(fs.readFileSync(f, 'utf8')); fs.writeFileSync(f + '.t', JSON.stringify({ ...was, ...more })); fs.renameSync(f + '.t', f); };
      words(1, { status: 'waiting', waitingFor: 'permission prompt', statusUpdatedAt: at }); words(2, { status: 'busy', statusUpdatedAt: at }); const t0 = Date.now(), v = await dm.claudeTerminalsSay([...cl.map((t) => t.sid), `b8656-none-${process.pid}`]), says = v.says.map(({ sid, told, ...x }) => x);
      ok(JSON.stringify(says) === JSON.stringify([{ state: 'own', is: 'waiting', kind: 'permission', at }, { state: 'own', is: 'working', kind: null, at }, { state: 'own' }, { state: 'not-held' }]) && v.saidAt >= t0 && v.saidAt <= Date.now() && v.says.slice(0, 3).every((x) => x.told === false) && !JSON.stringify(v).includes(home) && !/8656beef/.test(JSON.stringify(v)), `row B-1c52: on the REAL agent one question answers for each terminal what its program says of itself, by this machine's clock, and names no folder and no conversation (${JSON.stringify(says)})`);
      await dm.watchDiscovery(() => { }); const seen7 = (await dm.claudeTerminalsSay(cl.map((t) => t.sid))).says; ok(seen7.length === 3 && seen7.every((x) => x.state === 'own' && x.told === true), `row B-1c52: a change of their records is told by the watch this link asked for, and the agent says so only while that watch stands: before it, no (${JSON.stringify(seen7)})`);
      const toldOf = async () => (await dm.claudeTerminalsSay(cl.map((t) => t.sid))).says.map((x) => [x.state, x.told]), away7 = sess7 + '.away'; fs.renameSync(sess7, away7); let gone8 = await toldOf(); for (const end = Date.now() + CEIL_MS; gone8.some(([, told]) => told) && Date.now() < end; gone8 = await toldOf()) await new Promise((r) => setTimeout(r, 20));
      fs.renameSync(away7, sess7); const back8 = await toldOf(); ok(JSON.stringify(gone8) === JSON.stringify(Array(3).fill(['unread', false])) && JSON.stringify(back8) === JSON.stringify(Array(3).fill(['own', false])), `row B-1c52: their folder is taken away while the link stands, and comes back: no watch is on it any more, and the agent says so, so that the hub asks by itself (${JSON.stringify({ gone8, back8 })})`);
      const lacks = caps7.filter((c) => c !== 'claude-terminals-say'), old = { asked: 0, connect: async () => ({ info: { capabilities: lacks } }), _request: async () => { old.asked++; return {}; } }; ok(caps7.includes('claude-terminals-say') && await DeviceManager.prototype.claudeTerminalsSay.call(old, ['x']).then(() => null, (e) => e.code) === 'host_needs_daemon' && old.asked === 0, 'row B-1c52: an agent whose hello lacks the word is never asked'); }
    // …AND WHAT ITS PROGRAM GOES ON WITH (line 9, 主开发 r17915): its lock names another one, a branch of the first that was answered in. Asked with the moment of the last look, that machine looks again, for an answer it still keeps is of before; and what the law of such a window needs of that file comes with it
    const parent7 = path.join(proj7, `${cid7(1)}.jsonl`), next7 = path.join(proj7, `${cid7(4)}.jsonl`), at7 = Date.now(), rec7 = (type, more) => JSON.stringify({ type, timestamp: new Date(at7).toISOString(), ...more }) + '\n'; fs.writeFileSync(parent7, '{}\n'); await new Promise((r) => setTimeout(r, 20)); fs.appendFileSync(parent7, '{}\n');
    fs.writeFileSync(next7, rec7('user', { sessionId: cid7(4), forkedFrom: { sessionId: cid7(1), messageUuid: 'x' } }) + rec7('assistant', { sessionId: cid7(4), message: { role: 'assistant' } }));
    const lock7 = lockOf(1), was7 = JSON.parse(fs.readFileSync(lock7, 'utf8')); fs.writeFileSync(lock7 + '.t', JSON.stringify({ ...was7, sessionId: cid7(4), sessionSince: at7 })); fs.renameSync(lock7 + '.t', lock7); const on7 = await dm.claudeOwnConversation(cl[0].sid, { after: (await dm.claudeOwnConversation(cl[0].sid)).readAt });
    ok(on7.state === 'own' && on7.cid === cid7(4) && on7.since === at7 && on7.parent === cid7(1) && on7.answered === true && on7.firstAt === at7 && on7.readAt > c1.readAt && (keeps7 ? on7.bornAt === Math.floor(fs.statSync(next7).birthtimeMs) : !('bornAt' in on7)) && !JSON.stringify(on7).includes(home), `row B-8656: its program goes on with a branch: asked with the moment of its last look the agent looks again, and says which one, since when, of which one it is a branch, that it was answered in, when its first record and its file were made; no folder (${JSON.stringify(bare(on7))})`);
    for (const f of [parent7, next7]) fs.rmSync(f, { force: true });
    cl[0].A.control({ op: 'kill-session', chan: 1 }); const exit7 = await factWithin(() => cl[0].ctl.some((m) => m.op === 'session-exit')), after7 = await dm.claudeOwnConversation(cl[0].sid);
    ok(exit7 && after7.state === 'not-held' && after7.cid === null, `row B-8656: its terminal ended: nothing is held under its id any more (${JSON.stringify(bare(after7))})`);
    const GATE8 = "    if (!conn.info?.capabilities?.includes?.('claude-own-conversation')) throw Object.assign(new Error('this machine\\'s agent does not know claude-own-conversation (capabilities gate)'), { code: 'host_needs_daemon' });\n", lacks8 = caps7.filter((c) => c !== 'claude-own-conversation');
    const stand8 = () => { const s = { asked: 0 }; s.connect = async () => ({ info: { capabilities: lacks8 } }); s._request = async () => { s.asked++; return {}; }; return s; }, a8 = stand8(), b8 = stand8(), no8 = await DeviceManager.prototype.claudeOwnConversation.call(a8, 'x').then(() => null, (e) => e.code);
    await mutantCopies('sysinfo-op-b8656', REPO).load('src/agentd/client.js', editAnchor(clientSrc7, GATE8, '', 'src/agentd/client.js'), 'b8656-nogate').DeviceManager.prototype.claudeOwnConversation.call(b8, 'x');
    ok(lacks8.length === caps7.length - 1 && no8 === 'host_needs_daemon' && a8.asked === 0 && b8.asked === 1, 'row B-8656: an agent whose hello lacks the word is never asked (RED: the client without its gate asks it)');
    for (const n of [1, 2, 3, 4]) { const f = lockOf(n); if (f) fs.rmSync(f, { force: true }); } fs.rmSync(oldFile, { force: true });
  } finally {
    for (const t of opened) { try { t.A.control({ op: 'kill-session', chan: 1 }); } catch { } try { t.bridge.close(t.sid); } catch { } }
    await factWithin(() => opened.every((t) => !(t.pid > 1) || gone7(t.pid)));
    for (const t of opened) { try { t.sock.destroy(); } catch { } }
  }
}

// 4g. B-7e2d (主开发 r14710 (4), (5), (7)): THE AGENT's PIECES IN THEIR PURE FORM, and the source pins moved here (a FAST suite) from the
// heavy parity suite. ONE walk at a time: two sids asked together start one child, its answer kept, a failed child not known; the child's
// answer bounded (past 1000 rows not known, no path); the record's guards (dropped at ITS exit, a newer open keeps its own, another hub's
// link answered nothing) — with ONE mutant red each for the walk's join and the record's guard.
{
  const DFg = require(path.join(REPO, 'src/discovery-facts.js')), CSg = require(path.join(REPO, 'src/codex-session-store.js'));
  const dfSrcG = fs.readFileSync(path.join(REPO, 'src/discovery-facts.js'), 'utf-8'), csSrcG = fs.readFileSync(path.join(REPO, 'src/codex-session-store.js'), 'utf-8');
  ok(CSg.ownThreadOf === DFg.ownThreadOf && !/function ownThreadOf\(/.test(csSrcG) && (dfSrcG.match(/function ownThreadOf\(/g) || []).length === 1,
    'B-7e2d r14696 (D1, moved here by r14710 (5)): ownThreadOf MOVED to discovery-facts — the store\'s is the SAME function object, the store\'s text holds no copy, the module holds the one');
  const ROWg = { path: '/home/x/.codex/sessions/rollout-a.jsonl', threadId: '7e2d0000-0000-4000-8000-000000000099', pid: 4242, start: 'l123', boot: 'b', chain: [{ pid: 4241, start: 'l120' }], kind: 'primary' };
  const keeperOf = (Lib) => { const s = { runs: 0, pend: [], t: 0 }; s.walk = Lib.ownWalkKeeper({ runChild: (cb) => { s.runs++; s.pend.push(cb); }, keepMs: 5000, now: () => s.t }); return s; };
  const K = keeperOf(DFg);
  const p1 = K.walk(), p2 = K.walk(); K.pend.shift()(null, JSON.stringify({ procfs: true, holders: [ROWg] }));
  const [w1, w2] = await Promise.all([p1, p2]);
  K.t = 4000; const w3 = await K.walk();
  K.t = 9500; const p4 = K.walk(); K.pend.shift()(new Error('the child failed')); const w4 = await p4;
  const joinCut = mutantCopies('sysinfo-op-b7e2d-walk', REPO).load('src/discovery-facts.js', editAnchor(dfSrcG, '    if (cur && !cur.done) return cur.p;\n', '', 'src/discovery-facts.js'), 'b7e2d-walk-no-join');
  const KR = keeperOf(joinCut); KR.walk(); KR.walk();
  ok(K.runs === 2 && w1 === w2 && w3 === w1 && Array.isArray(w1.holders) && w1.holders.length === 1 && !('path' in w1.holders[0]) && w4.procfs === null && w4.holders === null && KR.runs === 2,
    `B-7e2d r14710 (4): ONE WALK AT A TIME — two sids asked together start ONE child, its answer kept 5 s, a new walk after; a failed child: not known; the rows carry no path. RED (the in-flight join taken out): the two asks start two children (${JSON.stringify({ runs: K.runs, red: KR.runs })})`);
  const many = Array.from({ length: 1001 }, () => ROWg);
  ok(DFg.holdersAnswerOf({ procfs: true, holders: many }).holders === null && DFg.holdersForJudge({ listHolders: () => many, procfs: true }).holders === null
     && DFg.holdersForJudge({ procfs: false }).procfs === false && DFg.holdersForJudge({ listHolders: () => null, procfs: true }).holders === null
     && JSON.stringify(Object.keys(DFg.holdersForJudge({ listHolders: () => [ROWg], procfs: true }).holders[0]).sort()) === JSON.stringify(['boot', 'chain', 'kind', 'pid', 'start', 'threadId']),
    'B-7e2d r14710 (4): the walk child\'s answer — past 1000 rows NOT KNOWN (never a part of it), no process file system said so, a walk not read not known, each row what the judge needs and no path (≤ 2 MiB, OWN_HOLDERS_CHILD_MAX_BYTES)');
  const tableRun = (Lib) => { const T = Lib.ownRootsTable(); const r1 = T.open({ sid: 's1', pid: 10, hub: 'hk1' }); const r2 = T.open({ sid: 's1', pid: 11, hub: 'hk1' }); T.exit(r1);
    const kept = T.heldFor('s1', 'hk1'), other = T.heldFor('s1', 'hk2'), keyless = T.heldFor('s1', null); T.exit(r2); return { kept: kept === r2, other, keyless, after: T.heldFor('s1', 'hk1') }; };
  const tg = tableRun(DFg);
  const guardCut = mutantCopies('sysinfo-op-b7e2d-roots', REPO).load('src/discovery-facts.js', editAnchor(dfSrcG, '    exit(rec) { if (rec && t.get(rec.sid) === rec) t.delete(rec.sid); },\n', '    exit(rec) { if (rec) t.delete(rec.sid); },\n', 'src/discovery-facts.js'), 'b7e2d-roots-no-guard');
  const tr = tableRun(guardCut);
  ok(tg.kept && tg.other === null && tg.keyless === null && tg.after === null && tr.kept === false,
    `B-7e2d r14710 (5), (7): the record — dropped at ITS terminal's exit only (a newer open under the same id keeps its own), held FOR the hub whose link opened it (another hub's link, or one with no key: nothing). RED (the exit's guard taken out): the older terminal's end drops the newer one's record (${JSON.stringify({ tg, tr: { kept: tr.kept } })})`);
  // row B-8656: …and Claude's op asks the same table. A terminal that a link of ANOTHER hub opened is not held for this one's: not-held, and nothing is read for it. RED: a table that does not look whose link asks
  const rootsAny = mutantCopies('sysinfo-op-b8656-roots', REPO).load('src/discovery-facts.js', editAnchor(dfSrcG, 'return r && (r.hub || null) === (hub || null) ? r : null; },', 'return r || null; },', 'src/discovery-facts.js'), 'b8656-roots-any-hub');
  const asHub = async (Lib, hub) => { const T = Lib.ownRootsTable(); let walks = 0; T.open({ sid: 's1', pid: 10, hub: 'hk1', openedAt: 5, birth: Promise.resolve({ pid: 10, start: 'l5' }) }); const a = await require(path.join(REPO, 'src/claude-lock-rule.js')).answerFor(T.heldFor('s1', hub), { walk: async () => { walks++; return new Map([['10 l5', { pid: 10, start: 'l5', state: 'none' }]]); }, platform: 'linux' }); return [a.state, a.openedAt || null, walks]; };
  const far = [await asHub(DFg, 'hk2'), await asHub(DFg, null), await asHub(DFg, 'hk1'), await asHub(rootsAny, 'hk2')];
  ok(JSON.stringify(far) === JSON.stringify([['not-held', null, 0], ['not-held', null, 0], ['none', 5, 1], ['none', 5, 1]]) && fs.readFileSync(path.join(REPO, 'src/agentd/agentd.js'), 'utf-8').includes("if (msg.op === 'claude-own-conversation') {\n        const rec = OWN_ROOTS.heldFor(msg.sid, linkHub),"),
    `row B-8656: a link of another hub, or of one that names no key, is told not-held for this hub's terminal and nothing is read for it (RED: a table that answers any hub; ${JSON.stringify(far)})`);
  // D8 (moved here by r14710 (5)): THE WIRING — the bridge opens under its own id; the create and the restore arm the device witness; the
  // picker stops once the device's answer gave the id; the agent records the root with its link's hub at the open, drops it through the
  // table at the exit, answers only heldFor this link's hub
  const rd = (f) => fs.readFileSync(path.join(REPO, f), 'utf-8');
  const wcG = rd('src/ws-create.js'), brG = rd('src/server/boot-restore.js'), adG = rd('src/agentd/agentd.js'), bgG = rd('src/dial-session-bridge.js');
  ok(/env: msg\.env, manualCredit: true, sid \}\);/.test(bgG)
     && /\} else if \(codexRoad === 'picker' && session\._agentdSession && hosts && typeof hosts\.connectedDevice === 'function'\) \{/.test(wcG)
     && /ownAsync: codexStore\.deviceOwnThreadAsk\(\{ deviceOf: \(\) => hosts\.connectedDevice\(session\.host\), sid: id, opening: \(\) => OPS\.openedSince\(id, session\) \}\)/.test(wcG)
     && /if \(session\.backendSessionId\) \{ delete session\._codexPicking; return; \}/.test(wcG)
     && /ownAsync: CSd\.deviceOwnThreadAsk\(\{ deviceOf: \(\) => hosts\.connectedDevice\(s\.host\), sid: id, opening: \(\) => require\('\.\/conversation-ops\.js'\)\.openedSince\(id, s\) \}\)/.test(brG)
     && /OWN_ROOTS\.open\(\{ sid, pid: proc\.pid, hub: linkHub, openedAt, birth: require\('\.\/\.\.\/discovery-facts\.js'\)\.rootBirthAsync\(proc\.pid\) \}\)/.test(adG)
     && adG.split('const openedAt = Date.now();').length === 2 && /const openedAt = Date\.now\(\);[^\n]*\n\s+const proc = pty\(\)\.spawn\(cmd, args \|\| \[\], \{/.test(adG) && (dfSrcG.match(/ownThreadAnswerOf\(\{ \.\.\.a, openedAt: rec \? rec\.openedAt : null \}\)/g) || []).length === 1 && adG.includes('DF.codexAnswerFor(rec, { front, after, walk: ownHoldersWalk,')
     && /OWN_ROOTS\.exit\(own\);/.test(adG) && /\brec = OWN_ROOTS\.heldFor\(msg\.sid, linkHub\), front = msg\.front === true,/.test(adG)
     && /linkHub = typeof msg\.hubPub === 'string' && msg\.hubPub \? msg\.hubPub : null;/.test(adG),
    'B-7e2d r14696 / r14710 (D8, moved here): the bridge opens under its own id; the create and the restore arm the device witness for a terminal on a paired machine; a running picker stops once the device gave the id; the agent records the root with its link\'s hub at the open, and the time read just before its program starts (round 572: a thread begun there is no older), drops it through the table at the exit, and answers only for this link\'s hub, with that time');
  // r14722 (MUST): A PICK ALREADY IN FLIGHT NEVER OVERWRITES THE THREAD THE DEVICE PROVED — the create picker's own adoption lines, lifted
  // from src/ws-create.js and run: the pick held in its holders walk by THIS LEG's own hold, the device's own answer landed meanwhile, the
  // walk released — the id stays the device's and the pick ends. RED (today's line: no look at the id before the adoption): the guess
  // replaces the proven thread
  const PICK_OPEN = 'codexStore.pickStands(activeSessions, id, tid).then((ok) => {';
  const PICK_CHECK = "                  if (session.backendSessionId) { delete session._codexPicking; return; }   // B-7e2d (r14722): an id set while the pick waited (its device's own answer) ends the pick — as the restore's picker looks again\n";
  const pickOf = (src) => { const a = src.indexOf(PICK_OPEN), b = a < 0 ? -1 : src.indexOf('\n                });\n', a); return a < 0 || b < 0 ? null : src.slice(a, b + '\n                });'.length); };
  const PROVEN = '7e2d0000-0000-4000-8000-0000000000a1', GUESS = '7e2d0000-0000-4000-8000-0000000000b2';
  const pickScene = async (snippet) => {
    let release = null; const hold = new Promise((r) => { release = r; });
    const S = { _codexPicking: true }, act = new Map([['wP', S]]); let adopts = 0;
    const run = new Function('codexStore', 'activeSessions', 'id', 'tid', 'session', 'adoptCodexThread', 'matched', 'tryCapture', 'attempts', 'setTimeout', 'return ' + snippet);
    const p = run({ pickStands: () => hold }, act, 'wP', GUESS, S, (t) => { adopts++; S.backendSessionId = t; return true; }, {}, () => { }, 5, () => { });
    S.backendSessionId = PROVEN;   // the device's own answer landed while the pick waited in its walk
    release(true); await p;
    return { id: S.backendSessionId === PROVEN ? 'proven' : S.backendSessionId === GUESS ? 'guess' : String(S.backendSessionId), adopts, picking: !!S._codexPicking };
  };
  const pickNow = pickOf(wcG), pickToday = pickNow ? pickNow.replace(PICK_CHECK, '') : null;
  const pk = pickNow ? await pickScene(pickNow) : null, pkRed = pickToday && pickToday !== pickNow ? await pickScene(pickToday) : null;
  ok(!!pk && pk.id === 'proven' && pk.adopts === 0 && pk.picking === false && !!pkRed && pkRed.id === 'guess' && pkRed.adopts === 1,
    `B-7e2d r14722 (MUST): a pick already in flight never overwrites the thread the device proved — the create picker's own adoption lines, the pick held in its walk by this leg's hold, the device's answer landed, the walk released: the id stays the device's and the pick ends. RED (today's line, no look at the id): the guess replaces it (${JSON.stringify({ pk, pkRed })})`);
}

try { await dm.stop?.(); } catch { }
// B-b403 (lane bl-scratch, 2026-11-17): the daemon is setsid-detached by design (it outlives a hub), and dm.stop() drops the link
// only — so it outlived every run, adopted by the user manager. The suite ends the daemon of its own root, and waits.
{
  let e = null; daemonEnded = true; try { e = endDaemonsAndWait(AGENT_ROOT); } catch (err) { e = { error: err.message }; }
  ok(!!e && e.pids?.length >= 1 && e.gone === true, `B-b403: the suite ends its device daemon (by its own root's identity) before it ends (${JSON.stringify(e)})`);
}
// B-b403 cure 2's legs (the pid road off /tmp, on stand-in daemons) are gone with the road (主开发 r11709 (A)): this suite's root is a
// scratchDir, always under /tmp, so the birth-record ender always takes it. The three refusals those legs proved stand proven FOR THE
// BIRTH-RECORD ENDER in test-scratch-reaper's B-442c scene (endDaemonsOf, over the identity reader endDaemonIdsOf that
// endDaemonsAndWait calls too): a daemon of ANOTHER root is left alive, a process of this root that is not a daemon is left alive
// (one leg, «…and leaves a non-daemon with the same env (a session) and another root's daemon alive»), and a root outside /tmp is
// refused («endDaemonsOf refuses a root outside /tmp (a scratch dir only)»)
// ── 2.369.68: `ps` output past 4 MiB must not empty the top-procs list ──
{
  const os = await import('node:os'); const fs = await import('node:fs'); const path = await import('node:path');
  const dir = mint('fatps');
  const fake = path.join(dir, 'ps');
  // a fake `ps` printing 5.5 MB: 25k rows of ~220 chars in `ps aux` shape
  fs.writeFileSync(fake, `#!/usr/bin/env node
const hdr = 'USER PID %CPU %MEM VSZ RSS TTY STAT START TIME COMMAND';
const rows = [hdr];
for (let i = 1; i <= 25000; i++) rows.push('u ' + i + ' 0.1 0.2 100000 ' + (900000 - i) + ' ? S 18:00 0:00 /bin/proc-' + i + ' ' + 'x'.repeat(180));
process.stdout.write(rows.join('\\n') + '\\n');
`, { mode: 0o755 });
  const src = fs.readFileSync(new URL('../src/sysinfo.js', import.meta.url), 'utf8');
  ok(gateOf(/PS_MAX_BUFFER = (32|64) \* 1024 \* 1024/.test(src)) && !/maxBuffer: [48] \* 1024 \* 1024/.test(src), 'every ps call carries the shared ≥32 MiB bound (64 MiB since the gate-split merge; the 4/8 MiB literals are gone)');
  const { execFileSync } = await import('node:child_process');
  const run = (buf) => execFileSync(process.execPath, ['-e', `
    const cp = require('node:child_process'); const orig = cp.execFile;
    cp.execFile = (cmd, args, opts, cb) => orig(cmd, args, { ...opts, maxBuffer: ${buf} }, cb);
    const si = require(${JSON.stringify(path.resolve('src/sysinfo.js'))});
    si.read(process.cwd()).then((r) => { console.log(JSON.stringify({ n: (r.procs || []).length, pid: r.procs?.[0]?.pid, rss: r.procs?.[0]?.rss })); });
  `], { env: { ...process.env, PATH: dir + ':' + process.env.PATH }, encoding: 'utf8', timeout: 60000 }).trim();
  const fixed = JSON.parse(run(32 * 1024 * 1024));
  ok(fixed.n > 0 && gateOf(Number.isFinite(fixed.rss)) && fixed.pid === 1, `a 5.5 MB ps table still yields top procs (${fixed.n} rows, top pid ${fixed.pid})`);
  const old = JSON.parse(run(4 * 1024 * 1024));
  ok(old.n === 0, 'NEGATIVE CONTROL: the old 4 MiB bound turns the same table into an EMPTY list (the gate-red shape)');
  fs.rmSync(dir, { recursive: true, force: true });
}

// lane ledger-dedup-law F5: THE command-line reader is the shared module's — the memory notice names its stranger with it,
// the bundled daemon carries the same function, and it reads the same command line the process table shows
{
  const si = require(REPO + '/src/sysinfo.js');
  const bundle = fs.readFileSync(path.join(REPO, 'data/bin/vibespace-agentd.js'), 'utf8');
  ok(typeof si.cmdlineHead === 'function' && verdictOf(/function cmdlineHeadOf\(/.test(bundle)), 'F5: cmdlineHead lives in src/sysinfo.js — the daemon bundle carries the same reader (one implementation)');
  const table = await si.listProcs({ max: 2000 });
  const me = table.procs.find((p) => p.pid === process.pid);
  const head = await si.cmdlineHead(process.pid);
  ok(gateOf(me) && gateOf(head) && verdictOf(me.cmd.startsWith(head.replace(/…$/, '').slice(0, 60))), `F5 parity: /proc/<pid>/cmdline's head = the process table's command for the same pid ("${head && head.slice(0, 50)}…")`, { head, cmd: me && me.cmd.slice(0, 120) });
  ok(gateOf(head) && head.length <= si.CMDLINE_HEAD && (await si.cmdlineHead(2 ** 22 + 7)) === null, `F5: bounded (≤ ${si.CMDLINE_HEAD} chars); a pid that is gone answers null, never throws`);
}

// ── B-6ae9 THE POSITIVE CONTROL (主开发 r10202 (6)): each rung over a planted tree, in this process — the mostly-ACTIVE group (above)
// beside the mostly-inactive one the first fix covered, tmpfs (shmem counted: a type), sock (beside «kernel», added once), a kernel with
// no «kernel» field (its parts summed), cgroup v1, a host with no group; the check against the group's total; RED: the tip's figure
{
  const si = require(REPO + '/src/sysinfo.js');
  const v2 = (stat, current) => si.memInfo({ root: plantV2(stat, { current }) });
  const inactive = v2({ ...ACTIVE, active_file: B(1), inactive_file: B(6) }, B(9.2));
  const tmpfs = v2({ ...ACTIVE, file: B(8), shmem: B(1) }, B(10.2));
  const sock = v2({ ...ACTIVE, sock: B(0.5) }, B(9.7));
  const noKernelField = v2({ anon: B(2), file: B(7), active_file: B(6), inactive_file: B(1), shmem: 0, kernel_stack: B(0.05), pagetables: B(0.05), slab_unreclaimable: B(0.1), slab_reclaimable: B(0.1), sock: 0 }, B(9.3));
  const vs = { active: v2(ACTIVE, B(9.2)).used, inactive: inactive.used, tmpfs: tmpfs.used, sock: sock.used, noKernelField: noKernelField.used };
  const K = B(0.2) - B(0.1);   // the kernel's unreclaimable part, as the module subtracts it
  ok(vs.active === B(2) + K && vs.inactive === vs.active && vs.tmpfs === B(3) + K && vs.sock === B(2.5) + K && vs.noKernelField === B(2) + B(0.05) + B(0.05) + B(0.1),
    'B-6ae9 cgroup v2: the mostly-ACTIVE and mostly-inactive caches read the same (neither counted), tmpfs counted (shmem), sock added once beside kernel, a kernel with no «kernel» field summed from its parts', vs);
  const total = (st, current) => current - (st.file - st.shmem) - st.slab_reclaimable;
  ok(v2(ACTIVE, B(9.2)).used === total(ACTIVE, B(9.2)) && [inactive, tmpfs, sock, noKernelField].every((m) => m.used <= m.raw), 'B-6ae9: the check against the group\'s total — used = current − (file − shmem) − slab_reclaimable over a consistent stat, and never above it');
  const v1root = mint('cgroup-v1'), v1d = path.join(v1root, 'sys/fs/cgroup/memory');
  process.on('exit', () => { try { fs.rmSync(v1root, { recursive: true, force: true }); } catch { } });   // B-6ae9: the planted tree ends with the suite (a folder in the suite's stamped root, which goes at exit too)
  fs.mkdirSync(v1d, { recursive: true });
  fs.writeFileSync(path.join(v1d, 'memory.usage_in_bytes'), String(B(9)) + '\n'); fs.writeFileSync(path.join(v1d, 'memory.limit_in_bytes'), String(B(10)) + '\n');
  fs.writeFileSync(path.join(v1d, 'memory.stat'), `total_cache ${B(7)}\ntotal_shmem ${B(1)}\ntotal_rss ${B(2)}\ntotal_inactive_file ${B(1)}\n`);
  const v1 = si.memInfo({ root: v1root });
  ok(v1.source === 'cgroup1' && v1.kind === 2 && v1.used === B(3), `B-6ae9 cgroup v1: usage − total_cache + total_shmem (${(v1.used / G).toFixed(1)} GiB; the tip read 8)`, v1);
  const hostRoot = mint('host');
  process.on('exit', () => { try { fs.rmSync(hostRoot, { recursive: true, force: true }); } catch { } });   // B-6ae9: the planted tree ends with the suite (a folder in the suite's stamped root, which goes at exit too)
  fs.mkdirSync(path.join(hostRoot, 'proc')); fs.writeFileSync(path.join(hostRoot, 'proc/meminfo'), `MemTotal: ${Math.round(os.totalmem() / 1024)} kB\nMemAvailable: ${Math.round(os.totalmem() / 2048)} kB\n`);
  const host = si.memInfo({ root: hostRoot });
  ok(host.source === 'host' && !host.kind && host.used === os.totalmem() - Math.round(os.totalmem() / 2048) * 1024, 'B-6ae9 a host with no group: MemTotal − MemAvailable, unchanged — no kind (its figure did not change)');
  // r10277 (主开发's law: a figure not read is never shown as a healthy one): (1) a group whose TOTAL reads and whose STAT does not —
  // empty (as an unreadable one reads), or with no anonymous field, v2 and v1 — gives the TOTAL, as the release did, with no kind; (2) a
  // stat with no shared-memory field (neither spelling: an older kernel) takes no cache off — the release's figure for its rung — with
  // no kind. RED: the unit's form (the follow's four guards taken out, in a copy) — a green nought, a memory-backed temp folder read low
  const NOT_READ = {
    empty: plantV2({}, { current: B(9.2) }),
    noAnon: plantV2({ file: B(7), inactive_file: B(1) }, { current: B(9.2) }),
    v1noRss: plantV1({ total_cache: B(7), total_shmem: B(1) }, B(9)),
    v2noShm: plantV2({ anon: B(2), file: B(7), active_file: B(6), inactive_file: B(1), kernel: B(0.2), slab_reclaimable: B(0.1), sock: 0 }, { current: B(9.2) }),
    v1noShm: plantV1({ total_cache: B(7), total_rss: B(2), total_inactive_file: B(1) }, B(9)),   // its tmpfs inside the cache, no field to tell it
  };
  const notRead = (mod) => Object.fromEntries(Object.entries(NOT_READ).map(([k, root]) => [k, mod.memInfo({ root })]));
  const nr = notRead(si);
  ok(nr.empty.used === B(9.2) && !nr.empty.kind && nr.noAnon.used === B(9.2) && !nr.noAnon.kind && nr.v1noRss.used === B(9) && !nr.v1noRss.kind,
    'r10277 (1): a group whose total reads and whose stat does not (empty, or with no anonymous field — v2 and v1): the figure is the TOTAL, as the release gave, with no kind (never a green nought)', nr);
  ok(nr.v2noShm.used === B(9.2) - B(1) && !nr.v2noShm.kind && nr.v1noShm.used === B(9) - B(1) && !nr.v1noShm.kind,
    'r10277 (2): a stat with no shared-memory field (neither spelling): no cache taken off — the release\'s figure for its rung (the total less the inactive file cache), with no kind', nr);
  const GUARDS = ["  if (g('anon') == null) return { used: raw, cache: file, anon: 0 };", "  if (g('shmem') == null) return { used: Math.max(0, raw - (g('inactive_file') || 0)), cache: file, anon: g('anon') };",
    '  if (anon == null) return { used: raw, cache, anon: 0 };', "  if (shmem == null) return { used: Math.max(0, raw - (v('total_inactive_file', 'inactive_file') ?? 0)), cache, anon };"];
  const unitForm = siCopy.load('src/sysinfo.js', GUARDS.reduce((t, a) => editAnchor(t, a, '  if (false) { }', 'src/sysinfo.js'), siSrcNow()), 'unit-form'), nrRed = notRead(unitForm);
  ok(nrRed.empty.used === 0 && nrRed.empty.kind === 2 && nrRed.v1noShm.used < B(3) && nrRed.v1noShm.kind === 2,
    `RED (the unit's form — the four guards taken out, in a copy): an unread stat reads a green nought (${nrRed.empty.used} with the new kind) and a memory-backed temp folder reads low (${(nrRed.v1noShm.used / G).toFixed(1)} GiB) (the law above bites)`, nrRed);
  const tipCtl = tipFigure.memInfo({ root: ACTIVE_ROOT });
  ok(Math.round(tipCtl.used / tipCtl.limit * 100) === 82, 'RED (the tip\'s figure on the mostly-ACTIVE group): 82 % — the active file cache counted (the control above bites)');
  // THE GROUP's OWN TWO FACTS, each only when read (r10202 (6)): a fact not read is ABSENT, never nought
  const factsRoot = plantV2(ACTIVE, { current: B(9.2), pressure: 'some avg10=3.50 avg60=1.00 avg300=0.50 total=123\nfull avg10=0.00 avg60=0.00 avg300=0.00 total=0\n', events: 'low 0\nhigh 0\nmax 12\noom 0\noom_kill 2\n' });
  const f1 = si.groupFacts({ root: factsRoot }), f0 = si.groupFacts({ root: ACTIVE_ROOT });
  ok(f1.stallPct10 === 3.5 && f1.kills === 2 && !('stallPct10' in f0) && !('kills' in f0), 'B-6ae9: the group\'s own facts read — pressure «some avg10» and oom_kill — and left OUT when not read (never nought)', { f1, f0 });
  // THE HISTORY's KIND: a sample of the group's figure carries k 2; one without a kind carries none (the panel breaks the line there)
  si.recordSample({ used: B(2), limit: B(10), kind: 2 }, 0.5); const withK = si.history(3600e3).slice(-1)[0];
  si.recordSample({ used: B(2), limit: B(10) }, 0.5); const noK = si.history(3600e3).slice(-1)[0];
  ok(withK.k === 2 && !('k' in noK), 'B-6ae9: a history sample carries the figure\'s kind (k 2), an older one none');
  // r10277 (4): THE COARSE WINDOW's RULE, DRIVEN ACROSS ITS 15-MINUTE BOUNDARY (never matched as text), on a clock the leg holds: a
  // window that holds an older sample is older (no kind); the next window, new samples only, carries k 2. RED: a copy whose window takes
  // its newest sample's kind
  const coarseOf = (mod) => {
    const realNow = Date.now; let t = realNow() + 400 * 864e5;   // far past every real sample: each window holds only these four
    try {
      Date.now = () => t;
      mod.recordSample({ used: B(2), limit: B(10), kind: 2 }, 0.5);                          // a window of its own
      t += 5 * 60e3; mod.recordSample({ used: B(2), limit: B(10) }, 0.5);                    // an older sample inside the next window
      t += 10 * 60e3; mod.recordSample({ used: B(2), limit: B(10), kind: 2 }, 0.5);          // closes it: it holds the older sample
      t += 15 * 60e3; mod.recordSample({ used: B(2), limit: B(10), kind: 2 }, 0.5);          // closes the next: new samples only
      return JSON.stringify(mod.history(2 * 864e5).slice(-3).map((x) => ('k' in x ? x.k : null)));
    } finally { Date.now = realNow; }
  };
  const coarseRed = siCopy.load('src/sysinfo.js', editAnchor(siSrcNow(), '      ...(win.length && win.every((x) => x.k === 2) ? { k: 2 } : {}),', '      ...(pt.k ? { k: pt.k } : {}),', 'src/sysinfo.js'), 'coarse-red');
  const cTip = coarseOf(si), cRed = coarseOf(coarseRed);
  ok(cTip === '[2,null,2]', `r10277 (4): the coarse ring, driven across its boundary — a window holding an older sample is older, the next (new samples only) carries k 2: ${cTip}`);
  ok(cRed === '[2,2,2]', `RED (a window that takes its newest sample's kind, in a copy): the window holding the older sample reads new (${cRed}) (the law above bites)`);
  // THE READERS a person meets: the bar in two parts (theme only), its one sentence, the older figure's one note (the chart's and a
  // remote machine's), the line's break where the kind changes. CONTROL: a reader dropped is named
  const PANEL = [
    ['src/lib/sidebar-rail.js', 'parts.push(bar(d.mem.pct, `${fmt(d.mem.used)} / ${fmt(d.mem.limit)} · ${d.mem.pct}%`, backPct));', 'the bar in two parts'],
    ['src/lib/sidebar-rail.js', "tr('Lighter: {size} of cache the system takes back — not counted.', { size: fmt(back) })", 'its one sentence'],
    ['src/lib/sidebar-rail.js', "if (hostId && !d.mem.kind && /^cgroup/.test(String(d.mem.source || '')))", 'a remote machine\'s older figure'],
    ['src/lib/sidebar-rail.js', "mk('mem', memLine(pts, this._railSysSource, p).values,", 'the chart\'s line from memLine'],
    ['src/lib/sidebar-rail.js', 'const olderNote = ml.older ?', 'the chart\'s one note from memLine'],
    ['public/style.css', '.sys-bar-back { background: var(--text-dim); opacity: .22; }', 'the lighter part, theme only'],
  ];
  const ptext = Object.fromEntries([...new Set(PANEL.map((x) => x[0]))].map((rel) => [rel, fs.readFileSync(path.join(REPO, rel), 'utf-8')]));
  const pmiss = (t) => PANEL.filter(([rel, needle]) => !t[rel].includes(needle)).map((x) => x[2]);
  const OLDER = "tr('Some memory figures here also count cache the system takes back.')";   // r10345: one sentence true of an older agent's figure and of this version's figure in the release's form
  ok(pmiss(ptext).length === 0 && ptext['src/lib/sidebar-rail.js'].split(OLDER).length === 3, 'B-6ae9: the panel draws the figure in two parts, says the lighter part in one sentence, breaks the history line where the kind changes and says the older figure in ONE sentence (the chart\'s and a remote machine\'s)', pmiss(ptext));
  // r10277 (4): THE LINE FROM SAMPLES IS BEHAVIOUR — ONE pure function (src/lib/sidebar-rail.js memLine), run here from its own text: a
  // null at the boundary of kinds and the note while an older sample is in the window; none on a host with no group; an older agent's
  // group (no kind at all) noted, never broken. RED: a copy drawing one line across both meanings
  const RAIL = ptext['src/lib/sidebar-rail.js'];
  const lineOf = (src) => new Function(`${editAnchor((/^export function memLine\(pts[\s\S]*?\n\}/m.exec(src) || [''])[0], 'export function memLine(', 'function memLine(', 'src/lib/sidebar-rail.js')}\nreturn memLine;`)();
  const memLine = lineOf(RAIL), redLine = lineOf(editAnchor(RAIL, 'values: shown.map((x, i) => (i > 0 && olderFig(shown[i - 1]) !== olderFig(x) ? null : x.m))', 'values: shown.map((x) => x.m)', 'src/lib/sidebar-rail.js'));
  const mixed = [{ m: 5 }, { m: 6 }, { m: 3, k: 2 }, { m: 3, k: 2 }];
  const lm = { mixed: memLine(mixed, 'cgroup2'), host: memLine([{ m: 5 }, { m: 6 }, { m: 7 }], 'host'), fresh: memLine(mixed.slice(2), 'cgroup2'), olderAgent: memLine([{ m: 5 }, { m: 6 }], 'cgroup2'), red: redLine(mixed, 'cgroup2') };
  const vals = (x) => JSON.stringify(x.values);
  ok(vals(lm.mixed) === '[5,6,null,3]' && lm.mixed.older === true && vals(lm.host) === '[5,6,7]' && lm.host.older === false && vals(lm.fresh) === '[3,3]' && lm.fresh.older === false && vals(lm.olderAgent) === '[5,6]' && lm.olderAgent.older === true,
    'r10277 (4): the chart\'s line from samples — a null at the boundary of kinds and the one note while an older sample is in the window; no break and no note on a host with no group, nor once only new samples remain; an older agent\'s group noted, unbroken', lm);
  ok(vals(lm.red) === '[5,6,3,3]', `RED (one line across the two meanings, in a copy): ${vals(lm.red)} — the line runs through the boundary (the law above bites)`);
}

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
