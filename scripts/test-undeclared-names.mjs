#!/usr/bin/env node
// A NAME READ AND DECLARED NOWHERE IS RED (主开发 r11990 / r11999 (1), lane bl-ci, 2026-12-14). node --check does not see an identifier
// no scope declares: a rename that missed one use parses, loads, and throws (or makes a global) only on the road that reads it. This
// suite walks EVERY product file node runs or a page bundle carries — the TRACKED src/**/*.{js,cjs,mjs}, server.js and data/bin's node
// scripts (git ls-files, test-architecture §96: a build's untracked artifacts, the generated device bundle among them, are not read) — with
// acorn (a direct dependency, package.json), and resolves each identifier the code reads OR writes against the scopes that enclose it:
// parameters; var (per function), let / const / class / function (per block, a switch's cases one block), import and catch bindings;
// a function expression's and a class's own name; `arguments` in a function that is no arrow. A name declared nowhere is RED unless
// a NAMED GLOBALS LIST holds it, each list with its reason and its files:
//   LANGUAGE — the language's own globals (every file); BOTH — what Node and the browsers both give (every file);
//   NODE — a file the hub or the device agent runs; CJS — the module wrapper's names (a script, never an ES module; a page bundle's
//   esbuild wraps a CommonJS file the same way); PAGE — a file a page bundle reaches (package.json's esbuild --platform=browser
//   entries, their closures walked by relative require / import). A file a page bundle AND the hub (or the device agent) reach runs
//   in both: it takes both lists. A file no closure reaches (a worker, an adapter a registry loads by name) is the hub's — but an
//   ES MODULE under src/ that none reaches (a page module no bundle loads, a module loaded by path) runs wherever its loader puts it:
//   it takes both lists too. A CommonJS file, or data/bin's script, that none reaches stays the hub's (node's require runs it).
// The walk's own rules (lane bl-browser-b's B-7a99, the kit's scope walk over scripts, kept here for product files):
//   R1 `typeof X` is no read — the safe test for a name that may be absent.
//   R2 PAGE CODE: a function whose NAME the file turns into text (`X.toString()`, `${X}`, `'…' + X`), or one written inline inside a
//      template's `${…}`, runs in a page: its body is not walked here.
//   R3 a name the file installs on the global object (`globalThis.X = …`, `global.X = …`, Object.defineProperty / Object.assign on
//      it) is declared for that file.
// What stands red at the picked tip is a LEDGER (scripts/fixtures/undeclared-names-debt.json: file → name → its reads) that only
// falls: a file above its row is RED (a NEW name, or a name read more often), and a row above its file is RED (lower it in the
// commit that cures it). RED CONTROL, built here at run time: a real file of the tree with one declared name renamed everywhere but
// ONE read is read RED by exactly that name at exactly that line.
// WHAT THE WALK CANNOT SEE (it claims none of it): a name reached only through eval, new Function, a timer handed a string or a
// `with` block; a global installed in ONE file and read in another (read here as declared nowhere unless a list holds it); a name
// built at run time (globalThis[k]); a property (obj.oldName holds no identifier the walk resolves); a read before its let / const
// (the temporal dead zone: the name IS declared in that scope); a rename that lands on another binding of the same name in an outer
// scope; code inside a string (quoted or template text) handed to a page or a shell.
// AND ONE OBJECT LITERAL HOLDING THE SAME KEY TWICE (主开发 r12144 (4) / r12149): the language keeps the LAST, and the earlier value is
// lost without a word (a new field that took an existing counter's name lost the counter). The same walk reads every object literal
// of every product file — page code too — for its plain keys (a getter and its setter, a spread, a computed key and __proto__ apart);
// its own LEDGER (scripts/fixtures/duplicate-keys-debt.json: file → key → count, each row «said») only falls, founded on the seven
// the train's tip held and empty since r19318; a RED CONTROL plants a real file's first key again. BESIDE IT (r19318) a class that holds a
// member twice and a body that declares two functions of one name, the same loss: the rule of the three is scripts/lib/named-twice.mjs,
// which the check before a tip (scripts/tip-check.mjs, part N) asks of every script a range changed, the suites among them.
import './scratch.mjs';   // FIRST (B-ba47): a NEW suite takes the re-home before any of its code (test-architecture §113)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { checker } from './lib/check.mjs';
import { namedTwice } from './lib/named-twice.mjs';
import { gitEnvFrom } from './git-env.mjs';

const { ok, report } = checker({ whole: true });
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const acorn = createRequire(path.join(REPO, 'package.json'))('acorn');
const T0 = Date.now();

// ── THE NAMED GLOBALS LISTS ────────────────────────────────────────────────────────────────────────────────────────────────
const LIST = (why, names) => Object.freeze({ why, names: Object.freeze(new Set(names.split(/\s+/).filter(Boolean))) });
const GLOBALS = Object.freeze({
  LANGUAGE: LIST('the language\'s own global object (ECMAScript): every file, wherever it runs',
    `globalThis Infinity NaN undefined eval isFinite isNaN parseFloat parseInt decodeURI decodeURIComponent encodeURI encodeURIComponent
     escape unescape AggregateError Array ArrayBuffer Atomics BigInt BigInt64Array BigUint64Array Boolean DataView Date Error EvalError
     FinalizationRegistry Float16Array Float32Array Float64Array Function Int8Array Int16Array Int32Array Intl Iterator JSON Map Math
     Number Object Promise Proxy RangeError ReferenceError Reflect RegExp Set SharedArrayBuffer String Symbol SyntaxError TypeError
     Uint8Array Uint8ClampedArray Uint16Array Uint32Array URIError WeakMap WeakRef WeakSet WebAssembly`),
  BOTH: LIST('what Node (the floor the hub runs on) and every browser the pages support both put on the global object: every file',
    `console setTimeout clearTimeout setInterval clearInterval queueMicrotask structuredClone atob btoa fetch Headers Request Response
     FormData Blob File URL URLSearchParams TextEncoder TextDecoder TextEncoderStream TextDecoderStream AbortController AbortSignal Event
     EventTarget CustomEvent MessageChannel MessagePort MessageEvent BroadcastChannel DOMException ReadableStream ReadableStreamDefaultReader
     WritableStream TransformStream CompressionStream DecompressionStream ByteLengthQueuingStrategy CountQueuingStrategy performance
     PerformanceObserver crypto Crypto CryptoKey SubtleCrypto WebSocket`),
  NODE: LIST('Node\'s own globals: a file the hub or the device agent runs (no page reaches it alone)',
    'process Buffer global setImmediate clearImmediate'),
  CJS: LIST('the CommonJS module wrapper\'s parameters (and `arguments`, it being a function): a script, never an ES module',
    'require module exports __filename __dirname arguments'),
  PAGE: LIST('the browser\'s own globals: a file a page bundle reaches (package.json\'s esbuild --platform=browser entries)',
    `window self top parent frames opener document navigator location history screen visualViewport localStorage sessionStorage indexedDB
     caches customElements alert confirm prompt open close focus blur print getComputedStyle getSelection matchMedia requestAnimationFrame
     cancelAnimationFrame requestIdleCallback cancelIdleCallback scrollTo scrollBy innerWidth innerHeight outerWidth outerHeight
     devicePixelRatio scrollX scrollY pageXOffset pageYOffset screenX screenY origin isSecureContext crossOriginIsolated reportError
     createImageBitmap speechSynthesis trustedTypes CSS CSSStyleSheet CSSStyleDeclaration StyleSheet Image Audio Option AudioContext
     OfflineAudioContext AudioWorkletNode GainNode MediaStream MediaStreamTrack MediaRecorder MediaSource RTCPeerConnection
     RTCSessionDescription RTCIceCandidate Notification ServiceWorker Worker SharedWorker XMLHttpRequest EventSource FileReader FileList
     DOMParser XMLSerializer Range Selection Node NodeList NodeFilter Element HTMLElement HTMLCollection HTMLInputElement
     HTMLTextAreaElement HTMLSelectElement HTMLButtonElement HTMLAnchorElement HTMLImageElement HTMLVideoElement HTMLAudioElement
     HTMLMediaElement HTMLCanvasElement HTMLIFrameElement HTMLFormElement HTMLDivElement HTMLSpanElement HTMLTemplateElement
     HTMLDialogElement HTMLDetailsElement HTMLLabelElement HTMLOptionElement HTMLTableElement HTMLTableRowElement HTMLTableCellElement
     HTMLBodyElement HTMLScriptElement HTMLStyleElement HTMLLinkElement HTMLPreElement HTMLSlotElement HTMLUListElement HTMLLIElement
     HTMLParagraphElement HTMLHeadingElement HTMLProgressElement SVGElement SVGSVGElement Text Comment Document DocumentFragment
     ShadowRoot DOMRect DOMRectReadOnly DOMMatrix DOMPoint KeyboardEvent MouseEvent PointerEvent TouchEvent Touch WheelEvent FocusEvent
     InputEvent UIEvent DragEvent ClipboardEvent CompositionEvent AnimationEvent TransitionEvent ErrorEvent PopStateEvent HashChangeEvent
     StorageEvent ProgressEvent PageTransitionEvent PromiseRejectionEvent SubmitEvent ResizeObserver MutationObserver IntersectionObserver
     ClipboardItem DataTransfer ImageData ImageBitmap OffscreenCanvas CanvasRenderingContext2D Path2D FontFace IDBKeyRange Animation
     KeyframeEffect ElementInternals PublicKeyCredential SpeechSynthesisUtterance VideoDecoder VideoEncoder VideoFrame EncodedVideoChunk
     AudioDecoder AudioData EncodedAudioChunk Highlight RTCRtpReceiver IdleDetector queryLocalFonts`),
});

// ── THE FILES AND THEIR CLASS ──────────────────────────────────────────────────────────────────────────────────────────────
/** → { files: [rel], page: Set, hub: Set } — every product file node runs or a page bundle carries, and the closures that class it */
function productFiles(repo) {
  // the TRACKED files (test-architecture §96: a census lists git ls-files, never the working tree — a build's untracked artifacts,
  // the generated device bundle among them, are no product source)
  const tracked = String(spawnSync('git', ['-C', repo, 'ls-files', '-z', '--', 'src', 'server.js', 'data/bin'], { encoding: 'utf-8', env: gitEnvFrom(process.env), maxBuffer: 64 << 20 }).stdout || '').split('\0').filter(Boolean);
  const files = [];
  for (const r of tracked) {   // src's and server.js's .js / .cjs / .mjs; data/bin's .js / .cjs / .mjs, or a script whose first line runs node
    if (!/^(?:src\/|server\.js$|data\/bin\/[^/]+$)/.test(r)) continue;
    if (/\.[cm]?js$/.test(r)) { files.push(r); continue; }
    if (!r.startsWith('data/bin/')) continue;
    let head = ''; try { const fd = fs.openSync(path.join(repo, r), 'r'); const b = Buffer.alloc(120); const n = fs.readSync(fd, b, 0, 120, 0); fs.closeSync(fd); head = b.subarray(0, n).toString('utf8').split('\n')[0]; } catch { }
    if (/^#!.*\bnode\b/.test(head)) files.push(r);
  }
  const PKG = JSON.parse(fs.readFileSync(path.join(repo, 'package.json'), 'utf8'));
  const entries = { browser: [], node: [] };
  for (const v of Object.values(PKG.scripts || {})) for (const m of String(v).matchAll(/esbuild (src\/\S+?\.[cm]?js) --bundle\b[^&]*?--platform=(browser|node)/g)) entries[m[2]].push(m[1]);
  const known = new Set(files), text = new Map();
  const resolve = (from, spec) => {
    if (!spec.startsWith('.')) return null;
    const b = path.posix.normalize(path.posix.join(path.posix.dirname(from), spec));
    for (const c of [b, `${b}.js`, `${b}.cjs`, `${b}.mjs`, `${b}/index.js`]) if (known.has(c)) return c;
    return null;
  };
  const edges = (f) => {
    const t = text.get(f) ?? fs.readFileSync(path.join(repo, f), 'utf8'); text.set(f, t);
    const out = [];
    for (const re of [/require\(\s*['"]([^'"]+)['"]\s*\)/g, /(?:^|[\s;])(?:import|export)\s[^'";]*?from\s*['"]([^'"]+)['"]/gm, /(?:^|[\s;])import\s*['"]([^'"]+)['"]/gm, /import\(\s*['"]([^'"]+)['"]\s*\)/g])
      for (const m of t.matchAll(re)) { const r = resolve(f, m[1]); if (r) out.push(r); }
    return out;
  };
  const closure = (from) => { const seen = new Set(), q = [...from]; while (q.length) { const f = q.pop(); if (seen.has(f) || !known.has(f)) continue; seen.add(f); q.push(...edges(f)); } return seen; };
  const page = closure(entries.browser), hub = new Set([...closure(['server.js']), ...closure(entries.node)]);
  return { files, page, hub, entries, text };
}
/** the lists a file takes, by its class and its parse */
function globalsFor(rel, { page, hub }, isModule) {
  // a file no closure reaches is the hub's (a worker, an adapter a registry loads by name) — but an ES MODULE under src/ that none
  // reaches runs wherever its loader puts it (a page module whose bundle lost it, a module loaded by path): it takes both lists
  // (主开发 r12187 (3): src/lib/browser-peer-links.js read the page's own document as declared nowhere)
  const unreached = !page.has(rel) && !hub.has(rel), esmUnreached = unreached && isModule && rel.startsWith('src/');
  const pageSide = page.has(rel) || esmUnreached, nodeSide = hub.has(rel) || unreached;
  const lists = ['LANGUAGE', 'BOTH'];
  if (nodeSide) lists.push('NODE');
  if (pageSide) lists.push('PAGE');
  if (!isModule) lists.push('CJS');
  return lists;
}

// ── THE WALK ───────────────────────────────────────────────────────────────────────────────────────────────────────────────
const SKIP = new Set(['loc', 'start', 'end', 'type', 'range']);
/** one source text → its AST, read as a script (CommonJS) first and as an ES module when it holds import / export */
function parseOf(text, rel = '') {
  const base = { ecmaVersion: 'latest', allowHashBang: true, locations: false };
  if (!/\.mjs$/.test(rel)) { try { return { ast: acorn.parse(text, { ...base, sourceType: 'script', allowReturnOutsideFunction: true }), isModule: false }; } catch { } }
  return { ast: acorn.parse(text, { ...base, sourceType: 'module', allowAwaitOutsideFunction: true }), isModule: true };
}
/** R3: the names a file installs on the global object */
function installedNames(ast) {
  const out = new Set();
  const isGlobalObj = (n) => n && n.type === 'Identifier' && (n.name === 'globalThis' || n.name === 'global' || n.name === 'window' || n.name === 'self');
  (function walk(n) {
    if (!n || typeof n !== 'object') return;
    if (Array.isArray(n)) { for (const x of n) walk(x); return; }
    if (n.type === 'AssignmentExpression' && n.left.type === 'MemberExpression' && isGlobalObj(n.left.object)) {
      if (!n.left.computed && n.left.property.type === 'Identifier') out.add(n.left.property.name);
      else if (n.left.property.type === 'Literal' && typeof n.left.property.value === 'string') out.add(n.left.property.value);
    }
    if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && n.callee.object.type === 'Identifier' && n.callee.object.name === 'Object' && isGlobalObj(n.arguments[0])) {
      const m = n.callee.property.name;
      if (m === 'defineProperty' && n.arguments[1] && n.arguments[1].type === 'Literal') out.add(String(n.arguments[1].value));
      if (m === 'assign') for (const a of n.arguments.slice(1)) if (a && a.type === 'ObjectExpression') for (const p of a.properties) if (p.key && !p.computed) out.add(p.key.name || String(p.key.value));
    }
    for (const k of Object.keys(n)) if (!SKIP.has(k)) walk(n[k]);
  })(ast);
  return out;
}
/** R2: the names a file turns into text — `X.toString()`, `${X}`, `'…' + X` */
function pageNames(ast) {
  const out = new Set();
  const strish = (n) => n && ((n.type === 'Literal' && typeof n.value === 'string') || n.type === 'TemplateLiteral' || (n.type === 'BinaryExpression' && n.operator === '+' && (strish(n.left) || strish(n.right))));
  (function walk(n) {
    if (!n || typeof n !== 'object') return;
    if (Array.isArray(n)) { for (const x of n) walk(x); return; }
    if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && !n.callee.computed && n.callee.property.name === 'toString' && n.callee.object.type === 'Identifier') out.add(n.callee.object.name);
    if (n.type === 'TemplateLiteral') for (const e of n.expressions) if (e.type === 'Identifier') out.add(e.name);
    if (n.type === 'BinaryExpression' && n.operator === '+') { if (n.left.type === 'Identifier' && strish(n.right)) out.add(n.left.name); if (n.right.type === 'Identifier' && strish(n.left)) out.add(n.right.name); }
    for (const k of Object.keys(n)) if (!SKIP.has(k)) walk(n[k]);
  })(ast);
  return out;
}
/** → [{ name, at }] every identifier read or written with no declaration in an enclosing scope and on none of `lists` (`at`: offset) */
function findUndeclared(ast, lists) {
  const G = new Set([...installedNames(ast)]);
  for (const l of lists) for (const n of GLOBALS[l].names) G.add(n);
  const PAGE_FNS = pageNames(ast);
  const out = [];
  class Scope { constructor(parent) { this.parent = parent; this.names = new Set(); } has(n) { for (let s = this; s; s = s.parent) if (s.names.has(n)) return true; return false; } }
  const patNames = (p, acc = []) => {
    if (!p) return acc;
    if (p.type === 'Identifier') acc.push(p.name);
    else if (p.type === 'ObjectPattern') for (const pr of p.properties) patNames(pr.type === 'RestElement' ? pr.argument : pr.value, acc);
    else if (p.type === 'ArrayPattern') for (const e of p.elements) patNames(e, acc);
    else if (p.type === 'AssignmentPattern') patNames(p.left, acc);
    else if (p.type === 'RestElement') patNames(p.argument, acc);
    return acc;
  };
  const patReads = (p, sc) => {   // a declaring pattern: its defaults and computed keys are reads
    if (!p) return;
    if (p.type === 'ObjectPattern') for (const pr of p.properties) { if (pr.type === 'RestElement') patReads(pr.argument, sc); else { if (pr.computed) visit(pr.key, sc); patReads(pr.value, sc); } }
    else if (p.type === 'ArrayPattern') for (const e of p.elements) patReads(e, sc);
    else if (p.type === 'AssignmentPattern') { patReads(p.left, sc); visit(p.right, sc); }
    else if (p.type === 'RestElement') patReads(p.argument, sc);
  };
  const targetReads = (p, sc) => {   // an assigning pattern (no declaration): every name in it is a use
    if (!p) return;
    if (p.type === 'ObjectPattern') for (const pr of p.properties) { if (pr.type === 'RestElement') targetReads(pr.argument, sc); else { if (pr.computed) visit(pr.key, sc); targetReads(pr.value, sc); } }
    else if (p.type === 'ArrayPattern') for (const e of p.elements) targetReads(e, sc);
    else if (p.type === 'AssignmentPattern') { targetReads(p.left, sc); visit(p.right, sc); }
    else if (p.type === 'RestElement') targetReads(p.argument, sc);
    else visit(p, sc);
  };
  const hoistBlock = (stmts, sc) => {   // a block's own let / const / class / function, and a module's imports
    for (const s of stmts) {
      if (!s) continue;
      const d = s.type === 'ExportNamedDeclaration' || s.type === 'ExportDefaultDeclaration' ? s.declaration : s;
      if (d && d.type === 'VariableDeclaration' && d.kind !== 'var') for (const v of d.declarations) for (const n of patNames(v.id)) sc.names.add(n);
      if (d && (d.type === 'FunctionDeclaration' || d.type === 'ClassDeclaration') && d.id) sc.names.add(d.id.name);
      if (s.type === 'ImportDeclaration') for (const sp of s.specifiers) sc.names.add(sp.local.name);
    }
  };
  const hoistVars = (node, sc) => {   // a function's var, wherever it stands in the function (never inside a nested function)
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) { for (const x of node) hoistVars(x, sc); return; }
    if (node.type === 'VariableDeclaration' && node.kind === 'var') for (const v of node.declarations) for (const n of patNames(v.id)) sc.names.add(n);
    if (/Function/.test(node.type || '')) return;
    for (const k of Object.keys(node)) if (!SKIP.has(k)) { const v = node[k]; if (v && typeof v === 'object') hoistVars(v, sc); }
  };
  const fnScope = (node, sc, name) => {
    if (name && PAGE_FNS.has(name)) return;   // R2: page code — its body runs in a page
    const f = new Scope(sc);
    if (node.type === 'FunctionExpression' && node.id) f.names.add(node.id.name);
    if (node.type !== 'ArrowFunctionExpression') f.names.add('arguments');
    for (const p of node.params) for (const n of patNames(p)) f.names.add(n);
    hoistVars(node.body, f);
    for (const p of node.params) patReads(p, f);
    if (node.body.type === 'BlockStatement') { hoistBlock(node.body.body, f); for (const s of node.body.body) visit(s, f); }
    else visit(node.body, f);
  };
  function visit(n, sc, parent = null) {
    if (!n || typeof n !== 'object') return;
    if (Array.isArray(n)) { for (const x of n) visit(x, sc, parent); return; }
    switch (n.type) {
      case 'Identifier': if (!sc.has(n.name) && !G.has(n.name)) out.push({ name: n.name, at: n.start }); return;
      case 'Program': { const s = new Scope(null); hoistVars(n.body, s); hoistBlock(n.body, s); for (const x of n.body) visit(x, s); return; }
      case 'BlockStatement': case 'StaticBlock': { const s = new Scope(sc); hoistBlock(n.body, s); if (n.type === 'StaticBlock') hoistVars(n.body, s); for (const x of n.body) visit(x, s); return; }
      case 'SwitchStatement': { visit(n.discriminant, sc); const s = new Scope(sc); for (const c of n.cases) hoistBlock(c.consequent, s); for (const c of n.cases) { visit(c.test, s); for (const x of c.consequent) visit(x, s); } return; }
      case 'FunctionDeclaration': fnScope(n, sc, n.id && n.id.name); return;
      case 'FunctionExpression': case 'ArrowFunctionExpression': fnScope(n, sc, parent && parent.type === 'VariableDeclarator' && parent.id.type === 'Identifier' ? parent.id.name : (n.id && n.id.name)); return;
      case 'TemplateLiteral': for (const e of n.expressions) { if (/Function/.test(e.type)) continue; visit(e, sc, n); } return;   // R2: a function inline in a template is page code
      case 'UnaryExpression': if (n.operator === 'typeof' && n.argument.type === 'Identifier') return; visit(n.argument, sc, n); return;   // R1
      case 'ClassDeclaration': case 'ClassExpression': { const s = new Scope(sc); if (n.id) s.names.add(n.id.name); visit(n.superClass, s); visit(n.body, s); return; }
      case 'MethodDefinition': case 'PropertyDefinition': if (n.computed) visit(n.key, sc); visit(n.value, sc, n); return;
      case 'VariableDeclaration': for (const v of n.declarations) { patReads(v.id, sc); visit(v.init, sc, v); } return;
      case 'CatchClause': { const s = new Scope(sc); for (const nm of patNames(n.param)) s.names.add(nm); patReads(n.param, s); visit(n.body, s); return; }
      case 'ForStatement': case 'ForInStatement': case 'ForOfStatement': {
        const s = new Scope(sc), init = n.init || n.left;
        if (init && init.type === 'VariableDeclaration' && init.kind !== 'var') for (const v of init.declarations) for (const nm of patNames(v.id)) s.names.add(nm);
        if (init && init.type === 'VariableDeclaration') visit(init, s); else if (init) targetReads(init, s);
        visit(n.test, s); visit(n.update, s); visit(n.right, s); visit(n.body, s); return;
      }
      case 'MemberExpression': visit(n.object, sc, n); if (n.computed) visit(n.property, sc, n); return;
      case 'Property': if (n.computed) visit(n.key, sc); visit(n.value, sc, n); return;
      case 'LabeledStatement': visit(n.body, sc); return;
      case 'BreakStatement': case 'ContinueStatement': case 'MetaProperty': case 'ImportDeclaration': case 'ExportAllDeclaration': case 'PrivateIdentifier': return;
      case 'ExportNamedDeclaration': if (n.declaration) visit(n.declaration, sc); else if (!n.source) for (const sp of n.specifiers) visit(sp.local, sc); return;
      case 'AssignmentExpression': if (/Pattern/.test(n.left.type)) targetReads(n.left, sc); else visit(n.left, sc, n); visit(n.right, sc, n); return;
      default: for (const k of Object.keys(n)) if (!SKIP.has(k)) visit(n[k], sc, n);
    }
  }
  visit(ast, null);
  return out;
}
/** ONE NAME TWICE IN ONE PLACE (主开发 r12144 (4) / r12149, r19318): scripts/lib/named-twice.mjs over the whole tree of the file (page code too): the
 *  keys of one object literal → `dups`; the members of one class and the functions of one body → `twins`, each `{ key, line }` met AGAIN in its own place. */
/** one text → { misses: [{ name, line }], dups: [{ key, line }], twins: [{ key, line }], isModule } (a text acorn cannot read throws) */
function judgeText(text, lists = null, rel = '', cls = { page: new Set(), hub: new Set() }) {
  const { ast, isModule } = parseOf(text, rel), twice = namedTwice(ast);
  const found = findUndeclared(ast, lists || globalsFor(rel, cls, isModule));
  let starts = null;
  const lineOf = (at) => { if (!starts) { starts = [0]; for (let i = 0; i < text.length; i++) if (text.charCodeAt(i) === 10) starts.push(i + 1); } let lo = 0, hi = starts.length - 1; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (starts[mid] <= at) lo = mid; else hi = mid - 1; } return lo + 1; };
  return { misses: found.map((m) => ({ name: m.name, line: lineOf(m.at) })), dups: twice.filter((x) => x.place === 'key').map((x) => ({ key: x.name, line: lineOf(x.at) })), twins: twice.filter((x) => x.place !== 'key').map((x) => ({ key: `${x.place} ${x.name}`, line: lineOf(x.at) })), isModule };
}
const countsOf = (misses) => { const c = {}; for (const m of misses) c[m.name] = (c[m.name] || 0) + 1; return c; };
const dupCountsOf = (dups) => { const c = {}; for (const d of dups) c[d.key] = (c[d.key] || 0) + 1; return c; };
/** the duplicate keys' ledger → [findings] (empty = green): a file above its row (a NEW key twice, or one more), a row above its file */
function dupFindings(dc, rows, where = 'literal') {
  const out = [];
  for (const [f, dups] of Object.entries(dc)) {
    const row = rows[f] || {}, c = dupCountsOf(dups);
    for (const [k, v] of Object.entries(c)) if (v > (row[k] || 0)) out.push(`${f}: «${k}» held twice in one ${where} ${v} time(s), its row ${row[k] || 0} — the language keeps the last (at ${dups.filter((d) => d.key === k).map((d) => d.line).join(', ')})`);
  }
  for (const [f, row] of Object.entries(rows)) {
    const c = dc[f] ? dupCountsOf(dc[f]) : {};
    for (const [k, v] of Object.entries(row)) if ((c[k] || 0) < v) out.push(`${f}: its row's «${k}» ${v} above the file's ${c[k] || 0} — lower the row in the commit that cures it`);
  }
  return out;
}

/** the ledger's verdict → [findings] (empty = green) */
function ledgerFindings(census, rows) {
  const out = [];
  for (const [f, j] of Object.entries(census)) {
    const row = rows[f] || {}, c = countsOf(j.misses);
    for (const [name, v] of Object.entries(c)) if (v > (row[name] || 0)) out.push(`${f}: «${name}» read ${v} time(s), its row ${row[name] || 0} — declared in no enclosing scope and on no list (at ${j.misses.filter((m) => m.name === name).map((m) => m.line).join(', ')})`);
  }
  for (const [f, row] of Object.entries(rows)) {
    const c = census[f] ? countsOf(census[f].misses) : {};
    for (const [name, v] of Object.entries(row)) if ((c[name] || 0) < v) out.push(`${f}: its row's «${name}» ${v} above the file's ${c[name] || 0} — lower the row in the commit that cures it`);
  }
  return out;
}

// ── THE CENSUS OF THE TREE ─────────────────────────────────────────────────────────────────────────────────────────────────
{
  const cls = productFiles(REPO);
  const census = {}, dupCensus = {}, twinCensus = {}, unread = [];
  let total = 0, modules = 0;
  const bothUnreached = [];
  for (const f of cls.files) {
    const text = cls.text.get(f) ?? fs.readFileSync(path.join(REPO, f), 'utf8');
    try { const j = judgeText(text, null, f, cls); if (j.isModule) modules++; if (j.isModule && f.startsWith('src/') && !cls.page.has(f) && !cls.hub.has(f)) bothUnreached.push(f); if (j.misses.length) { census[f] = j; total += j.misses.length; } if (j.dups.length) dupCensus[f] = j.dups; if (j.twins.length) twinCensus[f] = j.twins; }
    catch (e) { unread.push(`${f}: ${String(e && e.message).slice(0, 160)}`); }
  }
  const pageSide = cls.files.filter((f) => cls.page.has(f)).length, both = cls.files.filter((f) => cls.page.has(f) && cls.hub.has(f)).length;
  console.log(`THE WALK: ${cls.files.length} product files (src/, server.js, data/bin's node scripts; ${modules} read as ES modules), ${pageSide} a page bundle reaches (${both} of them the hub too; the page entries ${cls.entries.browser.join(', ')}), ${Date.now() - T0} ms`);
  console.log(`  ES MODULES UNDER src/ NO CLOSURE REACHES, read with both lists: ${bothUnreached.length}${bothUnreached.length ? ` (${bothUnreached.slice(0, 12).join(', ')}${bothUnreached.length > 12 ? ', …' : ''})` : ''}`);
  console.log(`  THE LISTS: ${Object.entries(GLOBALS).map(([k, l]) => `${k} (${l.names.size}) — ${l.why}`).join(' · ')}`);
  console.log(`  read declared nowhere: ${total} reads of ${Object.values(census).reduce((a, j) => a + Object.keys(countsOf(j.misses)).length, 0)} names in ${Object.keys(census).length} files`);
  ok(unread.length === 0, `every product file is read by acorn (${cls.files.length}): a file the walk cannot parse is a file it cannot judge`, unread);
  ok(cls.files.length > 1000 && cls.page.size > 100 && cls.files.includes('server.js') && cls.entries.browser.includes('src/client.js'), `the walk reads the product (${cls.files.length} files, ${cls.page.size} a page bundle reaches): a walk that reads nothing finds nothing`);
  const DEBT = JSON.parse(fs.readFileSync(path.join(REPO, 'scripts', 'fixtures', 'undeclared-names-debt.json'), 'utf8'));
  const f0 = ledgerFindings(census, DEBT.rows || {});
  const unsaid = Object.keys(DEBT.rows || {}).filter((f) => !(DEBT.said || {})[f]), saidAlone = Object.keys(DEBT.said || {}).filter((f) => !(DEBT.rows || {})[f]);
  ok(!unsaid.length && !saidAlone.length, `each ledger row says what it is (its «said» line), and no «said» line stands without its row: ${Object.entries(DEBT.said || {}).map(([f, w]) => `${f} — ${w}`).join('; ')}`, { unsaid, saidAlone });
  ok(f0.length === 0, 'no name read and declared nowhere beyond the ledger (scripts/fixtures/undeclared-names-debt.json), and no row above its file: the ledger only falls', f0);
  if (f0.length) {   // the ledger as the tree stands, whole, for the commit that restates it (each row a real miss, said in the commit)
    const now = {};
    for (const f of Object.keys(census).sort()) now[f] = Object.fromEntries(Object.entries(countsOf(census[f].misses)).sort());
    console.log(`  THE TREE'S LEDGER NOW: ${JSON.stringify(now)}`);
  }
  ok(Object.values(GLOBALS).every((l) => l.why.length > 20 && l.names.size > 0), `THE NAMED LISTS, each with its reason: ${Object.keys(GLOBALS).join(', ')}`);
  // ONE LITERAL, ONE KEY TWICE (r12149): its own ledger, file → key → count, only falls; each row with its «said» line
  const DUP = JSON.parse(fs.readFileSync(path.join(REPO, 'scripts', 'fixtures', 'duplicate-keys-debt.json'), 'utf8'));
  const nDup = Object.values(dupCensus).reduce((a, d) => a + d.length, 0);
  console.log(`  ONE LITERAL, ONE KEY TWICE: ${nDup} key(s) met again in their literal, in ${Object.keys(dupCensus).length} files`);
  const d0 = dupFindings(dupCensus, DUP.rows || {});
  const dUnsaid = Object.keys(DUP.rows || {}).filter((f) => !(DUP.said || {})[f]), dSaidAlone = Object.keys(DUP.said || {}).filter((f) => !(DUP.rows || {})[f]);
  ok(!dUnsaid.length && !dSaidAlone.length, `each duplicate-key row says what it is, and no «said» line stands without its row: ${Object.entries(DUP.said || {}).map(([f, w]) => `${f} — ${w}`).join('; ')}`, { dUnsaid, dSaidAlone });
  ok(d0.length === 0, 'no object literal holds a key twice beyond the ledger (scripts/fixtures/duplicate-keys-debt.json), and no row above its file: the ledger only falls', d0);
  if (d0.length) { const now = {}; for (const f of Object.keys(dupCensus).sort()) now[f] = Object.fromEntries(Object.entries(dupCountsOf(dupCensus[f])).sort()); console.log(`  THE TREE'S DUPLICATE-KEY LEDGER NOW: ${JSON.stringify(now)}`); }
  // …and its two neighbours (r19318): a class that holds a member twice, a body that declares two functions of one name: the later is the one that is called
  const twins = dupFindings(twinCensus, DUP.twins || {}, 'class or body');
  ok(twins.length === 0, `no class of the product holds a member twice and no body two functions of one name beyond the ledger's «twins» (${Object.keys(DUP.twins || {}).length} file(s)): the later replaces the earlier without a word`, twins);
}

// ── PLANTED (each built here, judged by the same walk) ─────────────────────────────────────────────────────────────────────
{
  const NODE_FILE = ['LANGUAGE', 'BOTH', 'NODE', 'CJS'], PAGE_FILE = ['LANGUAGE', 'BOTH', 'PAGE', 'CJS'];
  const names = (src, lists = NODE_FILE, rel = 'x.js') => judgeText(src, lists, rel).misses.map((m) => `${m.name}:${m.line}`);
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const legs = {
    'a name read and declared nowhere is red, at its line': same(names('const a = 1;\nconsole.log(a, b);\n'), ['b:2']),
    'a write to a name declared nowhere is red too': same(names('function f() { total = 1; }\n'), ['total:1']),
    'typeof X is no read (R1)': same(names('if (typeof Bun !== \'undefined\') { }\n'), []),
    'a var is its function\'s, wherever it stands; a function declared below its call is declared': same(names('function f() { g(); if (1) { var v = 1; } return v; }\nfunction g() { }\n'), []),
    'a let is its block\'s alone: read outside it, red': same(names('{ let inner = 1; }\nconsole.log(inner);\n'), ['inner:2']),
    'a switch\'s cases are one block: a const in one case is declared for the others': same(names('function f(k) { switch (k) { case 1: const z = 2; return z; default: return z; } }\n'), []),
    'a catch binding, a destructured parameter with a default, a class\'s own name inside it': same(names('try { } catch ({ message = def }) { }\nconst C = class K { m() { return K; } };\nfunction h({ a = a0 } = {}) { return a; }\n'), ['def:1', 'a0:3']),
    'a property, an object key and a label are no reads; a shorthand key is': same(names('const o = { k: 1 };\nlabel: for (;;) { break label; }\nconsole.log(o.notAName, { shorthand });\n'), ['shorthand:3']),
    '`arguments` in a function, never in an arrow at an ES module\'s top': same(names('function f() { return arguments[0]; }\n'), []) && same(names('import x from \'y\';\nconst g = () => arguments[0];\n', ['LANGUAGE', 'BOTH', 'NODE'], 'x.mjs'), ['arguments:2']),
    'a page global in a file only the hub runs is red; in a page file it is a list\'s': same(names('document.title = \'x\';\n'), ['document:1']) && same(names('document.title = \'x\';\n', PAGE_FILE), []),
    'a CommonJS name in an ES module is red': same(names('export const a = 1;\nmodule.exports = {};\n', ['LANGUAGE', 'BOTH', 'NODE'], 'x.mjs'), ['module:2']),
    'an ES module under src/ no closure reaches takes both lists (its document is a page global); a CommonJS file none reaches stays the hub\'s': same(globalsFor('src/lib/lost.js', { page: new Set(), hub: new Set() }, true), ['LANGUAGE', 'BOTH', 'NODE', 'PAGE']) && same(globalsFor('src/x-worker.js', { page: new Set(), hub: new Set() }, false), ['LANGUAGE', 'BOTH', 'NODE', 'CJS']) && same(names('document.title = \'x\';\n', globalsFor('src/lib/lost.js', { page: new Set(), hub: new Set() }, true), 'src/lib/lost.mjs'), []),
    'a name the file installs on the global object is declared for it (R3)': same(names('globalThis.vsHook = () => 1;\nvsHook();\n'), []),
    'a function the file turns into text runs in a page: its body is not walked (R2)': same(names('const inPage = () => document.body;\nconst js = `(${inPage})()`;\n'), []),
  };
  const bad = Object.entries(legs).filter(([, v]) => !v).map(([k]) => k);
  ok(bad.length === 0, `PLANTED: ${Object.keys(legs).join('; ')}`, bad);
  // ONE LITERAL, ONE KEY TWICE (r12149), planted both ways
  const dk = (src) => judgeText(src, NODE_FILE, 'x.js').dups.map((d) => `${d.key}:${d.line}`);
  const dlegs = {
    'a key twice in one literal is a finding, at its second key\'s line': same(dk('const o = {\n  a: 1,\n  b: 2,\n  a: 3,\n};\n'), ['a:4']),
    'a quoted key and a bare key of one name are one key': same(dk('const o = { "x": 1, x: 2 };\n'), ['x:1']),
    'a method and a plain key of one name are one key (the last wins)': same(dk('const o = { f() { return 1; }, f: 2 };\n'), ['f:1']),
    'a getter and its setter, a spread, a computed key, and one key in two literals: no finding': same(dk('const o = { get v() { return 1; }, set v(x) { }, ...p, [k]: 1, [k]: 2 };\nconst q = { a: 1 }, r = { a: 2 };\n'), []),
    'a literal inside page code (a function turned into text) is read too': same(dk('const inPage = () => ({ a: 1, a: 2 });\nconst js = `(${inPage})()`;\n'), ['a:1']),
  };
  const tw = (src) => judgeText(src, NODE_FILE, 'x.js').twins.map((d) => `${d.key}:${d.line}`);
  Object.assign(dlegs, {
    'two getters of one name are one key twice, a value behind its getter too': same(dk('const o = { get v() { return 1; }, get v() { return 2; } };\nconst p = { get w() { return 1; }, w: 2 };\n'), ['v:1', 'w:2']),
    'a class that holds a method twice, and a body with two functions of one name: found at the second': same(tw('class A {\n  a() { return 1; }\n  b() { }\n  a() { return 2; }\n}\nfunction make() {\n  function go() { return 1; }\n  function go() { return 2; }\n  return go;\n}\n'), ['member a:4', 'function go:8']),
    'a getter and its setter of a class, a static beside the plain one, a private beside the public one, a computed member, one function name in two bodies: no finding': same(tw('class A { get v() { return 1; } set v(x) { } static f() { } f() { } #f() { } [k]() { } [k]() { } constructor() { } }\nconst a = () => { function go() { } go(); }, b = () => { function go() { } go(); };\n'), []),
  });
  const dbad = Object.entries(dlegs).filter(([, v]) => !v).map(([k]) => k);
  ok(dbad.length === 0, `PLANTED (r12149): ${Object.keys(dlegs).join('; ')}`, dbad);
  const td = { 'a.js': { k: 1 } };
  const dreds = [
    ['a NEW key twice', dupFindings({ 'a.js': [{ key: 'k', line: 2 }, { key: 'm', line: 3 }] }, td)],
    ['the same key twice once more', dupFindings({ 'a.js': [{ key: 'k', line: 2 }, { key: 'k', line: 9 }] }, td)],
    ['a file with no row', dupFindings({ 'a.js': [{ key: 'k', line: 2 }], 'n.js': [{ key: 'q', line: 1 }] }, td)],
    ['a row above its cured file', dupFindings({}, td)],
  ];
  const dquiet = dreds.filter(([, f]) => f.length === 0).map(([w]) => w);
  ok(dquiet.length === 0 && dupFindings({ 'a.js': [{ key: 'k', line: 2 }] }, td).length === 0, `PLANTED (r12149): the duplicate-key ledger reads red for ${dreds.map(([w]) => w).join(', ')}; green at its files' counts`, dquiet);
  const t0 = { 'a.js': { b: 1 } };
  const reds = [
    ['a NEW name', ledgerFindings({ 'a.js': { misses: [{ name: 'b', line: 2 }, { name: 'c', line: 3 }] } }, t0)],
    ['a name read once more', ledgerFindings({ 'a.js': { misses: [{ name: 'b', line: 2 }, { name: 'b', line: 9 }] } }, t0)],
    ['a file with no row', ledgerFindings({ 'a.js': { misses: [{ name: 'b', line: 2 }] }, 'n.js': { misses: [{ name: 'q', line: 1 }] } }, t0)],
    ['a row above its cured file', ledgerFindings({}, t0)],
  ];
  const quiet = reds.filter(([, f]) => f.length === 0).map(([w]) => w);
  ok(quiet.length === 0 && ledgerFindings({ 'a.js': { misses: [{ name: 'b', line: 2 }] } }, t0).length === 0, `PLANTED: the ledger reads red for ${reds.map(([w]) => w).join(', ')}; green at its files' counts`, quiet);
}

// ── THE RED CONTROL: a real file, one declared name renamed everywhere but ONE read ──────────────────────────────────────
{
  const REL = 'src/argv-words.js', text = fs.readFileSync(path.join(REPO, REL), 'utf8');
  const { ast } = parseOf(text, REL);
  const top = new Set(); for (const s of ast.body) if (s.type === 'FunctionDeclaration' && s.id) top.add(s.id.name);
  const ids = (name) => {   // every identifier of that name the code holds (no property, no plain key), each once
    const at = new Map();
    (function walk(n, parent, key) {
      if (!n || typeof n !== 'object') return;
      if (Array.isArray(n)) { for (const x of n) walk(x, parent, key); return; }
      if (n.type === 'Identifier' && n.name === name && !(parent && parent.type === 'MemberExpression' && key === 'property' && !parent.computed) && !(parent && parent.type === 'Property' && key === 'key' && !parent.computed && !parent.shorthand)) at.set(n.start, n);
      for (const k of Object.keys(n)) if (!SKIP.has(k)) walk(n[k], n, k);
    })(ast, null, null);
    return [...at.values()].sort((a, b) => a.start - b.start);
  };
  const name = [...top].sort((a, b) => ids(b).length - ids(a).length)[0];
  const all = name ? ids(name) : [], kept = all[all.length - 1];
  let mutant = text;
  for (const n of [...all].reverse()) if (n !== kept) mutant = mutant.slice(0, n.start) + `${name}Moved` + mutant.slice(n.end);
  const lineOfKept = kept ? text.slice(0, kept.start).split('\n').length : 0;
  const before = judgeText(text, ['LANGUAGE', 'BOTH', 'NODE', 'CJS'], REL).misses, after = judgeText(mutant, ['LANGUAGE', 'BOTH', 'NODE', 'CJS'], REL).misses;
  ok(all.length >= 3 && before.length === 0 && after.length === 1 && after[0].name === name && after[0].line === lineOfKept,
    `RED CONTROL: ${REL}'s «${name}» renamed at ${all.length - 1} of its ${all.length} places — the walk reads the one read left behind RED, «${name}» at line ${lineOfKept}, and the file as it stands clean`, { name, places: all.length, before, after });
}
// ── THE DUPLICATE KEY'S RED CONTROL: a real file's literal with its first key planted again ──────────────────────────
{
  const REL = 'src/argv-words.js', text = fs.readFileSync(path.join(REPO, REL), 'utf8');
  const { ast } = parseOf(text, REL);
  let lit = null;
  (function find(n) { if (lit || !n || typeof n !== 'object') return; if (Array.isArray(n)) { n.forEach(find); return; } if (n.type === 'ObjectExpression' && n.properties.length && n.properties.every((p) => p.type === 'Property' && !p.computed && p.kind === 'init' && p.key.type === 'Identifier')) { lit = n; return; } for (const k of Object.keys(n)) if (!SKIP.has(k)) find(n[k]); })(ast);
  const key = lit ? lit.properties[0].key.name : null, close = lit ? lit.end - 1 : 0;
  const mutant = lit ? text.slice(0, close) + `, ${key}: ${key}` + text.slice(close) : text;
  const lineAt = text.slice(0, close).split('\n').length;
  const before = judgeText(text, ['LANGUAGE', 'BOTH', 'NODE', 'CJS'], REL).dups, after = judgeText(mutant, ['LANGUAGE', 'BOTH', 'NODE', 'CJS'], REL).dups;
  ok(!!lit && before.length === 0 && after.length === 1 && after[0].key === key && after[0].line === lineAt,
    `RED CONTROL (r12149): ${REL}'s object literal with its first key «${key}» planted again — the walk reads exactly that key RED at line ${lineAt}, and the file as it stands clean`, { key, before, after });
}
report();
