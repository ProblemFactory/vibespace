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
//      purpose's sweep; ⑭ the cancelled row's class and words; ⑮ the page's bounded wait
//   ⑯ 主开发 r12885 (the hotfix on 2.369.444): a pasted folder's links copied by the walk itself — to a new name and with Replace, through
//      the real route with its transfer row; its red (the release's walk and merge) bound to the Node version, NOT FORMED by name where it lands
//   ⑰ 主开发 r12904 / r13014 (the hotfix): no product road hands a tree to Node's synchronous recursive copy. Its (b) runs the cured roads in
//      THIS process: a revert of any of them to the recursive call ENDS this suite on a hazard tree with no assert line — no «ALL PASS» and no
//      «FAILED» line is that red (r13014 C5). r13079: its parity legs PROBE the runtime's class in a child — Node 22's own recursive copy makes
//      every folder with the default mode, Node 24's carries the source's, the walk carries it on every runtime — and judge by it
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
const routes = (text, tag) => require(MC.write(FILES_REL, text + '\nmodule.exports.__doCopy = doCopy; module.exports.__opSink = opSink; module.exports.__transferOps = transferOps; module.exports.__mergeStopped = mergeStopped;   // the suite\'s own handles (this copy only)\n', tag));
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
    const DEAF = MC.write(SFW_REL, anchored(SFW, '        if (cancelAsked(o)) throw CANCELLED();\n        if (!plain) testPace(s);\n', '        if (!plain) testPace(s);\n', 'the stage\'s mark read'), 'w-deaf');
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
  console.log('⑯ 主开发 r12885 (the hotfix on 2.369.444): a link in a pasted folder is copied by the walk itself — Node 24\'s one-item copy refused a link to a folder and a dangling link');
  {
    // THE REAL DOOR (the copy route, its transfer row): a folder holding a relative link to a folder, an absolute one, a link to a file, a
    // dangling link and a link that names itself, pasted to a NEW name and with REPLACE onto a folder that stands — each lands as a link with
    // the target Node's recursive copy writes (a relative one resolved against the source link's folder), the folder's file as before, what
    // only the standing folder held stays — RED (the release's walk and merge, a copy: Node's one-item copy of a link): refused on a Node whose
    // one-item copy refuses a link to a folder or a dangling link; on a Node where it lands, that red cannot show and is said NOT FORMED by
    // name, never a silent pass (the version printed in every line)
    const NODE = process.version, notFormedHere = (tag, why) => console.log(`  - SKIP — NOT FORMED: ${tag}: ${why}`);
    const W_REL16 = worker(anchored(anchored(SFW, "        if (l.isSymbolicLink()) copyLink(s, d);   // 主开发 r12885 (the hotfix): a link copied by the walk itself, never by Node's one-item copy\n        else if (plain && s !== src && !l.isFile()) leftOut++;   // r12904: a pipe, a socket or a device inside a folder — left out, as the release's plain road left it\n        else { fs.cpSync(s, d); if (plain) { const st = fs.lstatSync(d); if (st.isFile() && (st.mode & 0o6000)) fs.chmodSync(d, st.mode & 0o7777 & ~0o6000); } }   // r12904: the plain road gives neither bit; 主开发 r13014 A1: DECIDED BY WHAT STANDS IN THE STAGE — one lstat of the staged item itself: a regular file carrying either bit gets its own mode without the two (a source that gained a bit after the walk's read too); a link there (a source swapped for one before the copy) is never touched\n", "        fs.cpSync(s, d);\n", 'the release\'s walk'), "      if (lst.isSymbolicLink()) linkAtName(s, d, tag);   // 主开发 r12885 (the hotfix): a link copied by the walk itself, put at its name by one rename (never written through)\n      else if (!lst.isFile()) fs.cpSync(s, d, { force: true });\n", "      if (!lst.isFile()) fs.cpSync(s, d, { force: true });\n", 'the release\'s merge'), 'w-rel16');   // stale-pins: kept — the release's walk and merge, the red
    const LINKS = ['rl-d', 'al-d', 'rl-f', 'dangling', 'self'];
    const linkTree = (top, self = true) => { fs.mkdirSync(path.join(top, 'd'), { recursive: true }); fs.writeFileSync(path.join(top, 'd', 'x'), 'x'); fs.writeFileSync(path.join(top, 'f'), 'f');
      fs.symlinkSync('d', path.join(top, 'rl-d')); fs.symlinkSync(path.join(top, 'd'), path.join(top, 'al-d')); fs.symlinkSync('f', path.join(top, 'rl-f')); fs.symlinkSync('nowhere', path.join(top, 'dangling')); if (self) fs.symlinkSync('self', path.join(top, 'self')); };
    const want = (top, n) => { const t = fs.readlinkSync(path.join(top, n)); return path.isAbsolute(t) ? t : path.resolve(top, t); };   // the target Node's recursive copy writes
    const landedOf = (src, dest) => LINKS.filter((n) => { try { fs.lstatSync(path.join(src, n)); return true; } catch { return false; } }).map((n) => { let st = null; try { st = fs.lstatSync(path.join(dest, n)); } catch { } return `${n} ${!st ? 'missing' : !st.isSymbolicLink() ? 'not a link' : fs.readlinkSync(path.join(dest, n)) === want(src, n) ? 'right' : 'another target'}`; });
    const paste = async (W, replace) => {
      const d = scene(), src = path.join(d, 'tree'), dest = path.join(d, replace ? 'stands' : 'tree-copy'); linkTree(src, W !== W_REL16);   // the release's own copy never meets the link that names itself here: Node 24 ABORTS the process on it (measured below, in a child)
      if (replace) { fs.mkdirSync(dest); fs.writeFileSync(path.join(dest, 'kept'), 'k'); }
      const rc = await call(LIVE.__doCopy, { src, dest, overwrite: replace }, { W, op: running(dest) });
      let file = false; try { file = fs.readFileSync(path.join(dest, 'd', 'x'), 'utf8') === 'x'; } catch { }
      return { code: rc.code, error: (rc.body && rc.body.error) || rc.threw || null, landed: rc.code === 200 ? landedOf(src, dest) : null, file, kept: replace ? fs.existsSync(path.join(dest, 'kept')) : null };
    };
    const [nw, rp, nwr, rpr] = await Promise.all([paste(W_LIVE, false), paste(W_LIVE, true), paste(W_REL16, false), paste(W_REL16, true)]);
    const lands = (x) => x.code === 200 && !!x.landed && x.landed.every((l) => l.endsWith(' right')) && x.file;
    const said = (x) => (x.landed ? x.landed.join(', ') : `${x.code} «${x.error}»`);
    ok(lands(nw) && lands(rp) && rp.kept === true, `⑯ on Node ${NODE}: a pasted folder's links land as links, each with the target Node's recursive copy writes — to a new name: ${said(nw)}; with Replace onto a folder that stands: ${said(rp)} (what only it held stays: ${rp.kept})`, JSON.stringify({ nw, rp }));
    for (const [x, road] of [[nwr, 'to a new name'], [rpr, 'with Replace']]) {
      if (lands(x)) notFormedHere(`⑯ RED (the release's ${road === 'with Replace' ? 'merge' : 'walk'}, ${road})`, `on Node ${NODE} Node's one-item copy lands every link: that red cannot show on this Node`);
      else ok(x.code === 400, `⑯ RED (the release's ${road === 'with Replace' ? 'merge' : 'walk'}, a copy: Node's one-item copy of a link), on Node ${NODE}, ${road}: ${said(x)}`, JSON.stringify(x));
    }
  }
  console.log('⑰ 主开发 r12904 / r12905 (the hotfix): NO PRODUCT ROAD HANDS A TREE TO NODE\'s SYNCHRONOUS RECURSIVE COPY — the worker\'s plain road, the device agent\'s copy acts, the plugin\'s move');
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
    const RULES = { keep: ['{ recursive: true, force: false, errorOnExist: false }', 'resolved'], refuse: ['{ recursive: true, force: false, errorOnExist: true }', 'resolved'], replace: ['{ recursive: true, verbatimSymlinks: true }', 'written'] };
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
    const DEF = (() => { const p = path.join(scene(), 'fresh'); fs.mkdirSync(p); return (fs.statSync(p).mode & 0o7777).toString(8); })();
    const CLASS = (() => { const d = scene(), src = path.join(d, 'probe'), dest = path.join(d, 'probe-copy'); fs.mkdirSync(path.join(src, 'p750'), { recursive: true }); fs.mkdirSync(path.join(src, 'p700')); fs.chmodSync(path.join(src, 'p750'), 0o750); fs.chmodSync(path.join(src, 'p700'), 0o700);
      const said = releaseCall('{ recursive: true }', src, dest, d); let m = null; try { m = ['p750', 'p700'].map((n) => (fs.statSync(path.join(dest, n)).mode & 0o7777).toString(8)); } catch { }
      return { cls: !said && m && m[0] === '750' && m[1] === '700' ? 'carrying' : !said && m && m[0] === DEF && m[1] === DEF ? 'default' : 'unknown', said, m }; })();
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
    for (const shape of SHAPES) for (const exist of Object.keys(RULES)) { const w = runOne(shape, exist, 'walk'), r = runOne(shape, exist, 'release'); P17.push({ shape, exist, w, r, same: w.err === r.err && JSON.stringify(w.list) === JSON.stringify(r.list) }); }
    const isNamed = (x) => NAMED.has(x.shape) || (x.shape === 'standing' && x.exist === 'replace');   // a LINK standing at a replaced name: Node 24's synchronous copy answers EEXIST where the walk replaces it (the plugin's move goes into a fresh path, never a standing name)
    // r13079 (b): ON A RUNTIME OF THE DEFAULT CLASS THE TREE ROWS are judged with BOTH facts asserted (never skipped): every line but a
    // folder's mode the release's call's line; every folder of the walk its SOURCE's mode; every folder of the release's call the default
    // mode — and they are printed as NAMED, both sides whole. On the carrying class the leg is what it was (the same, line for line)
    const isTreeRow = (x) => DEFCLASS && x.shape === 'tree';
    const judged = P17.filter((x) => !isNamed(x) && !isTreeRow(x)), named = P17.filter(isNamed), treeRows = P17.filter(isTreeRow);
    const folderOf = (list) => Object.fromEntries((list || []).map((l) => l.match(/^(.*) folder (\d+)$/)).filter(Boolean).map((m) => [m[1], m[2]])), nonFolder = (list) => (list || []).filter((l) => !/ folder \d+$/.test(l));
    const treeRowRight = (x) => { const wf = folderOf(x.w.list), rf = folderOf(x.r.list), sf = folderOf(x.w.src);
      return !x.w.err && !x.r.err && JSON.stringify(nonFolder(x.w.list)) === JSON.stringify(nonFolder(x.r.list)) && JSON.stringify(Object.keys(wf).sort()) === JSON.stringify(Object.keys(rf).sort()) && Object.keys(wf).length > 0 && Object.keys(wf).every((k) => wf[k] === sf[k] && rf[k] === DEF); };
    const treeJudge = (x) => (DEFCLASS ? treeRowRight(x) : x.same);
    ok(judged.every((x) => x.same) && treeRows.length === (DEFCLASS ? 3 : 0) && treeRows.every(treeRowRight) && P17.every((x) => x.w.aside), `⑰ (a) r12910 T3, on Node ${NODE} (the ${CLASS.cls} class): the shared walk lands what the release's own call lands (in a child) — ${judged.map((x) => `${x.shape}/${x.exist}: ${x.same ? 'the same' : `DIFFERS (the walk ${x.w.err || 'landed'} · the release ${x.r.err || 'landed'})`}`).join(' · ')}${DEFCLASS ? ` · THE TREE ROWS by r13079 (b), printed NAMED below: every line but a folder's mode the same, every folder of the walk its SOURCE's mode, every folder of the release's call the default ${DEF} — ${treeRows.map((x) => `${x.shape}/${x.exist}: ${treeRowRight(x) ? 'so' : 'NOT SO'}`).join(' · ')}` : ''}; a link standing at a replaced name is never written through`, JSON.stringify(judged.filter((x) => !x.same).concat(treeRows.filter((x) => !treeRowRight(x)))));
    for (const x of treeRows) console.log(`    NAMED ${NODE} ${x.shape}/${x.exist} (r13079: the default class): the walk ${JSON.stringify(x.w.list)} · the release's call ${JSON.stringify(x.r.list)} · the source's folders ${JSON.stringify(folderOf(x.w.src))}`);
    // r13079 (d): A RED CONTROL for the tree rows' judgment — a copy of the walk that makes its folders with the default mode (no mode given
    // after its items) fails it on BOTH classes: on the carrying class a folder differs from the release's, on the default class from its source's
    const TC_DEFMODE = require(MC.write('src/tree-copy.js', anchored(fs.readFileSync(path.join(REPO, 'src/tree-copy.js'), 'utf8'), "if (!at) { fs.mkdirSync(d, { mode: 0o700 }); modes.push([d, l.mode & 0o7777]); out.folders++; }", "if (!at) { fs.mkdirSync(d); out.folders++; }", 'folders made with the default mode'), 'tc-defmode'));   // stale-pins: kept — the RED
    const ctl = Object.keys(RULES).map((exist) => { const r = P17.find((y) => y.shape === 'tree' && y.exist === exist).r, w = runOne('tree', exist, 'walk', TC_DEFMODE); return { shape: 'tree', exist, w, r, same: w.err === r.err && JSON.stringify(w.list) === JSON.stringify(r.list) }; });
    ok(ctl.every((x) => !treeJudge(x)), `⑰ r13079 (d) RED CONTROL, on Node ${NODE} (the ${CLASS.cls} class): a copy of the walk that makes its folders with the default mode fails the tree rows' judgment — ${ctl.map((x) => `tree/${x.exist}: ${treeJudge(x) ? 'PASSES (no red)' : 'fails'}`).join(' · ')}`, JSON.stringify(ctl.map((x) => x.w.list)));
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
    const TC_TEXT = require(MC.write('src/tree-copy.js', anchored(TCSRC, "  if (top.isDirectory() && top.ino !== 0n) {", "  if (false) {", 'the identity check cut'), 'tc-text'));   // stale-pins: kept — the RED: the path's text alone
    const intoSelf = (T) => { const d = scene(), src = path.join(d, 'src'); fs.mkdirSync(path.join(src, 'inner'), { recursive: true }); fs.writeFileSync(path.join(src, 'f'), 'f'); fs.symlinkSync(src, path.join(d, 'ln'));
      let err = null; try { T.copyTree(src, path.join(d, 'ln', 'inner', 'copy'), { exist: 'keep' }); } catch (e) { err = (e && e.code) || 'failed'; }
      const nest = fs.existsSync(path.join(src, 'inner', 'copy', 'inner')); CPX.spawnSync('rm', ['-rf', '--', path.join(src, 'inner', 'copy')], { stdio: 'ignore' });   // the red's nest: a deep tree, removed by rm (no name too long for it)
      return { err, nest, made: fs.readdirSync(path.join(src, 'inner')).length }; };
    const t1 = intoSelf(TC), t1r = intoSelf(TC_TEXT);
    ok(t1.err === 'ERR_FS_CP_EINVAL' && !t1.nest && t1r.nest, `⑰ r12910 T1: a target under a link that names the source is refused by identity (${t1.err}), nothing made — RED (the text check alone, a copy): a nest of folders inside the source (${t1r.err})`, JSON.stringify({ t1, t1r }));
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
    // r13014 C1: AN ITEM OF A SPECIAL KIND INSIDE A FOLDER on every cured road — the worker's plain road (a copy; this machine's move across
    // disks, its rename refused EXDEV in this process), the device agent's copy and its move across drives (its REAL acts on the agent's own
    // worker thread: the agent's file; its move's rename refused EXDEV in the suite's copy), the plugin's move across disks (moveDir, its
    // rename refused EXDEV in this process): the count, the answer, and on the moves what is removed — the source, the item with it, as the
    // release's copy then remove removed it (B1: the release's call left the item out with an ok)
    const { Worker } = require('node:worker_threads');
    const AG_REL = 'src/agentd/agentd.js', AG_MOVE = MC.write(AG_REL, anchored(AGENTD, "    try { f.renameSync(m.path, to); } catch (e) {", "    try { throw Object.assign(new Error('the suite: another drive'), { code: 'EXDEV' }); } catch (e) {", 'the move\'s rename refused EXDEV'), 'ag-move');
    const agentAct = (file, action, p, to) => new Promise((res) => { const w = new Worker(file, { workerData: { role: 'agentd-worker' } }); const end = (x) => { w.terminate(); res(x); }; w.once('message', end); w.once('error', (e) => end({ error: (e && e.message) || 'failed' })); w.postMessage({ id: 1, action, path: p, to }); });
    const PI = require(MC.write('src/server/plugin-install.js', PLUGINS + '\nmodule.exports.__moveDir = moveDir;   // the suite\'s own handle\n', 'pi-move'));
    const exdevFor = (from) => { const rn = fs.renameSync; fs.renameSync = function (a, b) { if (path.resolve(String(a)) === from) throw Object.assign(new Error('the suite: another disk'), { code: 'EXDEV' }); return rn.apply(this, arguments); }; return () => { fs.renameSync = rn; }; };
    const warned = async (fn) => { const w0 = console.warn, said = []; console.warn = (...x) => said.push(x.join(' ')); try { return { out: await fn(), said }; } catch (e) { return { err: (e && e.code) || (e && e.message) || 'failed', said }; } finally { console.warn = w0; } };
    const C1_ROADS = [
      ['the worker\'s plain road (a copy)', false, (src, dest) => W_LIVE.runOp('copy', { src, dest, overwrite: false, tag: 'tc1' }).result],
      ['this machine\'s move across disks (the plain road)', true, (src, dest) => { const undo = exdevFor(src); try { return W_LIVE.runOp('move', { src, dest, overwrite: false, tag: 'tc1m' }).result; } finally { undo(); } }],
      ['the agent\'s copy (its act on its worker thread)', false, (src, dest) => agentAct(path.join(REPO, AG_REL), 'copy', src, dest)],
      ['the agent\'s move across drives (its act on its worker thread)', true, (src, dest) => agentAct(AG_MOVE, 'move', src, dest)],
      ['the plugin\'s move across disks', true, (src, dest) => { const undo = exdevFor(src); try { PI.__moveDir(src, dest); return 'returned'; } finally { undo(); } }],
    ];
    const c1 = [];
    for (const [road, isMove, go] of C1_ROADS) { const d = scene(), src = path.join(d, 'tree'), dest = path.join(d, 'moved'), sp = path.join(src, 'in', 'p');
      fs.mkdirSync(path.join(src, 'in'), { recursive: true }); fs.writeFileSync(path.join(src, 'f'), 'f'); fs.writeFileSync(path.join(src, 'in', 'x'), 'x');
      if (CPX.spawnSync('mkfifo', [sp], { stdio: 'ignore' }).status !== 0) { c1.push({ road, formed: false }); continue; }
      const r = await warned(() => go(src, dest)); let pipe = 'left out'; try { fs.lstatSync(path.join(dest, 'in', 'p')); pipe = 'copied'; } catch { }
      c1.push({ road, isMove, formed: true, answer: r.err ? `refused ${r.err}` : JSON.stringify(r.out), said: r.said.filter((l) => /ESPECIAL/.test(l)), landed: fs.existsSync(path.join(dest, 'f')) && fs.existsSync(path.join(dest, 'in', 'x')), pipe, source: fs.existsSync(src) ? 'stands' : 'removed (the pipe with it)' }); }
    const c1Right = (x, k) => x.landed && x.pipe === 'left out' && !/^refused|"error"/.test(x.answer) && (x.isMove ? x.source !== 'stands' : x.source === 'stands') && (k === 2 || k === 3 ? /"leftOut":1\b/.test(x.answer) : x.said.length === 1 && / left out 1 item\(s\) of a kind it does not copy$/.test(x.said[0]));
    if (!c1.every((x) => x.formed)) notFormed17('⑰ r13014 C1 an item of a special kind inside a folder', 'mkfifo could not make a pipe here');
    else ok(c1.every(c1Right), `⑰ r13014 C1, on Node ${NODE}: a pipe INSIDE a folder on every cured road — ${c1.map((x) => `${x.road}: answered ${x.answer}${x.said.length ? `, said «${x.said.join(' / ')}»` : ''}, the rest ${x.landed ? 'landed' : 'NOT landed'}, the pipe ${x.pipe}, the source ${x.source}`).join(' · ')}`, JSON.stringify(c1));
    ok(/copy: \(m\) => \{ const r = require\('\.\.\/tree-copy\.js'\)\.copyTree\(m\.path, String\(m\.to\), \{ exist: 'keep', links: 'resolved' \}\);/.test(AGENTD) && /leftOut = require\('\.\.\/tree-copy\.js'\)\.copyTree\(m\.path, to, \{ exist: 'refuse', links: 'resolved' \}\)\.leftOut;/.test(AGENTD)
      && /const r = copyTree\(from, to, \{ exist: 'replace', links: 'written' \}\);/.test(PLUGINS) && !/fs\.cpSync\(/.test(AGENTD.split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n')) && !/fs\.cpSync\(/.test(PLUGINS.split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n')),
      '⑰ the device agent\'s copy (exist keep: cp -rn) and its move across drives (exist refuse) and the plugin\'s move (exist replace, links as written) call the shared walk — no fs.cpSync is left in either file');
    // r12932 (3): THE WORKER's PLAIN ROAD (it walks now) against THE RELEASE's RECURSIVE CALL, in a CHILD, on a tree without links (srcdir 2775
    // holding su-dir 4775 and files 4755, 2755, 2644, 664, an empty 4755): each FOLDER's mode with its two bits EQUAL the release's; each
    // FILE's mode without its two bits, never wider — narrower, named, where the release's call kept a bit (r12904 (a): a set-group bit
    // without group execute, an empty file)
    { const tree32 = (from) => { fs.mkdirSync(path.join(from, 'su-dir'), { recursive: true }); for (const [n, m] of [['su.bin', 0o4755], ['sg.bin', 0o2755], ['g.bin', 0o2644], ['a.txt', 0o664]]) { fs.writeFileSync(path.join(from, n), n); fs.chmodSync(path.join(from, n), m); } fs.writeFileSync(path.join(from, 'e.bin'), ''); fs.chmodSync(path.join(from, 'e.bin'), 0o4755); fs.writeFileSync(path.join(from, 'su-dir', 'x.txt'), 'x'); fs.chmodSync(path.join(from, 'su-dir'), 0o4775); fs.chmodSync(from, 0o2775); };
      const modes32 = (top) => { const out = {}; const walk = (q, rel) => { const st = fs.lstatSync(q); out[rel || '.'] = `${st.isDirectory() ? 'd' : 'f'} ${(st.mode & 0o7777).toString(8)}`; if (st.isDirectory()) for (const n of fs.readdirSync(q).sort()) walk(path.join(q, n), rel ? `${rel}/${n}` : n); }; try { walk(top, ''); } catch { return null; } return out; };
      const dRel = scene(), fromR = path.join(dRel, 'srcdir'), toR = path.join(dRel, 'dest'); tree32(fromR);
      const relSaid = releaseCall('{ recursive: true }', fromR, toR, dRel), rel32 = modes32(toR);
      const dTip = scene(), fromT = path.join(dTip, 'srcdir'), toT = path.join(dTip, 'dest'); tree32(fromT);
      let tipSaid = null; try { W_LIVE.runOp('copy', { src: fromT, dest: toT, overwrite: false, tag: 'tplain32' }); } catch (e) { tipSaid = (e && e.code) || 'failed'; }
      const tip32 = modes32(toT), keys = rel32 && tip32 ? [...new Set([...Object.keys(rel32), ...Object.keys(tip32)])].sort() : [];
      const folders = keys.filter((k) => (rel32[k] || '').startsWith('d ')), files = keys.filter((k) => (rel32[k] || '').startsWith('f '));
      const num = (v) => parseInt(String(v || 'x 0').slice(2), 8);
      const narrower = files.filter((k) => num(tip32[k]) !== num(rel32[k])), src32 = modes32(fromT) || {};   // r13079 (c): the source's own modes (the default class judges a folder by them)
      const foldersRight = DEFCLASS ? folders.length > 0 && folders.every((k) => tip32[k] === src32[k] && rel32[k] === `d ${DEF}`) : folders.every((k) => tip32[k] === rel32[k]);
      ok(!relSaid && !tipSaid && foldersRight && files.every((k) => (num(tip32[k]) & 0o6000) === 0 && (num(tip32[k]) & 0o1777) === (num(rel32[k]) & 0o1777)),
        `⑰ r12932 (3), on Node ${NODE} (the ${CLASS.cls} class): the worker's plain road (it walks) against the release's recursive call (in a child) on a tree without links — ${DEFCLASS ? `every folder its SOURCE's mode with its two bits (${folders.map((k) => `${k} ${(tip32[k] || '').slice(2)}, its source's ${(src32[k] || '').slice(2)}`).join('; ')}), every folder of the release's call the default ${DEF} (${folders.map((k) => `${k} ${(rel32[k] || '').slice(2)}`).join(', ')}) — r13079 (c): this runtime's own copy drops a folder's mode` : `every folder's mode with its two bits the same (${folders.map((k) => `${k} ${tip32[k].slice(2)}`).join(', ')})`}; every file's mode without its two bits, never wider; NARROWER, named, where the release's call kept a bit: ${narrower.map((k) => `${k} ${tip32[k].slice(2)} (the release's ${rel32[k].slice(2)})`).join(', ') || 'none'}`, JSON.stringify({ relSaid, tipSaid, rel32, tip32, src32, DEF }));
    }
    // 主开发 r13007 (A1) / r13014 A1: THE PLAIN ROAD GIVES NEITHER BIT, DECIDED BY WHAT STANDS IN THE STAGE — a hook in the suite's own copy
    // of the worker, at that very line (no product seam), before the one-item copy: (1) a set-user source the walk read as a regular file
    // is swapped for a LINK to a file outside the tree — Node's copy makes a link in the stage, never touched: the file outside keeps its
    // mode; (2) a source the walk read with no bit GAINS the set-user bit — it lands without it. RED (1) (the walk's read decides, no lstat:
    // 43b34e92a's form, a copy): the file outside takes the walk's mode; RED (2) (the walk's read decides, an lstat for the kind: 1be4eaaaa's
    // form, a copy): the gained bit lands — NOT FORMED by name where Node's one-item copy itself drops the bit
    { const A1_AT = "        else { fs.cpSync(s, d); if (plain";
      const HOOK = "        else { if (globalThis.__vsA1) globalThis.__vsA1(s); fs.cpSync(s, d); if (plain";
      const NOW = "if (plain) { const st = fs.lstatSync(d); if (st.isFile() && (st.mode & 0o6000)) fs.chmodSync(d, st.mode & 0o7777 & ~0o6000); } }";
      const hooked = anchored(SFW, A1_AT, HOOK, 'the suite\'s hook before the one-item copy');
      const W_A1 = worker(hooked, 'w-a1');
      const W_A1R1 = worker(anchored(hooked, NOW, "if (plain && (l.mode & 0o6000)) fs.chmodSync(d, l.mode & 0o7777 & ~0o6000); }", 'the walk\'s read decides, no lstat'), 'w-a1r1');   // stale-pins: kept — RED (1): 43b34e92a's form
      const W_A1R2 = worker(anchored(hooked, NOW, "if (plain && (l.mode & 0o6000) && fs.lstatSync(d).isFile()) fs.chmodSync(d, l.mode & 0o7777 & ~0o6000); }", 'the walk\'s read decides, an lstat for the kind'), 'w-a1r2');   // stale-pins: kept — RED (2): 1be4eaaaa's form
      const a1 = (W, how) => { const d = scene(), src = path.join(d, 'tree'), dest = path.join(d, 'copy'), outside = path.join(d, 'outside.bin'), su = path.join(src, 'su.bin'); fs.mkdirSync(src); fs.writeFileSync(su, 'su'); fs.chmodSync(su, how === 'swap' ? 0o4755 : 0o755); fs.writeFileSync(outside, 'outside'); fs.chmodSync(outside, 0o600);
        globalThis.__vsA1 = (s) => { if (s !== su) return; if (how === 'swap') { fs.rmSync(s); fs.symlinkSync(outside, s); } else fs.chmodSync(s, 0o4755); };
        let err = null; try { W.runOp('copy', { src, dest, overwrite: false, tag: 'ta1' }); } catch (e) { err = (e && e.code) || 'failed'; } finally { delete globalThis.__vsA1; }
        let landed = null; try { const st = fs.lstatSync(path.join(dest, 'su.bin')); landed = st.isSymbolicLink() ? 'a link' : `a file ${(st.mode & 0o7777).toString(8)}`; } catch { }
        return { err, landed, outside: (fs.statSync(outside).mode & 0o7777).toString(8) }; };
      const r1 = a1(W_A1, 'swap'), r1r = a1(W_A1R1, 'swap'), r2 = a1(W_A1, 'gain'), r2r = a1(W_A1R2, 'gain');
      ok(!r1.err && r1.landed === 'a link' && r1.outside === '600' && r1r.outside === '755' && !r2.err && r2.landed === 'a file 755', `⑰ r13014 A1, on Node ${NODE}: decided by what stands in the stage — (1) a set-user source swapped for a link before the plain road's one-item copy: ${r1.landed} landed in the stage, the file outside keeps ${r1.outside} (RED, the walk's read decides with no lstat: the file outside becomes ${r1r.outside}); (2) a source that gained the set-user bit after the walk's read lands as ${r2.landed}`, JSON.stringify({ r1, r1r, r2 }));
      if (r2r.landed === 'a file 755') notFormed17('⑰ r13014 A1 RED (2): the gained bit landing under the walk\'s read', `on Node ${NODE} the one-item copy itself lands the gained bit's file as 755: that red cannot show`);
      else ok(r2r.landed === 'a file 4755', `⑰ r13014 A1 RED (2) (the walk's read decides, an lstat for the kind — 1be4eaaaa's form, a copy): the gained bit lands — ${r2r.landed}`, JSON.stringify(r2r));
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
        ['the agent\'s copy (exist keep)', async (src, dest) => { TC.copyTree(src, dest, { exist: 'keep', links: 'resolved' }); }],
        ['the agent\'s move across drives (exist refuse)', async (src, dest) => { TC.copyTree(src, dest, { exist: 'refuse', links: 'resolved' }); }],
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
