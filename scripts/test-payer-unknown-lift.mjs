#!/usr/bin/env node
// test-payer-unknown-lift — row B-b189 (主开发 r16615 / r16625), lane hub-loop-stalls: WHAT WAS REFUSED BECAUSE NOBODY CAN BE NAMED IS ASKED
// AGAIN ONCE, WHEN THE LINK SAYS WHO PAYS. §4 of test-payer-unknown, word for word, over the one world of both (scripts/lib/payer-world.mjs):
// one link asked off the loop, what is owed asked again ONCE, by place (the hand-over nobody pressed too, on both its roads); a
// conversation's own link lifts it alone; reads that never return; a restart, another keeper, a record read again.
// Every account, token and folder is made up; a link that fails is a PLACED refusal of that one path; nothing is spawned.
import { anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47): the suite runs on a temp home of its own
import { checker } from './lib/check.mjs';
import { askedCopy } from './lib/ledger-asked.mjs';   // B-574d (r16329): a red copy's guard was asked once already too
import { read, sleep, tick, until, ROOT, waitEverySave, HOLD, GUARD, SA, DELIVER, DWO, SH, PRESS, M, ENG, withExports, engNow, disk, quietly, world, scene, guardOf,
  timedRig, wakeRig, words, diskBack } from './lib/payer-world.mjs';   // the ONE world of the three suites
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const engText = read(ENG), accText = read('src/accounts.js');

const markDeaf = M.load(ENG, withExports(anchored(engText, " || ((told.why === 'absent' || (told.why === 'nobody' && !told.own)) && !!accounts.unplacedOf(poolId, null));", ';', 'the default\'s own mark ends no wait')), 'mark-deaf');

console.log('§4 THE LIFT: the link is asked off the loop; what is owed to it is asked again once, by place');
{
  // (a) a wake: owed through looks that do not answer, then ONE start when the link reads
  const sc = await scene('default-error'), G = guardOf(sc), R = wakeRig(sc, G); R.result(); await R.run(10);
  ok(R.owed() === 1 && G.looks().length === 1, '§4 the first refusal arms ONE look, 30 s on', { owed: R.owed(), looks: G.looks().length });
  await G.look(); await R.run(120e3);
  ok(R.reopens.length === 0 && R.owed() === 1 && G.looks().length === 1 && G.todos.open().length === 1, '§4 a look that finds the link still unread starts nothing, and the next look is armed', { reopens: R.reopens.length, looks: G.looks().length });
  disk.asked.length = 0; await sc.heal(); await G.look(); await R.run(60e3);
  ok(R.reopens.length === 1 && R.posts.length === 1 && R.owed() === 0 && disk.asked.includes(sc.dflt), '§4 the link reads again: the wake owed to it starts its conversation ONCE (the look asked the disk off the loop)', { reopens: R.reopens.length, posts: R.posts.length, owed: R.owed(), logs: R.logs.slice(-6) });
  ok(G.todos.open().length === 0 && G.looks().length === 0 && words(G.charged()) === words({ A: 1 }), '§4 …its item is closed, no look is left armed, and the one turn is counted on the account that pays', { open: G.todos.open().length, looks: G.looks().length, charged: G.charged() });
  await R.run(600e3); ok(R.reopens.length === 1 && R.posts.length === 1, '§4 …and never a second time', { reopens: R.reopens.length, posts: R.posts.length });
}
{ // RED: a guard that says no lift — the wake is owed for good
  const mute = askedCopy(M.load('src/server/spend-guard.js', anchored(read('src/server/spend-guard.js'), "    noteGateFree(['payer-unknown'], at, [place]);", '', 'a lift said to nobody'), 'mute'));
  const sc = await scene('default-error'), G = guardOf(sc, { G: mute }), R = wakeRig(sc, G); R.result(); await R.run(10); await sc.heal();
  const off = mute.onGateFree((x) => GUARD.noteGateFree(x.whys, x.at, x.places || null));   // the copy's listeners are its own: what it says is said to the park's
  await G.look(); await R.run(600e3);
  ok(R.reopens.length === 0 && R.owed() === 1 && G.todos.open().length === 0, '§4 RED: the link read and the item closed, and a lift that is told to nobody leaves the wake owed for good', { reopens: R.reopens.length, owed: R.owed(), open: G.todos.open().length });
  mute.noteGateFree(['payer-unknown'], Date.now(), [sc.place]); await tick(); await R.run(60e3); off();
  ok(R.reopens.length === 1 && R.owed() === 0, '§4 …and that one word, said by hand to the same listeners, is all it waited for', { reopens: R.reopens.length, owed: R.owed() });
}
const wakeDrops = M.load('src/server/delivery-wake.js', anchored(read('src/server/delivery-wake.js'), "code: 'spend', spendWhy: ho.why, why: ho.error,", "code: 'spend', why: ho.error,", 'the hold of a wake\'s own hand-over not said'), 'wake-drops');
for (const Dw of [DWO, wakeDrops]) { // (a2) the link stops answering between the wake's look and its words: resumed, refused at the door — owed to the lift all the same
  const sc = await scene('default'), G = guardOf(sc), R = wakeRig(sc, G, { Dw }); R.hook.onReopen = async () => { disk.bad.set(sc.dflt, 'EIO'); await tick(); };
  R.result(); await R.run(10); const refused = { reopens: R.reopens.length, posts: R.posts.length, owed: R.owed(), open: G.open(), asked: R.asked.join() };
  GUARD.noteGateFree(['payer-unknown'], Date.now(), ['pool-of-another']); await tick(); await R.run(1); refused.after = R.asked.length;   // another pool's lift asks it nothing
  await sc.heal(); await G.look(); await R.run(600e3);
  if (Dw === DWO) {
    ok(refused.reopens === 1 && refused.posts === 0 && refused.owed === 1 && refused.open === 1 && refused.asked === 'payer-unknown' && refused.after === 1, '§4 a link that stops answering after the wake looked and before its words went: the conversation is resumed, nothing is posted, the wake stays owed, and another pool\'s lift asks it nothing', { refused, logs: R.logs.slice(-6) });
    ok(R.reopens.length === 1 && R.posts.length === 1 && R.owed() === 0 && words(G.charged()) === words({ A: 1 }), '§4 …and at the lift its words go to the session it resumed: one post, no second resume, one turn counted', { reopens: R.reopens.length, posts: R.posts.length, owed: R.owed(), charged: G.charged(), logs: R.logs.slice(-6) });
  } else ok(refused.owed === 0 && R.posts.length === 0 && R.deliver.stashCount(R.cid) === 1, '§4 RED: a wake that does not say what held it is ended there, its words waiting for somebody to type', { refused, posts: R.posts.length, stash: R.deliver.stashCount(R.cid) });
}
{ // (b) BY PLACE: two pools wait; the one whose link reads is asked again, the other stays owed
  const one = await scene('default-error'), two = await scene('default-error');
  const both = { ...one, eng: { fireIdentityFor: (s) => (s._accountId === two.P ? two : one).eng.fireIdentityFor(s), noMemberOf: (s) => (s._accountId === two.P ? two : one).eng.noMemberOf(s), payerUnknownOf: (s) => (s._accountId === two.P ? two : one).eng.payerUnknownOf(s), payerAnswers: (p, sid, how) => (p === two.P ? two : one).eng.payerAnswers(p, sid, how) } };
  const G = guardOf(both), R1 = wakeRig(one, G), R2 = wakeRig(two, G);
  R1.result(); await R1.run(10); R2.result(); await R2.run(10);
  ok(G.todos.open().length === 2 && G.looks().length === 1, '§4 two pools that cannot be told: an item each, one timer for both', { items: G.todos.open().length, looks: G.looks().length });
  await one.heal(); await G.look(); await R1.run(60e3); await R2.run(60e3);
  const askedAtLift = (R) => R.logs.some((l) => /hold lifted/.test(l));   // the park says it only where it asked a wake again
  ok(askedAtLift(R1) && !askedAtLift(R2), '§4 BY PLACE: only the wake owed to the pool whose link reads is asked again', { one: R1.logs.slice(-3), two: R2.logs.slice(-3) });
  ok(R1.reopens.length === 1 && R2.reopens.length === 0 && R2.owed() === 1 && G.todos.open().length === 1 && G.looks().length === 1, '§4 BY PLACE: the pool whose link reads has its wake; the other stays owed, its item open, its look armed', { one: R1.reopens.length, two: R2.reopens.length, owed: R2.owed(), open: G.todos.open().length });
  await two.heal(); await G.look(); await R2.run(60e3);
  ok(R2.reopens.length === 1 && R1.reopens.length === 1 && G.looks().length === 0, '§4 …and the other at its own link\'s answer', { one: R1.reopens.length, two: R2.reopens.length });
}
const guardText = read('src/server/spend-guard.js');
const comesBack = (p) => { const done = disk.hung.get(p); disk.bad.delete(p); disk.hung.delete(p); if (typeof done === 'function') done(); };   // the disk answers a read that hung
const stuck = askedCopy(M.load('src/server/spend-guard.js', anchored(guardText, '{ left = schedule(ends, PAYER_LEFT_MS); r(false); }', '{ r(false); }', 'a read given up is counted as out until it returns'), 'stuck'));
for (const G0 of [GUARD, stuck]) { // (c) READS THAT NEVER RETURN: two at once at most, no hanging place asked twice — and two that hang for good do not end the looks at the others
  const list = []; for (let i = 0; i < 4; i++) list.push(await scene('default-error'));
  const of = (p) => list.find((x) => x.P === p);
  const all = { ...list[0], eng: { fireIdentityFor: () => null, noMemberOf: () => null, payerUnknownOf: (s) => of(s._accountId).eng.payerUnknownOf(s), payerAnswers: (p, sid, how) => of(p).eng.payerAnswers(p, sid, how) } }, G = guardOf(all, { G: G0 });
  for (const x of list) G.g.authorize({ reason: 'job-notification', session: x.s, hold: false });
  const hung = list.slice(0, 3); for (const x of hung) disk.hung.set(x.dflt, null);
  await list[3].heal(); disk.peak = 0; disk.asked.length = 0;
  await G.look({ hang: 2 }); const during = disk.out; await G.passes(5000); await G.look(); await G.look(); const before = G.open();
  await G.passes(300000); await G.look({ hang: G0 === GUARD ? 1 : 0 });
  const after = G.open(), times = hung.map((x) => disk.asked.filter((p) => p === x.dflt).length);
  if (G0 === GUARD) {
    ok(during === 2 && before === 4, `§4 reads that never return: two are out (${during}), and none is asked beside them, look after look, until their five minutes passed`, { during, before });
    ok(after === 3 && times.join() === '1,1,1', '§4 …then the next places are asked beside them: the pool whose link reads is lifted though the two before it hang for good, and no hanging place is asked twice', { after, times });
  } else ok(after === 4 && times.join() === '1,1,0', '§4 RED: a guard that counts a read given up as out for good never looks at the others again', { after, times });
  for (const x of hung) comesBack(x.dflt);
  await until(() => disk.out === 0 && G.asks.out === 0); await G.look();
  if (G0 === GUARD) ok(G.open() === 0 && G.looks().length === 0, '§4 …and once the disk answers, every place is lifted and no look is left armed', { open: G.open(), looks: G.looks().length });
}
const uncapped = askedCopy(M.load('src/server/spend-guard.js', anchored(guardText, 'payerOut < PAYER_READS_OUT && payerNotBack < PAYER_OUT_MAX', 'payerOut < PAYER_READS_OUT', 'no end to the reads that never came back'), 'uncapped'));
for (const G0 of [GUARD, uncapped]) { // (c2) ten links that all hang: eight reads at most ever out, a quarter of the process's threads
  const W = world(), list = []; for (let i = 0; i < 10; i++) list.push(await scene('own-error', { w: W }));
  const G = guardOf(list[0], { G: G0 });
  for (const x of list) { G.g.authorize({ reason: 'job-notification', session: x.s, hold: false }); disk.hung.set(x.own, null); }
  disk.peak = 0; disk.asked.length = 0;
  for (let i = 0; i < 6; i++) { await G.look({ hang: i < (G0 === GUARD ? 4 : 5) ? 2 : 0 }); await G.passes(5000); await G.passes(300000); }
  const peak = disk.peak, once = new Set(disk.asked).size === disk.asked.length;
  if (G0 === GUARD) {
    ok(peak === 8 && once && G.open() === 10, `§4 ten conversations' own links hang for good: ${peak} reads out at most, none asked twice`, { peak, once, open: G.open() });
    comesBack(list[0].own); await until(() => G.asks.out === disk.out); await G.look({ hang: 1 });
    ok(disk.peak === 8 && G.open() === 9 && disk.asked.includes(list[8].own), '§4 …one returns: its place is asked again and lifted, and the next in line is asked in its stead', { peak: disk.peak, open: G.open() });
  } else ok(peak === 10, '§4 RED: a guard with no such end puts one more thread on the disk for each', { peak });
  for (const x of list) comesBack(x.own);
  await until(() => disk.out === 0 && G.asks.out === 0);
}
{ // (d) A RESTART: the item the process before this one filed is this one's to lift
  const sc = await scene('own-error'), G = guardOf(sc); G.g.authorize({ reason: 'job-notification', session: sc.s, hold: false });
  G.g.flush();
  const again = guardOf(sc, { dir: G.dataDir, todos: G.todos });
  ok(again.looks().length === 1, '§4 a restart: the place an earlier process refused is watched from the first moment', again.timers.map((t) => t.ms));
  await sc.heal(); await again.look();
  ok(G.todos.open().length === 0 && again.looks().length === 0, '§4 …and its item closes when that conversation\'s own link reads', { open: G.todos.open().length });
}
const young = askedCopy(M.load('src/server/spend-guard.js', anchored(guardText, "      if (m && !payerHeld.has(m[1])) { const [poolId, sid = null] = m[1].split('/');", "      if (m && !payerHeld.has(m[1]) && Date.now() - Number(state.notices[sig]) <= REFUSE_INBOX_MS) { const [poolId, sid = null] = m[1].split('/');", 'only the marks of the last six hours'), 'young'));
const atLock = askedCopy(M.load('src/server/spend-guard.js', anchored(guardText, '    fileResetNotice(); armNoticeRetry();\n    watchFiledPlaces();\n', '    fileResetNotice(); armNoticeRetry();\n', 'the lock taken, its marks not read'), 'at-lock'));
const atRead = askedCopy(M.load('src/server/spend-guard.js', anchored(guardText, "    watchFiledPlaces();\n    liftOwed.add('ledger-unreadable');", "    liftOwed.add('ledger-unreadable');", 'the record read again, its marks not read'), 'at-read'));
{ // (d1) …whatever the mark's age, and wherever this process first has the record
  const sc = await scene('own-error'), G = guardOf(sc); G.g.authorize({ reason: 'job-notification', session: sc.s, hold: false }); G.g.flush();
  const f = path.join(G.dataDir, 'spend-budget.json'), rec = JSON.parse(fs.readFileSync(f, 'utf8')), sig = Object.keys(rec.budget.notices).find((k) => k.endsWith('|payer-unknown'));
  rec.budget.notices[sig] -= 7 * 3600e3; const text = JSON.stringify(rec);
  const from = (name) => { const dir = path.join(ROOT, 'mark-' + name); fs.mkdirSync(dir); for (const x of fs.readdirSync(G.dataDir)) if (!/\.lock$/.test(x)) fs.copyFileSync(path.join(G.dataDir, x), path.join(dir, x)); fs.writeFileSync(path.join(dir, 'spend-budget.json'), text); return dir; };   // the record another process left
  const other = (dir) => fs.writeFileSync(path.join(dir, 'spend-budget.lock'), JSON.stringify({ pid: 424242, host: 'another-machine.example.invalid', ident: null, at: Date.now() }));   // a keeper only its heartbeat can vouch for: placed, no second process
  const at = {
    'its start, the mark seven hours old': [young, (G0, dir) => guardOf(sc, { dir, G: G0 })],
    'the lock another process held, taken': [atLock, async (G0, dir) => { other(dir); const g = guardOf(sc, { dir, G: G0 }); const held = g.looks().length === 0 && !!g.g.snapshot().ledgerHeldBy; return g.g.lockAgain(Date.now() + 10 * 60e3) === true && held ? g : null; }],
    'the record read again': [atRead, async (G0, dir) => { const g = guardOf(sc, { dir, G: G0, more: { readLedgerSync: () => '{ torn', readLedgerAsync: async () => text } }); const held = g.looks().length === 0; return (await g.g.recheckLedger()) === true && held ? g : null; }],
  };
  let n = 0;
  for (const [name, [red, go]] of Object.entries(at)) {
    const g = await go(GUARD, from('now-' + (++n))), r = await go(red, from('red-' + n));
    ok(!!g && g.looks().length === 1 && !!r && r.looks().length === 0, `§4 a place an earlier process refused is watched from ${name}`, { now: g && g.looks().length, red: r && r.looks().length });
  }
  await sc.heal();
}
for (const E of [engNow, markDeaf]) { // (d2) A REMOVAL ENDS THE WAIT: the pool's own account is removed while its link does not read — «no account» is an answer, and its own word refuses next
  const sc = await scene('default-error', { E }), G = guardOf(sc); G.g.authorize({ reason: 'job-notification', session: sc.s, hold: false });
  const first = G.todos.open().length; disk.bad.delete(sc.dflt); fs.unlinkSync(sc.dflt);
  sc.am._unplace(sc.am.get(sc.P), null, sc.id.A, sc.am.memberProviderOf(sc.id.A)); await tick();   // the removal's own writer: the mark and the record's row
  await G.look(); const v = G.g.authorize({ reason: 'job-notification', session: sc.s, hold: false }), waits = G.looks().length;
  if (E === engNow) ok(first === 1 && waits === 0 && v.why === 'no-member', '§4 a removal\'s mark on the pool\'s default ends the wait: no look is left armed, and the next turn is refused as «no account»', { first, waits, why: v.why });
  else ok(waits === 1, '§4 RED: a copy that does not ask that mark goes on looking', { waits, why: v.why });
}
{ // (e) THE TIMED CONTINUE has its own clock: its next tick after the link reads continues it, once
  const sc = await scene('own-error'), G = guardOf(sc), R = timedRig(sc, G); R.arm(); await R.fire(1); await R.fire(2); const before = R.sent.length;
  await sc.heal(); await R.fire(3); const after = R.sent.length; await R.fire(4);
  ok(before === 0 && after === 1 && R.sent.length === 1 && words(G.charged()) === words({ B: 1 }), '§4 the timed continue: two ticks refused, the tick after the link reads continues it once, counted on B — the account its own link names', { before, after, end: R.sent.length, charged: G.charged() });
}

// ── THE HAND-OVER NOBODY PRESSED, ON BOTH ITS ROADS: refused so, it is owed to the lift ──
const shText = read('src/server/stash-handover.js');
const relay = (g) => g.onGateFree((x) => GUARD.noteGateFree(x.whys, x.at, x.places || null));   // a copy's listeners are its own: what it says is said to the hub's
const everyLift = () => GUARD.noteGateFree(['payer-unknown']);
/** `n` asks of the gate have been made, and (`owed`) its first refusal is home and owed to a lift: the FACT is waited for, the clock going on meanwhile, since a road's next step may be armed behind a
 *  write of the disk. (A fixed run of the clock ended before the first ask on a machine at a load of 67, 12-26: the leg then healed the link, or said a lift, ahead of the refusal it is about) */
const asks = async (R, n, owed = false) => { const there = () => R.asked.length >= n && (!owed || R.logs.some((l) => /asked again once when that hold lifts/.test(l))); for (let i = 0; i < 1200 && !there(); i++) { await R.run(owed ? 20 : 1); await sleep(5); } return there(); };
const ROADS = {
  'the wake of a conversation that runs again': [{ jobs: true }, async (R) => { const waits = await R.stop(); await R.run(6000); R.back(); await R.run(6000); return (await asks(R, 1, true)) && waits; }],
  'the hand-over armed for a turn\'s end': [{ live: true }, async (R, sc) => { R.keep('a kept notice'); const armed = R.deliver.armStashHandover(R.cid, 'inline-cap'); await R.deliver.noteTurnEnd(sc.s); await R.run(1); return (await asks(R, 1, true)) && armed; }],
};
const unheard = M.load('src/server/stash-handover.js', anchored(shText, 'const lifts = (q) => !!q.held && whys.includes(q.held) && SA.liftCovers(at, q.places);', 'const lifts = () => false;', 'a hand-over that hears no lift'), 'unheard');
const notOnItsWay = M.load('src/server/stash-handover.js', anchored(shText, '    SG.noteGateWait(why, places);\n', '', 'a lift said while the answer is on its way'), 'not-on-its-way');
const anyPlace = M.load('src/server/stash-handover.js', anchored(shText, 'whys.includes(q.held) && SA.liftCovers(at, q.places);', 'whys.includes(q.held);', 'any place\'s lift asks it'), 'any-place');
for (const [name, [how, begin]] of Object.entries(ROADS)) {
  for (const [kind, who] of [['own-error', 'B'], ['default-error', 'A']]) { // (f) owed through looks that do not answer, then ONE post when the link reads
    const sc = await scene(kind), G = guardOf(sc), R = wakeRig(sc, G, how), begun = await begin(R, sc);
    ok(begun === true && R.asked.join() === 'payer-unknown' && R.posts.length === 0 && R.kept() === 1 && G.open() === 1 && R.logs.some((l) => /asked again once when that hold lifts/.test(l)), `§4 ${name}, ${kind}: refused once, nothing posted, its notice kept, and the journal says it is asked again`, { begun, asked: R.asked, posts: R.posts.length, kept: R.kept(), logs: R.logs.slice(-3) });
    await G.look(); GUARD.noteGateFree(['ledger-unreadable']); GUARD.noteGateFree(['payer-unknown'], Date.now(), ['pool-of-another']); await tick(); await R.run(120e3);
    ok(R.asked.length === 1 && R.posts.length === 0, `§4 ${name}, ${kind}: a look that finds the link still unread, another hold's lift, another pool's lift: nothing is asked`, { asked: R.asked });
    await sc.heal(); await G.look(); await R.goes();
    ok(R.posts.length === 1 && R.kept() === 0 && G.open() === 0 && G.looks().length === 0 && words(G.charged()) === words({ [who]: 1 }), `§4 ${name}, ${kind}: the link reads again: exactly ONE post, counted on ${who}, the account that pays; its item is closed`, { posts: R.posts.length, kept: R.kept(), charged: G.charged(), asked: R.asked, logs: R.logs.slice(-3) });
    everyLift(); await tick(); await R.run(600e3);
    ok(R.posts.length === 1 && R.asked.length === 2, `§4 ${name}, ${kind}: a second lift asks nothing and posts nothing`, { posts: R.posts.length, asked: R.asked });
  }
  { // RED: a copy whose hand-over is on nobody's list
    const sc = await scene('own-error'), G = guardOf(sc), R = wakeRig(sc, G, { ...how, Sh: unheard }); await begin(R, sc);
    await sc.heal(); await G.look(); everyLift(); await tick(); await R.run(600e3);
    ok(R.asked.join() === 'payer-unknown' && R.posts.length === 0 && R.kept() === 1 && G.open() === 0, `§4 RED, ${name}: a hand-over that hears no lift is never asked again — its item closed, its notice still waiting`, { asked: R.asked, posts: R.posts.length, kept: R.kept(), open: G.open() });
  }
  { // RED: another pool's lift asks it
    const sc = await scene('own-error'), G = guardOf(sc), R = wakeRig(sc, G, { ...how, Sh: anyPlace }); await begin(R, sc);
    GUARD.noteGateFree(['payer-unknown'], Date.now(), ['pool-of-another']); await tick(); await asks(R, 2);
    ok(R.asked.join() === 'payer-unknown,payer-unknown' && R.posts.length === 0, `§4 RED, ${name}: a copy that reads no place asks at another pool's lift`, { asked: R.asked });
  }
  { // its lift is said and the link does not read again after all: owed again, to the next lift
    const sc = await scene('own-error'), G = guardOf(sc), R = wakeRig(sc, G, how); await begin(R, sc);
    GUARD.noteGateFree(['payer-unknown'], Date.now(), [sc.place]); await tick(); await asks(R, 2);
    ok(R.asked.join() === 'payer-unknown,payer-unknown' && R.posts.length === 0 && R.kept() === 1 && G.open() === 1, `§4 ${name}: refused again at the lift, it is owed again`, { asked: R.asked, open: G.open() });
    await sc.heal(); await G.look(); await R.goes();
    ok(R.posts.length === 1 && R.kept() === 0, `§4 ${name}: …and goes at the next one`, { posts: R.posts.length, asked: R.asked });
  }
  for (const Sh of [SH, notOnItsWay]) { // the lift is said while the refusal is on its way back
    const sc = await scene('own-error'), G = guardOf(sc), R = wakeRig(sc, G, { ...how, Sh });
    R.hook.onItsWay = async () => { await sc.heal(); await G.look(); };
    await begin(R, sc); if (Sh === SH) await R.goes();
    if (Sh === SH) ok(R.posts.length === 1 && R.kept() === 0, `§4 ${name}: a lift said while its refusal is on its way back is not lost — asked at once`, { posts: R.posts.length, asked: R.asked });
    else { await R.run(600e3); ok(R.posts.length === 0 && R.kept() === 1, `§4 RED, ${name}: a copy that does not keep it leaves the notice waiting for good`, { posts: R.posts.length, asked: R.asked }); }
  }
}
const ARMED = ROADS['the hand-over armed for a turn\'s end'][1];
const HELD_BY = (why) => ({ ok: false, why, detail: 'made up', retryAfter: 0, identity: null, counts: { hour: 0, day: 0, instanceDay: 0 }, limits: {} });   // a verdict of another hold of the gate
const payerAlone = M.load('src/server/stash-handover.js', anchored(shText, "if (r && r.code === 'spend_refused' && require('../spend-authorizer.js').isHeldWhy(r.why)) {   // B-574d: the gate could not judge", "if (r && r.code === 'spend_refused' && r.why === 'payer-unknown') {   // B-574d: the gate could not judge", 'one hold kept, the others not'), 'payer-alone');
for (const Sh of [SH, payerAlone]) { // at the lift ANOTHER hold of the gate refuses it: it is owed to that one's lift now
  const sc = await scene('own-error'), G = guardOf(sc), R = wakeRig(sc, G, { live: true, Sh }); await ARMED(R, sc);
  R.hook.gate = HELD_BY('ledger-unreadable'); R.hook.once = true; await sc.heal(); await G.look(); await asks(R, 2); const asked = R.asked.slice(0, 2).join();   // the guard's next landing says that hold's lift
  if (Sh === SH) await R.goes(); else { await sleep(200); await R.run(600e3); }
  if (Sh === SH) ok(asked === 'payer-unknown,ledger-unreadable' && R.asked.length === 3 && R.posts.length === 1 && R.kept() === 0, '§4 refused at the lift by another hold of the gate, it waits for that one\'s lift, and goes then: one post', { asked: R.asked, posts: R.posts.length });
  else ok(asked === 'payer-unknown,ledger-unreadable' && R.posts.length === 0 && R.kept() === 1, '§4 RED: a copy that keeps this one hold alone leaves its notice waiting for good', { asked, posts: R.posts.length });
}
const runsBeside = anchored(shText, '      if (owed && onItsWay(cid)) { waits(); return; }\n', '', 'its run beside one on its way'), askedBeside = M.load('src/server/stash-handover.js', anchored(runsBeside, 'if (onItsWay(c)) q.due = true; else askArmed(q);', 'askArmed(q);', 'asked beside one on its way'), 'asked-beside');
for (const Sh of [SH, askedBeside]) { // a person's press is on its way when the lift is said, and does not land: what was owed before it is not lost
  const sc = await scene('own-error'), G = guardOf(sc), R = wakeRig(sc, G, { live: true, Sh }); await ARMED(R, sc);
  R.hook.onItsWay = async () => { await sc.heal(); GUARD.noteGateFree(['payer-unknown'], Date.now(), [sc.place]); await tick(); await R.run(1); };
  const r = await R.view.handOver(sc.sid, { pressed: PRESS }); if (Sh === SH) await R.goes(); else { await R.run(1); await sleep(100); }
  if (Sh === SH) ok(r.ok === false && R.posts.length === 1 && R.kept() === 0, '§4 a lift said while a person\'s press is on its way and does not land: what was owed before the press is asked at its end', { r, posts: R.posts.length, asked: R.asked });
  else ok(r.ok === false && R.posts.length === 0 && R.kept() === 1, '§4 RED: asked beside the press it finds one on its way, and at that one\'s end nobody asks', { r, posts: R.posts.length, asked: R.asked });
}
{ // a PRESS is answered to the person and owed to nobody; a view that closed asks nothing
  const sc = await scene('own-error'), G = guardOf(sc), R = wakeRig(sc, G, { live: true }); R.keep('a kept notice');
  const r = await R.view.handOver(sc.sid, { pressed: PRESS }); await sc.heal(); await G.look(); await R.run(600e3);
  ok(r.why === 'payer-unknown' && !JSON.stringify(r).includes('places') && R.asked.length === 1 && R.posts.length === 0 && R.kept() === 1, '§4 a person\'s press refused so is never made later by the hub: the notices wait for the next press', { r, asked: R.asked, posts: R.posts.length });
  const sc2 = await scene('own-error'), G2 = guardOf(sc2), R2 = wakeRig(sc2, G2, { live: true }); await ROADS['the hand-over armed for a turn\'s end'][1](R2, sc2);
  R2.view.close(); await sc2.heal(); await G2.look(); await R2.run(600e3);
  ok(R2.asked.length === 1 && R2.posts.length === 0, '§4 a hub that is stopping asks nothing at a lift', { asked: R2.asked });
}
// ── (r16772 (C1)) A CONVERSATION'S OWN LINK IS ITS ANSWER, whatever the pool's default does ──
const bothLinks = waitEverySave(M.load('src/accounts.js', anchored(accText, "      if (mine !== 'absent') return mine === 'reads';", "      if (mine === 'unread') return false;", 'its own link and the default asked alike'), 'both-links').AccountManager);
for (const Am of [null, bothLinks]) {
  const sc = await scene('own-error', { Am }), G = guardOf(sc), R = wakeRig(sc, G, { live: true }); await ROADS['the hand-over armed for a turn\'s end'][1](R, sc);
  disk.bad.set(sc.dflt, 'EIO'); disk.bad.delete(sc.own); await tick(); await G.look(); if (!Am) await R.goes(); else await R.run(60e3);
  if (!Am) ok(R.posts.length === 1 && G.open() === 0 && words(G.charged()) === words({ B: 1 }), '§4 its own link reads again while the pool\'s default does not: that is its answer — it goes, counted on B', { posts: R.posts.length, open: G.open(), charged: G.charged() });
  else ok(R.posts.length === 0 && G.open() === 1, '§4 RED: a copy that asks the default too keeps it waiting for a link it does not follow', { posts: R.posts.length, open: G.open() });
  await sc.heal();
}
const aloneDeaf = askedCopy(M.load('src/server/spend-guard.js', anchored(guardText, '    if (u.follower) { const own = `${u.poolId}/${u.follower}`; p.who.add(own); if (!payerHeld.has(own)) holdPlace(own, u.poolId, u.follower, u.place, u.cid); } else p.more = true;', '    p.more = true;', 'a follower\'s own link not looked at'), 'alone-deaf'));
for (const G0 of [GUARD, aloneDeaf]) { // two conversations follow a default that does not read; one is given a link of its own while it runs
  const x = await scene('default-error'), y = await scene('default-error', { w: x.W }), G = guardOf(x, { G: G0 }), off = G0 === GUARD ? () => { } : relay(G0);
  const begin = ROADS['the hand-over armed for a turn\'s end'][1], R1 = wakeRig(x, G, { live: true }), R2 = wakeRig(y, G, { live: true }); await begin(R1, x); await begin(R2, y);
  const first = G.open(); x.am.ensureSessionPoolLink(x.P, x.sid, x.id.B, { why: 'pin' }); await tick(); await G.look();
  if (G0 === GUARD) {
    await R1.goes(); await R2.run(60e3);
    ok(first === 1 && R1.posts.length === 1 && words(G.charged()) === words({ B: 1 }) && R2.asked.length === 1 && R2.posts.length === 0 && G.open() === 1 && G.looks().length === 1, '§4 a pick on the account chip while the pool\'s default still does not read lifts that conversation alone, on the account picked; the other stays owed, the pool\'s item open', { first, one: R1.posts.length, two: R2.asked, open: G.open(), charged: G.charged() });
    y.am.ensureSessionPoolLink(y.P, y.sid, y.id.B, { why: 'pin' }); await tick(); await G.look(); await R2.goes();
    ok(R2.posts.length === 1 && R1.posts.length === 1 && G.open() === 0 && G.looks().length === 0, '§4 …the second picked too: nobody waits for the default any more — the item closes and no look is left armed, though that link still does not read', { two: R2.posts.length, open: G.open(), looks: G.looks().length });
  } else { await R1.run(60e3); ok(R1.posts.length === 0 && G.open() === 1, '§4 RED: a guard that looks at the pool\'s default alone keeps that conversation waiting after the pick', { posts: R1.posts.length, open: G.open() }); }
  off(); await x.heal();
}
const noOlder = M.load('src/server/stash-handover.js', anchored(shText, 'const was = owed && heldBy(cid, owed.upTo);', 'const was = owed && noticesOf(cid);', 'what waits at the lift, whatever its age'), 'no-older');
// THE TWO FORMS OF «ASKED AGAIN AT THE LIFT» IN ONE COPY: the older line, which asks by the hold's name alone, put back beside the one that ships
const bothAsk = M.load('src/server/stash-handover.js', anchored(shText, '      for (const [c, q] of [...armedHeld]) if (!q.asking && lifts(q)) {', '      for (const [c, q] of [...armedHeld]) if (whys.includes(q.held)) runArmed(c, q.why, true).catch(() => { });\n      for (const [c, q] of [...armedHeld]) if (!q.asking && lifts(q)) {', 'two forms ask at one lift'), 'both-ask');
for (const Sh of [SH, noOlder, bothAsk]) { // the person types before the lift: that turn takes the notice, and a line that comes since is meant for the next one
  const sc = await scene('own-error'), G = guardOf(sc), R = wakeRig(sc, G, { live: true, Sh }); await ARMED(R, sc); const took = R.deliver.drainStash(R.cid).length;
  await sleep(5); R.keep('a line for its next turn'); await sc.heal(); await G.look(); await R.run(600e3);
  if (Sh === SH) ok(took === 1 && R.asked.length === 1 && R.posts.length === 0 && R.kept() === 1 && words(G.charged()) === '{}' && R.logs.some((l) => /no turn is started for it/.test(l)), '§4 the notice went with a turn of the person\'s own before the lift: the lift starts no turn for a line that came since', { took, asked: R.asked, posts: R.posts.length, charged: G.charged(), logs: R.logs.slice(-2) });
  else ok(await until(() => R.posts.length === 1), Sh === bothAsk ? '§4 RED: two forms that both ask at the lift: the older one starts a turn for that line' : '§4 RED: a copy that asks only whether something waits starts a turn for that line', { posts: R.posts.length });
}
const passedBy = M.load('src/server/stash-handover.js', anchored(shText, 'heldBy = (cid, upTo) => noticesOf(cid).filter((e) => tsOf(e) <= upTo);', 'heldBy = (cid, upTo) => noticesOf(cid).filter((e) => !e.ho && tsOf(e) <= upTo);', 'what an answer holds, not seen at the lift'), 'passed-by');
for (const Sh of [SH, passedBy]) { // the lift comes while an answer of the conversation's own carries the notice; nobody confirms that answer, and its claim ends
  const sc = await scene('own-error'), G = guardOf(sc), R = wakeRig(sc, G, { live: true, Sh }); await ARMED(R, sc);
  const lost = R.deliver.claimStash(R.cid, R.deliver.stashEntries(R.cid), 'carry'); await sleep(5); R.keep('a line for its next turn');
  await sc.heal(); await G.look(); await R.run(60e3); const held = { asked: R.asked.length, posts: R.posts.length };
  lost(); await R.run(30e3); if (Sh === SH) await R.goes(); await R.run(600e3);
  if (Sh === SH) ok(held.asked === 1 && held.posts === 0 && R.posts.length === 1 && /a kept notice/.test(R.posts[0].text) && R.kept() === 0, '§4 the lift comes while an answer carries the notice: no turn is started for it nor for the line that came since; that answer lost, the notice goes, once', { held, posts: R.posts.length, kept: R.kept(), logs: R.logs.slice(-4) });
  else ok(R.logs.some((l) => /nothing the gate had held is owed here/.test(l)) && R.posts.length === 0 && R.kept() === 2, '§4 RED: a copy that does not see what an answer holds drops it at the lift, and nobody comes back for it', { held, posts: R.posts.length, kept: R.kept(), logs: R.logs.slice(-2) });
}
const chainBlind = M.load('src/server/stash-handover.js', anchored(shText, "else if (leftOf(c).length || owedHeld(c).some((n) => n.ho === CLAIM_TAG)) armWake(c, 0, 0, true); }", 'else if (leftOf(c).length) armWake(c, 0, 0, true); }', 'a notice an answer took while its wake was held, not looked at'), 'chain-blind');
for (const Sh of [SH, chainBlind]) { // …and on the wake's own road
  const [how, begin] = ROADS['the wake of a conversation that runs again'], sc = await scene('own-error'), G = guardOf(sc), R = wakeRig(sc, G, { ...how, Sh }); await begin(R, sc);
  const lost = R.jm.claimNotifs(R.cid, R.jm.peekNotifs(R.cid), 'carry'); await sc.heal(); await G.look(); await R.run(60e3); const held = { asked: R.asked.length, posts: R.posts.length };
  lost(); if (Sh === SH) { await R.run(30e3); await R.goes(); } await R.run(600e3);
  if (Sh === SH) ok(held.asked === 1 && held.posts === 0 && R.posts.length === 1 && R.kept() === 0, '§4 the wake\'s chain too: a notice an answer carries at the lift is waited for, and goes once when that answer is lost', { held, posts: R.posts.length, kept: R.kept(), logs: R.logs.slice(-4) });
  else ok(held.asked === 1 && R.posts.length === 0 && R.kept() === 1, '§4 RED: a lift that looks at free notices alone arms nothing, and that answer lost, the notice waits', { held, posts: R.posts.length, kept: R.kept() });
}
const postsAgain = M.load('src/server/stash-handover.js', anchored(shText, '    if (ends) armedHeld.delete(cid);', '    if (r && r.ok) armedHeld.delete(cid);', 'a written frame posted again at the lift'), 'posts-again');
for (const Sh of [SH, postsAgain]) { // the link reads again; before the look says so a person presses, the frame is written and never answered: it may have landed
  const sc = await scene('own-error'), G = guardOf(sc), R = wakeRig(sc, G, { live: true, Sh }); await ARMED(R, sc); await sc.heal();
  R.hook.post = { ok: false, reason: 'timeout', phase: 'write', transient: true }; const r = await R.view.handOver(sc.sid, { pressed: PRESS }), wrote = R.posts.length; await G.look(); await R.run(600e3);
  if (Sh === SH) ok(r.ok === false && r.code === 'unreachable' && wrote === 1 && R.posts.length === 1 && R.kept() === 1, '§4 a press whose frame was written and never answered may have landed: the lift posts nothing again, the notice waits for the next turn', { r, wrote, posts: R.posts.length, kept: R.kept() });
  else ok(await until(() => R.posts.length === 2), '§4 RED: a copy that keeps it owed posts the same notice a second time', { posts: R.posts.length });
}
const threwOff = M.load('src/server/stash-handover.js', anchored(shText, 'r || (rec.sent ? { threw: true } : null)', 'r || { threw: true }', 'a hand-over that threw before its frame, taken for one that may have landed'), 'threw-off');
for (const Sh of [SH, threwOff]) { // a person presses before the lift, and that hand-over throws before its frame: nothing went out, what was owed stays
  const sc = await scene('own-error'), G = guardOf(sc), R = wakeRig(sc, G, { live: true, Sh }); await ARMED(R, sc);
  R.hook.claim = () => { throw new Error('a made-up fault'); }; let threw = null; try { await R.view.handOver(sc.sid, { pressed: PRESS }); } catch (e) { threw = e.message; } const then = R.posts.length;
  await sc.heal(); await G.look(); if (Sh === SH) await R.goes(); else await R.run(600e3);
  if (Sh === SH) ok(threw === 'a made-up fault' && then === 0 && R.posts.length === 1 && R.kept() === 0, '§4 a press that throws before its frame takes nothing off: the lift asks what was owed, one post', { threw, then, posts: R.posts.length, asked: R.asked });
  else ok(threw === 'a made-up fault' && R.posts.length === 0 && R.kept() === 1, '§4 RED: taken for one that may have landed, the notice waits for good', { threw, posts: R.posts.length, kept: R.kept() });
}
const RUNS_BESIDE = M.load('src/server/stash-handover.js', runsBeside, 'runs-beside');
for (const Sh of [SH, RUNS_BESIDE]) { // the lift's run waits the floor out behind a message of a moment ago; it finds a press on its way, and that one is refused
  const sc = await scene('own-error'), G = guardOf(sc), R = wakeRig(sc, G, { live: true, Sh }); await ARMED(R, sc); await sc.heal();
  const d = await R.deliver.deliverToConversation(R.cid, 'a made-up message', { kind: 'peer', spendReason: 'peer-message', fromName: 'Made Up' }); await G.look(); await R.run(1); const floor = R.posts.length;
  R.hook.gate = HELD_BY('hour-cap'); R.hook.once = true; R.hook.onItsWay = async () => { await R.run(61e3); }; const r = await R.view.handOver(sc.sid, { pressed: PRESS });
  if (Sh === SH) { await R.goes(2); ok(d.ok === true && floor === 1 && r.ok === false && r.why === 'hour-cap' && R.asked.join() === 'payer-unknown,allowed,hour-cap,allowed' && R.posts.length === 2 && R.kept() === 0, '§4 a lift\'s run that finds a press on its way waits for that one\'s end, and goes when it was not made: one post', { d, floor, r, asked: R.asked, posts: R.posts.length }); }
  else { await R.run(1); await sleep(100); ok(floor === 1 && r.ok === false && R.posts.length === 1 && R.kept() === 1, '§4 RED: run beside it, nobody asks at its end', { floor, asked: R.asked, posts: R.posts.length }); }
}
const twiceOut = M.load('src/server/stash-handover.js', anchored(shText, '    if (owed && armedHeld.get(cid) !== owed) return;\n', '', 'a run that does not ask whether it is still owed'), 'twice-out');
for (const Sh of [SH, twiceOut]) { // a message of a moment ago: the lift's run waits the floor out, and in that time a person presses and the frame may have landed
  const sc = await scene('own-error'), G = guardOf(sc), R = wakeRig(sc, G, { live: true, Sh }); await ARMED(R, sc); await sc.heal();
  const d = await R.deliver.deliverToConversation(R.cid, 'a made-up message', { kind: 'peer', spendReason: 'peer-message', fromName: 'Made Up' }); await G.look(); await R.run(1); const floor = R.posts.length;
  R.hook.post = { ok: false, reason: 'timeout', phase: 'write', transient: true }; const r = await R.view.handOver(sc.sid, { pressed: PRESS }), wrote = R.posts.length; await R.run(600e3);
  if (Sh === SH) ok(d.ok === true && floor === 1 && r.code === 'unreachable' && wrote === 2 && R.posts.length === 2 && R.kept() === 1, '§4 while the lift\'s run waits the floor out a press writes the notice and hears nothing back: the run posts nothing', { d, floor, r, wrote, posts: R.posts.length });
  else ok(floor === 1 && wrote === 2 && await until(() => R.posts.length === 3), '§4 RED: a run that does not ask whether it is still owed posts the same notice again', { floor, wrote, posts: R.posts.length });
}
const chainDeaf = M.load('src/server/stash-handover.js', anchored(shText, "        if (unanswered && jobsText && jm && typeof jm.noteUnanswered === 'function') jm.noteUnanswered(cid, jobs);\n", '', 'a press that may have landed, its notices not told so'), 'chain-deaf');
for (const Sh of [SH, chainDeaf]) { // …and on the wake's own road, whose chain waits the floor out by itself
  const [how, begin] = ROADS['the wake of a conversation that runs again'], sc = await scene('own-error'), G = guardOf(sc), R = wakeRig(sc, G, { ...how, Sh }); await begin(R, sc); await sc.heal();
  const d = await R.deliver.deliverToConversation(R.cid, 'a made-up message', { kind: 'peer', spendReason: 'peer-message', fromName: 'Made Up' }); await G.look(); await R.run(6000); const floor = R.posts.length;
  R.hook.post = { ok: false, reason: 'timeout', phase: 'write', transient: true }; const r = await R.view.handOver(sc.sid, { pressed: PRESS }), wrote = R.posts.length; await R.run(600e3);
  if (Sh === SH) ok(d.ok === true && floor === 1 && r.code === 'unreachable' && wrote === 2 && R.posts.length === 2 && R.kept() === 1, '§4 the wake\'s chain too: a press that may have landed ends it, the notice waits for the next turn', { d, floor, r, wrote, posts: R.posts.length, kept: R.kept() });
  else ok(floor === 1 && wrote === 2 && await until(() => R.posts.length === 3), '§4 RED: a chain that is not told posts the same notice again', { floor, wrote, posts: R.posts.length });
}
const armsAnew = M.load('src/server/stash-handover.js', anchored(shText, "if (deferred && s._isStreaming) { if (owed) waits(); else if (typeof d.armStashHandover === 'function')", "if (deferred && s._isStreaming) { if (typeof d.armStashHandover === 'function')", 'at a running turn the plain arm, whatever waits at its end'), 'arms-anew');
for (const [Sh, took] of [[SH, false], [SH, true], [armsAnew, true]]) { // a turn runs when the lift is asked: its end asks again, by the same rule
  const sc = await scene('own-error'), G = guardOf(sc), R = wakeRig(sc, G, { live: true, Sh }); await ARMED(R, sc);
  sc.s._isStreaming = true; await sc.heal(); await G.look(); await R.run(1); const during = R.posts.length;
  if (took) { R.deliver.drainStash(R.cid); await sleep(5); R.keep('a line for its next turn'); }
  sc.s._isStreaming = false; await R.deliver.noteTurnEnd(sc.s); if (!took) await R.goes(); else await R.run(600e3);
  if (!took) ok(during === 0 && R.posts.length === 1 && R.kept() === 0, '§4 a lift asked while a turn runs: at that turn\'s end the notice goes, once', { during, posts: R.posts.length });
  else if (Sh === SH) ok(during === 0 && R.posts.length === 0 && R.kept() === 1, '§4 …and where that turn carried it, its end starts nothing for a line that came since', { during, posts: R.posts.length, logs: R.logs.slice(-2) });
  else ok(await until(() => R.posts.length === 1), '§4 RED: armed anew without that rule, the line that came since starts a turn', { posts: R.posts.length });
}
const dlText = read('src/server/conversation-deliver.js'), stillHeld = M.load('src/server/conversation-deliver.js', anchored(dlText, "if (why === 'turn-end') { const used = ", "if (false) { const used = ", 'a held wake whose words a person\'s turn carried'), 'still-held');
for (const Dl of [DELIVER, stillHeld]) { // the wake resumed it, its words were held, and the person types there: that turn carried them
  const sc = await scene('default'), G = guardOf(sc), R = wakeRig(sc, G, { Dl }); R.hook.onReopen = async () => { disk.bad.set(sc.dflt, 'EIO'); await tick(); };
  R.result(); await R.run(10); const held = [R.reopens.length, R.posts.length, R.owed()].join(), took = R.deliver.drainStash(R.cid).length; await sleep(5); R.keep('a line for its next turn');
  await R.deliver.noteTurnEnd(sc.sessions.get('w-' + R.cid)); await R.run(1); const owed = R.owed(); await sc.heal(); await G.look(); await R.run(600e3);
  if (Dl === DELIVER) ok(held === '1,0,1' && took === 1 && owed === 1 && R.owed() === 0 && R.posts.length === 0 && R.kept() === 1 && words(G.charged()) === '{}', '§4 a wake held after its resume, and the person\'s own turn there carried its words: the lift ends it and starts no other', { held, took, owed, posts: R.posts.length, kept: R.kept(), charged: G.charged(), logs: R.logs.slice(-4) });
  else ok(held === '1,0,1' && owed === 1 && await until(() => R.posts.length === 1), '§4 RED: a copy that passes over it at the turn\'s end starts a turn at the lift for what came since', { held, owed, posts: R.posts.length, logs: R.logs.slice(-4) });
}
const byFollow = askedCopy(M.load('src/server/spend-guard.js', anchored(guardText, '    if (p && p.sid) waitsNoMore(p.poolId, place);\n', '    if (p && p.of) waitsNoMore(p.of, place);\n', 'only one that followed from its first refusal'), 'by-follow'));
for (const G0 of [GUARD, byFollow]) { // refused for its own link first; then that link is gone and it follows the default, which does not read; then it is given one again
  const sc = await scene('own-error'), G = guardOf(sc, { G: G0 }), ask = () => G.g.authorize({ reason: 'job-notification', session: sc.s, hold: false });
  ask(); disk.bad.delete(sc.own); fs.unlinkSync(sc.own); disk.bad.set(sc.dflt, 'EIO'); await tick(); ask(); const two = G.open(); sc.am.ensureSessionPoolLink(sc.P, sc.sid, sc.id.B, { why: 'pin' }); await tick(); await G.look();
  if (G0 === GUARD) ok(two === 2 && G.open() === 0 && G.looks().length === 0, '§4 refused for its own link and then for the default\'s, and given a link of its own that reads: neither item stands with nobody waiting', { two, open: G.open(), looks: G.looks().length });
  else ok(two === 2 && G.open() === 1, '§4 RED: a guard that forgets whom it followed later keeps the pool\'s item open', { two, open: G.open() });
  await sc.heal();
}
const byOldId = M.load(ENG, withExports(anchored(engText, "  if (again) return again[1]._accountId ? payerAnswers(again[1]._accountId, again[0]) : true;\n", '', 'a conversation resumed, looked for under the id it had')), 'by-old-id');
for (const E of [engNow, byOldId]) { // THE PICK'S OWN ROAD for one that follows the default: the page says «at its next restart»; ended and resumed, it runs under another id, with its link there
  const sc = await scene('default-error', { E }); sc.am.updatePool(sc.P, { hot: true }); const G = guardOf(sc), R = wakeRig(sc, G, { live: true }); await ARMED(R, sc);
  const pick = quietly(() => sc.eng.setConversationPin(sc.sid, sc.id.B, { by: 'user', quiet: true })), linked = fs.existsSync(sc.own); await tick(); await G.look(); await R.run(60e3); const before = R.asked.length;
  sc.sessions.delete(sc.sid); const now = `${sc.sid}-resumed`; sc.am.ensureSessionPoolLink(sc.P, now, sc.id.B, { why: 'spawn' }); sc.sessions.set(now, { ...sc.s, _webuiId: now }); await tick(); await G.look();
  if (E === engNow) { await R.goes(); ok(pick.ok === true && pick.placed !== true && pick.code === 'no_own_link' && linked === false && before === 1 && R.posts.length === 1 && R.kept() === 0 && G.open() === 0 && words(G.charged()) === words({ B: 1 }), '§4 the pick of one that follows the default takes effect when it is ended and resumed, as its answer says: what waited goes then, on the account picked, though the default still does not read', { pick, linked, before, posts: R.posts.length, open: G.open(), charged: G.charged() }); }
  else { await R.run(600e3); ok(R.posts.length === 0 && R.kept() === 1 && G.open() === 1, '§4 RED: looked for under the id it had, it waits for the default', { posts: R.posts.length, open: G.open() }); }
  await sc.heal();
}
const byOldName = askedCopy(M.load('src/server/spend-guard.js', anchored(guardText, 'namedAs(p.cid, p.cidAt).id', 'p.cid', 'a conversation that goes on under another id, looked for by its earlier one'), 'by-old-name'));
for (const G0 of [GUARD, byOldName]) { // …and its conversation goes on under another id there (row B-8893): what is owed to it, and the watch of its link, follow it
  const sc = await scene('default-error'); sc.am.updatePool(sc.P, { hot: true }); const G = guardOf(sc, { G: G0 }), R = wakeRig(sc, G, { live: true }), NEW = 'cccccccc-0000-4000-8000-000000000001'; await ARMED(R, sc);
  quietly(() => sc.eng.setConversationPin(sc.sid, sc.id.B, { by: 'user', quiet: true })); sc.sessions.delete(sc.sid); const now = `${sc.sid}-resumed`, s = { ...sc.s, _webuiId: now }; sc.am.ensureSessionPoolLink(sc.P, now, sc.id.B, { why: 'spawn' }); sc.sessions.set(now, s); R.goesOnAs(NEW, s); await tick(); await G.look();
  if (G0 === GUARD) { await R.goes(); ok(R.posts.map((p) => p.cid).join() === NEW && G.open() === 0 && words(G.charged()) === words({ B: 1 }), '§4 …resumed under another id: its own link there answers for it, and what waited goes to the id it has now, counted on the account picked', { to: R.posts.map((p) => p.cid), open: G.open(), charged: G.charged(), logs: R.logs.slice(-4) }); }
  else { await R.run(600e3); ok(R.posts.length === 0 && G.open() === 1, '§4 RED: looked for by the id it had, nobody is found, and it waits for the default', { posts: R.posts.length, open: G.open() }); }
  HOLD.setNames(null); await sc.heal();
}
const waitsOn = askedCopy(M.load('src/server/spend-guard.js', anchored(guardText, '    if (u.sid) waitsNoMore(u.poolId, u.place);   // refused for its OWN link now: it follows the pool\'s default no more\n', '', 'a follower with a link of its own still counted'), 'waits-on'));
for (const G0 of [GUARD, waitsOn]) { // the one that followed the default is given a link of its own, and that one does not read either
  const sc = await scene('default-error'), G = guardOf(sc, { G: G0 }), ask = () => G.g.authorize({ reason: 'job-notification', session: sc.s, hold: false }), keys = () => G.todos.open().map((i) => String(i.itemKey).slice(GUARD.PAYER_ITEM.length)).join();
  ask(); const first = keys(); sc.am.ensureSessionPoolLink(sc.P, sc.sid, sc.id.B, { why: 'pin' }); disk.bad.set(sc.own, 'EIO'); await tick(); ask(); const second = keys(), stood = G.open();
  disk.bad.delete(sc.own); await tick(); await G.look();
  if (G0 === GUARD) ok(first === sc.P && second === `${sc.P}/${sc.sid}` && G.open() === 0 && G.looks().length === 0, '§4 a follower of the default given a link of its own that does not read: the pool\'s item closes, its own opens; its own link reads: nothing is left open or looked at, though the default still does not read', { first, second, open: keys(), looks: G.looks().length });
  else ok(first === sc.P && stood === 2, '§4 RED: a guard that still counts it among the default\'s followers keeps the pool\'s item open beside its own, with nobody waiting for it', { first, second, stood });
  await sc.heal();
}
const markAgain = askedCopy(M.load('src/server/spend-guard.js', anchored(guardText, 'if (m && !payerHeld.has(m[1])) {', 'if (m) {', 'a place watched already, marked anew'), 'mark-again'));
for (const G0 of [GUARD, markAgain]) { // the record reads again and names a place this process already watches: who waits for it is known
  const sc = await scene('default-error'), G1 = guardOf(sc); G1.g.authorize({ reason: 'job-notification', session: sc.s, hold: false }); G1.g.flush(); const text = fs.readFileSync(path.join(G1.dataDir, 'spend-budget.json'), 'utf8');
  const G = guardOf(sc, { G: G0, more: { readLedgerSync: () => '{ torn', readLedgerAsync: async () => text } }); G.g.authorize({ reason: 'job-notification', session: sc.s, hold: false }); const held = G.open(), again = await G.g.recheckLedger();
  sc.am.ensureSessionPoolLink(sc.P, sc.sid, sc.id.B, { why: 'pin' }); await tick(); await G.look();
  if (G0 === GUARD) ok(held === 1 && again === true && G.open() === 0 && G.looks().length === 0, '§4 …and a place this process already watches is not marked anew by the record it reads again: its one follower\'s pick closes the item', { held, again, open: G.open(), looks: G.looks().length });
  else ok(held === 1 && again === true && G.open() === 1, '§4 RED: marked anew, it waits for the default with nobody waiting', { held, again, open: G.open() });
  await sc.heal();
}

diskBack();
report();
