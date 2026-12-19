#!/usr/bin/env node
// test-transfer-cancel-walk — row B-420a's WALK OF CUT POINTS and its ORACLES (主开发 r9578 / r9689 / r10824), moved VERBATIM out of test-transfer-cancel-end by
//   the tier rule (主开发 r10871 / r10887, lane bl-scratch): HEAVY — every cell runs the far script under a REAL local sh, its truth what the
//   disk shows: (u) a stall at every step's edge of six roads, at each a Cancel and a lost link, the four laws read there and at the end,
//   a device's own copy and move, and (u)'s CONTROL; (v) a move into itself; (w) «lnk/» moved as the link; (x) no chmod given a link; (y) a
//   disk that keeps no modes; (z1) what the person is told, read from the route's own answer, and (z1 b) a second press before the name; (z2)
//   the roads table against the release; (z3) the owner kept; (z4 a) the link ending between «naming» and «taken»; (z4 d) a source gone
//   before its mode was read; (z5) the follow of 主开发 r9783 — «naming» before the removal, a rename said, the folder said first, an owner
//   refused said (its this-machine half (z5 2b) in test-transfer-cancel-end). Every wait at an edge ends on a FACT under STALL_WAIT_MS; a scene that did not form is NOT FORMED by name.
// Run: node scripts/test-transfer-cancel-walk.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { checker } from './lib/check.mjs';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
// 主开发 r10824: A SCENE THAT DID NOT FORM is said BY NAME (a skip line, which the gate counts on the suite's row) and COUNTED in the
// suite's closing line («ALL PASS (n, k NOT FORMED: …)»): never a pass, never a breach
const unformed = [];
const { ok, report } = checker({ log: (l) => console.log(unformed.length && /^\n(?:ALL PASS \(\d+|\d+ FAILED \(\d+ passed)\)$/.test(l) ? `${l.slice(0, -1)}, ${unformed.length} NOT FORMED: ${unformed.join('; ')})` : l) });
const notFormed = (tag, why) => { unformed.push(tag); console.log(`  - SKIP — NOT FORMED: ${tag}: ${why}`); };
const MC = mutantCopies('transfer-cancel-walk', REPO);
const ROOT = scratch('transfer-cancel-walk'); fs.mkdirSync(ROOT, { recursive: true });
{ const kind = fs.statfsSync(ROOT).type; console.log(`  (the scene ${ROOT}: its file system's kind 0x${kind.toString(16)}${kind === 0x01021994 ? ', a memory file system (tmpfs)' : ''} — a fact for the log; it decides nothing)`); }   // 主开发 r10887
const readRel = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const FILES_REL = 'src/routes/files.js', FILES = readRel(FILES_REL);
const SFW_REL = 'src/safe-fs-worker.js', SFW = readRel(SFW_REL);
const SFS_REL = 'src/safe-fs.js', SFS = readRel(SFS_REL);
const PAGE_REL = 'src/lib/file-explorer-ops.js', PAGE = readRel(PAGE_REL);
const UP = readRel('src/lib/file-explorer-uploads.js');
const HUBTMP_REL = 'src/server/hub-tmp.js', HUBTMP = readRel(HUBTMP_REL);
const routes = (text, tag) => require(MC.write(FILES_REL, text + '\nmodule.exports.__doCopy = doCopy; module.exports.__doMove = doMove; module.exports.__opSink = opSink; module.exports.__transferOps = transferOps; module.exports.__mergeStopped = mergeStopped; module.exports.__scs = stagedCopyBuilt; module.exports.__SF = SYNC_FILE; module.exports.__ST = SYNC_TREE;   // the suite\'s own handles (this copy only)\n', tag));
const worker = (text, tag) => require(MC.write(SFW_REL, text, tag, text === SFW ? { same: true } : {}));
const LIVE = routes(FILES, 'live'), W_LIVE = worker(SFW, 'w-live');
const pool = (W) => ({ call: async (op, x) => W.runOp(op, x).result });
const answer = () => ({ code: 200, body: null, status(c) { this.code = c; return this; }, json(o) { this.body = o; return this; } });
const call = async (fn, body, { W = W_LIVE, P = null, op = null } = {}) => { const res = answer(); try { await fn({ body, query: {}, headers: {}, socket: {}, app: { locals: { getRemoteFs: () => null, safeFs: P || pool(W) } }, ...(op ? { _transferOp: op } : {}) }, res); } catch (e) { res.threw = e.message; } return res; };
// THE REAL cancel and status routes: the router's own handlers for /api/file/transfer-status
const routeOf = (R, m) => R.stack.find((l) => l.route && l.route.path === '/api/file/transfer-status' && l.route.methods[m]).route.stack[0].handle;
const ask = (R, m, id) => { const res = answer(); routeOf(R, m)({ query: { id }, body: {}, headers: {} }, res); return res; };
const running = (dest) => ({ done: 0, total: 0, status: 'running', error: null, dest, cancel: null });
let seq = 0;
const scene = () => { const d = path.join(ROOT, `s-${++seq}`); fs.mkdirSync(d, { recursive: true }); return d; };
const filesOf = (dir, n, name = (i) => `f${String(i).padStart(2, '0')}.txt`) => { fs.mkdirSync(dir, { recursive: true }); for (let i = 0; i < n; i++) fs.writeFileSync(path.join(dir, name(i)), `f${i}\n`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// THE PAGE's own helpers, bundled from the file (or a copy's text) and loaded in a language
const esbuild = require('esbuild');
const STUB = { name: 'build-version', setup(b) { b.onResolve({ filter: /build-version\.js$/ }, () => ({ path: 'bv', namespace: 'stub' })); b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: "export const BUILD_VERSION = 'test';", loader: 'js' })); } };
let pageSeq = 0;
async function bundle(text = null) {
  const out = path.join(ROOT, `page-${++pageSeq}.mjs`);
  const stdin = text == null ? { contents: "export { cancelEndOf, cancelEndWords, rowPress, clipAfterPaste, rowEndLook, replyWithin, fsErrorText, fsNoteText } from './src/lib/file-explorer-ops.js';", resolveDir: REPO, loader: 'js' }
    : { contents: text, resolveDir: path.join(REPO, 'src/lib'), sourcefile: 'file-explorer-ops.copy.js', loader: 'js' };
  await esbuild.build({ stdin, bundle: true, format: 'esm', platform: 'node', target: 'es2022', outfile: out, logLevel: 'silent', loader: { '.css': 'text' }, plugins: [STUB] });
  return out;
}
const inLang = async (file, lang) => { globalThis.localStorage = { getItem: () => lang, setItem() { }, removeItem() { } }; return import(pathToFileURL(file).href + '?lang=' + lang); };
const speak = (lang, fn) => { globalThis.localStorage = { getItem: () => lang, setItem() { }, removeItem() { } }; return fn(); };
// the release's rules, all in ONE copy of the page (each helper reverted, each judged by its own leg)
const RELEASE = [
  ["  if (uncarried) return 'uncarried';\n  return reply && reply.ended ? 'ended' : 'unknown';\n", "  return 'ended';   // the release: any press, then a whole landing — «had already finished»\n"],
  ["export function rowPress(status) { return status === 'done' ? 'nothing-to-cancel' : status === 'error' || status === 'cancelled' ? 'close' : 'ask'; }", "export function rowPress(status) { return status === 'done' ? 'nothing-to-cancel' : 'ask'; }"],
  ["  if (cancelled && stoppedAt >= 0) return { ...clip, paths: clip.paths.slice(stoppedAt) };\n", ''],
  ["return p.verb === 'copy' ? t('the copy into {dest} did not end", "return false ? t('the copy into {dest} did not end"],
  ["  if (status === 'cancelled') return { cls: 'file-upload-cancelled', word: t('Cancelled') };\n", "  if (status === 'cancelled') return { cls: 'file-upload-error', word: t('Failed') };\n"],
  ["export function replyWithin(p, ms = CANCEL_REPLY_MS) { let tm = null; return Promise.race([Promise.resolve(p).catch(() => null), new Promise((r) => { tm = setTimeout(() => r(null), ms); })]).finally(() => clearTimeout(tm)); }", "export function replyWithin(p) { return Promise.resolve(p).catch(() => null); }   // unbounded: the cure's first form"],
].reduce((text, [a, b]) => anchored(text, a, b, 'the release\'s page rule'), PAGE);

const pools = [];
try {
  const PAGE_FILE = await bundle(), RELEASE_FILE = await bundle(RELEASE);
  const P = {}, PR = {};
  for (const lang of ['en', 'zh', 'ja']) { P[lang] = await inLang(PAGE_FILE, lang); PR[lang] = await inLang(RELEASE_FILE, lang); }
  console.log('⑮ row B-420a (主开发 r9578 / r9689): THE WALK OF CUT POINTS and its oracles, the far script under a real sh');
  {
    const { SafeFs: SF15 } = require(path.join(REPO, SFS_REL));
    const { spawn } = require('node:child_process');
    const PIECE = { at: 1024 * 1024, size: 64 * 1024, holdMs: 15 };   // the seam: a 4 MiB file over a 1 MiB threshold, 64 KiB pieces
    const big = (p, n = 4 * 1024 * 1024) => { const b = Buffer.alloc(n); for (let i = 0; i < n; i += 4096) b.writeUInt32LE(i >>> 0, i); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, b); return b; };
    const stageOf = (dir, name) => fs.readdirSync(dir).filter((x) => x.startsWith(`${name}.vs-partial`)).map((x) => path.join(dir, x));
    const sizeOf = (ps) => ps.reduce((k, p) => { try { const st = fs.statSync(p); return k + (st.isDirectory() ? fs.readdirSync(p).reduce((j, x) => { try { return j + fs.statSync(path.join(p, x)).size; } catch { return j; } }, 0) : st.size); } catch { return k; } }, 0);
    const runFar = (script, { onDot = null, onStart = null, env = null, cwd = null, pipeIgnored = false } = {}) => new Promise((resolve) => {
      // 主开发 r12517 (3): the built command EXEC'd by this sh — a hang-up the scene sends reaches the built sh itself, whatever sh runs here
      const full = `${LIVE.__SF}\n${LIVE.__ST}\n${/^sh -c '/.test(script) ? `exec ${script}` : script}`, opts = { stdio: ['ignore', 'pipe', 'pipe'], ...(env ? { env } : {}), ...(cwd ? { cwd } : {}) };
      const c = pipeIgnored ? spawn('sh', ['-c', 'trap "" PIPE; exec sh -c "$1"', 'sh', full], opts) : spawn('sh', ['-c', full], opts);   // a far shell may start with SIGPIPE ignored
      if (onStart) onStart(c);
      let out = '', err = '', dots = 0;
      c.stdout.on('data', (b) => { out += b; dots += (String(b).match(/\./g) || []).length; if (onDot) onDot(dots, c); });
      c.stderr.on('data', (b) => { err += b; });
      c.on('close', (code, sig) => resolve({ code, sig, out, err }));
    });
    const Q = (x) => `'${String(x).replace(/'/g, `'\\''`)}'`;
    const { RemoteFs } = require(path.join(REPO, 'src/remote-fs.js'));
    const { execFile } = require('node:child_process');
    const farMachine = (gate) => {
      const m = new RemoteFs({ get: () => ({ id: 'm1', name: 'm1', transport: 'ssh' }), dataPlaneOn: () => false });
      const held = (cmd) => (/VS-COPY-DONE|cp -p --|mv -n '/.test(cmd) ? `while [ ! -e ${Q(gate)} ]; do sleep 0.02; done; ${cmd}` : cmd);
      m._run = (id, cmd) => new Promise((resolve, reject) => { execFile('sh', ['-c', held(cmd)], { encoding: 'buffer', timeout: 20000 }, (err, out, e) => (err ? reject(new Error(String(e || '').trim() || err.message)) : resolve(out))); });
      m._spawn = (id, cmd) => { m.spawned = true; return spawn('sh', ['-c', held(cmd)], { stdio: ['ignore', 'pipe', 'pipe'] }); };
      m.info = async (id, q) => ({ isDirectory: fs.statSync(q).isDirectory() });
      m._win = async () => null;
      return m;
    };
    const isLink = (q) => { try { return fs.lstatSync(q).isSymbolicLink(); } catch { return false; } };
    // (u) 主开发 r9578: THE WALK OF CUT POINTS on one ssh machine — the staged copy, the Replace and the staged move (a file, a file in pieces, a folder;
    // a move across disks), a STALL placed at every step's edge (the stage made, the bytes, the modes, the name taken, the sync, the source's removal)
    // and at each stall a Cancel and a lost link; at each the far disk and the row are read against FOUR LAWS: (1) nothing stands under the final name
    // unless it is whole; (2) the source is whole unless the move has landed; (3) nothing of the copy is readable more widely than its source (the
    // stage's own mode read at the stall; the source is 0600 / 0700); (4) the row's words are what the disk shows. A device's own copy and move: its op
    // held at a stall, a Cancel and a lost link. Every cut point's breach is named; the walk holds when none is left
    const { PassThrough } = require('node:stream'), { EventEmitter } = require('node:events'), crypto = require('node:crypto');
    const farLink = (cmd, env = null) => {   // the hub's ssh child stood in: the far sh runs here; the hub's kill ends ITS end (the far sh runs on until its next write); a cut is the link lost (255)
      const real = spawn('sh', ['-c', cmd], { stdio: ['ignore', 'pipe', 'pipe'], ...(env ? { env } : {}) });
      const fake = new EventEmitter(); fake.stdout = new PassThrough(); fake.stderr = new PassThrough(); fake.pid = real.pid; fake.exitCode = null; fake.signalCode = null;
      let gone = false, handed = '';   // 主开发 r10875: what the route was handed (the text a cell's wait reads), and whether the link ended
      const end = (code, sig) => { if (gone) return; gone = true; try { real.stdout.destroy(); } catch { } fake.exitCode = code; fake.signalCode = sig; fake.stdout.end(); fake.stderr.end(); fake.emit('close', code, sig); };
      real.stdout.on('data', (b) => { if (!gone) { handed += b; fake.stdout.write(b); } }); real.stderr.on('data', (b) => { if (!gone) fake.stderr.write(b); });
      const done = new Promise((res) => real.on('close', (c, sg) => { if (!gone) { gone = true; fake.exitCode = c; fake.signalCode = sg; fake.stdout.end(); fake.stderr.end(); fake.emit('close', c, sg); } res(); }));
      fake.kill = (sig) => { end(null, sig || 'SIGTERM'); return true; };
      return { fake, cut: () => end(255, null), done, handed: () => handed, ended: () => gone };
    };
    const sumOf = (q) => { const h = crypto.createHash('sha1'); const walk = (x, rel) => { const st = fs.lstatSync(x); if (st.isDirectory()) { h.update(`d:${rel}\n`); for (const n of fs.readdirSync(x).sort()) walk(path.join(x, n), `${rel}/${n}`); } else h.update(`f:${rel}:`).update(fs.readFileSync(x)); }; walk(q, '.'); return h.digest('hex'); };
    const wholeAt = (q, sum) => { try { return sumOf(q) === sum; } catch { return false; } };
    const widerEntries = (dir, base) => { const out = []; for (const n of fs.readdirSync(dir).filter((x) => x.startsWith(`${base}.vs-partial`))) { const walk = (x) => { const st = fs.lstatSync(x); if (st.isSymbolicLink()) return; if (st.mode & 0o077) out.push(`${path.relative(dir, x)} ${(st.mode & 0o7777).toString(8)}`); if (st.isDirectory()) for (const c of fs.readdirSync(x)) walk(path.join(x, c)); }; walk(path.join(dir, n)); } return out; };
    // 主开发 r10824: A WAIT AT AN EDGE ENDS ON A FACT — its marker (the far copy reached its edge), or the copy's own end (the route answered) —
    // under ONE named bound, and says what it saw: «reached»; «ended» (the copy ended WITHOUT reaching its edge: a breach, as before); «bound»
    // (neither within STALL_WAIT_MS: the scene NOT FORMED, by name). The walk's red at load 97 («copy/folder/syncing/cancel: the stall was never
    // reached») was a COUNT, 400 looks of 10 ms, read as a breach while the folder's many short processes were still on their way. `count` keeps
    // that counted wait for (u)'s control alone («never»)
    const STALL_WAIT_MS = 60000;
    const edgeOrEnd = async (reached, pr, { count = 0 } = {}) => { let ended = false; pr.then(() => { ended = true; }, () => { ended = true; }); const t0 = Date.now();
      for (let i = 0; ; i++) { if (reached()) return 'reached'; if (count) { if (i >= count) return 'never'; } else if (ended) return reached() ? 'reached' : 'ended'; else if (Date.now() - t0 > STALL_WAIT_MS) return 'bound'; await sleep(10); } };
    const stallOrEnd = (marker, pr, o) => edgeOrEnd(() => fs.existsSync(marker), pr, o);
    // 主开发 r10871 / r10875: THE WALK'S WAITS ARE FACTS — a cell never sleeps for a clock: it waits on what it already holds (the link's own end,
    // the press read as landed, the route's answer and every far command it started, the row out of «running»), under the one bound
    const factWait = async (fact) => { const t0 = Date.now(); while (!fact()) { if (Date.now() - t0 > STALL_WAIT_MS) return false; await sleep(5); } return true; };
    const CELL_END_MS = 25;   // the seam's end timer, the suite's own (a person's is CANCEL_END_MS): short, for the cell waits on the end itself
    const AFTER_NAME = new Set(['named', 'syncing', 'removing']);   // the edges after «VS-NAME-TAKEN»: a press there is read as landed
    class EdgeMiss extends Error { constructor(l, seen, ms) { super(seen === 'bound' ? `the far copy neither reached its edge «${l}» nor ended within STALL_WAIT_MS (${STALL_WAIT_MS / 1000} s)` : `the far copy ENDED without reaching its edge «${l}» (${ms} ms)`); this.seen = seen; } }
    const edgeLeg = async (leg, fn) => { try { return await fn(); } catch (e) { if (!(e instanceof EdgeMiss)) throw e; if (e.seen === 'bound') notFormed(leg, e.message); else ok(false, `${leg}: ${e.message} — a breach`); return null; } };
    let walkSeq = 0;
    const walkCell = async (R, { verb, kind, label, act }, { farEnv = null, waitCount = 0, hold = null, name = '' } = {}) => {
      const d = scene(), from = path.join(d, kind === 'folder' ? 'srcdir' : 'src.bin'), to = path.join(d, 'dest'), stallDir = path.join(d, 'stall'), tag = `${name}${verb}/${kind}/${label}/${act}`, v = [];
      fs.mkdirSync(stallDir);
      if (kind === 'folder') { fs.mkdirSync(path.join(from, 'sub'), { recursive: true }); fs.writeFileSync(path.join(from, 'a.txt'), 'secret a\n'); fs.writeFileSync(path.join(from, 'sub', 'b.txt'), 'secret b\n'); for (const q of [path.join(from, 'a.txt'), path.join(from, 'sub', 'b.txt')]) fs.chmodSync(q, 0o600); fs.chmodSync(path.join(from, 'sub'), 0o700); fs.chmodSync(from, 0o700); }
      else { big(from, kind === 'pieces' ? 4096 : 1500); fs.chmodSync(from, 0o600); }
      if (verb === 'replace') fs.writeFileSync(to, 'the old file\n');
      const sum = sumOf(from), oldSum = verb === 'replace' ? sumOf(to) : null;
      const m = farMachine(path.join(d, 'gate')); fs.writeFileSync(path.join(d, 'gate'), '');
      let runs = 0; { const r0 = m._run; m._run = (...a) => { runs++; return r0(...a).finally(() => { runs--; }); }; }   // the route's own far commands (the mark, its removal), counted
      let link = null; m._spawn = (id, cmd) => { link = farLink(cmd, farEnv); return link.fake; };
      const op = running(to), id = `tf-walk-${++walkSeq}`; op.farSeam = { stall: label, dir: stallDir, xdev: verb === 'move', endMs: CELL_END_MS, ...(kind === 'pieces' ? { at: 1024, size: 512 } : {}) };
      R.__transferOps.set(id, op);
      const pr = (verb === 'move' ? R.__doMove : R.__doCopy)({ body: { src: from, dest: to, host: 'm1', ...(verb === 'replace' ? { overwrite: true } : {}) }, query: {}, headers: {}, socket: {}, app: { locals: { getRemoteFs: () => m, safeFs: pool(W_LIVE) } }, _transferOp: op }, R.__opSink(op, id));
      if (hold && hold.atMs != null) setTimeout(hold.release, hold.atMs);   // (u)'s control: the held step let go INTO the wait
      const t0 = Date.now(), seen = await stallOrEnd(path.join(stallDir, `at-${label}`), pr, { count: waitCount }), waitedMs = Date.now() - t0;
      if (hold) hold.release();   // (u)'s control, the old count: the held step let go only once the count has said its word
      if (seen === 'never') v.push(`${tag}: the stall was never reached`);   // the tip's counted wait — (u)'s control alone
      else if (seen === 'ended') v.push(`${tag}: the copy ENDED without reaching its edge «${label}» (${waitedMs} ms)`);
      else if (seen === 'bound') { notFormed(`(u) ${tag}`, `the far copy neither reached its edge «${label}» nor ended within STALL_WAIT_MS (${STALL_WAIT_MS / 1000} s)`); if (link) link.cut(); }
      else {
        for (const w of widerEntries(d, 'dest')) v.push(`${tag}: LAW 3 at the stall — ${w} is readable more widely than its source`);
        if (fs.existsSync(to) && !wholeAt(to, sum) && !(verb === 'replace' && wholeAt(to, oldSum))) v.push(`${tag}: LAW 1 at the stall — something not whole stands under the name`);
        if (label !== 'removing' && !wholeAt(from, sum)) v.push(`${tag}: LAW 2 at the stall — the source is not whole before the move landed`);
        if (act === 'cancel' && AFTER_NAME.has(label) && !(await factWait(() => /^VS-NAME-TAKEN$/m.test(link.handed())))) notFormed(`(u) ${tag}`, `the route was not handed «VS-NAME-TAKEN» within STALL_WAIT_MS (${STALL_WAIT_MS / 1000} s)`);
        if (act === 'cancel') ask(R, 'delete', id); else if (link) link.cut();
        if (act === 'cancel' && !(await factWait(() => link.ended() || op.cancelRoad === 'landed'))) notFormed(`(u) ${tag}`, `the press neither ended the link nor was read as landed within STALL_WAIT_MS (${STALL_WAIT_MS / 1000} s)`);   // the press's own end: the short timer ended the link, or after the name it was read as landed
        if (act !== 'cancel') await new Promise((r) => setImmediate(r));   // a lost link is heard in its own close: one turn for the route's handlers
      }
      fs.writeFileSync(path.join(stallDir, `go-${label}`), '');
      await pr; if (link) await link.done; await factWait(() => runs === 0 && ask(R, 'get', id).body.status !== 'running');   // every far command of the route ended, the row out of «running»
      const st = ask(R, 'get', id).body, words = String(st.error || '');
      if (seen === 'bound') return { tag, v: [], st, seen, nf: true };   // NOT FORMED: never a pass, never a breach
      const nameWhole = wholeAt(to, sum), nameAbsent = !fs.existsSync(to), oldStands = verb === 'replace' && wholeAt(to, oldSum), srcWhole = wholeAt(from, sum), srcGone = !fs.existsSync(from);
      if (!nameAbsent && !nameWhole && !oldStands) v.push(`${tag}: LAW 1 — after the end something not whole stands under the name`);
      if (verb === 'move' && !nameWhole && !srcWhole) v.push(`${tag}: LAW 2 — the move did not land and its source is not whole`);
      if (st.status === 'cancelled' && !(verb === 'replace' ? oldStands : nameAbsent)) v.push(`${tag}: LAW 4 — the row says «cancelled» while the copy stands under the name («${words}»)`);
      if (/nothing stands at its name/.test(words) && !nameAbsent) v.push(`${tag}: LAW 4 — «nothing stands at its name» while the copy stands there`);
      if (/the source stands as it was/.test(words) && !srcWhole) v.push(`${tag}: LAW 4 — «the source stands as it was» while it is ${srcGone ? 'gone' : 'not whole'}`);
      if (/standing at its name stays as it was/.test(words) && !oldStands) v.push(`${tag}: LAW 4 — «the file standing at its name stays as it was» while it was replaced`);
      if (st.status === 'done' && !nameWhole) v.push(`${tag}: LAW 4 — the row says done while the name is not whole`);
      if (st.status === 'done' && verb === 'move' && !srcGone) v.push(`${tag}: LAW 4 — the row says moved while the source still stands`);
      if (st.code === 'move_source_left' && !(nameWhole && fs.existsSync(from))) v.push(`${tag}: LAW 4 — «both stand» while they do not`);
      for (const w of widerEntries(d, 'dest')) v.push(`${tag}: LAW 3 after the end — ${w} is left readable more widely than its source`);
      if (fs.existsSync(to) && nameWhole && kind !== 'folder' && (fs.statSync(to).mode & 0o077)) v.push(`${tag}: LAW 3 — the copy at the name is readable more widely than its 0600 source`);
      return { tag, v, st, seen, nf: false };
    };
    const CELLS = { file: ['staged', 'bytes', 'modes', 'named'], pieces: ['staged', 'bytes', 'modes', 'named'], folder: ['staged', 'bytes', 'modes', 'named', 'syncing'] };
    const SCEN = [['copy', 'file'], ['copy', 'pieces'], ['copy', 'folder'], ['replace', 'file'], ['move', 'file'], ['move', 'folder']];
    const walkAll = async (R) => (await Promise.all(SCEN.map(async ([verb, kind]) => { const out = []; for (const label of [...CELLS[kind], ...(verb === 'move' ? ['removing'] : [])]) for (const act of ['cancel', 'lost']) out.push(await walkCell(R, { verb, kind, label, act })); return out; }))).flat();
    // the device road: its agent's own op held at a stall — a Cancel is held and the copy lands whole, said uncarried; a lost link ends the op with nothing written
    const devCell = async (R, { verb, act }) => {
      const d = scene(), from = path.join(d, 'src.bin'), to = path.join(d, 'dest'), tag = `device-${verb}/op/${act}`, v = []; big(from, 1500); fs.chmodSync(from, 0o600); const sum = sumOf(from);
      let go = null; const gate = new Promise((res) => { go = res; }); let started = false;
      const rfs = { as() { return this; }, _win: async () => ({}), _run: async () => '0', standsAt: async () => false,
        copy: async (h, a, b) => { started = true; const how = await gate; if (how === 'lost') throw new Error('device link lost'); fs.copyFileSync(a, b); return { success: true }; },
        move: async (h, a, b) => { started = true; const how = await gate; if (how === 'lost') throw new Error('device link lost'); fs.renameSync(a, b); return { success: true }; } };
      const op = running(to), id = `tf-walkdev-${++walkSeq}`; R.__transferOps.set(id, op);
      const pr = (verb === 'move' ? R.__doMove : R.__doCopy)({ body: { src: from, dest: to, host: 'h1' }, query: {}, headers: {}, socket: {}, app: { locals: { getRemoteFs: () => rfs, safeFs: pool(W_LIVE) } }, _transferOp: op }, R.__opSink(op, id));
      const seen = await edgeOrEnd(() => started, pr);   // 主开发 r10824: the agent's op STARTED (a fact), or the op ended, under STALL_WAIT_MS — no count
      if (seen === 'reached') { if (act === 'cancel') { ask(R, 'delete', id); go('done'); } else go('lost'); }
      else if (seen === 'ended') v.push(`${tag}: the op ENDED before the agent's copy started`);
      else { notFormed(`(u) ${tag}`, `the agent's op neither started nor ended within STALL_WAIT_MS (${STALL_WAIT_MS / 1000} s)`); go('lost'); }
      await pr; await factWait(() => ask(R, 'get', id).body.status !== 'running');   // the row out of «running», a fact
      const st = ask(R, 'get', id).body, nameWhole = wholeAt(to, sum), nameAbsent = !fs.existsSync(to);
      if (seen !== 'reached') return { tag, v, st, seen, nf: seen === 'bound' };
      if (act === 'cancel' && !(st.status === 'done' && st.cancelUncarried === true && nameWhole)) v.push(`${tag}: LAW 4 — a held press on the agent's op does not end as its landing (${st.status})`);
      if (act === 'lost' && !(st.status === 'error' && nameAbsent && (verb !== 'move' || wholeAt(from, sum)))) v.push(`${tag}: LAW 1/2/4 — a lost device link: ${st.status}, the name ${nameAbsent ? 'absent' : 'present'}`);
      return { tag, v, st, seen, nf: false };
    };
    const walkDev = async (R) => Promise.all([['copy', 'cancel'], ['copy', 'lost'], ['move', 'cancel'], ['move', 'lost']].map(([verb, act]) => devCell(R, { verb, act })));
    // (u)'s CONTROL (主开发 r10824), beside the walk: a folder's BYTE STEP held by a stand-in first on the far PATH — a cp that waits for the
    // suite's own go-file — so the edge «modes» comes after the old count. THE OLD COUNT (the tip's wait, 400 looks of 10 ms; here 40, the held
    // step let go only once it has said its word) reads «never reached»; THE CURED WAIT (the step let go 300 ms into it) reads the edge REACHED
    // and judges the four laws there
    const realCp = ['/usr/bin/cp', '/bin/cp'].find((x) => fs.existsSync(x)) || 'cp', holdShim = path.join(ROOT, 'hold-shim'); fs.mkdirSync(holdShim, { recursive: true });
    fs.writeFileSync(path.join(holdShim, 'cp'), `#!/bin/sh\nwhile [ ! -e "$VS_TCE_HOLD" ]; do sleep 0.02; done\nexec ${realCp} "$@"\n`, { mode: 0o755 });
    const heldWalk = (waitCount, atMs) => { const hf = path.join(ROOT, `hold-${waitCount ? 'count' : 'fact'}`);
      return walkCell(LIVE, { verb: 'copy', kind: 'folder', label: 'modes', act: 'cancel' }, { farEnv: { ...process.env, PATH: `${holdShim}:${process.env.PATH || '/usr/bin:/bin'}`, VS_TCE_HOLD: hf }, waitCount, hold: { atMs, release: () => fs.writeFileSync(hf, '') }, name: `control (${waitCount ? 'the old count' : 'the cured wait'}) ` }); };
    const [walkedRoads, [oldHeld, curedHeld]] = await Promise.all([walkAll(LIVE), Promise.all([heldWalk(40, null), heldWalk(0, 300)])]);
    const walked = [...walkedRoads, ...(await walkDev(LIVE))], formed = walked.filter((c) => !c.nf), breaches = walked.flatMap((c) => c.v);
    if (!formed.length) notFormed('(u) the walk of cut points', `none of its ${walked.length} cuts formed (each named above)`);
    else ok(walked.length === 60 && breaches.length === 0,
      `(u) the walk of cut points: ${walked.length} cuts (6 roads × their step edges × a Cancel and a lost link, + the device's own copy and move)${formed.length < walked.length ? ` — ${walked.length - formed.length} NOT FORMED (named above), ${formed.length} formed` : ''} — every wait at an edge ends on a fact under STALL_WAIT_MS (${STALL_WAIT_MS / 1000} s), and every formed cut holds the four laws${breaches.length ? ` — ${breaches.length} BREACH(ES): ${breaches.slice(0, 12).join(' · ')}${breaches.length > 12 ? ' …' : ''}` : ''}`);
    if (!curedHeld.nf) ok(oldHeld.seen === 'never' && oldHeld.v.some((x) => /never reached/.test(x)) && curedHeld.seen === 'reached' && curedHeld.v.length === 0,
      `(u) CONTROL — a folder's byte step held by a stand-in until the suite's own go-file: the old count reads «${oldHeld.seen === 'never' ? 'never reached' : oldHeld.seen}»; the cured wait reads the edge ${curedHeld.seen} and judges the four laws there (${curedHeld.v.length} breach(es))`, { old: oldHeld.v, cured: curedHeld.v });
    // (v) 主开发 r9578 (3): a MOVE INTO ITSELF on one ssh machine (across disks by the seam) is refused by name before anything is built — RED (the
    // door cut, in a copy): the staged move is built inside its own source and never says why
    const moveInto = async (R) => { const d = scene(), from = path.join(d, 'proj'); filesOf(from, 3); const m = farMachine(path.join(d, 'gate')); fs.writeFileSync(path.join(d, 'gate'), '');
      const op = running(path.join(from, 'inner')); op.farSeam = { xdev: true };
      const res = answer(); await R.__doMove({ body: { src: from, dest: path.join(from, 'inner'), host: 'm1' }, query: {}, headers: {}, socket: {}, app: { locals: { getRemoteFs: () => m, safeFs: pool(W_LIVE) } }, _transferOp: op }, res);
      return { res, kept: fs.readdirSync(from).sort().join(',') }; };
    const mvi = await moveInto(LIVE), mvir = await moveInto(routes(anchored(FILES, "      if (!(await deviceRoad(R))) { const no = sameHostDoor(remotePath(req.body.src), to, true); if (no) return res.status(no.status).json(no.body); }   // 主开发 r9578 (3): a move into itself refused by name before anything is built — r9689 MUST 2: on the ssh road only (a device's own paths, C:/…, never meet it)\n", '', 'the move\'s door'), 'mdoorcut'));
    ok(mvi.res.code === 400 && /into itself/.test(String(mvi.res.body && mvi.res.body.error)) && mvi.kept === 'f00.txt,f01.txt,f02.txt' && !/into itself/.test(String(mvir.res.body && mvir.res.body.error)),
      `(v) a move into itself: «${mvi.res.body && mvi.res.body.error}», nothing built — RED (the door cut, in a copy): «${mvir.res.body && mvir.res.body.error}»`);
    // (w) 主开发 r9578 (4): a source named with a TRAILING SLASH that is a LINK to a folder («lnk/») is moved as the link — the slash cut before anything is
    // built, the folder it names untouched — RED (the slash kept, in a copy): read as the folder, copied as a folder and its link's target walked by the move.
    // 主开发 r13936 / r13990: the route's DOOR (srcAtDoor, FORM H) strips the same slashes first, so this road has TWO guards now — the red cuts BOTH
    // (the door's cut alone, or this one's alone, forms nothing: the read of e7cd5a545-20261219095543-box)
    const slashMove = async (R) => { const d = scene(), tdir = path.join(d, 'tdir'); filesOf(tdir, 2); fs.symlinkSync('tdir', path.join(d, 'lnk'));
      const m = farMachine(path.join(d, 'gate')); fs.writeFileSync(path.join(d, 'gate'), ''); const op = running(path.join(d, 'moved')); op.farSeam = { xdev: true };
      const res = answer(); await R.__doMove({ body: { src: `${path.join(d, 'lnk')}/`, dest: path.join(d, 'moved'), host: 'm1' }, query: {}, headers: {}, socket: {}, app: { locals: { getRemoteFs: () => m, safeFs: pool(W_LIVE) } }, _transferOp: op }, res);
      return { res, target: fs.existsSync(tdir) ? fs.readdirSync(tdir).sort().join(',') : 'gone', movedLink: isLink(path.join(d, 'moved')) }; };
    const slm = await slashMove(LIVE), slmr = await slashMove(routes(anchored(anchored(FILES, "  from = String(from).replace(/(.)\\/+$/, '$1'); to = String(to).replace(/(.)\\/+$/, '$1');   // 主开发 r9578 (4): «link/» read as its folder would let a move empty the link's target\n", '', 'the trailing slash cut'), "const srcAtDoor = (req) => { const b = req && req.body; if (b && typeof b.src === 'string') b.src = slashesOffAtDoor(b.src); };", 'const srcAtDoor = () => { };', 'the door\'s strip (r13936)'), 'slashcut'));
    ok(slm.res.code === 200 && slm.movedLink && slm.target === 'f00.txt,f01.txt' && !slmr.movedLink,
      `(w) «lnk/» moved as the link, its folder untouched (${slm.target}) — RED (the slash kept, in a copy: both strips cut, the door's and this road's own): moved as a folder (its target now ${slmr.target})`, JSON.stringify({ res: slm.res.body, red: slmr.res.body }));
    // (x) 主开发 r9578 (5): the cleanup's recursive chmod is never given a LINK — a link's copy whose link to the hub is lost at its first dot: its trap removes
    // the link stage and asks no chmod of it (a chmod stand-in on PATH logs its arguments) — RED (the guard cut, in a copy): chmod -R is given the link
    const chmodLog = path.join(ROOT, 'chmod.log'), chShim = path.join(ROOT, 'chmod-shim'), realChmod = ['/bin/chmod', '/usr/bin/chmod'].find((x) => fs.existsSync(x)) || 'chmod';
    fs.mkdirSync(chShim, { recursive: true }); fs.writeFileSync(path.join(chShim, 'chmod'), `#!/bin/sh\necho "$*" >> ${Q(chmodLog)}\nexec ${realChmod} "$@"\n`, { mode: 0o755 });
    const linkLost = async (R, tag) => { const d = scene(); fs.writeFileSync(path.join(d, 'target.txt'), 't\n'); fs.symlinkSync('target.txt', path.join(d, 'lsrc')); try { fs.unlinkSync(chmodLog); } catch { }
      const r = await runFar(R.__scs({ from: path.join(d, 'lsrc'), to: path.join(d, 'lcopy'), rnd: `ee${tag}` }), { env: { ...process.env, PATH: `${chShim}:${process.env.PATH || '/usr/bin:/bin'}` }, onStart: (c) => c.stdout.destroy() });
      const log = fs.existsSync(chmodLog) ? fs.readFileSync(chmodLog, 'utf8') : '';
      return { r, chmodded: /-R/.test(log), stages: stageOf(d, 'lcopy') }; };
    const lkl = await linkLost(LIVE, '1'), lklr = await linkLost(routes(anchored(FILES, "'gone() { [ -z \"$own\" ] || { [ -L \"$S\" ] || chmod -R u+rwx -- \"$S\" 2>/dev/null || :;", "'gone() { [ -z \"$own\" ] || { chmod -R u+rwx -- \"$S\" 2>/dev/null || :;", 'the link guard'), 'chguardcut'), '2');   // stale-pins: kept — the RED restores the tip's cleanup
    ok(lkl.r.code !== 0 && !lkl.chmodded && lkl.stages.length === 0 && lklr.chmodded,
      `(x) a link stage removed by its trap with no chmod asked of it — RED (the guard cut, in a copy): chmod -R given the link`, JSON.stringify({ live: { code: lkl.r.code, chmodded: lkl.chmodded, stages: lkl.stages.map((q) => path.basename(q)), err: lkl.r.err.slice(-160) }, red: { code: lklr.r.code, chmodded: lklr.chmodded, err: lklr.r.err.slice(-160) } }));
    // (y) 主开发 r9578 (6): A DISK THAT KEEPS NO MODES (a chmod stand-in that refuses every chmod in the stage, as FAT does): a folder copy and a single
    // file still land, and say in one line that the disk keeps no permissions — RED (the tip's modes pass, in a copy): the folder copy fails for it alone
    const noModeShim = path.join(ROOT, 'nomode-shim'); fs.mkdirSync(noModeShim, { recursive: true });
    fs.writeFileSync(path.join(noModeShim, 'chmod'), `#!/bin/sh\ncase "$*" in *vs-partial*) echo "chmod: Operation not permitted" >&2; exit 1;; esac\nexec ${realChmod} "$@"\n`, { mode: 0o755 });
    const noModes = async (R, tag) => { const d = scene(), tree0 = path.join(d, 'tree'), file0 = path.join(d, 'one.txt'); filesOf(tree0, 2); fs.writeFileSync(file0, 'one\n'); const env = { ...process.env, PATH: `${noModeShim}:${process.env.PATH || '/usr/bin:/bin'}` };
      const rt = await runFar(R.__scs({ from: tree0, to: path.join(d, 'tree-copy'), rnd: `ef${tag}` }), { env });
      const rf = await runFar(R.__scs({ from: file0, to: path.join(d, 'one-copy.txt'), rnd: `ea${tag}` }), { env });
      return { rt, rf, tree: fs.existsSync(path.join(d, 'tree-copy', 'f01.txt')), file: fs.existsSync(path.join(d, 'one-copy.txt')) }; };
    const nm = await noModes(LIVE, '1'), nmr = await noModes(routes(anchored(FILES, "2>/dev/null || : > \"$S.m\"; ${bitsOff(move, '\"$S/${p#./}\"')}done`;", "|| exit 1; ${bitsOff(move, '\"$S/${p#./}\"')}done`;", 'the modes said, not failed'), 'nomodecut'), '2');
    ok(nm.rt.code === 0 && nm.tree && /VS-COPY-NOMODES/.test(nm.rt.out) && nm.rf.code === 0 && nm.file && /VS-COPY-NOMODES/.test(nm.rf.out) && nmr.rt.code !== 0 && !nmr.tree,
      `(y) a disk that keeps no modes: the folder and the file land and say so — RED (the tip's modes pass, in a copy): the folder copy fails (exit ${nmr.rt.code})`, JSON.stringify({ rt: [nm.rt.code, nm.rt.err.slice(-120)], rf: [nm.rf.code, nm.rf.err.slice(-120)] }));
    // (z) 主开发 r9689: TWO ORACLES beside the walk, built before the cure and red at 2a43458e5 where it was wrong.
    // (z1) WHAT THE PERSON IS TOLD — the ROUTE's own answer (its status, notes, words), never the script's output: a disk that keeps no modes for
    // a folder, a small file and a file in pieces (MUST ONE); a Cancel pressed before the name and the folder landing by itself (true words per kind,
    // (c)); a source file gone between its copy and its mode (not «no permissions», (d)); a marker inside a file's name (e); an end between the take
    // and its line (a); a second press before the name, then the move's source removal (one press, one timer, (b))
    let zSeq = 0;
    const routeRun = async (R, { verb = 'copy', kind = 'file', seam = null, env = null, prep = null, during = null } = {}) => {
      const d = scene(), from = path.join(d, kind === 'folder' ? 'srcdir' : 'src.bin'), to = path.join(d, 'dest'), stallDir = path.join(d, 'stall'); fs.mkdirSync(stallDir);
      if (kind === 'folder') { fs.mkdirSync(path.join(from, 'sub'), { recursive: true }); fs.writeFileSync(path.join(from, 'a.txt'), 'a\n'); fs.writeFileSync(path.join(from, 'sub', 'b.txt'), 'b\n'); } else big(from, kind === 'pieces' ? 4096 : 1500);
      if (verb === 'replace' || verb === 'mvrep') fs.writeFileSync(to, 'old\n');
      if (prep) prep({ d, from, to });
      const m = farMachine(path.join(d, 'gate')); fs.writeFileSync(path.join(d, 'gate'), '');
      let link = null; m._spawn = (id, cmd) => { link = farLink(cmd, env); return link.fake; };
      const op = running(to), id = `tf-z-${++zSeq}`; if (seam) op.farSeam = { dir: stallDir, endMs: 300, ...seam }; R.__transferOps.set(id, op);
      const pr = (verb === 'move' || verb === 'mvrep' ? R.__doMove : R.__doCopy)({ body: { src: from, dest: to, host: 'm1', ...(verb === 'replace' || verb === 'mvrep' ? { overwrite: true } : {}) }, query: {}, headers: {}, socket: {}, app: { locals: { getRemoteFs: () => m, safeFs: pool(W_LIVE) } }, _transferOp: op }, R.__opSink(op, id));
      // 主开发 r10824: a scene's wait at an edge ends on a FACT (its marker, or the copy's own end) under STALL_WAIT_MS and says what it saw: a
      // copy that ENDED before its edge is a breach by name, the bound passed NOT FORMED by name (an EdgeMiss, said by the leg that reads the
      // scene); a scene that waits for the end itself asks for it ({ endIsAnswer }). Every stall of the seam is let go once the scene is done
      let miss = null;
      const at = async (l, { endIsAnswer = false } = {}) => { const t0 = Date.now(), seen = await stallOrEnd(path.join(stallDir, `at-${l}`), pr);
        if (seen === 'reached' || (seen === 'ended' && endIsAnswer)) return seen;
        if (seen === 'bound' && link) link.cut();
        throw (miss = new EdgeMiss(l, seen, Date.now() - t0)); };
      const goAll = () => { for (const l of String((seam && seam.stall) || '').split(',')) if (l) fs.writeFileSync(path.join(stallDir, `go-${l}`), ''); };
      // 主开发 r11121: THE PRESS READ — its MARK standing on the far disk, or (once the name was being taken) the route's own «landed» — the fact
      // a scene waits for before it lets the script go (never 30 ms or 380 ms)
      const marked = async () => { if (!(await factWait(() => op.cancelRoad === 'landed' || fs.readdirSync(d).some((x) => x.startsWith('.vs-stop-'))))) throw (miss = new EdgeMiss('its press read (a mark on the far disk, or «landed»)', 'bound', STALL_WAIT_MS)); };
      // 主开发 r11202: A FILE COPIED WHOLE (one cp, no pieces) reads NO mark — its press stops it by the route's own END (its end timer, the
      // seam's endMs): the fact there is the far shell the route ENDED, or the route's own «landed», never the mark standing
      const ended = async () => { if (!(await factWait(() => op.cancelRoad === 'landed' || (!!link && link.ended())))) throw (miss = new EdgeMiss('its press read (the far shell ended by the route, or «landed»)', 'bound', STALL_WAIT_MS)); };
      if (during) { try { await during({ d, from, to, press: () => ask(R, 'delete', id), cut: () => link && link.cut(), at, marked, ended, go: (l) => fs.writeFileSync(path.join(stallDir, `go-${l}`), '') }); } catch (e) { if (e !== miss) { goAll(); throw e; } } }
      goAll(); await pr; if (link) await link.done; await sleep(60);
      if (miss) throw miss;
      return { st: ask(R, 'get', id).body, d, from, to };
    };
    const notesOf = (st) => (Array.isArray(st.notes) ? st.notes.map((n) => n.code) : []);
    const nmEnv = { ...process.env, PATH: `${noModeShim}:${process.env.PATH || '/usr/bin:/bin'}` };
    const goShim = path.join(ROOT, 'gone-shim'), realStat = ['/usr/bin/stat', '/bin/stat'].find((x) => fs.existsSync(x)) || 'stat'; fs.mkdirSync(goShim, { recursive: true });
    fs.writeFileSync(path.join(goShim, 'stat'), `#!/bin/sh\ncase "$*" in *gone-*) echo "stat: cannot stat: No such file or directory" >&2; exit 1;; esac\nexec ${realStat} "$@"\n`, { mode: 0o755 });
    const goEnv = { ...process.env, PATH: `${goShim}:${process.env.PATH || '/usr/bin:/bin'}` };
    const toldAll = async (R) => {
      const out = {};
      out.nmFolder = notesOf((await routeRun(R, { kind: 'folder', env: nmEnv })).st);
      out.nmFile = notesOf((await routeRun(R, { kind: 'file', env: nmEnv })).st);
      out.nmPieces = notesOf((await routeRun(R, { kind: 'pieces', env: nmEnv, seam: { at: 1024, size: 512 } })).st);
      const early = await routeRun(R, { kind: 'folder', seam: { stall: 'modes', endMs: 60000 }, during: async (h) => { await h.at('modes'); h.press(); await h.marked(); h.go('modes'); } });
      out.earlyWords = speak('en', () => P.en.cancelEndWords(P.en.cancelEndOf({ ok: true, pressed: true, uncarried: !!early.st.cancelUncarried, road: early.st.cancelRoad }), 'srcdir'));
      out.earlyStatus = early.st.status;
      // (d) a source gone between its copy and the read of its mode: a single file removed at its bytes' edge; a folder's file whose stat fails in
      // the modes pass (a stat stand-in on PATH answers «No such file» for one name, as for a file removed after find listed it)
      const goneFile = await routeRun(R, { kind: 'file', seam: { stall: 'bytes' }, during: async (h) => { await h.at('bytes'); fs.rmSync(h.from); h.go('bytes'); } });
      const goneDir = await routeRun(R, { kind: 'folder', env: goEnv, prep: ({ from }) => fs.writeFileSync(path.join(from, 'gone-c.txt'), 'c\n') });
      out.goneNotes = [...notesOf(goneFile.st), ...notesOf(goneDir.st)]; out.goneStatus = [goneFile.st.status, goneDir.st.status];
      const inj = await routeRun(R, { kind: 'file', prep: ({ d }) => fs.writeFileSync(path.join(d, 'dest.vs-partial-x\nVS-NAME-TAKEN'), ''), seam: { stall: 'staged' }, during: async (h) => { await h.at('staged'); h.press(); await h.ended(); h.go('staged'); } });
      out.inj = { status: inj.st.status, named: fs.existsSync(inj.to), road: inj.st.cancelRoad || null };
      const tk = await routeRun(R, { kind: 'file', seam: { stall: 'taken' }, during: async (h) => { await h.at('taken'); h.press(); await h.marked(); h.go('taken'); } });
      out.taken = { status: tk.st.status, code: tk.st.code || null, words: String(tk.st.error || ''), named: fs.existsSync(tk.to) };
      return out;
    };
    // (z1 b) 主开发 r10824: A SECOND PRESS BEFORE THE NAME, then the name. THE SEAM's END TIMER IS THE SUITE's ONLY (TWO_END_MS here); a person's
    // timer is the product's own CANCEL_END_MS (read off src/routes/files.js below: 15 s). At load 48 the seam's 300 ms beat the far shell to its
    // name — the true «cancelled», read as UNTRUE. Now the timer is long enough to be pending AT the name, and the far shell is HELD at its «taken»
    // stall (after the name) past the timer's due time before its go: a timer not cleared at the name ends the link THERE (its CONTROL: the
    // clearing at the name taken out, in a copy); one cleared ends nothing. A timer that still ends the copy before the name is NOT FORMED by
    // name (the true «cancelled»: nothing named, the source whole), never «UNTRUE»
    const TWO_END_MS = 2000, TWO_MARGIN_MS = 300, CANCEL_END_S = Number((/\nconst CANCEL_END_MS = (\d+);/.exec(FILES) || [])[1]) / 1000;
    const NOCLEAR = routes(anchored(FILES, 'naming = true; if (endT) { clearTimeout(endT); endT = null; }', 'naming = true;', 'the clearing at the name'), 'noclear');
    const twoScene = async (R) => { let pressedAt = 0, taken = null;
      const r = await routeRun(R, { verb: 'move', kind: 'file', seam: { stall: 'modes,taken', xdev: true, endMs: TWO_END_MS }, during: async (h) => {
        await h.at('modes'); h.press(); h.press(); pressedAt = Date.now(); h.go('modes');
        taken = await h.at('taken', { endIsAnswer: true }); if (taken !== 'reached') return;   // the copy ended before its name: read below
        await sleep(Math.max(0, pressedAt + TWO_END_MS + TWO_MARGIN_MS - Date.now())); h.go('taken'); } });
      const srcGone = !fs.existsSync(r.from), named = fs.existsSync(r.to);
      return { status: r.st.status, code: r.st.code || null, srcGone, named, taken, formed: !(taken !== 'reached' && r.st.status === 'cancelled' && !named && !srcGone) };
    };
    const twoP = Promise.all([twoScene(LIVE), twoScene(NOCLEAR)]); twoP.catch(() => { });   // beside (z1)'s scenes: each holds its far shell ~2.3 s
    const told = await edgeLeg('(z1) what the person is told', () => toldAll(LIVE)), tb = [];
    if (told) {
    if (!told.nmFolder.includes('modes_not_kept')) tb.push('MUST ONE: a folder on a disk that keeps no modes — no note, a plain «done»');
    if (!told.nmFile.includes('modes_not_kept')) tb.push('a small file on a disk that keeps no modes — no note');
    if (!told.nmPieces.includes('modes_not_kept')) tb.push('MUST ONE: a file in pieces on a disk that keeps no modes — no note, a plain «done»');
    if (told.earlyStatus !== 'done' || /one piece/.test(told.earlyWords)) tb.push(`(c) a folder that landed after an early press is said «${told.earlyWords}»`);
    if (told.goneNotes.includes('modes_not_kept')) tb.push(`(d) a source file gone mid-copy is said as «the disk keeps no permissions» (${told.goneStatus.join(', ')})`);
    if (!(told.inj.status === 'cancelled' && !told.inj.named)) tb.push(`(e) a marker inside a file's name: an early press ignored, the copy ${told.inj.named ? 'landed' : 'did not land'} (${told.inj.status}, road ${told.inj.road})`);
    if (told.taken.named && (told.taken.status === 'cancelled' || /nothing stands at its name/.test(told.taken.words))) tb.push(`(a) an end between the take and its line said «${told.taken.words}» while the name stands`);
    ok(tb.length === 0, `(z1) what the person is told, read from the route's own answer — ${tb.length ? `${tb.length} UNTRUE: ${tb.join(' · ')}` : 'true at every ending read'}`, JSON.stringify(told).slice(0, 900));
    }
    const twos = await edgeLeg('(z1 b) a second press before the name', () => twoP);
    if (twos) { const [two, twoRed] = twos, said = (x) => `${x.status} ${x.code}, the name ${x.named ? 'stands' : 'absent'}, the source ${x.srcGone ? 'gone' : 'still there'}`, landed = (x) => x.status === 'done' && x.srcGone && x.named;
      const timers = `the seam's end timer is the suite's only (${TWO_END_MS / 1000} s here); a person's timer is the product's own CANCEL_END_MS, ${CANCEL_END_S} s`;
      if (!two.formed) notFormed('(z1 b)', `the scene's timer (${TWO_END_MS / 1000} s) ended the copy before its name — the true «cancelled»: nothing named, the source whole`);
      else ok(landed(two) && CANCEL_END_S > 0, `(z1 b) a second press before the name, the far shell held after the name past the timer's due time: ${landed(two) ? 'the move LANDED (the timer cleared at the name ends nothing)' : `UNTRUE — its first timer ended the link after the name (${said(two)})`} — ${timers}`, two);
      if (!twoRed.formed) notFormed('(z1 b) control', `the scene's timer (${TWO_END_MS / 1000} s) ended the copy before its name in the copy too`);
      else ok(twoRed.named && !landed(twoRed), `(z1 b) CONTROL — the route's clearing at the name taken out (in a copy): the held «taken» stall reads the link ended AFTER the name (${said(twoRed)})`, twoRed); }
    // (z2) THE ROADS TABLE, the release its oracle (r9689; made whole, r9783 (4)): every road (this machine; one ssh machine, and across its disks for a
    // move; a paired machine with POSIX paths; a paired machine with drive-letter paths) by every verb (copy, move, Replace, a move with Replace; a
    // file, a folder holding a link and a dangling link), with plain names and with names holding a space, a quote, a dollar sign and a leading dash
    // — ONE plain run with no Cancel, on this tip and on a copy holding the release's roads: its far copy cp -rn, its move mv -n / mv -f, its
    // Replace of a file cp -p and mv -f, no door; and THIS MACHINE's worker as the release had it (the stack's worker lines reverted, below) — the
    // answer's kind and what stands (names, kinds, modes, owners, bytes, link targets) equal for every road this unit did not mean to change; each
    // meant change one named row. TWO MACHINES is not formed here: its relay spawns ssh to two far machines through the hub's own host table; this
    // unit changes no line of crossHostTransfer (its diff names none), so that row stands by the code
    const RELEASE_ROADS = routes(anchored(anchored(anchored(anchored(FILES, "      const sc = await sameHostStagedCopy(R, { from, to, op, rnd });\n      return res.status(sc.status).json(sc.body);\n", '      return res.json(await R.fs.copy(R.host, from, to));\n', 'the release\'s ssh copy to a new name'), "    return sameHostStagedCopy(R, { from, to, op, rnd: stageRnd, replace: move ? `${path.posix.basename(to)} is a folder, not a file — nothing was replaced` : `a folder stands at ${to}: a file is not copied over it`, move });\n", "    const part = `${to}${PARTIAL_SUFFIX}-${require('crypto').randomBytes(6).toString('hex')}`, folderThere = `if [ -d ${require('../remote-fs').shqp(to)} ] && [ ! -L ${require('../remote-fs').shqp(to)} ]; then echo ${require('../remote-fs').shq(move ? `${path.posix.basename(to)} is a folder, not a file — nothing was replaced` : `a folder stands at ${to}: a file is not copied over it`)} >&2; exit 3; fi`;   // fresh read 3 (S3): a move's refusal in this machine's words\n    const linkDir = `{ [ ! -L ${require('../remote-fs').shqp(to)} ] || [ ! -d ${require('../remote-fs').shqp(to)} ] || rm -f -- ${require('../remote-fs').shqp(to)}; }`;   // fresh read 3 (S3): only a link naming a FOLDER removed first (mv would move INTO it); a link to a file is replaced by the rename itself\n    const cmd = move ? `${folderThere}\\n${linkDir} && mv -f -- ${require('../remote-fs').shqp(from)} ${require('../remote-fs').shqp(to)}`\n      : `${SYNC_FILE}\\n${folderThere}\\n{ cp -p -- ${require('../remote-fs').shqp(from)} ${require('../remote-fs').shqp(part)} && sync_file ${require('../remote-fs').shqp(part)} && ${linkDir} && mv -f -- ${require('../remote-fs').shqp(part)} ${require('../remote-fs').shqp(to)}; } || { rm -f -- ${require('../remote-fs').shqp(part)}; exit 1; }`;\n    try { await R.fs._run(R.host, `sh -c ${require('../remote-fs').shq(cmd)}`, { timeoutMs: 120000 }); return { status: 200, body: { success: true, dest: to } }; }\n    catch (e) { return { status: 400, body: { ...fsErrorBody(e), error: lastWords(e && e.message) || String(e) } }; }   // verify-r2: the code rides along\n", 'the release\'s Replace of one file there'), "      if (!(await deviceRoad(R))) { const no = sameHostDoor(remotePath(req.body.src), to, true); if (no) return res.status(no.status).json(no.body); }   // 主开发 r9578 (3): a move into itself refused by name before anything is built — r9689 MUST 2: on the ssh road only (a device's own paths, C:/…, never meet it)\n", '', 'the door this unit added'), "      if (!(await deviceRoad(R))) { const stageRnd = require('crypto').randomBytes(6).toString('hex'); const sm = await sameHostStagedCopy(R, { from: remotePath(req.body.src), to, op, rnd: stageRnd, move: true }); return res.status(sm.status).json(sm.body); }\n", '', 'the release\'s ssh move (mv -n)'), 'release-roads');   // stale-pins: kept — the release's far roads, the table's oracle
    const W_REL_FILE = MC.write(SFW_REL, anchored(anchored(anchored(anchored(anchored(anchored(anchored(anchored(anchored(anchored(SFW, "        if (o.cancel && !o.paced) testPace(s);   // a merge paced this file already (its own walk); the walk with no Cancel was never paced\n        if (l.isSymbolicLink()) { copyLink(s, d); continue; }   // r12885: a link copied by the walk itself, never by Node's one-item copy\n        if (!l.isFile()) { if (o.leaveOut && s !== src) { o.leaveOut.n++; continue; } throw kindNotCopied(s, l); }   // r12885: a pipe, a socket, a device — refused by a code of ours, by its source path; 主开发 r13111 (A): on a COPY one INSIDE the folder is left out and counted (said at the copy's end), its own source or a move's refused\n        { const got = copyOneCarried(s, d, o, l); if (got && got.bits) bitsAt.set(d, got); }   // row B-420a: a large file in pieces, the mark read between them; r13007 (B): the map entry from the OPEN DESCRIPTOR's own stat\n", "        testPace(s);\n        fs.cpSync(s, d);\n", "the copy of one file"), "const plainStop = (landed, total, dest, rel, e) => { const why = whyOf(e); return Object.assign(new Error(`landed ${landed} of ${total} in ${dest}: ${rel}: ${why}`), { code: (e && e.code) || 'EIO', landed, total, params: { landed, total, dest, file: rel, why, ...(e && e.inFile ? { bytes: e.bytes, size: e.fileSize } : {}) }, ...(e && e.cancelled ? { cancelled: true } : {}) }); };   // row B-420a: a Cancel inside a large file says how much of it had landed\n", "const plainStop = (landed, total, dest, rel, e) => { const why = whyOf(e); return Object.assign(new Error(`landed ${landed} of ${total} in ${dest}: ${rel}: ${why}`), { code: (e && e.code) || 'EIO', landed, total, params: { landed, total, dest, file: rel, why }, ...(e && e.cancelled ? { cancelled: true } : {}) }); };\n", "the stop's parts"), "      else if (o.cancel) stageCopy(s, d, tag, false, { cancel: o.cancel, piece: o.piece, paced: true });   // row B-420a: its own stage carries the Cancel, in pieces when large\n", "", "the merge's carried stage"), "  copy({ src, dest, overwrite, tag, cancel = null, shown = null, piece = null }) {\n    // 主开发 r13111 (A): A COPY NEVER REFUSES FOR WHAT IT CAN LEAVE OUT AND SAY — a pipe, a socket or a device INSIDE the copied folder is left\n    // out and counted (`leaveOut`), the copy completes, its answer carries the count (the route says it to the person) and the journal one\n    // line by its code and the count, no name; the copy's own source such a kind is refused (B), and a MOVE refuses as built (C)\n    const lo = { n: 0 }, done = () => { if (lo.n) console.warn(`[safe-fs] ESPECIAL: a copy left out ${lo.n} item(s) of a kind it does not copy`); return { result: { success: true, ...(lo.n ? { leftOut: lo.n } : {}) } }; };\n    if (overwrite && piece) { mergeOver(src, dest, tag, { cancel, shown, piece, leaveOut: lo }); return done(); }   // row B-420a: a suite's piece seam\n", "  copy({ src, dest, overwrite, tag, cancel = null, shown = null }) {\n    // 主开发 r13111 (A): A COPY NEVER REFUSES FOR WHAT IT CAN LEAVE OUT AND SAY — a pipe, a socket or a device INSIDE the copied folder is left\n    // out and counted (`leaveOut`), the copy completes, its answer carries the count (the route says it to the person) and the journal one\n    // line by its code and the count, no name; the copy's own source such a kind is refused (B), and a MOVE refuses as built (C)\n    const lo = { n: 0 }, done = () => { if (lo.n) console.warn(`[safe-fs] ESPECIAL: a copy left out ${lo.n} item(s) of a kind it does not copy`); return { result: { success: true, ...(lo.n ? { leftOut: lo.n } : {}) } }; };\n", "the copy's piece seam"), "    if (piece) { before(() => stageCopy(src, dest, tag, true, { cancel, piece, leaveOut: lo }), src, shown || path.dirname(dest)); return done(); }   // row B-420a: a suite's piece seam\n", "", "the new name's piece seam"), "  move({ src, dest, overwrite, tag, cancel = null, shown = null, piece = null }) {\n", "  move({ src, dest, overwrite, tag, cancel = null, shown = null }) {\n", "the move's piece seam"), "      if (cancel) { specialSaid(() => stageCopy(src, dest, tag, !overwrite, { cancel, piece }), src, shown || path.dirname(dest)); fs.rmSync(src, { recursive: true, force: true }); return { result: { success: true } }; }   // row B-420a: the Cancel carried — its stage removed, the source never touched\n", "", "the move's carried Cancel"), "  if (op === 'copy' || op === 'move') { PIECED = false; RENAMED = false; const r = fn(payload || {}); const said = { ...(PIECED && PIECED === payload.src ? { pieces: true } : {}), ...(RENAMED && RENAMED === payload.src ? { renamed: true } : {}) }; return r && r.result && Object.keys(said).length ? { ...r, result: { ...r.result, ...said } } : r; }   // row B-420a (b); r9578: the item itself, never a folder by an inner file\n", "", "the answer's pieces and rename"), "    try { fs.renameSync(src, dest); RENAMED = src; }\n", "    try { fs.renameSync(src, dest); }\n", "the rename said"), "      { const b = bitsAt.get(p), allowed = b && lst.uid === b.uid && lst.gid === b.gid ? b.bits : 0; if ((lst.mode & BITS) !== allowed) fs.chmodSync(p, (lst.mode & 0o7777 & ~BITS) | allowed); }   // r12427 / r12871 (1) / r12955 (1): EXACTLY the bits the one read allows — given where owned as its entry's owner pair, else NONE (taken away too: a file Node's copy gave a bit the read never saw); a refusal fails the copy\n", '', 'r12178 F2 / r12427: the release had no such rule'), 'w-release'), W_REL = require(W_REL_FILE);   // stale-pins: kept — the release's worker, the table's oracle for this machine
    // 主开发 r12932 (1): THIS MACHINE's COPY OF A FOLDER TO A NEW NAME — on Node 24 the release side (the tip with the named lines turned back:
    // its walk hands every item to Node's one-item copy) meets the very fault this unit cures, a refused dangling link (the tree's «dl», ENOENT):
    // it lands NOTHING (400 merge_stopped) where the tip lands; the four rows (plain, odd, bits, a group-shared destination) MEANT so, and their
    // two bits judged where the release lands (z2 c), never against a copy that did not land
    const MEANT = { 'here/copy-folder': 'r12885 / r12932: on Node 24 the release side hands the tree\'s dangling link to Node\'s one-item copy, which refuses it (ENOENT) — it lands nothing where this unit\'s walk lands the link; the folder\'s two bits judged where the release lands, (z2 c)', 'ssh/copy-file': 'r9453 (a): a copy keeps its source\'s EXACT mode (the release\'s cp -rn gave it less that machine\'s mask)', 'ssh/copy-folder': 'r9453 (a) and MUST 2: every folder and file its source\'s exact mode (the release\'s cp -rn: less the mask)' };
    const snap = (root) => { const out = []; const walk = (x, rel) => { for (const n of fs.readdirSync(x).sort()) { if (/^\.vs-|\.vs-partial|^(gate|stall)$/.test(n)) continue; const q = path.join(x, n), st = fs.lstatSync(q), r = rel ? `${rel}/${n}` : n; if (st.isSymbolicLink()) out.push(`${r} l ${fs.readlinkSync(q).split(root).join('<scene>')}`);   /* a target written absolute names its own scene: compared without it */ else if (st.isDirectory()) { out.push(`${r} d ${(st.mode & 0o7777).toString(8)} ${st.uid}`); walk(q, r); } else out.push(`${r} f ${(st.mode & 0o7777).toString(8)} ${st.uid} ${crypto.createHash('sha1').update(fs.readFileSync(q)).digest('hex').slice(0, 10)}`); } }; walk(root, ''); return out.join('\n'); };
    const ODD = { file: "-a b'c$d.bin", folder: "-a b'c$d dir", dest: "-n m'o$p" };
    const roadRun = async (R, Wk, road, verb, odd) => {   // odd: false (plain names), true (odd names), 'bits' (主开发 r12178 F2: plain names, sources carrying the set-user and set-group bits)
      const d = scene(), kind = verb.endsWith('folder') ? 'folder' : 'file', v = verb.split('-')[0], ow = v === 'replace' || v === 'mvrep', mv = v === 'move' || v === 'mvrep', drive = road === 'dev-drive', X = (q) => (drive ? q.replace(d, 'C:/w') : q), L = (q) => String(q).replace(/^C:\/w/, d);
      const bits = odd === 'bits', sg = odd === 'sgdest'; odd = odd === true;   // sgdest (主开发 r12205 (B)): the destination stands in a group-shared folder (set-group, its group this login's own)
      if (sg) { fs.mkdirSync(path.join(d, 'shared')); fs.chmodSync(path.join(d, 'shared'), 0o2775); }
      const from = path.join(d, odd ? ODD[kind] : (kind === 'folder' ? 'srcdir' : 'src.bin')), to = sg ? path.join(d, 'shared', 'dest') : path.join(d, odd ? ODD.dest : 'dest');
      if (kind === 'folder') { fs.mkdirSync(path.join(from, 'sub'), { recursive: true }); fs.writeFileSync(path.join(from, 'a.txt'), 'a\n'); fs.writeFileSync(path.join(from, 'sub', 'b.txt'), 'b\n'); for (const q of [path.join(from, 'a.txt'), path.join(from, 'sub', 'b.txt')]) fs.chmodSync(q, 0o664); fs.chmodSync(path.join(from, 'sub'), 0o775); fs.chmodSync(from, 0o775); fs.symlinkSync('../a.txt', path.join(from, 'sub', 'la')); fs.symlinkSync('nowhere', path.join(from, 'dl')); }
      else { fs.writeFileSync(from, 'the source\n'); fs.chmodSync(from, 0o664); }
      if (bits && kind === 'folder') { fs.writeFileSync(path.join(from, 'su.bin'), 'su\n'); fs.writeFileSync(path.join(from, 'sg.bin'), 'sg\n'); fs.chmodSync(path.join(from, 'su.bin'), 0o4755); fs.chmodSync(path.join(from, 'sg.bin'), 0o2755); fs.mkdirSync(path.join(from, 'su-dir')); fs.chmodSync(path.join(from, 'su-dir'), 0o4775); fs.chmodSync(from, 0o2775); }   // su-dir (主开发 r12219): a folder carrying the set-user bit
      else if (bits) fs.chmodSync(from, 0o4755);
      if (ow) { if (kind === 'folder') { fs.mkdirSync(to); fs.writeFileSync(path.join(to, 'a.txt'), 'old a\n'); fs.writeFileSync(path.join(to, 'keep.txt'), 'kept\n'); } else { fs.writeFileSync(to, 'old\n'); fs.chmodSync(to, 0o600); } }
      let rfs = null;
      if (road === 'ssh' || road === 'ssh-xdev') { rfs = farMachine(path.join(d, 'gate')); fs.writeFileSync(path.join(d, 'gate'), ''); }
      else if (road.startsWith('dev')) rfs = { as() { return this; }, _win: async () => ({}), _run: async () => '0', standsAt: async (h, q) => fs.existsSync(L(q)),
        copy: async (h, a, b) => { fs.cpSync(L(a), L(b), { recursive: true, errorOnExist: false, force: false }); return { success: true }; }, move: async (h, a, b) => { fs.renameSync(L(a), L(b)); return { success: true }; } };
      const op = running(to); if (road === 'ssh-xdev') op.farSeam = { xdev: true };
      const res = answer(), body = { src: X(from), dest: X(to), ...(rfs ? { host: 'm1' } : {}), ...(ow ? { overwrite: true } : {}) };
      await (mv ? R.__doMove : R.__doCopy)({ body, query: {}, headers: {}, socket: {}, app: { locals: { getRemoteFs: () => rfs, safeFs: pool(Wk) } }, _transferOp: op }, res);
      await sleep(40);
      return { answer: `${res.code} ${res.body && res.body.success ? 'ok' : (res.body && (res.body.code || 'error')) || '-'}`, disk: snap(d) };
    };
    const ROADS = ['here', 'ssh', 'ssh-xdev', 'dev-posix', 'dev-drive'], VERBS = ['copy-file', 'copy-folder', 'move-file', 'move-folder', 'replace-file', 'replace-folder', 'mvrep-file', 'mvrep-folder'];
    const table = (await Promise.all(ROADS.map(async (road) => { const rows = []; for (const odd of [false, true, 'bits', 'sgdest']) for (const verb of VERBS) { if (road === 'ssh-xdev' && !/^(move|mvrep)-/.test(verb)) continue; const tip = await roadRun(LIVE, W_LIVE, road, verb, odd), rel = await roadRun(RELEASE_ROADS, W_REL, road, verb, odd); rows.push({ row: `${road}/${verb}${odd === true ? '/odd' : odd ? `/${odd}` : ''}`, key: `${road}/${verb}`, same: tip.answer === rel.answer && tip.disk === rel.disk, tip, rel }); } return rows; }))).flat();
    for (const r of table) console.log(`    ${r.same ? 'same as the release' : MEANT[r.key] ? `MEANT — ${MEANT[r.key]}` : 'DIFFERS'}: ${r.row} (${r.tip.answer}${r.same ? '' : ` / the release ${r.rel.answer}`})`);
    const unmeant = table.filter((r) => !r.same && !MEANT[r.key]);
    // 主开发 r12178 F2: THE TWO BITS read apart from the rest of the mode, on EVERY row (a MEANT row's exact mode never hides them): no landed item
    // carries a set-user or set-group bit the release's same road did not give it. Formed: the sources carry them (a row of this machine keeps them)
    const bitsMap = (disk) => new Map(disk.split('\n').map((l) => /^(.+) ([fd]) ([0-7]+) \d+(?: [0-9a-f]{10})?$/.exec(l)).filter(Boolean).map((m) => [m[1], parseInt(m[3], 8) & 0o6000]));
    const widerBits = (r) => { const t = bitsMap(r.tip.disk), rel = bitsMap(r.rel.disk); return [...t].filter(([q, b]) => b & ~(rel.get(q) || 0)).map(([q, b]) => `${q} ${b.toString(8)}`); };
    const landedBoth = (r) => /^200 /.test(r.tip.answer) && /^200 /.test(r.rel.answer), notJudged = table.filter((r) => /^200 /.test(r.tip.answer) && !/^200 /.test(r.rel.answer)).map((r) => r.row);   // r12932 (2): bits compared only where the release side landed
    const wideRows = table.filter(landedBoth).map((r) => ({ row: r.row, w: widerBits(r) })).filter((x) => x.w.length);
    const bitsFormed = table.some((r) => r.row.startsWith('here/') && r.row.endsWith('/bits') && [...bitsMap(r.tip.disk).values()].some((b) => b));
    // 主开发 r12205 (B): A FOLDER's SET-GROUP BIT IS NO PRIVILEGE — on every row each landed folder's bit EQUALS the release's (none taken that the
    // release left, none given); formed where the release's copy into the group-shared destination left one
    const dirsMap = (disk) => new Map(disk.split('\n').map((l) => /^(.+) d ([0-7]+) \d+$/.exec(l)).filter(Boolean).map((m) => [m[1], parseInt(m[2], 8) & 0o6000]));   // r12219: the set-user bit of a folder too
    const dirBitsOff = (r) => { const t = dirsMap(r.tip.disk), rel = dirsMap(r.rel.disk); return [...new Set([...t.keys(), ...rel.keys()])].filter((q) => (t.get(q) || 0) !== (rel.get(q) || 0)).map((q) => `${q} ${(t.get(q) || 0).toString(8)} / the release ${(rel.get(q) || 0).toString(8)}`); };
    const dirRows = table.filter(landedBoth).map((r) => ({ row: r.row, w: dirBitsOff(r) })).filter((x) => x.w.length);
    const sgLeft = table.filter((r) => r.row.endsWith('/sgdest') && [...dirsMap(r.rel.disk)].some(([q, b]) => q !== 'shared' && (b & 0o2000))).map((r) => r.row);
    ok(dirRows.length === 0, `(z2) a folder's set-group and set-user bits on every row equal the release's (主开发 r12205 (B): the set-group bit no privilege on a folder — none taken that the release left; r12219: a source folder's set-user bit never given where the release gave none): ${dirRows.length ? `DIFFERS on ${dirRows.map((x) => `${x.row}: ${x.w.join(', ')}`).join(' · ')}` : `equal on all ${table.length}`}; the release's copy into a group-shared folder left the bit on ${sgLeft.length ? sgLeft.join(', ') : 'NO row (not formed: nothing to keep)'}`, JSON.stringify(dirRows).slice(0, 900));
    ok(table.length === 144 && unmeant.length === 0 && wideRows.length === 0 && bitsFormed,
      `(z2) the roads table: ${table.length} rows (5 roads × 8 verbs, the across-disks road its 4 moves; plain names, odd names, sources carrying the set-user and set-group bits, and a destination in a group-shared folder; its RELEASE SIDE is the tip with the named lines turned back — the release's ssh roads and this machine's worker as those lines had them — not a run of the release's own code (主开发 r12427 S3); two machines named, not formed; BusyBox's and a Mac's own tools NOT MEASURED for the two bits) — ${unmeant.length ? `${unmeant.length} DIFFER from the release unmeant: ${unmeant.map((r) => `${r.row} (${r.tip.answer} / the release ${r.rel.answer})`).join(' · ')}` : 'every unmeant road equals the release'}; the set-user and set-group bits ${wideRows.length ? `WIDER than the release's on ${wideRows.map((x) => `${x.row}: ${x.w.join(', ')}`).join(' · ')}` : `never wider than the release's on any row (${bitsFormed ? 'formed: this machine keeps them where owned as the source' : 'NOT FORMED: no row kept a bit'})`}`, JSON.stringify(unmeant.map((r) => ({ row: r.row, tip: r.tip.disk.slice(0, 300), rel: r.rel.disk.slice(0, 300) }))).slice(0, 900));
    console.log(`    the rows where the release side landed nothing, their bits judged in (z2 c): ${notJudged.join(', ') || 'none'}`);
    // (z2 c) 主开发 r12932 (2): A FOLDER's TWO BITS WHERE THE RELEASE's ROAD LANDS — a tree WITHOUT links (srcdir 2775 holding su-dir 4775 and
    // files 4755, 2755, 2644, 664), copied to a new name on this machine by the release's WALK (a paste with its row: Node's one-item copy
    // of each file) and by its PLAIN road (Node's synchronous recursive copy), each in a CHILD of its own, and by this tip on both roads:
    // each folder's set-group and set-user bits EQUAL what the release's road gave where it landed (r12205 (B), r12219); the files' bits
    // printed beside them (the train's one rule, 主开发 r12904 fact 2)
    { const CPZ = require('node:child_process'), NODE_Z = process.version;
      const plainTree = (from) => { fs.mkdirSync(path.join(from, 'su-dir'), { recursive: true }); for (const [n, m] of [['su.bin', 0o4755], ['sg.bin', 0o2755], ['g.bin', 0o2644], ['a.txt', 0o664]]) { fs.writeFileSync(path.join(from, n), n); fs.chmodSync(path.join(from, n), m); } fs.writeFileSync(path.join(from, 'su-dir', 'x.txt'), 'x'); fs.chmodSync(path.join(from, 'su-dir'), 0o4775); fs.chmodSync(from, 0o2775); };
      const bitsOf = (dest) => { const out = {}; const walk = (q, rel) => { const st = fs.lstatSync(q); out[rel || '.'] = `${st.isDirectory() ? 'd' : 'f'} ${(st.mode & 0o7777).toString(8)}`; if (st.isDirectory()) for (const n of fs.readdirSync(q).sort()) walk(path.join(q, n), rel ? `${rel}/${n}` : n); }; try { walk(dest, ''); } catch { return null; } return out; };
      const childCopy = (row) => { const d = scene(), from = path.join(d, 'srcdir'), to = path.join(d, 'dest'); plainTree(from); const js = path.join(d, 'copy.cjs');
        fs.writeFileSync(js, `const W = require(process.argv[2]); try { W.runOp('copy', { src: process.argv[3], dest: process.argv[4], overwrite: false, tag: 'tz2c'${row ? ", cancel: process.argv[5]" : ''} }); console.log('landed'); } catch (e) { console.log('refused ' + (e && e.code)); }\n`);
        const r = CPZ.spawnSync('sh', ['-c', 'ulimit -c 0; exec "$0" "$@"', process.execPath, js, W_REL_FILE, from, to, path.join(d, 'mark')], { cwd: d, encoding: 'utf8', timeout: 30000, stdio: ['ignore', 'pipe', 'pipe'] });
        return { said: r.signal ? `ENDED by ${r.signal}` : String(r.stdout || '').trim() || `exit ${r.status}`, bits: bitsOf(to) }; };
      const tipCopy = (row) => { const d = scene(), from = path.join(d, 'srcdir'), to = path.join(d, 'dest'); plainTree(from); let said = 'landed'; try { W_LIVE.runOp('copy', { src: from, dest: to, overwrite: false, tag: 'tz2t', ...(row ? { cancel: path.join(d, 'mark') } : {}) }); } catch (e) { said = `refused ${e && e.code}`; } return { said, bits: bitsOf(to) }; };
      const rows = [['the walk (a paste with its row)', true], ['the plain road', false]].map(([road, row]) => ({ road, rel: childCopy(row), tip: tipCopy(row) }));
      const dirs = (b) => (b ? Object.entries(b).filter(([, v]) => v.startsWith('d ')).map(([k, v]) => `${k} ${(parseInt(v.slice(2), 8) & 0o6000).toString(8)}`).join(', ') : 'nothing');
      const files = (b) => (b ? Object.entries(b).filter(([, v]) => v.startsWith('f ')).map(([k, v]) => `${k} ${v.slice(2)}`).join(', ') : 'nothing');
      const landedZ = rows.every((x) => x.rel.said === 'landed' && x.tip.said === 'landed');
      if (!landedZ) notFormed('(z2 c) a folder\'s two bits where the release\'s road lands', `a side did not land: ${rows.map((x) => `${x.road}: the release ${x.rel.said}, this tip ${x.tip.said}`).join(' · ')}`);
      else ok(rows.every((x) => dirs(x.tip.bits) === dirs(x.rel.bits)), `(z2 c) 主开发 r12932 (2), on Node ${NODE_Z}: each folder's set-group and set-user bits equal the release's road where it lands — ${rows.map((x) => `${x.road}: this tip «${dirs(x.tip.bits)}», the release «${dirs(x.rel.bits)}»`).join(' · ')}; the files' bits (the train's one rule): ${rows.map((x) => `${x.road}: this tip «${files(x.tip.bits)}», the release «${files(x.rel.bits)}»`).join(' · ')}`, JSON.stringify(rows));
    }
    // its RED (主开发 r12178 F2: «this tip»): the ssh copy to a new name with the two-bit rule cut (a copy) gives the bits the release's cp -rn never gave
    const NOBITS = routes(anchored(anchored(FILES, "  const bitsOff = (owned, dst) => (owned ? ", "  const bitsOff = () => ''; const bitsOffLive = (owned, dst) => (owned ? ", 'the two bits taken off'), "  const NOBITS_C = 'case $m in [0-7][0-7][0-7][0-7]) mb=${m%???}; m=$(( mb & 1 ))${m#?} ;; *) mb=0 ;; esac';", "  const NOBITS_C = ':';", 'the mode taken whole (r12427)'), 'nobits');   // stale-pins: kept — the RED cuts the tip's rule
    const redBits = await Promise.all(['copy-file', 'copy-folder'].map(async (verb) => { const tip = await roadRun(NOBITS, W_LIVE, 'ssh', verb, 'bits'), rel = await roadRun(RELEASE_ROADS, W_REL, 'ssh', verb, 'bits'); return { row: `ssh/${verb}/bits`, w: widerBits({ tip, rel }) }; }));
    ok(redBits.every((x) => x.w.length > 0), `(z2) RED (the two-bit rule cut, a copy): the ssh copy to a new name gives bits the release never gave — ${redBits.map((x) => `${x.row}: ${x.w.join(', ')}`).join(' · ')}`, JSON.stringify(redBits));
    // its RED for folders (主开发 r12205 (B): «this tip» — a9db179da took the set-group bit off folders too): a copy of a folder into the group-shared destination
    const DIRSTRIP = routes(anchored(FILES, `    : \`if [ -d \${dst} ]; then { chmod u-s -- \${dst}; if [ -n "$g" ]; then chmod g+s -- \${dst}; else chmod g-s -- \${dst}; fi; } 2>/dev/null || :; else chmod u-s,g-s -- \${dst} 2>/dev/null || :; fi; \`);`, "    : `chmod u-s,g-s -- ${dst} 2>/dev/null || :; `);", 'the folder keeps its making\'s bit'), 'dirstrip');   // stale-pins: kept — the RED restores a9db179da's rule
    if (!sgLeft.includes('ssh/copy-folder/sgdest')) notFormed('(z2) the folder\'s set-group bit, its red', 'the release\'s copy into the group-shared folder left no bit on its folders: nothing to keep (the a9db179da rule then stands)');
    else { const tipD = await roadRun(DIRSTRIP, W_LIVE, 'ssh', 'copy-folder', 'sgdest'), relD = await roadRun(RELEASE_ROADS, W_REL, 'ssh', 'copy-folder', 'sgdest'), dw = dirBitsOff({ tip: tipD, rel: relD });
      ok(dw.length > 0, `(z2) RED (a9db179da's rule, a copy: folders lose the bit too): the ssh copy of a folder into the group-shared folder — ${dw.join(', ')}`, JSON.stringify(dw)); }
    // its RED for a MOVE (the kit's walk at 57d830361): the move's folder bits as they were (the numeric mode alone, a copy) — a folder moved across
    // disks into the group-shared folder keeps the bit its stage inherited, where the release's move gives the source's exact mode
    const MOVEDIR = routes(anchored(FILES, "if [ -d ${dst} ]; then { { [ -g \"$p\" ] && chmod g+s -- ${dst}; } || chmod g-s -- ${dst}; { [ -u \"$p\" ] && chmod u+s -- ${dst}; } || chmod u-s -- ${dst}; } 2>/dev/null || :; fi; ", '', 'the move\'s folder bits its source\'s'), 'movedir');   // stale-pins: kept — the RED restores 57d830361's rule
    { const tipM = await roadRun(MOVEDIR, W_LIVE, 'ssh-xdev', 'move-folder', 'sgdest'), relM = await roadRun(RELEASE_ROADS, W_REL, 'ssh-xdev', 'move-folder', 'sgdest'), mw = dirBitsOff({ tip: tipM, rel: relM });
      ok(mw.length > 0, `(z2) RED (57d830361's move, a copy: the numeric mode alone): a folder moved across disks into the group-shared folder keeps its stage's inherited bit — ${mw.join(', ')}`, JSON.stringify(mw)); }
    // (z2 b) 主开发 r12178 F2, THE LAW'S «IN PARTICULAR»: AN ITEM NOT OWNED AS ITS SOURCE NEVER CARRIES ITS SOURCE'S TWO BITS — a REAL program of
    // this machine that another login (root) owns, carrying the set-user bit (and one carrying the set-group bit, its group not this login's),
    // COPIED by this login (read only: never moved) on this machine (the worker: Node's copy gave the whole mode back, at the release too) and
    // on one ssh machine (a copy to a new name; a Replace, whose owner cannot be given): each lands owned by this login with NEITHER bit —
    // RED (this tip's lines, copies: the ssh rule and the worker's cut): the bit stands on a program this login now owns
    const sysPick = (cands, bit, foreign) => cands.find((f) => { try { const st = fs.statSync(f); fs.accessSync(f, fs.constants.R_OK); return st.isFile() && (st.mode & bit) && foreign(st); } catch { return false; } }) || null;
    const SUID = sysPick(['/usr/bin/passwd', '/usr/bin/su', '/bin/su', '/usr/bin/chsh', '/usr/bin/newgrp', '/usr/bin/gpasswd'], 0o4000, (st) => st.uid !== process.getuid());
    const SGID = sysPick(['/usr/bin/crontab', '/usr/bin/wall', '/usr/bin/chage', '/usr/bin/expiry', '/usr/bin/ssh-agent', '/usr/bin/bsd-write', '/usr/bin/write.ul'], 0o2000, (st) => st.gid !== process.getgid() && !process.getgroups().includes(st.gid));
    const W_NODROP = worker(anchored(anchored(SFW, "mode = f.mode & 0o7777 & ~BITS;", "mode = f.mode & 0o7777;", 'the stage given the whole mode'), "bits = !!(l && l.isFile() && (l.mode & BITS));", "bits = false;", 'Node\'s copy for a file carrying a bit'), 'w-nodrop');   // stale-pins: kept — the RED: the stage given the source's whole mode (before r12427), never taken off
    const sysRun = async (R, Wk, road, verb, src) => { const d = scene(), to = path.join(d, 'dest');
      if (verb === 'replace') { fs.writeFileSync(to, 'old\n'); fs.chmodSync(to, 0o600); }
      let rfs = null; if (road === 'ssh') { rfs = farMachine(path.join(d, 'gate')); fs.writeFileSync(path.join(d, 'gate'), ''); }
      const res = answer(), body = { src, dest: to, ...(rfs ? { host: 'm1' } : {}), ...(verb === 'replace' ? { overwrite: true } : {}) };
      await R.__doCopy({ body, query: {}, headers: {}, socket: {}, app: { locals: { getRemoteFs: () => rfs, safeFs: pool(Wk) } }, _transferOp: running(to) }, res);
      await sleep(40); const st = fs.existsSync(to) ? fs.lstatSync(to) : null;
      return { row: `${road}/${verb} ${path.basename(src)}`, answer: `${res.code} ${res.body && res.body.success ? 'ok' : (res.body && (res.body.code || res.body.error)) || '-'}`, bits: st ? (st.mode & 0o6000).toString(8) : null, mine: !!st && st.uid === process.getuid() }; };
    const sysAll = async (R, Wk) => { const out = []; for (const src of [SUID, SGID].filter(Boolean)) for (const [road, verb] of [['here', 'copy'], ['here', 'replace'], ['ssh', 'copy'], ['ssh', 'replace']]) out.push(await sysRun(R, Wk, road, verb, src)); return out; };
    if (process.getuid() === 0) notFormed('(z2 b) an item not owned as its source', 'run as root: every owner can be given');
    else if (!SUID && !SGID) notFormed('(z2 b) an item not owned as its source', 'no program of this machine carries a set-user or set-group bit for another owner');
    else {
      const [sys, sysRed] = await Promise.all([sysAll(LIVE, W_LIVE), sysAll(NOBITS, W_NODROP)]);
      ok(sys.every((x) => /^200 ok$/.test(x.answer) && x.mine && x.bits === '0') && sysRed.some((x) => x.mine && x.bits !== '0'),
        `(z2 b) a program another login owns (${[SUID, SGID].filter(Boolean).join(', ')}), copied by this login, lands owned by it with NEITHER bit: ${sys.map((x) => `${x.row} ${x.answer}, bits ${x.bits}`).join(' · ')} — RED (this tip's lines, copies): ${sysRed.filter((x) => x.bits !== '0').map((x) => `${x.row} bits ${x.bits}`).join(' · ') || 'none kept a bit'}`, JSON.stringify({ sys, sysRed }));
      if (!SUID || !SGID) notFormed(`(z2 b) ${SUID ? 'a set-group' : 'a set-user'} program of another owner`, 'none on this machine');
    }
    // (z3) MUST THREE (r9689), made strict (r9783 (5)): a Replace or a move across disks KEEPS THE OWNER as the release's cp -p / mv did — a stand-in
    // chown and chmod on PATH log what is asked, in order: EVERY item of the stage is asked its source's owner (a folder's every folder and file, its
    // links by -h), and BEFORE its exact mode (the chmod after it gives back a bit chown clears); a copy to a new name asks none. NOT FORMED: a landed
    // owner change — this suite runs as one login, so the log of what is asked stands for it (an administrator's login gives it, as cp -p did)
    const ownLog = path.join(ROOT, 'own.log'), ownShim = path.join(ROOT, 'own-shim'), realChown = ['/bin/chown', '/usr/bin/chown'].find((x) => fs.existsSync(x)) || 'chown', realChmodO = ['/bin/chmod', '/usr/bin/chmod'].find((x) => fs.existsSync(x)) || 'chmod';
    fs.mkdirSync(ownShim, { recursive: true });
    for (const [verb, real] of [['chown', realChown], ['chmod', realChmodO]]) fs.writeFileSync(path.join(ownShim, verb), `#!/bin/sh\necho "${verb} $*" >> ${Q(ownLog)}\nexec ${real} "$@"\n`, { mode: 0o755 });
    const ownerAsked = async (R, how) => { const d = scene(), from = path.join(d, how.folder ? 'srcdir' : 'src.bin'), to = path.join(d, 'dest'), S = `${to}.vs-partial-ab12`; try { fs.unlinkSync(ownLog); } catch { }
      if (how.folder) { filesOf(from, 2); fs.mkdirSync(path.join(from, 'sub')); fs.writeFileSync(path.join(from, 'sub', 'b.txt'), 'b\n'); fs.symlinkSync('../f00.txt', path.join(from, 'sub', 'la')); } else fs.writeFileSync(from, 'x\n');
      if (how.replace) fs.writeFileSync(to, 'old\n');
      const st = fs.statSync(from), own = `${st.uid}:${st.gid}`, items = how.folder ? ['.', 'f00.txt', 'f01.txt', 'sub', 'sub/b.txt'].map((q) => `${S}/${q}`) : [S], links = how.folder ? [`${S}/sub/la`] : [];
      const r = await runFar(R.__scs({ from, to, rnd: 'ab12', ...(how.replace ? { replace: 'a folder stands there' } : {}), ...(how.move ? { move: true, xdev: true } : {}) }), { env: { ...process.env, PATH: `${ownShim}:${process.env.PATH || '/usr/bin:/bin'}` } });
      const lines = fs.existsSync(ownLog) ? fs.readFileSync(ownLog, 'utf8').split('\n').filter(Boolean) : [];
      const at = (verb, q, h = false) => lines.findIndex((l) => l.startsWith(`${verb} `) && l.endsWith(` -- ${q}`) && (verb !== 'chown' || l.startsWith(`chown ${h ? '-h ' : ''}${own} `)));
      return { code: r.code, chowns: lines.filter((l) => l.startsWith('chown ')).length, missing: [...items.filter((q) => at('chown', q) < 0), ...links.filter((q) => at('chown', q, true) < 0)].map((q) => q.slice(S.length) || 'the stage'), late: items.filter((q) => at('chown', q) >= 0 && !(at('chown', q) < at('chmod', q))).map((q) => q.slice(S.length) || 'the stage') }; };
    const ownAll = async (R) => ({ rep: await ownerAsked(R, { replace: true }), mvf: await ownerAsked(R, { move: true }), mvd: await ownerAsked(R, { move: true, folder: true }), cpf: await ownerAsked(R, {}), cpd: await ownerAsked(R, { folder: true }) });
    const OWNORDER = routes(anchored(anchored(FILES, "${move ? keepOwner('\"$p\"', '\"$S/${p#./}\"') : ''}chmod \"$m\" -- \"$S/\\${p#./}\" 2>/dev/null || : > \"$S.m\"; ${bitsOff(move, '\"$S/${p#./}\"')}done`", "chmod \"$m\" -- \"$S/\\${p#./}\" 2>/dev/null || : > \"$S.m\"; ${move ? keepOwner('\"$p\"', '\"$S/${p#./}\"') : ''}${bitsOff(move, '\"$S/${p#./}\"')}done`", 'the modes pass: its owner after its mode'), "then ${replace || move ? keepOwner('\"$F\"', '\"$S\"') : ''}chmod \"$m\" -- \"$S\" 2>/dev/null || say VS-COPY-NOMODES; ${bitsOff(!!(replace || move), '\"$S\"')}else", "then chmod \"$m\" -- \"$S\" 2>/dev/null || say VS-COPY-NOMODES; ${replace || move ? keepOwner('\"$F\"', '\"$S\"') : ''}${bitsOff(!!(replace || move), '\"$S\"')}else", 'the single file: its owner after its mode'), 'ownorder');   // stale-pins: kept — the REDs move or cut the tip's text
    const OWNFILES = routes(anchored(FILES, "${move ? keepOwner('\"$p\"', '\"$S/${p#./}\"') : ''}chmod \"$m\" -- \"$S/\\${p#./}\" 2>/dev/null || : > \"$S.m\"; ${bitsOff(move, '\"$S/${p#./}\"')}done`", "chmod \"$m\" -- \"$S/\\${p#./}\" 2>/dev/null || : > \"$S.m\"; ${bitsOff(move, '\"$S/${p#./}\"')}done`", 'the modes pass asks no owner (its links still do)'), 'ownfiles');
    const owL = await ownAll(LIVE), owO = await ownAll(OWNORDER), owF = await ownAll(OWNFILES);
    const kept = (x) => x.code === 0 && x.missing.length === 0 && x.late.length === 0;
    ok(kept(owL.rep) && kept(owL.mvf) && kept(owL.mvd) && owL.cpf.code === 0 && owL.cpf.chowns === 0 && owL.cpd.code === 0 && owL.cpd.chowns === 0 && owO.rep.late.length > 0 && owO.mvd.late.length > 0 && owF.mvd.missing.length > 0,
      `(z3) the owner kept: a Replace, a move of a file and of a folder across disks ask EVERY item its source's owner before its exact mode (the folder: ${owL.mvd.missing.length ? `MISSING ${owL.mvd.missing.join(', ')}` : 'all asked'}${owL.mvd.late.length ? `; AFTER the mode: ${owL.mvd.late.join(', ')}` : ''}); a copy to a new name asks none (${owL.cpf.chowns + owL.cpd.chowns}) — REDS: the owner after the mode (${owO.mvd.late.join(', ') || 'none seen'}); the modes pass asking none (missing ${owF.mvd.missing.join(', ') || 'none'}); a landed owner change NOT FORMED (one login)`, JSON.stringify({ owL, owO: owO.rep, owF: owF.mvd }).slice(0, 700));
    // (z4) the cure's own legs (主开发 r9689), each with its red: (a) the link ending between «naming» and «taken» — a copy and a move across disks —
    // said NOT KNOWN WHETHER IT LANDED, the name standing (RED: that answer cut — «the link was lost … may still finish or be removed by itself»);
    // (d) a source gone before its mode was read said as a CHANGED source, a file and a folder (RED: that note cut — the person told nothing);
    // (c) THIS MACHINE's folder landing after a press said as a folder (RED: its line cut — «written in one piece»)
    const unknownAt = async (R) => { const out = [];
      for (const [verb, xd] of [['copy', false], ['move', true]]) { const r = await routeRun(R, { verb, kind: 'file', seam: { stall: 'taken', ...(xd ? { xdev: true } : {}) }, during: async (h) => { await h.at('taken'); h.cut(); h.go('taken'); } }); out.push({ verb, code: r.st.code || null, status: r.st.status, words: speak('en', () => P.en.fsErrorText(r.st)), named: fs.existsSync(r.to) }); }
      return out; };
    const UNKCUT = routes(anchored(FILES, "  if (naming && (ended || code === 255 || code === null || code === 7)) return { status: 400, body: withNotes(move ? { error: `the link to that machine ended while ${name} was taking its new name there: whether it was moved is not known — look in «${path.posix.dirname(to)}» and at its source`, code: 'landing_unknown', params: { name, dest: path.posix.dirname(to), move: true } } : { error: `the link to that machine ended while ${name} was taking its name there: whether it landed is not known — look in «${path.posix.dirname(to)}»`, code: 'landing_unknown', params: { name, dest: path.posix.dirname(to) } }) };\n", '', 'the unknown landing said'), 'unkcut');   // stale-pins: kept — the RED cuts the tip's line
    const uk = await edgeLeg('(z4 a) the link ending between «naming» and «taken»', () => unknownAt(LIVE)), ukr = await edgeLeg('(z4 a) its red', () => unknownAt(UNKCUT));
    const ukZh = speak('zh', () => P.zh.fsErrorText({ code: 'landing_unknown', params: { name: 'a', dest: '/d' } })), ukJa = speak('ja', () => P.ja.fsErrorText({ code: 'landing_unknown', params: { name: 'a', dest: '/d', move: true } }));
    if (uk && ukr) ok(uk.every((x) => x.code === 'landing_unknown' && x.named && /is not known/.test(x.words)) && /not known — look in «.*» and at its source/.test(uk[1].words) && ukr.every((x) => x.code !== 'landing_unknown') && !/the link/.test(ukZh) && !/the link/.test(ukJa),
      `(z4 a) the link ending between «naming» and «taken» is said NOT KNOWN WHETHER IT LANDED (a copy: «${uk[0].words}»; a move: «${uk[1].words}») — RED (that answer cut): ${ukr.map((x) => x.code).join(', ')}`, JSON.stringify({ uk, ukr }).slice(0, 700));
    const goneAt = async (R) => [...notesOf((await routeRun(R, { kind: 'file', seam: { stall: 'bytes' }, during: async (h) => { await h.at('bytes'); fs.rmSync(h.from); h.go('bytes'); } })).st), ...notesOf((await routeRun(R, { kind: 'folder', env: goEnv, prep: ({ from }) => fs.writeFileSync(path.join(from, 'gone-c.txt'), 'c\n') })).st)];
    const CHGCUT = routes(anchored(FILES, "  if (/^VS-COPY-CHANGED$/m.test(out)) left.push({ code: 'source_changed', name: path.posix.basename(to), dest: path.posix.dirname(to) });   // 主开发 r9689 (d): a source gone mid-copy, said as that\n", '', 'the changed source said'), 'chgcut');   // stale-pins: kept — the RED cuts the tip's line
    const gn = await edgeLeg('(z4 d) a source gone before its mode was read', () => goneAt(LIVE)), gnr = await edgeLeg('(z4 d) its red', () => goneAt(CHGCUT)), gnWords = ['en', 'zh', 'ja'].map((l) => speak(l, () => P[l].fsNoteText({ code: 'source_changed', name: 'srcdir' })));
    if (gn && gnr) ok(gn.filter((c) => c === 'source_changed').length === 2 && !gn.includes('modes_not_kept') && gnr.filter((c) => c === 'source_changed').length === 0 && gnWords.every((w) => w && w.includes('srcdir')) && gnWords[1] !== gnWords[0] && gnWords[2] !== gnWords[0],
      `(z4 d) a source gone before its mode was read is said as a changed source, a file and a folder («${gnWords[0]}») — RED (that note cut): ${JSON.stringify(gnr)}`);
    // (z5) the follow (主开发 r9783; its legs here with the far roads since the split of r10871, each read through edgeLeg, its press read by
    // its fact, r11121 — (1)'s by the route's own END (ended(): «landed» held, or the far shell the route ended, as its red needs), the
    // others' by the mark), each with its red: (1) «naming» said BEFORE what stands at the name is removed — a Replace of a file, a move
    // with Replace on one disk, a link moved with Replace across disks, each over a LINK TO A FOLDER at the name (the removal runs), a Cancel at the
    // new stall after the removal: held, landed (RED: the line said after the removal — «cancelled, the file at its name stays as it was» while the
    // link is gone); (2) a move on one disk says a RENAME (ssh: a file and a folder pressed before the rename; this machine's folder) — RED: those
    // lines cut; (3) the folder said FIRST: 100 left stages before it, a late press still says a folder — RED: said where it was; (6) an owner the
    // login could have given, refused (a chown stand-in that refuses), said once — RED: the note cut
    const linkAtName = ({ d, to }) => { fs.rmSync(to, { force: true }); fs.mkdirSync(path.join(d, 'a-folder')); fs.writeFileSync(path.join(d, 'a-folder', 'kept.txt'), 'kept\n'); fs.symlinkSync(path.join(d, 'a-folder'), to); };
    const namingFirst = async (R) => { const out = [];
      for (const [verb, xd, lnk] of [['replace', false, false], ['mvrep', false, false], ['mvrep', true, true]]) {
        const r = await routeRun(R, { verb, kind: 'file', seam: { stall: 'removed', ...(xd ? { xdev: true } : {}) }, prep: (h) => { linkAtName(h); if (lnk) { fs.writeFileSync(path.join(h.d, 'target.txt'), 'the target\n'); fs.rmSync(h.from); fs.symlinkSync(path.join(h.d, 'target.txt'), h.from); } }, during: async (h) => { await h.at('removed'); h.press(); await h.ended(); h.go('removed'); } });
        const gone = !fs.existsSync(r.to) || !fs.lstatSync(r.to).isSymbolicLink() || fs.readlinkSync(r.to) !== path.join(r.d, 'a-folder');
        out.push({ row: `${verb}${xd ? ' across disks' : ''}`, status: r.st.status, words: String(r.st.error || ''), linkGone: gone, untrue: r.st.status === 'cancelled' && gone }); }
      return out; };
    const NAMEDLATE = routes(anchored(anchored(anchored(FILES, "    replace ? '  stall renaming; say VS-NAMING; if [ -L \"$T\" ] && [ -d \"$T\" ]; then rm -f -- \"$T\" && say VS-NAME-FREED; fi; stall removed; mv -f -- \"$F\" \"$T\" || exit 1'", "    replace ? '  stall renaming; if [ -L \"$T\" ] && [ -d \"$T\" ]; then rm -f -- \"$T\" && say VS-NAME-FREED; fi; stall removed; say VS-NAMING; mv -f -- \"$F\" \"$T\" || exit 1'", 'the one-disk move\'s naming after the removal'), "    replace ? '  say VS-NAMING; if [ -L \"$T\" ] && [ -d \"$T\" ]; then rm -f -- \"$T\" && say VS-NAME-FREED; fi; stall removed; mv -f -- \"$S\" \"$T\" || exit 1; b=${S##*/}'", "    replace ? '  if [ -L \"$T\" ] && [ -d \"$T\" ]; then rm -f -- \"$T\" && say VS-NAME-FREED; fi; stall removed; say VS-NAMING; mv -f -- \"$S\" \"$T\" || exit 1; b=${S##*/}'", 'the link\'s naming after the removal'), "    'say VS-NAMING; if [ -L \"$T\" ] && [ -d \"$T\" ]; then rm -f -- \"$T\" && say VS-NAME-FREED; fi; stall removed; b=${S##*/}; mv -f -- \"$S\" \"$T\" || exit 1',", "    'if [ -L \"$T\" ] && [ -d \"$T\" ]; then rm -f -- \"$T\" && say VS-NAME-FREED; fi; stall removed; b=${S##*/}; say VS-NAMING; mv -f -- \"$S\" \"$T\" || exit 1',", 'the Replace\'s naming after the removal'), 'namedlate');   // stale-pins: kept — the RED restores the tip's order
    const nf = await edgeLeg('(z5 1) «naming» before the removal', () => namingFirst(LIVE)), nfr = await edgeLeg('(z5 1) «naming» before the removal, its red', () => namingFirst(NAMEDLATE));
    if (nf && nfr) ok(nf.every((x) => x.status === 'done' && !x.untrue) && nfr.some((x) => x.untrue),
      `(z5 1) «naming» said before what stands at the name is removed: a Cancel after the removal is held and the item lands (${nf.map((x) => `${x.row} ${x.status}`).join(', ')}) — RED (said after the removal): ${nfr.filter((x) => x.untrue).map((x) => `${x.row} «${x.words.slice(0, 90)}» while the link is gone`).join(' · ') || 'none untrue'}`, JSON.stringify({ nf, nfr }).slice(0, 900));
    // (z5 1b) 主开发 r12178 F3: «STAYS AS IT WAS» IS NEVER SAID AFTER THE REMOVAL RAN — a Replace of a file over a LINK TO A FOLDER at the name, its
    // landing made to fail after the removal (its stage taken away at the stall after it: the rename finds nothing): the reply and the page
    // say the link to a folder at the name was removed (r12427 S1: exact, by the script's VS-NAME-FREED; params.named), never that it stays — RED (the tip's words, a copy): «stays as it was» while the
    // link at the name is gone
    const failAfter = async (R) => { const r = await routeRun(R, { verb: 'replace', kind: 'file', seam: { stall: 'removed' }, prep: (h) => linkAtName(h), during: async (h) => { await h.at('removed'); for (const n of fs.readdirSync(h.d)) if (n.startsWith(`${path.basename(h.to)}.vs-partial`)) fs.rmSync(path.join(h.d, n), { recursive: true, force: true }); h.go('removed'); } });
      const gone = !fs.existsSync(r.to) || !fs.lstatSync(r.to).isSymbolicLink(), page = speak('en', () => P.en.fsErrorText({ error: r.st.error, code: r.st.code, params: r.st.params }));
      return { status: r.st.status, code: r.st.code || null, named: !!(r.st.params && r.st.params.named), words: String(r.st.error || ''), page: String(page || ''), linkGone: gone }; };
    const KEPTWORDS = routes(anchored(FILES, '  const afterNaming = naming && replace && /^VS-NAME-FREED$/m.test(out),', '  const afterNaming = false,', 'the words after naming'), 'keptwords');   // stale-pins: kept — the RED restores the tip's words
    const fa = await edgeLeg('(z5 1b) a landing that fails after the removal', () => failAfter(LIVE)), far = await edgeLeg('(z5 1b) a landing that fails after the removal, its red', () => failAfter(KEPTWORDS));
    if (fa && far) ok(fa.code === 'copy_unfinished' && fa.linkGone && fa.named && /the link to a folder that stood at its name was removed/.test(fa.words) && !/stays as it was/.test(fa.words) && /the link to a folder that stood at its name was removed/.test(fa.page) && !/stays as it was/.test(fa.page)
      && far.linkGone && /stays as it was/.test(far.words),
      `(z5 1b) a Replace whose landing failed after what stood at the name was removed says «${fa.page}» — RED (the tip's words, a copy): «${far.words.slice(0, 140)}» while the link at the name is gone`, JSON.stringify({ fa, far }).slice(0, 900));
    const renamedWords = async (R) => { const out = [];
      for (const kind of ['file', 'folder']) { const r = await routeRun(R, { verb: 'move', kind, seam: { stall: 'renaming', endMs: 60000 }, during: async (h) => { await h.at('renaming'); h.press(); await h.marked(); h.go('renaming'); } });
        out.push({ kind, status: r.st.status, road: r.st.cancelRoad || null, words: speak('en', () => P.en.cancelEndWords(P.en.cancelEndOf({ ok: true, pressed: true, uncarried: !!r.st.cancelUncarried, road: r.st.cancelRoad || null }), 'it')) }); }
      return out; };
    const RENCUT = routes(anchored(FILES, "  if (op && op.cancelAsked && !op.cancelRoad && /^VS-MOVE-RENAMED$/m.test(out)) op.cancelRoad = 'renamed';   // 主开发 r9783 (2): a move on one disk is ONE rename — nothing was written\n", '', 'the rename said'), 'rencut');   // stale-pins: kept — the REDs cut the tip's lines
    const rnw = await edgeLeg('(z5 2) a rename said', () => renamedWords(LIVE)), rnwr = await edgeLeg('(z5 2) a rename said, its red', () => renamedWords(RENCUT)), renZh = speak('zh', () => P.zh.cancelEndWords('uncarried-renamed', 'it'));
    if (rnw && rnwr) ok(rnw.every((x) => x.status === 'done' && x.road === 'renamed' && /one rename on its own disk — nothing was copied/.test(x.words)) && rnwr.every((x) => !/one rename/.test(x.words)) && renZh && !/rename/.test(renZh),
      `(z5 2) a move on one disk pressed before its rename says a RENAME, a file and a folder («${rnw[0].words}»; this machine's: test-transfer-cancel-end (z5 2b)) — RED (those lines cut): «${rnwr[0].words}» · «${rnwr[1].words}»`, JSON.stringify({ rnw, rnwr }).slice(0, 700));
    const folderFirst = async (R) => { const r = await routeRun(R, { kind: 'folder', prep: ({ d }) => { for (let i = 0; i < 100; i++) fs.writeFileSync(path.join(d, `dest.vs-partial-${'x'.repeat(40)}${String(i).padStart(3, '0')}`), ''); }, seam: { stall: 'modes', endMs: 60000 }, during: async (h) => { await h.at('modes'); h.press(); await h.marked(); h.go('modes'); } });
      return { status: r.st.status, left: notesOf(r.st).filter((c) => c === 'stage_left').length, words: speak('en', () => P.en.cancelEndWords(P.en.cancelEndOf({ ok: true, pressed: true, uncarried: !!r.st.cancelUncarried, road: r.st.cancelRoad || null }), 'srcdir')) }; };
    const FOLDERLATE = routes(anchored(anchored(FILES, "    'if [ -L \"$F\" ]; then :; elif [ -d \"$F\" ]; then say VS-COPY-FOLDER; fi',   // 主开发 r9783 (3): said FIRST — no left-stage line pushes it out of the head (r9689 (c))\n", '', 'the folder said first'), "    '  mkdir -m 700 -- \"$S\" || exit 1; own=1; : > \"$S.n\"',\n", "    '  mkdir -m 700 -- \"$S\" || exit 1; own=1; : > \"$S.n\"',\n    '  say VS-COPY-FOLDER',\n", 'the folder said where it was'), 'folderlate');   // stale-pins: kept — the RED restores the tip's place
    const fdf = await edgeLeg('(z5 3) the folder said first', () => folderFirst(LIVE)), fdr = await edgeLeg('(z5 3) the folder said first, its red', () => folderFirst(FOLDERLATE));
    if (fdf && fdr) ok(fdf.status === 'done' && fdf.left >= 40 && /every file of srcdir had been carried/.test(fdf.words) && /one piece/.test(fdr.words),
      `(z5 3) the folder said FIRST: behind ${fdf.left} left stages (those the head holds, of 100 planted) a late press still says «${fdf.words}» — RED (said after them, pushed out of the head): «${fdr.words}»`);
    const refShim = path.join(ROOT, 'refuse-own-shim'); fs.mkdirSync(refShim, { recursive: true });
    fs.writeFileSync(path.join(refShim, 'chown'), `#!/bin/sh\ncase "$*" in *vs-partial*) echo "chown: Operation not permitted" >&2; exit 1;; esac\nexec ${realChown} "$@"\n`, { mode: 0o755 });
    const refEnv = { ...process.env, PATH: `${refShim}:${process.env.PATH || '/usr/bin:/bin'}` };
    const ownerRefused = async (R) => { const out = {};
      for (const [k, verb, kind, seam] of [['mvf', 'move', 'file', { xdev: true }], ['mvd', 'move', 'folder', { xdev: true }], ['rep', 'replace', 'file', null], ['cpf', 'copy', 'file', null]]) { const r = await routeRun(R, { verb, kind, env: refEnv, ...(seam ? { seam } : {}) }); out[k] = { status: r.st.status, owner: notesOf(r.st).filter((c) => c === 'owner_not_kept').length }; }
      return out; };
    const OWNCUT = routes(anchored(FILES, "  if (/^VS-COPY-OWNERLESS$/m.test(out)) left.push({ code: 'owner_not_kept', name: path.posix.basename(to), dest: path.posix.dirname(to) });   // 主开发 r9783 (6): an owner the login could have given, refused\n", '', 'the refused owner said'), 'owncut');   // stale-pins: kept — the RED cuts the tip's line
    const orf = await edgeLeg('(z5 6) an owner refused', () => ownerRefused(LIVE)), orr = await edgeLeg('(z5 6) an owner refused, its red', () => ownerRefused(OWNCUT)), ownWords = ['en', 'zh', 'ja'].map((l) => speak(l, () => P[l].fsNoteText({ code: 'owner_not_kept', name: 'x', dest: '/d' })));
    if (orf && orr) ok(orf.mvf.status === 'done' && orf.mvf.owner === 1 && orf.mvd.status === 'done' && orf.mvd.owner === 1 && orf.rep.status === 'done' && orf.rep.owner === 1 && orf.cpf.owner === 0 && orr.mvf.owner === 0 && orr.mvd.owner === 0 && ownWords.every((w) => w && w.includes('x')) && ownWords[1] !== ownWords[0] && ownWords[2] !== ownWords[0] && ownWords[2] !== ownWords[1] && /its owner could not be kept/.test(ownWords[0]) && !/login that put it there/.test(ownWords[0]),   // 主开发 r12178 F5: what is known, the ja read too
      `(z5 6) an owner this login could have given, refused, is said ONCE (a move of a file, of a folder across disks, a Replace: «${ownWords[0]}» · «${ownWords[1]}» · «${ownWords[2]}»); a copy to a new name asks none — RED (the note cut): ${JSON.stringify(orr)}`, JSON.stringify(orf));
  }
  console.log('(m4) 主开发 r12904: the paired machine\'s copy of a pipe, a socket and a device, MEASURED as this login (a heavy row: its command run here by sh)');
  {
    // (m4) 主开发 r12904 — MEASURED, NOTHING JUDGED BUT ITS FORMING: THE PAIRED MACHINE's COPY OF A SPECIAL KIND, as THIS login (its uid printed;
    // no privilege on the kit): the very command the hub sends (the staged copy built whole), run here by sh — a folder holding a pipe, a
    // folder holding a socket, and a DEVICE at the top (/dev/null itself, a copy to a new name): what each leaves at its name (made again
    // as what it is, refused, left out) and the words it says
    const farRun = (cmd, cwd) => require('node:child_process').spawnSync('sh', ['-c', `${LIVE.__SF}\n${LIVE.__ST}\nexec ${cmd}`], { cwd, encoding: 'utf8', timeout: 30000, stdio: ['ignore', 'pipe', 'pipe'] });
    const kindOfPath = (p) => { try { const st = fs.lstatSync(p); return st.isFIFO() ? 'a pipe' : st.isSocket() ? 'a socket' : st.isCharacterDevice() ? 'a character device' : st.isBlockDevice() ? 'a block device' : st.isDirectory() ? 'a folder' : st.isSymbolicLink() ? 'a link' : 'a file'; } catch { return 'nothing'; } };
    const special = async (kind) => {
      const d = scene(), src = kind === 'device' ? '/dev/null' : path.join(d, 'tree'), dest = path.join(d, 'copy'); let srv = null;
      if (kind !== 'device') { fs.mkdirSync(src); fs.writeFileSync(path.join(src, 'f'), 'f');
        if (kind === 'pipe') { if (require('node:child_process').spawnSync('mkfifo', [path.join(src, 'p')], { stdio: 'ignore' }).status !== 0) return { kind, formed: false, why: 'mkfifo failed here' }; }
        else { srv = require('node:net').createServer(); try { await new Promise((res, rej) => { srv.once('error', rej); srv.listen(path.join(src, 's.sock'), res); }); } catch (e) { return { kind, formed: false, why: `a socket: ${(e && e.code) || e}` }; } } }
      try { const r = farRun(LIVE.__scs({ from: src, to: dest, rnd: `m4${kind}` }), d);
        const at = kind === 'device' ? kindOfPath(dest) : `${kindOfPath(dest)}${fs.existsSync(dest) || kindOfPath(dest) !== 'nothing' ? ` holding ${fs.existsSync(dest) && kindOfPath(dest) === 'a folder' ? fs.readdirSync(dest).sort().map((n) => `${n} (${kindOfPath(path.join(dest, n))})`).join(', ') : '—'}` : ''}`;
        const said = `${String(r.stderr || '').trim().split('\n').slice(-2).join(' · ')}`.slice(0, 240), vs = String(r.stdout || '').split('\n').filter((l) => /^VS-/.test(l)).slice(-3).join(' · ');
        return { kind, formed: true, exit: r.status, at, said, vs }; }
      finally { if (srv) await new Promise((res) => srv.close(() => res())); } };
    const NODE = process.version, UID = typeof process.getuid === 'function' ? process.getuid() : 'none';
    for (const kind of ['pipe', 'socket', 'device']) {
      const m4 = await special(kind);
      if (!m4.formed) notFormed(`(m4) the paired machine's copy of ${kind === 'device' ? 'a device' : `a ${kind}`}`, m4.why);
      else ok(true, `(m4) MEASURED as uid ${UID}, the paired machine's copy (its command run here by sh) of ${kind === 'device' ? 'a device at the top (/dev/null)' : `a folder holding a ${kind}`}: exit ${m4.exit}; at its name ${m4.at}; its words «${m4.said || '—'}»${m4.vs ? `; its lines ${m4.vs}` : ''}`);
    }
  }
} catch (e) { ok(false, `the suite itself failed: ${e && e.stack ? e.stack.split('\n').slice(0, 4).join(' · ') : e}`); }
finally {
  delete process.env.VIBESPACE_TEST_MERGE_PACE_MS; delete globalThis.localStorage;
  for (const p of pools) { try { p.close(); } catch { } }
  fs.rmSync(ROOT, { recursive: true, force: true });
}
report();