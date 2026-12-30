#!/usr/bin/env node
// ROW B-8c64 (主开发 r19590, the round over the first two commits): «IT WAS HEARD» IS SAID AT A DELIVERY ALONE. An urgent notice that fell off a full list, one that a program put behind its running turn, one
// whose word a person took away meanwhile: each says what became of it, on the person's item and to its sender. An urgent word resumes a conversation that has ended, as an urgent turn, and only the one it
// is for; a second alarm is news again. Over the hub of scripts/lib/urgent-packets-world.mjs and the real store of For you; what goes in at once: test-urgent-notices. Every name is made up.
import { scratchDir } from './scratch.mjs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { U, C, KEY, MIN, UW, ok, part, done, copy, clock, used, hub, from0609 } from './lib/urgent-packets-world.mjs';
const require = createRequire(import.meta.url), { UserTodoManager } = require(path.join(path.resolve(new URL('..', import.meta.url).pathname), 'src/user-todos.js'));
const quietDay = () => used([['busy', 1950], ['third', 50]], { first: clock(12, 0) }), GONE = 'c0ffee00-0000-4000-8000-000000000000', LIMIT = 2000;
const unheard = (H) => H.todos.idsWhere((i) => i.action && i.action.type === 'urgent-unheard').map((id) => H.todos.get(id)), says = (it) => ((it && it.i18n && it.i18n.detail) || []).map((l) => l.key), why = (it, k) => says(it).includes(U.WHY_WORDS[k]);

await part('§1 a full list', async () => {
  const night = async (mods = {}) => {
    from0609(); const H = await hub('night', { state: quietDay(), convs: 1, notRunning: [GONE], mods }); await H.say('raid on the north base', { urgent: true }); for (let i = 0; i < 31; i++) await H.say('ordinary news ' + i); await H.to(C.t + MIN);
    const kept = H.jm.peekNotifs(H.cids[0]).some((n) => /raid/.test(n.text)), n = H.jm.peekNotifs(H.cids[0]).length, first = unheard(H); return { H, kept, n, open: first.map((i) => i.status).join() };
  };
  const { H, ...now } = await night(), old = await night({ jobs: copy('src/jobs.js', 'for (const pass of [(e) => !!(e.held && e.held.maybeDelivered) && !e.urgent, (e) => !e.urgent, () => true]) {', 'for (const pass of [(e) => !!(e.held && e.held.maybeDelivered), () => true]) {', 'the-oldest-whatever-it-is') }); old.H.dies();
  ok(now.kept && now.n === 30 && now.open === 'open', 'thirty-one ordinary ones come behind an alarm that waits: an ordinary one gives way, the alarm stands', now);
  ok(!old.kept, 'RED (the oldest gives way, whatever it is): the alarm is gone', { kept: old.kept, open: old.open });
  for (let i = 0; i < 30; i++) await H.say('alarm ' + i, { urgent: true }); await H.to(C.t + MIN); const all = unheard(H), lost = all.filter((i) => i.action.why === 'dropped'), rest = all.filter((i) => i.action.why !== 'dropped' && i.status === 'open');
  ok(!H.jm.peekNotifs(H.cids[0]).some((n) => /raid/.test(n.text)) && lost.length === 1 && lost[0].status === 'open' && why(lost[0], 'dropped') && !says(lost[0]).some((k) => /closes by itself/.test(k)) && rest.length === 1, 'with nothing but alarms the oldest falls too: an item of its own says that it fell off unread, beside the one for what waits', all.map((i) => [i.status, i.action.why, i.resolvedBy]));
  H.jm.drainNotifs(H.cids[0]); await H.to(C.t + MIN); ok(lost[0].status === 'open' && rest[0].status === 'done' && rest[0].resolvedBy === 'heard', 'what waits is handed over: that item closes, the one of the lost words stands until a person has seen it', all.map((i) => [i.status, i.resolvedBy])); H.dies();
  const lie = await night({ watch: copy('src/server/urgent-watch.js', "dropped: 'dropped', gone: 'over' }[jm.urgentFate(id)]", "dropped: 'heard', gone: 'heard' }[jm.urgentFate(id)]", 'whatever-left-the-list-was-heard') }); for (let i = 0; i < 30; i++) await lie.H.say('alarm ' + i, { urgent: true }); await lie.H.to(C.t + MIN); ok(!unheard(lie.H).some((i) => i.action.why === 'dropped'), 'RED (whatever left the list was heard): nobody is told that it fell', unheard(lie.H).map((i) => [i.status, i.action.why])); lie.H.dies();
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
  const fleet = async (o, mods = {}) => { from0609(); const H = await hub('fleet', { state: quietDay(), convs: 4, mods }), [a, b, c, d] = H.cids, g = (await H.groups.create({ by: a, name: 'Fleet', members: [b, c, d], quiet: true })).group.id; for (const [i, x] of [[1, b], [2, c]]) { H.sessions.delete('w' + i); H.off.add(x); } C.t += MIN; const r = await H.groups.post({ group: g, from: a, text: 'the disk is full', urgent: true, ...o }); await H.quiet(); const owed = [b, c].map((x) => H.deliver.endedEntries(x).map((e) => (e.urgentWake ? 'urgent' : 'plain')).join()).join('|'); H.dies(); return { ok: r.ok, error: r.error, owed }; };
  const one = await fleet({ at: ['Talk-1'] }), all = await fleet({}), wide = await fleet({ at: ['Talk-1'] }, { groups: copy('src/server/groups-engine.js', "named = why !== 'urgent' ? names.length : names.some((x) => x.id === member) ? names.length : g.members.length - 1;", "named = names.length || (why === 'urgent' ? g.members.length - 1 : 0);", 'one-name-resumes-all') });
  ok(one.ok && one.owed === 'urgent|' && all.ok && all.owed === '|', 'an urgent post to a group resumes the stopped member that it names, as an urgent one, and nobody where it names none', { one, all }); ok(wide.owed === 'urgent|urgent', 'RED (one name counts for everybody): the other is resumed too', wide);
});

await part('§4 a second alarm is news again, over the real store of For you', async () => {
  const two = async (mods = {}) => {
    from0609(); const dir = scratchDir('urgent-store'), todos = new UserTodoManager({ dataDir: dir, expirySweepMs: 0, now: () => C.t }), H = await hub('second', { state: quietDay(), convs: 1, notRunning: [GONE], todos, mods });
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
    from0609(); const H = await hub('taken', { state: quietDay(), convs: 1, mods }), yes = H.answer; H.answer = async () => ({ ok: false, reason: 'timeout', phase: 'connect', transient: true, elapsedMs: 5000 }); await H.say('not taken yet', { urgent: true }); H.watch.set(H.cids[0], true); H.answer = yes; await H.to(clock(6, 12)); const early = H.posts.length; await H.to(clock(6, 25)); H.dies(); return { early, at: H.times(), reasons: [...new Set(H.asked.filter((q) => q.ok).map((q) => q.reason))].join() };
  };
  const now = await taken(), red = await taken({ deliver: copy('src/server/conversation-deliver.js', 'if (v && v.ok === false) { e.plain = true;', 'if (false) { e.plain = true;', 'the-word-stays-with-what-lies-there') });
  ok(now.early === 0 && now.at.length === 1 && /job-notification$/.test(now.reasons), 'one that lies there as urgent asks once more before it goes: the word was taken away, so it waits for its packet like any other', now); ok(red.early === 1, 'RED (the word stays with what lies there): it goes past the limit all the same', red);
  from0609(); const H = await hub('many', { state: quietDay(), convs: 1 }); for (let i = 0; i < 31; i++) { await H.say('alarm ' + i, { urgent: true }); C.t += 31 * 1000; await H.to(C.t); } const it = H.todos.items.find((i) => i.action && i.action.type === 'urgent-many'), was = it && it.status; H.watch.set(H.cids[0], true); ok(was === 'open' && it.status === 'done' && it.resolvedBy === 'taken-away', 'the item that offers the press closes with it, wherever it was pressed', it && [was, it.status, it.resolvedBy]); H.dies();
});
done();
