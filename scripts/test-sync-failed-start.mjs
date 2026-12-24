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
//   ㉑ 主开发 r11530: a Stop's put-back kept on a page whose own read failed pulls the next read to now, once (never a second while one is
//      out, never for an ordinary op, never on a store the hub holds); a pulled read that fails leaves the steps where they stood and is
//      told; the join takes the word away — each with its red
//   ㉒ 主开发 r11558: a delete of the key drops the mark and is told then (T1); an ordinary op carries it (T2); a failed store the hub then
//      holds keeps the same word and joins once at the lift (T3) — T1 and T2 with their reds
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
  const handle = CASES ? new Function('getSyncStore', 'activeSessions', 'putbackBelt', 'endedBelt', `return function handle(data, ws) { switch (data.type) {\n${CASES}\n} };`)(getSyncStore, activeSessions, (b, v) => v, () => null) : () => { };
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
const J1_BLOCK = "      if (s.typedWhileUnread && s.typedWhileUnread.has(op.key)) {\n        if (s.seenWhileUnread) s.seenWhileUnread.delete(op.key);\n        const kept = s.typedLate && s.typedLate.get(op.key);\n";
const NO_J1 = (() => { const a = CLASS.indexOf(J1_BLOCK), b = a >= 0 ? CLASS.indexOf('        return;\n      }\n', a) : -1; if (a < 0 || b < 0) { ok(false, 'a red of the follow finds its line in the class: J1', J1_BLOCK); return null; } return CLASS.slice(0, a) + CLASS.slice(b + '        return;\n      }\n'.length); })();   // the whole guard (J1 + K2's keeping)
const K2_LINE = CLASS.split('\n').find((l) => l.startsWith('      if (later && !fresh && (later.version || 0) > (version || 0)) {'));
const NO_K2 = K2_LINE ? cutOf('K2', [[K2_LINE + '\n', '']]) : (ok(false, 'a red of the follow finds its line in the class: K2', 'none'), null);
const RAISE = cutOf('U1 (the version raised)', [['else s.data[key] = later.value; }   // r11239 U1', 'else s.data[key] = later.value; if (later.version > s.version) s.version = later.version; }   // r11239 U1']]);   // the cure d86425018: the store's version raised to the kept op's
const NO_U2 = cutOf('U2', [['if (later && !fresh && ', 'if (later && ']]);
const NO_U3 = cutOf('U3', [['.catch(() => { });   // r11239 U3: never a rejection unheard', ';'], ['{ try { this._landPutback(storeName, pb, snap.code); } catch { } }', 'this._landPutback(storeName, pb, snap.code);']]);
const NO_K1 = cutOf('K1', [["      if (gaveUp) answer.then(({ snap }) => this._landHanded(storeName, snap), () => { }).catch(() => { });   // r11239 U3: never a rejection unheard\n", '']]);
const NO_K3 = cutOf('K3', [["    if (owedNotKept) this._tellUnread(storeName, null, { notKept: true, beforeRead: true });   // r11221 K3: the read succeeded — the act made before it is not kept, said\n", '']]);
// the tip before K4 (794dfd6da): J5's gate by the page's activation clock
const CLOCK_GATE = cutOf('K4 (the activation clock)', [["    if (!s || own) return;\n", "    if (!s) return;\n    let byPerson = true;\n    try { const ua = typeof navigator !== 'undefined' && navigator ? navigator.userActivation : null; if (ua && typeof ua.isActive === 'boolean') byPerson = ua.isActive; } catch { }\n    if (!byPerson) return;\n"]]);
const NO_J2_READING = cutOf('J2 reading', [["      s.reading = true;   // r11162 J2: until this read answers, a set is kept as while unread (never sent over a stored value the page never saw)\n", '']]);
const NO_J2_BOUND = cutOf('J2 bound', [["        const { res, snap } = await this._boundedRead(storeName);   // r11162 J2: cut at its bound — a read that never settles is a failed one\n", '        const res = await fetch(`/api/sync/${storeName}`);\n        const snap = await res.json();\n']]);
const NO_J3 = cutOf('J3', [['      if (saw || shown) sent.set(', '      if (saw) sent.set(']]);
const NO_J5 = cutOf('J5', [["      else this._sayNotKept(storeName, !!(opts && opts.own));   // r11162 J5 / r11221 K4: said at a person's act, by who called\n", "      else if (!s.unread.notKeptSaid) { s.unread.notKeptSaid = true; this._tellUnread(storeName, s.unread, { notKept: true }); }\n"]]);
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

console.log('⑨ r11162 J3 — A PERSON\'s EDIT OF A DRAFT THAT WAS APPLIED HERE IS NOT UNDONE AT THE JOIN (a cut, and the clear a send makes)');
const V1 = 'a draft shown on page A, and the tail the person cuts', V1cut = 'a draft shown on page A', V2 = 'another shown draft the person sends';
const shownEdit = async (cls) => {
  CLOCK.reset(); FAILING.clear(); FAILING.add('drafts'); NAV.isActive = true;
  const w = world('drafts', { readable: true, cls: withPrelude(cls) });
  const A = w.page('A'), B = w.page('B');
  await A.sync.init('drafts'); FAILING.delete('drafts'); await B.sync.init('drafts');
  B.sync.set('drafts', 'chat:sess-a', V1); B.sync.set('drafts', 'chat:sess-b', V2); await CLOCK.settle();   // the hub's ops reach A: APPLIED there
  const shown = [A.sync.get('drafts', 'chat:sess-a'), A.sync.get('drafts', 'chat:sess-b')];
  A.sync.set('drafts', 'chat:sess-a', V1cut);   // the person cuts the tail of the shown draft
  A.sync.set('drafts', 'chat:sess-b', '');      // and sends the other (its box cleared)
  await CLOCK.settle();
  await CLOCK.advance(5000); await until(() => !A.sync.unreadOf('drafts'), 500); await CLOCK.settle();
  return { shown, a: w.store.data['chat:sess-a'], b: w.store.data['chat:sess-b'] || null, boxA: A.sync.get('drafts', 'chat:sess-a') };
};
const T9 = await shownEdit(CLASS), T9red = NO_J3 ? await shownEdit(NO_J3) : null;
ok(T9.shown[0] === V1 && T9.shown[1] === V2 && T9.a === V1cut && T9.b === null && T9.boxA === V1cut, '⑨ a key APPLIED while the store was held is SEEN: the person\'s cut stands and the clear a send makes is sent — nothing comes back', T9);
ok(!!T9red && T9red.a === V1 && T9red.b === V2, 'RED CONTROL (the class without J3\'s «shown»): the cut is undone (the old words come back) and the sent draft returns', T9red);

console.log('⑩ r11162 J5 / r11221 K4 — A STRUCTURED UNIT NOT KEPT IS SAID AT A PERSON\'s ACT, told BY WHO CALLED: a surface\'s own write is silent, an upload\'s row (written when it ends) is said');
const whoCalled = async (cls, store) => {
  CLOCK.reset(); FAILING.clear(); FAILING.add(store); NAV.isActive = true;
  const w = world(store, { readable: true, cls: withPrelude(cls) });
  const p = w.page('A'); const said = [];
  p.sync.onUnread((st, u, facts) => { if (st === store && facts && facts.notKept) said.push(st); });
  await p.sync.init(store);
  NAV.isActive = false;   // the page's activation clock has run out: a long upload ends, or a surface writes on its own
  if (store === 'stage') p.sync.set('stage', 'slot', 'q1', { own: true });   // the Stage's OWN write (its heal after the load)
  const afterOwn = said.length;
  if (store === 'stage') p.sync.set('stage', 'lru', S(['claude:z']));        // a person's act (a switch)
  else p.sync.set('uploads', 'upload:9-0', { name: 'b.txt', path: '/home/userL/b.txt', size: 3, date: 2, status: 'done' });   // the upload's row, written when it ENDS
  const out = { afterOwn, said: said.length };
  NAV.isActive = true;
  return out;
};
const T10 = await whoCalled(CLASS, 'stage'), T10up = await whoCalled(CLASS, 'uploads');
const T10red = NO_J5 ? await whoCalled(NO_J5, 'stage') : null, T10upRed = CLOCK_GATE ? await whoCalled(CLOCK_GATE, 'uploads') : null;
ok(T10.afterOwn === 0 && T10.said === 1 && T10up.said === 1, '⑩ the Stage\'s own write is not said; the person\'s act is said ONCE; an upload\'s row written long after its press is said', { stage: T10, uploads: T10up });
ok(!!T10red && T10red.afterOwn === 1, 'RED CONTROL (the class without J5): «not kept» is said at the Stage\'s own write, before the person has arranged anything', T10red);
ok(!!T10upRed && T10upRed.said === 0, 'RED CONTROL (the gate by the page\'s activation clock, the tip before K4): an upload\'s row written after the clock ran out is never said', T10upRed);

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

console.log('⑭ r11221 K1 — A CUT GIVES UP THE WAIT, NEVER THE HANDED WORDS: a held answer that comes after the bound still lands Stop\'s put-back');
const DOOR = require(path.join(REPO, 'src/server/queue-putback.js'));
const dropped = (id) => ({ type: 'queue_dropped', dropId: id, items: [{ text: 'first queued' }, { text: 'second queued' }] });
let LATE = 0;
const handedLate = async (cls) => {
  CLOCK.reset(); FAILING.clear(); NAV.isActive = true;
  let release; const gate = new Promise((r) => { release = r; }); let gated = true;
  const w = world('drafts', { cls: withPrelude(cls), fetchGate: () => (gated ? gate : null) });   // NOT readable: the hub holds the store
  DOOR.create({ getSyncStore: (n) => w.stores[n], log: () => { } }).onLiveRecord({}, 'sess-a', dropped('d-late-' + (++LATE)));   // Stop while no page is open: owed on the hub only
  const owedBefore = (w.store._owed || []).length;
  const p = w.page('A');
  let first = 'none'; p.sync.init('drafts').then((a) => { first = a; });
  await CLOCK.settle();
  const owedAfter = (w.store._owed || []).length;   // its answer is made: the words left the hub inside it
  gated = false;
  await CLOCK.advance(BOUND); await CLOCK.settle();  // the page gives up the WAIT
  release(); await CLOCK.settle(); await sleep(5);   // the answer comes late
  const box = p.sync.get('drafts', 'chat:sess-a');
  REFUSE.delete(w.file); await w.store._hold.again(); await sleep(20); await CLOCK.settle();   // the hub reads the store again: its lift
  const hub = w.store.get('chat:sess-a');
  try { w.store._hold.stop(); } catch { }
  return { first, owedBefore, owedAfter, box, hub };
};
const has2 = (v) => typeof v === 'string' && v.includes('first queued') && v.includes('second queued');
const T14 = await handedLate(CLASS), T14red = NO_K1 ? await handedLate(NO_K1) : null;
ok(T14.owedBefore === 1 && T14.owedAfter === 0 && T14.first === false && has2(T14.box) && has2(T14.hub) && String(T14.hub).includes(SAVED), '⑭ the read is cut at the bound (failed, said); its late HELD answer still lands the words the hub handed in it — in the box, and on the hub at the lift beside the saved draft', T14);
ok(!!T14red && !has2(T14red.box) && !has2(T14red.hub), 'RED CONTROL (the class without K1, the tip): the late answer is never read — the words are gone from the hub and from every page', T14red);

console.log('⑮ r11221 K2 — AN OP NEWER THAN THE READ\'s ANSWER, for a key typed here, is kept: the join takes the newer');
const X15 = 'X typed on A while its drafts could not be read', Y15 = 'Y typed on B while A\'s second read was out';
const newerOp = async (cls) => {
  CLOCK.reset(); FAILING.clear(); FAILING.add('drafts'); NAV.isActive = true;
  let release; let gate = null;
  const w = world('drafts', { readable: true, cls: withPrelude(cls), fetchGate: () => gate });
  const A = w.page('A'), B = w.page('B'), K = 'chat:sess-a';
  await A.sync.init('drafts'); FAILING.delete('drafts'); await B.sync.init('drafts');
  A.sync.set('drafts', K, X15); await CLOCK.settle();
  gate = new Promise((r) => { release = r; });          // A's step: its answer is MADE now (the older state) and held back
  await CLOCK.advance(5000); await CLOCK.settle();
  gate = null;
  B.sync.set('drafts', K, Y15); await CLOCK.settle();   // B's text: a newer op reaches A before the older answer
  release(); await until(() => !A.sync.unreadOf('drafts'), 500); await CLOCK.settle(); await sleep(5);
  return { hub: w.store.data[K], a: A.sync.get('drafts', K) };
};
const T15 = await newerOp(CLASS), T15red = NO_K2 ? await newerOp(NO_K2) : null;
ok(once(T15.hub, X15) && once(T15.hub, Y15) && !String(T15.hub).includes(SAVED), '⑮ the join takes the NEWER of the kept op and the answer: B\'s text, then A\'s — each once, on the hub', T15);
ok(!!T15red && !String(T15red.hub).includes(Y15), 'RED CONTROL (the class without K2\'s line): the join is made against the older answer — B\'s text is gone', T15red);

console.log('⑯ r11221 K3 — A PERSON\'s ACT ON A STRUCTURED STORE BEFORE ITS FIRST ANSWER IS SAID WHEN THAT READ SUCCEEDS (held, never sent)');
const actBeforeRead = async (cls) => {
  CLOCK.reset(); FAILING.clear(); NAV.isActive = true;
  let release; const gate = new Promise((r) => { release = r; });
  const w = world('stage', { readable: true, cls: withPrelude(cls), fetchGate: () => gate });
  const p = w.page('A'); const said = [];
  p.sync.onUnread((st, u, facts) => { if (st === 'stage' && facts && facts.notKept) said.push(facts.beforeRead ? 'before the read' : 'unread'); });
  const loading = p.sync.init('stage');
  p.sync.set('stage', 'lru', S(['claude:z']));          // a person's switch while the first read is out
  await CLOCK.settle();
  const sent = p.sent.filter((m) => m.type === 'state-set' && m.store === 'stage').length, saidBefore = said.length;
  release(); const a = await loading; await CLOCK.settle();
  return { a, sent, saidBefore, said: said.slice(), lru: w.store.data.lru, page: p.sync.get('stage', 'lru') };
};
const T16 = await actBeforeRead(CLASS), T16red = NO_K3 ? await actBeforeRead(NO_K3) : null;
ok(T16.a === true && T16.sent === 0 && T16.saidBefore === 0 && T16.said.length === 1 && T16.said[0] === 'before the read' && T16.lru === MADE.stage.data.lru && T16.page === MADE.stage.data.lru, '⑯ the act is held (never sent); the read succeeds, the saved order is shown — and the act\'s not-kept line is SAID once', T16);
ok(!!T16red && T16red.said.length === 0, 'RED CONTROL (the class without K3\'s line): the act is dropped in silence', T16red);

console.log('⑰ r11239 U1 — THE FIRST-READ ROAD KEEPS ITS VERSION: the kept op decides the join of its own key, nothing else');
const X17 = 'X typed on A while its first read was out', Y17 = 'Y typed on B meanwhile', Z17 = 'Z: another conversation, newer on B';
const firstRoad = async (cls, yHoldsX) => {
  CLOCK.reset(); FAILING.clear(); NAV.isActive = true;
  let release; let holdA = true; const gate = new Promise((r) => { release = r; });
  const w = world('drafts', { readable: true, cls: withPrelude(cls), fetchGate: () => (holdA ? gate : null) });
  const A = w.page('A'), B = w.page('B'), K1 = 'chat:sess-a', K2 = 'chat:sess-b';
  const loading = A.sync.init('drafts');            // A's FIRST read: its answer made now (the older state) and held back
  await CLOCK.settle(); holdA = false;
  await B.sync.init('drafts');
  A.sync.set('drafts', K1, X17);                    // typed while that read is out: held
  B.sync.set('drafts', K2, Z17); await CLOCK.settle();                              // another key, newer — reaches A
  B.sync.set('drafts', K1, yHoldsX ? X17 + ' and more typed on B' : Y17); await CLOCK.settle();   // the typed key, newer still — KEPT by A
  release(); await loading; await CLOCK.settle();
  const answerV = MADE.drafts.version, version = A.sync.stores.drafts.version;
  A.drop(); A.reconnect(); await CLOCK.settle(); await sleep(5);   // a reconnect's resync asks from the store's version
  return { answerV, version, k2: A.sync.get('drafts', K2), hub1: w.store.data[K1] };
};
const T17j = await firstRoad(CLASS, false), T17jRed = NO_K2 ? await firstRoad(NO_K2, false) : null;
ok(once(T17j.hub1, X17) && once(T17j.hub1, Y17), '⑰a K2 on the FIRST-read road: the kept newer op is the join\'s saved side — B\'s text, then A\'s, each once', T17j);
ok(!!T17jRed && !String(T17jRed.hub1).includes(Y17), 'RED CONTROL (the class without K2\'s line): the first read\'s join is made against the older answer — B\'s text is gone', T17jRed);
const T17 = await firstRoad(CLASS, true), T17red = RAISE ? await firstRoad(RAISE, true) : null;
ok(T17.version === T17.answerV && T17.k2 === Z17, '⑰b where the join sends nothing (B\'s text holds A\'s), the store keeps the ANSWER\'s version: the resync brings back the other conversation\'s newer text', T17);
ok(!!T17red && T17red.version > T17red.answerV && T17red.k2 !== Z17, 'RED CONTROL (the cure as lined: the version raised to the kept op\'s): the resync asks from there — the other conversation keeps its older text', T17red);

console.log('⑱ r11239 U2 — A FRESH STATE (a store set aside, its counter begun again): a kept op of the older life is never «newer»');
const freshLife = async (cls) => {
  CLOCK.reset(); FAILING.clear(); FAILING.add('drafts'); NAV.isActive = true;
  const w = world('drafts', { readable: true, cls: withPrelude(cls) });
  const A = w.page('A'), B = w.page('B'), K = 'chat:sess-a';
  await A.sync.init('drafts'); FAILING.delete('drafts'); await B.sync.init('drafts');
  A.sync.set('drafts', K, 'X typed on A'); await CLOCK.settle();
  B.sync.set('drafts', K, 'Y of the older life'); await CLOCK.settle();   // KEPT by A at the older counter
  A.sock.send(JSON.stringify({ type: 'state-snapshot', store: 'drafts', data: { [K]: 'the fresh life' }, version: 1, fresh: true }));   // a lift that began a fresh life
  await CLOCK.settle();
  const sent = setsOf(A, K).map((m) => m.value).pop() || '';
  return { sent };
};
const T18 = await freshLife(CLASS), T18red = NO_U2 ? await freshLife(NO_U2) : null;
ok(T18.sent.includes('the fresh life') && T18.sent.includes('X typed on A') && !T18.sent.includes('Y of the older life'), '⑱ the fresh life\'s text is the join\'s saved side, the typed text after it; the older life\'s kept op is not «newer»', T18);
ok(!!T18red && T18red.sent.includes('Y of the older life'), 'RED CONTROL (the class without U2): the older life\'s op is taken as newer than the fresh counter', T18red);

console.log('⑲ r11239 U3 — THE LATE ROAD NEVER LEAVES A REJECTION UNHEARD: a listener that throws during the landing; the words are kept');
const throwingLanding = async (cls) => {
  CLOCK.reset(); FAILING.clear(); NAV.isActive = true;
  const unheard = []; const onUnheard = (e) => unheard.push(String(e && e.message));
  process.on('unhandledRejection', onUnheard);
  let release; const gate = new Promise((r) => { release = r; }); let gated = true;
  const w = world('drafts', { cls: withPrelude(cls), fetchGate: () => (gated ? gate : null) });   // held on the hub
  DOOR.create({ getSyncStore: (n) => w.stores[n], log: () => { } }).onLiveRecord({}, 'sess-a', dropped('d-late-' + (++LATE)));
  const p = w.page('A');
  p.sync.init('drafts').then(() => { }, () => { });
  await CLOCK.settle(); gated = false;
  p.sync.on('drafts', 'chat:sess-a', () => { throw new Error('a listener that throws'); });
  await CLOCK.advance(BOUND); await CLOCK.settle();
  release(); await CLOCK.settle(); await sleep(20);
  process.off('unhandledRejection', onUnheard);
  const out = { unheard: unheard.length, box: p.sync.get('drafts', 'chat:sess-a') };
  try { w.store._hold.stop(); } catch { }
  return out;
};
const T19 = await throwingLanding(CLASS), T19red = NO_U3 ? await throwingLanding(NO_U3) : null;
ok(T19.unheard === 0 && has2(T19.box), '⑲ the listener\'s throw is caught on the late road — no rejection unheard — and the handed words are on the page', T19);
ok(!!T19red && T19red.unheard >= 1 && has2(T19red.box), 'RED CONTROL (the class without U3): an unheard rejection (the words were kept before the listener ran)', T19red);

console.log('⑳ r11239 U4 — THE STAGE\'s ENTRY NOBODY PRESSED marks its writes its own (pinned: the desktop switch to the Stage enters through enterOwn)');
{
  const SM = read('src/lib/stage-manager.js'), DM = read('src/lib/desktop-manager.js');
  const pinned = (sm, dm) => sm.includes('async enterOwn() { this._ownDepth = (this._ownDepth || 0) + 1; try { return await this.enter(); } finally { this._ownDepth -= 1; } }') && dm.includes('this.app.stage.enterOwn();');
  ok(pinned(SM, DM), '⑳ the desktop switch to the Stage (a restore, another page\'s update, a move) enters through enterOwn: its writes are the Stage\'s own; the press entries call enter()');
  ok(!pinned(SM, DM.replace('this.app.stage.enterOwn();', 'this.app.stage.enter();')), 'RED CONTROL (the switch entering through enter()): the pin names it');
}

console.log('㉑ 主开发 r11530 — A STOP\'s PUT-BACK KEPT ON A PAGE WHOSE OWN READ FAILED: the next read pulled to now, once; a failed one said in place');
const dropQ = (id, texts) => ({ type: 'queue_dropped', dropId: id, items: texts.map((text) => ({ text })) });
let PULL = 0;
const T21 = 'typed on A while its drafts could not be read';
const dueOf = (sync, store) => { const s = sync.stores[store]; const q = s && s.reaskT ? CLOCK.q.find((x) => x.id === s.reaskT) : null; return q ? q.at - CLOCK.t : null; };
const pullScene = async (cls) => {
  CLOCK.reset(); FAILING.clear(); FAILING.add('drafts'); NAV.isActive = true;
  let gate = null, refuse = null;
  const w = world('drafts', { readable: true, cls: withPrelude(cls), fetchGate: () => gate });
  const A = w.page('A'), B = w.page('B'), K = 'chat:sess-a';
  const door = DOOR.create({ getSyncStore: (n) => w.stores[n], log: () => { } });
  const told = []; A.sync.onUnread((store, u, facts) => told.push({ store, unread: !!u, facts: facts || null }));
  await A.sync.init('drafts');                               // A's start gets no answer: held unread (failed), its first step at 5 s
  FAILING.delete('drafts'); await B.sync.init('drafts'); FAILING.add('drafts');   // B reads (the other page)
  await CLOCK.advance(5000); await CLOCK.settle();           // A's first step fails too: the steps stand at their second (15 s)
  const stepBefore = A.sync.stores.drafts.reaskStep, dueBefore = dueOf(A.sync, 'drafts');
  A.sync.set('drafts', K, T21); await CLOCK.settle();        // the person types on A: kept on the page
  const c0 = CLOCK.calls;
  B.sync.set('drafts', K, 'B saved a draft'); await CLOCK.settle();   // (c) an ORDINARY op of the key reaches A: kept, pulls nothing
  const ordinary = CLOCK.calls - c0;
  FAILING.delete('drafts'); gate = new Promise((_, rej) => { refuse = rej; }); gate.catch(() => { });   // the pulled read goes out and is held there (a red with no pull leaves it unheard: caught here)
  const c1 = CLOCK.calls;
  door.onLiveRecord({}, 'sess-a', dropQ('d-pull-' + (++PULL), ['first queued', 'second queued'])); await CLOCK.settle();   // Stop: the hub puts the queue back
  const pulled = CLOCK.calls - c1, readingNow = !!A.sync.stores.drafts.reading;
  const saidWhileOut = told.some((x) => x.facts && x.facts.putbackKept);
  door.onLiveRecord({}, 'sess-a', dropQ('d-pull-' + (++PULL), ['third queued'])); await CLOCK.settle();   // (b) a second Stop while that read is out
  const second = CLOCK.calls - c1 - pulled;
  FAILING.add('drafts'); refuse(new Error('planted: no answer')); gate = null; await CLOCK.settle(); await sleep(5);   // (d) the pulled read FAILS
  const stepAfter = A.sync.stores.drafts.reaskStep, dueAfter = dueOf(A.sync, 'drafts');
  const said = told.filter((x) => x.facts && x.facts.putbackKept).map((x) => x.facts.putbackKept);
  const unreadKept = (A.sync.unreadOf('drafts') || {}).putbackKept || null, boxWhile = A.sync.get('drafts', K);
  FAILING.delete('drafts'); await CLOCK.advance(dueAfter || 15000); await until(() => !A.sync.unreadOf('drafts'), 500); await CLOCK.settle(); await sleep(5);   // (e) the join
  const last = told[told.length - 1] || null, final = A.sync.get('drafts', K);
  return { ordinary, pulled, readingNow, saidWhileOut, second, stepBefore, dueBefore, stepAfter, dueAfter, said, unreadKept, boxWhile, final, last, unreadAfter: !!A.sync.unreadOf('drafts') };
};
const heldScene = async (cls) => {   // (f) a store the HUB holds: its own road lands the words at once; nothing pulled, nothing said
  CLOCK.reset(); FAILING.clear(); NAV.isActive = true;
  const w = world('drafts', { cls: withPrelude(cls) });   // NOT readable: the hub holds the store
  const A = w.page('A'), K = 'chat:sess-a';
  const told = []; A.sync.onUnread((store, u, facts) => told.push({ facts: facts || null }));
  await A.sync.init('drafts'); A.sync.set('drafts', K, T21); await CLOCK.settle();
  const c0 = CLOCK.calls;
  DOOR.create({ getSyncStore: (n) => w.stores[n], log: () => { } }).onLiveRecord({}, 'sess-a', dropQ('d-held-' + (++PULL), ['held queued'])); await CLOCK.settle();
  A.sync._applyOp('drafts', { type: 'state-sync', store: 'drafts', op: 'set', key: K, value: 'a put-back op\n\n', version: 99, prepended: 15 }); await CLOCK.settle();   // an op with a put-back on a held page
  const box = A.sync.get('drafts', K);
  try { w.store._hold.stop(); } catch { }
  return { calls: CLOCK.calls - c0, box, said: told.some((x) => x.facts && x.facts.putbackKept), failed: !!(A.sync.unreadOf('drafts') || {}).failed };
};
const PULL_LINE = "        if (op.prepended > 0) this._pullPutback(storeName);   // r11530 (1): a kept PUT-BACK pulls the store's next read to now, once\n";
const PULL_GUARD = "    if (!s || s.reading || !s.failed || !s.unread || !s.unread.failed || typeof s.reload !== 'function') return false;\n";
const PULL_CLOCK = "    if (s.reaskT) { clearTimeout(s.reaskT); s.reaskT = null; }   // r11530: the step's clock goes; its index stays (where the steps stood)\n";
const PULL_INIT = "    this.init(storeName);\n    return true;\n";   // the pull's last two lines (r11558 put _dropPutbackMark after it)
const TELL_LINE = "    if (keptPutbacks.length && s.unread) { s.unread.putbackKept = keptPutbacks; this._tellUnread(storeName, s.unread, { putbackKept: keptPutbacks }); }\n";
const JOIN_TELL = "    if (wasUnread || (msg && msg.setAside)) this._tellUnread(storeName, null, msg && msg.setAside ? { setAside: String(msg.setAside) } : null);\n";
const NO_PULL = cutOf('r11530 the pull', [[PULL_LINE, '']]);
const PULL_ANY = cutOf('r11530 any kept op pulls', [[PULL_LINE, "        this._pullPutback(storeName);\n"]]);
const PULL_TWICE = cutOf('r11530 a second read', [[PULL_GUARD, "    if (!s || !s.unread || !s.unread.failed || typeof s.reload !== 'function') return false;\n"], [PULL_INIT, "    s.again = true; s.loaded = s.reload();\n    return true;\n"]]);
const STEP_RESET = cutOf('r11530 the steps restarted', [[PULL_CLOCK, "    if (s.reaskT) { clearTimeout(s.reaskT); s.reaskT = null; } s.reaskStep = 0;\n"]]);
const NO_TELL = cutOf('r11530 the failed read not told', [[TELL_LINE, '']]);
const NO_JOIN_TELL = cutOf('r11530 the join not told', [[JOIN_TELL, '']]);
const HELD_PULLS = cutOf('r11530 a held store pulled', [[PULL_GUARD, "    if (!s || s.reading || !s.unread || typeof s.reload !== 'function') return false;\n"], [PULL_INIT, "    s.again = true; s.loaded = s.reload();\n    return true;\n"]]);
const P21 = await pullScene(CLASS);
const front = (v) => typeof v === 'string' && v.startsWith('third queued\n\nfirst queued\n\nsecond queued') && v.split(T21).length === 2 && v.split('first queued').length === 2;
ok(P21.pulled === 1 && P21.readingNow && !P21.saidWhileOut, '㉑ (a) a Stop\'s put-back KEPT for the join asks the store ONCE, NOW (no clock moved) — and says nothing while that read is out', P21);
ok(P21.second === 0, '㉑ (b) a second kept put-back while that read is out asks nothing more (one read of a store at a time)', P21);
ok(P21.ordinary === 0, '㉑ (c) an ORDINARY kept op (another page\'s save of the key) asks nothing — no request for each stroke another page types', P21);
ok(P21.stepBefore === 1 && P21.dueBefore === 15000 && P21.stepAfter === 1 && P21.dueAfter === 15000 && P21.said.length === 1 && P21.said[0].includes('chat:sess-a') && Array.isArray(P21.unreadKept) && P21.boxWhile === T21,
  '㉑ (d) the pulled read FAILS: the steps stand where they stood (the second, 15 s — never restarted, never skipped), and the surface is told the put-back is kept (the box: only what was typed)', P21);
ok(front(P21.final) && !P21.unreadAfter && !!P21.last && P21.last.unread === false, '㉑ (e) at the join the queued messages stand IN FRONT of what was typed, once each, and the word is taken away (the surface told: read)', P21);
const H21 = await heldScene(CLASS);
ok(H21.calls === 0 && !H21.said && !H21.failed && typeof H21.box === 'string' && H21.box.includes('held queued') && H21.box.includes(T21), '㉑ (f) a store the HUB holds is unchanged: its put-back lands at once on its own road; nothing pulled, nothing said', H21);
const R21a = NO_PULL ? await pullScene(NO_PULL) : null;
ok(!!R21a && R21a.pulled === 0, 'RED CONTROL (a class without the pull): the kept put-back waits for the steps — no read now', R21a && { pulled: R21a.pulled });
const R21b = PULL_TWICE ? await pullScene(PULL_TWICE) : null;
ok(!!R21b && R21b.second >= 1, 'RED CONTROL (a pull that asks while a read is out): the second Stop sends a second request', R21b && { second: R21b.second });
const R21c = PULL_ANY ? await pullScene(PULL_ANY) : null;
ok(!!R21c && R21c.ordinary >= 1, 'RED CONTROL (every kept op pulls): another page\'s ordinary save sends a request', R21c && { ordinary: R21c.ordinary });
const R21d = STEP_RESET ? await pullScene(STEP_RESET) : null;
ok(!!R21d && R21d.dueAfter !== 15000, 'RED CONTROL (a pull that restarts the steps): after the failed pulled read the next step is not where the steps stood', R21d && { stepAfter: R21d.stepAfter, dueAfter: R21d.dueAfter });
const R21e = NO_TELL ? await pullScene(NO_TELL) : null;
ok(!!R21e && R21e.said.length === 0, 'RED CONTROL (a failed read that tells nothing): the queued messages are gone from sight with no word', R21e && { said: R21e.said });
const R21f = NO_JOIN_TELL ? await pullScene(NO_JOIN_TELL) : null;
ok(!!R21f && !(R21f.last && R21f.last.unread === false), 'RED CONTROL (a join that is not told): the word would stand after the words are back in the box', R21f && { last: R21f.last });
const R21g = HELD_PULLS ? await heldScene(HELD_PULLS) : null;
ok(!!R21g && R21g.calls >= 1, 'RED CONTROL (a pull that ignores the hub\'s hold): a held store is asked by the page', R21g && { calls: R21g.calls });

console.log('㉒ 主开发 r11558 — THE MARK STAYS TRUE: a DELETE drops it and the surfaces are told then (T1); an ordinary op carries it (T2); a failed store the hub then holds keeps the word (T3)');
const markScene = async (cls, after) => {
  CLOCK.reset(); FAILING.clear(); FAILING.add('drafts'); NAV.isActive = true;
  const w = world('drafts', { readable: true, cls: withPrelude(cls) });
  const A = w.page('A'), B = w.page('B'), K = 'chat:sess-a';
  const told = []; A.sync.onUnread((store, u, facts) => told.push(facts && Array.isArray(facts.putbackKept) ? [...facts.putbackKept] : null));
  await A.sync.init('drafts'); FAILING.delete('drafts'); await B.sync.init('drafts'); FAILING.add('drafts');
  A.sync.set('drafts', K, T21); await CLOCK.settle();
  DOOR.create({ getSyncStore: (n) => w.stores[n], log: () => { } }).onLiveRecord({}, 'sess-a', dropQ('d-mark-' + (++PULL), ['marked queued'])); await CLOCK.settle(); await sleep(5);   // kept, pulled, the pulled read fails: the word names K
  const named = [...((A.sync.unreadOf('drafts') || {}).putbackKept || [])];
  const n0 = told.length;
  B.sync.set('drafts', K, after === 'delete' ? '' : 'B saved again'); await CLOCK.settle(); await sleep(5);   // another page sends / clears those words (a delete), or saves the key again (an ordinary op)
  const toldThen = told.slice(n0), now = [...((A.sync.unreadOf('drafts') || {}).putbackKept || [])];
  await CLOCK.advance(60e3); await CLOCK.settle(); await sleep(5);   // the next steps fail too
  return { named, toldThen, now, later: [...((A.sync.unreadOf('drafts') || {}).putbackKept || [])] };
};
const holdAfterFail = async (cls) => {
  CLOCK.reset(); FAILING.clear(); FAILING.add('drafts'); NAV.isActive = true;
  const w = world('drafts', { readable: true, cls: withPrelude(cls) });
  const A = w.page('A'), K = 'chat:sess-a';
  const told = []; A.sync.onUnread((store, u, facts) => told.push({ unread: !!u, kept: facts && Array.isArray(facts.putbackKept) ? [...facts.putbackKept] : null }));
  await A.sync.init('drafts'); A.sync.set('drafts', K, T21); await CLOCK.settle();
  DOOR.create({ getSyncStore: (n) => w.stores[n], log: () => { } }).onLiveRecord({}, 'sess-a', dropQ('d-hold-' + (++PULL), ['held after fail'])); await CLOCK.settle(); await sleep(5);
  const word = A.sync.unreadOf('drafts'), named = [...((word || {}).putbackKept || [])];
  await sleep(80);   // the hub's put-back lands in its file
  REFUSE.add(w.file); w.restart(); const n0 = told.length;   // the hub restarts and cannot read the file: it HOLDS the store
  A.drop(); A.reconnect(); await CLOCK.settle(); await sleep(20);   // the page's resync: the hub answers that it holds it
  const held = A.sync.unreadOf('drafts');
  const facts = { named, same: held === word, stillNamed: [...((held || {}).putbackKept || [])], failedMark: !!(held && held.failed), toldWhileHeld: told.slice(n0).filter((x) => x.unread) };
  REFUSE.delete(w.file); await w.store._hold.again(); await sleep(20); await CLOCK.settle(); await until(() => !A.sync.unreadOf('drafts'), 500); await CLOCK.settle(); await sleep(5);   // the hub's lift
  facts.final = A.sync.get('drafts', K);
  try { w.store._hold.stop(); } catch { }
  return facts;
};
const MARK_LINE = "        const putback = op.op !== 'delete' && (op.prepended > 0 || marked);   // r11558 T1: a DELETE drops the mark (those words were sent or cleared on another page); T2: an ordinary op carries it\n";
const DELETE_CARRIES = cutOf('r11558 T1 a delete carries the mark', [[MARK_LINE, "        const putback = op.prepended > 0 || marked;\n"]]);
const CARRY_CUT = cutOf('r11558 T2 the carry cut', [[MARK_LINE, "        const putback = op.op !== 'delete' && op.prepended > 0;\n"]]);
const M22d = await markScene(CLASS, 'delete'), M22o = await markScene(CLASS, 'ordinary');
ok(M22d.named.includes('chat:sess-a') && M22d.toldThen.some((k) => Array.isArray(k) && !k.includes('chat:sess-a')) && !M22d.now.includes('chat:sess-a') && !M22d.later.includes('chat:sess-a'),
  '㉒ (T1) a DELETE of the key on another page (those words sent or cleared) DROPS the mark, and the surfaces are told THEN — no sentence promises words that will not come back', M22d);
ok(M22o.named.includes('chat:sess-a') && M22o.now.includes('chat:sess-a') && M22o.later.includes('chat:sess-a'), '㉒ (T2) an ORDINARY op of the key after the kept put-back carries the mark: after the next failed reads the word still names the key', M22o);
const R22d = DELETE_CARRIES ? await markScene(DELETE_CARRIES, 'delete') : null;
ok(!!R22d && R22d.now.includes('chat:sess-a'), 'RED CONTROL (a delete that carries the mark): the sentence keeps promising words another page sent or cleared', R22d && { now: R22d.now });
const R22o = CARRY_CUT ? await markScene(CARRY_CUT, 'ordinary') : null;
ok(!!R22o && !R22o.now.includes('chat:sess-a'), 'RED CONTROL (the carry cut): an ordinary op of the key drops the mark — the put-back still waits and nothing says so', R22o && { now: R22o.now });
const H22 = await holdAfterFail(CLASS);
ok(H22.named.includes('chat:sess-a') && H22.same && H22.stillNamed.includes('chat:sess-a') && !H22.failedMark && H22.toldWhileHeld.length === 0
  && typeof H22.final === 'string' && H22.final.startsWith('held after fail') && H22.final.split('held after fail').length === 2 && H22.final.split(T21).length === 2,
  '㉒ (T3) a failed store the hub then HOLDS keeps the SAME word: its failed mark dropped, the mark still naming the key (the sentence stands), nothing told again; at the hub\'s lift the put-back stands in front, once', H22);

report();
