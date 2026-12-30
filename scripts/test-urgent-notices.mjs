#!/usr/bin/env node
// ROW B-8c64 (the owner, 2026-12-29; 主开发 r19430 to r19432): WHAT ITS SENDER CALLS URGENT goes at once past the limits for turns nobody typed, uncounted, first onto the disk, also into a turn that
// runs; and where it cannot go in, a person sees it. No check, no refusal, nobody is asked: past thirty in an hour one item with one press. Judged over the real guard, ladder, jobs engine, groups engine
// and watch, by the clock of scripts/lib/urgent-packets-world.mjs; what is ordinary: test-urgent-and-packets. No agent program, no server, no network. Every name is made up.
import { scratchDir } from './scratch.mjs';
import { SG, CG, U, C, KEY, LIMITS, MIN, HOUR, ok, part, done, src, copy, inPlace, clock, hub, busyDay, from0609, incident } from './lib/urgent-packets-world.mjs';
import { pageOf, elementOf } from './lib/small-page.mjs';   // the page's one line, without a browser

await part('§4 the incident, called urgent', async () => {
  const { H } = await incident({}, { urgent: true }), b = H.guard.snapshot().budget;
  ok(H.times().join() === '06:09,06:11,06:13' && b.identities[KEY].length === 2000 && H.guard.urgentToday(H.cids[0]).turns === 3 && H.guard.urgentToday(H.cids[0]).today === 4, 'each is heard at its minute, the same words once; the limits count none of them, the tally of their own does', { times: H.times(), stamps: b.identities[KEY].length, u: H.guard.urgentToday(H.cids[0]) });
  C.t = clock(6, 40); await H.say('plain one'); await H.to(clock(6, 41)); const said = await H.say('plain one', { urgent: true });
  ok(H.posts.length === 4 && H.posts[3].text.split('plain one').length === 3 && /it went in at once/.test(said), 'the same words, said plainly and then as urgent, go; and what waited rides in that turn', { times: H.times(), said, text: H.posts[3] && H.posts[3].text });
  await H.to(clock(6, 50)); ok(H.posts.length === 4 && !H.guard.snapshot().budget.line, '…and no packet comes for it afterwards', H.times());
  await H.say('first', { urgent: true }); C.t += 5000; const two = await H.say('second', { urgent: true }), n = H.posts.length; await H.to(C.t + MIN);
  ok(n === 5 && H.posts.length === 6 && H.posts[5].at - H.posts[4].at === 30 * 1000 && /second/.test(H.posts[5].text), 'two within thirty seconds: the end of that floor sends the second, by itself', { two, at: H.posts.map((p) => p.at - clock(6, 0)) });
  H.session = H.sessions.get('w0'); H.session._isStreaming = true; C.t += MIN; await H.say('into the turn', { urgent: true }); ok(/into the turn/.test(H.posts.at(-1).text), 'into a running turn too', H.times()); H.dies();
  const plainRoad = copy('src/server/conversation-deliver.js', "    if (opts.urgent && !noWake) return goesUrgent(", '    if (false) return goesUrgent(', 'no-urgent-road'), R = await incident({ deliver: plainRoad }, { urgent: true }), first = R.H.times()[0] || null; R.H.dies();
  ok(first !== '06:09', 'RED (no road of its own for the word): the alarm of 06:09 is not heard at 06:09', first);
  // whoever else it is for, and the two other senders of the Background Work kind
  from0609(); const X = await hub('others', { state: busyDay(), convs: 3 }), own = X.job(), due = X.job(2); own.subscribers = [{ conversationId: X.cids[1] }]; Object.assign(due, { kind: 'cron', urgent: true, action: { type: 'notify', text: 'take the bread out' } });
  await X.say('for the owner and whoever listens', { urgent: true }); X.jm._fireCron(due, 'due', null); await X.quiet(); await X.to(C.t + 40 * 1000); const each = X.cids.map((c, i) => X.times(i).join()), three = X.posts.length; own.notify = 'off'; own.subscribers = []; const mute = await X.say('nobody hears this one', { urgent: true });
  ok(each.join('|') === '06:09|06:09|06:09' && three === 3 && /take the bread out/.test(X.posts.find((p) => p.to === X.cids[2]).text) && X.guard.snapshot().budget.identities[KEY].length === 2000, 'a subscriber hears it at its minute too, and so does whoever set a schedule that says urgent', { each, three });
  ok(/nobody was told: the notices of this job are switched off/.test(mute) && X.posts.length === 3, 'notices a person switched off stay off, and the sender is told', mute); X.dies();
});

await part('§5 what cannot go in is shown', async () => {
  from0609(); const H = await hub('gone', { state: busyDay(), convs: 2, notRunning: ['c0ffee00-0000-4000-8000-000000000000'] });
  const said = await H.say('nobody is there', { urgent: true }), it = H.todos.items.find((i) => i.action && i.action.type === 'urgent-unheard');
  ok(!!it && it.status === 'open' && it.urgency === 'high' && it.i18n.detail.some((l) => l.key === U.WHY_WORDS['not-running']) && it.i18n.detail.some((l) => l.params && l.params.words === 'nobody is there') && /NOT heard yet: .* The user sees it now, on every open page/.test(said) && H.posts.length === 0 && H.deliver.endedEntries(H.cids[0]).length === 1, 'its conversation does not run: the item stands at once, with the words, since when and why; that conversation is owed a turn', { it, said, owed: H.deliver.endedEntries(H.cids[0]).length });
  await H.say('and another', { urgent: true }); const open = H.todos.items.filter((i) => i.status === 'open' && i.action && i.action.type === 'urgent-unheard'); ok(open.length === 1 && open[0].i18n.detail.some((l) => l.params && l.params.n === 2), 'a later one renews that one item', open.map((i) => i.text));
  H.dies(); const H2 = await hub('gone', { dir: H.dir, todos: H.todos, convs: 2, notRunning: ['c0ffee00-0000-4000-8000-000000000000'] }); C.t += MIN; await H2.to(C.t); ok(!!open[0] && open[0].status === 'open', 'a hub that starts anew: what is still not heard goes on standing', open.map((i) => i.status));
  H2.jm.drainNotifs(H2.cids[0]); C.t += MIN; await H2.to(C.t); ok(!!open[0] && open[0].status === 'done', 'once its words were heard the item closes by itself', open.map((i) => i.status)); H2.dies();
  { // an agent's message to one that does not run any more, and a job's notice to one that an open terminal runs
    from0609(); const E = await hub('ended', { state: busyDay(), convs: 3 }), [a, b, c] = E.cids, urgent = () => E.todos.items.filter((i) => i.action && i.action.type === 'urgent-unheard'); const g = await E.groups.sendToAgent({ from: a, to: b, text: 'hello', wake: false }); E.sessions.delete('w1'); E.off.add(b); C.t += MIN;
    const s = await E.groups.post({ group: g.group.id, from: a, text: 'the mast is breaking', urgent: true }); await E.quiet(); const it2 = urgent()[0]; await E.groups.commitReports(b, E.groups.reportsForTurn(b).marks); C.t += MIN; await E.to(C.t);
    ok(g.ok && s.ok && !!it2 && it2.i18n.detail.some((l) => l.key === U.WHY_WORDS['not-running']) && it2.status === 'done' && E.posts.length === 0, 'an agent\'s urgent message where its receiver does not run: the item stands at once, and closes once that one\'s next turn was handed the message', { g: g.ok, s: { ok: s.ok, error: s.error, refused: s.refused }, it: it2 && { st: it2.status, d: it2.i18n.detail } });
    E.off.add(c); E.sessions.set('w2', { claudeSessionId: null, backendSessionId: null, mode: 'terminal', backend: 'claude', name: 'A terminal', pty: {}, _nobody: { named: c } }); const t = await E.say('into a terminal', { urgent: true }, 2), it3 = urgent().find((i) => i.action.cid === c); ok(!!it3 && it3.status === 'open' && it3.i18n.detail.some((l) => l.key === U.WHY_WORDS['in-terminal']) && /The user sees it now/.test(t), 'one that an open terminal runs: nothing is sent into it, and the item says so', { t, it: it3 && it3.i18n }); E.dies();
  }
  from0609(); const Z = await hub('nought', { state: busyDay(), convs: 2, limits: { ...LIMITS, perIdentityDay: 0 } }), s0 = await Z.say('shut by hand', { urgent: true }), z = Z.todos.items.find((i) => i.action && i.action.type === 'urgent-unheard'); await Z.say('plain and shut', {}, 1);
  ok(!!z && z.i18n.detail.some((l) => l.key === U.WHY_WORDS.zero) && Z.posts.length === 0 && /NOT heard/.test(s0), 'a limit of 0 is a door shut by hand: it holds the urgent one too, shown at once with that reason', { z: z && z.i18n, s0 });
  await Z.to(C.t + 2 * HOUR); const none = Z.posts.length; Z.limits.perIdentityDay = 5000; SG.noteLimitsWritten({ a: 1 }, { a: 2 }); await Z.quiet(); await Z.to(C.t + 30 * 1000);
  ok(none === 0 && Z.posts.length === 2 && z.status !== 'open', 'hours pass and nothing goes; the limit is raised, and what waited goes, one behind the other, the ordinary one too', { posts: Z.posts.map((p) => p.text.slice(0, 80)), z: z.status }); Z.dies();
  from0609(); const S = await hub('slow', { state: busyDay(), convs: 1 }); S.answer = async () => ({ ok: false, reason: 'timeout', phase: 'connect', transient: true, elapsedMs: 5000 }); const s1 = await S.say('not taken', { urgent: true }), young = S.todos.items.length; await S.to(C.t + 61 * 1000); const sl = S.todos.items.find((i) => i.action && i.action.type === 'urgent-unheard');
  S.answer = async () => ({ ok: true, phase: 'written', elapsedMs: 3 }); await S.to(C.t + 5 * MIN); ok(/NOT heard yet: .*It is tried again by itself; if it is not heard within a minute, the user sees it/.test(s1) && young === 0 && !!sl && S.posts.length === 1 && sl.status === 'done', 'its program does not take it: a minute, then the item; it goes on being tried, and the item closes as it is heard', { s1, young, sl: sl && sl.status, posts: S.posts.length }); S.dies();
});

await part('…and its red copy', async () => {
  from0609(); const blind = copy('src/server/urgent-watch.js', 'if (U.atOnce(why)) show(e.id, why); else if (w) w.why = why;', 'if (w) w.why = why;', 'never-at-once'), H = await hub('blind', { state: busyDay(), convs: 2, notRunning: ['c0ffee00-0000-4000-8000-000000000000'], mods: { watch: blind } }); await H.say('nobody is there', { urgent: true });
  ok(!H.todos.items.some((i) => i.action && i.action.type === 'urgent-unheard'), 'RED (nothing is known at once): no item stands as the sender is told', H.todos.items.length); H.dies();
});

await part('§6 how often it was said, and the person\'s press', async () => {
  from0609(); const H = await hub('many', { state: busyDay(), convs: 1 }); for (let i = 0; i < 31; i++) { await H.say('alarm ' + i, { urgent: true }); C.t += 31 * 1000; }
  const it = H.todos.items.find((i) => i.action && i.action.type === 'urgent-many'); ok(!!it && it.i18n.text.params.n === 31 && it.i18n.detail[0].params.name === 'watch-0' && H.posts.length === 31, 'past thirty in an hour one item names what most of them came from; nothing is held for it', { it: it && it.i18n, posts: H.posts.length });
  H.watch.set(H.cids[0], true); const said = await H.say('after the press', { urgent: true }), off = H.posts.length; H.watch.set(H.cids[0], false); await H.say('given back', { urgent: true });
  ok(/not as urgent: the user took that word away from this conversation and its jobs/.test(said) && off === 31 && /given back/.test(H.posts.at(-1).text), 'one press takes the word away there: it goes as an ordinary one and its sender is told; the word can be given back', { said, off }); H.passes = false; const all = await H.say('for all', { urgent: true }); ok(/not as urgent: the user took that word away from every notice .* it goes as an ordinary one/.test(all), 'the setting for all does the same, and the sender is told also where the notice joins one of a moment ago', all); H.dies();
  // the page's line of it, on a job's card and in Session Properties
  const asked = []; let answer = { ok: true, state: 'pass' }; globalThis.__urgentAsk = async (url, o) => { asked.push(`${(o && o.method) || 'GET'} ${url}`); return answer; };
  const page = await pageOf(scratchDir('urgent-line'), { fetchJson: 'export const fetchJson = (...a) => globalThis.__urgentAsk(...a);', showToast: 'export const showToast = (w) => globalThis.__iw.toasts.push(w);', t: "export const t = (s, p = {}) => s.replace(/\\{(\\w+)\\}/g, (_, k) => p[k]);" })('src/lib/urgent-line.js', src('src/lib/urgent-line.js'));
  const line = elementOf('div'), u = { cid: 'made-up', n: 4, turns: 3, off: false }; page.fillUrgentLine(line, u); const [words, press] = line.children, seen = [`${words.textContent} | ${press.textContent}`]; await press.onclick(); seen.push(`${words.textContent} | ${press.textContent}`); answer = { error: 'no' }; await press.onclick();
  ok(seen[0] === 'Urgent in 24 hours: 4 from this conversation and its jobs, 3 turns started | No longer urgent from here' && seen[1] === 'Urgent: taken away from this conversation and its jobs; what they send is an ordinary notice | Let it say urgent again' && asked.join() === 'POST /api/urgent/made-up/off,POST /api/urgent/made-up/on' && u.off === true && press.disabled === false, 'the line says how many and what they started, its press takes the word and offers it back; a press that was refused changes nothing', { seen, asked, u });
});

await part('§7 a hub that ends between the disk and the post', async () => {
  // between the disk and the post: the entry stands in the park, its frame never left
  from0609(); const K = await hub('cut', { state: busyDay(), convs: 1 }); K.guard.authorize = () => { throw Object.assign(new Error('the hub ends here'), { code: 'CUT' }); }; const parked = () => K.deliver.urgentParked().length; K.deliver.closeRetries(); K.jm.announce(K.job(), 'cut before the post', { urgent: true }); await K.quiet(); const n = parked(); K.dies(); const K2 = await hub('cut', { dir: K.dir, convs: 1 }); K2.job(); await K2.to(C.t + MIN);
  ok(n === 1 && K.posts.length === 0 && K2.posts.length === 1 && /cut before the post/.test(K2.posts[0].text), 'a hub that ends between the disk and the post: the next one posts it, once', { n, posts: K2.posts.length }); await K2.to(C.t + HOUR); ok(K2.posts.length === 1, '…and never twice', K2.posts.length); K2.dies();
});

await part('§8 agents: a message, a group, a mode', async () => {
  from0609(); const H = await hub('groups', { state: busyDay(), convs: 5 }), [a, b, c, d, e] = H.cids, G = (await H.groups.create({ by: a, name: 'Harbour', members: [b, c, d], quiet: true })).group.id;
  for (const [who, notify] of [[b, 'next-turn'], [c, 'mention'], [d, 'mute']]) await H.groups.setNotify({ by: who, group: G, notify }); C.t += MIN;
  const r = await H.groups.post({ group: G, from: a, text: 'the mast is breaking', urgent: true }); await H.quiet(); await H.to(C.t + 30 * 1000); const to = H.posts.map((p) => H.cids.indexOf(p.to)).sort().join();
  ok(r.ok && to === '1,2' && H.posts.every((p) => /calls it urgent/.test(p.text) && /the mast is breaking/.test(p.text)) && r.urgent.today === 1, 'a group\'s post: whoever is on next-turn or mention is woken at once, whoever muted it is not', { to, r: r.urgent, refused: r.refused });
  const s = await H.groups.sendToAgent({ from: a, to: e, text: 'for you alone', urgent: true }); await H.quiet(); await H.to(C.t + 30 * 1000); ok(s.ok && H.posts.at(-1).to === e && /for you alone/.test(H.posts.at(-1).text) && H.guard.snapshot().budget.identities[KEY].length === 2000, 'a message to one agent goes the same way, and no limit counts it', { s: s.woke, text: H.posts.at(-1) }); H.dies();
  const deaf = copy('src/channel-groups.js', ' || raw.for === member || raw.urgent === true;', ' || raw.for === member;', 'mention-hands-no-urgent-one'), red = await inPlace(deaf, async () => {
    from0609(); const X = await hub('deaf', { state: busyDay(), convs: 2 }), [x, y] = X.cids, R = (await X.groups.create({ by: x, name: 'Quay', members: [y], quiet: true })).group.id; await X.groups.setNotify({ by: y, group: R, notify: 'mention' }); C.t += MIN;
    const q = await X.groups.post({ group: R, from: x, text: 'the mast is breaking', urgent: true }); await X.quiet(); X.dies(); return { posts: X.posts.length, refused: q.refused };
  }, CG);
  ok(red.posts === 0, 'RED (a member that listens for its name alone is handed no urgent message): its wake falls', red);
});
done();
