#!/usr/bin/env node
// test-handover-claimed-words — A HAND-OVER PASSES BY WHAT ANOTHER ANSWER HOLDS (主开发 r15703, lane bl-fleet; the law of src/turn-carry.js).
// Words told by an answer whose confirm is still to come are CLAIMED (`ho: 'carry'`): the typed turn's own drains passed them by, a hand-over
// took them all the same — the agent read one message twice and one more turn was billed. FAST, in-process: the REAL routes (the answer, its
// confirm), the REAL deliverer, jobs engine, hand-over view and resume line over scratch folders; each file through a writer of its own, so a
// KILL is a kill. The bound of a claim (five minutes) is ended as its own timer ends it; the looks of thirty seconds are run by hand.
//   ① the order «told by an answer, then a hand-over», for a message of the list and for a job's notice, on each road — the press, the automatic
//     one after a turn, the one of a resumed conversation: nothing is posted, no unit is asked of the spend gate, the strip still counts it, the
//     answer's mark stands. CONFIRMED: told once, no unit. LOST (nobody confirmed it): the words are free and handed once, one unit. THE HUB
//     KILLED in between: the same. RED, each road and store: the release's list of what a hand-over takes — told again, one unit too many
//   ② a parked delivery an answer holds: not taken, and handed once when that answer is lost (its RED: the park's own filter cut)
//   ③ what is free beside it goes, alone, under one unit; the press and the strip say how many stay; the owed wake of a job's notice leaves the
//     held one too — and comes back for it once that answer is lost, once
//   ④ a road that goes by itself COMES BACK for what it left: the automatic one, the owed one (all of it held), the wake of an ended
//     conversation; refused by name, it is not asked again. REDS: each ends there — nobody hands the words over
//   ⑤ the mark of the answer stays its own: a press meanwhile frees nothing, and the sender is told that the words had gone out once
//   ⑥ a resumed conversation: a peer's wake is taken with the held words left out; at its last door, words the resumed session's own answer
//     carries are not posted again, no failure is said, its window says what it was resumed for, and its job's log that it was; that answer
//     lost: handed once. REDS: the wake refused; a failure said on a window where nothing failed; a window that says nothing; «was not resumed» in the job's log; nobody comes back
//   (⑦ coming back costs nothing it should not: test-handover-comes-back; ⑧ the join with the spend ledger: test-handover-after-lift)
// Run: node scripts/test-handover-claimed-words.mjs
import './scratch.mjs';
import { ok, report, SP, WP, SH, DWO, TC, JobManager, copyOf, CID, WID, MIN, dirOf, hub, STORES, oneOf, times, lost, ROADS, scene, run, AGAIN, TAKES_ALL, NAMES, WHAT } from './lib/handover-claimed-world.mjs';

console.log('① told by an answer, then a hand-over: each road, both stores');
for (const road of ['press', 'turn', 'resumed']) for (const store of ['message', 'notice']) {
  const held = (d) => d.posts === 0 && d.units === 0 && d.mark === 'carry' && d.strip && d.reopens === 0 && (road !== 'press' || d.code === '409/in_flight/1') && !d.tells && d.owed === (road === 'resumed' ? 1 : 0);
  const once = (x, reason) => x.posts === 1 && x.units === reason && x.left === 0;
  if (road !== 'resumed') await run(`${road}, ${store}, confirmed`, async () => {   // an ended conversation confirms nothing: its words' own turn is over
    const x = await scene({ road, store, end: 'confirmed' });
    ok(held(x.during) && x.end.posts === 0 && x.end.units === '' && x.end.left === 0 && x.told === 1 && x.journal === 0, `${NAMES[road]}, ${WHAT[store]}: held by the answer — nothing posted, no unit asked, the strip as it was; CONFIRMED: told once, no unit`, x);
  });
  await run(`${road}, ${store}, lost`, async () => {
    const x = await scene({ road, store, end: 'lost' });
    ok(held(x.during) && once(x.after, ROADS[road].back || ROADS[road].reason) && once(x.end, ROADS[road].back || ROADS[road].reason) && x.journal === 0, `${NAMES[road]}, ${WHAT[store]}: the answer LOST — the words are free and handed ONCE, one unit (${ROADS[road].back || ROADS[road].reason})`, x);
  });
  await run(`${road}, ${store}, killed`, async () => {
    const x = await scene({ road, store, end: 'killed' });
    ok(held(x.during) && once(x.after, ROADS[road].reason) && once(x.end, ROADS[road].reason) && x.journal === 0, `${NAMES[road]}, ${WHAT[store]}: the hub KILLED before the confirm — the next one frees the words and hands them ONCE, one unit`, x);
  });
  await run(`${road}, ${store}, red`, async () => {
    const x = await scene({ road, store, end: road === 'resumed' ? 'lost' : 'confirmed', S: TAKES_ALL });
    ok(x.during.posts === 1 && x.during.units === 1 && x.during.mark !== 'carry' && x.told === 2, `RED CONTROL (${NAMES[road]}, ${WHAT[store]}: the release's list of what it takes): told twice, one unit billed while the answer was on its way`, x);
  });
}

await run('① the refusal', async () => {
  const red = (await scene({ road: 'press', store: 'message', end: 'confirmed', S: copyOf(SP, [["}, 'passed', { value: passed });", "}, 'passed', { value: passed, enumerable: true });"]], 'the refusal carries what it passed by') })).during;
  ok(red.tells && red.posts === 0 && red.code === '409/in_flight/1', 'RED CONTROL (the refusal carries what it passed by): the page is sent the waiting words themselves with the press\'s answer', red);
});

await run('① the journal', async () => {
  const red = await scene({ road: 'turn', store: 'message', end: 'confirmed', S: copyOf(SP, [[AGAIN, `${AGAIN} for (const e of passed) log.log?.(\`[stash] left for later: \${e.text}\`);`]], 'the journal names the words passed by') });
  ok(red.end.posts === 0 && red.journal > 0, 'the scenes above: no journal line holds a waiting word; RED CONTROL (a line that names what was passed by): it does', { journal: red.journal });
});

console.log('② a parked delivery an answer holds');
await run('② the park', async () => {
  const go = async (S) => {
    const H = hub(dirOf('park'), { S });
    try {
      const s = H.goLive(); H.gate.misses = true;
      await H.deliver.deliverToConversation(CID, 'WORD-PARKED', { kind: 'peer', spendReason: 'peer-message', fromName: 'alpha', retry: { producer: 'test-claimed', meta: {} } });
      H.gate.misses = false; await H.landed(); H.units.length = 0;
      const a = await H.answer(), at = H.deliver.retryPeek(CID)[0] || {};
      if (!String(a.context || '').includes('WORD-PARKED') || at.ho !== 'carry') throw new Error(`NOT FORMED: the answer tells the parked words and holds them: ${JSON.stringify({ ho: at.ho || null, n: H.deliver.retryPeek(CID).length })}`);
      const r = await H.press(); await H.quiet();
      const during = { posts: H.posts.length, units: H.units.length, code: `${r.code}/${r.claimed}`, mark: (H.deliver.retryPeek(CID)[0] || {}).ho || null };
      lost(s); const r2 = await H.press(); await H.quiet(); await H.advance(90 * MIN);
      return { during, second: r2.ok === true, posts: times(H.posts, 'WORD-PARKED'), left: H.deliver.retryPeek(CID).length };
    } finally { H.deliver.closeRetries(); H.kill(); TC._newProcess(); }
  };
  const x = await go(SH), red = await go(copyOf(SP, [["d.retryEntries(cid).filter((e) => e && !e.ho) : [];", 'd.retryEntries(cid).filter((e) => !!e) : [];']], 'a held parked entry is taken'));
  ok(x.during.posts === 0 && x.during.units === 0 && x.during.code === 'in_flight/1' && x.during.mark === 'carry' && x.second && x.posts === 1 && x.left === 0, 'held: nothing posted, no unit; the answer lost: handed once, and it has left the park', x);
  ok(red.during.posts === 1 && red.during.mark !== 'carry', 'RED CONTROL (the park\'s own filter cut): posted beside the answer that tells it', red);
});

console.log('③ what is free beside it goes, alone');
await run('③ a free word beside a held one', async () => {
  const go = async (S) => {
    const H = hub(dirOf('beside'), { S });
    try {
      H.goLive(); STORES.message.put(H, 'HELD-MSG'); STORES.notice.put(H, 'HELD-JOB'); const a = await H.answer();
      if (!/HELD-MSG/.test(a.context) || !/HELD-JOB/.test(a.context)) throw new Error('NOT FORMED: the answer tells both');
      STORES.message.put(H, 'FREE-MSG'); STORES.notice.put(H, 'FREE-JOB');
      const strip = H.view.summaryFor(H.sessions.get(WID)), r = await H.press(); await H.quiet(); const during = H.posts.join('\n');
      const k = await H.confirm(a.delivery); await H.turnEnds(); await H.looks();
      return { delivered: r.delivered, free: /FREE-MSG/.test(during) && /FREE-JOB/.test(during), held: /HELD-/.test(during), units: H.units.join(), posts: H.posts.length, left: STORES.message.all(H).length + STORES.notice.all(H).length, k: k.status, count: strip.count, says: `${strip.held}/${r.held}` };
    } finally { H.deliver.closeRetries(); H.kill(); TC._newProcess(); }
  };
  const x = await go(SH), red = await go(TAKES_ALL), mum = await go(copyOf(SP, [['heldOf(free) + (free.length || both.jobs.some((n) => !n.ho) ? claimed : 0)', 'heldOf(list)'], ['pm.rest.length + passed.length;', 'pm.rest.length;']], 'what stays is not said'));
  ok(x.free && !x.held && x.delivered === 2 && x.units === 'stash-handover' && x.posts === 1 && x.left === 0 && x.k === 200, 'two free ones beside two held ones: one frame with the free ones alone, one unit; the confirm takes the others', x);
  ok(x.count === 4 && x.says === '2/2', 'the strip counts all four, and says as the press does that two stay', x);
  ok(mum.count === 4 && mum.says === '0/0', 'RED CONTROL (the counts before the two readers): two stay and nobody says so', mum);
  ok(red.held && red.delivered === 4, 'RED CONTROL (the release\'s list): the frame repeats the two the answer had told', red);
});
/** the answer holds HELD; FREE comes later and is free; the road goes; the answer ends as `end` says; only what the road does by itself follows */
async function beside({ road, end, S = SH }) {
  const H = hub(dirOf(`beside-${road}-${end}`), { S }), T = road === 'owed' ? STORES.notice : STORES.message, more = road === 'owed' ? { held: { kind: 'not-running' } } : {};
  try {
    const s = H.goLive(); T.put(H, 'WORD-HELD', more); const a = await H.answer();
    if ((oneOf(T.all(H), 'WORD-HELD') || {}).ho !== 'carry') throw new Error('NOT FORMED: the answer holds the first word');
    T.put(H, 'WORD-FREE', more);
    if (road === 'owed') { H.strip(); await H.looks(); } else { H.deliver.armStashHandover(CID, 'inline-cap'); await H.turnEnds(); }
    const text = H.posts.join('\n'), first = { free: times([text], 'WORD-FREE'), held: times([text], 'WORD-HELD'), units: H.units.join() };
    H.c.now += MIN; await H.looks(); const waits = H.posts.length;   // still held: a look posts nothing
    if (end === 'confirmed') await H.confirm(a.delivery); else lost(s);
    for (let i = 0; i < 3; i++) { H.c.now += MIN; await H.looks(); }
    return { first, waits, free: times(H.posts, 'WORD-FREE'), held: times(H.posts, 'WORD-HELD'), posts: H.posts.length, units: H.units.join(), left: T.all(H).length, looks: H.later.length };
  } finally { H.deliver.closeRetries(); H.kill(); TC._newProcess(); }
}
for (const [road, reason, cut] of [['owed', 'stash-reachable', ['        if (!next && more) next = [WAKE_BUSY_STEP, null];', '']], ['turn', 'stash-retry', [AGAIN, '    const again = false;']]]) await run(`③ beside, ${road}`, async () => {
  const what = road === 'owed' ? 'the wake owed for a job\'s notice' : 'the automatic one after a turn';
  const sure = await beside({ road, end: 'confirmed' }), gone = await beside({ road, end: 'lost' });
  const alone = (x) => x.first.free === 1 && x.first.held === 0 && x.first.units === reason && x.waits === 1;
  ok(alone(sure) && sure.posts === 1 && sure.units === reason && sure.left === 0 && sure.looks === 0, `${what} hands over the free one and leaves the one an answer holds; CONFIRMED: one unit, and no look is left`, sure);
  ok(alone(gone) && gone.free === 1 && gone.held === 1 && gone.units === `${reason},stash-reachable` && gone.left === 0 && gone.looks === 0, `${what}, the answer LOST: it comes back for the word it left — each word handed once`, gone);
  const red = await beside({ road, end: 'confirmed', S: TAKES_ALL }), ends = await beside({ road, end: 'lost', S: copyOf(SP, [cut], 'nobody comes back for it') });
  ok(red.first.free === 1 && red.first.held === 1, `RED CONTROL (${what}, the release's list): it repeats the one the answer had told`, red);
  ok(ends.free === 1 && ends.held === 0 && ends.left === 1, `RED CONTROL (${what}, its come-back cut): the word it left waits for a prompt nobody types`, ends);
});

console.log('④ nobody may type there: a road that goes by itself comes back');
await run('④ the armed one', async () => {
  const x = await scene({ road: 'turn', store: 'message', end: 'lost', S: copyOf(SP, [[AGAIN, '    const again = false;']], 'the armed hand-over ends at a held word') });
  ok(x.during.posts === 0 && x.after.posts === 0 && x.after.left === 1, 'RED CONTROL (it does not come back for a held word): the answer lost, and no look is left — the words wait for a prompt nobody types', x);
});
await run('④ the owed one', async () => {
  const x = await scene({ road: 'resumed', store: 'message', end: 'lost', W: copyOf(WP, [["    if (!claim.ok && claim.claimed) return { ok: false, outcome: 'held', code: 'claimed',", "    if (false) return { ok: false, outcome: 'held', code: 'claimed',"]], 'a held word ends the wake') });
  ok(x.during.posts === 0 && x.during.owed === 0 && x.wakes.startsWith('failed'), 'RED CONTROL (a held word ends the wake): it is told «failed» and leaves the park while the words still wait', x);
});

await run('④ the owed one, all of it held', async () => {
  const go = async (S) => {
    const H = hub(dirOf('owedheld'), { S });
    try {
      const s = H.goLive(); STORES.notice.put(H, 'WORD-OWED', { held: { kind: 'not-running' } }); H.strip();   // the live session is seen: the chain is armed
      const armed = H.later.length; await H.answer(); if ((oneOf(STORES.notice.all(H), 'WORD-OWED') || {}).ho !== 'carry' || armed !== 1) throw new Error(`NOT FORMED: a chain is armed and an answer holds what it is owed for (${armed})`);
      await H.looks(); const during = H.posts.length; lost(s);   // from here on nothing asks for the session's facts
      for (let i = 0; i < 3; i++) { H.c.now += MIN; await H.looks(); }
      return { during, posts: H.posts.length, units: H.units.join(), left: STORES.notice.all(H).length };
    } finally { H.deliver.closeRetries(); H.kill(); TC._newProcess(); }
  };
  const x = await go(SH), red = await go(copyOf(SP, [['      if (!dueOf(cid).length && leave(cid, owedHeld(cid).filter((n) => n.ho === CLAIM_TAG).filter(pastQuiet(cid)))) { next = [WAKE_BUSY_STEP, null]; return; }', '      ']], 'the chain ends at a held notice'));
  ok(x.during === 0 && x.posts === 1 && x.units === 'stash-reachable' && x.left === 0, 'the wake owed for a job\'s notice, held by an answer that is lost: its chain goes on by itself, one unit', x);
  ok(red.posts === 0 && red.left === 1, 'RED CONTROL (the chain ends at a held notice): the notice waits until something else asks for the session\'s facts', red);
});
await run('④ refused by name', async () => {
  const go = async (S) => {
    const H = hub(dirOf('refused'), { S });
    try {
      const s = H.goLive(); STORES.message.put(H, 'WORD-LEFT'); await H.answer(); H.deliver.armStashHandover(CID, 'inline-cap'); await H.turnEnds(); lost(s);
      H.gate.refuse = true; await H.looks(); const asked = H.units.join(), posts0 = H.posts.length; H.gate.refuse = false;
      if (asked !== 'stash-reachable' || posts0) throw new Error(`NOT FORMED: the look that comes back is refused by the spend gate (${asked}, ${posts0})`);
      STORES.notice.put(H, 'WORD-NEW', { held: { kind: 'not-running' } }); H.strip(); const n = H.later.length; H.jm.drainNotifs(CID); await H.looks();   // a later chain whose own notice has left by another road
      return { n, posts: H.posts.length, units: H.units.join() };
    } finally { H.deliver.closeRetries(); H.kill(); TC._newProcess(); }
  };
  const x = await go(SH), red = await go(copyOf(SP, [[" if (why !== 'handed' && why !== 'held') leftTo.delete(cid);", '']], 'a refused word stays asked for'));
  ok(x.n === 1 && x.posts === 0 && x.units === 'stash-reachable', 'refused by the spend gate: a later look asks nothing for it (it rides the next prompt)', x);
  ok(red.posts === 1, 'RED CONTROL (what was refused stays asked for): a later look posts it, one more unit', red);
});

console.log('⑤ the answer\'s mark stays its own');
await run('⑤ a press meanwhile', async () => {
  const go = async (S) => {
    const H = hub(dirOf('mark'), { S });
    try {
      const s = H.goLive(); STORES.message.put(H, 'WORD-REF', { ref: 'm-1' }); await H.answer(); H.gate.refuse = true;
      await H.press(); await H.quiet(); const mark = (oneOf(STORES.message.all(H), 'WORD-REF') || {}).ho || null;
      lost(s); return { mark, out: (oneOf(STORES.message.all(H), 'WORD-REF') || {}).wentOut === true };
    } finally { H.deliver.closeRetries(); H.kill(); TC._newProcess(); }
  };
  const x = await go(SH), red = await go(TAKES_ALL);
  ok(x.mark === 'carry' && x.out, 'a press while an answer holds the words: they stay held, and once the answer is lost their sender is told that they had gone out', x);
  ok(red.mark === null && !red.out, 'RED CONTROL (the release\'s list, the spend gate refusing): the refused hand-over frees words that are on their way, and hides that they went out', red);
});

console.log('⑥ a conversation being resumed');
const peerWake = (H) => H.deliver.parkEndedWake(CID, { producer: 'groups', spendReason: 'peer-message', kind: 'peer', fromName: 'gamma', cardText: 'come back to this', sender: 'gamma', meta: { gid: 'g-1', at: 1 } });
await run('⑥ a peer\'s wake', async () => {
  const go = async (S) => {
    const H = hub(dirOf('peer'), { S });
    try {
      const s = H.goLive(); STORES.message.put(H, 'WORD-HELD'); await H.answer(); H.ends(); H.groups.pending = 1; peerWake(H);
      await H.advance(3 * MIN);
      const now = { reopens: H.reopens, posts: H.posts.length, said: times(H.posts, 'WORD-HELD'), units: H.units.join(), mark: (oneOf(STORES.message.all(H), 'WORD-HELD') || {}).ho || null, wakes: H.wakes.map((w) => w.outcome).join() };
      lost(s); for (let i = 0; i < 3; i++) { H.c.now += MIN; await H.looks(); }
      return { ...now, later: times(H.posts, 'WORD-HELD'), all: H.units.join() };
    } finally { H.deliver.closeRetries(); H.kill(); TC._newProcess(); }
  };
  const x = await go(SH), red = await go(copyOf(SP, [["(prep.code === 'nothing_waiting' || prep.claimed) && bare", "prep.code === 'nothing_waiting' && bare"]], 'a held word refuses a peer\'s wake'));
  ok(x.reopens === 1 && x.posts === 1 && x.said === 0 && x.units === 'peer-message' && x.mark === 'carry' && x.wakes === 'delivered', 'a peer wakes it while an answer of its last run holds another word: it is resumed for the peer, one unit, the held word not in the frame', x);
  ok(x.later === 1 && x.all === 'peer-message,stash-reachable', 'that answer lost: the word left out of the frame is handed once', x);
  ok(red.reopens === 0 && red.posts === 0, 'RED CONTROL (a held word refuses the claim): the peer\'s wake waits for words that are not its own', red);
  const ends = await go(copyOf(SP, [['      if (out.ok) comeBack(here(), prep.passed);', '      ']], 'nobody comes back for what the frame left out'));
  ok(ends.posts === 1 && ends.later === 0, 'RED CONTROL (its come-back cut): the word left out waits for a prompt nobody types', ends);
});
await run('⑥ the last door', async () => {
  const go = async ({ S = SH, W = DWO, J = JobManager, gone = false } = {}) => {
    const H = hub(dirOf('door'), { S, W, J });
    try {
      H.goLive(); H.ends(); H.groups.pending = 1; peerWake(H); let formed = false, live = null;
      H.jm.jobs.set('jb-late', { id: 'jb-late', name: 'late', notifyLog: [] });   // a job's result rides the same wake: its log hears the end
      H.deliver.parkEndedWake(CID, { producer: 'jobs', spendReason: 'job-notification', kind: 'notification', fromName: 'Background Work · late', meta: { jobId: 'jb-late', jobName: 'late' } });
      H.atReopen = async () => { live = H.sessions.get(WID); if (gone) { H.groups.pending = 0; formed = true; return; } STORES.message.put(H, 'WORD-LATE'); H.groups.pending = 0; const a = await H.answer(); formed = String(a.context || '').includes('WORD-LATE') && (oneOf(STORES.message.all(H), 'WORD-LATE') || {}).ho === 'carry'; };   // the group's message has left by another road (taken back, or read elsewhere); its own first answer holds what came meanwhile
      await H.advance(3 * MIN);
      if (!formed) throw new Error('NOT FORMED: the resumed session\'s own answer tells the late words');
      return { reopens: H.reopens, posts: H.posts.length, units: H.units.length, wakes: H.wakes.map((w) => `${w.outcome}/${w.code}`).join(), refused: H.windowLines.filter((l) => l && l.refused).length, window: H.windowLines.map((l) => l && l.key).join(), log: ((H.jm.jobs.get('jb-late').notifyLog || []).filter((l) => l.lane === 'wake').pop() || {}).reason, ...await (async () => { lost(live); for (let i = 0; i < 3; i++) { H.c.now += MIN; await H.looks(); } return { later: times(H.posts, 'WORD-LATE'), all: H.units.join() }; })() };
    } finally { H.deliver.closeRetries(); H.kill(); TC._newProcess(); }
  };
  const x = await go(), said = await go({ W: copyOf(WP, [["    if (ho && ho.code === 'in_flight') return { ok: true, outcome: 'running', code: 'claimed',", "    if (false) return { ok: true, outcome: 'running', code: 'claimed',"]], 'the last door says a failure') }), twice = await go({ S: TAKES_ALL });
  const RESUMED = 'resumed its ended owner to deliver this', oldLog = await go({ J: copyOf('src/jobs.js', [["resumed = delivered || (extra.outcome === 'running' && (extra.code === 'claimed' || extra.code === 'nothing_waiting'));", 'resumed = delivered;']], 'the job log says it was not resumed').JobManager });
  const goneLog = await go({ gone: true, J: copyOf('src/jobs.js', [[" || extra.code === 'nothing_waiting'", '']], 'the job log of a wake whose words are gone').JobManager });
  const ends = await go({ S: copyOf(SP, [['        if (since.claimed) comeBack(here(), since.passed);', '        ']], 'the last door ends for good') });
  ok(x.reopens === 1 && x.posts === 0 && x.units === 0 && x.wakes === 'running/claimed' && x.refused === 0, 'the resumed session\'s own answer carries what waited: nothing is posted, no unit, no failure said', x);
  ok(x.log === RESUMED && /was not resumed/.test(String(oldLog.log)), 'the log of a job on that wake says it was resumed; RED CONTROL (the log\'s rule before the two readers): «was not resumed», of a conversation that runs', { log: x.log, old: oldLog.log });
  const SEEN = 'Resumed {when} to deliver: {what}', empty = await go({ gone: true }), mute = copyOf(WP, [["    if (ho && (ho.code === 'nothing_waiting' || ho.code === 'in_flight')) seen();", '    ']], 'the last door says nothing'), un = await go({ W: mute }), unE = await go({ W: mute, gone: true });
  ok(x.window === SEEN && empty.wakes === 'running/nothing_waiting' && empty.window === SEEN && empty.posts === 0, 'its window says what VibeSpace resumed it for, whether an answer carries the words or nothing waits any more', { x: x.window, empty });
  ok(empty.log === RESUMED && /was not resumed/.test(String(goneLog.log)), 'nothing waits any more: that log says it was resumed all the same; RED CONTROL (a word told alone counts): «was not resumed»', { log: empty.log, red: goneLog.log });
  ok(un.window === '' && unE.window === '', 'RED CONTROL (the last door says nothing): it runs, and nothing on its window says why', { un: un.window, unE: unE.window });
  ok(x.later === 1 && x.all === 'stash-reachable', 'its own answer lost: what it carried is handed once, one unit', x);
  ok(ends.posts === 0 && ends.later === 0, 'RED CONTROL (the last door ends for good): nobody hands it over', ends);
  ok(said.posts === 0 && said.refused === 1 && said.wakes.startsWith('failed'), 'RED CONTROL (the last door\'s line cut): its window says a hand-over failed where nothing did', said);
  ok(twice.posts === 1 && twice.units === 1, 'RED CONTROL (the release\'s list): the words its own answer carries are posted again, billed', twice);
});

report();
