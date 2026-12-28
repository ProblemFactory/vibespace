#!/usr/bin/env node
// GROUP MESSAGES THAT A PRESS HANDED TO A RUNNING TURN, READ BACK FROM THE CONVERSATION'S FILE (row B-74e3; lane lg-vault-file, 主开发 r18755 / r18758) — in-process, over made-up claude transcripts: the product's own load, its two
// routes of a history over the transcript pool's workers, its own report of a group and the door its cards go through. No server, no browser, no vendor call:
//   §1 THE ONE JUDGE of a message the program took into its running turn (src/message-manager.js queuedRecordOf): whose it is says VibeSpace's own record of what it sent, never a word of the message; and how long that record knows a press
//   §2 A CHAT READ FROM ITS FILE shows such a press as the group's messages, a card a group, never as the person's words
//   §3 WHERE THE CARDS OF THAT VERY PRESS STAND the file's own is left out, in the list and on an older page, and only then
//   §4 A FRAME THAT RAN AS A TURN OF ITS OWN is judged by the same record, and is read whole
import './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { J, CWD, mod, MUT, N, GC, changed, patient, routes, HUB, ROADS, chat, uid, when, stampOf, loaded, ask } from './lib/floor-hub.mjs';

const require = createRequire(import.meta.url), { ok, report } = checker(), MANAGER = 'src/message-manager.js', LOAD = 'src/normalizers.js', LINES = 'src/server/card-lines.js';
const MM = mod(MANAGER), SP = mod('src/sent-provenance.js'), SR = mod('src/server/sent-record.js'), { jumpHead } = mod('src/jump-kill.js'), G = mod('src/channel-groups.js'), { personRow } = mod('src/assistant-note.js');
const section = async (title, f) => { console.log(title); try { await f(); } catch (e) { ok(false, `${title}: threw`, String((e && e.stack) || e).slice(0, 700)); } };
const copy = (rel, tag, edits) => MUT.write(rel, changed(rel, edits, tag), tag, { esm: false });

// ── VibeSpace's own record of what it sent: what a leg says it holds ──
let SENT = [];
SP.setSource(() => SENT);
const CONV = 'f3000000-0000-4000-9000-00000000c0de', AT = 12, PRESS = 'gh-mjq0abcd-1';
const HARBOUR = { id: 'g-0123abcd', name: 'Harbour works' }, KITCHEN = { id: 'g-89ab0123', name: 'Kitchen' };
/** two groups' messages, each said in the minute before the press */
const SAID = [[HARBOUR, [['Ada', 'the crane is free from noon'], ['Bo', 'then I load at one']]], [KITCHEN, [['Cy', 'the stove is out']]]];
const moment = (k, i) => when(AT) - 50000 + k * 10000 + i * 1000;
/** the frame as the hub writes it: its first line, the engine's own words, each group's report by the product's own maker */
const reportOf = ([g, msgs], k) => G.reportFor({ ...g, members: [{ member: 'me', joinedAt: 1, notify: 'next-turn' }] }, msgs.map(([who, text], i) => ({ at: moment(k, i), vendorId: `m${k}${i}`, author: { id: who, name: who }, text, raw: { kind: 'message' } })), 'me').text;
const frameOf = (said, press = PRESS) => [GC.handOverHead(press), '', '### Group messages since your last turn (vibespace-msg — nobody was woken for these; reply only if it helps)', '(these arrived while you were handling something else)', '', said.map(reportOf).join('\n\n')].join('\n');
const BOTH = frameOf(SAID), ONE = frameOf(SAID.slice(0, 1));
/** a send as the typed door notes it (src/server/user-input.js): a press's frame may be taken in late */
const row = (text, kind = 'peer', late = kind === 'peer') => SP.rowOf(text, kind, when(AT) - 1000, { late });
/** a press's cards as the engine's door hands them on (src/server/groups-engine.js cardsOf, commitReports), and what they say of it */
const pressOf = (said, id = PRESS) => ({ id, of: said.flatMap(([, m]) => m).length });
const cardsOf = (said, handOver) => said.flatMap(([g, msgs], k) => msgs.map(([who, text], i) => ({ fromName: who, text, kind: 'group', shownAt: when(AT) - 500, group: { ...g, at: moment(k, i), from: who, self: false, via: 'report', cut: false, more: 0 }, ...(handOver ? { handOver } : {}) })));
/** what the program wrote down as it took the frame into its running turn: nobody is named */
const taken = (text, t = when(AT), more = {}) => ({ type: 'attachment', uuid: uid(), sessionId: CONV, ...stampOf(t), attachment: { type: 'queued_command', prompt: [{ type: 'text', text }], commandMode: 'prompt', ...more } });

/** a card of the messages in a person's place, but for the questions of the made-up talk: whose, of which group, its words */
const shown = (list) => (list || []).filter((m) => m.role === 'user' && !/^question \d/.test((m.content[0] || {}).text || '')).map((m) => [personRow(m).why, m.peerGroup ? `${(m.peerGroup.authors || []).map((a) => a.name).join('+') || m.peerFrom} in ${m.peerGroup.name}` : null, m.content.map((b) => b.text).join('')]);
const TALK = (text, n = 40) => chat(n, { [AT]: (t) => taken(text, t) });
const load = (text, { cards = [], from = 0, by = N, n = 40 } = {}) => loaded(TALK(text, n), { from, by, stores: (s) => { for (const c of cards) if (!by.feedGroupCard(s, c)) throw new Error('a card did not go in'); } });
/** the product's load over a changed judge */
const over = (tag, edits) => require(copy(LOAD, tag, [["= require('./message-manager');", `= require(${J(copy(MANAGER, tag, edits))});`], ["const Ctor = NORMALIZERS[backend || 'claude'] || registeredNormalizer(backend);", 'const Ctor = MessageManager;']]));
const A_CARD_A_GROUP = [['peer', 'Ada+Bo in Harbour works', 'Ada: the crane is free from noon\n\nBo: then I load at one'], ['peer', 'Cy in Kitchen', 'the stove is out']];
const AS_THEY_CAME = [['peer', 'Ada in Harbour works', 'the crane is free from noon'], ['peer', 'Bo in Harbour works', 'then I load at one'], ['peer', 'Cy in Kitchen', 'the stove is out']];
const same = (a, b) => J([...a].sort()) === J([...b].sort());

await section('§1 THE ONE JUDGE', async () => {
  const judged = (raw, sent = [], by = MM) => { SENT = sent; const q = by.queuedRecordOf(raw); return `${q.stamps.originKind || (q.stamps.typed ? 'typed' : 'nobody')}${q.peer && q.peer.po.handOver ? `, ${q.peer.po.reports.length} groups` : ''}`; }, H = 3600000;
  const T = {
    'a line the person typed': [judged(taken('and be quick')), 'typed'],
    '…that VibeSpace sent for them': [judged(taken('and be quick'), [row('and be quick', 'typed')]), 'typed'],
    'the frame of a press': [judged(taken(BOTH), [row(BOTH)]), 'peer-message, 2 groups'],
    '…as one string, as the program may write it': [judged(taken(BOTH, when(AT), { prompt: BOTH }), [row(BOTH)]), 'peer-message, 2 groups'],
    '…taken in hours later, behind a long tool call': [judged(taken(BOTH, when(AT) + 7 * H), [row(BOTH)]), 'peer-message, 2 groups'],
    '…more than a day later': [judged(taken(BOTH, when(AT) + 25 * H), [row(BOTH)]), 'typed'],
    'any other send, an hour and more behind it': [judged(taken('stop, please', when(AT) + 1.1 * H), [row('stop, please', 'peer', false)]), 'typed'],
    'the very words with no record: nobody guesses': [judged(taken(BOTH)), 'typed'],
    '…pasted by the person': [judged(taken(BOTH), [row(BOTH), row(BOTH, 'typed')]), 'typed'],
    'its number, in words that are not its frame': [judged(taken(`${BOTH}\nand I add this`), [row(BOTH)]), 'typed'],
    'the hub\'s own continue': [judged(taken('go on'), [row('go on', 'auto-resume')]), 'auto-resume'],
    'another session, named by the program': [judged(taken('done', when(AT), { origin: { kind: 'peer', name: 'Dee' } })), 'peer-message'],
    'a task\'s notice': [judged(taken('<task-notification><task-id>a</task-id></task-notification>')), 'task-notification'],
    'a frame that jumped the queue': [judged(taken('stop, please'), [row('stop, please', 'peer', false)]), 'peer-message'],
  };
  const bad = Object.entries(T).filter(([, [got, want]]) => got !== want).map(([k, v]) => [k, ...v]);
  ok(bad.length === 0, `whose it is says VibeSpace's own record of what it sent, and no word of the message (${Object.keys(T).length} cases)`, bad);
  const WORDS = require(copy(MANAGER, 'by-its-words', [["if (sent === 'peer') return", "if (sent === 'peer' || readHandOver(text)) return"]]));
  ok(judged(taken(BOTH), [row(BOTH, 'typed')], WORDS) !== 'typed', 'RED (a judge that reads the words): what the person pasted is said to be another\'s');
  const bare = GC.readHandOver(frameOf([])), none = [ONE.slice(3), `> ${ONE}`, frameOf(SAID, 'gh-<b>-1'), '', null].map((x) => GC.readHandOver(x));
  ok(bare && bare.id === PRESS && bare.reports.length === 0 && none.every((x) => x === null), 'a frame that holds no report is still that press\'s; a quoted one, one cut at its head, one with no true number are none', { bare, none });
  // how long the record knows it: the newest hundred sends of a conversation, and beside them the newest forty presses; written down, read again, and handed to a paired machine's reader
  const files = new Map(), writer = { dirty: (f, o) => { files.set(f, o.produce()); if (o.onWritten) o.onWritten(true); return true; } }, store = (over = SR) => over.create({ dataDir: CWD, writer, readFile: (f) => { if (!files.has(f)) throw Object.assign(new Error('none'), { code: 'ENOENT' }); return files.get(f); } });
  const lives = (mk) => { files.clear(); const st = mk(); st.note({ conv: CONV, text: BOTH, kind: 'peer', at: when(AT) - 1000, late: true }); for (let i = 0; i < 300; i++) st.note({ conv: CONV, text: `line ${i}`, kind: 'typed', at: when(AT) + i }); const again = mk().rowsFor(CONV); return [st.rowsFor(CONV), again].map((rows) => [rows.length, judged(taken(BOTH), rows)]); };
  const long = lives(() => store()), SHORT = require(copy('src/server/sent-record.js', 'a-hundred-alone', [['if (list[i].late === 1 ? ++late > LATE_MAX : ++n > PER_CONV_MAX)', 'if (++n > PER_CONV_MAX)']])), short = lives(() => store(SHORT));
  ok(J(long) === J([[101, 'peer-message, 2 groups'], [101, 'peer-message, 2 groups']]) && short[0][1] === 'typed', 'three hundred messages later it is still theirs, also after the hub started again; RED (the newest hundred alone): it is the person\'s', { long, short });
  files.clear(); const many = store(); for (let i = 0; i < 60; i++) many.note({ conv: CONV, text: frameOf(SAID, `gh-mjq0abcd-${i.toString(36)}`), kind: 'peer', at: when(AT) + i, late: true });
  const forty = many.rowsFor(CONV).map((r) => r.at - when(AT)); for (let i = 0; i < 300; i++) many.note({ conv: CONV, text: `line ${i}`, kind: 'typed', at: when(AT) + 1000 + i });
  SENT = many.rowsFor(CONV);   // all of them, a paired machine's reader too: the newest hundred sends and the forty
  const far = SP.holdFor(SP.sentFor(CONV)).rows.get(CONV); ok(forty.length === SR.LATE_MAX && forty[0] === 20 && SENT.length === SR.PER_CONV_MAX + SR.LATE_MAX && J(far) === J(SENT) && far.filter((r) => r.late === 1).length === SR.LATE_MAX, 'of the presses the newest forty, beside the newest hundred sends; a paired machine\'s reader is handed every one of them', { forty: forty.length, here: SENT.length, far: far.length });
});

await section('§2 A CHAT READ FROM ITS FILE', async () => {
  SENT = [row(BOTH)];
  const two = await load(BOTH), got = shown(two.list()), cards = two.list().filter((m) => m.handedBy);
  ok(J(got) === J(A_CARD_A_GROUP) && cards.length === 2 && cards.every((m) => m.midTurn === true && !m.typed && m.handedBy === PRESS && m.peerGroup.via === 'report') && new Set(cards.map((m) => m.id)).size === 2, 'the messages of two groups are a card each, with who wrote them, in the turn they came into; none is lost and none is the person\'s', got);
  SENT = [row(ONE)];
  const one = shown((await load(ONE)).list()); ok(J(one) === J(A_CARD_A_GROUP.slice(0, 1)), 'one group\'s: one card', one);
  SENT = [];
  const gone = shown((await load(BOTH)).list()); ok(gone.length === 1 && gone[0][0] === 'typed' && gone[0][2] === BOTH, 'a conversation whose record is gone stays as it is today', gone.map((x) => x.slice(0, 2)));
  // View History, which lays no card of a group's ring; and an older page, which a worker reads
  SENT = [row(BOTH)];
  const recs = TALK(BOTH), view = N.createMessageManager('claude', 'view-1', { threadId: CONV }); await N.convertWithCards(view, recs, []);
  ok(J(shown(view.messages)) === J(A_CARD_A_GROUP), 'View History says the same', shown(view.messages));
  const w = await load(BOTH, { from: 30 }), pages = []; for (const on of ROADS) pages.push(shown((await ask(w, { endLine: '30', count: '30' }, on)).messages));
  ok(pages.every((p) => J(p) === J(A_CARD_A_GROUP)), 'so does an older page, whoever draws it', pages);
  // the judge without the record of what was sent, as it was
  const WAS = over('as-it-was', [['const sent = SP.kindFor({ conv: raw.sessionId, at: Date.parse(raw.timestamp), text });', 'const sent = null;']]);
  const was = shown((await load(BOTH, { by: WAS })).list()); ok(was.length === 1 && was[0][0] === 'typed', 'RED (nobody asks what VibeSpace sent): one long bubble of the person\'s', was.map((x) => x.slice(0, 2)));
});

await section('§3 WHERE THE CARDS OF THAT VERY PRESS STAND', async () => {
  const cards = cardsOf(SAID, pressOf(SAID)), list = async (o) => shown((await load(BOTH, o)).list()), frames = (l) => l.filter(([, , t]) => A_CARD_A_GROUP.some(([, , x]) => x === t) && !AS_THEY_CAME.some(([, , x]) => x === t)).length;
  const bad = [], check = async (name, sent, o, want) => { SENT = sent; const got = await list(o); if (!same(got, want)) bad.push([name, got]); };
  await check('all of them stand', [row(BOTH)], { cards }, AS_THEY_CAME);
  await check('one of them is gone', [row(BOTH)], { cards: cards.slice(1) }, [...AS_THEY_CAME.slice(1), ...A_CARD_A_GROUP]);
  await check('a press before its number was kept', [row(BOTH)], { cards: cardsOf(SAID) }, [...AS_THEY_CAME, ...A_CARD_A_GROUP]);
  await check('the cards of another press', [row(BOTH)], { cards: cardsOf(SAID, pressOf(SAID, 'gh-mjq0abcd-2')) }, [...AS_THEY_CAME, ...A_CARD_A_GROUP]);
  // a message whose card stood before the press (it was shown at a turn before, and its mark was lost): the ring takes it once, so not every card of the press stands
  SENT = [row(BOTH)]; const early = shown((await loaded(TALK(BOTH), { stores: (s) => { N.feedGroupCard(s, cardsOf(SAID)[0]); for (const c of cards) N.feedGroupCard(s, c); } })).list()); if (!same(early, [...AS_THEY_CAME, ...A_CARD_A_GROUP])) bad.push(['one stood before', early]);
  ok(bad.length === 0, 'the file\'s own card is left out where every card of that press stands, and in no other case; what is shown twice then is said to be the group\'s both times', bad);
  SENT = [row(BOTH)];
  const TWICE = over('laid-twice', [['this._handOvers && this._handOvers.has(po.handOver)', 'false']]), twice = await list({ cards, by: TWICE });
  ok(frames(twice) === 1 && twice.length === 5, 'RED (nobody asks whether they stand): the same messages twice', twice.map((x) => x.slice(0, 2)));
  // the press and its cards lie above where the list begins: an older page lays the group's cards, and leaves the frame out
  const w = await load(BOTH, { cards, from: 30 }), page = async (hub, on) => shown((await ask(w, { endLine: '30', count: '30' }, on, hub)).messages);
  const pages = []; for (const on of ROADS) pages.push(await page(HUB, on));
  ok(shown(w.list()).length === 0 && pages.every((p) => same(p, AS_THEY_CAME)), 'on an older page too, whoever draws it', pages);
  const DOUBLE = routes('a-page-asks-nobody', null, [[`const HELD = require(${J(patient)});`, `const HELD = require(${J(copy(LINES, 'a-page-asks-nobody', [['const CUTS_WAIT_MS = 2000,', 'const CUTS_WAIT_MS = 60000,'], ['if (session && cards.some((m) => m && m.handedBy) && !duesUnread(mm, end))', 'if (false)']]))});`]]);
  const both = await page(DOUBLE, true); ok(both.length === 5, 'RED (a page asks nobody): the same messages twice', both.map((x) => x.slice(0, 2)));
  // …and not while the hub's own cards of those pages are not placed yet: nobody would show the messages then
  const LATER = routes('not-placed-yet', null, [[`const HELD = require(${J(patient)});`, `const HELD = require(${J(copy(LINES, 'not-placed-yet', [['const CUTS_WAIT_MS = 2000,', 'const CUTS_WAIT_MS = 60000,'], ['const duesUnread = (mm, end) => ', 'const duesUnread = (mm, end) => true || ']]))});`]]);
  const later = await page(LATER, true); ok(A_CARD_A_GROUP.every((c) => later.some((x) => J(x) === J(c))), 'while the hub does not know yet where its own cards stand on such a page, the file\'s stays', later.map((x) => x.slice(0, 2)));
  // the ring moves while a load waits for its turn: the press is judged by the ring that is laid
  const s2 = { backend: 'claude', claudeSessionId: CONV, backendSessionId: CONV, cwd: CWD, clients: new Map(), _normalizer: N.createMessageManager('claude', 'moves', { threadId: CONV }) }; for (const c of cards) N.feedGroupCard(s2, c);
  const drawing = N.rebuildHistory(s2, 'moves', TALK(BOTH, 20), { fromStart: true }); for (let i = 0; i < GC.RING_MAX; i++) GC.ringAdd(s2._groupCards, { k: `g-0123abcd:${i + 5}`, at: 1, card: { fromName: 'Eve', text: 'much later', shownAt: when(19), group: { ...HARBOUR, at: i + 5, from: 'Eve', via: 'report' } } });
  await drawing; const moved = shown(s2._normalizer.messages).filter((x) => x[2] !== 'much later'); ok(J(moved) === J(A_CARD_A_GROUP), 'cards that left the ring while a load waited for its turn do not keep the file\'s away', moved);
  // the ring keeps the press's number with its cards, through what is written down and read again, and through a message that was cleared
  const kept = JSON.parse(J(w.session._groupCards)); GC.redactRing(kept, [kept[0].k], 'cleared');
  ok(J([...GC.ringHandOvers(kept)]) === J([PRESS]) && GC.ringHandOvers([{ card: { handOver: { id: PRESS } } }, { card: { handOver: { id: '../x', of: 1 } } }, null]).size === 0, 'a press goes with its cards into the session\'s record, also of a message whose words were cleared since; what names no press counts for nothing', kept.map((e) => e.card.handOver));
});

await section('§4 A FRAME THAT RAN AS A TURN OF ITS OWN', async () => {
  const own = (text) => ({ type: 'user', uuid: uid(), sessionId: CONV, ...stampOf(when(AT)), promptSource: 'sdk', message: { role: 'user', content: [{ type: 'text', text }] } });
  const drawn = async (text, by = N) => { const said = [], was = console.error; console.error = (...a) => { said.push(a.map(String).join(' ')); }; let list; try { list = shown((await loaded(chat(20, { [AT]: () => own(text) }), { by })).list()); } finally { console.error = was; } return { list, skipped: said.filter((x) => /record skipped/.test(x)).length }; };
  const REPORT = `You were @mentioned — group messages (vibespace-msg):\n${reportOf(SAID[1], 1)}`, JUMP = `${jumpHead('now', 'Cy')}\n${REPORT}`;
  SENT = [row(ONE), row(BOTH), row('stop, please', 'peer', false), row(JUMP, 'peer', false)];
  const one = await drawn(ONE), both = await drawn(BOTH), jump = await drawn('stop, please'), called = await drawn(JUMP);
  ok(J(one.list) === J(A_CARD_A_GROUP.slice(0, 1)) && both.list.length === 1 && both.list[0][0] === 'peer' && both.list[0][2] === BOTH && J(jump.list) === J([['peer', null, 'stop, please']]) && J(called.list) === J([A_CARD_A_GROUP[1]]), 'one group\'s is that group\'s card; of several groups it is one card with every word; a jump\'s is another\'s message, and a group\'s where the agent\'s line stands before it', { one: one.list, both: both.list.map((x) => x.slice(0, 2)), jump: jump.list, called: called.list });
  const THREW = over('threw', [['this._notePeerMsgId(raw.origin?.msg_id);', 'this._notePeerMsgId(raw.origin.msg_id);']]), threw = await drawn(ONE, THREW);   // stale-pins: kept — the red copy's own text
  ok(one.skipped + both.skipped + jump.skipped + called.skipped === 0 && threw.skipped === 1, 'it is read to its end; RED (as it was): the reader stumbled over it, for such a frame names no sender', { now: one.skipped, was: threw.skipped });
  // on an older page it stays, though the press's cards stand there: it is what its turn began with
  const w = await loaded(chat(40, { [AT]: () => own(ONE) }), { from: 30, stores: (s) => { for (const c of cardsOf(SAID.slice(0, 1), pressOf(SAID.slice(0, 1)))) N.feedGroupCard(s, c); } }), pages = [];
  for (const on of ROADS) pages.push(shown((await ask(w, { endLine: '30', count: '30' }, on)).messages));
  ok(pages.every((p) => same(p, [...AS_THEY_CAME.slice(0, 2), A_CARD_A_GROUP[0]])), 'it opened its turn, so it is never left out, on an older page either', pages);
});

report();
