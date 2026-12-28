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
//   §6 WHAT THE OLDER PAGES LAY, in portions too, a refused one's sent again; one that cannot be drawn holds back none behind it (reds: a question between a portion's older rows' going and their coming back; the ones that were taken owed with a share refused behind them; it ends every later flush)
//   §7 SIX CONVERSATIONS stand one behind the other, one portion at the worker (red: no line)
//   §8 the real worker: a list of several portions is found by its first, middle and last words; a message typed twice, whose second card takes its record's name while the last portion is out, is found twice (red: the
//      heal before its move)
//   §9 WHAT THE INDEX HAS ALREADY is not handed over again (row B-07ae): the first walk asks by the names, and the words of the missing ones go, one turn's share a portion (reds: nobody asked; a card of no record asked for; what is over
//      a share forgotten; what was asked for forgotten beside a refusal; the list said to be handed over while the question is out; a card that left meanwhile told to nobody; a count of refusals begun anew by what goes beside the question,
//      or carried past a share that stands by now; a place named twice; what was missing dropped by a throw, or not kept at the sixth; a list that changed not looked through at the end; no line behind a share); over the real worker, a second start of the hub
//   §10 CARDS THAT STAND ABOVE A LIST AND WERE NEVER IN IT (主开发 r18345): asked for by their names; one that is missing keeps the conversation for the backfill (red: nobody told)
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
const ctl = new Int32Array(workerData.ctl), told = [], asked = []; let refused = {}, slow = 0, here = 0, most = 0, stands = new Set(), keeps = false, mute = false, twice = false;
const answer = (id, result) => parentPort.postMessage({ id, ok: true, result }), later = (f) => { if (slow) setTimeout(f, slow); else f(); };
parentPort.postMessage({ ev: 'state', state: 'ready', rows: 0, artifacts: 0, bytes: 0 });
parentPort.on('message', ({ id, op, payload }) => {
  if (op === 'close') { Atomics.store(ctl, 0, 1); Atomics.notify(ctl, 0); return; }
  if (op === 'told') { answer(id, told); return; }
  if (op === 'most') { answer(id, most); return; }
  if (op === 'refuse') { refused = payload; answer(id, true); return; }
  if (op === 'stands') { stands = new Set(payload.ids || []); keeps = payload.keeps === true; mute = payload.mute === true; twice = payload.twice === true; answer(id, true); return; }
  if (op === 'asked') { answer(id, asked); return; }
  if (op === 'missingOf') { asked.push(payload.mids); told.push({ op, sid: payload.sid, mids: payload.mids }); later(() => (mute ? parentPort.postMessage({ id, ok: false, error: { message: 'no answer (a stand-in worker)' } }) : answer(id, { missing: payload.mids.flatMap((m, i) => (stands.has(m) ? [] : twice ? [i, i] : [i])) }))); return; }
  if (op === 'slow') { slow = payload.ms; answer(id, true); return; }
  if (op === 'setCleared' || op === 'addCleared') { answer(id, {}); return; }
  const mids = op === 'appendMessages' ? payload.msgs.map((m) => m.mid) : op === 'rekeyMessages' ? payload.moves.map((x) => x.from + ' > ' + x.to) : payload.mids || payload.keep || [];
  const no = op === 'appendMessages' && mids.find((m) => refused[m] > 0);
  told.push({ op, sid: payload.sid, mids, chars: op === 'appendMessages' ? payload.msgs.reduce((n, m) => n + m.content[0].text.length, 0) : 0, ...(no ? { refused: true } : {}), ...(op === 'indexConversation' ? { live: payload.live } : {}) });
  if (op === 'appendMessages') most = Math.max(most, ++here);
  if (keeps && op === 'appendMessages' && !no) for (const m of mids) stands.add(m);
  if (no) { refused[no]--; later(() => { here--; parentPort.postMessage({ id, ok: false, error: { message: 'refused (a stand-in worker)' } }); }); return; }
  later(() => { if (op === 'appendMessages') here--; answer(id, op === 'appendMessages' ? { rows: mids.length } : op === 'healTypedRows' ? { healed: 0 } : op === 'healTypedAll' ? { done: true } : op === 'indexConversation' ? { parsed: true } : {}); });
});
`);

// ── the product's own worker, whose answers to a hand-over wait from «hold» to «go» ──
const REAL = path.join(REPO, 'src/search-index-worker.js'), HELD = path.join(ROOT, 'held-worker.cjs');
fs.writeFileSync(HELD, `'use strict';
const { parentPort } = require('worker_threads'), post = parentPort.postMessage.bind(parentPort), kept = [], rows = new Set(); let hold = false;
parentPort.postMessage = (m) => { if (hold && rows.has(m.id)) kept.push(m); else post(m); };
parentPort.on('message', (m) => { if (m.op === 'appendMessages') rows.add(m.id); if (m.op === 'hold') hold = true; if (m.op === 'go') { hold = false; for (const x of kept.splice(0)) post(x); } });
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
      x, warned, reads: async () => { for (let i = 0; i < 2; i++) await x.backfill('the suite'); return (await x.call('told', {})).filter((t) => t.op === 'indexConversation').map((t) => (t.live ? 'passed over' : 'read')); },
      told: async (...ops) => (await x.call('told', {})).filter((t) => !ops.length || ops.includes(t.op)), refuse: (cards) => x.call('refuse', cards), slow: (ms) => x.call('slow', { ms }),
      /** the walks asked for so far are over (none runs, none waits), or `turns` turns went by with no portion at the worker; `each`: called at every turn meanwhile */
      over: async (chats, { flushes = 1, turns = 200000, each = () => { }, when = () => true } = {}) => { for (let i = 0; i < turns;) { await nextTurn(); if (!x.stats().liveQueued) i++; each(x.stats()); if (!x.stats().liveWalks && chats.every((c) => c.s._searchIx && c.s._searchIx.flushes >= flushes) && when()) return true; } return false; },
    });
  } finally { await x.close({ final: true }); }
}
/** what a door is told of the one running conversation, for the backfill (`reads`) */
const running = (chatOf) => ({ listConversations: async () => [{ sid: 'a', host: '', backend: 'claude', cwd: '' }], activeSessions: () => new Map([['w', chatOf().s]]) });
const sentOf = (told) => told.filter((t) => t.op === 'appendMessages' && !t.refused).flatMap((t) => t.mids), once = (ids, cards) => J([...ids].sort()) === J(cards.map((c) => c.id).sort());

console.log('§1 one turn\'s share');
{
  const cards = async (Mod) => door({ cards: 500 }, async (d) => { const c = chat('a', many(12000)); c.names.clear(); d.x.noteLive(c.s); const over = await d.over([c]), byName = [...c.names.values()].map((x) => x.size).filter((n) => n > 500), told = await d.told('appendMessages'); return { over, most: c.most(), byName, batches: told.length, largest: Math.max(...told.map((t) => t.mids.length)), all: once(sentOf(told), c.mm().messages), inOrder: J(sentOf(told)) === J(c.mm().messages.map((m) => m.id)), refused: d.x.stats().liveRefused || 0, warned: d.warned.length }; }, { Mod });
  const now = await cards(SI), whole = await cards(red('no-bound', ['const full = () => looked >= livePortion.cards || chars >= livePortion.chars || turnClock() - t0 >= livePortion.ms;', 'const full = () => false;']));
  ok(J(now) === J({ over: true, most: 500, byName: [12000], batches: 24, largest: 500, all: true, inOrder: true, refused: 0, warned: 0 }), 'twelve thousand cards behind a start: no turn asks the state of more than its five hundred, nothing is refused, each card is sent once, in the list\'s order; and one turn alone, the last, goes over all their names', now);
  ok(whole.over && whole.most === 12000, 'RED (no bound): one turn looks at all twelve thousand', whole);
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
  const none = await door({ cards: 1 }, async (d) => { const c = chat('a', many(40, () => ({ role: 'tool' }))); d.x.noteLive(c.s); const over = await d.over([c]); return { over, most: c.most(), told: (await d.told('appendMessages', 'missingOf')).length }; });
  ok(none.over && none.most === 1 && none.told === 0, 'cards with no words for the index: looked at in portions as well, and nothing is handed over or asked for', none);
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
    return { over, order: first.filter((t) => t.op !== 'missingOf').map((t) => (t.op === 'appendMessages' ? (t.refused ? 'refused' : 'rows') : t.op)), keep: first.at(-1).mids, all: once(sentOf(await d.told()), c.mm().messages.filter((m) => m.role !== 'system')), healed: (await d.told('healTypedRows')).length };
  }, { Mod });
  const heals = await behind(SI), beside = await behind(red('heal-beside', ['    if (rows) rows.then(behind, ', '    if (w.over) endWalk(session, w);\n    if (rows) rows.then(behind, ']));
  ok(heals.over && J(heals.order) === J(['rows', 'rows', 'refused', 'rows', 'rows', 'refused', 'rows', 'healTypedRows']) && heals.all && heals.healed === 1, 'behind the last portion\'s answer, once: not at the end of a walk that was broken off, not behind a last portion that was refused, and not again at the next flush', heals);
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
    const over = await d.over([c], { when: () => c.s._searchIx.mm === c.mm() });
    return { over, reads: await d.reads() };
  }, { Mod, ...running(() => c) }); };
  const short = await cutOff(3), after = await cutOff(0), none = await cutOff(3, red('cut-unread', ["      if (cur && cur.walking) { keepFor(host + '|' + sid, []); counts.walksCut = (counts.walksCut || 0) + 1; }", '']));
  ok(J([short, after]) === J([{ over: true, reads: ['read', 'passed over'] }, { over: true, reads: ['passed over', 'passed over'] }]), 'a walk that a new list cut off: the backfill reads the conversation\'s file whole, once; one laid anew behind the end of a walk asks for no read', { short, after });
  ok(none.over && J(none.reads) === J(['passed over', 'passed over']), 'RED (nobody told): what the walk had not reached is found by nobody while the conversation runs', none);
  const cut = await changed(many(600), 3, (c) => { c.mm().messages.splice(0, 250); c.mm().cut += 250; });
  ok(whole(cut) && cut.sent.length === 600, 'its head trimmed: the walk\'s place is a position, and no card is passed', say(cut));
  // …as the hub trims it (src/server/history-trim.js): not while a walk of several portions runs, or one that asks, for the door says 0 till that one's end; and the names of what left are forgotten at the next flush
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
  ok(whole(above) && above.sent.length === 53, 'a card placed above the messages that wait, when all of them were taken: found and sent', say(above));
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
  const throwing = (times) => { const it = { c: chat('a', many(10)), n: 0 }; it.c.mm().olderDues = { values() { if (it.n++ < times) throw new Error('made up'); return [].values(); } }; return it; }, settled = async (d) => { for (let i = 0; i < 60; i++) { await nextTurn(); await d.told(); } };
  const thrown = (Mod) => door({ cards: 100 }, async (d) => { const it = throwing(2), { c } = it; d.x.noteLive(c.s); const over = await d.over([c], { when: () => it.n >= (Mod ? 1 : 3) }); await settled(d); return { over, asked: it.n, all: once(sentOf(await d.told()), c.mm().messages), owed: d.x.stats().liveRefused || 0 }; }, { Mod });
  const taken = await thrown(), dropped = await thrown(red('thrown-dropped', ['    try { oweLive(session, w.cur, out, outCards); } catch { }\n', '']));
  ok(J(taken) === J({ over: true, asked: 3, all: true, owed: 20 }), 'a portion that threw: what it had taken is owed, and the third walk sends it', taken);
  ok(dropped.over && dropped.asked === 1 && !dropped.all, 'RED (what it had taken dropped): marked as sent, sent by nobody', dropped);
  const ever = throwing(6), sixth = await door({ cards: 100 }, async (d) => {
    const { c } = ever; d.x.noteLive(c.s); const over = await d.over([c], { when: () => ever.n >= 6 }); await settled(d); const before = sentOf(await d.told()).length, kept = d.x.stats().liveKept, reads = await d.reads();
    return { over, before, kept, reads, after: await d.over([c], { when: () => ever.n >= 7 }), all: once(sentOf(await d.told()), c.mm().messages) };
  }, running(() => ever.c));
  ok(J(sixth) === J({ over: true, before: 0, kept: 10, reads: ['read', 'passed over'], after: true, all: true }), 'one that throws six times: what it had asked for is kept for the backfill, which reads the conversation\'s file once and hands the ten back', sixth);
}

console.log('§6 what the older pages lay');
{
  const older = (Mod, no = (ids) => ids[20]) => door({ cards: 25 }, async (d) => {
    const c = chat('a', many(10)), ring = [], T = Date.UTC(2026, 11, 22, 6);
    for (let n = 1; n <= 60; n++) { const group = { id: `g-0000000${n % 9}`, name: 'the shed', at: T + n * 1000, from: 'Ada' }; GC.ringAdd(ring, { k: GC.cardKey(group), at: T + n * 1000, card: { fromName: 'Ada', text: `the lamp of shelf ${n}`, group, shownAt: T + n * 1000 } }); }
    const dues = c.mm().olderDues = Object.assign(new Map(), { rev: 0 });
    GC.ringCards(ring).forEach((b, i) => { const id = GC.cardId('a', b.group); dues.set(id, { id, c: b, at: T, came: T, rev: i + 1 }); }); dues.rev = dues.size;
    const ids = [...dues.keys()]; await d.refuse({ [no(ids)]: 1 }); d.x.noteLive(c.s);
    const over = await d.over([c], { flushes: 2 }), told = await d.told('appendMessages', 'dropMessages', 'missingOf'), rows = told.filter((t) => t.op === 'appendMessages');
    c.add(10, { id: 'more' }); d.x.noteLive(c.s); await d.over([c], { flushes: 3 }); const then = (await d.told('appendMessages')).slice(rows.length);
    return { over, dues: ids.length, sizes: rows.map((t) => `${t.mids.length}${t.refused ? ' refused' : ''}`), all: ids.every((id) => sentOf(told).filter((m) => m === id).length === 1), first: told.every((t, i) => t.op !== 'dropMessages' || (told[i + 1].op === 'appendMessages' && J(told[i + 1].mids.filter((m) => dues.has(m))) === J(t.mids))), then: then.map((t) => t.mids) };
  }, { Mod });
  const pages = await older(SI), between = await older(red('asked-between', ['const rows = out.length ? sendRows(session, cur, sid, host, out, outCards, asks.length > 0) : null;', "const rows = out.length ? call('missingOf', { sid, host, mids: [] }).then(() => sendRows(session, cur, sid, host, out, outCards, asks.length > 0)) : null;"]));
  ok(pages.over && pages.dues === 60 && J(pages.sizes) === J(['15', '10', '25 refused', '25', '20']) && pages.all && pages.first && J(pages.then) === J([['a:more']]), 'sixty cards kept for the older pages go in portions of the same share, behind the list, each portion\'s older rows taken out right before they are written again, no question between the two; a refused portion\'s are sent again, those before it are not; the next flush sends none', pages);
  ok(between.over && between.all && !between.first, 'RED (a question between the two): those rows stand nowhere till it is answered', between);
  const share = () => 'a:c3', behind = await older(SI, share), again = await older(red('aside-again', [' w.asideWas = w.aside;   // the older pages\' cards of this portion were taken', '   // the older pages\' cards of this portion were taken']), share);
  ok(behind.over && J(behind.sizes) === J(['15', '10 refused', '15', '10', '25', '5']) && behind.all && behind.first, 'the list\'s own share refused behind them: those of the older pages that were taken are not sent again', behind);
  ok(again.over && !again.all, 'RED (owed with it): they are taken out and written once more', again);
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
console.log('§9 what the index has already');
{
  const lines = many(1200, (i) => ({ text: `${'w'.repeat(500)} ${i}` })), names = lines.map((c) => `a:${c.id}`), lacks = ['a:c3', 'a:c700', 'a:c1198', 'a:c1199'];
  const start = (Mod, more = {}) => door({ cards: 500 }, async (d) => {
    await d.x.call('stands', { ids: names.filter((id) => !lacks.includes(id)), ...more }); const c = chat('a', lines); d.x.noteLive(c.s); const over = await d.over([c]), told = await d.told('appendMessages');
    c.add(1200, { id: 'later' }); d.x.noteLive(c.s); await d.over([c], { flushes: 2 });
    return { over, asked: (await d.x.call('asked', {})).map((a) => a.length), sent: sentOf(told), chars: told.reduce((n, t) => n + t.chars, 0), stood: d.x.stats().stood || 0, later: (await d.told('appendMessages')).at(-1).mids };
  }, { Mod });
  const asks = await start(SI), nobody = await start(red('nobody-asked', ['from: 0, asks: true, sent: new Set()', 'from: 0, asks: false, sent: new Set()'])), mute = await start(SI, { mute: true });
  console.log(`  · 1200 messages behind a start, four of them missing in the index: ${asks.chars} characters handed over, ${nobody.chars} where nobody asks`);
  ok(asks.over && J(asks.asked) === J([500, 500, 200]) && J(asks.sent) === J(lacks) && asks.stood === 1196 && J(asks.later) === J(['a:later']), 'the first walk behind a start asks for a portion\'s cards by their names, and hands over the four the index lacks; what comes later goes unasked', { ...asks, sent: asks.sent.length });
  ok(nobody.over && nobody.asked.length === 0 && nobody.sent.length === 1200 && nobody.chars > 100 * asks.chars, 'RED (nobody asked): every one of them again, at every start', { ...nobody, sent: nobody.sent.length });
  ok(mute.over && mute.asked.length === 3 && mute.sent.length === 1200 && mute.stood === 0, 'a question without an answer: all of them go', { ...mute, sent: mute.sent.length });
  // a worker that names every place twice, and a share of one message: each goes once
  const doubled = (Mod) => door({ cards: 100, chars: 1000 }, async (d) => { const c = chat('a', many(3, () => ({ text: 'y'.repeat(1000) }))); await d.x.call('stands', { twice: true }); d.x.noteLive(c.s); let over = false; while (!over && d.x.stats().appended < 5) over = await d.over([c], { turns: 1000 }); return { over, sent: sentOf(await d.told()) }; }, { Mod });
  const single = await doubled(SI), round = await doubled(red('named-twice', ['asks.filter((m, k) => lacks.has(k))', 'named.map((k) => asks[k]).filter(Boolean)']));
  ok(J(single) === J({ over: true, sent: ['a:c0', 'a:c1', 'a:c2'] }), 'a worker that names each place twice: every message goes once, and the walk ends', single);
  ok(!round.over && round.sent.length > 3 && round.sent.every((id) => id === 'a:c0'), 'RED (the places taken as they come): the first message goes round for ever, and no other', { over: round.over, sent: round.sent.length });
  // a name the list made itself may be another card's, of a list before; and a notice of the hub's own is said to be one each time
  const bare = (Mod) => door({ cards: 100 }, async (d) => {
    await d.x.call('stands', { ids: ['a:s7', 'a:n:3', 'a:u:note', 'a:u:known'] }); const c = chat('a', [{ id: 's7', role: 'user' }, { id: 'n:3', role: 'user' }, { id: 'u:note', role: 'user' }, { id: 'u:known', role: 'user' }]);
    c.mm().messages[2].ownNotice = true; d.x.noteLive(c.s); await d.over([c]); return { sent: sentOf(await d.told()), asked: (await d.x.call('asked', {})).flat() };
  }, { Mod });
  const kinds = await bare(SI), named = await bare(red('all-asked', ["  const mayStand = (m) => m.ownNotice !== true && (m.role === 'user' || m.role === 'assistant') && !M.bareMid(nameOf(m.id));", '  const mayStand = () => true;']));
  ok(J(kinds) === J({ sent: ['a:s7', 'a:n:3', 'a:u:note'], asked: ['a:u:known'] }), 'a card of no record and the hub\'s own notice go every time; a record\'s card is asked for', kinds);
  ok(named.sent.length === 0, 'RED (asked for as well): a new card goes for the one that had its name before, and nobody hands it over', named);
  // THE FIRST TIME: all of them are missing, and one portion's words are more than a turn's share
  const shares = (no, Mod, flushes = 2, cards = many(60, () => ({ text: 'y'.repeat(1000) }))) => { let c = null; return door({ cards: 100, chars: 10000 }, async (d) => {
    c = chat('a', cards); await d.x.call('stands', { keeps: true }); await d.refuse(no); d.x.noteLive(c.s); const over = await d.over([c], { flushes }), told = await d.told('appendMessages'), sent = sentOf(told), kept = d.x.stats().liveKept || 0;
    const lacks = async () => { const all = sentOf(await d.told()); return c.mm().messages.filter((m) => !all.includes(m.id)).length; }, missing = await lacks(), asked = (await d.x.call('asked', {})).map((a) => a.length).join();
    return { over, shares: told.map((t) => `${t.mids.length}${t.refused ? ' refused' : ''}`).join(), missing, twice: sent.length - new Set(sent).size, asked, kept, ...(kept ? { reads: await d.reads(), back: await d.over([c], { flushes: flushes + 1 }), then: await lacks() } : {}) };
  }, { Mod, ...running(() => c) }); };
  const plain = await shares({}, SI, 1), later = await shares({}, red('later-forgotten', ['    for (const id of over) { cur.sent.delete(id); cur.walked.delete(id); }\n', '']), 1), once_ = await shares({ 'a:c25': 1 }), six = await shares({ 'a:c25': 6 }, SI, 6);
  ok(J(plain) === J({ over: true, shares: '10,10,10,10,10,10', missing: 0, twice: 0, asked: '60,50,40,30,20,10', kept: 0 }), 'sixty messages the index never had: a portion hands over a turn\'s share of them, and the next one asks for what is over by its names', plain);
  ok(later.over && later.missing === 50, 'RED (what is over a share forgotten): marked as sent, and sent by nobody', later);
  ok(J(once_) === J({ over: true, shares: '10,10,10 refused,10,10,10,10', missing: 0, twice: 0, asked: '60,50,40,40,30,20,10', kept: 0 }), 'the third share refused: the walk is broken off there, and the next one asks for those forty again', once_);
  ok(J(six) === J({ over: true, shares: `10,10,${'10 refused,'.repeat(6)}10,10,10`, missing: 10, twice: 0, asked: '60,50,40,40,40,40,40,40,30,20,10', kept: 10, reads: ['read', 'passed over'], back: true, then: 0 }), 'refused six times: that share alone is kept for the backfill, which reads the file once and hands it back, and the three behind it still go', six);
  // …and what goes unasked is refused while the question is out: the cards asked for are owed with it
  const beside = (Mod) => shares({ 'a:s7': 1 }, Mod, 2, [{ id: 's7', role: 'user' }, ...many(9)]), both = await beside(SI), forgot = await beside(red('rest-forgotten', ['      for (const c of rest) { ids.add(c.id); cur.sent.delete(c.id); cur.walked.delete(c.id); if (index && !index.has(c.id)) gone.push(c.id); }\n', '']));
  ok(J(both) === J({ over: true, shares: '1 refused,1,9', missing: 0, twice: 0, asked: '9,9', kept: 0 }), 'a card that goes unasked is refused beside the question: it is owed, and so are the nine that were asked for', both);
  ok(forgot.over && forgot.missing === 9, 'RED (the ones asked for forgotten): marked as sent, and sent by nobody', forgot);
  const ever = await shares({ 'a:s7': 6 }, SI, 6, [{ id: 's7', role: 'user' }, ...many(9)]);
  ok(J(ever) === J({ over: true, shares: `${'1 refused,'.repeat(6)}9`, missing: 1, twice: 0, asked: '9,9,9,9,9,9', kept: 1, reads: ['read', 'passed over'], back: true, then: 0 }), 'refused six times: that card alone is kept for the backfill, and the nine still go', ever);
  // A SHARE THAT IS REFUSED EACH TIME, and with every walk a new card that goes unasked and is taken: the refusals in a row are the share's
  const taken = (Mod) => door({ cards: 100 }, async (d) => {
    const c = chat('a', many(10)); let n = 0; await d.refuse({ 'a:c5': 8 }); d.x.noteLive(c.s);
    const over = await d.over([c], { flushes: 6, each: () => { const cur = c.s._searchIx; if (cur && cur.flushes > n && n < 8) { n++; c.add(c.mm().messages.length, { id: `s${n}`, role: 'user' }); d.x.noteLive(c.s); } } });
    return { over, refused: (await d.told('appendMessages')).filter((t) => t.refused).map((t) => t.mids.length).join(), kept: d.x.stats().liveKept || 0 };
  }, { Mod });
  const inRow = await taken(SI), anew = await taken(red('taken-resets', ['if (!beside) liveCur(session, cur).liveRefusals = 0;', 'liveCur(session, cur).liveRefusals = 0;']));
  ok(J(inRow) === J({ over: true, refused: '10,10,10,10,10,10', kept: 10 }), 'a share that is refused each time, beside new cards that are taken: kept for the backfill at the sixth all the same', inRow);
  ok(anew.over && anew.kept === 0 && anew.refused === inRow.refused, 'RED (each card that is taken begins the count anew): refused six times just so, and none is kept: it is sent for as long as such cards come', anew);
  // …and a share refused five times that stands by now (the backfill wrote it): one later refusal is the first of its own row
  const stood = (Mod) => door({ cards: 100 }, async (d) => {
    const c = chat('a', many(10)), ids = c.mm().messages.map((m) => m.id); let done = false; await d.refuse({ 'a:c5': 5, 'a:late': 1 }); d.x.noteLive(c.s);
    const first = await d.over([c], { flushes: 6, each: (st) => { if (!done && st.liveRefused === 50) { done = true; d.x.call('stands', { ids }); } } });
    c.add(10, { id: 'late' }); d.x.noteLive(c.s); let over = false; while (!over && !d.x.stats().liveKept) over = await d.over([c], { flushes: 8, turns: 1000 }); const refused = (await d.told('appendMessages')).filter((t) => t.refused).map((t) => t.mids.length).join();
    return { first, over, refused, stood: d.x.stats().stood, late: sentOf(await d.told()).includes('a:late'), kept: d.x.stats().liveKept || 0 };
  }, { Mod });
  const fresh = await stood(SI), carried = await stood(red('count-carried', ['    else if (lacks || rows) liveCur(session, cur).liveRefusals = 0;', '    else if (rows) liveCur(session, cur).liveRefusals = 0;']));   // stale-pins: kept — the red copy's own text
  ok(J(fresh) === J({ first: true, over: true, refused: '10,10,10,10,10,1', stood: 10, late: true, kept: 0 }), 'five refusals of a share that stands by now, and one of a later message: that one goes at the next flush', fresh);
  ok(carried.first && !carried.over && carried.late === false && carried.kept === 1, 'RED (the count carried past it): one refusal is taken for the sixth, and the message waits for the backfill', carried);
  // a throw behind the question's answer: what was missing is owed
  let one_ = null, thrown = false;
  const throwing = (Mod, flushes) => { one_ = null; thrown = false; return door({ cards: 100 }, async (d) => { one_ = d.x; const c = chat('a', many(10)); d.x.noteLive(c.s); const over = await d.over([c], { flushes }); return { over, thrown, all: once(sentOf(await d.told()), c.mm().messages), owed: d.x.stats().liveRefused || 0 }; }, { Mod, turnClock: () => { if (one_ && !thrown && one_.stats().portions === 1) { thrown = true; throw new Error('made up'); } return 0; } }); };
  const behindIt = await throwing(SI, 2), dropped = await throwing(red('throw-behind-dropped', ['rows.then(behind, () => { threw(session, w); behind(); })', 'rows.then(behind, () => { w.over = w.broken = true; behind(); })']), 1);   // stale-pins: kept — the red copy's own text
  ok(J(behindIt) === J({ over: true, thrown: true, all: true, owed: 10 }), 'a turn that throws as it makes a share: the ones that were missing are owed, and the next walk sends them', behindIt);
  ok(dropped.over && dropped.thrown && !dropped.all && dropped.owed === 0, 'RED (the walk broken off, and nothing owed): marked as sent, and sent by nobody', dropped);
  // …and one that throws six times: at the sixth the ones asked for are kept for the backfill, which reads the file once and hands them back
  const sixth = (Mod) => { let c = null, x = null, last = 0; return door({ cards: 100 }, async (d) => {
    x = d.x; c = chat('a', many(10)); x.noteLive(c.s); const over = await d.over([c], { flushes: 6 }), kept = x.stats().liveKept || 0, before = sentOf(await d.told()).length, reads = await d.reads();
    const back = kept > 0 && await d.over([c], { flushes: 7 }); return { over, threw: last, before, kept, reads, back, all: once(sentOf(await d.told()), c.mm().messages) };
  }, { Mod, ...running(() => c), turnClock: () => { const p = x ? x.stats().portions || 0 : 0; if (p > last && last < 6) { last = p; throw new Error('made up'); } return 0; } }); };
  const keeps = await sixth(SI), loses = await sixth(red('sixth-without-the-asked', ['const kept = w && w.broken ? [...outCards, ...rest] : outCards;', 'const kept = outCards;']));
  ok(J(keeps) === J({ over: true, threw: 6, before: 0, kept: 10, reads: ['read', 'passed over'], back: true, all: true }), 'six such turns in a row: the ten that were asked for are kept for the backfill, which hands them back, and they go', keeps);
  ok(loses.over && loses.threw === 6 && loses.kept === 0 && !loses.all, 'RED (the ones asked for not kept): the backfill has no name to hand back, and nobody sends them', loses);
  // THE LIST CHANGES BETWEEN TWO SHARES: of what is over, one takes its record's name, one moves up above the walk's place, one leaves
  const between = (Mod) => door({ cards: 100, chars: 10000 }, async (d) => {
    const c = chat('a', many(60, (i) => (i === 40 ? { id: 'h:late', role: 'user', text: 'y'.repeat(1000) } : { text: 'y'.repeat(1000) }))); let done = false; await d.slow(2); d.x.noteLive(c.s);
    const over = await d.over([c], { each: (st) => { if (done || st.portions !== 2 || !st.liveQueued) return; done = true; const mm = c.mm(); CL.rekeyCard(mm, 'a:h:late', 'a:u:late', c.s); d.x.noteRekeys(c.s, [{ from: 'a:h:late', to: 'a:u:late' }]); mm.messages.splice(3, 0, ...mm.messages.splice(50, 1)); mm.messages.splice(mm.messages.findIndex((m) => m.id === 'a:c55'), 1); mm.messageIndex.delete('a:c55'); } }), sent = sentOf(await d.told());
    return { over, done, all: once(sent, c.mm().messages), late: sent.filter((id) => id.endsWith(':late')), c50: sent.includes('a:c50') };
  }, { Mod });
  const moved = await between(SI), unseen = await between(red('no-look-behind-a-share', ['const at = cur.strayed ? M.unmetAt(mm.messages || [], cur.walked, w.open) : -1;', 'const at = -1;']));
  ok(J(moved) === J({ over: true, done: true, all: true, late: ['a:u:late'], c50: true }), 'the list changed between two shares: every card it holds is sent, once, under the name it has then', moved);
  ok(unseen.over && unseen.done && !unseen.all && !unseen.c50, 'RED (the list not looked through at the end): the card that moved up above the walk\'s place is sent by nobody', unseen);
  // a share ends by its milliseconds too: here a message's words take ten of them, its name none
  let words = 0;
  const slowly = await door({ ms: 50 }, async (d) => {
    const c = chat('a', many(20)), read = new Set(); for (const m of c.mm().messages) { const text = m.content; Object.defineProperty(m, 'content', { get() { if (!read.has(m)) { read.add(m); words += 10; } return text; } }); }
    d.x.noteLive(c.s); const over = await d.over([c]); return { over, shares: (await d.told('appendMessages')).map((t) => t.mids.length).join(), asked: (await d.x.call('asked', {})).map((a) => a.length).join() };
  }, { turnClock: () => words });
  ok(J(slowly) === J({ over: true, shares: '5,5,5,5', asked: '20,15,10,5' }), 'a share ends by its milliseconds as well', slowly);
  // …and another conversation waits for one share, not for all of them. Each begins its walk by a timer of its own (`liveDebounceMs`, a millisecond here): `due` holds this thread till both are over, so that both stand in
  // the line before any answer of the worker's is heard. On a slow machine the second one's came one to three shares later, and it went behind the share that was out by then (r19024)
  const due = () => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 5);
  const lined = (Mod) => door({ cards: 100, chars: 10000 }, async (d) => { const long = chat('a', many(60, () => ({ text: 'y'.repeat(1000) }))), one = chat('b', many(1)); d.x.noteLive(long.s); d.x.noteLive(one.s); due(); const over = await d.over([long, one]); return { over, order: (await d.told('appendMessages')).map((t) => t.sid).join('') }; }, { Mod }), line = await lined(SI), first_ = await lined(red('a-share-keeps-its-place', ['      if (walks.delete(session)) walks.set(session, w);   // behind the others for its next one\n', '']));
  ok(J(line) === J({ over: true, order: 'abaaaaa' }), 'a conversation whose sixty messages are all missing, and another with one: that one goes behind the first share', line);
  ok(J(first_) === J({ over: true, order: 'aaaaaab' }), 'RED (it keeps its place in the line): the other waits for all of them', first_);
  // …whenever it comes: once it stands in the line, one share of the long one's at most is begun before its own. `stood` = how many were begun as it was first seen there
  const midway = (Mod) => door({ cards: 100, chars: 10000 }, async (d) => {
    const long = chat('a', many(60, () => ({ text: 'y'.repeat(1000) }))), one = chat('b', many(1)); let asked = false, stood = null; d.x.noteLive(long.s);
    const over = await d.over([long, one], { each: (st) => { if (!asked && st.portions >= 2) { asked = true; d.x.noteLive(one.s); due(); } else if (asked && stood === null && st.liveWalks === 2) stood = st.portions; } });
    const order = (await d.told('appendMessages')).map((t) => t.sid).join(''); return { over, order, stood, before: order.indexOf('b') - stood };
  }, { Mod }), mid = await midway(SI), midLast = await midway(red('a-share-keeps-its-place-midway', ['      if (walks.delete(session)) walks.set(session, w);   // behind the others for its next one\n', '']));
  ok(mid.over && mid.order.length === 7 && mid.stood >= 2 && mid.before <= 1, 'one that comes while the long one is half through: the same, one share at most is begun before its own', mid);
  ok(midLast.over && midLast.order === 'aaaaaab' && midLast.before > 1, 'RED (it keeps its place in the line): behind all of them', midLast);
  // how far the list was handed over, said while the one portion's question is out; and a card that leaves meanwhile
  const during = (Mod, leave = false) => { let c = null; return door({ cards: 100 }, async (d) => {
    c = chat('a', many(40)); const said = new Set(); let done = false; await d.slow(4); d.x.noteLive(c.s);
    const over = await d.over([c], { each: (st) => { if (!st.liveWalks || !c.s._searchIx) return; said.add(d.x.sentTo(c.s)); if (leave && !done && !st.liveQueued) { done = true; c.mm().messages.splice(5, 1); c.mm().messageIndex.delete('a:c5'); } } });
    return { over, said: [...said], to: d.x.sentTo(c.s), c5: sentOf(await d.told()).includes('a:c5'), kept: d.x.stats().liveKept || 0, ...(leave ? { reads: await d.reads() } : {}) };
  }, { Mod, ...running(() => c) }); };
  const holds = await during(SI), early = await during(red('said-too-early', ['    if (!ended || asks.length) cur.strayed = true;', '    if (!ended) cur.strayed = true;'])), left = await during(SI, true), unread = await during(red('gone-unread', ["    if (gone.length) { keepFor(host + '|' + sid, gone); counts.liveKept", '    if (gone.length) { counts.liveKept']), true);   // stale-pins: kept — the red copy's own text
  ok(J(holds) === J({ over: true, said: [0], to: 40, c5: true, kept: 0 }), 'one portion, asked for: the door says 0 till its cards are handed over', holds);
  ok(early.over && early.said.includes(40), 'RED (said as it asks): the oldest cards of the list may be let go of before the index has their words', early);
  ok(left.over && left.c5 === false && left.kept === 1 && J(left.reads) === J(['read', 'passed over']), 'a card that left the list while it was asked for: not handed over, and the backfill reads the conversation\'s file for it, once', left);
  ok(unread.over && unread.c5 === false && J(unread.reads) === J(['passed over', 'passed over']), 'RED (counted, and nobody told): it is found by nobody while the conversation runs', unread);
}
{
  // the real worker, and a second start of the hub over the same index: one message came meanwhile, and one the list itself named says something else now
  const at = path.join(ROOT, 'two-starts'), sid = '0f5e1a00-0000-4000-8000-0000000de103', quiet = { log() { }, warn() { }, error() { } }; fs.mkdirSync(path.join(at, 'data'), { recursive: true }); fs.mkdirSync(path.join(at, 'home'));
  const start = async (cards, asks) => {
    const x = SI.create({ dataDir: path.join(at, 'data'), homeDir: path.join(at, 'home'), log: quiet, exitHook: false, bootDelayMs: 1e9, liveDebounceMs: 1 });
    try { const c = chat(sid, cards); x.noteLive(c.s); for (let i = 0; i < 400000 && !(c.s._searchIx && !x.stats().liveWalks); i++) await nextTurn(); const hits = {}; for (const q of asks) hits[q] = (await x.search({ q })).hits.map((h) => h.uuid).join(); return { stood: x.stats().stood || 0, appended: x.stats().appended, hits }; }
    finally { await x.close({ final: true }); }
  };
  const words = many(700, (i) => ({ id: `u:${i}`, text: `${i === 650 ? 'oldlantern' : 'plain'} words ${i}` })), first = await start([...words, { id: 's9', role: 'user', text: 'the harbour lamp' }], ['oldlantern', 'harbour']).catch((e) => String((e && e.stack) || e));
  const second = await start([...words, { id: 's9', role: 'user', text: 'the shed key' }, { id: 'u:new', text: 'a newlantern' }], ['oldlantern', 'newlantern', 'harbour', 'shed']).catch((e) => String((e && e.stack) || e));
  ok(first.stood === 0 && first.appended === 701 && second.stood === 700 && second.appended === 2 && second.hits.oldlantern === 'u:650' && second.hits.newlantern === 'u:new' && second.hits.shed === 's9' && !!second.hits.harbour, 'the real worker, and a second start over its index: seven hundred stand and are not handed over, the one that came is found, and so is what a name of the list\'s own said before and says now', { first, second });
}
console.log('§10 cards that stand above a list and were never in it');
{
  const ids = Array.from({ length: 40 }, (_, i) => `a:u:old-${i}`), KEEPS = "      if (gone && gone.length) { keepFor(host + '|' + sid, gone); counts.aboveKept";
  const scene = (stands, { Mod = SI, mute = false } = {}) => { let c = null; return door({ cards: 100 }, async (d) => {
    c = chat('a', many(3)); await d.x.call('stands', { ids: stands, mute });
    const said = []; for (const share of [ids.slice(0, 20), [...ids.slice(20), 'a:s4'], ['a:s5']]) said.push(await d.x.askAbove(c.s, share));
    return { said, asked: (await d.x.call('asked', {})).map((a) => a.length).join(), handed: (await d.told('appendMessages')).length, kept: d.x.stats().aboveKept || 0, reads: await d.reads() };
  }, { Mod, ...running(() => c) }); };
  const all = await scene(ids), one = await scene(ids.filter((id) => id !== 'a:u:old-33')), mute = await scene(ids, { mute: true }), untold = await scene(ids.slice(1), { Mod: red('above-untold', [KEEPS, '      if (gone && gone.length) { counts.aboveKept']) });
  ok(J(all) === J({ said: [true, true, true], asked: '20,20', handed: 0, kept: 0, reads: ['passed over', 'passed over'] }), 'they all stand: said so, one of no record is not asked for, and the conversation\'s file is not read', all);
  ok(J(one) === J({ said: [true, false, true], asked: '20,20', handed: 0, kept: 1, reads: ['read', 'passed over'] }), 'one of them is missing: said so, and the backfill reads the file, once', one);
  ok(J(mute) === J({ said: [false, false, true], asked: '20,20', handed: 0, kept: 0, reads: ['passed over', 'passed over'] }), 'no answer: nothing is said of them, and nobody reads for it', mute);
  ok(untold.said[0] === false && J(untold.reads) === J(['passed over', 'passed over']), 'RED (the backfill not told): the missing one is found by nobody while the conversation runs', untold);
  const unnamed = await (async () => { let c = null; return door({ cards: 100 }, async (d) => { c = chat('a', many(3)); d.x.keepAbove(c.s); return { asked: (await d.x.call('asked', {})).length, kept: d.x.stats().aboveKept || 0, reads: await d.reads() }; }, running(() => c)); })();
  ok(J(unnamed) === J({ asked: 0, kept: 1, reads: ['read', 'passed over'] }), 'no name to ask by (their file is too long for the walk): the conversation is kept unasked, and the backfill reads the file, once', unnamed);
  // the real worker over an index of an earlier start
  const at = path.join(ROOT, 'above'), sid = '0f5e1a00-0000-4000-8000-0000000de104', quiet = { log() { }, warn() { }, error() { } }; fs.mkdirSync(path.join(at, 'data'), { recursive: true }); fs.mkdirSync(path.join(at, 'home'));
  const start = async (cards, shares) => {
    const x = SI.create({ dataDir: path.join(at, 'data'), homeDir: path.join(at, 'home'), log: quiet, exitHook: false, bootDelayMs: 1e9, liveDebounceMs: 1 });
    try { const c = chat(sid, cards); x.noteLive(c.s); for (let i = 0; i < 400000 && !(c.s._searchIx && !x.stats().liveWalks); i++) await nextTurn(); const said = []; for (const s of shares) said.push(await x.askAbove(c.s, s.map((id) => `${sid}:${id}`))); return said; }
    finally { await x.close({ final: true }); }
  };
  const old = many(300, (i) => ({ id: `u:${i}` })), said = [await start(old, []), await start(old.slice(200), [old.slice(0, 200).map((c) => c.id), ['u:3', 'u:never']])];
  ok(J(said) === '[[],[true,false]]', 'the real worker: a hub that holds the last hundred of three hundred messages is told that the two hundred above stand, and that one it never had does not', said);
}
beating = false;
report();
