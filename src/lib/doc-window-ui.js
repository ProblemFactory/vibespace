// THE DOC WINDOW'S UI (lane doc-window, 2.369.215; the Tiptap v3 core since lane doc-editor-wheel, 2.369.221) — bundled into the LAZY public/doc-editor.js; mounted by the door
// (src/lib/doc-window.js) with the main bundle's helpers in `deps` (t, toasts, dialogs, the file-changed relay, the raw
// CodeEditor). Every rule is src/doc-model.js's; the markdown is src/lib/doc-markdown.js's.
//   · OPEN: read the file → THE FIDELITY RULE (parse → serialize === the source, modulo trailing whitespace) ⇒ the
//     rendered editor; not lossless ⇒ RAW with a chip that says why. Raw is always one press away (the escape hatch).
//   · LIVE + CONFLICT: a 2 s stat poll (this machine) / a check on refocus (a remote host — the code editor's rule) +
//     the `file-changed` relay: the disk moved and no unsaved edits ⇒ repaint in place (scroll kept); with unsaved
//     edits ⇒ the bar "Reload | Keep editing"; after Keep editing the save asks ONCE before overwriting.
//   · COMMENTS: a selection ⇒ a floating Comment button (the house popover, living exactly as long as its selection —
//     commentOffer below) ⇒ a note box; the strip on the right
//     (a bottom sheet on a phone); Send all = ONE POST /api/doc/comments, a row's ➤ = ONE POST of that row (lane doc-comments-ui:
//     the button previews "18 → 3 messages", says Sending… while out, the answer is said by `delivered` — a stash is never
//     "Sent"; doc-window-model.js sendAllLabel / sendWords). The strip's rows are VibeSpace's, not a
//     browser's (lane doc-comments-synced): the server's `drafts` SyncStore row `doc:<host>\u0001<path>`, live on every
//     client; a browser's old localStorage copy is folded in once (adoptRecord) and removed.
//   · THE FRAME (design 020, lane doc-editor-ui, 2.369.223 — docs/design-doc-editor-wheel.md § UI): ONE folding bar of glyph
//     groups (the house bar-fold), ONE status strip of keyed chips (absent with nothing to say), the page a 76ch column
//     with a block rhythm; tables get hover grips onto the existing menu, code blocks their language chip.
//   · WIDTH + LEAVING (lane doc-window-width-export, 2.369.239 — src/lib/doc-window-model.js): the column fills the window
//     (`fit`, the default) or keeps the 76ch measure (`comfortable`, a device's choice); a wide table scrolls in its wrapper;
//     the ⋯ at the bar's right end = the folded tools + Download .md / Export HTML / Print / Copy as Markdown / Copy as HTML.
//   · RAW BLOCKS READ AS A DOCUMENT (lane doc-raw-blocks, 2.369.246 — owner "这个会莫名其妙变成源码的问题还没修复"): a block
//     the wheel carries as written is drawn through the house renderer + the one sanitizer (rawReading), read-only; its
//     chip opens its source IN PLACE (rawView below). Reading never shows source.
//   · LINKS (lane doc-link-bubble, 2.369.261 — owner "markdown富文本编辑器里url无法点击和编辑"): the caret on a link (a click, the
//     arrows) or a hover ≥ 300 ms shows its BAR — the address + Open / Edit / Copy / Remove (doc-window-model linkBarModel); the
//     toolbar's Link and Ctrl/Cmd+K EDIT the link the caret is on, never remove it (linkPlan); read-only: a plain click opens.
//   · SAVE: the serializer's output through the atomic /api/file/write of THIS window's path only, then
//     POST /api/doc/edited {summary} — the owning chat's free next-turn note.
import { personInput, personPut, PROSE } from './person-input.js'; // B-b589: a browser's fill never becomes a person's act
import { Editor, Extension, getMarkRange } from '@tiptap/core';
import { clockOf } from './page-time.js'; // lane ui-language: the ONE formatter of a time / number a person reads
import { Plugin, NodeSelection } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import M from '../doc-model.js';
import { fsErrorText, ATTENDED_HEADERS, stillSavingWords } from './file-explorer-ops.js';   // B-23e5: a refused save in the reader's language; a person's save marked
import { mdImageTarget, mdImageUrl, imgSource, whyFailed, mdImageWhy } from './md-images.js'; // r5721: THE one resolver of a Markdown picture's path
import { schema, extensions, loadDoc, saveDoc, sourceLine, docFidelity, safeHref, safeImageSrc } from './doc-markdown.js';
import { WIDTH_KEY, widthChoice, nextWidth, columnRule, TABLE_CSS, downloadHref, exportName, localImagePath, exportDocument, readingHtml, rawReading, colsBand, rawCommentAnchor, rawCommentTarget, RAW_KIND_WORD, linkBarModel, linkPlan, sendAllLabel, sendWords } from './doc-window-model.js';
import { attachDictation, voiceField } from './voice-input.js'; // lane voice-everywhere: the microphone on every message box

const POLL_MS = 2000;
const SHEET_BELOW = 640;   // px of window width: below it the comments strip is a bottom sheet
const OLD_PREFIX = 'vs-doc-comments:'; // the device copy before lane doc-comments-synced — read once, folded into the server's record, removed
const WRITE_MS = 300;                  // the strip's record: changes within this window go out as one write
const CSS = `
.doc-window{display:flex;flex-direction:column;height:100%;min-height:0;background:var(--bg-window);color:var(--text);position:relative}
.doc-window [hidden]{display:none!important}
.doc-bar{display:flex;align-items:center;gap:2px;height:36px;box-sizing:border-box;padding:0 8px;border-bottom:1px solid var(--border);flex:none;min-width:0;overflow:hidden}
.doc-bar>*{flex:0 0 auto;white-space:nowrap}
.doc-bar>.bar-folded{display:none!important}
.doc-tb{display:inline-flex;align-items:center;justify-content:center;gap:4px;min-width:28px;height:28px;box-sizing:border-box;padding:0 6px;background:none;color:var(--text-secondary);border:none;border-radius:var(--radius-sm);cursor:pointer;font:inherit;font-size:12px}
.doc-tb svg{width:16px!important;height:16px!important;flex:none}
.doc-tb-icon{width:28px;padding:0}
.doc-tb:hover{background:var(--bg-hover);color:var(--text)}
.doc-tb[aria-pressed="true"]{background:var(--accent-dim);color:var(--text)}
.doc-style-btn{color:var(--text);padding:0 4px 0 8px}
.doc-style-btn svg{width:12px!important;height:12px!important;color:var(--text-dim)}
.doc-sep{width:11px;height:16px;background:linear-gradient(var(--border),var(--border)) center/1px 100% no-repeat;margin:0} /* the 1 px rule centred in its own 11 px box: the fold measures offsetWidth, which never counted a margin */
.doc-strip-btn{margin-left:auto}
.doc-width-btn{padding:0 8px 0 6px}
.doc-width-btn[data-width="comfortable"]{color:var(--text)}
.doc-menu-ico{display:inline-flex;vertical-align:-3px;margin-right:8px;color:var(--text-dim)}
.doc-menu-ico svg{width:14px!important;height:14px!important}
.doc-strip-n{font-size:11px}
.doc-status{display:flex;align-items:center;gap:6px;height:26px;box-sizing:border-box;padding:0 8px;border-bottom:1px solid var(--border);flex:none;font-size:11px;white-space:nowrap;overflow-x:auto;overflow-y:hidden;scrollbar-width:none}
.doc-status>*{flex:0 0 auto}
.doc-pill{display:inline-flex;align-items:center;gap:6px;height:20px;box-sizing:border-box;padding:0 9px;border-radius:var(--radius);border:1px solid var(--border);background:none;color:var(--text-secondary);font:inherit;font-size:11px}
.doc-chip{color:color-mix(in srgb,var(--yellow) 75%,var(--text));border-color:color-mix(in srgb,var(--yellow) 55%,var(--border))}
.doc-conflict{color:var(--red);border-color:color-mix(in srgb,var(--red) 60%,var(--border))}
.doc-conflict button{background:none;border:none;padding:0;cursor:pointer;font:inherit;color:var(--accent)}
.doc-conflict button:hover{text-decoration:underline}
.doc-cmts-chip{cursor:pointer}
.doc-cmts-chip svg{width:12px!important;height:12px!important}
.doc-cmts-chip[aria-pressed="true"]{border-color:var(--accent);color:var(--text)}
.doc-save-btn{margin-left:auto;display:inline-flex;align-items:center;gap:5px;background:none;border:none;padding:0 2px;color:var(--text-dim);font:inherit;font-size:10px;cursor:pointer}
.doc-save-btn::before{content:'';width:6px;height:6px;border-radius:50%;background:var(--text-dim)}
.doc-save-btn[data-state="dirty"]{color:var(--text-secondary)}
.doc-save-btn[data-state="dirty"]::before{background:var(--accent)}
.doc-main{flex:1;display:flex;min-height:0}
.doc-pane{flex:1;overflow:auto;min-width:0}
.doc-raw{flex:1;min-width:0;display:flex;flex-direction:column}
.doc-raw>.editor-container{flex:1;min-height:0}
.doc-page{font-size:15px;max-width:calc(76ch + 64px);box-sizing:border-box;margin:0 auto;padding:28px 32px 96px;position:relative}
.doc-page .ProseMirror{outline:none;white-space:pre-wrap;word-wrap:break-word;line-height:1.6;font-size:15px}
.doc-page.doc-waiting{color:var(--text-dim)}
.doc-page .ProseMirror ::selection{background:color-mix(in srgb,var(--accent) 28%,transparent)}
.doc-page .ProseMirror :is(h1,h2,h3,h4,h5,h6){font-weight:600;margin-bottom:0}
.doc-page .ProseMirror h1{font-size:26px;line-height:1.25}
.doc-page .ProseMirror h2{font-size:20px;line-height:1.3}
.doc-page .ProseMirror h3{font-size:16px;line-height:1.4}
.doc-page .ProseMirror :is(h4,h5,h6){font-size:15px;line-height:1.5}
.doc-page .ProseMirror :where(ul,ol){padding-left:1.5em;margin:0}
.doc-page .ProseMirror li+li,.doc-page .ProseMirror li>:is(ul,ol){margin-top:.2em}
.doc-page .ProseMirror li p{margin:0}
.doc-page .ProseMirror code{background:var(--bg-input);padding:1px 4px;border-radius:var(--radius-sm);font-family:var(--font-mono,'SF Mono','Fira Code',monospace);font-size:.87em}
.doc-page .ProseMirror pre{position:relative;font:13px/1.55 var(--font-mono,'SF Mono','Fira Code',monospace);padding:12px 14px;border:1px solid var(--border);border-radius:var(--radius);background:var(--bg-input);overflow:auto;white-space:pre}
.doc-page .ProseMirror pre code{background:none;padding:0;font:inherit;border-radius:0}
.doc-page .ProseMirror pre[data-lang]::after{content:attr(data-lang);position:absolute;top:3px;right:8px;font:10px/1.4 var(--font-mono,'SF Mono','Fira Code',monospace);color:var(--text-dim);pointer-events:none}
.doc-page .ProseMirror blockquote{border-left:3px solid var(--accent-dim);margin-left:0;margin-right:0;padding-left:14px;color:var(--text-secondary)}
.doc-page .ProseMirror a{color:var(--accent);text-decoration:none;border-bottom:1px solid var(--accent-dim)}
.doc-page .ProseMirror a:hover{border-bottom-color:var(--accent)}
.doc-page .ProseMirror hr{border:none;border-top:1px solid var(--border)}
.doc-page .ProseMirror figure.doc-fig{margin-left:0;margin-right:0}
.doc-page .ProseMirror figure.doc-fig img{display:block;max-width:100%;border-radius:var(--radius-sm)}
.doc-page .ProseMirror figure.doc-fig figcaption{margin-top:4px;font-size:11px;color:var(--text-dim)}
.doc-page .ProseMirror figure.doc-img-broken img{min-width:120px;min-height:48px;box-sizing:border-box;border:1px dashed var(--border)}
.doc-page .ProseMirror figure .doc-img-why{display:block;margin-top:4px;color:var(--text-secondary);font-size:12px}
${TABLE_CSS}
.doc-window[data-width="fit"] .doc-page{max-width:none}
.doc-page .ProseMirror table{border-collapse:collapse;table-layout:auto;width:max-content;max-width:100%}
.doc-page .ProseMirror th,.doc-page .ProseMirror td{border:1px solid var(--border);padding:6px 10px;vertical-align:top;min-width:3em;position:relative;font-variant-numeric:tabular-nums}
.doc-page .ProseMirror th{background:var(--bg-input);font-weight:600;white-space:nowrap;text-align:left}
.doc-page .ProseMirror td p,.doc-page .ProseMirror th p{margin:0}
.doc-page .ProseMirror .selectedCell{background:color-mix(in srgb,var(--accent) 16%,transparent)}
.doc-page .ProseMirror :is(td,th):first-child.selectedCell{background:color-mix(in srgb,var(--accent) 16%,var(--bg-window))}
.doc-page .ProseMirror ul[data-type="taskList"]{list-style:none;padding-left:.2em}
.doc-page .ProseMirror li[data-type="taskItem"]{display:flex;gap:8px;align-items:flex-start}
.doc-page .ProseMirror li[data-type="taskItem"]>label{flex:none;display:flex;align-items:center;height:1.6em;user-select:none}
.doc-page .ProseMirror li[data-type="taskItem"]>div{flex:1;min-width:0}
.doc-page .ProseMirror li[data-type="taskItem"] input[type="checkbox"]{appearance:none;-webkit-appearance:none;margin:0;width:15px;height:15px;box-sizing:border-box;border:1px solid color-mix(in srgb,var(--text-dim) 60%,var(--border));border-radius:var(--radius-sm);background:var(--bg-input);display:grid;place-content:center;cursor:pointer}
.doc-page .ProseMirror li[data-type="taskItem"] input[type="checkbox"]::before{content:'';width:9px;height:9px;background:var(--accent-fg);clip-path:polygon(14% 44%,0 65%,50% 100%,100% 16%,80% 0%,43% 62%);transform:scale(0)}
.doc-page .ProseMirror li[data-type="taskItem"] input[type="checkbox"]:checked{background:var(--accent);border-color:var(--accent)}
.doc-page .ProseMirror li[data-type="taskItem"] input[type="checkbox"]:checked::before{transform:scale(1)}
.doc-page .ProseMirror li[data-type="taskItem"][data-checked="true"]>div{color:var(--text-secondary);text-decoration:line-through;text-decoration-color:var(--text-dim)}
.doc-page .ProseMirror kbd{font:.84em/1 var(--font-mono,'SF Mono','Fira Code',monospace);padding:1px 5px;border:1px solid var(--border);border-bottom-width:2px;border-radius:var(--radius-sm);background:var(--bg-input);white-space:nowrap}
.doc-page .ProseMirror .doc-rawblock{border:1px dashed var(--border);border-radius:var(--radius);padding:0 14px 12px;white-space:normal;cursor:default}
.doc-page .ProseMirror .doc-rawblock.ProseMirror-selectednode{outline:2px solid var(--accent-dim);outline-offset:1px}
.doc-page .ProseMirror .doc-rawblock :is(.doc-raw-src,.doc-raw-read){-webkit-user-select:text;user-select:text} /* a selection inside a raw block is a comment's quote: Chrome starts none in a contenteditable=false island without it */
.doc-page .ProseMirror .doc-raw-head{display:block;box-sizing:border-box;width:calc(100% + 28px);margin:0 -14px 10px;padding:3px 10px;background:var(--bg-input);border:none;border-bottom:1px solid var(--border);border-radius:var(--radius) var(--radius) 0 0;font:inherit;font-size:10px;line-height:1.5;text-align:left;color:var(--text-dim);cursor:pointer}
.doc-page .ProseMirror .doc-raw-head:hover,.doc-page .ProseMirror .doc-raw-head:focus-visible{color:var(--text);background:color-mix(in srgb,var(--accent) 12%,var(--bg-input));outline:none}
.doc-page .ProseMirror .doc-raw-read>*{margin-top:0;margin-bottom:0}
.doc-page .ProseMirror .doc-raw-read>*+*{margin-top:.75em}
.doc-page .ProseMirror .doc-raw-src{font:12px/1.55 var(--font-mono,'SF Mono','Fira Code',monospace);color:var(--text-secondary);white-space:pre-wrap;overflow-wrap:anywhere}
.doc-page .ProseMirror .doc-raw-editor{display:flex;flex-direction:column;align-items:flex-end;gap:6px}
.doc-page .ProseMirror .doc-raw-edit{display:block;width:100%;box-sizing:border-box;resize:vertical;font:12px/1.55 var(--font-mono,'SF Mono','Fira Code',monospace);white-space:pre;overflow:auto;background:var(--bg-window);color:var(--text);border:1px solid var(--accent-dim);border-radius:var(--radius-sm);padding:8px 10px;outline:none}
.doc-page .ProseMirror .doc-raw-done{background:var(--accent);color:var(--accent-fg);border:none;border-radius:var(--radius-sm);padding:3px 12px;font:inherit;font-size:12px;cursor:pointer}
/* the block rhythm last: it outranks the element rules above at equal specificity */
.doc-page .ProseMirror>*{margin-top:0;margin-bottom:0}
.doc-page .ProseMirror>*+*{margin-top:.75em}
.doc-page .ProseMirror>:is(h2,h3,h4,h5,h6):not(:first-child){margin-top:1.4em}
.doc-page .ProseMirror>:is(h1,h2,h3,h4,h5,h6)+*{margin-top:.5em}
.doc-grip{position:absolute;z-index:2;display:flex;align-items:center;justify-content:center;box-sizing:border-box;padding:0;background:var(--bg-dialog);border:1px solid var(--border);border-radius:var(--radius-sm);color:var(--text-dim);cursor:pointer}
.doc-grip:hover{color:var(--text);border-color:var(--accent)}
.doc-grip svg{width:12px!important;height:12px!important}
.doc-grip-row{width:14px;height:18px}
.doc-grip-col{width:20px;height:14px}
.doc-strip{width:260px;flex:none;border-left:1px solid var(--border);display:flex;flex-direction:column;min-height:0;background:var(--bg-dialog)}
.doc-strip-head{padding:8px 10px;font-size:12px;font-weight:600;display:flex;align-items:center;gap:6px}
.doc-strip-list{flex:1;overflow:auto;padding:0 8px}
.doc-strip button,.doc-note button{background:var(--bg-input);color:var(--text);border:1px solid var(--border);border-radius:var(--radius-sm);padding:3px 10px;cursor:pointer;font:inherit;font-size:12px}
.doc-cmt{position:relative;background:var(--bg-window);border:1px solid var(--border);border-radius:var(--radius);padding:6px 52px 6px 8px;margin-bottom:6px;font-size:12px}
.doc-cmt-q{color:var(--text-dim);border-left:2px solid var(--accent-dim);padding-left:6px;margin-bottom:4px;overflow-wrap:anywhere}
.doc-cmt-n{white-space:pre-wrap;overflow-wrap:anywhere}
.doc-cmt-acts{position:absolute;top:2px;right:2px;display:flex;align-items:center}
.doc-cmt-acts button{border:none!important;background:none!important;padding:2px 6px!important;color:var(--text-dim)!important;display:inline-flex;align-items:center;justify-content:center}
.doc-cmt-acts button:hover:not(:disabled){color:var(--text)!important}
.doc-cmt-acts button:disabled{opacity:.4;cursor:default}
.doc-cmt-send svg{width:13px;height:13px}
.doc-cmt-raw{cursor:pointer}
.doc-cmt-raw:hover{border-color:var(--accent-dim)}
.doc-cmt-k{font-size:11px;color:var(--text-dim);margin-bottom:2px}
.doc-strip-foot{padding:8px 10px;border-top:1px solid var(--border);font-size:12px;display:flex;flex-direction:column;gap:6px}
.doc-strip-foot .doc-send{background:var(--accent);color:var(--accent-fg);border-color:var(--accent);white-space:normal;height:auto;min-height:28px;overflow-wrap:anywhere}
.doc-strip-foot .doc-send:disabled{opacity:.7;cursor:progress}
.doc-strip-empty{color:var(--text-dim);font-size:12px;padding:4px 2px}
.doc-cpop{background:var(--bg-dialog);border:1px solid var(--border);border-radius:var(--radius);padding:4px;box-shadow:var(--shadow-window)}
.doc-cpop button{background:var(--accent);color:var(--accent-fg);border:none;border-radius:var(--radius-sm);padding:4px 10px;cursor:pointer;font:inherit;font-size:12px}
.doc-lbar{display:flex;align-items:center;gap:2px;max-width:min(460px,calc(100vw - 16px));box-sizing:border-box;background:var(--bg-dialog);border:1px solid var(--border);border-radius:var(--radius);padding:3px 3px 3px 10px;box-shadow:var(--shadow-window);font-size:12px}
.doc-lbar-href{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--accent);margin-right:6px}
.doc-lbar-href[data-blocked]{color:var(--text-dim)}
.doc-lbar-btn{display:inline-flex;align-items:center;justify-content:center;gap:4px;min-width:26px;height:26px;box-sizing:border-box;padding:0 5px;background:none;border:none;border-radius:var(--radius-sm);color:var(--text-secondary);cursor:pointer;font:inherit;font-size:12px}
.doc-lbar-btn:hover{background:var(--bg-hover);color:var(--text)}
.doc-lbar-btn svg{width:15px!important;height:15px!important;flex:none}
.doc-lbar.doc-lbar-phone{left:0!important;right:0;top:auto!important;bottom:0;max-width:none;flex-wrap:wrap;gap:4px;border-radius:12px 12px 0 0;padding:8px 8px calc(8px + env(safe-area-inset-bottom))}
.doc-lbar-phone .doc-lbar-href{flex:1 0 100%;margin:2px 6px 4px}
.doc-lbar-phone .doc-lbar-btn{flex:1 1 0;flex-direction:column;gap:2px;height:auto;min-height:44px;font-size:11px}
.doc-page .ProseMirror[contenteditable="false"] a[href]{cursor:pointer}
.doc-note{background:var(--bg-dialog);border:1px solid var(--border);border-radius:var(--radius);padding:8px;width:280px;box-shadow:var(--shadow-window);display:flex;flex-direction:column;gap:6px;font-size:12px}
.doc-note textarea{width:100%;box-sizing:border-box;min-height:70px;background:var(--bg-window);color:var(--text);border:1px solid var(--border);border-radius:var(--radius-sm);font:inherit;padding:5px}
.doc-note-q{color:var(--text-dim);overflow-wrap:anywhere}
.doc-note-acts{display:flex;justify-content:flex-end;gap:6px}
.doc-window.doc-sheet .doc-strip{position:absolute;left:0;right:0;bottom:0;width:auto;max-height:60%;border-left:none;border-top:1px solid var(--border);border-radius:12px 12px 0 0;box-shadow:var(--shadow-window);z-index:3}
.doc-window.doc-phone .doc-bar{height:44px;gap:4px}
.doc-window.doc-phone .doc-tb{min-width:36px;height:36px}
.doc-window.doc-phone .doc-tb-icon{width:36px}
.doc-window.doc-phone .doc-status{height:42px}
.doc-window.doc-phone .doc-pill,.doc-window.doc-phone .doc-save-btn{height:36px}
.doc-window.doc-phone button:not(.doc-grip){min-height:36px}
.doc-phone .doc-cmt{padding-right:80px}
.doc-phone .doc-cmt-acts button{min-width:36px}
.doc-window.doc-phone .doc-page{padding:18px 12px 80px}
.doc-window.doc-phone .doc-page .ProseMirror h1{font-size:23px}
.doc-window.doc-phone .doc-page .ProseMirror h2{font-size:18px}
`;

/** An icons.js glyph (a trusted constant) as nodes — the window still writes no HTML strings. */
const glyph = (svg) => document.importNode(new DOMParser().parseFromString(svg, 'text/html').body.firstElementChild, true); // the HTML parser: an xmlns-less <svg> lands in the SVG namespace (XML parsing would not draw it)
const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const q = (host, path) => { const u = new URLSearchParams(); if (host) u.set('host', host); u.set('path', path); return u.toString(); };
/** A reading fragment's tables in their wrapper (they scroll on screen; in print a wide one steps its type down by its columns). */
const wrapTables = (d) => { for (const tb of d.querySelectorAll('table')) { const w = d.createElement('div'); w.className = 'tableWrapper'; const band = colsBand(tb.rows[0] ? tb.rows[0].cells.length : 0); if (band) w.dataset.cols = band; tb.replaceWith(w); w.appendChild(tb); } };

/** THE SELECTION AFFORDANCE (userW inc-muxrol54-uv2d, lane doc-comment-dismiss — the Add-comment button outlived its
 *  selection: offerComment returned early on an empty selection and the house closer had the pane as its exclusion, so a
 *  click elsewhere in the text never removed it). The popover lives exactly as long as its selection: ONE at a time,
 *  keyed to the (from, to) that made it. `sync(sel)` drops it the moment the selection is empty or changes; `sync(sel,
 *  true)` (the settled offer) opens one for a NEW selection through `open(sel)` (returns the popover, or null); `dismiss()`
 *  (the editor's blur, the pane's scroll, the window's close, the button itself) drops it keeping the key — and so does
 *  the house (an outside press, Esc): a selection whose popover was dismissed is not offered again until it changes. */
export function commentOffer(open) {
  let pop = null, key = '';
  const dismiss = () => { if (pop) { pop._closeCtl?.abort(); pop.remove(); pop = null; } };
  return {
    sync(sel, settled = false) {
      const k = sel ? sel.from + '-' + sel.to : '';
      if (k !== key) { dismiss(); key = ''; }
      if (!settled || !sel || key) return;
      key = k; pop = open(sel) || null;
      // the house closer's exclusion is emptied: createPopover's anchor (the pane) excluded every press in the text, so a
      // click elsewhere in the document was never an outside press — any press but the popover's own is outside now
      if (pop?._closeExclude) pop._closeExclude.length = 0;
    },
    dismiss,
    get pop() { return pop && pop.isConnected ? pop : null; },
  };
}

export function mountDocWindow({ root, winInfo, host, path, name, from, signal, deps, attended = false }) {
  let pressedFirst = !!attended;   // B-23e5's remainder: opened by a person's press — its FIRST read carries the mark, once
  const { t, showToast, fetchJson, createModalShell, showConfirmDialog, showInputDialog, createPopover, showContextMenu, uiScale, onFileChanged, sameFile, makeRaw, isPhone, createBarFold, icons: I, sanitizeHtml, copyText, Marked, saveDraft, loadDraft, getStateSync } = deps;
  if (!document.getElementById('doc-window-css')) { const st = mk('style'); st.id = 'doc-window-css'; st.textContent = CSS; document.head.appendChild(st); }
  let widthPref = 'fit'; try { widthPref = widthChoice(localStorage.getItem(WIDTH_KEY)); } catch { } // a DEVICE's choice
  const S = { width: widthPref, source: '', base: 0, mode: 'rich', verdict: null, dirty: false, kept: 0, confirmed: 0, busy: false, view: null, ed: null, loaded: null, raw: null, rawBefore: '', owner: null, from, sending: false, at: '', note: '', stripOpen: false };
  // THE STRIP'S RECORD IS THE SERVER'S (lane doc-comments-synced — owner 2026-10-12: eighteen comments "disappeared"; they
  // were in another computer's browser): the `drafts` SyncStore's `doc:<host>\u0001<path>` row through the composer's own
  // draft door (saveDraft / loadDraft / the StateSync listener), live on every client.
  const draftId = (host || '') + '\u0001' + path, draftKey = 'doc:' + draftId, oldKey = OLD_PREFIX + draftId;
  const sync = getStateSync ? getStateSync() : null;
  let comments = M.commentRows(loadDraft('doc', draftId));
  let writeT = 0;
  const writeNow = () => { clearTimeout(writeT); writeT = 0; saveDraft('doc', draftId, comments.length ? comments.slice() : ''); };
  // every change writes the record: coalesced within WRITE_MS; a send's emptying at once (`now`)
  const saveComments = (now = false) => { clearTimeout(writeT); writeT = 0; if (now) writeNow(); else writeT = setTimeout(writeNow, WRITE_MS); };
  // another client's change patches this strip in place (keyed rows; an open note box is its own popover, left alone);
  // a write of ours still pending is newer and wins — it goes out within WRITE_MS
  const onRecord = (v) => { if (writeT) return; comments = M.commentRows(v); renderStrip(); };
  sync?.on('drafts', draftKey, onRecord);
  const offLeaving = sync?.onLeaving?.(() => { if (writeT) writeNow(); });   // utils.js carryTyped, which goes before the next line
  window.addEventListener('pagehide', () => { if (writeT) writeNow(); }, { signal });
  signal.addEventListener('abort', () => { sync?.off('drafts', draftKey, onRecord); offLeaving?.(); if (writeT) writeNow(); });
  /** THE ONE-TIME MIGRATION, per browser per document: the store's snapshot first (a store still loading is never taken
   *  for an empty one), then this browser's old rows folded in (M.mergeComments — the server's first, local-only ids
   *  appended: a stale copy can only add) and written; the old key removed (rows past the cap wait there for room). */
  async function adoptRecord() {
    if (!sync || !(await sync.init('drafts')) || signal.aborted) return;
    const server = M.commentRows(loadDraft('doc', draftId));
    comments = writeT ? M.mergeComments(server, comments) : server;
    let local = [];
    try { local = M.commentRows(JSON.parse(localStorage.getItem(oldKey) || '[]')); } catch { local = []; }
    if (local.length) {
      const merged = M.mergeComments(comments, local);
      if (JSON.stringify(merged) !== JSON.stringify(comments)) { comments = merged; saveComments(true); }
      const left = local.filter((c) => !merged.some((m) => m.id === c.id));
      try { if (left.length) localStorage.setItem(oldKey, JSON.stringify(left)); else localStorage.removeItem(oldKey); } catch { }
    }
    renderStrip();
  }

  // ── THE BAR (design 020): ONE row, glyph groups [block style ▾] | B I </> | • 1. ☑ | table link image | raw, folded by
  //    priority into its ⋯ (src/lib/bar-fold.js — the house fold; 0 never folds, higher folds first); comments at the end ──
  const bar = mk('div', 'doc-bar'); bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', t('Formatting'));
  const BAR = []; // { el, key, priority, label, act } in bar order: the fold's items and the ⋯ menu's rows
  const tool = (key, icon, label, priority, act, cls = '') => {
    const b = mk('button', 'doc-tb doc-tb-icon' + (cls ? ' ' + cls : '')); b.type = 'button'; if (icon) b.appendChild(glyph(icon)); b.title = label; b.setAttribute('aria-label', label);
    b.dataset.key = key; b.dataset.prio = String(priority);
    b.addEventListener('mousedown', (e) => e.preventDefault(), { signal }); // the editor keeps its selection
    b.addEventListener('click', () => act(b), { signal });
    BAR.push({ el: b, key, priority, label, act }); bar.appendChild(b); return b;
  };
  const sep = (priority) => { const s = mk('span', 'doc-sep'); s.dataset.key = 'sep'; s.dataset.prio = String(priority); s.setAttribute('aria-hidden', 'true'); BAR.push({ el: s, key: 'sep' + priority, priority }); bar.appendChild(s); };
  const edit = (f) => () => { if (S.ed && S.mode === 'rich') f(S.ed.chain().focus()).run(); };
  const btnStyle = tool('style', '', t('Block style'), 0, (b) => styleMenu(b), 'doc-style-btn');
  btnStyle.classList.remove('doc-tb-icon'); btnStyle.setAttribute('aria-haspopup', 'menu');
  const styleWords = mk('span', 'doc-style-words', t('Paragraph')); btnStyle.append(styleWords, glyph(I.chevronDown));
  sep(1);
  const btnB = tool('bold', I.bold, t('Bold'), 1, edit((c) => c.toggleBold()));
  const btnI = tool('italic', I.italic, t('Italic'), 1, edit((c) => c.toggleItalic()));
  const btnCode = tool('code', I.code, t('Inline code'), 2, edit((c) => c.toggleCode()));
  sep(3);
  const btnUl = tool('ul', I.listUl, t('Bulleted list'), 3, edit((c) => c.toggleBulletList()));
  const btnOl = tool('ol', I.listOl, t('Numbered list'), 3, edit((c) => c.toggleOrderedList()));
  const btnTask = tool('task', I.task, t('Task list'), 3, edit((c) => c.toggleTaskList()), 'doc-task-btn');
  sep(4);
  tool('table', I.table, t('Table'), 4, edit((c) => c.insertTable({ rows: 3, cols: 2, withHeaderRow: true })), 'doc-table-btn');
  const btnLink = tool('link', I.link, t('Link'), 4, () => editLink());
  tool('image', I.image, t('Image'), 4, () => insertImage());
  sep(5);
  const btnRaw = tool('raw', I.raw, t('Edit the markdown source'), 5, () => toggleRaw(), 'doc-raw-btn'); btnRaw.setAttribute('aria-pressed', 'false');
  const more = mk('button', 'doc-tb doc-tb-icon doc-more bar-folded'); more.type = 'button'; more.appendChild(glyph(I.more)); more.title = t('Download, export, print'); more.setAttribute('aria-label', t('Download, export, print')); more.setAttribute('aria-haspopup', 'menu');
  const btnStrip = mk('button', 'doc-tb doc-strip-btn'); btnStrip.type = 'button'; btnStrip.dataset.key = 'comments'; btnStrip.dataset.prio = '0'; btnStrip.appendChild(glyph(I.chat)); btnStrip.setAttribute('aria-pressed', 'false');
  const stripN = mk('span', 'doc-strip-n'); btnStrip.appendChild(stripN);
  BAR.push({ el: btnStrip, key: 'comments', priority: 0 }); bar.appendChild(btnStrip);
  // the page width (doc-window-model): one glyph + the word of the CURRENT width; a press flips it; absent on a phone (always Fit)
  const widthWord = () => (S.width === 'fit' ? t('Fit width') : t('Comfortable'));
  const btnWidth = tool('width', I.fit, '', 5, () => setWidth(nextWidth(S.width)), 'doc-width-btn'); btnWidth.classList.remove('doc-tb-icon');
  const widthWords = mk('span', 'doc-width-words'); btnWidth.appendChild(widthWords);
  bar.appendChild(more);

  // ── THE STATUS STRIP: keyed chips patched in place — fidelity · conflict (its two acts inline) · comments · the save
  //    dot at the right; ABSENT while it has nothing to say ──
  const status = mk('div', 'doc-status'); status.setAttribute('role', 'status'); status.hidden = true;
  const chip = mk('span', 'doc-pill doc-chip'); chip.dataset.key = 'fidelity'; chip.hidden = true;
  const conflict = mk('span', 'doc-pill doc-conflict'); conflict.dataset.key = 'conflict'; conflict.hidden = true; conflict.setAttribute('role', 'alert');
  conflict.title = t('The agent changed this file while you were editing.');
  const btnReload = mk('button', 'doc-reload', t('Reload from disk')); btnReload.type = 'button'; btnReload.title = t('Reload (your edits go)');
  const btnKeep = mk('button', 'doc-keep', t('Keep editing')); btnKeep.type = 'button';
  conflict.append(mk('span', null, t('Changed on disk')), btnReload, mk('span', null, '·'), btnKeep);
  const cmtsChip = mk('button', 'doc-pill doc-cmts-chip'); cmtsChip.type = 'button'; cmtsChip.dataset.key = 'comments'; cmtsChip.hidden = true; cmtsChip.appendChild(glyph(I.chat));
  const cmtsWords = mk('span'); cmtsChip.appendChild(cmtsWords);
  const saveDot = mk('button', 'doc-save-btn'); saveDot.type = 'button'; saveDot.hidden = true; saveDot.dataset.state = 'clean'; saveDot.title = t('Save') + ' (Ctrl+S)';
  const stamp = mk('span', 'doc-stamp'); saveDot.appendChild(stamp);
  // B-23e5 r2299 A3: ONE standing line after a save that ended UNKNOWN — until the file is reloaded or the window closed
  const unknownLine = mk('span', 'doc-pill doc-unknown'); unknownLine.hidden = true; unknownLine.textContent = t('An earlier save of this file never replied — if it lands late it can replace newer text: reload to check');
  status.append(chip, conflict, cmtsChip, saveDot, unknownLine);
  const main = mk('div', 'doc-main');
  const pane = mk('div', 'doc-pane'); const page = mk('div', 'doc-page'); pane.appendChild(page);
  const rawPane = mk('div', 'doc-raw'); rawPane.hidden = true;
  const strip = mk('aside', 'doc-strip'); strip.setAttribute('aria-label', t('Comments')); strip.hidden = true;
  const stripHead = mk('div', 'doc-strip-head'); const list = mk('div', 'doc-strip-list'); const foot = mk('div', 'doc-strip-foot');
  const ownerLine = mk('div', 'doc-owner'); const btnSend = mk('button', 'doc-send', t('Send all'));
  foot.append(ownerLine, btnSend); strip.append(stripHead, list, foot);
  main.append(pane, rawPane, strip);
  root.append(bar, status, main);
  // the fold after the frame is in the root: its ruler lands there (after the bar), so the phone rules reach the clones
  const fold = createBarFold(bar, { more, moreAlways: () => true, signal, items: () => BAR.map(({ el, key, priority }) => ({ key, el, priority })) });
  more.addEventListener('mousedown', (e) => e.preventDefault(), { signal }); // a folded tool acts on the editor's selection
  more.addEventListener('click', (e) => {
    e.stopPropagation();
    const out = new Set(fold.folded());
    const rows = BAR.filter((x) => x.act && out.has(x.key) && x.el.style.display !== 'none').map((x) => ({ label: x.key === 'width' ? widthLabel() : x.label, action: () => x.act(more) }));
    const own = leaveRows();
    const r = more.getBoundingClientRect(); showContextMenu(r.left, r.bottom + 2, rows.length ? [...rows, { separator: true }, ...own] : own);
  }, { signal });
  // the comments strip is CLOSED until asked (the bar's comments button, the strip's chip, a new comment): on the right of
  // a wide window; a phone or a narrow pane (a split beside the chat) gets it as a bottom sheet
  const sheetMode = () => isPhone() || (root.clientWidth > 0 && root.clientWidth < SHEET_BELOW);
  const layout = () => { root.classList.toggle('doc-phone', isPhone()); root.classList.toggle('doc-sheet', sheetMode()); applyWidth(); };
  function applyWidth() {
    const rule = columnRule({ choice: S.width, phone: isPhone() });
    if (root.dataset.width !== rule.choice) root.dataset.width = rule.choice;
    btnWidth.dataset.width = S.width; if (widthWords.textContent !== widthWord()) widthWords.textContent = widthWord(); // (runs before `patch` exists)
    btnWidth.title = widthLabel(); btnWidth.setAttribute('aria-label', btnWidth.title);
    const off = isPhone() ? 'none' : ''; if (btnWidth.style.display !== off && S.mode === 'rich') { btnWidth.style.display = off; fold.schedule?.(); }
  }
  function widthLabel() { return S.width === 'fit' ? t('Page width: Fit width — press for Comfortable') : t('Page width: Comfortable — press for Fit width'); }
  function setWidth(w) {
    S.width = widthChoice(w);
    try { localStorage.setItem(WIDTH_KEY, S.width); } catch { }
    applyWidth(); placeGrips(gripCell); fold.schedule?.();
  }
  layout();
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(layout) : null;
  if (ro) ro.observe(root);
  const setStrip = (open) => { S.stripOpen = !!open; strip.hidden = !S.stripOpen; renderStatus(); };

  const hhmm = () => clockOf(Date.now());
  const patch = (el, text) => { if (el.textContent !== text) el.textContent = text; };
  /** The strip from the state — each chip shown / hidden / re-worded in place, the strip itself absent when all are. */
  function renderStatus() {
    cmtsChip.hidden = !comments.length;
    if (comments.length) patch(cmtsWords, t('{n} comments', { n: comments.length }));
    cmtsChip.setAttribute('aria-pressed', String(S.stripOpen)); btnStrip.setAttribute('aria-pressed', String(S.stripOpen));
    const state = S.dirty ? 'dirty' : S.note ? 'saved' : 'clean';
    saveDot.hidden = state === 'clean'; saveDot.dataset.state = state;
    patch(stamp, state === 'dirty' ? (S.at ? t('Unsaved · last {time}', { time: S.at }) : t('Unsaved')) + (S.direct || '') : state === 'saved' ? S.note : '');   // r6035 (e): the hub's once-a-machine note kept while typed meanwhile
    status.hidden = chip.hidden && conflict.hidden && cmtsChip.hidden && saveDot.hidden && unknownLine.hidden;
  }
  const say = (text) => { chip.textContent = text || ''; chip.hidden = !text; renderStatus(); };
  const showConflict = (on) => { conflict.hidden = !on; renderStatus(); };
  const setDirty = (d) => { if (S.dirty !== d) { S.dirty = d; renderStatus(); } };
  winInfo._editorDirty = () => S.dirty || !!(S.raw && S.raw.modified);
  const info = async () => { const r = await fetchJson('/api/file/info?' + q(host, path)); return r && !r.error && r.modified ? new Date(r.modified).getTime() || 0 : 0; };
  const read = async ({ pressed = false } = {}) => {
    const r = await fetchJson('/api/file/content?' + q(host, path), pressed ? { headers: ATTENDED_HEADERS } : undefined);
    if (!r || r.error) throw new Error((r && r.error) || t('the server did not answer'));
    return String(r.content || '');
  };

  // ── the rendered editor ──
  const imgView = (node) => { // a figure: the image (rounded) + its alt as the caption; a failed load keeps a dashed box
    const fig = mk('figure', 'doc-fig'), img = document.createElement('img');
    // r5721: THE one resolver (src/lib/md-images.js) FIRST — relative, parent folders, absolute, the tilde (its machine expands
    // it), a paired machine's drive (r5841 (1): safeImageSrc read «C:\…» as a scheme and refused it before the resolver saw it);
    // safeImageSrc keeps its own road, the remote / data: picture, as before; nothing to read ⇒ the dashed box at once. A
    // protocol-relative source (//host/x.png) stays the dashed box: the release read it here as a local path and showed the box,
    // and a picture on another origin is never newly fetched by this unit. ASKED AT THE OPEN, as at the release (主开发 r6013 /
    // r6016 — a hotfix fault): in an editor a picture asked only when a scroll brings it near arrives after a person has aimed
    // a click and pushes the text under it down (test-doc-window ③); the editor's Markdown PREVIEW keeps lazy (md-images).
    const raw = node.attrs.src, tg = raw ? mdImageTarget(raw, { filePath: path }) : { kind: 'none' };
    const kept = tg.kind === 'keep' ? safeImageSrc(raw) : null;
    // r5721 train small (主开发 r5948 (2)): THE DOC WINDOW SAYS WHY TOO — a picture not shown names its path and one reason in
    // its figure, the preview's own words (md-images mdImageWhy): at once for a source with nothing to read, else when it fails
    // (this machine's road asks the HEAD of its address; a paired machine's is not asked — its road streams the whole file)
    const say = (p, reason) => { let w = fig.querySelector('.doc-img-why'); if (!w) { w = mk('span', 'doc-img-why'); fig.appendChild(w); } w.textContent = t('Picture not shown: {path} — {why}', { path: p || '?', why: reason }); };
    if (tg.kind === 'local') img.src = mdImageUrl(tg.path, host); else if (kept && !kept.startsWith('//')) img.src = kept; else { fig.classList.add('doc-img-broken'); if (raw) say(raw, mdImageWhy(t, tg.kind === 'none' ? tg.why : 'read')); }
    img.addEventListener('error', () => {
      fig.classList.add('doc-img-broken');
      if (tg.kind !== 'local') { say(raw, mdImageWhy(t, 'read')); return; } // another origin: never asked again, here
      whyFailed(mdImageUrl(tg.path, host), host).then((w) => { if (fig.isConnected) say(tg.path, mdImageWhy(t, w.why, w.detail)); });
    }, { signal });
    img.alt = node.attrs.alt || ''; if (node.attrs.title) img.title = node.attrs.title;
    fig.appendChild(img); if (node.attrs.alt) fig.appendChild(mk('figcaption', null, node.attrs.alt));
    return { dom: fig, ignoreMutation: () => true };
  };
  // A RAW BLOCK READS AS A DOCUMENT (lane doc-raw-blocks, 2.369.246 — owner 2026-10-09 "这个会莫名其妙变成源码的问题还没修复":
  // a table the wheel carried as written showed its SOURCE): the block is drawn through the house renderer + THE one
  // sanitizer (rawReading = readingHtml, the Print render; tables wrapped, images beside the file resolved), read-only —
  // an atom: arrows step over it, a click selects it. Its chip is the ONE way into the source: a press opens it IN PLACE
  // (a textarea the block's size); Esc / Finish / leaving writes attrs.source back (a save changes that block's lines only),
  // Ctrl+S saves. A block that reads as nothing (a comment, a lone closing tag) shows its source and the chip says so.
  const rawView = (node, view, getPos) => {
    const dom = mk('div', 'doc-rawblock'), head = mk('button', 'doc-raw-head'), body = mk('div', 'doc-raw-read');
    dom.setAttribute('data-raw-block', ''); dom.contentEditable = 'false'; head.type = 'button'; dom.append(head, body);
    let cur = node, ta = null;
    const draw = () => {
      const r = rawReading(cur.attrs.source || '', { Marked, sanitize: sanitizeHtml });
      // the chip says WHAT it is (lane doc-table-native, 2.369.267 — the owner read "原样保留，点此改源码" as "shown as source")
      const kind = t(RAW_KIND_WORD[r.kind] || RAW_KIND_WORD.markdown);
      dom.dataset.rendered = r.rendered ? '1' : '0';
      head.textContent = r.rendered ? t('{kind} · shown as its content · edit source', { kind }) : t('{kind} · cannot be shown, source below · edit', { kind });
      if (!r.rendered) { body.className = 'doc-raw-src'; body.textContent = cur.attrs.source || ''; return; }
      const d = new DOMParser().parseFromString('<!doctype html><body>' + r.html + '</body>', 'text/html'); // an inert document: nothing in it runs
      wrapTables(d);
      for (const img of d.querySelectorAll('img[src], img[data-md-src]')) { const p = localImagePath(imgSource(img), path); img.removeAttribute('data-md-src'); if (p) img.setAttribute('src', mdImageUrl(p, host)); } // r5841 / r5882: a local picture's source the one sanitizer set aside (asked at the open, r6016)
      body.className = 'doc-raw-read'; body.replaceChildren(...[...d.body.childNodes].map((n) => document.adoptNode(n)));
    };
    const commit = () => {
      if (!ta) return;
      const v = ta.value.replace(/\s+$/, ''), pos = getPos(); ta = null; dom.classList.remove('doc-raw-editing');
      if (typeof pos !== 'number' || v === (cur.attrs.source || '')) { draw(); return; }
      const tr = view.state.tr;
      if (v.trim()) tr.setNodeMarkup(pos, null, { ...cur.attrs, source: v }); else tr.delete(pos, pos + cur.nodeSize); // emptied ⇒ the block goes
      view.dispatch(tr.setMeta('preventAutolink', true)); // a block's source is no typing in the text: autolink (doc-markdown SafeLink) stays out
    };
    const open = () => {
      if (ta || !view.editable) return;
      const h = Math.max(60, Math.round(body.getBoundingClientRect().height));
      ta = mk('textarea', 'doc-raw-edit'); ta.value = cur.attrs.source || ''; ta.spellcheck = false; ta.setAttribute('aria-label', t('Source of this block'));
      const done = mk('button', 'doc-raw-done', t('Finish')); done.type = 'button';
      done.addEventListener('mousedown', (e) => e.preventDefault(), { signal }); // the textarea keeps the focus until the click writes it back
      done.addEventListener('click', () => commit(), { signal });
      const fit = () => { ta.style.height = 'auto'; ta.style.height = Math.max(h, ta.scrollHeight + 2) + 'px'; };
      ta.addEventListener('input', fit, { signal });
      let told = false; // a selection in the open box is not commentable until Finish — said once per opening (a toast, not silence)
      ta.addEventListener('select', () => { if (!told && ta.selectionEnd > ta.selectionStart) { told = true; showToast(t('Press Finish first — a block whose source is open cannot be commented'), { type: 'info' }); } }, { signal });
      ta.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); commit(); view.focus(); }
        else if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 's') { e.preventDefault(); e.stopPropagation(); commit(); save(); }
      }, { signal });
      personInput(ta, PROSE);   // B-b589 (r6188: a doc's raw source is prose): the «not a sign-in» marks; leaving the box writes only what a person put there (Finish is a press)
      ta.addEventListener('blur', () => { setTimeout(() => { if (ta && document.activeElement !== ta && personPut(ta)) commit(); }, 0); }, { signal });
      body.className = 'doc-raw-editor'; body.replaceChildren(ta, done); dom.classList.add('doc-raw-editing');
      fit(); ta.focus();
    };
    head.addEventListener('mousedown', (e) => e.preventDefault(), { signal }); // a press while the box is open must not blur it first (that commit + this click would reopen it)
    head.addEventListener('click', () => (ta ? commit() : open()), { signal });
    draw();
    return {
      dom,
      update: (n) => { if (n.type !== cur.type) return false; const same = n.attrs.source === cur.attrs.source; cur = n; if (!ta && !same) draw(); return true; },
      selectNode: () => dom.classList.add('ProseMirror-selectednode'),
      deselectNode: () => dom.classList.remove('ProseMirror-selectednode'),
      stopEvent: (e) => !!(e.target && e.target.closest && e.target.closest('.doc-raw-head, .doc-raw-editor')), // the chip + the source box are ours, not the editor's
      ignoreMutation: () => true,
      destroy: () => { ta = null; },
    };
  };
  // A RAW BLOCK IS COMMENTABLE (lane doc-comment-raw-block, 2.369.258 — owner 2026-10-12 "这个html部分无法批注"): a click
  // on it (a NodeSelection) quotes the block; a DOM selection inside its body (the reading or the source box — an atom:
  // the editor owns neither) quotes the selected text. rawCommentAnchor (doc-window-model) decides; a selection with an
  // end outside the block is the editor's TEXT rule's. The popover, the note box and the strip are the text comment's.
  let lineMemo = { doc: null, loaded: null, m: new Map() }; // a block's SOURCE line per (document, load) — a drag asks on every selectionchange
  const blockLine = (view, pos) => {
    if (lineMemo.doc !== view.state.doc || lineMemo.loaded !== S.loaded) lineMemo = { doc: view.state.doc, loaded: S.loaded, m: new Map() };
    if (!lineMemo.m.has(pos)) { let line = 0; try { line = sourceLine(S.loaded, current(), pos + 1); } catch { line = 0; } lineMemo.m.set(pos, line); } // + 1: a position INSIDE the block (at its start = the block before)
    return lineMemo.m.get(pos);
  };
  const rawInfo = (view, el) => {
    let hit = null;
    view.state.doc.descendants((n, pos) => { if (hit) return false; if (n.type.name === 'rawBlock' && view.nodeDOM(pos) === el) hit = { pos, source: n.attrs.source || '' }; return !n.isTextblock; });
    if (!hit) return null;
    return { ...hit, line: blockLine(view, hit.pos), editing: el.classList.contains('doc-raw-editing') };
  };
  const rawOf = (view, n) => { const e = n && (n.nodeType === 1 ? n : n.parentElement), b = e && e.closest('[data-raw-block]'); return b && view.dom.contains(b) ? b : null; };
  const rawSel = (view) => { // a non-collapsed DOM selection with an end in a raw block ⇒ its anchor | { refused } | null (not ours)
    const ds = document.getSelection();
    if (!ds || !ds.rangeCount || ds.isCollapsed) return null;
    const ea = rawOf(view, ds.anchorNode), eb = rawOf(view, ds.focusNode);
    if (!ea && !eb) return null;
    const rg = ds.getRangeAt(0), a = ea && rawInfo(view, ea), b = eb === ea ? a : eb && rawInfo(view, eb), text = ds.toString();
    const body = ea && ea.querySelector('.doc-raw-src, .doc-raw-read'); let at = -1;
    if (body && body.contains(rg.startContainer)) { const pre = document.createRange(); pre.setStart(body, 0); pre.setEnd(rg.startContainer, rg.startOffset); at = pre.toString().length; }
    const r = rawCommentAnchor({ dom: { a, b, text, offset: body && body.classList.contains('doc-raw-src') ? at : -1 } });
    if (r.refused) return r.refused === 'text' ? null : r;
    const box = rg.getBoundingClientRect();
    return { from: r.raw.pos, to: 'r' + at + '+' + text.length, view, ...r, at: { left: box.right, bottom: box.bottom } };
  };
  const rawNodeSel = (view, s) => { // a click on a raw block (its NodeSelection) ⇒ the block's anchor, the popover under its first line
    const el = view.nodeDOM(s.from), r = el ? rawCommentAnchor({ node: rawInfo(view, el) }) : { refused: 'text' };
    if (r.refused) return null;
    const box = el.getBoundingClientRect(), head = el.querySelector('.doc-raw-head'), hb = head ? head.getBoundingClientRect() : box;
    return { from: s.from, to: s.to, view, ...r, at: { left: Math.max(box.left, box.right - 150), bottom: Math.min(box.bottom, hb.bottom + 24) } }; // inside the block's right edge
  };
  let selTimer = 0;
  // the selection the comment popover is keyed to: null = none (empty, the editor unfocused, Raw). Every update syncs AT
  // ONCE (a collapsed or changed selection drops the popover now); the offer waits for the selection to settle (250 ms)
  const offer = commentOffer((sel) => offerComment(sel));
  const selNow = (view) => { const d = S.mode === 'rich' ? rawSel(view) : null; if (d) return d.refused ? null : d; const s = view.state.selection; return s.empty || !view.hasFocus() || S.mode !== 'rich' ? null : s instanceof NodeSelection && s.node.type.name === 'rawBlock' ? rawNodeSel(view, s) : { from: s.from, to: s.to, view }; };
  const resync = (view) => { offer.sync(selNow(view)); clearTimeout(selTimer); selTimer = setTimeout(() => offer.sync(selNow(view), true), 250); };
  // the editor never sees a selection inside an atom (its node view ignores it): the document's selectionchange does —
  // only one with an end in a raw block of THIS editor, or the one that ends such an offer
  let rawLast = false;
  document.addEventListener('selectionchange', () => {
    const v = S.view, ds = document.getSelection(); if (!v || !ds) return;
    const ours = !!(rawOf(v, ds.anchorNode) || rawOf(v, ds.focusNode));
    if (ours || rawLast) { rawLast = ours; resync(v); }
  }, { signal });
  const selPlugin = new Plugin({
    view: () => ({ update: (view) => { resync(view); linkBar.show(caretLink(view)); } }),
    props: { handleDOMEvents: { blur: () => { clearTimeout(selTimer); offer.dismiss(); return false; } } },
  });
  // node decorations (UI only — the document is untouched): a code block's fence language → `data-lang` (its chip) — a raw
  // block's head is its node view's chip (rawView); recomputed only when the document changes
  const decorate = (doc) => {
    const out = [];
    doc.descendants((n, pos) => {
      if (n.type.name === 'codeBlock' && n.attrs.language) out.push(Decoration.node(pos, pos + n.nodeSize, { 'data-lang': String(n.attrs.language) }));
      return !n.isTextblock;
    });
    return DecorationSet.create(doc, out);
  };
  const decoPlugin = new Plugin({ state: { init: (_c, st) => decorate(st.doc), apply: (tr, old) => (tr.docChanged ? decorate(tr.doc) : old) }, props: { decorations(st) { return this.getState(st); } } });
  const DocUi = Extension.create({ name: 'docUi', addKeyboardShortcuts: () => ({ 'Mod-s': () => { save(); return true; }, 'Mod-k': () => { if (!S.view || !S.view.editable) return false; editLink(); return true; } }), addProseMirrorPlugins: () => [selPlugin, decoPlugin] });
  const uiExtensions = extensions.map((e) => (e.name === 'image' ? e.extend({ addNodeView: () => ({ node }) => imgView(node) })
    : e.name === 'rawBlock' ? e.extend({ addNodeView: () => ({ node, view, getPos }) => rawView(node, view, getPos) }) : e)).concat(DocUi);
  const inTable = () => !!(S.ed && S.ed.isActive('table'));
  const PRESSED = [[btnB, 'bold'], [btnI, 'italic'], [btnCode, 'code'], [btnUl, 'bulletList'], [btnOl, 'orderedList'], [btnTask, 'taskList'], [btnLink, 'link']];
  /** The block-style menu (the house context menu: data-popover, Esc closes it): the current one first-checked. */
  const STYLES = () => [
    { label: t('Paragraph'), on: () => !S.ed.isActive('heading') && !S.ed.isActive('blockquote') && !S.ed.isActive('codeBlock'), act: (c) => (S.ed.isActive('blockquote') ? c.setParagraph().lift('blockquote') : c.setParagraph()) },
    { label: t('Heading 1'), on: () => S.ed.isActive('heading', { level: 1 }), act: (c) => c.setHeading({ level: 1 }) },
    { label: t('Heading 2'), on: () => S.ed.isActive('heading', { level: 2 }), act: (c) => c.setHeading({ level: 2 }) },
    { label: t('Heading 3'), on: () => S.ed.isActive('heading', { level: 3 }), act: (c) => c.setHeading({ level: 3 }) },
    { label: t('Quote'), on: () => S.ed.isActive('blockquote') && !S.ed.isActive('heading'), act: (c) => c.toggleBlockquote() },
    { label: t('Code block'), on: () => S.ed.isActive('codeBlock'), act: (c) => c.toggleCodeBlock() },
  ];
  function styleMenu(b) {
    if (!S.ed || S.mode !== 'rich') return;
    const r = b.getBoundingClientRect();
    showContextMenu(r.left, r.bottom + 2, STYLES().map((x) => ({ label: (x.on() ? '✓ ' : '') + x.label, action: () => { if (S.ed) x.act(S.ed.chain().focus()).run(); } })));
  }
  const refreshBar = () => {
    if (!S.ed) return;
    for (const [b, name] of PRESSED) { const on = String(S.ed.isActive(name)); if (b.getAttribute('aria-pressed') !== on) b.setAttribute('aria-pressed', on); }
    const cur = STYLES().slice(1).find((x) => x.on());
    patch(styleWords, cur ? cur.label : t('Paragraph'));
    placeGrips(hoverCell || selCell());
  };
  /** The current document in the model's schema (the editor's own schema carries the window's node views). */
  const current = () => schema.nodeFromJSON(S.ed.getJSON());
  const ensureView = (json) => {
    if (S.ed) return S.ed;
    S.ed = new Editor({
      element: page, extensions: uiExtensions, content: json,
      // data-own-mod-k: Ctrl/Cmd+K in the text is the editor's Link (session-palette's capture listener steps aside)
      editorProps: { attributes: { 'data-own-mod-k': '' }, handleDOMEvents: {
        // a link never navigates the app: Ctrl/Cmd+click opens it at once; an editor that cannot edit has no caret to protect ⇒ a
        // plain click opens it; else the caret lands and its bar shows (a click re-shows a bar the house closed — Esc, a press outside)
        click: (v, e) => { const a = e.target.closest && e.target.closest('a[href]'); if (!a) return false; e.preventDefault(); if (e.ctrlKey || e.metaKey || !v.editable) openHref(a.getAttribute('href')); else linkBar.show(linkAtDom(a), true); return false; },
        contextmenu: (_v, e) => { if (!inTable()) return false; e.preventDefault(); tableMenu(e.clientX, e.clientY); return true; },
        blur: () => { linkBar.blurred(); return false; }, // the caret's link bar goes with the focus (a hover's stays)
      } },
    });
    S.view = S.ed.view;
    S.ed.on('transaction', ({ transaction: tr }) => { if (tr.docChanged && !tr.getMeta('doc-repaint')) setDirty(true); refreshBar(); });
    return S.ed;
  };
  /** Show a source in the rendered view: its blocks loaded (doc-markdown `loadDoc`), a fresh editor on first paint,
   *  else ONE replace (ProseMirror keeps every unchanged DOM node — the keyed in-place repaint) with the scroll kept. */
  const paint = (src) => {
    S.loaded = loadDoc(src);
    const json = S.loaded.doc.toJSON();
    if (!S.ed) { ensureView(json); return; }
    const top = pane.scrollTop;
    const doc = S.ed.schema.nodeFromJSON(json);
    S.view.dispatch(S.view.state.tr.replaceWith(0, S.view.state.doc.content.size, doc.content).setMeta('doc-repaint', true).setMeta('addToHistory', false).setMeta('preventAutolink', true)); // the disk's words, never linked by the editor
    pane.scrollTop = top;
  };
  // ── tables + task lists: the toolbar, the house context menu (right-click in a table) and the ⋯ beside them ──
  const run = () => S.ed.chain().focus();
  function alignColumn(align) {
    const st = S.view.state, $p = st.selection.$from;
    let d = $p.depth; while (d > 0 && !/^table(Cell|Header)$/.test($p.node(d).type.name)) d--;
    if (!d) return;
    const col = $p.index(d - 1), table = $p.node(d - 2), start = $p.start(d - 2), tr = st.tr;
    let pos = start;
    table.forEach((row) => { let cpos = pos + 1; row.forEach((cell, _o, i) => { if (i === col) tr.setNodeMarkup(cpos, null, { ...cell.attrs, align }); cpos += cell.nodeSize; }); pos += row.nodeSize; });
    S.view.dispatch(tr.setMeta('preventAutolink', true)); // an alignment is no typing: a cell's bare URL stays text
  }
  function tableMenu(x, y) {
    showContextMenu(x, y, [
      { label: t('Insert row above'), action: () => run().addRowBefore().run() },
      { label: t('Insert row below'), action: () => run().addRowAfter().run() },
      { label: t('Insert column left'), action: () => run().addColumnBefore().run() },
      { label: t('Insert column right'), action: () => run().addColumnAfter().run() },
      { separator: true },
      { label: t('Align left'), action: () => alignColumn('left') },
      { label: t('Align center'), action: () => alignColumn('center') },
      { label: t('Align right'), action: () => alignColumn('right') },
      { separator: true },
      { label: t('Delete row'), action: () => run().deleteRow().run() },
      { label: t('Delete column'), action: () => run().deleteColumn().run() },
      { label: t('Delete table'), action: () => run().deleteTable().run() },
    ]);
  }
  // THE GRIPS: the hovered cell's row (a grip on the table's left edge) and column (a ⋯ on its top edge) — or, with no
  // pointer (touch), the selection's cell — each opening the SAME table menu with the selection moved into that cell
  const grip = (cls, icon, label) => { const b = mk('button', 'doc-grip ' + cls); b.type = 'button'; b.appendChild(glyph(icon)); b.title = label; b.setAttribute('aria-label', label); b.hidden = true; b.contentEditable = 'false'; page.appendChild(b); return b; };
  const gripRow = grip('doc-grip-row', I.grip, t('Row actions')), gripCol = grip('doc-grip-col', I.more, t('Column actions'));
  let hoverCell = null, gripCell = null;
  const selCell = () => {
    if (!S.view || !inTable()) return null;
    try { const { node } = S.view.domAtPos(S.view.state.selection.from); const el = node.nodeType === 1 ? node : node.parentElement; return el && el.closest ? el.closest('td, th') : null; } catch { return null; }
  };
  function placeGrips(cell) {
    if (!cell || !cell.isConnected || S.mode !== 'rich') { gripRow.hidden = true; gripCol.hidden = true; gripCell = null; return; }
    gripCell = cell;
    const Z = uiScale() || 1, pr = page.getBoundingClientRect(), cr = cell.getBoundingClientRect(), row = cell.parentElement.getBoundingClientRect();
    const tb = cell.closest('table').getBoundingClientRect(), wr = (cell.closest('.tableWrapper') || cell.closest('table')).getBoundingClientRect();
    const mid = Math.min(Math.max(cr.left + cr.width / 2, wr.left + 12), wr.right - 12);
    gripRow.style.left = ((Math.max(tb.left, wr.left) - pr.left) / Z - 7) + 'px'; gripRow.style.top = ((row.top + row.height / 2 - pr.top) / Z - 9) + 'px';
    gripCol.style.left = ((mid - pr.left) / Z - 10) + 'px'; gripCol.style.top = ((tb.top - pr.top) / Z - 7) + 'px';
    gripRow.hidden = false; gripCol.hidden = false;
  }
  pane.addEventListener('mousemove', (e) => {
    const el = e.target && e.target.closest ? e.target : null;
    if (!el || el.closest('.doc-grip')) return;
    hoverCell = el.closest('.ProseMirror td, .ProseMirror th');
    if ((hoverCell || selCell()) !== gripCell) placeGrips(hoverCell || selCell());
  }, { signal });
  pane.addEventListener('mouseleave', () => { hoverCell = null; placeGrips(selCell()); }, { signal });
  for (const g of [gripRow, gripCol]) {
    g.addEventListener('mousedown', (e) => e.preventDefault(), { signal });
    g.addEventListener('click', () => {
      const cell = gripCell; if (!cell || !S.ed) return;
      try { S.ed.chain().focus().setTextSelection(S.view.posAtDOM(cell.querySelector('p') || cell, 0)).run(); } catch { }
      const r = g.getBoundingClientRect(); tableMenu(r.left, r.bottom + 2);
    }, { signal });
  }
  // ── A LINK OPENS AND EDITS (lane doc-link-bubble, 2.369.261 — owner 2026-10-12 "markdown富文本编辑器里url无法点击和编辑": a plain
  //    click on a link did nothing and the toolbar's Link REMOVED it). THE BAR: the caret on a link (a click, the arrows) or a
  //    hover ≥ 300 ms shows ONE bar keyed to that link (its range + address) — the caret moving inside it keeps it, leaving
  //    drops it; a bar the house closed (Esc, a press outside the page) stays closed for that link until a click on it. Its
  //    acts are linkBarModel's (doc-window-model); a phone gets a bottom row of the same acts, a tap shows it (no hover).
  /** The link at a position — the caret either side of it, or a selection inside it (to): { from, to, href, text, attrs } | null. */
  const linkAtPos = (st, pos, to = pos) => {
    const type = st.schema.marks.link; if (!type) return null;
    let r = null; try { r = getMarkRange(st.doc.resolve(pos), type); } catch { r = null; }
    if (!r || r.from > pos || r.to < to) return null;
    const m = ((st.doc.nodeAt(r.from) || {}).marks || []).find((x) => x.type === type);
    return m && m.attrs.href ? { from: r.from, to: r.to, href: String(m.attrs.href), text: st.doc.textBetween(r.from, r.to, ' '), attrs: { ...m.attrs } } : null;
  };
  const linkAtDom = (a) => { try { return S.view ? linkAtPos(S.view.state, S.view.posAtDOM(a, 0)) : null; } catch { return null; } };
  const caretLink = (view) => { const s = view.state.selection; return S.mode === 'rich' && s.empty && view.hasFocus() ? linkAtPos(view.state, s.from) : null; };
  const openHref = (href) => { const u = safeHref(href); if (u) window.open(u, '_blank', 'noopener'); };
  const linkBar = (() => {
    let bar = null, key = '', via = '', hoverEl = null, hoverT = 0, leaveT = 0;
    const keyOf = (l) => (l ? l.from + '-' + l.to + '\u0001' + l.href : '');
    const drop = () => { clearTimeout(leaveT); if (bar) { bar._closeCtl?.abort(); bar.remove(); bar = null; } };
    function open(l) {
      const m = S.view && linkBarModel(l, { editable: S.view.editable, judge: safeHref }); if (!m) return null;
      const phone = isPhone(), c = S.view.coordsAtPos(l.from);
      const p = createPopover(pane, 'doc-lbar' + (phone ? ' doc-lbar-phone' : ''), { position: 'cursor', x: c.left, y: c.bottom + 4 }); // the pane stays excluded: a press in the text moves the caret, which decides
      p.setAttribute('role', 'toolbar'); p.setAttribute('aria-label', t('Link'));
      const addr = mk('span', 'doc-lbar-href', m.shown); addr.title = m.href; if (!m.canOpen) addr.dataset.blocked = ''; // textContent: the address is never HTML
      p.appendChild(addr);
      const ACTS = {
        open: [I.external, t('Open link'), t('Open'), () => openHref(m.href)],
        edit: [I.pencil, t('Edit link'), t('Edit'), () => editLink(l)],
        copy: [I.copy, t('Copy link'), t('Copy'), () => copyText(m.href).then(() => showToast(t('Link copied'), { type: 'success' }))],
        remove: [I.unlink, t('Remove link'), t('Remove'), () => removeLink(l)],
      };
      for (const a of m.acts) {
        const [icon, label, word, act] = ACTS[a];
        const b = mk('button', 'doc-lbar-btn'); b.type = 'button'; b.dataset.act = a; b.title = label; b.setAttribute('aria-label', label);
        b.appendChild(glyph(icon)); if (phone) b.appendChild(mk('span', null, word));
        b.addEventListener('mousedown', (e) => e.preventDefault(), { signal }); // the editor keeps its caret
        b.addEventListener('click', () => act(), { signal });
        p.appendChild(b);
      }
      p.addEventListener('mouseenter', () => clearTimeout(leaveT), { signal });
      p.addEventListener('mouseleave', () => leave(), { signal });
      return p;
    }
    /** l = the link to show (null = none); force = a click / a hover on it (re-shows a bar the house closed). */
    function show(l, force = false, how = 'caret') {
      const k = keyOf(l);
      if (k !== key) { drop(); key = k; via = how; bar = l ? open(l) : null; return; }
      if (l && force && !(bar && bar.isConnected)) { via = how; bar = open(l); }
    }
    function leave() {
      clearTimeout(leaveT); if (via !== 'hover' || !bar) return;
      leaveT = setTimeout(() => { if (hoverEl || (bar && bar.matches(':hover'))) return; drop(); key = ''; show(S.view ? caretLink(S.view) : null); }, 300);
    }
    function hover(a) {
      if (a === hoverEl) return;
      hoverEl = a; clearTimeout(hoverT);
      if (!a) { leave(); return; }
      clearTimeout(leaveT);
      hoverT = setTimeout(() => { if (hoverEl === a) { const l = linkAtDom(a); if (l) show(l, true, 'hover'); } }, 300);
    }
    return { show, hover, drop, blurred: () => { if (via === 'caret') drop(); }, get bar() { return bar && bar.isConnected ? bar : null; } };
  })();
  pane.addEventListener('mouseover', (e) => { if (isPhone() || S.mode !== 'rich' || !S.view) return; const a = e.target.closest && e.target.closest('a[href]'); linkBar.hover(a && S.view.dom.contains(a) ? a : null); }, { signal });
  pane.addEventListener('mouseleave', () => linkBar.hover(null), { signal });
  /** The Link dialog (a FORM — lane dialog-yield r2: the document stays editable while it is open; editLink re-reads the
   *  document at the answer and names what changed): the address + the link's text, prefilled when editing; Enter applies,
   *  Esc (the shell's door: it asks when something was typed) / Cancel ⇒ null. r6: its subject is the LINK asked about — where
   *  it stands (`at`), its address, its text — never the document: a Link ask on a second link while the first one's form was
   *  open raised the first (its address shown) and Apply rewrote the FIRST link. Two links, two forms beside each other. */
  const linkDialog = (title, href, text, at) => new Promise((resolve) => {
    const sh = createModalShell({ id: 'doc-link-dialog', key: JSON.stringify([host, path, at, href, text]), beside: true, title, dialogClass: 'doc-link-dialog', onClose: () => resolve(null), escapeToClose: true, kind: 'form' });
    if (sh.raised) return;   // raised: the same subject's form, as it was
    const field = (label, value, placeholder) => { const w = mk('label', null, label), i = mk('input'); i.type = 'text'; i.value = value || ''; i.placeholder = placeholder; w.appendChild(i); sh.body.appendChild(w); return i; };
    const hrefIn = field(t('Link address'), href, 'https://'), textIn = field(t('Link text'), text, '');
    hrefIn.className = 'doc-link-href'; textIn.className = 'doc-link-text';
    const foot = mk('div', 'dialog-footer'), cancel = mk('button', 'btn-cancel', t('Cancel')), apply = mk('button', 'btn-create', t('Apply'));
    cancel.type = 'button'; apply.type = 'button'; foot.append(cancel, apply); sh.dialog.appendChild(foot);
    const done = (v) => { resolve(v); sh.close(); };
    const answer = () => done({ href: hrefIn.value, text: textIn.value });
    apply.addEventListener('click', answer, { signal });
    cancel.addEventListener('click', () => done(null), { signal });
    for (const i of [hrefIn, textIn]) i.addEventListener('keydown', (e) => { if (e.isComposing || e.keyCode === 229) return; if (e.key === 'Enter') { e.preventDefault(); answer(); } }, { signal });
    setTimeout(() => { hrefIn.focus(); hrefIn.select(); }, 0);
  });
  /** THE LINK DOOR — the toolbar's Link, Ctrl/Cmd+K and the bar's Edit: the caret on a link (or a selection inside one) ⇒ EDIT it
   *  (the address + its text, prefilled); a selection ⇒ link it; a bare caret ⇒ the address inserted as its own text. It never
   *  removes a link (the bar's Remove does). safeHref judges the address; a refusal is said. */
  async function editLink(on) {
    if (!S.ed || S.mode !== 'rich' || !S.view.editable) return;
    const st = S.view.state, { from, to } = st.selection;
    const link = on ? linkAtPos(st, on.from) : linkAtPos(st, from, to);
    const cur = link ? { link } : { from, to, text: from === to ? '' : st.doc.textBetween(from, to, ' ') };
    linkBar.drop();
    const ans = await linkDialog(link ? t('Edit link') : t('Link'), link ? link.href : '', link ? link.text : cur.text, link ? `${link.from}-${link.to}` : `${from}-${to}`);
    if (!ans || !S.ed || S.mode !== 'rich') return;
    // the document moved while the form was open (typed in, reloaded): the place it was asked for is gone — said, never applied elsewhere
    if (S.view.state.doc !== st.doc) { say(t('The document changed while the link was being edited — select the text and press Link again')); return; }
    const plan = linkPlan(cur, ans, safeHref);
    if (!plan) { S.ed.commands.focus(); return; }
    if (plan.refused) { say(t('Not a link this document can carry: {url}', { url: plan.refused })); return; }
    let c = S.ed.chain().focus();
    for (const [cmd, ...args] of plan.steps) c = c[cmd](...args);
    c.setMeta('preventAutolink', true).run();
  }
  function removeLink(l) {
    const at = S.ed && S.mode === 'rich' && linkAtPos(S.view.state, l.from); if (!at) return;
    linkBar.drop();
    S.ed.chain().focus().setTextSelection({ from: at.from, to: at.to }).unsetLink().setTextSelection(at.to).run(); // the words stay, the mark goes
  }
  // ── image: the house input dialog; only what the view may carry (safeImageSrc) ──
  async function insertImage() {
    if (!S.ed || S.mode !== 'rich') return;
    const src = ((await showInputDialog({ title: t('Image'), confirmText: t('Insert'), label: t('An image address, or a path beside this file'), placeholder: 'img/figure.png' })) || '').trim();
    if (!src || !S.ed) return;
    if (!safeImageSrc(src)) { say(t('Not an image this document can carry: {url}', { url: src })); return; }
    S.ed.chain().focus().setImage({ src, alt: '' }).run();
  }

  // ── LEAVING (doc-window-model): the file itself, ONE self-contained HTML (export + print), the clipboard ──
  const escH = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const row = (icon, label, action) => ({ label, labelHtml: '<span class="doc-menu-ico">' + (I[icon] || '') + '</span>' + escH(label), action });
  /** The ⋯ menu's own rows — the HTML ones only while a rendered view exists (no greyed rows: absent otherwise). No .docx: there is a reader, no writer. */
  function leaveRows() {
    const rich = S.mode === 'rich' && !!S.ed;
    return [
      row('download', t('Download .md'), () => { downloadMd(); }),
      ...(rich ? [row('external', t('Export HTML'), () => { exportHtml(); }), row('print', t('Print / Save as PDF'), () => { printDoc(); })] : []),
      { separator: true },
      row('copy', t('Copy as Markdown'), () => { copyText(sourceNow()).then(() => showToast(t('Copied as Markdown'), { type: 'success' })); }),
      ...(rich ? [row('code', t('Copy as HTML'), async () => { copyText(await exportBody()).then(() => showToast(t('Copied as HTML'), { type: 'success' })); })] : []),
    ];
  }
  const dirtyNow = () => S.dirty || !!(S.raw && S.raw.modified);
  /** The markdown as it stands now: Raw's buffer, the rich edits as a save would write them, else the disk's. */
  const sourceNow = () => {
    if (S.mode === 'raw' && S.raw?.editorView) return S.raw.editorView.state.doc.toString();
    if (S.dirty && S.ed) { const p = saveDoc(S.source, S.loaded, current()); if (p.ok) return p.text; }
    return S.source;
  };
  const saveAs = (href, fname) => { const a = mk('a'); a.href = href; a.download = fname; a.style.display = 'none'; document.body.appendChild(a); a.click(); a.remove(); };
  /** Download .md = the file on disk (the existing attachment route) — unsaved edits are saved first, or nothing downloads. */
  async function downloadMd() {
    if (dirtyNow()) {
      const ok = await showConfirmDialog({ title: t('Save and download?'), message: t('This document has unsaved edits: they are saved first, then the file downloads.'), confirmText: t('Save and download') });
      if (!ok || signal.aborted) return;
      if (S.mode === 'raw' && S.raw) await S.raw.save(); else await save();
      if (dirtyNow()) return; // the save did not land (its chip says why) — never a stale download
    }
    saveAs(downloadHref(host, path), name);
  }
  /** THE READING FRAGMENT: the markdown as it stands (sourceNow — unsaved edits included) through the house renderer + THE
   *  one sanitizer (readingHtml) — never the editor's DOM, so a raw block there is a heading / a list here; tables wrapped
   *  (they scroll on screen; in print a wide one steps its type down by its columns), images beside the file inlined. */
  async function exportBody() {
    const d = new DOMParser().parseFromString('<!doctype html><body>' + readingHtml(sourceNow(), { Marked, sanitize: sanitizeHtml }) + '</body>', 'text/html'); // an inert document: nothing in it runs
    wrapTables(d);
    for (const img of d.querySelectorAll('img[src], img[data-md-src]')) { // r5841 / r5882: a local picture's source the one sanitizer set aside
      const p = localImagePath(imgSource(img), path); img.removeAttribute('data-md-src'); if (!p) continue;
      try {
        const r = await fetch(mdImageUrl(p, host)); if (!r.ok) continue;
        const bl = await r.blob(); if (!/^image\//.test(bl.type)) continue;
        img.setAttribute('src', await new Promise((ok, no) => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result)); fr.onerror = no; fr.readAsDataURL(bl); }));
      } catch { /* kept as written */ }
    }
    return d.body.getHTML(); // the serializer of a detached document — the window's own view still gets no HTML string
  }
  async function buildExport(wide) {
    const body = await exportBody();
    const css = CSS.split('\n').filter((l) => l.startsWith('.doc-page .ProseMirror') && !/tableWrapper|:first-child/.test(l)).join('\n');
    const cs = getComputedStyle(root);
    const tokens = [...new Set((css + TABLE_CSS).match(/var\(--[\w-]+/g) || [])].map((v) => [v.slice(4), cs.getPropertyValue(v.slice(4))]);
    return exportDocument({ title: name, body, css, tokens, font: getComputedStyle(page).fontFamily, wide });
  }
  async function exportHtml() {
    const html = S.ed ? await buildExport(S.width === 'fit') : null;
    if (!html) { say(t('This document could not be exported')); return; }
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
    saveAs(url, exportName(name)); setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  // PRINT: the same document in a transient hidden frame (design-present's printAll pattern) — the browser's own dialog is
  // the PDF (Save as PDF); no server-side PDF. sandbox WITHOUT allow-scripts: nothing in the document runs, this window prints it
  let printFrame = null, printTimer = 0;
  const dropPrint = () => { clearTimeout(printTimer); if (printFrame) { printFrame.remove(); printFrame = null; } };
  signal.addEventListener('abort', dropPrint, { once: true });
  async function printDoc() {
    const html = S.ed ? await buildExport(true) : null;
    if (!html) { say(t('This document could not be exported')); return; }
    if (signal.aborted) return;
    dropPrint();
    const f = mk('iframe', 'doc-print-frame'); f.setAttribute('sandbox', 'allow-same-origin allow-modals'); f.setAttribute('aria-hidden', 'true'); f.tabIndex = -1;
    f.style.cssText = 'position:fixed;left:-10000px;top:0;width:794px;height:1123px;border:0';
    // print once the frame's fonts and images are decoded (≤ 5 s) — page 2+ is laid out from what is there
    f.addEventListener('load', async () => {
      const d = f.contentDocument;
      try { await Promise.race([Promise.all([d.fonts ? d.fonts.ready : null, ...[...d.images].map((im) => im.decode().catch(() => {}))]), new Promise((r) => { setTimeout(r, 5000); })]); } catch { /* print what is there */ }
      if (signal.aborted || printFrame !== f) return;
      try { f.contentWindow.focus(); f.contentWindow.print(); f.dataset.printed = '1'; } catch (e) { say(t('Could not print: {why}', { why: e.message })); }
    }, { once: true, signal });
    f.srcdoc = html; document.body.appendChild(f); printFrame = f; printTimer = setTimeout(dropPrint, 120000);
  }

  // ── modes ──
  // Raw: the formatting tools step out of the bar (display none = absent for the fold), Raw + comments stay
  const tools = (on) => { for (const x of BAR) if (x.key !== 'raw' && x.key !== 'comments') x.el.style.display = on && !(x.key === 'width' && isPhone()) ? '' : 'none'; };
  const showRich = () => { S.mode = 'rich'; pane.hidden = false; rawPane.hidden = true; btnRaw.setAttribute('aria-pressed', 'false'); tools(true); refreshBar(); };
  const showRaw = ({ pressed = false } = {}) => {
    S.mode = 'raw'; pane.hidden = true; rawPane.hidden = false; btnRaw.setAttribute('aria-pressed', 'true'); tools(false); showConflict(false); placeGrips(null);
    if (!S.raw) {
      S.raw = makeRaw(rawPane, { attended: pressed }); S.rawBefore = S.source;   // B-23e5's remainder: the Raw press's first read carries the mark
      const orig = S.raw.save.bind(S.raw);
      S.raw.save = async () => {
        await orig();
        if (S.raw.modified) return;
        const after = S.raw.editorView ? S.raw.editorView.state.doc.toString() : S.rawBefore;
        if (after !== S.rawBefore) { const before = S.rawBefore; S.rawBefore = after; S.source = after; S.base = await info(); noteEdit(before, after); }
      };
    }
  };
  // THE WHY (doc-model RAW_WHY — the same words, each a literal here for the dictionaries)
  const whyWords = () => ({ crlf: t('it uses Windows line endings (CRLF) — a rich save would rewrite every line ending'), too_big: t('it is larger than 1 MB — too large for the rich editor'), unparsed: t('the rich editor could not read it') });
  const fidelityWords = (v) => t('Editing raw — {why}', { why: (v && whyWords()[v.code]) || t('line {n}', { n: (v && v.line) || 0 }) });

  /** Read the disk and show it: lossless ⇒ the rendered view; else raw + the chip. */
  async function load({ first = false, pressed: byPress = false } = {}) {
    S.busy = true;
    try {
      // B-23e5's remainder: a PRESSED first read goes ALONE (one press, one worker) and its info after it; else the two in parallel
      const pressed = (first && pressedFirst) || byPress; pressedFirst = false;   // a press: the window opened by one, its Reload, the way back from Raw
      const [src, m] = pressed ? await (async () => { const a = await read({ pressed: true }); return [a, await info()]; })() : await Promise.all([read(), info()]);
      S.source = src; S.base = m; S.kept = 0; S.confirmed = 0; conflict.hidden = true; S.at = hhmm();
      S.verdict = docFidelity(src);
      if (!S.verdict.ok) { say(fidelityWords(S.verdict)); if (S.mode !== 'raw') showRaw(); else if (!first && S.raw && !S.raw.modified) S.raw.reloadFromDisk?.({ auto: true }); setDirty(false); }
      else { if (S.mode === 'rich' || first) { say(''); showRich(); paint(src); setDirty(false); } }
      renderStatus();
    } catch (e) {
      // NOT WRITTEN YET (lane door-healthy-chat — the naive studies' W4/C11: the agent's summary opened beside the chat at its
      // WRITE request, the permission still pending ⇒ «Could not read this document: ENOENT», and the window kept the error
      // after the file existed): a file that is not there yet is WAITED for — said, re-asked every 2 s (any host), opened
      // the moment it lands. Any other failure is said as before.
      if (first && isMissing(e)) { S.waiting = true; page.classList.add('doc-waiting'); page.textContent = t('Waiting for the file… it opens here as soon as it is written.'); armWait(); }
      else if (first) { page.textContent = t('Could not read this document: {why}', { why: e.message }); }
      else say(t('Could not read this document: {why}', { why: e.message }));
    } finally { S.busy = false; }
  }
  /** ENOENT and its words, as the file routes answer a missing path */
  function isMissing(e) { return /ENOENT|no such file|not found|does not exist/i.test(String((e && e.message) || '')); }
  let waitTimer = 0;
  function armWait() { if (!waitTimer) waitTimer = setInterval(() => { check(); }, POLL_MS); }
  /** the file landed: the wait ends and the document opens as a first load */
  async function endWait() {
    S.waiting = false; clearInterval(waitTimer); waitTimer = 0;
    page.classList.remove('doc-waiting'); page.textContent = '';
    await load({ first: true });
  }

  async function toggleRaw() {
    if (S.mode === 'rich') { if (S.dirty) { say(t('Save first — the raw editor opens the file as it is on disk')); return; } showRaw({ pressed: true }); return; }
    if (S.raw && S.raw.modified) { say(t('Save first — the raw editor has unsaved edits')); return; }
    const v = docFidelity(S.raw && S.raw.editorView ? S.raw.editorView.state.doc.toString() : S.source);
    if (!v.ok) { say(fidelityWords(v)); return; }
    showRich(); await load({ pressed: true });
  }

  // ── save + the edit note ──
  async function save() {
    if (S.saving) { say(stillSavingWords(String(path).split('/').pop() || path)); return; }   // r2221 LAW C (item 12): a press while its save is out sends nothing and says so
    if (S.mode !== 'rich' || !S.ed || S.busy) return;   // r2299 ★9: a load or a repaint in flight (S.busy) is not a save — the release's quiet return
    const patched = saveDoc(S.source, S.loaded, current()); // BLOCK PATCHING: only the blocks you changed are rewritten
    if (!patched.ok) { say(patched.code === 'lossy' ? t('This block would change on save (line {n}) — edit it in Raw', { n: patched.line }) : fidelityWords({ code: patched.code })); return; }
    const text = patched.text;
    const sentJson = JSON.stringify(S.ed.getJSON());   // r1733 (1): what the box held when the save went out
    S.busy = true; S.saving = true; let endTimer = null;   // r2299 ★9: the save's own flag (law C reads it, never load()'s)
    try {
      // B-23e5's remainder (r1442 (C)): the save's OWN check is the press's one try (marked); refused by the storage ⇒ the save ends here
      // with the words — never a write after it (one press, one try); the text stays in the editor, marked unsaved
      const chk = await fetch('/api/file/info?' + q(host, path), { headers: ATTENDED_HEADERS }).then(async (res) => ({ status: res.status, body: await res.json().catch(() => ({})) }), () => null);
      if (chk && chk.status === 503) throw new Error(chk.body && chk.body.error ? fsErrorText(chk.body) : t('the server did not answer'));
      const disk = chk && chk.body && !chk.body.error && chk.body.modified ? new Date(chk.body.modified).getTime() || 0 : 0;
      if (M.saveVerdict({ disk, base: S.base, confirmed: S.confirmed }) === 'ask') {
        const ok = await showConfirmDialog({ title: t('Overwrite the agent\'s newer version?'), message: t('The agent changed this file after you opened it. Saving replaces its version with yours.'), confirmText: t('Overwrite'), danger: true });
        if (!ok) return;
        S.confirmed = disk;
      }
      const ctl = new AbortController(); endTimer = setTimeout(() => ctl.abort(), 45000);   // r2221 (item 12): the page's last guard — the hub orders this file's writes (law A)
      const res = await fetch('/api/file/write', { method: 'POST', headers: { 'Content-Type': 'application/json', ...ATTENDED_HEADERS }, body: JSON.stringify({ path, content: text, host: host || undefined }), signal: ctl.signal }).catch(() => { throw Object.assign(new Error('no reply'), { name: 'AbortError' }); });   // r2411 (2): died in transit = no reply   // B-23e5: a person's save, marked
      const data = await res.json().catch(() => ({}));
      if ((!res.ok && !(data && typeof data.error === 'string')) || (data && data.code === 'write_unknown')) throw Object.assign(new Error('unknown'), { name: 'AbortError', incomplete: !!(data && data.params && data.params.incomplete) });   // r2411 (2): not the hub's own reply = no reply   // r2299 A1/A3: the hub could not know — said as unknown
      if (!res.ok || data.error) throw new Error(data.error ? fsErrorText(data) : `HTTP ${res.status}`);
      const before = S.source;
      S.source = text; S.loaded = loadDoc(text); S.base = await info(); S.kept = 0; S.confirmed = 0; conflict.hidden = true;
      S.direct = data && typeof data.inPlace === 'string' ? ' — ' + t('Saved straight into the file: that machine had no place for a temporary copy, so a connection that drops during a save can leave the file incomplete') : '';   // B-bcb8's save unit (r5900): a DIRECT write, as the hub says it (once a machine)
      S.at = hhmm(); S.note = t('Saved {time}', { time: S.at }) + S.direct; S.dirty = JSON.stringify(S.ed.getJSON()) !== sentJson; renderStatus();   // typed while it was out: still unsaved (a close asks)
      noteEdit(before, text);
    } catch (e) { S.direct = ''; if (e && e.name === 'AbortError') { unknownLine.hidden = false; renderStatus(); } if (e && e.name === 'AbortError' && e.incomplete) say(t('{name}: no reply — it may still have been saved, or the file there may be incomplete', { name: String(path).split('/').pop() || path })); else say(e && e.name === 'AbortError' ? t('{name}: no reply — it may still have been saved', { name: String(path).split('/').pop() || path }) : t('{name} is not saved — {why}. Your text is still here, unsaved: save again, or copy it to keep it elsewhere.', { name: String(path).split('/').pop() || path, why: e.message })); } finally { clearTimeout(endTimer); S.busy = false; S.saving = false; }   // B-23e5 (the save law): the text stays, the window stays, the words say where
  }
  saveDot.addEventListener('click', () => { if (S.dirty) save(); }, { signal });
  async function noteEdit(before, after) {
    if (before === after) return;
    const r = await fetchJson('/api/doc/edited', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ host, path, from: S.from, summary: M.editSummary(before, after) }) });
    if (r && r.ok) { S.note = t('Saved {time} — the chat sees your edit on its next turn', { time: S.at || hhmm() }) + (S.direct || ''); renderStatus(); }   // the direct write's words kept (B-bcb8's save unit)
  }

  // ── live: the 2 s watch + the relay + the conflict bar ──
  async function check() {
    if (S.waiting) { if (!S.busy && await info()) await endWait(); return; } // lane door-healthy-chat: waiting for the file to be written
    if (document.hidden || S.busy || S.mode !== 'rich' || !S.base) return;
    const disk = await info();
    const v = M.conflictVerdict({ disk, base: S.base, dirty: S.dirty, kept: S.kept });
    if (v === 'repaint') await load();
    else if (v === 'bar') showConflict(true);
  }
  btnReload.addEventListener('click', () => { if (S.saving) { say(stillSavingWords(String(path).split('/').pop() || path)); return; } unknownLine.hidden = true; setDirty(false); load({ pressed: true }); }, { signal });   // B-23e5: the Reload pressed; r2299: a save still out answers it first (law C); reloaded, the standing line goes (A3)
  btnKeep.addEventListener('click', async () => { S.kept = await info(); showConflict(false); }, { signal });
  const timer = host ? 0 : setInterval(check, POLL_MS);
  window.addEventListener('focus', check, { signal });
  onFileChanged((d) => { if (sameFile(d, { host: host || null, path })) check(); }, { signal });
  signal.addEventListener('abort', () => { clearInterval(timer); clearInterval(waitTimer); clearTimeout(selTimer); offer.dismiss(); linkBar.drop(); ro?.disconnect(); S.ed?.destroy(); });

  // ── comments ──
  pane.addEventListener('scroll', () => offer.dismiss(), { signal, passive: true }); // a fixed popover never follows the text
  pane.addEventListener('scroll', () => { if (!isPhone()) linkBar.drop(); }, { signal, passive: true }); // …nor the link bar (the phone's row sits at the bottom)
  function offerComment(sel) {
    const { from, to, view, raw } = sel; // raw: a raw block's anchor (rawCommentAnchor) — its quote, line and place come with it
    const quote = raw ? sel.quote : view.state.doc.textBetween(from, to, ' ', ' ').trim();
    if (!quote) return null;
    const c = raw ? sel.at : view.coordsAtPos(to);
    let line = raw ? sel.line : 0; if (!raw) try { line = sourceLine(S.loaded, current(), from); } catch { line = 0; } // the SOURCE line (PM state + the block map)
    const pop = createPopover(pane, 'doc-cpop', { position: 'cursor', x: c.left, y: c.bottom + 4 });
    const b = mk('button', 'doc-comment-btn', t('Add comment')); // its own words (lane artifacts-e2e): the shared 'Comment' is the Design window's 评论, this window says 批注 everywhere else
    b.addEventListener('mousedown', (e) => e.preventDefault());
    b.addEventListener('click', () => { offer.dismiss(); noteBox(quote, c, line, raw); });
    pop.appendChild(b);
    return pop;
  }
  function noteBox(quote, c, line, raw) {
    const box = mk('div', 'doc-note'); box.setAttribute('role', 'dialog');
    const qq = mk('div', 'doc-note-q', '“' + M.commentItem({ quote, note: '-' }).quote + '”');
    const ta = mk('textarea'); ta.placeholder = t('What should change?'); ta.maxLength = M.LIMITS.note;
    const acts = mk('div', 'doc-note-acts'); const cancel = mk('button', null, t('Cancel')); const add = mk('button', 'doc-note-add', t('Add'));
    acts.append(cancel, add); box.append(qq, voiceField(ta, attachDictation(ta)), acts);
    let close;
    if (isPhone()) {
      const sh = createModalShell({ id: 'doc-comment-sheet', key: JSON.stringify([host, path, line, quote]), beside: true,   // r6: the passage commented (its line, its words), never the document
        title: t('Add comment'), escapeToClose: true, dialogClass: 'doc-note-sheet', kind: 'form' });
      if (sh.raised) return;   // raised: the comment being written on this passage, as it was
      sh.body.appendChild(box); close = () => sh.close();
    }
    else { const p = createPopover(pane, 'doc-note-pop', { position: 'cursor', x: c.left, y: c.bottom + 4 }); p.appendChild(box); close = () => p.remove(); }
    cancel.addEventListener('click', () => close());
    add.addEventListener('click', () => {
      const note = ta.value.trim(); if (!note) { ta.focus(); return; }
      if (comments.length >= M.LIMITS.sendItems) { say(t('At most {n} comments — send these first', { n: M.LIMITS.sendItems })); return; }
      comments.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), quote: M.commentItem({ quote, note }).quote, ...(line ? { line } : {}), ...(raw ? { raw } : {}), note });
      saveComments(); renderStrip(); close(); setStrip(true);
    });
    setTimeout(() => ta.focus(), 0);
  }
  /** A raw-block comment's block, found again (rawCommentTarget — a reload, an edit above it): selected (a NodeSelection) and
   *  scrolled into view; a phone's sheet steps aside. Gone ⇒ said. */
  function showRawComment(c) {
    const v = S.view; if (!v || S.mode !== 'rich') return;
    const blocks = [];
    v.state.doc.descendants((n, pos) => { if (n.type.name === 'rawBlock') blocks.push({ pos, line: blockLine(v, pos), source: n.attrs.source || '' }); return !n.isTextblock; });
    const b = rawCommentTarget(blocks, c);
    if (!b) { say(t('That block is no longer in the document')); return; }
    if (sheetMode()) setStrip(false);
    v.dispatch(v.state.tr.setSelection(NodeSelection.create(v.state.doc, b.pos)));
    v.nodeDOM(b.pos)?.scrollIntoView({ block: 'center' });
  }
  function renderStrip() {
    stripHead.textContent = comments.length ? t('Comments ({n})', { n: comments.length }) : t('Comments');
    patch(stripN, comments.length ? String(comments.length) : ''); btnStrip.title = t('Comments ({n})', { n: comments.length }); btnStrip.setAttribute('aria-label', btnStrip.title);
    const keep = new Map([...list.children].map((el) => [el.dataset.key, el]));
    const want = comments.map((c) => {
      let el = keep.get(c.id);
      if (!el) {
        el = mk('div', 'doc-cmt'); el.dataset.key = c.id;
        if (c.raw) { el.classList.add('doc-cmt-raw'); el.appendChild(mk('div', 'doc-cmt-k', (c.line ? 'L' + c.line + ' · ' : '') + t(RAW_KIND_WORD[Object.hasOwn(RAW_KIND_WORD, c.raw.kind) ? c.raw.kind : 'markdown']))); }
        if (c.quote || (c.line && !c.raw)) el.appendChild(mk('div', 'doc-cmt-q', (c.line && !c.raw ? 'L' + c.line + ' ' : '') + (c.quote || '')));
        el.appendChild(mk('div', 'doc-cmt-n', c.note));
        const x = mk('button', 'doc-cmt-x', '×'); x.title = t('Remove'); x.setAttribute('aria-label', t('Remove'));
        x.addEventListener('click', (e) => { e.stopPropagation(); if (S.sending) return; comments = comments.filter((y) => y.id !== c.id); saveComments(); renderStrip(); });
        // lane doc-comments-ui: THIS row alone — ONE POST of one item; it leaves the strip, the others stay
        const one = mk('button', 'doc-cmt-send'); one.type = 'button'; one.title = t('Send this one'); one.setAttribute('aria-label', one.title); one.appendChild(glyph(I.send));
        one.addEventListener('click', (e) => { e.stopPropagation(); const row = comments.find((y) => y.id === c.id); if (row) send([row]); }, { signal });
        if (c.raw) el.addEventListener('click', () => showRawComment(c), { signal }); // its block: selected + scrolled into view
        const acts = mk('div', 'doc-cmt-acts'); acts.append(one, x); el.appendChild(acts);
      }
      return el;
    });
    for (const [k, el] of keep) if (!comments.some((c) => c.id === k)) el.remove();
    want.forEach((el, i) => { if (list.children[i] !== el) list.insertBefore(el, list.children[i] || null); });
    if (!comments.length && !list.querySelector('.doc-strip-empty')) list.appendChild(mk('div', 'doc-strip-empty', t('Select text in the document, then press Add comment.')));
    if (comments.length) list.querySelector('.doc-strip-empty')?.remove();
    btnSend.hidden = !comments.length; renderSend();
    // r3332: the owners list HELD (or torn) is said here — the hub's sentence in the reader's language — never «no conversation»
    ownerLine.textContent = S.owner ? '' : S.hold && S.hold.i18n && S.hold.i18n.key ? t(S.hold.i18n.key, S.hold.i18n.params || {}) : t('No conversation goes with this document — open it from a chat to comment');
    ownerLine.hidden = !!S.owner;
    renderStatus();
  }
  btnStrip.addEventListener('click', () => setStrip(!S.stripOpen), { signal });
  cmtsChip.addEventListener('click', () => setStrip(!S.stripOpen), { signal });
  /** Send all's label (the preview of the send's shape, or what is going while it is out) + the rows held still meanwhile. */
  function renderSend() {
    btnSend.textContent = sendAllLabel(t, S.sending ? { n: S.sendingN, sending: true } : { n: comments.length, plan: comments.length ? M.commentsBatches(path, comments) : null });
    btnSend.disabled = S.sending; strip.classList.toggle('doc-strip-busy', S.sending);
    for (const b of list.querySelectorAll('.doc-cmt-acts button')) b.disabled = S.sending;
  }
  btnSend.addEventListener('click', () => send(comments.slice()), { signal });
  /** ONE POST of `batch` (every row, or a row's ➤): what went out leaves the strip, said by `delivered` (sendWords). */
  async function send(batch) {
    if (S.sending || !batch.length) return;
    S.sending = true; S.sendingN = batch.length; renderSend(); // this send's rows — another client may add or remove one while it is out
    const drop = (rows) => { const gone = new Set(rows.map((c) => c.id)); comments = comments.filter((c) => !gone.has(c.id)); saveComments(true); renderStrip(); };
    const r = await fetchJson('/api/doc/comments', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ host, path, from: S.from, items: batch.map((c) => ({ quote: c.quote, ...(c.line ? { line: c.line } : {}), note: c.note })) }) });
    S.sending = false; S.sendingN = 0; renderSend();
    const w = sendWords(t, r, batch.length);
    if (r && r.ok) drop(batch);
    else if (r && (r.code === 'no_owner' || r.code === 'doc_owners_unread')) { S.owner = null; S.hold = r.i18n ? { code: r.code, i18n: r.i18n } : null; renderStrip(); }   // r3332: the hold keeps the notes here
    else if (w && w.kind === 'partial') drop(batch.slice(0, r.sent)); // part-way: what went out leaves the strip, the rest stays
    if (!w) return;
    say(w.words);
    if (r && r.ok) showToast(w.words, { type: w.kind === 'stashed' ? 'info' : 'success' });
  }
  async function resolveOwner() {
    const r = await fetchJson('/api/doc/owner?' + q(host, path) + (S.from ? '&from=' + encodeURIComponent(S.from) : ''));
    S.owner = r && r.owner ? r.owner : null; S.hold = r && !r.owner && r.hold ? r.hold : null; renderStrip();
  }
  winInfo._docAdopt = (sid) => { S.from = sid; if (winInfo._openSpec) winInfo._openSpec = { ...winInfo._openSpec, from: sid }; resolveOwner(); };
  winInfo._docClose = () => { clearInterval(timer); };

  renderStrip(); adoptRecord(); resolveOwner(); load({ first: true });
  return { save, load, state: S };
}
