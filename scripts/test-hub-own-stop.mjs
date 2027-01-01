#!/usr/bin/env node
// test-hub-own-stop — AN UPDATE STOPS THIS FOLDER'S OWN SERVER, AND NO OTHER PROCESS (B-55ac, 主开发 r16035 / r16078).
// scripts/update.sh, where a supervisor starts the server again, sent its signal to the number in data/server.pid, whatever process
// carried it by then. The branch is cut out of the shipped scripts/update.sh as it stands and run by bash in a scratch folder; the
// server and the strangers are small node programs of this suite's own, held by their handles, each counting the stop signals it got
// (they end by themselves when this suite does: their channel to it closes).
//   ① THE RED LEG: the number in data/server.pid is a stranger's, the file older or newer than it: the stranger gets no signal
//   ② this folder's server, named by its own mark (data/hub-run.json), is asked once and ends; its supervisor starts it again;
//     what runs beside it in its group gets nothing; a version before the mark: the number, the file's time and the shape together;
//     started by flags and its whole path (what a hub's own re-exec at its start leaves); a torn mark beside a good number
//   ③ what is NOT told for certain stays: a server started after the file; another folder's server under a copied data folder;
//     a mark of another boot or of another start; files that cannot be read; a process that cannot be read; another user's; numbers of
//     0, 1 and below; a command line that merely holds the name (a reader of the file, another folder's server)
//   ④ a server that does not end gets that ONE signal and is said to be still stopping; no node, no stop script: never «restarted»
//   ⑤ no process file system (a Mac): the same by ps and the folder it runs in
//   ⑥ an installation under the system's service: the unit is restarted as before, scripts/hub-stop.mjs is never asked
//   ⑥b the page's own update (the real POST /api/self-update): the server is stopped only where its own start says that something
//     starts it again; where nothing says so the update lands, the server gets no signal, and the log says it runs the version before
//   ⑥c a run that brought nothing new and stopped nothing says «already up to date», never «it still runs the version before»
//   ⑥d no git folder (the plain Docker image, a copy of the files): the whole script says so and what to do, before its first change
//   ⑦ what the page reads: the words of every ending that stopped nothing, and never «restarting» beside them
// Run: node scripts/test-hub-own-stop.mjs
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { scratchDir } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { heldEnds } from './lib/held-ends.mjs';
import { idOf, PI } from './lib/ends-by-identity.mjs';
import { noProcessPid } from './lib/no-process.mjs';

if (process.platform === 'win32') { console.log('SKIP — scripts/update.sh is the hub / pod road (bash)'); process.exit(0); }
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const { endOwn } = heldEnds((name, answer) => ok(false, name, answer));
const ROOT = fs.realpathSync(scratchDir('hub-own-stop'));
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
const MODULE = path.join(REPO, 'scripts/hub-stop.mjs');   // whole paths: the gate's chooser of suites reads them
const UPDATE = fs.readFileSync(path.join(REPO, 'scripts/update.sh'), 'utf8');
const BRANCH = UPDATE.slice(UPDATE.indexOf('NEW=1; if [ -z "$AFTER_PULL" ]'));
const BASH = ['/bin/bash', '/usr/bin/bash'].find((f) => fs.existsSync(f)) || 'bash';   // whole: one leg runs it where no other program is found
const HEAD = 'abc1234';                                                                // what the stand-in git answers
/** the script's end, as it stands after the hand-over to the script a pull brought (the commit moved), or `moved: false`: nothing new */
const ending = (moved = true) => `set -euo pipefail\nAFTER_PULL=${moved ? 1 : ''}\nPRE_PULL=${HEAD}\n${BRANCH}`;

// ── the programs ──
// one text for the server and for a stranger: it counts the stop signals it gets, answers how many, and ends at the first one unless
// it was told to be deaf
const PROGRAM = `let terms = 0;
process.on('SIGTERM', () => { terms++; if (process.argv[2] !== 'deaf') process.exit(0); });
process.on('message', () => process.send({ terms }));
process.on('disconnect', () => process.exit(0));
process.send({ up: true });
`;
const held = new Set();
/** start one → its handle, once it answers */
function start(cwd, file, args = []) {
  const c = spawn(process.execPath, [file, ...args], { cwd, env: { PATH: process.env.PATH }, stdio: ['ignore', 'ignore', 'inherit', 'ipc'] });
  held.add(c); c.on('error', () => { });
  c.over = new Promise((r) => c.once('exit', (code, signal) => { held.delete(c); r({ code, signal }); }));
  return new Promise((r, no) => { c.once('message', () => r(c)); c.over.then((e) => no(new Error(`a stand-in ended before it answered: ${JSON.stringify(e)}`))); });
}
/** how many stop signals it got, or that it ended. Asked twice: a signal sent before the first question is counted by the second */
async function got(c) {
  const once = () => new Promise((r) => { c.over.then(() => r({ ended: true })); c.once('message', (m) => r(m)); try { c.send('?', (e) => { if (e) c.over.then(() => r({ ended: true })); }); } catch { c.over.then(() => r({ ended: true })); } });
  await once(); return once();
}
const untouched = (g) => g.terms === 0;
const FLAG = '--max-old-space-size=256';   // a hub started again by itself carries flags before its whole path (src/node-runtime.js)
const endAll = async () => { const all = [...held]; for (const c of all) endOwn(c, 'a stand-in'); await Promise.all(all.map((c) => c.over)); };

// ── a scratch checkout ──
let made = 0;
function world(name) {
  const w = path.join(ROOT, `${++made}-${name}`);
  for (const d of ['data', 'scripts', 'src', 'stub']) fs.mkdirSync(path.join(w, d), { recursive: true });
  fs.writeFileSync(path.join(w, 'server.js'), PROGRAM); fs.writeFileSync(path.join(w, 'other.js'), PROGRAM);
  if (fs.existsSync(MODULE)) fs.copyFileSync(MODULE, path.join(w, 'scripts', 'hub-stop.mjs'));
  fs.copyFileSync(path.join(REPO, 'src', 'proc-identity.js'), path.join(w, 'src', 'proc-identity.js'));
  fs.writeFileSync(path.join(w, 'stub', 'systemctl'), `#!/bin/sh\necho "$*" >> "${w}/systemctl.log"\n[ -e "${w}/unit" ]\n`, { mode: 0o755 });
  fs.writeFileSync(path.join(w, 'stub', 'git'), `#!/bin/sh\n[ "$1" = rev-parse ] && echo ${HEAD}\n`, { mode: 0o755 });   // any other ask fails, as in a folder that is no checkout
  return w;
}
const HOUR = 3600;
/** data/server.pid; `at` = its time, in seconds from now */
const number = (w, pid, at = 0) => { const f = path.join(w, 'data', 'server.pid'); fs.writeFileSync(f, String(pid)); if (at) { const t = Date.now() / 1000 + at; fs.utimesSync(f, t, t); } };
/** data/hub-run.json, in the form src/server/hub-memory.js writes */
const mark = (w, id, over = {}) => fs.writeFileSync(path.join(w, 'data', 'hub-run.json'), JSON.stringify({ v: 1, runId: 'r', pid: id.pid, starttime: id.starttime, bootId: id.bootId, startedAt: Date.now(), ...over }) + '\n');
/** the end of scripts/update.sh, as shipped, in that folder → { rc, out, unit: what systemctl was asked } */
function update(w, { moved = true, told = '1', programs = `:${path.dirname(process.execPath)}:/usr/bin:/bin` } = {}) {
  const c = spawn(BASH, ['-c', ending(moved)], { cwd: w, stdio: ['ignore', 'pipe', 'pipe'], env: { PATH: path.join(w, 'stub') + programs, LANG: 'C.UTF-8', ...(told ? { VIBESPACE_SUPERVISED: told } : {}) } });
  let out = ''; c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { out += d; });
  return new Promise((r) => c.once('close', (rc) => { let unit = []; try { unit = fs.readFileSync(path.join(w, 'systemctl.log'), 'utf8').trim().split('\n'); } catch { } r({ rc, out, unit }); }));
}
const LEFT = /still runs the version before/;
const leftOut = [], restartOut = [], stillOut = [], sameOut = [];   // ⑦: what the page is given to read
const H = fs.existsSync(MODULE) ? await import(pathToFileURL(MODULE).href) : null;
/** hubStop in this process → { code, said, sent }; `sent` holds each signal when the leg hands its own sender */
async function stop(w, { opts = {}, look, waitMs = 5000, sender = null, from = H } = {}) {
  const said = [], sent = [];
  const kill = sender && ((pid, sig) => { sent.push([pid, sig]); return sender(pid, sig); });
  const code = await from.hubStop({ root: w, opts: { ...opts, ...(kill ? { kill } : {}) }, look, waitMs, say: (l) => said.push(l) });
  return { code, said: said.join('\n'), sent };
}
/** a copy of the shipped module with one line changed: the line has to be there exactly once */
async function changed(w, name, line, other) {
  const src = fs.readFileSync(MODULE, 'utf8'); if (src.split(line).length !== 2) throw new Error(`the changed copy «${name}»: its line is not there exactly once`);
  const f = path.join(w, 'scripts', `${name}.mjs`); fs.writeFileSync(f, src.replace(line, () => other)); return import(pathToFileURL(f).href);
}

async function section(name, run) {
  console.log(name);
  try { await run(); } catch (e) { ok(false, `${name.slice(0, 40)}: the section ran to its end`, String((e && e.stack) || e)); }
  await endAll();
}

await section('① the red leg: the number in data/server.pid is a stranger\'s', async () => {
  ok(BRANCH.startsWith('NEW=1; if ') && BRANCH.includes('\nif systemctl --user is-enabled vibespace') && /\nfi\n$/.test(BRANCH), 'the end of scripts/update.sh is found, from its first question to its last line');
  for (const [name, at] of [['the file is an hour older than it (the number was handed out again)', -HOUR], ['the file is newer than it (a data folder copied or restored)', 5]]) {
    const w = world('stranger'), b = await start(ROOT, path.join(w, 'other.js')); number(w, b.pid, at);
    const u = await update(w), g = await got(b);
    ok(untouched(g), `① ${name}: the stranger got no signal and runs on`, { got: g, out: u.out });
    leftOut.push(u.out);
    ok(u.rc === 0 && LEFT.test(u.out) && !/restarting/i.test(u.out) && u.out.includes(`process ${b.pid}, which data/server.pid names, is not a server of this folder`), '…and the update ends well, says that the server was not stopped, which process it left and why', { rc: u.rc, out: u.out });
  }
});

await section('② this folder\'s own server: asked once, ended, started again by its supervisor', async () => {
  const w = world('own'), hub = await start(w, 'server.js'), beside = await start(w, 'other.js');   // both in this suite's process group
  mark(w, idOf(hub.pid)); number(w, hub.pid);
  const again = hub.over.then((e) => start(w, 'server.js').then((c) => ({ c, e })));                 // the supervisor
  const u = await update(w), { c, e } = await again;
  restartOut.push(u.out);
  ok(e.code === 0 && e.signal === null && c.pid !== hub.pid && untouched(await got(c)), '② the server its mark names got the soft signal, ended by itself, and its supervisor started it again; the new one got nothing', { e, out: u.out });
  ok(u.rc === 0 && u.out.includes(`== restarting supervised server (pid ${hub.pid})`) && u.out.includes('✓ Updated and restarted.') && !LEFT.test(u.out), '…and the update says so, in the words it always said', u);
  ok(untouched(await got(beside)), '…a process beside it, of the same folder and the same group, got no signal: one signal, one process', beside.pid);
  const roads = [
    ['a version before the mark: the number alone, the file written after its start', (x, h) => number(x, h.pid)],
    ['a start that has not written its mark yet: the mark is an older run\'s', (x, h) => { number(x, h.pid); mark(x, { pid: noProcessPid(), starttime: 1, bootId: idOf(h.pid).bootId }); }],
    ['the number file is gone, the mark stands', (x, h) => mark(x, idOf(h.pid))],
    ['a torn mark beside a good number', (x, h) => { number(x, h.pid); fs.writeFileSync(path.join(x, 'data', 'hub-run.json'), '{"v":1,"pid":'); }],
    ['started by flags and its whole path, from another folder (what a hub\'s own re-exec leaves)', (x, h) => { number(x, h.pid); mark(x, idOf(h.pid)); }, (x) => start(ROOT, FLAG, [path.join(x, 'server.js')])],
  ];
  await Promise.all(roads.map(async ([name, put, run = (x) => start(x, 'server.js')]) => {
    const x = world('own-road'), h = await run(x); put(x, h);
    const r = await update(x); restartOut.push(r.out);
    ok((await got(h)).ended === true && r.out.includes('✓ Updated and restarted.'), `② ${name}: ended`, r.out);
  }));
});

await section('③ what is not told for certain stays, and is said by name', async () => {
  /** run the update in `w`: `h` must get nothing, the update ends well and says `words` */
  const stays = async (name, w, h, words) => {
    const r = await update(w), g = await got(h); leftOut.push(r.out);
    ok(untouched(g) && r.rc === 0 && LEFT.test(r.out) && r.out.includes(words), `③ ${name}: nothing signalled, said by name`, { g, rc: r.rc, out: r.out });
  };
  const later = async () => {
    const w = world('later'), h = await start(w, 'server.js'); number(w, h.pid, -HOUR);
    await stays('a server of this folder that started after the file was written', w, h, `process ${h.pid} is a server of this folder, but it started after data/server.pid was written`);
  };
  const copied = async () => {
    const a = world('first'), b = world('copy'), h = await start(a, 'server.js'); number(a, h.pid); mark(a, idOf(h.pid));
    fs.cpSync(path.join(a, 'data'), path.join(b, 'data'), { recursive: true });
    await stays('a data folder copied while the first one\'s server runs, its mark', b, h, `process ${h.pid}, which data/hub-run.json names, is not a server of this folder`);
    fs.rmSync(path.join(b, 'data', 'hub-run.json')); number(b, h.pid, 5);
    await stays('the same copy without the mark, its number file newer than that server', b, h, `process ${h.pid}, which data/server.pid names, is not a server of this folder`);
    // THE CONTROL: a copy of the module that never asks the shape sends its signal to the first folder's server
    const M = await changed(b, 'no-shape', 'const s = shapeOf(pid, root, opts, look), at', 'const s = 1, at');
    const r = await stop(b, { from: M, sender: () => true, waitMs: 0 });
    ok(r.sent.length === 1 && r.sent[0][0] === h.pid, '③ CONTROL: a copy that does not ask whose server it is would signal the first folder\'s', r);
  };
  const others = async () => {
    const w = world('marks'), h = await start(w, 'server.js'), id = idOf(h.pid);
    mark(w, { ...id, bootId: 'another-boot' }); await stays('a mark of another boot', w, h, 'no server of this folder runs that data/hub-run.json or data/server.pid names');
    mark(w, { ...id, starttime: id.starttime - 1 }); await stays('a mark of another start under the same number', w, h, 'no server of this folder runs');
    fs.rmSync(path.join(w, 'data', 'hub-run.json')); fs.mkdirSync(path.join(w, 'data', 'hub-run.json'));
    await stays('a mark that cannot be read', w, h, 'data/hub-run.json could not be read (EISDIR)');
    fs.rmSync(path.join(w, 'data', 'hub-run.json'), { recursive: true }); fs.mkdirSync(path.join(w, 'data', 'server.pid'));
    await stays('a number file that cannot be read', w, h, 'data/server.pid could not be read (EISDIR)');
  };
  const none = async () => {
    const w = world('none'), h = await start(w, 'other.js');
    await stays('no file at all', w, h, 'no server of this folder runs'); number(w, noProcessPid());
    await stays('a number no process carries', w, h, 'no server of this folder runs'); number(w, 'words');
    await stays('a number file that holds no number', w, h, 'no server of this folder runs');
    // 0 and below name a GROUP to a signal, 1 is every process's first: in the mark and in the number file alike
    const asked = []; for (const n of [0, 1, -1, -h.pid]) { mark(w, { ...idOf(h.pid), pid: n }); number(w, n); asked.push({ n, ...(await stop(w, { sender: () => true, waitMs: 0 })) }); }
    ok(asked.every((r) => r.code === H.NOTHING && r.sent.length === 0) && untouched(await got(h)), '③ a number of 0, 1 or below, in the mark and in the number file: nothing signalled', asked);
  };
  const names = async () => {
    const w = world('names'), near = `${w}-2`; fs.mkdirSync(near); fs.writeFileSync(path.join(near, 'server.js'), PROGRAM);
    const named = ['server', 'js'].join('.');   // in pieces: a reader of the file, no hub start (the census of starts reads the text)
    const reader = spawn('tail', [`--pid=${process.pid}`, '-f', named], { cwd: w, stdio: 'ignore', env: { PATH: process.env.PATH } });
    held.add(reader); reader.on('error', () => { }); reader.over = new Promise((r) => reader.once('exit', () => { held.delete(reader); r(); }));
    const ask = async (pid) => { mark(w, idOf(pid)); number(w, pid); return stop(w, { sender: () => true, waitMs: 0 }); };
    for (const [name, c] of [['a reader of the file in this folder (tail -f server.js)', reader],
      ['the server of a folder whose path begins with this one\'s, by its whole path', await start(w, FLAG, [path.join(near, 'server.js')])],
      ['a node program of this folder that was handed another folder\'s server.js', await start(w, 'other.js', [path.join(near, 'server.js')])]]) {
      const r = await ask(c.pid);
      ok(r.code === H.NOT_TOLD && r.sent.length === 0 && r.said.includes(`process ${c.pid}, which data/hub-run.json names, is not a server of this folder`), `③ ${name}: nothing signalled, said by name`, r);
    }
    const own = await start(ROOT, FLAG, [path.join(w, 'server.js')]), r = await ask(own.pid);
    ok(r.sent.length === 1 && r.sent[0].join() === `${own.pid},SIGTERM`, '③ CONTROL: the same start with this folder\'s whole path is asked', r);
  };
  const unread = async () => {
    const w = world('unread'), h = await start(w, 'server.js'), id = idOf(h.pid), proc = path.join(w, 'proc'), mine = path.join(proc, String(h.pid));
    for (const d of [mine, path.join(proc, 'sys/kernel/random')]) fs.mkdirSync(d, { recursive: true });
    fs.writeFileSync(path.join(proc, 'sys/kernel/random/boot_id'), id.bootId); fs.copyFileSync('/proc/uptime', path.join(proc, 'uptime')); fs.writeFileSync(path.join(mine, 'stat'), fs.readFileSync(`/proc/${h.pid}/stat`));
    mark(w, id); number(w, h.pid);
    const ask = () => stop(w, { opts: { procRoot: proc }, sender: () => true, waitMs: 0 }), line = `process ${h.pid} could not be read`;
    const noLine = await ask();                                                              // its command line cannot be read
    fs.writeFileSync(path.join(mine, 'cmdline'), ''); const empty = await ask();             // …or reads empty (a process inside its start)
    fs.writeFileSync(path.join(mine, 'cmdline'), 'node\0server.js\0'); const noFolder = await ask();   // …or its folder cannot
    fs.symlinkSync(w, path.join(mine, 'cwd')); const whole = await ask();
    fs.rmSync(path.join(mine, 'stat')); fs.mkdirSync(path.join(mine, 'stat')); const noStart = await ask();
    ok([noLine, empty, noFolder, noStart].every((r) => r.code === H.NOT_TOLD && r.sent.length === 0 && r.said.includes(line)), '③ a process whose command line, folder or start cannot be read: nothing signalled, said by name', { noLine, empty, noFolder, noStart });
    ok(whole.sent.length === 1 && whole.sent[0].join() === `${h.pid},SIGTERM`, '③ CONTROL: with all of them readable the same process is asked', whole);
    const theirs = await stop(w, { sender: () => { throw Object.assign(new Error('not permitted'), { code: 'EPERM' }); } });
    ok(theirs.code === H.NOT_TOLD && theirs.said === `Nothing was stopped: this folder's server (process ${h.pid}) runs as another user.` && untouched(await got(h)), '③ this folder\'s server of another user: said, and left', theirs);
  };
  await Promise.all([later(), copied(), others(), none(), unread(), names()]);
});

await section('④ a server that does not end gets one signal, never a second or a harder one', async () => {
  const w = world('deaf'), h = await start(w, 'server.js', ['deaf']); mark(w, idOf(h.pid));
  const r = await stop(w, { waitMs: 300 }), g = await got(h);
  ok(r.code === H.STOPPING && g.terms === 1 && r.said.includes(`(process ${h.pid}) was asked to stop and still runs after`), '④ it got exactly one signal, runs on, and is said to be still stopping', { r, g });
  const words = async (name, program) => { const x = world(name); fs.writeFileSync(path.join(x, 'scripts', 'hub-stop.mjs'), program); return update(x); };
  const bare = async (name, over, less) => { const x = world(name); if (less) fs.rmSync(path.join(x, 'scripts', less)); return update(x, over); };
  const [slow, broken, noNode, noTool] = await Promise.all([words('slow', 'process.exit(5);\n'), words('broken', 'throw new Error("planted");\n'), bare('no-node', { programs: '' }), bare('no-tool', {}, 'hub-stop.mjs')]);
  for (const [name, r, why] of [['node is not found', noNode, /node: .*not found/], ['the stop script is not there', noTool, /hub-stop\.mjs/]]) {
    leftOut.push(r.out);
    ok(r.rc === 0 && why.test(r.out) && LEFT.test(r.out) && !/restarted|restarting/.test(r.out), `④ ${name}: the update ends well and says that nothing was stopped, never a restart`, r);
  }
  stillOut.push(slow.out);
  ok(slow.rc === 0 && slow.out.includes('✓ Updated. The server is still stopping: it comes back on the new version as soon as it has ended.') && !LEFT.test(slow.out), '④ …the update\'s words for it', slow);
  ok(broken.rc === 0 && LEFT.test(broken.out) && !/✓ Updated and restarted/.test(broken.out), '④ a stop that fails by itself never reads as a restart, and does not fail the update', broken);
});

await section('⑤ no process file system: the same by ps and the folder the process runs in', async () => {
  const w = world('mac'), opts = { procRoot: path.join(w, 'no-proc') }, h = await start(w, 'server.js'), b = await start(w, 'other.js');
  const cwd = (pid) => { try { return fs.readlinkSync(`/proc/${pid}/cwd`); } catch { return null; } };   // what lsof answers there
  number(w, b.pid); const stranger = await stop(w, { opts, look: { cwd } });
  number(w, h.pid); const noFolder = await stop(w, { opts, look: { cwd: () => null } }), elsewhere = await stop(w, { opts, look: { cwd: () => ROOT } }), noPs = await stop(w, { opts, look: { cwd, args: () => null } });
  ok(!PI.hasProc(opts) && stranger.code === H.NOT_TOLD && untouched(await got(b)) && stranger.said.includes(`process ${b.pid}, which data/server.pid names, is not a server of this folder`), '⑤ a stranger under the number stays', stranger);
  ok([noFolder, elsewhere, noPs].every((r) => r.code === H.NOT_TOLD) && untouched(await got(h)), '⑤ a server whose folder is not told, is another one, or whose command line is not read stays', { noFolder, elsewhere, noPs });
  const own = await stop(w, { opts, look: { cwd } });
  ok(own.code === H.ENDED && (await got(h)).ended === true, '⑤ this folder\'s own server ends', own);
});

await section('⑥ an installation under the system\'s service stays the service\'s', async () => {
  const w = world('service'), h = await start(w, 'server.js'); mark(w, idOf(h.pid)); number(w, h.pid); fs.writeFileSync(path.join(w, 'unit'), '');
  fs.writeFileSync(path.join(w, 'scripts', 'hub-stop.mjs'), "import fs from 'node:fs'; fs.writeFileSync('asked', '');\n");
  const u = await update(w);
  ok(u.rc === 0 && u.unit.join(' | ') === '--user is-enabled vibespace | --user restart vibespace' && u.out === '== restarting vibespace.service\n✓ Updated and restarted. Sessions keep running, except terminals on a paired machine that were started without dtach; the UI reconnects momentarily.\n', '⑥ the unit is asked for and restarted, in the script\'s own words for it', u);
  ok(!fs.existsSync(path.join(w, 'asked')) && untouched(await got(h)), '⑥ …the stop script is never asked, and nothing is signalled by a number');
});

await section('⑥b the page\'s own update, where nothing is known to start the server again', async () => {
  // the hub's part: the real route in a program of its own, over a scratch checkout whose scripts/update.sh is the shipped script's end
  const HUB = path.join(ROOT, 'route.cjs');
  fs.writeFileSync(HUB, `const routes = {}, app = new Proxy({}, { get: (t, k) => (p, ...h) => { if (typeof p === 'string' && h.length) routes[String(k).toUpperCase() + ' ' + p] = h[h.length - 1]; } });
require(process.argv[2]).create({ app, rootDir: process.cwd(), wss: { clients: new Set() }, WS_OPEN: 1 });
const call = (k) => new Promise((r) => { const res = { statusCode: 200, status(c) { this.statusCode = c; return this; }, json(o) { r({ code: this.statusCode, body: o }); return this; }, end() { r({ code: this.statusCode }); }, set() { return this; }, setHeader() { } }; routes[k]({ body: {}, query: {}, headers: { 'sec-fetch-site': 'same-origin' } }, res); });
(async () => {
  const post = await call('POST /api/self-update'); let log = '';
  for (const until = Date.now() + 40000; Date.now() < until && !/__UPDATE_EXIT:/.test(log); await new Promise((r) => setTimeout(r, 50))) log = (await call('GET /api/self-update/status')).body.log;
  process.stdout.write(JSON.stringify({ post, log })); process.exit(0);
})();
`);
  const press = (w, env) => new Promise((r) => {
    fs.writeFileSync(path.join(w, 'scripts', 'update.sh'), ending());
    const c = spawn(process.execPath, [HUB, path.join(REPO, 'src/server/ops-routes.js')], { cwd: w, stdio: ['ignore', 'pipe', 'pipe'], env: { PATH: `${path.join(w, 'stub')}:${path.dirname(process.execPath)}:/usr/bin:/bin`, HOME: w, LANG: 'C.UTF-8', ...env } });
    let out = '', err = ''; c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { err += d; });
    c.once('close', () => { let j = null; try { j = JSON.parse(out); } catch { } r(j ? { started: !!(j.post.body && j.post.body.success), log: j.log } : { started: false, log: '', err: err.slice(-400) }); });
  });
  const scene = async (name, env) => { const w = world(name), h = await start(w, 'server.js'); mark(w, idOf(h.pid)); number(w, h.pid); const u = await press(w, env); return { h, u, g: await got(h) }; };
  const [alone, zero, held1] = await Promise.all([scene('page-alone', {}), scene('page-zero', { VIBESPACE_SUPERVISED: '0' }), scene('page-held', { VIBESPACE_SUPERVISED: '1' })]);
  for (const [name, s] of [['a server whose start names nothing that starts it again', alone], ['a server whose start says «0»', zero]]) {
    leftOut.push(s.u.log);
    ok(s.u.started && untouched(s.g), `⑥b ${name}: the update runs and the server gets no signal`, s.u.err || s.u.log);
    ok(/__UPDATE_EXIT:0/.test(s.u.log) && LEFT.test(s.u.log) && /start (?:it|that server process) again|install the service/.test(s.u.log), '…it ends well, says that the version before still runs, and what to do', s.u);
  }
  restartOut.push(held1.u.log);
  ok(held1.g.ended === true && /__UPDATE_EXIT:0/.test(held1.u.log) && held1.u.log.includes('✓ Updated and restarted.'), '⑥b CONTROL: a server whose start says so (run.sh, the container\'s entrypoint) is asked to stop, as before', held1.u);
});

await section('⑥c a run that brought nothing new', async () => {
  const SAME = '✓ Already up to date: this run brought nothing new, and the server was not restarted.';
  const run = async (name, told, whose, moved = false) => { const w = world(name), h = await start(w, whose); mark(w, idOf(h.pid)); number(w, h.pid); return { u: await update(w, { moved, told }), g: await got(h) }; };
  const [alone, stranger, own, moved] = await Promise.all([run('same-alone', '', 'server.js'), run('same-stranger', '1', 'other.js'), run('same-own', '1', 'server.js'), run('moved-alone', '', 'server.js', true)]);
  for (const [name, r] of [['a server started by hand', alone], ['under a supervisor, the number a stranger\'s', stranger]]) {
    sameOut.push(r.u.out);
    ok(r.u.rc === 0 && untouched(r.g) && r.u.out.includes(SAME) && !LEFT.test(r.u.out), `⑥c ${name}: nothing signalled, «already up to date», and what to do if the server is older than the files`, r);
  }
  restartOut.push(own.u.out); leftOut.push(moved.u.out);
  ok(own.g.ended === true && own.u.out.includes('✓ Updated and restarted.'), '⑥c this folder\'s own server under a supervisor is restarted all the same (the update pressed again)', own);
  ok(untouched(moved.g) && LEFT.test(moved.u.out) && !moved.u.out.includes(SAME) && moved.u.out.includes('This run was not told that anything starts the server again') && moved.u.out.includes('VIBESPACE_SUPERVISED=1'), '⑥c CONTROL: the commit moved, the same server: it still runs the version before; the words say what the run was told, and how a launcher is named to it', moved);
});

await section('⑥d no git folder: the plain Docker image, a copy of the files', async () => {
  // the WHOLE shipped script in a folder of its own; git and npm are stand-ins that write down each ask and refuse it
  const whole = async (name, text, checkout) => {
    const w = world(name), asks = path.join(w, 'asks.log');
    fs.writeFileSync(path.join(w, 'scripts', 'update.sh'), text); fs.writeFileSync(path.join(w, 'package.json'), '{}'); fs.rmdirSync(path.join(w, 'data'));
    for (const p of ['git', 'npm']) fs.writeFileSync(path.join(w, 'stub', p), `#!/bin/sh\necho "${p} $*" >> "${asks}"\nexit 1\n`, { mode: 0o755 });
    if (checkout) fs.writeFileSync(path.join(w, '.git'), 'gitdir: elsewhere\n');   // a linked checkout: a file, no folder
    const c = spawn(BASH, [path.join(w, 'scripts', 'update.sh')], { cwd: w, stdio: ['ignore', 'pipe', 'pipe'], env: { PATH: `${path.join(w, 'stub')}:${path.dirname(process.execPath)}:/usr/bin:/bin`, HOME: w, LANG: 'C.UTF-8' } });
    let out = ''; c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { out += d; });
    const rc = await new Promise((r) => c.once('close', r));
    return { rc, out, asks: fs.existsSync(asks) ? fs.readFileSync(asks, 'utf8').trim().split('\n') : [], wrote: fs.existsSync(path.join(w, 'data')), at: w };
  };
  const from = UPDATE.indexOf('if [ ! -e .git ]; then\n'), to = UPDATE.indexOf('\nfi\n', from) + 4, SAID = '✗ Nothing was updated: there is no git folder here';
  const [none, linked, silent] = await Promise.all([whole('no-git', UPDATE, false), whole('linked', UPDATE, true), whole('silent', UPDATE.slice(0, from) + UPDATE.slice(to), false)]);
  ok(none.rc === 1 && none.out.includes(`${SAID} (${none.at}/.git)`) && none.out.includes('build the image again') && none.out.includes('That ends the conversations running in the container.'), '⑥d the update ends with exit 1, says that there is no git folder here, and what to do in its place', none);
  ok(none.asks.length === 0 && !none.wrote, '⑥d …before its first change: git and npm are never asked, and nothing is written', none);
  ok(!linked.out.includes(SAID) && linked.asks.includes('git rev-parse HEAD') && linked.wrote, '⑥d a linked checkout (its .git is a file) goes on to git\'s own questions', linked);
  ok(from > 0 && to > from && silent.rc === 1 && silent.out === '' && silent.asks.some((l) => l.startsWith('git config --global')), '⑥d CONTROL (the shipped script without those lines, as released): the same folder ends with exit 1 and NOT ONE WORD, after its first ask of git ⇒ RED', silent);
  const page = fs.readFileSync(path.join(REPO, 'src/lib/app.js'), 'utf8');
  ok(/logEl\.textContent = st\.log\.replace\(/.test(page) && /if \(exitM && exitM\[1\] !== '0'\) \{\s*done = true; setPhase\(t\('Update failed \(exit \{code\}\) — see the log below'/.test(page), '⑥d the page shows them: an update that failed points at the log, which holds the script\'s own lines');
});

await section('⑦ what the page reads of it', async () => {
  const page = fs.readFileSync(path.join(REPO, 'src/lib/app.js'), 'utf8'), m = /\(old \|\| \/(still runs [^/]+)\/\.test\(log\)\)\) \{\s*done = true; setPhase\(t\('([^']+)'\), 'ob-warn'\); return;/.exec(page);
  ok(!!m && m.index < page.indexOf("t('Already up to date (v{v})'"), '⑦ the update dialog asks for those words before it would say «Already up to date»');
  const re = new RegExp(m ? m[1] : '$^');
  ok(leftOut.length >= 12 && leftOut.every((o) => re.test(o) && !/restarting/i.test(o)), `⑦ every ending above that stopped nothing (${leftOut.length}) carries them, and none says «restarting», which the dialog takes for a restart`, leftOut.filter((o) => !re.test(o) || /restarting/i.test(o)));
  ok(restartOut.length === 8 && restartOut.every((o) => /restarting/i.test(o) && !re.test(o)), '⑦ …and every ending that stopped the server is the other way round', restartOut);
  // THE COUNT: each line of the script that says it was met above, and the slow suite that shows one on a real page counts the same
  const lines = [...UPDATE.matchAll(/echo "(✓ Updated\.[^"]*still runs the version before[^"]*)"/g)].map((x) => x[1]);
  ok(lines.length === 3 && lines.every((l) => leftOut.some((o) => o.includes(l))) && fs.readFileSync(path.join(REPO, 'scripts/test-boot-reload-ready.mjs'), 'utf8').includes(`LEFT_LINES.length === ${lines.length},`), `⑦ the script has ${lines.length} such lines, each met above, and test-boot-reload-ready counts as many`, lines);
  // STILL STOPPING: the dialog waits, whatever «restarting» says; asked before the reload
  const still = /else if \(ended && \(old \|\| !wasDown\) && \/(The server is still stopping)\/\.test\(log\)\) setPhase\(t\('([^']+)'\)\);\s*else if \(!old && \(wasDown/.exec(page);
  ok(!!still && stillOut.length === 1 && stillOut.every((o) => o.includes(still[1])) && ![...leftOut, ...restartOut, ...sameOut].some((o) => o.includes(still[1])), '⑦ a server still stopping: the dialog knows that ending by its words, no other ending has them, and it asks before it would reload', still && still[1]);
  // THE VERSION ON THE DISK: the script's own line, run as shipped, read by the page's own expression
  const w = world('version'), line = /^echo "== now at .*$/m.exec(UPDATE), read = /const onDisk = \/(.+?)\/\.exec\(log\)/.exec(page); fs.writeFileSync(path.join(w, 'package.json'), '{"version":"9.8.7"}');
  const c = spawn(BASH, ['-c', line ? line[0] : 'false'], { cwd: w, stdio: ['ignore', 'pipe', 'inherit'], env: { PATH: `${path.join(w, 'stub')}:${path.dirname(process.execPath)}:/usr/bin:/bin` } }); let said = ''; c.stdout.on('data', (d) => { said += d; }); await new Promise((r) => c.once('close', r));
  const disk = read && new RegExp(read[1]).exec(said);
  ok(!!disk && disk[1] === '9.8.7' && sameOut.length === 2 && sameOut.every((o) => !re.test(o) && !/restarting/i.test(o)), '⑦ a run that brought nothing new leaves the dialog the version on the disk to compare with the running one: older ⇒ said, the same ⇒ «Already up to date»', { said, read: read && read[1] });
  for (const l of ['zh', 'ja']) ok([m, still].every((x) => !!x && fs.readFileSync(path.join(REPO, `src/lib/i18n-${l}.js`), 'utf8').includes(`"${x[2]}": "`)), `⑦ the dialog's two sentences have their ${l} words`);
});

await endAll();
report();
