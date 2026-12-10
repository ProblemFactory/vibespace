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
globalThis.__VS96 = { failing: FAILING, clock: CLOCK };
const PRELUDE = "const __real = fetch; fetch = async (u) => { globalThis.__VS96.clock.calls++; if (globalThis.__VS96.failing.has(String(u).split('/').pop())) throw new Error('planted: no answer'); return __real(u); };\n"
  + 'const setTimeout = globalThis.__VS96.clock.setTimeout, clearTimeout = globalThis.__VS96.clock.clearTimeout;\n';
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

report();
