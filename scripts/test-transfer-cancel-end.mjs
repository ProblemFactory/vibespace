#!/usr/bin/env node
// test-transfer-cancel-end — B-e0df round 3's chain, its full round's cure (主开发 r7975, lane bl-scratch). FAST, in-process: this
// machine's copy and move through the REAL route module (src/routes/files.js, a copy that keeps the real tree) and the REAL worker
// (in-process, and across the REAL SafeFs thread where the law is the thread's); the page's own helpers bundled from
// src/lib/file-explorer-ops.js and read in three languages. Every law with its RED in a copy:
//   ① THE MUST: a Cancel's end from the HUB's OWN FACTS — through the real cancel route and status route and the real sink: «had already
//      finished» only when the press reached the hub AFTER the op ended; a press the road could not carry is said as that
//   ② a Replace merge's FIRST file's sync fault stops in the coded sentence; a file's own name never decides the why
//   ③ a copy to a NEW name whose walk meets an unreadable source folder: the coded «nothing landed in …», never the source's path
//   ④ the stop's PARTS cross the real worker thread as parts (a folder «a: b», a destination «x: y»)
//   ⑤ a cancelled copy to a NEW name across the real worker thread, pressed through the real cancel route
//   ⑥ a press on a row that ENDED failed or cancelled closes it; ⑦ a cancelled Cut keeps the items not tried; ⑧ the stop before the
//      first file; ⑨ the copy's deadline words; ⑩ the upload's coded stop; ⑪ the move's kind met midway; ⑫ the test pace; ⑬ the cancel
//      purpose's sweep; ⑭ the cancelled row's class and words
//   ⑮ row B-420a (主开发 r9362 / r9363): a Cancel INSIDE one large file — THIS MACHINE's legs: its pieces over the real thread ((a), (a2),
//      (a3), (l), (l2), (q); the stage's two bits (l3), their one read (l4), the walk's kinds by its one lstat (l5), its refusal's words (l6), the link targets measured (m)), the route's and the page's words ((b), (c)), a device's copy and move held and said ((d)), a move's mark handed
//      to the worker ((t)), a folder landing after a press said as a folder ((z4 c)), this machine's move said as one rename ((z5 2b), r9783)
//   ⑰ 主开发 r12904 / r12905 / r12910 / r12900: the shared walk src/tree-copy.js (the device agent's copy acts, the plugin's move) against the
//      release's own call in a child, the hazard trees, the release's calls ending a child; (m) each link as written on every road (the
//      paired machine's copy of a special kind is MEASURED in the heavy walk suite, (m4)). Its (b) runs the cured roads in THIS process: a
//      revert of any of them to the recursive call ENDS this suite on a hazard tree with no assert line — no «ALL PASS» and no «FAILED» line
//      is that red (r13014 C5). r13079: its parity leg PROBES the runtime's class in a child — Node 22's own recursive copy makes
//      every folder with the default mode, Node 24's carries the source's, the walk carries it on every runtime — and judges by it
//   主开发 r10871 / r10887 (THE SPLIT, AS MEASURED): every leg that runs the far script under a real sh moved VERBATIM to the heavy tier —
//      test-transfer-cancel-far (the far-script legs (e) to (i)) and test-transfer-cancel-walk (the walk of cut points and its oracles,
//      (u) to (z4)). This part starts NO shell and so NO whole-file-system sync (its closing check counts every child it starts); its
//      per-file syncs are the product's own worker's. The piece hold is nought where no press lands inside the file
//   主开发 r10824: a scene that did not form is NOT FORMED by name and counted in the closing line — never a pass, never a breach
// Run: node scripts/test-transfer-cancel-end.mjs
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
const MC = mutantCopies('transfer-cancel-end', REPO);
const ROOT = scratch('transfer-cancel-end'); fs.mkdirSync(ROOT, { recursive: true });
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
// 主开发 r13079 / r13259: THE RUNTIME's CLASS, PROBED ONCE IN A CHILD, never read from a version number — the runtime's own synchronous recursive
// copy of a 0750 and a 0700 folder lands them 750 and 700 (the CARRYING class: Node 24, measured) or with the default mode a fresh folder gets
// here (the DEFAULT class: Node 22, measured by r13079 — its recursive copy makes every folder with the default mode); a third answer is red
// by name (⑰). (l5) and ⑰'s T3 judge their release oracles by it; the walk keeps a folder's source mode on every runtime (the law)
const RUNTIME = (() => {
  const DEF = (() => { const p = path.join(scene(), 'fresh'); fs.mkdirSync(p); return (fs.statSync(p).mode & 0o7777).toString(8); })();
  const d = scene(), src = path.join(d, 'probe'), dest = path.join(d, 'probe-copy'); fs.mkdirSync(path.join(src, 'p750'), { recursive: true }); fs.mkdirSync(path.join(src, 'p700')); fs.chmodSync(path.join(src, 'p750'), 0o750); fs.chmodSync(path.join(src, 'p700'), 0o700);
  const js = path.join(d, 'probe.cjs'); fs.writeFileSync(js, "const fs = require('fs'); try { fs.cpSync(process.argv[2], process.argv[3], { recursive: true }); console.log('landed'); } catch (e) { console.log('refused ' + (e && e.code)); }\n");
  const r = require('node:child_process').spawnSync(process.execPath, [js, src, dest], { cwd: d, encoding: 'utf8', timeout: 20000, stdio: ['ignore', 'pipe', 'pipe'] }), out = String(r.stdout || '').trim();
  const said = out === 'landed' ? null : r.signal ? `ENDED by ${r.signal}` : out || `exit ${r.status}`;
  let m = null; try { m = ['p750', 'p700'].map((n) => (fs.statSync(path.join(dest, n)).mode & 0o7777).toString(8)); } catch { }
  return { DEF, cls: !said && m && m[0] === '750' && m[1] === '700' ? 'carrying' : !said && m && m[0] === DEF && m[1] === DEF ? 'default' : 'unknown', said, m };
})();
const filesOf = (dir, n, name = (i) => `f${String(i).padStart(2, '0')}.txt`) => { fs.mkdirSync(dir, { recursive: true }); for (let i = 0; i < n; i++) fs.writeFileSync(path.join(dir, name(i)), `f${i}\n`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// 主开发 r11121: A RED CONTROL FORMS BY ITS SCENE, NEVER BY THE MACHINE's SPEED — every wait ends on the FACT it needs (or the run's own end),
// under ONE generous bound; a scene that did not form is NOT FORMED by name (never a pass, never a breach)
const STALL_WAIT_MS = 60000;
const bound = () => new Promise((r) => { const t = setTimeout(r, STALL_WAIT_MS); if (t.unref) t.unref(); });
const factOr = (fact, end) => Promise.race([Promise.resolve(fact).then(() => true), Promise.resolve(end).then(() => false, () => false), bound().then(() => false)]);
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

  console.log('① THE MUST (主开发 r7975): a Cancel\'s end from the HUB\'s OWN FACTS — the real cancel route, status route and sink');
  {
    const facts = (text, tag) => {
      const R = routes(text, tag);
      // (i) a press that reaches the op while it RUNS on a road that cannot stop it (one file written in one piece): it lands whole
      const run = { ...running('/d/big.bin'), holdsCancel: true }; R.__transferOps.set('tf-run', run);
      const d1 = ask(R, 'delete', 'tf-run'); R.__opSink(run, 'tf-run').json({ success: true, dest: '/d/big.bin' }); const s1 = ask(R, 'get', 'tf-run');
      // (ii) a press that reaches the hub AFTER the op ended
      const end = { ...running('/d/big.bin'), holdsCancel: true }; R.__transferOps.set('tf-end', end); R.__opSink(end, 'tf-end').json({ success: true, dest: '/d/big.bin' });
      const d2 = ask(R, 'delete', 'tf-end'); const s2 = ask(R, 'get', 'tf-end');
      return { d1: d1.body, s1: s1.body, d2: d2.body, s2: s2.body, asked2: !!end.cancelAsked, status2: end.status };
    };
    const f = facts(FILES, 'm-live');
    ok(f.d1.success === true && f.d1.ended === undefined && f.s1.status === 'done' && f.s1.cancelUncarried === true && f.d2.ended === 'done' && !f.asked2 && f.status2 === 'done' && f.s2.cancelUncarried === undefined,
      `the hub's two facts: a press while it ran is asked and its whole landing says so (cancelUncarried ${f.s1.cancelUncarried}); a press after the end asks nothing and answers «ended: ${f.d2.ended}»`);
    const ends = (M) => ({ i: M.cancelEndOf({ ok: true, pressed: true, uncarried: !!f.s1.cancelUncarried, reply: f.d1 }), ii: M.cancelEndOf({ ok: true, pressed: true, uncarried: !!f.s2.cancelUncarried, reply: f.d2 }), none: M.cancelEndOf({ ok: true, pressed: true, uncarried: false, reply: null }), quiet: M.cancelEndOf({ ok: true, pressed: false }) });
    const e = ends(P.en);
    ok(e.i === 'uncarried' && e.ii === 'ended' && e.none === 'unknown' && e.quiet === null, `the page reads WHICH of the two happened: a press while it ran «${e.i}», a press after its end «${e.ii}», no answer from the door «${e.none}»`);
    const FINISHED = { en: 'had already finished', zh: '已经完成', ja: 'すでに完了' };
    const said = Object.fromEntries(['en', 'zh', 'ja'].map((l) => [l, speak(l, () => ['uncarried', 'ended', 'unknown'].map((h) => P[l].cancelEndWords(h, 'big.bin')))]));
    ok(['en', 'zh', 'ja'].every((l) => said[l].every((w) => w.includes('big.bin')) && !said[l][0].includes(FINISHED[l]) && said[l][1].includes(FINISHED[l]) && !said[l][2].includes(FINISHED[l])) && said.zh[0] !== said.en[0] && said.ja[0] !== said.en[0],
      `three languages, never «had already finished» of a copy that ran at the press: ${['en', 'zh', 'ja'].map((l) => `«${said[l][0]}»`).join(' · ')}`);
    const r = ends(PR.en);
    ok(r.i === 'ended', `RED (the release's rule, in a copy of the page): a press while the copy RAN is said «${speak('en', () => PR.en.cancelEndWords(r.i, 'big.bin'))}»`);
    const fu = facts(anchored(FILES, ' if (op.cancelAsked) op.cancelUncarried = true; }', ' }', 'the whole landing\'s mark'), 'm-nounc');
    ok(fu.s1.cancelUncarried === undefined && P.en.cancelEndOf({ ok: true, pressed: true, uncarried: !!fu.s1.cancelUncarried, reply: fu.d1 }) === 'unknown', 'RED (the sink\'s mark cut, in a copy): a press the road could not carry leaves no fact — the page can only say it did not stop it');
    const fe = facts(anchored(FILES, "  if (op.status !== 'running') return res.json({ success: true, ended: op.status });\n", '', 'the door\'s ended answer'), 'm-noend');
    ok(fe.d2.ended === undefined && fe.asked2, 'RED (the ended door cut, in a copy): a press after the end is ASKED of an op that had ended, and its answer cannot say «had already finished»');
  }

  console.log('② r7975 (1): a Replace merge\'s FIRST file\'s sync fault — the coded sentence; a file\'s own name never decides the why');
  {
    const fsync0 = fs.fsyncSync;
    const run = async (Wk, name = 'a.txt') => {
      const d = scene(), src = path.join(d, 'src'), dest = path.join(d, 'dest');
      fs.mkdirSync(src); fs.writeFileSync(path.join(src, name), 'a\n'); fs.mkdirSync(dest); fs.writeFileSync(path.join(dest, 'keep.txt'), 'kept\n');
      let n = 0;
      fs.fsyncSync = function (fd) { if (++n === 1) throw Object.assign(new Error('ENOSPC: no space left on device, fsync'), { code: 'ENOSPC' }); return fsync0.call(fs, fd); };
      try { return await call(LIVE.__doCopy, { src, dest, overwrite: true }, { W: Wk }); } finally { fs.fsyncSync = fsync0; }
    };
    const a = await run(W_LIVE), q = (a.body && a.body.params) || {};
    ok(a.code === 400 && a.body.code === 'merge_stopped' && q.landed === 0 && q.why === 'the disk is full' && !/could not be put on disk|ENOSPC/.test(String(a.body.error)),
      `the first file's sync fault: «${a.body && a.body.error}» — coded (${q.why}), never «could not be put on disk (ENOSPC)»`);
    // at the base this fault was ALREADY coded: its own words end «— not saved, nothing was replaced», which the release's words-test
    // (« — nothing was replaced$») never matched (the round's reading took it for raw). What the MARK guards is the other side: a KIND
    // REFUSAL met in the walk before anything landed keeps its own words — by its mark, never by its words
    const NOLOOK = anchored(SFW, '  const stood = new Set(), no = before(() => mergeRefusal(src, dest, stood), src, o.shown || dest);', '  const stood = new Set(), no = null;   // the suite\'s copy: the walk meets the kind (a destination changed after its look)', 'the look before the walk');
    const kindRun = async (text, tag) => {
      const d = scene(), src = path.join(d, 'src'), dest = path.join(d, 'dest');
      fs.mkdirSync(path.join(src, 'sub'), { recursive: true }); fs.writeFileSync(path.join(src, 'sub', 'x.txt'), 'x\n'); fs.mkdirSync(dest); fs.writeFileSync(path.join(dest, 'sub'), 'a file where the source has a folder\n');
      return call(LIVE.__doCopy, { src, dest, overwrite: true }, { W: worker(text, tag) });
    };
    const k = await kindRun(NOLOOK, 'w-kind');
    // the refusal names the place as the paste shows it, from the folder pasted into: «dest/sub» (gate 13 read it so; the leg had «sub»)
    ok(k.code === 400 && k.body.code === 'kind_stands' && k.body.params && k.body.params.name === 'dest/sub' && k.body.params.kind === 'file', `a kind met in the walk, nothing landed: its own words, by its mark — «${k.body && k.body.error}» (kind_stands, «${k.body && k.body.params && k.body.params.name}»)`);
    const kr = await kindRun(anchored(NOLOOK, '  } catch (e) { if (!landed && !e.cancelled && e && e.refused) throw e; throw plainStop(', '  } catch (e) { if (false) throw e; throw plainStop(', 'the refusal\'s mark'), 'w-kind-nomark');
    ok(kr.body && kr.body.code === 'merge_stopped' && kr.body.code !== 'kind_stands', `RED (the mark's pass cut, in a copy): the kind refusal is said as a STOP — «${kr.body && kr.body.error}»`);
    // a file NAMED like a reason: the why stays the fault's own (by its field), never the name's phrase
    const odd = await run(W_LIVE, 'b is a file, not a folder.txt'), oq = (odd.body && odd.body.params) || {};
    ok(oq.why === 'the disk is full' && oq.file === 'b is a file, not a folder.txt', `a file named «b is a file, not a folder.txt»: its why «${oq.why}», its name whole («${oq.file}»)`);
    const BYWORDS = worker(anchored(SFW, "if (e && e.standsWhy) return e.standsWhy;", "for (const [re, w] of [[/ is a link, not a folder/, 'a link stands in its place'], [/ is a file, not a folder/, 'a file stands in its place'], [/ is a folder, not a file/, 'a folder stands in its place']]) if (re.test(String((e && e.message) || ''))) return w;", 'the why by field'), 'w-bywords');
    const ob = await run(BYWORDS, 'b is a file, not a folder.txt'), obq = (ob.body && ob.body.params) || {};
    ok(obq.why === 'a file stands in its place', `RED (the why read from the message, in a copy): the file's own NAME decides it — «${obq.why}» for a full disk`);
  }

  console.log('③ r7975 (1): a copy to a NEW name whose walk meets an unreadable source folder — «nothing landed in …», never the source\'s path');
  {
    const rd0 = fs.readdirSync;
    const run = async (Wk) => {
      const d = scene(), src = path.join(d, 'proj'), to = path.join(d, 'proj-copy');
      filesOf(src, 3); filesOf(path.join(src, 'sub'), 2);
      const sub = path.join(src, 'sub');
      fs.readdirSync = function (p, ...a) { if (path.resolve(String(p)) === sub) throw Object.assign(new Error(`EACCES: permission denied, scandir '${p}'`), { code: 'EACCES', path: String(p), syscall: 'scandir' }); return rd0.call(fs, p, ...a); };
      let res; try { res = await call(LIVE.__doCopy, { src, dest: to, overwrite: false }, { W: Wk, op: running(to) }); } finally { fs.readdirSync = rd0; }
      return { res, src, left: fs.readdirSync(d).filter((x) => x.startsWith('proj-copy')) };
    };
    const a = await run(W_LIVE), q = (a.res.body && a.res.body.params) || {}, err = String(a.res.body && a.res.body.error);
    ok(a.res.code === 400 && a.res.body.code === 'merge_stopped' && q.landed === 0 && q.total === null && q.file === 'sub' && q.why === 'permission denied' && !err.includes(path.join(a.src, 'sub')) && !/EACCES|scandir/.test(err) && a.left.length === 0,
      `«${err}» — coded, the source's path never said, its stage taken back (${a.left.length} left)`);
    const RAW = worker(anchored(SFW, "    before(() => stageCopy(src, dest, tag, true, { cancel }), src, shown || path.dirname(dest));", "    stageCopy(src, dest, tag, true, { cancel });", 'the copy\'s coded stop'), 'w-raw-copy');   // stale-pins: kept — the RED writes the release's text back
    const r = await run(RAW);
    ok(String(r.res.body && r.res.body.error).includes(path.join(r.src, 'sub')), `RED (the release's call, in a copy): the system's words with the source's FULL path — «${String(r.res.body && r.res.body.error).slice(0, 90)}»`);
  }

  // the REAL thread: each file of a merge or a staged copy waits 10 ms (the suite's own pace, read by the worker at its start) so the
  // press lands mid-walk; set only while these pools are made
  process.env.VIBESPACE_TEST_MERGE_PACE_MS = '10';
  const { SafeFs } = require(path.join(REPO, SFS_REL));
  const NoParts = MC.load(SFS_REL, anchored(SFS, "    if (msg.error?.params && typeof msg.error.params === 'object') e.params = msg.error.params;", '', 'the parts carried'), 'sfs-noparts').SafeFs;
  const pressMid = async (Cls, { overwrite, srcName, destName, n = 30, workerPath = null }) => {
    const Pl = new Cls({ poolSize: 1, name: 'transfer-cancel-end', ...(workerPath ? { workerPath } : {}) }); pools.push(Pl);
    const R = LIVE, d = scene(), src = path.join(d, srcName), dest = path.join(d, destName); ++seq;
    filesOf(src, n); if (overwrite) { fs.mkdirSync(dest, { recursive: true }); fs.writeFileSync(path.join(dest, 'keep.txt'), 'kept\n'); }
    const op = running(dest), id = `tf-${seq}`; R.__transferOps.set(id, op);
    const p = call(R.__doCopy, { src, dest, overwrite }, { P: Pl, op });
    // the press comes once files are LANDING (a fact: two in the destination, or in the copy's own stage), never after a span
    const landing = () => { const at = overwrite ? [dest] : fs.readdirSync(d).filter((x) => x.startsWith(`${destName}.vs-partial`)).map((x) => path.join(d, x)); return at.reduce((k, x) => k + (fs.existsSync(x) ? fs.readdirSync(x).filter((f) => f !== 'keep.txt').length : 0), 0); };
    const two = looking(() => landing() >= 2), formed = await factOr(two, p); two.stop();   // r11121: the fact, or the copy's end
    const d1 = ask(R, 'delete', id);   // THE REAL cancel route: its mark written while the worker walks
    const res = await p;
    return { formed, res, d1: d1.body, src, dest, dir: d, landed: fs.existsSync(dest) ? fs.readdirSync(dest).filter((x) => x !== 'keep.txt').length : 0 };
  };

  console.log('④ r7975 (3): the stop\'s PARTS cross the REAL worker thread as parts — a source «a: b», a destination «x: y»');
  {
    const a = await pressMid(SafeFs, { overwrite: true, srcName: 'a: b', destName: 'x: y' }), q = (a.res.body && a.res.body.params) || {};
    if (!a.formed) notFormed('④ the stop\'s parts across the worker', 'a copy ended before two of its files landed');
    else ok(a.res.code === 400 && a.res.body.code === 'merge_stopped' && q.why === 'cancelled' && q.dest === a.dest && /^f\d\d\.txt$/.test(String(q.file)) && q.total === 30 && q.landed === a.landed && a.landed > 0 && a.landed < 30,
      `the parts whole across the thread: «${q.dest && path.basename(q.dest)}», «${q.file}», ${q.landed} of ${q.total}, «${q.why}»`);
    const r = await pressMid(NoParts, { overwrite: true, srcName: 'a: b', destName: 'x: y' }), rq = (r.res.body && r.res.body.params) || {};
    if (!r.formed) notFormed('④ its red (the parts not carried)', 'a copy ended before two of its files landed');
    else ok(r.res.body && r.res.body.code === 'merge_stopped' && rq.dest !== r.dest, `RED (the parts not carried, in a copy of the pool): parsed back out of the line, the folder splits at its own «: » — dest «${rq.dest && path.basename(rq.dest)}», file «${rq.file}»`);
  }

  console.log('⑤ r7975 (4): a cancelled copy to a NEW name across the REAL worker thread, pressed through the REAL cancel route');
  {
    const a = await pressMid(SafeFs, { overwrite: false, srcName: 'many', destName: 'many-copy' });
    const left = (x) => fs.readdirSync(x.dir).filter((n) => n.startsWith('many-copy'));
    if (!a.formed) notFormed('the stage reads the mark', 'a copy ended before two of its files landed');
    else ok(a.res.code === 400 && a.res.body.cancelled === true && a.res.body.error === 'cancelled before anything was copied' && left(a).length === 0 && a.d1.success === true && a.d1.ended === undefined,
      `«${a.res.body && a.res.body.error}» — the press carried across the thread, its stage taken back (${left(a).length} left)`);
    const DEAF = MC.write(SFW_REL, anchored(SFW, "        if (cancelAsked(o)) throw CANCELLED();\n        if (o.cancel && !o.paced) testPace(s);   // a merge paced this file already (its own walk); the walk with no Cancel was never paced\n        if (l.isSymbolicLink()) { copyLink(s, d); continue; }   // r12885: a link copied by the walk itself, never by Node's one-item copy\n        if (!l.isFile()) throw kindNotCopied(s, l);   // r12885: a pipe, a socket, a device — refused by a code of ours, by its source path\n        { const got = copyOneCarried(s, d, o, l); if (got && got.bits) bitsAt.set(d, got); }   // row B-420a: a large file in pieces, the mark read between them; r13007 (B): the map entry from the OPEN DESCRIPTOR's own stat", "        if (o.cancel && !o.paced) testPace(s);   // a merge paced this file already (its own walk); the walk with no Cancel was never paced\n        if (l.isSymbolicLink()) { copyLink(s, d); continue; }   // r12885: a link copied by the walk itself, never by Node's one-item copy\n        if (!l.isFile()) throw kindNotCopied(s, l);   // r12885: a pipe, a socket, a device — refused by a code of ours, by its source path\n        { const got = copyOneCarried(s, d, o, l); if (got && got.bits) bitsAt.set(d, got); }   // row B-420a: a large file in pieces, the mark read between them; r13007 (B): the map entry from the OPEN DESCRIPTOR's own stat", 'the stage\'s mark read'), 'w-deaf');
    const r = await pressMid(SafeFs, { overwrite: false, srcName: 'many', destName: 'many-copy', workerPath: DEAF });
    if (!r.formed) notFormed('its red (the stage reads no mark)', 'a copy ended before two of its files landed');
    else ok(r.res.code === 200 && r.landed === 30, `RED (the stage reads no mark, in a copy): the press is never read — the whole copy lands (${r.landed} files)`);
  }
  delete process.env.VIBESPACE_TEST_MERGE_PACE_MS;

  console.log('⑥ r7975 (2): a press on a row that ENDED failed or cancelled closes it — nothing asked of the hub');
  {
    const how = (M) => ['done', 'error', 'cancelled', 'uploading'].map((s) => M.rowPress(s)).join();
    ok(how(P.en) === 'nothing-to-cancel,close,close,ask', `the row's press by its state: ${how(P.en)}`);
    ok(how(PR.en) === 'nothing-to-cancel,ask,ask,ask', `RED (the release's rule, in a copy): an ended row's press is sent to the hub and answered by silence (${how(PR.en)})`);
    ok(/if \(how === 'close'\) \{ this\._activeUploads\.delete\(key\); this\._updateUploadRing\(\); this\._renderItems\(\); return; \}/.test(PAGE) && PAGE.includes('const how = rowPress(upload.status);'), 'the row\'s Cancel reads the one rule and closes an ended row');
  }

  console.log('⑦ r7823 (3): a Cut cancelled midway keeps on the clipboard the item it stopped in and every item not tried');
  {
    const clip = { op: 'cut', paths: ['/a', '/b', '/c'] }, copy = { op: 'copy', paths: ['/a'] };
    const k = P.en.clipAfterPaste(clip, { done: 1, cancelled: 1, stoppedAt: 1 }), z = P.en.clipAfterPaste(clip, { done: 3, cancelled: 0 }), c = P.en.clipAfterPaste(copy, { done: 1 });
    ok(JSON.stringify(k && k.paths) === '["/b","/c"]' && z === null && c === copy, `a Cut stopped at /b keeps ${JSON.stringify(k && k.paths)}; a Cut that ended keeps nothing; a Copy keeps its clipboard`);
    const kr = PR.en.clipAfterPaste(clip, { done: 1, cancelled: 1, stoppedAt: 1 });
    ok(kr === null, 'RED (the release\'s rule, in a copy): the cancelled Cut\'s clipboard is emptied — the items not tried are lost from it');
  }

  console.log('⑧ r7823 (2): a stop BEFORE the first file — «nothing landed in …», worded in three languages');
  {
    const rd0 = fs.readdirSync;
    const run = async (Wk) => {
      const d = scene(), src = path.join(d, 'proj'), dest = path.join(d, 'site');
      filesOf(src, 2); filesOf(path.join(src, 'sub'), 2); filesOf(dest, 1, () => 'keep.txt');
      const sub = path.join(src, 'sub');
      fs.readdirSync = function (p, ...a) { if (path.resolve(String(p)) === sub) throw Object.assign(new Error(`EACCES: permission denied, scandir '${p}'`), { code: 'EACCES', path: String(p), syscall: 'scandir' }); return rd0.call(fs, p, ...a); };
      try { return { res: await call(LIVE.__doCopy, { src, dest, overwrite: true }, { W: Wk }), src }; } finally { fs.readdirSync = rd0; }
    };
    const a = await run(W_LIVE), q = (a.res.body && a.res.body.params) || {};
    const words = Object.fromEntries(['en', 'zh', 'ja'].map((l) => [l, speak(l, () => P[l].fsErrorText(a.res.body))]));
    ok(a.res.body && a.res.body.code === 'merge_stopped' && q.landed === 0 && q.total === null && q.file === 'sub' && words.en.startsWith('nothing landed in ') && !words.en.includes(a.src) && words.zh !== words.en && words.ja !== words.en,
      `«${words.en}» · «${words.zh}» · «${words.ja}»`);
    const RAW = worker(anchored(SFW, "  const total = before(() => { const found = {}, n = filesIn(src, found); if (found.at) throw kindNotCopied(found.at[0], found.at[1]); return n; }, src, o.shown || dest);", '  const total = filesIn(src);', 'the count\'s look coded'), 'w-raw-look');
    const r = await run(RAW);
    ok(String(r.res.body && r.res.body.error).includes(r.src), `RED (the first look uncoded, in a copy): the system's words with the source's path — «${String(r.res.body && r.res.body.error).slice(0, 80)}»`);
  }

  console.log('⑨ r7823 (2): the COPY\'s deadline in its own words, three languages');
  {
    const body = { error: 'the hub’s English', code: 'merge_deadline', params: { verb: 'copy', dest: '/w/site', min: 2 } };
    const w = Object.fromEntries(['en', 'zh', 'ja'].map((l) => [l, speak(l, () => P[l].fsErrorText(body))]));
    ok(/^the copy into \/w\/site did not end within 2 minutes/.test(w.en) && /half-written/.test(w.en) && w.zh !== w.en && w.ja !== w.en && w.zh.includes('/w/site'), `«${w.en}»`);
    const r = speak('en', () => PR.en.fsErrorText(body));
    ok(/^the move into/.test(r), `RED (the copy's branch cut, in a copy): a stopped copy is said as a MOVE — «${r.slice(0, 60)}…»`);
  }

  console.log('⑩ r7823 (2): an upload over a file that stops midway answers the coded stop (its parts as carried)');
  {
    const UPLOAD = "res.status(err.status || 400).json({ ...(err.pullBody || { error: err.message, ...mergeStopped(err) }), ...landedBody(landedL, landedDir) });";
    const cut = FILES.replace('{ error: err.message, ...mergeStopped(err) }', '{ error: err.message }');
    const stopErr = Object.assign(new Error('landed 1 of 2 in /w/a: b: f.txt: permission denied'), { code: 'EACCES', params: { landed: 1, total: 2, dest: '/w/a: b', file: 'f.txt', why: 'permission denied' } });
    const spread = LIVE.__mergeStopped(stopErr);   // the upload's catch spreads this very function over the error the worker carried
    ok(FILES.includes(UPLOAD) && !!spread && spread.code === 'merge_stopped' && spread.params.dest === '/w/a: b' && spread.params.file === 'f.txt', `the upload's catch answers the coded stop, its parts whole («${spread && spread.params.dest}», «${spread && spread.params.file}»)`);
    ok(!cut.includes(UPLOAD) && cut !== FILES, 'RED (the upload\'s spread cut, in the text): its pin is named — the upload would answer the hub\'s English line');
  }

  console.log('⑪ r7823 (2): this machine\'s MOVE — a kind met midway says the plain sentence, never «it is a file, not a folder»');
  {
    const rd0 = fs.readdirSync;
    const NOLOOK = anchored(SFW, '  const no = look(() => (o.refusal ? o.refusal(src, dest, skip) : mergeRefusal(src, dest)));', '  const no = null;   // the suite\'s copy: the walk meets the kind (a destination changed after its look)', 'the look before the walk');
    const move = (text, tag) => {
      const Wk = worker(text, tag), d = scene(), src = path.join(d, 'src'), dest = path.join(d, 'dest');
      filesOf(src, 1, () => 'a.txt'); filesOf(path.join(src, 'z'), 1); filesOf(dest, 1, () => 'keep.txt'); fs.writeFileSync(path.join(dest, 'z'), 'a file where the source has a folder\n');
      fs.readdirSync = function (p, ...a) { const out = rd0.call(fs, p, ...a); return Array.isArray(out) && out.every((x) => typeof x === 'string') ? out.slice().sort() : out; };   // a.txt before z: one file lands first
      try { Wk.runOp('move', { src, dest, overwrite: true, tag: 'mv', shown: dest }); return null; } catch (e) { return e; } finally { fs.readdirSync = rd0; }
    };
    const e = move(NOLOOK, 'w-nolook');
    ok(!!e && /^landed 1 of 2 in .+: z: a file stands in its place$/.test(e.message) && e.params && e.params.why === 'a file stands in its place', `«${e && e.message}»`);
    const r = move(anchored(NOLOOK, '  const mid = o.plain ? metMidwayPlain : metMidway;', '  const mid = metMidway;', 'the move\'s plain stop'), 'w-nolook-raw');
    ok(!!r && /it is a file, not a folder$/.test(r.message), `RED (the move's raw stop, in a copy): «${r && r.message}»`);
  }

  console.log('⑫ r7889: the TEST PACE reads nought when unset and is clamped — inert in every hub a person runs');
  {
    const PACE = SFW + '\nmodule.exports.__PACE = PACE_MS; module.exports.__HOLD = HOLD;   // the suite\'s own handles (this copy only)\n';
    const paceAt = (v, text = PACE) => { if (v === undefined) delete process.env.VIBESPACE_TEST_MERGE_PACE_MS; else process.env.VIBESPACE_TEST_MERGE_PACE_MS = v; try { return require(MC.write(SFW_REL, text, `pace-${++seq}`)).__PACE; } finally { delete process.env.VIBESPACE_TEST_MERGE_PACE_MS; } };
    const got = [undefined, '', 'abc', '-5', '7', '5000'].map((v) => paceAt(v));
    ok(JSON.stringify(got) === '[0,0,0,0,7,1000]', `unset, empty, words, negative, 7 and 5000 read ${JSON.stringify(got)}`);
    const NOCLAMP = anchored(PACE, 'Math.max(0, Math.min(1000, Number(process.env.VIBESPACE_TEST_MERGE_PACE_MS) || 0))', 'Math.max(0, Number(process.env.VIBESPACE_TEST_MERGE_PACE_MS) || 0)', 'the clamp');
    ok(paceAt('5000', NOCLAMP) === 5000, 'RED (the clamp cut, in a copy): a pace of 5000 ms a file would hold the worker');
    // r7989 (ii): THE HOLD ON ONE NAMED FILE (the pictures suite's ⑥) — nought unless named, bounded at 3 s, never a path
    const holdAt = (v, text = PACE) => { if (v === undefined) delete process.env.VIBESPACE_TEST_MERGE_HOLD_FILE; else process.env.VIBESPACE_TEST_MERGE_HOLD_FILE = v; try { return JSON.stringify(require(MC.write(SFW_REL, text, `hold-${++seq}`)).__HOLD); } finally { delete process.env.VIBESPACE_TEST_MERGE_HOLD_FILE; } };
    const holds = [undefined, '', 'one.bin', 'one.bin:x', 'a/b:500', 'one.bin:500', 'one.bin:9000'].map((v) => holdAt(v));
    ok(holds.join(' ') === 'null null null null null {"name":"one.bin","ms":500} {"name":"one.bin","ms":3000}', `the hold reads none unless «<name>:<ms>» (a bare name, a path, words: none), clamped at 3 s: ${holds.join(' · ')}`);
    const NOHOLDCLAMP = anchored(PACE, 'ms: Math.min(3000, Number(m[2]))', 'ms: Number(m[2])', 'the hold\'s clamp');
    ok(holdAt('one.bin:9000', NOHOLDCLAMP) === '{"name":"one.bin","ms":9000}', 'RED (the hold\'s clamp cut, in a copy): a named file would hold the worker 9 s');
  }

  console.log('⑬ r7823 (should): a Cancel\'s mark a killed hub left is swept by the hub\'s own temp sweep');
  {
    const sweep = async (text, tag) => {
      const H = text === HUBTMP ? require(path.join(REPO, HUBTMP_REL)) : MC.load(HUBTMP_REL, text, tag);
      const d = scene(), dataDir = path.join(d, 'data'), tmpRoot = path.join(d, 'tmp'); fs.mkdirSync(dataDir); fs.mkdirSync(tmpRoot);
      const own = await H.hubTmpDir('cancel', { dataDir, tmpRoot }), stale = path.join(own.dir, 'mark-stale'), fresh = path.join(own.dir, 'mark-fresh');
      fs.writeFileSync(stale, ''); fs.writeFileSync(fresh, ''); const old = (Date.now() - 48 * 3600 * 1000) / 1000; fs.utimesSync(stale, old, old);
      const out = await H.sweepHubTmp({ dataDir, tmpRoot });
      return { out, stale: fs.existsSync(stale), fresh: fs.existsSync(fresh) };
    };
    const a = await sweep(HUBTMP);
    ok(!a.stale && a.fresh && a.out.removed.length === 1, `a mark two days old is swept, a fresh one kept (${a.out.removed.length} removed)`);
    const r = await sweep(anchored(HUBTMP, "'plugin-uploads', 'cancel', 'resume']", "'plugin-uploads', 'resume']", 'the cancel purpose swept'), 'hubtmp-nocancel');
    ok(r.stale, 'RED (the cancel purpose out of the sweep, in a copy): the stale mark stays for good');
  }

  console.log('⑭ r7815 / r7516: the cancelled row\'s class and words — one look for the end\'s paint and the listing\'s redraw');
  {
    const looks = (M) => ['en', 'zh', 'ja'].map((l) => speak(l, () => M[l].rowEndLook('cancelled', 40)));
    const a = looks(P), r = looks(PR);
    ok(a.every((x) => x.cls === 'file-upload-cancelled') && a[0].word === 'Cancelled' && a[1].word !== 'Cancelled' && a[2].word !== 'Cancelled' && P.en.rowEndLook('error').cls === 'file-upload-error' && P.en.rowEndLook('uploading', 40).word === '40%',
      `a cancelled row: dim, «${a.map((x) => x.word).join('» · «')}»; a failed row red`);
    ok(r.every((x) => x.cls === 'file-upload-error'), 'RED (the release\'s look, in a copy): a Cancel drawn as a failure, in the error red');
    ok(UP.includes('const look = rowEndLook(upload.status, upload.pct);') && UP.includes('pctLabel.textContent = look.word;') && PAGE.includes('const look = rowEndLook(upload.status, 100);'), 'the listing\'s redraw and the end\'s paint draw the one look');
  }
  console.log('⑮ 主开发 r7989 (i): the page\'s wait on the cancel door\'s answer is BOUNDED — no answer in time is the third end');
  {
    const never = new Promise(() => { });
    let redSettled = false; PR.en.replyWithin(never, 120).then(() => { redSettled = true; });   // the unbounded copy, asked at the same moment
    const v = await P.en.replyWithin(never, 120), quick = await P.en.replyWithin(Promise.resolve({ ended: 'done' }), 120);
    await new Promise((r) => setImmediate(r));
    const how = P.en.cancelEndOf({ ok: true, pressed: true, uncarried: false, reply: v });
    ok(v === null && how === 'unknown' && quick && quick.ended === 'done' && /replyWithin\(upload\.cancelReply\)\.then/.test(PAGE),
      `a door that never answers is read as none at the wait's own bound, the paste's end said «${speak('en', () => P.en.cancelEndWords(how, 'big.bin'))}»; an answer in time is read`);
    ok(redSettled === false, 'RED (the wait unbounded, in a copy): when the bounded wait has ended, the unbounded one is still waiting — the paste\'s toast and the items after it held');
  }
  console.log('⑮ row B-420a (主开发 r9362 / r9363): a Cancel INSIDE one large file — this machine in pieces over the real thread, the route\'s and the page\'s words, a device said');
  {
    const { SafeFs: SF15 } = require(path.join(REPO, SFS_REL));
    const PIECE = { at: 1024 * 1024, size: 64 * 1024, holdMs: 15 };   // the seam: a 4 MiB file over a 1 MiB threshold, 64 KiB pieces
    const PIECE_FREE = { ...PIECE, holdMs: 0 };   // 主开发 r10887: the same pieces with no hold — for the copies no press lands inside ((a3), (l), (l2)): the hold lets a mark in, and there is none to let in
    const big = (p, n = 4 * 1024 * 1024) => { const b = Buffer.alloc(n); for (let i = 0; i < n; i += 4096) b.writeUInt32LE(i >>> 0, i); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, b); return b; };
    const stageOf = (dir, name) => fs.readdirSync(dir).filter((x) => x.startsWith(`${name}.vs-partial`)).map((x) => path.join(dir, x));
    const sizeOf = (ps) => ps.reduce((k, p) => { try { const st = fs.statSync(p); return k + (st.isDirectory() ? fs.readdirSync(p).reduce((j, x) => { try { return j + fs.statSync(path.join(p, x)).size; } catch { return j; } }, 0) : st.size); } catch { return k; } }, 0);
    const modeOf = (q) => fs.statSync(q).mode & 0o7777;
    // (a) THIS MACHINE, across the REAL worker thread: the mark written while the 4 MiB file lands in pieces
    const pieceCopy = async (workerPath, tag) => {
      const Pl = new SF15({ poolSize: 1, name: 'transfer-cancel-end', ...(workerPath ? { workerPath } : {}) }); pools.push(Pl);
      const d = scene(), src = path.join(d, 'big.bin'), dest = path.join(d, 'big-copy.bin'), mark = path.join(d, `mark-${tag}`);
      const body = big(src);
      const p = Pl.call('copy', { src, dest, overwrite: false, tag: `t${tag}`, cancel: mark, shown: dest, piece: PIECE }).then(() => null, (e) => e);
      // r11121: the mark once 256 KiB stand in the stage (a fact), or the copy's end; where it stood at the write decides whether the scene formed
      const at = looking(() => sizeOf(stageOf(d, 'big-copy.bin')) >= 256 * 1024), seen = await factOr(at, p); at.stop();
      const atWrite = sizeOf(stageOf(d, 'big-copy.bin')); fs.writeFileSync(mark, '');
      const e = await p;
      return { formed: seen && atWrite < body.length - PIECE.size, e, d, dest, body, stages: stageOf(d, 'big-copy.bin') };
    };
    const a = await pieceCopy(null, 'a'), q = (a.e && a.e.params) || {};
    const NOPIECE = MC.write(SFW_REL, anchored(SFW, "      if (pos > 0 && cancelAsked(o)) throw Object.assign(CANCELLED(), { inFile: true, bytes: pos, fileSize: f.size, params: { inFile: true, bytes: pos, size: f.size } });   // its parts cross the thread as parts\n", '', 'the mark read between pieces'), 'w-nopiece');
    const ar = await pieceCopy(NOPIECE, 'ar');
    if (!a.formed || !ar.formed) notFormed('(a) a 4 MiB file stopped inside it', 'the mark could not be written before the copy\'s last piece');
    else ok(!!a.e && a.e.code === 'ECANCELED' && q.inFile === true && q.bytes > 0 && q.bytes < 4 * 1024 * 1024 && q.size === 4 * 1024 * 1024 && a.stages.length === 0 && !fs.existsSync(a.dest)
      && ar.e === null && fs.existsSync(ar.dest) && Buffer.compare(fs.readFileSync(ar.dest), ar.body) === 0,
      `(a) a 4 MiB file in 64 KiB pieces over the REAL worker thread: the Cancel carried INSIDE it — stopped at ${q.bytes} of ${q.size} bytes, its stage taken back by its own record (${a.stages.length} left), nothing at its name — RED (no mark read between pieces, in a copy): it lands whole`);
    // (a2) A MOVE ACROSS DISKS (rename refused EXDEV, the worker in process): the Cancel read INSIDE its staged copy's large file — the stage
    // taken back, the SOURCE whole where it stood, nothing at the name. RED: the fallback that hands no Cancel (the release's: it lands, the source gone)
    const crossMoveCut = (Wx) => {
      const d = scene(), src = path.join(d, 'm.bin'), dest = path.join(d, 'moved.bin'), mark = path.join(d, 'mark-m');
      const body = big(src);
      const realR = fs.renameSync, realE = fs.existsSync; let looks = 0;
      fs.renameSync = function (x, y) { if (x === src && y === dest) throw Object.assign(new Error('EXDEV: cross-device link not permitted'), { code: 'EXDEV' }); return realR.apply(this, arguments); };
      fs.existsSync = function (x) { if (x === mark) return ++looks > 2; return realE.apply(this, arguments); };   // the press lands while the 3rd piece is asked
      let e = null; try { Wx.runOp('move', { src, dest, overwrite: false, tag: 'tmv', cancel: mark, shown: dest, piece: PIECE }); } catch (x) { e = x; } finally { fs.renameSync = realR; fs.existsSync = realE; }
      return { e, src, dest, body, stages: stageOf(d, 'moved.bin') };
    };
    const MOVEDEAF = worker(anchored(SFW, "      if (cancel) { specialSaid(() => stageCopy(src, dest, tag, !overwrite, { cancel, piece }), src, shown || path.dirname(dest)); fs.rmSync(src, { recursive: true, force: true }); return { result: { success: true } }; }   // row B-420a: the Cancel carried — its stage removed, the source never touched\n", '', 'the move fallback carries the Cancel'), 'w-movedeaf');
    const mv = crossMoveCut(W_LIVE), mvr = crossMoveCut(MOVEDEAF), mq = (mv.e && mv.e.params) || {};
    ok(!!mv.e && mv.e.code === 'ECANCELED' && mq.inFile === true && mq.bytes > 0 && mq.bytes < 4 * 1024 * 1024 && fs.existsSync(mv.src) && Buffer.compare(fs.readFileSync(mv.src), mv.body) === 0 && !fs.existsSync(mv.dest) && mv.stages.length === 0
      && mvr.e === null && !fs.existsSync(mvr.src) && fs.existsSync(mvr.dest),
      `(a2) a move across disks cancelled inside its large file: stopped at ${mq.bytes} of ${mq.size} bytes, its stage taken back, the source whole where it stood — RED (the fallback hands no Cancel, in a copy): it lands, the source gone`);
    // (b) THROUGH THE ROUTE: the in-file stop said with its numbers (a copy, a move — the move's source stands)
    const stopP = { call: async (op) => { if (op === 'standing') return { stands: [false] }; throw Object.assign(new Error('cancelled'), { code: 'ECANCELED', params: { inFile: true, bytes: 1048576, size: 4194304 } }); } };
    const d2 = scene(), s2 = path.join(d2, 'src.bin'); fs.writeFileSync(s2, 'x');
    const rc = await call(LIVE.__doCopy, { src: s2, dest: path.join(d2, 'dst.bin') }, { P: stopP, op: running(path.join(d2, 'dst.bin')) });
    ok(rc.code === 400 && rc.body.code === 'cancel_in_file' && rc.body.cancelled === true && rc.body.params.bytes === 1048576 && rc.body.params.size === 4194304 && rc.body.params.name === 'dst.bin' && rc.body.params.move === false,
      `(b) the route says the in-file stop with its numbers: «${rc.body && rc.body.error}»`);
    // (c) THE PAGE's WORDS in three languages: the in-file stop, a Replace stopped inside a file, the staged copy's stop, its unfinished end,
    // a name made meanwhile, a device's own copy — RED: a copy of the page without the in-file words and the device road's words (the copy PR
    // reverts older helpers only and says these words as the page does)
    const said = (M) => [M.fsErrorText({ code: 'cancel_in_file', params: { name: 'big.bin', bytes: 1048576, size: 4194304, move: true } }), M.fsErrorText({ code: 'merge_stopped', params: { landed: 2, total: 5, dest: '/d', file: 'big.bin', why: 'cancelled', bytes: 1048576, size: 4194304 } }), M.fsErrorText({ code: 'cancel_staged', params: { name: 'tree', landed: 3, total: 9 } }), M.fsErrorText({ code: 'copy_unfinished', params: { name: 'big.bin' } }), M.fsErrorText({ code: 'made_meanwhile', params: { name: 'big.bin' } }), M.cancelEndWords(M.cancelEndOf({ ok: true, pressed: true, uncarried: true, road: 'device' }), 'big.bin'),
      M.fsErrorText({ code: 'cancel_in_file', params: { name: 'big.bin', bytes: 1048576, size: 4194304, replace: true } }), M.fsErrorText({ code: 'copy_unfinished', params: { name: 'big.bin', replace: true } }),
      M.cancelEndWords(M.cancelEndOf({ ok: true, pressed: true, uncarried: true, road: 'device-move' }), 'big.bin'),
      M.fsErrorText({ code: 'move_source_left', params: { name: 'big.bin', from: '/far/big.bin' } }), M.fsErrorText({ code: 'copy_unfinished', params: { name: 'big.bin', move: true } }), M.fsErrorText({ code: 'cancel_staged', params: { name: 'tree', landed: 3, total: 9, move: true } }),
      M.cancelEndWords(M.cancelEndOf({ ok: true, pressed: true, uncarried: true, road: 'landed' }), 'big.bin')];   // a press after the name was taken (r9578)   // a move there (the follow)   // a Replace there (r9366 (1)): the file standing at its name said untouched
    const PW = await inLang(await bundle(anchored(anchored(PAGE, "  if (d && d.code === 'cancel_in_file') return ", '  if (false) return ', 'the in-file words'), "  if (uncarried && road === 'device') return 'uncarried-device';", "  if (false) return 'uncarried-device';", 'the device road\'s words')), 'en');
    const en = speak('en', () => said(P.en)), zh = speak('zh', () => said(P.zh)), ja = speak('ja', () => said(P.ja)), rel = speak('en', () => said(PW));
    ok(en.every((x) => x && /big\.bin|tree/.test(x)) && /1\.0 MB of 4\.0 MB/.test(en[0]) && /source stands/.test(en[0]) && /cannot stop it from here|cannot stop from here/.test(en[5]) && /1\.0 MB of 4\.0 MB.*standing at its name stays as it was/.test(en[6]) && /did not finish: the file standing at its name stays as it was/.test(en[7]) && /was moved by that machine's own agent/.test(en[8]) && /both stand .*\/far\/big\.bin/.test(en[9]) && /move of big\.bin .*source stands/.test(en[10]) && /source stands/.test(en[11]) && /had taken its name/.test(en[12]) && zh.every((x, i) => x && x !== en[i]) && ja.every((x, i) => x && x !== en[i]) && rel[0] !== en[0] && rel[5] !== en[5],
      `(c) the page says each in three languages — «${en[0]}» · «${en[5]}» — RED (a copy without these words): «${rel[0]}» · «${rel[5]}»`, JSON.stringify({ en, zh: zh.map((x) => x.slice(0, 30)) }));
    // (d) THE DEVICE ROAD (a stand-in agent's copy): the Cancel HELD while it runs, ended uncarried with the road's name — RED: the release's
    const devRoad = async (R, tag) => {
      const d = scene(), op = running('/far/dst'), id = `tf-dev-${tag}`; R.__transferOps.set(id, op);
      let release = null; const held = new Promise((r) => { release = r; });
      let started = null; const startedP = new Promise((r) => { started = r; });   // r11121: the agent's op started — a fact
      const rfs = { as() { return this; }, _win: async () => ({}), _run: async () => '0', copy: async () => { started(); await held; return { success: true }; }, standsAt: async () => false };
      const req = { body: { src: '/far/src', dest: '/far/dst', host: 'h1' }, query: {}, headers: {}, socket: {}, app: { locals: { getRemoteFs: () => rfs, safeFs: pool(W_LIVE) } }, _transferOp: op };
      const p = R.__doCopy(req, R.__opSink(op, id));
      const formed = await factOr(startedP, p);   // the press while the agent's op runs (held from the branch's first line)
      const pressed = ask(R, 'delete', id).body, during = ask(R, 'get', id).body.status;
      release(); await p;
      return { formed, pressed, during, after: ask(R, 'get', id).body, d };
    };
    const TOPHOLD_COPY = "    if (op) op.holdsCancel = true;   // 主开发 r9453 MUST 1: THE HOLD BEGINS WITH THE FAR BRANCH — a press during its round trips is held, read before the start\n", TOPHOLD_MOVE = "    if (op) op.holdsCancel = true;   // 主开发 r9453 MUST 1: the hold begins with the far branch (a device's move, an ssh machine's)\n";   // r9453 MUST 1: the reds below restore the tip's road whole
    const NODEV = routes(anchored(anchored(FILES, "        if (op) { op.holdsCancel = true; op.cancelRoad = 'device'; op.cancel = () => { }; }\n", '', 'the device road held'), TOPHOLD_COPY, '', 'the hold from the branch\'s first line'), 'nodev');
    const dv = await devRoad(LIVE, 'a'), dvr = await devRoad(NODEV, 'r');
    if (!dv.formed || !dvr.formed) notFormed('(d) a device\'s own copy pressed while it runs', 'the agent\'s op never started');
    else ok(dv.during === 'running' && dv.after.status === 'done' && dv.after.cancelUncarried === true && dv.after.cancelRoad === 'device' && P.en.cancelEndOf({ ok: true, pressed: true, uncarried: dv.after.cancelUncarried, road: dv.after.cancelRoad }) === 'uncarried-device'
      && dvr.during === 'cancelled',
      `(d) a device's own copy: the press HELD (the row «${dv.during}» while it ran), ended uncarried with its road's words — RED (the release, in a copy): «${dvr.during}» at the press while the copy ran on`);
    // (d) and a device's own MOVE (its agent's fsMove): held the same way, said as a move — RED (the release, in a copy): «Cancelled» at the press
    const devMove = async (R, tag) => {
      const op = running('/far/dst'), id = `tf-devm-${tag}`; R.__transferOps.set(id, op);
      let release = null; const held = new Promise((r) => { release = r; });
      let started = null; const startedP = new Promise((r) => { started = r; });   // r11121: the agent's move started — a fact
      const rfs = { as() { return this; }, _win: async () => ({}), _run: async () => '0', move: async () => { started(); await held; return { success: true }; }, standsAt: async () => false };
      const req = { body: { src: '/far/src', dest: '/far/dst', host: 'h1' }, query: {}, headers: {}, socket: {}, app: { locals: { getRemoteFs: () => rfs, safeFs: pool(W_LIVE) } }, _transferOp: op };
      const p = R.__doMove(req, R.__opSink(op, id));
      const formed = await factOr(startedP, p);   // the press while the agent's op runs (held from the branch's first line)
      ask(R, 'delete', id); const during = ask(R, 'get', id).body.status;
      release(); await p;
      return { formed, during, after: ask(R, 'get', id).body };
    };
    const NODEVM = routes(anchored(anchored(FILES, "      if (op && await deviceRoad(R)) { op.holdsCancel = true; op.cancelRoad = 'device-move'; op.cancel = () => { }; }\n", '', 'the device move held'), TOPHOLD_MOVE, '', 'the move\'s hold from the branch\'s first line'), 'nodevm');
    const dm = await devMove(LIVE, 'a'), dmr = await devMove(NODEVM, 'r');
    const dmWords = speak('en', () => P.en.cancelEndWords(P.en.cancelEndOf({ ok: true, pressed: true, uncarried: dm.after.cancelUncarried, road: dm.after.cancelRoad }), 'big.bin'));
    if (!dm.formed || !dmr.formed) notFormed('(d) a device\'s own move pressed while it runs', 'the agent\'s move never started');
    else ok(dm.during === 'running' && dm.after.status === 'done' && dm.after.cancelUncarried === true && dm.after.cancelRoad === 'device-move' && /was moved by that machine's own agent/.test(dmWords) && dmr.during === 'cancelled',
      `(d) a device's own MOVE: the press HELD (the row «${dm.during}» while it ran), said «${dmWords}» — RED (the release, in a copy): «${dmr.during}» at the press while the move ran on`, JSON.stringify({ dm: dm.after, dmr: dmr.after }));
    // (a3) THIS MACHINE (主开发 r9447 (1)): a top-level LINK to a file over the piece threshold, a Cancel's mark handed — the walk reads the LINK
    // (lstat): copied AS THE LINK by the walk itself (r12885; the release's walk by one fs.cpSync), its target written absolute as Node's copy
    // writes it, never followed, never in pieces — RED (the walk follows the link in its own read, in a copy): a regular file with the target's bytes
    const linkHere = async (workerPath, tag) => {
      const Pl = new SF15({ poolSize: 1, name: 'transfer-cancel-end', ...(workerPath ? { workerPath } : {}) }); pools.push(Pl);
      const d = scene(), target = path.join(d, 'big.bin'), src = path.join(d, 'big-link'), dest = path.join(d, 'big-link-copy');
      big(target); fs.symlinkSync('big.bin', src);
      const e = await Pl.call('copy', { src, dest, overwrite: false, tag: `t${tag}`, cancel: path.join(d, `mark-${tag}`), shown: dest, piece: PIECE_FREE }).then(() => null, (x) => x);
      let st = null; try { st = fs.lstatSync(dest); } catch { }
      return { e, link: !!st && st.isSymbolicLink() && path.resolve(d, fs.readlinkSync(dest)) === target, file: !!st && st.isFile(), stages: stageOf(d, 'big-link-copy') };
    };
    const FOLLOWED = MC.write(SFW_REL, anchored(anchored(SFW, "const [s, d] = stack.pop(), l = fs.lstatSync(s);", "const [s, d] = stack.pop(), l = fs.statSync(s);", 'the walk reads the link itself'), "    try { rfd = fs.openSync(s, fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW || 0) | (fs.constants.O_NONBLOCK || 0)); }   // r12956 (a): no-follow (a link swapped in is refused by the open) and non-blocking (a pipe swapped in never holds the worker)\n    catch (oe) { if (oe && oe.code === 'ELOOP') throw noLonger(s); throw oe; }\n", "    rfd = fs.openSync(s, 'r');\n", 'the open as the release had it (r12956 (a) cut too)'), 'w-followed');
    const lh = await linkHere(null, 'lh'), lhr = await linkHere(FOLLOWED, 'lhr');
    ok(lh.e === null && lh.link && lh.stages.length === 0 && lhr.e === null && lhr.file,
      `(a3) this machine: a top-level link to a 4 MiB file (pieces from 1 MiB, a mark handed) copied as the link, never in pieces — RED (the walk follows it, in a copy): a regular file`, JSON.stringify({ e: lh.e && lh.e.message }));
    // (l) 主开发 r9453 (a): ONE MODE RULE, every size, the source's EXACT mode — on THIS machine a file over the piece threshold comes out 666 like a
    // smaller one (the open's mode is cut by the hub's mask; fchmod gives it back); its answer says it was written in pieces, a smaller one's does
    // not — RED (no fchmod, in a copy): the large file's mode cut by the mask
    const modeHere = async (workerPath, tag, size) => {
      const Pl = new SF15({ poolSize: 1, name: 'transfer-cancel-end', ...(workerPath ? { workerPath } : {}) }); pools.push(Pl);
      const d = scene(), src = path.join(d, 'm.bin'), dest = path.join(d, 'm-copy.bin'); big(src, size); fs.chmodSync(src, 0o666);
      const res = await Pl.call('copy', { src, dest, overwrite: false, tag: `t${tag}`, cancel: path.join(d, `mark-${tag}`), shown: dest, piece: PIECE_FREE }).then((x) => x, (e) => ({ failed: e && e.message }));
      return { res, mode: fs.existsSync(dest) ? modeOf(dest) : null };
    };
    const NOFCHMOD = MC.write(SFW_REL, anchored(SFW, "    fs.fchmodSync(wfd, mode);   // 主开发 r9453 (a): the source's EXACT mode (the open's is cut by the hub's mask), as cpSync gives a smaller file — the two bits never (r12427)\n", '', 'the exact mode'), 'w-nofchmod');
    const mh = await modeHere(null, 'mh', 4 * 1024 * 1024), jms = await modeHere(null, 'jms', 64 * 1024), mhr = await modeHere(NOFCHMOD, 'mhr', 4 * 1024 * 1024);
    ok(mh.mode === 0o666 && !!mh.res && mh.res.pieces === true && jms.mode === 0o666 && !!jms.res && !jms.res.pieces && mhr.mode !== null && mhr.mode !== 0o666,
      `(l) this machine: a file in pieces comes out ${mh.mode && mh.mode.toString(8)} as a smaller one (${jms.mode && jms.mode.toString(8)}), its answer «pieces» ${mh.res && mh.res.pieces} — RED (no fchmod, in a copy): ${mhr.mode && mhr.mode.toString(8)}`, JSON.stringify({ mh: mh.res, jms: jms.res }));
    // (l3) 主开发 r12427 / r12885: NO STAGED FILE CARRIES EITHER BIT WHILE ITS BYTES ARE WRITTEN — a set-group source WITHOUT group execute
    // (2644: the kernel keeps that bit through its owner's own writes, where it clears a set-user bit at the first write of a writer without
    // the privilege — so on a hub that is not root no stage holds a set-user bit past its first write, and only this bit can show the rule)
    // copied in pieces: its stage, read while the pieces are written, carries neither bit; the landed file, owned as its source, has its 2644
    // back (the stage's sync walk gives it), a small one the same — RED (the stage given the source's whole mode, a copy: the mode and Node's
    // copy as they were): the stage carries the bit mid-write
    const NOBITSTAGE = MC.write(SFW_REL, anchored(anchored(SFW, "mode = f.mode & 0o7777 & ~BITS;", "mode = f.mode & 0o7777;", 'the stage given the whole mode'), "bits = !!(l && l.isFile() && (l.mode & BITS));", "bits = false;", 'a small file carrying a bit by Node\'s copy'), 'w-bitstage');
    const stageBits = async (workerPath, tag, size) => {
      const Pl = new SF15({ poolSize: 1, name: 'transfer-cancel-end', ...(workerPath ? { workerPath } : {}) }); pools.push(Pl);
      const d = scene(), src = path.join(d, 's.bin'), dest = path.join(d, 's-copy.bin'), stage = `${dest}.vs-partial-t${tag}`; big(src, size); fs.chmodSync(src, 0o2644);
      let seen = 0, looks = 0, done = false;
      const pr = Pl.call('copy', { src, dest, overwrite: false, tag: `t${tag}`, cancel: path.join(d, `mark-${tag}`), shown: dest, piece: PIECE }).then((x) => x, (e) => ({ failed: e && e.message })).finally(() => { done = true; });
      while (!done) { try { const st = fs.lstatSync(stage); if (st.size < size) { seen |= st.mode & 0o6000; looks++; } } catch { } await new Promise((r) => setTimeout(r, 2)); }   // r12885: ONE lstat a sample, its size and its mode together — while the pieces are written (its size below the whole; the seam's hold after each); once every byte is in, the sync walk gives the bits on the stage before its name is taken (the window kept, r12885)
      return { res: await pr, looks, seen, mode: fs.existsSync(dest) ? modeOf(dest) : null };
    };
    const sb = await stageBits(null, 'sb', 4 * 1024 * 1024), sbs = await stageBits(null, 'sbs', 64 * 1024), sbr = await stageBits(NOBITSTAGE, 'sbr', 4 * 1024 * 1024);
    if (!sb.looks || !sbr.looks) notFormed('(l3) the stage read while its pieces are written', `the stage was never seen mid-write (${sb.looks} / ${sbr.looks} looks)`);
    else ok(sb.seen === 0 && sb.mode === 0o2644 && sbs.mode === 0o2644 && sbr.seen !== 0,
      `(l3) 主开发 r12427 / r12885: a set-group source without group execute (2644) copied in pieces — its stage, read ${sb.looks} times while written, carries ${sb.seen ? sb.seen.toString(8) : 'neither bit'}; landed owned as its source ${sb.mode && sb.mode.toString(8)} (a small one ${sbs.mode && sbs.mode.toString(8)}) — RED (the stage given the whole mode, a copy): the stage carried ${sbr.seen.toString(8)}`, JSON.stringify({ sb: sb.res, sbs: sbs.res, sbr: sbr.res }));
    // (l4) 主开发 r12871 (1): THE BITS GIVEN ARE THE ONE READ's — the stage's sync walk gives a file the bits its copy READ, never a second look
    // at the source's path: (1a) a set-user source (4755) whose bit is taken off after its last piece is written and before the sync (the
    // seam's hold after that piece) lands 4755, what the copy read; (1b) a source with no bit REPLACED in that window by one carrying the
    // set-user bit lands with none — RED (the sync walk looking at the source's path again, a copy: the rule as this unit first had it, over
    // every file): (1a) lands 0755, (1b) 4755
    const TWOLOOK = MC.write(SFW_REL, anchored(SFW, "{ const b = bitsAt.get(p), allowed = b && lst.uid === b.uid && lst.gid === b.gid ? b.bits : 0; if ((lst.mode & BITS) !== allowed) fs.chmodSync(p, (lst.mode & 0o7777 & ~BITS) | allowed); }", "{ let ls = null; try { ls = fs.lstatSync(src + p.slice(part.length)); } catch { ls = null; } if (ls && (ls.mode & BITS) && lst.uid === ls.uid && lst.gid === ls.gid) fs.chmodSync(p, (lst.mode & 0o7777) | (ls.mode & BITS)); }", 'a second look at the source'), 'w-twolook');   // stale-pins: kept — the RED: a second look at the source's path
    const PIECE_HOLD = { at: 1024 * 1024, size: 1024 * 1024, holdMs: 300 };   // two 1 MiB pieces, a 300 ms hold after each: the last one's is the window before the sync
    const oneRead = async (workerPath, tag, from, change) => {
      const Pl = new SF15({ poolSize: 1, name: 'transfer-cancel-end', ...(workerPath ? { workerPath } : {}) }); pools.push(Pl);
      const d = scene(), src = path.join(d, 'o.bin'), dest = path.join(d, 'o-copy.bin'), stage = `${dest}.vs-partial-t${tag}`, n = 2 * 1024 * 1024; big(src, n); fs.chmodSync(src, from);
      let acted = false, done = false;
      const pr = Pl.call('copy', { src, dest, overwrite: false, tag: `t${tag}`, cancel: path.join(d, `mark-${tag}`), shown: dest, piece: PIECE_HOLD }).then((x) => x, (e) => ({ failed: e && e.message })).finally(() => { done = true; });
      while (!done && !acted) { let sz = -1; try { sz = fs.statSync(stage).size; } catch { } if (sz === n) { change(src, d); acted = true; } else await new Promise((r) => setTimeout(r, 2)); }   // every byte written, the sync not yet begun
      const res = await pr;
      return { res, acted, mode: fs.existsSync(dest) ? modeOf(dest) : null, srcMode: modeOf(src) };
    };
    const takeOff = (src) => fs.chmodSync(src, 0o755);
    const replaceBy = (src, d) => { const nw = path.join(d, 'o.new'); big(nw, 2 * 1024 * 1024); fs.chmodSync(nw, 0o4755); fs.renameSync(nw, src); };
    const [o1a, o1b, o1ar, o1br] = await Promise.all([oneRead(null, 'o1a', 0o4755, takeOff), oneRead(null, 'o1b', 0o755, replaceBy), oneRead(TWOLOOK, 'o1ar', 0o4755, takeOff), oneRead(TWOLOOK, 'o1br', 0o755, replaceBy)]);   // at once: four pools, four threads (the suite's fast row)
    const m8 = (x) => (x.mode === null ? 'nothing' : x.mode.toString(8));
    if (![o1a, o1b, o1ar, o1br].every((x) => x.acted)) notFormed('(l4) the source changed between the copy and the sync', `the stage was never seen whole before the copy ended (${[o1a, o1b, o1ar, o1br].map((x) => x.acted).join(' / ')})`);
    else ok(o1a.mode === 0o4755 && o1a.srcMode === 0o755 && o1b.mode === 0o755 && o1b.srcMode === 0o4755 && o1ar.mode === 0o755 && o1br.mode === 0o4755,
      `(l4) 主开发 r12871 (1): the bits are the copy's one read — (1a) a set-user source whose bit went off before the sync lands ${m8(o1a)}; (1b) a source with no bit replaced by a set-user one lands ${m8(o1b)} — RED (a second look at the source's path, a copy): ${m8(o1ar)} and ${m8(o1br)}`, JSON.stringify({ o1a: o1a.res, o1b: o1b.res, o1ar: o1ar.res, o1br: o1br.res }));
    // (l7) 主开发 r12955 (1): AFTER THE SYNC WALK A STAGED FILE HOLDS EXACTLY THE BITS THE ONE READ ALLOWS — a source with no bit at the walk's
    // read gains the set-user bit before its copy (the suite's own seam, afterRead: never a race); Node's one-item copy reads its mode again
    // and gives it; the sync walk takes it away (no entry: none allowed) — RED (45ec1f612's sync that only gives, a copy): the bit lands.
    // 主开发 r13007 (B): ON THE CARRIED ROAD EVERYTHING COMES FROM THE ONE OPEN DESCRIPTOR — a set-user source (4755) whose name is swapped
    // after the walk's read (by rename) for another regular file lands AS THAT FILE: its bytes, its mode, its bits only where it stands owned
    // as its owner pair (one with no bit: none; one with 4755 owned as the stage: its bit with its bytes); a delete and make (the disk may
    // give the same file number) the same; a LINK swapped in refused by the open «it was no longer there»; a file that grows after the open
    // lands at the descriptor's size, one that shrinks is refused by its code — RED (the mode and the bits from the walk's read, a copy): the
    // first file's 4755 over the other file's bytes
    const SEAM = (text) => text + '\nmodule.exports.__stageCopy = stageCopy;   // the suite\'s handle on the stage (this copy only)\n', W_SEAMED = worker(SEAM(SFW), 'w-seamed');
    const W_GIVEONLY = worker(SEAM(anchored(SFW, "{ const b = bitsAt.get(p), allowed = b && lst.uid === b.uid && lst.gid === b.gid ? b.bits : 0; if ((lst.mode & BITS) !== allowed) fs.chmodSync(p, (lst.mode & 0o7777 & ~BITS) | allowed); }", "{ const b = bitsAt.get(p); if (b && lst.uid === b.uid && lst.gid === b.gid) fs.chmodSync(p, (lst.mode & 0o7777) | b.bits); }", 'the sync that only gives (45ec1f612)')), 'w-giveonly');   // stale-pins: kept — the RED: the train unit's tip
    const gains = (W, tag) => { const d = scene(), src = path.join(d, 'x.bin'), dest = path.join(d, 'x-copy.bin'); fs.writeFileSync(src, 'x'); fs.chmodSync(src, 0o755);
      let err = null; try { W.__stageCopy(src, dest, tag, true, { afterRead: (s) => { if (s === src) fs.chmodSync(src, 0o4755); } }); } catch (e) { err = (e && e.code) || 'failed'; }
      return { err, mode: fs.existsSync(dest) ? modeOf(dest) : null, srcMode: modeOf(src) }; };
    const g1 = gains(W_SEAMED, 'tl7a'), g1r = gains(W_GIVEONLY, 'tl7b');
    ok(!g1.err && g1.srcMode === 0o4755 && g1.mode === 0o755 && g1r.mode === 0o4755, `(l7) 主开发 r12955 (1): a source with no bit at the walk's read that gains 4755 before its copy lands ${g1.mode && g1.mode.toString(8)} (none allowed: no entry) — RED (the sync that only gives, a copy): ${g1r.mode && g1r.mode.toString(8)}`, JSON.stringify({ g1, g1r }));
    const W_FROMREAD = worker(SEAM(anchored(anchored(SFW, "mode = f.mode & 0o7777 & ~BITS;", "mode = l.mode & 0o7777 & ~BITS;", 'the mode from the walk\'s read'), "return { bits: f.mode & BITS, uid: f.uid, gid: f.gid };", "return { bits: l.mode & BITS, uid: l.uid, gid: l.gid };", 'the bits from the walk\'s read')), 'w-fromread');   // stale-pins: kept — the RED: the walk's read over another file's bytes
    const swapIn = (W, tag, how, otherMode) => { const d = scene(), src = path.join(d, 'p.bin'), dest = path.join(d, 'p-copy.bin'), other = path.join(d, 'other.bin'); fs.writeFileSync(src, 'MINE'); fs.chmodSync(src, 0o4755); fs.writeFileSync(other, 'OTHER'); fs.chmodSync(other, otherMode);
      const seam = (s) => { if (s !== src) return;
        if (how === 'remake') { fs.rmSync(src); fs.writeFileSync(src, 'OTHER'); fs.chmodSync(src, otherMode); return; }   // a delete and make: the disk may give the same file number
        const nw = `${src}.new`; if (how === 'link') fs.symlinkSync(other, nw); else fs.copyFileSync(other, nw); fs.chmodSync(nw, otherMode); fs.renameSync(nw, src); };
      let err = null; try { W.__stageCopy(src, dest, tag, true, { afterRead: seam }); } catch (e) { err = (e && e.code) || 'failed'; }
      return { err, landed: fs.existsSync(dest) ? `${modeOf(dest).toString(8)} ${fs.readFileSync(dest, 'utf8')}` : null }; };
    const b1a = swapIn(W_SEAMED, 'tb1a', 'file', 0o640), b1ar = swapIn(W_FROMREAD, 'tb1ar', 'file', 0o640), b1b = swapIn(W_SEAMED, 'tb1b', 'file', 0o4755), b2 = swapIn(W_SEAMED, 'tb2', 'remake', 0o640), b3 = swapIn(W_SEAMED, 'tb3', 'link', 0o640);
    ok(!b1a.err && b1a.landed === '640 OTHER' && !b1b.err && b1b.landed === '4755 OTHER' && !b2.err && b2.landed === '640 OTHER' && b3.err === 'ENOENT' && b3.landed === null && b1ar.landed === '4755 OTHER',
      `(l7) 主开发 r13007 (B): everything from the one open descriptor — another regular file swapped in lands as itself: «${b1a.landed}» (it had no bit), «${b1b.landed}» (its own 4755, owned as the stage); a delete and make «${b2.landed}»; a link swapped in refused ${b3.err} («it was no longer there») — RED (the mode and the bits from the walk's read, a copy): «${b1ar.landed}»`, JSON.stringify({ b1a, b1ar, b1b, b2, b3 }));
    // (B) (4): a file that GROWS after the open lands at the descriptor's size; one that SHRINKS fails by its code — the real thread, two
    // 1 MiB pieces with a hold after each: the source changed during the first hold (after the open)
    const sizeRun = async (tag, change) => {
      const Pl = new SF15({ poolSize: 1, name: 'transfer-cancel-end' }); pools.push(Pl);
      const d = scene(), src = path.join(d, 'g.bin'), dest = path.join(d, 'g-copy.bin'), stage = `${dest}.vs-partial-t${tag}`, n = 2 * 1024 * 1024; big(src, n);
      let acted = false, done = false;
      const pr = Pl.call('copy', { src, dest, overwrite: false, tag: `t${tag}`, cancel: path.join(d, `mark-${tag}`), shown: dest, piece: PIECE_HOLD }).then((x) => x, (e) => ({ failed: (e && e.params && e.params.why) || (e && e.message) })).finally(() => { done = true; });
      while (!done && !acted) { let sz = -1; try { sz = fs.statSync(stage).size; } catch { } if (sz >= 1024 * 1024) { change(src); acted = true; } else await new Promise((r) => setTimeout(r, 2)); }
      const res = await pr; return { acted, res, size: fs.existsSync(dest) ? fs.statSync(dest).size : null }; };
    const grew = await sizeRun('bg', (src) => fs.appendFileSync(src, Buffer.alloc(1024 * 1024))), shrank = await sizeRun('bs', (src) => fs.truncateSync(src, 1536 * 1024));
    if (!grew.acted || !shrank.acted) notFormed('(l7) (B) (4) a source that grows or shrinks after the open', 'the first piece was never seen before the copy ended');
    else ok(!grew.res.failed && grew.size === 2 * 1024 * 1024 && !!shrank.res.failed && shrank.size === null, `(l7) 主开发 r13007 (B) (4): a file that grew after the open lands at the descriptor's size (${grew.size} bytes, no refusal); one that shrank is refused («${shrank.res.failed}»), nothing landed`, JSON.stringify({ grew, shrank }));
    // (l8) 主开发 r12956: (a) THE OPEN ITSELF — a set-user source swapped after the walk's read for a PIPE: the carried road opens no-follow and
    // non-blocking, so the identity check refuses it at once «it was no longer there» — RED (the open blocking, a copy): the worker is HELD on
    // the pipe (each in a CHILD, the red ended by its bound). (b) THE TWO MOVE ROADS SAY THE CODED SENTENCE — a move across devices to a new
    // name of a folder holding a socket two levels down (with its row), and a socket moved with Replace onto a file across devices (moveOver's
    // stage): the person reads «nothing landed in …: <the item's path>: it is a socket, a pipe or a device, which cannot be copied» — RED (the
    // two roads unwrapped, copies): the raw line with a base name. (c) ONE SENTENCE FOR ONE KIND — a folder holding a socket moved with
    // Replace onto a standing folder across devices (moveMerge): the same why — RED (its old refusal, a copy): «it could not be copied». (d)
    // THE MERGE REFUSES A SPECIAL ITEM BEFORE ANYTHING IS REPLACED — a copy with Replace onto a standing folder of a source holding a socket
    // and a file that stands there: nothing landed, the item named, the standing file UNCHANGED — RED (no such refusal in the first pass, a
    // copy): the walk meets the socket only after the count, a stop «landed N of M» (files replaced where the walk reached them first)
    { const CPA = require('node:child_process'), NODE8 = process.version;
      const tipFile = MC.write(SFW_REL, SEAM(SFW), 'w-l8-tip');
      const blockFile = MC.write(SFW_REL, SEAM(anchored(SFW, " | (fs.constants.O_NONBLOCK || 0)); }", "); }", 'the open blocking')), 'w-l8-block');   // stale-pins: kept — the RED: an open that waits on a pipe
      const pipeSwap = (file) => { const d = scene(), src = path.join(d, 'p.bin'), dest = path.join(d, 'p-copy.bin'); fs.writeFileSync(src, 'MINE'); fs.chmodSync(src, 0o4755); const js = path.join(d, 'swap.cjs');
        fs.writeFileSync(js, `const fs = require('fs'), cp = require('child_process'); const W = require(process.argv[2]); const src = process.argv[3]; try { W.__stageCopy(src, process.argv[4], 'tl8', true, { afterRead: (s) => { if (s !== src) return; fs.rmSync(src); cp.spawnSync('mkfifo', [src]); } }); console.log('landed'); } catch (e) { console.log('refused ' + (e && e.code)); }\n`);
        const r = CPA.spawnSync(process.execPath, [js, file, src, dest], { cwd: d, encoding: 'utf8', timeout: 8000, stdio: ['ignore', 'pipe', 'pipe'] });
        return r.signal ? `HELD — ended by its bound (${r.signal})` : String(r.stdout || '').trim() || `exit ${r.status}`; };
      const a8 = pipeSwap(tipFile), a8r = pipeSwap(blockFile);
      ok(a8 === 'refused ENOENT' && /^HELD/.test(a8r), `(l8) (a) r12956, on Node ${NODE8}: a set-user source swapped for a pipe after the read is refused at once, ${a8.replace(/^refused /, '')} («it was no longer there») (the open no-follow and non-blocking, then the identity check) — RED (the open blocking, a copy, in a child): ${a8r}`);
      const wordsOf = (body) => speak('en', () => P.en.fsErrorText(body || {}));
      const listenAt = async (p) => { const srv = require('node:net').createServer(); await new Promise((res, rej) => { srv.once('error', rej); srv.listen(p, res); }); return srv; };
      const close = (srv) => new Promise((r) => srv.close(() => r()));
      let shm8 = null; try { if (fs.statSync('/dev/shm').dev !== fs.statSync(ROOT).dev) shm8 = fs.mkdtempSync('/dev/shm/vs-tce8-'); } catch { shm8 = null; }
      const W_UNWRAPPED = worker(anchored(anchored(SFW, "      if (cancel) { specialSaid(() => stageCopy(src, dest, tag, !overwrite, { cancel, piece }), src, shown || path.dirname(dest)); fs.rmSync(src", "      if (cancel) { stageCopy(src, dest, tag, !overwrite, { cancel, piece }); fs.rmSync(src", 'the move across devices unwrapped'), "  const part = specialSaid(() => stagePart(src, dest, t), src, shown || path.dirname(dest));", "  const part = stagePart(src, dest, t);", 'moveOver\'s stage unwrapped'), 'w-unwrapped');   // stale-pins: kept — the RED: the two move roads as they were
      const W_OLDKIND = worker(anchored(SFW, "          else throw kindNotCopied(sp, sl);", "          else throw Object.assign(new Error('not a file or a link: it is not moved across disks'), { code: 'ENOTSUP' });", 'moveMerge\'s old refusal'), 'w-oldkind');   // stale-pins: kept — the RED: another code for the same kind
      if (!shm8) notFormed('(l8) (b) and (c) the move roads across devices', '/dev/shm is absent here or not another file system than the scene\'s');
      else try {
        const moveNew = async (W, i) => { const top = path.join(shm8, `b${i}`), src = path.join(top, 'tree'); fs.mkdirSync(path.join(src, 'a', 'b'), { recursive: true }); fs.writeFileSync(path.join(src, 'f.txt'), 'f'); const srv = await listenAt(path.join(src, 'a', 'b', 's.sock'));
          try { const d = scene(), dest = path.join(d, 'moved'); const rc = await call(LIVE.__doMove, { src, dest }, { W, op: running(dest) }); return { code: rc.code, words: wordsOf(rc.body).split(d).join('<scene>') }; } finally { await close(srv); } };
        const moveOverSock = async (W, i) => { const top = path.join(shm8, `o${i}`); fs.mkdirSync(top); const src = path.join(top, 's.sock'); const srv = await listenAt(src);
          try { const d = scene(), dest = path.join(d, 'stands.txt'); fs.writeFileSync(dest, 'stood'); const rc = await call(LIVE.__doMove, { src, dest, overwrite: true }, { W, op: running(dest) }); return { code: rc.code, words: wordsOf(rc.body).split(d).join('<scene>'), stood: fs.readFileSync(dest, 'utf8') }; } finally { await close(srv); } };
        const moveMergeSock = async (W, i) => { const top = path.join(shm8, `m${i}`), src = path.join(top, 'tree'); fs.mkdirSync(path.join(src, 'a', 'b'), { recursive: true }); fs.writeFileSync(path.join(src, 'a.txt'), 'a'); const srv = await listenAt(path.join(src, 'a', 'b', 's.sock'));
          try { const d = scene(), dest = path.join(d, 'stands'); fs.mkdirSync(dest); fs.writeFileSync(path.join(dest, 'kept.txt'), 'k'); const rc = await call(LIVE.__doMove, { src, dest, overwrite: true }, { W, op: running(dest) }); return { code: rc.code, words: wordsOf(rc.body).split(d).join('<scene>') }; } finally { await close(srv); } };
        const WHY8 = 'it is a socket, a pipe or a device, which cannot be copied';
        const b1 = await moveNew(W_LIVE, 0), b1r = await moveNew(W_UNWRAPPED, 1), b2 = await moveOverSock(W_LIVE, 2), b2r = await moveOverSock(W_UNWRAPPED, 3);
        ok(b1.code === 400 && b1.words.includes(path.join('a', 'b', 's.sock')) && b1.words.includes(WHY8) && b2.code === 400 && b2.words.includes('s.sock') && b2.words.includes(WHY8) && b2.stood === 'stood' && !b1r.words.includes(WHY8) && !b2r.words.includes(WHY8),
          `(l8) (b) r12956, on Node ${NODE8}: the move across devices to a new name says «${b1.words}»; moveOver's stage says «${b2.words}» (the standing file stays: ${b2.stood}) — RED (the two roads unwrapped, copies): «${b1r.words}» · «${b2r.words}»`, JSON.stringify({ b1, b1r, b2, b2r }));
        const c1 = await moveMergeSock(W_LIVE, 4), c1r = await moveMergeSock(W_OLDKIND, 5);
        ok(c1.code === 400 && c1.words.includes(WHY8) && c1.words.includes(path.join('a', 'b', 's.sock')) && /it could not be copied/.test(c1r.words), `(l8) (c) r12956, on Node ${NODE8}: a folder holding a socket moved with Replace onto a standing folder across devices says «${c1.words}» — RED (moveMerge's old refusal, a copy): «${c1r.words}»`, JSON.stringify({ c1, c1r }));
      } finally { try { fs.rmSync(shm8, { recursive: true, force: true }); } catch { } }
      const W_LATE = worker(anchored(SFW, "if (found.at) throw kindNotCopied(found.at[0], found.at[1]); ", "", 'the first pass\'s refusal'), 'w-late');   // stale-pins: kept — the RED: the walk meets the item only after files were replaced
      const mergeSock = async (W) => { const d = scene(), src = path.join(d, 'tree'), dest = path.join(d, 'stands'); fs.mkdirSync(path.join(src, 'a', 'b'), { recursive: true }); fs.writeFileSync(path.join(src, 'f.txt'), 'NEW'); fs.mkdirSync(dest); fs.writeFileSync(path.join(dest, 'f.txt'), 'OLD');
        const srv = await listenAt(path.join(src, 'a', 'b', 's.sock'));
        try { const rc = await call(LIVE.__doCopy, { src, dest, overwrite: true }, { W, op: running(dest) }); return { code: rc.code, words: wordsOf(rc.body).split(d).join('<scene>'), standing: fs.readFileSync(path.join(dest, 'f.txt'), 'utf8') }; } finally { await close(srv); } };
      const d1 = await mergeSock(W_LIVE), d1r = await mergeSock(W_LATE);
      ok(d1.code === 400 && /^nothing landed in /.test(d1.words) && d1.words.includes(path.join('a', 'b', 's.sock')) && d1.standing === 'OLD' && /^landed \d+ of \d+ in /.test(d1r.words),
        `(l8) (d) r12956, on Node ${NODE8}: a copy with Replace of a source holding a socket refuses before anything is replaced — «${d1.words}», the standing f.txt «${d1.standing}» — RED (no refusal in the first pass, a copy): the walk meets it only after the count, as a stop «${d1r.words}» (f.txt «${d1r.standing}»: replaced where the walk reached it first)`, JSON.stringify({ d1, d1r }));
    }
    // (l5) 主开发 r12885 / r12900: THE WALK DECIDES EVERY KIND FROM ITS ONE lstat, EACH LINK AS WRITTEN — MEASURED kind by kind on this machine's Node (its version in every
    // line) against the release's two roads: its plain road (Node's recursive copy) and its walk (a paste with its transfer row: Node's
    // one-item copy of every item that is not a folder). Trees: files (0640, 0755, a set-user one owned as its source), an empty folder,
    // folders 0750 and 2775, links relative and absolute to a file and to a folder, a dangling link, a hard-link pair; a link that names
    // itself; a pipe, a socket, an unreadable file (a device is not formed: only root makes one). THE LAW HOLDS: this tip lands every entry
    // the release's plain road lands, each link a link with the target that road writes, the set-user file 4755 where it stands owned as its
    // source (the bits rule; what the release's roads gave it is printed), the link that names itself a link; a pipe and a socket refused by
    // ESPECIAL (ours); an unreadable file as the release's plain road — RED (a walk following links, a copy): the whole tree differs. THE
    // RELEASE's WALK on the whole tree (the shipped bug, r12885): refused where Node's one-item copy refuses a link to a folder or a dangling
    // link — on a Node where it lands, that red cannot show and is said NOT FORMED by name, never a silent pass
    const PLAIN_REL = MC.write(SFW_REL, anchored(anchored(SFW, "    {   // a file alone is one step of the same walk; with no Cancel the same walk too (r12427: never Node's recursive copy, which gives a bit)\n", "    if (o.cancel) {   // a file alone is one step of the same walk\n", 'the walk only with a Cancel'), "      for (const [d, m] of modes.reverse()) fs.chmodSync(d, m);\n    }\n", "      for (const [d, m] of modes.reverse()) fs.chmodSync(d, m);\n    } else fs.cpSync(src, part, { recursive: true });\n", 'the release\'s recursive copy'), 'w-plainrel');   // stale-pins: kept — the release's plain road, the table's oracle
    const REL_WALK_TEXT = anchored(anchored(SFW, "        if (l.isSymbolicLink()) { copyLink(s, d); continue; }   // r12885: a link copied by the walk itself, never by Node's one-item copy\n        if (!l.isFile()) throw kindNotCopied(s, l);   // r12885: a pipe, a socket, a device — refused by a code of ours, by its source path\n", '', 'the release\'s walk: Node\'s one-item copy of every item that is not a folder'), "        { const got = copyOneCarried(s, d, o, l); if (got && got.bits) bitsAt.set(d, got); }   // row B-420a: a large file in pieces, the mark read between them; r13007 (B): the map entry from the OPEN DESCRIPTOR's own stat\n", "        fs.cpSync(s, d);\n", 'the release\'s walk: Node\'s one-item copy of every file, no bits of ours');   // the FOLLOW (r12904's truth table): the release's walk WHOLE — its files by Node's one-item copy, no bits of ours (the train unit's oracle kept the tip's own piece loop and sync)
    const REL_WALK = MC.write(SFW_REL, REL_WALK_TEXT, 'w-relwalk');   // stale-pins: kept — the release's walk, the table's oracle and the bug's red
    const FOLLOW = MC.write(SFW_REL, anchored(SFW, "const [s, d] = stack.pop(), l = fs.lstatSync(s);", "const [s, d] = stack.pop(), l = fs.statSync(s);", 'a walk following links'), 'w-follow');
    const kindTree = async (top, what) => {
      fs.mkdirSync(top, { recursive: true }); fs.chmodSync(top, 0o755);
      const at = (n) => path.join(top, n), file = (n, m) => { fs.writeFileSync(at(n), `${what} ${n}\n`); fs.chmodSync(at(n), m); };
      file('f640', 0o640);
      if (what === 'all') {
        file('f755', 0o755); file('fsu', 0o4755);
        fs.mkdirSync(at('empty')); fs.chmodSync(at('empty'), 0o700);
        fs.mkdirSync(at('d750')); file('d750/x', 0o644); fs.chmodSync(at('d750'), 0o750);
        fs.mkdirSync(at('sg')); file('sg/y', 0o644); fs.chmodSync(at('sg'), 0o2775);
        fs.symlinkSync('f640', at('rl-f')); fs.symlinkSync('d750', at('rl-d')); fs.symlinkSync(at('f640'), at('al-f')); fs.symlinkSync(at('d750'), at('al-d')); fs.symlinkSync('nowhere', at('dangling'));
        file('h1', 0o644); fs.linkSync(at('h1'), at('h2'));
        return { ok: true };
      }
      if (what === 'pipe') { const r = CP.spawnSync('mkfifo', [at('p')], { stdio: 'ignore' }); return r.status === 0 ? { ok: true } : { ok: false, why: `mkfifo: ${(r.error && r.error.code) || r.status}` }; }
      if (what === 'socket') { const srv = require('node:net').createServer(); try { await new Promise((res, rej) => { srv.once('error', rej); srv.listen(at('s.sock'), res); }); } catch (e) { return { ok: false, why: `a socket: ${(e && e.code) || e}` }; } return { ok: true, close: () => new Promise((r) => srv.close(() => r())) }; }
      if (what === 'unreadable') { file('u', 0o000); return { ok: true }; }
      if (what === 'self') { fs.symlinkSync('self', at('self')); return { ok: true }; }   // a link that names itself
      if (what === 'bits') { file('u4755', 0o4755); file('g2755', 0o2755); file('g2644', 0o2644); fs.writeFileSync(at('e4755'), ''); fs.chmodSync(at('e4755'), 0o4755); return { ok: true }; }   // the two bits, each written before its mode
      return { ok: false, why: `no tree ${what}` };
    };
    const listOf = (top, srcTop) => { const out = [];
      const walk = (p, rel) => { const st = fs.lstatSync(p), kind = st.isSymbolicLink() ? 'link' : st.isDirectory() ? 'folder' : st.isFile() ? 'file' : 'other';
        let bytes = '';
        if (kind === 'file') { try { bytes = fs.readFileSync(p).equals(fs.readFileSync(path.join(srcTop, rel))) ? ' its bytes' : ' other bytes'; } catch (e) { bytes = ` unread ${e && e.code}`; } }
        out.push(`${rel || '.'} ${kind}${kind === 'link' ? ` → ${fs.readlinkSync(p).split(srcTop).join('<src>')}` : ` ${(st.mode & 0o7777).toString(8)}`}${kind === 'file' ? ` ×${st.nlink}${bytes}` : ''}`);
        if (kind === 'folder') for (const n of fs.readdirSync(p).sort()) walk(path.join(p, n), rel ? `${rel}/${n}` : n); };
      walk(top, ''); return out; };
    const plainRun = async (workerPath, what, cancel = false) => {
      const Pl = new SF15({ poolSize: 1, name: 'transfer-cancel-end', ...(workerPath ? { workerPath } : {}) }); pools.push(Pl);
      const d = scene(), src = path.join(d, 'tree'), dest = path.join(d, 'tree-copy'), made = await kindTree(src, what);
      if (!made.ok) return { formed: false, why: made.why };
      try {
        const res = await Pl.call('copy', { src, dest, overwrite: false, tag: 'tplain', ...(cancel ? { cancel: path.join(d, 'mark-plain'), shown: dest } : {}) }).then((x) => x, (e) => ({ failed: (e && e.code) || '(no code)' }));
        return { formed: true, got: res && res.failed ? `refused ${res.failed}` : fs.existsSync(dest) ? listOf(dest, src) : 'nothing landed', srcList: listOf(src, src) };   // r13259: the source's own listing (its folders' modes)
      } finally { if (made.close) await made.close(); }
    };
    const NODE = process.version, KIND_TREES = ['all', 'self', 'bits', 'pipe', 'socket', 'unreadable'];
    const NOT_ON_NODE = { formed: true, got: '(not run: Node 24\'s own copy ABORTS the whole process on a link that names itself — std::filesystem «Too many levels of symbolic links», measured at b6b16b0c0)' };   // never in this process
    const [kindRows, fol] = await Promise.all([Promise.all(KIND_TREES.map(async (what) => { const [tip, rel, walk] = await Promise.all([plainRun(null, what), what === 'self' ? NOT_ON_NODE : plainRun(PLAIN_REL, what), what === 'self' ? NOT_ON_NODE : plainRun(REL_WALK, what, true)]); return { what, tip, rel, walk }; })), plainRun(FOLLOW, 'all')]);   // at once: each tree its own scene and pool
    const saidOf = (g) => (Array.isArray(g) ? `${g.length} entries landed` : g), rowOf = (w) => kindRows.find((t) => t.what === w);
    const fsuOf = (g) => (Array.isArray(g) ? g.find((x) => x.startsWith('fsu ')) || '(none)' : '(none)'), noFsu = (g) => (Array.isArray(g) ? g.filter((x) => !x.startsWith('fsu ')) : g);
    for (const t of kindRows) if (!t.tip.formed || !t.rel.formed || !t.walk.formed) notFormed(`(l5) the ${t.what} tree`, t.tip.why || t.rel.why || t.walk.why);
    const whole = rowOf('all'), self = rowOf('self'), unread = rowOf('unreadable'), specials = ['pipe', 'socket'].map(rowOf), bitsRow = rowOf('bits');
    const BITS_WANT = ['u4755 file 4755 ', 'g2755 file 2755 ', 'g2644 file 2644 ', 'e4755 file 4755 '], bitsOf = (g) => (Array.isArray(g) ? BITS_WANT.map((w) => g.find((x) => x.startsWith(w.split(' ')[0] + ' ')) || `${w.split(' ')[0]} (none)`).join(', ') : g);
    const WRITTEN = ['al-d link → <src>/d750', 'al-f link → <src>/f640', 'dangling link → nowhere', 'rl-d link → d750', 'rl-f link → f640'], noLink = (g) => (Array.isArray(g) ? noFsu(g).filter((x) => !/ link → /.test(x)) : g);   // r12900: each link AS WRITTEN (the release's roads wrote a relative one resolved into the source: printed)
    // 主开发 r13259 (1): THE WHOLE TREE JUDGED BY THE RUNTIME's CLASS — on the DEFAULT class (Node 22: its plain road makes every folder with the
    // default mode) every line that is not a folder equals the plain road's, every folder of the walk holds its SOURCE's mode, every folder of the
    // plain road holds the default, the rows printed NAMED; on the carrying class the leg as it was (every line but the links the same)
    const FOLDER_RE = /^(.*) folder (\d+)$/, foldersOf = (g) => Object.fromEntries((Array.isArray(g) ? g : []).map((l) => l.match(FOLDER_RE)).filter(Boolean).map((m) => [m[1], m[2]])), noFolder = (g) => (Array.isArray(g) ? noLink(g).filter((x) => !FOLDER_RE.test(x)) : g);
    const L5_DEFAULT = RUNTIME.cls === 'default';
    const wholeSame = (tipGot, relGot, srcList) => (!L5_DEFAULT ? JSON.stringify(noLink(tipGot)) === JSON.stringify(noLink(relGot))
      : JSON.stringify(noFolder(tipGot)) === JSON.stringify(noFolder(relGot)) && (() => { const tf = foldersOf(tipGot), rf = foldersOf(relGot), sf = foldersOf(srcList); return Object.keys(tf).length > 0 && JSON.stringify(Object.keys(tf).sort()) === JSON.stringify(Object.keys(rf).sort()) && Object.keys(tf).every((k) => tf[k] === sf[k] && rf[k] === RUNTIME.DEF); })());
    ok(whole.tip.formed && whole.rel.formed && Array.isArray(whole.tip.got) && Array.isArray(whole.rel.got) && whole.rel.got.length === 16 && wholeSame(whole.tip.got, whole.rel.got, whole.tip.srcList) && WRITTEN.every((x) => whole.tip.got.includes(x)) && /^fsu file 4755 /.test(fsuOf(whole.tip.got))
      && self.tip.formed && Array.isArray(self.tip.got) && self.tip.got.includes('self link → self') && bitsRow.tip.formed && Array.isArray(bitsRow.tip.got) && BITS_WANT.every((w) => bitsRow.tip.got.some((x) => x.startsWith(w))) && specials.every((t) => !t.tip.formed || t.tip.got === 'refused ESPECIAL')
      && (!unread.tip.formed || !unread.rel.formed || JSON.stringify(unread.tip.got) === JSON.stringify(unread.rel.got)) && fol.formed && JSON.stringify(fol.got) !== JSON.stringify(whole.tip.got),
      `(l5) 主开发 r12885, on Node ${NODE} (the ${RUNTIME.cls} class${L5_DEFAULT ? ': the whole tree by r13259 — every line but a folder the same, the walk\'s folders their source\'s, the plain road\'s the default ' + RUNTIME.DEF : ''}): the walk decides every kind from its one lstat — ${kindRows.map((t) => `${t.what}: this tip ${saidOf(t.tip.got)} · the release's plain road ${saidOf(t.rel.got)} · its walk ${saidOf(t.walk.got)}`).join(' | ')}; the set-user file: this tip «${fsuOf(whole.tip.got)}», the release's plain road «${fsuOf(whole.rel.got)}», its walk «${fsuOf(whole.walk.got)}»; the bits tree (each file owned as its source): this tip «${bitsOf(bitsRow.tip.got)}», the release's plain road «${bitsOf(bitsRow.rel.got)}», its walk «${bitsOf(bitsRow.walk.got)}» — RED (a walk following links, a copy): ${saidOf(fol.got)}`, JSON.stringify({ node: NODE, kindRows, fol }));
    if (whole.walk.formed && Array.isArray(whole.walk.got)) notFormed('(l5) the release\'s walk refusing the whole tree (the shipped bug\'s red)', `on Node ${NODE} its one-item copy landed every link (${whole.walk.got.length} entries): that red cannot show on this Node`);
    else if (whole.walk.formed) ok(/^refused (ERR_FS_EISDIR|ENOENT)$/.test(whole.walk.got), `(l5) the release's walk, on Node ${NODE}, refuses the whole tree: ${whole.walk.got} (a link to a folder or a dangling link handed to Node's one-item copy, r12885) — this tip lands it`);
    for (const t of kindRows) console.log(`    TABLE ${NODE} ${t.what}: this tip ${JSON.stringify(t.tip.got)} · the release's plain road ${JSON.stringify(t.rel.got)} · its walk ${JSON.stringify(t.walk.got)}`);   // the measured table, whole
    if (L5_DEFAULT) console.log(`    NAMED ${NODE} (l5) the whole tree (r13259: the default class): the walk ${JSON.stringify(whole.tip.got)} · the release's plain road ${JSON.stringify(whole.rel.got)} · the source's folders ${JSON.stringify(foldersOf(whole.tip.srcList))}`);
    // r13259: THE RED CONTROL of the whole tree's judgment — a copy of the walk that makes its folders with the default mode (no mode given after
    // its items) fails it on BOTH classes: on the carrying class its folders differ from the plain road's, on the default class from their source's
    const L5_RED = MC.write(SFW_REL, anchored(SFW, "        if (l.isDirectory()) { fs.mkdirSync(d, { mode: 0o700 }); modes.push([d, l.mode & 0o7777]); for", "        if (l.isDirectory()) { fs.mkdirSync(d); for", 'folders made with the default mode'), 'w-l5-defmode');   // stale-pins: kept — the RED
    const l5r = await plainRun(L5_RED, 'all');
    if (!l5r.formed || !whole.rel.formed) notFormed('(l5) r13259 the red control', l5r.why || whole.rel.why || 'the tree did not form');
    else ok(Array.isArray(l5r.got) && Array.isArray(whole.rel.got) && !wholeSame(l5r.got, whole.rel.got, l5r.srcList), `(l5) r13259 RED CONTROL, on Node ${NODE} (the ${RUNTIME.cls} class): a walk that makes its folders with the default mode fails the whole tree's judgment — its folders ${JSON.stringify(foldersOf(l5r.got))}, the source's ${JSON.stringify(foldersOf(l5r.srcList))}, the plain road's ${JSON.stringify(foldersOf(whole.rel.got))}`, JSON.stringify(l5r));
    // (l6) 主开发 r12885 / r12889: THE LINE A PERSON MEETS NAMES THE ITEM AND ITS CAUSE — a paste to a new name through the REAL route, its
    // transfer row, of a folder holding a socket two levels down (a/b/s.sock): the stop names the socket itself (its path in the folder: the
    // walk's refusal carries the item's source path) and «it is a socket, a pipe or a device, which cannot be copied», in three languages;
    // nothing landed — RED (the release's walk, a copy: Node's one-item copy refuses it): the why names no kind
    const sockWords = async (W) => {
      const d = scene(), src = path.join(d, 'tree'), dest = path.join(d, 'tree-copy'); fs.mkdirSync(path.join(src, 'a', 'b'), { recursive: true }); fs.writeFileSync(path.join(src, 'a', 'f.txt'), 'f');
      const srv = require('node:net').createServer();
      try { await new Promise((res, rej) => { srv.once('error', rej); srv.listen(path.join(src, 'a', 'b', 's.sock'), res); }); } catch (e) { return { formed: false, why: `a socket: ${(e && e.code) || e}` }; }
      try {
        const rc = await call(LIVE.__doCopy, { src, dest }, { W, op: running(dest) });
        return { formed: true, code: rc.code, params: rc.body && rc.body.params, landed: fs.existsSync(dest), words: Object.fromEntries(['en', 'zh', 'ja'].map((l) => [l, speak(l, () => P[l].fsErrorText(rc.body || {})).split(d).join('<scene>')])) };
      } finally { await new Promise((r) => srv.close(() => r())); }
    };
    const [sw, swr] = await Promise.all([sockWords(W_LIVE), sockWords(worker(REL_WALK_TEXT, 'w-relwalk-route'))]);
    if (!sw.formed || !swr.formed) notFormed('(l6) a socket two levels down, its words', sw.why || swr.why);
    else ok(sw.code === 400 && !sw.landed && !!sw.params && sw.params.file === path.join('a', 'b', 's.sock') && sw.words.en.includes('s.sock') && sw.words.en.includes('it is a socket, a pipe or a device, which cannot be copied') && sw.words.zh.includes('它是套接字、管道或设备，无法复制') && sw.words.ja.includes('ソケット、パイプ、またはデバイスのため、コピーできません') && !swr.words.en.includes('it is a socket'),
      `(l6) 主开发 r12889, on Node ${NODE}: a socket two levels down — en «${sw.words.en}» · zh «${sw.words.zh}» · ja «${sw.words.ja}» — RED (the release's walk, a copy): «${swr.words.en}»`, JSON.stringify({ sw, swr }));
    // (m) 主开发 r12900: A LINK IS COPIED AS WRITTEN ON EVERY ROAD OF THIS MACHINE — through the REAL route on each road: the walk with its
    // transfer row (a paste with its row), the plain road (no row), the merge with Replace (onto a folder that stands). (m1) a tree with an
    // inner relative link (in → d/x): the copy's link resolves INSIDE THE COPY; (m3) a relative link that leaves the tree (out →
    // ../outside.txt), an absolute one (abs → the source's d/x) and a dangling one (gone → nowhere): each AS WRITTEN; (m2) a MOVE ACROSS
    // DEVICES of the same tree (from /dev/shm, the memory file system, to this scene's disk — both standing, no mount made), with its row
    // and without: the moved tree's inner link resolves inside the moved tree once its source is gone — RED (the train unit's tip, a copy:
    // the target resolved into the SOURCE): the copy's inner link resolves into the source, the moved one dangles
    const W_RESOLVED = worker(anchored(SFW, "const copyLink = (s, d) => { fs.symlinkSync(fs.readlinkSync(s), d); };", "const copyLink = (s, d) => { const t = fs.readlinkSync(s); fs.symlinkSync(path.isAbsolute(t) ? t : path.resolve(path.dirname(s), t), d); };", 'the target resolved into the source'), 'w-resolved');   // stale-pins: kept — the RED: the train unit's tip
    const linkTree = (top) => { fs.mkdirSync(path.join(top, 'd'), { recursive: true }); fs.writeFileSync(path.join(top, 'd', 'x'), 'x'); fs.writeFileSync(path.join(path.dirname(top), 'outside.txt'), 'o');
      fs.symlinkSync(path.join('d', 'x'), path.join(top, 'in')); fs.symlinkSync(path.join('..', 'outside.txt'), path.join(top, 'out')); fs.symlinkSync(path.join(top, 'd', 'x'), path.join(top, 'abs')); fs.symlinkSync('nowhere', path.join(top, 'gone')); };
    const linksOf = (dest, src) => { const rl = (n) => { try { return fs.readlinkSync(path.join(dest, n)); } catch { return null; } }; let inner = 'dangling'; try { const r = fs.realpathSync(path.join(dest, 'in')); inner = r === fs.realpathSync(path.join(dest, 'd', 'x')) ? 'inside' : r.startsWith(fs.realpathSync(path.dirname(dest))) ? 'into the source' : 'elsewhere'; } catch { }
      return { inner, out: rl('out'), abs: rl('abs') === path.join(src, 'd', 'x') ? 'as written' : rl('abs'), gone: rl('gone') }; };
    const lawOf = (x) => !!x && x.inner === 'inside' && x.out === path.join('..', 'outside.txt') && x.abs === 'as written' && x.gone === 'nowhere';
    const road = async (W, how) => { const d = scene(), src = path.join(d, 'tree'), dest = path.join(d, how === 'merge' ? 'stands' : 'copy'); linkTree(src); if (how === 'merge') fs.mkdirSync(dest);
      const rc = await call(LIVE.__doCopy, { src, dest, ...(how === 'merge' ? { overwrite: true } : {}) }, { W, op: how === 'plain' ? null : running(dest) });
      return rc.code === 200 ? linksOf(dest, src) : { failed: `${rc.code} ${(rc.body && rc.body.error) || rc.threw}` }; };
    const ROADS = ['row', 'plain', 'merge'], m1 = {}, m1r = {};
    for (const how of ROADS) { m1[how] = await road(W_LIVE, how); m1r[how] = await road(W_RESOLVED, how); }
    ok(ROADS.every((h) => lawOf(m1[h])) && ROADS.every((h) => m1r[h].inner === 'into the source'), `(m1) / (m3) 主开发 r12900, on Node ${NODE}: on each road (the walk with its row, the plain road, the merge with Replace) the copy's inner link resolves inside the copy, the leaving, absolute and dangling links as written — ${ROADS.map((h) => `${h}: ${JSON.stringify(m1[h])}`).join(' · ')} — RED (the train unit's tip, a copy: resolved into the source): ${ROADS.map((h) => `${h} ${m1r[h].inner}`).join(', ')}`, JSON.stringify({ m1, m1r }));
    let shm = null; try { if (fs.statSync('/dev/shm').dev !== fs.statSync(ROOT).dev) shm = fs.mkdtempSync('/dev/shm/vs-tce-'); } catch { shm = null; }
    if (!shm) notFormed('(m2) a move across devices', '/dev/shm is absent here or not another file system than the scene\'s');
    else try {
      const moved = async (W, row, i) => { const top = path.join(shm, `m${i}`), src = path.join(top, 'tree'), d = scene(), dest = path.join(d, 'moved'); fs.mkdirSync(top); linkTree(src);
        const rc = await call(LIVE.__doMove, { src, dest }, { W, op: row ? running(dest) : null });
        return rc.code === 200 ? { ...linksOf(dest, src), sourceGone: !fs.existsSync(src) } : { failed: `${rc.code} ${(rc.body && rc.body.error) || rc.threw}` }; };
      const m2 = [await moved(W_LIVE, true, 0), await moved(W_LIVE, false, 1)], m2r = await moved(W_RESOLVED, true, 2);
      ok(m2.every((x) => x.sourceGone && x.inner === 'inside' && x.out === path.join('..', 'outside.txt') && x.gone === 'nowhere') && m2r.sourceGone && m2r.inner === 'dangling',
        `(m2) 主开发 r12900, on Node ${NODE}: a tree moved across devices (with its row, and without) keeps its inner link inside the moved tree once its source is gone — ${JSON.stringify(m2)} — RED (the train unit's tip, a copy): the moved inner link ${m2r.inner}`, JSON.stringify({ m2, m2r }));
    } finally { try { fs.rmSync(shm, { recursive: true, force: true }); } catch { } }
    // (l2) 主开发 r9578 (the round's should): «written in pieces» is said of the ITEM only — a folder holding a large file written in pieces is not said so
    // (its words would name the folder) — RED (any file of the op, in a copy): the folder said «pieces»
    const folderPieced = async (workerPath, tag) => { const Pl = new SF15({ poolSize: 1, name: 'transfer-cancel-end', ...(workerPath ? { workerPath } : {}) }); pools.push(Pl);
      const d = scene(), src = path.join(d, 'tree'); big(path.join(src, 'big.bin')); fs.writeFileSync(path.join(src, 'small.txt'), 's\n');
      return Pl.call('copy', { src, dest: path.join(d, 'tree-copy'), overwrite: false, tag: `t${tag}`, cancel: path.join(d, `mark-${tag}`), shown: path.join(d, 'tree-copy'), piece: PIECE_FREE }).then((x) => x, (e) => ({ failed: e && e.message })); };
    const fp1 = await folderPieced(null, 'fp1'), fp1r = await folderPieced(MC.write(SFW_REL, anchored(SFW, "...(PIECED && PIECED === payload.src ? { pieces: true } : {})", '...(PIECED ? { pieces: true } : {})', 'the item only'), 'w-anypiece'), 'fp1r');   // stale-pins: kept — the RED restores the earlier any-file rule
    ok(!!fp1 && fp1.success === true && !fp1.pieces && !!fp1r && fp1r.pieces === true,
      `(l2) a folder holding a file in pieces is not said «pieces» (${fp1 && fp1.pieces}) — RED (any file of the op, in a copy): ${fp1r && fp1r.pieces}`, JSON.stringify({ fp1, fp1r }));
    // (q) THIS MACHINE's Replace stopped INSIDE a large file (the round's should, lens three): a folder holding one 4 MiB file merged over one that
    // holds its old copy, the mark written mid-file — the stop's bytes below the size, the old file at the name UNTOUCHED — RED (mergeOver's carried
    // stage cut, in a copy): the file lands whole after the press
    const mergeIn = async (workerPath, tag) => {
      const Pl = new SF15({ poolSize: 1, name: 'transfer-cancel-end', ...(workerPath ? { workerPath } : {}) }); pools.push(Pl);
      const d = scene(), src = path.join(d, 'src'), dest = path.join(d, 'dst'), mark = path.join(d, `mark-${tag}`);
      const body = big(path.join(src, 'big.bin')); fs.mkdirSync(dest, { recursive: true }); fs.writeFileSync(path.join(dest, 'big.bin'), 'the old copy\n');
      const pr = Pl.call('copy', { src, dest, overwrite: true, tag: `t${tag}`, cancel: mark, shown: dest, piece: PIECE }).then(() => null, (e) => e);
      const at = looking(() => sizeOf(stageOf(dest, 'big.bin')) >= 256 * 1024), seen = await factOr(at, pr); at.stop();   // r11121: as pieceCopy
      const atWrite = sizeOf(stageOf(dest, 'big.bin')); fs.writeFileSync(mark, '');
      const e = await pr;
      return { formed: seen && atWrite < body.length - PIECE.size, e, now: fs.readFileSync(path.join(dest, 'big.bin')), body, stages: stageOf(dest, 'big.bin') };
    };
    const mi = await mergeIn(null, 'mi'), mir = await mergeIn(MC.write(SFW_REL, anchored(SFW, "      else if (o.cancel) stageCopy(s, d, tag, false, { cancel: o.cancel, piece: o.piece, paced: true });   // row B-420a: its own stage carries the Cancel, in pieces when large\n", '', 'the merge\'s carried stage'), 'w-mergedeaf'), 'mir');
    const jmq = (mi.e && mi.e.params) || {};
    if (!mi.formed || !mir.formed) notFormed('(q) a Replace stopped inside a large file', 'the mark could not be written before the copy\'s last piece');
    else ok(!!mi.e && Number(jmq.bytes) > 0 && Number(jmq.bytes) < 4 * 1024 * 1024 && Number(jmq.size) === 4 * 1024 * 1024 && mi.now.toString() === 'the old copy\n' && mi.stages.length === 0 && Buffer.compare(mir.now, mir.body) === 0,
      `(q) this machine's Replace stopped inside a large file at ${jmq.bytes} of ${jmq.size}, the old file untouched — RED (the merge's carried stage cut, in a copy): it landed whole`, JSON.stringify({ e: mi.e && { message: mi.e.message, params: mi.e.params } }));
    // (t) the route of a MOVE to a new name on THIS machine hands the Cancel's mark to the worker (the round's should, lens three: across disks the move
    // is a staged copy that reads it between pieces) — RED (the hand-over cut, in a copy): the worker is asked with no mark
    const moveMark = async (R) => { const d = scene(), from = path.join(d, 'a.txt'), to = path.join(d, 'b.txt'); fs.writeFileSync(from, 'a\n'); const op = running(to); let asked = null;
      const P3 = { call: async (o, x, opt) => { if (o === 'move') { asked = x; return { success: true }; } return pool(W_LIVE).call(o, x, opt); } };
      await call(R.__doMove, { src: from, dest: to }, { P: P3, op }); return asked; };
    const mm = await moveMark(LIVE), mmr = await moveMark(routes(anchored(FILES, "    if (!overwrite && op) Object.assign(cm, await localCancelMark(op));", '', 'the move\'s mark handed over'), 'movemarkcut'));
    ok(!!mm && typeof mm.cancel === 'string' && mm.cancel.length > 0 && !!mmr && !mmr.cancel,
      `(t) a move to a new name on this machine asks the worker with its Cancel's mark — RED (the hand-over cut, in a copy): asked with ${mmr && mmr.cancel ? 'a mark' : 'none'}`);
    let zSeq = 0;
    const localLate = async (R, verb) => { const d = scene(), from = path.join(d, 'srcdir'), to = path.join(d, 'dest'); filesOf(from, 2); const op = running(to), id = `tf-zloc-${++zSeq}`; R.__transferOps.set(id, op);
      const late = { call: async (o, x) => { const r = W_LIVE.runOp(o, x).result; if (o === verb) ask(R, 'delete', id); return r; } };   // the press reaches the hub once the worker's op has run: it could not stop it
      await (verb === 'move' ? R.__doMove : R.__doCopy)({ body: { src: from, dest: to }, query: {}, headers: {}, socket: {}, app: { locals: { getRemoteFs: () => null, safeFs: late } }, _transferOp: op }, R.__opSink(op, id));
      const left = looking(() => ask(R, 'get', id).body.status !== 'running'); await factOr(left, new Promise(() => { })); left.stop(); const st = ask(R, 'get', id).body;   // r11121: its row once it left «running»
      return { status: st.status, words: speak('en', () => P.en.cancelEndWords(P.en.cancelEndOf({ ok: true, pressed: true, uncarried: !!st.cancelUncarried, road: st.cancelRoad || null }), 'srcdir')), whole: fs.existsSync(path.join(to, 'f01.txt')) }; };
    const LOCCUT = routes(anchored(FILES, "    if (op && op.cancelAsked && !op.cancelRoad) { const road = landedRoad(await landedKind(req, d)); if (road) op.cancelRoad = road; }   // 主开发 r9689 (c): a folder's late Cancel said as a folder — r12178 F1: a kind not known, plainly\n    res.json({ success: true, dest: d });\n", '    res.json({ success: true, dest: d });\n', 'this machine\'s folder said'), 'loccut');   // stale-pins: kept — the RED cuts the tip's line
    const lc = await localLate(LIVE, 'copy'), lm = await localLate(LIVE, 'move'), lcr = await localLate(LOCCUT, 'copy'), lateFolderZh = speak('zh', () => P.zh.cancelEndWords('uncarried-folder', 'srcdir'));
    ok(lc.status === 'done' && lc.whole && /every file of srcdir had been carried/.test(lc.words) && lm.status === 'done' && lm.whole && /one rename/.test(lm.words) && /one piece/.test(lcr.words) && lateFolderZh && !/every file/.test(lateFolderZh),
      `(z4 c) THIS MACHINE's folder landing after a press is said as a folder: «${lc.words}» (a move too) — RED (its line cut): «${lcr.words}»`, JSON.stringify({ lc, lm, lcr }));
    // (z6) 主开发 r12178 F1: THE LOOK BEHIND A PRESS NEVER ENDS ANOTHER ITEM'S TRANSFER — the REAL pool (one worker) held by another call (the
    // worker's own placed stall, __sleep): the look is refused at once (no idle worker), the worker is never ended, the held call answers as
    // if nothing was asked, and the item's kind is NOT KNOWN — said by the plain landed words (neither «in one piece» nor «a folder»).
    // RED (the look as at 6e095d78f, a copy: neither idle-only nor noHung; its bound cut to 300 ms in the copy to keep the leg short): it
    // ties onto the busy worker and its bound ends THAT worker — the other call dies
    process.env.VIBESPACE_SAFEFS_TEST = '1';   // the worker's __sleep (a placed stall), inherited by the pool's own worker thread
    const LOOK_LINE = 'const LANDED_LOOK = Object.freeze({ timeoutMs: LANDED_LOOK_MS, idleOnly: true, look: true, keepOne: true, noHung: true });';
    const KINDS = (text, tag) => require(MC.write(FILES_REL, text + '\nmodule.exports.__landedKind = landedKind;   // the suite\'s own handle (this copy only)\n', tag));
    const lookOn = async (R, tag) => {
      const Pl = new SafeFs({ poolSize: 1, name: `landed-look-${tag}`, timeouts: { __sleep: 4000 } }); pools.push(Pl);
      const d = scene(), item = path.join(d, 'landed'); filesOf(item, 1);
      await Pl.call('stat', { path: d });   // the one worker up
      const before = Pl.stats().restarts;
      let heldEnded = false;
      const held = Pl.call('__sleep', { ms: 900 }).then(() => 'answered', (e) => String((e && (e.code || e.message)) || e)).finally(() => { heldEnded = true; });
      await sleep(40);
      const t0 = Date.now(), kind = await R.__landedKind({ body: {}, query: {}, headers: {}, socket: {}, app: { locals: { safeFs: Pl } } }, item), ms = Date.now() - t0, first = !heldEnded;   // a fact of order, no clock bound: the look answered while the held call still ran
      return { kind, ms, first, held: await held, restarts: Pl.stats().restarts - before };
    };
    const [lk, lkr] = await Promise.all([lookOn(KINDS(FILES, 'kind-live'), 'live'), lookOn(KINDS(anchored(FILES, LOOK_LINE, 'const LANDED_LOOK = Object.freeze({ timeoutMs: 300 });', 'the look as at 6e095d78f'), 'kind-red'), 'red')]);   // stale-pins: kept — the RED restores the look's old options
    // (z6 b) 主开发 r12427 (the round's must): THE LOOK TAKES ITS WORKER OUT OF THE HAND-OUT — the REAL pool of TWO workers: the look goes out
    // first (its stat held past its bound: the worker's own placed stall stands in for a stat that hangs), a call of another item holds the
    // second worker, then a COPY of a third item is sent while the look is out: it is never handed to the look's worker, so it lands when
    // the second worker frees, and the look's bound ends only the look — RED (the look's options at c31a633bc: idleOnly and noHung alone, a
    // copy): the copy ties onto the look's worker (the pick keeps the first of equals) and dies with it at the look's bound. Both copies cut
    // the bound to 400 ms (the leg's clock only)
    const lookOut = async (text, tag) => {
      const R = KINDS(anchored(text, 'const LANDED_LOOK_MS = 3000;', 'const LANDED_LOOK_MS = 400;', 'the look\'s bound cut for the leg'), tag);
      const Pl = new SafeFs({ poolSize: 2, name: `landed-out-${tag}`, timeouts: { __sleep: 6000 } }); pools.push(Pl);
      const d = scene(), item = path.join(d, 'looked'), src = path.join(d, 'other.txt'), dest = path.join(d, 'other-copy.txt'); filesOf(item, 1); fs.writeFileSync(src, 'another item\n');
      await Promise.all([Pl.call('stat', { path: d }), Pl.call('stat', { path: d })]);
      for (let i = 0; i < 60 && Pl.stats().alive < 2; i++) await sleep(50);   // both workers up (bounded)
      const before = Pl.stats().restarts;
      let firstStat = true;   // the look's stat stands in as a stall that outlives its bound, with the look's own options
      const pool = { call: (op, x, o) => { if (op === 'stat' && firstStat) { firstStat = false; return Pl.call('__sleep', { ms: 5000 }, o); } return Pl.call(op, x, o); } };
      const look = R.__landedKind({ body: {}, query: {}, headers: {}, socket: {}, app: { locals: { safeFs: pool } } }, item);
      const held = Pl.call('__sleep', { ms: 700 }).then(() => 'answered', (e) => String((e && (e.code || e.message)) || e));
      const copied = Pl.call('copy', { src, dest, overwrite: false, tag: `out-${tag}` }).then(() => 'landed', (e) => String((e && (e.code || e.message)) || e));
      const [kind, h, c] = await Promise.all([look, held, copied]);
      return { kind, held: h, copy: c, landed: fs.existsSync(dest) && fs.readFileSync(dest, 'utf8') === 'another item\n', restarts: Pl.stats().restarts - before };
    };
    const [lo, lor] = await Promise.all([lookOut(FILES, 'out-live'), lookOut(anchored(FILES, LOOK_LINE, 'const LANDED_LOOK = Object.freeze({ timeoutMs: LANDED_LOOK_MS, idleOnly: true, noHung: true });', 'the look\'s options at c31a633bc'), 'out-red')]);   // stale-pins: kept — the RED restores c31a633bc's options
    ok(lo.kind === null && lo.copy === 'landed' && lo.landed && lo.held === 'answered' && lo.restarts === 1 && lor.copy !== 'landed' && !lor.landed,
      `(z6 b) 主开发 r12427: a copy of another item sent while the look is out is never handed to the look's worker — it lands («${lo.copy}», the held call ${lo.held}), the look's bound ended only the look (${lo.restarts} worker restarted, its kind not known) — RED (the look's options at c31a633bc, a copy): the copy tied onto the look's worker and died with it («${lor.copy}»)`, JSON.stringify({ lo, lor }));
    const kindWords = (lang) => speak(lang, () => P[lang].cancelEndWords(P[lang].cancelEndOf({ ok: true, pressed: true, uncarried: true, road: 'kind-unknown' }), 'item'));
    const plain = kindWords('en'), plainJa = kindWords('ja');
    ok(lk.kind === null && lk.first && lk.held === 'answered' && lk.restarts === 0 && /^item landed whole — the Cancel did not stop it$/.test(plain) && !!plainJa && plainJa !== plain
      && lkr.held !== 'answered' && lkr.restarts >= 1,
      `(z6) 主开发 r12178 F1: the look behind a press on a busy pool is refused at once (it answered while the held call still ran: ${lk.ms} ms), the other call answers (${lk.held}), no worker ended — its kind NOT KNOWN, said plainly «${plain}» — RED (the look as at 6e095d78f, a copy): it tied onto the busy worker and its bound ended it — the other call «${lkr.held}», ${lkr.restarts} worker(s) restarted`, JSON.stringify({ lk, lkr, plainJa }));
    // (z5 2b) the follow (主开发 r9783 (2)), THIS MACHINE's half (the ssh half and the other z5 legs: test-transfer-cancel-walk): a move on this
    // disk pressed before it lands says a RENAME (the z4 c line above reads it) — RED (that line cut, a copy): not said
    const LRENCUT = routes(anchored(FILES, "    if (op && moved && moved.renamed && op.cancelAsked && !op.cancelRoad) op.cancelRoad = 'renamed';   // 主开发 r9783 (2): one rename on this disk — nothing was written\n", '', 'this machine\'s rename said'), 'lrencut');   // stale-pins: kept — the RED cuts the tip's line
    const lmr = await localLate(LRENCUT, 'move');
    ok(/one rename/.test(lm.words) && !/one rename/.test(lmr.words), `(z5 2b) THIS MACHINE's move pressed before it lands says a RENAME («${lm.words}») — RED (its line cut): «${lmr.words}»`, JSON.stringify({ lm, lmr }));
    // (z5 2c) 主开发 r12178 F4: THIS MACHINE's move WITH REPLACE over a file on one disk is ONE rename of the item too — said as a rename;
    // RED (the worker's mark cut in moveOver, a copy: 6e095d78f's line): «written in one piece»
    const overLate = async (Wk) => { const d = scene(), from = path.join(d, 'a.txt'), to = path.join(d, 'b.txt'); fs.writeFileSync(from, 'a\n'); fs.writeFileSync(to, 'old b\n'); const op = running(to), id = `tf-zover-${++zSeq}`; LIVE.__transferOps.set(id, op);
      const late = { call: async (o, x) => { const r = Wk.runOp(o, x).result; if (o === 'move') ask(LIVE, 'delete', id); return r; } };   // the press reaches the hub once the worker's op has run
      await LIVE.__doMove({ body: { src: from, dest: to, overwrite: true }, query: {}, headers: {}, socket: {}, app: { locals: { getRemoteFs: () => null, safeFs: late } }, _transferOp: op }, LIVE.__opSink(op, id));
      const left = looking(() => ask(LIVE, 'get', id).body.status !== 'running'); await factOr(left, new Promise(() => { })); left.stop(); const st = ask(LIVE, 'get', id).body;
      return { status: st.status, landed: fs.existsSync(to) && fs.readFileSync(to, 'utf8') === 'a\n' && !fs.existsSync(from), words: speak('en', () => P.en.cancelEndWords(P.en.cancelEndOf({ ok: true, pressed: true, uncarried: !!st.cancelUncarried, road: st.cancelRoad || null }), 'a.txt')) }; };
    const W_NOREN = worker(anchored(SFW, '  if (sameDisk(src, dest)) { try { swap(src); RENAMED = src; return kept; }', '  if (sameDisk(src, dest)) { try { swap(src); return kept; }', 'the Replace rename said'), 'w-noren');   // stale-pins: kept — the RED restores 6e095d78f's line
    const ov = await overLate(W_LIVE), ovr = await overLate(W_NOREN);
    ok(ov.status === 'done' && ov.landed && /one rename/.test(ov.words) && ovr.landed && !/one rename/.test(ovr.words),
      `(z5 2c) THIS MACHINE's move with Replace over a file on one disk, pressed late, says a RENAME («${ov.words}») — RED (the worker's mark cut in moveOver, a copy): «${ovr.words}»`, JSON.stringify({ ov, ovr }));
    const shells = started.filter((x) => x.shell), sayKid = (x) => `${x.k} ${x.prog}${x.args.length ? ` ${x.args.join(' ')}` : ''} (${x.where})`;
    ok(shells.length === 0, `the fast part started ${shells.length} shell(s) or sync(s)${shells.length ? `: ${shells.map(sayKid).join(' · ')}` : ''} — no far script, no whole-file-system sync; its per-file syncs are the worker's own. Every other child, said: ${started.filter((x) => !x.shell).map(sayKid).join(' · ') || 'none'}`);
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
    // r13014 C1, THE TRAIN's FORM: AN ITEM OF A SPECIAL KIND INSIDE A FOLDER on every cured road. The worker's roads REFUSE it (r12885 kept on the
    // train until 主开发 rules from the paired machine's measures, (m4)): its copy and this machine's move across disks (its rename refused EXDEV
    // in this process) answer the refusal, nothing lands and NOTHING IS REMOVED (the source stands, the item in it). The shared walk LEAVES IT OUT
    // and counts it: the device agent's copy and its move across drives (its REAL acts on the agent's own worker thread; the move's rename
    // refused EXDEV in the suite's copy) answer leftOut, the plugin's move across disks (moveDir, EXDEV in this process) says one line; the
    // rest lands, and the moves remove the source with the item in it, as the release's copy then remove removed it (B1)
    const { Worker } = require('node:worker_threads');
    const AG_REL = 'src/agentd/agentd.js', AG_MOVE = MC.write(AG_REL, anchored(AGENTD, "    try { f.renameSync(m.path, to); } catch (e) {", "    try { throw Object.assign(new Error('the suite: another drive'), { code: 'EXDEV' }); } catch (e) {", 'the move\'s rename refused EXDEV'), 'ag-move');
    const agentAct = (file, action, p, to) => new Promise((res) => { const w = new Worker(file, { workerData: { role: 'agentd-worker' } }); const end = (x) => { w.terminate(); res(x); }; w.once('message', end); w.once('error', (e) => end({ error: (e && e.message) || 'failed' })); w.postMessage({ id: 1, action, path: p, to }); });
    const PI = require(MC.write('src/server/plugin-install.js', PLUGINS + '\nmodule.exports.__moveDir = moveDir;   // the suite\'s own handle\n', 'pi-move'));
    const exdevFor = (from) => { const rn = fs.renameSync; fs.renameSync = function (a, b) { if (path.resolve(String(a)) === from) throw Object.assign(new Error('the suite: another disk'), { code: 'EXDEV' }); return rn.apply(this, arguments); }; return () => { fs.renameSync = rn; }; };
    const warned = async (fn) => { const w0 = console.warn, said = []; console.warn = (...x) => said.push(x.join(' ')); try { return { out: await fn(), said }; } catch (e) { return { err: (e && e.code) || (e && e.message) || 'failed', said }; } finally { console.warn = w0; } };
    const C1_ROADS = [
      ['the worker\'s copy', 'refuse', false, (src, dest) => W_LIVE.runOp('copy', { src, dest, overwrite: false, tag: 'tc1' }).result],
      ['this machine\'s move across disks', 'refuse', true, (src, dest) => { const undo = exdevFor(src); try { return W_LIVE.runOp('move', { src, dest, overwrite: false, tag: 'tc1m' }).result; } finally { undo(); } }],
      ['the agent\'s copy (its act on its worker thread)', 'leave', false, (src, dest) => agentAct(path.join(REPO, AG_REL), 'copy', src, dest)],
      ['the agent\'s move across drives (its act on its worker thread)', 'leave', true, (src, dest) => agentAct(AG_MOVE, 'move', src, dest)],
      ['the plugin\'s move across disks', 'leave', true, (src, dest) => { const undo = exdevFor(src); try { PI.__moveDir(src, dest); return 'returned'; } finally { undo(); } }],
    ];
    const c1 = [];
    for (const [road, rule, isMove, go] of C1_ROADS) { const d = scene(), src = path.join(d, 'tree'), dest = path.join(d, 'moved'), sp = path.join(src, 'in', 'p');
      fs.mkdirSync(path.join(src, 'in'), { recursive: true }); fs.writeFileSync(path.join(src, 'f'), 'f'); fs.writeFileSync(path.join(src, 'in', 'x'), 'x');
      if (CPX.spawnSync('mkfifo', [sp], { stdio: 'ignore' }).status !== 0) { c1.push({ road, formed: false }); continue; }
      const r = await warned(() => go(src, dest)); let pipe = 'left out'; try { fs.lstatSync(path.join(dest, 'in', 'p')); pipe = 'copied'; } catch { }
      c1.push({ road, rule, isMove, formed: true, answer: r.err ? `refused ${r.err}` : JSON.stringify(r.out), said: r.said.filter((l) => /ESPECIAL/.test(l)), landed: fs.existsSync(path.join(dest, 'f')) && fs.existsSync(path.join(dest, 'in', 'x')), anything: fs.existsSync(dest), pipe, source: fs.existsSync(sp) ? 'stands, the pipe in it' : fs.existsSync(src) ? 'stands WITHOUT the pipe' : 'removed (the pipe with it)' }); }
    const c1Right = (x) => x.rule === 'refuse' ? /^refused /.test(x.answer) && !x.anything && x.source === 'stands, the pipe in it'
      : x.landed && x.pipe === 'left out' && !/^refused|"error"/.test(x.answer) && (x.isMove ? x.source.startsWith('removed') : x.source === 'stands, the pipe in it') && (/"leftOut":1\b/.test(x.answer) || (x.said.length === 1 && / left out 1 item\(s\) of a kind it does not copy$/.test(x.said[0])));
    if (!c1.every((x) => x.formed)) notFormed17('⑰ r13014 C1 an item of a special kind inside a folder', 'mkfifo could not make a pipe here');
    else ok(c1.every(c1Right), `⑰ r13014 C1 (the train's form), on Node ${NODE}: a pipe INSIDE a folder on every cured road — ${c1.map((x) => `${x.road}: answered ${x.answer}${x.said.length ? `, said «${x.said.join(' / ')}»` : ''}, ${x.rule === 'refuse' ? (x.anything ? 'SOMETHING LANDED' : 'nothing landed') : `the rest ${x.landed ? 'landed' : 'NOT landed'}, the pipe ${x.pipe}`}, the source ${x.source}`).join(' · ')}`, JSON.stringify(c1));
    ok(/copy: \(m\) => \{ const r = require\('\.\.\/tree-copy\.js'\)\.copyTree\(m\.path, String\(m\.to\), \{ exist: 'keep', links: 'written' \}\);/.test(AGENTD) && /leftOut = require\('\.\.\/tree-copy\.js'\)\.copyTree\(m\.path, to, \{ exist: 'refuse', links: 'written' \}\)\.leftOut;/.test(AGENTD)
      && /const r = copyTree\(from, to, \{ exist: 'replace', links: 'written' \}\);/.test(PLUGINS) && !/fs\.cpSync\(/.test(AGENTD.split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n')) && !/fs\.cpSync\(/.test(PLUGINS.split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n')),
      '⑰ the device agent\'s copy (exist keep: cp -rn) and its move across drives (exist refuse), each link as written, and the plugin\'s move (exist replace, links as written) call the shared walk — no fs.cpSync is left in either file');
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
        ['the plugin\'s move (links as written)', async (src, dest) => { TC.copyTree(src, dest, { exist: 'replace', links: 'written' }); }],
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
  delete process.env.VIBESPACE_TEST_MERGE_PACE_MS; delete globalThis.localStorage;
  for (const p of pools) { try { p.close(); } catch { } }
  fs.rmSync(ROOT, { recursive: true, force: true });
}
report();