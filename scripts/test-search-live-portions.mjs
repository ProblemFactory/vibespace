#!/usr/bin/env node
// THE SEARCH INDEX's LIVE DOOR GOES IN PORTIONS (row B-de10, 主开发 r18051; src/server/search-index.js `portionOf`, src/search-model.js `liveWalk`). The first
// flush behind a start of the hub walked a conversation's whole list in one turn of the loop, and past ten thousand cards its batch was refused and walked again.
// Lists of made-up cards that COUNT who looks at them and in which turn; a stand-in for the index's worker that keeps what it was handed; no clock is asked (one
// leg hands the door a clock that counts its looks). One leg asks the real worker, over its own folder.
//   §1 ONE TURN'S SHARE: the cards looked at, the characters handed over, the milliseconds, each by itself, and the hub's own three (red: no bound)
//   §2 ONE WALK A CONVERSATION: what comes while it runs is met by it, its last portion behind it (red: a second one begins at the cursor)
//   §3 THE HEAL of the typed rows behind the last portion's answer, once; none where the walk was broken off (red: asked beside that portion)
//   §4 THE LIST CHANGES BETWEEN TWO PORTIONS: laid anew (whole at once, and filled a slice a turn), its head trimmed, a card re-keyed, a waiting message landed above, an open card ended: every card is sent, once; what waits to be sent
//      again is asked of the list once more, and a walk that a new list cut off has its conversation read by the backfill (reds: a list that is still being filled taken for a whole one; the list not looked through at
//      the end; a cursor that passes an open card; an open card that slipped; the cards that were to be sent again forgotten, or sent though they left; a cut walk nobody reads behind)
//   §5 A REFUSAL is the portion's alone, the five tries count it, and the walk goes on behind the one that is kept for the backfill
//      …and so is a portion that threw (red: what it had taken is dropped)
//   §6 WHAT THE OLDER PAGES LAY, in portions too, a refused one's sent again; one that cannot be drawn holds back none behind it (red: it ends every later flush)
//   §7 SIX CONVERSATIONS stand one behind the other, one portion at the worker (red: no line)
//   §8 the real worker: a list of several portions is found by its first, middle and last words; a message typed twice, whose second card takes its record's name while the last portion is out, is found twice (red: the
//      heal before its move)
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { mutantCopies } from './mutant-copy.mjs';
import { anchored, scratchDir } from './scratch.mjs';
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url), REPO = path.resolve(new URL('..', import.meta.url).pathname), INDEX = 'src/server/search-index.js';
const { ok, report } = checker(), J = (x) => JSON.stringify(x), ROOT = scratchDir('search-live-portions'), MUT = mutantCopies('search-live-portions', REPO);
const SI = require(path.join(REPO, INDEX)), CL = require(path.join(REPO, 'src/server/card-lines.js')), GC = require(path.join(REPO, 'src/group-card.js'));
const red = (tag, ...edits) => MUT.load(INDEX, edits.reduce((s, [from, to]) => anchored(s, from, to, `${tag}: the red copy's edit`), fs.readFileSync(path.join(REPO, INDEX), 'utf8')), tag);

// ── the stand-in worker: it answers every op (late, where it is told to), keeps what it was handed, and refuses the batches that hold a card it is told to refuse ──
const STAND_IN = path.join(ROOT, 'stand-in-worker.cjs');
fs.writeFileSync(STAND_IN, `'use strict';
const { parentPort, workerData } = require('worker_threads');
const ctl = new Int32Array(workerData.ctl), told = []; let refused = {}, slow = 0, here = 0, most = 0;
const answer = (id, result) => parentPort.postMessage({ id, ok: true, result }), later = (f) => { if (slow) setTimeout(f, slow); else f(); };
parentPort.postMessage({ ev: 'state', state: 'ready', rows: 0, artifacts: 0, bytes: 0 });
parentPort.on('message', ({ id, op, payload }) => {
  if (op === 'close') { Atomics.store(ctl, 0, 1); Atomics.notify(ctl, 0); return; }
  if (op === 'told') { answer(id, told); return; }
  if (op === 'most') { answer(id, most); return; }
  if (op === 'refuse') { refused = payload; answer(id, true); return; }
  if (op === 'slow') { slow = payload.ms; answer(id, true); return; }
  if (op === 'setCleared' || op === 'addCleared') { answer(id, {}); return; }
  const mids = op === 'appendMessages' ? payload.msgs.map((m) => m.mid) : op === 'rekeyMessages' ? payload.moves.map((x) => x.from + ' > ' + x.to) : payload.mids || payload.keep || [];
  const no = op === 'appendMessages' && mids.find((m) => refused[m] > 0);
  told.push({ op, sid: payload.sid, mids, chars: op === 'appendMessages' ? payload.msgs.reduce((n, m) => n + m.content[0].text.length, 0) : 0, ...(no ? { refused: true } : {}), ...(op === 'indexConversation' ? { live: payload.live } : {}) });
  if (op === 'appendMessages') most = Math.max(most, ++here);
  if (no) { refused[no]--; later(() => { here--; parentPort.postMessage({ id, ok: false, error: { message: 'refused (a stand-in worker)' } }); }); return; }
  later(() => { if (op === 'appendMessages') here--; answer(id, op === 'appendMessages' ? { rows: mids.length } : op === 'healTypedRows' ? { healed: 0 } : op === 'healTypedAll' ? { done: true } : op === 'indexConversation' ? { parsed: true } : {}); });
});
`);

// ── the product's own worker, whose answers wait from «hold» to «go» ──
const REAL = path.join(REPO, 'src/search-index-worker.js'), HELD = path.join(ROOT, 'held-worker.cjs');
fs.writeFileSync(HELD, `'use strict';
const { parentPort } = require('worker_threads'), post = parentPort.postMessage.bind(parentPort), kept = []; let hold = false;
parentPort.postMessage = (m) => { if (hold) kept.push(m); else post(m); };
parentPort.on('message', (m) => { if (m.op === 'hold') hold = true; if (m.op === 'go') { hold = false; for (const x of kept.splice(0)) post(x); } });
require(${J(REAL)});
`);

// ── the turns of this loop, and the cards each one looked at ──
let turn = 0, beating = true;
const beat = () => { turn++; if (beating) setImmediate(beat); };
setImmediate(beat);
const nextTurn = () => new Promise((go) => setImmediate(go));
/** a list of made-up cards that counts who asks a card's state (the walk's own question), by the turn (`looks`: one count for several lists), and who asks its name (`names`) */
function chat(sid, cards, looks = new Map()) {
  const names = new Map(), seen = (m, c) => (m.get(turn) || m.set(turn, new Set()).get(turn)).add(c);
  const card = ({ id, role = 'assistant', status = 'complete', text = `words of ${id}` }) => { const c = { role, ts: 1000, content: [{ type: 'text', text }] }; c.st = status; let name = `${sid}:${id}`; Object.defineProperty(c, 'id', { enumerable: true, get() { seen(names, c); return name; }, set(x) { name = x; } }); Object.defineProperty(c, 'status', { get() { seen(looks, c); return c.st; } }); return c; };
  const list = (cs) => { const made = cs.map(card), mm = { sessionId: sid, messages: made, messageIndex: new Map(made.map((c) => [c.id, c])), _afloat: [], cut: 0, posOf: (i) => mm.cut + i, idxOf: (p) => p - mm.cut }; return mm; };
  const s = { backend: 'claude', backendSessionId: sid, host: '', _normEpoch: 1, _normalizer: list(cards) };
  return { s, list, card, names, mm: () => s._normalizer, add: (at, c) => { const m = card(c); s._normalizer.messages.splice(at, 0, m); s._normalizer.messageIndex.set(m.id, m); return m; },
    /** the most cards one turn looked at, and all looks together */
    most: () => Math.max(0, ...[...looks.values()].map((x) => x.size)), all: () => [...looks.values()].reduce((n, x) => n + x.size, 0) };
}
const many = (n, over = () => ({})) => Array.from({ length: n }, (_, i) => ({ id: `c${i}`, ...over(i) }));
const EVER = { cards: Infinity, ms: Infinity, chars: Infinity };
let folders = 0;
async function door(portion, scene, { Mod = SI, ...over } = {}) {
  const at = path.join(ROOT, `run-${++folders}`), warned = []; fs.mkdirSync(path.join(at, 'data'), { recursive: true }); fs.mkdirSync(path.join(at, 'home'));
  const x = Mod.create({ dataDir: path.join(at, 'data'), homeDir: path.join(at, 'home'), log: { log() { }, error() { }, warn: (l) => warned.push(String(l)) }, exitHook: false, bootDelayMs: 1e9, liveDebounceMs: 1, workerFile: STAND_IN, ...(portion ? { livePortion: { ...EVER, ...portion } } : {}), ...over });
  try {
    x.start(); await x.call('told', {}).catch(() => null);   // the real one knows no such ask
    return await scene({
      x, warned, told: async (...ops) => (await x.call('told', {})).filter((t) => !ops.length || ops.includes(t.op)), refuse: (cards) => x.call('refuse', cards), slow: (ms) => x.call('slow', { ms }),
      /** the walks asked for so far are over (none runs, none waits), or `turns` turns went by with no portion at the worker; `each`: called at every turn meanwhile */
      over: async (chats, { flushes = 1, turns = 200000, each = () => { }, when = () => true } = {}) => { for (let i = 0; i < turns;) { await nextTurn(); if (!x.stats().liveQueued) i++; each(x.stats()); if (!x.stats().liveWalks && chats.every((c) => c.s._searchIx && c.s._searchIx.flushes >= flushes) && when()) return true; } return false; },
    });
  } finally { await x.close({ final: true }); }
}
const sentOf = (told) => told.filter((t) => t.op === 'appendMessages' && !t.refused).flatMap((t) => t.mids), once = (ids, cards) => J([...ids].sort()) === J(cards.map((c) => c.id).sort());

console.log('§1 one turn\'s share');
{
  const cards = async (Mod) => door({ cards: 500 }, async (d) => { const c = chat('a', many(12000)); c.names.clear(); d.x.noteLive(c.s); const over = await d.over([c]), byName = [...c.names.values()].map((x) => x.size).filter((n) => n > 500), told = await d.told('appendMessages'); return { over, most: c.most(), byName, batches: told.length, largest: Math.max(...told.map((t) => t.mids.length)), all: once(sentOf(told), c.mm().messages), inOrder: J(sentOf(told)) === J(c.mm().messages.map((m) => m.id)), refused: d.x.stats().liveRefused || 0, warned: d.warned.length }; }, { Mod });
  const now = await cards(SI), whole = await cards(red('no-bound', ['const full = () => looked >= livePortion.cards || chars >= livePortion.chars || turnClock() - t0 >= livePortion.ms;', 'const full = () => false;']));
  ok(J(now) === J({ over: true, most: 500, byName: [12000], batches: 24, largest: 500, all: true, inOrder: true, refused: 0, warned: 0 }), 'twelve thousand cards behind a start: no turn asks the state of more than its five hundred, nothing is refused, each card is sent once, in the list\'s order; and one turn alone, the last, goes over all their names', now);
  ok(whole.over && whole.most === 12000 && whole.batches === 1, 'RED (no bound): one turn looks at all twelve thousand', whole);
  const chars = await door({ chars: 10000 }, async (d) => { const c = chat('a', many(200, (i) => ({ text: i === 57 ? 'x'.repeat(1024 * 1024) : 'y'.repeat(1000) }))); d.x.noteLive(c.s); await d.over([c]); const told = await d.told('appendMessages'), long = told.filter((t) => t.mids.includes('a:c57')); return { all: once(sentOf(told), c.mm().messages), most: Math.max(...told.filter((t) => !long.includes(t)).map((t) => t.chars)), long: long.map((t) => [t.mids.length, t.chars]) }; });
  ok(chars.all && chars.most === 10000 && J(chars.long) === J([[8, 7000 + 64 * 1024]]), 'by the characters it hands over: ten messages of a thousand and no more; a message of a megabyte ends its portion, and 64 KiB of it are handed over', chars);
  let clock = 0;
  const ms = await door({ ms: 50 }, async (d) => { const c = chat('a', many(400)); d.x.noteLive(c.s); await d.over([c]); const told = await d.told('appendMessages'); return { all: once(sentOf(told), c.mm().messages), most: c.most(), batches: told.length }; }, { turnClock: () => clock++ });
  ok(ms.all && ms.most === 50 && ms.batches === 8, 'by its milliseconds: the door\'s clock goes one on at every look, and a turn of fifty takes fifty cards', ms);
  // …and THE HUB'S OWN BOUNDS, handed in by nobody: they may be met early (its clock is real), never passed
  const own = async (text) => door(null, async (d) => { const c = chat('a', many(12000, () => (text ? { text } : {}))); d.x.noteLive(c.s); const over = await d.over([c]), told = await d.told('appendMessages'); return { over, most: c.most(), batches: told.length, chars: Math.max(...told.map((t) => t.chars)), all: once(sentOf(told), c.mm().messages) }; });
  const short = await own(''), long = await own('y'.repeat(1000)), at = await door({ ms: 0 }, async (d) => { const c = chat('a', many(40)); d.x.noteLive(c.s); const over = await d.over([c]); return { over, most: c.most(), batches: (await d.told('appendMessages')).length }; });
  ok(J(SI.PORTION) === J({ cards: 1000, ms: 10, chars: 512 * 1024 }) && [short, long].every((r) => r.over && r.all && r.most <= 1000 && r.chars <= (512 + 64) * 1024) && short.batches >= 12 && long.batches >= 21, 'the hub\'s own bounds hold with none handed in: a thousand cards, half a million characters and one card more at most', { short, long });
  ok(J(at) === J({ over: true, most: 1, batches: 40 }), '…and it has a clock of its own: with no milliseconds to spend, a turn takes its one card', at);
  const none = await door({ cards: 1 }, async (d) => { const c = chat('a', many(40, () => ({ role: 'tool' }))); d.x.noteLive(c.s); const over = await d.over([c]); return { over, most: c.most(), told: (await d.told('appendMessages')).length }; });
  ok(none.over && none.most === 1 && none.told === 0, 'cards with no words for the index: looked at in portions as well, and nothing is handed over', none);
}

console.log('§2 one walk a conversation');
{
  // an open card at the head holds the cursor there: a second walk would begin at it again. A card comes behind each of the first 25 portions
  const walked = async (Mod) => door({ cards: 100 }, async (d) => {
    const c = chat('a', [{ id: 'open', status: 'streaming' }, ...many(3000)]); let more = 0, reached = null; await d.slow(1); d.x.noteLive(c.s);
    const over = await d.over([c], { flushes: 2, each: (st) => { const n = st.portions || 0; if (n === 25 && reached === null) reached = c.s._searchIx.sent.size; if (n > more && n <= 25) { more++; c.add(c.mm().messages.length, { id: `new${more}` }); d.x.noteLive(c.s); } } });
    const told = await d.told('appendMessages'), got = c.mm().messages.filter((m) => m.st === 'complete');
    return { over, reached, more, looks: c.all(), batches: told.length, all: once(sentOf(told), got), last: told.at(-1).mids.slice(-25).every((id) => id.startsWith('a:new')) };
  }, { Mod });
  const now = await walked(SI), two = await walked(red('second-walk', ['      if (running) { running.noted = true; return; }\n', ''], ['    if (walks.has(session)) { walks.get(session).noted = true; return; }\n', ''], ['      if (walks.delete(session)) walks.set(session, w);   // behind the others for its next one\n', '']));
  ok(J(now) === J({ over: true, reached: 2499, more: 25, looks: 2 * 3026, batches: 31, all: true, last: true }), 'cards that come while the portions run are met by the walk that runs, its last portion behind them; one more walk follows it, for what came behind that, and sends nothing', now);
  ok(two.reached !== null && two.reached < 2499, `RED (a second walk): each card that comes begins the list anew at its open card: ${two.reached} cards sent after 25 portions, not 2499`, two);
}

{
  const next = await door({ cards: 100 }, async (d) => {
    const c = chat('a', many(600)); d.x.noteLive(c.s); await d.over([c]); const looks = [c.all()], sent = async () => (await d.told('appendMessages')).at(-1).mids, last = [];
    for (const [n, k] of [[2, 'more'], [3, 'late']]) { c.add(c.mm().messages.length, { id: k }); d.x.noteLive(c.s); await d.over([c], { flushes: n }); looks.push(c.all()); last.push(await sent()); if (n === 2) { c.mm().messages.splice(0, 250); c.mm().cut += 250; } }
    return { looks, last };
  });
  ok(J(next) === J({ looks: [600, 601, 602], last: [['a:more'], ['a:late']] }), 'a walk begins where the last one ended: a card that comes behind six hundred costs one look, and one look behind a head that was trimmed since', next);
}

console.log('§3 the heal goes last');
{
  const behind = (Mod) => door({ cards: 10 }, async (d) => {
    const c = chat('a', [{ id: 'h:typed', role: 'user' }, { id: 's7', role: 'system' }, { id: 'n:3', role: 'user' }, ...many(35), { id: 'h:late', role: 'user' }, { id: 'u:known', role: 'user' }]);
    await d.refuse({ 'a:c12': 1, 'a:c30': 1 }); d.x.noteLive(c.s); const over = await d.over([c], { flushes: 3 }), first = await d.told();   // one of a portion in the middle, one of the last
    c.add(c.mm().messages.length, { id: 'more' }); d.x.noteLive(c.s); await d.over([c], { flushes: 4 });
    return { over, order: first.map((t) => (t.op === 'appendMessages' ? (t.refused ? 'refused' : 'rows') : t.op)), keep: first.at(-1).mids, all: once(sentOf(await d.told()), c.mm().messages.filter((m) => m.role !== 'system')), healed: (await d.told('healTypedRows')).length };
  }, { Mod });
  const heals = await behind(SI), beside = await behind(red('heal-beside', ['    if (rows) rows.then(behind, ', '    if (w.over) endWalk(session, w);\n    if (rows) rows.then(behind, ']));
  ok(heals.over && J(heals.order) === J(['rows', 'refused', 'rows', 'rows', 'refused', 'rows', 'healTypedRows']) && heals.all && heals.healed === 1, 'behind the last portion\'s answer, once: not at the end of a walk that was broken off, not behind a last portion that was refused, and not again at the next flush', heals);
  ok(beside.over && beside.healed === 1 && beside.order.indexOf('healTypedRows') < beside.order.lastIndexOf('rows'), 'RED (asked beside the last portion, not behind its answer): that portion is refused, the heal is spent, and the rows go behind it', beside);
  ok(J(heals.keep) === J(['a:h:typed', 'a:n:3 1000', 'a:h:late']), 'the names it says stand: the typed ones and the ones of no record, not a record\'s nor another\'s', heals.keep);
}

console.log('§4 the list changes between two portions');
{
  /** `change` runs once, behind the portion `at`; → each card of the list that stands, sent once? */
  const changed = async (cards, at, change, { Mod = SI, flushes = 1, setUp = () => { }, when = () => true } = {}) => door({ cards: 100 }, async (d) => {
    const c = chat('a', cards); let done = false; setUp(c); await d.slow(2); d.x.noteLive(c.s);
    const over = await d.over([c], { flushes, when: () => when(c), each: (st) => { if (!done && st.portions === at) { done = true; change(c, d.x); } } }), told = await d.told(), sent = sentOf(told), kept = d.x.stats().liveKept || 0, stand = c.mm().messages.filter((m) => m.st === 'complete');
    return { over, done, missing: stand.filter((m) => !sent.includes(m.id)).map((m) => m.id), twice: sent.length - new Set(sent).size, kept, told, sent };
  }, { Mod });
  const whole = (r) => r.over && r.done && r.missing.length === 0 && r.twice === 0, say = ({ told, sent, ...r }) => ({ ...r, sent: sent.length });
  const anew = await changed(many(600), 3, (c) => { c.s._normalizer = c.list(many(450, (i) => ({ id: `new${i}` }))); c.s._normEpoch++; });
  ok(whole(anew) && anew.sent.length === 300 + 450 && anew.told.filter((t) => t.op === 'healTypedRows').length === 1 && anew.told.at(-1).op === 'healTypedRows', 'a history laid anew: the walk goes on over the new list from its first card, and heals once, behind it', say(anew));
  const last = await changed(many(150), 2, (c) => { c.s._normalizer = c.list(many(20, (i) => ({ id: `new${i}` }))); c.s._normEpoch++; });
  ok(whole(last) && last.sent.length === 150 + 20, 'laid anew behind the last portion: walked at once, not at the next message', say(last));
  // …as the hub lays it anew (src/normalizers.js rebuildHistory): an empty list, `_rebuildQueue` standing while it is filled; no record comes behind it. It is filled once no walk runs, so that a walk that took the empty list for a whole one is over
  const filled = (Mod, before = () => { }) => changed([{ id: 'h:one', role: 'user' }, ...many(600)], 2, (c, x) => {
    before(c, x); const mm = c.s._normalizer = c.list([]); c.s._normEpoch++; c.s._rebuildQueue = [];
    (async () => { while (x.stats().liveWalks) await nextTurn(); for (const one of [{ id: 'u:one', role: 'user' }, ...many(700, (i) => ({ id: `new${i}` }))]) { c.add(mm.messages.length, one); if (mm.messages.length % 50 === 0) await nextTurn(); } c.s._rebuildQueue = null; })();
  }, { Mod, when: (c) => c.s._rebuildQueue === null && c.s._searchIx.mm === c.s._normalizer });
  const heals = (r) => r.told.map((t, i) => (t.op === 'healTypedRows' ? i : -1)).filter((i) => i >= 0), renamed = (c, x) => { CL.rekeyCard(c.mm(), 'a:h:one', 'a:u:one', c.s); x.noteRekeys(c.s, [{ from: 'a:h:one', to: 'a:u:one' }]); };
  const slow = await filled(SI), moves = await filled(SI, renamed), half = red('half-a-list', ['    if (session._rebuildQueue) { w.over = w.broken = w.noted = true; return null; }\n', '']), took = await filled(half), spent = await filled(half, renamed);
  ok(whole(slow) && slow.sent.length === 200 + 701 && J(heals(slow)) === J([slow.told.length - 1]), 'laid anew as an empty list that is filled a slice a turn, and no record behind it: the walk waits till it is whole, every card of it is sent, and it heals once, behind them', say(slow));
  ok(whole(moves) && J(moves.told.filter((t) => t.op === 'rekeyMessages').map((t) => t.mids)) === J([['a:h:one > a:u:one']]), '…and a card that took its record\'s name just before: its row is moved once the new list knows it', say(moves));
  ok(took.over && took.done && took.missing.length === 701 && heals(took).length === 1 && spent.done && !spent.told.some((t) => t.op === 'rekeyMessages'), 'RED (half a list): the empty list is taken for the whole: its cards are sent by nobody, the heal is spent on nothing, and the move is forgotten', { took: say(took), spent: say(spent) });
  const resend = (Mod) => changed(many(600), 3, (c) => { c.s._searchIx.again = c.mm().messages.slice(5, 8); c.s._normalizer = c.list(many(450, (i) => (i ? { id: `new${i}` } : { id: 'c6' }))); c.s._normEpoch++; }, { Mod });
  const owed = await resend(SI), forgot = await resend(red('resend-forgotten', ["      if (left.length) { keepFor(host + '|' + sid, left); counts.liveKept = (counts.liveKept || 0) + left.length; }\n", '']));
  ok(owed.over && owed.missing.length === 0 && owed.twice === 1 && owed.kept === 2 && owed.sent.filter((id) => id === 'a:c6').length === 2, 'three cards that were to be sent again as the list was laid anew: the one it holds is sent, the two it does not are kept for the backfill', say(owed));
  ok(forgot.over && forgot.kept === 0, 'RED (the ones the new list does not hold forgotten): their rows are dropped, and nobody reads them again', say(forgot));
  const waited = (Mod) => changed(many(600), 3, (c) => { const mm = c.mm(), cur = c.s._searchIx, three = mm.messages.slice(5, 8); for (const m of three) cur.sent.delete(m.id); cur.again = three; mm.messages.splice(6, 1); mm.messageIndex.delete('a:c6'); }, { Mod });
  const left = await waited(SI), unasked = await waited(red('again-unasked', ["      if (mm.messageIndex && !mm.messageIndex.has(m.id)) { keepFor(host + '|' + sid, [m.id]); counts.liveKept = (counts.liveKept || 0) + 1; continue; }", '']));
  const times = (r, id) => r.sent.filter((x) => x === id).length;
  ok(left.over && left.missing.length === 0 && times(left, 'a:c5') === 2 && times(left, 'a:c7') === 2 && times(left, 'a:c6') === 1 && left.kept === 1, 'three cards wait to be sent again and one of them leaves the list meanwhile: the two are sent, the one is kept for the backfill', say(left));
  ok(unasked.over && times(unasked, 'a:c6') === 2 && unasked.kept === 0, 'RED (the list not asked once more): a card it does not hold is sent', say(unasked));
  // a list laid anew SHORTER (from the ring alone) cuts the walk of the one before: what that one had not reached stands on no list, and the backfill passes over a live conversation whose file it has read
  const cutOff = async (at, Mod = SI) => { let c = null; return door({ cards: 100 }, async (d) => {
    const anew = () => { c.s._normalizer = c.list(many(20, (i) => ({ id: `ring${i}` }))); c.s._normEpoch++; }; let done = false;
    c = chat('a', many(600)); await d.slow(2); d.x.noteLive(c.s);
    await d.over([c], { each: (st) => { if (at && !done && st.portions === at) { done = true; anew(); } } });
    if (!at) { anew(); d.x.noteLive(c.s); }
    const over = await d.over([c], { when: () => c.s._searchIx.mm === c.mm() }); for (let i = 0; i < 2; i++) await d.x.backfill('the suite');
    return { over, reads: (await d.told('indexConversation')).map((t) => (t.live ? 'passed over' : 'read')) };
  }, { Mod, listConversations: async () => [{ sid: 'a', host: '', backend: 'claude', cwd: '' }], activeSessions: () => new Map([['w', c.s]]) }); };
  const short = await cutOff(3), after = await cutOff(0), none = await cutOff(3, red('cut-unread', ["      if (cur && cur.walking) { keepFor(host + '|' + sid, []); counts.walksCut = (counts.walksCut || 0) + 1; }", '']));
  ok(J([short, after]) === J([{ over: true, reads: ['read', 'passed over'] }, { over: true, reads: ['passed over', 'passed over'] }]), 'a walk that a new list cut off: the backfill reads the conversation\'s file whole, once; one laid anew behind the end of a walk asks for no read', { short, after });
  ok(none.over && J(none.reads) === J(['passed over', 'passed over']), 'RED (nobody told): what the walk had not reached is found by nobody while the conversation runs', none);
  const cut = await changed(many(600), 3, (c) => { c.mm().messages.splice(0, 250); c.mm().cut += 250; });
  ok(whole(cut) && cut.sent.length === 600, 'its head trimmed: the walk\'s place is a position, and no card is passed', say(cut));
  // …as the hub trims it (src/server/history-trim.js): not while a walk of several portions runs, for the door says 0 till that one's end; and the names of what left are forgotten at the next flush
  const trimmed = (Mod) => door({ cards: 100 }, async (d) => {
    const c = chat('a', many(600)), mm = c.mm(), said = new Set(); d.x.noteLive(c.s); const over = await d.over([c], { each: (st) => { if (st.liveWalks && c.s._searchIx) said.add(d.x.sentTo(c.s)); } }), whole = d.x.sentTo(c.s);
    for (const m of mm.messages.splice(0, 250)) mm.messageIndex.delete(m.id); mm._headCut = mm.cut += 250; d.x.noteLive(c.s); const then = await d.over([c], { flushes: 2 }), cur = c.s._searchIx;
    return { over: over && then, said: [...said], whole, names: [cur.sent.size, cur.walked.size], to: d.x.sentTo(c.s) };
  }, { Mod });
  const lets = await trimmed(SI), keeps = await trimmed(red('names-kept', ['    if (mm.messageIndex) M.forgetLeft(cur, mm._headCut || 0, (id) => mm.messageIndex.has(id));   // the oldest cards left the list (a floor)\n', ''], ['&& !cur.strayed ? cur.from : 0;', '? cur.from : 0;']));
  ok(J(lets) === J({ over: true, said: [0], whole: 600, names: [350, 350], to: 600 }), 'its oldest cards let go behind a walk: how far the index was handed the list is 0 while the portions run and the whole of it behind them; the names of what left go at the next flush', lets);
  ok(keeps.over && J(keeps.names) === '[600,600]' && keeps.said.some((n) => n > 0), 'RED (the names kept, and the place said while the walk runs): a list let go of holds every name it ever sent', keeps);
  const gone = await changed(many(600), 3, (c) => { c.mm().messages.splice(10, 40); });
  ok(whole(gone), 'cards gone from the middle, all behind them forty up: the ones that slipped below the walk\'s place are sent too', say(gone));
  const typed = await changed([{ id: 'h:one', role: 'user' }, ...many(400), { id: 'h:two', role: 'user' }], 2, (c, x) => { for (const k of ['one', 'two']) CL.rekeyCard(c.mm(), `a:h:${k}`, `a:u:${k}`, c.s); x.noteRekeys(c.s, [{ from: 'a:h:one', to: 'a:u:one' }, { from: 'a:h:two', to: 'a:u:two' }]); }, { flushes: 2 });
  const moved = typed.told.findIndex((t) => t.op === 'rekeyMessages'), rows = typed.told.map((t, i) => (t.op === 'appendMessages' ? i : -1)).filter((i) => i >= 0);
  ok(typed.over && J(typed.told[moved].mids) === J(['a:h:one > a:u:one', 'a:h:two > a:u:two']) && moved > rows[0] && moved < rows.at(-1) && typed.sent.includes('a:h:one') && !typed.sent.includes('a:u:one') && typed.sent.includes('a:u:two') && !typed.sent.includes('a:h:two') && typed.sent.length === 402,
    'two typed messages take their record\'s name: the one sent already has its row moved before the walk\'s last rows go, the one to come goes under its new name alone', say(typed));
  const waits = (c) => { c.mm()._afloat = c.mm().messages.slice(-2); };
  const above = await changed([...many(50), { id: 'w1', role: 'user' }, { id: 'w2', role: 'user' }], 1, (c, x) => { c.add(50, { id: 'placed' }); x.noteLive(c.s); }, { setUp: waits, flushes: 2 });
  ok(whole(above) && above.sent.length === 53, 'a card placed above the messages that wait, when all of them were taken: the next walk begins there and sends it', say(above));
  const slipped = (Mod) => door({ cards: 1000 }, async (d) => { const c = chat('a', many(600, (i) => (i === 550 ? { status: 'streaming' } : {}))); d.x.noteLive(c.s); await d.over([c]); c.mm().messages.splice(10, 2); c.mm().messages.find((m) => m.id === 'a:c550').st = 'complete'; d.x.noteLive(c.s); const over = await d.over([c], { flushes: 2 }); return { over, last: (await d.told('appendMessages')).at(-1).mids }; }, { Mod });
  const slips = await slipped(SI), below = await slipped(red('slipped', ['if (cur.heldBy && !(first && first.id === cur.heldBy)) cur.strayed = true;', '']));
  ok(J(slips) === J({ over: true, last: ['a:c550'] }), 'an open card the cursor stood at, two cards gone from above it before it ended: found and sent', slips);
  ok(below.over && below.last.length > 1, 'RED (its place not asked): the next walk begins behind it, and it is never sent', { over: below.over, last: below.last.length });
  const lands = (c) => { const mm = c.mm(), [w] = mm.messages.splice(mm.messages.length - 2, 1); mm.messages.splice(20, 0, w); mm._afloat = mm.messages.slice(-1); };
  const landed = await changed([...many(600), { id: 'w1', role: 'user' }, { id: 'w2', role: 'user' }], 3, lands, { setUp: waits });
  ok(whole(landed) && landed.sent.length === 602, 'a message that waited lands above the walk\'s place: the look through the list at its end finds it', say(landed));
  const passed = await changed([...many(600), { id: 'w1', role: 'user' }, { id: 'w2', role: 'user' }], 3, lands, { setUp: waits, Mod: red('no-last-look', ['const at = cur.strayed ? M.unmetAt(mm.messages || [], cur.walked, w.open) : -1;', 'const at = -1;']) });
  ok(passed.over && J(passed.missing) === J(['a:w1']), 'RED (no last look): the walk\'s place passes that message, and nobody sends it', say(passed));
  const opens = many(600, (i) => (i === 30 ? { status: 'pending' } : {})), ends = (c, x) => { c.mm().messages[30].st = 'complete'; x.noteLive(c.s); };
  const ended = await changed(opens, 4, ends, { flushes: 2 });
  ok(whole(ended) && ended.sent.length === 600, 'an open card the walk went by has ended: the cursor waited at it, and the next walk sends it', say(ended));
  const lost = await changed(opens, 4, ends, { flushes: 2, Mod: red('cursor-passes', ['cur.from = Math.min(posOf(mm, walk.from), w.low);', 'cur.from = posOf(mm, walk.from);']) });
  ok(lost.over && J(lost.missing) === J(['a:c30']), 'RED (a cursor that passes a card): the open card of an earlier portion is never sent', say(lost));
}

console.log('§5 a refusal is the portion\'s alone');
{
  const run = async (no, flushes) => door({ cards: 100 }, async (d) => {
    const c = chat('a', many(1000)); await d.refuse(no); d.x.noteLive(c.s);
    const over = await d.over([c], { flushes }), told = await d.told(), rows = told.filter((t) => t.op === 'appendMessages'), st = d.x.stats();
    return { over, refused: rows.filter((t) => t.refused).map((t) => `${t.mids[0]} ${t.mids.length}`), sent: sentOf(told).length, twice: sentOf(told).length - new Set(sentOf(told)).size, owed: st.liveRefused, kept: st.liveKept || 0, heals: told.filter((t) => t.op === 'healTypedRows').length, last: told.at(-1).op };
  });
  const two = await run({ 'a:c250': 2 }, 3), six = await run({ 'a:c250': 6 }, 6), each = await run({ 'a:c250': 3, 'a:c550': 3 }, 7), at = 'a:c200 100', far = 'a:c500 100';
  ok(J(two) === J({ over: true, refused: [at, at], sent: 1000, twice: 0, owed: 200, kept: 0, heals: 1, last: 'healTypedRows' }), 'refused twice: that portion alone is sent again, nothing before it, and the walk goes on to its end and its heal', two);
  ok(J(six) === J({ over: true, refused: [at, at, at, at, at, at], sent: 900, twice: 0, owed: 600, kept: 100, heals: 1, last: 'healTypedRows' }), 'refused six times: that portion is kept for the backfill, and every other card is sent', six);
  ok(J(each) === J({ over: true, refused: [at, at, at, far, far, far], sent: 1000, twice: 0, owed: 600, kept: 0, heals: 1, last: 'healTypedRows' }), 'two portions refused three times each: the tries are a portion\'s own, and neither is given up', each);
  // a turn that throws behind the cards it took (here where it asks what is kept for the older pages)
  const thrown = (Mod) => door({ cards: 100 }, async (d) => { const c = chat('a', many(10)); let n = 0; c.mm().olderDues = { values() { if (n++ < 2) throw new Error('made up'); return [].values(); } }; d.x.noteLive(c.s); const over = await d.over([c], { when: () => n >= (Mod ? 1 : 3) }); for (let i = 0; i < 60; i++) { await nextTurn(); await d.told(); } return { over, asked: n, all: once(sentOf(await d.told()), c.mm().messages), owed: d.x.stats().liveRefused || 0 }; }, { Mod });
  const taken = await thrown(), dropped = await thrown(red('thrown-dropped', ['    try { oweLive(session, w.cur, out, outCards); } catch { }\n', '']));
  ok(J(taken) === J({ over: true, asked: 3, all: true, owed: 20 }), 'a portion that threw: what it had taken is owed, and the third walk sends it', taken);
  ok(dropped.over && dropped.asked === 1 && !dropped.all, 'RED (what it had taken dropped): marked as sent, sent by nobody', dropped);
}

console.log('§6 what the older pages lay');
{
  const pages = await door({ cards: 25 }, async (d) => {
    const c = chat('a', many(10)), ring = [], T = Date.UTC(2026, 11, 22, 6);
    for (let n = 1; n <= 60; n++) { const group = { id: `g-0000000${n % 9}`, name: 'the shed', at: T + n * 1000, from: 'Ada' }; GC.ringAdd(ring, { k: GC.cardKey(group), at: T + n * 1000, card: { fromName: 'Ada', text: `the lamp of shelf ${n}`, group, shownAt: T + n * 1000 } }); }
    const dues = c.mm().olderDues = Object.assign(new Map(), { rev: 0 });
    GC.ringCards(ring).forEach((b, i) => { const id = GC.cardId('a', b.group); dues.set(id, { id, c: b, at: T, came: T, rev: i + 1 }); }); dues.rev = dues.size;
    const ids = [...dues.keys()]; await d.refuse({ [ids[20]]: 1 }); d.x.noteLive(c.s);
    const over = await d.over([c], { flushes: 2 }), told = await d.told('appendMessages', 'dropMessages'), rows = told.filter((t) => t.op === 'appendMessages');
    c.add(10, { id: 'more' }); d.x.noteLive(c.s); await d.over([c], { flushes: 3 }); const then = (await d.told('appendMessages')).slice(rows.length);
    return { over, dues: ids.length, sizes: rows.map((t) => `${t.mids.length}${t.refused ? ' refused' : ''}`), all: ids.every((id) => sentOf(told).filter((m) => m === id).length === 1), first: told.every((t, i) => t.op !== 'dropMessages' || (told[i + 1].op === 'appendMessages' && J(told[i + 1].mids.filter((m) => dues.has(m))) === J(t.mids))), then: then.map((t) => t.mids) };
  });
  ok(pages.over && pages.dues === 60 && J(pages.sizes) === J(['25', '25 refused', '25', '20']) && pages.all && pages.first && J(pages.then) === J([['a:more']]), 'sixty cards kept for the older pages go in portions of the same share, behind the list, each portion\'s older rows taken out before it; a refused portion\'s are sent again, those before it are not; the next flush sends none', pages);
  // one kept card whose drawing throws, and one card of the list whose text does
  const bad = (flushes, Mod) => door({ cards: 100 }, async (d) => {
    const c = chat('a', many(10)), T = Date.UTC(2026, 11, 22, 6), group = (n) => ({ id: `g-0000001${n}`, name: 'the shed', at: T + n * 1000, from: 'Ada' }), ring = [];
    for (const n of [1, 2, 3]) GC.ringAdd(ring, { k: GC.cardKey(group(n)), at: T + n * 1000, card: { fromName: 'Ada', text: `the lamp of shelf ${n}`, group: group(n), shownAt: T + n * 1000 } });
    const dues = c.mm().olderDues = Object.assign(new Map(), { rev: 3 }); GC.ringCards(ring).forEach((b, i) => { const id = GC.cardId('a', b.group), due = { id, c: b, at: T, came: T, rev: i + 1 }; if (i === 1) Object.defineProperty(due, 'c', { get() { throw new Error('made up'); } }); dues.set(id, due); });
    if (!Mod) Object.defineProperty(c.mm().messages[4], 'content', { get() { throw new Error('made up'); } });
    d.x.noteLive(c.s); const over = await d.over([c], { flushes }); c.add(10, { id: 'more' }); d.x.noteLive(c.s); const then = await d.over([c], { flushes: 2 * flushes }), sent = sentOf(await d.told());
    return { over: over && then, dues: dues.size, sent: sent.length, more: sent.includes('a:more'), said: d.warned.filter((l) => /^\[search-index\] 1 message\(s\) could not be made ready/.test(l)).length };
  }, Mod ? { Mod } : {});
  const passes = await bad(1), ends = await bad(6, red('no-pass', ['if (put(card)) own.push(card.id); } catch { unmade(); }', 'if (put(card)) own.push(card.id); } finally { }']));
  ok(J(passes) === J({ over: true, dues: 3, sent: 9 + 2 + 1, more: true, said: 1 }), 'a kept card that cannot be drawn and a message whose text cannot be made: passed, said in one line, and everything beside them and behind them is sent', passes);
  ok(ends.over && ends.dues === 3 && !ends.more, 'RED (the kept card not passed): it throws at every walk, and no later message is ever sent', ends);
}

console.log('§7 six conversations');
{
  const together = (Mod) => door({ cards: 200 }, async (d) => {
    const looks = new Map(), chats = [...'abcdef'].map((k) => chat(k, many(1000), looks)), most = { walks: 0 }; await d.slow(1); for (const c of chats) d.x.noteLive(c.s);
    const over = await d.over(chats, { each: (st) => { most.walks = Math.max(most.walks, st.liveWalks); } }), told = await d.told('appendMessages');
    return { over, ...most, atWorker: await d.x.call('most', {}), turn: chats[0].most(), order: told.map((t) => t.sid).join(''), all: chats.every((c) => once(sentOf(told.filter((t) => t.sid === c.s.backendSessionId)), c.mm().messages)) };
  }, { Mod });
  const six = await together(SI), crowd = await together(red('no-line', ['    if (portionOut || !walks.size) return;', '    if (!walks.size) return;']));
  const rounds = six.order.match(/.{6}/g) || [];
  ok(six.over && six.all && six.walks === 6 && six.atWorker === 1 && six.turn === 200 && rounds.length === 5 && rounds.every((r) => [...r].sort().join('') === 'abcdef'), 'at once: a portion of each in turn, one at the worker at a time, no turn takes more than its share, and every card of all six is sent', six);
  ok(crowd.atWorker > 1, 'RED (no line): portions stand at the worker beside each other', { atWorker: crowd.atWorker });
}

console.log('§8 the real worker');
{
  const real = await door({ cards: 300 }, async (d) => {
    const word = (i) => ({ 0: 'firstlantern', 700: 'middlelantern', 1499: 'lastlantern' })[i] || 'plain', c = chat('0f5e1a00-0000-4000-8000-0000000de101', many(1500, (i) => ({ id: `u:${i}`, text: `${word(i)} words ${i}` })));
    d.x.noteLive(c.s); const over = await d.over([c]), st = d.x.stats(), hits = []; for (const i of [0, 700, 1499]) hits.push((await d.x.search({ q: word(i) })).hits.map((h) => h.uuid).join());
    return { over, portions: st.portions, appended: st.appended, hits };
  }, { workerFile: REAL }).catch((e) => ({ fault: String((e && e.message) || e) }));
  ok(J(real) === J({ over: true, portions: 5, appended: 1500, hits: ['u:0', 'u:700', 'u:1499'] }), 'a list of five portions stands in the index whole: found by its first, its middle and its last words', real);
  // «continue», typed twice: the second card takes its record's name while the last portion is at the worker. The index has it by its old name, which no card holds any more, and the first one says the same words
  const typedTwice = (Mod) => door({ cards: 1000 }, async (d) => {
    const sid = '0f5e1a00-0000-4000-8000-0000000de102', c = chat(sid, [{ id: 'u:first', role: 'user', text: 'continue' }, ...many(5), { id: 'h:again', role: 'user', text: 'continue' }]), from = `${sid}:h:again`, to = `${sid}:u:again`;
    d.x.call('hold', {}).catch(() => { }); d.x.noteLive(c.s); for (let i = 0; i < 200000 && !d.x.stats().liveQueued; i++) await nextTurn();
    const out = d.x.stats().liveQueued; CL.rekeyCard(c.mm(), from, to, c.s); d.x.noteRekeys(c.s, [{ from, to }]); d.x.call('go', {}).catch(() => { });
    const over = await d.over([c], { flushes: 2 }), hits = (await d.x.search({ q: 'continue' })).hits.map((h) => h.uuid).sort(); return { over, out, hits, healed: d.x.stats().typedHealed || 0 };
  }, { Mod, workerFile: HELD }).catch((e) => ({ fault: String((e && e.message) || e) }));
  const both = await typedTwice(SI), one = await typedTwice(red('heal-first', ['          if (cur.moves && cur.moves.length) moveRows(session, cur, sidOf(session));\n', '']));
  ok(J(both) === J({ over: true, out: 7, hits: ['u:again', 'u:first'], healed: 0 }), 'a message typed twice, its second card named by its record while the last portion was out: found twice', both);
  ok(J(one) === J({ over: true, out: 7, hits: ['u:first'], healed: 1 }), 'RED (the heal before the move): the second one\'s row goes for a double, and it is found once', one);
}
beating = false;
report();
