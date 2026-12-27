#!/usr/bin/env node
// test-paced-wake-retry-acceptance — test-paced-wake-retry's §7 to §11 (ROUNDS 2 TO 6), MOVED word for word (主开发 r11063 / r11130, lane
// bl-tests-a: the row stood past nine seconds; each file now under it) over the ONE world scripts/lib/paced-wake-world.mjs. The words of
// the suite they came from:
//   §7 ROUND 2 (the acceptance's defects): a frame carries a report whole, a receipt rides one road, every owed entry is
//      bounded and said, the await line names the cause; each leg red on d8adadd95 by name.
//   §8 ROUND 3: what a frame does not carry is free for the turn it opens, a backlog is paced out from the boot, the
//      verdict is asked again at the frame, the attempts' trim keeps the posts; each leg red on 0091e5b0b by name.
//   §9 ROUND 4: the fall causes come from ONE list, one report in a frame after a missed post, no cliff in the boot's
//      rebase, the owner told when it holds the promise; each leg red on facb0bd20 by name.
//   §10 ROUND 5: the pace parks only a wake that could fire, one line per sender, one item for the owner, an awaited
//      reply reaches its asker; each leg red on 734e40d4d by name.
//   §11 ROUND 6: a fold keeps every fall's truth class, an item's cap never splits a character, a live target is never
//      «not running», the owner's item per group, an awaited reply on every road; each leg red on b42bda596 by name.
// The measured shape only these rounds read (P2's backlog after a downtime) moved with them. No real CLI, no real vendor, no hub: a stub
// post over a manual clock. Never bills.
import fs from 'node:fs';
import path from 'node:path';
import './scratch.mjs';   // §113's order (主开发 r1845): the first import after node's own
import { mutantCopies } from './mutant-copy.mjs';
import { unformedTail } from './lib/park-landing.mjs';   // r10947: a landing NOT FORMED is counted in the closing line
import { verdictOf, gateOf } from './lib/check.mjs';
import { require, REPO, pass, fail, ok, editAnchor, sleep, G, DELIVER0, AR, ROOT, T0, A, B, C, D, E, F, H, I, J, K, NAMES, rig, leg,
  longInstruction, twoLongReports, receiptMidPost, restRidesTheTurn, twinLeg, refusing } from './lib/paced-wake-world.mjs';   // 主开发 r11130: the ONE world of the two suites

/** P2's measured shape: 19 targets (8 woken, 11 parked), the hub down 2 h */
async function backlogAfterDowntime(name, downMs = 2 * 3600_000) {
  const c = { now: T0, timers: [] };
  const R1 = rig(name, { shared: c });
  const members = Object.keys(NAMES).filter((cid) => cid !== A).slice(0, 19);
  const g = await R1.group('wide', A, members);
  let at = 100;
  for (const m of members) { at += 10; await R1.at(at); await R1.say(g, A, `@${NAMES[m]} go`); }
  const parked = members.reduce((n, m) => n + R1.owed(m).length, 0);
  R1.close();
  c.timers.length = 0;
  c.now = T0 + downMs;
  const boot = c.now;
  const R2 = rig(name + '-2', { shared: c, dir: R1.dataDir });
  await R2.advanceTo(boot + 59_000);
  const firstMinute = R2.posts.length;
  const stamps = (R2.store.pace.live().senders[A] || []).filter((v) => v >= boot && v < boot + 60_000).length;
  const said = R2.logs.some((l) => /waited through the downtime/.test(l));
  await R2.advanceTo(boot + 10 * 60_000);
  const out = { parked, firstMinute, stamps, said, finally: R2.posts.length, owed: members.reduce((n, m) => n + R2.owed(m).length, 0) };
  R2.close();
  return out;
}

// ── §7 ROUND 2 ─────────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('\n§7 round 2: the acceptance\'s defects');
await leg(70, async () => { // D1: two long reports in one frame
  const R = rig('d1');
  const out = await twoLongReports(R);
  ok(out.frames === 2, 'D1: two owed reports share ONE frame', out);
  ok(verdictOf(out.finals), 'THE LAW D1: both reports arrive WHOLE: FINAL-INSTRUCTION-TWO and -THREE are in the posted frame', out);
  ok(out.size > 2000 && !/\(… clipped\)/.test(out.frame), 'D1: …the frame reads like the owed reports, no cut line', out.size);
  ok(out.owed === 0 && !out.report, 'D1: …nothing left owed, and the next report has nothing it lost', { owed: out.owed, report: out.report });
  ok(verdictOf(/held for the wake pace/.test(out.frame)), 'D1: …under the pace heading');
  R.close();
});
await leg(71, async () => { // D1: an owed report beside a parked jobs notice
  const R = rig('d1b');
  const g = await R.group('lane', A, [B]);
  await R.at(100); await R.say(g, A, '@beta one');
  R.answers.push({ ok: false, reason: 'timeout', phase: 'connect', transient: true });
  await R.at(200);
  await R.deliver.deliverToConversation(B, 'a job finished', { kind: 'notification', fromName: 'Background Work · x', spendReason: 'job-notification', retry: { producer: 'jobs', meta: {} } });
  await R.at(300); await R.say(g, A, longInstruction('BESIDE'));
  const before = R.posts.length;
  await R.at(40000);
  const frame = R.posts[before] ? R.posts[before].text : '';
  ok(R.posts.length === before + 1 && gateOf(/a job finished/.test(frame)) && verdictOf(/FINAL-INSTRUCTION-BESIDE/.test(frame)), 'THE LAW D1: an owed report beside a parked jobs notice arrives WHOLE in the one frame', frame.slice(0, 200));
  ok(R.owed(B).length === 0 && !(await R.turn(B)).text, 'D1: …nothing owed, nothing lost');
  R.close();
});
await leg(72, async () => { // D1: more than the frame's bytes hold
  const R = rig('d1c');
  const names = ['one', 'two', 'three', 'four', 'five'];
  const gs = [];
  for (const n of names) gs.push(await R.group(n, A, [B]));
  await R.at(100); await R.say(gs[0], A, '@beta first');
  // five groups' reports of about 4 KiB each: the frame's 12 KiB holds the oldest few, what it leaves stays owed
  let at = 1000;
  for (let i = 1; i < 5; i++) for (let k = 0; k < 5; k++) { at += 100; await R.at(at); await R.say(gs[i], A, `@beta ${'a long line of the instruction. '.repeat(24)} GROUP-${i}-LINE-${k}`); }
  ok(R.owed(B).length === 4, 'D1: four owed reports', R.owed(B).length);
  await R.at(40000);
  const first = R.posts[1] ? R.posts[1].text : '';
  const inFirst = [1, 2, 3, 4].filter((i) => first.includes(`GROUP-${i}-LINE-4`));
  ok(inFirst.length >= 1 && inFirst.length < 4 && R.owed(B).length === 4 - inFirst.length, 'D1: the frame carries what fits, the rest stays OWED (its marker unmoved)', { inFirst, owed: R.owed(B).length, bytes: first.length });
  ok(verdictOf(/follow in the next message/.test(first)), 'D1: …and the cut says so', first.slice(-160));
  await R.at(40 * 60_000);
  const all = R.posts.map((p) => p.text).join('\n');
  ok(gateOf([1, 2, 3, 4].every((i) => all.includes(`GROUP-${i}-LINE-4`))) && R.owed(B).length === 0, 'THE LAW D1: every report reaches it in the end, none cut, none lost', R.posts.length);
  R.close();
});
await leg(73, async () => { // D2: the receipt rides one road
  const o = await receiptMidPost('d2');
  ok(o.frames === 1 && verdictOf(/receipt words/.test(o.frame)), 'D2: the wake carries the receipt', o);
  ok(o.drained === 0, 'THE LAW D2: the turn that frame opens drains NOTHING mid-post: the frame claimed it', o);
  ok(o.cards === 1 && o.words === 1, 'THE LAW D2: the words once, one card', o);
  ok(o.left === 0, 'D2: …and the stash is empty after the landing', o);
  // a post that fails gives the claim back
  let R = null;
  const seen = [];
  R = rig('d2b', { post: async () => { seen.push(R.deliver.stashEntries(B).filter((x) => !x.ho).length); return { ok: false, reason: 'timeout', phase: 'connect', transient: true }; } });
  await R.at(100);
  R.deliver.stashFor(B, { source: 'channel-receipt', kind: 'notification', fromName: 'Channels · Outbox', text: 'receipt words', ref: 'p-1', held: { kind: 'notice', why: 'paced' } });
  R.deliver.parkOwedWake(B, { producer: 'stash-wake', key: 'p-1', retryInMs: 25000, spendReason: 'channel-receipt', kind: 'notification', fromName: 'Channels · Outbox', sender: G.OWNER, reason: 'paced', meta: { ref: 'p-1' } });
  await R.at(25100);
  ok(seen[0] === 0, 'D2: claimed while the post is out', seen);
  ok(R.deliver.stashEntries(B).filter((x) => !x.ho).length === 1 && R.owed(B).length === 1, 'D2: a post that did not land gives it back: visible again, the wake still owed');
  ok(verdictOf(/receipt words/.test(AR.drainStashUnderCap(R.deliver, B, 0, () => { }))), 'D2: …a prompt can carry it');
  await R.at(200000);
  ok(R.owed(B).length === 0, 'D2: …then the retry finds nothing owed');
  R.close();
});
await leg(74, async () => { // D4: a producer that throws
  const R = rig('d4');
  await R.at(100);
  let renders = 0;
  R.deliver.registerOwedWake('boom', { render() { renders++; throw new Error('boom'); } });
  R.deliver.parkOwedWake(B, { producer: 'boom', key: 'k', retryInMs: 25000, spendReason: 'peer-message', kind: 'peer', sender: A, reason: 'paced', meta: {} });
  await R.at(59 * 60_000);
  ok(R.owed(B).length === 1 && renders <= 14, `D4: a render that throws waits on the backoff (${renders} renders in 59 min), not every 30 s`, renders);
  await R.at(100 + 61 * 60_000);
  ok(R.owed(B).length === 0, 'THE LAW D4: it falls within the bound');
  const notice = R.deliver.stashEntries(A).find((x) => /NOT sent/.test(x.text));
  ok(gateOf(notice) && gateOf(/paced-out/.test(notice.text)) && verdictOf(/boom/.test(notice.text)), 'THE LAW D4: the sender is told', notice);
  ok(verdictOf(R.logs.some((l) => /falls to the stash/.test(l) && /paced-out/.test(l))), 'D4: …and the journal');
  await R.at(6 * 3600_000);
  ok(renders <= 15, 'D4: …and it stops', renders);
  R.close();
});
await leg(75, async () => { // D4: the real groups producer, its log unreadable
  const R = rig('d4b', { engine: { tailsBytes: 1, tailsClock: () => R.c.now } });   // the engine keeps ONE group's log in memory, the last asked; a read that failed stands for five seconds of the rig's clock
  const g = await R.group('lane', A, [B]), side = await R.group('side', A, [C]);
  await R.at(100); await R.say(g, A, '@beta one');
  await R.at(5100); await R.say(g, A, '@beta two'); await R.say(side, A, 'a word elsewhere');
  const { readTail, readTailAsync } = R.store, torn = () => { throw new Error('a torn log'); };
  Object.assign(R.store, { readTail: torn, readTailAsync: async () => torn() });
  await R.at(5100 + 61 * 60_000);
  Object.assign(R.store, { readTail, readTailAsync });
  ok(R.posts.length === 1 && R.owed(B).length === 0, 'D4: the groups producer\'s log unreadable for the hour: it falls');
  const notice = R.deliver.stashEntries(A).find((x) => /NOT sent/.test(x.text));
  ok(gateOf(notice) && gateOf(/beta/.test(notice.text)) && verdictOf(/paced-out/.test(notice.text)), 'D4: …said by the producer, in its own words', notice);
  await R.at(5100 + 61 * 60_000 + 5_000);
  ok(verdictOf(/two/.test((await R.turn(B)).text)), 'D4: …the marker never moved: the next report carries it');
  R.close();
});
await leg(76, async () => { // D4: a producer that never comes up
  const c = { now: T0, timers: [] };
  const R1 = rig('d4c', { shared: c });
  await R1.at(100);
  R1.deliver.registerOwedWake('gone-soon', { render: () => null });
  R1.deliver.parkOwedWake(B, { producer: 'gone-soon', key: 'k', retryInMs: 25000, spendReason: 'peer-message', kind: 'peer', sender: A, reason: 'paced', meta: {} });
  R1.close();
  c.timers.length = 0;
  const R2 = rig('d4c2', { shared: c, dir: R1.dataDir });
  await R2.advanceTo(T0 + 3000000);
  ok(R2.owed(B).length === 1, 'D4: a producer not registered yet is not judged in the boot\'s window', R2.owed(B).length);
  await R2.advanceTo(T0 + 3 * 3600_000);
  ok(R2.owed(B).length === 0 && verdictOf(R2.deliver.stashEntries(A).some((x) => /NOT sent/.test(x.text) && /never came up/.test(x.text))), 'THE LAW D4: a producer that never comes up in a whole hour falls, said', R2.deliver.stashEntries(A));
  R2.close();
});
await leg(77, async () => { // D8: the await line names the cause
  const rec = { raw: { await: { until: T0 + 1 } } };
  for (const c of G.AWAIT_FELL) {
    const st = G.awaitState(rec, { heldAt: T0, held: c }, T0);
    ok(st.state === 'held' && st.fell === c && !st.paced, `D8: a fall (${c}) reads as its own cause`, st);
  }
  ok(!G.awaitState(rec, { heldAt: T0, held: 'spend' }, T0).fell && !G.awaitState(rec, { heldAt: T0, held: 'rate-floor' }, T0).fell, 'D8: a real wake-cap refusal keeps its own words');
  const { pathToFileURL } = await import('node:url');
  const Wd = await import(pathToFileURL(path.join(REPO, 'src/lib/channel-words.js')).href);
  const t = (k) => k;
  const words = (held) => Wd.awaitLineText(G.awaitState(rec, { heldAt: T0, held }, T0), { t });
  ok(gateOf(G.AWAIT_FELL.every((c) => !/wake cap/.test(words(c)))) && new Set(G.AWAIT_FELL.map(words)).size === G.AWAIT_FELL.length, 'THE LAW D8: each fall cause has its own words in the window, none says «wake cap»', G.AWAIT_FELL.map(words));
  ok(verdictOf(/wake cap/.test(words('spend'))), 'D8: …the cap still says cap');
  const zh = fs.readFileSync(path.join(REPO, 'src/lib/i18n-zh.js'), 'utf-8'), ja = fs.readFileSync(path.join(REPO, 'src/lib/i18n-ja.js'), 'utf-8');
  ok(verdictOf(G.AWAIT_FELL.every((c) => zh.includes(JSON.stringify(words(c)) + ':') && ja.includes(JSON.stringify(words(c)) + ':'))), 'D8: …zh + ja');
  // the engine leaves the cause on the record
  const R = rig('d8');
  const g = await R.group('pair', A, [B]);
  await R.at(100); await R.say(g, B, '@alpha hello');
  await R.at(1100); const q = await R.say(g, A, 'a question?', { awaitReply: true });
  await R.at(2100); await R.say(g, B, 'the answer');
  for (let i = 0; i < 60; i++) R.answers.push({ ok: false, reason: 'timeout', phase: 'connect', transient: true, elapsedMs: 5003 });
  await R.at(62 * 60_000 + 2100);
  const entry = R.eng.get(g).awaits[q.message.vendorId];
  ok(G.awaitState({ raw: q.message.raw }, entry, R.c.now).fell === 'paced-out', 'THE LAW D8: the asker\'s record reads the cause after its wake falls', entry);
  R.close();
});
await leg(78, async () => { // D3 + the receipt words
  const kb = fs.readFileSync(path.join(REPO, 'docs/kb-file-structure.md'), 'utf-8');
  const head = kb.slice(0, kb.indexOf('\n## ', kb.indexOf('## INDEX') + 10));
  const line = head.split('\n').find((l) => l.startsWith('scripts/test-paced-wake-retry.mjs'));
  ok(gateOf(line) && line.length <= 300, 'D3: the INDEX names this suite, ≤ 300 chars', line);
  const essay = kb.slice(kb.indexOf('### The wake owed'));
  ok(verdictOf(/test-paced-wake-retry/.test(essay.slice(0, essay.indexOf('\n### ', 10)))), 'D3: the essay names its gate');
});

// ── §8 ROUND 3 ─────────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('\n§8 round 3: the second acceptance\'s findings');
await leg(80, async () => { // P1: the rest of a frame is free for the turn it opens (the hook lands inside the post's grace)
  const o = await restRidesTheTurn('p1');
  ok(o.frameShown >= 1 && o.frameShown < 4, 'P1: the frame carries what fits', o);
  ok(verdictOf(o.carried), 'THE LAW P1: the turn that frame opens CARRIES the rest: nothing it does not carry stays marked', o);
  ok(o.owed === 0, 'THE LAW P1: …the rest\'s retry is cancelled', o);
  ok(o.posts === 2 && o.auths === 2, 'THE LAW P1: 2 posts, 2 authorizations — no second billed wake', o);
});
await leg(81, async () => { // P1: a receipt beyond the frame's bound, the same
  let R = null, drained = '';
  R = rig('p1b', { post: async (peer, text) => { R.posts.push({ cid: peer.name, text }); drained += AR.drainStashUnderCap(R.deliver, B, 0, () => { }); return { ok: true, phase: 'written' }; } });
  const gs = [await R.group('one', A, [B]), await R.group('two', A, [B]), await R.group('three', A, [B]), await R.group('four', A, [B]), await R.group('five', A, [B])];
  await R.at(100); await R.say(gs[0], A, '@beta first');
  let at = 1000;
  for (let i = 1; i < 5; i++) for (let k = 0; k < 5; k++) { at += 100; await R.at(at); await R.say(gs[i], A, `@beta ${'a long line of the instruction. '.repeat(24)} GROUP-${i}-LINE-${k}`); }
  R.deliver.stashFor(B, { source: 'channel-receipt', kind: 'notification', fromName: 'Channels · Outbox', text: 'receipt beyond the bound', ref: 'p-9', held: { kind: 'notice', why: 'paced' } });
  R.deliver.parkOwedWake(B, { producer: 'stash-wake', key: 'p-9', retryInMs: 25000, spendReason: 'channel-receipt', kind: 'notification', fromName: 'Channels · Outbox', sender: A, reason: 'paced', meta: { ref: 'p-9' } });
  await R.at(40000);
  ok(verdictOf(/receipt beyond the bound/.test(drained)), 'THE LAW P1: a receipt beyond the frame\'s bound is unclaimed: the turn\'s drain carries it', { drained: drained.slice(0, 80), posts: R.posts.length });
  ok(R.deliver.stashEntries(B).length === 0, 'P1: …it left the stash');
  await R.at(40 * 60_000);
  ok(R.owed(B).length === 0 && !R.posts.some((x) => /receipt beyond the bound/.test(x.text)), 'P1: …once: its retry finds nothing owed, no frame ever carries it');
  R.close();
});
await leg(82, async () => { // P2
  const o = await backlogAfterDowntime('p2');
  ok(o.parked === 11, 'P2: 8 woken, 11 parked before the downtime', o);
  ok(o.firstMinute <= 8, 'THE LAW P2: after a two-hour downtime at most 8 go in the first minute: paced out FROM THE BOOT, never dumped', o);
  ok(o.stamps <= 8, 'THE LAW P2: …the ledger holds at most 8 of the sender\'s stamps in that minute', o);
  ok(verdictOf(o.said), 'P2: …said in the journal', o);
  ok(o.finally === 11 && o.owed === 0, 'THE LAW P2: …and every one of them goes in the minutes after', o);
});
await leg(83, async () => { // P3
  const R = rig('p3');
  const g = await R.group('lane', A, [B]);
  await R.eng.setNotify({ by: B, group: g, notify: 'always' });
  await R.at(100); const r1 = await R.say(g, A, 'plain one');
  ok(r1.woke.length === 1, 'P3: an always member is woken by a plain post');
  await R.at(5100); const r2 = await R.say(g, A, 'plain two');
  ok(gateOf(r2.refused[0]) && verdictOf(r2.refused[0].parked), 'P3: the next inside the window is parked');
  await R.eng.setNotify({ by: B, group: g, notify: 'next-turn' });
  await R.at(100000);
  ok(R.posts.length === 1, 'THE LAW P3: the member switched to next-turn: its CURRENT mode decides, no wake, nothing billed', R.posts.map((x) => x.text.slice(0, 120)));
  ok(R.owed(B).length === 0 && verdictOf(R.store.auditTail({ limit: 50 }).some((x) => x.kind === 'group-wake' && x.refused === 'mode-changed')), 'P3: …the entry left, the audit says why');
  const notice = R.deliver.stashEntries(A).find((x) => /NOT sent/.test(x.text));
  ok(gateOf(notice) && notice.kind === 'notification' && gateOf(notice.held) && notice.held.kind === 'not-reachable' && notice.held.why === 'paced-mode-changed', 'THE LAW P3: the sender holding «sent in N s» gets a FREE notice on its next turn: the promise became false, it is said', notice);
  ok(gateOf(notice) && gateOf(/mode-changed/.test(notice.text)) && gateOf(/notify mode is next-turn now/.test(notice.text)) && gateOf(/beta/.test(notice.text)) && verdictOf(/next turn/.test(notice.text)), 'P3: …it names whom, why (the mode no longer asks for a wake), and that the message rides its next turn', notice && notice.text);
  ok(R.notes.length === 1 && R.posts.length === 1, 'P3: …never billed: the sender was not woken for it', { notes: R.notes.length, posts: R.posts.length });
  ok(verdictOf(R.logs.some((l) => /\[groups\]/.test(l) && /mode-changed/.test(l))), 'P3: …the journal says it');
  ok(R.deliver.stashEntries(B).length === 0, 'P3: …no stashed copy for the member: the group log is the store');
  ok(verdictOf(/plain two/.test((await R.turn(B)).text)), 'P3: …the message rides its next turn');
  const heading = AR.drainStashUnderCap(R.deliver, A, 0, () => { });
  ok(gateOf(/mode-changed/.test(heading)) && !/unreachable/.test(heading), 'P3: …the sender reads it under the held heading, never «unreachable»', heading.slice(0, 160));
  R.close();
});
await leg(87, async () => { // P3: muted, or gone from the group: the same promise, the same notice
  const R = rig('p3d');
  const g = await R.group('lane', A, [B]);
  await R.at(100); await R.say(g, A, '@beta one');
  await R.at(5100); await R.say(g, A, '@beta two');
  await R.eng.setNotify({ by: B, group: g, notify: 'mute' });
  await R.at(100000);
  ok(R.posts.length === 1 && R.owed(B).length === 0, 'P3: the member muted the group: no wake');
  ok(verdictOf(R.deliver.stashEntries(A).some((x) => /NOT sent \(mode-changed\)/.test(x.text) && /notify mode is mute now/.test(x.text) && /will not reach them/.test(x.text) && !/next turn/.test(x.text))), 'THE LAW P3: …and the sender is told, truly: a muted member reads nothing next turn', R.deliver.stashEntries(A));
  R.close();
  const Mn = rig('p3m');
  const gm = await Mn.group('lane', A, [B]);
  await Mn.eng.setNotify({ by: B, group: gm, notify: 'always' });
  await Mn.at(100); await Mn.say(gm, A, 'plain one');
  await Mn.at(5100); await Mn.say(gm, A, 'plain two');
  await Mn.eng.setNotify({ by: B, group: gm, notify: 'mention' });
  await Mn.at(100000);
  ok(Mn.posts.length === 1 && verdictOf(Mn.deliver.stashEntries(A).some((x) => /notify mode is mention now/.test(x.text) && /will not reach them/.test(x.text))), 'P3: a member who switched to mention is handed only what @names it: said as that', Mn.deliver.stashEntries(A));
  Mn.close();
  const K2 = rig('p3e');
  const g2 = await K2.group('lane', A, [B, C]);
  await K2.at(100); await K2.say(g2, A, '@beta one');
  await K2.at(5100); await K2.say(g2, A, '@beta two');
  const left = await K2.eng.leave({ by: B, group: g2 });
  ok(gateOf(left) && verdictOf(left.ok), 'P3: the member leaves the group while the wake waits', left);
  await K2.at(100000);
  ok(K2.posts.length === 1 && K2.owed(B).length === 0, 'P3: …no wake');
  ok(verdictOf(K2.deliver.stashEntries(A).some((x) => /NOT sent \(left\)/.test(x.text) && /no longer in that group/.test(x.text) && /will not reach them/.test(x.text))), 'THE LAW P3: …and the sender is told', K2.deliver.stashEntries(A));
  K2.close();
});
await leg(84, async () => { // P3: an @ stands whatever the mode, and the lead tells the truth
  const R = rig('p3b');
  const g = await R.group('lane', A, [B]);
  await R.eng.setNotify({ by: B, group: g, notify: 'always' });
  await R.at(100); await R.say(g, A, 'plain one');
  await R.at(5100); await R.say(g, A, '@beta you, by name');
  await R.at(6100); await R.say(g, A, 'plain three');
  await R.eng.setNotify({ by: B, group: g, notify: 'next-turn' });
  await R.at(100000);
  ok(R.posts.length === 2 && verdictOf(/you, by name/.test(R.posts[1].text)), 'P3: an @ still owed stands: the wake fires', R.posts.length);
  ok(gateOf(R.posts[1]) && gateOf(/^You were @mentioned \(VibeSpace held/m.test(R.posts[1].text)) && !/notify mode in this group is "always"/.test(R.posts[1].text), 'THE LAW P3: …under a lead that tells the truth', R.posts[1] && R.posts[1].text.slice(0, 160));
  R.close();
  const K2 = rig('p3c');
  const g2 = await K2.group('lane', A, [B]);
  await K2.eng.setNotify({ by: B, group: g2, notify: 'always' });
  await K2.at(100); await K2.say(g2, A, 'plain one');
  await K2.at(5100); await K2.say(g2, A, 'plain two');
  await K2.at(100000);
  ok(K2.posts.length === 2 && verdictOf(/notify mode in this group is "always"/.test(K2.posts[1].text)), 'P3: CONTROL: a member still on always is woken, the lead says so', K2.posts.length);
  K2.close();
});
await leg(85, async () => { // P6
  const R = rig('p6');
  const g = await R.group('lane', A, [B]);
  await R.at(100); await R.say(g, A, '@beta one');
  await R.at(5100); await R.say(g, A, '@beta two');
  const e = R.deliver.owedEntries(B, 'groups')[0];
  for (let i = 0; i < 29; i++) e.attempts.push({ at: R.c.now, reason: 'timeout', phase: 'connect', busy: null, late: 0, why: 'timer' });
  refusing(R, 5 * 60_000);
  await R.at(31000);
  const session = R.sessions.get('w-beta');
  for (let i = 0; i < 6; i++) { await R.deliver.noteTurnEnd(session); await R.settle(); }
  const posts = e.attempts.filter((a) => a.phase !== 'pace').length;
  ok(posts === 29, 'THE LAW P6: the file\'s trim keeps every post row (the backoff and the post limit read them)', posts);
  ok(e.attempts.length <= 31, 'P6: …the file stays bounded', e.attempts.length);
  R.close();
});
await leg(86, async () => { // P5 + P4 pure words
  const P = require(path.join(REPO, 'src/channel-policy.js'));
  const t = (k, o) => k.replace(/\{(\w+)\}/g, (_, n) => String((o || {})[n]));
  const held = P.receiptPacedText({ state: 'sending', receiptChoicePaced: 'the rule', receiptPacedMs: 25000, held: { until: 1794000000000, vendor: 'lark' } }, { t });
  ok(gateOf(/the wake follows the send if it is still running/.test(held)) && !/next message/.test(held), 'THE LAW P5: on a held send the toast says the wake follows the send, with its condition', held);
  ok(verdictOf(/may have reached it/.test(P.receiptFateText(P.receiptFateOf({ receipt: { status: 'sent' }, draftedBy: { kind: 'agent', name: 'Worker' }, receiptDelivery: { stashed: true, at: 1, wakeFell: { at: 2, why: 'may-have-landed' } } }), { t }))), 'THE LAW P4: a may-have-landed fall reads as that on the card');
});

// ── §9 ROUND 4 ─────────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('\n§9 round 4: the third acceptance\'s findings');
await leg(90, async () => { // P9: one list
  for (const [extra, want] of [[{ why: 'mode-changed', kind: 'not-reachable' }, 'mode-changed'], [{ why: 'left', kind: 'not-reachable' }, 'left'], [{ why: 'paced-out', kind: 'not-reachable' }, 'paced-out'], [{ kind: 'not-running' }, 'not-running'], [{ kind: 'spend-cap', why: 'hour-cap' }, 'spend-cap'], [{ kind: 'not-reachable', maybeDelivered: true }, 'may-have-landed'], [{ kind: 'something new' }, 'not-reachable'], [{}, 'not-reachable']]) ok(G.owedOutcome(extra) === want && verdictOf(G.AWAIT_FELL.includes(G.owedOutcome(extra))), `P9: ${JSON.stringify(extra)} ⇒ ${want}, always a row of the ONE list`, G.owedOutcome(extra));
  const eng = fs.readFileSync(path.join(REPO, 'src/server/groups-engine.js'), 'utf-8');
  const fellBody = eng.slice(eng.indexOf('function owedFell('), eng.indexOf('function tellOwnerOwedFell('));
  ok(gateOf(/const outcome = G\.owedOutcome\(extra\);/.test(fellBody)) && verdictOf(/patchAwaits\(gid, vids, \(a\) => \(\{ held: outcome, heldAt: [^}]+ \}\)\)/.test(fellBody)), 'THE LAW P9: owedFell writes only what the ONE list answers: a cause without a row cannot reach a record');
  const { pathToFileURL } = await import('node:url');
  const Wd = await import(pathToFileURL(path.join(REPO, 'src/lib/channel-words.js')).href);
  const words = (held) => Wd.awaitLineText(G.awaitState({ raw: { await: { until: T0 + 1 } } }, { heldAt: T0, held }, T0), { t: (k) => k });
  ok(gateOf(G.AWAIT_FELL.every((c) => !/wake cap/.test(words(c)))) && new Set(G.AWAIT_FELL.map(words)).size === G.AWAIT_FELL.length, 'P9: every row of the list has its own words in the window', G.AWAIT_FELL.map(words));
  const zh = fs.readFileSync(path.join(REPO, 'src/lib/i18n-zh.js'), 'utf-8'), ja = fs.readFileSync(path.join(REPO, 'src/lib/i18n-ja.js'), 'utf-8');
  ok(verdictOf(G.AWAIT_FELL.every((c) => zh.includes(JSON.stringify(words(c)) + ':') && ja.includes(JSON.stringify(words(c)) + ':'))), 'P9: …zh + ja');
});
const awaitFallLeg = async (name, change) => {
  const R = rig(name);
  const g = await R.group('pair', A, [B, C]);
  await R.at(100); await R.say(g, B, '@alpha hello');
  await R.at(1100); const q = await R.say(g, A, 'a question?', { awaitReply: true });
  await R.at(2100); await R.say(g, B, 'the answer');
  ok(R.owed(A).length === 1, `P9 (${name}): the asker's wake is parked`);
  await change(R, g);
  await R.at(200000);
  const entry = R.eng.get(g).awaits[q.message.vendorId];
  const st = G.awaitState({ raw: q.message.raw }, entry, R.c.now);
  R.close();
  return { held: entry.held, st };
};
await leg(91, async () => { // P9: the probe
  const { pathToFileURL } = await import('node:url');
  const Wd = await import(pathToFileURL(path.join(REPO, 'src/lib/channel-words.js')).href);
  const m = await awaitFallLeg('p9m', (R, g) => R.eng.setNotify({ by: A, group: g, notify: 'mute' }));
  ok(m.held === 'mode-changed' && m.st.fell === 'mode-changed', 'THE LAW P9: the asker muted: the record reads mode-changed', m);
  ok(verdictOf(/notify mode no longer asks for a wake/.test(Wd.awaitLineText(m.st, { t: (k) => k }))), 'THE LAW P9: …in the window, never «wake cap reached»', Wd.awaitLineText(m.st, { t: (k) => k }));
  const l = await awaitFallLeg('p9l', (R, g) => R.eng.leave({ by: A, group: g }));
  ok(l.held === 'left' && l.st.fell === 'left', 'THE LAW P9: the asker left: the record reads left', l);
  ok(verdictOf(/left the group/.test(Wd.awaitLineText(l.st, { t: (k) => k }))), 'THE LAW P9: …in the window, never «wake cap reached»', Wd.awaitLineText(l.st, { t: (k) => k }));
});
await leg(92, async () => { // P10
  const o = await twinLeg('p10');
  ok(o.owed === 1, 'THE LAW P10: a paced wake that arrived while its group\'s frame was on the wire, the post missed ⇒ ONE entry afterwards', o);
  ok(o.frames === 1 && o.two === 1 && o.three === 1 && !o.batch, 'THE LAW P10: the next frame carries the report ONCE, as a single-entry frame', o);
  ok(o.left === 0, 'P10: …nothing left owed', o);
  ok(o.notes === 2, 'P10: …one charge for the landed frame beside the first wake', o);
});
await leg(93, async () => { // P10: the frame landed: the newer wake is its own
  const R = rig('p10b');
  const g = await R.group('lane', A, [B]);
  await R.at(100); await R.say(g, A, '@beta one');
  await R.at(5100); await R.say(g, A, '@beta UNIQUE-TWO');
  R.answers.push(async () => { await R.say(g, A, '@beta UNIQUE-THREE'); return { ok: true, phase: 'written' }; });
  await R.at(30100);
  ok(R.owed(B).length === 1 && R.posts.length === 2, 'P10: a frame that LANDED keeps the newer wake its own (the frame carried the older words)', R.owed(B).length);
  await R.at(200000);
  const last = R.posts[R.posts.length - 1].text;
  ok(R.posts.length === 3 && gateOf(/UNIQUE-THREE/.test(last)) && !/UNIQUE-TWO/.test(last), 'P10: …it goes after the floor, carrying what the frame did not', last.slice(0, 200));
  R.close();
});
await leg(94, async () => { // P11
  for (const [label, ms] of [['59.5 min', 59.5 * 60_000], ['59.9 min', 59.9 * 60_000], ['50 min', 50 * 60_000], ['61 min', 61 * 60_000]]) {
    const o = await backlogAfterDowntime('p11-' + String(ms), ms);
    ok(o.firstMinute <= 8 && o.stamps <= 8, `THE LAW P11: a ${label} downtime: at most 8 in the first minute, no cliff at the hour`, o);
    ok(verdictOf(o.said), `P11: ${label}: said`, o);
    ok(o.finally === 11 && o.owed === 0, `P11: ${label}: all 11 within the pace`, o);
  }
});
await leg(95, async () => { // P12: the owner holds the promise
  const R = rig('p12');
  const g = await R.group('lane', A, [B]);
  const say = (text) => R.eng.post({ group: g, from: G.OWNER, text, mayWake: R.eng.pacerFor(G.OWNER) });
  await R.at(100); await say('@beta one');
  await R.at(5100); const r2 = await say('@beta two');
  ok(gateOf(r2.refused[0]) && verdictOf(r2.refused[0].parked), 'P12: sign-in off: the owner\'s second wake is parked', r2.refused);
  await R.eng.setNotify({ by: B, group: g, notify: 'mute' });
  await R.at(100000);
  const items = R.todos.snapshot().open.filter((i) => /was not woken in/.test(String(i.text)));
  ok(items.length === 1, 'THE LAW P12: the owner holds «sent when the window ends»: ONE For-you item through the real door when it falls', items.map((i) => i.text));
  const it = items[0];
  ok(gateOf(it) && gateOf(/beta was not woken in lane: its notify mode no longer asks for a wake/.test(it.text)) && gateOf(it.action) && it.action.type === 'open-channel' && it.action.convId === g, 'P12: …naming whom, where, why, opening the group', it);
  ok(gateOf(it) && gateOf(it.i18n) && it.i18n.text.key === '{member} was not woken in {group}: {why}' && it.i18n.text.params.why.key === 'its notify mode no longer asks for a wake', 'P12: …as an i18n key', it && it.i18n);
  const zh = fs.readFileSync(path.join(REPO, 'src/lib/i18n-zh.js'), 'utf-8');
  ok(gateOf(it) && gateOf(zh.includes(JSON.stringify(it.i18n.text.key) + ':')) && gateOf(zh.includes(JSON.stringify(it.i18n.text.params.why.key) + ':')) && verdictOf(zh.includes(JSON.stringify(it.i18n.detail[0].key) + ':')), 'P12: …zh has every word of it');
  ok(verdictOf(/1 will not reach them: beta/.test(String(it && it.detail))), 'P12: …and says what is true about the message (a muted member reads nothing)', it && it.detail);
  ok(R.deliver.stashEntries(G.OWNER).length === 0, 'P12: …no stash queue under the owner\'s id');
  R.close();
});
await leg(96, async () => { // P12: an agent sender is not filed for, the spend's item stays the guard's
  const R = rig('p12b');
  const g = await R.group('lane', A, [B]);
  await R.at(100); await R.say(g, A, '@beta one');
  await R.at(5100); await R.say(g, A, '@beta two');
  await R.eng.setNotify({ by: B, group: g, notify: 'mute' });
  await R.at(100000);
  ok(gateOf(R.todos.snapshot().open.every((i) => !/woken in/.test(String(i.text)))) && verdictOf(R.deliver.stashEntries(A).some((x) => /NOT sent/.test(x.text))), 'P12: CONTROL: an agent sender hears it on its next turn, no For-you item');
  R.close();
  const refuse = new Set();
  const S = rig('p12c', { refuse });
  const g2 = await S.group('lane', A, [B]);
  const say = (text) => S.eng.post({ group: g2, from: G.OWNER, text, mayWake: S.eng.pacerFor(G.OWNER) });
  await S.at(100); await say('@beta one');
  await S.at(5100); await say('@beta two');
  refuse.add(B);
  await S.at(100000);
  ok(S.owed(B).length === 0 && verdictOf(S.todos.snapshot().open.every((i) => !/woken in/.test(String(i.text)))), 'P12: CONTROL: a spend refusal files no item here: the guard\'s is the owner\'s');
  S.close();
});

// ── §10 ROUND 5 ────────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('\n§10 round 5: the fourth acceptance\'s findings');
const everyoneStopped = (R, keep) => { for (const [wid, s] of [...R.sessions]) if (s.claudeSessionId !== keep) R.sessions.delete(wid); };
await leg(100, async () => { // P13 (1): an agent's --wake to 30 stopped members, 10 receipts waiting
  const R = rig('p13a', { peerOf: () => null });
  const members = Object.keys(NAMES).filter((c) => c !== A).slice(0, 30);
  const g = await R.group('big', A, members);
  await R.at(100);
  for (let i = 0; i < 10; i++) R.deliver.stashFor(A, { source: 'channel-receipt', kind: 'notification', fromName: 'Channels · Outbox', text: `receipt ${i}`, ref: `p-${i}`, held: { kind: 'notice', why: 'paced' } });
  everyoneStopped(R, A);
  const r = await R.say(g, A, 'everyone, wake', { wake: true });
  const parkedNow = members.reduce((n, m) => n + R.owed(m).length, 0);
  ok(parkedNow === 0, 'THE LAW P13: a target that is not running is NEVER parked', parkedNow);
  ok(gateOf(r.refused.every((x) => !x.parked)) && !r.refused.some((x) => /sent in/.test(x.reason)), 'THE LAW P13: …nobody is promised «sent in N s»', r.refused.slice(0, 2));
  ok(r.refused.filter((x) => /^not running — rides its next turn/.test(x.reason)).length === 22, 'P13: …the pace\'s refusals are answered at once with the truth', r.refused.slice(-1));
  await R.at(2 * 3600_000);
  const stash = R.deliver.stashEntries(A);
  ok(stash.filter((x) => /NOT sent/.test(x.text)).length === 0, 'THE LAW P13: no fall, no notice', stash.length);
  ok(stash.filter((x) => /^receipt \d/.test(x.text)).length === 10, 'THE LAW P13: all 10 real receipts kept', stash.length);
  R.close();
});
await leg(101, async () => { // P13 (2): the owner's wake of 31 stopped members
  const R = rig('p13b', { peerOf: () => null });
  const members = Object.keys(NAMES).filter((c) => c !== A).slice(0, 31);
  const g = await R.group('big', A, members);
  everyoneStopped(R, A);
  await R.at(100);
  const r = await R.eng.post({ group: g, from: G.OWNER, text: 'everyone, wake', wake: true, mayWake: R.eng.pacerFor(G.OWNER) });
  ok(verdictOf(r.refused.every((x) => !x.parked)), 'P13: the owner\'s wake of stopped members parks nothing', r.refused.length);
  await R.at(2 * 3600_000);
  ok(R.todos.snapshot().open.filter((i) => /woken in|wakes in/.test(String(i.text))).length === 0, 'THE LAW P13: no For-you flood: nothing fell, nothing filed', R.todos.snapshot().open.length);
  const next = R.todos.add('channels', { origin: 'channels', text: 'the next channels item', urgency: 'normal', by: 'agent', sessionName: 'Channels' });
  ok(gateOf(next) && verdictOf(next.id), 'P13: …the channels bucket still takes the next item');
  R.close();
});
const fallsFold = async (name, from) => {
  let live = true;
  const R = rig(name, { peerOf: (cid) => (live ? { name: cid, socketPath: '/dev/null' } : null) });
  const members = Object.keys(NAMES).filter((c) => c !== A).slice(0, 14);
  const g = await R.group('wide', A, members);
  let at = 100;
  const say = (text) => (from === G.OWNER ? R.eng.post({ group: g, from, text, mayWake: R.eng.pacerFor(from) }) : R.say(g, from, text));
  for (const m of members) { at += 10; await R.at(at); await say(`@${NAMES[m]} go`); }
  const parked = members.reduce((n, m) => n + R.owed(m).length, 0);
  live = false; everyoneStopped(R, A);
  await R.at(200000);
  return { R, parked, members };
};
await leg(102, async () => { // P13: running at the park, gone at the attempt: ONE line
  const { R, parked } = await fallsFold('p13c', A);
  ok(parked === 6, 'P13: 8 woken, 6 parked while the targets ran', parked);
  const notices = R.deliver.stashEntries(A).filter((x) => /NOT sent/.test(x.text));
  ok(notices.length === 1, 'THE LAW P13: six falls for one sender are ONE line in its stash', notices.map((x) => x.text.slice(0, 80)));
  const n = notices[0];
  ok(gateOf(n) && verdictOf(/^6 of your wakes were NOT sent \(not-running ×6\)/.test(n.text)), 'P13: …the count and the reasons counted', n && n.text);
  ok(gateOf(n) && gateOf(/\+1 more/.test(n.text)) && verdictOf(/next turn \(free\)/.test(n.text)), 'P13: …names bounded, the fate said', n && n.text);
  ok(gateOf(n) && n.kind === 'notification' && n.held.kind === 'not-reachable' && verdictOf(String(n.held.why).startsWith('paced')), 'P13: …on the not-reachable road, under the held heading', n && n.held);
  R.close();
});
await leg(103, async () => { // P13: the owner's falls: ONE item naming the count
  const { R, parked } = await fallsFold('p13d', G.OWNER);
  ok(parked === 6, 'P13: the owner: 6 parked', parked);
  const items = R.todos.snapshot().open.filter((i) => /woken in|wakes in/.test(String(i.text)));
  ok(items.length === 1, 'THE LAW P13: ONE For-you item, however many fell', items.map((i) => i.text));
  const it = items[0];
  ok(gateOf(it) && gateOf(/^6 of your wakes in wide were not sent: /.test(it.text)) && it.i18n.text.key === '{n} of your wakes in {group} were not sent: {members}' && it.i18n.text.params.n === 6, 'P13: …naming the count', it && it.text);
  ok(gateOf(it) && verdictOf(/6 — its conversation is not running/.test(String(it.detail))), 'P13: …the reasons counted', it && it.detail);
  const zh = fs.readFileSync(path.join(REPO, 'src/lib/i18n-zh.js'), 'utf-8'), ja = fs.readFileSync(path.join(REPO, 'src/lib/i18n-ja.js'), 'utf-8');
  ok(gateOf(it) && verdictOf([it.i18n.text.key, ...it.i18n.detail.map((l) => l.key)].every((k) => zh.includes(JSON.stringify(k) + ':') && ja.includes(JSON.stringify(k) + ':'))), 'P13: …zh + ja have every word of it');
  R.todos.setStatus(it.id, 'done', 'user');
  R.close();
});
await leg(104, async () => { // P14: an awaited reply to a mention-mode asker, paced
  const R = rig('p14');
  const g = await R.group('pair', A, [B]);
  await R.eng.setNotify({ by: A, group: g, notify: 'mention' });
  await R.at(100); await R.say(g, B, '@alpha first ping');
  await R.at(1000); const q = await R.say(g, A, 'a question?', { awaitReply: true });
  await R.at(5000); const a = await R.say(g, B, 'the answer, no at');
  ok(a.awaited.length === 1 && a.awaited[0].held === 'paced' && R.owed(A).length === 1, 'P14: the reply\'s wake is parked', a.awaited);
  await R.at(100000);
  const frame = R.posts.filter((p) => p.cid === A).pop();
  ok(gateOf(frame) && gateOf(/the answer, no at/.test(frame.text)) && verdictOf(/\[await\]/.test(frame.text)), 'THE LAW P14: the awaited reply REACHES the asker whatever its mode', frame && frame.text.slice(0, 200));
  const st = G.awaitState({ raw: q.message.raw }, R.eng.get(g).awaits[q.message.vendorId], R.c.now);
  ok(st.state === 'woke', 'P14: …the record reads «woke»', st);
  R.close();
});
await leg(105, async () => { // P14: the same on the unpaced road
  const R = rig('p14b');
  const g = await R.group('pair', A, [B]);
  await R.eng.setNotify({ by: A, group: g, notify: 'mention' });
  await R.at(1000); const q = await R.say(g, A, 'a question?', { awaitReply: true });
  await R.at(5000); await R.say(g, B, 'the answer, no at');
  const frame = R.posts.filter((p) => p.cid === A).pop();
  ok(gateOf(frame) && verdictOf(/the answer, no at/.test(frame.text)), 'P14: the unpaced road says the same: delivery never depends on the timing', R.posts);
  ok(G.awaitState({ raw: q.message.raw }, R.eng.get(g).awaits[q.message.vendorId], R.c.now).state === 'woke', 'P14: …«woke»');
  R.close();
});
const awaitTwin = async (name, DELIVER = DELIVER0) => {
  const R = rig(name, { DELIVER });
  const g = await R.group('pair', A, [B]);
  await R.at(100); await R.say(g, B, '@alpha hello');
  await R.at(1100); const q = await R.say(g, A, 'a question?', { awaitReply: true });
  await R.at(2100); await R.say(g, B, 'the answer');
  R.answers.push(async () => { await R.say(g, B, '@alpha a plain mention, on the wire'); return { ok: false, reason: 'timeout', phase: 'connect', transient: true, elapsedMs: 5003 }; });
  await R.at(30100);
  const owed = R.owed(A)[0] || null;
  const before = R.posts.length;
  await R.at(200000);
  const frame = R.posts[before] ? R.posts[before].text : '';
  const out = { n: owed ? R.owed(A).length : 0, why: owed && owed.meta.why, vids: owed ? owed.meta.vids.length : 0, frame: frame.slice(0, 80), state: G.awaitState({ raw: q.message.raw }, R.eng.get(g).awaits[q.message.vendorId], R.c.now).state };
  R.close();
  return out;
};
await leg(106, async () => { // P15
  const o = await awaitTwin('p15');
  ok(o.why === 'await' && o.vids === 1, 'THE LAW P15: the fold keeps the await: why, its row', o);
  ok(gateOf(/^\[await\]/.test(o.frame)) && o.state === 'woke', 'THE LAW P15: the frame says [await], the record reads «woke»', o);
  const Ms2 = mutantCopies('pwr-p15', REPO);
  const src = fs.readFileSync(path.join(REPO, 'src/server/conversation-deliver.js'), 'utf-8');
  const anchor = "first.meta = h && typeof h.merge === 'function' ? h.merge(first.meta, e.meta) : e.meta;";
  if (!src.includes(anchor)) throw new Error('control anchor moved: the fold');
  const CDm = Ms2.load('src/server/conversation-deliver.js', editAnchor(src, anchor, 'first.meta = e.meta;', "src/server/conversation-deliver.js"), 'no-merge-in-fold');
  const m = await awaitTwin('p15m', CDm);
  ok(m.why !== 'await' && !/^\[await\]/.test(m.frame) && m.vids === 0 && m.state === 'woke', '(xvii) CONTROL: without the producer\'s merge the frame says «@mentioned» and is nobody\'s awaited reply (the record reads «woke» by what that frame held: wokeWith)', m);
});

// ── §11 ROUND 6 ────────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('\n§11 round 6: the fifth acceptance\'s findings');
/** P16's measured shape: the server dies while beta's paced frame is on the wire; gamma's parked wake then falls not-running after the reboot */
const mayLandedFold = async (name, from) => {
  const c = { now: T0, timers: [] };
  const R1 = rig(name, { shared: c });
  const g = await R1.group('lane', A, [B, C]);
  const say = (t) => (from === G.OWNER ? R1.eng.post({ group: g, from, text: t, mayWake: R1.eng.pacerFor(from) }) : R1.say(g, from, t));
  await R1.at(100); await say('@beta @gamma one');
  await R1.at(5100); await say('@beta @gamma two');
  await R1.diesPosting(30100);
  const R2 = rig(name + '-2', { shared: c, dir: R1.dataDir, peerOf: (cid) => (cid === B ? { name: cid, socketPath: '/dev/null' } : null) });
  R2.sessions.delete('w-gamma');
  await R2.advanceTo(T0 + 200000);
  return R2;
};
await leg(110, async () => { // P16: the agent's line
  const R = await mayLandedFold('p16a', A);
  const notices = R.deliver.stashEntries(A).filter((x) => /wake/.test(x.text));
  ok(notices.length === 1, 'P16: one line for the two falls', notices.map((x) => x.text));
  const t = notices[0] ? notices[0].text : '';
  ok(gateOf(/1 of your wakes may have been woken already/.test(t)) && gateOf(/beta/.test(t)) && verdictOf(/Waking them again may start a second turn/.test(t)), 'THE LAW P16: the fold keeps the may-have-landed truth, in its own words', t);
  ok(gateOf(/1 of your wakes was NOT sent \(not-running ×1\): gamma/.test(t)) && !/NOT sent[^.]*may-have-landed/.test(t), 'THE LAW P16: …the sure miss is counted apart, never «NOT sent» about beta', t);
  ok(!/send again/.test(t) && verdictOf(/before you wake anyone again/.test(t)), 'THE LAW P16: «send again» is said only when every fall is a sure miss', t);
  R.close();
});
await leg(111, async () => { // P16: the owner's item
  const R = await mayLandedFold('p16b', G.OWNER);
  const items = R.todos.snapshot().open.filter((i) => /woken|not sent/.test(String(i.text)));
  ok(items.length === 1, 'P16: one item for the group', items.map((i) => i.text));
  const it = items[0];
  ok(gateOf(it) && verdictOf(/^1 of your wakes in lane may have been woken, 1 not sent: /.test(it.text)), 'THE LAW P16: the owner\'s title keeps both truths', it && it.text);
  ok(gateOf(it) && verdictOf(/may already have reached beta, so waking them again may start a second turn/.test(String(it.detail))), 'THE LAW P16: …and the warning stays', it && it.detail);
  const zh = fs.readFileSync(path.join(REPO, 'src/lib/i18n-zh.js'), 'utf-8'), ja = fs.readFileSync(path.join(REPO, 'src/lib/i18n-ja.js'), 'utf-8');
  ok(gateOf(it) && verdictOf([it.i18n.text.key, ...it.i18n.detail.map((l) => l.key)].every((k) => zh.includes(JSON.stringify(k) + ':') && ja.includes(JSON.stringify(k) + ':'))), 'P16: …zh + ja have every word of it', it && it.i18n);
  R.close();
});
await leg(112, async () => { // the line says which commands it spans
  let live = true;
  const R = rig('cmds', { peerOf: (cid) => (live ? { name: cid, socketPath: '/dev/null' } : null) });
  const g1 = await R.group('first', A, [B]);
  const g2 = await R.group('second', A, [C]);
  await R.at(100); await R.say(g1, A, '@beta one'); await R.say(g2, A, '@gamma one');
  await R.at(5100); await R.say(g1, A, '@beta two'); await R.say(g2, A, '@gamma two');
  live = false; everyoneStopped(R, A);
  await R.at(100000);
  const t = (R.deliver.stashEntries(A).find((x) => /NOT sent/.test(x.text)) || {}).text || '';
  ok(gateOf(/^2 of your wakes were NOT sent/.test(t)) && verdictOf(/They came from 2 of your messages, the newest in group "(first|second)"\./.test(t)), 'THE LAW (fold): the line says which commands it spans: the count + the newest', t);
  R.close();
});
await leg(113, async () => { // P17
  const { TEXT_MAX } = require(path.join(REPO, 'src/user-todos.js'));
  const R = rig('p17');
  const it = R.todos.add('channels', { origin: 'channels', text: 'short', urgency: 'normal', by: 'agent', sessionName: 'Channels' });
  const lone = /[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/;
  for (const before of [TEXT_MAX - 1, TEXT_MAX - 2, TEXT_MAX - 3]) {
    const r = R.todos.redrawItem((i) => i.id === it.id, { text: 'a'.repeat(before) + '😀' + 'b'.repeat(20), detail: 'd' });
    const now = R.todos.get(it.id).text;
    ok(gateOf(r.ok) && now.length <= TEXT_MAX && !lone.test(now), `THE LAW P17: an item's text cap never splits a character (an emoji at ${before})`, now.slice(-6));
  }
  const src = fs.readFileSync(path.join(REPO, 'src/user-todos.js'), 'utf-8');
  const body = src.slice(src.indexOf('  redrawItem(pred'), src.indexOf('  _save() {'));
  ok(gateOf(/it\.text = (clipText|clip)\(text\.trim\(\), TEXT_MAX\);/.test(body)) && !/it\.text = [^;]*\.slice\(/.test(body), 'P17: …through the file\'s own cut, not a new slice (`clipText` here; when artifacts-by-intent lands, its `clip`: the one-clip law wins)');
  R.close();
});
const liveNoLane = async (name, setup, words) => {
  const R = rig(name, { peerOf: () => null });
  const members = [B, C, D, E, F, H, I, J, K];
  const g = await R.group('wide', A, members);
  setup(R.sessions.get('w-beta'));
  for (const [wid, x] of [...R.sessions]) if (x.claudeSessionId !== A && x.claudeSessionId !== B) R.sessions.delete(wid);
  await R.at(100);
  const first = await R.say(g, A, '@beta granted');
  const others = [C, D, E, F, H, I, J].map((m) => NAMES[m]);
  for (let i = 0; i < 7; i++) { await R.at(200 + i * 10); await R.say(g, A, `@${others[i]} go`); }
  await R.at(40000);   // the pair's floor passed; the sender's minute is still spent
  const paced = await R.say(g, A, '@beta over the minute');
  const out = { first: first.refused[0] && first.refused[0].reason, paced: paced.refused[0] && paced.refused[0].reason, parked: paced.refused[0] && !!paced.refused[0].parked, owed: R.owed(B).length };
  R.close();
  return out;
};
await leg(114, async () => { // P18
  const o = await liveNoLane('p18a', (s) => { s.backend = 'opencode'; });
  ok(verdictOf(/running, but its agent takes no message mid-session/.test(o.first)), 'P18: a live stash-only target, the unpaced road: its true words', o.first);
  ok(verdictOf(/^this conversation is running, but its agent takes no message mid-session — rides its next turn \(rate floor/.test(o.paced)), 'THE LAW P18: the paced road says the same, never «not running»', o.paced);
  ok(!o.parked && o.owed === 0, 'P18: …and it is not parked: nothing could fire', o);
  const c = await liveNoLane('p18b', (s) => { s.backend = 'codex'; s.mode = 'terminal'; s.pty = { write() { } }; });
  ok(gateOf(/running in a terminal/.test(c.paced)) && !/^not running/.test(c.paced), 'THE LAW P18: a live codex terminal too', c.paced);
});
await leg(115, async () => { // P19: per group, naming the unreachable
  let live = true;
  const R = rig('p19', { peerOf: (cid) => (live ? { name: cid, socketPath: '/dev/null' } : null) });
  const g1 = await R.group('first', A, [B, C]);
  const g2 = await R.group('second', A, [D, E]);
  const say = (g, t) => R.eng.post({ group: g, from: G.OWNER, text: t, mayWake: R.eng.pacerFor(G.OWNER) });
  await R.at(100); await say(g1, '@beta @gamma one'); await say(g2, '@delta @eps one');
  await R.at(5100); await say(g1, '@beta @gamma two'); await say(g2, '@delta @eps two');
  await R.eng.leave({ by: D, group: g2 });
  live = false; everyoneStopped(R, A);
  await R.at(100000);
  const items = R.todos.snapshot().open.filter((i) => /wakes in|woken in/.test(String(i.text)));
  ok(items.length === 2, 'THE LAW P19: one item per group', items.map((i) => i.text));
  const first = items.find((i) => i.action.convId === g1), second = items.find((i) => i.action.convId === g2);
  ok(gateOf(first) && gateOf(/in first/.test(first.text)) && gateOf(second) && verdictOf(/in second/.test(second.text)), 'THE LAW P19: each names its group, and pressing it opens that group', items.map((i) => [i.text, i.action.convId]));
  ok(gateOf(second) && gateOf(/1 will not reach them: delta/.test(String(second.detail))) && verdictOf(/1 reach them on their next turn/.test(String(second.detail))), 'THE LAW P19: …and which message will never be read', second && second.detail);
  R.close();
});
await leg(116, async () => { // P19: the bucket stays bounded
  let live = true;
  const R = rig('p19b', { peerOf: (cid) => (live ? { name: cid, socketPath: '/dev/null' } : null) });
  const members = [B, C, D, E, F, H, I];
  const gs = [];
  for (let i = 0; i < members.length; i++) gs.push(await R.group('g' + i, A, [members[i]]));
  const say = (g, t) => R.eng.post({ group: g, from: G.OWNER, text: t, mayWake: R.eng.pacerFor(G.OWNER) });
  await R.at(100);
  for (let i = 0; i < members.length; i++) await say(gs[i], `@${NAMES[members[i]]} one`);
  await R.at(5100);
  for (let i = 0; i < members.length; i++) await say(gs[i], `@${NAMES[members[i]]} two`);
  live = false; everyoneStopped(R, A);
  await R.at(100000);
  const items = R.todos.snapshot().open.filter((i) => /wakes in|woken in/.test(String(i.text)));
  ok(items.length === 5, 'P19: seven groups fell: at most 5 items, the bucket is a person\'s attention', items.length);
  ok(verdictOf(items.some((i) => /More fell in other groups: g5 \(1\), g6 \(1\)/.test(String(i.detail)))), 'P19: …the newest names the others', items.map((i) => i.detail));
  R.close();
});
await leg(117, async () => { // P20 (a): the next-turn road
  let live = true;
  const R = rig('p20a', { peerOf: (cid) => (live ? { name: cid, socketPath: '/dev/null' } : null) });
  const g = await R.group('pair', A, [B]);
  await R.eng.setNotify({ by: A, group: g, notify: 'mention' });
  await R.at(1000); const q = await R.say(g, A, 'a question?', { awaitReply: true });
  live = false; R.sessions.delete('w-alpha');
  await R.at(5000); const a = await R.say(g, B, 'THE-ANSWER no at');
  ok(gateOf(a.awaited[0]) && a.awaited[0].held === 'not-running', 'P20: the asker stopped: the record says so', a.awaited);
  const rep = await R.turn(A);
  ok(verdictOf(/THE-ANSWER/.test(rep.text)), 'THE LAW P20: the awaited reply reaches a mention-mode asker on the NEXT-TURN road', rep.text);
  await sleep(2);
  const st = G.awaitState({ raw: q.message.raw }, R.eng.get(g).awaits[q.message.vendorId], R.c.now);
  ok(st.state === 'answered', 'P20: …and the record no longer says «held»', st);
  R.close();
  const K2 = rig('p20c');
  const g2 = await K2.group('pair', A, [B]);
  await K2.eng.setNotify({ by: A, group: g2, notify: 'mention' });
  await K2.at(1000); await K2.say(g2, B, 'not for alpha');
  ok(!/not for alpha/.test((await K2.turn(A)).text), 'P20: CONTROL: with no await a mention member is still handed only what @names it');
  K2.close();
});
await leg(118, async () => { // P20 (b): a stopped asker under the pace
  let live = true;
  const R = rig('p20b', { peerOf: (cid) => (live ? { name: cid, socketPath: '/dev/null' } : null) });
  const g = await R.group('pair', A, [B]);
  await R.at(100); await R.say(g, B, '@alpha hello');
  await R.at(1100); const q = await R.say(g, A, 'a question?', { awaitReply: true });
  live = false; R.sessions.delete('w-alpha');
  await R.at(2100); const a = await R.say(g, B, 'the answer');
  ok(gateOf(a.awaited[0]) && a.awaited[0].held === 'not-running' && R.owed(A).length === 0, 'P20: a stopped asker under the pace: not parked, the true cause on the record', a.awaited);
  const st = G.awaitState({ raw: q.message.raw }, R.eng.get(g).awaits[q.message.vendorId], R.c.now);
  const { pathToFileURL } = await import('node:url');
  const Wd = await import(pathToFileURL(path.join(REPO, 'src/lib/channel-words.js')).href);
  const line = Wd.awaitLineText(st, { t: (k) => k });
  ok(gateOf(/was not running/.test(line)) && !/wake cap/.test(line), 'THE LAW P20: the line says «not running», never «wake cap reached»', line);
  R.close();
});
await leg(119, async () => { // the older words
  const words = fs.readFileSync(path.join(REPO, 'src/lib/channel-words.js'), 'utf-8');
  ok(gateOf(/\{n\} wake\(s\) not sent \(not billed — they get it next turn\)/.test(words)) && !/refused by the spend guard/.test(words), 'the owner\'s echo no longer blames the spend guard for a pace\'s or a stopped target\'s refusal');
});
// r12010 F6 (3) (lane bl-accounts, B-4373 U2's follow): A PEER MESSAGE HELD WHILE A CONVERSATION IS MOVED IS NEVER LOST. The move's hold
// (session._moveHold, src/server/conversation-move.js) gives a LIVE Antigravity conversation no frame (src/server/conversation-deliver.js
// findRpcPeer) and the group's marker stays where it was (groups-engine wakeOnce marks only a landed wake): no retry fires at the lift —
// the group's record keeps it, and once the hold is off the NEXT wake's report carries the held message ITSELF, once (never only the new
// one), and the member's next turn does not hand it again. RED: a copy whose wake marks the report on a miss too (the held message lost)
const movingHeld = async (GE) => {
  const R = rig('moving-held', { peerOf: (cid) => (cid === B ? null : { name: cid, socketPath: '/dev/null' }), ...(GE ? { GE } : {}) });   // an Antigravity conversation has no CLI inbox (rung 1): its lane is the wrapper's frame
  const frames = [];
  fs.mkdirSync(path.join(R.dataDir, 'session-buffers'), { recursive: true });
  fs.writeFileSync(path.join(R.dataDir, 'session-buffers', 'w-beta.json'), JSON.stringify({ pid: process.pid, startedAt: T0, mode: 'chat', backend: 'antigravity', sessionId: B, caps: { peerMessage: true } }));
  const sB = { backendSessionId: B, name: 'beta', mode: 'chat', backend: 'antigravity', host: null, socketPath: path.join(R.dataDir, 'sockets', 'cw-w-beta'), pty: { write: (s) => frames.push(s) }, _isStreaming: false, _turnStateSeen: true };
  R.sessions.set('w-beta', sB);
  sB._moveHold = { to: 'agy-bbbbbbbbbbbb', at: T0 };
  const g = await R.group('mv', A, [B]);
  await R.at(1000); await R.say(g, A, '@beta HELD-WHILE-MOVING');
  const whileHeld = frames.length;
  delete sB._moveHold;
  await R.at(70000); await R.say(g, A, '@beta AFTER-LIFT');
  const texts = frames.map((f) => { try { return String(JSON.parse(f).text || ''); } catch { return String(f); } });
  const rep = await R.turn(B);
  R.close();
  return { whileHeld, frames: frames.length, held: texts.join('\n').split('HELD-WHILE-MOVING').length - 1, after: texts.some((x) => x.includes('AFTER-LIFT')), again: /HELD-WHILE-MOVING/.test(String(rep.text || '')) };
};
await leg(120, async () => {
  const BC = require(path.join(REPO, 'src/backend-caps.js'));
  const o = await movingHeld(null);
  ok(gateOf(BC.capsOf('antigravity').peerDelivery === 'rpc-queue') && o.whileHeld === 0 && o.frames === 1 && o.held === 1 && o.after && !o.again,
    'r12010 F6 (3): a peer message sent while the conversation is MOVED takes no frame; once the hold is off the NEXT wake\'s frame carries the held message ITSELF, once, beside the new one — and the next turn does not hand it again (never lost, never twice)', o);
  const Ms3 = mutantCopies('pwr-moving', REPO);
  const gePath = 'src/server/groups-engine.js', geSrc = fs.readFileSync(path.join(REPO, gePath), 'utf-8');
  const anchor = '(log.info || log.log || (() => {})).call(log, `[groups] wake of ${member.slice(0, 8)} in ${gid} (${why}) not delivered:';
  if (!geSrc.includes(anchor)) throw new Error('control anchor moved: the wake\'s miss line');
  const GEm = Ms3.load(gePath, editAnchor(geSrc, anchor, 'await markReported(gid, member, rep.upTo); ' + anchor, gePath), 'marked-on-miss');
  const m = await movingHeld(GEm);
  ok(m.whileHeld === 0 && m.held === 0, '(F6 3) CONTROL: a copy whose wake marks the report on a miss too — the held message never reaches the conversation (lost)', m);
});

console.log(`\n${pass} passed, ${fail} failed${unformedTail()}`);   // r10947: a landing NOT FORMED is counted here
process.exit(fail ? 1 : 0);
