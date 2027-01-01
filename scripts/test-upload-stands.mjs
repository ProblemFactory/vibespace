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
//  ⑫ (its round, r6657) ONE NAME TWICE in a batch: the second refused on both roads — REDs: the release (replaced), the other
//     machine's guard cut (replaced)
//  ⑬ the page's ASK run for real (src/lib/upload-ask.js in a vm): a check that cannot answer sends nothing (a throw, a 404 page);
//     nothing standing ⇒ no question; Cancel ⇒ the rest, the standing said; Overwrite ⇒ every file with the word; 2 500 names ⇒ two
//     checks — RED (a failed check read as «nothing stands»): every file sent
//  ⑭ THE EXPLORER's RETRY ARITHMETIC (PURE retryAfter, run for real) — REDs: an index off by one drops or repeats a file
//  ⑮ the check when the other machine's probe answers SHORT: refused by code, never a short «stand» — RED (the count unchecked)
//  ⑯ a paste or a move onto a name a DANGLING link holds: the 409 question — RED (a test following the link): raw words
//  ⑰ (r6726 1) a FOLDER moved with Overwrite onto a dangling link's name goes the move-over road — RED (a test following the link):
//     a plain rename, raw words
//  ⑱ (r6726 3) an upload with Overwrite onto a name that is a link to a FILE OUTSIDE the folder: the link replaced, the outside file
//     untouched — RED (a copy that writes through the link): the outside file overwritten
//  ⑲ (r6726 3) the Windows agent's batch of 8: answers arriving out of order keep their names; a stat that errors once refuses the
//     check by code — RED (answers kept in arrival order): the names swapped
//  ⑳ (主开发 r7420 (3), the paste door's find) THE PATH BAR A PERSON TYPES IN: a refresh of the folder on show (a finished copy's,
//     an upload's) never writes into it while it holds the focus or text the person changed since the last draw; a navigation to
//     another folder draws as always — the explorer's own _drawPath, run for real — RED (the release's landing): the typed path wiped
//  ㉑ (主开发 r7421, the paste door's round) THE PASTE RUN FOR REAL (its own _paste, _uniqueName, _clipboardSet and refresh in a vm over a
//     stand-in explorer): a Copy made while a Cut's paste runs stays (RED: the guard cut — the Copy lost); a Cut another door already
//     moved is said, nothing sent (RED: the release — sent, «failed»); a copy into its own frozen folder takes its «(copy)» name from
//     the offer's names and the question names THAT file (REDs: the live listing's name, the source's name); a Copy tells the bar;
//     a closed window's refresh lists nothing (RED: the release's refresh)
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
const routesOf = (r) => ({ upload: routeOf(r, '/api/upload'), check: routeOf(r, '/api/upload/check'), copy: routeOf(r, '/api/file/copy'), move: routeOf(r, '/api/file/move') });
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
const NO_KEEP = require(MC.write(WORKER_REL, anchored(src(WORKER_REL), "stageCopy(src, dest, tag, true, { cancel, leaveOut: lo })", "stageCopy(src, dest, tag, false, { cancel, leaveOut: lo })", 'the staged copy renamed'), 'no-keep'));   // stale-pins: kept — the release's copy, the RED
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
  explorerRetryRest: EX.includes('upload.retry = retryAfter(files.length, d, names);') && EX.includes('uploadFilesBatched(files.slice(plan.from), {') && EX.includes('destDir, preservePaths: isFolder, host: host || undefined, overwrite, afterUnknown: !plan.answered,'),
  explorerUnanswered: EX.includes("if (asked.error) { showToast(t('Upload failed: {msg}', { msg: asked.error }), { type: 'error' }); return; }"),
  explorerCancelSaid: EX.includes("if (asked.skipped.length) showToast(skippedWords(asked.skipped), { type: 'error' });"),
  chatUnanswered: CI.includes("if (asked.error) { this._uploadToast(t('Upload failed: {msg}', { msg: asked.error }), true); return; }"),
  chatCancelSaid: CI.includes("if (asked.skipped.length) showToast(skippedWords(asked.skipped), { type: 'error' });"),
  chatAsksFirst: before(CI, 'const asked = await askUploadStands(files,', 'await uploadFilesBatched(files, {'),
  chatWord: CI.includes('overwrite: asked.overwrite,'),
  batchedWord: UT.includes("if (overwrite) fd.append('overwrite', '1');"),
  unansweredSendsNothing: ASK.includes("if (!r || !r.ok || !d || !Array.isArray(d.stand)) return { error:"),
  pasteQuestion: ASK.includes("showConfirmDialog({ title: t('Overwrite?'), message: standsWords(d.stand), confirmText: t('Overwrite'), danger: true })"),   // restated (r6992): the shared half, one name «exists»
};
ok(Object.values(wires).every(Boolean), `⑧ every upload road asks BEFORE it sends (Files: ${wires.explorerAsksFirst}; the chat composer: ${wires.chatAsksFirst}); the word rides both roads and the retry (${wires.explorerWord && wires.chatWord && wires.batchedWord}); a check that cannot answer sends nothing (${wires.unansweredSendsNothing}); the paste's own question (${wires.pasteQuestion}); the explorer's retry never sends a landed file again (${wires.explorerRetryRest})`, JSON.stringify(wires));

console.log('⑨ the words, in en, zh and ja');
const zh = src('src/lib/i18n-zh.js'), ja = src('src/lib/i18n-ja.js'), OPS = src('src/lib/file-explorer-ops.js');
const KEYS = ['«{name}» already stands there: not uploaded — upload it again to be asked whether to replace it', '{names} already exist here. Overwrite existing item(s)?', '{names} already exists here. Overwrite existing item(s)?', 'Not pasted (already here): {names}', 'Not uploaded (already here): {names}', 'the folder could not be checked — nothing was uploaded', '{names}: there now — the first send may have placed them; nothing was replaced', 'more than {max} names in one check — upload fewer at a time'];
const valueOf = (dict, key) => { const row = dict.split('\n').find((l) => l.startsWith('  ' + JSON.stringify(key) + ':')) || ''; const at = row.indexOf('": "'); return at < 0 ? '' : row.slice(at + 4).replace(/",\s*$/, ''); };
const CJK = /[぀-ヿ一-鿿]/;
ok(OPS.includes(`if (d && d.code === 'upload_target_stands') return t('${KEYS[0]}', { name: p.name || '' });`) && f1.body.error === KEYS[0].replace('{name}', 'b.txt')
  && KEYS.every((k) => [zh, ja].every((dict) => CJK.test(valueOf(dict, k)) && (k.includes('{name}') ? valueOf(dict, k).includes('{name}') : !k.includes('{names}') || valueOf(dict, k).includes('{names}')))),
  `⑨ the refusal worded by its code on the page, the hub's body the same sentence; the six sentences (the check's bound too) in zh («${valueOf(zh, KEYS[1])}») and ja («${valueOf(ja, KEYS[1])}»)`);

console.log('⑩ ALSO: a move across devices without the word');
const MOVE_NO_KEEP = require(MC.write(WORKER_REL, anchored(src(WORKER_REL), "      specialSaid(() => stageCopy(src, dest, tag, !overwrite), src, shown || path.dirname(dest));", "      specialSaid(() => stageCopy(src, dest, tag), src, shown || path.dirname(dest));", 'the move\'s staged copy renamed'), 'move-no-keep'));   // stale-pins: kept — the release's move, the RED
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

console.log('⑫ one name twice in a batch');
const twiceLocal = async (R) => { const d = scene(); const res = await upload(R.upload, W, d, [['a.txt', 'first\n'], ['a.txt', 'second\n']]); return { code: res.code, bodyCode: res.body && res.body.code, landed: res.body && res.body.landed && res.body.landed.length, a: read(path.join(d, 'dest', 'a.txt')) }; };
const NO_GUARD = routesOf(require(MC.write(FILES_REL, anchored(src(FILES_REL), "        if (standing[i] || (!keptFrom && !overwrite && placedHere.has(dest))) throw uploadStands(name);", "        if (standing[i]) throw uploadStands(name);", 'the other machine\'s one-name guard cut'), 'no-guard')));
const twiceRemote = async (R) => { const d = scene(), mroot = path.join(d, 'm1'); fs.mkdirSync(path.join(mroot, 'work'), { recursive: true }); const m = machine(mroot); const res = await upload(R.upload, W, d, [['a.txt', 'first\n'], ['a.txt', 'second\n']], { host: 'm1', remote: m.fs, destDir: '/work' }); return { code: res.code, bodyCode: res.body && res.body.code, wrote: m.calls.filter((c) => c[0] === 'write').length, a: read(path.join(mroot, 'work', 'a.txt')) }; };
const t12l = await twiceLocal(LIVE), t12lr = await twiceLocal(RELEASE), t12r = await twiceRemote(LIVE), t12rr = await twiceRemote(NO_GUARD);
ok(t12l.code === 409 && t12l.bodyCode === 'upload_target_stands' && t12l.landed === 1 && t12l.a === 'first\n' && t12lr.a === 'second\n'
  && t12r.code === 409 && t12r.bodyCode === 'upload_target_stands' && t12r.wrote === 1 && t12r.a === 'first\n' && t12rr.wrote === 2 && t12rr.a === 'second\n',
  `⑫ «a.txt» twice in ONE batch, no word: this machine refuses the second (the first landed and says so) — RED (the release): the second replaced the first; another machine refuses it too (${t12r.wrote} write) — RED (its one-name guard cut): ${t12rr.wrote} writes, the first replaced`, JSON.stringify({ t12l, t12lr, t12r, t12rr }));

console.log('⑬ the page\'s ask run for real');
const ASK_SRC = src('src/lib/upload-ask.js');
const askCode = (text) => text.replace(/^import .*$/gm, '').replace(/export async function/g, 'async function').replace(/export function/g, 'function');
const PLAN = require(path.join(REPO, 'src/upload-plan.js'));
const runAsk = async (text, { answer, stand = [], fail = null, confirm = true, files = ['report.docx', 'proj/a.js', 'new.txt'] } = {}) => {
  const asks = [], dialogs = [];
  const fetchStub = async (url, o) => { const b = JSON.parse(o.body); asks.push(b.names.length); if (fail === 'throw') throw new TypeError('Failed to fetch'); if (fail === '404') return { ok: false, status: 404, json: async () => { throw new Error('not json'); } }; return { ok: true, status: 200, json: async () => ({ kept: false, stand: b.names.filter((n) => stand.includes(n)) }) }; };
  const ctx = vm.createContext({ fetch: fetchStub, JSON, Array, Set, Math, showConfirmDialog: async (o) => { dialogs.push(o.message); return confirm; }, t: (k, p) => k.replace(/\{(\w+)\}/g, (_, x) => (p && p[x] != null ? p[x] : `{${x}}`)), fsErrorText: (d) => d.error, topsOf: PLAN.topsOf, planUpload: PLAN.planUpload, listNames: PLAN.listNames, CHECK_MAX: PLAN.CHECK_MAX, console });
  vm.runInContext(askCode(text) + '\nglobalThis.__ask = askUploadStands;', ctx);
  const list = files.map((n) => ({ name: n.split('/').pop(), _relPath: n.includes('/') ? n : '' }));
  const r = await ctx.__ask(list, { destDir: '/d', rel: (f) => f._relPath || f.name });
  return { r: r.error ? { error: r.error } : { sent: r.files.map((f) => f._relPath || f.name), overwrite: r.overwrite, skipped: r.skipped }, asks, dialogs: dialogs.length };
};
const SENDS_ANYWAY = anchored(ASK_SRC, "    if (!r || !r.ok || !d || !Array.isArray(d.stand)) return { error: (d && d.error && fsErrorText(d)) || t('the folder could not be checked — nothing was uploaded') };", "    if (!r || !r.ok || !d || !Array.isArray(d.stand)) d = { stand: [] };", 'a failed check read as «nothing stands»');
const k1 = await runAsk(ASK_SRC, { fail: 'throw' }), k2 = await runAsk(ASK_SRC, { fail: '404' }), k3 = await runAsk(ASK_SRC, {}), k4 = await runAsk(ASK_SRC, { stand: ['report.docx', 'proj'], confirm: false }), k5 = await runAsk(ASK_SRC, { stand: ['report.docx'], confirm: true });
const big = Array.from({ length: 2500 }, (_, i) => `f${i}.txt`); const k6 = await runAsk(ASK_SRC, { files: big });
const k1r = await runAsk(SENDS_ANYWAY, { fail: 'throw' });
ok(k1.r.error === 'the folder could not be checked — nothing was uploaded' && k1.dialogs === 0 && k2.r.error && k3.r.sent.length === 3 && k3.dialogs === 0 && k3.r.overwrite === false
  && JSON.stringify(k4.r) === JSON.stringify({ sent: ['new.txt'], overwrite: false, skipped: ['report.docx', 'proj'] }) && k4.dialogs === 1 && k5.r.overwrite === true && k5.r.sent.length === 3
  && JSON.stringify(k6.asks) === JSON.stringify([2000, 500]) && k6.r.sent.length === 2500 && k1r.r.sent && k1r.r.sent.length === 3,
  `⑬ the ask itself: a check that throws or answers a 404 page ⇒ «${k1.r.error}», nothing sent, no question; nothing standing ⇒ no question, every file; Cancel ⇒ «${(k4.r.skipped || []).join('», «')}» left out, «new.txt» sent; Overwrite ⇒ every file with the word; 2 500 names ⇒ checks of ${k6.asks.join(' + ')} — RED (a failed check read as «nothing stands»): ${k1r.r.sent && k1r.r.sent.length} files sent unasked`, JSON.stringify({ k1, k2: k2.r, k4: k4.r, k6: k6.asks }));

// ⑬b (主开发 r6992 (a) / (b) / (c), from the pictures): THE SHARED HALF of every «Overwrite?» — one name «exists», several «exist» (the
// upload's ask, a paste, a cut-paste: one wording); a paste the person's Cancel left out is said in the upload's own words, never a
// failure; the paste's folder sentence only for a folder (text pins: the explorer is not loaded in node)
{
  const wordsOf = (text) => { const ctx = vm.createContext({ t: (k, p) => k.replace(/\{(\w+)\}/g, (_, x) => (p && p[x] != null ? p[x] : `{${x}}`)), listNames: PLAN.listNames }); vm.runInContext(askCode(text) + '\nglobalThis.__sw = standsWords; globalThis.__np = notPastedWords;', ctx); return { one: ctx.__sw(['a.txt']), two: ctx.__sw(['a.txt', 'b.txt']), np: ctx.__np(['a.txt']) }; };
  const ALWAYS_MANY = anchored(ASK_SRC, "  return names.length === 1 ? t('{names} already exists here. Overwrite existing item(s)?', { names: listNames(names) }) : t('{names} already exist here. Overwrite existing item(s)?', { names: listNames(names) });", "  return t('{names} already exist here. Overwrite existing item(s)?', { names: listNames(names) });", 'one wording for one name and many');
  const w = wordsOf(ASK_SRC), wr = wordsOf(ALWAYS_MANY);
  const OPS_TEXT = src('src/lib/file-explorer-ops.js');
  ok(w.one === '«a.txt» already exists here. Overwrite existing item(s)?' && w.two === '«a.txt», «b.txt» already exist here. Overwrite existing item(s)?' && w.np === 'Not pasted (already here): «a.txt»' && wr.one.includes('already exist here')
    && OPS_TEXT.includes("if (!overwriteAll) { declined.push(dest.split('/').pop()); continue; }") && OPS_TEXT.includes("const declinedWords = declined.length ? notPastedWords(declined) : '';") && OPS_TEXT.includes("if (!failed && declined.length) showToast((done ? pastedWords + ' — ' : '') + declinedWords") && !OPS_TEXT.includes('if (!overwriteAll) { failed++; continue; }')   // stale-pins: kept (an absence check: a Cancel is no failure)
    && OPS_TEXT.includes("message: standsWords([dest.split('/').pop()]) + (folder ? (/^(zh|ja)/.test(resolveLang()) ? '' : ' ') + t('A folder is merged: files with the same name are replaced; every other file in it stays.') : '')") && OPS_TEXT.includes("const folder = (clip.dirs || []).includes(src);"),
    `⑬b one name: «${w.one}»; two: «${w.two}»; a paste's Cancel: «${w.np}» — RED (one wording for one and many): «${wr.one}»; (text pins) a paste's Cancel is left out and said, never counted a failure; one wording on every road, the folder sentence only for a folder`, { w, wr });
}

// ⑬c (主开发 r6999 / r7003): THE PASTE DOOR's WORDS name the folder it lands in — one item «Paste 1 item into «x»», several «Paste N
// items into «x»», a long name cut in the middle BY WHAT A PERSON SEES AS ONE CHARACTER (an emoji's pair, a flag never split); the row menus offer it after Cut (one
// row and several), only while the clipboard holds something (the window's menu: test-contributions). THE OFFER freezes the folder
// when the menu is drawn (the press pastes there — verify-r6 E1), offers nothing before a folder is shown (never «/») and nothing for
// a Cut back into its own folder. One item takes the singular (r7042 «Pasted 1 item»; the empty place's «Paste 1 item», a Copy's and
// a Cut's toast); a Copy or a Cut tells the bar (its ⋯ comes in the regular class)
{
  const intoOf = (text) => { const ctx = vm.createContext({ t: (k, p) => k.replace(/\{(\w+)\}/g, (_, x) => (p && p[x] != null ? p[x] : `{${x}}`)), listNames: PLAN.listNames }); vm.runInContext(askCode(text) + '\nglobalThis.__in = pasteIntoWords; globalThis.__mc = middleCut;', ctx); const long = 'a'.repeat(30) + '-the-middle-' + 'z'.repeat(30); return { one: ctx.__in(1, 'proj'), many: ctx.__in(3, 'proj'), long: ctx.__in(2, long), cut: ctx.__mc(long), emo: ctx.__mc('\u{1F4C1}'.repeat(40)), flag: ctx.__mc(FLAG.repeat(40)), onMachine: ctx.__in(1, 'proj', 'mac-studio'), manyOnMachine: ctx.__in(2, 'proj', 'mac-studio') }; };
  const FLAG = '\u{1F1EF}\u{1F1F5}';   // one flag: two code points, one character to a person
  const LONE = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;
  const NO_CUT = anchored(ASK_SRC, "  if (a.length <= max) return a.join('');", "  return a.join('');", 'a long name never cut');
  const A_LINE = "  const s = String(name || ''), a = typeof Intl !== 'undefined' && Intl.Segmenter ? Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s), (g) => g.segment) : Array.from(s);";
  const BY_UNITS = anchored(ASK_SRC, A_LINE, "  const s = String(name || ''), a = s.split('');", 'a name cut by UTF-16 units');
  const BY_POINTS = anchored(ASK_SRC, A_LINE, "  const s = String(name || ''), a = Array.from(s);", 'a name cut by code points');
  const p = intoOf(ASK_SRC), pr = intoOf(NO_CUT), pu = intoOf(BY_UNITS), pp = intoOf(BY_POINTS);
  ok(p.one === 'Paste 1 item into «proj»' && p.onMachine === 'Paste 1 item into «proj» on mac-studio' && p.manyOnMachine === 'Paste 2 items into «proj» on mac-studio' && p.many === 'Paste 3 items into «proj»' && p.cut.length === 32 && p.cut.includes('…') && p.cut.startsWith('aaaa') && p.cut.endsWith('zzzz') && p.long.includes(p.cut) && pr.cut.length > 32
    && Array.from(p.emo).length === 32 && !LONE.test(p.emo) && LONE.test(pu.emo) && p.flag === FLAG.repeat(16) + '…' + FLAG.repeat(15) && pp.flag !== p.flag,
    `⑬c one item: «${p.one}»; three: «${p.many}»; a long folder: «${p.long}» (cut to ${p.cut.length}); forty emoji cut to ${Array.from(p.emo).length} characters, no half pair; forty flags cut to 16 + 15 whole flags — RED: never cut (${pr.cut.length} characters); cut by UTF-16 units (a half pair: ${LONE.test(pu.emo)}); cut by code points (a flag split: ${pp.flag !== p.flag})`, { p, pr, pu, pp });
  const OPS2 = src('src/lib/file-explorer-ops.js');
  // the offer, as written: its method run over a stand-in explorer (its _here() the frozen snapshot)
  const methodOf = (text, sig) => { const i = text.indexOf('    ' + sig + ' {'); const j = i < 0 ? -1 : text.indexOf('\n  },', i); return i < 0 || j < 0 ? '' : text.slice(i + 4, j + 4); };
  const DONE13 = new WeakSet();   // r7421 (4): the module's own set of Cuts already moved, handed to the method's context
  const offerOf = (text) => { const m = methodOf(text, 'pasteOffer()'); return m ? vm.runInContext('(function ' + m + ')', vm.createContext({ pasteIntoWords: (n, f, mc) => `${n}@${f}${mc ? '@' + mc : ''}`, CUT_DONE: DONE13 })) : null; };
  const FE = src('src/lib/file-explorer.js'), hereAt = FE.indexOf('  _here() {');
  const realHere = hereAt < 0 ? null : vm.runInContext('(function ' + FE.slice(hereAt + 2, FE.indexOf('\n  }\n', hereAt) + 4) + ')', vm.createContext({}));   // the explorer's OWN snapshot (its path join), never a copy
  const ex = (o) => ({ app: { _fileClipboard: o.clip }, currentPath: o.at, _host: o.host || '', _here: realHere, items: o.items || [], _hostNames: o.names || {} });
  const movedCut = { op: 'cut', paths: ['/w/x/a.txt'], host: '' }; DONE13.add(movedCut);
  const scenes = (fn) => { const call = (o) => (fn ? fn.call(ex(o)) : 'absent'); return {
    copy: call({ clip: { op: 'copy', paths: ['/w/a.txt', '/w/b.txt'], host: '' }, at: '/w/proj' }),
    none: call({ clip: null, at: '/w/proj' }),
    unshown: call({ clip: { op: 'copy', paths: ['/w/a.txt'], host: '' }, at: '' }),
    cutHome: call({ clip: { op: 'cut', paths: ['/w/proj/a.txt', '/w/proj/b.txt'], host: '' }, at: '/w/proj' }),
    cutElse: call({ clip: { op: 'cut', paths: ['/w/proj/a.txt'], host: '' }, at: '/w/other' }),
    cutOtherHost: call({ clip: { op: 'cut', paths: ['/w/proj/a.txt'], host: 'h1' }, at: '/w/proj' }),
    copyHome: call({ clip: { op: 'copy', paths: ['/w/proj/a.txt'], host: '' }, at: '/w/proj' }),
    root: call({ clip: { op: 'copy', paths: ['/w/a.txt'], host: '' }, at: '/' }),
    cutPartHome: call({ clip: { op: 'cut', paths: ['/w/proj/a.txt', '/w/other/b.txt', '/w/other/c.txt'], host: '' }, at: '/w/proj' }),   // r7421 (4): what will move
    remote: call({ clip: { op: 'copy', paths: ['/w/a.txt'], host: '' }, at: '/w/proj', host: 'h1', names: { h1: 'mac-studio' } }),   // r7421 (3): another machine's folder
    named: call({ clip: { op: 'copy', paths: ['/w/a.txt'], host: '' }, at: '/w/proj', items: [{ name: 'a.txt' }, { name: 'a (copy).txt' }] }),   // r7421 (2): the folder's names kept
    movedAway: call({ clip: movedCut, at: '/w/proj' }),   // r7421 (4): already moved by another door
  }; };
  const o = scenes(offerOf(OPS2));
  const NO_SHOWN = anchored(OPS2, /    if \(!this\.currentPath[^\n]*\) return null;[^\n]*\n/, '', 'a window with no folder shown offers one');
  const NO_CUTHOME = anchored(OPS2, '    if (!moves) return null;\n', '', 'a Cut offered back into its own folder');
  const r1 = scenes(offerOf(NO_SHOWN)), r2 = scenes(offerOf(NO_CUTHOME));
  const L = (x) => (x && x.label) || x;
  ok(!!realHere && L(o.copy) === '2@proj' && Object.isFrozen(o.copy.here) && o.copy.here.dir === '/w/proj' && o.copy.clip && o.copy.clip.paths.length === 2 && o.none === null && o.unshown === null && o.cutHome === null && L(o.cutElse) === '1@other' && L(o.cutOtherHost) === '1@proj' && L(o.copyHome) === '1@proj' && L(o.root) === '1@/'
    && L(r1.unshown) === '1@/' && L(r2.cutHome) === '0@proj'
    && L(o.cutPartHome) === '2@proj' && L(o.remote) === '1@proj@mac-studio' && o.named && Object.isFrozen(o.named.here) && JSON.stringify(o.named.here.names) === JSON.stringify(['a.txt', 'a (copy).txt']) && Object.isFrozen(o.named.here.names) && o.movedAway === null && o.cutPartHome.n === 2
    && OPS2.includes('    const offer = this.pasteOffer();   // r7421 (4): the empty place reads the same offer') && OPS2.includes("action: () => this._paste(offer.here, offer.clip) });"),
    `⑬c the offer: a copy of two into proj → «${L(o.copy)}», its folder and its clipboard frozen (${o.copy && Object.isFrozen(o.copy.here)}, ${o.copy && o.copy.clip && o.copy.clip.paths.length} items); no clipboard → ${o.none}; no folder shown yet → ${o.unshown}; a Cut back into its own folder → ${o.cutHome} (elsewhere «${L(o.cutElse)}», from another machine «${L(o.cutOtherHost)}», a Copy there «${L(o.copyHome)}»); the root «${L(o.root)}» — RED: without the shown-folder line a failed window offers «${L(r1.unshown)}»; without the Cut line its own folder is offered («${L(r2.cutHome)}») — r7421: a Cut partly home says what will move («${L(o.cutPartHome)}»); another machine's folder names it («${L(o.remote)}»); the folder's names kept with the offer, frozen; a Cut another door already moved is not offered (${o.movedAway})`, { o, r1, r2 });
  const TB = src('src/lib/trailing-bar.js');
  const at = (k) => OPS2.indexOf(k);
  ok(OPS2.includes("    if (!clip || !Array.isArray(clip.paths) || !clip.paths.length) return null;")
    && OPS2.includes("if (pasteOne) items.push({ label: pasteOne.label, action: () => this._paste(pasteOne.here, pasteOne.clip) });") && OPS2.includes("if (pasteMulti) items.push({ label: pasteMulti.label, action: () => this._paste(pasteMulti.here, pasteMulti.clip) });")
    && at("if (pasteOne) items.push(") > at("items.push({ label: t('Cut'), action: () => this._clipboardSet('cut'") && at("if (pasteOne) items.push(") - at("items.push({ label: t('Cut'), action: () => this._clipboardSet('cut'") < 400
    && at("if (pasteMulti) items.push(") > at("items.push({ label: t('Cut ({n})', { n: sel.length }), action: () => this._clipboardSet('cut'") && at("if (pasteMulti) items.push(") - at("items.push({ label: t('Cut ({n})', { n: sel.length }), action: () => this._clipboardSet('cut'") < 400
    && OPS2.includes("    const here = at && typeof at.path === 'function' ? at : this._here();") && OPS2.includes("    const clip = clipAt && Array.isArray(clipAt.paths) ? clipAt : this.app._fileClipboard;")
    && OPS2.includes("    if (!here.dir) { showToast(t('Nothing was pasted: this window shows no folder yet'), { type: 'error' }); return; }")
    && OPS2.includes("if (nextClip !== clip && this.app._fileClipboard === clip) { this.app._fileClipboard = nextClip; if (nextClip) this._applySelectionClasses?.(); clipboardMoved(); }")
    && OPS2.includes("const pastedWords = done === 1 ? t('Pasted 1 item') : t('Pasted {n} items', { n: done });")
    && OPS2.includes("label: offer.n === 1 ? t('Paste 1 item') : t('Paste {n} items', { n: offer.n })")
    && OPS2.includes("(paths.length === 1 ? t('Cut 1 item') : t('Cut {n} items', { n: paths.length }))") && OPS2.includes("(paths.length === 1 ? t('Copied 1 item') : t('Copied {n} items', { n: paths.length }))")
    && OPS2.includes("new CustomEvent('vs-file-clipboard')") && OPS2.split('clipboardMoved();').length - 1 === 2 && TB.includes("window.addEventListener('vs-file-clipboard', () => update());"),
    '⑬c (text pins) the row menus offer it right after Cut and Cut (n), only with a clipboard, and paste the offer\'s frozen folder and clipboard; no door pastes before a folder is shown (said, never the root); a Cut\'s end clears only its own clipboard; one item takes the singular (Pasted / the empty place\'s Paste / Copied / Cut); a Copy and a Cut\'s paste tell the bar');
  ok(['Paste {n} items into «{folder}»', 'Paste 1 item into «{folder}»', 'Pasted 1 item', 'Paste 1 item', 'Copied 1 item', 'Cut 1 item', 'Nothing was pasted: this window shows no folder yet'].every((k) => [src('src/lib/i18n-zh.js'), src('src/lib/i18n-ja.js')].every((d) => CJK.test(valueOf(d, k)) && (!k.includes('{folder}') || valueOf(d, k).includes('{folder}')))), '⑬c the paste door\'s words in zh and ja');
}

console.log('⑭ the explorer\'s retry arithmetic');
const NAMES = ['one.txt', 'two.txt', 'three.txt', 'four.txt'];
const cases = [
  [null, { from: 0, landed: 0, refused: null, answered: false }],
  [{ landed: [{ name: 'one.txt' }], landedOf: 4, code: 'upload_target_stands', error: 'stands' }, { from: 2, landed: 1, refused: 'two.txt', answered: true }],
  [{ code: 'upload_target_stands', error: 'stands' }, { from: 1, landed: 0, refused: 'one.txt', answered: true }],
  [{ landed: [{ name: 'one.txt' }, { name: 'two.txt' }], landedOf: 4, code: 'no-worker', error: 'x' }, { from: 2, landed: 2, refused: null, answered: true }],
  [{ landed: [{ name: 'one.txt' }], landedOf: 9, code: 'upload_target_stands', error: 'stands' }, { from: 0, landed: 0, refused: null, answered: true }],
];
const judge = (fn) => cases.every(([d, want]) => { const g = fn(4, d, NAMES); return g.from === want.from && g.landed.length === want.landed && (g.refused ? g.refused.name : null) === want.refused && g.answered === want.answered; });
const PLAN_SRC = src('src/upload-plan.js');
const planCopy = (text, tag) => require(MC.write('src/upload-plan.js', text, tag)).retryAfter;
const OFF_BY_ONE = planCopy(anchored(PLAN_SRC, "  return { answered, landed, refused, from: landed.length + (refused ? 1 : 0) };", "  return { answered, landed, refused, from: landed.length + 1 };", 'the next file always skipped'), 'retry-skip');
const WRONG_NAME = planCopy(anchored(PLAN_SRC, "    ? { name: (names || [])[landed.length], error: d.error, code: d.code, params: d.params } : null;", "    ? { name: (names || [])[landed.length + 1], error: d.error, code: d.code, params: d.params } : null;", 'the refused name one further'), 'retry-name');
ok(judge(PLAN.retryAfter) && !judge(OFF_BY_ONE) && !judge(WRONG_NAME),
  '⑭ the explorer\'s retry from the hub\'s answer, run for real: no answer ⇒ every file again; 1 landed + «two.txt» refused by name ⇒ from file 3; refused at file 1 ⇒ from file 2; 2 landed, another refusal ⇒ from file 3; a count of another request ⇒ every file — REDs (an index off by one): a file dropped silently, the wrong name said refused');

console.log('⑮ the check when the other machine\'s probe answers short');
const RFS_REL = 'src/remote-fs.js';
const realMachine = (Cls, answer) => { const m = new Cls({ get: () => ({ id: 'm1', name: 'm1', transport: 'ssh' }), dataPlaneOn: () => false }); m._run = async () => Buffer.from(answer); return m; };
const RFS = require(path.join(REPO, RFS_REL)).RemoteFs || require(path.join(REPO, RFS_REL));
const UNCOUNTED = require(MC.write(RFS_REL, anchored(src(RFS_REL), "      if (ans.length !== part.length || ans.some((x) => x !== '0' && x !== '1')) throw new Error(", "      if (false) throw new Error(", 'the answer\'s count unchecked'), 'uncounted'));
const shortCheck = async (Cls) => { const m = realMachine(Cls.RemoteFs || Cls, 'banner\nstands-start\n1\nstands-end\n'); const res = await check(LIVE.check, W, { destDir: '/work', names: ['a.txt', 'b.txt'] }, { host: 'm1', remote: m }); return { code: res.code, stand: res.body && res.body.stand }; };
const s15 = await shortCheck(RFS), s15r = await shortCheck(UNCOUNTED);
ok(s15.code === 400 && !Array.isArray(s15.stand) && s15r.code === 200 && Array.isArray(s15r.stand) && s15r.stand.length < 2,
  `⑮ two names asked, ONE answer back (a banner before the marks): the check refused (${s15.code}) — the page sends nothing — RED (the count unchecked): answered ${s15r.code} with «${(s15r.stand || []).join('», «')}», the unanswered name read as free`, JSON.stringify({ s15, s15r }));

console.log('⑯ a paste or a move onto a dangling link\'s name');
// re-pointed by lane bl-scratch (B-e0df round 3's cure, 主开发 r7147): the copy's and the move's catches now differ (the kind conflict's
// code; the move's deadline words) — the release's catch restored in each, by its own anchor
const FOLLOWS = routesOf(require(MC.write(FILES_REL, anchored(anchored(src(FILES_REL),
  "    if (!overwrite && (await sfs(req).call('standing', { paths: [d] })).stands[0]) return res.status(409).json({ error: 'exists', dest: d });",
  "    if (!overwrite && (await sfs(req).call('exists', { path: d })).exists) return res.status(409).json({ error: 'exists', dest: d });", 'the release\'s test, following the link', { count: 2 }),
  "  } catch (e) {\n    if (!overwrite && e && e.code === 'EEXIST') return res.status(409).json({ error: 'exists', dest: d });\n",
  "  } catch (e) {\n", 'the release\'s catch, the copy and the move (主开发 r7823: both catches open alike now — the defect whole on both)', { count: 2 }), 'follows')));   // the REDs restore the release's catch
const dangling = async (R, which) => { const d = scene(), a = path.join(d, 'up', 'a.txt'), b = path.join(d, 'dest', 'b.txt'); fs.writeFileSync(a, 'A\n'); fs.symlinkSync('nowhere', b); const res = answer(); await R[which]({ body: { src: a, dest: b, overwrite: false }, query: {}, headers: {}, socket: {}, app: { locals: locals(W) } }, res); let link = null; try { link = fs.readlinkSync(b); } catch { } return { code: res.code, error: res.body && res.body.error, link }; };
const c16 = await dangling(LIVE, 'copy'), m16 = await dangling(LIVE, 'move'), c16r = await dangling(FOLLOWS, 'copy');
ok(c16.code === 409 && c16.error === 'exists' && c16.link === 'nowhere' && m16.code === 409 && m16.error === 'exists' && m16.link === 'nowhere' && c16r.code === 400 && /EEXIST/.test(String(c16r.error)),
  `⑯ a paste (copy) and a move onto «b.txt», a link to nothing: the 409 the page asks its «Overwrite?» from, the link kept — RED (the release's test, following the link): ${c16r.code} «${String(c16r.error).slice(0, 40)}…», raw words and no question`, JSON.stringify({ c16, m16, c16r }));

console.log('⑰ a folder moved with Overwrite onto a dangling link\'s name');
const MOVE_FOLLOWS = require(MC.write(WORKER_REL, anchored(src(WORKER_REL), "    if (overwrite) { try { fs.lstatSync(dest); held = true; } catch (e) { if (!e || e.code !== 'ENOENT') throw e; } }", "    if (overwrite && fs.existsSync(dest)) held = true;", 'a test following the link'), 'move-follows'));
const moveOverLink = async (Wx) => { const d = scene(), a = path.join(d, 'up', 'proj'), b = path.join(d, 'dest', 'proj'); fs.mkdirSync(a); fs.writeFileSync(path.join(a, 'x.txt'), 'X\n'); fs.symlinkSync('nowhere', b); const res = answer(); await LIVE.move({ body: { src: a, dest: b, overwrite: true }, query: {}, headers: {}, socket: {}, app: { locals: locals(Wx) } }, res); let isLink = false; try { isLink = fs.lstatSync(b).isSymbolicLink(); } catch { } return { code: res.code, error: res.body && res.body.error, x: read(path.join(b, 'x.txt')), isLink }; };
const f17 = await moveOverLink(W), f17r = await moveOverLink(MOVE_FOLLOWS);
ok(f17.code === 200 && f17.x === 'X\n' && !f17.isLink && f17r.code === 400 && f17r.isLink,
  `⑰ «proj» (a folder) moved with Overwrite onto «proj», a link to nothing: the move-over road — the link set aside, the folder in its place (${f17.code}) — RED (a test following the link): a plain rename, ${f17r.code} «${String(f17r.error).slice(0, 40)}…», the link kept`, JSON.stringify({ f17, f17r }));

console.log('⑱ Overwrite onto a link to a file outside the folder');
const THROUGH = require(MC.write(WORKER_REL, anchored(src(WORKER_REL), "      else stageCopy(s, d, tag);", "      else fs.copyFileSync(s, d);", 'a copy that writes through the link'), 'through'));
const outside = async (Wx) => { const d = scene(), out = path.join(d, 'outside.txt'), b = path.join(d, 'dest', 'b.txt'); fs.writeFileSync(out, 'OUTSIDE, untouched\n'); fs.symlinkSync(out, b); const res = await upload(LIVE.upload, Wx, d, [['b.txt', 'the upload\n']], { overwrite: true }); let isLink = false; try { isLink = fs.lstatSync(b).isSymbolicLink(); } catch { } return { code: res.code, out: read(out), b: read(b), isLink }; };
const f18 = await outside(W), f18r = await outside(THROUGH);
ok(f18.code === 200 && f18.out === 'OUTSIDE, untouched\n' && !f18.isLink && f18.b === 'the upload\n' && f18r.out === 'the upload\n',
  `⑱ «b.txt», a link to a file OUTSIDE the folder, uploaded over with the word: the link itself replaced by the upload, the outside file untouched — RED (a copy that writes through the link): the outside file overwritten`, JSON.stringify({ f18, f18r }));

console.log('⑲ the Windows agent\'s batch of 8');
const RFS_CLS = require(path.join(REPO, 'src/remote-fs.js')).RemoteFs;
const ARRIVAL = require(MC.write('src/remote-fs.js', anchored(src('src/remote-fs.js'), "const got = await Promise.all(part.map(one)); got.forEach((v, j) => { out[i + j] = v; });", "const got = []; await Promise.all(part.map(async (p) => { got.push(await one(p)); })); got.forEach((v, j) => { out[i + j] = v; });", 'answers kept in arrival order'), 'arrival')).RemoteFs;
const winRun = async (Cls, { failOn = null } = {}) => {
  const m = new Cls({ get: () => ({ id: 'm1', name: 'm1', transport: 'ssh' }), dataPlaneOn: () => false });
  const stands = new Set(['C:/w/a.txt', 'C:/w/c.txt', 'C:/w/j.txt']);
  const names = 'abcdefghij'.split('').map((x) => `C:/w/${x}.txt`);
  const win = { status: () => ({ info: { platform: 'win32', capabilities: ['fs-portable'] } }), fsStat: async (p) => { const i = names.indexOf(p); await new Promise((r) => setTimeout(r, (10 - i) * 3)); if (p === failOn) throw new Error('EIO: the device could not read it'); if (!stands.has(p)) throw new Error(`ENOENT: no such file or directory, stat '${p}'`); return { stat: {} }; } };
  m._win = async () => win;
  try { return { flags: await m.standsMany('m1', names) }; } catch (e) { return { threw: String(e && e.message) }; }
};
const w19 = await winRun(RFS_CLS), w19e = await winRun(RFS_CLS, { failOn: 'C:/w/e.txt' }), w19r = await winRun(ARRIVAL);
const want19 = [true, false, true, false, false, false, false, false, false, true];
ok(JSON.stringify(w19.flags) === JSON.stringify(want19) && /EIO/.test(String(w19e.threw)) && JSON.stringify(w19r.flags) !== JSON.stringify(want19),
  `⑲ ten names asked 8 at a time, each answer arriving LATER the earlier it was asked: every answer in its own name's place (a, c, j stand); a stat that errors refuses the whole check (thrown: «${String(w19e.threw).slice(0, 40)}») — RED (answers kept in arrival order): ${JSON.stringify(w19r.flags)}`, JSON.stringify({ w19, w19e, w19r }));

console.log('⑳ the path bar a person types in (r7420 (3))');
{
  const FE20 = src('src/lib/file-explorer.js');
  const drawOf = (text) => { const i = text.indexOf('  _drawPath(p, attended = false) {'); const j = i < 0 ? -1 : text.indexOf('\n  }\n', i); return i < 0 || j < 0 ? null : (doc) => vm.runInContext('(function ' + text.slice(i + 2, j + 4) + ')', vm.createContext({ document: doc })); };
  // a stand-in explorer over the field's own state: where the folder is, what the field holds, whether it holds the focus
  const land = (draw, { at, value, drawn, focused, to, committed = false, attended = false }) => {
    const pathInput = { value }; const doc = { activeElement: focused ? pathInput : null };
    const fn = draw(doc); const ex = { currentPath: at, pathInput, _pathDrawn: drawn, _pathCommitted: committed };
    fn.call(ex, to, attended); return pathInput.value;
  };
  const scenes20 = (draw) => draw ? {
    typingFocused: land(draw, { at: '/w', value: 'payments', drawn: '/w', focused: true, to: '/w' }),        // a copy's refresh lands while the person types
    typedLeft: land(draw, { at: '/w', value: 'paym', drawn: '/w', focused: false, to: '/w' }),              // the person's text stands, the field left
    focusedSame: land(draw, { at: '/w', value: '/w', drawn: '/w', focused: true, to: '/w' }),               // focused, nothing typed: nothing to wipe
    idle: land(draw, { at: '/w', value: '/w/old', drawn: '/w/old', focused: false, to: '/w' }),             // no person's text: the landing draws
    ownEnter: land(draw, { at: '/w', value: 'payments', drawn: '/w', focused: true, to: '/w/payments' }),   // the person's own Enter lands elsewhere: drawn
    first: land(draw, { at: null, value: '', drawn: '', focused: false, to: '/w' }),                        // the window's first folder
    committed: land(draw, { at: '/w', value: 'payments', drawn: '/w', focused: true, to: '/w', committed: true }),   // the person pressed Enter (a newer refresh superseded its listing): the bar says the list
    ownRefresh: land(draw, { at: '/w', value: '/w/paym', drawn: '/w', focused: false, to: '/w', attended: true }),   // the person's own ↻ heals a stale bar
  } : null;
  const g20 = scenes20(drawOf(FE20));
  const RELEASE20 = anchored(FE20, "    if (!typing) { this.pathInput.value = p; this._pathDrawn = p; this._pathCommitted = false; }", "    { this.pathInput.value = p; this._pathDrawn = p; this._pathCommitted = false; }", 'the release: every landing draws the path bar');
  const r20 = scenes20(drawOf(RELEASE20));
  ok(!!g20 && FE20.includes('      this._drawPath(data.path, attended); this.currentPath = data.path; this.items = data.items;')
    && FE20.includes("      onCommit: (info) => { this._pathCommitted = true; ") && FE20.includes("    this.pathInput.addEventListener('input', () => { this._pathCommitted = false; });")
    && g20.typingFocused === 'payments' && g20.typedLeft === 'paym' && g20.focusedSame === '/w' && g20.idle === '/w' && g20.ownEnter === '/w/payments' && g20.first === '/w' && g20.committed === '/w' && g20.ownRefresh === '/w'
    && !!r20 && r20.typingFocused === '/w' && r20.typedLeft === '/w',
    `⑳ a refresh of the folder on show never writes into the path bar a person types in (focused: «${g20 && g20.typingFocused}»; left with their text: «${g20 && g20.typedLeft}»); no person's text ⇒ drawn; the person's own Enter elsewhere ⇒ drawn («${g20 && g20.ownEnter}»); text the person COMMITTED ⇒ drawn («${g20 && g20.committed}»), the person's own ↻ heals a stale bar («${g20 && g20.ownRefresh}»); every landing goes through it — RED (the release's landing, a copy): the typed path wiped («${r20 && r20.typingFocused}»)`, { g20, r20 });
}

console.log('㉑ the paste run for real (r7421)');
{
  const OPS21 = src('src/lib/file-explorer-ops.js'), FE21 = src('src/lib/file-explorer.js');
  const objMethod = (text, sig) => { const i = text.indexOf('    ' + sig + ' {'); const j = i < 0 ? -1 : text.indexOf('\n  },', i); return i < 0 || j < 0 ? null : text.slice(i + 4, j + 4); };
  const tw = (k, p) => k.replace(/\{(\w+)\}/g, (_, x) => (p && p[x] != null ? p[x] : `{${x}}`));
  // the pick form (主开发 r8132): _paste asks round 3's PURE clipAfterPaste for the clipboard after it (r7823 (3), r7975) — its own text, run here
  const CAP21 = vm.runInNewContext('(' + (OPS21.match(/\nexport function clipAfterPaste\([\s\S]*?\n\}\n/) || [''])[0].trim().replace(/^export /, '') + ')');
  // one run of _paste: the stand-in explorer, a scripted fetch (each answer a function of the body), what it said and asked
  const runPaste = async (text, { clipNow, at, clip, answers = [], done = new WeakSet(), items = [], currentPath = '/w/other', confirm = false }) => {
    const m = objMethod(text, 'async _paste(at = null, clipAt = null)'), u = objMethod(text, '_uniqueName(base, here = null)');
    if (!m || !u) return null;
    const posted = [], toasts = [], asked = []; let moved = 0, refreshes = 0, n = 0;
    const fetch = async (url, o) => { const body = JSON.parse(o.body); posted.push(body.dest); const a = answers[Math.min(n++, answers.length - 1)] || { status: 200, json: {} }; return { ok: a.status === 200, status: a.status, json: async () => a.json || {} }; };
    const ctx = vm.createContext({ fetch, t: tw, showToast: (msg) => toasts.push(msg), showConfirmDialog: async (o) => { asked.push(o.message); return confirm; }, standsWords: (ns) => `STANDS:${ns.join(',')}`, notPastedWords: (ns) => `NOT:${ns.join(',')}`, fsErrorText: (d) => d.error, fsNoteText: (x) => String(x), clipboardMoved: () => { moved++; }, clipAfterPaste: CAP21, CUT_DONE: done, resolveLang: () => 'en', JSON });
    const paste = vm.runInContext('(async function ' + m.slice('async '.length) + ')', ctx), uniq = vm.runInContext('(function ' + u + ')', ctx);
    const ex = { app: { _fileClipboard: clipNow }, items, currentPath, _here: () => at, _acts: () => at, _trackTransferOp: async () => ({ ok: true }), refresh: () => { refreshes++; }, _uniqueName: uniq };
    await paste.call(ex, at, clip);
    return { posted, toasts, asked, moved, refreshes, clipAfter: ex.app._fileClipboard, done };
  };
  const hereOf = (dir, names) => Object.freeze({ dir, host: '', hp: '', hb: (o = {}) => o, path: (nm) => dir + '/' + nm, ...(names ? { names: Object.freeze(names) } : {}) });
  // (a) a Copy made while a Cut's paste runs stays
  const CUTA = { op: 'cut', paths: ['/w/a/x.txt'], host: '' }, COPYA = { op: 'copy', paths: ['/w/a/y.txt'], host: '' };
  // the Copy is made DURING the send: the stand-in's clipboard is replaced while the fetch waits
  const runA = async (text) => { const m0 = objMethod(text, 'async _paste(at = null, clipAt = null)'); if (!m0) return null;
    const done = new WeakSet(); let ex = null;
    const ctx = vm.createContext({ fetch: async () => { ex.app._fileClipboard = COPYA; return { ok: true, status: 200, json: async () => ({}) }; }, t: tw, showToast: () => { }, showConfirmDialog: async () => false, standsWords: (ns) => ns.join(), notPastedWords: (ns) => ns.join(), fsErrorText: (d) => d.error, fsNoteText: String, clipboardMoved: () => { }, clipAfterPaste: CAP21, CUT_DONE: done, resolveLang: () => 'en', JSON });
    const paste = vm.runInContext('(async function ' + m0.slice('async '.length) + ')', ctx);
    ex = { app: { _fileClipboard: CUTA }, items: [], currentPath: '/w/b', _here: () => hereOf('/w/b'), _acts: () => hereOf('/w/b'), _trackTransferOp: async () => ({ ok: true }), refresh: () => { }, _uniqueName: () => '' };
    await paste.call(ex, hereOf('/w/b'), CUTA);
    return { kept: ex.app._fileClipboard === COPYA, cleared: ex.app._fileClipboard === null, done: done.has(CUTA) }; };
  const a21 = await runA(OPS21);
  const a21r = await runA(anchored(OPS21, "    if (nextClip !== clip && this.app._fileClipboard === clip) {", "    if (nextClip !== clip) {", 'the release-era guard cut: any clipboard cleared'));
  ok(!!a21 && a21.kept && a21.done && !!a21r && a21r.cleared,
    `㉑a a Copy made while a Cut's paste runs STAYS on the clipboard (the Cut marked moved) — RED (the guard cut, a copy): the Copy lost`, { a21, a21r });
  // (b) a Cut another door already moved: said, nothing sent
  const CUTB = { op: 'cut', paths: ['/w/a/z.txt'], host: '' }, doneB = new WeakSet([CUTB]);
  const b21 = await runPaste(OPS21, { clipNow: null, at: hereOf('/w/b'), clip: CUTB, done: doneB, answers: [{ status: 404, json: { error: 'no longer there' } }] });
  const b21r = await runPaste(anchored(OPS21, "    if (clip.op === 'cut' && CUT_DONE.has(clip)) { showToast(t('Nothing was pasted: these items were already moved')); return; }", '', 'the release: no such line'), { clipNow: null, at: hereOf('/w/b'), clip: CUTB, done: new WeakSet([CUTB]), answers: [{ status: 404, json: { error: 'no longer there' } }] });
  ok(!!b21 && b21.posted.length === 0 && b21.toasts.length === 1 && b21.toasts[0] === 'Nothing was pasted: these items were already moved' && b21.refreshes === 0 && !!b21r && b21r.posted.length === 1 && /failed/.test(b21r.toasts.join()),
    `㉑b a Cut another door already moved, pressed from an offer drawn before: «${b21 && b21.toasts[0]}», nothing sent — RED (the release, a copy): sent again, «${b21r && b21r.toasts[0]}»`, { b21, b21r });
  // (b2) a Cut that moved only PART of its items is not marked moved (its other items are still where they were)
  const CUTP = { op: 'cut', paths: ['/w/a/p1.txt', '/w/a/p2.txt'], host: '' };
  const runPart = (text) => runPaste(text, { clipNow: CUTP, at: hereOf('/w/b'), clip: CUTP, answers: [{ status: 200, json: {} }, { status: 404, json: { error: 'no longer there' } }] });
  const p21 = await runPart(OPS21), p21r = await runPart(anchored(OPS21, "    if (clip.op === 'cut' && done && !failed && !declined.length && !cancelled) CUT_DONE.add(clip);", "    if (clip.op === 'cut' && done) CUT_DONE.add(clip);", 'any moved item marks the Cut'));   // stale-pins: kept (the red restores the follow's first line)
  ok(!!p21 && !p21.done.has(CUTP) && p21.posted.length === 2 && !!p21r && p21r.done.has(CUTP),
    `㉑b2 a Cut that moved one item of two (the other failed) is NOT marked moved — an offer drawn before still pastes, never «already moved» — RED (any moved item marks it, a copy): marked`, { p21: p21 && p21.toasts, p21r: p21r && p21r.toasts });
  // (c) a copy into its own folder, the window moved since the draw: the name from the OFFER's names; the question names THAT file
  const COPYC = { op: 'copy', paths: ['/w/p/x.txt'], host: '' };
  const hereC = hereOf('/w/p', ['x.txt', 'x (copy).txt']);
  const runC = (text) => runPaste(text, { clipNow: COPYC, at: hereC, clip: COPYC, items: [{ name: 'q.txt' }], currentPath: '/w/other', answers: [{ status: 409, json: {} }], confirm: false });
  const c21 = await runC(OPS21);
  const c21n = await runC(anchored(OPS21, "    const names = new Set(here && Array.isArray(here.names) ? here.names : (this.items || []).map(i => i.name));", '    const names = new Set(this.items.map(i => i.name));', 'the release: the live listing\'s names'));   // stale-pins: kept (the red restores the release's line)
  const c21q = await runC(anchored(OPS21, "message: standsWords([dest.split('/').pop()])", 'message: standsWords([base])', 'the release: the question names the source'));   // stale-pins: kept (the red restores the release's line)
  ok(!!c21 && c21.posted[0] === '/w/p/x (copy 2).txt' && c21.asked[0] && c21.asked[0].startsWith('STANDS:x (copy 2).txt') && JSON.stringify(c21.toasts) === JSON.stringify(['NOT:x (copy 2).txt'])
    && !!c21n && c21n.posted[0] === '/w/p/x (copy).txt' && !!c21q && c21q.asked[0] && c21q.asked[0].startsWith('STANDS:x.txt'),
    `㉑c a copy into its OWN frozen folder after the window moved: its name from the offer's names (${c21 && c21.posted[0]}), the question names THAT file (${c21 && c21.asked[0]}), a Cancel left it out and says THAT name (${c21 && c21.toasts[0]}) — REDs (copies): the live listing's name collides (${c21n && c21n.posted[0]}); the question names the source (${c21q && c21q.asked[0]})`, { c21, c21n, c21q });
  // (d) a Copy tells the bar (its ⋯ judges again: trailing-bar.js listens)
  const cs = objMethod(OPS21, (OPS21.match(/_clipboardSet\([^{]*\)(?= \{\n)/) || [''])[0]);
  let told = 0; const exD = { _selection: new Set(['a.txt']), currentPath: '/w', items: [], app: { _fileClipboard: null }, _host: '', _applySelectionClasses: () => { }, _acts: () => hereOf('/w', []) };
  if (cs) vm.runInContext('(function ' + cs + ')', vm.createContext({ clipboardMoved: () => { told++; }, showToast: () => { }, t: tw })).call(exD, 'copy');
  ok(!!cs && told === 1 && exD.app._fileClipboard && exD.app._fileClipboard.op === 'copy', `㉑d a Copy tells the bar once (${told}) — the bar's ⋯ judges again at once`, { told });
  // (e) a closed window's refresh lists nothing
  const refreshOf = (text) => { const i = text.indexOf('  refresh({ attended = false } = {}) {'); if (i < 0) return null; const line = text.slice(i, text.indexOf('\n', i)); return vm.runInContext('(function ' + line.slice(2, line.lastIndexOf('}') + 1) + ')', vm.createContext({})); };
  const navs = (fn, disposed) => { let n = 0; fn.call({ _disposed: disposed, currentPath: '/w', navigate: () => { n++; } }); return n; };
  const rf = refreshOf(FE21), rfr = refreshOf(anchored(FE21, '  refresh({ attended = false } = {}) { if (this._disposed) return; ', '  refresh({ attended = false } = {}) { ', 'the release refresh'));
  ok(!!rf && navs(rf, true) === 0 && navs(rf, false) === 1 && FE21.includes('  dispose() {\n    this._disposed = true;') && !!rfr && navs(rfr, true) === 1,
    `㉑e a press (or a ring) that ends after its window closed refreshes nothing that is gone (closed: ${rf && navs(rf, true)} listings; open: ${rf && navs(rf, false)}) — RED (the release's refresh, a copy): ${rfr && navs(rfr, true)}`);
}

try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { }
report();
