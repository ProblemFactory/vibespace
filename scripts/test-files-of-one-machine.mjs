#!/usr/bin/env node
// A FILES WINDOW ACTS ON THE MACHINE ITS LIST WAS READ FROM (主开发 r20098, 2027-01-01). Two devices of one person show one desktop. One puts a Files window on another machine; the same path is there too (one user name on both gives one home), so the other
// device never read again: its old list stood, pointed at the new machine, and Delete removed a file of that name there. Now the list goes with its machine (src/lib/file-explorer.js setHost), the folder is read anew wherever the machine is another one (`follow`, called by
// src/lib/layout.js), every act takes where its list was read from and is not done where the window shows something else by now (`_acts`), and a delete's question names the machine.
//   ① the other device moves the window: the old rows and what was picked go at once; Delete, a menu that was open, a paste: nothing is sent, and it is said. RED: the old list pointed at the new machine
//   ② its list comes: the acts are of that machine, and the question says which; with this machine alone the question is as it was
//   ③ a list of the machine before that comes late is not shown · ④ the new machine does not answer: nothing is made or removed on either · ⑤ another folder of the same machine: the menu that was open does nothing to the new one
//   ⑥ every act carries the machine of its list · a folder of another machine opens, and is kept as a bookmark, as that machine's
import { scratch, anchored } from './scratch.mjs';   // FIRST (B-ba47): a home of its own before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { checker } from './lib/check.mjs';
import { installPageDom } from './lib/page-dom.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), { ok, report } = checker(), J = JSON.stringify, ROOT = scratch('files-of-one-machine'), src = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
/** the window's own module with its neighbours, but for the viewer of files (it brings every reader of documents): `text` = a copy of it */
const require = createRequire(import.meta.url), esbuild = require('esbuild'); let built = 0;
const pageOf = async (text) => { const r = await esbuild.build({ stdin: { contents: text, resolveDir: path.join(REPO, 'src/lib'), sourcefile: 'file-explorer.js', loader: 'js' }, bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent', plugins: [{ name: 'viewer', setup(b) { b.onResolve({ filter: /file-viewer\.js$/ }, () => ({ path: 'viewer', namespace: 'none' })); b.onLoad({ filter: /.*/, namespace: 'none' }, () => ({ contents: 'export const FileViewer = {};' })); } }] }), f = path.join(ROOT, `page-${++built}.mjs`); fs.mkdirSync(ROOT, { recursive: true }); fs.writeFileSync(f, r.outputFiles[0].text); return import(pathToFileURL(f).href); };
const P = installPageDom(), EX = 'src/lib/file-explorer.js', { FileExplorer } = await pageOf(src(EX)), DIR = '/home/me/work', WORDS = (m) => `written on ${m}\n`;
const turns = async (k = 8) => { for (let i = 0; i < k; i++) await new Promise((r) => setTimeout(r, 1)); };
/** two machines with the same folder, and a window of one page on it. `hold`: this listing waits · `away`: machines that do not answer */
let n = 0;
const world = async (Cls = FileExplorer, { names = { m1: 'the old box', m2: 'the new box' } } = {}) => {
  const root = path.join(ROOT, 'w' + (++n)), at = (m, p) => path.join(root, m || 'here', p), sent = [], held = new Map(), away = new Set(), asked = [];
  for (const m of ['m1', 'm2', 'here']) { fs.mkdirSync(at(m, DIR + '/sub'), { recursive: true }); for (const f of ['report.txt', `only-${m}.txt`, 'sub/report.txt']) fs.writeFileSync(at(m, `${DIR}/${f}`), WORDS(m)); }
  const json = (o, status = 200) => ({ ok: status === 200, status, json: async () => o });
  globalThis.fetch = async (url, o = {}) => {
    const u = new URL(url, 'http://x'), q = u.searchParams, b = o.body ? JSON.parse(o.body) : {}, host = q.get('host') || b.host || '', p = q.get('path');
    if (u.pathname === '/api/files') { const k = `${host}:${p}`; if (held.has(k)) await held.get(k); if (away.has(host)) return json({ error: 'that machine does not answer', code: 'host-unreachable' }, 400); return json({ path: p, items: fs.readdirSync(at(host, p), { withFileTypes: true }).map((e) => ({ name: e.name, isDirectory: e.isDirectory(), size: 1 })) }); }
    if (u.pathname === '/api/file/info') return json({ error: 'no' }, 400);
    sent.push([o.method || 'GET', u.pathname, host, p || b.oldPath || b.src || b.path || (b.paths || []).join()]); if (u.pathname === '/api/file' && o.method === 'DELETE') fs.rmSync(at(host, p), { recursive: true }); return json({ success: true });
  };
  const ex = Object.create(Cls.prototype), win = { id: 'w1', _explorerHost: 'm1', _openSpec: {} }, opened = []; Object.assign(ex, { winInfo: win, app: { wm: { setTitle() { } }, openFile: (...x) => opened.push(x), openEditor: (...x) => opened.push(x), openFileExplorer: (...x) => opened.push(x) }, _host: 'm1', _listHost: null, currentPath: '', items: [], _navSeq: 0, _selection: new Set(), _selAnchor: null, _hostNames: names, _bookmarks: [], _activeUploads: new Map(),
    listEl: P.document.createElement('div'), _hostSelect: { value: 'm1', selectedOptions: [], options: [] }, _renderItems() { ex.listEl.textContent = ex.items.map((i) => i.name).join(' '); }, _drawPath() { }, _renderBookmarks() { }, _saveBookmarks() { }, _applySelectionClasses() { }, _buildMenu: (x, y, items) => { ex.menu = items; return null; }, _updateUploadRing() { } });
  await ex.navigate(DIR); const said = () => [...P.document.querySelectorAll('#global-toasts > *')].map((e) => e.textContent).join(' | '), quiet = () => { for (const e of [...P.document.querySelectorAll('#global-toasts > *')]) e.remove(); }, question = () => { const d = [...P.document.querySelectorAll('.dialog-hint')].filter((e) => !e.classList.contains('hidden')).at(-1); return d ? d.textContent : ''; }, yes = () => [...P.document.querySelectorAll('.btn-create')].at(-1).onclick();
  const row = (label) => ex.menu.find((i) => String(i.label || '').startsWith(label)).action, hold = (host, p = DIR) => { let go = null; held.set(`${host}:${p}`, new Promise((r) => { go = r; })); return () => { held.delete(`${host}:${p}`); go(); }; };
  return { ex, win, at, sent, away, hold, said, quiet, question, yes, row, opened, has: (m, f = 'report.txt') => fs.existsSync(at(m, `${DIR}/${f}`)), menuOn: (name, isDir = 'false') => ex._showContextMenu(1, 1, { name, isDir }) };
};

console.log('① the other device puts the window on another machine, where the same path is');
const moved = async (Cls) => {
  const w = await world(Cls), { ex } = w; ex._selection = new Set(['report.txt']); ex._renderOrder = ['report.txt']; w.menuOn('report.txt'); const open = w.row('Delete'), go = w.hold('m2'), before = ex.listEl.textContent; w.quiet();
  ex.follow('m2', DIR); const at = { rows: /report|only/.test(ex.listEl.textContent), picked: ex._selection.size, items: ex.items.length, all: ex._renderOrder.length };
  ex._selection = new Set(['report.txt']); const pressed = [ex._deleteSelection(), open()]; await turns(); const asked = w.question(); if (asked) w.yes(); await turns(); if (w.question()) w.yes(); await Promise.all(pressed); const said = w.said(), sent = w.sent.slice(); go(); await turns();
  return { w, before, at, asked, said, sent, left: [w.has('m1'), w.has('m2')] };
};
{
  const g = await moved(FileExplorer); ok(/report\.txt/.test(g.before) && J(g.at) === J({ rows: false, picked: 0, items: 0, all: 0 }), 'the rows of the machine before, what was picked in them and what «Select all» takes go at once', { before: g.before, at: g.at });
  ok(!g.sent.length && !g.asked && /has not been read yet/.test(g.said) && g.left.every(Boolean), 'Delete by its key, and in the menu that was open: nobody is asked, nothing is sent, and it is said; the file stands on both', { sent: g.sent, asked: g.asked, said: g.said });
  const before = [["    this._navSeq++; this._listHost = null; this.items = []; this._renderOrder = []; this._selection.clear(); this._selAnchor = null; if (this._selectMode) this._exitSelectMode();\n", ''], ["if (dir && (other || this.winInfo._explorerPath !== dir))", 'if (dir && this.winInfo._explorerPath !== dir)'], ["    const here = at || this._here(), read = this._listHost !== null && this._listHost === (this._host || '');\n", '    return this._here(); const here = null, read = false;\n'], ["    this.listEl.style.opacity = ''; this.listEl.innerHTML = `<div class=\"empty-hint\">${escHtml(t('Loading…'))}</div>`;\n", '']].reduce((t, [a, b]) => anchored(t, a, b, 'as it was'), src(EX));
  const RED = (await pageOf(before)).FileExplorer, r = await moved(RED); ok(r.at.rows && r.sent.some((s) => s[0] === 'DELETE' && s[2] === 'm2') && !r.left[1] && r.left[0], 'RED CONTROL (as it was): the old list stands, and the file of that name is removed on the other machine', { at: r.at, sent: r.sent, left: r.left });
}

console.log('② its list has come');
{
  const w = await world(), { ex } = w; ex.follow('m2', DIR); await turns(); ok(ex._listHost === 'm2' && /only-m2/.test(ex.listEl.textContent) && !/only-m1/.test(ex.listEl.textContent), 'the same path is read anew, from the machine it is on now', ex.listEl.textContent);
  w.menuOn('report.txt'); const one = w.row('Delete')(); await turns(); const q1 = w.question(); w.yes(); await one; ex._selection = new Set(['only-m2.txt', 'sub']); const two = ex._deleteSelection(); await turns(); const q2 = w.question(); w.yes(); await two;
  ok(q1 === 'Delete "report.txt" on the new box?' && q2 === 'Delete 2 items on the new box? Folders are removed with all contents.' && w.sent.every((s) => s[2] === 'm2') && !w.has('m2') && !w.has('m2', 'only-m2.txt') && w.has('m1') && w.has('m1', 'sub'), 'a delete asks with the machine\'s name, and is of that machine alone', { q1, q2, sent: w.sent });
  await turns(); ex.follow('', DIR); await turns(); ex._selection = new Set(['report.txt']); const here = ex._deleteSelection(); await turns(); const q3 = w.question(); w.yes(); await here; const a = await world(FileExplorer, { names: {} }); a.ex.follow('', DIR); await turns(); a.ex._selection = new Set(['report.txt']); const alone = a.ex._deleteSelection(); await turns(); const q4 = a.question(); a.yes(); await alone;
  ok(q3 === 'Delete "report.txt" on this machine?' && q4 === 'Delete "report.txt"?', 'this machine is named too where there are others; who has no other reads the question as it was', { q3, q4 });
}

console.log('③ ④ ⑤ a list that is late, a machine that does not answer, another folder');
{
  const w = await world(), { ex } = w, late = w.hold('m1', DIR + '/sub'); void ex.navigate(DIR + '/sub'); await turns(2); ex.follow('m2', DIR); await turns(); late(); await turns(); ok(ex.currentPath === DIR && ex._listHost === 'm2' && /only-m2/.test(ex.listEl.textContent), 'a list of the machine before that comes behind the change is not shown', { dir: ex.currentPath, list: ex.listEl.textContent });
  const k = await world(), slow = k.hold('m2'), draw = () => { try { FileExplorer.prototype._renderItems.call(k.ex); } catch { k.ex.listEl.textContent = 'drawn'; } return k.ex.listEl.textContent; }; k.ex.follow('m2', DIR); const waits = draw(); k.ex._listHost = 'm2'; const drawn = draw(); ok(/Loading/.test(waits) && !/Loading/.test(drawn), 'an upload that ends before the list came draws nothing: never «empty» for a folder that was not read', { waits, drawn }); slow(); await turns();
  const v = await world(); v.away.add('m2'); v.ex.follow('m2', DIR); await turns(); v.quiet(); v.ex._selection = new Set(['report.txt']); await v.ex._deleteSelection(); await v.ex.createFile(); await v.ex.createDir(); await v.ex._paste(null, { op: 'copy', paths: [DIR + '/x'], host: 'm1' }); await turns(); ok(!v.sent.length && !v.question() && /has not been read yet/.test(v.said()) && v.ex.pasteOffer() === null && v.has('m1') && v.has('m2'), 'the new machine does not answer: nothing is made, moved or removed on either, and it is said', { sent: v.sent, said: v.said() });
  const u = await world(); u.menuOn('report.txt'); const open = u.row('Delete'); await u.ex.navigate(DIR + '/sub'); u.quiet(); await open(); await turns(); ok(!u.sent.length && !u.question() && /shows another folder by now/.test(u.said()), 'the window went to another folder while a menu was open: its Delete does nothing to the file of that name there', { said: u.said(), asked: u.question() });
}

console.log('⑥ every act is of the machine its list was read from');
{
  const w = await world(), { ex } = w; ex._selection = new Set(['report.txt']); ex.app._fileClipboard = null; ex._clipboardSet('cut'); const clip = ex.app._fileClipboard; await ex._duplicate('report.txt'); const re = ex._rename('report.txt'); await turns(); [...P.document.querySelectorAll('input')].at(-1).value = 'new.txt'; w.yes(); await re; await turns();
  ok(clip.host === 'm1' && clip.paths[0] === `${DIR}/report.txt` && J(w.sent.map((s) => s.slice(1, 3))) === J([['/api/file/copy', 'm1'], ['/api/rename', 'm1']]), 'cut, duplicate and rename carry that machine', { clip, sent: w.sent });
  w.menuOn('sub', 'true'); w.row('Open in new window')(); w.row('☆ Add to bookmarks')(); ok(w.opened[0][0] === `${DIR}/sub` && w.opened[0][1].host === 'm1' && J(ex._bookmarks) === J([{ label: 'sub', path: `${DIR}/sub`, host: 'm1' }]), 'a folder of another machine opens in a new window, and is kept as a bookmark, as that machine\'s', { opened: w.opened, kept: ex._bookmarks });
  w.opened.length = 0; w.menuOn('report.txt'); for (const x of ['Open', 'Edit', 'Open as Hex']) w.row(x)(); ok(J(w.opened.map((o) => [o[0], o[2].host, o[2].attended, !!o[2].hex])) === J([false, false, true].map((hex) => [`${DIR}/report.txt`, 'm1', true, hex])), 'Open, Edit and Open as Hex are of that machine, and each is the person\'s own press', w.opened);
  const L = src('src/lib/layout.js'); ok(/win\._explorer\?\.follow\(rwHost, rw\.explorerPath \|\| ''\);/.test(L) && !/_explorer\.(?:setHost|navigate)\(/.test(L), 'the layout has that one way to move the window');
}
P.restore();
report('test-files-of-one-machine');
process.exit(process.exitCode || 0);
