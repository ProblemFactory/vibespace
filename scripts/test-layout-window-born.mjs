#!/usr/bin/env node
// test-layout-window-born — A WINDOW THAT A PERSON HAS JUST OPENED STAYS, AND STAYS IN FRONT (主开发 r18848, lane bl-storage). Two pages of one hub show one desktop, and each tells the other of its
// windows by its saves. A page's own save leaves half a second after the act, and the hub has read it a trip later; the other page's save that lands meanwhile cannot know the window opened here.
//   ① it closed that window, at once and in silence, and with it the save that would have told of it. Now the window stays, goes out once, and stands on the other page as well: opened before the other
//     page's record lands; by the very press during which that record came; its save SENT and not yet read; two pages that each open one in the same instant; a save lost with its link; on a desktop
//     the person left in that instant; a conversation whose recipe came later than the first save; behind a sleep. RED: the release's lines, and a birth let go as its save leaves
//   ② what a record may still take: a window the hub had read of and the other page then closed; one that nobody here opened (an agent's, quiet or not); one opened longer ago than every act is held; a
//     file of the other page whose opener was so slow that it was closed there meanwhile
//   ③ a phone hands back the window it showed when one of the other page arrives: at once, a turn on where that one joins a tab group, and as a slow opener makes it. It goes back to what stood in front
//     at that moment, and takes nothing from a person who went to the arriving window. RED: the release's line, and a hand-back that knows no group
// The real LayoutManager and DesktopManager over a fake app (scripts/layout-dup-world.mjs), the real ws-handler between two pages. No browser. Run: node scripts/test-layout-window-born.mjs
import { anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { checker } from './lib/check.mjs';
import { untilFact } from './lib/disk-answers.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

// the page's own two listeners of a person's last act (src/lib/utils.js) are heard here: the world below drops what is added to the window
const heardBy = []; Object.defineProperty(globalThis, 'addEventListener', { configurable: true, get: () => (ev, fn) => heardBy.push([ev, fn]), set() { } });
const acts = () => { for (const [ev, fn] of heardBy) if (ev === 'pointerdown') fn({ type: ev, isTrusted: true, target: null }); };
const { REPO, J, S, CID, DOC, hub, loadHandler, world, files, tick, refusals } = await import('./layout-dup-world.mjs');
const { ok, report } = checker(), M = mutantCopies('window-born', REPO), read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8'), SRC = read('src/lib/layout.js'), D = 'desk-x', E = 'desk-y';
const load = async (tag, ...edits) => (await import(pathToFileURL(M.write('src/lib/layout.js', edits.reduce((s, [from, to]) => anchored(s, from, to, tag), SRC), tag, { esm: true })).href)).LayoutManager;
const t0 = performance.now(), part = (name) => console.log(`${name} (at ${Math.round(performance.now() - t0)} ms)`);
/** two pages of one hub on one desktop, two windows on it; `P.waits`: what the hub sends that page is on its way, in its order, till `P.lands()` */
const pair = (LM) => {
  const recs = () => ({ [D]: [files('x-1', 0), files('x-2', 1)], [E]: [files('y-1', 0)] }), H = hub(loadHandler(), DOC(recs())), page = () => world({ records: recs(), active: D, H, ...(LM ? { LM } : {}) });
  const A = page(), B = page();
  for (const P of [A, B]) {
    P.lm._userDirty = false; P.open = (id, o = {}) => P.mkWin(id, D, { _openSpec: { action: 'openFile', path: `/srv/u/${id}` }, _bornAt: Date.now(), ...o }); P.has = () => [...P.wins.keys()].filter((id) => !/^[xy]-/.test(id)).sort();
    const own = P.handlers.splice(0), way = []; let on = false; P.handlers.push((f) => { if (on) way.push(f); else for (const h of [...own]) h(f); }); P.waits = () => { on = true; }; P.lands = () => { on = false; for (const f of way.splice(0)) for (const h of [...own]) h(f); }; P.way = way;
    P.saveNow = () => { P.lm._userDirty = true; P.lm._lastUserInputAt = Date.now(); P.lm._doAutoSave(); };
  }
  const disk = (d = D) => H.disk().desktops[d].autoSave.windows.map((w) => w.winId).filter((id) => !/^[xy]-/.test(id)).sort();
  return { H, A, B, disk, red: !!LM };
};
/** the other page moves a window of its own, and its save goes out now */
const saves = (P) => { const w = P.wins.get('x-1'); w.gridBounds = { ...w.gridBounds, left: w.gridBounds.left + 0.05 }; w._boundsAt = Date.now(); P.saveNow(); };
const applied = (P) => { const n = P.applies || 0; if (!P.spied) { P.spied = true; const f = P.lm._applyRemoteState; P.lm._applyRemoteState = function (...a) { const r = f.apply(this, a); P.applies = (P.applies || 0) + 1; return r; }; } return () => (P.applies || 0) > n; };
const both = (W, ...ids) => J(W.disk()) === J(ids) && J(W.A.has()) === J(ids) && J(W.B.has()) === J(ids);
/** … within the time a page takes to send what it held; then what stands where, and how often this page told */
const ends = async (W, ...ids) => { await Promise.race([untilFact(() => both(W, ...ids), 'both pages and the hub').catch(() => { }), tick(W.red ? 2200 : 6000)]); return { here: W.A.has(), other: W.B.has(), disk: W.disk(), closed: W.A.closed, told: W.A.syncs(D).length }; };
const all = (r, ...ids) => J([r.here, r.other, r.disk]) === J([ids, ids, ids]);

const opened = async (LM, { press = false } = {}) => {
  const W = pair(LM), { A, B } = W, came = applied(A);
  if (press) { A.lm._pointerDown = true; saves(B); await untilFact(() => A.lm._pendingRemote.size, 'the record that waits for the press'); A.lm._flushPending(); }
  await tick(2); A.open('mine'); A.act(); if (!press) saves(B);
  await untilFact(came, 'the other page\'s record'); const at = A.has(); return { at, ...await ends(W, 'mine') };
};
/** its save has left, and the hub has not read it: the other page's record was on its way before */
const sent = async (LM) => { const W = pair(LM), { A, B } = W, came = applied(A); A.waits(); saves(B); await untilFact(() => A.way.length, 'the other page\'s record on its way'); await tick(2); A.open('mine'); A.saveNow(); A.lands(); await untilFact(came, 'that record'); const at = A.has(); return { at, ...await ends(W, 'mine') }; };
const cross = async () => { const W = pair(), { A, B } = W; for (const [P, id] of [[A, 'mine'], [B, 'theirs']]) P.open(id); await tick(2); A.saveNow(); B.saveNow(); return { ...await ends(W, 'mine', 'theirs'), toldB: B.syncs(D).length }; };
/** its save left on a link that was dead already; the page comes back on a new one (the world's one `fetch` answers a page's re-read: one page after the other) */
let turn = Promise.resolve();
const lost = async (LM) => { const before = turn; let done; turn = new Promise((r) => { done = r; }); const W = pair(LM), { A, B } = W, sock = A.sock(), send = sock.send; await tick(2); A.open('mine'); sock.send = () => { }; A.saveNow(); await tick(5); sock.send = send; saves(B); await tick(5); A.hangUp(); await before; A.reconnect(); const read = globalThis.fetch; let asked = false; globalThis.fetch = (...a) => { asked = true; return read(...a); }; await untilFact(() => asked, 'the page\'s re-read'); done(); return ends(W, 'mine'); };
/** …and the person switched to another desktop in that instant */
const left = async (cut) => { const W = pair(), { A, B } = W; if (cut) { const f = A.lm._unsentBirth; A.lm._unsentBirth = (w) => (w && w._hiddenByDesktop ? 0 : f.call(A.lm, w)); } A.waits(); saves(B); await untilFact(() => A.way.length, 'the other page\'s record on its way'); await tick(2); A.open('mine'); A.saveNow(); await A.dm.switchTo(E); A.lands(); return ends(W, 'mine'); };
/** a new conversation: the window stands at the press, its recipe comes with the hub's answer, later than the first save */
const chat = async (LM) => { const W = pair(LM), { A, B } = W; const w = A.open('mine', { _openSpec: null, type: 'chat', title: 'Session' }), first = applied(B); await tick(2); A.act(); await untilFact(() => A.lm._carriedAt(D) > w._bornAt, 'a save that had to leave it out'); await tick(2);
  await untilFact(first, 'that save on the other page'); await untilFact(() => !B.lm._restoring && !B.lm._pendingRemote.size, 'the other page\'s gate'); w._openSpec = { action: 'attachSession', serverId: S, name: 'Atlas notes', cwd: '/srv/u/atlas', mode: 'chat', backend: 'claude', backendSessionId: CID, hostId: null }; A.lm.bornAnew(w); A.lm.noteOwnRecipe('mine'); const lead = A.lm._carriedAt(D) - w._bornAt, came = applied(A); A.waits(); saves(B); await untilFact(() => A.way.some((f) => f.type === 'layout-sync'), 'the other page\'s record on its way'); const knows = A.way.filter((f) => f.type === 'layout-sync').some((f) => f.state.windows.some((r) => r.winId === 'mine')), early = !A.syncs(D).some((m) => m.state.windows.some((r) => r.winId === 'mine')); A.lands(); await untilFact(came, 'that record'); const at = A.has(); return { at, lead, knows, early, no: refusals(B.sock()).map((f) => f.reason), ...await ends(W, 'mine') }; };
/** a lid closed right behind the press: two minutes on, the birth is held as if they had not passed */
const slept = async () => { const W = pair(), { A, B } = W; const w = A.open('mine', { _bornAt: Date.now() - 125e3 }); A.lm._rearmAfterSuspend(120e3, w._bornAt + 5e3); saves(B); return ends(W, 'mine'); };
// ── the scenes of ②, and those of ③ in which the person does nothing, are played beside those of ① ──
const taken = (async () => {
  const LF = await import(pathToFileURL(path.join(REPO, 'src/lib/late-focus.js')).href);
  const told = async () => { const W = pair(), { A, B } = W; A.open('mine'); A.act(); await untilFact(() => B.wins.has('mine') && !A.lm._unacked.length, 'the window on the other page'); await untilFact(() => !B.lm._restoring, 'the other page\'s gate'); const came = applied(A);
    B.app.wm.closeWindow('mine'); B.saveNow(); await untilFact(came, 'the record without it'); return { here: A.has(), disk: W.disk() }; };
  const other = async (o, by = null) => { const W = pair(), { A, B } = W, came = applied(A), w = A.open('mine', o); if (by) by(A.app, w); saves(B); await untilFact(came, 'the other page\'s record'); await tick(1400); return { here: A.has(), told: A.syncs(D).length }; };
  /** a file that the other page opens and closes again while this page's opener still waits for its machine */
  const slow = async () => { const W = pair(), { A, B } = W, first = applied(A); let make = null; A.app.replayOpenSpec = (spec, id) => { make = () => { const w = A.open(id); A.lm.onWindowCreated(w); }; }; B.open('theirs'); B.saveNow(); await untilFact(first, 'the record that names it');
    const second = applied(A); B.app.wm.closeWindow('theirs'); B.saveNow(); await untilFact(second, 'the record without it'); make(); const third = applied(A); saves(B); await untilFact(third, 'the next record'); await tick(1400); return { here: A.has(), disk: W.disk(), told: A.syncs(D).length }; };
  const agent = (app, w) => LF.byAgent(app, () => LF.bornByItself(app, w));
  const [closed, itself, agents, old, none, late] = await Promise.all([told(), other({ _byItself: true }), other({}, agent), other({ _bornAt: Date.now() - 61e3 }), other({ _openSpec: null }), slow()]);
  return () => {
    ok(closed.here.length === 0 && closed.disk.length === 0, 'one that the hub had read of and the other page closed is closed here too', closed);
    ok(itself.here.length === 0 && agents.here.length === 0 && itself.told + agents.told === 0, 'one that nobody here opened goes as before, an agent\'s that came to the front too, and this page sends nothing', { itself, agents });
    ok(old.here.length === 0 && J(none.here) === J(['mine']), 'so does one opened longer than a minute ago; one still waiting for its recipe is never a record\'s to close', { old, none });
    ok(late.here.length === 0 && late.disk.length === 0 && late.told === 0, 'a file that was closed on the other page while its slow opener still ran here does not come back', late);
    ok(/          mode: sessionMode,\n        \};\n        this\.layoutManager\.bornAnew\?\.\(winInfo\);\n        if \(this\.layoutManager\.noteOwnRecipe\)/.test(read('src/lib/session-lifecycle.js')), 'the hub\'s answer to a new conversation dates its window\'s birth as the recipe stands');
    const live = read('src/lib/browser-live-window.js'), app = read('src/lib/app.js');
    ok((live.match(/byAgent\(app, openBrowserLive, app, /g) || []).length === 2 && /if \(p\.focus\) \{ byAgent\(this, /.test(app) && /open = \(\.\.\.given\) => byAgent\(this, make, \.\.\.given\);\n    const r = open\(p, /.test(app), 'the roads by which an agent\'s act opens a window that comes to the front (the live view on the desk and on the phone, an app, a design) say so');
  };
})();
const shown = (async () => {
  /** `ms`: how long the opener takes here (0: at once); `group`: it stands in one group with x-2, which is the tab in front */
  const arrives = async (LM, { ms = 0, group = false, at = 0, then = null } = {}) => { const W = pair(LM), { A, B } = W, wm = A.app.wm; A.app.isMobile = true; wm.activeWindowId = 'x-1'; wm.focusWindow = (id) => { wm.activeWindowId = id; };
    const chain = wm.restoreTabChain; wm.restoreTabChain = (tabs, active, o) => { chain(tabs, active, o); wm.activeWindowId = tabs[active]; };
    const make = (id) => { const w = A.open(id); A.lm.onWindowCreated(w); wm.activeWindowId = id; return w; }; A.app.replayOpenSpec = (spec, id) => { if (ms) setTimeout(() => make(id), ms); else make(id)._byItself = true; };
    B.open('theirs'); if (group) B.app.wm.restoreTabChain(['x-2', 'theirs'], 0); const came = applied(A); B.saveNow(); await untilFact(came, 'the other page\'s record'); if (then) { await tick(at); then(A); } await tick(Math.max(700, ms + 200) - at); return wm.activeWindowId; };
  const mine = (A) => { acts(); A.open('mine'); A.app.wm.activeWindowId = 'mine'; }, to = (A) => { acts(); A.app.wm.activeWindowId = 'theirs'; };
  const [quiet, slow, later, grouped, lateGroup, redGroup] = await Promise.all([arrives(), arrives(null, { ms: 150 }), arrives(null, { ms: 650 }), arrives(null, { group: true }), arrives(null, { ms: 150, group: true }), arrives(await load('no-group', ['came._tabChain?.tabs?.some((m) => String(m) === front)', 'false']), { ms: 150, group: true })]);
  return async () => {
    ok(J([quiet, slow, later]) === J(['x-1', 'x-1', 'x-1']), 'a window of the other page never keeps the phone\'s screen: made at once, by a slow opener, by one slower than half a second', { quiet, slow, later });
    ok(grouped === 'x-1' && lateGroup === 'x-1' && redGroup === 'x-2', 'nor does the tab group it joins. RED: a hand-back that asks for the window alone leaves the phone on the other tab', { grouped, lateGroup, redGroup });
    // (one page after the other in what the person does: the page's record of the last act is one for this whole process)
    const [own, under, redOwn] = await Promise.all([arrives(null, { at: 100, then: mine }), arrives(null, { ms: 300, at: 100, then: mine }), arrives(await load('the-release-front', ['        handBack();\n', '        keepShown();\n']), { at: 100, then: mine })]), gone = await arrives(null, { ms: 100, at: 200, then: to });
    ok(own === 'mine' && under === 'mine' && gone === 'theirs', 'what the person opens meanwhile stays in front, also where the other page\'s window is made behind it; and so does the arriving one, once the person went to it', { own, under, gone });
    ok(redOwn === 'x-1', 'RED (the release): the phone goes back to the window before', redOwn);
  };
})();

part('① OPENED HERE, AND THE OTHER PAGE\'S RECORD CANNOT KNOW IT');
const HELD = "            if (this._unsentBirth(win)) { heldMoved = true; continue; }\n", PRESSED = "{ if (this._unsentBirth(win)) heldMoved = true; continue; }\n", HEARD = '!this.app.desktopManager?.heard?.(win.id) ? t', LEFT = '!this.app.desktopManager?.wireListed?.(win._desktopId, win.id) ? t', DATED = 'win._bornAt = Date.now(); }\n';
const [now, by, away, crossed, dead, elsewhere, conv, lid, red, redPress, redAway, redDead, redElsewhere, redConv] = await Promise.all([opened(), opened(null, { press: true }), sent(), cross(), lost(), left(), chat(), slept(), opened(await load('the-release', [HELD, ''])), opened(await load('the-release-press', [HELD, ''], [PRESSED, 'continue;\n']), { press: true }),
  sent(await load('let-go-as-it-leaves', [HEARD, LEFT])), lost(await load('let-go-with-the-link', [HEARD, LEFT])), left(true), chat(await load('dated-at-the-press', [DATED, '{ } }\n']))]);
ok(J(now.at) === J(['mine']) && all(now, 'mine') && now.told === 1, 'a window opened here stays when the other page\'s record lands first; it goes out once and stands on the other page', now);
ok(all(by, 'mine') && by.told === 1, 'the same for one opened by the press during which that record came', by);
ok(J(away.at) === J(['mine']) && all(away, 'mine') && away.told <= 3, 'its save has left and the hub has not read it: it stays, and the refused save is followed by one that is taken', away);
ok(all(crossed, 'mine', 'theirs') && crossed.told + crossed.toldB <= 6, 'two pages each open one in the same instant: both windows stand on both, after a bounded number of saves', crossed);
ok(all(dead, 'mine') && dead.told <= 3, 'its save was lost with the link: it is told again on the new one', dead);
ok(all(elsewhere, 'mine'), 'the person switched to another desktop in that instant: the window is still there, and told', elsewhere);
ok(J(conv.at) === J(['mine']) && !conv.knows && conv.early && all(conv, 'mine'), 'a new conversation whose recipe came later than the first save stays as well', conv);
ok(all(lid, 'mine'), 'a page that slept right behind the press holds it as if the time had not passed', lid);
ok(red.at.length === 0 && red.closed.includes('mine') && red.disk.length === 0, 'RED (the release): the window is closed at once, and nobody ever hears of it', red);
ok(J(redPress.here) === J(['mine']) && redPress.disk.length === 0 && redPress.other.length === 0, 'RED (the release): the window of that press stays here, and no other page hears of it', redPress);
ok(redAway.at.length === 0 && redAway.disk.length === 0, 'RED: a birth let go as its save leaves, not as the hub has read it: closed all the same', redAway);
ok(redDead.disk.length === 0, 'RED: …and one whose save was lost is never told again', redDead);
ok(redElsewhere.here.length === 0, 'RED: a desktop not on show that asks only what left: closed there', redElsewhere);
ok(redConv.at.length === 0 && !redConv.knows && redConv.early, 'RED: a birth dated at the press alone: the save that had to leave it out counts as having carried it', redConv);

part('② WHAT A RECORD MAY STILL TAKE'); (await taken)();
part('③ A PHONE\'S WINDOW ON SHOW'); await (await shown)();
part('the end'); report();
