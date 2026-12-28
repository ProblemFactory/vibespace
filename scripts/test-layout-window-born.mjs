#!/usr/bin/env node
// test-layout-window-born — A WINDOW THAT A PERSON HAS JUST OPENED STAYS, AND STAYS IN FRONT (主开发 r18848, lane bl-storage). Two pages of one hub show one desktop, and each tells the other of its
// windows by its saves. A page's own save leaves half a second after the act; the other page's save that lands meanwhile cannot know the window that was opened here.
//   ① it closed that window, at once and in silence, and with it the save that would have told of it. Now the window stays, goes out with this page's next save, and stands on the other page as well.
//     The same for one opened by the very press during which that record came (it waits until the press is over): the window stayed before too, and nobody else ever heard of it. RED: the release's two lines
//   ② what a record may still take: a window whose save was read and that the other page then closed; one that nobody here opened; one opened longer ago than every act is held
//   ③ a phone hands the window it showed back once more, half a second after a window of the other page arrived. By then the person may have opened another one: it stays in front, and so does the
//     arriving one where the person went to it. RED: the release's line
// The real LayoutManager and DesktopManager over a fake app (scripts/layout-dup-world.mjs), the real ws-handler between two pages. No browser. Run: node scripts/test-layout-window-born.mjs
import { anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { REPO, J, DOC, hub, loadHandler, world, files, tick } from './layout-dup-world.mjs';
import { checker } from './lib/check.mjs';
import { untilFact } from './lib/disk-answers.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const { ok, report } = checker(), M = mutantCopies('window-born', REPO), SRC = fs.readFileSync(path.join(REPO, 'src/lib/layout.js'), 'utf8'), D = 'desk-x';
const load = async (tag, ...edits) => (await import(pathToFileURL(M.write('src/lib/layout.js', edits.reduce((s, [from, to]) => anchored(s, from, to, tag), SRC), tag, { esm: true })).href)).LayoutManager;
/** two pages of one hub on one desktop, two windows on it */
const pair = (LM) => {
  const recs = () => ({ [D]: [files('x-1', 0), files('x-2', 1)] }), H = hub(loadHandler(), DOC(recs())), page = () => world({ records: recs(), active: D, H, ...(LM ? { LM } : {}) });
  const A = page(), B = page(); for (const P of [A, B]) { P.lm._userDirty = false; P.open = (id, o = {}) => P.mkWin(id, D, { _openSpec: { action: 'openFile', path: `/srv/u/${id}` }, _bornAt: Date.now(), ...o }); }
  return { H, A, B, onDisk: () => H.disk().desktops[D].autoSave.windows.map((w) => w.winId).sort() };
};
/** the other page changes something of its own, and its save goes out now */
const saves = (P) => { const w = P.wins.get('x-1'); w.gridBounds = { ...w.gridBounds, left: w.gridBounds.left + 0.05 }; w._boundsAt = Date.now(); P.lm._userDirty = true; P.lm._lastUserInputAt = Date.now(); P.lm._doAutoSave(); };
const applied = (P) => { const n = P.applies || 0; if (!P.spied) { P.spied = true; const f = P.lm._applyRemoteState; P.lm._applyRemoteState = function (...a) { const r = f.apply(this, a); P.applies = (P.applies || 0) + 1; return r; }; } return () => (P.applies || 0) > n; };

console.log('① OPENED HERE, AND THE OTHER PAGE\'S RECORD LANDS BEFORE THIS PAGE\'S OWN SAVE');
const opened = async (LM, { waits = false } = {}) => {
  const W = pair(LM), { A, B } = W, came = applied(A);
  if (waits) { A.lm._pointerDown = true; saves(B); await untilFact(() => A.lm._pendingRemote.size, 'the record that waits for the press'); A.lm._flushPending(); }
  await tick(2); A.open('mine'); A.act(); if (!waits) saves(B);
  await untilFact(came, 'the other page\'s record'); const at = { stands: A.wins.has('mine'), closed: [...A.closed] };
  await Promise.race([untilFact(() => W.onDisk().includes('mine') && B.wins.has('mine'), 'the window on the other page').catch(() => { }), tick(3500)]);
  return { ...at, after: A.wins.has('mine'), disk: W.onDisk(), other: B.wins.has('mine') };
};
const BORN = "            if (this._unsentBirth(win)) { heldMoved = true; continue; }\n", WAITED = "{ if (this._unsentBirth(win)) heldMoved = true; continue; }\n";
const [now, late, red, redLate] = await Promise.all([opened(), opened(null, { waits: true }), opened(await load('the-release', [BORN, ''])), opened(await load('the-release-press', [BORN, ''], [WAITED, 'continue;\n']), { waits: true })]);
ok(now.stands && now.after && now.disk.includes('mine') && now.other, 'a window opened here stays when the other page\'s record lands first; it goes out with the next save and stands on the other page', now);
ok(late.stands && late.after && late.disk.includes('mine') && late.other, 'the same for one opened by the press during which that record came', late);
ok(!red.stands && red.closed.includes('mine') && !red.disk.includes('mine'), 'RED (the release): the window is closed at once, and nobody ever hears of it', red);
ok(redLate.stands && !redLate.disk.includes('mine') && !redLate.other, 'RED (the release): the window of that press stays here, and no other page hears of it', redLate);

console.log('② WHAT A RECORD MAY STILL TAKE');
{
  const told = async () => { const W = pair(), { A, B } = W; A.open('mine'); A.act(); await untilFact(() => B.wins.has('mine') && !A.lm._unacked.length, 'the window on the other page'); await untilFact(() => !B.lm._restoring, 'the other page\'s gate'); const came = applied(A);
    B.app.wm.closeWindow('mine'); B.lm._userDirty = true; B.lm._lastUserInputAt = Date.now(); B.lm._doAutoSave(); await untilFact(came, 'the record without it'); return { stands: A.wins.has('mine'), disk: W.onDisk() }; };
  const other = async (o) => { const W = pair(), { A, B } = W, came = applied(A); A.open('mine', o); saves(B); await untilFact(came, 'the other page\'s record'); return A.wins.has('mine'); };
  const [closed, itself, old, none] = await Promise.all([told(), other({ _byItself: true }), other({ _bornAt: Date.now() - 61e3 }), other({ _openSpec: null })]);
  ok(!closed.stands && !closed.disk.includes('mine'), 'one that the hub had read of and the other page closed is closed here too', closed);
  ok(itself === false && old === false, 'one that nobody here opened, and one opened longer than a minute ago, are as before', { itself, old });
  ok(none === true, 'one still waiting for its recipe is never a record\'s to close, as before');
}

console.log('③ A PHONE\'S WINDOW ON SHOW');
{
  const arrives = async (LM, then = () => { }) => { const W = pair(LM), { A, B } = W; A.app.isMobile = true; A.app.wm.activeWindowId = 'x-1'; A.app.wm.focusWindow = (id) => { A.app.wm.activeWindowId = id; };
    const replay = A.app.replayOpenSpec; A.app.replayOpenSpec = (spec, id) => { const w = replay(spec, id); w._byItself = true; A.app.wm.activeWindowId = id; return w; };
    B.open('theirs'); B.lm._userDirty = true; B.lm._lastUserInputAt = Date.now(); B.lm._doAutoSave(); await untilFact(() => A.wins.has('theirs'), 'the other page\'s window'); const first = A.app.wm.activeWindowId; then(A); await tick(700); return { first, then: A.app.wm.activeWindowId }; };
  const goes = (A) => { A.open('mine'); A.app.wm.activeWindowId = 'mine'; }, to = (A) => { A.wins.get('theirs')._byItself = false; A.app.wm.activeWindowId = 'theirs'; }, itself = (A) => { A.app.wm.activeWindowId = 'theirs'; };
  const LATE = 'keepShown(true);\n', [quiet, mine, theirs, slow, redMine] = await Promise.all([arrives(), arrives(null, goes), arrives(null, to), arrives(null, itself), arrives(await load('the-release-front', [LATE, 'keepShown();\n']), goes)]);
  ok(quiet.first === 'x-1' && quiet.then === 'x-1' && slow.then === 'x-1', 'a window of the other page never takes the phone\'s screen, one that opens late neither', { quiet, slow });
  ok(mine.then === 'mine' && theirs.then === 'theirs', 'the person opens another window half a second later, or goes to the one that came: it stays in front', { mine, theirs });
  ok(redMine.then === 'x-1', 'RED (the release): the phone goes back to the window before', redMine);
}
report();
