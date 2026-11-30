#!/usr/bin/env node
// A RENAME NEVER TAKES A NAME WHERE ANOTHER ENTRY STANDS (B-32f1, 主开发 r6518, lane nl-mounts) — the LOCAL road of POST /api/rename
// (src/routes/files.js) through the worker's own op (src/safe-fs-worker.js renameEntry), judged where the rename runs; refused by the
// other machine's road's own word (rename_target_stands, B-6821) and the page's same sentence. Every leg drives the REAL route
// handler with a pool that runs the worker's REAL ops in this process (runOp); each red is the release's road in a copy.
//  ① a file onto a standing file: refused by name, BOTH files' bytes unchanged — RED (the release's road): the standing file replaced
//  ② a folder onto an EMPTY folder: refused, both stand — RED: the empty folder replaced
//  ③ the same entry under another case on a case-blind disk (a stand-in: a second name of the SAME inode): allowed — RED (a copy
//     with no exception): refused
//  ④ a free name: renamed as before (its bytes under the new name, the old name gone)
//  ⑤ THE WINDOWS, each in a copy with the test cut out: a FILE is still refused — link(2) itself refuses a name that stands (no
//     window); a FOLDER shows the one window left: an EMPTY folder in its way is replaced by rename(2)
//  ⑥ the page's sentence for the code, in en, zh and ja (the same as the other machine's road)
//  ③b ANOTHER file under another case (this disk tells case apart): refused — RED: the release replaced it
//  ⑦ a disk that makes no hard link: a standing name still refused, a free one renamed
//  ⑧ the old name that cannot go: the new name taken back; gone already: the new name, its only name, kept — RED: the first
//     form's cleanup removed that only name
import './scratch.mjs';   // FIRST (B-ba47): a temp home of its own before any of its code
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const MC = mutantCopies('rename-stands', REPO);
const ROOT = scratch('rename-stands');
const src = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const FILES_REL = 'src/routes/files.js', WORKER_REL = 'src/safe-fs-worker.js';
const routeOf = (r) => r.stack.find((l) => l.route && l.route.path === '/api/rename' && l.route.methods.post).route.stack[0].handle;
const LIVE = routeOf(require(path.join(REPO, FILES_REL)));
// the release's road: the route asks the worker's plain rename (it replaces)
const RELEASE = routeOf(require(MC.write(FILES_REL, anchored(src(FILES_REL), "sfs(req).call('renameEntry', {", "sfs(req).call('rename', {", 'the release\'s plain rename'), 'release')));   // stale-pins: kept — the release's road
const W = require(path.join(REPO, WORKER_REL));
const pool = (Wx) => ({ call: async (op, x) => Wx.runOp(op, x).result });   // the worker's own ops, in this process (an error keeps its code, as the pool's does)
const answer = () => ({ code: 200, body: null, status(c) { this.code = c; return this; }, json(o) { this.body = o; return this; } });
const rename = async (fn, Wx, oldPath, newPath) => { const res = answer(); const req = { body: { oldPath, newPath }, query: {}, headers: {}, socket: {}, app: { locals: { safeFs: pool(Wx), getRemoteFs: () => null } } }; try { await fn(req, res); } catch (e) { res.threw = e.message; } return res; };
let seq = 0;
const scene = () => { const d = path.join(ROOT, `s-${++seq}`); fs.mkdirSync(d, { recursive: true }); return d; };
const read = (p) => (fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null);

console.log('① a file onto a standing file');
const fileOnFile = async (fn) => { const d = scene(); fs.writeFileSync(path.join(d, 'a.txt'), 'A bytes\n'); fs.writeFileSync(path.join(d, 'b.txt'), 'B bytes\n'); const res = await rename(fn, W, path.join(d, 'a.txt'), path.join(d, 'b.txt')); return { code: res.code, body: res.body, a: read(path.join(d, 'a.txt')), b: read(path.join(d, 'b.txt')) }; };
const f1 = await fileOnFile(LIVE), f1r = await fileOnFile(RELEASE);
ok(f1.code === 400 && f1.body && f1.body.code === 'rename_target_stands' && f1.body.params && f1.body.params.name === 'b.txt' && f1.body.error === '«b.txt» already stands there: nothing was renamed' && f1.a === 'A bytes\n' && f1.b === 'B bytes\n'
  && f1r.code === 200 && f1r.a === null && f1r.b === 'A bytes\n',
  `① a.txt renamed onto a standing b.txt: refused by name (${f1.body && f1.body.code}, «${f1.body && f1.body.params && f1.body.params.name}»), BOTH files' bytes unchanged — RED (the release's road): answered ${f1r.code}, b.txt now holds a.txt's bytes, the old b.txt gone`, JSON.stringify({ f1, f1r }));

console.log('② a folder onto an empty folder');
const dirOnEmpty = async (fn) => { const d = scene(); fs.mkdirSync(path.join(d, 'src')); fs.writeFileSync(path.join(d, 'src', 'keep.txt'), 'kept\n'); fs.mkdirSync(path.join(d, 'dst')); const res = await rename(fn, W, path.join(d, 'src'), path.join(d, 'dst')); return { code: res.code, bodyCode: res.body && res.body.code, src: fs.existsSync(path.join(d, 'src')), dst: fs.existsSync(path.join(d, 'dst')), moved: read(path.join(d, 'dst', 'keep.txt')) }; };
const f2 = await dirOnEmpty(LIVE), f2r = await dirOnEmpty(RELEASE);
ok(f2.code === 400 && f2.bodyCode === 'rename_target_stands' && f2.src && f2.dst && f2.moved === null && f2r.code === 200 && !f2r.src && f2r.moved === 'kept\n',
  `② a folder renamed onto an EMPTY folder: refused (${f2.bodyCode}), both stand — RED (the release's road): answered ${f2r.code}, the empty folder replaced`, JSON.stringify({ f2, f2r }));

console.log('③ the same entry under another case (a case-blind disk, stood in by a second name of the same inode)');
const NO_EXCEPTION = require(MC.write(WORKER_REL, anchored(src(WORKER_REL), "      if (!same(dst, src)) throw stands();\n", "      throw stands();\n", 'no exception for the same entry'), 'no-exception'));
const sameEntry = async (Wx) => { const d = scene(); fs.writeFileSync(path.join(d, 'a.txt'), 'A bytes\n'); fs.linkSync(path.join(d, 'a.txt'), path.join(d, 'A.txt')); const res = await rename(LIVE, Wx, path.join(d, 'a.txt'), path.join(d, 'A.txt')); return { code: res.code, bodyCode: res.body && res.body.code, A: read(path.join(d, 'A.txt')) }; };
const f3 = await sameEntry(W), f3r = await sameEntry(NO_EXCEPTION);
ok(f3.code === 200 && f3.A === 'A bytes\n' && f3r.code === 400 && f3r.bodyCode === 'rename_target_stands',
  `③ a rename whose new name is the SAME entry (one device, one inode — a change of case on a case-blind disk; on this disk rename(2) of one name onto another of the same inode is its own no-op): allowed (${f3.code}), told by device and inode, never by the names — RED (no exception): refused`, JSON.stringify({ f3, f3r }));

console.log('④ a free name');
const d4 = scene(); fs.writeFileSync(path.join(d4, 'a.txt'), 'A bytes\n');
const f4 = await rename(LIVE, W, path.join(d4, 'a.txt'), path.join(d4, 'c.txt'));
const d4b = scene(); fs.mkdirSync(path.join(d4b, 'src')); fs.writeFileSync(path.join(d4b, 'src', 'keep.txt'), 'kept\n');
const f4b = await rename(LIVE, W, path.join(d4b, 'src'), path.join(d4b, 'moved'));
ok(f4.code === 200 && read(path.join(d4, 'c.txt')) === 'A bytes\n' && !fs.existsSync(path.join(d4, 'a.txt')) && f4b.code === 200 && read(path.join(d4b, 'moved', 'keep.txt')) === 'kept\n' && !fs.existsSync(path.join(d4b, 'src')),
  '④ a file and a folder renamed onto a FREE name: renamed as before (the bytes under the new name, the old name gone)', JSON.stringify({ f4: f4.code, f4b: f4b.code }));

console.log('⑤ the windows (the test cut out, in a copy)');
const NO_TEST = require(MC.write(WORKER_REL, anchored(src(WORKER_REL), "    const dst = idOf(newPath);\n", "    const dst = null;   /* the test cut out: what the rename itself does */\n", 'the test cut out'), 'no-test'));
const winFile = async () => { const d = scene(); fs.writeFileSync(path.join(d, 'a.txt'), 'A bytes\n'); fs.writeFileSync(path.join(d, 'b.txt'), 'B bytes\n'); const res = await rename(LIVE, NO_TEST, path.join(d, 'a.txt'), path.join(d, 'b.txt')); return { code: res.code, bodyCode: res.body && res.body.code, a: read(path.join(d, 'a.txt')), b: read(path.join(d, 'b.txt')) }; };
const winDir = async () => { const d = scene(); fs.mkdirSync(path.join(d, 'src')); fs.writeFileSync(path.join(d, 'src', 'keep.txt'), 'kept\n'); fs.mkdirSync(path.join(d, 'dst')); const res = await rename(LIVE, NO_TEST, path.join(d, 'src'), path.join(d, 'dst')); return { code: res.code, moved: read(path.join(d, 'dst', 'keep.txt')) }; };
const w1 = await winFile(), w2 = await winDir();
ok(w1.code === 400 && w1.bodyCode === 'rename_target_stands' && w1.a === 'A bytes\n' && w1.b === 'B bytes\n' && w2.code === 200 && w2.moved === 'kept\n',
  `⑤ with the test before it cut out: a FILE is still refused — link(2) itself refuses a name that stands (no window: ${w1.bodyCode}, both files intact); a FOLDER shows the ONE window left: an EMPTY folder in its way is replaced by rename(2) (${w2.code}) — Node gives no renameat2(RENAME_NOREPLACE)`, JSON.stringify({ w1, w2 }));

console.log('③b another file under another case (this disk tells case apart)');
const caseOther = async (fn) => { const d = scene(); fs.writeFileSync(path.join(d, 'a.txt'), 'A bytes\n'); fs.writeFileSync(path.join(d, 'A.txt'), 'the OTHER file\n'); const res = await rename(fn, W, path.join(d, 'a.txt'), path.join(d, 'A.txt')); return { code: res.code, bodyCode: res.body && res.body.code, a: read(path.join(d, 'a.txt')), A: read(path.join(d, 'A.txt')) }; };
const f3b = await caseOther(LIVE), f3br = await caseOther(RELEASE);
ok(f3b.code === 400 && f3b.bodyCode === 'rename_target_stands' && f3b.a === 'A bytes\n' && f3b.A === 'the OTHER file\n' && f3br.code === 200 && f3br.A === 'A bytes\n',
  `③b a.txt renamed to A.txt where A.txt is ANOTHER file on this disk: refused (${f3b.bodyCode}) — told by device and inode, never by the names' case — RED (the release's road): the other file replaced`, JSON.stringify({ f3b, f3br }));

console.log('⑦ a disk that makes no hard link');
const NO_LINK = require(MC.write(WORKER_REL, anchored(src(WORKER_REL), "      try { fs.linkSync(oldPath, newPath); linked = true; }\n", "      try { throw Object.assign(new Error('no hard links on this disk (a stand-in)'), { code: 'EPERM' }); }\n", 'a disk with no hard links'), 'no-link'));
const d7 = scene(); fs.writeFileSync(path.join(d7, 'a.txt'), 'A bytes\n'); fs.writeFileSync(path.join(d7, 'b.txt'), 'B bytes\n');
const f7s = await rename(LIVE, NO_LINK, path.join(d7, 'a.txt'), path.join(d7, 'b.txt'));
const f7f = await rename(LIVE, NO_LINK, path.join(d7, 'a.txt'), path.join(d7, 'c.txt'));
ok(f7s.code === 400 && f7s.body && f7s.body.code === 'rename_target_stands' && read(path.join(d7, 'b.txt')) === 'B bytes\n' && f7f.code === 200 && read(path.join(d7, 'c.txt')) === 'A bytes\n' && !fs.existsSync(path.join(d7, 'a.txt')),
  '⑦ on a disk that makes no hard link (link refused EPERM): a standing name is still refused by the test, a free name renamed by rename(2) — the window there is the folder\'s', JSON.stringify({ stands: f7s.code, free: f7f.code }));

console.log('⑧ the old name that cannot go, or is gone already');
const UNLINK_EPERM = require(MC.write(WORKER_REL, anchored(src(WORKER_REL), "        try { fs.unlinkSync(oldPath); }\n", "        try { throw Object.assign(new Error('the old name could not go (a stand-in)'), { code: 'EPERM' }); }\n", 'the old name cannot go'), 'unlink-eperm'));
const GONE = anchored(src(WORKER_REL), "        try { fs.unlinkSync(oldPath); }\n", "        try { fs.unlinkSync(oldPath); throw Object.assign(new Error('asked again: already gone (a stand-in)'), { code: 'ENOENT' }); }\n", 'the old name gone already');
const UNLINK_GONE = require(MC.write(WORKER_REL, GONE, 'unlink-gone'));
const FIRST_FORM = require(MC.write(WORKER_REL, anchored(anchored(GONE, "          if (e.code === 'ENOENT') return { result: { success: true } };", "          if (false) return null;", 'the first form: no ENOENT branch'), "          if (same(idOf(oldPath), src)) {\n", "          if (true) {\n", 'the first form: the new name taken back unconditionally'), 'first-form'));   // stale-pins: kept — the first form's cleanup, planted back
const left = async (Wx) => { const d = scene(); fs.writeFileSync(path.join(d, 'a.txt'), 'A bytes\n'); const res = await rename(LIVE, Wx, path.join(d, 'a.txt'), path.join(d, 'c.txt')); return { code: res.code, a: read(path.join(d, 'a.txt')), c: read(path.join(d, 'c.txt')) }; };
const f8e = await left(UNLINK_EPERM), f8g = await left(UNLINK_GONE), f8r = await left(FIRST_FORM);
ok(f8e.code === 400 && f8e.a === 'A bytes\n' && f8e.c === null && f8g.code === 200 && f8g.a === null && f8g.c === 'A bytes\n' && f8r.a === null && f8r.c === null,
  `⑧ the old name could not go (EPERM): the new name taken back, the file under its own name, the failure said (${f8e.code}); the old name was gone already (ENOENT, an answer asked again): the rename landed, the new name — its ONLY name — kept (${f8g.code}) — RED (the first form's cleanup): that only name removed, the file lost`, JSON.stringify({ f8e, f8g, f8r }));

console.log('⑥ the page\'s sentence, in en, zh and ja');
const KEY = '«{name}» already stands there: nothing was renamed';
const ops = src('src/lib/file-explorer-ops.js'), zh = src('src/lib/i18n-zh.js'), ja = src('src/lib/i18n-ja.js');
const rowOf = (dict) => dict.split('\n').find((l) => l.startsWith('  ' + JSON.stringify(KEY) + ':')) || '';
ok(ops.includes(`if (d && d.code === 'rename_target_stands') return t('${KEY}', { name: p.name || '' });`) && rowOf(zh).includes('{name}') && rowOf(ja).includes('{name}') && f1.body.error === KEY.replace('{name}', 'b.txt'),
  `⑥ the page words rename_target_stands by its code (src/lib/file-explorer-ops.js fsErrorText) — the same sentence on both roads, in en, zh («${rowOf(zh).split(': ').slice(1).join(': ').slice(0, 40)}») and ja («${rowOf(ja).split(': ').slice(1).join(': ').slice(0, 40)}»)`);

try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { }
report();
