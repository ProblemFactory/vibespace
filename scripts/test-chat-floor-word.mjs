#!/usr/bin/env node
// THE WORD OF A PAGE THAT READS ABOUT A FLOOR (E8 cut (ii), unit 12, the last of it; 主开发 r16897 (2d); row B-54e3; lane lg-vault-file). `history-floor` among the caps of an attach or a
// create is the BUNDLE's promise that it reads that the hub's list may begin later than the conversation: the hub lets no card go while a page without it holds the conversation
// (src/server/history-floor.js wordlessSince; the cut itself is the trim's, src/server/history-trim.js). In-process, over the hub's own route and mark. THE WORD IS NEVER PICKED ALONE: §2 reads, where the caps say it, that
// every road which meets a floor stands. A hole found once it shipped is cured by a NEW word: `history-floor-rewind` is the first such (主开发 r18227), and who says the old one alone is a page without it.
// WHAT §2 DOES NOT SEE: it asks for a line of text, not for what it does or who calls it. The roads themselves are walked, and those that are in no row here (a search hit, the waiting question,
// the item of For you, a View History, a window's first page), in test-chat-floor, test-chat-floor-down and, in a browser, test-chat-floor-chrome; a phone, a fork, an export are walked by none.
//   §1 THE WIRE: every attach and create says it, once, in the hub's own spelling; the hub's mark for this page, and for the release before it
//   §2 WHERE THE WORD IS SAID, THE ROADS STAND; and every ask for cards says the same word beside its window's name, or has its reason
//   §3 A PAGE OF THE RELEASE BEFORE that meets a list which was cut all the same: refused whole, and it says so
import './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { J, pool, read } from './lib/floor-hub.mjs';
import { hub, viewWithout, copyOf, Page, WHOLE, idle, world, opened, shown, drawn, below, up, toTop } from './lib/floor-page.mjs';
import { ATTACH_CAPS, wireText } from '../src/lib/ws.js';

const require = createRequire(import.meta.url), { HISTORY_FLOOR, FLOOR_REWIND, LIST_NAME } = require('../src/history-at.js'), { markWordless, wordlessSince } = require('../src/server/history-floor.js');
const { ok, report } = checker();
const leg = async (name, fn) => { const t = performance.now(); try { await fn(); } catch (e) { ok(false, `${name}: the leg threw`, String((e && e.stack) || e).split('\n').slice(0, 5).join(' | ')); } finally { console.log(`    (${name}: ${Math.round(performance.now() - t)} ms)`); } };   // a leg's own throw is that leg's red; every later leg still runs
const sent = (wire, o) => JSON.parse(wire(o)).caps;

try {
  console.log('§1 THE WIRE');
  /** what the hub makes of a page that said these words: is the conversation marked, and since when does such a page hold it */
  const held = (caps) => { const s = { _normEpoch: 3, clients: new Map([[{}, { caps }]]) }; return [markWordless(s, caps, null, 7000), wordlessSince(s, 8000)]; };
  await leg('§1', async () => {
    const said = ['attach', 'create'].map((type) => sent(wireText, { type, sessionId: 's' })), of = (caps) => [HISTORY_FLOOR, FLOOR_REWIND, LIST_NAME].map((word) => caps.filter((c) => c === word).length).join();
    ok(said.every((caps) => J(caps) === J(ATTACH_CAPS) && of(caps) === '1,1,1') && sent(wireText, { type: 'kill', sessionId: 's' }) === undefined, 'every attach and every create says the three words, each once, as the hub spells them; no other frame carries one', said);
    ok(J(held(said[0])) === '[false,null]', 'a conversation this page holds is not marked: the hub may let its oldest cards go', held(said[0]));
    const before = await copyOf('src/lib/ws.js', 'before', [[", 'history-floor', 'history-floor-rewind', 'history-list-name'];", '];']]), old = sent(before.wireText, { type: 'attach', sessionId: 's' });
    ok(old.length === ATTACH_CAPS.length - 3 && J(held(old)) === '[true,7000]', 'RED (all three taken out, a page of before 2.369.461): that page marks it, from the moment it came', [old, held(old)]);
    const first = await copyOf('src/lib/ws.js', 'first', [[", 'history-floor-rewind', 'history-list-name'];", '];']]), alone = sent(first.wireText, { type: 'attach', sessionId: 's' });
    ok(alone.length === ATTACH_CAPS.length - 2 && of(alone) === '1,0,0' && J(held(alone)) === '[true,7000]', 'RED (the second taken out, a page of 2.369.461): it marks it as well, for it leaves unmarked what a rewind takes back above the list\'s begin', [alone, held(alone)]);
    const unnamed = await copyOf('src/lib/ws.js', 'unnamed', [[", 'history-list-name'];", '];']]), third = sent(unnamed.wireText, { type: 'attach', sessionId: 's' });
    ok(of(third) === '1,1,0' && J(held(third)) === '[true,7000]', 'RED (the third taken out, a page of before .467): it marks it, for it names no list with its asks by position', [third, held(third)]);
  });

  console.log('§2 WHERE THE WORD IS SAID, THE ROADS STAND');
  await leg('§2', async () => {
    const VIEW = 'src/lib/chat-view.js', SEEK = 'src/lib/chat-view-seek.js', FLOOR = 'src/lib/chat-floor.js', LIFE = 'src/lib/session-lifecycle.js';
    /** what a page that says the word has to have, each by the line that is it */
    const OWED = [
      ['the attach says where the list begins, and the page keeps it', VIEW, 'this._floorSet(msg.historyFloor);'],
      ['…and the hub\'s own word for it, while the page is open', VIEW, "op.op === 'historyFloor'"],
      ['an answer that begins later than it was asked is laid where it says', VIEW, 'at: Number.isInteger(data.first) ? data.first : offset'],
      ['a refusal by name is no empty page', VIEW, 'if (data && data.refused === HISTORY_FLOOR) throw floorRefusal(data, known);'],
      ['up from the floor: the file\'s lines', FLOOR, '_pageUp('],
      ['down to it: the way of a window that lies wholly before the list', VIEW, 'if (this._endsBelowFloor()) return this._stepDown({ quiet });'],
      ['the link came back, and the list begins past the window', VIEW, 'if (this._endsBelowFloor()) return this._missedBelowFloor(hole, press, total);'],
      ['a jump to a place the list let go of', VIEW, "const below = !page && targetIdx < this._floorAt();"],
      ['a press on the strip there', FLOOR, 'async _jumpByShare(idx) {'],
      ['«Rewind to here» of a message the list let go of', VIEW, ' || msg.inRows === true; }'],
      ['the page of one jump at a time', SEEK, '_teleOut'],
      ['a card of before the floor that comes back at the list\'s end is not passed over for its name', VIEW, 'this._cameBack(msg, place);'],
      ['an ask by position says the list it counts in (the third word)', VIEW, "if (inList) query.set('in', inList);"],
      ['a rewind that went above the floor: what it took back is marked on the older messages drawn (the second word)', SEEK, 'if (fields.struckAbove) return this._strikeAbove(fields.struckAbove);'],
    ];
    const absent = (text) => OWED.filter(([, file, line]) => { const t = text(file); return !t || !t.includes(line); }).map(([what]) => what), says = [HISTORY_FLOOR, FLOOR_REWIND, LIST_NAME].every((word) => ATTACH_CAPS.includes(word));
    ok(says && absent(read).length === 0, 'the caps say it, and each road that meets a floor is there', absent(read));
    const parts = OWED.reduce((o, [, f]) => ({ ...o, [f]: (o[f] || 0) + 1 }), {}), picked = Object.entries(parts).map(([gone, n]) => absent((f) => (f === gone ? '' : read(f))).length === n), one = OWED.filter(([what, file, line]) => J(absent((f) => (f === file ? read(f).split(line).join('') : read(f)))) !== J([what])).map(([what]) => what);
    ok(picked.length === 3 && picked.every(Boolean) && one.length === 0, 'RED: a tree that has the word without one of them, or without a whole file of them, is told by its name', { parts, picked, one });
    // every ask for cards of a list, by where it stands: it says the word beside its window's name, or here is why not
    const ASKS = [
      [VIEW, 'the turn map', "${!host && !this._readOnly ? `&historyFloor=${HISTORY_FLOOR}` : ''}"],
      [VIEW, 'a page by place', "query.set('historyFloor', HISTORY_FLOOR); }"],
      [LIFE, 'the first page of a conversation that is resumed', "${hostId ? '' : `&historyFloor=${HISTORY_FLOOR}&names=1`}"],
      [LIFE, 'a person\'s look at a slow load: it asks for no card, and its answer is not read', '&person=1${hostId ? `&host=${encodeURIComponent(hostId)}` : \'&names=1\'}`).catch(() => { }); };'],
    ];
    const asks = (f) => read(f).split('\n').filter((l) => !/^\s*(\/\/|\*)/.test(l)).join('\n').split('/api/session-messages?').length - 1, n = { [VIEW]: asks(VIEW), [LIFE]: asks(LIFE) };
    ok(n[VIEW] === 2 && n[LIFE] === 2 && ASKS.every(([f, , line]) => read(f).split(line).length === 2), 'four asks for cards of a list: three say the word beside their window\'s name (not of a paired machine\'s, nor of a saved history\'s, which have no floor), the fourth reads no answer', { n, not: ASKS.filter(([f, , line]) => read(f).split(line).length !== 2).map(([, what]) => what) });
  });

  console.log('§3 A PAGE OF THE RELEASE BEFORE');
  await leg('§3', async () => {
    const OLD = await viewWithout('release-before', [["query.set('webuiId', this.sessionId); query.set('historyFloor', HISTORY_FLOOR); }", '}'], ['    if (res.status === 409 && (await res.json().catch(() => null))?.code === HISTORY_FLOOR) throw floorRefusal(null);', '    ']]);
    /** a window of the newest fifty; the hub's list is cut at place 112 all the same, and the page hears of it by nothing it reads */
    const older = async (Of, over) => { const w = await world(), p = await opened(Of, w, { over }); const hear = p.v._onOp; p.v._onOp = () => { }; w.floor(w.list()[112].srcLine); p.v._onOp = hear; return p; };
    const DEAF = { _floorSet() { }, _floorRaise() { return false; } }, p = await older(OLD, DEAF), n = shown(p).length;
    await up(p); const one = [p.seen.said.slice(), shown(p).length - n, hub.asks.at(-1).status]; p.v._historyStatus?.retry?.(); await idle(); p.v._loading = false; const two = [p.seen.said.length, shown(p).length - n, hub.asks.at(-1).status];
    ok(J(one) === J([['Couldn\'t load earlier messages'], 0, 409]) && two[1] === 0 && two[2] === 409, 'its page up begins before the floor: refused whole, said, and nothing drawn; its Retry meets the same: only the page loaded anew helps. No cut runs while such a page is there', [one, two]);
    const m = await older(OLD, DEAF); m.v._total = 144; m.v._windowEnd = 96; m.v._messages.length = 2; m.seen.said.length = 0; m.asked0 = hub.asks.length; await m.v._reattachCatchUp(); await idle();
    ok(m.seen.said.length === 1 && m.seen.said[0] === 'Couldn\'t load messages received while offline', 'and what it missed while its link was away, where that begins before the floor, is said to be missing too', m.seen.said);
    const now = await older(Page, {}), at = below(now); await toTop(now); ok(at === 0 && J(drawn(now)) === J(WHOLE) && now.seen.said.every((s) => s === 'No earlier messages'), 'this page meets the same list and reads up to the conversation\'s first message', [drawn(now).length, now.seen.said]);
  });
} catch (e) { ok(false, `the suite threw: ${e && e.stack}`); } finally { try { pool.close(); } catch { } }
report();
