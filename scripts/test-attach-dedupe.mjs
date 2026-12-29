#!/usr/bin/env node
// ONE ATTACH PER DOUBLE-CLICK (B-0cc8, lane pages-chip-groups). A double-click on a sidebar row whose conversation is not
// open called the ONE door (src/lib/session-lifecycle.js attachSession) twice: two windows, two `attach` frames, the
// second a wasted rebuild + a second answer. Now the door asks ws `_attachInFlight` (set at send, cleared at the
// `attached` / `error` answer, 15 s): an attach of that session still in flight whose window is open ⇒ the second call
// raises that window and sends NOTHING. The REAL module through esbuild (its app-level imports stubbed), a fake ws + wm:
//   ① two calls within 15 s ⇒ ONE attach frame, ONE window; the second raised the first's window
//   ② after the answer (`attached` clears the in-flight entry) and the window closed, a new call sends again; an entry
//     older than 15 s no longer holds a call back
//   ③ a session whose window already exists ⇒ focus, no frame (as before)
//   ④ CONTROL — a copy without the guard sends TWO frames (① can fail)
//   ⑤ row B-1309 step A: the first answer is THIS door's (the view's own handler never hears it) — what a live window has drawn of a
//     paired machine's copy is noted here, or its session's end begins no ask and tells the hub nothing. A window made with its
//     conversation (a resume) gets no such answer: the word comes with the history the page asks for itself
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { scratchDir, anchored } from './scratch.mjs';
import { verdictOf } from './lib/check.mjs';
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LIB = path.join(REPO, 'src/lib');
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e !== undefined ? '\n    ' + JSON.stringify(e) : '')); } };
const esbuild = (await import(pathToFileURL(path.join(REPO, 'node_modules/esbuild/lib/main.js')).href)).default;
const SRC = fs.readFileSync(path.join(LIB, 'session-lifecycle.js'), 'utf8');

// every relative import of the module → a stub exporting the names it imports (functions that do nothing; B-c87d: the late-focus door's
// stand-in takes the keys — the door's own gate is test-late-focus)
function stubsFor(src) {
  const map = {};
  for (const m of src.matchAll(/^import\s*\{([^}]*)\}\s*from\s*'([^']+)';/gm)) {
    const names = m[1].split(',').map((s) => s.trim().split(/\s+as\s+/)[0]).filter(Boolean);
    (map[m[2]] = map[m[2]] || new Set());
    for (const n of names) map[m[2]].add(n);
  }
  const out = {};
  for (const [p, names] of Object.entries(map)) out[p] = [...names].map((n) => n === 't' ? 'export const t = (s) => s;' : n === 'stripCwdHostLabel' ? 'export const stripCwdHostLabel = (c) => c;' : n === 'attachSlab' ? "export const attachSlab = () => 'floor';" : n === 'lateFocus' ? "export const lateFocus = (v) => { if (v && typeof v.focus === 'function') v.focus(); return true; };" : `export const ${n} = function () { return null; };`).join('\n') + '\nexport class ChatView {}\nexport class TerminalSession {}';
  return out;
}
let gen = 0;
async function load(src) {
  const STUBS = stubsFor(src);
  const r = await esbuild.build({
    stdin: { contents: `export { installSessionLifecycle } from './session-lifecycle.js'; // ${gen++}`, resolveDir: LIB, sourcefile: 'entry.js', loader: 'js' },
    bundle: true, write: false, format: 'esm', platform: 'neutral', logLevel: 'silent',
    plugins: [{ name: 'stubs', setup(b) {
      b.onResolve({ filter: /^\.\.?\// }, (a) => (a.importer.endsWith('session-lifecycle.js') && STUBS[a.path] ? { path: a.path, namespace: 'stub' } : null));
      b.onLoad({ filter: /.*/, namespace: 'stub' }, (a) => ({ contents: STUBS[a.path].replace(/export class (ChatView|TerminalSession) \{\}/g, (m, n) => (new RegExp(`export const ${n} =`).test(STUBS[a.path]) ? '' : m)), loader: 'js' }));
      b.onLoad({ filter: /session-lifecycle\.js$/ }, () => ({ contents: src, loader: 'js', resolveDir: LIB }));
    } }],
  });
  const dir = scratchDir('attach-dedupe'), f = path.join(dir, `bundle-${gen}.mjs`);
  fs.writeFileSync(f, r.outputFiles[0].text);
  try { return await import(pathToFileURL(f).href); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

globalThis.window = { innerWidth: 1200 };
globalThis.document = { createElement: () => ({ style: {}, remove() {}, set textContent(v) { this._t = v; } }) };
function rig(installSessionLifecycle) {
  class App {}
  installSessionLifecycle(App);
  const app = new App();
  const frames = [], raised = [];
  let wid = 0;
  app.ws = { _attachInFlight: new Map(), request(msg) { frames.push(msg); if (msg.type === 'attach') this._attachInFlight.set(msg.sessionId, Date.now()); return () => {}; }, attachesInFlight() { return this._attachInFlight.size; } };
  app.wm = { windows: new Map(), createWindow(o) { const w = { id: 'w' + (++wid), content: { appendChild() {} }, ...o }; this.windows.set(w.id, w); return w; }, revealWindow(id) { raised.push(id); }, restore() {} };
  app.sessions = new Map();
  app.sidebar = { isOpen: false, toggle() {} };
  app.settings = { get: () => null };
  app._hideWelcome = () => {}; app._buildTitleMeta = () => ({}); app._hostLabel = () => '';
  return { app, frames, raised };
}
const attach = (app) => app.attachSession('sess-1', 'Writer', '/home/u', { mode: 'chat', backend: 'claude', backendSessionId: 'c-1' });

console.log('— ① a double-click sends ONE attach');
const { installSessionLifecycle } = await load(SRC);
{
  const { app, frames, raised } = rig(installSessionLifecycle);
  attach(app); attach(app);
  const attaches = frames.filter((m) => m.type === 'attach');
  ok(attaches.length === 1 && app.wm.windows.size === 1, `① two calls within 15 s ⇒ ONE attach frame, ONE window (frames ${attaches.length}, windows ${app.wm.windows.size})`);
  ok(raised.length === 1 && raised[0] === [...app.wm.windows.keys()][0], '① the second call raised the window the first attach waits in', raised);

  console.log('— ② the answer ends the hold');
  app.ws._attachInFlight.delete('sess-1'); // ws.js: `attached` / `error` clears it
  app.wm.windows.clear(); // the user closed it before the view was built
  attach(app);
  ok(frames.filter((m) => m.type === 'attach').length === 2, '② after the answer and a closed window, a new call sends again');
  app.ws._attachInFlight.set('sess-1', Date.now() - 16000); // an entry older than 15 s
  attach(app);
  ok(frames.filter((m) => m.type === 'attach').length === 3, '② an in-flight entry older than 15 s holds nothing back');

  console.log('— ③ an open window is focused, as before');
  const focused = [];
  app.sessions.set('w9', { sessionId: 'sess-2', focus() { focused.push('sess-2'); } });
  const before = frames.length;
  const r = app.attachSession('sess-2', 'Other', '/home/u', { mode: 'chat' });
  ok(r === null && frames.length === before && focused.length === 1 && raised.at(-1) === 'w9', '③ a session whose window exists ⇒ focus, no frame');
}

console.log('— ④ CONTROL: the door without the guard');
{
  const guard = "    if (this._focusPendingAttach(serverId, { replay: !!(syncId || machine) })) return null; // B-0cc8: the attach in flight IS the answer — no second frame\n";
  ok(verdictOf(SRC.includes(guard)), '④ control anchor: the guard line is in attachSession');
  const { installSessionLifecycle: Unguarded } = await load(SRC.replace(guard, '\n'));
  const { app, frames } = rig(Unguarded);
  attach(app); attach(app);
  ok(frames.filter((m) => m.type === 'attach').length === 2 && app.wm.windows.size === 2, '④ without the guard a double-click sends TWO attach frames and builds two windows (① can fail)');
  ok(verdictOf(/\{ name: 'test-attach-dedupe', tier: 'fast'/.test(fs.readFileSync(path.join(REPO, 'scripts/ci.mjs'), 'utf8'))), '④ ci.mjs carries test-attach-dedupe in the fast tier');
}

console.log('— ⑤ the first answer is the opener\'s: what a window of a paired machine\'s copy has drawn');
{
  const answered = async (install, msg) => {
    const { app } = rig(install); let answer = null; app.ws.request = (f, cb) => { if (f.type === 'attach') answer = cb; return () => {}; };
    attach(app); answer({ type: 'attached', sessionId: 'sess-1', mode: 'chat', messages: [], ...msg });
    const v = [...app.sessions.values()][0]; return v ? String(v._copyStands) : 'no view';
  };
  const of = async (install) => [await answered(install, { copyStands: true }), await answered(install, { copyStands: false }), await answered(install, {})].join(' ');
  const word = '          else chatView._copyStands = msg.copyStands;', { installSessionLifecycle: Deaf } = await load(anchored(SRC, word, '          //', 'the word not noted'));
  const noted = await of(installSessionLifecycle), unsaid = await of(Deaf);
  ok(noted === 'true false undefined', `⑤ a live window's first answer: the word is noted (${noted})`, noted);
  ok(unsaid === 'undefined undefined undefined', `⑤ CONTROL (the word not noted): a window opened by a page load never knows it (${unsaid})`, unsaid);
  // a HISTORY window's opener takes the answer of ITS OWN ask: two windows of one view wait at once, and the later one's answer comes first. The page hands a frame to each that
  // waits, in the order they asked, and one that took it waits no more (src/lib/ws.js)
  const views = (install) => {
    const { app } = rig(install), waits = [], drew = []; let n = 0; app.ws.request = (f, cb) => { waits.push({ f, cb }); return () => {}; };
    attach(app); waits.pop().cb({ type: 'attached', sessionId: 'sess-1', mode: 'chat', messages: [] });
    Object.assign(Object.getPrototypeOf([...app.sessions.values()][0]), { _nextAskId: () => ++n, loadHistory(m) { drew.push(`${this.no}:${m[0].id}`); }, _renderers: { appendSystem: () => null } }); waits.length = 0;
    for (const no of ['first', 'second']) app._viewIntoWindow(app.wm.createWindow({}), { backend: 'claude', backendSessionId: 'c-9', cwd: '/home/u', name: 'Old' }).no = no;
    for (const [askId, id] of [[2, 'B'], [1, 'A']]) for (const w of [...waits]) if (w.cb({ type: 'attached', sessionId: w.f.sessionId, askId, messages: [{ id }] })) waits.splice(waits.indexOf(w), 1);
    return `${drew.join(' ')} · ${waits.length} waiting`;
  };
  const { installSessionLifecycle: Any } = await load(anchored(SRC, '      if (msg.askId != null && msg.askId !== askId) return false;\n', '', 'any answer of that view taken'));
  const its = views(installSessionLifecycle), anys = views(Any);
  ok(its === 'second:B first:A · 0 waiting' && anys === 'first:B second:B · 0 waiting', `⑤ two history windows of one view, the later one's answer first: each draws its own (${its}); CONTROL (whose ask it was not looked at): ${anys}`, { its, anys });
  // the page's own ask of a resumed conversation's history: what is done with its answer, as the file writes it
  const ASKED = SRC.slice(SRC.indexOf('fetch(`/api/session-messages?backend=')), THEN = /\n {14}\.then\(data => (\{\n[\s\S]*?\n {14}\})\)\n/.exec(ASKED), LINE = 'chatView._pageCopyStands?.(data.copyStands === true, { fork: !!fork });';
  const drew = (body, data, { hostId = 'h-1', forkAtUuid = null, fork = false } = {}) => {
    let out = '-'; const view = { loadHistory() {}, applyStatus() {}, _sayHistoryNotLoaded() {}, _pageCopyStands: (s, o) => { out = `${s}${o.fork ? ' fork' : ''}`; } };
    new Function('data', 'chatView', 'hostId', 'forkAtUuid', 'fork', 't', 'tellFirstCard', 'openAt', body)(data, view, hostId, forkAtUuid, fork, (s) => s, () => { }, 0); return out;
  };
  const all = (body) => { const m = [{ id: 'x' }]; return [drew(body, { messages: m, copyStands: true }), drew(body, { messages: m }), drew(body, { messages: m, copyStands: true }, { fork: true }), drew(body, { messages: [], notLoaded: 'EIO' }), drew(body, { error: 'gone' }), drew(body, { messages: m }, { hostId: null }), drew(body, { messages: m }, { fork: true, forkAtUuid: 'u-1' })].join(' '); };
  const told = THEN && all(THEN[1]), mute = THEN && all(anchored(THEN[1], LINE, ';', 'the page\'s word not noted'));
  ok(told === 'true false true fork - - - -', `⑤ a resumed window: the word of the history it asked for is noted (${told})`, told);
  ok(mute === '- - - - - - -', `⑤ CONTROL (not noted): it never knows it (${mute})`, mute);
  // whose page it is drawn from (its machine's agent, past a copy of another file) stands before the draw, which asks for the map at once
  const whose = (body) => [[{ byAgent: true }, 'h-1'], [{}, 'h-1'], [{ byAgent: true }, null]].map(([data, hostId]) => { let at = '-'; const view = { loadHistory() { at = String(this._ofAgent); }, applyStatus() {}, _pageCopyStands() {} }; new Function('data', 'chatView', 'hostId', 'forkAtUuid', 'fork', 't', 'tellFirstCard', 'openAt', body)({ messages: [{ id: 'x' }], ...data }, view, hostId, null, false, (s) => s, () => { }, 0); return at; }).join(' ');
  const agents = THEN && whose(THEN[1]), nobodys = THEN && whose(anchored(THEN[1], 'chatView._ofAgent = !!hostId && data.byAgent === true;', '', 'whose page it is not noted'));
  ok(agents === 'true false false' && nobodys === 'undefined undefined undefined', `⑤ …and whose page it is, before it is drawn (${agents}); CONTROL (not noted): ${nobodys}`, { agents, nobodys });
  // …and where the socket attached again before that page came, the hub's own list stands: the page is another list's
  const VIEW = fs.readFileSync(path.join(REPO, 'src/lib/chat-view.js'), 'utf8'), bodyOf = (head) => (new RegExp(`\\n {2}${head} (\\{[^\\n]*\\})\\n`).exec(VIEW) || [])[1], NOTE = bodyOf('noteHistoryInFlight\\(on\\)'), IS_LATE = bodyOf('_firstPageLate\\(data\\)');
  const page = (body, byAgent, again) => { let at = 'none'; const view = { _gapRedraws: 4, noteHistoryInFlight: new Function('on', NOTE), _firstPageLate: new Function('data', IS_LATE), loadHistory() { at = 'drawn'; }, applyStatus() {}, _pageCopyStands() {} }; view.noteHistoryInFlight(true); if (again) view._gapRedraws++; new Function('data', 'chatView', 'hostId', 'forkAtUuid', 'fork', 't', 'tellFirstCard', 'openAt', body)({ messages: [{ id: 'x' }], byAgent }, view, 'h-1', null, false, (s) => s, () => { }, 0); return at; };
  const over = (body) => [page(body, true, false), page(body, true, true), page(body, undefined, true)].join(' '), stood = THEN && NOTE && IS_LATE && over(THEN[1]), mixed = stood && over(anchored(THEN[1], 'if (chatView._firstPageLate?.(data)) return;', '', 'a late page taken'));
  ok(stood === 'drawn none drawn' && mixed === 'drawn drawn drawn', `⑤ …a page of the agent's that an attach overtook is not laid beside the hub's list (${stood}); CONTROL: ${mixed}`, { stood, mixed });
  // …a fork from a message on such a page asks for its history there too: the copy may not hold that message
  const ASK = /^fetch\((`[^\n]*`), askInit\(\{ byItself: asksByItself\(winInfo, this\) \}\)\)\n/.exec(ASKED), asks = (text) => [['h-1', true], ['h-1', false], [null, true]].map(([hostId, byAgent]) => /[?&]by=agent(&|$)/.test(new Function('backend', 'backendSessionId', 'resumeId', 'cwd', 'msg', 'hostId', 'forkAtUuid', 'byAgent', 'HISTORY_FLOOR', `return ${text};`)('claude', 'b-1', 'b-1', '/w', { sessionId: 's-1' }, hostId, 'u-1', byAgent, 'history-floor'))).join(' ');
  const there = ASK && asks(ASK[1]), nowhere = ASK && asks(anchored(ASK[1], "${byAgent ? '&by=agent' : ''}", '', 'the fork\'s ask does not say it'));
  ok(there === 'true false false' && nowhere === 'false false false' && verdictOf(/\n {6}byAgent: sessionInfo\.byAgent \|\| undefined,/.test(SRC)), `⑤ …and a fork from one of its messages asks there (${there}); CONTROL (not said): ${nowhere}`, { there, nowhere });
}

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
