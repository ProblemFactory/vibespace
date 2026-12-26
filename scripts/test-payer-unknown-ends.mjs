#!/usr/bin/env node
// test-payer-unknown-ends — row B-b189 (主开发 r16942 / r16946), lane hub-loop-stalls: HOW WHAT A LINK HELD COMES TO ITS END, each end by the
// fact, and by a copy without its line where one line makes it so (two lifts, the ends of §2 and the words of §4 have none). §1 the hand-over nobody pressed: a press that goes past a notice, one the agent hands back, one that
// throws behind its frame, a turn whose own prompt arms one too, two lifts at once. §2 the conversation ended, resumed off the pool, or the hub
// started again. §3 who follows a default and runs no more; a wake whose start came late. §4 the words a person and an agent read of it.
// Over the one world of test-payer-unknown and its -lift (scripts/lib/payer-world.mjs): every account, token and folder is made up.
import { anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47): the suite runs on a temp home of its own
import { checker } from './lib/check.mjs';
import { askedCopy } from './lib/ledger-asked.mjs';   // B-574d (r16329): a red copy's guard was asked once already too
import { REPO, read, sleep, tick, until, HOLD, GUARD, SA, DWO, SH, PRESS, M, ENG, withExports, engNow, disk, quietly, scene, guardOf, wakeRig, words, diskBack } from './lib/payer-world.mjs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const shText = read('src/server/stash-handover.js'), engText = read(ENG), guardText = read('src/server/spend-guard.js');
const shCopy = (from, to, why, tag) => M.load('src/server/stash-handover.js', anchored(shText, from, to, why), tag);
const ARMED = async (R, sc, ...more) => { for (const x of ['a kept notice', ...more]) R.keep(x); const armed = R.deliver.armStashHandover(R.cid, 'inline-cap'); await R.deliver.noteTurnEnd(sc.s); await R.run(1); return armed; };   // the hand-over armed for a turn's end, refused by the link
const HELD_BY = (why) => ({ ok: false, why, detail: 'made up', retryAfter: 0, identity: null, counts: { hour: 0, day: 0, instanceDay: 0 }, limits: {} });   // a verdict of another reason of the gate
const entryOf = (R, text) => R.deliver.stashEntries(R.cid).filter((e) => e.text === text);
const lift = async (places) => { GUARD.noteGateFree(['payer-unknown'], Date.now(), places); await tick(); };

console.log('§1 THE HAND-OVER NOBODY PRESSED: what is left of its debt when another one ends');
const notBack = shCopy(', left = ends ? passed.filter((e) => owes(q, e)) : [];\n    if (left.length) comeBack(cid, left);\n', ';\n', 'what it passed by, forgotten with the debt', 'not-back');
for (const Sh of [SH, notBack]) { // the gate held two notices; an answer of the conversation's own takes one; a press posts the other; nobody confirms that answer
  const sc = await scene('own-error'), G = guardOf(sc), R = wakeRig(sc, G, { live: true, Sh }); await ARMED(R, sc, 'another kept notice');
  const lost = R.deliver.claimStash(R.cid, entryOf(R, 'a kept notice'), 'carry'); await sc.heal();
  const r = await R.view.handOver(sc.sid, { pressed: PRESS }), first = R.posts.map((p) => p.text).join(); await G.look(); await R.run(60e3); const held = R.posts.length;
  lost(); await R.run(30e3); if (Sh === SH) await R.goes(2); await R.run(600e3);
  const pressed = r.ok === true && /another kept notice/.test(first) && !/a kept notice/.test(first) && held === 1;
  if (Sh === SH) ok(pressed && R.posts.length === 2 && /a kept notice/.test(R.posts[1].text) && !/another kept notice/.test(R.posts[1].text) && R.kept() === 0, '§1 a press that goes past a notice an answer holds: that answer lost, the notice the gate had held goes by itself, once', { r, held, posts: R.posts.length, kept: R.kept(), logs: R.logs.slice(-4) });
  else ok(pressed && R.posts.length === 1 && R.kept() === 1, '§1 RED: a copy that ends the whole debt with the press leaves that notice waiting for somebody to type', { r, held, posts: R.posts.length, kept: R.kept() });
}
const backForAll = shCopy('passed.filter((e) => owes(q, e))', 'passed.slice()', 'what came since, come back for too', 'back-for-all');
for (const Sh of [SH, backForAll]) { // …and only what the gate had held: a line that came since, in that answer, is no turn's reason
  const sc = await scene('own-error'), G = guardOf(sc), R = wakeRig(sc, G, { live: true, Sh }); await ARMED(R, sc); await sleep(5); R.keep('a line for its next turn');
  const lost = R.deliver.claimStash(R.cid, entryOf(R, 'a line for its next turn'), 'carry'); await sc.heal();
  const r = await R.view.handOver(sc.sid, { pressed: PRESS }); await G.look(); await R.run(60e3); lost(); await R.run(600e3);
  if (Sh === SH) ok(r.ok === true && R.posts.length === 1 && R.kept() === 1, '§1 …and a line that came after the refusal, held by that answer, starts no turn when it is lost', { r, posts: R.posts.length, kept: R.kept() });
  else ok(r.ok === true && await until(() => R.posts.length === 2), '§1 RED: a copy that comes back for whatever the press passed by starts a turn for it', { r, posts: R.posts.length });
}
const OWED_NO_MORE = '(r.ok || r.cameBack || r.unanswered === true || r.threw)';
const backForgotten = shCopy(OWED_NO_MORE, '(r.ok || r.unanswered === true || r.threw)', 'a frame the agent handed back, its debt kept', 'back-forgotten');
for (const Sh of [SH, backForgotten]) { // the agent read a pressed frame and handed it back: the lift does not post it at the agent again
  const sc = await scene('own-error'), G = guardOf(sc), R = wakeRig(sc, G, { live: true, Sh }); await ARMED(R, sc); await sc.heal(); let back = 0;
  // the wrapper's «not taken», inside the wait for the record of delivery: asked between two steps of the hand-over itself, before anything of the disk can answer
  R.hook.onItsWay = () => { const go = (n) => { back = R.view.restoreHandedOver(R.cid, R.posts[0].text, { kind: null }); if (!back && n > 0) queueMicrotask(() => go(n - 1)); }; queueMicrotask(() => go(300)); };
  const r = await R.view.handOver(sc.sid, { pressed: PRESS }), wrote = R.posts.length; await G.look(); await R.run(600e3);
  if (Sh === SH) ok(back === 1 && r.ok === false && r.cameBack === true && wrote === 1 && R.posts.length === 1 && R.kept() === 1, '§1 a pressed frame the agent hands back while a hand-over is owed: the lift posts nothing at it again, the notice waits for its next turn', { back, r, wrote, posts: R.posts.length, kept: R.kept() });
  else ok(back === 1 && wrote === 1 && await until(() => R.posts.length === 2), '§1 RED: a copy that keeps it owed posts what the agent just handed back', { back, wrote, posts: R.posts.length });
}
const threwForgotten = shCopy(OWED_NO_MORE, '(r.ok || r.cameBack || r.unanswered === true)', 'a hand-over that threw behind its frame, its debt kept', 'threw-forgotten');
for (const Sh of [SH, threwForgotten]) { // the frame is out and the hand-over throws as it takes out what went: it was read, so it is not posted again
  const sc = await scene('own-error'), G = guardOf(sc), R = wakeRig(sc, G, { live: true, Sh }); await ARMED(R, sc); await sc.heal();
  R.hook.drain = () => { throw new Error('a made-up fault'); }; let threw = null; try { await R.view.handOver(sc.sid, { pressed: PRESS }); } catch (e) { threw = e.message; } const wrote = R.posts.length;
  await G.look(); await R.run(600e3);
  if (Sh === SH) ok(threw === 'a made-up fault' && wrote === 1 && R.posts.length === 1, '§1 a press that throws behind its frame may have been read: the lift posts nothing again', { threw, wrote, posts: R.posts.length });
  else ok(threw === 'a made-up fault' && wrote === 1 && await until(() => R.posts.length === 2), '§1 RED: a copy that keeps it owed posts the same notice a second time', { threw, wrote, posts: R.posts.length });
}
const onlyMade = shCopy(', left = ends ?', ', left = r && r.ok ?', 'come back for only where the press was made', 'only-made');
for (const Sh of [SH, onlyMade]) { // that press was written and never answered: what it carried may have been read, what it passed by was in no frame
  const sc = await scene('own-error'), G = guardOf(sc), R = wakeRig(sc, G, { live: true, Sh }); await ARMED(R, sc, 'another kept notice');
  const lost = R.deliver.claimStash(R.cid, entryOf(R, 'a kept notice'), 'carry'); await sc.heal();
  R.hook.post = { ok: false, reason: 'timeout', phase: 'write', transient: true }; const r = await R.view.handOver(sc.sid, { pressed: PRESS }), first = R.posts.map((p) => p.text).join();
  await G.look(); await R.run(60e3); const held = R.posts.length; lost(); await R.run(600e3);   // the looks' steps grow: 30 s, then a minute, two
  const pressed = r.ok === false && /another kept notice/.test(first) && !/a kept notice/.test(first) && held === 1;
  if (Sh === SH) { await until(() => R.posts.length === 2); await R.run(600e3); ok(pressed && R.posts.length === 2 && /a kept notice/.test(R.posts[1].text), '§1 …and where that press was written and never answered, the notice it went past goes by itself too, once', { r, held, posts: R.posts.length }); }
  else { await sleep(60); await R.run(600e3); ok(pressed && R.posts.length === 1, '§1 RED: a copy that comes back only where the press was made leaves it waiting', { r, held, posts: R.posts.length }); }
}
const bothAtEnd = shCopy('if (a && o && o.due && !onItsWay(cid)) armedHeld.delete(cid); ', '', 'the owed one left beside the prompt\'s own', 'both-at-end');
for (const Sh of [SH, bothAtEnd]) { // the lift is said while a turn runs, and that turn's own prompt could not carry the notices either: its end asks ONCE
  const sc = await scene('own-error'), G = guardOf(sc), R = wakeRig(sc, G, { live: true, Sh }); await ARMED(R, sc);
  sc.s._isStreaming = true; await sc.heal(); await G.look(); await R.run(1); const during = R.asked.length, armed = R.deliver.armStashHandover(R.cid, 'inline-cap');
  R.hook.gate = HELD_BY('hour-cap'); sc.s._isStreaming = false; await R.deliver.noteTurnEnd(sc.s); await R.run(1);
  if (Sh === SH) { await sleep(60); await R.run(600e3); ok(during === 1 && armed === true && R.asked.join() === 'payer-unknown,hour-cap' && R.posts.length === 0 && R.kept() === 1, '§1 a turn\'s end with an owed hand-over and one of its own prompt\'s: asked once, the refusal stands, the notices wait for the next prompt', { during, armed, asked: R.asked }); }
  else ok(during === 1 && armed === true && await until(() => R.asked.join() === 'payer-unknown,hour-cap,hour-cap'), '§1 RED: a copy that leaves the owed one beside it asks a second time at once', { during, armed, asked: R.asked });
}
const underPress = shCopy('if (a && o && o.due && !onItsWay(cid)) ', 'if (a && o && o.due) ', 'the owed one taken off under a press on its way', 'under-press');
for (const Sh of [SH, underPress]) { // that end comes while a press is on its way, and that press is refused: the prompt's own arm met the press and asked nothing, so the owed one stands
  const sc = await scene('own-error'), G = guardOf(sc), R = wakeRig(sc, G, { live: true, Sh }); await ARMED(R, sc);
  sc.s._isStreaming = true; await sc.heal(); await G.look(); await R.run(1); const armed = R.deliver.armStashHandover(R.cid, 'inline-cap'); let ended = false;
  R.hook.gate = HELD_BY('hour-cap'); R.hook.once = true; R.hook.onItsWay = async () => { sc.s._isStreaming = false; await R.deliver.noteTurnEnd(sc.s); ended = R.posts.length === 0; };
  const r = await R.view.handOver(sc.sid, { pressed: PRESS });
  if (Sh === SH) { await R.goes(); await R.run(600e3); ok(armed === true && ended && r.ok === false && r.why === 'hour-cap' && R.asked.join() === 'payer-unknown,hour-cap,allowed' && R.posts.length === 1 && R.kept() === 0, '§1 …and where that end meets a press on its way that is then refused, the owed one is asked once behind it and goes', { armed, ended, r, asked: R.asked, posts: R.posts.length }); }
  else { await sleep(60); await R.run(600e3); ok(armed === true && ended && R.asked.join() === 'payer-unknown,hour-cap' && R.posts.length === 0 && R.kept() === 1, '§1 RED: a copy that takes it off under that press leaves the notices waiting for somebody to type', { armed, ended, asked: R.asked, posts: R.posts.length }); }
}
{ // …and held there by another hold of the gate, that one hand-over is owed anew, and goes once at its lift
  const sc = await scene('own-error'), G = guardOf(sc), R = wakeRig(sc, G, { live: true }); await ARMED(R, sc);
  sc.s._isStreaming = true; await sc.heal(); await G.look(); await R.run(1); R.deliver.armStashHandover(R.cid, 'inline-cap');
  R.hook.gate = HELD_BY('ledger-unreadable'); R.hook.once = true; sc.s._isStreaming = false; await R.deliver.noteTurnEnd(sc.s); await R.goes(); await R.run(600e3);
  ok(R.asked.join() === 'payer-unknown,ledger-unreadable,allowed' && R.posts.length === 1 && R.kept() === 0, '§1 …held at that end by another hold of the gate, it is owed to that one\'s lift and goes then: one post', { asked: R.asked, posts: R.posts.length, kept: R.kept() });
}
{ // the lift is said twice before the first run goes (it waits behind a message of a moment ago)
  const sc = await scene('own-error'), G = guardOf(sc), R = wakeRig(sc, G, { live: true }); await ARMED(R, sc); await sc.heal();
  const d = await R.deliver.deliverToConversation(R.cid, 'a made-up message', { kind: 'peer', spendReason: 'peer-message', fromName: 'Made Up' }), floor = R.posts.length;
  await lift([sc.place]); await lift([sc.place]); await R.run(1); const before = R.posts.length; await R.run(30e3); await R.goes(2); await R.run(600e3);
  ok(d.ok === true && floor === 1 && before === 1 && R.asked.join() === 'payer-unknown,allowed,allowed' && R.posts.length === 2 && R.kept() === 0, '§1 two lifts before the first run goes: one post', { d, before, asked: R.asked, posts: R.posts.length });
}

console.log('§2 THE CONVERSATION ENDED, WAS RESUMED ELSEWHERE, OR THE HUB STARTED AGAIN');
{ // ended for good before the lift: what the sentence of its item says — the notice goes with its next turn
  const sc = await scene('own-error'), G = guardOf(sc), R = wakeRig(sc, G, { live: true }); await ARMED(R, sc); const item = G.todos.items[0];
  sc.sessions.delete(sc.sid); await sc.heal(); await G.look(); await R.run(600e3); const at = { asked: R.asked.length, posts: R.posts.length, open: G.open(), said: R.logs.some((l) => /it does not run now — its waiting notices go with its next turn, not by themselves/.test(l)) };
  sc.sessions.set(sc.sid, sc.s); await lift([sc.place]); await R.run(600e3);
  ok(at.asked === 1 && at.posts === 0 && at.open === 0 && at.said === true && R.asked.length === 1 && R.posts.length === 0 && R.deliver.drainStash(R.cid).length === 1, '§2 a conversation that ended before the lift: nothing is asked for it then nor when it runs again, the journal says so, and its next turn carries the notice', { at, asked: R.asked, posts: R.posts.length });
  ok(/if the conversation has ended or VibeSpace was restarted by then, what it carried goes with that conversation’s next turn\.$/.test(item.i18n.text.key), '§2 …which is what its item had said', item.i18n.text.key);
}
{ // the hub started again over it: the debt was in memory, the notice on disk
  const sc = await scene('own-error'), G = guardOf(sc), R = wakeRig(sc, G, { live: true }); await ARMED(R, sc);
  const saved = await R.deliver.whenStashOnDisk({ timeoutMs: 5000 }); R.view.close(); G.g.flush();
  const G2 = guardOf(sc, { dir: G.dataDir, todos: G.todos }), R2 = wakeRig(sc, G2, { live: true, from: R }), waits = R2.kept();
  await sc.heal(); await G2.look(); await R2.run(600e3);
  ok(saved !== false && waits === 1 && G.open() === 0 && R2.asked.length === 0 && R2.posts.length === 0 && R.posts.length === 0 && R2.deliver.drainStash(R2.cid).length === 1, '§2 the hub started again over an owed hand-over: the lift closes the item and asks nothing, the next turn carries the notice', { saved, waits, open: G.open(), asked: R2.asked, posts: R2.posts.length });
}
const byOldId = M.load(ENG, withExports(anchored(engText, "  if (again) return again[1]._accountId ? payerAnswers(again[1]._accountId, again[0]) : true;\n", '', 'a conversation resumed, looked for under the id it had')), 'by-old-id-ends');
for (const [E, where] of [[engNow, 'off the pool'], [engNow, 'onto another pool'], [byOldId, 'off the pool']]) { // the link it was refused for never reads: what it runs on NOW answers
  const sc = await scene('own-error', { E }), G = guardOf(sc), R = wakeRig(sc, G, { live: true }); await ARMED(R, sc);
  const P2 = where === 'onto another pool' ? sc.am.createPool({ name: 'pool-two', backend: 'claude', members: [sc.id.A, sc.id.B] }).id : null; if (P2) sc.am.setPoolTarget(P2, sc.id.A);
  const other = P2 ? sc.am._poolLinkDir(sc.am.get(P2)) : null; if (other) disk.bad.set(other, 'EIO');
  const now = `${sc.sid}-resumed`; sc.sessions.delete(sc.sid); sc.sessions.set(now, { ...sc.s, _webuiId: now, _accountId: P2 || sc.id.A }); await tick(); await G.look(); await R.run(1);
  let still = null; if (other) { still = [R.asked.length, G.open()].join(); disk.bad.delete(other); await tick(); await G.look(); }
  if (E === engNow) { await R.goes(); ok((still === null || still === '1,1') && R.posts.length === 1 && R.kept() === 0 && G.open() === 0 && words(G.charged()) === words({ A: 1 }), `§2 resumed ${where}: ${P2 ? 'held while that pool\'s link does not read either, and ' : ''}what waited goes there, counted on the account it runs on now, though its old link still does not read`, { still, posts: R.posts.length, open: G.open(), charged: G.charged(), logs: R.logs.slice(-3) }); }
  else { await R.run(600e3); ok(R.posts.length === 0 && R.kept() === 1 && G.open() === 1, '§2 RED: looked for under the id it had, it waits for a link nobody follows any more', { posts: R.posts.length, open: G.open() }); }
  await sc.heal();
}

console.log('§3 WHO WAITS NO MORE, AND A WAKE WHOSE START CAME LATE');
const goneStays = M.load(ENG, withExports(anchored(engText, "  if ((own || cause === 'held') && sid && !activeSessions.get(String(sid))) return 'gone';   // it follows the default, or held its account unsaid, and runs no more: no answer of its own can come (the guard counts these)\n", '', 'one that runs no more, waited for as before')), 'gone-stays');
for (const E of [engNow, goneStays]) { // two conversations follow a default that never reads; one ends for good, then the other
  const x = await scene('default-error', { E }), y = await scene('default-error', { w: x.W }), G = guardOf(x), R1 = wakeRig(x, G, { live: true }), R2 = wakeRig(y, G, { live: true }); await ARMED(R1, x); await ARMED(R2, y);
  const looks = async (n) => { for (let i = 0; i < n; i++) await G.look(); await R1.run(1); await R2.run(1); return [G.open(), G.looks().length, G.logs.filter((l) => /runs no more/.test(l)).length].join(); };
  x.sessions.delete(x.sid); const nine = await looks(9), ten = await looks(1); y.sessions.delete(y.sid); const then = await looks(9), last = await looks(1);
  const asked = [...R1.asked, ...R2.asked].join();
  if (E === engNow) ok(nine === '1,1,0' && ten === '1,1,1' && then === '1,1,1' && last === '0,0,2' && asked === 'payer-unknown,payer-unknown' && R1.posts.length + R2.posts.length === 0, '§3 a conversation that follows the default and has ended is waited for no longer after ten looks in a row; the other keeps the pool\'s item open until it is gone too: then it closes and no look is left armed', { nine, ten, then, last, asked });
  else ok(last === '1,1,0', '§3 RED: a copy that never counts them keeps the item and its look for conversations that are gone', { nine, ten, then, last });
  await x.heal();
}
const neverReset = askedCopy(M.load('src/server/spend-guard.js', anchored(guardText, "p.gone = x === 'gone' ? (p.gone || 0) + 1 : 0;", "p.gone = x === 'gone' ? (p.gone || 0) + 1 : (p.gone || 0);", 'looks that are not in a row, added up'), 'never-reset'));
for (const G0 of [GUARD, neverReset]) { // …and one that comes back in between (a pool's restart of it, a resume) is waited for from the start
  const sc = await scene('default-error'), G = guardOf(sc, { G: G0 }); G.g.authorize({ reason: 'job-notification', session: sc.s, hold: false });
  const looks = async (n) => { for (let i = 0; i < n; i++) await G.look(); return G.open(); };
  sc.sessions.delete(sc.sid); await looks(9); sc.sessions.set(sc.sid, sc.s); await looks(1); sc.sessions.delete(sc.sid); const nine = await looks(9), ten = await looks(1);
  if (G0 === GUARD) ok(nine === 1 && ten === 0, '§3 …gone, back, and gone again: counted anew', { nine, ten });
  else ok(nine === 0, '§3 RED: a guard that adds up looks that are not in a row lets it go early', { nine, ten });
  await sc.heal();
}
const anyLift = M.load('src/server/delivery-wake.js', anchored(read('src/server/delivery-wake.js'), 'if (!whys.includes(why) || !liftCovers(at, places)) return;', 'if (!whys.includes(why)) return;', 'a late start that reads no place'), 'any-lift');
for (const Dw of [DWO, anyLift]) { // the line gave up on the start; the reopen answers later, over a link that stopped answering: nothing of the park waits for it, the start itself does
  const sc = await scene('default'), G = guardOf(sc), R = wakeRig(sc, G, { Dw, bound: 40 }); let open = null; const gate = new Promise((r) => { open = r; });
  R.hook.onReopen = async () => { await gate; disk.bad.set(sc.dflt, 'EIO'); await tick(); };
  R.result(); await R.run(10); const gaveUp = await until(() => R.owed() === 0); open(); const refused = await until(() => R.asked.join() === 'payer-unknown', 1200);
  await lift(['pool-of-another']); await sleep(60); const foreign = R.asked.length;
  if (Dw === DWO) {
    await sc.heal(); await G.look(); const went = await until(() => R.posts.length === 1, 1200);
    ok(gaveUp && refused && foreign === 1 && went && R.reopens.length === 1 && R.asked.length === 2 && await until(() => R.deliver.stashCount(R.cid) === 0), '§3 a wake whose start came late, its words held: another pool\'s lift asks it nothing, its own link\'s sends them, once', { gaveUp, refused, foreign, posts: R.posts.length, reopens: R.reopens.length, asked: R.asked, logs: R.logs.slice(-4) });
  } else { ok(gaveUp && refused && await until(() => R.asked.length === 2) && R.posts.length === 0, '§3 RED: a late start that reads no place asks at another pool\'s lift', { gaveUp, refused, asked: R.asked }); await sc.heal(); await G.look(); await until(() => R.posts.length === 1); }
}
const claimsOld = M.load('src/server/delivery-wake.js', anchored(read('src/server/delivery-wake.js'), 'back: true, sessionId: r.sessionId });', 'back: true });', 'a late start that claims by the id it was asked for'), 'claims-old');
for (const Dw of [DWO, claimsOld]) { // …and the session it was resumed as goes on under another id (row B-8893) while its words wait for the lift
  const sc = await scene('default'), G = guardOf(sc), R = wakeRig(sc, G, { Dw, bound: 40 }), NEW = 'cccccccc-0000-4000-8000-000000000002'; let open = null; const gate = new Promise((r) => { open = r; });
  R.hook.onReopen = async () => { await gate; disk.bad.set(sc.dflt, 'EIO'); await tick(); };
  R.result(); await R.run(10); const gaveUp = await until(() => R.owed() === 0); open(); const refused = await until(() => R.asked.join() === 'payer-unknown', 1200); await sleep(20);
  R.goesOnAs(NEW, sc.sessions.get('w-' + R.cid)); await tick(); const along = R.deliver.stashCount(NEW); await sc.heal(); await G.look();
  if (Dw === DWO) ok(gaveUp && refused && along === 1 && await until(() => R.posts.length === 1 && R.deliver.stashCount(NEW) === 0, 1200) && R.posts[0].cid === NEW, '§3 …its session goes on under another id while they wait: they go to that one, once', { gaveUp, refused, along, posts: R.posts.map((p) => p.cid), logs: R.logs.slice(-4) });
  else { await sleep(200); ok(gaveUp && refused && along === 1 && R.posts.length === 0 && R.deliver.stashCount(NEW) === 1, '§3 RED: claimed by the id it was asked for, nothing seems to wait, and they wait for somebody to type', { gaveUp, refused, along, posts: R.posts.length }); }
  HOLD.setNames(null);
}

console.log('§4 THE WORDS: each door that says it, by what it answers');
const dictOf = (m) => m.default || m.ZH || m.JA || m.dict || m;
const zh = dictOf(await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-zh.js')).href)), ja = dictOf(await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-ja.js')).href));
const tr = (d) => (k, p) => { let x = d && typeof d[k] === 'string' ? d[k] : k; for (const [a, b] of Object.entries(p || {})) x = x.split('{' + a + '}').join(String(b)); return x; };
const T = { en: tr(null), zh: tr(zh), ja: tr(ja) }, each = (f) => Object.fromEntries(Object.entries(T).map(([l, t]) => [l, f(t)]));
const says = (got, want) => Object.entries(want).every(([l, re]) => re.test(got[l])) && new Set(Object.values(got)).size === 3 && !Object.values(got).some((x) => /payer.unknown|\{\w+\}/.test(x));
{ // an agent asked for a wake of another conversation: its own stash tells it what became of that
  const sc = await scene('own-error'), G = guardOf(sc), R = wakeRig(sc, G, { live: true }), S = 'cccccccc-0000-4000-8000-000000000001';
  sc.sessions.set('w-sender', { claudeSessionId: S, backendSessionId: S, _webuiId: 'w-sender', mode: 'chat', backend: 'claude', host: null, name: 'Sender', _isStreaming: false });
  R.deliver.registerOwedWake('test', { render: () => ({ text: 'a made-up wake', kind: 'peer', fromName: 'Tester' }) });
  R.deliver.parkOwedWake(R.cid, { producer: 'test', key: 'k', retryInMs: 1000, sender: S, reason: 'paced', meta: { name: 'Made-up worker' } }); await R.run(2000); await until(() => R.deliver.stashEntries(S).length > 0);
  const told = R.deliver.stashEntries(S).map((e) => String(e.text)), asked = R.asked.join(); await sc.heal(); await G.look(); await R.run(1); await until(() => R.posts.length === 1);
  ok(asked === 'payer-unknown' && told.length === 1 && /^Your wake of Made-up worker is not sent yet: which account its conversation would be billed to cannot be told just now \(payer-unknown\)\. It is asked again once, by itself, when that hold lifts\./.test(told[0]) && R.posts.length === 1 && /a made-up wake/.test(R.posts[0].text), '§4 the agent that asked for a wake is told why it is not sent and that it is asked again by itself — and it is', { asked, told, posts: R.posts.length });
}
{ // Codex: «read this account now» and the reset credit, by their real doors
  const sc = await scene('default-error', { backend: 'codex' }), door = {}, app = { get: (p, h) => { door['GET ' + p] = h; }, post: (p, h) => { door['POST ' + p] = h; } };
  require(path.join(REPO, 'src/routes/reset-credit.js')).registerResetCreditRoutes(app, { engine: sc.eng });
  const ask = async (name, req) => { const out = { status: 200, body: null }, res = { status: (n) => { out.status = n; return res; }, json: (b) => { out.body = b; return res; } }; await door[name]({ params: {}, query: {}, headers: {}, body: {}, ...req }, res); return out; };
  const now = await ask('POST /api/usage/codex-refresh', { body: { key: sc.P } }), use = await ask('POST /api/accounts/:id/reset-credit', { params: { id: sc.P } });
  ok(now.status === 409 && now.body.code === 'payer_unknown' && now.body.key === sc.P && use.status === 409 && use.body.code === 'payer_unknown', '§4 «read this account now» and the reset credit of a pool that cannot say which account it is on answer 409 by that code', { now, use });
  const US = await import(pathToFileURL(path.join(REPO, 'src/lib/usage-source.js')).href), RC = require(path.join(REPO, 'src/reset-credit.js')), line = RC.refusalLine(use.body.code);
  const toast = each((t) => US.codexRefreshToast(now.body, { t }).text), credit = each((t) => t(line.key, line.params));
  ok(US.codexRefreshToast(now.body).error === true && says(toast, { en: /pool-made-up cannot say right now which account it is on, so nothing was read/, zh: /pool-made-up 现在说不出它在哪个账号上，所以什么都没有读/, ja: /pool-made-up がいまどのアカウントにいるのかを示せないため、何も読み取っていません/ }), '§4 …the first says so in a toast, with the pool\'s name, in the three languages', toast);
  ok(says(credit, { en: /cannot say right now which of its accounts it is on, so no reset credit is used/, zh: /现在说不出它在哪个账号上，所以不使用 reset credit/, ja: /いまどのアカウントにいるのかを示せないため、リセットクレジットは使いません/ }), '§4 …the second in its own line', credit);
  await sc.heal();
}
{ // a start whose pool cannot say who pays names the account it chose — never where a person pinned that very account
  const { hubChoseSaid } = require(path.join(REPO, 'src/accounts.js')), blind = M.load('src/accounts.js', anchored(read('src/accounts.js'), 'return c && !(pin && pin.memberId === c.id) ?', 'return c ?', 'the pin not asked'), 'pin-blind').hubChoseSaid;
  const sc = await scene('default-error'), r = quietly(() => sc.am.resolveForSpawn(sc.P, 'claude', { sessionKey: 'sess-start-ends', chooseMember: () => sc.id.B })), said = { hubChose: { name: sc.am.get(sc.id.B).name, pool: 'pool-made-up' } };
  ok(!!r.hubChose && r.hubChose.id === sc.id.B && words(hubChoseSaid(r, null)) === words(said) && words(hubChoseSaid(r, { memberId: sc.id.A })) === words(said) && words(hubChoseSaid(r, { memberId: sc.id.B })) === '{}' && words(hubChoseSaid(null, null)) === '{}',
    '§4 the account a start chose is said with its pool, also where a person had pinned another; the one a person pinned is that person\'s choice, and nothing is said', { r: r.hubChose, plain: hubChoseSaid(r, null), pinned: hubChoseSaid(r, { memberId: sc.id.B }) });
  ok(words(blind(r, { memberId: sc.id.B })) === words(said), '§4 RED: a copy that does not ask the pin says the hub chose what the person had', blind(r, { memberId: sc.id.B }));
  await sc.heal();
}
const WR = 'src/server/window-request.js', dropped = M.load(WR, anchored(read(WR), 'and the answer says why it did not wake\n    stash();\n', 'and the answer says why it did not wake\n', 'the words of a refused wake not kept'), 'request-dropped');
for (const Wr of [require(path.join(REPO, WR)), dropped]) { // one of the five presses whose words are kept: driven to its refusal by its real door
  const sc = await scene('own-error'), G = guardOf(sc), R = wakeRig(sc, G, { live: true }), view = { handle: 'win-1', label: 'Made Up Window' };
  const q = Wr.create({ engine: { reachOf: () => view, grantReach: () => ({ granted: { changed: true }, lease: null, modeInfo: {} }) }, deliver: R.deliver, activeSessions: sc.sessions, log: { log() { }, warn() { } } });
  const r = await q.request({ handle: 'win-1', sessionId: sc.sid, note: 'a made-up note', wake: true, pressed: PRESS }), kept = R.deliver.stashEntries(R.cid), item = G.todos.items.map((i) => i.i18n.text.key).join(' | ');
  await sc.heal(); await G.look(); await R.run(600e3);
  if (Wr !== dropped) ok(r.ok === true && r.delivered === 'next-turn' && r.whyCode === 'payer-unknown' && kept.length === 1 && /a made-up note/.test(kept[0].text) && /goes with that conversation’s next turn\.$/.test(item) && !/goes on by itself/.test(item) && R.posts.length === 0 && R.deliver.drainStash(R.cid).length === 1, '§4 a window request pressed with «wake it now» and refused so: its words wait once for the conversation\'s next turn, the item says that, and no lift sends them', { r, kept: kept.length, item, posts: R.posts.length });
  else ok(r.whyCode === 'payer-unknown' && kept.length === 0, '§4 RED: a copy that keeps nothing loses the request, with an item that says it goes with the next turn', { r, kept: kept.length });
}
ok(SA.payerWaits('stash-retry') === 'live' && SA.payerWaits('window-share-request') === 'turn', '§4 …and the two rows say what the scenes above showed', { armed: SA.payerWaits('stash-retry'), window: SA.payerWaits('window-share-request') });

diskBack();
report();
