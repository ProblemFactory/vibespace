#!/usr/bin/env node
// A MARKDOWN PREVIEW SHOWS ITS PICTURES (the owner, 2026-11-28; 主开发 r5721) — PURE legs over src/lib/md-images.js (where an
// <img> source points, the route that opens it) + source pins on its two doors (the code editor's preview, the file viewer's
// by-URL markdown). The page itself — the picture PAINTED, its refusal's words, a press opening the viewer — is the heavy
// chrome suite's (scripts/test-chat-mermaid-chrome.mjs ⑬ / ⑭).
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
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

console.log('— the Doc window reads a picture by THE one resolver (r5724: no second copy)');
const DWM = await import(pathToFileURL(path.join(REPO, 'src/lib/doc-window-model.js')).href);
ok(DWM.localImagePath('~/x.png', '/home/u/flow/doc.md') === '~/x.png' && DWM.localImagePath('img/a.png', '/p/docs/A.md') === '/p/docs/img/a.png' && DWM.localImagePath('https://e.com/a.png', '/p/A.md') === '',
  'the Doc window\'s localImagePath (its reading pane, its export) IS mdImageTarget: a tilde is the tilde\'s now (the release read «~/x.png» as a folder beside the file)', DWM.localImagePath('~/x.png', '/home/u/flow/doc.md'));
const dwm = read('src/lib/doc-window-model.js'), dwu = read('src/lib/doc-window-ui.js');
ok(/import \{ mdImageTarget \} from '\.\/md-images\.js';/.test(dwm) && /const tg = mdImageTarget\(src, \{ filePath: docPath \}\);/.test(dwm), 'PIN: localImagePath delegates to the one resolver');
ok(/import \{ mdImageTarget, mdImageUrl \} from '\.\/md-images\.js';/.test(dwu) && /const tg = src \? mdImageTarget\(src, \{ filePath: path \}\)/.test(dwu) && !/joinRel|const dirOf/.test(dwu) && !/'\/api\/file\/raw/.test(dwu),
  'PIN: the Doc window\'s figure view resolves by the same resolver and builds every picture\'s address by mdImageUrl (its own joinRel / dirOf copy gone)');
ok(/else if \(tg\.kind === 'keep' && !src\.startsWith\('\/\/'\)\) img\.src = src; else fig\.classList\.add\('doc-img-broken'\);/.test(dwu),
  'PIN: the Doc window\'s figure never fetches a protocol-relative picture (//host/x.png: the dashed box, as the release showed it; nothing new from another origin)');

console.log('— its words in zh + ja');
const zh = (await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-zh.js')).href)).default, ja = (await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-ja.js')).href)).default;
const keys = [...mi.matchAll(/\bt\('((?:[^'\\]|\\.)+)'/g)].map((m) => m[1].replace(/\\'/g, "'"));
const missing = keys.filter((k) => !(zh && zh[k]) || !(ja && ja[k]));
ok(keys.length >= 8 && missing.length === 0, `every word the preview says of a picture (${keys.length}) has zh + ja`, missing);

report();
