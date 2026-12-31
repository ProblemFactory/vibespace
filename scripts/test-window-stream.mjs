#!/usr/bin/env node
// test-window-stream — A WINDOW STREAMED TO THE AGENT THAT HOLDS IT (`vibespace-window stream`, lane window-frames; the owner's ask of
// 2026-12-29: «can the window's content not be streamed? must it be a screenshot?»). FAST: the real window engine, its route and the shipped
// command over a stand-in for the process that takes the pictures (scripts/fixtures/window-stream-standin.cjs), no display. The real
// process on a real xpra: test-window-dialog's last leg.
//   ① WHAT MAY BE ASKED: the words of a request, each refused by its own name; the region inside the window
//   ② WHERE THE PICTURES STAND: memory proven, never a disk; the user's runtime folder first; 0700; a planted name is passed over
//   ③ THE FILE: one table of its head (the module, the command's mirror, the helper); a reader never has a torn picture (the
//      helper's own writer in python, the command's own reader); the end leaves nothing to a reader that still has it open
//   ④ ON STDOUT: whole JPEGs one behind the other, bare frames in the order asked, nothing between them; one line at the start and at each
//      change of size; the point of a cut and smaller picture is mapped back by the line's numbers; --for; --info; --times
//   ⑤ --shared: a link to the file in memory while it runs, gone after; what stands there already is never written over
//   ⑥ THE PERSON'S WORD, AT ONCE: a takeover, a revoke, a group left, a store that cannot be read, a detach, the vault's typing: the
//      process is told in that turn, the command exits 4 with the reason, and a reader that stands still does not hold it up
//   ⑦ EVERY OTHER END: the command killed, the helper dead (its files swept), deaf (killed), the program gone, its window gone; the hub's end
//   ⑧ ONE a window, three on a machine; refused by name: another machine's agent, the user's own desktop, a region outside
//   ⑨ WHAT IS SAID: the lease's mark for the person, one line at the start and one at the end of the audit, with the count
// RED CONTROL = a copy of the product with that one line cut.
import { scratchDir, anchored } from './scratch.mjs';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn, spawnSync, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { heldEnds, armEnds } from './lib/held-ends.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const { ok, report } = checker();
const DIR = scratchDir('window-stream'), MUT = mutantCopies('window-stream', REPO);
const { endOwn, endRest } = heldEnds((name, answer) => ok(false, name, answer)), KIDS = [];
armEnds(() => { for (const [c, what] of KIDS) if (c.exitCode === null && c.signalCode === null) endOwn(c, what); });
const SRC = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const S = require('../src/window-stream.js'), ENGINE = require('../src/server/window-targets-engine.js'), ROUTES = require('../src/routes/window-targets.js'), GH = require('../src/server/groups-hold.js');
const CLI_SRC = SRC('data/bin/vibespace-window'), HELPER_SRC = SRC('src/window-stream-helper.py');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** «AT ONCE»: a stream that is ended is over within the engine's own limit for a helper that does not hear the end (END_MS, 120 ms), and a command on a busy machine gets 25 of those to end in. A cut that waited for the next look at the leases (ENGINE.TICK_MS, 15 s) is far past it */
const SOON = 25 * S.LIMITS.END_MS;
const until = async (pred, ms = 6000) => { const end = Date.now() + ms; while (Date.now() < end) { if (await pred()) return true; await sleep(5); } return !!(await pred()); };

console.log('① what may be asked');
{
  const a = S.askOf({});
  ok(a.ok && a.ask.format === 'mjpeg' && a.ask.form === 'jpeg' && a.ask.fps === 30 && a.ask.region === null && a.ask.maxSide === null && a.ask.forMs === null, 'nothing said: whole JPEGs, 30 a second, the whole window, until it is ended', a);
  const b = S.askOf({ format: 'rgb', fps: '60', region: '10,20,300,200', maxSide: '640', forSeconds: '2.5', quality: '70' });
  ok(b.ok && b.ask.form === 'bare' && b.ask.fps === 60 && b.ask.region.join() === '10,20,300,200' && b.ask.maxSide === 640 && b.ask.forMs === 2500 && b.ask.quality === 70, '…and every word of a request, as the command hands them (text)', b);
  const bad = [[{ format: 'mp4' }, /--format/], [{ format: 'constructor' }, /--format/], [{ fps: 0 }, /--fps/], [{ fps: 61 }, /--fps/], [{ fps: 'fast' }, /--fps/], [{ quality: 96 }, /--quality/], [{ maxSide: 8 }, /--max-side/], [{ region: '1,2,3' }, /--region/], [{ region: '-1,0,10,10' }, /--region/], [{ region: '0,0,0,10' }, /--region/], [{ forSeconds: 0 }, /--for/], [{ forSeconds: 'x' }, /--for/], [{ forSeconds: 9e9 }, /--for/]];
  ok(bad.every(([q, re]) => { const r = S.askOf(q); return !r.ok && r.code === 'bad-request' && re.test(r.why); }), 'a word at fault is refused by its own name', bad.map(([q]) => S.askOf(q).why || q));
  ok(S.regionOutside([0, 0, 100, 50], { w: 100, h: 50 }) === null && /100x50/.test(S.regionOutside([1, 0, 100, 50], { w: 100, h: 50 })) && S.regionOutside(null, { w: 1, h: 1 }) === null, 'a region stands inside the window, or its refusal names both');
  let threw = null; try { S.refuse('nope', ''); } catch (e) { threw = e; }
  ok(!!threw && S.REFUSALS.every((c) => Number.isInteger(ROUTES.STATUS[c])), 'the refusals are a closed set, and the route has a status for each', S.REFUSALS.filter((c) => !ROUTES.STATUS[c]));
}

console.log('② where the pictures stand');
{
  ok(S.foldersFor({ env: { XDG_RUNTIME_DIR: '/run/user/7' }, uid: 7 }).join() === '/run/user/7,/dev/shm' && S.foldersFor({ env: { XDG_RUNTIME_DIR: 'x' }, uid: null }).join() === '/dev/shm', 'the user\'s runtime folder first, then /dev/shm; none twice, nothing that is no folder');
  const tmpfs = 0x01021994, roots = ['disk', 'a', 'b'].map((n) => { const d = path.join(DIR, n); fs.mkdirSync(d); return d; }), statfs = async (p) => { if (/gone$/.test(p)) throw Object.assign(new Error('x'), { code: 'ENOENT' }); return { type: p === roots[0] ? 0xef53 : tmpfs }; };
  fs.symlinkSync(roots[0], path.join(roots[1], 'vibespace-stream-0123456789ab'));
  const r = await S.folderIn([path.join(DIR, 'gone'), ...roots], '0123456789ab', { statfs });
  ok(r.ok && r.dir === path.join(roots[2], 'vibespace-stream-0123456789ab') && (fs.statSync(r.dir).mode & 0o777) === 0o700, 'a disk is passed over, so is a name somebody planted; the folder that is used is made 0700', r);
  const no = await S.folderIn([roots[0]], '0123456789ab', { statfs });
  ok(!no.ok && no.code === 'stream_no_memory' && no.why.includes(`${roots[0]}: a disk`) && /screenshot/.test(no.why) && !fs.readdirSync(roots[0]).length, 'no memory: refused by name, with what was tried and what to do; never a disk', no);
}

// the command's own reader, taken out of the shipped file (it ships alone)
const readerOf = (src) => { const a = src.indexOf('const PIC = {'), b = src.indexOf('const STREAM_USAGE'); return new Function('fs', 'path', `${src.slice(a, b)}; return { PIC, STREAM_FILE_RE, openPictures, bareFrame };`)(fs, path); };
const READER = readerOf(CLI_SRC), PY = spawnSync('python3', ['-c', 'import ctypes; ctypes.CDLL(None)'], { timeout: 5000 }).status === 0;

console.log('③ the file');
{
  ok(JSON.stringify(READER.PIC) === JSON.stringify(S.HEAD), 'the command\'s table of the head is the module\'s own', [READER.PIC, S.HEAD]);
  const H = S.HEAD, docs = [`0  "${H.MAGIC}"`, `${H.STATE} u32 state`, `${H.SEQUENCE} u64 SEQUENCE`, `${H.SLOTS} u32 slots`, `${H.HEAD_BYTES} u32 bytes of the head`, `${H.SLOT_BYTES} u64 bytes from one slot`, `${H.RECORDS} + ${H.RECORD}*i`];
  ok(docs.every((w) => HELPER_SRC.includes(w)), '…and the one the helper describes', docs.filter((w) => !HELPER_SRC.includes(w)));
  const names = [`/run/user/1000/vibespace-stream-0123456789ab/s-0123456789abcdef.pictures`];
  ok(names.every((f) => S.NAME_RE.test(path.basename(f)) && READER.STREAM_FILE_RE.test(f)) && S.NAME_RE.test('s-0123456789abcdef.bell') && !S.NAME_RE.test('notes.txt'), 'the names of the files are one form: the hub\'s sweep, the command\'s link');
  const w = 7, h = 5, buf = Buffer.allocUnsafeSlow(w * h * 4); for (let i = 0; i < buf.length; i++) buf[i] = (i * 37 + 11) & 255;
  const want = (rgb) => { const o = []; for (let i = 0; i < w * h; i++) { const p = [buf[i * 4], buf[i * 4 + 1], buf[i * 4 + 2]]; o.push(...(rgb ? p.reverse() : p)); } return Buffer.from(o); }, wb = want(false), wr = want(true);
  const got = (rgb) => READER.bareFrame({ w, h, buf: Buffer.from(buf.buffer.slice(0)) }, rgb, Buffer.allocUnsafeSlow(w * h * 3));
  ok(got(false).equals(wb) && got(true).equals(wr), 'BGRX → bgr and rgb, a picture whose pixels are no multiple of four');
  if (!PY) ok(true, 'SKIP: no python3 here — the helper\'s own writer is not read against the command\'s reader');
  else {
    // the helper's own writer: 4000 pictures of one colour each as fast as it can, in two sizes; the reader must never see two colours
    const f = path.join(DIR, 's-aaaaaaaaaaaaaaaa.pictures'), bell = f.replace('.pictures', '.bell');
    const code = `import importlib.util,sys,ctypes as C,time\ns=importlib.util.spec_from_file_location('h',${JSON.stringify(path.join(REPO, 'src/window-stream-helper.py'))}); h=importlib.util.module_from_spec(s); s.loader.exec_module(h)\np=h.Pictures(${JSON.stringify(f)},${JSON.stringify(bell)},3,1<<22)\nprint('UP',flush=True); sys.stdin.readline()\nfor i in range(1,4001):\n  w,hh=(320,180) if i%2 else (240,160)\n  a=p.slot(w*hh*4); C.memset(a,i&255,w*hh*4); p.put(w,hh,w*4,1,w*hh*4,1.0,0,0,time.time_ns())\n  if i%40==0: time.sleep(0.004)\nprint('ALL',flush=True); sys.stdin.readline(); p.empty(); print('EMPTY',flush=True); sys.stdin.readline()\n`;
    const c = spawn('python3', ['-B', '-c', code], { stdio: ['pipe', 'pipe', 'inherit'] }); KIDS.push([c, 'the writer in python']); let out = ''; c.stdout.on('data', (d) => { out += d; });
    ok(await until(() => /UP/.test(out)) && (fs.statSync(f).mode & 0o777) === 0o600 && (fs.statSync(bell).mode & 0o777) === 0o600, 'the helper makes its file 0600 and says nothing before a picture stands');
    const pics = READER.openPictures(f), kept = fs.openSync(f, 'r'); ok(pics.newest(0) === null, '…no picture yet: the reader has none');
    c.stdin.write('\n'); let last = 0, seen = 0, torn = 0, facts = 0;
    const t0 = Date.now(); while (!/ALL/.test(out) && Date.now() - t0 < 8000) { for (let k = 0; k < 20; k++) { const p = pics.newest(last); if (!p) break; last = p.n; seen++; const v = p.n & 255, b = p.buf; if (b[0] !== v || b[p.bytes >> 1] !== v || b[p.bytes - 1] !== v) torn++; if (p.w * p.h * 4 !== p.bytes || p.w !== (p.n % 2 ? 320 : 240)) facts++; } await new Promise((r) => setImmediate(r)); }
    const tail = pics.newest(last); if (tail) last = tail.n;
    ok(seen > 100 && torn === 0 && facts === 0 && last === 4000, `a reader beside a writer that never waits: ${seen} pictures, none torn, each with its own size, the last one had`, { seen, torn, facts, last });
    c.stdin.write('\n'); await until(() => /EMPTY/.test(out)); const all = Buffer.alloc(1 << 20); fs.readSync(kept, all, 0, all.length, 4096); const hd = Buffer.alloc(24); fs.readSync(kept, hd, 0, 24, 0);
    ok(all.every((v) => v === 0) && hd.readBigUInt64LE(S.HEAD.SEQUENCE) === 0n && hd.readUInt32LE(S.HEAD.STATE) === S.HEAD.ENDED && !fs.existsSync(f) && !fs.existsSync(bell) && pics.newest(0) === null, 'at the end the pixels are gone under a reader that still has the file, the sequence is 0, the state «ended», the names gone');
    c.stdin.end('\n'); await new Promise((r) => (c.exitCode !== null ? r() : c.on('close', r))); fs.closeSync(kept);
    // its other parts, over windows made of numbers (scripts/fixtures/window-stream-parts.py)
    let k = 0; const PART = (part, { helper = path.join(REPO, 'src/window-stream-helper.py'), more = [], input = '' } = {}) => { const base = path.join(DIR, `s-bbbbbbbbbbbbbbb${k++}`), r = spawnSync('python3', ['-B', path.join(REPO, 'scripts/fixtures/window-stream-parts.py'), helper, part, base, ...more], { input, encoding: 'utf8', timeout: 20000 }); return { said: r.stdout.trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)), left: [`${base}.pictures`, `${base}.bell`].filter((q) => fs.existsSync(q)).length, err: r.stderr }; };
    const helperCut = (from, to, name) => { const f = path.join(DIR, `${name.replace(/\W+/g, '-')}.py`); fs.writeFileSync(f, anchored(HELPER_SRC, from, to, name)); return f; }, J = JSON.stringify;
    const comp = PART('compose'), C1 = comp.said[0] || {};
    ok(J([C1.inside, C1.smaller, C1.outside]) === J([[[7], false], [[0], true], [[0], false]]), 'a region the window has shrunk away from is black, and the windows are read again once for it, not for as long as it stands so', comp);
    ok(J([C1.lost, C1['lost, asked']]) === J([[null, true], [null, false]]) && J(C1['input only']) === J([[7], false]), '…so with a window that gives no pixels; one for input alone (a menu\'s catcher) covers nothing: what stands below it is the picture', comp);
    const loops = PART('compose', { helper: helperCut('        self.moved = self.moved or not self.answered\n', '        self.moved = True\n', 'asks without end') }).said[0]; ok(loops['lost, asked'][1] === true, 'RED: without the look at the hub\'s answer the same question goes out again and again', loops);
    const asks = PART('asks'), A1 = asks.said[0] || {}, [n60, first] = A1['a minute of changes'] || [0, []]; ok(n60 >= 100 && n60 <= 140 && first[5] < 1 && A1['the last one'] <= 0.6 && A1['after ten quiet seconds'][0] >= 6, `a program whose windows never rest for a minute: the hub is asked ${n60} times (at once at first: ${first.join(', ')} s), not 400; the last change is always asked about; after a rest at once again`, asks);
    const twice = PART('end twice'); ok(twice.left === 0 && twice.said.some((q) => q.bye && q.pictures === 1), 'a second signal in the middle of the end: the file is emptied and gone all the same', twice);
    const cut2 = PART('end twice', { helper: helperCut('    for s in ENDS:\n        signal.signal(s, signal.SIG_IGN)\n', '', 'a second signal ends it') }); ok(cut2.left === 2, 'RED: where the second one is heard, the file stays with its pixels', cut2);
    const req = J({ file: path.join(DIR, 's-cccccccccccccccc.pictures'), bell: path.join(DIR, 's-cccccccccccccccc.bell'), form: 'bare', fps: 30, region: null, maxSide: null, slots: 3, slotBytes: 1 << 20, plan: {} }) + '\n';
    const full = ['posix_fallocate', 'ftruncate', 'mkfifo'].map((m) => PART('full', { more: [m], input: req }).said[0]), left = fs.existsSync(path.join(DIR, 's-cccccccccccccccc.pictures')); ok(full.every((q) => q && q.ok === false && q.code === 'stream_no_room' && /no room for the pictures/.test(q.why)) && !left, 'a folder in memory that is full before the first picture: stream_no_room, in its own words, nothing left there', full);
  }
}

// ── a world: the real engine, route and command; the process that takes the pictures stood in for ────────────────────
let worlds = 0;
async function world({ engine = ENGINE, cli = path.join(REPO, 'data/bin/vibespace-window'), limits = null, groups = false } = {}) {
  const base = path.join(DIR, `w${++worlds}`), mem = path.join(base, `vibespace-stream-${String(worlds).padStart(12, '0')}`), data = path.join(base, 'data'); fs.mkdirSync(mem, { recursive: true }); fs.mkdirSync(data);
  const W = { base, mem, left: () => { try { return fs.readdirSync(mem); } catch { return []; } }, size: { w: 40, h: 30 }, live: true, casts: [], groupsThrow: false, inGroup: true, sessions: null, noted: [] };
  const rec = (id) => ({ id, label: 'the app', exec: 'x', state: 'ready', display: ':98', pids: { app: 4242 }, backend: 'xpra', startedAt: 1 }), recs = ['da-1', 'da-2', 'da-3', 'da-4'].map(rec);
  const sayings = (o) => fs.writeFileSync(path.join(base, 'do'), o); W.do = sayings; sayings('');
  const keeper = { listApps: () => (W.live ? recs : []), get: (id) => (W.live ? recs.find((r) => r.id === id) || null : null), sessionPids: () => [4242], x11EnvFor: () => ({ PATH: process.env.PATH, STANDIN_DIR: base }), registry: () => [], noteInput: (id) => W.noted.push(id), windows: async () => { await W.wait; return { ok: true, windows: W.size ? [{ id: 7, title: 'the app', cls: 'app', x: 100, y: 50, ...W.size, mapped: true, frame: 8 }] : [] }; } };
  const sessions = new Map([['s1', { agentToken: 'vsst_aaaa', name: 'one', backend: 'claude', backendSessionId: 'c1' }], ['s2', { agentToken: 'vsst_bbbb', name: 'two', backend: 'claude', backendSessionId: 'c2', host: 'h9' }], ['s3', { agentToken: 'vsst_cccc', name: 'three', backend: 'claude', backendSessionId: 'c3' }]]); W.recs = recs;
  W.sessions = sessions; W.E = engine.create({ keeper, dataDir: data, env: () => ({ PATH: process.env.PATH, STANDIN_DIR: base }), activeSessions: sessions, broadcast: (m) => W.casts.push(m), log: { warn() { }, log() { } }, groupsOf: () => { if (W.groupsThrow) throw new Error('EIO (test)'); return W.inGroup ? ['task-1'] : []; }, now: () => Date.now() + (W.skew || 0),
    streamParts: { python: process.execPath, helper: path.join(REPO, 'scripts/fixtures/window-stream-standin.cjs'), folder: async () => { fs.mkdirSync(mem, { recursive: true }); return { ok: true, dir: mem }; }, ...(limits ? { limits } : {}) } });
  W.E.boot(); for (const r of recs) { W.E.grantReach(r.id, groups ? { kind: 'group', id: 'task-1' } : { kind: 'session', id: 's1' }); W.E.setShareMode(r.id, 'pixels'); W.E.attach(r.id, W.E.factsForToken('vsst_aaaa')); }
  W.facts = W.E.factsForToken('vsst_aaaa');
  const express = require('express'), app = express(); app.use(express.json(), (_q, _r, go) => { ROUTES.setup({ engine: W.E }); go(); }, ROUTES.router);   // (the routes know one engine: each world's own, at each request)
  W.server = http.createServer(app); await new Promise((r) => W.server.listen(0, '127.0.0.1', r));
  W.cli = (args0, { token = 'vsst_aaaa', plain = false, stdio = ['ignore', 'pipe', 'pipe'] } = {}) => { const args = plain || args0.some((a) => /^--(format|shared|for)/.test(a)) ? args0 : [...args0, '--format', 'mjpeg'], c = spawn(process.execPath, [cli, 'stream', ...args], { cwd: base, env: { PATH: process.env.PATH, HOME: base, TMPDIR: base, VIBESPACE_SESSION_CWD: base, VIBESPACE_API: `http://127.0.0.1:${W.server.address().port}`, VIBESPACE_SESSION_TOKEN: token }, stdio }); KIDS.push([c, 'a command']); c.out = []; c.err = ''; if (c.stdout) c.stdout.on('data', (d) => c.out.push(d)); if (c.stderr) c.stderr.on('data', (d) => { c.err += d; }); c.over = new Promise((r) => c.on('close', (code, sig) => { r({ code, sig, at: Date.now(), out: Buffer.concat(c.out), err: c.err, lines: c.err.split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l)) }); })); return c; };
  W.begun = (c) => until(() => /"stream"/.test(c.err));
  W.heard = () => { try { return fs.readFileSync(path.join(base, 'heard'), 'utf8').trim().split('\n').map((l) => JSON.parse(l)); } catch { return []; } };
  W.audit = async () => { await W.E.auditWritten(); return fs.readFileSync(W.E.auditFile, 'utf8').trim().split('\n').map((l) => JSON.parse(l)).filter((l) => /^stream/.test(l.verb)); };
  W.close = () => { W.E.shutdown(); W.server.closeAllConnections?.(); W.server.close(); };
  return W;
}
const W = await world();
// THE LEGS THAT WAIT run beside the others, each in a world of its own; what they found is judged where it belongs (⑤ ⑥)
const pair = async (leg, cliCut, name) => { const [g, r] = [await world(), await world({ cli: MUT.write('data/bin/vibespace-window', anchored(CLI_SRC, 'for (const s of [out, err]) if', cliCut, name), name) })]; try { return await Promise.all([leg(g), leg(r)]); } finally { g.close(); r.close(); } };
const gone = (c, ms) => Promise.race([new Promise((q) => c.once('exit', (code) => q({ code, at: Date.now() }))), sleep(ms).then(() => null)]);
/** a reader of stdout that stands still for half a second; then the user takes the window over */
const still = async (w) => { w.size = { w: 1200, h: 800 }; const c = w.cli(['da-1', '--format', 'bgr', '--fps', '60']); await w.begun(c); c.stdout.pause(); await sleep(150); const kb = () => Number(/VmRSS:\s+(\d+)/.exec(fs.readFileSync(`/proc/${c.pid}/status`, 'utf8'))[1]); const a = kb(); await sleep(500); const b = kb(); w.E.takeover({ handle: 'da-1', viewerId: 'v1' }); const e = await gone(c, SOON); if (!e) endOwn(c, 'the command'); c.stdout.resume(); await c.over; return { e, grew: b - a, err: c.err }; };
/** a stderr nobody reads, 1.5 KB short of full from the start: do the pictures go on, and is the takeover heard? */
const mute = async (w) => { const f = path.join(w.base, 'mute'); execFileSync('mkfifo', [f]); const fd = fs.openSync(f, fs.constants.O_RDWR | fs.constants.O_NONBLOCK); try { for (;;) fs.writeSync(fd, Buffer.alloc(4096)); } catch { /* full, whatever this machine gives a pipe */ } fs.readSync(fd, Buffer.alloc(4096)); fs.writeSync(fd, Buffer.alloc(2560)); const c = w.cli(['da-1', '--format', 'bgr', '--fps', '60', '--times'], { stdio: ['ignore', 'pipe', fd] }); fs.closeSync(fd); await until(() => c.out.length > 0); await sleep(1100); const n = c.out.length; await sleep(200); const more = c.out.length - n; w.E.takeover({ handle: 'da-1', viewerId: 'v1' }); const at = Date.now(), e = await gone(c, SOON); if (!e) endOwn(c, 'the command'); await c.over; return { more, e, ms: e && e.at - at }; };
/** two engines with a cure cut out: the share by a Task Group is over, the user takes the window over; what do their streams do? */
const reds = async () => {
  const ESRC = SRC('src/server/window-targets-engine.js'), D = await world({ engine: MUT.load('src/server/window-targets-engine.js', anchored(ESRC, 'letGoByTeam(all); streams.rejudge();', 'letGoByTeam(all);', 'the store\'s word'), 'no-rejudge'), groups: true });
  const N = await world({ engine: MUT.load('src/server/window-targets-engine.js', anchored(ESRC, '    streams.cut(handle, why);', '    ', 'the cut'), 'no-cut') }), dc = D.cli(['da-1']), nc = N.cli(['da-1']); await D.begun(dc); await N.begun(nc);
  D.inGroup = false; GH.noteChange(); await sleep(30); N.E.takeover({ handle: 'da-1', viewerId: 'v1' }); const [goesOn, runs] = await Promise.all([dc, nc].map((c) => Promise.race([c.over, sleep(400).then(() => 'goes on')])));
  D.close(); N.close(); await Promise.all([dc.over, nc.over]); return [goesOn, runs];
};
/** the process stops answering while the stream runs, by the hub's own clock */
const hang = async (W) => {
  const q = W.cli(['da-1']); await W.begun(q); W.E.tick(); await sleep(60); W.skew = 16000; W.E.tick(); await sleep(60); const well = q.exitCode === null; W.do('deaf'); await sleep(30); W.skew = 32000; W.E.tick(); W.E.tick(); await sleep(30); const early = q.exitCode; W.skew = 47000; W.E.tick(); const qr = await q.over; const l = W.left().length; W.close(); return [well, early, qr, l];
};
/** the manual's reader of the memory, as it stands on the page, beside a writer of 60 pictures of 2560x1440 a second */
const big = async (base = path.join(DIR, `s-${String(++bigs).padStart(16, '0')}`)) => {
  const code = [...SRC('docs/agent/window-manual.md').matchAll(/```python\n([\s\S]*?)```/g)][1][1].replaceAll('/tmp/da-1.live', `${base}.pictures`) + '\nlast = n = torn = 0\nwhile True:\n    got = newest(last)\n    if got is None: break\n    last, t, frame = got; n += 1; torn += not (frame.shape == (1440, 2560, 3) and frame[0, 0, 0] == frame[700, 1300, 1] == frame[-1, -1, 2] == last & 255)\nprint(n, torn)\n';
  const run = (args) => { const c = spawn('python3', ['-B', ...args], { stdio: ['ignore', 'pipe', 'pipe'] }); KIDS.push([c, 'a python']); c.said = ''; for (const s of [c.stdout, c.stderr]) s.on('data', (d) => { c.said += d; }); c.over = new Promise((r) => c.on('close', () => r(c.said.trim()))); return c; };
  const w = run([path.join(REPO, 'scripts/fixtures/window-stream-parts.py'), path.join(REPO, 'src/window-stream-helper.py'), 'writer', base, '2560', '1440', '60', '1.5']); await until(() => /up/.test(w.said)); return run(['-c', code]).over;
};
let bigs = 0; const NUMPY = PY && spawnSync('python3', ['-c', 'import numpy'], { timeout: 20000 }).status === 0;
const LATER = { reds: reds(), hang: world().then(hang), big: NUMPY ? big() : null, still: pair(still, 'for (const s of [err]) if', 'waits'), mute: pair(mute, 'for (const s of [out]) if', 'holds') };

console.log('④ on stdout');
{
  const m = await W.cli(['da-1', '--fps', '60', '--for', '0.6']).over, want = 40 * 30 + 4; let whole = m.out.length % want === 0, n = 0;
  for (let i = 0; i + want <= m.out.length; i += want, n++) whole = whole && m.out[i] === 0xff && m.out[i + 1] === 0xd8 && m.out[i + want - 1] === 0xd9 && m.out.subarray(i + 2, i + want - 2).every((v) => v === m.out[i + 2]);
  ok(m.code === 0 && whole && n > 10, `--for: ends by itself, exit 0; ${n} whole JPEGs one behind the other and nothing between them`, { code: m.code, bytes: m.out.length, err: m.err });
  ok(m.lines.length === 2 && m.lines[0].w === 40 && m.lines[0].h === 30 && m.lines[0].format === 'mjpeg' && m.lines[0].scale === 1 && m.lines[0].time_ns > 1e18 && m.lines[1].ended === 'as asked' && m.lines[1].sent === n, 'one line says what they are, before the first; one the end', m.lines);
  const info = path.join(W.base, 'info.jsonl'), b = await W.cli(['da-1', '--format', 'bgr', '--fps', '60', '--for', '0.4', '--region', '4,6,32,20', '--max-side', '16', '--info', info, '--times']).over, lines = fs.readFileSync(info, 'utf8').trim().split('\n').map((l) => JSON.parse(l)), L = lines[0];
  ok(b.code === 0 && L.w === 16 && L.h === 10 && L.bytes === 480 && b.out.length > 0 && b.out.length % 480 === 0 && b.out.subarray(0, 480).every((v) => v === b.out[0]), '--format bgr: bare frames of w*h*3 bytes, the size in the line', { L, len: b.out.length });
  ok(L.x + 4 / L.scale === 12 && L.y + 2 / L.scale === 10, 'a point of the cut, smaller picture back in the screenshot: x + px/scale', L);
  ok(b.err.trim() === '' && lines.slice(0, -1).every((l, i) => l.frame === i + 1 && l.picture >= l.frame) && lines.at(-1).sent === lines.length - 1 && lines.length > 5, '--info: the lines go to that file, none to stderr; --times: one a picture, by its place in the pipe (`frame`)', [b.err, lines.slice(-3)]);
  const c = W.cli(['da-1', '--fps', '60', '--format', 'rgb']); await W.begun(c); W.size = { w: 60, h: 44 }; W.do('changed'); await until(() => (c.err.match(/"stream"/g) || []).length === 2); c.kill('SIGTERM'); const r = await c.over; W.do('');
  ok(r.code === 0 && r.lines[1].w === 60 && r.lines[1].h === 44 && r.lines[1].bytes === 60 * 44 * 3 && r.lines[1].picture > 1 && r.lines[1].frame > 1 && c.out.length > 0 && Buffer.concat(c.out).subarray((r.lines[1].frame - 1) * 3600, (r.lines[1].frame - 1) * 3600 + 7920).every((v, _i, all) => v === all[0]) && W.heard().filter((q) => q.plan && !q.file).length === 1, 'the window grows: its windows are read again, a second line says the new size and with which picture of the pipe it begins; ended by a signal: exit 0', r.lines);
  W.size = { w: 40, h: 30 };
  const p = W.cli(['da-1', '--format', 'bgr']); await W.begun(p); await until(() => p.out.length > 1); p.stdout.destroy(); const pr = await p.over;
  ok(pr.code === 0 && await until(() => W.E.leaseOf('da-1').streaming === 0), 'its reader closes the pipe: the end as asked, exit 0, the process gone with it', pr.err);
  const nul = fs.openSync('/dev/full', 'w'), fu = await W.cli(['da-1', '--format', 'bgr'], { stdio: ['ignore', nul, 'pipe'] }).over; fs.closeSync(nul);
  ok(fu.code === 1 && /could not be written \(ENOSPC\)/.test(fu.err) && fu.lines.at(-1).ended === 'ENOSPC', 'stdout is a file on a full disk: said by name, exit 1, never «as asked»', fu.err);
  const [mg, mr] = await LATER.mute; ok(mg.more > 3 && mg.e !== null && mg.e.code === 4, `a stderr nobody reads, full: the pictures go on, and the takeover ends the command (${mg.ms} ms)`, mg);
  ok(mr.more === 0 && mr.e === null, 'RED: with stderr waiting inside the write the pictures stop, and the word that ends them is not heard', mr);
  const eq = await W.cli(['da-1', '--format=bgr', '--fps=60', '--for=0.2']).over; ok(eq.code === 0 && eq.lines[0].format === 'bgr' && eq.lines[0].fps === 60, 'an option written --name=value is that option', eq.err);
  const before = W.heard().length, bad = await Promise.all([['--duration', '3'], ['--fps'], ['--fps', '--times'], ['--fps', '9', '--fps', '10'], ['--times=1'], ['more'], []].map((o) => W.cli(['da-1', ...o, ...(o.length ? ['--for', '1'] : [])], { plain: true }).over));
  ok(bad.every((q) => q.code === 2) && bad.slice(0, 6).every((q, i) => q.err.includes(['--duration is no option', '--fps needs a value', '--fps needs a value', '--fps is given twice', '--times takes no value', 'more is no option'][i])) && /say so: --format/.test(bad[6].err) && W.heard().length === before, 'one it does not have, one without its value or given twice, and a bare `stream <handle>` (its pictures would run into the agent\'s own output): exit 2 by name, nothing asked of the hub', bad.map((q) => [q.code, q.err.split('\n')[0]]));
}

console.log('⑤ --shared');
{
  const f = path.join(W.base, 'live.frames'), c = W.cli(['da-1', '--shared', 'live.frames', '--fps', '60']); await W.begun(c);
  const to = fs.readlinkSync(f), pics = READER.openPictures(to); await until(() => (pics.newest(0) || { n: 0 }).n > 3); const p = pics.newest(0);
  ok(path.dirname(to) === W.mem && p.n > 3 && p.buf[0] === (p.n & 255) && p.buf[p.bytes - 1] === (p.n & 255) && c.out.length === 0, 'the name is a link into the folder in memory (under the session\'s folder when it is relative); the newest picture, whole', [to, p && p.n]);
  const [same, twin] = await Promise.all(['da-1', 'da-2'].map((h) => W.cli([h, '--shared', f]).over));
  ok(same.code === 1 && /\[stream_open\]/.test(same.err) && twin.code === 1 && /\[out_unusable\]/.test(twin.err) && /a stream that runs/.test(twin.err) && fs.readlinkSync(f) === to && c.exitCode === null && await until(() => W.E.leaseOf('da-2').streaming === 0), 'the same name asked for again, for this window or for another: refused, and the running stream keeps its link', [same.err, twin.err]);
  c.kill('SIGTERM'); const r = await c.over;
  ok(r.code === 0 && fs.lstatSync(f, { throwIfNoEntry: false }) === undefined && await until(() => W.left().length === 0), '…and both are gone after it', r.err);
  fs.writeFileSync(f, 'mine'); const no = await W.cli(['da-1', '--shared', f]).over;
  ok(no.code === 1 && /\[out_unusable\]/.test(no.err) && fs.readFileSync(f, 'utf8') === 'mine', 'what stands there already is somebody\'s: refused by name, untouched, nothing asked of the hub', no.err); fs.unlinkSync(f);
  fs.symlinkSync(`${W.mem}/s-00000000000000aa.pictures`, f); const again = await W.cli(['da-1', '--shared', f, '--for', '0.2']).over;
  ok(again.code === 0, 'the dead link of a stream that was killed is no obstacle', again.err);
  const two = await W.cli(['da-1', '--shared', f, '--format', 'bgr']).over; ok(two.code === 2, '--shared and --format: a usage error, exit 2', two.err);
  const ssh = path.join(W.base, '.ssh'); fs.mkdirSync(ssh); const own = await W.cli(['da-1', '--shared', path.join(ssh, 'x')]).over; ok(own.code === 1 && /\[write_path_refused\]/.test(own.err) && !/--out/.test(own.err), 'a name among the user\'s keys: refused, in words of this verb', own.err);
}

if (!NUMPY) ok(true, 'SKIP: no numpy here — the manual\'s reader of the memory is not run');
else { const [n, torn] = (await LATER.big).split(' ').map(Number); ok(n >= 25 && torn === 0, `the manual's reader of the memory, as it stands there, beside 60 pictures of 2560x1440 a second: it has ${n} of the 90, none torn`, await LATER.big); }

console.log('⑥ the person\'s word, at once');
{
  const facts = W.facts, cut = async (w, act, args = ['--format', 'bgr']) => { const c = w.cli(['da-1', ...args]); await w.begun(c); const at = Date.now(), before = w.heard().length; await act(c); const told = await until(() => w.heard().slice(before).some((q) => q.end), 150), r = await c.over; return { ...r, ms: r.at - at, told, left: w.left() }; };
  const is = (r, code, w = W) => r.code === 4 && r.err.includes(`[${code}]`) && r.told && r.ms < SOON && r.left.length === 0 && r.lines.at(-1).ended === code && w.E.leaseOf('da-1')?.streaming !== 1;
  const back = () => { W.E.grantReach('da-1', { kind: 'session', id: 's1' }); W.E.attach('da-1', facts); };
  let r = await cut(W, () => W.E.takeover({ handle: 'da-1', viewerId: 'v1' }));
  ok(is(r, 'window_paused') && /the user took da-1 over/.test(r.err) && !/did NOT run/.test(r.err), 'a takeover: window_paused, exit 4, in its own words (nothing about a command that «did not run»)', r);
  const none = await W.cli(['da-1']).over; ok(none.code === 1 && /\[window_paused\]/.test(none.err), '…and none is started while the user drives', none.err);
  W.E.handback({ handle: 'da-1', viewerId: 'v1' });
  r = await cut(W, () => W.E.revokeReach('da-1', { kind: 'session', id: 's1' })); ok(is(r, 'not_exposed'), 'the share is taken back: not_exposed', r); back();
  r = await cut(W, () => W.E.detach('da-1', facts)); ok(is(r, 'not_attached'), 'the lease is given up: not_attached', r); back();
  let settled = null; r = await cut(W, async () => { await W.E.fillSpanStart('da-1', { purpose: 'wf-1' }); settled = W.heard().at(-1); }); ok(is(r, 'window_paused') && (settled.end === true || settled.stdin === 'closed') && /vault/.test(r.err), 'the vault types: the pictures have stopped before the first key may go', [r.err, settled]); W.E.fillSpanEnd('da-1', { purpose: 'wf-1' });
  // the conversation ends (a person's Stop, its own exit): the program that reads the stream may outlive it, and its lease stands for a grace
  const s1 = W.sessions.get('s1'), SW = require('../src/server/window-standing.js'), standing = SW.create({ activeSessions: W.sessions, ops: {}, locks: { leave() { } }, over: (id) => W.E.sessionOver(id) }), stops = () => { standing.ended('s1', s1); W.sessions.delete('s1'); };   // (as each road of the hub says it)
  r = await cut(W, stops); ok(is(r, 'not_live') && /the conversation it was started in ended/.test(r.err) && !!W.E.leaseOf('da-1'), 'the conversation ends: its stream with it, in that turn, whatever program of it still reads; its lease stands for a restart', r); W.sessions.set('s1', s1);
  { const c = W.cli(['da-1']); await W.begun(c); W.sessions.delete('s1'); await sleep(60); const on = c.exitCode === null; W.E.tick(); const e = await c.over; W.sessions.set('s1', s1); ok(on && e.code === 4 && /\[not_live\]/.test(e.err), 'CONTROL: with no word of the end the stream runs on; the tick, the belt, ends it at its first look, not a minute later with the lease', [on, e.err]); }
  { let go = null; W.wait = new Promise((q) => { go = q; }); const p = W.E.stream('da-1', facts, {}).then(() => 'begun', (e) => e.code); await sleep(20); stops(); go(); W.wait = null; const got = await p; W.sessions.set('s1', s1); ok(got === 'not_live' && W.E.leaseOf('da-1').streaming === 0, 'asked for while the conversation ends: none begins', got); }
  { const ends = []; for (const [f, name] of [['src/ws-handler.js', 'data.sessionId'], ['src/server/session-stdout.js', 'id'], ['src/server/boot-restore.js', 'id']]) { const src = SRC(f); for (let i = src.indexOf(`activeSessions.delete(${name})`); i >= 0; i = src.indexOf(`activeSessions.delete(${name})`, i + 1)) ends.push(src.slice(Math.max(0, i - 3000), i).includes(`.current().ended(${name}, `)); }
    ok(ends.length === 4 && ends.every(Boolean) && SRC('src/server/window-standing.js').includes('over: (id) => windows().sessionOver(id)'), 'every road of an end says so before the conversation leaves the live set (window-standing `ended`), and that is wired to this engine', ends); }
  // every word that takes a window away, for the app's own handle and for one window of it: at once, by its own name
  { const words = { 'a revoke': ['not_exposed', () => W.E.revokeReach('da-1', { kind: 'session', id: 's1' })], 'left out of a group\'s share («except»)': ['excepted', () => { W.E.grantReach('da-1', { kind: 'group', id: 'task-1' }); W.E.revokeReach('da-1', { kind: 'session', id: 's1' }); W.E.setReachExcept('da-1', [{ kind: 'session', id: 's1' }]); }, () => { W.E.setReachExcept('da-1', [], ['conversation:c1']); W.E.revokeReach('da-1', { kind: 'group', id: 'task-1' }); }], 'a takeover': ['window_paused', () => W.E.takeover({ handle: 'da-1', viewerId: 'v1' }), () => W.E.handback({ handle: 'da-1', viewerId: 'v1' })], 'a hold ended': ['not_attached', () => W.E.endHold('da-1', 'asked for another')], 'the conversation ended': ['not_live', stops, () => W.sessions.set('s1', s1)],
      'its window goes on in another conversation': ['not_exposed', () => { s1.backendSessionId = 'c9'; W.E.rejudgeStreams(); }, () => { s1.backendSessionId = 'c1'; }] }, bad = [];
    for (const h of ['da-1', 'da-1.w7']) for (const [word, [code, act, undo]] of Object.entries(words)) { let e = null; const st = await W.E.stream(h, facts, {}); st.done.then((v) => { e = v; }); act(); await until(() => e !== null, 400); if (!e || e.code !== code) bad.push([h, word, e && e.code]); if (undo) undo(); back(); }
    ok(bad.length === 0, `${Object.keys(words).length} words that take a window away, for the app's handle and for one window's: each ends the stream at once, by its own name`, bad); }
  // a reader that stands still: the word reaches the command all the same, and it holds one picture, no more
  const [st, red] = await LATER.still;
  ok(st.e !== null && st.e.code === 4 && st.grew < 6000 && /\[window_paused\]/.test(st.err), 'a reader that stops: the command holds one picture (its memory stands), and the takeover ends it all the same', st);
  ok(red.e === null, 'RED: with the pipe as every other verb has it, the word is held up behind the reader', red);
  // a share by a Task Group: nothing of the holder's asks again, so the change of the store must
  const G = await world({ groups: true });
  r = await cut(G, () => { G.inGroup = false; GH.noteChange(); }); ok(is(r, 'not_exposed', G), 'the session leaves the Task Group that gave the window: not_exposed, with no verb of its own and no clock', r); G.inGroup = true; G.E.attach('da-1', G.facts);
  r = await cut(G, () => { G.groupsThrow = true; GH.noteChange(); }); ok(is(r, 'reach_unreadable', G) && !!G.E.leaseOf('da-1'), 'whether it is shared cannot be read: the pictures stop (reach_unreadable), the lease is kept', r); G.groupsThrow = false; G.close();
  const [goesOn, runs] = await LATER.reds;
  ok(goesOn === 'goes on', 'RED: an engine that does not judge its streams at that change goes on showing the window', goesOn.err);
  ok(runs === 'goes on', 'RED: without the cut in cancelActs a takeover leaves the pictures running', runs.err);
}

console.log('⑦ every other end');
{
  const c = W.cli(['da-1']); await W.begun(c); const before = W.heard().length; c.kill('SIGKILL'); await c.over;
  ok(await until(() => W.heard().slice(before).some((q) => q.end) && W.left().length === 0 && W.E.leaseOf('da-1').streaming === 0), 'the command is killed: its connection was the stream\'s life, the process is told and gone, nothing is left');
  const d = W.cli(['da-1']); await W.begun(d); W.do('die'); const dr = await d.over; W.do('');
  ok(dr.code === 4 && /\[stream_failed\]/.test(dr.err) && W.left().length === 0 && W.heard().at(-1).sweep?.length === 2 && dr.lines.at(-1).pictures > 0, 'the process that takes the pictures dies with no word: stream_failed, and another empties and removes what it left', [dr.err, W.heard().at(-1)]);
  const e = W.cli(['da-1']); await W.begun(e); W.do('deaf'); const at = Date.now(); W.E.takeover({ handle: 'da-1', viewerId: 'v1' }); const er = await e.over; W.do(''); W.E.handback({ handle: 'da-1', viewerId: 'v1' });
  ok(er.code === 4 && /\[window_paused\]/.test(er.err) && W.left().length === 0 && er.at - at < SOON, `one that does not hear the end is killed, and swept: ${er.at - at} ms`, er.err);
  const [well, early, qr, hleft] = await LATER.hang;
  ok(well && early === null && qr.code === 4 && /\[stream_failed\]/.test(qr.err) && /does not answer/.test(qr.err) && hleft === 0, 'the process hangs while the stream runs (or its display does): the tick asks it, and a question not answered by the next one ends the stream by name; one that answers runs on', [well, early, qr.err]);
  const g = W.cli(['da-1']); await W.begun(g); W.do('display'); const gr = await g.over; W.do(''); ok(gr.code === 4 && /\[app_gone\]/.test(gr.err), 'its display went away: the program ended (app_gone)', gr.err);
  const h = W.cli(['da-1']); await W.begun(h); W.size = null; W.live = false; W.do('changed'); const hr = await h.over; W.do(''); W.size = { w: 40, h: 30 }; W.live = true; ok(hr.code === 4 && /\[not-found\]/.test(hr.err) && /nothing is left to stream/.test(hr.err), 'the program ended while its display stands: not-found', hr.err);
  W.E.attach('da-1', W.facts);
  W.do('refuse'); const n = await W.cli(['da-1']).over; W.do(''); ok(n.code === 1 && /\[stream_no_room\]/.test(n.err) && n.out.length === 0 && (await W.cli(['da-1', '--for', '0.1']).over).code === 0, 'a process that cannot begin: refused by its own name, exit 1, nothing on stdout, the place free again', n.err);
  const X = await world(), xc = X.cli(['da-1']); await X.begun(xc); X.close(); const xr = await xc.over; ok(await until(() => X.heard().some((q) => q.end || q.stdin === 'closed')) && xr.code === 3 && /restarted/.test(xr.err) && await until(() => !fs.existsSync(X.mem)), 'VibeSpace ends: the process hears it and empties its file, the command says so and exits', [xr.code, xr.err]);
  fs.mkdirSync(W.mem, { recursive: true }); fs.writeFileSync(path.join(W.mem, 's-00000000000000bb.pictures'), ''); fs.writeFileSync(path.join(W.mem, 'notes.txt'), ''); const SE = require('../src/server/window-stream-engine.js').create({ dataDir: W.base, env: () => ({ PATH: process.env.PATH, STANDIN_DIR: W.base }), python: process.execPath, helper: path.join(REPO, 'scripts/fixtures/window-stream-standin.cjs'), folder: async () => ({ ok: true, dir: W.mem }) }); await SE.clean();
  ok(fs.readdirSync(W.mem).join() === 'notes.txt', 'what a killed hub left is taken away at the next start; a file that is none of ours stays', fs.readdirSync(W.mem)); fs.unlinkSync(path.join(W.mem, 'notes.txt')); await SE.clean(); ok(!fs.existsSync(W.mem), '…and the folder goes with the last of them');
}

console.log('⑧ how many, and who not');
{
  const a = W.cli(['da-1']); await W.begun(a); const second = await W.cli(['da-1']).over;
  ok(second.code === 1 && /\[stream_open\]/.test(second.err) && a.exitCode === null, 'a second stream of the same window: stream_open, the first goes on', second.err);
  const b = W.cli(['da-2']), c = W.cli(['da-3']); await W.begun(b); await W.begun(c); const four = await W.cli(['da-4']).over;
  ok(four.code === 1 && /\[stream_cap\]/.test(four.err) && ['da-1', 'da-2', 'da-3'].every((h) => four.err.includes(h)), 'a fourth on the machine: stream_cap, naming the three, which are its own', four.err);
  W.E.revokeReach('da-4', { kind: 'session', id: 's1' }); W.E.grantReach('da-4', { kind: 'session', id: 's3' }); W.E.attach('da-4', W.E.factsForToken('vsst_cccc')); const other = await W.cli(['da-4'], { token: 'vsst_cccc' }).over;
  ok(other.code === 1 && /\[stream_cap\]/.test(other.err) && /3 streams run/.test(other.err) && !/da-[123]/.test(other.err), '…asked for by another agent: how many, and no word of windows that are not shared with it', other.err);
  W.noted.length = 0; W.recs[1].origin = 'agent-browser'; W.E.tick(); W.recs[1].origin = undefined; ok(W.noted.join() === 'da-2', 'the idle stop of a program is the user\'s setting: a stream is no input to it, but for the agent\'s own browser, as with every other verb', W.noted);
  for (const x of [a, b, c]) x.kill('SIGTERM'); await Promise.all([a.over, b.over, c.over]);
  { const got = []; for (const t of [0, 1]) { let go = null; const facts = W.facts, ac = new AbortController(); if (t) W.wait = new Promise((r) => { go = r; }); const one = W.E.stream('da-1', facts, {}, { signal: ac.signal }).then((s) => s, (e) => e.code); if (!t) await one; await sleep(10); ac.abort(); W.wait = null; const next = W.E.stream('da-1', facts, {}).then((s) => { s.stop(); return s.done.then(() => 'begun'); }, (e) => e.code), third = W.E.stream('da-1', facts, {}).then(() => 'begun', (e) => e.code); if (go) setTimeout(go, 30); got.push(await next, await third); await one; }
    ok(got.join() === 'begun,stream_open,begun,stream_open', 'asked for again right after its command was stopped, while it runs or is still being started: the next one waits for the place and has it; a third beside it is refused', got); }
  W.E.grantReach('da-1', { kind: 'session', id: 's2' }); W.E.detach('da-1', W.facts); W.E.attach('da-1', W.E.factsForToken('vsst_bbbb')); const far = await W.cli(['da-1'], { token: 'vsst_bbbb' }).over;
  ok(far.code === 1 && /\[stream_other_machine\]/.test(far.err) && /screenshot/.test(far.err), 'an agent on another machine than the window: refused by name, with the road it has', far.err); W.E.detach('da-1', W.E.factsForToken('vsst_bbbb')); W.E.attach('da-1', W.facts);
  const out = await W.cli(['da-1', '--region', '30,0,20,20']).over; ok(out.code === 1 && /\[outside_window\]/.test(out.err) && /40x30/.test(out.err) && !/--at is/.test(out.err), 'a region that reaches out of the window: outside_window, naming both, and no word of an --at it has not', out.err);
  // a display that the app does not own: the user's own desktop (dw-…), the shared Desktop
  const kid = spawn('sleep', ['30'], { stdio: 'ignore' }), did = [], sess = new Map([['s1', W.sessions.get('s1')]]), f1 = { sessionId: 's1', session: sess.get('s1'), browserKey: null }; KIDS.push([kid, 'a program of the user']); let desk = true;
  const app = { id: 'da-9', label: 'the shared app', exec: 'x', state: 'ready', display: ':97', pids: { app: 4343 }, backend: 'desktop-singleton', startedAt: 1, readyAt: 1 }, WT = require('../src/window-targets.js');
  const on = (engine) => engine.create({ keeper: { listApps: () => [app], get: (id) => (id === app.id ? app : null), sessionPids: () => [4343], x11EnvFor: () => ({}), registry: () => [], windows: async () => ({ ok: true, windows: [{ id: 5, title: 'one', cls: 'a', x: 0, y: 0, w: 400, h: 300, mapped: true }, { id: 6, title: 'two', cls: 'b', x: 0, y: 0, w: 390, h: 290, mapped: true }] }) },
    dataDir: path.join(W.base, `data-${did.length}-${engine === ENGINE}`), env: () => ({}), activeSessions: sess, serverSetting: (k) => (/esktop/.test(String(k)) ? desk : undefined), log: { warn() { }, log() { } }, groupsOf: () => [], modeProbeMs: 0, bins: { xdotool: '/bin/true' }, wt: { ...WT, probeA11y: async () => ({ ok: true, apps: 1 }), runHelper: async (q) => (q.op === 'apps' ? { ok: true, apps: [{ name: 'editor', pid: kid.pid, windows: ['notes'] }] } : { ok: false, code: 'x', why: 'x' }) },
    streamParts: { start: () => { did.push('begun'); let go; const h = { failed: null, gone: new Promise((r) => { go = r; }), plan() { }, end() { go({ pictures: 1, why: 'asked' }); }, ready: Promise.resolve({ ok: true, w: 400, h: 300 }) }; return h; }, sweep: async () => ({}), folder: async () => ({ ok: true, dir: W.base }) } });
  const holds = (E) => { E.boot(); E.grantReach('da-9', { kind: 'session', id: 's1' }); E.setShareMode('da-9', 'pixels'); E.attach('da-9', f1); return E; }, codeOf = (p) => p.then((s) => { s.stop(); return 'BEGUN'; }, (e) => `${e.code}${/nothing there is streamed$/.test(e.message) ? ', no more' : ''}`), O = holds(on(ENGINE)), L9 = await O.list(f1), dw = L9.targets.find((t) => /^dw-/.test(t.handle)).handle; O.attach(dw, f1);
  ok(WT.verbVerdicts({}).stream.ok === true && L9.verbs.stream.ok === false && /shared Desktop/.test(L9.verbs.stream.why) && L9.verbsDesktop.stream.ok === false && (CLI_SRC.match(/'screenshot', 'stream'/g) || []).length === 2, '`list` says of `stream` what it says of each verb: that it is there, or why not', [L9.verbs.stream, L9.verbsDesktop.stream]);
  const said = [await codeOf(O.stream(dw, f1, {})), await codeOf(O.stream('da-9', f1, {})), await codeOf(O.stream(`${dw}.w5`, f1, {})), await codeOf(O.stream('da-9.w5', f1, {}))]; desk = false; said.push(await codeOf(O.stream(dw, f1, {}))); desk = true; O.shutdown();
  ok(said.join(' | ') === 'stream_own_desktop, no more | stream_own_desktop, no more | window_subject_shared | window_subject_shared | desktop_consent_off' && did.length === 0, 'the user\'s own desktop and an app on their shared Desktop: neither is streamed, by its handle or by one window\'s, and with their switch off that is the word; no process begun', said);
  const R9 = holds(on(MUT.load('src/server/window-targets-engine.js', anchored(SRC('src/server/window-targets-engine.js'), 'if (!ownsItsDisplay(rec)) throw no(\'stream_own', 'if (rec.origin === \'desktop\') throw no(\'stream_own', 'the shared Desktop'), 'shared-desktop'))), red9 = await codeOf(R9.stream('da-9', f1, {})); R9.shutdown(); endOwn(kid, 'a program of the user'); await new Promise((r) => (kid.signalCode ? r() : kid.once('close', r))); ok(red9 === 'BEGUN', 'RED: with the user\'s own desktop alone refused, a stream of the shared Desktop begins', red9);
  const md = await W.cli(['md-h1']).over; ok(md.code === 1 && /\[stream_other_machine\]/.test(md.err), 'a machine\'s desktop: refused by name', md.err);
}

console.log('⑨ what is said');
{
  const marks = () => W.casts.filter((m) => m.type === 'window-leases-updated').map((m) => m.leases.find((l) => l.handle === 'da-1')?.streaming), c = W.cli(['da-1', '--fps', '20']); await W.begun(c); const seen = marks().at(-1); await sleep(200); c.kill('SIGTERM'); await c.over; await until(() => marks().at(-1) === 0);
  const after = marks().at(-1), A = (await W.audit()).slice(-2);
  ok(seen > 0 && after === 0, 'every open page hears that the window is watched live, and that it is no more', [seen, after]);
  ok(A[0].verb === 'stream' && A[0].ok === true && A[0].sessionId === 's1' && A[0].w === 40 && A[1].verb === 'stream-end' && A[1].pictures > 2 && A[1].seconds > 0 && A[1].why === 'its command ended', 'the audit: one line at the start, one at the end with how many pictures and how long', A);
  const { windowStreamBadge } = await import('../src/lib/window-live-mode.js');
  ok(/live/.test(windowStreamBadge({ leased: true, mode: 'watch', streaming: 5 }).short) && windowStreamBadge({ leased: true, mode: 'takeover', streaming: 5 }) === null && windowStreamBadge({ leased: true, mode: 'watch', streaming: 0 }) === null && windowStreamBadge({}) === null, 'the person\'s mark: a word more on the badge while it is watched, none while the user drives or nobody streams');
  const man = SRC('docs/agent/window-manual.md'), use = CLI_SRC;
  ok(['vibespace-window stream', '--shared', 'stream_open', 'stream_cap', 'exit code 4'].every((w) => man.includes(w)) && ['--shared <file>', 'exits 4'].every((w) => use.includes(w)) && man.includes(`m[${S.HEAD.SEQUENCE}:${S.HEAD.SEQUENCE + 8}]`) && man.includes(`${S.HEAD.RECORDS} + ${S.HEAD.RECORD} *`), 'the manual and the usage name the verb, its two ways and its exit; the manual\'s readers read this very head', null);
}
W.close();
{ const r = await endRest(KIDS); ok(r.ok && r.stood.length === 0, `nothing this suite started runs on (${r.held} of its own)`, r); }
for (const r of copiesCensus(MUT.files, MUT.dir, REPO, { minCopies: 4, label: 'test-window-stream: ' })) ok(r.pass, r.name, r.detail);
report();
