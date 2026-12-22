#!/usr/bin/env node
// test-transfer-cancel-children — the train end suite's TWO LEGS THAT START CHILDREN, moved VERBATIM out of test-transfer-cancel-end by
// 主开发 r13269 (THE SPLIT, AS MEASURED — the speed law r13177): scratch stamps read the end suite leg by leg; its one wait on a clock, (l8)
// (a)'s held child, ends at its fact (r13259 (2)); the rest still read over 9.0 s alone, so ⑰ and (l8) came here. FAST, in-process:
//   (l8) 主开发 r12956: (a) the carried road opens no-follow and non-blocking (a set-user source swapped for a pipe after the read, each
//      in a CHILD; the red's child ended at its fact, the kernel's wait word); (b) the two move roads across devices say the coded sentence;
//      (c) one sentence for one kind (moveMerge); (d) the merge with Replace refuses a special item before anything is replaced — through
//      the REAL route module (src/routes/files.js, a copy that keeps the real tree), the REAL worker, and the page's own words
//      (src/lib/file-explorer-ops.js bundled, read in English). Its part starts NO shell and no sync (主开发 r10887, as the end suite's
//      fast part): its check counts every child it starts, from before the route module loads. 主开发 r13480: (c) refused BEFORE anything
//      moves (the source whole, its red the split); (d1) the first pass leaves out what the copy leaves out; (B) a pipe as the copy's own
//      source refused on the worker; (d2) a stop's count says the files, never the sockets left out — each with its red
//   ⑰ 主开发 r12904 / r12905 / r12910 / r12900: the shared walk src/tree-copy.js (the device agent's copy acts, the plugin's move) against the
//      release's own call in a child, the hazard trees, the release's calls ending a child. Its (b) runs the cured roads in THIS process: a
//      revert of any of them to the recursive call ENDS this suite on a hazard tree with no assert line — no «ALL PASS» and no «FAILED» line
//      is that red (r13014 C5). r13079: its parity leg PROBES the runtime's class in a child — Node 22's own recursive copy makes
//      every folder with the default mode, Node 24's carries the source's, the walk carries it on every runtime — and judges by it
//   主开发 r10824: a scene that did not form is NOT FORMED by name and counted in the closing line — never a pass, never a breach
// Run: node scripts/test-transfer-cancel-children.mjs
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
// 主开发 r10887: THE FAST PART STARTS NO SHELL, SO NO WHOLE-FILE-SYSTEM SYNC (the far script's tree sync, a bare sync: they make every other
// writer of a disk wait) — every child process started in this process is counted by its program, from before the route module loads; the
// closing check reads the count of shells and syncs: nought (a shell: sh, bash, dash, zsh, ksh, busybox, or any start through a shell —
// exec, or a shell option; a sync: the sync program). Every other child is SAID with its program, its first arguments and the line that
// started it (the page's bundler is esbuild's own service). The
// per-file syncs here are the product's own worker's (a copy lands synced), on the few files the suite itself makes: they stay
const CP = require('node:child_process'), started = [], SHELL_OR_SYNC = /^(sh|bash|dash|zsh|ksh|busybox|sync)$/;
for (const k of ['spawn', 'execFile', 'exec', 'spawnSync', 'execFileSync', 'execSync', 'fork']) {
  const f = CP[k];
  CP[k] = function (cmd, ...rest) {
    const args = Array.isArray(rest[0]) ? rest[0] : [], opts = (Array.isArray(rest[0]) ? rest[1] : rest[0]) || {}, prog = String(cmd).split(/[\\/]/).pop();
    const where = (String(new Error().stack).split('\n').slice(2).find((l) => !/\(node:|at node:/.test(l)) || '').trim().replace(REPO + '/', '');
    started.push({ k, prog, args: args.slice(0, 2).map((a) => String(a).replace(REPO + '/', '').slice(0, 60)), shell: k === 'exec' || k === 'execSync' || !!(opts && typeof opts === 'object' && opts.shell) || SHELL_OR_SYNC.test(prog), where });
    return f.call(this, cmd, ...rest);
  };
}
// 主开发 r10824: A SCENE THAT DID NOT FORM is said BY NAME (a skip line, which the gate counts on the suite's row) and COUNTED in the
// suite's closing line («ALL PASS (n, k NOT FORMED: …)»): never a pass, never a breach
const unformed = [];
const { ok, report } = checker({ log: (l) => console.log(unformed.length && /^\n(?:ALL PASS \(\d+|\d+ FAILED \(\d+ passed)\)$/.test(l) ? `${l.slice(0, -1)}, ${unformed.length} NOT FORMED: ${unformed.join('; ')})` : l) });
const notFormed = (tag, why) => { unformed.push(tag); console.log(`  - SKIP — NOT FORMED: ${tag}: ${why}`); };
const MC = mutantCopies('transfer-cancel-children', REPO);
const ROOT = scratch('transfer-cancel-children'); fs.mkdirSync(ROOT, { recursive: true });
{ const kind = fs.statfsSync(ROOT).type; console.log(`  (the scene ${ROOT}: its file system's kind 0x${kind.toString(16)}${kind === 0x01021994 ? ', a memory file system (tmpfs)' : ''} — a fact for the log; it decides nothing)`); }   // 主开发 r10887
const readRel = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const FILES_REL = 'src/routes/files.js', FILES = readRel(FILES_REL);
const SFW_REL = 'src/safe-fs-worker.js', SFW = readRel(SFW_REL);
const routes = (text, tag) => require(MC.write(FILES_REL, text + '\nmodule.exports.__doCopy = doCopy; module.exports.__doMove = doMove; module.exports.__opSink = opSink; module.exports.__transferOps = transferOps; module.exports.__mergeStopped = mergeStopped; module.exports.__scs = stagedCopyBuilt; module.exports.__SF = SYNC_FILE; module.exports.__ST = SYNC_TREE;   // the suite\'s own handles (this copy only)\n', tag));
const worker = (text, tag) => require(MC.write(SFW_REL, text, tag, text === SFW ? { same: true } : {}));
const LIVE = routes(FILES, 'live'), W_LIVE = worker(SFW, 'w-live');
const pool = (W) => ({ call: async (op, x) => W.runOp(op, x).result });
const answer = () => ({ code: 200, body: null, status(c) { this.code = c; return this; }, json(o) { this.body = o; return this; } });
const call = async (fn, body, { W = W_LIVE, P = null, op = null } = {}) => { const res = answer(); try { await fn({ body, query: {}, headers: {}, socket: {}, app: { locals: { getRemoteFs: () => null, safeFs: P || pool(W) } }, ...(op ? { _transferOp: op } : {}) }, res); } catch (e) { res.threw = e.message; } return res; };
const running = (dest) => ({ done: 0, total: 0, status: 'running', error: null, dest, cancel: null });
let seq = 0;
const scene = () => { const d = path.join(ROOT, `s-${++seq}`); fs.mkdirSync(d, { recursive: true }); return d; };
// 主开发 r13079 / r13259: THE RUNTIME's CLASS, PROBED ONCE IN A CHILD, never read from a version number — the runtime's own synchronous recursive
// copy of a 0750 and a 0700 folder lands them 750 and 700 (the CARRYING class: Node 24, measured) or with the default mode a fresh folder gets
// here (the DEFAULT class: Node 22, measured by r13079 — its recursive copy makes every folder with the default mode); a third answer is red
// by name (⑰). ⑰'s T3 judges its release oracle by it (the same probe as test-transfer-cancel-end's, whose (l5) judges by it); the walk
// keeps a folder's source mode on every runtime (the law)
const RUNTIME = (() => {
  const DEF = (() => { const p = path.join(scene(), 'fresh'); fs.mkdirSync(p); return (fs.statSync(p).mode & 0o7777).toString(8); })();
  const d = scene(), src = path.join(d, 'probe'), dest = path.join(d, 'probe-copy'); fs.mkdirSync(path.join(src, 'p750'), { recursive: true }); fs.mkdirSync(path.join(src, 'p700')); fs.chmodSync(path.join(src, 'p750'), 0o750); fs.chmodSync(path.join(src, 'p700'), 0o700);
  const js = path.join(d, 'probe.cjs'); fs.writeFileSync(js, "const fs = require('fs'); try { fs.cpSync(process.argv[2], process.argv[3], { recursive: true }); console.log('landed'); } catch (e) { console.log('refused ' + (e && e.code)); }\n");
  const r = require('node:child_process').spawnSync(process.execPath, [js, src, dest], { cwd: d, encoding: 'utf8', timeout: 20000, stdio: ['ignore', 'pipe', 'pipe'] }), out = String(r.stdout || '').trim();
  const said = out === 'landed' ? null : r.signal ? `ENDED by ${r.signal}` : out || `exit ${r.status}`;
  let m = null; try { m = ['p750', 'p700'].map((n) => (fs.statSync(path.join(dest, n)).mode & 0o7777).toString(8)); } catch { }
  return { DEF, cls: !said && m && m[0] === '750' && m[1] === '700' ? 'carrying' : !said && m && m[0] === DEF && m[1] === DEF ? 'default' : 'unknown', said, m };
})();
/** a fact read on the disk: polled every 5 ms until it holds — stopped by the caller once it raced (never left polling) */
const looking = (fn) => { let stop = false; const p = new Promise((r) => { const look = () => { if (stop) return; if (fn()) r(); else setTimeout(look, 5); }; look(); }); p.stop = () => { stop = true; }; return p; };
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

try {
  const PAGE_FILE = await bundle();
  const P = { en: await inLang(PAGE_FILE, 'en') };   // (l8) reads the page's words in English
  console.log('(l8) 主开发 r12956 (moved from test-transfer-cancel-end ⑮ by 主开发 r13269): the carried road\'s open, the move roads\' coded sentence, one sentence for one kind, the merge\'s refusal before anything is replaced');
  {
    const SEAM = (text) => text + '\nmodule.exports.__stageCopy = stageCopy;   // the suite\'s handle on the stage (this copy only)\n';
    // (l8) 主开发 r12956: (a) THE OPEN ITSELF — a set-user source swapped after the walk's read for a PIPE: the carried road opens no-follow and
    // non-blocking, so the identity check refuses it at once «it was no longer there» — RED (the open blocking, a copy): the worker is HELD on
    // the pipe (each in a CHILD, the red ended by its bound). (b) THE TWO MOVE ROADS SAY THE CODED SENTENCE — a move across devices to a new
    // name of a folder holding a socket two levels down (with its row), and a socket moved with Replace onto a file across devices (moveOver's
    // stage): the person reads «nothing landed in …: <the item's path>: it is a socket, a pipe or a device, which cannot be copied» — RED (the
    // two roads unwrapped, copies): the raw line with a base name. (c) ONE SENTENCE FOR ONE KIND — a folder holding a socket moved with
    // Replace onto a standing folder across devices (moveMerge): the same why — RED (its old refusal, a copy): «it could not be copied». (d)
    // 主开发 r13111 (A): A COPY WITH REPLACE LEAVES A SPECIAL ITEM OUT AND SAYS IT — onto a standing folder, of a source holding a socket and a
    // file that stands there: the copy completes, the standing file REPLACED, the socket left out, the note `left_out` with the count — RED
    // (the train form's refusal in its first pass, a copy): nothing landed, the standing file unchanged
    { const CPA = require('node:child_process'), NODE8 = process.version;
      const tipFile = MC.write(SFW_REL, SEAM(SFW), 'w-l8-tip');
      const blockFile = MC.write(SFW_REL, SEAM(anchored(SFW, " | (fs.constants.O_NONBLOCK || 0)); }", "); }", 'the open blocking')), 'w-l8-block');   // stale-pins: kept — the RED: an open that waits on a pipe
      // 主开发 r13259 (2): THE HELD CHILD IS ENDED AT ITS FACT, never by a clock alone (the bound held the suite 8 s) — the red's child is HELD
      // when its main thread waits in the pipe's open, read from the kernel (/proc/<its pid>/wchan names the fifo's open: a non-blocking open
      // never waits there, so the tip's child is never taken for held); the suite then ends its own child. The bound of 8 s stays for a
      // machine where that is not read (no /proc): there the red is held to its bound, as before
      const OPEN_WAIT = /^(fifo_open|wait_for_partner)$/, wchanOf = (pid) => { try { return fs.readFileSync(`/proc/${pid}/wchan`, 'utf8').trim(); } catch { return ''; } };
      const pipeSwap = (file) => new Promise((resolve) => { const d = scene(), src = path.join(d, 'p.bin'), dest = path.join(d, 'p-copy.bin'); fs.writeFileSync(src, 'MINE'); fs.chmodSync(src, 0o4755); const js = path.join(d, 'swap.cjs');
        fs.writeFileSync(js, `const fs = require('fs'), cp = require('child_process'); const W = require(process.argv[2]); const src = process.argv[3]; try { W.__stageCopy(src, process.argv[4], 'tl8', true, { afterRead: (s) => { if (s !== src) return; fs.rmSync(src); cp.spawnSync('mkfifo', [src]); } }); console.log('landed'); } catch (e) { console.log('refused ' + (e && e.code)); }\n`);
        const ch = CPA.spawn(process.execPath, [js, file, src, dest], { cwd: d, stdio: ['ignore', 'pipe', 'pipe'] }); let out = '', at = '', how = '';
        ch.stdout.setEncoding('utf8'); ch.stdout.on('data', (b) => { out += b; }); ch.stderr.resume();
        const look = looking(() => OPEN_WAIT.test(at = wchanOf(ch.pid))), bound8 = setTimeout(() => { how = how || 'bound'; ch.kill('SIGTERM'); }, 8000);
        look.then(() => { how = how || 'fact'; ch.kill('SIGTERM'); });
        const end = (v) => { clearTimeout(bound8); look.stop(); resolve(v); };
        ch.on('error', (e) => end(`not run: ${e && e.code}`));
        ch.on('close', (code, sig) => end(sig ? (how === 'fact' ? `HELD — its open waited on the pipe (the kernel: ${at}), ended by the suite at that fact (${sig})` : `HELD — ended by its bound (${sig})`) : out.trim() || `exit ${code}`)); });
      const a8 = await pipeSwap(tipFile), a8r = await pipeSwap(blockFile);
      ok(a8 === 'refused ENOENT' && /^HELD/.test(a8r), `(l8) (a) r12956, on Node ${NODE8}: a set-user source swapped for a pipe after the read is refused at once, ${a8.replace(/^refused /, '')} («it was no longer there») (the open no-follow and non-blocking, then the identity check) — RED (the open blocking, a copy, in a child): ${a8r}`);
      const wordsOf = (body) => speak('en', () => P.en.fsErrorText(body || {}));
      const listenAt = async (p) => { const srv = require('node:net').createServer(); await new Promise((res, rej) => { srv.once('error', rej); srv.listen(p, res); }); return srv; };
      const close = (srv) => new Promise((r) => srv.close(() => r()));
      let shm8 = null; try { if (fs.statSync('/dev/shm').dev !== fs.statSync(ROOT).dev) shm8 = fs.mkdtempSync('/dev/shm/vs-tce8-'); } catch { shm8 = null; }
      const W_UNWRAPPED = worker(anchored(anchored(SFW, "      if (cancel) { specialSaid(() => stageCopy(src, dest, tag, !overwrite, { cancel, piece }), src, shown || path.dirname(dest)); fs.rmSync(src", "      if (cancel) { stageCopy(src, dest, tag, !overwrite, { cancel, piece }); fs.rmSync(src", 'the move across devices unwrapped'), "  const part = specialSaid(() => stagePart(src, dest, t), src, shown || path.dirname(dest));", "  const part = stagePart(src, dest, t);", 'moveOver\'s stage unwrapped'), 'w-unwrapped');   // stale-pins: kept — the RED: the two move roads as they were
      const PRE_C = "if (found.at && o.plain && !o.keepSource && !same) throw kindNotCopied(found.at[0], found.at[1]); ";   // 主开发 r13480: the move's pre-pass (law (C))
      const W_OLDKIND = worker(anchored(anchored(SFW, "          else throw kindNotCopied(sp, sl);", "          else throw Object.assign(new Error('not a file or a link: it is not moved across disks'), { code: 'ENOTSUP' });", 'moveMerge\'s old refusal'), PRE_C, "if (found.at && o.plain && !o.keepSource && !same) throw Object.assign(new Error('not a file or a link: it is not moved across disks'), { code: 'ENOTSUP' }); ", 'the pre-pass\'s old refusal'), 'w-oldkind');   // stale-pins: kept — the RED: another code for the same kind (its walk and, r13480, its pre-pass)
      // 主开发 r13480, THE MUST's RED: the move WITHOUT its pre-pass — its walk in name order with a folder's files before its folders (the file
      // met before the socket by the scene itself): a.txt is put at its name and taken from the source, then the socket stops it — the source SPLIT
      const W_NOPRE = worker(anchored(anchored(SFW, PRE_C, '', 'the move\'s pre-pass'), "    for (const n of fs.readdirSync(s)) {\n      if (skip(s, n)) continue;", "    for (const n of fs.readdirSync(s).sort((x, y) => fs.lstatSync(path.join(s, x)).isDirectory() - fs.lstatSync(path.join(s, y)).isDirectory())) {\n      if (skip(s, n)) continue;", 'its walk: files first'), 'w-nopre');   // stale-pins: kept — the RED: the source split
      if (!shm8) notFormed('(l8) (b) and (c) the move roads across devices', '/dev/shm is absent here or not another file system than the scene\'s');
      else try {
        const moveNew = async (W, i) => { const top = path.join(shm8, `b${i}`), src = path.join(top, 'tree'); fs.mkdirSync(path.join(src, 'a', 'b'), { recursive: true }); fs.writeFileSync(path.join(src, 'f.txt'), 'f'); const srv = await listenAt(path.join(src, 'a', 'b', 's.sock'));
          try { const d = scene(), dest = path.join(d, 'moved'); const rc = await call(LIVE.__doMove, { src, dest }, { W, op: running(dest) }); return { code: rc.code, words: wordsOf(rc.body).split(d).join('<scene>') }; } finally { await close(srv); } };
        const moveOverSock = async (W, i) => { const top = path.join(shm8, `o${i}`); fs.mkdirSync(top); const src = path.join(top, 's.sock'); const srv = await listenAt(src);
          try { const d = scene(), dest = path.join(d, 'stands.txt'); fs.writeFileSync(dest, 'stood'); const rc = await call(LIVE.__doMove, { src, dest, overwrite: true }, { W, op: running(dest) }); return { code: rc.code, words: wordsOf(rc.body).split(d).join('<scene>'), stood: fs.readFileSync(dest, 'utf8') }; } finally { await close(srv); } };
        const moveMergeSock = async (W, i) => { const top = path.join(shm8, `m${i}`), src = path.join(top, 'tree'); fs.mkdirSync(path.join(src, 'a', 'b'), { recursive: true }); fs.writeFileSync(path.join(src, 'a.txt'), 'a'); const srv = await listenAt(path.join(src, 'a', 'b', 's.sock'));
          try { const d = scene(), dest = path.join(d, 'stands'); fs.mkdirSync(dest); fs.writeFileSync(path.join(dest, 'kept.txt'), 'k'); const rc = await call(LIVE.__doMove, { src, dest, overwrite: true }, { W, op: running(dest) }); return { code: rc.code, words: wordsOf(rc.body).split(d).join('<scene>'), srcWhole: fs.existsSync(path.join(src, 'a.txt')) && fs.existsSync(path.join(src, 'a', 'b', 's.sock')), landed: fs.readdirSync(dest).filter((x) => x !== 'kept.txt').sort() }; } finally { await close(srv); } };   // r13480: the source whole? what landed?
        const WHY8 = 'it is a socket, a pipe or a device, which cannot be copied';
        const b1 = await moveNew(W_LIVE, 0), b1r = await moveNew(W_UNWRAPPED, 1), b2 = await moveOverSock(W_LIVE, 2), b2r = await moveOverSock(W_UNWRAPPED, 3);
        ok(b1.code === 400 && b1.words.includes(path.join('a', 'b', 's.sock')) && b1.words.includes(WHY8) && b2.code === 400 && b2.words.includes('s.sock') && b2.words.includes(WHY8) && b2.stood === 'stood' && !b1r.words.includes(WHY8) && !b2r.words.includes(WHY8),
          `(l8) (b) r12956, on Node ${NODE8}: the move across devices to a new name says «${b1.words}»; moveOver's stage says «${b2.words}» (the standing file stays: ${b2.stood}) — RED (the two roads unwrapped, copies): «${b1r.words}» · «${b2r.words}»`, JSON.stringify({ b1, b1r, b2, b2r }));
        const c1 = await moveMergeSock(W_LIVE, 4), c1r = await moveMergeSock(W_OLDKIND, 5), c1n = await moveMergeSock(W_NOPRE, 6);
        ok(c1.code === 400 && c1.words.includes(WHY8) && c1.words.includes(path.join('a', 'b', 's.sock')) && c1.srcWhole && c1.landed.length === 0 && /it could not be copied/.test(c1r.words) && !c1n.srcWhole && c1n.landed.includes('a.txt'),
          `(l8) (c) r12956 / 主开发 r13480 (law (C), THE MUST), on Node ${NODE8}: a folder holding a socket moved with Replace onto a standing folder across devices is refused BEFORE anything moves — «${c1.words}», the source whole (a.txt and the socket stand: ${c1.srcWhole}), nothing landed (${JSON.stringify(c1.landed)}) — RED (moveMerge's old refusal, a copy): «${c1r.words}» — RED (the move without its pre-pass, a copy): «${c1n.words}», ${JSON.stringify(c1n.landed)} landed and a.txt gone from the source: the source SPLIT`, JSON.stringify({ c1, c1r, c1n }));
      } finally { try { fs.rmSync(shm8, { recursive: true, force: true }); } catch { } }
      const W_TRAIN8 = worker(anchored(anchored(anchored(SFW, "{ if (o.leaveOut && s !== src) { o.leaveOut.n++; continue; } throw kindNotCopied(s, l); }", "throw kindNotCopied(s, l);", 'the walk refuses the inner item'), "{ if (o.leaveOut && s !== src) { o.leaveOut.n++; continue; } throw kindNotCopied(s, lst); }", "throw kindNotCopied(s, lst);", 'the merge refuses it'), "if (found.at && (!o.leaveOut || found.at[0] === src)) throw", "if (found.at) throw", 'the first pass refuses it'), 'w-train8');   // stale-pins: kept — the RED: the train form's refusal
      const mergeSock = async (W) => { const d = scene(), src = path.join(d, 'tree'), dest = path.join(d, 'stands'); fs.mkdirSync(path.join(src, 'a', 'b'), { recursive: true }); fs.writeFileSync(path.join(src, 'f.txt'), 'NEW'); fs.mkdirSync(dest); fs.writeFileSync(path.join(dest, 'f.txt'), 'OLD');
        const srv = await listenAt(path.join(src, 'a', 'b', 's.sock'));
        try { const rc = await call(LIVE.__doCopy, { src, dest, overwrite: true }, { W, op: running(dest) }), body = rc.body || {}, note = Array.isArray(body.notes) ? body.notes.find((x) => x && x.code === 'left_out') : null; return { code: rc.code, note, words: note ? speak('en', () => P.en.fsNoteText(note)) : wordsOf(body).split(d).join('<scene>'), standing: fs.readFileSync(path.join(dest, 'f.txt'), 'utf8'), sock: fs.existsSync(path.join(dest, 'a', 'b', 's.sock')) }; } finally { await close(srv); } };
      const d1 = await mergeSock(W_LIVE), d1r = await mergeSock(W_TRAIN8);
      ok(d1.code === 200 && !!d1.note && d1.note.count === 1 && d1.standing === 'NEW' && !d1.sock && d1r.code === 400 && /^nothing landed in /.test(d1r.words) && d1r.standing === 'OLD',
        `(l8) (d) 主开发 r13111 (A), on Node ${NODE8}: a copy with Replace of a source holding a socket completes — «${d1.words}», the standing f.txt «${d1.standing}» (replaced), the socket left out — RED (the train form's refusal, a copy): «${d1r.words}» (f.txt «${d1r.standing}»)`, JSON.stringify({ d1, d1r }));
      // 主开发 r13480 (1), LAW (A) IN THE FIRST PASS: a copy with Replace of a folder holding a socket where the standing folder holds a FOLDER of
      // that name — the first pass leaves the socket out as the copy does (the flag from the copy alone): the copy completes, f.txt replaced, the
      // standing folder of that name kept, the note's count 1 — RED (the first pass without its leave-out, a copy): the whole copy refused «… is a
      // folder, not a file», f.txt unchanged
      const W_FIRSTPASS = worker(anchored(SFW, "    if (leaveOut && s !== src && !sl.isDirectory() && !sl.isFile() && !sl.isSymbolicLink()) continue;", '', 'the first pass\'s leave-out'), 'w-firstpass');   // stale-pins: kept — the RED
      const firstPass = async (W) => { const d = scene(), src = path.join(d, 'tree'), dest = path.join(d, 'stands'); fs.mkdirSync(src); fs.writeFileSync(path.join(src, 'f.txt'), 'NEW'); fs.mkdirSync(path.join(dest, 'x'), { recursive: true }); fs.writeFileSync(path.join(dest, 'x', 'in.txt'), 'in'); fs.writeFileSync(path.join(dest, 'f.txt'), 'OLD');
        const srv = await listenAt(path.join(src, 'x'));
        try { const rc = await call(LIVE.__doCopy, { src, dest, overwrite: true }, { W, op: running(dest) }), body = rc.body || {}, note = Array.isArray(body.notes) ? body.notes.find((x) => x && x.code === 'left_out') : null; return { code: rc.code, note, words: wordsOf(body).split(d).join('<scene>'), f: fs.readFileSync(path.join(dest, 'f.txt'), 'utf8'), x: fs.lstatSync(path.join(dest, 'x')).isDirectory() && fs.existsSync(path.join(dest, 'x', 'in.txt')) }; } finally { await close(srv); } };
      const fp = await firstPass(W_LIVE), fpr = await firstPass(W_FIRSTPASS);
      ok(fp.code === 200 && !!fp.note && fp.note.count === 1 && fp.f === 'NEW' && fp.x && fpr.code === 400 && /is a folder, not a file/.test(fpr.words) && fpr.f === 'OLD',
        `(l8) (d1) 主开发 r13480 (1), law (A) in the first pass, on Node ${NODE8}: a copy with Replace of a folder holding a socket where a FOLDER of its name stands completes — f.txt «${fp.f}», the standing folder kept (${fp.x}), the note's count ${fp.note && fp.note.count} — RED (the first pass without its leave-out, a copy): «${fpr.words}», f.txt «${fpr.f}»`, JSON.stringify({ fp, fpr }));
      // 主开发 r13480 (2), LAW (B) ON THE WORKER: a pipe handed to the copy with Replace as its own source is refused by its code, the standing file
      // unchanged — RED (the copy without the guard in both places: its count's look and its walk's «not the source», a copy): it answers ok
      // having copied nothing (the pipe left out as an inner item would be)
      const W_NOB = worker(anchored(anchored(SFW, "if (found.at && (!o.leaveOut || found.at[0] === src)) throw kindNotCopied(found.at[0], found.at[1]);", "if (found.at && !o.leaveOut) throw kindNotCopied(found.at[0], found.at[1]);", 'the count\'s guard'), "{ if (o.leaveOut && s !== src) { o.leaveOut.n++; continue; } throw kindNotCopied(s, lst); }", "{ if (o.leaveOut) { o.leaveOut.n++; continue; } throw kindNotCopied(s, lst); }", 'the walk\'s guard'), 'w-nob');   // stale-pins: kept — the RED
      const topPipe = (W) => { const d = scene(), src = path.join(d, 'p'), dest = path.join(d, 'stands.txt'); fs.writeFileSync(dest, 'stood'); if (CPA.spawnSync('mkfifo', [src], { stdio: 'ignore' }).status !== 0) return { formed: false };
        let v = null, e = null; try { v = W.runOp('copy', { src, dest, overwrite: true, tag: 'tl8b' }).result; } catch (x) { e = x; }
        return { formed: true, code: e ? e.code || 'no code' : null, ok: !e && !!(v && v.success), leftOut: v ? v.leftOut : null, stood: fs.readFileSync(dest, 'utf8') }; };
      const tb = topPipe(W_LIVE), tbr = topPipe(W_NOB);
      if (!tb.formed || !tbr.formed) notFormed('(l8) (B) a pipe as the copy\'s own source', 'mkfifo could not make a pipe here');
      else ok(tb.code === 'ESPECIAL' && tb.stood === 'stood' && tbr.ok === true && tbr.stood === 'stood',
        `(l8) (B) 主开发 r13480 (2), law (B) on the worker, on Node ${NODE8}: a pipe handed to the copy with Replace as its own source is refused (${tb.code}), the standing file «${tb.stood}» — RED (the copy without the guard in its count's look and its walk, a copy): it answered ${tbr.ok ? 'ok' : 'not ok'} having copied nothing (left out ${tbr.leftOut}, the standing file «${tbr.stood}»)`, JSON.stringify({ tb, tbr }));
      // 主开发 r13480 (3), THE COUNT: a copy with Replace of a folder holding two files and two sockets, stopped after its first file (the press
      // planted in the suite's copy of the tip: the mark written once one file landed), says «landed 1 of 2» — M the files, never the sockets it
      // leaves out — RED (the count without its subtraction, a copy): «landed 1 of 4»
      const PRESS1 = (text) => anchored(text, "      else stageCopy(s, d, tag);\n      landed++;\n", "      else stageCopy(s, d, tag);\n      landed++;\n      if (o.cancel && landed === 1 && !fs.existsSync(o.cancel)) fs.writeFileSync(o.cancel, '');   // the suite's press, once one file landed\n", 'the press after the first file');
      const W_COUNT = worker(PRESS1(SFW), 'w-count'), W_COUNTR = worker(PRESS1(anchored(SFW, "return n - (o.leaveOut ? found.specials || 0 : 0);", 'return n;', 'the count\'s subtraction')), 'w-countr');   // stale-pins: kept — the press (both) and the RED
      const countStop = async (W) => { const d = scene(), src = path.join(d, 'tree'), dest = path.join(d, 'stands'), mark = path.join(d, 'mark'); fs.mkdirSync(src); fs.mkdirSync(dest); fs.writeFileSync(path.join(src, 'f1.txt'), '1'); fs.writeFileSync(path.join(src, 'f2.txt'), '2');
        const s1 = await listenAt(path.join(src, 's1.sock')), s2 = await listenAt(path.join(src, 's2.sock'));
        try { let e = null; try { W.runOp('copy', { src, dest, overwrite: true, tag: 'tl8n', cancel: mark }); } catch (x) { e = x; } return { stopped: !!e, message: e ? String(e.message).split(d).join('<scene>') : null, params: (e && e.params) || null }; } finally { await close(s1); await close(s2); } };
      const cs = await countStop(W_COUNT), csr = await countStop(W_COUNTR);
      ok(cs.stopped && !!cs.params && cs.params.landed === 1 && cs.params.total === 2 && !!csr.params && csr.params.total === 4,
        `(l8) (d2) 主开发 r13480 (3), the count, on Node ${NODE8}: a copy with Replace of a folder holding two files and two sockets, stopped after its first file, says «${cs.message}» (${cs.params && cs.params.landed} of ${cs.params && cs.params.total}: the files, never the sockets it leaves out) — RED (the count without its subtraction, a copy): «${csr.message}»`, JSON.stringify({ cs, csr }));
    }
    // 主开发 r10887 over (l8)'s part (as in test-transfer-cancel-end's fast part, where it ran): NO shell and NO sync — every child said
    const shells = started.filter((x) => x.shell), sayKid = (x) => `${x.k} ${x.prog}${x.args.length ? ` ${x.args.join(' ')}` : ''} (${x.where})`;
    ok(shells.length === 0, `(l8)'s part started ${shells.length} shell(s) or sync(s)${shells.length ? `: ${shells.map(sayKid).join(' · ')}` : ''} — no far script, no whole-file-system sync; its per-file syncs are the worker's own. Every other child, said: ${started.filter((x) => !x.shell).map(sayKid).join(' · ') || 'none'}`);
  }
  console.log('⑰ 主开发 r12904 / r12905 / r12910, the train form (links as written, r12900): NO PRODUCT ROAD HANDS A TREE TO NODE\'s SYNCHRONOUS RECURSIVE COPY — the worker\'s plain road, the device agent\'s copy acts, the plugin\'s move');
  {
    // (a) PARITY: THE SHARED WALK (src/tree-copy.js copyTree) against the release's own call — Node's SYNCHRONOUS recursive copy, run in a
    // CHILD (r13014 A4),
    // tree by tree: folders and their modes, files, links of every kind, a hard-link pair; a top that is ONE file and ONE link; a name that
    // stands at the target under each exist rule — kept (cp -rn), refused before anything is written over it, replaced (never written
    // through a link standing there). (b) THE HAZARD TREES (a link that names itself; a link to a target under a folder with no search
    // right) land through every cured act, the links as links. (c) THE RELEASE's THREE CALLS (the worker's plain road, the agent's two
    // copy acts, the plugin's move: Node's synchronous recursive copy) each END a CHILD process on each hazard tree on a Node with the
    // fault — said NOT FORMED by name where it does not end, never a silent pass. The Node version in every line. r13014 C5: (b) runs the
    // cured roads in the suite's OWN process — a revert of any of them to the recursive call would END THIS SUITE with no assert line (the
    // missing «ALL PASS» / «FAILED» line is that red). (d) the three facts the unit leans on (r13014 B1, B2, B3), each ONE call of the
    // release's form in a child
    const NODE = process.version, TC = require(path.join(REPO, 'src/tree-copy.js')), CPX = require('node:child_process');
    const AGENTD = fs.readFileSync(path.join(REPO, 'src/agentd/agentd.js'), 'utf8'), PLUGINS = fs.readFileSync(path.join(REPO, 'src/server/plugin-install.js'), 'utf8');
    const notFormed17 = (tag, why) => console.log(`  - SKIP — NOT FORMED: ${tag}: ${why}`);
    const listOf = (top, marks = {}) => { const out = []; const norm = (t) => Object.entries(marks).reduce((x, [k, m]) => x.split(m).join(`<${k}>`), t);
      const walk = (p, rel) => { let st; try { st = fs.lstatSync(p); } catch { out.push(`${rel || '.'} nothing`); return; } const kind = st.isSymbolicLink() ? 'link' : st.isDirectory() ? 'folder' : st.isFile() ? 'file' : 'other';
        out.push(`${rel || '.'} ${kind}${kind === 'link' ? ` → ${norm(fs.readlinkSync(p))}` : ` ${(st.mode & 0o7777).toString(8)}`}${kind === 'file' ? ` ${fs.readFileSync(p, 'utf8').slice(0, 16)}` : ''}`);
        if (kind === 'folder') for (const n of fs.readdirSync(p).sort()) walk(path.join(p, n), rel ? `${rel}/${n}` : n); };
      walk(top, ''); return out; };
    const kinds = (top) => { fs.mkdirSync(path.join(top, 'd', 'e'), { recursive: true }); fs.writeFileSync(path.join(top, 'f'), 'f-bytes'); fs.chmodSync(path.join(top, 'f'), 0o640); fs.writeFileSync(path.join(top, 'd', 'x'), 'x-bytes');
      fs.chmodSync(path.join(top, 'd'), 0o750); fs.symlinkSync('d', path.join(top, 'rl-d')); fs.symlinkSync(path.join(top, 'd'), path.join(top, 'al-d')); fs.symlinkSync('f', path.join(top, 'rl-f'));
      fs.symlinkSync('nowhere', path.join(top, 'dangling')); fs.symlinkSync(path.join('..', 'out.txt'), path.join(top, 'leaves')); fs.writeFileSync(path.join(top, 'h1'), 'h'); fs.linkSync(path.join(top, 'h1'), path.join(top, 'h2')); };
    const standing = (dest, exist) => { fs.mkdirSync(path.join(dest, 'd'), { recursive: true }); fs.writeFileSync(path.join(dest, 'f'), 'STOOD'); fs.writeFileSync(path.join(dest, 'only'), 'only'); fs.writeFileSync(path.join(path.dirname(dest), 'aside.txt'), 'aside');
      if (exist === 'replace') fs.symlinkSync(path.join(path.dirname(dest), 'aside.txt'), path.join(dest, 'rl-f')); };   // a LINK standing at a name: only under 'replace' (Node's own copy keeps or replaces a standing link by its version)
    // (a) r12910 T3: PARITY WITH THE RELEASE's OWN CALL — Node's synchronous recursive copy with each user's options, run in a CHILD on
    // trees WITHOUT the hazard links (there it returns), against the shared walk under the same exist rule, kind by kind: folders and their
    // modes, files, links of every kind, a hard-link pair, a top that is one file or one link, a name that stands (kept, refused, replaced);
    // THE BITS TREE (set-user, set-group with and without group execute, an empty set-user file) and a LINK TO A FOLDER standing where the
    // source has a folder are NAMED rows, printed beside each other — where the walk differs from the release's call, the line says so
    const RULES = { keep: ['{ recursive: true, force: false, errorOnExist: false }', 'written'], refuse: ['{ recursive: true, force: false, errorOnExist: true }', 'written'], replace: ['{ recursive: true, verbatimSymlinks: true }', 'written'] };   // the train: every link as written (r12900); the release's call wrote keep's and refuse's resolved
    const bitsTree = (top) => { fs.mkdirSync(top); for (const [n, m] of [['u4755', 0o4755], ['g2755', 0o2755], ['g2644', 0o2644]]) { fs.writeFileSync(path.join(top, n), n); fs.chmodSync(path.join(top, n), m); } fs.writeFileSync(path.join(top, 'e4755'), ''); fs.chmodSync(path.join(top, 'e4755'), 0o4755); };
    const linkDirStands = (dest) => { const away = path.join(path.dirname(dest), 'elsewhere'); fs.mkdirSync(away); fs.mkdirSync(dest); fs.symlinkSync(away, path.join(dest, 'd')); };
    const releaseCall = (opts, src, dest, d) => { const js = path.join(d, 'release.cjs'); fs.writeFileSync(js, `const fs = require('fs'); try { fs.cpSync(process.argv[2], process.argv[3], ${opts}); console.log('landed'); } catch (e) { console.log('refused ' + (e && e.code)); }\n`);
      const r = CPX.spawnSync('sh', ['-c', 'ulimit -c 0; exec "$0" "$@"', process.execPath, js, src, dest], { cwd: d, encoding: 'utf8', timeout: 20000, stdio: ['ignore', 'pipe', 'pipe'] });
      const said = r.signal ? `ENDED by ${r.signal}` : r.status === 134 ? 'ENDED, exit 134' : String(r.stdout || '').trim(); return said === 'landed' ? null : said.replace(/^refused /, ''); };
    // 主开发 r13079 (a): THE RUNTIME's CLASS, PROBED IN A CHILD, never read from a version number — the runtime's own synchronous recursive
    // copy of a tree holding a 0750 folder and a 0700 folder lands them 750 and 700 (the CARRYING class: Node 24, measured) or with the
    // default mode a fresh folder gets here (the DEFAULT class: Node 22, measured by r13079 — its recursive copy makes every folder with the
    // default mode, whatever its source's); a third answer is red by name. The walk carries a folder's source mode on every runtime (the
    // law: one result whatever the runtime); on a hub with Node 22 that is a change from the release, for the better (r13079 1: a private
    // folder no longer widened to the default, a group-writable one keeps its right)
    const DEF = RUNTIME.DEF, CLASS = RUNTIME;   // r13259: the one probe, made at the suite's start (its line said here, as before)
    ok(CLASS.cls !== 'unknown', `⑰ r13079 (a), on Node ${NODE}: the runtime's class, PROBED in a child (its own recursive copy of a 0750 and a 0700 folder) — ${CLASS.cls === 'unknown' ? `A THIRD ANSWER: ${CLASS.said || 'landed'} ${JSON.stringify(CLASS.m)}` : `the ${CLASS.cls.toUpperCase()} class: they landed ${CLASS.m.join(' and ')}`} (a fresh folder here: ${DEF})`, JSON.stringify(CLASS));
    const DEFCLASS = CLASS.cls === 'default';
    const build = (shape, exist, d) => { const src = path.join(d, 'tree'); fs.writeFileSync(path.join(d, 'out.txt'), 'o');
      if (shape === 'file') fs.writeFileSync(src, 'one-file'); else if (shape === 'link') { fs.writeFileSync(path.join(d, 'target'), 't'); fs.symlinkSync('target', src); } else if (shape === 'bits') bitsTree(src); else kinds(src);
      const dest = path.join(d, 'copy'); if (shape === 'standing') standing(dest, exist); if (shape === 'link-dir-stands') linkDirStands(dest); return { src, dest }; };
    const runOne = (shape, exist, how, T = TC) => { const d = scene(), { src, dest } = build(shape, exist, d); let err = null;
      if (how === 'walk') { try { T.copyTree(src, dest, { exist, links: RULES[exist][1] }); } catch (e) { err = (e && e.code) || 'failed'; } } else err = releaseCall(RULES[exist][0], src, dest, d);
      const list = err && exist === 'refuse' && shape === 'standing' ? listOf(path.join(dest, 'f'), { src, scene: d }) : listOf(dest, { src, scene: d });
      const through = shape === 'link-dir-stands' ? listOf(path.join(d, 'elsewhere'), { src, scene: d }) : null;   // what the folder a standing link names holds after the copy (written through it?)
      return { err, list, through, src: listOf(src, { src, scene: d }), aside: !fs.existsSync(path.join(d, 'aside.txt')) || fs.readFileSync(path.join(d, 'aside.txt'), 'utf8') === 'aside' }; };
    const SHAPES = ['tree', 'file', 'link', 'standing', 'bits', 'link-dir-stands'], NAMED = new Set(['bits', 'link-dir-stands']), P17 = [];
    for (const shape of SHAPES) for (const exist of Object.keys(RULES)) { const w = runOne(shape, exist, 'walk'), r = runOne(shape, exist, 'release'); const nl = (l) => l.filter((x) => !/ link → /.test(x)); P17.push({ shape, exist, w, r, same: w.err === r.err && JSON.stringify(nl(w.list)) === JSON.stringify(nl(r.list)), links: { walk: w.list.filter((x) => / link → /.test(x)), release: r.list.filter((x) => / link → /.test(x)) } }); }
    const isNamed = (x) => NAMED.has(x.shape) || (x.shape === 'standing' && x.exist === 'replace');   // a LINK standing at a replaced name: Node 24's synchronous copy answers EEXIST where the walk replaces it (the plugin's move goes into a fresh path, never a standing name)
    // r13079 (b): ON A RUNTIME OF THE DEFAULT CLASS THE TREE ROWS are judged with BOTH facts asserted (never skipped): every line but a
    // folder's mode the release's call's line; every folder of the walk its SOURCE's mode; every folder of the release's call the default
    // mode — and they are printed as NAMED, both sides whole. On the carrying class the leg is what it was (the same, line for line)
    const isTreeRow = (x) => DEFCLASS && x.shape === 'tree';
    const judged = P17.filter((x) => !isNamed(x) && !isTreeRow(x)), named = P17.filter(isNamed), treeRows = P17.filter(isTreeRow);
    const folderOf = (list) => Object.fromEntries((list || []).map((l) => l.match(/^(.*) folder (\d+)$/)).filter(Boolean).map((m) => [m[1], m[2]])), nonFolder = (list) => (list || []).filter((l) => !/ folder \d+$/.test(l) && !/ link → /.test(l));   // the train: link lines are judged by (m) and printed as LINKS (as written here, r12900)
    const treeRowRight = (x) => { const wf = folderOf(x.w.list), rf = folderOf(x.r.list), sf = folderOf(x.w.src);
      return !x.w.err && !x.r.err && JSON.stringify(nonFolder(x.w.list)) === JSON.stringify(nonFolder(x.r.list)) && JSON.stringify(Object.keys(wf).sort()) === JSON.stringify(Object.keys(rf).sort()) && Object.keys(wf).length > 0 && Object.keys(wf).every((k) => wf[k] === sf[k] && rf[k] === DEF); };
    const treeJudge = (x) => (DEFCLASS ? treeRowRight(x) : x.same);
    ok(judged.every((x) => x.same) && treeRows.length === (DEFCLASS ? 3 : 0) && treeRows.every(treeRowRight) && P17.every((x) => x.w.aside), `⑰ (a) r12910 T3, on Node ${NODE} (the ${CLASS.cls} class): the shared walk lands what the release's own call lands (in a child), every line but the links (as written here, r12900 — the release's links printed) — ${judged.map((x) => `${x.shape}/${x.exist}: ${x.same ? 'the same' : `DIFFERS (the walk ${x.w.err || 'landed'} · the release ${x.r.err || 'landed'})`}`).join(' · ')}${DEFCLASS ? ` · THE TREE ROWS by r13079 (b), printed NAMED below: every line but a folder's mode (and a link's target) the same, every folder of the walk its SOURCE's mode, every folder of the release's call the default ${DEF} — ${treeRows.map((x) => `${x.shape}/${x.exist}: ${treeRowRight(x) ? 'so' : 'NOT SO'}`).join(' · ')}` : ''}; a link standing at a replaced name is never written through`, JSON.stringify(judged.filter((x) => !x.same).concat(treeRows.filter((x) => !treeRowRight(x)))));
    for (const x of treeRows) console.log(`    NAMED ${NODE} ${x.shape}/${x.exist} (r13079: the default class): the walk ${JSON.stringify(x.w.list)} · the release's call ${JSON.stringify(x.r.list)} · the source's folders ${JSON.stringify(folderOf(x.w.src))}`);
    // r13079 (d): A RED CONTROL for the tree rows' judgment — a copy of the walk that makes its folders with the default mode (no mode given
    // after its items) fails it on BOTH classes: on the carrying class a folder differs from the release's, on the default class from its source's
    const TC_DEFMODE = require(MC.write('src/tree-copy.js', anchored(fs.readFileSync(path.join(REPO, 'src/tree-copy.js'), 'utf8'), "if (!at) { fs.mkdirSync(d, { mode: 0o700 }); modes.push([d, l.mode & 0o7777]); out.folders++; }", "if (!at) { fs.mkdirSync(d); out.folders++; }", 'folders made with the default mode'), 'tc-defmode'));   // stale-pins: kept — the RED
    const ctl = Object.keys(RULES).map((exist) => { const r = P17.find((y) => y.shape === 'tree' && y.exist === exist).r, w = runOne('tree', exist, 'walk', TC_DEFMODE); const nlx = (l) => l.filter((y) => !/ link → /.test(y)); return { shape: 'tree', exist, w, r, same: w.err === r.err && JSON.stringify(nlx(w.list)) === JSON.stringify(nlx(r.list)) }; });
    ok(ctl.every((x) => !treeJudge(x)), `⑰ r13079 (d) RED CONTROL, on Node ${NODE} (the ${CLASS.cls} class): a copy of the walk that makes its folders with the default mode fails the tree rows' judgment — ${ctl.map((x) => `tree/${x.exist}: ${treeJudge(x) ? 'PASSES (no red)' : 'fails'}`).join(' · ')}`, JSON.stringify(ctl.map((x) => x.w.list)));
    for (const x of judged.filter((y) => y.links.walk.length && JSON.stringify(y.links.walk) !== JSON.stringify(y.links.release))) console.log(`    LINKS ${NODE} ${x.shape}/${x.exist}: the walk ${JSON.stringify(x.links.walk)} · the release's call ${JSON.stringify(x.links.release)}`);
    for (const x of named) console.log(`    NAMED ${NODE} ${x.shape}/${x.exist}: the walk ${x.w.err ? `refused ${x.w.err}` : JSON.stringify(x.w.list)} · the release's call ${x.r.err ? `refused ${x.r.err}` : JSON.stringify(x.r.list)}${x.through ? ` · the folder the standing link names, after the walk ${JSON.stringify(x.w.through)}, after the release's call ${JSON.stringify(x.r.through)}` : ''}${x.same ? ' — the same' : ' — DIFFERS'}`);
    // r13014 C2: THE WALK's SIDE OF EACH NAMED ROW, asserted (its count alone could not go red) — the bits tree: each file's mode as the copy
    // of its bytes leaves it on a hub without privilege (the kernel takes the set-user bit, and the set-group bit with group execute, from a
    // file such a login writes: u4755 → 755, g2755 → 755; g2644 and an empty e4755 keep theirs); a LINK to a folder standing where the source
    // has a folder: refused ERR_FS_CP_DIR_TO_NON_DIR, the folder it names untouched; a link standing at a replaced name: replaced by the
    // source's link, never written through
    const ROOTED = typeof process.getuid === 'function' && process.getuid() === 0, BITS_W = ['e4755 file 4755 ', 'g2644 file 2644 g2644', 'g2755 file 755 g2755', 'u4755 file 755 u4755'];
    const walkSide = (x) => x.shape === 'bits' ? !x.w.err && (ROOTED || BITS_W.every((l) => x.w.list.includes(l)))
      : x.shape === 'link-dir-stands' ? x.w.err === 'ERR_FS_CP_DIR_TO_NON_DIR' && Array.isArray(x.w.through) && x.w.through.length === 1 && /^\. folder \d+$/.test(x.w.through[0])
        : !x.w.err && x.w.list.includes('rl-f link → f') && x.w.aside;
    ok(named.length === 7 && named.every(walkSide), `⑰ (a) r13014 C2, on Node ${NODE}: the walk's side of each NAMED row (printed whole above) — the bits tree ${ROOTED ? '(a privileged run: the modes not judged) ' : ''}u4755 → 755, g2755 → 755, g2644 and an empty e4755 kept; a link to a folder standing where the source has a folder refused ERR_FS_CP_DIR_TO_NON_DIR, the folder it names untouched; a link standing at a replaced name replaced, never written through — ${named.filter((x) => !walkSide(x)).map((x) => `${x.shape}/${x.exist}: ${x.w.err || JSON.stringify(x.w.list)}`).join(' · ') || `${named.length} of ${named.length}`}`, JSON.stringify(named.filter((x) => !walkSide(x)).map((x) => ({ shape: x.shape, exist: x.exist, w: x.w }))));
    const keptStood = P17.find((x) => x.shape === 'standing' && x.exist === 'keep'), refusedStood = P17.find((x) => x.shape === 'standing' && x.exist === 'refuse'), replacedStood = P17.find((x) => x.shape === 'standing' && x.exist === 'replace');
    const has = (list, re) => list.some((l) => re.test(l));
    ok(has(keptStood.w.list, /^f file \d+ STOOD$/) && has(keptStood.w.list, /^only file \d+ only$/) && refusedStood.w.err === 'ERR_FS_CP_EEXIST' && refusedStood.w.list.length === 1 && /^\. file \d+ STOOD$/.test(refusedStood.w.list[0]) && has(replacedStood.w.list, /^only file \d+ only$/) && has(replacedStood.w.list, /^f file 640 f-bytes/) && replacedStood.w.list.includes('rl-f link → f'),
      `⑰ (a) the three exist rules on a name that stands: kept (${keptStood.w.list.filter((l) => /^(f|only) /.test(l)).join(', ')}), refused before anything is written over it (${refusedStood.w.err}: ${refusedStood.w.list.join(', ')}), replaced (${replacedStood.w.list.filter((l) => /^(f|rl-f|only) /.test(l)).join(', ')}) — what stood beside it stays under every rule`);
    // r12910 T1: A TARGET UNDER A LINK THAT NAMES THE SOURCE — refused by identity before anything is made — RED (the text check alone, a
    // copy): the walk reads the folder it has just made and nests folders inside the source until the name is too long
    const TCSRC = fs.readFileSync(path.join(REPO, 'src/tree-copy.js'), 'utf8');
    const TC_TEXT = require(MC.write('src/tree-copy.js', anchored(TCSRC, "  if (top.isDirectory()) {", "  if (false) {", 'the identity checks cut (the number and the real path)'), 'tc-text'));   // stale-pins: kept — the RED: the path's text alone
    const intoSelf = (T) => { const d = scene(), src = path.join(d, 'src'); fs.mkdirSync(path.join(src, 'inner'), { recursive: true }); fs.writeFileSync(path.join(src, 'f'), 'f'); fs.symlinkSync(src, path.join(d, 'ln'));
      let err = null; try { T.copyTree(src, path.join(d, 'ln', 'inner', 'copy'), { exist: 'keep' }); } catch (e) { err = (e && e.code) || 'failed'; }
      const nest = fs.existsSync(path.join(src, 'inner', 'copy', 'inner')); CPX.spawnSync('rm', ['-rf', '--', path.join(src, 'inner', 'copy')], { stdio: 'ignore' });   // the red's nest: a deep tree, removed by rm (no name too long for it)
      return { err, nest, made: fs.readdirSync(path.join(src, 'inner')).length }; };
    const t1 = intoSelf(TC), t1r = intoSelf(TC_TEXT);
    ok(t1.err === 'ERR_FS_CP_EINVAL' && !t1.nest && t1r.nest, `⑰ r12910 T1: a target under a link that names the source is refused by identity (${t1.err}), nothing made — RED (the text check alone, a copy): a nest of folders inside the source (${t1r.err})`, JSON.stringify({ t1, t1r }));
    // 主开发 r13014 A4 (the train): A TARGET THROUGH A LINK INTO A SUBFOLDER OF THE SOURCE — the link stands OUTSIDE the source and names its
    // folder `inner`; the number compare meets only `inner`, never the source itself; the REAL PATH of the deepest standing ancestor lies inside
    // the source: refused ERR_FS_CP_EINVAL before anything is made — RED (the number compare alone, a copy): a nest of folders inside the source
    const TC_IDONLY = require(MC.write('src/tree-copy.js', anchored(TCSRC, "    if (deepest !== null) {", "    if (false) {", 'the real-path compare cut'), 'tc-idonly'));   // stale-pins: kept — the RED: the number compare alone
    const intoSub = (T) => { const d = scene(), src = path.join(d, 'src'); fs.mkdirSync(path.join(src, 'inner'), { recursive: true }); fs.writeFileSync(path.join(src, 'f'), 'f'); fs.symlinkSync(path.join(src, 'inner'), path.join(d, 'ln'));
      let err = null; try { T.copyTree(src, path.join(d, 'ln', 'copy'), { exist: 'keep' }); } catch (e) { err = (e && e.code) || 'failed'; }
      const made = fs.existsSync(path.join(src, 'inner', 'copy')), nest = fs.existsSync(path.join(src, 'inner', 'copy', 'inner')); CPX.spawnSync('rm', ['-rf', '--', path.join(src, 'inner', 'copy')], { stdio: 'ignore' });   // the red's nest, removed by rm
      return { err, made, nest }; };
    const s1 = intoSub(TC), s1r = intoSub(TC_IDONLY);
    ok(s1.err === 'ERR_FS_CP_EINVAL' && !s1.made && s1r.nest, `⑰ r13014 A4 (the train): a target through a link into a SUBFOLDER of the source is refused by the real path (${s1.err}), nothing made — RED (the number compare alone, a copy): a nest of folders inside the source (${s1r.err})`, JSON.stringify({ s1, s1r }));
    // r12910 T2: THE TOP ITEM A PIPE OR A SOCKET is refused by its code, nothing made — RED (no such refusal, a copy): «ok», nothing copied
    const TC_OK = require(MC.write('src/tree-copy.js', anchored(TCSRC, "  if (top.isFIFO() || top.isSocket() || top.isBlockDevice() || top.isCharacterDevice()) throw", "  if (false) throw", 'the top refusal cut'), 'tc-ok'));   // stale-pins: kept — the RED: a copy that copies nothing answers ok
    const topSpecial = async (T, kind) => { const d = scene(), src = path.join(d, kind === 'pipe' ? 'p' : 's.sock'), dest = path.join(d, 'copy'); let srv = null;
      if (kind === 'pipe') { const r = CPX.spawnSync('mkfifo', [src], { stdio: 'ignore' }); if (r.status !== 0) return { formed: false }; }
      else { srv = require('node:net').createServer(); try { await new Promise((res, rej) => { srv.once('error', rej); srv.listen(src, res); }); } catch { return { formed: false }; } }
      try { let err = null, out = null; try { out = T.copyTree(src, dest, { exist: 'keep' }); } catch (e) { err = (e && e.code) || 'failed'; } return { formed: true, err, out, made: fs.existsSync(dest) }; }
      finally { if (srv) await new Promise((r) => srv.close(() => r())); } };
    const t2 = [await topSpecial(TC, 'pipe'), await topSpecial(TC, 'socket')], t2r = await topSpecial(TC_OK, 'pipe');
    if (!t2.every((x) => x.formed) || !t2r.formed) notFormed17('⑰ r12910 T2 a top pipe or socket', 'mkfifo or a socket could not be made here');
    else ok(t2[0].err === 'ERR_FS_CP_FIFO_PIPE' && t2[1].err === 'ERR_FS_CP_SOCKET' && t2.every((x) => !x.made) && !t2r.err && t2r.out && t2r.out.leftOut === 1, `⑰ r12910 T2: a top pipe is refused (${t2[0].err}), a top socket (${t2[1].err}), nothing made — RED (no such refusal, a copy): «ok», ${t2r.out && t2r.out.leftOut} left out, nothing copied`);
    // r13014 A3: A FOLDER IS NEVER WIDER THAN ITS SOURCE WHILE IT FILLS — copyTree makes each folder 0700 and gives the source's mode after its
    // items: a private folder (0700) read while its items land (a hook in the suite's own copy, before each file) and after a failure midway
    // (the hook's throw at its second file); a 0750 folder copied whole takes 0750 after — RED (the folder made with the default mode, a
    // copy): wider than the private source while it fills, and after the failure — NOT FORMED by name where the default mode is 700
    const A3_AT = "    } else { fs.copyFileSync(s, d, fs.constants.COPYFILE_EXCL); out.files++; }", A3_HOOK = "    } else { if (globalThis.__vsA3) globalThis.__vsA3(d); fs.copyFileSync(s, d, fs.constants.COPYFILE_EXCL); out.files++; }";
    const TC_A3 = require(MC.write('src/tree-copy.js', anchored(TCSRC, A3_AT, A3_HOOK, 'the suite\'s hook before each file'), 'tc-a3'));
    const TC_A3R = require(MC.write('src/tree-copy.js', anchored(anchored(TCSRC, A3_AT, A3_HOOK, 'the suite\'s hook before each file'), "fs.mkdirSync(d, { mode: 0o700 });", "fs.mkdirSync(d);", 'the default mode'), 'tc-a3r'));   // stale-pins: kept — the RED: a folder made with the default mode
    const a3 = (T, srcMode, failAt) => { const d = scene(), src = path.join(d, 'priv'), dest = path.join(d, 'copy'); fs.mkdirSync(src); for (const n of ['a', 'b', 'c']) fs.writeFileSync(path.join(src, n), n); fs.chmodSync(src, srcMode);
      const during = []; let k = 0; globalThis.__vsA3 = (p) => { during.push((fs.statSync(path.dirname(p)).mode & 0o777).toString(8)); if (++k === failAt) throw Object.assign(new Error('the suite\'s failure midway'), { code: 'EIO' }); };
      let err = null; try { T.copyTree(src, dest, { exist: 'refuse' }); } catch (e) { err = (e && e.code) || 'failed'; } finally { delete globalThis.__vsA3; }
      return { err, during: [...new Set(during)].join(','), after: (fs.statSync(dest).mode & 0o777).toString(8) }; };
    const a3f = a3(TC_A3, 0o700, 2), a3w = a3(TC_A3, 0o750, 0), a3r = a3(TC_A3R, 0o700, 2);
    ok(a3f.err === 'EIO' && a3f.during === '700' && a3f.after === '700' && !a3w.err && a3w.during === '700' && a3w.after === '750', `⑰ r13014 A3: a folder is never wider than its source while it fills — a private folder ${a3f.during} while its items land, ${a3f.after} after a failure midway (${a3f.err}); a 0750 folder ${a3w.during} while it fills, ${a3w.after} after`, JSON.stringify({ a3f, a3w }));
    if (a3r.during === '700') notFormed17('⑰ r13014 A3 RED (the default folder mode)', 'the default folder mode here is 700: that red cannot show');
    else ok(a3r.err === 'EIO' && a3r.after === a3r.during, `⑰ r13014 A3 RED (the folder made with the default mode, a copy): the private folder ${a3r.during} while it fills, ${a3r.after} after the failure — wider than its source`, JSON.stringify(a3r));
    // r13014 C1, BY 主开发 r13111 (THE LAW): AN ITEM OF A SPECIAL KIND INSIDE A FOLDER on every cured road. A COPY leaves it out and counts it
    // and the person is told (A): the worker's copy answers leftOut with its journal line, the device agent's copy act answers leftOut (its REAL
    // act on the agent's own worker thread). A PERSON's MOVE removes only what landed (C): this machine's move across disks (its rename refused
    // EXDEV in this process) and the device agent's move across drives (its real act; the rename refused EXDEV in the suite's copy) REFUSE,
    // nothing lands, the source stands whole with the item in it. The plugin's move (moveDir, EXDEV in this process) is NOT REACHED (r13113):
    // left out and counted, its journal line, the source removed — REDS (copies): the train form's worker refuses the copy; the agent's move
    // act without its refusal removes the source with the pipe
    const { Worker } = require('node:worker_threads');
    const AG_REL = 'src/agentd/agentd.js', AG_EXDEV = anchored(AGENTD, "    try { f.renameSync(m.path, to); } catch (e) {", "    try { throw Object.assign(new Error('the suite: another drive'), { code: 'EXDEV' }); } catch (e) {", 'the move\'s rename refused EXDEV');
    const AG_MOVE = MC.write(AG_REL, AG_EXDEV, 'ag-move'), AG_MOVE_R = MC.write(AG_REL, anchored(AG_EXDEV, "      if (leftOut) { const left = takeBack();", "      if (false) { const left = takeBack();", 'the move act\'s refusal cut'), 'ag-move-r');   // stale-pins: kept — the RED: the act leaves the item out and removes the source
    const agentAct = (file, action, p, to) => new Promise((res) => { const w = new Worker(file, { workerData: { role: 'agentd-worker' } }); const end = (x) => { w.terminate(); res(x); }; w.once('message', end); w.once('error', (e) => end({ error: (e && e.message) || 'failed' })); w.postMessage({ id: 1, action, path: p, to }); });
    const PI = require(MC.write('src/server/plugin-install.js', PLUGINS + '\nmodule.exports.__moveDir = moveDir;   // the suite\'s own handle\n', 'pi-move'));
    const exdevFor = (from) => { const rn = fs.renameSync, rp = fs.promises.rename, no = (a) => { if (path.resolve(String(a)) === from) throw Object.assign(new Error('the suite: another disk'), { code: 'EXDEV' }); };   // the worker's act renames in place, the plugin's move off the loop (B-574d)
      fs.renameSync = function (a, b) { no(a); return rn.apply(this, arguments); }; fs.promises.rename = async function (a, b) { no(a); return rp.apply(this, arguments); }; return () => { fs.renameSync = rn; fs.promises.rename = rp; }; };
    const warned = async (fn) => { const w0 = console.warn, said = []; console.warn = (...x) => said.push(x.join(' ')); try { return { out: await fn(), said }; } catch (e) { return { err: (e && e.code) || (e && e.message) || 'failed', said }; } finally { console.warn = w0; } };
    const W_TRAINC = worker(anchored(anchored(anchored(SFW, "{ if (o.leaveOut && s !== src) { o.leaveOut.n++; continue; } throw kindNotCopied(s, l); }", "throw kindNotCopied(s, l);", 'the walk refuses the inner item'), "{ if (o.leaveOut && s !== src) { o.leaveOut.n++; continue; } throw kindNotCopied(s, lst); }", "throw kindNotCopied(s, lst);", 'the merge refuses it'), "if (found.at && (!o.leaveOut || found.at[0] === src)) throw", "if (found.at) throw", 'the first pass refuses it'), 'w-trainc');   // stale-pins: kept — the RED: the train form's refusal
    const ROAD = {
      copy: (W) => (src, dest) => W.runOp('copy', { src, dest, overwrite: false, tag: 'tc1' }).result,
      move: (src, dest) => { const undo = exdevFor(src); try { return W_LIVE.runOp('move', { src, dest, overwrite: false, tag: 'tc1m' }).result; } finally { undo(); } },
      agentCopy: (src, dest) => agentAct(path.join(REPO, AG_REL), 'copy', src, dest),
      agentMove: (file) => (src, dest) => agentAct(file, 'move', src, dest),
      plugin: async (src, dest) => { const undo = exdevFor(src); try { await PI.__moveDir(src, dest); return 'returned'; } finally { undo(); } },   // r15331 (3): copied on the file pool's worker
    };
    const C1_ROADS = [
      ['the worker\'s copy', 'leave', false, ROAD.copy(W_LIVE)], ['this machine\'s move across disks', 'refuse', true, ROAD.move],
      ['the agent\'s copy (its act on its worker thread)', 'leave', false, ROAD.agentCopy], ['the agent\'s move across drives (its act on its worker thread)', 'refuse', true, ROAD.agentMove(AG_MOVE)],
      ['the plugin\'s move across disks (not reached, r13113)', 'leave', true, ROAD.plugin],
    ];
    const runC1 = async ([road, rule, isMove, go]) => { const d = scene(), src = path.join(d, 'tree'), dest = path.join(d, 'moved'), sp = path.join(src, 'in', 'p');
      fs.mkdirSync(path.join(src, 'in'), { recursive: true }); fs.writeFileSync(path.join(src, 'f'), 'f'); fs.writeFileSync(path.join(src, 'in', 'x'), 'x');
      if (CPX.spawnSync('mkfifo', [sp], { stdio: 'ignore' }).status !== 0) return { road, formed: false };
      const r = await warned(() => go(src, dest)); let pipe = 'left out'; try { fs.lstatSync(path.join(dest, 'in', 'p')); pipe = 'copied'; } catch { }
      const out = r.out && typeof r.out === 'object' && r.out.error ? null : r.out, answer = r.err ? `refused ${r.err}` : r.out && r.out.error ? `refused «${r.out.error}»` : JSON.stringify(out);
      return { road, rule, isMove, formed: true, answer, said: r.said.filter((l) => /ESPECIAL/.test(l)), landed: fs.existsSync(path.join(dest, 'f')) && fs.existsSync(path.join(dest, 'in', 'x')), anything: fs.existsSync(dest), pipe, source: fs.existsSync(sp) ? 'stands, the pipe in it' : fs.existsSync(src) ? 'stands WITHOUT the pipe' : 'removed (the pipe with it)' }; };
    const c1 = []; for (const r of C1_ROADS) c1.push(await runC1(r));
    const c1Right = (x) => x.rule === 'refuse' ? /^refused /.test(x.answer) && !x.anything && x.source === 'stands, the pipe in it'
      : x.landed && x.pipe === 'left out' && !/^refused/.test(x.answer) && (x.isMove ? x.source.startsWith('removed') : x.source === 'stands, the pipe in it') && (/"leftOut":1\b/.test(x.answer) || (x.said.length === 1 && / left out 1 item\(s\) of a kind it does not copy$/.test(x.said[0])));
    const c1r = [await runC1(['the worker\'s copy (RED: the train form\'s refusal)', 'leave', false, ROAD.copy(W_TRAINC)]), await runC1(['the agent\'s move (RED: its refusal cut)', 'refuse', true, ROAD.agentMove(AG_MOVE_R)])];
    if (!c1.every((x) => x.formed) || !c1r.every((x) => x.formed)) notFormed17('⑰ r13014 C1 an item of a special kind inside a folder', 'mkfifo could not make a pipe here');
    else ok(c1.every(c1Right) && c1r.every((x) => !c1Right(x)) && /^refused/.test(c1r[0].answer) && c1r[1].source.startsWith('removed'), `⑰ r13014 C1 by r13111 (the law), on Node ${NODE}: a pipe INSIDE a folder on every cured road — ${c1.map((x) => `${x.road}: answered ${x.answer}${x.said.length ? `, said «${x.said.join(' / ')}»` : ''}, ${x.rule === 'refuse' ? (x.anything ? 'SOMETHING LANDED' : 'nothing landed') : `the rest ${x.landed ? 'landed' : 'NOT landed'}, the pipe ${x.pipe}`}, the source ${x.source}`).join(' · ')} — REDS: ${c1r.map((x) => `${x.road}: answered ${x.answer}, the source ${x.source}`).join(' · ')}`, JSON.stringify({ c1, c1r }));
    // 主开发 r13909 (1), ROUND 310's SHOULD: THE REFUSED MOVE ACROSS DRIVES NAMES THE ITEM, AND NOTHING IT MADE STAYS — the device agent's move
    // act (its real act on its worker thread, the rename refused EXDEV in the suite's copy) of a folder holding a pipe at in/p, into a target
    // whose folder «deep» stands EMPTY and whose «er» does not: refused by ESPECIAL naming «in/p (a pipe)» with the count, the copy and the
    // folder «er» its walk made taken back, «deep» (it stood) still there, the source whole; the shared walk itself answers the item it met
    // (leftAt). A COPY THAT FAILS on the way (an unreadable file) takes back «er» too. REDS (copies): the agent's message without the item; the
    // walk without its record; the take-back of the made folders cut («er» stays); the take-back unbounded («deep», which stood, removed)
    { const AG_UNNAMED = MC.write(AG_REL, anchored(AG_EXDEV, "${leftAt ? `, the first ${leftAt.rel} (${leftAt.kind})` : ''}", '', 'the item unnamed'), 'ag-move-unnamed');   // stale-pins: kept — the RED: the count alone
      const AG_KEEPMADE = MC.write(AG_REL, anchored(AG_EXDEV, "if (made) for (let p = pt.dirname(pt.resolve(to)); ; p = pt.dirname(p))", "if (false) for (let p = pt.dirname(pt.resolve(to)); ; p = pt.dirname(p))", 'the made folders kept'), 'ag-move-keepmade');   // stale-pins: kept — the RED: «er» stays
      const AG_UNBOUND = MC.write(AG_REL, anchored(AG_EXDEV, "{ try { f.rmdirSync(p); } catch { break; } if (p === made) break; }", '{ try { f.rmdirSync(p); } catch { break; } }', 'the take-back unbounded'), 'ag-move-unbound');   // stale-pins: kept — the RED: «deep» removed
      const TC_NOREC = require(MC.write('src/tree-copy.js', anchored(TCSRC, "      if (!out.leftAt) out.leftAt = { rel: path.relative(a, s), kind: l.isFIFO() ? 'a pipe' : l.isSocket() ? 'a socket' : 'a device' };\n", '', 'the first item not recorded'), 'tc-norec'));   // stale-pins: kept — the RED: no leftAt
      const ITEM = path.join('in', 'p'), SAID = 'holds 1 item(s) that cannot be copied (a pipe, a socket or a device), the first ' + ITEM + ' (a pipe) — nothing was moved; ';
      const moveScene = async (file, locked = false) => { const d = scene(), src = path.join(d, 'tree'), deep = path.join(d, 'deep'), dest = path.join(deep, 'er', 'moved'), sp = path.join(src, 'in', 'p');
        fs.mkdirSync(path.join(src, 'in'), { recursive: true }); fs.mkdirSync(deep); fs.writeFileSync(path.join(src, 'f'), 'f'); fs.writeFileSync(path.join(src, 'in', 'x'), 'x');
        if (locked) { fs.writeFileSync(path.join(src, 'in', 'z'), 'z'); fs.chmodSync(path.join(src, 'in', 'z'), 0o000); }
        else if (CPX.spawnSync('mkfifo', [sp], { stdio: 'ignore' }).status !== 0) return { formed: false };
        const r = await agentAct(file, 'move', src, dest); if (locked) fs.chmodSync(path.join(src, 'in', 'z'), 0o644);
        return { formed: true, said: String((r && r.error) || JSON.stringify(r)), deep: fs.existsSync(deep), er: fs.existsSync(path.join(deep, 'er')), whole: fs.existsSync(path.join(src, 'f')) && fs.existsSync(path.join(src, 'in', 'x')) && (locked || fs.existsSync(sp)) }; };
      const named = (x) => x.said.includes(SAID), right = (x) => x.formed && named(x) && x.deep && !x.er && x.whole;
      const walkSays = (TCm) => { const d = scene(), src = path.join(d, 'tree'); fs.mkdirSync(path.join(src, 'in'), { recursive: true }); fs.writeFileSync(path.join(src, 'f'), 'f'); if (CPX.spawnSync('mkfifo', [path.join(src, 'in', 'p')], { stdio: 'ignore' }).status !== 0) return null; return TCm.copyTree(src, path.join(d, 'copy'), { exist: 'keep', links: 'written' }); };
      const m1 = await moveScene(AG_MOVE), m1u = await moveScene(AG_UNNAMED), m1k = await moveScene(AG_KEEPMADE), m1b = await moveScene(AG_UNBOUND), w1 = walkSays(TC), w1r = walkSays(TC_NOREC);
      const ROOTED_MD = typeof process.getuid === 'function' && process.getuid() === 0, m2 = ROOTED_MD ? null : await moveScene(AG_MOVE, true);
      if (![m1, m1u, m1k, m1b].every((x) => x.formed) || !w1 || !w1r) notFormed17('⑰ r13909 (1) the refused move across drives names its item', 'mkfifo could not make a pipe here');
      else ok(right(m1) && !!w1.leftAt && w1.leftAt.rel === ITEM && w1.leftAt.kind === 'a pipe' && w1.leftOut === 1 && !named(m1u) && m1u.whole && !w1r.leftAt && w1r.leftOut === 1 && m1k.er && m1k.deep && !m1b.deep,
        `⑰ r13909 (1), round 310, on Node ${NODE}: the device agent's move across drives of a folder holding a pipe is refused naming it — «${m1.said}»; the folder its walk made ${m1.er ? 'STAYS' : 'taken back'}, the one that stood ${m1.deep ? 'stands' : 'REMOVED'}, the source ${m1.whole ? 'whole' : 'NOT WHOLE'}; the shared walk answers ${JSON.stringify(w1.leftAt)} — RED (the item unnamed, a copy): «${m1u.said}» · RED (the walk's record cut): ${JSON.stringify(w1r.leftAt || null)} · RED (the made folders kept): «er» ${m1k.er ? 'stays' : 'gone'} · RED (the take-back unbounded): «deep» ${m1b.deep ? 'stands' : 'removed'}`, JSON.stringify({ m1, m1u, m1k, m1b, w1, w1r }));
      if (!m2) notFormed17('⑰ r13909 (1) a copy that fails takes back the folders it made', 'a privileged run reads an unreadable file');
      else ok(m2.said.startsWith('could not copy to the other drive (permission denied) — nothing was moved; ') && !m2.er && m2.deep && m2.whole,
        `⑰ r13909 (1), on Node ${NODE}: a move across drives whose copy fails on the way (an unreadable file) — «${m2.said}», the folder its walk made ${m2.er ? 'STAYS' : 'taken back'}, the one that stood ${m2.deep ? 'stands' : 'REMOVED'}`, JSON.stringify(m2));
    }
    // 主开发 r13111 (A) / r13113 3: THE HUB's REMOTE COPY CARRIES THE AGENT's COUNT — RemoteFs.copy on a machine served by its agent (the agent's
    // window a stand-in that answers { ok: true, leftOut: 2 }) answers the count to the route, which says it — RED (the train form's line, a
    // copy): the count dropped
    const RFS_SRC = fs.readFileSync(path.join(REPO, 'src/remote-fs.js'), 'utf8');
    const RFS_R = require(MC.write('src/remote-fs.js', anchored(RFS_SRC, "if (w) { const a = await w.fsCopy(from, to, { by: this._actBy }), left = Number(a && a.leftOut) || 0; return { success: true, ...(left ? { leftOut: left } : {}) }; }", "if (w) { await w.fsCopy(from, to, { by: this._actBy }); return { success: true }; }", 'the count dropped'), 'rfs-dropped'));   // stale-pins: kept — the RED: the train form's remote copy
    const rcopy = async (M) => { const r = new M.RemoteFs({}); r._win = async () => ({ fsCopy: async () => ({ ok: true, leftOut: 2 }) }); return r.copy('h', '/a', '/b'); };
    const rc1 = await rcopy(require(path.join(REPO, 'src/remote-fs.js'))), rc1r = await rcopy(RFS_R);
    const ROUTE_DEV = /\{ const rc = await R\.fs\.copy\(R\.host, from, to\), left = Number\(rc && rc\.leftOut\) \|\| 0; return res\.json\(\{ success: true, \.\.\.\(left \? \{ notes: \[leftOutNote\(name, left\)\] \} : \{\}\) \}\); \}/.test(FILES);
    ok(rc1.leftOut === 2 && rc1r.leftOut === undefined && ROUTE_DEV, `⑰ r13111 (A): the hub's remote copy on a machine served by its agent answers ${JSON.stringify(rc1)} and the copy route turns it into the person's note (its line ${ROUTE_DEV ? 'so' : 'NOT SO'}) — RED (the train form's line, a copy): ${JSON.stringify(rc1r)}`, JSON.stringify({ rc1, rc1r }));
    ok(/copy: \(m\) => \{ const r = require\('\.\.\/tree-copy\.js'\)\.copyTree\(m\.path, String\(m\.to\), \{ exist: 'keep', links: 'written' \}\);/.test(AGENTD) && /const r = require\('\.\.\/tree-copy\.js'\)\.copyTree\(m\.path, to, \{ exist: 'refuse', links: 'written' \}\); leftOut = r\.leftOut;/.test(AGENTD)
      && /const r = await pool\.call\('copy', \{ src: from, dest: to, overwrite: false \}, \{ timeoutMs: MOVE_MS \}\);/.test(PLUGINS) && !/copyTree\(/.test(PLUGINS) && !/fs\.cpSync\(/.test(AGENTD.split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n')) && !/fs\.cpSync\(/.test(PLUGINS.split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n')),
      '⑰ the device agent\'s copy (exist keep: cp -rn) and its move across drives (exist refuse), each link as written, call the shared walk; the plugin\'s move across disks calls the file pool\'s staged copy on its worker (r15331 (3)) — no fs.cpSync is left in either file');
    // 主开发 r15331 (3), THE LONG REMOVALS: the plugin's move across disks (its rename refused EXDEV in this process) is copied OFF this thread:
    // the call answers before anything has landed, the source standing until the copy is whole — RED (a copy with the walk back on the
    // caller's thread): every file of it is copied by THIS thread. And ONE MOVE A PLUGIN AT A TIME: a second removal of a plugin whose
    // folder is still being moved is refused 409 and takes nothing — RED (a copy without the hold): it is let in
    { const COPY_AT = "const r = await pool.call('copy', { src: from, dest: to, overwrite: false }, { timeoutMs: MOVE_MS });";
      const PI_R = require(MC.write('src/server/plugin-install.js', anchored(PLUGINS, COPY_AT, `const r = require(${JSON.stringify(path.join(REPO, 'src/tree-copy.js'))}).copyTree(from, to, { exist: 'replace', links: 'written' });`, 'the plugin\'s copy back on the caller\'s thread') + '\nmodule.exports.__moveDir = moveDir;\n', 'pi-onthread'));   // stale-pins: kept — the RED: the walk on the loop
      const atAnswer = async (M) => { const d = scene(), src = path.join(d, 'tree'), dest = path.join(d, 'moved'); fs.mkdirSync(path.join(src, 'in'), { recursive: true }); for (let i = 0; i < 20; i++) fs.writeFileSync(path.join(src, 'in', `f${i}`), 'x');
        const undo = exdevFor(src), cf = fs.copyFileSync; let here = 0; fs.copyFileSync = function () { here++; return cf.apply(this, arguments); }; try { const p = M.__moveDir(src, dest); const at = { landed: fs.existsSync(dest), source: fs.existsSync(src) }; await p; return { at, here, after: { landed: fs.existsSync(path.join(dest, 'in', 'f19')), source: fs.existsSync(src), left: fs.readdirSync(d).join() } }; } finally { fs.copyFileSync = cf; undo(); } };
      const o = await atAnswer(PI), oR = await atAnswer(PI_R);
      ok(!o.at.landed && o.at.source && o.after.landed && !o.after.source && o.after.left === 'moved' && o.here === 0 && oR.here === 20, `⑰ r15331 (3): the plugin's move across disks answers with ${o.at.landed ? 'EVERYTHING LANDED ALREADY' : 'nothing landed yet, the source standing'}, then ${o.after.left} alone, ${o.here} of its files copied by this thread — RED (the walk on the caller's thread, a copy): ${oR.here} of 20`, JSON.stringify({ o, oR }));
      const PI_H = require(MC.write('src/server/plugin-install.js', anchored(PLUGINS, 'if (moving.has(id)) throw httpErr(409,', 'if (false) throw httpErr(409,', 'the hold on a plugin being moved cut'), 'pi-nohold'));   // stale-pins: kept — the RED: a second act is let in
      const twice = async (M) => { const root = scene(), pdir = path.join(root, 'data', 'plugins', 'acme'); fs.mkdirSync(pdir, { recursive: true }); fs.writeFileSync(path.join(pdir, 'vibespace-plugin.json'), '{}');
        const inst = M.create({ rootDir: root, log: { log() { }, warn() { } } }), undo = exdevFor(pdir);
        try { const first = inst.trash('acme').then((to) => ({ to }), (e) => ({ err: (e && e.code) || (e && e.message) })), busy = inst.moving ? inst.moving('acme') : null; let second = null; try { await inst.trash('acme'); } catch (e) { second = e.status || e.code || 'failed'; } const f = await first; return { busy, second, landed: !!f.to && fs.existsSync(path.join(f.to, 'plugin', 'vibespace-plugin.json')), gone: !fs.existsSync(pdir), after: inst.moving('acme') }; } finally { undo(); } };
      const h = await twice(PI), hR = await twice(PI_H);
      ok(h.busy === true && h.second === 409 && h.landed && h.gone && h.after === false && hR.second !== 409, `⑰ r15331 (3): a second removal while a plugin's folder is on the move is refused ${h.second}, the first lands in the trash whole — RED (no hold, a copy): ${hR.second === null ? 'let in' : `«${hR.second}»`}`, JSON.stringify({ h, hR }));
    }
    // (b) THE HAZARD TREES through every cured act, in THIS process (no act hands a link to Node)
    const hazard = (top, which) => { fs.mkdirSync(top); fs.writeFileSync(path.join(top, 'f'), 'f'); if (which === 'self') fs.symlinkSync('self', path.join(top, 'self'));
      else { const blocked = path.join(path.dirname(top), 'blocked'); fs.mkdirSync(blocked); fs.writeFileSync(path.join(blocked, 'x'), 'x'); fs.chmodSync(blocked, 0o000); fs.symlinkSync(path.join('..', 'blocked', 'x'), path.join(top, 'under')); } };
    const reopen = (d) => { try { fs.chmodSync(path.join(d, 'blocked'), 0o700); } catch { } };
    const lands = (dest, which) => { try { const st = fs.lstatSync(path.join(dest, which === 'self' ? 'self' : 'under')); return st.isSymbolicLink() && fs.readFileSync(path.join(dest, 'f'), 'utf8') === 'f'; } catch { return false; } };
    const cured = [];
    for (const which of ['self', 'blocked']) {
      for (const [act, go] of [
        ['the worker\'s plain road', async (src, dest) => { W_LIVE.runOp('copy', { src, dest, overwrite: false, tag: 'tplain17' }); }],
        ['the worker\'s walk with a transfer row', async (src, dest, d) => { W_LIVE.runOp('copy', { src, dest, overwrite: false, tag: 'twalk17', cancel: path.join(d, 'mark17') }); }],
        ['the merge with Replace', async (src, dest) => { fs.mkdirSync(dest); W_LIVE.runOp('copy', { src, dest, overwrite: true, tag: 'tmerge17' }); }],
        ['the agent\'s copy (exist keep)', async (src, dest) => { TC.copyTree(src, dest, { exist: 'keep', links: 'written' }); }],
        ['the agent\'s move across drives (exist refuse)', async (src, dest) => { TC.copyTree(src, dest, { exist: 'refuse', links: 'written' }); }],
        ['the plugin\'s move across disks (the pool\'s copy)', async (src, dest) => { await ROAD.plugin(src, dest); }],
      ]) { const d = scene(), src = path.join(d, 'tree'), dest = path.join(d, 'copy'); hazard(src, which); let err = null; try { await go(src, dest, d); } catch (e) { err = (e && e.code) || (e && e.message) || 'failed'; } cured.push({ which, act, ok: !err && lands(dest, which), err }); reopen(d); }
    }
    ok(cured.every((x) => x.ok), `⑰ (b) on Node ${NODE}: the hazard trees (a link that names itself; a link under a folder with no search right) land through every cured act, the link a link — ${cured.filter((x) => !x.ok).map((x) => `${x.which} by ${x.act}: ${x.err || 'not landed'}`).join(' · ') || `${cured.length} of ${cured.length}`}`, JSON.stringify(cured.filter((x) => !x.ok)));
    // (c) THE RELEASE's THREE CALLS, each in a CHILD of its own (no core file), on each hazard tree
    const RELEASE_CALLS = [['the worker\'s plain road', '{ recursive: true }'], ['the agent\'s copy', '{ recursive: true, force: false, errorOnExist: false }'], ['the agent\'s move across drives', '{ recursive: true, force: false, errorOnExist: true }'], ['the plugin\'s move', '{ recursive: true, verbatimSymlinks: true }']];
    const inChild = (opts, which) => { const d = scene(), src = path.join(d, 'tree'); hazard(src, which); const js = path.join(d, 'call.cjs');
      fs.writeFileSync(js, `const fs = require('fs'); try { fs.cpSync(process.argv[2], process.argv[3], ${opts}); console.log('landed'); } catch (e) { console.log('refused ' + (e && e.code)); }\n`);
      const r = CPX.spawnSync('sh', ['-c', 'ulimit -c 0; exec "$0" "$@"', process.execPath, js, src, path.join(d, 'copy')], { cwd: d, encoding: 'utf8', timeout: 20000, stdio: ['ignore', 'pipe', 'pipe'] }); reopen(d);
      return { ended: !!r.signal || r.status === 134, said: r.signal ? `ENDED by ${r.signal}` : r.status === 134 ? 'ENDED, exit 134' : r.error ? `not run: ${r.error.code}` : String(r.stdout || '').trim() || `exit ${r.status}`, why: String(r.stderr || '').split('\n').find((l) => /filesystem error/.test(l)) || '' };
    };
    for (const which of ['self', 'blocked']) for (const [call, opts] of RELEASE_CALLS) {
      const r = inChild(opts, which);
      if (!r.ended) notFormed17(`⑰ (c) RED: the release's ${call} on the ${which === 'self' ? 'link that names itself' : 'link under a folder with no search right'}`, `on Node ${NODE} the child did not end (${r.said}): that red cannot show on this Node`);
      else ok(r.ended, `⑰ (c) RED, on Node ${NODE}: the release's ${call} (fs.cpSync ${opts}) on the ${which === 'self' ? 'link that names itself' : 'link under a folder with no search right'} — the child ${r.said}${r.why ? ` («${r.why.slice(0, 120)}»)` : ''}`);
    }
    // (d) 主开发 r13014 B: THREE FACTS THE UNIT LEANS ON, MEASURED — each ONE call of the release's form in a CHILD of its own (no core file),
    // Node's version printed, the result a leg. B1: a pipe and a socket INSIDE a folder under the release's synchronous recursive call (its
    // four options): left out with an ok (the unit's «left out, as the release left it»), or an error (then a move that removes its source
    // would remove what the release kept). B2: a target whose parent folder does not stand (two levels), under the agent's own options, a
    // file and a folder: the shared walk's result equals the release's. B3: the PROMISE form of the recursive copy (the plugin's install
    // copy, the WebDAV copy, the browser profile's clone, each with its own options) on the two hazard trees: an error or lands, never the
    // child's end
    const oneCall = (form, opts, a, b, d) => { const js = path.join(d, 'one.cjs');
      fs.writeFileSync(js, form === 'sync' ? `const fs = require('fs'); try { fs.cpSync(process.argv[2], process.argv[3], ${opts}); console.log('landed'); } catch (e) { console.log('refused ' + (e && e.code)); }\n`
        : `const fs = require('fs'), path = require('path'); fs.promises.cp(process.argv[2], process.argv[3], ${opts}).then(() => console.log('landed'), (e) => console.log('refused ' + (e && e.code)));\n`);
      const r = CPX.spawnSync('sh', ['-c', 'ulimit -c 0; exec "$0" "$@"', process.execPath, js, a, b], { cwd: d, encoding: 'utf8', timeout: 20000, stdio: ['ignore', 'pipe', 'pipe'] });
      return r.signal ? `ENDED by ${r.signal}` : r.status === 134 ? 'ENDED, exit 134' : r.error ? `not run: ${r.error.code}` : String(r.stdout || '').trim() || `exit ${r.status}`; };
    const innerSpecial = async (kind, run) => { const d = scene(), src = path.join(d, 'tree'), name = kind === 'pipe' ? 'p' : 's.sock', sp = path.join(src, 'in', name); let srv = null;
      fs.mkdirSync(path.join(src, 'in'), { recursive: true }); fs.writeFileSync(path.join(src, 'f'), 'f'); fs.writeFileSync(path.join(src, 'in', 'x'), 'x');
      if (kind === 'pipe') { if (CPX.spawnSync('mkfifo', [sp], { stdio: 'ignore' }).status !== 0) return { formed: false }; }
      else { srv = require('node:net').createServer(); try { await new Promise((res, rej) => { srv.once('error', rej); srv.listen(sp, res); }); } catch { return { formed: false }; } }
      try { const dest = path.join(d, 'copy'), said = run(src, dest, d); let special = 'left out'; try { const st = fs.lstatSync(path.join(dest, 'in', name)); special = st.isFIFO() ? 'copied as a pipe' : st.isSocket() ? 'copied as a socket' : 'copied as another kind'; } catch { }
        return { formed: true, said, special, rest: fs.existsSync(path.join(dest, 'f')) && fs.existsSync(path.join(dest, 'in', 'x')) ? 'landed' : 'NOT all landed', source: fs.existsSync(sp) ? 'stands' : 'GONE' }; }
      finally { if (srv) await new Promise((r) => srv.close(() => r())); } };
    const b1 = [];
    for (const kind of ['pipe', 'socket']) for (const [call, opts] of RELEASE_CALLS) b1.push({ kind, call, ...(await innerSpecial(kind, (src, dest, d) => oneCall('sync', opts, src, dest, d))) });
    if (!b1.every((x) => x.formed)) notFormed17('⑰ (d) r13014 B1 a pipe and a socket inside a folder', 'mkfifo or a socket could not be made here');
    else ok(b1.every((x) => x.said === 'landed' && x.special === 'left out' && x.rest === 'landed'), `⑰ (d) r13014 B1, on Node ${NODE}: a pipe and a socket INSIDE a folder under the release's synchronous recursive call — ${b1.map((x) => `the ${x.kind} by ${x.call}: ${x.said}, the ${x.kind} ${x.special}, the rest ${x.rest}`).join(' · ')}`, JSON.stringify(b1));
    const b2 = [];
    for (const shape of ['file', 'folder']) for (const exist of ['keep', 'refuse']) {
      const one = (how) => { const d = scene(), src = path.join(d, shape === 'file' ? 'kept.txt' : 'tree'), dest = path.join(d, 'gone', 'deeper', shape === 'file' ? 'kept.txt' : 'tree');
        if (shape === 'file') fs.writeFileSync(src, 'kept'); else { fs.mkdirSync(src); fs.writeFileSync(path.join(src, 'x'), 'x'); }
        let said; if (how === 'release') said = oneCall('sync', RULES[exist][0], src, dest, d); else { try { TC.copyTree(src, dest, { exist, links: 'resolved' }); said = 'landed'; } catch (e) { said = `refused ${(e && e.code) || 'failed'}`; } }
        return said === 'landed' && !fs.existsSync(shape === 'file' ? dest : path.join(dest, 'x')) ? 'landed (but nothing there)' : said; };
      b2.push({ shape, exist, release: one('release'), walk: one('walk') }); }
    ok(b2.every((x) => x.release === x.walk), `⑰ (d) r13014 B2, on Node ${NODE}: a target whose parent folder does not stand (two levels), the agent's own options — ${b2.map((x) => `a ${x.shape}, exist ${x.exist}: the release ${x.release}, the shared walk ${x.walk}`).join(' · ')}`, JSON.stringify(b2));
    const PROMISE_CALLS = [['the plugin\'s install copy', "{ recursive: true, verbatimSymlinks: true, filter: (p) => path.basename(p) !== '.git' }", false], ['the WebDAV copy', '{ recursive: true }', false],
      ['the browser profile\'s clone (its filter\'s shape)', '{ recursive: true, verbatimSymlinks: true, preserveTimestamps: true, errorOnExist: false, force: true, filter: () => true }', true]];
    const b3 = [];
    for (const which of ['self', 'blocked']) for (const [call, opts, made] of PROMISE_CALLS) { const d = scene(), src = path.join(d, 'tree'), dest = path.join(d, 'copy'); hazard(src, which); if (made) fs.mkdirSync(dest, { mode: 0o700 }); const said = oneCall('promise', opts, src, dest, d); reopen(d); b3.push({ which, call, said }); }
    ok(b3.every((x) => !/^(ENDED|not run|exit )/.test(x.said)), `⑰ (d) r13014 B3, on Node ${NODE}: the PROMISE form of the recursive copy on the two hazard trees — ${b3.map((x) => `${x.call} on the ${x.which === 'self' ? 'link that names itself' : 'link under a folder with no search right'}: ${x.said}`).join(' · ')}`, JSON.stringify(b3));
  }
} catch (e) { ok(false, `the suite itself failed: ${e && e.stack ? e.stack.split('\n').slice(0, 4).join(' · ') : e}`); }
finally {
  delete globalThis.localStorage;
  fs.rmSync(ROOT, { recursive: true, force: true });
}
report();
