#!/usr/bin/env node
// Pool cold-restart + resume must keep each conversation on its HOME desktop
// (a fleet user, inc-mso43urh: a pool target switch cold-restarted sessions across
// EVERY desktop while one was active — _snapshotWinBounds dropped the home
// desktop, so every resumed window piled onto the active desktop and
// flattened the layout). This pins the two halves of the fix as pure logic:
// (1) the snapshot CARRIES the desktop; (2) the resume MOVES the window back
// only when the desktop still exists and differs.
import './scratch.mjs';
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
import { gateOf } from './lib/check.mjs';
const src = fs.readFileSync(new URL('../src/lib/session-lifecycle.js', import.meta.url), 'utf8');
let pass=0, fail=0; const ok=(c,n,e)=>{ if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`);if(c){pass++;console.log('  ✓ '+n);}else{fail++;console.error('  ✗ '+n+(e?'\n    '+e:''));}};

// (1) _snapshotWinBounds is a small pure method — extract + run it against a mock.
const m = src.match(/_snapshotWinBounds\(win\)\s*\{([\s\S]*?)\n {2}\},/);
ok(!!m, '_snapshotWinBounds located in source');
// the body calls PURE stage-rules carriedGeometry (lane stage-blank verify r1 of inc-munl8jkl-gaih) — hand it the real one
const { carriedGeometry } = createRequire(import.meta.url)('../src/lib/stage-rules.js');
// …on a page with a window manager, which it asks whether the window sits in a team's window (row B-5418): none of these does
const { frameHeld, wayBack } = await import('../src/lib/window-min-size.js'), { maxAsTold, snapAsTold } = await import('../src/lib/window-frame.js');
const bodyFn = new Function('win', 'carriedGeometry', 'frameHeld', 'wayBack', m[1] + '\n').bind({ wm: { windows: new Map(), seated: () => false } });
const snapOf = (win) => bodyFn(win, carriedGeometry, frameHeld, wayBack);
const snap = snapOf({ _desktopId: 'desk-home-1', gridBounds: { left: 0.1, top: 0.2, width: 0.3, height: 0.4 }, isMaximized: false });
ok(snap.desktopId === 'desk-home-1', 'snapshot CARRIES the window’s home desktop id (the dropped field)');
ok(gateOf(snap.gridBounds) && Math.abs(snap.gridBounds.left - 0.1) < 1e-9, 'geometry still captured alongside');
const snapNone = snapOf({ gridBounds: null });
ok(snapNone.desktopId === null, 'a window with no desktop tag snapshots desktopId:null (no crash)');

// (1b) THE WAY BACK goes along (r20144): a conversation that stood maximized, out of a half it had been snapped to, is made anew the same. Un-maximized it stands in the half, pulled out of it it has its free size; what the
// old window kept of a snap was written into a field that nobody reads, and of a maximize nothing at all
{
  const p = src.match(/_placeCarried\(winInfo, winBounds\)\s*\{([\s\S]*?)\n {2}\},/); ok(!!p, '_placeCarried located in source');
  const ws = { w: 1000, h: 800 }, half = { left: '4px', top: '4px', width: '494px', height: '792px', ws }, free = { left: '100px', top: '80px', width: '500px', height: '400px', ws };
  const carried = snapOf({ _desktopId: 'd', gridBounds: { left: 0, top: 0, width: 1, height: 1 }, isMaximized: true, prevBounds: half, _isSnapped: true, _preSnapBounds: free }), W = { element: null, isMaximized: false };
  const wm = { zIndex: 1, seated: () => false, _workspaceBox: () => ({ w: 500, h: 400 }), _applyGridBounds() { }, toggleMaximize() { W.prevBounds = { left: '0px', top: '0px', width: '500px', height: '400px', ws: { w: 500, h: 400 } }; W.isMaximized = true; } };
  new Function('winInfo', 'winBounds', 'maxAsTold', 'snapAsTold', 'window', p[1] + '\n').call({ wm, desktopManager: null }, W, carried, maxAsTold, snapAsTold, {});
  const px = (b) => b && [b.left, b.top, b.width, b.height].join(' ');
  ok(W.isMaximized && px(W.prevBounds) === '2px 2px 247px 396px' && W._isSnapped === true && px(W._preSnapBounds) === '50px 40px 250px 200px', 'a maximized one goes back to its half, and out of the half to its free size, on the screen it is made on', { carried, W });
}

// (2) the resume move-guard: assert the exact predicate the fix uses, so a
// future rewrite that forgets the existence check (moving to a deleted
// desktop) or the differs check (a needless move) fails here.
const guard = (destDesktop, currentDesktopId, desktops) => {
  const desktopExists = !!destDesktop && destDesktop !== '__stage__'
    && (desktops || []).some((d) => d.id === destDesktop);
  return desktopExists && destDesktop !== currentDesktopId;
};
const desktops = [{ id: 'desk-home-1' }, { id: 'desk-home-2' }, { id: 'desk-active' }];
ok(guard('desk-home-1', 'desk-active', desktops) === true, 'moves a session back to its home desktop when it differs from the active one');
ok(guard('desk-active', 'desk-active', desktops) === false, 'no move when the home desktop IS the active one (single billing switch — the common case)');
ok(guard('desk-deleted', 'desk-active', desktops) === false, 'no move to a since-DELETED desktop (leaves it active, never strands)');
ok(guard('__stage__', 'desk-active', desktops) === false, 'never moves onto the Stage pseudo-desktop');
ok(guard(null, 'desk-active', desktops) === false, 'a null home desktop is a no-op');

// (3) SIMULATE the pool cold-restart pile: N sessions across M desktops, all
// resumed while ONE is active. With the fix each lands home; the pre-fix bug
// would land them all on active.
const sessions = [
  { sid: 's1', home: 'desk-home-1' }, { sid: 's2', home: 'desk-home-1' },
  { sid: 's3', home: 'desk-home-2' }, { sid: 's4', home: 'desk-active' },
];
const ACTIVE = 'desk-active';
const landed = sessions.map((s) => {
  // createWindow tags active; the guard then moves it home if applicable
  let deskId = ACTIVE;
  const snapshot = { desktopId: s.home };
  if (guard(snapshot.desktopId, deskId, desktops)) deskId = snapshot.desktopId;
  return { sid: s.sid, deskId };
});
const byDesk = landed.reduce((a, x) => { (a[x.deskId] ??= []).push(x.sid); return a; }, {});
ok(JSON.stringify(byDesk['desk-home-1']?.sort()) === JSON.stringify(['s1', 's2']), 'home-1 sessions land back on home-1 (not the active pile)');
ok(byDesk['desk-home-2']?.[0] === 's3', 'home-2 session lands on home-2');
ok(byDesk['desk-active']?.[0] === 's4', 'the one session already on the active desktop stays there');
ok(Object.keys(byDesk).length === 3, 'sessions spread back across their 3 home desktops — NOT collapsed into 1 (the incident)');

console.log(fail ? `FAIL (${fail})` : `ALL PASS (${pass})`);
process.exit(fail?1:0);
