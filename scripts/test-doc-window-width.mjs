#!/usr/bin/env node
// THE DOC WINDOW'S WIDTH + LEAVING RULES (lane doc-window-width-export, 2.369.239 — owner 2026-10-08 "为啥左右这么多空白，
// 缺少下载和导出功能": a 1872 px window showed a centred 76ch column, ≈ 390 px empty each side, a 4-column table clipped at
// its right edge, and no Download / Export / Print). PURE legs over src/lib/doc-window-model.js + source pins on the
// window (src/lib/doc-window-ui.js, src/lib/doc-window.js):
//   §1 the width model: Fit is the default (column = pane − 2×32 px), Comfortable = the 76ch measure, a phone is always Fit
//      with a 12 px gutter; the device's remembered choice; RED CONTROL: a patched copy that keeps the fixed measure for Fit.
//   §2 the table rule: the wrapper scrolls (overflow-x auto), the first column stays (sticky) — and the window wears it.
//   §3 leaving: Download .md = the existing /api/download route (test-raw-filename's census lists it); Export HTML / Print =
//      ONE self-contained document (no script; tokens + styles inlined; the print sheet) built from the ONE sanitizer's
//      output; a fragment that still carries a script / handler / javascript: link is refused (belt); local images inline.
//   §4 the window's pins: the ⋯ always shown at the bar's right with the doc's own rows; the print frame sandbox has no
//      allow-scripts; sanitizeHtml rides in from the main bundle (deps), no second DOMPurify; no .docx row.
//   §5 (lane doc-print-fidelity, 2.369.241 — owner "你这个存为PDF效果很差": a lane brief printed as clipped monospace boxes,
//      scrollbars painted, "1 page"): the export READS THE SOURCE (readingHtml: marked + the one sanitizer), never the
//      editor's DOM — the brief fixture (scripts/fixtures/doc-print/lane-brief.md) ⇒ an <h1> first, an <ol> of 4 items with
//      inline code + bold, NO raw block, its /p/<id> kept as text (placeholderHtml); RED CONTROL: the editor's DOM exported
//      again (the raw blocks the wheel carries) ⇒ red. The print sheet as text: pre / code / cells wrap, nothing overflow:auto
//      or fixed-height under print, a wide table steps its type down (colsBand), images bounded, a pre may break; RED CONTROL:
//      a patched sheet without the pre wrap.
//   §6 (lane doc-raw-blocks, 2.369.246 — owner "这个会莫名其妙变成源码的问题还没修复": a GFM table whose cells held <code>
//      read as a grey source block): READING NEVER SHOWS SOURCE — the owner's shape (scripts/fixtures/doc-wheel/31-…)
//      is a real table in the editor AND in the reading export; a block the wheel still carries as written (a <details>,
//      front matter, an unmatched tag) is drawn by rawReading (readingHtml: the house renderer + THE sanitizer), a block
//      that reads as nothing (a comment) shows its source with the chip saying so; the window's node view wears it.
//      r2 ruling: an UNPAIRED inline open tag (the owner's bare `PR-<code>-nn`) is TEXT in the reading — the fixture's second
//      table shows `STEP-<code>-nn` as written, no <code> element opened (the editor kept that table raw until lane
//      doc-table-native, 2.369.267: a LITERAL TAG — a placeholder `<absent>` or an unpaired open tag — is TEXT in the editor
//      too, ONE predicate `literalTag`; both tables of fixture 31 are tables; a `</name>` inside a code span closes nothing).
//      The chip says what the block is: "{kind} · shown as its content · edit source" / "· cannot be shown, source below".
//      RED CONTROLS: the editor's DOM exported (its raw blocks) ⇒ red; a rawReading that skips the sanitizer ⇒ red; the
//      reader without its unpaired-tag rule ⇒ the cell's tail in code type ⇒ red; a close inside a code span counted ⇒ red.
//   ⑦ (lane doc-comment-raw-block, 2.369.258 — owner 2026-10-12 "这个html部分无法批注"): every block of a document is
//      commentable; what the person selected is the quote. rawCommentAnchor's table: a click on a raw block (its
//      NodeSelection) ⇒ the block's anchor, the quote = its kind + its source (≤ 200); a DOM selection inside its body ⇒
//      the selected text, the line moved by the source lines before it when the box shows the source; an end outside the
//      block (a paragraph + the block) or two blocks ⇒ refused 'text' (the editor's TEXT rule wins); an open source box ⇒
//      refused 'editing'; rawCommentTarget finds the block again after a reload / an edit above it. RED CONTROL: the
//      window's selNow without the raw branch ⇒ a click on the block offers nothing.
//   ⑧ (lane doc-link-bubble, 2.369.261 — owner 2026-10-12 "markdown富文本编辑器里url无法点击和编辑"): a link OPENS and EDITS —
//      linkBarModel's table (the bar's acts: editable / read-only / a refused address), clipHref (48 code points, the middle
//      elided), linkPlan (the Link door as data: EDIT an existing link — address, text — never remove it; ADD on a selection /
//      at a bare caret; every safeHref refusal on the Edit path); RED CONTROL: the pre-lane door (unsetLink) fails the EDIT row.
//      Pins: one door (toolbar / Ctrl+K / the bar), the bar keyed to the caret, read-only opens, the palette steps aside for
//      [data-own-mod-k], SafeLink autolink/paste only for a URL with its scheme. The chrome half = test-doc-window.mjs §14.
// Run: node scripts/test-doc-window-width.mjs   (in-process, ~0.06 s; the chrome half = scripts/test-doc-window.mjs §10)
import './scratch.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { verdictOf, gateOf } from './lib/check.mjs';
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const rd = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + (e !== undefined ? ' — ' + JSON.stringify(e).slice(0, 400) : '')); } };
const section = (t) => console.log('\n' + t);
const MODEL = path.join(REPO, 'src/lib/doc-window-model.js');
const besideCopy = (dir) => { for (const m of fs.readFileSync(MODEL, 'utf8').matchAll(/from '\.\/([\w.-]+\.js)'/g)) fs.copyFileSync(path.join(path.dirname(MODEL), m[1]), path.join(dir, m[1])); }; // the model's own sibling imports beside each patched copy (r5721: ./md-images.js)
const M = await import(pathToFileURL(MODEL).href);

/** The width rules as one verdict list (empty = the rules hold) — run on the model and on a patched copy. */
function widthVerdicts(m) {
  const bad = [];
  const col = (winWidth, choice, phone, measurePx = 652) => { const r = m.columnRule({ choice, phone }); const avail = winWidth - 2 * r.gutter; return r.maxWidth === 'none' ? avail : Math.min(avail, measurePx); };
  if (m.widthChoice(null) !== 'fit' || m.widthChoice('') !== 'fit' || m.widthChoice('bogus') !== 'fit') bad.push('the default is not fit');
  if (m.widthChoice('comfortable') !== 'comfortable' || m.nextWidth('fit') !== 'comfortable' || m.nextWidth('comfortable') !== 'fit') bad.push('the choice does not flip');
  const fit = m.columnRule({ choice: 'fit' });
  if (fit.maxWidth !== 'none' || fit.gutter !== 32) bad.push('fit is not the pane minus 32 px each side: ' + JSON.stringify(fit));
  if (col(1811, 'fit', false) !== 1747) bad.push('fit at a 1811 px pane is not 1747: ' + col(1811, 'fit', false));
  if (col(1811, 'fit', false) < 1700) bad.push('fit at 1872 leaves < 1700 px');
  const c = m.columnRule({ choice: 'comfortable' });
  if (c.maxWidth !== 'calc(76ch + 64px)' || col(1811, 'comfortable', false) !== 652) bad.push('comfortable is not the 76ch measure: ' + JSON.stringify(c));
  const ph = m.columnRule({ choice: 'comfortable', phone: true });
  if (ph.choice !== 'fit' || ph.maxWidth !== 'none' || ph.gutter !== 12 || col(390, 'comfortable', true) !== 366) bad.push('a phone is not always fit with 12 px: ' + JSON.stringify(ph));
  return bad;
}

section('§1 the width model — Fit by default, Comfortable by choice, the phone always Fit');
ok(widthVerdicts(M).length === 0, 'Fit = the pane − 2×32 px (1811 → 1747), Comfortable = calc(76ch + 64px) (652 px at 15 px), a phone = Fit with 12 px (390 → 366); the default is Fit', widthVerdicts(M));
ok(M.WIDTH_KEY === 'vs-doc-width' && JSON.stringify(M.WIDTHS) === '["fit","comfortable"]', 'the choice is a DEVICE\'s (localStorage `vs-doc-width`), two values only');
const UI = rd('src/lib/doc-window-ui.js');
ok(gateOf(/widthChoice\(localStorage\.getItem\(WIDTH_KEY\)\)/.test(UI)) && gateOf(/localStorage\.setItem\(WIDTH_KEY, S\.width\)/.test(UI)) && !/userState|writeUserState|\/api\/user-state/.test(UI), 'the window reads + writes the choice in localStorage only — never user-state');
ok(gateOf(UI.includes('.doc-window[data-width="fit"] .doc-page{max-width:none}')) && gateOf(UI.includes('.doc-page{font-size:15px;max-width:calc(76ch + 64px)')) && verdictOf(UI.includes('.doc-window.doc-phone .doc-page{padding:18px 12px 80px}')), 'the window wears the rule: fit lifts the measure, comfortable keeps design 020\'s 76ch, the phone gutter is 12 px');
// RED CONTROL: the owner's bug as a patched copy — Fit that keeps the fixed measure
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-docwidth-'));
try {
  const src = fs.readFileSync(MODEL, 'utf8');
  const mut = src.replace("maxWidth: c === 'fit' ? 'none' : MEASURE", 'maxWidth: MEASURE');
  fs.writeFileSync(path.join(TMP, 'm.mjs'), mut); besideCopy(TMP);
  const bad = widthVerdicts(await import(pathToFileURL(path.join(TMP, 'm.mjs')).href));
  ok(mut !== src && bad.length >= 2, 'RED CONTROL: a copy whose Fit keeps the fixed 76ch measure (the shot\'s 1080 device px) fails the width rules', bad);
} finally { fs.rmSync(TMP, { recursive: true, force: true }); }

section('§2 a wide table scrolls in its own wrapper — never clipped');
ok(gateOf(/\.tableWrapper\{overflow-x:auto;[^}]*max-width:100%/.test(M.TABLE_CSS)) && verdictOf(/:is\(td,th\):first-child\{position:sticky;left:0/.test(M.TABLE_CSS)), 'TABLE_CSS: the wrapper scrolls horizontally, the first column is held (sticky)');
ok(gateOf(UI.includes('${TABLE_CSS}')) && !/\.tableWrapper\{overflow:hidden/.test(UI), 'the window\'s stylesheet carries TABLE_CSS (one rule for both widths)');

section('§3 leaving — the file itself, ONE self-contained HTML, the print sheet');
ok(M.downloadHref('', '/p/docs/A b.md') === '/api/download?path=%2Fp%2Fdocs%2FA+b.md' && M.downloadHref('h1', '/x.md') === '/api/download?host=h1&path=%2Fx.md', 'Download .md = the existing attachment route /api/download (host-aware) — no new URL shape');
ok(gateOf(/router\.get\('\/api\/download'/.test(rd('src/routes/files.js'))) && verdictOf(/\/api\/download\b/.test(rd('scripts/test-raw-filename.mjs'))), 'the route exists in src/routes/files.js and test-raw-filename\'s census already names it');
ok(M.exportName('report.md') === 'report.html' && M.exportName('a.markdown') === 'a.html' && M.exportName('../x/y') === '.._x_y.html' && M.exportName('') === 'document.html', 'the export is named by the document (<stem>.html)');
ok(M.localImagePath('img/a.png', '/p/docs/A.md') === '/p/docs/img/a.png' && M.localImagePath('../b.png?x=1', '/p/docs/A.md') === '/p/b.png' && M.localImagePath('/abs/c.png', '/p/A.md') === '/abs/c.png'
  && M.localImagePath('https://e.com/a.png', '/p/A.md') === '' && M.localImagePath('data:image/png;base64,AA', '/p/A.md') === '' && M.localImagePath('//cdn/x.png', '/p/A.md') === '', 'images beside the file are inlined (their /api/file/raw path); scheme / protocol-relative URLs are kept as written');
const body = '<h1>T</h1><div class="tableWrapper"><table><tbody><tr><th>a</th></tr></tbody></table></div><p><a href="https://e.com/k">k</a> one = two, onion=3</p><img src="data:image/png;base64,AA">';
const html = M.exportDocument({ title: 'A <b>.md', body, css: '.doc-page .ProseMirror h1{font-size:26px}', tokens: [['--text', '#ddd'], ['--bg-window', ' #111 '], ['--evil', 'red;}</style><script>'], ['nope', 'x']], font: 'Inter, sans-serif', wide: true });
ok(typeof html === 'string' && gateOf(html.startsWith('<!doctype html>')) && !/<script\b/i.test(html) && gateOf(html.includes('<title>A &lt;b&gt;.md</title>')) && gateOf(html.includes(':root{--text:#ddd;--bg-window:#111}')) && gateOf(html.includes('.doc-page .ProseMirror h1{font-size:26px}')) && gateOf(html.includes(body)) && verdictOf(html.includes('https://e.com/k')), 'Export HTML: ONE document — no script, the title escaped, the theme tokens inlined (a hostile token value dropped), the editor\'s styles inlined, links kept', html && html.slice(0, 300));
ok(gateOf(html.includes('@page{margin:16mm}')) && gateOf(/@media print\{[^]*max-width:none!important[^]*tr,img,blockquote,figure\{break-inside:avoid\}[^]*h1,h2,h3,h4,h5,h6\{break-after:avoid\}/.test(html)) && verdictOf(html.includes(M.TABLE_CSS)), 'the print sheet: 16 mm pages, full width, rows / figures not split, headings kept with the next; the table rule rides too');
ok(gateOf(M.exportDocument({ body, wide: false }).includes('max-width:calc(76ch + 64px)')) && verdictOf(M.exportDocument({ body, wide: true }).includes('max-width:none')), 'the export keeps the window\'s width (Fit = full, Comfortable = the measure)');
const hostile = ['<script>alert(1)</script>', '<img src=x onerror="alert(1)">', '<a href="javascript:alert(1)">x</a>', '<a href=\' javascript:x\'>y</a>', '<iframe src="data:text/html,<b>"></iframe>', '<form action="vbscript:x"></form>'];
ok(gateOf(hostile.every((h) => M.exportDocument({ body: '<p>ok</p>' + h }) === null)) && M.exportDocument({ body: '<p>javascript: is a word; onload = text &lt;script&gt;</p>' }) !== null, 'the belt: a fragment still carrying a script / an on* handler / a javascript:, vbscript: or data:text/html link is REFUSED (null); the words in text pass', hostile.map((h) => M.exportDocument({ body: h }) === null));

section('§4 the window — the ⋯ at the right, the one sanitizer, the print frame');
ok(gateOf(/moreAlways: \(\) => true/.test(UI)) && UI.indexOf("tool('width'") > UI.indexOf("bar.appendChild(btnStrip)") && UI.indexOf('bar.appendChild(more)') > UI.indexOf("tool('width'"), 'the bar\'s right end = comments · the width control · ⋯ (always shown: the doc\'s own rows live there)');
const rows = (UI.match(/row\('[a-z]+', t\('([^']+)'\)/g) || []).map((x) => x.replace(/^.*t\('/, '').replace(/'\)$/, ''));
ok(JSON.stringify(rows) === JSON.stringify(['Download .md', 'Export HTML', 'Print / Save as PDF', 'Copy as Markdown', 'Copy as HTML']) && !/docx/i.test(UI.slice(UI.indexOf('function leaveRows'), UI.indexOf('const dirtyNow'))), 'the ⋯ rows: Download .md · Export HTML · Print / Save as PDF · Copy as Markdown · Copy as HTML — no .docx row (a reader, no writer), no greyed row', rows);
ok(gateOf(/readingHtml\(sourceNow\(\), \{ Marked, sanitize: sanitizeHtml \}\)/.test(UI)) && !/S\.ed\.getHTML\(/.test(UI) && !/dompurify|from 'marked'/i.test(UI) && gateOf(/import \{ sanitizeHtml \} from '\.\/safe-html\.js';/.test(rd('src/lib/doc-window.js'))) && gateOf(/import \{ Marked \} from 'marked';/.test(rd('src/lib/doc-window.js'))) && verdictOf(/sanitizeHtml, copyText, Marked,/.test(rd('src/lib/doc-window.js'))), 'the export fragment = the SOURCE through the house renderer (marked) + THE one sanitizer (src/lib/safe-html.js), both handed in from the main bundle — the lazy entry carries no second copy, and never the editor\'s DOM');
ok(gateOf(/setAttribute\('sandbox', 'allow-same-origin allow-modals'\)/.test(UI)) && !/doc-print-frame[^\n]*allow-scripts/.test(UI) && verdictOf(/contentWindow\.print\(\)/.test(UI)), 'Print: a transient hidden frame, sandbox WITHOUT allow-scripts (nothing in the document runs), this window calls print()');
ok(verdictOf(/if \(dirtyNow\(\)\) \{[^]*t\('Save and download\?'\)[^]*if \(dirtyNow\(\)\) return;[^]*saveAs\(downloadHref\(host, path\), name\)/.test(UI)), 'an unsaved edit is saved first (or nothing downloads) — never a stale file');
ok((UI.match(/labelHtml/g) || []).length === 1 && verdictOf(/labelHtml: '<span class="doc-menu-ico">' \+ \(I\[icon\] \|\| ''\) \+ '<\/span>' \+ escH\(label\)/.test(UI)), 'the ONE labelHtml site = a trusted icons.js glyph + the ESCAPED words (the menu\'s SVG icons; every other word stays textContent)');
for (const lang of ['zh', 'ja']) {
  const D = rd(`src/lib/i18n-${lang}.js`);
  const miss = ['Download, export, print', 'Comfortable', 'Fit width', 'Download .md', 'Export HTML', 'Print / Save as PDF', 'Copy as Markdown', 'Copy as HTML', 'Save and download?', 'Save and download', 'Page width: Fit width — press for Comfortable', 'Page width: Comfortable — press for Fit width'].filter((k) => !D.includes(JSON.stringify(k) + ':'));
  ok(!miss.length, `the new words are in i18n-${lang}.js`, miss);
}
section('§5 print fidelity — the export READS the source (never the editor\'s DOM); the print sheet wraps everything');
const S = JSON.stringify;
const { Marked } = await import(pathToFileURL(path.join(REPO, 'node_modules/marked/lib/marked.esm.js')).href);
const BRIEF = rd('scripts/fixtures/doc-print/lane-brief.md');
// DOMPurify needs a DOM: here the sanitizer is the identity (the chrome half, test-doc-window §11, runs the real one)
const asRead = (src) => M.exportDocument({ title: 'lane-brief.md', body: M.readingHtml(src, { Marked, sanitize: (h) => h }), css: rd('src/lib/doc-window-ui.js').split('\n').filter((l) => l.startsWith('.doc-page .ProseMirror')).join('\n') });
/** The fixture's verdicts (empty = it prints as a document). */
function readingVerdicts(html) {
  if (!html) return ['no document'];
  const v = [], body = html.slice(html.indexOf('<article'));
  if (!/^<article class="ProseMirror doc-read"><h1>Lane pages-chip-groups — /.test(body)) v.push('the first line is not an <h1>');
  if (/doc-rawblock|data-raw-block/.test(body)) v.push('a raw block');
  const ol = /<ol>([^]*?)<\/ol>/.exec(body), lis = ol ? ol[1].split('<li>').slice(1) : [];
  if (lis.length !== 4) v.push('not an <ol> of 4 items');
  if (!lis.length || !lis.every((li) => /<code>/.test(li) && /<strong>/.test(li))) v.push('list items without inline code + bold');
  if ((body.match(/\/p\/&lt;id&gt;/g) || []).length < 4) v.push('the /p/<id> placeholders dropped');
  return v;
}
const read = asRead(BRIEF);
ok(readingVerdicts(read).length === 0, 'the brief fixture ⇒ an <h1> first, an <ol> of 4 items each with inline <code> + <strong>, NO raw block, every /p/<id> kept as text', readingVerdicts(read));
const tp = /<p>TESTS: fast — ([^]*?)<\/p>/.exec(read);
ok(!!tp && gateOf(/\nDOCS: /.test(tp[1])) && gateOf(/\nRules: /.test(tp[1])) && !/<pre/.test(tp[1]), 'the TESTS: / DOCS: / Rules: lines read as ONE paragraph (no blank line between them in the source; soft breaks wrap) — the shot\'s third code box');
// RED CONTROL: the editor's DOM exported again (rel239's exportBody) — the blocks the wheel carries as raw blocks come back
const D = await import(pathToFileURL(path.join(REPO, 'src/lib/doc-markdown.js')).href);
const escT = (x) => String(x).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const fromSpec = (spec, inner) => {
  if (typeof spec === 'string') return escT(spec);
  const [tag, ...rest] = spec; const at = rest[0] && typeof rest[0] === 'object' && !Array.isArray(rest[0]) ? rest.shift() : {};
  return `<${tag}${Object.entries(at).filter(([, x]) => x != null).map(([k, x]) => ` ${k}="${escT(x).replace(/"/g, '&quot;')}"`).join('')}>${rest.map((r) => (r === 0 ? inner : fromSpec(r, inner))).join('')}</${tag}>`;
};
const editorHtml = (n) => { if (n.isText) return n.marks.reduceRight((acc, m) => fromSpec(m.type.spec.toDOM(m, true), acc), escT(n.text)); let inner = ''; n.forEach((c) => { inner += editorHtml(c); }); return n.type.name === 'doc' ? inner : fromSpec(n.type.spec.toDOM(n), inner); };
const viaEditor = M.exportDocument({ title: 'lane-brief.md', body: editorHtml(D.loadDoc(BRIEF).doc) });
const redV = readingVerdicts(viaEditor);
ok(redV.length > 0 && !redV.includes('a raw block'), 'RED CONTROL: the editor\'s DOM exported again ⇒ red (its own markup, not the reading\'s) — no longer for raw blocks: since lane doc-table-native a bare /p/<id> is TEXT in the editor too (the heading, the list and TESTS: are native nodes there)', redV);
ok(S(['<id>', '</sha>', '<my-el>', '<b>', '<br/>', '<details>', '<img src=x>'].map(M.placeholderHtml)) === S(['&lt;id&gt;', '&lt;/sha&gt;', '&lt;my-el&gt;', '<b>', '<br/>', '<details>', '<img src=x>']), 'placeholderHtml: a bare <word> naming no HTML element reads as TEXT; real tags go on to the sanitizer as written');
ok(gateOf((() => { try { M.readingHtml('# x', { Marked }); return false; } catch { return true; } })()) && verdictOf(/^<pre><code>a: 1\n<\/code><\/pre>\n<h1>T<\/h1>/.test(M.readingHtml('---\na: 1\n---\n# T\n', { Marked, sanitize: (h) => h }))), 'readingHtml fails CLOSED without the sanitizer; front matter reads as a plain block, not a rule + a heading');
ok(S([0, 4, 5, 6, 7, 9, 10, 30].map(M.colsBand)) === S(['', '', 'm', 'm', 'l', 'l', 'xl', 'xl']) && verdictOf(/tb\.rows\[0\] \? tb\.rows\[0\]\.cells\.length : 0\); if \(band\) w\.dataset\.cols = band;/.test(UI)), 'colsBand: ≤ 4 columns as written, 5–6 m (90 %), 7–9 l (80 %), 10+ xl (70 %) — the export wrapper carries it as data-cols');
/** The print sheet's verdicts (empty = it holds). */
function sheetVerdicts(css) {
  const P = String(css).slice(String(css).indexOf('@media print')), v = [];
  if (!/\.doc-page \.ProseMirror :is\(pre,code\)\{white-space:pre-wrap!important;overflow-wrap:anywhere;overflow:visible!important\}/.test(P)) v.push('pre / code do not wrap');
  if (/overflow(-[xy])?:(auto|scroll|hidden)/.test(P)) v.push('a scroll / hidden container under print');
  if (!/html,body\{height:auto!important;overflow:visible!important/.test(P) || !/\.doc-page\{[^}]*height:auto!important;overflow:visible!important\}/.test(P) || !/\.doc-page \.ProseMirror \*\{max-height:none!important;overflow:visible!important\}/.test(P) || /(?:^|[{;])(?:max-)?height:\d/.test(P)) v.push('a fixed height / hidden overflow');
  if (!/table\{table-layout:auto;width:100%;max-width:100%;word-break:break-word\}/.test(P) || !/:is\(td,th\)\{white-space:normal;overflow-wrap:anywhere;min-width:0\}/.test(P) || !/\.tableWrapper\[data-cols="xl"\]\{font-size:70%\}/.test(P)) v.push('tables do not wrap / scale');
  if (!/:is\(img,svg,video\)\{max-width:100%;height:auto\}/.test(P)) v.push('images unbounded');
  if (!/pre\{font-size:9\.5pt;break-inside:auto\}/.test(P) || /pre[^{}]*\{[^}]*break-inside:avoid/.test(P) || !/tr,img,blockquote,figure\{break-inside:avoid\}/.test(P)) v.push('a pre may not break');
  if (!/\.doc-page \.ProseMirror\{font-size:11pt;/.test(P) || !/::-webkit-scrollbar\{display:none\}/.test(P) || !/@page\{margin:16mm\}/.test(css)) v.push('type / scrollbar / page');
  return v;
}
ok(sheetVerdicts(M.PRINT_CSS).length === 0, 'the print sheet: pre / code / cells / long words wrap, no overflow:auto|hidden and no fixed height under print, tables 100 % + type stepped, img bounded, body 11 pt, code 9.5 pt, a pre may break, no scrollbar', sheetVerdicts(M.PRINT_CSS));
ok(verdictOf(/\.doc-page \.ProseMirror\.doc-read\{white-space:normal\}/.test(read)), 'the read article has normal white-space (the editor\'s pre-wrap would print marked\'s newlines as blank lines)');
const TMP5 = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-docprint-'));
try {
  fs.writeFileSync(path.join(TMP5, 'p.mjs'), fs.readFileSync(MODEL, 'utf8').replace('white-space:pre-wrap!important;overflow-wrap:anywhere;', '')); besideCopy(TMP5);
  const badSheet = sheetVerdicts((await import(pathToFileURL(path.join(TMP5, 'p.mjs')).href)).PRINT_CSS);
  ok(verdictOf(badSheet.includes('pre / code do not wrap')), 'RED CONTROL: a patched sheet without the pre wrap ⇒ red', badSheet);
} finally { fs.rmSync(TMP5, { recursive: true, force: true }); }
section('§6 raw blocks READ as documents — the owner\'s table with inline <code> is a table; what stays raw is rendered, never source');
const OWNER = rd('scripts/fixtures/doc-wheel/31-table-inline-html.md');
const MIXED = OWNER + '\n<details>\n<summary>Why a bag</summary>\n\nTwo equal rows stay two.\n\n</details>\n\n<!-- reviewer: keep the bag -->\n';
const SIGN = (h) => '<!--sanitized-->' + h; // a sanitizer stand-in that signs its output (DOMPurify needs a DOM — the chrome half runs the real one)
/** A READ fragment's verdicts for MIXED (empty = it reads as a document: a table with its inline tags, the <details> rendered). */
function rawVerdicts(html) {
  const v = [], h = String(html || '');
  if (/doc-rawblock|data-raw-block/.test(h)) v.push('a raw block shown as source');
  if (/\|\s*Mechanism\s*\|/.test(h)) v.push('the table\'s pipes shown as text');
  const tb = /<table>([^]*?)<\/table>/.exec(h);
  if (!tb) v.push('no <table>');
  else if (!/<code[^>]*>STEP-nn<\/code>/.test(tb[1]) || !/<kbd>Ctrl<\/kbd>/.test(tb[1]) || !/<sup>2<\/sup>/.test(tb[1]) || !/<br\s*\/?>See also/.test(tb[1]) || !/<code[^>]*>replaces = prior id<\/code>/.test(tb[1])) v.push('the cells lost their inline tags');
  if (!/<details>\s*<summary>Why a bag<\/summary>/.test(h)) v.push('the <details> block not rendered');
  const bare = /<td>A finding names its step ([^]*?)<\/td>/.exec(h);
  if (!bare || !bare[1].includes('STEP-&lt;code&gt;-nn until export pins the number')) v.push('the bare placeholder is not its literal text');
  if (!bare || /<code\b/.test(bare[1])) v.push('the bare placeholder opened an element (the cell\'s tail in code type)');
  return v;
}
const readMixed = M.readingHtml(MIXED, { Marked, sanitize: (h) => h });
ok(rawVerdicts(readMixed).length === 0, 'the reading export of the owner\'s shape + a <details> block: a <table> whose cells keep <code> / <kbd> / <sup> / <br> beside the backticked code, the bare STEP-<code>-nn as its literal text (no element opened), the <details> rendered, no raw block, no pipes as text', rawVerdicts(readMixed));
const ownerDoc = D.loadDoc(OWNER), kinds = []; ownerDoc.doc.descendants((n) => { kinds.push(n.type.name); });
const ownerEditor = editorHtml(ownerDoc.doc);
const rawSrcs = ownerDoc.nodes.filter((n) => n.type.name === 'rawBlock').map((n) => n.attrs.source);
ok(gateOf(kinds.includes('table')) && rawSrcs.length === 0 && gateOf(/<table[^>]*>[^]*<code[^>]*>STEP-nn<\/code>[^]*<kbd>Ctrl<\/kbd>[^]*<\/table>/.test(ownerEditor)) && !/doc-rawblock/.test(ownerEditor) && (ownerEditor.match(/<table/g) || []).length === 2 && verdictOf(ownerEditor.includes('STEP-&lt;code&gt;-nn until export')), 'the owner\'s shape in the EDITOR: both tables are real tables (cells editable) — the paired tags drawn as code / kbd, the bare STEP-<code>-nn as its text (lane doc-table-native: a literal tag is text in the editor as in the reading); no raw block', { kinds: [...new Set(kinds)], rawSrcs });
// RED CONTROL: the editor's DOM exported (rel239's exportBody) — the <details> rides as a raw block there: its source comes back
const viaEd = rawVerdicts(editorHtml(D.loadDoc(MIXED).doc));
ok(gateOf(viaEd.includes('a raw block shown as source')) && verdictOf(viaEd.includes('the <details> block not rendered')), 'RED CONTROL: the editor\'s DOM exported instead of the reading render ⇒ red (the <details> block comes back as its source)', viaEd);
const RR = (src, m = M) => m.rawReading(src, { Marked, sanitize: SIGN });
const det = RR('<details>\n<summary>Why a bag</summary>'), com = RR('<!-- reviewer: keep the bag -->'), lone = RR('</details>'), fm = RR('---\ntitle: x\n---');
ok(gateOf(det.rendered) && det.kind === 'html' && gateOf(det.html.startsWith('<!--sanitized-->')) && verdictOf(/<details>\s*<summary>Why a bag<\/summary>/.test(det.html)), 'rawReading: a <details> block READS rendered — its HTML is the sanitizer\'s output (signed), kind HTML', det);
ok(!com.rendered && !lone.rendered && com.kind === 'html', 'rawReading: a block that reads as NOTHING (a comment, a lone </details>) ⇒ not rendered: the window shows its source, the chip says it cannot be rendered', { com, lone });
ok(gateOf(fm.rendered) && fm.kind === 'front' && verdictOf(/<pre><code>title: x/.test(fm.html)), 'rawReading: front matter reads as a plain block (kind front matter)', fm);
ok(gateOf((() => { try { M.rawReading('<b>x</b>', { Marked }); return false; } catch { return true; } })()) && verdictOf((() => { try { M.rawReading('<b>x</b>', { sanitize: SIGN }); return false; } catch { return true; } })()), 'rawReading fails CLOSED without the sanitizer (or the renderer)');
const BARE = '| Mechanism | Rule |\n| --- | --- |\n| Lineage | the PR-<code>-nn label shifts |\n', bareDoc = D.loadDoc(BARE), bareR = RR(BARE);
ok(bareDoc.nodes.length === 1 && bareDoc.nodes[0].type.name === 'table' && gateOf(bareR.rendered) && gateOf(/<table>/.test(bareR.html)) && !/\| Mechanism \|/.test(bareR.html) && gateOf(bareR.html.includes('the PR-&lt;code&gt;-nn label shifts')) && !/<code\b/.test(bareR.html), 'an UNMATCHED tag (a bare <code> placeholder in a cell): the editor carries the table NATIVELY, the tag its text (lane doc-table-native — the r2 raw block retired); its READING shows PR-<code>-nn as written, no <code> element opened (r2)', { raw: bareDoc.nodes.map((n) => n.type.name), html: bareR.html.slice(0, 200) });
const UP = [['<code>-nn label', '<code>'], ['<b class="k">x y', '<b class="k">'], ['<code>x</code>', null], ['<CODE>x</code> y', null], ['<code>x</code', '<code>'], ['<br>', null], ['<img src="i.png">', null], ['<em/>', null], ['<id>', null], ['<sha> x </sha>', null], ['x <code>', null]];
const upBad = UP.filter(([src, want]) => M.unpairedOpenTag(src) !== want).map(([src, want]) => `${src} ⇒ ${M.unpairedOpenTag(src)} (want ${want})`);
ok(upBad.length === 0, 'unpairedOpenTag (PURE): an open tag whose close is not in the rest of its run ⇒ the tag (text); a paired one (any case), a void / self-closed one, a name that is no element (placeholderHtml\'s) ⇒ null', upBad);
// lane doc-table-native (2.369.267 — owner 「这下面不是标准的表格吗 为啥显示说是源码？」: a table whose cells held a bare <absent>)
const LT = [['<absent>', '<absent>'], ['</sha>', '</sha>'], ['<id/>', '<id/>'], ['<my-case> x', '<my-case>'], ['<code>-nn label', '<code>'], ['<b>x `</b>` y', '<b>'], ['<b>x ``a</b>`` y', '<b>'], ['<b>x `a` </b>', null],
  ['<code>x</code>', null], ['<br>', null], ['<img src="i.png">', null], ['<b class="k">x</b>', null], ['<https://e.com/a>', null], ['<a@b.co>', null], ['x <absent>', null], ['</code>', null]];
const ltBad = LT.filter(([src, want]) => M.literalTag(src) !== want).map(([src, want]) => `${src} ⇒ ${M.literalTag(src)} (want ${want})`);
ok(ltBad.length === 0, 'literalTag (PURE — ONE predicate, the reading\'s LITERAL_TAG and the editor\'s tokenizer): a placeholder (<absent> </sha> <id/> <my-case>: no HTML element) or an unpaired open tag (a close inside a code span counts as none) ⇒ the tag as text; a paired / void / attributed-paired tag, an autolink, a stray real close ⇒ null', ltBad);
const rCell = M.readingHtml('| a | b |\n|---|---|\n| 1 | <absent> |\n', { Marked, sanitize: (h) => h }), rSpan = M.readingHtml('a <b>x `</b>` y\n', { Marked, sanitize: (h) => h });
ok(gateOf(/<table>[^]*<td>&lt;absent&gt;<\/td>[^]*<\/table>/.test(rCell)) && gateOf(rSpan.includes('a &lt;b&gt;x <code>&lt;/b&gt;</code> y')) && !/<b>/.test(rSpan), 'the READING: a bare <absent> in a cell is its text in a <table>; a <b> whose only close sits in a code span is text — no <b> element opened (a code span is literal)', { rCell: rCell.slice(0, 160), rSpan });
ok(gateOf(/const r = rawReading\(cur\.attrs\.source \|\| '', \{ Marked, sanitize: sanitizeHtml \}\);/.test(UI)) && gateOf(/e\.name === 'rawBlock' \? e\.extend\(\{ addNodeView: \(\) => \(\{ node, view, getPos \}\) => rawView\(node, view, getPos\) \}\)/.test(UI)) && !/edit in Raw|'data-head'/.test(UI) && verdictOf(/dom\.contentEditable = 'false'/.test(UI)),
  'the window: every raw block is the rawBlock node view drawing rawReading with THE sanitizer, read-only (contenteditable=false); the old source head (data-head "edit in Raw") is gone');
ok(gateOf(/const kind = t\(RAW_KIND_WORD\[r\.kind\] \|\| RAW_KIND_WORD\.markdown\);/.test(UI)) && gateOf(/head\.textContent = r\.rendered \? t\('\{kind\} · shown as its content · edit source', \{ kind \}\) : t\('\{kind\} · cannot be shown, source below · edit', \{ kind \}\);/.test(UI)) && gateOf(/head\.addEventListener\('click', \(\) => \(ta \? commit\(\) : open\(\)\), \{ signal \}\);/.test(UI)) && verdictOf(/tr\.setNodeMarkup\(pos, null, \{ \.\.\.cur\.attrs, source: v \}\)/.test(UI)),
  'the chip says WHAT it is — the block\'s kind word ("Markdown block") + "shown as its content · edit source" / "cannot be shown, source below · edit" (lane doc-table-native: "kept as written" read as "shown as source") — and is the one way in: a press opens the source in place, the edit lands as the node\'s attrs.source');
for (const [lang, want, cannot] of [['zh', '"{kind} · shown as its content · edit source": "{kind} · 已按内容显示 · 点此编辑源码"', '"{kind} · cannot be shown, source below · edit": "{kind} · 无法显示，给出源码 · 点此编辑"'], ['ja', '"{kind} · shown as its content · edit source": "{kind} · 内容のとおり表示 · ソースを編集"', '"{kind} · cannot be shown, source below · edit": "{kind} · 表示できないためソースを表示 · 編集"']]) {
  const Dd = rd(`src/lib/i18n-${lang}.js`);
  ok(gateOf(Dd.includes(want)) && gateOf(Dd.includes(cannot)) && gateOf(Dd.includes('"Source of this block": ')) && !Dd.includes('edit in Raw') && !Dd.includes('kept as written · edit source') && !Dd.includes('"front matter": '), `the chip's words are in i18n-${lang}.js (the retired "kept as written" / "cannot be rendered" / "front matter" keys gone)`);
}
// RED CONTROL: a rawReading that renders WITHOUT the sanitizer (a patched copy)
const TMP6 = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-docraw-'));
try {
  const src6 = fs.readFileSync(MODEL, 'utf8'), mut6 = src6.replace("html = String(readingHtml(s, { Marked, sanitize }) || '');", "html = String(readingHtml(s, { Marked, sanitize: (h) => h }) || '');");
  fs.writeFileSync(path.join(TMP6, 'r.mjs'), mut6); besideCopy(TMP6);
  const m6 = await import(pathToFileURL(path.join(TMP6, 'r.mjs')).href), d6 = RR('<details>\n<summary>Why a bag</summary>', m6);
  ok(mut6 !== src6 && !d6.html.startsWith('<!--sanitized-->'), 'RED CONTROL: a rawReading that skips the sanitizer ⇒ red (its HTML is not the sanitizer\'s output)', d6.html.slice(0, 60));
  // RED CONTROL (r2): the reader without its unpaired-tag rule — marked opens a <code> at the placeholder, the cell's tail reads in code type
  const mut7 = src6.replace("extensions: [LITERAL_TAG], ", '');
  fs.writeFileSync(path.join(TMP6, 'u.mjs'), mut7);
  const v7 = rawVerdicts((await import(pathToFileURL(path.join(TMP6, 'u.mjs')).href)).readingHtml(MIXED, { Marked, sanitize: (h) => h }));
  ok(mut7 !== src6 && verdictOf(v7.includes('the bare placeholder opened an element (the cell\'s tail in code type)')), 'RED CONTROL: the reader without its unpaired-tag rule ⇒ red (a <code> element opened at STEP-<code>-nn, the rest of the cell in code type)', v7);
  // RED CONTROL (lane doc-table-native): a close inside a code span counted ⇒ the <b> opens and the rest of the run reads bold
  const mut8 = src6.replace(".test(s.slice(m[0].length).replace(CODE_SPANS, ''))", '.test(s.slice(m[0].length))');
  fs.writeFileSync(path.join(TMP6, 'c.mjs'), mut8);
  const m8 = await import(pathToFileURL(path.join(TMP6, 'c.mjs')).href), r8 = m8.readingHtml('a <b>x `</b>` y\n', { Marked, sanitize: (h) => h });
  ok(mut8 !== src6 && m8.literalTag('<b>x `</b>` y') === null && verdictOf(/<b>/.test(r8)), 'RED CONTROL: a close inside a code span counted ⇒ red (literalTag answers null, the reading opens a <b>)', r8);
} finally { fs.rmSync(TMP6, { recursive: true, force: true }); }
section('⑦ a raw block is commentable: rawCommentAnchor (PURE) — the selection → the anchor + the quote, or a refusal by name');
{
  const CONF = '<!-- [CONFIRM-BLOCK id=7]\nkeep the bag\n-->';
  const html = { pos: 12, line: 5, source: CONF, editing: false }, fm = { pos: 0, line: 1, source: '---\ntitle: x\n---', editing: false }, md = { pos: 40, line: 9, source: '| a | <code>b |\n|---|---|', editing: false };
  const LONG = { pos: 3, line: 2, source: '<div>' + 'x'.repeat(400) + '</div>', editing: false };
  const J = (x) => JSON.stringify(x);
  const T = [
    ['a click (NodeSelection) on an HTML comment block ⇒ the block, kind named', { node: html }, { quote: 'HTML block: <!-- [CONFIRM-BLOCK id=7] keep the bag -->', line: 5, raw: { pos: 12, line: 5, kind: 'html' } }],
    ['a click on front matter ⇒ "Front matter: …"', { node: fm }, { quote: 'Front matter: --- title: x ---', line: 1, raw: { pos: 0, line: 1, kind: 'front' } }],
    ['a click on a Markdown raw block ⇒ "Markdown block: …"', { node: md }, { quote: 'Markdown block: | a | <code>b | |---|---|', line: 9, raw: { pos: 40, line: 9, kind: 'markdown' } }],
    ['a click on a long block ⇒ the quote clipped to 200 code points with …', { node: LONG }, (r) => Array.from(r.quote).length === 200 && r.quote.endsWith('…') && r.quote.startsWith('HTML block: <div>xxx')],
    ['a DOM selection inside the source box ⇒ the selected text, its line = the block\'s + the lines before it, the offset kept', { dom: { a: html, b: html, text: 'keep the bag', offset: CONF.indexOf('keep') } }, { quote: 'keep the bag', line: 6, raw: { pos: 12, line: 5, kind: 'html', offset: CONF.indexOf('keep') } }],
    ['a DOM selection inside the rendered reading (no source offset) ⇒ the selected text at the block\'s line', { dom: { a: md, b: md, text: 'a', offset: -1 } }, { quote: 'a', line: 9, raw: { pos: 40, line: 9, kind: 'markdown' } }],
    ['an offset that does not hold the text (a stale read) ⇒ dropped, the block\'s line', { dom: { a: html, b: html, text: 'keep the bag', offset: 1 } }, { quote: 'keep the bag', line: 5, raw: { pos: 12, line: 5, kind: 'html' } }],
    ['a multi-line selection ⇒ one line in the quote', { dom: { a: html, b: html, text: 'id=7]\nkeep', offset: CONF.indexOf('id=7]') } }, { quote: 'id=7] keep', line: 5, raw: { pos: 12, line: 5, kind: 'html', offset: CONF.indexOf('id=7]') } }],
    ['a selection spanning a paragraph and the block ⇒ refused "text" (THE TEXT RULE WINS: the editor quotes the paragraph)', { dom: { a: null, b: html, text: 'Intro line. <!--', offset: -1 } }, { refused: 'text' }],
    ['…the other way round (anchor in the block, focus in a paragraph) ⇒ "text"', { dom: { a: html, b: null, text: 'bag --> Tail', offset: -1 } }, { refused: 'text' }],
    ['two raw blocks ⇒ "text"', { dom: { a: html, b: md, text: 'x', offset: -1 } }, { refused: 'text' }],
    ['a block whose source box is open (editing) ⇒ refused "editing" — a DOM selection…', { dom: { a: { ...html, editing: true }, b: { ...html, editing: true }, text: 'keep', offset: -1 } }, { refused: 'editing' }],
    ['…and a click', { node: { ...html, editing: true } }, { refused: 'editing' }],
    ['only whitespace selected ⇒ refused "empty"', { dom: { a: html, b: html, text: ' \n ', offset: -1 } }, { refused: 'empty' }],
    ['no selection / garbage ⇒ "text" (never throws)', null, { refused: 'text' }],
    ['a node without a position ⇒ "text"', { node: { source: 'x' } }, { refused: 'text' }],
  ];
  const bad = T.filter(([, sel, want]) => { const r = M.rawCommentAnchor(sel); return typeof want === 'function' ? !want(r) : J(r) !== J(want); }).map(([n, sel]) => n + ' ⇒ ' + J(M.rawCommentAnchor(sel)));
  ok(bad.length === 0, `rawCommentAnchor: ${T.length} rows — a click quotes the block (kind named), a DOM selection inside it quotes the selected text, a paragraph + the block ⇒ the text rule, an open box ⇒ "editing"`, bad);
  // the strip's way back: the quote's block nearest the saved line; else the saved pos / line; else gone
  const A = M.rawCommentAnchor({ node: html }), I = M.rawCommentAnchor({ dom: { a: html, b: html, text: 'keep the bag', offset: CONF.indexOf('keep') } });
  const now = [fm, { ...html }, md], moved = [fm, { pos: 30, line: 8, source: '<p>new</p>' }, { pos: 50, line: 11, source: CONF }, md];
  const TT = [
    ['unchanged ⇒ the same block', now, { ...A, quote: A.quote }, 12],
    ['a block inserted above (pos + line moved) ⇒ found by its quote', moved, A, 50],
    ['a selection quote ⇒ found by the text', moved, I, 50],
    ['the quote no longer in any block ⇒ the block at the saved pos', [fm, { pos: 12, line: 5, source: '<!-- rewritten -->' }], A, 12],
    ['the block gone ⇒ null', [fm, md], A, null],
    ['a text comment (no raw) ⇒ null', now, { quote: 'x', line: 3 }, null],
  ];
  const badT = TT.filter(([, bl, c, want]) => ((M.rawCommentTarget(bl, c) || {}).pos ?? null) !== want).map(([n, bl, c]) => n + ' ⇒ ' + J(M.rawCommentTarget(bl, c)));
  ok(badT.length === 0, `rawCommentTarget: ${TT.length} rows — after a reload / an edit above it the strip finds the block by its quote, else its place; gone ⇒ null`, badT);
  // the window wears it: one anchor model (the strip item gains ONE field), the selection reader, the strip's way back
  ok(gateOf(UI.includes("s instanceof NodeSelection && s.node.type.name === 'rawBlock' ? rawNodeSel(view, s)")) && gateOf(UI.includes("document.addEventListener('selectionchange'")) && gateOf(UI.includes("...(raw ? { raw } : {}), note });")) && gateOf(UI.includes('noteBox(quote, c, line, raw);')) && gateOf(UI.includes('rawCommentTarget(blocks, c)')) && verdictOf(UI.includes("showToast(t('Press Finish first — a block whose source is open cannot be commented')")),
    'the window: a NodeSelection on a raw block and a DOM selection inside one reach the SAME popover / note box; the comment stores ONE extra field `raw`; the strip re-finds the block; an open source box says why (a toast)');
  for (const lang of ['zh', 'ja']) { const Dd = rd(`src/lib/i18n-${lang}.js`); ok(verdictOf(['HTML block', 'Front matter', 'Markdown block', 'Press Finish first — a block whose source is open cannot be commented', 'That block is no longer in the document'].every((k) => Dd.includes(`"${k}": `))), `the raw-comment words are in i18n-${lang}.js`); }
  // RED CONTROL: the window's selNow without the raw branch (the pre-lane line) — a NodeSelection on an atom quotes nothing
  const pre = "const s = view.state.selection; return s.empty || !view.hasFocus() || S.mode !== 'rich' ? null : { from: s.from, to: s.to, view };";
  const cut = UI.replace(/const selNow = \(view\) => \{[^\n]*\n/, 'const selNow = (view) => { ' + pre + ' };\n');
  ok(cut !== UI && !cut.includes('rawNodeSel(view, s)'), 'RED CONTROL: the pre-lane selNow (no raw branch) ⇒ the pin above goes red (a click on the block offers nothing: textBetween over an atom is empty)');
}
section('⑧ a link opens and edits: linkBarModel / clipHref / linkPlan (PURE) — the bar, the address shown, the Link door as data');
{
  const { safeHref } = await import(pathToFileURL(path.join(REPO, 'src/lib/doc-markdown.js')).href);
  const UI = rd('src/lib/doc-window-ui.js'), MD = rd('src/lib/doc-markdown.js'), PAL = rd('src/lib/session-palette.js');
  const J = (x) => JSON.stringify(x);
  const L = { from: 10, to: 15, href: 'https://example.com/a', text: 'hello', attrs: { href: 'https://example.com/a', title: 'T' } };
  const LONG = 'https://docs.example.com/some/very/long/path/that/keeps/going/and/going/report-2026.html';
  // [label, got, want]
  const T = [
    ['no link ⇒ no bar', M.linkBarModel(null, { judge: safeHref }), null],
    ['an empty address ⇒ no bar', M.linkBarModel({ href: '  ' }, { judge: safeHref }), null],
    ['the caret on a link (editable) ⇒ Open / Edit / Copy / Remove', M.linkBarModel(L, { editable: true, judge: safeHref }), { href: L.href, text: 'hello', shown: L.href, canEdit: true, canOpen: true, acts: ['open', 'edit', 'copy', 'remove'] }],
    ['read-only ⇒ Open + Copy (nothing to edit)', M.linkBarModel(L, { editable: false, judge: safeHref }).acts, ['open', 'copy']],
    ['a javascript: link from the source ⇒ shown, never opened; Edit / Copy / Remove reach it', M.linkBarModel({ href: 'javascript:alert(1)', text: 'x' }, { judge: safeHref }).acts, ['edit', 'copy', 'remove']],
    ['a relative link (beside the file) opens', M.linkBarModel({ href: 'notes/b.md', text: 'b' }, { judge: safeHref }).canOpen, true],
    ['a short address is shown whole', M.clipHref('https://a.com/x'), 'https://a.com/x'],
    ['a long address ⇒ 48 code points, the middle elided (host + tail kept)', [Array.from(M.clipHref(LONG)).length, M.clipHref(LONG).startsWith('https://docs.example.com/'), M.clipHref(LONG).endsWith('/report-2026.html'.slice(-15)), M.clipHref(LONG).includes('…')], [48, true, true, true]],
    ['clipping counts code points (no half emoji)', Array.from(M.clipHref('https://x.com/' + '😀'.repeat(60))).length, 48],
    // the Link door
    ['EDIT: the caret on a link, a new address ⇒ select its range, setLink, the caret after it', M.linkPlan({ link: L }, { href: 'https://b.org', text: 'hello' }, safeHref), { steps: [['setTextSelection', { from: 10, to: 15 }], ['setLink', { href: 'https://b.org' }], ['setTextSelection', 15]] }],
    ['EDIT: a new text ⇒ the range replaced by the text carrying the link (its title kept)', M.linkPlan({ link: L }, { href: 'https://b.org', text: 'world' }, safeHref), { steps: [['insertContentAt', { from: 10, to: 15 }, { type: 'text', text: 'world', marks: [{ type: 'link', attrs: { href: 'https://b.org', title: 'T' } }] }]] }],
    ['EDIT: nothing changed ⇒ nothing to do', M.linkPlan({ link: L }, { href: L.href, text: 'hello' }, safeHref), null],
    ['EDIT: the address emptied ⇒ nothing (never a silent remove)', M.linkPlan({ link: L }, { href: '  ', text: 'hello' }, safeHref), null],
    ['EDIT: javascript: ⇒ refused by safeHref', M.linkPlan({ link: L }, { href: 'javascript:alert(1)', text: 'hello' }, safeHref), { refused: 'javascript:alert(1)' }],
    ['EDIT: data: ⇒ refused', M.linkPlan({ link: L }, { href: 'data:text/html,<b>x</b>', text: '' }, safeHref), { refused: 'data:text/html,<b>x</b>' }],
    ['EDIT: vbscript: (any case) ⇒ refused', M.linkPlan({ link: L }, { href: ' VBScript:x ', text: '' }, safeHref), { refused: 'VBScript:x' }],
    ['EDIT: a control character ⇒ refused', M.linkPlan({ link: L }, { href: 'https://a.com/\u0007', text: '' }, safeHref), { refused: 'https://a.com/\u0007' }],
    ['ADD on a selection ⇒ setLink over it, the caret after it', M.linkPlan({ from: 3, to: 8, text: 'words' }, { href: 'mailto:a@b.com', text: 'words' }, safeHref), { steps: [['setTextSelection', { from: 3, to: 8 }], ['setLink', { href: 'mailto:a@b.com' }], ['setTextSelection', 8]] }],
    ['ADD on a selection with a new text ⇒ replaced', M.linkPlan({ from: 3, to: 8, text: 'words' }, { href: 'https://a.com', text: 'site' }, safeHref), { steps: [['insertContentAt', { from: 3, to: 8 }, { type: 'text', text: 'site', marks: [{ type: 'link', attrs: { href: 'https://a.com' } }] }]] }],
    ['ADD at a bare caret ⇒ the address inserted as its own text', M.linkPlan({ from: 4, to: 4, text: '' }, { href: 'https://a.com', text: '' }, safeHref), { steps: [['insertContentAt', 4, { type: 'text', text: 'https://a.com', marks: [{ type: 'link', attrs: { href: 'https://a.com' } }] }]] }],
    ['ADD at a bare caret with a text ⇒ that text, linked', M.linkPlan({ from: 4, to: 4, text: '' }, { href: '#intro', text: 'Intro' }, safeHref), { steps: [['insertContentAt', 4, { type: 'text', text: 'Intro', marks: [{ type: 'link', attrs: { href: '#intro' } }] }]] }],
    ['ADD: javascript: ⇒ refused', M.linkPlan({ from: 3, to: 8, text: 'words' }, { href: 'javascript:void(0)', text: '' }, safeHref), { refused: 'javascript:void(0)' }],
    ['a cancelled dialog ⇒ nothing', M.linkPlan({ link: L }, null, safeHref), null],
  ];
  const bad = T.filter(([, got, want]) => J(got) !== J(want)).map(([n, got, want]) => ({ n, got, want }));
  ok(bad.length === 0, `the link table: ${T.length} rows — the bar's acts (editable / read-only / a refused address), the clip, the door as data, every safeHref refusal on the Edit path`, bad);
  // RED CONTROL: the pre-lane door as a plan — the caret on a link ⇒ unsetLink — fails the table's EDIT rows
  const preLane = (cur, ans) => (cur && cur.link ? { steps: [['extendMarkRange', 'link'], ['unsetLink']] } : M.linkPlan(cur, ans, safeHref));
  ok(J(preLane({ link: L }, { href: 'https://b.org', text: 'hello' })) !== J(T[9][2]), 'RED CONTROL: the pre-lane door (the caret on a link ⇒ extendMarkRange + unsetLink) fails the EDIT row');
  // the window wears it: one door for the toolbar / Ctrl+K / the bar's Edit; the bar keyed to the caret; read-only opens
  const door = UI.slice(UI.indexOf('async function editLink(on)'), UI.indexOf('function removeLink(l)'));
  ok(door.length > 200 && !door.includes('unsetLink') && gateOf(door.includes('linkPlan(cur, ans, safeHref)')) && gateOf(door.includes("say(t('Not a link this document can carry: {url}'"))
    && gateOf(UI.includes("tool('link', I.link, t('Link'), 4, () => editLink())")) && verdictOf(UI.includes("'Mod-k': () => { if (!S.view || !S.view.editable) return false; editLink(); return true; }")),
    'the window: ONE link door (the toolbar\'s Link, Ctrl/Cmd+K, the bar\'s Edit) runs linkPlan — it never unsets a link; a refusal is said');
  ok(gateOf(UI.includes('linkBar.show(caretLink(view))')) && gateOf(UI.includes("if (e.ctrlKey || e.metaKey || !v.editable) openHref(a.getAttribute('href')); else linkBar.show(linkAtDom(a), true);"))
    && gateOf(UI.includes("linkBarModel(l, { editable: S.view.editable, judge: safeHref })")) && verdictOf(/const openHref = \(href\) => \{ const u = safeHref\(href\); if \(u\) window\.open\(u, '_blank', 'noopener'\); \};/.test(UI)),
    'the window: the bar follows the caret (every update), a click on a link re-shows it, Ctrl/Cmd+click or a read-only view opens it — through safeHref, noopener');
  ok(gateOf(UI.includes("editorProps: { attributes: { 'data-own-mod-k': '' }")) && verdictOf(PAL.includes("!e.target.closest?.('.xterm, .ixs-view, [data-own-mod-k]')")),
    'Ctrl/Cmd+K: the house palette (session-palette, capture phase) steps aside for an editor that claims the chord — the Doc window\'s text; everywhere else the palette');
  ok(gateOf(/autolink: true, linkOnPaste: true, isAllowedUri: \(url\) => !!safeHref\(url\), shouldAutoLink: \(url\) => AUTO_LINK\.test\(url\) && !!safeHref\(url\)/.test(MD)) && gateOf(MD.includes('inclusive() { return false; }'))
    && verdictOf(UI.includes(".setMeta('doc-repaint', true).setMeta('addToHistory', false).setMeta('preventAutolink', true)")),
    'SafeLink: autolink + link-on-paste only for an address with its scheme (or www.) that safeHref keeps; links stay non-inclusive; a repaint from disk is never auto-linked');
  const AUTO = /^(https?:\/\/|mailto:|www\.)/i, auto = (u) => AUTO.test(u) && !!safeHref(u);
  const AT = [['https://a.com/x', true], ['www.a.com', true], ['mailto:a@b.com', true], ['README.md', false], ['node.js', false], ['javascript:alert(1)', false], ['data:text/html,x', false], ['http://a.com/\u0001', false]];
  const badA = AT.filter(([u, w]) => auto(u) !== w);
  ok(badA.length === 0, `shouldAutoLink: ${AT.length} rows — a URL with its scheme links, README.md / node.js stay words, javascript: / data: never`, badA);
  for (const lang of ['zh', 'ja']) { const Dd = rd(`src/lib/i18n-${lang}.js`); ok(verdictOf(['Edit link', 'Remove link', 'Link text', 'Open link', 'Copy link', 'Link copied', 'Link address', 'Apply'].every((k) => Dd.includes(`"${k}":`))), `i18n-${lang}: the bar's and the dialog's words`); }
}
console.log(`\n[doc-window-width] ${fail ? fail + ' FAILED (' + pass + ' passed)' : 'ALL PASS (' + pass + ')'}`);
process.exit(fail ? 1 : 0);
