#!/usr/bin/env node
// AN UPLOAD NEVER REPLACES AN ENTRY THAT STANDS AT ITS NAME WITHOUT THE PERSON'S WORD (B-1db4, 主开发 r6556, lane nl-mounts). The page
// asks the paste's own question once for a batch BEFORE it sends (src/lib/upload-ask.js, the PURE plan src/upload-plan.js), from the
// upload's own road (POST /api/upload/check); the word rides the upload (`overwrite=1`). Without it the hub refuses a name that stands
// at the first such file (upload_target_stands; what landed before it says so) — never replaced. Every hub leg drives the REAL route
// handlers with a pool that runs the worker's REAL ops in this process; each red is the release's road in a copy.
//  ① a file onto a standing file, no word: refused by name, the standing bytes unchanged — RED (the release): replaced
//  ② with the word: replaced (as the release)
//  ③ a batch, the second file standing: the first LANDED and says so, the second refused, the third not placed — RED: all replaced
//  ④ the check: the standing tops (a folder upload's root, a dangling link: lstat), a name outside the folder never asked;
//     a conversation's kept folder answers «kept» (it numbers, never asked) — RED (the check following links): the link read free
//  ⑤ a name made while the bytes were copied: link(2) refuses it, the made file kept — RED (the staged copy's rename): replaced
//  ⑥ another machine: no word ⇒ refused before anything is written; the word ⇒ written — RED (the release): written over
//  ⑦ the page's plan (PURE): Overwrite ⇒ every file; Cancel ⇒ the files under a standing top left out, the rest sent
//  ⑧ the page's wiring (a TEXT pin: the page is not loaded in node): every upload road asks BEFORE it sends; a check that cannot
//     answer sends nothing; the word rides both roads; the explorer's retry never sends a landed file again
//  ⑨ the words, in en, zh and ja
//  ⑩ ALSO: a move across devices without the word lands the same way — a name made during its copy kept — RED: replaced
//  ⑪ the page's batched upload after a send whose outcome is UNKNOWN (no answer of the hub's): a name the hub then refuses as
//     standing is `there` (most likely this upload's own placing), never «not uploaded» — RED: reported as failed
import './scratch.mjs';   // FIRST (B-ba47): a temp home of its own before any of its code
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import vm from 'node:vm';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const MC = mutantCopies('upload-stands', REPO);
const ROOT = scratch('upload-stands');
const src = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const FILES_REL = 'src/routes/files.js', WORKER_REL = 'src/safe-fs-worker.js';
const routeOf = (r, p, last = true) => { const st = r.stack.find((l) => l.route && l.route.path === p && l.route.methods.post).route.stack; return st[last ? st.length - 1 : 0].handle; };
const routesOf = (r) => ({ upload: routeOf(r, '/api/upload'), check: routeOf(r, '/api/upload/check') });
const LIVE = routesOf(require(path.join(REPO, FILES_REL)));
// the release's upload road: every file copied with overwrite true; another machine's write unasked
const RELEASE = routesOf(require(MC.write(FILES_REL, anchored(anchored(src(FILES_REL),
  "      try { await sfs(req).call('copy', { src: file.path, dest, overwrite }); }   // B-1db4: replaced only with the person's word\n      catch (e) { if (!overwrite && e && e.code === 'EEXIST') throw uploadStands(name); throw e; }\n",
  "      await sfs(req).call('copy', { src: file.path, dest, overwrite: true });\n", 'the release: copied over'),   // stale-pins: kept — the release's road, the RED
  "      const standing = !keptFrom && !overwrite ? await R.fs.standsMany(R.host, names.map((n) => dir + n)) : [];\n", "      const standing = [];\n", 'the release: written unasked'), 'release')));
const W = require(path.join(REPO, WORKER_REL));
const pool = (Wx) => ({ call: async (op, x) => Wx.runOp(op, x).result });
const answer = () => ({ code: 200, body: null, status(c) { this.code = c; return this; }, json(o) { this.body = o; return this; } });
let seq = 0;
const scene = () => { const d = path.join(ROOT, `s-${++seq}`); fs.mkdirSync(path.join(d, 'up'), { recursive: true }); fs.mkdirSync(path.join(d, 'dest'), { recursive: true }); return d; };
const read = (p) => (fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null);
const temps = (d, files) => files.map(([name, bytes], i) => { const p = path.join(d, 'up', `multer-${i}`); fs.writeFileSync(p, bytes); return { path: p, originalname: name, size: Buffer.byteLength(bytes) }; });
const locals = (Wx, remote = null) => ({ safeFs: pool(Wx), getRemoteFs: () => remote });
const upload = async (fn, Wx, d, files, { overwrite = false, host = null, remote = null, destDir = path.join(d, 'dest') } = {}) => {
  const res = answer();
  const req = { files: temps(d, files), body: { destDir, fileNames: JSON.stringify(files.map((f) => f[0])), ...(overwrite ? { overwrite: '1' } : {}) }, query: host ? { host } : {}, headers: {}, socket: {}, app: { locals: locals(Wx, remote) } };
  try { await fn(req, res); } catch (e) { res.threw = e.message; }
  return res;
};
const check = async (fn, Wx, body, { host = null, remote = null } = {}) => { const res = answer(); const req = { body, query: host ? { host } : {}, headers: {}, socket: {}, app: { locals: locals(Wx, remote) } }; try { await fn(req, res); } catch (e) { res.threw = e.message; } return res; };

console.log('① a file onto a standing file, without the word');
const one = async (R) => { const d = scene(); fs.writeFileSync(path.join(d, 'dest', 'b.txt'), 'the STANDING file\n'); const res = await upload(R.upload, W, d, [['b.txt', 'the upload\n']]); return { code: res.code, body: res.body, b: read(path.join(d, 'dest', 'b.txt')) }; };
const f1 = await one(LIVE), f1r = await one(RELEASE);
ok(f1.code === 409 && f1.body && f1.body.code === 'upload_target_stands' && f1.body.params && f1.body.params.name === 'b.txt' && f1.b === 'the STANDING file\n' && f1r.code === 200 && f1r.b === 'the upload\n',
  `① b.txt uploaded where b.txt stands, without the person's word: refused by name (${f1.code} ${f1.body && f1.body.code}, «${f1.body && f1.body.params && f1.body.params.name}»), the standing bytes unchanged — RED (the release): answered ${f1r.code}, the standing file replaced, no question`, JSON.stringify({ f1, f1r }));

console.log('② with the word');
const d2 = scene(); fs.writeFileSync(path.join(d2, 'dest', 'b.txt'), 'the STANDING file\n');
const f2 = await upload(LIVE.upload, W, d2, [['b.txt', 'the upload\n']], { overwrite: true });
ok(f2.code === 200 && read(path.join(d2, 'dest', 'b.txt')) === 'the upload\n', `② with the word (overwrite=1, the person pressed Overwrite): replaced (${f2.code}), as the release did`, JSON.stringify(f2.body));

console.log('③ a batch whose second file stands');
const batch = async (R) => { const d = scene(); fs.writeFileSync(path.join(d, 'dest', 'b.txt'), 'the STANDING file\n'); const res = await upload(R.upload, W, d, [['a.txt', 'A\n'], ['b.txt', 'B\n'], ['c.txt', 'C\n']]); return { code: res.code, body: res.body, a: read(path.join(d, 'dest', 'a.txt')), b: read(path.join(d, 'dest', 'b.txt')), c: read(path.join(d, 'dest', 'c.txt')) }; };
const f3 = await batch(LIVE), f3r = await batch(RELEASE);
ok(f3.code === 409 && f3.body.code === 'upload_target_stands' && Array.isArray(f3.body.landed) && f3.body.landed.length === 1 && f3.body.landed[0].name === 'a.txt' && f3.body.landedOf === 3 && f3.a === 'A\n' && f3.b === 'the STANDING file\n' && f3.c === null
  && f3r.code === 200 && f3r.b === 'B\n',
  `③ a.txt, b.txt (standing), c.txt without the word: a.txt LANDED and says so (landed ${f3.body.landed && f3.body.landed.length} of ${f3.body.landedOf}), b.txt refused, c.txt not placed (the page's retry takes it alone) — RED (the release): answered ${f3r.code}, b.txt replaced`, JSON.stringify({ f3, f3r }));

console.log('④ the check, by the upload\'s own road');
const STAND_FOLLOWS = require(MC.write(WORKER_REL, anchored(src(WORKER_REL), "    return { result: { stands: paths.map((p) => { try { fs.lstatSync(p); return true; }", "    return { result: { stands: paths.map((p) => { try { return fs.existsSync(p); }", 'the check following links'), 'stand-follows'));
const checkScene = async (Wx) => { const d = scene(), dest = path.join(d, 'dest'); fs.writeFileSync(path.join(dest, 'b.txt'), 'b\n'); fs.mkdirSync(path.join(dest, 'proj')); fs.symlinkSync('nowhere', path.join(dest, 'link.txt')); const res = await check(LIVE.check, Wx, { destDir: dest, names: ['b.txt', 'proj/src/x.js', 'proj/y.js', 'link.txt', 'new.txt', '../outside.txt'] }); return { code: res.code, body: res.body }; };
const f4 = await checkScene(W), f4r = await checkScene(STAND_FOLLOWS);
const tmpConv = path.join(ROOT, 'conv-tmp'); fs.mkdirSync(tmpConv, { recursive: true });
const keptRes = answer(); await LIVE.check({ body: { destDir: tmpConv, names: ['a.png'], sessionId: 'conv-1' }, query: {}, headers: {}, socket: {}, app: { locals: { ...locals(W), chatTempRoots: [ROOT] } } }, keptRes);
const keptOn = (() => { try { return require(path.join(REPO, 'src/server/chat-attachments.js')).convOk('conv-1'); } catch { return null; } })();
ok(f4.code === 200 && f4.body && f4.body.kept === false && JSON.stringify(f4.body.stand) === JSON.stringify(['b.txt', 'proj', 'link.txt'])
  && f4r.body && JSON.stringify(f4r.body.stand) === JSON.stringify(['b.txt', 'proj'])
  && keptOn === true && keptRes.body && keptRes.body.kept === true && keptRes.body.stand.length === 0,   // its read's NIT: the kept road PROVEN (a conversation id the rule accepts), never quietly the ordinary one
  `④ the standing TOPS, one worker call: «${f4.body && f4.body.stand.join('», «')}» (a folder upload's root, a dangling link by lstat; «new.txt» free; «../outside.txt» never asked) — RED (the check following links): «${f4r.body && f4r.body.stand.join('», «')}», the link read as free; a conversation's kept folder: kept ${keptRes.body && keptRes.body.kept} (convOk ${keptOn}: it numbers, never asked)`, JSON.stringify({ f4, f4r, kept: keptRes.body }));

console.log('⑤ a name made while the bytes were copied');
const NO_KEEP = require(MC.write(WORKER_REL, anchored(src(WORKER_REL), "    stageCopy(src, dest, tag, true);", "    stageCopy(src, dest, tag);", 'the staged copy renamed'), 'no-keep'));   // stale-pins: kept — the release's copy, the RED
const made = async (Wx) => { const d = scene(), b = path.join(d, 'dest', 'b.txt'); const realL = fs.linkSync, realR = fs.renameSync; let planted = 0; const plant = () => { if (!planted) { fs.writeFileSync(b, 'made meanwhile\n'); planted++; } }; fs.linkSync = function (x, y) { if (y === b) plant(); return realL.call(fs, x, y); }; fs.renameSync = function (x, y) { if (y === b) plant(); return realR.call(fs, x, y); }; try { const res = await upload(LIVE.upload, Wx, d, [['b.txt', 'the upload\n']]); return { code: res.code, bodyCode: res.body && res.body.code, planted, b: read(b), parts: fs.readdirSync(path.join(d, 'dest')).filter((n) => n.includes('vs-partial')).length }; } finally { fs.linkSync = realL; fs.renameSync = realR; } };
const f5 = await made(W), f5r = await made(NO_KEEP);
ok(f5.planted === 1 && f5.code === 409 && f5.bodyCode === 'upload_target_stands' && f5.b === 'made meanwhile\n' && f5.parts === 0 && f5r.planted === 1 && f5r.code === 200 && f5r.b === 'the upload\n',
  `⑤ b.txt made AFTER the worker found the name free and BEFORE the staged copy took it (planted ${f5.planted} time): link(2) refuses — refused by name (${f5.bodyCode}), the made file kept, no part left — RED (the staged copy's rename): answered ${f5r.code}, the made file replaced`, JSON.stringify({ f5, f5r }));

console.log('⑥ another machine');
const machine = (root) => { const calls = []; const on = (p) => path.join(root, p); return { calls, fs: { standsMany: async (h, ps) => { calls.push(['standsMany', ps.length]); return ps.map((p) => { try { fs.lstatSync(on(p)); return true; } catch { return false; } }); }, write: async (h, p, buf) => { calls.push(['write', p]); fs.mkdirSync(path.dirname(on(p)), { recursive: true }); fs.writeFileSync(on(p), buf); return { success: true }; }, home: async () => '/home/m1', mkdir: async () => ({ success: true }), stat: async () => null } }; };
const remote = async (R, overwrite) => { const d = scene(), mroot = path.join(d, 'm1'); fs.mkdirSync(path.join(mroot, 'work'), { recursive: true }); fs.writeFileSync(path.join(mroot, 'work', 'b.txt'), 'that machine\'s file\n'); const m = machine(mroot); const res = await upload(R.upload, W, d, [['b.txt', 'the upload\n']], { host: 'm1', remote: m.fs, destDir: '/work', overwrite }); const chk = await check(R.check, W, { destDir: '/work', names: ['b.txt', 'new.txt'] }, { host: 'm1', remote: m.fs }); return { code: res.code, bodyCode: res.body && res.body.code, wrote: m.calls.filter((c) => c[0] === 'write').length, probes: m.calls.filter((c) => c[0] === 'standsMany').length, b: read(path.join(mroot, 'work', 'b.txt')), stand: chk.body && chk.body.stand }; };
const f6 = await remote(LIVE, false), f6w = await remote(LIVE, true), f6r = await remote(RELEASE, false);
ok(f6.code === 409 && f6.bodyCode === 'upload_target_stands' && f6.wrote === 0 && f6.b === 'that machine\'s file\n' && JSON.stringify(f6.stand) === JSON.stringify(['b.txt']) && f6.probes === 2 && f6w.probes === 1
  && f6w.code === 200 && f6w.wrote === 1 && f6w.b === 'the upload\n' && f6r.code === 200 && f6r.b === 'the upload\n',
  `⑥ another machine: without the word refused before anything is written (${f6.bodyCode}, ${f6.wrote} writes; its check says «${(f6.stand || []).join('», «')}»; ONE probe a batch: ${f6.probes} for the upload and its check, ${f6w.probes} with the word — never a round trip a file); with the word written (${f6w.wrote}) — RED (the release): answered ${f6r.code}, that machine's file written over`, JSON.stringify({ f6, f6w, f6r }));

console.log('⑦ the page\'s plan (PURE)');
const P = require(path.join(REPO, 'src/upload-plan.js'));
const names = ['report.docx', 'proj/a.js', 'proj/b/c.js', 'new.txt'];
const pOver = P.planUpload(names, ['report.docx', 'proj'], true), pCancel = P.planUpload(names, ['report.docx', 'proj'], false), pFree = P.planUpload(names, [], false);
ok(JSON.stringify(pOver) === JSON.stringify({ overwrite: true, keep: [0, 1, 2, 3], skipped: [] }) && JSON.stringify(pCancel) === JSON.stringify({ overwrite: false, keep: [3], skipped: ['report.docx', 'proj'] }) && JSON.stringify(pFree) === JSON.stringify({ overwrite: false, keep: [0, 1, 2, 3], skipped: [] })
  && JSON.stringify(P.topsOf(names)) === JSON.stringify(['report.docx', 'proj', 'new.txt']) && P.listNames(['a', 'b', 'c', 'd', 'e', 'f', 'g']) === '«a», «b», «c», «d», «e» +2',
  `⑦ Overwrite ⇒ every file, with the word; Cancel ⇒ «${pCancel.skipped.join('», «')}» left out (a folder upload's every file under its root), «new.txt» sent; nothing standing ⇒ every file, no word asked`, JSON.stringify({ pOver, pCancel, pFree }));

console.log('⑧ the page\'s wiring (a text pin)');
const EX = src('src/lib/file-explorer-uploads.js'), CI = src('src/lib/chat-input.js'), UT = src('src/lib/utils.js'), ASK = src('src/lib/upload-ask.js');
const before = (text, a, b) => { const i = text.indexOf(a), j = text.indexOf(b, Math.max(i, 0)); return i >= 0 && j > i; };
const wires = {
  explorerAsksFirst: before(EX, 'const asked = await askUploadStands(picked,', 'const fd = new FormData();'),
  explorerWord: EX.includes("if (overwrite) fd.append('overwrite', '1');"),
  explorerRetryRest: EX.includes('uploadFilesBatched(files.slice(landed.length + refused.length), {') && EX.includes('destDir, preservePaths: isFolder, host: host || undefined, overwrite, afterUnknown: !upload.answered,'),
  chatAsksFirst: before(CI, 'const asked = await askUploadStands(files,', 'await uploadFilesBatched(files, {'),
  chatWord: CI.includes('overwrite: asked.overwrite,'),
  batchedWord: UT.includes("if (overwrite) fd.append('overwrite', '1');"),
  unansweredSendsNothing: ASK.includes("if (!r || !r.ok || !d || !Array.isArray(d.stand)) return { error:"),
  pasteQuestion: ASK.includes("showConfirmDialog({ title: t('Overwrite?'), message: t('{names} already exist here. Overwrite existing item(s)?'"),
};
ok(Object.values(wires).every(Boolean), `⑧ every upload road asks BEFORE it sends (Files: ${wires.explorerAsksFirst}; the chat composer: ${wires.chatAsksFirst}); the word rides both roads and the retry (${wires.explorerWord && wires.chatWord && wires.batchedWord}); a check that cannot answer sends nothing (${wires.unansweredSendsNothing}); the paste's own question (${wires.pasteQuestion}); the explorer's retry never sends a landed file again (${wires.explorerRetryRest})`, JSON.stringify(wires));

console.log('⑨ the words, in en, zh and ja');
const zh = src('src/lib/i18n-zh.js'), ja = src('src/lib/i18n-ja.js'), OPS = src('src/lib/file-explorer-ops.js');
const KEYS = ['«{name}» already stands there: not uploaded — upload it again to be asked whether to replace it', '{names} already exist here. Overwrite existing item(s)?', 'Not uploaded (already here): {names}', 'the folder could not be checked — nothing was uploaded'];
const valueOf = (dict, key) => { const row = dict.split('\n').find((l) => l.startsWith('  ' + JSON.stringify(key) + ':')) || ''; const at = row.indexOf('": "'); return at < 0 ? '' : row.slice(at + 4).replace(/",\s*$/, ''); };
const CJK = /[぀-ヿ一-鿿]/;
ok(OPS.includes(`if (d && d.code === 'upload_target_stands') return t('${KEYS[0]}', { name: p.name || '' });`) && f1.body.error === KEYS[0].replace('{name}', 'b.txt')
  && KEYS.every((k) => [zh, ja].every((dict) => CJK.test(valueOf(dict, k)) && (k.includes('{name}') ? valueOf(dict, k).includes('{name}') : !k.includes('{names}') || valueOf(dict, k).includes('{names}')))),
  `⑨ the refusal worded by its code on the page, the hub's body the same sentence; the four sentences in zh («${valueOf(zh, KEYS[1])}») and ja («${valueOf(ja, KEYS[1])}»)`);

console.log('⑩ ALSO: a move across devices without the word');
const MOVE_NO_KEEP = require(MC.write(WORKER_REL, anchored(src(WORKER_REL), "      stageCopy(src, dest, tag, !overwrite);", "      stageCopy(src, dest, tag);", 'the move\'s staged copy renamed'), 'move-no-keep'));   // stale-pins: kept — the release's move, the RED
const crossMove = async (Wx) => { const d = scene(), a = path.join(d, 'up', 'a.txt'), b = path.join(d, 'dest', 'b.txt'); fs.writeFileSync(a, 'the moved file\n'); const realR = fs.renameSync, realL = fs.linkSync; let exdev = 0, planted = 0; const plant = () => { if (!planted) { fs.writeFileSync(b, 'made meanwhile\n'); planted++; } }; fs.renameSync = function (x, y) { if (x === a && y === b) { exdev++; throw Object.assign(new Error('EXDEV: cross-device link not permitted (a stand-in)'), { code: 'EXDEV' }); } if (y === b) plant(); return realR.call(fs, x, y); }; fs.linkSync = function (x, y) { if (y === b) plant(); return realL.call(fs, x, y); }; let code = null; try { Wx.runOp('move', { src: a, dest: b, overwrite: false, tag: 't10' }); code = 'done'; } catch (e) { code = e.code || 'threw'; } finally { fs.renameSync = realR; fs.linkSync = realL; } return { code, exdev, planted, a: read(a), b: read(b) }; };
const f10 = await crossMove(W), f10r = await crossMove(MOVE_NO_KEEP);
ok(f10.exdev === 1 && f10.planted === 1 && f10.code === 'EEXIST' && f10.b === 'made meanwhile\n' && f10.a === 'the moved file\n' && f10r.code === 'done' && f10r.b === 'the moved file\n',
  `⑩ a move without the word that crosses devices (EXDEV ${f10.exdev}) and finds b.txt made during its copy (planted ${f10.planted}): refused (${f10.code}), the made file kept, the source kept — RED (its staged copy renamed): ${f10r.code}, the made file replaced`, JSON.stringify({ f10, f10r }));

console.log('⑪ the page\'s batched upload after an unknown outcome');
const U = src('src/lib/utils.js'), u0 = U.indexOf('export async function uploadFilesBatched('), u1 = U.indexOf('\n}\n', u0);
const batched = U.slice(u0, u1 + 2).replace('export async function', 'async function');
const NO_THERE = anchored(batched, "(unknown && !overwrite && err.code === 'upload_target_stands' ? there : failed).push(row);", 'failed.push(row);', 'every refusal reported as failed');
const runBatched = async (code) => {
  const posts = [];
  // the first post (both files) gets NO answer of the hub's (a proxy's 504 page); each file alone is then refused as standing — the hub placed it
  const fetchStub = async (url, o) => { const names = JSON.parse(o.body.get('fileNames')); posts.push(names); if (names.length > 1) return { ok: false, status: 504, json: async () => { throw new Error('not json'); } }; return { ok: false, status: 409, json: async () => ({ error: `«${names[0]}» already stands there`, code: 'upload_target_stands', params: { name: names[0] } }) }; };
  const ctx = vm.createContext({ fetch: fetchStub, FormData, performance, metric: () => {}, _uploadName: (f) => f.name, console });
  vm.runInContext(code + '\nglobalThis.__up = uploadFilesBatched;', ctx);
  const r = await ctx.__up([{ name: 'one.txt', size: 1 }, { name: 'two.txt', size: 1 }], { destDir: '/d' });
  return { there: (r.there || []).map((f) => f.name).join(), failed: r.failed.map((f) => f.name).join(), posts: posts.length };
};
const f11 = await runBatched(batched), f11r = await runBatched(NO_THERE);
ok(f11.there === 'one.txt,two.txt' && f11.failed === '' && f11.posts === 3 && f11r.failed === 'one.txt,two.txt',
  `⑪ a chunk whose send got no answer of the hub's, then each file refused as standing alone: «${f11.there}» are \`there\` (said «there now — the first send may have placed them»), none «not uploaded» — RED (every refusal reported as failed): «${f11r.failed}» said not uploaded while the hub had placed them`, JSON.stringify({ f11, f11r }));

try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { }
report();
