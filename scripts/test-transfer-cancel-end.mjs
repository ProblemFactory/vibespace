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
//   ⑮ row B-420a (主开发 r9362 / r9363): a Cancel INSIDE one large file — this machine's pieces over the real thread, the route's and the
//      page's words, a device's copy held and said, one ssh machine's far script (a file in pieces, a folder staged, the link gone, a stage left)
//   主开发 r10824: every wait at a stall ends on a FACT (its marker, or the far copy's own end) under ONE named bound, STALL_WAIT_MS; a scene
//      that did not form is NOT FORMED by name and counted in the closing line — never a pass, never a breach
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
// 主开发 r10824: A SCENE THAT DID NOT FORM is said BY NAME (a skip line, which the gate counts on the suite's row) and COUNTED in the
// suite's closing line («ALL PASS (n, k NOT FORMED: …)»): never a pass, never a breach
const unformed = [];
const { ok, report } = checker({ log: (l) => console.log(unformed.length && /^\n(?:ALL PASS \(\d+|\d+ FAILED \(\d+ passed)\)$/.test(l) ? `${l.slice(0, -1)}, ${unformed.length} NOT FORMED: ${unformed.join('; ')})` : l) });
const notFormed = (tag, why) => { unformed.push(tag); console.log(`  - SKIP — NOT FORMED: ${tag}: ${why}`); };
const MC = mutantCopies('transfer-cancel-end', REPO);
const ROOT = scratch('transfer-cancel-end'); fs.mkdirSync(ROOT, { recursive: true });
const readRel = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const FILES_REL = 'src/routes/files.js', FILES = readRel(FILES_REL);
const SFW_REL = 'src/safe-fs-worker.js', SFW = readRel(SFW_REL);
const SFS_REL = 'src/safe-fs.js', SFS = readRel(SFS_REL);
const PAGE_REL = 'src/lib/file-explorer-ops.js', PAGE = readRel(PAGE_REL);
const UP = readRel('src/lib/file-explorer-uploads.js');
const HUBTMP_REL = 'src/server/hub-tmp.js', HUBTMP = readRel(HUBTMP_REL);
const routes = (text, tag) => require(MC.write(FILES_REL, text + '\nmodule.exports.__doCopy = doCopy; module.exports.__doMove = doMove; module.exports.__opSink = opSink; module.exports.__transferOps = transferOps; module.exports.__mergeStopped = mergeStopped; module.exports.__scs = stagedCopyScript; module.exports.__SF = SYNC_FILE; module.exports.__ST = SYNC_TREE;   // the suite\'s own handles (this copy only)\n', tag));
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
    for (let k = 0; k < 300 && landing() < 2; k++) await sleep(5);
    const d1 = ask(R, 'delete', id);   // THE REAL cancel route: its mark written while the worker walks
    const res = await p;
    return { res, d1: d1.body, src, dest, dir: d, landed: fs.existsSync(dest) ? fs.readdirSync(dest).filter((x) => x !== 'keep.txt').length : 0 };
  };

  console.log('④ r7975 (3): the stop\'s PARTS cross the REAL worker thread as parts — a source «a: b», a destination «x: y»');
  {
    const a = await pressMid(SafeFs, { overwrite: true, srcName: 'a: b', destName: 'x: y' }), q = (a.res.body && a.res.body.params) || {};
    ok(a.res.code === 400 && a.res.body.code === 'merge_stopped' && q.why === 'cancelled' && q.dest === a.dest && /^f\d\d\.txt$/.test(String(q.file)) && q.total === 30 && q.landed === a.landed && a.landed > 0 && a.landed < 30,
      `the parts whole across the thread: «${q.dest && path.basename(q.dest)}», «${q.file}», ${q.landed} of ${q.total}, «${q.why}»`);
    const r = await pressMid(NoParts, { overwrite: true, srcName: 'a: b', destName: 'x: y' }), rq = (r.res.body && r.res.body.params) || {};
    ok(r.res.body && r.res.body.code === 'merge_stopped' && rq.dest !== r.dest, `RED (the parts not carried, in a copy of the pool): parsed back out of the line, the folder splits at its own «: » — dest «${rq.dest && path.basename(rq.dest)}», file «${rq.file}»`);
  }

  console.log('⑤ r7975 (4): a cancelled copy to a NEW name across the REAL worker thread, pressed through the REAL cancel route');
  {
    const a = await pressMid(SafeFs, { overwrite: false, srcName: 'many', destName: 'many-copy' });
    const left = (x) => fs.readdirSync(x.dir).filter((n) => n.startsWith('many-copy'));
    ok(a.res.code === 400 && a.res.body.cancelled === true && a.res.body.error === 'cancelled before anything was copied' && left(a).length === 0 && a.d1.success === true && a.d1.ended === undefined,
      `«${a.res.body && a.res.body.error}» — the press carried across the thread, its stage taken back (${left(a).length} left)`);
    const DEAF = MC.write(SFW_REL, anchored(SFW, "        if (cancelAsked(o)) throw CANCELLED();\n        if (!o.paced) testPace(s);   // a merge paced this file already (its own walk)\n        copyOneCarried(s, d, o, l);   // row B-420a: a large file in pieces, the mark read between them", "        if (!o.paced) testPace(s);   // a merge paced this file already (its own walk)\n        copyOneCarried(s, d, o, l);   // row B-420a: a large file in pieces, the mark read between them", 'the stage\'s mark read'), 'w-deaf');
    const r = await pressMid(SafeFs, { overwrite: false, srcName: 'many', destName: 'many-copy', workerPath: DEAF });
    ok(r.res.code === 200 && r.landed === 30, `RED (the stage reads no mark, in a copy): the press is never read — the whole copy lands (${r.landed} files)`);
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
    const RAW = worker(anchored(SFW, '  const total = before(() => filesIn(src), src, o.shown || dest);', '  const total = filesIn(src);', 'the count\'s look coded'), 'w-raw-look');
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

  console.log('⑮ row B-420a (主开发 r9362 / r9363): a Cancel INSIDE one large file — this machine in pieces, one ssh machine staged, a device said');
  {
    const { SafeFs: SF15 } = require(path.join(REPO, SFS_REL));
    const { spawn } = require('node:child_process');
    const PIECE = { at: 1024 * 1024, size: 64 * 1024, holdMs: 15 };   // the seam: a 4 MiB file over a 1 MiB threshold, 64 KiB pieces
    const big = (p, n = 4 * 1024 * 1024) => { const b = Buffer.alloc(n); for (let i = 0; i < n; i += 4096) b.writeUInt32LE(i >>> 0, i); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, b); return b; };
    const stageOf = (dir, name) => fs.readdirSync(dir).filter((x) => x.startsWith(`${name}.vs-partial`)).map((x) => path.join(dir, x));
    const sizeOf = (ps) => ps.reduce((k, p) => { try { const st = fs.statSync(p); return k + (st.isDirectory() ? fs.readdirSync(p).reduce((j, x) => { try { return j + fs.statSync(path.join(p, x)).size; } catch { return j; } }, 0) : st.size); } catch { return k; } }, 0);
    // (a) THIS MACHINE, across the REAL worker thread: the mark written while the 4 MiB file lands in pieces
    const pieceCopy = async (workerPath, tag) => {
      const Pl = new SF15({ poolSize: 1, name: 'transfer-cancel-end', ...(workerPath ? { workerPath } : {}) }); pools.push(Pl);
      const d = scene(), src = path.join(d, 'big.bin'), dest = path.join(d, 'big-copy.bin'), mark = path.join(d, `mark-${tag}`);
      const body = big(src);
      const p = Pl.call('copy', { src, dest, overwrite: false, tag: `t${tag}`, cancel: mark, shown: dest, piece: PIECE }).then(() => null, (e) => e);
      for (let k = 0; k < 400 && sizeOf(stageOf(d, 'big-copy.bin')) < 256 * 1024; k++) await sleep(5);
      fs.writeFileSync(mark, '');
      const e = await p;
      return { e, d, dest, body, stages: stageOf(d, 'big-copy.bin') };
    };
    const a = await pieceCopy(null, 'a'), q = (a.e && a.e.params) || {};
    const NOPIECE = MC.write(SFW_REL, anchored(SFW, "      if (pos > 0 && cancelAsked(o)) throw Object.assign(CANCELLED(), { inFile: true, bytes: pos, fileSize: l.size, params: { inFile: true, bytes: pos, size: l.size } });   // its parts cross the thread as parts\n", '', 'the mark read between pieces'), 'w-nopiece');
    const ar = await pieceCopy(NOPIECE, 'ar');
    ok(!!a.e && a.e.code === 'ECANCELED' && q.inFile === true && q.bytes > 0 && q.bytes < 4 * 1024 * 1024 && q.size === 4 * 1024 * 1024 && a.stages.length === 0 && !fs.existsSync(a.dest)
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
    const MOVEDEAF = worker(anchored(SFW, "      if (cancel) { stageCopy(src, dest, tag, !overwrite, { cancel, piece }); fs.rmSync(src, { recursive: true, force: true }); return { result: { success: true } }; }   // row B-420a: the Cancel carried — its stage removed, the source never touched\n", '', 'the move fallback carries the Cancel'), 'w-movedeaf');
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
      let started = false;
      const rfs = { as() { return this; }, _win: async () => ({}), _run: async () => '0', copy: async () => { started = true; await held; return { success: true }; }, standsAt: async () => false };
      const req = { body: { src: '/far/src', dest: '/far/dst', host: 'h1' }, query: {}, headers: {}, socket: {}, app: { locals: { getRemoteFs: () => rfs, safeFs: pool(W_LIVE) } }, _transferOp: op };
      const p = R.__doCopy(req, R.__opSink(op, id));
      for (let k = 0; k < 200 && !started && op.status === 'running'; k++) await sleep(2);   // the press while the agent's op runs (held from the branch's first line)
      const pressed = ask(R, 'delete', id).body, during = ask(R, 'get', id).body.status;
      release(); await p;
      return { pressed, during, after: ask(R, 'get', id).body, d };
    };
    const TOPHOLD_COPY = "    if (op) op.holdsCancel = true;   // 主开发 r9453 MUST 1: THE HOLD BEGINS WITH THE FAR BRANCH — a press during its round trips is held, read before the start\n", TOPHOLD_MOVE = "    if (op) op.holdsCancel = true;   // 主开发 r9453 MUST 1: the hold begins with the far branch (a device's move, an ssh machine's)\n";   // r9453 MUST 1: the reds below restore the tip's road whole
    const NODEV = routes(anchored(anchored(FILES, "        if (op) { op.holdsCancel = true; op.cancelRoad = 'device'; op.cancel = () => { }; }\n", '', 'the device road held'), TOPHOLD_COPY, '', 'the hold from the branch\'s first line'), 'nodev');
    const dv = await devRoad(LIVE, 'a'), dvr = await devRoad(NODEV, 'r');
    ok(dv.during === 'running' && dv.after.status === 'done' && dv.after.cancelUncarried === true && dv.after.cancelRoad === 'device' && P.en.cancelEndOf({ ok: true, pressed: true, uncarried: dv.after.cancelUncarried, road: dv.after.cancelRoad }) === 'uncarried-device'
      && dvr.during === 'cancelled',
      `(d) a device's own copy: the press HELD (the row «${dv.during}» while it ran), ended uncarried with its road's words — RED (the release, in a copy): «${dvr.during}» at the press while the copy ran on`);
    // (d) and a device's own MOVE (its agent's fsMove): held the same way, said as a move — RED (the release, in a copy): «Cancelled» at the press
    const devMove = async (R, tag) => {
      const op = running('/far/dst'), id = `tf-devm-${tag}`; R.__transferOps.set(id, op);
      let release = null; const held = new Promise((r) => { release = r; });
      let started = false;
      const rfs = { as() { return this; }, _win: async () => ({}), _run: async () => '0', move: async () => { started = true; await held; return { success: true }; }, standsAt: async () => false };
      const req = { body: { src: '/far/src', dest: '/far/dst', host: 'h1' }, query: {}, headers: {}, socket: {}, app: { locals: { getRemoteFs: () => rfs, safeFs: pool(W_LIVE) } }, _transferOp: op };
      const p = R.__doMove(req, R.__opSink(op, id));
      for (let k = 0; k < 200 && !started && op.status === 'running'; k++) await sleep(2);   // the press while the agent's op runs (held from the branch's first line)
      ask(R, 'delete', id); const during = ask(R, 'get', id).body.status;
      release(); await p;
      return { during, after: ask(R, 'get', id).body };
    };
    const NODEVM = routes(anchored(anchored(FILES, "      if (op && await deviceRoad(R)) { op.holdsCancel = true; op.cancelRoad = 'device-move'; op.cancel = () => { }; }\n", '', 'the device move held'), TOPHOLD_MOVE, '', 'the move\'s hold from the branch\'s first line'), 'nodevm');
    const dm = await devMove(LIVE, 'a'), dmr = await devMove(NODEVM, 'r');
    const dmWords = speak('en', () => P.en.cancelEndWords(P.en.cancelEndOf({ ok: true, pressed: true, uncarried: dm.after.cancelUncarried, road: dm.after.cancelRoad }), 'big.bin'));
    ok(dm.during === 'running' && dm.after.status === 'done' && dm.after.cancelUncarried === true && dm.after.cancelRoad === 'device-move' && /was moved by that machine's own agent/.test(dmWords) && dmr.during === 'cancelled',
      `(d) a device's own MOVE: the press HELD (the row «${dm.during}» while it ran), said «${dmWords}» — RED (the release, in a copy): «${dmr.during}» at the press while the move ran on`, JSON.stringify({ dm: dm.after, dmr: dmr.after }));
    // (e) ONE ssh MACHINE's far script, run under the local sh (its own SYNC_FILE / SYNC_TREE): a file in pieces stopped by the mark; a folder
    // whole, stopped, a name made meanwhile; the hub or its link gone (its reader ended); a stage of an earlier copy said
    const runFar = (script, { onDot = null, onStart = null, env = null, cwd = null, pipeIgnored = false } = {}) => new Promise((resolve) => {
      const full = `${LIVE.__SF}\n${LIVE.__ST}\n${script}`, opts = { stdio: ['ignore', 'pipe', 'pipe'], ...(env ? { env } : {}), ...(cwd ? { cwd } : {}) };
      const c = pipeIgnored ? spawn('sh', ['-c', 'trap "" PIPE; exec sh -c "$1"', 'sh', full], opts) : spawn('sh', ['-c', full], opts);   // a far shell may start with SIGPIPE ignored
      if (onStart) onStart(c);
      let out = '', err = '', dots = 0;
      c.stdout.on('data', (b) => { out += b; dots += (String(b).match(/\./g) || []).length; if (onDot) onDot(dots, c); });
      c.stderr.on('data', (b) => { err += b; });
      c.on('close', (code, sig) => resolve({ code, sig, out, err }));
    });
    const farFile = async (R, tag, mark = true, makeDir = false) => {
      const d = scene(), from = path.join(d, 'big.bin'), to = path.join(d, 'big-copy.bin'), rnd = `ab${tag}`;
      const body = big(from, 512 * 1024);
      const r = await runFar(R.__scs({ from, to, rnd, at: 1024, size: 32 * 1024, holdS: 0.02, shqp: (x) => `'${String(x).replace(/'/g, `'\\''`)}'` }), { onDot: (n) => { if (mark && n === 4) fs.writeFileSync(path.join(d, `.vs-stop-${rnd}`), ''); if (makeDir && n === 4) fs.mkdirSync(to, { recursive: true }); } });
      return { r, d, to, body, stages: stageOf(d, 'big-copy.bin'), markLeft: fs.existsSync(path.join(d, `.vs-stop-${rnd}`)) };
    };
    const ff = await farFile(LIVE, '1'), whole = await farFile(LIVE, '2', false);
    const FARDEAF = routes(anchored(FILES, "[ ! -e \"$M\" ] || { say \"VS-COPY-STOP 0 1 $((i * ${PC})) $z\"; exit 4; }; ", '', 'the far mark read between pieces'), 'fardeaf');
    const ffr = await farFile(FARDEAF, '3');
    const st = /VS-COPY-STOP (\d+) (\d+) (\d+) (\d+)/.exec(ff.r.out) || [];
    ok(ff.r.code === 4 && Number(st[3]) > 0 && Number(st[3]) < 512 * 1024 && Number(st[4]) === 512 * 1024 && ff.stages.length === 0 && !fs.existsSync(ff.to) && !ff.markLeft
      && whole.r.code === 0 && Buffer.compare(fs.readFileSync(whole.to), whole.body) === 0 && whole.stages.length === 0 && ffr.r.code === 0 && fs.existsSync(ffr.to),
      `(e) the far file in pieces: stopped at ${st[3]} of ${st[4]} bytes by the mark, its stage and mark removed by its trap, nothing at its name; a whole copy takes its name once, byte for byte — RED (no mark read between pieces, in a copy): it lands`, JSON.stringify({ code: ff.r.code, err: ff.r.err.slice(-200) }));
    // a FOLDER made at a file's name while its pieces are written: the last look refuses it, nothing lands inside it — RED (no last look and no
    // inside check, in a copy): ln puts the stage INSIDE the person's new folder
    const fm = await farFile(LIVE, '4', false, true);
    const INSIDE = routes(anchored(anchored(FILES, `    'if [ -e "$T" ] || [ -L "$T" ]; then said "a name was made at $T meanwhile: the copy was not put there"; exit 3; fi',   // the LAST look before the name: a folder made at it meanwhile would take the stage INSIDE it (ln and mv put a file into a folder)\n`, '', 'the last look'), `    '  if [ -e "$T/$b" ] || [ -L "$T/$b" ]; then rm -f -- "$T/$b"; said "a name was made at $T meanwhile: the copy was not put there"; exit 3; fi',   // made in the last instant: the link inside it taken back\n`, '', 'the inside check'), 'inside');
    const fmr = await farFile(INSIDE, '5', false, true);
    ok(fm.r.code === 3 && /made at .* meanwhile/.test(fm.r.err) && fm.stages.length === 0 && fs.statSync(fm.to).isDirectory() && fs.readdirSync(fm.to).length === 0 && !fm.markLeft,
      `(e) a folder made at the file's name mid-copy: refused at the last look (exit ${fm.r.code}), its stage removed, NOTHING inside the new folder`, JSON.stringify({ code: fm.r.code, err: fm.r.err.slice(-160), inside: fs.existsSync(fm.to) && fs.statSync(fm.to).isDirectory() ? fs.readdirSync(fm.to) : null }));
    ok(fs.existsSync(fmr.to) && fs.statSync(fmr.to).isDirectory() && fs.readdirSync(fmr.to).length === 1,
      `(e) RED (no last look and no inside check, in a copy): the stage lands INSIDE the person's new folder (${fs.existsSync(fmr.to) && fs.statSync(fmr.to).isDirectory() ? fs.readdirSync(fmr.to).join(', ') || 'empty' : 'no folder'})`);
    // (a tag is hex: the script keeps only the hex of its id, so the mark a leg writes is named as the script reads it)
    const farTree = async (R, tag, { stopAt = 0, makeAt = 0, endAfterMs = 0 } = {}) => {
      const d = scene(), from = path.join(d, 'tree'), to = path.join(d, 'tree-copy'), rnd = `cd${tag}`;
      filesOf(from, 12); fs.mkdirSync(path.join(from, 'sub'), { recursive: true }); fs.writeFileSync(path.join(from, 'sub', 'deep.txt'), 'deep\n');
      const r = await runFar(R.__scs({ from, to, rnd, holdS: 0.02, shqp: (x) => `'${String(x).replace(/'/g, `'\\''`)}'` }), { onDot: (n, c) => {
        if (stopAt && n === stopAt) fs.writeFileSync(path.join(d, `.vs-stop-${rnd}`), '');
        if (makeAt && n === makeAt) fs.mkdirSync(to, { recursive: true });
      }, onStart: (c) => { if (endAfterMs) setTimeout(() => c.stdout.destroy(), endAfterMs); } });   // the hub or its link gone mid-copy: its next write meets a closed pipe
      return { r, d, to, from, stages: stageOf(d, 'tree-copy') };
    };
    const t0 = await farTree(LIVE, 'w'), t1 = await farTree(LIVE, 'b', { stopAt: 4 }), t2 = await farTree(LIVE, 'm', { makeAt: 5 }), t3 = await farTree(LIVE, 'e', { endAfterMs: 80 });
    const sameTree = (a, b) => fs.readdirSync(a).every((x) => { const p = path.join(a, x), q = path.join(b, x); return fs.statSync(p).isDirectory() ? sameTree(p, q) : fs.readFileSync(p, 'utf8') === fs.readFileSync(q, 'utf8'); });
    const DOTLESS = routes(anchored(anchored(FILES, "    'printf . || exit 1',   // the hub's link asked once more before the name is taken: a link gone raises PIPE here (or fails the write), the trap removes the stage\n", '', 'the last dot'), "i=$((i + 1)); printf . || exit 1; [ ${H} = 0 ] || sleep ${H}; done`,", 'i=$((i + 1)); [ ${H} = 0 ] || sleep ${H}; done`,', 'the piece dot').replace("printf . >> \"$S.n\"; printf . || exit 1;", "printf . >> \"$S.n\";").replace("sync_tree \"$S\" || exit 1; printf . || exit 1'", "sync_tree \"$S\" || exit 1'").replace("\n    '  say VS-NAMING; mv -- \"$S\" \"$T\" || exit 1; b=${S##*/}',\n", "\n    '  mv -- \"$S\" \"$T\" || exit 1; b=${S##*/}',\n"), 'dotless');   // r9689: the line said before the take writes too — cut with the dots (stale-pins: kept — the RED restores the walk cure's take line)
    const t3r = await farTree(DOTLESS, 'r', { endAfterMs: 80 });
    ok(t0.r.code === 0 && sameTree(t0.from, t0.to) && t0.stages.length === 0
      && t1.r.code === 4 && /VS-COPY-STOP \d+ 13/.test(t1.r.out) && t1.stages.length === 0 && !fs.existsSync(t1.to)
      && t2.r.code === 3 && /made at .* meanwhile/.test(t2.r.err) && t2.stages.length === 0 && fs.readdirSync(t2.to).length === 0
      && t3.r.code !== 0 && t3.stages.length === 0 && !fs.existsSync(t3.to),
      `(e) the far folder: whole, its name taken once; stopped by the mark mid-tree (no stage, no name); a name made meanwhile refused, the stage removed; THE HUB OR ITS LINK GONE mid-copy: the next write meets the closed pipe, the trap removes the stage, nothing takes the name (exit ${t3.r.code})`, JSON.stringify({ t1: t1.r.out.slice(-80), t2: t2.r.err.slice(-120), t3: { code: t3.r.code, sig: t3.r.sig } }));
    ok(fs.existsSync(t3r.to),
      `(e) RED (the far script writes no dot, in a copy): the link gone, the copy runs on and takes the name (exit ${t3r.r.code}, the name ${fs.existsSync(t3r.to) ? 'stands' : 'absent'})`);
    // the one end no trap sees (power lost): an earlier copy's stage stays under its partial name — a later copy says it and leaves it
    const d5 = scene(), from5 = path.join(d5, 'f.txt'), to5 = path.join(d5, 'g.txt'); fs.writeFileSync(from5, 'f\n'); fs.writeFileSync(`${to5}.vs-partial-0123abcd`, 'half');
    const r5 = await runFar(LIVE.__scs({ from: from5, to: to5, rnd: 'ef55', shqp: (x) => `'${String(x).replace(/'/g, `'\\''`)}'` }));
    ok(r5.code === 0 && /VS-COPY-LEFT g\.txt\.vs-partial-0123abcd/.test(r5.out) && fs.existsSync(`${to5}.vs-partial-0123abcd`) && fs.readFileSync(to5, 'utf8') === 'f\n',
      '(e) an earlier copy\'s stage (a machine that lost its power mid-copy) is said by the next copy and never removed by its looks');
    // (f) a REPLACE of ONE FILE there (主开发 r9366 (1)), the far script's Replace form: whole, the name replaced and the source's times kept; stopped
    // by the mark mid-file, the file standing there untouched and no stage; a folder at the name refused in the release's words, nothing inside it
    const RFW = 'a folder stands at the name: a file is not copied over it', Q = (x) => `'${String(x).replace(/'/g, `'\\''`)}'`;
    const farReplace = async (R, tag, { mark = false, folder = false } = {}) => {
      const d = scene(), from = path.join(d, 'big.bin'), to = path.join(d, 'old.bin'), rnd = `ef${tag}`;
      const body = big(from, 512 * 1024); fs.utimesSync(from, new Date(1e12), new Date(1e12));
      if (folder) fs.mkdirSync(to); else fs.writeFileSync(to, 'the old file\n');
      const r = await runFar(R.__scs({ from, to, rnd, at: 1024, size: 32 * 1024, holdS: 0.02, replace: RFW, shqp: Q }), { onDot: (n) => { if (mark && n === 4) fs.writeFileSync(path.join(d, `.vs-stop-${rnd}`), ''); } });
      const kind = fs.existsSync(to) ? (fs.statSync(to).isDirectory() ? 'folder' : 'file') : 'none';
      return { r, d, to, body, kind, inside: kind === 'folder' ? fs.readdirSync(to) : [], stages: stageOf(d, 'old.bin'), markLeft: fs.existsSync(path.join(d, `.vs-stop-${rnd}`)) };
    };
    const rw = await farReplace(LIVE, '1'), rs = await farReplace(LIVE, '2', { mark: true }), rf = await farReplace(LIVE, '3', { folder: true }), rsr = await farReplace(FARDEAF, '4', { mark: true });
    const rst = /VS-COPY-STOP (\d+) (\d+) (\d+) (\d+)/.exec(rs.r.out) || [];
    ok(rw.r.code === 0 && rw.kind === 'file' && Buffer.compare(fs.readFileSync(rw.to), rw.body) === 0 && Math.round(fs.statSync(rw.to).mtimeMs) === 1e12 && rw.stages.length === 0
      && rs.r.code === 4 && Number(rst[3]) > 0 && Number(rst[3]) < 512 * 1024 && fs.readFileSync(rs.to, 'utf8') === 'the old file\n' && rs.stages.length === 0 && !rs.markLeft
      && rf.r.code === 5 && rf.r.err.includes(RFW) && rf.kind === 'folder' && rf.inside.length === 0 && rf.stages.length === 0
      && rsr.r.code === 0 && Buffer.compare(fs.readFileSync(rsr.to), rsr.body) === 0,
      `(f) a Replace of one file there: whole (the name replaced, the source's times kept); stopped by the mark at ${rst[3]} of ${rst[4]} bytes with the file standing there UNTOUCHED, no stage; a folder at the name refused («${rf.r.err.trim()}»), nothing inside it — RED (no mark read between pieces, in a copy): the standing file replaced after the press`, JSON.stringify({ rw: rw.r.code, rs: { code: rs.r.code, err: rs.r.err.slice(-160) }, rf: { code: rf.r.code, err: rf.r.err.slice(-160) } }));
    const REPFOLD = routes(anchored(anchored(anchored(FILES, "    replace ? `if [ -d \"$T\" ] && [ ! -L \"$T\" ]; then said ${RW}; exit 5; fi` : ", "    replace ? ':' : ", 'the Replace\'s first look'),
      "    `if [ -d \"$T\" ] && [ ! -L \"$T\" ]; then said ${RW}; exit 5; fi`,   // a Replace's LAST look: a folder at the name is never replaced\n", '', 'the Replace\'s last look'),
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
      const held = (cmd) => (/VS-COPY-DONE|cp -p --|mv -n '/.test(cmd) ? `while [ ! -e ${Q(gate)} ]; do sleep 0.02; done; ${cmd}` : cmd);
      m._run = (id, cmd) => new Promise((resolve, reject) => { execFile('sh', ['-c', held(cmd)], { encoding: 'buffer', timeout: 20000 }, (err, out, e) => (err ? reject(new Error(String(e || '').trim() || err.message)) : resolve(out))); });
      m._spawn = (id, cmd) => { m.spawned = true; return spawn('sh', ['-c', held(cmd)], { stdio: ['ignore', 'pipe', 'pipe'] }); };
      m.info = async (id, q) => ({ isDirectory: fs.statSync(q).isDirectory() });
      m._win = async () => null;
      return m;
    };
    const replaceRoad = async (R, tag) => {
      const d = scene(), gate = path.join(d, 'go'), from = path.join(d, 'new.txt'), to = path.join(d, 'old.txt'); fs.writeFileSync(from, 'the new file\n'); fs.writeFileSync(to, 'the old file\n');
      const op = running(to), id = `tf-rep-${tag}`, m = farMachine(gate); R.__transferOps.set(id, op);
      const req = { body: { src: from, dest: to, host: 'm1', overwrite: true }, query: {}, headers: {}, socket: {}, app: { locals: { getRemoteFs: () => m, safeFs: pool(W_LIVE) } }, _transferOp: op };
      const p = R.__doCopy(req, R.__opSink(op, id));
      for (let k = 0; k < 150 && !m.spawned; k++) await sleep(5);   // the press once the far copy is started (held from the branch's first line)
      const pressed = ask(R, 'delete', id).body, during = ask(R, 'get', id).body.status;
      fs.writeFileSync(gate, ''); await p;
      return { pressed, during, after: ask(R, 'get', id).body, landed: fs.readFileSync(to, 'utf8'), stages: stageOf(d, 'old.txt') };
    };
    const RELREP = routes(anchored(anchored(FILES, TOPHOLD_COPY, '', 'the hold from the branch\'s first line'), "    return sameHostStagedCopy(R, { from, to, op, rnd: stageRnd, replace: move ? `${path.posix.basename(to)} is a folder, not a file — nothing was replaced` : `a folder stands at ${to}: a file is not copied over it`, move });\n",
      "    const part = `${to}${PARTIAL_SUFFIX}-${require('crypto').randomBytes(6).toString('hex')}`, folderThere = `if [ -d ${sqpm(to)} ] && [ ! -L ${sqpm(to)} ]; then echo ${sqm(move ? `${path.posix.basename(to)} is a folder, not a file — nothing was replaced` : `a folder stands at ${to}: a file is not copied over it`)} >&2; exit 3; fi`;   // fresh read 3 (S3): a move's refusal in this machine's words\n    const linkDir = `{ [ ! -L ${sqpm(to)} ] || [ ! -d ${sqpm(to)} ] || rm -f -- ${sqpm(to)}; }`;   // fresh read 3 (S3): only a link naming a FOLDER removed first (mv would move INTO it); a link to a file is replaced by the rename itself\n    const cmd = move ? `${folderThere}\\n${linkDir} && mv -f -- ${sqpm(from)} ${sqpm(to)}`\n      : `${SYNC_FILE}\\n${folderThere}\\n{ cp -p -- ${sqpm(from)} ${sqpm(part)} && sync_file ${sqpm(part)} && ${linkDir} && mv -f -- ${sqpm(part)} ${sqpm(to)}; } || { rm -f -- ${sqpm(part)}; exit 1; }`;\n    try { await R.fs._run(R.host, `sh -c ${sqm(cmd)}`, { timeoutMs: 120000 }); return { status: 200, body: { success: true, dest: to } }; }\n    catch (e) { return { status: 400, body: { ...fsErrorBody(e), error: lastWords(e && e.message) || String(e) } }; }   // verify-r2: the code rides along\n", 'the release\'s Replace of one file there (cp -p, mv -f, the 120 s bound)'), 'relrep');   // stale-pins: kept — the RED restores the release's single-file block whole
    const rp = await replaceRoad(LIVE, 'a'), rpr = await replaceRoad(RELREP, 'r');
    ok(rp.during === 'running' && rp.after.status === 'done' && rp.after.cancelUncarried === true && rp.landed === 'the new file\n' && rp.stages.length === 0
      && rpr.during === 'cancelled' && rpr.landed === 'the new file\n',
      `(g) the route: a Replace of one file there HOLDS its Cancel (the row «${rp.during}» while the far copy ran), a small file landed whole and is said uncarried — RED (the release's road, in a copy): «${rpr.during}» at the press, then it landed`, JSON.stringify({ rp: rp.after, rpr: rpr.after }));
    // (e2) a path NOT ROOTED (an API's «tree»: the release's cp read it from the shell's start folder): rooted before any cd — the folder copied
    // whole beside its source, no stage left — RED (no rooting, in a copy): after its cd the copy names another place, fails, its stage stays behind
    const unrooted = async (R, tag) => { const d = scene(); filesOf(path.join(d, 'tree'), 3); const r = await runFar(R.__scs({ from: 'tree', to: 'tree-copy', rnd: `ab${tag}`, shqp: Q }), { cwd: d }); return { r, whole: fs.existsSync(path.join(d, 'tree-copy', 'f02.txt')), stages: stageOf(d, 'tree-copy') }; };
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
      const rf = await runFar(R.__scs({ from: path.join(d, 'lf'), to: path.join(d, 'lf-copy'), rnd: `ac${tag}`, shqp: Q }));
      const rd = await runFar(R.__scs({ from: path.join(d, 'ld'), to: path.join(d, 'ld-copy'), rnd: `ad${tag}`, shqp: Q }));
      const rx = await runFar(R.__scs({ from: path.join(d, 'lx'), to: path.join(d, 'lx-copy'), rnd: `af${tag}`, shqp: Q }));
      return { rf, rd, rx, lx: isLink(path.join(d, 'lx-copy')) && fs.readlinkSync(path.join(d, 'lx-copy')) === 'nowhere', lf: isLink(path.join(d, 'lf-copy')) && fs.readlinkSync(path.join(d, 'lf-copy')) === 'target.txt', ld: isLink(path.join(d, 'ld-copy')) && fs.readlinkSync(path.join(d, 'ld-copy')) === 'tdir', lfFile: !isLink(path.join(d, 'lf-copy')) && fs.existsSync(path.join(d, 'lf-copy')), stages: [...stageOf(d, 'lf-copy'), ...stageOf(d, 'ld-copy'), ...stageOf(d, 'lx-copy')] };
    };
    const NOLINK = routes(anchored(FILES, "    'if [ -L \"$F\" ] || [ -p \"$F\" ] || [ -S \"$F\" ] || [ -b \"$F\" ] || [ -c \"$F\" ]; then',", "    'if false; then',", 'the link branch'), 'nolink');
    const lk = await linkCopy(LIVE, '1'), lkr = await linkCopy(NOLINK, '2');
    ok(lk.rf.code === 0 && lk.rd.code === 0 && lk.rx.code === 0 && lk.lf && lk.ld && lk.lx && lk.stages.length === 0 && lkr.lfFile && lkr.rd.code !== 0 && !lkr.lx,
      `(e3) a link at the top copied as the link — to a file, to a folder (never walked), DANGLING — RED (no link branch, in a copy): a regular file for the link to a file, exit ${lkr.rd.code} for the link to a folder, exit ${lkr.rx.code} for the dangling one`, JSON.stringify({ rf: [lk.rf.code, lk.rf.err.slice(-120)], rd: [lk.rd.code, lk.rd.err.slice(-120)] }));
    // (a3) THIS MACHINE (主开发 r9447 (1)): a top-level LINK to a file over the piece threshold, a Cancel's mark handed — the walk reads the LINK
    // (lstat): copied AS THE LINK by one fs.cpSync, as the release's walk did (its target written absolute: cpSync's verbatimSymlinks is false, the
    // release's the same), never followed, never in pieces — RED (the walk follows the link, in a copy): a regular file with the target's bytes
    const linkHere = async (workerPath, tag) => {
      const Pl = new SF15({ poolSize: 1, name: 'transfer-cancel-end', ...(workerPath ? { workerPath } : {}) }); pools.push(Pl);
      const d = scene(), target = path.join(d, 'big.bin'), src = path.join(d, 'big-link'), dest = path.join(d, 'big-link-copy');
      big(target); fs.symlinkSync('big.bin', src);
      const e = await Pl.call('copy', { src, dest, overwrite: false, tag: `t${tag}`, cancel: path.join(d, `mark-${tag}`), shown: dest, piece: PIECE }).then(() => null, (x) => x);
      let st = null; try { st = fs.lstatSync(dest); } catch { }
      return { e, link: !!st && st.isSymbolicLink() && path.resolve(d, fs.readlinkSync(dest)) === target, file: !!st && st.isFile(), stages: stageOf(d, 'big-link-copy') };
    };
    const FOLLOWED = MC.write(SFW_REL, anchored(SFW, "        copyOneCarried(s, d, o, l);   // row B-420a: a large file in pieces, the mark read between them\n", "        copyOneCarried(s, d, o, fs.statSync(s));\n", 'the walk reads the link itself'), 'w-followed');
    const lh = await linkHere(null, 'lh'), lhr = await linkHere(FOLLOWED, 'lhr');
    ok(lh.e === null && lh.link && lh.stages.length === 0 && lhr.e === null && lhr.file,
      `(a3) this machine: a top-level link to a 4 MiB file (pieces from 1 MiB, a mark handed) copied as the link, never in pieces — RED (the walk follows it, in a copy): a regular file`, JSON.stringify({ e: lh.e && lh.e.message }));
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
    const RW = (R) => (from, to) => runFar(R.__scs({ from, to, rnd: 'bcd', replace: `a folder stands at ${to}: a file is not copied over it`, shqp: Q }));
    const NOLINKRULE = routes(anchored(FILES, "    '{ [ ! -L \"$T\" ] || [ ! -d \"$T\" ] || rm -f -- \"$T\"; }; b=${S##*/}; say VS-NAMING; mv -f", "    'b=${S##*/}; say VS-NAMING; mv -f", 'the Replace\'s link rule'), 'nolinkrule');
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
      let m;
      if (device) m = { as() { return this; }, _win: async () => { await first; return {}; }, _run: async () => '0', standsAt: async () => { await first; return false; },
        copy: async (h, a, b) => { did.push('copy'); fs.copyFileSync(a, b); return { success: true }; }, move: async (h, a, b) => { did.push('move'); fs.renameSync(a, b); return { success: true }; } };
      else {
        m = farMachine(path.join(d, 'go'));
        const w0 = m._win, r0 = m._run, s0 = m._spawn;
        m._win = async (...a) => { await first; return w0(...a); }; m._run = async (...a) => { await first; return r0(...a); };
        m._spawn = (...a) => { did.push('spawn'); fs.writeFileSync(path.join(d, 'go'), ''); return s0(...a); };
      }
      const op = running(to); R.__transferOps.set(id, op);
      const req = { body: { src: from, dest: to, host: 'm1', ...(replace ? { overwrite: true } : {}) }, query: {}, headers: {}, socket: {}, app: { locals: { getRemoteFs: () => m, safeFs: pool(W_LIVE) } }, _transferOp: op };
      const pr = (device === 'move' ? R.__doMove : R.__doCopy)(req, R.__opSink(op, id));
      await sleep(30);   // the route waits on its first far round trip
      ask(R, 'delete', id); const during = ask(R, 'get', id).body.status;
      release(); await pr;
      return { during, after: ask(R, 'get', id).body, did, toText: fs.existsSync(to) ? fs.readFileSync(to, 'utf8') : null, fromThere: fs.existsSync(from) };
    };
    const ec = await early(LIVE), er = await early(LIVE, { replace: true }), edc = await early(LIVE, { device: 'copy' }), edm = await early(LIVE, { device: 'move' });
    const jrc = await early(TIPROAD), jrr = await early(TIPROAD, { replace: true }), rdc = await early(TIPROAD, { device: 'copy' }), rdm = await early(TIPROAD, { device: 'move' });
    const none = (x, text) => x.during === 'running' && x.after.status === 'cancelled' && /^cancelled before anything was (copied|moved)$/.test(String(x.after.error)) && x.did.length === 0 && x.toText === text;
    ok(none(ec, null) && none(er, 'the old file\n') && none(edc, null) && none(edm, null) && edm.fromThere
      && jrc.during === 'cancelled' && jrc.toText === 'the new file\n' && jrr.during === 'cancelled' && jrr.toText === 'the new file\n' && rdc.did.includes('copy') && rdm.did.includes('move'),
      `(j) a press before the first far round trip returns: held, then nothing started — a small file, a Replace (the old file stands), a device's copy and its move — RED (the tip's road, in a copy): «${jrc.during}» at the press, then it landed`, JSON.stringify({ ec: ec.after, er: er.after, edc: edc.after, edm: edm.after, red: [jrc.toText, jrr.toText, rdc.did, rdm.did] }));
    // (k) 主开发 r9453 MUST 2: A COPY NEVER WIDENS WHAT IT COPIES — every folder of the stage made private first, every entry given its source's exact
    // mode deepest first before the name: a 700 top folder and a 700 inner folder come out 700, a read-only (555) folder copies and keeps 555, a 666
    // file stays 666; refused at its last look with a read-only folder in its stage: the stage removed — RED (the tip's mkdir, in a copy): wider
    const modeOf = (q) => fs.statSync(q).mode & 0o7777;
    const modeTree = async (R, tag, { makeAt = 0 } = {}) => {
      const d = scene(), from = path.join(d, 'priv'), to = path.join(d, 'priv-copy');
      fs.mkdirSync(path.join(from, 'sec'), { recursive: true }); fs.mkdirSync(path.join(from, 'ro'));
      fs.writeFileSync(path.join(from, 'a.txt'), 'a\n'); fs.writeFileSync(path.join(from, 'sec', 's.txt'), 's\n'); fs.writeFileSync(path.join(from, 'ro', 'r.txt'), 'r\n');
      fs.chmodSync(path.join(from, 'a.txt'), 0o666); fs.chmodSync(path.join(from, 'sec'), 0o700); fs.chmodSync(path.join(from, 'ro'), 0o555); fs.chmodSync(from, 0o700);
      const r = await runFar(R.__scs({ from, to, rnd: `ba${tag}`, shqp: Q }), { onDot: (n) => { if (makeAt && n === makeAt) fs.mkdirSync(to, { recursive: true }); } });
      const m = fs.existsSync(path.join(to, 'sec')) ? { top: modeOf(to), sec: modeOf(path.join(to, 'sec')), ro: modeOf(path.join(to, 'ro')), a: modeOf(path.join(to, 'a.txt')) } : null;
      const stages = stageOf(d, 'priv-copy');
      for (const q of [path.join(from, 'ro'), path.join(to, 'ro')]) { try { fs.chmodSync(q, 0o755); } catch { } }   // the scene removable after
      return { r, m, stages };
    };
    const MODELESS = routes(anchored(anchored(anchored(anchored(FILES, "    'umask 077',   // 主开发 r9578 MUST 1: everything this script makes is PRIVATE until it is given its source's exact mode (the stage, its marks, a pipe made again)\n", '', 'the script\'s private umask (r9578)'), "    `  find . -depth ! -type l -exec sh -c '${MODES}' sh \"$S\" {} + || exit 1", "    `  :", 'the modes pass'), "mkdir -m 700 -- \"$S/\\${p#./}\"", "mkdir -- \"$S/\\${p#./}\"", 'the inner folders made private'), "    '  mkdir -m 700 -- \"$S\" || exit 1; own=1; : > \"$S.n\"',", "    '  mkdir -- \"$S\" || exit 1; own=1; : > \"$S.n\"',", 'the top folder made private'), 'modeless');   // stale-pins: kept — the RED restores the tip's text
    const mt = await modeTree(LIVE, '1'), mf = await modeTree(LIVE, '2', { makeAt: 4 }), mtr = await modeTree(MODELESS, '3');
    ok(mt.r.code === 0 && mt.m && mt.m.top === 0o700 && mt.m.sec === 0o700 && mt.m.ro === 0o555 && mt.m.a === 0o666 && mt.stages.length === 0
      && mf.r.code === 3 && mf.stages.length === 0 && mtr.r.code === 0 && !!mtr.m && (mtr.m.top !== 0o700 || mtr.m.sec !== 0o700),
      `(k) a folder copied on one ssh machine keeps its modes: top ${mt.m && mt.m.top.toString(8)}, inner ${mt.m && mt.m.sec.toString(8)}, read-only ${mt.m && mt.m.ro.toString(8)}, a file ${mt.m && mt.m.a.toString(8)}; refused at its last look with a 555 folder staged: its stage removed — RED (the tip's mkdir, in a copy): top ${mtr.m && mtr.m.top.toString(8)}, inner ${mtr.m && mtr.m.sec.toString(8)}`, JSON.stringify({ mf: [mf.r.code, mf.r.err.slice(-120)] }));
    // (l) 主开发 r9453 (a): ONE MODE RULE, every size, the source's EXACT mode — on THIS machine a file over the piece threshold comes out 666 like a
    // smaller one (the open's mode is cut by the hub's mask; fchmod gives it back); its answer says it was written in pieces, a smaller one's does
    // not — RED (no fchmod, in a copy): the large file's mode cut by the mask
    const modeHere = async (workerPath, tag, size) => {
      const Pl = new SF15({ poolSize: 1, name: 'transfer-cancel-end', ...(workerPath ? { workerPath } : {}) }); pools.push(Pl);
      const d = scene(), src = path.join(d, 'm.bin'), dest = path.join(d, 'm-copy.bin'); big(src, size); fs.chmodSync(src, 0o666);
      const res = await Pl.call('copy', { src, dest, overwrite: false, tag: `t${tag}`, cancel: path.join(d, `mark-${tag}`), shown: dest, piece: PIECE }).then((x) => x, (e) => ({ failed: e && e.message }));
      return { res, mode: fs.existsSync(dest) ? modeOf(dest) : null };
    };
    const NOFCHMOD = MC.write(SFW_REL, anchored(SFW, "    fs.fchmodSync(wfd, l.mode & 0o7777);   // 主开发 r9453 (a): the source's EXACT mode (the open's is cut by the hub's mask), as cpSync gives a smaller file\n", '', 'the exact mode'), 'w-nofchmod');
    const mh = await modeHere(null, 'mh', 4 * 1024 * 1024), jms = await modeHere(null, 'jms', 64 * 1024), mhr = await modeHere(NOFCHMOD, 'mhr', 4 * 1024 * 1024);
    ok(mh.mode === 0o666 && !!mh.res && mh.res.pieces === true && jms.mode === 0o666 && !!jms.res && !jms.res.pieces && mhr.mode !== null && mhr.mode !== 0o666,
      `(l) this machine: a file in pieces comes out ${mh.mode && mh.mode.toString(8)} as a smaller one (${jms.mode && jms.mode.toString(8)}), its answer «pieces» ${mh.res && mh.res.pieces} — RED (no fchmod, in a copy): ${mhr.mode && mhr.mode.toString(8)}`, JSON.stringify({ mh: mh.res, jms: jms.res }));
    // (l2) 主开发 r9578 (the round's should): «written in pieces» is said of the ITEM only — a folder holding a large file written in pieces is not said so
    // (its words would name the folder) — RED (any file of the op, in a copy): the folder said «pieces»
    const folderPieced = async (workerPath, tag) => { const Pl = new SF15({ poolSize: 1, name: 'transfer-cancel-end', ...(workerPath ? { workerPath } : {}) }); pools.push(Pl);
      const d = scene(), src = path.join(d, 'tree'); big(path.join(src, 'big.bin')); fs.writeFileSync(path.join(src, 'small.txt'), 's\n');
      return Pl.call('copy', { src, dest: path.join(d, 'tree-copy'), overwrite: false, tag: `t${tag}`, cancel: path.join(d, `mark-${tag}`), shown: path.join(d, 'tree-copy'), piece: PIECE }).then((x) => x, (e) => ({ failed: e && e.message })); };
    const fp1 = await folderPieced(null, 'fp1'), fp1r = await folderPieced(MC.write(SFW_REL, anchored(SFW, "return PIECED && PIECED === payload.src && r && r.result ?", 'return PIECED && r && r.result ?', 'the item only'), 'w-anypiece'), 'fp1r');   // stale-pins: kept — the RED restores the earlier any-file rule
    ok(!!fp1 && fp1.success === true && !fp1.pieces && !!fp1r && fp1r.pieces === true,
      `(l2) a folder holding a file in pieces is not said «pieces» (${fp1 && fp1.pieces}) — RED (any file of the op, in a copy): ${fp1r && fp1r.pieces}`, JSON.stringify({ fp1, fp1r }));
    // (m) 主开发 r9453 (b): WHAT A PERSON IS TOLD IS TRUE — the ssh client's own end (255) with no closing line of the script: UNKNOWN, never «nothing
    // stands» (a closing «done» before it: landed); a file written in pieces that still landed after a press: «after its last piece», never «in one
    // piece» — on one ssh machine by the script's own line, on this machine by the worker's answer — RED (each cut, in a copy)
    let cannedSeq = 0;
    const canned = async (R, out, code, { errs = [], press = false, delayS = 0 } = {}) => {
      const d = scene(), from = path.join(d, 'a.txt'), to = path.join(d, 'b.txt'), id = `tf-canned-${++cannedSeq}`; fs.writeFileSync(from, 'a\n');
      const m = farMachine(path.join(d, 'go')); fs.writeFileSync(path.join(d, 'go'), '');
      m._spawn = () => { m.spawned = true; return spawn('sh', ['-c', `sleep ${delayS}; ${[...out.map((x) => `echo '${x}'`), ...errs.map((x) => `echo '${x}' >&2`)].join('; ') || ':'}; exit ${code}`], { stdio: ['ignore', 'pipe', 'pipe'] }); };
      const op = running(to); R.__transferOps.set(id, op);
      const pr = R.__doCopy({ body: { src: from, dest: to, host: 'm1' }, query: {}, headers: {}, socket: {}, app: { locals: { getRemoteFs: () => m, safeFs: pool(W_LIVE) } }, _transferOp: op }, R.__opSink(op, id));
      if (press) { for (let k = 0; k < 200 && !m.spawned; k++) await sleep(5); ask(R, 'delete', id); }
      await pr; await sleep(30);
      return { st: ask(R, 'get', id).body, op, d };
    };
    const LOSTCUT = routes(anchored(FILES, "  if (!ended && (code === 255 || code === null)) return { status: 400, body: withNotes({ error: `the link to that machine was lost: the copy of ${name} there may still finish or be removed by itself`, code: 'link_lost', params: { name } }) };\n", '', 'the lost link said'), 'lostcut'), LATECUT = routes(anchored(FILES, "  if (op && /^VS-COPY-PIECES$/m.test(head)) op.cancelRoad = 'pieces';   // (b): a Cancel that still lands came after its last look, never «in one piece»\n", '', 'pieces said'), 'latecut');
    const lost = await canned(LIVE, [], 255), lostDone = await canned(LIVE, ['VS-COPY-DONE'], 255), late = await canned(LIVE, ['VS-COPY-PIECES', 'VS-COPY-DONE'], 0, { press: true, delayS: 0.3 });
    const lostR = await canned(LOSTCUT, [], 255), lateR = await canned(LATECUT, ['VS-COPY-PIECES', 'VS-COPY-DONE'], 0, { press: true, delayS: 0.3 });
    const lateWords = speak('en', () => P.en.cancelEndWords(P.en.cancelEndOf({ ok: true, pressed: true, uncarried: !!late.st.cancelUncarried, road: late.st.cancelRoad }), 'big.bin'));
    const localRoad = async (R) => { const d = scene(), from = path.join(d, 'x.bin'), to = path.join(d, 'y.bin'); fs.writeFileSync(from, 'x'); const op = running(to);
      const P2 = { call: async (o, x, opt) => (o === 'copy' ? { success: true, pieces: true } : pool(W_LIVE).call(o, x, opt)) };
      await call(R.__doCopy, { src: from, dest: to }, { P: P2, op }); return op.cancelRoad || null; };
    const lr = await localRoad(LIVE), lrr = await localRoad(routes(anchored(FILES, ".then((cr) => { if (op && cr && cr.pieces) op.cancelRoad = 'pieces'; })", '', 'the worker\'s «pieces» read'), 'localcut'));
    ok(lost.st.status === 'error' && lost.st.code === 'link_lost' && /may still finish or be removed by itself/.test(String(lost.st.error)) && lostDone.st.status === 'done'
      && late.st.status === 'done' && late.st.cancelUncarried === true && late.st.cancelRoad === 'pieces' && /last piece had been read/.test(lateWords) && lr === 'pieces'
      && lostR.st.code === 'copy_unfinished' && lateR.st.cancelRoad !== 'pieces' && lrr !== 'pieces',
      `(m) a lost link said unknown («${lost.st.error}»), a done line before it landed; a late press on a file in pieces: «${lateWords}», on this machine too (road ${lr}) — RED (each cut, in a copy): «${lostR.st.error}», road ${lateR.st.cancelRoad || 'none'} / ${lrr || 'none'}`, JSON.stringify({ lost: lost.st, late: late.st }));
    // (n) 主开发 r9453 (c): THE MARK NEVER LEFT IN A PERSON'S FOLDER — a press whose mark lands only after the copy closed (a slow link): removed once
    // closed — RED (no removal after the close, in a copy): the hidden .vs-stop file stays beside the person's files
    let markSeq = 0;
    const markLate = async (R) => {
      const d = scene(), gate = path.join(d, 'go'), from = path.join(d, 'a.txt'), to = path.join(d, 'b.txt'), id = `tf-mark-${++markSeq}`; fs.writeFileSync(from, 'a\n');
      const m = farMachine(gate), r0 = m._run;
      m._run = async (h, cmd) => { if (/^: > /.test(cmd) && /\.vs-stop-/.test(cmd)) await sleep(400); return r0(h, cmd); };   // the mark's write lands late
      const op = running(to); R.__transferOps.set(id, op);
      const pr = R.__doCopy({ body: { src: from, dest: to, host: 'm1' }, query: {}, headers: {}, socket: {}, app: { locals: { getRemoteFs: () => m, safeFs: pool(W_LIVE) } }, _transferOp: op }, R.__opSink(op, id));
      for (let k = 0; k < 200 && !m.spawned; k++) await sleep(5);
      ask(R, 'delete', id); fs.writeFileSync(gate, ''); await pr; await sleep(800);
      return { left: fs.readdirSync(d).filter((x) => x.startsWith('.vs-stop-')), landed: fs.existsSync(to) };
    };
    const ml = await markLate(LIVE), mlr = await markLate(routes(anchored(FILES, "  child.once('close', () => { closed = true; if (markSent) markSent.finally(() => R.fs._run(R.host, `rm -f -- ${sqpm(mark)}`).catch(() => { })); });\n", "  child.once('close', () => { closed = true; });\n", 'the mark removed after the close'), 'markcut'));
    ok(ml.landed && ml.left.length === 0 && mlr.left.length === 1,
      `(n) a mark that lands after the copy closed is removed (${ml.left.length} left) — RED (no removal, in a copy): ${mlr.left.join(', ') || 'none'} left in the person's folder`);
    // (o) 主开发 r9453 (d): A PIPE in a folder and at the top is made again as what it is, never opened — never a hang; a Replace whose source is a pipe
    // refused by name — RED (cp without -R, in a copy): the pipe is OPENED, waits for a writer (the leg gives it one), comes out a regular file
    const { spawnSync } = require('node:child_process');
    const fifoCopy = async (R, tag) => {
      const d = scene(), from = path.join(d, 'tree'), to = path.join(d, 'tree-copy'), pipes = [path.join(from, 'pipe'), path.join(d, 'top-pipe')];
      fs.mkdirSync(from); fs.writeFileSync(path.join(from, 'a.txt'), 'a\n'); for (const q of pipes) spawnSync('mkfifo', [q]);
      let fed = 0; const feeder = setInterval(() => { for (const q of pipes) { try { fs.closeSync(fs.openSync(q, fs.constants.O_WRONLY | fs.constants.O_NONBLOCK)); fed++; } catch { } } }, 1500);   // only a reader that OPENED a pipe meets a writer
      const t0 = Date.now();
      const rt = await runFar(R.__scs({ from, to, rnd: `ca${tag}`, shqp: Q })), rp = await runFar(R.__scs({ from: pipes[1], to: path.join(d, 'top-pipe-copy'), rnd: `cb${tag}`, shqp: Q }));
      const jrr = await runFar(R.__scs({ from: pipes[1], to: path.join(d, 'a.txt'), rnd: `cc${tag}`, replace: 'a folder stands there', shqp: Q }));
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
      const r = await runFar(R.__scs({ from, to, rnd: `da${tag}`, holdS: 0.02, shqp: Q }), { pipeIgnored: true, onStart: (c) => setTimeout(() => c.stdout.destroy(), 80) });
      return { r, stages: stageOf(d, 'tree-copy'), named: fs.existsSync(to) }; };
    const pg = await pipeGone(LIVE, '1'), pgr = await pipeGone(DOTSBLIND, '2');
    ok(pg.r.code !== 0 && pg.stages.length === 0 && !pg.named && pgr.named,
      `(p) SIGPIPE ignored, the link gone: the next dot ends it (exit ${pg.r.code}), the stage removed, no name — RED (dots unchecked, in a copy): the copy took the name`);
    // (q) THIS MACHINE's Replace stopped INSIDE a large file (the round's should, lens three): a folder holding one 4 MiB file merged over one that
    // holds its old copy, the mark written mid-file — the stop's bytes below the size, the old file at the name UNTOUCHED — RED (mergeOver's carried
    // stage cut, in a copy): the file lands whole after the press
    const mergeIn = async (workerPath, tag) => {
      const Pl = new SF15({ poolSize: 1, name: 'transfer-cancel-end', ...(workerPath ? { workerPath } : {}) }); pools.push(Pl);
      const d = scene(), src = path.join(d, 'src'), dest = path.join(d, 'dst'), mark = path.join(d, `mark-${tag}`);
      const body = big(path.join(src, 'big.bin')); fs.mkdirSync(dest, { recursive: true }); fs.writeFileSync(path.join(dest, 'big.bin'), 'the old copy\n');
      const pr = Pl.call('copy', { src, dest, overwrite: true, tag: `t${tag}`, cancel: mark, shown: dest, piece: PIECE }).then(() => null, (e) => e);
      for (let k = 0; k < 400 && sizeOf(stageOf(dest, 'big.bin')) < 256 * 1024; k++) await sleep(5);
      fs.writeFileSync(mark, '');
      const e = await pr;
      return { e, now: fs.readFileSync(path.join(dest, 'big.bin')), body, stages: stageOf(dest, 'big.bin') };
    };
    const mi = await mergeIn(null, 'mi'), mir = await mergeIn(MC.write(SFW_REL, anchored(SFW, "      else if (o.cancel) stageCopy(s, d, tag, false, { cancel: o.cancel, piece: o.piece, paced: true });   // row B-420a: its own stage carries the Cancel, in pieces when large\n", '', 'the merge\'s carried stage'), 'w-mergedeaf'), 'mir');
    const jmq = (mi.e && mi.e.params) || {};
    ok(!!mi.e && Number(jmq.bytes) > 0 && Number(jmq.bytes) < 4 * 1024 * 1024 && Number(jmq.size) === 4 * 1024 * 1024 && mi.now.toString() === 'the old copy\n' && mi.stages.length === 0 && Buffer.compare(mir.now, mir.body) === 0,
      `(q) this machine's Replace stopped inside a large file at ${jmq.bytes} of ${jmq.size}, the old file untouched — RED (the merge's carried stage cut, in a copy): it landed whole`, JSON.stringify({ e: mi.e && { message: mi.e.message, params: mi.e.params } }));
    // (r) the far copy's answers as the row shows them (the round's should, lens three): a stop inside a file → cancel_in_file (cancelled, its bytes);
    // a name made meanwhile → 400 made_meanwhile, a name that stood → 409 exists; an earlier stage → its note names the FOLDER it stands in — RED (the
    // stop's line unread, in a copy): «did not finish»
    const stopA = await canned(LIVE, ['VS-COPY-STOP 0 1 1048576 4194304'], 4, { press: true, delayS: 0.3 }), stopR = await canned(routes(anchored(FILES, "  const st = /^VS-COPY-STOP (\\d+) (\\d+) (\\d+) (\\d+)$/m.exec(out);\n", '  const st = null;\n', 'the stop read'), 'stopcut'), ['VS-COPY-STOP 0 1 1048576 4194304'], 4, { press: true, delayS: 0.3 });
    const madeA = await canned(LIVE, [], 3, { errs: ['a name was made at /x/b.txt meanwhile: the copy was not put there'] }), existsA = await canned(LIVE, [], 3, { errs: ['exists'] });
    const leftA = await canned(LIVE, ['VS-COPY-LEFT b.txt.vs-partial-0123abcd', 'VS-COPY-DONE'], 0);
    const COPYREL = routes(anchored(FILES, "      const sc = await sameHostStagedCopy(R, { from, to, op, rnd });\n      return res.status(sc.status).json(sc.body);\n", '      return res.json(await R.fs.copy(R.host, from, to));\n', 'the release\'s copy to a new name there (one cp -rn at the name under the bound)'), 'copyrel');
    const relA = await canned(COPYREL, ['VS-COPY-STOP 0 1 1048576 4194304'], 4, { press: true, delayS: 0.3 });   // the route's own road: no far script, no stop it can read
    ok(stopA.st.status === 'cancelled' && stopA.st.code === 'cancel_in_file' && stopA.st.params.bytes === 1048576 && madeA.st.code === 'made_meanwhile' && existsA.st.error === 'exists'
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
    // (t) the route of a MOVE to a new name on THIS machine hands the Cancel's mark to the worker (the round's should, lens three: across disks the move
    // is a staged copy that reads it between pieces) — RED (the hand-over cut, in a copy): the worker is asked with no mark
    const moveMark = async (R) => { const d = scene(), from = path.join(d, 'a.txt'), to = path.join(d, 'b.txt'); fs.writeFileSync(from, 'a\n'); const op = running(to); let asked = null;
      const P3 = { call: async (o, x, opt) => { if (o === 'move') { asked = x; return { success: true }; } return pool(W_LIVE).call(o, x, opt); } };
      await call(R.__doMove, { src: from, dest: to }, { P: P3, op }); return asked; };
    const mm = await moveMark(LIVE), mmr = await moveMark(routes(anchored(FILES, "    if (!overwrite && op) Object.assign(cm, await localCancelMark(op));", '', 'the move\'s mark handed over'), 'movemarkcut'));
    ok(!!mm && typeof mm.cancel === 'string' && mm.cancel.length > 0 && !!mmr && !mmr.cancel,
      `(t) a move to a new name on this machine asks the worker with its Cancel's mark — RED (the hand-over cut, in a copy): asked with ${mmr && mmr.cancel ? 'a mark' : 'none'}`);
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
      const r = await runFar(R.__scs({ from, to, rnd, at: 1024, size: 32 * 1024, holdS: 0.02, move: true, xdev, replace, shqp: Q }), { env, onDot: (n) => { if (mark && n === 4) fs.writeFileSync(path.join(d, `.vs-stop-${rnd}`), ''); } });
      const same = (p) => body ? fs.existsSync(p) && fs.statSync(p).isFile() && Buffer.compare(fs.readFileSync(p), body) === 0 : fs.existsSync(path.join(p, 'sub', 'deep.txt')) && fs.readdirSync(p).length === 13;
      return { r, from, to, fromWhole: same(from), toWhole: same(to), fromThere: fs.existsSync(from), toThere: fs.existsSync(to), stages: stageOf(d, 'moved') };
    };
    const m1 = await farMove(LIVE, '1', { xdev: false }), m2 = await farMove(LIVE, '2'), m3 = await farMove(LIVE, '3', { mark: true }), m4 = await farMove(LIVE, '4', { folder: true });
    const m5 = await farMove(LIVE, '5', { folder: true, mark: true }), m6 = await farMove(LIVE, '6', { stuck: true }), m7 = await farMove(LIVE, '7', { replace: 'moved is a folder, not a file — nothing was replaced' });
    ok(m1.r.code === 0 && /VS-MOVE-RENAMED/.test(m1.r.out) && m1.toWhole && !m1.fromThere
      && m2.r.code === 0 && /VS-COPY-DONE[\s\S]*VS-MOVE-SOURCE-GONE/.test(m2.r.out) && m2.toWhole && !m2.fromThere && m2.stages.length === 0
      && m3.r.code === 4 && m3.fromWhole && !m3.toThere && m3.stages.length === 0
      && m4.r.code === 0 && m4.toWhole && !m4.fromThere && m4.stages.length === 0
      && m5.r.code === 4 && m5.fromWhole && !m5.toThere && m5.stages.length === 0
      && m6.r.code === 6 && /VS-MOVE-SOURCE-LEFT/.test(m6.r.out) && m6.toWhole && m6.fromWhole
      && m7.r.code === 0 && m7.toWhole && !m7.fromThere,
      `(h) a move there: on one disk one rename; across disks a file and a folder carried whole, the source removed after; stopped mid-copy (a file, a folder): the source WHOLE, no stage, no name; a Replace across disks; the removal failing: BOTH stand, said (exit ${m6.r.code})`, JSON.stringify({ m1: m1.r.code, m3: [m3.r.code, m3.r.err.slice(-120)], m5: [m5.r.code, m5.r.err.slice(-120)], m6: [m6.r.code, m6.r.out.slice(-80), m6.r.err.slice(-120)] }));
    const SRCBLIND = routes(anchored(FILES, "if [ -e \"$F\" ] || [ -L \"$F\" ]; then say VS-MOVE-SOURCE-LEFT; exit 6; fi; ", '', 'the source removal looked at'), 'srcblind');
    const m3r = await farMove(FARDEAF, '8', { mark: true }), m6r = await farMove(SRCBLIND, '9', { stuck: true });
    ok(m3r.r.code === 0 && m3r.toWhole && !m3r.fromThere && m6r.r.code === 0 && /VS-MOVE-SOURCE-GONE/.test(m6r.r.out) && m6r.fromWhole,
      `(h) RED (no mark read between pieces, in a copy): the move lands after the press and the source is gone; RED (the source's removal not looked at, in a copy): «gone» said while the source stands whole`);
    // (h2) a LINK moved across disks is moved AS THE LINK (the release's mv moved the link itself): a link to a file, to a folder, a dangling one —
    // each name a link to the same target, each source link gone, the targets untouched — RED (no link branch, in a copy): the link to a file
    // comes out a regular file, the others fail and their links stay
    const linkMove = async (R, tag) => {
      const d = scene(); fs.writeFileSync(path.join(d, 'target.txt'), 'the target\n'); fs.mkdirSync(path.join(d, 'tdir')); fs.writeFileSync(path.join(d, 'tdir', 'in.txt'), 'in\n');
      const out = {};
      for (const [k, n, to] of [['f', 'lsrc', 'target.txt'], ['d', 'lsrcd', 'tdir'], ['x', 'lsrcx', 'nowhere']]) {
        fs.symlinkSync(to, path.join(d, n));
        const r = await runFar(R.__scs({ from: path.join(d, n), to: path.join(d, `${n}-moved`), rnd: `ae${tag}${['f', 'd', 'x'].indexOf(k)}`, move: true, xdev: true, shqp: Q }));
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
      for (let k = 0; k < 150 && !m.spawned; k++) await sleep(5);   // the press once the far move is started (held from the branch's first line)
      ask(R, 'delete', id); const during = ask(R, 'get', id).body.status;
      fs.writeFileSync(gate, ''); await p;
      return { during, after: ask(R, 'get', id).body, moved: fs.existsSync(to) && !fs.existsSync(from) };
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
    ok(mvl.during === 'running' && mvl.after.status === 'done' && mvl.moved && mvlr.during === 'cancelled' && mvlr.moved
      && bs.code === 400 && bs.body.code === 'move_source_left' && /both stand/.test(bsWords) && /a\.txt/.test(bsWords) && bsr.body && bsr.body.code === 'copy_unfinished',
      `(i) the route: a move there HOLDS its Cancel (the row «${mvl.during}» while it ran) — RED (the release's mv -n, in a copy): «${mvlr.during}» at the press; both standing said «${bsWords}» — RED (its answer cut, in a copy): «${bsr.body && bsr.body.error}»`, JSON.stringify({ mv: mvl.after, bs: bs.body }));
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
      let gone = false;
      const end = (code, sig) => { if (gone) return; gone = true; try { real.stdout.destroy(); } catch { } fake.exitCode = code; fake.signalCode = sig; fake.stdout.end(); fake.stderr.end(); fake.emit('close', code, sig); };
      real.stdout.on('data', (b) => { if (!gone) fake.stdout.write(b); }); real.stderr.on('data', (b) => { if (!gone) fake.stderr.write(b); });
      const done = new Promise((res) => real.on('close', (c, sg) => { if (!gone) { gone = true; fake.exitCode = c; fake.signalCode = sg; fake.stdout.end(); fake.stderr.end(); fake.emit('close', c, sg); } res(); }));
      fake.kill = (sig) => { end(null, sig || 'SIGTERM'); return true; };
      return { fake, cut: () => end(255, null), done };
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
      let link = null; m._spawn = (id, cmd) => { link = farLink(cmd, farEnv); return link.fake; };
      const op = running(to), id = `tf-walk-${++walkSeq}`; op.farSeam = { stall: label, dir: stallDir, xdev: verb === 'move', endMs: 300, ...(kind === 'pieces' ? { at: 1024, size: 512 } : {}) };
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
        if (act === 'cancel') ask(R, 'delete', id); else if (link) link.cut();
        await sleep(act === 'cancel' ? 380 : 40);   // a Cancel's end (300 ms in this seam) has its moment
      }
      fs.writeFileSync(path.join(stallDir, `go-${label}`), '');
      await pr; if (link) await link.done; await sleep(80);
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
      await pr; await sleep(20);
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
    // built, the folder it names untouched — RED (the slash kept, in a copy): read as the folder, copied as a folder and its link's target walked by the move
    const slashMove = async (R) => { const d = scene(), tdir = path.join(d, 'tdir'); filesOf(tdir, 2); fs.symlinkSync('tdir', path.join(d, 'lnk'));
      const m = farMachine(path.join(d, 'gate')); fs.writeFileSync(path.join(d, 'gate'), ''); const op = running(path.join(d, 'moved')); op.farSeam = { xdev: true };
      const res = answer(); await R.__doMove({ body: { src: `${path.join(d, 'lnk')}/`, dest: path.join(d, 'moved'), host: 'm1' }, query: {}, headers: {}, socket: {}, app: { locals: { getRemoteFs: () => m, safeFs: pool(W_LIVE) } }, _transferOp: op }, res);
      return { res, target: fs.existsSync(tdir) ? fs.readdirSync(tdir).sort().join(',') : 'gone', movedLink: isLink(path.join(d, 'moved')) }; };
    const slm = await slashMove(LIVE), slmr = await slashMove(routes(anchored(FILES, "  from = String(from).replace(/(.)\\/+$/, '$1'); to = String(to).replace(/(.)\\/+$/, '$1');   // 主开发 r9578 (4): «link/» read as its folder would let a move empty the link's target\n", '', 'the trailing slash cut'), 'slashcut'));
    ok(slm.res.code === 200 && slm.movedLink && slm.target === 'f00.txt,f01.txt' && !slmr.movedLink,
      `(w) «lnk/» moved as the link, its folder untouched (${slm.target}) — RED (the slash kept, in a copy): moved as a folder (its target now ${slmr.target})`, JSON.stringify({ res: slm.res.body, red: slmr.res.body }));
    // (x) 主开发 r9578 (5): the cleanup's recursive chmod is never given a LINK — a link's copy whose link to the hub is lost at its first dot: its trap removes
    // the link stage and asks no chmod of it (a chmod stand-in on PATH logs its arguments) — RED (the guard cut, in a copy): chmod -R is given the link
    const chmodLog = path.join(ROOT, 'chmod.log'), chShim = path.join(ROOT, 'chmod-shim'), realChmod = ['/bin/chmod', '/usr/bin/chmod'].find((x) => fs.existsSync(x)) || 'chmod';
    fs.mkdirSync(chShim, { recursive: true }); fs.writeFileSync(path.join(chShim, 'chmod'), `#!/bin/sh\necho "$*" >> ${Q(chmodLog)}\nexec ${realChmod} "$@"\n`, { mode: 0o755 });
    const linkLost = async (R, tag) => { const d = scene(); fs.writeFileSync(path.join(d, 'target.txt'), 't\n'); fs.symlinkSync('target.txt', path.join(d, 'lsrc')); try { fs.unlinkSync(chmodLog); } catch { }
      const r = await runFar(R.__scs({ from: path.join(d, 'lsrc'), to: path.join(d, 'lcopy'), rnd: `ee${tag}`, shqp: Q }), { env: { ...process.env, PATH: `${chShim}:${process.env.PATH || '/usr/bin:/bin'}` }, onStart: (c) => c.stdout.destroy() });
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
      const rt = await runFar(R.__scs({ from: tree0, to: path.join(d, 'tree-copy'), rnd: `ef${tag}`, shqp: Q }), { env });
      const rf = await runFar(R.__scs({ from: file0, to: path.join(d, 'one-copy.txt'), rnd: `ea${tag}`, shqp: Q }), { env });
      return { rt, rf, tree: fs.existsSync(path.join(d, 'tree-copy', 'f01.txt')), file: fs.existsSync(path.join(d, 'one-copy.txt')) }; };
    const nm = await noModes(LIVE, '1'), nmr = await noModes(routes(anchored(FILES, "2>/dev/null || : > \"$S.m\"; done`;", "|| exit 1; done`;", 'the modes said, not failed'), 'nomodecut'), '2');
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
      if (verb === 'replace') fs.writeFileSync(to, 'old\n');
      if (prep) prep({ d, from, to });
      const m = farMachine(path.join(d, 'gate')); fs.writeFileSync(path.join(d, 'gate'), '');
      let link = null; m._spawn = (id, cmd) => { link = farLink(cmd, env); return link.fake; };
      const op = running(to), id = `tf-z-${++zSeq}`; if (seam) op.farSeam = { dir: stallDir, endMs: 300, ...seam }; R.__transferOps.set(id, op);
      const pr = (verb === 'move' ? R.__doMove : R.__doCopy)({ body: { src: from, dest: to, host: 'm1', ...(verb === 'replace' ? { overwrite: true } : {}) }, query: {}, headers: {}, socket: {}, app: { locals: { getRemoteFs: () => m, safeFs: pool(W_LIVE) } }, _transferOp: op }, R.__opSink(op, id));
      // 主开发 r10824: a scene's wait at an edge ends on a FACT (its marker, or the copy's own end) under STALL_WAIT_MS and says what it saw: a
      // copy that ENDED before its edge is a breach by name, the bound passed NOT FORMED by name (an EdgeMiss, said by the leg that reads the
      // scene); a scene that waits for the end itself asks for it ({ endIsAnswer }). Every stall of the seam is let go once the scene is done
      let miss = null;
      const at = async (l, { endIsAnswer = false } = {}) => { const t0 = Date.now(), seen = await stallOrEnd(path.join(stallDir, `at-${l}`), pr);
        if (seen === 'reached' || (seen === 'ended' && endIsAnswer)) return seen;
        if (seen === 'bound' && link) link.cut();
        throw (miss = new EdgeMiss(l, seen, Date.now() - t0)); };
      const goAll = () => { for (const l of String((seam && seam.stall) || '').split(',')) if (l) fs.writeFileSync(path.join(stallDir, `go-${l}`), ''); };
      if (during) { try { await during({ d, from, to, press: () => ask(R, 'delete', id), cut: () => link && link.cut(), at, go: (l) => fs.writeFileSync(path.join(stallDir, `go-${l}`), '') }); } catch (e) { if (e !== miss) { goAll(); throw e; } } }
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
      const early = await routeRun(R, { kind: 'folder', seam: { stall: 'modes', endMs: 60000 }, during: async (h) => { await h.at('modes'); h.press(); await sleep(30); h.go('modes'); } });
      out.earlyWords = speak('en', () => P.en.cancelEndWords(P.en.cancelEndOf({ ok: true, pressed: true, uncarried: !!early.st.cancelUncarried, road: early.st.cancelRoad }), 'srcdir'));
      out.earlyStatus = early.st.status;
      // (d) a source gone between its copy and the read of its mode: a single file removed at its bytes' edge; a folder's file whose stat fails in
      // the modes pass (a stat stand-in on PATH answers «No such file» for one name, as for a file removed after find listed it)
      const goneFile = await routeRun(R, { kind: 'file', seam: { stall: 'bytes' }, during: async (h) => { await h.at('bytes'); fs.rmSync(h.from); h.go('bytes'); } });
      const goneDir = await routeRun(R, { kind: 'folder', env: goEnv, prep: ({ from }) => fs.writeFileSync(path.join(from, 'gone-c.txt'), 'c\n') });
      out.goneNotes = [...notesOf(goneFile.st), ...notesOf(goneDir.st)]; out.goneStatus = [goneFile.st.status, goneDir.st.status];
      const inj = await routeRun(R, { kind: 'file', prep: ({ d }) => fs.writeFileSync(path.join(d, 'dest.vs-partial-x\nVS-NAME-TAKEN'), ''), seam: { stall: 'staged' }, during: async (h) => { await h.at('staged'); h.press(); await sleep(380); h.go('staged'); } });
      out.inj = { status: inj.st.status, named: fs.existsSync(inj.to), road: inj.st.cancelRoad || null };
      const tk = await routeRun(R, { kind: 'file', seam: { stall: 'taken' }, during: async (h) => { await h.at('taken'); h.press(); await sleep(380); h.go('taken'); } });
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
    // (z2) THE ROADS TABLE, the release its oracle: every road (this machine; one ssh machine, and across its disks for a move; a paired machine with POSIX
    // paths; a paired machine with drive-letter paths) by every verb (copy, move, Replace; a file, a folder), ONE plain run with no Cancel, on this tip
    // and on a copy holding the release's far roads (its copy cp -rn, its move mv -n / mv -f, its Replace of a file cp -p and mv -f): the answer's
    // kind and what stands (names, kinds, modes, owners, bytes) equal for every road this unit did not mean to change; each meant change one named row.
    // TWO MACHINES is not formed here: its relay spawns ssh to two far machines through the hub's own host table; this unit changes no line of
    // crossHostTransfer (its diff names none), so that row stands by the code
    const RELEASE_ROADS = routes(anchored(anchored(anchored(anchored(FILES, "      const sc = await sameHostStagedCopy(R, { from, to, op, rnd });\n      return res.status(sc.status).json(sc.body);\n", '      return res.json(await R.fs.copy(R.host, from, to));\n', 'the release\'s ssh copy to a new name'), "    return sameHostStagedCopy(R, { from, to, op, rnd: stageRnd, replace: move ? `${path.posix.basename(to)} is a folder, not a file — nothing was replaced` : `a folder stands at ${to}: a file is not copied over it`, move });\n", "    const part = `${to}${PARTIAL_SUFFIX}-${require('crypto').randomBytes(6).toString('hex')}`, folderThere = `if [ -d ${sqpm(to)} ] && [ ! -L ${sqpm(to)} ]; then echo ${sqm(move ? `${path.posix.basename(to)} is a folder, not a file — nothing was replaced` : `a folder stands at ${to}: a file is not copied over it`)} >&2; exit 3; fi`;   // fresh read 3 (S3): a move's refusal in this machine's words\n    const linkDir = `{ [ ! -L ${sqpm(to)} ] || [ ! -d ${sqpm(to)} ] || rm -f -- ${sqpm(to)}; }`;   // fresh read 3 (S3): only a link naming a FOLDER removed first (mv would move INTO it); a link to a file is replaced by the rename itself\n    const cmd = move ? `${folderThere}\\n${linkDir} && mv -f -- ${sqpm(from)} ${sqpm(to)}`\n      : `${SYNC_FILE}\\n${folderThere}\\n{ cp -p -- ${sqpm(from)} ${sqpm(part)} && sync_file ${sqpm(part)} && ${linkDir} && mv -f -- ${sqpm(part)} ${sqpm(to)}; } || { rm -f -- ${sqpm(part)}; exit 1; }`;\n    try { await R.fs._run(R.host, `sh -c ${sqm(cmd)}`, { timeoutMs: 120000 }); return { status: 200, body: { success: true, dest: to } }; }\n    catch (e) { return { status: 400, body: { ...fsErrorBody(e), error: lastWords(e && e.message) || String(e) } }; }   // verify-r2: the code rides along\n", 'the release\'s Replace of one file there'), "      if (!(await deviceRoad(R))) { const no = sameHostDoor(remotePath(req.body.src), to, true); if (no) return res.status(no.status).json(no.body); }   // 主开发 r9578 (3): a move into itself refused by name before anything is built — r9689 MUST 2: on the ssh road only (a device's own paths, C:/…, never meet it)\n", '', 'the door this unit added'), "      if (!(await deviceRoad(R))) { const stageRnd = require('crypto').randomBytes(6).toString('hex'); const sm = await sameHostStagedCopy(R, { from: remotePath(req.body.src), to, op, rnd: stageRnd, move: true }); return res.status(sm.status).json(sm.body); }\n", '', 'the release\'s ssh move (mv -n)'), 'release-roads');   // stale-pins: kept — the release's far roads, the table's oracle
    const MEANT = { 'ssh/copy-file': 'r9453 (a): a copy keeps its source\'s EXACT mode (the release\'s cp -rn gave it less that machine\'s mask)', 'ssh/copy-folder': 'r9453 (a) and MUST 2: every folder and file its source\'s exact mode (the release\'s cp -rn: less the mask)' };
    const snap = (root) => { const out = []; const walk = (x, rel) => { for (const n of fs.readdirSync(x).sort()) { if (/^\.vs-|\.vs-partial|^(gate|stall)$/.test(n)) continue; const q = path.join(x, n), st = fs.lstatSync(q), r = rel ? `${rel}/${n}` : n; if (st.isSymbolicLink()) out.push(`${r} l ${fs.readlinkSync(q)}`); else if (st.isDirectory()) { out.push(`${r} d ${(st.mode & 0o7777).toString(8)} ${st.uid}`); walk(q, r); } else out.push(`${r} f ${(st.mode & 0o7777).toString(8)} ${st.uid} ${crypto.createHash('sha1').update(fs.readFileSync(q)).digest('hex').slice(0, 10)}`); } }; walk(root, ''); return out.join('\n'); };
    const roadRun = async (R, road, verb) => {
      const d = scene(), kind = verb.endsWith('folder') ? 'folder' : 'file', v = verb.split('-')[0], drive = road === 'dev-drive', X = (q) => (drive ? q.replace(d, 'C:/w') : q), L = (q) => String(q).replace(/^C:\/w/, d);
      const from = path.join(d, kind === 'folder' ? 'srcdir' : 'src.bin'), to = path.join(d, 'dest');
      if (kind === 'folder') { fs.mkdirSync(path.join(from, 'sub'), { recursive: true }); fs.writeFileSync(path.join(from, 'a.txt'), 'a\n'); fs.writeFileSync(path.join(from, 'sub', 'b.txt'), 'b\n'); for (const q of [path.join(from, 'a.txt'), path.join(from, 'sub', 'b.txt')]) fs.chmodSync(q, 0o664); fs.chmodSync(path.join(from, 'sub'), 0o775); fs.chmodSync(from, 0o775); }
      else { fs.writeFileSync(from, 'the source\n'); fs.chmodSync(from, 0o664); }
      if (v === 'replace') { if (kind === 'folder') { fs.mkdirSync(to); fs.writeFileSync(path.join(to, 'a.txt'), 'old a\n'); fs.writeFileSync(path.join(to, 'keep.txt'), 'kept\n'); } else { fs.writeFileSync(to, 'old\n'); fs.chmodSync(to, 0o600); } }
      let rfs = null;
      if (road === 'ssh' || road === 'ssh-xdev') { rfs = farMachine(path.join(d, 'gate')); fs.writeFileSync(path.join(d, 'gate'), ''); }
      else if (road.startsWith('dev')) rfs = { as() { return this; }, _win: async () => ({}), _run: async () => '0', standsAt: async (h, q) => fs.existsSync(L(q)),
        copy: async (h, a, b) => { fs.cpSync(L(a), L(b), { recursive: true, errorOnExist: false, force: false }); return { success: true }; }, move: async (h, a, b) => { fs.renameSync(L(a), L(b)); return { success: true }; } };
      const op = running(to); if (road === 'ssh-xdev') op.farSeam = { xdev: true };
      const res = answer(), body = { src: X(from), dest: X(to), ...(rfs ? { host: 'm1' } : {}), ...(v === 'replace' ? { overwrite: true } : {}) };
      await (v === 'move' ? R.__doMove : R.__doCopy)({ body, query: {}, headers: {}, socket: {}, app: { locals: { getRemoteFs: () => rfs, safeFs: pool(W_LIVE) } }, _transferOp: op }, res);
      await sleep(40);
      return { answer: `${res.code} ${res.body && res.body.success ? 'ok' : (res.body && (res.body.code || 'error')) || '-'}`, disk: snap(d) };
    };
    const ROADS = ['here', 'ssh', 'ssh-xdev', 'dev-posix', 'dev-drive'], VERBS = ['copy-file', 'copy-folder', 'move-file', 'move-folder', 'replace-file', 'replace-folder'];
    const table = (await Promise.all(ROADS.map(async (road) => { const rows = []; for (const verb of VERBS) { if (road === 'ssh-xdev' && !verb.startsWith('move')) continue; const tip = await roadRun(LIVE, road, verb), rel = await roadRun(RELEASE_ROADS, road, verb); rows.push({ row: `${road}/${verb}`, same: tip.answer === rel.answer && tip.disk === rel.disk, tip, rel }); } return rows; }))).flat();
    for (const r of table) console.log(`    ${r.same ? 'same as the release' : MEANT[r.row.replace('ssh-xdev', 'ssh')] ? `MEANT — ${MEANT[r.row]}` : 'DIFFERS'}: ${r.row} (${r.tip.answer}${r.same ? '' : ` / the release ${r.rel.answer}`})`);
    const unmeant = table.filter((r) => !r.same && !MEANT[r.row]);
    ok(table.length === 26 && unmeant.length === 0,
      `(z2) the roads table: ${table.length} rows (5 roads × their verbs; two machines named, not formed) — ${unmeant.length ? `${unmeant.length} DIFFER from the release unmeant: ${unmeant.map((r) => `${r.row} (${r.tip.answer} / the release ${r.rel.answer})`).join(' · ')}` : 'every unmeant road equals the release'}`, JSON.stringify(unmeant.map((r) => ({ row: r.row, tip: r.tip.disk.slice(0, 300), rel: r.rel.disk.slice(0, 300) }))).slice(0, 900));
    // (z3) MUST THREE (r9689): a Replace or a move across disks KEEPS THE OWNER as the release's cp -p / mv did (only an administrator's login can give
    // another owner: a chown stand-in on PATH logs what is asked) — a copy to a new name asks none (the release's cp -rn gave the login's own)
    const chownLog = path.join(ROOT, 'chown.log'), coShim = path.join(ROOT, 'chown-shim'), realChown = ['/bin/chown', '/usr/bin/chown'].find((x) => fs.existsSync(x)) || 'chown';
    fs.mkdirSync(coShim, { recursive: true }); fs.writeFileSync(path.join(coShim, 'chown'), `#!/bin/sh\necho "$*" >> ${Q(chownLog)}\nexec ${realChown} "$@"\n`, { mode: 0o755 });
    const ownerAsked = async (R, how) => { const d = scene(), from = path.join(d, how.folder ? 'srcdir' : 'src.bin'), to = path.join(d, 'dest'); try { fs.unlinkSync(chownLog); } catch { }
      if (how.folder) filesOf(from, 2); else fs.writeFileSync(from, 'x\n'); if (how.replace) fs.writeFileSync(to, 'old\n');
      const st = fs.statSync(from), r = await runFar(R.__scs({ from, to, rnd: 'ab12', shqp: Q, ...(how.replace ? { replace: 'a folder stands there' } : {}), ...(how.move ? { move: true, xdev: true } : {}) }), { env: { ...process.env, PATH: `${coShim}:${process.env.PATH || '/usr/bin:/bin'}` } });
      const log = fs.existsSync(chownLog) ? fs.readFileSync(chownLog, 'utf8') : '';
      return { code: r.code, asked: log.includes(`${st.uid}:${st.gid}`) }; };
    const oR = await ownerAsked(LIVE, { replace: true }), oM = await ownerAsked(LIVE, { move: true }), oMF = await ownerAsked(LIVE, { move: true, folder: true }), oC = await ownerAsked(LIVE, {});
    ok(oR.code === 0 && oR.asked && oM.code === 0 && oM.asked && oMF.code === 0 && oMF.asked && oC.code === 0 && !oC.asked,
      `(z3) the owner kept: a Replace ${oR.asked ? 'asks' : 'DOES NOT ask'} it, a move across disks ${oM.asked ? 'asks' : 'DOES NOT ask'} it (a folder ${oMF.asked ? 'too' : 'NOT'}); a copy to a new name ${oC.asked ? 'ASKS it' : 'asks none'}`);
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
    const localLate = async (R, verb) => { const d = scene(), from = path.join(d, 'srcdir'), to = path.join(d, 'dest'); filesOf(from, 2); const op = running(to), id = `tf-zloc-${++zSeq}`; R.__transferOps.set(id, op);
      const late = { call: async (o, x) => { const r = W_LIVE.runOp(o, x).result; if (o === verb) ask(R, 'delete', id); return r; } };   // the press reaches the hub once the worker's op has run: it could not stop it
      await (verb === 'move' ? R.__doMove : R.__doCopy)({ body: { src: from, dest: to }, query: {}, headers: {}, socket: {}, app: { locals: { getRemoteFs: () => null, safeFs: late } }, _transferOp: op }, R.__opSink(op, id));
      await sleep(30); const st = ask(R, 'get', id).body;
      return { status: st.status, words: speak('en', () => P.en.cancelEndWords(P.en.cancelEndOf({ ok: true, pressed: true, uncarried: !!st.cancelUncarried, road: st.cancelRoad || null }), 'srcdir')), whole: fs.existsSync(path.join(to, 'f01.txt')) }; };
    const LOCCUT = routes(anchored(FILES, "    if (op && op.cancelAsked && !op.cancelRoad && await landedFolder(req, d)) op.cancelRoad = 'folder';   // 主开发 r9689 (c): a folder's late Cancel said as a folder\n    res.json({ success: true, dest: d });\n", '    res.json({ success: true, dest: d });\n', 'this machine\'s folder said'), 'loccut');   // stale-pins: kept — the RED cuts the tip's line
    const lc = await localLate(LIVE, 'copy'), lm = await localLate(LIVE, 'move'), lcr = await localLate(LOCCUT, 'copy'), lateFolderZh = speak('zh', () => P.zh.cancelEndWords('uncarried-folder', 'srcdir'));
    ok(lc.status === 'done' && lc.whole && /every file of srcdir had been carried/.test(lc.words) && lm.status === 'done' && lm.whole && /every file of srcdir/.test(lm.words) && /one piece/.test(lcr.words) && lateFolderZh && !/every file/.test(lateFolderZh),
      `(z4 c) THIS MACHINE's folder landing after a press is said as a folder: «${lc.words}» (a move too) — RED (its line cut): «${lcr.words}»`, JSON.stringify({ lc, lm, lcr }));
  }
} catch (e) { ok(false, `the suite itself failed: ${e && e.stack ? e.stack.split('\n').slice(0, 4).join(' · ') : e}`); }
finally {
  delete process.env.VIBESPACE_TEST_MERGE_PACE_MS; delete globalThis.localStorage;
  for (const p of pools) { try { p.close(); } catch { } }
  fs.rmSync(ROOT, { recursive: true, force: true });
}
report();
