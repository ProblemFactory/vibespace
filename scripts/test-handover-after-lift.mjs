#!/usr/bin/env node
// test-handover-after-lift — A HAND-OVER THE SPEND LEDGER'S OWN WRITE REFUSED, ASKED AGAIN AT ITS LIFT (主开发 r15703, lane bl-fleet; the law of src/turn-carry.js): section ⑧ of
// test-handover-claimed-words, moved word for word (lane bl-ci, 主开发 r18795 / r19257: that suite read 11.3 s of a quick test's ten). FAST, in-process, one world:
// scripts/lib/handover-claimed-world.mjs —
// the REAL routes, deliverer, jobs engine, hand-over view and resume line over scratch folders. Words told by an answer whose confirm is still to come are CLAIMED: a hand-over passes them by.
//   ⑧ the join with the spend ledger (B-574d): a hand-over refused only because the gate cannot judge yet is asked again at that hold's lift —
//     and what an answer holds is left to it there too, and come back for: the automatic one, a look for what was left, a look for a job's
//     notice (also when that notice has gone by the lift), a start that answered after its bound (that answer lost, or confirmed before the
//     lift; or a turn's end hands the word over at that very lift, or fails to). TWO LIFTS IN A ROW with the same words left: each look asks
//     the gate as any other, and one lost answer gives ONE post, never one a lift. A look held beside a notice the agent handed
//     back leaves that notice's own quiet standing, and a late start whose message is taken back in that wait hands nothing over (主开发 r16751). REDS: each half cut
// Run: node scripts/test-handover-after-lift.mjs
import './scratch.mjs';
import { ok, report, SP, WP, SH, DWO, SG, copyOf, until, CID, WID, MIN, STORES, oneOf, times, lost, run, OWED, over, leftAlone } from './lib/handover-claimed-world.mjs';

console.log('⑧ the spend gate cannot judge yet (its record\'s own write), and words left to another answer');
/** the hold that refused lifts: said to every listener as the guard says it, after its own call; a look armed for now has run and ended before this answers */
const lift = async (H, judged = true) => { H.gate.unjudged = !judged; SG.noteGateFree(['ledger-unwritten']); await new Promise((r) => setImmediate(r)); await H.quiet(); };
await run('⑧ after a turn', async () => {
  const go = (S) => over('heldturn', S, async (H, minutes, form) => {
    const s = H.goLive(); STORES.message.put(H, 'WORD-HELD'); await H.answer(); STORES.message.put(H, 'WORD-FREE');
    H.deliver.armStashHandover(CID, 'inline-cap'); H.gate.unjudged = true; await H.turnEnds();
    form(H.units.join() === 'stash-retry' && H.posts.length === 0 && H.later.length === 0, `the automatic one is refused by a gate that cannot judge, and no look stands (${H.units.join()}, ${H.later.length})`);
    await lift(H); const first = `${times(H.posts, 'WORD-FREE')}/${times(H.posts, 'WORD-HELD')}`;
    lost(s); await minutes(3); return { first, posts: H.posts.length, held: times(H.posts, 'WORD-HELD'), units: H.units.join(), left: STORES.message.all(H).length };
  });
  const x = await go(SH), red = await go(copyOf(SP, [["isHeldWhy(r.why)) {   // B-574d: the gate could not judge", "isHeldWhy(r.why) && false) {   // B-574d: the gate could not judge"]], 'the automatic one is not asked again at the lift'));
  ok(x.first === '1/0' && x.held === 1 && x.posts === 2 && x.units === 'stash-retry,stash-retry,stash-reachable' && x.left === 0, 'the automatic one, held: at the lift the free word goes, the one an answer holds is passed by and come back for once that answer is lost — each posted once', x);
  ok(red.first === '0/0' && red.posts === 0 && red.left === 2, 'RED CONTROL (not asked again at the lift): both words wait for a prompt nobody types', red);
});
await run('⑧ a look for what was left', async () => {
  const go = (S) => over('heldleft', S, async (H, minutes, form) => {
    await leftAlone(H, form); H.gate.unjudged = true; await minutes(1);
    form(H.units.join() === 'stash-reachable' && H.posts.length === 0 && H.later.length === 0, `the look that comes back is refused by a gate that cannot judge (${H.units.join()}, ${H.later.length})`);
    await lift(H); await minutes(2); return { posts: H.posts.length, units: H.units.join(), left: STORES.message.all(H).length };
  });
  const x = await go(SH), drops = await go(copyOf(SP, [["if (why !== 'handed' && why !== 'held') leftTo.delete(cid);", "if (why !== 'handed') leftTo.delete(cid);"]], 'a held look lets go of what was left')), deaf = await go(copyOf(SP, [[' else if (leftOf(c).length || owedHeld(c).some((n) => n.ho === CLAIM_TAG)) armWake(c, 0, 0, true); }', ' }']], 'the lift looks for owed notices alone'));
  ok(x.posts === 1 && x.units === 'stash-reachable,stash-reachable' && x.left === 0, 'the look for words an answer had held, itself held: asked once more at the lift, handed once', x);
  ok(drops.posts === 0 && drops.left === 1 && deaf.posts === 0 && deaf.left === 1, 'RED CONTROLS (a held look lets go of them; the lift looks for owed notices alone): they wait for a prompt nobody types', { drops, deaf });
});
await run('⑧ two lifts in a row, the same words left (主开发 r16356)', async () => {
  const go = (S, first) => over('twolifts', S, async (H, minutes, form) => {
    await leftAlone(H, form); H.gate.unjudged = true; await minutes(1);
    form(H.units.join() === 'stash-reachable' && H.posts.length === 0 && H.later.length === 0, `the look that comes back is refused by a gate that cannot judge (${H.units.join()}, ${H.later.length})`);
    if (first === 'held') await lift(H, false); else { H.gate.unsure = 'timeout'; await lift(H); H.gate.unsure = null; }
    const one = `${H.posts.length}/${STORES.message.all(H).length}`; H.gate.unjudged = true; await minutes(1);
    await lift(H); await minutes(3); return { one, posts: H.posts.length, units: H.units.join(), left: STORES.message.all(H).length };
  });
  const again = await go(SH, 'held'), x = await go(SH, 'unanswered'), red = await go(copyOf(SP, [["if (r && (r.ok || r.unanswered || (r.phase === 'write' && r.reason === 'timeout'))) stillLeft(", 'if (r && r.ok) stillLeft('], ["if (r && r.code === 'unreachable' && r.unanswered === true) {", 'if (false) {']], 'a frame written at a lift reads as never sent'), 'unanswered');
  ok(again.one === '0/1' && again.posts === 1 && again.units === 'stash-reachable,stash-reachable,stash-reachable' && again.left === 0, 'the first lift finds a gate that cannot judge again: its look asks and is held, the second lift\'s hands the word over — one post, and each look passed the spend decision', again);
  ok(x.one === '1/1' && x.posts === 1 && x.units === 'stash-reachable,stash-reachable' && x.left === 1, 'the first lift\'s frame is written and gets no answer: the word waits still, and the next hold and its lift post nothing — one lost answer, one post, two asks', x);
  ok(red.one === '1/1' && red.posts === 2, 'RED CONTROL (a frame written at a lift reads as never sent): one post a lift, each billed', red);
});
await run('⑧ a look for a job\'s notice, beside a word an answer holds', async () => {
  const go = (S, { gone = false, slow = 0 } = {}) => over('heldowed', S, async (H, minutes, form) => {
    const s = H.goLive(); STORES.message.put(H, 'WORD-HELD'); await H.answer(); STORES.notice.put(H, 'WORD-OWED', OWED); H.gate.unjudged = true; await minutes(1);
    form(H.units.join() === 'stash-reachable' && H.posts.length === 0 && H.later.length === 0, `the look for the notice is refused by a gate that cannot judge (${H.units.join()}, ${H.later.length})`);
    if (gone) { H.jm.drainNotifs(CID); form(STORES.notice.all(H).length === 0, 'the notice leaves by another road before the lift'); }
    await lift(H); const first = `${times(H.posts, 'WORD-OWED')}/${times(H.posts, 'WORD-HELD')}`; lost(s); await minutes(3);
    return { first, posts: H.posts.length, held: times(H.posts, 'WORD-HELD'), units: H.units.join(), left: STORES.message.all(H).length + STORES.notice.all(H).length };
  }, { slow });
  const x = await go(SH), late = await go(SH, { slow: 60 }), gone = await go(SH, { gone: true }), red = await go(copyOf(SP, [['leave(cid, passed); quietUntilLift(', 'quietUntilLift(']], 'a held look forgets what it passed by'), { gone: true });
  ok(x.first === '1/0' && x.held === 1 && x.posts === 2 && x.units === 'stash-reachable,stash-reachable,stash-reachable' && x.left === 0, 'the notice goes at the lift, alone; the word beside it is come back for once its answer is lost — each posted once', x);
  ok(JSON.stringify(late) === JSON.stringify(x), '…and the same is read on a machine whose timers run 60 ms late (red on a hosted one, r18945: the count behind the lift was taken before the look had begun)', late);
  ok(gone.first === '0/0' && gone.held === 1 && gone.posts === 1 && gone.units === 'stash-reachable,stash-reachable' && gone.left === 0, 'the notice gone by the lift: the word it had passed by is looked for all the same, handed once', gone);
  ok(red.posts === 0 && red.left === 1, 'RED CONTROL (a held look forgets what it passed by): the word waits for a prompt nobody types', red);
});
await run('⑧ a look held beside a notice the agent handed back (主开发 r16751)', async () => {
  const go = (S) => over('heldback', S, async (H, minutes, form) => {
    const s = H.goLive(); STORES.message.put(H, 'WORD-LEFT'); await H.answer(); STORES.notice.put(H, 'WORD-BACK', OWED); H.strip(); await H.looks();
    form(H.posts.length === 1 && times(H.posts, 'WORD-BACK') === 1 && times(H.posts, 'WORD-LEFT') === 0, 'the notice is posted, the word an answer holds passed by');
    form(H.view.restoreHandedOver(CID, H.posts[0], { kind: 'notification' }) === 1, 'the agent hands the frame back, and its notice waits again');
    lost(s); H.gate.unjudged = true; await minutes(1);
    form(H.units.join() === 'stash-reachable,stash-reachable' && H.posts.length === 1 && H.later.length === 0, `the look for the word left is refused by a gate that cannot judge (${H.units.join()}, ${H.later.length})`);
    H.deliver.drainStash(CID); form(STORES.message.all(H).length === 0 && STORES.notice.all(H).length === 1, 'that word leaves by another road before the lift');
    await lift(H); await minutes(3); const back = H.posts.length, asked = H.units.length; STORES.notice.put(H, 'WORD-NEW', { ...OWED, ts: Date.now() + 1000 }); H.strip(); await H.looks();
    return { back, asked, fresh: times(H.posts, 'WORD-NEW'), left: STORES.notice.all(H).length };
  });
  const x = await go(SH), red = await go(copyOf(SP, [['if (q.before) wakeQuiet.set(c, q.before); else wakeQuiet.delete(c);', 'wakeQuiet.delete(c);']], 'the lift forgets that it was handed back'));
  ok(x.back === 1 && x.asked === 2 && x.fresh === 1 && x.left === 0, 'the hold keeps the quiet it came upon: the notice handed back is not posted again at the lift, nothing is asked for it; a newer notice goes all the same', x);
  ok(red.back === 2, 'RED CONTROL (the lift forgets that it was handed back): the same notice is posted once more, billed', red);
});
await run('⑧ a late start whose message is taken back in that wait (主开发 r16751)', async () => {
  const go = (W) => over('lateback', SH, async (H, minutes, form) => {
    let open; const slow = new Promise((r) => { open = r; }); H.goLive(); H.ends(); STORES.message.put(H, 'WORD-OTHER'); H.atReopen = () => slow; H.gate.unjudged = true;
    H.deliver.parkEndedWake(CID, { producer: 'jobs', spendReason: 'job-notification', kind: 'notification', fromName: 'Background Work · nightly', meta: { jobId: 'jb-nightly', jobName: 'nightly' } });
    const p = H.advance(3 * MIN); await until(() => H.wakes.length === 1, 'the line gave that start up at its bound'); open(); await p;
    await until(() => H.units.length === 1, 'the late start\'s hand-over is asked for'); await H.quiet();
    form(H.posts.length === 0 && H.deliver.withdrawOwed(CID, 'jobs', () => 'end') === 1, 'it is refused by a gate that cannot judge, and its message is taken back while it waits');
    await lift(H); await until(() => H.logs.some((l) => l.includes('its sender had taken the message back') || l.includes('after the line\'s bound, and then: delivered')), 'the late start has ended'); await H.quiet();
    return { posts: H.posts.length, units: H.units.join(), window: H.windowLines.length, left: STORES.message.all(H).length };
  }, { W, bound: 40 });
  const x = await go(DWO), red = await go(copyOf(WP, [['      if (entry.withdrawn) return takenBack;', '      ']], 'the late start does not look again'));
  ok(x.posts === 0 && x.units === 'job-notification' && x.window === 0 && x.left === 1, 'taken back while the late start waits for the lift: no frame, nothing asked again, no word on its window of a delivery; what else waits rides the next prompt, as where it is taken back before the first ask', x);
  ok(red.posts === 1 && red.units === 'job-notification,job-notification', 'RED CONTROL (it does not look again): a turn is booked for a message that was taken back', red);
});
await run('⑧ a start that answered after its bound', async () => {
  const go = ({ S = SH, W = DWO, meanwhile = 'told' } = {}) => over('heldlate', S, async (H, minutes, form) => {
    let open; const slow = new Promise((r) => { open = r; }); H.goLive(); H.ends(); STORES.message.put(H, 'WORD-OWN'); H.atReopen = () => slow; H.gate.unjudged = true;
    H.deliver.parkEndedWake(CID, { producer: 'jobs', spendReason: 'job-notification', kind: 'notification', fromName: 'Background Work · nightly', meta: { jobId: 'jb-nightly', jobName: 'nightly' } });
    H.jm.jobs.set('jb-nightly', { id: 'jb-nightly', name: 'nightly', notifyLog: [] });   // its log hears both ends
    const p = H.advance(3 * MIN); await until(() => H.wakes.length === 1, 'the line gave that start up at its bound'); open(); await p;
    await until(() => H.units.length === 1, 'the late start\'s hand-over is asked for'); await H.quiet(); const live = H.sessions.get(WID);
    form(H.posts.length === 0 && H.wakes.length === 1 && !!live, `it is refused by a gate that cannot judge, and waits (${H.wakes.map((w) => w.outcome).join()})`);
    const turn = meanwhile.startsWith('turn'); if (turn) { H.deliver.armStashHandover(CID, 'inline-cap'); await H.turnEnds(); form(H.units.join() === 'job-notification,stash-retry' && H.posts.length === 0, `a turn ends there, and its own hand-over waits for the same lift (${H.units.join()})`); }
    const a = turn ? null : await H.answer(); if (a) form(String(a.context || '').includes('WORD-OWN') && (oneOf(STORES.message.all(H), 'WORD-OWN') || {}).ho === 'carry', 'the resumed session\'s own answer tells the word meanwhile');
    if (meanwhile === 'confirmed') { const k = await H.confirm(a.delivery); form(k.status === 200 && STORES.message.all(H).length === 0, `that answer is confirmed before the lift (${k.status})`); }
    H.gate.misses = meanwhile === 'turnfails'; await lift(H); await until(() => H.wakes.length === 2, 'the late start has ended'); H.gate.misses = false; const now = { posts: H.posts.length, end: H.wakes[1].outcome, log: ((H.jm.jobs.get('jb-nightly').notifyLog || []).filter((l) => l.lane === 'wake').pop() || {}).reason, window: H.windowLines.map((l) => l && l.key).join(), refused: H.windowLines.filter((l) => l && l.refused).length };
    lost(live); await minutes(3); return { ...now, later: times(H.posts, 'WORD-OWN'), units: H.units.join(), left: STORES.message.all(H).length };
  }, { W, bound: 40 });
  const TOLD = "      if (anew.code === 'in_flight' || (anew.code === 'nothing_waiting' && !Number(anew.kept))) { ho = anew; break; }", RESUMED = 'resumed its ended owner to deliver this';
  const x = await go(), mute = await go({ W: copyOf(WP, [[TOLD, '      ']], 'the lift reads a held word as a wake set aside') }), ends = await go({ S: copyOf(SP, [['    if (!prep.ok && prep.claimed && back) comeBack(cid, prep.passed);', '    ']], 'the late start comes back for nothing') });
  ok(x.posts === 0 && x.end === 'running' && x.window === 'Resumed {when} to deliver: {what}' && x.refused === 0, 'a start that answered after its bound, held, and its own answer told the word before the lift: no frame, its window says what it was resumed for', x);
  ok(x.later === 1 && x.units === 'job-notification,stash-reachable' && x.left === 0, 'that answer lost: the word is handed once', x);
  ok(mute.window === '' && mute.end !== 'running', 'RED CONTROL (read as a wake set aside): it runs, and nothing on its window says why', mute);
  const y = await go({ meanwhile: 'confirmed' }), dumb = await go({ meanwhile: 'confirmed', W: copyOf(WP, [[TOLD, "      if (anew.code === 'in_flight') { ho = anew; break; }"]], 'a word told and confirmed reads as a wake refused') });
  ok(y.posts === 0 && y.end === 'running' && y.window === 'Resumed {when} to deliver: {what}' && y.refused === 0 && y.later === 0 && y.units === 'job-notification' && y.left === 0 && x.log === RESUMED && y.log === RESUMED, 'that answer confirmed before the lift: no frame, no unit, its window and its job\'s log say what it was resumed for', y);
  ok(dumb.window === '' && dumb.end === 'refused', 'RED CONTROL (told and confirmed reads as refused): it runs, and nothing on its window says why', dumb);
  const t = await go({ meanwhile: 'turn' }), beside = await go({ meanwhile: 'turn', W: copyOf(WP, [[TOLD, "      if (anew.claimed || (anew.code === 'nothing_waiting' && !Number(anew.kept))) { ho = anew; break; }"]], 'a hand-over on its way reads as a failure') });
  ok(t.posts === 1 && t.later === 1 && t.units === 'job-notification,stash-retry,stash-retry' && t.left === 0 && t.end === 'running' && t.window === 'Resumed {when} to deliver: {what}' && t.refused === 0 && t.log === RESUMED, 'a turn\'s end hands the word over at that very lift: one frame, and the late start\'s end is «it runs», on its window and in its job\'s log', t);
  ok(beside.posts === 1 && beside.end === 'failed' && beside.window === '' && /was not resumed/.test(String(beside.log)), 'RED CONTROL (a hand-over on its way reads as a failure): «was not resumed», of a conversation that runs and has the word', beside);
  const f = await go({ meanwhile: 'turnfails' }), alone = await go({ meanwhile: 'turnfails', S: copyOf(SP, [['.filter((e) => e.ho === cur.id)', '.filter(() => false)']], 'what the other hand-over carries is its own affair') });
  ok(f.posts === 0 && f.end === 'running' && f.later === 1 && f.units === 'job-notification,stash-retry,stash-retry,stash-reachable' && f.left === 0, 'that turn\'s end cannot post it: the late start comes back for the word, handed once', f);
  ok(alone.posts === 0 && alone.later === 0 && alone.left === 1, 'RED CONTROL (what the other hand-over carries is its own affair): the word waits for a prompt nobody types', alone);
  ok(ends.posts === 0 && ends.later === 0 && ends.left === 1, 'RED CONTROL (it comes back for nothing): the word waits for a prompt nobody types', ends);
});

report();
