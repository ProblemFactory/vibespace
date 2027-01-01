#!/usr/bin/env node
// THE XPRA CLIENT HALF (docs/design-desktop-apps.zh.md §7 P8-2 chunk x2,
// 2026-09-22; D21 (c) (b) — the window is OURS): src/lib/xpra-proto.js (PURE:
// the hello, every packet form xpra-html5 v21 sends to xpra 6.5.3, the
// browser-key → X-keysym rule incl. the `U<hex>` IME path, the pane FIT under
// size hints, the wheel-as-button-clicks accumulator, the clipboard delivery
// rule), src/lib/xpra-client.js (the DOM-free session over the upstream
// Protocol.js worker — driven here by a FAKE worker), src/lib/xpra-view.js
// (the DOM half — driven here under the fake DOM test-vnc-view uses, with a
// fake clipboard and a fake execCommand) and the grep census that keeps the
// transport in ONE place, the bar in ONE file (picture-shell.js) and the
// pane a theme colour. No chrome, no network, no xpra: the REAL rung is
// scripts/test-desktop-xpra-window.mjs (heavy). Prerequisite: `npm run build`.
// Run: node scripts/test-xpra-client.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { anchored } from './scratch.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
// The negative controls' patched copies of src/lib/xpra-*.js are written
// OUTSIDE the tree (scripts/mutant-copy.mjs: `.mjs`, every relative import
// rewritten to the real file's URL; a trio's copies import each OTHER by URL).
// They used to be un-ignored siblings in src/lib/ (vs-xc-*, vs-xv-*, vs-xp-*) —
// a dirty tree while the suite ran, read as source by every src/ scanner.
const MUTXC = mutantCopies('xpra-client', repo);
const fileUrl = (p) => pathToFileURL(p).href;

const read = (f) => fs.readFileSync(path.join(repo, f), 'utf8');
let pass = 0, fail = 0;
// r5135 law 1: a control whose plant was never read is a NAMED SKIP — counted and said in the closing line, never a red, never a green
let skipped = 0;
const skip = (m) => { skipped++; console.log(`  ⚠ SKIP: ${m}`); };
const ok = (c, name, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log(`  ✓ ${name}`); } else { fail++; console.error(`  ✗ ${name}${extra !== undefined ? '\n    ' + (typeof extra === 'string' ? extra : JSON.stringify(extra)) : ''}`); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 3000, step = 10) => { const t = Date.now() + ms; while (Date.now() < t) { let v = null; try { v = await fn(); } catch {} if (v) return v; await sleep(step); } return null; };
if (!fs.existsSync(path.join(repo, 'src/lib/build-version.js'))) { console.error('  ✗ src/lib/build-version.js missing — run `npm run build` first'); process.exit(1); }

// ── a fake DOM wide enough for the view (test-vnc-view's, plus rects, canvases and pointer capture) ──
class El {
  constructor(tag) { this.tagName = tag; this.style = {}; this.children = []; this.className = ''; this.textContent = ''; this.title = ''; this.value = ''; this.disabled = false; this._listeners = {}; this.classes = new Set(); this.classList = { add: (c) => this.classes.add(c), remove: (c) => this.classes.delete(c), toggle: (c, v) => { if (v === undefined) v = !this.classes.has(c); if (v) this.classes.add(c); else this.classes.delete(c); }, contains: (c) => this.classes.has(c) }; this.dataset = {}; this.attrs = {}; this.focused = 0; this.rect = { left: 0, top: 0 }; this.clientWidth = 0; this.clientHeight = 0; this.parent = null; this.width = 0; this.height = 0; }
  append(...els) { for (const e of els) this.appendChild(e); }
  appendChild(e) { this.children.push(e); e.parent = this; return e; }
  replaceChildren(...els) { this.children = []; this.append(...els); }
  insertBefore(e, ref) { const i = this.children.indexOf(ref); if (i < 0) this.children.push(e); else this.children.splice(i, 0, e); e.parent = this; return e; }
  addEventListener(k, fn) { (this._listeners[k] ||= []).push(fn); }
  removeEventListener() {}
  fire(k, ev = {}) { for (const fn of this._listeners[k] || []) fn({ preventDefault() { ev.prevented = true; }, ...ev }); return ev; }
  remove() { if (this.parent) { const i = this.parent.children.indexOf(this); if (i >= 0) this.parent.children.splice(i, 1); this.parent = null; } }
  querySelector() { return null; }
  querySelectorAll() { return []; }
  setAttribute(k, v) { this.attrs[k] = v; }
  getBoundingClientRect() { return { left: this.rect.left, top: this.rect.top, width: this.clientWidth, height: this.clientHeight }; }
  setPointerCapture() { this.captured = true; }
  releasePointerCapture() { this.captured = false; }
  select() {} setSelectionRange() {}
  getContext() { return this._ctx ||= { drawn: [], cleared: [], drawImage: (...a) => this._ctx.drawn.push(a), clearRect: (...a) => this._ctx.cleared.push(a) }; }
  get isConnected() { return true; }
  set innerHTML(v) { this._html = v; }
  get innerHTML() { return this._html || ''; }
  focus() { this.focused++; }
}
const execCalls = [];
const doc = { createElement: (t) => new El(t), body: new El('body'), documentElement: new El('html'), getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, removeEventListener() {}, hidden: false, execCommand: (c) => { execCalls.push([c, doc.body.children.map((e) => e.value)]); return execOk; } };
let execOk = true;
globalThis.document = doc;
globalThis.window = globalThis;
globalThis.addEventListener = () => {}; globalThis.removeEventListener = () => {}; globalThis.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} }); globalThis.innerWidth = 1280; globalThis.innerHeight = 800;
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.location = { protocol: 'http:', host: 'box.example:3456', origin: 'http://box.example:3456', href: 'http://box.example:3456/' };
Object.defineProperty(globalThis, 'navigator', { value: { language: 'en', userAgent: 'node' }, configurable: true });
globalThis.CustomEvent = class { constructor(type, init) { this.type = type; this.detail = init && init.detail; } };
globalThis.requestAnimationFrame = (fn) => setTimeout(fn, 0); globalThis.cancelAnimationFrame = (id) => clearTimeout(id);
const observers = [];
globalThis.ResizeObserver = class { constructor(cb) { this.cb = cb; observers.push(this); } observe(el) { this.el = el; } disconnect() { this.off = true; } };
globalThis.isSecureContext = false;

// ── a fake Protocol.js worker: the host's message shape ({c:'r'} ready, {c:'o',u} open, {c:'s',p} send, {c:'p',p} packet) ──
class FakeWorker {
  constructor(url) { this.url = url; this.posted = []; this.terminated = false; FakeWorker.instances.push(this); setTimeout(() => this.onmessage?.({ data: { c: 'r' } }), 0); }
  postMessage(m) { this.posted.push(m); if (m.c === 'o') { this.opened = m.u; setTimeout(() => this.onmessage?.({ data: { c: 'p', p: ['open'] } }), 0); } }
  terminate() { this.terminated = true; }   // a real Worker may still deliver a message queued before terminate() — the fake keeps delivering on purpose, the client must ignore it (§late)
  feed(p) { this.onmessage?.({ data: { c: 'p', p } }); }
  sent(type) { return this.posted.filter((m) => m.c === 's' && m.p[0] === type).map((m) => m.p); }
  get all() { return this.posted.filter((m) => m.c === 's').map((m) => m.p); }
}
FakeWorker.instances = [];
const bytes = (s) => new TextEncoder().encode(s);
const str = (b) => new TextDecoder().decode(b);

const P = await import('../src/lib/xpra-proto.js');
const C = await import('../src/lib/xpra-client.js');
const V = await import('../src/lib/xpra-view.js');
const S = await import('../src/lib/picture-shell.js');
const utils = await import('../src/lib/utils.js');
const toasts = [];
const toastStack = new El('div'); toastStack.appendChild = (el) => { toasts.push(el); return el; };
doc.getElementById = (id) => (id === 'global-toasts' ? toastStack : null);
void utils;
const toastTexts = () => toasts.map((x) => (x.children || []).map((c) => String(c.textContent || '')).join(' ') + String(x.textContent || ''));

console.log('§1 the PURE words (xpra-proto.js)');
{
  const caps = P.helloCaps({ width: 900, height: 600 });
  ok(caps.rencodeplus === true && caps.lz4 === true && caps.brotli === true && caps.version === '21' && caps.client_type === 'HTML5', 'hello: rencodeplus + lz4 + brotli (the worker inflates both), version 21, client_type HTML5');
  ok(gateOf(same(caps.display.desktop_size, [900, 600])) && caps.screen_sizes[0][1] === 900 && caps.dpi.x === 96, 'hello: the desktop size IS the pane (the pane is the X root)');
  ok(gateOf(caps.clipboard.enabled) && gateOf(caps.clipboard.greedy) && gateOf(caps.clipboard.want_targets) && verdictOf(same(caps.clipboard.selections, ['CLIPBOARD'])), 'hello: clipboard greedy on CLIPBOARD only (PRIMARY would copy on every selection)');
  ok(caps.audio.receive === false && caps.file.enabled === false && caps.notifications.enabled === false && caps.system_tray === false && caps['xdg-menu'] === false, 'hello: no audio, file transfer, printing, notifications, tray, xdg menu — what this window does not do is not announced');
  ok(gateOf(same(caps.encodings[''], [...P.ENCODINGS])) && !P.ENCODINGS.includes('rgb32') && !P.ENCODINGS.includes('scroll') && verdictOf(P.ENCODINGS.includes('void')), 'hello: png/jpeg/webp + void, NO rgb (its lz4 lives in the worker, not on the main thread), NO scroll (xpra 6.5.4\'s scroll encoder loses every frame it encodes — lane xpra-ime-mac)');
  ok(caps.share === true && caps.steal === true && caps.windows === true && caps.keyboard === true && caps.cursors === true, 'hello: share (N viewers on one app — the recipe runs --sharing=yes), windows, keyboard, cursors');
  ok(gateOf(caps.keymap.keycodes.some((r) => same(r, [38, 'a', 38, 0, 0]))) && verdictOf(caps.keymap.keycodes.some((r) => same(r, [36, 'Return', 36, 0, 0]))), 'hello: the keycode table rows are [keycode, keysym, keycode, 0, 0] (a key-action resolves by (keycode, keyname) first)');
  const K = (key, code, keyCode, mods = {}, location = 0) => P.keyActionFor({ key, code, keyCode, location, mods });
  const table = [
    [K('a', 'KeyA', 65), { keyname: 'a', keyval: 97, string: 'a', keycode: 38, modifiers: [] }],
    [K('A', 'KeyA', 65, { shift: true }), { keyname: 'a', keyval: 97, string: 'A', keycode: 38, modifiers: ['shift'] }],
    [K('w', 'KeyW', 87), { keyname: 'w', keyval: 119, string: 'w', keycode: 25, modifiers: [] }],
    [K('!', 'Digit1', 49, { shift: true }), { keyname: 'exclam', keyval: 33, string: '!', keycode: 10, modifiers: ['shift'] }],
    [K(' ', 'Space', 32), { keyname: 'space', keyval: 0, string: ' ', keycode: 65, modifiers: [] }],
    [K('Enter', 'Enter', 13), { keyname: 'Return', keyval: 0, string: '', keycode: 36, modifiers: [] }],
    [K('Backspace', 'Backspace', 8), { keyname: 'BackSpace', keyval: 0, string: '', keycode: 22, modifiers: [] }],
    [K('ArrowLeft', 'ArrowLeft', 37), { keyname: 'Left', keyval: 0, string: '', keycode: 113, modifiers: [] }],
    [K('PageUp', 'PageUp', 33), { keyname: 'Prior', keyval: 0, string: '', keycode: 112, modifiers: [] }],
    [K('F5', 'F5', 116), { keyname: 'F5', keyval: 0, string: '', keycode: 71, modifiers: [] }],
    [K('Enter', 'NumpadEnter', 13, {}, 3), { keyname: 'KP_Enter', keyval: 0, string: '', keycode: 104, modifiers: [] }],
    [K('Shift', 'ShiftRight', 16, { shift: true }, 2), { keyname: 'Shift_L', keyval: 0, string: '', keycode: 50, modifiers: ['shift'] }],
    [K('AltGraph', 'AltRight', 225, { altGraph: true }), { keyname: 'ISO_Level3_Shift', keyval: 0, string: '', keycode: 92, modifiers: ['mod5'] }],
    [K('Meta', 'MetaLeft', 91, { meta: true }), { keyname: 'Super_L', keyval: 0, string: '', keycode: 133, modifiers: ['mod4'] }],
    [K('Control', 'ControlLeft', 17, { control: true }), { keyname: 'Control_L', keyval: 0, string: '', keycode: 37, modifiers: ['control'] }],
    [K('é', 'KeyE', 69, { altGraph: true }), { keyname: 'eacute', keyval: 233, string: 'é', keycode: 0, modifiers: ['mod5'] }],
    [K('中', '', 0), { keyname: 'U4E2D', keyval: 0x1004E2D, string: '中', keycode: 0, modifiers: [] }],
    [K('c', 'KeyC', 67, { control: true, capsLock: true, numLock: true }), { keyname: 'c', keyval: 99, string: 'c', keycode: 54, modifiers: ['control', 'mod2'] }], // lane browser-uppercase-keys: never `lock` (§3e)
  ];
  ok(verdictOf(table.every(([got, want]) => same(got, want))), 'the browser-key → keysym rule: letters lower-case with shift on the modifier list, punctuation by X name on its base keycode, code first (KP_Enter on its own keycode 104, right-hand modifiers on the left name), every key on its EVDEV X keycode (w = 25, never the browser keyCode 87 — lane xpra-ime-mac), Meta = Super (mod4), AltGraph = ISO_Level3_Shift (mod5), Latin-1 by name, anything else U<HEX> with the Unicode keysym value', table.filter(([g, w]) => !same(g, w)).map(([g, w]) => ({ got: g, want: w })));
  ok(gateOf(P.nativeKey(K('a', 'KeyA', 65))) && gateOf(P.nativeKey(K('!', 'Digit1', 49, { shift: true }))) && gateOf(P.nativeKey(K('Enter', 'Enter', 13))) && !P.nativeKey(K('é', 'KeyE', 69, { altGraph: true })) && !P.nativeKey(K('中', '', 0)), 'nativeKey: a / ! / Return are on the published keymap; é (US layout) and 中 are not — they go publish-then-press');
  // ── THE STOCK-KEYMAP CENSUS (lane xpra-ime-mac, inc-mvaddc4m-6m0t: w = End, s = Left, x = Down in a Google Docs window). The
  // map this client publishes must coincide with the STOCK evdev `us` map — scripts/fixtures/evdev-us-pke.txt, captured by
  // scripts/capture-evdev-keymap.mjs from a fresh Xvfb, never hand-typed — wherever both have a key: a real Chrome names
  // the key by its X keycode (`code`), so a letter on a keypad keycode is a numpad key to the page (MEASURED: keycode 87 =
  // code Numpad1 whatever keysym xpra programmed there; Docs acts on it). And the IME slots sit only on keycodes the stock
  // map leaves NoSymbol (a slot on a stock media key is a key the page or the desktop may act on).
  {
    const stock = new Map();
    for (const l of fs.readFileSync(path.join(repo, 'scripts', 'fixtures', 'evdev-us-pke.txt'), 'utf8').split('\n')) { const m = /^keycode\s+(\d+) =(.*)$/.exec(l); if (m) stock.set(Number(m[1]), m[2].trim().split(/\s+/).filter((x) => x && x !== 'NoSymbol')); }
    ok(stock.size === 248 && gateOf(same(stock.get(25).slice(0, 2), ['w', 'W'])) && gateOf(same(stock.get(87).slice(0, 2), ['KP_End', 'KP_1'])) && verdictOf(same(stock.get(8), [])), `the fixture is the stock evdev us map (${stock.size} keycodes; 25 = w W, 87 = KP_End KP_1, 8 = NoSymbol)`, { n: stock.size, k25: stock.get(25), k87: stock.get(87) });
    /** Violations of the census: a published keysym the stock map does not carry on that keycode, or an IME slot on a keycode
     *  the stock map gives a keysym (or the published table uses). */
    const census = (table, shifted, slots) => {
      const bad = [];
      for (const [kc, name] of Object.entries(table)) { const st = stock.get(Number(kc)) || []; for (const n of [name, shifted[kc]].filter(Boolean)) if (!st.includes(n)) bad.push(`${n}@${kc} (stock ${st.slice(0, 2).join(' ') || 'NoSymbol'})`); }
      for (const kc of slots) if ((stock.get(kc) || ['?']).length || table[kc]) bad.push(`slot ${kc} (stock ${(stock.get(kc) || ['?']).slice(0, 2).join(' ')})`);
      return bad;
    };
    const shipped = census(P.KEYCODE_TABLE, P.SHIFTED_TABLE, P.IME_KEYCODES);
    ok(shipped.length === 0 && Object.keys(P.KEYCODE_TABLE).length === 105, `every keysym the client publishes sits where the stock map has it (${Object.keys(P.KEYCODE_TABLE).length} keycodes) and the ${P.IME_KEYCODES.length} IME slots are stock NoSymbol`, shipped);
    const letters = [...'abcdefghijklmnopqrstuvwxyz0123456789'].map((ch) => { const k = K(ch, /\d/.test(ch) ? `Digit${ch}` : `Key${ch.toUpperCase()}`, ch.toUpperCase().charCodeAt(0)); return [ch, k.keycode, (stock.get(k.keycode) || [])[0]]; });
    ok(verdictOf(letters.every(([ch, , st]) => st === ch)), 'every letter and digit, keyed by its browser keyCode, is pressed on the keycode whose STOCK level 0 is that very character (none on a keypad or function keycode)', letters.filter(([ch, , st]) => st !== ch));
    // CONTROL 1: the pre-lane table (xpra-html5's CHARCODE_TO_NAME — keyed by the BROWSER's keyCodes) fails the same census on
    // exactly the incident's keys, and the old 226–255 slot run sits on stock media keys
    const preTable = { 8: 'BackSpace', 13: 'Return', 32: 'space', ...Object.fromEntries([...'0123456789'].map((d) => [48 + Number(d), d])), ...Object.fromEntries([...'abcdefghijklmnopqrstuvwxyz'].map((c, i) => [65 + i, c])) };
    const pre = census(preTable, {}, [226, 227, 228]);
    ok(gateOf(['w@87 (stock KP_End KP_1)', 's@83 (stock KP_Left KP_4)', 'x@88 (stock KP_Down KP_2)', 'd@68 (stock F2 F2)'].every((v) => pre.includes(v))) && verdictOf(pre.some((v) => /^slot 226 \(stock XF86/.test(v))), `CONTROL: the pre-lane browser-keyCode table fails the census (${pre.length} violations: w@87, s@83, x@88, d@68 among them) and a slot at 226 is a stock media key`, pre.slice(0, 12));
    // CONTROL 2: the pre-lane keyActionFor fallback (the browser's keyCode as the X keycode) on a copy — keyCode 87 'w' leaves on 87
    const src = read('src/lib/xpra-proto.js'), own = '  const own = NAME_TO_KEYCODE[keyname];', fb = '  const keycode = own != null ? own : 0;';
    ok(src.split(own).length === 2 && src.split(fb).length === 2, 'CONTROL anchor: the keycode rule is two lines in xpra-proto.js');
    const Pk = await import(pathToFileURL(MUTXC.write('src/lib/xpra-proto.js', editAnchor(editAnchor(src, own, '  const own = undefined;', "src/lib/xpra-proto.js"), fb, '  const keycode = own != null ? own : (Number(ev.keyCode) || 0);', "src/lib/xpra-proto.js"), 'browserkeycode')).href);
    ok(Pk.keyActionFor({ key: 'w', code: 'KeyW', keyCode: 87, mods: {} }).keycode === 87 && K('w', 'KeyW', 87).keycode === 25, 'CONTROL: with the browser keyCode as the X keycode, w leaves on 87 (stock KP_1 — Chrome code Numpad1); the shipped rule sends 25');
  }
  ok(caps.keymap.x11_keycodes instanceof Map && gateOf(same(caps.keymap.x11_keycodes.get(10), ['1', 'exclam'])) && gateOf(same(caps.keymap.x11_keycodes.get(38), ['a', 'A'])) && gateOf(same(caps.keymap.x11_keycodes.get(50), ['Shift_L'])) && caps.keymap.query_struct.rules === 'evdev' && caps.keymap.query_struct.layout === 'us', 'hello: the NATIVE keymap shape — x11_keycodes as a Map of integer keycodes with the shifted level, the modifiers on their own keycodes, a query_struct naming the base layout (the server PROGRAMS the X keymap from it; the keycodes-only shape is only translated onto `us`)');
  ok(K('Process', 'KeyA', 229) === null && K('Dead', 'Quote', 222) === null && K('Unidentified', '', 0) === null && P.keyActionFor({ key: 'a', code: 'KeyA', keyCode: 65, mods: {}, composing: true }) === null, 'an IME in flight (229 / composing), a dead key and an unidentified key send NOTHING — composition delivers the text');
  ok(P.clipboardShortcut({ key: 'v', control: true }) === 'paste' && P.clipboardShortcut({ key: 'V', meta: true }) === 'paste' && P.clipboardShortcut({ key: 'c', control: true }) === 'copy' && P.clipboardShortcut({ key: 'x', control: true }) === 'copy' && P.clipboardShortcut({ key: 'v' }) === null && P.clipboardShortcut({ key: 'a', control: true }) === null, 'Ctrl/⌘+V is the browser\'s (the paste event carries the text on plain http); Ctrl+C/X go to the app AND the browser; everything else is the app\'s');
  ok(S.clipboardDelivery({ secure: true, canWrite: true }) === 'api' && S.clipboardDelivery({ secure: false, canWrite: true }) === 'chip' && S.clipboardDelivery({ secure: true, canWrite: false }) === 'chip', 'a copy in the app goes to the Clipboard API only on a secure context that has it — else the click-to-copy chip, never a silent no-op (the rule is the SHARED shell\'s: every rung, RFB too)');
  // round 3, A1 (docs/design-desktop-apps-seamless §3.1): the GESTURE WINDOW — a token that follows the user's own copy chord by
  // less than Chrome's 5 s transient activation (MEASURED M1: 4800 ms ok, 5200 ms refused) is written with no click
  const G = (gestureAge, o = {}) => S.clipboardDelivery({ secure: false, canWrite: false, gestureAge, ...o });
  const gTable = [[0, 'gesture'], [23, 'gesture'], [300, 'gesture'], [4800, 'gesture'], [4999, 'gesture'], [5000, 'chip'], [5200, 'chip'], [7000, 'chip'], [null, 'chip'], [undefined, 'chip'], [-1, 'chip'], [NaN, 'chip'], [Infinity, 'chip'], ['100', 'chip']];
  ok(S.GESTURE_WINDOW_MS === 5000 && verdictOf(gTable.every(([a, want]) => G(a) === want)), 'A1 DOM-FREE: the gesture stamp\'s AGE decides execCommand vs the chip — 0/23/300/4800/4999 ms ⇒ gesture, 5000/5200/7000 ms ⇒ chip, no stamp / a negative / NaN / ∞ / a string ⇒ chip', gTable.filter(([a, want]) => G(a) !== want).map(([a, want]) => ({ age: a, want, got: G(a) })));
  ok(S.clipboardDelivery({ secure: true, canWrite: true, gestureAge: 10 }) === 'api' && S.clipboardDelivery({ secure: true, canWrite: false, gestureAge: 10 }) === 'gesture' && S.clipboardDelivery({ secure: false, canWrite: true, gestureAge: 10 }) === 'gesture', 'A1: a secure page with the API keeps the API (the gesture is not needed); a page without it uses the gesture however it is served');
  ok(!('clipboardDelivery' in P), 'A1: the delivery rule lives ONLY in the shell — the dead xpra-proto.js twin is gone (one rule, every rung)');
  const store = (v) => ({ getItem: (k) => (k === S.COPY_HINT_KEY ? v : null), setItem() {} });
  ok(S.COPY_HINT_KEY === 'vibespace.desktopCopyHintShown' && S.copyHintDue({ secure: false, storage: store(null) }) === true && S.copyHintDue({ secure: false, storage: store('1') }) === false && S.copyHintDue({ secure: true, storage: store(null) }) === false && S.copyHintDue({ secure: false, storage: null }) === false && S.copyHintDue({ secure: false, storage: { getItem() { throw new Error('denied'); } } }) === false, 'A1: the HTTPS hint is due only on a NON-secure page of a device that never showed it (a secure page, a shown one, no / an unreadable storage ⇒ not due)');
  ok(gateOf(/^https:\/\/github\.com\/ProblemFactory\/vibespace\/blob\/master\/docs\/getting-started\.md#https-for-seamless-copy$/.test(S.HTTPS_DOCS_URL)) && verdictOf(/^## HTTPS for seamless copy$/m.test(read('docs/getting-started.md'))), 'A1: the hint links the docs section that EXISTS (docs/getting-started.md "## HTTPS for seamless copy" — its GitHub anchor)');
  const fit = (pane, c) => P.fitGeometry(pane, c);
  ok(verdictOf(same(fit({ paneW: 900, paneH: 600 }, null), { x: 0, y: 0, w: 900, h: 600 })), 'fit: no hints ⇒ the whole pane at 0,0');
  ok(verdictOf(same(fit({ paneW: 900, paneH: 600 }, { increment: [9, 17], 'base-size': [10, 20], 'minimum-size': [100, 50] }), { x: 0, y: 0, w: 892, h: 598 })), 'fit: xterm-like hints snap DOWN to the cell grid from the base (10+98×9, 20+34×17)');
  ok(gateOf(same(fit({ paneW: 300, paneH: 200 }, { 'minimum-size': [400, 300] }), { x: 0, y: 0, w: 450, h: 300 })) && verdictOf(same(fit({ paneW: 3000, paneH: 2000 }, { 'maximum-size': [640, 480] }), { x: 0, y: 0, w: 640, h: 480 })), 'fit: never below the minimum, never above the maximum — and a pane below the minimum keeps its SHAPE at the fit scale (lane D (a): 300x200 under 400x300 ⇒ 450x300, the scaled picture fills the pane)');
  ok(gateOf(same(fit({ paneW: 898, paneH: 913 }, { 'minimum-size': [720, 1232], increment: [2, 2] }), { x: 0, y: 0, w: 1212, h: 1232 })) && verdictOf(same(fit({ paneW: 400, paneH: 300 }, { 'minimum-size': [400, 300] }), { x: 0, y: 0, w: 400, h: 300 })), 'fit, lane D (a) MEASURED case: a 2× calculator (720x1232) in a DPR-1 pane capped at the workspace (898x913) ⇒ 1212x1232 — the free axis snaps UP one cell, so the picture scaled by 913/1232 covers the 898 px width (was 720 wide: 116 CSS px of background either side); a pane exactly the minimum is untouched');
  { // CONTROL: the pre-lane-D fit (no aspect) leaves the scaled picture short of the pane
    const k = 913 / 1232, preW = 720 * k, nowW = 1212 * k;
    ok(898 - preW > 100 && Math.abs(898 - nowW) < 1, `CONTROL: the pre-lane-D fit (720 wide) scaled by ${k.toFixed(4)} is ${preW.toFixed(1)} CSS px in the 898 pane; ours ${nowW.toFixed(1)}`); }
  ok(verdictOf(same(fit({ paneW: 0, paneH: -5 }, { increment: [0, 0] }), { x: 0, y: 0, w: 1, h: 1 })), 'fit: degenerate panes and zero increments never produce a zero size');
  ok(gateOf(same(P.placeInside({ x: 850, y: 550, w: 200, h: 100 }, { paneW: 900, paneH: 600 }), { x: 700, y: 500, w: 200, h: 100, moved: true })) && verdictOf(same(P.placeInside({ x: -20, y: 10, w: 2000, h: 50 }, { paneW: 900, paneH: 600 }), { x: 0, y: 10, w: 2000, h: 50, moved: true })), 'a dialog is nudged INSIDE the pane; one bigger than the pane pins to the origin');
  ok(P.windowKind({}, true) === 'popup' && P.windowKind({ 'override-redirect': true }) === 'popup' && P.windowKind({ 'transient-for': 1 }) === 'dialog' && P.windowKind({ 'window-type': ['DIALOG'] }) === 'dialog' && P.windowKind({ 'window-type': ['NORMAL'] }) === 'main', 'window kinds: override-redirect ⇒ popup, transient / DIALOG ⇒ dialog, else main');
  const w = new P.WheelAccumulator();
  ok(gateOf(same(w.feed(0, 100), [])) && gateOf(same(w.feed(0, 30), [[5, 1]])) && gateOf(same(w.feed(0, -250), [[4, 2]])) && gateOf(same(w.feed(130, 0), [[7, 1]])) && gateOf(same(w.feed(0, 2, 1), [])) && verdictOf(same(w.feed(0, 1, 2), [[5, 4]])), 'the wheel: deltas accumulate to 120-unit notches ⇒ button 4/5 (vertical) and 6/7 (horizontal) clicks; line and page modes scale (a trackpad\'s small deltas add up)');
  ok(gateOf(same(P.displayPacket(['display-configure'], { width: 640, height: 480 }), ['display-configure', { 'desktop-size': [640, 480], dpi: { x: 96, y: 96 } }])) && P.displayPacket(['configure-display'], { width: 1, height: 1 })[0] === 'configure-display' && P.displayPacket([], { width: 640, height: 480 })[0] === 'desktop_size', 'the pane resize speaks 6.5.3\'s display-configure (its legacy alias when that is what the server names), else the pre-5 desktop_size');
  ok(P.keyboardConfigPacket(['keyboard-config'])[0] === 'keyboard-config' && P.keyboardConfigPacket([])[0] === 'keymap-changed', 'the keymap speaks keyboard-config on 6.5.3, keymap-changed before');
  { // THE WORK AREA FOLLOWS EVERY PANE (lane desktop-workarea, 2.369.205; the owner's 2.369.203 WeChat: root 1660×1296,
    // _NET_WORKAREA 0,0,1573,973, the app capped at it ⇒ a blank strip under it). xpra 6.5.4 computes the work area from the
    // client's screen_sizes rows ALONE (server/subsystem/display.py calculate_workarea: the size ∩ each row's last four) and
    // takes new rows only from the hello and the legacy desktop_size — modelled here as that server, fed what the client sends.
    const T654 = ['hello', 'display-configure', 'configure-display', 'desktop_size', 'keyboard-config', 'configure-window'];
    const serverAfter = (Pm, hello, sizes) => {
      let rows = Pm.helloCaps({ width: hello[0], height: hello[1] }).screen_sizes, size = hello;
      for (const [w, h] of sizes) {
        const p = Pm.displayPacket(T654, { width: w, height: h, dpi: 96 });
        if (p[0] === 'desktop_size') { rows = p[3]; if (p.length > 4) size = [p[1], p[2]]; } else size = p[1]['desktop-size'];
      }
      let wa = [0, 0, size[0], size[1]];
      for (const r of rows) { if (r.length < 10) continue; const [x, y, w, h] = r.slice(6, 10); const x2 = Math.min(wa[0] + wa[2], x + w), y2 = Math.min(wa[1] + wa[3], y + h); wa = [Math.max(wa[0], x), Math.max(wa[1], y), 0, 0]; wa[2] = x2 - wa[0]; wa[3] = y2 - wa[1]; }
      return { size, wa };
    };
    const SIZES = [1, 2, 320, 641, 974, 1573, 1574, 1660, 2560, 3321, 7680];
    let bad = null, n = 0;
    for (const w of SIZES) for (const h of SIZES) {
      n++;
      const p = P.displayPacket(T654, { width: w, height: h, dpi: 96 }), row = p[3] && p[3][0];
      const good = p[0] === 'desktop_size' && p.length === 12 && p[1] === w && p[2] === h && p[3].length === 1 && same(row.slice(1, 3), [w, h]) && same(row.slice(6, 10), [0, 0, w, h]) && same(row[5][0].slice(1, 5), [0, 0, w, h])
        && p[4] === 0 && same(p[5], []) && p[6] === w && p[7] === h && p[8] === 96 && p[9] === 96 && p[10] === 0 && same(p[11], {}) && same(p[3], P.helloCaps({ width: w, height: h }).screen_sizes);
      if (!good && !bad) bad = { w, h, p };
    }
    ok(!bad, `the display packet carries the WORK AREA for every size (${n} sizes, 1..7680 per axis): 6.5.4 names desktop_size ⇒ its FULL form — the rows (one monitor, work area 0,0,w,h — the hello's own shape), then the same desktop size / dpi it re-dispatches as a display-configure`, bad);
    const seq = [[1574, 974], [1200, 800], [1660, 1296]];
    const ours = serverAfter(P, seq[0], seq.slice(1));
    ok(gateOf(same(ours.wa, [0, 0, 1660, 1296])) && verdictOf(same(ours.size, [1660, 1296])), `the owner's sizes through the modelled 6.5.4 server: hello 1574×974 → 1200×800 → 1660×1296 ⇒ the work area ${ours.wa.join(',')} = the root`, ours);
    // CONTROL: the pre-lane rule (display-configure whenever the server names it) — the root follows, the work area stays at the hello's
    const src = read('src/lib/xpra-proto.js'), line = "  const rowsTaken = types.includes('desktop_size') || !name;";
    ok(src.split(line).length === 2, 'CONTROL anchor: the rows rule is one line in xpra-proto.js');
    const Ppre = await import(pathToFileURL(MUTXC.write('src/lib/xpra-proto.js', editAnchor(src, line, '  const rowsTaken = !name;', "src/lib/xpra-proto.js"), 'workarea')).href);
    const pre = serverAfter(Ppre, seq[0], seq.slice(1));
    ok(gateOf(same(pre.size, [1660, 1296])) && gateOf(same(pre.wa, [0, 0, 1574, 974])) && Ppre.displayPacket(T654, { width: 1660, height: 1296 })[0] === 'display-configure', `CONTROL: the pre-lane packet on the same sizes — root ${pre.size.join('×')}, work area ${pre.wa.join(',')} (the hello's: the owner's blank strip)`, pre);
    ok(P.displayPacket(T654, { width: 640, height: 480, dpi: 143.6 })[8] === 144, 'the legacy form\'s dpi fields are whole numbers (xpra reads them as u16; the worker\'s rencode writes every number as an int)');
  }
  const ime = new P.ImeKeymap();
  const p1 = ime.plan('a中文');
  ok(gateOf(p1.changed) && gateOf(same(p1.rows, [['U4E2D', 8], ['U6587', 120]])) && p1.keys.length === 3 && p1.keys[0].keyname === 'a' && p1.keys[0].keycode === 38 && p1.keys[1].keycode === 8 && p1.rest === '', 'IME: composed characters outside the keymap get PUBLISHED keycode rows (U<hex> on the stock-NoSymbol slots, 8 first) before their presses; a keymap character presses its own keycode');
  const p0 = ime.plan('A!');
  ok(gateOf(same(p0.keys.map((k) => [k.keyname, k.keycode, k.modifiers]), [['a', 38, ['shift']], ['exclam', 10, ['shift']]])) && !p0.changed, 'IME: an upper-case letter and a shifted symbol press their base keycode WITH shift (nothing to publish)');
  const kc = P.keyboardConfigPacket(['keyboard-config'], { extra: p1.rows });
  ok(kc[1].x11_keycodes instanceof Map && gateOf(same(kc[1].x11_keycodes.get(8), ['U4E2D'])) && gateOf(kc[1].keycodes.some((r) => same(r, [8, 'U4E2D', 8, 0, 0]))) && kc[1].force === true && kc[1].query_struct.layout === 'us', 'keyboard-config with IME rows: the x11 map AND the gtk rows carry them, force set, the query struct kept');
  const p2 = ime.plan('中');
  ok(!p2.changed && p2.keys[0].keycode === 8, 'IME: a character already published needs no new table');
  for (let i = 0; i < 40; i++) ime.plan(String.fromCodePoint(0x4e00 + i));
  ok(ime.slots.size === P.IME_KEYCODES.length && verdictOf([...ime.slots.values()].every((kc) => P.IME_KEYCODES.includes(kc))), `IME: the table rolls over its ${P.IME_KEYCODES.length} slots — a slot\'s old name leaves when it is reused`);
  // ONE BATCH NEVER MOVES A SLOT IT PRESSES (lane xpra-ime-mac, MEASURED on a real Chrome: two tables back to back that move a
  // slot made Chrome read the earlier press with the later table — 一丁 typed as 一万): more new characters than slots ⇒ the
  // head that fits + `rest`; without `mayEvict` (the last table is too fresh) nothing published is moved
  const big = new P.ImeKeymap();
  const long = Array.from({ length: 20 }, (_, i) => String.fromCodePoint(0x5000 + i)).join('');
  const b1 = big.plan(long);
  ok(b1.keys.length === P.IME_KEYCODES.length && new Set(b1.keys.map((k) => k.keycode)).size === b1.keys.length && b1.rest === long.slice(P.IME_KEYCODES.length) && verdictOf(b1.changed), `IME batch: 20 new characters ⇒ the first ${P.IME_KEYCODES.length} on distinct slots, the other ${20 - P.IME_KEYCODES.length} left for a later batch`, { keys: b1.keys.length, rest: [...b1.rest].length });
  const b2 = big.plan(b1.rest, { mayEvict: false });
  ok(b2.keys.length === 0 && b2.rest === b1.rest && !b2.changed, 'IME batch: with the last table too fresh, a batch that would move a slot presses nothing and keeps all of its text for later');
  const b3 = big.plan(b1.rest);
  ok(b3.keys.length === 20 - P.IME_KEYCODES.length && b3.rest === '' && gateOf(b3.changed) && verdictOf(b3.keys.every((k) => big.slots.get(k.keyname) === k.keycode)), 'IME batch: once the table may move, the rest lands on reused slots (their old names leave the table)');
  const repeat = new P.ImeKeymap().plan('中中中a中');
  ok(repeat.keys.length === 5 && new Set(repeat.keys.filter((k) => k.keyname === 'U4E2D').map((k) => k.keycode)).size === 1 && repeat.rest === '', 'IME batch: a repeated character presses its one slot again (a batch is bounded by NEW characters, not by length)');
  ok(gateOf(same(P.keyAction(3, { keyname: 'a', keyval: 97, string: 'a', keycode: 65, modifiers: ['shift'] }, true), ['key-action', 3, 'a', true, ['shift'], 97, 'a', 65, 0])) && gateOf(same(P.buttonAction(3, 1, false, [5, 6, 1, 2], []), ['button-action', 3, 1, false, [5, 6, 1, 2], [], []])) && gateOf(same(P.pointerPosition(3, [5, 6, 1, 2], ['control']), ['pointer-position', 3, [5, 6, 1, 2], ['control'], []])) && gateOf(same(P.mapWindow(3, { x: 0, y: 0, w: 10, h: 20 }), ['map-window', 3, 0, 0, 10, 20, {}])) && gateOf(same(P.configureWindow(3, { x: 0, y: 0, w: 10, h: 20 }), ['configure-window', 3, 0, 0, 10, 20, {}, 0, {}, false])) && gateOf(same(P.damageAck(7, 3, 10, 20, 4, ''), ['damage-sequence', 7, 3, 10, 20, 4, ''])) && gateOf(same(P.focusPacket(3), ['focus', 3, []])) && verdictOf(same(P.pingEcho(12, 'sid'), ['ping_echo', 12, 0, 0, 0, 0, 'sid'])), 'the packet forms are xpra-html5 v21\'s (read from its Client.js on this box)');
  const tok = P.clipboardToken('hi');
  ok(tok[0] === 'clipboard-token' && tok[1] === 'CLIPBOARD' && tok[3] === 'UTF8_STRING' && tok[5] === 8 && tok[6] === 'bytes' && str(tok[7]) === 'hi' && tok[8] === true && tok[9] === true && tok[10] === true && gateOf(same(P.clipboardNone(4, 'CLIPBOARD'), ['clipboard-contents-none', 4, 'CLIPBOARD'])) && str(P.clipboardContents(4, 'CLIPBOARD', 'x')[6]) === 'x', 'clipboard packets: a greedy token carrying UTF8_STRING bytes; contents / contents-none answer a request');
  ok(gateOf(same(P.parseClipboardToken(['clipboard-token', 'CLIPBOARD', ['UTF8_STRING'], 'UTF8_STRING', 'UTF8_STRING', 8, 'bytes', bytes('yo'), true, true, true]), { selection: 'CLIPBOARD', text: 'yo' })) && P.parseClipboardToken(['clipboard-token', 'PRIMARY', [], 'UTF8_STRING', 'UTF8_STRING', 8, 'bytes', bytes('yo')]).text === null && P.parseClipboardToken(['clipboard-token', 'CLIPBOARD', [], 'image/png', 'image/png', 8, 'bytes', bytes('..')]).text === null && P.parseClipboardToken(['clipboard-token', 'CLIPBOARD', []]).text === null, 'a token yields text only for CLIPBOARD with a text-ish type and data');
  ok(gateOf(same(P.pointerCoords(10.4, 20.6, { x: 3, y: 4 }), [10, 21, 7, 17])) && gateOf(same(P.pointerCoords(1, 2, null), [1, 2])) && P.xButton(0) === 1 && P.xButton(1) === 2 && P.xButton(2) === 3, 'pointer coords are [root, root, window-relative] rounded; DOM buttons map to X buttons');
  ok(P.mimeFor('png/P') === 'image/png' && P.mimeFor('jpeg') === 'image/jpeg' && P.mimeFor('webp') === 'image/webp' && P.mimeFor('h264') === null, 'mime per coding; video codings are not painted');
}

console.log('§2 the session over a fake worker (xpra-client.js)');
{
  const events = { status: [], windows: [], paints: [], titles: [], icons: [], clips: [], cursors: [] };
  const delays = new Map(); // bytes text → decode delay ms (out-of-order decoding)
  const decode = async (b, mime) => { const s = str(b); await sleep(delays.get(s) || 0); return { bitmap: s, mime, close() { this.closed = true; } }; };
  const client = C.createXpraClient({
    url: 'ws://box.example:3456/api/desktop/app-1/stream?viewer=v1', workerUrl: '/api/desktop/app-1/xpra-ui/js/Protocol.js', screen: { width: 900, height: 600 },
    Worker: FakeWorker, decode, log: null, pasteKeyDelayMs: 5,
    on: { status: (s, d) => events.status.push([s, d]), window: (k, w) => events.windows.push([k, w.wid, w.kind, w.x, w.y, w.w, w.h]), paint: (w, op) => events.paints.push([w.wid, op.type, op.type === 'image' ? op.img.bitmap : op.moves]), title: (t) => events.titles.push(t), icon: (i) => events.icons.push(i), clipboard: (t) => events.clips.push(t), cursor: (c) => events.cursors.push(c) },
  });
  client.connect();
  const wk = await until(() => FakeWorker.instances[0]);
  await until(() => wk.opened);
  ok(wk.url === '/api/desktop/app-1/xpra-ui/js/Protocol.js' && wk.opened === 'ws://box.example:3456/api/desktop/app-1/stream?viewer=v1', 'the worker is the upstream Protocol.js served under our auth, opened on the ONE bridge url');
  const hello = await until(() => wk.sent('hello')[0]);
  ok(!!hello && hello[1].rencodeplus === true && verdictOf(same(hello[1].display.desktop_size, [900, 600])), 'the socket opening ⇒ ONE hello with the caps, the pane as the desktop size');
  wk.feed(['hello', { version: '6.5.3', 'packet-types': ['keyboard-config', 'display-configure', 'draw', 'ping'], rencodeplus: true }]);
  ok(client.state === 'connected' && gateOf(same(events.status.map((e) => e[0]), ['connecting', 'connected'])) && wk.sent('keyboard-config').length === 1 && verdictOf(wk.sent('keyboard-config')[0][1].keycodes.some((r) => r[1] === 'a')), 'the server hello ⇒ connected, and the keymap is published as keyboard-config (6.5.3 names it)');
  // (a) the FIRST top-level window is FIT to the pane and mapped at 0,0 — never small in a corner
  wk.feed(['new-window', 1, 100, 80, 300, 200, { title: 'Calc', 'size-constraints': { increment: [9, 17], 'base-size': [10, 20], 'minimum-size': [100, 50] }, 'window-type': ['NORMAL'] }]);
  ok(gateOf(same(wk.sent('map-window')[0], ['map-window', 1, 0, 0, 892, 598, {}])) && verdictOf(same(wk.sent('focus')[0], ['focus', 1, []])), 'the first top-level window: map-window at 0,0 with the FITTED size (892×598 under xterm-like hints), then focus');
  ok(gateOf(same(events.windows[0], ['new', 1, 'main', 0, 0, 892, 598])) && gateOf(same(events.titles, ['Calc'])) && client.mainWid === 1, 'the view learns a main window of the fitted geometry and the app\'s own title');
  // (b) a dialog keeps its size and is nudged inside; a popup is drawn where X put it and never mapped
  wk.feed(['new-window', 2, 850, 550, 200, 100, { title: 'Save as', 'transient-for': 1, 'window-type': ['DIALOG'] }]);
  const lastNew = () => events.windows.filter((e) => e[0] === 'new').slice(-1)[0];
  ok(gateOf(same(wk.sent('map-window')[1], ['map-window', 2, 700, 500, 200, 100, {}])) && gateOf(same(lastNew(), ['new', 2, 'dialog', 700, 500, 200, 100])) && verdictOf(same(events.titles, ['Calc'])), 'a dialog: its own size, nudged INSIDE the pane (700,500), mapped there; the title bar keeps the main window\'s title');
  wk.feed(['new-override-redirect', 3, 20, 30, 100, 50, {}]);
  ok(wk.sent('map-window').length === 2 && gateOf(same(lastNew(), ['new', 3, 'popup', 20, 30, 100, 50])) && client.focusedWid === 2, 'a popup (override-redirect) is not mapped, keeps X\'s geometry, does not take focus');
  // (c) draws are painted IN ORDER under an out-of-order decoder, and every draw is acked
  delays.set('first', 40); delays.set('second', 0);
  wk.feed(['draw', 1, 0, 0, 10, 10, 'png', bytes('first'), 1, 40, {}]);
  wk.feed(['draw', 1, 10, 10, 5, 5, 'webp', bytes('second'), 2, 20, {}]);
  wk.feed(['draw', 1, 0, 0, 1, 1, 'void', bytes(''), 3, 0, {}]);
  wk.feed(['draw', 1, 0, 0, 50, 50, 'scroll', [[0, 10, 50, 40, 0, -10]], 4, 0, {}]);
  wk.feed(['draw', 1, 0, 0, 5, 5, 'h264', bytes('video'), 5, 0, {}]);
  wk.feed(['draw', 9, 0, 0, 5, 5, 'png', bytes('x'), 6, 0, {}]);
  await until(() => wk.sent('damage-sequence').length >= 6, 2000);
  const acks = wk.sent('damage-sequence');
  ok(verdictOf(same(events.paints.filter((p) => p[0] === 1).map((p) => p[1] === 'image' ? p[2] : p[1]), ['first', 'second', 'scroll'])), 'draws on one window are PAINTED IN ORDER although the first decode finished last (the promise chain)', events.paints);
  ok(acks.filter((a) => a[2] === 1).map((a) => a[1]).join() === '1,2,3,4,5' && gateOf(acks.filter((a) => a[2] === 1 && a[1] <= 4).every((a) => a[5] >= 0 && a[6] === '')) && acks.find((a) => a[1] === 5)[5] === -1 && gateOf(/unsupported encoding h264/.test(acks.find((a) => a[1] === 5)[6])) && acks.find((a) => a[1] === 6)[5] === -1 && verdictOf(/no such window/.test(acks.find((a) => a[1] === 6)[6])), 'every draw is ACKED in sequence: decode time for the painted ones (void and scroll too), -1 + the reason for an unsupported coding and for an unknown window', acks);
  ok(events.paints.find((p) => p[1] === 'scroll')[2][0][5] === -10, 'a scroll draw hands the view its copy moves verbatim');
  // (d) metadata: title/icon only for the MAIN window; a new size hint refits it
  wk.feed(['window-metadata', 1, { title: 'Calc — 2+2' }]);
  wk.feed(['window-metadata', 2, { title: 'Save as (2)' }]);
  wk.feed(['window-icon', 2, 16, 16, 'png', bytes('PNG2')]);
  wk.feed(['window-icon', 1, 16, 16, 'png', bytes('PNG1')]);
  ok(gateOf(same(events.titles, ['Calc', 'Calc — 2+2'])) && events.icons.length === 1 && str(events.icons[0].data) === 'PNG1', 'window-metadata title and window-icon reach the caller for the main window only');
  wk.feed(['window-metadata', 1, { 'size-constraints': { increment: [10, 10], 'base-size': [0, 0] } }]);
  ok(verdictOf(same(wk.sent('configure-window').slice(-1)[0], ['configure-window', 1, 0, 0, 900, 600, {}, 0, {}, false])), 'a new size hint on the main window ⇒ a fresh fit sent as configure-window');
  wk.feed(['window-move-resize', 2, 650, 480, 220, 110, 3]);
  wk.feed(['window-resized', 1, 895, 595, 4]); // X's snap of our 900x600 fit — within one 10 px increment, so the belt leaves it
  const w1 = client.windows.get(1), w2 = client.windows.get(2);
  ok(w2.x === 650 && w2.w === 220 && w1.w === 895 && w1.h === 595 && w1.x === 0 && events.windows.filter((e) => e[0] === 'geometry').length >= 3, 'the server\'s own move/resize confirmations update the geometry the view draws with');
  // (e) ping / cursor
  wk.feed(['ping', 12345, 0, 'sid-9']); // [ping, echotime, server_time, sid] — the upstream reads the sid at index 3
  ok(verdictOf(same(wk.sent('ping_echo')[0], ['ping_echo', 12345, 0, 0, 0, 0, 'sid-9'])), 'a server ping is echoed with its sid');
  wk.feed(['cursor', 'png', 0, 0, 12, 12, 3, 4, 0, bytes('CUR')]);
  wk.feed(['cursor']);
  ok(events.cursors.length === 2 && events.cursors[0].xhot === 3 && str(events.cursors[0].data) === 'CUR' && events.cursors[1] === null, 'a cursor packet and a cursor reset reach the view');
  // (f) the clipboard both ways, deduped
  wk.feed(['clipboard-request', 7, 'CLIPBOARD', 'UTF8_STRING']);
  ok(verdictOf(same(wk.sent('clipboard-contents-none')[0], ['clipboard-contents-none', 7, 'CLIPBOARD'])), 'a request before any paste is answered contents-none');
  const tokenIn = (s) => ['clipboard-token', 'CLIPBOARD', ['UTF8_STRING', 'text/plain'], 'UTF8_STRING', 'UTF8_STRING', 8, 'bytes', bytes(s), true, true, true];
  wk.feed(tokenIn('copied in the app'));
  wk.feed(tokenIn('copied in the app'));
  wk.feed(['clipboard-token', 'PRIMARY', ['UTF8_STRING'], 'UTF8_STRING', 'UTF8_STRING', 8, 'bytes', bytes('a selection'), true, true, true]);
  wk.feed(['clipboard-token', 'CLIPBOARD', ['image/png'], 'image/png', 'image/png', 8, 'bytes', bytes('PNG'), true, true, true]);
  ok(verdictOf(same(events.clips, ['copied in the app'])), 'a text token on CLIPBOARD surfaces ONCE; a repeat, a PRIMARY selection and an image do not');
  ok(client.pasteText('pasted from the browser') === true && str(wk.sent('clipboard-token')[0][7]) === 'pasted from the browser', 'a paste from the browser is a greedy token with the text');
  await sleep(30);
  const keysAfterPaste = wk.sent('key-action').slice(-4);
  ok(keysAfterPaste.length === 4 && keysAfterPaste[0][2] === 'Control_L' && keysAfterPaste[0][3] === true && keysAfterPaste[1][2] === 'v' && gateOf(same(keysAfterPaste[1][4], ['control'])) && keysAfterPaste[2][3] === false && keysAfterPaste[3][2] === 'Control_L' && keysAfterPaste[3][3] === false, '…followed, after the token has had time to land, by the app\'s own Ctrl+V (press v with control, release both)');
  wk.feed(['clipboard-request', 8, 'CLIPBOARD', 'UTF8_STRING']);
  ok(str(wk.sent('clipboard-contents')[0][6]) === 'pasted from the browser', 'a later request is answered with the last pasted text');
  wk.feed(tokenIn('pasted from the browser'));
  ok(verdictOf(same(events.clips, ['copied in the app'])), 'an echo of our own token is not surfaced as a copy');
  // (g) the pane resizes ⇒ display-configure then the main window refits
  wk.posted.length = 0;
  client.resize(640, 480);
  const resizeSends = wk.all.map((p) => p[0]);
  ok(gateOf(same(resizeSends, ['display-configure', 'configure-window', 'configure-window'])) && gateOf(same(wk.all[0][1]['desktop-size'], [640, 480])) && gateOf(same(wk.all[1].slice(1, 6), [1, 0, 0, 640, 480])) && verdictOf(same(wk.all[2].slice(1, 6), [2, 420, 370, 220, 110])), 'resize ⇒ display-configure (the virtual screen follows the pane) THEN configure-window (the app follows the pane), in that order — and the dialog now overflowing the smaller pane is nudged back inside (650,480 ⇒ 420,370)', wk.all.map((p) => p.slice(0, 6)));
  client.resize(640, 480);
  ok(wk.all.length === 3, 'the same size again sends nothing');
  // (h) keys, pointer, wheel
  wk.posted.length = 0;
  ok(client.keyDown({ key: 'a', code: 'KeyA', keyCode: 65, mods: {} }) === 'sent' && verdictOf(same(wk.all[0], ['key-action', 2, 'a', true, [], 97, 'a', 38, 0])), 'a key goes to the FOCUSED window (the dialog took focus when it mapped)');
  ok(client.keyDown({ key: 'v', code: 'KeyV', keyCode: 86, mods: { control: true } }) === 'paste' && wk.all.length === 1, 'Ctrl+V sends NOTHING and answers paste (the browser must fire its paste event)');
  ok(client.keyDown({ key: 'c', code: 'KeyC', keyCode: 67, mods: { control: true } }) === 'copy' && wk.all.length === 2 && verdictOf(same(wk.all[1][4], ['control'])), 'Ctrl+C goes to the app (it copies) and answers copy (the browser keeps its event too)');
  ok(client.keyUp({ key: 'a', code: 'KeyA', keyCode: 65, mods: {} }) === 'sent' && wk.all[2][3] === false, 'a key release is sent as pressed=false');
  wk.posted.length = 0;
  ok(client.typeText('中a') === 2 && wk.all[0][0] === 'keyboard-config' && gateOf(wk.all[0][1].keycodes.some((r) => same(r, [8, 'U4E2D', 8, 0, 0]))) && gateOf(same(wk.all[0][1].x11_keycodes.get(8), ['U4E2D'])) && wk.all.slice(1).length === 4 && wk.all[1][2] === 'U4E2D' && wk.all[1][7] === 8 && wk.all[3][2] === 'a' && wk.all[3][7] === 38, 'IME text: the keymap with the new U<hex> row is published FIRST (gtk rows + x11 map), then press/release per character');
  wk.posted.length = 0;
  client.typeText('中');
  ok(wk.all.length === 2 && wk.all[0][0] === 'key-action', 'a character already published needs no new table');
  wk.posted.length = 0;
  ok(client.keyDown({ key: 'é', code: 'KeyE', keyCode: 69, mods: { altGraph: true } }) === 'sent' && wk.all[0][0] === 'keyboard-config' && gateOf(same(wk.all[0][1].x11_keycodes.get(120), ['eacute'])) && wk.all[1][2] === 'eacute' && wk.all[1][7] === 120 && wk.all[2][3] === false && wk.all.length === 3, 'a key the US keymap lacks (é via AltGr) goes publish-then-press from keyDown (the html5 shape would drop it)');
  ok(client.keyUp({ key: 'é', code: 'KeyE', keyCode: 69, mods: {} }) === 'sent' && wk.all.length === 3, 'its keyUp sends nothing more (the press already released)');
  // A LONG COMMIT IN BATCHES, IN ORDER (lane xpra-ime-mac): more new characters than IME slots ⇒ one table + its presses now,
  // the rest one gap later (a table that moves a slot right behind the last one is read by a real Chrome for the EARLIER
  // presses); a key pressed meanwhile waits behind the rest; a reconnect's first keymap republishes the rows already used
  {
    const imeRun = async (CC) => {
      FakeWorker.instances.length = 0;
      const c = CC.createXpraClient({ url: 'ws://x/s', workerUrl: '/w.js', screen: { width: 900, height: 600 }, Worker: FakeWorker, decode: async () => ({ close() {} }), log: null, imeGapMs: 40 });
      c.connect();
      const w = await until(() => FakeWorker.instances[0]);
      await until(() => w.sent('hello').length);
      w.feed(['hello', { 'packet-types': ['keyboard-config', 'display-configure'] }]);
      w.feed(['new-window', 4, 0, 0, 400, 300, { title: 'Docs', 'window-type': ['NORMAL'] }]);
      await sleep(20);
      w.posted.length = 0;
      const long = Array.from({ length: 20 }, (_, i) => String.fromCodePoint(0x6000 + i)).join('');
      const n = c.typeText(long);
      const now = w.all.map((q) => (q[0] === 'key-action' ? `${q[2]}${q[3] ? '+' : '-'}` : q[0]));
      c.keyDown({ key: 'a', code: 'KeyA', keyCode: 65, mods: {} }); c.keyUp({ key: 'a', code: 'KeyA', keyCode: 65, mods: {} });
      await sleep(160);
      const all = w.all.map((q) => (q[0] === 'key-action' ? `${q[2]}${q[3] ? '+' : '-'}` : q[0]));
      const typed = all.filter((x) => x.endsWith('+')).map((x) => x.slice(0, -1));
      w.posted.length = 0;
      w.feed(['hello', { 'packet-types': ['keyboard-config', 'display-configure'] }]); // what a reconnect's server hello starts
      const again = w.sent('keyboard-config')[0];
      c.close();
      return { n, now, all, typed, want: [...long].map((ch) => P.charKeysym(ch).keyname).concat('a'), again: again ? [...again[1].x11_keycodes.entries()].filter(([kc]) => P.IME_KEYCODES.includes(kc)).length : -1 };
    };
    const r = await imeRun(C);
    ok(r.n === 20 && r.now.filter((x) => x === 'keyboard-config').length === 1 && r.now.length === 1 + 2 * P.IME_KEYCODES.length, `a 20-character commit: ONE table + ${P.IME_KEYCODES.length} presses at once (the slots it has), nothing else yet`, r.now.length);
    ok(gateOf(same(r.typed, r.want)) && r.all.filter((x) => x === 'keyboard-config').length === 2, 'one gap later the second table and the other 7 presses — and the key pressed meanwhile (a) comes AFTER them: every character once, in order', { typed: r.typed.join(' ') });
    ok(r.again === P.IME_KEYCODES.length, `a reconnect's first keyboard-config republishes the ${P.IME_KEYCODES.length} IME rows the client already uses (else a slot it counts as published would press NoSymbol)`, r.again);
    // CONTROLS on copies of the client: the rest dropped; the key not held behind the rest; the post-hello keymap without the rows
    const csrc = read('src/lib/xpra-client.js');
    const REST = '    if (plan.rest) {', HOLD = '  const keyOut = (k, pressed) => { if (held) held.push', AGAIN = '        send(P.keyboardConfigPacket(packetTypes, { layout, extra: ime.slots.size ? [...ime.slots.entries()] : null }));';
    ok(verdictOf([REST, HOLD, AGAIN].every((l) => csrc.split(l).length === 2)), 'CONTROL anchors: the rest, the hold and the republish are one line each in xpra-client.js');
    const r1 = await imeRun(await import(pathToFileURL(MUTXC.write('src/lib/xpra-client.js', editAnchor(csrc, REST, '    if (false) {', "src/lib/xpra-client.js"), 'imerest')).href));
    ok(r1.typed.length === P.IME_KEYCODES.length + 1, `CONTROL: without the later batch the commit loses ${20 - P.IME_KEYCODES.length} characters (${r1.typed.length - 1} of 20 typed)`, r1.typed.length);
    const r2 = await imeRun(await import(pathToFileURL(MUTXC.write('src/lib/xpra-client.js', editAnchor(csrc, HOLD, '  const keyOut = (k, pressed) => { if (false) held.push', "src/lib/xpra-client.js"), 'imehold')).href));
    ok(r2.typed.length === 21 && r2.typed.indexOf('a') === P.IME_KEYCODES.length, `CONTROL: without the hold, the key pressed during the gap overtakes the rest (a typed ${r2.typed.indexOf('a') + 1}th of 21)`, r2.typed.indexOf('a'));
    const r3 = await imeRun(await import(pathToFileURL(MUTXC.write('src/lib/xpra-client.js', editAnchor(csrc, AGAIN, '        send(P.keyboardConfigPacket(packetTypes, { layout }));', "src/lib/xpra-client.js"), 'imeagain')).href));
    ok(r3.again === 0, 'CONTROL: the pre-lane post-hello keymap carries no IME row', r3.again);
  }
  // A ⌘ CHORD FROM A MAC IS A TAP (lane xpra-ime-mac, inc-mvaddc4m-6m0t's ⌘+a): a Mac browser never fires the keyup of a key
  // pressed under ⌘ — the client releases it at once; a plain key, a non-Mac client and the ⌘ key itself keep the real key-up
  {
    const tapRun = async (CC, mac, mods, key = 'a', code = 'KeyA') => {
      FakeWorker.instances.length = 0;
      const c = CC.createXpraClient({ url: 'ws://x/s', workerUrl: '/w.js', screen: { width: 900, height: 600 }, Worker: FakeWorker, decode: async () => ({ close() {} }), log: null, mac: () => mac });
      c.connect();
      const w = await until(() => FakeWorker.instances[0]);
      await until(() => w.sent('hello').length);
      w.feed(['hello', { 'packet-types': ['keyboard-config', 'display-configure'] }]);
      w.feed(['new-window', 4, 0, 0, 400, 300, { title: 'Docs', 'window-type': ['NORMAL'] }]);
      await sleep(20);
      w.posted.length = 0;
      const ev = { key, code, keyCode: 65, mods };
      const r = c.keyDown(ev);
      const atDown = w.sent('key-action').map((q) => `${q[2]}${q[3] ? '+' : '-'}`);
      const up = c.keyUp(ev);
      const atUp = w.sent('key-action').map((q) => `${q[2]}${q[3] ? '+' : '-'}`);
      c.close();
      return { r, up, atDown, atUp };
    };
    const t1 = await tapRun(C, true, { meta: true });
    ok(t1.r === 'sent' && gateOf(same(t1.atDown, ['a+', 'a-'])) && verdictOf(same(t1.atUp, ['a+', 'a-'])), `a Mac client's ⌘+a: press AND release at the keydown (${t1.atDown.join(' ')}); the keyup that may never come adds nothing`, t1);
    const t2 = await tapRun(C, true, {});
    ok(gateOf(same(t2.atDown, ['a+'])) && verdictOf(same(t2.atUp, ['a+', 'a-'])), `RED-side: a plain a on the same Mac client still waits for its keyup (${t2.atDown.join(' ')} → ${t2.atUp.join(' ')})`, t2);
    const t3 = await tapRun(C, false, { meta: true });
    ok(gateOf(same(t3.atDown, ['a+'])) && verdictOf(same(t3.atUp, ['a+', 'a-'])), `a Linux / Windows client's Super+a keeps its real key-up (${t3.atDown.join(' ')} → ${t3.atUp.join(' ')})`, t3);
    const t4 = await tapRun(C, true, { meta: true }, 'Meta', 'MetaLeft');
    ok(gateOf(same(t4.atDown, ['Super_L+'])) && verdictOf(same(t4.atUp, ['Super_L+', 'Super_L-'])), 'the ⌘ key itself is held as pressed (a modifier is never tapped)', t4);
    // CONTROL on a copy: without the tap line the Mac ⌘+a press stays down until a keyup a Mac never sends
    const csrc = read('src/lib/xpra-client.js'), TAP = "    if ((ev?.viewerMeta ?? ev?.mods?.meta) && (typeof mac === 'function' ? mac() : mac) && !P.MODIFIER_KEYNAMES.has(k.keyname)) {";
    ok(csrc.split(TAP).length === 2, 'CONTROL anchor: the tap is one line in xpra-client.js');
    const t0 = await tapRun(await import(pathToFileURL(MUTXC.write('src/lib/xpra-client.js', editAnchor(csrc, TAP, '    if (false) {', "src/lib/xpra-client.js"), 'mactap')).href), true, { meta: true });
    ok(verdictOf(same(t0.atDown, ['a+'])), `CONTROL: the pre-lane client leaves ⌘+a pressed at the keydown (${t0.atDown.join(' ')}) — X holds it and autorepeats`, t0);
    // lane xpra-mac-modifiers: ⌘+a (tapped; its keyup never comes), THEN a plain a — the fresh press clears the stale mark, so
    // the plain a's own keyup releases it (the .286 mark swallowed that keyup: X held a and autorepeated it)
    const againRun = async (CC) => {
      FakeWorker.instances.length = 0;
      const c = CC.createXpraClient({ url: 'ws://x/s', workerUrl: '/w.js', screen: { width: 900, height: 600 }, Worker: FakeWorker, decode: async () => ({ close() {} }), log: null, mac: () => true });
      c.connect();
      const w = await until(() => FakeWorker.instances[0]);
      await until(() => w.sent('hello').length);
      w.feed(['hello', { 'packet-types': ['keyboard-config', 'display-configure'] }]);
      w.feed(['new-window', 4, 0, 0, 400, 300, { title: 'Docs', 'window-type': ['NORMAL'] }]);
      await sleep(20);
      w.posted.length = 0;
      c.keyDown({ key: 'a', code: 'KeyA', keyCode: 65, mods: { control: true }, viewerMeta: true });
      c.keyDown({ key: 'a', code: 'KeyA', keyCode: 65, mods: {} });
      c.keyUp({ key: 'a', code: 'KeyA', keyCode: 65, mods: {} });
      const seq = w.sent('key-action').map((q) => `${q[2]}${q[3] ? '+' : '-'}`);
      c.close();
      return seq;
    };
    const s1 = await againRun(C);
    ok(verdictOf(same(s1, ['a+', 'a-', 'a+', 'a-'])), `a Mac viewer's ⌘+a, then a plain a: the plain a's own keyup releases it (${s1.join(' ')}) — the tapped press's mark is cleared by the next press of that key`, s1);
    const FRESH = '    foreignDown.delete(ev?.code || ev?.key); // a FRESH press:';
    ok(csrc.split(FRESH).length === 2, 'CONTROL anchor: the stale-mark clear is one line');
    const s0 = await againRun(await import(pathToFileURL(MUTXC.write('src/lib/xpra-client.js', editAnchor(csrc, FRESH, '    void 0; //', "src/lib/xpra-client.js"), 'stalemark')).href));
    ok(verdictOf(same(s0, ['a+', 'a-', 'a+'])), `CONTROL: without it the stale mark swallows the plain a's keyup (${s0.join(' ')}) — X holds a and autorepeats it`, s0);
  }
  wk.posted.length = 0;
  client.pointerButton(50, 40, 0, true, {});
  ok(verdictOf(same(wk.all, [['button-action', 3, 1, true, [50, 40, 30, 10], [], []]])), 'a press on the popup: button-action to wid 3 with root + window coords, no focus change (popups never take focus)');
  wk.posted.length = 0;
  client.pointerButton(300, 300, 2, true, { shift: true });
  ok(gateOf(same(wk.all[0], ['focus', 1, []])) && gateOf(same(wk.all[1], ['button-action', 1, 3, true, [300, 300, 300, 300], ['shift'], []])) && client.focusedWid === 1, 'a press on the main window focuses it first (focus packet), then the right button with the modifiers');
  wk.posted.length = 0;
  client.pointerMove(430, 380, {});
  ok(verdictOf(same(wk.all, [['pointer-position', 2, [430, 380, 10, 10], [], []]])), 'a move over the dialog (topmost there — at 420,370 since the pane shrank) reports window-relative coords from the window\'s geometry');
  wk.posted.length = 0;
  client.wheel(300, 300, 0, 240, 0, {});
  ok(wk.all.length === 4 && gateOf(wk.all.every((p) => p[0] === 'button-action' && p[2] === 5)) && wk.all[0][3] === true && wk.all[1][3] === false, 'a 240 px wheel ⇒ two button-5 clicks (press+release each)');
  // (i) view-only drops every input at the source (the bridge would drop it anyway)
  client.viewOnly = true; wk.posted.length = 0;
  ok(client.keyDown({ key: 'a', code: 'KeyA', keyCode: 65, mods: {} }) === null && client.keyDown({ key: 'v', code: 'KeyV', keyCode: 86, mods: { control: true } }) === 'paste' && client.typeText('x') === 0 && client.pasteText('nope') === false && (client.pointerMove(1, 1), client.pointerButton(1, 1, 0, true), client.wheel(1, 1, 0, 120), wk.all.length === 0), 'view-only: keys, text, paste, pointer and wheel send nothing (Ctrl+V still answers paste so the browser keeps working)');
  client.viewOnly = false;
  // (j) losing the main window; the app closing everything
  wk.feed(['lost-window', 1]);
  ok(events.windows.slice(-1)[0][0] === 'lost' && client.mainWid === 0 && events.titles.slice(-1)[0] === '', 'losing the main window: the view is told, no other main-kind window ⇒ no main, the title is cleared');
  wk.feed(['lost-window', 2]); wk.feed(['lost-window', 3]);
  ok(client.windows.size === 0, 'every window can go');
  // (k) a disconnect names its reason; nothing is sent after
  wk.feed(['disconnect', 'server shutdown', 'bye']);
  ok(client.state === 'closed' && client.closedReason === 'server shutdown / bye' && gateOf(same(events.status.slice(-1)[0], ['closed', 'server shutdown / bye'])) && verdictOf(wk.terminated), 'a disconnect packet closes the session with ITS reason, and the worker is terminated');
  ok(client.send(['ping', 1]) === false, 'nothing is sent after the close');
  // (l) no hello ⇒ a named close; a worker that fails to load ⇒ a named close
  const ev2 = [];
  const c2 = C.createXpraClient({ url: 'ws://x/y', workerUrl: '/w', screen: { width: 10, height: 10 }, Worker: FakeWorker, decode, helloTimeoutMs: 60, on: { status: (s, d) => ev2.push([s, d]) } });
  c2.connect();
  await sleep(120);
  ok(c2.state === 'closed' && verdictOf(/no hello from the xpra server within 0 s/.test(c2.closedReason)), 'no server hello within the deadline ⇒ closed with that reason');
  class BrokenWorker { constructor() { throw new Error('404 on the worker script'); } }
  const c3 = C.createXpraClient({ url: 'ws://x/y', workerUrl: '/w', screen: { width: 10, height: 10 }, Worker: BrokenWorker, decode });
  c3.connect();
  ok(c3.state === 'closed' && verdictOf(/could not start: 404 on the worker script/.test(c3.closedReason)), 'a worker that cannot be constructed ⇒ closed with the reason (the html5 package missing on a host is a named failure)');
}

console.log('§2b THE BELT (2026-09-22): a second top-level placed inside, the app\'s own resize/move undone, bounded');
{
  // the verifier's repros as packets: GNOME Calculator resizing itself on a mode switch (898x616 ⇒ 370x616), xterm
  // `windowmove` to 900,500, `xterm -geometry 40x10+2000+1500` (xpra clamps it to 1078,633 — 20x20 px visible) and a
  // zenity moved to 950,600. Small gaps so the timed legs run in milliseconds; the shipped numbers are asserted below.
  ok(C.BELT_GAP_MS === 500 && C.BELT_FIGHT_MS === 2000 && C.BELT_MAX_FIGHTS === 3, 'the shipped belt: at most one correction per window per 500 ms, three rapid undos (each within 2 s) ⇒ the app wins');
  FakeWorker.instances.length = 0;
  const logs = [];
  const client = C.createXpraClient({ url: 'ws://x/belt', workerUrl: '/w', screen: { width: 1098, height: 653 }, Worker: FakeWorker, decode: async () => ({ close() {} }), beltGapMs: 40, beltFightMs: 400, log: { log: (m) => logs.push(m), warn: (m) => logs.push(m) } });
  client.connect();
  const wk = await until(() => FakeWorker.instances[0]);
  await until(() => wk.sent('hello')[0]);
  wk.feed(['hello', { version: '6.5.3', 'packet-types': ['display-configure'] }]);
  const cfg = (wid) => wk.sent('configure-window').filter((p) => p[1] === wid).map((p) => p.slice(2, 6));
  wk.feed(['new-window', 1, 0, 0, 898, 616, { title: 'Calculator', 'window-type': ['NORMAL'] }]);
  ok(verdictOf(same(wk.sent('map-window')[0].slice(1, 6), [1, 0, 0, 1098, 653])), 'the first top-level is fitted to the pane (1098x653 at 0,0)');
  // (a) a SECOND top-level (kind main, not transient) where xpra clamped it: mapped INSIDE the pane
  wk.feed(['new-window', 5, 1078, 633, 484, 316, { title: 'xterm', 'window-type': ['NORMAL'] }]);
  ok(client.windows.get(5).kind === 'main' && client.mainWid === 1 && verdictOf(same(wk.sent('map-window')[1].slice(1, 6), [5, 307, 168, 484, 316])), 'a second top-level at xpra\'s clamp 1078,633 (20x20 px visible) is mapped CENTRED over the main at 307,168 (design 016 S1b) — its own size, wholly inside; the first stays the main');
  // (b) X moves it off the pane later (the zenity repro): nudged back inside at once
  wk.feed(['window-move-resize', 5, 950, 600, 484, 316, 0]);
  ok(gateOf(same(cfg(5), [[614, 337, 484, 316]])) && client.windows.get(5).x === 614, 'a secondary window X moved to 950,600 ⇒ ONE configure-window back to 614,337 (it used to follow off the pane)');
  // (c) the app SHRINKS the main (Calculator's mode switch): configure-window back to the fit
  wk.feed(['window-move-resize', 1, 0, 0, 370, 616, 0]);
  ok(gateOf(same(cfg(1), [[0, 0, 1098, 653]])) && client.windows.get(1).w === 1098, 'the main resized itself to 370x616 (40 % of the pane) ⇒ configure-window back to 1098x653 at 0,0');
  // (d) the app MOVES the main inside the gap after our correction: held until the gap ends, then corrected once
  wk.feed(['window-move-resize', 1, 900, 500, 1098, 653, 0]);
  ok(cfg(1).length === 1 && verdictOf(client.beltState(1).pending), 'a move inside the gap after our own configure is NOT answered at once (it may be the confirmation) — a re-check is pending');
  await until(() => (cfg(1).length === 2 ? true : null), 1000, 5);
  ok(verdictOf(same(cfg(1)[1], [0, 0, 1098, 653])), 'when the gap ends the main (moved to 900,500) is put back at 0,0 — one configure per gap, never a burst');
  // (e) CONTROL: X's snap within one size increment is the fit, not an undo
  wk.feed(['window-metadata', 1, { 'size-constraints': { increment: [9, 17], 'base-size': [10, 20] } }]);
  ok(verdictOf(same(cfg(1)[2], [0, 0, 1090, 649])), 'new size hints ⇒ a fresh fit under them (1090x649)');
  await sleep(60);
  wk.feed(['window-resized', 1, 1090, 645, 0]);
  await sleep(80);
  ok(cfg(1).length === 3, 'CONTROL: X reporting 1090x645 (4 px under the fit, inside one 17 px increment) sends NOTHING — a snap is not a fight');
  wk.feed(['window-resized', 1, 1090, 632, 0]);
  await until(() => (cfg(1).length === 4 ? true : null), 1000, 5);
  ok(cfg(1).length === 4, 'one full increment short (632 vs 649) IS off the fit ⇒ corrected');
  // (f) an app that keeps undoing the fit wins after three rapid corrections — bounded, never a ping-pong
  await sleep(450); // past the fight window: a fresh fight
  const before = cfg(1).length;
  for (let i = 0; i < 5; i++) { wk.feed(['window-move-resize', 1, 0, 0, 370, 616, 0]); await sleep(55); }
  ok(cfg(1).length - before === 3 && gateOf(client.beltState(1).gaveUp) && verdictOf(logs.some((l) => /undid the fit 3 times in a row/.test(l))), `five rapid undos ⇒ exactly THREE corrections, then the app wins and it is said once (${cfg(1).length - before} sent)`);
  client.resize(1000, 600);
  ok(gateOf(same(cfg(1).slice(-1)[0], [0, 0, 1000, 598])) && !client.beltState(1).gaveUp, 'a pane resize is a new target: the main is fitted again under its hints (1000x598) and the belt re-armed', cfg(1).slice(-1)[0]);
  // (g) popups are never moved; a pane that SHRINKS keeps the secondary window inside
  wk.feed(['new-override-redirect', 7, 10, 10, 50, 50, {}]);
  wk.feed(['configure-override-redirect', 7, 3000, 3000, 50, 50]);
  ok(cfg(7).length === 0 && client.windows.get(7).x === 3000, 'a popup X put off the pane is drawn where X put it — never configured');
  ok(verdictOf(same(cfg(5).slice(-1)[0], [516, 284, 484, 316])), 'the 1000x600 pane already nudged the secondary window (614,337 overflowed it) to 516,284', cfg(5));
  client.resize(700, 500);
  await until(() => (same(cfg(5).slice(-1)[0], [216, 184, 484, 316]) ? true : null), 1000, 5);
  ok(verdictOf(same(cfg(5).slice(-1)[0], [216, 184, 484, 316])), 'the pane shrinking again to 700x500 (inside the gap: held, then sent once) puts it at 216,184', cfg(5));
  client.close();
}

console.log('§2c round 3 A2 (docs/design-desktop-apps-seamless §3.2): the outer ✕ asks the app — close-window to its MAIN window, never a dialog, never from Watch');
{
  FakeWorker.instances.length = 0;
  const c = C.createXpraClient({ url: 'ws://x/s', workerUrl: '/w.js', screen: { width: 900, height: 600 }, Worker: FakeWorker, decode: async () => ({ close() {} }), log: null });
  ok(typeof c.closeMain === 'function' && c.closeMain() === false, 'closeMain() before any session sends nothing (false)');
  c.connect();
  const w = await until(() => FakeWorker.instances[0]);
  await until(() => w.sent('hello').length);
  w.feed(['hello', { 'packet-types': ['keyboard-config', 'display-configure'] }]);
  ok(c.closeMain() === false && w.sent('close-window').length === 0, 'connected but no window yet: nothing to ask (false)');
  w.feed(['new-window', 4, 0, 0, 360, 616, { title: 'Calculator', 'window-type': ['NORMAL'] }]);
  w.feed(['new-window', 5, 40, 40, 200, 100, { title: 'Save?', 'transient-for': 4, 'window-type': ['DIALOG'] }]);
  c.focusWindow(5);
  ok(c.closeMain() === true && verdictOf(same(w.sent('close-window'), [['close-window', 4]])), 'the ✕ ⇒ ONE close-window naming the MAIN window (4) — not the focused dialog (5): WM_DELETE_WINDOW to the app, which may answer with its own save dialog', w.sent('close-window'));
  c.watch = true;
  ok(c.closeMain() === false && w.sent('close-window').length === 1, 'x5 Watch: the pane may not ask (false, nothing sent — the bridge would drop it anyway)');
  c.watch = false; c.viewOnly = true;
  ok(c.closeMain() === false && w.sent('close-window').length === 1, 'view-only: nothing sent');
  c.viewOnly = false;
  w.feed(['lost-window', 4]);
  ok(c.mainWid === 0 && c.closeMain() === false && w.sent('close-window').length === 1, 'the main window lost (a dialog left, no main): nothing to ask — the outer ✕ is the pane\'s own close then');
  c.close();
}

console.log('§2d round 3 lane B (docs/design-desktop-apps-seamless §3.3): initiate-moveresize ⇒ on.moveresize (8 move, 0–7 resize, 9/10 keyboard, 11 cancel); on.main names the decorations; on.state the app\'s own maximize/minimize; setMainState tells the display');
{
  const S = await import('../src/lib/desktop-seamless.js');
  // the PURE word
  ok(gateOf(same(P.parseMoveResize(['initiate-moveresize', 4, 120, 22, 8, 1, 1]), { wid: 4, xRoot: 120, yRoot: 22, direction: 8, button: 1, source: 1 })) && verdictOf(same(P.parseMoveResize(['window-initiate-moveresize', 4, 0, 0, 11, 0, 1]), { wid: 4, xRoot: 0, yRoot: 0, direction: 11, button: 0, source: 1 })), 'parseMoveResize reads both names (6.5.3 sends the BACKWARDS_COMPATIBLE `initiate-moveresize`, MEASURED) — [wid, x_root, y_root, direction, button, source]');
  ok(P.parseMoveResize(['draw', 1]) === null && P.parseMoveResize(['initiate-moveresize', 4, 0, 0, 'x']) === null && P.parseMoveResize(null) === null, 'parseMoveResize: anything else is null (never guessed)');
  const run = async (mod, { watch = false, viewOnly = false, dormant = false } = {}) => {
    FakeWorker.instances.length = 0;
    const ev = { mr: [], main: [], state: [] };
    const c = mod.createXpraClient({ url: 'ws://x/s', workerUrl: '/w.js', screen: { width: 900, height: 600 }, Worker: FakeWorker, decode: async () => ({ close() {} }), log: null,
      on: { moveresize: (e) => ev.mr.push(e), main: (w) => ev.main.push(w ? { wid: w.wid, decorations: w.meta.decorations, maximized: w.meta.maximized } : null), state: (w, ch) => ev.state.push([w.wid, ch]) } });
    c.connect();
    const w = await until(() => FakeWorker.instances[0]);
    await until(() => w.sent('hello').length);
    w.feed(['hello', { 'packet-types': ['keyboard-config', 'display-configure'] }]);
    w.feed(['new-window', 4, 0, 0, 360, 616, { title: 'Calculator', 'window-type': ['NORMAL'], decorations: 0, 'size-constraints': { 'minimum-size': [360, 616] } }]);
    w.feed(['new-window', 5, 40, 40, 200, 100, { title: 'About', 'transient-for': 4, 'window-type': ['DIALOG'], decorations: 0 }]);
    c.watch = watch; c.viewOnly = viewOnly; c.dormant = dormant;
    const cfg0 = w.sent('configure-window').length;
    for (const d of [8, 0, 1, 2, 3, 4, 5, 6, 7, 9, 10, 11]) w.feed(['initiate-moveresize', 4, 120 + d, 22, d, d === 11 ? 0 : 1, 1]);
    w.feed(['window-initiate-moveresize', 5, 10, 10, 8, 1, 1]);
    w.feed(['initiate-moveresize', 99, 10, 10, 8, 1, 1]);
    await sleep(10);
    return { c, w, ev, cfgAfter: w.sent('configure-window').length - cfg0 };
  };
  const A = await run(C);
  ok(A.ev.mr.length === 13 && gateOf(same(A.ev.mr.map((e) => e.direction).slice(0, 12), [8, 0, 1, 2, 3, 4, 5, 6, 7, 9, 10, 11])) && verdictOf(same(A.ev.mr[0], { wid: 4, xRoot: 128, yRoot: 22, direction: 8, button: 1, source: 1, main: true })), 'every initiate-moveresize of a known window reaches on.moveresize with its direction, press point and button, `main` naming the main window', A.ev.mr.slice(0, 2));
  ok(A.ev.mr[12].wid === 5 && A.ev.mr[12].main === false, 'a DIALOG\'s own drag is surfaced as not-main (the window leaves it to the app — only the main moves the VibeSpace window)');
  const ops = A.ev.mr.slice(0, 12).map((e) => S.moveResizeAction(e.direction));
  ok(verdictOf(same(ops, [{ op: 'move' }, { op: 'resize', dir: 'nw' }, { op: 'resize', dir: 'n' }, { op: 'resize', dir: 'ne' }, { op: 'resize', dir: 'e' }, { op: 'resize', dir: 'se' }, { op: 'resize', dir: 's' }, { op: 'resize', dir: 'sw' }, { op: 'resize', dir: 'w' }, { op: 'resize', dir: 'se' }, { op: 'move' }, { op: 'cancel' }])), 'the mapping (PURE moveResizeAction): 8 MOVE ⇒ move; 0–7 ⇒ the eight edges nw n ne e se s sw w; 9 SIZE_KEYBOARD ⇒ resize from se, 10 MOVE_KEYBOARD ⇒ move (the mouse takes over); 11 CANCEL ⇒ cancel', ops);
  ok(A.cfgAfter === 0 && A.c.windows.get(4).x === 0 && A.c.windows.get(4).y === 0, `the client applies NOTHING itself: no configure-window for any of the 13 gestures (${A.cfgAfter}) — the X main window stays at 0,0 (the belt does not move); the VibeSpace window moves`);
  ok(A.ev.main.length >= 1 && A.ev.main[0].wid === 4 && A.ev.main[0].decorations === 0 && verdictOf(S.isCsd(A.c.windows.get(4).meta)), 'on.main names the main window with its metadata the moment it maps — `decorations: 0` = the app draws its own title bar (isCsd)', A.ev.main);
  A.w.feed(['window-metadata', 4, { maximized: true }]);
  A.w.feed(['window-metadata', 4, { iconic: true }]);
  A.w.feed(['window-metadata', 4, { title: 'Calc 2' }]);
  A.w.feed(['window-metadata', 5, { maximized: true }]);
  ok(verdictOf(same(A.ev.state, [[4, { maximized: true }], [4, { iconic: true }], [5, { maximized: true }]])), 'on.state carries window-metadata {maximized} / {iconic} as sent (a title change is not a state); the view filters to the main window', A.ev.state);
  ok(gateOf(A.ev.main.slice(-1)[0]) && A.ev.main.slice(-1)[0].maximized === true && A.ev.main.length >= 4, 'on.main re-fires for every metadata change of the main window (the verdict re-reads its decorations)');
  const n0 = A.w.sent('configure-window').length;
  ok(A.c.setMainState({ maximized: false }) === true && verdictOf(same(A.w.sent('configure-window').slice(n0)[0], ['configure-window', 4, 0, 0, A.c.windows.get(4).w, A.c.windows.get(4).h, {}, 0, { maximized: false }, false])), 'setMainState({maximized:false}) ⇒ configure-window of the MAIN at its own geometry with the state dict (the ui driver\'s; xpra seamless.py _set_window_state)');
  ok(A.c.setMainState({ iconified: false }) === true && gateOf(same(A.w.sent('configure-window').slice(-1)[0][8], { iconified: false })) && A.c.setMainState({ bogus: 1 }) === false, 'setMainState({iconified:false}) likewise; an empty/unknown state sends nothing');
  A.c.close();
  // THE REPAINT ASK (the .197 integration, MEASURED on xpra 6.5.4: the Calculator minimized, resized by the sidebar
  // opening and restored kept 0 % of its bottom edge painted until ONE buffer-refresh): after an un-iconify / a client fit
  // the client asks the server to repaint the window — xpra-html5's own packet and timing — debounced, never while iconic
  {
    const mk = async () => { FakeWorker.instances.length = 0; const c = C.createXpraClient({ url: 'ws://x/s', workerUrl: '/w.js', screen: { width: 900, height: 600 }, Worker: FakeWorker, decode: async () => ({ close() {} }), log: null, refreshDelaysMs: [20, 50] }); c.connect(); const w = await until(() => FakeWorker.instances[0]); await until(() => w.sent('hello').length); w.feed(['hello', { 'packet-types': ['keyboard-config', 'display-configure'] }]); w.feed(['new-window', 4, 0, 0, 360, 616, { title: 'Calculator', 'window-type': ['NORMAL'], decorations: 0, 'size-constraints': { 'minimum-size': [360, 616] } }]); await sleep(150); return { c, w }; };
    const R = await mk();
    const m0 = R.w.sent('buffer-refresh').length;   // a MAP paints the whole window: no ask
    R.c.resize(700, 650); await sleep(150);          // a new pane ⇒ a client fit (configure-window) ⇒ the ask
    const fit = R.w.sent('buffer-refresh').length - m0;
    const s0 = R.w.sent('buffer-refresh').length, c0 = R.w.sent('configure-window').length;
    R.c.resize(600, 620); await sleep(150);          // a SHRINK: a configure, but nothing new to paint ⇒ no ask
    const shrink = { asks: R.w.sent('buffer-refresh').length - s0, cfgs: R.w.sent('configure-window').length - c0 };
    const r0 = R.w.sent('buffer-refresh').length;
    R.c.setMainState({ iconified: true }); await sleep(150);
    const whileIconic = R.w.sent('buffer-refresh').length - r0;
    R.c.setMainState({ iconified: false }); R.c.setMainState({ iconified: false }); await sleep(200);
    const after = R.w.sent('buffer-refresh').slice(r0);
    const WANT = ['buffer-refresh', 4, 0, 100, { 'refresh-now': true, batch: { reset: true } }, {}];
    ok(m0 === 0 && fit === 2 && shrink.cfgs >= 1 && shrink.asks === 0 && whileIconic === 0 && after.length === 2 && verdictOf(after.every((p) => same(p, WANT))), `the repaint ask: a map asks nothing (${m0}), a client fit that GROWS the window asks (${fit} — at +20 / +50 ms), a shrinking fit asks nothing (${shrink.asks} after ${shrink.cfgs} configure), nothing while iconic (${whileIconic}), and two un-iconifies in a row ask ONCE per delay (${after.length} × buffer-refresh 4) — xpra-html5's request_refresh`, { fit, shrink, whileIconic, after });
    R.c.close();
    const Wt = await mk(); Wt.c.watch = true; const w0 = Wt.w.sent('buffer-refresh').length; Wt.c.setMainState({ iconified: false }); await sleep(150);
    ok(Wt.w.sent('buffer-refresh').length === w0, 'Watch: no repaint ask (a refused viewer asks the server for nothing)');
    Wt.c.close();
  }
  for (const [name, o] of [['Watch', { watch: true }], ['view-only', { viewOnly: true }], ['blocked (dormant)', { dormant: true }]]) {
    const B = await run(C, o);
    ok(B.ev.mr.length === 0 && B.c.setMainState({ maximized: true }) === false, `${name}: no on.moveresize and no setMainState — only the DRIVING pane moves the window the app asked to move`);
    B.c.close();
  }
  // NEGATIVE CONTROL: the pre-lane client (initiate-moveresize in the ignore list — M3b, "today the drag does nothing")
  const src = read('src/lib/xpra-client.js');
  const line = "      case 'initiate-moveresize': case 'window-initiate-moveresize': moveResizeAsked(p); return;\n";
  ok(src.split(line).length === 2, 'the moveresize dispatch is spelled once (the control removes exactly it)');
  const Cpre = await import(pathToFileURL(MUTXC.write('src/lib/xpra-client.js', editAnchor(src, line, '', "src/lib/xpra-client.js"), 'moveresize')).href);
  const M = await run(Cpre);
  ok(M.ev.mr.length === 0, `CONTROL: the pre-lane client surfaces NO move (${M.ev.mr.length} events for 14 packets) — the header-bar drag did nothing (M3b)`);
  M.c.close();
}

console.log('§2e lane B — the VIEW hands the header-bar gesture over: the press point in viewport px, capture released, no motion to X, ONE button release from wherever it is let go');
{
  const docL = [];
  const prevAdd = doc.addEventListener;
  doc.addEventListener = (k, fn, o) => docL.push({ k, fn, o });
  const fireDoc = (k, ev) => { for (const l of docL.filter((x) => x.k === k && !(x.o && x.o.signal && x.o.signal.aborted))) l.fn({ preventDefault() {}, type: k, ...ev }); }; // a real event carries its type (the hold reads it since verify r1)
  try {
    const host = new El('div');
    const got = [], mains = [], states = [];
    const view = V.createXpraView(host, { url: 'ws://x/stream', workerUrl: '/w.js', Worker: FakeWorker, decode: async () => ({ close() {} }), pixelRatio: () => 2, onMoveResize: (e) => got.push(e), onMain: (m) => mains.push(m), onState: (c) => states.push(c) });
    const pane = view.pane;
    pane.clientWidth = 400; pane.clientHeight = 300; pane.rect = { left: 50, top: 80 };
    FakeWorker.instances.length = 0;
    await view.connect();
    const wk = await until(() => FakeWorker.instances[0]);
    await until(() => wk.sent('hello').length);
    wk.feed(['hello', { 'packet-types': ['keyboard-config', 'display-configure'] }]);
    wk.feed(['new-window', 7, 0, 0, 800, 600, { title: 'Calculator', 'window-type': ['NORMAL'], decorations: 0 }]);
    ok(mains.length >= 1 && mains.slice(-1)[0].decorations === 0, 'onMain hands the window the main metadata (decorations 0)');
    pane.fire('pointerdown', { clientX: 110, clientY: 91, button: 0, pointerId: 3 });
    ok(pane.captured === true, 'the press is captured by the pane as always');
    wk.feed(['initiate-moveresize', 7, 120, 22, 8, 1, 1]);
    ok(got.length === 1 && got[0].direction === 8 && got[0].main === true && gateOf(same(got[0].press, { clientX: 110, clientY: 91, pointerId: 3 })) && got[0].held === true, 'onMoveResize: direction 8, the press point in VIEWPORT px (X root 120,22 device px at ratio 2 + the pane at 50,80 ⇒ 110,91)', got[0]);
    ok(pane.captured === false && view.wmHeld === true, 'the pane RELEASES its pointer capture — the window manager\'s drag owns the pointer now');
    wk.posted.length = 0;
    pane.fire('pointermove', { clientX: 200, clientY: 150, pointerId: 3 });
    await sleep(10);
    pane.fire('pointerup', { clientX: 230, clientY: 155, button: 0, pointerId: 3 });
    ok(wk.all.length === 0, 'while held: no motion and no release through the pane (it would say where the pointer is on a window that moves under it)', wk.all);
    fireDoc('pointerup', { clientX: 230, clientY: 155, button: 0, pointerId: 3 });
    const rel = wk.all.filter((p) => p[0] === 'button-action');
    ok(rel.length === 1 && rel[0][3] === false && rel[0][2] === 1 && view.wmHeld === false, 'the document pointerup releases the button in X exactly ONCE (the app is never left with a button stuck down)', rel);
    fireDoc('pointerup', { clientX: 230, clientY: 155, button: 0, pointerId: 3 });
    ok(wk.all.filter((p) => p[0] === 'button-action').length === 1, '…and the hold is gone with it (its listeners were per-press — a second pointerup sends nothing)');
    wk.feed(['initiate-moveresize', 7, 0, 0, 11, 0, 1]);
    ok(got.length === 2 && got[1].direction === 11 && got[1].press === null && got[1].held === false, 'the CANCEL GTK sends on the button release arrives after it (x_root 0,0 ⇒ no press point) — nothing held');
    wk.feed(['window-metadata', 7, { maximized: true }]);
    ok(verdictOf(same(states, [{ maximized: true }])), 'onState: the main window\'s maximize reaches the window');
    view.dispose();
  } finally { doc.addEventListener = prevAdd; }
}

console.log('§3 the view under the fake DOM (xpra-view.js): both clipboard branches, the keyboard, the pointer, the ladder');
{
  const mk = (opts) => {
    const host = new El('div');
    const titles = [], icons = [], statuses = [];
    const view = V.createXpraView(host, { url: () => 'ws://x/stream', workerUrl: '/api/desktop/a/xpra-ui/js/Protocol.js', autoReconnect: true, Worker: FakeWorker, decode: async (b) => ({ bitmap: str(b), close() {} }), onStatus: (s) => statuses.push(s), onTitle: (t) => titles.push(t), onIcon: (u) => icons.push(u), ...opts });
    return { host, view, titles, icons, statuses };
  };
  // the chrome: the shared shell, the pane a theme colour, the IME textarea, the chip hidden
  const A = mk({ secure: false, clipboardApi: false });
  const container = A.host.children[0];
  const [bar, mount] = container.children;
  ok(container.style.zoom === 'calc(1 / var(--ui-scale, 1))' && bar.className === 'desktop-bar' && verdictOf(container.style.cssText.includes('background:var(--bg-primary)')), 'the view stands on the picture shell: counter-zoomed container, the ONE .desktop-bar, a theme-var background (no #000)');
  const pane = mount.children[0];
  ok(pane.className === 'xpra-pane' && pane.children[0].className === 'xpra-stage' && pane.children[1].className === 'xpra-ime' && pane.children[1].tagName === 'textarea', 'the pane holds the window STAGE (x5: identity while active, a fit-scale in Watch) and the IME textarea');
  ok(A.view.chip.style.display === 'none' && A.view.chip.textContent === 'Copied in the app — click to copy', 'the copy chip exists, hidden, with its words');
  pane.clientWidth = 800; pane.clientHeight = 500; pane.rect = { left: 10, top: 20 };
  await A.view.connect();
  const wk = await until(() => FakeWorker.instances[FakeWorker.instances.length - 1]);
  await until(() => wk.sent('hello').length);
  ok(gateOf(same(wk.sent('hello')[0][1].display.desktop_size, [800, 500])) && A.view.status.textContent === 'Starting…', 'connect ⇒ the hello carries the PANE size; before the first window the chip says the ONE starting line (design 009 §B8: "Starting…", counting seconds)');
  wk.feed(['hello', { 'packet-types': ['keyboard-config', 'display-configure'] }]);
  ok(A.view.status.textContent === 'Starting…' && gateOf(A.statuses.includes('connected')) && pane.children[1].focused >= 1, 'the server hello ⇒ still the starting line until a window maps (design 009 §B8), the IME textarea takes focus');
  wk.feed(['new-window', 1, 0, 0, 300, 200, { title: 'xterm', 'size-constraints': { increment: [8, 16], 'base-size': [0, 0] } }]);
  const winEl = A.view.stage.children[0];
  ok(gateOf(winEl) && winEl.className === 'xpra-win xpra-win-main' && winEl.style.left === '0px' && winEl.style.width === '800px' && winEl.style.height === '496px' && winEl.children[0].width === 800 && winEl.children[0].height === 496 && A.view.status.textContent === 'Connected', 'a window ⇒ one canvas element sized to the FITTED geometry (800×496 on 8×16 cells), the chip says Connected');
  ok(verdictOf(same(A.titles, ['xterm'])), 'the app window\'s own title reaches the caller');
  wk.feed(['window-icon', 1, 8, 8, 'png', bytes('PNGBYTES')]);
  ok(A.icons.length === 1 && verdictOf(/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(A.icons[0])), 'the icon reaches the caller as a validated data: URL');
  wk.feed(['draw', 1, 5, 6, 10, 10, 'png', bytes('img'), 1, 40, {}]);
  await until(() => wk.sent('damage-sequence').length);
  const ctx = winEl.children[0].getContext('2d');
  ok(ctx.drawn.length === 1 && ctx.drawn[0][0].bitmap === 'img' && verdictOf(same(ctx.drawn[0].slice(1), [5, 6, 10, 10])), 'a draw is painted onto the window\'s canvas at its rect');
  wk.feed(['draw', 1, 0, 0, 50, 50, 'scroll', [[0, 16, 800, 480, 0, -16]], 2, 0, {}]);
  await until(() => wk.sent('damage-sequence').length >= 2);
  ok(ctx.drawn.length === 2 && ctx.drawn[1][0] === winEl.children[0] && verdictOf(same(ctx.drawn[1].slice(1), [0, 16, 800, 480, 0, 0, 800, 480])), 'a scroll draw copies the canvas onto itself by the move');
  // the pointer: coords from the pane\'s OWN rect (10,20 here)
  wk.posted.length = 0;
  pane.fire('pointerdown', { clientX: 110, clientY: 70, button: 0, pointerId: 1 });
  ok(pane.captured === true && pane.children[1].focused >= 2 && verdictOf(same(wk.all.slice(-1)[0], ['button-action', 1, 1, true, [100, 50, 100, 50], [], []])), 'pointerdown: the IME textarea is focused, the pointer captured, coords = client − the pane rect');
  pane.fire('pointerup', { clientX: 110, clientY: 70, button: 0, pointerId: 1 });
  ok(wk.all.slice(-1)[0][3] === false, 'pointerup releases');
  const wheelEv = pane.fire('wheel', { clientX: 110, clientY: 70, deltaX: 0, deltaY: 120, deltaMode: 0 });
  ok(gateOf(wheelEv.prevented) && verdictOf(wk.all.slice(-2).every((p) => p[0] === 'button-action' && p[2] === 5)), 'wheel is prevented (no page scroll) and becomes button-5 clicks');
  // the keyboard: Ctrl+V is LEFT to the browser, a letter is sent + prevented, composition types text
  const ime = pane.children[1];
  wk.posted.length = 0;
  const kv = ime.fire('keydown', { key: 'v', code: 'KeyV', keyCode: 86, ctrlKey: true, getModifierState: () => false });
  ok(!kv.prevented && wk.all.length === 0, 'Ctrl+V on the textarea: not prevented, nothing sent — the paste event will carry the text');
  const ka = ime.fire('keydown', { key: 'a', code: 'KeyA', keyCode: 65, getModifierState: () => false });
  ok(gateOf(ka.prevented) && wk.all.length === 1 && wk.all[0][2] === 'a', 'a letter: sent as key-action and prevented (nothing lands in the textarea)');
  const kp = ime.fire('keydown', { key: 'Process', code: 'KeyA', keyCode: 229, isComposing: true, getModifierState: () => false });
  ok(!kp.prevented && wk.all.length === 1, 'an IME in flight (229 / isComposing) is left alone');
  ime.value = '中文';
  ime.fire('compositionend', { data: '中文' });
  ok(ime.value === '' && wk.all[1][0] === 'keyboard-config' && wk.all.slice(2).length === 4 && wk.all[2][2] === 'U4E2D', 'compositionend ⇒ the composed text is typed (table published first), the textarea emptied');
  // the paste EVENT (plain http): the text becomes a token + the app\'s Ctrl+V
  wk.posted.length = 0;
  const pe = ime.fire('paste', { clipboardData: { getData: (t) => (t === 'text/plain' ? 'from the paste event' : '') } });
  ok(gateOf(pe.prevented) && str(wk.sent('clipboard-token')[0][7]) === 'from the paste event' && verdictOf(toastTexts().some((x) => /Pasted into the application/.test(x))), 'a paste event: prevented, its text sent as a token, a toast');
  // the Paste chip on plain http cannot read the clipboard: the shell's PASTE BOX (a textarea whose native paste works on plain http and on a touch screen)
  const pasteOf = (bar) => bar.children.find((c) => /\bdesktop-paste\b/.test(c.className)), pasteBtnA = pasteOf(A.view.container.children[0]); // the shell's Paste, by its name
  ok(pasteBtnA.textContent === 'Paste' && !A.view.pasteOpen, 'the bar holds the shell\'s Paste');
  await pasteBtnA.onclick();
  const boxA = A.view.container.children.find((c) => c.className === 'vnc-paste-box');
  ok(gateOf(A.view.pasteOpen) && gateOf(boxA) && gateOf(/not served over HTTPS/.test(boxA.children[0].textContent)) && boxA.children[1].tagName === 'textarea' && boxA.children[1].focused === 1 && A.view.container.children.indexOf(boxA) === 1, 'the Paste chip on plain http opens the paste box (under the bar, above the picture) naming HTTPS as the reason, its textarea focused — never a silent no-op', boxA && boxA.children[0].textContent);
  wk.posted.length = 0;
  boxA.children[2].children[0].onclick();
  ok(gateOf(A.view.pasteOpen) && wk.all.length === 0, 'Send with an empty box sends nothing and keeps the box');
  boxA.children[1].value = 'typed into the box';
  const f0 = ime.focused;
  boxA.children[2].children[0].onclick();
  ok(!A.view.pasteOpen && str(wk.sent('clipboard-token')[0][7]) === 'typed into the box' && ime.focused === f0 + 1 && !A.view.container.children.includes(boxA), 'Send: the box text goes in as a token, the box closes and the focus goes back to the app');
  await until(() => wk.sent('key-action').length >= 4, 500);
  await pasteBtnA.onclick();
  const boxA2 = A.view.container.children.find((c) => c.className === 'vnc-paste-box');
  const f1 = ime.focused;
  boxA2.children[1].fire('keydown', { key: 'Escape' });
  ok(!A.view.pasteOpen && ime.focused === f1 + 1, 'Escape in the box closes it and hands the focus back');
  // app → browser on plain http: the chip, then a click copies through execCommand
  const tokenIn = (s) => ['clipboard-token', 'CLIPBOARD', ['UTF8_STRING'], 'UTF8_STRING', 'UTF8_STRING', 8, 'bytes', bytes(s), true, true, true];
  wk.feed(tokenIn('copied inside the app'));
  ok(A.view.chip.style.display === '' && A.view.chipText === 'copied inside the app', 'a copy inside the app on plain http ⇒ the "Copied in the app — click to copy" chip appears, holding the text');
  execCalls.length = 0;
  A.view.chip.onclick();
  ok(execCalls.length === 1 && execCalls[0][0] === 'copy' && gateOf(same(execCalls[0][1], ['copied inside the app'])) && A.view.chip.style.display === 'none' && A.view.chipText === null && verdictOf(toastTexts().some((x) => /Copied to your clipboard/.test(x))), 'the click copies through execCommand on a hidden textarea holding the text, toasts, and the chip goes away');
  wk.feed(tokenIn('second copy'));
  execOk = false; A.view.chip.onclick(); execOk = true;
  ok(A.view.chip.style.display === '' && verdictOf(toastTexts().some((x) => /Could not copy/.test(x))), 'a refused execCommand keeps the chip and says so');
  // view-only + the window-closed sentence + the ladder
  A.view.setViewOnly(true);
  ok(A.view.client.viewOnly === true && verdictOf(pane.classes.has('xpra-view-only')), 'setViewOnly reaches the session and marks the pane');
  A.view.setViewOnly(false);
  wk.feed(['lost-window', 1]);
  ok(A.view.stage.children.length === 0 && A.view.status.textContent === 'The application closed its window', 'the last window going ⇒ its element removed, the chip says the application closed its window');
  const before = FakeWorker.instances.length;
  // B-54a9: THE LADDER ON A CLOCK THE LEG DRIVES — while the leg holds it, a timer the shell's ladder arms (a ladder delay and
  // its own callback, «if (!closed) connect()») runs at once and is COUNTED; every other timer keeps its real delay. The first
  // rung is waited for by its fact (the new worker), never a 1.3 s sleep raced against a 1 s timer; after dispose the count of
  // rungs armed is the verdict (none), never a 1.3 s sleep to see nothing happen
  const realSetTimeout = globalThis.setTimeout, LADDER = new Set(S.RECONNECT_LADDER);
  let rungs = 0, rungsAtDispose = -1, n = -1;
  try {
    globalThis.setTimeout = function (fn, wait, ...a) { if (LADDER.has(wait) && typeof fn === 'function' && /connect\(\)/.test(String(fn))) { rungs++; return realSetTimeout(fn, 0, ...a); } return realSetTimeout(fn, wait, ...a); };
    wk.feed(['disconnect', 'server shutdown']);
    ok(A.view.status.textContent === 'Connection lost: server shutdown' && A.view.status.style.color === 'var(--red, #e55)' && A.statuses.slice(-1)[0] === 'disconnected', 'a server disconnect: "Connection lost: <its reason>" in red');
    await until(() => FakeWorker.instances.length === before + 1);
    ok(FakeWorker.instances.length === before + 1 && rungs === 1, `the shell's ladder reconnects on its first rung while the picture is wanted (${rungs} rung armed — its 1 s on the leg's clock)`);
    rungsAtDispose = rungs;   // (the baseline BEFORE dispose: a rung dispose arms on its own close road is counted — the read's should)
    A.view.dispose();
    n = FakeWorker.instances.length;
    for (let k = 0; k < 5; k++) await new Promise((r) => setImmediate(r));   // (any rung dispose left armed would have run by now: it runs at once)
    await sleep(0);
  } finally { globalThis.setTimeout = realSetTimeout; }
  ok(FakeWorker.instances.length === n && gateOf(FakeWorker.instances[n - 1].terminated) && rungs === rungsAtDispose, `dispose terminates the worker and nothing reconnects (no rung armed after it: ${rungs - rungsAtDispose})`);
  // the SECURE branch: the API takes the copy; a refused write falls to the chip; the Paste chip reads the API
  const written = [];
  let writeOk = true;
  const B = mk({ secure: true, clipboardApi: { writeText: async (t) => { if (!writeOk) throw new Error('denied'); written.push(t); }, readText: async () => 'read from the api' } });
  const paneB = B.host.children[0].children[1].children[0];
  paneB.clientWidth = 400; paneB.clientHeight = 300;
  await B.view.connect();
  const wkB = await until(() => FakeWorker.instances[FakeWorker.instances.length - 1]);
  await until(() => wkB.sent('hello').length);
  wkB.feed(['hello', { 'packet-types': ['keyboard-config'] }]);
  toasts.length = 0;
  wkB.feed(tokenIn('api copy'));
  await sleep(0);
  ok(gateOf(same(written, ['api copy'])) && B.view.chip.style.display === 'none' && verdictOf(toastTexts().some((x) => /Copied to your clipboard/.test(x))), 'secure context: the copy lands in navigator.clipboard, no chip, a toast');
  writeOk = false;
  wkB.feed(tokenIn('refused copy'));
  await sleep(0);
  ok(B.view.chip.style.display === '' && B.view.chipText === 'refused copy', 'a refused API write falls to the chip (honest, never silent)');
  wkB.posted.length = 0;
  const pasteBtnB = pasteOf(B.host.children[0].children[0]);
  await pasteBtnB.onclick();
  ok(str(wkB.sent('clipboard-token')[0][7]) === 'read from the api' && !B.view.pasteOpen, 'the Paste chip on a secure context reads the API and sends the text (no box)');
  const clipB = { writeText: async () => {}, readText: async () => { const e = new Error('Read permission denied.'); e.name = 'NotAllowedError'; throw e; } };
  const Bd = mk({ secure: true, clipboardApi: clipB });
  toasts.length = 0;
  await pasteOf(Bd.host.children[0].children[0]).onclick();
  ok(!Bd.view.pasteOpen && verdictOf(toastTexts().some((x) => /The application is not connected/.test(x))), 'Paste before the session is up: "The application is not connected", no box (never pressed into a dead view)');
  const paneBd = Bd.host.children[0].children[1].children[0];
  paneBd.clientWidth = 300; paneBd.clientHeight = 200;
  await Bd.view.connect();
  const wkBd = await until(() => FakeWorker.instances[FakeWorker.instances.length - 1]);
  await until(() => wkBd.sent('hello').length);
  wkBd.feed(['hello', { 'packet-types': [] }]);
  await pasteOf(Bd.host.children[0].children[0]).onclick();
  const boxBd = Bd.view.container.children.find((c) => c.className === 'vnc-paste-box');
  ok(gateOf(Bd.view.pasteOpen) && gateOf(boxBd) && verdictOf(/refused clipboard access/.test(boxBd.children[0].textContent)), 'a secure page whose browser refuses the read (permission) opens the box with the permission sentence', boxBd && boxBd.children[0].textContent);
  Bd.view.dispose();
  ok(!Bd.view.pasteOpen, 'dispose closes an open paste box');
  B.view.dispose();
}

console.log('§3c A1 (round 3): the plain-http GESTURE WINDOW — the user\'s own Ctrl+C in the pane ⇒ the app\'s token copied with NO click; any other token ⇒ the chip; the one-time HTTPS hint');
{
  let clock = 100000;
  const store = new Map();
  const realLS = globalThis.localStorage;
  globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
  const mkC = (opts = {}) => {
    const host = new El('div');
    const view = V.createXpraView(host, { url: () => 'ws://x/stream', workerUrl: '/w.js', Worker: FakeWorker, decode: async (b) => ({ bitmap: str(b), close() {} }), secure: false, clipboardApi: false, now: () => clock, ...opts });
    return { host, view };
  };
  const up = async (C) => {
    const pane = C.host.children[0].children[1].children[0];
    pane.clientWidth = 400; pane.clientHeight = 300;
    await C.view.connect();
    const wk = await until(() => FakeWorker.instances[FakeWorker.instances.length - 1]);
    await until(() => wk.sent('hello').length);
    wk.feed(['hello', { 'packet-types': ['keyboard-config'] }]);
    wk.feed(['new-window', 1, 0, 0, 300, 200, { title: 'calc' }]);
    return { wk, ime: pane.children[1] };
  };
  const tokenIn = (s) => ['clipboard-token', 'CLIPBOARD', ['UTF8_STRING'], 'UTF8_STRING', 'UTF8_STRING', 8, 'bytes', bytes(s), true, true, true];
  const ctrlC = (ime, extra = {}) => ime.fire('keydown', { key: 'c', code: 'KeyC', keyCode: 67, ctrlKey: true, isTrusted: true, getModifierState: () => false, ...extra });
  const C = mkC();
  const { wk, ime } = await up(C);
  // (a) the hint is not shown before any chip; a Ctrl+C is forwarded to the app AND left to the browser (not prevented)
  ok(C.view.hintShown === false && gateOf(C.view.copyHint) && C.view.copyHint.className === 'desktop-copy-hint' && C.view.copyHint.style.display === 'none', 'the HTTPS hint exists in the bar, hidden, before any chip');
  wk.posted.length = 0;
  const kc = ctrlC(ime);
  ok(!kc.prevented && wk.sent('key-action').length === 1 && wk.sent('key-action')[0][2] === 'c', 'a trusted Ctrl+C: forwarded to the app (it copies) and NOT prevented');
  // (b) the token arrives 300 ms later: written by execCommand, NO chip, a toast
  execCalls.length = 0; toasts.length = 0; clock += 300;
  wk.feed(tokenIn('42'));
  ok(execCalls.length === 1 && execCalls[0][0] === 'copy' && gateOf(same(execCalls[0][1], ['42'])) && C.view.chip.style.display === 'none' && C.view.chipText === null && verdictOf(toastTexts().some((x) => /Copied to your clipboard/.test(x))), 'A1: the app\'s token 300 ms after the user\'s Ctrl+C is copied through execCommand on a hidden textarea — NO chip, NO click, a toast', { exec: execCalls, chip: C.view.chip.style.display });
  ok(C.view.hintShown === false && !store.has(S.COPY_HINT_KEY), '…and a seamless copy shows no HTTPS hint (the hint is for the chip)');
  // (c) the stamp is SPENT: a second token with no new chord ⇒ the chip (an agent / a timer / another client copying)
  execCalls.length = 0; clock += 200;
  wk.feed(tokenIn('an agent copied this'));
  ok(execCalls.length === 0 && C.view.chip.style.display === '' && C.view.chipText === 'an agent copied this', 'A1: ONE chord, at most ONE write — a later token with no new chord (an agent, a timer, another client) keeps the chip, execCommand never tried');
  // (d) the FIRST chip on this plain-http device shows the one-time hint and remembers it
  ok(C.view.hintShown === true && gateOf(store.has(S.COPY_HINT_KEY)) && C.view.copyHint.children[0].textContent === 'Enable HTTPS for seamless copy' && C.view.copyHint.children[1].tagName === 'a' && C.view.copyHint.children[1].href === S.HTTPS_DOCS_URL && C.view.copyHint.children[1].target === '_blank' && C.view.copyHint.children[1].rel === 'noopener' && C.view.copyHint.children[1].textContent === 'How to enable HTTPS', 'A1: the first chip on a plain-http device shows "Enable HTTPS for seamless copy" + the docs link (new tab, noopener), and the device remembers it', { shown: C.view.hintShown, stored: [...store.keys()] });
  ok(gateOf(/<svg[^>]*>/.test(C.view.copyHint.children[2].innerHTML)) && C.view.copyHint.children[2].attrs['aria-label'] === 'Dismiss', 'the hint\'s dismiss is an SVG icon with an accessible name (never a ✕ character)');
  C.view.copyHint.children[2].onclick();
  ok(C.view.hintShown === false, 'dismiss hides the hint');
  C.view.chip.onclick();
  // (e) a Ctrl+C whose token arrives AFTER the window (5.2 s) ⇒ the chip, execCommand never tried
  ctrlC(ime); execCalls.length = 0; clock += 5200;
  wk.feed(tokenIn('late token'));
  ok(execCalls.length === 0 && C.view.chip.style.display === '' && C.view.chipText === 'late token', 'A1: a token 5.2 s after the Ctrl+C (outside Chrome\'s activation window, measured 5200 ms refused) ⇒ the chip, execCommand never tried');
  C.view.chip.onclick();
  // (f) the window's edge: 4.8 s ⇒ written
  ctrlC(ime); execCalls.length = 0; clock += 4800;
  wk.feed(tokenIn('edge token'));
  ok(execCalls.length === 1 && C.view.chip.style.display === 'none', 'A1: a token 4.8 s after the Ctrl+C (inside the window, measured ok) is written with no click');
  // (g) the browser's own answer is the second gate: execCommand false inside the window ⇒ the chip, said
  ctrlC(ime); execOk = false; execCalls.length = 0; clock += 100;
  wk.feed(tokenIn('refused by the browser'));
  execOk = true;
  ok(execCalls.length === 1 && C.view.chip.style.display === '' && C.view.chipText === 'refused by the browser', 'A1: a refused execCommand inside the window falls to the chip (the browser\'s own answer is the second gate — never silent)');
  C.view.chip.onclick();
  // (h) an UNTRUSTED Ctrl+C (a script's synthetic event), a held key's auto-repeat and a plain letter never stamp
  execCalls.length = 0;
  ctrlC(ime, { isTrusted: false }); clock += 50; wk.feed(tokenIn('synthetic chord'));
  const synth = execCalls.length;
  C.view.chip.onclick(); execCalls.length = 0;
  ctrlC(ime, { repeat: true }); clock += 50; wk.feed(tokenIn('auto-repeat'));
  const rep = execCalls.length;
  C.view.chip.onclick(); execCalls.length = 0;
  ime.fire('keydown', { key: 'a', code: 'KeyA', keyCode: 65, isTrusted: true, getModifierState: () => false }); clock += 50; wk.feed(tokenIn('after a letter'));
  ok(synth === 0 && rep === 0 && execCalls.length === 0 && C.view.chipText === 'after a letter', 'A1: only the user\'s own trusted copy chord stamps — a synthetic Ctrl+C, an auto-repeat and a plain letter leave the chip', { synth, rep, letter: execCalls.length });
  C.view.chip.onclick();
  // (i) Ctrl+X and ⌘+C are copy chords too
  execCalls.length = 0;
  ime.fire('keydown', { key: 'x', code: 'KeyX', keyCode: 88, ctrlKey: true, isTrusted: true, getModifierState: () => false }); clock += 40; wk.feed(tokenIn('cut'));
  ime.fire('keydown', { key: 'c', code: 'KeyC', keyCode: 67, metaKey: true, isTrusted: true, getModifierState: () => false }); clock += 40; wk.feed(tokenIn('mac copy'));
  ok(execCalls.length === 2 && C.view.chip.style.display === 'none', 'A1: Ctrl+X and ⌘+C stamp like Ctrl+C (the chords clipboardShortcut names "copy")');
  // (j) a view-only / Watch pane forwards nothing, so its chord stamps nothing
  C.view.setViewOnly(true); execCalls.length = 0;
  ctrlC(ime); clock += 40; wk.feed(tokenIn('while view-only'));
  ok(execCalls.length === 0 && C.view.chipText === 'while view-only', 'A1: a view-only pane\'s Ctrl+C never reaches the app, so it never stamps (the chip)');
  C.view.setViewOnly(false); C.view.chip.onclick();
  // (k) the hint is ONE per device: a second view on the same device shows the chip without the hint
  const C2 = mkC();
  const s2 = await up(C2);
  s2.wk.feed(tokenIn('second view copy'));
  ok(C2.view.chip.style.display === '' && C2.view.hintShown === false, 'A1: the hint is one-time per DEVICE — a second view after it was shown gets the chip alone');
  // (l) a SECURE page whose API refuses: the chip, never the HTTPS hint (the page IS https)
  store.clear();
  const C3 = mkC({ secure: true, clipboardApi: { writeText: async () => { throw new Error('denied'); } } });
  const s3 = await up(C3);
  s3.wk.feed(tokenIn('secure but refused'));
  await sleep(0);
  ok(C3.view.chip.style.display === '' && C3.view.hintShown === false && !store.has(S.COPY_HINT_KEY), 'A1: a secure page\'s refused API write shows the chip but never the HTTPS hint (and leaves the device\'s hint unspent)');
  C.view.dispose(); C2.view.dispose(); C3.view.dispose();
  globalThis.localStorage = realLS;
}

console.log('§3d lane xpra-mac-modifiers (the owner, 2026-10-16: 「根据 host+client 两边自动判断」): through the VIEW, a Mac viewer\'s ⌘ is the Linux app\'s Ctrl — the key packet, the ⌘ key itself, the pointer; the .286 tap still releases');
{
  // one view per (viewer, host): ⌘ down, a down (a Mac never sends that keyup), ⌘ up; Ctrl+a; ⌘+click — the packets as sent
  const modRun = async (VV, viewer, host) => {
    const h = new El('div');
    const view = VV.createXpraView(h, { url: () => 'ws://x/stream', workerUrl: '/w.js', Worker: FakeWorker, decode: async () => ({ close() {} }), viewerPlatform: () => viewer, hostPlatform: host });
    const pane = h.children[0].children[1].children[0];
    pane.clientWidth = 400; pane.clientHeight = 300;
    await view.connect();
    const wk = await until(() => FakeWorker.instances[FakeWorker.instances.length - 1]);
    await until(() => wk.sent('hello').length);
    wk.feed(['hello', { 'packet-types': ['keyboard-config'] }]);
    wk.feed(['new-window', 1, 0, 0, 300, 200, { title: 'Docs' }]);
    await sleep(20);
    const ime = pane.children[1], gm = () => false;
    const keys = () => wk.sent('key-action').map((q) => `${q[2]}${q[3] ? '+' : '-'}[${q[4].join(',')}]`);
    wk.posted.length = 0;
    ime.fire('keydown', { key: 'Meta', code: 'MetaLeft', keyCode: 91, location: 1, metaKey: true, getModifierState: gm });
    const atMeta = keys();
    const ka = ime.fire('keydown', { key: 'a', code: 'KeyA', keyCode: 65, metaKey: true, getModifierState: gm });
    const atA = keys();
    ime.fire('keyup', { key: 'Meta', code: 'MetaLeft', keyCode: 91, location: 1, metaKey: false, getModifierState: gm });
    const chord = keys();
    wk.posted.length = 0;
    ime.fire('keydown', { key: 'Control', code: 'ControlLeft', keyCode: 17, ctrlKey: true, getModifierState: gm });
    ime.fire('keydown', { key: 'a', code: 'KeyA', keyCode: 65, ctrlKey: true, getModifierState: gm });
    ime.fire('keyup', { key: 'a', code: 'KeyA', keyCode: 65, ctrlKey: true, getModifierState: gm });
    ime.fire('keyup', { key: 'Control', code: 'ControlLeft', keyCode: 17, getModifierState: gm });
    const ctrl = keys();
    wk.posted.length = 0;
    pane.fire('pointerdown', { clientX: 60, clientY: 50, button: 0, pointerId: 1, metaKey: true });
    pane.fire('pointerup', { clientX: 60, clientY: 50, button: 0, pointerId: 1, metaKey: true });
    const click = wk.sent('button-action').map((q) => `${q[3] ? 'down' : 'up'}[${q[5].join(',')}]`);
    view.dispose();
    return { atMeta, atA, chord, ctrl, click, prevented: !!ka.prevented };
  };
  const m = await modRun(V, 'mac', null);
  ok(verdictOf(same(m.atMeta, ['Control_L+[control]'])), `a Mac viewer, an app on Linux (the record names no platform): the ⌘ keydown ITSELF goes as Control_L with control held (${m.atMeta.join(' ')})`, m);
  ok(gateOf(same(m.atA, ['Control_L+[control]', 'a+[control]', 'a-[control]'])) && verdictOf(m.prevented), `…⌘+a reaches the packet as a with control — keyname a, modifiers [control], never Super / mod4 — and the .286 tap still releases it at the keydown (${m.atA.slice(1).join(' ')})`, m);
  ok(verdictOf(same(m.chord, ['Control_L+[control]', 'a+[control]', 'a-[control]', 'Control_L-[]'])), `…and the ⌘ keyup releases Control_L (${m.chord.join(' ')})`, m);
  ok(verdictOf(same(m.ctrl, ['Control_L+[control]', 'a+[control]', 'a-[control]', 'Control_L-[]'])), `…the Mac's own Ctrl stays Ctrl (${m.ctrl.join(' ')})`, m);
  ok(verdictOf(same(m.click, ['down[control]', 'up[control]'])), `…⌘+click on the pane is Ctrl+click in the app (button-action modifiers ${m.click.join(' ')})`, m);
  const l = await modRun(V, 'linux', null);
  ok(verdictOf(same(l.chord, ['Super_L+[mod4]', 'a+[mod4]', 'Super_L-[]'])), `a Linux viewer is unchanged: Super is Super (${l.chord.join(' ')} — a's keyup is its own; no tap off a Mac)`, l);
  ok(gateOf(same(l.ctrl, ['Control_L+[control]', 'a+[control]', 'a-[control]', 'Control_L-[]'])) && verdictOf(same(l.click, ['down[mod4]', 'up[mod4]'])), `…its Ctrl+a is control, its Super+click mod4 (${l.ctrl.join(' ')} · ${l.click.join(' ')})`, l);
  const w = await modRun(V, 'windows', null);
  ok(gateOf(same(w.chord, l.chord)) && verdictOf(same(w.ctrl, l.ctrl)), 'a Windows viewer on Linux: same family, identity', w);
  const mm = await modRun(V, 'mac', 'macOS');
  ok(verdictOf(same(mm.chord, ['Super_L+[mod4]', 'a+[mod4]', 'a-[mod4]', 'Super_L-[]'])), `a Mac viewer on a host whose record names macOS (hostPlatform): same family, ⌘ stays ⌘ (${mm.chord.join(' ')}; the tap is the viewer's)`, mm);
  const lm = await modRun(V, 'linux', 'darwin');
  ok(verdictOf(same(lm.ctrl, ['Super_L+[mod4]', 'a+[mod4]', 'a-[mod4]', 'Super_L-[]'])), `a Linux viewer on a Mac host: Ctrl is the host's ⌘ (${lm.ctrl.join(' ')})`, lm);
  const u = await modRun(V, 'unknown', null);
  ok(verdictOf(same(u.chord, l.chord)), 'a viewer that names no platform keeps its keys as pressed', u);
  // CONTROL: the view with no map (the pre-lane door) — the Mac viewer's ⌘+a goes as Super_L + a under mod4
  const vsrc = read('src/lib/xpra-view.js'), MAPLINE = "  const modMap = () => primaryModifierMap({ viewer: viewerPlatform(), host: typeof hostPlatform === 'function' ? hostPlatform() : hostPlatform });";
  ok(vsrc.split(MAPLINE).length === 2, 'CONTROL anchor: the view asks the table on one line');
  const V0 = await import(pathToFileURL(MUTXC.write('src/lib/xpra-view.js', editAnchor(vsrc, MAPLINE, '  const modMap = () => null;', "src/lib/xpra-view.js"), 'nomodmap')).href);
  const m0 = await modRun(V0, 'mac', null);
  ok(gateOf(same(m0.chord, ['Super_L+[mod4]', 'a+[mod4]', 'a-[mod4]', 'Super_L-[]'])) && verdictOf(same(m0.click, ['down[mod4]', 'up[mod4]'])), `CONTROL: without the map a Mac viewer's ⌘+a reaches the Linux app as ${m0.chord.join(' ')} and ⌘+click as mod4 — Super, never select-all`, m0);
}

console.log('§3e lane browser-uppercase-keys (a fleet user on a Mac, 2026-10-22: 「在 Chrome 浏览器里无法输入大写，导致输入密码的时候无法输入大写」): through the VIEW, the TYPED CHARACTER decides its level — Shift+letter, Shift+digit, Caps Lock, a Mac\'s Caps Lock + Shift, a Caps Lock flag over small letters, another layout\'s digit row; X never applies a Caps Lock of its own');
{
  // X's rule for what a key-action types (MEASURED, lane browser-uppercase-keys: xpra 6.5.4's own server keyboard code
  // programmed with this keymap + a real Chrome on the display — work/probe-xpra.mjs; the real rung is
  // test-desktop-xpra-window-open §8): a LETTER (an ALPHABETIC key) types its capital when exactly ONE of Shift / Lock is
  // held (Shift undoes Caps Lock — the Linux rule); any other two-level key types its shifted symbol iff Shift is held
  const xTypes = (P, q) => { const lv = P.X11_KEYMAP[q[7]] || []; const m = q[4]; if (/^[a-z]$/.test(lv[0] || '')) return (m.includes('shift') !== m.includes('lock')) ? lv[1] : lv[0]; return m.includes('shift') && lv[1] ? lv[1] : lv[0]; };
  // the shift level for letters is ON the published keymap (the brief's (b) — measured present): every letter [l, L], every
  // SHIFTED_TABLE key [base, symbol]
  const letters = Object.entries(P.X11_KEYMAP).filter(([, lv]) => /^[a-z]$/.test(lv[0]));
  ok(letters.length === 26 && gateOf(letters.every(([, lv]) => lv.length === 2 && lv[1] === lv[0].toUpperCase())) && verdictOf(Object.entries(P.SHIFTED_TABLE).every(([kc, n]) => same(P.X11_KEYMAP[kc], [P.KEYCODE_TABLE[kc], n]))), `the published keymap carries the SHIFT LEVEL: all 26 letters as [l, L] (38 = ${JSON.stringify(P.X11_KEYMAP[38])}) and every shifted symbol on its base key (10 = ${JSON.stringify(P.X11_KEYMAP[10])})`);
  /** One view, one viewer platform: DOM keystrokes in (each with its own CapsLock state), the key-actions out + what X types. */
  const typeRun = async (VV, viewer, events) => {
    const h = new El('div');
    const view = VV.createXpraView(h, { url: () => 'ws://x/stream', workerUrl: '/w.js', Worker: FakeWorker, decode: async () => ({ close() {} }), viewerPlatform: () => viewer, hostPlatform: null });
    const pane = h.children[0].children[1].children[0];
    pane.clientWidth = 400; pane.clientHeight = 300;
    await view.connect();
    const wk = await until(() => FakeWorker.instances[FakeWorker.instances.length - 1]);
    await until(() => wk.sent('hello').length);
    wk.feed(['hello', { 'packet-types': ['keyboard-config'] }]);
    wk.feed(['new-window', 1, 0, 0, 300, 200, { title: 'Sign in' }]);
    await sleep(20);
    const ime = pane.children[1];
    wk.posted.length = 0;
    for (const [type, key, code, keyCode, f = {}] of events) ime.fire(type, { key, code, keyCode, shiftKey: !!f.shift, ctrlKey: !!f.ctrl, getModifierState: (n) => n === 'CapsLock' && !!f.caps });
    const q = wk.sent('key-action');
    view.dispose();
    return { packets: q.map((x) => `${x[2]}${x[3] ? '+' : '-'}[${x[4].join(',')}]`), typed: q.filter((x) => x[3] && !P.MODIFIER_KEYNAMES.has(x[2])).map((x) => xTypes(P, x)) };
  };
  const SH = (t, f = {}) => [t, 'Shift', 'ShiftLeft', 16, { shift: t === 'keydown', ...f }];
  const CAPS = (t, f = {}) => [t, 'CapsLock', 'CapsLock', 20, f];
  const KY = (t, key, code, kc, f = {}) => [t, key, code, kc, f];
  // the keystrokes as each machine fires them — a Mac: Caps Lock's keydown when it turns ON, its keyup when it turns OFF,
  // and Caps Lock + Shift + a types "A"; Linux / Windows: a press and a release each time, Shift undoes Caps Lock ("a")
  const ROWS = [
    ['Shift+a', 'any', [SH('keydown'), KY('keydown', 'A', 'KeyA', 65, { shift: true }), KY('keyup', 'A', 'KeyA', 65, { shift: true }), SH('keyup')], ['A'], ['Shift_L+[shift]', 'a+[shift]', 'a-[shift]', 'Shift_L-[]']],
    ['Shift+1', 'any', [SH('keydown'), KY('keydown', '!', 'Digit1', 49, { shift: true }), KY('keyup', '!', 'Digit1', 49, { shift: true }), SH('keyup')], ['exclam'], ['Shift_L+[shift]', 'exclam+[shift]', 'exclam-[shift]', 'Shift_L-[]']],
    ['Shift held over b, c, then d', 'any', [SH('keydown'), KY('keydown', 'B', 'KeyB', 66, { shift: true }), KY('keyup', 'B', 'KeyB', 66, { shift: true }), KY('keydown', 'C', 'KeyC', 67, { shift: true }), KY('keyup', 'C', 'KeyC', 67, { shift: true }), SH('keyup'), KY('keydown', 'd', 'KeyD', 68), KY('keyup', 'd', 'KeyD', 68)], ['B', 'C', 'd'], ['Shift_L+[shift]', 'b+[shift]', 'b-[shift]', 'c+[shift]', 'c-[shift]', 'Shift_L-[]', 'd+[]', 'd-[]']],
    ['Caps Lock on, a, off, b (a Mac)', 'mac', [CAPS('keydown', { caps: true }), KY('keydown', 'A', 'KeyA', 65, { caps: true }), KY('keyup', 'A', 'KeyA', 65, { caps: true }), CAPS('keyup'), KY('keydown', 'b', 'KeyB', 66), KY('keyup', 'b', 'KeyB', 66)], ['A', 'b'], ['a+[shift]', 'a-[shift]', 'b+[]', 'b-[]']],
    ['Caps Lock on, a, off, b (Linux)', 'linux', [CAPS('keydown', { caps: true }), CAPS('keyup', { caps: true }), KY('keydown', 'A', 'KeyA', 65, { caps: true }), KY('keyup', 'A', 'KeyA', 65, { caps: true }), CAPS('keydown'), CAPS('keyup'), KY('keydown', 'b', 'KeyB', 66), KY('keyup', 'b', 'KeyB', 66)], ['A', 'b'], ['a+[shift]', 'a-[shift]', 'b+[]', 'b-[]']],
    ['a Mac\'s Caps Lock + Shift + a ("A" on the Mac)', 'mac', [CAPS('keydown', { caps: true }), SH('keydown', { caps: true }), KY('keydown', 'A', 'KeyA', 65, { shift: true, caps: true }), KY('keyup', 'A', 'KeyA', 65, { shift: true, caps: true }), SH('keyup', { caps: true }), CAPS('keyup')], ['A'], ['Shift_L+[shift]', 'a+[shift]', 'a-[shift]', 'Shift_L-[]']],
    ['Linux Caps Lock + Shift + a ("a" there)', 'linux', [CAPS('keydown', { caps: true }), CAPS('keyup', { caps: true }), SH('keydown', { caps: true }), KY('keydown', 'a', 'KeyA', 65, { shift: true, caps: true }), KY('keyup', 'a', 'KeyA', 65, { shift: true, caps: true }), SH('keyup', { caps: true })], ['a'], ['Shift_L+[shift]', 'a+[]', 'a-[]', 'Shift_L-[]']],
    ['the Caps Lock FLAG over small letters (a Mac whose Caps Lock switches the input source): a, Shift+b', 'mac', [KY('keydown', 'a', 'KeyA', 65, { caps: true }), KY('keyup', 'a', 'KeyA', 65, { caps: true }), SH('keydown', { caps: true }), KY('keydown', 'B', 'KeyB', 66, { shift: true, caps: true }), KY('keyup', 'B', 'KeyB', 66, { shift: true, caps: true }), SH('keyup', { caps: true })], ['a', 'B'], ['a+[]', 'a-[]', 'Shift_L+[shift]', 'b+[shift]', 'b-[shift]', 'Shift_L-[]']],
    ['a French layout: Shift+& types 1, & alone types &', 'any', [SH('keydown'), KY('keydown', '1', 'Digit1', 49, { shift: true }), KY('keyup', '1', 'Digit1', 49, { shift: true }), SH('keyup'), KY('keydown', '&', 'Digit1', 49), KY('keyup', '&', 'Digit1', 49)], ['1', 'ampersand'], ['Shift_L+[shift]', '1+[]', '1-[]', 'Shift_L-[]', 'ampersand+[shift]', 'ampersand-[shift]']],
    ['a CHORD keeps Shift as held (Ctrl+Shift+A, Caps Lock on: no lock) and Shift+Space keeps its Shift', 'linux', [KY('keydown', 'A', 'KeyA', 65, { shift: true, ctrl: true, caps: true }), KY('keyup', 'A', 'KeyA', 65, { shift: true, ctrl: true, caps: true }), KY('keydown', ' ', 'Space', 32, { shift: true }), KY('keyup', ' ', 'Space', 32, { shift: true })], null, ['a+[shift,control]', 'a-[shift,control]', 'space+[shift]', 'space-[shift]']],
  ];
  const results = [];
  for (const [name, who, events, typed, packets] of ROWS) for (const viewer of who === 'any' ? ['mac', 'linux'] : [who]) {
    const r = await typeRun(V, viewer, events);
    results.push({ name, viewer, r });
    ok(gateOf(same(r.packets, packets)) && (typed === null || verdictOf(same(r.typed, typed))), `${viewer} viewer — ${name}: the packets ${r.packets.join(' ')}${typed ? ` ⇒ X types ${JSON.stringify(r.typed)}` : ''}`, { want: { packets, typed }, got: r });
  }
  ok(verdictOf(results.every(({ r }) => !r.packets.some((x) => x.startsWith('Caps_Lock')) && !r.packets.some((x) => /\block\b/.test(x)))), 'no Caps_Lock key-action and no `lock` modifier ever leaves the view (X never applies a Caps Lock of its own on top of the viewer machine\'s)');
  ok(verdictOf(results.filter(({ name }) => /^Shift/.test(name)).every(({ r }) => { const up = r.packets.indexOf('Shift_L-[]'); const keyUp = r.packets.findIndex((x) => !x.startsWith('Shift_L') && x.includes('-[')); return up > keyUp && keyUp > 0; })), 'a held Shift is released only by its own keyup, after the keys typed under it — never tapped at its keydown (the ⌘-chord tap is ⌘\'s only), on a Mac viewer too');
  // RED CONTROL: the pre-fix trio (keyActionFor's flags passed through, Caps_Lock forwarded) — the same keystrokes
  const psrc = read('src/lib/xpra-proto.js');
  const LEVEL = '  return { keyname, keyval, string, keycode, modifiers: typedModifiers(modifiers, string, keyname, keycode) };';
  const CAPSL = "  if (keyname === 'Caps_Lock') return null;";
  ok(psrc.split(LEVEL).length === 2 && psrc.split(CAPSL).length === 2, 'CONTROL anchor: the level rule and the Caps Lock line are each one line in xpra-proto.js');
  const xp = MUTXC.write('src/lib/xpra-proto.js', editAnchor(editAnchor(psrc, LEVEL, '  return { keyname, keyval, string, keycode, modifiers };', "src/lib/xpra-proto.js"), CAPSL, '  void 0;', "src/lib/xpra-proto.js"), 'typedlevel');
  const xc = MUTXC.write('src/lib/xpra-client.js', read('src/lib/xpra-client.js').replace("from './xpra-proto.js'", `from '${fileUrl(xp)}'`), 'typedlevel');
  const xv = MUTXC.write('src/lib/xpra-view.js', read('src/lib/xpra-view.js').replace("from './xpra-client.js'", `from '${fileUrl(xc)}'`).replace("from './xpra-proto.js'", `from '${fileUrl(xp)}'`), 'typedlevel');
  const V0 = await import(fileUrl(xv));
  const pre = {};
  for (const i of [5, 7, 8]) { const [name, who, events] = ROWS[i]; pre[i] = await typeRun(V0, who === 'any' ? 'mac' : who, events); void name; }
  ok(gateOf(same(pre[5].typed, ['a'])) && gateOf(pre[5].packets.includes('a+[shift,lock]')) && verdictOf(pre[5].packets.some((x) => x.startsWith('Caps_Lock+'))), `RED CONTROL (the pre-fix keymap road): a Mac's Caps Lock + Shift + a goes as a+[shift,lock] ⇒ X types ${JSON.stringify(pre[5].typed)} — the small letter (the Mac typed "A"); the Caps Lock key itself went to X`, pre[5]);
  ok(verdictOf(same(pre[7].typed, ['A', 'b'])), `RED CONTROL: the Caps Lock FLAG over small letters ⇒ X types ${JSON.stringify(pre[7].typed)} — a is a capital and Shift+b is NOT (the user's report: no capitals where Shift is held)`, pre[7]);
  ok(verdictOf(same(pre[8].typed, ['exclam', '7'])), `RED CONTROL: a French layout's Shift+& ("1") and & ⇒ X types ${JSON.stringify(pre[8].typed)}`, pre[8]);
}

console.log('§5 x5 — ONE active viewer (docs/design-desktop-apps §7 P8-2): Watch sends no geometry and is fit-scaled, a dormant (blocked) pane never times out, a held hello re-sizes');
{
  // the client, run twice: the shipped file, and a PATCHED COPY without the x5 Watch guards (the pre-x5 control)
  const src = read('src/lib/xpra-client.js');
  const guards = [
    ["    if (state !== 'connected' || watch) return; // x5 Watch", "    if (state !== 'connected') return; // pre-x5"],
    ["    if (!win || win.wid !== mainWid || win.kind !== 'main' || watch || win.premap) return;", "    if (!win || win.wid !== mainWid || win.kind !== 'main' || win.premap) return;"],
  ];
  const guardHits = guards.map(([from]) => src.split(from).length - 1);
  ok(verdictOf(guardHits.every((n) => n === 1)), `the Watch guards are spelled once each in xpra-client.js (the control patches exactly them: ${guardHits.join(', ')})`);
  let mut = src; for (const [from, to] of guards) mut = mut.replace(from, to);
  const mutFile = MUTXC.write('src/lib/xpra-client.js', mut, 'watch');
  const runWatch = async (mod) => {
    FakeWorker.instances.length = 0;
    const c = mod.createXpraClient({ url: 'ws://x/s', workerUrl: '/w.js', screen: { width: 900, height: 600 }, Worker: FakeWorker, decode: async () => ({ close() {} }), log: null });
    c.watch = true; c.viewOnly = true;
    c.connect();
    const w = await until(() => FakeWorker.instances[0]);
    await until(() => w.sent('hello').length);
    w.feed(['hello', { 'packet-types': ['keyboard-config', 'display-configure'] }]);
    w.feed(['new-window', 1, 0, 0, 1200, 700, { title: 'held', 'window-type': ['NORMAL'] }]);
    const n0 = w.all.length;
    c.resize(640, 480);
    w.feed(['window-move-resize', 1, 0, 0, 1100, 650, 0]);
    await sleep(30);
    const after = w.all.slice(n0).map((p) => p[0]);
    const map = w.sent('map-window')[0];
    return { c, w, after, map };
  };
  try {
    const A = await runWatch(C);
    ok(verdictOf(same(A.map, ['map-window', 1, 0, 0, 1200, 700, {}])), 'Watch: a window is drawn where the SERVER has it (1200x700 — the active viewer\'s geometry), never fitted to this pane', A.map);
    ok(A.after.length === 0 && A.c.windows.get(1).w === 1100, `Watch: resize() and the server's own geometry send NOTHING — no display-configure, no configure-window, no belt (${A.after.join(', ') || 'nothing sent'}) — the window just follows the server (1100x650)`, A.after);
    A.c.watch = false;
    const back = A.w.all.slice(-2).map((p) => [p[0], ...(p[0] === 'configure-window' ? p.slice(2, 6) : [])]);
    ok(gateOf(same(back[0], ['display-configure'])) && back[1][0] === 'configure-window' && back[1][1] === 0 && back[1][2] === 0 && back[1][3] === 640 && back[1][4] === 480, 'leaving Watch (the pane took over) re-fits to THIS pane: display-configure then the main\'s configure-window 640x480 at 0,0', back);
    A.c.close();
    const M = await runWatch(await import(mutFile));
    ok(verdictOf(M.after.includes('display-configure')) || verdictOf(M.after.includes('configure-window')), `CONTROL: the pre-x5 client in the same Watch pane sends geometry (${M.after.join(', ')}) — the r3 open item, a Watch pane resizing the holder's app`, M.after);
    M.c.close();
  } finally { /* MUTXC's scratch dir is removed at exit */ }

  // DORMANT: a blocked pane's hello is held by the bridge — no hello timeout while dormant; a hello that arrives later with the pane changed re-sizes
  FakeWorker.instances.length = 0;
  const d = C.createXpraClient({ url: 'ws://x/s', workerUrl: '/w.js', screen: { width: 900, height: 600 }, Worker: FakeWorker, decode: async () => ({ close() {} }), log: null, helloTimeoutMs: 60 });
  d.dormant = true;
  d.connect();
  const dw = await until(() => FakeWorker.instances[0]);
  await until(() => dw.sent('hello').length);
  await sleep(150);
  ok(d.state !== 'closed' && verdictOf(d.dormant), `a DORMANT (blocked) client outlives its hello timeout (60 ms; ${d.state} after 150 ms) — it waits for its turn, not for a timeout`);
  d.resize(700, 500);
  d.dormant = false; // Resume here
  dw.feed(['hello', { 'packet-types': ['keyboard-config', 'display-configure'] }]);
  const firstTwo = dw.all.slice(1, 3).map((p) => p[0]);
  const disp = dw.sent('display-configure')[0];
  ok(d.state === 'connected' && gateOf(same(firstTwo, ['keyboard-config', 'display-configure'])) && gateOf(disp) && verdictOf(same(disp[1]['desktop-size'], [700, 500])), 'the held hello carried 900x600; the pane is 700x500 when the server answers ⇒ the keymap, then display-configure 700x500 (the display follows the pane of NOW)', { firstTwo, disp: disp && disp[1]['desktop-size'] });
  d.close();
  FakeWorker.instances.length = 0;
  const e = C.createXpraClient({ url: 'ws://x/s', workerUrl: '/w.js', screen: { width: 900, height: 600 }, Worker: FakeWorker, decode: async () => ({ close() {} }), log: null, helloTimeoutMs: 60 });
  e.connect();
  await until(() => FakeWorker.instances[0]);
  await sleep(150);
  ok(e.state === 'closed' && verdictOf(/no hello/.test(e.closedReason || '')), `CONTROL: the same client NOT dormant closes on its hello timeout (${e.closedReason})`);

  // THE VIEW: Watch scales the stage to fit (contain — never cropped); active is identity; a cut (close 4001) reconnects at once
  const host = new El('div');
  FakeWorker.instances.length = 0;
  const view = V.createXpraView(host, { url: () => 'ws://x/stream', workerUrl: '/w.js', autoReconnect: true, Worker: FakeWorker, decode: async () => ({ close() {} }) });
  const pane = view.pane; pane.clientWidth = 800; pane.clientHeight = 500;
  view.setMode('watch');
  await view.connect();
  const vw = await until(() => FakeWorker.instances[0]);
  await until(() => vw.sent('hello').length);
  vw.feed(['hello', { 'packet-types': ['keyboard-config', 'display-configure'] }]);
  vw.feed(['new-window', 1, 0, 0, 1600, 800, { title: 'big', 'window-type': ['NORMAL'] }]);
  ok(view.stage.style.transform === 'translate(0px, 50px) scale(0.5)' && view.stageScale === 0.5 && view.client.watch === true && view.client.viewOnly === true, `Watch: a 1600x800 window in an 800x500 pane ⇒ the stage is scaled by min(800/1600, 500/800) = 0.5 — the whole picture, never cropped — and CENTRED (the 100 px of slack split: +50 px) (${view.stage.style.transform})`);
  vw.feed(['window-move-resize', 1, 0, 0, 400, 1000, 0]);
  ok(view.stage.style.transform === 'translate(300px, 0px) scale(0.5)', 'the server moving the window re-fits the stage (400x1000 ⇒ 500/1000 = 0.5, centred: +300 px)', view.stage.style.transform);
  // THE CAP (2.369.156, the product's default): a pane LARGER than the app shows it 1:1, centred — never blown up
  vw.feed(['window-move-resize', 1, 0, 0, 500, 300, 0]);
  const upscale = Math.min(800 / 500, 500 / 300);
  ok(view.stageScale === 1 && view.stage.style.transform === 'translate(150px, 100px)' && view.stageOffset.x === 150 && view.stageOffset.y === 100, `Watch: a 500x300 window in an 800x500 pane stays at scale 1 (crisp 1:1), centred at +150,+100 (${view.stage.style.transform}) — CONTROL: the uncapped fit would blow it up ${upscale.toFixed(2)}x`, { t: view.stage.style.transform, s: view.stageScale });
  vw.feed(['window-move-resize', 1, 0, 0, 400, 1000, 0]);
  const before = vw.all.length;
  pane.clientWidth = 300; pane.clientHeight = 300; view.client.resize(300, 300);
  ok(vw.all.length === before, 'Watch: a pane resize sends nothing (resize() is a no-op for the geometry — the verifier\'s LOW)');
  view.setMode('active');
  ok(view.stage.style.transform === '' && view.client.watch === false && view.client.viewOnly === false && vw.sent('display-configure').length === 1, 'active: identity stage, input on, and the pane\'s own size goes out once (display-configure)');
  view.setMode('blocked');
  ok(view.client.dormant === true && view.client.viewOnly === true, 'blocked: the client is dormant and view-only (the window overlay covers the pane)');
  const n = FakeWorker.instances.length;
  vw.feed(['close', "4001: 'blocked: active on another client'"]); // the upstream Protocol.js's own words for an unmapped close code (close_event_str)
  await until(() => FakeWorker.instances.length > n, 500, 5);
  ok(FakeWorker.instances.length === n + 1 && view.client.dormant === true, 'a CUT (the bridge closed 4001 — another client resumed here) reconnects AT ONCE as a dormant viewer — never the ladder\'s 1 s, so the pane stays seated for re-election');
  view.dispose();
}

console.log('§5b A PANE NOBODY SEES MEASURES NOTHING: the program behind it keeps its size (a window put down, a tab behind another, a phone)');
{
  const scene = async (Mod, { w = 800, h = 500, opts = {} } = {}) => {
    FakeWorker.instances.length = 0; const host = new El('div'), view = Mod.createXpraView(host, { url: () => 'ws://x/stream', workerUrl: '/w.js', Worker: FakeWorker, decode: async () => ({ close() {} }), pixelRatio: () => 1, dpi: 96, ...opts });
    const S = { view, wk: null, sizes: (n) => (S.wk ? S.wk.sent(n).map((p) => `${p[4]}x${p[5]}`) : []) };
    S.lay = async (x, y) => { view.pane.clientWidth = x; view.pane.clientHeight = y; for (const o of observers) if (o.el === view.pane && !o.off) o.cb(); await sleep(230); };   // (the view waits 150 ms for a pane to come to rest)
    S.begun = async () => { await until(() => FakeWorker.instances[0], 400, 10); S.wk = FakeWorker.instances[0] || null; if (!S.wk) return false; await until(() => S.wk.sent('hello').length); S.wk.feed(['hello', { 'packet-types': ['keyboard-config', 'display-configure'] }]); S.wk.feed(['new-window', 1, 0, 0, 400, 300, { title: 'Painter', 'size-constraints': { 'minimum-size': [1, 1] }, 'window-type': ['NORMAL'] }]); await sleep(20); return true; };
    view.pane.clientWidth = w; view.pane.clientHeight = h; await view.connect(); S.at = await S.begun(); return S;
  };
  const put = async (Mod) => { const S = await scene(Mod), map = S.sizes('map-window').pop(); await S.lay(0, 0); S.view.setMode('watch'); S.view.setMode('active'); const away = S.sizes('configure-window'); await S.lay(800, 500); const back = S.sizes('configure-window').length - away.length; await S.lay(640, 420); const other = S.sizes('configure-window').pop(); S.view.dispose(); return { map, away, back, other }; };
  const now = await put(V); ok(now.map === '800x500' && now.away.length === 0 && now.back === 0 && now.other === '640x420', 'put down and taken up again the program hears nothing of it; a pane of another size is followed as before', now);
  const load = async (Mod, opts) => { const S = await scene(Mod, { w: 0, h: 0, opts }), at = S.at, first = S.sizes('map-window').pop() || null, n = S.sizes('configure-window').length; await S.lay(780, 510); if (!at) await S.begun(); const shown = S.sizes('map-window').pop(), told = S.sizes('configure-window').slice(n); S.view.dispose(); return { at, first, shown, told }; };
  const measured = { unseenPane: () => ({ width: 780, height: 510 }) }, a = await load(V, measured), b = await load(V, { unseenPane: () => null }), c = await load(V, {});
  ok(a.at && a.first === '780x510' && a.told.length === 0, 'a page that is loaded with the window put down: the program has the size that its window was measured to have, and hears no other as it is shown', a);
  ok([b, c].every((x) => !x.at && x.first === null && x.shown === '780x510' && x.told.length === 0), '…and where nobody can say one (a tab behind another, a phone) nothing is told at all: the stream begins as the picture is first shown, with the size it has', { b, c });
  const gone = await scene(V, { w: 0, h: 0 }); gone.view.disconnect(); await gone.lay(780, 510); ok(!(await gone.begun()), 'a view that was given up meanwhile begins no stream as its place is shown'); gone.view.dispose();
  const file = MUTXC.write('src/lib/xpra-view.js', editAnchor(editAnchor(read('src/lib/xpra-view.js'), 'const paneSize = () => { sized(); return lastPane; };', 'const paneSize = () => ({ width: Math.max(1, pane.clientWidth || 1), height: Math.max(1, pane.clientHeight || 1) });', 'src/lib/xpra-view.js'), 'unseen = !sized(); if (unseen) return;', '', 'src/lib/xpra-view.js'), 'hidden-is-one'), W1 = await import(pathToFileURL(file).href);
  const red = await put(W1), red2 = await load(W1, measured), red3 = await load(W1, {}); ok(red.away.includes('1x1') && red.back > 0 && red2.first === '1x1' && red3.first === '1x1', 'RED (as it was): put down, the program is squeezed to 1 × 1 and laid out anew on the way back; a page loaded so opens it at 1 × 1', { red, red2, red3 });
}

console.log('§6 HiDPI + THE APP\'S MINIMUM (2.369.158, docs/design-desktop-apps.zh.md §7.6): device px end to end, the min pane from size-constraints, the scaled-to-fit picture');
{
  // ── the PURE words ──
  ok(verdictOf(P.METADATA_SUPPORTED.includes('size-constraints')), 'the hello asks for `size-constraints` — xpra 6.x\'s NAME for the X size hints (the server only sends the keys a client lists)');
  // the root cause of the owner's cropped calculator: xpra filters window metadata by the client's list (measured on 6.5.3:
  // the calculator's new-window carried has-alpha,title,class-instance,window-type,decorations — no hints — under the v21 list)
  const serverMeta = { title: 'Calculator', 'size-constraints': { increment: [2, 2], 'minimum-size': [720, 1232] } };
  const filtered = (list) => Object.fromEntries(Object.entries(serverMeta).filter(([k]) => list.includes(k)));
  const OLD = P.METADATA_SUPPORTED.filter((k) => k !== 'size-constraints');
  const fitNew = P.fitGeometry({ paneW: 1400, paneH: 800 }, P.sizeHintsOf(filtered(P.METADATA_SUPPORTED)));
  const fitOld = P.fitGeometry({ paneW: 1400, paneH: 800 }, P.sizeHintsOf(filtered(OLD)));
  ok(fitNew.h === 1232 && fitNew.w === 2156, `the fit NEVER asks for less than the app's minimum: a 1400x800 pane ⇒ ${fitNew.w}x${fitNew.h} (the minimum height 1232 and the pane's shape at that scale — lane D (a); the view scales the picture to fill)`, fitNew);
  ok(fitOld.h === 800, `CONTROL: under the pre-fix metadata list the hints never arrive and the same pane asks for ${fitOld.w}x${fitOld.h} — below the minimum, X clamps it and the pane crops the keypad (the owner's screenshot)`, fitOld);
  ok(gateOf(same(P.devicePane({ width: 640, height: 400 }, 2), { width: 1280, height: 800 })) && gateOf(same(P.devicePane({ width: 641.4, height: 400 }, 1.25), { width: 801, height: 500 })) && gateOf(same(P.devicePane({ width: 733, height: 700 }, 1.15), { width: 842, height: 805 })) && verdictOf(same(P.devicePane({ width: 640, height: 400 }, 'x'), { width: 640, height: 400 })), 'devicePane: CSS px × the ratio, rounded DOWN (2 ⇒ 1280x800; 641.4 × 1.25 = 801.75 ⇒ 801, never 802 — whose 641.6 CSS box overflows the pane; 700 × 1.15 = 804.99…98 ⇒ 805, float noise absorbed; a junk ratio ⇒ 1)');
  ok(verdictOf(same(P.minPaneCss({ 'minimum-size': [720, 1232], increment: [2, 2] }, 2), { w: 360, h: 616 })), 'minPaneCss: the calculator at GDK_SCALE=2 (minimum 720x1232 device px) on a 2x screen needs a 360x616 CSS pane');
  ok(verdictOf(same(P.minPaneCss({ 'minimum-size': [721, 1233] }, 2), { w: 361, h: 617 })), 'minPaneCss rounds UP (721x1233 at 2 ⇒ 361x617 — never a pane half a pixel short)');
  ok(gateOf(same(P.minPaneCss({ 'base-size': [4, 4], increment: [6, 13] }, 1), { w: 4, h: 4 })) && verdictOf(same(P.minPaneCss({ 'base-size': [4, 4], increment: [6, 13], 'minimum-size': [10, 17] }, 1), { w: 10, h: 17 })), 'minPaneCss: the minimum wins, an unset minimum falls back to the base (ICCCM) — xterm\'s 10x17');
  ok(P.minPaneCss(null, 2) === null && P.minPaneCss({}, 2) === null && P.minPaneCss({ increment: [6, 13] }, 2) === null && P.minPaneCss({ 'minimum-size': [0, 5] }, 1) === null, 'missing hints (or neither size, or a zero size) ⇒ NO minimum');
  let everyRatio = true; const bad = [];
  for (const r of [1, 1.1, 1.25, 1.333, 1.5, 1.75, 2, 2.5, 3]) for (const [mw, mh] of [[720, 1232], [721, 1233], [10, 17], [333, 555]]) {
    const m = P.minPaneCss({ 'minimum-size': [mw, mh] }, r); const d = P.devicePane({ width: m.w, height: m.h }, r);
    const g = P.fitGeometry({ paneW: d.width, paneH: d.height }, { 'minimum-size': [mw, mh], increment: [3, 7], 'base-size': [1, 1] });
    if (d.width < mw || d.height < mh || g.w > d.width || g.h > d.height) { everyRatio = false; bad.push({ r, mw, mh, d, g }); }
  }
  ok(verdictOf(everyRatio), 'for 9 ratios × 4 minimums: a pane of exactly minPaneCss holds the minimum in device px AND the increment-snapped fit never exceeds it (never cropped at the clamp)', bad.slice(0, 3));

  // ── the client: device px out, the display's dpi (never 96 × ratio), the main's constraints named ──
  const src = read('src/lib/xpra-client.js');
  const ratioLine = "  const ratioNow = () => P.pixelRatioOf(typeof ratio === 'function' ? ratio() : ratio);";
  ok(src.split(ratioLine).length === 2, 'the ratio is read in ONE place in xpra-client.js (the control patches exactly it)');
  const mutFile = MUTXC.write('src/lib/xpra-client.js', editAnchor(src, ratioLine, '  const ratioNow = () => 1; // pre-fix: CSS px are X px', "src/lib/xpra-client.js"), 'dpr');
  const runDpr = async (mod) => {
    FakeWorker.instances.length = 0;
    const cons = [];
    const c = mod.createXpraClient({ url: 'ws://x/s', workerUrl: '/w.js', screen: { width: 700, height: 450 }, ratio: () => 2, dpi: 96, Worker: FakeWorker, decode: async () => ({ close() {} }), log: null, on: { constraints: (h) => cons.push(h) } });
    c.connect();
    const w = await until(() => FakeWorker.instances[0]);
    await until(() => w.sent('hello').length);
    w.feed(['hello', { 'packet-types': ['keyboard-config', 'display-configure'] }]);
    w.feed(['new-window', 1, 0, 0, 720, 1232, { title: 'Calculator', 'size-constraints': { increment: [2, 2], 'minimum-size': [720, 1232] }, 'window-type': ['NORMAL'] }]);
    c.resize(800, 700);
    return { c, w, cons, hello: w.sent('hello')[0][1], map: w.sent('map-window')[0], disp: w.sent('display-configure').slice(-1)[0], cfg: w.sent('configure-window').slice(-1)[0] };
  };
  try {
    const A = await runDpr(C);
    ok(gateOf(same(A.hello.display.desktop_size, [1400, 900])) && A.hello.screen_sizes[0][1] === 1400 && A.hello.screen_sizes[0][2] === 900, `ratio 2: the hello's desktop size is the pane in DEVICE px (700x450 CSS ⇒ ${A.hello.display.desktop_size.join('x')})`);
    ok(A.hello.dpi.x === 96 && A.disp[1].dpi.x === 96, 'the hello and every display-configure carry the DISPLAY\'s font dpi (96 at GDK_SCALE=2) — never 96 × the ratio (xpra would rewrite Xft.dpi to 192: 4x text, measured)');
    ok(verdictOf(same(A.map.slice(2, 6), [0, 0, 1918, 1232])), `the main window is mapped at the device-px fit, the height held at its minimum 1232 and the width at the pane's shape (the 900 px pane is shorter — the view scales, lane D (a) fills): ${A.map.slice(2, 6).join(',')}`);
    ok(gateOf(same(A.disp[1]['desktop-size'], [1600, 1400])) && verdictOf(same(A.cfg.slice(2, 6), [0, 0, 1600, 1400])), `resize(800x700 CSS) ⇒ display-configure 1600x1400 and the main refitted 1600x1400 at 0,0 (device px, ≥ the minimum): ${A.disp[1]['desktop-size']} / ${A.cfg.slice(2, 6)}`);
    ok(A.cons.length === 1 && gateOf(same(A.cons[0], { increment: [2, 2], 'minimum-size': [720, 1232] })) && verdictOf(same(A.c.mainConstraints, A.cons[0])), 'on.constraints names the MAIN window\'s size constraints once (and mainConstraints reads them)', A.cons);
    A.w.feed(['window-metadata', 1, { 'size-constraints': { increment: [2, 2], 'minimum-size': [800, 1300] } }]);
    ok(A.cons.length === 2 && A.cons[1]['minimum-size'][1] === 1300, 'a size-constraints change on the main window is announced again (the window re-clamps)');
    A.w.feed(['window-metadata', 1, { title: 'Calculator — sci' }]);
    ok(A.cons.length === 2, 'a metadata change that is not the constraints announces nothing');
    A.w.feed(['lost-window', 1]);
    ok(A.cons.length === 3 && A.cons[2] === null, 'the main window gone ⇒ constraints null (no minimum any more)');
    A.c.close();
    const M = await runDpr(await import(mutFile));
    ok(gateOf(same(M.hello.display.desktop_size, [700, 450])) && verdictOf(same(M.disp[1]['desktop-size'], [1408, 1232])), `CONTROL: the pre-fix client (CSS px are X px) says ${M.hello.display.desktop_size.join('x')} / ${M.disp[1]['desktop-size'].join('x')} — a 96-dpi bitmap the 2x screen blows up (the owner's "looks like VNC")`);
    M.c.close();
  } finally { /* MUTXC's scratch dir is removed at exit */ }

  // ── the view: device-px canvases in CSS boxes, the pointer ×ratio, the minimum out, scaled-to-fit (never cropped) ──
  const vsrc = read('src/lib/xpra-view.js');
  const vLine = "  const screenRatio = () => pixelRatioOf(typeof pixelRatio === 'function' ? pixelRatio() : pixelRatio);";
  ok(vsrc.split(vLine).length === 2, 'the view reads the ratio in ONE place (the control patches exactly it)');
  const runView = async (mod) => {
    FakeWorker.instances.length = 0;
    const host = new El('div'); const mins = [];
    const view = mod.createXpraView(host, { url: () => 'ws://x/stream', workerUrl: '/w.js', Worker: FakeWorker, decode: async () => ({ close() {} }), pixelRatio: () => 2, dpi: 96, onMinSize: (m) => mins.push(m) });
    const pane = view.pane; pane.clientWidth = 700; pane.clientHeight = 450; pane.rect = { left: 10, top: 20 };
    await view.connect();
    const w = await until(() => FakeWorker.instances[0]);
    await until(() => w.sent('hello').length);
    w.feed(['hello', { 'packet-types': ['keyboard-config', 'display-configure'] }]);
    w.feed(['new-window', 1, 0, 0, 720, 1232, { title: 'Calculator', 'size-constraints': { increment: [2, 2], 'minimum-size': [720, 1232] }, 'window-type': ['NORMAL'] }]);
    const winEl = view.stage.children[0];
    return { view, w, mins, winEl, pane };
  };
  const vMut = MUTXC.write('src/lib/xpra-view.js', editAnchor(vsrc, vLine, '  const screenRatio = () => 1; // pre-fix', "src/lib/xpra-view.js"), 'dpr');
  try {
    const A = await runView(V);
    const cv = A.winEl.children[0];
    ok(cv.width === 1918 && cv.height === 1232 && A.winEl.style.width === '959px' && A.winEl.style.height === '616px' && cv.style.width === '959px' && cv.style.height === '616px', `the canvas backing store is DEVICE px (${cv.width}x${cv.height}) in a CSS box of device ÷ 2 (${A.winEl.style.width} × ${A.winEl.style.height}) — 1:1 on the 2x screen, crisp`);
    ok(gateOf(same(A.mins, [{ w: 360, h: 616 }])) && verdictOf(same(A.view.minSize, { w: 360, h: 616 })), 'onMinSize hands the window the smallest pane in CSS px (360x616)', A.mins);
    const s = A.view.stageScale;
    ok(Math.abs(s - 700 / 959) < 1e-9 && Math.abs(959 * s - 700) < 1e-6 && 616 * s <= 450 + 1e-6 && 450 - 616 * s < 1 && A.view.fitBadge.style.display === '' && A.view.fitBadge.textContent === 'Scaled to fit — the app needs at least 360×616', `a 450 px tall pane under a 616 px minimum: the ACTIVE picture is scaled to fit (${s.toFixed(3)}), never cropped, and the badge says why ("${A.view.fitBadge.textContent}")`);
    A.w.posted.length = 0;
    const ox = A.view.stageOffset.x;
    A.pane.fire('pointerdown', { clientX: 10 + ox + 100 * s, clientY: 20 + 200 * s, button: 0, pointerId: 1 });
    const ba = A.w.all.slice(-1)[0];
    ok(ba[0] === 'button-action' && Math.abs(ba[4][0] - 200) <= 1 && Math.abs(ba[4][1] - 400) <= 1, `the pointer is mapped through the stage's fit AND the ratio: CSS (100,200) on the scaled stage ⇒ device (${ba[4][0]},${ba[4][1]}) ≈ (200,400)`, ba);
    A.pane.clientWidth = 800; A.pane.clientHeight = 700;
    observers.filter((o) => o.el === A.pane && !o.off).forEach((o) => o.cb());
    await until(() => (A.view.stageScale === 1 ? true : null), 1000, 10);
    ok(A.view.stageScale === 1 && A.view.fitBadge.style.display === 'none' && A.view.stage.style.transform === '', 'a pane that holds the minimum: identity stage, no badge, the app at 0,0 (its increment leftover right/bottom, as before)');
    A.view.dispose();
    const M = await runView(await import(vMut));
    const mcv = M.winEl.children[0];
    ok(!(mcv.width === 1918 && M.winEl.style.width === '959px'), `CONTROL: the pre-fix view (ratio 1) draws the canvas at CSS size = backing store (${mcv.width} px wide in a ${M.winEl.style.width} box, the hello ${M.w.sent('hello')[0][1].display.desktop_size.join('x')}) — the 96-dpi bitmap upscaled by the 2x screen`);
    M.view.dispose();
  } finally { /* MUTXC's scratch dir is removed at exit */ }
}

console.log('§6b HiDPI r2 — the verifier\'s findings: fractional ratios stay 1:1, the display CONTAINS the fitted app, an active scale only in the minimum case');
{
  // a PRE-FIX trio: copies of proto/client/view (imports rewired to each other) with named levers pulled back
  const mkTrio = async (tag, { proto = [], client = [], view = [] } = {}) => {
    const edit = (src, subs, file) => { for (const [from, to] of subs) { if (src.split(from).length !== 2) throw new Error(`${file}: lever not spelled exactly once: ${from.slice(0, 80)}`); src = editAnchor(src, from, to, `src/lib/xpra-${file}.js`); } return src; };
    const xp = MUTXC.write('src/lib/xpra-proto.js', edit(read('src/lib/xpra-proto.js'), proto, 'proto'), tag, { same: !proto.length }); // an unedited member of the trio says so (B-0d3e); `edit` throws on a missing lever
    const xc = MUTXC.write('src/lib/xpra-client.js', edit(read('src/lib/xpra-client.js'), client, 'client').replace("from './xpra-proto.js'", `from '${fileUrl(xp)}'`), tag);
    const xv = MUTXC.write('src/lib/xpra-view.js', edit(read('src/lib/xpra-view.js'), view, 'view').replace("from './xpra-client.js'", `from '${fileUrl(xc)}'`).replace("from './xpra-proto.js'", `from '${fileUrl(xp)}'`), tag);
    const cleanup = () => { /* MUTXC's scratch dir is removed at exit */ };
    return { P: await import(fileUrl(xp)), C: await import(fileUrl(xc)), V: await import(fileUrl(xv)), cleanup };
  };
  const ROUND = ['  const round = cover ? (v) => Math.ceil(v - 1e-6) : (v) => Math.floor(v + 1e-6);', '  const round = (v) => Math.round(v); // pre-fix (r1): to the nearest'];
  const NO_SLACK = ['  const FIT_SLACK_CSS = 1;', '  const FIT_SLACK_CSS = 0;'];
  const PANE_DISPLAY = ['    return { width: Math.max(ft.paneW, g ? g.x + g.w : 0), height: Math.max(ft.paneH, g ? g.y + g.h : 0) };', '    return { width: ft.paneW, height: ft.paneH };'];
  const ALL_WINDOWS = ["      else if (mode === 'watch') {\n        for (const w of client.windows.values())", "      else if (true) {\n        for (const w of client.windows.values())"];

  // ── F1 (major): a fractional ratio — the device pane never overflows the pane ⇒ the stage stays identity, the picture 1:1 ──
  let worst = null;
  for (const r of [1, 1.1, 1.25, 1.333, 1.5, 1.75, 2, 2.25, 2.5, 3]) for (let w = 200; w <= 1400; w += 1) { const d = P.devicePane({ width: w, height: w }, r); const over = d.width / r - w; if (over > 1e-9 || w - d.width / r >= 1 / r) { worst = { r, w, d: d.width, over }; break; } }
  ok(P.gridStep(2) === 2 && P.gridStep(1) === 1 && P.gridStep(1.5) === 3 && P.gridStep(1.25) === 5 && P.gridStep(1.75) === 7 && P.gridStep(1.1) === 11 && P.gridStep(1.3337) === 1, 'gridStep: the smallest device step whose CSS size is a WHOLE CSS px (2 ⇒ 2 — an odd width at DPR 2 is 697.5 CSS, measured resampled —, 1.5 ⇒ 3, 1.25 ⇒ 5, 1.75 ⇒ 7, 1.1 ⇒ 11; none ≤ 16 ⇒ 1)');
  let exact = true; const inexact = [];
  for (const r of [1, 1.1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 3]) for (let n = 1; n <= 2000; n += 1) { const b = P.backingSize(n, r); const u = b / r; if (b < n || b - n >= P.gridStep(r) || Math.abs(u - Math.round(u)) > 1e-6) { exact = false; inexact.push({ r, n, b }); break; } }
  ok(verdictOf(exact), 'backingSize: for 9 ratios × every size 1..2000 the backing is ≥ the window, less than one step larger, and its CSS box (backing ÷ ratio) is a whole CSS px', inexact.slice(0, 3));
  const cssOf = (n, r) => n / r;
  ok(!Number.isInteger(cssOf(1346, 1.5)) && !Number.isInteger(cssOf(1395, 2)) && P.backingSize(1395, 2) === 1396 && P.backingSize(1346, 1.5) === 1347, `CONTROL: the unpadded boxes are not whole CSS px — 1346 at 1.5 = ${cssOf(1346, 1.5).toFixed(3)} CSS, 1395 at 2 = ${cssOf(1395, 2)} CSS (measured: resampled, 1.5 % / 18.6 % of the pixels off); padded: 1347 ⇒ 898, 1396 ⇒ 698`);
  ok(worst === null, 'for 10 ratios × every pane width 200..1400: the device pane\'s CSS box (device ÷ ratio) is never larger than the pane and less than one device px short of it', worst);
  const preRound = (w, r) => Math.round(w * r) / r - w;
  ok(preRound(733, 1.5) > 0.3 && preRound(898, 1.25) > 0.3 && preRound(898, 1.75) > 0.2, `CONTROL: the pre-fix rounding (to the nearest) makes a CSS box LARGER than the pane — 733 × 1.5 ⇒ 1100 device ⇒ ${(1100 / 1.5).toFixed(2)} CSS, 898 × 1.25 ⇒ 1123 ⇒ ${(1123 / 1.25).toFixed(1)}, 898 × 1.75 ⇒ 1572 ⇒ ${(1572 / 1.75).toFixed(2)} (the verifier's probe3 §B)`);
  const runFrac = async (mod) => {
    FakeWorker.instances.length = 0;
    const host = new El('div');
    const view = mod.createXpraView(host, { url: () => 'ws://x/stream', workerUrl: '/w.js', Worker: FakeWorker, decode: async () => ({ close() {} }), pixelRatio: () => 1.5, dpi: 144 });
    view.pane.clientWidth = 898; view.pane.clientHeight = 733;
    await view.connect();
    const w = await until(() => FakeWorker.instances[0]);
    await until(() => w.sent('hello').length);
    w.feed(['hello', { 'packet-types': ['keyboard-config', 'display-configure'] }]);
    // GNOME Calculator at 1.5x (GDK_SCALE 1, 144 dpi): minimum 370x616 device px (measured), no increment
    w.feed(['new-window', 1, 0, 0, 370, 616, { title: 'Calculator', 'size-constraints': { 'minimum-size': [370, 616] }, 'window-type': ['NORMAL'] }]);
    await sleep(5);
    return { view, map: w.sent('map-window')[0] };
  };
  {
    const A = await runFrac(V);
    const fcv = A.view.stage.children[0].children[0];
    ok(fcv.width === 1347 && fcv.height === 1101 && fcv.style.width === '898px' && fcv.style.height === '734px', `…and its canvas backing is the window rounded UP to the ratio's grid step (1347x1099 ⇒ ${fcv.width}x${fcv.height}, multiples of 3 at 1.5) in a CSS box of ${fcv.style.width} × ${fcv.style.height} — whole CSS px, so the browser draws it 1:1 (1347 / 1.5 = 898 exactly; the bare 1346 / 1.5 = 897.33… CSS is snapped and RESAMPLED — measured 1.5 % of the pixels off)`, { w: fcv.width, h: fcv.height, cw: fcv.style.width, ch: fcv.style.height });
    ok(gateOf(same(A.map.slice(4, 6), [1347, 1099])) && A.view.stageScale === 1 && A.view.stage.style.transform === '' && A.view.fitBadge.style.display === 'none', `DPR 1.5, an 898x733 pane holding the calculator: the app is fitted to ${A.map.slice(4, 6).join('x')} device px (CSS ${(A.map[4] / 1.5).toFixed(2)} × ${(A.map[5] / 1.5).toFixed(2)} ≤ the pane) and the stage stays IDENTITY — no transform, no badge (the picture is the canvas 1:1)`, { map: A.map, scale: A.view.stageScale, t: A.view.stage.style.transform });
    A.view.dispose();
    const T = await mkTrio('frac', { proto: [ROUND], view: [NO_SLACK] });
    try {
      const B = await runFrac(T.V);
      ok(gateOf(same(B.map.slice(4, 6), [1347, 1100])) && B.view.stageScale < 1 && B.view.fitBadge.style.display === '', `CONTROL: the pre-fix rounding (and no slack) fits 1347x1100 and the stage takes scale(${B.view.stageScale.toFixed(6)}) with the "Scaled to fit" badge on a pane that HOLDS the app — the resampled, blurred picture the verifier measured (4.18 % of the pixels off)`, { map: B.map, scale: B.view.stageScale });
      B.view.dispose();
    } finally { T.cleanup(); }
  }

  // ── F2 (major): the X display CONTAINS the window it places — a phone pane smaller than the app's minimum ──
  const runPhone = async (mod) => {
    FakeWorker.instances.length = 0;
    const c = mod.createXpraClient({ url: 'ws://x/s', workerUrl: '/w.js', screen: { width: 320, height: 491 }, ratio: () => 2, dpi: 96, Worker: FakeWorker, decode: async () => ({ close() {} }), log: null });
    c.connect();
    const w = await until(() => FakeWorker.instances[0]);
    await until(() => w.sent('hello').length);
    w.feed(['hello', { 'packet-types': ['keyboard-config', 'display-configure'] }]);
    w.feed(['new-window', 1, 0, 0, 740, 1232, { title: 'Calculator', 'size-constraints': { increment: [2, 2], 'minimum-size': [740, 1232] }, 'window-type': ['NORMAL'] }]);
    const seq = w.all.map((p) => p[0]);
    const disp = () => w.sent('display-configure').map((p) => p[1]['desktop-size']);
    const out = { c, w, hello: w.sent('hello')[0][1].display.desktop_size, map: w.sent('map-window')[0].slice(2, 6), dispAtMap: disp().slice(-1)[0] || null, dispBeforeMap: seq.lastIndexOf('display-configure') >= 0 && seq.lastIndexOf('display-configure') < seq.indexOf('map-window') };
    c.resize(800, 700); out.big = disp().slice(-1)[0];
    c.resize(320, 491); out.back = disp().slice(-1)[0];
    w.feed(['lost-window', 1]); out.gone = disp().slice(-1)[0];
    return out;
  };
  {
    const A = await runPhone(C);
    ok(gateOf(same(A.hello, [640, 982])) && gateOf(same(A.map, [0, 0, 804, 1232])) && gateOf(same(A.dispAtMap, [804, 1232])) && verdictOf(A.dispBeforeMap), /* lane D (a): the pane's shape at the fit scale — 804 = 640 ÷ (982/1232), one cell up */ `a 320x491 phone pane @2 (640x982 device) under a calculator whose minimum is 740x1232: the display is GROWN to ${A.dispAtMap && A.dispAtMap.join('x')} BEFORE the window is mapped at ${A.map.slice(2).join('x')} — X never clamps the pointer at the pane's last row (the verifier: '0' landed on row 981)`, A);
    ok(gateOf(same(A.big, [1600, 1400])) && gateOf(same(A.back, [804, 1232])) && verdictOf(same(A.gone, [640, 982])), `the display follows: a pane that holds the app ⇒ the pane (${A.big}); small again ⇒ the app's minimum (${A.back}); no main window ⇒ the pane (${A.gone})`, A);
    A.c.close();
    const T = await mkTrio('disp', { client: [PANE_DISPLAY] });
    try {
      const B = await runPhone(T.C);
      ok(!B.dispAtMap || B.dispAtMap[1] < 1232, `CONTROL: the pre-fix display is the pane (${B.dispAtMap ? B.dispAtMap.join('x') : 'the hello\'s 640x982'}) under a 740x1232 window — the app's lower rows and right column are outside X's screen, unclickable`, B.dispAtMap);
      B.c.close();
    } finally { T.cleanup(); }
  }

  // ── low: an ACTIVE pane scales ONLY in the minimum case — an oversized dialog never zooms the whole picture ──
  const runDialog = async (mod) => {
    FakeWorker.instances.length = 0;
    const host = new El('div');
    const view = mod.createXpraView(host, { url: () => 'ws://x/stream', workerUrl: '/w.js', Worker: FakeWorker, decode: async () => ({ close() {} }), pixelRatio: () => 1, dpi: 96 });
    view.pane.clientWidth = 800; view.pane.clientHeight = 500;
    await view.connect();
    const w = await until(() => FakeWorker.instances[0]);
    await until(() => w.sent('hello').length);
    w.feed(['hello', { 'packet-types': ['keyboard-config', 'display-configure'] }]);
    w.feed(['new-window', 1, 0, 0, 400, 300, { title: 'Editor', 'size-constraints': { 'minimum-size': [200, 150] }, 'window-type': ['NORMAL'] }]);
    await sleep(5);
    const before = view.stageScale;
    w.feed(['new-window', 2, 50, 40, 1000, 700, { title: 'Preferences', 'transient-for': 1, 'window-type': ['DIALOG'] }]);
    await sleep(5);
    return { view, before, after: view.stageScale, badge: view.fitBadge.style.display, t: view.stage.style.transform };
  };
  {
    const A = await runDialog(V);
    ok(A.before === 1 && A.after === 1 && A.badge === 'none' && A.t === '', `ACTIVE, the main window fits the pane: a 1000x700 dialog larger than the 800x500 pane leaves the stage at identity (${A.after}) — no mid-session zoom jump, no silent scale`, { before: A.before, after: A.after, badge: A.badge, t: A.t });
    A.view.setMode('watch'); await sleep(5);
    ok(A.view.stageScale < 1, `…while WATCH still contains every non-popup window (the dialog included: scale ${A.view.stageScale.toFixed(3)}) — its rule is unchanged`);
    A.view.dispose();
    const T = await mkTrio('dlg', { view: [ALL_WINDOWS] });
    try {
      const B = await runDialog(T.V);
      ok(B.after < 1, `CONTROL: the r1 rule (every non-popup window, active too) zooms the whole picture to ${B.after.toFixed(3)} when the dialog opens — a mid-session jump whose badge (${B.badge === 'none' ? 'none' : 'shown'}) could only name the MAIN window's minimum, which the pane holds (the verifier's low finding)`, { after: B.after, badge: B.badge, t: B.t });
      B.view.dispose();
    } finally { T.cleanup(); }
  }
}

{
  // the launch half: the launcher sends THIS client's devicePixelRatio as `dpr` (clamped to the route's 1..3)
  const L = await import('../src/lib/desktop-app-launcher.js');
  ok(L.launchDpr(2) === 2 && L.launchDpr(1.25) === 1.25 && L.launchDpr(0.9) === 1 && L.launchDpr(4) === 3 && L.launchDpr('x') === 1, 'launchDpr: the page\'s devicePixelRatio, clamped to 1..3 (a zoomed-out page launches at 1)');
  ok(verdictOf(/body: JSON\.stringify\(\{ \.\.\.payload, dpr: launchDpr\(\), uiScale: launchUiScale\(\)(, \.\.\.\(scaleChoice != null \? \{ scaleChoice \} : \{\}\))?(, \.\.\.\(host !== 'local' \? \{ host \} : \{\}\))?(, \.\.\.\(share \? \{ share \} : \{\}\))?(, \.\.\.\(pin \? \{ pin: `\$\{pin\.w\}x\$\{pin\.h\}` \} : \{\}\))? \}\)/.test(read('src/lib/desktop-app-launcher.js'))), 'WIRING PIN: every launch POST carries `dpr: launchDpr()` and (round 3 A3) `uiScale: launchUiScale()` (lane D: + the app\'s stored default scale as `scaleChoice`; lane C2: + the chosen machine\'s `host` when it is not this one; desktop lane E: + the `share` the dialog\'s row / the app\'s memory proposes)');
  // round 3 A3: the UI scale half — utils' uiScale() (the body zoom; 1 on a phone) clamped to the route's 0.6..2
  ok(L.launchUiScale(1.25) === 1.25 && L.launchUiScale(1) === 1 && L.launchUiScale(0.5) === 0.6 && L.launchUiScale(3) === 2 && L.launchUiScale('x') === 1 && L.launchUiScale(1.333) === 1.33, 'launchUiScale: the page\'s UI scale, clamped to 0.6..2, two decimals');
}

console.log('§7 lane D (a) (docs/design-desktop-apps-seamless §3.4 — the owner\'s white edges after 2× → 1.5×): the main NAMED before its fit, a fractional picture scale, one snapshot per scroll packet, a kept backing, the gesture from our own press');
{
  // ── (a) F3: on.main BEFORE the fit — the window folds its bars inside the callback, the map uses the FINAL pane ──
  const runF3 = async (mod) => {
    FakeWorker.instances.length = 0;
    const order = [];
    let c = null;
    c = mod.createXpraClient({ url: 'ws://x/s', workerUrl: '/w.js', screen: { width: 900, height: 600 }, ratio: 1, Worker: FakeWorker, decode: async () => ({ close() {} }), log: null,
      on: { main: (win) => { order.push(['main', win ? !!win.premap : null]); if (win && win.meta.decorations === 0) c.resize(900, 665); }, window: (k) => order.push(['window', k]), constraints: () => order.push(['constraints']) } });
    c.connect();
    const w = await until(() => FakeWorker.instances[0]);
    await until(() => w.sent('hello').length);
    w.feed(['hello', { 'packet-types': ['keyboard-config', 'display-configure'] }]);
    const n0 = w.all.length;
    w.feed(['new-window', 5, 0, 0, 720, 1232, { title: 'Calculator', 'size-constraints': { increment: [2, 2], 'minimum-size': [360, 616] }, decorations: 0, 'window-type': ['NORMAL'] }]);
    const after = w.all.slice(n0);
    return { c, w, order, after, types: after.map((p) => p[0]), map: w.sent('map-window')[0], disp: w.sent('display-configure').map((p) => p[1]['desktop-size']) };
  };
  const A = await runF3(C);
  ok(gateOf(same(A.order.slice(0, 2), [['main', true], ['constraints']])) && A.order.findIndex((e) => e[0] === 'window') > 1, `on.main is heard FIRST, with the window still being announced (premap), then the constraints, then 'new' (${JSON.stringify(A.order.slice(0, 4))})`, A.order);
  ok(gateOf(same(A.map.slice(2, 6), [0, 0, 900, 664])) && gateOf(same(A.disp.slice(-1)[0], [900, 665])) && A.types.indexOf('display-configure') < A.types.indexOf('map-window'), `the map uses the pane the callback left (900x665 — the fold's pane, snapped to the 2-px cell): map ${A.map.slice(2, 6)}, display ${A.disp.slice(-1)[0]} BEFORE it`, A.types);
  ok(!A.types.includes('configure-window') && A.c.windows.get(5).premap === false, `no re-fit follows the map (${A.types.join(' → ')}) — refit / belt skip a window being announced; the flag is gone once it is mapped`);
  // CONTROL: the pre-lane-D order (fitted first, named after 'new') maps at the pane of BEFORE the fold and re-fits
  const srcC = read('src/lib/xpra-client.js');
  const f1 = "    if (isMain) setMain(win); // lane xpra-title-election: the ONE announce door (was mainWid + title + main + constraints inline)", f2 = "    emit('window', 'new', win);\n    if (!overrideRedirect) { send(P.mapWindow(wid, g)); focusWindow(wid); }";
  ok(srcC.split(f1).length === 2 && srcC.split(f2).length === 2, 'the F3 order is spelled once (the control patches exactly it)');
  const f3Mut = MUTXC.write('src/lib/xpra-client.js', editAnchor(editAnchor(srcC, f1, "    if (isMain) { mainWid = wid; emit('title', win.title); }", "src/lib/xpra-client.js"), f2, "    emit('window', 'new', win);\n    if (isMain) { announceConstraints(); emit('main', win); } // pre-lane-D order\n    if (!overrideRedirect) { send(P.mapWindow(wid, g)); focusWindow(wid); }", "src/lib/xpra-client.js"), 'f3');
  const B = await runF3(await import(fileUrl(f3Mut)));
  ok(gateOf(same(B.map.slice(2, 6), [0, 0, 924, 616])) && gateOf(B.types.includes('configure-window')) && B.types.indexOf('configure-window') < B.types.indexOf('map-window'), `CONTROL: the pre-lane-D order fits the pane of BEFORE the fold (600 tall: ${B.map.slice(2, 6)}, the minimum's scaled shape) and re-fits around its own map (${B.types.join(' → ')}) — the measured band`);
  A.c.close(); B.c.close();

  // ── (b) the picture scale: ratio = devicePixelRatio ÷ pictureScale, the pane COVERED (rounded up), no 1:1 grid nudge ──
  const mqs = [];
  const prevMq = globalThis.matchMedia;
  globalThis.matchMedia = (q) => { mqs.push(q); return { matches: false, addEventListener() {}, removeEventListener() {} }; };
  try {
    const runPic = async (k) => {
      FakeWorker.instances.length = 0;
      const host = new El('div');
      const view = V.createXpraView(host, { url: () => 'ws://x/stream', workerUrl: '/w.js', Worker: FakeWorker, decode: async () => ({ close() {} }), pixelRatio: () => 2, pictureScale: () => k, dpi: 96 });
      view.pane.clientWidth = 898; view.pane.clientHeight = 681; view.pane.rect = { left: 40.3, top: 20.7 };
      await view.connect();
      const w = await until(() => FakeWorker.instances[0]);
      await until(() => w.sent('hello').length);
      w.feed(['hello', { 'packet-types': ['keyboard-config', 'display-configure'] }]);
      w.feed(['new-window', 1, 0, 0, 720, 1232, { title: 'Calculator', 'size-constraints': { increment: [2, 2], 'minimum-size': [720, 1232] }, decorations: 0, 'window-type': ['NORMAL'] }]);
      const el = view.stage.children[0];
      return { view, w, el, hello: w.sent('hello')[0][1].display.desktop_size, map: w.sent('map-window')[0].slice(2, 6) };
    };
    mqs.length = 0;
    const F = await runPic(0.75);
    const cssW = parseFloat(F.el.style.width), cssH = parseFloat(F.el.style.height);
    ok(Math.abs(F.view.ratio - 8 / 3) < 1e-9 && F.view.pictureScale === 0.75 && gateOf(same(F.hello, [2395, 1816])) && verdictOf(same(F.map, [0, 0, 2394, 1816])), `pictureScale 0.75 on a 2× screen: the windows are laid out at ${F.view.ratio.toFixed(4)} X px per CSS px — the 898x681 pane is ${F.hello.join('x')} X px (ROUNDED UP: the picture covers it), the main mapped ${F.map.join('x')}`);
    ok(cssW >= 897.75 && Math.abs(cssH - 681) < 1e-9 && F.view.stage.style.transform === '' && F.view.stageScale === 1, `the main's CSS box ${cssW.toFixed(2)}×${cssH.toFixed(2)} (a < 1 px snap cell short at most), identity stage — NO device-grid nudge for a resampled picture (the 1:1 rule's translate would bare a sliver)`, F.view.stage.style.transform);
    ok(mqs.length >= 1 && verdictOf(mqs.every((q) => q === '(resolution: 2dppx)')), `the monitor-move watch asks for the SCREEN's ratio (${JSON.stringify(mqs)}) — (resolution: 2.667dppx) never matches, so it would never fire`);
    F.view.dispose();
    const U = await runPic(1);
    ok(U.view.ratio === 2 && U.view.pictureScale === 1 && gateOf(same(U.hello, [1796, 1362])) && verdictOf(same(U.map, [0, 0, 1796, 1362])), `pictureScale 1 is the 2.369.158 picture bit for bit: ratio 2, the pane ${U.hello.join('x')} (rounded DOWN), mapped ${U.map.join('x')}`);
    U.view.dispose();
    const X = await runPic(5);
    ok(X.view.pictureScale === 1 && X.view.ratio === 2, 'a pictureScale outside (0.3, 1] is 1 (never trusted)');
    X.view.dispose();
  } finally { globalThis.matchMedia = prevMq; }

  // ── (c) one SNAPSHOT per scroll packet; (d) an alpha window cleared under each draw; (e) a shrink keeps the backing ──
  const runPaint = async (mod) => {
    FakeWorker.instances.length = 0;
    const host = new El('div');
    const view = mod.createXpraView(host, { url: () => 'ws://x/stream', workerUrl: '/w.js', Worker: FakeWorker, decode: async () => ({ close() {} }), pixelRatio: () => 1, dpi: 96 });
    view.pane.clientWidth = 800; view.pane.clientHeight = 600; view.pane.rect = { left: 0, top: 0 };
    await view.connect();
    const w = await until(() => FakeWorker.instances[0]);
    await until(() => w.sent('hello').length);
    w.feed(['hello', { 'packet-types': ['keyboard-config', 'display-configure'] }]);
    w.feed(['new-window', 3, 0, 0, 800, 600, { title: 'Chrome', 'window-type': ['NORMAL'], 'has-alpha': true, decorations: 0 }]);
    const el = view.stage.children[0], cv = el.children[0];
    return { view, w, el, cv };
  };
  {
    const R = await runPaint(V);
    R.w.feed(['draw', 3, 0, 0, 800, 600, 'scroll', [[0, 100, 800, 200, 0, -40], [0, 300, 800, 200, 0, -40]], 11, 0, {}]);
    await until(() => R.w.sent('damage-sequence').length);
    const drawn = R.cv.getContext('2d').drawn;
    const moves = drawn.filter((a) => a.length === 9);
    const snap = drawn.find((a) => a.length === 3);
    ok(moves.length === 2 && !snap, 'a scroll packet paints its two moves (and nothing else on the window canvas)');
    // the snapshot canvas is filled from the window's canvas, and EVERY move reads the snapshot (never the canvas it writes)
    const snapEl = moves.length ? moves[0][0] : null;
    const snapDrawn = snapEl && snapEl.getContext ? snapEl.getContext('2d').drawn : [];
    ok(gateOf(snapEl) && snapEl !== R.cv && gateOf(moves.every((a) => a[0] === snapEl)) && snapDrawn.length === 1 && snapDrawn[0][0] === R.cv, `each move of ONE packet reads the picture as it was BEFORE the packet — ${moves.length} moves, all from one snapshot filled from the window canvas (upstream do_paint; a move applied after another read rows it had already overwritten: ghost rows)`);
    // (d) has-alpha ⇒ cleared under the draw
    R.w.feed(['draw', 3, 10, 20, 30, 40, 'png', new Uint8Array([1]), 12, 0, {}]);
    await until(() => R.w.sent('damage-sequence').length >= 2);
    const ctx = R.cv.getContext('2d');
    ok(gateOf(same(ctx.cleared.slice(-1)[0], [10, 20, 30, 40])) && verdictOf(same(ctx.drawn.slice(-1)[0].slice(1), [10, 20, 30, 40])), 'a window with `has-alpha` (Chrome\'s own frame, rounded corners) is CLEARED under each image draw before the pixels land (never blended over stale ones)', ctx.cleared);
    // (e) a SHRINK keeps the backing for BACKING_SHRINK_MS: the app snapping to its own size and the belt re-fitting it in the SAME task never clears the rows in between
    ok(R.cv.width === 800 && R.cv.height === 600, 'the backing starts at the window (800x600)');
    const winObj = R.view.client.windows.get(3);
    R.w.feed(['window-move-resize', 3, 0, 0, 800, 480, 0]);
    ok(R.cv.height === 600 && R.el.style.height === '600px', `the app snapped itself to 800x480 and the belt re-fitted it in the same task (element ${R.el.style.height}): the backing is untouched (${R.cv.width}x${R.cv.height}) — no rows lost`);
    R.view.client.resize(700, 500);
    ok(R.el.style.height === '500px' && R.cv.height === 600 && R.cv.style.height === '600px', `a real shrink (the pane) moves the element box at once (${R.el.style.width}×${R.el.style.height}); the backing (${R.cv.width}x${R.cv.height}) is clipped by it until BACKING_SHRINK_MS`);
    // B-54a9 (主开发 r5432): the follow is waited FOR, never waited out — the backing follows once the shrink's own timer
    // (BACKING_SHRINK_MS) fires; a ceiling of thirty shrink spans, and a backing that never follows is red BY NAME (HARNESS), never
    // read after a fixed span. The leg above still reads the backing untouched at once, right after the shrink
    const tF = Date.now(), followed = await until(() => R.cv.width === 700 && R.cv.height === 500 && R.cv.style.height === '500px', 30 * V.BACKING_SHRINK_MS, 5);
    if (!followed) ok(false, `HARNESS: the backing never followed the shrink within ${30 * V.BACKING_SHRINK_MS} ms (waited ${Date.now() - tF} ms)`);
    ok(R.cv.width === 700 && R.cv.height === 500 && R.cv.style.height === '500px', `…then it follows (${R.cv.width}x${R.cv.height})`);
    void winObj;
    R.view.dispose();
    // CONTROL: the pre-lane-D scroll loop (every move from the canvas it writes)
    const vsrc = read('src/lib/xpra-view.js');
    const from = '      for (const [x, y, mw, mh, dx, dy] of moves) { try { w.ctx.drawImage(src, x, y, mw, mh, x + dx, y + dy, mw, mh); } catch {} }';
    ok(vsrc.split(from).length === 2, 'the scroll move is spelled once (the control patches exactly it)');
    const vm = MUTXC.write('src/lib/xpra-view.js', editAnchor(editAnchor(vsrc, from, '      for (const [x, y, mw, mh, dx, dy] of moves) { try { w.ctx.drawImage(w.canvas, x, y, mw, mh, x + dx, y + dy, mw, mh); } catch {} } // pre-lane-D', "src/lib/xpra-view.js"), "from './xpra-client.js'", `from '${fileUrl(path.join(repo, 'src/lib/xpra-client.js'))}'`, "src/lib/xpra-view.js"), 'scroll');
    const RC = await runPaint(await import(fileUrl(vm)));
    RC.w.feed(['draw', 3, 0, 0, 800, 600, 'scroll', [[0, 100, 800, 200, 0, -40], [0, 300, 800, 200, 0, -40]], 11, 0, {}]);
    await until(() => RC.w.sent('damage-sequence').length);
    const cm = RC.cv.getContext('2d').drawn.filter((a) => a.length === 9);
    ok(cm.length === 2 && verdictOf(cm.every((a) => a[0] === RC.cv)), 'CONTROL: the pre-lane-D loop reads every move from the canvas it is writing (the second move reads rows the first overwrote — the ghost rows measured on chrome://settings)');
    RC.view.dispose();
  }

  // ── (f) the header-bar gesture starts at OUR press (Chrome\'s x_root/y_root are +10,+5 off it, measured) ──
  {
    const docL = [];
    const prevAdd = doc.addEventListener;
    doc.addEventListener = (k, fn, o) => docL.push({ k, fn, o });
    try {
      FakeWorker.instances.length = 0;
      const host = new El('div'); const got = [];
      const view = V.createXpraView(host, { url: 'ws://x/stream', workerUrl: '/w.js', Worker: FakeWorker, decode: async () => ({ close() {} }), pixelRatio: () => 1, onMoveResize: (e) => got.push(e) });
      view.pane.clientWidth = 900; view.pane.clientHeight = 600; view.pane.rect = { left: 50, top: 80 };
      await view.connect();
      const wk = await until(() => FakeWorker.instances[0]);
      await until(() => wk.sent('hello').length);
      wk.feed(['hello', { 'packet-types': ['keyboard-config', 'display-configure'] }]);
      wk.feed(['new-window', 4, 0, 0, 900, 600, { title: 'Chrome', 'window-type': ['NORMAL'], decorations: 0 }]);
      view.pane.fire('pointerdown', { clientX: 550, clientY: 98, button: 0, pointerId: 9 });
      wk.feed(['initiate-moveresize', 4, 510, 23, 8, 0, 0]); // Chrome 153: the press was at pane 500,18 — it says 510,23
      ok(got.length === 1 && verdictOf(same(got[0].press, { clientX: 550, clientY: 98, pointerId: 9 })), `a move started while OUR press is in flight starts at that press (${JSON.stringify(got[0] && got[0].press)}), never at the app's root point (${JSON.stringify(view.rootToClient(510, 23))}) — Chrome's is +10,+5 off (the window moved 110/59 for a 120/64 drag)`);
      for (const l of docL.filter((x) => x.k === 'pointerup')) l.fn({ preventDefault() {}, type: 'pointerup', clientX: 600, clientY: 120, button: 0, pointerId: 9 }); // a real event carries its type
      wk.feed(['initiate-moveresize', 4, 300, 40, 10, 0, 0]); // a keyboard move: no press in flight ⇒ the root point
      ok(got.length === 2 && verdictOf(same(got[1].press, view.rootToClient(300, 40))), 'with no press in flight (a keyboard move) the app\'s own root point is used, as before');
      view.dispose();
    } finally { doc.addEventListener = prevAdd; }
  }
}

console.log('§8 lane app-fit-fixed (2026-10-03, the owner: WeChat\'s login in a blank window, Inkscape\'s welcome cut): the app\'s FIXED window (minimum = maximum) is named, a lone fixed dialog is the picture at 0,0, the view never scales it');
{
  // ── the PURE word: the hints as xpra 6.5.4 stated them at 2× on this machine (measured by the lane's reproducer) ──
  const WXC = { increment: [2, 2], gravity: 10, 'minimum-size': [560, 760], 'maximum-size': [560, 760] };
  const INKC = { 'base-size': [0, 0], increment: [2, 2], gravity: 1, 'minimum-size': [1420, 1356], 'maximum-size': [1420, 1356] };
  ok(gateOf(same(P.fixedSizeOf(WXC), { w: 560, h: 760 })) && verdictOf(same(P.fixedSizeOf(INKC), { w: 1420, h: 1356 })), 'fixedSizeOf: WeChat 4.1\'s login (560×760) and Inkscape 1.4.3\'s welcome (1420×1356) — minimum = maximum');
  ok(P.fixedSizeOf({ 'minimum-size': [720, 1232] }) === null && P.fixedSizeOf({ 'minimum-size': [400, 300], 'maximum-size': [800, 300] }) === null && P.fixedSizeOf(null) === null && P.fixedSizeOf({ 'minimum-size': [0, 0], 'maximum-size': [0, 0] }) === null, 'a minimum alone (the calculator), a range, no hints, an unusable pair ⇒ null (resizable: today\'s fit)');
  const WX = { title: 'Weixin', 'size-constraints': WXC, decorations: 0, 'window-type': ['_KDEOVERRIDE', 'NORMAL'] };
  const INK = { title: 'Inkscape 1.4.3', 'size-constraints': INKC, decorations: 0, 'window-type': ['DIALOG'], modal: true };
  const runFixed = async (mod) => {
    FakeWorker.instances.length = 0;
    const fixed = [];
    const c = mod.createXpraClient({ url: 'ws://x/s', workerUrl: '/w.js', screen: { width: 900, height: 555 }, ratio: () => 2, dpi: 96, Worker: FakeWorker, decode: async () => ({ close() {} }), log: null, on: { fixed: (f) => fixed.push(f) } });
    c.connect();
    const w = await until(() => FakeWorker.instances[0]);
    await until(() => w.sent('hello').length);
    w.feed(['hello', { 'packet-types': ['keyboard-config', 'display-configure'] }]);
    return { c, w, fixed };
  };
  { // WeChat: a fixed MAIN — fitted to its own size at 0,0, named; the login replaced by a resizable main ⇒ null
    const A = await runFixed(C);
    A.w.feed(['new-window', 7, 1768, 772, 560, 760, WX]);
    ok(gateOf(same(A.w.sent('map-window')[0].slice(1, 6), [7, 0, 0, 560, 760])) && gateOf(same(A.fixed, [{ wid: 7, w: 560, h: 760 }])) && verdictOf(same(A.c.fixed, { wid: 7, w: 560, h: 760 })), `WeChat's login (a NORMAL main, min = max 560×760) is mapped at 0,0 at its own size and on.fixed names it once (${JSON.stringify(A.fixed)})`);
    A.w.feed(['window-metadata', 7, { title: 'Weixin ' }]);
    ok(A.fixed.length === 1, 'a metadata change that is not the constraints announces nothing');
    A.w.feed(['new-window', 9, 0, 0, 1000, 700, { title: 'Weixin', 'size-constraints': { 'minimum-size': [800, 600] }, 'window-type': ['NORMAL'] }]);
    A.w.feed(['lost-window', 7]);
    ok(gateOf(same(A.fixed, [{ wid: 7, w: 560, h: 760 }, null])) && A.c.mainWid === 9 && A.c.fixed === null, `the login replaced by the resizable main window ⇒ on.fixed(null) — the window becomes resizable again (${JSON.stringify(A.fixed)})`);
    A.c.close();
  }
  { // Inkscape: a LONE fixed DIALOG (no main) — at 0,0 (X centred it at 188,0), named, contained by the display, kept there
    const B = await runFixed(C);
    B.w.feed(['new-window', 9, 188, 0, 1420, 1356, INK]);
    const disp = B.w.sent('display-configure').slice(-1)[0];
    ok(gateOf(same(B.w.sent('map-window')[0].slice(1, 6), [9, 0, 0, 1420, 1356])) && gateOf(same(B.fixed, [{ wid: 9, w: 1420, h: 1356 }])) && B.c.mainWid === 0, `Inkscape's welcome (DIALOG + modal, no transient-for, the app's only window) is mapped at 0,0 — never where X centred it — and named (${JSON.stringify(B.fixed)})`);
    ok(!!disp && disp[1]['desktop-size'][0] >= 1420 && disp[1]['desktop-size'][1] >= 1356, `the display CONTAINS it before the map (${disp && disp[1]['desktop-size']}) — never a 1110 px display under a 1356 px dialog (the pointer would clamp at its last row)`);
    B.w.feed(['window-move-resize', 9, 188, 0, 1420, 1356]);
    ok(verdictOf(same(B.w.sent('configure-window').slice(-1)[0].slice(1, 6), [9, 0, 0, 1420, 1356])), 'X moving it back to its centre ⇒ the belt returns it to 0,0');
    B.w.feed(['lost-window', 9]);
    ok(gateOf(same(B.fixed.slice(-1), [null])) && B.c.fixed === null, 'the welcome closed ⇒ on.fixed(null)');
    B.c.close();
  }
  { // a fixed dialog OF a resizable main is never the picture (today's dialog rule)
    const D = await runFixed(C);
    D.w.feed(['new-window', 1, 0, 0, 800, 600, { title: 'Inkscape', 'size-constraints': { 'minimum-size': [600, 400] }, 'window-type': ['NORMAL'] }]);
    D.w.feed(['new-window', 2, 1700, 300, 400, 300, { title: 'About', 'transient-for': 1, 'window-type': ['DIALOG'], 'size-constraints': { 'minimum-size': [400, 300], 'maximum-size': [400, 300] } }]);
    ok(gateOf(D.fixed.every((f) => f === null)) && D.c.fixed === null && verdictOf(same(D.w.sent('map-window')[1].slice(1, 6), [2, 1400, 300, 400, 300])), `a resizable main + a fixed dialog OF it: nothing is fixed, the dialog is nudged inside as before (${JSON.stringify(D.w.sent('map-window')[1].slice(1, 6))})`);
    D.c.close();
  }
  // CONTROL: the lone-dialog levers pulled back (only a main can be the picture; a dialog is placed where X put it)
  const csrc = read('src/lib/xpra-client.js');
  const lone = "  const loneFixed = () => { const f = fixedWindow(); return f && f.kind !== 'main' ? f : null; };";
  const subj = "    const subject = main || [...windows.values()].filter((w) => w.kind === 'dialog' && !w.meta['transient-for']).sort((a, b) => (b.w * b.h - a.w * a.h) || (a.wid - b.wid))[0] || null;";
  ok(csrc.split(lone).length === 2 && csrc.split(subj).length === 2, 'CONTROL: the two lone-dialog levers are spelled once in xpra-client.js');
  const cm = MUTXC.write('src/lib/xpra-client.js', editAnchor(editAnchor(csrc, lone, '  const loneFixed = () => null; // pre-fix CONTROL', "src/lib/xpra-client.js"), subj, '    const subject = main; // pre-fix CONTROL', "src/lib/xpra-client.js"), 'fixed');
  {
    const M = await runFixed(await import(cm));
    M.w.feed(['new-window', 9, 188, 0, 1420, 1356, INK]);
    ok(gateOf(same(M.w.sent('map-window')[0].slice(1, 6), [9, 188, 0, 1420, 1356])) && !M.fixed.some(Boolean), `CONTROL: pre-fix the welcome is mapped where X centred it (${M.w.sent('map-window')[0].slice(2, 4)}) and nothing names its size — the owner's bands either side and a 1356 px dialog cut by a 1110 px pane`);
    M.c.close();
  }

  // ── the view: the fixed pane (CSS px) to the window; never scaled while the window adopts it; scaled on the phone ──
  const runFixedView = async (mod, follows) => {
    FakeWorker.instances.length = 0;
    const host = new El('div'); const got = [];
    const view = mod.createXpraView(host, { url: () => 'ws://x/stream', workerUrl: '/w.js', Worker: FakeWorker, decode: async () => ({ close() {} }), pixelRatio: () => 2, dpi: 96, onFixedSize: (f) => got.push(f), fixedFollows: () => follows });
    const pane = view.pane; pane.clientWidth = 700; pane.clientHeight = 450; pane.rect = { left: 10, top: 20 };
    await view.connect();
    const w = await until(() => FakeWorker.instances[0]);
    await until(() => w.sent('hello').length);
    w.feed(['hello', { 'packet-types': ['keyboard-config', 'display-configure'] }]);
    w.feed(['new-window', 1, 0, 0, 2000, 1800, { title: 'aff-fixed 1000x900', 'size-constraints': { 'base-size': [0, 0], increment: [2, 2], 'minimum-size': [2000, 1800], 'maximum-size': [2000, 1800] }, 'window-type': ['NORMAL'] }]);
    return { view, w, got };
  };
  {
    const A = await runFixedView(V, true);
    ok(gateOf(same(A.got, [{ w: 1000, h: 900 }])) && gateOf(same(A.view.fixedSize(), { w: 1000, h: 900 })) && A.view.stageScale === 1 && A.view.fitBadge.style.display === 'none' && A.view.stage.style.transform === '', `a fixed 2000×1800 window at ratio 2 ⇒ onFixedSize 1000×900 CSS, and in a 700×450 pane (before the window adopts it) the picture is NOT scaled — no badge (stage ${A.view.stageScale})`);
    A.view.dispose();
    const Ph = await runFixedView(V, false);
    ok(Ph.view.stageScale < 1 && Ph.view.fitBadge.style.display === '', `the phone layout (fixedFollows false: the window IS the screen) keeps today's scale-to-fit with the badge (stage ${Ph.view.stageScale.toFixed(3)})`);
    Ph.view.dispose();
    const vsrc8 = read('src/lib/xpra-view.js');
    const vfx = "      } else if (minSize && !(fixedCss && fixedFollows())) {";
    ok(vsrc8.split(vfx).length === 2, 'CONTROL: the view\'s no-scale lever is spelled once');
    const vm = MUTXC.write('src/lib/xpra-view.js', editAnchor(vsrc8, vfx, '      } else if (minSize) { // pre-fix CONTROL', "src/lib/xpra-view.js"), 'fixedv');
    const M = await runFixedView(await import(vm), true);
    ok(M.view.stageScale < 1 && M.view.fitBadge.style.display === '', `CONTROL: pre-fix the fixed window is scaled to fit with the badge (stage ${M.view.stageScale.toFixed(3)}) — the "75 %" the owner refused`);
    M.view.dispose();
  }
}

console.log('§9 design 016 S1 (lane app-guest-window, 2026-10-03 — WeChat\'s Moments drawn over its main window, cut at the bottom): the pane\'s minimum is the UNION of every held window\'s, a second NORMAL window is centred over the main, the FRONT window is named and closed by the ✕');
{
  // ── the PURE words with the owner's :4 numbers (xprop, MEASURED): Weixin NORMAL 1574×974 (min 840×816, max 1574×974);
  // Moments NORMAL, no transient-for, 880×974 at 324,0, min 880×1120; a 138×44 override-redirect tooltip ──
  const WXM = { title: '微信', 'size-constraints': { 'minimum-size': [840, 816], 'maximum-size': [1574, 974] }, 'window-type': ['NORMAL'] };
  const MOM = { title: '朋友圈', 'size-constraints': { 'minimum-size': [880, 1120] }, 'window-type': ['NORMAL'] };
  const wx = { wid: 1, kind: 'main', mapped: true, z: 1, x: 0, y: 0, w: 1574, h: 974, meta: WXM };
  const mo = { wid: 2, kind: 'main', mapped: true, z: 2, x: 324, y: 0, w: 880, h: 974, meta: MOM };
  const tip = { wid: 3, kind: 'popup', mapped: false, z: 3, x: 500, y: 500, w: 138, h: 44, meta: { 'size-constraints': { 'minimum-size': [2000, 2000] } } };
  const table = [
    ['unionMin: Weixin alone', P.unionMin([wx]), { w: 840, h: 816 }],
    ['unionMin: Weixin + Moments + the tooltip (the owner\'s :4) ⇒ 880×1120', P.unionMin([wx, mo, tip]), { w: 880, h: 1120 }],
    ['unionMin: a popup\'s hints never count', P.unionMin([tip]), null],
    ['unionMin: a dialog\'s base-size counts when it states no minimum (minPaneCss\'s rule)', P.unionMin([{ kind: 'dialog', meta: { 'size-hints': { 'base-size': [900, 200] } } }, wx]), { w: 900, h: 816 }],
    ['unionMin: nothing stated', P.unionMin([{ kind: 'main', meta: {} }]), null],
    ['placeGuest: Moments (X put it at 324,0) centred over Weixin ⇒ 347,0', P.placeGuest({ x: 324, y: 0, w: 880, h: 974 }, { paneW: 1574, paneH: 974 }, wx), { x: 347, y: 0, w: 880, h: 974, moved: true }],
    ['placeGuest: no main ⇒ centred in the pane', P.placeGuest({ x: 0, y: 0, w: 400, h: 300 }, { paneW: 1000, paneH: 700 }), { x: 300, y: 200, w: 400, h: 300, moved: true }],
    ['placeGuest: a main held under its maximum (smaller than the pane) ⇒ centred over the MAIN', P.placeGuest({ x: 0, y: 0, w: 200, h: 100 }, { paneW: 1600, paneH: 1200 }, { x: 0, y: 0, w: 1000, h: 600 }), { x: 400, y: 250, w: 200, h: 100, moved: true }],
    ['placeGuest: larger than the pane ⇒ pinned to the origin (placeInside)', P.placeGuest({ x: 50, y: 50, w: 1200, h: 900 }, { paneW: 1000, paneH: 700 }, { x: 0, y: 0, w: 1000, h: 700 }), { x: 0, y: 0, w: 1200, h: 900, moved: true }],
    ['placeGuest: already centred ⇒ not moved', P.placeGuest({ x: 347, y: 0, w: 880, h: 974 }, { paneW: 1574, paneH: 974 }, wx), { x: 347, y: 0, w: 880, h: 974, moved: false }],
    ['frontOf: the topmost held window by z (Moments)', P.frontOf([wx, mo, tip])?.wid, 2],
    ['frontOf: the main raised over it', P.frontOf([{ ...wx, z: 9 }, mo, tip])?.wid, 1],
    ['frontOf: popups only ⇒ null', P.frontOf([tip]), null],
  ];
  const bad = table.filter(([, got, want]) => !same(got, want));
  ok(bad.length === 0, `PURE: ${table.length} rows — unionMin / placeGuest / frontOf, the owner's numbers as fixture cases`, bad.map(([n, got, want]) => ({ n, got, want })));

  // ── the session: Weixin, then Moments, then a tooltip ──
  const runGuest = async (mod) => {
    FakeWorker.instances.length = 0;
    const ev = { cons: [], front: [] };
    const c = mod.createXpraClient({ url: 'ws://x/s', workerUrl: '/w.js', screen: { width: 1574, height: 974 }, Worker: FakeWorker, decode: async () => ({ close() {} }), log: null, on: { constraints: (h) => ev.cons.push(h), front: (f) => ev.front.push(f ? [f.wid, f.title] : null) } });
    c.connect();
    const w = await until(() => FakeWorker.instances[0]);
    await until(() => w.sent('hello').length);
    w.feed(['hello', { 'packet-types': ['keyboard-config', 'display-configure'] }]);
    w.feed(['new-window', 1, 0, 0, 1574, 974, structuredClone(WXM)]); // a copy per run: the client merges metadata INTO the packet's object
    w.feed(['new-window', 2, 324, 0, 880, 974, structuredClone(MOM)]);
    w.feed(['new-override-redirect', 3, 600, 300, 138, 44, { 'override-redirect': true }]);
    return { c, w, ev };
  };
  {
    const A = await runGuest(C);
    ok(gateOf(same(A.ev.cons.map((h) => h && h['minimum-size']), [[840, 816], [880, 1120]])) && verdictOf(same(A.ev.cons[1]['maximum-size'], [1574, 974])), `S1a: on.constraints names Weixin's minimum, then — Moments mapped — the UNION 880×1120 (the main's other hints kept): ${JSON.stringify(A.ev.cons)}`);
    ok(gateOf(same(A.w.sent('map-window')[1].slice(1, 6), [2, 347, 0, 880, 974])) && A.c.mainWid === 1, `S1b: Moments (X put it at 324,0) is mapped CENTRED over Weixin at 347,0, its own size; Weixin stays the main (${A.w.sent('map-window')[1].slice(2, 6)})`);
    ok(gateOf(same(A.ev.front, [[1, '微信'], [2, '朋友圈']])) && A.c.frontWid === 2, `S1c: on.front names Weixin, then Moments as it maps on top — the tooltip never (${JSON.stringify(A.ev.front)})`);
    A.c.focusWindow(1); // a press into the main (pointerButton → focusWindow)
    ok(gateOf(same(A.ev.front.slice(-1), [[1, '微信']])) && A.c.frontWid === 1, 'the main raised (a press into it) ⇒ front = Weixin');
    A.w.feed(['raise-window', 2]);
    ok(verdictOf(same(A.ev.front.slice(-1), [[2, '朋友圈']])), 'X raising Moments ⇒ front = Moments again');
    A.w.feed(['window-metadata', 2, { title: '朋友圈 · 2' }]);
    ok(verdictOf(same(A.ev.front.slice(-1), [[2, '朋友圈 · 2']])), 'the front window\'s title changing ⇒ named again');
    const n = A.ev.front.length;
    A.w.feed(['window-metadata', 1, { title: '微信 ' }]);
    ok(A.ev.front.length === n, 'a title change on a window BEHIND the front announces nothing');
    ok(A.c.closeFront() === true && verdictOf(same(A.w.sent('close-window'), [['close-window', 2]])), 'closeFront() ⇒ ONE close-window naming Moments (2) — never the main');
    A.w.feed(['lost-window', 2]);
    ok(gateOf(same(A.ev.front.slice(-1), [[1, '微信 ']])) && verdictOf(same(A.ev.cons.slice(-1)[0]['minimum-size'], [840, 816])), `Moments closed ⇒ front = Weixin and the minimum back to Weixin's 840×816 (${JSON.stringify(A.ev.cons.slice(-1))})`);
    A.c.watch = true;
    ok(A.c.closeFront() === false && A.w.sent('close-window').length === 1, 'x5 Watch: closeFront sends nothing');
    A.c.close();
  }
  { // the main lost while Moments is left: Moments becomes the main (pickMain) — re-announced as the MAIN (the title drops the " · ")
    const B = await runGuest(C);
    B.w.feed(['lost-window', 1]);
    ok(B.c.mainWid === 2 && gateOf(same(B.ev.front.slice(-1), [[2, '朋友圈']])) && B.ev.front.length === 3, `the main lost ⇒ Moments is elected the main and on.front fires again for it (now the main) (${JSON.stringify(B.ev.front)})`);
    B.c.close();
  }

  // ── the view: the union as the window's minimum, onFront to the window, closeFront, null on disconnect ──
  {
    FakeWorker.instances.length = 0;
    const host = new El('div'); const fronts = [], mins = [];
    const view = V.createXpraView(host, { url: () => 'ws://x/stream', workerUrl: '/w.js', Worker: FakeWorker, decode: async () => ({ close() {} }), pixelRatio: () => 2, dpi: 96, onFront: (f) => fronts.push(f), onMinSize: (m) => mins.push(m) });
    const pane = view.pane; pane.clientWidth = 787; pane.clientHeight = 487; pane.rect = { left: 0, top: 0 };
    await view.connect();
    const w = await until(() => FakeWorker.instances[0]);
    await until(() => w.sent('hello').length);
    w.feed(['hello', { 'packet-types': ['keyboard-config', 'display-configure'] }]);
    w.feed(['new-window', 1, 0, 0, 1574, 974, structuredClone(WXM)]);
    w.feed(['new-window', 2, 324, 0, 880, 974, structuredClone(MOM)]);
    ok(verdictOf(same(mins, [{ w: 420, h: 408 }, { w: 440, h: 560 }])), `the window's minimum (CSS px at ratio 2): Weixin's 420×408, then the union 440×560 — Moments is 1120 device px tall (${JSON.stringify(mins)})`);
    ok(verdictOf(same(fronts.map((f) => f && [f.wid, f.title, f.main]), [[1, '微信', true], [2, '朋友圈', false]])), `onFront: Weixin (the main), then Moments (main: false — the window titles "微信 · 朋友圈") (${JSON.stringify(fronts)})`);
    ok(view.closeFront() === true && verdictOf(same(w.sent('close-window'), [['close-window', 2]])), 'view.closeFront() ⇒ close-window to Moments');
    view.disconnect();
    ok(fronts.slice(-1)[0] === null, 'disconnect ⇒ onFront(null) — the title drops the second window');
    view.dispose();
  }

  // ── CONTROLS: the pre-lane client — the minimum is the main's alone, a second top-level stays where X put it, the front is the main ──
  const gsrc = read('src/lib/xpra-client.js');
  const UNION = "    const c = all && (!mine || all.w > mine.w || all.h > mine.h) ? { ...own, 'minimum-size': [all.w, all.h] } : own;";
  const GUEST = "    else if (kind === 'main') { const m = windows.get(mainWid);";
  const FRONT = "    const f = P.frontOf(paneWindows(0));\n    const key = f ?"; // S2 (lane app-satellite-windows): the main pane's windows
  ok(gsrc.split(UNION).length === 2 && gsrc.split(GUEST).length === 2 && gsrc.split(FRONT).length === 2, 'CONTROL: the union, the guest placement and the front naming are each spelled once in xpra-client.js');
  const gm = MUTXC.write('src/lib/xpra-client.js', editAnchor(editAnchor(editAnchor(gsrc, UNION, '    const c = own; // pre-fix CONTROL: the main alone', "src/lib/xpra-client.js"), GUEST, '    else if (false /* pre-fix CONTROL */) { const m = windows.get(mainWid);', "src/lib/xpra-client.js"), FRONT, '    const f = mainWid ? windows.get(mainWid) : null; // pre-fix CONTROL: the title is always the main\'s\n    const key = f ?', "src/lib/xpra-client.js"), 'guest');
  {
    const M = await runGuest(await import(gm));
    ok(verdictOf(same(M.ev.cons.map((h) => h && h['minimum-size']), [[840, 816]])), `CONTROL: pre-fix Moments' minimum enters nowhere — the constraints stay Weixin's 840×816, a 974-px pane cuts the 1120-px Moments (the owner's report) (${JSON.stringify(M.ev.cons)})`);
    ok(verdictOf(same(M.w.sent('map-window')[1].slice(1, 6), [2, 324, 0, 880, 974])), `CONTROL: pre-fix Moments stays where X put it (${M.w.sent('map-window')[1].slice(2, 4)}), not centred`);
    ok(M.ev.front.length >= 1 && verdictOf(M.ev.front.every((f) => !f || f[0] === 1)), `CONTROL: pre-fix the front is always the main — the title never names Moments (${JSON.stringify(M.ev.front)})`);
    M.c.close();
  }
}

console.log('§10 design 016 S2 (lane app-satellite-windows, 2026-10-03 — the owner\'s YES: WeChat\'s Moments as its OWN VibeSpace window): the root\'s SLOTS side by side, the satellite PANE over the same session (one connection), its pointer / keys / dialogs / popups, lost / adopted / released / missing');
{
  const WXM = { title: '微信', 'size-constraints': { 'minimum-size': [840, 816], 'maximum-size': [1574, 974] }, 'window-type': ['NORMAL'] };
  const MOM = { title: '朋友圈', 'size-constraints': { 'minimum-size': [880, 1120] }, 'window-type': ['NORMAL'] };
  // ── the PURE words ──
  const slots = new Map([[2, { x: 1606, y: 0, w: 880, h: 1120 }]]);
  const wins = new Map([[1, { wid: 1, kind: 'main', meta: {} }], [2, { wid: 2, kind: 'main', meta: {} }], [4, { wid: 4, kind: 'dialog', meta: { 'transient-for': 2 } }], [6, { wid: 6, kind: 'dialog', meta: { 'transient-for': 4 } }], [7, { wid: 7, kind: 'dialog', meta: { 'transient-for': 1 } }]]);
  const sf = (m, list, o) => { const r = P.slotFor(m, list, o); return { slots: [...r.slots], root: r.root }; };
  const table = [
    ['slotFor: Weixin\'s display 1574×974 + Moments 880×1120 ⇒ Moments at 1606,0 (after a 32 px gap); the root 2486×1120', sf({ w: 1574, h: 974 }, [{ wid: 2, w: 880, h: 1120 }]), { slots: [[2, { x: 1606, y: 0, w: 880, h: 1120 }]], root: { width: 2486, height: 1120 } }],
    ['slotFor: a third window to the right of the second', sf({ w: 1000, h: 700 }, [{ wid: 2, w: 500, h: 400 }, { wid: 3, w: 300, h: 900 }]), { slots: [[2, { x: 1032, y: 0, w: 500, h: 400 }], [3, { x: 1564, y: 0, w: 300, h: 900 }]], root: { width: 1864, height: 900 } }],
    ['slotFor: a window past SLOT_ROOT_MAX gets NO slot (it stays a guest); a later small one still fits', sf({ w: 1000, h: 700 }, [{ wid: 2, w: 7200, h: 400 }, { wid: 3, w: 300, h: 200 }]), { slots: [[3, { x: 1032, y: 0, w: 300, h: 200 }]], root: { width: 1332, height: 700 } }],
    ['slotFor: no secondaries ⇒ the main\'s display', sf({ w: 800, h: 600 }, []), { slots: [], root: { width: 800, height: 600 } }],
    ['inSlot: at the slot\'s origin ⇒ not moved', P.inSlot({ x: 1606, y: 0, w: 880, h: 1120 }, { x: 1606, y: 0 }), { x: 1606, y: 0, w: 880, h: 1120, moved: false }],
    ['inSlot: the app moved it ⇒ back to the slot\'s origin', P.inSlot({ x: 40, y: 30, w: 880, h: 1120 }, { x: 1606, y: 0 }), { x: 1606, y: 0, w: 880, h: 1120, moved: true }],
    ['placeInRect: a dialog of the satellite placed off its slot ⇒ inside it', P.placeInRect({ x: 10, y: 10, w: 300, h: 200 }, { x: 1606, y: 0, w: 880, h: 1120 }), { x: 1606, y: 10, w: 300, h: 200, moved: true }],
    ['paneOf: the slotted window ⇒ its own wid', P.paneOf(wins.get(2), slots, wins), 2],
    ['paneOf: the main ⇒ 0', P.paneOf(wins.get(1), slots, wins), 0],
    ['paneOf: a dialog transient for the slotted window ⇒ that slot', P.paneOf(wins.get(4), slots, wins), 2],
    ['paneOf: a dialog of that dialog ⇒ the same slot (the chain)', P.paneOf(wins.get(6), slots, wins), 2],
    ['paneOf: a dialog transient for the main ⇒ 0', P.paneOf(wins.get(7), slots, wins), 0],
    ['paneOf: a popup whose origin lies in the slot (a menu opened in Moments) ⇒ 2', P.paneOf({ wid: 8, kind: 'popup', x: 1700, y: 40, meta: {} }, slots, wins), 2],
    ['paneOf: a popup over the main ⇒ 0', P.paneOf({ wid: 9, kind: 'popup', x: 100, y: 40, meta: {} }, slots, wins), 0],
    ['paneOf: no slots ⇒ 0 for everything', P.paneOf(wins.get(4), new Map(), wins), 0],
  ];
  const DP = await import('../src/lib/desktop-app-prefs.js');
  const ws = { w: 1600, h: 900 };
  table.push(
    ['satellitePlacement: beside the main (its right), top edges aligned', DP.satellitePlacement({ x: 40, y: 60, w: 700, h: 500 }, { w: 500, h: 400 }, ws), { x: 752, y: 60 }],
    ['satellitePlacement: no room on the right ⇒ its left', DP.satellitePlacement({ x: 900, y: 60, w: 600, h: 500 }, { w: 500, h: 400 }, ws), { x: 388, y: 60 }],
    ['satellitePlacement: room on neither side ⇒ the workspace\'s right edge', DP.satellitePlacement({ x: 100, y: 60, w: 1300, h: 500 }, { w: 500, h: 400 }, ws), { x: 1100, y: 60 }],
    ['satellitePlacement: the remembered offset of this app wins', DP.satellitePlacement({ x: 100, y: 60, w: 700, h: 500 }, { w: 500, h: 400 }, ws, { dx: 200, dy: 120 }), { x: 300, y: 180 }],
    ['satellitePlacement: kept on the workspace (top-left inside)', DP.satellitePlacement({ x: 100, y: 700, w: 700, h: 500 }, { w: 500, h: 400 }, ws, { dx: 1400, dy: 50 }), { x: 1100, y: 500 }],
    ['setSatelliteOffset: set one app\'s, keep the others; null forgets', [DP.setSatelliteOffset({ a: { dx: 1, dy: 2 } }, 'b', { dx: 3.4, dy: -5 }), DP.setSatelliteOffset({ a: { dx: 1, dy: 2 } }, 'a', null)], [{ a: { dx: 1, dy: 2 }, b: { dx: 3, dy: -5 } }, {}]],
  );
  const bad = table.filter(([, got, want]) => !same(got, want));
  ok(bad.length === 0, `PURE: ${table.length} rows — slotFor / inSlot / placeInRect / paneOf / satellitePlacement, the owner's numbers as fixture cases`, bad.map(([n, got, want]) => ({ n, got, want })));

  // ── the session with slots: Weixin, then Moments ──
  const runSlots = async (mod, { slots: on = true, watch = false } = {}) => {
    FakeWorker.instances.length = 0;
    const ev = { slot: [], cons: [], front: [] };
    const c = mod.createXpraClient({ url: 'ws://x/s', workerUrl: '/w.js', screen: { width: 1574, height: 974 }, slots: on, Worker: FakeWorker, decode: async () => ({ close() {} }), log: null, beltGapMs: 0, on: { slot: (wid, r) => ev.slot.push([wid, r && [r.x, r.y, r.w, r.h]]), constraints: (h) => ev.cons.push(h && h['minimum-size']), front: (f) => ev.front.push(f ? f.wid : null) } });
    c.connect();
    const w = await until(() => FakeWorker.instances[0]);
    await until(() => w.sent('hello').length);
    w.feed(['hello', { 'packet-types': ['keyboard-config', 'display-configure'] }]);
    if (watch) c.watch = true;
    w.feed(['new-window', 1, 0, 0, 1574, 974, structuredClone(WXM)]);
    w.feed(['new-window', 2, 324, 0, 880, 1120, structuredClone(MOM)]);
    return { c, w, ev };
  };
  const cfg = (w, wid) => w.sent('configure-window').filter((p) => p[1] === wid).map((p) => p.slice(1, 6));
  {
    const A = await runSlots(C);
    ok(gateOf(same(A.ev.slot, [[2, [1606, 0, 880, 1120]]])) && verdictOf(same(A.c.slotOf(2), { x: 1606, y: 0, w: 880, h: 1120 })), `S2a: Moments gets a SLOT to the right of Weixin's display — 1606,0 880×1120 (${JSON.stringify(A.ev.slot)})`);
    ok(gateOf(same(A.w.sent('map-window')[1].slice(1, 6), [2, 1606, 0, 880, 1120])) && A.c.mainWid === 1, `S2a: Moments is MAPPED at its slot's origin, its own size — never over Weixin (${A.w.sent('map-window')[1].slice(2, 6)})`);
    ok(verdictOf(same(A.c.display, { width: 2486, height: 1120 })), `S2a: the root holds both side by side — 2486×1120 (${JSON.stringify(A.c.display)})`);
    ok(gateOf(same(A.ev.cons, [[840, 816]])) && verdictOf(same(A.ev.front, [1])), `S2: Moments grows NOT the main window (its minimum stays Weixin's) and is never the main window's front (${JSON.stringify(A.ev)})`);
    ok(A.c.ownerOf(A.c.windows.get(2)) === 2 && A.c.ownerOf(A.c.windows.get(1)) === 0 && verdictOf(same(A.c.constraintsOf(2)['minimum-size'], [880, 1120])), 'ownerOf: Moments is its own pane\'s; constraintsOf(2) carries Moments\' 880×1120');
    ok(A.c.setSlotPane(2, { width: 900, height: 1200 }) === true && gateOf(same(cfg(A.w, 2).slice(-1), [[2, 1606, 0, 900, 1200]])) && verdictOf(same(A.c.display, { width: 2506, height: 1200 })), `setSlotPane: the satellite's pane 900×1200 ⇒ Moments fitted to it IN its slot, the root grows (${JSON.stringify(cfg(A.w, 2))}, ${JSON.stringify(A.c.display)})`);
    A.w.feed(['window-move-resize', 2, 1606, 0, 900, 1200]);
    A.w.feed(['window-move-resize', 2, 300, 40, 900, 1200]); // the app (or X) moved it
    ok(verdictOf(same(cfg(A.w, 2).slice(-1), [[2, 1606, 0, 900, 1200]])), 'the belt keeps it in its slot: an app move to 300,40 ⇒ ONE corrective configure back to 1606,0');
    A.w.feed(['new-window', 4, 10, 10, 300, 200, { title: 'dlg', 'transient-for': 2 }]);
    ok(gateOf(same(A.w.sent('map-window').slice(-1)[0].slice(1, 6), [4, 1606, 10, 300, 200])) && A.c.ownerOf(A.c.windows.get(4)) === 2, 'a dialog transient for Moments is placed inside ITS slot and belongs to its pane');
    A.w.feed(['new-override-redirect', 8, 1700, 60, 120, 80, { 'override-redirect': true }]);
    A.w.feed(['new-override-redirect', 9, 100, 60, 120, 80, { 'override-redirect': true }]);
    ok(A.c.ownerOf(A.c.windows.get(8)) === 2 && A.c.ownerOf(A.c.windows.get(9)) === 0, 'a popup opened in Moments (origin in its slot) is drawn in its pane; one over Weixin in the main pane');
    A.w.feed(['lost-window', 4]); A.w.feed(['lost-window', 8]); A.w.feed(['lost-window', 9]);
    A.c.focusWindow(1);
    const f0 = A.w.sent('focus').length;
    ok(A.c.focusPane(2) === true && gateOf(same(A.w.sent('focus').slice(-1)[0].slice(1, 2), [2])) && A.c.focusPane(2) === false && A.w.sent('focus').length === f0 + 1, 'focusPane(2): keys typed into the satellite move the X focus to Moments ONCE (a second ask sends nothing)');
    A.w.feed(['new-window', 5, 0, 0, 400, 300, { title: 'third', 'window-type': ['NORMAL'] }]);
    ok(verdictOf(same(A.c.slotOf(5), { x: 2538, y: 0, w: 400, h: 300 })), `a third top-level gets the next slot (${JSON.stringify(A.c.slotOf(5))})`);
    A.w.feed(['lost-window', 2]);
    ok(gateOf(same(A.ev.slot.filter(([wid]) => wid === 2).slice(-1), [[2, null]])) && gateOf(same(A.c.slotOf(5), { x: 1606, y: 0, w: 400, h: 300 })) && gateOf(same(cfg(A.w, 5).slice(-1), [[5, 1606, 0, 400, 300]])) && verdictOf(same(A.c.display, { width: 2006, height: 974 })), `Moments lost ⇒ its slot goes (on.slot null), the third closes up to 1606 (configure-window), the root shrinks (${JSON.stringify(A.c.display)})`);
    ok(A.c.closeWindow(5) === true && verdictOf(same(A.w.sent('close-window').slice(-1), [['close-window', 5]])), 'closeWindow(5) ⇒ close-window to THAT window (the satellite\'s ✕)');
    A.w.feed(['lost-window', 1]);
    ok(A.c.mainWid === 5 && A.c.slotOf(5) === null && gateOf(same(cfg(A.w, 5).slice(-1), [[5, 0, 0, 1574, 974]])) && verdictOf(same(A.ev.slot.slice(-1), [[5, null]])), `ADOPT: the main lost ⇒ the third window is the main, its slot goes and it is FITTED to the main pane at 0,0 (no hints: 1574×974) (${JSON.stringify(cfg(A.w, 5).slice(-1))})`);
    A.c.close();
  }
  {
    const B = await runSlots(C);
    ok(B.c.releaseSlot(2) === true && B.c.slotOf(2) === null && gateOf(same(cfg(B.w, 2).slice(-1), [[2, 347, 0, 880, 1120]])) && verdictOf(same(B.ev.cons.slice(-1), [[880, 1120]])), `releaseSlot: a satellite closed while Moments lives ⇒ Moments is S1's guest again (centred over Weixin; the main's minimum the union) (${JSON.stringify(cfg(B.w, 2))})`);
    B.w.feed(['window-move-resize', 2, 0, 0, 880, 1120]);
    ok(B.c.slotOf(2) === null, '…and stays a guest for this session (no slot on its next move)');
    B.c.close();
    const W = await runSlots(C, { watch: true });
    ok(W.ev.slot.length === 0 && W.c.slotOf(2) === null && W.w.sent('map-window').length === 2, 'x5 Watch: no slot for a window that maps meanwhile (the active viewer placed it)');
    W.c.watch = false;
    ok(gateOf(same(W.c.slotOf(2), { x: 1606, y: 0, w: 880, h: 1120 })) && verdictOf(same(cfg(W.w, 2).slice(-1), [[2, 1606, 0, 880, 1120]])), 'leaving Watch slots what mapped meanwhile and moves it there');
    W.c.close();
    const N = await runSlots(C, { slots: false });
    ok(N.ev.slot.length === 0 && verdictOf(same(N.w.sent('map-window')[1].slice(1, 6), [2, 347, 0, 880, 1120])), 'slots off (no satellite possible — the default) ⇒ S1 exactly: Moments centred over Weixin');
    N.c.close();
  }

  // ── the view: the satellite pane over the SAME session ──
  {
    FakeWorker.instances.length = 0;
    const host = new El('div'); const asked = [], mainMoves = [];
    const view = V.createXpraView(host, { url: () => 'ws://x/stream', workerUrl: '/w.js', Worker: FakeWorker, decode: async () => ({ close() {} }), pixelRatio: () => 2, dpi: 96, onSatellite: (s) => asked.push(s), onMoveResize: (e) => mainMoves.push(e) });
    const pane = view.pane; pane.clientWidth = 787; pane.clientHeight = 487; pane.rect = { left: 0, top: 0 };
    await view.connect();
    const w = await until(() => FakeWorker.instances[0]);
    await until(() => w.sent('hello').length);
    w.feed(['hello', { 'packet-types': ['keyboard-config', 'display-configure'] }]);
    w.feed(['new-window', 1, 0, 0, 1574, 974, structuredClone(WXM)]);
    w.feed(['new-window', 2, 324, 0, 880, 1120, structuredClone(MOM)]);
    await sleep(0);
    ok(verdictOf(same(asked, [{ wid: 2, title: '朋友圈' }])), `onSatellite({wid: 2, title: '朋友圈'}) — the window is asked to open a satellite (${JSON.stringify(asked)})`);
    const host2 = new El('div'); const got = { title: [], min: [], fixed: [], gone: [], moves: [], meta: 0 };
    const sat = view.attachSatellite(host2, 2, { onTitle: (x) => got.title.push(x), onMinSize: (m) => got.min.push(m), onFixedSize: (f) => got.fixed.push(f), onMeta: () => got.meta++, onGone: (why) => got.gone.push(why), onMoveResize: (e) => got.moves.push(e) });
    sat.pane.clientWidth = 440; sat.pane.clientHeight = 560; sat.pane.rect = { left: 1000, top: 100 };
    ok(gateOf(sat.bound) && gateOf(sat.stage.children.some((el) => el.dataset.wid === '2')) && !view.stage.children.some((el) => el.dataset.wid === '2') && verdictOf(view.stage.children.some((el) => el.dataset.wid === '1')), 'attachSatellite: the satellite\'s stage draws Moments; the main pane no longer does (Weixin stays)');
    ok(gateOf(same(got.title, ['朋友圈'])) && gateOf(same(got.min, [{ w: 440, h: 560 }])) && gateOf(same(got.fixed, [null])) && got.meta > 0, `its title, its minimum (CSS px at ratio 2: 440×560) and its metadata reach ITS window (${JSON.stringify(got)})`);
    ok(FakeWorker.instances.length === 1, 'ONE connection: the satellite opened no socket (one worker for the session)');
    sat.resnap();
    ok(verdictOf(/translate\(-803px, 0px\)|translate\(-803px, -0px\)/.test(sat.stage.style.transform)), `the viewport: the stage shifted by Moments' origin (1606 device px = 803 CSS px) — ${sat.stage.style.transform}`);
    const b0 = w.sent('button-action').length;
    sat.pane.fire('pointerdown', { clientX: 1010, clientY: 120, button: 0, pointerId: 7 });
    const press = w.sent('button-action').slice(b0)[0];
    ok(!!press && press[1] === 2 && press[4][0] === 1606 + 20 && press[4][1] === 40, `a press in the satellite reaches Moments at its ROOT point (1626,40 = its origin + 10,20 CSS × 2): ${JSON.stringify(press && press.slice(1, 6))}`);
    sat.pane.fire('pointerup', { clientX: 1010, clientY: 120, button: 0, pointerId: 7 });
    w.feed(['focus', 0]); view.client.focusWindow(1);
    const k0 = w.all.length;
    sat.ime.fire('keydown', { key: 'a', code: 'KeyA', keyCode: 65 });
    const after = w.all.slice(k0);
    ok(gateOf(after[0]) && after[0][0] === 'focus' && after[0][1] === 2 && verdictOf(after.some((p) => p[0] === 'key-action' && p[1] === 2)), `a key in the satellite: the X focus moves to Moments FIRST, then the key goes to it (${JSON.stringify(after.map((p) => p.slice(0, 2)))})`);
    const k1 = w.all.length;
    view.ime.fire('keydown', { key: 'b', code: 'KeyB', keyCode: 66 });
    const after2 = w.all.slice(k1);
    ok(gateOf(after2[0]) && after2[0][0] === 'focus' && after2[0][1] === 1 && verdictOf(after2.some((p) => p[0] === 'key-action' && p[1] === 1)), `a key in the main pane goes back to Weixin (${JSON.stringify(after2.map((p) => p.slice(0, 2)))})`);
    sat.pane.fire('pointerdown', { clientX: 1010, clientY: 105, button: 0, pointerId: 8 });
    w.feed(['initiate-moveresize', 2, 1626, 10, 8, 1, 1]);
    ok(got.moves.length === 1 && got.moves[0].wid === 2 && mainMoves.length === 0 && gateOf(got.moves[0].press) && got.moves[0].press.clientX === 1010, `Moments' own header-bar drag moves the SATELLITE (its callback, from its press), never the main window (${JSON.stringify(got.moves)})`);
    document.dispatch?.('pointerup');
    view.setMode('watch');
    ok(gateOf(view.stage.children.some((el) => el.dataset.wid === '2')) && !sat.stage.children.length && sat.note.style.display === '' && verdictOf(/main window while an agent drives/.test(sat.note.textContent)), 'Watch: ONE picture — Moments drawn in the main pane again, the satellite says where it is');
    view.setMode('active');
    ok(gateOf(sat.stage.children.some((el) => el.dataset.wid === '2')) && sat.note.style.display === 'none', 'active again: Moments back in its satellite');
    w.feed(['lost-window', 2]);
    ok(gateOf(same(got.gone, ['lost'])) && !view.satellites().length, `Moments closed by the app ⇒ the satellite hears 'lost' (its window closes) (${JSON.stringify(got.gone)})`);
    // a window that maps and is handed back: the person closed the satellite while the X window lives
    w.feed(['new-window', 3, 0, 0, 600, 400, { title: 'third', 'window-type': ['NORMAL'] }]);
    await sleep(0);
    const host3 = new El('div'); const sat3 = view.attachSatellite(host3, 3, {});
    ok(gateOf(sat3.bound) && verdictOf(sat3.stage.children.some((el) => el.dataset.wid === '3')), 'a third top-level: its satellite draws it');
    sat3.dispose();
    ok(gateOf(view.stage.children.some((el) => el.dataset.wid === '3')) && view.client.slotOf(3) === null, 'the person closes that satellite (the app keeps the window) ⇒ it is drawn in the main pane again (released), never nowhere');
    // adopt: Moments-like window slotted, then the main lost
    w.feed(['new-window', 6, 0, 0, 500, 300, { title: 'six', 'window-type': ['NORMAL'] }]);
    await sleep(0);
    const g6 = []; view.attachSatellite(new El('div'), 6, { onGone: (why) => g6.push(why) });
    w.feed(['lost-window', 3]); w.feed(['lost-window', 1]);
    ok(gateOf(same(g6, ['adopted'])) && view.client.mainWid === 6 && verdictOf(view.stage.children.some((el) => el.dataset.wid === '6')), `the main lost ⇒ the next main is ADOPTED by the main window: its satellite hears 'adopted' and the main pane draws it (${JSON.stringify(g6)})`);
    // missing: a replayed satellite for a wid the session does not have
    view.disconnect();
    const gm = []; view.attachSatellite(new El('div'), 77, { onGone: (why) => gm.push(why) });
    await view.connect();
    const w2 = await until(() => FakeWorker.instances[1]);
    await until(() => w2.sent('hello').length);
    w2.feed(['hello', { 'packet-types': ['keyboard-config', 'display-configure'] }]);
    w2.feed(['new-window', 1, 0, 0, 1574, 974, structuredClone(WXM)]);
    ok(gm.length === 0, 'a replayed satellite waits while the window list arrives…');
    w2.feed(['startup-complete']);
    ok(verdictOf(same(gm, ['missing'])), `…and closes quietly once it is in without its wid (${JSON.stringify(gm)})`);
    const gd = []; w2.feed(['new-window', 2, 0, 0, 880, 1120, structuredClone(MOM)]); await sleep(0);
    view.attachSatellite(new El('div'), 2, { onGone: (why) => gd.push(why) });
    view.dispose();
    ok(verdictOf(same(gd, ['main-closed'])), 'the main window\'s view goes ⇒ its satellites go with it');
  }

  // ── CONTROLS: the pre-lane client (no slot ⇒ Moments over Weixin, no satellite) and a view that never hands a canvas over ──
  const csrc = read('src/lib/xpra-client.js');
  const SLOT = "    if (!isMain && kind === 'main' && !watch && slotsOn() && !noSlot.has(wid)) { slotOrder.push(wid); layoutSlots(); } // S2: a second top-level gets its slot";
  ok(csrc.split(SLOT).length === 2, 'CONTROL: the slot is given in ONE line of xpra-client.js');
  const cm = MUTXC.write('src/lib/xpra-client.js', editAnchor(csrc, SLOT, '    // pre-lane CONTROL: no slot', "src/lib/xpra-client.js"), 'noslot');
  {
    const M = await runSlots(await import(cm));
    ok(M.ev.slot.length === 0 && gateOf(same(M.w.sent('map-window')[1].slice(1, 6), [2, 347, 0, 880, 1120])) && verdictOf(same(M.ev.cons.slice(-1), [[880, 1120]])), `CONTROL: pre-lane Moments is S1's guest — centred OVER Weixin in the one pane, growing it (${JSON.stringify(M.w.sent('map-window')[1].slice(2, 6))})`);
    M.c.close();
  }
  const vsrc = read('src/lib/xpra-view.js');
  const HOME = "return sat && sat.bound ? sat.stage : stage; };";
  ok(vsrc.split(HOME).length === 2, 'CONTROL: the satellite\'s stage is chosen in ONE place of xpra-view.js');
  const vm = MUTXC.write('src/lib/xpra-view.js', editAnchor(vsrc, HOME, 'return stage; }; // pre-lane CONTROL', "src/lib/xpra-view.js"), 'nohome');
  {
    const VM = await import(vm);
    FakeWorker.instances.length = 0;
    const view = VM.createXpraView(new El('div'), { url: () => 'ws://x/stream', workerUrl: '/w.js', Worker: FakeWorker, decode: async () => ({ close() {} }), pixelRatio: () => 2, dpi: 96, onSatellite: () => {} });
    view.pane.clientWidth = 787; view.pane.clientHeight = 487; view.pane.rect = { left: 0, top: 0 };
    await view.connect();
    const w = await until(() => FakeWorker.instances[0]);
    await until(() => w.sent('hello').length);
    w.feed(['hello', { 'packet-types': ['keyboard-config', 'display-configure'] }]);
    w.feed(['new-window', 1, 0, 0, 1574, 974, structuredClone(WXM)]);
    w.feed(['new-window', 2, 324, 0, 880, 1120, structuredClone(MOM)]);
    const sat = view.attachSatellite(new El('div'), 2, {});
    ok(!sat.stage.children.length && verdictOf(view.stage.children.some((el) => el.dataset.wid === '2')), 'CONTROL: a view that never re-homes leaves the satellite EMPTY and Moments in the main pane (outside its visible area)');
    view.dispose();
  }
}

console.log('§4 the census (grep over src/lib + style.css)');
{
  const lib = path.join(repo, 'src/lib');
  const files = fs.readdirSync(lib).filter((f) => f.endsWith('.js'));
  const where = (re) => files.filter((f) => re.test(read(`src/lib/${f}`)));
  ok(verdictOf(same(where(/new WorkerCtor\(|new Worker\(/), ['xpra-client.js'])), 'ONE worker construction site under src/lib: xpra-client.js', where(/new WorkerCtor\(|new Worker\(/));
  ok(verdictOf(same(where(/className = 'desktop-bar'/), ['picture-shell.js'])), 'the .desktop-bar is built in ONE file (picture-shell.js) — vnc-view and xpra-view stand on it', where(/className = 'desktop-bar'/));
  const code = (f) => read(`src/lib/${f}`).replace(/^\s*\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
  const whereCode = (re) => files.filter((f) => re.test(code(f)));
  ok(verdictOf(same(whereCode(/xpra-ui\/js\/Protocol\.js/), ['xpra-view.js'])), 'the upstream worker asset is spelled ONCE in code (xpra-view.js workerUrlFor — the desktop app window and the agent browser\'s X picture ask it)', whereCode(/xpra-ui\/js\/Protocol\.js/));
  // lane browser-x-in-window (B2): THE VIEW IS REUSED — no second client: the live view's X picture is createXpraView over the
  // desktop app window's worker asset (workerUrlFor) with its `admit` (one window of a shared display); no Worker, no protocol of its own
  { const lv = code('browser-live-window.js'); ok(gateOf(/import \{[^}]*\bcreateXpraView\b[^}]*\bworkerUrlFor\b[^}]*\} from '\.\/xpra-view\.js'/.test(lv)) && gateOf(/createXpraView\(xHost, \{/.test(lv)) && gateOf(/workerUrl: workerUrlFor\(ds\)/.test(lv)) && gateOf(/admit: admitX/.test(lv)) && !/new (?:Worker|WebSocket)\(/.test(lv.replace(/new WebSocket\(`\$\{proto\}:\/\/\$\{location\.host\}\$\{STREAM_PATH\}\?\$\{q\}`\)/, '')), 'lane browser-x-in-window: the agent browser\'s live view draws its X picture with THIS view (createXpraView + workerUrlFor + admit) — no second xpra client, no worker of its own'); }
  { const dw = code('desktop-app-window.js'); ok(verdictOf(/workerUrl: workerUrlFor\(id\)/.test(dw)), 'the desktop app window asks the same workerUrlFor'); }
  ok(gateOf(/\.xpra-pane \{[^}]*background: var\(--/.test(read('public/style.css'))) && !/#000/.test(read('src/lib/xpra-view.js')) && !/#000/.test(read('src/lib/xpra-client.js')), 'the pane is a THEME colour and no xpra file spells #000 (no root, no black — owner acceptance 1)');
  ok(gateOf(/isSecureContext/.test(read('src/lib/xpra-view.js'))) && gateOf(/execCommand\('copy'\)/.test(read('src/lib/picture-shell.js'))) && verdictOf(/addEventListener\('paste'/.test(read('src/lib/xpra-view.js'))), 'the view consults isSecureContext and listens to the paste event; the shell copies through execCommand on plain http');
  ok(gateOf(same(whereCode(/desktop-copied-chip/), ['picture-shell.js'])) && gateOf(same(whereCode(/vnc-paste-box/), ['picture-shell.js'])) && verdictOf(same(whereCode(/execCommand\('copy'\)/).filter((f) => /^(picture|vnc|xpra|desktop)/.test(f)), ['picture-shell.js'])), 'the copy chip, the paste box and the picture views\' execCommand copy are built in ONE file (picture-shell.js) — both views stand on them, never a twin (utils.copyText / terminal.js keep their own, result-less fallbacks)', { chip: whereCode(/desktop-copied-chip/), box: whereCode(/vnc-paste-box/), exec: whereCode(/execCommand\('copy'\)/) });
  ok(gateOf(/shell\.deliverCopy\(text, \{ secure: pageIsSecure\(\), clipboard: navigator\.clipboard, toast: false \}\)/.test(read('src/lib/vnc-view.js'))) && gateOf(/shell\.deliverCopy\(text, \{ secure: isSecure\(\), clipboard: clip\(\), gestureAge \}\)/.test(read('src/lib/xpra-view.js'))) && gateOf(/else if \(r === 'copy' && e\.isTrusted === true && !e\.repeat\) copyGestureAt = clock\(\);/.test(read('src/lib/xpra-view.js'))) && gateOf(/shell\.pasteFromClipboard\(/.test(read('src/lib/vnc-view.js'))) && verdictOf(/shell\.pasteFromClipboard\(/.test(read('src/lib/xpra-view.js'))), 'WIRING PIN: both views deliver app copies and run Paste through the shell (the RFB rung too — the fleet image\'s rung); the xpra view hands the shell the age of its trusted copy-chord stamp (A1)');
  ok(gateOf(/import \{ createPictureShell, RECONNECT_LADDER, streamUrl[^}]*\} from '\.\/picture-shell\.js'/.test(read('src/lib/vnc-view.js'))) && verdictOf(/import \{ createPictureShell, streamUrl[^}]*\} from '\.\/picture-shell\.js'/.test(read('src/lib/xpra-view.js'))), 'both views import the shell');
  ok(gateOf(/view = viewOf\(kind\)\(winInfo\.content/.test(read('src/lib/desktop-app-window.js'))) && gateOf(/const streamKindOf = \(r\) => \(r && r\.stream\) \|\| STATUS_KIND;/.test(read('src/lib/desktop-app-window.js'))) && gateOf(/\{ kind: xpra\.STREAM_KIND, create: xpra\.createXpraView \}/.test(read('src/lib/stream-views.js'))) && gateOf(/export const STREAM_KIND = 'xpra';/.test(read('src/lib/xpra-view.js'))) && gateOf(/export const STREAM_KIND = 'rfb';/.test(read('src/lib/vnc-view.js'))) && !/iframe/.test(read('src/lib/desktop-app-window.js').replace(/\/\/.*$/gm, '')), 'the desktop-app window picks the view by the record\'s stream KIND and hosts no iframe any more');
  ok(gateOf(/img\.src = dataUrl/.test(read('src/lib/desktop-app-window.js'))) && verdictOf(/app\.wm\.setTitle\(winInfo\.id, /.test(read('src/lib/desktop-app-window.js'))), 'the icon reaches the title bar through .src and the title through setTitle (textContent)');
  const zh = (await import('../src/lib/i18n-zh.js')).default, ja = (await import('../src/lib/i18n-ja.js')).default;
  const keys = [...(read('src/lib/xpra-view.js') + read('src/lib/picture-shell.js')).matchAll(/\bt\('((?:[^'\\]|\\.)*)'/g)].map((m) => m[1].replace(/\\'/g, "'"));
  const missing = keys.filter((k) => !(k in zh) || !(k in ja));
  ok(keys.length >= 20 && missing.length === 0, `every t() key of xpra-view.js + picture-shell.js has zh + ja entries (${keys.length} keys)`, missing);
  ok(!/Press Ctrl\+V to paste into the application/.test(read('src/lib/i18n-zh.js') + read('src/lib/i18n-ja.js') + read('src/lib/xpra-view.js')), 'the retired "Press Ctrl+V" hint is gone (the paste box replaced it) — from the view AND the dictionaries');
  ok(!/hosted xpra client/.test(read('src/lib/i18n-zh.js')) && !/hosted xpra client/.test(read('src/lib/i18n-ja.js')), 'the iframe interim\'s key is gone from the dictionaries');
}


// ── tree: THE TREE IS NEVER WRITTEN (B-0220 generalized, batch r1) ──
// Measured HERE, while every patched copy this run made still exists (the exit
// handlers remove them — a census taken after exit passes on the pre-fix
// placement too). The copies used to be SIBLINGS inside src/ (gitignored, so
// a plain `git status` never saw them) and any suite scanning src/ beside this
// one counted them as product code; they are written to this process's scratch
// dir now (scripts/mutant-copy.mjs).
console.log('\ntree: the patched copies never touch the tree');
console.log('§late — a worker message delivered after close() is ignored (the 2.369.165 push-gate crash: finish() nulled `worker`, a ready message queued before terminate() then dereferenced null)');
{
  const run = async (mod) => {
    const posted = [];
    class LateWorker { constructor() { setTimeout(() => this.onmessage?.({ data: { c: 'r' } }), 0); } postMessage(m) { posted.push(m); } terminate() { /* a real Worker may still deliver what it queued before this */ } }
    let threw = null; const onUnc = (e) => { threw = e; };
    process.on('uncaughtException', onUnc);
    const c = mod.createXpraClient({ url: 'ws://x/late', workerUrl: '/w', screen: { width: 10, height: 10 }, Worker: LateWorker, decode: async () => ({ close() {} }) });
    c.connect(); c.close();                      // torn down BEFORE the 0 ms ready timer fires
    await new Promise((r) => setTimeout(r, 10));
    process.off('uncaughtException', onUnc);
    return { threw, opened: posted.some((m) => m && m.c === 'o') };
  };
  const shipped = await run(C);
  ok(!shipped.threw && !shipped.opened, `shipped: a ready message after close() neither throws nor opens the socket (${shipped.threw ? shipped.threw.message : 'no throw'}, opened=${shipped.opened})`);
  // NEGATIVE CONTROL: the pre-fix handler — the closure read the shared `worker` binding with no instance guard — in a patched copy
  const src = read('src/lib/xpra-client.js');
  const guard = "      if (worker !== w) return;\n";
  const post = "      if (m.c === 'r') { w.postMessage({ c: 'o', u: url }); return; }";
  ok(src.split(guard).length === 2 && src.split(post).length === 2, 'the instance guard and the bound postMessage are spelled once each (the control removes exactly them)');
  const pre = editAnchor(editAnchor(src, guard, '', "src/lib/xpra-client.js"), post, "      if (m.c === 'r') { worker.postMessage({ c: 'o', u: url }); return; }", "src/lib/xpra-client.js");
  const Cpre = await import(pathToFileURL(MUTXC.write('src/lib/xpra-client.js', pre, 'late-prefix')).href);
  const control = await run(Cpre);
  ok(!!control.threw && verdictOf(/postMessage/.test(String(control.threw && control.threw.message))), `NEGATIVE CONTROL: the pre-fix handler throws on the late message (${control.threw ? control.threw.message : 'no throw'})`);
}

// lane e2b (design-agent-browser-v2 §E2.2): a PINNED window — the X side (hello, display, fit) speaks the pin, never the pane
{
  FakeWorker.instances.length = 0;
  const client = C.createXpraClient({ url: 'ws://x/pin', workerUrl: '/w', screen: { width: 700, height: 500 }, pin: { w: 1600, h: 900 }, Worker: FakeWorker, decode: async () => ({ close() {} }), log: null });
  client.connect();
  const wk = await until(() => FakeWorker.instances[0]);
  const hello = await until(() => wk.sent('hello')[0]);
  ok(verdictOf(same(hello[1].display.desktop_size, [1600, 900])), 'e2b: pinned 1600×900 in a 700×500 pane — the hello asks the PIN as the desktop size');
  wk.feed(['hello', { version: '6.5.3', 'packet-types': ['display-configure'] }]);
  wk.feed(['new-window', 1, 0, 0, 640, 400, { title: 'xterm', 'window-type': ['NORMAL'] }]);
  ok(gateOf(same(wk.sent('map-window')[0].slice(1, 6), [1, 0, 0, 1600, 900])) && verdictOf(same(client.pin, { w: 1600, h: 900 })), 'e2b: the main window is fitted to the PIN (1600×900 at 0,0), not to the 700×500 pane');
  wk.posted.length = 0;
  client.resize(900, 300);
  ok(wk.sent('configure-window').length === 0 && wk.sent('display-configure').length === 0 && client.windows.get(1).w === 1600 && client.windows.get(1).h === 900, 'e2b: a pane resize does NOT change a pinned fit (no display-configure, no configure-window)');
  client.setPin({ w: 1280, h: 720 });
  const lastDisp = wk.sent('display-configure').slice(-1)[0], lastCfg = wk.sent('configure-window').slice(-1)[0];
  ok(!!lastDisp && gateOf(same(lastDisp[1]['desktop-size'], [1280, 720])) && !!lastCfg && verdictOf(same(lastCfg.slice(1, 6), [1, 0, 0, 1280, 720])), 'e2b: re-pinned 1280×720 ⇒ the display, then the main re-fitted IN PLACE (no re-create)', { lastDisp, lastCfg });
  client.setPin(null);
  const unCfg = wk.sent('configure-window').slice(-1)[0];
  ok(client.pin === null && gateOf(same(unCfg.slice(1, 6), [1, 0, 0, 900, 300])) && verdictOf(same(wk.sent('display-configure').slice(-1)[0][1]['desktop-size'], [900, 300])), 'e2b: unpinned (auto) ⇒ re-fit to the pane (900×300)', unCfg);
  client.close();
}

// lane pinned-place (2026-12-30): a person who only WATCHES a pinned window sees the whole picture from the first frame on — each window
// stands inside the pin, whatever place the program asked for and before the keeper has put it back; a menu and an unpinned Watch as ever
{
  const run = async (Cmod, pin) => {
    FakeWorker.instances.length = 0;
    const c = Cmod.createXpraClient({ url: 'ws://x/pin-watch', workerUrl: '/w', screen: { width: 900, height: 600 }, pin, Worker: FakeWorker, decode: async () => ({ close() {} }), log: null });
    c.watch = true; c.viewOnly = true; c.connect();
    const wk = await until(() => FakeWorker.instances[0]); await until(() => wk.sent('hello').length);
    wk.feed(['hello', { 'packet-types': ['keyboard-config', 'display-configure'] }]);
    const at = (wid) => { const w = c.windows.get(wid); return w && [w.x, w.y, w.w, w.h]; };
    wk.feed(['new-window', 1, 1448, 752, 1920, 1080, { title: 'big', 'window-type': ['NORMAL'] }]);
    wk.feed(['new-window', 2, 1700, 900, 600, 400, { title: 'second', 'window-type': ['NORMAL'] }]);
    wk.feed(['new-override-redirect', 3, 1880, 1040, 200, 300, { 'window-type': ['MENU'], 'override-redirect': true }]);
    const out = { first: at(1), second: at(2), menu: at(3), maps: wk.sent('map-window').map((p) => p.slice(1, 6)) };
    const n0 = wk.all.length;
    wk.feed(['window-move-resize', 1, 700, 300, 1920, 1080, 0]); wk.feed(['window-move-resize', 2, 100, 1000, 600, 400, 0]);
    Object.assign(out, { moved: at(1), secondMoved: at(2), sent: wk.all.slice(n0).map((p) => p[0]) });
    c.setPin({ w: 1920, h: 1080 }); out.pinnedLate = at(1);
    const n1 = wk.sent('map-window').length; c.watch = false; out.wheel = wk.sent('map-window').slice(n1).map((p) => p.slice(1, 6));
    c.close();
    return out;
  };
  const A = await run(C, { w: 1920, h: 1080 });
  ok(gateOf(same(A.first, [0, 0, 1920, 1080])) && verdictOf(same(A.second, [1320, 680, 600, 400])), 'pinned + Watch: a window announced at +1448+752 is drawn at 0,0 from the first frame, a second one inside the pin', A);
  ok(gateOf(same(A.maps, [[1, 1448, 752, 1920, 1080], [2, 1700, 900, 600, 400]])) && verdictOf(same(A.wheel, [[1, 0, 0, 1920, 1080], [2, 100, 680, 600, 400]])), 'pinned + Watch: it is MAPPED where the server has it (a watching page moves nothing in X); at the takeover each window drawn elsewhere than the server has it is mapped where the person sees it, so it stands there in X at once', A);
  ok(gateOf(same(A.moved, [0, 0, 1920, 1080])) && gateOf(same(A.secondMoved, [100, 680, 600, 400])) && A.sent.length === 0, 'pinned + Watch: the program moves itself while watched — the picture stays whole, nothing is sent', A);
  ok(verdictOf(same(A.menu, [1880, 1040, 200, 300])), 'pinned + Watch: a menu stands where the server says');
  const U = await run(C, null);
  ok(gateOf(same(U.first, [1448, 752, 1920, 1080])) && gateOf(same(U.moved, [700, 300, 1920, 1080])) && gateOf(same(U.maps[1], [2, 1700, 900, 600, 400])) && verdictOf(same(U.pinnedLate, [0, 0, 1920, 1080])), 'no pin + Watch: drawn where the server has it, as ever; pinned meanwhile ⇒ whole at once', U);
  const srcP = read('src/lib/xpra-client.js'), g1 = "    if (watch) g = watched(win); // x5 Watch", g2 = "    if (watch) Object.assign(win, watched(win));\n";
  const pre = editAnchor(editAnchor(srcP, g1, "    if (watch) { } // x5 Watch", 'src/lib/xpra-client.js'), g2, '', 'src/lib/xpra-client.js');
  const R = await run(await import(pathToFileURL(MUTXC.write('src/lib/xpra-client.js', pre, 'pin-watch')).href), { w: 1920, h: 1080 });
  ok(gateOf(same(R.first, [1448, 752, 1920, 1080])) && verdictOf(same(R.moved, [700, 300, 1920, 1080])), 'RED CONTROL (the release): the watching pane draws it at +1448+752, and wherever the program moves it', R);
}
// …r2: drawn elsewhere than the SERVER has it (`win.srv`), every act of the person's still names the server's place; the wheel taken a moment behind the
// program's own move, the wheel handed back with a second window beside the picture, a second window's lost word
{
  const PIN = { w: 1280, h: 720 };
  const open = async (Cmod, { watch, seat = null, slots = false }) => {
    FakeWorker.instances.length = 0;
    const c = Cmod.createXpraClient({ url: 'ws://x/pin-srv', workerUrl: '/w', screen: { width: 640, height: 360 }, pin: PIN, Worker: FakeWorker, decode: async () => ({ close() {} }), log: null, ...(slots ? { slots: () => true } : {}) });
    c.watch = watch; c.connect();
    const wk = await until(() => FakeWorker.instances[0]); await until(() => wk.sent('hello').length);
    wk.feed(['hello', { 'packet-types': ['keyboard-config', 'display-configure'] }]);
    const at = (wid) => { const w = c.windows.get(wid); return w && [w.x, w.y, w.w, w.h]; };
    const win = (wid, x, y, w, h, meta = {}) => wk.feed(['new-window', wid, x, y, w, h, { title: `w${wid}`, 'window-type': ['NORMAL'], ...meta }]);
    const maps = (from) => wk.sent('map-window').slice(from).map((p) => p.slice(1, 6)), press = (x, y) => { const n = wk.sent('button-action').length; c.pointerButton(x, y, 0, true); return wk.sent('button-action').slice(n).map((p) => [p[1], p[4]])[0]; };
    return { c, wk, at, win, maps, press, seat };
  };
  const run = async (Cmod) => {
    const out = {};
    { const v = await open(Cmod, { watch: true }); v.win(1, 0, 0, 1280, 720); // the program goes away, the person takes the wheel before anybody put it back
      v.wk.feed(['window-move-resize', 1, 700, 300, 1280, 720, 0]); const n = v.maps(0).length; v.c.watch = false; out.taken = v.maps(n); out.press = v.press(1000, 600); v.c.close(); }
    { const v = await open(Cmod, { watch: false, slots: true }); v.win(1, 0, 0, 1280, 720); v.win(2, 0, 0, 500, 300); out.beside = v.at(2); // a second window beside the picture (its satellite's)
      v.wk.feed(['window-move-resize', 2, 780, 0, 500, 300, 0]); out.stays = v.at(2); out.slotPress = v.press(out.beside[0] + 10, 20); // the keeper has it inside: the press names that place
      v.c.watch = true; out.handed = v.at(2); v.c.watch = false; await until(() => same(v.at(2), out.beside)); out.again = v.at(2); v.c.close(); }
    { const v = await open(Cmod, { watch: true }); v.win(1, 0, 0, 1280, 720); v.win(2, 1000, 500, 500, 300); out.dialog = v.at(2); out.dialogPress = v.press(out.dialog[0] + 60, out.dialog[1] + 60); // the person's input seat: the page draws the dialog inside, X still has it outside
      v.win(3, 700, 300, 400, 1200); out.tall = v.at(3); v.c.setPin(null); out.unpinned = [v.at(2), v.at(3)]; v.c.close(); }
    return out;
  };
  const A = await run(C);
  ok(gateOf(same(A.taken, [[1, 0, 0, 1280, 720]])) && verdictOf(same(A.press, [1, [1000, 600, 1000, 600]])), 'pinned: the program moved itself and the person takes the wheel before the put-back — the window is mapped where the person sees it, the press names that place', A);
  ok(gateOf(A.beside[0] > 1280) && gateOf(same(A.stays, A.beside)) && gateOf(same(A.handed, [780, 0, 500, 300])) && verdictOf(same(A.again, A.beside)), `pinned: a second window the person had beside the picture (${A.beside.slice(0, 2)}) is drawn IN it when the wheel is handed back (${A.handed.slice(0, 2)}), and beside it again when it is taken`, A);
  ok(gateOf(same(A.dialog, [780, 420, 500, 300])) && gateOf(same(A.dialogPress, [2, [1060, 560, 60, 60]])) && verdictOf(same(A.slotPress, [2, [790, 20, 10, 20]])), 'pinned: a press on a window drawn elsewhere names the point where the SERVER has it (xpra moves no pointer that already stands at the point it is told)', A);
  ok(gateOf(same(A.tall, [700, 0, 400, 720])) && verdictOf(same(A.unpinned, [[1000, 500, 500, 300], [700, 300, 400, 1200]])), 'pinned: a second window larger than the picture is drawn at the size the keeper gives it, whether its word comes or not; unpinned while somebody watches: each where the server has it', A);
  const srcP = read('src/lib/xpra-client.js');
  const red = async (from, to, tag) => run(await import(pathToFileURL(MUTXC.write('src/lib/xpra-client.js', editAnchor(srcP, from, to, 'src/lib/xpra-client.js'), tag)).href));
  const drawn = await red('(pinNow && win ? P.pointerCoords(', '(false && win ? P.pointerCoords(', 'pin-press-drawn');
  ok(gateOf(same(drawn.dialogPress, [2, [840, 480, 60, 60]])) && verdictOf(!same(drawn.slotPress, A.slotPress)), 'RED CONTROL: the press names the point as it is DRAWN ⇒ another point of the display', drawn);
  const handed = await red('    if (watch) { if (pinNow) drawWatched(); return; }', '    if (watch) return;', 'pin-hand-back');
  ok(verdictOf(same(handed.handed, handed.beside)), 'RED CONTROL: the wheel handed back and nothing drawn anew ⇒ the second window stays outside the picture', handed);
}

// ── §T lane xpra-title-election: a window's title is a fact of its RECORD — it reaches the pane whichever packet
// came first (the title or the window), and a title that races AHEAD of new-window (a reused wid re-announced under
// load, its new-window still in flight) is kept, never dropped at window-metadata's `if (!win)`. B-a566's chromium
// title: X held the page title while the bar kept "Untitled - Google Chrome" (red 3/10 under a 2-cpu load). ──
console.log('§T lane xpra-title-election — the main-window title reaches the pane whichever packet came first');
{
  const titleRun = async (Cmod, feeds) => {
    FakeWorker.instances.length = 0;
    const ev = { titles: [], mains: [] };
    const cl = Cmod.createXpraClient({ url: 'ws://x/t', workerUrl: '/w', screen: { width: 900, height: 600 }, Worker: FakeWorker, decode: async () => ({ close() {} }), log: null, on: { title: (x) => ev.titles.push(x), main: (w) => ev.mains.push(w ? w.wid : null) } });
    cl.connect();
    const w = await until(() => FakeWorker.instances[0]);
    await until(() => w.sent('hello')[0]);
    w.feed(['hello', { version: '6.5.3', 'packet-types': ['display-configure'] }]);
    for (const p of feeds) w.feed(p);
    const win = cl.windows.get(cl.mainWid);
    const out = { titles: ev.titles.slice(), mains: ev.mains.slice(), mainWid: cl.mainWid, rec: win ? win.title : null };
    cl.close();
    return out;
  };

  // (a) a title that FOLLOWS new-window reaches the pane (self-heal — the common order)
  const ra = await titleRun(C, [['new-window', 1, 0, 0, 300, 200, { title: 'A', 'window-type': ['NORMAL'] }], ['window-metadata', 1, { title: 'B' }]]);
  ok(gateOf(same(ra.titles, ['A', 'B'])) && ra.rec === 'B' && ra.mainWid === 1, '(a) a title that follows new-window reaches the pane: titles [A, B], the record holds B', ra);

  // (b) a title that RACES AHEAD of new-window (metadata for a wid the record does not exist for yet)
  const rb = await titleRun(C, [['window-metadata', 7, { title: 'B' }], ['new-window', 7, 0, 0, 300, 200, { title: 'A', 'window-type': ['NORMAL'] }]]);
  ok(rb.rec === 'B' && rb.titles.slice(-1)[0] === 'B' && rb.mainWid === 7, '(b) a title that RACED AHEAD of new-window is applied at creation — the record holds B, the pane shows B, never the stale A from the new-window snapshot', rb);

  // (c) THE RACE: a reused wid re-announced under load, the title update landing between lost-window and the re-announce
  const rc = await titleRun(C, [
    ['new-window', 9, 0, 0, 300, 200, { title: 'Untitled', 'window-type': ['NORMAL'] }],
    ['lost-window', 9],
    ['window-metadata', 9, { title: 'Page' }],
    ['new-window', 9, 0, 0, 300, 200, { title: 'Untitled', 'window-type': ['NORMAL'] }],
  ]);
  ok(rc.rec === 'Page' && rc.titles.slice(-1)[0] === 'Page' && rc.mainWid === 9, '(c) THE RACE — a title update that lands between lost-window and a reused-wid re-announce is kept: the pane ends on Page, never the stale Untitled', rc);

  // (d) a main lost ⇒ the next main is announced through the ONE setMain door with its CURRENT stored title
  const rd = await titleRun(C, [
    ['new-window', 1, 0, 0, 300, 200, { title: 'Main1', 'window-type': ['NORMAL'] }],
    ['new-window', 2, 0, 0, 300, 200, { title: '', 'window-type': ['NORMAL'] }],
    ['window-metadata', 2, { title: 'Main2' }],
    ['lost-window', 1],
  ]);
  ok(rd.mainWid === 2 && rd.rec === 'Main2' && rd.titles.slice(-1)[0] === 'Main2', '(d) a main lost ⇒ the re-elected main is announced (setMain) with the title it stored while it was not the main (Main2)', rd);

  // (e) the pending map is BOUNDED (FIFO): 80 unmatched titles ⇒ the oldest wid is evicted, so its window keeps its own title
  const re2 = await titleRun(C, [
    ...Array.from({ length: 80 }, (_, i) => ['window-metadata', 1000 + i, { title: 'stash' + i }]),
    ['new-window', 1000, 0, 0, 300, 200, { title: 'own', 'window-type': ['NORMAL'] }],
  ]);
  ok(re2.rec === 'own' && re2.mainWid === 1000, '(e) the pending map is BOUNDED (FIFO, 64): after 80 unmatched title packets the oldest (wid 1000) is evicted, so its window keeps its own title, never a stale stash', re2);

  // (f) RED CONTROL: a copy of the client with the stash reverted to the pre-fix `if (!win) return;` DROPS the raced title
  const csrc = read('src/lib/xpra-client.js');
  const stashRe = /if \(!win\) \{ \/\/ lane xpra-title-election[\s\S]*?\n {8}\}/;
  ok(verdictOf(stashRe.test(csrc)), 'CONTROL anchor: the window-metadata stash block is present (the control reverts exactly it)');
  const dropSrc = editAnchor(csrc, stashRe, 'if (!win) return;', "src/lib/xpra-client.js");
  ok(gateOf(dropSrc.includes('if (!win) return;')) && dropSrc !== csrc && !/STASH it \(bounded\)/.test(dropSrc), 'CONTROL: the copy reverts the stash to the pre-fix `if (!win) return;`');
  const preMut = await import(fileUrl(MUTXC.write('src/lib/xpra-client.js', dropSrc, 'titledrop')));
  const mb = await titleRun(preMut, [['window-metadata', 7, { title: 'B' }], ['new-window', 7, 0, 0, 300, 200, { title: 'A', 'window-type': ['NORMAL'] }]]);
  ok(mb.rec === 'A' && mb.rec !== 'B' && mb.titles.slice(-1)[0] === 'A', '(f) RED CONTROL (b): the pre-fix `if (!win) return;` DROPS the raced-ahead title — the record holds the stale A, never B', mb);
  const mc = await titleRun(preMut, [
    ['new-window', 9, 0, 0, 300, 200, { title: 'Untitled', 'window-type': ['NORMAL'] }],
    ['lost-window', 9],
    ['window-metadata', 9, { title: 'Page' }],
    ['new-window', 9, 0, 0, 300, 200, { title: 'Untitled', 'window-type': ['NORMAL'] }],
  ]);
  ok(mc.rec === 'Untitled' && mc.rec !== 'Page', '(f) RED CONTROL (c): on the pre-fix handler the reused-wid race ends on the stale Untitled — the real B-a566 bug', mc);
}

console.log('§X lane browser-x-in-window (B2): ONE window of a SHARED display — `admit` (an agent browser\'s live view draws its conversation\'s Chrome window, that window\'s dialogs and menus; never another conversation\'s)');
{
  FakeWorker.instances.length = 0;
  const OWN = 0x400007, OTHER = 0x400003, DLG = 0x60000a, DLG_OTHER = 0x60000c, MENU = 0x400011, MENU_FAR = 0x400013;
  const asked = [];
  // the live view's rule (browser-live-window.js admitX), spelled here as the client sees it: its window, a dialog transient for an
  // admitted window (or untyped and centred over it), a menu whose origin lies inside it
  const admit = (win, ctx) => {
    asked.push(win.wid);
    if (win.wid === OWN) return true;
    const g = ctx.geometry(OWN);
    if (win.kind === 'dialog') return win.transientFor === OWN || (!!win.transientFor && ctx.admitted(win.transientFor));
    if (win.kind === 'popup') return !!g && win.x >= g.x && win.y >= g.y && win.x < g.x + g.w && win.y < g.y + g.h;
    return false;
  };
  const evs = { new: [], paint: [] };
  const c = C.createXpraClient({ url: 'ws://x/s', workerUrl: '/w.js', screen: { width: 1200, height: 800 }, Worker: FakeWorker, decode: async () => ({ close() {} }), log: null, admit, on: { window: (k, w) => { if (k === 'new') evs.new.push(w.wid); }, paint: (w) => evs.paint.push(w.wid) } });
  c.connect();
  const w = await until(() => FakeWorker.instances[0]);
  await until(() => w.sent('hello').length);
  w.feed(['hello', { 'packet-types': [] }]);
  // the SHARED display: another conversation's Chrome window FIRST (the launch window), then this one, a GTK chooser over each
  w.feed(['new-window', OTHER, 10, 10, 1050, 980, { title: 'other - Google Chrome', 'window-type': ['NORMAL'] }]);
  w.feed(['new-window', OWN, 20, 20, 1050, 980, { title: 'mine - Google Chrome', 'window-type': ['NORMAL'] }]);
  w.feed(['new-window', DLG, 40, 40, 900, 700, { title: 'Open File', 'window-type': ['DIALOG'], modal: true, 'transient-for': OWN }]);
  w.feed(['new-window', DLG_OTHER, 40, 40, 900, 700, { title: 'Save File', 'window-type': ['DIALOG'], modal: true, 'transient-for': OTHER }]);
  w.feed(['new-override-redirect', MENU, 200, 200, 220, 132, { 'window-type': ['MENU'] }]);
  await sleep(30);
  const own = c.windows.get(OWN);
  w.feed(['new-override-redirect', MENU_FAR, own.x + own.w + 40, 10, 100, 50, { 'window-type': ['MENU'] }]);
  await sleep(30);
  const kept = [...c.windows.keys()].sort();
  ok(verdictOf(same(kept, [OWN, DLG, MENU].sort())), `admit: the client KEEPS this conversation\'s window, the dialog transient for it and the menu opened inside it — never the other window, its dialog, a menu outside (${kept.map((x) => x.toString(16)).join(', ')})`, kept);
  ok(c.mainWid === OWN, `admit: THIS window is the main even though another was announced first (main ${Number(c.mainWid).toString(16)})`);
  const maps = w.sent('map-window').map((p) => p[1]);
  ok(!maps.includes(OTHER) && !maps.includes(DLG_OTHER) && gateOf(maps.includes(OWN)) && verdictOf(maps.includes(DLG)), `admit: a refused window is never MAPPED by this client (map-window sent for ${maps.map((x) => x.toString(16)).join(', ')})`, maps);
  ok(!evs.new.includes(OTHER) && !evs.new.includes(DLG_OTHER) && !w.sent('focus').some((p) => p[1] === OTHER), 'admit: a refused window is never handed to the view and never focused');
  // its draws: acked as painted (xpra keeps its pace for this client), never painted; its metadata: dropped (nothing stashed)
  const acks0 = w.sent('damage-sequence').length;
  w.feed(['draw', OTHER, 0, 0, 10, 10, 'png', new Uint8Array([1, 2, 3]), 77, 0, {}]);
  w.feed(['window-metadata', OTHER, { title: 'other page - Google Chrome' }]);
  w.feed(['draw', OWN, 0, 0, 10, 10, 'png', new Uint8Array([1, 2, 3]), 78, 0, {}]);
  await sleep(50);
  const acks = w.sent('damage-sequence').slice(acks0);
  const ackOther = acks.find((p) => p[1] === 77), ackOwn = acks.find((p) => p[1] === 78);
  ok(!!ackOther && ackOther[2] === OTHER && ackOther[5] === 0 && ackOther[6] === '' && !evs.paint.includes(OTHER), `admit: a refused window\'s draw is ACKED as painted (decode 0 ms, no error — never "no such window", which makes xpra back off) and never painted (${JSON.stringify(ackOther)})`, acks);
  ok(!!ackOwn && verdictOf(evs.paint.includes(OWN)), 'admit: this window\'s draw is painted and acked as before');
  ok(!c.windows.has(OTHER), 'admit: a refused window\'s metadata reaches nothing');
  // lost: a refused window that goes and a NEW window under its wid is judged afresh
  w.feed(['lost-window', OTHER]);
  w.feed(['new-window', OTHER, 20, 20, 1050, 980, { title: 'reused - Google Chrome', 'window-type': ['DIALOG'], 'transient-for': OWN }]);
  await sleep(20);
  ok(gateOf(c.windows.has(OTHER)) && asked.filter((x) => x === OTHER).length === 2, 'admit: a wid lost and announced again is asked again (a dialog of this window now ⇒ kept)');
  c.close();
  // CONTROL (RED): the client WITHOUT the filter keeps the other conversation\'s window and makes it the main (the leak admit closes)
  FakeWorker.instances.length = 0;
  const c2 = C.createXpraClient({ url: 'ws://x/s', workerUrl: '/w.js', screen: { width: 1200, height: 800 }, Worker: FakeWorker, decode: async () => ({ close() {} }), log: null });
  c2.connect();
  const w2 = await until(() => FakeWorker.instances[0]);
  await until(() => w2.sent('hello').length);
  w2.feed(['hello', { 'packet-types': [] }]);
  w2.feed(['new-window', OTHER, 10, 10, 1050, 980, { title: 'other - Google Chrome', 'window-type': ['NORMAL'] }]);
  w2.feed(['new-window', OWN, 20, 20, 1050, 980, { title: 'mine - Google Chrome', 'window-type': ['NORMAL'] }]);
  await sleep(30);
  ok(gateOf(c2.windows.has(OTHER)) && c2.mainWid === OTHER, 'CONTROL (RED): without `admit` the other conversation\'s window is drawn and made the main — the filter is load-bearing');
  c2.close();
}

console.log('§XS lane desktop-x-seat-browser r6 (主开发\'s acceptance r5 on 7c154947b): the DRAWN order is not the FRONT — a press into an app\'s main makes it the front and the ✕ asks the app; his wheel never takes his focus from his own dialog');
{
  const { outerCloseVerdict } = (await import('node:module')).createRequire(import.meta.url)('../src/desktop-fit.js');
  // ── PURE: the drawing stacks a dialog above its main (P.stackRank); the front is the window acted on last (P.frontOf) ──
  const main = { wid: 1, kind: 'main', mapped: true, z: 3 }, nav = { wid: 2, kind: 'dialog', mapped: true, z: 2 }; // Writer pressed after its Navigator (UTILITY ⇒ kind 'dialog') mapped
  const his = { wid: 0x400003, kind: 'main', reach: true, mapped: true, z: 1 }, ag = { wid: 0x40000f, kind: 'main', mapped: true, z: 5 };
  const table = [
    ['stackRank: the Navigator is DRAWN above the main it belongs to, whatever was pressed last', P.stackRank(nav) > P.stackRank(main), true],
    ['frontOf: a press into the main (raised last) ⇒ the main is the front', P.frontOf([main, nav])?.wid, 1],
    ['frontOf: a dialog mapped or raised last ⇒ the dialog is the front', P.frontOf([{ ...main, z: 2 }, { ...nav, z: 3 }])?.wid, 2],
    ['frontOf: in his input seat his reach first — an agent window raised after his never names his Desktop window', P.frontOf([his, ag])?.wid, 0x400003],
    ['frontOf: outside the seat the last raised (the base\'s rule)', P.frontOf([{ ...his, reach: false }, ag])?.wid, 0x40000f],
  ];
  const bad = table.filter(([, got, want]) => !same(got, want));
  ok(bad.length === 0, `r6 MINOR 2 — PURE: ${table.length} rows — the drawn order ≠ the front`, bad.map(([n, got, want]) => ({ n, got, want })));

  // ── the acceptance's probe: LibreOffice Writer + its Navigator (UTILITY, transient-for the main); he clicks into the document,
  // then the window's ✕ (desktop-fit's outerCloseVerdict, as desktop-app-window asks it); the app answers with its save dialog ──
  const writerRun = async (mod) => {
    FakeWorker.instances.length = 0;
    let front = null; const titles = [];
    const label = 'LibreOffice Writer';
    const c = mod.createXpraClient({ url: 'ws://x/s', workerUrl: '/w.js', screen: { width: 1200, height: 800 }, Worker: FakeWorker, decode: async () => ({ close() {} }), log: null,
      on: { front: (f) => { front = f && f.wid !== c.mainWid ? { wid: f.wid, title: f.title } : null; titles.push(front ? `${label} · ${front.title}` : label); } } });
    c.connect();
    const w = await until(() => FakeWorker.instances[0]);
    await until(() => w.sent('hello').length);
    w.feed(['hello', { 'packet-types': ['keyboard-config'] }]);
    w.feed(['new-window', 1, 0, 0, 1200, 800, { title: 'Document - Writer' }]);
    w.feed(['new-window', 2, 900, 100, 250, 400, { title: 'Navigator', 'window-type': ['UTILITY'], 'transient-for': 1 }]);
    const xClick = () => {
      const v = outerCloseVerdict({ state: 'ready', perWindow: true, seat: 'active', connected: true, mainWid: c.mainWid, frontWid: front ? front.wid : 0 });
      const n = w.sent('close-window').length;
      if (v.act === 'ask-front') c.closeFront(); else if (v.act === 'ask-app') c.closeMain();
      return { act: v.act, to: w.sent('close-window').slice(n).map((p) => p[1]) };
    };
    const out = { atTool: c.frontWid };
    c.pointerButton(200, 300, 0, true, {}); c.pointerButton(200, 300, 0, false, {}); // he clicks into the document
    out.atPress = c.frontWid; out.title = titles.at(-1); out.x = xClick();
    w.feed(['new-window', 3, 300, 200, 400, 300, { title: 'Save Document?', 'window-type': ['DIALOG'], modal: true, 'transient-for': 1 }]); // the app asks: its dialog mapped last
    out.atSave = c.frontWid; out.title2 = titles.at(-1); out.x2 = xClick();
    c.close();
    return out;
  };
  const WR = await writerRun(C);
  ok(WR.atTool === 2 && WR.atPress === 1 && WR.title === 'LibreOffice Writer' && verdictOf(same(WR.x, { act: 'ask-app', to: [1] })), `r6 MINOR 2 — the acceptance's probe: the Navigator is the front as it maps; his click into the document makes the MAIN the front — the title is the app's alone and the ✕ asks the app (closeMain), never closes the Navigator (r5: «Writer · Navigator» for good, close-window to the Navigator)`, WR);
  ok(WR.atSave === 3 && WR.title2 === 'LibreOffice Writer · Save Document?' && verdictOf(same(WR.x2, { act: 'ask-front', to: [3] })), 'r6 MINOR 2 — a dialog mapped last IS the front: the title names it, the ✕ goes to it', WR);

  // ── the acceptance's probe: HIS main + his own file chooser (transient-for HIS, focused as it maps) + an agent window mapped
  // later over the bottom-right of HIS; he scrolls his page beside the chooser, where the agent's window covers it in X ──
  const HIS = 0x400003, MYDLG = 0x600009, AG = 0x40000f, AG2 = 0x400011;
  const wheelRun = async (mod) => {
    FakeWorker.instances.length = 0;
    const said = [];
    const c = mod.createXpraClient({ url: 'ws://x/s', workerUrl: '/w.js', screen: { width: 800, height: 600 }, Worker: FakeWorker, decode: async () => ({ close() {} }), log: null, on: { refused: (v) => said.push(v) } });
    c.watch = true; c.viewOnly = false; // the view's 'input' mode: Watch's picture, his input sent
    c.connect();
    const w = await until(() => FakeWorker.instances[0]);
    await until(() => w.sent('hello').length);
    const pk = (n) => w.all.slice(n).map((p) => (p[0] === 'focus' ? ['focus', p[1]] : p[0] === 'button-action' ? ['button', p[1], p[2], p[3]] : p[0] === 'key-action' ? ['key', p[1], p[3]] : [p[0]]));
    w.feed(['hello', { 'packet-types': ['keyboard-config'] }]);
    w.feed(['new-window', HIS, 100, 50, 500, 400, { title: 'his' }]);
    w.feed(['vibespace-seat', { seat: 'input', why: '', code: '', refused: 0, acts: 0, wids: [HIS, MYDLG] }]);
    w.feed(['new-window', MYDLG, 150, 80, 250, 200, { title: 'Open File', 'transient-for': HIS }]);
    w.feed(['new-window', AG, 420, 300, 300, 250, { title: 'agent' }]);
    const out = { focused0: c.focusedWid };
    let n = w.all.length;
    c.wheel(480, 380, 0, 120, 0, {});
    out.covered = pk(n); out.focusedAfter = c.focusedWid; out.said = said.slice();
    n = w.all.length;
    c.keyDown({ key: 'a', code: 'KeyA', keyCode: 65, mods: {} }); c.keyUp({ key: 'a', code: 'KeyA', keyCode: 65, mods: {} });
    out.nextKey = pk(n).filter((p) => p[0] === 'key');
    n = w.all.length; c.wheel(120, 420, 0, 120, 0, {}); out.open = pk(n); // a point of his main nothing covers: the scroll, his focus untouched
    n = w.all.length; c.pointerButton(480, 380, 0, true, {}); c.pointerButton(480, 380, 0, false, {}); out.press = pk(n); // a press keeps the raise (a press moves focus by nature)
    n = w.all.length; c.wheel(480, 380, 0, 120, 0, {}); out.focusedWheel = pk(n); // his main focused, raised: the scroll only
    w.feed(['new-window', AG2, 450, 330, 200, 200, { title: 'agent 2' }]); // another agent window over it
    n = w.all.length; c.wheel(480, 380, 0, 120, 0, {}); out.focusedRaise = pk(n); out.focusedEnd = c.focusedWid;
    c.close();
    return out;
  };
  const B = (wid, b) => [['button', wid, b, true], ['button', wid, b, false]], PAIR = [['focus', 0], ['focus', HIS]];
  const WH = await wheelRun(C);
  ok(WH.focused0 === MYDLG && gateOf(same(WH.covered, [])) && WH.focusedAfter === MYDLG && gateOf(same(WH.said, [{ act: 'wheel', code: 'click-first' }])) && verdictOf(same(WH.nextKey, [['key', MYDLG, true], ['key', MYDLG, false]])), 'r6 MINOR 1 — the acceptance\'s probe: his wheel over his main where an agent\'s window covers it in X while HIS FILE CHOOSER holds his focus — REFUSED by the client and said (on.refused «click your window first»): no focus packet, no scroll sent to the window on top in X; his focus stays on his chooser and his next key goes to it (r5: focus 0 + focus HIS, his keys to the main behind his modal)', WH);
  ok(verdictOf(same(WH.open, B(HIS, 5))), 'r6 MINOR 1 — a point of his main nothing covers: the scroll only, his chooser keeps his focus', WH.open);
  ok(verdictOf(same(WH.press, [...PAIR, ...B(HIS, 1)])), 'r6 — his PRESS on the covered point keeps the raise (focus 0, then HIS, then the click: a press moves focus by nature)', WH.press);
  ok(gateOf(same(WH.focusedWheel, B(HIS, 5))) && gateOf(same(WH.focusedRaise, [...PAIR, ...B(HIS, 5)])) && WH.focusedEnd === HIS, 'r6 — his wheel over his FOCUSED main: nothing over it ⇒ the scroll only; an agent window mapped over it ⇒ raised first (focus 0 + focus HIS keeps his focus where it is), then the scroll', { focusedWheel: WH.focusedWheel, focusedRaise: WH.focusedRaise });

  // ── MUTANTS: each rule undone in a copy — its leg goes red ──
  const csrc = read('src/lib/xpra-client.js'), psrc = read('src/lib/xpra-proto.js');
  const REFUSE = "      if (win.wid !== focusedWid) { emit('refused', { act: 'wheel', code: 'click-first' }); return; }";
  const FRONT_RANK = 'if (heldWindow(win) && (!best || frontRank(win) > frontRank(best))) best = win;';
  ok(csrc.split(REFUSE).length === 2 && psrc.split(FRONT_RANK).length === 2, 'r6 mutants: the wheel\'s refusal and the front\'s rank are each spelled once');
  const MW = await wheelRun(await import(pathToFileURL(MUTXC.write('src/lib/xpra-client.js', editAnchor(csrc, REFUSE, '', "src/lib/xpra-client.js"), 'wheel-takes-focus')).href));
  ok(MW.focusedAfter === HIS && !same(MW.covered, []), `MUTANT wheel-takes-focus (r5's wheel: the raise whoever holds his focus) ⇒ the probe's leg goes RED: focus moves to ${MW.focusedAfter.toString(16)}, his next key to ${JSON.stringify(MW.nextKey)}`, MW);
  const pp = MUTXC.write('src/lib/xpra-proto.js', editAnchor(psrc, FRONT_RANK, 'if (heldWindow(win) && (!best || stackRank(win) > stackRank(best))) best = win;', "src/lib/xpra-proto.js"), 'front-by-stack-rank');
  const MF = await writerRun(await import(pathToFileURL(MUTXC.write('src/lib/xpra-client.js', editAnchor(csrc, "from './xpra-proto.js'", `from ${JSON.stringify(pathToFileURL(pp).href)}`, "src/lib/xpra-client.js"), 'front-by-stack-rank')).href));
  ok(MF.atPress === 2 && verdictOf(same(MF.x, { act: 'ask-front', to: [2] })), `MUTANT front-by-stack-rank (r5's frontOf: the drawn tiers) ⇒ the Writer leg goes RED: the Navigator stays the front, the ✕ closes it (${JSON.stringify(MF.x)})`, MF);

  // ── r7 (acceptance r6): ONE TOAST PACER PER SENTENCE in desktop-app-window.js — the bridge's refusal (a refused press) at t0, the
  // client's wheel refusal at t0 + 1 s: BOTH said (r6 shared one `lastHintAt`: the second was silent for up to 8 s) ──
  const DW = await import('../src/lib/desktop-app-window.js');
  const dwsrc = read('src/lib/desktop-app-window.js');
  // what the window's source hands the pacer for each toast sentence: the key in front of it
  const toastKeys = (src) => {
    const k = (sentence) => { const m = new RegExp(`if \\(sayPaced\\('([\\w-]+)', now\\)\\) \\{ showToast\\(t\\('${sentence}`).exec(src); return m ? m[1] : null; };
    return { bridge: k('Only your own window takes your clicks and keys here'), wheel: k('Click your window first'), clipboard: k('Copy and paste reach only the window') };
  };
  const pacedRun = (Wm, keys) => {
    if (typeof Wm.hintPacer !== 'function' || !keys.bridge || !keys.wheel) return { error: 'no per-sentence pacer', keys };
    const say = Wm.hintPacer(8000), t0 = 1_000_000;
    return { keys, bridgeT0: say(keys.bridge, t0), wheelT1: say(keys.wheel, t0 + 1000), wheelT2: say(keys.wheel, t0 + 2000), bridgeT3: say(keys.bridge, t0 + 3000), wheelT9: say(keys.wheel, t0 + 9001) };
  };
  const PR = pacedRun(DW, toastKeys(dwsrc));
  ok(!PR.error && gateOf(PR.bridgeT0) && gateOf(PR.wheelT1) && !PR.wheelT2 && !PR.bridgeT3 && gateOf(PR.wheelT9) && new Set(Object.values(PR.keys)).size === 3 && !/lastHintAt/.test(dwsrc), 'r7 (acceptance r6) — ONE PACER PER SENTENCE: a bridge refusal said at t0, the wheel\'s own refusal at t0 + 1 s is SAID too (r6: one shared `lastHintAt` silenced it up to 8 s); each sentence still on its own 8 s pace (the wheel again at +2 s, the bridge again at +3 s: quiet; the wheel at +9 s: said) — the window hands each toast its own key', PR);
  const sameKey = dwsrc.replace("if (sayPaced('click-first', now)) { showToast(t('Click your window first", "if (sayPaced('not-your-window', now)) { showToast(t('Click your window first");
  ok(sameKey !== dwsrc, 'r7 mutant: the wheel refusal\'s pacer line is spelled once');
  const MP = pacedRun(DW, toastKeys(sameKey));
  ok(!MP.error && gateOf(MP.bridgeT0) && !MP.wheelT1, `MUTANT one-pacer (the wheel's refusal back on the bridge refusal's pace) ⇒ the leg goes RED: the wheel's refusal at t0 + 1 s is silent (${JSON.stringify(MP)})`, MP);
}

console.log('§B-92aa (the coordinator\'s r1635; int361\'s row 104: «the ORDER IS NAMED»): a relaunch\'s PLANNED pane sizes the new connection\'s FIRST map — never the pane as it stands before the fit lands');
{
  // the pane BEFORE the relaunch fit lands (the 11-18 red's own stale size), the plan the fit computed (its final size): the main's
  // first map-window is the PLAN; no plan (none given, or the caller's null) ⇒ the pane as it is, today's road (never an invented
  // size); the plan is ONE connect's — a reconnect maps the pane. RED CONTROL: today's view (the plan read nowhere) maps the stale pane
  const firstMap = async (Vmod, firstPane, again = false, paneAt = { w: 1634, h: 1232 }) => {
    const host = new El('div');
    const view = Vmod.createXpraView(host, { url: () => 'ws://x/stream', workerUrl: '/w.js', Worker: FakeWorker, decode: async (b) => ({ bitmap: str(b), close() {} }), secure: false, clipboardApi: false, ...(firstPane !== undefined ? { firstPane } : {}) });
    const pane = host.children[0].children[1].children[0];
    pane.clientWidth = paneAt.w; pane.clientHeight = paneAt.h; // the pane as it stands at the connect (1634×1232: the fit not landed yet)
    const once = async () => {
      const n0 = FakeWorker.instances.length;
      await view.connect();
      const wk = await until(() => FakeWorker.instances.length > n0 && FakeWorker.instances[FakeWorker.instances.length - 1]);
      await until(() => wk.sent('hello').length);
      wk.feed(['hello', { 'packet-types': [] }]);
      wk.feed(['new-window', 1, 0, 0, 1634, 1232, { title: 'calc' }]);
      const m = await until(() => wk.sent('map-window')[0]);
      return m ? [m[4], m[5]] : null;
    };
    const first = await once();
    const second = again ? await once() : null;
    view.dispose();
    return { first, second };
  };
  let asked = 0;
  const oneShot = () => { let left = 1; return () => { asked++; return left-- > 0 ? { width: 1818, height: 1232 } : null; }; }; // as the window's viewOpts hands it: once
  const a = await firstMap(V, oneShot(), true), b = await firstMap(V, undefined), c = await firstMap(V, () => null);
  ok(gateOf(same(a.first, [1818, 1232])) && gateOf(same(a.second, [1634, 1232])) && asked === 2 && gateOf(same(b.first, [1634, 1232])) && verdictOf(same(c.first, [1634, 1232])),
    'B-92aa: the main\'s FIRST map takes the planned pane (1818×1232 while the pane still stands at 1634×1232); the plan is one connect\'s (a reconnect maps the pane); no plan, or a null one ⇒ the pane as it is (today\'s road)', { a, b, c, asked });
  const vsrc = read('src/lib/xpra-view.js');
  const CONNECT_NOW = "    const p0 = (typeof firstPane === 'function' && firstPane()) || null; // B-92aa: the caller's plan for this first map, if any — always read: it is one connect's\n    planned = mode === 'active' ? p0 : null; // r2217 (c): a watching or blocked pane's hello takes the pane, as at the release\n    const s = planned || paneSize();";
  const MAIN_NOW = "if (win) { const s = planned || paneSize(); planned = null; if (client && mode === 'active') client.resize(s.width, s.height); }";
  let today = anchored(vsrc, CONNECT_NOW, '    const s = paneSize();', 'B-92aa control: today\'s connect');
  today = anchored(today, MAIN_NOW, "if (client && win && mode === 'active') { const s = paneSize(); client.resize(s.width, s.height); }", 'B-92aa control: today\'s main announce');
  const red = await firstMap(await import(pathToFileURL(MUTXC.write('src/lib/xpra-view.js', today, 'b92aa-no-plan')).href), oneShot());
  ok(verdictOf(same(red.first, [1634, 1232])), `RED CONTROL (B-92aa): today's view reads no plan — the main maps at the STALE pane (${red.first}) and the fit's resize refits it later (the jump a person sees)`, red);
  // THE ONE COMPUTATION (r1635's first law): desktop-app-window.js plans the fit ONCE and resizes the window with the SAME value;
  // r2217: the new connection is handed only the size the window TAKES — the window manager's own answer to the fit's ask
  // (fitSizeFor, what resizeWindowTo applies), stamped, checked at the read, dropped when the fit applied another size or the
  // successor never answered; another app's view never takes it (keyed by the relaunched id)
  const dsrc = read('src/lib/desktop-app-window.js');
  const PINS = [
    'const relaunchFitPlan = (g, next) => (!g || !next || closed ? null : (relaunchPaneCss({ pane: g.pane, mainPx: g.mainPx, dpr: g.dpr, from: g.from, to: next }) || null));',
    '    const plan = relaunchFitPlan(geo, next);\n    relaunchPlanned = relaunchPlanFor(geo, next, plan);\n    fitAfterRelaunch(geo, next, plan);',
    // B-a52d (主开发 r4884): the plan and the fit at the FIRST of the two events — the answer (after retarget) or the record's door
    '    retarget(r.app.id); // at once — never waiting for the broadcast echo (the other clients follow it from theirs)\n    planRelaunch(r.app, { answer: true });',
    '    relaunchPress = null; // B-a52d: whatever the answer',
    '  function planRelaunch(next, { answer = false } = {}) {\n    if (!relaunchPressTakes(relaunchPress, { nextId: next && next.id, now: Date.now(), answer })) return false;',
    "    const id0 = id; // r5322",
    '/api/desktop/apps/${encodeURIComponent(id0)}/relaunch',
    "    if (r && r.code === 'app-asked' && !closed) {\n      relaunchPress = null; // B-a52d (r5322)",
    '      relaunchPress = { fromId: id0, geo, at: Date.now() }; // B-a52d (r5322): the confirmed request is a press of its own, from now\n      r = await post(true);',
    '    const geo = relaunchPress.geo;\n    relaunchPress = null;\n    const plan = relaunchFitPlan(geo, next);',
    '    const geo = relaunchGeometry();\n    relaunchPress = { fromId: id, geo, at: Date.now() };',
    '    applyMinSize(null);\n    if (relaunchPress && relaunchPress.fromId === id) relaunchPress = { ...relaunchPress, nextId };',
    '    reveal();\n    planRelaunch(r); // B-a52d',
    "    if (!r || r.error || !r.app || !r.app.id) { relaunchPress = null;",
    '    const ask = fitAsk(g, p), fit = app.wm.fitSizeFor(winInfo.id, ask);\n    const pane = relaunchHandOver({ fit, chrome: g.chrome, uiScale: uiScale() });',
    "return pane ? { id: next.id, width: pane.width, height: pane.height, ask, fit, fitCss: { w: fit.w + 'px', h: fit.h + 'px' }, at: { w: winInfo.element.style.width, h: winInfo.element.style.height }, landed: false } : null;",
    '    const done = app.wm.resizeWindowTo(winInfo.id, fitAsk(g, p));',
    '    if (relaunchPlanned && relaunchPlanned.id === next.id) relaunchPlanned = relaunchPlanAfterFit(relaunchPlanned, done);',
    "    firstPane: () => { const p = relaunchPlanned; relaunchPlanned = null; if (!p || p.id !== id) return null; const el = winInfo.element; return relaunchPlanHolds({ at: p.at, fit: p.fitCss, now: { w: el.style.width, h: el.style.height }, refused: !app.wm.fitSizeFor(winInfo.id, p.ask), landed: !!p.landed }) ? { width: p.width, height: p.height } : null; },",
    "      if (!r || r.error || r.code === 'not-found') relaunchPlanned = null;",
  ];
  const pmiss = PINS.filter((x) => dsrc.split(x).length !== 2);
  ok(pmiss.length === 0 && dsrc.split('relaunchPaneCss(').length === 2 && dsrc.split('relaunchPlanned = ').length === 6 && dsrc.split('planRelaunch(').length === 4 && dsrc.split('relaunchPress = ').length === 9 && dsrc.split('fitAfterRelaunch(').length === 2, 'B-92aa (r1635\'s law; r2217; B-a52d: made at the first of the answer and the record\'s door — planRelaunch, its two callers; the press set at the press, re-stamped for a confirmed request, ended by its answer whatever it is): the relaunch fit is computed ONCE (relaunchFitPlan, the one relaunchPaneCss call) and resizes the window; the new connection is handed only what the window manager says the window TAKES (fitSizeFor → relaunchHandOver), keyed by the relaunched id, checked at the read (relaunchPlanHolds), dropped when the fit applied another size or the successor never answered', pmiss.map((x) => x.slice(0, 60)));

  // r2217 — THE CONNECTION IS HANDED ONLY A SIZE THE WINDOW TOOK. The window's hand-over composed exactly as desktop-app-window.js
  // composes it (pinned above): the window manager's answer to the fit's ask (null = refused; capped or raised = what it applies)
  // → PURE relaunchHandOver (the pane of THAT size, rounded as the pane is measured), stamped with the window's size; at the read,
  // PURE relaunchPlanHolds (the window still takes a fit; its size is the stamp's or the fit's). The pane stands at 1634×1232 before
  // the fit lands; the fit asks 1818×1264 for the window (a pane of 1818×1232: 32 px of chrome, UI scale 1)
  const DF = await import('../src/lib/desktop-app-scale.js');
  const CH = { w: 0, h: 32 };
  const scene = async (DFm, { fit, landed = null, person = null, refusedNow = false, paneAt = { w: 1634, h: 1232 }, fitAnswer = undefined }) => {
    const el = { style: { width: '1634px', height: '1264px' } };
    const p = DFm.relaunchHandOver({ fit, chrome: CH, uiScale: 1 });
    let planned = p ? { ...p, fit, fitCss: { w: fit.w + 'px', h: fit.h + 'px' }, at: { w: el.style.width, h: el.style.height }, landed: false } : null;
    if (landed) { el.style.width = landed.w + 'px'; el.style.height = landed.h + 'px'; planned = DFm.relaunchPlanAfterFit(planned, landed); } // the fit applied (resizeWindowTo's answer) — the fit's own verdict on the plan
    if (fitAnswer !== undefined) planned = DFm.relaunchPlanAfterFit(planned, fitAnswer); // r2391: the fit ran AFTER the plan was made and answered this (false: refused)
    if (person) { el.style.width = person.w + 'px'; el.style.height = person.h + 'px'; } // a resize by anything else in the «Starting…» wait
    const read = () => { const q = planned; planned = null; if (!q) return null; return DFm.relaunchPlanHolds({ at: q.at, fit: q.fitCss, now: { w: el.style.width, h: el.style.height }, refused: refusedNow, landed: !!q.landed }) ? { width: q.width, height: q.height } : null; };
    return (await firstMap(V, read, false, paneAt)).first;
  };
  const SC = {
    applied: { fit: { w: 1818, h: 1264 }, landed: { w: 1818, h: 1264 } },                           // the fit took the plan; landed at the read (the product's state: the same tick)
    held: { fit: { w: 1818, h: 1264 } },                                                            // the fit HELD past the read (the stall suite's placed order): the window still at its old size
    back: { fit: { w: 1818, h: 1264 }, landed: { w: 1818, h: 1264 }, person: { w: 1634, h: 1264 } }, // r2389: the fit landed, then the person put the window BACK at its old size (the same zone) in the wait
    heldRefused: { fit: { w: 1818, h: 1264 }, fitAnswer: false },                                    // r2391: not landed, then the fit REFUSED (maximized meanwhile): no plan at the next read
    heldOther: { fit: { w: 1818, h: 1264 }, fitAnswer: { w: 1700, h: 1264 } },                       // r2391: not landed, then the fit applied ANOTHER size: no plan
    refused: { fit: null },                                                                          // maximized (or the phone layout): the window manager refuses
    capped: { fit: { w: 1700, h: 1264 }, landed: { w: 1700, h: 1264 }, paneAt: { w: 1700, h: 1232 } }, // the workspace is 1700 wide: the fit lands capped
    wait: { fit: { w: 1818, h: 1264 }, landed: { w: 1818, h: 1264 }, person: { w: 1750, h: 1264 }, paneAt: { w: 1750, h: 1232 } }, // the person resized it in the wait
    refusedNow: { fit: { w: 1818, h: 1264 }, refusedNow: true },                                    // maximized in the wait: the window takes no fit now
    fraction: { fit: { w: 1225.56, h: 951.26 }, landed: { w: 1225.56, h: 951.26 }, paneAt: { w: 1226, h: 919 } }, // a fractional fit (relaunchPaneCss keeps 0.01 px)
  };
  const got = {}; for (const [k, v] of Object.entries(SC)) got[k] = await scene(DF, v);
  ok(gateOf(same(got.heldRefused, [1634, 1232])) && verdictOf(same(got.heldOther, [1634, 1232])), 'B-92aa r2391: a not-landed plan never outlives its relaunch — the fit then REFUSED, or applying another size, leaves NO plan at the next read: the pane (1634×1232)', { heldRefused: got.heldRefused, heldOther: got.heldOther });
  ok(gateOf(same(got.held, [1818, 1232])) && verdictOf(same(got.back, [1634, 1232])), 'B-92aa r2389: the window\'s size from BEFORE the fit holds the plan only while the fit has NOT run (held past the read: 1818×1232, the stall\'s order); once it ran, the window put BACK at that size in the wait (the same zone) drops it — the pane, 1634×1232', { held: got.held, back: got.back });
  ok(gateOf(same(got.applied, [1818, 1232])) && gateOf(same(got.refused, [1634, 1232])) && gateOf(same(got.refusedNow, [1634, 1232])) && gateOf(same(got.capped, [1700, 1232])) && verdictOf(same(got.wait, [1750, 1232])),
    'B-92aa r2217: the first map takes ONLY a size the window takes — the fit\'s plan when the window takes it (1818×1232, the fit not landed yet); a REFUSED fit (maximized, the phone layout) hands no plan: the pane (1634×1232); a fit CAPPED at the workspace hands the capped pane (1700×1232: what the pane then measures — no refit); a resize of the window in the wait drops the plan: the person\'s pane (1750×1232); a window maximized in the wait: the pane', got);
  ok(verdictOf(same(got.fraction, [1226, 919])), `B-92aa r2217 (a): a FRACTIONAL fit (1225.56×951.26 for the window) maps WHOLE pixels, as the pane measures them (${got.fraction}: 1226×919 — never a pixel narrow and refit)`, got.fraction);
  ok(gateOf(same(DF.relaunchHandOver({ fit: null }), null)) && gateOf(same(DF.relaunchHandOver({ fit: { w: 1000, h: 800 }, chrome: { w: 0, h: 40 }, uiScale: 1.25 }), { width: 1250, height: 960 })) && DF.relaunchHandOver({ fit: { w: 20, h: 20 }, chrome: { w: 0, h: 40 } }) === null
    && DF.relaunchPlanHolds({ at: { w: '', h: '' }, fit: { w: '900px', h: '700px' }, now: { w: '', h: '' }, landed: false }) === true && DF.relaunchPlanHolds({ at: { w: '', h: '' }, fit: { w: '900px', h: '700px' }, now: { w: '', h: '' } }) === false && DF.relaunchPlanHolds({ at: { w: '', h: '' }, fit: { w: '900px', h: '700px' }, now: { w: '900px', h: '700px' } }) === true
    && DF.relaunchPlanHolds({ at: { w: '', h: '' }, fit: { w: '900px', h: '700px' }, now: { w: '880px', h: '700px' } }) === false && DF.relaunchPlanHolds({ at: { w: '', h: '' }, fit: { w: '900px', h: '700px' }, now: { w: '', h: '' }, refused: true }) === false,
    'B-92aa r2217 (PURE): relaunchHandOver — refused ⇒ null; the pane = the size × the UI scale − the chrome, whole px (1000×800 at 1.25, 40 px of chrome ⇒ 1250×960); nothing left past the chrome ⇒ null; relaunchPlanHolds — at the fit\'s size ⇒ holds; at its size from before the fit ⇒ holds only while the fit has not run; any other size, or a fit refused now ⇒ dropped');
  // RED CONTROLS: (1) 76cc2bb77's hand-over — the asked plan handed whatever the window manager says — maps 1818 where the window
  // refused (the pane stays 1634), where it capped (1700), and where the person resized it in the wait (1750); (2) a desktop-app-scale copy
  // whose hand-over keeps the fraction maps a pixel narrow (the client floors 1225.56); (3) a copy whose plan always holds maps the
  // older plan over the person's resize
  const rawOnce = () => { let left = 1; return () => (left-- > 0 ? { width: 1818, height: 1232 } : null); };
  const rawRefused = (await firstMap(V, rawOnce())).first, rawCapped = (await firstMap(V, rawOnce(), false, SC.capped.paneAt)).first, rawWait = (await firstMap(V, rawOnce(), false, SC.wait.paneAt)).first;
  ok(gateOf(same(rawRefused, [1818, 1232])) && gateOf(same(rawCapped, [1818, 1232])) && verdictOf(same(rawWait, [1818, 1232])), `RED CONTROL (B-92aa r2217, 76cc2bb77's hand-over: the asked plan, the window manager's answer not read): a refused fit maps ${rawRefused} in a 1634×1232 pane, a capped one ${rawCapped} in 1700×1232, a resize in the wait ${rawWait} in 1750×1232 — a size the pane never gets`, { rawRefused, rawCapped, rawWait });
  const dfsrc = read('src/lib/desktop-app-scale.js');
  const DFnoRound = await import(pathToFileURL(MUTXC.write('src/lib/desktop-app-scale.js', anchored(dfsrc, '  const width = Math.round(Number(fit.w) * s - (Number(c.w) || 0)), height = Math.round(Number(fit.h) * s - (Number(c.h) || 0));', '  const width = Number(fit.w) * s - (Number(c.w) || 0), height = Number(fit.h) * s - (Number(c.h) || 0);', 'B-92aa r2217 control: the fraction kept'), 'b92aa-fraction')).href);
  const redFraction = await scene(DFnoRound, SC.fraction);
  ok(gateOf(redFraction) && redFraction[0] === 1225, `RED CONTROL (B-92aa r2217 (a)): a hand-over that keeps the fraction maps ${redFraction} — a pixel narrower than the 1226 px pane, refit after`, redFraction);
  const DFholds = await import(pathToFileURL(MUTXC.write('src/lib/desktop-app-scale.js', anchored(dfsrc, '  return same(now, fit) || (!landed && !!at && same(now, at));', '  return true;', 'B-92aa r2217 control: the plan always holds'), 'b92aa-holds')).href);
  const redWait = await scene(DFholds, SC.wait);
  ok(verdictOf(same(redWait, [1818, 1232])), `RED CONTROL (B-92aa r2217): a plan that always holds maps the older plan (${redWait}) over the person's resize in the wait (the pane: 1750×1232)`, redWait);
  const DFatAny = await import(pathToFileURL(MUTXC.write('src/lib/desktop-app-scale.js', anchored(dfsrc, '  return same(now, fit) || (!landed && !!at && same(now, at));', '  return same(now, fit) || (!!at && same(now, at));', 'B-92aa r2389 control: e659077a0\'s «at» branch'), 'b92aa-at-any')).href);
  const redBack = await scene(DFatAny, SC.back);
  const DFkeeps = await import(pathToFileURL(MUTXC.write('src/lib/desktop-app-scale.js', anchored(dfsrc, '  return done && done.w === plan.fit.w && done.h === plan.fit.h ? { ...plan, landed: true } : null;', '  return { ...plan, landed: !!done };', 'B-92aa r2391 control: the fit\'s verdict ignored'), 'b92aa-keeps')).href);
  const redHeldRefused = await scene(DFkeeps, SC.heldRefused);
  ok(verdictOf(same(redHeldRefused, [1818, 1232])), `RED CONTROL (B-92aa r2391): a plan kept whatever the fit did — the fit refused, and the next read still maps the plan (${redHeldRefused}) in a 1634×1232 pane`, redHeldRefused);
  ok(verdictOf(same(redBack, [1818, 1232])), `RED CONTROL (B-92aa r2389, e659077a0's «at» branch): the window put back at its old size after the fit maps the fit's plan (${redBack}) in a 1634×1232 pane — cropped, nothing refits it`, redBack);

  // B-a52d (主开发 r4884; the placed stall 823b4235e-20261126093305-box: with the press's answer held past the successor's map, EVERY
  // relaunch that changes the size mapped stale and was refit — 1634×1232 → 1818×1232 among them) — THE PLAN AT THE FIRST OF THE TWO
  // EVENTS. The hub broadcasts the successor BEFORE it answers the press, and the window follows the broadcast at once. The window
  // composed as desktop-app-window.js composes it (pinned above): the press keeps the geometry; retarget names the successor on THIS
  // window's press; the record's door (applyRecord) and the answer (relaunchAt) each call planRelaunch — the first takes the press
  // (PURE relaunchPressTakes), plans and fits (the pane then stands at the fit), the second finds none; the connect reads the plan
  // once (firstPane). Each scene's events run in the order given; the connect maps at once.
  const FITW = { w: 1818, h: 1264 };
  // events: 'broadcast' (the hub's successor, followed: retarget → the record's door), 'answer' (the press's answer naming it: retarget,
  // planRelaunch, the press ends), 'refusal' / 'lost' (the answer refuses, or never comes: the press ends), 'other' (ANOTHER relaunch
  // later — another client's: its broadcast followed to a newer record), 'connect' (the view of the current record maps at once)
  const pressScene = async (DFm, events, { pressAt = 0, now = 1000, noPress = false, doorPlans = true, endsWithAnswer = true, askedKeeps = false } = {}) => {
    const el = { style: { width: '1634px', height: '1264px' } };
    let id = 'old', press = noPress ? null : { fromId: 'old', at: pressAt }, planned = null, fits = 0, asked = 0, doorSkipped = 0, keptAfterAnswer = 0, heldThroughAsked = 0;
    const maps = [];
    const planRelaunch = (next, answer = false) => {
      asked++;
      if (!DFm.relaunchPressTakes(press, { nextId: next.id, now, answer })) return false;
      press = null;
      const p = DFm.relaunchHandOver({ fit: FITW, chrome: CH, uiScale: 1 });
      planned = p ? { ...p, id: next.id, fit: FITW, fitCss: { w: FITW.w + 'px', h: FITW.h + 'px' }, at: { w: el.style.width, h: el.style.height }, landed: false } : null;
      el.style.width = FITW.w + 'px'; el.style.height = FITW.h + 'px'; fits++; // fitAfterRelaunch: the window took the fit
      planned = DFm.relaunchPlanAfterFit(planned, FITW);
      return true;
    };
    const retarget = (nextId) => { if (nextId === id) return; if (press && press.fromId === id) press = { ...press, nextId }; id = nextId; };
    const read = () => { const q = planned; planned = null; if (!q || q.id !== id) return null; return DFm.relaunchPlanHolds({ at: q.at, fit: q.fitCss, now: { w: el.style.width, h: el.style.height }, refused: false, landed: !!q.landed }) ? { width: q.width, height: q.height } : null; };
    const end = () => { if (endsWithAnswer) press = null; else if (press) keptAfterAnswer++; };
    for (const ev of events) {
      if (ev === 'broadcast') { retarget('new'); if (doorPlans) planRelaunch({ id: 'new' }); else doorSkipped++; }
      else if (ev === 'answer') { retarget('new'); planRelaunch({ id: 'new' }, true); end(); }
      else if (ev === 'asked') { if (!askedKeeps) press = null; else if (press) heldThroughAsked++; }                     // the first request answered «app-asked»: no press while the person decides
      else if (ev === 'confirm') { press = { fromId: id, at: now }; }                 // the confirmed request: a press of its own
      else if (ev === 'refusal' || ev === 'lost') end();
      else if (ev === 'other') { const nx = id === 'new' ? 'later' : 'new'; retarget(nx); if (doorPlans) planRelaunch({ id: nx }); }
      else if (ev === 'connect') maps.push((await firstMap(V, read, false, { w: Number.parseInt(el.style.width, 10), h: Number.parseInt(el.style.height, 10) - CH.h })).first); // the pane as it stands then
    }
    return { map: maps[0] || null, maps, fits, asked, doorSkipped, keptAfterAnswer, heldThroughAsked };
  };
  const PS = {
    broadcastFirst: [['broadcast', 'connect', 'answer']],                  // the placed stall's order: the window followed the broadcast, mapped, then the answer
    answerFirst: [['answer', 'connect', 'broadcast']],                     // the release's usual order
    answerThenBroadcast: [['answer', 'broadcast', 'connect']],
    lostAfterBroadcast: [['broadcast', 'connect', 'lost']],                // the broadcast came while the request was in flight; its answer never came
    atBound: [['broadcast', 'connect'], { pressAt: 0, now: 60000 }],
    refusedThenOther: [['refusal', 'other', 'connect']],                   // (a) a press its answer refused, then another client's relaunch: as a second client
    lostThenOther: [['lost', 'other', 'connect']],                         // (a) a press whose answer never came, then another client's relaunch
    answeredThenOther: [['broadcast', 'connect', 'answer', 'other', 'connect']], // (a) a press answered, then another client's relaunch: its successor maps as a second client's
    secondClient: [['broadcast', 'connect', 'answer'], { noPress: true }], // a window that did not press: as at the release
    pastBound: [['broadcast', 'connect'], { pressAt: 0, now: 60001 }],
    lateAnswer: [['answer', 'connect'], { pressAt: 0, now: 61000 }],          // r5322: this press's own answer 61 s after the press still plans and fits
    lateAfterDoor: [['broadcast', 'connect', 'answer'], { pressAt: 0, now: 61000 }], // the door past its bound maps as before; the late answer still fits (the release's refit, never none)
    askedThenOther: [['asked', 'other', 'connect']],                          // r5322: while the person decides on «app-asked», another client's relaunch: as a second client's
    askedConfirmed: [['asked', 'confirm', 'broadcast', 'connect', 'answer']], // the confirmed request is a press of its own: mapped once at its final size
  };
  const pg = {}; for (const [k, [ev, o]] of Object.entries(PS)) pg[k] = await pressScene(DF, ev, o || {});
  const fin = (x) => same(x.map, [1818, 1232]) && x.fits === 1, asRelease = (x) => same(x.map, [1634, 1232]) && x.fits === 0;
  ok(gateOf(fin(pg.lateAnswer)) && gateOf(same(pg.lateAfterDoor.map, [1634, 1232])) && pg.lateAfterDoor.fits === 1 && gateOf(fin(pg.askedConfirmed)) && verdictOf(asRelease(pg.askedThenOther)),
    'B-a52d (主开发 r5322): the press\'s OWN answer is never refused by the age bound — an answer 61 s after the press plans and fits (1818×1232, one fit); past the door\'s bound the window maps as at the release and the late answer still fits it (the release\'s refit, never no fit); while the person decides on «app-asked» there is NO press (another client\'s relaunch maps as a second client\'s), and the confirmed request is a press of its own', { lateAnswer: pg.lateAnswer, lateAfterDoor: pg.lateAfterDoor, askedThenOther: pg.askedThenOther, askedConfirmed: pg.askedConfirmed });
  ok(gateOf(fin(pg.broadcastFirst)) && gateOf(fin(pg.answerFirst)) && gateOf(fin(pg.answerThenBroadcast)) && gateOf(fin(pg.lostAfterBroadcast)) && verdictOf(fin(pg.atBound)),
    'B-a52d (主开发 r4884): the successor maps ONCE at its FINAL size whichever comes first — the hub\'s broadcast (the window followed it, mapped, THEN the answer) or the answer; the second plans nothing and fits nothing (one fit each); a broadcast met while the request was in flight plans even when its answer is then lost', pg);
  ok(gateOf(asRelease(pg.refusedThenOther)) && gateOf(asRelease(pg.lostThenOther)) && gateOf(same(pg.answeredThenOther.maps, [[1818, 1232], [1818, 1232]])) && pg.answeredThenOther.fits === 1 && gateOf(asRelease(pg.secondClient)) && verdictOf(asRelease(pg.pastBound)),
    'B-a52d (主开发 r5011 (a)): a press ENDS WITH ITS ANSWER — refused, lost or answered — so nothing it leaves can shape a LATER relaunch: another client\'s relaunch after it maps as a second client\'s (no plan, no fit; after an answered press its pane stays where the first fit put it); a window that did not press maps the pane as at the release; a request in flight past 60 s plans nothing', { refusedThenOther: pg.refusedThenOther, lostThenOther: pg.lostThenOther, answeredThenOther: pg.answeredThenOther, secondClient: pg.secondClient, pastBound: pg.pastBound });
  ok(DF.RELAUNCH_PRESS_MS === 60000 && DF.relaunchPressTakes(null, { nextId: 'b', now: 1 }) === false && DF.relaunchPressTakes({ fromId: 'a', at: 0 }, { nextId: 'b', now: 1 }) === false
    && DF.relaunchPressTakes({ fromId: 'a', nextId: 'b', at: 0 }, { nextId: 'c', now: 1 }) === false && DF.relaunchPressTakes({ fromId: 'a', nextId: 'a', at: 0 }, { nextId: 'a', now: 1 }) === false
    && DF.relaunchPressTakes({ fromId: 'a', nextId: 'b', at: 5 }, { nextId: 'b', now: 4 }) === false && DF.relaunchPressTakes({ fromId: 'a', nextId: 'b', at: 0 }, { nextId: 'b', now: 60000 }) === true
    && DF.relaunchPressTakes({ fromId: 'a', nextId: 'b', at: 0 }, { nextId: 'b', now: 60001 }) === false && DF.relaunchPressTakes({ fromId: 'a', nextId: 'b', at: 0 }, { nextId: null, now: 1 }) === false
    && DF.relaunchPressTakes({ fromId: 'a', nextId: 'b', at: 0 }, { nextId: 'b', now: 600000, answer: true }) === true && DF.relaunchPressTakes({ fromId: 'a', nextId: 'b', at: 0 }, { nextId: 'c', now: 1, answer: true }) === false
    && DF.relaunchPressTakes({ fromId: 'a', at: 0 }, { nextId: 'b', now: 1, answer: true }) === false && DF.relaunchPressTakes(null, { nextId: 'b', now: 1, answer: true }) === false,
    'B-a52d (PURE): relaunchPressTakes — no press, a press its window has not retargeted yet (no successor named), another record, a successor that is the press\'s own record, a clock before the press, past 60 s ⇒ false; the named successor inside 60 s ⇒ true; THE ANSWER (r5322): its named successor at any age ⇒ true, another record, none named or no press ⇒ false');
  const relX = await pressScene(DF, ['broadcast', 'connect', 'answer'], { doorPlans: false });
  if (relX.doorSkipped !== 1) skip(`RED CONTROL (B-a52d, the release's window): its plant — the record's door planning nothing — was never reached (${relX.doorSkipped} door(s) passed by): not judged`);
  else ok(gateOf(same(relX.map, [1634, 1232])) && relX.fits === 1, `RED CONTROL (B-a52d, the release's window: the plan and the fit made only at the answer): the window that followed the broadcast maps the STALE pane (${relX.map}) and the answer's fit lands after the map — the refit a person sees`, relX);
  const keptX = await pressScene(DF, ['lost', 'other', 'connect']).then(async (a) => ({ a, b: await pressScene(DF, ['lost', 'other', 'connect'], { endsWithAnswer: false }) }));
  if (keptX.b.keptAfterAnswer !== 1) skip(`RED CONTROL (B-a52d, r5011 (a)): its plant — a press kept past its lost answer — was never in force (${keptX.b.keptAfterAnswer} kept): not judged`);
  else ok(gateOf(asRelease(keptX.a)) && gateOf(same(keptX.b.map, [1818, 1232])) && keptX.b.fits === 1, `RED CONTROL (B-a52d, r5011 (a)): a press KEPT past its lost answer shapes another client's later relaunch — the window is fitted for it (${keptX.b.map}, one fit) where a second client maps its pane`, keptX);
  const DFnoTake = await import(pathToFileURL(MUTXC.write('src/lib/desktop-app-scale.js', anchored(anchored(dfsrc, '  return age >= 0 && age <= RELAUNCH_PRESS_MS;', '  return false;', 'B-a52d control: a press nothing takes (the door)'), '  if (answer) return true;', '  if (answer) return false;', 'B-a52d control: a press nothing takes (the answer)'), 'a52d-no-take')).href);
  const redNoTake = await pressScene(DFnoTake, ['broadcast', 'connect', 'answer']);
  const PRESS_W = [{ fromId: 'old', nextId: 'new', at: 0 }, { nextId: 'new', now: 1000 }], PRESS_LATE = [{ fromId: 'old', nextId: 'new', at: 0 }, { nextId: 'new', now: 60001 }];
  // the WITNESS (law 1): the scene asked the planted module, and the plant answers otherwise than the module does, on the scene's own input
  if (!(redNoTake.asked > 0 && DFnoTake.relaunchPressTakes(...PRESS_W) === false && DF.relaunchPressTakes(...PRESS_W) === true && DFnoTake.relaunchPressTakes(PRESS_W[0], { ...PRESS_W[1], answer: true }) === false)) skip(`RED CONTROL (B-a52d): its plant — a press nothing takes — was never read (${redNoTake.asked} asks): not judged`);
  else ok(gateOf(same(redNoTake.map, [1634, 1232])) && redNoTake.fits === 0, `RED CONTROL (B-a52d): a press nothing takes plans nothing at either event — the broadcast's follow maps the stale pane (${redNoTake.map}), no fit at all`, redNoTake);
  // RED (r5322, e06b22906's rule): the answer's road under the door's 60 s bound — an answer 61 s after the press gets NO fit at all
  const DFansBound = await import(pathToFileURL(MUTXC.write('src/lib/desktop-app-scale.js', anchored(dfsrc, '  if (answer) return true;', '  void answer;', 'B-a52d control: the answer under the age bound'), 'a52d-answer-bound')).href);
  const redAnsBound = await pressScene(DFansBound, ['answer', 'connect'], { pressAt: 0, now: 61000 });
  const PRESS_ANS = [{ fromId: 'old', nextId: 'new', at: 0 }, { nextId: 'new', now: 61000, answer: true }];
  if (!(redAnsBound.asked > 0 && DFansBound.relaunchPressTakes(...PRESS_ANS) === false && DF.relaunchPressTakes(...PRESS_ANS) === true)) skip(`RED CONTROL (B-a52d, r5322): its plant — the answer under the age bound — was never read (${redAnsBound.asked} asks): not judged`);
  else ok(gateOf(same(redAnsBound.map, [1634, 1232])) && redAnsBound.fits === 0, `RED CONTROL (B-a52d, r5322 — e06b22906's rule): with the answer's road under the 60 s bound, an answer 61 s after the press plans NOTHING — the successor maps at the old pane (${redAnsBound.map}) and is never refit (no fit at all)`, redAnsBound);
  const askedX = await pressScene(DF, ['asked', 'other', 'connect'], { askedKeeps: true });
  if (askedX.heldThroughAsked !== 1) skip('RED CONTROL (B-a52d, r5322): its plant — a press kept open through «app-asked» — was never read: not judged');
  else ok(gateOf(same(askedX.map, [1818, 1232])) && askedX.fits === 1, `RED CONTROL (B-a52d, r5322 — e06b22906's press through «app-asked»): a press kept open while the person decides is fitted for another client's relaunch (${askedX.map}, one fit) where a second client maps its pane`, askedX);
  const DFnoBound = await import(pathToFileURL(MUTXC.write('src/lib/desktop-app-scale.js', anchored(dfsrc, '  return age >= 0 && age <= RELAUNCH_PRESS_MS;', '  return true;', 'B-a52d control: a press with no bound'), 'a52d-no-bound')).href);
  const redNoBound = await pressScene(DFnoBound, ['broadcast', 'connect'], { pressAt: 0, now: 60001 });
  if (!(redNoBound.asked > 0 && DFnoBound.relaunchPressTakes(...PRESS_LATE) === true && DF.relaunchPressTakes(...PRESS_LATE) === false)) skip(`RED CONTROL (B-a52d): its plant — a press with no bound — was never read (${redNoBound.asked} asks): not judged`);
  else ok(gateOf(same(redNoBound.map, [1818, 1232])) && redNoBound.fits === 1, `RED CONTROL (B-a52d): a press with no bound plans a successor met ${60001} ms later (${redNoBound.map}, one fit) — the 60 s bound is what ends it`, redNoBound);
  // r2217 (b) THE MARK GOES AT THE FIRST MAIN WHATEVER THE MODE, and (c) A WATCHING PANE'S HELLO TAKES THE PANE (as at the release);
  // the plan is READ either way (one connect's: never left for a later one)
  const modes = async (Vmod) => {
    let asked = 0; const plan = () => { asked++; return asked === 1 ? { width: 1818, height: 1232 } : null; };
    const mk = () => { const host = new El('div'); const view = Vmod.createXpraView(host, { url: () => 'ws://x/stream', workerUrl: '/w.js', Worker: FakeWorker, decode: async (b) => ({ bitmap: str(b), close() {} }), secure: false, clipboardApi: false, firstPane: plan }); const pane = host.children[0].children[1].children[0]; pane.clientWidth = 1634; pane.clientHeight = 1232; return view; };
    const out = {};
    { // (c) the pane WATCHES at the connect: its hello is the pane
      const view = mk(); view.setMode('watch');
      const n0 = FakeWorker.instances.length; await view.connect();
      const wk = await until(() => FakeWorker.instances.length > n0 && FakeWorker.instances[FakeWorker.instances.length - 1]);
      const h = await until(() => wk.sent('hello')[0]);
      out.watchHello = h && h[1] && h[1].display ? h[1].display.desktop_size : null; out.watchAsked = asked;
      view.dispose();
    }
    asked = 0;
    { // (b) connected ACTIVE with the plan, the pane turned to Watch before the first main; active again, the main replaced
      const view = mk();
      const n0 = FakeWorker.instances.length; await view.connect();
      const wk = await until(() => FakeWorker.instances.length > n0 && FakeWorker.instances[FakeWorker.instances.length - 1]);
      await until(() => wk.sent('hello').length);
      wk.feed(['hello', { 'packet-types': [] }]);
      view.setMode('watch');
      wk.feed(['new-window', 1, 0, 0, 1634, 1232, { title: 'calc' }]);
      view.setMode('active');
      wk.feed(['lost-window', 1]);
      wk.feed(['new-window', 2, 0, 0, 1634, 1232, { title: 'calc' }]);
      const m = await until(() => wk.sent('map-window').find((x) => x[1] === 2));
      out.second = m ? [m[4], m[5]] : null; out.mainAsked = asked;
      view.dispose();
    }
    return out;
  };
  const mo = await modes(V);
  ok(gateOf(same(mo.watchHello, [1634, 1232])) && mo.watchAsked === 1 && gateOf(same(mo.second, [1634, 1232])) && mo.mainAsked === 1, `B-92aa r2217 (b)(c): a WATCHING pane's hello takes the pane (${mo.watchHello}), the plan still read once; the plan's mark goes at the FIRST main whatever the mode — a later main of the same connection maps the pane (${mo.second}), never the old plan`, mo);
  const old = anchored(anchored(vsrc, CONNECT_NOW, "    planned = (typeof firstPane === 'function' && firstPane()) || null; // 76cc2bb77\n    const s = planned || paneSize();", 'B-92aa r2217 control: 76cc2bb77\'s connect'), MAIN_NOW, "if (client && win && mode === 'active') { const s = planned || paneSize(); planned = null; client.resize(s.width, s.height); }", 'B-92aa r2217 control: 76cc2bb77\'s main announce'); // stale-pins: kept — the RED plants 76cc2bb77's own connect and main lines into a copy of today's view
  const mOld = await modes(await import(pathToFileURL(MUTXC.write('src/lib/xpra-view.js', old, 'b92aa-modes')).href));
  ok(gateOf(same(mOld.watchHello, [1818, 1232])) && verdictOf(same(mOld.second, [1818, 1232])), `RED CONTROL (B-92aa r2217, 76cc2bb77's view): the watching pane's hello takes the plan (${mOld.watchHello}) and the replaced main maps the OLD plan (${mOld.second})`, mOld);
  ok(gateOf(/    planned = null; \/\/ B-92aa \(r2217\): the pane moved under a live client/.test(vsrc)) && vsrc.indexOf('    planned = null; // B-92aa (r2217)') > vsrc.indexOf('  const relayout = () => {') && vsrc.indexOf('    planned = null; // B-92aa (r2217)') < vsrc.indexOf('  const ro = typeof ResizeObserver'), 'B-92aa r2217: a pane change under a live client (relayout) drops the plan — the main announce never puts an older plan over it');
}

for (const r of copiesCensus(MUTXC.files, MUTXC.dir, repo, { minCopies: 10 })) ok(verdictOf(r.pass), 'tree: ' + r.name + (r.pass ? '' : ' — ' + r.detail));

console.log(`${fail ? `\n${fail} FAILED (${pass} passed${skipped ? `, ${skipped} SKIPPED` : ''})` : skipped ? `\n${pass} passed, ${skipped} SKIPPED (named above) — not ALL PASS` : `\nALL PASS (${pass})`}`);
process.exit(fail ? 1 : 0);
