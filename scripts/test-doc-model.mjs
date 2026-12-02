#!/usr/bin/env node
// THE DOC WINDOW'S RULES (lane doc-window, 2.369.215) — fast, PURE + one in-process route leg. Reads src/doc-model.js
// (the fidelity verdict, the comments message, the edit summary, the conflict table), src/lib/doc-markdown.js (the
// round trip over prosemirror-markdown), src/server/doc-engine.js over the real registry (src/server/artifact-registry.js) + src/routes/doc.js
// over stub senders, wiring pins over the window, and a patched copy per rule (scripts/mutant-copy.mjs) turning its
// table red.
//   §1 the fidelity corpus · §2 the save text · §3 the comments message · §4 the edit summary · §5 the conflict table
//   §3b the strip's record (lane doc-comments-synced: commentRows, the one-time mergeComments) · §6 the hub (owner, typing
//   sender, stash, the edit note, the agent bearer refused) · §7 wiring pins · §8 controls
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { judgeInChild } from './work-meter.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
let pass = 0, fail = 0;
const ok = (c, name, detail) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + name); } else { fail++; console.log('  ✗ ' + name + (detail !== undefined ? ' — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : '')); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const M = require('../src/doc-model.js');
const MD = await import(pathToFileURL(path.join(REPO, 'src/lib/doc-markdown.js')).href);

// ── §1 THE FIDELITY RULE ──
console.log('§1 the fidelity verdict over real-shape markdown');
const LOSSLESS = {
  'an agent brief': '# Q3 brief\n\nThe **goal** is *one* thing: ship `doc-window`.\n\n## Scope\n\n- the rendered view\n- comments\n  - quotes ≤ 200\n- the edit note\n\n1. read\n2. edit\n3. save\n\n> A quote that\n> spans two lines.\n\n```js\nconst a = 1;\n```\n\n---\n\nSee [the design](https://example.com/d "Design") and ![chart](img/chart.png).\n',
  'underscore emphasis + star bullets': 'Use __strong__ and _em_ here.\n\n* star list\n* two\n',
  'plus bullets + paren numbers': '+ a\n+ b\n\n1) x\n2) y\n',
  'a wrapped paragraph': 'A paragraph that\nwraps over three\nsource lines.\n',
  'tilde fence + info': '~~~python\nprint(1)\n~~~\n',
  'a loose list': '- a\n\n- b\n',
  'an ordered list from 3': '3. c\n4. d\n',
  'the *** rule': 'a\n\n***\n\nb\n',
  'headings 1–6': '# h1\n\n## h2\n\n### h3\n\n#### h4\n\n##### h5\n\n###### h6\n',
  'CJK prose': '# 简报\n\n这是**重点**，还有*强调*。\n\n- 第一条\n- 第二条\n',
  'no final newline': '# t\n\nend',
  'trailing spaces only differ': '# t   \n\nword\n',
  'snug blocks (the real-Opus FAQ, lane artifacts-e2e)': '# Demo 3 FAQ\n> 草稿\n\n### 改进了什么？\n三点：**[XX] ms**。\n\n### 接入方式？\n- 实时\n- SDK\n\n### 示例\n```js\nx()\n```\n之后一段。\n\n---\n### 尾\n1. 一\n',
  'bracket placeholders (the real-Opus draft, lane artifacts-e2e)': '# Demo 3\n\n首包延迟 **[XX] ms**，快约 **[X] 倍**；见 [文档](https://example.com/docs) 和 [TBD]。\n\n- [ ] not a task list\n- a [[nested]] pair\n',
};
const unedited = (src) => { const ld = MD.loadDoc(src); const r = MD.saveDoc(src, ld, ld.doc); return r.ok && r.text === src; };
for (const [name, src] of Object.entries(LOSSLESS)) {
  const v = MD.docFidelity(src);
  ok(verdictOf(v.ok), `lossless: ${name} ⇒ the rendered editor`, v);
  ok(verdictOf(unedited(src)), `lossless: ${name} ⇒ an unedited save writes it byte-identical (block patching)`);
}
// lane doc-editor-wheel: what opened RAW before (a table, HTML, a footnote, front matter, a setext heading, escapes, a
// hard break, a 4-space nest, lazy numbering) opens RICH on the wheel — untouched blocks keep their bytes; raw HTML and
// front matter ride as RAW BLOCKS (carried as written, read-only). Only CRLF and the size cap stay raw reasons.
const RAW = {
  'a GFM table': ['', '# Prices\n\n| item | cost |\n|------|-----:|\n| a    | 1    |\n'],
  'raw HTML': ['rawBlock', 'Some <span title="x">bold</span> words.\n'],
  'paired inline HTML (lane doc-raw-blocks: lossless marks, no raw block)': ['', 'Some <b>bold</b> and <code>x</code> words.\n'],
  'an HTML comment': ['rawBlock', '<!-- note -->\n\ntext\n'],
  'a footnote': ['', 'Claim.[^1]\n\n[^1]: Source.\n'],
  'front matter': ['rawBlock', '---\ntitle: x\n---\n\n# Body\n'],
  'a setext heading': ['', 'Title\n=====\n\ntext\n'],
  'escaped punctuation': ['', 'Price 5 * 3 [x]\n'],
  'a two-space hard break': ['', 'line one  \nline two\n'],
  'four-space nested list': ['', '- a\n    - b\n'],
  'lazy numbering': ['', '1. a\n1. b\n'],
};
for (const [name, [kind, src]] of Object.entries(RAW)) {
  const v = MD.docFidelity(src), ld = MD.loadDoc(src);
  ok(gateOf(v.ok) && verdictOf(unedited(src)), `rich now: ${name} ⇒ the rendered editor, an unedited save byte-identical`, v);
  if (kind) ok(verdictOf(ld.nodes.some((n) => n.type.name === 'rawBlock')), `${name} rides as a raw block (carried as written, read-only)`);
}
ok(MD.docFidelity('# t\r\n\r\ntext\r\n').code === 'crlf', 'CRLF line ends ⇒ raw (crlf)');
ok(M.rawReasons('x'.repeat(M.LIMITS.source + 1))[0] === 'too_big', 'a file past 1 MiB opens raw (too_big)');
ok(M.fidelityVerdict('a\nb\n', 'a\nc').line === 2 && M.fidelityVerdict('a', null).code === 'unparsed', 'the whole-document verdict names the first differing line; a parser failure is unparsed (raw)');
{ // an edit in the rendered view changes ONLY its own line on save — the line merge keeps the line's own markup
  const { Transform } = await import('@tiptap/pm/transform');
  const src = LOSSLESS['an agent brief'] + '\n* star [XX] _em_\n* other\n';
  const ld = MD.loadDoc(src);
  let pos = -1, pos2 = -1; ld.doc.descendants((n, p) => { if (pos < 0 && n.isText && n.text === 'the edit note') pos = p; if (pos2 < 0 && n.isText && n.text.startsWith('star [XX] ')) pos2 = p; });
  const edited = new Transform(ld.doc).insert(pos + 'the edit note'.length, ld.doc.type.schema.text(' (free)')).insert(pos2 + ' (free)'.length + 'star [XX] '.length, ld.doc.type.schema.text('new ')).doc;
  const after = MD.saveDoc(src, ld, edited).text;
  const a = src.split('\n'), b = String(after).split('\n');
  const diff = a.map((l, i) => (l === b[i] ? null : i)).filter((x) => x !== null);
  ok(a.length === b.length && diff.length === 2 && b[diff[0]] === '- the edit note (free)' && b[diff[1]] === '* star [XX] new _em_', 'two typed edits ⇒ the saved file differs in exactly those two lines, each keeping its bullet, bare brackets and _em_', diff.map((i) => b[i]));
}

// ── §2 the save text ──
console.log('§2 the save text');
ok(M.saveText('a', 'x\n') === 'a\n' && M.saveText('a\n\n', 'x\n') === 'a\n' && M.saveText('a', 'x') === 'a' && M.saveText('a', '') === 'a\n', 'ONE final newline (the source\'s own ending kept when it had none)');

// ── §3 the comments message ──
console.log('§3 the comments message');
const cv = M.commentsBatches('/w/docs/BRIEF.md', [{ quote: 'the  rendered\nview', note: 'say more' }, { quote: '', note: 'add a summary' }, { quote: 'x', note: '   ' }]);
ok(gateOf(cv.ok) && cv.count === 2 && cv.batches.length === 1 && cv.batches[0].text === '[Doc comments] /w/docs/BRIEF.md\n① "the rendered view" — say more\n② add a summary', 'the exact message: header + circled rows, quotes one line, an empty note dropped', cv);
const long = M.commentsBatches('/a.md', [{ quote: 'q'.repeat(500), note: 'n' }]);
ok(gateOf(long.ok) && verdictOf(long.batches[0].text.includes('"' + 'q'.repeat(199) + '…"')), 'a quote is bounded at 200 chars (199 + …)');
const edge = M.commentsBatches('/a.md', Array.from({ length: 20 }, (_, i) => ({ quote: 'q' + i, note: 'n'.repeat(150) })));
ok(gateOf(edge.ok) && edge.batches.length === 1 && M.utf8Len(edge.batches[0].text) <= 4096 && edge.batches[0].text.split('\n').length === 21 && verdictOf(edge.batches[0].text.includes('⑳')), '20 notes under 4 KB ⇒ ONE message ①…⑳, no (k/n)', edge.batches.map((b) => M.utf8Len(b.text)));
ok(M.commentsBatches('/a.txt', [{ note: 'n' }]).code === 'bad_path' && M.commentsBatches('a.md', [{ note: 'n' }]).code === 'bad_path' && M.commentsBatches('/a.md', []).code === 'empty', 'a non-markdown / relative path, no notes ⇒ refused by name');
// HOT FIX 2.369.257 (owner: 18 comments refused "longer than 4 KB — send some of them first"): the bound is per MESSAGE
const C = (n) => String.fromCodePoint(0x245f + n);
const rowsOf = (r) => r.batches.flatMap((b) => b.text.split('\n').slice(1));
const EIGHTEEN = Array.from({ length: 18 }, (_, i) => ({ quote: '引'.repeat(200), note: `第${i + 1}条 ` + '注'.repeat(60) }));
const e18 = M.commentsBatches('/w/docs/设计.md', EIGHTEEN);
const n18 = e18.ok ? e18.batches.length : 0;
ok(gateOf(e18.ok) && n18 >= 3 && e18.count === 18 && e18.clipped === 0, `18 CJK comments with 200-char quotes ⇒ ${n18} messages (≥ 3), none refused`, e18.code);
ok(gateOf(e18.ok) && verdictOf(e18.batches.every((b) => M.utf8Len(b.text) <= 4096 && b.text.split('\n').length - 1 <= 20)), 'every message ≤ 4096 bytes UTF-8 and ≤ 20 rows', e18.ok && e18.batches.map((b) => M.utf8Len(b.text)));
ok(gateOf(e18.ok) && verdictOf(e18.batches.every((b, k) => b.text.split('\n')[0] === `[Doc comments] /w/docs/设计.md (${k + 1}/${n18})`)), 'each heading names its place: (k/n)');
ok(gateOf(e18.ok) && rowsOf(e18).length === 18 && verdictOf(rowsOf(e18).every((r, i) => r === `${C(i + 1)} "${'引'.repeat(200)}" — 第${i + 1}条 ${'注'.repeat(60)}`)), 'the rows across the messages = the input, in order, numbered ①…⑱ continuously');
ok(gateOf(e18.ok) && e18.batches[0].from === 1 && gateOf(e18.batches.every((b, k) => b.to - b.from + 1 === b.count && (k === 0 || b.from === e18.batches[k - 1].to + 1))) && e18.batches.at(-1).to === 18, 'from/to cover 1…18 with no gap', e18.ok && e18.batches.map((b) => [b.from, b.to]));
const s21 = M.commentsBatches('/a.md', Array.from({ length: 21 }, (_, i) => ({ note: 'n' + i })));
ok(gateOf(s21.ok) && s21.batches.map((b) => b.count).join() === '20,1' && s21.batches[1].text === '[Doc comments] /a.md (2/2)\n(21) n20', '21 short notes ⇒ 2 messages by the row cap; the 21st keeps its number', s21.ok && s21.batches.map((b) => b.text.slice(-30)));
const big = M.commentsBatches('/a.md', Array.from({ length: 5 }, () => ({ quote: 'q'.repeat(200), note: '注'.repeat(1000) })));
ok(gateOf(big.ok) && big.batches.length === 5 && big.clipped === 0 && verdictOf(big.batches.every((b) => M.utf8Len(b.text) <= 4096)), '5 notes of 1000 CJK chars ⇒ 5 messages, each whole', big.ok && big.batches.map((b) => M.utf8Len(b.text)));
const giantPath = '/' + '路'.repeat(390) + '.md';
const giant = M.commentsBatches(giantPath, [{ quote: '引'.repeat(200), note: '注'.repeat(1000) }, { note: 'after' }]);
ok(gateOf(giant.ok) && giant.clipped === 1 && gateOf(giant.batches.every((b) => M.utf8Len(b.text) <= 4096)) && gateOf(/注…/.test(giant.batches[0].text)) && M.utf8Len(giant.batches[0].text) > 4000 && rowsOf(giant).at(-1) === '② after', 'one comment bigger than a message ⇒ its note clipped with … to fit (counted), never refused; the next keeps ②', giant.ok && giant.batches.map((b) => M.utf8Len(b.text)));
ok(M.commentsBatches('/a.md', Array.from({ length: 201 }, () => ({ note: 'n' }))).code === 'too_many' && M.commentsBatches('/a.md', Array.from({ length: 200 }, () => ({ note: 'n' }))).batches.length === 10, 'the per-SEND sanity cap is 200 (201 ⇒ too_many; 200 ⇒ 10 messages)');

// ── §3b the strip's record (lane doc-comments-synced — the owner's eighteen comments were in another computer's browser) ──
console.log('§3b the strip\'s record: commentRows bounds it, mergeComments folds a browser\'s old copy in once');
{
  const row = (id, note, extra = {}) => ({ id, quote: '', note, ...extra });
  const ids = (rows) => rows.map((c) => c.id).join(',');
  const s1 = row('s1', 'server one'), s2 = row('s2', 'server two'), l1 = row('l1', 'local one'), l2 = row('l2', 'local two');
  const MERGE = [
    ['empty / empty', [], [], ''],
    ['server only', [s1, s2], [], 's1,s2'],
    ['local only (the upload)', [], [l1, l2], 'l1,l2'],
    ['both: the server\'s order first, local-only rows appended in local order', [s2, s1], [l2, l1], 's2,s1,l2,l1'],
    ['an overlap by id: once, at the server\'s place', [s1, s2], [l1, row('s2', 'stale local text')], 's1,s2,l1'],
    ['a junk server value ⇒ the local rows', 'x', [l1], 'l1'],
  ];
  for (const [name, a, b, want] of MERGE) ok(ids(M.mergeComments(a, b)) === want, `mergeComments ${name} ⇒ [${want}]`, ids(M.mergeComments(a, b)));
  const kept = M.mergeComments([s1, s2], [row('s2', 'stale local text')]);
  ok(kept.length === 2 && kept[1].note === 'server two', 'a shared id keeps the SERVER\'s row (a stale browser copy can only add, never clobber)', kept);
  const big = Array.from({ length: 199 }, (_, i) => row('s' + i, 'n' + i));
  const capped = M.mergeComments(big, [l1, l2]);
  ok(capped.length === M.LIMITS.sendItems && capped.length === 200 && capped[199].id === 'l1', `the cap: ≤ ${M.LIMITS.sendItems} rows (199 + 2 ⇒ 200; the window keeps the left-out row in the browser for room)`, capped.length);
  const junk = M.commentRows([row('a', 'ok', { line: 7, quote: 'q'.repeat(300) }), { id: 'b', note: '   ' }, { note: 'no id' }, row('a', 'dup'), null, row('x'.repeat(65), 'long id'), row('c', 'n'.repeat(1200))]);
  ok(ids(junk) === 'a,c' && junk[0].line === 7 && Array.from(junk[0].quote).length === M.LIMITS.quote && junk[1].note.length === M.LIMITS.note, 'commentRows: each row bounded as commentItem bounds it; no id / an empty note / a repeated id / an id past 64 chars skipped', junk.map((c) => [c.id, c.quote.length, c.note.length]));
  ok(JSON.stringify(M.commentRows([row('a', 'x', { line: 3 })])) === JSON.stringify([{ id: 'a', quote: '', line: 3, note: 'x' }]) && M.commentRows('').length === 0 && M.commentRows(undefined).length === 0, 'a row keeps the strip\'s own shape {id, quote, line?, note}; an absent record (\'\' / undefined) is no rows');
  // int259 seam: a raw-block comment's anchor (lane doc-comment-raw-block) survives the record — else a reload loses its block
  const RAW = [
    ['an HTML block\'s anchor', { pos: 41, line: 9, kind: 'html' }, { pos: 41, line: 9, kind: 'html' }],
    ['a selection inside the source box (offset)', { pos: 41, line: 9, kind: 'html', offset: 13 }, { pos: 41, line: 9, kind: 'html', offset: 13 }],
    ['front matter at the top (pos 0, line 1)', { pos: 0, line: 1, kind: 'front' }, { pos: 0, line: 1, kind: 'front' }],
    ['a stray key dropped, a bad line ⇒ 0, a negative offset dropped', { pos: 5, line: -2, kind: 'markdown', offset: -1, evil: '<img>' }, { pos: 5, line: 0, kind: 'markdown' }],
    ['an unknown kind ⇒ no anchor', { pos: 5, line: 2, kind: 'script' }, null],
    ['a string pos ⇒ no anchor', { pos: '5', line: 2, kind: 'html' }, null],
    ['a negative pos ⇒ no anchor', { pos: -1, line: 2, kind: 'html' }, null],
    ['not an object ⇒ no anchor', 'html', null],
  ];
  for (const [name, raw, want] of RAW) { const got = M.commentRows([row('r', 'x', { line: 9, raw })])[0].raw || null; ok(JSON.stringify(got) === JSON.stringify(want), `commentRows keeps a raw-block comment's anchor: ${name}`, got); }
  ok(JSON.stringify(M.commentRows([row('r', 'x', { line: 9, raw: { pos: 41, line: 9, kind: 'html' } })])[0]) === JSON.stringify({ id: 'r', quote: '', line: 9, raw: { pos: 41, line: 9, kind: 'html' }, note: 'x' }), 'a raw-block row keeps the window\'s own key order {id, quote, line, raw, note}');
  const mig = M.mergeComments([], [row('l', 'from a 2.369.258 browser', { line: 9, raw: { pos: 41, line: 9, kind: 'html' } })]);
  ok(mig.length === 1 && gateOf(mig[0].raw) && mig[0].raw.kind === 'html', 'the one-time migration carries a 2.369.258 browser\'s raw-block comment WITH its anchor', mig);
}

// ── §4 the edit summary ──
console.log('§4 the edit summary');
const B = '# Brief\nintro\n\n## Goals\n- a\n- b\n\n## Risks\n- r\n';
const SUM = [
  [B, B.replace('- b', '- b2'), '+1 −1 lines; sections: Goals'],
  [B, B + '\n## Next\n- n\n', '+3 −0 lines; sections: Next'],
  [B, B.replace('intro', 'intro!').replace('- r', '- r!').replace('- a', '- a!'), '+3 −3 lines; sections: Brief, Goals, Risks'],
  ['top\n# A\nx\n# B\ny\n# C\nz\n# D\nw\n', 'top!\n# A\nx!\n# B\ny!\n# C\nz!\n# D\nw!\n', '+5 −5 lines; sections: (top), A, B (+2 more)'],
  [B, B.replace('## Risks\n- r\n', ''), '+0 −2 lines; sections: Risks'],
  ['no headings\n', 'no headings, edited\n', '+1 −1 lines; sections: (top)'],
  ['```\n# not a heading\n```\n', '```\n# not a heading!\n```\n', '+1 −1 lines; sections: (top)'],
];
for (const [a, b, want] of SUM) { const got = M.editSummary(a, b); ok(got === want, `summary: ${want}`, got); }
ok(M.editSummary(B, B) === '+0 −0 lines', 'no change ⇒ +0 −0 and no sections');
const rewrite = (n) => [Array.from({ length: n }, (_, i) => 'l' + i).join('\n'), Array.from({ length: n }, (_, i) => (i % 2 ? 'm' : 'l') + i).join('\n')];
const bs = M.editSummary(...rewrite(3000));
// "fast" is judged by WORK (lane mirror-flake-hardening: `< 2000 ms` judged the machine): past the LCS budget the count
// is a multiset — the work meter (scripts/work-meter.mjs, in a child) reads ×2 work for ×2 lines (an LCS reads ×4)
const gRw = judgeInChild({ module: path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'doc-model.js'), run: '(M, x) => M.editSummary(x[0], x[1])', mk: "(n) => [Array.from({ length: n }, (_, i) => 'l' + i).join('\\n'), Array.from({ length: n }, (_, i) => (i % 2 ? 'm' : 'l') + i).join('\\n')]", n: 3000, kind: 'linear' });
ok(gateOf(bs.startsWith('+1500 −1500 lines')) && gRw.ok === true, `a 3000-line rewrite past the LCS budget counts by multiset — linear in WORK: ×${gRw.r && gRw.r.toFixed(2)} from 3000 to 6000 lines (≤ ${gRw.bound})`, JSON.stringify(gRw).slice(0, 300));

// ── §5 the conflict table ──
console.log('§5 the conflict table');
const CT = [
  [{ disk: 10, base: 10, dirty: false }, 'same'], [{ disk: 0, base: 10, dirty: true }, 'same'], [{ disk: 11, base: 10, dirty: false }, 'repaint'],
  [{ disk: 11, base: 10, dirty: true }, 'bar'], [{ disk: 11, base: 10, dirty: true, kept: 11 }, 'kept'], [{ disk: 12, base: 10, dirty: true, kept: 11 }, 'bar'],
];
for (const [i, want] of CT) ok(M.conflictVerdict(i) === want, `conflict ${JSON.stringify(i)} ⇒ ${want}`, M.conflictVerdict(i));
const SV = [[{ disk: 10, base: 10 }, 'write'], [{ disk: 11, base: 10 }, 'ask'], [{ disk: 11, base: 10, confirmed: 11 }, 'write'], [{ disk: 12, base: 10, confirmed: 11 }, 'ask'], [{ disk: 0, base: 10 }, 'write']];
for (const [i, want] of SV) ok(M.saveVerdict(i) === want, `save ${JSON.stringify(i)} ⇒ ${want}`);

// ── §6 the hub over stub senders ──
console.log('§6 the hub: owner, typing sender, stash, the edit note');
const DE = require('../src/server/doc-engine.js');
const AR = require('../src/server/artifact-registry.js');
const quiet = { log() { }, warn() { } };
function world({ sendOk = true, registry = null } = {}) {
  const rec = { sent: [], stashed: [] };
  const activeSessions = new Map([['w1', { mode: 'chat', backend: 'claude', claudeSessionId: 'conv-1' }]]);
  const deliver = { stashFor: (cid, e) => { rec.stashed.push({ cid, ...e }); return { stored: true }; } };
  const sendUserInput = (sid, text, opts) => { rec.sent.push({ sid, text, opts }); const good = typeof sendOk === 'function' ? sendOk(rec.sent.length) : sendOk; return good ? { ok: true, msgId: 'm' + rec.sent.length } : { ok: false, code: typeof sendOk === 'function' ? 'input_rejected' : 'no_session' }; };
  const mine = () => AR.configure({ activeSessions: () => activeSessions, deliver, sessionMeta: null, log: quiet }); // the registry is a module: each world re-points it before a call
  const artifacts = { ownerOf: (a) => (registry ? registry(a) : (mine(), AR.ownerOf(a))), noteEdit: (a) => { rec.note = a; mine(); return AR.noteEdit(a); } };
  return { rec, activeSessions, doc: DE.create({ activeSessions, getDeliver: () => deliver, sendUserInput, artifacts, now: () => 7 }) };
}
const { addressableId } = require('../src/claude-lock-capture.js');
{
  const w = world();
  ok(addressableId(w.activeSessions.get('w1')) === 'conv-1', 'fixture: the chat session addresses conversation conv-1');
  const r = w.doc.comments({ path: '/w/BRIEF.md', from: 'w1', items: [{ quote: 'q', note: 'n' }] });
  ok(gateOf(r.ok) && r.delivered === 'sent' && w.rec.sent.length === 1 && w.rec.sent[0].sid === 'w1' && w.rec.sent[0].opts.origin === 'doc-comment' && w.rec.sent[0].text === '[Doc comments] /w/BRIEF.md\n① "q" — n', 'a live chat: ONE message down THE typing sender as the user\'s own', r);
  ok(w.doc.comments({ path: '/w/BRIEF.md', from: '', items: [{ note: 'n' }] }).code === 'no_owner' && w.doc.comments({ path: '/w/BRIEF.md', from: 'gone', items: [{ note: 'n' }] }).code === 'no_owner', 'no registry row and no live `from` chat ⇒ no_owner by name (never a silent drop)');
  const w2 = world({ sendOk: false });
  const r2 = w2.doc.comments({ path: '/w/BRIEF.md', from: 'w1', items: [{ note: 'later' }] });
  ok(gateOf(r2.ok) && r2.delivered === 'stashed' && w2.rec.stashed[0].cid === 'conv-1' && w2.rec.stashed[0].source === 'doc-comment' && w2.rec.stashed[0].kind === 'peer' && w2.rec.stashed[0].fromName === DE.DOC_COMMENT_FROM && verdictOf(w2.rec.stashed[0].text.endsWith('① later')), 'no live process ⇒ the durable stash under the conversation (source doc-comment)', w2.rec.stashed);
  const w3 = world({ registry: ({ path: p }) => (p === '/w/BRIEF.md' ? { sessionId: 'w1', conversationId: 'conv-1' } : null) });
  ok(w3.doc.ownerOf({ path: '/w/BRIEF.md', from: 'other' }).via === 'registry' && w3.doc.comments({ path: '/w/BRIEF.md', from: '', items: [{ note: 'n' }] }).delivered === 'sent', 'the registry\'s owner wins over the window\'s `from` (and needs none)');
  const e = w.doc.edited({ path: '/w/BRIEF.md', from: 'w1', summary: '+1 −0 lines;\nsections: Goals' });
  ok(gateOf(e.ok) && e.delivered === 'stashed' && w.rec.note.sessionId === 'w1' && w.rec.note.summary === '+1 −0 lines; sections: Goals' && w.rec.sent.length === 1, 'a save ⇒ noteEdit({sessionId, host, path, summary}) — never a typed turn', w.rec.note);
  const st = w.rec.stashed.at(-1);
  ok(gateOf(st) && st.source === 'doc-edit' && st.kind === 'peer' && st.fromName === AR.DOC_EDIT_FROM && st.cid === 'conv-1' && gateOf(st.text.startsWith('[Doc edit] /w/BRIEF.md: +1 −0 lines; sections: Goals')) && w.rec.stashed.length === 1, 'the registry\'s note = ONE stash entry `[Doc edit] <path>: <summary>` (a free next-turn note)', st);
  // a registry-owned row: the save is the registry's user touch (by: user, edits+1) and carries the same ONE note
  const AF = require('../src/artifacts.js');
  const wr = world();
  wr.activeSessions.get('w1')._artifacts = AF.apply({}, { path: '/w/BRIEF.md', op: 'write', by: 'agent', at: 5, id: 't1' }).rows;
  AR.configure({ activeSessions: () => wr.activeSessions, deliver: { stashFor: (cid, e) => { wr.rec.stashed.push({ cid, ...e }); return { stored: true }; } }, sessionMeta: null, log: quiet });
  const real = DE.create({ activeSessions: wr.activeSessions, getDeliver: () => null, sendUserInput: null, artifacts: AR, now: () => 7 });
  const er = real.edited({ path: '/w/BRIEF.md', from: '', summary: '+2 −1 lines; sections: Intro' });
  const row = wr.activeSessions.get('w1')._artifacts[':/w/BRIEF.md'];
  ok(real.ownerOf({ path: '/w/BRIEF.md' }).via === 'registry' && gateOf(er.ok) && er.row === true && gateOf(row) && row.by === 'user' && row.edits === 1 && row.writes === 1 && wr.rec.stashed.length === 1 && verdictOf(wr.rec.stashed[0].text.startsWith('[Doc edit] /w/BRIEF.md: +2 −1 lines; sections: Intro')), 'the registry owns the row ⇒ touch: by user, edits+1, ONE note (no `from` needed)', [er, row, wr.rec.stashed]);
  ok(gateOf(real.edited({ path: '/w/other.md', from: 'w1', summary: 's' }).ok) && wr.rec.stashed.length === 2, 'a `from`-owned file (no row) ⇒ the note alone');
  // B-b0e3 — THE TWO-WRITER CHECK, over the REAL registry: conversations A (w1, the OLDER write) and B (w2, the newer) both hold
  // /w/PLAN.md. A window opened from A's card speaks to A, never to the newest holder; no `from` (or a `from` holding nothing) ⇒ the
  // newest, as before. On the release the newest alone decided: A never heard a comment made in ITS window.
  {
    const two = (DEm, { strict = false } = {}) => {   // strict: the typing sender refuses a session that is not live (a stopped chat)
      const rec = { sent: [], stashed: [] };
      const act = new Map([['w1', { mode: 'chat', backend: 'claude', claudeSessionId: 'conv-1' }], ['w2', { mode: 'chat', backend: 'claude', claudeSessionId: 'conv-2' }], ['w3', { mode: 'chat', backend: 'claude', claudeSessionId: 'conv-3' }]]);
      act.get('w1')._artifacts = AF.apply({}, { path: '/w/PLAN.md', op: 'write', by: 'agent', at: 5, id: 'a1' }).rows;
      act.get('w2')._artifacts = AF.apply(AF.apply({}, { path: '/w/PLAN.md', op: 'write', by: 'agent', at: 9, id: 'b1' }).rows, { path: '/w/OTHER.md', op: 'write', by: 'agent', at: 10, id: 'b2' }).rows;   // B alone holds OTHER.md
      const deliver = { stashFor: (cid, e) => { rec.stashed.push({ cid, ...e }); return { stored: true }; } };
      AR.configure({ activeSessions: () => act, deliver, sessionMeta: null, log: quiet });
      const send = (sid, text, opts) => { if (strict && !act.has(sid)) return { ok: false, code: 'no_session' }; rec.sent.push({ sid, text, opts }); return { ok: true, msgId: 'm' + rec.sent.length }; };
      const doc = DEm.create({ activeSessions: act, getDeliver: () => deliver, sendUserInput: send, artifacts: AR, now: () => 7 });
      return { rec, act, doc };
    };
    const T = two(DE);
    const oA = T.doc.ownerOf({ path: '/w/PLAN.md', from: 'w1' }), oNone = T.doc.ownerOf({ path: '/w/PLAN.md', from: '' }), oOther = T.doc.ownerOf({ path: '/w/PLAN.md', from: 'w3' });
    const cA = T.doc.comments({ path: '/w/PLAN.md', from: 'w1', items: [{ quote: 'q', note: 'about A' }] });
    const eA = T.doc.edited({ path: '/w/PLAN.md', from: 'w1', summary: '+1 −0 lines' });
    const rowA = T.act.get('w1')._artifacts[':/w/PLAN.md'], rowB = T.act.get('w2')._artifacts[':/w/PLAN.md'];
    ok(!!(oA && oA.sessionId === 'w1' && oA.via === 'registry' && oNone && oNone.sessionId === 'w2' && oOther && oOther.sessionId === 'w2'
      && cA.ok && T.rec.sent.length === 1 && T.rec.sent[0].sid === 'w1' && eA.ok && rowA && rowA.by === 'user' && rowA.edits === 1 && rowB && !(rowB.edits > 0) && T.rec.stashed.length === 1 && T.rec.stashed[0].cid === 'conv-1'),
      'B-b0e3 two writers (A older, B newer, both hold the file): a window opened from A\'s card types its comments into A and its save touches A\'s row and notes conv-1; no `from`, or a `from` holding nothing, ⇒ the newest holder B',
      { oA, oNone, oOther, sent: T.rec.sent.map((x) => x.sid), stashed: T.rec.stashed.map((x) => x.cid) });
    // the PURE pick: `prefer` decides only when ITS registry holds the path
    const REGS = [{ sessionId: 'a', rows: { ':/x.md': { lastAt: 1 } } }, { sessionId: 'b', rows: { ':/x.md': { lastAt: 2 } } }, { sessionId: 'c', rows: {} }];
    const pick = (m, prefer) => { const r = m.ownerOfIn(REGS, { path: '/x.md', prefer }); return r ? r.sessionId : null; };
    ok(pick(AF, 'a') === 'a' && pick(AF, 'c') === 'b' && pick(AF, null) === 'b' && pick(AF, '') === 'b', 'ownerOfIn: `prefer` wins only when its own registry holds the path; else the newest');
    // RED CONTROLS — each proves its plant first (the line stands once, the copy lacks it)
    const MC = mutantCopies('docmodel-b0e3', REPO);
    const DESRC = fs.readFileSync(path.join(REPO, 'src/server/doc-engine.js'), 'utf8'), PL1 = ', prefer: from ? String(from) : null';
    // EVERY PLANT'S ANCHOR CHECKED BY HAND (主开发 r240: no module with a side effect at import): found exactly ONCE, else red BY NAME —
    // the copy is the text before the anchor, the replacement, the text after it
    const plant = (src, anchor, to, name) => { const i = src.indexOf(anchor); if (i < 0) return { why: `ANCHOR GONE «${name}»` }; if (src.indexOf(anchor, i + 1) >= 0) return { why: `ANCHOR NOT UNIQUE «${name}»` }; return { text: src.slice(0, i) + to + src.slice(i + anchor.length) }; };
    const p0 = plant(DESRC, PL1, '', 'b0e3-engine-no-prefer'), de0 = p0.text || null;
    ok(!!de0 && !de0.includes(PL1), 'CONTROL plant: the engine hands the window\'s `from` to the registry at ONE site, and the copy does not', p0.why);
    const R0 = de0 ? two(MC.load('src/server/doc-engine.js', de0, 'no-prefer')) : null;
    const o0 = R0 ? R0.doc.ownerOf({ path: '/w/PLAN.md', from: 'w1' }) : null;
    ok(!!o0 && o0.sessionId === 'w2', 'RED CONTROL: an engine that drops the window\'s `from` sends A\'s comment to the newest holder B (the release)', o0);
    const AFSRC = fs.readFileSync(path.join(REPO, 'src/artifacts.js'), 'utf8'), PL2 = "    if (prefer != null && prefer !== '' && String(r.sessionId) === String(prefer)) return { sessionId: r.sessionId, row };\n";
    const p2 = plant(AFSRC, PL2, '', 'b0e3-pick-no-prefer'), af0 = p2.text || null;
    ok(!!af0 && !af0.includes(PL2), 'CONTROL plant: ownerOfIn\'s `prefer` line stands once in artifacts.js, and the copy lacks it', p2.why);
    ok(!!af0 && pick(MC.load('src/artifacts.js', af0, 'no-prefer-pick'), 'a') === 'b', 'RED CONTROL: a pick without `prefer` answers the newest holder (b) for a window opened from a');
    // B-b0e3's REMAINDER (2.369.414): the window's OWN conversation STOPPED. A window from A is seen once while A lives (GET /api/doc/owner:
    // A and B both seen holding the file); A stops (its session and its registry rows gone, as session-stdout's exit does); A's window
    // comments ⇒ A's conversation (its stash), never the live holder B. A document A never held still goes to B, as before.
    const St = two(DE, { strict: true });
    const seen = St.doc.ownerOf({ path: '/w/PLAN.md', from: 'w1' });
    St.act.delete('w1');
    const oSt = St.doc.ownerOf({ path: '/w/PLAN.md', from: 'w1' }), oNever = St.doc.ownerOf({ path: '/w/OTHER.md', from: 'w1' });
    const cSt = St.doc.comments({ path: '/w/PLAN.md', from: 'w1', items: [{ note: 'about A, stopped' }] });
    const stA = St.rec.stashed.filter((x) => x.source === 'doc-comment');
    // every fact the leg judges, printed green or red (主开发 r185: a judging leg prints what it judged)
    console.log('    facts: ' + JSON.stringify({ seen: seen && [seen.sessionId, seen.via], stopped: oSt && [oSt.sessionId, oSt.conversationId, oSt.via], never: oNever && [oNever.sessionId, oNever.via], comments: cSt && [cSt.ok, cSt.delivered], stashed: St.rec.stashed.map((x) => [x.cid, x.source]), sent: St.rec.sent.map((x) => x.sid) }));
    ok(!!(seen && seen.sessionId === 'w1' && oSt && oSt.via === 'stopped' && oSt.conversationId === 'conv-1' && oNever && oNever.sessionId === 'w2'
      && cSt.ok && cSt.delivered === 'stashed' && stA.length === 1 && stA[0].cid === 'conv-1' && St.rec.sent.length === 0),
      'B-b0e3 remainder: A (seen holding the file while it lived) STOPPED, B live and holding it — A\'s window comments into A\'s stash (via stopped), never to B; a document A never held still goes to the live holder B',
      { seen, oSt, oNever, cSt: cSt && { ok: cSt.ok, delivered: cSt.delivered }, stashed: St.rec.stashed.map((x) => [x.cid, x.source]), sent: St.rec.sent.map((x) => x.sid) });
    // RED CONTROL: an engine without the held check sends A's comment to the live holder B (the 2.369.412 bound); its plant proven first
    const PL3 = "      if (cid && memo.held(docKey, cid)) return { sessionId: String(from), conversationId: cid, via: 'stopped' };\n";
    const p3 = plant(DESRC, PL3, '', 'b0e3-engine-no-held'), de3 = p3.text || null;
    ok(!!de3 && !de3.includes(PL3), 'CONTROL plant: the engine\'s held check stands once, and the copy lacks it', p3.why);
    const R3 = de3 ? two(MC.load('src/server/doc-engine.js', de3, 'no-held'), { strict: true }) : null;
    if (R3) { R3.doc.ownerOf({ path: '/w/PLAN.md', from: 'w1' }); R3.act.delete('w1'); }
    const o3 = R3 ? R3.doc.ownerOf({ path: '/w/PLAN.md', from: 'w1' }) : null;
    console.log('    RED copy answered: ' + JSON.stringify(o3 && [o3.sessionId, o3.conversationId, o3.via]));
    ok(!!o3 && o3.conversationId !== 'conv-1' && o3.sessionId === 'w2', 'RED CONTROL: an engine without the held check sends a stopped A\'s window to the live holder B', o3);
    for (const r of copiesCensus(MC.files, MC.dir, REPO, { minCopies: 2, label: 'B-b0e3 ' })) ok(verdictOf(r.pass), r.name, r.detail);
  }
  ok(w.doc.edited({ path: '/w/x.txt', from: 'w1', summary: 's' }).code === 'bad_path' && w.doc.edited({ path: '/w/a.md', from: 'w1', summary: ' ' }).code === 'bad_summary' && w.doc.edited({ path: '/w/a.md', from: '', summary: 's' }).code === 'no_owner', 'the edit note refuses a non-markdown path, an empty summary, no owner — by name');
  // the routes: an agent bearer is refused on every one
  const routes = {}; const app = { get: (p, h) => { routes['GET ' + p] = h; }, post: (p, h) => { routes['POST ' + p] = h; } };
  require('../src/routes/doc.js').registerDocRoutes(app, { doc: w.doc });
  const call = (k, req) => { let out = { status: 200 }; const res = { status(s) { out.status = s; return res; }, json(b) { out.body = b; return res; } }; routes[k]({ headers: {}, query: {}, body: {}, ...req }, res); return out; };
  ok(Object.keys(routes).sort().join() === 'GET /api/doc/owner,POST /api/doc/comments,POST /api/doc/edited', 'three owner routes', Object.keys(routes));
  ok(verdictOf(Object.keys(routes).every((k) => { const o = call(k, { headers: { authorization: 'Bearer vsst_x' } }); return o.status === 403 && o.body.code === 'agent_forbidden'; })), 'an agent\'s vsst_ bearer ⇒ 403 agent_forbidden on every route (a comment / an edit is the user\'s act)');
  const own = call('GET /api/doc/owner', { query: { path: '/w/BRIEF.md', from: 'w1' } });
  const c409 = call('POST /api/doc/comments', { body: { path: '/w/BRIEF.md', items: [{ note: 'n' }] } });
  ok(gateOf(own.body.owner) && own.body.owner.via === 'from' && c409.status === 409 && c409.body.code === 'no_owner', 'owner read; no_owner ⇒ 409 with its code', [own.body, c409]);
}

// ── §7 wiring pins ──
console.log('§7 wiring pins');
const ui = read('src/lib/doc-window-ui.js'), dmd = read('src/lib/doc-markdown.js'), door = read('src/lib/doc-window.js'), eng = read('src/server/doc-engine.js');
ok(!/innerHTML|outerHTML|insertAdjacentHTML|document\.write/.test(ui + dmd), 'the window writes no HTML strings — the view is ProseMirror\'s DOM, every word textContent');
ok(gateOf(/const raw = node\.attrs\.src, tg = raw \? mdImageTarget\(raw, \{ filePath: path \}\) : \{ kind: 'none' \};\n\s+const kept = tg\.kind === 'keep' \? safeImageSrc\(raw\) : null;\n[\s\S]{0,1400}?\n\s+if \(tg\.kind === 'local'\) img\.src = mdImageUrl\(tg\.path, host\); else if \(kept && !kept\.startsWith\('\/\/'\)\) img\.src = kept;/.test(ui)) && verdictOf(/renderHTML\(\{ HTMLAttributes: a \}\) \{ const href = safeHref\(a\.href\);/.test(dmd)), 'images are set via .src after safeImageSrc (r5721: a local path through the one resolver, src/lib/md-images.js — r5841: the resolver first, safeImageSrc on the remote road; r5948: the figure says why in between); a link\'s href is re-validated at every render (safeHref)');
const HREF = [['https://a.b/c', true], ['mailto:x@y', true], ['docs/x.md', true], ['#top', true], ['javascript:alert(1)', false], ['JAVASCRIPT:x', false], ['data:text/html,x', false], ['vbscript:x', false], ['java\nscript:x', false]];
ok(verdictOf(HREF.every(([h, w]) => !!MD.safeHref(h) === w)), 'safeHref: http(s) / mailto / relative / #fragment only', HREF.filter(([h, w]) => !!MD.safeHref(h) !== w));
const IMG = [['https://a/x.png', true], ['img/x.png', true], ['data:image/png;base64,AA', true], ['data:image/svg+xml,<svg>', false], ['javascript:x', false], ['file:///etc/passwd', false]];
ok(verdictOf(IMG.every(([h, w]) => !!MD.safeImageSrc(h) === w)), 'safeImageSrc: http(s), a raster data:image, a relative path (served by /api/file/raw)', IMG.filter(([h, w]) => !!MD.safeImageSrc(h) !== w));
ok(gateOf(/body: JSON\.stringify\(\{ path, content: text, host: host \|\| undefined \}\)/.test(ui)) && (ui.match(/fetch\('\/api\/file\/write'/g) || []).length === 1, 'a save writes THIS window\'s path only, through the existing /api/file/write route (one call site)');
ok(gateOf(/if \(M\.saveVerdict\(\{ disk, base: S\.base, confirmed: S\.confirmed \}\) === 'ask'\)/.test(ui)) && verdictOf(/const v = M\.conflictVerdict\(\{ disk, base: S\.base, dirty: S\.dirty, kept: S\.kept \}\);/.test(ui)), 'the window asks the model\'s conflict + save verdicts (never its own copy)');
ok(gateOf(/const timer = host \? 0 : setInterval\(check, POLL_MS\);/.test(ui)) && gateOf(/const POLL_MS = 2000;/.test(ui)) && gateOf(/window\.addEventListener\('focus', check, \{ signal \}\);/.test(ui)) && verdictOf(/onFileChanged\(\(d\) => \{ if \(sameFile\(d, \{ host: host \|\| null, path \}\)\) check\(\); \}, \{ signal \}\);/.test(ui)), 'live: a 2 s poll on this machine only, refocus + the file-changed relay everywhere — all on the window\'s signal');
{
  const acorn = require('acorn'); const loose = [];
  (function walk(n) { if (!n || typeof n.type !== 'string') return; if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && n.callee.property.name === 'addEventListener') { const obj = ui.slice(n.callee.object.start, n.callee.object.end); const third = n.arguments[2] ? ui.slice(n.arguments[2].start, n.arguments[2].end) : ''; if (!/\bsignal\b/.test(third) && !/^(b|x|cancel|add|signal)$/.test(obj)) loose.push(obj + '.addEventListener(' + ui.slice(n.arguments[0].start, n.arguments[0].end)); } for (const k in n) { const v = n[k]; if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v.type === 'string') walk(v); } })(acorn.parse(ui, { ecmaVersion: 'latest', sourceType: 'module' }));
  ok(loose.length === 0, 'every window-level listener rides the window\'s AbortController signal (only the transient popover / note / strip-row buttons, which die with their elements, and the abort hook itself go without)', loose);
}
ok(gateOf(/draftKey = 'doc:' \+ draftId/.test(ui)) && gateOf(/saveDraft\('doc', draftId, comments\.length \? comments\.slice\(\) : ''\)/.test(ui)) && gateOf(/let comments = M\.commentRows\(loadDraft\('doc', draftId\)\);/.test(ui)) && gateOf(/sync\?\.on\('drafts', draftKey, onRecord\);/.test(ui)) && verdictOf(/saveDraft, loadDraft, getStateSync, isPhone:/.test(door)), 'lane doc-comments-synced: the strip\'s record is the server\'s drafts SyncStore row doc:<host>\\u0001<path> through the composer\'s draft door (handed over by the door), bounded by commentRows, live through the StateSync listener');
ok((ui.match(/localStorage\.(get|set|remove)Item\(oldKey/g) || []).length === 3 && gateOf(/const merged = M\.mergeComments\(comments, local\);/.test(ui)) && verdictOf(/if \(!sync \|\| !\(await sync\.init\('drafts'\)\) \|\| signal\.aborted\) return;/.test(ui)), 'the browser\'s old copy is read ONCE after the store\'s snapshot (a loading store is never taken for an empty one), merged by the model, removed (only rows past the cap stay) — never written with the strip');
ok(gateOf(/drop\(batch\);/.test(ui)) && gateOf(/drop\(batch\.slice\(0, r\.sent\)\);/.test(ui)) && verdictOf(/const drop = \(rows\) => \{ const gone = new Set\(rows\.map\(\(c\) => c\.id\)\); comments = comments\.filter\(\(c\) => !gone\.has\(c\.id\)\); saveComments\(true\);/.test(ui)), 'Send all removes the rows IT sent (by id — another client\'s row added meanwhile stays) and writes at once; a part-way send removes only what went out');
ok(verdictOf(/const lines = v\.batches\.map\(\(b\) => agentText\(b\.text, \{ kind: 'block', max: M\.LIMITS\.messageBytes \}\)\);/.test(eng)), 'each comments message goes through THE belt (peer-text toAgentText) before the sender or the stash');
ok(!/from '(prosemirror|markdown-it|@tiptap)/.test(door) && verdictOf(/import\(new URL\('\/doc-editor\.js', location\.origin\)\.href\)/.test(door)), 'the door (main bundle) imports no editor module — the editor is the lazy public/doc-editor.js');
const pkg = JSON.parse(read('package.json'));
const PINS = ['@tiptap/core', '@tiptap/extension-image', '@tiptap/extension-link', '@tiptap/extension-list', '@tiptap/extension-table', '@tiptap/markdown', '@tiptap/pm', '@tiptap/starter-kit']; // lane doc-editor-wheel
ok(verdictOf(PINS.every((p) => /^\d+\.\d+\.\d+$/.test(pkg.dependencies[p] || ''))), 'the editor packages are pinned EXACT', PINS.map((p) => p + '@' + pkg.dependencies[p]));
ok(gateOf(/esbuild src\/doc-editor-entry\.js --bundle --outfile=public\/doc-editor\.js --format=esm/.test(pkg.scripts['build:bundles'])) && verdictOf(/^public\/doc-editor\.js$/m.test(read('.gitignore'))), 'npm run build makes public/doc-editor.js (gitignored build output)');

{ // HOT FIX 2.369.257: many messages, in order, through the same door; a failure part-way names what went out
  const want = M.commentsBatches('/w/BRIEF.md', EIGHTEEN).batches.map((b) => b.text);
  const w = world();
  const r = w.doc.comments({ path: '/w/BRIEF.md', from: 'w1', items: EIGHTEEN });
  ok(gateOf(r.ok) && r.delivered === 'sent' && r.messages === want.length && want.length >= 3 && r.sent === 18 && r.count === 18 && w.rec.sent.map((x) => x.text).join('\u0000') === want.join('\u0000') && verdictOf(w.rec.sent.every((x) => x.sid === 'w1' && x.opts.origin === 'doc-comment')), `18 comments ⇒ ${want.length} calls on THE typing sender, in order`, r);
  const w2 = world({ sendOk: false });
  const r2 = w2.doc.comments({ path: '/w/BRIEF.md', from: 'w1', items: EIGHTEEN });
  ok(gateOf(r2.ok) && r2.delivered === 'stashed' && r2.messages === want.length && w2.rec.sent.length === 1 && w2.rec.stashed.map((x) => x.text).join('\u0000') === want.join('\u0000') && verdictOf(w2.rec.stashed.every((x) => x.cid === 'conv-1' && x.source === 'doc-comment')), `no live process ⇒ ${want.length} stash rows, in order`, w2.rec.stashed.length);
  const w3 = world({ sendOk: (n) => n !== 2 });
  const r3 = w3.doc.comments({ path: '/w/BRIEF.md', from: 'w1', items: EIGHTEEN });
  const first = M.commentsBatches('/w/BRIEF.md', EIGHTEEN).batches[0].count;
  ok(!r3.ok && r3.code === 'input_rejected' && r3.sent === first && w3.rec.sent.length === 2 && w3.rec.stashed.length === 0, `the sender refuses message 2 ⇒ fail with sent = ${first} (message 1's count), nothing stashed, message 3 never sent`, r3);
  ok(!('too_long' in DE.STATUS), 'too_long is gone from the engine (a long set is never refused)');
}

// ── §8 patched copies: each rule removed turns its table red ──
console.log('§8 patched-copy controls');
const MUT = mutantCopies('docmodel', REPO);
const msrc = read('src/doc-model.js');
const RULES = [
  ['the round-trip compare removed (every file "lossless")', "for (let i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) return { ok: false, code: 'lossy', line: i + 1 };", '', (X) => X.fidelityVerdict('Price 5 * 3\n', 'Price 5 \\* 3').ok === true],
  ['the CRLF rule removed', "  ['crlf', (s) => s.includes('\\r')],", "  ['crlf_off', () => false],", (X) => !X.rawReasons('a\\r\\nb').includes('crlf')],
  ['the packer\'s 4 KB fit removed', ' && utf8Len(commentsText(path, rows, start, of)) <= LIMITS.messageBytes;', ';', (X) => { try { X.commentsBatches('/w/docs/设计.md', EIGHTEEN); return false; } catch (e) { return /past the bound/.test(e.message); } }],
  ['the numbering restarts per message', 'commentsText(path, rows, from, groups.length', 'commentsText(path, rows, 0, groups.length', (X) => X.commentsBatches('/w/docs/设计.md', EIGHTEEN).batches[1].text.split('\n')[1].startsWith('① ')],
  ['the quote bound removed', 'const quote = clip(oneLine(x.quote), LIMITS.quote);', 'const quote = oneLine(x.quote);', (X) => X.commentsBatches('/a.md', [{ quote: 'q'.repeat(500), note: 'n' }]).batches[0].text.includes('q'.repeat(300))],
  ['the dirty check removed (a repaint over unsaved edits)', "  if (!dirty) return 'repaint';", "  return 'repaint';", (X) => X.conflictVerdict({ disk: 11, base: 10, dirty: true }) === 'repaint'],
  ['the merge lets a stale browser copy clobber the server\'s row', 'return commentRows([...s, ...commentRows(local).filter((c) => !have.has(c.id))]);', 'return commentRows([...commentRows(local), ...s]);', (X) => X.mergeComments([{ id: 's', quote: '', note: 'server' }], [{ id: 's', quote: '', note: 'stale' }])[0].note === 'stale'],
  ['the record drops a raw-block comment\'s anchor (the int259 seam undone)', '    const raw = commentRaw(r.raw);\n', '    const raw = null;\n', (X) => !X.commentRows([{ id: 'r', note: 'x', raw: { pos: 1, line: 2, kind: 'html' } }])[0].raw],
  ['the record\'s row cap removed', '    if (out.length >= LIMITS.sendItems) break;\n', '', (X) => X.commentRows(Array.from({ length: 250 }, (_, i) => ({ id: 'r' + i, note: 'n' }))).length === 250],
  ['the save ask removed (a silent overwrite)', "return disk && disk > base && !(confirmed && confirmed >= disk) ? 'ask' : 'write';", "return 'write';", (X) => X.saveVerdict({ disk: 11, base: 10 }) === 'write'],
];
for (const [name, from, to, red] of RULES) {
  ok(verdictOf(msrc.includes(from)), `control target present: ${name}`);
  const X = MUT.load('src/doc-model.js', editAnchor(msrc, from, to, "src/doc-model.js"), name.slice(0, 12));
  ok(verdictOf(red(X)), `CONTROL: ${name} ⇒ its table goes red`);
}
for (const c of copiesCensus(MUT.files, MUT.dir, REPO, { minCopies: RULES.length })) ok(verdictOf(c.pass), c.name, c.detail);

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass} passed)`);
process.exit(fail ? 1 : 0);
