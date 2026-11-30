#!/usr/bin/env node
// A RENAME NEVER TAKES A NAME WHERE ANOTHER ENTRY STANDS (B-32f1, 主开发 r6518, lane nl-mounts) — the LOCAL road of POST /api/rename
// (src/routes/files.js) through the worker's own op (src/safe-fs-worker.js renameEntry), judged where the rename runs; refused by the
// other machine's road's own word (rename_target_stands, B-6821) and the page's same sentence. Every leg drives the REAL route
// handler with a pool that runs the worker's REAL ops in this process (runOp); each red is the release's road in a copy.
//  ① a file onto a standing file: refused by name, BOTH files' bytes unchanged — RED (the release's road): the standing file replaced
//  ② a folder onto an EMPTY folder: refused, both stand — RED: the empty folder replaced
//  ③ the same entry under another case on a case-blind disk (a stand-in: lstat finds a name in any case, as such a disk's lookup
//     does; the rename and the listing are this disk's own): allowed, the listing shows the new case — RED (a copy with no
//     exception): refused
//  ④ a free name: renamed as before (its bytes under the new name, the old name gone)
//  ⑤ THE WINDOWS, each in a copy with the test cut out: a FILE is still refused — link(2) itself refuses a name that stands (no
//     window); a FOLDER shows the one window left: an EMPTY folder in its way is replaced by rename(2)
//  ⑥ the page's sentence for the code, with what to do next (r6556), in en, zh and ja — the same sentence on the other machine's road
//  ③b ANOTHER file under another case (this disk tells case apart): refused — RED: the release replaced it
//  ⑦ a disk that makes no hard link: a standing name still refused, a free one renamed
//  ⑧ the old name that cannot go: the new name taken back; gone already: the new name, its only name, kept — RED: the first
//     form's cleanup removed that only name
//  ⑨ (r6556) a HARD-LINK SIBLING is another entry: refused, both names stand — RED (the unit's form, no listing read): «renamed»
//     while both still stand; CONTROL: a rename onto its own path is done, nothing changed (the release's answer)
//  ⑩ (r6556) a dangling symbolic link at the new name stands: refused — RED: the release's road replaced it; on a disk with no
//     hard links the test alone refuses it — RED: that test following the link (stat) read it as free
//  ⑪ (r6556) a name made between the test and the link: link(2) itself refuses, the real op — RED: any EEXIST taken as our own
//     link (the old name unlinked, its bytes gone)
//  ⑫ (its fresh read) a case-blind disk that KEPT the old case (Linux's rename(2) does nothing when both names find one inode — a
//     vfat or cifs mount under a Linux hub): said as that, with its way on (rename_case_kept) — RED: «stands», pointing at the
//     item itself; the unit's form: «done» while the old case stands; ⑫b another name on that disk (a hard link found by the
//     case-blind lookup) is «stands», never «the case kept» — RED: the case kept for any name in one folder
//  ⑬ (its fresh read) a listing that cannot be read after a rename that landed: done — RED (the listing read unguarded): «failed»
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
const KEPT_KEY = '«{name}» keeps its old case on this disk: nothing was renamed — rename it to another name first, then to the new one';   // the page's sentence for rename_case_kept (⑫, ⑥)
const KEY = '«{name}» already stands there: nothing was renamed — pick another name, or move or rename the one that stands there first';   // the page's sentence (⑥), the one the refusal's body carries

console.log('① a file onto a standing file');
const fileOnFile = async (fn) => { const d = scene(); fs.writeFileSync(path.join(d, 'a.txt'), 'A bytes\n'); fs.writeFileSync(path.join(d, 'b.txt'), 'B bytes\n'); const res = await rename(fn, W, path.join(d, 'a.txt'), path.join(d, 'b.txt')); return { code: res.code, body: res.body, a: read(path.join(d, 'a.txt')), b: read(path.join(d, 'b.txt')) }; };
const f1 = await fileOnFile(LIVE), f1r = await fileOnFile(RELEASE);
ok(f1.code === 400 && f1.body && f1.body.code === 'rename_target_stands' && f1.body.params && f1.body.params.name === 'b.txt' && f1.body.error === KEY.replace('{name}', 'b.txt') && f1.a === 'A bytes\n' && f1.b === 'B bytes\n'
  && f1r.code === 200 && f1r.a === null && f1r.b === 'A bytes\n',
  `① a.txt renamed onto a standing b.txt: refused by name (${f1.body && f1.body.code}, «${f1.body && f1.body.params && f1.body.params.name}»), BOTH files' bytes unchanged — RED (the release's road): answered ${f1r.code}, b.txt now holds a.txt's bytes, the old b.txt gone`, JSON.stringify({ f1, f1r }));

console.log('② a folder onto an empty folder');
const dirOnEmpty = async (fn) => { const d = scene(); fs.mkdirSync(path.join(d, 'src')); fs.writeFileSync(path.join(d, 'src', 'keep.txt'), 'kept\n'); fs.mkdirSync(path.join(d, 'dst')); const res = await rename(fn, W, path.join(d, 'src'), path.join(d, 'dst')); return { code: res.code, bodyCode: res.body && res.body.code, src: fs.existsSync(path.join(d, 'src')), dst: fs.existsSync(path.join(d, 'dst')), moved: read(path.join(d, 'dst', 'keep.txt')) }; };
const f2 = await dirOnEmpty(LIVE), f2r = await dirOnEmpty(RELEASE);
ok(f2.code === 400 && f2.bodyCode === 'rename_target_stands' && f2.src && f2.dst && f2.moved === null && f2r.code === 200 && !f2r.src && f2r.moved === 'kept\n',
  `② a folder renamed onto an EMPTY folder: refused (${f2.bodyCode}), both stand — RED (the release's road): answered ${f2r.code}, the empty folder replaced`, JSON.stringify({ f2, f2r }));

console.log('③ the same entry under another case (a case-blind disk, stood in by a case-blind lookup)');
const NO_EXCEPTION = require(MC.write(WORKER_REL, anchored(src(WORKER_REL), "      if (!same(dst, src)) throw stands();\n", "      throw stands();\n", 'no exception for the same entry'), 'no-exception'));
// THE STAND-IN for a case-blind disk (r6556: a second hard link is ANOTHER entry — ⑨ — no longer the stand-in): lstat finds a name
// in any case, as such a disk's lookup does; the rename, the listing and the bytes are this disk's own
const caseBlind = async (fn) => { const real = fs.lstatSync; fs.lstatSync = function (p, o) { try { return real.call(fs, p, o); } catch (e) { if (!e || e.code !== 'ENOENT') throw e; const dir = path.dirname(p), low = path.basename(p).toLowerCase(); const hit = fs.readdirSync(dir).find((n) => n.toLowerCase() === low); if (!hit) throw e; return real.call(fs, path.join(dir, hit), o); } }; try { return await fn(); } finally { fs.lstatSync = real; } };
const sameEntry = (Wx) => caseBlind(async () => { const d = scene(); fs.writeFileSync(path.join(d, 'a.txt'), 'A bytes\n'); const res = await rename(LIVE, Wx, path.join(d, 'a.txt'), path.join(d, 'A.txt')); return { code: res.code, bodyCode: res.body && res.body.code, names: fs.readdirSync(d).join(','), A: read(path.join(d, 'A.txt')) }; });
const f3 = await sameEntry(W), f3r = await sameEntry(NO_EXCEPTION);
ok(f3.code === 200 && f3.names === 'A.txt' && f3.A === 'A bytes\n' && f3r.code === 400 && f3r.bodyCode === 'rename_target_stands' && f3r.names === 'a.txt',
  `③ a.txt renamed to A.txt on a case-blind disk (lstat finds a.txt under A.txt: the SAME entry, one device, one inode): allowed (${f3.code}), the listing now «${f3.names}», its bytes kept — told by device and inode, never by the names — RED (no exception): refused (${f3r.bodyCode}), still «${f3r.names}»`, JSON.stringify({ f3, f3r }));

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
const NO_LINK_SRC = anchored(src(WORKER_REL), "      try { fs.linkSync(oldPath, newPath); linked = true; }\n", "      try { throw Object.assign(new Error('no hard links on this disk (a stand-in)'), { code: 'EPERM' }); }\n", 'a disk with no hard links');
const NO_LINK = require(MC.write(WORKER_REL, NO_LINK_SRC, 'no-link'));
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

console.log('⑨ a hard-link sibling: another entry of the same file (r6556)');
const LISTING = src(WORKER_REL).slice(src(WORKER_REL).indexOf('      let names;\n'), src(WORKER_REL).indexOf('      return { result: { success: true } };\n    }\n    if (src.isFile()) {'));   // the listing judge, whole
const UNIT_FORM = require(MC.write(WORKER_REL, anchored(src(WORKER_REL), LISTING, "      /* the unit's form: no listing read */\n", 'the unit form'), 'unit-form'));
const sibling = async (Wx) => { const d = scene(); fs.writeFileSync(path.join(d, 'a.txt'), 'A bytes\n'); fs.linkSync(path.join(d, 'a.txt'), path.join(d, 'b.txt')); const res = await rename(LIVE, Wx, path.join(d, 'a.txt'), path.join(d, 'b.txt')); return { code: res.code, bodyCode: res.body && res.body.code, names: fs.readdirSync(d).sort().join(','), a: read(path.join(d, 'a.txt')), b: read(path.join(d, 'b.txt')) }; };
const f9 = await sibling(W), f9r = await sibling(UNIT_FORM);
const d9 = scene(); fs.writeFileSync(path.join(d9, 'a.txt'), 'A bytes\n');
const f9own = await rename(LIVE, W, path.join(d9, 'a.txt'), path.join(d9, 'a.txt'));
ok(f9.code === 400 && f9.bodyCode === 'rename_target_stands' && f9.names === 'a.txt,b.txt' && f9.a === 'A bytes\n' && f9.b === 'A bytes\n' && f9r.code === 200 && f9r.names === 'a.txt,b.txt'
  && f9own.code === 200 && fs.readdirSync(d9).join(',') === 'a.txt' && read(path.join(d9, 'a.txt')) === 'A bytes\n',
  `⑨ a.txt renamed onto b.txt where b.txt is a SECOND hard link of the same file (also the two names a stop between the link and the unlink leaves): refused (${f9.bodyCode}), both names stand — RED (the unit's form, no listing read): answered ${f9r.code} while «${f9r.names}» both still stand (rename(2) did nothing); CONTROL: a rename onto its own path is done, nothing changed (${f9own.code}, the release's answer)`, JSON.stringify({ f9, f9r, own: f9own.code }));

console.log('⑩ a dangling symbolic link standing at the new name');
const NO_LINK_STAT = require(MC.write(WORKER_REL, anchored(NO_LINK_SRC, "    const idOf = (p) => { try { return fs.lstatSync(p, { bigint: true });", "    const idOf = (p) => { try { return fs.statSync(p, { bigint: true });", 'the test follows a link'), 'no-link-stat'));
const danglingAt = async (fn, Wx) => { const d = scene(); fs.writeFileSync(path.join(d, 'a.txt'), 'A bytes\n'); fs.symlinkSync('nowhere', path.join(d, 'b.txt')); const res = await rename(fn, Wx, path.join(d, 'a.txt'), path.join(d, 'b.txt')); let link = null; try { link = fs.readlinkSync(path.join(d, 'b.txt')); } catch { } return { code: res.code, bodyCode: res.body && res.body.code, a: read(path.join(d, 'a.txt')), link, b: read(path.join(d, 'b.txt')) }; };
const f10 = await danglingAt(LIVE, W), f10r = await danglingAt(RELEASE, W), f10n = await danglingAt(LIVE, NO_LINK), f10s = await danglingAt(LIVE, NO_LINK_STAT);
ok(f10.code === 400 && f10.bodyCode === 'rename_target_stands' && f10.a === 'A bytes\n' && f10.link === 'nowhere' && f10r.code === 200 && f10r.link === null && f10r.b === 'A bytes\n'
  && f10n.code === 400 && f10n.bodyCode === 'rename_target_stands' && f10n.a === 'A bytes\n' && f10n.link === 'nowhere' && f10s.code === 200 && f10s.link === null && f10s.a === null,
  `⑩ a.txt renamed onto b.txt, a symbolic link to nothing: refused (${f10.bodyCode}), the link and a.txt kept — the test reads the NAME (lstat), never what it points at — RED (the release's road): the link replaced (${f10r.code}); on a disk with no hard links the test alone refuses it (${f10n.bodyCode}) — RED (that test following the link, stat): the dangling link read as free and replaced (${f10s.code})`, JSON.stringify({ f10, f10r, f10n, f10s }));

console.log('⑪ a name made between the test and the link: the link itself refuses');
const EEXIST_ANY = require(MC.write(WORKER_REL, anchored(src(WORKER_REL), "        if (e.code === 'EEXIST') { if (!same(idOf(newPath), src)) throw stands(); linked = true; }", "        if (e.code === 'EEXIST') { linked = true; }", 'any EEXIST taken as our own link'), 'eexist-any'));
const raced = async (Wx) => { const d = scene(), a = path.join(d, 'a.txt'), b = path.join(d, 'b.txt'); fs.writeFileSync(a, 'A bytes\n'); const real = fs.linkSync; let made = 0; fs.linkSync = function (x, y) { fs.linkSync = real; if (y === b) { fs.writeFileSync(b, 'made in between\n'); made++; } return real.call(fs, x, y); }; try { const res = await rename(LIVE, Wx, a, b); return { code: res.code, bodyCode: res.body && res.body.code, made, a: read(a), b: read(b) }; } finally { fs.linkSync = real; } };
const f11 = await raced(W), f11r = await raced(EEXIST_ANY);
ok(f11.made === 1 && f11.code === 400 && f11.bodyCode === 'rename_target_stands' && f11.a === 'A bytes\n' && f11.b === 'made in between\n' && f11r.made === 1 && f11r.code === 200 && f11r.a === null && f11r.b === 'made in between\n',
  `⑪ b.txt made AFTER the test found the name free and BEFORE the link (the real op; the name planted at the link's own call, ${f11.made} time): link(2) refuses EEXIST and the entry there is another file — refused (${f11.bodyCode}), a.txt and the new b.txt both kept — RED (any EEXIST taken as our own link): a.txt's name unlinked, its bytes gone (${f11r.code})`, JSON.stringify({ f11, f11r }));

console.log('⑫ a case-blind disk that keeps the old case (Linux\'s rename(2) does nothing when both names find one inode)');
const STANDS_ONLY = require(MC.write(WORKER_REL, anchored(src(WORKER_REL), "        if (caseOnly && !names.includes(path.basename(newPath))) throw caseKept();", "        /* no case-kept word */", 'no case-kept word'), 'stands-only'));
// its second read's S: «the case kept» only for a change of case ALONE — the first form judged the folder and the listing only
const ANY_NAME = require(MC.write(WORKER_REL, anchored(src(WORKER_REL), "        const caseOnly = path.dirname(path.resolve(oldPath)) === path.dirname(path.resolve(newPath)) && path.basename(oldPath).toLowerCase() === path.basename(newPath).toLowerCase();", "        const caseOnly = path.dirname(path.resolve(oldPath)) === path.dirname(path.resolve(newPath));", 'the case kept for any name'), 'any-name'));
const keptCase = (Wx) => caseBlind(async () => { const d = scene(), A = path.join(d, 'A.txt'); fs.writeFileSync(path.join(d, 'a.txt'), 'A bytes\n'); const real = fs.renameSync; let held = 0; fs.renameSync = function (x, y) { if (y === A) { held++; return undefined; } return real.call(fs, x, y); }; try { const res = await rename(LIVE, Wx, path.join(d, 'a.txt'), A); return { code: res.code, body: res.body, held, names: fs.readdirSync(d).join(','), a: read(path.join(d, 'a.txt')) }; } finally { fs.renameSync = real; } });
const f12 = await keptCase(W), f12r = await keptCase(STANDS_ONLY), f12u = await keptCase(UNIT_FORM);
ok(f12.held === 1 && f12.code === 400 && f12.body && f12.body.code === 'rename_case_kept' && f12.body.params && f12.body.params.name === 'a.txt' && f12.body.error === KEPT_KEY.replace('{name}', 'a.txt') && f12.names === 'a.txt' && f12.a === 'A bytes\n'
  && f12r.held === 1 && f12r.code === 400 && f12r.body && f12r.body.code === 'rename_target_stands' && f12u.held === 1 && f12u.code === 200 && f12u.names === 'a.txt',
  `⑫ a.txt renamed to A.txt on a case-blind disk whose rename(2) did nothing (held ${f12.held} time; the listing still «${f12.names}», the new spelling absent): said as the case kept (${f12.body && f12.body.code}, «${f12.body && f12.body.params && f12.body.params.name}») with its way on — RED (no case-kept word): «${f12r.body && f12r.body.code}», pointing at the item itself; the unit's form: answered ${f12u.code} while the old case stands`, JSON.stringify({ f12, f12r, f12u }));

// ⑫b the same disk, ANOTHER name: a.txt and its hard link B.txt; a.txt renamed to b.txt finds B.txt (the same inode) and its rename(2)
// does nothing — the listing lacks b.txt too, but the names differ beyond case: a second entry, never «the case kept»
const otherName = (Wx) => caseBlind(async () => { const d = scene(), b = path.join(d, 'b.txt'); fs.writeFileSync(path.join(d, 'a.txt'), 'A bytes\n'); fs.linkSync(path.join(d, 'a.txt'), path.join(d, 'B.txt')); const real = fs.renameSync; let held = 0; fs.renameSync = function (x, y) { if (y === b) { held++; return undefined; } return real.call(fs, x, y); }; try { const res = await rename(LIVE, Wx, path.join(d, 'a.txt'), b); return { code: res.code, bodyCode: res.body && res.body.code, held, names: fs.readdirSync(d).sort().join(',') }; } finally { fs.renameSync = real; } });
const f12b = await otherName(W), f12br = await otherName(ANY_NAME);
ok(f12b.held === 1 && f12b.code === 400 && f12b.bodyCode === 'rename_target_stands' && f12b.names === 'B.txt,a.txt' && f12br.held === 1 && f12br.bodyCode === 'rename_case_kept',
  `⑫b on that disk a.txt renamed to b.txt, which finds its hard link B.txt (the same inode; rename(2) did nothing, held ${f12b.held} time): «${f12b.bodyCode}» — a second entry, never «the case kept» for another name — RED (the case kept for any name in one folder): «${f12br.bodyCode}», whose advice would loop`, JSON.stringify({ f12b, f12br }));

console.log('⑬ a listing that cannot be read after a rename that landed');
const UNGUARDED = require(MC.write(WORKER_REL, anchored(src(WORKER_REL), "      try { names = fs.readdirSync(path.dirname(oldPath)); } catch { return { result: { success: true } }; }", "      names = fs.readdirSync(path.dirname(oldPath));", 'the listing read unguarded'), 'listing-unguarded'));
const listingRefused = (Wx) => caseBlind(async () => { const d = scene(), A = path.join(d, 'A.txt'); fs.writeFileSync(path.join(d, 'a.txt'), 'A bytes\n'); const realR = fs.renameSync, realD = fs.readdirSync; let armed = false, refused = 0; fs.renameSync = function (x, y) { const r = realR.call(fs, x, y); if (y === A) armed = true; return r; }; fs.readdirSync = function (q, o) { if (armed && q === d) { armed = false; refused++; throw Object.assign(new Error(`EACCES: permission denied, scandir '${q}' (a stand-in)`), { code: 'EACCES' }); } return realD.call(fs, q, o); }; try { const res = await rename(LIVE, Wx, path.join(d, 'a.txt'), A); return { code: res.code, refused, names: realD.call(fs, d).join(','), A: read(A) }; } finally { fs.renameSync = realR; fs.readdirSync = realD; } });
const f13 = await listingRefused(W), f13r = await listingRefused(UNGUARDED);
ok(f13.refused === 1 && f13.code === 200 && f13.names === 'A.txt' && f13.A === 'A bytes\n' && f13r.refused === 1 && f13r.code === 400 && f13r.names === 'A.txt',
  `⑬ the folder's listing refused (EACCES, ${f13.refused} time) right after a case change that LANDED («${f13.names}»): done (${f13.code}, the release's answer) — RED (the listing read unguarded): answered ${f13r.code} «failed» while the rename had landed`, JSON.stringify({ f13, f13r }));

console.log('⑥ the page\'s sentence, in en, zh and ja');
const ops = src('src/lib/file-explorer-ops.js'), zh = src('src/lib/i18n-zh.js'), ja = src('src/lib/i18n-ja.js');
const rowOf = (dict, key = KEY) => dict.split('\n').find((l) => l.startsWith('  ' + JSON.stringify(key) + ':')) || '';
const valueOf = (dict, key = KEY) => { const row = rowOf(dict, key), at = row.indexOf('": "'); return at < 0 ? '' : row.slice(at + 4).replace(/",\s*$/, ''); };   // the translation (the key holds «: » itself)
const CJK = /[\u3040-\u30ff\u4e00-\u9fff]/;
ok(ops.includes(`if (d && d.code === 'rename_target_stands') return t('${KEY}', { name: p.name || '' });`) && [zh, ja].every((dict) => [KEY, KEPT_KEY].every((k) => valueOf(dict, k).includes('{name}') && CJK.test(valueOf(dict, k))))
  && ops.includes(`if (d && d.code === 'rename_case_kept') return t('${KEPT_KEY}', { name: p.name || '' });`) && f1.body.error === KEY.replace('{name}', 'b.txt') && src(FILES_REL).includes('error: `' + KEY.replace('{name}', '${name}') + '`, code: \'rename_target_stands\''),
  `⑥ the page words rename_target_stands by its code (src/lib/file-explorer-ops.js fsErrorText) with what to do next — the same sentence on both roads (the other machine's road's body states it too), in en, zh («${valueOf(zh)}») and ja («${valueOf(ja)}»); the case kept (⑫) worded by its code too: zh «${valueOf(zh, KEPT_KEY)}», ja «${valueOf(ja, KEPT_KEY)}»`);

try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { }
report();
