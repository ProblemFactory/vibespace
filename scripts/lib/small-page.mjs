// A SMALL PAGE WITHOUT A BROWSER (row B-1c52: the third mode, Chat (interactive)): elements that hold what is put into them, and the page's own modules
// bundled with their neighbours stood in. What a layout does (sizes, scrolling, what covers what) is asked of a real browser: test-interactive-window-chrome.
// Shared by test-interactive-window and test-interactive-box.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const require = createRequire(import.meta.url), esbuild = require('esbuild'), REPO = path.resolve(new URL('../..', import.meta.url).pathname), J = JSON.stringify;

export const ears = new Map(), elementOf = (tag) => {
  const on = new Set(), e = { tagName: String(tag).toUpperCase(), dataset: {}, attrs: {}, children: [], parent: null, _t: '', heard: [], style: { setProperty: (k, v) => { e.style[k] = v; } }, getContext: () => null, setAttribute: (k, v) => { e.attrs[k] = v; },
    classList: { add: (c) => on.add(c), remove: (c) => on.delete(c), contains: (c) => on.has(c), toggle: (c, v) => (v ? on.add(c) : on.delete(c)) }, addEventListener: (type, f, o) => { const x = { type, f }; e.heard.push(x); o?.signal?.addEventListener('abort', () => { e.heard = e.heard.filter((y) => y !== x); }); },
    append: (...l) => { for (const c of l) { if (typeof c === 'string') { e._t += c; continue; } c.parent = e; e.children.push(c); } }, appendChild: (c) => { e.append(c); return c; }, insertBefore: (c, at) => { c.parent = e; const i = e.children.indexOf(at); e.children.splice(i < 0 ? e.children.length : i, 0, c); return c; }, remove: () => { if (e.parent) e.parent.children = e.parent.children.filter((x) => x !== e); e.parent = null; },
    value: '', hidden: false, scrollHeight: 0, tabIndex: 0, contains: (c) => c === e || e.all().includes(c), replaceChildren: (...l) => { for (const c of [...e.children]) c.remove(); e._t = ''; e.append(...l); }, focus: () => { globalThis.__iw.document.activeElement = e; }, scrollIntoView: () => { e.shownAt = true; }, all: () => e.children.flatMap((c) => [c, ...c.all()]), querySelector: (s) => e.all().find((c) => c.classList.contains(s.slice(1))) || null, say: (type, x = {}) => { let kept = false; for (const h of [...e.heard]) if (h.type === type) h.f({ ...x, preventDefault() { kept = true; } }); return kept; } };
  Object.defineProperties(e, { className: { get: () => [...on].join(' '), set: (v) => { on.clear(); for (const c of String(v).split(' ')) if (c) on.add(c); } }, firstChild: { get: () => e.children[0] || null }, parentNode: { get: () => e.parent }, isConnected: { get: () => !!e.parent },
    textContent: { get: () => e._t + e.children.map((c) => c.textContent).join(''), set: (v) => { e._t = String(v); e.children = []; } } }); return e;
};
globalThis.__iw = { toasts: [], screens: [], opened: [], timers: [], document: { visibilityState: 'visible', hasFocus: () => true, createElement: elementOf, addEventListener: (type, f, o) => { const l = ears.get(type) || new Set(); ears.set(type, l); l.add(f); o?.signal?.addEventListener('abort', () => l.delete(f)); } } };
export const see = (state) => { globalThis.__iw.document.visibilityState = state; for (const f of [...(ears.get('visibilitychange') || [])]) f(); };
let made = 0;
/** the maker of modules of the page: `dir` = where the bundles go, `given` = what a neighbour that is stood in exports, by its name.
 *  → pageModule(rel, text, real): `rel` with this text, bundled; `real` = the neighbours that are not stood in, path → text → its exports */
export const pageOf = (dir, given) => async function pageModule(rel, text, real = {}) {
  const wants = new Map(); for (const code of [text, ...Object.values(real)]) for (const m of code.matchAll(/^import\s*(?:(\w+)\s*,?\s*)?(?:\{([^}]*)\})?\s*from\s*'([^']+)';/gm)) { const set = wants.get(m[3]) || new Set(); wants.set(m[3], set); if (m[1]) set.add('default'); for (const n of (m[2] || '').split(',').map((x) => x.trim().split(/\s+as\s+/)[0]).filter(Boolean)) set.add(n); }
  const stub = (p) => [...(wants.get(p) || [])].map((n) => (n === 'default' ? 'export default null;' : given[n] || `export const ${n} = /^[A-Z][A-Z_0-9]+$/.test(${J(n)}) ? {} : function () { return null; };`)).join('\n') || 'export {};';
  const r = await esbuild.build({ stdin: { contents: text, resolveDir: path.join(REPO, 'src/lib'), sourcefile: path.basename(rel), loader: 'js' }, bundle: true, write: false, format: 'esm', platform: 'neutral', logLevel: 'silent', banner: { js: 'const document = globalThis.__iw.document, location = { protocol: "http:", host: "made" }, localStorage = { getItem: () => null, setItem() { } }, requestAnimationFrame = (f) => f(), ResizeObserver = class { constructor() { this.on = []; } observe(e) { this.on.push(e); (globalThis.__iw.watched ||= new Set()).add(e); } disconnect() { for (const e of this.on) globalThis.__iw.watched.delete(e); } }, fetch = async () => ({ json: async () => ({ fonts: [] }) });' },
    plugins: [{ name: 'page', setup(b) { b.onResolve({ filter: /.*/ }, (a) => ({ path: a.path, namespace: 'page' })); b.onLoad({ filter: /.*/, namespace: 'page' }, (a) => ({ contents: real[a.path] || stub(a.path), loader: 'js' })); } }] });
  const f = path.join(dir, `page-${++made}.mjs`); fs.writeFileSync(f, r.outputFiles[0].text); return import(pathToFileURL(f).href);
};
