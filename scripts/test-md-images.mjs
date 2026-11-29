#!/usr/bin/env node
// A MARKDOWN PREVIEW SHOWS ITS PICTURES (the owner, 2026-11-28; 主开发 r5721) — PURE legs over src/lib/md-images.js (where an
// <img> source points, the route that opens it) + source pins on its two doors (the code editor's preview, the file viewer's
// by-URL markdown). The page itself — the picture PAINTED, its refusal's words, a press opening the viewer — is the heavy
// chrome suite's (scripts/test-chat-mermaid-chrome.mjs ⑬ / ⑭).
// THE FOLLOW (主开发 r5841): a Windows drive's picture through the REAL road (marked's own output, the one sanitizer's hooks,
// the resolver); the unfriendly sources on a POSIX and a Windows file, with a red control; a failed picture asked why by its
// HEAD; the files route refusing a real pipe and a folder by name from its own stat (express over the real router).
import { anchored } from './scratch.mjs'; // FIRST after node's own (§113); anchored(): the red control's edit, by its anchor
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { checker } from './lib/check.mjs';

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker(); // THE one assertion helper (a swapped call throws)
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const M = await import(pathToFileURL(path.join(REPO, 'src/lib/md-images.js')).href);
const J = JSON.stringify;
const at = (src, filePath = '/home/u/flow/doc.md') => M.mdImageTarget(src, { filePath });

console.log('— where a picture points (PURE)');
ok(J(at('pic.png')) === J({ kind: 'local', path: '/home/u/flow/pic.png' }) && J(at('./img/a.png')) === J({ kind: 'local', path: '/home/u/flow/img/a.png' }),
  'a RELATIVE picture is the file\'s folder\'s («pic.png», «./img/a.png»)', [at('pic.png'), at('./img/a.png')]);
ok(at('../shots/b.png').path === '/home/u/shots/b.png' && at('../../../../x.png').path === '/x.png' && at('img/../c.png').path === '/home/u/flow/c.png',
  'PARENT folders fold (never above the root)', [at('../shots/b.png'), at('../../../../x.png'), at('img/../c.png')]);
ok(at('/srv/c.png').path === '/srv/c.png' && at('/srv/./d/../c.png').path === '/srv/c.png', 'an ABSOLUTE picture stands as it is (its dots folded)');
ok(at('~/pics/d.png').path === '~/pics/d.png' && at('~/a/../b.png').path === '~/b.png' && at('~').path === '~',
  'a TILDE picture stays the tilde\'s — its machine expands it (the files route\'s own expandTilde, or the paired machine\'s)', [at('~/pics/d.png'), at('~/a/../b.png')]);
ok(at('my%20pic.png').path === '/home/u/flow/my pic.png' && at('a.png?raw=1#top').path === '/home/u/flow/a.png' && at('%E5%9B%BE.png').path === '/home/u/flow/图.png',
  'its address read as a path: escapes decoded, a query and a fragment dropped', [at('my%20pic.png'), at('%E5%9B%BE.png')]);
const W = (s) => M.mdImageTarget(s, { filePath: 'C:\\Users\\u\\flow\\doc.md' });
ok(W('pic.png').path === 'C:\\Users\\u\\flow\\pic.png' && W('..\\x.png').path === 'C:\\Users\\u\\x.png' && W('C:/data/y.png').path === 'C:\\data\\y.png',
  'a PAIRED WINDOWS machine\'s file: its own drive and separators (the host is a parameter, never a branch)', [W('pic.png'), W('C:/data/y.png')]);
ok(['https://x.test/a.png', 'http://x.test/a.png', '//cdn.test/a.png', 'data:image/png;base64,AAAA'].every((s) => at(s).kind === 'keep'),
  'a picture on another origin, protocol-relative or data: is KEPT as the release draws it (this unit fetches nothing new for it)');
ok(at('').why === 'empty' && at('a\u0001b.png').why === 'unsafe' && M.mdImageTarget('pic.png', { filePath: '' }).why === 'no-folder',
  'nothing is requested for an empty source, a control character, or a relative path with no folder (a file served by URL)');
ok(M.folderOf('/home/u/flow/doc.md') === '/home/u/flow' && M.folderOf('/doc.md') === '/' && M.folderOf('') === '' && M.folderOf('https://x/doc.md') === '',
  'folderOf: a path\'s own folder; a URL or nothing has none');

console.log('— a Windows drive picture by THE REAL ROAD: the parser, the one sanitizer, the resolver (r5841 (1))');
const { marked } = await import('marked');
const SH = await import(pathToFileURL(path.join(REPO, 'src/lib/safe-html.js')).href);
const stand = (nodeName, attrs = {}) => ({ nodeName, attrs: { ...attrs }, setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; } });
// marked's own <img src>; then the one sanitizer's two hooks over it as DOMPurify runs them (its URI rule then removes the src —
// DOMPurify needs a page: the chrome leg ⑬ runs the whole road — so the stand-in carries none); then the door's own read
const road = (md, filePath) => {
  const html = marked.parse(md), m = /<img[^>]*\ssrc="([^"]*)"/.exec(html), src = m ? m[1].replace(/&amp;/g, '&') : null;
  const img = stand('IMG');
  if (src != null) SH.onAttribute(img, { attrName: 'src', attrValue: src, keepAttr: true });
  SH.afterAttributes(img);
  const raw = M.imgSource(img);
  return { html: html.trim(), src, drive: img.attrs['data-md-drive'] ?? null, tg: raw == null ? null : M.mdImageTarget(raw, { filePath }) };
};
const WF = 'C:\\Users\\u\\flow\\doc.md';
const r1 = road('![shot](C:\\shots\\a.png)', WF), r2 = road('![shot](C:/shots/a.png)', WF), r3 = road('![shot](<D:\\my shots\\b.png>)', WF);
ok(r1.src === 'C:%5Cshots%5Ca.png' && r1.drive === r1.src && J(r1.tg) === J({ kind: 'local', path: 'C:\\shots\\a.png' }),
  'marked writes «C:\\shots\\a.png» as «C:%5Cshots%5Ca.png»; the one sanitizer sets it aside (data-md-drive); the resolver reads the drive (C:\\shots\\a.png) — the release said «it names no picture»', r1);
ok(J(r2.tg) === J({ kind: 'local', path: 'C:\\shots\\a.png' }) && J(r3.tg) === J({ kind: 'local', path: 'D:\\my shots\\b.png' }), 'the forward-slash form and a bracketed one with a space read the same road', [r2, r3]);
const NOT_DRIVE = ['javascript:alert(1)', 'cc:/x.png', 'C:x.png', 'C:%2Fx.png', 'C:\\a\u0001.png', '/x.png', 'https://x.test/a.png'];
const setAside = NOT_DRIVE.filter((v) => { const img = stand('IMG'); SH.onAttribute(img, { attrName: 'src', attrValue: v, keepAttr: true }); SH.afterAttributes(img); return img.attrs['data-md-drive'] !== undefined; });
ok(setAside.length === 0 && SH.SAFE_HTML_CONFIG.ALLOW_DATA_ATTR === false, 'ONLY a drive\'s shape is set aside — one letter, a colon, a separator (no other scheme, no control character); an author\'s own data-md-drive never survives (ALLOW_DATA_ATTR false)', setAside);
const a1 = stand('A'); SH.onAttribute(a1, { attrName: 'src', attrValue: 'C:\\x.png', keepAttr: true }); SH.afterAttributes(a1);
ok(a1.attrs['data-md-drive'] === undefined && M.imgSource(stand('IMG', { 'data-md-drive': '/etc/passwd' })) === null && M.imgSource(stand('IMG', { src: 'a.png', 'data-md-drive': 'C:\\x.png' })) === 'a.png',
  'an <img> only; imgSource reads a set-aside source of a drive\'s shape only, and a src first', a1.attrs);
// r5883 (2): THE NOTED VALUE IS CHECKED AS EVERY OTHER VALUE IS — no character a file name cannot hold, written or encoded
const SHAPE_REFUSED = ['C:\\a<b.png', 'C:\\a>b.png', 'C:\\a"b.png', 'C:\\a|b.png', 'C:\\a*b.png', 'C:\\a?b.png', 'C:\\a:b.png', 'C:%5Ca%3Cb.png', 'C:%5C--%3E.png', 'C:\\x</style>.png', 'C:\\a\u0007.png', 'C:\\' + 'a'.repeat(5000) + '.png', 'C:%5Cbad%E0%A4%A.png'];
const SHAPE_KEPT = ['C:\\shots\\a b.png', 'C:%5Cmy%20shots%5Cb.png', 'D:/x/y.png', 'e:\\#1\\é.png'];
const notedOf = (MOD, v) => { const img = stand('IMG'); MOD.onAttribute(img, { attrName: 'src', attrValue: v, keepAttr: true }); MOD.afterAttributes(img); return img.attrs['data-md-drive'] ?? null; };
const shapeBad = [...SHAPE_REFUSED.filter((v) => notedOf(SH, v) !== null || SH.driveShape(v)), ...SHAPE_KEPT.filter((v) => notedOf(SH, v) !== v || !SH.driveShape(v))];
ok(shapeBad.length === 0, `driveShape: ${SHAPE_REFUSED.length} values with a character no file name can hold (< > " | * ? :, a control, decoded too, a comment's end, a closing tag, over 4 KB, a broken escape) are never noted; ${SHAPE_KEPT.length} drive paths are`, shapeBad.map((v) => v.slice(0, 40)));

console.log('— unfriendly sources on a POSIX and a Windows file: nothing begins with two separators (r5841 (4))');
const UNFRIENDLY = ['\\\\srv\\share\\x.png', '%5C%5Csrv%5Cshare%5Cx.png', '/\\srv\\share\\x.png', '\\/srv/x.png', '\\\\?\\C:\\x.png', '\\\\.\\COM1', 'CON', 'con.png', 'LPT1.txt', '~root/x.png', 'a%00b.png', 'a%0Ab.png', '%2E%2E/%2E%2E/%2E%2E/%2E%2E/x.png', '..\\..\\..\\..\\x.png'];
const FILES = { posix: '/home/u/flow/doc.md', windows: WF };
const sweep = (MM) => Object.entries(FILES).flatMap(([k, filePath]) => UNFRIENDLY.map((src) => ({ k, src, r: MM.mdImageTarget(src, { filePath }) })));
const twoSep = (rows) => rows.filter((x) => x.r.kind === 'local' && /^[\\/]{2}/.test(x.r.path));
const rows = sweep(M), by = (k, src) => rows.find((x) => x.k === k && x.src === src).r;
ok(twoSep(rows).length === 0, `no result of ${rows.length} begins with two separators (a network path folds into the file's own folder, or the root)`, twoSep(rows));
ok(by('posix', '/\\srv\\share\\x.png').path === '/srv/share/x.png' && by('posix', '\\\\srv\\share\\x.png').path === '/home/u/flow/srv/share/x.png' && by('windows', '%5C%5Csrv%5Cshare%5Cx.png').path === 'C:\\Users\\u\\flow\\srv\\share\\x.png',
  'the backslash pair and its encoded form fold into the file\'s folder; a slash and a backslash into the root', [by('posix', '/\\srv\\share\\x.png'), by('windows', '%5C%5Csrv%5Cshare%5Cx.png')]);
ok(['CON', 'con.png', 'LPT1.txt', '\\\\.\\COM1'].every((src) => by('windows', src).why === 'device') && by('posix', 'CON').path === '/home/u/flow/CON',
  'a Windows device name (CON, con.png, LPT1.txt, the device form) is never a picture on a Windows file; on a POSIX one CON is a name like any', ['CON', 'con.png', 'LPT1.txt', '\\\\.\\COM1'].map((src) => by('windows', src)));
ok(['a%00b.png', 'a%0Ab.png'].every((src) => by('posix', src).why === 'unsafe' && by('windows', src).why === 'unsafe'), 'an encoded NUL or newline is refused AFTER the decode too — the «unsafe» words, never a path holding a control character');
ok(by('posix', '~root/x.png').path === '/home/u/flow/~root/x.png' && by('posix', '%2E%2E/%2E%2E/%2E%2E/%2E%2E/x.png').path === '/x.png' && by('windows', '..\\..\\..\\..\\x.png').path === 'C:\\x.png',
  'a tilde with a user name is a folder named so (no other home is read); encoded dots fold, never above the root', [by('posix', '~root/x.png'), by('windows', '..\\..\\..\\..\\x.png')]);
// r5883 (3) MUTATION RED: the hook's image branch cut (a bundle of the patched sanitizer: its DOMPurify resolved from src/lib) ⇒
// the drive picture's real-road row loses its noted source — caught by name
{
  const esbuild = createRequire(import.meta.url)('esbuild');
  const shSrc = read('src/lib/safe-html.js');
  const IMG_BRANCH = "  if (tag === 'IMG') { const d = driveSrcs.get(node); if (d !== undefined) { driveSrcs.delete(node); node.setAttribute('data-md-drive', d); } return; }\n";
  const TMPS = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-mdimg-sh-'));
  try {
    const cut = anchored(shSrc, IMG_BRANCH, '', 'the hook\'s image branch cut');
    const out = path.join(TMPS, 'sh.mjs');
    await esbuild.build({ stdin: { contents: cut, resolveDir: path.join(REPO, 'src/lib'), sourcefile: 'safe-html.js', loader: 'js' }, bundle: true, format: 'esm', platform: 'node', target: 'es2022', outfile: out, logLevel: 'silent' });
    const SHM = await import(pathToFileURL(out).href);
    const noted = notedOf(SHM, 'C:%5Cshots%5Ca.png'), real = notedOf(SH, 'C:%5Cshots%5Ca.png');
    ok(cut !== shSrc && real === 'C:%5Cshots%5Ca.png' && noted === null, 'MUTATION RED: a sanitizer whose image branch is cut notes no drive source — the real-road row would be red', { real, noted });
  } finally { fs.rmSync(TMPS, { recursive: true, force: true }); }
}
// RED CONTROL: a copy whose fold splits on «/» only (a backslash kept in a segment) ⇒ a result beginning with two separators, caught
const miSrc = read('src/lib/md-images.js'), FOLD = 'for (const seg of String(rest).split(/[\\\\/]+/))';
const TMPM = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-mdimg-'));
try {
  const mut = anchored(miSrc, FOLD, "for (const seg of String(rest).split('/'))", 'a fold that keeps a backslash');
  fs.writeFileSync(path.join(TMPM, 'mi.mjs'), mut);
  const bad = twoSep(sweep(await import(pathToFileURL(path.join(TMPM, 'mi.mjs')).href)));
  ok(mut !== miSrc && bad.length > 0, 'RED CONTROL: a copy whose fold keeps a backslash ⇒ a result beginning with two separators, caught by name', bad.map((x) => `${x.k} ${x.src} → ${x.r.path}`));
} finally { fs.rmSync(TMPM, { recursive: true, force: true }); }

console.log('— the route that opens it: the SAME permission as opening the file');
ok(M.mdImageUrl('/home/u/a b.png') === '/api/file/raw?path=%2Fhome%2Fu%2Fa%20b.png' && M.mdImageUrl('~/d.png', 'h-7') === '/api/file/raw?path=~%2Fd.png&host=h-7',
  'the picture is read through /api/file/raw (its machine by ?host=) — the image viewer\'s own road', [M.mdImageUrl('/home/u/a b.png'), M.mdImageUrl('~/d.png', 'h-7')]);
const fv = read('src/lib/file-viewer.js');
ok(/img\.src = src \|\| `\/api\/file\/raw\?path=\$\{encodeURIComponent\(filePath\)\}\$\{hq\}/.test(fv), 'PIN: the image viewer opens a picture by that same route (nothing new becomes readable)');

console.log('— the two doors (source pins)');
const ce = read('src/lib/code-editor.js'), mi = read('src/lib/md-images.js');
ok(ce.includes("mountMdImages(this._previewBody, sanitizeHtml(marked.parse(src)), { filePath: this.filePath, host: this._host, app: this.app, t });") && !ce.includes('this._previewBody.innerHTML = sanitizeHtml(marked.parse(src))'), // stale-pins: kept (the release's line is asserted GONE)
  'the code editor\'s Markdown preview draws through THE one sanitizer and then mountMdImages, with its file\'s path and machine');
ok(fv.includes('mountMdImages(body, sanitizeHtml(marked.parse(text)), { local: false, t });'), 'the file viewer\'s by-URL markdown draws no picture from a disk (local: false)');
ok(/document\.createElement\('template'\)/.test(mi) && /img\.src = url;/.test(mi) && !/setAttribute\('src'/.test(mi) && !/\.innerHTML\s*=/.test(mi.replace(/tpl\.innerHTML = /, '')),
  'mountMdImages parses the sanitized markup INERT (a template) and sets a local picture\'s source as the element\'s PROPERTY — never written into markup');
ok(/\.markdown-preview img \{ max-width: 100%; height: auto; \}/.test(read('public/viewers.css')), 'a picture is sized to the pane (max-width 100%)');
ok(/app\?\.openFile\?\.\(tg\.path, name, host \? \{ host \} : \{\}\)/.test(mi), 'a press opens the product\'s own viewer (app.openFile: an image opens in the image viewer)');
ok(/img\.loading = 'lazy'; \/\/ asked for when it comes into view/.test(mi) && mi.indexOf("img.loading = 'lazy';") < mi.indexOf('img.src = url;') && !/fetch\(url\)/.test(mi),
  'a local picture is asked for when it comes into view (loading=lazy, set before its source); a failed one is never fetched with a second GET (r5841 (2))');
ok(/if \(raw == null && img\.hasAttribute\('srcset'\)\) continue;/.test(mi) && /if \(!img\.closest\('a'\)\) img\.addEventListener\('click'/.test(mi),
  'a picture by its source set only keeps the release\'s road; a picture inside a link keeps its link (no viewer press on it) (r5841 (4))');

console.log('— a failed picture is asked WHY by the HEAD of its address (r5841 (2))');
const realFetch = globalThis.fetch, calls = [];
const why = async (status, type = '', host = '') => {
  globalThis.fetch = async (u, o = {}) => { calls.push([u, o.method || 'GET']); return { status, ok: status >= 200 && status < 300, headers: { get: (k) => (String(k).toLowerCase() === 'content-type' ? type : null) } }; };
  return M.whyFailed('/api/file/raw?path=x', host);
};
let ws = [];
try { ws = [await why(404), await why(415), await why(200, 'image/heic'), await why(200, 'text/plain; charset=UTF-8'), await why(503), await why(200, 'image/png', 'h-7')]; }
finally { globalThis.fetch = realFetch; }
ok(J(ws) === J([{ why: 'not-found' }, { why: 'not-regular' }, { why: 'cannot-show' }, { why: 'not-picture' }, { why: 'read', detail: '503' }, { why: 'read' }]) && calls.length === 5 && calls.every(([, m]) => m === 'HEAD'),
  'its HEAD names why — no such file, not a regular file, a format that cannot be shown here, not a picture, the route\'s status; a paired machine is not asked (its road streams the whole file even for a head)', { ws, calls });

console.log('— the files route serves a REGULAR file only, refused by name from its own stat (r5841 (3))');
const require = createRequire(import.meta.url);
const express = require('express');
const filesRouter = require(path.join(REPO, 'src/routes/files.js'));
const POOL = new (require(path.join(REPO, 'src/safe-fs.js')).SafeFs)({ poolSize: 1, name: 'test-md-images' });
const TR = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-mdimg-route-'));
const pipe = path.join(TR, 'pipe.png'), dirP = path.join(TR, 'shots'), png = path.join(TR, 'real.png');
fs.mkdirSync(dirP); fs.writeFileSync(png, Buffer.from('89504e470d0a1a0a', 'hex'));
let made = false; try { execFileSync('mkfifo', [pipe]); made = fs.statSync(pipe).isFIFO(); } catch { made = false; }
const app = express(); app.set('env', 'test'); app.locals.safeFs = POOL; app.use(filesRouter);
const srv = http.createServer(app); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${srv.address().port}`;
// a bound of its own: the release opened the pipe and never answered (one of the pool's threads held for good) — «no answer»
const ask = async (p, method = 'GET') => {
  const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 8000);
  try { const r = await fetch(`${base}/api/file/raw?path=${encodeURIComponent(p)}`, { method, signal: ac.signal }); return { status: r.status, body: method === 'HEAD' ? '' : await r.text() }; }
  catch (e) { return { status: e && e.name === 'AbortError' ? 'no answer' : 'threw ' + String((e && e.message) || e) }; }
  finally { clearTimeout(tm); }
};
try {
  const rp = await ask(pipe), rh = await ask(pipe, 'HEAD'), rd = await ask(dirP), rf = await ask(png);
  ok(made && rp.status === 415 && /Not a regular file \(a pipe\): pipe\.png/.test(rp.body) && rh.status === 415,
    'a PIPE named as a picture is refused by name (415, «a pipe») from the stat, before anything opens it; a HEAD the same', { made, rp, rh });
  ok(rd.status === 415 && /\(a folder\)/.test(rd.body) && rf.status === 200, 'a folder is refused the same; a regular file is still served (the control: the refusal is the kind\'s, not every path\'s)', { rd, rf: rf.status });
} finally { srv.closeAllConnections?.(); await new Promise((r) => srv.close(() => r())); POOL.close(); fs.rmSync(TR, { recursive: true, force: true }); }

console.log('— the Doc window reads a picture by THE one resolver (r5724: no second copy)');
const DWM = await import(pathToFileURL(path.join(REPO, 'src/lib/doc-window-model.js')).href);
ok(DWM.localImagePath('~/x.png', '/home/u/flow/doc.md') === '~/x.png' && DWM.localImagePath('img/a.png', '/p/docs/A.md') === '/p/docs/img/a.png' && DWM.localImagePath('https://e.test/a.png', '/p/A.md') === '',
  'the Doc window\'s localImagePath (its reading pane, its export) IS mdImageTarget: a tilde is the tilde\'s now (the release read «~/x.png» as a folder beside the file)', DWM.localImagePath('~/x.png', '/home/u/flow/doc.md'));
const dwm = read('src/lib/doc-window-model.js'), dwu = read('src/lib/doc-window-ui.js');
ok(/import \{ mdImageTarget \} from '\.\/md-images\.js';/.test(dwm) && /const tg = mdImageTarget\(src, \{ filePath: docPath \}\);/.test(dwm), 'PIN: localImagePath delegates to the one resolver');
ok(/import \{ mdImageTarget, mdImageUrl, imgSource \} from '\.\/md-images\.js';/.test(dwu) && /const raw = node\.attrs\.src, tg = raw \? mdImageTarget\(raw, \{ filePath: path \}\) : \{ kind: 'none' \};\n\s+const kept = tg\.kind === 'keep' \? safeImageSrc\(raw\) : null;/.test(dwu) && !/joinRel|const dirOf/.test(dwu) && !/'\/api\/file\/raw/.test(dwu),
  'PIN: the Doc window\'s figure view resolves by the same resolver FIRST (safeImageSrc only on the remote road: r5841 (1)) and builds every picture\'s address by mdImageUrl (its own joinRel / dirOf copy gone)');
ok((dwu.match(/querySelectorAll\('img\[src\], img\[data-md-drive\]'\)/g) || []).length === 2 && (dwu.match(/localImagePath\(imgSource\(img\), path\)/g) || []).length === 2 && !/\.loading = 'lazy'|setAttribute\('loading', 'lazy'\)/.test(dwu), // stale-pins: kept (the Doc window's lazy lines are asserted GONE — r6016)
  'PIN: the Doc window\'s reading view and its export read a drive picture too (the source the one sanitizer set aside); its figure and a raw block\'s picture are asked AT THE OPEN, as at the release (r6016: a late picture moved the text under a click) — the preview alone is lazy');
ok(/else if \(kept && !kept\.startsWith\('\/\/'\)\) img\.src = kept; else fig\.classList\.add\('doc-img-broken'\);/.test(dwu),
  'PIN: the Doc window\'s figure never fetches a protocol-relative picture (//host/x.png: the dashed box, as the release showed it; nothing new from another origin)');

console.log('— its words in zh + ja');
const zh = (await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-zh.js')).href)).default, ja = (await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-ja.js')).href)).default;
const keys = [...mi.matchAll(/\bt\('((?:[^'\\]|\\.)+)'/g)].map((m) => m[1].replace(/\\'/g, "'"));
const missing = keys.filter((k) => !(zh && zh[k]) || !(ja && ja[k]));
ok(keys.length >= 8 && missing.length === 0, `every word the preview says of a picture (${keys.length}) has zh + ja`, missing);

report();
