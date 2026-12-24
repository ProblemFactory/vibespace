#!/usr/bin/env node
// WHAT A REPLY READS OF THE SAVED MESSAGES, AND WHAT IT DOES WHEN THEY CANNOT BE READ (fast; B-54e3, 主开发 r16209 C / D / E). A reply answers a
// stored message: who wrote it, whether it stands in a thread, what the service is handed about it. All of it is read off the loop, the reads of
// one reply have ONE bound together, and «this message is not there» is never said where the truth is «the file did not answer». The REAL engine
// and the REAL store over a real folder (scripts/channel-files-world.mjs), a scripted service.
//   ① WHERE THE REPLY GOES with nothing in memory: on Lark and on Slack the place, the thread's own id and the rule are what an index gives; a
//      channel that has no threads asks none; no send begins an index. RED: the place left empty; Slack's root not read; the index waited for.
//      THE SAID PRICE: a message that heads a thread through its children alone is read as outside it. A thread whose root is older than the
//      index holds is told from the root's own record. RED: the index trusted without it.
//   ② AN INDEX THAT NEVER GETS READY holds no reply, a person's or an agent's. RED the index waited for. The walk that brings the reply back into
//      its thread is owed from before its wait: a hub that stops in it loses nothing; the index landing in time pays it, else the timer does,
//      an account switched off while the timer's walk waited, a vault locked under it, or a disk that refused what it brought, owes it still, the
//      pass failed by it and a full one said by its name. RED it is dropped in silence; each forgets it.
//   ③ A READ THAT NEVER COMES BACK: refused at the bound by its name, nothing created; who asks again is told at once, with no second read; the
//      late read sends nothing; then the next reply goes. ONE bound for all the reads of a reply. RED: no bound (it goes out late); a bound a read.
//   ④ «COULD NOT BE READ» IS NOT «NOT THERE», for each that asks: a reply, a mail's newest message, Approve, a send let go after a wait, a lost
//      send's check, a reaction, a recall, the people a message names; and the SECOND read of an approved reaction or recall. Nothing is handed
//      to the service, and the card still waits, with nothing of the refused press kept. The red is cut in the STORE: its release form, which
//      answers a failed read as a message that is not there. A send held again while a release runs still goes. RED: its timer lost in that run.
//      AND WHO READS IS TOLD THE SAME (r16351): an agent's read around a message, a file of it (a person's, an agent's), its details, a reaction the
//      service pushes: that one is not acknowledged, so it comes again, and is kept then. RED each: «not there», and the reaction gone. The same for one
//      pushed right beside its own message, which is not written yet. Where the account's logs are larger than one search reads, «not found» is no miss.
//   ⑤ THE WORDS STAY IN THE BOX, refused before the row stood or after it. RED the box emptied.
// In process: made-up messages; no vendor is asked; no clock is judged.
import { anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { checker } from './lib/check.mjs';
import {
  REPO, require, ENG, ENG_SRC, ST_SRC, ENG_REL, read, CH, M, A, ROOM, NOW, sleep, until, seam, gate, land, counted, msg, talk, byLine, AGP, AG, world, look, overStore, engineWith,
} from './channel-files-world.mjs';   // the one world of this suite, test-channel-loop-files and test-channel-count-reads

const { ok, report } = checker();
const P = require(path.join(REPO, 'src/channel-policy.js')), LC = require(path.join(REPO, 'src/server/loop-counts.js'));

// ── the services: each one's own row of what a thread is there ──
const REG = CH.createChannelRegistry();
for (const mod of [require(path.join(REPO, 'src/channels/lark.js')), require(path.join(REPO, 'src/channels/slack.js')), require(path.join(REPO, 'src/channels/gmail.js'))]) REG.register(mod);
const threadsOf = (kind) => { const { filePlacements, ...row } = REG.capsOf(kind).threads; void filePlacements; return row; };
const LARK = { caps: { threads: threadsOf('lark') } }, SLACK = { caps: { threads: threadsOf('slack') } };
const HANDED = [];   // what a mail's service was handed as the message it answers
const MAIL = { caps: { threads: threadsOf('gmail'), replyEnvelope: true }, verbs: () => ({ threadHistory: undefined, replyEnvelope: async (c, { anchorId, stored }) => { HANDED.push(stored ? stored.vendorId : null); return { anchorId, to: 'reader@example.test', subject: 'made up' }; } }) };
const CHAN = 'chan', HEAD = 'headed';
/** Slack's way: a thread is named by its root's own id; the root of the second declares nothing */
const slackTalk = (c) => talk(c).map((r, i) => (i === 1 ? { ...r, threadKey: `${c}-m1` } : i === 2 ? { ...r, threadKey: `${c}-m1`, root: `${c}-m1`, replyTo: `${c}-m1` } : i === 6 ? { ...r, threadKey: `${c}-m5`, root: `${c}-m5`, replyTo: `${c}-m5` } : r));
/** a plain message that a later one names as its thread's root */
const headed = (c) => talk(c).map((r, i) => (i === 6 ? { ...r, threadKey: `${c}-late`, root: `${c}-m5`, replyTo: `${c}-m5` } : r));
/** the same talk, a file at one message */
const FILED = 'filed', filed = (c) => talk(c).map((r, i) => (i === 2 ? { ...r, attachments: [{ id: 'part-1', name: 'notes.txt', bytes: 4, mime: 'text/plain' }] } : r));
const MADE = { [FILED]: ['filed', [[FILED, filed(FILED), byLine(FILED)]]], [ROOM]: ['room', [[ROOM, talk(ROOM), byLine(ROOM)]]], [CHAN]: ['chan', [[CHAN, slackTalk(CHAN), byLine(CHAN)]]], [HEAD]: ['headed', [[HEAD, headed(HEAD), byLine(HEAD)]]] };

const proposals = (w) => Object.values(w.eng.store.outbox.snapshot().proposals || {});
const said = (p) => (p ? { placement: p.placement, key: p.threadKey == null ? null : p.threadKey, rule: p.placementDefaulted || null, quote: !!(p.replyQuote && p.replyQuote.text) } : null);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const UNREAD = 'saved-messages-unread';

// ── copies ──
const ASKS = "{ by: 'send', standing: true, waitMs: places.LIMITS.ixMs }", NO_THREADS = "    if (!record || threadsRow(registry.capsOf(rec.kind)).read === 'none') return { topic: null };\n";
const WAITS = M.load(ENG_REL, anchored(anchored(ENG_SRC, ASKS, "{ by: 'send' }", 'the index waited for'), NO_THREADS, '', 'by every kind'), 'waits-for-the-index');
/** the store as it was released: a read that failed answers as a message that is not there, and as an empty log */
const NOT_THERE = overStore(anchored(anchored(ST_SRC,
  '  async function lookUpRecord(adapterId, convId, vendorId) {\n', '  async function lookUpRecord(...a) { return { record: (await lookUpTold(...a)).record, unread: null }; }\n  async function lookUpTold(adapterId, convId, vendorId) {\n', 'the finder of the release'),
  '  async function readTailSettled(adapterId, convId, opts = {}) {\n', '  async function readTailSettled(...a) { try { return await readTailTold(...a); } catch { return { records: [], whole: true }; } }\n  async function readTailTold(adapterId, convId, opts = {}) {\n', 'a failed read taken for an empty log'), 'not-there');

// (started here, judged in ④: it waits for the engine's own timers, beside every other scene)
const heldAgain = async (E, tag) => {
  let free = () => {}; const stands = new Promise((r) => { free = r; });
  const w = await world(E, tag, MADE[ROOM], { ...LARK, verbs: (x) => ({ send: async (c, o) => {
    x.sent.push(o.text); const n = x.sent.filter((t) => t === o.text).length;
    if (n === 1 || (n === 2 && o.text === 'first')) return { ok: false, code: 'rate-limited', retryable: true, detail: { held: true, heldUntil: x.now || NOW, vendor: 'the service' } };
    if (o.text === 'second') await stands;
    return { ok: true, vendorMessageId: `sent-${x.sent.length}`, at: NOW, sentAs: 'user', observed: {} };
  } }) });
  for (const text of ['first', 'second']) { await w.send(ROOM, { text }); w.now = (w.now || NOW) + 1; }
  w.now = NOW + 60e3; const run = w.eng.releaseHeld(A);
  await until(() => w.sent.length === 4); const inside = await until(() => globalThis.sendReadsJoined.includes(tag));   // the first is held again, and its timer has fired while the second stands in the same release
  w.now = NOW + 120e3; free(); await run; const st = () => proposals(w).map((p) => `${p.text} ${p.state}`).sort().join(', ');
  const out = { inside, atEnd: st() }; await until(() => proposals(w).every((p) => p.state === 'sent'), tag.endsWith('-red') ? 400 : 1200); out.then = st(); await w.end(); return out;
};
globalThis.sendReadsJoined = [];   // whose timer fell inside a release under way: a line added to both copies says it, nothing of the road is changed
const joins = (src, tag) => M.load(ENG_REL, anchored(src, '    if (heldReleasing.has(k)) return heldReleasing.get(k);', `    if (heldReleasing.has(k)) globalThis.sendReadsJoined.push('${tag}');\n    if (heldReleasing.has(k)) return heldReleasing.get(k);`, 'a timer inside a release'), tag);
const HELD_AGAIN = [heldAgain(joins(ENG_SRC, 'held-again'), 'held-again'), heldAgain(joins(anchored(ENG_SRC, ' rearmHeld(k, 1000); }', ' }', 'no look at the end'), 'held-again-red'), 'held-again-red')];

console.log('① where the reply goes, with nothing in memory');
{
  const place = async (E, tag, conv, kind, input, stand = false) => {
    const w = await world(E, tag, MADE[conv], kind);
    if (stand) await w.eng.messagesAsync(A, conv, { limit: 50 });
    const c = await counted(w, () => w.send(conv, input));
    const out = { ...said(c.r && c.r.proposal), sent: w.sent.length, on: w.sent[0] && w.sent[0].replyAnchor ? w.sent[0].replyAnchor.vendorId : null, reads: c.reads, of: c.of };
    await w.end(); return out;
  };
  const T = (placement, key, rule) => ({ placement, key, rule, quote: true });
  const CASES = [
    ['Lark, a thread asked for, a reply inside a topic', ROOM, LARK, { replyTo: `${ROOM}-m2`, placement: 'thread' }, T('thread', `${ROOM}-top`, null)],
    ['Lark, only the message named, inside a topic', ROOM, LARK, { replyTo: `${ROOM}-m2` }, T('thread', `${ROOM}-top`, 'parent-in-thread')],
    ['Lark, a thread the side log alone names', ROOM, LARK, { replyTo: `${ROOM}-m9` }, T('thread', `${ROOM}-by-line`, 'parent-in-thread')],
    ['Lark, a plain message', ROOM, LARK, { replyTo: `${ROOM}-m3` }, T('quote', null, 'root')],
    ['Slack, only the message named, a reply in a thread', CHAN, SLACK, { replyTo: `${CHAN}-m2` }, T('thread', `${CHAN}-m1`, 'parent-in-thread')],
    ['Slack, the root of a thread', CHAN, SLACK, { replyTo: `${CHAN}-m1` }, T('thread', `${CHAN}-m1`, 'parent-in-thread')],
    ['Slack, a reply whose root declares nothing', CHAN, SLACK, { replyTo: `${CHAN}-m6` }, T('thread', null, 'root')],
    ['Slack, a plain message', CHAN, SLACK, { replyTo: `${CHAN}-m3` }, T('thread', null, 'root')],
    ['a mail', ROOM, MAIL, { replyTo: `${ROOM}-m2` }, T('quote', null, 'root')],
  ];
  const before = LC.peek().threadIndexes.by.send;
  const got = await Promise.all(CASES.map(async ([what, conv, kind, input, want], i) => {
    const [cold, stands] = await Promise.all([place(ENG, `cold-${i}`, conv, kind, input), place(ENG, `stands-${i}`, conv, kind, input, true)]);
    const f = (x) => ({ placement: x.placement, key: x.key, rule: x.rule, quote: x.quote });
    return { what, good: same(f(cold), want) && same(f(stands), want) && cold.sent === 1 && cold.on === input.replyTo, reads: cold.reads + stands.reads, cold, stands, want };
  }));
  const begun = LC.peek().threadIndexes.by.send - before;
  ok(got.every((x) => x.good), `${got.length} replies: the place, the thread's id, the rule and the quoted words are the same whether an index stands or not, and the service is handed the message`, got.filter((x) => !x.good));
  ok(HANDED.length === 2 && HANDED.every((x) => x === `${ROOM}-m2`), 'a mail\'s service is handed the message that was read: no second look of its own', HANDED);
  ok(got.every((x) => x.reads === 0) && begun === 0, 'none of them reads a file on the loop, and none begins an index', { begun, on: got.filter((x) => x.reads) });

  const b0 = LC.peek().threadIndexes.by.send;
  const mail = await place(WAITS, 'mail-waits', ROOM, MAIL, { replyTo: `${ROOM}-m3` });   // a plain message: one inside a topic is refused by that copy, for a mail has none
  ok(mail.sent === 1 && LC.peek().threadIndexes.by.send === b0 + 1, 'RED, the index waited for by every kind, as released: a mail\'s answer makes one', { mail, b0 });
  const [empty, rootless] = await Promise.all([
    place(engineWith('left-empty', '    const near = [record];\n', '    if (!ix) return { topic: null };\n    const near = [record];\n'), 'left-empty', ROOM, LARK, { replyTo: `${ROOM}-m2` }),
    place(engineWith('no-root', '      if (r.record) near.push(r.record);\n', ''), 'no-root', CHAN, SLACK, { replyTo: `${CHAN}-m2` }),
  ]);
  ok(empty.placement === 'quote' && empty.key === null, 'RED, no index and nothing in its place: an answer inside a topic goes out as a quote beside it', empty);
  ok(rootless.key === null && rootless.rule === 'root', 'RED, Slack\'s root not read: the reply does not know its thread', rootless);
  // the index holds the answered message and not the root its thread is named by: ten records of twelve, a reply one of them, the root the second oldest
  const OLD = { ...SLACK, limits: { records: 10, beside: 0 } }, TRUSTED = engineWith('index-trusted', ' && (!named || ix.byId.has(key))', '');
  const [older, trusted] = await Promise.all([place(ENG, 'old-root', CHAN, OLD, { replyTo: `${CHAN}-m2` }, true), place(TRUSTED, 'old-root-red', CHAN, OLD, { replyTo: `${CHAN}-m2` }, true)]);
  ok(older.placement === 'thread' && older.key === `${CHAN}-m1` && older.rule === 'parent-in-thread', 'a thread whose root is older than the index holds: the same place as with no index at all', older);
  ok(trusted.key === null && trusted.rule === 'root', 'RED, the index trusted without the root: one and the same reply goes elsewhere once a page was read', trusted);
  const [price, known] = await Promise.all([place(ENG, 'price', HEAD, LARK, { replyTo: `${HEAD}-m5` }), place(ENG, 'price-stands', HEAD, LARK, { replyTo: `${HEAD}-m5` }, true)]);
  ok(price.placement === 'quote' && price.key === null && known.placement === 'thread' && known.key === `${HEAD}-late`, 'THE SAID PRICE: a message that heads a thread only through its children is read as outside it while no index stands', { price, known });
}

/** an agent that may send by itself here */
async function direct(w, conv) {
  const s = await w.eng.setReach(A, conv, { principal: AGP, level: 'visible' });
  const p = await w.eng.setPolicy(A, conv, 'direct'), a = await w.eng.setAccess(A, { kind: 'conversation', convId: conv }, [{ principal: AGP, authority: 'send' }]);   // first the mode: under review no agent is given «send»
  if (!(s && s.ok && a && a.ok && p && p.ok)) throw new Error(`SETUP: the agent may not send by itself: ${JSON.stringify([s, a, p])}`);
}
const ON = { 'channels.guardOffHours': false };
const asPerson = (w, conv, more) => w.send(conv, more), asAgent = (w, conv, more) => w.eng.propose(AG, A, conv, { text: 'made-up words', ...more });

console.log('② an index that never gets ready');
{
  // THE GATE HOLDS ONE READ, THE SECOND OF THE LOG. The page answers «later» at its 40 ms, and on a slow machine that is before the index's read has
  // opened the file: a reply sent then was the second reader, and stood in the index's place till its own bound (red once in the candidate's hosted run)
  const indexHeld = (w) => until(() => (seam.opens.get(w.file[ROOM].log) || 0) >= 2);
  const run = async (E, tag, ask) => {
    const w = await world(E, tag, MADE[ROOM], { ...LARK, settings: ON, limits: { pageMs: 40, waitMs: 60000 } });
    await direct(w, ROOM);
    const h = gate(w.file[ROOM].log, { skip: 1, only: true });   // the page's own read comes back; the index's stands; every read after it comes back
    const page = await w.eng.messagesAsync(A, ROOM, { limit: 50 }), held = await indexHeld(w);
    const p = look(ask(w, ROOM, { replyTo: `${ROOM}-m2` }));
    await until(() => p.ended, tag.endsWith('-red') ? 80 : 1200);
    const out = { held, later: page.places || null, ended: p.ended, sent: w.sent.length, ...said(p.value && p.value.proposal) };
    h.go(); await until(() => p.ended); await sleep(20); out.then = w.sent.length;
    await w.end(); return out;
  };
  const [me, agent, waits] = await Promise.all([run(ENG, 'no-end-person', asPerson), run(ENG, 'no-end-agent', asAgent), run(WAITS, 'no-end-red', asAgent)]);
  for (const [who, x] of [['a person', me], ['an agent', agent]]) ok(x.held && x.later === 'later' && x.ended && x.sent === 1 && x.then === 1 && x.placement === 'thread' && x.key === `${ROOM}-top`, `${who}'s reply goes while the index stands on its read, into its thread, once`, x);
  ok(waits.held && waits.later === 'later' && !waits.ended && waits.sent === 0 && waits.then === 1, 'RED, the index waited for: the reply stands as long as that read does', waits);

  // the walk that brings the reply back into its thread begins at the newest one held: it waits for the index, and the thread is owed it from before that
  const owes = async (E, tag, how) => {
    let walks = 0; const threadHistory = async () => { walks++; return { records: [], anchor: null, reachedAnchor: true, complete: true }; };
    const w = await world(E, tag, MADE[ROOM], { ...LARK, limits: { pageMs: 40, waitMs: how === 'in time' ? 60000 : 60 }, verbs: () => ({ threadHistory }) });
    const h = gate(w.file[ROOM].log, { skip: 1, only: true }), mark = () => !!(w.row(ROOM).threadOwed || {})[`${ROOM}-top`];
    await w.eng.messagesAsync(A, ROOM, { limit: 50 });
    const held = await indexHeld(w), r = await w.send(ROOM, { replyTo: `${ROOM}-m2` });
    const out = { held, ok: !!(r && r.ok), code: (r && r.code) || null, sent: w.sent.length, owed: await until(mark, tag.endsWith('-red') ? 60 : 1200), walks };
    if (how === 'late') await sleep(300);   // its own wait is over, and refused by name
    h.go();
    if (how === 'late') for (let i = 1; i <= (tag.endsWith('-red') ? 20 : 400) && !(walks && !mark()); i++) { w.now = NOW + i * 60e3; await w.eng.pass(A); await sleep(5); }   // the timer's turns
    out.paid = await until(() => walks === 1 && !mark(), tag.endsWith('-red') ? 60 : 1200); out.then = walks;
    await w.end(); return out;
  };
  const FORGETS = engineWith('owes-nothing', 'const owe = () => markPlaces(p.adapterId, p.convId, [p]), ', 'const owe = () => null, ');
  const [time, late, lateRed] = await Promise.all([owes(ENG, 'owes-in-time', 'in time'), owes(ENG, 'owes-late', 'late'), owes(FORGETS, 'owes-late-red', 'late')]);
  ok(time.held && time.ok && time.sent === 1 && time.owed && time.walks === 0 && time.paid && time.then === 1, 'the reply went, and its thread is owed its walk while that walk still waits for the index; the index landed: one walk, nothing owed', time);
  ok(late.held && late.ok && late.sent === 1 && late.owed && late.walks === 0 && late.paid && late.then === 1, 'the index late past that wait: the timer makes the walk once it can be had, and nothing is owed', late);
  ok(lateRed.held && lateRed.ok && lateRed.sent === 1 && !lateRed.owed && !lateRed.paid && lateRed.then === 0, 'RED, the refusal swallowed as it was: nobody will bring the reply back', lateRed);

  // the account switched off while the timer's walk waits: the walk is refused by that name, the mark stands for when it is switched on
  const off = async (E, tag) => {
    const w = await world(E, tag, MADE[ROOM], { ...LARK, limits: { pageMs: 40, waitMs: 60000 } }), mark = () => !!(w.row(ROOM).threadOwed || {})[`${ROOM}-top`];
    await w.eng.store.index.update(() => { w.eng.store.index.entry(A, ROOM).threadOwed = { [`${ROOM}-top`]: NOW }; });
    const h = gate(w.file[ROOM].log, { only: true }), p = look(w.eng.pass(A));
    const held = await until(() => w.opens(ROOM) > 0); await w.eng.setEnabled(A, false); h.go(); await until(() => p.ended);
    if (tag.endsWith('-red')) await until(() => !mark()); else await sleep(60);
    const out = { held, ended: p.ended, owed: mark() }; await w.end(); return out;
  };
  const [of, ofr] = await Promise.all([off(ENG, 'owes-off'), off(engineWith('off-forgets', "'places-unread', 'disabled', 'vault-locked'].includes(code)", "'places-unread', 'vault-locked'].includes(code)"), 'owes-off-red')]);
  ok(of.held && of.ended && of.owed, 'switched off while the timer\'s walk waited: the thread is owed its walk still', of);
  ok(ofr.held && ofr.ended && !ofr.owed, 'RED, that name not known there: the mark is gone, and nobody walks the thread once it is switched on', ofr);
  // the vault locked under the timer's walk: the service answers nothing without the sign-in, and the walk is refused by that name
  const locked = async (E, tag) => {
    let asked = 0; const threadHistory = async () => { asked++; throw new CH.ChannelError('vault-locked', 'the vault is locked'); };
    const w = await world(E, tag, MADE[ROOM], { ...LARK, verbs: () => ({ threadHistory }) }), mark = () => !!(w.row(ROOM).threadOwed || {})[`${ROOM}-top`];
    await w.eng.store.index.update(() => { w.eng.store.index.entry(A, ROOM).threadOwed = { [`${ROOM}-top`]: NOW }; });
    await w.eng.pass(A); const out = { asked, owed: mark() }; await w.end(); return out;
  };
  const [lo, lor] = await Promise.all([locked(ENG, 'owes-locked'), locked(engineWith('lock-forgets', "'disabled', 'vault-locked'].includes(code)", "'disabled'].includes(code)"), 'owes-locked-red')]);
  ok(lo.asked === 1 && lo.owed, 'the vault locked under the timer\'s walk: the thread is owed its walk still', lo);
  ok(lor.asked === 1 && !lor.owed, 'RED, that name not known there: the mark is gone', lor);
  // this computer's disk refuses the reply that the timer's walk brought (full, or in error): the pass fails by it, as in a conversation's own fetch
  const disk = async (E, tag, code) => {
    let asked = 0, w = null, l = null; const threadHistory = async () => {
      asked++; l = land(w.file[ROOM].log, { code });
      return { records: [msg(ROOM, 'brought', 30, 'brook', 'one more', { threadKey: `${ROOM}-top`, root: `${ROOM}-m1`, replyTo: `${ROOM}-m1` })], anchor: 'a1', reachedAnchor: true, complete: true };
    };
    w = await world(E, tag, MADE[ROOM], { ...LARK, verbs: () => ({ threadHistory }) }); const mark = () => !!(w.row(ROOM).threadOwed || {})[`${ROOM}-top`];
    await w.eng.store.index.update(() => { w.eng.store.index.entry(A, ROOM).threadOwed = { [`${ROOM}-top`]: NOW }; });
    const r = await w.eng.pass(A); if (l) l.go();
    const out = { asked, ok: !!(r && r.ok), why: (r && r.why) || null, owed: mark() }; await w.end(); return out;
  };
  const TAKEN = engineWith('disk-forgets', '    if (r && r.errno) throw ', '    if (false) throw ');
  const [di, dir] = await Promise.all([[ENG, 'owes-disk'], [TAKEN, 'owes-disk-red']].map(([E, tag]) => Promise.all(['ENOSPC', 'EIO'].map((code) => disk(E, `${tag}-${code}`, code)))));
  ok(di.every((x) => x.asked === 1 && !x.ok && x.owed) && di[0].why === 'disk-full', 'the disk refused what the timer\'s walk brought: the pass fails, a full disk by its name, and the thread is owed its walk still', di);
  ok(dir.every((x) => x.asked === 1 && x.ok && !x.owed), 'RED, taken for an answer of the service: the pass ends well, the mark is gone, and nobody hears of the disk', dir);
}

console.log('③ a read that never comes back');
{
  const run = async (E, tag, ask) => {
    const w = await world(E, tag, MADE[ROOM], { ...LARK, settings: ON, limits: { sendMs: 80 } });
    await direct(w, ROOM);
    const h = gate(w.file[ROOM].log), first = look(ask(w, ROOM, { replyTo: `${ROOM}-m2` }));
    await until(() => first.ended, 120);
    const out = { ended: first.ended, code: (first.value && first.value.code) || null, why: (first.value && first.value.why) || null, retry: (first.value && first.value.retryAfterSec) || null, rows: proposals(w).length, opens: w.opens(ROOM) };
    if (first.ended) { const again = await ask(w, ROOM, { replyTo: `${ROOM}-m2` }); out.again = again.code || null; out.opens2 = w.opens(ROOM); }
    h.go(); await until(() => first.ended); await sleep(60);
    out.late = w.sent.length; out.lateRows = proposals(w).length;
    if (out.code) { const next = await ask(w, ROOM, { replyTo: `${ROOM}-m2` }); out.next = !!(next && next.ok); out.sent = w.sent.length; }
    await w.end(); return out;
  };
  const BOUND = 'try { return await readWithin(`message ${adapterId}/${convId}`, start, left, left); } finally { left -= performance.now() - t0; }';
  const [me, agent, open] = await Promise.all([run(ENG, 'never-person', asPerson), run(ENG, 'never-agent', asAgent), run(engineWith('no-bound', BOUND, 'void t0; return await start();'), 'never-red', asAgent)]);
  for (const [who, x] of [['a person', me], ['an agent', agent]]) {
    ok(x.ended && x.code === UNREAD && x.why === 'ETIMEDOUT' && x.retry === 1 && x.rows === 0, `${who} is told by name at the bound, with when to try again, and no row is made`, x);
    ok(x.again === UNREAD && x.opens2 === x.opens && x.late === 0 && x.lateRows === 0, '…asked again: told at once, no second read; the read that comes back late sends nothing', x);
    ok(x.next && x.sent === 1, '…and then the next reply goes, once', x);
  }
  ok(!open.ended && open.late === 1, 'RED, no bound on the road, as released: the reply stands, and goes out whenever the disk comes back', open);

  // one bound for all the reads of a reply: what each is given is what the ones before it left
  const given = async (tag, spent) => {
    const w = await world(engineWith(tag, BOUND, `(globalThis.sendReadsGiven = globalThis.sendReadsGiven || []).push(left); ${spent ? BOUND : BOUND.replace('finally { left -= performance.now() - t0; }', 'finally { void t0; }')}`), tag, MADE[CHAN], SLACK);
    globalThis.sendReadsGiven = []; const r = await w.send(CHAN, { replyTo: `${CHAN}-m2` }), list = globalThis.sendReadsGiven; await w.end();
    return { ok: !!(r && r.ok), n: list.length, falls: list.every((x, i) => i === 0 || x < list[i - 1]) };
  };
  const one = await given('one-bound', true), each = await given('a-bound-each', false);
  ok(one.ok && one.n === 3 && one.falls, 'the message, its thread\'s root, and the look right before the row: three reads, one bound between them', one);
  ok(each.n === 3 && !each.falls, 'RED, a bound for each: three times the wait', each);
}

console.log('④ «could not be read» is not «not there»');
{
  const RX = {
    caps: { threads: threadsOf('lark'), reactions: { read: 'events', add: true, remove: 'own', vocabulary: 'names', custom: 'none', perMessageMax: null }, revisions: { recall: true, edit: true, how: 'byid' }, canRecall: { windowSec: null } },
    verbs: (w) => ({
      react: async () => ({ ok: true }), unreact: async () => ({ ok: true }), reactionSet: async () => ({ keys: [{ key: 'THUMBSUP', glyph: '+', label: 'up' }], quick: ['THUMBSUP'] }), revisionOf: async () => ({ state: 'same' }), recall: async () => ({ ok: true }),
      convCaps: async () => ({ read: 'yes', sendAs: ['user'], why: null, at: NOW, threads: { replyInto: true, mode: 'thread', why: null }, reactions: { read: true, add: true, why: null } }), ...(w.verbs || {}),
    }),
  };
  const NAMES = { caps: { threads: threadsOf('lark'), prepareSend: true }, verbs: () => ({ prepareSend: async (c, { text }) => ({ text, mentions: [], notifies: [], plain: [], unresolved: [], tooLong: false }) }) };
  const cut = (w, c) => gate(w.file[c].log, { held: false, code: 'EIO' });
  /** one ask under a log that says no, from a world with nothing in memory */
  const asked = async (E, tag, kind, ask, before = null) => {
    const w = await world(E, tag, MADE[ROOM], kind); if (before) await before(w);
    const h = cut(w, ROOM), r = await ask(w), out = { code: r.code || null, why: r.why || null, ok: r.ok === true, rows: proposals(w).length, sent: w.sent.length };
    h.go(); await w.end(); return out;
  };
  const seen = (w) => w.eng.setReach(A, ROOM, { principal: AGP, level: 'visible' });
  const ASK = [
    ['a person\'s reply', LARK, (w) => w.send(ROOM, { replyTo: `${ROOM}-m2` })],
    ['an agent\'s reply', LARK, (w) => asAgent(w, ROOM, { replyTo: `${ROOM}-m2` }), seen],
    ['a mail that names no message', MAIL, (w) => w.send(ROOM)],
    ['a reaction', RX, (w) => w.eng.proposeReaction(AG, A, ROOM, { msg: `${ROOM}-m2`, key: 'THUMBSUP' }), async (w) => { await seen(w); await w.eng.proposeReaction(AG, A, ROOM, { msg: 'no-such', key: 'THUMBSUP' }); await sleep(20); }],
    ['a recall', RX, (w) => w.eng.proposeRecall(AG, A, ROOM, { msg: `${ROOM}-m2` }), seen],
    ['the people a message may name', NAMES, (w) => w.send(ROOM, { text: 'a word for Ada' })],
  ];
  const [g, r] = await Promise.all([ENG, NOT_THERE].map((E, k) => Promise.all(ASK.map(([, kind, ask, before], i) => asked(E, `unread-${k ? 'red-' : ''}${i}`, kind, ask, before)))));
  ASK.forEach(([what], i) => {
    ok(g[i].code === UNREAD && g[i].why === 'EIO' && g[i].rows === 0 && g[i].sent === 0, `${what}: told by name that the saved messages could not be read, nothing made, nothing sent`, g[i]);
    ok(r[i].code !== UNREAD && (i === 5 ? r[i].ok && r[i].sent === 1 : !r[i].ok), i === 5 ? 'RED, the store\'s release form: it goes out as if nobody were known here' : `RED, the store's release form: «${r[i].code}»`, r[i]);
  });

  // …and those that only read: nobody is told that a message which is there is not, and the service is asked nothing for it
  const FACTS = { caps: { facts: ['to'], factsOf: true, attachments: 'fetch' }, verbs: (x) => ({ factsOf: async () => { x.sent.push('facts'); return { facts: {} }; }, fetchAttachment: async () => { x.sent.push('file'); return null; } }) };
  const READS = [
    ['an agent\'s read around a message', (w) => w.eng.readAroundFor(AG, A, ROOM, `${ROOM}-m2`)],
    ['a file of a message, for a person', (w) => w.eng.attachment(A, ROOM, 'part-1', { msg: `${ROOM}-m2` })],
    ['a file of a message, for an agent', (w) => w.eng.attachment(A, ROOM, 'part-1', { msg: `${ROOM}-m2`, by: 'agent', principal: AG })],
    ['the details of a message', (w) => w.eng.messageFacts(A, ROOM, `${ROOM}-m2`)],
  ];
  const [rg, rr] = await Promise.all([ENG, NOT_THERE].map((E, k) => Promise.all(READS.map(([, ask], i) => asked(E, `read-${k ? 'red-' : ''}${i}`, FACTS, ask, seen)))));
  ok(rg.every((x) => x.code === UNREAD && x.why === 'EIO' && x.sent === 0), `${READS.map(([what]) => what).join(', ')}: each told by name that the saved messages could not be read`, rg);
  ok(rr.every((x) => x.code === 'not-found'), 'RED, the store\'s release form: each told that the message is not there', rr);

  // a message whose PLACE alone cannot be read is found: its file is asked for as ever
  const placeless = async (E, tag) => {
    const w = await world(E, tag, MADE[FILED], FACTS), h = gate(w.file[FILED].side, { held: false, code: 'EIO' });
    const r = await w.eng.attachment(A, FILED, 'part-1', { msg: `${FILED}-m2` }), out = { code: r.code || null, asked: w.sent.length };
    h.go(); await w.end(); return out;
  };
  const [pl, plr] = await Promise.all([placeless(ENG, 'placeless'), placeless(engineWith('placeless-is-gone', 'return { record: byMsg.record, unread: null };', 'return byMsg;'), 'placeless-red')]);
  ok(pl.code !== UNREAD && pl.asked >= 1, 'a file of a message whose place alone cannot be read: the message is there, and the service is asked for the file', pl);
  ok(plr.code === UNREAD && plr.asked === 0, 'RED, that taken for a message not read: refused for as long as the side log is', plr);

  // a reaction the service pushes for a message that stands in the log
  const pushed = async (E, tag) => {
    const w = await world(E, tag, MADE[ROOM], LARK), ev = { kind: 'side', eventId: 'rx-1', convId: ROOM, side: { k: 'rx', msg: `${ROOM}-m2`, at: NOW - 1000, form: 'delta', op: 'add', key: 'THUMBSUP', actor: { id: 'u-z', name: '' }, src: 'event' } };
    const go = () => w.onEvent(ev).then((r) => (r.persisted ? 'kept' : r.dropped || r.refused || 'not kept'), (e) => e.code), h = cut(w, ROOM), out = { first: await go() };
    h.go(); out.again = await go(); await w.end(); return out;
  };
  const [pu, pur] = await Promise.all([pushed(ENG, 'pushed'), pushed(NOT_THERE, 'pushed-red')]);
  ok(pu.first === UNREAD && pu.again === 'kept', 'a reaction pushed while the log cannot be read is not acknowledged; sent again, it is kept', pu);
  ok(pur.first === 'message-unknown' && pur.again !== 'kept', 'RED: it is acknowledged and dropped, and the same one sent again is a copy', pur);

  // …and one whose event names no conversation (Lark's way): every log of the account is gone through for it. The log cannot be read: a folder stands in its place
  const unnamed = async (E, tag) => {
    const w = await world(E, tag, MADE[ROOM], LARK), log = w.file[ROOM].log, ev = (id) => ({ kind: 'side', eventId: id, side: { k: 'rx', msg: `${ROOM}-m2`, at: NOW - 1000, form: 'delta', op: 'add', key: 'THUMBSUP', actor: { id: 'u-z', name: '' }, src: 'event' } });
    const go = (id) => w.onEvent(ev(id)).then((r) => (r.persisted ? 'kept' : r.why || r.refused || 'not kept'), (e) => e.code);
    fs.renameSync(log, `${log}.aside`); fs.mkdirSync(log); const out = { first: await go('rx-2') };
    fs.rmdirSync(log); fs.renameSync(`${log}.aside`, log); out.again = await go('rx-2'); out.next = await go('rx-3'); await w.end(); return out;
  };
  const SKIPS = overStore(anchored(ST_SRC, "    if (unread) throw Object.assign(new Error(`a log of ${adapterId} could not be read (${unread})`), { code: unread });\n", '', 'a log not read is passed over'), 'log-passed-over');
  const [un, unr] = await Promise.all([unnamed(ENG, 'unnamed'), unnamed(SKIPS, 'unnamed-red')]);
  ok(un.first === UNREAD && un.again === 'kept' && un.next === 'not kept', 'a reaction whose event names no conversation, a log of the account not to be read: not acknowledged; sent again, it is kept, once', un);
  ok(unr.first === 'missed' && unr.again !== 'kept' && unr.next === 'remembered', 'RED, that log passed over: acknowledged as a message nobody stored, and remembered so', unr);

  // …one pushed right beside its own message (主开发 r16411), whose write waits for the first read of the log since the start: named and unnamed
  const rx = (id, m, conv = null) => ({ kind: 'side', eventId: id, ...(conv ? { convId: conv } : {}), side: { k: 'rx', msg: m, at: NOW - 1000, form: 'delta', op: 'add', key: 'THUMBSUP', actor: { id: 'u-z', name: '' }, src: 'event' } });
  const hand = (w, ev) => w.onEvent(ev).then((r) => (r.persisted ? 'kept' : r.why || r.refused || 'not kept'), (e) => e.code);
  const beside = async (E, tag, conv) => {
    const w = await world(E, tag, MADE[ROOM], { ...LARK, cold: true }), log = w.file[ROOM].log, h = gate(log, { only: true }), put = look(w.push(ROOM, msg(ROOM, 'new', 40, 'ada', 'a new line')));
    const out = { reads: await until(() => (seam.opens.get(log) || 0) >= 1), first: await hand(w, rx('rx-5', `${ROOM}-new`, conv)), waits: !put.ended };
    h.go(); out.stored = await until(() => put.ended) && !put.code; out.again = await hand(w, rx('rx-5', `${ROOM}-new`, conv)); await w.end(); return out;
  };
  const ALONE = M.load(ENG_REL, anchored(ENG_SRC, 'const beingSaved = (adapterId, convId = null) => store.appending(adapterId, convId) || [...landing].some(', 'const beingSaved = (adapterId, convId = null) => false && [...landing].some(', 'no look at who writes'), 'nobody-writes');
  const [bs, bsr] = await Promise.all([[ENG, 'beside'], [ALONE, 'beside-red']].map(([E, tag]) => Promise.all([ROOM, null].map((conv, i) => beside(E, `${tag}-${i}`, conv)))));
  ok(bs.every((x) => x.reads && x.waits && x.first === UNREAD && x.stored && x.again === 'kept'), 'a reaction pushed while its own message is being saved is not acknowledged; sent again, it is kept (its event names the conversation, or none)', bs);
  ok(bsr.every((x) => x.reads && x.waits && x.first !== UNREAD && x.stored && x.again !== 'kept'), 'RED, nobody asks who writes: acknowledged as one on a message nobody stored, and gone', bsr);

  // …one whose message is the FIRST of a conversation: its row is born first, nothing is in the log's line of work yet; and one that lands while the look is out
  const born = async (E, tag, conv) => {
    const NEW = 'oc_born', w = await world(E, tag, MADE[ROOM], LARK), index = w.eng.store.index, update = index.update; let go; const row = new Promise((r) => { go = r; }), upd = (...a) => row.then(() => update.apply(index, a));
    index.update = upd; const put = look(w.push(NEW, msg(NEW, 'new', 40, 'ada', 'the first line'))), out = { first: await hand(w, rx('rx-9', `${NEW}-new`, conv)), waits: !put.ended };
    index.update = update; go(); out.stored = await until(() => put.ended) && !put.code; out.again = await hand(w, rx('rx-9', `${NEW}-new`, conv)); await w.end(); return out;
  };
  const under = async (E, tag, conv) => {
    const w = await world(E, tag, MADE[ROOM], LARK), st = w.eng.store, door = conv ? 'lookUpRecord' : 'locateMessage', real = st[door]; let go, out = false; const landed = new Promise((r) => { go = r; });
    st[door] = async (...a) => { const r = await real(...a); out = true; await landed; return r; };   // it looked before the message stood
    const reaction = hand(w, rx('rx-10', `${ROOM}-new`, conv)); await until(() => out); st[door] = real; await w.push(ROOM, msg(ROOM, 'new', 40, 'ada', 'a new line')); go(); const said = await reaction; await w.end(); return said;
  };
  const LINE_ALONE = M.load(ENG_REL, anchored(ENG_SRC, 'store.appending(adapterId, convId) || [...landing].some(', 'store.appending(adapterId, convId) || [].some(', 'only the line of work is asked'), 'line-alone');
  const ONCE = M.load(ENG_REL, anchored(anchored(ENG_SRC, '    if (!c && msgConv.has(k)) return { convId: msgConv.get(k), why: null };', '', 'not asked again after the look'), 'const landed = msgConv.get(`${rec.id}\\u0000${v.side.msg}`) === located.convId;', 'const landed = false;', 'not asked again after the look'), 'asked-once');
  const [bn, bnr, ur, urr] = await Promise.all([[born, ENG, 'born'], [born, LINE_ALONE, 'born-red'], [under, ENG, 'under'], [under, ONCE, 'under-red']].map(([f, E, tag]) => Promise.all(['named', null].map((x, i) => f(E, `${tag}-${i}`, x && (f === born ? 'oc_born' : ROOM))))));
  ok(bn.every((x) => x.waits && x.first === UNREAD && x.stored && x.again === 'kept'), 'a reaction on the first message of a conversation nobody knew, pushed while its row is born: not acknowledged; sent again, it is kept', bn);
  ok(bnr.every((x) => x.waits && x.first !== UNREAD), 'RED, only the log\'s line of work is asked: acknowledged and gone', bnr);
  ok(ur.every((x) => x === 'kept'), 'a message that lands while its reaction is looked up: the reaction is kept', ur); ok(urr.every((x) => x !== 'kept' && x !== UNREAD), 'RED, asked only before the look: acknowledged as one on a message nobody stored', urr);

  // …and what an earlier look remembered of it (no such message; or not looked for, its log too large) is no answer while a message is being saved (主开发 r16460 (a))
  const recalled = async (E, tag, capped) => {
    const NEW = 'oc_again', w = await world(E, tag, MADE[ROOM], LARK), st = w.eng.store, index = st.index, update = index.update, find = st.locateMessage; let go; const row = new Promise((r) => { go = r; });
    if (capped) st.locateMessage = async () => ({ convId: null, capped: true });
    const out = { before: await hand(w, rx('rx-11', `${NEW}-new`)), still: await hand(w, rx('rx-12', `${NEW}-new`)) }; st.locateMessage = find;
    index.update = (...a) => row.then(() => update.apply(index, a)); const put = look(w.push(NEW, msg(NEW, 'new', 40, 'ada', 'the first line')));   // its row waits: it is being saved
    out.first = await hand(w, rx('rx-13', `${NEW}-new`)); out.waits = !put.ended;
    index.update = update; go(); out.stored = await until(() => put.ended) && !put.code; out.again = await hand(w, rx('rx-13', `${NEW}-new`)); await w.end(); return out;
  };
  const MEMORY_FIRST = M.load(ENG_REL, anchored(ENG_SRC, 'if ((stands(missAt) || stands(cappedAt)) && beingSaved(rec.id)) return', 'if (false) return', 'what was remembered answers first'), 'memory-first');
  const [rc, rcr] = await Promise.all([[ENG, 'recalled'], [MEMORY_FIRST, 'recalled-red']].map(([E, tag]) => Promise.all([false, true].map((capped, i) => recalled(E, `${tag}-${i}`, capped))))), FOUND = [['missed', 'remembered'], ['capped', 'capped']];
  ok(rc.every((x, i) => x.before === FOUND[i][0] && x.still === FOUND[i][1] && x.waits && x.first === UNREAD && x.stored && x.again === 'kept'), 'a reaction whose message an earlier look did not find, or did not look for, pushed again while that message is being saved: not acknowledged; sent again, it is kept', rc);
  ok(rcr.every((x, i) => x.waits && x.first === FOUND[i][1]), 'RED, what was remembered answers first: acknowledged and gone', rcr);

  // …and an account whose logs are larger than one search reads: the smaller log behind the large one is read, and what was not looked into is no miss
  const TWO = ['two', [[ROOM, talk(ROOM), byLine(ROOM)], [FILED, filed(FILED), byLine(FILED)]]], BOUND = ['vendorId, { maxBytes = 64 * 1024 * 1024 } = {}) {\n    const id = String(vendorId || \'\');\n    if (!id) return { convId: null', 'vendorId, { maxBytes = 32 * 1024 } = {}) {\n    const id = String(vendorId || \'\');\n    if (!id) return { convId: null'];
  const large = async (E, tag) => {
    const w = await world(E, tag, TWO, LARK), log = w.file[ROOM].log; fs.appendFileSync(log, `${JSON.stringify({ pad: 'x'.repeat(64 * 1024) })}\n`);
    const list = fs.promises.readdir, big = path.basename(log), at = path.dirname(log);
    fs.promises.readdir = async (d, ...a) => { const l = await list.call(fs.promises, d, ...a), i = String(d) === at ? l.indexOf(big) : -1; if (i > 0) l.unshift(...l.splice(i, 1)); return l; };   // the large one first
    let looks = 0; const find = w.eng.store.locateMessage; w.eng.store.locateMessage = (...a) => { looks++; return find(...a); };
    try { return { behind: await hand(w, rx('rx-6', `${FILED}-m2`)), inside: await hand(w, rx('rx-7', `${ROOM}-m2`)), again: await hand(w, rx('rx-8', `${ROOM}-m2`)), looks }; } finally { fs.promises.readdir = list; await w.end(); }
  };
  const SMALL = anchored(ST_SRC, ...BOUND, 'a small bound');
  const lg = await large(overStore(SMALL, 'small-bound'), 'large'), lgr = await large(overStore(anchored(SMALL, '{ capped = true; continue; }', 'break;', 'the walk ends there'), 'small-bound-ends'), 'large-red');
  ok(lg.behind === 'kept' && lg.inside === 'capped' && lg.again === 'capped' && lg.looks === 2, 'a log past what one search reads is passed by: the one behind it is read; a message of the large one is told as not looked for, no miss is remembered, and its next event goes through no log', lg);
  ok(lgr.behind === 'missed' && lgr.inside === 'missed' && lgr.again === 'remembered', 'RED, the walk ends there and says «none»: the reaction in the small log is lost too, and the miss is remembered', lgr);

  // a look that came back not read is no look of the minute: twenty of those, then fifteen for messages nobody stored, then fifteen not read
  const often = async (E, tag) => {
    const w = await world(E, tag, MADE[ROOM], LARK), log = w.file[ROOM].log, out = { looks: 0 }, find = w.eng.store.locateMessage; w.eng.store.locateMessage = (...a) => { out.looks++; return find(...a); };
    const shut = (yes) => { if (yes) { fs.renameSync(log, `${log}.aside`); fs.mkdirSync(log); } else { fs.rmdirSync(log); fs.renameSync(`${log}.aside`, log); } };
    const many = async (k, n) => { const said = {}; for (let i = 0; i < n; i++) { const x = await hand(w, rx(`rx-${k}${i}`, `no-${k}${i}`)); said[x] = (said[x] || 0) + 1; } return Object.entries(said).map(([x, c]) => `${x} ${c}`).join(', '); };
    shut(true); out.unread = await many('a', 20); shut(false); out.known = await many('b', 15); shut(true); out.more = await many('c', 15); out.last = await hand(w, rx('rx-z', `${ROOM}-m2`)); shut(false); out.asked = out.looks;
    // many at once: thirty looks out, all of them to come back not read — what comes on top of them is not dropped
    w.now = NOW + 61e3; shut(true); const all = await Promise.all(Array.from({ length: 40 }, (_, i) => hand(w, rx(`rx-d${i}`, `no-d${i}`)))); out.burst = `${all.filter((x) => x === UNREAD).length} of ${all.length}`; shut(false);
    w.now = NOW + 122e3; out.then = await hand(w, rx('rx-z', `${ROOM}-m2`)); await w.end(); return out;
  };
  const CHARGED = M.load(ENG_REL, [['if (i >= 0) l.splice(i, 1);', ''], ["    if (blind.length >= LOCATE_PER_MIN) return { convId: null, why: 'unread', unread: 'asked too often' };\n", '']].reduce((src, [was, is]) => anchored(src, was, is, 'charged as a look'), ENG_SRC), 'unread-is-charged');
  const [of, ofr] = await Promise.all([often(ENG, 'often'), often(CHARGED, 'often-red')]);
  ok(of.unread === `${UNREAD} 20` && of.known === 'missed 15' && of.more === `${UNREAD} 15` && of.last === UNREAD && of.asked === 45 && of.burst === '40 of 40' && of.then === 'kept', 'searches that came back not read take none of the minute\'s thirty; past thirty of their own the next is refused without one; none is dropped, and the one refused last is kept a minute later', of);
  ok(ofr.known === 'missed 10, locate-budget 5' && ofr.more === 'locate-budget 15' && ofr.last === 'locate-budget' && ofr.then !== 'kept', 'RED, charged as the others: the minute is spent by them, and what comes then is acknowledged and dropped', ofr);

  // Approve: the card waits; the disk well again, the same press sends it
  const approve = async (E, tag) => {
    const w = await world(E, tag, MADE[ROOM], LARK); await seen(w);
    const made = await asAgent(w, ROOM, { replyTo: `${ROOM}-m2` }), id = made.proposal && made.proposal.id;
    const h = cut(w, ROOM), a = await w.eng.approve(id), out = { was: made.proposal && made.proposal.state, code: a.code, state: proposals(w)[0].state, sent: w.sent.length };
    h.go(); const b = await w.eng.approve(id); out.then = b.ok === true; out.after = w.sent.length; out.on = (w.sent[0] && w.sent[0].replyAnchor && w.sent[0].replyAnchor.vendorId) || null;
    await w.end(); return out;
  };
  const [ap, apr] = await Promise.all([approve(ENG, 'approve'), approve(NOT_THERE, 'approve-red')]);
  ok(ap.was === 'awaiting-approval' && ap.code === UNREAD && ap.state === 'awaiting-approval' && ap.sent === 0 && ap.then && ap.after === 1 && ap.on === `${ROOM}-m2`, 'Approve: the card still waits; pressed again when the disk is well, it goes with its message', ap);
  ok(apr.state === 'failed' && !apr.then, 'RED: the card fails for a message that is there', apr);

  // …and a refused press takes none of the agent's own pace: the press again wakes the agent as it was asked to
  const paced = async (E, tag) => {
    const w = await world(E, tag, MADE[ROOM], LARK); await seen(w);
    let asks = 0; const mayWake = Object.assign(() => { asks++; return true; }, { refund() {} });
    const made = await asAgent(w, ROOM, { replyTo: `${ROOM}-m2` }), id = made.proposal && made.proposal.id;
    const h = cut(w, ROOM), a = await w.eng.approve(id, { deliver: 'wake-now', mayWake, consent: true }), out = { code: a.code, asks };
    h.go(); await w.eng.approve(id, { deliver: 'wake-now', mayWake, consent: true }); out.then = asks; out.state = proposals(w)[0].state; await w.end(); return out;
  };
  const EDITED = '    const edited = !reactionKind && typeof text';
  const [pc, pcr] = await Promise.all([paced(ENG, 'paced'), paced(engineWith('paced-first', EDITED, `    receiptPaceFor(p0, rch, mayWake);\n${EDITED}`), 'paced-red')]);
  ok(pc.code === UNREAD && pc.asks === 0 && pc.then === 1 && pc.state === 'sent', 'the agent\'s pace is asked once the decision is made, never by a press that was refused', pc);
  ok(pcr.code === UNREAD && pcr.asks === 1, 'RED, asked before the reads: the refused press has taken it', pcr);

  // an approved reaction and an approved recall read their message once more as they go: the first look answers, the second does not
  const ACTS = { ...RX, verbs: (x) => ({ ...RX.verbs(x), react: async () => { x.acts.push('react'); return { ok: true }; }, recall: async () => { x.acts.push('recall'); return { ok: true, at: NOW }; } }) };
  const act = async (E, tag, ask) => {
    const w = await world(E, tag, MADE[ROOM], ACTS); w.acts = []; await seen(w); await w.eng.store.appendRecords(A, ROOM, [msg(ROOM, 'own', 13, 'own', 'my own words')]);
    await w.eng.proposeReaction(AG, A, ROOM, { msg: 'no-such', key: 'THUMBSUP' }); await sleep(20);   // the service's set of emoji is asked
    const made = await ask(w), id = made.proposal && made.proposal.id, out = { was: made.proposal && made.proposal.state, made: made.code || null };
    const h = gate(w.file[ROOM].log, { skip: 1, held: false, code: 'EIO' }), a = await w.eng.approve(id); out.code = a.code; out.state = proposals(w)[0].state; out.acts = w.acts.length;
    h.go(); if (out.state === 'awaiting-approval') { const b = await w.eng.approve(id); out.then = b.ok === true; out.after = w.acts.join(); } await w.end(); return out;
  };
  const DO = [['a reaction', 'react', (w) => w.eng.proposeReaction(AG, A, ROOM, { msg: `${ROOM}-m2`, key: 'THUMBSUP' })], ['a recall', 'recall', (w) => w.eng.proposeRecall(AG, A, ROOM, { msg: `${ROOM}-own` })]];
  const [ag, ar] = await Promise.all([ENG, NOT_THERE].map((E, k) => Promise.all(DO.map(([, name, ask]) => act(E, `act-${name}${k ? '-red' : ''}`, ask)))));
  DO.forEach(([what, name], i) => {
    ok(ag[i].was === 'awaiting-approval' && ag[i].code === UNREAD && ag[i].state === 'awaiting-approval' && ag[i].acts === 0 && ag[i].then && ag[i].after === name, `${what} approved, its message not to be read as it goes: the card waits again, and the next press does it once`, ag[i]);
    ok(ar[i].was === 'awaiting-approval' && ar[i].state === 'failed', `RED: ${what} fails for a message that is there`, ar[i]);
  });
  const click = async (E, tag) => { const w = await world(E, tag, MADE[ROOM], ACTS); w.acts = []; const h = cut(w, ROOM), r = await w.eng.react(A, ROOM, `${ROOM}-m2`, 'THUMBSUP'); h.go(); await w.end(); return { code: r.code || null, acts: w.acts.length }; };
  const [ck, ckr] = await Promise.all([click(ENG, 'click'), click(NOT_THERE, 'click-red')]);
  ok(ck.code === UNREAD && ck.acts === 0 && ckr.code === 'not-found', 'a person\'s own reaction is told the same way; RED: «no such message»', { ck, ckr });

  // a send the service asked to wait: at its release the message it answers is read again
  const held = async (E, tag) => {
    const w = await world(E, tag, MADE[ROOM], { ...LARK, verbs: (x) => ({ send: async (convId, o) => { x.sent.push({ convId, ...o }); return x.sent.length === 1 ? { ok: false, code: 'rate-limited', retryable: true, detail: { held: true, heldUntil: NOW + 1000, vendor: 'the service' } } : { ok: true, vendorMessageId: `sent-${x.sent.length}`, at: NOW, sentAs: 'user', observed: {} }; } }) });
    const made = await w.send(ROOM, { replyTo: `${ROOM}-m2` }), id = made.proposal && made.proposal.id;
    await w.eng.store.outbox.update((ob) => { ob.proposals[id].filesLeftOut = { at: NOW, why: 'owner', requiredScopes: [] }; });   // the press said «send without the file»
    const out = { waits: made.proposal && made.proposal.state === 'sending' && !!made.proposal.held }, h = cut(w, ROOM); w.now = NOW + 5000;
    await until(() => proposals(w)[0].state !== 'sending', 800);
    const q = proposals(w)[0]; out.state = q.state; out.handed = w.sent.length; out.held = !!q.held; out.leftOut = !!q.filesLeftOut; out.reason = q.reason; out.says = String(P.outcomeText(P.outcomeOf(q)) || '');
    h.go(); if (q.state === 'awaiting-approval') { const b = await w.eng.approve(id); out.then = b.ok === true; const last = w.sent.at(-1); out.on = (last && last.replyAnchor && last.replyAnchor.vendorId) || null; out.failure = proposals(w)[0].failure || null; }
    out.after = w.sent.length; await w.end(); return out;
  };
  const [hd, hdr, hdk] = await Promise.all([held(ENG, 'held'), held(NOT_THERE, 'held-red'), held(engineWith('left-out-kept', ' delete q.filesLeftOut;', ''), 'held-red-files')]);
  ok(hd.waits && hd.state === 'awaiting-approval' && !hd.held && hd.handed === 1 && /saved messages/.test(hd.says), 'a send let go after its wait: nothing is handed over, the card waits for a person again and says why', hd);
  ok(!hd.leftOut && /waits for approval again/.test(hd.reason) && !/try again/.test(hd.reason) && hdk.state === 'awaiting-approval' && hdk.leftOut, '…with nothing left of the press before it («send without the file»), and its words send nobody to write it again; RED: the files stay left out', { hd, kept: hdk.leftOut });
  ok(hd.then && hd.after === 2 && hd.on === `${ROOM}-m2` && hd.failure === null, '…approved when the disk is well: it goes with the message it answers', hd);
  ok(hdr.waits && hdr.state === 'failed', 'RED: it fails for a message that is there', hdr);

  // a lost send's check may send again: never without the message it answers
  const lost = async (E, tag) => {
    const checks = [];
    const w = await world(E, tag, MADE[ROOM], { ...LARK, verbs: () => ({ send: async () => { throw new Error('socket hang up'); }, reconcile: async (c, o) => { checks.push(o); return { unknown: true }; } }) });
    const made = await w.send(ROOM, { replyTo: `${ROOM}-m2` }), id = made.proposal && made.proposal.id, h = cut(w, ROOM), a = await w.eng.reconcile(id);
    const out = { was: made.proposal && made.proposal.state, code: a.code || null, shown: (a.proposal && a.proposal.state) || null, state: proposals(w)[0].state, checks: checks.length, bare: checks.some((o) => !o.replyAnchor) };
    h.go(); await w.eng.reconcile(id); out.then = checks.length; out.on = (checks.at(-1).replyAnchor || {}).vendorId || null; await w.end(); return out;
  };
  const [lo, lor] = await Promise.all([lost(ENG, 'lost-send'), lost(NOT_THERE, 'lost-send-red')]);
  ok(lo.was === 'unknown' && lo.code === UNREAD && lo.state === 'unknown' && lo.checks === 0 && lo.then === 1 && lo.on === `${ROOM}-m2`, 'a lost send\'s check: the service is not asked until the message it answers can be read', lo);
  const { routeErrorText } = await import(pathToFileURL(path.join(REPO, 'src/lib/channel-words.js')).href);
  const says = (state) => routeErrorText({ code: UNREAD, retryAfterSec: 5, error: 'the hub\'s words', ...(state ? { proposal: { state } } : {}) });
  ok(lo.shown === 'unknown' && /still unknown/.test(says(lo.shown)) && !/nothing was sent/.test(says(lo.shown)) && /nothing was sent/.test(says('awaiting-approval')) && /nothing was sent/.test(says(null)), 'the page says of that check that the outcome is still unknown, never that nothing was sent', { shown: lo.shown, says: says(lo.shown) });
  ok(lor.checks === 1 && lor.bare, 'RED: the service is asked without it', lor);
  const readSays = routeErrorText({ code: UNREAD, read: true, error: 'the hub\'s words' });
  ok(/could not be read just now/.test(readSays) && !/sent/.test(readSays), 'and to one who only reads it says nothing of a send', readSays);
  // a picture's chip hands the words' maker an object of its own: made here as the chip makes it, from the answer it keeps
  const made = /const why = answer && !answer\.ok \? routeErrorText\((\{[^\n]*?\})\) : attachmentReasonText\(code\);/.exec(read('src/lib/channel-window.js')), body = { code: UNREAD, read: true, retryAfterSec: 5, error: 'the hub\'s words' };
  const chipSays = (lit) => routeErrorText(new Function('code', 'answer', `return (${lit});`)(UNREAD, { ok: false, code: UNREAD, retryAfterSec: 5, error: body.error, raw: body }));
  const without = made && made[1].replace(', read: !!(answer.raw && answer.raw.read) }', ' }');
  ok(!!made && /could not be read just now/.test(chipSays(made[1])) && !/sent/.test(chipSays(made[1])), 'nor does the hover sentence of a picture that waits for its message', made && chipSays(made[1]));
  ok(!!made && without !== made[1] && /nothing was sent/.test(chipSays(without)), 'RED, the chip drops the mark: «nothing was sent»', made && chipSays(without));
}

{
  const [g, r] = await Promise.all(HELD_AGAIN);
  ok(g.inside && g.atEnd === 'first sending, second sent' && g.then === 'first sent, second sent', 'a send held again while a release runs, whose own timer falls inside that run: it still goes when the run is over', g);
  ok(r.inside && r.atEnd === g.atEnd && r.then === r.atEnd, 'RED, no look at the end of a release: it stands until the hub starts again', r);
}

console.log('⑤ the words stay in the box');
{
  // the REAL handler of the window's Send, over a box that is no element
  const WIN = read('src/lib/channel-window.js'), OPEN = '      sendBtn.onclick = async () => {\n', bodyOf = (src) => { const at = src.indexOf(OPEN), end = src.indexOf('\n      };\n', at); return at > 0 && end > at ? src.slice(at + OPEN.length, end) : ''; };   // of the text it is handed: an edited copy ends elsewhere
  const KEPT = "        if (st === 'failed') { showToast(t('The channel refused the send: {error}', { error: (r2.proposal && r2.proposal.reason) || '' }), { type: 'error' }); return; }\n";
  const press = async (src, answer) => {
    const S = { ta: { value: 'made-up words', _autosize: { fit() {} } }, cf: null, sendBtn: {}, quoteTarget: { vid: 'q1' }, heldDraft: 'made-up words', toasts: [], comp: { querySelector: () => null, prepend() {} }, allBox: null, adapterId: A, convId: ROOM, direct: true, wakes: false, P,
      t: (s) => s, fetchJson: async () => answer, routeErrorText: (r) => String((r && r.error) || ''), drawQuote() {}, reasonLabel: String, composeReceiptText: () => '', composeMissed: () => [] };
    S.showToast = (s) => S.toasts.push(String(s));
    const scope = new Proxy(S, { has: () => true, get: (o, k) => (k === Symbol.unscopables ? undefined : k in o ? o[k] : globalThis[k]), set: (o, k, v) => { o[k] = v; return true; } });
    await new Function('scope', `with (scope) { return (async () => {${bodyOf(src)}\n})(); }`)(scope);
    return { words: S.ta.value, quote: !!S.quoteTarget, toasts: S.toasts.length };
  };
  const ANSWERS = { refused: { error: 'could not be read', code: UNREAD }, failed: { proposal: { state: 'failed', reason: 'refused' } }, sent: { proposal: { state: 'sent' } } };
  const g = Object.fromEntries(await Promise.all(Object.entries(ANSWERS).map(async ([k, x]) => [k, await press(WIN, x)])));
  ok(!!bodyOf(WIN) && g.sent.words === '' && !g.sent.quote, 'CONTROL: a reply that went empties the box', g.sent);
  ok(g.refused.words === 'made-up words' && g.refused.quote && g.refused.toasts === 1 && g.failed.words === 'made-up words' && g.failed.quote && g.failed.toasts === 1, 'refused with nothing made, or refused after its row stood: the words and the quote stay, and the reason is said', g);
  const red = await press(anchored(WIN, KEPT, '', 'the box emptied'), ANSWERS.failed);
  ok(red.words === '', 'RED, as released: a reply that failed after its row stood takes the words with it', red);
}
report();
