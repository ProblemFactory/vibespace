// page-dom.mjs — A SMALL DOCUMENT FOR THE SUITES THAT DRIVE «Manage agents» IN PROCESS (row B-6631): the real renderers of src/lib write real markup into it and read it back, where each suite had a stand-in of its
// own that answered two calls and broke at the third. It parses the markup, keeps the tree, answers the selectors that the page uses (tag, #id, .class, [attr], :not(), «>», «+», «~», a space, commas) and
// carries events up the tree. It lays nothing out: every size is 0; what a width does is asked of a real browser (test-account-lines-chrome).
//   installPageDom() → { document, el(html), restore }      the globals the page's modules name: document, window, CSS, Event, KeyboardEvent, Node, requestAnimationFrame
//   pageCtx({ … })                                          the ONE stand-in of what drawPrograms hands a roster (src/lib/manage-agents.js `base`)
//   rowSigns(Cards, { a, words, note })                      one row of the page by the REAL template and what it shows of its words: its signs, in their order (src/lib/program-cards.js rowHtml, drawProgramFacts)
const VOID = new Set(['br', 'hr', 'img', 'input', 'meta', 'link', 'path', 'rect', 'circle', 'line', 'polyline', 'polygon', 'ellipse', 'wbr', 'use']);
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const plain = (s) => String(s).replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e) => (e[0] === '#' ? String.fromCodePoint(e[1] === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : ENT[e] ?? m));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'), escA = (s) => esc(s).replace(/"/g, '&quot;');
const camel = (s) => s.replace(/-(\w)/g, (_, c) => c.toUpperCase()), dash = (s) => s.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());

class Txt { constructor(v) { this.nodeType = 3; this.nodeName = '#text'; this.data = String(v); this.parentNode = null; } get textContent() { return this.data; } set textContent(v) { this.data = String(v); } get outerHTML() { return esc(this.data); } remove() { this.parentNode?.removeChild(this); } get isConnected() { return !!this.parentNode?.isConnected; } }
/** one compound («button.on[data-x="1"]:not(.y)») → a test of one element */
// scope-census: installs document
function compound(src) {
  const tests = []; let s = src;
  while (s) {
    let m;
    if ((m = /^\*/.exec(s))) { /* any */ }
    else if ((m = /^:not\(((?:[^()]|\([^()]*\))*)\)/.exec(s))) { const not = m[1].split(',').map((x) => compound(x.trim())); tests.push((e) => !not.some((f) => f(e))); }
    else if ((m = /^:is\(((?:[^()]|\([^()]*\))*)\)/.exec(s))) { const any = m[1].split(',').map((x) => compound(x.trim())); tests.push((e) => any.some((f) => f(e))); }
    else if ((m = /^:has\(((?:[^()]|\([^()]*\))*)\)/.exec(s))) { const inner = m[1]; tests.push((e) => !!e.querySelector(inner)); }
    else if ((m = /^:first-child/.exec(s))) tests.push((e) => e.parentNode?.children[0] === e);
    else if ((m = /^:last-child/.exec(s))) tests.push((e) => e.parentNode?.children.at(-1) === e);
    else if ((m = /^:(hover|focus|focus-within|active)/.exec(s))) tests.push(() => false);
    else if ((m = /^#([\w-]+)/.exec(s))) { const v = m[1]; tests.push((e) => e.id === v); }
    else if ((m = /^\.((?:\\.|[\w-])+)/.exec(s))) { const v = m[1].replace(/\\/g, ''); tests.push((e) => e.classList.contains(v)); }
    else if ((m = /^\[([\w:-]+)(?:([~^$*|]?)=(?:"((?:\\.|[^"\\])*)"|'([^']*)'|([^\]]*)))?\]/.exec(s))) {
      const [, name, op, q1, q2, q3] = m, want = q1 !== undefined ? q1.replace(/\\(.)/g, '$1') : q2 !== undefined ? q2 : q3;
      tests.push((e) => { const has = e.getAttribute(name); if (has === null) return false; if (want === undefined) return true; return op === '^' ? has.startsWith(want) : op === '$' ? has.endsWith(want) : op === '*' ? has.includes(want) : op === '~' ? has.split(/\s+/).includes(want) : has === want; });
    } else if ((m = /^[\w-]+/.exec(s))) { const v = m[0].toLowerCase(); tests.push((e) => e.localName === v); }
    else throw new Error(`page-dom: this selector is not known: ${src} (at «${s}»)`);
    s = s.slice(m[0].length);
  }
  return (e) => tests.every((f) => f(e));
}
/** «a b > c + d, e» → the tests, the last first */
const chains = new Map();
function chainsOf(sel) {
  if (chains.has(sel)) return chains.get(sel);
  const parts = []; let depth = 0, cur = '';
  for (const c of sel) { if (c === '(' || c === '[') depth++; if (c === ')' || c === ']') depth--; if (c === ',' && !depth) { parts.push(cur); cur = ''; } else cur += c; }
  parts.push(cur);
  const out = parts.map((p) => { const steps = []; let s = p.trim(), comb = ' '; if (/^[>+~]/.test(s)) { comb = s[0]; s = s.slice(1).trim(); } while (s) { let d = 0, q = '', i = 0; for (; i < s.length; i++) { const c = s[i]; if (q) { if (c === q) q = ''; continue; } if (c === '"' || c === "'") { q = c; continue; } if (c === '(' || c === '[') d++; if (c === ')' || c === ']') d--; if (!d && /[\s>+~]/.test(c)) break; } const one = s.slice(0, i); steps.push({ comb, test: one === ':scope' ? 'scope' : compound(one) }); const m = /^\s*([>+~])?\s*/.exec(s.slice(i)); comb = m[1] || ' '; s = s.slice(i + m[0].length); } return steps; });
  chains.set(sel, out); return out;
}
function fits(e, steps, i, scope) {
  const s = steps[i], me = s.test === 'scope' ? e === scope : s.test(e); if (!me) return false; if (i === 0) { if (s.comb === '>') return e.parentNode === scope; return true; }
  const up = steps[i].comb;
  if (up === '>') return !!e.parentNode && e.parentNode.nodeType === 1 && fits(e.parentNode, steps, i - 1, scope);
  if (up === ' ') { for (let p = e.parentNode; p && p.nodeType === 1; p = p.parentNode) if (fits(p, steps, i - 1, scope)) return true; return false; }
  const sib = e.parentNode ? e.parentNode.children : [], at = sib.indexOf(e);
  return up === '+' ? at > 0 && fits(sib[at - 1], steps, i - 1, scope) : sib.slice(0, at).some((x) => fits(x, steps, i - 1, scope));
}
const matchesOf = (e, sel, scope = null) => chainsOf(sel).some((steps) => fits(e, steps, steps.length - 1, scope));

export class El {
  constructor(tag) { this.nodeType = 1; this.localName = String(tag).toLowerCase(); this.tagName = this.localName.toUpperCase(); this.nodeName = this.tagName; this.childNodes = []; this.parentNode = null; this._a = new Map(); this._on = {}; this.scrollTop = 0; this.disabled = false; this.value = ''; this.checked = false;
    const me = this;
    this.dataset = new Proxy({}, { get: (_, k) => (typeof k === 'string' ? me.getAttribute('data-' + dash(k)) ?? undefined : undefined), set: (_, k, v) => { me.setAttribute('data-' + dash(k), v); return true; }, has: (_, k) => typeof k === 'string' && me._a.has('data-' + dash(k)), deleteProperty: (_, k) => { me._a.delete('data-' + dash(k)); return true; }, ownKeys: () => [...me._a.keys()].filter((k) => k.startsWith('data-')).map((k) => camel(k.slice(5))), getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) });
    const css = () => Object.fromEntries(String(me._a.get('style') || '').split(';').map((x) => { const i = x.indexOf(':'); return i < 0 ? ['', ''] : [x.slice(0, i).trim(), x.slice(i + 1).trim()]; }).filter(([k]) => k)), put = (o) => { const s = Object.entries(o).filter(([, v]) => v !== '').map(([k, v]) => `${k}: ${v}`).join('; '); if (s) me._a.set('style', s); else me._a.delete('style'); };
    this.style = new Proxy({}, { get: (_, k) => k === 'setProperty' ? (n, v) => put({ ...css(), [n]: String(v) }) : k === 'removeProperty' ? (n) => put({ ...css(), [n]: '' }) : k === 'getPropertyValue' ? (n) => css()[n] || '' : k === 'cssText' ? me._a.get('style') || '' : typeof k === 'string' ? css()[dash(k)] || '' : undefined, set: (_, k, v) => { if (k === 'cssText') { put({}); me._a.set('style', String(v)); } else put({ ...css(), [dash(k)]: v === null || v === undefined ? '' : String(v) }); return true; } });
    const cls = () => String(me._a.get('class') || '').split(/\s+/).filter(Boolean), putC = (l) => { if (l.length) me._a.set('class', l.join(' ')); else me._a.delete('class'); };
    this.classList = { contains: (c) => cls().includes(c), add: (...c) => putC([...new Set([...cls(), ...c])]), remove: (...c) => putC(cls().filter((x) => !c.includes(x))), toggle: (c, on) => { const want = on === undefined ? !cls().includes(c) : !!on; putC(want ? [...new Set([...cls(), c])] : cls().filter((x) => x !== c)); return want; }, replace: (a, b) => putC(cls().map((x) => (x === a ? b : x))), [Symbol.iterator]: () => cls()[Symbol.iterator](), get length() { return cls().length; } };
  }
  get className() { return this._a.get('class') || ''; } set className(v) { this._a.set('class', String(v)); }
  get id() { return this._a.get('id') || ''; } set id(v) { this._a.set('id', String(v)); }
  get title() { return this._a.get('title') || ''; } set title(v) { this._a.set('title', String(v)); }
  get type() { return this._a.get('type') || ''; } set type(v) { this._a.set('type', String(v)); }
  get hidden() { return this._a.has('hidden'); } set hidden(v) { if (v) this._a.set('hidden', ''); else this._a.delete('hidden'); }
  get tabIndex() { return Number(this._a.get('tabindex') ?? -1); } set tabIndex(v) { this._a.set('tabindex', String(v)); }
  getAttribute(k) { return this._a.has(k) ? this._a.get(k) : null; } setAttribute(k, v) { this._a.set(k, String(v)); } hasAttribute(k) { return this._a.has(k); } removeAttribute(k) { this._a.delete(k); } toggleAttribute(k, on) { const w = on === undefined ? !this._a.has(k) : !!on; if (w) this._a.set(k, ''); else this._a.delete(k); return w; }
  get attributes() { return [...this._a].map(([name, value]) => ({ name, value })); }
  get children() { return this.childNodes.filter((n) => n.nodeType === 1); } get firstElementChild() { return this.children[0] || null; } get lastElementChild() { return this.children.at(-1) || null; } get childElementCount() { return this.children.length; }
  get firstChild() { return this.childNodes[0] || null; } get lastChild() { return this.childNodes.at(-1) || null; }
  get parentElement() { return this.parentNode && this.parentNode.nodeType === 1 ? this.parentNode : null; }
  get nextElementSibling() { const s = this.parentNode ? this.parentNode.children : []; return s[s.indexOf(this) + 1] || null; } get previousElementSibling() { const s = this.parentNode ? this.parentNode.children : []; return s[s.indexOf(this) - 1] || null; }
  get nextSibling() { const s = this.parentNode ? this.parentNode.childNodes : []; return s[s.indexOf(this) + 1] || null; }
  get isConnected() { for (let n = this; n; n = n.parentNode) if (n._root) return true; return false; }
  _put(nodes, at) { const all = nodes.flatMap((n) => (n && n.nodeType === 11 ? [...n.childNodes] : [n && n.nodeType ? n : new Txt(n)])); for (const n of all) n.parentNode?.removeChild(n); const i = at === null ? this.childNodes.length : this.childNodes.indexOf(at); this.childNodes.splice(i, 0, ...all); for (const n of all) n.parentNode = this; }
  append(...n) { this._put(n, null); } prepend(...n) { this._put(n, this.childNodes[0] || null); } appendChild(n) { this._put([n], null); return n; } insertBefore(n, ref) { this._put([n], ref || null); return n; }
  before(...n) { this.parentNode?._put(n, this); } after(...n) { this.parentNode?._put(n, this.nextSibling); } removeChild(n) { const i = this.childNodes.indexOf(n); if (i >= 0) this.childNodes.splice(i, 1); n.parentNode = null; return n; } remove() { this.parentNode?.removeChild(this); }
  replaceWith(...n) { const p = this.parentNode, next = this.nextSibling; this.remove(); p?._put(n, next); } replaceChildren(...n) { for (const c of [...this.childNodes]) c.parentNode = null; this.childNodes = []; this._put(n, null); }
  cloneNode(deep = false) { const e = new El(this.localName); for (const [k, v] of this._a) e._a.set(k, v); if (deep) e.replaceChildren(...this.childNodes.map((n) => (n.nodeType === 1 ? n.cloneNode(true) : new Txt(n.textContent)))); return e; }
  insertAdjacentHTML(where, html) { const n = parse(html); if (where === 'beforeend') this.append(...n); else if (where === 'afterbegin') this.prepend(...n); else if (where === 'beforebegin') this.before(...n); else this.after(...n); } insertAdjacentElement(where, e) { if (where === 'beforeend') this.append(e); else if (where === 'afterbegin') this.prepend(e); else if (where === 'beforebegin') this.before(e); else this.after(e); return e; }
  get innerHTML() { return this.childNodes.map((n) => n.outerHTML).join(''); } set innerHTML(v) { this.replaceChildren(...parse(v)); }
  get outerHTML() { const a = [...this._a].map(([k, v]) => ` ${k}="${escA(v)}"`).join(''); return VOID.has(this.localName) && !this.childNodes.length ? `<${this.localName}${a}>` : `<${this.localName}${a}>${this.innerHTML}</${this.localName}>`; }
  get textContent() { return this.childNodes.map((n) => n.textContent).join(''); } set textContent(v) { this.replaceChildren(...(v === null || v === '' ? [] : [new Txt(v)])); } get innerText() { return this.textContent; }
  matches(s) { return matchesOf(this, s); } closest(s) { for (let n = this; n && n.nodeType === 1; n = n.parentNode) if (matchesOf(n, s)) return n; return null; } contains(n) { for (let x = n; x; x = x.parentNode) if (x === this) return true; return false; }
  _walk(f) { for (const c of this.children) { if (f(c) === false) return false; if (c._walk(f) === false) return false; } return true; }
  querySelectorAll(s) { const out = []; chainsOf(s); this._walk((e) => { if (matchesOf(e, s, this)) out.push(e); }); return out; } querySelector(s) { let hit = null; chainsOf(s); this._walk((e) => { if (matchesOf(e, s, this)) { hit = e; return false; } return true; }); return hit; }
  getElementsByClassName(c) { return this.querySelectorAll('.' + c); }
  addEventListener(k, f, o) { (this._on[k] ||= []).push({ f, cap: o === true || !!(o && o.capture), once: !!(o && o.once) }); o?.signal?.addEventListener?.('abort', () => this.removeEventListener(k, f)); } removeEventListener(k, f) { this._on[k] = (this._on[k] || []).filter((x) => x.f !== f); }
  dispatchEvent(e) { e.target ||= this; const path = []; for (let n = this; n; n = n.parentNode) path.push(n); const call = (n, cap) => { if (e._stop) return; e.currentTarget = n; for (const l of [...(n._on?.[e.type] || [])]) if (l.cap === cap) { if (l.once) n.removeEventListener(e.type, l.f); l.f.call(n, e); if (e._now) return; } if (!cap && typeof n['on' + e.type] === 'function') n['on' + e.type](e); }; for (const n of [...path].reverse()) call(n, true); for (const n of e.bubbles === false ? path.slice(0, 1) : path) call(n, false); return !e.defaultPrevented; }
  click() { this.dispatchEvent(new Ev('click', { bubbles: true })); } focus() { const d = docOf(this); if (d) d.activeElement = this; } blur() { const d = docOf(this); if (d && d.activeElement === this) d.activeElement = d.body; }
  getBoundingClientRect() { return { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0, x: 0, y: 0 }; } scrollIntoView() { } animate() { return { cancel() { }, finished: Promise.resolve() }; } setSelectionRange() { } select() { }
}
for (const k of ['offsetWidth', 'offsetHeight', 'offsetTop', 'offsetLeft', 'clientWidth', 'clientHeight', 'scrollHeight', 'scrollWidth']) Object.defineProperty(El.prototype, k, { get: () => 0, configurable: true });
const docOf = (n) => { for (let x = n; x; x = x.parentNode) if (x._root) return x._root; return null; };
class Frag extends El { constructor() { super('#fragment'); this.nodeType = 11; } }
export class Ev { constructor(type, o = {}) { this.type = type; Object.assign(this, { bubbles: true }, o); this.defaultPrevented = false; } preventDefault() { this.defaultPrevented = true; } stopPropagation() { this._stop = true; } stopImmediatePropagation() { this._stop = true; this._now = true; } composedPath() { const p = []; for (let n = this.target; n; n = n.parentNode) p.push(n); return p; } }
/** markup → nodes. What the page writes, and nothing cleverer: an end tag that closes nothing is an error, so a row whose markup is broken is heard here */
export function parse(html) {
  const root = new Frag(), stack = [root], re = /<!--[\s\S]*?-->|<\/([\w-]+)\s*>|<([\w-]+)((?:\s+[\w:@.-]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'>]+))?)*)\s*(\/?)>|([^<]+|<)/g; let m;
  while ((m = re.exec(String(html)))) {
    const top = stack.at(-1);
    if (m[1]) { const i = stack.map((x) => x.localName).lastIndexOf(m[1].toLowerCase()); if (i < 1) { if (!VOID.has(m[1].toLowerCase())) throw new Error(`page-dom: </${m[1]}> closes nothing in ${String(html).slice(Math.max(0, m.index - 160), m.index + 20)}`); } else stack.length = i; }
    else if (m[2]) { const e = new El(m[2]); for (const a of m[3].matchAll(/([\w:@.-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g)) e._a.set(a[1], plain(a[2] ?? a[3] ?? a[4] ?? '')); if (e._a.has('disabled')) e.disabled = true; if (e._a.has('value')) e.value = e._a.get('value'); if (e._a.has('checked')) e.checked = true; top.appendChild(e); if (!m[4] && !VOID.has(e.localName)) stack.push(e); }
    else if (m[5]) top.appendChild(new Txt(plain(m[5])));
  }
  return [...root.childNodes];
}
/** a document of its own (`_root` marks what stands on the page) */
export function makeDocument() {
  const html = new El('html'), body = new El('body'), head = new El('head'), doc = new El('#document'); doc.nodeType = 9; doc._root = doc; doc.append(html); html.append(head, body);
  Object.assign(doc, { documentElement: html, body, head, activeElement: body, hidden: false, visibilityState: 'visible', createElement: (t) => new El(t), createElementNS: (_, t) => new El(t), createDocumentFragment: () => new Frag(), createTextNode: (x) => new Txt(x), getElementById: (id) => doc.querySelector('#' + id), elementFromPoint: () => null });
  return doc;
}
/** the globals that the page's modules name. → { document, el(html): the first element of this markup, restore() } */
export function installPageDom() {
  const doc = makeDocument(), onWin = new El('#window'), names = { document: doc, window: globalThis, innerWidth: 1280, innerHeight: 800, addEventListener: (...x) => onWin.addEventListener(...x), removeEventListener: (...x) => onWin.removeEventListener(...x), matchMedia: () => ({ matches: false, addEventListener() { }, removeEventListener() { } }), Node: El, Element: El, HTMLElement: El, Event: Ev, CustomEvent: Ev, KeyboardEvent: Ev, MouseEvent: Ev, PointerEvent: Ev, CSS: { escape: (s) => String(s).replace(/["\\]/g, '\\$&') }, requestAnimationFrame: (f) => setTimeout(() => f(Date.now()), 0), cancelAnimationFrame: (h) => clearTimeout(h),
    getComputedStyle: (e) => e.style, ResizeObserver: class { observe() { } unobserve() { } disconnect() { } }, IntersectionObserver: class { observe() { } unobserve() { } disconnect() { } }, MutationObserver: class { observe() { } disconnect() { } } };
  const was = Object.fromEntries(Object.keys(names).map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)]));
  for (const [k, v] of Object.entries(names)) Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });
  return { document: doc, el: (h) => parse(h).find((n) => n.nodeType === 1), restore() { for (const [k, d] of Object.entries(was)) { if (d) Object.defineProperty(globalThis, k, d); else delete globalThis[k]; } } };
}
/** WHAT drawPrograms HANDS A ROSTER (src/lib/manage-agents.js `base` and the program's own words), for one that is driven by itself. `facts`: machine id ('' = the hub) → { status, accounts }; `hosts`: the other machines */
export function pageCtx({ key, body = null, facts = {}, hosts = [], chosen = null, ...o } = {}) {
  const hub = { id: '', name: 'hub', home: true, up: true }, machines = [hub, ...hosts.map((h) => ({ up: true, ...h }))], one = chosen === null ? (machines.length === 1 ? hub : null) : machines.find((m) => m.id === chosen), many = machines.length > 1, adds = [];
  const at = body || document.createElement('div'); if (!at.isConnected) document.body.append(at);
  const factsOf = (m) => { const f = facts[m.id] || {}; return { ...f, status: f.status || (m.home ? o.st : {}) || {} }; };
  return { key, body: at, machines, many, chosen: chosen !== null && many ? one : null, view: one ? [one] : machines, home: hub, factsOf, backends: [], selectedHost: one && !one.home ? one.id : null, hostLabel: one && !one.home ? one.name : null, hostTransport: one ? one.transport : null, done() { }, run() { }, runOn() { }, refresh() { }, st: {}, stale: () => false,
    racct: one && !one.home ? (facts[one.id] || {}).accounts || null : null, once: {}, programs: [], order: { at: Date.now(), views: {} }, head: { add: (x) => adds.push(x) }, adds, ...o };
}
/** what the ONE «add» of a program offers there: the label of its one way, or the lines of the menu that its press opens; [] where it has none. `press`: the line to press then */
export function addOffers(ctx, press = null) {
  const add = ctx.adds[0]; if (!add) return []; const at = document.body.children.length; add.open({ left: 0, right: 0, bottom: 0, top: 0 });
  const menu = document.body.children.slice(at).find((x) => x.matches('.context-menu')), lines = menu ? menu.querySelectorAll('.context-menu-item') : []; if (press) lines.find((x) => x.textContent.trim() === press)?.click(); const out = menu ? lines.map((x) => x.textContent.trim()) : [add.tip]; menu?.remove(); return out;
}
/** WHAT ONE ROW SHOWS OF ITS WORDS → [{ f, said, tip, tone }], its signs in their order, and `el`, the row. `Cards`: the module (src/lib/program-cards.js, or a patched copy); `words`: the chips that the roster hands the row; `a`: its account */
export function rowSigns(Cards, { a = {}, words = '', note = '' } = {}) {
  const root = document.createElement('div'); document.body.append(root); root.innerHTML = `<div class="prog-card" data-program="claude"><div class="prog-head"><span class="prog-can"></span></div><div class="acct-list">${Cards.rowHtml({ id: a.id || 's1', icon: '', name: a.name || 'A', note, words })}</div></div>`;
  const el = root.querySelector('.acct-key-row'); el.__facts = { a: { id: 's1', type: 'subscription', ...a } }; Cards.drawProgramFacts({ _accounts: { accounts: [] } }, { unread: () => false, held: () => null, root }); root.remove();
  return Object.assign(el.querySelectorAll('.acct-flags .acct-flag').map((x) => ({ f: x.dataset.f, said: x.textContent.trim(), tip: x.title, tone: (/\bis-(warn|bad)\b/.exec(x.className) || [])[1] || '' })), { el });
}
