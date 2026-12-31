// test-foreign-proc-reads.mjs — ANOTHER PROCESS'S MEMORY IS NEVER READ ON THE HUB'S ONE LOOP WITHOUT A REASON (row B-6bb9).
//
// The kernel answers a process's command line, environment and memory maps (/proc/<pid>/cmdline, environ, maps, smaps, mem) under the lock of
// THAT process's memory. While a thread of it holds the lock — a page fault or an unmap on a storage that does not answer — the reader stands in
// the kernel, and no timer of its own ends it. On the hub's main thread that reader is the hub. src/server/marked-walk.js has said so since row
// B-d8f4 for the job end's walk; four more places read every process of the machine there: the scan at a conversation's end, what a vault run left
// behind (at its end, at a start, at the exit), what a desktop application's session left behind, and a chat's wrapper files at a restore.
//
//  ① THE CLASS: every read of another process's command line, environment, maps or descriptors in the hub's own code stands in a TABLE with
//     whose process it is, where the read runs and why that is right. One more, or one in a file without a row, is red. And no row may say «every
//     process, on the loop». (A name, a state, a stat or status line, an exe or a cwd link take no such lock: not counted. A descriptor's link
//     takes none of the memory's either: counted, with its own column.) The hub's own code = server.js and src/, without the page's half src/lib.
//     Read as text: a path put together some other way is not seen; a read said to be the file threads' must not stand in a …Sync call's line.
//  ② THE SCAN AT A CONVERSATION'S END and ④ THE WRAPPER FILES: the name first, the command line of that program alone; one in uninterruptible
//     sleep or inside its exec is «not read», by its number.
//  ③ THE MARKS (a vault run's, a desktop application's): read by a child that is ended at its bound; what stands on both sides of a held process
//     is found, the held one is named, and the loop goes on beside it.
//
// THE HELD PROCESS is a file nobody writes to: a pipe by name in a made-up process folder. Whoever opens it stands there, as such a reader does.
// A guard beside it (its own process) SEES that somebody stands in it — a writer that does not wait can open such a pipe only while a reader has
// it open — says so, and waits for this process's word. A loop that goes on gives it at once; a loop that is the reader cannot, and is let go when
// the guard's bound is over. So «held» and «went on» are facts, never a time that is compared. Every number of a made-up process lies above the
// highest number a machine can give (4194304), and every signal goes to a stand-in: nothing real is read for its marks, and nothing is ended.
import { scratchDir, anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { mutantCopies } from './mutant-copy.mjs';
import { stripComments } from './reach-model.mjs';
import { checker } from './lib/check.mjs';
import * as VW from './vault-run-world.mjs';

const { require, REPO, R, DOOR, world, openRow, runAnswered, runLines, ENV, NODE, untilFact } = VW;
const { ok, report } = checker();
const SCR = scratchDir('foreign-proc-reads');
const M = mutantCopies('foreign-proc-reads', REPO);
const src = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const LAPS = [], lap = (part) => { LAPS.push([part, Date.now()]); };   // what each part took: said at the end, judged by nobody
lap('');

// ── ① the class ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const SITE = /\/(cmdline|environ|smaps_rollup|smaps|numa_maps|maps|pagemap|mem|fd)(?![\w.-])|(?<=['"])(cmdline|environ|smaps_rollup|smaps)(?=['"])/g;
const ITSELF = /(<pid>|\/self|process\.pid \+ ['"`])$/;   // words for a person, or this very process
const ASK = /\b(isCliProcess|pidLooksClaude|procArgv|procCmdline|readCmdline|readProcCmdline|pidCmdline|pidArgv|procEnvOf|environHas|hubShapedIn|cmdlineHead)\(|\bprocSample\((?=[^()]*memory: true)|(?<=\.)(?:isCliProcess|pidLooksClaude|procArgv|procCmdline|readCmdline|pidCmdline|pidArgv|procEnvOf|environHas|hubShapedIn|cmdlineHead)(?![\w(])/g;   // the readers of ONE process: who asks them, or takes one under a name of its own
/** the text of one file → { read, fd, ask }: reads under the memory's lock, descriptor reads, calls of a one-process reader; { readNow, fdNow }: how many of the reads stand in a line that waits for them (…Sync) */
const COUNTED = new Map(), SOME = new RegExp(`${SITE.source}|${ASK.source}`);   // a text is counted once; one that holds none of the words is not taken apart
function countOf(text) {
  if (COUNTED.has(text)) return COUNTED.get(text);
  const n = { read: 0, fd: 0, ask: 0, readNow: 0, fdNow: 0 }; COUNTED.set(text, n);
  if (!SOME.test(text)) return n;
  const code = stripComments(text);
  for (const m of code.matchAll(SITE)) { if (ITSELF.test(code.slice(Math.max(0, m.index - 24), m.index))) continue; const kind = (m[1] || m[2]) === 'fd' ? 'fd' : 'read'; n[kind]++; if (/Sync\(/.test(code.slice(code.lastIndexOf('\n', m.index) + 1, (code.indexOf('\n', m.index) + 1 || code.length + 1) - 1))) n[`${kind}Now`]++; }
  for (const m of code.matchAll(ASK)) if (!/function $/.test(code.slice(Math.max(0, m.index - 9), m.index))) n.ask++;
  return n;
}
// [file, kind, how many, WHOSE, WHERE, why]
//   whose: own = started by the hub for this very thing · one = a process a record, a lock file or a person names · named = of every process, the ones
//          whose name or state (no lock) says so · every = whatever runs on the machine
//   where: loop = the hub's main thread, waited for there · pool = one of its four file threads (one held read parks one thread, the loop goes on) ·
//          child / worker = a process or a thread of its own · agent = a paired machine's agent · shell = the text of a command another shell runs
const TABLE = [
  ['src/agentd/agentd.js', 'read', 2, 'one', 'agent', 'the process a session of the agent names: is it still that program'],
  ['src/agentd/agentd.js', 'ask', 2, 'one', 'agent', 'the same, asked'],
  ['src/agentd/lock-holder.js', 'read', 1, 'one', 'agent', 'the holder a lock file of the agent names'],
  ['src/browser-facts.js', 'read', 1, 'own', 'loop', "the processes of a browser the hub started: which of them draws"],
  ['src/browser-facts.js', 'read', 1, 'one', 'pool', "the process that a browser folder's lock names: does its command line name that folder (row B-a756)"],
  ['src/browser-facts.js', 'read', 2, 'one', 'loop', 'the two readers of ONE process (its command line; named values of its environment), asked below'],
  ['src/browser-facts.js', 'read', 2, 'every', 'pool', 'the look for browsers no record names any more: by the file threads, 64 at a time, never on the loop'],
  ['src/browser-facts.js', 'fd', 2, 'one', 'pool', "one browser's sockets"],
  ['src/browser-facts.js', 'ask', 8, 'one', 'loop', "the holder a profile's lock file names, its parents, a daemon's own children, and what the look above found"],
  ['src/browser-serve.js', 'ask', 1, 'own', 'loop', 'the browser this keeper started: which idle bound it was given'],
  ['src/browser-stderr.js', 'fd', 1, 'own', 'loop', "one link: where the hub's own browser writes its errors"],
  ['src/claude-lock-rule.js', 'ask', 1, 'one', 'loop', "the process one of Claude Code's own lock files names, where the file says no start of its own"],
  ['src/claude-lock-rule.js', 'ask', 1, 'one', 'child', 'the same on a paired machine, in a child of its agent'],
  ['src/cli-identity.js', 'read', 3, 'one', 'loop', "the readers of ONE process (an argument of it, all of them, its memory's sum), asked below"],
  ['src/cli-identity.js', 'read', 1, 'own', 'pool', "the memory's sum of a session's own processes"],
  ['src/cli-identity.js', 'read', 2, 'named', 'loop', 'cmdlinesOfNamed: the short name first, then the state; the command line of the processes of that name alone (row B-6bb9)'],
  ['src/cli-identity.js', 'read', 2, 'one', 'shell', 'the same rule as a shell says it'],
  ['src/cli-identity.js', 'ask', 2, 'one', 'loop', 'is this one process the program it is taken for'],
  ['src/codex-lock-home.js', 'fd', 2, 'every', 'shell', "who has a file of a Codex home's own folder of locks open, before that folder is shared: once for a home as a rule (row B-449d)"],
  ['src/desktop-display.js', 'ask', 1, 'own', 'loop', "sessionSampleSync: what a session's own processes hold — nothing of the product asks it (the keeper asks sessionSample, by the file threads), the suites do of their own"],
  ['src/desktop-display.js', 'read', 1, 'one', 'loop', 'environHas: does ONE process carry this value — nothing of the product asks it any more (row B-6bb9), the suites do of their own'],
  ['src/desktop-display.js', 'fd', 2, 'own', 'loop', "does the desktop session's own server hold this socket"],
  ['src/device-mount.js', 'read', 2, 'named', 'pool', 'the state first (one in uninterruptible sleep is never read), by the file threads'],
  ['src/device-mount.js', 'fd', 3, 'every', 'pool', 'who holds a file of a folder that is being let go'],
  ['src/discovery-facts.js', 'fd', 3, 'named', 'worker', "a Codex process's open rollout, and the time of each lock it has open (row B-9a0f): the transcript worker's walk, or the agent's"],
  ['src/discovery-facts.js', 'ask', 2, 'every', 'worker', 'which processes are Codex: the same walk (by /proc, or by what lsof listed)'],
  ['src/discovery-facts.js', 'ask', 1, 'one', 'loop', "the process one of Claude Code's own lock files names"],
  ['src/harnesses/claude.js', 'read', 3, 'one', 'shell', 'the end of one conversation by its recorded number, on the machine it runs on'],
  ['src/harnesses/codex.js', 'read', 1, 'one', 'shell', 'the same'],
  ['src/harnesses/codex.js', 'fd', 1, 'one', 'shell', 'the same'],
  ['src/hub-mark.js', 'fd', 2, 'one', 'pool', "where a recorded browser, or its helper, writes its output"],
  ['src/job-logs-sweep-worker.js', 'read', 1, 'every', 'worker', 'who still writes a log that is to go'],
  ['src/left-behind.js', 'read', 1, 'every', 'pool', "the state of every thread first, a few at a time: what a conversation left running"],
  ['src/mounts.js', 'read', 2, 'named', 'pool', "rclone's own name first, then its state; each read bounded"],
  ['src/mounts.js', 'fd', 1, 'named', 'pool', 'the same processes: where they write'],
  ['src/opencode-serve.js', 'ask', 3, 'one', 'loop', 'the server its record names, and this very process (can this machine be read at all): the reader under a name of its own, asked twice'],
  ['src/opencode-serve.js', 'ask', 1, 'own', 'loop', "what the hub's own server holds, one process, once a minute"],
  ['src/plugins/frp.js', 'ask', 3, 'own', 'loop', "the relay's client its own file names"],
  ['src/plugins/proc.js', 'read', 2, 'one', 'loop', "the plugins' two readers of ONE process, asked by frp and tailscale"],
  ['src/plugins/tailscale.js', 'ask', 4, 'named', 'loop', "the daemon its own file names, and the few of that name"],
  ['src/port-forward.js', 'fd', 2, 'every', 'pool', 'whose socket a listening port is'],
  ['src/proc-identity.js', 'read', 3, 'every', 'child', "membersOf's and hubShapedIn's reading: run in marked-walk-child.js and mark-carriers-child.js alone"],
  ['src/proc-listen.js', 'fd', 3, 'one', 'pool', "the ports of a conversation's own processes, and of a picture server just started; the third is the name of one that could not be read, no read"],
  ['src/routes/sessions.js', 'ask', 2, 'one', 'loop', 'the process a person asks to end: is it a coding agent at all'],
  ['src/program-facts.js', 'read', 1, 'named', 'shell', "of the processes that began a terminal (their stat line says so), which one carries the name of the terminal a person installs an agent program in: has that install ended (row B-6631)"],
  ['src/push-place.js', 'read', 1, 'every', 'shell', "a paired machine's own shell, where it has no ps: does a mount program run there that was given this mount's cache folder, or, where that machine's table names no mark, this very mount point (row B-b8a3, r19316); asked at a press on that mount"],
  ['src/server/boot-restore.js', 'read', 2, 'own', 'loop', "a conversation's own child: which key it was started with, and one mark of an older release"],
  ['src/server/bridge-watch.js', 'read', 1, 'named', 'loop', "a dtach by its short name first, then its command line"],
  ['src/server/browser-keeper.js', 'ask', 2, 'one', 'loop', 'the browser a record names, by its number and its start'],
  ['src/server/engine-distribution.js', 'read', 1, 'named', 'pool', "this user's process whose program could not be read: is an engine's folder in use"],
  ['src/server/loop-day-report.js', 'read', 1, 'every', 'pool', 'which processes are of this hub, once a report'],
  ['src/server/loop-day-report.js', 'read', 1, 'named', 'pool', 'of those, what a Node process runs'],
  ['src/server/marked-walk.js', 'ask', 1, 'every', 'child', 'the marked walk of a job end (row B-d8f4)'],
  ['src/server/memory-pressure-watch.js', 'read', 1, 'named', 'pool', 'the largest few by their status line'],
  ['src/server/memory-pressure-watch.js', 'ask', 2, 'named', 'pool', 'what the largest of them runs, for one line of the journal'],
  ['src/server/mount-health-watch.js', 'read', 1, 'every', 'child', 'who holds a storage that does not answer: a child of its own, ended at its bound'],
  ['src/server/mount-health-watch.js', 'fd', 2, 'every', 'child', 'the same'],
  ['src/server/session-stdout.js', 'read', 1, 'own', 'loop', "a conversation's own wrapper: is it still that one"],
  ['src/server/window-standing.js', 'ask', 1, 'one', 'loop', "a conversation's own process, once: is it still the coding agent it was"],
  ['src/server/wrapper-files.js', 'read', 1, 'one', 'pool', "the wrapper a session's own file names, by its number and its start"],
  ['src/session-store.js', 'ask', 1, 'one', 'loop', "the process one of Claude Code's own lock files names"],
  ['src/sysinfo.js', 'read', 1, 'one', 'pool', "the head of one process's command line"],
  ['src/writer-sweep.js', 'read', 2, 'one', 'shell', "one session's own environment, once its birth agrees: the question about the run of an old record (row B-7c5e); and that of one program at a time that the look has named, and of those above it: whether the run that ended left it behind (row B-de11)"],
  ['src/writer-sweep.js', 'fd', 2, 'every', 'shell', 'who still writes a transcript, on the machine it lies on'],
  ['src/ws-handler.js', 'ask', 1, 'named', 'loop', 'a dtach the scan has just read: its whole command line, at the end of a conversation'],
];
const WHOSE = ['own', 'one', 'named', 'every'], WHERE = ['loop', 'pool', 'child', 'worker', 'agent', 'shell'];
const productFiles = () => { const out = ['server.js'], walk = (d) => { for (const e of fs.readdirSync(path.join(REPO, d), { withFileTypes: true })) { const p = `${d}/${e.name}`; if (e.isDirectory()) { if (p !== 'src/lib') walk(p); } else if (e.name.endsWith('.js')) out.push(p); } }; walk('src'); return out; };
/** what the table and the code disagree on: [] = nothing */
function judged(texts, table) {
  const out = [], said = new Map(), direct = new Map(), here = new Set(texts.keys());
  for (const [file, kind, n, whose, where, why, later] of table) {
    if (!WHOSE.includes(whose) || !WHERE.includes(where) || !why || !(n > 0)) out.push(`${file} ${kind}: a row nobody can read`);
    if (whose === 'every' && where === 'loop') out.push(`${file} ${kind}: every process of the machine, read on the hub's own loop`);
    if (later && !here.has(file)) continue;
    const k = `${file} ${kind}`; said.set(k, (said.get(k) || 0) + n);
    if (where !== 'pool' && where !== 'shell') direct.set(k, (direct.get(k) || 0) + n);
  }
  const found = new Map();
  for (const [file, text] of texts) { const c = countOf(text); for (const kind of ['read', 'fd', 'ask']) if (c[kind]) found.set(`${file} ${kind}`, c[kind]); for (const kind of ['read', 'fd']) { const k = `${file} ${kind}`, now = c[`${kind}Now`]; if (now > (direct.get(k) || 0)) out.push(`${k}: ${now} waited for where they stand (…Sync), and the table gives ${(said.get(k) || 0) - (direct.get(k) || 0)} to the file threads`); } }
  for (const [k, n] of found) if (said.get(k) !== n) out.push(`${k}: ${n} in the code, ${said.get(k) || 0} in the table`);
  for (const [k, n] of said) if (!found.has(k)) out.push(`${k}: 0 in the code, ${n} in the table`);
  return out;
}
{
  const texts = new Map(productFiles().map((f) => [f, src(f)]));
  const all = judged(texts, TABLE);
  ok(all.length === 0, `① every read of another process's command line, environment, maps or descriptors in the hub's own code stands in the table with its reason (${TABLE.length} rows over ${texts.size} files), and none reads every process on the loop`, all.slice(0, 12));
  const withOne = (file, more) => new Map([...texts, [file, (texts.get(file) || '') + more]]);
  const line = "\nconst seen = await fs.promises.readFile(`/proc/${pid}/cmdline`, 'utf8');\n";
  const news = judged(withOne('src/server/planted-reader.js', line), TABLE), more = judged(withOne('src/server/bridge-watch.js', line), TABLE), asks = judged(withOne('src/usage.js', '\nif (isCliProcess(pid, 0)) seen++;\n'), TABLE);
  ok(news.length === all.length + 1 && news.some((x) => x === 'src/server/planted-reader.js read: 1 in the code, 0 in the table'), 'RED — a file nobody named reads a command line: said by its name', news.slice(0, 4));
  ok(more.length === all.length + 1 && more.some((x) => x === 'src/server/bridge-watch.js read: 2 in the code, 1 in the table'), 'RED — a named file reads one more: said with both numbers', more.slice(0, 4));
  ok(asks.length === all.length + 1 && asks.some((x) => x.startsWith('src/usage.js ask: ')), 'RED — a new caller of a one-process reader: said', asks.slice(0, 4));
  const words = judged(withOne('src/server/planted-reader.js', "\n// reads /proc/<pid>/environ of nobody\nconst mine = fs.readFileSync('/proc/self/environ'), said = 'visible in /proc/<pid>/cmdline';\n"), TABLE);
  ok(words.length === all.length, '…and a comment, this very process and a sentence for a person are no such read', words.slice(0, 4));
  const loop = judged(texts, TABLE.map((r) => (r[0] === 'src/port-forward.js' ? [...r.slice(0, 4), 'loop', ...r.slice(5)] : r)));
  const sync = judged(new Map([...texts, ['src/sysinfo.js', anchored(texts.get('src/sysinfo.js'), 'fh = await fs.promises.open(path.join(procDir,', 'fh = fs.openSync(path.join(procDir,', 'the head of a command line, waited for')]]), TABLE);
  ok(sync.length === all.length + 1 && sync.some((x) => x.startsWith('src/sysinfo.js read: 1 waited for where they stand')), 'RED — a read the table gives to the file threads is waited for on the loop: the count is the same, and it is said', sync.slice(0, 4));
  ok(loop.length === all.length + 1 && loop.some((x) => /port-forward\.js fd: every process of the machine, read on the hub's own loop/.test(x)), 'RED — a row that says «every process, on the loop» is refused whatever its reason', loop.slice(0, 4));
  // the four places ask the new roads, and the walk for several marks is asked by its child alone
  const askers = [...texts].filter(([, t]) => /membersOf\(\{ marks\b/.test(stripComments(t))).map(([f]) => f);
  ok(askers.join() === 'src/mark-carriers.js', 'the walk for several marks at once is asked by src/mark-carriers.js alone (its childMain: the child)', askers);
  const both = (texts.get('src/ws-handler.js').match(/pidsMatchingCmdline\(session\.socketPath, \{ program: DTACH_CMD, named: /g) || []).length;
  ok(both === 2, "both halves of a conversation's end (its local dtach; a remote conversation's local half) name the program they look for", both);
}
lap('the table');

// ── the made-up process folder ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
const P = 5000000;   // above every number a machine gives a process
let folders = 0;
function folder(tag, { boot = '' } = {}) {
  const root = path.join(SCR, `${tag}-${++folders}`);
  fs.mkdirSync(path.join(root, 'self'), { recursive: true }); fs.writeFileSync(path.join(root, 'self', 'stat'), '1 (node) S'); fs.writeFileSync(path.join(root, 'self', 'comm'), 'node\n');
  if (boot) { fs.mkdirSync(path.join(root, 'sys/kernel/random'), { recursive: true }); fs.writeFileSync(path.join(root, 'sys/kernel/random/boot_id'), boot + '\n'); }
  return root;
}
const nul = (words) => words.map((w) => w + '\0').join('');
/** process P + n: started at 9000 + n unless it says otherwise */
function row(root, n, { comm = 'node', state = 'S', start = 9000 + n, env = ['PATH=/usr/bin'], cmd = ['node', 'x.js'] } = {}) {
  const d = path.join(root, String(P + n)); fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true });
  fs.writeFileSync(path.join(d, 'comm'), comm + '\n');
  fs.writeFileSync(path.join(d, 'status'), `Name:\t${comm}\nUid:\t${process.getuid()}\t${process.getuid()}\t${process.getuid()}\t${process.getuid()}\n`);
  fs.writeFileSync(path.join(d, 'environ'), nul(env)); fs.writeFileSync(path.join(d, 'cmdline'), nul(cmd));
  fs.writeFileSync(path.join(d, 'stat'), `${P + n} (${comm}) ${[state, '1', String(P + n), ...Array(16).fill('0'), String(start), '0', '0'].join(' ')}\n`);
}
/** …and one of its two files is a pipe nobody writes to → the pipe's path */
function heldRow(root, n, file, o = {}) { row(root, n, o); const p = path.join(root, String(P + n), file); fs.rmSync(p); execFileSync('mkfifo', [p]); return p; }

// the guard: argv = the pipe, its bound. It says «held» once somebody stands in the pipe, «heard» when this process answers, «unheard» at its bound —
// then the pipe is let go, now and every later time
const GUARD = path.join(SCR, 'guard.cjs');
fs.writeFileSync(GUARD, `const fs = require('fs');
const pipe = process.argv[2], bound = Number(process.argv[3]);
let fd = -1, judged = '';
const line = (s) => process.stdout.write(s + '\\n');
const letGo = () => { try { fs.closeSync(fd); } catch { } fd = -1; };
process.stdin.on('data', () => { if (!judged) { judged = 'heard'; line(judged); } });
process.stdin.on('end', () => process.exit(0));
setInterval(() => {
  if (fd >= 0) return;
  try { fd = fs.openSync(pipe, fs.constants.O_WRONLY | fs.constants.O_NONBLOCK); } catch { return; }
  if (judged) { if (judged === 'unheard') letGo(); return; }
  line('held');
  setTimeout(() => { if (!judged) { judged = 'unheard'; line(judged); letGo(); } }, bound);
}, 5);
line('ready');
`);
const HELD_LONG = 20000, HELD_SHORT = 300;   // where the loop goes on, the reader's own bound ends it first; where the loop is the reader, it is let go after the short one
async function guardOf(pipe, bound) {
  const kid = spawn(process.execPath, [GUARD, pipe, String(bound)], { stdio: ['pipe', 'pipe', 'ignore'] });
  let text = '', turns = 0, at = -1, up = null;
  const beat = setInterval(() => { turns++; }, 5), ready = new Promise((r) => { up = r; }), closed = new Promise((r) => kid.on('close', () => { up(); r(); }));
  kid.stdin.on('error', () => { });
  kid.stdout.on('data', (b) => { text += b; if (text.includes('ready\n')) up(); if (at < 0 && /^held$/m.test(text)) { at = turns; kid.stdin.write('x\n'); } });
  await ready;
  /** end → { opened: somebody stood in the pipe, word: 'heard' | 'unheard' | '', turns: this loop's own turns since it heard of it }; spoke: the word stands */
  return { spoke: () => /^(?:un)?heard$/m.test(text), end: async () => { const n = at < 0 ? 0 : turns - at; clearInterval(beat); kid.stdin.end(); await closed; return { opened: /^held$/m.test(text), word: /^unheard$/m.test(text) ? 'unheard' : /^heard$/m.test(text) ? 'heard' : '', turns: n }; } };
}
const wentOn = (g) => g.opened && g.word === 'heard' && g.turns >= 10, wasHeld = (g) => g.opened && g.word === 'unheard';
const ids = (rows) => rows.map((r) => r.pid - P).join();
const BOUND = 2500;   // a walk's bound here: the child's start on a full machine, and some

const CI = R('src/cli-identity.js'), WF = R('src/server/wrapper-files.js'), MC = R('src/mark-carriers.js'), DD = R('src/desktop-display.js');

// ── ② / ④ the name first ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const SOCK = '/made/up/sockets/s1.sock', BUF = '/made/up/buffers/s1.buf';
const master = (sock, buf) => ['dtach', '-c', sock, '-E', '-r', 'none', 'node', '/made/up/chat-wrapper.js', buf, buf.replace('.buf', '.json')];
function scanFolder() {
  const root = folder('scan');
  const pipe = heldRow(root, 9, 'cmdline', { comm: 'python3' });               // a stranger whose memory is held
  row(root, 8, { comm: 'dtach', cmd: master(SOCK, BUF) });                    // this conversation's own
  row(root, 7, { comm: 'dtach', cmd: master('/made/up/sockets/s2.sock', '/made/up/buffers/s2.buf') });
  row(root, 5, { comm: 'less', cmd: ['less', SOCK] });                        // a stranger that names the path
  return { root, pipe };
}
const quietly = (f) => { const keep = [console.log, console.warn], said = []; console.log = console.warn = (...a) => { said.push(a.join(' ')); }; try { return { r: f(), said }; } finally { [console.log, console.warn] = keep; } };
{
  const { root, pipe } = scanFolder(), g = await guardOf(pipe, HELD_LONG);
  const hits = await CI.pidsMatchingCmdline(SOCK, { program: '/opt/bin/dtach', procRoot: root, waitMs: 60 });
  const now = quietly(() => WF.resolveWrapperFiles('/made/up/none', 's9', SOCK, { procDir: root })), soon = await WF.resolveWrapperFilesAsync('/made/up/none', 's9', SOCK, { procDir: root });
  const v = await g.end();
  ok(hits.join() === String(P + 8) && hits.unread.length === 0 && !v.opened, "② the scan at a conversation's end: the dtach of its socket is found, a process of another name is never read, one whose memory is held stands beside it unread", { hits: [...hits], unread: hits.unread, v });
  ok(now.r.buf === BUF && soon.buf === BUF && soon.sidecar === BUF.replace('.buf', '.json') && !v.opened, "④ a chat's wrapper files, at a start and at an attach: found off its dtach, the held process unread", { now: now.r, soon });
  row(root, 8, { comm: 'dtach', state: 'D', cmd: master(SOCK, BUF) }); row(root, 6, { comm: 'dtach', cmd: [] });
  const doubt = await CI.pidsMatchingCmdline(SOCK, { program: '/opt/bin/dtach', procRoot: root, waitMs: 60 }), start = quietly(() => WF.resolveWrapperFiles('/made/up/none', 's9', SOCK, { procDir: root }));
  ok(doubt.length === 0 && doubt.unread.map((p) => p - P).sort().join() === '6,8', 'a dtach in uninterruptible sleep, and one inside its exec, are NOT READ, by their numbers: never «none of them is it»', { doubt: [...doubt], unread: doubt.unread });
  ok(start.r.buf === '/made/up/none/s9.buf' && start.said.some((s) => /could not be read \(pid /.test(s) && s.includes(String(P + 8))), '…and a start that takes the expected name beside one says so', start);
  setTimeout(() => row(root, 8, { comm: 'dtach', cmd: master(SOCK, BUF) }), 40);
  const later = await CI.pidsMatchingCmdline(SOCK, { program: '/opt/bin/dtach', procRoot: root, waitMs: 500 });
  ok(later.join() === String(P + 8) && later.unread.map((p) => p - P).join() === '6', '…and one that wakes within the wait is read then', { later: [...later], unread: later.unread });
  let thrown = ''; try { await CI.pidsMatchingCmdline(SOCK, { procRoot: root }); } catch (e) { thrown = e.message; }
  ok(/which program is asked for/.test(thrown), 'a scan that names no program is refused: there is no way back to reading them all', thrown);
  row(root, 4, { comm: 'mydtach-start', cmd: master(SOCK, BUF) });
  const viaName = await CI.pidsMatchingCmdline(SOCK, { program: '/opt/bin/dtach', named: ['mydtach-start', 'node', null], procRoot: root, waitMs: 0 });
  ok(viaName.map((p) => p - P).sort().join() === '4,8', "a dtach that is started through a script is known by the hub's own child's name; the name of this very program is never one of them", [...viaName]);
}
lap('the name first');

// ── a machine with no such folder; the agent's one file as its own child ────────────────────────────────────────────────────────────────────
{
  let asked = 0; MC.useStarter({ run: async () => { asked++; return { unknown: true }; } });
  const none = await MC.carriersOf(['A=1'], { procRoot: path.join(SCR, 'no-such-folder') }), atExit = MC.carriersAtExit(['A=1'], { procRoot: path.join(SCR, 'no-such-folder') }), blank = await MC.carriersOf([], {});
  ok(asked === 0 && [none, atExit, blank].every((x) => x.rows.length === 0 && x.unread === '' && x.refused === 0), 'on a machine with no process folder nothing is found, nothing is in doubt, and no child is started', { asked, none, atExit });
  const lost = await MC.carriersOf(['A=1'], { procRoot: folder('lost') });
  ok(asked === 1 && lost.rows.length === 0 && lost.unread !== '', 'a look whose child never answered is a doubt, never «nothing there»', lost);
  const root = folder('agent'); row(root, 3, { env: ['A=1'] }); row(root, 1, { env: ['B=2', 'A=1'] });
  MC.useStarter(null, { args: [path.join(REPO, 'src/agentd/agentd.js'), MC.CHILD_FLAG] });
  const agent = await MC.carriersOf(['A=1', 'B=2'], { procRoot: root, deadlineMs: 20000 });
  ok(ids(agent.rows) === '1,3' && agent.rows[0].at.slice().sort().join() === '0,1' && agent.rows[0].starttime === 9001 && agent.unread === '', "a paired machine's agent, one file, is its own child there: the same answer", agent);
  MC.useStarter(R('src/server/child-starter.js').childStarter());
}
lap('no folder and the agent');

// ── ③ the marks: beside one held process, all at once ───────────────────────────────────────────────────────────────────────────────────────
const doubtOf = (n) => new RegExp(`1 process held its reader until the bound \\(pid ${P + n}\\) and is not read`);
const signals = (root) => { const sent = []; return { sent, kill: (pid, sig) => { sent.push(`${pid - P}:${sig}`); fs.rmSync(path.join(root, String(pid)), { recursive: true, force: true }); } }; };
const runsIn = (w) => fs.readdirSync(w.runRoot).filter((x) => x.startsWith(DOOR.RUN_DIR_PREFIX));
const AGAIN = 31234;
/** one vault run whose leftovers stand in a made-up folder: two that carry its mark, on both sides of a held one */
async function vaultRun(doorMod, bound, { deadlineMs = BOUND, ...o } = {}) {
  const root = folder('run'), s = signals(root), pipe = heldRow(root, 2, 'environ'), w = { again: null, mark: '' };
  const g = await guardOf(pipe, bound);
  const spawnImpl = (c, a, opts) => { w.mark = opts.env[DOOR.MARK_ENV]; for (const n of [3, 1]) row(root, n, { env: ['PATH=/usr/bin', `${DOOR.MARK_ENV}=${w.mark}`] }); row(root, 4, { env: [`${DOOR.MARK_ENV}=${w.mark}x`] }); return spawn(c, a, opts); };
  const timers = { set: (fn, ms) => { if (ms === AGAIN) { w.again = fn; return { unref() { } }; } return setTimeout(fn, ms); }, clear: (h) => clearTimeout(h) };
  const vw = await world({ doorMod, doorExtra: { procOpts: { procRoot: root, kill: s.kill, deadlineMs }, lookAgainMs: AGAIN, timers, spawnImpl, ...o } });
  openRow(vw);
  return { root, sent: s.sent, g, w, vw };
}
async function heldWalk() {
  const root = folder('marks'), marks = [`${DOOR.MARK_ENV}=m1`, 'VIBESPACE_DESKTOP_APP=a1'];
  row(root, 9, { env: ['PATH=/x', marks[0]] }); const pipe = heldRow(root, 8, 'environ'); row(root, 7, { env: [marks[1], marks[0]] });
  row(root, 6, { state: 'D', env: [marks[0]] }); row(root, 5, { env: [marks[0] + '0'] }); row(root, 4, { env: [marks[0]], start: 10 });
  const g = await guardOf(pipe, HELD_LONG), r = await MC.carriersOf(marks, { procRoot: root, since: 100, deadlineMs: BOUND }), v = await g.end();
  ok(ids(r.rows) === '7,9' && r.rows[0].at.slice().sort().join() === '0,1' && r.rows[1].at.join() === '0' && r.rows[1].starttime === 9009, '③ the look for marks finds what stands on both sides of a held process, each with its start and the marks it carries; a longer value and one older than the first of them are not it', r.rows);
  ok(doubtOf(8).test(r.unread) && /1 process of ours .* not read/.test(r.unread), '…the held one is named by its number and one in uninterruptible sleep is counted: not read, so something may still run', r.unread);
  ok(wentOn(v), `…and this loop goes on beside it all the while (it answered the guard, and took ${v.turns} turns of its own)`, v);
}
async function heldRun() {
  const x = await vaultRun(DOOR, HELD_LONG), { r } = await runAnswered(x.vw, ENV('ran', path.join(x.vw.work, 'ran.txt'))), v = await x.g.end();
  const dirs = runsIn(x.vw), left = dirs.length === 1 ? fs.readdirSync(path.join(x.vw.runRoot, dirs[0])).join() : '', line = runLines(x.vw).pop() || {};
  ok(r.ok === true && r.exit === 0 && x.sent.join() === '1:SIGKILL,3:SIGKILL' && line.strays === 2 && wentOn(v), "a vault run's end: what carries its mark on both sides of a held process is ended by its number and its start, and the loop goes on", { ok: r.ok, exit: r.exit, sent: x.sent, strays: line.strays, v });
  ok(r.leftUnread === true && doubtOf(2).test(line.straysUnread || '') && x.vw.logs.some((l) => /may still run/.test(l)), '…the end goes on without the held one and SAYS so: in its answer, in its audit line, in the journal', { leftUnread: r.leftUnread, straysUnread: line.straysUnread, logs: x.vw.logs.slice(-3) });
  ok(left === DOOR.OWNER_FILE && typeof x.w.again === 'function', "…its values are gone from the disk, its folder keeps the door's own mark, and a second look is set", { left, dirs });
  row(x.root, 2, { env: [`${DOOR.MARK_ENV}=${x.w.mark}`] }); x.w.again();
  const gone = await untilFact(() => runsIn(x.vw).length === 0, "the run's folder goes at the second look");
  ok(gone && x.sent.join() === '1:SIGKILL,3:SIGKILL,2:SIGKILL', '…the second look ends what can be read now, and the folder goes', { sent: x.sent });
}
async function heldSweep() {
  const root = folder('sweep'), s = signals(root), w = await world({ doorExtra: { procOpts: { procRoot: root, kill: s.kill, deadlineMs: BOUND } } });
  const left = (name, owner) => { const d = path.join(w.runRoot, DOOR.RUN_DIR_PREFIX + name); fs.mkdirSync(d, { mode: 0o700 }); fs.writeFileSync(path.join(d, DOOR.OWNER_FILE), JSON.stringify(owner)); fs.writeFileSync(path.join(d, 'f0'), 'made up', { mode: 0o600 }); return d; };
  const mark = (name) => `${DOOR.MARK_ENV}=${DOOR.RUN_DIR_PREFIX}${name}`, over = { pid: P + 50, starttime: 5, bootId: '' };   // a hub that is gone
  const a = left('a1', over), b = left('b1', over); row(root, 3, { env: [mark('a1')] }); const pipe = heldRow(root, 2, 'environ'); row(root, 1, { env: [mark('b1')] });
  const g = await guardOf(pipe, HELD_LONG), first = await w.door.sweep(), v = await g.end();
  ok(first.n === 2 && doubtOf(2).test(first.unread) && s.sent.join() === '1:SIGKILL,3:SIGKILL' && [a, b].every((d) => fs.readdirSync(d).join() === DOOR.OWNER_FILE) && wentOn(v), 'a start: one look for all the runs a dead hub left; their values go, and as one process could not be read both folders keep their marks; the loop goes on', { first, sent: s.sent, v });
  row(root, 2, { env: [mark('b1')] });
  const second = await w.door.sweep();
  ok(second.n === 2 && second.unread === '' && s.sent.at(-1) === '2:SIGKILL' && ![a, b].some((d) => fs.existsSync(d)), '…the next start ends what it left, and the folders go', { second, sent: s.sent });
  const root2 = folder('since', { boot: 'now' }), s2 = signals(root2), w2 = await world({ doorExtra: { procOpts: { procRoot: root2, kill: s2.kill } } });
  const d2 = path.join(w2.runRoot, DOOR.RUN_DIR_PREFIX + 'c1'); fs.mkdirSync(d2); fs.writeFileSync(path.join(d2, DOOR.OWNER_FILE), JSON.stringify({ ...over, bootId: 'then' })); row(root2, 1, { env: [mark('c1')] });
  const since = await w2.door.sweep();
  ok(since.n === 1 && since.unread === '' && s2.sent.length === 0 && !fs.existsSync(d2), '…and of a machine that was started again since, nothing is looked for: nothing of theirs can run', { since, sent: s2.sent });
}
const NEEDLES = () => new Map([['VIBESPACE_DESKTOP_APP=a1', 'a1'], ['XAUTHORITY=/made/up/a2/Xauthority', 'a2']]);
function deskFolder() { const root = folder('desk'); row(root, 3, { env: ['VIBESPACE_DESKTOP_APP=a1'] }); const pipe = heldRow(root, 2, 'environ'); row(root, 1, { env: ['XAUTHORITY=/made/up/a2/Xauthority', 'VIBESPACE_DESKTOP_APP=a1'] }); row(root, 4, { env: ['VIBESPACE_DESKTOP_APP=a1'], start: 10 }); return { root, pipe }; }
async function heldDesktop() {
  const { root, pipe } = deskFolder(), g = await guardOf(pipe, HELD_LONG), c = await DD.environCensus(NEEDLES(), { procRoot: root, since: 100 }), v = await g.end();
  ok((c.get('a1') || []).map((p) => p - P).join() === '1,3' && (c.get('a2') || []).map((p) => p - P).join() === '1' && c.starts.get(P + 1) === 9001 && doubtOf(2).test(c.unread) && wentOn(v), "a desktop application's look for what its session left: both of its marks, each process with its start, the held one named, and the loop goes on", { a1: c.get('a1'), a2: c.get('a2'), unread: c.unread, v });
}
await Promise.all([heldWalk(), heldRun(), heldSweep(), heldDesktop()]);
lap('the marks');

// ── the process's own exit: one look, waited for, ended at its bound ────────────────────────────────────────────────────────────────────────
{
  const x = await vaultRun(DOOR, HELD_LONG, { deadlineMs: 1500 }), pidFile = path.join(x.vw.work, 'pid.txt');
  runAnswered(x.vw, ENV('sleep', pidFile)).catch(() => { });
  await untilFact(() => x.w.mark && fs.existsSync(pidFile) && fs.readFileSync(pidFile, 'utf8') !== '', 'the run stands');
  x.vw.door.closeAll();
  const dirs = runsIn(x.vw), left = dirs.length === 1 ? fs.readdirSync(path.join(x.vw.runRoot, dirs[0])).join() : dirs.join(), sent = x.sent.join();
  await untilFact(() => x.g.spoke(), 'the pipe that held the look has its word');   // this loop stood for the look: what the pipe said meanwhile is read now, and answered
  const v = await x.g.end();
  ok(sent === '1:SIGKILL,3:SIGKILL' && left === DOOR.OWNER_FILE && v.opened && v.word === 'heard', "the hub's own exit beside a held process: what could be read is ended, the look is over before the held one is let go, and the folder keeps its mark for the next start", { sent, left, v });
}
lap('the exit');

// ── the red copies: each of the four roads with its reading back on this loop ───────────────────────────────────────────────────────────────
{
  // …and its read goes on from where it is: a pipe has no places, so a read AT one is refused there at once, where the kernel's own file holds it
  const every = M.write('src/cli-identity.js', anchored(anchored(src('src/cli-identity.js'), '    if (!want.has(shortNameOf(name, procRoot))) return true;\n', '', 'the name is not asked first'), 'const n = fs.readSync(fd, CMDLINE_BUF, 0, CMDLINE_BUF.length, 0);', 'const n = fs.readSync(fd, CMDLINE_BUF, 0, CMDLINE_BUF.length, null);', 'a pipe in place of the kernel\'s file'), 'every');
  const scan = async (ask) => { const { root, pipe } = scanFolder(), g = await guardOf(pipe, HELD_SHORT); await ask(root); return g.end(); };
  const v1 = await scan((root) => require(every).pidsMatchingCmdline(SOCK, { program: '/opt/bin/dtach', procRoot: root, waitMs: 0 }));
  ok(wasHeld(v1), "RED ② — a scan at a conversation's end that does not ask the name first stands in the held process, and this loop with it", v1);
  const wf = M.load('src/server/wrapper-files.js', anchored(src('src/server/wrapper-files.js'), "require('../cli-identity.js')", `require(${JSON.stringify(every)})`, 'the wrapper files over that reader'), 'every');
  const v4 = await scan((root) => quietly(() => wf.resolveWrapperFiles('/made/up/none', 's9', SOCK, { procDir: root })));
  ok(wasHeld(v4), "RED ④ — a chat's wrapper files over the same reader: held the same way", v4);
  const onLoop = M.load('src/server/vault-run-door.js', anchored(src('src/server/vault-run-door.js'), 'w = await MC.carriersOf(entries, opts);', "w = { rows: PI.membersOf({ marks: entries, maxMs: 60000 }, opts), unread: '', refused: 0 };", 'the marks read by the hub itself'), 'on-loop');
  const x = await vaultRun(onLoop, HELD_SHORT), { r } = await runAnswered(x.vw, ENV('ran', path.join(x.vw.work, 'ran.txt'))), v3 = await x.g.end();
  ok(r.ok === true && wasHeld(v3), "RED ③ — a vault run's end that reads the marks itself: this loop stands until the held process is let go", { ok: r.ok, v3 });
  const desk = M.load('src/desktop-display.js', anchored(src('src/desktop-display.js'), 'w = await MC.carriersOf(list, { since, anew, ...(procRoot ? { procRoot } : {}) });', "w = { rows: require('./proc-identity.js').membersOf({ marks: list, since, maxMs: 60000 }, { procRoot }), unread: '' };", 'the desktop marks read by the hub itself'), 'on-loop');
  const { root, pipe } = deskFolder(), g = await guardOf(pipe, HELD_SHORT), c = await desk.environCensus(NEEDLES(), { procRoot: root, since: 100 }), v5 = await g.end();
  ok((c.get('a1') || []).length === 2 && wasHeld(v5), "RED ③ — a desktop application's look that reads them itself: the same", { a1: c.get('a1'), v5 });
}
lap('the red copies');
ok(VW.fail === 0, 'the vault world over which the runs were made says no fault of its own', VW.fail);
console.log(`  · in ms: ${LAPS.slice(1).map(([w, t], i) => `${w} ${t - LAPS[i][1]}`).join(' · ')}`);
report();
