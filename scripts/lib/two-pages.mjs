// scripts/lib/two-pages.mjs — TWO PAGES OF ONE HUB ON ONE DESKTOP, for the suites of a window that was just opened (test-layout-window-born, test-layout-window-front; lane bl-storage, 主开发 r18848).
// The real LayoutManager and DesktopManager over a fake app (scripts/layout-dup-world.mjs), the real ws-handler between the two. No browser. (A suite's first own import stays ./scratch.mjs.)
import { anchored } from '../scratch.mjs';
import { untilFact } from './disk-answers.mjs';
import { mutantCopies } from '../mutant-copy.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

// the page's own two listeners of a person's last act (src/lib/utils.js) are heard here: the world below drops what is added to the window
const heardBy = []; Object.defineProperty(globalThis, 'addEventListener', { configurable: true, get: () => (ev, fn) => heardBy.push([ev, fn]), set() { } });
/** the person presses now (`target`: on what) */
export const acts = (target = null) => { for (const [ev, fn] of heardBy) if (ev === 'pointerdown') fn({ type: ev, isTrusted: true, target }); };
const { REPO, J, S, CID, DOC, hub, loadHandler, world, files, tick, refusals } = await import('../layout-dup-world.mjs');
export { REPO, J, S, CID, tick, refusals };
const { isFrame, fillFrame } = await import(pathToFileURL(path.join(REPO, 'src/lib/window-frame.js')).href); export { isFrame };
const M = mutantCopies('two-pages', REPO); export const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8'), D = 'desk-x', E = 'desk-y'; const SRC = read('src/lib/layout.js');
/** the layout manager with these lines of it as they were */
export const load = async (tag, ...edits) => (await import(pathToFileURL(M.write('src/lib/layout.js', edits.reduce((s, [from, to]) => anchored(s, from, to, tag), SRC), tag, { esm: true })).href)).LayoutManager;
const t0 = performance.now(); export const part = (name) => console.log(`${name} (at ${Math.round(performance.now() - t0)} ms)`);
/** two pages of one hub on one desktop, two windows on it; `P.waits`: what the hub sends that page is on its way, in its order, till `P.lands()` */
export const pair = (LM) => {
  const recs = () => ({ [D]: [files('x-1', 0), files('x-2', 1)], [E]: [files('y-1', 0)] }), H = hub(loadHandler(), DOC(recs())), page = () => world({ records: recs(), active: D, H, ...(LM ? { LM } : {}) });
  const A = page(), B = page();
  for (const P of [A, B]) {
    P.lm._userDirty = false; P.open = (id, o = {}) => P.mkWin(id, D, { _openSpec: { action: 'openFile', path: `/srv/u/${id}` }, _bornAt: Date.now(), ...o }); 
    // what an opener of this page makes, by the product's rules (row B-b8f0, window.js createWindow): a frame that stands takes it in; where a frame went while its opener was out, nobody sees anything; what a record lays, or a frame takes in, is not brought to the front
    P.makes = (id) => { const f = P.wins.get(id), openSpec = { action: 'openFile', path: `/srv/u/${id}` }; if (isFrame(f)) return fillFrame(P.app.wm, f, { title: id, type: f.type, openSpec }); if (P.lm.frameGone(id)) return null; const laid = !!P.lm.placeOf(id), w = P.open(id); P.lm.onWindowCreated(w); if (!laid) P.app.wm.focusWindow(id); return w; };
    /** its openers answer `ms` later (0: at once; null: as `P.answer` is called); → in `P.out`, what is still out */
    P.opener = (ms) => { P.out = []; P.answer = () => { for (const go of P.out.splice(0)) go(); }; P.app.replayOpenSpec = (spec, id) => { if (ms === 0) return P.makes(id); return new Promise((r) => { const go = () => { P.makes(id); r(); }; if (ms === null) P.out.push(go); else setTimeout(go, ms); }); }; }; P.frames = () => [...P.wins.values()].filter(isFrame).length;
    P.has = () => [...P.wins.keys()].filter((id) => !/^[xy]-/.test(id)).sort();
    const own = P.handlers.splice(0), way = []; let on = false; P.handlers.push((f) => { if (on) way.push(f); else for (const h of [...own]) h(f); }); P.waits = () => { on = true; }; P.lands = () => { on = false; for (const f of way.splice(0)) for (const h of [...own]) h(f); }; P.way = way;
    P.saveNow = () => { P.lm._userDirty = true; P.lm._lastUserInputAt = Date.now(); P.lm._doAutoSave(); };
  }
  const disk = (d = D) => H.disk().desktops[d].autoSave.windows.map((w) => w.winId).filter((id) => !/^[xy]-/.test(id)).sort();
  return { H, A, B, disk, red: !!LM };
};
/** what a page still sends of its own behind a record goes out a second and a half after it: this page's silence for longer than that, or (`sends`) till it does */
export const quietFor = (P, sends = false) => Promise.race([tick(2000), ...(sends ? [untilFact(() => P.syncs(D).length, 'its save').catch(() => { })] : [])]);
/** the other page moves a window of its own, and its save goes out now */
export const saves = (P) => { const w = P.wins.get('x-1'); w.gridBounds = { ...w.gridBounds, left: w.gridBounds.left + 0.05 }; w._boundsAt = Date.now(); P.saveNow(); };
export const applied = (P) => { const n = P.applies || 0; if (!P.spied) { P.spied = true; const f = P.lm._applyRemoteState; P.lm._applyRemoteState = function (...a) { const r = f.apply(this, a); P.applies = (P.applies || 0) + 1; return r; }; } return () => (P.applies || 0) > n; };
export const both = (W, ...ids) => J(W.disk()) === J(ids) && J(W.A.has()) === J(ids) && J(W.B.has()) === J(ids);
/** … within the time a page takes to send what it held; then what stands where, and how often this page told */
export const ends = async (W, ...ids) => { await Promise.race([untilFact(() => both(W, ...ids), 'both pages and the hub').catch(() => { }), tick(W.red ? 2200 : 6000)]); return { here: W.A.has(), other: W.B.has(), disk: W.disk(), closed: W.A.closed, told: W.A.syncs(D).length }; };
export const all = (r, ...ids) => J([r.here, r.other, r.disk]) === J([ids, ids, ids]);
