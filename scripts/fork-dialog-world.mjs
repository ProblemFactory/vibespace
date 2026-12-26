// fork-dialog-world.mjs — THE ONE WORLD of the Fork dialog's two suites (the ten-second rule of a fast row; lane bl-accounts): test-fork-dialog (what it says of the mode, the message it is cut at, its closing) and test-fork-dialog-pays (who pays) import it.
// Every line below is section ⑫ of test-fork-keeps's own setup, moved word for word: the REAL dialog (src/lib/fork-dialog.js, bundled as it stands, or a copy) over a stand-in document, the page's own fork functions over the dialog file under test, the hub's own answers.
// NOT a test-*.mjs on purpose: the tier census would demand a tier.
import { anchored, scratchDir } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { REPO, J, tick, loadLifecycle } from './layout-dup-world.mjs';
import { read, W, OPS, PAGESRC, INST, CID, world } from './stated-picks-world.mjs';
import { START, pageOf, srcInfo, sourceOf, paying } from './fork-world.mjs';
import esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
export const USRC = read('src/lib/utils.js'), at0 = USRC.indexOf('export function pressSays('), SAYS = USRC.slice(at0, USRC.indexOf('\n}\n', at0) + 3);   // the real one: a button that says why
export const LIB = path.join(REPO, 'src/lib'), STUB = { './i18n.js': 'export const t = (k, p = {}) => String(k).replace(/\\{(\\w+)\\}/g, (m, x) => (x in p ? String(p[x]) : m));', './stopped-why.js': 'export const i18nParams = (i) => (i && i.params) || {};',
  './utils.js': 'export const showToast = (...a) => { (globalThis.__toasts ||= []).push(a); }; export const stripCwdHostLabel = (c) => c;\n' + SAYS, './chat-enter-keys.js': "export const enterSubmits = (e) => e.key === 'Enter';" };
export const load = async (src, tag) => { const r = await esbuild.build({ stdin: { contents: src, resolveDir: LIB, sourcefile: 'fork-dialog.js', loader: 'js' }, bundle: true, write: false, format: 'esm', platform: 'neutral', logLevel: 'silent',
  plugins: [{ name: 'stubs', setup(b) { b.onResolve({ filter: /^\.\// }, (a) => (STUB[a.path] ? { path: a.path, namespace: 'stub' } : null)); b.onLoad({ filter: /.*/, namespace: 'stub' }, (a) => ({ contents: STUB[a.path], loader: 'js' })); } }] });
  const f = path.join(scratchDir('fork-dialog'), tag + '.mjs'); fs.writeFileSync(f, r.outputFiles[0].text); return import(pathToFileURL(f).href); };
export const DSRC = read('src/lib/fork-dialog.js'), D = await load(DSRC, 'real'), HASTY = await load(anchored(DSRC, 'const { v, on } = await askHub(app, info);', 'const v = { ok: true }, on = info;', 'closes before it asks'), 'hasty');
// the page's own functions over the dialog file UNDER TEST: the module that is pressed is the one that opened it (the page's bundle holds a copy of its own, which a `life` scene keeps)
export const DOORS = ['showForkStart', 'forkAgainDoor', 'sayForkInTerminal', 'keptForkWords'], pageOver = await loadLifecycle(anchored(PAGESRC, `import { ${DOORS.join(', ')} } from './fork-dialog.js';`, `const { ${DOORS.join(', ')} } = Object.fromEntries(${J(DOORS)}.map((k) => [k, (...a) => globalThis.__forkDialog[k](...a)]));`, 'the dialog under test'), { real: ['./fork-groups.js', '../conversation-spec.js'] });
export const cls = (...on) => { const s = new Set(on); return { contains: (c) => s.has(c), add: (c) => s.add(c), remove: (c) => s.delete(c), toggle: (c, want = !s.has(c)) => { if (want) s.add(c); else s.delete(c); return want; } }; };
export const mk = (...on) => { const heard = {}, x = { value: '', textContent: '', disabled: false, style: {}, classList: cls(...on), on: {}, kids: [], focus() { }, setAttribute() { }, appendChild(k) { x.kids.push(k); return k; }, click() { if (!x.disabled) (x.onclick || x.on.click)?.({}); },
  addEventListener(k, f, o) { const l = (heard[k] ||= []); if (o && o.capture) l.unshift(f); else l.push(f); x.on[k] = (e = {}) => { let stop = false; const ev = { ...e, preventDefault() { }, stopImmediatePropagation() { stop = true; } }; for (const h of l) { if (stop) return; h(ev); } }; } }; return x; };
export const scene = async (kept, { held = () => false, answer = true, mod = D, inst = INST, life = null, info = {}, pay = null, hosts = null, hub = START, late = 0 } = {}) => {   // `life` = the page's real functions, its real create among them, and a hub that answers when it is told to · `late` = that many ms before the hub takes a question up
  const w = world(), SRC = CID(), key = 'claude:' + SRC; if (kept) w.R.savePicks([{ key, config: kept }]);
  const E = { 'dialog-fork': mk('hidden'), 'fork-title': mk(), 'fork-first-message': mk(), 'btn-fork-send': mk(), 'fork-starts-in': mk('hidden'), 'fork-account': mk('hidden'), 'fork-press-says': mk(), 'fork-hint-general': mk(), 'fork-hint-at': mk(), 'fork-hint-above': mk('hidden') }, doc = globalThis.document, was = { g: doc.getElementById, c: doc.createElement };
  doc.getElementById = (id) => E[id] || null; if (!life) doc.createElement = () => mk();
  globalThis.__forkDialog = mod; const P = pageOf(w, inst, life || pageOver), app = P.app, asks = [], opened = [], frames = []; let out = 0;
  OPS.provide({ userState: () => { if (held()) throw Object.assign(new Error('held'), { code: 'store_unread' }); return w.state(); } });
  const src = pay ? (paying(app, { list: pay.list, page: pay.page }), sourceOf(w, SRC, pay)) : null;   // `pay` = who pays the source (sourceOf), over that list of the page's (`page` = its functions)
  Object.assign(app, { _showDialog: (id) => E[id].classList.remove('hidden'), hideDialogs: () => E['dialog-fork'].classList.add('hidden') });
  if (life) { class L { } life(L); app.createSession = L.prototype.createSession.bind(app); app._wireTerminalWindow = () => { }; } else app.createSession = (a) => { opened.push(a); };   // (as the page's: it returns nothing)
  app.ws.request = (m, fn, o = {}) => { if (m.type === 'create') { const wins = [...app.wm.windows.values()]; frames.push({ m, say: (x) => fn({ reqId: m.reqId, ...x }), win: wins[wins.length - 1] }); return () => { }; } asks.push(m); const ans = typeof answer === 'function' ? answer() : answer; if (ans === true) { const take = () => Promise.resolve(hub.answer({ send: (t) => fn(JSON.parse(t)) }, JSON.parse(J(m)), { activeSessions: w.active, adapterRegistry: W.registry, hosts, accounts: pay ? W.accounts : null })).finally(() => { out -= 1; }); out += 1; if (late) setTimeout(take, late); else take(); } else if (!ans) setTimeout(() => o.onTimeout?.(), 0); return () => { }; };
  mod.wireForkDialog(app);
  // the scene rests when no question is out that the hub took up (its answer reads records from the disk, so 20 ms were too few on a slow machine, once: a press then stood before the opening's answer), and 20 ms more for what the page does with it; one it never answers is not waited for
  const rest = async () => { for (const end = Date.now() + 10000; out && Date.now() < end;) await tick(5); await tick(20); }, type = (s) => { E['fork-first-message'].value = s; E['fork-first-message'].on.input(); };
  return { E, app, src, asks, opened, frames, rest, type, info: srcInfo(SRC, info), line: () => E['fork-starts-in'].textContent, pays: () => E['fork-account'].textContent, paysRed: () => E['fork-account'].classList.contains('dialog-error'), why: () => E['fork-press-says'].textContent, shut: () => E['dialog-fork'].classList.contains('hidden'), red: () => E['fork-starts-in'].classList.contains('dialog-error'), end: () => { doc.getElementById = was.g; doc.createElement = was.c; } };
};
