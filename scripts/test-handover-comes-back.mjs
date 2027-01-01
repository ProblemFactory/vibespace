#!/usr/bin/env node
// test-handover-comes-back — THE LOOK THAT COMES BACK FOR WHAT AN ANSWER HELD (主开发 r15703, lane bl-fleet; the law of src/turn-carry.js): section ⑦ of
// test-handover-claimed-words, moved word for word (lane bl-ci, 主开发 r18795 / r19257: that suite read 11.3 s of a quick test's ten). FAST, in-process, one world:
// scripts/lib/handover-claimed-world.mjs —
// the REAL routes, deliverer, jobs engine, hand-over view and resume line over scratch folders. Words told by an answer whose confirm is still to come are CLAIMED: a hand-over passes them by.
//   ⑦ coming back costs nothing it should not (the unit's second read): a frame the agent hands back is not posted again while another word is
//     looked after, by the look or after a press, nor once an answer has told it; a frame that may have landed is not posted again; the word a frame
//     comes back for fits it first, what does not fit rides the next prompt; a press on its way ends neither the looks nor a turn's end's care; looks that have stepped out are
//     brought forward; only what a road passed by is come back for, never what a later answer holds; a conversation
//     that runs and takes no post is looked at twelve times, not for ever. REDS: each rule cut
// Run: node scripts/test-handover-comes-back.mjs
import './scratch.mjs';
import { ok, report, SP, SH, copyOf, until, CID, MIN, STORES, oneOf, times, lost, run, AGAIN, OWED, STAYS_LEFT, NOT_ASKED, over, leftAlone } from './lib/handover-claimed-world.mjs';

console.log('⑦ what coming back must not cost');
await run('⑦ handed back', async () => {
  const go = (S) => over('back', S, async (H, minutes, form) => {
    H.goLive(); STORES.notice.put(H, 'WORD-HELD', OWED); const a = await H.answer(); STORES.notice.put(H, 'WORD-FREE', OWED); H.strip(); await H.looks();
    form(H.posts.length === 1 && times(H.posts, 'WORD-FREE') === 1 && times(H.posts, 'WORD-HELD') === 0, 'the free notice is posted, the held one passed by');
    form(H.view.restoreHandedOver(CID, H.posts[0], { kind: 'notification' }) === 1, 'the agent hands the frame back, and its notice waits again');
    await minutes(3); const held = H.posts.length; await H.confirm(a.delivery); await minutes(3);
    return { held, posts: H.posts.length, units: H.units.join(), left: STORES.notice.all(H).length, looks: H.later.length };
  });
  const x = await go(SH), again = await go(copyOf(SP, [['const owed = owedOf(cid).filter(pastQuiet(cid));', 'const owed = owedOf(cid);']], 'a look takes a notice handed back')), after = await go(copyOf(SP, [['if (!owedOf(cid).length && !owedHeld(cid).length) wakeQuiet.delete(cid);', 'wakeQuiet.delete(cid);']], 'the end of the looks forgets that it was handed back'));
  ok(x.held === 1 && x.posts === 1 && x.units === 'stash-reachable' && x.left === 1 && x.looks === 0, 'a frame handed back while another notice is looked after: not posted again, then or after the confirm; one unit, it rides the next prompt', x);
  ok(again.held > 1, 'RED CONTROL (a look takes what was handed back): posted again while the other one is held, billed', again);
  ok(after.held === 1 && after.posts === 2, 'RED CONTROL (the looks end and forget it): posted again once the other one is confirmed', after);
});
await run('⑦ handed back after a press', async () => {
  const go = (S) => over('backpress', S, async (H, minutes, form) => {
    await leftAlone(H, form); const r = await H.press(); await H.quiet(); form(r.ok === true && H.posts.length === 1, 'the press hands the freed word over');
    form(H.view.restoreHandedOver(CID, H.posts[0], { kind: 'notification' }) === 1, 'the agent hands the frame back, and its word waits again');
    await minutes(3); return { posts: H.posts.length, units: H.units.join(), left: STORES.message.all(H).length };
  });
  const x = await go(SH), red = await go(copyOf(SP, [STAYS_LEFT, NOT_ASKED], 'a word handed over stays left'));
  ok(x.posts === 1 && x.units === 'stash-handover' && x.left === 1, 'a press hands over the word that was left, and the agent hands it back: no look posts it again', x);
  ok(red.posts === 2, 'RED CONTROL (what was handed over stays left): the next look posts it again, billed', red);
});
await run('⑦ a press on its way at a look', async () => {
  const go = (S) => over('inflight', S, async (H, minutes, form) => {
    await leftAlone(H, form); let open; H.gate.hold = new Promise((r) => { open = r; }); H.gate.misses = true;
    const p = H.press(); await until(() => H.gate.held, 'the press\'s post is on its way'); H.c.now += MIN;
    const mark = String((oneOf(STORES.message.all(H), 'WORD-LEFT') || {}).ho || ''); for (const t of H.later.splice(0)) await t.fn();
    open(); H.gate.hold = null; const r = await p; await H.quiet(); H.gate.misses = false; form(mark.startsWith('ho-') && r.code === 'unreachable' && H.posts.length === 0, `the look came while the press held the word, and the press failed (${mark.slice(0, 3)}, ${r.code})`);
    await minutes(3); return { posts: H.posts.length, units: H.units.join(), left: STORES.message.all(H).length };
  });
  const x = await go(SH), red = await go(copyOf(SP, [['    return leftOf(cid).length > 0;', '    return leftOf(cid).some((e) => e.ho === CLAIM_TAG);']], 'only an answer\'s claim keeps the looks'));
  ok(x.posts === 1 && x.units === 'stash-handover,stash-reachable' && x.left === 0, 'a look while a press is on its way, and the press fails: the looks go on, the word is handed once', x);
  ok(red.posts === 0 && red.left === 1, 'RED CONTROL (only an answer\'s claim keeps the looks): they end at the press, and the word waits for a prompt nobody types', red);
});
await run('⑦ a frame that may have landed', async () => {
  const MAYBE = "if (r && (r.ok || r.unanswered || (r.phase === 'write' && r.reason === 'timeout'))) stillLeft(";
  const go = (S, reason = 'timeout') => over('unsure', S, async (H, minutes, form) => {
    await leftAlone(H, form); H.gate.unsure = reason; const r = await H.press(); await H.quiet(); H.gate.unsure = null; form(r.code === 'unreachable' && H.posts.length === 1, `the press's frame is on the wire, and no answer comes (${r.code})`);
    await minutes(3); return { posts: H.posts.length, units: H.units.join(), left: STORES.message.all(H).length };
  });
  const x = await go(SH), red = await go(copyOf(SP, [[MAYBE, 'if (r && r.ok) stillLeft(']], 'a written frame reads as never sent'));
  ok(x.posts === 1 && x.units === 'stash-handover' && x.left === 1, 'a press writes the frame and hears no answer: it may have landed, no look posts it again, it rides the next prompt', x);
  ok(red.posts === 2, 'RED CONTROL (a written frame reads as never sent): the next look posts it again, billed', red);
  const closed = await go(SH, 'socket closed before the frame was written'), any = await go(copyOf(SP, [[MAYBE, "if (r && (r.ok || r.unanswered || r.phase === 'write')) stillLeft("]], 'any failure of the write reads as landed'), 'socket closed before the frame was written');
  ok(closed.posts === 2 && closed.left === 0, 'the socket closes in the middle of the write: nothing landed, the next look hands the word over', closed);
  ok(any.posts === 1 && any.left === 1, 'RED CONTROL (any failure of the write reads as landed): the word waits for a prompt nobody types', any);
});
await run('⑦ handed back, then told by the next answer', async () => {
  const go = (S) => over('backtold', S, async (H, minutes, form) => {
    const s = H.goLive(); STORES.notice.put(H, 'WORD-HELD', OWED); const a = await H.answer(); STORES.notice.put(H, 'WORD-FREE', OWED); H.strip(); await H.looks();
    form(H.posts.length === 1 && H.view.restoreHandedOver(CID, H.posts[0], { kind: 'notification' }) === 1, 'the free notice is posted and handed back');
    await H.confirm(a.delivery); await H.answer(); form((oneOf(STORES.notice.all(H), 'WORD-FREE') || {}).ho === 'carry' && H.later.length === 1, 'the next answer tells it, and a look is still to come');
    H.c.now += MIN; await H.looks(); lost(s); await minutes(3); return { posts: H.posts.length, units: H.units.join(), left: STORES.notice.all(H).length };
  });
  const x = await go(SH), taken = await go(copyOf(SP, [['.filter((n) => n.ho === CLAIM_TAG).filter(pastQuiet(cid))', '.filter((n) => n.ho === CLAIM_TAG)']], 'a look takes on what was handed back')), forgot = await go(copyOf(SP, [[' && !owedHeld(cid).length) wakeQuiet', ') wakeQuiet']], 'a held notice reads as none owed'));
  ok(x.posts === 1 && x.units === 'stash-reachable' && x.left === 1, 'a notice handed back, then told by an answer that is lost: not posted again, it rides the next prompt', x);
  ok(taken.posts === 2, 'RED CONTROL (a look takes on what was handed back once an answer holds it): posted again, billed', taken);
  ok(forgot.posts === 2, 'RED CONTROL (held reads as «none is owed», and the looks\' end forgets the hand-back): posted again, billed', forgot);
});
await run('⑦ a turn that ends while a press is on its way', async () => {
  const go = (S) => over('turnpress', S, async (H, minutes, form) => {
    const s = H.goLive(); STORES.message.put(H, 'WORD-HELD'); await H.answer(); STORES.message.put(H, 'WORD-FREE'); H.deliver.armStashHandover(CID, 'inline-cap');
    let open; H.gate.hold = new Promise((r) => { open = r; }); const p = H.press(); await until(() => H.gate.held, 'the press\'s post is on its way');
    const t = H.turnEnds(); await until(() => H.logs.some((l) => l.includes('the armed hand-over after the turn end was not made')), 'the turn ends, and its automatic hand-over meets the press');
    open(); H.gate.hold = null; const r = await p; await t; form(r.ok === true && H.posts.length === 1 && times(H.posts, 'WORD-HELD') === 0, 'the press hands over the free word alone'); lost(s); await minutes(3);
    return { posts: H.posts.length, held: times(H.posts, 'WORD-HELD'), units: H.units.join(), left: STORES.message.all(H).length };
  });
  const x = await go(SH), red = await go(copyOf(SP, [['    if (cur && passed) passed.push(...(cur.passed || []));', '    ']], 'what the running one passed by is nobody\'s'));
  ok(x.posts === 2 && x.held === 1 && x.units === 'stash-handover,stash-reachable' && x.left === 0, 'a press takes the free word and passes the held one by, the turn ends meanwhile: its road comes back for the held one, once', x);
  ok(red.posts === 1 && red.left === 1, 'RED CONTROL (the automatic one gives up at the press): the held word waits for a prompt nobody types', red);
});
await run('⑦ looks that had stepped out', async () => {
  const go = (S) => over('sooner', S, async (H, minutes, form) => {
    const s = H.goLive(); H.inbox.delete(CID); STORES.notice.put(H, 'WORD-OWED', OWED); H.strip(); for (let i = 0; i < 6; i++) { H.c.now += MIN; await H.looks(); }
    form(H.later.length === 1 && H.later[0].ms === 600000, `the agent takes no message: the looks have stepped out (${H.later.map((t) => t.ms)})`);
    H.inbox.add(CID); STORES.message.put(H, 'WORD-HELD'); await H.answer(); H.deliver.armStashHandover(CID, 'inline-cap'); await H.turnEnds(); form(H.posts.length === 0, 'an answer holds both at the turn\'s end');
    const soon = Math.min(...H.later.map((t) => t.ms)); lost(s); await minutes(3); return { soon, posts: H.posts.length, both: times(H.posts, 'WORD-OWED') === 1 && times(H.posts, 'WORD-HELD') === 1, units: H.units.join(), looks: H.later.length };
  });
  const x = await go(SH), red = await go(copyOf(SP, [['    if (cur && rec.at >= cur.at) {', '    if (cur) {']], 'the look that stands is never brought forward'));
  ok(x.soon === 30000 && x.posts === 1 && x.both && x.units === 'stash-reachable' && x.looks === 0, 'the looks for a notice had stepped out to ten minutes; the agent is back, and what its answer holds is looked at in thirty seconds: one frame, one unit', x);
  ok(red.soon === 600000, 'RED CONTROL (the look that stands is never brought forward): ten minutes', red);
});
await run('⑦ past a frame\'s budget', async () => {
  const go = (S) => over('rest', S, async (H, minutes, form) => {
    await leftAlone(H, form); for (let i = 0; i < 3; i++) H.deliver.stashFor(CID, { source: 'agent', kind: 'notification', fromName: 'delta', text: `BIG-${i} ${'x'.repeat(5000)}` });
    H.c.now += MIN; await H.looks(); form(H.posts.length === 1 && !!oneOf(STORES.message.all(H), 'BIG-0'), 'newer long ones do not all fit the frame'); await minutes(3);
    return { posts: H.posts.length, units: H.units.join(), carried: times(H.posts, 'WORD-LEFT'), waits: STORES.message.all(H).length };
  });
  const LAST = ['if (left) msg.sort((a, b) => left.has(a) - left.has(b));', ''], x = await go(SH), out = await go(copyOf(SP, [LAST], 'the newest first, whatever it came for')), red = await go(copyOf(SP, [LAST, STAYS_LEFT], 'the rest of a frame is come back for'));
  ok(x.posts === 1 && x.units === 'stash-reachable' && x.carried === 1 && x.waits > 0, 'the frame that comes back for a word carries it, whatever is newer; what fell past its budget rides the next prompt, no second frame', x);
  ok(out.posts === 1 && out.carried === 0, 'RED CONTROL (the newest first): a billed frame without the word it came for', out);
  ok(red.posts === 2, 'RED CONTROL (the rest is come back for): one more unit', red);
});
await run('⑦ a new notice beside words left', async () => {
  const go = (S) => over('newowed', S, async (H, minutes, form) => {
    await leftAlone(H, form); H.inbox.delete(CID); for (let i = 0; i < 6; i++) { H.c.now += MIN; await H.looks(); }
    form(H.later.length === 1 && H.later[0].ms === 600000 && H.posts.length === 0, `the agent takes no message: the looks have stepped out (${H.later.map((t) => t.ms)})`);
    H.inbox.add(CID); STORES.notice.put(H, 'WORD-NEW', OWED); H.strip(); const soon = Math.min(...H.later.map((t) => t.ms)); await minutes(3);
    return { soon, posts: H.posts.length, both: times(H.posts, 'WORD-NEW') === 1 && times(H.posts, 'WORD-LEFT') === 1, units: H.units.join(), looks: H.later.length };
  });
  const x = await go(SH), red = await go(copyOf(SP, [['(wakeChains.has(cid) && !wakeChains.get(cid).left)) return false;', 'wakeChains.has(cid)) return false;']], 'words left alone hold up a new notice'));
  ok(x.soon === 5000 && x.posts === 1 && x.both && x.units === 'stash-reachable' && x.looks === 0, 'the looks for a word left alone have stepped out to ten minutes; a new notice is looked at in five seconds, one frame with both, one unit', x);
  ok(red.soon === 600000, 'RED CONTROL (any chain holds a new one up): the new notice waits ten minutes', red);
});
await run('⑦ a post that fails every time', async () => {
  const ENDS = "        if (n >= WAKE_MISS_MAX) { log.log?.(`[stash] ${cid}: ${n} looks in a row", ANEW = 'was && was.at === at ? was.n + 1 : 1';
  const looks = async (H, n) => { for (let i = 0; i < n; i++) { H.c.now += 10 * MIN; H.strip(); await H.looks(); } return H.units.length; };
  const go = (S, { word = 'owed', newer = 0 } = {}) => over('never', S, async (H, minutes, form) => {
    if (word === 'left') await leftAlone(H, form); else { H.goLive(); STORES.notice.put(H, 'WORD-NEVER', OWED); }
    H.gate.misses = true; if (newer) { const n = await looks(H, newer); form(n === newer, `each look so far tried (${n})`); STORES.notice.put(H, 'WORD-NEWER', OWED); }
    const tried = await looks(H, 40), over40 = H.later.length; H.gate.misses = false; await looks(H, 3); const alone = H.posts.length;
    STORES.notice.put(H, 'WORD-NEXT', OWED); await looks(H, 3);
    return { tried, over40, alone, posts: H.posts.length, told: times(H.posts, 'WORD-NEXT'), said: H.logs.filter((l) => l.includes('looks in a row could not hand')).length };
  });
  const x = await go(SH), left = await go(SH, { word: 'left' }), newer = await go(SH, { newer: 11 });
  const red = await go(copyOf(SP, [[ENDS, ENDS.replace('n >= WAKE_MISS_MAX', 'false')]], 'the looks have no end')), old = await go(copyOf(SP, [[ANEW, 'was ? was.n + 1 : 1']], 'a newer notice has the older one\'s count'), { newer: 11 });
  const ended = (r, n) => r.tried === n && r.over40 === 0 && r.alone === 0 && r.said === 1;
  ok(ended(x, 12) && ended(left, 12), 'a conversation that runs and takes no post: twelve looks, then none, said once in the journal; the words ride its next prompt', { x, left });
  ok(x.posts === 1 && x.told === 1, 'a newer notice asks anew, and is handed over', x);
  ok(ended(newer, 23), 'a newer notice that comes at the eleventh look has twelve looks of its own', newer);
  ok(red.tried === 40 && red.over40 === 1, 'RED CONTROL (the bound cut): every look tries again, without end', red);
  ok(old.tried === 12, 'RED CONTROL (one count for all): the newer notice has one look', old);
});
await run('⑦ a clear while a hand-over is being saved', async () => {
  const MORE = '      for (const e of prep.passed || []) if (!passed.includes(e)) passed.push(e);';
  const go = (S) => over('cleared', S, async (H, minutes, form) => {
    const s = H.goLive(); STORES.message.put(H, 'WORD-FREE'); H.deliver.armStashHandover(CID, 'inline-cap');
    const onDisk = H.deliver.whenStashOnDisk; let open, waits = 0; const hold = new Promise((r) => { open = r; });
    H.deliver.whenStashOnDisk = async (o) => { if (!waits++) await hold; return onDisk(o); };
    const p = H.turnEnds(); await until(() => waits > 0, 'the automatic one waits for its claim to be on disk');
    STORES.message.put(H, 'WORD-HELD'); await H.answer(); form((oneOf(STORES.message.all(H), 'WORD-HELD') || {}).ho === 'carry', 'an answer tells a word that came meanwhile');
    oneOf(STORES.message.all(H), 'WORD-FREE').text = 'WORD-FREE, after a clear'; open(); await p;   // a clear rewrites the waiting entry in place: the frame is made anew, by a second take
    form(H.posts.length === 1 && times(H.posts, 'after a clear') === 1 && times(H.posts, 'WORD-HELD') === 0, 'the frame says the words as they stand, without the held one'); lost(s); await minutes(3);
    return { posts: H.posts.length, held: times(H.posts, 'WORD-HELD'), units: H.units.join(), left: STORES.message.all(H).length };
  });
  const x = await go(SH), red = await go(copyOf(SP, [[MORE, '      ']], 'what the second take passed by is told to nobody'));
  ok(x.held === 1 && x.posts === 2 && x.units === 'stash-retry,stash-reachable' && x.left === 0, 'a frame made anew after a clear: the word its SECOND take passed by is come back for too, once', x);
  ok(red.held === 0 && red.left === 1, 'RED CONTROL (what the second take passed by is told to nobody): it waits for a prompt nobody types', red);
});
await run('⑦ only what was passed by', async () => {
  const go = (S) => over('passed', S, async (H, minutes, form) => {
    const s = H.goLive(); STORES.message.put(H, 'WORD-HELD'); const a = await H.answer(); STORES.message.put(H, 'WORD-FREE'); H.deliver.armStashHandover(CID, 'inline-cap');
    let open; H.gate.hold = new Promise((r) => { open = r; }); const p = H.turnEnds(); await until(() => H.gate.held, 'the automatic one\'s post is on its way');
    const k = await H.confirm(a.delivery); STORES.message.put(H, 'WORD-LATER'); const b = await H.answer(); form(k.status === 200 && (oneOf(STORES.message.all(H), 'WORD-LATER') || {}).ho === 'carry' && !!b.delivery, 'the first answer is confirmed, and the next one tells a word that came meanwhile');
    open(); H.gate.hold = null; await p; form(H.posts.length === 1 && times(H.posts, 'WORD-FREE') === 1, 'the free word is handed over'); lost(s); await minutes(3);
    return { posts: H.posts.length, later: times(H.posts, 'WORD-LATER'), units: H.units.join(), left: STORES.message.all(H).length };
  });
  const x = await go(SH), red = await go(copyOf(SP, [[AGAIN, AGAIN.replace('passed', 'allWaiting(cid).msg.filter((e) => e.ho === CLAIM_TAG)')]], 'whatever an answer holds now is come back for'));
  ok(x.posts === 1 && x.later === 0 && x.units === 'stash-retry' && x.left === 1, 'a word a later answer holds was passed by by nobody: that answer lost, it rides the next prompt, no unit', x);
  ok(red.later === 1 && red.units === 'stash-retry,stash-reachable', 'RED CONTROL (whatever an answer holds now is come back for): one more unit for it', red);
});

report();
