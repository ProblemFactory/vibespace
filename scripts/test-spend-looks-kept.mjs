#!/usr/bin/env node
// test-spend-looks-kept — B-54e3 c3a (主开发 r16118 (A), M4 and M5), lane hub-loop-stalls: WHAT IS KEPT FOR ITS TURN ON AN ACCOUNT, and what becomes of it at the lift.
// §⑥ of test-spend-looks, over the one world of the three suites of the look (scripts/lib/looks-world.mjs):
//   a parked message tried again (its first yes no longer the newest; the minute of the turn that goes; the account it would bill behind the disk's wait; one whose session left this hub);
//   words that waited longer than a delivery waits: owed to the lift, handed over once; those that may wake nobody; a conversation that is being started anew at that moment
// Every account, sign-in, link and reading is made up; the guard's timers are in the leg's hand.
import { anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47): the suite runs on a temp home of its own
import { checker } from './lib/check.mjs';
import { read, sleep, until, GUARD, wakeRig, diskBack } from './lib/payer-world.mjs';   // the world of the who-pays suites
import { talks, MU, guardWith, later, now } from './lib/looks-world.mjs';   // …and the ONE world of the suites of the look
const { ok, report } = checker();
const asks = async (t, c) => { let v = null; await until(() => (v = t.yes(c)) !== 'ledger-unwritten'); return v; };   // the hour is moved by hand here: a count still on its way to the disk looks late

console.log('⑥ what is kept for its turn: a parked message tried again, words that wait for the lift');
{ // a parked message tried again: its first try's yes is no longer the newest on that account
  const DL = 'src/server/conversation-deliver.js', parked = async (Dl) => {
    const t = await talks(2), [a, b] = t.all, R = wakeRig(a, t.H, { live: true, ...(Dl ? { Dl } : {}) }), o = {}; R.hook.post = { ok: false, reason: 'timeout', phase: 'connect', transient: true, elapsedMs: 5003 };
    const r = await R.deliver.deliverToConversation(R.cid, 'a made-up wake', { kind: 'notification', spendReason: 'job-notification', fromName: 'Tester', retry: { producer: 'test', meta: {} } }); o.first = `${!!(r && r.parked)} ${R.posts.length}`;
    later(61e3); await t.again(); o.b = await asks(t, b); await R.run(31e3); o.held = `${R.posts.length} ${t.H.says.at(-1)}`; await t.spoke(b); await t.again(); for (let i = 0; i < 40 && R.posts.length < 2; i++) { await R.run(50); await sleep(2); } now(); t.h.off(); return { ...o, posts: R.posts.length, paid: t.paid() };
  };
  const g = await parked(), x = await parked(MU.load(DL, anchored(read(DL), "if (typeof spendStands === 'function' && !spendStands(", "if (false && !spendStands(", 'an old yes used'), 'delivery-old-yes'));
  ok(g.first === 'true 1' && g.b === 'goes' && g.held === '1 picture-next' && g.posts === 2 && g.paid === 'B 2', 'a message whose first try did not get through is tried again half a minute later: meanwhile another turn went on that account, so its yes is given back, and it goes behind that turn', g);
  ok(x.held.startsWith('2 '), 'RED (the yes of its first try used again): it goes beside the other turn', x);
}
{ // …and where nobody went meanwhile its yes stands: the minute of whoever waits behind it is the minute of the turn that goes; and who pays is asked once more behind the disk's wait
  const DL = 'src/server/conversation-deliver.js', MISS = { ok: false, reason: 'timeout', phase: 'connect', transient: true, elapsedMs: 5003 }, SEND = { kind: 'notification', spendReason: 'job-notification', fromName: 'Tester', retry: { producer: 'test', meta: {} } };
  const again = async (G) => {
    const t = await talks(2, { G }), [a, b] = t.all, R = wakeRig(a, t.H, { live: true }), o = {}; R.hook.post = MISS; await R.deliver.deliverToConversation(R.cid, 'a made-up wake', SEND); const n = t.H.says.length;
    later(31e3); await R.run(31e3); o.second = `${R.posts.length} ${t.H.says.length - n}`; later(31e3); await t.again(); o.b = await asks(t, b); later(30e3); await t.again(); o.then = await asks(t, b); now(); t.h.off(); return o;
  };
  const g = await again(GUARD), x = await again(guardWith('      if (stands && !y.spoke) y.mark = AGE.stamp();\n', '', 'the minute of the first try'));
  ok(g.second === '2 0' && g.b === 'picture-next' && g.then === 'goes', 'a message whose first try did not get through goes on that yes half a minute later: whoever waits behind it waits a minute from the turn that went', g);
  ok(x.second === '2 0' && x.b === 'goes', 'RED (a minute from the first try): the next one goes half a minute behind it, before it said a word', x);
  const moved = async (Dl) => {   // the pool moves it to A while its claim is written
    const t = await talks(1), [a] = t.all, R = wakeRig(a, t.H, { live: true, ...(Dl ? { Dl } : {}) }), o = {}, own = t.H.g.yesStands; let to = null; R.hook.post = MISS; await R.deliver.deliverToConversation(R.cid, 'a made-up wake', SEND);
    t.H.g.yesStands = (q) => { const v = own(q); if (v && !to) { to = a.id.A; a.am._landLink(a.P, a.sid, { to }, a.am.linkReadBegins()); } return v; };
    await R.run(31e3); for (let i = 0; i < 20 && R.posts.length < 2; i++) { await R.run(50); await sleep(2); } t.h.off(); return { ...o, posts: R.posts.length, paid: t.paid() };
  };
  const m = await moved(), mx = await moved(MU.load(DL, anchored(read(DL), "const moved = !!to && !!(charged && charged.hold)", "const moved = false && !!(charged && charged.hold)", 'nobody asks who pays now'), 'moved-in-the-wait'));
  ok(m.posts === 2 && m.paid === 'A 1', 'the pool moves the conversation while the claim is written: the yes is given back and the account it would bill now is asked, and pays', m);
  ok(mx.posts === 2 && mx.paid === 'B 1', 'RED (posted on the yes it had): the turn runs on one account and is counted to the other', mx);
  const later2 = async (G, meanwhile) => {   // what becomes of it between its first try and its second
    const t = await talks(1, { G }), [a] = t.all, R = wakeRig(a, t.H, { live: true }); R.hook.post = MISS; await R.deliver.deliverToConversation(R.cid, 'a made-up wake', SEND); meanwhile(a);
    await t.again(); await R.run(31e3); for (let i = 0; i < 20 && R.posts.length < 2; i++) { await R.run(50); await sleep(2); } t.h.off(); return { posts: R.posts.length, paid: t.paid() };
  };
  const left = (a) => a.sessions.delete(a.sid), s1 = await later2(GUARD, left), sx = await later2(guardWith('    if (fresh && !session) return true;\n', '', 'no session is another account'), left);
  ok(s1.posts === 2 && s1.paid === 'B 1', 'its session left this hub meanwhile and its inbox still answers: nobody can say more of who pays than the yes it had, and that account is counted', s1);
  ok(sx.posts === 2 && !/^B /.test(sx.paid), 'RED (no session read as a move): the turn goes and that account never hears of it', sx);
  const unkept = (a) => a.quiet.set('link', (r) => ({ key: r && r.key, unknown: 'not-kept' })), k = await later2(GUARD, unkept), kx = await later2(guardWith('r.f.key === key : fresh;', 'r.f.key === key : false;', 'a question nobody keeps is a move'), unkept);
  ok(k.posts === 2 && k.paid === 'B 1', 'a question nobody keeps was answered by the disk: its yes stands behind the claim, and it goes', k);
  ok(kx.posts === 1, 'RED (read as a move): given back and asked anew at every try, it never goes', kx);
}
{ // the turn before it says nothing for longer than a delivery waits: its words go to the list, and are handed over once at the lift
  const SHR = 'src/server/stash-handover.js', DL = 'src/server/conversation-deliver.js', kept = async ({ Sh = null, Dl = null, mine = true, owes = false, quiet = false, away = null, starts = false } = {}) => {   // `quiet`: words that may wake nobody; `away`: no session of it stands at the lift, for so long (`starts`: one stands, and takes nothing yet)
    const t = await talks(2), [a, b] = t.all, R = wakeRig(a, t.H, { live: true, ...(Sh ? { Sh } : {}), ...(Dl ? { Dl } : {}) }), was = GUARD.LEDGER_WAIT_MS, o = {}; t.yes(b); R.keep('an older notice, for its next turn');
    GUARD.LEDGER_WAIT_MS = 25; try { const r = await R.deliver.deliverToConversation(R.cid, 'a made-up wake', { kind: 'notification', spendReason: 'job-notification', fromName: 'Tester', ...(owes ? { atLanding: false, owesLift: true } : {}), ...(quiet ? { noWake: true } : {}) }); o.held = `${r.why} ${R.posts.length}`; if (!r.ok) R.keep('a made-up wake'); } finally { GUARD.LEDGER_WAIT_MS = was; }
    o.waits = R.kept(); if (!mine) R.deliver.drainStash(R.cid, new Set(R.deliver.stashEntries(R.cid).filter((e) => /made-up/.test(e.text))));   // a prompt took it
    if (away) { if (starts) R.up.delete(R.cid); else a.sessions.delete(a.sid); } await t.spoke(b); await t.again(); if (away) { await t.H.next(); await R.run(away); o.away = R.posts.length; if (starts) R.up.add(R.cid); else a.sessions.set(a.sid, a.s); await R.run(31e3); }
    for (let i = 0; i < (quiet ? 10 : 40) && !R.posts.length; i++) { await R.run(50); await sleep(2); } await R.run(50); t.h.off();
    const x = String((R.posts[0] || {}).text || ''); return { ...o, posts: R.posts.length, words: /delivers the 2 notice\(s\) that waited until a turn could be started here/.test(x) && /an older notice/.test(x) && /a made-up wake/.test(x), left: R.kept(), paid: t.paid() };
  };
  const g = await kept(), c = await kept({ owes: true }), n = await kept({ mine: false }), SHT = read(SHR);
  const x = await kept({ Sh: MU.load(SHR, anchored(SHT, "if (d0 && typeof d0.onLiftOwed === 'function') d0.onLiftOwed(liftOwed);", '', 'words owed to no lift'), 'words-no-lift') }), y = await kept({ mine: false, Sh: MU.load(SHR, anchored(SHT, '|| !!(q.sids && e && q.sids.has(e.sid))', '|| true', 'any notice a reason'), 'any-notice-a-reason') });
  ok([g, c].every((r) => r.held === 'picture-next 0' && r.waits === 2 && r.posts === 1 && r.words && r.left === 0 && r.paid === 'B 2'), 'past its wait the message is kept with what waits for that conversation; when the turn before it has said its word all of it is handed over in one message, by itself, and says why; a connection\'s, which waited before it was sent, the same', { g, c });
  ok(n.waits === 2 && n.posts === 0 && n.left === 1 && n.paid === 'B 1', '…a prompt took it meanwhile: the older notice, which waits for a prompt, starts no turn', n);
  ok(x.posts === 0 && x.left === 2, 'RED (owed to no lift): an idle conversation hears nothing until somebody types there', x);
  ok(y.posts === 1, 'RED (any notice is a reason): a turn is billed for one that waits for a prompt', y);
  const q = await kept({ quiet: true }), qx = await kept({ quiet: true, Dl: MU.load(DL, anchored(read(DL), '!opts.parksPicture && opts.noWake !== true && (owesLift', '!opts.parksPicture && (owesLift', 'a receipt that wakes'), 'no-wake-wakes') });
  ok(q.held === 'picture-next 0' && q.waits === 2 && q.posts === 0 && q.left === 2 && q.paid === 'B 1', 'words that may wake nobody (a receipt for its next turn) wait for a prompt when they meet that wait: no lift starts a turn for them', q);
  ok(qx.posts === 1 && qx.paid === 'B 2', 'RED (owed to the lift like the others): the receipt starts a billed turn in an idle conversation', qx);
  const v = await kept({ away: 20 }), vx = await kept({ away: 20, Sh: MU.load(SHR, anchored(SHT, 'if (d && !closed && owed && owed.sids &&', 'if (false && owed && owed.sids &&', 'no session, no words'), 'away-at-the-lift') }), vz = await kept({ away: 61e3 });
  ok(v.away === 0 && v.posts === 1 && v.left === 0 && v.paid === 'B 2', 'no session of it stands at the lift (it is being started anew): looked at again half a minute later, and handed over once', v);
  ok(vx.posts === 0 && vx.left === 2, 'RED (left at once to its next turn): an idle conversation hears nothing', vx);
  ok(vz.away === 0 && vz.posts === 0 && vz.left === 2, '…one that stands nowhere for a minute has ended: its words go with its next turn', vz);
  const u = await kept({ away: 20, starts: true }), ux = await kept({ away: 20, starts: true, Sh: MU.load(SHR, anchored(SHT, "(!s || (typeof d.peerReachable === 'function' && !d.peerReachable(cid)))", '!s', 'it stands, so it hears'), 'starts-at-the-lift') });
  ok(u.away === 0 && u.posts === 1 && u.left === 0 && u.paid === 'B 2', '…and one that stands already but takes nothing yet: the same', u);
  ok(ux.posts === 0 && ux.left === 2, 'RED (it stands, so it hears): tried once at a closed door, and left to its next turn', ux);
}
diskBack();
report();
