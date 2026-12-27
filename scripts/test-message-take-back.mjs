#!/usr/bin/env node
// test-message-take-back.mjs — B-0ec4 unit 1 (the owner's word, 主开发 r15152): AN AGENT TAKES BACK ITS OWN MESSAGE THAT ITS RECEIVER HAS
// NOT READ. In process, over the REAL store, groups engine, ladder, retry park, queued-wakes record, hand-over and resume start; the
// agent's wrapper is a stand-in that answers as data/bin's do (its words first, then `queue_op_result`); the real wrapper's own answer is
// read in test-queued-wake ⑦. THE LAWS, each with its leg and its red control (a patched copy of the module that holds the rule):
//   ① the one place «unread» is decided (PURE takeBackVerdict over deliveryOf's row), the words each reader sees
//   ② only the sender's own, only from who has not read it; the record keeps the row, the words stay for everybody else; no wake for it
//   ③ on its way = handed (a report or a post not confirmed yet); what a member read by itself is read
//   ④ a frame in the member's queue: the mark on disk, then the ask, then ONE winner by order; whole or not at all; what it cost stays
//      counted; a frame that came back to the stash; a restart in between; the wrappers' answers reach the record
// ⑤ to ⑦ (the parked wakes, what hangs on a message, what is kept and sent of it) stand in test-message-take-back-parked, over the same one world
// (scripts/lib/take-back-world.mjs).
import { anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { REPO, ok, report, read, G, GE, DELIVER, QW, ROOT, MUT, red, CLAIM_MS, T0, A, B, C, X, Z, NAMES, turns, until, leg, world, statesOf, textsSeen } from './lib/take-back-world.mjs';

const require = createRequire(import.meta.url);

console.log('① the one place «unread» is decided, and the words (PURE)');
{
  const g0 = G.makeGroup({ id: 'g-0000d001', name: 'lane', createdBy: A, at: T0, members: [B, C], names: NAMES }).group;
  const rec = (at, author, kind = 'message', extra = {}) => ({ vendorId: 'v' + at, at, author: { id: author, name: author === G.OWNER ? 'User' : NAMES[author], isSelf: author === G.OWNER }, text: 'the plan of ' + at, mentions: [], raw: { kind, ...extra } });
  const r1 = rec(T0 + 100, A), r2 = rec(T0 + 200, C);
  const withOf = (patch) => { const g = JSON.parse(JSON.stringify(g0)); patch(g); return g; };
  const taken = withOf((g) => { g.takenBack = { [r1.vendorId]: { by: A, of: { [B]: { at: T0 + 150 } } } }; });
  const rows = G.deliveryOf(taken, r1, { log: [r1] });
  ok(rows.map((x) => `${x.name}:${x.state}`).join() === 'beta:taken-back,gamma:waiting' && rows[0].at === T0 + 150 && rows[0].by === 'alpha' && G.validateGroup(taken).ok === true, 'a copy taken back is that member\'s own row (who, when); the other member\'s still waits; the index is lawful in the store', rows);
  ok(G.reachesReport(taken, B, r1) === false && G.reachesReport(taken, C, r1) === true && G.wakeVerdict(taken, B, { ...r1, mentions: [{ id: B }] }).why === 'taken-back', 'no report and no wake hold it for beta; gamma\'s are as they were');
  const LINE = "  if (takenBackFrom(group, member, msg)) return { wake: false, why: 'taken-back' };";
  ok(red('src/channel-groups.js', LINE, '', 'a wake asks nothing of the index').wakeVerdict(taken, B, { ...r1, mentions: [{ id: B }] }).wake === true, 'RED CONTROL (the wake\'s own line cut): an owed wake of a message taken back would wake beta');
  const rep = G.reportFor(taken, [r1, r2], B, { also: () => true });
  ok(!!rep && !rep.text.includes(r1.text) && rep.text.includes(r2.text) && rep.upTo === r2.at, 'a report passes over it — not even an awaited one brings it back — and the marker moves past it');
  const NoRep = red('src/channel-groups.js', '!takenBackFrom(group, member, r) && (reachesReport(group, member, r) || (typeof also', '(reachesReport(group, member, r) || (typeof also', 'a report hands it on');
  ok(NoRep.reportFor(taken, [r1, r2], B, { also: () => true }).text.includes(r1.text), 'RED CONTROL (the report\'s own test cut): the awaited road hands the words out');
  // the verdict, one line each
  const seen = (up) => withOf((g) => { G.memberOf(g, B).reportedUpTo = up; });
  const inQueue = (...qs) => withOf((g) => { G.memberOf(g, B).queued = qs.map((q) => ({ from: T0, upTo: r1.at, at: r1.at, since: null, state: 'queued', ...q })); G.memberOf(g, B).reportedUpTo = Math.max(r1.at, ...qs.map((q) => q.upTo || 0)); });
  const held = (q) => inQueue(q), second = { from: r1.at, held: T0, upTo: r1.at + 50 };   // `second` = a wake composed while the first was on its way: its words begin before its `from`
  const v = (g, o = {}, m = B, mod = G) => { const x = mod.takeBackVerdict(g, m, r1, o); return x.no || x.do; };
  const table = { mark: v(g0), author: v(g0, {}, A), already: v(taken), read: v(seen(r1.at)), saw: v(g0, { saw: [[T0, r1.at]] }), kept: v(withOf((g) => { G.memberOf(g, B).saw = [[T0, r1.at]]; })), way: v(g0, { onItsWay: [[T0, r1.at]] }), older: v(g0, { onItsWay: [[T0, r1.at - 1]] }), pull: v(held({})), back: v(held({ state: 'restashed' })), jump: v(held({ jump: true })), dropped: v(held({ state: 'dropped' })), jumpBack: v(held({ jump: true, state: 'restashed' })), wayPast: v(held({}), { onItsWay: [[r1.at, r1.at + 50]] }) };
  ok(JSON.stringify(table) === JSON.stringify({ mark: 'mark', author: 'not-addressed', already: 'already', read: 'read', saw: 'read', kept: 'read', way: 'on-its-way', older: 'mark', pull: 'pull', back: 'pull', jump: 'jump', dropped: 'mark', jumpBack: 'pull', wayPast: 'pull' }),
    'THE ONE VERDICT: nothing left the hub ⇒ marked; read (by a report, or by the member\'s own read) / on its way / a jump ⇒ too late by name; a frame waiting or handed back (a jump handed back too) ⇒ asked out, whatever newer report is on its way; a dropped copy ⇒ marked', table);
  // …and a message that stands in more than one copy: each is asked
  const copies = { beside: v(held({}), { onItsWay: [[T0, r1.at + 50]] }), twice: v(inQueue({}, second)), backToo: v(inQueue({ state: 'restashed' }, second)), firstGone: v(inQueue({ state: 'dropped' }, second)), secondGone: v(inQueue({}, { ...second, state: 'dropped' })) };
  ok(JSON.stringify(copies) === JSON.stringify({ beside: 'on-its-way', twice: 'shares-frame', backToo: 'shares-frame', firstGone: 'shares-frame', secondGone: 'pull' }), 'MORE THAN ONE COPY: a frame that waits and an answer on its way that holds the message too ⇒ on its way; two frames, or one whose words hold it without answering for it ⇒ «shares a frame»; the other copy gone ⇒ the one left is asked out', copies);
  const OneCopy = red('src/channel-groups.js', "  if (copies.length > 1 || copies[0] !== q) return { no: 'shares-frame' };", '', 'one copy is asked');
  ok(v(inQueue({}, second), {}, B, OneCopy) === 'pull', 'RED CONTROL (one copy asked): the first frame is taken out and told so, and the second hands the words over');
  const unsure = G.takeBackVerdict(g0, B, r1, { wasOut: [[T0, r1.at]] }), both = G.takeBackVerdict(g0, B, r1, { wasOut: [[T0, r1.at]], onItsWay: [[T0, r1.at]] }), pullUnsure = G.takeBackVerdict(held({}), B, r1, { wasOut: [[T0, r1.at]] });
  ok(unsure.do === 'mark' && unsure.maybe === true && both.no === 'on-its-way' && pullUnsure.do === 'pull' && pullUnsure.maybe === true && G.takeBackVerdict(g0, B, r1, { wasOut: [[T0, r1.at - 1]] }).maybe === undefined, 'a report nobody confirmed within the bound: its messages wait again and are taken back as «may have been read», from a frame too; one still open ⇒ too late', { unsure, both, pullUnsure });
  const sure = G.takeBackVerdict(taken, B, r1), unsureBefore = G.takeBackVerdict(withOf((g) => { g.takenBack = { [r1.vendorId]: { by: A, of: { [B]: { at: T0 + 150, maybe: true } } } }; }), B, r1);
  const Certain = red('src/channel-groups.js', "return { no: 'already', at: row.at, ...(row.maybe ? { maybe: true } : {}) };", "return { no: 'already', at: row.at };", 'an earlier take-back told as certain');
  ok(sure.no === 'already' && sure.maybe === undefined && unsureBefore.no === 'already' && unsureBefore.maybe === true && Certain.takeBackVerdict(withOf((g) => { g.takenBack = { [r1.vendorId]: { by: A, of: { [B]: { at: T0 + 150, maybe: true } } } }; }), B, r1).maybe === undefined, 'asked for a second time, one that may have been read is still told so; RED: a verdict without the mark reads as certain', { sure, unsureBefore });
  ok([...Object.values(table), ...Object.values(copies)].every((x) => x === 'mark' || x === 'pull' || G.TAKE_BACK_NO.includes(x)), 'every «too late» is of the closed list');
  const NoWay = red('src/channel-groups.js', "  if (inOne(onItsWay)) return { no: 'on-its-way' };", '', 'on its way is not asked');
  ok(NoWay.takeBackVerdict(g0, B, r1, { onItsWay: [[T0, r1.at]] }).do === 'mark', 'RED CONTROL (on its way not asked): the row alone says «waiting» and a message already composed for a turn is told taken back');
  // a frame goes whole or not at all
  const log = [rec(T0 + 90, A, 'rename'), r1, r2, rec(T0 + 300, G.OWNER), rec(T0 + 400, A, 'invite', { member: B })];
  const fr = (upTo, wanted, from = T0 + 50) => { const l = G.frameOthers(withOf((g) => { G.memberOf(g, B).queued = [{ from, upTo, state: 'queued' }]; }), B, upTo, log, new Set(wanted)); return l && l.map((x) => x.vendorId.slice(-3)).join(); };
  ok(fr(r1.at, [r1.vendorId]) === '' && fr(r2.at, [r1.vendorId]) === '200' && fr(r2.at, []) === '100,200' && fr(T0 + 300, [r1.vendorId, r2.vendorId]) === '300' && fr(T0 + 400, [r1.vendorId, r2.vendorId, 'v' + (T0 + 300)]) === '400' && G.frameOthers(g0, B, 5, log, new Set()) === null,
    'WHAT ELSE A FRAME HOLDS: another sender\'s, a message of the caller\'s own it did not name, the person\'s, the line that invited the member — each keeps the frame; a rename keeps nothing; no such frame ⇒ null');
  // …the words a second wake holds once more (from `held` on) are the first frame's to answer for — but where that one was dropped, this is the only copy left
  const frTwo = (state) => G.frameOthers(withOf((g) => { G.memberOf(g, B).queued = [{ from: T0 + 50, upTo: r1.at, state }, { from: r1.at, held: T0 + 50, upTo: r2.at, state: 'queued' }]; }), B, r2.at, log, new Set([r2.vendorId])).map((x) => x.vendorId.slice(-3)).join();
  ok(frTwo('queued') === '' && frTwo('restashed') === '' && frTwo('dropped') === '100', 'the second of two frames that hold one message: it may go while the first one answers for that message, and stays where the first was dropped', [frTwo('queued'), frTwo('restashed'), frTwo('dropped')]);
  // a stretch a turn read while a frame still answers for it
  const met = { reportedUpTo: r2.at, queued: [{ from: r1.at, upTo: r2.at, state: 'queued' }] }, free = { reportedUpTo: r2.at };
  G.readBeside(met, T0, r1.at); const none0 = met.saw; G.readBeside(met, T0, r2.at); G.readBeside(met, null, r2.at); G.readBeside(free, T0, r2.at);
  ok(none0 === undefined && JSON.stringify(met.saw) === JSON.stringify([[T0 + 1, r2.at]]) && free.saw === undefined && G.sawRecord(met, r2.at) && !G.sawRecord(met, T0), 'what a turn read beside a frame that holds it too is kept on the row; where no frame answers for any of it the marker says it alone', { met, free });
  // …and what it never held: a member that reads only what names it was handed no plain line of another's
  const frM = (reach, patch = () => { }, l = log.slice(0, 3)) => G.frameOthers(withOf((g) => { G.memberOf(g, B).queued = [{ from: T0 + 50, upTo: r2.at, state: 'queued', ...(reach ? { reach } : {}) }]; patch(g); }), B, r2.at, l, new Set([r1.vendorId])).length;
  const named = [log[0], r1, { ...r2, mentions: [{ id: B }] }], waited = (g) => { g.awaits = { 'v-q': { by: B, at: T0 + 60, until: T0 + 9e9, answeredAt: r2.at, wokeAt: r2.at } }; };
  ok(frM('mention') === 0 && frM(null) === 1 && frM('mention', () => { }, named) === 1 && frM('mention', waited) === 1, 'a member that reads only what names it: another\'s plain line in that stretch was never in its frame and keeps nothing; a line that names it, or an awaited answer, does — a row that does not say its mode is read as holding everything', [frM('mention'), frM(null), frM('mention', () => { }, named), frM('mention', waited)]);
  // …a line the member may have read by itself is another's line all the same: that note may say more than was read (a job reads with its conversation's token)
  const saw = (mod) => mod.frameOthers(withOf((g) => { Object.assign(G.memberOf(g, B), { saw: [[r2.at, r2.at]], queued: [{ from: T0 + 50, upTo: r2.at, state: 'queued' }] }); }), B, r2.at, log.slice(0, 3), new Set([r1.vendorId])).length;
  const Trusts = red('src/channel-groups.js', "    const kind = (r.raw && r.raw.kind) || 'message';\n    if (kind !== 'message') return kind === 'invite'", "    if (sawRecord(m, Number(r.at))) return false;\n    const kind = (r.raw && r.raw.kind) || 'message';\n    if (kind !== 'message') return kind === 'invite'", 'a line noted as read keeps nothing');
  ok(saw(G) === 1 && saw(Trusts) === 0, 'another\'s line that is only NOTED as read keeps the frame — RED CONTROL (the note taken for a reading): the frame is pulled, and the other sender\'s words go with it', [saw(G), saw(Trusts)]);
  const outOf = withOf((g) => { Object.assign(G.memberOf(g, B), { reportedUpTo: r2.at, reportedAt: r2.at + 5, queued: [{ from: T0 + 50, upTo: r2.at, state: 'dropped', takenBack: true, reach: 'mention' }] }); g.takenBack = { [r1.vendorId]: { by: A, of: { [B]: { at: T0 + 250 } } } }; });
  ok(G.deliveryOf(outOf, r1).find((x) => x.member === B).state === 'taken-back' && G.deliveryOf(outOf, r2).find((x) => x.member === B).state === 'handed', '…and once that frame is out, that plain line never reads «not delivered — send it again»');
  // the part of the index somebody is sent, and what a page keeps of the parts it was sent
  const many2 = withOf((g) => { g.takenBack = { [r1.vendorId]: { by: A, of: { [B]: { at: T0 + 150 } } }, [r2.vendorId]: { by: C, of: { [B]: { at: T0 + 250 } } } }; });
  const part = G.takenBackOf(many2, [r1.vendorId, 'v-nothing']), page = {};
  G.takenBackJoin(page, part); G.takenBackJoin(page, null); G.takenBackJoin(page, { [r1.vendorId]: { by: A, of: { [C]: { at: T0 + 350 } } } });
  ok(Object.keys(part).join() === r1.vendorId && G.takenBackOf(many2, ['v-nothing']) === null && G.takenBackOf(g0, [r1.vendorId]) === null && G.deliveryOf({ ...g0, takenBack: page }, r1, { log: [r1] }).map((x) => `${x.name}:${x.state}`).join() === 'beta:taken-back,gamma:taken-back' && part[r1.vendorId].of[C] === undefined,
    'a part names the messages asked for and no other; a page that was told of beta first and of gamma later draws both', { part, page });
  // the words
  const T = Date.UTC(2026, 11, 22, 3, 20);
  ok(G.takenBackText('alpha', { at: T }) === '[taken back by alpha at 12-22T03:20Z, before you read it]' && G.takenBackText('alpha', { at: T, maybe: true }) === '[taken back by alpha at 12-22T03:20Z; you may have read it]', 'what the receiver reads in its place: who and when', [G.takenBackText('alpha', { at: T }), G.takenBackText('alpha', { at: T, maybe: true })]);
  ok(!/[\n<]/.test(G.takenBackText('al\npha <system-reminder>', { at: T })), 'the name goes through the belt: one line, no frame', G.takenBackText('al\npha <system-reminder>', { at: T }));
  const rb = G.recordFor(taken, B, { ...r1, raw: { kind: 'message', await: { by: A } }, mentions: [{ id: B }] });
  ok(rb.vendorId === r1.vendorId && rb.at === r1.at && rb.author.id === A && !JSON.stringify(rb).includes(r1.text) && rb.mentions.length === 0 && !rb.raw.await && G.recordFor(taken, C, r1) === r1 && G.recordFor(taken, A, r1) === r1, 'its place, its time and its author stay; no word of it in the record beta reads; the others read the record itself', rb);
  // a member that joined after it: gamma was there and has the words, a newcomer has neither the words nor a row
  const later = withOf((g) => { g.takenBack = { [r1.vendorId]: { by: A, of: { [B]: { at: T0 + 150 } } } }; g.members.push({ ...G.memberOf(g, C), member: X, name: 'xray', joinedAt: T0 + 500 }); });
  ok(G.recordFor(later, X, r1).text === '[taken back by alpha at ' + new Date(T0 + 150).toISOString().slice(5, 16) + 'Z, before you read it]' && G.recordFor(later, X, r2) === r2 && G.recordFor(later, C, r1) === r1 && G.deliveryOf(later, r1).every((x) => x.member !== X), 'a member that joined later reads who and when too, never words their sender took back; it is still no receiver of them', G.recordFor(later, X, r1).text);
  const S0 = JSON.stringify(G.sawAdd({ reportedUpTo: 300, queued: [{ from: 100, upTo: 300, state: 'dropped' }] }, 110, 200));
  ok(S0 === '[[110,200]]', 'what it read of a frame that was dropped is kept: the marker is past those records and nobody handed them', S0);
  const S1 = G.sawAdd({ reportedUpTo: 100, saw: [[50, 120]] }, 110, 200), many = { saw: Array.from({ length: G.SAW_MAX }, (_, i) => [i * 10, i * 10 + 1]) };
  ok(JSON.stringify(S1) === '[[50,200]]' && JSON.stringify(G.sawAdd({ reportedUpTo: 300 }, 110, 200)) === '[]' && G.sawAdd(many, 9000, 9001).length === G.SAW_MAX && G.sawRecord({ saw: G.sawAdd(many, 9000, 9001) }, 5) === true, 'what a member read by itself: joined, dropped once the marker says it, bounded — past the bound more is called read, never less');
  ok(G.awaitState({ raw: { await: { by: A, until: T0 + 9e9 } } }, { by: A, at: T0, until: T0 + 9e9, takenAt: T0 + 5 }, T0 + 10).state === 'expired', 'a question taken back from everyone awaits nobody');
  const W = await import(pathToFileURL(path.join(REPO, 'src/lib/channel-words.js')).href);
  const row = { member: B, name: 'beta', state: 'taken-back', by: 'alpha', at: T }, time = () => '03:20';
  const inTongue = async (f) => { const d = (await import(pathToFileURL(path.join(REPO, 'src/lib', f)).href)).default; return (k, p = {}) => String(d[k] === undefined ? 'NO KEY ' + k : d[k]).replace(/\{(\w+)\}/g, (_, x) => String(p[x])); };
  const en = (k, p = {}) => k.replace(/\{(\w+)\}/g, (_, x) => String(p[x]));
  const zh = await inTongue('i18n-zh.js'), ja = await inTongue('i18n-ja.js');
  const said = [en, zh, ja].map((t) => [W.deliveryRowText(row, { t, time }), W.deliveryRowText({ ...row, maybe: true }, { t, time })]);
  ok(said[0][0] === 'Taken back by alpha before beta read it · 03:20' && said[0][1] === 'Taken back by alpha · 03:20 — beta may have read it' && said.slice(1).every((x) => x.every((s) => !s.startsWith('NO KEY') && s.includes('alpha') && s.includes('beta') && s.includes('03:20'))), 'the person\'s line under the message, in the three languages', said);
  const two = W.deliveryLineText([row, { member: C, name: 'gamma', state: 'waiting' }], { t: en, tc: (c, k, p) => en(k, p), time }), one = W.deliveryLineText([row], { t: en, tc: (c, k, p) => en(k, p), time });
  ok(!!two && /1 taken back/.test(two.text) && two.tone === 'waiting' && !!one && one.tone === 'none', 'several receivers: counted; a line whose only copy was taken back is no «read» and no «waiting»', { two, one });
}

console.log('② only the sender\'s own, only from who has not read it');
await leg('② a quiet message', async () => {
  const W = world('quiet');
  const gid = await W.pair(); await W.turnOf(X);
  const s = await W.post(gid, A, 'the first plan'), s2 = await W.post(gid, A, 'the second plan');
  const before = W.eng.listFor(X).find((g) => g.id === gid).unread;
  const r = await W.eng.takeBack({ by: A, to: 'xray', ids: [s.message.vendorId] });
  ok(r.ok === true && statesOf(r) === 'xray:taken-back' && r.group.id === gid && r.group.pair === true && W.state(gid, s.message) === 'taken-back' && W.state(gid, s2.message) === 'waiting', 'one message named, taken back by the receiver\'s name; the other waits as it did', r);
  ok(before === 2 && W.eng.listFor(X).find((g) => g.id === gid).unread === 1 && W.eng.reportsForTurn(X, { preview: true }).pending.length === 1, 'it leaves the receiver\'s unread count and the list of what waits for it at once');
  const mine = (await textsSeen(W, gid, A)), theirs = (await textsSeen(W, gid, X)), owners = (await textsSeen(W, gid, G.OWNER));
  ok(mine.includes('the first plan') && owners.includes('the first plan') && !theirs.includes('the first plan') && theirs.length === mine.length && theirs.filter((t) => /^\[taken back by alpha at \d\d-\d\dT\d\d:\d\dZ, before you read it\]$/.test(t)).length === 1, 'the log is append-only: the sender and the person read the words; the receiver reads who and when in the same place, never a hole', theirs);
  const W2 = world('quiet-2'), gid2 = await W2.pair(); await W2.turnOf(X);
  const q1 = await W2.post(gid2, A, 'one to go'); await W2.eng.takeBack({ by: A, to: gid2, ids: [q1.message.vendorId] });
  const none = W2.eng.reportsForTurn(X);
  const q2 = await W2.post(gid2, A, 'one to stay');
  const rep = await W2.turnOf(X);
  ok(none.text === '' && rep.text.includes('one to stay') && !rep.text.includes('one to go') && W2.state(gid2, q2.message) === 'handed' && W2.state(gid2, q1.message) === 'taken-back', 'taken back alone it makes no report at all; the next message\'s report holds only that one, and the row stays «taken back» once the marker passed it');
  ok(W.auths.length === 0 && W.posts.length === 0 && W2.auths.length === 0 && W2.posts.length === 0, 'nobody was woken and nothing was asked of the spending ceiling');
  const nothing = await W2.eng.takeBack({ by: A, to: gid2 });
  ok(nothing.ok === true && nothing.messages.length === 0 && nothing.latest.text === 'one to stay' && nothing.latest.of[0].state === 'handed', 'unnamed, with nothing waiting: it says what became of the newest one', nothing);
  W.close(); W2.close();
});
await leg('② whose it is', async () => {
  const W = world('whose');
  const gid = await W.group('trio', A, [B, X]);
  await W.turnOf(X); await W.turnOf(B);
  const s = await W.post(gid, A, 'from alpha'), o = await W.post(gid, G.OWNER, 'from the person');
  const byX = await W.eng.takeBack({ by: X, to: gid, ids: [s.message.vendorId] }), byA = await W.eng.takeBack({ by: A, to: gid, ids: [o.message.vendorId, 'v-nothing'] });
  const many = await W.eng.takeBack({ by: A, to: gid, ids: Array.from({ length: 201 }, (_, i) => 'v-' + i).concat(s.message.vendorId) });
  ok(many.ok === false && many.code === 'too-many' && W.state(gid, s.message) === 'waiting', 'more messages than one call takes: refused by name with nothing taken back, never the first two hundred in silence', many);
  ok(byX.messages[0].unknown === true && byX.messages[0].of.length === 0 && byA.messages.every((m) => m.unknown === true && !m.text) && W.state(gid, s.message) === 'waiting' && W.state(gid, o.message) === 'waiting', 'another sender\'s and the person\'s answer as one that is not there: the same words, nothing of them told, nothing moved', { byX, byA });
  const byOwner = await W.eng.takeBack({ by: G.OWNER, to: gid }), byZ = await W.eng.takeBack({ by: Z, to: gid });
  ok(byOwner.ok === false && byOwner.code === 'bad-member' && byZ.ok === false && W.state(gid, s.message) === 'waiting', 'never through the person\'s door, never by a conversation that is not in the group', { byOwner, byZ });
  await W.turnOf(B);
  const unnamed = await W.eng.takeBack({ by: A, to: gid }), stood = W.state(gid, s.message), r = await W.eng.takeBack({ by: A, to: gid, ids: [s.message.vendorId] });
  ok(unnamed.messages.length === 0 && unnamed.latest.text === 'from alpha' && stood === 'waiting', 'beta has read it: an ask that names no message leaves it where it is, and says where that is', unnamed);
  ok(statesOf(r) === 'beta:too-late/read,xray:taken-back' && W.state(gid, s.message, B) === 'handed' && (await textsSeen(W, gid, B)).includes('from alpha') && !(await textsSeen(W, gid, X)).includes('from alpha') && W.state(gid, o.message) === 'waiting', 'in a group each receiver is judged alone: beta had read it — too late, by name — xray had not', statesOf(r));
  const again = await W.eng.takeBack({ by: A, to: gid, ids: [s.message.vendorId] });
  ok(statesOf(again) === 'beta:too-late/read,xray:too-late/already', 'asked twice: «already»', statesOf(again));
  const M = world('whose-cut', { GE: red('src/server/groups-engine.js', 'const own = records.filter((r) => G.spokenBy(r) === by);', 'const own = records.filter((r) => G.spokenBy(r) !== null);', 'whose it is is not asked') });
  const gm = await M.group('trio', A, [B, X]); await M.turnOf(X); const sm = await M.post(gm, A, 'from alpha');
  ok(statesOf(await M.eng.takeBack({ by: B, to: gm, ids: [sm.message.vendorId] })).includes('xray:taken-back'), 'RED CONTROL (whose it is not asked): beta takes alpha\'s message away from xray');
  // the pair of a receiver nobody can reach now is found among the caller's OWN pairs only
  const P = world('stopped-pair'), gp = await P.pair(); await P.turnOf(X); const sp = await P.post(gp, A, 'for one who left');
  const e2 = GE.create({ store: P.store, deliver: P.deliver, broadcast: () => { }, now: () => P.c.now, roster: () => [A, B].map((cid) => ({ cid, name: NAMES[cid], groups: ['tg1'], reachability: null })), groupSetting: () => 'none', log: { info() { }, warn() { }, log() { } } });
  const asB = [await e2.takeBack({ by: B, to: 'xray' }), await e2.takeBack({ by: B, to: X }), await e2.takeBack({ by: B, to: gp })];
  ok(asB.every((x) => x.ok === false && !JSON.stringify(x).includes('one who left')) && P.state(gp, sp.message) === 'waiting', 'a pair the caller is not in is never found: not by the name, not by the conversation, not by its own id', asB);
  ok(statesOf(await e2.takeBack({ by: A, to: 'xray' })) === 'xray:taken-back', '…and the one who is in it finds it by the name, also while xray is stopped');
  W.close(); M.close(); P.close();
});
await leg('② the storage refuses the write', async () => {
  const scene = async (tag, ge, be = null) => {
    const W = world('unkept-' + tag, { ...(ge ? { GE: ge } : {}), ...(be ? { be } : {}) }), gid = await W.pair(); await W.turnOf(X);
    const s = be ? await W.queued(gid, A, 'kept in memory', 'k1') : (await W.post(gid, A, 'kept in memory')).message;
    W.onRemove = (id) => setImmediate(() => W.giveBack(id, W.frames[0].text));
    const up = W.store.groups.update; W.store.groups.update = async (fn) => { await up(fn); throw Object.assign(new Error('Saved, but not on disk yet'), { code: 'not-durable', applied: true }); };
    let r = null, threw = null; try { r = await W.eng.takeBack({ by: A, to: gid, ids: [s.vendorId] }); } catch (e) { threw = e.code; }
    W.store.groups.update = up; await turns();
    const out = { r: r && statesOf(r), notOnDisk: r && r.notOnDisk === true, threw, state: W.state(gid, s), asked: W.removes.length }; W.close(); return out;
  };
  const q = await scene('quiet'), f = await scene('frame', null, 'antigravity');
  ok(q.r === 'xray:taken-back' && q.notOnDisk && q.state === 'taken-back' && f.r === 'xray:taken-back' && f.notOnDisk && f.asked === 1, 'the marks stand in memory and are written later: the answer says taken back, not on disk yet — a waiting frame is still asked out', { q, f });
  const x = await scene('cut', red('src/server/groups-engine.js', '      catch (e) { if (!step) throw e; unkept = !step.refusal && !step.again; }', '      catch (e) { throw e; }', 'a refused write is an error'));
  ok(x.threw === 'not-durable' && x.state === 'taken-back', 'RED CONTROL (the refusal thrown): the sender is told it failed, and the message is gone', x);
});
await leg('② no wake for it, whatever else waits', async () => {
  const scene = async (tag, ge) => {
    const W = world('nowake-' + tag, ge ? { GE: ge } : {});
    const gid = await W.pair(); await W.turnOf(X);
    await W.post(gid, A, 'this one waits');
    const s = await W.post(gid, A, 'this one goes back');
    await W.eng.takeBack({ by: A, to: gid, ids: [s.message.vendorId] });
    const w = await W.eng.wake(gid, X, s.message, 'mention');   // its post landed, its wake comes a step later
    const out = { ok: w.ok, reason: w.reason, posts: W.posts.length, auths: W.auths.length };
    W.close(); return out;
  };
  const r = await scene('head', null);
  ok(r.ok === false && r.reason === 'its sender took the message back' && r.posts === 0 && r.auths === 0, 'taken back between its post and its wake: no post, no unit asked — the other message waits for a turn of its own', r);
  const CUT = "    if (G.takenBackFrom(g, member, rec)) return { ok: false, reason: 'its sender took the message back', ...early('nothing') };";
  const x = await scene('cut', red('src/server/groups-engine.js', CUT, '', 'a wake of a message taken back goes'));
  ok(x.posts === 1, 'RED CONTROL (that line cut): xray is woken for a message it will never be shown, its turn billed', x);
});

console.log('③ on its way is handed');
await leg('③ a report on its way', async () => {
  const W = world('report');
  const gid = await W.pair(); await W.turnOf(X);
  const s = await W.post(gid, A, 'handed to a hook');
  const rep = W.eng.reportsForTurn(X);
  const st = W.state(gid, s.message), r = await W.eng.takeBack({ by: A, to: gid, ids: [s.message.vendorId] });
  ok(rep.text.includes('handed to a hook') && st === 'waiting' && statesOf(r) === 'xray:too-late/on-its-way' && W.state(gid, s.message) === 'waiting', 'a report composed for a turn and not confirmed yet: the page still says «waiting», its sender hears «too late — on its way»', statesOf(r));
  await W.eng.commitReports(X, rep.marks);
  ok(statesOf(await W.eng.takeBack({ by: A, to: gid, ids: [s.message.vendorId] })) === 'xray:too-late/read' && (await textsSeen(W, gid, X)).includes('handed to a hook'), '…the turn confirms it: read, and the words stay for the one that read them');
  const s2 = await W.post(gid, A, 'composed, not sent'), rep2 = W.eng.reportsForTurn(X);
  W.eng.reportsNotSent(X, rep2.marks);
  ok(statesOf(await W.eng.takeBack({ by: A, to: gid, ids: [s2.message.vendorId] })) === 'xray:taken-back', 'a report that did not go gives its messages back to their senders');
  W.close();
  const lost = async (tag, ge) => {
    const L = world('lost-' + tag, ge ? { GE: ge } : {}), gl = await L.pair(); await L.turnOf(X);
    const sl = await L.post(gl, A, 'in an answer nobody confirmed'); L.eng.reportsForTurn(X);
    const ask = async () => { const x = await L.eng.takeBack({ by: A, to: gl, ids: [sl.message.vendorId] }); return statesOf(x) + (x.messages[0].of[0].maybe ? '+maybe' : ''); };
    L.c.now += CLAIM_MS - 1; const inTime = await ask(); L.c.now += 1; const after = await ask(), reads = (await textsSeen(L, gl, X)).slice(-1)[0], row = L.row(gl, sl.message);
    L.close(); return { inTime, after, reads, maybe: !!(row && row.maybe) };
  };
  const l = await lost('head'), lx = await lost('cut', red('src/server/groups-engine.js', 'fresh = (x) => x.at === null || t - x.at < UNCONFIRMED_MS,', 'fresh = () => true,','an unconfirmed answer holds it for good'));
  ok(l.inTime === 'xray:too-late/on-its-way' && l.after === 'xray:taken-back+maybe' && l.maybe && /^\[taken back by alpha at .*; you may have read it\]$/.test(l.reads), 'an answer no turn confirmed within its bound: its messages wait for the next report, so they are taken back — and everybody is told they may have been read', l);
  ok(lx.after === 'xray:too-late/on-its-way', 'RED CONTROL (no bound): «on its way» for good, while it waits', lx);
});
await leg('③ the prompt route fails after it composed the report', async () => {
  const src = read('src/agent-routes.js'), route = src.slice(src.indexOf("app.get('/api/agent/prompt-context'"), src.indexOf('// THE CONFIRM DOOR (lane report-mark-on-ack'));
  ok(/reportUnsent = \(\) => ge\.reportsNotSent\?\.\(myCid, marks\); \}/.test(route) && /\} catch \(e\) \{ if \(reportUnsent && !res\.headersSent\) reportUnsent\(\); res\.json\(\{ success: true, context: '' \}\); \}\n\}\); \}\);\n$/.test(route), 'its answer goes out empty, so the engine hears that the report did not go (pinned in the route\'s own text)');
});
await leg('③ a report that did not fit the answer of its turn', async () => {
  const scene = async (tag, ar) => {
    const W = world('unfit-' + tag), gid = await W.pair(); await W.turnOf(X); const s = await W.post(gid, A, 'more than this answer holds');
    const routes = {}, said = console.warn; let composed = 0;
    Object.assign(W.sessions.get('w-xray'), { agentToken: 'vsst_take_back', cwd: '/tmp', _toolsIntroSeen: true, _mgrIntroSeen: true });
    const ge = { ...W.eng, reportsForTurn: (cid, o) => { const r = W.eng.reportsForTurn(cid, o); composed++; return { ...r, text: r.text + 'x'.repeat(12000) }; } };   // larger than whatever is left
    ar.setupAgentRoutes({
      app: { get: (u, h) => { routes['GET ' + u] = h; }, post() { }, put() { }, delete() { }, use() { } }, activeSessions: W.sessions,
      tasks: { groupsForSession: () => [], _persistRescueLine: () => '', backlogNudgeFor: () => '' }, sessionStatus: { consumeNotices: () => [], pendingNotices: () => [], get: () => null, rekey() { } }, SessionStatusManager: { renderNotices: () => '' },
      userTodos: {}, sessionStatusKey: (x) => 'claude:' + x.claudeSessionId, serverSetting: (k) => (k === 'agents.perTurnToolReminder' ? false : undefined),
      integrationEnabled: () => true, scheduleCtxSync() { }, remoteCtxBaseFor: () => null, readUserState: () => ({}), getJobs: () => null, deliver: null, getGroups: () => ge,
    });
    let ctx = ''; console.warn = () => { };
    try { ctx = await new Promise((res) => { routes['GET /api/agent/prompt-context']({ headers: { authorization: 'Bearer vsst_take_back' }, query: {} }, { json: (o) => res(String(o.context || '')), status() { return this; } }); }); } finally { console.warn = said; }
    const out = { composed, told: ctx.includes('more than this answer holds'), r: statesOf(await W.eng.takeBack({ by: A, to: gid, ids: [s.message.vendorId] })) }; W.close(); return out;
  };
  const h = await scene('head', require(path.join(REPO, 'src/agent-routes.js'))), x = await scene('cut', red('src/agent-routes.js', 'ge.reportsNotSent?.(myCid, rep.marks); console.warn(`[groups] next-turn report (', 'console.warn(`[groups] next-turn report (', 'a report left out of the answer says nothing'));
  ok(h.composed === 1 && !h.told && h.r === 'xray:taken-back', 'the prompt hook\'s answer had no room for the report: its messages wait for the next turn, and are their sender\'s to take back', h);
  ok(x.composed === 1 && !x.told && x.r === 'xray:too-late/on-its-way', 'RED CONTROL (the engine not told): «on its way» for words that answer left out', x);
});
await leg('③ read by itself', async () => {
  const W = world('itself');
  const gid = await W.pair(); await W.turnOf(X);
  const s = await W.post(gid, A, 'read on purpose');
  const st0 = (await textsSeen(W, gid, X)).includes('read on purpose');
  const r = await W.eng.takeBack({ by: A, to: gid, ids: [s.message.vendorId] });   // in the same step as that read: nothing of it is on disk yet
  ok(st0 && statesOf(r) === 'xray:too-late/read' && W.state(gid, s.message) === 'waiting', 'xray read it with its own «read», no report has: too late (the page goes on saying «waiting», as it did)', statesOf(r));
  await W.store.groups.update(() => { });
  const kept = G.memberOf(W.store.groups.live().groups[gid], X).saw;
  const e2 = GE.create({ store: W.store, deliver: W.deliver, broadcast: () => { }, now: () => W.c.now, roster: () => Object.entries(NAMES).map(([cid, name]) => ({ cid, name, groups: ['tg1'], reachability: null })), groupSetting: () => 'none', log: { info() { }, warn() { }, log() { } } });
  ok(Array.isArray(kept) && kept.length === 1 && statesOf(await e2.takeBack({ by: A, to: gid, ids: [s.message.vendorId] })) === 'xray:too-late/read', 'the next process knows it too: it is on the member\'s row', kept);
  const NoSaw = red('src/server/groups-engine.js', '    if (by !== G.OWNER) noteReadByItself(g, by, records);\n', '', 'a read on purpose is not kept');
  const M = world('itself-cut', { GE: NoSaw }), gm = await M.pair(); await M.turnOf(X);
  const sm = await M.post(gm, A, 'read on purpose'); await textsSeen(M, gm, X);
  ok(statesOf(await M.eng.takeBack({ by: A, to: gm, ids: [sm.message.vendorId] })) === 'xray:taken-back', 'RED CONTROL (that read not kept): the sender is told «before xray read it», and it had');
  W.close(); M.close();
});
await leg('③ a post in flight', async () => {
  const scene = async (tag, answer, ge, far = false) => {   // `far`: xray lives on a paired machine, whose agent is asked to post
    let open = null, entered = false; const gate = new Promise((r) => { open = r; }), wire = async () => { entered = true; await gate; if (answer instanceof Error) throw answer; return answer; };
    const W = world('post-' + tag, { ...(ge ? { GE: ge } : {}), ...(far ? { peerOf: (cid) => (cid === X ? null : { name: cid, socketPath: '/dev/null' }), hosts: { get: () => ({}), deviceBounded: async () => ({ peerPost: wire }) } } : {}) });
    const gid = await W.pair(); await W.turnOf(X);
    if (!far) W.answers.push(wire);
    const p = W.post(gid, A, 'on the wire', { wake: true });
    await until(() => entered, 'the post reached the wire');
    const rec = (await W.eng.readPage({ by: A, group: gid })).records.slice(-1)[0];
    const during = statesOf(await W.eng.takeBack({ by: A, to: gid, ids: [rec.vendorId] }));
    open(); await p; await turns();
    const after = statesOf(await W.eng.takeBack({ by: A, to: gid, ids: [rec.vendorId] })), state = W.state(gid, rec);
    W.c.now += CLAIM_MS; const z = await W.eng.takeBack({ by: A, to: gid, ids: [rec.vendorId] }), later = statesOf(z) + (z.messages[0].of[0].maybe ? '+maybe' : '');
    W.close(); return { during, after, state, later };
  };
  const landed = await scene('landed', { ok: true, phase: 'written' }), PART = { ok: false, phase: 'write', transient: true, reason: 'timeout' }, silent = await scene('silent', PART), refused = await scene('refused', { ok: false, phase: 'connect', reason: 'nobody listens' });
  ok(landed.during === 'xray:too-late/on-its-way' && landed.after === 'xray:too-late/read' && landed.state === 'handed', 'THE DELIVERY FIRST: the wake is on the wire ⇒ too late, and it lands as read', landed);
  ok(silent.during === 'xray:too-late/on-its-way' && silent.after === 'xray:too-late/on-its-way' && silent.later === 'xray:taken-back+maybe', 'the socket took part of the frame and no more ⇒ it may have landed: too late at first, and past the bound taken back as «may have been read», never «before xray read it»', silent);
  const lost = () => new Error('peer-post timeout'), away = await scene('away', lost(), null, true);   // the hub's own bound on that request: the machine may have posted it
  ok(away.during === 'xray:too-late/on-its-way' && away.after === 'xray:too-late/on-its-way' && away.later === 'xray:taken-back+maybe', 'the same where a paired machine was asked to post it and never answered', away);
  const MAY = "(r.unanswered === true || r.phase === 'write')", partX = await scene('silent-cut', PART, red('src/server/groups-engine.js', MAY, '(r.unanswered === true)', 'a frame taken in part went nowhere')), awayX = await scene('away-cut', lost(), red('src/server/groups-engine.js', MAY, "(r.phase === 'write')", 'a machine that never answered posted nothing'), true);
  ok([partX, awayX].every((x) => x.during === 'xray:too-late/on-its-way' && x.after === 'xray:taken-back'), 'RED CONTROLS (each of the two not known): told «before xray read it», and xray may have read it', { partX, awayX });
  ok(refused.during === 'xray:too-late/on-its-way' && refused.after === 'xray:taken-back' && refused.state === 'taken-back', 'it did not leave the hub ⇒ its sender\'s again', refused);
  const cut = await scene('cut', { ok: true, phase: 'written' }, red('src/server/groups-engine.js', "    const way = noteOnItsWay(gid, member, rep.upTo);   // B-0ec4: composed ⇒", '    const way = {};   // B-0ec4: composed ⇒','a wake on the wire is not known'));
  ok(cut.during === 'xray:taken-back', 'RED CONTROL (a wake on the wire not known): TWO winners — told taken back while the words land in xray\'s inbox', cut);
});

await leg('③ the count a send says, and what became of the newest one', async () => {
  const waiting = async (W, gid) => (await W.eng.ownUnread(gid, A)).n;
  const count = async (tag, ge = null) => {
    const W = world('count-' + tag, ge ? { GE: ge } : {}); W.c.now += 1000; const gid = await W.group('lane', A, [B, X]); await W.post(gid, A, 'one'); await W.post(gid, A, 'two');
    const seen = [await waiting(W, gid)]; await W.eng.readPage({ by: B, group: gid }); seen.push(await waiting(W, gid));   // beta reads them by itself, xray still waits for both
    const m = (await W.post(gid, A, 'three')).message; await W.post(gid, A, 'four'); seen.push(await waiting(W, gid));
    await W.store.groups.update((gr) => { gr.groups[gid].takenBack = { [m.vendorId]: { by: A, of: { [B]: { at: W.c.now, maybe: true } } } }; }); seen.push(await waiting(W, gid)); W.close(); return seen.join();
  };
  const n = await count('head'), nx = await count('cut', red('src/server/groups-engine.js', "return d.state === 'left' || d.maybe || v.no === 'read' || v.maybe; });", "return d.state === 'left' || d.state === 'handed'; });", 'the reports alone are asked'));
  ok(n === '2,0,2,1' && nx === '2,2,4,4', 'the count of a sender\'s own unread messages: one a member read by itself, or may have read, is not among them, whoever else waits for it — RED CONTROL (the reports alone asked): «nobody has read them» said of messages that were read', { n, nx });
  const gone = async (tag, ge = null) => {
    const W = world('gone-' + tag, ge ? { GE: ge } : {}), gid = await W.group('lane', A, [B, X]); await W.post(gid, A, 'one'); await W.turnOf(B); W.c.now += 1000;
    const l = await W.eng.leave({ by: B, group: gid }); if (!l.ok) throw new Error('NOT FORMED: ' + JSON.stringify(l));
    const seen = [await waiting(W, gid)]; await W.post(gid, A, 'two'); seen.push(await waiting(W, gid)); W.close(); return seen.join();
  };
  const g = await gone('head'), gx = await gone('cut', red('src/server/groups-engine.js', 'const rows = G.deliveryOf(g, rec, { log: moves, liveness: livenessNow });', 'const rows = G.deliveryOf(g, rec, { liveness: livenessNow });', 'the members of today alone are asked'));
  ok(g === '0,1' && gx === '1,2', 'one that a member read before it left the group is not among them; one written after it left is — RED CONTROL (the members of today alone asked): «nobody has read it» said of a message that was read', { g, gx });
  // …and the answer of an ask that took nothing says that one left: the newest message by the same log
  const since = async (tag, ge = null) => {
    const W = world('since-left-' + tag, ge ? { GE: ge } : {}), gid = await W.group('lane', A, [B, X]); await W.post(gid, A, 'one'); W.c.now += 1000; const l = await W.eng.leave({ by: B, group: gid }); if (!l.ok) throw new Error('NOT FORMED: ' + JSON.stringify(l));
    const r = await W.eng.takeBack({ by: A, to: gid }); W.close(); return `${r.messages.length} ${r.latest && r.latest.of.map((d) => `${d.name}:${d.state}`).join()}`;
  };
  const le = await since('head'), leX = await since('cut', red('src/server/groups-engine.js', 'rowsOf(newest, records).map(became)', 'rowsOf(newest).map(became)', 'the newest one is asked of the members of today'));
  ok(le === '0 xray:waiting,beta:left' && leX === '0 xray:waiting', 'a receiver that left since is said as left in the answer that takes nothing — RED CONTROL (the members of today alone asked): «nothing waits» and «waiting for xray» in one answer, and no word of the one that left', { le, leX });
  // ONE RULE, TWO READERS (主开发 r15536): an ask that names no message takes back exactly what a send's count counts
  const GRP = 'src/server/groups-engine.js', RULE = "if (!rows.some((d) => d.state === 'waiting' || d.state === 'queued')) return false;";
  const same = async (tag, ge = null) => {
    const W = world('same-' + tag, ge ? { GE: ge } : {}), gid = await W.group('lane', A, [B, X]), sent = []; await W.turnOf(B); await W.turnOf(X);
    for (const t of ['1', '2', '3', '4', '5']) { sent.push((await W.post(gid, A, t)).message); if (t === '3') await W.turnOf(B); }   // beta read 1 to 3, xray read none
    const n = await waiting(W, gid), r = await W.eng.takeBack({ by: A, to: gid }), xray = sent.map((s) => W.state(gid, s)).join(), then = await waiting(W, gid);
    const named = statesOf(await W.eng.takeBack({ by: A, to: gid, ids: [sent[0].vendorId] })); W.close(); return { n, took: r.messages.map((m) => m.text).join(''), xray, then, named };
  };
  const s1 = await same('head'), s1x = await same('cut', red(GRP, 'own.filter((r) => Number(r.at) > floor && waits(r))', "own.filter((r) => Number(r.at) > floor && !rowsOf(r).every((d) => ['read', 'already'].includes(verdictNow(g, r, d).no)))", 'whatever somebody has not read'));
  ok(s1.n === 2 && s1.took === '45' && s1.then === 0 && s1.xray === 'waiting,waiting,waiting,taken-back,taken-back' && s1.named === 'beta:too-late/read,xray:taken-back', 'the count says two and the command it names takes these two; what beta read is taken back from xray by its name alone', s1);
  ok(s1x.n === 2 && s1x.took === '12345', 'RED CONTROL (the ask by a rule of its own): the count says two, and five are taken, three of them read by beta', s1x);
  // …a member that is muted, or whose conversation is over, waits for nothing: alone it keeps no message open
  const idle = async (tag, why, ge = GE) => {
    const W = world(`idle-${why}-${tag}`, { GE: { create: (o) => ge.create({ ...o, roster: () => o.roster().filter((s) => why === 'muted' || s.cid !== X) }) } });
    if (why !== 'muted') await W.store.groups.update((gr) => { gr.groups['g-0000e0e0'] = G.makeGroup({ id: 'g-0000e0e0', name: 'over', createdBy: A, at: T0, members: [X], names: NAMES }).group; gr.ended = { ...gr.ended, [X]: { why, at: T0 + 1 } }; });
    const gid = why === 'muted' ? await W.pair() : 'g-0000e0e0'; if (why === 'muted') await W.eng.setNotify({ by: X, group: gid, notify: 'mute' }); const first = await waiting(W, gid);
    const s = (await W.post(gid, A, 'for nobody')).message; const n = await waiting(W, gid) - first, r = await W.eng.takeBack({ by: A, to: gid }), out = `${W.row(gid, s) ? r.latest ? r.latest.of[0].state : 'taken' : 'NOT FORMED'} ${n} ${r.messages.length}`; W.close(); return out;
  };
  const ANY = red(GRP, RULE, '', 'whoever it is that has not read it');
  const i = [await idle('head', 'muted'), await idle('head', 'archived'), await idle('head', 'gone')], ix = [await idle('cut', 'muted', ANY), await idle('cut', 'archived', ANY)];
  ok(i.join(' | ') === 'muted 0 0 | undeliverable 0 0 | undeliverable 0 0' && ix.every((x) => /^taken 1 [12]$/.test(x)), 'a message that only a muted member, or one whose conversation is archived or gone, has not read is neither counted nor taken — RED CONTROL (the state not asked): «waits unread» said of one that nobody will read', { i, ix });
  // …and it says nothing of whether the copy can be had: one on its way to a turn is counted, asked, and told so
  const way = async (tag, ge = null) => { const W = world('way-' + tag, ge ? { GE: ge } : {}), gid = await W.pair(); await W.turnOf(X); await W.post(gid, A, 'one'); await W.post(gid, A, 'two'); W.eng.reportsForTurn(X); const n = await waiting(W, gid), r = await W.eng.takeBack({ by: A, to: gid }); W.close(); return `${n} ${statesOf(r)}${r.latest ? 'none, the newest: ' + r.latest.of[0].state : ''}`; };
  const wy = await way('head'), wyx = await way('cut', red(GRP, RULE, "if (!rows.some((d) => (d.state === 'waiting' || d.state === 'queued') && !!verdictNow(g, rec, d).do)) return false;", 'only what can be had'));
  ok(wy === '2 xray:too-late/on-its-way | xray:too-late/on-its-way' && wyx === '0 none, the newest: waiting', 'two messages on their way to a turn are in both sets, and the answer says why they stay — RED CONTROL (only what can be had): «nothing waits» and «waiting» in one answer', { wy, wyx });
  // …a look that was full says so: there may be more behind it
  const LOOK = (src) => anchored(src, 'const OWN_LOOK = 100;', 'const OWN_LOOK = 4;', 'groups-engine: a look of four'), full = async (tag, ge) => { const W = world('full-' + tag, { GE: ge }), gid = await W.pair(), out = []; await W.turnOf(X); for (let k = 0; k < 5; k++) { await W.post(gid, A, 'n' + k); const u = await W.eng.ownUnread(gid, A); out.push(u.n + (u.more ? '+' : '')); } W.close(); return out.join(); };
  const fl = await full('head', MUT.load(GRP, LOOK(read(GRP)), 'a look of four')), flx = await full('cut', MUT.load(GRP, anchored(LOOK(read(GRP)), 'more: records.length >= OWN_LOOK', 'more: false', 'groups-engine: a full look says nothing'), 'a full look says nothing'));
  ok(/^1\+?,2\+?,3\+,4\+,4\+$/.test(fl) && flx === '1,2,3,4,4', 'the count of a full look is told as «at least»: older ones may wait behind it — RED CONTROL: «4» said of five', { fl, flx });
  // ONE ROSTER A JUDGING: a liveness read outside a pass takes the fingerprint of every live session again
  const roster = async (tag, ge = GE) => {
    let fp = 0; const { createRosterPass } = require(path.join(REPO, 'src/server/roster-pass.js')), W = world('roster-' + tag, { GE: { create: (o) => ge.create({ ...o, roster: createRosterPass(o.roster, { fingerprint: () => { fp++; return 'one'; } }).read }) } });
    const gid = await W.group('lane', A, [B, X]), cost = async (fn) => { const was = fp; await fn(); return fp - was; }, of = {}; let last = null;
    for (const n of [2, 7]) { for (let k = 0; k < n; k++) last = (await W.post(gid, A, `m${n}${k}`)).message; const m = last; of['count' + n] = await cost(() => W.eng.ownUnread(gid, A)); of['whole' + n] = await cost(() => W.eng.takenBackWhole(gid, m)); of['ask' + n] = await cost(() => W.eng.takeBack({ by: A, to: gid })); }
    W.close(); return of;
  };
  const once = (s, from, to, what) => anchored(s, from, to, `groups-engine: ${what}`), LOOSE = '((fn) => fn())(() =>';
  const ro = await roster('head'), rox = await roster('cut', MUT.load(GRP, once(once(once(read(GRP), 'return inPass(() => { const waits', `return ${LOOSE} { const waits`, 'the count outside a pass'), 'step = inPass(() => judgeTake(', `step = ${LOOSE} judgeTake(`, 'the ask outside a pass'), 'inPass(() => G.deliveryOf(g, rec, { liveness: livenessNow })) : [];', `${LOOSE} G.deliveryOf(g, rec, { liveness: livenessNow })) : [];`, 'the floor\'s question outside a pass'), 'no pass'));
  ok(ro.count2 === 1 && ro.count7 === 1 && ro.whole2 === 1 && ro.whole7 === 1 && ro.ask2 === ro.ask7, 'the count and the floor\'s question read one roster each, and an ask as many for seven messages as for two', ro);
  ok(rox.count7 > rox.count2 && rox.count2 > 1 && rox.whole2 > 1 && rox.ask7 > rox.ask2, 'RED CONTROL (each outside a pass): the live sessions are walked again for every receiver of every message', rox);
  // the identical-text floor asks this of the message it stands for
  const whole = async (tag, ge = null) => {
    const W = world('whole-' + tag, ge ? { GE: ge } : {}), gid = await W.pair(), s = (await W.post(gid, A, 'say it again')).message, of = () => W.eng.takenBackWhole(gid, { vendorId: s.vendorId, at: s.at, author: s.author });
    const seen = [of()]; await W.eng.takeBack({ by: A, to: gid, ids: [s.vendorId] }); seen.push(of()); await W.store.groups.update((gr) => { gr.groups[gid].takenBack[s.vendorId].of[X].maybe = true; }); seen.push(of()); W.close(); return seen.join();
  };
  const wh = await whole('head'), whX = await whole('cut', red('src/server/groups-engine.js', "rows.every((d) => d.state === 'taken-back' && !d.maybe)", "rows.every((d) => d.state === 'taken-back')", 'a doubt is taken for certain'));
  ok(wh === 'false,true,false' && whX === 'false,true,true', 'taken back from everybody, for certain: only then may the same text go again; a copy that may have been read keeps the floor — RED CONTROL (the doubt not asked): the same order could reach a receiver twice', { wh, whX });
  // one call takes the newest TAKE_IDS_MAX that wait (here two), says how many older ones wait, and the next call finds them
  const FEW = (src) => anchored(src, 'const TAKE_IDS_MAX = 200;', 'const TAKE_IDS_MAX = 2;', 'groups-engine: two a call'), ENG = 'src/server/groups-engine.js';
  const many = async (tag, ge) => {
    const W = world('many-' + tag, { GE: ge }), gid = await W.pair(); await W.turnOf(X); for (const t of ['a', 'b', 'c']) await W.post(gid, A, t);
    const out = []; for (let i = 0; i < 3; i++) { const r = await W.eng.takeBack({ by: A, to: gid }); out.push(`${r.messages.map((m) => m.text).join('')}+${r.older || 0}${r.latest ? ' ' + r.latest.text : ''}`); } W.close(); return out;
  };
  const my = await many('head', MUT.load(ENG, FEW(read(ENG)), 'two a call')), mx = await many('cut', MUT.load(ENG, anchored(FEW(read(ENG)), 'own.filter((r) => Number(r.at) > floor && waits(r))', 'own.filter((r) => Number(r.at) > floor)', 'groups-engine: every own message is looked at'), 'the ones that are over take the places'));
  ok(my.join(' | ') === 'bc+1 | a+0 | +0 c' && mx[0].startsWith('bc+') && !mx.some((x) => x.startsWith('a')), 'more messages wait than one call takes: the newest go, how many older ones wait is said, and the next call takes them — RED CONTROL (the ones taken already keep their places): the older ones are never reached', { my, mx });
  const newest = async (tag, sees, ge = null) => {   // `out`: in a report that no turn confirmed within its bound
    const W = world('newest-' + tag, ge ? { GE: ge } : {}), gid = await W.pair(); if (sees === 'out') await W.turnOf(X); await W.post(gid, A, 'the newest');
    if (sees === 'out') { W.eng.reportsForTurn(X); W.c.now += CLAIM_MS; } else if (sees) await W.eng.readPage({ by: X, group: gid }); else { await W.eng.takeBack({ by: A, to: gid }); await W.store.groups.update((gr) => { for (const t of Object.values(gr.groups[gid].takenBack)) t.of[X].maybe = true; }); }
    const r = await W.eng.takeBack({ by: A, to: gid }); W.close(); return `${r.messages.length} ${r.latest && r.latest.text}: ${r.latest && r.latest.of.map((d) => d.state + (d.maybe ? '?' : '')).join()}`;
  };
  const OLD = red('src/server/groups-engine.js', 'rowsOf(newest, records).map(became)', 'rowsOf(newest, records).map((d) => ({ member: d.member, name: d.name, state: d.state, at: d.at }))', 'the bare state');
  const w = [await newest('read', true), await newest('maybe', false), await newest('out', 'out')], wx = [await newest('read-cut', true, OLD), await newest('maybe-cut', false, OLD), await newest('out-cut', 'out', OLD)];
  ok(w.join(' | ') === '0 the newest: handed | 0 the newest: taken-back? | 0 the newest: waiting?' && wx.join(' | ') === '0 the newest: waiting | 0 the newest: taken-back | 0 the newest: waiting', 'nothing waits: the newest message is said as the log says it — read, where the receiver read it by itself; «may have been read», where nobody can vouch — RED CONTROL (the bare state): «nothing waits» and «waiting» in one answer, and a doubt told as certain', { w, wx });
});

console.log('④ a frame in the member\'s queue');
await leg('④ three frames, all the sender\'s', async () => {
  const W = world('queue', { be: 'antigravity' });
  const gid = await W.pair(); await W.turnOf(X);
  const sent = []; for (const [t, id] of [['are you there?', 'q1'], ['still waiting', 'q2'], ['please reply', 'q3']]) sent.push(await W.queued(gid, A, t, id));
  const were = sent.map((s) => W.state(gid, s)).join(), units = W.charged(), peerFrames = W.frames.length;
  const marks = [], ours = [];
  W.onRemove = (id) => { const e = (W.onDisk() || []).filter((x) => x.taken && x.taken.asked); marks.push(e.some((x) => x.bind[0] === id)); setImmediate(() => ours.push(W.giveBack(id, W.frames[Number(id.slice(1)) - 1].text))); };
  const r = await W.eng.takeBack({ by: A, to: 'xray' });
  ok(were === 'queued,queued,queued' && units === 3 && statesOf(r) === 'xray:taken-back | xray:taken-back | xray:taken-back' && sent.every((s) => W.state(gid, s) === 'taken-back'), 'three wakes waiting behind a running turn, taken back in one call', { were, units, r: statesOf(r) });
  ok(W.removes.join() === 'q1,q2,q3' && marks.join() === 'true,true,true', 'each frame asked out by the wrapper\'s own «remove», its mark ON DISK before the ask', { removes: W.removes, marks });
  ok(ours.join() === 'true,true,true' && W.deliver.stashEntries(X).length === 0 && W.deliver.queuedEntries(X).length === 0 && (await (async () => { W.deliver.drainStash(X); return W.eng.reportsForTurn(X).text; })()) === '', 'the words that came back enter no stash and no report; the queue\'s record lets go once the groups file holds the mark');
  ok(W.charged() === 3 && W.returned() === 0, 'THE MONEY: the three units stay counted, none is given back');
  W.deliver.noteTurnEnded(X); W.deliver.noteTurnStarted(X); await turns();
  ok(W.frames.length === peerFrames && W.charged() === 3 && W.returned() === 0 && sent.every((s) => W.state(gid, s) === 'taken-back') && (await textsSeen(W, gid, X)).filter((t) => t.startsWith('[taken back by alpha')).length === 3, 'the running turn ends and the next one starts: nothing reaches xray, nothing is charged, the rows stay');
  W.close();
});
await leg('④ the pace gives nothing back', async () => {
  const scene = async (tag, first) => {
    const W = world('slot-' + tag, { be: 'antigravity' }), gid = await W.pair(); await W.turnOf(X);
    const wake = () => ({ wake: true, mayWake: W.eng.pacerFor(A) });
    let r = null;
    if (first) {
      const s = (await W.post(gid, A, 'the first wake', wake())).message; W.left.push('s1'); W.list(); W.deliver.settleRpcDelivery(X, { ok: true, mode: 'queued' }); await turns();
      W.onRemove = (id) => setImmediate(() => W.giveBack(id, W.frames[0].text)); r = statesOf(await W.eng.takeBack({ by: A, to: gid, ids: [s.vendorId] }));
    }
    const n = W.frames.length; await W.post(gid, A, 'the next one, at once', wake());
    const out = { r, went: W.frames.length - n, owed: W.owed(X).length }; W.close(); return out;
  };
  const kept = await scene('kept', true), free = await scene('free', false);
  ok(kept.r === 'xray:taken-back' && kept.went === 0 && kept.owed === 1 && free.went === 1 && free.owed === 0, 'wake, take back, wake: the second waits for the pace as if the first had been read — CONTROL (no first wake): it goes at once', { kept, free });
});
await leg('④ the groups file cannot be read when the words come back', async () => {
  const scene = async (tag, ge) => {
    const W = world('heldgroups-' + tag, { be: 'antigravity', ...(ge ? { GE: ge } : {}) }), gid = await W.pair(); await W.turnOf(X);
    const s = await W.queued(gid, A, 'taken back meanwhile', 'h1'), waits = [];
    const st = W.store, was = { heldOf: st.heldOf, whenRead: st.whenRead, update: st.groups.update };
    W.onRemove = (id) => { st.heldOf = () => ['groups.json']; st.whenRead = (n, fn) => { waits.push(fn); }; st.groups.update = async () => { throw new Error('held'); }; W.giveBack(id, W.frames[0].text); };
    await W.eng.takeBack({ by: A, to: gid }); await turns(6);
    const live = () => (G.deliveryOf(st.groups.live().groups[gid], s, { log: [s] }).find((x) => x.member === X) || {}).state;
    const during = live(); st.heldOf = was.heldOf; st.whenRead = was.whenRead; st.groups.update = was.update;
    for (const fn of waits.splice(0)) fn(); await st.groups.update(() => st.groups.unchanged); await turns();   // the mark's own write went through this door before: it has landed, and the queue's record has heard so
    const out = { during, after: live(), held: W.deliver.queuedEntries(X).length }; W.close(); return out;
  };
  const h = await scene('head'), hx = await scene('cut', red('src/server/groups-engine.js', 'if (groupsPaused() && store.whenRead) store.whenRead(GROUP_FAMILIES, mark); else mark();', 'mark();', 'the mark is tried once'));
  ok(h.during === 'queued' && h.after === 'taken-back' && h.held === 0, 'the frame is out while the groups file cannot be read: marked once it reads again', h);
  ok(hx.after === 'queued' && hx.held === 1, 'RED CONTROL (tried once): the page says «queued» until the next start, for a frame no queue holds', hx);
});
await leg('④ one winner, by order', async () => {
  const stop0 = [];
  const scene = async (tag, onRemove, ge) => {
    const W = world('order-' + tag, { be: 'codex', verbs: ['remove', 'steer'], ...(ge ? { GE: ge } : {}) });
    const gid = await W.pair(); await W.turnOf(X);
    const s = await W.queued(gid, A, 'which came first?', 'p1');
    W.onRemove = () => setImmediate(() => onRemove(W));
    const r = await W.eng.takeBack({ by: A, to: gid, ids: [s.vendorId] }); await turns(6);
    const out = { r: statesOf(r), state: W.state(gid, s), stash: W.deliver.stashEntries(X).length, charged: W.charged(), returned: W.returned(), held: W.deliver.queuedEntries(X).length, reads: (await textsSeen(W, gid, X)).includes('which came first?') };
    W.close(); return out;
  };
  const back = await scene('back', (W) => W.giveBack('p1', W.frames[0].text));
  ok(back.r === 'xray:taken-back' && back.state === 'taken-back' && back.reads === false && back.stash === 0 && back.charged === 1 && back.returned === 0 && back.held === 0, 'THE TAKE-BACK FIRST: handed back ⇒ taken back, one unit, no copy left', back);
  const ran = await scene('ran', (W) => W.startsFirst('p1'));
  ok(ran.r === 'xray:too-late/started' && ran.state === 'handed' && ran.reads === true && ran.stash === 0 && ran.charged === 1 && ran.held === 0, 'THE DELIVERY FIRST: its turn had begun ⇒ «too late — started», read, one unit', ran);
  const goneFirst = await scene('gone', (W) => { W.left = []; W.deliver.noteQueueOp(X, { op: 'remove', id: 'p1', ok: false, reason: 'gone' }); W.deliver.noteTurnEnded(X); W.list(); W.deliver.noteTurnStarted(X); });
  ok(goneFirst.r === 'xray:too-late/started' && goneFirst.state === 'handed' && goneFirst.reads === true && goneFirst.charged === 1, '…the same with the wrapper\'s «gone» heard before the turn\'s start', goneFirst);
  const stop = await scene('stop', (W) => { W.left = []; W.deliver.noteQueueOp(X, { op: 'remove', id: 'p1', ok: true, reason: 'stopped' }); stop0.push(W.deliver.noteHandedBack(X, W.frames[0].text, 'dropped by Stop before it was delivered')); W.list(); });
  ok(stop.r === 'xray:taken-back' && stop.stash === 0 && stop0.join() === 'true' && stop.charged === 1 && stop.returned === 0, 'a Stop drops the queue in between and says so BEFORE it hands the words back: they are swallowed, never stashed', { stop, stop0 });
});
await leg('④ whole or not at all', async () => {
  const scene = async (tag, second, who, ids, ge) => {
    const W = world('whole-' + tag, { be: 'antigravity', ...(ge ? { GE: ge } : {}) });
    const gid = await W.group('trio', A, [B, X]); await W.turnOf(X);
    const first = (await W.post(gid, A, 'a quiet word first')).message;
    const last = await W.queued(gid, second, 'and a wake', 'w1');
    W.onRemove = (id) => setImmediate(() => W.giveBack(id, W.frames[0].text));
    const r = await W.eng.takeBack({ by: who, to: gid, ids: ids({ first, last }) });
    const out = { r: (r.messages || []).map((m) => m.of.filter((x) => x.name === 'xray').map((x) => x.state + (x.why ? '/' + x.why : '')).join()).join(' | '), asked: W.removes.length, first: W.state(gid, first), last: W.state(gid, last) };
    W.close(); return out;
  };
  const both = await scene('own', A, A, (m) => [m.first.vendorId, m.last.vendorId]);
  ok(both.r === 'taken-back | taken-back' && both.asked === 1 && both.first === 'taken-back' && both.last === 'taken-back', 'a frame that holds two messages of the caller\'s, both named: ONE frame out, both taken back', both);
  const half = await scene('half', A, A, (m) => [m.last.vendorId]);
  ok(half.r === 'too-late/shares-frame' && half.asked === 0 && half.first === 'queued' && half.last === 'queued', 'one of the two named: the frame stays, by name', half);
  const others = await scene('others', B, A, (m) => [m.first.vendorId]), theirs = await scene('theirs', B, B, (m) => [m.last.vendorId]), person = await scene('person', G.OWNER, A, (m) => [m.first.vendorId]);
  ok([others, theirs, person].every((x) => x.r === 'too-late/shares-frame' && x.asked === 0 && x.first === 'queued' && x.last === 'queued'), 'a frame that holds another sender\'s message, or the person\'s, stays where it is — whoever of its senders asks', { others, theirs, person });
  const cut = await scene('cut', B, A, (m) => [m.first.vendorId], red('src/server/groups-engine.js', 'if (others && !others.length) { out.push(f); continue; }', '{ out.push(f); continue; }', 'a shared frame is pulled'));
  ok(cut.asked === 1 && cut.last === 'undeliverable', 'RED CONTROL (a shared frame pulled): alpha\'s take-back costs beta the wake it paid for', cut);
});
/** xray's own row of an answer about ONE message */
const forX = (r) => (r.messages || []).flatMap((m) => m.of).filter((x) => x.name === 'xray').map((x) => x.state + (x.why ? '/' + x.why : '') + (x.maybe ? '+maybe' : '')).join();
await leg('④ two wakes made at one time', async () => {
  // both frames are composed before either post has answered (a paired machine that answers late), so each holds alpha's words
  const scene = async (tag, play, { reversed = false, ge = null } = {}) => {
    const W = world('two-' + tag, { be: 'antigravity', engine: { wakeBehindMs: 0 }, ...(ge ? { GE: ge } : {}) }),   // (the first post takes longer than a second wake stands behind it)
      gid = await W.group('trio', A, [B, X]); await W.turnOf(X);
    const send = W.deliver.deliverToConversation, opens = [];
    W.deliver.deliverToConversation = async (...a) => { const r = await send(...a); await new Promise((go) => opens.push(go)); return r; };
    const pa = W.post(gid, A, '@xray from alpha'); await until(() => W.frames.length === 1 && opens.length === 1, 'alpha\'s frame is written, its answer is not here');
    const pb = W.post(gid, B, '@xray from beta'); await until(() => W.frames.length === 2 && opens.length === 2, 'beta\'s is written beside it');
    if (reversed) opens[1](); else opens[0]();
    const first = await (reversed ? pb : pa); if (reversed) opens[0](); else opens[1](); const last = await (reversed ? pa : pb);
    const a = (reversed ? last : first).message, b = (reversed ? first : last).message;
    for (const id of ['d1', 'd2']) { W.left.push(id); W.list(); W.deliver.settleRpcDelivery(X, { ok: true, mode: 'queued' }); await turns(); }
    W.onRemove = (id) => setImmediate(() => W.giveBack(id, W.frames[Number(id[1]) - 1].text));
    const take = async (by, m) => forX(await W.eng.takeBack({ by, to: gid, ids: [m.vendorId] }));
    const runs = async (id) => { W.deliver.noteTurnEnded(X); W.left = W.left.filter((x) => x !== id); W.list(); W.deliver.noteTurnStarted(X); await turns(6); };
    const out = { both: W.frames.map((f) => f.text.includes('from alpha')).join() }; await play({ W, a, b, take, runs, out }); out.asked = W.removes.join(); out.charged = W.charged(); out.returned = W.returned();
    W.close(); return out;
  };
  const asks = async ({ a, b, take, out }) => { out.alpha = await take(A, a); out.beta = await take(B, b); out.again = await take(A, a); };
  const h = await scene('head', asks);
  ok(h.both === 'true,true' && h.alpha === 'too-late/shares-frame' && h.beta === 'taken-back' && h.again === 'taken-back' && h.asked === 'd2,d1' && h.charged === 2 && h.returned === 0, 'alpha\'s words stand in both frames: too late while beta\'s holds them too, nothing asked out; beta takes its own frame back whole; then alpha\'s has one copy left and comes out — both units stay counted', h);
  const x = await scene('cut', asks, { ge: red('src/server/groups-engine.js', '{ since: r.since, held: way.from }', '{ since: r.since }', 'what the second frame holds is not kept') });
  ok(x.both === 'true,true' && x.alpha === 'taken-back' && x.asked.startsWith('d1'), 'RED CONTROL (where the second frame\'s words begin is not kept): alpha is told «taken back», and beta\'s frame hands alpha\'s words over', x);
  const ran = async ({ a, b, take, runs, out }) => { await runs('d1'); out.alpha = await take(A, a); out.beta = await take(B, b); };
  const r = await scene('ran', ran), v = await scene('reversed', ran, { reversed: true });
  ok(r.alpha === 'too-late/read' && r.beta === 'taken-back' && r.asked === 'd2', 'the first frame\'s turn runs: alpha\'s is read, though the second frame still holds it; beta\'s is still beta\'s to take back', r);
  const CARRIED = '      G.readBeside(m, Number.isFinite(run.held) ? run.held : run.from, Number(upTo));   // B-0ec4: read now, also what another frame holds\n';
  const vx = await scene('reversed-cut', ran, { reversed: true, ge: red('src/server/groups-engine.js', CARRIED, '', 'a turn that read a frame says nothing of the other') });
  ok(v.beta === 'too-late/shares-frame' && v.asked === '', '…and beta\'s frame, which answers for alpha\'s words, stays: whole or not at all, whatever is noted of them', v);
  ok(v.both === 'true,true' && v.alpha === 'too-late/read' && vx.alpha === 'too-late/shares-frame', 'the same with the answers the other way round, where beta\'s frame answers for alpha\'s words: read, by the frame that ran — RED CONTROL (that turn says nothing of it): the sender hears «shares a frame» for words xray has read', { v, vx });
  const backThenRan = async ({ W, a, take, runs, out }) => { W.giveBack('d1', W.frames[0].text); await turns(6); await runs('d2'); out.alpha = await take(A, a); };
  const br = await scene('back', backThenRan), bx = await scene('back-cut', backThenRan, { ge: red('src/server/groups-engine.js', CARRIED, '', 'a turn that read a frame says nothing of the other') });
  ok(br.alpha === 'too-late/read' && bx.alpha === 'taken-back', 'the first frame came back unread and the second one\'s turn ran: read — RED CONTROL (as above): «taken back, before xray read it», and xray had', { br, bx });
});
await leg('④ an answer on its way beside a queued frame', async () => {
  const scene = async (tag, { confirm = false, wait = false, ge = null } = {}) => {
    const W = world('beside-' + tag, { be: 'antigravity', ...(ge ? { GE: ge } : {}) }), gid = await W.pair(); await W.turnOf(X);
    const s = (await W.post(gid, A, 'in an answer and in a frame')).message, rep = W.eng.reportsForTurn(X);   // composed for a turn's own answer, which no turn has confirmed
    const n = (await W.post(gid, A, 'and one behind it')).message, w = await W.eng.wake(gid, X, n, 'mention');   // the wake of a newer message holds that answer's words too
    W.left.push('h1'); W.list(); W.deliver.settleRpcDelivery(X, { ok: true, mode: 'queued' }); await turns();
    W.onRemove = (id) => setImmediate(() => W.giveBack(id, W.frames[0].text));
    if (confirm) await W.eng.commitReports(X, rep.marks);
    if (wait) W.c.now += CLAIM_MS;
    const out = { both: w.queued === true && [rep.text, W.frames[0].text].every((t) => t.includes('in an answer and in a frame')), page: W.state(gid, s), r: forX(await W.eng.takeBack({ by: A, to: gid, ids: [s.vendorId, n.vendorId] })), asked: W.removes.length };
    W.close(); return out;
  };
  const open = await scene('open'), conf = await scene('confirmed', { confirm: true }), late = await scene('late', { wait: true });
  ok(open.both && open.page === 'queued' && open.r === 'too-late/on-its-way,too-late/shares-frame' && open.asked === 0, 'the queued frame moved the marker past a message the unconfirmed answer holds too: still on its way, the frame is not asked out', open);
  ok(conf.r === 'too-late/read,taken-back' && conf.asked === 1, '…its turn confirms that answer: read, though the page says «queued» for the frame that still holds it; the newer message comes out with that frame', conf);
  ok(late.r === 'taken-back+maybe,taken-back' && late.asked === 1, '…and nobody confirms it within its bound: the frame comes out, and the sender is told xray may have read it', late);
  const openX = await scene('open-cut', { ge: red('src/server/groups-engine.js', ' || G.frameMeets(m, x.from, x.upTo)', '', 'the marker ends every answer on its way') });
  const confX = await scene('confirmed-cut', { confirm: true, ge: red('src/server/groups-engine.js', '      G.readBeside(m, from, upTo);   // B-0ec4: read by this report, whatever frame still holds a copy\n', '', 'a confirmed answer says nothing of the frame') });
  ok(openX.r === 'taken-back,taken-back' && confX.r === 'taken-back,taken-back', 'RED CONTROLS (the marker ends the answer; the confirmed answer says nothing of the frame): both times «before xray read it», and the words had gone out', { openX, confX });
});
await leg('④ the index is full', async () => {
  const scene = async (tag, ge) => {
    const W = world('full-' + tag, { be: 'antigravity', ...(ge ? { GE: ge } : {}) }), gid = await W.group('trio', A, [B, X]); await W.turnOf(X);
    const one = (await W.post(gid, A, 'a quiet word first')).message, two = await W.queued(gid, A, 'and a wake', 'f1');
    W.onRemove = (id) => setImmediate(() => W.giveBack(id, W.frames[0].text));
    await W.store.groups.update((gr) => { const g = gr.groups[gid]; g.takenBack = Object.fromEntries([...Array.from({ length: G.TAKEN_MAX - 1 }, (_, i) => ['v-old-' + i, { by: A, of: {} }]), [one.vendorId, { by: A, of: {} }]]); });   // the first one is known to the index already, the second finds no room
    const r = await W.eng.takeBack({ by: A, to: gid, ids: [one.vendorId, two.vendorId] });
    const out = { r: r.messages.map((m) => forX({ messages: [m] })).join(' | '), asked: W.removes.length, two: W.state(gid, two) }; W.close(); return out;
  };
  const f = await scene('head'), fx = await scene('cut', red('src/server/groups-engine.js', "{ stay.add(d.member + '|' + id); Object.assign(row, { state: 'too-late', why: 'full' }); continue; }", "{ Object.assign(row, { state: 'too-late', why: 'full' }); continue; }", 'a message the index has no room for goes with its frame'));
  ok(f.r === 'too-late/shares-frame | too-late/full' && f.asked === 0 && f.two === 'queued', 'one frame, two messages, room for one: «full» by name, and the frame stays whole', f);
  ok(fx.asked === 1 && fx.two !== 'queued', 'RED CONTROL (it goes with its frame): the sender is told «too late» for a message xray will never read', fx);
});
await leg('④ what it cannot do', async () => {
  const W = world('cannot', { be: 'antigravity', verbs: [] });
  const gid = await W.pair(); await W.turnOf(X);
  const s = await W.queued(gid, A, 'an older agent holds me', 'n1');
  const r = await W.eng.takeBack({ by: A, to: gid });
  ok(statesOf(r) === 'xray:too-late/no-remove' && W.state(gid, s) === 'queued' && W.deliver.queuedEntries(X).length === 1 && !W.deliver.queuedEntries(X)[0].taken, 'an agent that serves no «remove»: refused by name, the frame waits on as if nobody had asked', statesOf(r));
  W.deliver.noteTurnEnded(X); W.left = []; W.list(); W.deliver.noteTurnStarted(X); await turns();
  ok(W.state(gid, s) === 'handed' && W.charged() === 1, '…and its turn reads it, one unit');
  const K = world('inbox'), gk = await K.pair(); await K.turnOf(X);
  const k = await K.post(gk, A, 'into the inbox', { wake: true });
  ok(statesOf(await K.eng.takeBack({ by: A, to: gk, ids: [k.message.vendorId] })) === 'xray:too-late/read' && K.posts.length === 1, 'a Claude inbox that took the post: read, too late');
  const U = world('unknown', { be: 'antigravity' }), gu = await U.pair(); await U.turnOf(X); const u = await U.queued(gu, A, 'nobody answers', 'u1');
  U.deliver.takeQueued = async () => ({ unknown: true });
  ok(statesOf(await U.eng.takeBack({ by: A, to: gu })) === 'xray:asked' && U.state(gu, u) === 'queued', 'asked and not answered yet: said as «asked», never as taken back');
  W.close(); K.close(); U.close();
});
await leg('④ a frame that came back to the stash', async () => {
  const scene = async (tag, dm) => {
    const W = world('stash-' + tag, { be: 'antigravity', ...(dm ? { DELIVER: dm } : {}) });
    const gid = await W.pair(); await W.turnOf(X);
    const s = await W.queued(gid, A, 'handed back by a Stop', 's1');
    W.left = []; W.list(); W.deliver.noteHandedBack(X, W.frames[0].text, 'dropped by Stop before it was delivered'); await turns();
    const were = `${W.state(gid, s)}:${W.deliver.stashEntries(X).length}`;
    const r = await W.eng.takeBack({ by: A, to: gid }); await turns();
    const left = W.deliver.stashEntries(X).length; W.deliver.drainStash(X); await turns();
    const out = { were, r: statesOf(r), left, state: W.state(gid, s), asked: W.removes.length, held: W.deliver.queuedEntries(X).length };
    W.close(); return out;
  };
  const r = await scene('head');
  ok(r.were === 'waiting:1' && r.r === 'xray:taken-back' && r.left === 0 && r.state === 'taken-back' && r.asked === 0 && r.held === 0, 'its words wait in the stash for the next turn: taken out of it, nothing asked of the wrapper', r);
  const x = await scene('cut', red('src/server/conversation-deliver.js', "      if (keep.length) stash[id] = keep; else delete stash[id];\n", "", 'the words stay in the stash'));
  ok(x.r === 'xray:taken-back' && x.left === 1, 'RED CONTROL (the words left in the stash): told taken back, and the next turn is handed them', x);
  const claimed = async (tag, dm) => {
    const W = world('claim-' + tag, { be: 'antigravity', ...(dm ? { DELIVER: dm } : {}) }), gid = await W.pair(); await W.turnOf(X);
    await W.queued(gid, A, 'told in an answer', 's1'); W.left = []; W.list(); W.deliver.noteHandedBack(X, W.frames[0].text, 'dropped by Stop before it was delivered'); await turns();
    const ask = async () => { const z = await W.eng.takeBack({ by: A, to: gid }); return statesOf(z) + (z.messages[0].of[0].maybe ? '+maybe' : ''); };
    const free = W.deliver.claimStash(X, W.deliver.stashEntries(X), 'carry'), during = await ask(); free(); const after = await ask(); await turns();
    const out = { during, after, left: W.deliver.stashEntries(X).length }; W.close(); return out;
  };
  const c = await claimed('head'), cx = await claimed('cut', red('src/server/conversation-deliver.js', "if (tag === 'carry' && e.ref) e.wentOut = true; ", '', 'an answer that left is forgotten'));
  ok(c.during === 'xray:too-late/on-its-way' && c.after === 'xray:taken-back+maybe' && c.left === 0, 'an answer holds its words: on its way; no turn confirmed that answer and they wait again: taken back, «may have been read»', c);
  ok(cx.after === 'xray:taken-back', 'RED CONTROL (that answer forgotten): the sender is told «before xray read it», and nobody knows', cx);
});

await leg('④ words that left and nobody confirmed', async () => {
  const PRESS = require(path.join(REPO, 'src/write-origin.js')).pressOf({ headers: { 'sec-fetch-site': 'same-origin' } });
  const SH = require(path.join(REPO, 'src/server/stash-handover.js')), AR = require(path.join(REPO, 'src/agent-routes.js')), JM = require(path.join(REPO, 'src/job-model.js'));
  const back = async (tag) => {   // a frame a Stop handed back: its words wait in the stash
    const W = world(tag, { be: 'antigravity' }), gid = await W.pair(); await W.turnOf(X);
    await W.queued(gid, A, 'told once already', 's1'); W.left = []; W.list(); W.deliver.noteHandedBack(X, W.frames[0].text, 'dropped by Stop before it was delivered'); await turns();
    if (W.deliver.stashEntries(X).length !== 1) throw new Error('NOT FORMED: its words wait in the stash'); return { W, gid };
  };
  const ask = async (W, gid) => forX(await W.eng.takeBack({ by: A, to: gid }));
  // the hub stops while an answer that told them is out
  const stopped = async (tag, dm = null) => {
    const { W, gid } = await back('went-stop-' + tag); W.deliver.claimStash(X, W.deliver.stashEntries(X), 'carry');
    if (await require(path.join(REPO, 'src/store-writer.js')).storeWriter().durable(path.join(W.dataDir, 'msg-queued.json')) !== true) throw new Error('NOT FORMED: the frame is not on disk'); W.close();   // its own file is written a while after
    const V = world('went-start-' + tag, { be: 'antigravity', dir: W.dataDir, shared: { now: W.c.now, timers: [] }, ...(dm ? { DELIVER: dm } : {}) }), r = await ask(V, gid), left = V.deliver.stashEntries(X).length; V.close(); return `${r}:${left}`;
  };
  const st = await stopped('head'), stX = await stopped('cut', red('src/server/conversation-deliver.js', 'delete e.ho; if (e.ref || wake) e.wentOut = true; }', 'delete e.ho; }', 'an answer of before the stop is forgotten'));
  ok(st === 'taken-back+maybe:0' && stX === 'taken-back:0', 'the hub stops while an answer that told the words is out: the next process takes them back as «may have been read» — RED CONTROL (that answer forgotten at the start): «before xray read it»', { st, stX });
  // a hand-over's post nobody answered
  const unsaid = async (tag, sh, answer) => {
    const { W, gid } = await back('went-post-' + tag);
    const view = sh.create({ activeSessions: W.sessions, getDeliver: () => W.deliver, getJobs: () => null, getGroups: () => W.eng, broadcastSessions: () => { }, renderMsgStash: AR.renderMsgStash, renderNotifStash: JM.renderNotifStash, debounceMs: 5, log: { log() { }, warn() { } }, now: () => W.c.now, dataDir: W.dataDir });
    W.deliver.deliverToConversation = async () => answer;
    const h = await view.handOver('w-xray', { pressed: PRESS }), out = `${h.code}:${await ask(W, gid)}`; W.close(); return out;
  };
  const NOWORD = { ok: false, unanswered: true, reason: 'no answer' }, un = await unsaid('head', SH, NOWORD), no = await unsaid('refused', SH, { ok: false, phase: 'connect', reason: 'nobody listens' });
  const unX = await unsaid('cut', red('src/server/stash-handover.js', "if (r && (r.unanswered || r.phase === 'write')) for (const e of shownStashed) if (e.ref || (e.about && e.about.wake === true && sentUnanswered(r))) e.wentOut = true;", '', 'a post with no answer is forgotten'), NOWORD);
  ok(un === 'unreachable:taken-back+maybe' && no === 'unreachable:taken-back' && unX === 'unreachable:taken-back', 'a hand-over\'s post that ended with no word may have landed: «may have been read»; one that never left did not — RED CONTROL (it says nothing of itself): the sender is told xray never read them', { un, no, unX });
});

/** queued-wakes alone, its file written at once; `pulls` = what it asked out */
function queueOf(tag, { mod = QW, dir = null, pull = () => true, durable = async () => true, takeStash = null, stashHas = null, wait = undefined, now = undefined, overCap = null } = {}) {   // `wait` 1 = a leg whose wrapper never answers; without it the hub's own bound, which no leg meets
  const d = dir || fs.mkdtempSync(path.join(ROOT, 'qw-' + tag + '-'));
  const out = { dir: d, pulls: [], notes: [], returned: [], taken: [], stashed: [] };
  out.q = mod.create({ dataDir: d, writer: { dirty: (f, o) => fs.writeFileSync(f, o.produce()), durable }, noteSpend: (r) => out.notes.push(r), releaseSpend: (r) => { if (r.reservation) out.returned.push(r.reservation); }, pull: (cid, item) => { out.pulls.push(item); return pull(item); }, waitingOverCap: overCap, takeStash, stashHas, takeWaitMs: wait, now, log: () => { } });
  out.q.onTaken((cid, e) => out.taken.push(e));
  out.stash = (pub, w) => out.stashed.push(w.text);
  /** a frame of the group wake up to `upTo`, waiting under `item` */
  out.hold = (upTo, text, items) => { const e = out.q.noteWritten('c1', { charged: { reason: 'peer-message' }, text, fromName: 'alpha', mark: { gid: 'g1', upTo }, holder: '7' }); out.q.answer(e.id, { mode: 'queued' }); out.q.noteQueue('c1', items.map((id) => ({ id })), '7', { fresh: true }); return e; };
  return out;
}
const mark = (upTo) => ({ gid: 'g1', upTo }), how = { by: A, at: T0, recs: [{ id: 'v1', at: 1 }] };
await leg('④ the record of a waiting frame', async () => {
  // the money, and the pull a settled frame is
  const money = async (mod) => { const Q = queueOf('money', { mod }); Q.hold(5, 'words', ['i1']); const p = Q.q.takeBack('c1', mark(5), how); await turns(); Q.q.noteHandedBack('c1', 'words', 'removed', Q.stash); return { r: await p, returned: Q.returned.length, stashed: Q.stashed.length, taken: Q.taken.length }; };
  const m = await money(QW), mx = await money(red('src/server/queued-wakes.js', "    if (live(e)) endUnit(e);\n    e.reserved = false;\n    e.state = 'restashed'; e.text = '';", "    if (live(e)) returnUnit(e);\n    e.reserved = false;\n    e.state = 'restashed'; e.text = '';", 'the unit of a pulled frame is given back'));
  ok(m.r.done === true && m.returned === 0 && m.stashed === 0 && m.taken === 1 && mx.returned === 1, 'a pulled frame\'s unit is ENDED AS COUNTED — RED CONTROL (given back): wake, take back, wake again passes any ceiling', { m, mx });
  // its turn starts while the mark is being written
  const early = async (mod) => { let land = null; const Q = queueOf('early', { mod, durable: () => new Promise((r) => { land = r; }) }); Q.hold(5, 'words', ['i1']); const p = Q.q.takeBack('c1', mark(5), how); await until(() => land, 'the mark is being written'); Q.q.noteTurnEnded('c1'); Q.q.noteQueue('c1', [], '7', { fresh: true }); Q.q.noteTurnStarted('c1'); land(true); return { r: await p, pulls: Q.pulls.length, taken: Q.taken.length }; };
  const e = await early(QW);
  ok(e.r.no === 'started' && e.pulls === 0 && e.taken === 0, 'its turn starts while the mark is on its way to the disk: too late, and the wrapper is asked nothing', e);
  const bad = queueOf('unwritten', { durable: async () => false }); bad.hold(5, 'words', ['i1']);
  const br = await bad.q.takeBack('c1', mark(5), how);
  ok(br.no === 'not-now' && bad.pulls.length === 0 && !bad.q.entriesFor('c1')[0].taken, 'a mark that did not reach the disk asks nothing', br);
  // two frames of the same words
  const twins = async (mod) => { const Q = queueOf('twins', { mod }); const a = Q.hold(5, 'same words', ['i1']); Q.hold(6, 'same words', ['i1', 'i2']); const p = Q.q.takeBack('c1', mark(6), how); await turns(); Q.q.noteHandedBack('c1', 'same words', 'removed', Q.stash); await turns(); return { left: Q.q.entriesFor('c1').filter((x) => !x.taken).map((x) => x.mark.upTo).join(), first: a.mark.upTo, stashed: Q.stashed.length }; };
  const t = await twins(QW), tx = await twins(red('src/server/queued-wakes.js', 'const e = same.find(takeAsked) || same[0];', 'const e = same[0];', 'the oldest of two equal frames ends'));
  ok(t.left === '5' && t.stashed === 0 && tx.stashed === 1, 'two frames of the same words, the newer one asked back: that one ends, the older one waits on — RED CONTROL (the oldest taken for it): the one still wanted is handed to the stash', { t, tx });
  // the words after the answer
  const late = async (mod) => { const Q = queueOf('late', { mod }); Q.hold(5, 'words', ['i1']); const p = Q.q.takeBack('c1', mark(5), how); await turns(); Q.q.noteQueueOp('c1', { op: 'remove', id: 'i1', ok: true }); return { r: await p, ours: Q.q.noteHandedBack('c1', 'words', 'dropped by Stop', Q.stash), again: Q.q.noteHandedBack('c1', 'words', 'x', Q.stash) }; };
  const l = await late(QW), lx = await late(red('src/server/queued-wakes.js', '    if (!words && live(e)) unheard =', '    if (false) unheard =', 'words that come after the answer are nobody\'s'));
  ok(l.r.done === true && l.ours === true && l.again === false && lx.ours === false, 'words that come after «removed» are its own, once — RED CONTROL: nobody\'s, and the caller stashes them for the next turn', { l, lx });
  // no answer in time
  const n = queueOf('noanswer', { wait: 1 }); n.hold(5, 'words', ['i1']);
  const nr = await n.q.takeBack('c1', mark(5), how); n.q.noteHandedBack('c1', 'words', 'removed', n.stash);
  ok(nr.unknown === true && n.taken.length === 1 && n.stashed.length === 0, 'no answer in time ⇒ «asked, not known yet»; it settles when the answer comes', nr);
  // the ask is lost on its way: the wrapper lists the item on, later than the ask
  const lost = async (mod) => {
    const clk = { t: T0 }, Q = queueOf('lostask', { mod, wait: 1, now: () => clk.t }); Q.hold(5, 'words', ['i1']);
    const list = () => { Q.q.noteQueue('c1', [{ id: 'i1' }], '7', { fresh: true }); return Q.pulls.length; };
    const r = await Q.q.takeBack('c1', mark(5), how), soon = list(); clk.t += QW.PULL_RETRY_MS; const later = list(), once = list();
    Q.q.noteHandedBack('c1', 'words', 'removed', Q.stash); return { r: !!r.unknown, soon, later, once, taken: Q.taken.length, stashed: Q.stashed.length };
  };
  const la = await lost(QW), lax = await lost(red('src/server/queued-wakes.js', "    if (askBack(e) === 'no-remove') untake(e, 'no-remove');\n", '', 'a lost ask is not asked again'));
  ok(la.r && la.soon === 1 && la.later === 2 && la.once === 2 && la.taken === 1 && la.stashed === 0, 'an ask nobody answered, the item still listed a minute later: asked out once more, and it comes', la);
  ok(lax.later === 1, 'RED CONTROL (asked once): «asked, no answer yet» until the frame runs', lax);
  const old = { pulls: true }, od = queueOf('older', { wait: 1, now: () => old.t || T0, pull: () => old.pulls }); od.hold(5, 'words', ['i1']); await od.q.takeBack('c1', mark(5), how);
  old.pulls = 'no-remove'; old.t = T0 + QW.PULL_RETRY_MS; od.q.noteQueue('c1', [{ id: 'i1' }], '7', { fresh: true });
  ok(od.taken.length === 0 && !od.q.entriesFor('c1')[0].taken, 'asked again of a wrapper that serves no «remove»: the ask ends, the frame waits on as if nobody had asked');
  const j = queueOf('jump'); const je = j.q.noteWritten('c1', { text: 'x', mark: mark(5), holder: '7', jump: { level: 'stop', sender: 'alpha' } }); j.q.answer(je.id, { mode: 'queued' }); j.q.noteQueue('c1', [{ id: 'i1' }], '7', { fresh: true });
  const pend = queueOf('pending'); pend.q.noteWritten('c1', { text: 'x', mark: mark(5), holder: '7' });
  ok((await j.q.takeBack('c1', mark(5), how)).no === 'jump' && (await pend.q.takeBack('c1', mark(5), how)).no === 'on-its-way' && (await pend.q.takeBack('c1', mark(9), how)).no === 'not-known', 'a jump, a frame the wrapper has not answered yet, a frame nobody holds: each by its name');
  const cl = queueOf('claimed', { takeStash: () => 'claimed' }); cl.hold(5, 'words', ['i1']); cl.q.noteHandedBack('c1', 'words', 'stop', cl.stash);
  const un = queueOf('held', { takeStash: () => 'held' }); un.hold(5, 'words', ['i1']); un.q.noteHandedBack('c1', 'words', 'stop', un.stash);
  ok((await cl.q.takeBack('c1', mark(5), how)).no === 'on-its-way' && (await un.q.takeBack('c1', mark(5), how)).no === 'not-now', 'a hand-over holds its words right now ⇒ on its way; the stash cannot be read ⇒ not now');
});
await leg('④ asked back, and the frame ends another way', async () => {
  const DAY8 = QW.LIVE_MAX_AGE_MS + 1000;
  /** asked out and not answered; then `end` happens to it; then its process's queue is seen again with the item, and its words come */
  const scene = async (mod, end, { late = true, wait = undefined } = {}) => {   // `wait` 1: where this end tells the sender nothing
    const clk = { t: T0 }, Q = queueOf('ends', { mod, wait, now: () => clk.t }); const e = Q.hold(5, 'words', ['i1']);
    const p = Q.q.takeBack('c1', mark(5), how); let r = null; p.then((x) => { r = x; });
    await until(() => Q.pulls.length === 1, 'the frame is asked out'); end(Q, e, clk); await p;
    const words = Q.stashed.length;
    if (late) { Q.q.noteQueue('c1', [{ id: 'i1' }], '7', { fresh: true }); if (!Q.q.noteHandedBack('c1', 'words', 'removed', Q.stash)) Q.stashed.push('nobody\'s'); }
    return { r: r.done ? (r.maybe ? 'maybe' : 'taken') : r.no || 'unknown', stashed: words, later: Q.stashed.length - words, returned: Q.returned.length, taken: Q.taken.map((x) => (x.taken.maybe ? 'maybe' : 'sure')).join() };
  };
  const is = (x, r, taken) => x.r === r && x.taken === taken && x.stashed === 0 && x.later === 0 && x.returned === 0;
  // another process holds the conversation now, or none: the old one's last list still held the item
  const newOne = (Q) => { Q.q.noteHolder('c1', '8', Q.stash); }, noOne = (Q) => { Q.q.handBackGone('c1', Q.stash); };
  const holder = await scene(QW, newOne, { late: false }), gone = await scene(QW, noOne, { late: false });
  const holderX = await scene(red('src/server/queued-wakes.js', 'if (knownNotRun(e) && takeAsked(e)) { settleTaken(e); continue; }   // B-0ec4: it never ran, and its words go nowhere', '', 'the new process hands them on'), newOne, { late: false, wait: 1 }), goneX = await scene(red('src/server/queued-wakes.js', 'if (knownNotRun(e) && takeAsked(e)) { settleTaken(e); continue; }   // B-0ec4\n', '\n', 'a process that ended hands them on'), noOne, { late: false, wait: 1 });
  ok([holder, gone].every((x) => is(x, 'taken', 'sure')) && [holderX, goneX].every((x) => x.stashed === 1 && x.returned === 1), 'its process is replaced, or gone, before it answered, and its last list held the item: it never ran ⇒ taken back, its words nowhere, its unit counted — RED CONTROLS (either road hands them on): the words go to the next turn and the unit comes back', { holder, gone, holderX, goneX });
  // …a turn started since that list: whether it ran is not known
  const unsure = (Q) => { Q.q.noteTurnStarted('c1'); Q.q.handBackGone('c1', Q.stash); }, unknown = await scene(QW, unsure), unknownX = await scene(red('src/server/queued-wakes.js', 'if (takeAsked(e)) { settleTaken(e, { maybe: true }); giveUp(', 'if (false) { settleTaken(e, { maybe: true }); giveUp(', 'a marked repeat is stashed'), unsure, { wait: 1 });
  ok(is(unknown, 'maybe', 'maybe') && unknownX.stashed === 1, '…a turn had started since: taken back as «may have been read», and words that come out of that queue later go nowhere — RED CONTROL (the marked repeat): the next turn is handed words their sender took back', { unknown, unknownX });
  // …its conversation is archived; its entry ages out: the record leaves, and what comes later is still nobody's
  const drop = (Q) => { Q.q.noteTurnStarted('c1'); Q.q.dropConversation('c1', 'archived'); }, age = (Q, e, clk) => { clk.t += DAY8; Q.q.noteTurnStarted('c9'); };
  const dropped = await scene(QW, drop), aged = await scene(QW, age, { wait: 1 });
  const droppedX = await scene(red('src/server/queued-wakes.js', "giveUp(e, `its conversation was ${why}`, { stashed: takeAsked(e) });", 'giveUp(e, `its conversation was ${why}`, {});', 'a dropped conversation forgets the take-back'), drop), agedX = await scene(red('src/server/queued-wakes.js', "giveUp(e, 'aged out (7 days)', { stashed: takeAsked(e) });", "giveUp(e, 'aged out (7 days)', {});", 'an aged entry forgets the take-back'), age, { wait: 1 });
  ok(dropped.r === 'not-known' && dropped.stashed === 0 && dropped.later === 0 && aged.r === 'unknown' && aged.stashed === 0 && aged.later === 0 && droppedX.later === 1 && agedX.later === 1, 'its conversation is archived, or seven days pass: its words come out of that queue after all and go nowhere — RED CONTROLS (the take-back leaves with the entry): each time they reach the next turn', { dropped, aged, droppedX, agedX });
  const mute = await scene(red('src/server/queued-wakes.js', "      if (takeAsked(e)) tellTake(e, { no: 'not-known' });   // B-0ec4\n", '', 'a dropped conversation tells nobody'), drop, { wait: 1 });
  ok(mute.r === 'unknown', 'RED CONTROL (the drop tells nobody): the sender is told «asked, no answer yet» for a frame no record holds', mute);
  // …the stash lets its words go (its bound) while the mark of the take-back is being written
  const evicted = async (mod) => {
    let land = null; const Q = queueOf('evicted', { mod, takeStash: () => 'taken', durable: () => new Promise((r) => { land = r; }) }), e = Q.hold(5, 'words', ['i1']); Q.q.noteHandedBack('c1', 'words', 'stop', Q.stash);
    const p = Q.q.takeBack('c1', mark(5), how); await until(() => land, 'the mark is being written'); Q.q.noteStashEvicted('c1', [QW.REF + e.id]); land(true); const r = await p; return { r: r.no || 'taken', taken: Q.taken.length };
  };
  const ev = await evicted(QW), evX = await evicted(red('src/server/queued-wakes.js', "if (takeAsked(e)) tellTake(e, { no: 'not-known' }); remove(e); persist(); emit('dropped', e, { why: 'evicted' });", "remove(e); persist(); emit('dropped', e, { why: 'evicted' });", 'an eviction tells nobody'));
  ok(ev.r === 'not-known' && ev.taken === 0 && evX.r === 'taken', 'the stash dropped its words meanwhile, and the page says «not delivered»: the sender hears that it is not known any more — RED CONTROL (told nothing): «taken back» for a frame that had left', { ev, evX });
  // …a cap is lowered below what waits: one asked out already is not asked for the cap too
  const capped = async (mod) => { const over = [], Q = queueOf('cap', { mod, wait: 1, overCap: () => over }), e = Q.hold(5, 'words', ['i1']); await Q.q.takeBack('c1', mark(5), how); over.push(e.id); Q.q.rejudge({ fresh: true }); const pulls = Q.pulls.length; Q.q.noteHandedBack('c1', 'words', 'removed', Q.stash); return { pulls, stashed: Q.stashed.length, taken: Q.taken.length }; };
  const cp = await capped(QW), cpX = await capped(red('src/server/queued-wakes.js', 'if (!live(e) || !e.reserved || takeAsked(e) || !(all', 'if (!live(e) || !e.reserved || !(all', 'the cap asks it out again'));
  ok(cp.pulls === 1 && cp.stashed === 0 && cp.taken === 1 && cpX.pulls === 2, 'a cap lowered below what waits: a frame its sender asked back is out already, and is not asked again for the cap — RED CONTROL (it is): two asks for one frame', { cp, cpX });
});
await leg('④ a restart in between', async () => {
  const before = async (tag) => { const Q = queueOf('boot-' + tag, { wait: 1 }); Q.hold(5, 'words', ['i1']); await Q.q.takeBack('c1', mark(5), how); return Q; };   // asked, no answer: this process ends here
  const a = await before('listed'), a2 = queueOf('x', { dir: a.dir });
  a2.q.noteQueue('c1', [{ id: 'i1' }], '7', { fresh: true }); const asked = a2.pulls.join();
  a2.q.noteQueue('c1', [{ id: 'i1' }], '7', { fresh: true });
  a2.q.noteHandedBack('c1', 'words', 'removed', a2.stash);
  ok(asked === 'i1' && a2.pulls.length === 1 && a2.taken.length === 1 && !a2.taken[0].taken.maybe && a2.stashed.length === 0 && a2.taken[0].taken.by === A && a2.taken[0].taken.recs[0].id === 'v1', 'the next process finds it still in that queue: asked out once more, its words swallowed, the take-back said with who, when and which records', { asked, taken: a2.taken });
  const b = await before('gone'), b2 = queueOf('x', { dir: b.dir });
  b2.q.noteQueue('c1', [], '7', { fresh: true });
  ok(b2.taken.length === 1 && b2.taken[0].taken.maybe === true && b2.stashed.length === 0, 'it left that queue while no hub listened: which came first is not known ⇒ taken back, and marked «may have been read»', b2.taken);
  const c = queueOf('landed'); c.hold(5, 'words', ['i1']); const p = c.q.takeBack('c1', mark(5), how); await turns(); c.q.noteHandedBack('c1', 'words', 'removed', c.stash); await p;
  const c2 = queueOf('x', { dir: c.dir }), said = c2.taken.length; c2.q.takenLanded(c2.taken[0].id);
  const c3 = queueOf('x', { dir: c.dir });
  // the words waited in the stash, a file of its own: a kill may keep its copy from before the take-out
  const kept = async (mod, answer) => {
    const d1 = queueOf('kept', { takeStash: () => 'taken' }); d1.hold(5, 'words', ['i1']); d1.q.noteHandedBack('c1', 'words', 'stop', d1.stash); await d1.q.takeBack('c1', mark(5), how);
    const asks = [], d2 = queueOf('x', { mod, dir: d1.dir, takeStash: (cid, ref) => { asks.push(ref); return answer; } }), said = d2.taken.length; d2.q.takenLanded(d2.taken[0].id);
    return `${said},${asks.length > 0},${queueOf('x', { dir: d1.dir }).taken.length}`;
  };
  const k1 = await kept(QW, 'taken'), k2 = await kept(QW, 'held'), kx = await kept(red('src/server/queued-wakes.js', 'const leftStash = (e) => { try {', 'const leftStash = (e) => { return true; try {', 'the stash is not asked again'), 'held');
  ok(k1 === '1,true,0' && k2 === '1,true,1' && kx === '1,false,0', 'its words are taken out of the stash once more at that start; a stash that cannot be read keeps the entry for the next one — RED CONTROL (not asked again): the copy a kill left is handed to the next turn', { k1, k2, kx });
  // the record itself could not be read at that start
  const unread = async (mod) => {
    const clk = { t: T0 }, now = () => clk.t, d1 = queueOf('unread', { now }); d1.hold(5, 'words', ['i1']); const q = d1.q.takeBack('c1', mark(5), how); await turns(); d1.q.noteHandedBack('c1', 'words', 'removed', d1.stash); await q;
    const f = path.join(d1.dir, QW.FILE), good = fs.readFileSync(f, 'utf8'); fs.writeFileSync(f, '{torn');
    const d2 = queueOf('x', { mod, dir: d1.dir, now }), first = d2.taken.length; fs.writeFileSync(f, good); clk.t += QW.UNREAD_RECHECK_MS; d2.hold(9, 'another frame', ['i9']);
    return { first, then: d2.taken.map((x) => x.mark.upTo).join() };
  };
  const ur = await unread(QW), urx = await unread(red('src/server/queued-wakes.js', "    takenAtLoad();   // B-0ec4: what the file held", '    // B-0ec4: what the file held', 'what the file held waits'));
  ok(ur.first === 0 && ur.then === '5' && urx.then === '', 'a start that could not read the record: the take-back in it is said as soon as it reads again — RED CONTROL (not then): only at the next start', { ur, urx });
  ok(said === 1 && c3.taken.length === 0 && c3.q.entriesFor('c1').length === 0, 'settled, and the hub stops before the groups file holds it: said again at the next start; once it is held, no more');
});
await leg('④ the wrappers\' answers reach the record', async () => {
  const REC = { codex: { type: 'event_msg', payload: { type: 'queue_op_result', op: 'remove', id: 'i1', ok: false, reason: 'gone', msg_id: '' } }, acp: { type: 'acp', kind: 'queue_op_result', op: 'remove', id: 'i1', ok: false, reason: 'gone', msg_id: '' } };
  const feedOf = (mod, kind) => {
    const heard = [], noop = () => { };
    const S = { buffer: '', backendSessionId: 'c1' }; let feed = null;
    mod.create({ engine: { noteTurnEnd: noop }, noteHarnessModels: noop, deliverRef: { noteQueueOp: (cid, r) => heard.push(`${cid}:${r.op}:${r.id}:${r.ok}:${r.reason}`) }, permissionRulesRef: null })
      .attach(S, 'w1', { onData: (cb) => { feed = cb; } }, { feedLive: noop, broadcastToSession: noop, broadcastActiveSessions: noop, readSessionMeta: () => null, writeSessionMeta: noop, updateSessionTodos: noop });
    feed(JSON.stringify(REC[kind]) + '\n'); return heard.join();
  };
  for (const [kind, rel, from] of [['codex', 'src/server/stdout/codex-events.js', "else if (evType === 'queue_op_result') {"], ['acp', 'src/server/stdout/acp-events.js', "} else if (msg.kind === 'queue_op_result') {"]]) {
    const heard = feedOf(require(path.join(REPO, rel)), kind), cut = feedOf(red(rel, from, from.replace('queue_op_result', 'no_such_record'), 'its answer is not read'), kind);
    ok(heard === 'c1:remove:i1:false:gone' && cut === '', `${kind}: the wrapper's answer to «remove» reaches the ladder by its conversation — RED CONTROL (its branch cut): nobody hears it`, { heard, cut });
  }
});

report();
