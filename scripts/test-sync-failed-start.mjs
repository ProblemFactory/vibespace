#!/usr/bin/env node
// test-sync-failed-start — ROW B-96af (lane bl-windows, 主开发 r11094 / r11097): NOT READ IS NEVER EMPTY, for every store of the page. A
// start of the page's sync store that got NO answer (a failed fetch, an error that is no hold) was taken as READ and EMPTY: the composer
// showed an empty box for a conversation with a stored draft, and the next keystroke wrote over that draft on the hub; the Stage wrote its
// stored recent order and a hero's workspace record from nothing. THE CURE, in ONE place (src/lib/utils.js StateSync): a failed start is
// held as a hold is — marked unread, a text set kept and JOINED at the first whole state, a structured set not sent and said once, the
// resync naming it — and asked again by itself on its steps (5 s, 15 s, 60 s, then each 5 min; one request a step; stopped once read).
// THE WORLD is test-sync-store-hold's, a BYTE COPY (主开发 r11097 ruling 1: my own copy, pinned equal — §0), over the REAL SyncStore, the
// ws-handler's state cases and the client's StateSync class cut verbatim; the class is handed in through the world's own `cls` door with a
// prelude that shadows `fetch` (a store in FAILING gets no answer) and the timers (a fake clock), so no line of the world changes.
//   ① a failed start is marked (its mark says failed); a draft typed meanwhile is NOT sent and JOINS the stored draft at the first step
//   ② a structured set (the Stage's recent order, a hero's workspace record) is not sent and is said once; the stored values stand
//   ③ the reconnect's resync names the failed store and the hub answers a whole state
//   ④ the re-ask never storms: fifteen requests in a failed hour, one clock at a time; stopped once read; no visibility road
//   ⑤ a store the HUB holds is unchanged (no «failed», no steps: the hub's lift answers it)
//   ⑥ the composer's ONE line: its placeholder says a reload of this page loses what is typed (zh, ja)
// RED CONTROLS: the class before this row (U4's tiny follow, 8cf8171ab) — the stored draft overwritten, the Stage's values replaced, the
// resync silent, one request an hour; a drifted world copy; the placeholder without its clause.
// Run: node scripts/test-sync-failed-start.mjs
import { scratch, landingWriter } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const S = JSON.stringify;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (cond, ms = 2000) => { for (let t = 0; t < ms && !cond(); t += 5) await sleep(5); return cond(); };
const { SyncStore } = require(path.join(REPO, 'src/sync-store.js'));
const { arrivalVerdict } = require(path.join(REPO, 'src/sync-arrival.js'));

// ── THE PLACED REFUSAL (as the hold suite's): the read of a named file fails (EIO) while it is in REFUSE — ⑤'s hub-held store ──
const REFUSE = new Set();
const eio = (p) => Object.assign(new Error(`EIO: i/o error, read '${path.basename(String(p))}'`), { code: 'EIO' });
const realReadSync = fs.readFileSync, realRead = fs.promises.readFile;
fs.readFileSync = function (p, ...a) { if (REFUSE.has(String(p))) throw eio(p); return realReadSync.call(this, p, ...a); };
fs.promises.readFile = function (p, ...a) { if (REFUSE.has(String(p))) return Promise.reject(eio(p)); return realRead.call(this, p, ...a); };

// ── the real code, cut verbatim ──
const handler = read('src/ws-handler.js');
const a0 = handler.indexOf("        case 'state-set': {"), b0 = handler.indexOf("        case 'layout-sync': {");
const CASES = a0 > 0 && b0 > a0 ? handler.slice(a0, b0) : '';
const utils = read('src/lib/utils.js');
const c0 = utils.indexOf('class StateSync {'), c1 = utils.indexOf('\nlet _stateSync = null;');
const CLASS = c0 > 0 && c1 > c0 ? utils.slice(c0, c1) : '';
ok(/case 'state-set'/.test(CASES) && /case 'state-resync'/.test(CASES) && /init\(storeName\) \{/.test(CLASS) && /_markFailed\(storeName\) \{/.test(CLASS), 'src/ws-handler.js: the state cases and src/lib/utils.js: StateSync cut verbatim (with its failed-start road)');

// ── THE WORLD: test-sync-store-hold's, byte for byte (from «const SAVED =» to its world's end) ──
const SAVED = 'a draft the person has not sent';
const MADE = {
  drafts: { version: 41, data: { 'chat:sess-a': SAVED, 'chat:sess-b': 'a draft another page sent while held', 'doc:\u0001/home/userL/notes.md': [{ id: 'c1', text: 'a comment row' }] } },
  stage: { version: 12, data: { slot: 'q2', grid: '2x2', hero: 'claude:0b5e7c1a-1111-4222-8333-944455556666', lru: S(['claude:a', 'claude:b']), 'ws:claude:k1': S([{ openSpec: { type: 'files', path: '/home/userL' }, closedByLru: true }]) } },
  uploads: { version: 7, data: { 'upload:1-0': { name: 'a.txt', path: '/home/userL/a.txt', size: 3, date: 1, status: 'done' } } },
  settings: { version: 3, data: {} },
};
let WORLDS = 0;   // each world its own folder: a refused file of one world must never be another world's
const fileOf = (dir, name) => path.join(dir, name === 'drafts' ? 'drafts.json' : `${name}-sync.json`);
function world(name, { torn = false, readable = false, Store = SyncStore, cls = CLASS, fetchGate = null } = {}) {
  const dir = scratch('sync-hold-' + name + '-' + (++WORLDS)); fs.mkdirSync(dir, { recursive: true });
  const file = fileOf(dir, name);
  const bytes = torn ? '{"version": 41, "data": {"chat:sess-a": "a draft cut off in the mid' : S(MADE[name], null, 2);
  fs.writeFileSync(file, bytes);
  if (!torn && !readable) REFUSE.add(file);
  const wss = { clients: new Set() };
  const stores = { [name]: new Store(name, file, wss, { saveDelay: 20, writer: landingWriter() }) };
  const getSyncStore = (n) => stores[n];
  const activeSessions = new Map();
  const handle = CASES ? new Function('getSyncStore', 'activeSessions', 'putbackBelt', `return function handle(data, ws) { switch (data.type) {\n${CASES}\n} };`)(getSyncStore, activeSessions, (b, v) => v) : () => { };
  // the page's first load, through the store's own answer (the route above answers the same way)
  const fetchFake = async (url) => {
    const st = getSyncStore(String(url).split('/').pop());
    const ans = st.snapshotAnswer();
    if (fetchGate) await fetchGate();   // ⑮: the answer is held back until the scene lets it go
    return { ok: ans.status === 200, status: ans.status, json: async () => JSON.parse(S(ans.body)) };
  };
  const StateSync = cls ? new Function('fetch', 'arrivalVerdict', cls + '\nreturn StateSync;')(fetchFake, arrivalVerdict) : null;
  const page = (pname) => {
    const globals = [], states = [], sent = [], heard = [], errors = [];
    // a throw in the page's handler is RECORDED: the hub's own sends swallow it (try / catch around ws.send), a real page would not see it either
    const sock = { name: pname, readyState: 1, send(m) { const x = JSON.parse(m); heard.push(x); for (const h of globals) { try { h(x); } catch (e) { errors.push(String(e && e.message)); throw e; } } } };
    let queued = null;   // ⑳: while held, this page's sends wait — released in a placed order (two pages' arrivals at the hub)
    const deliver = (d) => { sent.push(JSON.parse(S(d))); if (sock.readyState === 1) handle(JSON.parse(S(d)), sock); };
    const wm = { onGlobal: (h) => globals.push(h), onStateChange: (h) => states.push(h), send: (d) => { if (queued) queued.push(d); else deliver(d); } };
    wss.clients.add(sock);
    const sync = new StateSync(wm);
    return { sock, sync, sent, heard, errors, handle: (d) => handle(d, sock), reconnect: () => { sock.readyState = 1; for (const h of states) h(true); }, drop: () => { sock.readyState = 3; for (const h of states) h(false); },
      hold: () => { queued = queued || []; }, release: () => { const q = queued || []; queued = null; for (const d of q) deliver(d); },
      releaseOne: () => { if (queued && queued.length) deliver(queued.shift()); },   // ㉑: the first held send only — the rest still held
      loseHeld: () => { queued = null; } };   // ㉑ (r4180): the held sends died with the socket — never delivered
  };
  const restart = () => { const old = stores[name]; if (old && old._hold) old._hold.stop(); stores[name] = new Store(name, file, wss, { saveDelay: 20, writer: landingWriter() }); return stores[name]; };   // (a restart: the old process's hold ends with it)
  return { dir, file, bytes, get store() { return stores[name]; }, stores, page, wss, restart };
}

const setsOf = (p, key) => p.sent.filter((m) => m.type === 'state-set' && m.key === key);

// ── THE INJECTION (no line of the world above changes): the class's source is handed in with a prelude that shadows `fetch` (a
//    start that gets NO answer while a store is in FAILING) and the timers (the fake clock below) — the world's own `cls` door ──
const FAILING = new Set();
const CLOCK = { t: 0, q: [], id: 0, calls: 0 };
CLOCK.setTimeout = (fn, ms) => { const id = ++CLOCK.id; CLOCK.q.push({ id, at: CLOCK.t + Math.max(0, Number(ms) || 0), fn }); return id; };
CLOCK.clearTimeout = (id) => { CLOCK.q = CLOCK.q.filter((x) => x.id !== id); };
CLOCK.settle = async () => { for (let i = 0; i < 8; i++) { await new Promise((r) => setImmediate(r)); } };
CLOCK.advance = async (ms) => {
  const end = CLOCK.t + ms;
  for (;;) { CLOCK.q.sort((a, b) => a.at - b.at); const n = CLOCK.q[0]; if (!n || n.at > end) break; CLOCK.q.shift(); CLOCK.t = n.at; n.fn(); await CLOCK.settle(); }
  CLOCK.t = end;
};
CLOCK.reset = () => { CLOCK.t = 0; CLOCK.q = []; CLOCK.calls = 0; };
globalThis.__VS96 = { failing: FAILING, clock: CLOCK, navigator: { userActivation: { isActive: true } } };   // r11162 J5: the page's user activation, planted
const PRELUDE = "const __real = fetch; fetch = async (u) => { globalThis.__VS96.clock.calls++; if (globalThis.__VS96.failing.has(String(u).split('/').pop())) throw new Error('planted: no answer'); return __real(u); };\n"
  + 'const setTimeout = globalThis.__VS96.clock.setTimeout, clearTimeout = globalThis.__VS96.clock.clearTimeout;\n'
  + 'const navigator = globalThis.__VS96.navigator;\n';
const withPrelude = (cls) => PRELUDE + cls;
// THE TIP's class (U4's tiny follow, 8cf8171ab) — every red below: the class before this row
const TIP_CLASS = (() => {
  let c = CLASS;
  const cut = (from, to) => { if (!c.includes(from)) return null; c = c.replace(from, to); return c; };
  if (!cut("    if (had && had.failed && (!had.unread || had.unread.failed) && typeof had.reload === 'function') { had.failed = false; had.again = true; had.loaded = had.reload(); }   // row B-96af: a failed start's unread mark is its own (never a hold's)\n",
    "    if (had && had.failed && !had.unread && typeof had.reload === 'function') { had.failed = false; had.again = true; had.loaded = had.reload(); }\n")) return null;
  c = c.split('this._markFailed(storeName); ').join('');
  return c;
})();

console.log('§0 the world is the hold suite\'s own, byte for byte (主开发 r11097 ruling 1: my own copy, pinned equal)');
const WORLD_END = '  return { dir, file, bytes, get store() { return stores[name]; }, stores, page, wss, restart };\n}\n';   // the world's own last line
const worldOf = (src) => { const a = src.indexOf('const SAVED = '), b = a > 0 ? src.indexOf(WORLD_END, a) : -1; return b > a ? src.slice(a, b + WORLD_END.length) : ''; };
const HOLD = read('scripts/test-sync-store-hold.mjs'), MINE = read('scripts/test-sync-failed-start.mjs');
ok(worldOf(HOLD).length > 2000 && worldOf(HOLD) === worldOf(MINE), 'the fake world (MADE, fileOf, world) is test-sync-store-hold\'s, byte for byte — a change there is a change here, or this leg is red', { hold: worldOf(HOLD).length, mine: worldOf(MINE).length });
ok(worldOf(HOLD).replace('saveDelay: 20', 'saveDelay: 21') !== worldOf(MINE), 'RED CONTROL (a one-character drift in the copy): the pin names it');
ok(!!TIP_CLASS && TIP_CLASS !== CLASS, 'the red class (the tip before this row) is cut from this one by its two named lines');

console.log('① A FAILED START IS HELD AS A HOLD IS — a draft typed meanwhile is kept and JOINED; the stored draft survives');
const draftScene = async (cls) => {
  CLOCK.reset(); FAILING.clear(); FAILING.add('drafts');
  const w = world('drafts', { readable: true, cls: withPrelude(cls) });
  const p = w.page('A');
  const first = await p.sync.init('drafts');
  const marked = p.sync.unreadOf('drafts');
  p.sync.set('drafts', 'chat:sess-a', 'typed while it could not be read');
  await CLOCK.settle();
  const sentWhileFailed = setsOf(p, 'chat:sess-a').length;
  const hubWhile = w.store.data['chat:sess-a'];
  FAILING.delete('drafts');
  await CLOCK.advance(5000);   // the first step
  await until(() => !p.sync.unreadOf('drafts'), 500);
  return { first, marked: !!marked, failedMark: !!(marked && marked.failed), sentWhileFailed, hubWhile, hubAfter: w.store.data['chat:sess-a'], unreadAfter: !!p.sync.unreadOf('drafts'), calls: CLOCK.calls };
};
const D1 = await draftScene(CLASS), D1red = await draftScene(TIP_CLASS);
ok(D1.first === false && D1.marked && D1.failedMark, '① a start that got no answer answers false AND is marked unread (its mark says failed: never a hold\'s) — every surface says it in the hold\'s words', D1);
ok(D1.sentWhileFailed === 0 && D1.hubWhile === SAVED, '① a draft typed meanwhile is NOT sent — the hub keeps the stored draft', D1);
ok(typeof D1.hubAfter === 'string' && D1.hubAfter.includes(SAVED) && D1.hubAfter.includes('typed while it could not be read') && !D1.unreadAfter, '① at the first step the start is asked again, READ, and the typed text JOINS the stored draft (the saved text, then the typed) — nothing lost', D1);
ok(D1red.hubAfter === 'typed while it could not be read' && D1red.sentWhileFailed > 0, 'RED CONTROL (the tip before this row): the keystroke reaches the hub and the stored draft is GONE', D1red);

console.log('② A STRUCTURED SET IS NOT SENT AND IS SAID ONCE — the Stage\'s stored recent order and workspace record stand');
const stageScene = async (cls) => {
  CLOCK.reset(); FAILING.clear(); FAILING.add('stage');
  const w = world('stage', { readable: true, cls: withPrelude(cls) });
  const p = w.page('A'); const said = [];
  p.sync.onUnread((store, u, facts) => { if (store === 'stage' && facts && facts.notKept) said.push(store); });
  await p.sync.init('stage');
  p.sync.set('stage', 'lru', S(['claude:z'])); p.sync.set('stage', 'ws:claude:k1', S([]));
  await CLOCK.settle();
  const sent = p.sent.filter((m) => m.type === 'state-set' && m.store === 'stage').length;
  FAILING.delete('stage'); await CLOCK.advance(5000); await until(() => !p.sync.unreadOf('stage'), 500);
  return { sent, said: said.length, lru: w.store.data.lru, ws: w.store.data['ws:claude:k1'] };
};
const G1 = await stageScene(CLASS), G1red = await stageScene(TIP_CLASS);
ok(G1.sent === 0 && G1.said === 1 && G1.lru === MADE.stage.data.lru && G1.ws === MADE.stage.data['ws:claude:k1'], '② the Stage\'s sets after a failed start are NOT sent and are said ONCE (not kept); its stored recent order and a hero\'s workspace record stand after the read', G1);
ok(G1red.sent > 0 && G1red.lru !== MADE.stage.data.lru, 'RED CONTROL (the tip before this row): the stored recent order is REPLACED by the page\'s one key, the workspace record emptied', G1red);

console.log('③ THE RESYNC NAMES A FAILED STORE — the hub answers a WHOLE state');
const resyncScene = async (cls) => {
  CLOCK.reset(); FAILING.clear(); FAILING.add('drafts');
  const w = world('drafts', { readable: true, cls: withPrelude(cls) });
  const p = w.page('A');
  await p.sync.init('drafts');
  p.drop(); p.reconnect(); await CLOCK.settle();
  const rs = p.sent.filter((m) => m.type === 'state-resync').pop() || null;
  const snap = p.heard.some((m) => m.type === 'state-snapshot' && m.store === 'drafts');
  return { named: !!(rs && Array.isArray(rs.unread) && rs.unread.includes('drafts')), snap, unread: !!p.sync.unreadOf('drafts'), draft: p.sync.get('drafts', 'chat:sess-a') || null };
};
const R1 = await resyncScene(CLASS), R1red = await resyncScene(TIP_CLASS);
ok(R1.named && R1.snap && !R1.unread && R1.draft === SAVED, '③ the reconnect\'s resync names the failed store; the hub answers a whole state; the store reads, the stored draft shown', R1);
ok(!R1red.named, 'RED CONTROL (the tip before this row): the resync never names it — a failed store at version 0 waits for ops, not a whole state', R1red);

console.log('④ THE RE-ASK NEVER STORMS (r11097 ruling 3) — one request a step, 5 s, 15 s, 60 s, then each 5 min; stopped once read');
const stepScene = async (cls, { readAfter = null } = {}) => {
  CLOCK.reset(); FAILING.clear(); FAILING.add('drafts');
  const w = world('drafts', { readable: true, cls: withPrelude(cls) });
  const p = w.page('A');
  await p.sync.init('drafts');
  await CLOCK.advance(3600e3);   // a failed spell of an hour
  const inHour = CLOCK.calls, timersAtOnce = CLOCK.q.length;
  let afterRead = null;
  if (readAfter) { FAILING.delete('drafts'); await CLOCK.advance(300e3); await CLOCK.advance(3600e3); afterRead = CLOCK.calls - inHour; }
  return { inHour, timersAtOnce, afterRead, unread: !!p.sync.unreadOf('drafts') };
};
const ST = await stepScene(CLASS, { readAfter: true }), STred = await stepScene(TIP_CLASS);
// the starts at t = 0; the re-asks at 5, 20, 80 s, then each 300 s: 380 … 3380 (eleven) — fifteen requests in the hour
ok(ST.inHour === 15 && ST.timersAtOnce <= 1, '④ an hour of a store that never answers: FIFTEEN requests (the start, 5 s, 15 s, 60 s, then each 5 min), never two clocks at once', ST);
ok(ST.afterRead === 1 && !ST.unread, '④ once it reads, the steps STOP: one request reads it, then nothing in the next hour', ST);
ok(STred.inHour === 1, 'RED CONTROL (the tip before this row): a failed boot start is never asked again — one request in the hour, the store held for the page\'s life', STred);
ok(!/visibilitychange|document\.hidden|visibilityState/.test(CLASS), '④ nothing more while the page is hidden: the class keeps no visibility road — the step\'s own clock only');

console.log('⑤ A HUB-HELD STORE IS UNCHANGED — no re-ask (the hub\'s own lift answers it)');
{
  CLOCK.reset(); FAILING.clear();
  const w = world('drafts', { cls: withPrelude(CLASS) });   // REFUSE: the hub holds it
  const p = w.page('A');
  const a = await p.sync.init('drafts');
  await CLOCK.advance(3600e3);
  const u = p.sync.unreadOf('drafts');
  ok(a === false && !!u && !u.failed && CLOCK.calls === 1, '⑤ a store the HUB holds is marked as before (no «failed»), asked ONCE — the hub\'s lift ends it, never the page\'s steps', { a, calls: CLOCK.calls, failed: u && u.failed });
}

console.log('⑥ WHAT A PERSON READS — the composer\'s placeholder carries the reload clause (r11097 rulings 2 and 4)');
{
  const ci = read('src/lib/chat-input.js'), zh = read('src/lib/i18n-zh.js'), ja = read('src/lib/i18n-ja.js');
  const KEY = 'Your saved drafts can’t be read right now: what you type stays on this page until they read again — reloading this page loses it';
  const has = (src) => src.includes(`this._textarea.placeholder = t('${KEY}');`);
  ok(has(ci) && zh.includes(JSON.stringify(KEY) + ':') && ja.includes(JSON.stringify(KEY) + ':'), '⑥ the ONE line of a surface: the composer\'s placeholder (held or failed) says a reload of this page loses what is typed — zh and ja rows');
  ok(!has(ci.replace(' — reloading this page loses it', '')), 'RED CONTROL (the placeholder without the clause): the pin names it');
}

// ── THE FOLLOW (主开发 r11162): each red below is THIS class without its OWN lines of the follow (named pieces, each found or red) ──
const cutOf = (name, pairs, base = CLASS) => { let c = base; for (const [a, b] of pairs) { if (!c || !c.includes(a)) { ok(false, 'a red of the follow finds its line in the class: ' + name, a.slice(0, 140)); return null; } c = c.split(a).join(b); } return c; };
const NO_J1 = cutOf('J1', [["      if (s.typedWhileUnread && s.typedWhileUnread.has(op.key)) { if (s.seenWhileUnread) s.seenWhileUnread.delete(op.key); return; }\n", '']]);
const NO_J2_READING = cutOf('J2 reading', [["      s.reading = true;   // r11162 J2: until this read answers, a set is kept as while unread (never sent over a stored value the page never saw)\n", '']]);
const NO_J2_BOUND = cutOf('J2 bound', [["        const { res, snap } = await this._boundedRead(storeName);   // r11162 J2: cut at its bound — a read that never settles is a failed one\n", '        const res = await fetch(`/api/sync/${storeName}`);\n        const snap = await res.json();\n']]);
const NO_J3 = cutOf('J3', [['      if (saw || shown) sent.set(', '      if (saw) sent.set(']]);
const NO_J5 = cutOf('J5', [["      else this._sayNotKept(storeName);   // r11162 J5: at a person's act\n", "      else if (!s.unread.notKeptSaid) { s.unread.notKeptSaid = true; this._tellUnread(storeName, s.unread, { notKept: true }); }\n"]]);
const NO_J6 = cutOf('J6', [["    if (s.unread.failed) delete s.unread.failed;   // r11162 J6: the hub's HOLD is said as a hold (_markFailed sets its own mark after this call)\n", ''], ["    if (s.reaskT) { clearTimeout(s.reaskT); s.reaskT = null; }   // the hub's lift answers a held store, never the page's steps\n", '']]);
// «a class that keeps stepping»: its step trusts the mark alone and a held answer lays the next step
const keepsStepping = (c) => cutOf('keeps stepping', [['      if (s.failed && s.unread && s.unread.failed) this.init(storeName);', '      if (s.unread && s.unread.failed) { s.failed = true; this.init(storeName); }'], ['if (snap && snap.held === true) { s.readingOps = null; this._applyUnread(storeName, snap);', 'if (snap && snap.held === true) { s.readingOps = null; this._applyUnread(storeName, snap); this._scheduleReask(storeName);']], c);
const ONE_CLOCK_CUT = cutOf('one clock', [['    if (!s || s.reaskT) return;   // ONE clock a store: never two requests in one step', '    if (!s) return;']]);
const TOLD_TWICE = cutOf('read told twice', [['for (const op of late) this._applyOp(storeName, op); return true; }', 'for (const op of late) this._applyOp(storeName, op); this._tellRead(storeName); return true; }']]);
const NOT_TOLD = cutOf('read never told', [["    if (becameRead) this._tellRead(storeName);   // r11092 W5: an EMPTY store's lift or resync tells no key — its being read is told\n", '']]);
const BOUND = Number((CLASS.match(/static START_READ_BOUND_MS = (\d+);/) || [])[1]) || 0;
ok(BOUND >= 5000 && BOUND <= 60000, 'r11162 J2: the class NAMES its read bound (StateSync.START_READ_BOUND_MS)', { BOUND });
const once = (s, part) => typeof s === 'string' && s.split(part).length === 2;
const NAV = globalThis.__VS96.navigator.userActivation;

console.log('⑦ r11162 J1 — A SECOND PAGE\'s TEXT NEVER REPLACES WHAT WAS TYPED HERE WHILE THE STORE IS UNREAD (two pages, one conversation)');
const X1 = 'X typed on page A while its drafts could not be read', Y1 = 'Y typed on page B in the same conversation';
const twoPages = async (cls) => {
  CLOCK.reset(); FAILING.clear(); FAILING.add('drafts'); NAV.isActive = true;
  const w = world('drafts', { readable: true, cls: withPrelude(cls) });
  const A = w.page('A'), B = w.page('B'), K = 'chat:sess-a';
  await A.sync.init('drafts');            // A's start gets no answer: held as failed
  FAILING.delete('drafts');
  await B.sync.init('drafts');            // B reads
  // A's box, by the composer's own landing rule (src/lib/chat-input.js landDraft, a box neither focused nor dirty): a plain value REPLACES
  // the box; a joined value (`prepended`) lands its prefix IN FRONT of the live box; a box that then differs is saved again
  let box = '', replaced = false;
  A.sync.on('drafts', K, (v, k, op) => { const val = typeof v === 'string' ? v : ''; if (op && op.prepended) box = val.slice(0, op.prepended) + box; else box = val; if (box === Y1) replaced = true; if (box !== val) A.sync.set('drafts', K, box); });
  box = X1; A.sync.set('drafts', K, X1);  // the person types on A (its autosave)
  await CLOCK.settle();
  B.sync.set('drafts', K, Y1);            // the person types the same conversation on B: the hub's op reaches A
  await CLOCK.settle();
  const boxAfterOp = box;
  await CLOCK.advance(5000); await until(() => !A.sync.unreadOf('drafts'), 500); await CLOCK.settle();
  return { boxAfterOp, replaced, box, hub: w.store.data[K] };
};
const T7 = await twoPages(CLASS), T7red = NO_J1 ? await twoPages(NO_J1) : null;
ok(T7.boxAfterOp === X1 && !T7.replaced && once(T7.hub, X1) && once(T7.hub, Y1) && T7.box === T7.hub, '⑦ the other page\'s op leaves the typed text in A\'s box; at A\'s first whole state the join puts B\'s text in front: both texts once each, on the hub and in the box — nothing lost, nothing doubled', T7);
ok(!!T7red && T7red.replaced && !(once(T7red.hub, X1) && once(T7red.hub, Y1)), 'RED CONTROL (the class without J1\'s line): B\'s op replaces A\'s box and the join loses or doubles a text', T7red);

console.log('⑧ r11162 J2 — THE START STILL IN FLIGHT IS NOT READ EITHER; A READ THAT NEVER SETTLES IS CUT AT ITS BOUND AND FAILED');
const inFlight = async (cls) => {
  CLOCK.reset(); FAILING.clear(); NAV.isActive = true;
  let release; const gate = new Promise((r) => { release = r; });
  const w = world('drafts', { readable: true, cls: withPrelude(cls), fetchGate: () => gate });
  const p = w.page('A');
  const loading = p.sync.init('drafts');
  p.sync.set('drafts', 'chat:sess-a', 'typed while the first read was out');
  await CLOCK.settle();
  const sentWhileOut = setsOf(p, 'chat:sess-a').length, hubWhileOut = w.store.data['chat:sess-a'];
  release(); const answered = await loading; await CLOCK.settle();
  return { sentWhileOut, hubWhileOut, answered, hub: w.store.data['chat:sess-a'] };
};
const T8a = await inFlight(CLASS), T8aRed = NO_J2_READING ? await inFlight(NO_J2_READING) : null;
ok(T8a.sentWhileOut === 0 && T8a.hubWhileOut === SAVED && T8a.answered === true && once(T8a.hub, SAVED) && once(T8a.hub, 'typed while the first read was out'), '⑧a a set made while the first read is out is NOT sent; the read lands and JOINS it (the stored draft, then the typed)', T8a);
ok(!!T8aRed && T8aRed.sentWhileOut > 0 && T8aRed.hubWhileOut !== SAVED, 'RED CONTROL (the class without J2\'s «reading»): the keystroke reaches the hub over the stored draft before the page has read it', T8aRed);
const neverSettles = async (cls) => {
  CLOCK.reset(); FAILING.clear(); NAV.isActive = true;
  let hang = true;
  const w = world('drafts', { readable: true, cls: withPrelude(cls), fetchGate: () => (hang ? new Promise(() => { }) : null) });
  const p = w.page('A');
  let answer = 'none'; p.sync.init('drafts').then((a) => { answer = a; });
  p.sync.set('drafts', 'chat:sess-a', 'typed while the first read hung');
  await CLOCK.settle();
  await CLOCK.advance(BOUND); await CLOCK.settle();
  const u = p.sync.unreadOf('drafts'); const atBound = { answer, failed: !!(u && u.failed) };
  hang = false;
  await CLOCK.advance(3600e3); await CLOCK.settle();
  return { atBound, unreadAfter: !!p.sync.unreadOf('drafts'), hub: w.store.data['chat:sess-a'], calls: CLOCK.calls };
};
const T8b = await neverSettles(CLASS), T8bRed = NO_J2_BOUND ? await neverSettles(NO_J2_BOUND) : null;
ok(T8b.atBound.answer === false && T8b.atBound.failed && !T8b.unreadAfter && once(T8b.hub, SAVED) && once(T8b.hub, 'typed while the first read hung'), '⑧b a first read that never settles is CUT at the bound and failed (said, asked again on its steps); the next step reads it and joins what was typed', T8b);
ok(!!T8bRed && T8bRed.atBound.answer === 'none' && T8bRed.calls === 1, 'RED CONTROL (the class without J2\'s bound): the start stays in flight for the page\'s life — one request in the hour, never failed, never read', T8bRed);
const stepHangs = async (cls) => {
  CLOCK.reset(); FAILING.clear(); FAILING.add('drafts'); NAV.isActive = true;
  let hang = false;
  const w = world('drafts', { readable: true, cls: withPrelude(cls), fetchGate: () => (hang ? new Promise(() => { }) : null) });
  const p = w.page('A');
  await p.sync.init('drafts');                 // fails at once: held, its first step in 5 s
  FAILING.delete('drafts'); hang = true;       // that step's request will never settle
  await CLOCK.advance(5000 + BOUND); await CLOCK.settle();
  const cutAt = { unread: !!p.sync.unreadOf('drafts'), timers: CLOCK.q.length };
  hang = false;
  await CLOCK.advance(3600e3); await CLOCK.settle();
  return { cutAt, unreadAfter: !!p.sync.unreadOf('drafts'), calls: CLOCK.calls };
};
const T8c = await stepHangs(CLASS), T8cRed = NO_J2_BOUND ? await stepHangs(NO_J2_BOUND) : null;
ok(T8c.cutAt.unread && T8c.cutAt.timers === 1 && !T8c.unreadAfter, '⑧c a step\'s request that never settles is cut at the bound: the store stays held and the NEXT step is laid (one clock) — it reads', T8c);
ok(!!T8cRed && T8cRed.unreadAfter && T8cRed.calls === 2, 'RED CONTROL (the class without J2\'s bound): the hung step stops the steps for good — two requests in the hour, never read', T8cRed);

console.log('⑨ r11162 J3 — A PERSON\'s EDIT OF A DRAFT THAT WAS SHOWN IS NOT UNDONE AT THE JOIN (a cut, and the clear a send makes)');
const V1 = 'a draft shown on page A, and the tail the person cuts', V1cut = 'a draft shown on page A', V2 = 'another shown draft the person sends';
const shownEdit = async (cls) => {
  CLOCK.reset(); FAILING.clear(); FAILING.add('drafts'); NAV.isActive = true;
  const w = world('drafts', { readable: true, cls: withPrelude(cls) });
  const A = w.page('A'), B = w.page('B');
  await A.sync.init('drafts'); FAILING.delete('drafts'); await B.sync.init('drafts');
  B.sync.set('drafts', 'chat:sess-a', V1); B.sync.set('drafts', 'chat:sess-b', V2); await CLOCK.settle();   // the hub's ops reach A: SHOWN there
  const shown = [A.sync.get('drafts', 'chat:sess-a'), A.sync.get('drafts', 'chat:sess-b')];
  A.sync.set('drafts', 'chat:sess-a', V1cut);   // the person cuts the tail of the shown draft
  A.sync.set('drafts', 'chat:sess-b', '');      // and sends the other (its box cleared)
  await CLOCK.settle();
  await CLOCK.advance(5000); await until(() => !A.sync.unreadOf('drafts'), 500); await CLOCK.settle();
  return { shown, a: w.store.data['chat:sess-a'], b: w.store.data['chat:sess-b'] || null, boxA: A.sync.get('drafts', 'chat:sess-a') };
};
const T9 = await shownEdit(CLASS), T9red = NO_J3 ? await shownEdit(NO_J3) : null;
ok(T9.shown[0] === V1 && T9.shown[1] === V2 && T9.a === V1cut && T9.b === null && T9.boxA === V1cut, '⑨ a key SHOWN while the store was held is SEEN: the person\'s cut stands and the clear a send makes is sent — nothing comes back', T9);
ok(!!T9red && T9red.a === V1 && T9red.b === V2, 'RED CONTROL (the class without J3\'s «shown»): the cut is undone (the old words come back) and the sent draft returns', T9red);

console.log('⑩ r11162 J5 — A STRUCTURED UNIT NOT KEPT IS SAID AT A PERSON\'s ACT, never at a surface\'s own write');
const stageAct = async (cls) => {
  CLOCK.reset(); FAILING.clear(); FAILING.add('stage'); NAV.isActive = true;
  const w = world('stage', { readable: true, cls: withPrelude(cls) });
  const p = w.page('A'); const said = [];
  p.sync.onUnread((store, u, facts) => { if (store === 'stage' && facts && facts.notKept) said.push(NAV.isActive ? 'at a press' : 'at its own write'); });
  await p.sync.init('stage');
  NAV.isActive = false; p.sync.set('stage', 'slot', 'q1');             // the Stage's own write after the load (no person's act)
  const afterOwn = said.length;
  NAV.isActive = true; p.sync.set('stage', 'lru', S(['claude:z']));    // a person's press
  const out = { afterOwn, said: said.slice() };
  NAV.isActive = true;
  return out;
};
const T10 = await stageAct(CLASS), T10red = NO_J5 ? await stageAct(NO_J5) : null;
ok(T10.afterOwn === 0 && T10.said.length === 1 && T10.said[0] === 'at a press', '⑩ the Stage\'s own write is not said; the person\'s press is said ONCE', T10);
ok(!!T10red && T10red.afterOwn === 1, 'RED CONTROL (the class without J5): «not kept» is said at the Stage\'s own first write, before the person has arranged anything', T10red);

console.log('⑪ r11162 J6 / J8 — A FAILED STORE THE HUB THEN ANSWERS HELD: the mark says held, the steps stop (the hub\'s lift answers it)');
const failedThenHeld = async (cls) => {
  CLOCK.reset(); FAILING.clear(); FAILING.add('drafts'); NAV.isActive = true;
  const w = world('drafts', { readable: true, cls: withPrelude(cls) });
  const p = w.page('A');
  await p.sync.init('drafts');                                     // no answer: failed, the first step in 5 s
  FAILING.delete('drafts'); REFUSE.add(w.file); w.restart();       // the hub now cannot read the store: HELD
  await CLOCK.advance(5000); await CLOCK.settle();                 // the step asks: the hub answers held
  const u = p.sync.unreadOf('drafts'); const at = CLOCK.calls;
  await CLOCK.advance(3600e3); await CLOCK.settle();
  const out = { held: !!u, failedMark: !!(u && u.failed), after: CLOCK.calls - at, timers: CLOCK.q.length };
  try { if (w.store._hold) w.store._hold.stop(); } catch { }
  return out;
};
const T11 = await failedThenHeld(CLASS), T11red = NO_J6 ? await failedThenHeld(NO_J6) : null;
const KS = keepsStepping(CLASS), KSred = NO_J6 ? keepsStepping(NO_J6) : null;
const T11ks = KS ? await failedThenHeld(KS) : null, T11ksRed = KSred ? await failedThenHeld(KSred) : null;
ok(T11.held && !T11.failedMark && T11.after === 0 && T11.timers === 0, '⑪ the hub\'s held answer clears the failed mark and the step clock: no request in the next hour', T11);
ok(!!T11red && T11red.failedMark, 'RED CONTROL (the class without J6): a held store keeps the FAILED mark', T11red);
ok(!!T11ks && T11ks.after === 0 && !!T11ksRed && T11ksRed.after > 0, 'RED CONTROL (a class that keeps stepping — its step trusts the mark alone, a held answer lays the next step): with J6 it stops; without J6 it asks the held store again and again', { withJ6: T11ks, withoutJ6: T11ksRed });

console.log('⑫ r11162 J8 — ONE CLOCK A STORE where a caller\'s own start fails while a step is pending');
const oneClock = async (cls) => {
  CLOCK.reset(); FAILING.clear(); FAILING.add('drafts'); NAV.isActive = true;
  const w = world('drafts', { readable: true, cls: withPrelude(cls) });
  const p = w.page('A');
  await p.sync.init('drafts');                 // failed: one step laid
  await p.sync.init('drafts');                 // a caller's own start (as the Connections dialog makes) fails while that step is pending
  const timers = CLOCK.q.length, at = CLOCK.calls;
  await CLOCK.advance(5000); await CLOCK.settle();
  return { timers, inFirstStep: CLOCK.calls - at };
};
const T12 = await oneClock(CLASS), T12red = ONE_CLOCK_CUT ? await oneClock(ONE_CLOCK_CUT) : null;
ok(T12.timers === 1 && T12.inFirstStep === 1, '⑫ one clock: a caller\'s failed start lays no second step; one request in the step', T12);
ok(!!T12red && T12red.timers === 2 && T12red.inFirstStep === 2, 'RED CONTROL (the class without the one-clock return): two clocks, two requests in one step', T12red);

console.log('⑬ r11162 J8 — onRead TOLD ONCE where the step\'s own re-ask reads an EMPTY store');
const readOnce = async (cls) => {
  CLOCK.reset(); FAILING.clear(); FAILING.add('settings'); NAV.isActive = true;
  const w = world('settings', { readable: true, cls: withPrelude(cls) });
  const p = w.page('A'); const told = [];
  p.sync.onRead((n) => { if (n === 'settings') told.push(n); });
  await p.sync.init('settings');
  FAILING.delete('settings');
  await CLOCK.advance(5000); await until(() => !p.sync.unreadOf('settings'), 500); await CLOCK.settle();
  return { told: told.length, read: !p.sync.unreadOf('settings'), empty: Object.keys(p.sync.getAll('settings')).length === 0 };
};
const T13 = await readOnce(CLASS), T13twice = TOLD_TWICE ? await readOnce(TOLD_TWICE) : null, T13none = NOT_TOLD ? await readOnce(NOT_TOLD) : null;
ok(T13.read && T13.empty && T13.told === 1, '⑬ the step reads an EMPTY store: its being read is told ONCE', T13);
ok(!!T13twice && T13twice.told === 2 && !!T13none && T13none.told === 0, 'RED CONTROLS (a class that tells it on the re-ask road too; a class that never tells it): twice, and never', { twice: T13twice, none: T13none });

report();
