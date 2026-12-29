#!/usr/bin/env node
// test-signin-card-ui — the humane sign-in CARD rendered for real (lane door-signin-card):
// the REAL src/lib/signin-card.js (esbuild-bundled for node, utils/i18n/icons stubbed, the PURE
// src/signin-model.js kept) driven over a lean DOM + a stub fetch + a stub WS, English. Covers the
// five card states, the paste-code flow, the finalize, and the chat's «Send my message again».
//   ① no-login → a «Sign in with Claude» button; starting creates a subscription then the sign-in
//   ② a url push → an «Open the sign-in page» link (href = the server URL, new tab) + a code box
//   ③ a pasted code → POST …/signin/code with exactly { code } (and nowhere else)
//   ④ connected → finalize (POST …/finalize); with a waiting message, «Send my message again» → onResend
//   ⑤ failed → the reason is shown + a Try again button
//   ⑥ a STALE snapshot (older rev of the same run) never repaints over a newer one
// THE VERIFY ROUND (lane door-signin-fixes — each leg below was RED on 959d583e):
//   ⑦ claim 4: closing the card mid-sign-in sends DELETE …/signin (keepalive) — also when it closes
//      while the start is in flight; a card whose sign-in ended sends nothing
//   ⑧ the page HOLDS its run over its socket (claude-signin-hold), again after a reconnect, and reads
//      what it missed (a run the hub ended while it was away shows the start button)
//   ⑨ claim 5: «Send my message again» sends ONCE (a later re-render offers no second press);
//      nothing waiting ⇒ «Connected», no button
//   ⑩ debris: «Try again» reuses the card's own never-signed-in account (ONE create over three
//      attempts; the create asks for the sign-in row); a reused account that is gone → one fresh
//   ⑪ claim 5: chat-view's waiting-text method (read off its source, run over _messages): an answered
//      history → nothing; a waiting turn with an image → its words; an image alone → nothing, never
//      an older turn; the CLI's own «Not logged in» record is not an answer
//   ⑫ claim 8: chat-view's exited branch run over a stub view — a local Claude death → the card; a
//      Codex or a remote-host death → the old terminal bar and its words
// THE REAL SCREEN (lane signin-card-real-screen, 2.369.345 — every leg below RED on c8aa8820):
//   ⑬ a LIVE run never offers a pressable «Sign in» (starting = a DISABLED button that says so; a stray
//      press is a no-op); a run already live is JOINED (no second account) and a joined card's close
//      leaves the run to its starter; the RAW SCREEN: the cue → the CLI's own screen (RawScreen on
//      …/signin/screen) with the code box below; 「切换原始画面」 always there; a recognised state flips
//      the parsed view back; rawFirst (the tour's terminal road) starts on the raw screen and stays;
//      a first sign-in made the default → the card says so
//   ⑭ the chat: the CLI's LIVE «Not logged in» (`signin-wall`) → the card (one per conversation);
//      «Send my message again» on a live wall STOPS the CLI first (kill → exited → resume); «/login»
//      typed → the card (Codex / remote: the CLI's own answer); the server consumer names the record
//   ⑮ the ✕ (row B-5e94): the card of a typed «/login» can be left, a sign-in under way ends with it; at a
//      wall, where it stands in the box's place, there is none, and the card of the tour never has one
//   ⑯ a pasted code (主开发 r19169) stands while the card is drawn anew, the keys and the caret with it; not in the box of
//      another sign-in; a refused one is marked whole; a sign-in the hub knows no more leaves a way on. Its REDS: copies of
//      the card, each with one of these lines taken out
import { anchored } from './scratch.mjs';
import { createRequire } from 'module';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const esbuild = require('esbuild');
let pass = 0, fail = 0;
const ok = (c, name, info) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + name); } else { fail++; console.log('  ✗ ' + name); if (info !== undefined) console.log('    ', JSON.stringify(info).slice(0, 400)); } };
const flush = () => new Promise((r) => setTimeout(r, 0));

const stubs = {
  'utils.js': `export const escHtml = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
    export const fetchJson = (...a) => globalThis.__fetchJson(...a);
    export const showToast = (...a) => { (globalThis.__toasts ||= []).push(a); };
    export const copyText = (s) => { globalThis.__copied = s; };
    export const lastPersonAct = () => globalThis.__act || null, pageClock = () => performance.now();`,
  'i18n.js': `export const t = (s, p) => { let x = String(s); if (p) x = x.replace(/\\{(\\w+)\\}/g, (m, k) => (p[k] !== undefined ? String(p[k]) : m)); return x; };`,
  'icons.js': `export const UI_ICONS = new Proxy({}, { get: () => '' });`,
  'raw-screen.js': `export class RawScreen { constructor(o) { this.o = o; this.started = 0; this.stopped = 0; (globalThis.__raws ||= []).push(this); } mount(el) { this.el = el; return this; } start() { this.started++; } stop() { this.stopped++; } destroy() { this.destroyed = true; } }`,
};
/** the card, bundled; `edits` = a copy of it: [file of src/lib, what stands there, what stands there instead, the red's name] */
const cardOf = async (...edits) => { const out = await esbuild.build({
  entryPoints: [path.join(ROOT, 'src/lib/signin-card.js')], bundle: true, format: 'cjs', platform: 'node', write: false, logLevel: 'silent',
  plugins: [{ name: 'stubs', setup(b) {
    b.onResolve({ filter: /^\.\/(utils|i18n|icons|raw-screen)\.js$/ }, (a) => (/\/(signin-card|late-focus)\.js$/.test(a.importer) ? { path: path.basename(a.path), namespace: 'stub' } : null));
    b.onLoad({ filter: /.*/, namespace: 'stub' }, (a) => ({ contents: stubs[a.path], loader: 'js', resolveDir: ROOT }));
    for (const [file, was, to, red] of edits) b.onLoad({ filter: new RegExp(`/src/lib/${file.replace('.', '\\.')}$`) }, (a) => ({ contents: anchored(fs.readFileSync(a.path, 'utf8'), was, to, red), loader: 'js' }));
  } }],
}); const at = path.join(tmp, `signin-card${edits.length ? `-${++copies}` : ''}.cjs`); fs.writeFileSync(at, out.outputFiles[0].text); return require(at).SignInCard; };
let copies = 0; const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-card-ui-signin-'));   // r1213: never the sign-in card's own scratch shape (vs-signin-…, which a hub's start sweep judges — src/temp-sweepers.js)
const SignInCard = await cardOf();

class Node {
  constructor() { this.listeners = {}; this.value = ''; this.selectionStart = this.selectionEnd = 0; }
  focus() { document.activeElement = this; }
  setSelectionRange(a, b) { this.selectionStart = a; this.selectionEnd = b; }
  select() { this.setSelectionRange(0, this.value.length); }
  addEventListener(t, fn) { (this.listeners[t] ||= []).push(fn); }
  fire(t, ev = {}) { for (const fn of this.listeners[t] || []) fn({ currentTarget: this, preventDefault() { }, ...ev }); }
  click() { if (!this.disabled) this.fire('click'); } // a real DOM never clicks a disabled button
}
class Host {
  constructor() { this._html = ''; this._nodes = {}; this.classList = { add() { }, remove() { }, contains: () => false }; }
  set innerHTML(v) {
    if (this.contains(document.activeElement)) document.activeElement = document.body;   // what had the keys is gone
    this._html = v; this._nodes = {};
    for (const m of v.matchAll(/<[^>]*data-act="([^"]+)"[^>]*>/g)) { const n = new Node(); n.disabled = /\sdisabled[\s>]/.test(m[0]); n.text = (v.slice(v.indexOf(m[0]) + m[0].length).match(/^([^<]*)/) || [])[1]; this._nodes['[data-act="' + m[1] + '"]'] = n; }
    if (/signin-code-input/.test(v)) { const n = new Node(); n.disabled = /signin-code-input[^>]*\sdisabled[\s>]/.test(v); this._nodes['.signin-code-input'] = n; }
    if (/signin-raw-host/.test(v)) this._nodes['.signin-raw-host'] = { kids: [], appendChild(n) { this.kids.push(n); } };
  }
  get innerHTML() { return this._html; }
  querySelector(sel) { return this._nodes[sel] || null; }
  contains(n) { return Object.values(this._nodes).includes(n); }
  closest() { return null; }
}
function makeWs() { let cb = null; return { onGlobal: (fn) => { cb = fn; return () => { cb = null; }; }, push: (signin) => cb && cb({ type: 'claude-signin', signin }) }; }
function fetchStub(routes) { const calls = []; globalThis.__fetchJson = async (url, opts = {}) => { calls.push({ url, method: opts.method, body: opts.body ? JSON.parse(opts.body) : null }); return routes(url); }; return calls; }
const SIGNIN = (phase, extra = {}) => ({ accountId: 'acc-x', id: 'si-1', phase, rev: extra.rev || 1, url: extra.url || null, error: extra.error || null, email: extra.email || null, startedAt: 1, rawHint: extra.rawHint || null });
globalThis.document = globalThis.document || { createElement: () => ({ appendChild() { }, remove() { } }), querySelectorAll: () => [], body: {} }; document.activeElement = document.body; // the raw screen's host element, and who has the keys
const URL = 'https://claude.ai/oauth/authorize?code=true&state=zz';

// ①②③④ the happy path with a waiting message
{
  let resent = 0;
  const calls = fetchStub((url) => {
    if (url === '/api/accounts/subscription') return { id: 'acc-x' };
    if (url === '/api/accounts/acc-x/signin') return { signin: SIGNIN('url', { url: URL, rev: 1 }) };
    if (url === '/api/accounts/acc-x/signin/code') return { signin: SIGNIN('connecting', { url: URL, rev: 2 }) };
    if (url === '/api/accounts/subscription/acc-x/finalize') return { loggedIn: true, email: 'me@co.example' };
    return { ok: true };
  });
  const ws = makeWs();
  const host = new Host();
  const card = new SignInCard({ ws, hasWaiting: () => true, onResend: () => { resent++; } });
  card.mount(host);
  ok(gateOf(/Sign in with Claude/.test(host.innerHTML)) && verdictOf(host.querySelector('[data-act="begin"]')), '① no-login shows a Sign in with Claude button', host.innerHTML.slice(0, 80));

  await card._begin();
  ok(gateOf(calls.some((c) => c.url === '/api/accounts/subscription' && c.method === 'POST')) && verdictOf(calls.some((c) => c.url === '/api/accounts/acc-x/signin' && c.method === 'POST')), '① begin creates a subscription then starts the sign-in', calls.map((c) => c.url));
  ok(gateOf(/href="https:\/\/claude\.ai\/oauth/.test(host.innerHTML)) && gateOf(/target="_blank"/.test(host.innerHTML)) && !!host.querySelector('.signin-code-input'), '② a url shows an Open-the-sign-in-page link + a code box', host.innerHTML.slice(0, 180));

  const codeNode = host.querySelector('.signin-code-input');
  if (codeNode) { codeNode.value = '  mycode#state  '; host.querySelector('[data-act="code"]').click(); await flush(); }
  const codeCall = calls.find((c) => c.url === '/api/accounts/acc-x/signin/code');
  ok(gateOf(codeCall) && gateOf(codeCall.body) && codeCall.body.code === 'mycode#state', '③ the pasted code (trimmed) is POSTed to …/signin/code', codeCall);

  ws.push(SIGNIN('connected', { rev: 3 }));
  await flush(); await flush();
  ok(verdictOf(calls.some((c) => c.url === '/api/accounts/subscription/acc-x/finalize')), '④ connected → finalize is called', calls.map((c) => c.url));
  ok(gateOf(/Connected/.test(host.innerHTML)) && verdictOf(/me@co\.example/.test(host.innerHTML)), '④ the card shows Connected as the e-mail', host.innerHTML.slice(0, 160));
  const resend = host.querySelector('[data-act="resend"]');
  ok(!!resend, '④ a waiting message shows «Send my message again»', host.innerHTML.slice(0, 200));
  if (resend) resend.click();
  ok(resent === 1, '④ one press fires onResend (the chat re-sends the waiting turn)');
  ok(calls.filter((c) => JSON.stringify(c.body || {}).indexOf('mycode') >= 0).length === 1, '③ the code rides only the /signin/code request', calls.map((c) => c.body));
}

// ⑤ failed state
{
  fetchStub((url) => (url === '/api/accounts/subscription' ? { id: 'acc-x' } : url === '/api/accounts/acc-x/signin' ? { signin: SIGNIN('starting') } : { ok: true }));
  const ws = makeWs(); const host = new Host();
  const card = new SignInCard({ ws, hasWaiting: () => false });
  card.mount(host);
  await card._begin();
  ws.push(SIGNIN('failed', { error: 'OAuth error: the code was rejected', rev: 2 }));
  ok(gateOf(/OAuth error: the code was rejected/.test(host.innerHTML)) && !!host.querySelector('[data-act="begin"]'), '⑤ failed shows the reason + a Try again button', host.innerHTML.slice(0, 180));
}

// ⑥ a stale snapshot never repaints over a newer one
{
  fetchStub((url) => (url === '/api/accounts/subscription' ? { id: 'acc-x' } : url === '/api/accounts/acc-x/signin' ? { signin: SIGNIN('url', { url: URL, rev: 5 }) } : { ok: true }));
  const ws = makeWs(); const host = new Host();
  const card = new SignInCard({ ws, hasWaiting: () => false });
  card.mount(host);
  await card._begin();
  const before = host.innerHTML;
  ws.push(SIGNIN('starting', { rev: 2 })); // an older publication of the same run
  ok(host.innerHTML === before && verdictOf(/signin-code-input/.test(host.innerHTML)), '⑥ an older-rev snapshot of the same run is ignored (no repaint back to starting)', host.innerHTML.slice(0, 80));
}

// ── THE VERIFY ROUND (lane door-signin-fixes — each leg below was RED on 959d583e) ──
const leg = async (name, fn) => { try { await fn(); } catch (e) { fail++; console.log('  ✗ ' + name + ' — threw: ' + String((e && e.message) || e).slice(0, 200)); } };
const flush3 = async () => { await flush(); await flush(); await flush(); };
// a WS stub that also takes sends and state listeners (the reconnect road)
function makeWs2() { let cb = null; const sent = [], states = []; return { sent, onGlobal: (fn) => { cb = fn; return () => { cb = null; }; }, push: (signin) => cb && cb({ type: 'claude-signin', signin }), send: (m) => sent.push(m), onStateChange: (h) => states.push(h), offStateChange: (h) => { const i = states.indexOf(h); if (i >= 0) states.splice(i, 1); }, reconnect: () => states.slice().forEach((h) => h(true)), get live() { return !!cb; } }; }
function fetchStub2(routes) { const calls = []; globalThis.__fetchJson = async (url, opts = {}) => { calls.push({ url, method: opts.method || 'GET', keepalive: !!opts.keepalive, body: opts.body ? JSON.parse(opts.body) : null }); await flush(); return routes(url, opts); }; return calls; }
const happy = (url, opts) => (url === '/api/accounts/subscription' ? { id: 'acc-x' } : url === '/api/accounts/acc-x/signin' && opts.method === 'POST' ? { signin: SIGNIN('url', { url: URL, rev: 1 }) } : url === '/api/accounts/subscription/acc-x/finalize' ? { loggedIn: true, email: 'me@co.example' } : { ok: true });
const deletes = (calls) => calls.filter((c) => c.method === 'DELETE' && c.url === '/api/accounts/acc-x/signin');

// ⑦ claim 4 (client): closing the card ends its sign-in
await leg('⑦', async () => {
  const calls = fetchStub2(happy); const ws = makeWs2(); const host = new Host();
  const card = new SignInCard({ ws }); card.mount(host);
  host.querySelector('[data-act="begin"]').click(); await flush3();
  ok(verdictOf(/signin-code-input/.test(host.innerHTML)), '⑦ (setup) the sign-in is running (url shown, the code box up)');
  card.destroy(); await flush();
  ok(!ws.live, '⑦ destroy unsubscribes the WS');
  const d = deletes(calls);
  ok(d.length === 1 && verdictOf(d[0].keepalive), '⑦ CLAIM 4: destroying the card mid-sign-in sends DELETE /api/accounts/:id/signin (keepalive)', calls.map((c) => c.method + ' ' + c.url));
  // CONTROL: a card whose sign-in already ended sends nothing
  const c2 = fetchStub2(happy); const ws2 = makeWs2(); const h2 = new Host();
  const card2 = new SignInCard({ ws: ws2 }); card2.mount(h2);
  await card2._begin(); ws2.push(SIGNIN('connected', { rev: 3 })); await flush3();
  card2.destroy(); await flush();
  ok(deletes(c2).length === 0, '⑦ CONTROL: a card closed after its sign-in ended sends no DELETE', c2.map((c) => c.method + ' ' + c.url));
  // closed while the start was in flight: the DELETE follows the start's answer
  const c3 = fetchStub2(happy); const h3 = new Host();
  const card3 = new SignInCard({ ws: makeWs2() }); card3.mount(h3);
  const p = card3._begin(); card3.destroy(); await p; await flush();
  ok(deletes(c3).length === 1, '⑦ a card closed while its sign-in was starting cancels it once the start answers', c3.map((c) => c.method + ' ' + c.url));
});

// ⑧ the page holds its run over its socket — again after a reconnect, and learns what it missed
await leg('⑧', async () => {
  let getAnswer = { signin: SIGNIN('url', { url: URL, rev: 1 }) };
  const calls = fetchStub2((url, opts) => (url === '/api/accounts/acc-x/signin' && (opts.method || 'GET') === 'GET' ? getAnswer : happy(url, opts)));
  const ws = makeWs2(); const host = new Host();
  const card = new SignInCard({ ws }); card.mount(host);
  await card._begin(); await flush();
  const holds = () => ws.sent.filter((m) => m && m.type === 'claude-signin-hold');
  ok(holds().length === 1 && holds()[0].accountId === 'acc-x' && holds()[0].id === 'si-1', '⑧ the started run is HELD over the page’s socket (claude-signin-hold {accountId, id})', ws.sent);
  getAnswer = { signin: SIGNIN('cancelled', { rev: 9 }) }; // the hub ended it while the page was away
  ws.reconnect(); await flush3();
  ok(holds().length === 2, '⑧ a reconnected socket holds it again', ws.sent);
  ok(gateOf(calls.some((c) => c.method === 'GET' && c.url === '/api/accounts/acc-x/signin')) && !!host.querySelector('[data-act="begin"]') && !host.querySelector('.signin-code-input'), '⑧ … and reads what it missed: a run ended while away shows the start button, not a dead code box', host.innerHTML.slice(0, 160));
  card.destroy();
  ws.reconnect(); await flush();
  ok(holds().length === 2, '⑧ a destroyed card holds nothing on a later reconnect');
});

// ⑨ claim 5 (the card): the re-send is pressed ONCE; nothing waiting ⇒ «Connected», no button
await leg('⑨', async () => {
  fetchStub2(happy); const ws = makeWs2(); const host = new Host(); let resent = 0;
  const card = new SignInCard({ ws, hasWaiting: () => true, onResend: () => { resent++; } }); card.mount(host);
  await card._begin(); ws.push(SIGNIN('connected', { rev: 3 })); await flush3();
  const r = host.querySelector('[data-act="resend"]');
  r.click(); r.click();
  ok(resent === 1, '⑨ a double press → ONE re-send', { resent });
  ws.push(SIGNIN('connected', { rev: 4 })); await flush(); // a later snapshot of the same run re-renders
  ok(!host.querySelector('[data-act="resend"]'), '⑨ a later re-render offers no second re-send', host.innerHTML.slice(0, 200));
  fetchStub2(happy); const ws2 = makeWs2(); const h2 = new Host();
  const card2 = new SignInCard({ ws: ws2, hasWaiting: () => false, onResend: () => { resent++; } }); card2.mount(h2);
  await card2._begin(); ws2.push(SIGNIN('connected', { rev: 3 })); await flush3();
  ok(gateOf(/Connected/.test(h2.innerHTML)) && !h2.querySelector('[data-act="resend"]'), '⑨ nothing waiting ⇒ the card says «Connected» with NO re-send button', h2.innerHTML.slice(0, 200));
  // 主开发 r17530 (7): …and a message that comes to be known later (the person was far up in the conversation) is offered then; before the sign-in is done there is nothing to offer it on
  let waits = false, told = 0; const ws3 = makeWs2(), h3 = new Host(), card3 = new SignInCard({ ws: ws3, hasWaiting: () => waits, onResend: () => { resent++; }, onConnected: () => { told++; } }); card3.mount(h3);
  const before = h3.innerHTML; card3.waitingCame(); const early = h3.innerHTML === before && told === 0; await card3._begin(); ws3.push(SIGNIN('connected', { rev: 3 })); await flush3(); const none = !h3.querySelector('[data-act="resend"]') && told === 1; waits = true; card3.waitingCame();
  ok(early && none && !!h3.querySelector('[data-act="resend"]') && told === 2, '⑨ the message that waits comes to be known after «Connected»: the button is there from then on, and the owner is asked once more what follows (nothing waits: a live conversation is started again on its new login)', { early, none, told, html: h3.innerHTML.slice(0, 200) });
});

// ⑩ debris (the card): «Try again» reuses the card's own never-signed-in account
await leg('⑩', async () => {
  const calls = fetchStub2(happy); const ws = makeWs2(); const host = new Host();
  const card = new SignInCard({ ws }); card.mount(host);
  for (let i = 0; i < 3; i++) {
    host.querySelector('[data-act="begin"]').click(); await flush3();
    ws.push(SIGNIN('failed', { error: 'OAuth error: the code was rejected', rev: 10 + i, id: 'si-' + i })); await flush();
  }
  const creates = calls.filter((c) => c.url === '/api/accounts/subscription');
  const starts = calls.filter((c) => c.url === '/api/accounts/acc-x/signin' && c.method === 'POST');
  ok(creates.length === 1 && starts.length === 3, '⑩ three attempts (Sign in + Try again ×2) → ONE account created, three sign-ins on it', { creates: creates.length, starts: starts.length });
  ok(gateOf(creates[0]) && gateOf(creates[0].body) && creates[0].body.signin === true, '⑩ the card asks for the sign-in row ({signin:true}: the server reuses an idle one too)', creates[0]);
  // the reused account is gone (swept) → a fresh one, once
  const c2 = fetchStub2((url, opts) => (url === '/api/accounts/acc-x/signin' && opts.method === 'POST' && c2.filter((c) => c.url === '/api/accounts/subscription').length === 0 ? { error: 'unknown account: acc-x', code: 'unknown_account' } : happy(url, opts)));
  host.querySelector('[data-act="begin"]').click(); await flush3();
  ok(c2.filter((c) => c.url === '/api/accounts/subscription').length === 1 && verdictOf(/signin-code-input/.test(host.innerHTML)), '⑩ a reused account that is gone → ONE fresh account, the sign-in runs', c2.map((c) => c.method + ' ' + c.url));
});

// ⑪ claim 5 (the chat): what «Send my message again» re-sends — chat-view's own method, read off the source
const M = require(path.join(ROOT, 'src/signin-model.js'));
const CV = fs.readFileSync(path.join(ROOT, 'src/lib/chat-view.js'), 'utf8');
const methodBody = (name) => { const at = CV.indexOf('\n  ' + name + '() {'); if (at < 0) return null; let i = CV.indexOf('{', at), depth = 0; for (let j = i; j < CV.length; j++) { if (CV[j] === '{') depth++; else if (CV[j] === '}' && --depth === 0) return CV.slice(i + 1, j); } return null; };
await leg('⑪', async () => {
  const show = methodBody('_showSignInCard') || '';
  const name = (show.match(/this\._waitingText = this\.(\w+)\(\)/) || [])[1];
  const body = name && methodBody(name);
  ok(!!body, '⑪ (setup) the chat’s waiting-text method is read off _showSignInCard', name);
  const fn = new Function('waitingTurnOf', 'return function () {' + body + '}')(M.waitingTurnOf);
  const U = (text, extra = {}) => ({ role: 'user', typed: true, content: [{ type: 'text', text }], ...extra });
  const A = (text, extra = {}) => ({ role: 'assistant', content: [{ type: 'text', text }], meta: { model: 'claude-fable-5', usage: { input_tokens: 3, output_tokens: 2 } }, ...extra });
  const W = (msgs) => fn.call({ _messages: msgs, _awayFromEnd: () => false });   // a page at the conversation's end (far up: test-chat-away-readers §4)
  ok(W([U('deploy to prod'), A('Deployed.')]) === '', '⑪ CLAIM 5: an ANSWERED history (a resume that dies at boot) has nothing waiting — no re-send', W([U('deploy to prod'), A('Deployed.')]));
  const img = [U('rename these files'), A('ok'), { role: 'user', typed: true, content: [{ type: 'image', mediaType: 'image/png', data: 'AAAA' }, { type: 'text', text: 'what is in this picture?' }] }];
  ok(W(img) === 'what is in this picture?', '⑪ CLAIM 5: a waiting turn with an image → THAT turn’s words', W(img));
  const imgOnly = [U('rename these files'), A('ok'), { role: 'user', typed: true, content: [{ type: 'image', mediaType: 'image/png', data: 'AAAA' }] }];
  ok(W(imgOnly) === '', '⑪ CLAIM 5: a waiting turn of an image alone → nothing to re-send, NEVER an older message', W(imgOnly));
  ok(W([U('old'), A('done'), U('waiting one')]) === 'waiting one', '⑪ a waiting plain turn → that text');
  const refused = [U('old'), A('done'), U('waiting one'), { role: 'assistant', content: [{ type: 'text', text: 'Not logged in · Please run /login' }], meta: { model: null, usage: { input_tokens: 0, output_tokens: 0 } } }];
  ok(W(refused) === 'waiting one', '⑪ the CLI’s own «Not logged in» record is not an answer — the turn before it is still waiting', W(refused));
  const notes = [U('do x'), A('done'), { role: 'user', originKind: 'task-notification', content: [{ type: 'text', text: '<task-notification>…' }] }, { role: 'user', imageAttachment: true, synthetic: true, content: [{ type: 'image', data: 'B' }] }];
  ok(W(notes) === '', '⑪ a notification / the CLI’s page images after an answer are no waiting turn', W(notes));
  ok(W([A('hello')]) === '', '⑪ CONTROL: no user turn → nothing');
  ok(verdictOf(/_resendWaiting\(at\) \{[\s\S]{0,960}this\._waitingText = ''/.test(CV)), '⑪ the chat consumes the waiting text when it re-sends (sent once)');
});

// ⑫ claim 8: which wall a chat's «not logged in» gets — chat-view's own branch, run over a stub view
await leg('⑫', async () => {
  const at = CV.indexOf("if (msg.reason === 'not_logged_in'");
  const end = CV.indexOf('} else {\n          // Classified death detail', at);
  ok(at > 0 && end > at, '⑫ (setup) the exited branch is read off chat-view.js');
  const code = CV.slice(at, end) + '}';
  const CAPS = require(path.join(ROOT, 'src/backend-caps.js'));
  const wall = methodBody('_signinWall'); // the view's own verdict call (absent on a tree that has none)
  const run = (ids) => { const calls = []; const view = { _getSessionIds: () => ids, _setReadOnly: () => calls.push('readonly'), _showSignInCard: () => calls.push('card'), _showLoginBar: () => calls.push('terminal-bar'), _renderers: { appendSystem: (s) => calls.push('system: ' + s) } };
    if (wall) view._signinWall = new Function('signinWallOf', 'capsOf', 'return function () {' + wall + '}')(M.signinWallOf, CAPS.capsOf);
    new Function('msg', 't', code).call(view, { reason: 'not_logged_in' }, (s) => s); return calls; };
  const local = run({ backend: 'claude', host: null }), codex = run({ backend: 'codex', host: null }), remote = run({ backend: 'claude', host: 'h-remote' });
  ok(gateOf(local.includes('card')) && !local.includes('terminal-bar'), '⑫ a LOCAL Claude conversation’s death shows the sign-in card', local);
  ok(!codex.includes('card') && gateOf(codex.includes('terminal-bar')) && verdictOf(codex.includes('system: Not logged in — please log in to continue.')), '⑫ CLAIM 8: a Codex death keeps the terminal road and its words (no Claude card)', codex);
  ok(!remote.includes('card') && verdictOf(remote.includes('terminal-bar')), '⑫ CLAIM 8: a remote-host death keeps the terminal road (the card drives the LOCAL hub’s account only)', remote);
  const bar = methodBody('_showLoginBar') || '';
  ok(gateOf(/Claude CLI is not logged in\. Open a terminal to run \/login, then retry\./.test(bar)) && gateOf(/Open Login Terminal/.test(bar)) && verdictOf(/_resumeAndClose\(\)/.test(bar)), '⑫ the terminal road is the old bar (its words, Open Login Terminal, Retry)', bar.slice(0, 120));
  const zh = fs.readFileSync(path.join(ROOT, 'src/lib/i18n-zh.js'), 'utf8'), ja = fs.readFileSync(path.join(ROOT, 'src/lib/i18n-ja.js'), 'utf8');
  ok(verdictOf(['Claude CLI is not logged in. Open a terminal to run /login, then retry.', 'Not logged in — please log in to continue.', 'Open Login Terminal'].every((k) => zh.includes(JSON.stringify(k) + ':') && ja.includes(JSON.stringify(k) + ':'))), '⑫ its words keep their zh + ja');
});

// ⑬ THE REAL SCREEN (the card)
await leg('⑬', async () => {
  // starting: a DISABLED button that says it is starting; a stray press / a direct begin is a no-op
  let calls = fetchStub2((url, opts) => (url === '/api/accounts/subscription' ? { id: 'acc-x' } : url === '/api/accounts/acc-x/signin' && opts.method === 'POST' ? { signin: SIGNIN('starting') } : { ok: true }));
  let ws = makeWs2(); let host = new Host();
  let card = new SignInCard({ ws }); card.mount(host);
  host.querySelector('[data-act="begin"]').click(); await flush3();
  const b = host.querySelector('[data-act="begin"]');
  ok(gateOf(b) && b.disabled === true && verdictOf(/Starting the sign-in…/.test(host.innerHTML)), '⑬ a LIVE run starting → the button is DISABLED and says «Starting the sign-in…» (never a second press)', host.innerHTML.slice(0, 260));
  const n0 = calls.length;
  b.click(); await card._begin(); await flush3();
  ok(calls.length === n0, '⑬ a press (or a direct begin) on a live run sends nothing — no second account, no second run', calls.slice(n0).map((c) => c.method + ' ' + c.url));
  ok(!!host.querySelector('[data-act="raw"]'), '⑬ 「切换原始画面」 is there while it starts (always present while a run lives)');
  // the cue → the RAW SCREEN, the code box enabled below it, the toggle; the code goes to …/signin/code
  globalThis.__raws = [];
  ws.push(SIGNIN('starting', { rev: 2, rawHint: 'stalled' })); await flush();
  const raw = globalThis.__raws[0];
  ok(gateOf(/could not read the sign-in link/.test(host.innerHTML)) && gateOf(host.querySelector('.signin-raw-host')) && gateOf(raw) && raw.o.screenUrl() === '/api/accounts/acc-x/signin/screen' && raw.started >= 1, '⑬ the cue (stalled) → the raw screen: ONE RawScreen reading …/signin/screen, hung into the card, started', { html: host.innerHTML.slice(0, 200), url: raw && raw.o.screenUrl() });
  const ci = host.querySelector('.signin-code-input');
  ok(gateOf(ci) && !ci.disabled && verdictOf(/Show the simple view/.test(host.innerHTML)), '⑬ …the code box below it is enabled; the toggle offers the simple view', host.innerHTML.slice(-300));
  ci.value = 'raw#code'; host.querySelector('[data-act="code"]').click(); await flush3();
  ok(verdictOf(calls.some((c) => c.url === '/api/accounts/acc-x/signin/code' && c.body && c.body.code === 'raw#code')), '⑬ the code typed under the raw screen → POST …/signin/code');
  // the toggle flips to the parsed view (the raw screen stops reading); the reader's next verdict takes over again
  ws.push(SIGNIN('starting', { rev: 4, rawHint: 'stalled' })); await flush();
  host.querySelector('[data-act="raw"]').click(); await flush();
  ok(!host.querySelector('.signin-raw-host') && raw.stopped >= 1 && verdictOf(/Show the raw screen/.test(host.innerHTML)), '⑬ the toggle → the simple view (the raw screen stops reading)', host.innerHTML.slice(0, 200));
  host.querySelector('[data-act="raw"]').click(); await flush();
  ok(!!host.querySelector('.signin-raw-host') && globalThis.__raws.length === 1, '⑬ …and back (the same RawScreen, re-hung — never a second xterm)');
  ws.push(SIGNIN('waiting-code', { rev: 5, url: URL })); await flush();
  ok(!host.querySelector('.signin-raw-host') && gateOf(/href="https:\/\/claude\.ai/.test(host.innerHTML)) && !!host.querySelector('[data-act="raw"]'), '⑬ the reader recognises the screen later → the parsed view comes back (the link), the toggle stays', host.innerHTML.slice(0, 200));
  card.destroy();
  // a JOINED run: no second account; its close leaves the run to its starter
  calls = fetchStub2((url, opts) => (url === '/api/accounts/subscription' ? { id: 'acc-x', joined: true } : url === '/api/accounts/acc-x/signin' && opts.method === 'POST' ? { success: true, joined: true, signin: SIGNIN('url', { url: URL, rev: 3 }) } : { ok: true }));
  ws = makeWs2(); host = new Host(); card = new SignInCard({ ws }); card.mount(host);
  await card._begin(); await flush3();
  ok(calls.filter((c) => c.url === '/api/accounts/subscription').length === 1 && verdictOf(/href="https:\/\/claude\.ai/.test(host.innerHTML)), '⑬ a run already live (another card, the tour\'s terminal road) is JOINED — its link shown, no second account', calls.map((c) => c.method + ' ' + c.url));
  card.destroy(); await flush();
  ok(deletes(calls).length === 0, '⑬ a JOINED card\'s close sends no DELETE — the run stays its starter\'s');
  // rawFirst (the tour's «Advanced → terminal»): auto-starts on the raw screen and stays there
  globalThis.__raws = [];
  calls = fetchStub2((url, opts) => (url === '/api/accounts/subscription' ? { id: 'acc-x' } : url === '/api/accounts/acc-x/signin' && opts.method === 'POST' ? { signin: SIGNIN('url', { url: URL, rev: 1 }) } : { ok: true }));
  ws = makeWs2(); host = new Host(); card = new SignInCard({ ws, rawFirst: true }); card.mount(host); await flush3();
  ok(gateOf(calls.some((c) => c.url === '/api/accounts/acc-x/signin' && c.method === 'POST')) && !!host.querySelector('.signin-raw-host'), '⑬ rawFirst: the card starts by itself on the raw screen', host.innerHTML.slice(0, 160));
  ws.push(SIGNIN('waiting-code', { rev: 2, url: URL, rawHint: null })); await flush();
  ok(!!host.querySelector('.signin-raw-host'), '⑬ …and stays there when the reader recognises the screen (the person asked for the terminal)');
  card.destroy();
  // a first sign-in made the default → the card says so
  fetchStub2((url, opts) => (url === '/api/accounts/subscription/acc-x/finalize' ? { loggedIn: true, email: 'me@co.example', madeDefault: true } : happy(url, opts)));
  ws = makeWs2(); host = new Host(); card = new SignInCard({ ws }); card.mount(host);
  await card._begin(); ws.push(SIGNIN('connected', { rev: 3 })); await flush3();
  ok(verdictOf(/Set as your default account · change it in Manage agents/.test(host.innerHTML)), '⑬ the first sign-in made the default → «Set as your default account · change it in Manage agents»', host.innerHTML.slice(0, 260));
  fetchStub2(happy); ws = makeWs2(); host = new Host(); card = new SignInCard({ ws }); card.mount(host);
  await card._begin(); ws.push(SIGNIN('connected', { rev: 3 })); await flush3();
  ok(gateOf(/Connected/.test(host.innerHTML)) && !/default account/.test(host.innerHTML), '⑬ CONTROL: not made the default → not said');
});

// ⑭ the chat's live wall, the re-send that stops the CLI first, «/login» → the card (chat-view's own methods)
const methodOf = (name) => { const at = CV.search(new RegExp('\\n  ' + name + '\\(([^)]*)\\) \\{')); if (at < 0) return null; const args = CV.slice(at).match(/\(([^)]*)\)/)[1]; let i = CV.indexOf('{', at), depth = 0; for (let j = i; j < CV.length; j++) { if (CV[j] === '{') depth++; else if (CV[j] === '}' && --depth === 0) return { args, body: CV.slice(i + 1, j) }; } return null; };
await leg('⑭', async () => {
  const CAPS = require(path.join(ROOT, 'src/backend-caps.js'));
  const bind = (name, view, deps = {}) => { const m = methodOf(name); if (!m) throw new Error('no ' + name + ' in chat-view.js'); const f = new Function(...Object.keys(deps), 'return function (' + m.args + ') {' + m.body + '}')(...Object.values(deps)); view[name] = f.bind(view); return view[name]; };
  const mkView = (ids) => {
    const calls = [];
    const listeners = new Set();
    const view = { calls, sessionId: 'w-1', winInfo: {}, _waitingText: 'hello', _getSessionIds: () => ids, _setReadOnly: () => calls.push('readonly'), _hideTyping: () => calls.push('hide-typing'),
      _showSignInCard: () => { calls.push('card'); view._signInCard = {}; view._signInHost = { isConnected: true }; }, _showLoginBar: () => calls.push('terminal-bar'),
      ws: { onGlobal: (f) => listeners.add(f), offGlobal: (f) => listeners.delete(f), emit: (m) => [...listeners].forEach((f) => f(m)) },
      app: { killSession: (sid, bsid) => calls.push('kill ' + sid + ' ' + bsid), resumeSession: (sid, cwd, name, o) => calls.push('resume ' + sid + ' ' + (o.initialMessage || '')), sidebar: null } };
    bind('_signinWall', view, { signinWallOf: M.signinWallOf, capsOf: CAPS.capsOf });
    bind('_onSigninWall', view);
    bind('_onSlashLogin', view);
    bind('_afterLiveCli', view);
    bind('_resendHeld', view, { showToast: () => calls.push('toast'), t: (x) => x });
    bind('_resendWaiting', view, { showToast: () => calls.push('toast'), t: (x) => x });
    return view;
  };
  const v = mkView({ backend: 'claude', host: null, backendSessionId: 'conv-1', cwd: '/w' });
  v._onSigninWall({ reason: 'not_logged_in', detail: 'Not logged in · Please run /login' });
  v._onSigninWall({ reason: 'not_logged_in' }); // the next refused turn says it again
  ok(v.calls.filter((c) => c === 'card').length === 1 && gateOf(v.calls.includes('readonly')) && v._signinLive === true, '⑭ the CLI\'s LIVE «Not logged in» (signin-wall) → the card, the composer hidden — once per conversation', v.calls);
  v._resendWaiting();
  ok(gateOf(v.calls.includes('kill w-1 conv-1')) && !v.calls.some((c) => c.startsWith('resume')), '⑭ «Send my message again» on a live wall STOPS the CLI first (resuming beside it = two writers)', v.calls);
  v.ws.emit({ type: 'exited', sessionId: 'w-1' });
  v._signinLive = false; // (the view's exited handler clears it)
  await new Promise((r) => setTimeout(r, 450));
  ok(verdictOf(v.calls.includes('resume conv-1 hello')), '⑭ …then resumes the conversation with the waiting message once the CLI exited', v.calls);
  // the program ended before its turn began: the end of the conversation has put the message back into the box (主开发 r18857). The press sends it: it goes once
  {
    const QP = require(path.join(ROOT, 'src/queue-putback.js')), CIN = fs.readFileSync(path.join(ROOT, 'src/lib/chat-input.js'), 'utf8'), at = CIN.indexOf('\n  letGo(words) {\n'), body = CIN.slice(CIN.indexOf('{', at) + 1, CIN.indexOf('\n  }\n', at));
    const box = (value) => { const b = { _textarea: { value }, _sessionId: 'w-1', _draftTimer: null, saved: [] }; b.letGo = new Function('swapPart', 'saveDraft', 'return function (words) {' + body + '\n}')(QP.swapPart, (kind, id, x) => b.saved.push(id + ':' + x)).bind(b); return b; };
    const press = (value, cut = false) => { const w = mkView({ backend: 'claude', host: null, backendSessionId: 'conv-5', cwd: '/w' }), b = box(value); if (!cut) w._chatInput = b; w._resendWaiting(); return { went: w.calls.filter((c) => c.startsWith('resume')).join(), box: b._textarea.value, saved: b.saved.join() }; };
    const back = press('hello\n\nand what I was typing'), alone = press('hello'), other = press('hello there'), red = press('hello\n\nand what I was typing', true);
    ok(at > 0 && [back, alone, other].every((x) => x.went === 'resume conv-5 hello') && back.box === 'and what I was typing' && back.saved === 'w-1:and what I was typing' && alone.box === '' && alone.saved === 'w-1:' && other.box === 'hello there' && other.saved === '' && red.box.startsWith('hello'),
      '⑭ «Send my message again» where the end of the conversation has put that message back into the box: it leaves the box as it goes, what else stands there stays; a longer message that begins alike is another one · RED (the press leaves the box alone): it goes, and stands there to be sent once more', { back, alone, other, red });
  }
  const cx = mkView({ backend: 'codex', host: null, backendSessionId: 'c-2', cwd: '/w' });
  cx._onSigninWall({ reason: 'not_logged_in' });
  ok(gateOf(cx.calls.includes('terminal-bar')) && !cx.calls.includes('card'), '⑭ a Codex conversation\'s live wall keeps the terminal road', cx.calls);
  const sl = mkView({ backend: 'claude', host: null, backendSessionId: 'conv-3', cwd: '/w' });
  ok(sl._onSlashLogin() === true && gateOf(sl.calls.includes('card')) && !sl.calls.includes('readonly'), '⑭ «/login» typed → the card (the composer stays; the CLI would only say «isn\'t available»)', sl.calls);
  const rm = mkView({ backend: 'claude', host: 'h-remote', backendSessionId: 'conv-4', cwd: '/w' });
  ok(rm._onSlashLogin() === false && !rm.calls.includes('card'), '⑭ «/login» on a remote host → false: the line goes to the CLI');
  const CI = fs.readFileSync(path.join(ROOT, 'src/lib/chat-input.js'), 'utf8');
  ok(gateOf(/if \(\/\^\\\/login\\s\*\$\/i\.test\(text\) && !hasAttachments && this\._onLogin && this\._onLogin\(\) === true\) \{/.test(CI)) && CI.indexOf('this._onLogin()') < CI.indexOf('const goalMatch'), '⑭ chat-input intercepts «/login» (before /goal) when the view takes it', null);
  ok(gateOf(/onLogin: \(\) => this\._onSlashLogin\(\)/.test(CV)) && verdictOf(/msg\.type === 'signin-wall' && msg\.sessionId === sessionId\) \{\s*this\._onSigninWall\(msg\)/.test(CV)), '⑭ chat-view wires both (onLogin, the signin-wall frame)');
  const SJ = fs.readFileSync(path.join(ROOT, 'src/server/stdout/claude-stream-json.js'), 'utf8');
  ok(gateOf(/if \(msg\.type === 'assistant'\) \{ const wall = liveWallOf\(msg\); if \(wall\) \{ try \{ broadcastToSession\(session, id, \{ type: 'signin-wall', sessionId: id, reason: wall\.reason, detail: wall\.detail \}\)/.test(SJ)) && verdictOf(/require\('\.\.\/\.\.\/signin-model\.js'\)/.test(SJ)), '⑭ the claude stream consumer names the live record through the PURE row and tells the chat (signin-wall)');
  const DEATH = fs.readFileSync(path.join(ROOT, 'src/server/agent-tool-generators.js'), 'utf8');
  ok(verdictOf(/if \(\(d = line\(\/\(\?:Not logged in\|Please run \\\/login\|OAuth token revoked\)\[\^\\n\]\*\/\)\)\) return \{ reason: 'not_logged_in', detail: d \};/.test(DEATH)), '⑭ classifyCliDeath is untouched (it still names a real death)');
});

// ⑮ row B-5e94: the ✕ of a card that stands beside the box
await leg('⑮', async () => {
  const run = () => fetchStub2((url, opts) => (url === '/api/accounts/subscription' ? { id: 'acc-x' } : url === '/api/accounts/acc-x/signin' && opts.method === 'POST' ? { signin: SIGNIN('url', { url: URL, rev: 1 }) } : { ok: true })), X = '[data-act="leave"]', named = (h) => (h.innerHTML.match(/data-act="leave" title="([^"]*)"/) || [])[1] || null;
  const body = methodBody('_leaveSignInCard') || '', leave = body && new Function('return function () {' + body + '}')();
  ok(!!leave, '⑮ (setup) the chat has a way to leave the card');
  const calls = run(), host = new Host(); host.remove = () => { host.gone = true; }; const view = { _readOnly: false, _signinLive: true, _waitingText: 'hello', _signInHost: host, _chatInput: { focus() { view.keys = true; } } };
  const card = view._signInCard = new SignInCard({ ws: makeWs2(), onLeave: () => leave.call(view), canLeave: () => !view._readOnly }); card.mount(host);
  const idle = named(host); host.querySelector('[data-act="begin"]').click(); await flush3(); const live = named(host); host.querySelector(X).click(); await flush();
  ok(idle === 'Close' && live === 'Close: the sign-in that is under way ends', '⑮ it says what it does: with a sign-in under way, that this one ends', { idle, live });
  fetchStub2((url, opts) => (url === '/api/accounts/subscription' ? { id: 'acc-x', joined: true } : url === '/api/accounts/acc-x/signin' && opts.method === 'POST' ? { success: true, joined: true, signin: SIGNIN('url', { url: URL, rev: 1 }) } : { ok: true })); const jh = new Host(), jc = new SignInCard({ ws: makeWs2(), onLeave: () => { }, canLeave: () => true }); jc.mount(jh); jh.querySelector('[data-act="begin"]').click(); await flush3(); ok(/href="https:/.test(jh.innerHTML) && named(jh) === 'Close', '⑮ …and with one that another page began, that nothing ends: «Close»', { joined: named(jh) }); jc.destroy(); run();
  ok(host.gone === true && view._signInCard === null && view._signInHost === null && view._signinLive === false && view.keys === true && deletes(calls).length === 1, '⑮ pressed: the card is gone, its sign-in ended at once, and the keys are in the box', { gone: host.gone, deletes: deletes(calls).length });
  run(); view._readOnly = true; const wall = new Host(), at = new SignInCard({ ws: makeWs2(), onLeave: () => { }, canLeave: () => !view._readOnly }); at.mount(wall); const none = named(wall); view._readOnly = false; at.redraw(); const beside = named(wall); view._readOnly = true; at.redraw();
  ok(none === null && beside === 'Close' && named(wall) === null, '⑮ at a wall the card is the way on, and has none; it is drawn anew when that changes (the program ends while the card stands)', { none, beside });
  const tour = new Host(); new SignInCard({ ws: makeWs2() }).mount(tour); ok(named(tour) === null, '⑮ a card that nobody gave a way to leave (the tour, Manage agents) has none');
  ok(gateOf(CV.includes('onLeave: () => this._leaveSignInCard(), canLeave: () => !this._readOnly,')) && verdictOf(CV.includes('this._setReadOnly(); this._signInCard.redraw?.();')), '⑮ (by the text) the chat wires both, and draws the card anew where its program ended under it');
});

// ⑯ 主开发 r19169: the code a person has pasted stands while the card is drawn anew
await leg('⑯', async () => {
  const GONE = { error: 'no sign-in is running', code: 'unknown_signin', signin: null }, AT = 'signin-card.js', J = (x) => JSON.stringify(x);
  /** a card with its link shown, a code pasted into its box and the caret behind the fourth letter; `says` = what the hub answers to a look, to a code, and the account when it is asked whether it is signed in */
  const pasted = async (Card, says = {}) => {
    const calls = fetchStub2((url, o) => (url === '/api/accounts/acc-x/signin/code' ? says.code : url === '/api/accounts/acc-x/signin' && (o.method || 'GET') === 'GET' ? says.look : /\/finalize$/.test(url) && says.account ? says.account : happy(url, o)));
    const p = { calls, ws: makeWs2(), host: new Host(), leaves: true }; p.card = new Card({ ws: p.ws, onLeave: () => { }, canLeave: () => p.leaves }); p.card.mount(p.host); await p.card._begin(); await flush3();
    p.box = () => p.host.querySelector('.signin-code-input'); const first = p.box(); first.value = 'made#up'; first.focus(); first.setSelectionRange(4, 4);
    /** what the person has there now: the words, whether the keys are in it, the caret, whether it is the box it was */
    p.hands = () => { const b = p.box(); return b ? `${b.value} ${document.activeElement === b ? `keys ${b.selectionStart}-${b.selectionEnd}` : 'no keys'} ${b === first ? 'same' : 'new'}` : null; };
    p.back = async () => { p.ws.reconnect(); await flush3(); }; p.hears = async (...a) => { p.ws.push(SIGNIN(...a)); await flush3(); }; p.asked = () => calls.filter((c) => /\/finalize$/.test(c.url)).length; return p;
  };
  const LOOK = { look: { signin: SIGNIN('url', { url: URL, rev: 1 }) } };
  const nothingNew = async (Card) => { const p = await pasted(Card, LOOK), o = []; await p.back(); o.push(p.hands()); await p.hears('waiting-code', { url: URL, rev: 2 }); o.push(p.hands()); return o; };
  const g1 = await nothingNew(SignInCard), r1 = await nothingNew(await cardOf([AT, 'if (same && this._drawn.html === html) {', 'if (false) {', 'drawn at each word']));
  ok(J(g1) === J(['made#up keys 4-4 same', 'made#up keys 4-4 same']), '⑯ a phone comes back from the sign-in tab, the code is pasted, and then the page hears where the sign-in stands: nothing new, so that very box stands', g1);
  ok(gateOf(r1[0]) && !/same/.test(r1.join()), '⑯ RED (drawn at each word): it is another box each time, and a phone\'s keyboard goes', r1);
  const another = async (Card) => { const p = await pasted(Card), o = []; await p.hears('waiting-code', { url: URL, rev: 2, rawHint: 'unknown' }); o.push(p.hands()); await p.hears('waiting-code', { url: URL, rev: 3 }); o.push(p.hands()); p.leaves = false; p.card.redraw(); o.push(p.hands()); return o; };
  const g2 = await another(SignInCard), r2 = await another(await cardOf([AT, 'el.innerHTML = html; }, same);', 'el.innerHTML = html; }, false);', 'drawn empty'])), r3 = await another(await cardOf(['person-input.js', 'if (keys) { box.focus({ preventScroll: true }); box.setSelectionRange(...at); }', '', 'the words alone']));
  ok(J(g2) === J(Array(3).fill('made#up keys 4-4 new')), '⑯ the raw screen comes, goes again, the ✕ goes: another picture each time, and the code, the keys and the caret are in it', g2);
  ok(r2[0] === ' no keys new' && r3[0] === 'made#up no keys new', '⑯ RED (drawn empty: the code is gone · the words alone: Enter goes nowhere)', { r2, r3 });
  const next = async (Card) => { const p = await pasted(Card); p.ws.push({ ...SIGNIN('waiting-code', { url: URL + '2', rev: 1 }), id: 'si-2', startedAt: 2 }); await flush3(); return p.hands(); };
  const g4 = await next(SignInCard), r4 = await next(await cardOf([AT, 'same = !!this._drawn && this._drawn.run === run;', 'same = !!this._drawn;', 'whose code it is']));
  ok(g4 === ' no keys new' && gateOf(r4) && r4.startsWith('made#up'), '⑯ another sign-in began: its box is empty, for a code belongs to its own link (RED: the old code stands under the new link)', { g4, r4 });
  const refused = async (elsewhere) => { const p = await pasted(SignInCard, { code: { error: 'that does not look like a sign-in code', code: 'bad_code', signin: null } }), b = p.host.querySelector('[data-act="code"]'); b.focus(); b.click(); if (elsewhere) document.activeElement = elsewhere; await flush3(); return p.hands(); };
  const g5 = [await refused(null), await refused(Object.assign(new Node(), { tagName: 'TEXTAREA' }))]; ok(J(g5) === J(['made#up keys 0-7 new', 'made#up no keys new']), '⑯ a code that is refused stands there marked whole, so the next paste takes its place; somebody who writes elsewhere meanwhile keeps the keys', g5);
  const ends = (p) => (p.box() ? 'a box' : /Connected/.test(p.host.innerHTML) ? 'connected' : p.host.querySelector('[data-act="begin"]') ? 'try again' : 'waits'), lost = async (Card, says, how) => { const p = await pasted(Card, says); await how(p); await flush3(); return `${ends(p)} ${p.asked()}`; };
  const looks = (p) => p.back(), sends = async (p) => { p.host.querySelector('[data-act="code"]').click(); await flush3(); }, given = async (p) => { await p.hears('connecting', { url: URL, rev: 2 }); await p.back(); };
  const g6 = [await lost(SignInCard, { look: { signin: null } }, looks), await lost(SignInCard, { code: GONE }, sends), await lost(SignInCard, { look: null }, looks)], r6 = await lost(await cardOf([AT, 'else if (r.signin === null && ', 'else if (false && ', 'nobody told']), { look: { signin: null } }, looks);
  ok(J(g6) === J(['try again 0', 'try again 0', 'a box 0']) && r6 === 'a box 0', '⑯ the hub started anew and knows no such sign-in, by a look or by the code: «Try again» in the place of a dead link; no answer at all says nothing (RED: the dead link and its box stand on)', { g6, r6 });
  const IN = { look: { signin: null }, account: { loggedIn: true, email: 'me@co.example' } }, g7 = [await lost(SignInCard, IN, given), await lost(SignInCard, { look: { signin: null }, account: { loggedIn: false } }, given)], r7 = await lost(await cardOf([AT, "if (this._signin.phase !== 'connecting') return this._fail(null);", 'return this._fail(null);', 'the account is not asked']), IN, given);
  ok(J(g7) === J(['connected 1', 'try again 1']) && r7 === 'try again 0', '⑯ …where a code was given by then the account is asked once, whether it landed (RED: one that landed is said to have failed)', { g7, r7 });
  ok(fs.readFileSync(path.join(ROOT, 'src/lib/manage-agents.js'), 'utf8').split("redrawn(box, '#oat-code', () => { box.innerHTML = h + rawToggle; }, ran === mint?.id);").length === 2, '⑯ (by the text) the token\'s dialog hands its code box on by the same piece');
});

try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { }
console.log(`\ntest-signin-card-ui: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
