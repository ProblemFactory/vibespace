#!/usr/bin/env node
// A TERMINAL WINDOW SAYS «SESSION ENDED» OF A CONVERSATION THAT IS GONE, AND OF NO OTHER (row B-6cfa, 主开发 r18531). In process: the tree's own
// socket handler (src/ws-handler.js) over stand-in sockets, and the real terminal window (src/lib/terminal.js with src/lib/ws.js) hearing its
// frames. The real xterm, the real page and a real start of the hub are not here: test-restore-reads has the start.
//   ① every `error` frame of the hub that names a conversation is judged by its code: which are its end, which are not; a new code is judged here first
//   ② a conversation that is not read yet: the hub answers its window by its own id that it is so, never «not found»; one that nobody knows
//     gets that word, with a code of its own
//   ③ the window: one of these answers ends it; every other is said once, and the window stays as it is
//   ④ while the conversation is not read the window says so, hands on nothing that is typed and asks again: when the list names it, or by the
//     clock, ONCE for each such answer, however long the next one takes; it goes on in the same window; one that a person stopped meanwhile is
//     over; a closed window, or one whose socket dropped, asks no more; a window that is closed ends the listing it stands for
//   ⑤ a page load lays the window of such a conversation (the layout's own rows, the one resolution, the live list's own field) and never its
//     history with a Resume bar; that window waits in the same way, a terminal's or a chat's, and opens
//   ⑥ a CHAT window holds with the same words, keeps its composer, asks again and goes on; one that nobody knows ends as before
//   ⑧ A NEW WINDOW'S HISTORY STANDS FIRST: it is written once the window has its size, and what the program says until then stands behind it, as the end of a conversation does; a history that comes anew
//     (the socket dropped meanwhile) takes its place; a closed window writes nothing. RED: the window that writes at once what it hears
//   ⑨ one terminal on windows of two sizes: the badge, its button and what hangs on it are in the reader's language, for each of its three states
//   ⑦ RED: the hub without its look at the listings; a window that takes every error for the end; one that never asks again; one that asks while it is being
//     answered; one that hands keys on; a chat window without its hold; a page whose list does not say which window a listing is
import { anchored, scratchDir, endScratchAtExit } from './scratch.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import zh from '../src/lib/i18n-zh.js';
import ja from '../src/lib/i18n-ja.js';
const require = createRequire(import.meta.url), esbuild = require('esbuild'), REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const { ok, report } = checker(), ROOT = scratchDir('terminal-errors'); endScratchAtExit(ROOT);
const src = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8'), J = JSON.stringify, tick = () => new Promise((r) => setTimeout(r, 0));
const TERM = src('src/lib/terminal.js'), PAGE_WS = src('src/lib/ws.js'), LIFE = src('src/lib/session-lifecycle.js'), CHAT = src('src/lib/chat-view.js'), HUB = src('src/ws-handler.js');

// ── the page's half: a module of src/lib, bundled, its neighbours stubbed (ws.js alone is the real one), over a clock of this suite ──
const clock = { t: 0, jobs: new Map(), n: 0 };
globalThis.__teClock = { performance: { now: () => clock.t }, setInterval: (f, ms) => { clock.jobs.set(++clock.n, { f, ms, at: clock.t + ms }); return clock.n; }, clearInterval: (id) => clock.jobs.delete(id), setTimeout: (f, ms, ...x) => { const id = ++clock.n; clock.jobs.set(id, { f: () => { clock.jobs.delete(id); f(...x); }, ms: 1e12, at: clock.t + (ms || 0) }); return id; }, clearTimeout: (id) => clock.jobs.delete(id), requestAnimationFrame: (f) => f() };
const pass = (ms) => { const end = clock.t + ms; for (;;) { const next = [...clock.jobs.values()].filter((j) => j.at <= end).sort((a, b) => a.at - b.at)[0]; if (!next) break; clock.t = next.at; next.at += next.ms; next.f(); } clock.t = end; };
globalThis.__teToasts = [];
const elementOf = (tag) => {
  const e = { tagName: String(tag).toUpperCase(), className: '', dataset: {}, style: {}, attrs: {}, children: [], parent: null, _t: '', getContext: () => null, setAttribute: (k, v) => { e.attrs[k] = v; },
    appendChild(c) { c.parent = e; e.children.push(c); return c; }, append(...l) { for (const c of l) e.appendChild(c); }, insertBefore(c, at) { c.parent = e; const i = e.children.indexOf(at); if (i < 0) e.children.push(c); else e.children.splice(i, 0, c); return c; }, remove() { if (e.parent) e.parent.children = e.parent.children.filter((x) => x !== e); e.parent = null; } };
  Object.defineProperty(e, 'firstChild', { get: () => e.children[0] || null }); Object.defineProperty(e, 'parentNode', { get: () => e.parent }); Object.defineProperty(e, 'textContent', { get: () => e._t + e.children.map((c) => c.textContent).join(''), set: (v) => { e._t = String(v); e.children = []; } }); return e;
};
globalThis.__teDocument = { createElement: elementOf };
const GIVEN = { t: 'export const t = (s, p) => Object.entries(p || {}).reduce((x, [k, v]) => x.replaceAll(`{${k}}`, v), s);', showToast: 'export const showToast = (m, o) => { globalThis.__teToasts.push([m, (o || {}).type || "info"]); };', asksByItself: 'export const asksByItself = () => false;', itselfWord: 'export const itselfWord = () => ({});', stripCwdHostLabel: 'export const stripCwdHostLabel = (c) => c;', attachSlab: "export const attachSlab = () => 'floor';", asOnShow: 'export const asOnShow = (win, fn) => fn();',
  TerminalSession: 'export class TerminalSession { constructor(w, ws, id) { this.winInfo = w; this.sessionId = id; this.terminal = { write(b, f) { f && f(); }, scrollToBottom() {} }; globalThis.__teOpened.push(this); } fit() {} replayHistory(b) { this.history = b; } }',
  ChatView: 'export class ChatView { constructor(w, ws, id) { this.winInfo = w; this.sessionId = id; globalThis.__teOpened.push(this); } }' };
let made = 0;
/** the module `rel` with this text; `real` = the neighbours that are not stubbed → its exports */
async function pageModule(rel, text, real = { './ws.js': PAGE_WS }) {
  const wants = new Map(), note = (code) => { for (const m of code.matchAll(/^import\s*(?:(\w+)\s*,?\s*)?(?:\{([^}]*)\})?\s*from\s*'([^']+)';/gm)) { const set = wants.get(m[3]) || new Set(); wants.set(m[3], set); if (m[1]) set.add('default'); for (const n of (m[2] || '').split(',').map((x) => x.trim().split(/\s+as\s+/)[0]).filter(Boolean)) set.add(n); } };
  note(text); for (const code of Object.values(real)) note(code);
  const stub = (p) => [...(wants.get(p) || [])].map((n) => (n === 'default' ? 'export default null;' : GIVEN[n] || `export const ${n} = /^[A-Z][A-Z_0-9]+$/.test(${J(n)}) ? {} : function () { return null; };`)).join('\n') || 'export {};';
  const r = await esbuild.build({ stdin: { contents: text, resolveDir: path.join(REPO, 'src/lib'), sourcefile: path.basename(rel), loader: 'js' }, bundle: true, write: false, format: 'esm', platform: 'neutral', logLevel: 'silent',
    banner: { js: 'const { performance, setInterval, clearInterval, setTimeout, clearTimeout, requestAnimationFrame } = globalThis.__teClock, document = globalThis.__teDocument, location = { protocol: "http:", host: "made" };' },
    plugins: [{ name: 'page', setup(b) { b.onResolve({ filter: /.*/ }, (a) => ({ path: a.path, namespace: 'page' })); b.onLoad({ filter: /.*/, namespace: 'page' }, (a) => ({ contents: real[a.path] || stub(a.path), loader: 'js' })); } }] });
  const f = path.join(ROOT, `page-${++made}.mjs`); fs.writeFileSync(f, r.outputFiles[0].text); return import(pathToFileURL(f).href);
}
const between = (text, head) => { const a = text.indexOf(head); if (a < 0) throw new Error(`not found: ${head}`); let d = 0; for (let i = text.indexOf('{', a + head.length - 1); i < text.length; i++) { if (text[i] === '{') d++; else if (text[i] === '}' && --d === 0) return text.slice(text.indexOf('{', a + head.length - 1) + 1, i); } throw new Error(`no end: ${head}`); };
/** an open terminal window of conversation `sid`, over the socket `ws`: the constructor's own handler and the class's own methods; its xterm is a list of what was written */
function windowOf(TS, text, ws, sid) {
  const me = Object.create(TS.prototype), wrote = []; Object.assign(me, { ws, sessionId: sid, _pinned: true, _ctrlSticky: false, _ro: { disconnect() { } }, winInfo: { name: 'Made shell', content: elementOf('div'), exited: false }, fit() { },
    terminal: { buffer: { active: { type: 'normal' } }, write(d, f) { wrote.push(String(d)); if (f) f(); }, reset() { wrote.length = 0; }, scrollToBottom() { }, dispose() { } } }); me.winInfo.content.appendChild(elementOf('div'));
  const hear = new Function('winInfo', 'msg', between(text, 'this.ws.on(sessionId, (msg) => {')).bind(me, me.winInfo); ws.on(sid, hear);
  return { me, win: me.winInfo, screen: () => wrote.join(''), line: () => { const b = me.winInfo.content.children.find((c) => c.className === 'term-standing-bar'); return b ? b.textContent : null; }, overlay: () => me.winInfo.content.children.some((c) => c.className === 'term-exit-overlay') };
}
/** the page's socket without a network: what it sends goes to `out` */
function socketOf(P, out) { const s = Object.create(P.WsManager.prototype); Object.assign(s, { handlers: new Map(), globalHandlers: [], pending: [], _connected: true, _stateListeners: [], _attachInFlight: new Map(), sent: [], ws: { readyState: 1, send: (m) => { s.sent.push(JSON.parse(m)); if (out) out(JSON.parse(m)); } } }); return s; }

// ── the hub's half: its own socket handler over a list of made conversations ──
function hubOf(wsh = require('../src/ws-handler.js')) {
  const sessions = new Map(), dir = path.join(ROOT, `hub-${++made}`); fs.mkdirSync(dir, { recursive: true });
  const ctx = new Proxy({ activeSessions: sessions, WS_OPEN: 1, BUFFERS_DIR: dir, SOCKETS_DIR: dir, fs, path, os, telemetry: { record() { } }, serverNotice() { }, activeSessionsPayload: () => [...sessions.keys()].map((id) => ({ id })), resizeSessionToMin() { }, broadcastActiveSessions() { }, broadcastToSession() { }, refreshWebuiPids() { }, readSessionMeta: () => null, writeSessionMeta() { }, readLayouts: () => ({}), writeLayouts() { } }, { has: () => true, get: (t, k) => (k in t ? t[k] : undefined) });
  const on = {}; wsh.registerWsHandler({ _heartbeatTimer: true, clients: new Set(), on: (ev, f) => { on[ev] = f; } }, ctx);
  const typed = [], shell = (name, more = {}) => ({ backend: 'shell', mode: 'terminal', name, cwd: '/srv/made', buffer: `rows of ${name}\r\n`, clients: new Map(), pty: { write: (d) => typed.push(d), resize() { } }, ...more });
  /** as src/server/boot-restore.js lists one whose files are still being read, or whose record could not be */
  const listed = (sock, why, id, more = {}) => sessions.set(sock, shell(sock, { pty: null, buffer: '', _metaUnread: { sock, socketPath: `/made/${sock}`, ...(why === 'files' ? { why, id } : {}), ...more } }));
  const connect = (hear) => { const h = {}, sock = { readyState: 1, bufferedAmount: 0, send: (t) => hear(JSON.parse(t)), on: (ev, f) => { h[ev] = f; }, ping() { }, terminate() { }, close() { } }; on.connection(sock); return (o) => h.message(J(o)); };
  const attach = async (id) => { const got = [], say = connect((o) => got.push(o)); await say({ type: 'attach', sessionId: id }); return got.filter((o) => o.type === 'error' || o.type === 'attached'); };
  return { sessions, shell, listed, connect, attach, typed, list: () => ({ type: 'active-sessions', sessions: [...sessions.keys()].map((id) => ({ id })) }) };
}

console.log('① the codes');
const P = await pageModule('src/lib/ws.js', PAGE_WS, {}), GONE = ['session-unknown', 'ended-during-attach'];
// what is NOT the end of the conversation it names, and why: a refusal of one act, a word on one, a fault of the hub, or not read yet
const STAYS = ['session-meta-unread', 'conversation-moving', 'conversation-over', 'input-rejected', 'not-codex-chat', 'rewind-out', 'fork-resumed-parent' /* its program was ended by the hub: the frame `exited` behind it says that */, 'model-refused', 'not-durable', 'style-not-live', 'not-a-terminal'];
/** the `error` frames of a source that name a conversation → [their code (an expression as it stands), has it the scope of one act] */
function framesOf(text) {
  const out = []; for (const m of text.matchAll(/\{ ?type: 'error'/g)) { let d = 0, i = m.index; for (; i < text.length; i++) { if (text[i] === '{') d++; else if (text[i] === '}' && --d === 0) break; } const f = text.slice(m.index, i + 1); if (!/\bsessionId\b/.test(f)) continue;
    const codes = [...f.matchAll(/\bcode: (?:'([\w-]+)'|([^,}]+))/g)].map((c) => c[1] || `= ${c[2].trim()}`); for (const c of codes.length ? codes : ['none']) out.push([c, /\bscope: '/.test(f)]); }
  return out;
}
{ const frames = ['src', 'src/server'].flatMap((d) => fs.readdirSync(path.join(REPO, d)).filter((f) => f.endsWith('.js')).map((f) => `${d}/${f}`)).flatMap((f) => framesOf(src(f))), bare = [...new Set(frames.filter(([, scope]) => !scope).map(([c]) => c))], unjudged = bare.filter((c) => c !== 'none' && !GONE.includes(c) && !STAYS.includes(c));
  ok(frames.length > 20 && unjudged.length === 0 && frames.filter(([c, scope]) => c === 'none' && !scope).length === 1, `${frames.length} frames name a conversation: each has the scope of one act, or a code that is judged here; one has none (a fault inside the hub)`, { unjudged, bare });
  const said = (code, more = {}) => P.isConversationGone({ type: 'error', sessionId: 's', code, message: 'made', ...more });
  ok(GONE.every((c) => said(c)) && STAYS.every((c) => !said(c)) && !said('session-unknown', { scope: 'action' }) && !said('a-later-code'), 'two codes are the end of a conversation: nobody knows it, and it ended while it was opened; no other one is, nor one this page does not know', GONE);
  ok(P.isConversationGone({ type: 'error', message: 'Session sess-1 not found' }) && !P.isConversationGone({ type: 'error', message: 'Internal error handling resize' }) && !P.isConversationGone({ type: 'exited' }) && !P.isConversationGone(null), 'without a code: an older hub’s «not found» is, a fault inside the hub is not'); }

console.log('② the hub');
const H = hubOf(); H.sessions.set('sess-1-here', H.shell('here')); H.listed('cw-2-files', 'files', 'sess-2-files'); H.listed('cw-3-record', null);
{ const [here, files, record, nobody, byName] = [await H.attach('sess-1-here'), await H.attach('sess-2-files'), await H.attach('sess-3-record'), await H.attach('sess-9-nobody'), await H.attach('cw-2-files')], one = (l) => (l.length === 1 ? l[0] : {});
  ok(one(here).type === 'attached' && one(here).buffer === 'rows of here\r\n', 'a conversation that stands is attached, as ever', here);
  ok(one(files).code === 'session-meta-unread' && one(files).why === 'files' && one(record).code === 'session-meta-unread' && one(record).why === null && [files, record].every((l) => !/not found/.test(one(l).message)) && one(files).sessionId === 'sess-2-files', 'one that is listed under its socket’s name, not read yet: its window, which asks by its own id, hears that', [files, record]);
  ok(one(nobody).code === 'session-unknown' && one(nobody).message === 'Session sess-9-nobody not found' && one(byName).code === 'session-meta-unread', 'one that nobody knows: that word, with a code of its own; the listing’s own name is answered as before', [nobody, byName]);
  const SMV = require('../src/server/session-meta-verdict.js'); H.listed('cw-30-later', 'files', 'sess-31-other'); H.listed('cw-32-torn', null); SMV.mark('cw-32-torn', { torn: true, text: '{"name":"made","webuiSessionId":"sess-33-other","cwd":"/srv' }); H.listed('cw-34-stays', 'files', 'sess-34-stays', { stays: true }); const [later, torn, stays] = [await H.attach('sess-31-other'), await H.attach('sess-33-other'), await H.attach('sess-34-stays')]; SMV.clear('cw-32-torn');
  ok(one(later).why === 'files' && one(torn).code === 'session-meta-unread' && one(stays).code === 'session-meta-unread' && one(stays).why === null, 'a window whose id is not its socket’s: known by its record, and by what a torn one still says; one that no read of this start brings back is not called «being read»', [later, torn, stays]);
  const line = HUB.split('\n').find((l) => /listedFor\(activeSessions, data\.sessionId\); if \(u\) data\.sessionId = u\.sock; \}/.test(l)) || '', killOf = (id) => { const data = { sessionId: id }; new Function('data', 'activeSessions', 'require', line)(data, H.sessions, (m) => require(`../src/${m.slice(2)}`)); return data.sessionId; };
  ok(line !== '' && killOf('sess-31-other') === 'cw-30-later' && killOf('sess-1-here') === 'sess-1-here' && killOf('sess-9-nobody') === 'sess-9-nobody', 'a waiting window is closed, or stopped: the end goes to the listing it stands for; any other id stays as it is', [killOf('sess-31-other'), killOf('sess-9-nobody')]); }

console.log('③ the window');
const { TerminalSession: TS } = await pageModule('src/lib/terminal.js', TERM);
const heardBy = (T, text, msgs) => { const ws = socketOf(P), w = windowOf(T, text, ws, 'sess-1'); globalThis.__teToasts.length = 0; for (const m of msgs) ws._dispatch({ sessionId: 'sess-1', ...m }); return { ended: w.win.exited, overlay: w.overlay(), screen: w.screen(), line: w.line(), toasts: globalThis.__teToasts.slice(), w, ws }; };
{ const ends = GONE.map((code) => heardBy(TS, TERM, [{ type: 'error', code, message: 'made' }])), old = heardBy(TS, TERM, [{ type: 'error', message: 'Session sess-1 not found' }]);
  ok([...ends, old].every((r) => r.ended && r.overlay && /Session ended while disconnected/.test(r.screen) && !r.toasts.length), 'nobody knows it: the window says that the session ended, once and as before', [...ends, old].map((r) => [r.ended, r.overlay, r.screen]));
  const stays = [...STAYS.filter((c) => c !== 'session-meta-unread').map((code) => ({ type: 'error', code, message: `made words of ${code}` })), { type: 'error', scope: 'action', code: 'not-durable', error: 'made words' }, { type: 'error', message: 'Internal error handling resize' }].map((m) => [m, heardBy(TS, TERM, [m, m, m])]);
  ok(stays.every(([m, r]) => !r.ended && !r.overlay && r.screen === '' && r.toasts.length === 1 && r.toasts[0][0] === `Made shell: ${m.message || m.error}` && r.toasts[0][1] === 'error'), `${stays.length} other errors that name it: the window stays, nothing is written over its screen, and each is said in its own words, three in a row once`, stays.map(([m, r]) => [m.code || m.message, r.ended, r.toasts]));
  const worded = heardBy(TS, TERM, [{ type: 'error', code: 'a-later-code', message: 'plain', i18n: { key: 'made words of {name}', params: { name: 'one' } } }]); ok(worded.toasts[0][0] === 'Made shell: made words of one' && !worded.ended, 'one with words of the page’s own dictionary is said in those', worded.toasts); }

console.log('④ until it is read');
/** a window that stood open while the hub started again: its page asks for it, the hub's answers reach it, what it sends reaches the hub */
function opened(hub, T, text, id) { let say = null; const waits = [], ws = socketOf(P, (o) => waits.push(say(o))); say = hub.connect((o) => ws.heard(o)); const w = windowOf(T, text, ws, id); ws.send({ type: 'attach', sessionId: id }); return { ...w, ws, asks: () => ws.sent.filter((o) => o.type === 'attach').length, keys: () => ws.sent.filter((o) => o.type === 'input').length, rest: async () => { for (let k = 0; k < waits.length; k++) await waits[k]; await tick(); } }; }
/** …and its files are read: it stands under its own id */
const readNow = (hub, sock, id) => { hub.sessions.delete(sock); hub.sessions.set(id, hub.shell('back')); };
{ const hub = hubOf(); hub.listed('cw-5', 'files', 'sess-5'); const w = opened(hub, TS, TERM, 'sess-5'); await w.rest(); const first = [w.win.exited, w.line()]; w.me._type('ls\r'); await w.rest();
  ok(!first[0] && /still reading this conversation/.test(first[1]) && /not sent/.test(first[1]) && !w.overlay() && w.keys() === 0, 'a start of the hub that has not read it yet: the window stays, says so above its screen, and hands on nothing that is typed', [first, w.keys()]);
  w.ws.heard(hub.list()); pass(9000); const quiet = w.asks(); pass(2000); await w.rest(); ok(quiet === 1 && w.asks() === 2 && w.line() === first[1], 'a list that does not name it asks nothing; ten seconds on it is asked for once more, and the line stands', [quiet, w.asks()]);
  readNow(hub, 'cw-5', 'sess-5'); pass(3000); w.ws.heard(hub.list()); w.ws.heard(hub.list()); await w.rest(); const back = [w.asks(), w.line(), w.screen(), w.win.exited]; w.me._type('ls\r'); await w.rest();
  ok(back[0] === 3 && back[1] === null && back[2] === 'rows of back\r\n' && !back[3] && hub.typed.join('') === 'ls\r', 'the list names it: asked for at once, once; the same window shows its rows, the line is gone, and what is typed goes in', [back, hub.typed]); pass(60000); ok(w.asks() === 3 && clock.jobs.size === 0, 'and nothing asks any more', [w.asks(), clock.jobs.size]); }
{ const hub = hubOf(); hub.listed('cw-6', null); const w = opened(hub, TS, TERM, 'sess-6'); await w.rest(); const line = w.line(); hub.sessions.delete('cw-6'); pass(10000); await w.rest();
  ok(/could not read what it keeps/.test(line) && w.win.exited && w.overlay() && w.line() === null && clock.jobs.size === 0, 'one whose record could not be read says that; stopped by a person meanwhile, it is over, and the window says so then', [line, w.win.exited, clock.jobs.size]); }
/** the hub has the next ask, and its answer takes long: meanwhile the list names the conversation again and again */
const slow = async (T, text) => { const hub = hubOf(); hub.listed('cw-7', 'files', 'sess-7'); const w = opened(hub, T, text, 'sess-7'); await w.rest(); readNow(hub, 'cw-7', 'sess-7'); w.ws.ws.send = (m) => { w.ws.sent.push(JSON.parse(m)); }; for (let k = 0; k < 30; k++) { w.ws.heard(hub.list()); pass(1000); } const asks = w.asks(); w.me.dispose(); return asks; };
{ const n = await slow(TS, TERM); ok(n === 2 && clock.jobs.size === 0, 'an answer that takes half a minute: one ask waits for it, and no second one takes its place', [n, clock.jobs.size]); }
{ const hub = hubOf(); hub.listed('cw-7', 'files', 'sess-7'); const w = opened(hub, TS, TERM, 'sess-7'), v = opened(hub, TS, TERM, 'sess-7'); await w.rest(); await v.rest(); w.ws._connected = false; w.ws._notifyState(false); v.me.dispose(); pass(60000); ok(w.asks() === 1 && w.line() !== null && v.asks() === 1 && clock.jobs.size === 0, 'a socket that drops ends the wait (the new one asks by itself), and a window that is closed asks no more', [w.asks(), v.asks(), clock.jobs.size]); }

console.log('⑤ a window that a page load opens');
globalThis.window = { innerWidth: 1200 }; globalThis.__teOpened = [];
{ const { installSessionLifecycle } = await pageModule('src/lib/session-lifecycle.js', LIFE), App = class { }; installSessionLifecycle(App); const hub = hubOf(); hub.listed('cw-8', 'files', 'sess-8'); let say = null; const waits = [], ws = socketOf(P, (o) => waits.push(say(o))); say = hub.connect((o) => ws.heard(o)); const rest = async () => { for (let k = 0; k < waits.length; k++) await waits[k]; await tick(); };
  const app = Object.assign(new App(), { ws, sessions: new Map(), sidebar: { isOpen: false, toggle() { } }, settings: { get: () => null }, _hideWelcome() { }, _buildTitleMeta: () => ({}), _hostLabel: () => '', _winIs: () => true, _wireTerminalWindow() { }, wm: { windows: new Map(), createWindow(o) { const w = { id: 'w1', content: elementOf('div'), ...o }; this.windows.set('w1', w); return w; }, revealWindow() { }, restore() { } } });
  const win = app.attachSession('sess-8', 'Made shell', '/srv/made', { mode: 'terminal', backend: 'shell', machine: true }); await rest(); const first = win.content.textContent; pass(10000); await rest(); const still = win.content.textContent; readNow(hub, 'cw-8', 'sess-8'); ws.heard(hub.list()); ws.heard(hub.list()); await rest(); pass(1000);
  ok(/keeps running/.test(first) && !/Resume it|not found/.test(first) && still === first && globalThis.__teOpened.length === 1 && app.sessions.has('w1') && win.content.textContent === '' && clock.jobs.size === 0, 'it says that the conversation keeps running, waits, and opens the terminal in the same window once it is read', [first, still, globalThis.__teOpened.length, win.content.textContent, clock.jobs.size]);
  ok(globalThis.__teOpened[0].history === 'rows of back\r\n', '…which is handed the history it has', globalThis.__teOpened[0].history);
  const gone = Object.assign(app, { sessions: new Map() }).attachSession('sess-9', 'Gone shell', '/srv/made', { mode: 'terminal', backend: 'shell', machine: true }); await rest(); ok(/Session sess-9 not found\n\nResume it from the sidebar\./.test(gone.content.textContent), 'one that nobody knows says that, and where to resume it, as before', gone.content.textContent);
  hub.listed('cw-7', 'files', 'sess-7'); Object.assign(app, { sessions: new Map(), viewed: 0, _viewIntoWindow() { app.viewed++; } }); const chat = app.attachSession('sess-7', 'Made chat', '/srv/made', { mode: 'chat', backend: 'claude', backendSessionId: 'c-7', machine: true }); await rest(); ok(/keeps running/.test(chat.content.textContent) && app.viewed === 0 && clock.jobs.size === 2 /* its wait, and the clock of the request itself */, 'a chat’s window waits too: no history view with a Resume bar over a conversation that runs', [chat.content.textContent, app.viewed, clock.jobs.size]); const asks = () => ws.sent.filter((o) => o.type === 'attach' && o.sessionId === 'sess-7').length, before = asks(), had = globalThis.__teOpened.length; ws.ws.send = (m) => { ws.sent.push(JSON.parse(m)); }; ws.heard({ type: 'active-sessions', sessions: [{ id: 'sess-7' }] }); ws.heard({ type: 'attach-ack', sessionId: 'sess-7' }); const loads = chat.content.textContent; pass(30000); ws.heard({ type: 'attached', sessionId: 'sess-7', mode: 'chat', messages: [], totalCount: 0 });
  ok(asks() === before + 1 && /Loading history/.test(loads) && globalThis.__teOpened.length === had + 1 && app.sessions.has('w1') && chat.content.textContent === '' && clock.jobs.size === 0, 'it is asked for once when the list names it, says that its history is loading, and opens', [asks() - before, loads, chat.content.textContent, clock.jobs.size]); }

console.log('⑤ …laid by the layout itself');
const { LAYOUT_ROWS } = await pageModule('src/lib/window-layout-rows.js', src('src/lib/window-layout-rows.js')), DR = require('../src/lib/desktop-record.js'), ROUTE = src('src/routes/sessions.js');
/** a page loads while the hub has not read them: the saved windows go through the layout's rows, over the live list as the hub's route says it → which road each took */
function laid(route = ROUTE) {
  const said = (/standsFor: ([^\n]*?),   \/\/ row B-6cfa/.exec(route) || [])[1] || 'undefined', H = hubOf(); H.listed('cw-40', 'files', 'sess-40'); H.listed('cw-41', 'files', 'sess-41'); H.listed('cw-42', null); H.sessions.set('sess-43', H.shell('here'));
  const live = [...H.sessions].map(([id, s]) => ({ id, name: s.name, cwd: s.cwd, backend: 'claude', backendSessionId: null, claudeSessionId: null, standsFor: new Function('s', 'require', `return ${said};`)(s, (m) => require(m.replace('../server/', '../src/server/'))) })), did = [];
  const app = { attachSession: (id, name, cwd, o) => { did.push(['attach', id, name, o.mode, o.backend, o.backendSessionId || null]); return { id }; }, viewSession: (id) => { did.push(['history', id]); return { id }; }, sidebar: { getCustomName: () => null } }, stopped = [];
  const ctx = { activeSessions: live, allSessions: [{ sessionId: 'c-41', backendSessionId: 'c-41', backend: 'codex', cwd: '/srv/made', name: 'Made chat' }], liveSessionOf: DR.liveSessionOf, letItGo: () => false, hostOf: () => null, savedWindowName: () => 'Saved name', collectStopped: (id) => stopped.push(id), placeholder: () => did.push(['placeholder']) };
  for (const w of [{ type: 'terminal', serverSessionId: 'sess-40', cwd: '/srv/made' }, { type: 'chat', serverSessionId: 'sess-41', backend: 'codex', backendSessionId: 'c-41', cwd: '/srv/made' }, { type: 'terminal', backend: 'claude', backendSessionId: 'c-42', openSpec: { action: 'attachSession', serverId: 'sess-42', name: 'Its name' } }, { type: 'terminal', serverSessionId: 'sess-43' }, { type: 'terminal', serverSessionId: 'sess-49', backendSessionId: 'c-49' }]) LAYOUT_ROWS[w.type].restore(app, w, ctx);
  return { did, stopped };
}
{ const r = laid(), want = [['attach', 'sess-40', 'Saved name', 'terminal', 'claude', null], ['attach', 'sess-41', 'Saved name', 'chat', 'codex', 'c-41'], ['attach', 'sess-42', 'Its name', 'terminal', 'claude', 'c-42'], ['attach', 'sess-43', 'here', 'terminal', 'claude', null], ['placeholder']];
  ok(J(r.did) === J(want) && r.stopped.length === 0, 'a shell, a chat of another program and a terminal known by its recipe alone: each is laid as the window it was, by its own id, name and program; none as a history that is offered for a Resume. One that nobody lists is laid as before', r); }

console.log('⑥ a chat window');
/** the hold of a chat window alone: the class's own methods over a page with nothing else in it; `did` = which road it took */
async function chatOver(text, frames, pageWs = PAGE_WS) {
  const cut = (head) => { const a = text.indexOf(`\n  ${head}(`), open = text.indexOf(') {\n', a) + 2; if (a < 0 || open < 2) throw new Error(`not found: ${head}`); let d = 0; for (let i = open; i < text.length; i++) { if (text[i] === '{') d++; else if (text[i] === '}' && --d === 0) return text.slice(a + 3, i + 1); } throw new Error(`no end: ${head}`); };
  const only = `import { isScopedRefusal, whenRead } from './ws.js';\nimport { t } from './i18n.js';\nimport { track } from './telemetry-client.js';\nconst ATTACH_ACK_FRESH_MS = 30000, ATTACH_HOLD_LONG_MS = 900000;\nexport class V {\n  ${['_onSessionError', '_holdAttach', '_holdUnread', '_attachHoldWords', '_clearAttachHold'].map(cut).join('\n  ')}\n}`;
  const { V } = await pageModule('src/lib/chat-view.js', only, { './ws.js': pageWs }), ws = socketOf(P), did = [], box = elementOf('div'), held = []; clock.t += 5000;
  const me = Object.assign(new V(), { ws, sessionId: 'sess-5', _container: box, _chatInput: { setDisconnected: (on, why) => held.push(on ? why : 'free') }, _reattachGen: 1, _renderers: { appendSystem: (w) => did.push(w) }, _hideTyping() { }, _forkLoadHeld: () => false, _tryViewOnlyRescue: () => { did.push('rescue'); return false; }, _setReadOnly() { this._readOnly = true; this._clearAttachHold(); did.push('read-only'); }, _telemDetail: (x) => x, _reattach() { did.push('asks again'); } });
  for (const f of frames) me._onSessionError(f); const bar = () => box.children.map((c) => c.textContent).join('|'); return { me, ws, did, held, bar };
}
const UNREAD = (why) => ({ type: 'error', sessionId: 'sess-5', code: 'session-meta-unread', why, message: 'made' });
{ const c = await chatOver(CHAT, [UNREAD('files'), UNREAD('files')]), first = c.bar(); pass(10000); const asked = c.did.join(); c.ws.heard({ type: 'active-sessions', sessions: [{ id: 'sess-5' }] }); pass(30000); const once = c.did.length; c.me._onSessionError(UNREAD('files')); c.ws.heard({ type: 'active-sessions', sessions: [{ id: 'sess-5' }] }); c.ws.heard({ type: 'active-sessions', sessions: [{ id: 'sess-5' }] }); const named = c.did.length; c.me._attachHoldWords(); const loads = c.bar(); c.me._clearAttachHold(); pass(60000);
  ok(/still reading this conversation/.test(first) && /Your message waits here/.test(first) && first.split('VibeSpace has').length === 2 && c.held.every((w) => w === 'attaching') && asked === 'asks again' && once === 1 && named === 2 && /Still attaching/.test(loads) && c.did.length === 2 && !c.me._readOnly && c.bar() === '' && clock.jobs.size === 0, 'not read yet: one bar with the reason, the composer held; asked for again once for each such answer, by the clock or as the list names it, and then the bar says that its history is waited for; once it is attached the bar goes and nothing asks', [first, c.held, asked, once, named, loads, c.did, c.bar(), clock.jobs.size]);
  const r = await chatOver(CHAT, [UNREAD(null)]); ok(/could not read what it keeps/.test(r.bar()) && !r.me._readOnly, 'a record that could not be read says that', r.bar()); r.me._clearAttachHold();
  const g = await chatOver(CHAT, [UNREAD('files'), { type: 'error', sessionId: 'sess-5', code: 'session-unknown', message: 'Session sess-5 not found' }]); ok(g.did.join() === 'rescue,Session sess-5 not found,read-only' && g.bar() === '' && clock.jobs.size === 0, 'one that a person stopped meanwhile, or that nobody knows: the history and the Resume bar, as before', [g.did, g.bar()]); }

/** two answers «not read yet», then a history that loads for 25 s while the list names the conversation every second. `_reattach` stands for the real one: an ask of its own number, which ends the wait
 *  before it; of two asks the newer one alone is answered (the hub's rule and the page's) → did the history land, how many asks went out, how many were out at one time */
async function longLoad(pageWs, ends = true) {
  const c = await chatOver(CHAT, [UNREAD('files')], pageWs), later = globalThis.__teClock.setTimeout; let newest = 0, out = 0, most = 0, landed = 0;
  c.me._reattach = () => { if (ends) c.me._attachHold?.again?.(); const id = ++newest; most = Math.max(most, ++out); later(() => { out--; if (id !== newest) return; if (id < 3) c.me._onSessionError(UNREAD('files')); else { landed++; c.me._clearAttachHold(); } }, id < 3 ? 5 : 25000); };
  for (let k = 0; k < 90; k++) { pass(1000); if (k > 21) c.ws.heard({ type: 'active-sessions', sessions: [{ id: 'sess-5' }] }); } const r = { landed, asks: newest, most, bar: c.bar() }; c.me._clearAttachHold(); pass(30000); return r;
}
{ const r = await longLoad(PAGE_WS); ok(r.landed === 1 && r.asks === 3 && r.most === 1 && r.bar === '' && clock.jobs.size === 0, 'answered «not read yet» twice, then a history that loads for 25 seconds: it lands, with one ask out at any time', [r, clock.jobs.size]); }

console.log('⑧ a new window and its history');
{ const later = (T, text, msgs, more = () => { }) => { const ws = socketOf(P), w = windowOf(T, text, ws, 'sess-1'), at = []; w.me.replayHistory('old 1\r\nold 2\r\n'); for (const m of msgs) ws._dispatch({ sessionId: 'sess-1', ...m }); at.push(w.screen()); more(w); pass(1000); at.push(w.screen()); ws._dispatch({ sessionId: 'sess-1', type: 'output', data: 'then\r\n' }); return { early: at[0], all: w.screen(), w, still: [w.me._suppressWaiting, w.me._replaying] }; };
  const says = (...l) => l.map((data) => ({ type: 'output', data: `${data}\r\n` })), plain = later(TS, TERM, says('new 1', 'new 2'));
  ok(plain.early === '' && plain.all === 'old 1\r\nold 2\r\nnew 1\r\nnew 2\r\nthen\r\n' && J(plain.still) === '[false,false]', 'what the program says while the window waits for its size stands behind the history, in its order', plain.all);
  const quiet = later(TS, TERM, []); ok(quiet.all === 'old 1\r\nold 2\r\nthen\r\n', 'where it says nothing the history stands alone', quiet.all);
  const over = later(TS, TERM, [...says('last words'), { type: 'error', code: GONE[0], message: 'made' }]); ok(over.early.startsWith('old 1\r\nold 2\r\nlast words\r\n') && over.early.indexOf('Session ended') > 0 && over.all.split('old 1').length === 2, 'the word that the conversation is over stands behind it too, and the history is written once', over.early);
  const anew = later(TS, TERM, [...says('new 1'), { type: 'attached', buffer: 'old 1\r\nold 2\r\nnew 1\r\n' }]); ok(anew.all === 'old 1\r\nold 2\r\nnew 1\r\nthen\r\n', 'a history that comes anew takes the place of the one that was still to be written', anew.all);
  const shut = later(TS, TERM, says('new 1'), (w) => w.me.dispose()); ok(shut.all === '', 'a window that is closed meanwhile writes nothing', shut.all);
  const rash = anchored(TERM, "if (msg.type === 'output' && typeof this._behind === 'string') { this._behind += msg.data; return; }", '', 'it writes at once what it hears'), red = later((await pageModule('src/lib/terminal.js', rash)).TerminalSession, rash, says('new 1')); ok(red.all.startsWith('new 1\r\nold 1'), 'RED (it writes at once what it hears): the newest line stands above the oldest', red.all); }

console.log('⑦ RED');
{ const M = mutantCopies('terminal-errors', REPO), blind = hubOf(M.load('src/ws-handler.js', anchored(HUB, "const waits = require('./server/session-meta-verdict.js').listedFor(activeSessions, data.sessionId)", 'const waits = null', 'nobody looks at the listings'), 'blind')); blind.listed('cw-5', 'files', 'sess-5'); const w = opened(blind, TS, TERM, 'sess-5'); await w.rest(); ok(w.win.exited && w.overlay(), 'RED: a hub that does not look at its listings says «not found», and the window calls a running conversation ended', w.screen());
  const any = anchored(TERM, 'if (isConversationGone(msg)) {', 'if (true) {', 'every error is the end'), { TerminalSession: A } = await pageModule('src/lib/terminal.js', any), r = heardBy(A, any, [{ type: 'error', message: 'Internal error handling resize' }]); ok(r.ended && r.overlay, 'RED: a window that takes every error for the end is ended by a fault inside the hub', r.screen);
  const deaf = anchored(PAGE_WS, 'const timer = setTimeout(now, READ_AGAIN_MS, false); ws.onGlobal(onList); ws.onStateChange(onState);', 'const timer = 0;', 'it is not asked for again'), { TerminalSession: D } = await pageModule('src/lib/terminal.js', TERM, { './ws.js': deaf }), hub = hubOf(); hub.listed('cw-5', 'files', 'sess-5'); const d = opened(hub, D, TERM, 'sess-5'); await d.rest(); readNow(hub, 'cw-5', 'sess-5'); pass(60000); d.ws.heard(hub.list()); await d.rest(); ok(d.asks() === 1 && d.line() !== null, 'RED: a window that does not ask again stands there for ever', [d.asks(), d.line()]); d.me.dispose();
  const eager = anchored(PAGE_WS, 'now = (named) => { off(); ask(named); };', 'now = (named) => ask(named);', 'an ask does not end the wait'), { TerminalSession: E } = await pageModule('src/lib/terminal.js', TERM, { './ws.js': eager }), many = await slow(E, TERM); ok(many > 20, 'RED: a window that goes on asking while it is being answered puts each ask in the place of the one before', many);
  const never = await longLoad(eager, false); ok(never.landed === 0 && never.most > 1, 'RED: …and a chat window that asks so never gets a long history', never);
  const mute = laid(ROUTE.replace(/standsFor: [^\n]*\n/, '')); ok(mute.did.some(([road]) => road === 'history') && mute.stopped.join() === 'c-41' && mute.did.filter(([road]) => road === 'attach').length === 1, 'RED: a list that does not say which window a listing is: the page lays a history, and offers to resume what runs', mute);
  const loud = anchored(TERM, 'if (!this._unread) this.ws.send(', 'this.ws.send(', 'keys go on'), { TerminalSession: L } = await pageModule('src/lib/terminal.js', loud), hub2 = hubOf(); hub2.listed('cw-5', 'files', 'sess-5'); const l = opened(hub2, L, loud, 'sess-5'); await l.rest(); l.me._type('ls\r'); await l.rest(); ok(l.keys() === 1 && hub2.typed.length === 0, 'RED: a window that hands keys on sends them to nobody', [l.keys(), hub2.typed]); l.me.dispose();
  const c = await chatOver(anchored(CHAT, "if (msg.code === 'session-meta-unread' && !this._readOnly && /^sess-/.test(this.sessionId)) {", 'if (false) {', 'a chat window without its hold'), [UNREAD('files')]); ok(c.did.includes('read-only') && c.me._readOnly === true, 'RED: a chat window without its hold turns read-only over a conversation that runs', c.did); }
console.log('⑨ one terminal on windows of two sizes says so in the reader\'s language');
{ // the page's own method over a stand-in box; its words are asked of the two dictionaries by their English form
  const said = (eff, fits, { clients = 2, over = false } = {}) => { const find = (e, q) => e.children.find((c) => (q[0] === '.' ? c.className === q.slice(1) : c.tagName === q.toUpperCase())) || null, el = (tag) => { const e = elementOf(tag); e.querySelector = (q) => find(e, q); return e; }, box = el('div'), doc = globalThis.__teDocument.createElement; box.getBoundingClientRect = () => ({ left: 0, top: 0, right: 900, bottom: 600, width: 900 });
    globalThis.__teDocument.createElement = el; try { TS.prototype._updateCapIndicator.call({ terminal: { cols: eff[0], rows: eff[1], element: { parentElement: box, querySelector: () => ({ getBoundingClientRect: () => ({ left: 0, top: 0, right: 600, bottom: 300, height: 300 }) }) } }, fitAddon: { proposeDimensions: () => ({ cols: fits[0], rows: fits[1] }) }, _effectiveSize: { cols: eff[0], rows: eff[1] }, _effectiveClients: clients, _effOverride: over, sessionId: 's', ws: { send() { } } }); } finally { globalThis.__teDocument.createElement = doc; }
    const says = box.children.find((c) => c.children.length); return says ? [...says.children.map((c) => c.textContent), says.title || ''] : []; };   // the badge, or what lies over the window: the two hatched strips beside a badge say nothing
  const smaller = said([80, 20], [120, 40]), mine = said([120, 40], [120, 40], { over: true }), taken = said([160, 50], [120, 40], { over: true }), alone = said([120, 40], [120, 40], { clients: 1 });
  ok(J(smaller.slice(0, 2)) === J(['80×20 — limited by a smaller client', 'Use my size']) && /80×20; this window fits 120×40/.test(smaller[2]) && J(mine.slice(0, 2)) === J(['Size override active (120×40)', 'Release']) && J(taken.slice(0, 2)) === J(['Taken over by a larger client (160×50 — this window fits 120×40)', 'Resume here']) && alone.length === 0, '⑨ smaller than this window, held at this window\'s size, larger than it: each says so with its button; one window alone says nothing', { smaller, mine, taken, alone });
  const body = between(TERM, '  _updateCapIndicator() {'), keys = [...body.matchAll(/\bt\('((?:[^'\\]|\\.)+)'/g)].map((m) => m[1].replace(/\\'/g, "'")), bare = [...body.matchAll(/(?:textContent|title) =\s*(['`])/g)].length;
  ok(keys.length === 8 && keys.every((k) => zh[k] && ja[k] && zh[k] !== k && ja[k] !== k) && bare === 0, '⑨ all eight of its words stand in both dictionaries, and none is written past them', { keys: keys.filter((k) => !(zh[k] && ja[k])), n: keys.length, bare }); }

report();
