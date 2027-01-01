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
//   (m) 主开发 r12900: each link as written on every road (the paired machine's copy of a special kind is MEASURED in the heavy walk suite,
//      (m4)); (m5) 主开发 r13762 (r13014 A4): the merge's link replaces a regular file standing at its name, never written through
//   主开发 r13269 (THE SPLIT, AS MEASURED — the speed law r13177): ⑰ (the shared walk src/tree-copy.js against the release's own call,
//      the hazard trees, the release's calls ending a child) and (l8) (r12956: the open, the move roads' sentence, the merge's refusal) —
//      the two legs that start children — moved VERBATIM to test-transfer-cancel-children: with them this suite read 18.6 s alone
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
// by name in test-transfer-cancel-children's ⑰ (主开发 r13269: moved there with its T3, the same probe). (l5) judges its release oracle by
// it; the walk keeps a folder's source mode on every runtime (the law)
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
    const NOLOOK = anchored(SFW, '  const stood = new Set(), no = before(() => mergeRefusal(src, dest, stood, !!o.leaveOut), src, o.shown || dest);', '  const stood = new Set(), no = null;   // the suite\'s copy: the walk meets the kind (a destination changed after its look)', 'the look before the walk');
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
    const RAW = worker(anchored(SFW, "    before(() => stageCopy(src, dest, tag, true, { cancel, leaveOut: lo }), src, shown || path.dirname(dest));", "    stageCopy(src, dest, tag, true, { cancel, leaveOut: lo });", 'the copy\'s coded stop'), 'w-raw-copy');   // stale-pins: kept — the RED writes the release's text back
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
    const DEAF = MC.write(SFW_REL, anchored(SFW, "        if (cancelAsked(o)) throw CANCELLED();\n        if (o.cancel && !o.paced) testPace(s);   // a merge paced this file already (its own walk); the walk with no Cancel was never paced\n        if (l.isSymbolicLink()) { copyLink(s, d); continue; }   // r12885: a link copied by the walk itself, never by Node's one-item copy\n        if (!l.isFile()) { if (o.leaveOut && s !== src) { o.leaveOut.n++; continue; } throw kindNotCopied(s, l); }   // r12885: a pipe, a socket, a device — refused by a code of ours, by its source path; 主开发 r13111 (A): on a COPY one INSIDE the folder is left out and counted (said at the copy's end), its own source or a move's refused\n        { const got = copyOneCarried(s, d, o, l); if (got && got.bits) bitsAt.set(d, got); }   // row B-420a: a large file in pieces, the mark read between them; r13007 (B): the map entry from the OPEN DESCRIPTOR's own stat", "        if (o.cancel && !o.paced) testPace(s);   // a merge paced this file already (its own walk); the walk with no Cancel was never paced\n        if (l.isSymbolicLink()) { copyLink(s, d); continue; }   // r12885: a link copied by the walk itself, never by Node's one-item copy\n        if (!l.isFile()) { if (o.leaveOut && s !== src) { o.leaveOut.n++; continue; } throw kindNotCopied(s, l); }   // r12885: a pipe, a socket, a device — refused by a code of ours, by its source path; 主开发 r13111 (A): on a COPY one INSIDE the folder is left out and counted (said at the copy's end), its own source or a move's refused\n        { const got = copyOneCarried(s, d, o, l); if (got && got.bits) bitsAt.set(d, got); }   // row B-420a: a large file in pieces, the mark read between them; r13007 (B): the map entry from the OPEN DESCRIPTOR's own stat", 'the stage\'s mark read'), 'w-deaf');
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
    const RAW = worker(anchored(SFW, "  const total = before(() => { const found = {}, n = filesIn(src, found); if (found.at && (!o.leaveOut || found.at[0] === src)) throw kindNotCopied(found.at[0], found.at[1]); return n - (o.leaveOut ? found.specials || 0 : 0); }, src, o.shown || dest);", '  const total = filesIn(src);', 'the count\'s look coded'), 'w-raw-look');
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
    // (l5) 主开发 r12885 / r12900: THE WALK DECIDES EVERY KIND FROM ITS ONE lstat, EACH LINK AS WRITTEN — MEASURED kind by kind on this machine's Node (its version in every
    // line) against the release's two roads: its plain road (Node's recursive copy) and its walk (a paste with its transfer row: Node's
    // one-item copy of every item that is not a folder). Trees: files (0640, 0755, a set-user one owned as its source), an empty folder,
    // folders 0750 and 2775, links relative and absolute to a file and to a folder, a dangling link, a hard-link pair; a link that names
    // itself; a pipe, a socket, an unreadable file (a device is not formed: only root makes one). THE LAW HOLDS: this tip lands every entry
    // the release's plain road lands, each link a link with the target that road writes, the set-user file 4755 where it stands owned as its
    // source (the bits rule; what the release's roads gave it is printed), the link that names itself a link; a pipe and a socket LEFT OUT
    // as the release's plain road left them (主开发 r13111 (A): a copy completes and says the count); an unreadable file as the release's plain road — RED (a walk following links, a copy): the whole tree differs. THE
    // RELEASE's WALK on the whole tree (the shipped bug, r12885): refused where Node's one-item copy refuses a link to a folder or a dangling
    // link — on a Node where it lands, that red cannot show and is said NOT FORMED by name, never a silent pass
    const PLAIN_REL = MC.write(SFW_REL, anchored(anchored(SFW, "    {   // a file alone is one step of the same walk; with no Cancel the same walk too (r12427: never Node's recursive copy, which gives a bit)\n", "    if (o.cancel) {   // a file alone is one step of the same walk\n", 'the walk only with a Cancel'), "      for (const [d, m] of modes.reverse()) fs.chmodSync(d, m);\n    }\n", "      for (const [d, m] of modes.reverse()) fs.chmodSync(d, m);\n    } else fs.cpSync(src, part, { recursive: true });\n", 'the release\'s recursive copy'), 'w-plainrel');   // stale-pins: kept — the release's plain road, the table's oracle
    const REL_WALK_TEXT = anchored(anchored(SFW, "        if (l.isSymbolicLink()) { copyLink(s, d); continue; }   // r12885: a link copied by the walk itself, never by Node's one-item copy\n        if (!l.isFile()) { if (o.leaveOut && s !== src) { o.leaveOut.n++; continue; } throw kindNotCopied(s, l); }   // r12885: a pipe, a socket, a device — refused by a code of ours, by its source path; 主开发 r13111 (A): on a COPY one INSIDE the folder is left out and counted (said at the copy's end), its own source or a move's refused\n", '', 'the release\'s walk: Node\'s one-item copy of every item that is not a folder'), "        { const got = copyOneCarried(s, d, o, l); if (got && got.bits) bitsAt.set(d, got); }   // row B-420a: a large file in pieces, the mark read between them; r13007 (B): the map entry from the OPEN DESCRIPTOR's own stat\n", "        fs.cpSync(s, d);\n", 'the release\'s walk: Node\'s one-item copy of every file, no bits of ours');   // the FOLLOW (r12904's truth table): the release's walk WHOLE — its files by Node's one-item copy, no bits of ours (the train unit's oracle kept the tip's own piece loop and sync)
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
      && self.tip.formed && Array.isArray(self.tip.got) && self.tip.got.includes('self link → self') && bitsRow.tip.formed && Array.isArray(bitsRow.tip.got) && BITS_WANT.every((w) => bitsRow.tip.got.some((x) => x.startsWith(w))) && specials.every((t) => !t.tip.formed || (Array.isArray(t.tip.got) && JSON.stringify(t.tip.got) === JSON.stringify(t.rel.got)))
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
    // (l6) 主开发 r13111 (A) (r12885 / r12889 before it): A COPY COMPLETES AND SAYS WHAT IT LEFT OUT — a paste to a new name through the REAL
    // route of a folder holding a socket two levels down (a/b/s.sock), with its transfer row and without (Duplicate's road): it lands, the
    // socket left out, its answer's note `left_out` by the copied folder's name and the count, worded by the page in three languages; Duplicate
    // shows it as one toast when the count is above nought (its code pinned) — RED (the train form's whole-copy refusal, a copy): nothing
    // lands, «nothing landed in …: a/b/s.sock: it is a socket, a pipe or a device, which cannot be copied»
    const W_TRAIN = worker(anchored(anchored(anchored(SFW, "{ if (o.leaveOut && s !== src) { o.leaveOut.n++; continue; } throw kindNotCopied(s, l); }", "throw kindNotCopied(s, l);", 'the walk refuses the inner item'), "{ if (o.leaveOut && s !== src) { o.leaveOut.n++; continue; } throw kindNotCopied(s, lst); }", "throw kindNotCopied(s, lst);", 'the merge refuses it'), "if (found.at && (!o.leaveOut || found.at[0] === src)) throw", "if (found.at) throw", 'the first pass refuses it'), 'w-train-refusal');   // stale-pins: kept — the RED: the train form 761eab287's whole-copy refusal (r12885)
    const sockCopy = async (W, row) => {
      const d = scene(), src = path.join(d, 'tree'), dest = path.join(d, 'tree-copy'); fs.mkdirSync(path.join(src, 'a', 'b'), { recursive: true }); fs.writeFileSync(path.join(src, 'a', 'f.txt'), 'f');
      const srv = require('node:net').createServer();
      try { await new Promise((res, rej) => { srv.once('error', rej); srv.listen(path.join(src, 'a', 'b', 's.sock'), res); }); } catch (e) { return { formed: false, why: `a socket: ${(e && e.code) || e}` }; }
      try {
        const rc = await call(LIVE.__doCopy, { src, dest }, { W, ...(row ? { op: running(dest) } : {}) }), body = rc.body || {}, note = Array.isArray(body.notes) ? body.notes.find((x) => x && x.code === 'left_out') : null;
        return { formed: true, code: rc.code, note, landed: fs.existsSync(path.join(dest, 'a', 'f.txt')), sock: fs.existsSync(path.join(dest, 'a', 'b', 's.sock')), source: fs.existsSync(path.join(src, 'a', 'b', 's.sock')),
          words: Object.fromEntries(['en', 'zh', 'ja'].map((l) => [l, speak(l, () => (note ? P[l].fsNoteText(note) : P[l].fsErrorText(body))).split(d).join('<scene>')])) };
      } finally { await new Promise((r) => srv.close(() => r())); }
    };
    const [sw, swn, swr] = await Promise.all([sockCopy(W_LIVE, true), sockCopy(W_LIVE, false), sockCopy(W_TRAIN, true)]);
    const DUP = /async _duplicate\([^)]*\) \{[\s\S]*?, lo = b && Array\.isArray\(b\.notes\) \? b\.notes\.find\(\(x\) => x && x\.code === 'left_out'\) : null; if \(lo\) showToast\(fsNoteText\(lo\)\); \}/.test(PAGE);
    const right6 = (x) => x.code === 200 && x.landed && !x.sock && x.source && !!x.note && x.note.name === 'tree-copy' && x.note.count === 1 && x.words.en === 'tree-copy: 1 item(s) left out — a pipe, a socket or a device is not copied' && x.words.zh.includes('1 项未复制') && x.words.ja.includes('1 件をコピーしませんでした');
    if (!sw.formed || !swn.formed || !swr.formed) notFormed('(l6) a socket two levels down, its count said', sw.why || swn.why || swr.why);
    else ok(right6(sw) && right6(swn) && DUP && swr.code === 400 && !swr.landed && swr.words.en.includes('it is a socket, a pipe or a device, which cannot be copied'),
      `(l6) 主开发 r13111 (A), on Node ${NODE}: a socket two levels down — the paste lands, the socket left out, the source whole; with its row en «${sw.words.en}» · zh «${sw.words.zh}» · ja «${sw.words.ja}»; without a row (Duplicate's road) the same note, its one toast in the page's code ${DUP ? 'so' : 'NOT SO'} — RED (the train form's whole-copy refusal, a copy): ${swr.code} «${swr.words.en}»`, JSON.stringify({ sw, swn, swr }));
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
    // (m5) 主开发 r13762 (r13014 A4, the hotfix's line on the train): THE MERGE's LINK REPLACES A REGULAR FILE STANDING AT ITS NAME — a folder
    // pasted with Replace (its row) onto a folder holding a regular FILE where the source has a LINK: the link lands at that name by ONE
    // rename (linkAtName, the merge's call of it), as written (r12900), the file it replaced gone and never written through, the source's
    // target untouched, what only the destination holds still there, no partial left — RED 1 (linkAtName making its link AT the name, a
    // copy: the release's call): the name left standing, the file as it was; RED 2 (the merge copying over the name what the link names, a
    // copy): the file written through the link, the target's bytes in it
    const a4At = Date.now();
    const W_A4_NAME = worker(anchored(SFW, "const linkAtName = (s, d, tag) => { const p = `${d}.vs-partial-${tagOf(tag)}`; copyLink(s, p); try { fs.renameSync(p, d); } catch (e) { try { fs.rmSync(p, { force: true }); } catch { } throw e; } };", "const linkAtName = (s, d, tag) => { copyLink(s, d); };", 'the link made at its name'), 'w-a4-name');   // stale-pins: kept — the RED: the name left standing
    const W_A4_THROUGH = worker(anchored(SFW, "if (lst.isSymbolicLink()) linkAtName(s, d, tag);", "if (lst.isSymbolicLink()) fs.copyFileSync(s, d);", 'the merge follows the link'), 'w-a4-through');   // stale-pins: kept — the RED: the file written through the link
    const overFile = async (W) => { const d = scene(), src = path.join(d, 'tree'), dest = path.join(d, 'stands'), at = path.join(dest, 'l'); fs.mkdirSync(src); fs.mkdirSync(dest);
      fs.writeFileSync(path.join(src, 'x'), 'x-bytes'); fs.symlinkSync('x', path.join(src, 'l')); fs.writeFileSync(at, 'STOOD'); fs.writeFileSync(path.join(dest, 'only'), 'only');
      const rc = await call(LIVE.__doCopy, { src, dest, overwrite: true }, { W, op: running(dest) });
      let st = null; try { st = fs.lstatSync(at); } catch { }
      const name = !st ? 'nothing' : st.isSymbolicLink() ? `a link → ${fs.readlinkSync(at)}` : st.isFile() ? `a file «${fs.readFileSync(at, 'utf8')}»` : 'another kind';
      return { code: rc.code, name, only: fs.existsSync(path.join(dest, 'only')) ? fs.readFileSync(path.join(dest, 'only'), 'utf8') : null, x: fs.existsSync(path.join(dest, 'x')) ? fs.readFileSync(path.join(dest, 'x'), 'utf8') : null,
        target: fs.readFileSync(path.join(src, 'x'), 'utf8'), parts: fs.readdirSync(dest).filter((n) => n.includes('.vs-partial-')).length, words: (rc.body && rc.body.error) || rc.threw || '' }; };
    const a4 = await overFile(W_LIVE), a4n = await overFile(W_A4_NAME), a4t = await overFile(W_A4_THROUGH);
    ok(a4.code === 200 && a4.name === 'a link → x' && a4.only === 'only' && a4.x === 'x-bytes' && a4.target === 'x-bytes' && a4.parts === 0 && a4n.name === 'a file «STOOD»' && a4t.name === 'a file «x-bytes»',
      `(m5) 主开发 r13762 (r13014 A4), on Node ${NODE}: a folder pasted with Replace onto a folder holding a regular file where the source has a link — the name is ${a4.name} (one rename: linkAtName, by the merge's call), the file it replaced gone, «only» ${a4.only === 'only' ? 'kept' : 'LOST'}, the source's target «${a4.target}», ${a4.parts} partial left — RED 1 (the link made at its name, a copy): the name ${a4n.name} (${a4n.code}) · RED 2 (the merge follows the link, a copy): the name ${a4t.name} (${a4t.code}) — the leg's own cost ${Date.now() - a4At} ms`, JSON.stringify({ a4, a4n, a4t }));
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
    // stage WITHOUT ITS CANCEL, in a copy): the file lands whole after the press. 主开发 r13308 / r13313: THE RED FORMS BY ITS OWN FACT — it keeps
    // the carried stage and its pieces and loses ONLY its Cancel's read between the pieces, without the holds (PIECE_FREE): its Cancel stays
    // HANDED, since a stage handed none is not written in pieces at all (copyOneCarried: Node's one-item copy); its press is written BY THE COPY
    // ITSELF after its first piece (a planted line in the red's copy writes the mark with the position it was written at). Judged by that position (above
    // nought, below the size) and the file landed whole after it: no look, no race, no machine speed. (It cut the whole line before: the plain
    // stage wrote the 4 MiB in one go, the look rarely saw it, and (q) was NOT FORMED in three of four quiet readings)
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
    const RED_Q = MC.write(SFW_REL, anchored(anchored(SFW, "      if (pos > 0 && cancelAsked(o)) throw Object.assign(CANCELLED(), { inFile: true, bytes: pos, fileSize: f.size, params: { inFile: true, bytes: pos, size: f.size } });", "      /* the RED: the carried stage reads no Cancel between its pieces */", 'the carried stage without its Cancel\'s read'),
      "      if (pc.holdMs) { try { Atomics.wait(PACE_CELL, 0, 0, pc.holdMs); } catch { } }", "      if (o.cancel && !fs.existsSync(o.cancel)) fs.writeFileSync(o.cancel, String(pos));   // the red's own press, after its first piece\n      if (pc.holdMs) { try { Atomics.wait(PACE_CELL, 0, 0, pc.holdMs); } catch { } }", 'the red\'s press written by its copy'), 'w-mergedeaf');   // stale-pins: kept — the RED: the carried stage without its Cancel's read
    const mergeRed = async (workerPath, tag) => {
      const Pl = new SF15({ poolSize: 1, name: 'transfer-cancel-end', workerPath }); pools.push(Pl);
      const d = scene(), src = path.join(d, 'src'), dest = path.join(d, 'dst'), mark = path.join(d, `mark-${tag}`);
      const body = big(path.join(src, 'big.bin')); fs.mkdirSync(dest, { recursive: true }); fs.writeFileSync(path.join(dest, 'big.bin'), 'the old copy\n');
      const e = await Pl.call('copy', { src, dest, overwrite: true, tag: `t${tag}`, cancel: mark, shown: dest, piece: PIECE_FREE }).then(() => null, (x) => x);
      const pressAt = fs.existsSync(mark) ? Number(fs.readFileSync(mark, 'utf8')) : null;   // the position its own copy wrote the press at
      return { formed: pressAt > 0 && pressAt < body.length, pressAt, e, now: fs.readFileSync(path.join(dest, 'big.bin')), body };
    };
    const mi = await mergeIn(null, 'mi'), mir = await mergeRed(RED_Q, 'mir');
    const jmq = (mi.e && mi.e.params) || {};
    if (!mi.formed || !mir.formed) notFormed('(q) a Replace stopped inside a large file', !mi.formed ? 'the mark could not be written before the copy\'s last piece' : `the red's copy wrote no press inside the file (${mir.pressAt})`);
    else ok(!!mi.e && Number(jmq.bytes) > 0 && Number(jmq.bytes) < 4 * 1024 * 1024 && Number(jmq.size) === 4 * 1024 * 1024 && mi.now.toString() === 'the old copy\n' && mi.stages.length === 0 && Buffer.compare(mir.now, mir.body) === 0,
      `(q) this machine's Replace stopped inside a large file at ${jmq.bytes} of ${jmq.size}, the old file untouched — RED (the merge's carried stage without its Cancel, in a copy; its press written by its own copy at ${mir.pressAt} of ${mir.body.length}): it landed whole`, JSON.stringify({ e: mi.e && { message: mi.e.message, params: mi.e.params } }));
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
    const LOCCUT = routes(anchored(FILES, "    if (op && op.cancelAsked && !op.cancelRoad) { const road = landedRoad(await landedKind(req, d)); if (road) op.cancelRoad = road; }   // 主开发 r9689 (c): a folder's late Cancel said as a folder — r12178 F1: a kind not known, plainly\n    res.json({ success: true, dest: d, ...(left ? { notes: [leftOutNote(path.basename(d), left)] } : {}) });\n", '    res.json({ success: true, dest: d, ...(left ? { notes: [leftOutNote(path.basename(d), left)] } : {}) });\n', 'this machine\'s folder said'), 'loccut');   // stale-pins: kept — the RED cuts the tip's line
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
} catch (e) { ok(false, `the suite itself failed: ${e && e.stack ? e.stack.split('\n').slice(0, 4).join(' · ') : e}`); }
finally {
  delete process.env.VIBESPACE_TEST_MERGE_PACE_MS; delete globalThis.localStorage;
  for (const p of pools) { try { p.close(); } catch { } }
  fs.rmSync(ROOT, { recursive: true, force: true });
}
report();