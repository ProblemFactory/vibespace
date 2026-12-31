#!/usr/bin/env node
// test-layout-window-front — WHAT STANDS IN FRONT ON A PHONE WHILE ANOTHER PAGE OPENS A WINDOW, OR AN AGENT DOES (主开发 r18848 / r18941, lane bl-storage; the other half of test-layout-window-born).
//   ① a phone keeps the window it shows when one of the other page arrives: made at once, or by a slow opener into its frame (row B-b8f0), two of them in one turn, one that joins a tab group. It takes nothing
//     from a person who opened something or went to the arriving window. RED: a phone that takes it as a wide page does
//   ② where a person's own press makes its content (the yes to its opener's question, «Large file, continue?») it comes to the front. RED: nobody asks whose press it was
//   ③ the live view of an agent's browser, opened and shown on a phone nobody touches: the real opener, go-to and reveal. It stays nobody's window, the phone saves nothing, the next record takes it.
//     RED: a go-to that counts as a press
// The real LayoutManager and DesktopManager over a fake app, the real ws-handler between two pages (scripts/lib/two-pages.mjs). No browser. Run: node scripts/test-layout-window-front.mjs
import { anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { checker } from './lib/check.mjs';
import { untilFact } from './lib/disk-answers.mjs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { REPO, J, tick, acts, read, D, load, part, pair, saves, applied, quietFor } from './lib/two-pages.mjs';
const { ok, report } = checker(), lib = (rel) => import(pathToFileURL(path.join(REPO, 'src/lib', rel)).href);

/** `ms`: how long the opener takes here (0: at once; null: till the person says yes); `group`: it stands in one group with x-2, which is the tab in front */
const arrives = async (LM, { ms = 0, group = false, at = 0, then = null, two = false } = {}) => { const W = pair(LM), { A, B } = W, wm = A.app.wm; A.app.isMobile = true; wm.activeWindowId = 'x-1'; wm.focusWindow = (id) => { wm.activeWindowId = id; };
  const chain = wm.restoreTabChain; wm.restoreTabChain = (tabs, active, o) => { const was = wm.activeWindowId; chain(tabs, active, o); wm.activeWindowId = tabs.includes(was) ? tabs[active] : was; };   // (tab-group.js _focusChainFrame: a member in front makes it the tab on show, another window stays where it is)
  A.opener(ms); B.open('theirs'); if (two) B.open('third'); if (group) B.app.wm.restoreTabChain(['x-2', 'theirs'], 0); const came = applied(A); B.saveNow(); await untilFact(came, 'the other page\'s record'); const stood = A.frames(); if (then) { await tick(at); then(A); } await tick(Math.max(300, (ms || 0) + 100) - at); return { front: wm.activeWindowId, stood, left: A.frames(), here: A.has().join() }; };
/** the yes in a dialog of the page: the window's content is made behind that press */
const yes = (A) => { acts({ closest: (roots) => (/dialog/.test(roots) ? {} : null) }); A.lm.personWants('theirs'); A.answer(); };   // (file-viewer.js says so behind its question)
const mine = (A) => { acts(); A.open('mine'); A.app.wm.activeWindowId = 'mine'; }, to = (A) => { acts(); A.app.wm.activeWindowId = 'theirs'; };
part('① WHAT ARRIVES TAKES NO SCREEN');
const wide = await load('a-phone-as-a-desk', ['(front ?? (!app.isMobile || !shown))', '(front ?? true)']), [quiet, slow, pairOf, grouped, lateGroup, red, redSlow] = await Promise.all([arrives(), arrives(null, { ms: 150 }), arrives(null, { ms: 150, two: true }), arrives(null, { group: true }), arrives(null, { ms: 150, group: true }), arrives(wide), arrives(wide, { ms: 150 })]);
ok([quiet, slow, pairOf].every((r) => r.front === 'x-1' && r.left === 0) && J([quiet.stood, slow.stood, pairOf.stood]) === '[0,1,2]' && pairOf.here === 'theirs,third', 'a window of the other page never takes the phone\'s screen: made at once, or by a slow opener into its frame, two of them in one turn too', { quiet, slow, pairOf });
ok(grouped.front === 'x-1' && lateGroup.front === 'x-1', 'nor does the tab group it joins', { grouped, lateGroup }); ok(red.front === 'theirs' && redSlow.front === 'theirs', 'RED (as on a wide page): the phone shows it', { red, redSlow });
// (one page after the other in what the person does: the page's record of the last act is one for this whole process)
const [own, under] = await Promise.all([arrives(null, { at: 100, then: mine }), arrives(null, { ms: 300, at: 100, then: mine })]), gone = await arrives(null, { ms: 200, at: 100, then: to });
ok(own.front === 'mine' && under.front === 'mine' && gone.front === 'theirs', 'what the person opens meanwhile stays in front, also where the other page\'s window gets its content behind it; and so does the arriving one, once the person went to its frame', { own, under, gone });

part('② WHAT A PERSON\'S YES MAKES COMES TO THE FRONT');
{
  const YES = '    if (!w._hiddenByDesktop && !w._hiddenByStage) this.app.wm.focusWindow(w.id);\n', asked = await arrives(null, { ms: null, at: 100, then: yes }), red = await arrives(await load('the-yes-is-an-act', [YES, '']), { ms: null, at: 100, then: yes });
  ok(asked.stood === 1 && asked.front === 'theirs' && red.front === 'x-1', 'the opener of a large file asks, and the person says yes: the file comes to the front. RED: nobody asks whose press made it, and it stays behind', { asked, red });
}

part('③ AN AGENT\'S LIVE VIEW ON A PHONE NOBODY TOUCHES');
{
  const LF = await lib('late-focus.js'), VV = await lib('view-visibility.js'), CL = await lib('chain-layout.js'), WT = await lib('window-types.js'), SR = await lib('stage-rules.js');
  /** one function of the product, its own text, over what it names */
  const text = (rel, head, end) => { const src = read(rel), i = src.indexOf(head); if (i < 0) throw new Error(`${rel}: no ${head}`); return src.slice(i, src.indexOf(end, i) + end.length); };
  const method = (rel, name, names, edit = (x) => x) => new Function(...Object.keys(names), `return ({ ${edit(text(rel, `\n  ${name}(`, '\n  }\n'))} }).${name}`)(...Object.values(names));
  const phone = async (edit) => {
    const W = pair(), { A, B } = W, app = A.app, wm = app.wm; app.isMobile = true; wm.activeWindowId = 'x-1'; wm.focusWindow = (id) => { wm.activeWindowId = id; }; const host = A.wins.get('x-1'), views = [];
    wm._app = app; wm._whoSits = (id) => id;   // (no frame here has a seat)
    const openBrowserLive = (a, o) => { const w = A.open(o.syncId, { type: 'browser-live', _browserLive: { state: () => ({ sessionId: o.sessionId, connected: true }), reconnect() { } } }); LF.bornByItself(a, w); A.lm.onWindowCreated(w); wm.focusWindow(w.id); views.push(w); return w; };
    wm.revealWindow = method('src/lib/window.js', 'revealWindow', { becomesPersons: LF.becomesPersons, revealDesktop: VV.revealDesktop, STAGE_ID: '__stage__', stageWindowKind: SR.stageWindowKind, revealTab: CL.revealTab, showToast() { }, t: (x) => x, windowTitle: WT.windowTitle });
    app.goToWinId = method('src/lib/app.js', 'goToWinId', { lateFocus() { } }, edit);
    const open = new Function('sessionWindowFor', 'byAgent', 'openBrowserLive', 'showToast', 't', 'EPHEMERAL_REF', `${text('src/lib/browser-live-window.js', 'export function autoOpenOnPhone(', '\n}\n').replace('export ', '')}\nreturn autoOpenOnPhone;`)(() => host, LF.byAgent, openBrowserLive, () => { }, (x) => x, 'none');
    const lease = (id) => ({ leases: [{ sessionId: 's1', profileId: id }] }), first = open(app, { leases: [] }, lease('p1')), born = views[0]._byItself, front = wm.activeWindowId; wm.activeWindowId = 'x-1'; const second = open(app, { leases: [] }, lease('p2')), still = views[0]._byItself;
    await untilFact(() => !A.lm._restoring, 'the gate'); const came = applied(A); saves(B); await untilFact(came, 'the desk\'s record'); await quietFor(A, !!edit); return { opened: [...first, ...second].join(), views: views.length, front, born, still, here: A.has(), told: A.syncs(D).length };
  };
  const [now, red] = await Promise.all([phone(), phone((x) => anchored(x, '{ press }', '', 'a go-to that is a press'))]);
  ok(now.opened === 'win-blive-s1,win-blive-s1' && now.views === 1 && now.front === 'win-blive-s1', 'the scene: the real opener shows the view on the phone, and brings the one that stands there forward', now);
  ok(now.born === true && now.still === true && now.here.length === 0 && now.told === 0, 'it stays nobody\'s window behind both go-tos: the phone sends nothing, and the desk\'s next record takes it', now);
  ok(red.born === false && red.told > 0, 'RED: a go-to that counts as a press makes it the person\'s, and the idle phone sends it to the desk', red);
}
part('the end'); report();
