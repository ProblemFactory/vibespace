#!/usr/bin/env node
// LETTERS MORE ON AN OPEN CARD (row B-f955, unit one, 主开发 r18790 / r18792, lane card-door-in-chat; src/letters.js). An answer that grows was sent as an edit with the whole text so far, a hundred times
// a second, and each was kept in the ring. Now a page gets the letters that are new, joined, and the card stands whole on the hub at each moment. FAST: the REAL managers of Codex and ACP, the REAL sender
// (src/server/session-broadcast.js) over stand-in sockets, and the REAL page (src/lib/chat-view.js) over a stand-in list; a clock of this file's own, so nothing waits.
//   ① THE RULE of the page: what it has, what is new, what is missing
//   ② A CODEX ANSWER: the page has the text at each moment; what goes over the wire no longer grows with the square of the answer; the ring keeps the beginning and the end alone. Thinking too. RED: the manager as it was
//   ③ AN ANSWER OF OPENCODE OR ANTIGRAVITY (one manager, src/acp-message-manager.js) goes the same road, and a turn that ends says the whole text with the end. RED each
//   ④ A SLOW PAGE gets nothing while its socket is full, then all in one; not for longer than two seconds; one that takes nothing at all is cut like by any other frame. RED each
//   ⑤ A PAGE THAT COMES (a new list, a resume by number, one that asks) gets the open card whole. RED: what it had is taken for known
//   ⑥ AN OLDER PAGE, the release's own code: the whole text, joined; over a list it drew anew a newer text is laid, an older one never. RED: a text without a number, a text with the last frame's
//   ⑦ THE PAGE: letters, twice the same, some missing, an older one over a newer list, a card that ended; RED each
//   ⑧ ANY ORDER: 200 answers with pages that come, stall and hold at any moment: at each moment a page has the beginning of the text, before the end the whole of it, and no letter is ever taken away
//   ⑨ A LIST THAT IS DRAWN ANEW on the hub is another list: what is due of the one before goes out first. RED: it does not
//   ⑪ A HELPER's VIEW: its cards beside the conversation's own, never in its ring
//   ⑫ THE LINE OVER THE BOX says «responding» with the first letters of a Codex answer, once, and «thinking...» with those of its thinking (主开发 r19223). RED: with the finished text alone
//   ⑩ THE HUB STARTS AGAIN IN THE MIDDLE OF AN ANSWER (what was written by then is read back, and the program writes on): the letters go on in their card, and so does its end. RED each: a second card, with the whole text again (Codex), or with the rest of it (ACP)
// Run: node scripts/test-letters.mjs (needs `npm run build` once: the page's build stamp)
import { anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url), REPO = path.resolve(new URL('..', import.meta.url).pathname), J = JSON.stringify;
const { ok, report } = checker();
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
if (!fs.existsSync(path.join(REPO, 'src/lib/build-version.js'))) { console.error('src/lib/build-version.js is missing: run `npm run build` first'); process.exit(1); }

// ── the clock: what is due runs when the leg says so ──
let clock = 1e6, due = [];
const later = globalThis.setTimeout, realNow = Date.now;
const mine = { on() { globalThis.setTimeout = (fn, ms = 0) => { const t = { fn, at: clock + ms, unref() { return t; } }; due.push(t); return t; }; globalThis.clearTimeout = (t) => { due = due.filter((x) => x !== t); }; Date.now = () => clock; } };
const pass = (ms) => { for (const end = clock + ms; ;) { const t = due.filter((x) => x.at <= end).sort((a, b) => a.at - b.at)[0]; if (!t) { clock = end; return; } due = due.filter((x) => x !== t); clock = Math.max(clock, t.at); t.fn(); } };
globalThis.requestAnimationFrame = (fn) => { fn(); return 0; };
const { ChatView } = await import(path.join(REPO, 'src/lib/chat-view.js'));
mine.on();

const L = require('../src/letters.js'), Codex = require('../src/codex-message-manager.js'), Acp = require('../src/acp-message-manager.js'), SB = require('../src/server/session-broadcast.js');
const CODEX = Codex.CodexMessageManager || Codex, ACP = Acp.AcpMessageManager || Acp, M = mutantCopies('letters', REPO);
const BROADCAST = 'src/server/session-broadcast.js', VIEW = 'src/lib/chat-view.js', PIECES = Array.from({ length: 240 }, (_, i) => ['The ', 'lamp ', 'on ', 'the ', 'north ', 'pier ', 'is ', 'out. '][i % 8]), WHOLE = PIECES.join('');

/** a conversation of one manager, its sender and its pages */
function world({ Manager = CODEX, sb = SB } = {}) {
  const w = { session: { clients: new Map(), _normEpoch: 7 }, sent: 0 }, say = sb.createSessionBroadcast({ event() { }, log: { warn() { } } }).broadcastToSession;
  w.mm = new Manager('s1'); w.mm.onOp((op) => say(w.session, 's1', { type: 'msg', sessionId: 's1', ...op }));
  /** a page's socket: `caps`; `full` = how much of what it was sent still waits in it */
  w.page = (caps = ['op-seq', 'letters']) => { const p = { readyState: 1, bufferedAmount: 0, got: [], bytes: 0, text: '', letters: 0, send(t) { p.bytes += t.length; const m = JSON.parse(t); p.got.push(m); p.see(m); },
    see(m) { const b = (m.message && m.message.content && m.message.content[0]) || (m.fields && m.fields.content && m.fields.content[0]); if (b && typeof b.text === 'string') p.text = b.text; if (m.op === 'letters') { p.letters++; const r = L.lettersOnto(p.text, m.at, m.text); if (r.ask) p.asks = (p.asks || 0) + 1; if (r.text) p.text = r.text; } } };
    w.session.clients.set(p, { caps }); return p; };
  w.attach = (p) => { w.session.clients.set(p, { caps: w.session.clients.get(p) ? w.session.clients.get(p).caps : ['op-seq', 'letters'] }); sb.armResume(w.session, p); };
  w.ring = () => sb.opRingOf(w.session); w.sb = sb; return w;
}
const ev = (payload) => ({ timestamp: '2026-01-02T03:04:05.000Z', type: 'event_msg', payload });
const piece = (delta, id = 'msg_a') => ev({ type: 'agent_message_delta', item_id: id, delta }), thought = (delta) => ev({ type: 'agent_reasoning_delta', item_id: 'rs_a', delta });
const end = (text, id = 'msg_a') => ({ timestamp: '2026-01-02T03:04:06.000Z', type: 'response_item', payload: { type: 'message', role: 'assistant', content: [{ type: 'output_text', text }], item_id: id } });
const chunk = (text, kind = 'agent_message_chunk') => ({ type: 'acp', kind: 'update', sessionId: 'a1', update: { sessionUpdate: kind, messageId: 'a1:1', content: { type: 'text', text } } });
const promptEnd = { type: 'acp', kind: 'prompt_end', promptId: 'p1-4242', stopReason: 'end_turn', error: null };
const feed = (w, recs, ms = 10) => { for (const r of recs) { w.mm.processLive(r); pass(ms); } };

console.log('① THE RULE');
{
  const R = L.lettersOnto, rows = [[['', 0, 'ab'], { text: 'ab' }], [['ab', 2, 'cd'], { text: 'abcd' }], [['abcd', 2, 'cd'], { same: true }], [['abcd', 0, 'ab'], { same: true }], [['abc', 2, 'cde'], { text: 'abcde' }], [['ab', 3, 'd'], { ask: true }], [['ab', 0, 'abcd'], { text: 'abcd' }], [['ab', -1, 'x'], { same: true }], [['ab', 1.5, 'x'], { same: true }], [['ab', null, 'x'], { same: true }], [[undefined, 0, 'a'], { text: 'a' }]];
  const bad = rows.filter(([a, want]) => J(R(...a)) !== J(want)).map(([a]) => [a, R(...a)]);
  ok(!bad.length, 'behind its own text: put there; ones it has: nothing; some of both: the new ones; some missing before them: asked for; the whole text: taken; no number: nothing', bad);
}

console.log('② A CODEX ANSWER');
{
  const w = world(), p = w.page(), gaps = []; for (const x of PIECES) { w.mm.processLive(piece(x)); pass(10); gaps.push(w.mm.messages[0].content[0].text.length - p.text.length); }
  const open = p.text, before = [p.got.length, p.bytes, w.ring().seq]; pass(100); const all = p.text; w.mm.processLive(end(WHOLE)); const last = p.got.at(-1);
  ok(all === WHOLE && w.mm.messages[0].content[0].text === WHOLE && Math.max(...gaps) <= 60 && p.letters >= 20 && p.letters <= 26, 'the page has the text as it is written, a tenth of a second behind at most, in some ten frames a second instead of a hundred', { open: open.length, frames: p.letters, gap: Math.max(...gaps) });
  ok(before[1] < 6000 && WHOLE.length > 1000, 'what went over the wire is the text and its envelopes, whatever its length', { bytes: before[1], text: WHOLE.length });
  ok(before[2] === 1 && w.ring().seq === 2 && last.op === 'edit' && last.seq === 2 && last.fields.content[0].text === WHOLE && last.fields.status === 'complete' && p.got.filter((m) => m.op === 'letters').every((m) => !('seq' in m)), 'the ring has the card\'s beginning and its end, which is the whole of it, numbered; the letters between bear no number', { seq: w.ring().seq, last: last.op });
  const t = world(), tp = t.page(); feed(t, PIECES.slice(0, 60).map(thought)); pass(100); ok(tp.text === PIECES.slice(0, 60).join('') && tp.letters > 3 && t.mm.messages[0].content[0].type === 'thinking', 'its thinking goes the same way', { text: tp.text.length, frames: tp.letters });
  const Old = M.load('src/message-window.js', anchored(read('src/message-window.js'), 'fields: { content: card.content }, grown: true }', 'fields: { content: card.content } }', 'the grown RED'), 'not-grown');
  const cm = M.load('src/codex-message-manager.js', anchored(read('src/codex-message-manager.js'), "require('./message-window.js')", `require(${J(M.files.at(-1))})`, 'the window RED'), 'not-grown'), r = world({ Manager: cm.CodexMessageManager || cm }), rp = r.page(); feed(r, PIECES.map((x) => piece(x)));
  ok(!!Old && rp.bytes > 25 * before[1] && r.ring().seq === PIECES.length && rp.letters === 0, 'RED: the whole text with each piece, and each of them in the ring', { bytes: rp.bytes, seq: r.ring().seq });
}

console.log('③ AN ACP ANSWER');
{
  const w = world({ Manager: ACP }), p = w.page(); feed(w, PIECES.slice(0, 80).map((x) => chunk(x))); const mid = p.text.length; w.mm.processLive(chunk('more')); w.mm.processLive(promptEnd); const text = PIECES.slice(0, 80).join('') + 'more', last = p.got.filter((m) => m.op === 'edit').at(-1);
  ok(mid > 200 && p.letters > 4 && p.text === text && last.fields.status === 'complete' && last.fields.content[0].text === text && last.seq > 0, 'the same road; its end is a status alone at the manager, and goes out with the whole text, also the letters that nobody had been sent yet', { mid, frames: p.letters, last });
  const quiet = p.got.length; pass(5000); ok(p.got.length === quiet, 'and nothing goes out behind the end', p.got.slice(quiet));
  const am = M.load('src/acp-message-manager.js', anchored(read('src/acp-message-manager.js'), 'if (existing) { this._piece = existingId; this._grow(existing, kind, text, emit); return; }', "if (existing) { existing.content = [{ type: kind, text: existing.content[0].text + text }]; if (emit) this._emit({ op: 'edit', id: existing.id, fields: { content: existing.content } }); return; }", 'the ACP RED'), 'acp-as-it-was'), r = world({ Manager: am.AcpMessageManager || am }), rp = r.page(); feed(r, PIECES.slice(0, 80).map((x) => chunk(x)));
  const bare = M.load(BROADCAST, anchored(read(BROADCAST), 'if (was && !f.content) msg = ', 'if (false) msg = ', 'the end RED'), 'end-without-text'), b = world({ Manager: ACP, sb: bare }), bp = b.page(); feed(b, PIECES.slice(0, 80).map((x) => chunk(x))); b.mm.processLive(chunk('more')); b.mm.processLive(promptEnd); pass(5000);
  ok(rp.bytes > 5 * p.bytes && rp.letters === 0 && bp.text !== text, 'RED each: the manager as it was sends the square; an end that is the status alone leaves the page without the last letters, for good', { before: rp.bytes, now: p.bytes, cut: text.length - bp.text.length });
}

console.log('④ A SLOW PAGE');
const slow = (sb) => { const w = world({ sb }), p = w.page(), q = w.page(); feed(w, PIECES.slice(0, 40).map((x) => piece(x))); const n0 = p.got.length; p.bufferedAmount = 64 * 1024; feed(w, PIECES.slice(40, 140).map((x) => piece(x))); const stalled = p.got.length - n0, other = q.text.length; p.bufferedAmount = 0; pass(100); const once = p.got.length - n0 - stalled;
  p.bufferedAmount = 64 * 1024; const n1 = p.got.length, at = clock; feed(w, PIECES.slice(140).map((x) => piece(x)), 40); const forced = p.got.length - n1; return { stalled, once, whole: p.text, other, forced, took: clock - at }; };
{
  const s = slow(SB), text = PIECES.join('');
  ok(s.stalled === 0 && s.once === 1 && s.other > 540 && text.startsWith(s.whole), 'while its socket holds what it was sent it gets nothing, and another page is not held up; then everything that came meanwhile, in one frame', { ...s, whole: s.whole.length });
  ok(s.forced >= 1 && s.forced <= 2, 'a socket that something else keeps full gets the letters all the same, every two seconds', { forced: s.forced, took: s.took });
  const r = slow(M.load(BROADCAST, anchored(read(BROADCAST), 'if (Number(client.bufferedAmount) > ROOM_BYTES && entry && !last) {', 'if (false) {', 'the room RED'), 'not-asked'));
  ok(r.stalled > 5, 'RED: not asked: frame after frame into a socket that takes none', { stalled: r.stalled });
  // a socket past the limit (4 MB) that takes nothing: told once that it is cut, then nothing till it attaches again, and it has the card whole then
  const wedged = (sb, caps) => { const w = world({ sb }), p = w.page(caps); w.attach(p); feed(w, PIECES.slice(0, 20).map((x) => piece(x))); pass(100); p.bufferedAmount = 5 * 1024 * 1024; const n0 = p.got.length; feed(w, PIECES.slice(20, 80).map((x) => piece(x)), 100); const got = p.got.slice(n0).map((m) => m.type + (m.op ? ' ' + m.op : '')), at = (p.got.find((m) => m.type === 'lagged') || {}).seq; p.bufferedAmount = 0; w.attach(p); pass(200); return { got, at, whole: p.text === w.mm.messages[0].content[0].text }; };
  const cut = [['op-seq', 'letters'], ['op-seq']].map((caps) => wedged(SB, caps)), uncut = wedged(M.load(BROADCAST, anchored(read(BROADCAST), 'if (!late.length || (open.cut && open.cut(client, entry))) continue;', 'if (!late.length) continue;', 'the cut RED'), 'never-cut'), ['op-seq']);
  ok(cut.every((c) => J(c) === J({ got: ['lagged'], at: 1, whole: true })) && uncut.got.length >= 2 && uncut.got.every((x) => x === 'msg edit'), 'a page that takes nothing at all, one that knows the frame and an older one: cut once, by name, and whole when it is back. RED: the whole text again and again into a socket that is full', { cut, uncut: uncut.got.length });
}

console.log('⑤ A PAGE THAT COMES');
{
  const w = world(), p = w.page(); feed(w, PIECES.slice(0, 50).map((x) => piece(x))); pass(200);
  const cut = p.text.slice(0, 30), n9 = p.got.length; p.text = cut; w.attach(p); pass(100); ok(p.text === w.mm.messages[0].content[0].text && p.got.length === n9 + 1 && p.got.at(-1).at === 0, 'a page that attaches again on its socket gets the card whole, once, though nothing new is written and it was sent all of it before', p.got.slice(n9).map((m) => [m.op, m.at]));
  const late = w.page(); late.see({ message: { content: [{ text: w.mm.messages[0].content[0].text.slice(0, 40) }] } }); w.attach(late); const n0 = p.got.length; pass(100); const first = late.got.find((m) => m.op === 'letters');
  ok(late.text === w.mm.messages[0].content[0].text && first.at === 0 && p.got.length - n0 <= 1, 'one that has just its first letters gets the card whole, behind its list, though nothing new is written; the others get nothing twice', { at: first && first.at, late: late.text.length });
  p.text = p.text.slice(0, 20); w.mm.processLive(piece('and ')); pass(100); const asked = p.asks; w.sb.lettersAgain(w.session, p); pass(100);
  ok(asked === 1 && p.text === w.mm.messages[0].content[0].text, 'one that lost some asks, and has it whole with the next frame', { asked, text: p.text.length });
  const over = world(), op = over.page(); feed(over, PIECES.slice(0, 20).map((x) => piece(x))); over.mm.processLive(end(PIECES.slice(0, 20).join(''))); const n1 = op.got.length; over.sb.lettersAgain(over.session, op); pass(1000); ok(op.got.length === n1, 'one that asks where no card is open gets nothing', op.got.slice(n1));
  // its thinking and its text grow at once, and it lost some of both: one ask brings both
  const two = world(), tp = two.page(), half = (id) => tp.got.filter((m) => m.id === id && m.op === 'letters').at(-1); for (const x of PIECES.slice(0, 20)) { two.mm.processLive(thought(x)); two.mm.processLive(piece(x)); pass(10); } pass(100); const n2 = tp.got.length; two.sb.lettersAgain(two.session, tp); pass(100);
  ok(two.mm.messages.length === 2 && tp.got.length === n2 + 2 && two.mm.messages.every((m) => half(m.id).at === 0 && half(m.id).text === m.content[0].text), 'one ask brings every card that is open, whole', tp.got.slice(n2).map((m) => [m.op, m.at]));
  // the ring as it is served to a page that comes back by number: the beginning alone, then the whole
  const back = SB.resumeFor(w.session, { sinceSeq: 0, sinceEpoch: 7 }); ok(back.held && back.replay.length === 1 && JSON.parse(back.replay[0]).op === 'create', 'the frames it missed by number are the card\'s beginning, not every step of it', back.replay && back.replay.length);
  const r = world({ sb: M.load(BROADCAST, anchored(read(BROADCAST), '  lettersAgain(session, ws);   // what this page has', '  // what this page has', 'the attach RED'), 'taken-for-known') }), rp = r.page(); feed(r, PIECES.slice(0, 50).map((x) => piece(x))); pass(100); rp.text = rp.text.slice(0, 30); r.attach(rp); pass(100);
  ok(rp.text.length === 30, 'RED: what it was sent before is taken for what it has: its card stands still', { text: rp.text.length });
}

// ── the page: the real view over a list of records; drawing is the text a card has ──
const mkView = (Proto) => {
  const sent = [], v = Object.create(Proto), seen = [];
  Object.assign(v, { sessionId: 's1', ws: { send(m) { sent.push(m); }, onGlobal() { }, offGlobal() { }, attachesInFlight: () => 0 }, app: {}, _normEpoch: 7, _seqEpoch: 7, _serverOpSeq: 0, _lastSeq: 0, _trace() { }, _messages: [], _elements: new Map(), _renderedMsgIds: new Set(), _messageList: { querySelectorAll: () => [] }, _noteRecordKind() { }, _noteEndedForkOf() { }, _clearedHere() { }, _liveInitModel() { }, _onMeta() { },
    _onCreateMessage(m) { if (v._renderedMsgIds.has(m.id)) return; v._renderedMsgIds.add(m.id); v._messages.push(structuredClone(m)); },
    _onEditMessage(id, fields) { const m = v._messages.find((x) => x.id === id); if (!m) return; Object.assign(m, structuredClone(fields)); seen.push(m.content[0].text.length); } });
  v.sent = sent; v.seen = seen; v.card = (id = 'c1') => v._messages.find((m) => m.id === id); return v;
};
const card = (text, status = 'streaming', id = 'c1') => ({ id, role: 'assistant', status, content: [{ type: 'text', text }] });
const create = (seq, text, id) => ({ type: 'msg', sessionId: 's1', op: 'create', seq, message: card(text, 'streaming', id) }), letters = (at, text, id = 'c1') => ({ type: 'msg', sessionId: 's1', op: 'letters', id, at, text });
const settle = (seq, text, id = 'c1') => ({ type: 'msg', sessionId: 's1', op: 'edit', seq, id, fields: { content: [{ type: 'text', text }], status: 'complete' } });
/** held while the list is drawn anew: `ops` came, then another answer with a newer list (its link was cut in between), then the held ones are laid over it */
const heldOver = (v, ops, slab, opSeq, id = 'c1') => { v._resetPending = { msg: {} }; v._resetQueue = []; for (const o of ops) v._onOp(o); const held = v._resetQueue; v._resetPending = null; v._resetQueue = null; v._messages = slab; v._renderedMsgIds = new Set(slab.map((m) => m.id)); v._drainResetQueue(held, { opSeq, normEpoch: 7 }); return v.card(id); };

console.log('⑥ AN OLDER PAGE');
{
  const src = read(VIEW), old = read('scripts/fixtures/page-release-463.txt').split('\n').slice(1).join('\n'), cut = (s, name) => { const i = s.indexOf(`\n  ${name}(`) + 1, j = s.indexOf('\n  }\n', i) + 5; return s.slice(i, j); };
  let page = src; for (const n of ['_onOp', '_holdResetOp', '_drainResetQueue']) { const was = cut(old, n), now = cut(src, n); if (was !== now) page = anchored(page, now, was, `the release's ${n}`); }
  const Release = (await import(pathToFileURL(M.write(VIEW, page, 'release-463')).href)).ChatView;
  const w = world(), p = w.page(['op-seq', 'history-on-show']), v = mkView(Release.prototype), n = world(), np = n.page(); feed(w, PIECES.map((x) => piece(x))); feed(n, PIECES.map((x) => piece(x))); const mid = p.got.filter((m) => m.op === 'edit'); w.mm.processLive(end(WHOLE)); for (const m of p.got) v._onOp(m);
  ok(p.letters === 0 && mid.length >= 20 && mid.length <= 26 && mid.every((m, i) => m.seq > 1 && m.seq < 2 && (!i || m.seq > mid[i - 1].seq)) && v._messages[0].content[0].text === WHOLE && v._messages[0].status === 'complete' && v._lastSeq === 2 && np.letters > 0, 'it is sent the whole text, ten times a second at most, and never the frame it does not know; its card is whole, and so is its number', { edits: mid.length, seq: v._lastSeq });
  // THE TRAP: a hub's frames that such a page held while it drew its list anew, laid over the list by its own rule. `heard` = what the sender sent it, `list` = what the hub's answer said in between
  const trap = (numbered, sb = SB) => {
    const x = world({ sb }), q = x.page(['op-seq']), text = () => x.mm.messages[0].content[0].text, list = () => ({ cards: structuredClone(x.mm.messages.filter((m) => m.role === 'assistant')), opSeq: sb.resumeFor(x.session, {}).opSeq }), over = (frames, l) => heldOver(mkView(Release.prototype), frames.map(numbered), l.cards.map((m) => ({ ...m, id: m.id })), l.opSeq, x.mm.messages[0].id);
    feed(x, PIECES.slice(0, 30).map((y) => piece(y))); pass(100); const first = list(), n0 = q.got.length; feed(x, PIECES.slice(30, 60).map((y) => piece(y))); pass(100); const newer = q.got.slice(n0), then = list(), whole = text(); feed(x, PIECES.slice(60, 70).map((y) => piece(y))); const all = text(); x.mm.processLive(end(all)); const done = list();
    return { newer: over(newer, first).content[0].text === whole, older: over(newer.slice(0, -1), then).content[0].text === whole, ended: over([...newer, q.got.at(-1)], done).content[0].text === all, back: SB.resumeFor(x.session, { sinceSeq: then.opSeq, sinceEpoch: 7 }) };
  };
  const plain = trap((m) => m, M.load(BROADCAST, anchored(read(BROADCAST), 'includes(LETTERS_CAP) ? r : { ...r, opSeq: stepOf(session) };', 'includes(LETTERS_CAP) ? r : r;', 'the list RED'), 'list-by-the-ring')), good = trap((m) => m), bare = trap(({ seq, ...m }) => (m.fields.status ? { ...m, seq } : m)), last = trap((m) => ({ ...m, seq: Math.floor(m.seq) }));
  ok(good.newer && good.older && good.ended && good.back.held && good.back.replay.length === 1, 'texts that came behind the list it was given are laid over it; those of before a newer list are left out, whether the card still grows or has ended; the number it names at its next attach is read as the frame below it', good);
  ok(good.older && !plain.older && plain.newer, 'RED: a list that names the number of the last frame alone has an older text laid over it, and the card gets shorter', plain);
  ok(!bare.ended && !last.newer, 'RED: a text without a number stands over the card that has ended, cut; one with the number of the last frame is left out though it is newer than the list, and the page stands still', { bare: [bare.newer, bare.older, bare.ended], last: [last.newer, last.older, last.ended] });
  // two cards that grow in the same tenth of a second (its thinking and its text, or two answers side by side): each text has its number, in their order
  const pair = (sb) => { const x = world({ sb }), q = x.page(['op-seq']), two = (n, to) => { for (let i = n; i < to; i++) { x.mm.processLive(thought(PIECES[i])); x.mm.processLive(piece(PIECES[i])); pass(10); } pass(100); }; two(0, 20); const l = { cards: structuredClone(x.mm.messages), opSeq: sb.resumeFor(x.session, {}).opSeq }, n0 = q.got.length; two(20, 40);
    const v = mkView(Release.prototype); heldOver(v, q.got.slice(n0), l.cards, l.opSeq, l.cards[0].id); const seqs = q.got.slice(n0).map((m) => m.seq); return { has: v._messages.map((m) => m.content[0].text.length), hub: x.mm.messages.map((m) => m.content[0].text.length), up: seqs.every((s, i) => !i || s > seqs[i - 1]), n: seqs.length }; };
  const p2 = pair(SB), r2 = pair(M.load(BROADCAST, anchored(read(BROADCAST), 'return [o.id, stepOf(session)]; }));', 'return [o.id, stepOf(session)]; }).map(([id], i, all) => [id, all[0][1]]));', 'the pair RED'), 'one-number'));
  ok(p2.hub.length === 2 && J(p2.has) === J(p2.hub) && p2.up && p2.n >= 4 && r2.has[1] < r2.hub[1] && r2.has[0] === r2.hub[0], 'two cards that grow at once: such a page lays both texts over its new list; RED (one number for the round): the second of them is left out', { p2, r2 });
}

console.log('⑦ THE PAGE');
const page = (Proto) => { const v = mkView(Proto), step = {}; v._onOp(create(1, 'The ')); v._onOp(letters(4, 'lamp ')); step.grew = v.card().content[0].text; v._onOp(letters(4, 'lamp ')); step.twice = v.card().content[0].text; v._onOp(letters(20, 'out')); v._onOp(letters(23, '.')); step.asks = v.sent.slice(); clock += 1500; v._onOp(letters(24, '!')); step.later = v.sent.length; v._onOp(letters(0, 'The lamp is on ')); step.whole = v.card().content[0].text;
  v._onOp(letters(3, 'x', 'c9')); v._onOp(settle(2, 'The lamp is out.')); v._onOp(letters(0, 'The lamp is out. And more')); step.ended = v.card().content[0].text; step.seq = v._lastSeq; step.back = v.seen.some((n, i) => i && n < v.seen[i - 1]);
  step.held = heldOver(mkView(Proto), [letters(0, 'The lamp'), settle(4, 'The lamp is out.')], [card('The lamp is out.', 'complete')], 4).content[0].text; step.open = heldOver(mkView(Proto), [letters(4, 'lamp')], [card('The lamp is ')], 3).content[0].text; return step; };
{
  const s = page(ChatView.prototype);
  ok(s.grew === 'The lamp ' && s.twice === 'The lamp ' && s.whole === 'The lamp is on ' && s.ended === 'The lamp is out.' && s.seq === 2 && s.back === false, 'letters go behind its text; the same ones twice change nothing; the whole text is taken; a card that has ended takes none; its number is that of the numbered frames alone', s);
  ok(J(s.asks) === J([{ type: 'letters-ask', sessionId: 's1' }]) && s.later === 2, 'some are missing: it asks for what is open, once a second at most', s);
  ok(s.held === 'The lamp is out.' && s.open === 'The lamp is ', 'letters that were held while it drew its list anew never take one away, from a card that ended or from one that is open', s);
  const src = read(VIEW), red = async (tag, from, to) => page((await import(pathToFileURL(M.write(VIEW, anchored(src, from, to, 'the page RED ' + tag), tag)).href)).ChatView.prototype);
  const r1 = await red('ended-too', "msg && msg.status === 'streaming' && msg.content", 'msg && msg.content'), r2 = await red('not-asked', 'if (now.ask && !(', 'if (false && !('), r3 = await red('not-known', "      } else if (op.op === 'letters') {\n", "      } else if (op.op === 'no such frame') {\n");
  ok(r1.ended !== 'The lamp is out.' && r2.asks.length === 0 && r3.grew === 'The ', 'RED each: letters over a card that has ended; nothing asked, so the card stands still till its end; a page that does not read the frame', { r1: r1.ended, r2: r2.asks, r3: r3.grew });
  // a stretch of the list that is fetched while its card grows: letters that come meanwhile find no card here
  const fetched = async (Proto, status = 'streaming') => { const v = mkView(Proto); let give = null; v._fetchMessagePage = () => new Promise((r) => { give = r; }); const on = v._fetchMessages(0, 50, {}); v._onOp(letters(12, 'out')); give({ messages: [card('The lamp is ', status)], at: 0, total: 1 }); const got = await on; v._messages = got.messages; const drawn = v.sent.length; pass(1); return [drawn, v.sent.map((m) => m.type)]; };
  const f1 = await fetched(ChatView.prototype), f2 = await fetched(ChatView.prototype, 'complete'), f3 = await fetched((await import(pathToFileURL(M.write(VIEW, anchored(src, "if (!this._readOnly && page.messages.some((m) => m.status === 'streaming')) setTimeout(() => this._askLetters(), 0);", '', 'the stretch RED'), 'stretch-not-asked')).href)).ChatView.prototype);
  ok(J(f1) === J([0, ['letters-ask']]) && J(f2) === J([0, []]) && J(f3) === J([0, []]), 'a stretch that it fetches with a card that still grows: asked for once, behind the drawing; with one that has ended: not. RED: never asked', { f1, f2, f3 });
}

console.log('⑧ ANY ORDER');
{
  // (a number of its own, so a fault comes back the same)
  let seed = 20261228; const rnd = (n) => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return (seed >>> 16) % n; }, bad = []; let asks = 0, looked = 0;
  for (let k = 0; k < 200; k++) {
    const w = world({ Manager: k % 2 ? ACP : CODEX }), acp = k % 2 === 1, pages = [0, 1, 2].map((i) => { const p = w.page(i === 2 ? ['op-seq'] : ['op-seq', 'letters']), v = mkView(ChatView.prototype); p.v = v; p.hold = null; p.see = (m) => { if (p.hold) p.hold.push(m); else v._onOp(m); }; return p; }), n = 5 + rnd(60), text = [];
    const hear = () => { for (const q of pages) for (const m of q.v.sent.splice(0)) if (m.type === 'letters-ask') { asks++; w.sb.lettersAgain(w.session, q); } };
    const same = (when, whole = false) => { const hub = text.join(''); for (const [i, p] of pages.entries()) { const c = p.v._messages.find((m) => m.role === 'assistant'), has = c ? c.content[0].text : ''; looked++; if (whole ? has !== hub : !hub.startsWith(has)) bad.push([k, i, when, has.length, hub.length]); } };
    for (let i = 0; i < n; i++) {
      const x = PIECES[rnd(8)]; text.push(x); w.mm.processLive(acp ? chunk(x) : piece(x)); pass(rnd(70));
      const p = pages[rnd(3)]; switch (rnd(9)) {
        case 0: p.bufferedAmount = p.bufferedAmount ? 0 : 1e6; break;
        case 1: { const c = structuredClone(w.mm.messages.filter((m) => m.role === 'assistant')); p.v._messages = c; p.v._renderedMsgIds = new Set(c.map((m) => m.id)); const { opSeq } = w.sb.resumeFor(w.session, p === pages[2] ? {} : { caps: ['letters'] }); p.v._lastSeq = opSeq; if (p.hold) { const h = p.hold; p.hold = null; p.v._drainResetQueue(h.map((op) => ({ op, epoch: 7 })), { opSeq, normEpoch: 7 }); } p.v.seen.length = 0; w.attach(p); break; }   // (a new list, and what was held laid over it)
        case 2: if (p.hold) { const h = p.hold; p.hold = null; h.forEach((m) => p.v._onOp(m)); } else p.hold = []; break;
        case 3: if (p.v._messages[0] && p.v._messages[0].content[0].text.length > 3) { p.v._messages[0].content[0].text = p.v._messages[0].content[0].text.slice(0, 3); p.v.seen.length = 0; } break;   // (it lost some)
        default: }
      hear(); same('step ' + i);
    }
    for (const p of pages) { p.bufferedAmount = 0; if (p.hold) { const h = p.hold; p.hold = null; h.forEach((m) => p.v._onOp(m)); } }
    for (let i = 0; i < 2; i++) { text.push('and '); w.mm.processLive(acp ? chunk('and ') : piece('and ')); pass(1100); hear(); pass(100); } same('before its end', true);   // (one that lost some asks with the next letters)
    if (acp) w.mm.processLive(promptEnd); else w.mm.processLive(end(text.join('')));
    pass(3000);
    for (const [i, p] of pages.entries()) { const c = p.v._messages.find((m) => m.role === 'assistant'); if (!c || c.content[0].text !== text.join('') || c.status !== 'complete' || p.v.seen.some((x, j) => j && x < p.v.seen[j - 1])) bad.push([k, i, c && c.content[0].text.length, text.join('').length, c && c.status]); }
  }
  ok(!bad.length && asks > 20 && looked > 10000, '200 answers, three pages each (one of them older) that come, stall, hold and lose letters at any moment: what a page has is the beginning of the text at every step, all of it before the end, whole and ended behind it, and it never got shorter', { bad: bad.slice(0, 5), asks, looked });
}

console.log('⑨ A LIST DRAWN ANEW');
{
  const anew = (sb) => { const d = world({ sb }), q = d.page(), full = d.page(); feed(d, PIECES.slice(0, 30).map((x) => piece(x))); full.bufferedAmount = 64 * 1024; d.mm.processLive(piece('x ')); const behind = q.text.length; d.ring().reset(); const n1 = q.got.length, has = [q, full].map((p) => p.text === d.mm.messages[0].content[0].text); pass(3000); return { grew: q.text.length > behind, has, later: q.got.length - n1 }; };
  const n = anew(SB), r = anew(M.load(BROADCAST, anchored(read(BROADCAST), 'if (last) lettersOut(session, last, true); };', '};', 'the last round RED'), 'no-last-round'));
  ok(J(n) === J({ grew: true, has: [true, true], later: 0 }) && J(r) === J({ grew: false, has: [false, false], later: 0 }), 'the list is drawn anew and the page stays: what was due goes out before, also to one whose socket is full, and nothing of the old list behind it. RED: it lacks the last tenth of a second', { n, r });
  // a numbered edit in the middle that puts another text in the place of its thinking
  const t = world(), tp = t.page(); feed(t, PIECES.slice(0, 20).map(thought)); t.mm.processLive(ev({ type: 'agent_reasoning_section_break', item_id: 'rs_a' })); feed(t, PIECES.slice(20, 40).map(thought)); pass(100);
  ok(tp.text === t.mm.messages[0].content[0].text && t.mm.messages[0].status === 'streaming' && tp.letters > 2, 'its thinking begins a new part in the middle: the page has what stands on the hub, and goes on by letters', { page: tp.text.length, hub: t.mm.messages[0].content[0].text.length });
}

console.log('⑩ THE HUB STARTS AGAIN IN THE MIDDLE OF AN ANSWER');
{
  const cards = (w) => w.mm.messages.filter((m) => m.role === 'assistant' && ['text', 'thinking'].includes(m.content?.[0]?.type)).map((m) => [m.content[0].type, m.status, m.content[0].text]), upTo = (n) => PIECES.slice(0, n).join('');
  /** what was written by then is read back, a page comes with that list, and the rest is written */
  const again = async (Manager, said, rest, how = 'convertHistory') => { const w = world({ Manager }); await w.mm[how](said); const stood = cards(w), p = w.page(); p.text = stood.length ? stood.at(-1)[2] : ''; feed(w, rest); pass(200); return { stood, now: cards(w), page: p.text, letters: p.letters, created: p.got.filter((m) => m.op === 'create').length, first: p.got[0] }; };
  const half = PIECES.slice(0, 100).map((x) => piece(x)), more = PIECES.slice(100, 200).map((x) => piece(x)), acpHalf = PIECES.slice(0, 100).map((x) => chunk(x)), acpMore = PIECES.slice(100, 200).map((x) => chunk(x));
  const c = await again(CODEX, half, [...more, end(upTo(200))]), a = await again(ACP, acpHalf, [...acpMore, promptEnd], 'convertHistoryAsync'), sync = await again(ACP, acpHalf, [...acpMore, promptEnd]);
  for (const [name, r] of [['Codex', c], ['ACP', a], ['ACP, read in one piece', sync]]) ok(J(r.stood) === J([['text', 'complete', upTo(100)]]) && J(r.now) === J([['text', 'complete', upTo(200)]]) && r.page === upTo(200) && r.letters > 3 && r.created === 0 && r.first.op === 'edit' && r.first.seq === 1 && r.first.fields.status === 'streaming', `${name}: the card that was read back is open again with the next letters, on the page too, and ends whole: one card`, { cards: r.now.map((x) => [x[0], x[1], x[2].length]), page: r.page.length, letters: r.letters, created: r.created, first: r.first && [r.first.op, r.first.seq] });
  const t = await again(CODEX, PIECES.slice(0, 40).map(thought), PIECES.slice(40, 80).map(thought)), e = await again(CODEX, half, [end(upTo(200))]), b = await again(CODEX, half, [piece('Another.', 'msg_b')]), k = await again(ACP, acpHalf, [{ type: 'acp', kind: 'update', sessionId: 'a1', update: { sessionUpdate: 'tool_call', toolCallId: 't1', title: 'ls', kind: 'execute', status: 'pending' } }, chunk('Behind it.')]), q = await again(ACP, acpHalf, [promptEnd]);
  ok(J(t.now) === J([['thinking', 'streaming', upTo(80)]]) && J(e.now) === J([['text', 'complete', upTo(200)]]) && e.page === upTo(200), 'its thinking the same way; and an end that comes with no letter before it finds its card', { t: t.now.map((x) => [x[0], x[1], x[2].length]), e: e.now.map((x) => [x[0], x[1], x[2].length]) });
  ok(J(b.now) === J([['text', 'complete', upTo(100)], ['text', 'streaming', 'Another.']]) && J(k.now) === J([['text', 'complete', upTo(100)], ['text', 'streaming', 'Behind it.']]) && J(q.now) === J([['text', 'complete', upTo(100)]]), 'another answer, or words behind a tool, begin a card of their own; and a turn that ends without one letter more leaves the card closed', { b: b.now.length, k: k.now.map((x) => [x[0], x[1], x[2].length]), q: q.now.length });
  const cm = M.load('src/codex-message-manager.js', anchored(read('src/codex-message-manager.js'), '    for (const [k, id] of said) this.streamingAgentMessages.set(k, id);\n', '', 'the rebuild RED'), 'forgotten'), am = M.load('src/acp-message-manager.js', anchored(read('src/acp-message-manager.js'), "for (const [k, id] of open) if (!k.endsWith(':-')) this.streams.set(k, id); }", '}', 'the ACP rebuild RED'), 'forgotten');
  const rc = await again(cm.CodexMessageManager || cm, half, [...more, end(upTo(200))]), ra = await again(am.AcpMessageManager || am, acpHalf, [...acpMore, promptEnd]);
  ok(J(rc.now) === J([['text', 'complete', upTo(100)], ['text', 'complete', upTo(200)]]) && J(ra.now) === J([['text', 'complete', upTo(100)], ['text', 'complete', PIECES.slice(100, 200).join('')]]), 'RED each (the rebuild forgets the card): Codex\'s answer stands twice, its first part and then whole; an ACP answer stands in two cards', { codex: rc.now.map((x) => x[2].length), acp: ra.now.map((x) => x[2].length) });
  // an agent that gives its messages no id
  const noId = (text) => { const r = chunk(text); delete r.update.messageId; return r; }, kept = M.load('src/acp-message-manager.js', anchored(read('src/acp-message-manager.js'), "of open) if (!k.endsWith(':-')) this", 'of open) this', 'the nameless RED'), 'nameless-kept');
  const x1 = await again(ACP, PIECES.slice(0, 40).map(noId), [noId('Another.')]), x2 = await again(kept.AcpMessageManager || kept, PIECES.slice(0, 40).map(noId), [noId('Another.')]);
  ok(J(x1.now) === J([['text', 'complete', upTo(40)], ['text', 'streaming', 'Another.']]) && x2.now.length === 1, 'where the agent gives its messages no id, the next words begin a card of their own. RED: they go into the answer before', { x1: x1.now.map((x) => x[2].length), x2: x2.now.map((x) => x[2].length) });
}

console.log('⑪ A HELPER\'S VIEW');
{
  const w = world(), knows = w.page(null), not = w.page(null), say = SB.createSessionBroadcast({ event() { }, log: { warn() { } } }).broadcastToSession, sub = new ACP('sub-x'); w.session.clients.set(knows, { letters: true }); w.session.clients.set(not, {}); sub.onOp((op) => say(w.session, 's1', { type: 'msg', sessionId: 'sub-x', ...op }));
  for (const x of PIECES.slice(0, 40)) { sub.processLive(chunk(x)); pass(10); } pass(100); const text = PIECES.slice(0, 40).join(''), mid = [knows.text, not.text]; sub.processLive(promptEnd);
  ok(mid.every((x) => x === text) && knows.letters > 2 && not.letters === 0 && [knows, not].every((p) => p.got.every((m) => m.sessionId === 'sub-x' && !('seq' in m))) && (!w.session._opRing || w.ring().seq === 0), 'its cards grow the same way for a page that reads the frame, whole for one that does not; none of it is numbered with the conversation\'s own', { letters: knows.letters, frames: not.got.length, seq: w.session._opRing && w.ring().seq });
}

Date.now = realNow; globalThis.setTimeout = later;

console.log('⑫ THE LINE OVER THE BOX');
{
  const READER = 'src/server/stdout/codex-events.js', none = () => { }, engine = new Proxy({}, { get: () => none });
  /** the REAL reader of a Codex chat over these records → the line behind each, and how often a page was told */
  const strip = (records, mod = require('../' + READER)) => {
    let hear = null; const told = [], at = [], s = { mode: 'chat', backend: 'codex', clients: new Map(), buffer: '', cwd: '/w' }, log = console.log;
    mod.create({ engine, deliverRef: null, permissionRulesRef: null }).attach(s, 's1', { onData: (cb) => { hear = cb; }, onExit: none, write: none }, { feedLive: none, broadcastToSession: (_s, _id, m) => { if (m.type === 'streaming-label') told.push(m.label); }, broadcastActiveSessions: none, readSessionMeta: () => ({}), writeSessionMeta: none, updateSessionTodos: none });
    console.log = none; try { for (const r of records) { hear(J(r) + '\n'); at.push(s._streamingLabel); } } finally { console.log = log; }
    return { told, at };
  };
  const event = (type, more = {}) => ({ timestamp: '2026-12-29T08:00:00.000Z', type: 'event_msg', payload: { type, ...more } }), item = (payload) => ({ timestamp: '2026-12-29T08:00:00.000Z', type: 'response_item', payload });
  const text = (id) => [...PIECES.slice(0, 5).map((delta) => event('agent_message_delta', { item_id: id, delta })), item({ type: 'message', role: 'assistant', id, content: [{ type: 'output_text', text: PIECES.slice(0, 5).join('') }] })], thinks = (id) => PIECES.slice(0, 3).map((delta) => event('agent_reasoning_delta', { item_id: id, delta }));
  const lines = [event('task_started', { turn_id: 't1' }), ...text('m1'), item({ type: 'function_call', name: 'shell', call_id: 'c1', arguments: '{}' }), ...thinks('r1'), ...text('m2'), event('task_complete', { turn_id: 't1' }), event('agent_message_delta', { item_id: 'm3', delta: 'late' })];
  const now = strip(lines), red = strip(lines, M.load(READER, anchored(read(READER), "if (session._isStreaming && evType === 'agent_message_delta') newLabel = 'responding'; else ", '', 'the line RED'), 'told-with-the-item')), WORDS = ['thinking...', 'responding', 'running shell', 'thinking...', 'responding', ''];
  ok(J(now.told) === J(WORDS) && now.at[1] === 'responding' && now.at.at(-1) === '', 'the first letters of an answer say «responding», the first of its thinking «thinking...», each once; letters behind the end of a turn say nothing', now);
  ok(J(red.told) === J(WORDS) && red.at[1] === 'thinking...' && red.at[5] === 'thinking...', 'RED (told with the finished text alone): the line says «thinking...» while the answer is written', red);
}
for (const r of copiesCensus(M.files, M.dir, REPO, { minCopies: 14, label: 'B-f955 ' })) ok(r.pass, r.name, r.detail);
report();
