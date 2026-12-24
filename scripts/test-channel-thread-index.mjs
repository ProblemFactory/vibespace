#!/usr/bin/env node
// WHERE A CHANNEL's MESSAGE STANDS, WRITTEN OUT AS ROWS (fast; B-54e3, the thread index off the loop, 主开发 r16155 / r16185).
// The index that says it (which topic, what it quotes, how many replies) is made on the hub's main loop today and is to be made off it. These
// rows are what a window's page, a thread's pane and an agent's read say about each message, as TEXT, through the real engine and the
// real store: they are green on the code from before the change, and THE CHANGE MAY NOT TOUCH ONE OF THEM.
//   ① A ROOM: a topic with replies · a reply inside a topic to another reply · a quote · a quote of a quote · a quoted message the log does
//      not hold · a quoted message of another chat · a message whose replies name it as the root of a topic · a quote that heads a topic
//   ② WHAT LANDS LATER: a message appended (it joins its topic, and is quoted) · an older page (the missing message is there) · a place
//      widened (a plain message becomes a topic, its quotes with it)
//   ③ PAST THE NEWEST 5 000: a root and a quoted message older than them read «not loaded» on the newest page; the page that holds them
//      has its own quotes, and its root counts the reply that stands among the newest
//   ④ A PARENT THAT DECLARES ITS OWN THREAD (Slack's way), the vendor's own count beside ours · a thread that IS the conversation ·
//      a kind that reads no threads (mail): no place at all
//   ⑤ ONE THREAD, for the pane: asked by its root, by a reply, by its key; paged; a quote and an unknown message told by their names;
//      an agent's read of the room and of a thread, in its words
// Two things are NOT among these rows, for the change means to alter them. A message appended keeps its raw name until the index is made
// anew from the log (it will be viewed as the others are). And the records a page brought stay in the index today: after a person has
// scrolled back, the newest page draws a quote older than the 5 000 as loaded (it will read «not loaded» there, as before the scroll).
// In process: made-up messages, a scripted adapter; no vendor is asked, no clock is judged.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratchDir, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { engineSource } from './channels-engine-src.mjs';
import { checker } from './lib/check.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const ENG_REL = 'src/server/channels-engine.js';
const ENG = require(path.join(REPO, ENG_REL)), ENG_SRC = engineSource(REPO);
const CH = require(path.join(REPO, 'src/channels/index.js'));
const { makeRecord } = require(path.join(REPO, 'src/channel-record.js'));
const { ok, report } = checker();
const ROOT = scratchDir('channel-thread-index');
const M = mutantCopies('channel-thread-index', REPO);
const quiet = { log() {}, warn() {}, error() {} };
const MIN = 60e3, T0 = Date.UTC(2026, 11, 1, 9), NOW = T0 + 6000 * MIN;
const A = 'rows', MAILS = 'rows-mail', ROOM = 'room', OLD = 'old', OWN = 'own', WHOLE = 'whole';

// ── the messages: `m` = the minute of the day's first hour it was written at ──
const NAMES = { ada: 'Ada', brook: 'Brook', cass: 'Cass', dan: 'Dan' };
const msg = (conv, id, m, who, text, more = {}, acct = A) => makeRecord({ adapterId: acct, convId: conv, vendorId: id, at: T0 + m * MIN, author: { id: `u-${who}`, name: NAMES[who] }, text, ...more });
const room = () => [
  msg(ROOM, 't0', 0, 'ada', 'When do we meet?', { threadKey: 'top-a' }),
  msg(ROOM, 't1', 1, 'brook', 'At ten', { threadKey: 'top-a', root: 't0', replyTo: 't0' }),
  msg(ROOM, 't2', 2, 'cass', 'Ten is fine', { threadKey: 'top-a', root: 't0', replyTo: 't1' }),
  msg(ROOM, 'p', 3, 'dan', 'The draft is up'),
  msg(ROOM, 'q', 4, 'brook', 'Looks good', { replyTo: 'p', root: 'p' }),
  msg(ROOM, 'q2', 5, 'cass', 'One typo\nin the title', { replyTo: 'q', root: 'p' }),
  msg(ROOM, 'n', 6, 'ada', 'As I said', { replyTo: 'gone', root: 'gone' }),
  msg(ROOM, 'x', 7, 'dan', 'See there', { raw: { externalReply: { kind: 'channel' } } }),
  msg(ROOM, 'z', 8, 'ada', 'A new one'),
  msg(ROOM, 'z1', 9, 'brook', 'Mine', { threadKey: 'top-z', root: 'z', replyTo: 'z' }),
  msg(ROOM, 'k', 10, 'cass', 'Which title?', { replyTo: 'q2', root: 'p' }),
  msg(ROOM, 'k1', 11, 'dan', 'The first', { threadKey: 'top-k', root: 'k', replyTo: 'k' }),
];

/** one engine over its own folder, the made-up messages in its log; nothing of the index stands yet */
async function hub(E, tag, convs) {
  const dir = path.join(ROOT, tag); fs.mkdirSync(path.join(dir, 'channels'), { recursive: true });
  const kind = (k, read) => ({
    kind: k,
    caps: { receive: 'poll', history: 'page', pollInterval: { hot: 30, cold: 300, floor: 10 }, listConversations: true, sendAs: ['user'], identityMarking: 'none', identityMarkingWhere: null, identityMarkingText: null, tosRisk: 'none', idempotency: 'key', threading: 'thread-id', editSent: false, readReceipts: false, attachments: 'none', olderHistory: 'none', budget: { unit: 'request', default: 600, settingKey: null, metered: true },
      ...(read === 'none' ? {} : { threads: { read, replyInto: true, listing: 'separate', placements: ['chat', 'quote', 'thread'], rootReply: 'quote' } }) },
    create: () => ({
      auth: { state: async () => ({ state: 'connected', expiresAt: null, scopes: ['x'], why: null }) },
      listConversations: async () => ({ conversations: [], cursor: null, complete: true }),
      convCaps: async () => ({ read: 'yes', sendAs: ['user'], why: null, at: NOW, ...(read === 'none' ? {} : { threads: { replyInto: true, mode: 'thread', why: null } }) }),
      history: async () => ({ records: [], anchor: null, reachedAnchor: true, complete: true }),
      ...(read === 'none' ? {} : { threadHistory: async () => ({ records: [], anchor: null, reachedAnchor: true, complete: true }) }),
      send: async () => ({ ok: false }), reconcile: async () => ({ unknown: true }),
    }),
  });
  fs.writeFileSync(path.join(dir, 'channels', 'adapters.json'), JSON.stringify({ v: 1, adapters: [A, MAILS].map((id) => ({ id, kind: id, label: id, enabled: true, auth: { tokenEnc: null, expiresAt: null, scopes: [] }, lastPass: null, consecutiveFailures: 0, push: null, scan: null })) }));
  const registry = CH.createChannelRegistry(); registry.register(kind(A, 'vendor')); registry.register(kind(MAILS, 'none'));
  const eng = E.create({ dataDir: dir, env: {}, registry, broadcast: () => { }, log: quiet, serverSetting: () => undefined, liveSessions: () => [{ cid: 'agent-1', name: 'Worker', groups: [] }], now: () => NOW });
  for (const [a, c, recs] of convs) await eng.store.appendRecords(a, c, recs);
  await eng.store.index.update(() => { for (const [a, c] of convs) Object.assign(eng.store.index.entry(a, c), { title: c, kind: 'group', lastAt: T0, unread: 0, readAt: NOW, convCaps: { read: 'yes', sendAs: [], why: null, at: NOW } }); });
  return eng;
}
const minute = (at) => `:${String(Math.round((at - T0) / MIN)).padStart(2, '0')}`;
/** one message as a row: its kind, what it answers, its thread with its count — or «—» where the page says nothing of it */
const row = (r) => {
  const p = r.place; if (!p) return `${r.vendorId} —`;
  const q = p.quote, t = p.thread;
  return `${r.vendorId} ${p.kind}${q ? (q.external ? ' «elsewhere»' : q.loaded ? ` «${q.of} ${q.author}: ${q.text}»` : ` «${q.of}, not loaded»`) : ''}`
    + `${t ? ` #${t.key} ${t.isRoot ? 'root' : `of ${t.root || 'nobody'}`} ${t.count}${t.lastAt ? ` last ${minute(t.lastAt)}` : ''}${t.walked ? ' walked' : ''}${t.separate ? '' : ' inline'}` : ''}`;
};
const same = (got, want, name) => {
  const bad = []; for (let i = 0; i < Math.max(got.length, want.length); i++) if (got[i] !== want[i]) bad.push({ got: got[i], want: want[i] });
  ok(bad.length === 0, `${name} (${want.length} rows)`, bad.slice(0, 12));
  return bad.length;
};
const page = async (eng, conv, more = {}, a = A) => { const r = await eng.messagesAsync(a, conv, { limit: 50, ...more }); return (Array.isArray(r) ? r : (r && r.records) || []).map(row); };
const pane = async (eng, conv, id, more = {}) => {
  const r = await eng.threadRead(A, conv, id, more), t = r.thread || {};
  return [`${r.ok ? 'ok' : 'refused'}${r.code ? ` ${r.code}` : ''} ${t.key || 'no key'} ${t.kind || ''} root ${t.root || 'nobody'} ${t.count}${t.lastAt ? ` last ${minute(t.lastAt)}` : ''} by ${(t.participants || []).map((p) => p.name).join(', ') || 'nobody'}${r.exhausted ? '' : ' (more before)'}`, ...(r.records || []).map(row)];
};

const ROOM_ROWS = [
  't0 topic-root #top-a root 2 last :02',
  't1 topic-reply «t0 Ada: When do we meet?» #top-a of t0 2 last :02',
  't2 topic-quote «t1 Brook: At ten» #top-a of t0 2 last :02',
  'p —',
  'q quote «p Dan: The draft is up»',
  'q2 quote «q Brook: Looks good»',
  'n quote «gone, not loaded»',
  'x quote «elsewhere»',
  'z topic-root #top-z root 1 last :09',
  'z1 topic-reply «z Ada: A new one» #top-z of z 1 last :09',
  'k topic-root «q2 Cass: One typo» #top-k root 1 last :11',
  'k1 topic-reply «k Cass: Which title?» #top-k of k 1 last :11',
];
console.log('① a room, as a window\'s page says it');
const W = await hub(ENG, 'room', [[A, ROOM, room()]]);
same(await page(W, ROOM), ROOM_ROWS, 'the newest page');
same(await page(W, ROOM, { before: T0 + 6 * MIN, beforeId: 'n', limit: 2 }), ROOM_ROWS.slice(4, 6), 'two messages of the middle: the same rows as on the whole page');

console.log('② what lands later');
await W.store.appendRecords(A, ROOM, [msg(ROOM, 'a1', 12, 'dan', 'I shall be late', { threadKey: 'top-a', root: 't0', replyTo: 't2' }), msg(ROOM, 'a2', 13, 'ada', 'No matter', { replyTo: 'a1', root: 'a1' })]);
const AFTER_APPEND = [
  't0 topic-root #top-a root 4 last :13',
  't1 topic-reply «t0 Ada: When do we meet?» #top-a of t0 4 last :13',
  't2 topic-quote «t1 Brook: At ten» #top-a of t0 4 last :13',
  ...ROOM_ROWS.slice(3),
  'a1 topic-quote «t2 Cass: Ten is fine» #top-a of t0 4 last :13',
  'a2 topic-quote «a1 Dan: I shall be late» #top-a of t0 4 last :13',
];
same(await page(W, ROOM), AFTER_APPEND, 'two messages appended: a reply joins its topic, what quotes the reply goes with it, the root counts both');
await W.store.prependRecords(A, ROOM, [msg(ROOM, 'gone', -5, 'brook', 'The room is booked')]);
const AFTER_OLDER = ['gone —', ...AFTER_APPEND.map((r) => (r === 'n quote «gone, not loaded»' ? 'n quote «gone Brook: The room is booked»' : r))];
same(await page(W, ROOM), AFTER_OLDER, 'an older page landed: the message that was missing is quoted by its words');
const wide = await W.store.widenPlaces(A, ROOM, [{ vendorId: 'p', threadKey: 'top-p' }], { src: 'walk' });
ok(wide.widened.length === 1, 'the place of one message widened by the store\'s own door', wide);
same(await page(W, ROOM), AFTER_OLDER.map((r) => ({
  'p —': 'p topic-root #top-p root 3 last :10',
  [ROOM_ROWS[4]]: 'q topic-reply «p Dan: The draft is up» #top-p of p 3 last :10',
  [ROOM_ROWS[5]]: 'q2 topic-quote «q Brook: Looks good» #top-p of p 3 last :10',
  [ROOM_ROWS[10]]: 'k topic-quote «q2 Cass: One typo» #top-p of p 3 last :10',
}[r] || r)), 'a message that became a topic: its quotes are the topic\'s replies');

console.log('⑤ one thread, for the pane and for an agent');
{
  const E = await hub(ENG, 'pane', [[A, ROOM, room()]]), head = 'ok top-a vendor root t0 2 last :02 by Ada, Brook, Cass';
  for (const [id, how] of [['t0', 'its root'], ['t2', 'a reply'], ['top-a', 'its key']]) same(await pane(E, ROOM, id), [head, ...ROOM_ROWS.slice(0, 3)], `a topic asked by ${how}`);
  same(await pane(E, ROOM, 't0', { limit: 1 }), [`${head} (more before)`, ROOM_ROWS[0], ROOM_ROWS[2]], 'a page of one: the root and the newest reply');
  same(await pane(E, ROOM, 't0', { limit: 1, before: T0 + 2 * MIN, beforeId: 't2' }), [head, ROOM_ROWS[1]], 'the page before it: the older reply alone');
  same(await pane(E, ROOM, 'k'), ['ok top-k vendor root k 1 last :11 by Cass, Dan', ROOM_ROWS[10], ROOM_ROWS[11]], 'a quote that heads a topic');
  same(await pane(E, ROOM, 'q'), ['ok not-a-thread no key  root q 0 by nobody'], 'a quote is told to be no thread');
  same(await pane(E, ROOM, 'never'), ['ok thread-not-loaded no key  root never 0 by nobody'], 'a message the log does not hold, by its own name');
  const AGP = { kind: 'agent', id: 'agent-1', name: 'Worker' }, AG = { ...AGP, groups: [], msgLevelFor: () => 'none' };
  await E.setAccess(A, { kind: 'conversation', convId: ROOM }, [{ principal: AGP, authority: 'draft' }]);
  const words = (rs) => (rs || []).map((r) => `${r.vendorId} ${(r.placeText && [r.placeText.tag, r.placeText.line].filter(Boolean).join(' ')) || '—'}`);
  const rd = await E.readForAsync(AG, A, ROOM, { limit: 50 }), one = await E.readThreadFor(AG, A, ROOM, 't1');
  const AGENT_ROWS = [
    't0 [thread top-a · 2 replies · last 4 d ago]',
    't1 ↳ replying to Ada: "When do we meet?" (id t0) · in thread top-a',
    't2 ↳ quotes Brook: "At ten" (id t1) · in thread top-a',
    'p —',
    'q ↳ quotes Dan: "The draft is up" (id p)',
    'q2 ↳ quotes Brook: "Looks good" (id q)',
    'n ↳ quotes a message not loaded (id gone)',
    'x ↳ quotes a message in another chat',
    'z [thread top-z · 1 reply · last 4 d ago]',
    'z1 ↳ replying to Ada: "A new one" (id z) · in thread top-z',
    'k [thread top-k · 1 reply · last 4 d ago] ↳ quotes Cass: "One typo" (id q2)',
    'k1 ↳ replying to Cass: "Which title?" (id k) · in thread top-k',
  ];
  same(words(rd && rd.records), AGENT_ROWS, 'an agent\'s read of the room, in its words');
  same(words(one && one.records), AGENT_ROWS.slice(0, 3), 'an agent\'s read of one thread');
  await E.stop();
}

console.log('③ past the newest 5 000');
{
  const N = 5000, olds = [
    msg(OLD, 'old-p', 0, 'ada', 'The plan'), msg(OLD, 'old-q', 1, 'brook', 'Agreed', { replyTo: 'old-p', root: 'old-p' }), msg(OLD, 'old-t', 2, 'cass', 'Where to?', { threadKey: 'top-o' }),
    ...Array.from({ length: N - 1 }, (_, i) => makeRecord({ adapterId: A, convId: OLD, vendorId: `f${String(i).padStart(4, '0')}`, at: T0 + 3 * MIN + i * 1000, author: { id: 'u-dan', name: 'Dan' }, text: `line ${i}` })),
    msg(OLD, 'new-q', 100, 'dan', 'As planned', { replyTo: 'old-p', root: 'old-p' }), msg(OLD, 'new-t', 101, 'ada', 'To the lake', { threadKey: 'top-o', root: 'old-t', replyTo: 'old-t' })];
  const E = await hub(ENG, 'past', [[A, OLD, olds]]);
  same(await page(E, OLD, { limit: 2 }), ['new-q quote «old-p, not loaded»', 'new-t topic-reply «old-t, not loaded» #top-o of nobody 1 last :101'], `the newest page of ${olds.length} messages: what the newest ${N} do not hold is said to be not loaded (a reply is read beside them)`);
  await E.stop();
  const F = await hub(ENG, 'past-older', [[A, OLD, olds]]);
  same(await page(F, OLD, { before: T0 + 3 * MIN, beforeId: 'f0000', limit: 3 }), ['old-p —', 'old-q quote «old-p Ada: The plan»', 'old-t topic-root #top-o root 1 last :101'], 'the page that holds them: its own quote is loaded, and its root counts the reply that stands among the newest');
  await F.stop();
}

console.log('④ other shapes');
{
  const own = [msg(OWN, 's0', 0, 'ada', 'Lunch?', { threadKey: 's0' }), msg(OWN, 's1', 1, 'brook', 'Yes', { threadKey: 's0', root: 's0', replyTo: 's0' }), msg(OWN, 's2', 2, 'cass', 'Outside', { threadKey: 's0', root: 's0', replyTo: 's0' })];
  const whole = [msg(WHOLE, 'w1', 0, 'ada', 'First words', { threadKey: WHOLE }), msg(WHOLE, 'w2', 1, 'brook', 'An answer', { threadKey: WHOLE, replyTo: 'w1' })];
  const mails = [msg('letters', 'l1', 0, 'ada', 'Dear all', { threadKey: 'th-1' }, MAILS), msg('letters', 'l2', 1, 'brook', 'Dear Ada', { threadKey: 'th-1', replyTo: 'l1', root: 'l1' }, MAILS)];
  const E = await hub(ENG, 'shapes', [[A, OWN, own], [A, WHOLE, whole], [MAILS, 'letters', mails]]);
  same(await page(E, OWN), ['s0 topic-root #s0 root 2 last :02', 's1 topic-reply «s0 Ada: Lunch?» #s0 of s0 2 last :02', 's2 topic-reply «s0 Ada: Lunch?» #s0 of s0 2 last :02'], 'a parent that declares its own thread');
  await E.store.appendSide(A, OWN, [{ k: 'th', msg: 's0', at: NOW, src: 'history', count: 7, lastAt: T0 + 30 * MIN, replyUsers: ['u-dan'] }]);
  await E.store.index.update(() => { E.store.index.entry(A, OWN).threadWalks = { s0: NOW }; });
  same(await page(E, OWN), ['s0 topic-root #s0 root 7 last :30 walked', 's1 topic-reply «s0 Ada: Lunch?» #s0 of s0 2 last :02 walked', 's2 topic-reply «s0 Ada: Lunch?» #s0 of s0 2 last :02 walked'], 'the vendor\'s own count on the root, where it is the later one; a thread that was loaded says so');
  same(await page(E, WHOLE), ['w1 —', 'w2 quote «w1 Ada: First words»'], 'a thread that is the conversation itself: no thread is drawn, the quote is');
  same(await page(E, 'letters', {}, MAILS), ['l1 —', 'l2 —'], 'a kind that reads no threads: the page says nothing of places');
  const none = await E.threadRead(MAILS, 'letters', 'l1');
  ok(none.ok === false && none.code === 'not-supported', `…and one thread of it is refused by name (${none.code})`, none);
  await E.stop();
}
await W.stop();

console.log('⑥ the rows can fail: an engine over a copy of its places, and a copy of the engine, each with one line out');
{
  const PL_REL = 'src/server/channel-places.js', PL_SRC = fs.readFileSync(path.join(REPO, PL_REL), 'utf8');
  const count = async (from, to, why, tag, drive) => { const E = await hub(M.load(ENG_REL, anchored(ENG_SRC, from, to, why), tag), tag, [[A, ROOM, room()]]); const got = await drive(E); await E.stop(); return got; };
  const unfolded = M.write(PL_REL, anchored(PL_SRC, 'if (e) { fold(e, w, viewer(adapterId).view); fit(e); }', 'if (e) fit(e);', 'an appended message left out of the index'), 'no-fold', { esm: false });
  const r1 = await count("require('./channel-places.js')", `require(${JSON.stringify(unfolded)})`, 'the engine over that copy', 'no-fold', async (E) => { await page(E, ROOM); await E.store.appendRecords(A, ROOM, [msg(ROOM, 'a1', 12, 'dan', 'I shall be late', { threadKey: 'top-a', root: 't0', replyTo: 't2' })]); return page(E, ROOM, { before: T0 + 3 * MIN, beforeId: 'p', limit: 3 }); });
  ok(r1[0] === ROOM_ROWS[0], `RED (an appended message left out of the index): the root still counts two («${r1[0]}»)`, r1);
  const r2 = await count("const separate = th.listing === 'separate';\n    const t = now();", "const separate = th.listing === 'separate'; ix = null;\n    const t = now();", 'a page drawn without its index', 'no-index', (E) => page(E, ROOM));
  ok(r2.length === 12 && r2.every((x) => x.endsWith(' —')), 'RED (a page drawn without its index): no message says where it stands', r2);
}
report();
