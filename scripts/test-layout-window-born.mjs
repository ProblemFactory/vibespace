#!/usr/bin/env node
// test-layout-window-born — A WINDOW THAT A PERSON HAS JUST OPENED STAYS, AND STAYS IN FRONT (主开发 r18848, lane bl-storage). Two pages of one hub show one desktop, and each tells the other of its
// windows by its saves. A page's own save leaves half a second after the act, and the hub has read it a trip later; the other page's save that lands meanwhile cannot know the window opened here.
//   ① it closed that window, at once and in silence, and with it the save that would have told of it. Now the window stays, goes out once, and stands on the other page as well: opened before the other
//     page's record lands; by the very press during which that record came; its save SENT and not yet read; two pages that each open one in the same instant; a save lost with its link; on a desktop
//     the person left in that instant; a conversation whose recipe came later than the first save; behind a sleep; closed and opened again under one id. RED: the release's lines, and a birth let go
//     as its save leaves
//   ② what a record may still take: a window the hub had read of and the other page then closed; one that nobody here opened (an agent's, quiet or not); one opened longer ago than every act is held; a
//     file of the other page whose opener was so slow that it was closed there meanwhile, also where a second opener makes it once more. What a page could not keep is counted, once
// The real LayoutManager and DesktopManager over a fake app (scripts/layout-dup-world.mjs), the real ws-handler between two pages: scripts/lib/two-pages.mjs. The phone's front: test-layout-window-front. No browser. Run: node scripts/test-layout-window-born.mjs
import './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { checker } from './lib/check.mjs';
import { untilFact } from './lib/disk-answers.mjs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { REPO, J, S, CID, tick, refusals, read, D, E, load, part, pair, saves, applied, quietFor, ends, all } from './lib/two-pages.mjs';
const { ok, report } = checker();

const opened = async (LM, { press = false } = {}) => {
  const W = pair(LM), { A, B } = W, came = applied(A);
  if (press) { A.lm._pointerDown = true; saves(B); await untilFact(() => A.lm._pendingRemote.size, 'the record that waits for the press'); A.lm._flushPending(); }
  await tick(2); A.open('mine'); A.act(); if (!press) saves(B);
  await untilFact(came, 'the other page\'s record'); const at = A.has(); return { at, ...await ends(W, 'mine') };
};
/** its save has left, and the hub has not read it: the other page's record was on its way before */
const sent = async (LM) => { const W = pair(LM), { A, B } = W, came = applied(A); A.waits(); saves(B); await untilFact(() => A.way.length, 'the other page\'s record on its way'); await tick(2); A.open('mine'); A.saveNow(); A.lands(); await untilFact(came, 'that record'); const at = A.has(); return { at, ...await ends(W, 'mine') }; };
const cross = async (LM) => { const W = pair(LM), { A, B } = W; for (const [P, id] of [[A, 'mine'], [B, 'theirs']]) P.open(id); await tick(2); A.saveNow(); B.saveNow(); return { ...await ends(W, 'mine', 'theirs'), toldB: B.syncs(D).length }; };
/** its save left on a link that was dead already; the page comes back on a new one (the world's one `fetch` answers a page's re-read: one page after the other) */
let turn = Promise.resolve();
const lost = async (LM) => { const before = turn; let done; turn = new Promise((r) => { done = r; }); const W = pair(LM), { A, B } = W, sock = A.sock(), send = sock.send; await tick(2); A.open('mine'); sock.send = () => { }; A.saveNow(); await tick(5); sock.send = send; saves(B); await tick(5); A.hangUp(); await before; A.reconnect(); const read = globalThis.fetch; let asked = false; globalThis.fetch = (...a) => { asked = true; return read(...a); }; await untilFact(() => asked, 'the page\'s re-read'); done(); return ends(W, 'mine'); };
/** …and the person switched to another desktop in that instant */
const left = async (cut) => { const W = pair(), { A, B } = W; if (cut) { const f = A.lm._unsentBirth; A.lm._unsentBirth = (w) => (w && w._hiddenByDesktop ? 0 : f.call(A.lm, w)); } A.waits(); saves(B); await untilFact(() => A.way.length, 'the other page\'s record on its way'); await tick(2); A.open('mine'); A.saveNow(); await A.dm.switchTo(E); A.lands(); return ends(W, 'mine'); };
/** a new conversation: the window stands at the press, its recipe comes with the hub's answer, later than the first save */
const chat = async (LM) => { const W = pair(LM), { A, B } = W; const w = A.open('mine', { _openSpec: null, type: 'chat', title: 'Session' }), first = applied(B); await tick(2); A.act(); await untilFact(() => A.lm._carriedAt(D) > w._bornAt, 'a save that had to leave it out'); await tick(2);
  await untilFact(first, 'that save on the other page'); await untilFact(() => !B.lm._restoring && !B.lm._pendingRemote.size, 'the other page\'s gate'); w._openSpec = { action: 'attachSession', serverId: S, name: 'Atlas notes', cwd: '/srv/u/atlas', mode: 'chat', backend: 'claude', backendSessionId: CID, hostId: null }; A.lm.bornAnew(w); A.lm.noteOwnRecipe('mine'); const lead = A.lm._carriedAt(D) - w._bornAt, came = applied(A); A.waits(); saves(B); await untilFact(() => A.way.some((f) => f.type === 'layout-sync'), 'the other page\'s record on its way'); const knows = A.way.filter((f) => f.type === 'layout-sync').some((f) => f.state.windows.some((r) => r.winId === 'mine')), early = !A.syncs(D).some((m) => m.state.windows.some((r) => r.winId === 'mine')); A.lands(); await untilFact(came, 'that record'); const at = A.has(); return { at, lead, knows, early, no: refusals(B.sock()).map((f) => f.reason), ...await ends(W, 'mine') }; };
/** a lid closed right behind the press: two minutes on, the birth is held as if they had not passed */
const slept = async (LM) => { const W = pair(LM), { A, B } = W; const w = A.open('mine', { _bornAt: Date.now() - 125e3 }); A.lm._rearmAfterSuspend(120e3, w._bornAt + 5e3); saves(B); return ends(W, 'mine'); };
/** the person closes a window that every page knew, and opens it again under the same id (an agent browser's view has a fixed one); `kept`: the id not forgotten at that close */
const again = async (kept) => { const W = pair(), { A, B } = W; A.open('mine'); A.act(); await untilFact(() => B.wins.has('mine') && !A.lm._unacked.length, 'the window on both pages'); await untilFact(() => !B.lm._restoring, 'the other page\'s gate'); A.app.wm.closeWindow('mine'); A.act(); await untilFact(() => !B.wins.has('mine') && !A.lm._unacked.length, 'its close there');
  if (kept) A.dm.noteHeard({ windows: [{ winId: 'mine' }] }); await untilFact(() => !B.lm._restoring && !A.lm._restoring, 'the gates'); const came = applied(A); await tick(2); A.open('mine'); A.act(); saves(B); await untilFact(came, 'the other page\'s record'); const at = A.has(); if (kept) return { at }; return { at, ...await ends(W, 'mine') }; };
// ── the scenes of ② are played beside those of ① ──
const taken = (async () => {
  const LF = await import(pathToFileURL(path.join(REPO, 'src/lib/late-focus.js')).href);
  const told = async () => { const W = pair(), { A, B } = W; A.open('mine'); A.act(); await untilFact(() => B.wins.has('mine') && !A.lm._unacked.length, 'the window on the other page'); await untilFact(() => !B.lm._restoring, 'the other page\'s gate'); const came = applied(A);
    B.app.wm.closeWindow('mine'); B.saveNow(); await untilFact(came, 'the record without it'); return { here: A.has(), disk: W.disk() }; };
  const other = async (o, by = null) => { const W = pair(), { A, B } = W, came = applied(A), w = A.open('mine', o); if (by) by(A.app, w); saves(B); await untilFact(came, 'the other page\'s record'); await quietFor(A); return { here: A.has(), told: A.syncs(D).length }; };
  /** a file that the other page opens and closes again while this page's opener still waits for its machine */
  const slow = async (LM) => { const W = pair(LM), { A, B } = W, first = applied(A); A.opener(null); B.open('theirs'); B.saveNow(); await untilFact(first, 'the record that names it');
    const second = applied(A); B.app.wm.closeWindow('theirs'); B.saveNow(); await untilFact(second, 'the record without it'); const out = A.out.length; A.answer(); await tick(2); const at = A.has(); const third = applied(A); saves(B); await untilFact(third, 'the next record'); await quietFor(A); return { out, at, here: A.has(), disk: W.disk(), told: A.syncs(D).length }; };
  /** …and one that a first opener made here, the other page closed, and a second opener of this page makes once more; `forgets`: the id not known any more, as behind a person's own close */
  const twice = async (forgets) => { const W = pair(), { A, B } = W, first = applied(A); A.app.isMobile = true; A.opener(null); B.open('theirs'); B.saveNow(); await untilFact(first, 'the record that names it'); const waits = A.frames(); A.answer(); await tick(2);
    await untilFact(() => !A.lm._restoring, 'the gate'); const second = applied(A); B.app.wm.closeWindow('theirs'); B.saveNow(); await untilFact(second, 'the record without it'); const went = A.has(); if (forgets) A.dm._heardIds.delete('theirs'); await untilFact(() => !A.lm._restoring, 'the gate'); A.makes('theirs'); const third = applied(A); saves(B); await untilFact(third, 'the next record'); await quietFor(A, forgets); return { waits, went, here: A.has(), told: A.syncs(D).length }; };
  /** a phone's opener that never makes its window: nobody waits for it once its row is gone */
  const never = async () => { const W = pair(), { A, B } = W, first = applied(A); A.app.isMobile = true; A.opener(null); B.open('theirs'); B.saveNow(); await untilFact(first, 'the record that names it'); const waits = A.frames(); await untilFact(() => !A.lm._restoring, 'the gate'); const second = applied(A); B.app.wm.closeWindow('theirs'); B.saveNow(); await untilFact(second, 'the record without it'); return { waits, then: A.frames(), here: A.has() }; };
  /** what a page held on a stale base for longer than a minute is counted, and once: a window opened here is one of them */
  const unkept = () => { const { A } = pair(); A.open('mine', { _bornAt: Date.now() - 61e3 }); A.open('young'); A.open('agents', { _bornAt: Date.now() - 61e3, _byItself: true }); return [A.lm._expiredHeldActs(), A.lm._expiredHeldActs()]; };
  const agent = (app, w) => LF.byAgent(app, () => LF.bornByItself(app, w));
  const [closed, itself, agents, old, none, late, second, redSecond, nobody, count] = await Promise.all([told(), other({ _byItself: true }), other({}, agent), other({ _bornAt: Date.now() - 61e3 }), other({ _openSpec: null }), slow(), twice(), twice(true), never(), unkept()]), redLate = await slow(await load('nobody-asks-for-it', ['  frameGone(id) { return !!this._gone?.has(String(id)); }', '  frameGone() { return false; }']));
  return () => {
    ok(closed.here.length === 0 && closed.disk.length === 0, 'one that the hub had read of and the other page closed is closed here too', closed);
    ok(itself.here.length === 0 && agents.here.length === 0 && itself.told + agents.told === 0, 'one that nobody here opened goes as before, an agent\'s that came to the front too, and this page sends nothing', { itself, agents });
    ok(old.here.length === 0 && J(none.here) === J(['mine']), 'so does one opened longer than a minute ago; one still waiting for its recipe is never a record\'s to close', { old, none });
    ok(late.out === 1 && late.at.length === 0 && late.here.length === 0 && late.disk.length === 0 && late.told === 0, 'a file that was closed on the other page while its slow opener still ran here does not come back, in no picture', late); ok(redLate.at.join() === 'theirs', 'RED (nobody asks whether it is still waited for): it stands here once more, till the next record', redLate);
    ok(second.waits === 1 && second.went.length === 0 && second.here.length === 0 && second.told === 0 && redSecond.told > 0, 'nor one that a record closed and a second opener makes once more: its id stays known, and is forgotten at a person\'s close alone. RED: forgotten there too, this page sends it back', { second, redSecond });
    ok(nobody.waits === 1 && nobody.then === 0 && nobody.here.length === 0, 'an opener that never makes its window is waited for, in a frame, no longer than its row stands', nobody);
    ok(J(count) === J([1, 0]), '«not kept» counts a window opened here that nobody heard of for a minute, once', count);
    ok(/          mode: sessionMode,\n        \};\n        this\.layoutManager\.bornAnew\?\.\(winInfo\);\n        if \(this\.layoutManager\.noteOwnRecipe\)/.test(read('src/lib/session-lifecycle.js')), 'the hub\'s answer to a new conversation dates its window\'s birth as the recipe stands');
    ok(/          \};\n          this\.layoutManager\?\.bornAnew\?\.\(winInfo\);[^\n]*\n          this\.wm\.setTitle\(winInfo\.id, `\$\{sessionName/.test(read('src/lib/session-lifecycle.js')), 'and so does a refused resume, whose window takes its first recipe there');
    const live = read('src/lib/browser-live-window.js'), app = read('src/lib/app.js');
    ok((live.match(/byAgent\(app, openBrowserLive, app, /g) || []).length === 2 && /if \(p\.focus\) \{ byAgent\(this, /.test(app) && /open = \(\.\.\.given\) => byAgent\(this, make, \.\.\.given\);\n    const r = open\(p, /.test(app), 'the roads by which an agent\'s act opens a window that comes to the front (the live view on the desk and on the phone, an app, a design) say so');
  };
})();
part('① OPENED HERE, AND THE OTHER PAGE\'S RECORD CANNOT KNOW IT');
const HELD = "            if (this._unsentBirth(win)) { heldMoved = true; continue; }\n", PRESSED = "{ if (this._unsentBirth(win)) heldMoved = true; continue; }\n", HEARD = '!this.app.desktopManager?.heard?.(win.id) ? t', LEFT = '!this.app.desktopManager?.wireListed?.(win._desktopId, win.id) ? t', DATED = 'win._bornAt = Date.now(); }\n', WAKES = '      if (this._birthOf(w) && fresh(w._bornAt)) { w._bornAt += gap; n++; }\n';
const [reopened, redReopened, redCrossed, redLid, now, by, away, crossed, dead, elsewhere, conv, lid, red, redPress, redAway, redDead, redElsewhere, redConv] = await Promise.all([again(), again(true), cross(await load('let-go-as-two-cross', [HEARD, LEFT])), slept(await load('no-wake', [WAKES, ''])), opened(), opened(null, { press: true }), sent(), cross(), lost(), left(), chat(), slept(), opened(await load('the-release', [HELD, ''])), opened(await load('the-release-press', [HELD, ''], [PRESSED, 'continue;\n']), { press: true }),
  sent(await load('let-go-as-it-leaves', [HEARD, LEFT])), lost(await load('let-go-with-the-link', [HEARD, LEFT])), left(true), chat(await load('dated-at-the-press', [DATED, '{ } }\n']))]);
ok(J(now.at) === J(['mine']) && all(now, 'mine') && now.told === 1, 'a window opened here stays when the other page\'s record lands first; it goes out once and stands on the other page', now);
ok(all(by, 'mine') && by.told === 1, 'the same for one opened by the press during which that record came', by);
ok(J(away.at) === J(['mine']) && all(away, 'mine') && away.told <= 3, 'its save has left and the hub has not read it: it stays, and the refused save is followed by one that is taken', away);
ok(all(crossed, 'mine', 'theirs') && crossed.told + crossed.toldB <= 6, 'two pages each open one in the same instant: both windows stand on both, after a bounded number of saves', crossed);
ok(all(dead, 'mine') && dead.told <= 3, 'its save was lost with the link: it is told again on the new one', dead);
ok(all(elsewhere, 'mine'), 'the person switched to another desktop in that instant: the window is still there, and told', elsewhere);
ok(J(conv.at) === J(['mine']) && !conv.knows && conv.early && all(conv, 'mine'), 'a new conversation whose recipe came later than the first save stays as well', conv);
ok(all(lid, 'mine'), 'a page that slept right behind the press holds it as if the time had not passed', lid);
ok(J(reopened.at) === J(['mine']) && all(reopened, 'mine') && redReopened.at.length === 0, 'one that the person closed and opened again under the same id is a birth anew. RED: its id not forgotten at that close, it goes at the next record', { reopened, redReopened });
ok(!all(redCrossed, 'mine', 'theirs') && !all(redLid, 'mine'), 'RED: two births that cross, each let go as its save leaves, and one that slept with its clock running: not on both pages', { redCrossed, redLid });
ok(red.at.length === 0 && red.closed.includes('mine') && red.disk.length === 0, 'RED (the release): the window is closed at once, and nobody ever hears of it', red);
ok(J(redPress.here) === J(['mine']) && redPress.disk.length === 0 && redPress.other.length === 0, 'RED (the release): the window of that press stays here, and no other page hears of it', redPress);
ok(redAway.at.length === 0 && redAway.disk.length === 0, 'RED: a birth let go as its save leaves, not as the hub has read it: closed all the same', redAway);
ok(redDead.disk.length === 0, 'RED: …and one whose save was lost is never told again', redDead);
ok(redElsewhere.here.length === 0, 'RED: a desktop not on show that asks only what left: closed there', redElsewhere);
ok(redConv.at.length === 0 && !redConv.knows && redConv.early, 'RED: a birth dated at the press alone: the save that had to leave it out counts as having carried it', redConv);

part('② WHAT A RECORD MAY STILL TAKE'); (await taken)();
part('the end'); report();
