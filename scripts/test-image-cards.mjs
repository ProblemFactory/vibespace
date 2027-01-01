#!/usr/bin/env node
// Image media cards (2.369.48, owner ask: "view image 能不能也多媒体化：可以展开
// 直接看到图像内容，点开可以放大"). Every image a tool LOOKED AT renders as one
// expandable media block (open by default, thumbnail in the body, click-to-zoom
// through the standard .chat-img overlay), drawn from disk via /api/file/raw —
// host-qualified for remote sessions — never from bytes in the message
// (the 2.369.35 law). Pins, against the REAL renderer module in node:
//   ① claude Read of an image → media card (2.369.35 lifted the bytes but the
//      Read branch returned BEFORE the generic thumbnail splice, and the splice
//      itself carried a stray '' that broke the URL — the card never showed)
//   ② remote session → &host=<hostId> on the raw URL; local → no host param
//   ③ non-image cards are byte-for-byte what they were (Read of a .md, Grep)
//   ④ codex view_image {path} → the same card; the normalizer makes ONE card per
//      call_id across the wrapper stub / rollout twin / event_msg
//      view_image_tool_call (formerly SKIPPED) and lifts input_image output
//      blocks to {mediaType, bytes}
//   ⑤ XSS: a path carrying "><img onerror> never reaches the DOM unescaped
//   ⑥ ACP/claude inline image blocks keep their data: URL inside the same wrapper
//   ⑦ wiring: capture-phase error delegate (broken thumbnails), fold hides the
//      card's DOM (lazy thumbnails never fetch), i18n, ci registration
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { verdictOf, gateOf } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { anchored, scratch } from './scratch.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
let pass = 0, fail = 0;
const ok = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? ' — ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 500) : '')); } };
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');

// The renderer's module graph reaches the build-generated (gitignored)
// build-version.js through telemetry-client; the gate builds first, a bare
// run of this suite gets a stand-in so the import resolves.
const bv = path.join(REPO, 'src/lib/build-version.js');
if (!fs.existsSync(bv)) fs.writeFileSync(bv, "// GENERATED at build (gitignored) — stand-in written by test-image-cards\nexport const BUILD_VERSION = 'test';\n");
const R = await import(pathToFileURL(path.join(REPO, 'src/lib/chat-renderers.js')).href);
const mk = (host = null) => new R.ChatRenderers({ ws: null, sessionId: 's1', app: null, messageList: { addEventListener() {} }, getSessionCtx: () => ({ cwd: '/w', host }) });
const block = (o) => ({ type: 'tool_result', status: 'ok', ...o });
const readImg = (fp, extra = {}) => block({ toolName: 'Read', input: { file_path: fp }, output: '[{"type":"text","text":"[image image/png · 12 KB]"}]', images: [{ mediaType: 'image/png', bytes: 12345 }], ...extra });

// ── ① claude Read of an image → media card ──
{
  const html = mk().renderToolResult(readImg('/w/shots/a b.png'), {});
  ok('Read(image) renders an OPEN media block (owner: 展开直接看到)', verdictOf(/<details class="chat-diff chat-media" open>/.test(html)), html);
  ok('…thumbnail is the FILE from disk via /api/file/raw, lazy, in the standard zoom class', verdictOf(/<img class="chat-img chat-tool-img" loading="lazy" src="\/api\/file\/raw\?path=%2Fw%2Fshots%2Fa%20b\.png"/.test(html)), html);
  ok("…no stray quotes in the URL (the 2.369.35 `''` typo)", !/\.png''/.test(html) && !/raw\?path=[^"]*'/.test(html), html);
  ok('…summary carries an SVG icon + basename + format/size chip (never emoji, never the mime literal — the card grammar)', verdictOf(/<summary class="chat-diff-summary"><svg[\s\S]*?<\/svg> a b\.png <span class="chat-media-meta" data-chip="size">PNG · 12 KB<\/span><\/summary>/.test(html)), html);
  ok('…the honest fallback line is present (shown by the error delegate, no inline JS)', gateOf(/<span class="chat-media-missing">Image not available on this machine<\/span>/.test(html)) && !/onerror=/.test(html), html);
  ok('…no base64 anywhere in the card', !/base64/.test(html));
  // THE LIFTED BLOCKS DECIDE, NEVER THE EXTENSION. Real fleet shape (claude
  // cli 2.1.85; every one of the 10 `Read *.svg` tool_results in the local
  // corpus, 4 of them in one session): the result comes back as a PLAIN
  // numbered STRING ("1\t<svg xmlns=…"), NOT image blocks — classifying it as
  // an image by extension dropped the source entirely (silent loss).
  const svgSource = '1\t<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 92 36" width="92" height="36">\n2\t  <path d="M6.44 25.0V24.8"/>\n3\t</svg>';
  const svg = mk().renderToolResult(block({ toolName: 'Read', input: { file_path: '/tmp/logo.svg' }, output: svgSource }), {});
  ok('a Read of an .svg whose result is TEXT keeps the code-block card — the SOURCE is never dropped', gateOf(/✓ 3 lines/.test(svg)) && gateOf(/data-lang="xml" data-filepath="\/tmp\/logo\.svg"/.test(svg)) && gateOf(/hljs-name">svg<\/span>/.test(svg)) && gateOf(/viewBox/.test(svg)) && gateOf(/M6\.44 25\.0V24\.8/.test(svg)) && !/View image/.test(svg), svg);
  ok('…and the drawable file is ALSO shown, as a thumbnail appended BELOW the code block', gateOf(/chat-media/.test(svg)) && gateOf(/path=%2Ftmp%2Flogo\.svg/.test(svg)) && svg.indexOf('chat-media') > svg.indexOf('✓ 3 lines'), svg);
  const textJpg = mk().renderToolResult(block({ toolName: 'Read', input: { file_path: '/w/x.jpg' }, output: 'ok' }), {});
  ok('same for any image extension with a text result (an .jpg Read that returned text is a text card, not a media card)', gateOf(/✓ 1 lines/.test(textJpg)) && gateOf(/chat-media/.test(textJpg)) && !/View image/.test(textJpg), textJpg);
}

// ── ② remote sessions: the raw URL names the host ──
{
  const remote = mk('box-1').renderToolResult(readImg('/srv/shot.png'), {});
  ok('remote session → &host=<hostId> rides the raw URL (routes/files.js rfs dispatch)', verdictOf(/src="\/api\/file\/raw\?path=%2Fsrv%2Fshot\.png&amp;host=box-1"/.test(remote)), remote);
  const local = mk(null).renderToolResult(readImg('/srv/shot.png'), {});
  ok('local session → no host param', gateOf(/src="\/api\/file\/raw\?path=%2Fsrv%2Fshot\.png"/.test(local)) && !/host=/.test(local), local);
  const odd = mk('h/1&2').renderToolResult(readImg('/srv/shot.png'), {});
  ok('hostId is URL-encoded', verdictOf(/host=h%2F1%262"/.test(odd)), odd);
}

// ── ③ non-image cards unchanged ──
{
  const r = mk();
  const md = r.renderToolResult(block({ toolName: 'Read', input: { file_path: '/w/README.md' }, output: '# hi\nline2' }), {});
  ok('Read of a text file is the code-block card (no media block)', !/chat-media/.test(md) && gateOf(/✓ 2 lines/.test(md)) && verdictOf(/chat-link-path/.test(md)), md);
  const grep = r.renderToolResult(block({ toolName: 'Grep', input: { pattern: 'x' }, output: 'a\nb' }), {});
  ok('a generic tool without images has no media/thumbnail markup at all', !/chat-media|chat-tool-images|chat-tool-img/.test(grep) && verdictOf(/<summary class="chat-diff-summary">Input<\/summary>/.test(grep)), grep);
  const mcpShot = r.renderToolResult(block({ toolName: 'mcp__chrome__screenshot', input: { full: true }, output: '[image image/jpeg · 88 KB]', images: [{ mediaType: 'image/jpeg', bytes: 90000 }] }), {});
  ok('an image with NO path on disk (MCP screenshot) stays a size chip — nothing drawable, no <img>', gateOf(/<span class="chat-tool-image-chip" data-chip="size">JPEG · 88 KB<\/span>/.test(mcpShot)) && !/<img/.test(mcpShot), mcpShot);
  const genericFile = r.renderToolResult(block({ toolName: 'mcp__fs__read', input: { file_path: '/w/pic.webp' }, output: '[image image/webp · 5 KB]', images: [{ mediaType: 'image/webp', bytes: 5000 }] }), {});
  ok('a generic tool whose input names an image file draws it (media block inside .chat-tool-images)', gateOf(/<div class="chat-tool-images"><details class="chat-diff chat-media" open>/.test(genericFile)) && verdictOf(/path=%2Fw%2Fpic\.webp/.test(genericFile)), genericFile);
  const tiff = r.renderToolResult(block({ toolName: 'Read', input: { file_path: '/w/scan.tiff' }, output: 'binary' }), {});
  ok('a non-browser-renderable extension (tiff) is not promised as a thumbnail', !/chat-media/.test(tiff), tiff);
  // …and when the harness DID lift image blocks for a format the browser
  // cannot decode, the card is honest: the chip/size line, never an <img>
  // that can only break
  const tiffImg = r.renderToolResult(block({ toolName: 'Read', input: { file_path: '/w/scan.tiff' }, output: '[image image/tiff · 2.0 MB]', images: [{ mediaType: 'image/tiff', bytes: 2097152 }] }), {});
  ok('a tiff/heic Read WITH lifted image blocks is an image card with the type/size chip and NO <img> (unrenderable ≠ broken thumbnail)', gateOf(/Read/.test(tiffImg)) && gateOf(/<span class="chat-tool-image-chip" data-chip="size">TIFF · 2\.0 MB<\/span>/.test(tiffImg)) && !/<img/.test(tiffImg) && !/chat-media-missing/.test(tiffImg), tiffImg);
  const heic = r.renderToolResult(block({ toolName: 'Read', input: { file_path: '/w/IMG.HEIC' }, output: '[image image/heic · 3.0 MB]', images: [{ mediaType: 'image/heic', bytes: 3145728 }] }), {});
  ok('…same for .heic', gateOf(/<span class="chat-tool-image-chip" data-chip="size">HEIC · 3\.0 MB<\/span>/.test(heic)) && !/<img/.test(heic), heic);
}

// ── ④ codex view_image ──
{
  const html = mk('h2').renderToolResult(block({ toolName: 'view_image', input: { path: '/tmp/shot.png', detail: 'original' }, output: 'viewed /tmp/shot.png' }), {});
  ok('codex view_image {path} → the same media card (View image label, host-qualified URL)', gateOf(/View image/.test(html)) && gateOf(/chat-media/.test(html)) && verdictOf(/path=%2Ftmp%2Fshot\.png&amp;host=h2/.test(html)), html);
  const { CodexMessageManager } = require(path.join(REPO, 'src/codex-message-manager.js'));
  ok('view_image_tool_call left the SKIPPED set (it is routed now)', !CodexMessageManager.SKIPPED_EVENT_TYPES.has('view_image_tool_call'));
  const b64 = Buffer.alloc(6000).toString('base64');
  // wrapper stub twin (buffer) + codex's own rollout twin + the engine event + the
  // rollout's input_image output — the merge keeps all of them (different
  // fingerprints); the normalizer must still make ONE card
  const mm = new CodexMessageManager('cx');
  const msgs = mm.convertHistory([
    { type: 'response_item', payload: { type: 'function_call', name: 'view_image', arguments: JSON.stringify({ path: '/tmp/shot.png' }), call_id: 'call_1' } },
    { type: 'response_item', payload: { type: 'function_call_output', call_id: 'call_1', output: 'viewed /tmp/shot.png', is_error: false } },
    { type: 'response_item', payload: { type: 'function_call', name: 'view_image', arguments: JSON.stringify({ path: '/tmp/shot.png', detail: 'original' }), call_id: 'call_1', id: 'fc_1' } },
    { type: 'event_msg', payload: { type: 'view_image_tool_call', call_id: 'call_1', path: '/tmp/shot.png' } },
    { type: 'response_item', payload: { type: 'function_call_output', call_id: 'call_1', output: [{ type: 'input_image', image_url: 'data:image/png;base64,' + b64 }] } },
  ]);
  const cards = msgs.filter((m) => m.role === 'tool');
  ok('ONE card per call_id across stub twin + rollout twin + event (dedupe by call_id)', cards.length === 1, cards.map((m) => m.toolCallId + ':' + m.status));
  const c = cards[0]?.content?.[0] || {};
  ok('…complete, image fold kind, input merged from the twins, path kept', cards[0]?.status === 'complete' && cards[0]?.collapseKind === 'image' && c.input?.path === '/tmp/shot.png' && c.input?.detail === 'original', c.input);
  ok('…the rollout input_image output is LIFTED to {mediaType, bytes}; no base64 in the card', gateOf(Array.isArray(c.images)) && c.images[0]?.mediaType === 'image/png' && c.images[0]?.bytes === 6000 && !/base64|AAAA/.test(JSON.stringify(cards[0])) && verdictOf(/\[image image\/png · 6 KB\]/.test(c.output)), c);
  const html2 = mk().renderToolResult(c, cards[0]);
  ok('…and renders as the media card with the lifted size chip', gateOf(/chat-media/.test(html2)) && verdictOf(/PNG · 6 KB/.test(html2)), html2);
  const only = new CodexMessageManager('cx2').convertHistory([{ type: 'event_msg', payload: { type: 'view_image_tool_call', call_id: 'call_9', path: '/tmp/only.png' } }]).filter((m) => m.role === 'tool');
  ok('an event_msg WITHOUT the function_call pair still yields one complete view_image card (history without the wrapper stub)', only.length === 1 && only[0].status === 'complete' && only[0].collapseKind === 'image' && only[0].content[0].input.path === '/tmp/only.png', only);
  // live order (event first, pair later) also converges on one card
  const mm3 = new CodexMessageManager('cx3');
  const ops = [];
  mm3.onOp((op) => ops.push(op));
  mm3.processLive({ type: 'event_msg', payload: { type: 'view_image_tool_call', call_id: 'call_L', path: '/tmp/live.png' } });
  mm3.processLive({ type: 'response_item', payload: { type: 'function_call', name: 'view_image', arguments: JSON.stringify({ path: '/tmp/live.png', detail: 'original' }), call_id: 'call_L' } });
  mm3.processLive({ type: 'response_item', payload: { type: 'function_call_output', call_id: 'call_L', output: 'viewed' } });
  ok('live: event → call → output converges on one card (create once, edits after)', ops.filter((o) => o.op === 'create').length === 1 && mm3.messages.filter((m) => m.role === 'tool').length === 1 && mm3.messages.find((m) => m.role === 'tool')?.content[0].input.detail === 'original', ops.map((o) => o.op));
  // the wrapper's record contract (shared with test-codex-p2-wrapper's stub) is untouched
  const wrapper = read('data/bin/codex-chat-wrapper.js');
  ok("wrapper still records an imageView item as function_call view_image {path} + a 'viewed <path>' output", verdictOf(/type === 'imageView'[\s\S]{0,500}name: 'view_image', arguments: JSON\.stringify\(\{ path: p \}\)[\s\S]{0,300}output: `viewed \$\{p \|\| 'image'\}`/.test(wrapper)));
}

// ── ⑤ XSS ──
{
  const evil = '/tmp/x"><img src=x onerror=alert(1)>.png';
  const html = mk('h"><s>').renderToolResult(block({ toolName: 'Read', input: { file_path: evil }, output: 'x', images: [{ mediaType: 'image/png"><b>', bytes: 1 }] }), {});
  ok('a hostile path never lands in the DOM unescaped (attribute + text + URL param)', !/"><img src=x/.test(html) && !/<img src=x/.test(html) && !/<b>/.test(html) && !/<s>/.test(html), html);
  ok('…the raw URL carries it percent-encoded and the attribute value escaped', gateOf(/path=%2Ftmp%2Fx%22%3E%3Cimg%20src%3Dx%20onerror%3Dalert\(1\)%3E\.png&amp;host=h%22%3E%3Cs%3E"/.test(html)) && verdictOf(/alt="x&quot;&gt;&lt;img src=x onerror=alert\(1\)&gt;\.png"/.test(html)), html);
  const ev2 = mk().renderToolResult(block({ toolName: 'view_image', input: { path: evil }, output: 'viewed' }), {});
  ok('…same for the codex card', !/"><img src=x/.test(ev2) && verdictOf(/path=%2Ftmp%2Fx%22%3E/.test(ev2)), ev2);
}

// ── ⑥ inline image blocks (ACP/claude user attachments) keep the data: URL inside the wrapper ──
{
  const html = R.imageMediaHtml({ dataUrl: 'data:image/png;base64,AAAA', mediaType: 'image/png', name: 'Image' });
  ok('imageMediaHtml(dataUrl) → media block with the data: URL thumbnail + zoom class', verdictOf(/<details class="chat-diff chat-media" open><summary class="chat-diff-summary"><svg[\s\S]*?<\/svg> Image <span class="chat-media-meta" data-chip="size">PNG<\/span><\/summary><div class="chat-media-body"><img class="chat-img chat-tool-img" loading="lazy" src="data:image\/png;base64,AAAA" alt="Image">/.test(html)), html);
  const cr = read('src/lib/chat-renderers.js');
  ok('renderUserMsg routes image blocks (ACP + claude user attachments) through imageMediaHtml', verdictOf(/if \(b\.type === 'image'\) return imageMediaHtml\(\{ dataUrl: `data:\$\{b\.mediaType \|\| 'image\/png'\};base64,\$\{b\.data\}`/.test(cr)));
  ok('no drawable source → size chip, never an empty <img>', verdictOf(/^<span class="chat-tool-image-chip" data-chip="size">GIF · 2 KB<\/span>$/.test(R.imageMediaHtml({ mediaType: 'image/gif', bytes: 2048 }))));
  ok('isImagePath covers the browser-renderable set only', gateOf(R.isImagePath('/a/b.PNG')) && gateOf(R.isImagePath('x.avif')) && !R.isImagePath('/a/b.tiff') && !R.isImagePath('/a/b.md') && !R.isImagePath(''));
}

// ── ⑦ wiring pins ──
{
  const cv = read('src/lib/chat-view.js');
  ok("chat-view flags a broken thumbnail through a CAPTURE-phase 'error' delegate on the list (no inline handlers)", verdictOf(/this\._messageList\.addEventListener\('error', \(e\) => \{[\s\S]{0,400}classList\.add\('chat-media-broken'\)[\s\S]{0,100}\}, true\);/.test(cv)));
  ok('chat-view zooms any .chat-img through showImageOverlay (media thumbnails inherit the zoom)', (cv.match(/classList\.contains\('chat-img'\)\) \{\s*showImageOverlay\(e\.target\.src\)/g) || []).length >= 2);
  // THE CLASSIFIER LIVES IN THE PURE MODULE and answers by EVIDENCE, never by
  // extension: a claude `Read *.svg` comes back as numbered TEXT (12/12 real
  // fleet reads), and an extension rule both mis-counted it as an "image read"
  // and — since image members are fold-exempt — let a plain text card escape
  // its run (image-card review round 2, 2026-09-06).
  const RS = await import(pathToFileURL(path.join(REPO, 'src/lib/chat-run-summary.js')).href);
  const kindOf = (toolName, input, extra = {}) => RS.messageKind({ role: 'assistant', content: [{ type: 'tool_use', toolName, input, ...extra }] }, { toolCard: true });
  ok("a Read whose RESULT carried image blocks is 'image' — whatever the extension", kindOf('Read', { file_path: '/w/no-extension' }, { images: [{ mediaType: 'image/png', bytes: 1 }] }) === 'image'
    && kindOf('Read', { file_path: '/w/x.tiff' }, { images: [{ mediaType: 'image/tiff', bytes: 1 }] }) === 'image');
  ok("…and a Read whose result is TEXT is an ordinary file read, .png/.svg extension or not", kindOf('Read', { file_path: '/w/logo.svg' }) === 'read' && kindOf('Read', { file_path: '/w/shot.png' }) === 'read');
  ok('…codex/ACP keep deciding by their stamped collapseKind', RS.messageKind({ collapseKind: 'image', content: [{ type: 'tool_result', toolName: 'view_image', input: { path: '/w/a.png' } }] }, { toolCard: true }) === 'image');
  // …and the fold must not HIDE the image: 'image' is on by default and a lone
  // tool card auto-collapses, so every media card shipped folded into
  // "1 image read" (display:none ⇒ the lazy thumbnail never even fetched).
  // THE MEMBER IS EXEMPT, NOT THE RUN (image-card review round 2, 2026-09-06): in real sessions the media
  // card sits BETWEEN foldable cards (Bash → Read(png) → Bash), so a run-level
  // bail-out left it hidden in ~99% of real occurrences. Image members stay in
  // the run (rail, first/last, sticky, summary count) but never join the
  // collapsed set; a run with nothing else to fold gets no header at all.
  ok('image members are collected as run.inline inside flush(), and an all-image run builds no header', verdictOf(/const inline = new Set\(members\.filter\(\(el\) => memberKind\(el\) === 'image'\)\);\s*\n\s*if \(inline\.size === members\.length\) \{ run = \[\]; runKind = null; return; \}/.test(cv)), cv.slice(cv.indexOf('const inline = new Set'), cv.indexOf('const inline = new Set') + 240));
  ok('…decided INSIDE flush(), before the members.length threshold (a mixed run still folds)', cv.indexOf('const inline = new Set') > cv.indexOf('const hasTool = members.some') && cv.indexOf('const inline = new Set') < cv.indexOf('if (members.length >= (hasTool ? 1 : 2))'));
  ok('…the run record carries `inline` and _setRunOpen never collapses those members', gateOf(/const rec = \{ header, members, inline, footer: null, label, open: false, mkLabel, collabStats, _collabWasLive: collabLive \};/.test(cv))
    && verdictOf(/el\.classList\.toggle\('chat-run-collapsed', !run\.open && !run\.inline\?\.has\(el\)\);/.test(cv)));
  ok('…while rail / first / last stay member-wide (ONE members list — the image is a member, just never collapsed)', gateOf(/el\.classList\.toggle\('chat-run-member', run\.open\);\s*\n\s*el\.classList\.toggle\('chat-run-first', run\.open && i === 0\);\s*\n\s*el\.classList\.toggle\('chat-run-last', run\.open && i === n - 1\);/.test(cv))
    && verdictOf(/for \(const el of run\.members\) \{ if \(sticky\) this\._runStickyOpen\.add\(el\); else this\._runStickyOpen\.delete\(el\); \}/.test(cv)));
  const css = read('public/chat.css');
  ok('a collapsed fold hides the whole card (display:none → lazy thumbnails never fetch)', verdictOf(/\.chat-msg\.chat-run-collapsed,\s*\.chat-compact \.chat-msg\.chat-run-collapsed \{ display: none; \}/.test(css)));
  ok('media CSS: ~360×260 thumbnail, theme vars + --radius-sm, broken-state swap', gateOf(/\.chat-tool-img \{[^}]*max-width: min\(360px, 100%\);[^}]*max-height: 260px;[^}]*border-radius: var\(--radius-sm\)/.test(css)) && gateOf(/\.chat-media\.chat-media-broken \.chat-tool-img \{ display: none; \}/.test(css)) && gateOf(/\.chat-media\.chat-media-broken \.chat-media-missing \{ display: inline; \}/.test(css)) && !/\.chat-media[^{]*\{[^}]*#[0-9a-f]{3,6}/i.test(css));
  const zh = read('src/lib/i18n-zh.js'), ja = read('src/lib/i18n-ja.js');
  for (const k of ['"View image"', '"Image"', '"Image not available on this machine"']) ok(`i18n zh+ja carry ${k}`, gateOf(zh.includes(k + ':')) && verdictOf(ja.includes(k + ':')));
  ok('ci.mjs registers this suite', verdictOf(/'test-image-cards'/.test(read('scripts/ci.mjs'))));
  const kb = read('docs/kb-features.md');
  ok('kb-features documents the media card', gateOf(/media card|media block/.test(kb)) && verdictOf(/2\.369\.48/.test(kb)));
}

// ── ⑧ codex 0.153.4: `item_completed {item:{type:'ImageView'}}` IS the image view ──
// CORPUS FACT (82 local rollouts under ~/.codex/sessions, re-measured
// 2026-09-06): the 25 rollouts whose session_meta says cli_version 0.153.4
// carry 48 image views and every single one is an event_msg/item_completed
// ImageView item — ZERO `function_call view_image`, ZERO
// `view_image_tool_call`. Those two shapes appear only in the OLDER rollouts
// here (0.125.0/0.128.0/0.130.0: 98 calls + 15 events) and in the wrapper's
// LIVE stream. Until 2.369.48 both item_started and item_completed sat in
// SKIPPED_EVENT_TYPES, so a 0.153.4 conversation reopened from its rollout
// showed NO image cards at all.
// The 14 records below are cut VERBATIM from the 0.153.4 root rollout
// rollout-2026-09-05T13-26-05-01a0733f-… (its whole ImageView set at the time
// of the measurement); only the home prefix is anonymised.
const IMAGEVIEW_0153_JSONL = `
{"timestamp":"2026-09-05T20:55:42.622Z","ordinal":322,"type":"event_msg","payload":{"type":"item_completed","thread_id":"01a0733f-f028-7462-9769-be3e761a4f19","turn_id":"01a07340-04bc-7482-97fb-28ed6ed5a438","item":{"type":"ImageView","id":"exec-50c9dda7-3e61-4222-8498-e7222d29c523","path":"file:///home/u/w/proj/screenshots/studio.png"},"started_at_ms":1788641742622,"completed_at_ms":1788641742622}}
{"timestamp":"2026-09-05T20:55:42.628Z","ordinal":323,"type":"event_msg","payload":{"type":"item_completed","thread_id":"01a0733f-f028-7462-9769-be3e761a4f19","turn_id":"01a07340-04bc-7482-97fb-28ed6ed5a438","item":{"type":"ImageView","id":"exec-414888cb-8fa3-4da1-b028-33b915641e9b","path":"file:///home/u/w/proj/screenshots/mobile-studio.png"},"started_at_ms":1788641742628,"completed_at_ms":1788641742628}}
{"timestamp":"2026-09-05T20:58:58.429Z","ordinal":389,"type":"event_msg","payload":{"type":"item_completed","thread_id":"01a0733f-f028-7462-9769-be3e761a4f19","turn_id":"01a07340-04bc-7482-97fb-28ed6ed5a438","item":{"type":"ImageView","id":"exec-58cbe8a8-4752-4570-97b8-202a455e3a84","path":"file:///home/u/w/proj/screenshots/hero.png"},"started_at_ms":1788641938429,"completed_at_ms":1788641938429}}
{"timestamp":"2026-09-05T20:58:58.442Z","ordinal":390,"type":"event_msg","payload":{"type":"item_completed","thread_id":"01a0733f-f028-7462-9769-be3e761a4f19","turn_id":"01a07340-04bc-7482-97fb-28ed6ed5a438","item":{"type":"ImageView","id":"exec-61fe3918-eadd-4811-ac56-24be3e033aa0","path":"file:///home/u/w/proj/screenshots/floorplan.png"},"started_at_ms":1788641938442,"completed_at_ms":1788641938442}}
{"timestamp":"2026-09-05T21:22:55.492Z","ordinal":628,"type":"event_msg","payload":{"type":"item_completed","thread_id":"01a0733f-f028-7462-9769-be3e761a4f19","turn_id":"01a07367-0e0d-7f62-b0d8-fbfa86a1b204","item":{"type":"ImageView","id":"exec-5131e7c0-df74-4a2d-9e70-48b37b9f229a","path":"file:///home/u/w/proj/screenshots/v2-entry.png"},"started_at_ms":1788643375492,"completed_at_ms":1788643375492}}
{"timestamp":"2026-09-05T21:22:55.534Z","ordinal":629,"type":"event_msg","payload":{"type":"item_completed","thread_id":"01a0733f-f028-7462-9769-be3e761a4f19","turn_id":"01a07367-0e0d-7f62-b0d8-fbfa86a1b204","item":{"type":"ImageView","id":"exec-d22f82f1-f877-435d-bef9-07b325946b84","path":"file:///home/u/w/proj/screenshots/v2-sitting.png"},"started_at_ms":1788643375534,"completed_at_ms":1788643375534}}
{"timestamp":"2026-09-05T21:30:01.943Z","ordinal":760,"type":"event_msg","payload":{"type":"item_completed","thread_id":"01a0733f-f028-7462-9769-be3e761a4f19","turn_id":"01a07367-0e0d-7f62-b0d8-fbfa86a1b204","item":{"type":"ImageView","id":"exec-352600a0-ff99-4fca-97e9-374faa7a43c7","path":"file:///home/u/w/proj/screenshots/v2-mobile.png"},"started_at_ms":1788643801942,"completed_at_ms":1788643801943}}
{"timestamp":"2026-09-05T21:30:01.949Z","ordinal":761,"type":"event_msg","payload":{"type":"item_completed","thread_id":"01a0733f-f028-7462-9769-be3e761a4f19","turn_id":"01a07367-0e0d-7f62-b0d8-fbfa86a1b204","item":{"type":"ImageView","id":"exec-b985fb1f-eada-44c8-83da-4df619a7eeb4","path":"file:///home/u/w/proj/screenshots/v2-mobile-panel.png"},"started_at_ms":1788643801949,"completed_at_ms":1788643801949}}
{"timestamp":"2026-09-05T21:30:01.964Z","ordinal":762,"type":"event_msg","payload":{"type":"item_completed","thread_id":"01a0733f-f028-7462-9769-be3e761a4f19","turn_id":"01a07367-0e0d-7f62-b0d8-fbfa86a1b204","item":{"type":"ImageView","id":"exec-e3fad068-f02c-4175-af1e-0558d256ad90","path":"file:///home/u/w/proj/screenshots/v2-bath.png"},"started_at_ms":1788643801964,"completed_at_ms":1788643801964}}
{"timestamp":"2026-09-05T21:38:47.427Z","ordinal":865,"type":"event_msg","payload":{"type":"item_completed","thread_id":"01a0733f-f028-7462-9769-be3e761a4f19","turn_id":"01a07367-0e0d-7f62-b0d8-fbfa86a1b204","item":{"type":"ImageView","id":"exec-10e077b2-f3b6-42d5-b76e-7d6133aee6b8","path":"file:///home/u/w/proj/screenshots/v2-touch-mobile.png"},"started_at_ms":1788644327427,"completed_at_ms":1788644327427}}
{"timestamp":"2026-09-05T21:38:47.435Z","ordinal":866,"type":"event_msg","payload":{"type":"item_completed","thread_id":"01a0733f-f028-7462-9769-be3e761a4f19","turn_id":"01a07367-0e0d-7f62-b0d8-fbfa86a1b204","item":{"type":"ImageView","id":"exec-c98faf85-d820-4a41-afc0-807615edab57","path":"file:///home/u/w/proj/screenshots/v2-touch-controls.png"},"started_at_ms":1788644327435,"completed_at_ms":1788644327435}}
{"timestamp":"2026-09-05T22:24:21.388Z","ordinal":1317,"type":"event_msg","payload":{"type":"item_completed","thread_id":"01a0733f-f028-7462-9769-be3e761a4f19","turn_id":"01a07384-c656-71e3-b2c8-9d40c6ec95e3","item":{"type":"ImageView","id":"exec-e7b58295-a075-45e3-8af2-daf5f6ea7cb9","path":"file:///home/u/w/proj/screenshots/v3-installation.png"},"started_at_ms":1788647061388,"completed_at_ms":1788647061388}}
{"timestamp":"2026-09-05T22:24:21.397Z","ordinal":1318,"type":"event_msg","payload":{"type":"item_completed","thread_id":"01a0733f-f028-7462-9769-be3e761a4f19","turn_id":"01a07384-c656-71e3-b2c8-9d40c6ec95e3","item":{"type":"ImageView","id":"exec-e21c2839-c64c-4576-994e-c7a3da1e255f","path":"file:///home/u/w/proj/screenshots/v3-mobile-lab.png"},"started_at_ms":1788647061397,"completed_at_ms":1788647061397}}
{"timestamp":"2026-09-05T22:24:21.403Z","ordinal":1319,"type":"event_msg","payload":{"type":"item_completed","thread_id":"01a0733f-f028-7462-9769-be3e761a4f19","turn_id":"01a07384-c656-71e3-b2c8-9d40c6ec95e3","item":{"type":"ImageView","id":"exec-4fabc188-7c32-4f79-83e3-583598e9d26c","path":"file:///home/u/w/proj/screenshots/v3-mobile-body.png"},"started_at_ms":1788647061403,"completed_at_ms":1788647061403}}
`.trim().split('\n').map((l) => JSON.parse(l));

{
  const { CodexMessageManager } = require(path.join(REPO, 'src/codex-message-manager.js'));
  // COUNT CHECK on the real file's cut: 14 ImageView items → 14 image cards
  const cards = new CodexMessageManager('cx0153').convertHistory(IMAGEVIEW_0153_JSONL).filter((m) => m.role === 'tool');
  ok('0.153.4 rollout: 14 ImageView item_completed records → 14 image cards (this file rendered ZERO before 2.369.48)', cards.length === 14, cards.length);
  ok('…every card is COMPLETE — none left pending/streaming', cards.length === 14 && verdictOf(cards.every((m) => m.status === 'complete')), cards.map((m) => m.status).join(','));
  ok('…each folds under the image kind and is keyed by its own exec- item id', gateOf(cards.every((m) => m.collapseKind === 'image')) && new Set(cards.map((m) => m.toolCallId)).size === 14 && verdictOf(cards.every((m) => /^exec-[0-9a-f-]+$/.test(m.toolCallId))), cards.map((m) => m.toolCallId).slice(0, 2));
  const paths = cards.map((m) => m.content[0].input.path);
  ok('…the file:// URL is decoded to the plain path /api/file/raw wants', gateOf(paths.every((p) => p.startsWith('/home/u/w/proj/screenshots/'))) && !paths.some((p) => /file:\/\//.test(p)) && paths[0] === '/home/u/w/proj/screenshots/studio.png' && paths[13] === '/home/u/w/proj/screenshots/v3-mobile-body.png', paths[0]);
  const rendered = cards.map((m) => mk().renderToolResult(m.content[0], m));
  ok('…and all 14 render as media cards with a real thumbnail URL', rendered.filter((h) => /<img class="chat-img chat-tool-img"/.test(h) && /path=%2Fhome%2Fu%2Fw%2Fproj%2Fscreenshots%2F/.test(h)).length === 14, rendered[0]);
  const enc = new CodexMessageManager('cxEnc').convertHistory([{ type: 'event_msg', payload: { type: 'item_completed', item: { type: 'ImageView', id: 'exec-enc', path: 'file:///home/u/w/proj/a%20b/%E5%9B%BE.png' } } }]).filter((m) => m.role === 'tool');
  ok('a percent-encoded file:// path is decoded ONCE (the raw URL re-encodes it, never doubly)', enc[0]?.content[0].input.path === '/home/u/w/proj/a b/图.png' && verdictOf(/path=%2Fhome%2Fu%2Fw%2Fproj%2Fa%20b%2F%E5%9B%BE\.png/.test(mk().renderToolResult(enc[0].content[0], enc[0]))), enc[0]?.content[0].input.path);
  // a PLAIN path (what the live RPC hands the wrapper) is never touched — a
  // filename with a literal % would be corrupted by an unconditional decode
  const plain = new CodexMessageManager('cxPlain').convertHistory([{ type: 'event_msg', payload: { type: 'item_completed', item: { type: 'ImageView', id: 'exec-plain', path: '/w/100%-scale.png' } } }]).filter((m) => m.role === 'tool');
  ok('a plain (non-file://) path passes through untouched — a literal % is not decoded', plain[0]?.content[0].input.path === '/w/100%-scale.png', plain[0]?.content[0].input.path);

  // LIVE + ROLLOUT CONVERGE ON ONE CARD: the wrapper's live stub records
  // `function_call view_image {path}` with call_id = the SAME exec-… item id
  // (verified in a real live buffer: call_id exec-a0e11416-… is the id of the
  // ImageView item the rollout wrote for that same view), and the live RPC
  // hands it a PLAIN path while the rollout persists the file:// URL.
  const merged = new CodexMessageManager('cxMerge').convertHistory([
    { type: 'response_item', payload: { type: 'function_call', name: 'view_image', arguments: JSON.stringify({ path: '/home/u/w/proj/renders/draft-entry.jpg' }), call_id: 'exec-a0e11416-83cd-405c-9fba-09876dbaae8f' } },
    { type: 'response_item', payload: { type: 'function_call_output', call_id: 'exec-a0e11416-83cd-405c-9fba-09876dbaae8f', output: 'viewed /home/u/w/proj/renders/draft-entry.jpg', is_error: false } },
    { type: 'event_msg', payload: { type: 'item_completed', thread_id: 't', turn_id: 'u', item: { type: 'ImageView', id: 'exec-a0e11416-83cd-405c-9fba-09876dbaae8f', path: 'file:///home/u/w/proj/renders/draft-entry.jpg' } } },
  ]).filter((m) => m.role === 'tool');
  ok('wrapper live stub + rollout ImageView (same exec- id, plain vs file:// path) = ONE complete card', merged.length === 1 && merged[0].status === 'complete' && merged[0].content[0].input.path === '/home/u/w/proj/renders/draft-entry.jpg', merged.map((m) => m.toolCallId + ':' + m.content[0].input.path));
  // a live stub whose OUTPUT never arrived (the wrapper died mid-view) is still
  // COMPLETED by the rollout's ImageView record — round-3 verifier A/B: master
  // completed it, the first rebase left it 'pending' forever
  const pend = new CodexMessageManager('cxPend').convertHistory([
    { type: 'response_item', payload: { type: 'function_call', name: 'view_image', arguments: JSON.stringify({ path: '/home/u/w/proj/renders/late.png' }), call_id: 'exec-pend-1' } },
    { type: 'event_msg', payload: { type: 'item_completed', thread_id: 't', turn_id: 'u', item: { type: 'ImageView', id: 'exec-pend-1', path: 'file:///home/u/w/proj/renders/late.png' } } },
  ]).filter((m) => m.role === 'tool');
  ok('a known-but-PENDING view_image call (no function_call_output) is completed by the rollout ImageView record — one complete card, never pending forever', pend.length === 1 && pend[0].status === 'complete' && pend[0].content[0].type === 'tool_result' && verdictOf(/viewed .*late\.png/.test(pend[0].content[0].output)), pend.map((m) => ({ s: m.status, t: m.content[0].type, o: m.content[0].output })));
  // an ImageView item_started (not in the corpus, but harmless if it appears)
  // must not add a second card nor leave a pending one behind
  const st = new CodexMessageManager('cxStart').convertHistory([
    { type: 'event_msg', payload: { type: 'item_started', item: { type: 'ImageView', id: 'exec-s1', path: 'file:///w/a.png' } } },
    { type: 'event_msg', payload: { type: 'item_completed', item: { type: 'ImageView', id: 'exec-s1', path: 'file:///w/a.png' } } },
  ]).filter((m) => m.role === 'tool');
  ok('an ImageView item_started + item_completed pair is still ONE complete card', st.length === 1 && st[0].status === 'complete', st.map((m) => m.status));

  // NEGATIVE CONTROL: every OTHER item type stays skipped exactly as before —
  // no cards, no `codex-unknown-record` telemetry. Shapes cut from the same
  // rollout (human-authored text replaced — only the shape matters here).
  const prevEvent = global.__vsEvent;
  const seenEv = [];
  global.__vsEvent = (n, d) => seenEv.push(n + '/' + d);
  const noneMsgs = new CodexMessageManager('cxOther').convertHistory([
    { type: 'event_msg', payload: { type: 'item_completed', thread_id: 'th', turn_id: 'tu', item: { type: 'Reasoning', id: 'rs_0f70caa71c94cdcc016a9c7b15dd1087d0a867cd8e68931709', summary_text: [], raw_content: [] }, started_at_ms: 1788640021881, completed_at_ms: 1788640032584 } },
    { type: 'event_msg', payload: { type: 'item_completed', thread_id: 'th', turn_id: 'tu', item: { type: 'UserMessage', id: '01a07384-c7bd-7803-8165-9becb8b12a3c', client_id: '1788642582283-pvnt1d', content: [{ type: 'text', text: '…', text_elements: [] }] }, started_at_ms: 1788644476861, completed_at_ms: 1788644476861 } },
    { type: 'event_msg', payload: { type: 'item_completed', thread_id: 'th', turn_id: 'tu', item: { type: 'AgentMessage', id: 'msg_0f70caa71c94cdcc016a9c7aef9c4887d087009d07f2120212', content: [{ type: 'Text', text: '…' }], phase: 'commentary' }, started_at_ms: 1788639983635, completed_at_ms: 1788639987328 } },
    { type: 'event_msg', payload: { type: 'item_completed', thread_id: 'th', turn_id: 'tu', item: { type: 'CommandExecution', id: 'call_9b5911e285ef4eb8853dda3f', process_id: '8847', command: ['/usr/bin/zsh', '-lc', 'ls -lh'], cwd: 'file:///home/u/w/proj', status: 'failed', exit_code: 2 }, started_at_ms: 1788716114037, completed_at_ms: 1788716114037 } },
    { type: 'event_msg', payload: { type: 'item_started', item: { type: 'CommandExecution', id: 'call_9b5911e285ef4eb8853dda3f' } } },
  ]);   // (a command by its own call; one that a script ran, `exec-…`, is its card: test-codex-one-card)
  global.__vsEvent = prevEvent;
  // (Extension web.search / image_gen and SubAgentActivity completed are the
  // OTHER routed carriers of the same allowlist — they DO render, by design,
  // and test-codex-history owns them; they have no place in a no-card control.)
  ok('other item types (Reasoning/UserMessage/AgentMessage/CommandExecution, started+completed) stay skipped — no cards (SubAgentActivity renders collab activity rows since B-7473 and is owned by test-codex-subagents)', noneMsgs.length === 0, noneMsgs.map((m) => m.role));
  ok('…and none of them is reported as an unknown record', !seenEv.some((e) => /codex-unknown-record/.test(e)), seenEv);
  const cmm = read('src/codex-message-manager.js');
  // ONE ROUTER: item_completed goes through _processItemCompleted (the explicit
  // item.type ALLOWLIST, ITEM_COMPLETED_SKIPPED_TYPES + telemetry for anything
  // unknown) BEFORE the generic skip set — ImageView is one of its routed
  // carriers, not a second dispatcher (image-card review round 2 integration).
  ok('item_completed has exactly ONE router and it runs BEFORE the skip set', (cmm.match(/if \(type === 'item_completed'\) return this\._processItemCompleted\(event, emit\);/g) || []).length === 1
    && (cmm.match(/_processItemCompleted\(event, emit\) \{/g) || []).length === 1
    && !/_processItemEvent/.test(cmm)
    && cmm.indexOf("this._processItemCompleted(event, emit)") < cmm.indexOf('if (SKIPPED_EVENT_TYPES.has(type)) return;'), 'router shape');
  ok("…and its ImageView case routes into the SHARED image-view card path (no second card builder)", verdictOf(/if \(type === 'ImageView'\) \{[\s\S]{0,600}this\._processViewImageEvent\(\{ call_id: it\.id \|\| this\._ownCall\(\), path: it\.path \}, emit\);/.test(cmm)));
  // ONE DECODER: fileUrlToPath is defined once and applied ONLY inside the card
  // paths every carrier of an image funnels through — _processViewImageEvent
  // (viewed) and, since 2.369.58, _processImageGenEvent (generated). Never an
  // inline `replace(/^file:\/\//)` at a call site: that is how a second,
  // subtly-different decoder gets born. Since 2027-01-01 the folder of a command
  // that a script ran is read by it too (_drawInner).
  ok('fileUrlToPath is declared ONCE and called only from the CARD PATHS: the two of an image, and a script\'s command', (cmm.match(/function fileUrlToPath\(/g) || []).length === 1
    && (cmm.match(/fileUrlToPath\(/g) || []).length === 4
    && gateOf(/_drawInner\(it, known\) \{[\s\S]{0,400}d\.input\.cwd = fileUrlToPath\(d\.input\.cwd\);/.test(cmm))
    && gateOf(/_processViewImageEvent\(event, emit\) \{[\s\S]{0,300}const path = fileUrlToPath\(/.test(cmm))
    && gateOf(/_processImageGenEvent\(event, emit\) \{[\s\S]{0,300}const path = fileUrlToPath\(/.test(cmm))
    && !/replace\(\/\^file:\\\/\\\/\//.test(cmm), 'decoder sites: ' + (cmm.match(/fileUrlToPath\(/g) || []).length);
  ok('item_started/item_completed stay in SKIPPED_EVENT_TYPES (the router runs first, the set is the fallback)', gateOf(CodexMessageManager.SKIPPED_EVENT_TYPES.has('item_completed')) && verdictOf(CodexMessageManager.SKIPPED_EVENT_TYPES.has('item_started')));
  ok('view_image_tool_call is routed out of the skip set and shares that same path', !CodexMessageManager.SKIPPED_EVENT_TYPES.has('view_image_tool_call') && verdictOf(/if \(type === 'view_image_tool_call'\) return this\._processViewImageEvent\(event, emit\);/.test(cmm)));
}

console.log('— 主开发 r13555 / r13558: A CARD OF A LOOK SHOWS WHAT WAS LOOKED AT — the owner\'s scene, a LIVE Codex conversation');
{
  // three looks at ONE path through the live event form (view_image_tool_call: the path and the call id only), the file rewritten between
  // them, no output arriving live: each card takes its place from its own call id (the record's key), so three cards are three record
  // addresses (each its own bytes once the record holds its line), and the path each rides as its fallback carries the look's own id
  const { CodexMessageManager } = require(path.join(REPO, 'src/codex-message-manager.js'));
  const TID = '019b0c0d-0e0f-7000-8000-00000000abcd', FRAME = '/home/u/w/proj/frame.png';
  const live = () => {
    const mm = new CodexMessageManager('cx-look'); mm._threadId = TID;   // the live conversation's thread (its session line, stood in)
    for (const id of ['call_look1', 'call_look2', 'call_look3']) mm.processLive({ timestamp: new Date().toISOString(), type: 'event_msg', payload: { type: 'view_image_tool_call', call_id: id, path: FRAME } });
    return [...mm.messageIndex.values()].filter((m) => m.role === 'tool');
  };
  const cards = live();
  const unesc = (u) => String(u || '').replace(/&amp;/g, '&');   // the card's HTML escapes «&»
  const srcOf = (h) => unesc((/ src="([^"]+)"/.exec(h) || [])[1]), pathSrcOf = (h) => unesc((/ data-path-src="([^"]+)"/.exec(h) || [])[1]);
  const html = cards.map((m) => mk().renderToolResult(m.content[0], m));
  const srcs = html.map(srcOf), paths = html.map(pathSrcOf);
  const MK = mutantCopies('image-cards-look', REPO);
  const RSRC = read('src/lib/chat-renderers.js');
  const RELEASE = anchored(anchored(RSRC, '  const src = dataUrl || recordSrc || pathSrc;\n', "  const src = dataUrl || (path ? imageRawUrl(path, host) : '') || recordSrc;\n", 'the release\'s order'),
    "from 'marked';", `from ${JSON.stringify(import.meta.resolve('marked'))};`, 'the bare package from the tree');
  const Rold = await import(pathToFileURL(MK.write('src/lib/chat-renderers.js', RELEASE, 'look-release-order', { esm: true })).href);
  const mkOld = () => new Rold.ChatRenderers({ ws: null, sessionId: 's1', app: null, messageList: { addEventListener() {} }, getSessionCtx: () => ({ cwd: '/w', host: null }) });
  const oldSrcs = cards.map((m) => srcOf(mkOld().renderToolResult(m.content[0], m)));
  ok('r13558 THE SCENE: three LIVE looks at one path (the event form, the file rewritten between them, no output live) draw THREE record addresses — each card keyed by its own call id, the record\'s key — and each rides a path address of its OWN (the look\'s id); RED (the release\'s order): one shared address, one picture in all three',
    cards.length === 3 && gateOf(cards.every((m, i) => m.content[0].images?.[0]?.place?.key === `call_look${i + 1}` && m.content[0].images[0].place.tx === TID))
      && new Set(srcs).size === 3 && srcs.every((u) => u.startsWith(`/api/chat-picture/${TID}/call_look`)) && new Set(paths).size === 3 && paths.every((u) => /look=call_look\d/.test(u))
      && verdictOf(new Set(oldSrcs).size === 1 && oldSrcs[0].startsWith('/api/file/raw?path=')), { srcs, paths, oldSrcs });
  const none = R.imageMediaHtml({ path: FRAME, look: 'x1' }), inline = R.imageMediaHtml({ dataUrl: 'data:image/png;base64,AAAA', place: { b: 'codex', tx: TID, key: 'call_x', n: 0 } });
  ok('…a card with NO place draws its path, as today (its own id on the address); an inline picture stays inline with the record as its fallback',
    srcOf(none) === '/api/file/raw?path=%2Fhome%2Fu%2Fw%2Fproj%2Fframe.png&look=x1' && !/data-path-src/.test(none) && srcOf(inline).startsWith('data:') && /data-record-src="\/api\/chat-picture\//.test(inline), { none: srcOf(none), inline: srcOf(inline) });
  const cv = read('src/lib/chat-view.js');
  const nxt = cv.slice(cv.indexOf('  _recordPictureNext(img) {'), cv.indexOf('  _recordPictureFailed(img, rec) {'));
  ok('…THE MIRROR in the delegate: a record that does not answer draws the path ONCE meanwhile and is asked again by a fetch (never through the picture), the card the record\'s when it answers; both failed: the record\'s own words',
    gateOf(nxt.includes("if (src.startsWith('/api/chat-picture/') && pathSrc && !img.dataset.pathTried) { img.dataset.pathTried = '1'; img.dataset.recordSrc = img.dataset.recordSrc || rec; (this._lookPathCards || (this._lookPathCards = new Set())).add(img); img.src = pathSrc; this._sayRoad(img, 'finding'); this._recordPictureLater(img, rec, 0); return true; }"))
      && gateOf(nxt.includes("fetch(rec, { cache: 'no-store' })")) && verdictOf(nxt.includes('this._recordPictureFailed(img, rec);   // both roads failed')));
}

console.log('— B-38ce (主开发 r13978 / r13980 / r14012): A LOOK INSIDE A CALL ANSWERS BY ITS OWN ID — a rollout in the tag\'s own shapes, built by hand');
{
  // THE TAG's SHAPES (rust-v0.177.3, quoted in the brief): a custom_tool_call «exec» opens a cell; each look inside it is an event_msg
  // item_completed ImageView line with an «exec-<uuid>» id; the pictures land on THAT call's custom_tool_call_output, an array of
  // input_text and input_image items; a cell the wait tool continued is a function_call whose function_call_output holds them; a turn
  // starts and ends with event_msg task_started / task_complete (turn_aborted). Each picture's bytes differ, so «which one» is checkable
  const TP_REL = 'src/transcript-picture.js', TP_SRC = fs.readFileSync(path.join(REPO, TP_REL), 'utf8');
  const TP = require(path.join(REPO, TP_REL));
  const dir = scratch('b38ce-rollouts'); fs.mkdirSync(dir, { recursive: true });
  const L = (o) => JSON.stringify({ timestamp: '2026-12-19T00:00:00.000Z', ...o });
  const turn = (t) => L({ type: 'event_msg', payload: { type: t } });
  const call = (kind, name, id) => L({ type: 'response_item', payload: { type: kind, name, call_id: id, ...(kind === 'custom_tool_call' ? { input: 'const p = await tools.view_image({ path: "/w/shot.png" });' } : { arguments: '{}' }) } });
  const look = (id) => L({ type: 'event_msg', payload: { type: 'item_completed', item: { type: 'ImageView', id, path: '/w/shot.png' } } });
  const out = (kind, id, pics) => L({ type: 'response_item', payload: { type: kind, call_id: id, output: [{ type: 'input_text', text: 'looked' }, ...pics.map((b) => ({ type: 'input_image', image_url: `data:image/png;base64,${b}` }))] } });
  const U = (n) => `exec-${String(n).padStart(8, '0')}-1111-4111-8111-111111111111`;
  const write = (name, lines) => { const fp = path.join(dir, name); fs.writeFileSync(fp, lines.join('\n') + '\n'); return fp; };
  const pic = async (R, fp, key) => { const r = await R.find({ fp, backend: 'codex', key, n: 0, withText: true }); return r && r.ok ? r.b64 : `(${r && r.gone})`; };
  const P = ['QUFB', 'QkJC', 'Q0ND', 'RERE', 'RUVF', 'RkZG'];
  const oneCell = write('one-cell.jsonl', [turn('task_started'), call('custom_tool_call', 'exec', 'call_A'), look(U(1)), look(U(2)), look(U(3)), out('custom_tool_call_output', 'call_A', P.slice(0, 3)), turn('task_complete')]);
  const cells = write('three-cells.jsonl', [turn('task_started'), ...[0, 1, 2].flatMap((i) => [call('custom_tool_call', 'exec', `call_C${i}`), look(U(10 + i)), out('custom_tool_call_output', `call_C${i}`, [P[i]])]), turn('task_complete')]);
  const waitRoad = write('wait-road.jsonl', [turn('task_started'), call('function_call', 'wait', 'call_W'), look(U(20)), out('function_call_output', 'call_W', [P[3]]), turn('task_complete')]);
  const direct = write('direct.jsonl', [turn('task_started'), call('function_call', 'view_image', 'call_D'), out('function_call_output', 'call_D', [P[4]]), turn('task_complete')]);
  const legacy = write('legacy.jsonl', [call('custom_tool_call', 'exec', 'call_G'), out('custom_tool_call_output', 'call_G', [P[0]])]);
  const disagree = write('disagree.jsonl', [turn('task_started'), call('custom_tool_call', 'exec', 'call_X'), look(U(30)), look(U(31)), out('custom_tool_call_output', 'call_X', P.slice(0, 3)), turn('task_complete')]);
  const cut = write('cut-call.jsonl', [turn('task_started'), call('custom_tool_call', 'exec', 'call_CUT'), look(U(40)), turn('turn_aborted'), turn('task_started'), call('custom_tool_call', 'exec', 'call_Y'), look(U(41)), look(U(42)), out('custom_tool_call_output', 'call_Y', [P[4], P[5]]), turn('task_complete')]);
  const R = TP.create();
  const a = [await pic(R, oneCell, U(1)), await pic(R, oneCell, U(2)), await pic(R, oneCell, U(3))];
  ok(`three looks at ONE rewritten path in ONE cell answer by their own ids with three DIFFERENT pictures, in order (${a.join(' / ')})`, a[0] === P[0] && a[1] === P[1] && a[2] === P[2]);
  const c = [await pic(R, cells, U(10)), await pic(R, cells, U(11)), await pic(R, cells, U(12))];
  ok(`three cells, a look each: three different pictures by the record (${c.join(' / ')})`, c[0] === P[0] && c[1] === P[1] && c[2] === P[2]);
  ok('the WAIT road (r13980): a look in a cell the wait tool continued binds to that function call\'s pictures', (await pic(R, waitRoad, U(20))) === P[3]);
  ok('the DIRECT mode: a look whose id is its call id answers by its output line, as before', (await pic(R, direct, 'call_D')) === P[4]);
  ok('the LEGACY record (no item_completed lines): the look\'s id answers missing, honestly — never another picture', (await pic(R, legacy, U(50))) === '(missing)');
  const d = [await pic(R, disagree, U(30)), await pic(R, disagree, U(31))], dk = await R.lookCounts({ fp: disagree, backend: 'codex' });
  ok(`counts that do not agree (two looks, three pictures): both missing, never a guess (${d.join(' / ')})`, d.every((x) => x === '(missing)') && dk.countsDisagree === 1 && dk.bound === 0);
  const k = await R.lookCounts({ fp: cut, backend: 'codex' }), y = [await pic(R, cut, U(41)), await pic(R, cut, U(42))];
  ok(`r14012: a call CUT with no output line is closed at the turn boundary (cutCalls ${k.cutCalls}); the later call with two looks binds both (${y.join(' / ')})`, k.cutCalls === 1 && y[0] === P[4] && y[1] === P[5] && k.ambiguous === 0);
  // r14029 L4: a call line with NO picture answers «missing» (not «shortened»: the plain key only on a picture line, H5); an alias NEVER
  // covers a look's own line (H6) — its own output line came first, then the same id met inside an exec call
  const plain = write('plain-call.jsonl', [turn('task_started'), call('function_call', 'shell', 'call_SH'), L({ type: 'response_item', payload: { type: 'function_call_output', call_id: 'call_SH', output: 'ok' } }), turn('task_complete')]);
  ok('a call line with no picture answers missing — never «shortened»', (await pic(R, plain, 'call_SH')) === '(missing)');
  const ownFirst = write('own-first.jsonl', [turn('task_started'), out('function_call_output', 'call_OWN', [P[4]]), call('custom_tool_call', 'exec', 'call_E'), look('call_OWN'), out('custom_tool_call_output', 'call_E', [P[0]]), turn('task_complete')]);
  ok('an alias never covers a look\'s own line: the id answers by its own output line\'s picture', (await pic(R, ownFirst, 'call_OWN')) === P[4]);
  const MKL4 = mutantCopies('image-cards-b38ce-l4', REPO);
  const NOH6 = MKL4.load(TP_REL, anchored(TP_SRC, 'const own = ix.keys.get(lid); if (!(own && !own[3])) ix.keys.set(lid, [off, len, i, id]);', 'ix.keys.set(lid, [off, len, i, id]);', 'the tip without H6'), 'b38ce-no-h6').create();
  ok('RED (the tip without H6, a placed change): the call\'s picture covers the look\'s own line', (await pic(NOH6, ownFirst, 'call_OWN')) === P[0]);
  // THE REDS, each in a copy of the reader: the release (no binder: «missing» for every look inside a call), and no turn close (the cut call
  // stays open: every later look ambiguous)
  const MK2 = mutantCopies('image-cards-b38ce', REPO);
  const RELEASE = MK2.load(TP_REL, anchored(TP_SRC, '            if (tr) trackLine(ix, tr, buf, node, base + s, nl - s);\n', '', 'the release: no binder'), 'b38ce-release').create();
  ok('RED (the release, in a copy): the three looks of one cell answer missing', (await pic(RELEASE, oneCell, U(1))) === '(missing)' && (await pic(RELEASE, oneCell, U(2))) === '(missing)');
  const NOTURN = MK2.load(TP_REL, anchored(TP_SRC, '  if (tr.turn) { b.counts.cutCalls += b.open.size; b.open.clear(); b.looks.clear(); b.amb.clear(); return; }\n', '', 'no turn close'), 'b38ce-no-turn').create();
  ok('RED (no turn close, in a copy): after a cut call nothing binds again — the later looks answer missing', (await pic(NOTURN, cut, U(41))) === '(missing)');
  // r14012's MEASURE: the longest stretch the first pass holds the loop, in rows parsed between two awaits — over a record with a very long
  // picture line among many call lines
  const big = 'A'.repeat(3 * 1024 * 1024);
  const many = write('long-line.jsonl', [turn('task_started'), ...Array.from({ length: 4000 }, (_, i) => [call('function_call', 'shell', `call_S${i}`), L({ type: 'response_item', payload: { type: 'function_call_output', call_id: `call_S${i}`, output: 'ok' } })]).flat(), call('custom_tool_call', 'exec', 'call_BIG'), look(U(60)), out('custom_tool_call_output', 'call_BIG', [big]), turn('task_complete')]);
  // r14020 H8 (b): THE MEASURE DISCRIMINATES — a record of SEVERAL reads (a read of 256 KiB here) holds the loop for at most one read's rows
  // between two awaits; its RED, a pass that reads the whole file at once, parses every row in one stretch
  const totalRows = 2 + 2 * 4000 + 3;
  const RM = TP.create({ chunk: 256 * 1024 }), RW = TP.create({ chunk: 64 * 1024 * 1024 });
  const bigPic = await pic(RM, many, U(60)), rows = RM.held().maxRowsBetweenAwaits;
  await pic(RW, many, U(60)); const rowsWhole = RW.held().maxRowsBetweenAwaits;
  ok(`the MEASURE (r14012 / r14020): over 8 000 call lines and one 3 MiB picture line, reads of 256 KiB parse at most ${rows} rows between two awaits (the product's own read is ${TP.CHUNK} bytes); the long line's look answers — RED (the whole file in one read): ${rowsWhole} rows in one stretch`, bigPic.length === big.length && rows > 0 && rows < rowsWhole && rowsWhole >= totalRows - 2);
  // 主开发 r14023: THE PICTURE-MARK TEST LOOKS INSIDE THE LINE — an ordinary Codex record (thousands of call lines, ONE picture at its far
  // end), judged by the bytes the test looked at; its RED, the line as it stood at 81e6d9fca (a search from the line start with no end)
  const ordinary = write('ordinary.jsonl', [turn('task_started'), ...Array.from({ length: 3000 }, (_, i) => [call('function_call', 'shell', `call_O${i}`), L({ type: 'response_item', payload: { type: 'function_call_output', call_id: `call_O${i}`, output: 'ok '.repeat(40) } })]).flat(), call('custom_tool_call', 'exec', 'call_END'), look(U(70)), out('custom_tool_call_output', 'call_END', [P[1]]), turn('task_complete')]);
  const RO = TP.create(); const endPic = await pic(RO, ordinary, U(70)); const looked = RO.held().markBytes, fileBytes = fs.statSync(ordinary).size;
  const OLDMARK = MK2.load(TP_REL, anchored(TP_SRC, 'const v = buf.subarray(s, nl); stats.markBytes += v.length * mks.length; return mks.some((mk) => v.indexOf(mk) >= 0);', 'let hit = false; for (const mk of mks) { const at = buf.indexOf(mk, s); stats.markBytes += (at < 0 ? buf.length : at) - s; if (at >= 0 && at < nl) hit = true; } return hit;', '81e6d9fca: the search with no end'), 'b38ce-old-mark').create();
  await pic(OLDMARK, ordinary, U(70)); const lookedOld = OLDMARK.held().markBytes;
  ok(`the picture-mark test looks inside each line alone: ${looked} bytes looked at over a ${fileBytes}-byte record of 6 000 call lines and one picture, the far look answers — RED (81e6d9fca's search with no end): ${lookedOld} bytes`, endPic === P[1] && looked <= fileBytes && lookedOld > 10 * looked);
  // C3 (r13978 (3) (4), r14020): THE PAGE's source pins beside its behaviour leg — the path drawn THEN its road line, the record's address
  // kept with the card, the asks' end says missing, the record's answer clears the line, the turn's end asks again after the collab freeze
  const CV = fs.readFileSync(path.join(REPO, 'src/lib/chat-view.js'), 'utf8'), CR = fs.readFileSync(path.join(REPO, 'src/lib/chat-renderers.js'), 'utf8');
  ok('the page\'s pins: the path drawn then «not yet», the record\'s address kept with the card, the asks\' end «missing», the record\'s answer clears the line, the turn\'s end asks again',
    /img\.dataset\.recordSrc = img\.dataset\.recordSrc \|\| rec;[^\n]*img\.src = pathSrc; this\._sayRoad\(img, 'finding'\);/.test(CV) && /if \(tries >= 8\) \{ end\(\); this\._sayRoad\(img, 'missing'\); return; \}/.test(CV) && /if \(r\.ok\) \{ end\(\); img\.closest\('\.chat-media'\)\?\.classList\.remove\('chat-media-broken'\); this\._sayRoad\(img, null\);/.test(CV)
      && /_hideTyping\(\) \{[\s\S]{0,600}this\._freezeCollab\(\);\n\s+try \{ this\._lookPathAgain\(\); \} catch \{ \}/.test(CV) && /recordSrc && pathSrc \? '<span class="chat-media-road" hidden><\/span>'/.test(CR));
  // r14097 (a): THE LOAD LISTENER ITSELF — the behaviour legs call _lookLoaded directly, so only this pin holds the page's capture `load`
  // listener on the list, its filter (the look's picture: img.chat-tool-img) and its call; RED a copy with the listener renamed away
  const LOAD_PIN = /this\._messageList\.addEventListener\('load', \(e\) => \{\n\s+const img = e\.target;\n\s+if \(img\?\.tagName !== 'IMG' \|\| !img\.classList\?\.contains\('chat-tool-img'\)\) return;\n\s+this\._lookLoaded\(img\);\n\s+\}, true\);/;
  const NO_LISTENER = anchored(CV, "    this._messageList.addEventListener('load', (e) => {\n", "    this._messageList.addEventListener('loaded-never', (e) => {\n", 'r14097: the load listener renamed away');
  ok('r14097 (a): the page registers a capture LOAD listener on its list, filtered to the look\'s picture (img.chat-tool-img), that calls _lookLoaded — RED (a placed change: the listener renamed away) the pin reads false', LOAD_PIN.test(CV) && !LOAD_PIN.test(NO_LISTENER));
}

console.log('— r14020 H8 (a) / r14029: THE PAGE BY ITS BEHAVIOUR — the real methods of the chat view over a card from the REAL template');
{
  // The chat view's own methods, lifted from its source onto a stand-in view, over a card whose attributes are READ from the page's own
  // template (R.imageMediaHtml, r14029 L2): src, data-path-src, no data-record-src, the road span. fetch and the timers are this leg's
  // own; t is the identity. REDS (r14029 L3): placed changes of the TIP's own source, never an earlier commit read at run time
  const CVS_TIP = fs.readFileSync(path.join(REPO, 'src/lib/chat-view.js'), 'utf8');
  const LTA = Number((/const LOOK_TURN_ASKS = (\d+);/.exec(CVS_TIP) || [])[1]);   // r14036: the turn ends' bound, the page's own constant handed to its lifted methods
  const methodsOf = (src) => {
    const out = {};
    for (const head of ['_recordPictureNext(img) {', '_recordPictureLater(img, rec, tries) {', '_sayRoad(img, code) {', '_lookPathAgain() {', '_recordPictureFailed(img, rec) {', '_lookStart(img) {', '_lookLoaded(img) {']) {   // r14036: the card's mark (_lookStart) beside them; r14088: the load's step (_lookLoaded)
      const at = src.indexOf('  ' + head); if (at < 0) continue;
      const end = src.indexOf('\n  }\n', at);
      out[head.slice(0, head.indexOf('('))] = { args: head.slice(head.indexOf('(') + 1, head.indexOf(')')), body: src.slice(at + 2 + head.length, end) };
    }
    return out;
  };
  const viewOf = (M, net, counter) => {
    const v = { timers: [] };
    const fetchStub = () => { if (counter) counter.n++; const a = net.shift() || { status: 503 }; if (a.throws) return Promise.reject(new Error('offline')); return Promise.resolve({ ok: a.status === 200, status: a.status, json: async () => (a.body || {}) }); };
    const st = (fn) => { v.timers.push(fn); return v.timers.length; };
    for (const [name, m] of Object.entries(M)) v[name] = new Function('fetch', 'setTimeout', 't', 'LOOK_TURN_ASKS', `return function (${m.args}) {${m.body}\n};`)(fetchStub, st, (x) => x, LTA);
    return v;
  };
  // THE CARD FROM THE REAL TEMPLATE (L2)
  const tpl = R.imageMediaHtml({ path: '/w/shot.png', mediaType: '', bytes: 0, place: { b: 'codex', tx: 'thr-1', key: 'exec-1', n: 0 }, look: 'exec-1' });
  const attr = (n) => { const m = new RegExp(`<img[^>]*\\s${n}="([^"]*)"`).exec(tpl); return m ? m[1].replace(/&amp;/g, '&') : null; };
  const TSRC = attr('src'), TPATH = attr('data-path-src'), TREC = attr('data-record-src'), TROAD = /<span class="chat-media-road" hidden><\/span>/.test(tpl);
  ok(`the template builds a look card on the record's address (${TSRC}), its path in data-path-src, no data-record-src, a hidden road line`, !!TSRC && TSRC.startsWith('/api/chat-picture/') && !!TPATH && TREC === null && TROAD);
  const cardOf = () => {
    const cls = new Set(), road = { hidden: true, textContent: '', dataset: {} }, miss = { textContent: '' };
    const box = { classList: { contains: (c) => cls.has(c), add: (c) => cls.add(c), remove: (c) => cls.delete(c) }, querySelector: (q) => (q === '.chat-media-road' ? road : q === '.chat-media-missing' ? miss : null) };
    const img = { dataset: { pathSrc: TPATH }, isConnected: true, _src: TSRC, getAttribute(k) { return k === 'src' ? this._src : null; }, get src() { return this._src; }, set src(x) { this._src = x; }, closest: () => box };
    return { img, road, miss, box, REC: TSRC, PATH: TPATH, broken: () => cls.has('chat-media-broken') };
  };
  const settle = async () => { for (let i = 0; i < 4; i++) await new Promise((z) => setTimeout(z, 0)); };
  const runOrders = async (M) => {
    const R2 = {};
    // (1) the record does not answer yet: the path drawn, the line «not yet»; (2) the record later: its picture, no line
    { const c = cardOf(), net = [{ status: 503 }], v = viewOf(M, net); v._recordPictureNext(c.img); await settle();
      R2.one = c.img.src === c.PATH && !c.road.hidden && c.road.dataset.road === 'finding';
      net.push({ status: 200 }); const tm = v.timers.shift(); if (tm) tm(); await settle();
      R2.two = c.img.src === c.REC && c.road.hidden === true; }
    // (3) both roads fail: broken, no line — then (L1) the record answers at the turn's end: its picture drawn, NOT broken, no line
    // r14088 N1: the failed road ENDS on its final word here (a 410 that is not «missing»: no «not yet» retry left running) — a turn's end
    // asks only after the failed road's final word, so L1's scene is reached as it truly is
    { const c = cardOf(), net = [{ status: 503 }, { status: 410, body: { why: 'gone' } }], v = viewOf(M, net); v._recordPictureNext(c.img); await settle();
      v._recordPictureNext(c.img); await settle();
      R2.three = c.broken() && c.road.hidden === true;
      v.timers.length = 0; c.img.dataset.recordChain = ''; net.length = 0; net.push({ status: 200 }); v._lookPathAgain(); await settle();
      R2.threeL1 = c.img.src === c.REC && !c.broken() && c.road.hidden === true; }
    // (4) the asks end on the path (a long cell), then the turn's end asks again and swaps
    { const c = cardOf(), net = [{ status: 503 }], v = viewOf(M, net); v._recordPictureNext(c.img); await settle();
      for (let i = 0; i < 9 && v.timers.length; i++) { net.push({ status: 503 }); v.timers.shift()(); await settle(); }
      const said = c.road.dataset.road; net.length = 0; net.push({ status: 200 }); v._lookPathAgain(); await settle();   // the last timer asks nothing (tries 8): its pushed answer is no answer
      R2.four = said === 'missing' && c.img.src === c.REC && c.road.hidden === true; }
    // (L4 i) ONE CHAIN A CARD: the turn's end while a chain still runs asks nothing more
    { const c = cardOf(), net = [{ status: 503 }], k = { n: 0 }, v = viewOf(M, net, k); v._recordPictureNext(c.img); await settle(); const before = k.n; v._lookPathAgain(); await settle();
      R2.oneChain = before === 1 && k.n === 1; }
    // (L5) A FETCH THAT THROWS: the asks end, the final sentence said
    { const c = cardOf(), net = [{ throws: true }], v = viewOf(M, net); v._recordPictureNext(c.img); await settle();
      R2.throws = c.road.dataset.road === 'missing' && c.img.dataset.recordChain === ''; }
    // (L6) THE FAILED ROAD's OWN SUCCESS BRANCH IS BOUNDED: an answer that never draws ends on true words after eight tries
    { const c = cardOf(), v = viewOf(M, Array.from({ length: 20 }, () => ({ status: 200 }))); c.img.dataset.pathTried = '1'; c.img._src = c.PATH; c.img.dataset.recordTried = '1';
      for (let i = 0; i < 12; i++) { v._recordPictureFailed(c.img, c.REC); await settle(); }
      R2.bound = Number(c.img.dataset.recordTries) === 8 && c.miss.textContent === 'This picture could not be read from the conversation\'s record'; }
    return R2;
  };
  const r = await runOrders(methodsOf(CVS_TIP));
  ok(`the page by its behaviour: (1) «not yet» on the path; (2) the record later; (3) both fail — no line; L1 the record at the turn's end — drawn, not broken; (4) the turn's end asks again; one chain a card; a fetch that throws ends on the final words; the failed road bounded at eight (${JSON.stringify(r)})`, Object.values(r).every((x) => x === true));
  // r14033 P1: THE CROSSING — the record errors (the path drawn, the chain's ask out), the path errors (the failed road's ask out), the
  // chain's answer lands FIRST and is final (not on this machine): its line is written while the card is not broken yet; then the failed
  // road answers and marks the card broken — the line must go with it
  const crossing = async (M) => {
    const defs = [], c = cardOf(), v = { timers: [] };
    const fetchD = () => new Promise((z) => defs.push(z));
    for (const [name, m] of Object.entries(M)) v[name] = new Function('fetch', 'setTimeout', 't', 'LOOK_TURN_ASKS', `return function (${m.args}) {${m.body}\n};`)(fetchD, (fn) => { v.timers.push(fn); return 1; }, (x) => x, LTA);
    v._recordPictureNext(c.img);   // the record errors: the path drawn, the chain asks
    v._recordPictureNext(c.img);   // the path errors: the failed road asks
    defs[0]({ ok: false, status: 404, json: async () => ({}) }); await settle();   // the chain's final answer lands first
    const lineBefore = !c.road.hidden;
    defs[1]({ ok: false, status: 404, json: async () => ({}) }); await settle();   // the failed road answers: the card broken
    return { lineBefore, broken: c.broken(), lineAfter: !c.road.hidden };
  };
  const cx = await crossing(methodsOf(CVS_TIP));
  ok(`r14033 P1: the chain's final answer lands between the path's error and the failed road's answer — the card broken, NO road line over it (${JSON.stringify(cx)})`, cx.broken && !cx.lineAfter);
  // r14036: ONE OWNER A CARD closes this crossing BY ITSELF — the failed road's start moved the mark, so the chain's late answer writes
  // nothing; P1's clear stays (the stylesheet's rule too). The hotfix's red is restated: it needs BOTH gone — P1's clear and the mark's
  // check on the chain's answer
  const NO_P1 = anchored(CVS_TIP, " box?.classList.add('chat-media-broken'); this._sayRoad(img, null); };", " box?.classList.add('chat-media-broken'); };", 'the tip without P1\'s clear');
  const cxm = await crossing(methodsOf(NO_P1));
  ok(`r14036: the mark ALONE closes P1's crossing — the tip without P1's clear still has no road line over the broken card (${JSON.stringify(cxm)})`, cxm.broken && !cxm.lineAfter);
  const CHAIN_CHECK = "      if (!mine()) return;   // r14036: an answer for a card another start owns now\n      if (!img.isConnected) { end(); this._lookPathCards?.delete(img); return; }   // the element replaced while the ask was out\n";
  const cxr = await crossing(methodsOf(anchored(NO_P1, CHAIN_CHECK, "      if (!img.isConnected) { end(); this._lookPathCards?.delete(img); return; }   // the element replaced while the ask was out\n", 'the tip without the chain answer\'s mark check')));
  ok(`RED (the tip without P1's clear AND without the mark's check on the chain's answer, placed changes): the line stands over the broken card (${JSON.stringify(cxr)})`, cxr.broken && cxr.lineAfter);
  ok('r14033 P1\'s RULE: the stylesheet never shows the road line on a broken card', /\.chat-media\.chat-media-broken \.chat-media-road \{ display: none; \}/.test(fs.readFileSync(path.join(REPO, 'public/chat.css'), 'utf8')));
  const RED = (from, to, tag) => methodsOf(anchored(CVS_TIP, from, to, tag));
  const rH1 = await runOrders(RED('img.dataset.recordSrc = img.dataset.recordSrc || rec; ', '', 'the tip without H1'));
  ok(`RED (the tip without H1, a placed change): the turn's end never asks (${JSON.stringify({ four: rH1.four, threeL1: rH1.threeL1 })})`, !rH1.four && !rH1.threeL1);
  // the tip without BOTH clears of a broken card (H2's at the failed road's start, and P1's in its own «say», r14033) — the one alone is
  // held by the other since P1
  const rH2 = await runOrders(methodsOf(anchored(anchored(CVS_TIP, '    this._sayRoad(img, null);   // r14020 H2: both roads failed', '    //', 'the tip without H2'), " box?.classList.add('chat-media-broken'); this._sayRoad(img, null); };", " box?.classList.add('chat-media-broken'); };", 'and without P1\'s clear')));
  ok('RED (the tip without H2\'s clear, a placed change): a road line stands over a broken card', !rH2.three);
  const rL1 = await runOrders(RED("img.closest('.chat-media')?.classList.remove('chat-media-broken'); this._sayRoad(img, null);", 'this._sayRoad(img, null);', 'the tip without L1'));
  ok('RED (the tip without L1, a placed change): the record\'s picture set on a card still marked broken', !rL1.threeL1);
}
console.log('— r14036 / r14088: ONE OWNER A CARD — the look card as a table of states: every event from every state, judged by what is TRUE of the card');
{
  // The page's own methods over a card from the REAL template (R.imageMediaHtml), lifted ONCE per source (r14088's word: the harness is
  // made per scene, the methods compiled once) — each road reads its OWN deferred fetch and its own timers through the stand-in view
  // (the chain: _recordPictureLater; the failed road: _recordPictureFailed), so a walk can answer either road's ask in any order and fire
  // either road's timer. Every ask and timer remembers the card's mark at its making: one made under a mark that has moved since is a
  // continuation of a road that no longer owns the card, and must change nothing. r14088 N2: the stand-in KNOWS a picture that loaded
  // from one that errored — each set of the source is «loading» until the page's own load or error comes, and the walk fires those only
  // where a browser would (one event a set).
  const CVS = fs.readFileSync(path.join(REPO, 'src/lib/chat-view.js'), 'utf8');
  const LTA = Number((/const LOOK_TURN_ASKS = (\d+);/.exec(CVS) || [])[1]);
  const HEADS = ['_recordPictureNext(img) {', '_recordPictureLater(img, rec, tries) {', '_sayRoad(img, code) {', '_lookPathAgain() {', '_recordPictureFailed(img, rec) {', '_lookStart(img) {', '_lookLoaded(img) {'];
  const STILL = 'Still finding this picture in the conversation…';
  const compile = (src) => {
    const out = {};
    for (const head of HEADS) {
      const at = src.indexOf('  ' + head); if (at < 0) continue;
      const end = src.indexOf('\n  }\n', at), name = head.slice(0, head.indexOf('(')), args = head.slice(head.indexOf('(') + 1, head.indexOf(')'));
      const road = JSON.stringify(name === '_recordPictureFailed' ? 'failed' : 'chain');
      out[name] = new Function('t', 'LOOK_TURN_ASKS', `return function (${args}) { const fetch = this.__fetch[${road}], setTimeout = this.__timer[${road}];${src.slice(at + 2 + head.length, end)}\n};`)((x) => x, LTA);
    }
    return out;
  };
  const tpl = R.imageMediaHtml({ path: '/w/shot.png', mediaType: '', bytes: 0, place: { b: 'codex', tx: 'thr-1', key: 'exec-1', n: 0 }, look: 'exec-1' });
  const attr = (n) => { const m = new RegExp(`<img[^>]*\\s${n}="([^"]*)"`).exec(tpl); return m ? m[1].replace(/&amp;/g, '&') : null; };
  const REC0 = attr('src'), PATH0 = attr('data-path-src');
  const harness = (C) => {
    const cls = new Set(), road = { hidden: true, textContent: '', dataset: {} }, miss = { textContent: '' };
    const box = { classList: { contains: (c) => cls.has(c), add: (c) => cls.add(c), remove: (c) => cls.delete(c) }, querySelector: (q) => (q === '.chat-media-road' ? road : q === '.chat-media-missing' ? miss : null) };
    const img = { dataset: { pathSrc: PATH0 }, isConnected: true, _src: REC0, _state: 'loading', sets: [], getAttribute(k) { return k === 'src' ? this._src : null; }, get src() { return this._src; }, set src(x) { this.sets.push({ from: this._src, to: x }); this._src = x; this._state = 'loading'; }, closest: () => box };
    const H = { img, road, miss, box, asks: { chain: [], failed: [] }, timers: { chain: [], failed: [] } };
    const gen = () => img.dataset.lookGen || '';
    const v = Object.assign({}, C);
    v.__fetch = { chain: () => new Promise((z, rej) => H.asks.chain.push({ z, rej, gen: gen() })), failed: () => new Promise((z, rej) => H.asks.failed.push({ z, rej, gen: gen() })) };
    v.__timer = { chain: (fn) => { H.timers.chain.push({ fn, gen: gen() }); return 1; }, failed: (fn) => { H.timers.failed.push({ fn, gen: gen() }); return 1; } };
    H.v = v;
    // the page's two capture listeners, as they stand: an error, a load — each only for a source still loading (one event a set)
    H.pageError = () => { if (img._state !== 'loading') return false; img._state = 'error'; if (!v._recordPictureNext(img)) box.classList.add('chat-media-broken'); return true; };
    H.pageLoad = () => { if (img._state !== 'loading') return false; img._state = 'load'; v._lookLoaded(img); return true; };
    H.live = () => ['chain', 'failed'].reduce((n, r) => n + H.asks[r].filter((a) => a.gen === gen()).length + H.timers[r].filter((x) => x.gen === gen()).length, 0);
    H.pend = () => H.asks.chain.length + H.asks.failed.length + H.timers.chain.length + H.timers.failed.length;
    H.snap = () => ({ src: img._src, state: img._state, broken: cls.has('chat-media-broken'), line: road.hidden ? null : road.dataset.road || '', miss: miss.textContent, chain: img.dataset.recordChain || '', failed: img.dataset.failedRun || '', inSet: !!(v._lookPathCards && v._lookPathCards.has(img)) });
    return H;
  };
  const settle = async () => { for (let i = 0; i < 40; i++) await Promise.resolve(); };   // the walk's fetch and timers are its own stand-ins: a microtask flush settles every answer
  const REPLY = {
    ok: (a) => a.z({ ok: true, status: 200, json: async () => ({}) }),
    finding: (a) => a.z({ ok: false, status: 503, json: async () => ({ retryMs: 10 }) }),
    missing: (a) => a.z({ ok: false, status: 410, json: async () => ({ why: 'missing' }) }),
    other: (a) => a.z({ ok: false, status: 404, json: async () => ({}) }),
    throws: (a) => a.rej(new Error('offline')),
  };
  // an answer or a timer of a road: the OLDEST pending one (newest = true: the newest); its staleness judged against the mark NOW
  const answer = (H, road, kind, newest = false) => { const a = newest ? H.asks[road].pop() : H.asks[road].shift(); if (!a) return null; const stale = a.gen !== (H.img.dataset.lookGen || ''); REPLY[kind](a); return { stale }; };
  const fire = (H, road) => { const t = H.timers[road].shift(); if (!t) return null; const stale = t.gen !== (H.img.dataset.lookGen || ''); t.fn(); return { stale }; };
  // WHAT IS TRUE OF THE CARD (r14088 N2), in every cell
  const truth = (H, s) => {
    const bad = [];
    if (s.line !== null && (s.src !== PATH0 || s.broken)) bad.push('a road line over a card that does not draw the path');
    if (s.line !== null && s.state === 'error') bad.push('a road line over a path that ERRORED');
    if (s.line !== null && s.line !== 'finding' && s.line !== 'missing') bad.push('a road line of no known word');
    if (s.chain && s.chain !== (H.img.dataset.lookGen || '')) bad.push('a chain flag that is not the card\'s mark');
    const quiet = H.live() === 0 && s.state !== 'loading';
    if (s.state === 'error' && quiet && !(s.broken && s.miss && s.miss !== STILL)) bad.push('a card with no picture and no reason (nothing asks, no final words)');
    if (s.broken && s.miss === STILL && H.live() === 0) bad.push('«Still finding» with nothing asking');
    for (let i = 0; i < H.img.sets.length; i++) if (H.img.sets[i].from === H.img.sets[i].to) bad.push(`a source set to the value it holds (${H.img.sets[i].to})`);
    return bad;
  };
  const EVENTS = {
    'the picture errors (the source the card holds, still loading)': (H) => { H.pageError(); return null; },
    'the picture loads (the source the card holds, still loading)': (H) => { H.pageLoad(); return null; },
    ...Object.fromEntries(Object.keys(REPLY).map((k) => [`the chain's answer: ${k}`, (H) => answer(H, 'chain', k)])),
    "the chain's timer fires": (H) => fire(H, 'chain'),
    ...Object.fromEntries(Object.keys(REPLY).map((k) => [`the failed road's answer: ${k}`, (H) => answer(H, 'failed', k)])),
    "the failed road's timer fires": (H) => fire(H, 'failed'),
    'the turn ends': (H) => { H.v._lookPathAgain(); return null; },
    'the element is replaced': (H) => { H.img.isConnected = false; return null; },
  };
  const S = async (H, ...steps) => { for (const st of steps) { st(H); await settle(); } };
  const E = (H) => H.pageError(), L = (H) => H.pageLoad(), A = (road, kind) => (H) => answer(H, road, kind), F = (road) => (H) => fire(H, road), T = (H) => H.v._lookPathAgain();
  const STATES = {
    'S0 fresh (the record address, loading)': async () => {},
    'S1 the record errored: the path set (loading), the chain asking': async (H) => S(H, E),
    'S2 the path LOADED, the chain asking': async (H) => S(H, E, L),
    'S3 the path loaded, the chain waiting on its timer': async (H) => S(H, E, L, A('chain', 'finding')),
    'S4 the path loaded, the chain ended («missing»)': async (H) => S(H, E, L, A('chain', 'other')),
    'F1 the path ERRORED: the failed road\'s first ask out (the chain\'s ask under the old mark)': async (H) => S(H, E, E),
    'F2 the failed road waiting on its «not yet» timer (broken, «Still finding»)': async (H) => S(H, E, E, A('failed', 'finding')),
    'F3 the failed road\'s next try set (loading, its timer spent)': async (H) => S(H, E, E, A('failed', 'finding'), F('failed')),
    'F4 broken, the failed road ended on its final words': async (H) => S(H, E, E, A('failed', 'other')),
    'F5 the failed road ended, then the turn end\'s chain asking (L1)': async (H) => S(H, E, E, A('failed', 'other'), T),
    'S5 the record set by the chain (loading)': async (H) => S(H, E, L, A('chain', 'ok')),
    'S6 the record\'s picture SHOWN (drawn by the chain)': async (H) => S(H, E, L, A('chain', 'ok'), L),
    'S7 the record set by the failed road (its try loading)': async (H) => S(H, E, E, A('failed', 'ok')),
    'S8 the record\'s picture SHOWN (drawn by the failed road)': async (H) => S(H, E, E, A('failed', 'ok'), L),
    'S9 the element replaced while the chain asks': async (H) => S(H, E, (h) => { h.img.isConnected = false; }),
    'S10 the failed road\'s «missing» retry fired, its try errored, the failed road asking again': async (H) => S(H, E, E, A('failed', 'missing'), F('failed'), E),
    'S11 a chain\'s timer out, then the path errored (the failed road owns the card; the old timer under the oldest mark)': async (H) => S(H, E, A('chain', 'finding'), E),
  };
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const walk = async (C) => {
    const cells = [], faults = [];
    for (const [sName, prefix] of Object.entries(STATES)) {
      for (const [eName, ev] of Object.entries(EVENTS)) {
        const H = harness(C);
        await prefix(H); await settle();
        const before = H.snap(), pend0 = H.pend();
        const r = ev(H); await settle();
        const after = H.snap(), pend1 = H.pend();
        const bad = truth(H, after);
        if (r && r.stale && !same(before, after)) bad.push(`a continuation of a road that no longer owns the card changed it: ${JSON.stringify(before)} → ${JSON.stringify(after)}`);
        if (r && r.stale && pend1 !== pend0 - 1) bad.push(`a continuation of a road that no longer owns the card asked or waited again (${pend0} pending → ${pend1})`);
        if (sName.startsWith('S9') && after.src !== before.src) bad.push('a replaced element drew a new source');
        if (eName === 'the turn ends' && before.failed && after.chain && !before.chain) bad.push('a turn\'s end started a chain on a card whose failed road still runs');
        cells.push({ s: sName, e: eName, stale: !!(r && r.stale) });
        if (bad.length) faults.push({ s: sName, e: eName, bad });
      }
    }
    return { cells, faults };
  };
  const C_TIP = compile(CVS);
  const W = await walk(C_TIP);
  ok(`the walk: ${Object.keys(STATES).length} states × ${Object.keys(EVENTS).length} events = ${W.cells.length} cells over a card from the real template (${W.cells.filter((c) => c.stale).length} of them a stale road's answer or timer) — what is TRUE of the card held in every one: a road line only over a path not known to have errored, a picture that errored shows a reason or something still asks, never «Still finding» with nothing asking, a chain flag only the card's mark, no source set to the value it holds, a stale continuation changes nothing and asks nothing, no turn's end starts a chain on a live failed road, a replaced element draws nothing`, W.faults.length === 0, W.faults.slice(0, 6));
  // r14088 N1 — A TURN's END WHILE THE FAILED ROAD STILL RUNS, driven to its end: the world answers both roads alike (the record holds the
  // picture — «ok» — or answers «not yet» to the end, «missing», another error); a picture of the record loads where the record holds it,
  // the path never loads. The card must end TRUE: the picture shown, or broken with the failed road's own final words.
  const drive = async (H, kind) => {
    for (let i = 0; i < 200; i++) {
      await settle();
      if (H.img._state === 'loading' && H.img.isConnected) { if (H.img._src.startsWith('/api/chat-picture/') && kind === 'ok') H.pageLoad(); else H.pageError(); continue; }
      const g = H.img.dataset.lookGen || '';
      const road = ['chain', 'failed'].find((r) => H.asks[r].some((a) => a.gen === g)); if (road) { const k = H.asks[road].findIndex((a) => a.gen === g); const [a] = H.asks[road].splice(k, 1); REPLY[kind](a); continue; }
      const tr = ['chain', 'failed'].find((r) => H.timers[r].some((x) => x.gen === g)); if (tr) { const k = H.timers[tr].findIndex((x) => x.gen === g); const [x] = H.timers[tr].splice(k, 1); x.fn(); continue; }
      break;
    }
    await settle();
    return H.snap();
  };
  const N1 = async (C) => {
    const out = [];
    for (const f of ['F1 the path ERRORED: the failed road\'s first ask out (the chain\'s ask under the old mark)', 'F2 the failed road waiting on its «not yet» timer (broken, «Still finding»)', 'F3 the failed road\'s next try set (loading, its timer spent)']) {
      for (const kind of ['finding', 'missing', 'other', 'ok']) {
        const H = harness(C); await STATES[f](H); await settle();
        H.v._lookPathAgain(); await settle();   // the turn ends while the failed road runs
        const end = await drive(H, kind);
        const bad = truth(H, end);
        const trueEnd = kind === 'ok' ? end.state === 'load' && end.src.startsWith('/api/chat-picture/') : end.broken && !!end.miss && end.miss !== STILL && end.line === null;
        if (!trueEnd || bad.length) out.push({ f: f.slice(0, 2), kind, end, bad });
      }
    }
    return out;
  };
  const n1 = await N1(C_TIP);
  ok(`r14088 N1: a turn's end while the failed road still runs (its first ask out; its «not yet» timer; its next try loading) × the world answering «not yet» to the end, «missing», another error, «ok» — 12 scenes driven to their end: each ends TRUE (the picture shown, or broken with the failed road's own final words; never «Still finding» with nothing asking, never the road line over a path that errored)`, n1.length === 0, n1.slice(0, 3));
  const NOSKIP = anchored(CVS, "      if (!rec || img.dataset.recordChain || img.dataset.failedRun) continue;", "      if (!rec || img.dataset.recordChain) continue;", 'r14088: the tip without the failed road\'s skip');
  const n1R = await N1(compile(NOSKIP));
  ok(`RED (the tip without the skip, a placed change): ${n1R.length} of the 12 scenes end FALSE — the turn end's chain cuts the live failed road and leaves the card without its words (${JSON.stringify(n1R.slice(0, 2).map((x) => ({ f: x.f, kind: x.kind, miss: x.end.miss, line: x.end.line, broken: x.end.broken })))})`, n1R.length > 0 && n1R.some((x) => x.end.miss === STILL || x.end.line !== null));
  // THE CROSSINGS — the chain's continuation out when the failed road took the card (the only two roads that can both be live since N1):
  // X1 its ASK, X2 its TIMER; every owner answer × every stale answer (X1) in both orders; the card ends as its owner alone leaves it, and TRUE
  const KINDS = Object.keys(REPLY);
  const crossings = async (C) => {
    const out = []; let cases = 0;
    const SETUPS = {
      X1: { run: async (H) => S(H, E, E), stale: (H, k) => answer(H, 'chain', k) },
      X2: { run: async (H) => S(H, E, A('chain', 'finding'), E), stale: (H) => fire(H, 'chain') },
    };
    for (const [x, St] of Object.entries(SETUPS)) {
      for (const kO of KINDS) {
        const Href = harness(C); await St.run(Href); answer(Href, 'failed', kO, true); await settle(); const ref = Href.snap();
        for (const kS of (x === 'X1' ? KINDS : ['the timer'])) {
          for (const order of ['stale first', 'owner first']) {
            cases++;
            const H = harness(C); await St.run(H);
            if (order === 'stale first') { St.stale(H, kS); await settle(); answer(H, 'failed', kO, true); await settle(); }
            else { answer(H, 'failed', kO, true); await settle(); St.stale(H, kS); await settle(); }
            const got = H.snap(), bad = truth(H, got);
            if (!same(got, ref) || bad.length) out.push({ x, owner: kO, stale: kS, order, got, ref, bad });
          }
        }
      }
    }
    return { cases, misses: out };
  };
  const X = await crossings(C_TIP);
  ok(`the crossings: X1 (the chain's ASK out when the failed road took the card) and X2 (the chain's TIMER out then) — ${X.cases} cases, each owner answer (ok, still finding, missing, another status, a throw) against each stale continuation in both orders: the card ends exactly as its owner alone leaves it, and TRUE`, X.misses.length === 0, X.misses.slice(0, 3));
  const CHAIN_CHECK = "      if (!mine()) return;   // r14036: an answer for a card another start owns now\n      if (!img.isConnected) { end(); this._lookPathCards?.delete(img); return; }   // the element replaced while the ask was out\n";
  const XR = await crossings(compile(anchored(CVS, CHAIN_CHECK, "      if (!img.isConnected) { end(); this._lookPathCards?.delete(img); return; }   // the element replaced while the ask was out\n", 'r14036: the tip without the mark\'s check on the chain\'s answer')));
  ok(`RED (the tip without the mark's check on the chain's answer, a placed change): ${XR.misses.length} crossing(s) end otherwise than their owner alone, or false — the stale chain writes over the card the failed road owns`, XR.misses.length > 0, XR.misses.slice(0, 2).map((m) => ({ x: m.x, owner: m.owner, stale: m.stale, order: m.order, bad: m.bad })));
  // r14088 N3 — ONE RULE: the card leaves the turn-end set at the LOAD of the record's picture, whichever road drew it, never before
  { const viaFailed = async (C, ending) => { const H = harness(C); await S(H, E, E, A('failed', 'ok')); const atAnswer = H.snap().inSet; if (ending === 'load') H.pageLoad(); else H.pageError(); await settle(); return { atAnswer, after: H.snap().inSet }; };
    const viaChain = async (C) => { const H = harness(C); await S(H, E, L, A('chain', 'ok')); const atAnswer = H.snap().inSet; H.pageLoad(); await settle(); return { atAnswer, after: H.snap().inSet }; };
    const fe = await viaFailed(C_TIP, 'error'), fl = await viaFailed(C_TIP, 'load'), cl = await viaChain(C_TIP);
    ok(`r14088 N3: the failed road's draw — its try ERRORS: the card is still in the turn-end set (${JSON.stringify(fe)}); its try LOADS: the card leaves it (${JSON.stringify(fl)}); the chain's draw LOADS: it leaves (${JSON.stringify(cl)}) — never before the load`, fe.atAnswer === true && fe.after === true && fl.atAnswer === true && fl.after === false && cl.atAnswer === true && cl.after === false);
    const OLD = anchored(CVS, "if (r.ok && tries < 8) { img.dataset.recordTries = String(tries + 1); img.src", "if (r.ok && tries < 8) { img.dataset.recordTries = String(tries + 1); this._lookPathCards?.delete(img); img.src", 'r14088 N3: b13b393b5\'s leave at the answer');
    const feR = await viaFailed(compile(OLD), 'error');
    const NOLOAD = anchored(CVS, "    this._lookPathCards?.delete(img);\n    if (img.dataset.failedRun) img.dataset.failedRun = '';\n", "    if (img.dataset.failedRun) img.dataset.failedRun = '';\n", 'r14088 N3: the load leaves nothing');
    const flR = await viaFailed(compile(NOLOAD), 'load');
    ok(`RED (b13b393b5's leave at the answer, placed back): a try that errors has already lost the card's turn-end recovery (${JSON.stringify(feR)}); RED (the load handler leaving nothing): a try that loads stays in the set (${JSON.stringify(flR)})`, feR.after === false && flR.after === true);
  }
  { // round 323's word: a card whose record never answers is asked at LOOK_TURN_ASKS turn ends at most, then leaves the set
    const turns = async (C) => {
      const H = harness(C); await S(H, E, L);
      let chains = 0;
      const drain = async () => { for (let i = 0; i < 12; i++) { if (H.asks.chain.length) { answer(H, 'chain', 'finding'); await settle(); } if (H.timers.chain.length) { fire(H, 'chain'); await settle(); } } };
      await drain();
      for (let t = 0; t < 6; t++) { const n0 = H.asks.chain.length; H.v._lookPathAgain(); await settle(); if (H.asks.chain.length > n0) chains++; await drain(); }
      return { chains, inSet: H.snap().inSet };
    };
    const b = await turns(C_TIP);
    const bR = await turns(compile(anchored(CVS, "      if (n >= LOOK_TURN_ASKS) { this._lookPathCards.delete(img); continue; }\n", '', 'r14036: no bound on the turn ends')));
    ok(`a record that never answers: six turn ends start ${b.chains} chain(s) (the bound LOOK_TURN_ASKS = ${LTA}), and the card then leaves the turn-end set (${JSON.stringify(b)}) — RED the tip without the bound: ${bR.chains} chains, one at every turn end`, LTA > 0 && b.chains === LTA && !b.inSet && bR.chains === 6);
  }
  { // found by the walk (r14036): the failed road's «missing» retry counts its try, so its next draw never sets the value the card held
    const s10 = async (C) => { const H = harness(C); await STATES['S10 the failed road\'s «missing» retry fired, its try errored, the failed road asking again'](H); await settle(); answer(H, 'failed', 'ok'); await settle(); return { sets: H.img.sets.map((x) => x.to), repeats: H.img.sets.filter((x) => x.from === x.to).length }; };
    const c = await s10(C_TIP);
    const cR = await s10(compile(anchored(CVS, "if (!mine()) return; img.dataset.recordTries = String(tries + 1); box?.classList.remove('chat-media-broken'); img.src = base + (base.includes('?') ? '&' : '?') + 'try=' + (tries + 1); }, 3000);", "if (!mine()) return; box?.classList.remove('chat-media-broken'); img.src = base + (base.includes('?') ? '&' : '?') + 'try=' + (tries + 1); }, 3000);", 'r14036: the «missing» retry uncounted')));
    ok(`the failed road's «missing» retry counts its try: its next draw sets a NEW value (${c.sets.join(' → ')}) — RED the tip without that count: the draw repeats the value the card holds (${cR.repeats} repeat)`, c.repeats === 0 && cR.repeats === 1);
  }
}
console.log('— r14020 H3: A FAILED DIRECT LOOK GETS NO PLACE — the vendor\'s error text is not the wrapper\'s word');
{
  const { CodexMessageManager } = require(path.join(REPO, 'src/codex-message-manager.js'));
  const mm = new CodexMessageManager('h3'); mm._threadId = 'thr-h3';
  const cards = mm.convertHistory([
    { type: 'response_item', payload: { type: 'function_call', name: 'view_image', arguments: JSON.stringify({ path: '/w/gone.png' }), call_id: 'call_gone' } },
    { type: 'response_item', payload: { type: 'function_call_output', call_id: 'call_gone', output: 'unable to locate image at `/w/gone.png`: No such file or directory (os error 2)' } },
    { type: 'response_item', payload: { type: 'function_call', name: 'view_image', arguments: JSON.stringify({ path: '/w/here.png' }), call_id: 'call_here' } },
    { type: 'response_item', payload: { type: 'function_call_output', call_id: 'call_here', output: 'viewed /w/here.png' } },
  ]).filter((m) => m.role === 'tool');
  const im = (id) => { const c = cards.find((m) => m.toolCallId === id); return c && c.content && c.content[0] && Array.isArray(c.content[0].images) ? c.content[0].images : []; };
  ok('a failed look (the vendor\'s error text, no error flag) gets NO place; the wrapper\'s own word «viewed <path>» does', im('call_gone').length === 0 && !!(im('call_here')[0] && im('call_here')[0].place && im('call_here')[0].place.key === 'call_here'));
  // r14029 L4: H3's named RED — a copy of the manager without the wrapper's word test gives the failed look a place
  const CMM_REL = 'src/codex-message-manager.js', CMM_SRC = fs.readFileSync(path.join(REPO, CMM_REL), 'utf8');
  const NOH3 = mutantCopies('image-cards-b38ce-h3', REPO).load(CMM_REL, anchored(CMM_SRC, "/^viewed /.test(raw) && ", '', 'the tip without H3'), 'b38ce-no-h3');
  const mmR = new NOH3.CodexMessageManager('h3r'); mmR._threadId = 'thr-h3';
  const goneR = mmR.convertHistory([{ type: 'response_item', payload: { type: 'function_call', name: 'view_image', arguments: '{}', call_id: 'call_gone' } }, { type: 'response_item', payload: { type: 'function_call_output', call_id: 'call_gone', output: 'unable to locate image at `/w/gone.png`: No such file or directory (os error 2)' } }]).find((m) => m.role === 'tool' && m.toolCallId === 'call_gone');
  ok('RED (the tip without H3, a placed change): the failed look gets a place', !!(goneR && goneR.content && goneR.content[0] && Array.isArray(goneR.content[0].images) && goneR.content[0].images[0] && goneR.content[0].images[0].place));
}

// ── ROW B-f15b: A PICTURE KEEPS ITS ROOM BEFORE IT IS THERE — its sides out of the bytes it lies in, on its card before it loads ──
console.log('— B-f15b: a picture\'s sides are read where its bytes are, and its card keeps the room');
{
  const RULE = 'src/image-attach-rule.js', RS = require(path.join(REPO, RULE)), J = JSON.stringify;
  const b32 = (n) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255], b16 = (n) => [(n >> 8) & 255, n & 255], l16 = (n) => [n & 255, (n >> 8) & 255], l32 = (n) => [...l16(n & 0xffff), ...l16(n >>> 16)], asc = (s) => [...Buffer.from(s, 'latin1')];
  const b64 = (a) => Buffer.from(a).toString('base64');
  // a TIFF header with one directory of two entries, the second the orientation: II (Intel) or MM (Motorola)
  const exif = (turn, le = true) => { const s = le ? l16 : b16, l = le ? l32 : b32; return [...asc(le ? 'II' : 'MM'), ...s(42), ...l(8), ...s(2), ...s(0x010f), ...s(2), ...l(4), ...asc('abc\0'), ...s(0x0112), ...s(3), ...l(1), ...s(turn), 0, 0, ...l(0)]; };
  const chunk = (type, body) => [...b32(body.length), ...asc(type), ...body, 0, 0, 0, 0];
  const png = (w, h, ...more) => [0x89, ...asc('PNG\r\n\x1a\n'), ...chunk('IHDR', [...b32(w), ...b32(h), 8, 6, 0, 0, 0]), ...more.flat(), ...chunk('IDAT', new Array(40).fill(7))];
  const seg = (m, body) => [0xff, m, ...b16(body.length + 2), ...body];
  const jpeg = (w, h, ...segs) => [0xff, 0xd8, ...segs.flat(), ...seg(0xc0, [8, ...b16(h), ...b16(w), 3, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1]), 0xff, 0xda, 0, 2, 1, 2, 3, 4];
  const turned = (turn, le) => jpeg(400, 300, seg(0xe0, asc('JFIF\0\x01\x02\0\0\x01\0\x01\0\0')), seg(0xe1, [...asc('Exif\0\0'), ...exif(turn, le)]));
  const webp = (kind, body) => [...asc('RIFF'), 0x24, 0, 0, 0, ...asc('WEBP'), ...asc(kind), 10, 0, 0, 0, ...body, ...new Array(12).fill(0)];
  const SEEN = {
    'a PNG': [png(1280, 720), '1280x720'], 'a GIF': [[...asc('GIF89a'), ...l16(320), ...l16(240), 0x80, 0, 0, 0, 0, 0], '320x240'],
    'a JPEG behind two segments': [jpeg(640, 480, seg(0xe0, new Array(14).fill(0)), seg(0xe2, new Array(60000).fill(1))), '640x480'],
    'a JPEG whose header lies 120 KB deep': [jpeg(640, 481, seg(0xe2, new Array(60000).fill(1)), seg(0xe2, new Array(60000).fill(1))), '640x481'],
    'a JPEG with fill bytes': [[...jpeg(640, 480).slice(0, 2), 0xff, 0xff, ...jpeg(640, 480).slice(2)], '640x480'],
    'a camera\'s JPEG, on its side (6, Intel)': [turned(6, true), '300x400'], '…(8, Motorola)': [turned(8, false), '300x400'], '…(5)': [turned(5, true), '300x400'], 'one that stands on its head (3)': [turned(3, false), '400x300'], 'one that says it stands right (1)': [turned(1, true), '400x300'],
    'one on its side behind a marker with no length': [[...turned(6, true).slice(0, 2), 0xff, 0x01, ...turned(6, true).slice(2)], '300x400'], 'one that says its turn behind the frame header': [[...jpeg(400, 300).slice(0, -8), ...seg(0xe1, [...asc('Exif\0\0'), ...exif(6)]), 0xff, 0xda, 0, 2, 1, 2], '300x400'],
    'a WebP (VP8X)': [webp('VP8X', [0, 0, 0, 0, ...l16(799), 0, ...l16(599), 0]), '800x600'],
    'a PNG that says it stands right (a screenshot of a Mac)': [png(900, 500, chunk('eXIf', exif(1, false))), '900x500'],
  };
  const NOT = {
    'a PNG whose data is not reached': [...png(1280, 720).slice(0, 33), ...chunk('iCCP', new Array(270000).fill(0)), ...chunk('IDAT', [1])],
    'a PNG that says a turn': png(900, 500, chunk('eXIf', exif(6, false))), 'a WebP that carries EXIF (it stands at the end)': webp('VP8X', [0x08, 0, 0, 0, ...l16(799), 0, ...l16(599), 0]),
    'a side of 0': png(0, 720), 'a side past any picture': png(70000, 10), 'an SVG': asc('<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"></svg>'), 'a cut header': png(1280, 720).slice(0, 20), 'nothing': [],
    'a header deeper than is looked': jpeg(640, 480, ...new Array(5).fill(seg(0xe2, new Array(60000).fill(1)))),
  };
  const say = (s) => (s ? `${s.w}x${s.h}` : null);
  const readAll = (rule) => ({ seen: Object.entries(SEEN).filter(([, [a, want]]) => say(rule.drawnSidesOfBase64(b64(a))) !== want).map(([k, [a]]) => `${k}: ${say(rule.drawnSidesOfBase64(b64(a)))}`), not: Object.entries(NOT).filter(([, a]) => rule.drawnSidesOfBase64(b64(a)) !== null).map(([k, a]) => `${k}: ${say(rule.drawnSidesOfBase64(b64(a)))}`) });
  const r = readAll(RS);
  ok(`the sides a picture is drawn with, out of its base64 text: ${Object.keys(SEEN).length} kinds read`, r.seen.length === 0, r.seen);
  ok(`…and ${Object.keys(NOT).length} that are not known answer null, never a guess`, r.not.length === 0 && [undefined, null, 42, 'not base64 ÿ'].every((x) => RS.drawnSidesOfBase64(x) === null), r.not);
  const ahead = (a) => { const head = RS.headOfBase64(b64(a), 1 << 20), s = RS.sidesOf(head, RS.sniffImage(head)); return s && J([s.width, s.height].sort()); };
  const apart = Object.entries(SEEN).filter(([, [a]]) => { const d = RS.drawnSidesOfBase64(b64(a)); return !d || ahead(a) !== J([d.w, d.h].sort()); }).map(([k]) => k);
  ok('…the same bytes, read ahead (the door of a picture that is handed) or at the places asked: both roads give each of them the same two sides', apart.length === 0, apart);
  const M = mutantCopies('image-cards-f15b', REPO), src = read(RULE);
  // THE WALK ENDS WHATEVER THE BYTES ARE. A tool's result is written by whoever wrote the tool, and the hub reads these bytes on its loop: a character that
  // is not base64 in a segment's length made the step stand still or go back (this unit's own reader found it). Every read is counted in a copy that throws past a bound
  const counting = (from, name) => M.load(RULE, anchored(from, '    byte: (i) => { const r = i % 3,', '    byte: (i) => { if (++globalThis.__f15bReads > 200000) throw new Error(\'no end\'); const r = i % 3,', 'every read counted'), name);
  const readsOf = (rule, text) => { globalThis.__f15bReads = 0; try { const s = rule.drawnSidesOfBase64(text); return { said: say(s), reads: globalThis.__f15bReads }; } catch (e) { return { said: String(e.message), reads: globalThis.__f15bReads }; } };
  const C = counting(src, 'f15b-counted'), STILL = ['/9j/4AAC/+E*/gAA', '/9j/4AAC/+E=/gAA', '/9j/4AAC/+E_/gAA', '/9j/4AAC/+E\n/gAA', '/9j/4AAC/+E*/QAA'];
  const still = STILL.map((x) => readsOf(C, x)), noGuard = counting(anchored(anchored(src, ' || len < 2) break; ', ') break; ', 'RED: any length is a step'), 'k < JPEG_STEPS && at(h, i) === 0xff', 'at(h, i) === 0xff', 'RED: no bound on the steps'), 'f15b-no-guard');
  ok('a JPEG with one wrong character in a length ends, and is not known — RED (the guard and the bound away): it never ends', still.every((x) => x.said === null && x.reads < 200) && STILL.slice(0, 4).every((x) => readsOf(noGuard, x).said === 'no end'), { still, red: STILL.map((x) => readsOf(noGuard, x)) });
  const many = [0xff, 0xd8, ...new Array(87000).fill([0xff, 0xe2, 0, 2]).flat()], fill = [0xff, 0xd8, 0xff, ...new Array(300000).fill(0xff)], chunks = [0x89, ...asc('PNG\r\n\x1a\n'), ...chunk('IHDR', [...b32(9), ...b32(9), 8, 6, 0, 0, 0]), ...new Array(20000).fill(chunk('tEXt', [])).flat()];
  const cost = Object.fromEntries(Object.entries({ 'a screenshot': SEEN['a PNG'][0], 'a camera\'s': turned(6, true), 'a JPEG of nothing but small segments': many, 'one of fill bytes': fill, 'a PNG of small chunks': chunks }).map(([k, a]) => [k, readsOf(C, b64(a)).reads]));
  ok(`what it costs on the hub's loop, in characters read twice over: ${Object.entries(cost).map(([k, n]) => `${k} ${n}`).join(', ')} — whatever the picture's length`, cost['a screenshot'] < 100 && cost['a camera\'s'] < 200 && Object.values(cost).every((n) => n < 6000), cost);
  let seed = 7; const roll = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor((seed / 2147483648) * n); };
  const shotOf = (c) => { const x = b64(SEEN['a PNG'][0]); return x.slice(0, 26) + c + x.slice(27); };   // the last character that holds a bit of the width
  const heads = Object.values(SEEN).map(([a]) => b64(a.length > 4000 ? a.slice(0, 4000) : a)), odds = [];
  for (let i = 0; i < 3000; i++) { let x = heads[roll(heads.length)]; for (let k = 0; k <= roll(3); k++) { const p = roll(Math.min(x.length, 160)); x = x.slice(0, p) + '*=_-/A\n '[roll(8)] + x.slice(p + 1); } const o = readsOf(C, x); if (o.said === 'no end' || !(o.said === null || /^[1-9]\d*x[1-9]\d*$/.test(o.said))) odds.push([x.slice(0, 60), o]); }
  ok('a character that is not base64 in a side itself: not known, no number made of it', ['*', '=', '-'].every((c) => readsOf(C, shotOf(c)).said === null) && readsOf(C, shotOf('E')).said === '1281x720');
  ok('three thousand spoiled heads: each ends, with two whole sides or none', odds.length === 0, odds.slice(0, 3));
  const noTurn = readAll(M.load(RULE, anchored(src, "return s.turn >= 5 ? { w: s.height, h: s.width } : ", 'return ', 'RED: a camera\'s turn not read'), 'f15b-no-turn'));
  ok('RED (the turn a camera says is not read): a picture on its side gets the room of one that lies', noTurn.seen.length === 5, noTurn.seen);
  // THE TWO LIFTS: where the hub takes a picture out of a record, its sides go with it; one it cannot read carries no key at all
  const { splitToolResultContent } = require(path.join(REPO, 'src/message-manager.js')), { CodexMessageManager } = require(path.join(REPO, 'src/codex-message-manager.js'));
  const shot = b64(png(1280, 720)), lying = b64(turned(6, true)), odd = b64(asc('<svg></svg> padded so that it is long enough'));
  const cl = splitToolResultContent([{ type: 'text', text: 'x' }, ...[shot, lying, odd].map((data) => ({ type: 'image', source: { type: 'base64', media_type: 'image/png', data } }))], { b: 'claude', tx: 't', key: 'k', n0: 0 }).images;
  ok('Claude\'s tool result: each picture lifted with its sides, one that is not known without a key', J(cl.map((x) => [x.w, x.h, 'w' in x, x.place.n])) === J([[1280, 720, true, 0], [300, 400, true, 1], [null, null, false, 2]]), cl);
  const cx = new CodexMessageManager('f15b').convertHistory([
    { type: 'response_item', payload: { type: 'function_call', name: 'view_image', arguments: J({ path: '/w/a.png' }), call_id: 'c1' } },
    { type: 'response_item', payload: { type: 'function_call_output', call_id: 'c1', output: [{ type: 'input_image', image_url: `data:image/png;base64,${shot}` }] } },
  ]).find((m) => m.role === 'tool');
  ok('Codex\' output twin: the same', J([cx?.content?.[0]?.images?.[0]?.w, cx?.content?.[0]?.images?.[0]?.h]) === J([1280, 720]), cx?.content?.[0]?.images);
  // THE CARD: the mark and the two numbers, on every road that draws one
  const markOf = (html) => (/ data-sides="(\d+x\d+)" style="--pw:(\d+);--ph:(\d+)"/.exec(html) || []).slice(1).join(' ');
  const im = { mediaType: 'image/png', bytes: 9, w: 1280, h: 720 }, W = '1280x720 1280 720';
  const roads = {
    'a Read': mk().renderToolResult(readImg('/w/a.png', { images: [im] }), {}), 'any other tool': mk().renderToolResult(block({ toolName: 'mcp__fs__read', input: { file_path: '/w/a.png' }, output: 'x', images: [im] }), {}),
    'a person\'s picture (its data: address says it, whatever the hub)': R.imageMediaHtml({ dataUrl: `data:image/png;base64,${shot}`, mediaType: 'image/png' }),
  };
  ok('the card holds the room: a Read\'s, any other tool\'s, a person\'s own picture', Object.values(roads).every((h) => markOf(h) === W), Object.fromEntries(Object.entries(roads).map(([k, h]) => [k, markOf(h)])));
  const plain = R.imageMediaHtml({ path: '/w/a.png', mediaType: 'image/png', bytes: 9 });
  ok('a picture whose sides are not known — an older hub, a look by its path, a kind that is not read — is drawn as before, no mark and no style', markOf(plain) === '' && !/<img[^>]*(?: style=|data-sides)/.test(plain) && [{}, { w: 5 }, { w: 0, h: 5 }, { w: 1.5, h: 5 }, { w: '9" onerror="x', h: 5 }, { w: 9, h: 70000 }, null].every((sides) => R.imageMediaHtml({ path: '/w/a.png', mediaType: 'image/png', bytes: 9, sides }) === plain) && !/data-sides/.test(R.imageMediaHtml({ dataUrl: `data:image/svg+xml;base64,${odd}` })));
  // THE VIEW, at the load: another picture than the one the mark speaks of is drawn by its own size
  const cv = read('src/lib/chat-view.js'), at = cv.indexOf('  _lookLoaded(img) {\n'), body = cv.slice(cv.indexOf('\n', at), cv.indexOf('\n  }\n', at));
  const loadedOf = (b) => (sides, w, h, from = '/api/file/raw?path=x') => { const img = { dataset: { sides }, naturalWidth: w, naturalHeight: h, getAttribute: () => from }; new Function('img', b).call({}, img); return 'sides' in img.dataset; };
  const kept = loadedOf(body), redKept = loadedOf(anchored(body, "if (img.dataset.sides && img.dataset.sides !== `${img.naturalWidth}x${img.naturalHeight}`) delete img.dataset.sides;", '', 'RED: another picture keeps the room'));
  ok('at the load: the picture the mark speaks of keeps its box, by the record and by its path; another one (the file as it is now) loses the mark — RED (that line away): it is drawn in the other\'s box', kept('1280x720', 1280, 720) && kept('1280x720', 1280, 720, '/api/chat-picture/t/k/0') && !kept('1280x720', 640, 480) && !kept('1280x720', 720, 1280, '/api/chat-picture/t/k/0') && redKept('1280x720', 640, 480));
  ok('the sheet gives the marked card a width that is a length, and the ratio of its sides (its box in a real page: test-chat-attachments-chrome ⑤)', gateOf(/\.chat-tool-img\[data-sides\] \{ width: calc\(min\(var\(--pw\) \* 1px, 258px \* var\(--pw\) \/ var\(--ph\)\) \+ 2px\); height: auto; aspect-ratio: auto var\(--pw\) \/ var\(--ph\); \}/.test(read('public/chat.css'))));
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
