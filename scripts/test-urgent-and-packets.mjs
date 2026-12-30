#!/usr/bin/env node
// ROW B-8c64 (the owner, 2026-12-29; 主开发 r19430 to r19436, r19508): AN ALARM OF 06:09 WAS HEARD AT 08:01, because other conversations had used the account's 2000 turns nobody typed. Two rules
// since. This suite: WHAT IS ORDINARY waits for a full limit in ONE packet a conversation. A quiet one is lent a place five minutes after its first notice was held; one that has used its share goes
// with a place that has come free, whoever used least first, and nobody waits longer than an hour. src/spend-packets.js is the rule (judged alone in test-spend-packets), src/server/spend-guard.js keeps
// who waits. The other rule, what its sender calls urgent: test-urgent-notices, over the same hub (scripts/lib/urgent-packets-world.mjs). Every name is made up.
import './scratch.mjs';
import { A, P, SG, C, KEY, MIN, ok, part, done, copy, asItIs, inPlace, hm, clock, used, hub, busyDay, from0609, incident } from './lib/urgent-packets-world.mjs';
const { spendNowWords, SPEND_LIMIT_FIELDS } = await import('../src/lib/settings-view.js');   // the page's half: how a limit stands

await part('§3 the incident: four announces from 06:09 on, two of them the same words, the limit full until 08:00', async () => {
  const { H, said } = await incident(), one = H.posts[0] || { text: '' };
  ok(H.posts.length === 1 && hm(one.at) === '06:14' && one.text.split('raid on the north base').length === 2 && one.text.indexOf('raid') < one.text.indexOf('the wall') && one.text.indexOf('the wall') < one.text.indexOf('two rooms'), 'the ordinary word alone: all of it comes together at 06:14, each once, the oldest first', { times: H.times(), text: one.text.slice(0, 700) });
  ok(/in 5 min, together with what else waits there\. What cannot wait: --urgent/.test(said[0]) && /This waited 5 min: the limit for turns nobody typed was used up\. What cannot wait: --urgent/.test(one.text), 'its sender is told at once when it goes, and at the reading how long it waited, with the word for what cannot', { said: said[0], tail: one.text.slice(-200) });
  const b = H.guard.snapshot().budget; ok(b.identities[KEY].length === 2001 && b.identities[KEY].at(-1).loan === true && !b.line, 'the packet is counted like any turn, as a place that was lent, and nobody waits any more', { n: b.identities[KEY].length, last: b.identities[KEY].at(-1), line: b.line });
  C.t = clock(6, 40); await H.say('one more'); const now = H.guard.limitsNow(), words = SPEND_LIMIT_FIELDS && Object.entries(SPEND_LIMIT_FIELDS).map(([, f]) => spendNowWords(now[f], (s, p = {}) => s.replace(/\{(\w+)\}/g, (_, k) => p[k]), f));
  ok(now.perIdentityDay.used === 2001 && now.perIdentityDay.waiting === 1 && now.perIdentityHour.waiting === 0 && words[1] === 'Right now: 2001 of 2000 used on the account that used most · 1 of them taken from the next 24 hours · used up: one conversation waits, and its turn comes in about 5 min' && words[2] === 'Right now: 2001 of 10000 used', 'each limit in the settings says how it stands: what is used, how many of them are taken from the next, and of a full one when it goes on', { now, words });
  const inst = spendNowWords({ used: 12, cap: 10, owed: 2, waiting: 3, every: 7 * MIN, next: null }, (s, p = {}) => s.replace(/\{(\w+)\}/g, (_, k) => p[k]), 'perInstanceDay'), hourly = spendNowWords({ used: 31, cap: 30, owed: 1, waiting: 0, every: null, next: null }, (s, p = {}) => s.replace(/\{(\w+)\}/g, (_, k) => p[k]), 'perIdentityHour');
  ok(inst === 'Right now: 12 of 10 used · 2 of them taken from the next 24 hours · used up: 3 conversations wait, on the average with a turn each about every 7 min' && hourly === 'Right now: 31 of 30 used on the account that used most · 1 of them taken from the next hour · used up, and nothing waits', '…also the whole instance\'s and the hour\'s', { inst, hourly });
  await H.to(clock(6, 44)); const before = H.posts.length; await H.to(clock(6, 46));
  ok(before === 1 && H.posts.length === 2 && H.times()[1] === '06:45', 'the next one that is held begins the next five minutes', H.times());
  await H.to(clock(7, 30)); await H.say('the busy one has news', {}, 1); await H.to(clock(7, 59)); const early = H.times(1).length; await H.to(clock(8, 4));
  ok(early === 0 && H.times(1)[0] === '08:01', 'the busy conversation waits for a place that has come free, behind the two that were lent', { busy: H.times(1) });
  H.dies();
  // RED: the release's gate — a refusal by a limit is nobody's wait
  const old = copy('src/server/spend-guard.js', 'const inPacket = packs && !!cid && !!key && (P.standsInLine(reason) || A.isUrgent(reason));', 'const inPacket = false;', 'no-packets');
  const same = asItIs('src/server/spend-guard.js'), seen = (m) => inPlace(m, async () => { const { H: X } = await incident(), t = X.times(); X.dies(); return t; }), kept = await seen(same), wall = await seen(old);
  ok(kept.join() === '06:14' && wall.length === 0, 'RED (a full limit is a wall again): by 06:30 nothing was heard; an unchanged copy in the same place is heard at 06:14', { kept, wall });
  { // a kind that goes in no packet: refused by the full limit as ever, with no lift that nobody would say
    from0609(); const O = await hub('no-packet', { state: busyDay(), convs: 1 }), ask = (g, reason) => { const v = g.authorize({ reason, cid: O.cids[0], session: O.sessions.get('w0'), packs: true }); return [v.why, A.hasLift(v), !!v.packet]; }, plain = ask(O.guard, 'channel-message'), pack = ask(O.guard, 'job-notification'); O.dies();
    const any = copy('src/server/spend-guard.js', '&& (P.standsInLine(reason) || A.isUrgent(reason));   // row B-8c64: whoever asks', ';   // row B-8c64: whoever asks', 'any-kind'), red = await inPlace(any, async () => { from0609(); const Q = await hub('any-kind', { state: busyDay(), convs: 1 }), r = ask(Q.guard, 'channel-message'); Q.dies(); return r; });
    ok(plain.join() === 'day-cap,false,false' && pack.join() === 'day-cap,true,true' && red[1] === true, 'a channel\'s message at a full limit is refused as ever and waits for no lift; a job\'s notice waits for its packet; RED (any kind is told of one): it waits for a lift', { plain, pack, red });
  }
  const two = async (mods = {}) => { from0609(); const X = await hub('two', { state: busyDay(), convs: 2, mods }); await X.say('first of two'); C.t += 5000; const s = await X.say('second of two'); await X.to(clock(6, 15)); X.dies(); return { told: /in 5 min/.test(s || ''), n: X.posts.length, both: /first of two[^]*second of two/.test(X.posts.map((p) => p.text).join()) }; };
  const soon = await two(), stamped = await two({ jobs: copy('src/jobs.js', '&& r.parked === true && r.waitsLift === true) mine.free = true;', '&& r.parked === true && r.waitsLift === true) mine.free = false;', 'floor-over-a-held-one') });
  ok(soon.told && soon.n === 1 && soon.both && !stamped.told, 'a second one five seconds later waits beside the first and its sender is told the same; RED (a held one stamps the floor of thirty seconds): that one is told nothing', { soon, stamped });
  // a limit is lowered while a place is owed, and raised again
  const L = (await incident()).H; L.limits.perIdentityDay = 1500; SG.noteLimitsWritten({ a: 1 }, { a: 2 }); await L.quiet(); C.t = clock(6, 31); await L.say('the quiet one again'); await L.say('the busy one again', {}, 1); await L.to(clock(7, 40)); const low = [L.times(0), L.times(1)];
  L.limits.perIdentityDay = 900; SG.noteLimitsWritten({ a: 2 }, { a: 3 }); await L.quiet(); await L.say('below the half'); await L.to(clock(8, 10)); const shut = L.times(0).length, wait = L.guard.packetAt(L.cids[0]);
  L.limits.perIdentityDay = 3000; SG.noteLimitsWritten({ a: 3 }, { a: 4 }); await L.quiet(); await L.to(clock(8, 11));
  ok(low[0].join() === '06:14,06:36' && low[1].join() === '07:31', 'a limit lowered while a place is owed: the quiet one is lent its place as before, the busy one hears within the hour', low);
  ok(shut === 2 && !!wait && wait.at > clock(8, 10) && L.times(0)[2] === '08:10', 'lowered below half of what is used, nothing is lent till the count is below twice of it; raised, what waits goes at once', { shut, wait: wait && hm(wait.at), after: L.times(0) }); L.dies();
});

await part('§7 a hub that starts anew', async () => {
  from0609(); const H = await hub('again', { state: busyDay(), convs: 2 }); await H.say('held before the start'); await H.to(clock(6, 11)); H.dies(); const N = await hub('again', { dir: H.dir, convs: 2 }); N.job(); await N.to(clock(6, 13)); const early = N.posts.length; await N.to(clock(6, 15));
  ok(early === 0 && N.posts.length === 1 && N.times()[0] === '06:14', 'in the middle of the five minutes: the same five minutes go on', { times: N.times() }); const b = N.guard.snapshot().budget.identities[KEY].filter((t) => t.loan).length; N.dies(); const L = await hub('again', { dir: H.dir, convs: 2 }); ok(b === 1 && L.guard.snapshot().budget.identities[KEY].filter((t) => t.loan).length === 1, 'a loan is still owed after a start', b); L.dies();
  { const forgets = copy('src/server/spend-guard.js', '  armLine();   // row B-8c64: who waited when the hub ended goes on with the same five minutes\n', '  setLine([]);\n', 'line-forgotten'); from0609(); const O = await hub('forgets', { state: busyDay(), convs: 2 }); await O.say('held before the start'); await O.to(clock(6, 11)); O.dies(); await inPlace(forgets, async () => { const O2 = await hub('forgets', { dir: O.dir, convs: 2, mods: { deliver: copy('src/server/conversation-deliver.js', 'return at.length ? Math.min(...at) : null; };', 'return null; };', 'nobody-says-since-when') } }); O2.job(); await O2.to(clock(6, 15)); ok(O2.posts.length === 0, 'RED (who waited, and since when, is forgotten at a start, by the line and by the park): nothing at 06:14', O2.times()); O2.dies(); }); }
});

await part('§8 what several senders have for one conversation goes in one turn', async () => {
  from0609(); const H = await hub('senders', { state: busyDay(), convs: 5 }), [a, , , , e] = H.cids; C.t += MIN; const n = H.posts.length, p = await H.groups.sendToAgent({ from: a, to: e, text: 'an ordinary wake', wake: true }); await H.say('and a job of its own', {}, 4); await H.quiet(); const held = H.posts.length; await H.to(C.t + 6 * MIN); const pk = H.posts.slice(n);
  ok(held === n && p.refused.length === 1 && p.refused[0].parked === true && /sent by itself in 5 min/.test(p.refused[0].reason) && pk.length === 1 && /an ordinary wake/.test(pk[0].text) && /and a job of its own/.test(pk[0].text), 'an ordinary wake at a full limit is kept, its sender told when it goes; and it comes in ONE turn with what a job had for the same conversation', { reason: p.refused[0], pk: pk.map((x) => x.text.slice(0, 500)) }); H.dies();
  // …and with what the jobs' own store holds: said while its conversation did not run, looked at as it runs again, refused by the full limit
  const beside = async (mods = {}) => {
    from0609(); const X = await hub('beside', { state: busyDay(), convs: 2, mods, notRunning: ['c0ffee00-0000-4000-8000-000000000000'] }); await X.say('said while it did not run'); await X.runs(0); await X.to(C.t + 40 * 1000);
    const held = X.posts.length === 0 && !!X.guard.packetAt(X.cids[0]); await X.say('said while it runs'); await X.to(clock(6, 16)); X.dies(); return { held, at: X.times(), both: X.posts.some((p1) => /said while it did not run/.test(p1.text) && /said while it runs/.test(p1.text)) };
  }, whole = await beside(), apart = await beside({ stash: copy('src/server/stash-handover.js', 'const msg = [...retry, ...stashed];', 'const msg = [...stashed];', 'each-for-itself') });
  ok(whole.held && whole.at.length === 1 && whole.both && apart.held && !apart.both, 'words that wait in two stores come in one turn too; RED (each store goes for itself): they do not', { whole, apart });
});

await part('§9 twenty conversations, each its own five minutes', async () => {
  from0609(); const rows = Array.from({ length: 20 }, (_, i) => [P.printOf(`c0ffee00-0000-4000-8000-${String(i).padStart(12, '0')}`), 10]), H = await hub('twenty', { state: used([['busy', 1800], ...rows], { first: clock(12, 0) }), convs: 20 }), t0 = C.t;
  for (let i = 0; i < 20; i++) { C.t = t0 + i * 5000; await H.say('from ' + i, {}, i); } await H.to(t0 + 8 * MIN); const late = H.cids.map((c, i) => (H.posts.find((p) => p.to === c) || { at: 0 }).at - (t0 + i * 5000));
  ok(H.posts.length === 20 && late.every((x) => x === 5 * MIN), 'each goes five minutes after its own first notice', late.map((x) => x / 1000)); H.dies();
});
done();
