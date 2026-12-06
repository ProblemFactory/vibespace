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
const { ok, report } = checker();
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
  const stdin = text == null ? { contents: "export { cancelEndOf, cancelEndWords, rowPress, clipAfterPaste, rowEndLook, replyWithin, fsErrorText } from './src/lib/file-explorer-ops.js';", resolveDir: REPO, loader: 'js' }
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
      M.cancelEndWords(M.cancelEndOf({ ok: true, pressed: true, uncarried: true, road: 'device-move' }), 'big.bin')];   // a Replace there (r9366 (1)): the file standing at its name said untouched
    const PW = await inLang(await bundle(anchored(anchored(PAGE, "  if (d && d.code === 'cancel_in_file') return ", '  if (false) return ', 'the in-file words'), "  if (uncarried && road === 'device') return 'uncarried-device';", "  if (false) return 'uncarried-device';", 'the device road\'s words')), 'en');
    const en = speak('en', () => said(P.en)), zh = speak('zh', () => said(P.zh)), ja = speak('ja', () => said(P.ja)), rel = speak('en', () => said(PW));
    ok(en.every((x) => x && /big\.bin|tree/.test(x)) && /1\.0 MB of 4\.0 MB/.test(en[0]) && /source stands/.test(en[0]) && /cannot stop it from here|cannot stop from here/.test(en[5]) && /1\.0 MB of 4\.0 MB.*standing at its name stays as it was/.test(en[6]) && /did not finish: the file standing at its name stays as it was/.test(en[7]) && /was moved by that machine's own agent/.test(en[8]) && zh.every((x, i) => x && x !== en[i]) && ja.every((x, i) => x && x !== en[i]) && rel[0] !== en[0] && rel[5] !== en[5],
      `(c) the page says each in three languages — «${en[0]}» · «${en[5]}» — RED (a copy without these words): «${rel[0]}» · «${rel[5]}»`, JSON.stringify({ en, zh: zh.map((x) => x.slice(0, 30)) }));
    // (d) THE DEVICE ROAD (a stand-in agent's copy): the Cancel HELD while it runs, ended uncarried with the road's name — RED: the release's
    const devRoad = async (R, tag) => {
      const d = scene(), op = running('/far/dst'), id = `tf-dev-${tag}`; R.__transferOps.set(id, op);
      let release = null; const held = new Promise((r) => { release = r; });
      const rfs = { as() { return this; }, _win: async () => ({}), _run: async () => '0', copy: async () => { await held; return { success: true }; }, standsAt: async () => false };
      const req = { body: { src: '/far/src', dest: '/far/dst', host: 'h1' }, query: {}, headers: {}, socket: {}, app: { locals: { getRemoteFs: () => rfs, safeFs: pool(W_LIVE) } }, _transferOp: op };
      const p = R.__doCopy(req, R.__opSink(op, id));
      for (let k = 0; k < 100 && !op.holdsCancel && op.status === 'running'; k++) await sleep(2);
      const pressed = ask(R, 'delete', id).body, during = ask(R, 'get', id).body.status;
      release(); await p;
      return { pressed, during, after: ask(R, 'get', id).body, d };
    };
    const NODEV = routes(anchored(FILES, "        if (op) { op.holdsCancel = true; op.cancelRoad = 'device'; op.cancel = () => { }; }\n", '', 'the device road held'), 'nodev');
    const dv = await devRoad(LIVE, 'a'), dvr = await devRoad(NODEV, 'r');
    ok(dv.during === 'running' && dv.after.status === 'done' && dv.after.cancelUncarried === true && dv.after.cancelRoad === 'device' && P.en.cancelEndOf({ ok: true, pressed: true, uncarried: dv.after.cancelUncarried, road: dv.after.cancelRoad }) === 'uncarried-device'
      && dvr.during === 'cancelled',
      `(d) a device's own copy: the press HELD (the row «${dv.during}» while it ran), ended uncarried with its road's words — RED (the release, in a copy): «${dvr.during}» at the press while the copy ran on`);
    // (d) and a device's own MOVE (its agent's fsMove): held the same way, said as a move — RED (the release, in a copy): «Cancelled» at the press
    const devMove = async (R, tag) => {
      const op = running('/far/dst'), id = `tf-devm-${tag}`; R.__transferOps.set(id, op);
      let release = null; const held = new Promise((r) => { release = r; });
      const rfs = { as() { return this; }, _win: async () => ({}), _run: async () => '0', move: async () => { await held; return { success: true }; }, standsAt: async () => false };
      const req = { body: { src: '/far/src', dest: '/far/dst', host: 'h1' }, query: {}, headers: {}, socket: {}, app: { locals: { getRemoteFs: () => rfs, safeFs: pool(W_LIVE) } }, _transferOp: op };
      const p = R.__doMove(req, R.__opSink(op, id));
      for (let k = 0; k < 100 && !op.holdsCancel && op.status === 'running'; k++) await sleep(2);
      ask(R, 'delete', id); const during = ask(R, 'get', id).body.status;
      release(); await p;
      return { during, after: ask(R, 'get', id).body };
    };
    const NODEVM = routes(anchored(FILES, "      if (op && await deviceRoad(R)) { op.holdsCancel = true; op.cancelRoad = 'device-move'; op.cancel = () => { }; }\n", '', 'the device move held'), 'nodevm');
    const dm = await devMove(LIVE, 'a'), dmr = await devMove(NODEVM, 'r');
    const dmWords = speak('en', () => P.en.cancelEndWords(P.en.cancelEndOf({ ok: true, pressed: true, uncarried: dm.after.cancelUncarried, road: dm.after.cancelRoad }), 'big.bin'));
    ok(dm.during === 'running' && dm.after.status === 'done' && dm.after.cancelUncarried === true && dm.after.cancelRoad === 'device-move' && /was moved by that machine's own agent/.test(dmWords) && dmr.during === 'cancelled',
      `(d) a device's own MOVE: the press HELD (the row «${dm.during}» while it ran), said «${dmWords}» — RED (the release, in a copy): «${dmr.during}» at the press while the move ran on`, JSON.stringify({ dm: dm.after, dmr: dmr.after }));
    // (e) ONE ssh MACHINE's far script, run under the local sh (its own SYNC_FILE / SYNC_TREE): a file in pieces stopped by the mark; a folder
    // whole, stopped, a name made meanwhile; the hub or its link gone (its reader ended); a stage of an earlier copy said
    const runFar = (script, { onDot = null, onStart = null, cwd = null } = {}) => new Promise((resolve) => {
      const c = spawn('sh', ['-c', `${LIVE.__SF}\n${LIVE.__ST}\n${script}`], { stdio: ['ignore', 'pipe', 'pipe'], ...(cwd ? { cwd } : {}) });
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
      await sleep(50);
      return { r, d, to, from, stages: stageOf(d, 'tree-copy') };
    };
    const t0 = await farTree(LIVE, 'w'), t1 = await farTree(LIVE, 'b', { stopAt: 4 }), t2 = await farTree(LIVE, 'm', { makeAt: 5 }), t3 = await farTree(LIVE, 'e', { endAfterMs: 80 });
    const sameTree = (a, b) => fs.readdirSync(a).every((x) => { const p = path.join(a, x), q = path.join(b, x); return fs.statSync(p).isDirectory() ? sameTree(p, q) : fs.readFileSync(p, 'utf8') === fs.readFileSync(q, 'utf8'); });
    const DOTLESS = routes(anchored(anchored(FILES, "    'printf .',   // the hub's link asked once more before the name is taken: a link gone raises PIPE here, the trap removes the stage\n", '', 'the last dot'), "i=$((i + 1)); printf .; [ ${H} = 0 ] || sleep ${H}; done`,", 'i=$((i + 1)); [ ${H} = 0 ] || sleep ${H}; done`,', 'the piece dot').replace("printf . >> \"$S.n\"; printf .;", "printf . >> \"$S.n\";").replace("sync_tree \"$S\" || exit 1; printf .'", "sync_tree \"$S\" || exit 1'"), 'dotless');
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
      const held = (cmd) => (/VS-COPY-DONE|cp -p --/.test(cmd) ? `while [ ! -e ${Q(gate)} ]; do sleep 0.02; done; ${cmd}` : cmd);
      m._run = (id, cmd) => new Promise((resolve, reject) => { execFile('sh', ['-c', held(cmd)], { encoding: 'buffer', timeout: 20000 }, (err, out, e) => (err ? reject(new Error(String(e || '').trim() || err.message)) : resolve(out))); });
      m._spawn = (id, cmd) => spawn('sh', ['-c', held(cmd)], { stdio: ['ignore', 'pipe', 'pipe'] });
      m.info = async (id, q) => ({ isDirectory: fs.statSync(q).isDirectory() });
      m._win = async () => null;
      return m;
    };
    const replaceRoad = async (R, tag) => {
      const d = scene(), gate = path.join(d, 'go'), from = path.join(d, 'new.txt'), to = path.join(d, 'old.txt'); fs.writeFileSync(from, 'the new file\n'); fs.writeFileSync(to, 'the old file\n');
      const op = running(to), id = `tf-rep-${tag}`, m = farMachine(gate); R.__transferOps.set(id, op);
      const req = { body: { src: from, dest: to, host: 'm1', overwrite: true }, query: {}, headers: {}, socket: {}, app: { locals: { getRemoteFs: () => m, safeFs: pool(W_LIVE) } }, _transferOp: op };
      const p = R.__doCopy(req, R.__opSink(op, id));
      for (let k = 0; k < 150 && !op.holdsCancel; k++) await sleep(5);
      const pressed = ask(R, 'delete', id).body, during = ask(R, 'get', id).body.status;
      fs.writeFileSync(gate, ''); await p;
      return { pressed, during, after: ask(R, 'get', id).body, landed: fs.readFileSync(to, 'utf8'), stages: stageOf(d, 'old.txt') };
    };
    const RELREP = routes(anchored(FILES, "    if (!move) return sameHostStagedCopy(R, { from, to, op, rnd: stageRnd, replace: `a folder stands at ${to}: a file is not copied over it` });\n    const cmd = `${folderThere}\\n${linkDir} && mv -f -- ${sqpm(from)} ${sqpm(to)}`;\n",
      "    const part = `${to}.vs-partial-0123abcd`, cmd = move ? `${folderThere}\\n${linkDir} && mv -f -- ${sqpm(from)} ${sqpm(to)}`\n      : `${SYNC_FILE}\\n${folderThere}\\n{ cp -p -- ${sqpm(from)} ${sqpm(part)} && sync_file ${sqpm(part)} && ${linkDir} && mv -f -- ${sqpm(part)} ${sqpm(to)}; } || { rm -f -- ${sqpm(part)}; exit 1; }`;\n", 'the release\'s Replace of one file there'), 'relrep');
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
    const NOLINK = routes(anchored(FILES, "    'if [ -L \"$F\" ]; then',\n", "    'if false; then',\n", 'the link branch'), 'nolink');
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
    const relReplace = (from, to, part) => `if [ -d ${Q(to)} ] && [ ! -L ${Q(to)} ]; then echo 'a folder stands at ${to}: a file is not copied over it' >&2; exit 3; fi\n{ cp -p -- ${Q(from)} ${Q(part)} && sync_file ${Q(part)} && { [ ! -L ${Q(to)} ] || [ ! -d ${Q(to)} ] || rm -f -- ${Q(to)}; } && mv -f -- ${Q(part)} ${Q(to)}; } || { rm -f -- ${Q(part)}; exit 1; }`;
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
    const NOLINKRULE = routes(anchored(FILES, "    '{ [ ! -L \"$T\" ] || [ ! -d \"$T\" ] || rm -f -- \"$T\"; }; b=${S##*/}; mv -f", "    'b=${S##*/}; mv -f", 'the Replace\'s link rule'), 'nolinkrule');
    const mineR = await nameIsLink(RW(LIVE)), relR = await nameIsLink((from, to) => runFar(relReplace(from, to, `${to}.vs-partial-0123abcd`))), redR = await nameIsLink(RW(NOLINKRULE));
    ok(mineR === relR && JSON.parse(mineR)[0][2] === 'the new bytes\n' && JSON.parse(mineR)[1][2] === 'the new bytes\n' && JSON.parse(mineR)[2][1] === 'the target\n' && JSON.parse(mineR)[2][2] === 'in.txt' && redR !== relR,
      `(f2) a Replace whose name is a link: the far script's Replace form and the release's own command meet it the same (${mineR}) — RED (the link rule cut, in a copy): ${redR}`);
  }
} catch (e) { ok(false, `the suite itself failed: ${e && e.stack ? e.stack.split('\n').slice(0, 4).join(' · ') : e}`); }
finally {
  delete process.env.VIBESPACE_TEST_MERGE_PACE_MS; delete globalThis.localStorage;
  for (const p of pools) { try { p.close(); } catch { } }
  fs.rmSync(ROOT, { recursive: true, force: true });
}
report();
