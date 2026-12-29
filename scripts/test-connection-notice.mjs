#!/usr/bin/env node
// test-connection-notice — lane connection-notice-once (the owner on a phone, 2026-11-06: «以后别拿这个刷屏了吧»: a chat's tail
// was nothing but alternating «已与服务器断开» / «已重新连接»). A connection state is ONE live notice, never a log line per event.
// PURE + a stub DOM: the tree's OWN `_stateHandler` (cut out of src/lib/chat-view.js) and its OWN `appendSystem` (out of
// chat-renderers.js) over a stub list, so the same legs judge any tree; the real page is test-connection-notice-chrome.
//   ① one row through 363 cycles — the re-attach still ran every time, the pager's numbers and the card count did not move
//   ② the reconnect patches the drop's row, in place   ③ it keeps its age   ④ a message starts a new stretch (drawn or only counted)
//   ⑤ a swept row comes back with its count   ⑥ the words never claim a reconnect that has not happened
//   ⑦ a trim leaves no row outside the cards   ⑧ no card to any reader: class, search; no toast road; a line of the page's own by the view's door (B-7b3d)
//   ⑨ the reconnect road is untouched   ⑩ a slow client is not a dead one (src/server/ws-heartbeat.js)   ⑪ the words exist in zh + ja   ⑫ the Resume dialog prints words, not tags
//   ⑬ a cycle nobody could have noticed is not a notice (round 2): the page's lifecycle, the re-attach's answer, the retry window; a row's length is the outage it measured (round 3)
//   ⑭ one rule, one measurement: the keepalive and the heartbeat read the same verdict over the same mark (round 3)
//   ⑩ also: a reader the producer outruns is cut within a named bound, one that keeps up is not (rounds 4–6; the bound searched: test-connection-notice-bound)
//   ⑪ also: the row's time is the owner's clock (chat-view hands the notice `timeOn`, 24-hour in the page's zone; 主开发's merged-tip read, 2026-11-13)
//   ⑯ how a page's connection ended and how long it lived: one number at its close, a name and a number alone (row B-b025)
// RED: `REPO=<a git archive of the release (935960b7e, 2.369.398) + node_modules> node scripts/test-connection-notice.mjs` — ①–⑧, ⑩, ⑫ and ⑬ red by name and by
// behaviour (726 rows for 363 cycles). RED for the slow-link pick: `REPO=<the notice pick's tree with its clock, a5644f599>` — ⑩ (the slow client cut, the flood
// never bounded) and ⑭. CONTROL for ⑬: `REPO=<a git archive of round 1, 08aebf78e>` — every cycle counted, ⑬ alone red.
// RED for round 3's two durations: `REPO=<round 2, cde2d80b8>` — «down 5 h», «down 2 h».
import { anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { EventEmitter } from 'node:events';
import { verdictOf, gateOf } from './lib/check.mjs';
const REPO = path.resolve(process.env.REPO || new URL('..', import.meta.url).pathname);
const require = createRequire(path.join(REPO, 'package.json'));
let pass = 0, fail = 0;
const ok = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e !== undefined ? ' — ' + (typeof e === 'string' ? e : JSON.stringify(e)) : '')); } };
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');

// ── a stub DOM: what the handler, appendSystem and the notice touch ──
class El {
  constructor(tag) { this.tagName = tag; this.children = []; this.parentNode = null; this.dataset = {}; this.className = ''; this.title = ''; this._text = ''; }
  get classList() { const c = () => this.className.split(/\s+/).filter(Boolean); return { contains: (x) => c().includes(x) }; }
  appendChild(x) { x.remove?.(); x.parentNode = this; this.children.push(x); return x; } // as the DOM does: an element has one place
  remove() { const p = this.parentNode; if (p) { p.children.splice(p.children.indexOf(this), 1); this.parentNode = null; } }
  get isConnected() { let n = this; while (n.parentNode) n = n.parentNode; return !!n.isRoot; }
  get nextElementSibling() { const s = this.parentNode?.children; return s ? s[s.indexOf(this) + 1] || null : null; }
  get previousElementSibling() { const s = this.parentNode?.children; return s ? s[s.indexOf(this) - 1] || null : null; }
  set textContent(v) { this._text = String(v); this.children = []; }
  get textContent() { return this._text + this.children.map((x) => x.textContent).join(''); }
  set innerHTML(v) { this._text = String(v).replace(/<[^>]*>/g, ''); }
  querySelectorAll(sel) { const m = /^:scope > \.([\w-]+)$/.exec(sel); if (!m) throw new Error('stub: ' + sel); return this.children.filter((x) => x.classList.contains(m[1])); }
}
globalThis.document = { createElement: (t) => new El(t) };
const t = (s, v) => (v ? s.replace(/\{(\w+)\}/g, (_, k) => v[k]) : s);
const CN = fs.existsSync(path.join(REPO, 'src/lib/connection-notice.js')) ? require(path.join(REPO, 'src/lib/connection-notice.js')) : null;
const HB = require(path.join(REPO, 'src/server/ws-heartbeat.js'));
const HB_VERDICT_FN = () => require(path.join(REPO, 'src/ws-keepalive.js')).drainVerdict;

// the tree's own handler + its own appendSystem over a view of stubs
const cvSrc = read('src/lib/chat-view.js'), crSrc = read('src/lib/chat-renderers.js');
const handlerSrc = /this\._stateHandler = \(connected\) => \{[\s\S]*?\n    \};/.exec(cvSrc)?.[0];
const appendSrc = /\n  appendSystem\(text\) \{([\s\S]*?)\n  \}\n/.exec(crSrc)?.[1];
function makeView({ clock } = {}) {
  const list = new El('div'); list.isRoot = true;
  const v = { _messageList: list, _total: 726, _windowStart: 676, _windowEnd: 726, attaches: 0, toasts: 0, _chatInput: null, _disconnected: false, _hasConnected: true,
    _hideTyping() {}, _reconnectAttach() { v.attaches++; } };
  const R = { _messageList: list, addWrapToggles() {}, addOpenInEditorBtn() {} };
  R.appendSystem = new Function('escHtml', 'document', `return function (text) {${appendSrc}\n}`)((s) => String(s), globalThis.document).bind(R);
  v._renderers = R;
  v.now = 1e12;
  if (CN) v._connNotice = CN.createConnectionNotice({ list: () => v._messageList, t, total: () => v._total, now: () => v.now, clock: clock || ((at) => 'T' + at), onPaint: () => { v.paints = (v.paints || 0) + 1; } });
  const container = { classList: { toggle() {} } };
  new Function('t', 'container', `return function () { ${handlerSrc}\n return this._stateHandler; }`)(t, container).call(v);
  v.down = (ms = 1000) => { v.now += ms; v._stateHandler(false); };
  v.up = (ms = 3000) => { v.now += ms; v._stateHandler(true); };
  v.addCard = () => { const c = new El('div'); c.className = 'chat-msg chat-msg-assistant'; list.appendChild(c); v._total++; v._windowEnd = v._total; return c; };
  return v;
}
// what the old row and the new one both read as: the system rows in the list, a row's own words
const rows = (v) => v._messageList.children.filter((x) => x.classList.contains('chat-msg-system'));
const cards = (v) => v._messageList.children.filter((x) => x.classList.contains('chat-msg') && !x.classList.contains('chat-gap-msg'));
const pager = (v) => `${v._windowStart + 1}–${v._windowEnd} / ${v._total}`;

console.log('① 363 socket cycles ⇒ ONE row');
{
  ok('the tree has the handler and appendSystem this suite drives', !!handlerSrc && !!appendSrc);
  const v = makeView(); const before = pager(v), cardsBefore = cards(v).length;
  for (let i = 0; i < 363; i++) { v.down(); v.up(); }
  ok('363 cycles ⇒ one row in the transcript', rows(v).length === 1, `${rows(v).length} rows`);
  ok('it counts them', verdictOf(/dropped 363 times/.test(rows(v)[0]?.textContent || '')), rows(v)[0]?.textContent);
  ok('the re-attach still ran on every reconnect (363)', v.attaches === 363, v.attaches);
  ok('the pager reads what it read', pager(v) === before, pager(v));
  ok('no reader of the window\'s cards sees a new card (.chat-msg, the trim\'s and the landings\' selector)', cards(v).length === cardsBefore, cards(v).length);
}

console.log('② the reconnect patches the drop\'s row');
{
  const v = makeView();
  v.down(); const el = rows(v)[0];
  ok('a drop shows one row in the words it always had', rows(v).length === 1 && el.textContent === 'Disconnected from server', el?.textContent);
  v.up(12000);
  ok('the reconnect is that same row, with how long it was out', rows(v).length === 1 && rows(v)[0] === el && el.textContent === 'Reconnected · down 12s', rows(v).map((x) => x.textContent));
  v.down(); v.up();
  ok('the second cycle patches it again and counts', rows(v).length === 1 && rows(v)[0] === el && verdictOf(/^Connection unstable: dropped 2 times, last reconnected T\d+$/.test(el.textContent)), el.textContent);
  ok('…naming the LAST reconnect\'s time', verdictOf(el.textContent.endsWith('T' + v.now)), el.textContent);
  const v2 = makeView();
  for (const [ms, words] of [[59000, '59s'], [120000, '2 min'], [7200000, '2 h']]) { const x = makeView(); x.down(); x.up(ms); ok(`out for ${ms} ms reads «${words}»`, x._messageList.children[0]?.textContent === `Reconnected · down ${words}`, x._messageList.children[0]?.textContent); }
  v2.down(); v2.up(0);
  ok('a zero-length outage still reads a whole second, never «0s»', rows(v2)[0]?.textContent === 'Reconnected · down 1s', rows(v2)[0]?.textContent);
}

console.log('③ it keeps its age');
{
  const v = makeView();
  v.addCard(); v.down(); const el = rows(v)[0], at = el?.dataset.firstAt, title = el?.title;
  for (let i = 0; i < 5; i++) { v.up(); v.down(); }
  v.up();
  ok('the row stays where it was born (no move, no re-append)', rows(v)[0] === el && v._messageList.children.at(-1) === el && v._messageList.children.indexOf(el) === 1, v._messageList.children.indexOf(el));
  ok('its first-drop stamp is the first drop\'s, through every patch', at === String(1e12 + 1000) && el.dataset.firstAt === at, el?.dataset);
  ok('…and so is its tooltip', !!title && el.title === title, title);
}

console.log('④ a real message starts a new stretch');
{
  const v = makeView();
  v.down(); v.up(); const first = rows(v)[0], firstWords = first.textContent;
  v.addCard();
  v.down();
  ok('a message between two cycles ⇒ a second row', rows(v).length === 2 && rows(v)[1] !== first, rows(v).length);
  ok('…which starts over at its first words', rows(v)[1]?.textContent === 'Disconnected from server', rows(v)[1]?.textContent);
  ok('…and the first row keeps its last words', first.textContent === firstWords, first.textContent);
  v.up(); v.down(); v.up();
  ok('the next cycles patch the NEW row', rows(v).length === 2 && gateOf(/dropped 2 times/.test(rows(v)[1].textContent)) && first.textContent === firstWords, rows(v).map((x) => x.textContent));
  const u = makeView();
  u.down(); u.up(); u._total++; // a live message the reader has not scrolled to: `_onCreateMessage` counts it and draws nothing
  u.down();
  ok('a message only counted (reader scrolled back) starts a new stretch too', rows(u).length === 2, rows(u).length);
  const w = makeView();
  w.down(); w._total++; w.up(); w.down();
  ok('what arrived DURING the outage belongs to it — the mark moves at the reconnect', rows(w).length === 1, rows(w).length);
}

console.log('④ the row is seen');
{
  const v = makeView();
  v.down(); v.up(); v.down(); v.up();
  ok('every write to the row tells the view (born, patched, patched again…), so a pinned view follows it', v.paints === 4, v.paints);
  ok('the view follows only when pinned, and who is not is asked for the ↓ (r17962)', verdictOf(/onPaint: \(\) => \{ if \(this\._pinned\) this\._scrollToBottom\(\); else this\._scheduleScrollBtnSync\(\); \}/.test(cvSrc)));
}

console.log('⑤ a rebuild\'s sweep');
{
  const v = makeView();
  v.down(); v.up(); v.down(); v.up();
  rows(v)[0].remove(); // `_fullViewReset` / a jump: querySelectorAll('.chat-msg, .chat-msg-system').forEach(remove)
  ok('the sweep takes it (a page reload never shows it again either: it is in no store)', rows(v).length === 0);
  v.down();
  ok('the same stretch comes back as one row, with its count', rows(v).length === 1 && verdictOf(/dropped 3 times/.test(rows(v)[0].textContent)), rows(v).map((x) => x.textContent));
}

console.log('⑤ a row paged over');
{
  const v = makeView();
  v.down(); v.up(); const el = rows(v)[0];
  const paged = new El('div'); paged.className = 'chat-msg chat-msg-assistant'; v._messageList.appendChild(paged); // _extendBottom: a page of history, the count unmoved
  v.down();
  ok('the same stretch goes back to the tail, still one row', rows(v).length === 1 && rows(v)[0] === el && v._messageList.children.at(-1) === el, v._messageList.children.indexOf(el));
  ok('…and keeps counting', verdictOf(/dropped 2 times/.test(el.textContent)), el.textContent);
}

console.log('⑥ the words say what is true NOW');
{
  const v = makeView();
  v.down(); v.up(); v.down();
  const w = rows(v)[0].textContent;
  ok('a second drop not yet back never reads as reconnected', gateOf(/dropped 2 times, disconnected since T/.test(w)) && !/reconnected/i.test(w), w);
  const e = makeView();
  e.up();
  ok('an up that answers no drop says nothing', rows(e).length === 0, rows(e).length);
  const d = makeView();
  d.down(); const n = d._connNotice?.state?.n; d._stateHandler(false);
  ok('a repeated down is no second drop (ws.js tells one transition; the belt)', d._connNotice?.state?.n === n && n === 1, d._connNotice?.state);
}

console.log('⑦ a trim leaves no row outside the cards');
{
  const build = () => { const v = makeView(); v.addCard(); v.down(); v.up(); v.addCard(); v.down(); v.up(); v.addCard(); return v; }; // card notice card notice card
  const top = build(); cards(top)[0].remove();
  CN?.dropStrandedNotices(top._messageList, 'top');
  ok('after a top trim the row above the first card is gone, the one between cards stays', rows(top).length === 1 && top._messageList.children.indexOf(rows(top)[0]) === 1, rows(top).length);
  const bot = build(); cards(bot).at(-1).remove();
  CN?.dropStrandedNotices(bot._messageList, 'bottom');
  ok('after a bottom trim the row below the last card is gone, the one between cards stays', rows(bot).length === 1 && bot._messageList.children.indexOf(rows(bot)[0]) === 1, rows(bot).length);
  ok('_trimEdge does it, for both sides', verdictOf(/this\._connNotice\?\.dropStranded\(side\);/.test(cvSrc)));
}

console.log('⑧ a status row is not a message');
{
  const v = makeView(); v.down(); const el = rows(v)[0];
  ok('no .chat-msg on it (the trim\'s count and bounds, search and jumpToIndex\'s index landings, the timestamp walks all select on it)', !el.classList.contains('chat-msg'), el.className);
  ok('.chat-msg-system on it (every rebuild\'s sweep takes it)', verdictOf(el.classList.contains('chat-msg-system')), el.className);
  ok('the search highlight walks past it', verdictOf(/closest\('\.chat-conn-notice'\)\) continue;/.test(read('src/lib/chat-search.js'))));
  ok('nothing stores or sends it: the module speaks to one DOM list only', !!CN && !/\b(fetch|WebSocket|localStorage|sessionStorage|\.send\(|showToast)\b/.test(read('src/lib/connection-notice.js')));
  ok('the state handler announces through the notice alone — no toast, no appendSystem', !/showToast|appendSystem/.test(handlerSrc || ''), handlerSrc?.slice(0, 200));
  ok('the row has its own box: never shrunk in the flex column', verdictOf(/\.chat-conn-notice \{[^}]*flex-shrink: 0/.test(read('public/chat.css'))));
}

console.log('⑧ a line of the page\'s own comes by the view\'s door, a record\'s row does not (B-7b3d)');
{
  // the tree's own appendSystem and renderSystemMsg on one stand-in renderer: the door (`_ownLine`) says what was in the list when it was asked
  const recSrc = /\n  renderSystemMsg\(msg\) \{([\s\S]*?)\n  \}\n/.exec(crSrc)?.[1];
  const list = new El('div'), door = [];
  const put = (change) => { const before = list.children.length; change(); door.push(`${before}>${list.children.length}`); };
  const R = { _messageList: list, addWrapToggles() {}, addOpenInEditorBtn() {}, _ownLine: put, _systemRowOf(m) { if (m.bad) throw new Error('a row that cannot be drawn'); return { el: R.appendSystem(m.text) }; } };
  R.appendSystem = new Function('escHtml', 'document', `return function (text) {${appendSrc}\n}`)((s) => String(s), globalThis.document).bind(R);
  const row = R.appendSystem('Stop did not reach the agent');
  ok('the page\'s own line is put into the list INSIDE the door, once, and handed back', door.join() === '0>1' && row === list.children[0], door);
  R.renderSystemMsg = new Function(`return function (msg) {${recSrc}\n}`)().bind(R);
  const drawn = R.renderSystemMsg({ text: 'a record' });
  ok('a record\'s row stands in the list and never passed the door (a card\'s follow is its own); the door is back after it', drawn?.el === list.children[1] && door.length === 1 && R._ownLine === put, door);
  let threw = false; try { R.renderSystemMsg({ bad: true }); } catch { threw = true; }
  ok('…and it is back after a row that threw: the next line of the page\'s own passes it', threw && R._ownLine === put && !!R.appendSystem('the new model waits') && door.join() === '0>1,2>3', door);
  R._ownLine = null; R.appendSystem('a renderer with no view');
  ok('a renderer that has no door puts its line all the same', list.children.length === 4 && door.length === 2);
}

console.log('⑨ the reconnect road is untouched');
{
  const ws = read('src/lib/ws.js');
  ok('2 s + jitter retry', verdictOf(/setTimeout\(\(\) => this\.connect\(\), 2000 \+ Math\.floor\(Math\.random\(\) \* 1000\)\);/.test(ws)));
  ok('the 401 bounce', verdictOf(/fetch\('\/api\/home'\)\.then\(r => \{ const named = r\.headers\?\.get\('X-VibeSpace-Refused'\) === 'stranger_name'; if \(r\.status === 401 && !named\) location\.href = '\/login'; else if \(named \|\| !this\._everOpened\) this\._askName\(named\); \}\)/.test(ws)));
  ok('one state call per real transition', verdictOf(/if \(wasConnected\) \{ this\._outageStart = Date\.now\(\); this\._notifyState\(false\); \}/.test(ws)));
  ok('_reconnectAttach on every reconnect, the queue for a suspended view', gateOf(/this\._connNotice\.up\(\);\s*\n\s*this\._reconnectAttach\(\);/.test(cvSrc)) && verdictOf(/if \(q && this\._suspended && !this\._readOnly && !this\._disposed\) \{/.test(cvSrc)));
  ok('the lagged re-attach by seq', gateOf(/if \(this\._readOnly \|\| this\._disconnected \|\| this\._disposed\) return;\s*\n\s*this\._reattach\(false\);/.test(cvSrc)) && verdictOf(/attachFrame\.sinceSeq = this\._lastSeq;/.test(cvSrc)));
}

console.log('⑩ a slow client is not a dead one');
{
  const logs = [], silent = { warn: (l) => logs.push(l) };
  // the ws shape the heartbeat reads: `_socket` = net.Socket (a TLSSocket's _handle wraps the TCP handle as _parent)
  const fakeClient = ({ tls = false } = {}) => { const tcp = { writeQueueSize: 0 }; const c = { pings: 0, terminated: 0, _isAlive: true, ping() { c.pings++; }, terminate() { c.terminated++; }, _socket: { _bytesDispatched: 0, _handle: tls ? { writeQueueSize: 123456, _parent: tcp } : tcp }, tcp,
    queue(n) { c._socket._bytesDispatched += n; tcp.writeQueueSize += n; }, take(n) { tcp.writeQueueSize -= n; }, pong() { c._isAlive = true; } }; return c; };
  let at = 0; const now = () => at;
  const beat = (clients) => { const hb = HB.createWsHeartbeat({ clients }, { now, log: silent, metric() {} }); return () => { for (let i = 0; i < 30; i++) { at += 1000; hb.pulse(); } return hb.tick(); }; }; // a healthy loop: the 1 s pulse beat all round (a long gap would taint it)

  ok('drainMark is exported', typeof HB.drainMark === 'function');
  for (const tls of [false, true]) {
    const label = tls ? 'TLS' : 'plain';
    const c = fakeClient({ tls }); const tick = beat(new Set([c]));
    c.queue(2097152); // a 2 MiB slab on a slow link: the kernel full, the rest queued here
    tick(); const pingsAfterFirst = c.pings;
    c.take(750000); const r = tick();
    ok(`${label}: a client without a pong whose queue is draining is not cut`, c.terminated === 0, c.terminated);
    ok(`${label}: …the round says so`, r.draining === 1, r);
    ok(`${label}: …and sends no second ping (the first is still on its way)`, c.pings === pingsAfterFirst, c.pings);
    c.take(750000); tick();
    ok(`${label}: …for as long as the bytes move`, c.terminated === 0, c.terminated);
    c.take(597152); c.pong(); tick();
    ok(`${label}: its pong lands, it is pinged like any client`, c.terminated === 0 && c.pings === pingsAfterFirst + 1, { t: c.terminated, p: c.pings });
    const tail = fakeClient({ tls }); const tickT = beat(new Set([tail]));
    tail.queue(1000000); tickT(); tail.take(1000000); tickT(); // the last byte left the queue: the kernel still holds the tail, the ping behind it
    tickT();
    ok(`${label}: the round after the last proof still waits (the ping is crossing what the kernel held)`, tail.terminated === 0, tail.terminated);
    tickT();
    ok(`${label}: …and the round after that judges`, tail.terminated === 1, tail.terminated);
    const dead = fakeClient({ tls }); const tickD = beat(new Set([dead]));
    dead.queue(2097152); tickD(); tickD();
    ok(`${label}: a queue that does not move is judged on time`, dead.terminated === 1, dead.terminated);
    const grow = fakeClient({ tls }); const tickG = beat(new Set([grow]));
    grow.queue(1000); tickG(); grow.queue(500000); tickG();
    ok(`${label}: live frames piling up on a dead socket are no progress`, grow.terminated === 1, grow.terminated);
    const ghost = fakeClient({ tls }); const tickH = beat(new Set([ghost]));
    for (let i = 0; i < 2; i++) { ghost._socket._bytesDispatched += 800; tickH(); } // a half-dead path: its kernel's buffer has room, so a chatty hub's frames vanish into it and nothing queues
    ok(`${label}: a trickle swallowed by the kernel with no ACK is NOT a drain: a ghost is cut on time`, ghost.terminated === 1, ghost.terminated);
  }
  // the waiver's failure mode, as the kb states it: a box on the path that ACKs for a dead peer (no pong ever). It is renewed by every proof, so
  // what bounds it is the queue running dry at that box's rate; the grace round is only what follows.
  const box = fakeClient(); const tickX = beat(new Set([box]));
  box.queue(600000); tickX(); let spared = 0;
  for (let i = 0; i < 5; i++) { box.take(120000); tickX(); if (!box.terminated) spared++; }
  ok('a middlebox that ACKs for a dead peer: spared while the queue lasts', box.terminated === 0 && spared === 5, { spared, t: box.terminated });
  tickX();
  ok('…the queue dry, one round of grace', box.terminated === 0, box.terminated);
  tickX();
  ok('…then cut: the bound is the queue ÷ the peer\'s ACK rate + 1 round, and `lagged` caps what a session can queue', box.terminated === 1, box.terminated);
  // G1 → B2 (rounds 4–6): draining is not keeping up. `output` frames carry no seq, so `lagged` never stops them. The waiver is capped in BYTES: an episode starts at
  // the first round past the allowance, its ceiling is that round's backlog + the allowance, a pong does not end it, and a pong-less round above it is cut.
  const ALLOW = HB.DRAIN_BACKLOG_ALLOWANCE ?? 4194304, MiB = 1048576;
  { const c = fakeClient(); const tickF = beat(new Set([c])); let round = 0, maxQ = 0, E = null; const MAKE = 3000000; // 25 KB/s under 100 KB/s, per 30 s round
    c.queue(100); tickF(); round++;
    while (!c.terminated && round < 200) { c.queue(MAKE); c.take(750000); const q = c._socket._handle.writeQueueSize; maxQ = Math.max(maxQ, q); tickF(); if (E == null && q > ALLOW) E = q; round++; }
    ok('a reader the producer outruns is cut, every round a proof or not', c.terminated === 1, { round, maxQ });
    ok('…once it has fallen the allowance behind where its episode began', E != null && maxQ > E + ALLOW - MAKE && round <= 6, { round, E, maxQ });
    ok('…within the bound: the episode\'s ceiling + a round of production (+ one more at the round that cuts it)', maxQ <= E + ALLOW + 2 * MAKE, { maxQ, bound: E + ALLOW + 2 * MAKE }); }
  { const c = fakeClient(); const tickF = beat(new Set([c])); let round = 0, maxQ = 0; const READ = 30000000, MAKE = 48000000; // 1 MB/s under 1.6 MB/s: its pong comes back on time until the backlog passes a round of its reading
    c.queue(100); c.take(100); tickF();
    while (!c.terminated && round < 40) { const late = c._socket._handle.writeQueueSize > READ; c.queue(MAKE); c.take(READ); if (!late) c.pong(); maxQ = Math.max(maxQ, c._socket._handle.writeQueueSize); tickF(); round++; }
    ok('a reader fast enough to answer on time: cut once its pongs are late and its backlog passes the ceiling, within the loose bound (2 × allowance + 3 rounds of production)', c.terminated === 1 && round <= 5 && maxQ <= 2 * ALLOW + 3 * MAKE, { round, maxQ, t: c.terminated }); }
  { const c = fakeClient(); const tickF = beat(new Set([c])); // a slow surplus: the same law, later — kept far longer than the old code, never past the bound
    c.queue(100); tickF(); let round = 0, maxQ = 0;
    while (!c.terminated && round < 400) { c.queue(800000); c.take(750000); maxQ = Math.max(maxQ, c._socket._handle.writeQueueSize); tickF(); round++; }
    ok('a small surplus: cut once the allowance behind its episode\'s start (about twice the allowance in all), not kept for hours', c.terminated === 1 && round >= 150 && round <= 180 && maxQ <= 2 * ALLOW + 2 * 800000, { round, maxQ }); }
  { const c = fakeClient(); const tickK = beat(new Set([c])); let spared = 0;
    c.queue(12582912); tickK();
    for (let i = 0; i < 25; i++) { c.queue(10000); c.take(400000); tickK(); if (!c.terminated) spared++; }
    ok('a slow reader that keeps up survives ≥ 10 rounds, far past the allowance, small live frames on top', c.terminated === 0 && spared === 25, { spared, t: c.terminated }); }
  { const c = fakeClient(); const tickB = beat(new Set([c]));
    c.queue(100000); tickB();
    for (let i = 0; i < 5; i++) { c.queue(700000); c.take(100000); tickB(); }
    ok('below the allowance growth is waived: a burst, or `lagged` about to stop it', c.terminated === 0 && c._socket._handle.writeQueueSize < ALLOW, { t: c.terminated, q: c._socket._handle.writeQueueSize }); }
  { const c = fakeClient(); const tickH = beat(new Set([c]));
    c.queue(6 * MiB); tickH();
    for (let i = 0; i < 20; i++) { c.queue(500000); c.take(500000); tickH(); }
    ok('a backlog that holds past the allowance is waived, round after round', c.terminated === 0, c.terminated); }
  // B4: a pong does not end the episode — at the HEARTBEAT, not only in the PURE rule
  { const c = fakeClient(); const tickP = beat(new Set([c]));
    c.queue(6 * MiB); tickP(); c.take(100000); tickP(); const ceil0 = c._hbEpisode?.ceiling;
    c.take(100000); c.pong(); tickP(); const ceil1 = c._hbEpisode?.ceiling;
    ok('a pong round past the allowance keeps the episode and its ceiling (the heartbeat\'s own memo)', gateOf(Number.isFinite(ceil0)) && ceil1 === ceil0, { ceil0, ceil1 });
    c.take(6 * MiB); c.pong(); tickP();
    ok('…a round back under the allowance ends it', c._hbEpisode == null, c._hbEpisode); }
  // the backlog is every byte still in user space: the write in flight AND the frames waiting behind it. `socket.bytesWritten` counts both, the handle's
  // writeQueueSize only the first (the acceptance of 3b4f37610 on a real loopback ws, 2 000-byte frames, the peer paused: the handle plateaued at
  // 1 783 980 B while 7 795 980 B waited). A mark that read the handle alone (mutant M9, `backlog: queued`) never opened an episode, so an outrun reader
  // was waived for good — and every fake above has bytesWritten == dispatched, so none of them could see it.
  { const c = fakeClient(), D = 6000 * 2000, q = 1783980;
    c._socket._bytesDispatched = D; c.tcp.writeQueueSize = q; c._socket.bytesWritten = D + 6012000;
    const m = HB.drainMark?.(c); // ?. : an older tree has no mark — its RED is by name, never a crash
    ok('the backlog counts the frames behind the write in flight (bytesWritten − taken), not the handle\'s queue alone', !!m && m.queued === q && m.backlog === 7795980, m);
    const tickW = beat(new Set([c])); tickW();
    ok('…so a backlog the handle does not show opens the episode at the heartbeat', c._hbEpisode?.ceiling === 7795980 + ALLOW, c._hbEpisode); }
  // the rule, PURE: (memo, round) → {verdict, memo}
  const DV = (memo, r) => { try { const v = HB_VERDICT_FN()(memo, r); return v && typeof v === 'object' ? v : { verdict: undefined, memo: null }; } catch { return { verdict: undefined, memo: null }; } };
  const drained = { queuedBefore: 1, wroteBefore: 0, wroteNow: 1 }, still = { queuedBefore: 1, wroteBefore: 1, wroteNow: 1 };
  { const u = DV(null, { ...drained, backlogNow: 3 * MiB, backlogAllowance: 4 * MiB }), a = DV(null, { ...drained, backlogNow: 5 * MiB, backlogAllowance: 4 * MiB });
    ok('the rule says it: under the allowance no episode', u.verdict === 'draining' && u.memo === null, u);
    ok('…the first round past it opens one, its ceiling that backlog + the allowance', a.verdict === 'draining' && a.memo?.ceiling === 9 * MiB, a);
    const g = DV(a.memo, { ...drained, backlogNow: 8.9 * MiB, backlogAllowance: 4 * MiB }), x = DV(a.memo, { ...drained, backlogNow: 9.1 * MiB, backlogAllowance: 4 * MiB }), xs = DV(a.memo, { ...still, backlogNow: 9.1 * MiB, backlogAllowance: 4 * MiB });
    ok('…growing under the ceiling is still a drain', g.verdict === 'draining', g.verdict);
    ok('…above it ⇒ losing, whether it drained or not', x.verdict === 'losing' && xs.verdict === 'losing', [x.verdict, xs.verdict]);
    const p = DV(a.memo, { pong: true, backlogNow: 12 * MiB, backlogAllowance: 4 * MiB });
    ok('…a pong keeps the episode, its ceiling unmoved', p.verdict === 'alive' && p.memo?.ceiling === 9 * MiB, p);
    ok('…back under the allowance ends it', DV(a.memo, { ...drained, backlogNow: 3 * MiB, backlogAllowance: 4 * MiB }).memo === null); }
  ok('…no allowance never reads losing', DV({ ceiling: 5 * MiB }, { ...drained, backlogNow: 6 * MiB }).verdict === 'draining');
  // THE BOUND on the acceptance's byte-faithful model (a send buffer S that wakes the writer when a third is free; pongs once the reader has read past the ping),
  // on the tree's own heartbeat. At every round it survives: backlog ≤ max(allowance, ceiling) + Pr; at the round that cuts it: + Pr more. (The full search:
  // scripts/test-connection-notice-bound.mjs.)
  const burstModel = ({ R, P, S, T, seed, maxS }) => {
    let t = 0, produced = S + seed, taken = S, readPos = 0, kernelQ = S, maxQ = 0, worst = 0, ceil = null, lastPing = 0, round = 0; const pings = [];
    const c = { readyState: 1, _isAlive: true, _socket: { _handle: {}, get _bytesDispatched() { return produced; }, get bytesWritten() { return produced; } }, ping() { produced += 2; pings.push(produced); lastPing = round; }, terminate() { this.terminated = t; } };
    Object.defineProperty(c._socket._handle, 'writeQueueSize', { get() { return produced - taken; } });
    const hb = HB.createWsHeartbeat({ clients: new Set([c]) }, { intervalMs: T * 1000, now: () => t, log: silent, metric() { } });
    hb.pulse(); hb.tick(); c._isAlive = true; pings.length = 0; produced -= 2;
    const Rf = typeof R === 'function' ? R : () => R, Pr = P * T;
    let next = T, belowAt = null;
    while (t < maxS * 1000 && c.terminated == null) {
      t += 50; produced += P * 0.05;
      const rd = Math.min(kernelQ, Rf({ round, pending: pings.length > 0, lastPing }) * 0.05); readPos += rd; kernelQ -= rd;
      const free = S - kernelQ; if (free >= S / 3) { const mv = Math.min(free, produced - taken); taken += mv; kernelQ += mv; }
      while (pings.length && readPos >= pings[0]) { pings.shift(); c._isAlive = true; }
      if (t % 1000 === 0) hb.pulse();
      if (t / 1000 >= next - 1e-9) {
        next += T; hb.tick(); round++;
        const b = produced - taken, seen = ceil; if (b > ALLOW) { if (ceil == null) ceil = b + ALLOW; } else ceil = null;
        worst = Math.max(worst, b / (Math.max(ALLOW, seen ?? 0) + (c.terminated != null ? 2 : 1) * Pr));
      }
      maxQ = Math.max(maxQ, produced - taken);
      if (belowAt == null && produced - taken < ALLOW && t > T * 1000) belowAt = t;
    }
    return { cutS: c.terminated == null ? null : c.terminated / 1000, maxMiB: +(maxQ / MiB).toFixed(1), rounds: round, belowS: belowAt == null ? null : belowAt / 1000, worst: +worst.toFixed(3) };
  };
  const within = (r) => r.worst <= 1.0001;
  { const r = burstModel({ R: 46.6e3, P: 48.7e3, S: 4.4e6, T: 30, seed: 0, maxS: 9000 });
    ok('B1: a burst period just above one round (46.6 KB/s under 48.7 KB/s, 30 s rounds): within the bound (7.8 MiB, cut at 3 210 s)', gateOf(within(r)) && r.cutS != null, r); }
  { const r = burstModel({ R: 47.9e3, P: 48.5e3, S: 4.4e6, T: 30, seed: 3e6, maxS: 9000 });
    ok('B1: …47.9 under 48.5 KB/s, 3 MB owed: within the bound (8.9 MiB, cut at 8 520 s)', gateOf(within(r)) && r.cutS != null, r); }
  { const r = burstModel({ R: 74e3, P: 85e3, S: 8e6, T: 30, seed: 0, maxS: 3600 });
    ok('B1: …an 8 MB send buffer, 74 under 85 KB/s: within the bound (13 MiB)', gateOf(within(r)) && r.cutS != null, r); }
  { const R0 = 30e3; const r = burstModel({ R: ({ round }) => (round % 2 === 0 ? 0 : 2 * R0), P: R0 * 1.1, S: 4.4e6, T: 30, seed: 0, maxS: 3600 });
    ok('B2: a link that stalls a whole round and catches up at twice its rate, under a producer 10 % faster: within the bound (94–137 MiB, kept 12–22 min)', gateOf(within(r)) && r.cutS != null, r); }
  { const P = 400e3; const r = burstModel({ R: ({ round, pending, lastPing }) => (round > 2 && pending && round === lastPing + 1 ? 0 : P * 1.002), P, S: 65536, T: 2, seed: 1e6, maxS: 1800 });
    ok('B2: the ratchet (stall the round after each ping, else read 0.2 % faster than the producer): cut, within the bound (never cut, 30.9 MiB)', gateOf(within(r)) && r.cutS != null, r); }
  { const r = burstModel({ R: 400e3, P: 520e3, S: 4.4e6, T: 2, seed: 1e6, maxS: 240 });
    ok('H1: bursts a round or two apart, the surplus smaller than a burst: cut, within the bound', gateOf(within(r)) && r.cutS != null, r); }
  { const r = burstModel({ R: 30e3, P: 45e3, S: 4.4e6, T: 30, seed: 1e6, maxS: 1800 });
    ok('H1: …at the real 30 s round, 30 KB/s under a 45 KB/s terminal: cut, within the bound', gateOf(within(r)) && r.cutS != null, r); }
  { const r = burstModel({ R: 400e3, P: 900e3, S: 4.4e6, T: 2, seed: 1e6, maxS: 60 });
    ok('the control, a surplus larger than a burst: cut within seconds, within the bound', gateOf(within(r)) && r.cutS != null && r.cutS <= 20, r); }
  { const r = burstModel({ R: 400e3, P: 250e3, S: 4.4e6, T: 2, seed: 8e6, maxS: 120 });
    ok('a reader that drains in bursts and SHRINKS the backlog across them is kept: no cut while it is past the allowance, ≥ 10 rounds', r.belowS != null && (r.cutS == null || r.cutS > r.belowS) && r.belowS / 2 >= 10, r); }
  { const r = burstModel({ R: 30e3, P: 20e3, S: 4.4e6, T: 30, seed: 8e6, maxS: 1800 });
    ok('…the same at the real 30 s round', r.belowS != null && (r.cutS == null || r.cutS > r.belowS) && r.belowS / 30 >= 10, r); }
  { const r = burstModel({ R: 400e3, P: 380e3, S: 4.4e6, T: 2, seed: 8e6, maxS: 240 });
    ok('B3: no price for keeping up by a thin margin (5 %, round 5 cut it at 8 s): kept through its drain', r.belowS != null && (r.cutS == null || r.cutS > r.belowS), r); }
  { const r = burstModel({ R: 30e3, P: 30e3, S: 4.4e6, T: 30, seed: 8e6, maxS: 1800 });
    ok('B3: …nor for a backlog that holds exactly (round 5 cut it at 120 s): kept 30 min', r.cutS == null, r); }
  { const r = burstModel({ R: 37.6e3, P: 26.3e3, S: 4.4e6, T: 30, seed: 8e6, maxS: 1800 });
    ok('B3: …nor for 30 % at 300 kbit/s (round 5 cut it at 180 s): kept through its drain', r.belowS != null && (r.cutS == null || r.cutS > r.belowS), r); }
  { const r = burstModel({ R: 20e3, P: 10e3, S: 4.4e6, T: 30, seed: 8e6, maxS: 600 });
    ok('the stated limit: 160 kbit/s behind a 4.4 MB send buffer is still cut on its second round (its bursts are further apart than the grace), as on 8b3fdb6ab', r.cutS === 60, r); }
  ok('the allowance is `lagged`\'s own number', HB.DRAIN_BACKLOG_ALLOWANCE === require(path.join(REPO, 'src/op-seq.js')).LAGGED_LIMIT_BYTES, HB.DRAIN_BACKLOG_ALLOWANCE);
  const idle = fakeClient(); const tickI = beat(new Set([idle]));
  tickI(); tickI();
  ok('an idle socket with no pong is cut in the same round it always was', idle.terminated === 1, idle.terminated);
  const bare = { pings: 0, terminated: 0, _isAlive: true, ping() { this.pings++; }, terminate() { this.terminated++; } }; const tickB = beat(new Set([bare]));
  tickB(); tickB();
  ok('a client with no socket internals falls to the plain rule', bare.terminated === 1, bare.terminated);
  ok('…drainMark reads null there', HB.drainMark?.(bare) === null);
}

console.log('⑪ the words exist in zh + ja');
{
  const zh = read('src/lib/i18n-zh.js'), ja = read('src/lib/i18n-ja.js');
  { // the row's time (主开发's PICK A read: «07:38 PM» inside a Chinese sentence): the product's own clock for the owner, never the browser's locale
    ok('the view hands the notice the owner\'s clock (timeOn: the page\'s zone, 24-hour)', gateOf(/import \{ timeOn \} from '\.\/owner-facts\.js';/.test(cvSrc)) && verdictOf(/createConnectionNotice\(\{[^\n]*clock: \(at\) => timeOn\(this\.app, at\)/.test(cvSrc)));
    const WW = fs.existsSync(path.join(REPO, 'src/when-words.js')) ? require(path.join(REPO, 'src/when-words.js')) : null;
    const at = Date.UTC(2026, 10, 13, 3, 38), words = WW?.timeOf?.(at, 'Asia/Shanghai');
    ok('…which reads 24-hour words with its zone, never AM / PM', words === '11:38 GMT+8' || verdictOf(/^11:38 \S+$/.test(words || '')), words);
  }
  for (const k of ['Disconnected from server', 'Reconnected · down {duration}', 'Connection unstable: dropped {n} times, last reconnected {time}', 'Connection unstable: dropped {n} times, disconnected since {time}', 'First dropped at {time}']) {
    ok(`«${k}»`, gateOf(zh.includes(`"${k}":`)) && verdictOf(ja.includes(`"${k}":`)));
  }
  ok('the retired row word left both dictionaries', !zh.includes('"Reconnected":') && !ja.includes('"Reconnected":'));
}

console.log('⑫ the Resume dialog prints words, not tags (addendum 1)');
{
  const lay = read('src/lib/layout.js'), utils = read('src/lib/utils.js');
  ok('showConfirmDialog prints its message as text — so a tag in it shows, literally', verdictOf(/p\.textContent = message;/.test(utils)));
  const expr = /async _offerResumeAll\(stopped\) \{[\s\S]*?message: ([\s\S]*?),\n\s*confirmText:/.exec(lay)?.[1];
  ok('the tree has the offer this leg renders', !!expr);
  const shown = (ended, locked = false, byPool = 0) => { const p = new El('p'); p.textContent = new Function('t', 'stopped', 'ended', 'locked', 'byPool', `return ${expr}`)(t, [1, 2, 3], ended, locked, byPool); return p.textContent; };   // byPool: B-87fd r5961, the ones their pool restarted
  for (const ended of [0, 2]) ok(`no literal tag in what the person reads (${ended} ended)`, !/<\/?\w/.test(shown(ended)), shown(ended));
  ok('…nor while the vault is locked (B-864f: the offer says to unlock first)', !/<\/?\w/.test(shown(2, true)) && verdictOf(/Resume all of them now\? 2 of them stopped[^]* The vault is locked: /.test(shown(2, true))), shown(2, true));
  ok('…and it still says how many', verdictOf(/^3 sessions were interrupted/.test(shown(0))), shown(0));
  ok('…and the second sentence is its own', verdictOf(/Resume all of them now\? 2 of them stopped/.test(shown(2))), shown(2));
  ok('…and the ones their POOL restarted are said apart, tag-free (B-87fd r5961)', !/<\/?\w/.test(shown(1, false, 1)) && gateOf(/2 of them stopped|1 of them stopped/.test(shown(1, false, 1))) && gateOf(/ 1 of them were restarted by their pool to move them to another account, and their resume did not start\.$/.test(shown(1, false, 1))) && !/restarted by their pool/.test(shown(2)), shown(1, false, 1));
  const entry = (d) => new RegExp('"\\{n\\} sessions were interrupted[^"]*": "([^"]*)"').exec(d)?.[1] || '';
  for (const [name, d] of [['zh', read('src/lib/i18n-zh.js')], ['ja', read('src/lib/i18n-ja.js')]]) ok(`${name}: the sentence exists, tag-free`, !!entry(d) && !/</.test(entry(d)), entry(d));
}

console.log('⑬ a cycle nobody could have noticed is not a notice');
{
  const GRACE = CN?.WAKE_GRACE_MS ?? 5000, WINDOW = CN?.WAKE_RETRY_WINDOW_MS ?? 10000;
  // the same view as above with a page under it: visibility + the two lifecycle events, and a clock its timers obey
  const makePage = () => {
    const lis = {}, doc = { visibilityState: 'visible', createElement: (x) => new El(x), addEventListener: (k, f) => { (lis[k] ||= []).push(f); } };
    const fire = (k) => { for (const f of lis[k] || []) f(); };
    let at = 1e12, timers = [], seq = 0;
    const now = () => at;
    const life = CN?.createPageLife?.({ doc, now });
    const v = makeView();
    const list = v._messageList;
    v._connNotice = CN?.createConnectionNotice({ list: () => list, t, total: () => v._total, now, clock: (x) => 'T' + x, doc, life,
      setTimer: (f, ms) => { const id = ++seq; timers.push({ id, f, due: at + ms }); return id; }, clearTimer: (id) => { timers = timers.filter((x) => x.id !== id); }, onPaint() {} });
    const pass = (ms) => { const end = at + ms; for (;;) { const due = timers.filter((x) => x.due <= end).sort((a, b) => a.due - b.due)[0]; if (!due) break; at = due.due; timers = timers.filter((x) => x !== due); due.f(); } at = end; };
    return { v, doc, fire, pass, now, drop() { v._stateHandler(false); }, back() { v._stateHandler(true); },
      answer(missed) { v._connNotice?.answered?.(missed); }, n: () => v._connNotice?.state?.n ?? 0,
      freeze() { fire('freeze'); }, resume() { fire('resume'); }, hide() { doc.visibilityState = 'hidden'; fire('visibilitychange'); }, show() { doc.visibilityState = 'visible'; fire('visibilitychange'); } };
  };
  const words = (p) => rows(p.v).map((x) => x.textContent);

  { const p = makePage();
    p.freeze(); p.pass(40000); p.resume(); p.drop(); p.pass(2500); p.back(); p.answer(false);
    ok('a frozen page: the close heard just after the resume, back in 2.5 s, resumed by seq ⇒ no row', rows(p.v).length === 0, words(p));
    ok('…and it counts nothing', p.n() === 0, p.n());
    ok('…and the re-attach still ran', p.v.attaches === 1, p.v.attaches);
    p.pass(WINDOW * 3);
    ok('…and the retry window, answered in time, never says it later', rows(p.v).length === 0, words(p)); }
  { const p = makePage();
    p.freeze(); p.pass(70000); p.drop(); p.resume(); p.pass(2500); p.back(); p.answer(false);
    ok('the same with the close delivered BEFORE the resume event ⇒ no row', rows(p.v).length === 0 && p.n() === 0, words(p)); }
  { const p = makePage();
    p.hide(); p.pass(5000); p.drop(); p.pass(3000); p.back(); p.answer(false); p.pass(60000); p.show();
    ok('a hidden page: down and back while hidden ⇒ no row, no count', rows(p.v).length === 0 && p.n() === 0, words(p)); }
  { const p = makePage();
    p.hide(); p.pass(5000); p.drop(); p.pass(1000); p.show(); p.pass(2000); p.back(); p.answer(false);
    ok('…back only after the person returned, within the window ⇒ no row', rows(p.v).length === 0 && p.n() === 0, words(p)); }
  { const p = makePage();
    p.drop();
    ok('an awake page: a drop is the notice at once', words(p).length === 1 && words(p)[0] === 'Disconnected from server', words(p));
    p.pass(4000); p.back(); p.answer(false);
    ok('…counted, whatever the re-attach answers', p.n() === 1 && verdictOf(/^Reconnected · down 4s$/.test(words(p)[0])), words(p)); }
  { const p = makePage();
    p.freeze(); p.pass(1000); p.resume(); p.pass(GRACE + 1); p.drop();
    ok('a drop past the grace after a wake is an awake drop', rows(p.v).length === 1 && p.n() === 1, words(p)); }
  { const p = makePage();
    p.freeze(); p.pass(1000); p.resume(); p.pass(GRACE - 1); p.drop(); p.pass(3000); p.back(); p.answer(false);
    ok('a drop inside the grace still began asleep', rows(p.v).length === 0 && p.n() === 0, words(p)); }
  { const p = makePage();
    p.drop(); p.pass(1000); p.hide(); p.pass(1000); p.back(); p.answer(false); p.show();
    ok('a cycle that began awake stays told when the page then sleeps', rows(p.v).length === 1 && p.n() === 1 && verdictOf(/^Reconnected/.test(words(p)[0])), words(p)); }

  { const p = makePage();
    p.freeze(); p.pass(600000); p.resume(); p.drop(); p.pass(3000); p.back();
    ok('a frozen cycle waiting on its answer has said nothing yet', rows(p.v).length === 0, words(p));
    p.answer(true);
    ok('a frozen cycle that missed frames ⇒ one row, at the answer', rows(p.v).length === 1 && p.n() === 1, words(p));
    ok('…its length is the sleep, not the socket\'s 3 s', words(p)[0] === 'Reconnected · down 10 min', words(p));
    p.answer(true);
    ok('…told once', p.n() === 1, p.n());
    p.pass(GRACE + 1); p.drop(); p.pass(1000); p.back();
    ok('…awake-class: the next awake drop counts on from it', rows(p.v).length === 1 && verdictOf(/dropped 2 times/.test(words(p)[0])), words(p)); }

  { const p = makePage();
    p.drop(); p.pass(1000); p.back();
    for (let i = 0; i < 5; i++) { p.pass(60000); p.freeze(); p.pass(60000); p.resume(); p.drop(); p.pass(3000); p.back(); p.answer(false); }
    p.pass(GRACE + 1); p.drop(); p.pass(1000); p.back();
    ok('«断开 N 次» counts awake outages only: 2 awake + 5 unlocks reads 2', rows(p.v).length === 1 && verdictOf(/dropped 2 times/.test(words(p)[0])), words(p)); }

  { const p = makePage();
    p.freeze(); p.pass(5000); p.resume(); p.drop(); p.pass(WINDOW - 1);
    ok('still down inside the retry window after a wake ⇒ still no row', rows(p.v).length === 0, words(p));
    p.pass(1);
    ok('still down when it ends ⇒ the notice: the person is looking at a chat with no server', words(p)[0] === 'Disconnected from server' && p.n() === 1, words(p));
    p.pass(10000); p.back(); p.answer(false);
    ok('…the reconnect patches it, from when the page slept', rows(p.v).length === 1 && p.n() === 1 && words(p)[0] === 'Reconnected · down 25s', words(p)); }
  { const p = makePage();
    p.hide(); p.drop(); p.pass(WINDOW * 30);
    ok('no retry window runs while hidden: nobody is looking', rows(p.v).length === 0, words(p));
    p.show(); p.pass(WINDOW - 1);
    ok('…it starts at the wake', rows(p.v).length === 0, words(p));
    p.pass(1);
    ok('…and ends there', rows(p.v).length === 1 && p.n() === 1, words(p)); }
  { const p = makePage();
    p.freeze(); p.pass(1000); p.resume(); p.drop(); p.pass(1000); p.back();
    p.freeze(); p.pass(1000); p.resume(); p.drop(); p.pass(1000); p.back(); p.answer(true);
    ok('two quiet cycles, one answer: one row, one count', rows(p.v).length === 1 && p.n() === 1, words(p)); }
  { const p = makePage();
    p.freeze(); p.pass(1000); p.resume(); p.drop(); p.pass(1000); p.back(); p.pass(GRACE + 1); p.drop(); p.pass(1000); p.back(); p.answer(false);
    ok('an awake drop over an unanswered quiet cycle counts itself alone', rows(p.v).length === 1 && p.n() === 1, words(p)); }
  { const p = makePage();
    p.v._total = 726; p.drop(); p.pass(1000); p.back();
    p.pass(60000); p.freeze(); p.pass(5000); p.resume(); p.drop(); p.pass(3000); p.v._total = 731; p.back(); p.answer(false);
    p.pass(GRACE + 1); p.drop();
    ok('frames a silent cycle replayed are real messages: the next awake drop starts a new row', rows(p.v).length === 2, words(p)); }
  { const p = makePage();
    p.hide(); p.drop(); p.show(); p.v._connNotice?.dispose?.(); p.pass(WINDOW * 2);
    ok('a disposed view\'s window says nothing', rows(p.v).length === 0, words(p)); }

  console.log('⑬ a row\'s length is the outage it measured');
  { const p = makePage();
    p.freeze(); p.pass(60000); p.resume(); p.drop(); p.pass(2500); p.back(); // no answer, ever: `_reattach` returns at once on a read-only view (every «Session ended.» window)
    p.pass(5 * 3600000);
    p.freeze(); p.pass(60000); p.resume(); p.drop(); p.pass(WINDOW); p.pass(5000); p.back();
    ok('a start nobody answered does not outlive its cycle: 75 s reads as 75 s, not «5 h»', words(p)[0] === 'Reconnected · down 1 min' && p.v._connNotice?.state?.outMs === 75000, { words: words(p), outMs: p.v._connNotice?.state?.outMs }); }
  { const p = makePage();
    p.drop(); p.pass(1000); p.back(); p.pass(GRACE + 1);
    p.freeze(); p.pass(1000); p.resume(); p.drop(); p.pass(1000); p.back(); // unanswered
    p.pass(5 * 3600000);
    const slept = p.now();
    p.freeze(); p.pass(60000); p.resume(); p.drop(); p.pass(WINDOW);
    ok('…and with a count: «disconnected since» names THIS sleep, not the unanswered one', words(p)[0] === `Connection unstable: dropped 2 times, disconnected since T${slept}`, words(p)); }
  { const p = makePage();
    p.hide(); p.pass(2 * 3600000); p.show(); p.pass(3000); p.drop(); p.pass(WINDOW); p.pass(2000); p.back();
    ok('a hidden tab whose code ran, shown, drops 3 s later for 12 s: «down 12s», not «2 h»', words(p)[0] === 'Reconnected · down 12s' && p.v._connNotice?.state?.outMs === 12000, { words: words(p), outMs: p.v._connNotice?.state?.outMs }); }
  { const p = makePage();
    p.hide(); p.pass(2 * 3600000); p.show(); p.pass(3000); p.drop(); p.pass(4000); p.back(); p.answer(true);
    ok('…the same through a missed answer (a rebuild after a hub restart): the socket\'s own clock', words(p)[0] === 'Reconnected · down 4s', words(p)); }
  { const p = makePage();
    p.hide(); p.pass(1000); p.freeze(); p.pass(600000); p.resume(); p.show(); p.drop(); p.pass(3000); p.back(); p.answer(true);
    ok('a sleep that froze still dates its row: no code ran', verdictOf(/^Reconnected · down 10 min$/.test(words(p)[0] || '')), words(p)); }
  { const p = makePage();
    p.freeze(); p.pass(600000); p.resume(); p.pass(60000);
    p.hide(); p.pass(2 * 3600000); p.show(); p.pass(3000); p.drop(); p.pass(4000); p.back(); p.answer(true);
    ok('a freeze in an EARLIER sleep says nothing about this one', words(p)[0] === 'Reconnected · down 4s', words(p)); }

  { const p = makePage();
    p.hide(); p.pass(1000); p.freeze(); p.pass(5 * 3600000); p.resume(); p.drop(); p.show(); p.pass(2500); p.back(); p.answer(false);
    p.pass(1500); p.drop(); p.pass(WINDOW); p.pass(5000); p.back();
    ok('a freeze dates only the first close: a NEW drop right after a reconnect that succeeded reads 15 s, not «5 h»', words(p)[0] === 'Reconnected · down 15s' && p.v._connNotice?.state?.outMs === 15000, { words: words(p), outMs: p.v._connNotice?.state?.outMs }); }
  { const p = makePage();
    p.hide(); p.pass(1000); p.freeze(); p.pass(60000); p.resume(); p.drop(); p.pass(2500); p.back(); p.answer(false); // resumed still hidden, the CDP `active` shape; a held cycle
    p.pass(2 * 3600000); p.show(); p.pass(2000); p.drop(); p.pass(WINDOW); p.pass(2000); p.back();
    ok('…or later in the same sleep: 2 h hidden and running after it, «down 12s», not «2 h»', words(p)[0] === 'Reconnected · down 12s' && p.v._connNotice?.state?.outMs === 12000, { words: words(p), outMs: p.v._connNotice?.state?.outMs }); }
  { const p = makePage();
    p.hide(); p.pass(1000); p.freeze(); p.pass(60000); p.resume(); // no close at all this time: the socket lived through it
    p.pass(2 * 3600000); p.show(); p.pass(2000); p.drop(); p.pass(WINDOW); p.pass(2000); p.back();
    ok('…a close heard long after the resume is no close of the freeze', words(p)[0] === 'Reconnected · down 12s', words(p)); }
  { const p = makePage();
    p.freeze(); p.pass(600000); p.resume(); p.drop(); p.pass(2000); p.back(); p.answer(true);
    ok('the first close at a freeze\'s end still dates its row from the sleep', words(p)[0] === 'Reconnected · down 10 min', words(p)); }
  { const p = makePage();
    p.hide(); p.pass(1000); p.freeze(); p.pass(60000); p.resume(); p.drop(); p.pass(2500); p.back(); p.answer(false); // resumed still hidden; reconnected, held
    p.pass(3600000); p.freeze(); p.pass(600000); p.resume(); p.drop(); p.pass(2000); p.back(); p.answer(true); // an hour hidden and RUNNING, then a second freeze
    ok('a second freeze dates its row from ITS OWN start: 10 min, not «1 h» from the first hide', words(p)[0] === 'Reconnected · down 10 min' && p.v._connNotice?.state?.outMs === 602000, { words: words(p), outMs: p.v._connNotice?.state?.outMs }); }
  { const p = makePage();
    p.hide(); p.pass(3600000); p.freeze(); p.pass(600000); p.resume(); p.drop(); p.pass(2000); p.back(); p.answer(true);
    ok('…and a first one too: an hour hidden and running, then frozen 10 min, reads 10 min', words(p)[0] === 'Reconnected · down 10 min' && p.v._connNotice?.state?.outMs === 602000, { words: words(p), outMs: p.v._connNotice?.state?.outMs }); }
  { const lis = {}, doc = { visibilityState: 'visible', createElement: (x) => new El(x), addEventListener: (k, f) => { (lis[k] ||= []).push(f); } }, fire = (k) => { for (const f of lis[k] || []) f(); };
    let at = 1e12; const life = CN?.createPageLife?.({ doc, now: () => at });
    const two = [0, 1].map(() => { const list = new El('div'); list.isRoot = true; return { list, n: CN?.createConnectionNotice({ list: () => list, t, total: () => 0, now: () => at, clock: (x) => 'T' + x, doc, life, onPaint() {} }) }; });
    fire('freeze'); at += 600000; fire('resume');
    for (const v of two) v.n?.down(); at += 2000; for (const v of two) v.n?.up(); for (const v of two) v.n?.answered?.(true);
    ok('every view on the page dates the same close from the sleep: one view\'s reconnect spends it for the NEXT drop, not for its neighbours', verdictOf(two.every((v) => v.list.children[0]?.textContent === 'Reconnected · down 10 min')), two.map((v) => v.list.children[0]?.textContent)); }

  console.log('⑬ the page\'s own lifecycle');
  { const lis = {}, doc = { visibilityState: 'visible', addEventListener: (k, f) => { (lis[k] ||= []).push(f); } }, fire = (k) => { for (const f of lis[k] || []) f(); };
    let at = 1000, woke = 0; const L = CN?.createPageLife?.({ doc, now: () => at });
    L?.onWake(() => { woke++; });
    ok('awake at the start', L?.asleep?.() === false);
    doc.visibilityState = 'hidden'; fire('visibilitychange'); at += 1000; fire('freeze'); at += 1000; fire('resume');
    ok('frozen then resumed but still hidden: still asleep, no wake', L?.asleep?.() === true && woke === 0, woke);
    at += 1000; doc.visibilityState = 'visible'; fire('visibilitychange');
    ok('visible: the one wake', L?.asleep?.() === false && woke === 1, woke);
    ok('an outage heard after it dates from the freeze\'s own start (hidden and running before it)', L?.outageFrom?.() === 2000, L?.outageFrom?.());
    doc.visibilityState = 'hidden'; fire('visibilitychange'); at += 7000;
    ok('a hidden page\'s code runs: its close is on time', L?.outageFrom?.() === at, L?.outageFrom?.());
    fire('freeze'); const frozeAt = at; at += 5000;
    ok('a frozen page\'s is not: from the freeze', L?.outageFrom?.() === frozeAt, L?.outageFrom?.());
    at += 1000; fire('resume');
    ok('…nor a resumed one still hidden: the close it hears now is as late', L?.outageFrom?.() === frozeAt, L?.outageFrom?.()); }

  console.log('⑬ the re-attach\'s answer (the tree\'s own lines)');
  const answerSrc = /const missedFrames = [^\n]*\n\s*if \(missedFrames[^\n]*\n\s*else this\._connNotice\?\.answered\(missedFrames\);/.exec(cvSrc)?.[0];
  const owedSrc = /if \(this\._connNoticeOwed\) \{[^\n]*\}/.exec(cvSrc)?.[0];
  ok('the tree has the lines this leg drives', !!answerSrc && !!owedSrc);
  const answerOf = (attachFrame, msg, epochChanged, pending) => {
    const p = makePage(); p.freeze(); p.pass(5000); p.resume(); p.drop(); p.pass(2000); p.back();
    p.v._resetPending = pending ? {} : null;
    if (answerSrc) new Function('attachFrame', 'msg', 'epochChanged', answerSrc).call(p.v, attachFrame, msg, epochChanged);
    return p;
  };
  const asked = { sinceSeq: 40, sinceEpoch: 'e' }, notAsked = {};
  ok('asked by seq, the ring held every frame ⇒ silence', rows(answerOf(asked, { slab: 'held', replay: [] }, false).v).length === 0);
  ok('…with frames to replay ⇒ silence: nothing was missed, they arrive', rows(answerOf(asked, { slab: 'held', replay: [{}] }, false).v).length === 0);
  ok('asked by seq, the ring could not (a slab came back) ⇒ one row', rows(answerOf(asked, { messages: [] }, false).v).length === 1);
  ok('asked nothing (born by create, or poisoned: no position to have fallen behind) ⇒ silence', rows(answerOf(notAsked, { messages: [] }, false).v).length === 0);
  { const p = answerOf(asked, { messages: [] }, true);
    ok('a miss on the rebuild road waits for the rebuild: its sweep would take the row', rows(p.v).length === 0 && p.v._connNoticeOwed === true, p.v._connNoticeOwed);
    if (owedSrc) new Function(owedSrc).call(p.v);
    ok('…and the rebuild pays it, once', rows(p.v).length === 1 && p.v._connNoticeOwed === false && p.n() === 1, p.n()); }
  ok('the rebuild pays AFTER its slab and drain', verdictOf(/this\._drainResetQueue\(held, msg\);\s*\n\s*if \(this\._connNoticeOwed\)/.test(cvSrc)));
  ok('the view stands its window down when it dies', verdictOf(/this\._disposed = true;\s*\n\s*this\._connNotice\?\.dispose\(\);/.test(cvSrc)));
  ok('the notice reads no socket: the re-attach road tells it, the road itself sends the same frame', !!CN && !/\.send\(|sinceSeq/.test(read('src/lib/connection-notice.js'))); // !!CN: an older tree has no such file, and a RED run reads to its last row
}

console.log('⑭ one rule, one measurement');
{
  const KA = require(path.join(REPO, 'src/ws-keepalive.js'));
  const code = (src) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1');
  const hb = code(read('src/server/ws-heartbeat.js')), ka = code(read('src/ws-keepalive.js'));
  ok('the keepalive owns the measurement', typeof KA.drainMark === 'function');
  ok('the heartbeat reads the keepalive\'s verdict over it', gateOf(/require\('\.\.\/ws-keepalive'\)/.test(hb)) && gateOf(/drainVerdict\(client\._hbEpisode/.test(hb)) && verdictOf(/const heard = livenessVerdict\(round\)/.test(ka)));
  ok('the stream bridges read the rule alone: their own high-water stops their producer, so they never read `losing`', verdictOf(/const heard = livenessVerdict\(\{ pong: false, inbound,/.test(ka)));
  ok('…and keeps no rule or measurement of its own', !/function drainMark/.test(hb) && !/\.queued > 0/.test(hb) && !/writeQueueSize/.test(hb));
  const kaOutsideMark = ka.replace(/function drainMark[\s\S]*?\n\}\n/, '');
  ok('the keepalive reads no second measurement', !/bytesWritten|writableLength|bufferedAmount/.test(kaOutsideMark), (kaOutsideMark.match(/bytesWritten|writableLength|bufferedAmount/g) || []).length);
  // armKeepalive over the one socket shape it reads, on fake rounds
  const armed = () => { let tick = null, at = 0; const s = { pings: 0, terminated: 0, drops: [] };
    const ws = { readyState: 1, on() {}, off() {}, ping() { s.pings++; }, terminate() { s.terminated++; }, _socket: { _bytesDispatched: 0, _handle: { writeQueueSize: 0 } } };
    KA.armKeepalive(ws, { pingMs: 20000, now: () => at, onDrop: (d) => s.drops.push(d.reason), gauge: null, setIntervalFn: (f) => { tick = f; return 1; }, clearIntervalFn: () => {} });
    return { ws, s, round() { at += 20000; tick(); }, queue(n) { ws._socket._bytesDispatched += n; ws._socket._handle.writeQueueSize += n; }, take(n) { ws._socket._handle.writeQueueSize -= n; } }; };
  { const a = armed(); a.queue(12582912); a.round();
    for (let i = 0; i < 8; i++) { a.take(800000); a.round(); }
    ok('inside ONE frame the keepalive now sees the bytes move: spared for as long as they do', a.s.terminated === 0, a.s.drops); }
  { const a = armed(); a.queue(12582912); a.round(); a.round();
    ok('a frame that does not move is cut on time', a.s.terminated === 1 && verdictOf(/nothing acknowledged/.test(a.s.drops[0] || '')), a.s.drops); }
  { const a = armed(); a.round(); a.ws._socket._bytesDispatched += 200; a.round();
    ok('a trickle swallowed by a kernel with room is no drain: a ghost is cut on time', a.s.terminated === 1, a.s.drops); }
}

// ⑮ B-8165 (the follow-up this lane parked): THE UNLOCK TOAST ANSWERS WHAT WAS MISSED, NOT THE SLEEP — «Browser suspended this page
// for {n}s — caught up now» fired on every freeze over 45 s (the 70 s and frozen+cut legs of the chrome suite) even when nothing had
// happened meanwhile. Now: the wake is always measured and the stores always re-asked; the toast only when frames reached the page
// after the wake beyond the count at the last tick before the gap (src/lib/page-wake.js; the frame count is src/lib/ws.js rxCount).
console.log('\n⑮ B-8165: the wake toast only when the page fell behind (frames it had missed), the measurement and the belt always');
{
  const PW = await import(new URL('../src/lib/page-wake.js', import.meta.url).href);
  const now = 10_000_000;
  ok('⑮ wakeKind: no gap ⇒ null; a 70 s gap ⇒ suspend; long tasks covering half the gap ⇒ main-thread-block (summed, the tasks of the gap\'s span only)',
    PW.wakeKind({ gap: 5000, now }) === null && PW.wakeKind({ gap: 45000, now }) === null && PW.wakeKind({ gap: 70000, longTasks: [], now }) === 'suspend'
    && PW.wakeKind({ gap: 70000, longTasks: [{ at: now - 1000, ms: 20000 }, { at: now - 2000, ms: 16000 }], now }) === 'main-thread-block'
    && PW.wakeKind({ gap: 70000, longTasks: [{ at: now - 200000, ms: 60000 }], now }) === 'suspend');
  ok('⑮ fellBehind: frames after the wake beyond the count before the gap ⇒ true; none ⇒ false (an idle hub answers a resync with nothing)',
    PW.fellBehind({ framesBefore: 41, framesAfter: 44 }) === true && PW.fellBehind({ framesBefore: 41, framesAfter: 41 }) === false && PW.fellBehind({}) === false);
  const cj = read('src/client.js'), wsj = read('src/lib/ws.js');
  const tickOf = (src) => { const a = src.indexOf('  let lastTick = Date.now();'), b = src.indexOf("window.addEventListener('DOMContentLoaded'", a); return a > 0 && b > a ? src.slice(a, b) : ''; };
  const judge = (tick, ws) => ({
    counted: /this\.rxCount = \(this\.rxCount \|\| 0\) \+ 1;/.test(ws),
    before: /document\.addEventListener\('freeze', \(\) => \{ framesAtFreeze = framesNow\(\); \}, \{ capture: true \}\);/.test(tick) && /const framesBefore = framesAtFreeze != null \? framesAtFreeze : framesNow\(\);/.test(tick),
    belt: /if \(verdict\) \{[\s\S]{0,500}getStateSync\(\)\?\._stateHandler\?\.\(true\);/.test(tick),
    measured: /track\('event', `page-\$\{verdict === 'suspend' \? 'suspend' : 'block'\}-wake`/.test(tick),
    gated: /if \(document\.visibilityState !== 'visible'\) return;\s*if \(fellBehind\(\{ framesBefore, framesAfter: framesNow\(\) \}\)\) \{ try \{ showToast\(t\('Browser suspended this page for \{n\}s — caught up now'/.test(tick) && (tick.match(/showToast\(/g) || []).length === 1,
    settle: /\}, CATCH_UP_SETTLE_MS\);/.test(tick),
  });
  const live = judge(tickOf(cj), wsj);
  ok('⑮ WIRING: ws.js counts every handled frame; the count before the gap is the freeze\'s (else the wake\'s own); the wake measured and the belt run at once; the ONE toast waits for the settle, a visible page and fellBehind', verdictOf(Object.values(live).every(Boolean)), live);
  // the tick's own text over a stub world: a freeze (the browser's `freeze` event), a 70 s gap, the frames after the wake; a page
  // only throttled (no freeze, frames handled live); a page still hidden at the settle
  const drive = (tick, { after = 0, freeze = true, live = 0, visible = true } = {}) => {
    const evs = [], toasts = [], belts = []; let cb = null, timer = null, nowT = 1_000_000, rx = 40, onFreeze = null;
    const W = { app: { ws: { get rxCount() { return rx; } } } };
    const D = { addEventListener: (k, f) => { if (k === 'freeze') onFreeze = f; }, get visibilityState() { return visible ? 'visible' : 'hidden'; } };
    const fn = new Function('window', 'document', 'setInterval', 'setTimeout', 'Date', 'recentLongTasks', 'track', 'getStateSync', 'showToast', 't', 'wakeKind', 'fellBehind', 'WAKE_GAP_MS', 'CATCH_UP_SETTLE_MS', `{\n${tick.trimEnd().replace(/\}$/, '')}\n}`);
    fn(W, D, (f) => { cb = f; }, (f) => { timer = f; }, { now: () => nowT }, () => [], (k, n, d) => evs.push([k, n, d]), () => ({ _stateHandler: () => belts.push(1) }), (w) => toasts.push(w), (k, v) => k.replace('{n}', v.n), PW.wakeKind, PW.fellBehind, PW.WAKE_GAP_MS, PW.CATCH_UP_SETTLE_MS);
    nowT += 5000; cb();                         // an ordinary tick
    if (freeze && onFreeze) onFreeze(); else rx += live;   // frozen with 40 handled — or only throttled, handling frames live
    nowT += 70000; cb();                        // the wake after 70 s
    rx += after;                                // what reached the page after the wake (the held frames, the belt's replies)
    if (timer) timer();
    return { evs, toasts, belts };
  };
  const tick = tickOf(cj);
  const quiet = drive(tick), busy = drive(tick, { after: 3 }), throttled = drive(tick, { freeze: false, live: 9 }), hidden = drive(tick, { after: 3, visible: false });
  ok('⑮ the tick\'s own text: a 70 s freeze with NOTHING missed ⇒ the wake measured at once («70s», the release\'s event), the belt run, NO toast', quiet.toasts.length === 0 && quiet.belts.length === 1 && quiet.evs.length === 1 && quiet.evs[0][1] === 'page-suspend-wake' && quiet.evs[0][2] === '70s', JSON.stringify(quiet));
  ok('⑮ …the same freeze with three frames it had missed ⇒ the toast «Browser suspended this page for 70s — caught up now»', busy.toasts.length === 1 && verdictOf(/for 70s — caught up now/.test(busy.toasts[0])), JSON.stringify(busy));
  ok('⑮ …a page only THROTTLED (hidden: one timer a minute — no freeze) that handled nine frames live in the gap ⇒ NO toast; a page still hidden at the settle ⇒ NO toast', throttled.toasts.length === 0 && throttled.evs.length === 1 && hidden.toasts.length === 0, JSON.stringify({ throttled, hidden }));
  let base = ''; try { base = (await import('node:child_process')).execFileSync('git', ['show', 'b06f36e90:src/client.js'], { cwd: REPO, encoding: 'utf8', maxBuffer: 64 << 20 }); } catch { base = ''; }
  if (base) { const b = judge(tickOf(base), wsj); ok('⑮ RED CONTROL: the release b06f36e90\'s tick toasts on EVERY wake over 45 s (no count, no settle) — the legs above can go red', !b.before && !b.gated && verdictOf(/showToast\(t\('Browser suspended this page for \{n\}s — caught up now'/.test(tickOf(base))), b); }
  else console.log('  · SKIP: the release b06f36e90 is not in this clone');
}

// ⑯ row B-b025 (主开发 r15362): WHEN A PAGE'S CONNECTION ENDS THE HUB COUNTS HOW IT ENDED AND HOW LONG IT LIVED — one number under one of
// three names, no journal line, no verdict of the heartbeat changed. Many drops with one steady life = a proxy's time limit; scattered
// lives = phones asleep. The clock is injected; the socket is an emitter with the shape the heartbeat reads. Each law with its red copy.
console.log('\n⑯ how a page\'s connection ended, and how long it lived');
if (typeof HB.measurePageLife !== 'function') ok('⑯ measurePageLife is exported', false);   // an older tree: red by name, the rows above still read
else {
  const HB_FILE = 'src/server/ws-heartbeat.js', hbText = read(HB_FILE);
  // a red copy, in memory: the file's own text with one place changed (an anchor gone, or there twice, throws by name)
  const copy = (from, to, tag) => { const m = { exports: {} }; new Function('module', 'exports', 'require', anchored(hbText, from, to, tag))(m, m.exports, createRequire(path.join(REPO, HB_FILE))); return m.exports; };
  const LINE = "client.on('close', (code) => { try { metric(pageLivedName(code, client._hbCut === true), Math.max(0, now() - openedAt)); } catch {} });";
  const page = (M, clock, got) => { const ws = Object.assign(new EventEmitter(), { _isAlive: true, pings: 0, ping() { ws.pings++; }, terminate() { ws.emit('close', 1006, Buffer.alloc(0)); }, _socket: { remoteAddress: 'an address' } });
    M.measurePageLife(ws, { now: () => clock.t, metric: (...a) => got.push(a) }); return ws; };
  // a connection that opens, lives `ms` and is closed with `code`: every record made of it
  const lives = (M, code, ms = 60000) => { const clock = { t: 5e6 }, got = [], ws = page(M, clock, got); clock.t += ms; ws.emit('close', code, Buffer.alloc(0)); return got; };
  // …and one the heartbeat ends: no pong for two healthy rounds (the 1 s pulse beating all round), its terminate closing it with 1006
  const beaten = (M) => { const clock = { t: 5e6 }, got = [], logs = [], ws = page(M, clock, got), clients = new Set([ws]); ws.on('close', () => clients.delete(ws));
    const hb = M.createWsHeartbeat({ clients }, { now: () => clock.t, log: { warn: (l) => logs.push(l) }, metric() { } }), rounds = [];
    for (let r = 0; r < 3; r++) { for (let i = 0; i < 30; i++) { clock.t += 1000; hb.pulse(); } rounds.push(hb.tick().terminated); }
    return { got, rounds, logs: logs.length, pings: ws.pings }; };
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const d = lives(HB, 1006), dRed = lives(copy(LINE, "client.on('close', () => { });", 'no-count'), 1006);
  ok('⑯ open for 60 s, ended with no close frame (1006) ⇒ exactly one record: page-lived-dropped-ms, 60000', same(d, [['page-lived-dropped-ms', 60000]]), d);
  ok('⑯ RED: a copy that does not count it records nothing', dRed.length === 0, dRed);
  const left = [1000, 1001, 1005].map((c) => lives(HB, c, 90000)), byCode = copy('code === 1000 || code === 1001 || code === 1005 ?', 'false ?', 'code-ignored');
  ok('⑯ the page said it was going (1000, 1001) or closed with no code (1005) ⇒ page-lived-left-ms', left.every((g) => same(g, [['page-lived-left-ms', 90000]])), left);
  ok('⑯ RED: a copy that ignores the code counts them as dropped', [1000, 1001, 1005].every((c) => same(lives(byCode, c, 90000), [['page-lived-dropped-ms', 90000]])));
  ok('⑯ any other code (a fault: 1009, 1011) is no page leaving ⇒ dropped', [1009, 1011].every((c) => same(lives(HB, c), [['page-lived-dropped-ms', 60000]])));
  const cut = beaten(HB), cutRed = beaten(copy('          client._hbCut = true; // read at its close alone (measurePageLife)\n', '', 'no-mark'));
  ok('⑯ a socket the heartbeat ends is counted as CUT, never as dropped (its close code is 1006 too): two rounds, 60000', same(cut.got, [['page-lived-cut-ms', 60000]]), cut);
  ok('⑯ RED: a copy without the mark counts it as dropped', same(cutRed.got, [['page-lived-dropped-ms', 60000]]), cutRed);
  ok('⑯ the heartbeat judges as it did: one ping, ended at its second round, one journal line — and a copy without the mark the same', same([cut.rounds, cut.pings, cut.logs], [[0, 1, 0], 1, 1]) && same([cutRed.rounds, cutRed.pings, cutRed.logs], [cut.rounds, cut.pings, cut.logs]), { cut, cutRed });
  // a name and a number, nothing else — read on the record itself
  const NAMES = Object.values(HB.PAGE_LIVED), bare = (recs) => recs.length > 0 && recs.every((r) => r.length === 2 && NAMES.includes(r[0]) && Number.isInteger(r[1]) && r[1] >= 0);
  const told = lives(copy('Math.max(0, now() - openedAt))', 'Math.max(0, now() - openedAt), client._socket.remoteAddress)', 'address-told'), 1006);
  ok('⑯ the record holds a name of the three and a number, nothing else', bare([...d, ...left.flat(), ...cut.got]) && NAMES.length === 3);
  ok('⑯ RED: a copy that adds the socket\'s address is caught', !bare(told) && told.length === 1, told);
  { const clock = { t: 5e6 }, got = [], ws = page(HB, clock, got); clock.t -= 3000; ws.emit('close', 1006); ok('⑯ a wall clock set back while it was open ⇒ 0, never a negative life', same(got, [['page-lived-dropped-ms', 0]]), got); }
  // the teardown is a later listener of the same close: an error thrown by the count would end the round before it
  const teardown = (M) => { const ws = new EventEmitter(); let tore = false; M.measurePageLife(ws, { metric() { throw new Error('no ledger'); } }); ws.on('close', () => { tore = true; }); try { ws.emit('close', 1006); } catch { /* the red copy's */ } return tore; };
  ok('⑯ a ledger that throws never keeps the socket\'s own teardown from running', teardown(HB));
  ok('⑯ RED: a copy that lets it throw: the teardown never runs', !teardown(copy(LINE, "client.on('close', (code) => { metric(pageLivedName(code, client._hbCut === true), Math.max(0, now() - openedAt)); });", 'no-catch')));
  // the wiring: the page's connection handler measures its socket, once; the default sink is the server's metric hook; nothing is said in the journal
  const wsh = read('src/ws-handler.js'), CALL = '    measurePageLife(ws);', at = wsh.indexOf("  wss.on('connection', (ws, req) => {"), wired = (s) => s.split(CALL).length === 2 && s.indexOf(CALL) > at && s.indexOf(CALL) < s.indexOf('const attachedSessions = new Set();', at);
  const fn = (hbText.split('function measurePageLife')[1] || '').split('\n}\n')[0];
  ok('⑯ WIRING: the connection handler measures each page\'s socket, once, before anything is attached', at > 0 && wired(wsh));
  ok('⑯ RED: the handler\'s text without the line is caught', !wired(wsh.replace(CALL, '')));
  ok('⑯ …into the server\'s metric hook, and says nothing in the journal', gateOf(/metric = \(name, value\) => global\.__vsMetric\?\.\(name, value\)/.test(fn)) && !/\blog\b|console\./.test(fn));
}

console.log(fail ? `\nFAILED: ${fail} failed, ${pass} passed` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
