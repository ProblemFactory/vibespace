#!/usr/bin/env node
// WHO ASKED: A REQUEST THE PAGE MAKES BY ITSELF IS NOBODY'S PRESS (rows B-0577, B-1bcc). What a request makes VibeSpace do on another
// machine is the act of the person whose page sent it, or VibeSpace's own, for that machine's Hub automation list to judge. A clock, a page
// that comes back, a layout that opens its windows again and an automatic report ask with nobody pressing, and SAY SO: one option of the
// functions that ask (src/lib/utils.js askInit), one field of a socket's frame, read by the hub in one place each (src/routes/vault.js
// pressOfReq, src/spawn/line.js pressedBy). Each leg runs the page's own code into the hub's own reading of it, with a red copy.
//   ① the word on a request   ② the word on a socket's frame   ③ a window nobody opened, until the person acts in it
//   ④ what a conversation's window sends again, and its pages   ⑤ the accounts of a machine: a refusal of the page's own ask never holds a
//   person's back   ⑥ THE CENSUS: every ask of such a door that a clock or a replay runs carries the word, or stands in OPEN_BEFORE
import { anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { checker, gateOf } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { censusPageAsks, pressDoors, LAYS_THE_WORD, OPEN_BEFORE } from './device-acts-census.mjs';
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), J = JSON.stringify;
const { ok, report } = checker(), read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), M = mutantCopies('asks-itself', REPO);
if (!fs.existsSync(path.join(REPO, 'src/lib/build-version.js'))) { console.log('✗ src/lib/build-version.js is missing — run `npm run build` first'); process.exit(1); }   // the page's own modules
const settle = async () => { for (let i = 0; i < 8; i++) await new Promise((r) => setImmediate(r)); };
globalThis.requestAnimationFrame = (f) => setTimeout(f, 0);
const page = (f, text = null, tag = null) => import(text === null ? pathToFileURL(path.join(REPO, f)).href : pathToFileURL(M.write(f, text, tag, { esm: true })).href);
const UT = await page('src/lib/utils.js'), LF = await page('src/lib/late-focus.js'), { ChatView } = await page('src/lib/chat-view.js');
const V = require('../src/routes/vault.js'), LINE = require('../src/spawn/line.js');
const ME = 'human:0123456789ab', SOCK = { _actBy: ME };
/** the hub's reading of a request as the browser sends it (a header's name in small letters), and of a frame */
const ofRequest = (init, Vx = V) => { const headers = {}; for (const [k, v] of Object.entries((init && init.headers) || {})) headers[k.toLowerCase()] = String(v); return /^human:/.test(String(Vx.pressOfReq({ headers, query: {}, body: {} }))) ? 'the person' : 'nobody'; };
const ofFrame = (f, Lx = LINE) => (Lx.pressedBy(SOCK, JSON.parse(J(f))) === ME ? 'the person' : 'nobody');
/** what the page sent while `fn` ran: [[url, init]] (the answer: `answer`) */
const sentBy = async (fn, answer = () => ({ ok: false, status: 500, json: async () => ({}) })) => { const had = globalThis.fetch, sent = []; globalThis.fetch = async (u, i) => { sent.push([String(u), i]); return answer(String(u)); }; try { await fn(); await settle(); } finally { globalThis.fetch = had; } return sent; };

console.log('— ① the word on a request');
{
  const plain = { method: 'POST', headers: { 'Content-Type': 'application/json' } }, kept = UT.askInit(plain), itself = UT.askInit({ ...plain, byItself: true }), pressed = UT.askInit({ ...plain, byItself: false });
  ok(kept === plain && UT.askInit(undefined) === undefined && !('byItself' in itself) && !('byItself' in pressed) && itself.headers['Content-Type'] === 'application/json' && itself.method === 'POST' && J(pressed) === J(plain), 'the one place that writes it: options without the word go through untouched, the other headers stay, the word itself never reaches the browser\'s fetch', { itself, pressed });
  const whose = async (Vx) => { const out = []; for (const o of [undefined, { byItself: false }, { byItself: true }, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}', byItself: true }]) for (const ask of [UT.fetchJson, UT.api]) for (const [, init] of await sentBy(() => ask('/api/made-up', o).catch(() => null))) out.push(ofRequest(init, Vx)); return out.join(', '); };
  const want = ['the person', 'the person', 'the person', 'the person', 'nobody', 'nobody', 'nobody', 'nobody'].join(', '), now = await whose(V);
  const deaf = await whose(M.load('src/routes/vault.js', anchored(read('src/routes/vault.js'), " || (req.headers && req.headers['x-vibespace-by-itself'] === '1')", '', 'the hub does not read it'), 'deaf-request'));
  ok(now === want, 'both askers of the page into the hub\'s own reading: a request is its person\'s, one the page makes by itself is nobody\'s press', now);
  ok(deaf === Array(8).fill('the person').join(', '), 'RED (a hub that does not read the word, a copy): all of them are the person\'s', deaf);
  const agents = [{ headers: { authorization: 'Bearer a-made-up-one', 'x-vibespace-by-itself': '0' }, query: {}, body: {} }, { headers: { 'x-vibespace-by-itself': 'no' }, query: {}, body: {} }].map((r) => V.pressOfReq(r) || 'nobody');
  ok(agents[0] === 'nobody' && /^human:/.test(agents[1]), 'the word only ever takes a press away: one that carries a credential stays nobody\'s whatever it says, and another value of the header is no such word', agents);
}

console.log('— ② the word on a socket\'s frame');
{
  const rows = (L) => [[SOCK, {}], [SOCK, { byItself: true }], [SOCK, { byItself: 'yes' }], [{ _actBy: 'agent:claude:c1' }, {}], [{ _actBy: 'agent:claude:c1' }, { byItself: true }], [{ _actBy: ME, _headless: true }, {}], [null, {}], [null, null]].map(([ws, d]) => [L.pressedBy(ws, d) || '-', L.pressed(ws, d), L.startedBy(ws, d)].join(' '));
  const want = [`${ME} true ${ME}`, '- false system:spawn', `${ME} true ${ME}`, '- true agent:claude:c1', '- false system:spawn', `${ME} false ${ME}`, '- true system:spawn', '- true system:spawn'];
  const now = rows(LINE);
  ok(J(now) === J(want), 'whose a frame is, whether somebody pressed it, and in whose name a start\'s own acts go: a person\'s, nobody\'s where the page says so, an agent\'s in its own name', now);
  const L = 'src/spawn/line.js', deaf = rows(M.load(L, anchored(read(L), "const pressedBy = (ws, data) => (!(data && data.byItself === true) && ", 'const pressedBy = (ws, data) => (', 'a frame\'s word not read'), 'deaf-frame'));
  ok(deaf[1] === `${ME} false system:spawn`, 'RED (the word of a frame not read, a copy): the page\'s own ask is the person\'s', deaf);
  // …and no second rule beside it: every place of the hub that reads a socket's person hands it the frame too
  const bare = ['src/ws-create.js', 'src/ws-handler.js', 'src/spawn/dial.js', 'src/spawn/ssh.js'].flatMap((f) => [...read(f).matchAll(/\b(?:pressedBy|pressed|startedBy)\(ws(?!, data\))[^)]*\)/g)].map((m) => `${f}: ${m[0]}`));
  ok(bare.length === 0, 'a start, an attach, a history asked for, a helper\'s view: each reads the frame beside its socket', bare);
}

console.log('— ③ a window nobody opened, until the person acts in it');
const frameOf = () => { const on = [], el = { contains: (x) => x === el || x === el.inner, querySelectorAll: () => [], addEventListener: (type, fn, o) => on.push({ type, fn, o }) }; el.inner = {}; el.act = (type, target, isTrusted = true) => { for (const h of on) if (h.type === type && !h.o.signal.aborted) h.fn({ type, target, isTrusted }); }; return el; };
{
  const born = ({ app = {}, quiet = false } = {}, L = LF) => { const el = frameOf(), win = { id: 'w1', element: el, content: el }; L.bornByItself(app, win, quiet); return { win, el, asks: (a = app) => L.asksByItself(win, a) }; };
  const pressed = born(), record = born({ app: { _byRecord: true } }), boot = born({ app: { layoutManager: { _bootRestoring: true } } }), other = born({ app: { layoutManager: { _applying: true } } }), quiet = born({ quiet: true });
  ok([pressed, record, boot, other, quiet].map((b) => b.asks({})).join() === 'false,true,true,true,true', 'opened by a press: its person\'s. Laid again by a layout, at the page\'s start, by another device\'s record, or by an open nobody pressed: it asks by itself', [pressed, record, boot, other, quiet].map((b) => b.asks({})));
  const steps = [record.asks({})]; record.el.act('pointerdown', record.el.inner, false); steps.push(record.asks({})); record.el.act('pointerdown', { elsewhere: true }); steps.push(record.asks({})); record.el.act('wheel', record.el.inner); steps.push(record.asks({}));
  ok(steps.join() === 'true,true,true,false', '…until the person\'s first act IN it: an event a script made, or a press elsewhere, changes nothing', steps);
  ok(['pointerdown', 'keydown', 'wheel'].every((type) => { const b = born({ app: { _byRecord: true } }); b.el.act(type, b.el.inner); return b.asks({}) === false; }), 'a press, a key and the wheel each make it the person\'s');
  ok(LF.asksByItself(null, { layoutManager: { _bootRestoring: true } }) === true && LF.asksByItself(null, {}) === false && J(LF.itselfWord(true)) === '{"byItself":true}' && J(LF.itselfWord(false)) === '{}', 'while a page lays its windows nothing it asks is a press, whichever window; the word of a frame, and nothing where a person asked');
  const WM = read('src/lib/window.js');
  ok(gateOf(/\n\s+bornByItself\(this\.app, winInfo, byItself\);/.test(WM)) && gateOf(/\n  createWindow\(\{[^\n]*, quiet: asked = false, byItself = asked \}\) \{/.test(WM)), 'the one maker of windows notes it for each; one drawn quietly is nobody\'s, unless its maker says that a person\'s press opened it');
}

// the page's REAL session doors (src/lib/session-lifecycle.js) over a stand-in app and socket
const { loadLifecycle } = await import('./layout-dup-world.mjs');
const LIFE = read('src/lib/session-lifecycle.js'), PARTS = { real: ['./utils.js', './late-focus.js', './window-types.js', '../device-acts.js'] }, install = await loadLifecycle(LIFE, PARTS);
const appOf = (inst) => {
  class App { } inst(App); const app = new App(), frames = [];
  Object.assign(app, { frames, sessions: new Map(), sidebar: { isOpen: false, toggle() { }, getCustomName: () => null }, settings: { get: () => null }, _hideWelcome() { }, _buildTitleMeta: () => ({}), _hostLabel: () => '', _checkWelcome() { },
    ws: { _attachInFlight: new Map(), request(f) { frames.push(f); return () => { }; }, send(f) { frames.push(f); }, attachesInFlight: () => 0, onGlobal() { }, offGlobal() { } } });
  app.wm = { windows: new Map(), createWindow(o) { const el = frameOf(), w = { id: `w${app.wm.windows.size + 1}`, element: el, content: Object.assign(el, { appendChild() { }, append() { } }), ...o }; LF.bornByItself(app, w, o.byItself ?? o.quiet); app.wm.windows.set(w.id, w); return w; }, revealWindow() { }, restore() { }, syncHiddenViews() { } };   // the note the real maker takes (above)
  return app;
};
{
  const spec = { action: 'attachSession', serverId: 'sess-1', name: 'One', cwd: '/w', mode: 'chat', backend: 'claude', backendSessionId: 'c-1', hostId: 'h1' };
  const first = (inst, how) => { const app = appOf(inst); how(app); const f = app.frames.filter((x) => x.type === 'attach'); return f.length === 1 ? ofFrame(f[0]) : `${f.length} frames`; };
  const doors = (inst) => [first(inst, (a) => a.attachSession('sess-1', 'One', '/w', { mode: 'chat', backend: 'claude', backendSessionId: 'c-1', hostId: 'h1' })), first(inst, (a) => a.replayOpenSpec(spec, 'win-1')), first(inst, (a) => a.replayOpenSpec(spec, undefined, { pressed: true }))];
  const now = doors(install), silent = doors(await loadLifecycle(anchored(LIFE, "...(shown === false ? { shown: false } : {}), ...itselfWord(asksByItself(winInfo, this)) }", '...(shown === false ? { shown: false } : {}) }', 'the first attach says nothing'), PARTS)), marks = doors(await loadLifecycle(anchored(LIFE, '    this._byRecord = !pressed;\n', '', 'a record laid again not marked'), PARTS));
  ok(J(now) === J(['the person', 'nobody', 'the person']), 'a conversation opened from its row is attached as its person\'s; the same window laid again by a record, by nobody\'s press; a recipe opened by a press, as its person\'s', now);
  ok(silent[1] === 'the person' && marks[1] === 'the person', 'RED (its attach without the word; the record not marked; copies): laid again, it goes as the person\'s', { silent, marks });
  const app = appOf(install), at = []; app.attachTmuxSession = () => { at.push(app._byRecord); throw new Error('made up'); };
  try { app.replayOpenSpec({ action: 'attachTmuxSession' }, 'w'); } catch { }
  ok(at[0] === true && !app._byRecord, 'the mark stands for that one window alone, also where laying it fails', [at[0], app._byRecord]);
  // WHAT IS DRAWN QUIETLY IS NOT WHAT NOBODY ASKED FOR: a person's «Resume all» takes no focus and is theirs on every machine; an unattended resume (after an exit, a
  // pool's move) is nobody's press
  const resumed = (inst, how) => { const a = appOf(inst); Object.assign(a, { isMobile: false, _getBackendSessionDefaults: () => ({}), _viewIntoWindow: () => null }); Object.assign(a.sidebar, { _allSessions: [], getSessionConfig: () => ({}), _getSessionTasks: () => [] }); a.wm.windowCounter = 0; a.wm.activeWindowId = null;
    a.resumeSession('c-9', '/w', 'Nine', { mode: 'chat', backend: 'claude', backendSessionId: 'c-9', hostId: 'h1', ...how }); const f = a.frames.filter((x) => x.type === 'create'), w = [...a.wm.windows.values()][0]; return f.length === 1 && w ? `${ofFrame(f[0])}, its window ${LF.asksByItself(w) ? 'nobody' : 'the person'}${w.quiet ? ', quietly' : ''}` : `${f.length} frames`; };
  const ways = (inst) => [resumed(inst, {}), resumed(inst, { stay: true, bulk: true }), resumed(inst, { unattended: true })], W = ways(install);
  ok(J(W) === J(['the person, its window the person', 'the person, its window the person, quietly', 'nobody, its window nobody, quietly']), 'a resume pressed, «Resume all» and an unattended one: the first two are the person\'s, on the wire and in their windows', W);
  const SAYS = "      ...(unattended ? { byItself: true } : {}),", asQuiet = ways(await loadLifecycle(anchored(LIFE, SAYS, '      ...(unpressed ? { byItself: true } : {}),', 'who asks read off what takes the focus'), PARTS)), says0 = ways(await loadLifecycle(anchored(LIFE, SAYS, '', 'an unattended resume says nothing'), PARTS));
  ok(/^nobody/.test(asQuiet[1]) && /^the person/.test(says0[2]), 'RED (copies): «Resume all» goes as nobody\'s; an unattended resume as the person\'s', { asQuiet, says0 });
  const cleared = LIFE.match(/quiet: (?:undefined|_q), byItself: (?:undefined|_i),/g) || [], unatt = [...LIFE.matchAll(/unattended: true/g)].length + [...read('src/lib/manage-agents.js').matchAll(/unattended: true/g)].length;
  ok(cleared.length === 3 && !/quiet: (?:undefined|_q), (?!byItself)/.test(LIFE) && unatt === 2 && gateOf(/resumePaced\(this\.app, go, \{ extra: \{ stay: true, bulk: true \} \}\)/.test(read('src/lib/layout.js'))) && !/unattended/.test(read('src/lib/resume-pacer.js')), 'a person\'s yes on a refusal\'s card is a press, whatever it joined; two places resume with nobody pressing (the one after an exit, a pool\'s move); neither bulk resume is one of them', { cleared, unatt });
  // a rail panel: opened by its person, or drawn again at the page's start and by a list that moved
  const RAIL = read('src/lib/sidebar-rail.js'), cutRail = RAIL.slice(RAIL.indexOf('    _railShow(id, { byItself = false } = {}) {'), RAIL.indexOf('    _railSync() {')), seen = [];
  const rail = Object.assign(new Function('localStorage', 'track', `return ({ ${cutRail} });`)({ setItem() { } }, () => { }), { isOpen: true, _activeTab: 'folders', _railEl: {}, toggle() { }, _updateTabs() { }, _railSync() { }, _railApplyTitle() { }, _render() { seen.push(this._panelPress === true); } });
  rail._railGo('agents'); rail._render(); rail._activeTab = 'folders'; rail._railShow('agents', { byItself: true }); rail._activeTab = 'folders'; rail._railShow('agents');
  ok(seen.join() === 'true,false,false,true' && gateOf(/_showAgentsDialog\?\.\(\{ container: c, byItself: this\._panelPress !== true \}\)/.test(RAIL)), 'a panel of the rail is its person\'s where they open it, and nobody\'s where the page draws it again by itself', seen);
}

console.log('— ④ what a conversation\'s window sends again, and its pages');
{
  const HERE = { type: 'attach', sessionId: 'view-1', viewOnly: true, backend: 'claude', backendSessionId: 'c-1', host: 'h1', cwd: '/w' };
  const view = (CV, o = {}) => { const v = Object.create(CV.prototype), frames = []; Object.assign(v, { frames, sessionId: 'sess-1', app: {}, winInfo: {}, _readOnly: false, _suspended: false, _disposed: false, _historyReadyOff: () => { }, _attachSlabHint: () => 'floor', _nameDoubt() { }, _getSessionIds: () => ({ backend: 'codex', backendSessionId: 'c-1', cwd: '/w', host: 'h1' }), _sayReaderRestarting() { },
    ws: { request: (f) => { frames.push(f); return () => { }; }, send: (f) => { frames.push(f); throw new Error('sent: far enough'); } } }, o); return v; };
  const went = (v, fn) => { try { fn(v); } catch (e) { if (!/far enough/.test(e.message)) throw e; } return v.frames.map((f) => ofFrame(f)).join(); };
  const sends = (CV) => ({
    'a socket that came back': went(view(CV), (v) => v._reattach(true)), 'the re-ask\'s clock': went(view(CV), (v) => v._askHistory()), 'a history window\'s clock': went(view(CV, { _readOnly: true, _viewAttachSpec: HERE }), (v) => v._askHistory()),
    'its history can be read: drawn again': went(view(CV, { _readOnly: true, _viewAttachSpec: HERE }), (v) => v._reloadHistory()),
    '«Try now»': went(view(CV, { _historyTryOut: true }), (v) => v._askHistory()), '«Try now», then drawn': went(view(CV, { _historyTryOut: true }), (v) => v._reloadHistory()), 'a Retry': went(view(CV, { _readOnly: true, _viewAttachSpec: HERE }), (v) => v._reloadHistory({ press: true })), 'a Retry of a live one': went(view(CV), (v) => v._reloadHistory({ press: true })) });
  const now = sends(ChatView), want = Object.fromEntries(Object.keys(now).map((k, i) => [k, i < 4 ? 'nobody' : 'the person']));
  ok(J(now) === J(want), 'a socket that came back, the clock that asks for a history again and what follows it: by itself; «Try now» and a Retry: the person\'s, to the answer', now);
  const CVS = read('src/lib/chat-view.js'), { ChatView: Silent } = await page('src/lib/chat-view.js', anchored(CVS, 'const askedAgain = (view, press = false) => itselfWord(!(press || view._historyTryOut));', 'const askedAgain = () => ({});', 'what it sends again says nothing'), 'silent-again'), red = sends(Silent);
  ok(Object.values(red).every((x) => x === 'the person'), 'RED (without the word, a copy): each of them goes as the person\'s', red);
  // its pages: the person's scroll in a window of theirs, the same in one a layout laid again, the watch of a review that runs, what was missed while the page was away
  const paged = async (CV) => {
    const one = async (o, fn) => (await sentBy(() => Promise.resolve(fn(view(CV, o))).catch(() => { }))).map(([, i]) => ofRequest(i)).join();
    const polled = await one({ _readOnly: true, sessionId: 'view-1', _windowEnd: 4 }, async (v) => { const had = [globalThis.setTimeout, globalThis.document]; let tick = null; globalThis.setTimeout = (f) => { tick = f; return 1; }; globalThis.document = { hidden: false }; try { v._startReadOnlyPolling(); } finally { [globalThis.setTimeout, globalThis.document] = had; } const doc = globalThis.document; globalThis.document = { hidden: false }; try { await tick(); } finally { clearTimeout(v._readOnlyPollTimer); if (doc === undefined) delete globalThis.document; else globalThis.document = doc; } });
    return [await one({}, (v) => v._fetchMessages(0, 200)), await one({ winInfo: { _byItself: true } }, (v) => v._fetchMessages(0, 200)), polled, await one({ _windowStart: 0, _windowEnd: 4, _total: 4, _messages: [] }, (v) => v._reattachCatchUp()), await one({ _windowStart: 0, _windowEnd: 4, _total: 4, _messages: [] }, (v) => v._reattachCatchUp({ press: true }))];
  };
  const pages = await paged(ChatView);
  ok(J(pages) === J(['the person', 'nobody', 'nobody', 'nobody', 'the person']), 'its pages: a scroll in the person\'s window is theirs; the first pages of one a layout laid again, the watch of a review that runs and the catch-up after a break are not; the catch-up a person asks for again is', pages);
  const { ChatView: Mute } = await page('src/lib/chat-view.js', anchored(CVS, 'return this._fetchMessages(from, 200, { byItself: !press })', 'return this._fetchMessages(from, 200)', 'the catch-up says nothing'), 'silent-catch-up'), mute = await paged(Mute);
  ok(mute[3] === 'the person', 'RED (the catch-up without the word, a copy): it goes as the person\'s', mute);
  // …and what the redraw after such an ask sends for: the map of its turns, and of the whole conversation
  const redrawn = async (CV, how) => (await sentBy(() => { const v = view(CV, { _total: 60, _canPaginate: true, _chatMinimap: { render() { } } }); v._initGapMinimap = (o) => { v._gapFetch('/api/session-history-gap?made-up=1', o).catch(() => { }); }; if (how) { try { v._reattach(true, how); } catch (e) { if (!/far enough/.test(e.message)) throw e; } } v._probeTurns({}); })).map(([, i]) => ofRequest(i)).join();
  const maps = async (CV) => [await redrawn(CV, {}), await redrawn(CV, { press: true }), await redrawn(CV, null)], M3 = await maps(ChatView);
  ok(J(M3) === J(['nobody,nobody', 'the person,the person', 'the person,the person']) && gateOf(/&fullturnmap=1[^\n]*`, \{ byItself \}\);/.test(CVS)), 'drawn again after a socket came back, a window asks for its maps by itself; after a press, or at its opening by a person, as theirs', M3);
  const { ChatView: Forgets } = await page('src/lib/chat-view.js', anchored(CVS, 'const byItself = this._redrawOwn === true || asksByItself(', 'const byItself = asksByItself(', 'the redraw forgets who asked'), 'redraw-forgets'), M4 = await maps(Forgets);
  ok(M4[0] === 'the person,the person', 'RED (a copy whose redraw forgets it): the maps go as the person\'s', M4);
}

console.log('— ⑤ the accounts of a machine: a refusal of the page\'s own ask never holds a person\'s back');
{
  const scene = async (inst) => {
    const app = appOf(inst); Object.assign(app, { _nsFollowAccounts() { } }); let held = null; const answer = () => (held ? held.then(() => ({ ok: false, status: 403, json: async () => ({ error: 'held back by the list' }) })) : { ok: false, status: 403, json: async () => ({ error: 'held back by the list' }) });
    const whose = async (fn) => (await sentBy(fn, answer)).map(([, i]) => ofRequest(i)).join() || 'nothing asked', out = {};
    out.clock = await whose(() => app._warmHostAccountCache('h1', { byItself: true })); out.clockAgain = await whose(() => app._warmHostAccountCache('h1', { byItself: true }));
    out.person = await whose(() => app._warmHostAccountCache('h1')); out.personAgain = await whose(() => app._warmHostAccountCache('h1'));
    let go = null; held = new Promise((r) => { go = r; });
    out.joined = await whose(async () => { app._warmHostAccountCache('h2', { byItself: true }); await settle(); app._warmHostAccountCache('h2'); go(); await settle(); held = null; });
    return out;
  };
  const now = await scene(install), want = { clock: 'nobody', clockAgain: 'nothing asked', person: 'the person', personAgain: 'nothing asked', joined: 'nobody,the person' };
  ok(J(now) === J(want), 'refused by that machine\'s list, the page\'s own ask rests for its 15 seconds; a person\'s goes at once, and one that met it on its way goes after it; a person\'s own that failed rests as before', now);
  const rests = await scene(await loadLifecycle(anchored(LIFE, " && (byItself || own[hostId] !== false)) return;", ') return;', 'a person waits for the clock\'s refusal'), PARTS)), alone = await scene(await loadLifecycle(anchored(LIFE, "      if (own[hostId] === 'owed') { own[hostId] = false; return this._warmHostAccountCache(hostId); }\n", '', 'one that met it is told its refusal'), PARTS));
  // …AND TAKES NOTHING AWAY: what the person's look learned stands, the form over it is not drawn anew, and the page's next look rests as long as an answer holds
  const after = async (inst) => { const app = appOf(inst); let drawn = 0; Object.assign(app, { _nsFollowAccounts() { drawn++; } }); let no = false; const answer = () => (no ? { ok: false, status: 400, json: async () => ({ error: 'not by itself', code: 'hub_act_denied' }) } : { ok: true, status: 200, json: async () => ({ hostSubs: ['a1'], ownLogins: {}, verdicts: { a1: { usable: true } } }) });
    const whose = async (o) => (await sentBy(() => app._warmHostAccountCache('h1', o), answer)).map(([, i]) => ofRequest(i)).join() || 'nothing asked', out = [await whose()]; no = true; app._hostAcctWarmAt.h1 = 1; drawn = 0; out.push(await whose({ byItself: true }), app._hostAcctWarmState.h1, !!app._hostUnheard?.h1, drawn, await whose({ byItself: true }), await whose()); return out.join(' · '); };
  const stands = await after(install), wiped = await after(await loadLifecycle(anchored(LIFE, "if (byItself && heard && own[hostId] !== 'owed' && refusedByName(e))", 'if (false)', 'the refusal wipes what was learned'), PARTS));
  ok(stands === 'the person · nobody · done · false · 0 · nothing asked · the person', 'refused by that machine\'s list, the page\'s own look leaves the person\'s answer as it was, and rests', stands);
  ok(/^the person · nobody · error · true · 1 · /.test(wiped), 'RED (a copy): the machine reads as not heard, over an answer that stood', wiped);
  const APP = read('src/lib/app.js');
  ok(gateOf(/this\._updateAcctRow\?\.\(\{ byItself: !press \}\);/.test(APP)) && gateOf(/this\._warmHostAccountCache\?\.\(hostId, \{ byItself \}\);/.test(APP)) && [...APP.matchAll(/_nsFollowAccounts\?\.\(\{ press: true \}\)/g)].length === 2, 'an open New Session form that follows the accounts asks its machine by itself; a Create that asks anew, and the form shown again, as the person');
  ok(rests.person === 'nothing asked' && alone.joined === 'nobody', 'RED (copies): the person waits for a refusal that was not theirs; the one that met the page\'s ask is told its refusal', { rests, alone });
}

console.log('— ⑥ the census: what a clock or a replay of the page asks carries the word');
{
  const at = (a) => `${a.file} · ${a.door}`, rows = new Set(OPEN_BEFORE.map((r) => `${r[0]} · ${r[1]}`));
  const judge = (override = {}) => { const c = censusPageAsks({ root: REPO, override }), ran = c.asks.filter((a) => a.runs), bare = ran.filter((a) => !a.says); return { ...c, ran, red: bare.filter((a) => !rows.has(at(a))).map((a) => `${at(a)} (line ${a.line}, run by line ${a.runs})`), gone: [...rows].filter((k) => !bare.some((a) => at(a) === k)) }; };
  const now = judge();
  ok(now.red.length === 0, `${now.asks.length} asks of the ${now.doors.length} doors and ${now.frames.length} frames that read whose press it is; ${now.ran.length} are run by a clock or a replay of the page's own: each says so, or its row says what the person has in front of them`, now.red);
  ok(now.gone.length === 0 && OPEN_BEFORE.every((r) => r.length === 3 && r[2].length > 20), 'no row outlives its ask; each says why', now.gone);
  ok(now.doors.length >= 40 && ['attach', 'create', 'history-ask'].every((f) => now.frames.includes(f)) && now.asks.length >= 60 && now.ran.filter((a) => a.says).length >= 8, 'it reads the doors from the hub\'s own source and finds the page\'s asks of them', { doors: now.doors.length, frames: now.frames, asks: now.asks.length, says: now.ran.filter((a) => a.says).length });
  for (const [name, [file, fn]] of Object.entries(LAYS_THE_WORD)) { const text = read(file), i = text.search(new RegExp(`(?:const ${fn} = |async ${fn}\\()`)), body = i < 0 ? '' : text.slice(i, i + 900); ok(gateOf(/\bbyItself\b|\bitselfWord\(/.test(body)), `${name}: the function it names holds the word`, body.slice(0, 120)); }
  const bar = 'src/lib/chat-status-bar.js', mute = judge({ [bar]: anchored(read(bar), ', askInit({ byItself: true }));   // row B-0577: the chip\'s own clock', ');', 'the chip\'s clock says nothing') });
  // MANAGE AGENTS DRAWS ITSELF AGAIN at a push, a watch, a link that came back, a page's start: what it then asks of a machine says so, and a machine's «no» takes nothing away
  const MA = 'src/lib/manage-agents.js', MAS = read(MA), silentMA = judge({ [MA]: anchored(MAS, "`/api/backend-status${recheck ? '?recheck=1' : ''}`, { byItself })", "`/api/backend-status${recheck ? '?recheck=1' : ''}`)", 'its look at a machine says nothing') });
  ok(silentMA.red.some((x) => x.startsWith(`${MA} · /api/hosts/:/backend-status (`)), 'RED (its redraw\'s look at a machine without the word, a copy): said by its file and door', silentMA.red);
  const LIB = fs.readdirSync(path.join(REPO, 'src/lib')).filter((f) => f.endsWith('.js')).map((f) => [f, read(`src/lib/${f}`)]), hooks = (re) => LIB.flatMap(([f, t]) => [...t.matchAll(re)].map(() => f)).sort().join(' ');
  ok(hooks(/_agentsRefreshHook\?\.\(\)/g) === Array(4).fill('manage-agents.js').join(' ') && hooks(/_agentsRefreshHook\?\.\(\{ byItself/g) === ['app.js', 'app.js', ...Array(6).fill('manage-agents.js'), 'session-lifecycle.js'].join(' '), 'who draws it again: four presses (an account added, two; a door to it; a row\'s own button), and nine that nobody pressed, each with the word', [hooks(/_agentsRefreshHook\?\.\(\)/g), hooks(/_agentsRefreshHook\?\.\(\{ byItself/g)]);
  const LOOK = (/\n( {6}const look = \(what, r\) => \{[^\n]*\};)\n/.exec(MAS) || [])[1] || '', { refusedByName } = require('../src/device-acts.js'), had = { claude: {} }, no = { error: 'not by itself', code: 'hub_act_denied' }, gone = { error: 'no answer' };
  const looks = (byItself, first, r) => { const read_ = {}, look = new Function('refusedByName', 'byItself', 'read', `${LOOK}\nreturn look;`)(refusedByName, byItself, read_); if (first) look('status', first); return look('status', r); };
  ok(!!LOOK && looks(true, had, no) === had && looks(true, null, no) === no && looks(true, had, gone) === gone && looks(false, had, no) === no, 'refused by that machine\'s list, a redraw keeps what was read last; with nothing read, or a machine that does not answer, it is said; a person\'s own look is never answered with an older one');
  const FAILED = (/\nconst lookFailed = ([^\n]*);\n/.exec(read('src/server/exit-routes.js')) || [])[1], sent = [], res = { status: (s) => ({ json: (b) => sent.push([s, b.code || null]) }) }; if (FAILED) for (const e of [Object.assign(new Error('x'), { code: 'hub_act_denied' }), Object.assign(new Error('x'), { code: 'ENOENT' })]) new Function('DA', `return ${FAILED};`)({ refusedByName })(res, e);
  ok(J(sent) === J([[400, 'hub_act_denied'], [400, null]]) && gateOf(/refusedByName\(e\) \? \{ code: e\.code \}/.test(read('src/server/account-usage-routes.js'))), 'the hub\'s answer carries the refusal\'s own name, and no other failure\'s', sent);
  const fresh = judge({ 'src/lib/made-up.js': "import { fetchJson } from './utils.js';\nexport function watch(h) { const look = async () => { await fetchJson('/api/sysinfo?host=' + h); }; look(); setInterval(look, 5000); }\nregisterWindowType({ type: 'made-up', action: 'openMadeUp', replay: (app, spec) => openMadeUp(app, spec.h) });\nfunction openMadeUp(app, h) { fetchJson(`/api/hosts/${h}/accounts-status`); }\nexport function press(h) { return fetchJson('/api/sysinfo?host=' + h); }\n" });
  ok(mute.red.length === now.red.length + 1 && mute.red.some((x) => x.startsWith(`${bar} · /api/workflow (`)), 'RED (the clock of a running workflow\'s chip without the word, a copy): said by its file and door', mute.red);
  const made = fresh.red.filter((x) => x.startsWith('src/lib/made-up.js'));
  ok(made.length === 2 && /\/api\/sysinfo \(line 2, /.test(made.join()) && /\/api\/hosts\/:\/accounts-status \(line 4, /.test(made.join()), 'RED (a made-up file): a new clock\'s ask and a new window laid again by a layout are each said; the press beside them is not', made);
  const deaf = pressDoors({ root: REPO, override: { 'src/routes/made-up.js': "const { pressOfReq } = require('./vault.js');\nmodule.exports = (app) => { app.get('/api/made-up/:id', (req, res) => { res.json(pressOfReq(req)); }); };\n" } });
  ok(deaf.http.has('/api/made-up/:') && !pressDoors({ root: REPO }).http.has('/api/made-up/:'), 'a new door that reads whose press it is joins the census by itself');
}
report();
