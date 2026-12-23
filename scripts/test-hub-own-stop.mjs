#!/usr/bin/env node
// test-hub-own-stop — AN UPDATE STOPS THIS FOLDER'S OWN SERVER, AND NO OTHER PROCESS (B-55ac, 主开发 r16035 / r16078).
// scripts/update.sh, where a supervisor starts the server again, sent its signal to the number in data/server.pid, whatever process
// carried it by then. The branch is cut out of the shipped scripts/update.sh as it stands and run by bash in a scratch folder; the
// server and the strangers are small node programs of this suite's own, held by their handles, each counting the stop signals it got
// (they end by themselves when this suite does: their channel to it closes).
//   ① THE RED LEG: the number in data/server.pid is a stranger's, the file older or newer than it: the stranger gets no signal
//   ② this folder's server, named by its own mark (data/hub-run.json), is asked once and ends; its supervisor starts it again;
//     what runs beside it in its group gets nothing; a version before the mark: the number, the file's time and the shape together
//   ③ what is NOT told for certain stays: a server started after the file; another folder's server under a copied data folder;
//     a mark of another boot or of another start; files that cannot be read; a process that cannot be read; another user's
//   ④ a server that does not end gets that ONE signal and is said to be still stopping
//   ⑤ no process file system (a Mac): the same by ps and the folder it runs in
//   ⑥ an installation under the system's service: the unit is restarted as before, scripts/hub-stop.mjs is never asked
//   ⑥b the page's own update (the real POST /api/self-update): the server is stopped only where its own start says that something
//     starts it again; where nothing says so the update lands, the server gets no signal, and the log says it runs the version before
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
const MODULE = path.join(REPO, 'scripts', 'hub-stop.mjs');
const UPDATE = fs.readFileSync(path.join(REPO, 'scripts', 'update.sh'), 'utf8');
const BRANCH = UPDATE.slice(UPDATE.indexOf('if systemctl --user is-enabled vibespace'));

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
  return w;
}
const HOUR = 3600;
/** data/server.pid; `at` = its time, in seconds from now */
const number = (w, pid, at = 0) => { const f = path.join(w, 'data', 'server.pid'); fs.writeFileSync(f, String(pid)); if (at) { const t = Date.now() / 1000 + at; fs.utimesSync(f, t, t); } };
/** data/hub-run.json, in the form src/server/hub-memory.js writes */
const mark = (w, id, over = {}) => fs.writeFileSync(path.join(w, 'data', 'hub-run.json'), JSON.stringify({ v: 1, runId: 'r', pid: id.pid, starttime: id.starttime, bootId: id.bootId, startedAt: Date.now(), ...over }) + '\n');
/** the end of scripts/update.sh, as shipped, in that folder → { rc, out, unit: what systemctl was asked } */
function update(w) {
  const c = spawn('bash', ['-c', 'set -euo pipefail\n' + BRANCH], { cwd: w, stdio: ['ignore', 'pipe', 'pipe'], env: { PATH: `${path.join(w, 'stub')}:${path.dirname(process.execPath)}:/usr/bin:/bin`, LANG: 'C.UTF-8', VIBESPACE_SUPERVISED: '1' } });
  let out = ''; c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { out += d; });
  return new Promise((r) => c.once('close', (rc) => { let unit = []; try { unit = fs.readFileSync(path.join(w, 'systemctl.log'), 'utf8').trim().split('\n'); } catch { } r({ rc, out, unit }); }));
}
const LEFT = /still runs the version before/;
const leftOut = [], restartOut = [];   // ⑦: what the page is given to read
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
  ok(UPDATE.includes('if systemctl --user is-enabled vibespace') && /\nfi\n$/.test(BRANCH), 'the end of scripts/update.sh is found, from its first question to its last line');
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
  ];
  await Promise.all(roads.map(async ([name, put]) => {
    const x = world('own-road'), h = await start(x, 'server.js'); put(x, h);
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
  await Promise.all([later(), copied(), others(), none(), unread()]);
});

await section('④ a server that does not end gets one signal, never a second or a harder one', async () => {
  const w = world('deaf'), h = await start(w, 'server.js', ['deaf']); mark(w, idOf(h.pid));
  const r = await stop(w, { waitMs: 300 }), g = await got(h);
  ok(r.code === H.STOPPING && g.terms === 1 && r.said.includes(`(process ${h.pid}) was asked to stop and still runs after`), '④ it got exactly one signal, runs on, and is said to be still stopping', { r, g });
  const words = async (name, program) => { const x = world(name); fs.writeFileSync(path.join(x, 'scripts', 'hub-stop.mjs'), program); return update(x); };
  const [slow, broken] = await Promise.all([words('slow', 'process.exit(5);\n'), words('broken', 'throw new Error("planted");\n')]);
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
  ok(u.rc === 0 && u.unit.join(' | ') === '--user is-enabled vibespace | --user restart vibespace' && u.out === '== restarting vibespace.service\n✓ Updated and restarted. Agent sessions survive (dtach); the UI reconnects momentarily.\n', '⑥ the unit is asked for and restarted, in the same words as before', u);
  ok(!fs.existsSync(path.join(w, 'asked')) && untouched(await got(h)), '⑥ …the stop script is never asked, and nothing is signalled by a number');
});

await section('⑥b the page\'s own update, where nothing is known to start the server again', async () => {
  // the hub's part: the real route in a program of its own, over a scratch checkout whose scripts/update.sh is the shipped script's end
  const HUB = path.join(ROOT, 'route.cjs');
  fs.writeFileSync(HUB, `const routes = {}, app = new Proxy({}, { get: (t, k) => (p, ...h) => { if (typeof p === 'string' && h.length) routes[String(k).toUpperCase() + ' ' + p] = h[h.length - 1]; } });
require(process.argv[2]).create({ app, rootDir: process.cwd(), wss: { clients: new Set() }, WS_OPEN: 1 });
const call = (k) => new Promise((r) => { const res = { statusCode: 200, status(c) { this.statusCode = c; return this; }, json(o) { r({ code: this.statusCode, body: o }); return this; }, end() { r({ code: this.statusCode }); }, set() { return this; }, setHeader() { } }; routes[k]({ body: {}, query: {}, headers: {} }, res); });
(async () => {
  const post = await call('POST /api/self-update'); let log = '';
  for (const until = Date.now() + 40000; Date.now() < until && !/__UPDATE_EXIT:/.test(log); await new Promise((r) => setTimeout(r, 50))) log = (await call('GET /api/self-update/status')).body.log;
  process.stdout.write(JSON.stringify({ post, log })); process.exit(0);
})();
`);
  const press = (w, env) => new Promise((r) => {
    fs.writeFileSync(path.join(w, 'scripts', 'update.sh'), 'set -euo pipefail\n' + BRANCH);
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

await section('⑦ what the page reads of it', async () => {
  const page = fs.readFileSync(path.join(REPO, 'src/lib/app.js'), 'utf8'), m = /&& \/(still runs [^/]+)\/\.test\(st\.log\)\) \{\s*done = true; setPhase\(t\('([^']+)'\), 'ob-warn'\); return;/.exec(page);
  ok(!!m && m.index < page.indexOf("t('Already up to date (v{v})'"), '⑦ the update dialog asks for those words before it would say «Already up to date»');
  const re = new RegExp(m ? m[1] : '$^');
  ok(leftOut.length >= 12 && leftOut.every((o) => re.test(o) && !/restarting/i.test(o)), `⑦ every ending above that stopped nothing (${leftOut.length}) carries them, and none says «restarting», which the dialog takes for a restart`, leftOut.filter((o) => !re.test(o) || /restarting/i.test(o)));
  ok(restartOut.length === 5 && restartOut.every((o) => /restarting/i.test(o) && !re.test(o)), '⑦ …and every ending that stopped the server is the other way round', restartOut);
  for (const l of ['zh', 'ja']) ok(!!m && fs.readFileSync(path.join(REPO, `src/lib/i18n-${l}.js`), 'utf8').includes(`"${m[2]}": "`), `⑦ the dialog's sentence has its ${l} words`);
});

await endAll();
report();
