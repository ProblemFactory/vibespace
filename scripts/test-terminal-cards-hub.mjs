#!/usr/bin/env node
// THE CARDS OF A LIVE TERMINAL BY THE HUB's OWN ROADS (row B-1c52, 主开发 r18332, r18337) — in-process + the real transcript pool's worker: the real socket (src/ws-handler.js), reader, follower, watch and
// routes over a made-up transcript of 6.5 MB, of which a window is handed the end. The rules one by one, on a hand clock: scripts/test-terminal-cards.mjs.
//   §1 a page's word on the socket: the end of the conversation, as a View History draws it; the file grows: the same cards, by edits, off a real watch; back after a while: the list it has, and behind it what the file gained; the socket closes: nothing is watched
//   §2 what the page asks later is answered from that very list: its older positions, its map, its search, where its file's older lines end; and once the terminal runs another one, refused by name
//   §3 the two lines of the hub that wire it: the session list's one notify point, and what the socket is made with
import './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import { ok, report, mod, read, J, X, CWD, LIVE, HUB, BIG, MORE, SHORT, world, grow, lineAt, faces, bare, same, listOf } from './lib/view-own-read-world.mjs';
import { page } from './lib/followed-page.mjs';

const TC = mod('src/server/terminal-cards.js'), SS = mod('src/session-store.js');
X.broadcast = mod('src/server/session-broadcast.js').createSessionBroadcast({ event: () => { }, log: { warn: () => { } } }).broadcastToSession;
const until = async (is) => { for (const t = performance.now(); !is() && performance.now() - t < 20000;) await new Promise((r) => setTimeout(r, 2)); return is(); };
const cardsOf = (l) => bare(faces(l));

// a page's socket on the hub: opened as any page's is, here by a small View History
const door = await HUB.attach(world(SHORT)), p = page(); door.sock.send = p.ws.send;
const ask = (terminal, more = {}) => door.h.message(J({ type: 'terminal-cards', terminal, on: true, askId: 3, caps: ['op-seq'], ...more }));

console.log('§1 A PAGE\'S WORD, AND THE FILE AS IT GROWS');
const w = world(BIG), s = { mode: 'terminal', backend: 'claude', claudeSessionId: w.conv, backendSessionId: w.conv, cwd: CWD, host: null };
LIVE.set('term-1', s); HUB.bound(w, true); const was = J(s);
await ask('term-1'); await until(() => p.given);
const byte = (SS.viewStampOf(p.sid, w.conv, null) || { stamp: {} }).stamp.byte, k = lineAt(w, byte), T1 = cardsOf((await listOf(w, k)).messages);
ok(p.given === 1 && p.sid === `cards-term-1-${w.conv}` && p.conv === w.conv && p.last.askId === 3 && k > 0 && p.last.totalCount === T1.length && same(cardsOf(p.cards), T1.slice(-p.cards.length)) && p.cards.length > 0, `the page is handed the last ${p.cards ? p.cards.length : 0} of the ${T1.length} cards that stand from the file's line ${k} on, as a View History draws them`, { given: p.given, states: p.states, sid: p.sid, k, total: p.last && p.last.totalCount, want: T1.length });
ok(J(p.states) === '["live"]' && p.last.kind === 'here' && TC.counts().watches === 1, 'it says that they go on, and one watch stands', { states: p.states, counts: TC.counts() });
const n0 = p.cards.length, SEEN = MORE.slice(0, -4), MISSED = MORE.slice(-4); grow(w, SEEN); const TS = cardsOf((await listOf(w, k)).messages), more = TS.length - T1.length;
await until(() => p.cards.length === n0 + more);
ok(more > 100 && same(cardsOf(p.cards), TS.slice(-(n0 + more))) && p.given === 1 && !p.odd.length, `the file gained ${SEEN.length} rows: the page has their ${more} cards, by edits alone`, { cards: p.cards.length, want: n0 + more, odd: p.odd });
ok(J(s) === was, 'the terminal\'s session is what it was');
await ask('term-1', { on: false }); await until(() => TC.counts().watches === 0); grow(w, MISSED); const T2 = cardsOf((await listOf(w, k)).messages), since = p.since();
await ask('term-1', { askId: 4, ...since }); await until(() => p.held !== null && p.cards.length === n0 + T2.length - T1.length);
ok(p.held === 0 && p.given === 1 && p.last.askId === 4 && p.last.messages === undefined && same(cardsOf(p.cards), T2.slice(-(n0 + T2.length - T1.length))) && T2.length > TS.length && !p.odd.length && TC.counts().watches === 1, 'it looks away and comes back, and names the last edit it has: it goes on from there with what the file gained, and is watched for again', { held: p.held, cards: p.cards.length, odd: p.odd });

console.log('§2 WHAT THE PAGE ASKS LATER');
{
  const q = { sid: p.sid, rs: p.mark }, first = await HUB.get('m', w, { offset: 0, limit: 40, ...q }), seam = await HUB.get('m', w, { offset: T1.length - 10, limit: 40, ...q });
  ok(first.total === T2.length && same(cardsOf(first.messages), T2.slice(0, 40)) && same(cardsOf(seam.messages), T2.slice(T1.length - 10, T1.length + 30)), 'an older position, and one across the place where it began to follow: the cards of that list', { total: first.total, want: T2.length, refused: first.refused, got: first.messages && first.messages.length });
  const map = await HUB.get('m', w, { turnmap: 1, ...q }), own = (await listOf(w, k)).turnMap();
  ok(map.total === T2.length && map.turns.length > 100 && same(map.turns.map((t) => [t.startIdx, t.role]), own.map((t) => [t.startIdx, t.role])), 'its map places every turn where the list has it', { turns: map.turns && map.turns.length, want: own.length, refused: map.refused });
  const gap = await HUB.get('g', w, { info: 1, ...q });
  ok(gap.gap && gap.gap.tailStartLine === k, 'its file\'s older lines end where the list begins, though the file is longer now', { line: gap.gap && gap.gap.tailStartLine, k });
  const found = await HUB.search(w, 'later answer 7.', p.mark, { sid: p.sid }), at = T1.length + 15;
  ok(found.hits.length === 1 && found.hits[0].index === at && !found.why.length, 'a word said since is found, at its place in the list', { hits: found.hits, at, why: found.why });
  const old = p.mark, oldId = p.sid, w2 = world(SHORT); s.claudeSessionId = s.backendSessionId = w2.conv; TC.recheck(); await until(() => p.given === 2);
  const want = cardsOf((await listOf(w2, 0)).messages);
  ok(p.given === 2 && p.conv === w2.conv && same(cardsOf(p.cards), want.slice(-p.cards.length)) && !p.odd.length && TC.counts().watches === 1, 'cleared in the terminal: the page is handed the other conversation\'s cards, and that file alone is watched', { given: p.given, cards: p.cards.length, want: want.length, odd: p.odd, counts: TC.counts() });
  const no = [await HUB.get('m', w, { offset: 0, limit: 5, sid: oldId, rs: old }), await HUB.get('m', w, { turnmap: 1, sid: oldId, rs: old }), await HUB.get('m', w, { search: 'short', sid: oldId, rs: old })].map((r) => r.refused);
  ok(J(no) === J(['resident-moved', 'resident-moved', 'resident-moved']), 'an ask that still names the list from before: refused by name, never answered from another one', no);
}
console.log('§3 THE TWO LINES THAT WIRE IT');
{
  const SRV = read('server.js'), WSH = read('src/ws-handler.js'), notify = SRV.slice(SRV.indexOf('function broadcastActiveSessions() {'), SRV.indexOf("type: 'active-sessions'", SRV.indexOf('function broadcastActiveSessions() {'))), deps = SRV.slice(SRV.indexOf('registerWsHandler(wss, {')), made = WSH.split('\n').filter((l) => l.includes('TERMINAL_CARDS = '));
  ok(notify.length > 0 && notify.length < 4000 && notify.includes("try { require('./src/server/terminal-cards.js').recheck(); } catch { }"), 'server.js: each word of the session list judges anew which conversation a terminal runs', notify.length);
  ok(made.length === 1 && ['install(', 'create({', 'activeSessions', 'broadcastToSession', 'createSessionMessages', 'hosts', 'wordOf: (id) => (sessionWordOf ? sessionWordOf(id) : null)'].every((x) => made[0].includes(x)) && /\n {2}dialBridge, roadOf, sessionWordOf,/.test(deps) && /\n {4}sessionWordOf = null,/.test(WSH), 'ws-handler.js: made once with the hub\'s own sessions, reader, machines and boot, whose word on a terminal that is still on its way server.js hands in', made);
}
door.shut(); await until(() => TC.counts().watches === 0);
ok(TC.counts().watches === 0 && TC.counts().lists === 1, 'the page\'s socket closes: nothing is watched, and the list is kept a minute for one that comes back', TC.counts());
LIVE.delete('term-1');
report();
