#!/usr/bin/env node
// ROW B-8c64 (主开发 r19590, the round over the first two commits): «IT WAS HEARD» IS SAID AT A DELIVERY ALONE. An urgent notice that fell off a full list, one that a program put behind its running turn, one
// whose word a person took away meanwhile: each says what became of it, on the person's item and to its sender. An urgent word resumes a conversation that has ended, as an urgent turn, and only the one it
// is for; a second alarm is news again. Over the hub of scripts/lib/urgent-packets-world.mjs and the real store of For you; what goes in at once: test-urgent-notices. Every name is made up.
import { scratchDir } from './scratch.mjs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { U, C, KEY, MIN, SG, UW, ok, part, done, copy, copyOf, src, clock, used, hub, from0609 } from './lib/urgent-packets-world.mjs';
const require = createRequire(import.meta.url), { UserTodoManager } = require(path.join(path.resolve(new URL('..', import.meta.url).pathname), 'src/user-todos.js'));
const quietDay = () => used([['busy', 1950], ['third', 50]], { first: clock(12, 0) }), GONE = 'c0ffee00-0000-4000-8000-000000000000', LIMIT = 2000;
const unheard = (H) => H.todos.idsWhere((i) => i.action && i.action.type === 'urgent-unheard').map((id) => H.todos.get(id)), says = (it) => ((it && it.i18n && it.i18n.detail) || []).map((l) => l.key), why = (it, k) => says(it).includes(U.WHY_WORDS[k]);

await part('§1 a full list', async () => {
  const night = async (mods = {}) => {
    from0609(); const H = await hub('night', { state: quietDay(), convs: 1, notRunning: [GONE], mods }); await H.say('raid on the north base', { urgent: true }); for (let i = 0; i < 31; i++) H.jm._stashNotif(H.cids[0], H.job(), { what: 'ordinary news ' + i }, 'it does not run', { held: { kind: 'not-running' } }); await H.quiet(); await H.to(C.t + MIN);
    const kept = H.jm.peekNotifs(H.cids[0]).some((n) => /raid/.test(n.text)), n = H.jm.peekNotifs(H.cids[0]).length, first = unheard(H); return { H, kept, n, open: first.map((i) => i.status).join() };
  };
  const { H, ...now } = await night(), old = await night({ jobs: copy('src/jobs.js', 'for (const pass of [(e) => !!(e.held && e.held.maybeDelivered) && !e.urgent, (e) => !e.urgent, () => true]) {', 'for (const pass of [(e) => !!(e.held && e.held.maybeDelivered), () => true]) {', 'the-oldest-whatever-it-is') }); old.H.dies();
  ok(now.kept && now.n === 30 && now.open === 'open', 'thirty-one ordinary ones come behind an alarm that waits: an ordinary one gives way, the alarm stands', now);
  ok(!old.kept, 'RED (the oldest gives way, whatever it is): the alarm is gone', { kept: old.kept, open: old.open });
  const thirty = async (X) => { for (let i = 0; i < 30; i++) X.jm.announce(X.job(), 'alarm ' + i, { urgent: true }); await X.quiet(); await X.to(C.t + MIN); };
  await thirty(H); const all = unheard(H), lost = all.filter((i) => i.action.why === 'dropped'), rest = all.filter((i) => i.action.why !== 'dropped' && i.status === 'open');
  ok(!H.jm.peekNotifs(H.cids[0]).some((n) => /raid/.test(n.text)) && lost.length === 1 && lost[0].status === 'open' && why(lost[0], 'dropped') && !says(lost[0]).some((k) => /closes by itself/.test(k)) && rest.length === 1, 'with nothing but alarms the oldest falls too: an item of its own says that it fell off unread, beside the one for what waits', all.map((i) => [i.status, i.action.why, i.resolvedBy]));
  H.jm.drainNotifs(H.cids[0]); await H.to(C.t + MIN); ok(lost[0].status === 'open' && rest[0].status === 'done' && rest[0].resolvedBy === 'heard', 'what waits is handed over: that item closes, the one of the lost words stands until a person has seen it', all.map((i) => [i.status, i.resolvedBy])); H.dies();
  const lie = await night({ watch: copy('src/server/urgent-watch.js', "dropped: 'dropped', gone: 'over' }[jm.urgentFate(id)]", "dropped: 'heard', gone: 'heard' }[jm.urgentFate(id)]", 'whatever-left-the-list-was-heard') }); await thirty(lie.H); ok(!unheard(lie.H).some((i) => i.action.why === 'dropped'), 'RED (whatever left the list was heard): nobody is told that it fell', unheard(lie.H).map((i) => [i.status, i.action.why])); lie.H.dies();
});

await part('§2 a program in the middle of a turn', async () => {
  const send = async (caps, mods = {}) => { from0609(); const H = await hub('codex', { state: quietDay(), convs: 2, codex: { 1: caps }, mods }), [a, b] = H.cids, r = await H.groups.sendToAgent({ from: a, to: b, text: 'stop the deploy', urgent: true }); await H.quiet(); return { H, a, b, r, frame: H.frames[0] || {} }; };
  const steer = await send({ notificationSteer: true }), red = await send({ notificationSteer: true }, { deliver: copy('src/server/conversation-deliver.js', "rides = urgentHere && steers && rpc.wc.notificationSteer ? 'notification' : kind;", 'rides = kind;', 'a-message-never-joins') });
  ok(steer.frame.kind === 'notification' && /stop the deploy/.test(steer.frame.text || '') && steer.r.woke.length === 1 && !(steer.r.queued || []).length && red.frame.kind === 'peer' && red.r.queued.length === 1, 'an agent\'s urgent message joins the turn that runs, by the lane a notice takes; RED (as a message always goes): it is put behind that turn', { now: steer.frame.kind, red: red.frame.kind, q: red.r.queued }); steer.H.dies(); red.H.dies();
  const q = await send({}), item = () => unheard(q.H)[0], young = unheard(q.H).length, G = q.H.groups.get(q.r.group.id), mark = () => q.H.groups.fateAt(q.r.group.id, q.b, q.r.message.at);
  await q.H.to(C.t + 61 * 1000); const it = item(), stood = mark();
  ok(!!G && q.r.woke.length === 0 && q.r.queued.length === 1 && young === 0 && stood === 'queued' && !!it && it.status === 'open' && why(it, 'behind-turn'), 'a program that can only queue it: its sender reads that it waits behind the turn, the group\'s mark waits too, and the item comes after its minute with that reason', { woke: q.r.woke, queued: q.r.queued, young, stood, it: it && [it.status, says(it)] });
  q.H.deliver.noteTurnEnded(q.b); q.H.deliver.noteTurnStarted(q.b); await q.H.quiet(); await q.H.to(C.t + 30 * 1000); ok(mark() === 'handed' && !!it && it.status === 'done' && it.resolvedBy === 'heard', '…and it closes as heard once a turn has taken it', { mark: mark(), it: it && [it.status, it.resolvedBy] }); q.H.dies();
  const job = await (async () => { from0609(); const H = await hub('codex-job', { state: quietDay(), convs: 1, codex: { 0: {} } }), said = await H.say('the wall is down', { urgent: true }); await H.to(C.t + 61 * 1000); const i1 = unheard(H)[0], w = [...H.watch._waits.values()][0]; H.deliver.noteTurnEnded(H.cids[0]); H.deliver.noteTurnStarted(H.cids[0]); await H.quiet(); H.dies(); return { said, it: i1 && [i1.status, i1.resolvedBy, says(i1)[1]], qid: !!(w && w.qid) }; })();
  ok(/NOT heard yet: its program could only put it behind the turn that runs there/.test(job.said) && job.qid && !!job.it && job.it.join('|') === `done|heard|${U.WHY_WORDS['behind-turn']}`, 'a job\'s urgent notice there says the same to its sender, and the queue\'s own word closes the item', job);
  // …and where something ordinary waited beside it: both are ONE frame, and it waits behind the turn all the same
  const frame = async (mods = {}) => {
    from0609(); const H = await hub('codex-two', { state: quietDay(), convs: 2, codex: { 1: {} }, mods }), [a, b] = H.cids; await H.groups.sendToAgent({ from: a, to: b, text: 'an ordinary word', wake: true }); await H.say('the wind turns', {}, 1); await H.quiet(); const early = H.frames.length, r = await H.groups.sendToAgent({ from: a, to: b, text: 'stop the deploy', urgent: true }); await H.quiet();
    const f = H.frames[0] || { text: '' }, mark = () => H.groups.fateAt(r.group.id, b, r.message.at), stood = mark(); await H.to(C.t + 61 * 1000); const it1 = unheard(H)[0], was = it1 && it1.status; H.deliver.noteTurnEnded(b); H.deliver.noteTurnStarted(b); await H.quiet(); await H.to(C.t + 30 * 1000); H.dies();
    return { early, both: /the wind turns/.test(f.text) && /stop the deploy/.test(f.text), queued: (r.queued || []).length, stood, was, behind: why(it1, 'behind-turn'), end: it1 && [it1.status, it1.resolvedBy].join(), mark: mark() };
  };
  const two = await frame(), alone = await frame({ deliver: copy('src/server/conversation-deliver.js', 'await settleOwed(r.lane || null, waits);', 'await settleOwed(r.lane || null, ladderOpts.wakeMark ? waits : null);', 'the-mark-of-one-alone'), watch: copy('src/server/urgent-watch.js', "      if (w.qid) return w.back ? 'waits'", "      if (w.qid && w.kind !== 'groups') return w.back ? 'waits'", 'the-group-before-the-queue') });
  ok(two.early === 0 && two.both && two.queued === 1 && two.stood === 'queued' && two.was === 'open' && two.behind && two.end === 'done,heard' && two.mark === 'handed', 'a frame of several that a program can only queue: the group\'s mark waits, the item comes, and both end with the turn that takes it', two);
  ok(alone.stood === 'handed' && !alone.was, 'RED (only a frame of one keeps its mark, and the group is asked before the queue): it reads as handed at once, and no item ever comes', alone);
  const after = await (async () => { from0609(); const H = await hub('codex-after', { state: quietDay(), convs: 2, codex: { 1: { notificationSteer: true } }, answers: false }), [a, b] = H.cids; await H.groups.sendToAgent({ from: a, to: b, text: 'stop the deploy', urgent: true }); await H.quiet(); const none = H.watch._waits.size; H.deliver.settleRpcDelivery(b, { ok: true, mode: 'queued', now: C.t }); await H.quiet(); await H.to(C.t + 61 * 1000); const i2 = unheard(H)[0]; H.dies(); return { none, it: i2 && i2.status, behind: why(i2, 'behind-turn') }; })();
  ok(after.none === 0 && after.it === 'open' && after.behind, 'one that was to join the turn and was put behind it after all: the program says so, and the item comes after its minute', after);
  const lie = await send({}, { watch: copy('src/server/urgent-watch.js', "if (ev === 'delivered' && !extra.queued) heard(e.id);", "if (ev === 'delivered') heard(e.id);", 'written-is-heard') }); await lie.H.to(C.t + 2 * MIN); ok(unheard(lie.H).length === 0, 'RED (what was written was heard): no item, for as long as that turn lasts', unheard(lie.H).length); lie.H.dies();
});

await part('§3 a conversation that has ended', async () => {
  const alarm = async (mods = {}) => {
    from0609(); const H = await hub('ended', { state: quietDay(), convs: 1, notRunning: [GONE], mods }); H.resumes(); const said = await H.say('raid on the north base', { urgent: true }), shown = unheard(H).map((i) => i.status).join(); await H.to(clock(6, 11)); await H.quiet(); await H.to(C.t + 30 * 1000);
    const out = { shown, said, reopened: H.reopened.length, asks: [...new Set(H.asked.map((q) => `${q.reason} ${q.ok}`))].join(), heard: H.posts.some((p) => /raid on the north base/.test(p.text)), count: H.guard.snapshot().budget.identities[KEY].length, items: unheard(H).map((i) => `${i.status} ${i.resolvedBy}`).join() }; H.dies(); return out;
  };
  const now = await alarm(), red = await alarm({ jobs: copy('src/jobs.js', "const urgent = !subscriber && ev && ev.urgent ? ev.urgent : null, v = DW.owesWake(", 'const urgent = null, v = DW.owesWake(', 'nobody-is-resumed-for-an-alarm') });
  ok(now.shown === 'open' && now.reopened === 1 && now.asks === 'urgent true' && now.heard && now.count === LIMIT && now.items === 'done heard', 'at a full limit an alarm resumes it at once, as an urgent turn that no limit counts; the item stood meanwhile and closes as it is heard', now);
  ok(red.reopened === 0 && !red.heard, 'RED (its reason is a job\'s notice): nobody is resumed', red);
  // an agent's: only the one it is for
  const fleet = async (o, mods = {}) => { from0609(); const H = await hub('fleet', { state: quietDay(), convs: 4, mods }), [a, b, c, d] = H.cids, g = (await H.groups.create({ by: a, name: 'Fleet', members: [b, c, d], quiet: true })).group.id; for (const [i, x] of [[1, b], [2, c]]) { H.sessions.delete('w' + i); H.off.add(x); } C.t += MIN; const r = await H.groups.post({ group: g, from: a, text: 'the disk is full', urgent: true, at: (o.at || []).map((i) => H.cids[i]) }); await H.quiet(); const owed = [b, c].map((x) => H.deliver.endedEntries(x).map((e) => (e.urgentWake ? 'urgent' : 'plain')).join()).join('|'); H.dies(); return { ok: r.ok, error: r.error, owed }; };
  const one = await fleet({ at: [1] }), all = await fleet({}), wide = await fleet({ at: [1] }, { groups: copy('src/server/groups-engine.js', "named = why !== 'urgent' ? names.length : names.some((x) => x.id === member) ? names.length : g.members.length - 1;", "named = names.length || (why === 'urgent' ? g.members.length - 1 : 0);", 'one-name-resumes-all') });
  ok(one.ok && one.owed === 'urgent|' && all.ok && all.owed === '|', 'an urgent post to a group resumes the stopped member that it names, as an urgent one, and nobody where it names none', { one, all }); ok(wide.owed === 'urgent|urgent', 'RED (one name counts for everybody): the other is resumed too', wide);
});

await part('§4 a second alarm is news again, over the real store of For you', async () => {
  let stores = 0;   // each its own folder: a store writes its list half a second behind a change, and the one behind it read that where the machine was slow (first try of a hosted run, 12-30: the red control found the first alarm of the hub before it)
  const two = async (mods = {}) => {
    from0609(); const dir = scratchDir(`urgent-store-${++stores}`), todos = new UserTodoManager({ dataDir: dir, expirySweepMs: 0, now: () => C.t }), H = await hub('second', { state: quietDay(), convs: 1, notRunning: [GONE], todos, mods });
    for (let i = 0; i < 20; i++) todos.add('claude:' + H.cids[0], { origin: 'server', by: 'agent', text: 'an open question ' + i });   // …of a conversation that has as many open as an agent may file
    const said = await H.say('the first', { urgent: true }), a = unheard(H)[0]; H.jm.drainNotifs(H.cids[0]); C.t += MIN; await H.to(C.t); const heard = a && [a.status, a.resolvedBy].join(); C.t += 20 * MIN; await H.say('the second', { urgent: true }); const b = unheard(H).find((i) => i.status === 'open'); return { H, todos, said, a, b, heard };
  };
  const n = await two(); ok(!!n.a && !!n.b && n.heard === 'done,heard' && n.a.id !== n.b.id && /The user sees it now/.test(n.said), 'the first was heard; the second is an item of its own, so every open page shows its arrival; and both stand beside twenty open items of that conversation', { heard: n.heard, ids: [n.a && n.a.id, n.b && n.b.id], said: n.said });
  n.todos.setStatus(n.b.id, 'dismissed', 'user'); C.t += MIN; await n.H.to(C.t); const away = unheard(n.H).filter((i) => i.status === 'open').length; await n.H.say('the third', { urgent: true }); const third = unheard(n.H).filter((i) => i.status === 'open');
  ok(away === 0 && third.length === 1 && third[0].id !== n.b.id && third[0].i18n.detail.some((l) => l.params && l.params.words === 'the third') && !third[0].i18n.detail.some((l) => l.params && l.params.n > 1), 'one that a person put away does not come back, and the next alarm is news again, for itself alone', { away, third: third.map((i) => i.i18n.detail) });
  n.todos.setStatus(third[0].id, 'dismissed', 'user'); n.H.dies(); const H2 = await hub('second', { dir: n.H.dir, todos: n.todos, convs: 1, notRunning: [GONE] }); await H2.to(C.t + 3 * MIN); ok(unheard(H2).every((i) => i.status !== 'open') && H2.watch._waits.size >= 2, 'a hub that starts anew brings nothing back that was put away', unheard(H2).map((i) => i.status)); H2.dies();
  const r = await two({ watch: copy('src/server/urgent-watch.js', '`${UNHEARD}:${who}|${now().toString(36)}`, last =', '`${UNHEARD}:${who}|one`, last =', 'one-item-for-ever') }); ok(!!r.a && !!r.b && r.a.id === r.b.id, 'RED (one item for ever): the second comes back under the id of the first, which no page shows as an arrival', [r.a && r.a.id, r.b && r.b.id]); r.H.dies();
  // …and what a person reads of a conversation that does not run is its name, under its own program
  UW.namesOfEnded((cid) => (cid === GONE ? { sessionKey: 'codex:' + cid, name: 'The harbour' } : null)); from0609(); const N = await hub('named', { state: quietDay(), convs: 1, notRunning: [GONE] }); await N.say('who is it', { urgent: true }); const it = unheard(N)[0]; UW.namesOfEnded(null);
  ok(!!it && it.sessionKey === 'codex:' + GONE && it.sessionName === 'The harbour' && it.i18n.text.params.conversation === 'The harbour', 'its item stands under that conversation\'s own key and says its name', it && [it.sessionKey, it.sessionName]); N.dies();
});

await part('§5 the word is taken away', async () => {
  const taken = async (mods = {}) => {
    from0609(); const H = await hub('taken', { state: quietDay(), convs: 1, mods }), yes = H.answer; H.answer = async () => ({ ok: false, reason: 'timeout', phase: 'connect', transient: true, elapsedMs: 5000 }); await H.say('not taken yet', { urgent: true }); H.watch.set(H.cids[0], true); H.answer = yes; await H.to(clock(6, 12)); const early = H.posts.length, alarms = unheard(H).filter((i) => i.status === 'open').map((i) => says(i)[1]); await H.to(clock(6, 25)); H.dies(); return { early, alarms, ended: unheard(H).map((i) => i.resolvedBy).join(), at: H.times(), reasons: [...new Set(H.asked.filter((q) => q.ok).map((q) => q.reason))].join() };
  };
  const now = await taken(), red = await taken({ deliver: copy('src/server/conversation-deliver.js', 'if (v && v.ok === false) { releaseHoldOf(e); e.charged = null; e.plain = true;', 'if (false) { e.plain = true;', 'the-word-stays-with-what-lies-there') });
  ok(now.early === 0 && now.at.length === 1 && now.alarms.length === 0 && /job-notification$/.test(now.reasons), 'one that lies there as urgent asks once more before it goes: the word was taken away, so it waits for its packet like any other, and nobody is alarmed about it any more', now); ok(red.early === 1, 'RED (the word stays with what lies there): it goes past the limit all the same', red);
  const kept = await taken({ deliver: copyOf('src/server/conversation-deliver.js', [['releaseHoldOf(e); e.charged = null; e.plain = true;', 'e.plain = true;'], ["if (typeof spendStands === 'function' && !spendStands({ hold: e.charged.hold, session: localSessionFor(cid) })) {", 'if (false) {']], 'the-yes-of-before') }), loud = await taken({ watch: copyOf('src/server/urgent-watch.js', [['    else if (e.plain || !still(e.urgent.cid)) onPlain(cid, e);\n', ''], ["      if (!w.lost && !still(w.by)) { over(id, 'taken-away'); continue; }\n", '']], 'an-ordinary-one-is-watched'), deliver: copy('src/server/conversation-deliver.js', 'flatMap((q) => q.filter(calls))', 'flatMap((q) => q.filter((e) => e && e.urgent))', 'an-ordinary-one-is-named') });
  ok(kept.early === 1, 'RED (the yes of its first try stays with it, and the guard is not asked whether it stands): it goes past the limit on that one', kept); ok(loud.alarms.length === 1, 'RED (an ordinary one is watched on): the press that ends the alarms raises one', loud);
  // …and given back, by the press or by the switch for all: one that lies there as an urgent one yet is told of again at once, and one that a person put away before is not
  const back = async (mods = {}) => {
    from0609(); const H = await hub('given-back', { state: quietDay(), convs: 3, notRunning: [GONE], limits: { perIdentityHour: 200, perIdentityDay: 0, perInstanceDay: 10000 }, mods }), all = (off) => { H.passes = !off; (mods.watch || UW).noteSettingsWrite({ 'spend.urgentPasses': !off }, { 'spend.urgentPasses': off }); }, open = () => unheard(H).filter((i) => i.status === 'open').map((i) => H.cids.indexOf(i.action.cid)).sort().join();
    for (const n of [0, 1, 2]) await H.say('the mast is breaking', { urgent: true }, n); C.t += MIN; H.todos.setStatus(unheard(H).find((i) => i.action.cid === H.cids[2]).id, 'dismissed', 'user'); C.t += MIN; const seen = [open()], step = () => seen.push(open());
    H.watch.set(H.cids[1], true); step(); C.t += MIN; H.watch.set(H.cids[1], false); step(); C.t += MIN; all(true); step(); C.t += MIN; all(false); step(); const kinds = unheard(H).filter((i) => i.status === 'open').map((i) => (why(i, 'zero') ? 'zero' : why(i, 'not-running') ? 'not-running' : '?')).sort().join(); await H.to(C.t + 3 * MIN); step(); H.dies(); return { seen: seen.join(' '), kinds };
  };
  const given = await back(), lost = await back({ watch: copy('src/server/urgent-watch.js', 'function watchAgain() {', 'function watchAgain() { return;', 'given-back-and-forgotten') }), again = await back({ watch: copy('src/server/urgent-watch.js', '    if (store()) itemsOfBefore(from, { away: true });\n', '', 'put-away-and-back') });
  ok(given.seen === '0,1 0 0,1  0,1 0,1' && given.kinds === 'not-running,zero', 'the word taken away ends its alarm, and given back it stands again, with its reason: by one conversation\'s press, and by the switch for all; the one that was put away stays away', given);
  ok(lost.seen === '0,1 0 0   ' && again.seen === '0,1 0 0,1  0,1,2 0,1,2', 'RED (nobody looks at what lies there; what was put away is not asked): nobody is told, and the one put away is back', { lost: lost.seen, again: again.seen });
  ok(/urgent-watch\.js'\)\.noteSettingsWrite\(next, prev\)/.test(src('server.js')), 'the hub says each write of the settings to it');
  from0609(); const H = await hub('many', { state: quietDay(), convs: 1 }); for (let i = 0; i < 31; i++) H.watch.said({ cid: H.cids[0], from: 'job:jb-00000000', name: 'watch-0' }); const it = H.todos.items.find((i) => i.action && i.action.type === 'urgent-many'), was = it && it.status; H.watch.set(H.cids[0], true); ok(was === 'open' && it.status === 'done' && it.resolvedBy === 'taken-away', 'the item that offers the press closes with it, wherever it was pressed', it && [was, it.status, it.resolvedBy]); H.dies();
});

await part('§6 an urgent word that joins an ordinary wake', async () => {
  // an ordinary wake lies there since 06:09, held by a limit; at 06:40 the same sender calls the next one urgent, and its program takes nothing for ten seconds
  const joins = async (mods = {}) => {
    from0609(); const H = await hub('joins', { state: quietDay(), convs: 2, limits: { perIdentityHour: 200, perIdentityDay: 0, perInstanceDay: 10000 }, mods }), [a, b] = H.cids; await H.groups.sendToAgent({ from: a, to: b, text: 'an ordinary word', wake: true }); await H.quiet(); await H.to(clock(6, 40));
    H.limits.perIdentityDay = 2000; H.answer = async () => ({ ok: false, reason: 'timeout', phase: 'connect', transient: true, elapsedMs: 5000 }); await H.groups.sendToAgent({ from: a, to: b, text: 'the mast is breaking', urgent: true }); await H.quiet(); await H.to(C.t + 10 * 1000); const early = unheard(H).length; await H.to(C.t + 55 * 1000); const it = unheard(H)[0]; H.dies(); return { early, late: it && it.status };
  };
  const now = await joins(), red = await joins({ deliver: copy('src/server/conversation-deliver.js', '{ heldOut(same, same.waitsLift); delete same.waitsLift; } }', '{ delete same.waitsLift; } }', 'the-hold-is-part-of-its-hour'), watch: copy('src/server/urgent-watch.js', 'since = Number(e.urgentAt) || Number(e.saidAt) || Number(e.firstAt) || now();', 'since = Number(e.firstAt) || now();', 'the-minute-of-the-old-one') });
  ok(now.early === 0 && now.late === 'open' && red.early === 1, 'its minute begins when the word was said; RED (with the wake that lay there): an alarm at once', { now, red });
  // a person put the item away; the same sender calls out again, into the same wait
  const again = async (mods = {}) => {
    from0609(); const H = await hub('again-urgent', { state: quietDay(), convs: 2, limits: { perIdentityHour: 200, perIdentityDay: 0, perInstanceDay: 10000 }, mods }), [a, b] = H.cids, urgent = (text) => H.groups.sendToAgent({ from: a, to: b, text, urgent: true }); await urgent('the mast is breaking'); await H.quiet(); const first = unheard(H)[0]; H.todos.setStatus(first.id, 'dismissed', 'user'); C.t += MIN; await urgent('the hull is open'); await H.quiet(); const open = unheard(H).filter((i) => i.status === 'open'); H.dies();
    return { zero: why(first, 'zero'), open: open.length, other: !!open[0] && open[0].id !== first.id };
  };
  // …and a start of the hub, which moves the clock of what a limit holds (that hold uses up none of its hour), brings back nothing that was put away
  const start = async (mods = {}) => {
    from0609(); const o = { state: quietDay(), convs: 1, limits: { perIdentityHour: 200, perIdentityDay: 0, perInstanceDay: 10000 }, mods }, H = await hub('put-away', o); await H.say('the mast is breaking', { urgent: true }); const first = unheard(H)[0]; C.t += 3 * MIN; H.todos.setStatus(first.id, 'dismissed', 'user'); H.dies(); C.t += 48 * MIN;
    const H2 = await hub('put-away', { ...o, dir: H.dir, todos: H.todos }); await H2.to(C.t + 3 * MIN); const out = { zero: why(first, 'zero'), refused: H2.asked.some((q) => q.why === 'day-cap'), waits: H2.watch._waits.size, open: unheard(H2).filter((i) => i.status === 'open').length }; H2.dies(); return out;
  };
  const stays = await start(), returns = await start({ watch: copy('src/server/urgent-watch.js', ' || Number(e.saidAt) || Number(e.firstAt) || now();', ' || Number(e.firstAt) || now();', 'since-the-start-of-the-hub') });
  ok(stays.zero && stays.refused && stays.waits === 1 && stays.open === 0 && returns.refused && returns.open === 1, 'one that a limit of 0 holds, put away: a hub that starts anew asks for it, is refused again, and shows nothing; RED (its clock is the park\'s): it is back on every page', { stays, returns });
  // a limit that holds no number lets nothing go either, and is said as what it is
  const empty = async (mods = {}) => { from0609(); const H = await hub('empty', { state: quietDay(), convs: 1, limits: { perIdentityHour: 200, perIdentityDay: '', perInstanceDay: 10000 }, mods }); await H.say('the mast is breaking', { urgent: true }); const it = unheard(H)[0]; H.dies(); return { unset: why(it, 'unset'), zero: why(it, 'zero') }; };
  const none = await empty(), nought = await empty({ watch: copy('src/server/urgent-watch.js', "SA.capUnset(L, f)) ? 'unset' : 'zero'", "SA.capUnset(L, f)) ? 'zero' : 'zero'", 'empty-is-nought') });
  ok(none.unset && !none.zero && nought.zero, 'a limit left empty is said as no limit set, never as a limit of 0; RED: it is', { none, nought });
  const news = await again(), deaf = await again({ watch: copy('src/server/urgent-watch.js', "|| (ev === 'parked' && isAway(had) && Number(e.urgentAt) > had.since)", '', 'put-away-for-good') });
  ok(news.zero && news.open === 1 && news.other && deaf.open === 0, 'the first was put away, the second is news again; RED (what was put away stays so, whatever is said since): nobody sees it', { news, deaf });
});

await part('§7 what waits in the other store holds no alarm back', async () => {
  // something ordinary lies in the jobs' store, and waits for its packet; an alarm comes while the limit is 0; the limit is given back, and is used up as before
  const both = async (mods = {}, busy = false) => {
    from0609(); const H = await hub('two-stores', { state: quietDay(), convs: 1, notRunning: [GONE], mods }), to = (n) => { const was = { ...H.limits }; H.limits.perIdentityDay = n; SG.noteLimitsWritten(was, { ...H.limits }); };
    await H.say('the wind turns'); await H.runs(0); await H.to(C.t + 40 * 1000); const held = H.posts.length === 0 && !!H.guard.packetAt(H.cids[0]) && H.jm.peekNotifs(H.cids[0]).length === 1;
    to(0); await H.quiet(); await H.say('the mole is breached', { urgent: true }); const it = unheard(H)[0], shown = !!it && it.status === 'open' && why(it, 'zero'); C.t += MIN; if (busy) H.sessions.get('w0')._isStreaming = true;
    to(LIMIT); const t0 = C.t; await H.quiet(); await H.to(C.t + MIN); const p = H.posts.find((x) => /the mole is breached/.test(x.text)); H.dies(); return { held, shown, after: p ? Math.round((p.at - t0) / 1000) : null, end: it && `${it.status} ${it.resolvedBy}` };
  };
  const steps = ['src/server/conversation-deliver.js', ' && !q.some((e) => calls(e) && !e.inflight && !e.ho)', '', 'left-to-the-hand-over'], sees = ['src/server/stash-handover.js', '[...prep.shownParked.map((v) => v._retry || v), ...(prep.jobs || [])].find(', '(prep.jobs || []).find(', 'one-store-alone'];
  const now = await both(), red = await both({ deliver: copy(...steps), stash: copy(...sees) }), turn = await both({}, true), waits = await both({ deliver: copy(...steps) }, true);
  ok(now.held && now.shown && now.after !== null && now.after <= 5 && now.end === 'done heard', 'an alarm that a limit of 0 held goes the moment the limit is given back, though it is used up and something ordinary waits in the other store', now);
  ok(red.held && red.shown && red.after === null && red.end !== 'done heard', 'RED (the ladder leaves it to the hand-over, and that asks for an ordinary turn): it waits five minutes with the other', red);
  ok(turn.after !== null && turn.after <= 5 && turn.end === 'done heard' && waits.after === null, '…and into a turn that runs there; RED (left to the hand-over): it waits for that turn\'s end', { turn, waits });
});
done();
