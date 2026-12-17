#!/usr/bin/env node
// test-transfer-cancel-far — row B-420a's FAR-SCRIPT legs (主开发 r9362 / r9366 / r9447 / r9453 / r9578), moved VERBATIM out of test-transfer-cancel-end by the
//   tier rule (主开发 r10871 / r10887, lane bl-scratch): HEAVY — every leg here runs the far script under a REAL local sh (cp, dd, find, stat,
//   chmod and its real syncs, a file's and a tree's), the route's own ssh road stood in by the real RemoteFs over a real sh. Its truth is what
//   the disk shows after those programs: (e) a file in pieces, a folder staged, the link gone, an earlier stage; (f) a Replace of one file;
//   (g) the route holds its Cancel; (e2) a path not rooted; (e3) a link at the top; (f2) a Replace whose name is a link; (j) a press before
//   the first far round trip; (k) modes; (m) what a person is told; (n) the mark never left; (o) pipes; (p) a dot that cannot be written;
//   (r) the answers; (s) a copy into itself; (h) a move there; (h2) links moved; (i) the route's move holds its Cancel. Each with its RED.
// Run: node scripts/test-transfer-cancel-far.mjs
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
const MC = mutantCopies('transfer-cancel-far', REPO);
const ROOT = scratch('transfer-cancel-far'); fs.mkdirSync(ROOT, { recursive: true });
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
// 主开发 r11121: A RED CONTROL FORMS BY ITS SCENE, NEVER BY THE MACHINE's SPEED — every wait below ends on the FACT it needs (or the run's own
// end), under ONE generous bound; a scene that did not form is NOT FORMED by name (never a pass, never a breach)
const STALL_WAIT_MS = 60000;
const bound = () => new Promise((r) => { const t = setTimeout(r, STALL_WAIT_MS); if (t.unref) t.unref(); });
/** → true for the fact; false for the run's end or the bound first */
const factOr = (fact, end) => Promise.race([Promise.resolve(fact).then(() => true), Promise.resolve(end).then(() => false, () => false), bound().then(() => false)]);
const turns = async (n = 2) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); };   // the microtasks a promise chain runs in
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
  console.log('⑮ row B-420a (主开发 r9362 / r9366): the FAR SCRIPT under a real sh — a file in pieces, a folder staged, a Replace, a move, the route\'s holds');
  {
    const { SafeFs: SF15 } = require(path.join(REPO, SFS_REL));
    const { spawn } = require('node:child_process');
    const PIECE = { at: 1024 * 1024, size: 64 * 1024, holdMs: 15 };   // the seam: a 4 MiB file over a 1 MiB threshold, 64 KiB pieces
    const big = (p, n = 4 * 1024 * 1024) => { const b = Buffer.alloc(n); for (let i = 0; i < n; i += 4096) b.writeUInt32LE(i >>> 0, i); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, b); return b; };
    const stageOf = (dir, name) => fs.readdirSync(dir).filter((x) => x.startsWith(`${name}.vs-partial`)).map((x) => path.join(dir, x));
    const sizeOf = (ps) => ps.reduce((k, p) => { try { const st = fs.statSync(p); return k + (st.isDirectory() ? fs.readdirSync(p).reduce((j, x) => { try { return j + fs.statSync(path.join(p, x)).size; } catch { return j; } }, 0) : st.size); } catch { return k; } }, 0);
    const TOPHOLD_COPY = "    if (op) op.holdsCancel = true;   // 主开发 r9453 MUST 1: THE HOLD BEGINS WITH THE FAR BRANCH — a press during its round trips is held, read before the start\n", TOPHOLD_MOVE = "    if (op) op.holdsCancel = true;   // 主开发 r9453 MUST 1: the hold begins with the far branch (a device's move, an ssh machine's)\n";   // r9453 MUST 1: the reds below restore the tip's road whole
    // (e) ONE ssh MACHINE's far script, run under the local sh (its own SYNC_FILE / SYNC_TREE): a file in pieces stopped by the mark; a folder
    // whole, stopped, a name made meanwhile; the hub or its link gone (its reader ended); a stage of an earlier copy said
    // 主开发 r11121: `edge` = { dir, label, act } — the far script's OWN stall at that edge (built with stall: { label, dir }: it writes at-<label>
    // and waits for go-<label>, src/routes/files.js stagedCopyScript); the leg acts THERE (act(child)), then lets it go. r.formed: the script
    // stood at the edge (false: it ended, or the bound passed, first). The scenes that acted at the Nth dot while the script ran on are these
    const edgeOf = (d, label, act) => { const dir = path.join(d, '.edge'); fs.mkdirSync(dir, { recursive: true }); return { dir, label, act }; };
    const runFar = (script, { onDot = null, onStart = null, env = null, cwd = null, pipeIgnored = false, edge = null } = {}) => new Promise((resolve) => {
      // 主开发 r12517 (3): the built command EXEC'd by this sh — a hang-up the scene sends reaches the built sh itself, whatever sh runs here
      const full = `${LIVE.__SF}\n${LIVE.__ST}\n${/^sh -c '/.test(script) ? `exec ${script}` : script}`, opts = { stdio: ['ignore', 'pipe', 'pipe'], ...(env ? { env } : {}), ...(cwd ? { cwd } : {}) };
      const c = pipeIgnored ? spawn('sh', ['-c', 'trap "" PIPE; exec sh -c "$1"', 'sh', full], opts) : spawn('sh', ['-c', full], opts);   // a far shell may start with SIGPIPE ignored
      if (onStart) onStart(c);
      let formed = null;
      if (edge) {
        formed = false;
        const ended = new Promise((r) => c.once('close', r)), atFile = path.join(edge.dir, `at-${edge.label}`);
        let stop = false; const atP = new Promise((r) => { const look = () => { if (stop) return; if (fs.existsSync(atFile)) r(); else setTimeout(look, 5); }; look(); });
        factOr(atP, ended).then(async (at) => { stop = true; if (!at) return; formed = true; try { await edge.act(c); } finally { fs.writeFileSync(path.join(edge.dir, `go-${edge.label}`), ''); } });
      }
      let out = '', err = '', dots = 0;
      c.stdout.on('data', (b) => { out += b; dots += (String(b).match(/\./g) || []).length; if (onDot) onDot(dots, c); });
      c.stderr.on('data', (b) => { err += b; });
      c.on('close', (code, sig) => resolve({ code, sig, out, err, formed }));
    });
    const farFile = async (R, tag, mark = true, makeDir = false) => {
      const d = scene(), from = path.join(d, 'big.bin'), to = path.join(d, 'big-copy.bin'), rnd = `ab${tag}`;
      const body = big(from, 512 * 1024);
      const edge = mark || makeDir ? edgeOf(d, 'bytes', () => { if (mark) fs.writeFileSync(path.join(d, `.vs-stop-${rnd}`), ''); if (makeDir) fs.mkdirSync(to, { recursive: true }); }) : null;   // r11121: at its first piece, never the 4th dot
      const r = await runFar(R.__scs({ from, to, rnd, at: 1024, size: 32 * 1024, ...(edge ? { stall: { label: edge.label, dir: edge.dir } } : {}) }), { edge });
      return { r, d, to, body, stages: stageOf(d, 'big-copy.bin'), markLeft: fs.existsSync(path.join(d, `.vs-stop-${rnd}`)) };
    };
    const ff = await farFile(LIVE, '1'), whole = await farFile(LIVE, '2', false);
    const FARDEAF = routes(anchored(FILES, "if [ -e \"$M\" ]; then say \"VS-COPY-STOP 0 1 $((i * ${PC})) $z\"; exit 4; fi; ", '', 'the far mark read between pieces'), 'fardeaf');
    const ffr = await farFile(FARDEAF, '3');
    const st = /VS-COPY-STOP (\d+) (\d+) (\d+) (\d+)/.exec(ff.r.out) || [];
    if (ff.r.formed === false || ffr.r.formed === false) notFormed('(e) the far file stopped by the mark', 'a copy never stood at its edge «bytes» (it ended, or the bound passed, first)');
    else ok(ff.r.code === 4 && Number(st[3]) > 0 && Number(st[3]) < 512 * 1024 && Number(st[4]) === 512 * 1024 && ff.stages.length === 0 && !fs.existsSync(ff.to) && !ff.markLeft
      && whole.r.code === 0 && Buffer.compare(fs.readFileSync(whole.to), whole.body) === 0 && whole.stages.length === 0 && ffr.r.code === 0 && fs.existsSync(ffr.to),
      `(e) the far file in pieces: stopped at ${st[3]} of ${st[4]} bytes by the mark, its stage and mark removed by its trap, nothing at its name; a whole copy takes its name once, byte for byte — RED (no mark read between pieces, in a copy): it lands`, JSON.stringify({ code: ff.r.code, err: ff.r.err.slice(-200) }));
    // a FOLDER made at a file's name while its pieces are written: the last look refuses it, nothing lands inside it — RED (no last look and no
    // inside check, in a copy): ln puts the stage INSIDE the person's new folder
    const fm = await farFile(LIVE, '4', false, true);
    const INSIDE = routes(anchored(anchored(FILES, `    'if [ -e "$T" ] || [ -L "$T" ]; then said "a name was made at $T meanwhile: the copy was not put there"; exit 3; fi',   // the LAST look before the name: a folder made at it meanwhile would take the stage INSIDE it (ln and mv put a file into a folder)\n`, '', 'the last look'), `    '  if [ -e "$T/$b" ] || [ -L "$T/$b" ]; then rm -f -- "$T/$b"; said "a name was made at $T meanwhile: the copy was not put there"; exit 3; fi',   // made in the last instant: the link inside it taken back\n`, '', 'the inside check'), 'inside');
    const fmr = await farFile(INSIDE, '5', false, true);
    if (fm.r.formed === false || fmr.r.formed === false) notFormed('(e) a folder made at the file\'s name', 'a copy never stood at its edge «bytes»');
    else ok(fm.r.code === 3 && /made at .* meanwhile/.test(fm.r.err) && fm.stages.length === 0 && fs.statSync(fm.to).isDirectory() && fs.readdirSync(fm.to).length === 0 && !fm.markLeft,
      `(e) a folder made at the file's name mid-copy: refused at the last look (exit ${fm.r.code}), its stage removed, NOTHING inside the new folder`, JSON.stringify({ code: fm.r.code, err: fm.r.err.slice(-160), inside: fs.existsSync(fm.to) && fs.statSync(fm.to).isDirectory() ? fs.readdirSync(fm.to) : null }));
    if (fmr.r.formed !== false) ok(fs.existsSync(fmr.to) && fs.statSync(fmr.to).isDirectory() && fs.readdirSync(fmr.to).length === 1,
      `(e) RED (no last look and no inside check, in a copy): the stage lands INSIDE the person's new folder (${fs.existsSync(fmr.to) && fs.statSync(fmr.to).isDirectory() ? fs.readdirSync(fmr.to).join(', ') || 'empty' : 'no folder'})`);
    // (a tag is hex: the script keeps only the hex of its id, so the mark a leg writes is named as the script reads it)
    const farTree = async (R, tag, { stopAt = 0, makeAt = 0, endAfterMs = 0 } = {}) => {
      const d = scene(), from = path.join(d, 'tree'), to = path.join(d, 'tree-copy'), rnd = `cd${tag}`;
      filesOf(from, 12); fs.mkdirSync(path.join(from, 'sub'), { recursive: true }); fs.writeFileSync(path.join(from, 'sub', 'deep.txt'), 'deep\n');
      // r11121: each scene AT its edge — the mark before the first file is read («staged»), a name made after the modes, before the last look
      // («modes»), the hub's reader ended before the first dot («staged»): its next write meets a closed pipe
      const edge = stopAt ? edgeOf(d, 'staged', () => fs.writeFileSync(path.join(d, `.vs-stop-${rnd}`), '')) : makeAt ? edgeOf(d, 'modes', () => fs.mkdirSync(to, { recursive: true })) : endAfterMs ? edgeOf(d, 'staged', (c) => c.stdout.destroy()) : null;
      const r = await runFar(R.__scs({ from, to, rnd, ...(edge ? { stall: { label: edge.label, dir: edge.dir } } : {}) }), { edge });
      return { r, d, to, from, stages: stageOf(d, 'tree-copy') };
    };
    const t0 = await farTree(LIVE, 'w'), t1 = await farTree(LIVE, 'b', { stopAt: 4 }), t2 = await farTree(LIVE, 'm', { makeAt: 5 }), t3 = await farTree(LIVE, 'e', { endAfterMs: 80 });
    const sameTree = (a, b) => fs.readdirSync(a).every((x) => { const p = path.join(a, x), q = path.join(b, x); return fs.statSync(p).isDirectory() ? sameTree(p, q) : fs.readFileSync(p, 'utf8') === fs.readFileSync(q, 'utf8'); });
    const DOTLESS = routes(anchored(anchored(FILES, "    'printf . || exit 1',   // the hub's link asked once more before the name is taken: a link gone raises PIPE here (or fails the write), the trap removes the stage\n", '', 'the last dot'), "i=$((i + 1)); printf . || exit 1; [ ${H} = 0 ] || sleep ${H}; done`,", 'i=$((i + 1)); [ ${H} = 0 ] || sleep ${H}; done`,', 'the piece dot').replace("printf . >> \"$S.n\"; printf . || exit 1;", "printf . >> \"$S.n\";").replace("sync_tree \"$S\" || exit 1; printf . || exit 1'", "sync_tree \"$S\" || exit 1'").replace("\n    '  say VS-NAMING; mv -- \"$S\" \"$T\" || exit 1; b=${S##*/}',\n", "\n    '  mv -- \"$S\" \"$T\" || exit 1; b=${S##*/}',\n"), 'dotless');   // r9689: the line said before the take writes too — cut with the dots (stale-pins: kept — the RED restores the walk cure's take line)
    const t3r = await farTree(DOTLESS, 'r', { endAfterMs: 80 });
    if ([t1, t2, t3].some((x) => x.r.formed === false)) notFormed('(e) the far folder', 'a copy never stood at its edge («staged» or «modes»)');
    else ok(t0.r.code === 0 && sameTree(t0.from, t0.to) && t0.stages.length === 0
      && t1.r.code === 4 && /VS-COPY-STOP \d+ 13/.test(t1.r.out) && t1.stages.length === 0 && !fs.existsSync(t1.to)
      && t2.r.code === 3 && /made at .* meanwhile/.test(t2.r.err) && t2.stages.length === 0 && fs.readdirSync(t2.to).length === 0
      && t3.r.code !== 0 && t3.stages.length === 0 && !fs.existsSync(t3.to),
      `(e) the far folder: whole, its name taken once; stopped by the mark mid-tree (no stage, no name); a name made meanwhile refused, the stage removed; THE HUB OR ITS LINK GONE mid-copy: the next write meets the closed pipe, the trap removes the stage, nothing takes the name (exit ${t3.r.code})`, JSON.stringify({ t1: t1.r.out.slice(-80), t2: t2.r.err.slice(-120), t3: { code: t3.r.code, sig: t3.r.sig } }));
    if (t3r.r.formed !== false) ok(fs.existsSync(t3r.to),
      `(e) RED (the far script writes no dot, in a copy): the link gone, the copy runs on and takes the name (exit ${t3r.r.code}, the name ${fs.existsSync(t3r.to) ? 'stands' : 'absent'})`);
    // the one end no trap sees (power lost): an earlier copy's stage stays under its partial name — a later copy says it and leaves it
    const d5 = scene(), from5 = path.join(d5, 'f.txt'), to5 = path.join(d5, 'g.txt'); fs.writeFileSync(from5, 'f\n'); fs.writeFileSync(`${to5}.vs-partial-0123abcd`, 'half');
    const r5 = await runFar(LIVE.__scs({ from: from5, to: to5, rnd: 'ef55' }));
    ok(r5.code === 0 && /VS-COPY-LEFT g\.txt\.vs-partial-0123abcd/.test(r5.out) && fs.existsSync(`${to5}.vs-partial-0123abcd`) && fs.readFileSync(to5, 'utf8') === 'f\n',
      '(e) an earlier copy\'s stage (a machine that lost its power mid-copy) is said by the next copy and never removed by its looks');
    // (f) a REPLACE of ONE FILE there (主开发 r9366 (1)), the far script's Replace form: whole, the name replaced and the source's times kept; stopped
    // by the mark mid-file, the file standing there untouched and no stage; a folder at the name refused in the release's words, nothing inside it
    const RFW = 'a folder stands at the name: a file is not copied over it', Q = (x) => `'${String(x).replace(/'/g, `'\\''`)}'`;
    const farReplace = async (R, tag, { mark = false, folder = false } = {}) => {
      const d = scene(), from = path.join(d, 'big.bin'), to = path.join(d, 'old.bin'), rnd = `ef${tag}`;
      const body = big(from, 512 * 1024); fs.utimesSync(from, new Date(1e12), new Date(1e12));
      if (folder) fs.mkdirSync(to); else fs.writeFileSync(to, 'the old file\n');
      const edge = mark ? edgeOf(d, 'bytes', () => fs.writeFileSync(path.join(d, `.vs-stop-${rnd}`), '')) : null;   // r11121: at its first piece
      const r = await runFar(R.__scs({ from, to, rnd, at: 1024, size: 32 * 1024, replace: RFW, ...(edge ? { stall: { label: edge.label, dir: edge.dir } } : {}) }), { edge });
      const kind = fs.existsSync(to) ? (fs.statSync(to).isDirectory() ? 'folder' : 'file') : 'none';
      return { r, d, to, body, kind, inside: kind === 'folder' ? fs.readdirSync(to) : [], stages: stageOf(d, 'old.bin'), markLeft: fs.existsSync(path.join(d, `.vs-stop-${rnd}`)) };
    };
    const rw = await farReplace(LIVE, '1'), rs = await farReplace(LIVE, '2', { mark: true }), rf = await farReplace(LIVE, '3', { folder: true }), rsr = await farReplace(FARDEAF, '4', { mark: true });
    const rst = /VS-COPY-STOP (\d+) (\d+) (\d+) (\d+)/.exec(rs.r.out) || [];
    if (rs.r.formed === false || rsr.r.formed === false) notFormed('(f) the Replace stopped by the mark', 'a copy never stood at its edge «bytes»');
    else ok(rw.r.code === 0 && rw.kind === 'file' && Buffer.compare(fs.readFileSync(rw.to), rw.body) === 0 && Math.round(fs.statSync(rw.to).mtimeMs) === 1e12 && rw.stages.length === 0
      && rs.r.code === 4 && Number(rst[3]) > 0 && Number(rst[3]) < 512 * 1024 && fs.readFileSync(rs.to, 'utf8') === 'the old file\n' && rs.stages.length === 0 && !rs.markLeft
      && rf.r.code === 5 && rf.r.err.includes(RFW) && rf.kind === 'folder' && rf.inside.length === 0 && rf.stages.length === 0
      && rsr.r.code === 0 && Buffer.compare(fs.readFileSync(rsr.to), rsr.body) === 0,
      `(f) a Replace of one file there: whole (the name replaced, the source's times kept); stopped by the mark at ${rst[3]} of ${rst[4]} bytes with the file standing there UNTOUCHED, no stage; a folder at the name refused («${rf.r.err.trim()}»), nothing inside it — RED (no mark read between pieces, in a copy): the standing file replaced after the press`, JSON.stringify({ rw: rw.r.code, rs: { code: rs.r.code, err: rs.r.err.slice(-160) }, rf: { code: rf.r.code, err: rf.r.err.slice(-160) } }));
    const REPFOLD = routes(anchored(anchored(anchored(FILES, "    replace ? `if [ -L \"$T\" ]; then :; elif [ -d \"$T\" ]; then said \"$W\"; exit 5; fi` : ", "    replace ? ':' : ", 'the Replace\'s first look'),
      "    `if [ -L \"$T\" ]; then :; elif [ -d \"$T\" ]; then said \"$W\"; exit 5; fi`,   // a Replace's LAST look: a folder at the name is never replaced\n", '', 'the Replace\'s last look'),
      / {4}'if \[ -e "\$T\/\$b" \] [^\n]*\/\/ a folder made there in the last instant: taken back out\n/, '', 'the Replace\'s inside check'), 'repfold');
    const rfr = await farReplace(REPFOLD, '5', { folder: true });
    ok(rfr.kind === 'folder' && rfr.inside.length === 1,
      `(f) RED (no folder look and no inside check, in a copy): the Replace's stage lands INSIDE the folder standing at its name (${rfr.inside.join(', ') || 'nothing'}, exit ${rfr.r.code})`);
    // (g) THE ROUTE (doCopy → sameHostMerge, one ssh machine stood in by the real RemoteFs, its command road a real sh here; the copy waits for
    // the leg's press): a Replace of one file there HOLDS its Cancel — the row never «Cancelled» while the far copy runs; a small file lands whole
    // and is said uncarried — RED (the release's Replace there, one cp -p under the bound, in a copy): «Cancelled» at the press, then it lands
    const { RemoteFs } = require(path.join(REPO, 'src/remote-fs.js'));
    const { execFile } = require('node:child_process');
    const farMachine = (gate) => {
      const m = new RemoteFs({ get: () => ({ id: 'm1', name: 'm1', transport: 'ssh' }), dataPlaneOn: () => false });
      let started = null, closed = null; m.spawnedP = new Promise((r) => { started = r; }); m.closedP = new Promise((r) => { closed = r; });   // r11121: facts, never a count of looks
      // the far copy or move STARTED: the command it is held on was handed to its sh — the far script (spawned) on this tree's road, one
      // cp -p or mv -n (run) on the release's (its red copies): either road's start is the fact the press waits on (a spawn is one too)
      // 主开发 r12628: the release's move falls through to RemoteFs.move, which B-3972 (ii-a) built («mv -n "$a" "$b"» in the builder's
      // script): its start is read in that form too, else a red copy taking the release's road never starts and its leg (i) does not form
      const held = (cmd) => { if (!/VS-COPY-DONE|cp -p --|mv -n '|mv -n "\$a"/.test(cmd)) return cmd; started(); return `while [ ! -e ${Q(gate)} ]; do sleep 0.02; done; ${cmd}`; };
      m._run = (id, cmd) => new Promise((resolve, reject) => { execFile('sh', ['-c', held(cmd)], { encoding: 'buffer', timeout: 20000 }, (err, out, e) => (err ? reject(new Error(String(e || '').trim() || err.message)) : resolve(out))); });
      m._spawn = (id, cmd) => { m.spawned = true; const c = spawn('sh', ['-c', held(cmd)], { stdio: ['ignore', 'pipe', 'pipe'] }); c.once('close', () => closed()); started(); return c; };
      m.info = async (id, q) => ({ isDirectory: fs.statSync(q).isDirectory() });
      m._win = async () => null;
      return m;
    };
    const replaceRoad = async (R, tag) => {
      const d = scene(), gate = path.join(d, 'go'), from = path.join(d, 'new.txt'), to = path.join(d, 'old.txt'); fs.writeFileSync(from, 'the new file\n'); fs.writeFileSync(to, 'the old file\n');
      const op = running(to), id = `tf-rep-${tag}`, m = farMachine(gate); R.__transferOps.set(id, op);
      const req = { body: { src: from, dest: to, host: 'm1', overwrite: true }, query: {}, headers: {}, socket: {}, app: { locals: { getRemoteFs: () => m, safeFs: pool(W_LIVE) } }, _transferOp: op };
      const p = R.__doCopy(req, R.__opSink(op, id));
      const formed = await factOr(m.spawnedP, p);   // r11121: the press once the far copy is started — its fact, never 150 looks
      const pressed = ask(R, 'delete', id).body, during = ask(R, 'get', id).body.status;
      fs.writeFileSync(gate, ''); await p;
      return { formed, pressed, during, after: ask(R, 'get', id).body, landed: fs.readFileSync(to, 'utf8'), stages: stageOf(d, 'old.txt') };
    };
    const RELREP = routes(anchored(anchored(FILES, TOPHOLD_COPY, '', 'the hold from the branch\'s first line'), "    return sameHostStagedCopy(R, { from, to, op, rnd: stageRnd, replace: move ? `${path.posix.basename(to)} is a folder, not a file — nothing was replaced` : `a folder stands at ${to}: a file is not copied over it`, move });\n",
      "    const part = `${to}${PARTIAL_SUFFIX}-${require('crypto').randomBytes(6).toString('hex')}`, folderThere = `if [ -d ${require('../remote-fs').shqp(to)} ] && [ ! -L ${require('../remote-fs').shqp(to)} ]; then echo ${require('../remote-fs').shq(move ? `${path.posix.basename(to)} is a folder, not a file — nothing was replaced` : `a folder stands at ${to}: a file is not copied over it`)} >&2; exit 3; fi`;   // fresh read 3 (S3): a move's refusal in this machine's words\n    const linkDir = `{ [ ! -L ${require('../remote-fs').shqp(to)} ] || [ ! -d ${require('../remote-fs').shqp(to)} ] || rm -f -- ${require('../remote-fs').shqp(to)}; }`;   // fresh read 3 (S3): only a link naming a FOLDER removed first (mv would move INTO it); a link to a file is replaced by the rename itself\n    const cmd = move ? `${folderThere}\\n${linkDir} && mv -f -- ${require('../remote-fs').shqp(from)} ${require('../remote-fs').shqp(to)}`\n      : `${SYNC_FILE}\\n${folderThere}\\n{ cp -p -- ${require('../remote-fs').shqp(from)} ${require('../remote-fs').shqp(part)} && sync_file ${require('../remote-fs').shqp(part)} && ${linkDir} && mv -f -- ${require('../remote-fs').shqp(part)} ${require('../remote-fs').shqp(to)}; } || { rm -f -- ${require('../remote-fs').shqp(part)}; exit 1; }`;\n    try { await R.fs._run(R.host, `sh -c ${require('../remote-fs').shq(cmd)}`, { timeoutMs: 120000 }); return { status: 200, body: { success: true, dest: to } }; }\n    catch (e) { return { status: 400, body: { ...fsErrorBody(e), error: lastWords(e && e.message) || String(e) } }; }   // verify-r2: the code rides along\n", 'the release\'s Replace of one file there (cp -p, mv -f, the 120 s bound)'), 'relrep');   // stale-pins: kept — the RED restores the release's single-file block whole
    const rp = await replaceRoad(LIVE, 'a'), rpr = await replaceRoad(RELREP, 'r');
    if (!rp.formed || !rpr.formed) notFormed('(g) a Replace pressed once its far copy started', 'a far copy never started');
    else ok(rp.during === 'running' && rp.after.status === 'done' && rp.after.cancelUncarried === true && rp.landed === 'the new file\n' && rp.stages.length === 0
      && rpr.during === 'cancelled' && rpr.landed === 'the new file\n',
      `(g) the route: a Replace of one file there HOLDS its Cancel (the row «${rp.during}» while the far copy ran), a small file landed whole and is said uncarried — RED (the release's road, in a copy): «${rpr.during}» at the press, then it landed`, JSON.stringify({ rp: rp.after, rpr: rpr.after }));
    // (e2) a path NOT ROOTED (an API's «tree»: the release's cp read it from the shell's start folder): rooted before any cd — the folder copied
    // whole beside its source, no stage left — RED (no rooting, in a copy): after its cd the copy names another place, fails, its stage stays behind
    const unrooted = async (R, tag) => { const d = scene(); filesOf(path.join(d, 'tree'), 3); const r = await runFar(R.__scs({ from: 'tree', to: 'tree-copy', rnd: `ab${tag}` }), { cwd: d }); return { r, whole: fs.existsSync(path.join(d, 'tree-copy', 'f02.txt')), stages: stageOf(d, 'tree-copy') }; };
    const NOROOT = routes(anchored(FILES, "    'case \"$F\" in /*) ;; *) F=\"$PWD/$F\" ;; esac; case \"$T\" in /*) ;; *) T=\"$PWD/$T\"; S=\"$PWD/$S\" ;; esac; case \"$P\" in /*) ;; *) P=\"$PWD/$P\"; M=\"$PWD/$M\" ;; esac',   // rooted before any cd\n", '', 'the rooting'), 'noroot');
    const ur = await unrooted(LIVE, '1'), urr = await unrooted(NOROOT, '2');
    ok(ur.r.code === 0 && ur.whole && ur.stages.length === 0 && urr.r.code !== 0 && !urr.whole && urr.stages.length >= 1,
      `(e2) a path not rooted: rooted from the start folder before any cd, the folder copied whole, no stage — RED (no rooting, in a copy): exit ${urr.r.code}, its stage left behind (${urr.stages.length} name(s))`, JSON.stringify({ ur: [ur.r.code, ur.r.err.slice(-160)], urr: [urr.r.code, urr.r.err.slice(-160)] }));
    // (e3) a LINK at the top is copied AS THE LINK (the release's cp -rn kept it so), never followed: a link to a file, a link to a folder — RED (no
    // link branch, in a copy): the link to a file comes out a regular file with its target's bytes, the link to a folder fails
    const isLink = (q) => { try { return fs.lstatSync(q).isSymbolicLink(); } catch { return false; } };
    const linkCopy = async (R, tag) => {
      const d = scene(); fs.writeFileSync(path.join(d, 'target.txt'), 'the target\n'); fs.mkdirSync(path.join(d, 'tdir')); fs.writeFileSync(path.join(d, 'tdir', 'in.txt'), 'in\n');
      fs.symlinkSync('target.txt', path.join(d, 'lf')); fs.symlinkSync('tdir', path.join(d, 'ld')); fs.symlinkSync('nowhere', path.join(d, 'lx'));
      const rf = await runFar(R.__scs({ from: path.join(d, 'lf'), to: path.join(d, 'lf-copy'), rnd: `ac${tag}` }));
      const rd = await runFar(R.__scs({ from: path.join(d, 'ld'), to: path.join(d, 'ld-copy'), rnd: `ad${tag}` }));
      const rx = await runFar(R.__scs({ from: path.join(d, 'lx'), to: path.join(d, 'lx-copy'), rnd: `af${tag}` }));
      return { rf, rd, rx, lx: isLink(path.join(d, 'lx-copy')) && fs.readlinkSync(path.join(d, 'lx-copy')) === 'nowhere', lf: isLink(path.join(d, 'lf-copy')) && fs.readlinkSync(path.join(d, 'lf-copy')) === 'target.txt', ld: isLink(path.join(d, 'ld-copy')) && fs.readlinkSync(path.join(d, 'ld-copy')) === 'tdir', lfFile: !isLink(path.join(d, 'lf-copy')) && fs.existsSync(path.join(d, 'lf-copy')), stages: [...stageOf(d, 'lf-copy'), ...stageOf(d, 'ld-copy'), ...stageOf(d, 'lx-copy')] };
    };
    const NOLINK = routes(anchored(FILES, "    'if [ -L \"$F\" ] || [ -p \"$F\" ] || [ -S \"$F\" ] || [ -b \"$F\" ] || [ -c \"$F\" ]; then',", "    'if false; then',", 'the link branch'), 'nolink');
    const lk = await linkCopy(LIVE, '1'), lkr = await linkCopy(NOLINK, '2');
    ok(lk.rf.code === 0 && lk.rd.code === 0 && lk.rx.code === 0 && lk.lf && lk.ld && lk.lx && lk.stages.length === 0 && lkr.lfFile && lkr.rd.code !== 0 && !lkr.lx,
      `(e3) a link at the top copied as the link — to a file, to a folder (never walked), DANGLING — RED (no link branch, in a copy): a regular file for the link to a file, exit ${lkr.rd.code} for the link to a folder, exit ${lkr.rx.code} for the dangling one`, JSON.stringify({ rf: [lk.rf.code, lk.rf.err.slice(-120)], rd: [lk.rd.code, lk.rd.err.slice(-120)] }));
    // (f2) A REPLACE WHOSE NAME IS A LINK, on one ssh machine (主开发 r9447 (2)): the release's road kept, byte for byte — the release's own command
    // (sameHostMerge's file branch at the base: cp -p into a partial, a link naming a FOLDER removed first, mv -f) and the far script's Replace form
    // run here against the same scenes: a link to a FILE at the name is replaced by the rename (the name a regular file with the new bytes, the
    // link's target untouched); a link to a FOLDER at the name is removed first (the folder untouched) — RED (the link rule cut, in a copy): differs
    const relReplace = (from, to, part) => `if [ -d ${Q(to)} ] && [ ! -L ${Q(to)} ]; then echo 'a folder stands at ${to}: a file is not copied over it' >&2; exit 3; fi\n{ cp -p -- ${Q(from)} ${Q(part)} && sync_file ${Q(part)} && { [ ! -L ${Q(to)} ] || [ ! -d ${Q(to)} ] || rm -f -- ${Q(to)}; } && mv -f -- ${Q(part)} ${Q(to)}; } || { rm -f -- ${Q(part)}; exit 1; }`;   // stale-pins: kept — the release's own command, run beside the far script's
    const nameIsLink = async (run) => {
      const d = scene(); fs.writeFileSync(path.join(d, 'new.txt'), 'the new bytes\n'); fs.writeFileSync(path.join(d, 'target.txt'), 'the target\n');
      fs.mkdirSync(path.join(d, 'tdir')); fs.writeFileSync(path.join(d, 'tdir', 'in.txt'), 'in\n');
      fs.symlinkSync('target.txt', path.join(d, 'nf')); fs.symlinkSync('tdir', path.join(d, 'nd'));
      const out = [];
      for (const n of ['nf', 'nd']) { const r = await run(path.join(d, 'new.txt'), path.join(d, n), d); const st = fs.lstatSync(path.join(d, n)); out.push([n, r.code, st.isSymbolicLink() ? 'link' : st.isFile() ? fs.readFileSync(path.join(d, n), 'utf8') : 'other']); }
      out.push(['target', fs.readFileSync(path.join(d, 'target.txt'), 'utf8'), fs.readdirSync(path.join(d, 'tdir')).join(','), fs.readdirSync(d).filter((x) => /\.vs-partial/.test(x)).length]);
      return JSON.stringify(out);
    };
    const RW = (R) => (from, to) => runFar(R.__scs({ from, to, rnd: 'bcd', replace: `a folder stands at ${to}: a file is not copied over it` }));
    const NOLINKRULE = routes(anchored(FILES, "    'say VS-NAMING; if [ -L \"$T\" ] && [ -d \"$T\" ]; then rm -f -- \"$T\" && say VS-NAME-FREED; fi; stall removed; b=${S##*/}; mv -f", "    'say VS-NAMING; stall removed; b=${S##*/}; mv -f", 'the Replace\'s link rule'), 'nolinkrule');
    const mineR = await nameIsLink(RW(LIVE)), relR = await nameIsLink((from, to) => runFar(relReplace(from, to, `${to}.vs-partial-0123abcd`))), redR = await nameIsLink(RW(NOLINKRULE));
    ok(mineR === relR && JSON.parse(mineR)[0][2] === 'the new bytes\n' && JSON.parse(mineR)[1][2] === 'the new bytes\n' && JSON.parse(mineR)[2][1] === 'the target\n' && JSON.parse(mineR)[2][2] === 'in.txt' && redR !== relR,
      `(f2) a Replace whose name is a link: the far script's Replace form and the release's own command meet it the same (${mineR}) — RED (the link rule cut, in a copy): ${redR}`);
    // (j) 主开发 r9453 MUST 1: A CANCEL PRESSED BEFORE ANYTHING STARTED STARTS NOTHING — the press lands while the route waits on its FIRST far round
    // trip; the hold begins with the branch and the press is read just before the far start: nothing lands, the file that stood there stands — a
    // small file to a new name and a Replace on one ssh machine, a device's copy and its move — RED (the tip's road, in a copy): «Cancelled» at the
    // press, then it lands
    const TIPROAD = routes(anchored(anchored(anchored(FILES, TOPHOLD_COPY, '', 'the copy\'s hold'), TOPHOLD_MOVE, '', 'the move\'s hold'), 'const pressedBefore = (op, verb) => (op && op.cancelAsked ? ', 'const pressedBefore = (op, verb) => (false ? ', 'the press read before the start'), 'tiproad');
    let earlySeq = 0;
    const early = async (R, { replace = false, device = null } = {}) => {
      const d = scene(), from = path.join(d, 'new.txt'), to = path.join(d, 'old.txt'), id = `tf-early-${++earlySeq}`, did = [];
      fs.writeFileSync(from, 'the new file\n'); if (replace) fs.writeFileSync(to, 'the old file\n');
      let release = null; const first = new Promise((r) => { release = r; });
      let reachedR = null; const reached = new Promise((r) => { reachedR = r; });   // r11121: the route stands at its first far round trip — a fact
      let m;
      if (device) m = { as() { return this; }, _win: async () => { reachedR(); await first; return {}; }, _run: async () => '0', standsAt: async () => { reachedR(); await first; return false; },
        copy: async (h, a, b) => { did.push('copy'); fs.copyFileSync(a, b); return { success: true }; }, move: async (h, a, b) => { did.push('move'); fs.renameSync(a, b); return { success: true }; } };
      else {
        m = farMachine(path.join(d, 'go'));
        const w0 = m._win, r0 = m._run, s0 = m._spawn;
        m._win = async (...a) => { reachedR(); await first; return w0(...a); }; m._run = async (...a) => { reachedR(); await first; return r0(...a); };
        m._spawn = (...a) => { did.push('spawn'); fs.writeFileSync(path.join(d, 'go'), ''); return s0(...a); };
      }
      const op = running(to); R.__transferOps.set(id, op);
      const req = { body: { src: from, dest: to, host: 'm1', ...(replace ? { overwrite: true } : {}) }, query: {}, headers: {}, socket: {}, app: { locals: { getRemoteFs: () => m, safeFs: pool(W_LIVE) } }, _transferOp: op };
      const pr = (device === 'move' ? R.__doMove : R.__doCopy)(req, R.__opSink(op, id));
      const formed = await factOr(reached, pr);   // r11121: the route waits on its first far round trip — its fact, never 30 ms
      ask(R, 'delete', id); const during = ask(R, 'get', id).body.status;
      release(); await pr;
      return { formed, during, after: ask(R, 'get', id).body, did, toText: fs.existsSync(to) ? fs.readFileSync(to, 'utf8') : null, fromThere: fs.existsSync(from) };
    };
    const ec = await early(LIVE), er = await early(LIVE, { replace: true }), edc = await early(LIVE, { device: 'copy' }), edm = await early(LIVE, { device: 'move' });
    const jrc = await early(TIPROAD), jrr = await early(TIPROAD, { replace: true }), rdc = await early(TIPROAD, { device: 'copy' }), rdm = await early(TIPROAD, { device: 'move' });
    const none = (x, text) => x.during === 'running' && x.after.status === 'cancelled' && /^cancelled before anything was (copied|moved)$/.test(String(x.after.error)) && x.did.length === 0 && x.toText === text;
    if ([ec, er, edc, edm, jrc, jrr, rdc, rdm].some((x) => !x.formed)) notFormed('(j) a press before the first far round trip returns', 'a route never stood at its first far round trip');
    else ok(none(ec, null) && none(er, 'the old file\n') && none(edc, null) && none(edm, null) && edm.fromThere
      && jrc.during === 'cancelled' && jrc.toText === 'the new file\n' && jrr.during === 'cancelled' && jrr.toText === 'the new file\n' && rdc.did.includes('copy') && rdm.did.includes('move'),
      `(j) a press before the first far round trip returns: held, then nothing started — a small file, a Replace (the old file stands), a device's copy and its move — RED (the tip's road, in a copy): «${jrc.during}» at the press, then it landed`, JSON.stringify({ ec: ec.after, er: er.after, edc: edc.after, edm: edm.after, red: [jrc.toText, jrr.toText, rdc.did, rdm.did] }));
    // (k) 主开发 r9453 MUST 2: A COPY NEVER WIDENS WHAT IT COPIES — every folder of the stage made private first, every entry given its source's exact
    // mode deepest first before the name: a 700 top folder and a 700 inner folder come out 700, a read-only (555) folder copies and keeps 555, a 666
    // file stays 666; refused at its last look with a read-only folder in its stage: the stage removed — RED (the tip's mkdir, in a copy): wider
    const modeOf = (q) => fs.statSync(q).mode & 0o7777;
    const modeTree = async (R, tag, { makeAt = false } = {}) => {
      const d = scene(), from = path.join(d, 'priv'), to = path.join(d, 'priv-copy');
      fs.mkdirSync(path.join(from, 'sec'), { recursive: true }); fs.mkdirSync(path.join(from, 'ro'));
      fs.writeFileSync(path.join(from, 'a.txt'), 'a\n'); fs.writeFileSync(path.join(from, 'sec', 's.txt'), 's\n'); fs.writeFileSync(path.join(from, 'ro', 'r.txt'), 'r\n');
      fs.chmodSync(path.join(from, 'a.txt'), 0o666); fs.chmodSync(path.join(from, 'sec'), 0o700); fs.chmodSync(path.join(from, 'ro'), 0o555); fs.chmodSync(from, 0o700);
      const edge = makeAt ? edgeOf(d, 'modes', () => fs.mkdirSync(to, { recursive: true })) : null;   // r11121: AT «modes» (the 555 folder staged), never the 4th dot
      const r = await runFar(R.__scs({ from, to, rnd: `ba${tag}`, ...(edge ? { stall: { label: edge.label, dir: edge.dir } } : {}) }), { edge });
      const m = fs.existsSync(path.join(to, 'sec')) ? { top: modeOf(to), sec: modeOf(path.join(to, 'sec')), ro: modeOf(path.join(to, 'ro')), a: modeOf(path.join(to, 'a.txt')) } : null;
      const stages = stageOf(d, 'priv-copy');
      for (const q of [path.join(from, 'ro'), path.join(to, 'ro')]) { try { fs.chmodSync(q, 0o755); } catch { } }   // the scene removable after
      return { r, m, stages };
    };
    const MODELESS = routes(anchored(anchored(anchored(anchored(FILES, "    'umask 077',   // 主开发 r9578 MUST 1: everything this script makes is PRIVATE until it is given its source's exact mode (the stage, its marks, a pipe made again)\n", '', 'the script\'s private umask (r9578)'), "    `  find . -depth -type l -o -exec sh -c '${MODES}' sh \"$S\" {} + || exit 1", "    `  :", 'the modes pass'), "mkdir -m 700 -- \"$S/\\${p#./}\"", "mkdir -- \"$S/\\${p#./}\"", 'the inner folders made private'), "    '  mkdir -m 700 -- \"$S\" || exit 1; own=1; : > \"$S.n\"',", "    '  mkdir -- \"$S\" || exit 1; own=1; : > \"$S.n\"',", 'the top folder made private'), 'modeless');   // stale-pins: kept — the RED restores the tip's text
    const mt = await modeTree(LIVE, '1'), mf = await modeTree(LIVE, '2', { makeAt: true }), mtr = await modeTree(MODELESS, '3');
    if (mf.r.formed === false) notFormed('(k) refused at its last look with a 555 folder staged', 'the copy never stood at its edge «modes»');
    else ok(mt.r.code === 0 && mt.m && mt.m.top === 0o700 && mt.m.sec === 0o700 && mt.m.ro === 0o555 && mt.m.a === 0o666 && mt.stages.length === 0
      && mf.r.code === 3 && mf.stages.length === 0 && mtr.r.code === 0 && !!mtr.m && (mtr.m.top !== 0o700 || mtr.m.sec !== 0o700),
      `(k) a folder copied on one ssh machine keeps its modes: top ${mt.m && mt.m.top.toString(8)}, inner ${mt.m && mt.m.sec.toString(8)}, read-only ${mt.m && mt.m.ro.toString(8)}, a file ${mt.m && mt.m.a.toString(8)}; refused at its last look with a 555 folder staged: its stage removed — RED (the tip's mkdir, in a copy): top ${mtr.m && mtr.m.top.toString(8)}, inner ${mtr.m && mtr.m.sec.toString(8)}`, JSON.stringify({ mf: [mf.r.code, mf.r.err.slice(-120)] }));
    // (m) 主开发 r9453 (b): WHAT A PERSON IS TOLD IS TRUE — the ssh client's own end (255) with no closing line of the script: UNKNOWN, never «nothing
    // stands» (a closing «done» before it: landed); a file written in pieces that still landed after a press: «after its last piece», never «in one
    // piece» — on one ssh machine by the script's own line, on this machine by the worker's answer — RED (each cut, in a copy)
    let cannedSeq = 0;
    const canned = async (R, out, code, { errs = [], press = false, delayS = 0 } = {}) => {
      const d = scene(), from = path.join(d, 'a.txt'), to = path.join(d, 'b.txt'), id = `tf-canned-${++cannedSeq}`; fs.writeFileSync(from, 'a\n');
      const m = farMachine(path.join(d, 'go')); fs.writeFileSync(path.join(d, 'go'), '');
      let spawnedR = null; const spawnedP = new Promise((r) => { spawnedR = r; });
      const pressed = path.join(d, 'pressed'), waitPress = press ? `while [ ! -e ${Q(pressed)} ]; do sleep 0.02; done; ` : '';   // r11121: its lines once the press landed — a fact, never delayS
      m._spawn = () => { m.spawned = true; spawnedR(); return spawn('sh', ['-c', `${waitPress}${[...out.map((x) => `echo '${x}'`), ...errs.map((x) => `echo '${x}' >&2`)].join('; ') || ':'}; exit ${code}`], { stdio: ['ignore', 'pipe', 'pipe'] }); };
      const op = running(to); R.__transferOps.set(id, op);
      const pr = R.__doCopy({ body: { src: from, dest: to, host: 'm1' }, query: {}, headers: {}, socket: {}, app: { locals: { getRemoteFs: () => m, safeFs: pool(W_LIVE) } }, _transferOp: op }, R.__opSink(op, id));
      let formed = true;
      if (press) { formed = await factOr(spawnedP, pr); ask(R, 'delete', id); fs.writeFileSync(pressed, ''); }   // r11121: the press once its far end started
      await pr;
      return { formed, st: ask(R, 'get', id).body, op, d };
    };
    const LOSTCUT = routes(anchored(FILES, "  if (!ended && (code === 255 || code === null)) return { status: 400, body: withNotes({ error: `the link to that machine was lost: the copy of ${name} there may still finish or be removed by itself`, code: 'link_lost', params: { name } }) };\n", '', 'the lost link said'), 'lostcut'), LATECUT = routes(anchored(FILES, "  if (op && /^VS-COPY-PIECES$/m.test(head)) op.cancelRoad = 'pieces';   // (b): a Cancel that still lands came after its last look, never «in one piece»\n", '', 'pieces said'), 'latecut');
    const lost = await canned(LIVE, [], 255), lostDone = await canned(LIVE, ['VS-COPY-DONE'], 255), late = await canned(LIVE, ['VS-COPY-PIECES', 'VS-COPY-DONE'], 0, { press: true, delayS: 0.3 });
    const lostR = await canned(LOSTCUT, [], 255), lateR = await canned(LATECUT, ['VS-COPY-PIECES', 'VS-COPY-DONE'], 0, { press: true, delayS: 0.3 });
    const lateWords = speak('en', () => P.en.cancelEndWords(P.en.cancelEndOf({ ok: true, pressed: true, uncarried: !!late.st.cancelUncarried, road: late.st.cancelRoad }), 'big.bin'));
    const localRoad = async (R) => { const d = scene(), from = path.join(d, 'x.bin'), to = path.join(d, 'y.bin'); fs.writeFileSync(from, 'x'); const op = running(to);
      const P2 = { call: async (o, x, opt) => (o === 'copy' ? { success: true, pieces: true } : pool(W_LIVE).call(o, x, opt)) };
      await call(R.__doCopy, { src: from, dest: to }, { P: P2, op }); return op.cancelRoad || null; };
    const lr = await localRoad(LIVE), lrr = await localRoad(routes(anchored(FILES, ".then((cr) => { if (op && cr && cr.pieces) op.cancelRoad = 'pieces'; left = Number(cr && cr.leftOut) || 0; })", '', 'the worker\'s «pieces» read'), 'localcut'));
    if (!late.formed || !lateR.formed) notFormed('(m) a late press on a file in pieces', 'a far end never started');
    else ok(lost.st.status === 'error' && lost.st.code === 'link_lost' && /may still finish or be removed by itself/.test(String(lost.st.error)) && lostDone.st.status === 'done'
      && late.st.status === 'done' && late.st.cancelUncarried === true && late.st.cancelRoad === 'pieces' && /last piece had been read/.test(lateWords) && lr === 'pieces'
      && lostR.st.code === 'copy_unfinished' && lateR.st.cancelRoad !== 'pieces' && lrr !== 'pieces',
      `(m) a lost link said unknown («${lost.st.error}»), a done line before it landed; a late press on a file in pieces: «${lateWords}», on this machine too (road ${lr}) — RED (each cut, in a copy): «${lostR.st.error}», road ${lateR.st.cancelRoad || 'none'} / ${lrr || 'none'}`, JSON.stringify({ lost: lost.st, late: late.st }));
    // (n) 主开发 r9453 (c): THE MARK NEVER LEFT IN A PERSON'S FOLDER — a press whose mark lands only after the copy closed (a slow link): removed once
    // closed — RED (no removal after the close, in a copy): the hidden .vs-stop file stays beside the person's files
    let markSeq = 0;
    const markLate = async (R) => {
      const d = scene(), gate = path.join(d, 'go'), from = path.join(d, 'a.txt'), to = path.join(d, 'b.txt'), id = `tf-mark-${++markSeq}`; fs.writeFileSync(from, 'a\n');
      const m = farMachine(gate), r0 = m._run;
      // r11121: THE MARK LANDS ONLY ONCE THE COPY's CHILD HAS CLOSED (its fact, never a 400 ms guess); its removal is read as asked or not
      let wroteR = null, rmAsked = null; const wroteP = new Promise((r) => { wroteR = r; });
      m._run = async (h, cmd) => {
        // the mark's write and its removal read raw (the release's) or in the builder's form (B-3972, 主开发 r12439 (1): «: > "$m"», «rm -f -- "$m"»)
        if ((/^: > /.test(cmd) || /; : > "\$m"' sh /.test(cmd)) && /\.vs-stop-/.test(cmd)) { await m.closedP; const w = await r0(h, cmd); wroteR(); return w; }
        if ((/^rm -f -- /.test(cmd) || /; rm -f -- "\$m"' sh /.test(cmd)) && /\.vs-stop-/.test(cmd)) { rmAsked = r0(h, cmd); return rmAsked; }
        return r0(h, cmd);
      };
      const op = running(to); R.__transferOps.set(id, op);
      const pr = R.__doCopy({ body: { src: from, dest: to, host: 'm1' }, query: {}, headers: {}, socket: {}, app: { locals: { getRemoteFs: () => m, safeFs: pool(W_LIVE) } }, _transferOp: op }, R.__opSink(op, id));
      if (!(await factOr(m.spawnedP, pr))) return { formed: false };
      ask(R, 'delete', id); fs.writeFileSync(gate, ''); await pr;
      if (!(await factOr(wroteP, new Promise(() => { })))) return { formed: false };   // the mark written (after the close)
      await turns(); if (rmAsked) await rmAsked.catch(() => { });   // its removal: asked on the route's own chain, then awaited — or not asked
      return { formed: true, left: fs.readdirSync(d).filter((x) => x.startsWith('.vs-stop-')), landed: fs.existsSync(to) };
    };
    const ml = await markLate(LIVE), mlr = await markLate(routes(anchored(FILES, "  child.once('close', () => { closed = true; if (markSent) markSent.finally(() => promised(() => R.fs._run(R.host, RC.remoteCommand(`${dec('m', 1)}; ${atHome('m')}; rm -f -- \"$m\"`, [mark]))).catch(() => { })); });\n", "  child.once('close', () => { closed = true; });\n", 'the mark removed after the close'), 'markcut'));
    if (!ml.formed || !mlr.formed) notFormed('(n) a mark that lands after the copy closed', 'the far copy never started, or its mark was never written');
    else ok(ml.landed && ml.left.length === 0 && mlr.left.length === 1,
      `(n) a mark that lands after the copy closed is removed (${ml.left.length} left) — RED (no removal, in a copy): ${mlr.left.join(', ') || 'none'} left in the person's folder`);
    // (o) 主开发 r9453 (d): A PIPE in a folder and at the top is made again as what it is, never opened — never a hang; a Replace whose source is a pipe
    // refused by name — RED (cp without -R, in a copy): the pipe is OPENED, waits for a writer (the leg gives it one), comes out a regular file
    const { spawnSync } = require('node:child_process');
    const fifoCopy = async (R, tag) => {
      const d = scene(), from = path.join(d, 'tree'), to = path.join(d, 'tree-copy'), pipes = [path.join(from, 'pipe'), path.join(d, 'top-pipe')];
      fs.mkdirSync(from); fs.writeFileSync(path.join(from, 'a.txt'), 'a\n'); for (const q of pipes) spawnSync('mkfifo', [q]);
      let fed = 0; const feeder = setInterval(() => { for (const q of pipes) { try { fs.closeSync(fs.openSync(q, fs.constants.O_WRONLY | fs.constants.O_NONBLOCK)); fed++; } catch { } } }, 1500);   // only a reader that OPENED a pipe meets a writer
      const t0 = Date.now();
      const rt = await runFar(R.__scs({ from, to, rnd: `ca${tag}` })), rp = await runFar(R.__scs({ from: pipes[1], to: path.join(d, 'top-pipe-copy'), rnd: `cb${tag}` }));
      const jrr = await runFar(R.__scs({ from: pipes[1], to: path.join(d, 'a.txt'), rnd: `cc${tag}`, replace: 'a folder stands there' }));
      clearInterval(feeder);
      const kind = (q) => { try { const st = fs.lstatSync(q); return st.isFIFO() ? 'fifo' : st.isFile() ? 'file' : 'other'; } catch { return 'none'; } };
      return { rt, rp, rr: jrr, inner: kind(path.join(to, 'pipe')), top: kind(path.join(d, 'top-pipe-copy')), ms: Date.now() - t0, fed };
    };
    const fc = await fifoCopy(LIVE, '1'), fcr = await fifoCopy(routes(anchored(FILES, "cp -RP -- \"$p\" \"$S/\\${p#./}\"", "cp -P -- \"$p\" \"$S/\\${p#./}\"", 'the folder\'s specials made again'), 'fifocut'), '2');   // stale-pins: kept — the RED restores the tip's text
    ok(fc.rt.code === 0 && fc.inner === 'fifo' && fc.rp.code === 0 && fc.top === 'fifo' && fc.rr.code === 1 && /not a regular file/.test(fc.rr.err) && fc.fed === 0 && fcr.inner === 'file' && fcr.fed > 0,
      `(o) pipes made again as pipes (in a folder: ${fc.inner}, at the top: ${fc.top}), never opened (${fc.ms} ms), a Replace from a pipe refused by name — RED (cp without -R, in a copy): ${fcr.inner}, opened (fed ${fcr.fed})`, JSON.stringify({ rt: [fc.rt.code, fc.rt.err.slice(-120)], jrr: fc.rr.err.slice(-120) }));
    // (p) a dot that cannot be written ends the script (the round's should): the far sh started with SIGPIPE IGNORED (a non-interactive shell cannot
    // trap it then) and the hub's link gone mid-copy: the stage removed, nothing at the name — RED (the dots unchecked, in a copy): it takes the name
    const DOTSBLIND = routes(anchored(FILES, 'printf . || exit 1', 'printf .', 'the dots end the script', { count: 'any' }), 'dotsblind');
    const pipeGone = async (R, tag) => { const d = scene(), from = path.join(d, 'tree'), to = path.join(d, 'tree-copy'); filesOf(from, 12);
      const edge = edgeOf(d, 'staged', (c) => c.stdout.destroy());   // r11121: the reader ended AT «staged», before its first dot — never after 80 ms
      const r = await runFar(R.__scs({ from, to, rnd: `da${tag}`, stall: { label: edge.label, dir: edge.dir } }), { pipeIgnored: true, edge });
      return { r, stages: stageOf(d, 'tree-copy'), named: fs.existsSync(to) }; };
    const pg = await pipeGone(LIVE, '1'), pgr = await pipeGone(DOTSBLIND, '2');
    if (pg.r.formed === false || pgr.r.formed === false) notFormed('(p) SIGPIPE ignored, the link gone', 'a copy never stood at its edge «staged»');
    else ok(pg.r.code !== 0 && pg.stages.length === 0 && !pg.named && pgr.named,
      `(p) SIGPIPE ignored, the link gone: the next dot ends it (exit ${pg.r.code}), the stage removed, no name — RED (dots unchecked, in a copy): the copy took the name`);
    // (r) the far copy's answers as the row shows them (the round's should, lens three): a stop inside a file → cancel_in_file (cancelled, its bytes);
    // a name made meanwhile → 400 made_meanwhile, a name that stood → 409 exists; an earlier stage → its note names the FOLDER it stands in — RED (the
    // stop's line unread, in a copy): «did not finish»
    const stopA = await canned(LIVE, ['VS-COPY-STOP 0 1 1048576 4194304'], 4, { press: true, delayS: 0.3 }), stopR = await canned(routes(anchored(FILES, "  const st = /^VS-COPY-STOP (\\d+) (\\d+) (\\d+) (\\d+)$/m.exec(out);\n", '  const st = null;\n', 'the stop read'), 'stopcut'), ['VS-COPY-STOP 0 1 1048576 4194304'], 4, { press: true, delayS: 0.3 });
    const madeA = await canned(LIVE, [], 3, { errs: ['a name was made at /x/b.txt meanwhile: the copy was not put there'] }), existsA = await canned(LIVE, [], 3, { errs: ['exists'] });
    const leftA = await canned(LIVE, ['VS-COPY-LEFT b.txt.vs-partial-0123abcd', 'VS-COPY-DONE'], 0);
    const COPYREL = routes(anchored(FILES, "      const sc = await sameHostStagedCopy(R, { from, to, op, rnd });\n      return res.status(sc.status).json(sc.body);\n", '      return res.json(await R.fs.copy(R.host, from, to));\n', 'the release\'s copy to a new name there (one cp -rn at the name under the bound)'), 'copyrel');
    const relA = await canned(COPYREL, ['VS-COPY-STOP 0 1 1048576 4194304'], 4, { press: true, delayS: 0.3 });   // the route's own road: no far script, no stop it can read
    if (!stopA.formed || !stopR.formed) notFormed('(r) a stop inside a file', 'a far end never started');
    else ok(stopA.st.status === 'cancelled' && stopA.st.code === 'cancel_in_file' && stopA.st.params.bytes === 1048576 && madeA.st.code === 'made_meanwhile' && existsA.st.error === 'exists'
      && Array.isArray(leftA.st.notes) && leftA.st.notes[0].code === 'stage_left' && leftA.st.notes[0].dest === leftA.d && stopR.st.code === 'copy_unfinished' && relA.st.status === 'done' && relA.st.code !== 'cancel_in_file',
      `(r) the answers: a stop inside a file «${stopA.st.code}», made meanwhile «${madeA.st.code}», a name that stood «${existsA.st.error}», an earlier stage's note in its folder — RED (the stop unread, in a copy): «${stopR.st.code}»; RED (the release's cp -rn at the name, in a copy): «${relA.st.status}», the far script never asked`, JSON.stringify({ made: madeA.st, left: leftA.st.notes }));
    // (s) a copy INTO ITSELF on one ssh machine refused by name before anything is made (the round's should, lens two) — RED (the door cut, in a copy):
    // the stage is made inside the source and the copy fails
    const into = async (R) => { const d = scene(), from = path.join(d, 'proj'); filesOf(from, 2); const m = farMachine(path.join(d, 'go')); fs.writeFileSync(path.join(d, 'go'), '');
      const res = answer(); await R.__doCopy({ body: { src: from, dest: path.join(from, 'inner'), host: 'm1' }, query: {}, headers: {}, socket: {}, app: { locals: { getRemoteFs: () => m, safeFs: pool(W_LIVE) } } }, res);
      return { res, made: fs.readdirSync(from).length }; };
    const it = await into(LIVE), itr = await into(routes(anchored(FILES, "      { const no = sameHostDoor(from, to, false); if (no) return res.status(no.status).json(no.body); }   // a copy into itself refused by name before anything is made (the round's should)\n", '', 'the door'), 'doorcut'));
    ok(it.res.code === 400 && /into itself/.test(String(it.res.body && it.res.body.error)) && it.made === 2 && !/into itself/.test(String(itr.res.body && itr.res.body.error)),
      `(s) a copy into itself: «${it.res.body && it.res.body.error}», nothing made — RED (the door cut, in a copy): «${itr.res.body && itr.res.body.error}»`);
    // (h) a MOVE on one ssh machine (主开发 r9366 (2), the follow), the far script's move form: ON ONE DISK one rename; ACROSS DISKS (the suite's
    // seam xdev) the staged copy, the name taken at its end, THE SOURCE REMOVED ONLY AFTER IT — a stop mid-copy: the source whole, no stage, no
    // name; the copy done and its removal failing (a stand-in rm that refuses the source): BOTH stand, said (exit 6), never «moved»
    const shim = path.join(ROOT, 'rm-shim'), realRm = ['/bin/rm', '/usr/bin/rm'].find((x) => fs.existsSync(x)) || 'rm'; fs.mkdirSync(shim, { recursive: true });
    fs.writeFileSync(path.join(shim, 'rm'), `#!/bin/sh\nfor a in "$@"; do case "$a" in */stuck-src|*/stuck-src/*) echo "rm: cannot remove $a: Operation not permitted" >&2; exit 1;; esac; done\nexec ${realRm} "$@"\n`, { mode: 0o755 });
    const farMove = async (R, tag, { xdev = true, mark = false, folder = false, stuck = false, replace = '' } = {}) => {
      const d = scene(), from = path.join(d, stuck ? 'stuck-src' : 'src'), to = path.join(d, 'moved'), rnd = `fa${tag}`;
      let body = null;
      if (folder) { filesOf(from, 12); fs.mkdirSync(path.join(from, 'sub'), { recursive: true }); fs.writeFileSync(path.join(from, 'sub', 'deep.txt'), 'deep\n'); } else body = big(from, 512 * 1024);
      if (replace) fs.writeFileSync(to, 'the old file\n');
      const env = stuck ? { ...process.env, PATH: `${shim}:${process.env.PATH || '/usr/bin:/bin'}` } : null;
      const edge = mark ? edgeOf(d, folder ? 'staged' : 'bytes', () => fs.writeFileSync(path.join(d, `.vs-stop-${rnd}`), '')) : null;   // r11121: AT its edge
      const r = await runFar(R.__scs({ from, to, rnd, at: 1024, size: 32 * 1024, move: true, xdev, replace, ...(edge ? { stall: { label: edge.label, dir: edge.dir } } : {}) }), { env, edge });
      const same = (p) => body ? fs.existsSync(p) && fs.statSync(p).isFile() && Buffer.compare(fs.readFileSync(p), body) === 0 : fs.existsSync(path.join(p, 'sub', 'deep.txt')) && fs.readdirSync(p).length === 13;
      return { r, from, to, fromWhole: same(from), toWhole: same(to), fromThere: fs.existsSync(from), toThere: fs.existsSync(to), stages: stageOf(d, 'moved') };
    };
    const m1 = await farMove(LIVE, '1', { xdev: false }), m2 = await farMove(LIVE, '2'), m3 = await farMove(LIVE, '3', { mark: true }), m4 = await farMove(LIVE, '4', { folder: true });
    const m5 = await farMove(LIVE, '5', { folder: true, mark: true }), m6 = await farMove(LIVE, '6', { stuck: true }), m7 = await farMove(LIVE, '7', { replace: 'moved is a folder, not a file — nothing was replaced' });
    if (m3.r.formed === false || m5.r.formed === false) notFormed('(h) a move stopped mid-copy', 'a move never stood at its edge («bytes» or «staged»)');
    else ok(m1.r.code === 0 && /VS-MOVE-RENAMED/.test(m1.r.out) && m1.toWhole && !m1.fromThere
      && m2.r.code === 0 && /VS-COPY-DONE[\s\S]*VS-MOVE-SOURCE-GONE/.test(m2.r.out) && m2.toWhole && !m2.fromThere && m2.stages.length === 0
      && m3.r.code === 4 && m3.fromWhole && !m3.toThere && m3.stages.length === 0
      && m4.r.code === 0 && m4.toWhole && !m4.fromThere && m4.stages.length === 0
      && m5.r.code === 4 && m5.fromWhole && !m5.toThere && m5.stages.length === 0
      && m6.r.code === 6 && /VS-MOVE-SOURCE-LEFT/.test(m6.r.out) && m6.toWhole && m6.fromWhole
      && m7.r.code === 0 && m7.toWhole && !m7.fromThere,
      `(h) a move there: on one disk one rename; across disks a file and a folder carried whole, the source removed after; stopped mid-copy (a file, a folder): the source WHOLE, no stage, no name; a Replace across disks; the removal failing: BOTH stand, said (exit ${m6.r.code})`, JSON.stringify({ m1: m1.r.code, m3: [m3.r.code, m3.r.err.slice(-120)], m5: [m5.r.code, m5.r.err.slice(-120)], m6: [m6.r.code, m6.r.out.slice(-80), m6.r.err.slice(-120)] }));
    const SRCBLIND = routes(anchored(FILES, "if [ -e \"$F\" ] || [ -L \"$F\" ]; then say VS-MOVE-SOURCE-LEFT; exit 6; fi; ", '', 'the source removal looked at'), 'srcblind');
    const m3r = await farMove(FARDEAF, '8', { mark: true }), m6r = await farMove(SRCBLIND, '9', { stuck: true });
    if (m3r.r.formed === false) notFormed('(h) RED (no mark read between pieces)', 'the copy never stood at its edge «bytes»');
    else ok(m3r.r.code === 0 && m3r.toWhole && !m3r.fromThere && m6r.r.code === 0 && /VS-MOVE-SOURCE-GONE/.test(m6r.r.out) && m6r.fromWhole,
      `(h) RED (no mark read between pieces, in a copy): the move lands after the press and the source is gone; RED (the source's removal not looked at, in a copy): «gone» said while the source stands whole`);
    // (h2) a LINK moved across disks is moved AS THE LINK (the release's mv moved the link itself): a link to a file, to a folder, a dangling one —
    // each name a link to the same target, each source link gone, the targets untouched — RED (no link branch, in a copy): the link to a file
    // comes out a regular file, the others fail and their links stay
    const linkMove = async (R, tag) => {
      const d = scene(); fs.writeFileSync(path.join(d, 'target.txt'), 'the target\n'); fs.mkdirSync(path.join(d, 'tdir')); fs.writeFileSync(path.join(d, 'tdir', 'in.txt'), 'in\n');
      const out = {};
      for (const [k, n, to] of [['f', 'lsrc', 'target.txt'], ['d', 'lsrcd', 'tdir'], ['x', 'lsrcx', 'nowhere']]) {
        fs.symlinkSync(to, path.join(d, n));
        const r = await runFar(R.__scs({ from: path.join(d, n), to: path.join(d, `${n}-moved`), rnd: `ae${tag}${['f', 'd', 'x'].indexOf(k)}`, move: true, xdev: true }));
        out[k] = { code: r.code, link: isLink(path.join(d, `${n}-moved`)) && fs.readlinkSync(path.join(d, `${n}-moved`)) === to, srcGone: !isLink(path.join(d, n)), file: !isLink(path.join(d, `${n}-moved`)) && fs.existsSync(path.join(d, `${n}-moved`)) };
      }
      out.targets = fs.readFileSync(path.join(d, 'target.txt'), 'utf8') === 'the target\n' && fs.readdirSync(path.join(d, 'tdir')).join() === 'in.txt';
      return out;
    };
    const lmv = await linkMove(LIVE, '1'), lmvr = await linkMove(NOLINK, '2');
    ok(['f', 'd', 'x'].every((k) => lmv[k].code === 0 && lmv[k].link && lmv[k].srcGone) && lmv.targets && lmvr.f.file && lmvr.d.code !== 0 && !lmvr.d.srcGone && lmvr.x.code !== 0,
      `(h2) links moved across disks — to a file, to a folder, dangling: each name a link to the same target, each source link gone, the targets untouched — RED (no link branch, in a copy): a regular file, exit ${lmvr.d.code} (its link stays), exit ${lmvr.x.code}`, JSON.stringify(lmv));
    // (i) THE ROUTE (doMove, one ssh machine stood in as in (g)): a move to a new name there HOLDS its Cancel — RED (the release's mv -n under the
    // bound, in a copy): «Cancelled» at the press; and «both stand» reaches the row by name — RED (its answer cut, in a copy): «did not finish»
    const moveRoad = async (R, tag) => {
      const d = scene(), gate = path.join(d, 'go'), from = path.join(d, 'a.txt'), to = path.join(d, 'b.txt'); fs.writeFileSync(from, 'a file\n');
      const op = running(to), id = `tf-mv-${tag}`, m = farMachine(gate); R.__transferOps.set(id, op);
      const req = { body: { src: from, dest: to, host: 'm1' }, query: {}, headers: {}, socket: {}, app: { locals: { getRemoteFs: () => m, safeFs: pool(W_LIVE) } }, _transferOp: op };
      const p = R.__doMove(req, R.__opSink(op, id));
      const formed = await factOr(m.spawnedP, p);   // r11121: the press once the far move is started — its fact
      ask(R, 'delete', id); const during = ask(R, 'get', id).body.status;
      fs.writeFileSync(gate, ''); await p;
      return { formed, during, after: ask(R, 'get', id).body, moved: fs.existsSync(to) && !fs.existsSync(from) };
    };
    const MVREL = routes(anchored(anchored(FILES, TOPHOLD_MOVE, '', 'the move\'s hold from the branch\'s first line'), "      if (!(await deviceRoad(R))) { const stageRnd = require('crypto').randomBytes(6).toString('hex'); const sm = await sameHostStagedCopy(R, { from: remotePath(req.body.src), to, op, rnd: stageRnd, move: true }); return res.status(sm.status).json(sm.body); }\n", '', 'the ssh move carried'), 'mvrel');
    const mvl = await moveRoad(LIVE, 'a'), mvlr = await moveRoad(MVREL, 'r');
    const bothSay = async (R) => {
      const d = scene(), from = path.join(d, 'a.txt'), to = path.join(d, 'b.txt'); fs.writeFileSync(from, 'a file\n');
      const m = farMachine(path.join(d, 'go')); fs.writeFileSync(path.join(d, 'go'), '');
      m._spawn = () => spawn('sh', ['-c', 'echo VS-COPY-DONE; echo VS-MOVE-SOURCE-LEFT; exit 6'], { stdio: ['ignore', 'pipe', 'pipe'] });   // the far end as the leg (h) read it
      const res = answer(); await R.__doMove({ body: { src: from, dest: to, host: 'm1' }, query: {}, headers: {}, socket: {}, app: { locals: { getRemoteFs: () => m, safeFs: pool(W_LIVE) } } }, res);
      return res;
    };
    const BOTHCUT = routes(anchored(FILES, "  if (move && code === 6 && /^VS-MOVE-SOURCE-LEFT$/m.test(out)) return { status: 400, body: withNotes({ error: `${name} was copied to its new place, but its source could not be removed whole: both stand — what is left of it stays at ${from}`, code: 'move_source_left', params: { name, from } }) };\n", '', 'both standing said'), 'bothcut');
    const bs = await bothSay(LIVE), bsr = await bothSay(BOTHCUT);
    const bsWords = speak('en', () => P.en.fsErrorText(bs.body));
    if (!mvl.formed || !mvlr.formed) notFormed('(i) the route\'s move pressed once its far move started', 'a far move never started');
    else ok(mvl.during === 'running' && mvl.after.status === 'done' && mvl.moved && mvlr.during === 'cancelled' && mvlr.moved
      && bs.code === 400 && bs.body.code === 'move_source_left' && /both stand/.test(bsWords) && /a\.txt/.test(bsWords) && bsr.body && bsr.body.code === 'copy_unfinished',
      `(i) the route: a move there HOLDS its Cancel (the row «${mvl.during}» while it ran) — RED (the release's mv -n, in a copy): «${mvlr.during}» at the press; both standing said «${bsWords}» — RED (its answer cut, in a copy): «${bsr.body && bsr.body.error}»`, JSON.stringify({ mv: mvl.after, bs: bs.body }));
  }
} catch (e) { ok(false, `the suite itself failed: ${e && e.stack ? e.stack.split('\n').slice(0, 4).join(' · ') : e}`); }
finally {
  delete process.env.VIBESPACE_TEST_MERGE_PACE_MS; delete globalThis.localStorage;
  for (const p of pools) { try { p.close(); } catch { } }
  fs.rmSync(ROOT, { recursive: true, force: true });
}
report();