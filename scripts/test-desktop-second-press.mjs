#!/usr/bin/env node
// test-desktop-second-press — A SECOND PRESS ON A DESKTOP DOES NOT WAIT FOR OUR TIMER (lane bl-storage, «the page follows the hand»). A switch held
// back the next one for as long as no save may go out: a second. Two flags now (src/lib/desktop-manager.js): `_switching` is a switch's own turn and
// holds back a switch; `_restoring` is «nothing is saved yet», a second behind the switch, counted anew by each. The real DesktopManager and
// LayoutManager (scripts/layout-dup-world.mjs) on the real ws-handler, three desktops with windows not made yet:
//   ① a press 100 ms behind another one starts its switch at once; the latest of several in one turn wins; RED: the one flag of the release
//   ② six presses in a second: no save of the page's own goes out before a second behind the last one, and what the hub has of each desktop is what it
//     had, window by window; what the person did in between is saved then. RED: an earlier switch's second ends a later one's
//   ③ the Stage's door in that second takes the press too, and does not end the second. RED: as it was
// No browser. Run: node scripts/test-desktop-second-press.mjs
import { anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { REPO, J, tick, DOC, hub, loadHandler, world, files, chat, late, S } from './layout-dup-world.mjs';

const { ok, report } = checker(), M = mutantCopies('second-press', REPO), DSRC = fs.readFileSync(path.join(REPO, 'src/lib/desktop-manager.js'), 'utf8'), SSRC = fs.readFileSync(path.join(REPO, 'src/lib/stage-manager.js'), 'utf8');
const copy = async (rel, src, tag, ...edits) => import(pathToFileURL(M.write(rel, edits.reduce((s, [from, to]) => anchored(s, from, to, tag), src), tag, { esm: true })).href);
const DESKS = ['desk-x', 'desk-y', 'desk-v'], recs = () => ({ 'desk-x': [files('x-1', 0), files('x-2', 1)], 'desk-y': [files('y-1', 0), late('y-2', 1), files('y-3', 2)], 'desk-v': [files('v-1', 0), chat('v-2', S, 2)] });
/** a page of that hub; `saves`: what its own saves (not a switch's word about the desktop it leaves) sent, and when */
const page = (DM) => { const H = hub(loadHandler(), DOC(recs())), P = world({ records: recs(), active: 'desk-x', H, ...(DM ? { DM } : {}) }), t0 = performance.now(), saves = [], own = P.lm._doAutoSave; P.lm._userDirty = false;
  P.lm._doAutoSave = function (...a) { const n = P.sent.length, r = own.apply(this, a); for (const m of P.sent.slice(n)) if (m.type === 'layout-sync') saves.push({ at: Math.round(performance.now() - t0), desk: m.desktopId }); return r; };
  const rows = () => Object.fromEntries(DESKS.map((d) => [d, H.disk().desktops[d].autoSave.windows.map((w) => J([w.winId, w.gridBounds, !!w.isMinimized, w.openSpec?.path || w.openSpec?.serverId || null])).sort()]));
  return { ...P, H, saves, rows, now: () => Math.round(performance.now() - t0), at: () => P.dm.activeDesktopId }; };

console.log('① A SECOND PRESS STARTS AT ONCE');
const second = async (DM) => { const P = page(DM); P.dm.switchTo('desk-y'); await tick(100); const t = performance.now(); P.dm.switchTo('desk-v'); const landed = P.at(); while (P.at() !== 'desk-v' && performance.now() - t < 3000) await tick(5); return { landed, after: Math.round(performance.now() - t), at: P.at(), stand: [...P.wins.values()].filter((w) => w._desktopId === 'desk-v').map((w) => w.id).sort() }; };
const oneFlag = (await copy('src/lib/desktop-manager.js', DSRC, 'one-flag', ['    if (this._switching) { this._pendingSwitch = desktopId;', '    if (this._restoring) { this._pendingSwitch = desktopId;'], ["        this._switching = false;\n        if (this._pendingSwitch != null", "        this._switching = false; if (this._restoring) { const go = () => (this._restoring ? setTimeout(go, 5) : this._pendingSwitch != null && this.switchTo(this._pendingSwitch)); go(); return; }\n        if (this._pendingSwitch != null"])).DesktopManager;
const several = (async () => { const P = page(); P.dm.switchTo('desk-y'); P.dm.switchTo('desk-x'); P.dm.switchTo('desk-v'); const inTurn = P.at(), waits = P.dm._pendingSwitch; await tick(30); const end = P.at(); const Q = page(); Q.dm.switchTo('desk-y'); Q.dm.switchTo('desk-v'); Q.dm.switchTo('desk-y'); await tick(30); return { inTurn, waits, end, back: Q.at(), left: Q.dm._pendingSwitch }; })();
const [now, was, many] = await Promise.all([second(), second(oneFlag), several]);
ok(now.landed === 'desk-v' && J(now.stand) === J(['v-1', 'v-2']), `a press 100 ms behind another one has its desktop on show in its own turn, each of its windows there (${now.after} ms)`, now);
ok(was.landed === 'desk-y' && was.after > 500 && was.at === 'desk-v', `RED (one flag for both): it waits ${was.after} ms`, was);
ok(many.inTurn === 'desk-y' && many.waits === 'desk-v' && many.end === 'desk-v' && many.back === 'desk-y' && many.left == null, 'several in one turn: the first is made, the latest wins behind it; back to the one on show leaves nothing waiting', many);

console.log('② NOTHING IS SAVED THROUGH A CHAIN OF THEM, AND NOTHING IS LOST');
const chain = async (DM) => { const P = page(DM), before = P.rows(), way = ['desk-y', 'desk-v', 'desk-x', 'desk-y', 'desk-x', 'desk-v']; const landed = []; let last = 0;
  for (const [i, d] of way.entries()) { P.dm.switchTo(d); landed.push(P.at()); last = P.now(); if (i === 1) { const w = P.wins.get('v-1'); w.gridBounds = { ...w.gridBounds, left: 0.25 }; w._boundsAt = Date.now(); P.act(); } if (i < way.length - 1) await tick(170); }
  await tick(400); const early = [...P.saves]; await tick(2400); const after = P.rows(), moved = (r) => r.filter((x) => !x.includes('"v-1"')); return { landed: J(landed) === J(way), last, early, saves: P.saves, lost: DESKS.filter((d) => J(moved(before[d])) !== J(moved(after[d]))), v1: after['desk-v'].find((x) => x.includes('"v-1"')), refused: P.H.logs.filter((l) => /refus/i.test(l)).length, held: P.dm._restoring }; };
const shortHold = (await copy('src/lib/desktop-manager.js', DSRC, 'short-hold', ['    clearTimeout(this._holdT);\n', '']))?.DesktopManager;
/** switches 400 ms apart, so that the first one's second ends inside the chain, and a person's act that waits for a save */
const slow = async (DM) => { const P = page(DM); for (const [i, d] of ['desk-y', 'desk-v', 'desk-x', 'desk-y', 'desk-x', 'desk-v'].entries()) { P.dm.switchTo(d); if (i === 1) { P.wins.get('v-1')._boundsAt = Date.now(); P.act(); } if (i < 5) await tick(400); } const end = P.now(); await tick(900); const inside = P.saves.length; await tick(1900); return { end, inside, saves: P.saves }; };
const [six, long, red] = await Promise.all([chain(), slow(), slow(shortHold)]);
ok(six.landed && six.lost.length === 0 && six.refused === 0, 'six presses in a second each land, and the hub has every window of the three desktops where it was', six);
ok(six.early.length === 0 && six.saves.length > 0 && six.saves.every((s) => s.at - six.last >= 1000) && six.held === false, 'the page\'s own save waits till a second behind the last of them, and then goes out', { last: six.last, saves: six.saves });
ok(/0\.25/.test(six.v1 || ''), 'a window the person moved between two presses is saved where it was put', six.v1);
ok(long.inside === 0 && long.saves.length > 0, 'nor does one go out while a longer chain runs', long);
ok(red.inside > 0, 'RED (an earlier switch\'s second ends a later one\'s): one goes out in the middle', red);

console.log('③ THE STAGE\'S DOOR IN THAT SECOND');
const enters = async (Stage, over) => { let asked = 0; const dm = { _restoring: true, _switching: false, activeDesktopId: 'desk-x', recordFor: () => { asked++; throw new Error('past the door'); }, _holdSaves: () => { }, ...over }, me = { _active: false, enabled: true, app: { desktopManager: dm, wm: { windows: new Map() } } }; try { await Stage.prototype.enter.call(me); } catch { } await tick(5); return { asked, held: dm._restoring }; };
const { StageManager } = await import(pathToFileURL(path.join(REPO, 'src/lib/stage-manager.js')).href), asWas = (await copy('src/lib/stage-manager.js', SSRC, 'stage-as-was', ['if (!dm || dm._switching) return;', 'if (!dm || dm._restoring) return;'], ['      dm._holdSaves?.(); ', '      setTimeout(() => { dm._restoring = false; }, 0); '], ['\nregisterWindowType({', '\n((row) => row)({'])).StageManager;
const [door, running, shut] = [await enters(StageManager), await enters(StageManager, { _switching: true }), await enters(asWas)];
ok(door.asked === 1 && door.held === true && running.asked === 0, 'a press on the Stage in the second behind a switch opens it, and the second goes on; only a switch that runs holds it back', { door, running });
ok(shut.asked === 0, 'RED (as it was): the press does nothing and says nothing', shut);
report();
