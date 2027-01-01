#!/usr/bin/env node
// WHAT IS TYPED WHILE THE EDITOR READS ITS FILE AGAIN STAYS (主开发 r20098, 2027-01-01). A file that another program changed is read again by itself where nothing is unsaved; what was typed while that read was out was replaced, and the mark said saved. And while it was out no typing was marked at all:
// a read that failed left typed text that counted as saved, for the next one to take (src/lib/code-editor.js reloadFromDisk, _docMoved).
//   ① typed while the watch's own read is out: the text stays, unsaved, and the line says that the disk has another one. RED: as it was · ② the same while a read that somebody pressed is out, also behind their yes to lose what stood there · ③ the read fails: what was typed is unsaved, and the next read does not take it
//   ④ nothing typed, or typed and taken back: the file's text is laid, and nothing is unsaved · ⑤ saved while the read was out, or the disk as it was: the text stays, and no other version is told of · closed meanwhile: nothing
// In process: the real module with the real text and its changes (@codemirror/state); what a browser draws of it is not asked here.
import { scratch, anchored } from './scratch.mjs';   // FIRST (B-ba47): a home of its own before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { checker } from './lib/check.mjs';
import { installPageDom } from './lib/page-dom.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), esbuild = require('esbuild'), { ok, report } = checker(), J = JSON.stringify, ROOT = scratch('editor-typed'), CE = 'src/lib/code-editor.js', CODE = fs.readFileSync(path.join(REPO, CE), 'utf8');
/** the editor's own module with its neighbours, and the text's own library beside it, in one piece: both must be the same copy */
let built = 0; const P = installPageDom();
const editorOf = async (text) => { const r = await esbuild.build({ stdin: { contents: `${text}\nexport { CodeEditor as __Editor, EditorState as __State };\n`, resolveDir: path.join(REPO, 'src/lib'), sourcefile: 'code-editor.js', loader: 'js' }, bundle: true, write: false, format: 'esm', platform: 'browser', logLevel: 'silent' }), f = path.join(ROOT, `editor-${++built}.mjs`); fs.mkdirSync(ROOT, { recursive: true }); fs.writeFileSync(f, r.outputFiles[0].text); return import(pathToFileURL(f).href); };
const NOW = await editorOf(CODE), turns = async (k = 6) => { for (let i = 0; i < k; i++) await new Promise((r) => setTimeout(r, 1)); };
const MINE = 'the text as it was opened\n', DISK = 'another program wrote this\n';
/** one editor of a file. `read`: what the file says at the next read, held till `go` */
const open = (M, { mod = false } = {}) => {
  const ed = Object.create(M.__Editor.prototype), el = () => P.document.createElement('div'), said = []; let doc = M.__State.create({ doc: MINE }), go = null, fails = false, disk = DISK;
  const view = { get state() { return doc; }, scrollDOM: { scrollTop: 0 }, dispatch(spec) { const tr = doc.update(spec); doc = tr.state; ed._docMoved(tr); } };
  Object.assign(ed, { winInfo: {}, filePath: '/home/me/notes.md', _host: '', editorView: view, modified: mod, _reloading: false, _savedText: MINE, _diskMtime: 1000, _isReadOnly: false, saveIndicator: el(), _diskChip: el(), _unknownLine: el(), _formatStatus: (w) => said.push(w), _previewing: false }); ed._diskChip.style.display = 'none';
  const json = (o) => ({ ok: true, status: 200, json: async () => o });
  globalThis.fetch = async (url) => { if (String(url).startsWith('/api/file/info')) return json({ modified: new Date(5000).toISOString() }); await new Promise((r) => { go = r; }); if (fails) return json({ error: 'the drive does not answer' }); return json({ content: disk }); };
  return { ed, said, type: (t, at = 0) => view.dispatch({ changes: { from: at, insert: t } }), back: (n) => view.dispatch({ changes: { from: 0, to: n } }), text: () => doc.doc.toString(), go: async () => { await turns(2); go(); await turns(); }, fail: (v) => { fails = v; }, disk: (v) => { disk = v; }, facts: () => ({ text: doc.doc.toString(), unsaved: ed.modified, told: ed._diskChip.style.display !== 'none' }) };
};

console.log('① typed while its own read is out');
const typed = async (M, auto = true) => { const e = open(M), read = e.ed.reloadFromDisk(auto ? { auto: true } : {}); await turns(2); e.type('a new thought · '); const marked = e.ed.modified; await e.go(); await read; return { marked, ...e.facts(), said: e.said.join() }; };
{
  const g = await typed(NOW); ok(J(g) === J({ marked: true, text: 'a new thought · ' + MINE, unsaved: true, told: true, said: 'Not reloaded: you typed meanwhile, and your text stays' }), 'the text stays and is unsaved, and the line says that the disk has another one', g);
  const AS_WAS = await editorOf([["if (!view.state.doc.eq(was)) {", 'if (false) {'], ["if (!update.docChanged || this._laying) return;", 'if (!update.docChanged || this._reloading) return;']].reduce((t, [a, b]) => anchored(t, a, b, 'as it was'), CODE)), r = await typed(AS_WAS);
  ok(r.text === DISK && r.unsaved === false && r.marked === false, 'RED CONTROL (as it was): it is replaced, and counts as saved', r);
}
console.log('② a read that somebody pressed');
{
  const g = await typed(NOW, false); ok(g.text === 'a new thought · ' + MINE && g.unsaved && g.told, 'pressed with nothing unsaved: what is typed behind the press stays', g);
  const e = open(NOW, { mod: true }); e.type('old words · '); const read = e.ed.reloadFromDisk(); await turns(); [...P.document.querySelectorAll('.btn-create')].at(-1).onclick(); await turns(2); e.type('newer words · '); await e.go(); await read; const f = e.facts();
  ok(f.text === 'newer words · old words · ' + MINE && f.unsaved && f.told, 'behind their yes to lose what stood there: what they type after it is new, and nothing of the box is taken', f);
}
console.log('③ the read fails');
{
  const e = open(NOW), read = e.ed.reloadFromDisk({ auto: true }); e.fail(true); await turns(2); e.type('kept · '); await e.go(); await read; const first = e.facts(); e.fail(false); await e.ed.reloadFromDisk({ auto: true }); await turns(); const f = e.facts();
  ok(first.unsaved && f.text === 'kept · ' + MINE && f.unsaved, 'what was typed is unsaved, so the next read by itself does not take it', { first, f });
}
console.log('④ nothing typed');
{
  const e = open(NOW), read = e.ed.reloadFromDisk({ auto: true }); await e.go(); await read; const a = e.facts(), b = open(NOW), r2 = b.ed.reloadFromDisk({ auto: true }); await turns(2); b.type('xy'); b.back(2); await b.go(); await r2; const c = b.facts(), want = { text: DISK, unsaved: false, told: false };
  ok(J(a) === J(want) && J(c) === J(want) && b.ed.saveIndicator.textContent === '' && e.ed._savedText === DISK, 'the file\'s text is laid and nothing is unsaved, also where something was typed and taken back', { a, c, word: b.ed.saveIndicator.textContent });
}
console.log('⑤ no other version to tell of');
{
  const e = open(NOW), read = e.ed.reloadFromDisk({ auto: true }); await turns(2); e.type('mine · '); e.ed._saveSeq = 1; e.ed.modified = false; await e.go(); await read; const saved = e.facts();
  const s = open(NOW), r2 = s.ed.reloadFromDisk(); s.disk(MINE); await turns(2); s.type('mine · '); await s.go(); await r2; const same = s.facts(); const c = open(NOW), r3 = c.ed.reloadFromDisk({ auto: true }); await turns(2); c.ed.editorView = null; await c.go(); await r3;
  ok(saved.text === 'mine · ' + MINE && !saved.told && !saved.unsaved && same.text === 'mine · ' + MINE && same.unsaved && !same.told && c.text() === MINE && !c.said.length, 'saved while the read was out; the disk is as it was; closed meanwhile: the text stays, and nobody is told of another version', { saved, same, closed: c.facts(), said: c.said });
}
P.restore();
report('test-editor-typed-while-read');
process.exit(process.exitCode || 0);
