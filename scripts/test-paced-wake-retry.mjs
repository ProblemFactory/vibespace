#!/usr/bin/env node
// lane paced-wake-retry (2026-11-07, the owner: «目前 wake 的消息如果被节流排队了，节流时间到了会自动发出吗？… 那这样会不会导致我需要做
// 自动化任务从此卡住了？»): A WAKE THE PACE REFUSED IS A WAKE OWED, sent when the window ends, once; a stall is said.
//
//   §1 THE PURE RULES — paceVerdict answers the wait (the 30-s floor, the per-minute slot, the later of the two, exact to
//      the millisecond), the words say «paced — sent in N s», dispatchVerdict parks, dispatchRecord tells the truth.
//   §2 LAW 1 — the REAL groups engine + the REAL store + the REAL ladder and park over a stub inbox and a manual clock: an
//      idle target is woken once at the window's end; a target that turned first ⇒ the retry cancelled, no second post;
//      two paced wakes ⇒ ONE frame, one wake (same group, two senders, two groups); the per-minute slot; a retry the pace
//      refuses again ⇒ re-scheduled by the new wait; ONE authorization held across a transient miss; a spend refusal
//      falls, named; a remote target goes down the ladder; a restart keeps the debt and never the words.
//   §3 LAW 2 — the sender's words, the answer's door, the frame's heading, the normal peer card.
//   §4 LAW 3 — every retry refused ⇒ the fall is SAID (reason paced-out, the sender's free notice, the journal, the audit).
//   §5 LAW 4 — the transient park, the listing doors, the caller census.
//   §6 controls — a patched copy per rule is red.
//   §7–§11 (rounds 2–6: the acceptance's defects and the findings of the four acceptances after it) MOVED word for word to
//      scripts/test-paced-wake-retry-acceptance.mjs over the ONE world scripts/lib/paced-wake-world.mjs (主开发 r11063 / r11130:
//      the row past nine seconds split).
//   §12–§15 (rounds 7–10: each law in ONE function and its censuses, «reaches», the per-sender reading, the senders' coverage)
//      MOVED VERBATIM to scripts/test-paced-wake-retry-rounds.mjs, and §B-f276 1a (the held-wake legs, lane bl-windows) to
//      scripts/test-paced-wake-retry-held.mjs (the coordinator's r2569: each file 9 s or less alone).
// No real CLI, no real vendor, no hub: a stub post over a manual clock. Never bills.
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import './scratch.mjs';   // §113's order (主开发 r1845): the first import after node's own
import './lib/ledger-asked.mjs';   // B-574d (r16329): a start books no turn ahead — the guards of this suite were asked once already
import { mutantCopies } from './mutant-copy.mjs';
import { spellLanding, spellWatch, unformedTail } from './lib/park-landing.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { require, REPO, pass, fail, ok, editAnchor, sleep, G, DELIVER0, AR, ROOT, T0, A, B, C, D, E, F, H, I, J, K, NAMES, rig, leg,
  longInstruction, twoLongReports, receiptMidPost, restRidesTheTurn, twinLeg, refusing } from './lib/paced-wake-world.mjs';   // 主开发 r11130: the ONE world of the two suites
const M = require(path.join(REPO, 'src/dispatch-model.js'));
const GE0 = require(path.join(REPO, 'src/server/groups-engine.js'));
const WD = require(path.join(REPO, 'src/server/worker-dispatch.js'));
const PM = require(path.join(REPO, 'src/peer-messaging.js'));
const SPEND_GUARD = require(path.join(REPO, 'src/server/spend-guard.js'));
const { UserTodoManager } = require(path.join(REPO, 'src/user-todos.js'));
const { createChannelStore } = require(path.join(REPO, 'src/channel-store.js'));

// ── §1 THE PURE RULES ──────────────────────────────────────────────────────────────────────────────────────────────────
console.log('\n§1 the pure rules: the pace answers the wait');
await leg(1, async () => {
  const at = T0;
  const pair = G.paceGrant(G.emptyPace(), { sender: 's', member: 'm', at: at - 5000 }).state;
  const v = G.paceVerdict(pair, { sender: 's', member: 'm', at });
  ok(v.ok === false && v.why === 'pair' && v.retryInMs === 25000, '(a) the 30-s floor: 5 s after a wake the verdict answers 25 000 ms', v);
  ok(gateOf(/^paced — sent in 25 s/.test(v.reason)) && !/next turn/.test(v.reason), '(a) …and its words say «paced — sent in N s», never «next turn»', v.reason);
  ok(G.paceVerdict(pair, { sender: 's', member: 'm', at: at + v.retryInMs - 1 }).ok === false && G.paceVerdict(pair, { sender: 's', member: 'm', at: at + v.retryInMs }).ok === true, '(a) …exact: refused 1 ms before the instant it names, granted at it');
  let full = G.emptyPace();
  for (let i = 0; i < G.SENDER_WAKES; i++) full = G.paceGrant(full, { sender: 's', member: 'm' + i, at: at - 40000 + i * 100 }).state;
  const s = G.paceVerdict(full, { sender: 's', member: 'other', at });
  ok(s.ok === false && s.why === 'sender' && s.retryInMs === 20000, '(b) the per-minute slot: the oldest of 8 stamps 40 s ago ⇒ 20 000 ms', s);
  ok(gateOf(/^paced — sent in 20 s/.test(s.reason)) && verdictOf(/per sender per minute/.test(s.reason)), '(b) …the rule is named');
  ok(G.paceVerdict(full, { sender: 's', member: 'other', at: at + s.retryInMs }).ok === true, '(b) …granted at that instant');
  const both = G.paceVerdict(full, { sender: 's', member: 'm7', at: at - 40000 + 700 + 1000 });
  ok(both.ok === false && both.retryInMs === Math.max(29000, 60000 - 1700), '(c) both rules bind: the LATER of the two', both);
  ok(G.pacedWords(1) === 'paced — sent in 1 s' && G.pacedWords(25000) === 'paced — sent in 25 s' && G.pacedWords(25001) === 'paced — sent in 26 s', '(d) N rounds up, ≥ 1');
  ok(verdictOf(/next turn instead$/.test(G.unparkedReason('rate floor: x'))), '(d) the next-turn sentence survives ONLY for a wake nothing parked');
  ok(G.awaitState({ raw: { await: { until: at + 1 } } }, { heldAt: at, held: 'paced' }, at).paced === true && !G.awaitState({ raw: { await: { until: at + 1 } } }, { heldAt: at, held: 'rate-floor' }, at).paced, '(e) an awaited reply the pace holds reads «paced», a wake cap still reads «held»');
  const kept = G.awaitState({ raw: { await: { until: at + 1 } } }, { heldAt: at, held: 'asked' }, at); ok(kept.asked === true && !kept.paced && !kept.fell, '(e) one kept till it is known which conversation the asker\'s terminal runs says that, and no pace', kept);
  const line = G.awaitState({ raw: { await: { until: at + 1 } } }, { heldAt: at, held: 'account' }, at); ok(line.account === true && !line.paced && !line.asked && !line.fell, '(e) one kept till a turn nobody typed can start on the asker\'s account says that, and no pace (B-54e3 c3a)', line);

  const vd = (over) => M.dispatchVerdict({ callerKind: 'session', senderReach: 'messageable', targetKind: 'chat', targetState: 'idle', compactFirst: true, compactObserved: true, sharedGroup: true, ...over });
  const p = vd({ pacer: { reason: 'paced — sent in 25 s (rate floor)', retryInMs: 25000 } });
  ok(gateOf(p.ok) && p.steps.join() === 'park' && p.compact === 'skipped' && p.skip === 'paced' && p.retryInMs === 25000, '(f) the verdict: paced ⇒ PARK with retryInMs, no compaction', p);
  ok(gateOf(/sent in 25 s/.test(p.why)) && gateOf(/not compacted/.test(p.why)) && !/next turn/.test(p.why), '(f) …its words never say «rides the next turn»', p.why);
  ok(vd({ pacer: { reason: 'no pacer' } }).steps.join() === 'stash' && vd({ spend: { why: 'hour-cap', detail: 'hour cap' } }).steps.join() === 'stash', '(f) a refusal naming no wait, and the SPEND gate, still stash (the budget is the owner\'s dial)');
  const rec = M.dispatchRecord({ target: { cid: 'c', name: 'w' }, verdict: p, wake: { woke: false, reason: 'paced — sent in 25 s', paced: { retryInMs: 25000, retryAt: at + 25000 } } });
  ok(rec.wake.delivered === 'paced' && rec.wake.billed === false && rec.wake.retryInMs === 25000 && rec.wake.retryAt === at + 25000, '(g) the record: delivered «paced», not billed, when it goes', rec.wake);
  ok(verdictOf(/wake=paced/.test(M.journalLine({ from: 'f', record: rec }))), '(g) …and the journal line says so');
  // B-54e3 c3a (M4): kept for its account's turn, no window: no instant is named
  const li = M.dispatchRecord({ target: { cid: 'c', name: 'w' }, verdict: p, wake: { woke: false, reason: G.liftReason('picture-next'), paced: { retryInMs: undefined, retryAt: undefined, waitsLift: true } } });
  ok(li.wake.delivered === 'paced' && li.wake.billed === false && !('retryInMs' in li.wake) && !('retryAt' in li.wake), '(g) a wake kept for the turn before it on its account: «paced», not billed, no instant said', li.wake);
  const un = M.dispatchRecord({ target: { cid: 'c', name: 'w' }, verdict: p, wake: { woke: false, reason: 'rate floor — it reaches them on their next turn instead' } });
  ok(un.wake.delivered === 'next-turn' && !/sent in/.test(un.why), '(g) a verdict nothing parked never claims «sent in N s»', un);
});

// ── §2 LAW 1 ───────────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('\n§2 law 1: a paced wake is parked, sent when the window ends, once');
await leg(100, async () => { // THE OWNER'S RULE, pinned directly: a stub target that stays IDLE and never turns on its own, over a REAL inbox socket
  const sock = path.join(ROOT, 'stub-inbox.sock');
  const frames = [];
  const server = net.createServer((conn) => { let buf = ''; conn.on('data', (d) => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const f = JSON.parse(buf.slice(0, i)); buf = buf.slice(i + 1); if (f.type === 'user') frames.push(f.message.content); } }); });
  await new Promise((r) => server.listen(sock, r));
  const R = rig('idle', { peerOf: (cid) => ({ name: cid, socketPath: sock, key: 'k'.repeat(64) }), post: (peer, text) => PM.postToPeer(peer, text, { timeoutMs: 2000 }) });
  const g = await R.group('lane', A, [B]);
  await R.at(100);
  const r1 = await R.say(g, A, '@beta first');
  ok(r1.woke.length === 1 && frames.length === 1, 'THE RULE: the first wake opens a turn (the control)', frames.length);
  await R.at(5100);
  const r2 = await R.say(g, A, '@beta the chain goes on');
  ok(r2.refused[0].parked === true && verdictOf(/^paced — sent in 25 s/.test(r2.refused[0].reason)), 'THE RULE: the caller who asked for a wake is told «sent in N s»', r2.refused[0].reason);
  await R.at(30099);
  ok(frames.length === 1, 'THE RULE: …nothing before the window ends');
  const a0 = R.auths.length;
  await R.at(30100);
  ok(frames.length === 2 && verdictOf(/the chain goes on/.test(frames[1])), 'THE RULE: the idle target that never turned IS WOKEN — one frame on its real inbox = one turn opened', frames);
  ok(R.auths.length === a0 + 1 && R.notes.length === 2 && R.notes[1].hold === 'h' + R.auths.length && R.releases.length === 0, 'THE RULE: …one billed-wake authorization, converted (its own hold, nothing given back)', { auths: R.auths.length - a0, note: R.notes[1] && R.notes[1].hold, rel: R.releases });
  await R.at(2 * 3600_000);
  ok(frames.length === 2 && R.notes.length === 2 && R.owed(B).length === 0, 'THE RULE: …exactly once, however long it stays idle', frames.length);
  R.close();
  await new Promise((r) => server.close(r));
});
await leg(2, async () => { // (a) the owner's question
  const R = rig('a');
  const g = await R.group('lane', A, [B]);
  await R.at(100);
  const r1 = await R.say(g, A, '@beta first');
  ok(r1.woke.length === 1 && R.posts.length === 1, '(a) the first @ wakes (the control)');
  await R.at(5100);
  const r2 = await R.say(g, A, '@beta second, the chain goes on');
  const ref = r2.refused[0];
  ok(r2.woke.length === 0 && gateOf(ref) && ref.refused === 'rate-floor' && ref.parked === true && ref.retryInMs === 25000 && ref.retryAt === T0 + 30100, '(a) 5 s later: not woken, PARKED, the wait answered', r2.refused);
  const owed = R.owed(B);
  ok(owed.length === 1 && owed[0].held.why === 'paced' && owed[0].nextAt === T0 + 30100 && owed[0].producer === 'groups', '(a) …one entry in the park, held.why = paced, due at the window\'s end', owed);
  await R.at(30099);
  ok(R.posts.length === 1, '(a) 1 ms before the window ends: nothing posted');
  const auths0 = R.auths.length;
  await R.at(30100);
  ok(R.posts.length === 2 && R.posts[1].cid === B && verdictOf(/second, the chain goes on/.test(R.posts[1].text)), 'THE LAW (a): the idle target IS woken at the window\'s end, with the message', R.posts.map((p) => p.text.slice(0, 80)));
  ok(R.owed(B).length === 0, '(a) …the entry left the park');
  ok(R.auths.length === auths0 + 1 && R.auths[auths0].reason === 'peer-message' && R.notes.length === 2, '(a) …ONE authorization at that attempt, ONE charge (peer-message)', { auths: R.auths, notes: R.notes.length });
  const rep = await R.turn(B);
  ok(!rep.text, '(a) …the marker moved: the next turn is not handed it again', rep.text);
  await R.at(200000);
  ok(R.posts.length === 2, '(a) …and never a second post');
  const raw = R.store.auditTail({ limit: 100 }).filter((x) => x.kind === 'group-wake');
  ok(verdictOf(raw.some((x) => x.ok === true && /window ended/.test(x.reason || ''))), '(a) …the audit row says it landed');
  R.close();
});
await leg(3, async () => { // (b) a target that turned first
  const R = rig('b');
  const g = await R.group('lane', A, [B]);
  await R.at(100); await R.say(g, A, '@beta one');
  await R.at(5100); await R.say(g, A, '@beta two');
  ok(R.owed(B).length === 1, '(b) parked');
  const a0 = R.auths.length;
  await R.at(6000);
  const rep = await R.turn(B);
  ok(verdictOf(/two/.test(rep.text)), '(b) the target started a turn: the report carries the message, free', rep.text);
  ok(R.owed(B).length === 0 && R.deliver.retryPeek(B).length === 0, '(b) …the retry is cancelled at once (retryTake via prompt)');
  await R.at(200000);
  ok(R.posts.length === 1 && R.auths.length === a0, 'THE CONTRAST (b): the target turned first ⇒ the wake is cancelled — 0 extra wakes, the brief rode the turn', { posts: R.posts.length });
  R.close();
});
await leg(4, async () => { // (c) another sender's wake carried it first
  const R = rig('c');
  const g = await R.group('lane', A, [B, C]);
  await R.at(100); await R.say(g, A, '@beta one');
  await R.at(1100); await R.say(g, A, '@beta two');
  ok(R.owed(B).length === 1, '(c) parked');
  await R.at(2000);   // another SENDER's first wake of the same target: its report carries what the park owes
  const r = await R.say(g, C, '@beta from gamma');
  ok(r.woke.length === 1 && verdictOf(/two/.test(R.posts[1].text)), '(c) another sender wakes the same target, and its report carries the owed message', R.posts.map((p) => p.text.slice(0, 80)));
  ok(R.owed(B).length === 0, '(c) …the retry is cancelled at once (the marker moved)');
  await R.at(200000);
  const carried = R.posts.filter((p) => /two/.test(p.text)).length;
  ok(carried === 1 && R.posts.length === 2, '(c) …the parked message reached it exactly ONCE, no second wake', R.posts.map((p) => p.text.slice(0, 60)));
  R.close();
});
await leg(5, async () => { // (d) two paced wakes, one group
  const R = rig('d');
  const g = await R.group('lane', A, [B]);
  await R.at(100); await R.say(g, A, '@beta one');
  await R.at(2100); const r2 = await R.say(g, A, '@beta two');
  await R.at(3100); const r3 = await R.say(g, A, '@beta three');
  ok(gateOf(r2.refused[0].parked) && verdictOf(r3.refused[0].parked), '(d) both paced');
  ok(R.owed(B).length === 1 && R.owed(B)[0].meta.vids.length === 0, '(d) ONE entry');
  const a0 = R.auths.length;
  await R.at(100000);
  ok(R.posts.length === 2, 'THE LAW (d): two paced wakes ⇒ ONE frame', R.posts.length);
  ok(gateOf(/two/.test(R.posts[1].text)) && verdictOf(/three/.test(R.posts[1].text)), '(d) …carrying both messages', R.posts[1].text);
  ok(R.auths.length === a0 + 1 && R.notes.length === 2, '(d) …one wake billed');
  R.close();
});
await leg(6, async () => { // (e) two senders, one group
  const R = rig('e');
  const g = await R.group('lane', A, [B, C]);
  await R.at(100); await R.say(g, A, '@beta from alpha 1');
  await R.at(200); await R.say(g, C, '@beta from gamma 1');
  await R.at(5200); const a = await R.say(g, A, '@beta from alpha 2');
  await R.at(5300); const c = await R.say(g, C, '@beta from gamma 2');
  ok(gateOf(a.refused[0].parked) && verdictOf(c.refused[0].parked), '(e) both senders paced');
  ok(R.owed(B).length === 1 && R.owed(B)[0].senders.length === 2, '(e) ONE entry, both senders on it', R.owed(B));
  const before = R.posts.length;
  await R.at(100000);
  ok(R.posts.length === before + 1 && gateOf(/alpha 2/.test(R.posts[before].text)) && verdictOf(/gamma 2/.test(R.posts[before].text)), 'THE LAW (e): two senders ⇒ ONE frame, one wake', R.posts.slice(before));
  R.close();
});
await leg(7, async () => { // (f) two groups
  const R = rig('f');
  const g1 = await R.group('one', A, [B]);
  const g2 = await R.group('two', A, [B, C]);
  const g3 = await R.group('three', A, [B, D]);
  await R.at(100); await R.say(g1, A, '@beta in one');
  await R.at(1100); await R.say(g2, A, '@beta in two');
  await R.at(2100); await R.say(g3, A, '@beta in three');
  ok(R.owed(B).length === 2, '(f) two entries (one per group)');
  const a0 = R.auths.length, c0 = R.cards.length;
  await R.at(100000);
  ok(R.posts.length === 2, 'THE LAW (f): two groups ⇒ ONE frame, one wake', R.posts.map((p) => p.text.slice(0, 80)));
  ok(gateOf(/in two/.test(R.posts[1].text)) && verdictOf(/in three/.test(R.posts[1].text)), '(f) …both reports in it', R.posts[1].text);
  ok(verdictOf(/held for the wake pace/.test(R.posts[1].text)), '(f) …the frame\'s heading says VibeSpace held it for the pace', R.posts[1].text.slice(0, 200));
  ok(R.auths.length === a0 + 1, '(f) …one authorization');
  ok(R.cards.length === c0 + 1, '(f) …one card');
  ok(!(await R.turn(B)).text, '(f) …both markers moved');
  R.close();
});
await leg(8, async () => { // (g) the per-minute slot
  const R = rig('g');
  const members = [B, C, D, E, F, H, I, J, K];
  const g = await R.group('wide', A, members);
  const names = members.map((m) => NAMES[m]);
  for (let i = 0; i < 8; i++) { await R.at(100 + i * 100); await R.say(g, A, `@${names[i]} go`); }
  ok(R.posts.length === 8, '(g) eight wakes in a second go out');
  await R.at(5000);
  const r = await R.say(g, A, `@${names[8]} the ninth`);
  ok(r.refused[0].parked === true && r.refused[0].retryInMs === 55100, '(g) the ninth: parked, the wait = the oldest stamp\'s slot', r.refused);
  ok(verdictOf(/per sender per minute/.test(r.refused[0].reason)), '(g) …the rule named', r.refused[0].reason);
  await R.at(60099);
  ok(R.posts.length === 8, '(g) nothing before the slot opens');
  await R.at(60100);
  ok(R.posts.length === 9 && R.posts[8].cid === K, 'THE LAW (g): the slot opens ⇒ the ninth is woken', R.posts.length);
  const stamps = R.store.pace.live().senders[A].filter((x) => x === T0 + 60100);
  ok(stamps.length === 1, '(g) the retry took a pace slot itself: the ledger counts it', stamps);
  R.close();
});
await leg(9, async () => { // (h) the pace refuses AGAIN
  const R = rig('h');
  const members = [B, C, D, E, F, H, I, J];
  const g = await R.group('wide', A, members);
  await R.at(100); await R.say(g, A, '@beta one');
  await R.at(5100); await R.say(g, A, '@beta owed');
  const others = members.slice(1).map((m) => NAMES[m]);
  for (let i = 0; i < 7; i++) { await R.at(10000 + i * 100); await R.say(g, A, `@${others[i]} go`); }
  ok(R.owed(B).length === 1 && R.posts.length === 8, '(h) the sender spent its minute while the wake waits');
  await R.at(30100);
  const e = R.owed(B)[0];
  ok(R.posts.length === 8 && gateOf(e) && e.nextAt === T0 + 60100 && e.attempts.length === 2 && e.attempts[1].phase === 'pace', 'THE LAW (h): the window ended, the pace refuses again ⇒ re-scheduled by the NEW wait (the slot), no post', e);
  await R.at(60099);
  ok(R.posts.length === 8 && R.owed(B)[0].attempts.length === 2, '(h) …and no attempt in between (never a tight loop)', R.owed(B)[0] && R.owed(B)[0].attempts.length);
  await R.at(60100);
  ok(R.posts.length === 9 && gateOf(/owed/.test(R.posts[8].text)) && R.owed(B).length === 0, '(h) …the slot opens: it goes', R.posts.length);
  R.close();
});
await leg(10, async () => { // (i) a turn end inside the window
  const R = rig('i');
  const g = await R.group('lane', A, [B]);
  await R.at(100); await R.say(g, A, '@beta one');
  await R.at(5100); await R.say(g, A, '@beta two');
  const session = R.sessions.get('w-beta');
  await R.at(10000);
  await R.deliver.noteTurnEnd(session); await R.settle();
  const e = R.owed(B)[0];
  ok(R.posts.length === 1 && gateOf(e) && e.nextAt === T0 + 30100, '(i) a turn END inside the window posts nothing: the floor holds it to the window\'s end', e);
  await R.at(30100);
  ok(R.posts.length === 2, '(i) …the window ends: it goes');
  await R.at(40000); await R.say(g, A, '@beta three');
  await R.at(70100);
  ok(R.posts.length === 3, '(i) a later paced wake parks and lands the same way');
  R.close();
});
await leg(11, async () => { // (j) ONE authorization HELD
  const R = rig('j');
  const g = await R.group('lane', A, [B]);
  await R.at(100); await R.say(g, A, '@beta one');
  await R.at(5100); await R.say(g, A, '@beta two');
  const a0 = R.auths.length;
  R.answers.push({ ok: false, reason: 'timeout', phase: 'connect', transient: true, elapsedMs: 5003 });
  await R.at(30100);
  const e = R.owed(B)[0];
  ok(gateOf(e) && gateOf(e.charged) && gateOf(e.charged.hold) && R.auths.length === a0 + 1 && R.posts.length === 1, '(j) a transient miss at the retry: the authorization is HELD on the entry', e);
  ok(e.nextAt === T0 + 60100, '(j) …the existing backoff\'s first step (30 s)', e && e.nextAt);
  ok(R.releases.length === 0, '(j) …nothing given back yet');
  ok(!R.store.pace.live().pairs[A + '|' + B] || R.store.pace.live().pairs[A + '|' + B] < T0 + 30100, '(j) …the wake did not go out: the pair\'s floor went back', R.store.pace.live().pairs);
  await R.at(60100);
  ok(R.posts.length === 2 && R.auths.length === a0 + 1 && R.notes.length === 2, 'THE LAW (j): the retry converts the hold — never re-billed, ONE charge', { auths: R.auths.length - a0, notes: R.notes.length });
  ok(R.owed(B).length === 0, '(j) …landed');
  R.close();
});
await leg(12, async () => { // (k) past the hold's TTL it is re-judged, as today
  const R = rig('k');
  const g = await R.group('lane', A, [B]);
  await R.at(100); await R.say(g, A, '@beta one');
  await R.at(5100); await R.say(g, A, '@beta two');
  const a0 = R.auths.length;
  for (let i = 0; i < 4; i++) R.answers.push({ ok: false, reason: 'timeout', phase: 'connect', transient: true, elapsedMs: 5003 });
  await R.at(600000);
  ok(R.posts.length === 2 && R.notes.length === 2 && R.auths.length >= a0 + 2 && R.releases.length === R.auths.length - a0 - 1, '(k) past the TTL the hold goes back and is re-judged; still ONE charge for the frame', { auths: R.auths.length - a0, rel: R.releases.length, notes: R.notes.length });
  R.close();
});
await leg(13, async () => { // (l) the SPEND gate at the retry
  const refuse = new Set();
  const R = rig('l', { refuse });
  const g = await R.group('lane', A, [B]);
  await R.at(100); await R.say(g, A, '@beta one');
  await R.at(5100); await R.say(g, A, '@beta two');
  refuse.add(B);
  const n0 = R.notes.length;
  await R.at(30100);
  ok(R.posts.length === 1 && R.notes.length === n0 && R.owed(B).length === 0, 'THE LAW (l): a retry the SPEND gate refuses is not posted, not billed, and leaves the park');
  const notice = R.deliver.stashEntries(A).find((x) => /NOT sent/.test(x.text));
  ok(gateOf(notice) && gateOf(/spend-cap/.test(notice.text)) && verdictOf(/hour cap reached/.test(notice.text)), '(l) …the reason named to the sender', notice);
  ok(R.deliver.stashEntries(B).length === 0, '(l) …the target\'s stash holds no copy (the group log is the store — never twice)');
  ok(verdictOf(/two/.test((await R.turn(B)).text)), '(l) …the message rides its next report, free');
  R.close();
});
await leg(14, async () => { // (m) a remote target goes down the ladder
  const remote = [];
  const hosts = { get: () => ({}), deviceBounded: async () => ({ peerPost: async ({ cid, text }) => { remote.push({ cid, text }); return { ok: true, peerName: 'beta' }; } }), device: async () => { throw new Error('unbounded'); } };
  const R = rig('m', { peerOf: () => null, hosts });
  const g = await R.group('lane', A, [B]);
  await R.at(100); const r1 = await R.say(g, A, '@beta one');
  ok(r1.woke.length === 1 && remote.length === 1, '(m) the first wake went to the owning machine');
  await R.at(5100); await R.say(g, A, '@beta two');
  ok(R.owed(B).length === 1, '(m) parked');
  const a0 = R.auths.length;
  await R.at(30100);
  ok(remote.length === 2 && verdictOf(/two/.test(remote[1].text)), 'THE LAW (m): no local inbox ⇒ the ladder\'s own rung carries it (never «not running»)', remote.map((x) => x.text.slice(0, 40)));
  ok(R.auths.length === a0 + 1 && R.notes.length === 2 && R.owed(B).length === 0, '(m) …one authorization, one charge, left the park');
  ok(!(await R.turn(B)).text, '(m) …the marker moved');
  ok(verdictOf(R.cards.some((x) => x.group && x.group.via === 'wake' && /two/.test(x.text))), '(m) …the normal group card');
  R.close();
});
await leg(39, async () => { // (m2) a codex target: the wrapper's rpc rung
  const dataDir = path.join(ROOT, 'rpc');
  fs.mkdirSync(path.join(dataDir, 'session-buffers'), { recursive: true });
  const R = rig('m2', { dir: dataDir, peerOf: () => null });
  const frames = [];
  const S = R.sessions.get('w-beta');
  Object.assign(S, { backend: 'codex', host: null, socketPath: path.join(dataDir, 'sockets', 'cw-w-beta'), pty: { write: (x) => frames.push(JSON.parse(String(x))) } });
  delete S.claudeSessionId;
  fs.writeFileSync(path.join(dataDir, 'session-buffers', 'w-beta.json'), JSON.stringify({ pid: process.pid, startedAt: Date.now(), mode: 'chat', backend: 'codex', threadId: B, caps: { peerMessage: true } }));
  const g = await R.group('lane', A, [B]);
  await R.at(100); const r1 = await R.say(g, A, '@beta one');
  ok(r1.woke.length === 1 && frames.length === 1 && frames[0].type === 'peer-message', '(m2) the first wake goes down the wrapper\'s rung', frames.map((f) => f.type));
  await R.at(5100); await R.say(g, A, '@beta two');
  ok(R.owed(B).length === 1, '(m2) parked');
  const a0 = R.auths.length;
  await R.at(30100);
  ok(frames.length === 2 && frames[1].type === 'peer-message' && gateOf(/two/.test(frames[1].text)) && gateOf(frames[1].group) && frames[1].group.via === 'wake', 'THE LAW (m2): a codex target is woken by the wrapper\'s rung when the window ends (never «not running»)', frames.map((f) => String(f.text).slice(0, 50)));
  ok(R.auths.length === a0 + 1 && R.notes.length === 2 && R.owed(B).length === 0, '(m2) …one authorization, one charge, left the park');
  ok(!(await R.turn(B)).text, '(m2) …the marker moved');
  R.close();
});
await leg(40, async () => { // (n) a CLI restarting when the window ends: the session lives, the inbox does not, yet
  let live = true;
  const R = rig('n', { peerOf: (cid) => (live ? { name: cid, socketPath: '/dev/null' } : null) });
  const g = await R.group('lane', A, [B]);
  await R.at(100); await R.say(g, A, '@beta one');
  await R.at(5100); await R.say(g, A, '@beta two');
  live = false;
  await R.at(30100);
  const e = R.owed(B)[0];
  ok(R.posts.length === 1 && gateOf(e) && e.nextAt === T0 + 60100 && !R.deliver.stashEntries(A).length, '(n) no inbox at this instant while the session lives: the wake stays owed, on the backoff, nothing said yet', e);
  live = true;
  await R.at(60100);
  ok(R.posts.length === 2 && gateOf(/two/.test(R.posts[1].text)) && R.owed(B).length === 0, '(n) …the CLI is back: the wake goes, once', R.posts.length);
  R.close();
});
await leg(41, async () => { // (n2) a conversation that is gone
  let live = true;
  const R = rig('n2', { peerOf: (cid) => (live ? { name: cid, socketPath: '/dev/null' } : null) });
  const g = await R.group('lane', A, [B]);
  await R.at(100); await R.say(g, A, '@beta one');
  await R.at(5100); await R.say(g, A, '@beta two');
  live = false; R.sessions.delete('w-beta');
  await R.at(30100);
  ok(R.posts.length === 1 && R.owed(B).length === 0, '(n2) the conversation stopped: it cannot be woken, the entry falls');
  const notice = R.deliver.stashEntries(A).find((x) => /NOT sent/.test(x.text));
  ok(gateOf(notice) && verdictOf(/not-running/.test(notice.text)), '(n2) …and the sender is told', notice);
  ok(verdictOf(/two/.test((await R.turn(B)).text)), '(n2) …it reads it when it runs again');
  R.close();
});
await leg(42, async () => { // (n3) a live CLI gone for the whole bound
  let live = true;
  const R = rig('n3', { peerOf: (cid) => (live ? { name: cid, socketPath: '/dev/null' } : null) });
  const g = await R.group('lane', A, [B]);
  await R.at(100); await R.say(g, A, '@beta one');
  await R.at(5100); await R.say(g, A, '@beta two');
  live = false;
  await R.at(70 * 60_000);
  ok(R.owed(B).length === 0 && verdictOf(R.deliver.stashEntries(A).some((x) => /paced-out/.test(x.text))), '(n3) a session with no inbox for the whole hour falls at the bound, said (paced-out)', R.deliver.stashEntries(A));
  R.close();
});
await leg(16, async () => { // (o) a restart keeps the debt, never the words
  const c = { now: T0, timers: [] };
  const R1 = rig('o', { shared: c });
  const g = await R1.group('lane', A, [B]);
  await R1.at(100); await R1.say(g, A, '@beta one');
  await R1.at(5100); await R1.say(g, A, '@beta the secret words');
  const file = fs.readFileSync(path.join(R1.dataDir, 'msg-retry.json'), 'utf-8');
  ok(gateOf(/"why":"paced"/.test(file)) && !/secret words/.test(file), '(o) the entry is on disk, the WORDS are not (the group log is the store — a clear reaches what the retry reads)', file.slice(0, 300));
  R1.close();
  c.timers.length = 0;
  c.now = T0 + 40000;
  // the boot's window: the park is up, the groups engine is not
  const log2 = [];
  const noEngine = DELIVER0.create({ dataDir: R1.dataDir, activeSessions: new Map(), serverSetting: () => undefined, peerMsg: { findPeer: () => null, postToPeer: async () => ({ ok: false }), postChannelEvent: async () => ({ ok: false }) }, retryClock: { now: () => c.now, setTimeout: (fn, ms) => { const t = { at: c.now + ms, fn }; c.timers.push(t); return t; }, clearTimeout: (t) => { const i = c.timers.indexOf(t); if (i >= 0) c.timers.splice(i, 1); } }, log: (...a) => log2.push(a.join(' ')) });
  const t = c.timers.shift(); if (t) t.fn();
  await noEngine.settleRetries(2000); await spellLanding(noEngine, path.join(R1.dataDir, 'msg-retry.json'), null, spellWatch(log2), { what: '(o)\'s sweep' }); await sleep(2);   // r10825 / r10947: the helper's landing, narrowed
  ok(noEngine.retryPeek(B).length === 1 && noEngine.stashEntries(B).length === 0, '(o) a sweep before the groups engine exists judges nothing (no fall, no stash)', log2.slice(-2));
  noEngine.closeRetries();
  c.timers.length = 0;
  const R2 = rig('o2', { shared: c, dir: R1.dataDir });
  ok(R2.owed(B).length === 1, '(o) the new process holds the debt');
  await R2.advanceTo(T0 + 200000);
  ok(R2.posts.length === 1 && gateOf(/secret words/.test(R2.posts[0].text)) && R2.owed(B).length === 0, 'THE LAW (o): after a restart the wake still goes, once, with the words read from the log', R2.posts.map((p) => p.text.slice(0, 80)));
  R2.close();
});
await leg(17, async () => { // (p) a process that died with the frame on the wire
  const c = { now: T0, timers: [] };
  const R1 = rig('p', { shared: c });
  const g = await R1.group('lane', A, [B]);
  await R1.at(100); await R1.say(g, A, '@beta one');
  await R1.at(5100); await R1.say(g, A, '@beta two');
  await R1.diesPosting(30100);   // the post never answers: the process dies here
  ok(verdictOf(/"inflight":/.test(fs.readFileSync(path.join(R1.dataDir, 'msg-retry.json'), 'utf-8'))), '(p) the stamp is on disk before the post');
  const R2 = rig('p2', { shared: c, dir: R1.dataDir });
  await R2.advanceTo(T0 + 200000);
  ok(R2.posts.length === 0, '(p) a frame that may have landed is never posted again', R2.posts);
  const notice = R2.deliver.stashEntries(A).find((x) => /may have been woken already/.test(x.text));
  ok(verdictOf(notice), '(p) …the sender hears it may have gone', R2.deliver.stashEntries(A));
  ok(verdictOf(/two/.test((await R2.turn(B)).text)), '(p) …the next report carries it (a possible repeat, never a loss)');
  R2.close();
});
await leg(18, async () => { // (q) what changes while it waits
  const R = rig('q');
  const g = await R.group('lane', A, [B, C]);
  await R.at(100); await R.say(g, A, '@beta one');
  await R.at(5100); await R.say(g, A, '@beta two');
  await R.at(6100); await R.say(g, C, 'a plain line from gamma');
  await R.at(30100);
  ok(R.posts.length === 2 && verdictOf(/plain line from gamma/.test(R.posts[1].text)), '(q) a later non-waking message rides the same frame (the report is rendered as the frame leaves)', R.posts[1].text);
  await R.at(40000); await R.say(g, A, '@beta muted soon');
  await R.eng.setNotify({ by: B, group: g, notify: 'mute' });
  await R.at(120000);
  ok(R.posts.length === 2 && R.owed(B).length === 0, '(q) the target muted the group while it waited: cancelled, no post');
  R.close();
});
await leg(19, async () => { // (r) the record clear reaches the words
  const R = rig('r');
  const g = await R.group('lane', A, [B]);
  await R.at(100); await R.say(g, A, '@beta one');
  await R.at(5100); const r = await R.say(g, A, '@beta words that get cleared');
  const cl = await R.eng.clearMessages({ group: g, ids: [r.message.vendorId] });
  ok(gateOf(cl.ok) && cl.cleared.length === 1, '(r) the owner clears the message while its wake waits', cl);
  await R.at(30100);
  ok(!R.posts.some((p) => /words that get cleared/.test(p.text)), 'THE LAW (r): the retry cannot carry words a clear took', R.posts.map((p) => p.text.slice(0, 120)));
  R.close();
});
await leg(20, async () => { // (s) an awaited reply
  const R = rig('s');
  const g = await R.group('pair', A, [B]);
  await R.at(100); await R.say(g, B, '@alpha hello');   // B has just woken A: the pair's floor is on
  await R.at(1100); const q = await R.say(g, A, 'a question?', { awaitReply: true });
  await R.at(2100); const a = await R.say(g, B, 'the answer');
  ok(a.awaited.length === 1 && a.awaited[0].held === 'paced', '(s) the reply\'s wake of the asker is paced', a.awaited);
  const vid = q.message.vendorId;
  const entryOf = () => R.eng.get(g).awaits && R.eng.get(g).awaits[vid];
  ok(gateOf(entryOf()) && G.awaitState({ raw: q.message.raw }, entryOf(), R.c.now).paced === true, '(s) the record reads «paced», not «wake cap reached»', entryOf());
  ok(R.owed(A).length === 1 && verdictOf(R.owed(A)[0].meta.vids.includes(vid)), '(s) …parked, carrying the await');
  await R.at(30100);
  const frame = R.posts.filter((p) => p.cid === A).pop();
  ok(gateOf(frame) && gateOf(/\[await\]/.test(frame.text)) && gateOf(/the answer/.test(frame.text)) && verdictOf(/held this wake for the wake pace/.test(frame.text)), 'THE LAW (s): the asker IS woken by the reply when the window ends', frame && frame.text);
  ok(G.awaitState({ raw: q.message.raw }, entryOf(), R.c.now).state === 'woke', '(s) …the record reads «woke»', entryOf());
  R.close();
});
await leg(24, async () => { // (s2) row B-8656, 主开发 r17993 (7): a wake that meets a terminal on a paired machine while that machine is asked which conversation runs there
  const SW = require(path.join(REPO, 'src/server/window-standing.js')), GEF = 'src/server/groups-engine.js', MCW = mutantCopies('pwr-asked', REPO);
  const meets = async (name, GE) => {
    const R = rig(name, GE ? { GE } : {}), g = await R.group('lane', A, [B]), beta = R.sessions.get('w-beta'); let asked = true; Object.assign(beta, { mode: 'terminal', host: 'm1', _agentdSession: true }); SW.install({ ...SW.current(), inDoubt: (s) => asked && s === beta });
    try {
      await R.at(100); const one = await R.say(g, A, '@beta the pier is ready'); await R.at(3000); const two = await R.say(g, A, '@beta and the lamp is lit'); const said = [one, two].map((r) => [r.woke.length, r.refused.length, (r.refused[0] || {}).refused, (r.refused[0] || {}).parked === true]);
      await R.at(200_000); const held = [R.posts.length, R.owed(B).length]; asked = false; await R.at(300_000); const sent = R.posts.length; await R.at(3 * 3600_000); return { said, why: one.refused[0] && one.refused[0].reason, held, sent: [sent, R.posts.length, R.owed(B).length], frame: (R.posts[0] || {}).text || '' };
    } finally { SW.install(null); R.close(); }
  };
  // …and the reply that somebody waits for in such a terminal
  const waitsFor = async (name, GE) => {
    const R = rig(name, GE ? { GE } : {}), g = await R.group('pair', A, [B]), alpha = R.sessions.get('w-alpha'); let asked = true; Object.assign(alpha, { mode: 'terminal', host: 'm1', _agentdSession: true }); SW.install({ ...SW.current(), inDoubt: (s) => asked && s === alpha });
    try {
      await R.at(100); const q = await R.say(g, A, 'is the pier ready?', { awaitReply: true }), vid = q.message.vendorId, line = () => { const e = (R.eng.get(g).awaits || {})[vid], s = e && G.awaitState({ raw: q.message.raw }, e, R.c.now); return s && [s.state, s.asked === true, s.paced === true]; };
      await R.at(60_000); await R.say(g, B, 'it is ready'); const held = [line(), R.owed(A).length]; asked = false; await R.at(200_000); const posts = R.posts.filter((p) => p.cid === A); return { held, then: [(line() || [])[0], posts.length], text: (posts[0] || {}).text || '' };
    } finally { SW.install(null); R.close(); }
  };
  const reply = await waitsFor('asked-reply'), replyRed = await waitsFor('asked-reply-red', MCW.load(GEF, editAnchor(fs.readFileSync(path.join(REPO, GEF), 'utf8'), 'const kept = parkAsking(gid, asker,', 'const kept = false && parkAsking(gid, asker,', 'a reply that meets a doubt is refused'), 'asked-reply-refused'));
  ok(JSON.stringify([reply.held, reply.then]) === JSON.stringify([[['held', true, false], 1], ['woke', 1]]) && verdictOf(/it is ready/.test(reply.text)) && JSON.stringify([replyRed.held[1], replyRed.then]) === JSON.stringify([0, ['held', 0]]), '(s2) the reply that a terminal waits for meets the same: kept, its line says so, and it wakes the asker once that is known (RED, that road keeps none: the asker is never woken by it)', { reply, replyRed });
  const kept = await meets('asked'), RED = await meets('asked-red', MCW.load(GEF, editAnchor(fs.readFileSync(path.join(REPO, GEF), 'utf8'), 'const owed = r && r.asking ? parkPaced(', 'const owed = false ? parkPaced(', 'a wake that meets a doubt is refused'), 'asked-and-refused'));
  ok(JSON.stringify(kept.said) === JSON.stringify([[0, 1, 'asking', true], [0, 1, 'asking', true]]) && gateOf(/is being asked which conversation.*this wake is kept, and sent once that is known/.test(kept.why)), '(s2) a wake for a terminal whose machine is asked what runs in it: nothing goes in, the sender is told why and that it is kept; it takes no slot of the pace, so the next one is told the same', { said: kept.said, why: kept.why });
  ok(JSON.stringify([kept.held, kept.sent]) === JSON.stringify([[0, 1], [1, 1, 0]]) && verdictOf(/the pier is ready/.test(kept.frame)) && verdictOf(/the lamp is lit/.test(kept.frame)), 'THE LAW (s2): owed for as long as that is not known, and sent once it is, within the park\'s next minute: one frame with both messages, and none after it', kept);
  ok([kept.frame, reply.text].every((t) => /VibeSpace held this wake until it knew which conversation your terminal runs/.test(t) && !/wake pace/.test(t)), '(s2) and neither frame says that the pace held it: no pace did', { frame: kept.frame.slice(0, 200), reply: reply.text.slice(0, 200) });
  ok(JSON.stringify(RED.sent) === JSON.stringify([0, 0, 0]) && RED.said[0][3] === false, 'CONTROL (s2): a copy that keeps no such wake: refused, and nobody is ever woken for those words', RED);
  // (s3) WHAT IS SAID OF A WAKE THAT NO PACE HELD (主开发 r18037): one field beside it, `meta.keptFor`. One that the pace held joins one that was kept for this
  const engineWith = (from, to, tag) => MCW.load(GEF, editAnchor(fs.readFileSync(path.join(REPO, GEF), 'utf8'), from, to, tag), tag);
  const joins = async (name, GE) => {
    const R = rig(name, GE ? { GE } : {}), g = await R.group('lane', A, [B, C]), beta = R.sessions.get('w-beta'); let asked = false; Object.assign(beta, { mode: 'terminal', host: 'm1', _agentdSession: true }); SW.install({ ...SW.current(), inDoubt: (s) => asked && s === beta });
    try { await R.at(100); await R.say(g, A, '@beta one'); await R.at(3000); await R.say(g, A, '@beta the pier is ready'); const word = () => R.owed(B).map((e) => e.meta.keptFor || 'its pace'), was = word(); asked = true; await R.say(g, C, '@beta and the lamp is lit'); const then = word(); asked = false; await R.at(200_000); return { was, then, frames: R.posts.length, frame: (R.posts[1] || {}).text || '' }; } finally { SW.install(null); R.close(); }
  };
  const joined = await joins('kept-joins'), joinRed = await joins('kept-joins-red', engineWith("keptFor: a.keptFor === b.keptFor ? b.keptFor : 'several'", 'keptFor: b.keptFor', 'the-last-one-speaks-for-both'));
  ok(JSON.stringify([joined.was, joined.then, joined.frames]) === JSON.stringify([['its pace'], ['several'], 2]) && verdictOf(/the pier is ready[\s\S]*the lamp is lit/.test(joined.frame)) && gateOf(/\(VibeSpace held this wake\)/.test(joined.frame)) && /until it knew/.test(joinRed.frame), '(s3) two wakes held for different causes are one, and its frame names neither cause (RED: a copy that lets the last one speak for both)', { joined, red: joinRed.then });
  // …one of the OWNER's that falls. With sign-in on the owner has no pace (`paced` false: no pacer goes along), and a wake can be kept all the same
  const owners = async (name, paced, GE) => {
    const R = rig(name, GE ? { GE } : {}), g = await R.group('lane', A, [B]), beta = R.sessions.get('w-beta'); let asked = false; Object.assign(beta, { mode: 'terminal', host: 'm1', _agentdSession: true }); SW.install({ ...SW.current(), inDoubt: (s) => asked && s === beta });
    const say = (text) => R.eng.post({ group: g, from: G.OWNER, text, ...(paced ? { mayWake: R.eng.pacerFor(G.OWNER) } : {}) });
    try { await R.at(100); await say('@beta one'); await R.at(3000); asked = !paced; const r = await say('@beta two'); asked = false; await R.eng.setNotify({ by: B, group: g, notify: 'mute' }); await R.at(200_000); const it = R.todos.snapshot().open.filter((i) => /was not woken in/.test(String(i.text))); return { parked: !!(r.refused[0] || {}).parked, items: it.length, last: String((it[0] || {}).detail || '').split('\n').pop(), said: R.logs.filter((l) => /^\[(deliver|groups)\]/.test(l) && /\bpace\b|\bpaced\b/.test(l)).length, kept: R.logs.filter((l) => /a wake is kept \(|the kept wake of/.test(l)).length }; } finally { SW.install(null); R.close(); }
  };
  const PACED_NOTE = 'With sign-in off your wakes are paced like an agent\'s. Each message stays in its group.', on = await owners('kept-owner', false), off = await owners('paced-owner', true), onRed = await owners('kept-owner-red', false, engineWith('const note = f.paced > 0 ? ', 'const note = true ? ', 'its-pace-whatever-held-it'));
  ok(JSON.stringify([on, off.parked, off.items, off.last]) === JSON.stringify([{ parked: true, items: 1, last: 'Each message stays in its group.', said: 0, kept: 2 }, true, 1, PACED_NOTE]) && off.said > 0 && off.kept === 0 && onRed.last === PACED_NOTE, '(s3) a kept wake of the owner that falls: For you says that the message stays in its group and nothing of a pace, and neither line of the journal calls it paced; one that the pace held reads as before (RED: a copy that says it of both)', { on, off, red: onRed.last });
  // (s4) …AND THE DOUBT BEGINS WHILE A HELD WAKE IS ON ITS WAY OUT: this try has looked at its own door, its stamp is being written, and only then does a call name another conversation. Its machine carries it (no inbox here)
  const midway = async (name, DELIVER) => {
    const remote = [], hosts = { get: () => ({}), deviceBounded: async () => ({ peerPost: async ({ cid, text }) => { remote.push({ cid, text }); return { ok: true, peerName: 'beta' }; } }), device: async () => { throw new Error('unbounded'); } };
    const R = rig(name, { peerOf: () => null, hosts, ...(DELIVER ? { DELIVER } : {}) }), g = await R.group('lane', A, [B]), beta = R.sessions.get('w-beta'); let asked = false, turn = 0; Object.assign(beta, { mode: 'terminal', host: 'm1', _agentdSession: true }); SW.install({ ...SW.current(), inDoubt: (s) => asked && s === beta });
    R.deliver.registerWakePacer((sender) => { const real = R.eng.pacerFor(sender); return Object.assign((m) => { const v = real(m); if (v === true && !turn++) asked = true; return v; }, { refund: real.refund, force: real.force }); });   // (the pace is asked between that look and the stamp)
    try { await R.at(100); await R.say(g, A, '@beta one'); await R.at(3000); await R.say(g, A, '@beta the pier is ready'); await R.at(120_000); const told = () => R.deliver.stashEntries(A).filter((x) => /NOT sent/.test(String(x.text))).length, held = [turn, remote.length, R.owed(B).length, told()]; asked = false; await R.at(300_000); return { held, then: [remote.length, R.owed(B).length, told()], text: (remote[1] || {}).text || '' }; } finally { SW.install(null); R.close(); }
  };
  const DVF = 'src/server/conversation-deliver.js', aside = await midway('asked-midway'), fell = await midway('asked-midway-red', MCW.load(DVF, editAnchor(fs.readFileSync(path.join(REPO, DVF), 'utf8'), 'aside = r.inTerminal ? here.filter(isOwed) : [];', 'aside = [];', 'a doubt at the post fells it'), 'felled-at-its-post'));
  ok(JSON.stringify([aside.held, aside.then]) === JSON.stringify([[1, 1, 1, 0], [2, 0, 0]]) && verdictOf(/the pier is ready/.test(aside.text)) && JSON.stringify([fell.held, fell.then]) === JSON.stringify([[1, 1, 0, 1], [1, 0, 1]]), '(s4) it is set aside at its post as at the door, nobody is told that it fell, and it goes once that is known (RED: it falls as «not running», and its sender is told so)', { aside, fell });
});
await leg(21, async () => { // (t) a paced dispatch
  const R = rig('t');
  const compacts = [];
  const worker = R.sessions.get('w-beta');
  worker.pty = { write() { } };
  const wd = WD.create({ activeSessions: R.sessions, getGroups: () => R.eng, getSendUserInput: () => (wid, text) => { compacts.push(text); return { ok: true }; }, authorizeSpend: (q) => { R.auths.push({ reason: q.reason, cid: q.cid }); return { ok: true, identity: { key: 'slot-1', name: 'Personal' }, hold: 'hd' }; }, noteSpend: (q) => R.notes.push(q), releaseSpend: (q) => R.releases.push(q), log: (...a) => R.logs.push(a.join(' ')), waitMs: 5, awaitEnd: async () => ({ ended: true, result: 'success' }) });
  const send = (text) => wd.dispatch({ from: A, fromKind: 'session', target: { cid: B, name: 'beta' }, text, compactFirst: true, mayWake: R.eng.pacerFor(A), consent: () => true });
  await R.at(100);
  const r1 = await send('brief one');
  ok(gateOf(r1.ok) && r1.record.wake.billed === true, '(t) the first dispatch wakes', r1.record && r1.record.wake);
  const c0 = compacts.length;
  await R.at(5100);
  const r2 = await send('brief two');
  ok(gateOf(r2.ok) && r2.record.wake.delivered === 'paced' && r2.record.wake.billed === false && r2.record.wake.retryInMs === 25000, '(t) the second inside the window: the record says «paced», with the wait', r2.record && r2.record.wake);
  ok(gateOf(/sent in 25 s/.test(r2.record.why)) && !/next turn/.test(r2.record.why), '(t) …the words', r2.record && r2.record.why);
  ok(compacts.length === c0 && r2.record.compacted === 'skipped', '(t) a refused wake never pays for a compaction', compacts);
  ok(R.owed(B).length === 1, '(t) …parked');
  await R.at(30100);
  ok(verdictOf(R.posts.some((p) => p.cid === B && /brief two/.test(p.text))), 'THE LAW (t): the brief goes when the window ends', R.posts.map((p) => p.text.slice(0, 60)));
  const replay = await send('brief two');
  ok(replay.replay === true, '(t) …a retry of the same brief is answered «already delivered»', replay);
  R.close();
});
await leg(22, async () => { // (u) the stash as an owed wake's store (a channel receipt, sign-in off)
  const R = rig('u');
  const park = (key) => R.deliver.parkOwedWake(B, { producer: 'stash-wake', key, retryInMs: 25000, spendReason: 'channel-receipt', kind: 'notification', fromName: 'Channels · Outbox', sender: G.OWNER, reason: 'paced', meta: { ref: key } });
  await R.at(100);
  R.deliver.stashFor(B, { source: 'channel-receipt', kind: 'notification', fromName: 'Channels · Outbox', text: 'receipt words', ref: 'p-1', held: { kind: 'notice', why: 'paced' } });
  const pk = park('p-1');
  ok(gateOf(pk) && gateOf(pk.parked) && R.deliver.stashEntries(B).length === 1, '(u) the receipt waits in the stash, the wake in the park');
  const a0 = R.auths.length;
  await R.at(25100);
  ok(R.posts.length === 1 && gateOf(/receipt words/.test(R.posts[0].text)) && verdictOf(/held this wake for the wake pace/.test(R.posts[0].text)), 'THE LAW (u): the wake goes when the window ends', R.posts);
  ok(R.deliver.stashEntries(B).length === 0 && R.auths[a0].reason === 'channel-receipt', '(u) …the stash entry left with it, ONE authorization under its own reason', R.auths);
  await R.at(30000);
  R.deliver.stashFor(B, { source: 'channel-receipt', kind: 'notification', fromName: 'Channels · Outbox', text: 'second receipt', ref: 'p-2', held: { kind: 'notice', why: 'paced' } });
  park('p-2');
  const text = AR.drainStashUnderCap(R.deliver, B, 0, () => { });
  ok(verdictOf(/second receipt/.test(text)), '(u) a prompt drains the stash first');
  await R.at(100000);
  ok(R.posts.length === 1 && R.owed(B).length === 0, '(u) …the retry finds nothing owed: cancelled, no post');
  R.close();
});

// ── §3 LAW 2 ───────────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('\n§3 law 2: the sender is told the truth');
await leg(23, async () => {
  const R = rig('w2');
  const g = await R.group('lane', A, [B]);
  await R.at(100); await R.say(g, A, '@beta one');
  await R.at(5100); const r = await R.say(g, A, '@beta two');
  const reason = r.refused[0].reason;
  ok(gateOf(/^paced — sent in 25 s/.test(reason)) && !/next turn/.test(reason), '(a) the engine\'s answer', reason);
  const ans = AR.msgSendAnswer({ group: { id: g, name: 'lane', pair: false }, pairCreated: false, woke: [], refused: r.refused, later: [] }).refused;
  ok(ans[0].parked === true && ans[0].retryInMs === 25000 && ans[0].retryAt === T0 + 30100 && ans[0].reason === reason, '(a) …through the route\'s door', ans);
  const audit = R.store.auditTail({ limit: 50 }).filter((x) => x.kind === 'group-wake' && x.refused === 'rate-floor');
  ok(audit.length === 1 && verdictOf(/paced — sent in/.test(audit[0].reason)), '(a) …the audit row', audit);
  await R.at(30100);
  ok(verdictOf(/^You were @mentioned \(VibeSpace held this wake for the wake pace\)/m.test(R.posts[1].text)), '(b) the frame says VibeSpace held it for the pace', R.posts[1].text);
  const card = R.cards[R.cards.length - 1];
  ok(gateOf(card) && gateOf(card.group) && card.group.via === 'wake' && card.group.id === g && gateOf(/two/.test(card.text)) && !/held/.test(card.text), '(c) the receiver\'s card is the NORMAL peer card', card);
  R.close();
  const noDoor = { deliverToConversation: async () => ({ ok: true, lane: 'message' }) };
  const dir = path.join(ROOT, 'nodoor'); fs.mkdirSync(dir, { recursive: true });
  const store = createChannelStore({ dir: path.join(dir, 'channels') });
  let t = T0;
  const roster = Object.entries(NAMES).map(([cid, n]) => ({ cid, name: n, groups: ['tg1'], reachability: null }));
  const eng = GE0.create({ store, deliver: noDoor, broadcast: () => { }, now: () => t, paceClock: () => t, roster: () => roster, groupSetting: () => 'none', log: { info() { }, warn() { }, log() { } } });
  const made = await eng.create({ by: A, name: 'x', members: [B], quiet: true });
  await eng.post({ group: made.group.id, from: A, text: '@beta one', mayWake: eng.pacerFor(A) });
  t += 1000;
  const un = await eng.post({ group: made.group.id, from: A, text: '@beta two', mayWake: eng.pacerFor(A) });
  ok(!un.refused[0].parked && verdictOf(/next turn instead$/.test(un.refused[0].reason)), '(d) a wake nothing parked says what is true: the next turn', un.refused);
  store.close();
  const words = fs.readFileSync(path.join(REPO, 'src/lib/channel-words.js'), 'utf-8');
  const zh = fs.readFileSync(path.join(REPO, 'src/lib/i18n-zh.js'), 'utf-8'), ja = fs.readFileSync(path.join(REPO, 'src/lib/i18n-ja.js'), 'utf-8');
  for (const key of ['{n} wake(s) held by the wake pace — sent when the window ends', 'Reply held by the wake pace — sent when the window ends', 'The agent is not woken yet — the wake pace sends it in {n} s (sooner if it starts a turn first)', 'they were held for the wake pace — delivered now'])
    ok(gateOf(zh.includes(JSON.stringify(key) + ':')) && verdictOf(ja.includes(JSON.stringify(key) + ':')), `(e) zh + ja say: ${key.slice(0, 50)}…`);
  ok(verdictOf(/t\('\{n\} wake\(s\) held by the wake pace/.test(words)), '(e) …the owner\'s echo reads it');
  const VIEW = await import(path.join(REPO, 'src/lib/channel-groups-view.js'));
  const wc = VIEW.wakeCount({ woke: [{}], refused: [{ parked: true }, { refused: 'spend' }], later: [] });
  ok(wc.woke === 1 && wc.refused === 1 && wc.paced === 1, '(e) …the count never calls a parked wake refused', wc);
});

// ── §4 LAW 3 ───────────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('\n§4 law 3: a hard bound with a WAKE at the end of it; the only refusal is the owner\'s; a stall is said');
await leg(50, async () => { // the pace refuses every retry for an hour
  const R = rig('x');
  const g = await R.group('lane', A, [B]);
  await R.at(100); await R.say(g, A, '@beta one');
  await R.at(5100); await R.say(g, A, '@beta two');
  let asked = 0;
  refusing(R, 5 * 60_000, () => { asked++; });
  await R.at(5100 + 59 * 60_000);
  ok(R.posts.length === 1 && R.owed(B).length === 1, '(a) 59 min of refusals: still owed, nothing sent');
  const a0 = R.auths.length;
  await R.at(5100 + 60 * 60_000);
  ok(R.posts.length === 2 && gateOf(/two/.test(R.posts[1].text)) && R.owed(B).length === 0, 'THE BOUND (a): at the hour the WAKE FIRES, whatever the pace says — never a silent drop', R.posts.length);
  ok(R.auths.length === a0 + 1 && R.notes.length === 2, '(a) …one authorization, one charge', { auths: R.auths.length - a0, notes: R.notes.length });
  ok(asked >= 10 && asked <= 13, `(a) …the pace's own schedule until then (asked ${asked} times), never a tight loop`, asked);
  ok(verdictOf(R.logs.some((l) => /reached the hard bound/.test(l))), '(a) …the journal says why it went past the pace');
  ok(R.store.pace.live().pairs[A + '|' + B] === R.c.now, '(a) …the ledger still counts it (the slot is stamped)', R.store.pace.live().pairs);
  ok(!R.deliver.stashEntries(A).length, '(a) …nothing to tell the sender: its promise was kept');
  await R.at(5 * 3600_000);
  ok(R.posts.length === 2, '(a) …exactly once');
  R.close();
});
await leg(51, async () => { // the attempt bound
  const R = rig('y');
  const g = await R.group('lane', A, [B]);
  await R.at(100); await R.say(g, A, '@beta one');
  await R.at(5100); await R.say(g, A, '@beta two');
  let asked = 0;
  refusing(R, 1000, () => { asked++; });
  await R.at(5100 + 25000 + 28000);
  ok(R.posts.length === 1 && R.owed(B).length === 1, '(b) 29 refusals on the schedule: still owed', asked);
  await R.at(5100 + 25000 + 31000);
  ok(R.posts.length === 2 && R.owed(B).length === 0 && asked === 30, 'THE BOUND (b): the attempt ceiling ends in a WAKE too, exactly once', { posts: R.posts.length, asked });
  R.close();
});
const turnEndLeg = async (name, opts = {}) => {
  const R = rig(name, opts);
  const g = await R.group('lane', A, [B]);
  await R.at(100); await R.say(g, A, '@beta one');
  await R.at(5100); await R.say(g, A, '@beta two');
  let asked = 0;
  refusing(R, 5 * 60_000, () => { asked++; });
  const session = R.sessions.get('w-beta');
  await R.at(31000);   // past the 30-s floor, so every turn end really reaches the pace (acceptance r1: inside the floor this leg asked nothing)
  const a0 = asked;
  for (let i = 0; i < 40; i++) { await R.deliver.noteTurnEnd(session); await R.settle(); }
  const e = R.owed(B)[0];
  const out = { asked: asked - a0, posts: R.posts.length, attempts: e ? e.attempts.length : null, owed: R.owed(B).length };
  R.close();
  return out;
};
await leg(52, async () => { // a turn end's early looks are no retry of the schedule
  const o = await turnEndLeg('y2');
  ok(o.asked === 40, '(c) 40 turn ends past the floor really ask the pace', o);
  ok(o.posts === 1 && o.owed === 1, '(c) …and force nothing: a turn end\'s early look is no retry of the schedule', o);
  ok(o.attempts <= 30, '(c) …the file stays bounded', o);
});
await leg(53, async () => { // the frame never lands
  const R = rig('y3');
  const g = await R.group('lane', A, [B]);
  await R.at(100); await R.say(g, A, '@beta one');
  await R.at(5100); await R.say(g, A, '@beta two');
  for (let i = 0; i < 60; i++) R.answers.push({ ok: false, reason: 'timeout', phase: 'connect', transient: true, elapsedMs: 5003 });
  await R.at(5100 + 59 * 60_000);
  ok(R.posts.length === 1 && R.owed(B).length === 1, '(d) a CLI that does not accept: the wake stays owed through the hour');
  await R.at(5100 + 61 * 60_000);
  ok(R.posts.length === 1 && R.owed(B).length === 0, '(d) …its last attempt is AT the bound, then it falls');
  const notice = R.deliver.stashEntries(A).find((x) => /paced-out/.test(x.text));
  ok(gateOf(notice) && notice.kind === 'notification' && gateOf(notice.held) && notice.held.kind === 'not-reachable' && notice.held.why === 'paced-out', 'THE STALL IS SAID (d): the sender\'s conversation gets a notice on the not-reachable road, reason paced-out', notice);
  ok(gateOf(notice) && gateOf(/beta/.test(notice.text)) && gateOf(/lane/.test(notice.text)) && verdictOf(/next turn/.test(notice.text)), '(d) …naming whom, where, and what happens now', notice && notice.text);
  ok(verdictOf(R.logs.some((l) => /paced-out/.test(l) && /\[groups\]/.test(l))), '(d) …the hub journal has the line', R.logs.slice(-3));
  ok(verdictOf(R.store.auditTail({ limit: 50 }).some((x) => x.kind === 'group-wake' && x.refused === 'paced-out')), '(d) …and the audit');
  ok(R.notes.length === 1, '(d) …nothing billed for frames that never landed');
  ok(verdictOf(/two/.test((await R.turn(B)).text)), '(d) …the message rides the target\'s next report');
  const heading = AR.drainStashUnderCap(R.deliver, A, 0, () => { });
  ok(gateOf(/paced-out/.test(heading)) && !/unreachable/.test(heading), '(d) the sender\'s next turn reads it, free, under the held heading (never «unreachable»)', heading);
  R.close();
});
const spendLeg = async (name, DELIVER = DELIVER0) => {
  const dataDir = path.join(ROOT, 'guard-' + name); fs.mkdirSync(dataDir, { recursive: true });
  const todos = [];
  const guard = SPEND_GUARD.create({ dataDir, serverSetting: (k) => ({ 'spend.unattendedPerIdentityHour': 1 })[k], identityOf: () => ({ key: 'slot-1', name: 'Personal' }), getUserTodos: () => ({ add: (key, item) => todos.push(item) }), log: () => { } });
  const R = rig(name, { guard, DELIVER });
  const g = await R.group('lane', A, [B]);
  await R.at(100); await R.say(g, A, '@beta one');
  const refusalsOf = () => todos.filter((t) => t.origin === 'spend' && /Refusal: hour-cap/.test(String(t.detail)));
  const before = refusalsOf().length;
  await R.at(5100); await R.say(g, A, '@beta two');
  const asked0 = R.auths.length;
  await R.at(30100);
  const out = { posts: R.posts.length, owed: R.owed(B).length, before, refusals: refusalsOf().length, asked: R.auths.length - asked0, detail: (refusalsOf()[0] || {}).detail || null, notice: R.deliver.stashEntries(A).find((x) => /NOT sent/.test(x.text)) || null, report: (await R.turn(B)).text };
  R.close();
  return out;
};
await leg(54, async () => { // a full limit, through the REAL guard: the wake is kept for its packet (row B-8c64), and the owner is told once
  const o = await spendLeg('sp');
  ok(o.before === 0, '(e) the first wake spends the hour\'s one slot: no refusal yet (its «Used: 1 of 1» notice is no refusal)', o);
  ok(o.asked === 1 && o.posts === 1 && o.owed === 1, 'A FULL LIMIT (e): the owed wake ASKED the guard, was held, and stays in the park for its packet, asked once', { asked: o.asked, posts: o.posts, owed: o.owed });
  ok(o.refusals === 1 && gateOf(/Reason: peer-message/.test(o.detail)) && verdictOf(/Refusal: hour-cap/.test(o.detail)), 'A FULL LIMIT (e): …SAID TO THE OWNER — the guard\'s one For-you item', o.detail);
  ok(o.notice === null, '(e) …the sender is not told «NOT sent»: it goes by itself', o.notice);
  ok(verdictOf(/two/.test(o.report)), '(e) …a turn of the target meanwhile takes the message: it rides that report');
});
await leg(55, async () => { // a pace that asks 1 ms
  const R = rig('z');
  const g = await R.group('lane', A, [B]);
  await R.at(100); await R.say(g, A, '@beta one');
  await R.at(5100); await R.say(g, A, '@beta two');
  let asked = 0;
  refusing(R, 1, () => { asked++; });
  await R.at(40100);
  ok(asked <= 11, `(f) a pace answering 1 ms re-schedules no faster than a second (asked ${asked} times in 10 s)`, asked);
  R.close();
});
await leg(56, async () => { // a pace that throws
  const R = rig('z2');
  const g = await R.group('lane', A, [B]);
  await R.at(100); await R.say(g, A, '@beta one');
  await R.at(5100); await R.say(g, A, '@beta two');
  R.deliver.registerWakePacer(() => { throw new Error('store blocked'); });
  await R.at(40100);
  ok(R.posts.length === 1 && R.owed(B).length === 1 && verdictOf(R.logs.some((l) => /wake pace threw/.test(l))), '(g) a pace that THROWS holds the wake, said; it asks again', R.owed(B));
  await R.at(5100 + 61 * 60_000);
  ok(R.posts.length === 2 && R.owed(B).length === 0, '(g) …and even then the bound wakes it', R.posts.length);
  R.close();
});
await leg(57, async () => { // shutting down
  const R = rig('z3');
  const g = await R.group('lane', A, [B]);
  await R.at(100); await R.say(g, A, '@beta one');
  R.deliver.closeRetries();
  await R.at(5100);
  const r = await R.say(g, A, '@beta two');
  ok(r.refused[0].parked === true && verdictOf(/"why":"paced"/.test(fs.readFileSync(path.join(R.dataDir, 'msg-retry.json'), 'utf-8'))), '(h) a wake paced while the hub shuts down is on disk: the next boot owes it', r.refused);
  R.close();
});

// ── §5 LAW 4 ───────────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('\n§5 law 4: nothing else moves');
await leg(28, async () => {
  const R = rig('l4');
  const g = await R.group('lane', A, [B]);
  await R.at(100); await R.say(g, A, '@beta one');
  await R.at(5100); await R.say(g, A, '@beta two');
  ok(R.deliver.retryEntries(B).length === 0, '(a) an owed wake is listed to NO drain and NO hand-over (it holds no words; the group strip counts its message once)');
  ok(AR.drainStashUnderCap(R.deliver, B, 0, () => { }) === '' && R.owed(B).length === 1, '(a) …a prompt\'s stash drain neither carries nor takes it');
  // a transient miss beside it keeps its own road
  R.answers.push({ ok: false, reason: 'timeout', phase: 'connect', transient: true });
  await R.at(31000);
  R.answers.length = 0;
  await R.at(100000);
  ok(R.posts.filter((p) => /two/.test(p.text)).length === 1, '(b) a transient miss on the frame retries by the same backoff, once');
  R.close();
  const T = rig('l4t');
  T.answers.push({ ok: false, reason: 'timeout', phase: 'connect', transient: true });
  await T.at(100);
  const r = await T.deliver.deliverToConversation(B, 'a job finished', { kind: 'notification', fromName: 'Background Work · x', spendReason: 'job-notification', retry: { producer: 'jobs', meta: {} } });
  ok(r.parked === true && r.retryAt === T0 + 30100, '(c) a transient first miss parks exactly as before (first step 30 s)', r);
  ok(T.deliver.retryEntries(B).length === 1 && T.deliver.retryEntries(B)[0].held.kind === 'retrying', '(c) …listed to the drains as before');
  await T.at(30100);
  ok(T.posts.length === 1 && T.notes.length === 1 && T.auths.length === 1, '(c) …lands on its retry, ONE authorization, no pace asked');
  T.close();
  // an owed wake rides a transient's frame: no pace, no second turn
  const Mx = rig('l4m');
  const g2 = await Mx.group('lane', A, [B]);
  await Mx.at(100); await Mx.say(g2, A, '@beta one');
  Mx.answers.push({ ok: false, reason: 'timeout', phase: 'connect', transient: true });
  await Mx.at(200);
  await Mx.deliver.deliverToConversation(B, 'a job finished', { kind: 'notification', fromName: 'Background Work · x', spendReason: 'job-notification', retry: { producer: 'jobs', meta: {} } });
  await Mx.at(300); await Mx.say(g2, A, '@beta two');
  const before = Mx.posts.length;
  await Mx.at(40000);
  ok(Mx.posts.length === before + 1 && gateOf(/a job finished/.test(Mx.posts[before].text)) && verdictOf(/two/.test(Mx.posts[before].text)), '(d) a parked transient and an owed wake share ONE frame', Mx.posts.slice(before));
  Mx.close();
  // the census: every caller of the pace
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((x) => (x.isDirectory() ? walk(path.join(d, x.name)) : x.name.endsWith('.js') ? [path.join(d, x.name)] : []));
  const asks = {}, pacers = {};
  for (const f of [...walk(path.join(REPO, 'src')), path.join(REPO, 'server.js')]) {
    const rel = path.relative(REPO, f);
    if (rel.startsWith('src/lib/') || rel === 'src/channel-filter.js') continue;   // the client; channel-filter's own `mayWake` is a grant-admission helper, not the pace
    const code = fs.readFileSync(f, 'utf-8').split('\n').filter((l) => !/^\s*(\/?\*|\/\/)/.test(l)).join('\n');
    const n = (code.match(/\bmayWake\(/g) || []).length;
    const m = (code.match(/\bpacerFor\(/g) || []).length;
    if (n) asks[rel] = n;
    if (m) pacers[rel] = m;
  }
  ok(JSON.stringify(asks) === JSON.stringify({ 'src/agent-routes.js': 1, 'src/server/channels-outbound.js': 2, 'src/server/groups-engine.js': 2, 'src/server/worker-dispatch.js': 2 }), '(e) THE CENSUS — the pace is asked at: wakeAll + awaitWakes (groups: parked), dispatch (parked via wakeAll), receiptPaceFor (parked, stash-wake) + wakeGate (a send it REFUSES: nothing moved, nothing owed, «send again») + the send route\'s jump (B-60a0 U1: asked BEFORE the post — a refusal posts nothing, «send the jump again»; the slot it reserves is the post\'s one wake, handed back when none was tried). A new asker is red', asks);
  ok(JSON.stringify(pacers) === JSON.stringify({ 'src/agent-routes.js': 1, 'src/routes/channels.js': 2, 'src/server/groups-engine.js': 2, 'src/server/mounts-plugins-wiring.js': 2, 'src/server/worker-dispatch.js': 1 }), '(e) …the pacer\'s makers: the agent routes, a member\'s question to its lead and the answer to it (row B-5418: each by the pace of whoever says it), a task that is given or sent back (by the pace of whoever does it), the owner\'s routes (sign-in off), the engine itself, and an owed compaction whose sender is called otherwise by now (row B-3a0a: the pace of the name it has)', pacers);
  const jobs = fs.readFileSync(path.join(REPO, 'src/jobs.js'), 'utf-8'), chan = fs.readFileSync(path.join(REPO, 'src/server/channels-engine.js'), 'utf-8');
  ok(!/pacerFor|parkOwedWake/.test(jobs) && verdictOf(/this\._stashNotif\(cid, job, ev, 'rate floor — queued for injection instead'/.test(jobs)), '(f) the jobs engine\'s 30-s floor is its own and unchanged (law 4)');
  ok(!/pacerFor|parkOwedWake/.test(chan) && verdictOf(/F\.paceVerdict\(paceWakes, t, F\.digestCap\(w\)\)/.test(chan)), '(f) a channel digest\'s wake answers to its daily cap (held on its own index), not to this pace');
  const SA = require(path.join(REPO, 'src/spend-authorizer.js'));
  ok(gateOf(SA.SPEND_REASONS['peer-message']) && verdictOf(SA.SPEND_REASONS['channel-receipt']), '(g) the retry bills under the reasons the authorizer already knows');
  ok(G.WAKE_FLOOR_MS === 30000 && G.SENDER_WAKES === 8, '(g) the pace rules: 30 s, 8 a minute');
});

// ── §6 CONTROLS ────────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('\n§6 controls: a patched copy per rule is red');
await leg(29, async () => {
  const Ms = mutantCopies('pwr', REPO);
  const gePath = 'src/server/groups-engine.js', cdPath = 'src/server/conversation-deliver.js';
  const geSrc = fs.readFileSync(path.join(REPO, gePath), 'utf-8'), cdSrc = fs.readFileSync(path.join(REPO, cdPath), 'utf-8');
  const swap = (src, a, b) => { if (!src.includes(a)) throw new Error('control anchor moved: ' + a.slice(0, 60)); return editAnchor(src, a, b, "the text handed to swap()"); };
  const noVerdict = (src) => swap(swap(src, 'if (!stands.length) return {', 'if (false) return {'), 'nowWhy = stands[stands.length - 1].why;', 'nowWhy = (stands[stands.length - 1] || { why }).why;');   // the frame asks no verdict
  { // no park at all = 8b3fdb6ab's stash
    const GEm = Ms.load(gePath, swap(geSrc, "if (!pace || !(Number(pace.retryInMs) > 0) || !deliver || typeof deliver.parkOwedWake !== 'function') return null;", 'return null;'), 'no-park');
    const R = rig('c1', { GE: GEm });
    const g = await R.group('lane', A, [B]);
    await R.at(100); await R.say(g, A, '@beta one');
    await R.at(5100); await R.say(g, A, '@beta two');
    await R.at(600000);
    ok(R.posts.length === 1, '(i) CONTROL: without the park the idle target is NEVER woken — the owner\'s stall', R.posts.length);
    R.close();
  }
  { // a turn's report does not cancel
    const GEm = Ms.load(gePath, noVerdict(swap(swap(geSrc, '    settleOwed(gid, member);   // lane paced-wake-retry', '    // settleOwed(gid, member);'), "if (Number(m.reportedUpTo) >= Number(at)) return owedPastMarker(g, m, e);", '').replace('const j = sendersRide(g, m, e, Number.isFinite(m.reportedUpTo) ? m.reportedUpTo : m.joinedAt - 1);', 'const j = { unread: [], handed: [1] };')), 'no-cancel');
    const R = rig('c2', { GE: GEm });
    const g = await R.group('lane', A, [B, C]);
    await R.at(100); await R.say(g, A, '@beta one');
    await R.at(5100); await R.say(g, A, '@beta two');
    await R.at(5500); await R.turn(B);
    await R.at(5600); await R.say(g, C, 'a later plain line');
    await R.at(200000);
    ok(R.posts.length === 2, '(ii) CONTROL: with no cancel a turned target is woken AGAIN — a second billed turn', R.posts.length);
    R.close();
  }
  { // the pace is not re-asked
    const CDm = Ms.load(cdPath, swap(cdSrc, 'if (all.every(isOwed)) {\n        const late = all.some(owedOverdue), force = late ||', 'if (false) {\n        const late = all.some(owedOverdue), force = late ||'), 'no-reask');
    const R = rig('c3', { DELIVER: CDm });
    const members = [B, C, D, E, F, H, I, J];
    const g = await R.group('wide', A, members);
    await R.at(100); await R.say(g, A, '@beta one');
    await R.at(5100); await R.say(g, A, '@beta owed');
    const others = members.slice(1).map((m) => NAMES[m]);
    for (let i = 0; i < 7; i++) { await R.at(10000 + i * 100); await R.say(g, A, `@${others[i]} go`); }
    await R.at(30100);
    ok(R.posts.length === 9, '(iii) CONTROL: with no pace at the retry the sender\'s minute is broken (a ninth wake inside it)', R.posts.length);
    R.close();
  }
  { // no merge
    const CDm = Ms.load(cdPath, swap(cdSrc, 'const same = (retry[cid] || []).find((x) => isOwed(x) && x.producer === producer && x.key === key && !x.inflight && !x.ho && !x.maybeDelivered);', 'const same = null;'), 'no-merge');
    const R = rig('c4', { DELIVER: CDm });
    const g = await R.group('lane', A, [B]);
    await R.at(100); await R.say(g, A, '@beta one');
    await R.at(2100); await R.say(g, A, '@beta two');
    await R.at(3100); await R.say(g, A, '@beta three');
    ok(R.owed(B).length === 2, '(iv) CONTROL: with no merge two paced wakes are two entries', R.owed(B).length);
    R.close();
  }
  { // the words stay on the entry
    const GEm = Ms.load(gePath, swap(geSrc, "text: `A wake VibeSpace held for the pace — vibespace-msg read ${gid}`,", "text: rec.text,"), 'words-on-entry');
    const R = rig('c5', { GE: GEm });
    const g = await R.group('lane', A, [B]);
    await R.at(100); await R.say(g, A, '@beta one');
    await R.at(5100); await R.say(g, A, '@beta the secret words');
    ok(verdictOf(/secret words/.test(fs.readFileSync(path.join(R.dataDir, 'msg-retry.json'), 'utf-8'))), '(v) CONTROL: the disk pin bites when an entry keeps the words');
    R.close();
  }
  { // listed to the drains
    const CDm = Ms.load(cdPath, swap(cdSrc, '!e.inflight && !e.maybeDelivered && !isOwed(e) && !waitsStart(e)).map(', '!e.inflight && !e.maybeDelivered && !waitsStart(e)).map('), 'listed');
    const R = rig('c6', { DELIVER: CDm });
    const g = await R.group('lane', A, [B]);
    await R.at(100); await R.say(g, A, '@beta one');
    await R.at(5100); await R.say(g, A, '@beta two');
    ok(R.deliver.retryEntries(B).length === 1, '(vi) CONTROL: listed to the drains it would ride a prompt as its pointer sentence, the report beside it');
    R.close();
  }
  { // the bound drops instead of waking
    const CDm = Ms.load(cdPath, swap(cdSrc, 'force = late || all.some((e) => e.packet || calls(e));', 'force = all.some((e) => e.packet || calls(e));'), 'no-bound-wake');
    const R = rig('c8', { DELIVER: CDm });
    const g = await R.group('lane', A, [B]);
    await R.at(100); await R.say(g, A, '@beta one');
    await R.at(5100); await R.say(g, A, '@beta two');
    refusing(R, 5 * 60_000);
    await R.at(3 * 3600_000);
    ok(R.posts.length === 1, '(viii) CONTROL: with no wake at the bound a pace that keeps refusing starves the wake for ever', R.posts.length);
    R.close();
  }
  { // a turn end counts toward the 30
    const CDm = Ms.load(cdPath, swap(cdSrc, "if (why === 'timer') e.paceRefusals = ", 'e.paceRefusals = '), 'turn-end-counts');
    const o = await turnEndLeg('c9', { DELIVER: CDm });
    ok(o.posts === 2, '(ix) CONTROL: with a turn end counted toward the 30 a busy target forces the wake past the pace', o);
  }
  { // the owed wake dropped without asking the guard
    const CDm = Ms.load(cdPath, swap(cdSrc, "if (authorizeSpend && !charged) {\n      const session = localSessionFor(cid);\n      const prev = shown.find(", "if (all.some(isOwed)) { for (const e of shown) fellRetry(e, 'spend-cap', 'spend budget: dropped'); return; }\n    if (authorizeSpend && !charged) {\n      const session = localSessionFor(cid);\n      const prev = shown.find("), 'no-guard-ask');
    const o = await spendLeg('c10', CDm);
    ok(o.refusals === 0 && o.asked === 0, '(x) CONTROL: an owed wake dropped without asking the guard files no refusal: the owner-facing pin is red there', o);
  }
  { // a report cut to a line in a shared frame
    const CDm = Ms.load(cdPath, swap(cdSrc, '...(isOwed(e) ? { whole: true } : {}), ...(mayHaveRead(e)', '...(mayHaveRead(e)'), 'line-cut');
    const R = rig('c11', { DELIVER: CDm });
    const out = await twoLongReports(R);
    ok(!out.finals, '(xi) CONTROL: rendered as a stash line the reports lose their final instructions', out);
    R.close();
  }
  { // the receipt not claimed
    const CDm = Ms.load(cdPath, swap(cdSrc, 'const release = claimStash(cid, [ent], `owed:${e.id}`);', 'const release = () => { };'), 'no-claim');
    const o = await receiptMidPost('c12', CDm);
    ok(o.drained === 1 && o.cards === 2, '(xii) CONTROL: unclaimed, the turn the frame opens drains the same receipt: twice, two cards', o);
  }
  { // the rest stays marked through the post
    const CDm = Ms.load(cdPath, swap(cdSrc, "for (const e of frame.rest) { const w = words.get(e); if (w) { words.delete(e); try { if (typeof w.release === 'function') w.release(); } catch { } } }", '/* the marks kept */'), 'rest-locked');
    const o = await restRidesTheTurn('c13', CDm);
    ok(o.posts === 3 && o.auths === 3 && !o.carried, '(xiii) CONTROL: with the rest marked through the post the woken turn carries nothing: a second billed wake', o);
  }
  { // the verdict not asked at the frame
    const GEm = Ms.load(gePath, noVerdict(geSrc), 'no-verdict');
    const R = rig('c14', { GE: GEm });
    const g = await R.group('lane', A, [B]);
    await R.eng.setNotify({ by: B, group: g, notify: 'always' });
    await R.at(100); await R.say(g, A, 'plain one');
    await R.at(5100); await R.say(g, A, 'plain two');
    await R.eng.setNotify({ by: B, group: g, notify: 'next-turn' });
    await R.at(100000);
    ok(R.posts.length === 2, '(xiv) CONTROL: with no verdict at the frame a next-turn member is woken and billed', R.posts.length);
    R.close();
  }
  { // the twins not folded
    const CDm = Ms.load(cdPath, swap(cdSrc, '    foldOwedTwins(cid);\n    let all = ', '    let all = ').replace('    foldOwedTwins(cid);\n    if (keep.length) rescheduleMany(keep.filter', '    if (keep.length) rescheduleMany(keep.filter'), 'no-fold');
    // (the groups engine composes one frame at a time for a member, r18035: it holds the twin's words back by itself. The fold is judged without that)
    const GEm = Ms.load(gePath, swap(swap(geSrc, "const out = Math.max(0, ...flightsOf(g, cid).map(waitFor)); if (out > 0) return { wait: 'another wake of it is on its way', forMs: out };", ''), "const held = hour ? null : unanswered(g, cid, Number(at)); if (held) return { wait: 'it was handed these messages, and nothing confirmed it yet', forMs: held.forMs };", ''), 'twins-side-by-side');
    const o = await twinLeg('c15', CDm, { GE: GEm }), one = await twinLeg('c15-one', CDm);
    ok(o.owed === 2 && o.two === 2 && o.three === 2 && one.owed === 2, '(xv) CONTROL: unfolded, a missed post leaves two entries and the next frame carries the report twice', { o, one });
  }
  { // the hour rebased only when it had ended
    ok(gateOf(cdSrc.includes('const boundStart = (e) => Math.max(Number(e.firstAt || 0), parkBootAt, Number(e.boundFrom || 0));')) && verdictOf(cdSrc.includes('const owedEnd = (e) => boundStart(e) + RETRY_MAX_MS;')), '(xvi) the boot\'s rebase is whole (and a held park file\'s lift rebases what it adopts — line 494\'s follow): no cliff by construction');
  }
  { // the fall is silent
    const GEm = Ms.load(gePath, swap(geSrc, '      notice: {\n', '      silent: {\n'), 'silent-fall');
    const R = rig('c7', { GE: GEm });
    const g = await R.group('lane', A, [B]);
    await R.at(100); await R.say(g, A, '@beta one');
    await R.at(5100); await R.say(g, A, '@beta two');
    for (let i = 0; i < 60; i++) R.answers.push({ ok: false, reason: 'timeout', phase: 'connect', transient: true, elapsedMs: 5003 });
    await R.at(62 * 60_000);
    ok(R.owed(B).length === 0 && !R.deliver.stashEntries(A).some((x) => /paced-out/.test(x.text)), '(vii) CONTROL: without the notice the sender never hears', R.deliver.stashEntries(A));
    R.close();
  }
});

console.log(`\n${pass} passed, ${fail} failed${unformedTail()}`);   // r10947: a landing NOT FORMED is counted here
process.exit(fail ? 1 : 0);
