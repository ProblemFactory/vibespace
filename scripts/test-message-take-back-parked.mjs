#!/usr/bin/env node
// test-message-take-back-parked.mjs — B-0ec4 (主开发 r15152, r15546 (h)): the second half of test-message-take-back, a suite of its own since the one
// row came near ten seconds. Over the same one world (scripts/lib/take-back-world.mjs): the REAL store, groups engine, ladder, retry park,
// queued-wakes record, hand-over and resume start. THE LAWS, each with its leg and its red control:
//   ⑤ the wakes parked for it end with no turn (the pace's, a stopped member's resume, before and during its reopen, and while its posting mark is written)
//   ⑥ what hangs on it: an await, a dispatched brief, a hand-over that did not go
//   ⑦ what is kept, written and sent of it: a clear reaches every holder of the words, nothing changed is not written, a page hears its own part
import { anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { REPO, ok, report, read, G, GE, DELIVER, ROOT, MUT, red, T0, A, B, X, NAMES, turns, until, leg, world, statesOf, textsSeen } from './lib/take-back-world.mjs';

const require = createRequire(import.meta.url);

console.log('⑤ the wakes parked for it');
await leg('⑤ a wake the pace held', async () => {
  const scene = async (tag, others, ge, { mode = null, newer = false } = {}) => {
    const W = world('paced-' + tag, ge ? { GE: ge } : {}), at = mode ? '' : '@xray ';
    const gid = await W.group('trio', A, [B, X]); await W.turnOf(X);
    if (mode) await W.eng.setNotify({ by: X, group: gid, notify: 'always' });
    W.c.now += 1000; await W.say(gid, A, at + 'the first');
    if (others) { W.c.now += 1000; await W.say(gid, B, at + 'beta\'s own'); }   // goes at once, before alpha's second is there: it carries nothing of it
    W.c.now += 1000; const s = (await W.say(gid, A, at + 'the second, within the minute')).message;
    if (others) { W.c.now += 1000; await W.say(gid, B, at + 'beta again'); }
    if (mode) await W.eng.setNotify({ by: X, group: gid, notify: mode });
    if (newer) W.deliver.owedEntries(X, 'groups')[0].meta.at += 1;   // a message newer than the log this take-back read asked for the same wake
    const owed = W.owed(X).length, posts = W.posts.length, auths = W.auths.length, told = [];
    W.deliver.onRetry((ev) => { told.push(ev); });
    const r = await W.eng.takeBack({ by: A, to: gid, ids: [s.vendorId] });
    const left = W.owed(X).map((e) => e.senders.map((c) => NAMES[c]).join('+')).join();
    await W.advanceTo(W.c.now + 15 * 60e3);
    const out = { owed, r: statesOf(r).split(',').pop(), left, more: W.posts.length - posts, auths: W.auths.length - auths, fell: told.filter((x) => x === 'fell').length, words: W.posts.slice(posts).map((p) => p.text).join('\n') };
    W.close(); return out;
  };
  const alone = await scene('alone', false);
  ok(alone.owed === 1 && alone.r === 'xray:taken-back' && alone.left === '' && alone.more === 0 && alone.auths === 0 && alone.fell === 0, 'the pace held its wake: it ends — no frame when the minute is over, no unit asked, no «it was not delivered» said', alone);
  const shared = await scene('shared', true);
  ok(shared.r === 'xray:taken-back' && shared.owed >= 1 && !shared.left.includes('alpha') && shared.left.includes('beta') && shared.more === 1 && shared.words.includes('beta again') && !shared.words.includes('within the minute'), 'another sender\'s wake in the same wait stands: it goes, for that one, under that one\'s name', { ...shared, words: undefined });
  const moded = await scene('mode', true, null, { mode: 'next-turn' }), modedX = await scene('mode-cut', true, red('src/server/groups-engine.js', 'return left.length === mine.length || (left.length > 0 && (left.some(asks) || !(lost || mine.some(asks))));', 'return left.some(asks);', 'only the mode is asked'), { mode: 'next-turn' });
  ok(moded.r === 'xray:taken-back' && moded.left === 'beta' && moded.more === 0 && moded.fell === 1 && modedX.r === 'xray:taken-back' && modedX.left === '' && modedX.fell === 0, 'xray stopped asking for wakes meanwhile: alpha\'s part ends in silence, and beta, who was told «sent in N s», is still told that it will not be — RED CONTROL (only the mode asked): beta hears nothing', { moded: { ...moded, words: undefined }, modedX: { ...modedX, words: undefined } });
  const newer = await scene('newer', false, null, { newer: true });
  ok(newer.left === 'alpha', 'a wake that a message newer than the log read here asked for too is left for its own frame to judge', { ...newer, words: undefined });
  const cut = await scene('cut', false, red('src/server/groups-engine.js', 'takeFrom(g, recs, member, { at, by }); withdrawWakes(g, member, records); }', 'takeFrom(g, recs, member, { at, by }); }', 'the parked wake stays'));
  ok(cut.left === 'alpha' && cut.fell === 1, 'RED CONTROL (the parked wake left alone): it stays owed and falls at its window, told as a delivery that failed', { ...cut, words: undefined });
});
await leg('⑤ a stopped member\'s resume', async () => {
  const DWO = require(path.join(REPO, 'src/server/delivery-wake.js')), RL = require(path.join(REPO, 'src/server/resume-line.js')), SH = require(path.join(REPO, 'src/server/stash-handover.js')), AR = require(path.join(REPO, 'src/agent-routes.js')), JM = require(path.join(REPO, 'src/job-model.js'));
  const scene = async (tag, when, { mod = DWO, sh = SH, dm = null } = {}) => {
    const live = new Set([A, B]), bounds = [], readNow = fs.readFileSync, heldFile = when.includes('held');
    // `held`: the park's file of the last run cannot be read at the start, and reads again later (`lift`)
    if (heldFile) fs.readFileSync = function (p, ...a) { if (path.basename(String(p)) === 'msg-retry.json') throw Object.assign(new Error('EIO'), { code: 'EIO' }); return readNow.call(this, p, ...a); };
    let W; try { W = world('stopped-' + tag, { ...(when === 'unread' ? { engine: { tailsBytes: 1 } } : {}), peerOf: (cid) => (live.has(cid) ? { name: cid, socketPath: '/dev/null' } : null), ...(dm ? { DELIVER: dm } : {}) }); } finally { fs.readFileSync = readNow; }
    if (heldFile && !W.deliver.retryHeldState()) throw new Error('NOT FORMED: the park\'s file is held');
    W.sessions.delete('w-xray');
    const gid = await W.pair(); await W.turnOf(X);   // «hello» is read: what waits for xray from here is what this scene sends
    const side = when === 'unread' ? await W.group('side', A, [B]) : null;
    const view = sh.create({ activeSessions: W.sessions, getDeliver: () => W.deliver, getJobs: () => null, getGroups: () => W.eng, broadcastSessions: () => { }, renderMsgStash: AR.renderMsgStash, renderNotifStash: JM.renderNotifStash, debounceMs: 5, log: { log() { }, warn() { } }, now: () => W.c.now, dataDir: W.dataDir });
    let starts = 0, lateEnd = false;   // `lateEnd`: the first start has said its last word — its hand-over's end, or an answer with none to run
    const line = RL.createResumeLine({ start: (e) => { const p = e.payload.run(e); if (!starts++) p.then((x) => { if (!(x && x.rest)) lateEnd = true; }, () => { lateEnd = true; }); return p; }, log: () => { }, setTimer: (fn) => { bounds.push(fn); return fn; }, clearTimer: (fn) => { const i = bounds.indexOf(fn); if (i >= 0) bounds.splice(i, 1); } });   // the line's own bound, passed by hand
    let reopens = 0, take = async () => { }, r = null, answers = 0, beta = null, betaTold = null, missed = 0;
    const live1 = () => { live.add(X); W.sessions.set('w-xray', { claudeSessionId: X, backendSessionId: X, name: 'xray', mode: 'chat', backend: 'claude' }); };
    // beta's word lands while the session comes up: the ladder judged xray stopped, the park finds it running — «its next turn carries it»
    const betaSays = async () => { W.c.now += 1000; beta = await W.eng.sendToAgent({ from: B, to: X, text: 'beta has a word too', wake: false }); betaTold = W.deliver.parkEndedWake(X, { producer: 'groups', spendReason: 'peer-message', kind: 'peer', fromName: 'beta', cardText: 'beta has a word too', sender: B, meta: { gid: beta.group.id, at: beta.message.at } }); };
    // …or a job's result does: its words in the stash, then the same question of the park
    const jobSays = () => { W.deliver.stashFor(X, { source: 'agent', kind: 'notification', fromName: 'Background Work · build', text: 'the build is done' }); betaTold = W.deliver.parkEndedWake(X, { producer: 'jobs', spendReason: 'job-notification', kind: 'notification', fromName: 'Background Work · build', meta: { jobId: 'jb-1', jobName: 'build' } }); };
    const bound = async () => { for (const fn of bounds.splice(0)) fn(); await until(() => !W.deliver.retryPeek(X).length, 'the wake left the park at the line\'s bound'); };   // the start runs on: a late one
    // beta wakes xray too while nobody is there yet: a wake of its own, owed, whose timer is due at once — it runs into the start that holds the claim
    const betaWakes = async () => { W.c.now += 1000; await W.eng.sendToAgent({ from: B, to: X, text: 'beta wakes it too', wake: true }); for (const t of W.c.timers.splice(0)) t.fn(); await until(() => !W.deliver.endedEntries(X).length, 'beta\'s own wake was turned away'); };
    // beta's word of before, unread: owed to it by the last run's file, or asked for in a start's very last step
    const before = heldFile || when === 'late-gap' ? await W.eng.sendToAgent({ from: B, to: X, text: 'beta asked before', wake: false }) : null;
    const lift = async () => {
      W.c.now += 31e3; const meta = { gid: before.group.id, at: before.message.at };
      fs.writeFileSync(path.join(W.dataDir, 'msg-retry.json'), JSON.stringify({ [X]: [{ id: 'rt-old-1', cid: X, text: null, fromName: 'beta', cardText: 'beta asked before', kind: 'peer', spendReason: 'peer-message', producer: 'groups', producers: ['groups'], key: null, meta, metas: [meta], senders: [B], held: { why: 'ended', reason: '' }, charged: null, firstAt: T0, nextAt: T0, attempts: [], deliveries: 1 }] }));
      await W.deliver.noteTurnEnd(null); await until(() => !W.deliver.retryHeldState(), 'the park\'s file reads again');
    };
    if (when === 'late-gap') { const free = view.releaseWake; view.releaseWake = (...a) => { free(...a); if (!betaTold) betaTold = W.deliver.parkEndedWake(X, { producer: 'groups', spendReason: 'peer-message', kind: 'peer', fromName: 'beta', cardText: 'beta asked before', sender: B, meta: { gid: before.group.id, at: before.message.at } }); }; }
    const unread = async () => { const { readTail, readTailAsync } = W.store, no = (f) => (...a) => { if (a[1] === gid) throw Object.assign(new Error('EIO'), { code: 'EIO' }); return f(...a); }; await W.post(side, A, 'a word elsewhere', { wake: false }); Object.assign(W.store, { readTail: no(readTail), readTailAsync: no(readTailAsync) }); return () => Object.assign(W.store, { readTail, readTailAsync }); };   // …once memory holds the other group alone
    let readable = () => { };
    const orch = mod.create({
      resumeLine: line, getStashHandover: () => view, now: () => W.c.now, log: () => { },
      seams: {
        keyOf: (cid) => ({ sessionKey: 'claude:' + cid }), isArchived: () => false, rowOf: () => ({ headless: true, resumeContinues: 'goal' }), noteResumed: () => { },
        factsOf: async () => { if (when === 'line') await take(); if (when === 'unread') readable = await unread(); return { goal: 'none', timerMark: null, queue: 0, mode: 'chat', cwd: '/w', hostId: null, kept: true, stopReason: 'dead-socket-at-boot', stoppedAt: T0 - 60e3, endedBy: null, accountId: null }; },
        reopen: async () => {
          reopens++;
          if (when === 'reopen') await take();
          if (when === 'late-early') await take();
          if (when === 'inbox') { await take(); setImmediate(betaSays); }
          if (when.startsWith('late')) await bound();
          if (['late', 'late-over', 'late-first', 'late-gap', 'late-held'].includes(when)) await take();
          if (when === 'held') await take();
          if (heldFile) await lift();
          if (heldFile) await take();
          if (when === 'late-gone') return { ok: false, why: 'it did not come up' };
          if (when === 'late-twin' || when === 'late-first') await betaWakes();
          if (when === 'late-twin') await take();
          live1();
          if (when === 'job') { jobSays(); await take(); }
          if (when === 'stamp') await betaSays();
          if (when === 'rides' || when === 'late-rides') { await betaSays(); await take(); }
          if (['over', 'late-over', 'late-early'].includes(when)) { if (!r) await take(); await betaSays(); }
          return { ok: true, sessionId: 'w-xray' };
        },
        markPosting: async (cid) => { if (when === 'stamp' && !missed++) return 'not-landed'; const mark = W.deliver.markEndedPosting(cid); if (when.startsWith('mark')) await take(); if (when === 'mark-beta') await betaSays(); return mark; }, markResumed: (cid, f) => W.deliver.markEndedResumed(cid, f), inboxOf: (cid) => ({ open: live.has(cid) && (when !== 'inbox' || !!betaTold) }),
        noteLateWake: (cid, e, x) => { lateEnd = true; return W.deliver.noteLateWake(cid, e, x); }, forgetLateStart: (cid, e) => { lateEnd = true; W.deliver.forgetLateStart(cid, e); },
      },
      spendGuard: { authorize: () => ({ ok: true }) }, identityOf: () => ({ key: 'slot-1', name: 'Personal' }), quotaVerdictFor: () => ({ usable: true }), usageCacheKeyFor: () => 'k-1', jobGrantOf: () => ({ granted: false, by: null }), sleep: () => (when === 'inbox' ? until(() => betaTold, 'beta asks before the inbox opens') : Promise.resolve()),
    });
    W.c.now += 1000;
    const s = await W.eng.sendToAgent({ from: A, to: 'xray', text: 'come back to this', wake: true });
    if (when === 'posting') W.answers.push(async () => { await take(); return { ok: true, phase: 'written' }; });   // a paired machine holds the frame until the session's inbox opens
    if (when === 'refused') W.answers.push({ ok: false, phase: 'connect', reason: 'nobody listens' });
    const owed = W.deliver.endedEntries(X).length, auths = W.auths.length;   // the send asked the ceiling once, and gave it back when nobody was there: counted from here
    take = async () => { if (!r) r = await W.eng.takeBack({ by: A, to: X, ids: [s.message.vendorId] }); };
    if (when === 'park') { await take(); }
    W.deliver.onRetry((ev) => { if (ev === 'wake') answers++; });
    const left = W.deliver.endedEntries(X).length;
    W.deliver.registerEndedWake((cid, e) => orch.onEndedWake(cid, e));
    if (when === 'stamp') { for (const t of W.c.timers.splice(0)) t.fn(); await until(() => missed === 1 && W.deliver.endedEntries(X).some((e) => !e.inflight), 'the posting mark missed the disk, and the wake is still owed'); await take(); }
    await W.advanceTo(W.c.now + 60e3); await turns(20); await W.settle();
    // beta's line is written off the loop (record 4764): a start that gives up at once has ended before beta asks. Read once beta has heard, and a turn for beta has had its time to come
    if (when === 'inbox') { await until(() => betaTold, 'beta has asked'); await W.advanceTo(W.c.now + 60e3); await turns(20); await W.settle(); }
    if (when.startsWith('late')) { await until(() => lateEnd, 'the late start has said its last word'); await turns(20); await W.advanceTo(W.c.now + 60e3); await turns(20); await W.settle(); }   // the late start has answered, and what it left owed is asked again
    readable();
    if (when === 'refused') await take();
    const out = { owed, left: when === 'park' ? left : W.deliver.endedEntries(X).length, r: r && statesOf(r), reopens, posts: W.posts.length, auths: W.auths.length - auths, state: W.state(s.group.id, s.message), gid: gid === s.group.id };
    if (when === 'none') out.answers = answers;
    if (betaTold) out.told = betaTold.live === true;
    if (when === 'posting') out.handed = (await W.turnOf(X)).text.includes('come back to this');
    if (when === 'job') out.reason = (W.auths[W.auths.length - 1] || {}).reason;
    if (when === 'job') out.words = W.posts.map((p) => p.text).join('\n').includes('the build is done');
    live1(); W.deliver.parkEndedWake(X, { producer: 'probe', spendReason: 'peer-message' }); out.late = W.deliver.withdrawOwed(X, 'probe', () => 'end');   // asked last: a delivery that comes now rides no start that is over
    W.close(); return out;
  };
  const none = await scene('none', 'none');
  ok(none.owed === 1 && none.reopens === 1 && none.posts === 1 && none.gid, 'the scene: a wake to a stopped xray is owed, resumes it and hands it one frame', none);
  const park = await scene('park', 'park');
  ok(park.owed === 1 && park.left === 0 && park.r === 'xray:taken-back' && park.reopens === 0 && park.posts === 0 && park.auths === 0, 'taken back while it waits: xray is not resumed, nothing is asked of the ceiling', park);
  const inLine = await scene('line', 'line');
  ok(inLine.r === 'xray:taken-back' && inLine.reopens === 0 && inLine.posts === 0 && inLine.left === 0, 'taken back while its start stands in the resume line: not resumed', inLine);
  const during = await scene('reopen', 'reopen');
  ok(during.r === 'xray:taken-back' && during.reopens === 1 && during.posts === 0 && during.auths === 0 && during.left === 0 && during.state === 'taken-back', 'taken back while its session is being resumed: the session stands idle — no frame, no turn, no unit', during);
  // the two doors after the reopen: the start asks its own entry, the hand-over asks whether anything still waits
  const start = red('src/server/delivery-wake.js', 'if (entry.withdrawn) { sh.releaseWake(cid, claim);', 'if (false) { sh.releaseWake(cid, claim);', 'the start does not ask'), door = red('src/server/stash-handover.js', 'if (prep.bare && groupsWaitingFor(here()) === 0) {', 'if (false) {', 'the hand-over does not ask');
  const one = await scene('one', 'reopen', { mod: start }), cut = await scene('cut', 'reopen', { mod: start, sh: door });
  ok(one.posts === 0 && one.auths === 0 && cut.r === 'xray:taken-back' && cut.posts === 1, 'the hand-over\'s own question holds alone — RED CONTROL (neither asks): a frame is posted and a turn billed for a message nobody will show xray', { one, cut });
  const late = await scene('late', 'late'), lateX = await scene('late-cut', 'late', { sh: door, dm: red('src/server/conversation-deliver.js', "if (r && r.code === 'start_bound') noteLate(cid, e);", "if (false) noteLate(cid, e);", 'a late start is forgotten') });
  ok(late.r === 'xray:taken-back' && late.reopens === 1 && late.posts === 0 && late.auths === 0 && late.late === 0, 'the start passed the line\'s bound and answers later, its message taken back in between: it hands nothing over', late);
  ok(lateX.posts === 1, 'RED CONTROL (a late start forgotten, the hand-over does not ask): it posts, and a turn is billed', lateX);
  // …and while the posting mark is on its way to the disk (record 4737: that landing is waited for): the wake is being posted, so no take-back ends it, and the last door decides
  const mark = await scene('mark', 'mark'), markX = await scene('mark-cut', 'mark', { sh: door }), markB = await scene('mark-beta', 'mark-beta'), markY = await scene('mark-beta-cut', 'mark-beta', { sh: red('src/server/stash-handover.js', 'if (prep.bare && groupsWaitingFor(here()) === 0) {', 'if (prep.bare) {', 'the hand-over does not ask what waits in the groups') });
  ok(mark.r === 'xray:taken-back' && mark.state === 'taken-back' && mark.reopens === 1 && mark.posts === 0 && mark.auths === 0 && mark.left === 0 && markX.r === 'xray:taken-back' && markX.posts === 1, 'taken back while the posting mark is on its way to the disk: nothing is posted — RED CONTROL (the hand-over does not ask): a turn is billed for nobody', { mark, markX });
  ok(markB.r === 'xray:taken-back' && markB.state === 'taken-back' && markB.told === true && markB.reopens === 1 && markB.posts === 1 && markB.auths === 1 && markB.left === 0 && markY.told === true && markY.posts === 0, 'and beta, who asks in that same wait, is handed over — RED CONTROL (the hand-over does not ask what waits in the groups): beta was told «its next turn carries it», and no turn comes', { markB, markY });
  // somebody else's word rides that resume
  const RIDE = '    for (const e of went ? [] : startsOf(cid)) if (live || e !== own) { onStart(e, delivery); holds(e); }   // B-0ec4: a start that runs hands this one\'s words over too (its own entry takes it below)\n', mineToo = (x) => x.r === 'xray:taken-back' && x.state === 'taken-back' && x.reopens === 1 && x.posts === 1 && x.left === 0 && x.late === 0;
  const rides = await scene('rides', 'rides'), over = await scene('over', 'over');
  ok([rides, over].every((x) => x.told === true && x.r === 'xray:taken-back' && x.state === 'taken-back' && x.reopens === 1 && x.posts === 1 && x.auths === 1), 'beta was told «its next turn carries it» because of that resume: alpha\'s take-back leaves the hand-over to beta, whichever came first', { rides, over });
  const ridesX = await scene('rides-cut', 'rides', { dm: red('src/server/conversation-deliver.js', RIDE, '', 'who rides a resume is not known') });
  ok(ridesX.told === true && ridesX.posts === 0, 'RED CONTROL (who rides it not known): the hand-over ends with alpha\'s message, and beta\'s word waits in a session that stands idle', ridesX);
  const lateRides = await scene('late-rides', 'late-rides'), lateOver = await scene('late-over', 'late-over');
  ok([lateRides, lateOver].every((x) => x.told === true && x.r === 'xray:taken-back' && x.state === 'taken-back' && x.reopens === 1 && x.posts === 1 && x.auths === 1 && x.late === 0), 'the same where that start had passed the line\'s bound: it is beta\'s now, whichever came first', { lateRides, lateOver });
  const lateX2 = await scene('late-rides-cut', 'late-rides', { dm: red('src/server/conversation-deliver.js', ', ...lateFor(cid)];', '];', 'who rides a late start is not known') });
  ok(lateX2.told === true && lateX2.posts === 0, 'RED CONTROL (who rides a late start not known): beta was told «its next turn carries it», and no turn comes', lateX2);
  const early = await scene('late-early', 'late-early'), earlyX = await scene('late-early-cut', 'late-early', { dm: red('src/server/conversation-deliver.js', "if (r && r.code === 'start_bound') noteLate(cid, e);", "if (r && r.code === 'start_bound' && !e.withdrawn) noteLate(cid, e);", 'a start whose message was taken back is not known as late') });
  ok(mineToo(early) && early.told === true && early.auths === 1 && earlyX.told === true && earlyX.posts === 0, 'taken back BEFORE the line\'s bound: the start is known past it, and beta\'s word takes it over — RED CONTROL (it is forgotten there): beta was told «its next turn carries it», and no turn comes', { early, earlyX });
  // …while the session it resumed has not opened its inbox yet
  const inbox = await scene('inbox', 'inbox'), inboxX = await scene('inbox-cut', 'inbox', { mod: red('src/server/delivery-wake.js', '    const inbox = await inboxOpened(cid, r.sessionId);\n', "    if (entry.withdrawn) { sh.releaseWake(cid, claim); return { ok: true, outcome: 'running', code: 'taken-back', sessionId: r.sessionId }; }\n    const inbox = await inboxOpened(cid, r.sessionId);\n", 'the start gives up before the inbox opens') });
  ok(mineToo(inbox) && inbox.told === true && inbox.auths === 1 && inboxX.told === true && inboxX.posts === 0, 'taken back before the session\'s inbox opens, and beta asks before it does: the start waits on and hands beta\'s word over — RED CONTROL (it gives up at once): beta was told «its next turn carries it», and no turn comes', { inbox, inboxX });
  // …in the very last step of a late start: its answer «taken back» is made, its end is not written down yet
  const gap = await scene('late-gap', 'late-gap'), gapX = await scene('late-gap-cut', 'late-gap', { dm: red('src/server/conversation-deliver.js', "    if (known && r.code === 'taken-back') {   // …and somebody", '    if (false) {   // …and somebody', 'a late start\'s answer is the last word') });
  ok(mineToo(gap) && gap.told === true && gap.auths === 1 && gapX.told === true && gapX.posts === 0, 'beta takes a late start over between its answer and its end: it is owed again and the session it resumed is handed the frame, never a second resume — RED CONTROL (the answer the last word): no turn comes', { gap, gapX });
  // …or is owed one already, by the last run's file, which reads again while the start runs
  const LIFT = "          if (isEnded(e) && live && live.withdrawn) {", LATE = "          if (isEnded(e)) for (const s of lateOf(cid)) onStart(s, withRiders(e), false);   // B-0ec4: a start past the line's bound hands over for this one too (it holds the claim: one in the line may be turned away by it)\n";
  const held = [await scene('held', 'held'), await scene('held-first', 'held-first'), await scene('late-held', 'late-held'), await scene('late-held-first', 'late-held-first')];
  ok(held.every((x) => mineToo(x) && x.auths === 1), 'a wake owed to beta comes back from the last run\'s file while the start runs, in the line or past its bound, before or after alpha\'s take-back: one resume, one turn, beta\'s', held);
  const heldX = await scene('held-cut', 'held', { dm: red('src/server/conversation-deliver.js', LIFT, '          if (false) {', 'it folds into the resume of a message taken back') }), heldY = await scene('late-held-cut', 'late-held', { dm: red('src/server/conversation-deliver.js', LATE, '', 'a late start is not told of it') });
  ok([heldX, heldY].every((x) => x.r === 'xray:taken-back' && x.posts === 0), 'RED CONTROLS (it folds into the resume of a message taken back; a late start is not told of it): beta\'s wake ends with no turn', { heldX, heldY });
  // …or wakes xray by itself while nobody is there yet: that wake is turned away by the start that holds the claim (`auths`: beta's own send asked the ceiling, and gave it back)
  const twin = await scene('late-twin', 'late-twin'), first = await scene('late-first', 'late-first');
  ok([twin, first].every((x) => mineToo(x) && x.auths === 2), 'beta\'s own wake runs into that late start: the hand-over is beta\'s, whichever of the two came first, and it is one turn', { twin, first });
  const cutAlone = red('src/server/conversation-deliver.js', 'if (live || e !== own) { onStart(e, delivery); holds(e); }', 'if (live) { onStart(e, delivery); holds(e); }', 'a wake of its own rides nothing'), twinX = await scene('late-twin-cut', 'late-twin', { dm: cutAlone }), firstX = await scene('late-first-cut', 'late-first', { dm: cutAlone });
  ok([twinX, firstX].every((x) => x.r === 'xray:taken-back' && x.posts === 0), 'RED CONTROL (a wake of its own rides nothing): beta was told xray is being resumed, and no turn comes', { twinX, firstX });
  // an answer that keeps the wake owed keeps who rides it
  const stamp = await scene('stamp', 'stamp'), stampX = await scene('stamp-cut', 'stamp', { dm: red('src/server/conversation-deliver.js', "        delete e.inflight;\n        if (r && r.code === 'start_bound')", "        delete e.inflight; delete e.riders;\n        if (r && r.code === 'start_bound')", 'riders leave with any answer') });
  const stampY = await scene('stamp-line', 'stamp', { dm: red('src/server/conversation-deliver.js', 'const asked = ended ? withRiders(e) : e;', 'const asked = ended && e.inflight ? withRiders(e) : e;', 'riders are asked for in the line alone') });
  ok(mineToo(stamp) && stamp.told === true && stamp.auths === 1 && [stampX, stampY].every((x) => x.told === true && x.r === 'xray:taken-back' && x.posts === 0), 'its posting mark missed the disk and the wake is asked again: alpha takes back in between, and the next try is beta\'s — RED CONTROLS (riders leave with any answer; or are asked for in the line alone): it ends with alpha\'s, and beta waits', { stamp, stampX, stampY });
  // a job's result, stashed while the session came up
  const job = await scene('job', 'job'), jobX = await scene('job-cut', 'job', { sh: red('src/server/stash-handover.js', '        const since = prepareHandOver(of, id);', "        const since = { ok: false, code: 'nothing_waiting' };", 'what came during the resume is not claimed') });
  ok(job.told === true && job.r === 'xray:taken-back' && job.posts === 1 && job.words && job.auths === 1 && job.reason === 'job-notification', 'a job\'s result came during that resume and was told the same: the hand-over carries its words, one turn, asked of the ceiling as a job\'s', job);
  const jobY = await scene('job-reason', 'job', { dm: red('src/server/conversation-deliver.js', '      if (first && why[first]) Object.assign(e, { producer: first, spendReason: why[first] });\n', '', 'the turn keeps the first asker\'s reason') });
  ok(jobY.posts === 1 && jobY.reason === 'peer-message', 'RED CONTROL (the turn keeps the first asker\'s reason): the job\'s turn is counted as a peer\'s', jobY);
  ok(jobX.told === true && jobX.posts === 0, 'RED CONTROL (what came during the resume not claimed): the result waits in a session that stands idle', jobX);
  // the turn's own report is the delivery: from the hand-over's last door on it is on its way
  const posting = await scene('posting', 'posting'), postingX = await scene('posting-cut', 'posting', { sh: red('src/server/stash-handover.js', 'starts = prep.bare ? reportStarts(to) : null;', 'starts = null;', 'a frame on its way says nothing') });
  ok(posting.r === 'xray:too-late/on-its-way' && posting.posts === 1 && posting.handed && posting.auths === 1, 'its frame has left for a machine that holds it until the inbox opens: too late, and the turn it starts reads the message', posting);
  ok(postingX.r === 'xray:taken-back' && postingX.posts === 1 && !postingX.handed, 'RED CONTROL (a frame on its way says nothing): alpha is told «taken back», and a turn is billed for a report that holds nothing', postingX);
  const refused = await scene('refused', 'refused'), refusedX = await scene('refused-cut', 'refused', { sh: red('src/server/stash-handover.js', '      if (starts) starts(r);\n', '', 'a frame that did not go is not told') });
  ok(refused.r === 'xray:taken-back' && refused.posts === 0 && refusedX.r === 'xray:too-late/on-its-way', 'a frame that did not go gives it back — RED CONTROL (not told): alpha hears «on its way» for words nobody carries', { refused, refusedX });
  // …until that turn begins: on its way is then what its report holds, and what found no room there waits again
  const began = async (tag, play, ge = null) => {
    const W = world('began-' + tag, ge ? { GE: ge } : {}), one = await W.group('one', A, [X]), two = await W.group('two', A, [X]); await W.turnOf(X);
    const m1 = (await W.post(one, A, 'the older word ' + 'x'.repeat(300), { wake: false })).message, m2 = (await W.post(two, A, 'the newer word', { wake: false })).message;
    W.eng.reportStarts(X)({ ok: true }); W.c.now += 1000;
    if (play !== 'out') W.eng.turnBegan(X);   // src/agent-routes.js, right before it composes (pinned below)
    let shown = '';
    if (play === 'part') { const rep = W.eng.reportsForTurn(X, { budget: 700 }); shown = rep.text; }
    if (play === 'unfit') { const rep = W.eng.reportsForTurn(X, { budget: 4000 }); shown = rep.text; W.eng.reportsNotSent(X, rep.marks); }
    const r1 = statesOf(await W.eng.takeBack({ by: A, to: one, ids: [m1.vendorId] })), r2 = statesOf(await W.eng.takeBack({ by: A, to: two, ids: [m2.vendorId] })); W.close();
    return { r: [r1, r2].map((x) => x.replace('xray:', '')).join(), shown: [shown.includes('the older word'), shown.includes('the newer word')].join() };
  };
  const WAY = 'too-late/on-its-way', BACK = 'taken-back', bg = { out: await began('out', 'out'), part: await began('part', 'part'), unfit: await began('unfit', 'unfit'), none: await began('none', 'none') };
  ok(bg.out.r === `${WAY},${WAY}` && bg.part.shown === 'false,true' && bg.part.r === `${BACK},${WAY}` && bg.unfit.shown === 'true,true' && bg.unfit.r === `${BACK},${BACK}` && bg.none.r === `${BACK},${BACK}`, 'the turn of that frame has begun: on its way is what its report holds — a group it had no room for, a report that did not fit the answer, no report at all: those messages wait, and are their sender\'s to take back', bg);
  const outlives = red('src/server/groups-engine.js', 'if (x.start) noMoreOnItsWay(x); }', '; }', 'the frame\'s stretch outlives its turn\'s report'), bgX = { part: await began('part-cut', 'part', outlives), unfit: await began('unfit-cut', 'unfit', outlives), none: await began('none-cut', 'none', outlives) };
  ok(Object.values(bgX).every((x) => x.r === `${WAY},${WAY}`), 'RED CONTROL (the frame\'s stretch outlives it): their sender hears «on its way» for words that turn did not carry', bgX);
  const route = fs.readFileSync(path.join(REPO, 'src/agent-routes.js'), 'utf8'), at = (t) => { const i = route.indexOf(t); return i >= 0 && route.indexOf(t, i + 1) < 0 ? i : -1; }, atBegan = at('ge.turnBegan?.(myCid);'), atRep = at('ge.reportsForTurn(myCid, {');
  const depthOf = (t) => (/^( *)/.exec(route.slice(route.lastIndexOf('\n', at(t)) + 1)) || [])[1].length, line = (/^ *(.*?) *\/\//.exec(route.slice(route.lastIndexOf('\n', atBegan) + 1)) || [])[1];
  ok(atBegan > 0 && atRep > atBegan && !/\bawait\b/.test(route.slice(atBegan, atRep)) && line === 'ge.turnBegan?.(myCid);' && depthOf('ge.turnBegan?.(myCid);') === depthOf('const room = Math.min(GROUP_REPORT_BUDGET,'), 'the prompt hook says that the turn began right before it composes the turn\'s report, with nothing awaited in between, and says it whether or not there is room for a report (its one door)', { atBegan, atRep, line });
  // how many wait cannot be told: the wake goes
  const blind = await scene('unread', 'unread'), blindX = await scene('unread-cut', 'unread', { sh: red('src/server/stash-handover.js', '(pv.pending.length || !pv.unread)', 'true', 'a log that does not read counts as none') });
  ok(blind.reopens === 1 && blind.posts === 1 && blindX.reopens === 0 && blindX.posts === 0, 'the group\'s log does not read while the start asks what waits: not known is not «nothing», the wake goes — RED CONTROL (counted as none): it ends, and nobody is woken for alpha\'s message', { blind, blindX });
  // …and a log that did not read: the strip's tick never asks the disk for it again (a mount may hold the loop before it fails), only a change of its group does; a hand-over that must know has it read now
  const again = async (tag, ge = null) => {
    const W = world('again-' + tag, { engine: { tailsBytes: 1, tailsClock: () => W.c.now }, ...(ge ? { GE: ge } : {}) }), gid = await W.pair(), side = await W.group('side', A, [B]); await W.turnOf(X);   // the engine keeps ONE group's log in memory, the last asked
    const away = () => W.post(side, A, 'a word elsewhere', { wake: false }); await W.post(gid, A, 'one word', { wake: false }); await away();
    let sync = 0, off = 0, dark = true; const { readTail, readTailAsync } = W.store, seen = (a, n) => { if (a[1] === gid) { n(); if (dark) throw Object.assign(new Error('EIO'), { code: 'EIO' }); } };
    W.store.readTail = (...a) => { seen(a, () => { sync++; }); return readTail(...a); }; W.store.readTailAsync = (...a) => { seen(a, () => { off++; }); return readTailAsync(...a); };
    const look = (o) => { const v = W.eng.reportsForTurn(X, { preview: true, ...o }); return v.unread ? '?' : String(v.pending.length); };
    // a look, and where it had the log read off the loop, the look the strip takes once that read has ended
    const ask = async (o = {}) => { await turns(); const s = sync, n = off;   // (what the look before it began has ended)
      let v = look(o); if (off > n) { await W.eng.logsReady([gid]); await turns(); v += ' then ' + look(o); } return v + (off > n ? ' read' : '') + (sync > s ? ' read here' : ''); };
    const out = { first: await ask() }; W.c.now += 5000; out.tick = [await ask(), await ask()].join(); out.dark = await ask({ fresh: true });
    dark = false; W.c.now += 5000; out.tickAfter = await ask(); out.fresh = await ask({ fresh: true }); out.kept = await ask();
    await W.post(gid, A, 'a second word', { wake: false }); out.told = await ask(); await W.post(gid, A, 'a third word', { wake: false }); await away(); dark = true; out.moved = await ask(); out.movedTick = await ask();
    dark = false; await W.post(gid, A, 'a fourth word', { wake: false }); out.toldAfter = await ask(); W.close(); return out;
  };
  const ag = await again('head');
  ok(JSON.stringify(ag) === JSON.stringify({ first: '0 then ? read', tick: '?,?', dark: '? read here', tickAfter: '?', fresh: '1 read here', kept: '1', told: '2', moved: '2 then ? read', movedTick: '?', toldAfter: '0 then 4 read' }), 'a log memory does not hold is read off the loop, one that failed once and no more; the strip looks as often as it likes and never reads it here; a hand-over asks the disk itself, and what it learned is the strip\'s; the next message of the group has it read again', ag);
  const agX = await again('cut', red('src/server/groups-engine.js', 'log = fresh ? readLog(g.id) : shownLog(g);', 'log = shownLog(g);', 'a failed read is a fact for the hand-over too')), agY = await again('tick', red('src/server/groups-engine.js', 'if (notCounted.get(g.id) === (Number(g.lastAt) || 0)) throw ', 'if (false) throw ', 'the strip asks a failed log at every look'));
  ok(agX.dark === '?' && agX.fresh === '?' && agY.tick === '0 then 0 read,0 then 0 read', 'RED CONTROLS (the failed read kept as a fact for who must know; asked again at every look): the hand-over never learns that a word waits; every tick reads the dark log', { agX, agY });
  // a late start that never comes up is late no more
  const gone = await scene('late-gone', 'late-gone'), goneX = await scene('late-gone-cut', 'late-gone', { mod: red('src/server/delivery-wake.js', 'try { return over(await start()); } catch (e) { over(null); throw e; }', 'return start();', 'a late start that failed is kept') });
  ok(gone.reopens === 1 && gone.posts === 0 && gone.late === 0 && goneX.late === 1, 'a late start that did not come up is forgotten — RED CONTROL (kept): the next word to xray would ride a start that is over', { gone, goneX });
});
const STOPPED = { peerOf: (cid) => (cid === X ? null : { name: cid, socketPath: '/dev/null' }) };
const dueNow = (W) => { for (const t of W.c.timers.splice(0)) t.fn(); };
await leg('⑤ the hub stops while the start of a message taken back runs', async () => {
  const scene = async (tag, dm = null) => {
    const W = world('boot-' + tag, STOPPED); W.sessions.delete('w-xray'); W.c.now += 1000;
    const s = await W.eng.sendToAgent({ from: A, to: 'xray', text: 'come back to this', wake: true }); let r = null;
    W.deliver.registerEndedWake(async () => { r = statesOf(await W.eng.takeBack({ by: A, to: X, ids: [s.message.vendorId] })); return new Promise(() => { }); });
    dueNow(W); await until(() => r, 'taken back while its start runs'); W.close();
    const row = (JSON.parse(fs.readFileSync(path.join(W.dataDir, 'msg-retry.json'), 'utf8'))[X] || [])[0] || {}; let starts = 0;
    const V = world('boot-next-' + tag, { ...STOPPED, dir: W.dataDir, shared: { now: W.c.now, timers: [] }, ...(dm ? { DELIVER: dm } : {}) }); V.sessions.delete('w-xray');
    V.deliver.registerEndedWake(async () => { starts++; return { ok: true, outcome: 'delivered', sessionId: 'w-xray' }; }); await V.advanceTo(V.c.now + 60e3); await V.settle(); V.close();
    return { r, onDisk: !!row.withdrawn && !!row.inflight, starts };
  };
  const h = await scene('head'), x = await scene('cut', red('src/server/conversation-deliver.js', 'if (isEnded(e) && e.withdrawn) { notes.push(', 'if (false) { notes.push(', 'the next process offers it again'));
  ok(h.r === 'xray:taken-back' && h.onDisk && h.starts === 0, 'the next process finds the wake on disk with its mark, and resumes nobody for it', h);
  ok(x.onDisk && x.starts === 1, 'RED CONTROL (it is offered to the line again): xray is resumed for a message taken back', x);
});
await leg('⑤ a late start whose end never comes', async () => {
  const scene = async (tag, over, dm = null) => {
    const W = world('never-' + tag, { ...STOPPED, ...(dm ? { DELIVER: dm } : {}) }); W.sessions.delete('w-xray'); const starts = [];
    W.deliver.registerEndedWake((cid, e) => new Promise((end) => { starts.push({ e, end }); }));
    const wakes = async (from, text, n) => { W.c.now += 1000; const m = await W.eng.sendToAgent({ from, to: 'xray', text, wake: true }); dueNow(W); await until(() => starts.length === n, `start ${n} runs`); return m; };
    const s = await wakes(A, 'one', 1); starts[0].end({ ok: false, outcome: 'failed', code: 'start_bound', why: 'past the line\'s bound' }); await until(() => !W.deliver.endedEntries(X).length, 'it left the park at the line\'s bound');
    over(W); await wakes(B, 'two', 2); const old = starts[0].e, riders = (old.riders || []).length;
    await W.eng.takeBack({ by: A, to: X, ids: [s.message.vendorId] });
    W.deliver.noteLateWake(X, old, { ok: true, outcome: 'running', code: 'taken-back', sessionId: 'w-old' });   // …and it answers after all
    const out = { riders, judged: !!old.withdrawn, owed: W.deliver.retryPeek(X).length }; starts[1].end({ ok: true, outcome: 'delivered', sessionId: 'w-xray' }); await turns(20); W.close(); return out;
  };
  const hour = (W) => { W.c.now += 3600e3; }, ends = (W) => { W.deliver.noteConversationEnded(X, 'archived'); }, dead = (x) => x.riders === 0 && !x.judged && x.owed === 1;
  const h = await scene('hour', hour), e = await scene('ended', ends), open = await scene('open', () => { });
  ok(dead(h) && dead(e) && open.riders === 1, 'an hour later, or once its conversation was archived, a start that never answered is over: beta\'s word rides its own wake alone, no take-back is judged over the dead one, and an answer that comes after all makes no second wake owed (one still inside its hour takes the rider)', { h, e, open });
  const hX = await scene('hour-cut', hour, red('src/server/conversation-deliver.js', 'const LATE_START_MS = RETRY_MAX_MS;', 'const LATE_START_MS = Infinity;', 'a late start is kept for good')), eX = await scene('ended-cut', ends, red('src/server/conversation-deliver.js', '{ lateStarts.delete(cid); return queued.dropConversation(cid, why); }', '{ return queued.dropConversation(cid, why); }', 'an ended conversation keeps its late starts'));
  ok(hX.riders === 1 && eX.riders === 1, 'RED CONTROLS (no bound; the end of the conversation not heard): beta\'s word rides a start nobody will answer for', { hX, eX });
  const again = await scene('hour-again', hour, red('src/server/conversation-deliver.js', "if (known && r.code === 'taken-back') {", "if (r.code === 'taken-back') {", 'a dead start makes a wake owed again'));
  ok(again.owed === 2, 'RED CONTROL (its late answer believed): a second wake is owed to xray, for nobody', again);
});
await leg('⑤ somebody takes the start over', async () => {
  const scene = async (tag, dm) => {
    const W = world('over-' + tag, { peerOf: (cid) => (cid === X ? null : { name: cid, socketPath: '/dev/null' }), ...(dm ? { DELIVER: dm } : {}) }); W.sessions.delete('w-xray');
    W.c.now += 1000; const s = await W.eng.sendToAgent({ from: A, to: 'xray', text: 'come back to this', wake: true });
    const calls = []; let r = null, b = null;
    W.deliver.registerEndedWake(async (cid, e) => {
      calls.push((e.senders || []).map((c) => NAMES[c]).join('+'));
      if (calls.length > 1) return { ok: true, outcome: 'delivered', sessionId: 'w-xray' };
      r = statesOf(await W.eng.takeBack({ by: A, to: X, ids: [s.message.vendorId] }));   // while it stands in the line…
      W.c.now += 1000; b = await W.eng.sendToAgent({ from: B, to: 'xray', text: 'and beta', wake: true });   // …and beta wakes xray before that start has answered
      return { ok: false, outcome: 'refused', code: 'taken-back', why: 'taken back' };
    });
    await W.advanceTo(W.c.now + 60e3); await turns(20); await W.settle();
    const out = { r, calls, state: W.state(s.group.id, s.message), beta: b && W.state(b.group.id, b.message) }; W.close(); return out;
  };
  // it is written down before it is answered: a hub that dies here finds beta's wake in the file, not one whose message was taken back
  const disk = async (tag, dm) => {
    const W = world('over-disk-' + tag, { peerOf: (cid) => (cid === X ? null : { name: cid, socketPath: '/dev/null' }), ...(dm ? { DELIVER: dm } : {}) }); W.sessions.delete('w-xray');
    W.c.now += 1000; const s = await W.eng.sendToAgent({ from: A, to: 'xray', text: 'come back to this', wake: true }); let got = null;
    const row = () => { const e = (JSON.parse(fs.readFileSync(path.join(W.dataDir, 'msg-retry.json'), 'utf8'))[X] || [])[0]; return e ? (e.withdrawn ? 'nobody' : (e.senders || []).map((c) => NAMES[c]).join('+')) : 'no wake'; };
    W.deliver.registerEndedWake(async () => {
      if (got) return { ok: true, outcome: 'delivered', sessionId: 'w-xray' };
      await W.eng.takeBack({ by: A, to: X, ids: [s.message.vendorId] });
      W.c.now += 1000; const b = await W.eng.sendToAgent({ from: B, to: X, text: 'and beta', wake: false });
      const told = W.deliver.parkEndedWake(X, { producer: 'groups', spendReason: 'peer-message', kind: 'peer', fromName: 'beta', cardText: 'and beta', sender: B, meta: { gid: b.group.id, at: b.message.at } });
      got = { told: told.parked === true && told.merged === true, onDisk: row() };   // read in the same step as the answer
      return { ok: false, outcome: 'refused', code: 'taken-back', why: 'taken back' };
    });
    await W.advanceTo(W.c.now + 60e3); await turns(20); await W.settle(); W.close(); return got;
  };
  const dk = await disk('head'), dkX = await disk('cut', red('src/server/conversation-deliver.js', 'takeOverStart(e, d); if (now) writeRetryNow(); }', 'takeOverStart(e, d); }', 'a take-over answered before it is written'));
  ok(dk && dk.told && dk.onDisk === 'beta' && dkX && dkX.told && dkX.onDisk !== 'beta', 'a take-over is on disk under beta\'s name when beta is told — RED CONTROL (written later): the file still says otherwise at that moment, and a hub that dies there owes beta nothing', { dk, dkX });
  // two starts at once, one past the line's bound (it holds the claim) and one in the line, both for messages taken back: the wake a held file brings back is BOTH's
  const both = async (tag, dm) => {
    const readNow = fs.readFileSync; fs.readFileSync = function (p, ...a) { if (path.basename(String(p)) === 'msg-retry.json') throw Object.assign(new Error('EIO'), { code: 'EIO' }); return readNow.call(this, p, ...a); };
    let W; try { W = world('over-both-' + tag, { peerOf: (cid) => (cid === X ? null : { name: cid, socketPath: '/dev/null' }), ...(dm ? { DELIVER: dm } : {}) }); } finally { fs.readFileSync = readNow; }
    W.sessions.delete('w-xray'); const starts = [], before = await W.eng.sendToAgent({ from: B, to: X, text: 'beta asked before', wake: false }), meta = { gid: before.group.id, at: before.message.at };
    W.deliver.registerEndedWake((cid, e) => new Promise((end) => { starts.push({ e, end }); }));
    const wakes = async (text, n) => { W.c.now += 1000; const m = await W.eng.sendToAgent({ from: A, to: 'xray', text, wake: true }); for (const t of W.c.timers.splice(0)) t.fn(); await until(() => starts.length === n, `start ${n} runs`); return m.message.vendorId; };
    const ids = [await wakes('one', 1)]; starts[0].end({ ok: false, outcome: 'failed', code: 'start_bound', why: 'past the line\'s bound' }); await until(() => !W.deliver.endedEntries(X).length, 'the first start left the park');
    ids.push(await wakes('two', 2)); await W.eng.takeBack({ by: A, to: X, ids });
    if (!W.deliver.retryHeldState() || !starts.every(({ e }) => e.withdrawn)) throw new Error('NOT FORMED: a held park, and two starts nobody asks for');
    W.c.now += 31e3; fs.writeFileSync(path.join(W.dataDir, 'msg-retry.json'), JSON.stringify({ [X]: [{ id: 'rt-old-1', cid: X, text: null, fromName: 'beta', cardText: 'beta asked before', kind: 'peer', spendReason: 'peer-message', producer: 'groups', producers: ['groups'], key: null, meta, metas: [meta], senders: [B], held: { why: 'ended', reason: '' }, charged: null, firstAt: T0, nextAt: T0, attempts: [], deliveries: 1 }] }));
    await W.deliver.noteTurnEnd(null); await until(() => !W.deliver.retryHeldState(), 'the park\'s file reads again');
    const out = starts.map(({ e }) => (e.withdrawn ? 'nobody' : (e.senders || []).map((c) => NAMES[c]).join('+'))).join();
    starts[1].end({ ok: true, outcome: 'delivered', sessionId: 'w-xray' }); await turns(20); await W.settle(); W.close(); return out;
  };
  const bo = await both('head'), boX = await both('cut', red('src/server/conversation-deliver.js', '          if (isEnded(e)) for (const s of lateOf(cid))', '          if (isEnded(e) && !(live && live.withdrawn)) for (const s of lateOf(cid))', 'the start in the line alone takes it'));
  ok(bo === 'beta,beta' && boX === 'nobody,beta', 'whichever of the two reaches xray hands beta\'s words over — RED CONTROL (the one in the line alone is told): the other holds the claim, turns it away, and hands nothing over', { bo, boX });
  const t = await scene('head'), tx = await scene('cut', red('src/server/conversation-deliver.js', "        if (r && r.code === 'taken-back') {", '        if (false) {', 'the answer is the last word'));
  ok(t.r === 'xray:taken-back' && t.calls.join() === 'alpha,beta' && tx.calls.join() === 'alpha', 'a wake that comes while the start of a message taken back still runs takes that start over, and is asked for again under its own name — RED CONTROL (the answer the last word): beta\'s wake ends with alpha\'s', { t, tx });
});

console.log('⑥ what hangs on it');
await leg('⑥ an awaited reply, a question', async () => {
  const W = world('await');
  const gid = await W.pair(); await W.turnOf(X);
  const q = (await W.post(gid, X, 'which port?', { awaitReply: true })).message;
  const aw = () => { const e = W.eng.get(gid).awaits[q.vendorId]; return { answered: Number.isFinite(e.answeredAt), woke: Number.isFinite(e.wokeAt), state: G.awaitState(q, e, W.c.now).state }; };
  W.refuse.add(X);   // the ceiling refuses the reply's wake: the reply waits for a turn, unread
  const a1 = (await W.post(gid, A, 'port one')).message, held = aw();
  W.refuse.delete(X);
  const r = await W.eng.takeBack({ by: A, to: gid, ids: [a1.vendorId] }), open = aw(), posts = W.posts.length;
  const a2 = (await W.post(gid, A, 'port two')).message;
  ok(held.answered && !held.woke && statesOf(r) === 'xray:taken-back' && open.state === 'awaiting' && !open.answered && W.posts.length === posts + 1 && W.posts[posts].text.includes('port two') && !W.posts[posts].text.includes('port one') && W.state(gid, a2) === 'handed', 'a reply taken back answers nothing: the question is open again and the next reply wakes its asker, with that reply alone', { held, open, r: statesOf(r) });
  const q2 = (await W.post(gid, A, 'and which host?', { awaitReply: true })).message;
  await W.eng.takeBack({ by: A, to: gid, ids: [q2.vendorId] });
  const p2 = W.posts.length; await W.post(gid, X, 'an unasked word');
  ok(G.awaitState(q2, W.eng.get(gid).awaits[q2.vendorId], W.c.now).state === 'expired' && W.posts.length === p2, 'a question taken back from everyone awaits nobody: a later word is no reply and wakes nobody');
  W.close();
});
await leg('⑥ a dispatched brief', async () => {
  const WD = require(path.join(REPO, 'src/server/worker-dispatch.js'));
  const scene = async (tag, { ge = null, during = false } = {}) => {
    const W = world('brief-' + tag, ge ? { GE: ge } : {});
    const gid = await W.pair(); await W.turnOf(X);
    W.sessions.get('w-xray').pty = { write: () => { } };   // a live chat, as a dispatch asks
    const d = WD.create({ activeSessions: W.sessions, getGroups: () => W.eng, authorizeSpend: () => ({ ok: true, identity: { key: 'slot-1' }, hold: 'h' }), noteSpend: () => { }, releaseSpend: () => { }, log: () => { }, now: () => W.c.now });
    const go = async () => { W.c.now += 1000; return d.dispatch({ from: A, target: { cid: X, name: 'xray' }, text: 'the brief', compactFirst: false, ...(during ? {} : { mayWake: () => ({ reason: 'held by the scene' }) }) }); };   // without `during` nobody is woken: the brief waits for xray's next turn

    const briefs = async () => (await textsSeen(W, gid, A)).filter((t) => t.includes('the brief')).length;
    let r = null; const take = async () => { r = statesOf(await W.eng.takeBack({ by: A, to: gid })); };
    // `during`: xray is idle, so the brief's own wake goes out at once — its post is refused by the socket, and the take-back comes before the dispatch answers
    if (during) W.answers.push(async () => ({ ok: false, phase: 'connect', reason: 'nobody listens' }));
    if (during) W.deliver.onRetry(() => { });
    const wake0 = W.eng.sendToAgent; if (during) W.eng.sendToAgent = async (o) => { const p = await wake0(o); await take(); return p; };
    const first = await go(); W.eng.sendToAgent = wake0;
    const one = await briefs(), again = await go(), two = await briefs();
    if (!during) await take();
    const resent = await go();
    const out = { first: first.ok, one, again: again.ok, two, r, resent: resent.ok, three: await briefs() };
    W.close(); return out;
  };
  const r = await scene('head'), race = await scene('race', { during: true });
  ok(r.first === true && r.one === 1 && r.two === 1 && r.r === 'xray:taken-back' && r.resent === true && r.three === 2, 'the same brief sent twice is «already delivered»; taken back, it was not delivered: sent again it goes', r);
  ok(race.first === true && race.r === 'xray:taken-back' && race.one === 1 && race.two === 2, '…also when it was taken back before its own dispatch had answered', race);
  const x = await scene('cut', { ge: red('src/server/groups-engine.js', 'try { dispatchLedger.takenBack([...marks.values()].flat().map((r) => r.id)); }', 'try { }', 'the ledger keeps the brief') });
  ok(x.r === 'xray:taken-back' && x.three === 1, 'RED CONTROL (the ledger not told): the brief sent again answers «already delivered» and never goes', x);
});
await leg('⑥ a brief in the worker\'s queue', async () => {
  const WD = require(path.join(REPO, 'src/server/worker-dispatch.js'));
  const scene = async (tag, ge = null) => {
    const W = world('brief-frame-' + tag, { be: 'antigravity', ...(ge ? { GE: ge } : {}) }), gid = await W.pair(); await W.turnOf(X);
    const d = WD.create({ activeSessions: W.sessions, getGroups: () => W.eng, authorizeSpend: () => ({ ok: true, identity: { key: 'slot-1' }, hold: 'h' }), noteSpend: () => { }, releaseSpend: () => { }, log: () => { }, now: () => W.c.now });
    const go = async () => { W.c.now += 1000; await d.dispatch({ from: A, target: { cid: X, name: 'xray' }, text: 'the brief', compactFirst: false }); return W.frames.length; };
    const one = await go(); W.left.push('b1'); W.list(); W.deliver.settleRpcDelivery(X, { ok: true, mode: 'queued' }); await turns(); const two = await go();
    W.onRemove = (id) => setImmediate(() => W.giveBack(id, W.frames[0].text));
    const r = statesOf(await W.eng.takeBack({ by: A, to: gid })), three = await go(); d.close(); W.close(); return { frames: [one, two, three].join(), r, asked: W.removes.length };
  };
  const h = await scene('head'), x = await scene('cut', red('src/server/groups-engine.js', '    try { dispatchLedger.takenBack(t.recs.map((r) => r.id)); } catch { }\n', '', 'the ledger keeps a brief whose frame came out'));
  ok(h.frames === '1,1,2' && h.r === 'xray:taken-back' && h.asked === 1, 'a brief that waits in the worker\'s queue is «already delivered» when it is sent again; its frame taken out, it was not, and the same brief goes', h);
  ok(x.frames === '1,1,1' && x.r === 'xray:taken-back', 'RED CONTROL (the ledger not told by the frame\'s own mark): the brief sent again answers «already delivered» and never goes', x);
});
await leg('⑥ a brief whose compaction is owed', async () => {
  const WD = require(path.join(REPO, 'src/server/worker-dispatch.js')), SG = require(path.join(REPO, 'src/server/spend-guard.js')), HELD = require(path.join(REPO, 'src/spend-authorizer.js')).HELD_WHYS[0];
  const scene = async (tag, wd = WD) => {
    const W = world('compact-' + tag), gid = await W.pair(); await W.turnOf(X); Object.assign(W.sessions.get('w-xray'), { _turnState: 'idle', pty: { write: () => { } } });
    let refuse = HELD; const typed = [], said = [];
    const d = wd.create({ activeSessions: W.sessions, getGroups: () => W.eng, getSendUserInput: () => (wid, text) => { typed.push(text); return { ok: true }; }, authorizeSpend: () => (refuse ? { ok: false, why: refuse, detail: refuse } : { ok: true, identity: { key: 'slot-1' }, hold: 'h' }), noteSpend: () => { }, releaseSpend: () => { }, log: (...a) => said.push(a.join(' ')), now: () => W.c.now, waitMs: 1, awaitEnd: async () => ({ ended: true, ms: 1 }) });
    W.c.now += 1000; await d.dispatch({ from: A, target: { cid: X, name: 'xray' }, text: 'the brief', compactFirst: true });
    const owed = d._owedCompactions.size, r = statesOf(await W.eng.takeBack({ by: A, to: gid })), posts = W.posts.length;
    refuse = null; SG.noteGateFree([HELD]); await until(() => said.some((l) => /the owed compaction ends/.test(l)), 'the owed compaction is asked at the lift');
    const out = { owed, r, typed: typed.join(), woken: W.posts.length - posts, why: said.some((l) => /taken back by its sender/.test(l)) }; d.close(); W.close(); return out;
  };
  const h = await scene('head'), x = await scene('cut', red('src/server/worker-dispatch.js', "    if (o.rec && takenBackFrom(pair, o.to, o.rec)) return end('its brief was taken back by its sender');", '', 'a compaction is made for a brief taken back'));
  ok(h.owed === 1 && h.r === 'xray:taken-back' && h.typed === '' && h.woken === 0 && h.why, 'the ceiling could not be asked, so the compaction before the brief was owed to the lift of that hold; the brief is taken back meanwhile: at the lift nothing is compacted, nobody woken', h);
  ok(x.owed === 1 && x.typed === '/compact', 'RED CONTROL (that question cut): xray\'s conversation is compacted, a model call billed, for a brief it will never be shown', x);
});
await leg('⑥ a reply taken back while its askers are being woken', async () => {
  // two askers wait for it: the first one's wake is on the wire when alpha takes the reply back from the second
  const second = async (tag, ge = null) => {
    const W = world('asker-' + tag, ge ? { GE: ge } : {}), gid = await W.group('trio', A, [B, X]); await W.turnOf(X); await W.turnOf(B);
    // a question answers the question before it; xray takes its own back from beta alone (alpha has read it), and beta's is open again beside it
    const ask = async (who, text) => (await W.post(gid, who, text, { awaitReply: true })).message; await ask(B, 'which port?'); W.refuse.add(B); const q = await ask(X, 'which host?'); W.refuse.delete(B); await W.turnOf(A);
    const both = statesOf(await W.eng.takeBack({ by: X, to: gid, ids: [q.vendorId] })); if (both !== 'alpha:too-late/read,beta:taken-back') throw new Error('NOT FORMED: two open questions: ' + both);
    let open = null, wire = false; const gate = new Promise((r) => { open = r; }); W.answers.push(async () => { wire = true; await gate; return { ok: true, phase: 'written' }; });
    const p = W.post(gid, A, 'one word for both', { mayWake: (m) => (m === X ? { rule: 'the scene\'s pace', reason: 'the scene\'s pace', retryInMs: 30e3 } : true) }); await until(() => wire, 'beta\'s wake is on the wire');
    const rec = (await W.eng.readPage({ by: A, group: gid })).records.slice(-1)[0], r = statesOf(await W.eng.takeBack({ by: A, to: gid, ids: [rec.vendorId] })); open(); await p; await turns();
    const out = { r, owed: W.owed(X).length, state: G.awaitState(q, W.eng.get(gid).awaits[q.vendorId], W.c.now).state }; W.close(); return out;
  };
  const h = await second('head'), hx = await second('cut', red('src/server/groups-engine.js', '      if (G.takenBackFrom(getGroup(gid), asker, rec)) continue;   // B-0ec4', '      // B-0ec4', 'the second asker is woken for it'));
  ok(h.r === 'beta:too-late/on-its-way,xray:taken-back' && h.owed === 0 && h.state === 'awaiting', 'the second asker is passed over: no wake is made or parked for it, and its question stays open', h);
  ok(hx.r === h.r && hx.owed === 1, 'RED CONTROL (that question cut): a wake is parked for xray, for a reply it will never be shown', hx);
  // one asker: its wake failed, and alpha takes the reply back before the await's row is written
  const between = async (tag, ge = null) => {
    const W = world('answered-' + tag, ge ? { GE: ge } : {}), gid = await W.pair(); await W.turnOf(X); const q = (await W.post(gid, X, 'which port?', { awaitReply: true })).message;
    let failed = false, r = null; const up = W.store.groups.update;
    W.answers.push(async () => { failed = true; return { ok: false, phase: 'connect', reason: 'nobody listens' }; });
    W.store.groups.update = async (fn) => {   // the first write after that wake ended waits for alpha's take-back
      if (failed) { failed = false; const rec = (await W.eng.readPage({ by: A, group: gid })).records.slice(-1)[0], x = statesOf(await W.eng.takeBack({ by: A, to: gid, ids: [rec.vendorId] })); if (x === 'xray:taken-back') r = x; else failed = true; }
      return up(fn);
    };
    await W.post(gid, A, 'port one'); W.store.groups.update = up; if (!r) throw new Error('NOT FORMED: taken back between the wake and the row');
    const state = G.awaitState(q, W.eng.get(gid).awaits[q.vendorId], W.c.now).state, posts = W.posts.length; await W.post(gid, A, 'port two'); const out = { r, state, woken: W.posts.length - posts }; W.close(); return out;
  };
  const b = await between('head'), bx = await between('cut', red('src/server/groups-engine.js', 'g.awaits[vid] && !G.takenBackFrom(g, asker, rec)) g.awaits[vid] = ', 'g.awaits[vid]) g.awaits[vid] = ', 'a reply taken back answers it'));
  ok(b.state === 'awaiting' && b.woken === 1, 'taken back between its failed wake and the row that says «answered»: the question is open, and the next reply wakes its asker', b);
  ok(bx.state !== 'awaiting' && bx.woken === 0, 'RED CONTROL (the row written all the same): the question reads answered by a reply nobody was shown, and the next one wakes nobody', bx);
});
await leg('⑥ a hand-over that did not go', async () => {
  const SH = require(path.join(REPO, 'src/server/stash-handover.js')), AR = require(path.join(REPO, 'src/agent-routes.js')), JM = require(path.join(REPO, 'src/job-model.js'));
  const PRESS = require(path.join(REPO, 'src/write-origin.js')).pressOf({ headers: { 'sec-fetch-site': 'same-origin' } });
  const scene = async (tag, answer, mod = SH) => {
    const W = world('press-' + tag); const gid = await W.pair(); await W.turnOf(X);
    const s = (await W.post(gid, A, 'for the running turn')).message;
    W.sessions.get('w-xray')._isStreaming = true;
    const view = mod.create({ activeSessions: W.sessions, getDeliver: () => W.deliver, getJobs: () => null, getGroups: () => W.eng, broadcastSessions: () => { }, renderMsgStash: AR.renderMsgStash, renderNotifStash: JM.renderNotifStash, debounceMs: 5, log: { log() { }, warn() { } }, now: () => W.c.now, dataDir: W.dataDir, getSendUserInput: () => () => answer, getSpendGuard: () => ({ authorize: () => ({ ok: true, identity: { key: 'k', name: 'k' } }), note() { } }), groupHandedWaitMs: 1, schedule: (fn, ms) => setTimeout(fn, ms) });
    const h = await view.handOverGroups('w-xray', { pressed: PRESS });
    const r = statesOf(await W.eng.takeBack({ by: A, to: gid, ids: [s.vendorId] }));
    W.close(); return { code: h.code, r };
  };
  const refused = await scene('refused', { ok: false, code: 'not_mid_turn', error: 'no turn runs' }), sent = await scene('sent', { ok: true, msgId: 'm' });
  ok(refused.code === 'not_mid_turn' && refused.r === 'xray:taken-back' && sent.code === 'unconfirmed' && sent.r === 'xray:too-late/on-its-way', 'a person\'s press the agent\'s door refused gives the messages back to their senders; one whose frame went keeps them on their way', { refused, sent });
  const cut = await scene('cut', { ok: false, code: 'not_mid_turn', error: 'no turn runs' }, red('src/server/stash-handover.js', 'if (notSent && notSent.length) {', 'if (false) {', 'a refused hand-over keeps them'));
  ok(cut.r === 'xray:too-late/on-its-way', 'RED CONTROL (a refused hand-over says nothing): «on its way» for a frame that was never written', cut);
});

console.log('⑦ what is kept, written and sent of it');
await leg('⑦ a clear reaches everybody who rides a wake', async () => {
  const scene = async (tag, dm = null) => {
    const W = world('clear-' + tag, { ...STOPPED, ...(dm ? { DELIVER: dm } : {}) }), xray = W.sessions.get('w-xray'); W.sessions.delete('w-xray'); let start = null;
    // a clear HANDS the park's file to the store writer, and its own answer waits for that landing (record-clear whenStored): read once it has landed, in the red too
    const file = async () => { if (!(await W.deliver.whenRetryOnDisk())) throw new Error('NOT FORMED: the park is on disk'); return fs.readFileSync(path.join(W.dataDir, 'msg-retry.json'), 'utf8'); };
    W.deliver.registerEndedWake((cid, e) => new Promise((end) => { start = { e, end }; }));
    W.c.now += 1000; const s = await W.eng.sendToAgent({ from: A, to: 'xray', text: 'alpha\'s own secret', wake: true }); dueNow(W); await until(() => start, 'its start runs');
    W.sessions.set('w-xray', xray); W.c.now += 1000;   // …it brought xray up: whoever writes now rides it
    const b = await W.eng.sendToAgent({ from: B, to: X, text: 'beta\'s own secret', wake: false }); W.deliver.parkEndedWake(X, { producer: 'groups', spendReason: 'peer-message', kind: 'peer', fromName: 'beta', cardText: 'beta\'s own secret', sender: B, meta: { gid: b.group.id, at: b.message.at } });
    W.deliver.parkEndedWake(X, { producer: 'jobs', spendReason: 'job-notification', kind: 'notification', fromName: 'Background Work · build-7', cardText: null, meta: { jobId: 'jb-1', jobName: 'build-7' } });
    const before = await file(), held = ['alpha\'s own', 'beta\'s own', 'build-7'].map((w) => before.includes(w)).join();
    await W.eng.clearMessages({ group: b.group.id, ids: [b.message.vendorId] }); const after = await file(), one = after.includes('beta\'s own'), other = after.includes('alpha\'s own');
    W.deliver.redactStash((e) => (e.fromName === 'Background Work · build-7' ? { text: 'cleared', fromName: 'Background Work · cleared' } : null), { jobIds: ['jb-1'] }); const job = (await file()).includes('build-7');   // the jobs' own clear asks in this form (src/jobs.js)
    await W.eng.clearMessages({ group: s.group.id, ids: [s.message.vendorId] }); const own = (await file()).includes('alpha\'s own');
    await W.eng.takeBack({ by: A, to: X, ids: [s.message.vendorId] });   // beta and the job stand: the start is theirs, its card the newest message still standing — beta's, as the clear left it
    const card = start.e.cardText; start.end({ ok: false, outcome: 'failed', code: 'start_bound', why: 'past the line\'s bound' }); await until(() => !W.deliver.endedEntries(X).length, 'the start is late');
    // …and the card of a start that is late, which no file holds
    start.e.cardText = 'gamma\'s own secret'; W.deliver.redactStash((e) => (e.cardText === 'gamma\'s own secret' ? { cardText: null } : null)); const late = start.e.cardText; W.close();
    return { held, one, other, job, own, card, late };
  };
  const h = await scene('head');
  ok(h.held === 'true,true,true' && h.one === false && h.other === true && h.job === false && h.own === false && h.card === "[cleared at the user's request]" && h.late === null, 'a message or a job cleared while a wake is owed: no word, no name of it stays on disk — not with the wake, not with who rides it, not with a start past the line\'s bound; the others\' stand', h);
  const x = await scene('cut', red('src/server/conversation-deliver.js', '        const more = clearRiders(e);\n', '        const more = false;\n', 'the clear reaches the wake alone'));
  ok(x.held === 'true,true,true' && x.one === true && x.job === true, 'RED CONTROL (the riders not asked): beta\'s cleared words and the job\'s name stay in the file, and the next take-over draws them', x);
});
await leg('⑦ a clear reaches a job\'s own words, and a wake two of them asked for', async () => {
  const DEL = 'src/server/conversation-deliver.js', SECRET = 'the spare plan is under the mat', JOB = { jobId: 'jb-1', jobName: 'build-7' }, FROM = 'Background Work · build-7';
  const jobClear = (W) => W.deliver.redactStash((e) => (e.fromName === FROM ? { text: 'cleared', fromName: 'Background Work · cleared' } : null), { jobIds: ['jb-1'] });   // the jobs' own clear asks in this form (src/jobs.js)
  const onFile = async (W, words) => { await W.deliver.whenRetryOnDisk(); return fs.readFileSync(path.join(W.dataDir, 'msg-retry.json'), 'utf8').includes(words); };
  // a notice that missed: parked with its text, and beside it what the job said — the next prompt is handed the second one (agent-routes)
  const notice = async (tag, dm = null) => {
    const W = world('parked-' + tag, dm ? { DELIVER: dm } : {}); W.answers.push({ ok: false, reason: 'timeout', phase: 'connect', transient: true, elapsedMs: 5000 });
    await W.deliver.deliverToConversation(X, 'build-7: ' + SECRET, { kind: 'notification', spendReason: 'job-notification', fromName: FROM, retry: { producer: 'jobs', meta: { ...JOB, ev: { what: SECRET, at: T0 } } } });
    if (W.deliver.retryPeek(X).length !== 1) throw new Error('NOT FORMED: the notice is not parked');
    const held = await onFile(W, SECRET); jobClear(W); const m = W.deliver.retryPeek(X)[0].meta, out = { held, kept: await onFile(W, SECRET), handed: m.ev.what, name: m.jobName }; W.close(); return out;
  };
  const n = await notice('head'), nx = await notice('cut', red(DEL, 'if (m.ev && m.ev.what && m.ev.what !== CLEARED_TEXT) { m.ev.what = CLEARED_TEXT; any = true; }', '', 'what the job said stays'));
  ok(n.held && !n.kept && n.handed === "[cleared at the user's request]" && n.name === n.handed, 'a job cleared while its notice waits: what it said is gone from the file and from what the next prompt is handed', n);
  ok(nx.held && nx.kept && nx.handed === SECRET, 'RED CONTROL (its facts not asked): the next prompt is handed the cleared words', nx);
  // a job's wake is owed first, then a message rides it: the job cleared, then the message — the card the message left on it goes too
  const both = async (tag, dm = null) => {
    const W = world('both-' + tag, { ...STOPPED, ...(dm ? { DELIVER: dm } : {}) }); W.sessions.delete('w-xray');
    W.deliver.parkEndedWake(X, { producer: 'jobs', spendReason: 'job-notification', kind: 'notification', fromName: FROM, reason: SECRET, meta: { ...JOB } });
    const held = await onFile(W, SECRET); jobClear(W); const why = await onFile(W, SECRET);
    W.c.now += 1000; const s = await W.eng.sendToAgent({ from: A, to: 'xray', text: 'alpha\'s own secret', wake: true }), rides = await onFile(W, 'alpha\'s own');
    await W.eng.clearMessages({ group: s.group.id, ids: [s.message.vendorId] }); const out = { held, why, rides, kept: await onFile(W, 'alpha\'s own'), owed: W.deliver.endedEntries(X).length }; W.close(); return out;
  };
  const b = await both('head'), bx = await both('cut', red(DEL, "if (typeof r.text === 'string') { if (typeof e.text === 'string') e.text = e.kind === 'notification' ? vibespaceNoticeText(r.text) : r.text; e.cardText = null; }   // B-0ec4", "if (typeof r.text === 'string') { e.text = e.kind === 'notification' ? vibespaceNoticeText(r.text) : r.text; e.cardText = null; }   // B-0ec4", 'a wake with no text is given one'));
  ok(b.held && !b.why && b.rides && !b.kept && b.owed === 1, 'one wake for a job and a message, each cleared in its turn: neither why the job asked nor the message\'s card stays, and the wake is still owed', b);
  ok(bx.rides && bx.kept, 'RED CONTROL (the first clear leaves its sentence as the wake\'s text): the second clear takes the wake for a report and passes over its card', bx);
  // a card of several messages: a word or two is found as a word of its own, and nothing that only holds its letters
  const card = async (tag, words, ge = null) => {
    const W = world('card-' + tag, { ...STOPPED, ...(ge ? { GE: ge } : {}) }); W.sessions.delete('w-xray'); W.c.now += 1000;
    const s = await W.eng.sendToAgent({ from: A, to: 'xray', text: 'ok', wake: false }); W.c.now += 1000; const later = await W.eng.sendToAgent({ from: A, to: 'xray', text: 'the later one', wake: false });
    W.deliver.parkEndedWake(X, { producer: 'groups', spendReason: 'peer-message', kind: 'peer', fromName: 'alpha', cardText: words + '\n\nthe later one', sender: A, meta: { gid: s.group.id, at: later.message.at } });
    await W.eng.clearMessages({ group: s.group.id, ids: [s.message.vendorId] }); const left = W.deliver.endedEntries(X)[0].cardText; W.close(); return left;
  };
  const c = [await card('its-own', 'ok'), await card('letters', 'the token stands')], cx = await card('cut', 'ok', red('src/server/groups-engine.js', 'card.includes(w.length >= 4 ? w : ` ${w} `)', 'w.length >= 4 && card.includes(w)', 'short words are passed over'));
  ok(c[0] === null && /token/.test(c[1] || ''), 'a cleared message of two letters leaves the card of the report that held it; a card that only has its letters inside a word stays', c);
  ok(/^ok/.test(cx || ''), 'RED CONTROL (short words not looked for): the cleared message stays on the card', cx);
  // the card of a hand-over that is being posted is drawn at its end: said, for nothing can call it back
  const posting = async (tag, dm = null) => {
    const W = world('posting-' + tag, { ...STOPPED, ...(dm ? { DELIVER: dm } : {}) }); W.sessions.delete('w-xray'); let start = null;
    W.deliver.registerEndedWake((cid, e) => new Promise((end) => { start = { e, end }; })); W.c.now += 1000; const s = await W.eng.sendToAgent({ from: A, to: 'xray', text: 'alpha\'s own secret', wake: true }); dueNow(W); await until(() => start, 'its start runs');
    if (await W.deliver.markEndedPosting(X) !== true) throw new Error('NOT FORMED: the hand-over is not being posted');
    await W.eng.clearMessages({ group: s.group.id, ids: [s.message.vendorId] }); const said = W.logs.some((l) => l.includes('was cleared while its hand-over was being posted')), out = { card: start.e.cardText, said }; start.end({ ok: true, outcome: 'delivered' }); await turns(); W.close(); return out;
  };
  const p = await posting('head'), px = await posting('cut', red(DEL, '          if (e.posting) log(', '          if (false) log(', 'a clear in the middle of a post says nothing'));
  ok(p.card === null && p.said === true && px.said === false, 'a message cleared while its hand-over is being posted: the wake lets the words go, and the log says that the card of that turn may still show them; RED CONTROL (nothing said): the clear is counted as whole', { p, px });
});
/** the REAL jobs engine over one hub's park: three jobs of one conversation, two of them of ONE name, the third renamed since its result was owed */
const jobsOf = (W, jobs) => {
  const dir = path.join(W.dataDir, 'jobs-engine'); fs.mkdirSync(dir, { recursive: true });
  const jm = new (jobs || require(path.join(REPO, 'src/jobs.js'))).JobManager({ dataDir: dir, broadcast() { }, log() { }, redactStash: (m, s) => W.deliver.redactStash(m, s) });
  Object.assign(jm, { readOnly: false, jobs: new Map(), events: [], pendingNotifs: new Map(), _loadArchive: () => [], _writeArchive: () => ({ ok: true }), _save: () => { }, _rewriteSpills: () => { } });
  for (const [id, name] of [['jb-0000aa01', 'nightly'], ['jb-0000aa02', 'nightly'], ['jb-0000aa03', 'renamed since']]) jm.jobs.set(id, { id, kind: 'task', name, note: '', cmd: { argv: ['true'], cwd: dir }, envFrom: [], ports: [], schedule: null, action: null, context: null, interaction: { pending: null, answers: [] }, owner: {}, access: {}, runs: [], notifyLog: [], state: 'done' });
  return jm;
};
await leg('⑦ a clear asks a job by its id, and leaves the word that it was one', async () => {
  const JOBS = 'src/jobs.js', DEL = 'src/server/conversation-deliver.js', { resumedLine } = require(path.join(REPO, 'src/delivery-wake.js')), WORD = "[cleared at the user's request]";
  // the REAL engine clears the three one by one
  const owe = (W, jobId, jobName) => W.deliver.parkEndedWake(X, { producer: 'jobs', spendReason: 'job-notification', kind: 'notification', fromName: 'Background Work · ' + jobName, meta: { jobId, jobName } });
  const scene = async (tag, { jobs = null, dm = null } = {}) => {
    const W = world('by-id-' + tag, { ...STOPPED, ...(dm ? { DELIVER: dm } : {}) }), xray = W.sessions.get('w-xray'); W.sessions.delete('w-xray'); let start = null;
    const jm = jobsOf(W, jobs);
    W.deliver.registerEndedWake((cid, e) => new Promise((end) => { start = { e, end }; }));
    owe(W, 'jb-0000aa01', 'nightly'); dueNow(W); await until(() => start, 'its start runs');
    W.sessions.set('w-xray', xray); owe(W, 'jb-0000aa02', 'nightly'); owe(W, 'jb-0000aa03', 'the name before');   // …it brought xray up: the two others ride it
    const e = start.e, short = (d) => [d.fromName.replace('Background Work · ', ''), d.meta.jobName].map((x) => (x === WORD ? '-' : String(x))).join('/'), all = () => [e, ...(e.riders || [])].map(short).join();
    const seen = [all()]; for (const id of ['jb-0000aa02', 'jb-0000aa03', 'jb-0000aa01']) { const r = jm.clearJobs([id], { by: 'owner', at: T0 }); if (r.cleared.join() !== id) throw new Error('NOT FORMED: ' + JSON.stringify(r)); seen.push(all()); }
    const line = resumedLine(e.metas.map((m) => m.jobName), T0); await W.deliver.whenRetryOnDisk(); const kept = /nightly|the name before/.test(fs.readFileSync(path.join(W.dataDir, 'msg-retry.json'), 'utf8'));   // what the start reads its line's names from
    start.end({ ok: false, outcome: 'failed', why: 'the scene ends' }); await turns(); W.close(); return { seen: seen.join(' | '), kept, says: line && line.params.what };
  };
  const h = await scene('head'), WHOLE = 'nightly/nightly,nightly/nightly,the name before/the name before';
  ok(h.seen === [WHOLE, 'nightly/nightly,-/-,the name before/the name before', 'nightly/nightly,-/-,-/-', '-/-,-/-,-/-'].join(' | ') && !h.kept, 'a job is found by its id where the wake or its rider has one: another job of the same name keeps its own, and one owed under the name it had before is found', h);
  ok(h.says === WORD, 'and the conversation resumed for a job cleared since still says that something woke it: the cleared word, no name', h.says);
  const nameAlone = red(JOBS, 'return of.length ? e.fromName.startsWith(LABEL)', 'return false ? e.fromName.startsWith(LABEL)', 'the name alone'), x = await scene('cut', { jobs: nameAlone });
  ok(x.seen.startsWith(WHOLE + ' | -/nightly,-/-,') && x.kept, 'RED CONTROL (asked by the name alone): the clear of one takes the other\'s label, and the name a job had before stays on disk', x);
  // one wake that TWO jobs of one name asked for: its label is the name of the one that stands, and goes with the last
  const pair = async (tag, jobs = null) => {
    const W = world('pair-' + tag, STOPPED); W.sessions.delete('w-xray'); const jm = jobsOf(W, jobs), at = () => { const e = W.deliver.endedEntries(X)[0]; return [e.fromName.replace('Background Work · ', ''), ...e.metas.map((m) => m.jobName)].map((x) => (x === WORD ? '-' : x)).join('/'); };
    owe(W, 'jb-0000aa01', 'nightly'); owe(W, 'jb-0000aa02', 'nightly'); const seen = [at()]; for (const id of ['jb-0000aa01', 'jb-0000aa02']) { jm.clearJobs([id], { by: 'owner', at: T0 }); seen.push(at()); } W.close(); return seen.join(' | ');
  };
  const two = await pair('head'), twoX = await pair('cut', nameAlone);
  ok(two === 'nightly/nightly/nightly | nightly/-/nightly | -/-/-' && twoX === 'nightly/nightly/nightly | -/-/nightly | -/-/-', 'one wake for two jobs of one name keeps its label while one of them stands, and loses it with the last; RED CONTROL (asked by the name alone): the first clear takes it from both', { two, twoX });
  const nx = await scene('no-word', { dm: red(DEL, 'if (m.jobName && m.jobName !== CLEARED_TEXT) { m.jobName = CLEARED_TEXT; any = true; }', 'if (m.jobName) { m.jobName = null; any = true; }', 'the name goes, no word stays') });
  ok(nx.says === null, 'RED CONTROL (nothing left in the name\'s place): the resumed conversation says nothing of why it runs', nx);
});
await leg('⑦ a clear that could not reach a parked delivery is told to it', async () => {
  const JOBS = 'src/jobs.js', DEL = 'src/server/conversation-deliver.js', GRP = 'src/server/groups-engine.js', SECRET = 'the spare plan is under the mat', WORD = "[cleared at the user's request]", LABEL = 'Background Work · ';
  const inFile = async (W) => { await W.deliver.whenRetryOnDisk(); return fs.readFileSync(path.join(W.dataDir, 'msg-retry.json'), 'utf8'); };
  const asks = (W, jobs = null) => { const jm = jobsOf(W, jobs); jm.ready = true; W.deliver.registerStashJudge((e) => jm.judgeHeldEntry(e)); return jm; };   // as src/server/jobs-wiring.js does
  const cardOf = (s, nextAt) => { const meta = { gid: s.group.id, at: s.message.at }; return { id: 'rt-old-1', cid: X, text: null, fromName: 'beta', cardText: 'beta\'s own secret', kind: 'peer', spendReason: 'peer-message', producer: 'groups', producers: ['groups'], key: null, meta, metas: [meta], senders: [B], held: { why: 'ended', reason: '' }, charged: null, firstAt: T0, nextAt, attempts: [], deliveries: 1 }; };
  const noticeOf = (n, jobId, what) => ({ id: 'rt-old-' + n, cid: X, text: `task "nightly" (${jobId}): ${what} — poll ${jobId}`, fromName: LABEL + 'nightly', cardText: null, kind: 'notification', spendReason: 'job-notification', producer: 'jobs', meta: { jobId, jobName: 'nightly', ev: { what, at: T0 } }, charged: null, firstAt: T0, nextAt: T0 + 40 * 60e3, attempts: [{ at: T0, reason: 'timeout', phase: 'connect' }], retries: 0 });
  // (a) the park's file cannot be read when the message and the job are cleared; it reads again later, with every word it had
  const lift = async (tag, { dm = null, ge = null, jobs = null } = {}) => {
    const readNow = fs.readFileSync; fs.readFileSync = function (p, ...a) { if (path.basename(String(p)) === 'msg-retry.json') throw Object.assign(new Error('EIO'), { code: 'EIO' }); return readNow.call(this, p, ...a); };
    let W; try { W = world('told-' + tag, { ...STOPPED, ...(dm ? { DELIVER: dm } : {}), ...(ge ? { GE: ge } : {}) }); } finally { fs.readFileSync = readNow; }
    W.sessions.delete('w-xray'); const jm = asks(W, jobs); W.c.now += 1000; const s = await W.eng.sendToAgent({ from: B, to: X, text: 'beta\'s own secret', wake: false }); W.c.now += 1000;
    const c = await W.eng.clearMessages({ group: s.group.id, ids: [s.message.vendorId] }), j = jm.clearJobs(['jb-0000aa01'], { by: 'owner', at: W.c.now });
    if (!W.deliver.retryHeldState() || c.cleared.length !== 1 || j.cleared.length !== 1) throw new Error('NOT FORMED: a message and a job cleared while the park\'s file is not read');
    W.c.now += 31e3; fs.writeFileSync(path.join(W.dataDir, 'msg-retry.json'), JSON.stringify({ [X]: [{ ...cardOf(s, T0 + 40 * 60e3), riders: [{ producer: 'groups', spendReason: 'peer-message', kind: 'peer', fromName: 'beta', cardText: 'beta\'s own secret', sender: B, meta: { gid: s.group.id, at: s.message.at } }] }, noticeOf(2, 'jb-0000aa01', SECRET), noticeOf(3, 'jb-0000aa02', 'it stands')] }));
    await W.deliver.noteTurnEnd(null); await until(() => !W.deliver.retryHeldState(), 'the park\'s file reads again');
    const file = await inFile(W), of = Object.fromEntries(W.deliver.retryPeek(X).map((e) => [e.id, e])), out = { n: Object.keys(of).length, card: of['rt-old-1'].cardText, rides: (of['rt-old-1'].riders || []).map((d) => d.cardText).join(), name: of['rt-old-2'].fromName, handed: of['rt-old-2'].meta.ev.what, other: of['rt-old-3'].fromName, kept: ['beta\'s own', SECRET].filter((w) => file.includes(w)).join(), stands: file.includes('it stands') };
    W.close(); return out;
  };
  const l = await lift('head');
  ok(l.n === 3 && l.card === null && l.rides === '' && l.name === LABEL + WORD && l.handed === WORD && l.kept === '' && l.other === LABEL + 'nightly' && l.stands, 'a message and a job cleared while the park\'s file cannot be read: when it reads again their words leave it at once — the card, the card of a delivery that rides the wake, the notice, what the next prompt is handed — and another job of the same name keeps its own', l);
  const lx = await lift('cut', { dm: red(DEL, "for (const e of q) if (e && typeof e === 'object') askFiled(e);", '', 'the file that reads again is asked nothing') });
  ok(lx.n === 3 && lx.card === 'beta\'s own secret' && lx.name === LABEL + 'nightly' && lx.kept === 'beta\'s own,' + SECRET, 'RED CONTROL (the lift asks nobody): every cleared word is back, to be handed on', lx);
  const lg = await lift('cut-card', { ge: red(GRP, "    if (e && typeof e.text !== 'string' && typeof e.cardText === 'string') return judgeHeldCard(e);   // B-0ec4 unit 2\n", '', 'a card alone is not judged') }), ByText = red(JOBS, 'const facts = this._judgeFacts(e);', 'const facts = undefined;', 'the text alone is judged'), lj = await lift('cut-facts', { jobs: ByText });
  ok(lg.kept === 'beta\'s own' && lg.name === LABEL + WORD && lj.kept === SECRET && lj.handed === SECRET && lj.card === null, 'RED CONTROLS (a card alone passed over; a notice\'s facts passed over): the message\'s words stay on the wake, what the job said is handed to the next prompt', { lg, lj });
  const lr = await lift('cut-rider', { dm: red(DEL, "if (r && typeof r === 'object') { d.cardText = null; if (typeof r.fromName === 'string') d.fromName = r.fromName; any = true; }", '', 'a delivery that rides is not asked') });
  ok(lr.card === null && lr.rides === 'beta\'s own secret' && lr.kept === 'beta\'s own', 'RED CONTROL (a delivery that rides the wake passed over): it may take the wake over, and the cleared words with it', lr);
  // (b) an earlier process stopped while it could not read the file: this start reads it, and its stores are read a little later than it
  const start = async (tag, first, { dm = null, jobs = null } = {}) => {
    const W0 = world('left-' + tag, STOPPED); W0.sessions.delete('w-xray'); W0.c.now += 1000; const s = await W0.eng.sendToAgent({ from: B, to: X, text: 'beta\'s own secret', wake: false }); W0.c.now += 1000; await W0.eng.clearMessages({ group: s.group.id, ids: [s.message.vendorId] }); W0.close();
    const e0 = cardOf(s, T0), job = { jobId: 'jb-0000aa01', jobName: 'nightly' };
    fs.writeFileSync(path.join(W0.dataDir, 'msg-retry.json'), JSON.stringify({ [X]: [first === 'card' ? e0 : { ...e0, kind: 'notification', spendReason: 'job-notification', producer: 'jobs', producers: ['jobs'], fromName: LABEL + 'nightly', cardText: null, meta: job, metas: [job], senders: [] }] }));
    const W = world('left-' + tag, { ...STOPPED, dir: W0.dataDir, shared: W0.c, ...(dm ? { DELIVER: dm } : {}) }); W.sessions.delete('w-xray');
    const jm = asks(W, jobs), registry = jm.jobs; Object.assign(registry.get('jb-0000aa01'), { name: WORD, clearedAt: T0 + 1 }); Object.assign(jm, { ready: false, jobs: new Map() });
    const seen = []; W.deliver.registerEndedWake(async (cid, e) => { seen.push(first === 'card' ? String(e.cardText) : `${e.fromName}/${e.metas.map((m) => m.jobName).join()}`.replaceAll(WORD, '-').replace(LABEL, '')); return seen.length === 1 && first === 'job' ? { ok: false, outcome: 'waits', code: 'readopt-pending', why: 'the start is not settled' } : { ok: true, outcome: 'delivered' }; });
    dueNow(W); await until(() => seen.length === 1, 'the wake goes to the line'); await turns(20);
    if (first === 'job') { Object.assign(jm, { ready: true, jobs: registry }); W.deliver.readoptSettled(); dueNow(W); await until(() => seen.length === 2, 'it goes again when the start has settled'); }
    W.close(); return seen.join(' | ');
  };
  const sc = await start('card', 'card'), scX = await start('card-cut', 'card', { dm: red(DEL, "    askParked(cid);   // B-0ec4 unit 2: the clears a start's own file never heard of\n", '', 'the first attempt asks nothing') });
  ok(sc === 'null' && scX === 'beta\'s own secret', 'a file left by a process that never heard of the clear: the wake goes to the line without the cleared card — RED CONTROL (not asked at the attempt): the card is drawn in the conversation it wakes', { sc, scX });
  const sj = await start('job', 'job'), sjX = await start('job-cut', 'job', { jobs: red(JOBS, '    if (!this.ready) return { keep: true };\n', '', 'a registry not read yet says «not cleared»') });
  ok(sj === 'nightly/nightly | -/-' && sjX === 'nightly/nightly | nightly/nightly', 'a job judged before the registry is read is asked again at the next attempt, and its name goes — RED CONTROL («not read» taken for «not cleared»): the name is kept for good', { sj, sjX });
  // (c) the clear comes while a notice's frame is on the wire: it is parked after it
  const wire = async (tag, dm = null) => {
    const W = world('wire-' + tag, dm ? { DELIVER: dm } : {}), jm = asks(W);
    W.answers.push(async () => { jm.clearJobs(['jb-0000aa01'], { by: 'owner', at: W.c.now }); return { ok: false, reason: 'timeout', phase: 'connect', transient: true, elapsedMs: 5000 }; });
    const n = noticeOf(0, 'jb-0000aa01', SECRET); await W.deliver.deliverToConversation(X, n.text, { kind: 'notification', spendReason: 'job-notification', fromName: n.fromName, retry: { producer: 'jobs', meta: n.meta } });
    const e = W.deliver.retryPeek(X)[0]; if (!e || !jm.jobs.get('jb-0000aa01').clearedAt) throw new Error('NOT FORMED: the notice is parked after the clear');
    const out = { kept: (await inFile(W)).includes(SECRET), handed: e.meta.ev.what, name: e.fromName }; W.close(); return out;
  };
  const w = await wire('head'), wx = await wire('cut', red(DEL, '    if (judgeParked(e).keep) askLater(e);   // B-0ec4 unit 2: a clear made while its frame was on the wire found it nowhere\n', '', 'it is parked as it was sent'));
  ok(!w.kept && w.handed === WORD && w.name === LABEL + WORD && wx.kept && wx.handed === SECRET, 'a job cleared while its notice is being posted: the post fails, and what is parked for the next try holds none of its words — RED CONTROL (parked as it was sent): the retry posts them', { w, wx });
  // (d) a wake for a message cleared on its way to the park, and one for a message written after that clear
  const late = async (tag, { dm = null, ge = null, broken = false } = {}) => {
    const W = world('parked-late-' + tag, { ...STOPPED, ...(dm ? { DELIVER: dm } : {}), ...(ge ? { GE: ge } : {}) }); W.sessions.delete('w-xray'); W.c.now += 1000;
    const s1 = await W.eng.sendToAgent({ from: B, to: X, text: 'ok', wake: false }); W.c.now += 1000; await W.eng.clearMessages({ group: s1.group.id, ids: [s1.message.vendorId] }); W.c.now += 1000; const s2 = await W.eng.sendToAgent({ from: B, to: X, text: 'ok go on', wake: false });
    if (broken) W.deliver.registerStashJudge(() => { throw new Error('the store broke'); });
    const park = (s, cardText) => { W.deliver.parkEndedWake(X, { producer: 'groups', spendReason: 'peer-message', kind: 'peer', fromName: 'beta', cardText, sender: B, meta: { gid: s.group.id, at: s.message.at } }); return String(W.deliver.endedEntries(X)[0].cardText); };
    const out = [park(s1, 'ok'), park(s2, 'ok go on')].join(' | ') + (broken ? ` | ${W.logs.some((l) => l.endsWith('a judge of a parked delivery threw (Error)'))} ${W.logs.some((l) => l.includes('the store broke'))}` : ''); W.close(); return out;
  };
  const d = await late('head'), dx = await late('cut', { dm: red(DEL, 'if (judged.any) {', 'if (false) {', 'parked with the words it came with') }), dg = await late('cut-since', { ge: red(GRP, '      if (!vids.some((v) => !(Number(g.cleared[v] && g.cleared[v].at) < since))) continue;\n', '', 'every clear there ever was is asked') });
  ok(d === 'null | ok go on' && dx === 'ok | ok' && dg === 'null | null', 'a message cleared before its wake is parked leaves no card, and a later message that begins with the same word keeps its own — RED CONTROLS (parked as it came: the cleared word is on the wake; an old clear asked of a new message: its card is lost)', { d, dx, dg });
  const br = await late('broken', { broken: true }), brX = await late('broken-cut', { broken: true, dm: MUT.load(DEL, anchored(anchored(read(DEL), "r = typeof x.text !== 'string' && x.cardText ? { cardText: null } : null;", 'r = null;', 'conversation-deliver: a judge that breaks says nothing'), "a judge of a parked delivery threw (${(e && (e.code || e.name)) || 'an error'})", 'a judge of a parked delivery threw (${e.message})', 'conversation-deliver: …and its message is printed'), 'a judge that breaks') });
  ok(br === 'null | null | true false' && brX === 'null | ok go on | false true', 'a judge that breaks takes the card (the message is in the log), and the journal says the error by its name — RED CONTROL: unknown is taken for «not cleared», and the message, which may quote the words, is printed', { br, brX });
  // (e) why a job asked for its owner's wake: what it said before its clear is not written down
  const why = (jobs) => { const W = world('why-' + (jobs ? 'cut' : 'head')), jm = jobsOf(W, jobs), told = [], job = jm.jobs.get('jb-0000aa01'); jm.d.parkEndedWake = (cid, o) => { told.push(o.reason); return { parked: false }; }; Object.assign(job, { name: WORD, clearedAt: T0 + 5 }); for (const [what, at] of [[SECRET, T0], ['ended well', T0 + 9]]) jm._oweWake(X, job, { what, at, wake: 'result' }); W.close(); return told.join(' | '); };
  const y = why(null), yx = why(red(JOBS, "reason: before ? '' : (ev && ev.what) || job.state,", 'reason: (ev && ev.what) || job.state,', 'the reason as it was said'));
  ok(y === ' | ended well' && yx === SECRET + ' | ended well', 'a wake owed for what a job said before its clear carries no reason; what it said after it does — RED CONTROL: the cleared words are written into the park', { y, yx });
});
await leg('⑦ a delivery parked at a bad moment is asked again, and nobody walks a log for it', async () => {
  const JOBS = 'src/jobs.js', DEL = 'src/server/conversation-deliver.js', GRP = 'src/server/groups-engine.js', SECRET = 'the spare plan is under the mat', WORD = "[cleared at the user's request]", LABEL = 'Background Work · ', JOB = 'jb-0000aa01';
  const meta = (at) => ({ jobId: JOB, jobName: 'nightly', ev: { what: SECRET, at } }), text = `task "nightly" (${JOB}): ${SECRET} — poll ${JOB}`;
  const judgedBy = (W, jobs = null) => { const jm = Object.assign(jobsOf(W, jobs), { ready: true }); W.deliver.registerStashJudge((e) => jm.judgeHeldEntry(e)); return jm; };
  // a job is cleared, its registry cannot be asked yet, and words from before the clear are parked — a notice whose post failed, or a wake owed to a stopped conversation; then the registry is read
  const early = async (tag, { owed = false, ready = false, dm = null } = {}) => {
    const W = world('early-' + tag, { ...(owed ? STOPPED : {}), ...(dm ? { DELIVER: dm } : {}) }), jm = judgedBy(W), registry = jm.jobs; jm.clearJobs([JOB], { by: 'owner', at: T0 + 1 }); if (!ready) Object.assign(jm, { ready: false, jobs: new Map() });
    let got = null;
    if (owed) { W.sessions.delete('w-xray'); W.deliver.parkEndedWake(X, { producer: 'jobs', spendReason: 'job-notification', kind: 'notification', fromName: LABEL + 'nightly', reason: SECRET, meta: { jobId: JOB, jobName: 'nightly', ev: { at: T0 } } }); }
    else { W.answers.push({ ok: false, reason: 'timeout', phase: 'connect', transient: true, elapsedMs: 5000 }); await W.deliver.deliverToConversation(X, text, { kind: 'notification', spendReason: 'job-notification', fromName: LABEL + 'nightly', retry: { producer: 'jobs', meta: meta(T0) } }); }
    const at = () => { const e = owed ? W.deliver.endedEntries(X)[0] : W.deliver.retryPeek(X)[0]; return `${e.fromName.replace(LABEL, '').replace(WORD, '-')}/${(owed ? e.held.reason : e.meta.ev.what).replace(WORD, '-')}`; }, first = at();
    Object.assign(jm, { ready: true, jobs: registry });
    if (owed && !ready) { W.deliver.registerEndedWake(async () => { got = at(); return { ok: true, outcome: 'delivered' }; }); dueNow(W); await until(() => got, 'the wake goes to the line'); await turns(20); }
    else if (!owed) got = W.deliver.retryEntries(X).map((v) => (v.text.includes(SECRET) ? 'told' : 'clean')).join();   // the prompt that comes first takes it
    W.close(); return `${first}${got === null ? '' : ' > ' + got}`;
  };
  const pn = await early('notice'), pw = await early('wake', { owed: true }), NoAgain = red(DEL, 'const askLater = (e) => { toAsk.set(e, 0); };', 'const askLater = () => { };', 'asked once, at the door alone'), pnX = await early('notice-cut', { dm: NoAgain }), pwX = await early('wake-cut', { owed: true, dm: NoAgain });
  ok(pn === `nightly/${SECRET} > clean` && pw === `nightly/${SECRET} > -/`, 'parked while the job registry is not read: asked again in the same process, by the prompt that takes a notice before its next try, and at the attempt of an owed wake, whose reason goes too', { pn, pw });
  ok(pnX === `nightly/${SECRET} > told` && pwX === `nightly/${SECRET} > nightly/${SECRET}`, 'RED CONTROL (the door\'s «cannot say» forgotten): the cleared words are handed to the prompt and stay on the wake', { pnX, pwX });
  const re = await early('reason', { owed: true, ready: true }), reX = await early('reason-cut', { owed: true, ready: true, dm: red(DEL, " if (meta && meta.jobId) reason = ''; }", ' }', 'why it asked is written as it was said') });
  ok(re === '-/' && reX === `-/${SECRET}`, 'a wake owed after the clear with words from before it: its name and its reason are gone from the first write — RED CONTROL (the reason written as it was said)', { re, reX });
  // a file an earlier process left, and a prompt that comes before the first timed try
  const drain = async (tag, dm = null) => {
    const dir = path.join(ROOT, 'drain-' + tag); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'msg-retry.json'), JSON.stringify({ [X]: [{ id: 'rt-old-8', cid: X, text, fromName: LABEL + 'nightly', cardText: null, kind: 'notification', spendReason: 'job-notification', producer: 'jobs', meta: meta(T0), charged: null, firstAt: T0, nextAt: T0 + 40 * 60e3, attempts: [{ at: T0, reason: 'timeout', phase: 'connect' }], retries: 0 }] }));
    const W = world('drain-' + tag, { dir, ...(dm ? { DELIVER: dm } : {}) }), jm = judgedBy(W); Object.assign(jm.jobs.get(JOB), { name: WORD, clearedAt: T0 + 1 });   // cleared by that process, which could not read the file
    const v = W.deliver.retryEntries(X); W.close(); return `${v.length} ${JSON.stringify(v).includes(SECRET)}`;
  };
  // …a job that spoke again after its clear, under a new name: the wake it is owed says so
  const since = async (tag, jobs = null) => {
    const W = world('since-' + tag, STOPPED); W.sessions.delete('w-xray'); const jm = judgedBy(W, jobs), job = jm.jobs.get(JOB); jm.d.parkEndedWake = (cid, o) => W.deliver.parkEndedWake(cid, o); Object.assign(job, { name: 'weekly', clearedAt: T0 + 5 });
    jm._oweWake(X, job, { what: 'ended well', at: T0 + 9, wake: 'result' }); const e = W.deliver.endedEntries(X)[0]; W.close(); return e ? `${e.fromName.replace(LABEL, '').replace(WORD, '-')}/${e.held.reason}` : 'NOT FORMED';
  };
  const si = await since('head'), siX = await since('no-time', red(JOBS, "wake: ev.wake || 'urgent', ev: { at: Number(ev.at) || null } } }); }", 'wake: ev.wake } }); }', 'the wake says no time')), siL = await since('label', red(JOBS, 'its.some(before), text =', 'its.some(markOf), text =', 'the label by any clear'));
  ok(si === 'weekly/ended well' && siX === '-/' && siL === '-/', 'what a job said after its clear is owed under its new name and with its reason — RED CONTROLS (no time on the wake; the label by any clear there was): a new result reads as cleared', { si, siX, siL });
  // …and the cleared set of a group is taken as it is at hand: this start has read none, and it is read beside the loop
  const cold = async (tag, ge = null) => {
    const W0 = world('cold-' + tag, STOPPED); W0.sessions.delete('w-xray'); const say = async (t) => { W0.c.now += 1000; return W0.eng.sendToAgent({ from: B, to: X, text: t, wake: false }); }, stands = await say('still true'), goes = await say('beta\'s own secret'); W0.c.now += 1000;
    await W0.eng.clearMessages({ group: goes.group.id, ids: [goes.message.vendorId] }); W0.close();
    const W = world('cold-' + tag, { ...STOPPED, dir: W0.dataDir, shared: W0.c, ...(ge ? { GE: ge } : {}) }); W.sessions.delete('w-xray'); let walks = 0; for (const k of ['findRecordsBounded', 'findRecord']) { const was = W.store[k]; W.store[k] = (...a) => { walks++; return was.apply(W.store, a); }; }
    const park = () => { W.deliver.parkEndedWake(X, { producer: 'groups', spendReason: 'peer-message', kind: 'peer', fromName: 'beta', cardText: 'still true', sender: B, meta: { gid: stands.group.id, at: stands.message.at } }); return String(W.deliver.endedEntries(X)[0].cardText); };
    const first = park(); await until(() => park() === 'still true', 'the cleared set is at hand'); W.close(); return `${first} ${walks}`;
  };
  const co = await cold('head'), coX = await cold('cut', red(GRP, 'const c = needlesAtHand(gid, vids);\n      if (c.partial || cardHolds(', 'const c = clearedNeedles(gid, vids);\n      if (c.partial || cardHolds(', 'the set is read where it is asked'));
  ok(co === 'null 0' && /^still true [1-9]/.test(coX), 'a card asked before this start has the group\'s cleared set: the card goes, the set is read off the loop, and the next card is judged by it — RED CONTROL (read where it is asked): the group\'s log is walked on the loop at the park\'s door', { co, coX });
  // …a TEXT that quotes a cleared line is passed over for ONE ROUND while the set is read, off the loop: what takes it next finds the line. Where nothing is found it goes after that round, as it is
  const quote = async (tag, how, { ge = null, dm = null } = {}) => {
    const W0 = world('quote-' + tag), goes = await W0.eng.sendToAgent({ from: B, to: X, text: 'beta\'s own secret', wake: false }), gid = goes.group.id; W0.c.now += 1000; await W0.eng.clearMessages({ group: gid, ids: [goes.message.vendorId] }); W0.close();
    const W = world('quote-' + tag, { dir: W0.dataDir, shared: W0.c, ...(ge ? { GE: ge } : {}), ...(dm ? { DELIVER: dm } : {}) }); let walks = 0; for (const k of ['findRecordsBounded', 'findRecord']) { const was = W.store[k]; W.store[k] = (...a) => { walks++; return was.apply(W.store, a); }; }
    const far = W.store.findRecordsAsync; let go = null, home = false; const gate = new Promise((r) => { go = r; }); W.store.findRecordsAsync = async (...a) => { await gate; const r = await far.apply(W.store, a); home = true; return r; };   // the read beside the loop comes home when the scene says so
    W.answers.push({ ok: false, reason: 'timeout', phase: 'connect', transient: true, elapsedMs: 5000 }); await W.deliver.deliverToConversation(X, `what the job read in "alpha" (${gid}):\n- beta: beta's own secret\n- a line that stays`, { kind: 'notification', spendReason: 'job-notification', fromName: LABEL + 'nightly', retry: { producer: 'jobs', meta: { jobId: 'jb-0000aa02', jobName: 'nightly', ev: { what: 'read', at: W.c.now } } } });
    const says = (xs) => xs.map((v) => `${v.text.includes('beta\'s own secret') ? 'told' : 'clean'}${v.text.includes('a line that stays') ? '' : ' EMPTY'}`).join() || 'passed', asks = () => says(W.deliver.retryEntries(X)), at = () => (W.deliver.retryPeek(X)[0] || {}).nextAt, out = [];
    const goesOut = async () => { const was = at(); W.c.now = Math.max(W.c.now, was); dueNow(W); await until(() => W.posts.length || at() !== was, 'the attempt has answered'); return says(W.posts); };
    if (how === 'prompt') { out.push(asks(), asks()); go(); await until(() => asks() === 'clean', 'the cleared line is found'); out.push(asks()); }   // asked twice in the first round: one prompt asks twice, and the strip at every list
    if (how === 'timer') { out.push(await goesOut()); if (!W.posts.length) { out.push(String(at() - W.c.now)); go(); await until(() => home, 'the set is read'); await turns(9); out.push(await goesOut()); } }
    if (how === 'never') { out.push(asks()); W.c.now += 29_999; out.push(asks()); W.c.now += 1; out.push(asks(), asks()); }
    if (how === 'back') { out.push(asks()); W.c.now -= 3600e3; out.push(asks()); }
    W.close(); return `${out.join(' ')} · ${walks}`;
  };
  const qp = await quote('prompt', 'prompt'), qt = await quote('timer', 'timer'), qn = await quote('never', 'never'), qb = await quote('back', 'back');
  ok(qp === 'passed passed clean · 0' && qt === 'passed 30000 clean · 0', 'a parked text that quotes a cleared line, asked before this start has the group\'s cleared set: neither a prompt nor the next try takes it in that round, the set is read off the loop, and what takes it then is not handed the line', { qp, qt });
  ok(qn === 'passed passed told told · 0' && qb === 'passed told · 0', 'ONE ROUND, NEVER MORE: the set never comes, and after 30 s the text goes as it is, whoever asked in between; a clock that went back ends the round too', { qn, qb });
  const qpX = await quote('prompt-cut', 'prompt', { dm: red(DEL, 'filter((e) => e && !keeps(e) && !keptUntil(e) && !isEnded(e)', 'filter((e) => e && !keeps(e) && !isEnded(e)', 'a prompt takes what nobody can speak for') }), qtX = await quote('timer-cut', 'timer', { dm: red(DEL, 'const kept = all.filter(keptUntil);', 'const kept = [];', 'an attempt takes what nobody can speak for') }), qwX = await quote('walk-cut', 'prompt', { ge: red(GRP, 'const c = parked ? needlesAtHand(gid, vids) : clearedNeedles(gid, vids);', 'const c = clearedNeedles(gid, vids);', 'a parked text has the set read where it is asked') });
  ok(qpX === 'told told clean · 0' && qtX === 'told · 0' && /^clean clean clean · [1-9]/.test(qwX), 'RED CONTROLS (a prompt takes it; an attempt takes it; the set read where it is asked): the cleared line is handed on, is posted; the group\'s log is walked on the loop', { qpX, qtX, qwX });
  const qnX = await quote('never-cut', 'never', { dm: red(DEL, 'return at <= now && now < at + RETRY_FLOOR_MS ?', 'return at <= now ?', 'a round without an end') }), qmX = await quote('moved-cut', 'never', { dm: red(DEL, " && !keptAt.has(e)) keptAt.set(e, clock.now());", ") keptAt.set(e, clock.now());", 'each ask begins the round again') }), qbX = await quote('back-cut', 'back', { dm: red(DEL, 'return at <= now && now < at + RETRY_FLOOR_MS ?', 'return now < at + RETRY_FLOOR_MS ?', 'a clock that went back is not seen') });
  ok([qnX, qmX].every((x) => x === 'passed passed passed passed · 0') && qbX === 'passed passed · 0', 'RED CONTROLS (a round without an end; each ask begins it again; a clock that went back not seen): the text is held for as long as nobody can say, or as somebody asks', { qnX, qmX, qbX });
  // …and a wake that folds into another leaves its question with the one that holds its words: in the resume line when the last run's file reads again (`line`), beside it at the next attempt (`twin`), or asked for while one is owed (`rides`)
  const folds = async (tag, how, dm = null) => {
    const readNow = fs.readFileSync; let W, answer = null;
    if (how !== 'rides') fs.readFileSync = function (p, ...a) { if (path.basename(String(p)) === 'msg-retry.json') throw Object.assign(new Error('EIO'), { code: 'EIO' }); return readNow.call(this, p, ...a); };
    try { W = world('folds-' + tag, { ...STOPPED, ...(dm ? { DELIVER: dm } : {}) }); } finally { fs.readFileSync = readNow; }
    W.sessions.delete('w-xray'); const jm = judgedBy(W), registry = jm.jobs, seen = [], job = { jobId: JOB, jobName: 'nightly' }, word = { gid: 'g-0000f01d', at: T0 };
    jm.clearJobs([JOB], { by: 'owner', at: T0 + 1 }); Object.assign(jm, { ready: false, jobs: new Map() });
    W.deliver.registerEndedWake((cid, e) => { seen.push(e.metas.map((m) => (m.jobId ? m.jobName.replace(WORD, '-') : 'word')).join()); return seen.length > 1 ? Promise.resolve({ ok: true, outcome: 'delivered' }) : new Promise((r) => { answer = r; }); });
    const of = (m) => (m === job ? { kind: 'notification', spendReason: 'job-notification', producer: 'jobs', fromName: LABEL + 'nightly' } : { kind: 'peer', spendReason: 'peer-message', producer: 'groups', fromName: 'beta' }), park = (m) => W.deliver.parkEndedWake(X, { ...of(m), meta: m });
    const goes = async (n) => { dueNow(W); await until(() => seen.length === n, `the wake goes to the line (${n})`); };
    const lift = async (m) => {
      if (!W.deliver.retryHeldState()) throw new Error('NOT FORMED: the park\'s file is held'); W.c.now += 31e3;
      fs.writeFileSync(path.join(W.dataDir, 'msg-retry.json'), JSON.stringify({ [X]: [{ id: 'rt-old-9', cid: X, text: null, cardText: null, ...of(m), producers: [of(m).producer], key: null, meta: m, metas: [m], senders: [], held: { why: 'ended', reason: '' }, charged: null, firstAt: T0, nextAt: T0, attempts: [], deliveries: 1 }] }));
      await W.deliver.noteTurnEnd(null); await until(() => !W.deliver.retryHeldState(), 'the park\'s file reads again');
    };
    if (how === 'line') { park(word); await goes(1); await lift(job); } else if (how === 'twin') { park(job); await lift(word); await goes(1); } else { park(word); park(job); await goes(1); }
    Object.assign(jm, { ready: true, jobs: registry }); answer({ ok: false, outcome: 'waits', code: 'readopt-pending', why: 'the start is not settled' }); await turns(20);
    W.deliver.readoptSettled(); await goes(2); await turns(20); W.close(); return seen[1];
  };
  const fo = [await folds('line', 'line'), await folds('twin', 'twin'), await folds('rides', 'rides')];
  const foX = [await folds('line-cut', 'line', red(DEL, '          if (isEnded(e) && live) askOf(e, live);   // B-0ec4 unit 2\n', '', 'the file\'s question ends with it')), await folds('twin-cut', 'twin', red(DEL, 'askOf(t, e); removeRetry(t); }', 'removeRetry(t); }', 'a twin\'s question ends with it')), await folds('rides-cut', 'rides', red(DEL, 'same.deliveries = (Number(same.deliveries) || 1) + 1; holds(same);', 'same.deliveries = (Number(same.deliveries) || 1) + 1;', 'a delivery that rides leaves no question'))];
  ok(fo.join(' ') === '-,word word,- word,-', 'a cleared job\'s name in a wake that folded into another while the job registry was not read: gone when that one goes to the line again', fo);
  ok(foX.join(' ') === 'nightly,word word,nightly word,nightly', 'RED CONTROLS (the question ends with the wake that folded, at each of the three places): the wake that goes on names the cleared job', foX);
  const dr = await drain('head'), drX = await drain('cut', red(DEL, '    askParked(cid);   // B-0ec4 unit 2\n', '', 'a prompt asks nobody'));
  ok(dr === '1 false' && drX === '1 true', 'a notice an earlier process left, its job cleared since: the prompt that comes before its first try is not handed the words — RED CONTROL (not asked at the prompt)', { dr, drX });
});
await leg('⑦ a parked notice is judged by the jobs it is for, and by when its words were said', async () => {
  const JOBS = 'src/jobs.js', DEL = 'src/server/conversation-deliver.js', { vibespaceNoticeText } = require(path.join(REPO, 'src/notification-senders.js')), WORD = "[cleared at the user's request]", LABEL = 'Background Work · ', W = world('facts', STOPPED);
  const notice = (jobId, jobName, text, at, what = text) => ({ text, fromName: LABEL + jobName, kind: 'notification', producer: 'jobs', meta: { jobId, jobName, ev: { what, at } } });
  const judged = (jobs = null) => {
    const said = (jm, e) => { const r = jm.judgeHeldEntry(e); return r ? [r.keep && 'keep', ...(r.jobIds || []), r.text && 'text', r.fromName && 'label'].filter(Boolean).join('+') : 'stays'; };
    const engine = () => Object.assign(jobsOf(W, jobs), { ready: true }), clear = (jm, id, at) => { const r = jm.clearJobs([id], { by: 'owner', at }); if ([...r.cleared, ...r.already].join() !== id) throw new Error('NOT FORMED: ' + JSON.stringify(r)); };
    const out = {}, one = engine(); clear(one, 'jb-0000aa02', T0 + 10);
    out.names = said(one, notice('jb-0000aa01', 'nightly', 'task "nightly" (jb-0000aa01): waits for jb-0000aa02 — poll jb-0000aa01', T0 + 5));   // a job that stands, whose words name a cleared one
    const two = engine(), late = (at) => said(two, notice('jb-0000aa01', WORD, `task "${WORD}" (jb-0000aa01): ended well — poll jb-0000aa01`, at)); clear(two, 'jb-0000aa01', T0 + 10); clear(two, 'jb-0000aa01', T0 + 20);
    out.between = late(T0 + 15); out.after = late(T0 + 30);
    const three = engine(), job = three.jobs.get('jb-0000aa01'), ask = () => said(three, notice('jb-0000aa01', 'nightly', 'task "nightly" (jb-0000aa01): done — poll jb-0000aa01', T0 + 5)); three.jobs.delete('jb-0000aa01');
    three._unread.store = { code: 'EIO', why: 'the scene', at: T0 }; const held = ask(); three._unread.store = null; const unknown = ask(); three.jobs.set('jb-0000aa01', job); clear(three, 'jb-0000aa01', T0 + 10); out.held = [held, unknown, ask()].join();
    return out;
  };
  const h = judged();
  ok(h.names === 'stays' && judged(red(JOBS, 'const facts = this._judgeFacts(e);', 'const facts = undefined;', 'by the ids its text names')).names === 'text+label', 'a notice of a job that stands keeps its words when they name a cleared job — RED CONTROL (judged by the ids in its text): a result nobody cleared is gone', h);
  const cutTime = judged(red(JOBS, 'before = (m) => markOf(m) > 0 && !(m.ev && Number(m.ev.at) > markOf(m));', 'before = (m) => markOf(m) > 0;', 'whenever it was said'));
  ok(h.between === 'jb-0000aa01+text' && h.after === 'stays' && cutTime.after === 'jb-0000aa01+text', 'of a job cleared twice, what it said between the two goes and what it said after the second stays — RED CONTROL (the time not asked): its new result is gone', { h, cutTime });
  const cutHeld = judged(red(JOBS, 'const keep = this._recordsHeld() && [...recs.values()].some((r) => !r);', 'const keep = false;', 'records nobody can read are no records'));
  ok(h.held === 'keep,stays,jb-0000aa01+text+label' && cutHeld.held === 'stays,stays,jb-0000aa01+text+label', 'the job records cannot be read: a notice is asked again, not taken for one nobody cleared; with the records read, a job they do not know is let be — RED CONTROL: «cannot read» is «not cleared», and it is not asked again', { h, cutHeld });
  // …and a delivery that reads the sentence already has lost nothing: no line in the log, no write for it
  const reads = async (tag, e, dm = null) => {
    const dir = path.join(ROOT, 'reads-' + tag); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'msg-retry.json'), JSON.stringify({ [X]: [{ id: 'rt-old-9', cid: X, cardText: null, spendReason: 'job-notification', charged: null, firstAt: T0, nextAt: T0, attempts: [{ at: T0, reason: 'timeout', phase: 'connect' }], retries: 0, ...e }] }));
    const V = world('reads-' + tag, { dir, ...(dm ? { DELIVER: dm } : {}) }), jm = Object.assign(jobsOf(V), { ready: true }); Object.assign(jm.jobs.get('jb-0000aa01'), { name: WORD, clearedAt: T0 + 10 }); V.deliver.registerStashJudge((x) => jm.judgeHeldEntry(x));
    dueNow(V); await until(() => V.posts.length, 'its next try'); await V.settle(); const out = `${V.posts.length} ${V.posts[0].text.includes('under the mat')} ${V.logs.filter((l) => l.includes('named a cleared record')).length}`; V.close(); return out;
  };
  const already = notice('jb-0000aa01', WORD, vibespaceNoticeText(WORD), T0, WORD), words = await reads('words', notice('jb-0000aa01', 'nightly', 'task "nightly" (jb-0000aa01): it is under the mat — poll jb-0000aa01', T0)), none = await reads('already', already), noneX = await reads('already-cut', already, red(DEL, 'if ((e[k] ?? null) !== v) { e[k] = v; any = true; }', '{ e[k] = v; any = true; }', 'the same words written again'));
  ok(words === '1 false 1' && none === '1 false 0' && noneX === '1 false 1', 'a delivery of a file that holds cleared words loses them before its next try, and the log says so; one that reads the sentence already is passed over — RED CONTROL (written again): «named a cleared record» said of it, and a write', { words, none, noneX });
  W.close();
});
await leg('⑦ nothing changed, nothing written', async () => {
  const scene = async (tag, ge = null) => {
    const W = world('unwritten-' + tag, ge ? { GE: ge } : {}), gid = await W.pair(), s = await W.post(gid, A, 'read already'); await W.turnOf(X);
    const f = path.join(W.dataDir, 'channels', 'groups.json'), still = async () => { await W.store.groups.update(() => W.store.groups.unchanged); return fs.readFileSync(f, 'utf8').endsWith('\n\n\n'); };
    await still(); fs.appendFileSync(f, '\n\n\n');   // our own mark on the file: any write of it takes the mark away
    const late = statesOf(await W.eng.takeBack({ by: A, to: gid, ids: [s.message.vendorId] })), kept = await still();
    const s2 = await W.post(gid, A, 'not read'); await still(); fs.appendFileSync(f, '\n\n\n'); const back = statesOf(await W.eng.takeBack({ by: A, to: gid, ids: [s2.message.vendorId] })), wrote = !(await still());
    W.close(); return { late, kept, back, wrote };
  };
  const h = await scene('head'), x = await scene('cut', red('src/server/groups-engine.js', ' return step.marked && step.marked.length ? undefined : store.groups.unchanged; }); }', ' }); }', 'every ask is written'));
  ok(h.late === 'xray:too-late/read' && h.kept && h.back === 'xray:taken-back' && h.wrote, 'a take-back that came too late writes nothing; one that took something back does', h);
  ok(x.late === 'xray:too-late/read' && x.kept === false, 'RED CONTROL (written whatever it found): the groups file is written for an ask that changed nothing', x);
});
await leg('⑦ what a page is sent of it', async () => {
  const scene = async (tag, ge = GE) => {
    const W = world('sent-' + tag), gid = await W.group('trio', A, [B, X]), quiet = await W.group('quiet', A, [B, X]); await W.turnOf(X); const heard = [];
    const start = () => ge.create({ store: W.store, deliver: W.deliver, broadcast: (m) => heard.push(m), now: () => W.c.now, roster: () => Object.entries(NAMES).map(([cid, name]) => ({ cid, name, groups: ['tg1'], reachability: null })), groupSetting: () => 'none', log: { info() { }, warn() { }, log() { } } });
    const s = (await W.post(gid, A, 'taken from beta long ago')).message, old = Object.fromEntries(Array.from({ length: 60 }, (_, i) => ['v-old-' + i, { by: A, of: { [B]: { at: T0 } } }]));
    await W.store.groups.update((gr) => { gr.groups[gid].takenBack = { [s.vendorId]: { by: A, of: { [B]: { at: T0 } } }, ...old }; gr.groups[quiet].takenBack = { ...old }; });
    const eng = start(); await turns();   // behind the message: the page's engine reads the log as a hub's start does
    heard.length = 0; const r = statesOf(await eng.takeBack({ by: A, to: gid, ids: [s.vendorId] })), m = heard.find((x) => x.type === 'channel-groups-updated' && x.changed.includes(gid));
    const row = (id) => (m.groups.find((g) => g.id === id) || {}).takenBack || {}, keys = (o) => Object.keys(o || {});
    const out = { r, event: keys(row(gid)).length, both: keys((row(gid)[s.vendorId] || {}).of).length, oldest: 'v-old-0' in row(gid), newest: 'v-old-59' in row(gid), other: keys(row(quiet)).length, page: keys((await eng.readPage({ by: G.OWNER, group: gid })).group.takenBack).join() === s.vendorId, engine: keys(eng.get(gid).takenBack).length }; W.close(); return out;
  };
  const h = await scene('head');
  ok(h.r === 'beta:too-late/already,xray:taken-back' && h.event === 51 && h.both === 2 && !h.oldest && h.newest && h.other === 0 && h.page && h.engine === 61, 'the index only grows: an event names what this step took back and the newest fifty of the group it changed, a page\'s read the messages that page shows, no other group\'s row anything', h);
  const x = await scene('cut', red('src/server/groups-engine.js', 'G.takenBackOf(g, taken || Object.keys(g.takenBack || {}))', 'G.takenBackOf(g, Object.keys(g.takenBack || {}))', 'every row carries the whole index'));
  ok(x.other === 60 && !x.page, 'RED CONTROL (the whole index each time): every page is sent every group\'s, with each event', x);
});

report();
